import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import test from 'node:test';

test('public, admin, broker and vendor workflows', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'rivano-workflow-'));
  for (const name of await readdir(new URL('../', import.meta.url))) {
    if (name.endsWith('.js')) await cp(new URL('../' + name, import.meta.url), join(folder, name));
  }
  await cp(new URL('../package.json', import.meta.url), join(folder, 'package.json'));
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  await new Promise(resolve => probe.close(resolve));
  const base = 'http://127.0.0.1:' + port;
  const password = 'test-123';
  const adminPassword = 'test-only-admin-password-1234';
  const env = { ...process.env, HOST: '127.0.0.1', PORT: String(port),
    RIVANO_SESSION_SECRET: 'test-only-session-secret-that-is-long',
    RIVANO_ADMIN_EMAIL: 'admin@example.test', RIVANO_ADMIN_PASSWORD: adminPassword };
  delete env.RIVANO_PUBLIC_URL;
  env.RESEND_API_KEY = 'test-key';
  env.RIVANO_MAIL_FROM = 'Rivano <partners@example.test>';
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' } });
  env.GOOGLE_DRIVE_FOLDER_ID = 'mock-folder';
  env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON = JSON.stringify({ client_email: 'drive@example.test', private_key: privateKey });
  await writeFile(join(folder, 'mock-drive.mjs'), `
    import { appendFile } from 'node:fs/promises';
    let deleteAttempts = 0;
    globalThis.fetch = async (input, options) => {
      const url = new URL(input);
      if (url.hostname === 'api.resend.com') {
        await appendFile('test-mail.jsonl', options.body + '\\n');
        return Response.json({ id: 'test-message' });
      }
      if (url.hostname === 'oauth2.googleapis.com') return Response.json({ access_token: 'mock-access', expires_in: 3600 });
      if (url.hostname !== 'www.googleapis.com') throw new Error('Unexpected external request');
      if (options.method === 'POST') return Response.json({ id: 'mock-document' });
      if (options.method === 'DELETE') return new Response(null, { status: ++deleteAttempts === 1 ? 503 : 204 });
      if (url.pathname.endsWith('/mock-document')) return new Response('%PDF-test');
      return new Response(null, { status: 404 });
    };
  `);
  const server = spawn(process.execPath, ['--import', './mock-drive.mjs', 'local-server.js'], { cwd: folder, env });
  let logs = '';
  server.stderr.on('data', chunk => { logs += chunk; });
  const ready = new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('exit', code => reject(new Error('Server exited with ' + code + ' ' + logs)));
  });
  try {
    await ready;
    async function request(path, { data, cookie } = {}) {
      const result = await fetch(base + path, {
        method: data ? 'POST' : 'GET', redirect: 'manual',
        headers: cookie ? { Cookie: cookie } : {}, body: data instanceof FormData ? data : data ? new URLSearchParams(data) : undefined,
      });
      return { status: result.status, location: result.headers.get('location'), text: await result.text(), cookie: result.headers.get('set-cookie')?.split(';')[0] };
    }
    const csrf = result => result.text.match(/name="csrf" value="([^"]+)"/)?.[1];
    const version = result => result.text.match(/name="version" value="([^"]+)"/)?.[1];
    const id = result => result.text.match(/name="id" value="([^"]+)"/)?.[1];
    const login = (role, email) => request('/' + role + '/login', { data: { email, password: email === 'admin@example.test' ? adminPassword : password } });
    const landing = await request('/');
    assert.equal(landing.status, 200);
    assert.match(landing.text, /href="\/partner\/login"/);
    const header = landing.text.match(/<header class="header">[^]*?<\/header>/)?.[0];
    assert.ok(header);
    assert.doesNotMatch(header, /Government resources|Mahabhulekh|Important Links/);
    assert.match(header, /All properties/);
    const publicContact = (await request('/contact')).text;
    const publicAddresses = [...new Set([...publicContact.matchAll(/href="mailto:([^"?]+)/g)].map(([, address]) => address))];
    assert.deepEqual(publicAddresses.sort(), ['admin@rivanorealty.in', 'contact@rivanorealty.in', 'partners@rivanorealty.in']);
    assert.match((await request('/privacy')).text, /mailto:admin@rivanorealty.in/);

    assert.doesNotMatch(landing.text, /href="\/sitemap\.xml"/);
    assert.doesNotMatch(landing.text, /href="\/(broker|vendor)\/login"/);
    assert.equal((await request('/partner/dashboard')).location, '/partner/login');
    assert.equal((await request('/vendor/login')).location, '/partner/login');
    assert.equal((await request('/broker/login')).location, '/partner/login');
    const applications = await request('/partner/register');
    assert.match(applications.text, /Become a Rivano Partner/);
    assert.match(applications.text, /action="\/partner\/register"/);
    assert.doesNotMatch(applications.text, /Vendor Sign Up|Apply as a broker/);
    assert.match((await request('/partner/login')).text, /href="\/partner\/register">Become a Partner/);
    assert.equal((await request('/vendor/register')).location, '/partner/register');
    assert.equal((await request('/broker/register')).location, '/partner/register');
    assert.equal((await request('/admin/leads')).status, 303);
    const customer = { name: 'Private Buyer', email: 'buyer@example.test', phone: '9000000000', message: 'A home in Bengaluru' };
    assert.equal((await request('/contact', { data: customer })).status, 303);

    const partner = { name: 'Partner', phone: '9000000001', company: 'Example', location: 'Bengaluru', consent: 'on', password };
    assert.equal((await request('/broker/register', { data: { ...partner, email: 'broker@example.test' } })).status, 202);
    assert.equal((await request('/vendor/register', { data: { ...partner, email: 'broker@example.test' } })).status, 202);
    const pendingBroker = await login('partner', 'broker@example.test');
    assert.equal(pendingBroker.location, '/partner/dashboard');
    const waiting = await request('/partner/dashboard', { cookie: pendingBroker.cookie });
    assert.match(waiting.text, /Approval pending/);
    // Every partner sees the same tabs.
    for (const tab of ['My Properties', 'Buyer Interest', 'Performance', 'Leads', 'Lead Pool', 'Site Visits', 'Follow-ups', 'Commissions', 'Profile']) assert.match(waiting.text, new RegExp('>' + tab + '<'));
    assert.doesNotMatch(waiting.text, /Private Buyer/);
    const pendingProfile = await request('/broker/profile', { cookie: pendingBroker.cookie });
    assert.match(pendingProfile.text, /Pending/);
    const document = new FormData();
    document.set('csrf', csrf(pendingProfile));
    document.set('file', new File(['%PDF-test'], 'verification.pdf', { type: 'application/pdf' }));
    assert.equal((await request('/broker/verification', { cookie: pendingBroker.cookie, data: document })).status, 303);
    assert.equal((await request('/broker/verification?file=mock-document', { cookie: pendingBroker.cookie })).text, '%PDF-test');
    assert.equal((await request('/broker/verification?file=mock-document')).status, 303);
    // Lead tools stay locked until approval; property tools open immediately.
    const lockedLeads = await request('/broker/leads', { cookie: pendingBroker.cookie });
    assert.equal(lockedLeads.status, 200);
    assert.match(lockedLeads.text, /Lead tools are awaiting approval/);
    assert.doesNotMatch(lockedLeads.text, /Private Buyer|buyer@example/);
    assert.equal((await request('/broker/lead', { cookie: pendingBroker.cookie, data: { csrf: csrf(lockedLeads), id: 'x', status: 'Contacted' } })).status, 403);
    assert.equal((await request('/vendor/dashboard', { cookie: pendingBroker.cookie })).status, 200);

    const vendorBasics = { name: 'Vendor', phone: partner.phone };
    assert.equal((await request('/vendor/register', { data: {
      ...vendorBasics, consent: 'on', password: 'test-12', email: 'vendor@example.test',
    } })).status, 422);
    const signup = await request('/vendor/register', { data: {
      ...vendorBasics, consent: 'on', password, email: 'vendor@example.test',
    } });
    assert.equal(signup.status, 202);
    assert.match(signup.text, /Welcome to Rivano Partners/);
    const sharedVendor = await login('partner', 'vendor@example.test');
    assert.equal(sharedVendor.location, '/partner/dashboard');
    const { cookie: vendor } = sharedVendor;
    assert.match((await request('/partner/dashboard', { cookie: vendor })).text, /My Properties/);

    const { cookie: admin } = await login('admin', 'admin@example.test');
    assert.ok(admin);
    const brokerAccounts = await request('/admin/accounts', { cookie: admin });
    assert.equal((await request('/admin/account', { cookie: admin, data: {
      csrf: csrf(brokerAccounts), version: '1', email: 'broker@example.test', status: 'Active', broker: 'on',
    } })).status, 303);
    const pendingVendors = await request('/admin/vendors?status=Pending', { cookie: admin });
    assert.match(pendingVendors.text, /0 pending applications/);
    assert.doesNotMatch(pendingVendors.text, /vendor@example|broker@example/);
    const initiallyActive = await request('/admin/vendors?status=Active', { cookie: admin });
    assert.match(initiallyActive.text, /vendor@example/);
    assert.equal((await request('/admin/verification?email=broker%40example.test&file=mock-document', { cookie: admin })).text, '%PDF-test');
    const { cookie: broker } = await login('broker', 'broker@example.test');
    assert.equal((await login('partner', 'admin@example.test')).status, 401);
    const vendorHome = await request('/partner/dashboard?tab=leads', { cookie: vendor });
    assert.match(vendorHome.text, /My Properties/);
    assert.doesNotMatch(vendorHome.text, /My Leads|Private Buyer/);
    assert.match(vendorHome.text, /Add a property/);
    const sharedBroker = await login('partner', 'broker@example.test');
    assert.equal(sharedBroker.location, '/partner/dashboard');
    const brokerHome = await request('/partner/dashboard', { cookie: sharedBroker.cookie });
    assert.match(brokerHome.text, /Assigned leads/);
    assert.match(brokerHome.text, />My Properties</);
    assert.ok(broker && vendor);
    assert.equal((await request('/vendor/verification?email=broker%40example.test&file=mock-document', { cookie: vendor })).status, 404);
    const vendorLeads = await request('/broker/leads', { cookie: vendor });
    assert.match(vendorLeads.text, /Lead tools are awaiting approval/);
    assert.doesNotMatch(vendorLeads.text, /Private Buyer|buyer@example/);
    assert.equal((await request('/admin/vendors', { cookie: vendor })).status, 403);
    assert.equal((await request('/admin/vendor-access', { cookie: vendor, data: {
      email: 'vendor@example.test', status: 'Active', version: '1', csrf: csrf(pendingVendors),
    } })).status, 403);
    assert.doesNotMatch((await request('/broker/leads', { cookie: broker })).text, /Private Buyer/);
    const adminLeads = await request('/admin/leads', { cookie: admin });
    assert.match(adminLeads.text, /Private Buyer/);
    assert.equal((await request('/admin/lead', { cookie: admin,
      data: { csrf: csrf(adminLeads), version: version(adminLeads), id: id(adminLeads), assigned: 'broker@example.test', status: 'Assigned', brokerCommission: '35000', payment: 'Pending' } })).status, 303);
    const brokerLeads = await request('/broker/leads', { cookie: broker });
    assert.match(brokerLeads.text, /Private Buyer/);
    assert.equal((await request('/broker/lead', { cookie: broker,
      data: { id: id(brokerLeads), version: version(brokerLeads), status: 'Contacted' } })).status, 403);
    assert.equal((await request('/broker/lead', { cookie: broker,
      data: { csrf: csrf(brokerLeads), id: id(brokerLeads), version: '0', status: 'Contacted' } })).status, 409);
    assert.equal((await request('/broker/lead', { cookie: broker,
      data: { csrf: csrf(brokerLeads), version: version(brokerLeads), id: id(brokerLeads), status: 'Contacted', note: 'Called buyer' } })).status, 303);
    assert.match((await request('/broker/commissions', { cookie: broker })).text, /35,000/);
    assert.match((await request('/admin/export', { cookie: admin })).text, /Contacted/);

    const vendorProperties = await request('/vendor/properties', { cookie: vendor });
    const property = { name: 'Workflow Villa', location: 'Bengaluru', area: '2400 sq ft', category: 'Villas',
      description: 'A villa with a garden.', price: '20000000', status: 'Pending' };
    assert.equal((await request('/vendor/property', { cookie: vendor, data: { ...property, csrf: csrf(vendorProperties) } })).status, 303);
    assert.doesNotMatch((await request('/buy')).text, /Workflow Villa/);
    const pending = await request('/vendor/properties', { cookie: vendor });
    assert.equal((await request('/vendor/property', { cookie: vendor,
      data: { ...property, id: id(pending), version: version(pending), csrf: csrf(pending), status: 'Published' } })).status, 422);
    const adminProperties = await request('/admin/properties', { cookie: admin });
    const propertyId = id(adminProperties);
    assert.equal((await request('/admin/property', { cookie: admin, data: { ...property,
      id: propertyId, csrf: csrf(adminProperties), version: version(adminProperties), status: 'Published', featured: 'on', owner: 'vendor@example.test' } })).status, 303);
    assert.match((await request('/property/' + propertyId)).text, /Workflow Villa/);
    assert.match((await request('/category/villas')).text, /Workflow Villa/);
    assert.doesNotMatch((await request('/category/farmhouses')).text, /Workflow Villa/);
    assert.equal((await request('/enquire', { data: { ...customer, consent: 'on', property: propertyId } })).status, 303);
    const visit = { name: customer.name, phone: customer.phone, consent: 'on', property: propertyId, visit: '2099-01-01T10:00' };
    assert.equal((await request('/visit', { data: { ...visit, consent: '' } })).status, 422);
    assert.equal((await request('/visit', { data: visit, cookie: 'rivano_campaign=google%20%2F%20nagpur' })).status, 303);
    const campaignVisitLead = await request('/admin/leads?q=Private+Buyer', { cookie: admin });
    assert.match(campaignVisitLead.text, /Campaign: google \/ nagpur/);
    assert.match(campaignVisitLead.text, /Property: Workflow Villa/);
    const financeProperty = await request('/consult?topic=finance&property=' + propertyId);
    assert.match(financeProperty.text, /name="property" value="[^"]+"/);
    const emptyResults = await request('/buy?category=Villas&village=NoMatch&max=2000000');
    assert.match(emptyResults.text, /Get a shortlist/);
    const shortlist = await request('/consult?topic=shortlist&category=Villas&location=NoMatch&budget=20L');
    assert.match(shortlist.text, /NoMatch · Villas · 20L/);

    assert.doesNotMatch((await request('/vendor/properties', { cookie: vendor })).text, /Private Buyer/);
    const performance = await request('/vendor/performance', { cookie: vendor });
    assert.match(performance.text, /2 buyer requests · 1 views/);
    assert.doesNotMatch(performance.text, /Private Buyer|buyer@example/);
    const interestPath = '/vendor/buyer-interest?property=' + propertyId;
    assert.equal((await request(interestPath)).status, 303);
    const brokerInterest = await request(interestPath, { cookie: broker });
    assert.doesNotMatch(brokerInterest.text, /Workflow Villa|Private Buyer|Buyer enquiry received/);
    const interest = await request(interestPath, { cookie: vendor });
    assert.equal(interest.status, 200);
    assert.match(interest.text, /Buyer enquiries<\/h3><p>1<\/p>/);
    assert.match(interest.text, /Site visit requests<\/h3><p>1<\/p>/);
    assert.match(interest.text, /Buyer enquiry received/);
    assert.match(interest.text, /Site visit requested/);
    assert.doesNotMatch(interest.text, /Private Buyer|buyer@example|9000000000|A home in Bengaluru|2099/);
    const unrelatedVendorEmail = 'unrelated-vendor@example.test';
    assert.equal((await request('/vendor/register', { data: { ...partner, email: unrelatedVendorEmail } })).status, 202);
    const editAccounts = await request('/admin/accounts', { cookie: admin });
    assert.equal((await request('/admin/account', { cookie: admin, data: {
      csrf: csrf(editAccounts), email: unrelatedVendorEmail, status: 'Pending', version: '0', vendor: 'on',
    } })).status, 303);
    const unrelatedPending = await login('vendor', unrelatedVendorEmail);
    const pendingInterest = await request(interestPath, { cookie: unrelatedPending.cookie });
    assert.match(pendingInterest.text, /Property tools are not enabled yet/);
    assert.doesNotMatch(pendingInterest.text, /Workflow Villa|Private Buyer|Buyer enquiry received/);
    const morePendingVendors = await request('/admin/vendors?status=Pending', { cookie: admin });
    const reviewUnrelated = (status, recordVersion) => request('/admin/vendor-access', { cookie: admin, data: {
      csrf: csrf(morePendingVendors), email: unrelatedVendorEmail, status, version: recordVersion,
    } });
    assert.equal((await reviewUnrelated('Rejected', '1')).status, 303);
    assert.equal((await reviewUnrelated('Active', '1')).status, 409);
    assert.equal((await login('vendor', unrelatedVendorEmail)).status, 401);
    assert.equal((await reviewUnrelated('Active', '2')).status, 303);
    const unrelated = await login('vendor', unrelatedVendorEmail);
    const foreign = await request(interestPath, { cookie: unrelated.cookie });
    assert.equal(foreign.status, 404);
    assert.doesNotMatch(foreign.text, /Workflow Villa|Private Buyer|Buyer enquiry received/);
    assert.match((await request('/vendor/buyer-interest', { cookie: unrelated.cookie })).text, /No listings yet/);
    const activeVendors = await request('/admin/vendors?status=Active', { cookie: admin });
    const changeVendor = (status, recordVersion) => request('/admin/vendor-access', { cookie: admin, data: {
      csrf: csrf(activeVendors), email: 'vendor@example.test', version: recordVersion, status,
    } });
    const activeProfile = await request('/vendor/profile', { cookie: vendor });
    const beforeSuspension = Number(version(activeProfile));
    assert.match(activeVendors.text, /Suspend access/);
    assert.equal((await changeVendor('Suspended', String(beforeSuspension))).status, 303);
    assert.equal((await request(interestPath, { cookie: vendor })).status, 403);
    assert.equal((await login('vendor', 'vendor@example.test')).status, 401);
    assert.equal((await request('/vendor/register', { data: { ...partner, email: 'vendor@example.test' } })).status, 202);
    assert.equal((await login('partner', 'vendor@example.test')).status, 401);
    assert.match((await request('/property/' + propertyId)).text, /Workflow Villa/);
    const suspendedVendors = await request('/admin/vendors?status=Suspended', { cookie: admin });
    assert.match(suspendedVendors.text, /Restore access/);
    assert.equal((await changeVendor('Active', String(beforeSuspension + 1))).status, 303);
    assert.equal((await request(interestPath, { cookie: vendor })).status, 200);
    const sharedAccounts = await request('/admin/accounts', { cookie: admin });
    assert.equal((await request('/admin/account', { cookie: admin, data: {
      csrf: csrf(sharedAccounts), email: unrelatedVendorEmail, status: 'Active', version: '3', vendor: 'on', broker: 'on',
    } })).status, 303);
    const dualRoleBroker = await login('partner', unrelatedVendorEmail);
    const dualProperties = await request('/partner/dashboard', { cookie: dualRoleBroker.cookie });
    assert.match(dualProperties.text, />My Properties</);
    assert.match(dualProperties.text, />Lead Pool</);
    assert.doesNotMatch(dualProperties.text, /Approval pending/);
    const dualLeads = await request('/broker/leads', { cookie: dualRoleBroker.cookie });
    assert.equal(dualLeads.status, 200);
    assert.doesNotMatch(dualLeads.text, /Private Buyer|awaiting approval/);
    const sharedSignout = await request('/partner/logout', {
      cookie: dualRoleBroker.cookie, data: { csrf: csrf(dualLeads) },
    });
    assert.equal(sharedSignout.location, '/partner/login');
    assert.equal(sharedSignout.cookie, 'rivano_session=');
    assert.equal((await reviewUnrelated('Suspended', '4')).status, 303);
    assert.equal((await request('/vendor/dashboard', { cookie: unrelated.cookie })).status, 403);
    assert.equal((await request('/broker/dashboard', { cookie: dualRoleBroker.cookie })).status, 200);
    const profile = await request('/vendor/profile', { cookie: vendor });
    assert.equal((await request('/vendor/profile', { cookie: vendor, data: { ...vendorBasics, name: 'Updated Vendor',
      csrf: csrf(profile), version: version(profile) } })).status, 303);
    assert.match((await request('/vendor/profile', { cookie: vendor })).text, /Updated Vendor/);

    const secondEmail = 'second-broker@example.test';
    assert.equal((await request('/broker/register', { data: { ...partner, email: secondEmail } })).status, 202);
    const partnerAccounts = await request('/admin/accounts', { cookie: admin });
    assert.equal((await request('/admin/account', { cookie: admin,
      data: { csrf: csrf(partnerAccounts), email: secondEmail, version: '0', status: 'Active', broker: 'on' } })).status, 303);
    const { cookie: secondBroker } = await login('broker', secondEmail);
    assert.ok(secondBroker);
    const visitLead = await request('/admin/leads?q=Site', { cookie: admin });
    assert.doesNotMatch(visitLead.text, /Private Buyer/);
    const newLeads = await request('/admin/leads?status=New', { cookie: admin });
    assert.match(newLeads.text, /Site visit request/);
    assert.equal((await request('/admin/lead', { cookie: admin, data: {
      csrf: csrf(newLeads), id: id(newLeads), version: version(newLeads), status: 'New',
      poolLocation: 'Bengaluru', poolCategory: 'Villas', poolBudget: '20000000',
    } })).status, 303);
    const firstPool = await request('/broker/lead-pool', { cookie: broker });
    const secondPool = await request('/broker/lead-pool', { cookie: secondBroker });
    assert.match(firstPool.text, /Villas · Bengaluru/);
    assert.doesNotMatch(firstPool.text, /Private Buyer|buyer@example|A home in Bengaluru/);
    const vendorPool = await request('/broker/lead-pool', { cookie: vendor });
    assert.match(vendorPool.text, /Lead tools are awaiting approval/);
    assert.doesNotMatch(vendorPool.text, /Claim/);
    const claims = await Promise.all([[broker, firstPool], [secondBroker, secondPool]].map(([cookie, page]) =>
      request('/broker/claim', { cookie, data: { csrf: csrf(page), id: id(page), version: version(page) } })));
    assert.deepEqual(claims.map(item => item.status).sort(), [303, 409]);
    const winner = claims[0].status === 303 ? broker : secondBroker;
    const other = winner === broker ? secondBroker : broker;
    assert.match((await request('/broker/site-visits', { cookie: winner })).text, /Requested visit/);
    assert.doesNotMatch((await request('/broker/site-visits', { cookie: other })).text, /Private Buyer/);
    const reviewListing = await request('/admin/properties', { cookie: admin });
    assert.equal((await request('/admin/property', { cookie: admin, data: { ...property, id: propertyId,
      csrf: csrf(reviewListing), version: version(reviewListing), owner: 'vendor@example.test',
      status: 'Corrections requested', broker: 'broker@example.test', feedback: 'Confirm parking area' } })).status, 303);
    assert.match((await request('/vendor/properties', { cookie: vendor })).text, /Confirm parking area/);
    assert.equal((await request('/property/' + propertyId)).status, 404);
    assert.match((await request('/broker/properties', { cookie: broker })).text, /Workflow Villa.*Assigned to you/);
    assert.doesNotMatch((await request('/broker/properties', { cookie: secondBroker })).text, /Workflow Villa/);
    const latestProfile = await request('/vendor/profile', { cookie: vendor });
    assert.equal((await request('/vendor/password', { cookie: vendor, data: { csrf: csrf(latestProfile),
      version: version(latestProfile), currentPassword: password, newPassword: 'new-123' } })).status, 422);
    const changed = await request('/vendor/password', { cookie: vendor, data: { csrf: csrf(latestProfile),
      version: version(latestProfile), currentPassword: password, newPassword: 'new-1234' } });
    assert.equal(changed.status, 303);
    assert.equal((await request('/vendor/profile', { cookie: vendor })).status, 303);
    assert.equal((await request('/vendor/profile', { cookie: changed.cookie })).status, 200);

    const finance = await request('/consult?topic=finance');
    assert.equal(finance.status, 200);
    assert.match(finance.text, /<option value="Finance" selected>/);
    assert.equal((await request('/consult', { data: {
      name: 'Financing Enquiry', phone: '9000000012', intent: 'Finance', consent: 'on', message: 'Need help with loan options',
    } })).status, 303);
    const financeLead = await request('/admin/leads?q=Financing+Enquiry', { cookie: admin });
    assert.match(financeLead.text, /Source: home loan assistance/);
    assert.equal((await request('/review', { data: { name: 'No Consent', contact: 'x@example.test', rating: '5', message: 'Missing consent' } })).status, 422);
    assert.equal((await request('/review', { data: { name: 'Reviewer', city: 'Wardha', contact: 'reviewer@example.test', rating: '5', message: 'Helpful process', service: 'Bought a property', consent: 'on' } })).status, 200);
    assert.doesNotMatch((await request('/')).text, /Helpful process/);
    const reviews = await request('/admin/reviews', { cookie: admin });
    assert.equal((await request('/admin/review', { cookie: admin,
      data: { csrf: csrf(reviews), version: version(reviews), id: id(reviews), status: 'Published' } })).status, 303);
    const home = (await request('/')).text;
    assert.match(home, /Helpful process/);
    assert.doesNotMatch(home, /reviewer@example\.test/);

    // New public pages render.
    for (const path of ['/resources', '/locations', '/location/nagpur', '/privacy', '/terms', '/about', '/review', '/category/na-plots']) {
      assert.equal((await request(path)).status, 200, path);
    }

    // Consultation creates a CRM lead; honeypot submissions are dropped; brokers only see assigned leads.
    assert.equal((await request('/consult', { data: { name: 'Consult Person', phone: '9000000002', intent: 'Consultation', district: 'Wardha', consent: 'on' } })).status, 303);
    assert.equal((await request('/consult', { data: { name: 'Bot Person', phone: '9000000003', consent: 'on', website: 'spam' } })).status, 303);
    assert.equal((await request('/consult', { data: { name: 'No Consent', phone: '9000000004' } })).status, 422);
    const leadsAfter = (await request('/admin/leads', { cookie: admin })).text;
    assert.match(leadsAfter, /Consult Person/);
    assert.match(leadsAfter, /District: Wardha/);
    assert.doesNotMatch(leadsAfter, /Bot Person/);
    assert.doesNotMatch((await request('/broker/leads', { cookie: broker })).text, /Consult Person/);

    // The AI chat endpoint answers JSON and reports when no provider is configured.
    const chat = await fetch(base + '/chat-api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'EMI?' }] }) });
    assert.equal(chat.status, 503);
    assert.deepEqual(await chat.json(), { error: 'unavailable' });

    // Listing a property requires a partner account.
    assert.equal((await request('/sell')).location, '/partner/register?next=/vendor/properties');
    assert.equal((await request('/sell', { data: { name: 'Owner One', email: 'owner@example.test', phone: '9000000005', category: 'Villas',
      title: 'Anonymous villa', village: 'Hingna', areaValue: '5', areaUnit: 'acre', price: '7500000', consent: 'on' } })).location, '/partner/register?next=/vendor/properties');
    assert.doesNotMatch((await request('/admin/leads?q=owner', { cookie: admin })).text, /Anonymous villa/);
    assert.equal((await request('/partner/register', { data: { name: 'Approval Partner', phone: '9000000077', consent: 'on', password, email: 'approval-partner@example.test' } })).status, 202);
    const approvalPartner = await request('/partner/login', { data: { email: 'approval-partner@example.test', password, next: '/vendor/properties' } });
    assert.equal(approvalPartner.location, '/vendor/properties');
    const owner = approvalPartner.cookie;
    assert.equal((await request('/sell', { cookie: owner })).location, '/vendor/properties');
    assert.equal((await request('/partner/login?next=/vendor/properties')).text.includes('name="next" value="/vendor/properties"'), true);
    assert.doesNotMatch((await request('/partner/login?next=https://evil.example')).text, /evil\.example/);

    // Attached photos become public when their listing is published.
    const ownProperties = await request('/vendor/properties', { cookie: owner });
    assert.match(ownProperties.text, /action="\/vendor\/property" enctype="multipart\/form-data"/);
    assert.match(ownProperties.text, /type="file" name="photos"[^>]*multiple/);
    const listing = new FormData();
    const submission = ownProperties.text.match(/name="submission" value="([^"]+)"/)?.[1];
    assert.ok(submission);
    listing.set('submission', submission);
    for (const [key, value] of Object.entries({ name: 'Approval Cottage', location: 'Hingna, Nagpur', area: '1200 sq ft',
      category: 'Independent Houses', description: 'A cottage for review.', price: '9000000', status: 'Draft', csrf: csrf(ownProperties) })) {
      listing.set(key, value);
    }
    listing.set('photos', new File(['%PDF-test'], 'front.jpg', { type: 'image/jpeg' }));
    assert.equal((await request('/vendor/property', { cookie: owner, data: listing })).status, 422);
    assert.doesNotMatch((await request('/vendor/properties', { cookie: owner })).text, /Approval Cottage/);
    listing.set('photos', new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])], 'front.jpg', { type: 'image/jpeg' }));
    listing.delete('area');
    const missingArea = await request('/vendor/property', { cookie: owner, data: listing });
    assert.equal(missingArea.status, 422);
    assert.match(missingArea.text, /Enter a valid property area/);
    assert.match(missingArea.text, /name="name"[^>]+value="Approval Cottage"/);
    assert.match(missingArea.text, new RegExp('name="submission" value="' + submission + '"'));
    listing.set('area', '1200 sq ft');
    const savedListing = await request('/vendor/property', { cookie: owner, data: listing });
    assert.equal(savedListing.status, 303);
    const retried = await request('/vendor/property', { cookie: owner, data: listing });
    assert.equal(retried.status, 303);
    assert.equal(retried.location, savedListing.location);
    const withCottage = await request(savedListing.location, { cookie: owner });
    assert.match(withCottage.text, /Property saved/);
    const savedUrl = new URL(savedListing.location, base);
    assert.equal(savedUrl.hash, '#listing-' + savedUrl.searchParams.get('saved'));
    assert.match(withCottage.text, /Photos and files \(1\)/);
    assert.match(withCottage.text, /Publish property/);
    const cottageId = savedUrl.searchParams.get('saved');
    assert.equal((await request('/property/' + cottageId)).status, 404);
    const reviewData = { id: cottageId, version: '0', csrf: csrf(withCottage) };
    assert.equal((await request('/vendor/property-submit', { cookie: owner, data: { ...reviewData, csrf: 'invalid' } })).status, 403);
    const otherProperties = await request('/vendor/properties', { cookie: changed.cookie });
    assert.equal((await request('/vendor/property-submit', { cookie: changed.cookie, data: { ...reviewData, csrf: csrf(otherProperties) } })).status, 404);
    const reviewRequest = await request('/vendor/property-submit', { cookie: owner, data: reviewData });
    assert.equal(reviewRequest.status, 303);
    assert.match((await request(reviewRequest.location, { cookie: owner })).text, /Submitted for review/);
    assert.equal((await request('/property/' + cottageId)).status, 404);
    assert.match((await request('/vendor/properties', { cookie: owner })).text, /Photos appear automatically/);
    const overview = await request('/admin/dashboard', { cookie: admin });
    assert.match(overview.text, /Properties awaiting approval/);
    assert.match(overview.text, /Approval Cottage/);
    assert.doesNotMatch(overview.text, /Photos awaiting approval|Also approve/);
    assert.match(overview.text, /\/admin\/media\?id=[^"]+&amp;file=mock-document&amp;inline=1|\/admin\/media\?id=[^"]+&file=mock-document&inline=1/);
    const cottageVersion = overview.text.match(new RegExp('name="id" value="' + cottageId + '"><input type="hidden" name="version" value="(\\d+)"'))?.[1];
    assert.ok(cottageVersion);
    assert.equal((await request('/media/' + cottageId + '/mock-document')).status, 404);
    assert.equal((await request('/admin/listing-decision', { cookie: owner, data: { csrf: csrf(withCottage), id: cottageId, version: cottageVersion, decision: 'approve' } })).status, 403);
    assert.equal((await request('/admin/listing-decision', { cookie: admin, data: { csrf: csrf(overview), id: cottageId, version: cottageVersion, decision: 'approve' } })).status, 303);
    assert.match((await request('/property/' + cottageId)).text, /Approval Cottage/);
    assert.equal((await request('/media/' + cottageId + '/mock-document')).status, 200);
    assert.match((await request('/admin/dashboard', { cookie: admin })).text, /Properties awaiting approval<\/h2><span class="count">0</);
    const homeWithApproval = (await request('/')).text;
    assert.match(homeWithApproval, /data-panel="latest">[^]*?Approval Cottage/);
    assert.ok(homeWithApproval.indexOf('id="chapter-3"') < homeWithApproval.indexOf('id="chapter-2"'));
    const afterApproval = await request('/admin/dashboard', { cookie: admin });
    assert.doesNotMatch(afterApproval.text, /Photos to approve/);
    const drafts = await request('/admin/properties?add=1', { cookie: admin });
    assert.match(drafts.text, /id="add-property" open/);
    assert.match(drafts.text, /name="status" value="Published">Publish property/);
    assert.match(drafts.text, /name="status" value="Draft">Save draft/);

    // Admin publishes a structured listing; filters and detail page use it.
    const farm = { name: 'Gumgaon Farm', location: 'Gumgaon, Hingna', district: 'Nagpur', taluka: 'Hingna', village: 'Gumgaon', areaValue: '5', areaUnit: 'acre',
      category: 'Farms & Agricultural Land', description: 'Five irrigated acres.', price: '7500000', status: 'Published', d_irrigation: 'Irrigated', highlights: 'Borewell, tar road', order: '1' };
    assert.equal((await request('/admin/property', { cookie: admin, data: { ...farm, csrf: csrf(drafts) } })).status, 303);
    assert.match((await request('/buy?district=Nagpur&taluka=Hingna&irrigation=Irrigated')).text, /Gumgaon Farm/);
    assert.doesNotMatch((await request('/buy?district=Wardha')).text, /Gumgaon Farm/);
    assert.match((await request('/buy?amin=4&amax=6&unit=acre')).text, /Gumgaon Farm/);
    assert.doesNotMatch((await request('/buy?amin=10&unit=acre')).text, /Gumgaon Farm/);
    const farmId = (await request('/buy?q=x&village=Gumgaon')).text.match(/href="\/property\/([^"]+)"/)[1];
    const farmPage = (await request('/property/' + farmId)).text;
    assert.match(farmPage, /Rivano Trusted/);
    assert.match((await request('/buy?village=Gumgaon')).text, /Rivano Trusted/);
    assert.doesNotMatch((await request('/property/' + cottageId)).text, /Rivano Trusted/);
    const adminFarmCard = await request('/admin/properties', { cookie: admin });
    const farmVersion = adminFarmCard.text.match(new RegExp('name="id" value="' + farmId + '"><input type="hidden" name="version" value="(\\d+)"'))?.[1];
    assert.ok(farmVersion);
    assert.equal((await request('/admin/property', { cookie: admin, data: { ...farm, csrf: csrf(adminFarmCard), id: farmId, version: farmVersion } })).status, 303);
    assert.match((await request('/property/' + farmId)).text, /Rivano Trusted/);
    assert.match(farmPage, /Agricultural land details/);
    assert.match(farmPage, /₹15 Lakh \/ acre/);
    assert.match(farmPage, /application\/ld\+json/);
    assert.match((await request('/location/nagpur')).text, /Gumgaon Farm/);

    const addPhoto = new FormData();
    addPhoto.set('id', cottageId);
    addPhoto.set('csrf', csrf(await request('/vendor/properties', { cookie: owner })));
    addPhoto.set('file', new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])], 'additional.jpg', { type: 'image/jpeg' }));
    assert.equal((await request('/vendor/media', { cookie: owner, data: addPhoto })).status, 303);
    assert.match((await request('/buy')).text, /Approval Cottage/);
    assert.equal((await request('/media/' + cottageId + '/mock-document')).status, 200);

    const directListing = new FormData();
    for (const [key, value] of Object.entries({ name: 'Direct Publish Home', location: 'Nagpur', area: '1000 sq ft',
      category: 'Independent Houses', description: 'Ready to list.', price: '8000000', status: 'Pending', adminListed: 'true',
      csrf: csrf(await request('/vendor/properties', { cookie: owner })) })) directListing.set(key, value);
    const largerPhoto = new Uint8Array(3_500_000);
    largerPhoto.set([0xff, 0xd8, 0xff, 0xe0]);
    directListing.set('photos', new File([largerPhoto], 'launch.jpg', { type: 'image/jpeg' }));
    const directSave = await request('/vendor/property', { cookie: owner, data: directListing });
    assert.equal(directSave.status, 303);
    const directId = new URL(directSave.location, base).searchParams.get('saved');
    const directCard = await request(directSave.location, { cookie: owner });
    assert.match(directCard.text, /action="\/vendor\/property-publish"/);
    const directForm = { id: directId, version: '0', csrf: csrf(directCard) };
    assert.equal((await request('/vendor/property-publish', { cookie: owner, data: { ...directForm, csrf: 'invalid' } })).status, 403);
    assert.equal((await request('/vendor/property-publish', { cookie: changed.cookie, data: { ...directForm, csrf: csrf(otherProperties) } })).status, 404);
    assert.equal((await request('/property/' + directId)).status, 404);
    const directlyPublished = await request('/vendor/property-publish', { cookie: owner, data: directForm });
    assert.equal(directlyPublished.status, 303);
    assert.match((await request(directlyPublished.location, { cookie: owner })).text, /Property published/);
    assert.match((await request('/buy')).text, /Direct Publish Home/);
    assert.doesNotMatch((await request('/property/' + directId)).text, /Rivano Trusted/);
    assert.equal((await request('/media/' + directId + '/mock-document')).status, 200);
    const publishedCard = await request(directlyPublished.location, { cookie: owner });
    assert.match(publishedCard.text, /Delete property and files/);
    const deleteForm = { id: directId, version: '1', csrf: csrf(publishedCard), confirm: 'on' };
    assert.equal((await request('/vendor/property-delete', { cookie: owner, data: { ...deleteForm, confirm: '' } })).status, 422);
    assert.equal((await request('/vendor/property-delete', { cookie: changed.cookie, data: { ...deleteForm, csrf: csrf(otherProperties) } })).status, 404);
    const firstDelete = await request('/vendor/property-delete', { cookie: owner, data: deleteForm });
    assert.equal(firstDelete.status, 303);
    assert.equal((await request('/property/' + directId)).status, 404);
    assert.equal((await request('/media/' + directId + '/mock-document')).status, 404);
    const pendingCleanup = await request(firstDelete.location, { cookie: owner });
    assert.match(pendingCleanup.text, /Retry file deletion/);
    const cleanup = await request('/vendor/property-delete', { cookie: owner, data: { ...deleteForm, version: '3' } });
    assert.equal(cleanup.location, '/vendor/properties?deleted=1');
    assert.doesNotMatch((await request(cleanup.location, { cookie: owner })).text, /Direct Publish Home/);
    assert.doesNotMatch((await request('/buy')).text, /Direct Publish Home/);


    // Website content: hidden sections and statistics; audit log.
    const content = await request('/admin/content', { cookie: admin });
    assert.equal((await request('/admin/content', { cookie: admin, data: { csrf: csrf(content), headline: 'Land you can trust', 'stat-mode-active': 'auto', 'stat-mode-years': 'manual', 'stat-value-years': '3+',
      'sec-on-stats': 'on', 'sec-order-stats': '10', 'sec-on-consult': 'on', 'sec-order-consult': '20', 'svc-on-buy': 'on', phone: '+91 90000 00000', whatsapp: '919000000000' } })).status, 303);
    const updated = (await request('/')).text;
    assert.match(updated, /Land you can trust/);
    assert.match(updated, /Years of Experience/);
    assert.doesNotMatch(updated, /Happy Customers<\/span>/);
    assert.doesNotMatch(updated, /The Rivano Advantage/);
    assert.match(updated, /wa\.me\/919000000000/);
    assert.equal((await request('/consult', { data: { intent: 'Shortlist', name: 'Shortlist Buyer', phone: '9000000020', consent: 'on',
      category: 'Villas', location: 'NoMatch', budget: '20L' } })).location, '/thanks?kind=shortlist');
    assert.match((await request('/admin/leads?q=Shortlist+Buyer', { cookie: admin })).text, /Locality: NoMatch/);
    const whatsapp = await request('/property-whatsapp/' + farmId);
    assert.equal(whatsapp.status, 303);
    const whatsappUrl = new URL(whatsapp.location);
    assert.equal(whatsappUrl.hostname, 'wa.me');
    assert.match(whatsappUrl.searchParams.get('text'), /Gumgaon Farm/);
    assert.match((await request('/admin/dashboard', { cookie: admin })).text, /1 WhatsApp clicks/);
    assert.match((await request('/admin/activity', { cookie: admin })).text, /Saved settings/);
    assert.equal((await request('/admin/activity', { cookie: broker })).status, 403);
    const mailVendor = 'mail-check@example.test';
    assert.equal((await request('/partner/register', { data: { name: 'Mail Check Partner', email: mailVendor,
      phone: '9000000018', password, consent: 'on' } })).status, 202);
    const approvalQueue = await request('/admin/dashboard', { cookie: admin });
    const approvalAction = { csrf: csrf(approvalQueue), email: mailVendor, decision: 'approve', version: '0' };
    const approvedMail = await request('/admin/partner-decision', { cookie: admin, data: approvalAction });
    assert.equal(approvedMail.location, '/admin/dashboard?approvalEmail=sent');
    assert.match((await request(approvedMail.location, { cookie: admin })).text, /Approval email sent/);
    assert.equal((await request('/admin/partner-decision', { cookie: admin, data: approvalAction })).status, 409);
    const messages = (await readFile(join(folder, 'test-mail.jsonl'), 'utf8')).trim().split('\n').map(JSON.parse);
    const approvalMessages = messages.filter(message => message.to.includes(mailVendor));
    assert.equal(approvalMessages.length, 1);
    assert.match(approvalMessages[0].text, /https:\/\/rivanorealty\.in\/partner\/login/);

  } finally {
    if (server.exitCode === null) {
      const exited = once(server, 'exit');
      server.kill();
      await exited;
    }
    await rm(folder, { recursive: true, force: true });
  }
});
