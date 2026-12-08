/**
 * Admin sessiyası — imzalı token (HMAC-SHA256), serverdə vəziyyət saxlamır.
 * Format: <bitmə_vaxtı>.<imza>
 */
export const SESSION_TTL = 12 * 60 * 60 * 1000;

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  const bytes = new Uint8Array(sig);
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

export async function signToken(secret, ttl) {
  const exp = Date.now() + (ttl || SESSION_TTL);
  return exp + '.' + (await hmacHex(secret, 'admin:' + exp));
}

export async function verifyToken(secret, token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = await hmacHex(secret, 'admin:' + exp);
  if (expected.length !== parts[1].length) return false;
  // sabit vaxtlı müqayisə
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts[1].charCodeAt(i);
  return diff === 0;
}
