import assert from 'node:assert/strict';
import test from 'node:test';
import { notifyStaff, notifyVendorApproval } from '../notify.js';

const keys = ['RESEND_API_KEY', 'RIVANO_NOTIFY_EMAIL', 'RIVANO_MAIL_FROM', 'RIVANO_PUBLIC_URL', 'RIVANO_ADMIN_EMAIL'];

function withEnv(values, run) {
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  Object.assign(process.env, values);
  return run().finally(() => {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });
}

test('notifications are skipped without an API key', () => withEnv({ RIVANO_NOTIFY_EMAIL: 'team@example.test' }, async () => {
  const original = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; };
  try {
    assert.equal(await notifyStaff({ subject: 'Test', rows: [] }), false);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
}));

test('notifications send escaped details to Resend and never throw', () => withEnv({
  RESEND_API_KEY: 'test-key', RIVANO_NOTIFY_EMAIL: 'a@example.test, b@example.test',
  RIVANO_MAIL_FROM: 'Rivano <leads@example.test>', RIVANO_PUBLIC_URL: 'https://example.test',
}, async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => { calls.push([url, options]); return new Response('{}', { status: 200 }); };
  try {
    assert.equal(await notifyStaff({ subject: 'New enquiry', path: '/admin/leads', replyTo: 'buyer@example.test',
      rows: [['Name', '<b>Asha</b>'], ['Empty', ''], ['Phone', '9000000000']] }), true);
    const [url, options] = calls[0];
    const body = JSON.parse(options.body);
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    assert.deepEqual(body.to, ['a@example.test', 'b@example.test']);
    assert.equal(body.from, 'Rivano <leads@example.test>');
    assert.equal(body.reply_to, 'buyer@example.test');
    assert.match(body.html, /&lt;b&gt;Asha&lt;\/b&gt;/);
    assert.doesNotMatch(body.html, /Empty/);
    assert.match(body.html, /https:\/\/example\.test\/admin\/leads/);

    globalThis.fetch = async () => new Response('bad', { status: 422 });
    assert.equal(await notifyStaff({ subject: 'x', rows: [] }), false);
    globalThis.fetch = async () => { throw new Error('network down'); };
    assert.equal(await notifyStaff({ subject: 'x', rows: [] }), false);
  } finally {
    globalThis.fetch = original;
  }
}));

test('vendor approval goes only to the vendor with a Partner Login link', () => withEnv({
  RESEND_API_KEY: 'test-key', RIVANO_NOTIFY_EMAIL: 'staff@example.test', RIVANO_MAIL_FROM: 'Rivano <partners@example.test>',
}, async () => {
  const original = globalThis.fetch;
  const messages = [];
  globalThis.fetch = async (_url, options) => {
    messages.push(JSON.parse(options.body));
    return Response.json({ id: 'test-message' });
  };
  try {
    assert.equal(await notifyVendorApproval('vendor@example.test', '<b>Asha</b>'), true);
    assert.deepEqual(messages[0].to, ['vendor@example.test']);
    assert.match(messages[0].subject, /vendor account is approved/);
    assert.match(messages[0].html, /https:\/\/rivanorealty\.in\/partner\/login/);
    assert.match(messages[0].html, /&lt;b&gt;Asha&lt;\/b&gt;/);
    delete process.env.RIVANO_MAIL_FROM;
    assert.equal(await notifyVendorApproval('vendor@example.test', 'Asha'), false);
    assert.equal(messages.length, 1);
  } finally {
    globalThis.fetch = original;
  }
}));
