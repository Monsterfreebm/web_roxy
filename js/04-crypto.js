/* ---------- identité & chiffrement ---------- */
/* compte = code de 11 caractères : la paire de clés Ed25519 en est dérivée (PBKDF2 lent), le même code redonne donc le même identifiant */
const ACC_SALT = 'roxy-account-v1', ACC_ITER = 600000, ACC_RE = /^[a-hjkmnp-z2-9]{11}$/;
const accNorm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const accFmt = c => String(c || '').toUpperCase().replace(/^(.{4})(.{4})(.{3})$/, '$1-$2-$3');
function accKeys(seed) {
  const priv = C.createPrivateKey({ key: B.concat([B.from('302e020100300506032b657004220420', 'hex'), seed]), format: 'der', type: 'pkcs8' });
  return { pub: C.createPublicKey(priv).export({ type: 'spki', format: 'der' }).toString('base64'), priv: priv.export({ type: 'pkcs8', format: 'der' }).toString('base64') };
}
async function accSeed(code) {
  if (typeof C.pbkdf2Sync === 'function') return C.pbkdf2Sync(code, ACC_SALT, ACC_ITER, 32, 'sha256');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  return B.from(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(ACC_SALT), iterations: ACC_ITER }, k, 256));
}
let keys = store.get('keys', null);
if (!keys) {
  if (typeof C.pbkdf2Sync === 'function') { const code = rid(11); keys = { ...accKeys(C.pbkdf2Sync(code, ACC_SALT, ACC_ITER, 32, 'sha256')), code }; }
  else {
    const kp = C.generateKeyPairSync('ed25519');
    keys = { pub: kp.publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), priv: kp.privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64') };
  }
  store.set('keys', keys);
}
const idPriv = C.createPrivateKey({ key: B.from(keys.priv, 'base64'), format: 'der', type: 'pkcs8' });
// le code public est dérivé de la clé d'identité : il authentifie son propriétaire
const codeOf = pub => { const h = C.createHash('sha256').update(B.from(pub, 'base64')).digest(); let s = ''; for (let i = 0; i < 10; i++) s += ALPH[h[i] % ALPH.length]; return s; };
const MYID = codeOf(keys.pub);
const fingerprint = () => C.createHash('sha256').update(B.from(keys.pub, 'base64')).digest('hex').slice(0, 32).match(/.{4}/g).join(' ');
function enc(key, buf) { const iv = C.randomBytes(12); const ci = C.createCipheriv('aes-256-gcm', key, iv); const ct = B.concat([ci.update(buf), ci.final()]); return B.concat([iv, ct, ci.getAuthTag()]); }
function dec(key, buf) { const de = C.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12)); de.setAuthTag(buf.subarray(buf.length - 16)); return B.concat([de.update(buf.subarray(12, buf.length - 16)), de.final()]); }
const aesKeys = new WeakMap(); /*RB-DEBIT*/
const aesKey = k => { let p = aesKeys.get(k); if (!p) aesKeys.set(k, p = crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt'])); return p; };
async function encFast(key, buf) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(key), buf));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
}
async function decFast(key, u) { return B.from(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, await aesKey(key), u.subarray(12))); }
function sendSec(c, o) { if (!c || !c.open || !c._key) return false; c.send({ t: 'e', d: enc(c._key, B.from(JSON.stringify(o))).toString('base64') }); return true; }
const sec = (id, o) => sendSec(conns.get(id), o);

