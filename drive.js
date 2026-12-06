import { createSign, randomUUID } from 'node:crypto';

let cachedToken;

export function driveEnabled() {
  return Boolean(process.env.GOOGLE_DRIVE_FOLDER_ID && process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON);
}

async function token() {
  if (cachedToken && cachedToken.expires > Date.now()) return cachedToken.value;
  const { client_email: issuer, private_key: key } = JSON.parse(process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON);
  const endpoint = 'https://oauth2.googleapis.com/token';
  const now = Math.floor(Date.now() / 1000);
  const encode = data => Buffer.from(JSON.stringify(data)).toString('base64url');
  const unsigned = encode({ alg: 'RS256', typ: 'JWT' }) + '.' + encode({
    iss: issuer, scope: 'https://www.googleapis.com/auth/drive.file', aud: endpoint, iat: now, exp: now + 3600,
  });
  const assertion = unsigned + '.' + createSign('RSA-SHA256').update(unsigned).sign(key, 'base64url');
  const response = await fetch(endpoint, {
    method: 'POST', signal: AbortSignal.timeout(8000), redirect: 'error',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!response.ok) throw new Error('Google authentication failed');
  const data = await response.json();
  cachedToken = { value: data.access_token, expires: Date.now() + (data.expires_in - 60) * 1000 };
  return cachedToken.value;
}

async function driveFetch(path, options = {}, acceptedStatus) {
  const response = await fetch('https://www.googleapis.com/' + path, {
    ...options, signal: AbortSignal.timeout(12000), redirect: 'error',
    headers: { ...options.headers, Authorization: 'Bearer ' + await token() },
  });
  if (!response.ok && response.status !== acceptedStatus) throw new Error('Drive HTTP ' + response.status);
  return response;
}

export function detectFile(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (bytes.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  return null;
}

export async function uploadToDrive(bytes, type) {
  const name = 'rivano-' + randomUUID() + '.' + type.split('/')[1];
  const boundary = 'rivano-' + randomUUID();
  const metadata = JSON.stringify({ name, parents: [process.env.GOOGLE_DRIVE_FOLDER_ID] });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${type}\r\n\r\n`),
    bytes, Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  const response = await driveFetch('upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id', {
    method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary }, body,
  });
  return { ...(await response.json()), type };
}

export function readDriveFile(id) {
  return driveFetch('drive/v3/files/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true');
}

export async function deleteDriveFile(id) {
  await driveFetch('drive/v3/files/' + encodeURIComponent(id) + '?supportsAllDrives=true', { method: 'DELETE' }, 404);
}
