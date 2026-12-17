// 이 기기에 직접 넣은 동화 (제미나이 등에서 만든 HTML 파일 1개).
// 기기 브라우저(IndexedDB)에만 저장돼요. 인터넷·GitHub에 올라가지 않고, 다른 기기와 공유되지 않아요.
(function () {
  const DB = 'my-books', ST = 'books';
  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const tx = async (mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction(ST, mode), req = fn(t.objectStore(ST));
      t.oncomplete = () => ok(req && req.result); t.onerror = () => no(t.error);
    });
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const topics = () => (window.TOPICS || []);
  const topicOf = id => topics().find(t => t.id === id) || window.TOPIC_ETC || { c1: '#ccc', c2: '#eee', ink: '#333' };

  const MyBooks = {
    // 목록은 html 없이 가볍게
    list: async () => { try { return (await tx('readonly', s => s.getAll())).map(({ html, ...b }) => b).sort((a, b) => a.added - b.added); } catch (e) { return []; } },
    get: id => tx('readonly', s => s.get(Number(id))),
    add: b => tx('readwrite', s => s.add({ ...b, added: Date.now() })),
    remove: id => tx('readwrite', s => s.delete(Number(id))),
    esc,
    // 책장 카드 (base: 이 페이지에서 mine.html 까지의 경로)
    card(b, base) {
      const t = topicOf(b.topic);
      return `<a class="book mine" data-id="${b.id}" href="${base}mine.html?id=${b.id}" style="--c1:${t.c1};--c2:${t.c2};--ink:${t.ink}">
        <span class="lk" style="position:absolute;top:6%;right:6%">✨</span><div class="big">${esc(t.big || '📖')}</div><div><div class="t">${esc(b.title)}</div><div class="s">이 기기</div></div></a>`;
    },
    // 내 책 카드를 2초 꾹 누르면 지우기 (아이가 실수로 지우지 않게)
    bindDelete(root, onDone) {
      let timer = 0;
      root.addEventListener('pointerdown', e => {
        const a = e.target.closest('.book.mine'); if (!a) return;
        timer = setTimeout(async () => {
          a.dataset.held = '1';
          const name = a.querySelector('.t').textContent;
          if (confirm(`'${name}' 책을 이 기기에서 지울까요?`)) { await MyBooks.remove(a.dataset.id); onDone && onDone(); }
        }, 2000);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => root.addEventListener(ev, () => clearTimeout(timer)));
      root.addEventListener('click', e => { const a = e.target.closest('.book.mine'); if (a && a.dataset.held) { e.preventDefault(); delete a.dataset.held; } }, true);
      root.addEventListener('contextmenu', e => { if (e.target.closest('.book.mine')) e.preventDefault(); });
    },
    // '동화 추가' 창
    openAdd(topicId, onDone) {
      let box = document.getElementById('addBox');
      if (!box) {
        const css = document.createElement('style');
        css.textContent = `#addBox{position:fixed;inset:0;background:#4b2a6366;display:grid;place-items:center;z-index:99;padding:16px}
#addBox[hidden]{display:none}
#addBox form{background:#fff;border-radius:28px;padding:24px 26px;width:min(520px,100%);font-size:20px;line-height:1.4;color:#4b2a63;box-shadow:0 10px 30px #0003}
#addBox h2{margin:0 0 14px;font-weight:400;color:#ff5fa2;text-align:center}
#addBox label{display:block;margin:12px 0 4px}
#addBox input,#addBox select{width:100%;font:inherit;font-size:20px;padding:10px 14px;border:3px solid #ffc2df;border-radius:14px;background:#fff;color:inherit;user-select:text;-webkit-user-select:text}
#addBox .row{display:flex;gap:10px;justify-content:center;margin-top:20px}
#addBox button{font:inherit;font-size:22px;border:0;border-radius:99px;padding:10px 28px;background:#ff5fa2;color:#fff;box-shadow:0 5px 0 #c43c86}
#addBox button.no{background:#eee;color:#4b2a63;box-shadow:0 5px 0 #ccc}
#addBox .note{font-size:15px;opacity:.7;margin-top:12px;text-align:center}
#addBox .msg{color:#e0457b;min-height:1.4em;font-size:16px;text-align:center;margin-top:8px}`;
        document.head.appendChild(css);
        box = document.createElement('div'); box.id = 'addBox';
        box.innerHTML = `<form autocomplete="off"><h2>➕ 동화 추가</h2>
<label>① 동화 파일 (.html)</label><input type="file" id="addFile" accept=".html,.htm,text/html">
<label>② 책 이름</label><input type="text" id="addTitle" maxlength="30" placeholder="예) 용감한 별님">
<label>③ 책장 (주제)</label><select id="addTopic">${topics().map(t => `<option value="${t.id}">${esc(t.big)} ${esc(t.name)}</option>`).join('')}</select>
<div class="msg" id="addMsg"></div>
<div class="row"><button type="button" class="no" id="addNo">닫기</button><button id="addGo">책장에 넣기</button></div>
<div class="note">이 기기에만 저장돼요 · 지우기: 책을 2초 꾹</div></form>`;
        document.body.appendChild(box);
        const $ = id => box.querySelector('#' + id);
        $('addNo').onclick = () => { box.hidden = true; };
        $('addFile').onchange = async () => {
          const f = $('addFile').files[0]; if (!f) return;
          let name = '';
          try { name = new DOMParser().parseFromString(await f.text(), 'text/html').title.trim(); } catch (e) {}
          $('addTitle').value = (name || f.name.replace(/\.html?$/i, '').replace(/[_-]+/g, ' ')).slice(0, 30);
        };
        box.querySelector('form').onsubmit = async e => {
          e.preventDefault();
          const f = $('addFile').files[0], title = $('addTitle').value.trim();
          if (!f) return $('addMsg').textContent = '동화 파일을 골라 주세요';
          if (!title) return $('addMsg').textContent = '책 이름을 적어 주세요';
          const html = await f.text();
          if (!/<html|<body|<script|<div/i.test(html)) return $('addMsg').textContent = 'HTML 동화 파일이 아니에요';
          try { await MyBooks.add({ title, topic: $('addTopic').value, html }); }
          catch (err) { return $('addMsg').textContent = '저장하지 못했어요 (기기 저장 공간 확인)'; }
          box.hidden = true; box._done && box._done();
        };
      }
      box.querySelector('form').reset(); box.querySelector('#addMsg').textContent = '';
      if (topicId && topics().some(t => t.id === topicId)) box.querySelector('#addTopic').value = topicId;
      box._done = onDone; box.hidden = false;
    },
  };
  window.MyBooks = MyBooks;
})();
