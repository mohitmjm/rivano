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

    assert.equal((await request('/review', { data: { name: 'Reviewer', rating: '5', message: 'Helpful process' } })).status, 200);
    assert.doesNotMatch((await request('/')).text, /Helpful process/);
    const reviews = await request('/admin/reviews', { cookie: admin });
    assert.equal((await request('/admin/review', { cookie: admin,
      data: { csrf: csrf(reviews), version: version(reviews), id: id(reviews), status: 'Published' } })).status, 303);
    assert.match((await request('/')).text, /Helpful process/);
  } finally {
    if (server.exitCode === null) {
      const exited = once(server, 'exit');
      server.kill();
      await exited;
    }
    await rm(folder, { recursive: true, force: true });
  }
});
