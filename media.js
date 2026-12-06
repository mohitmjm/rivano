import { randomUUID } from 'node:crypto';
import { deleteDriveFile, driveEnabled, readDriveFile, uploadToDrive } from './drive.js';

const formats = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const cloudId = /^rivano-[a-f0-9-]{36}$/;

function cloudinaryConfig() {
  const connection = URL.parse(process.env.CLOUDINARY_URL || '');
  if (connection?.protocol !== 'cloudinary:' || !/^[a-z0-9_-]+$/i.test(connection.hostname) ||
      !/^\d+$/.test(connection.username) || !connection.password) return null;
  return { cloud: connection.hostname, key: connection.username, secret: connection.password };
}

export function mediaEnabled() {
  return Boolean(cloudinaryConfig()) || driveEnabled();
}

export function canReadMedia(file) {
  return file?.provider === 'cloudinary' ? Boolean(cloudinaryConfig()) : Boolean(file) && driveEnabled();
}

export async function uploadMedia(bytes, type) {
  const config = cloudinaryConfig();
  if (!config || !Object.hasOwn(formats, type)) return uploadToDrive(bytes, type);

  const { v2 } = (await import('cloudinary')).default;
  const id = 'rivano-' + randomUUID();
  const params = { timestamp: Math.floor(Date.now() / 1000), public_id: id, type: 'authenticated', overwrite: false };
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) form.set(key, String(value));
  form.set('api_key', config.key);
  form.set('signature', v2.utils.api_sign_request(params, config.secret, 'sha256'));
  form.set('file', new Blob([bytes], { type }), id + '.' + formats[type]);
  const response = await fetch('https://api.cloudinary.com/v1_1/' + config.cloud + '/image/upload', {
    method: 'POST', body: form, redirect: 'error', signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('Cloudinary upload HTTP ' + response.status);
  const saved = await response.json();
  if (saved.public_id !== id || saved.type !== 'authenticated' || saved.resource_type !== 'image' ||
      saved.format !== formats[type] || !Number.isSafeInteger(saved.version)) throw new Error('Unexpected Cloudinary image response');
  return { id, type, provider: 'cloudinary', version: saved.version };
}

export async function readMedia(file) {
  if (file.provider !== 'cloudinary') return readDriveFile(file.id);
  const config = cloudinaryConfig();
  if (!config || !cloudId.test(file.id) || !Object.hasOwn(formats, file.type) || !Number.isSafeInteger(file.version)) {
    throw new Error('Cloudinary image is unavailable');
  }
  const { v2 } = (await import('cloudinary')).default;
  const url = v2.url(file.id, { cloud_name: config.cloud, api_secret: config.secret,
    secure: true, secure_distribution: 'res.cloudinary.com', resource_type: 'image',
    type: 'authenticated', sign_url: true, format: formats[file.type], version: file.version });
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Cloudinary download HTTP ' + response.status);
  return response;
}

export async function deleteMedia(file) {
  if (!canReadMedia(file)) throw new Error('Media storage is unavailable');
  if (file.provider !== 'cloudinary') return deleteDriveFile(file.id);
  const config = cloudinaryConfig();
  if (!cloudId.test(file.id) || !Object.hasOwn(formats, file.type)) throw new Error('Invalid Cloudinary image');
  const { v2 } = (await import('cloudinary')).default;
  const params = { timestamp: Math.floor(Date.now() / 1000), public_id: file.id, type: 'authenticated', invalidate: true };
  const form = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]));
  form.set('api_key', config.key);
  form.set('signature', v2.utils.api_sign_request(params, config.secret, 'sha256'));
  const response = await fetch('https://api.cloudinary.com/v1_1/' + config.cloud + '/image/destroy', {
    method: 'POST', body: form, redirect: 'error', signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('Cloudinary delete HTTP ' + response.status);
  const saved = await response.json();
  if (!['ok', 'not found'].includes(saved.result)) throw new Error('Cloudinary could not delete the image');
}
