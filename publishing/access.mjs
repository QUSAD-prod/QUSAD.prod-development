import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function ownerAccess(directory) {
  const file = join(directory, 'admin-password');
  try {
    writeFileSync(file, randomBytes(32).toString('base64url') + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const key = readFileSync(file, 'utf8').trim();
  if (!/^[\w-]{43}$/.test(key)) throw Error('Invalid admin-password file');
  const expected = Buffer.from(key);
  return value => {
    const input = Buffer.from(value);
    return input.length === expected.length && timingSafeEqual(input, expected);
  };
}

// Entries have the same fixed lifetime and are inserted in expiry order.
// Expire only the oldest prefix instead of scanning the entire map at each login.
export function expiringEntries(limit, lifetime, now = Date.now) {
  const entries = new Map();
  function get(id) {
    const item = entries.get(id);
    if (!item) return;
    if (item.expires > now()) return item.value;
    entries.delete(id);
  }
  function put(id, value) {
    const time = now();
    entries.delete(id);
    for (const [key, item] of entries) {
      if (item.expires > time && entries.size < limit) break;
      entries.delete(key);
    }
    entries.set(id, { expires: time + lifetime, value });
  }
  return { get, put, delete: id => entries.delete(id) };
}
