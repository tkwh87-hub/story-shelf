// 우리 가족 책 잠금 장치 (브라우저 전용). 비밀번호는 어디에도 저장·전송하지 않아요.
// 열쇠 구조: key.json = { 공개 열쇠, 비밀번호로 잠근 개인 열쇠 }.
// 책 = 공개 열쇠로 잠근 상자(ECDH P-256 + HKDF + AES-GCM). 개인 열쇠가 있어야만 열림.
const FamilyLock = (() => {
  const S = crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
  const b64 = u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ITER = 600000, INFO = te.encode('dodam-family-v1');

  // --- IndexedDB: 이 기기에 '열린 열쇠'(밖으로 꺼낼 수 없는 형태) 기억 ---
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('dodam-family', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const idb = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('k', mode); const r = fn(t.objectStore('k')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
  const remembered = () => idb('readonly', s => s.get('priv')).catch(() => null);
  const remember = k => idb('readwrite', s => s.put(k, 'priv'));
  const forget = () => idb('readwrite', s => s.delete('priv'));

  const pwKey = async (pw, salt, iter) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    await S.importKey('raw', te.encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const importPriv = pk8 => S.importKey('pkcs8', pk8, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);

  // 부모님 설정: 새 열쇠 만들기 → key.json 글자 + 이 기기용 열린 열쇠
  async function create(pw) {
    const kp = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const pub = await S.exportKey('jwk', kp.publicKey), pk8 = await S.exportKey('pkcs8', kp.privateKey);
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await S.encrypt({ name: 'AES-GCM', iv }, await pwKey(pw, salt, ITER), pk8);
    const keyFile = { v: 1, pub: { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y }, lock: { kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) } };
    return { keyFile, priv: await importPriv(pk8) };
  }
  // 비밀번호로 열기. 틀리면 null
  async function unlock(keyFile, pw) {
    const L = keyFile.lock;
    try { return await importPriv(await S.decrypt({ name: 'AES-GCM', iv: unb64(L.iv) }, await pwKey(pw, unb64(L.salt), L.iter), unb64(L.ct))); }
    catch (e) { return null; }
  }
  // 잠긴 상자 열기 → 글자. 다른 열쇠로 잠긴 거면 throw
  async function open(priv, box) {
    const epk = await S.importKey('jwk', { kty: 'EC', crv: 'P-256', x: box.epk.x, y: box.epk.y, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const bits = await S.deriveBits({ name: 'ECDH', public: epk }, priv, 256);
    const hk = await S.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    const k = await S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: unb64(box.salt), info: INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return td.decode(await S.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, k, unb64(box.ct)));
  }
  return { create, unlock, open, remembered, remember, forget };
})();
