// Opens and seals the admin tools kept inside play/admin.js. The key is never written to a file in this folder.
//   node tools/admin.mjs open <key>             writes the readable tools to tools/admin.src.js (ignored by git)
//   node tools/admin.mjs seal <key>             puts tools/admin.src.js back into play/admin.js, locked with <key>
//   node tools/admin.mjs rekey <old key> <new>  same tools, new key; the old key stops working once the site is updated
//   node tools/admin.mjs new                    suggests a strong key
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as c, randomInt } from 'node:crypto';
const [, , what, key, next] = process.argv, SRC = new URL('admin.src.js', import.meta.url), BOX = new URL('../play/admin.js', import.meta.url), LINE = /^const ADMIN_BOX = '(.*)';$/m;
const clean = s => s.toUpperCase().replace(/[^A-Z0-9]/g, ''), b64 = b => Buffer.from(b).toString('base64');
const derive = async (k, salt) => c.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, await c.subtle.importKey('raw', new TextEncoder().encode(clean(k)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function open(k) {
  const [salt, iv, box] = readFileSync(BOX, 'utf8').match(LINE)[1].split('.').map(s => Buffer.from(s, 'base64'));
  try { return Buffer.from(await c.subtle.decrypt({ name: 'AES-GCM', iv }, await derive(k, salt), box)); } catch (e) { console.error('Wrong key'); process.exit(1); }
}
async function seal(k, code) {
  if (clean(k).length < 12) { console.error('The key needs at least 12 letters or digits: the locked file is public, so a short key can be guessed'); process.exit(1); }
  const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), box = await c.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(k, salt), code);
  writeFileSync(BOX, readFileSync(BOX, 'utf8').replace(LINE, `const ADMIN_BOX = '${[salt, iv, box].map(b64).join('.')}';`));
}
// no vowels and no letters that Vietnamese typing tools turn into accents
const fresh = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => 'BCGHKLMNPQTV23456789'[randomInt(20)]).join('')).join('-');
if (what === 'open' && key) writeFileSync(SRC, await open(key));
else if (what === 'seal' && key) await seal(key, readFileSync(SRC));
else if (what === 'rekey' && key && next) await seal(next, await open(key));
else if (what === 'new') console.log(fresh());
else console.log('open <key> | seal <key> | rekey <old key> <new key> | new');
