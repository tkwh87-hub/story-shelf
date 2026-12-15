// 주제별 책장 목록 (첫 화면에 3개씩 보여요). 책은 모두 잠금 칸(family/)에만 들어가고,
// 원본 shelf.json 의 각 책에 "topic": "<아래 id>" 를 적으면 그 책장에 꽂혀요.
// 새 주제를 만들려면 여기 한 줄 추가 + sw.js VERSION 올리기.
window.TOPICS = [
  { id: 'family',  name: '가족 사랑',   big: '💞', c1: '#ff9ccb', c2: '#ffe3f1', ink: '#7a2c5a' },
  { id: 'habit',   name: '생활 습관',   big: '🪥', c1: '#6cc6ff', c2: '#dff3ff', ink: '#1f4f7a' },
  { id: 'brave',   name: '용기·도전',   big: '🦸', c1: '#ff9f5a', c2: '#ffe6cf', ink: '#7a3d12' },
  { id: 'feel',    name: '감정',        big: '😊', c1: '#ffd84d', c2: '#fff6cf', ink: '#6b5310' },
  { id: 'share',   name: '나누기·배려', big: '🤝', c1: '#b58cff', c2: '#ece2ff', ink: '#4b2a7a' },
  { id: 'letters', name: '한글·숫자 놀이', big: 'ㄱ1A', c1: '#ff8fa8', c2: '#ffe0e7', ink: '#7a2238' },
  { id: 'dino',    name: '공룡 친구들', big: '🦖', c1: '#7ed957', c2: '#e3f7d4', ink: '#2f5a22' },
  { id: 'nature',  name: '자연·동물',   big: '🌳', c1: '#4fd1b5', c2: '#dcf7f0', ink: '#1d5a4c' },
  { id: 'dream',   name: '상상 모험',   big: '🚀', c1: '#7b8cff', c2: '#e0e5ff', ink: '#28307a' },
];
// 주제가 없거나 목록에 없는 책이 있으면 이 칸이 (열쇠로 연 뒤에만) 나타나요.
window.TOPIC_ETC = { id: 'etc', name: '그 밖의 책', big: '📦', c1: '#c9b8a6', c2: '#f3ece4', ink: '#5a4632' };
