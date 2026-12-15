# 동화책장

갤럭시탭 크롬에서 열고 ⋮ → 홈 화면에 추가 하면 앱처럼 쓸 수 있어요.

## 책장 구조
- 첫 화면 = 주제별 책장 (한 줄에 3개, `topics.js`). 모든 책은 잠금 칸(`family/`)에만 들어가요.
- 책을 어느 책장에 꽂을지는 원본 `shelf.json` 의 각 책에 `"topic": "<topics.js 의 id>"` 로 정해요. 주제가 없으면 '그 밖의 책' 칸.
- 새 주제: `topics.js` 에 한 줄 + `sw.js` VERSION 올리기.

## 🔐 우리 가족 책 (비공개)
아이 얼굴을 닮은 캐릭터 책은 `family/` 칸에 **암호문으로만** 올라가요.
- 부모님이 `family/setup.html` 에서 비밀번호로 열쇠를 만들고, 나온 열쇠 글자(비밀번호 없음)를 `family/key.json` 으로 저장.
- 책 원본은 저장소 밖(비공개 폴더)에 두고 `node tools/family-seal.mjs <원본폴더> .` 로 잠가서 `family/books/*.json`, `family/shelf.json` 만 올려요. 잠글 때 비밀번호는 필요 없어요(공개 열쇠 사용).
- 책 틀: `tools/family-book-template.html` (그림은 `img/` 폴더 → 자동으로 안에 넣어서 잠금).
- 암호: ECDH P-256 + HKDF + AES-GCM, 개인 열쇠는 PBKDF2(60만 회)로 비밀번호 잠금. 기기에는 꺼낼 수 없는 열쇠로 기억, 🔒 2초 꾹 누르면 잠김.
