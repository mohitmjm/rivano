import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import { createRequestHandler } from '../app.js';

test('database outage keeps the homepage available and never confirms unsaved submissions', async () => {
  const unavailable = async () => { throw new Error('Storage HTTP 404'); };
  const server = createServer(createRequestHandler({
    all: unavailable, one: unavailable, add: unavailable,
  })).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const homepage = await fetch(base);
    assert.equal(homepage.status, 200);
    const html = await homepage.text();
    assert.match(html, /Beyond Properties\./);
    assert.match(html, /Listings are temporarily unavailable/);
    assert.doesNotMatch(html, /The Courtyard Villa/);
    assert.equal((await fetch(base + '/buy')).status, 503);
    assert.equal((await fetch(base + '/contact')).status, 200);
    const enquiry = await fetch(base + '/contact', {
      method: 'POST', redirect: 'manual',
      body: new URLSearchParams({ name: 'Example Visitor', email: 'visitor@example.test', phone: '9000000000', message: 'Test' }),
    });
    assert.equal(enquiry.status, 503);
    assert.match(await enquiry.text(), /could not confirm receipt/);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
