# 동화책장

갤럭시탭 크롬에서 열고 ⋮ → 홈 화면에 추가 하면 앱처럼 쓸 수 있어요.

## 새 동화 넣는 법
1. `books/<폴더이름>/index.html` 로 동화 파일 넣기 (책장 버튼: `location.href='../../'`)
2. `books.js` 에 한 줄 추가
3. `sw.js` 의 `VERSION` 숫자 올리기

## 🔐 우리 가족 책 (비공개)
아이 얼굴을 닮은 캐릭터 책은 `family/` 칸에 **암호문으로만** 올라가요.
- 부모님이 `family/setup.html` 에서 비밀번호로 열쇠를 만들고, 나온 열쇠 글자(비밀번호 없음)를 `family/key.json` 으로 저장.
- 책 원본은 저장소 밖(비공개 폴더)에 두고 `node tools/family-seal.mjs <원본폴더> .` 로 잠가서 `family/books/*.json`, `family/shelf.json` 만 올려요. 잠글 때 비밀번호는 필요 없어요(공개 열쇠 사용).
- 책 틀: `tools/family-book-template.html` (그림은 `img/` 폴더 → 자동으로 안에 넣어서 잠금).
- 암호: ECDH P-256 + HKDF + AES-GCM, 개인 열쇠는 PBKDF2(60만 회)로 비밀번호 잠금. 기기에는 꺼낼 수 없는 열쇠로 기억, 🔒 2초 꾹 누르면 잠김.
