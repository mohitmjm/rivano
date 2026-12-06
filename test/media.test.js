import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canReadMedia, deleteMedia, mediaEnabled, readMedia, uploadMedia } from '../media.js';

test('Cloudinary uploads are authenticated and media is fetched with a signed URL', async t => {
  const previous = process.env.CLOUDINARY_URL;
  t.after(() => {
    if (previous === undefined) delete process.env.CLOUDINARY_URL;
    else process.env.CLOUDINARY_URL = previous;
  });
  process.env.CLOUDINARY_URL = 'cloudinary://123456:fake-test-secret@rivano-test';
  const bytes = Buffer.from([255, 216, 255]);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    requests.push(url);
    if (url.pathname.endsWith('/destroy')) {
      assert.equal(options.method, 'POST');
      assert.equal(options.body.get('type'), 'authenticated');
      assert.equal(options.body.get('invalidate'), 'true');
      assert.match(options.body.get('public_id'), /^rivano-[a-f0-9-]+$/);
      assert.match(options.body.get('signature'), /^[a-f0-9]{64}$/);
      return Response.json({ result: 'not found' });
    }
    if (options.method === 'POST') {
      assert.equal(url.href, 'https://api.cloudinary.com/v1_1/rivano-test/image/upload');
      assert.equal(options.body.get('type'), 'authenticated');
      assert.match(options.body.get('signature'), /^[a-f0-9]{64}$/);
      assert.equal(options.body.get('api_key'), '123456');
      assert.deepEqual(Buffer.from(await options.body.get('file').arrayBuffer()), bytes);
      return Response.json({ public_id: options.body.get('public_id'), type: 'authenticated', resource_type: 'image', format: 'jpg', version: 123 });
    }
    assert.equal(url.origin, 'https://res.cloudinary.com');
    assert.match(url.pathname, /^\/rivano-test\/image\/authenticated\/s--.+--\/v123\/rivano-.+\.jpg$/);
    assert.doesNotMatch(url.href, /fake-test-secret/);
    return new Response(bytes);
  });

  assert.equal(mediaEnabled(), true);
  const file = await uploadMedia(bytes, 'image/jpeg');
  assert.equal(file.provider, 'cloudinary');
  assert.equal(canReadMedia(file), true);
  assert.deepEqual(Buffer.from(await (await readMedia(file)).arrayBuffer()), bytes);
  await deleteMedia(file);
  assert.equal(requests.length, 3);
});
