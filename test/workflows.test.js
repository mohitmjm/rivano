import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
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
  const password = 'test-only-password-1234';
  const env = { ...process.env, HOST: '127.0.0.1', PORT: String(port),
    RIVANO_SESSION_SECRET: 'test-only-session-secret-that-is-long',
    RIVANO_ADMIN_EMAIL: 'admin@example.test', RIVANO_ADMIN_PASSWORD: password };
  const server = spawn(process.execPath, ['local-server.js'], { cwd: folder, env });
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
        headers: cookie ? { Cookie: cookie } : {}, body: data ? new URLSearchParams(data) : undefined,
      });
      return { status: result.status, text: await result.text(), cookie: result.headers.get('set-cookie')?.split(';')[0] };
    }
    const csrf = result => result.text.match(/name="csrf" value="([^"]+)"/)?.[1];
    const version = result => result.text.match(/name="version" value="([^"]+)"/)?.[1];
    const id = result => result.text.match(/name="id" value="([^"]+)"/)?.[1];
    const login = (role, email) => request('/' + role + '/login', { data: { email, password } });
    assert.equal((await request('/')).status, 200);
    assert.equal((await request('/admin/leads')).status, 303);
    const customer = { name: 'Private Buyer', email: 'buyer@example.test', phone: '9000000000', message: 'A home in Bengaluru' };
    assert.equal((await request('/contact', { data: customer })).status, 303);

    const partner = { name: 'Partner', phone: '9000000001', company: 'Example', location: 'Bengaluru', password };
    for (const role of ['broker', 'vendor']) {
      const email = role + '@example.test';
      assert.equal((await request('/' + role + '/register', { data: { ...partner, email } })).status, 202);
      assert.equal((await login(role, email)).status, 401);
    }

    const { cookie: admin } = await login('admin', 'admin@example.test');
    assert.ok(admin);
    for (const role of ['broker', 'vendor']) {
      const accounts = await request('/admin/accounts', { cookie: admin });
      assert.equal((await request('/admin/account', { cookie: admin,
        data: { csrf: csrf(accounts), version: '0', email: role + '@example.test', status: 'Active', [role]: 'on' } })).status, 303);
    }
    const { cookie: broker } = await login('broker', 'broker@example.test');
    const { cookie: vendor } = await login('vendor', 'vendor@example.test');
    assert.ok(broker && vendor);
    assert.equal((await request('/broker/leads', { cookie: vendor })).status, 403);
    assert.doesNotMatch((await request('/broker/leads', { cookie: broker })).text, /Private Buyer/);
    const adminLeads = await request('/admin/leads', { cookie: admin });
    assert.match(adminLeads.text, /Private Buyer/);
    assert.equal((await request('/admin/lead', { cookie: admin,
      data: { csrf: csrf(adminLeads), version: version(adminLeads), id: id(adminLeads), assigned: 'broker@example.test', status: 'Assigned' } })).status, 303);
    const brokerLeads = await request('/broker/leads', { cookie: broker });
    assert.match(brokerLeads.text, /Private Buyer/);
    assert.equal((await request('/broker/lead', { cookie: broker,
      data: { id: id(brokerLeads), version: version(brokerLeads), status: 'Contacted' } })).status, 403);
    assert.equal((await request('/broker/lead', { cookie: broker,
      data: { csrf: csrf(brokerLeads), id: id(brokerLeads), version: '0', status: 'Contacted' } })).status, 409);
    assert.equal((await request('/broker/lead', { cookie: broker,
      data: { csrf: csrf(brokerLeads), version: version(brokerLeads), id: id(brokerLeads), status: 'Contacted', note: 'Called buyer' } })).status, 303);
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
    assert.equal((await request('/visit', { data: { ...customer, property: propertyId, visit: '2099-01-01T10:00' } })).status, 303);
    assert.doesNotMatch((await request('/vendor/properties', { cookie: vendor })).text, /Private Buyer/);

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
    for (const path of ['/resources', '/locations', '/location/nagpur', '/privacy', '/terms', '/about', '/sell', '/review', '/category/na-plots']) {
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

    // Structured seller submission becomes a draft with location and details.
    assert.equal((await request('/sell', { data: { name: 'Owner One', email: 'owner@example.test', phone: '9000000005', category: 'Farms & Agricultural Land',
      title: 'Irrigated farm near Hingna', state: 'Maharashtra', district: 'Nagpur', taluka: 'Hingna', village: 'Gumgaon', areaValue: '5', areaUnit: 'acre',
      price: '7500000', d_irrigation: 'Irrigated', d_waterSource: 'Borewell', consent: 'on' } })).status, 303);
    const sellLeads = await request('/admin/leads?q=owner', { cookie: admin });
    assert.match(sellLeads.text, /Irrigated farm near Hingna/);
    assert.equal((await request('/admin/seller-draft', { cookie: admin, data: { csrf: csrf(sellLeads), id: id(sellLeads), version: version(sellLeads) } })).status, 303);
    const drafts = await request('/admin/properties', { cookie: admin });
    assert.match(drafts.text, /Gumgaon/);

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
    assert.match(farmPage, /Agricultural land details/);
    assert.match(farmPage, /₹15 Lakh \/ acre/);
    assert.match(farmPage, /application\/ld\+json/);
    assert.match((await request('/location/nagpur')).text, /Gumgaon Farm/);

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
    assert.match((await request('/admin/activity', { cookie: admin })).text, /Saved settings/);
    assert.equal((await request('/admin/activity', { cookie: broker })).status, 403);
  } finally {
    if (server.exitCode === null) {
      const exited = once(server, 'exit');
      server.kill();
      await exited;
    }
    await rm(folder, { recursive: true, force: true });
  }
});
