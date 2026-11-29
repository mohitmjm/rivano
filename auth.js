import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const lifetime = 8 * 60 * 60;
const cookie = 'rivano_session';
const equal = (first, second) => first.length === second.length && timingSafeEqual(first, second);

export async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + (await derive(password, salt, 64)).toString('hex');
}

export async function checkPassword(password, stored) {
  const candidate = await hashPassword(password, stored?.split(':')[0] || 'unknown-account');
  return Boolean(stored && equal(Buffer.from(candidate), Buffer.from(stored)));
}

export function authFor(secret, secure) {
  function sign(value) {
    return createHmac('sha256', secret).update(value).digest('base64url');
  }

  return {
    session(request) {
      const value = request.headers.cookie?.split(/;\s*/).find(part => part.startsWith(cookie + '='))?.slice(cookie.length + 1);
      if (!value || !secret) return null;
      const [payload, signature] = value.split('.');
      if (!signature || !equal(Buffer.from(sign(payload)), Buffer.from(signature))) return null;
      try {
        const session = JSON.parse(Buffer.from(payload, 'base64url').toString());
        return session.expires > Date.now() ? session : null;
      } catch {
        return null;
      }
    },
    cookie(email, credentialVersion = 0) {
      const attributes = '; Path=/; HttpOnly; SameSite=Lax' + (secure ? '; Secure' : '');
      if (!email) return cookie + '=' + attributes + '; Max-Age=0';
      const payload = Buffer.from(JSON.stringify({
        email, credentialVersion, expires: Date.now() + lifetime * 1000, csrf: randomBytes(24).toString('hex'),
      })).toString('base64url');
      return cookie + '=' + payload + '.' + sign(payload) + attributes + '; Max-Age=' + lifetime;
    },
  };
}
