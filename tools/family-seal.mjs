// 우리 가족 책 잠그기 (Node 18+). 비밀번호 없이 공개 열쇠(family/key.json)만으로 잠가요.
// 사용: node tools/family-seal.mjs <원본폴더> [저장소폴더=.]
//   원본폴더/shelf.json      : [{ id, title, sub, big, c1, c2, ink }, ...]  (책 목록, 이것도 잠겨서 올라감)
//   원본폴더/<id>/index.html : 동화. 그 안의 "img/파일" 경로 그림은 자동으로 파일 안에 넣어서 같이 잠김.
// 결과: family/shelf.json, family/books/<id>.json  (암호문만). 원본폴더는 절대 저장소에 넣지 말 것.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join, extname } from 'node:path';
const { subtle: S, getRandomValues } = globalThis.crypto;
const rnd = n => globalThis.crypto.getRandomValues(new Uint8Array(n));
const b64 = u => Buffer.from(u).toString('base64');
const [src, repo = '.'] = process.argv.slice(2);
if (!src) { console.error('사용: node tools/family-seal.mjs <원본폴더> [저장소폴더]'); process.exit(1); }
const keyFile = JSON.parse(readFileSync(join(repo, 'family/key.json'), 'utf8'));
const pub = await S.importKey('jwk', { kty: 'EC', crv: 'P-256', x: keyFile.pub.x, y: keyFile.pub.y, ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, false, []);

async function seal(text) {
  const eph = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const bits = await S.deriveBits({ name: 'ECDH', public: pub }, eph.privateKey, 256);
  const salt = rnd(16), iv = rnd(12);
  const k = await S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: new TextEncoder().encode('dodam-family-v1') },
    await S.importKey('raw', bits, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = await S.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(text));
  const e = await S.exportKey('jwk', eph.publicKey);
  return JSON.stringify({ v: 1, epk: { x: e.x, y: e.y }, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const inline = (html, dir) => html.replace(/(["'(])(img\/[^"')]+)(["')])/g, (m, a, p, z) => {
  const f = join(dir, p); if (!existsSync(f)) throw new Error('그림 없음: ' + f);
  return a + `data:${MIME[extname(f).toLowerCase()] || 'application/octet-stream'};base64,` + readFileSync(f).toString('base64') + z;
});

const shelf = JSON.parse(readFileSync(join(src, 'shelf.json'), 'utf8'));
const out = join(repo, 'family/books'); mkdirSync(out, { recursive: true });
const keep = new Set();
for (const b of shelf) {
  if (!/^[a-z0-9-]+$/.test(b.id)) throw new Error('id는 영문 소문자/숫자/- 만: ' + b.id);
  const html = inline(readFileSync(join(src, b.id, 'index.html'), 'utf8'), join(src, b.id));
  writeFileSync(join(out, b.id + '.json'), await seal(html)); keep.add(b.id + '.json');
  console.log('잠금 완료:', b.id, Math.round(html.length / 1024) + 'KB');
}
for (const f of readdirSync(out)) if (!keep.has(f)) { unlinkSync(join(out, f)); console.log('목록에 없어 삭제:', f); }
writeFileSync(join(repo, 'family/shelf.json'), await seal(JSON.stringify(shelf)));
console.log('책 목록 잠금 완료:', shelf.length + '권');
