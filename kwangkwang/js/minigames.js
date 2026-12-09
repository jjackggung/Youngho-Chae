// 놀이 문제: 더하기, 빼기, 영어 단어·문장·순서, 틀린 그림 찾기, 미로 찾기, 짝 맞추기
// 틀려도 괜찮아요. 몇 번이든 다시 할 수 있고, 힌트가 나와요.
'use strict';

const MiniGames = (() => {
  const GAMES = {
    add: { name: '더하기 퀴즈', icon: '➕', desc: '바나나를 세어서 더해요', group: 'math' },
    sub: { name: '빼기 퀴즈', icon: '➖', desc: '먹고 남은 바나나는 몇 개?', group: 'math' },
    word: { name: '영어 단어', icon: '🔤', desc: '그림과 영어 단어 짝짓기', group: 'english' },
    sentence: { name: '영어 문장', icon: '📖', desc: '문장을 읽고 그림 고르기', group: 'english' },
    order: { name: '영어 순서', icon: '🧩', desc: '알파벳·단어를 순서대로', group: 'english' },
    diff: { name: '틀린 그림 찾기', icon: '🔍', desc: '두 그림에서 다른 곳 찾기', group: 'play' },
    maze: { name: '미로 찾기', icon: '🌀', desc: '손가락으로 길을 그려요', group: 'play' },
    memory: { name: '짝 맞추기', icon: '🃏', desc: '같은 그림 카드 찾기', group: 'play' },
  };
  const GROUPS = [['math', '수학', '🔢'], ['english', '영어', '🔤'], ['play', '놀이', '🎈']];
  const PRAISE = ['딩동댕! 맞았어!', '우와, 대단해!', '정답이야!', '최고야!', '똑똑하다!'];
  let el = null, cur = null, keyHandler = null;

  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const say = (t) => { try { Voice.say(t); } catch (e) { /* 무시 */ } };
  const sfx = (n) => { try { Sound.sfx(n); } catch (e) { /* 무시 */ } };

  function bind() {
    if (el) return;
    const root = document.getElementById('scr-mini');
    el = {
      root, title: root.querySelector('.mini-title'), icon: root.querySelector('.mini-icon'),
      stars: root.querySelector('.mini-stars'), ask: root.querySelector('.mini-ask'),
      body: root.querySelector('.mini-body'), fb: root.querySelector('.mini-feedback'),
      close: root.querySelector('.mini-close'),
    };
    el.close.addEventListener('click', () => { sfx('click'); close(false); });
  }

  function open(type, level, opts) {
    bind();
    const g = GAMES[type] || GAMES.add;
    cur = { type, level: Math.max(1, Math.min(3, level || 1)), opts: opts || {}, timers: [], raf: 0 };
    el.title.textContent = g.name;
    el.icon.textContent = g.icon;
    el.fb.textContent = ''; el.stars.textContent = '';
    el.close.textContent = cur.opts.closeText || '나중에 할래';
    el.root.hidden = false;
    sfx('quizOpen');
    if (type === 'add' || type === 'sub') startMath(type);
    else if (type === 'word' || type === 'sentence') startEnglishChoice(type);
    else if (type === 'order') startOrder();
    else if (type === 'diff') startDiff();
    else if (type === 'maze') startMaze();
    else startMemory();
  }

  function cleanup() {
    if (!cur) return;
    cur.timers.forEach((t) => clearTimeout(t));
    if (cur.raf) cancelAnimationFrame(cur.raf);
    if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
  }
  function close(success) {
    if (!cur) return;
    const done = cur.opts.onDone;
    cleanup();
    cur = null;
    el.root.hidden = true;
    el.body.textContent = '';
    if (done) done(!!success);
  }
  function later(fn, ms) { const c = cur; const id = setTimeout(() => { if (cur === c) fn(); }, ms); cur.timers.push(id); }
  function name() { return cur && cur.opts.name ? cur.opts.name : '친구'; }
  function feedback(text, good) {
    el.fb.textContent = text;
    el.fb.className = 'mini-feedback ' + (good ? 'good' : 'soft');
  }
  function setStars(done, total) {
    el.stars.textContent = '★'.repeat(done) + '☆'.repeat(Math.max(0, total - done));
  }
  function onKeys(fn) {
    keyHandler = (e) => {
      if (!cur || el.root.hidden) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      if (fn(e)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('keydown', keyHandler, true);
  }

  function finish(extra) {
    const c = cur;
    sfx('correct');
    later(() => sfx('sticker'), 350);
    const reward = c.opts.rewardText || '칭찬 도장 꾹!';
    el.ask.textContent = '';
    el.stars.textContent = '★★★';
    feedback('', true);
    el.body.innerHTML =
      '<div class="mini-win">' +
      '<div class="win-burst" aria-hidden="true">🎉</div>' +
      `<p class="win-title">${name()} 성공!</p>` +
      `<p class="win-text">${extra ? extra + ' ' : ''}${reward}</p>` +
      '<button class="btn btn-big" type="button" data-mini-ok>좋아요!</button>' +
      '</div>';
    const conf = document.createElement('div'); conf.className = 'confetti'; conf.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 24; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.animationDelay = (Math.random() * 0.6) + 's';
      s.style.background = ['#ff4d6d', '#ffd23f', '#4fc3f7', '#7bd88f', '#c77dff'][i % 5];
      conf.appendChild(s);
    }
    el.body.querySelector('.mini-win').appendChild(conf);
    const ok = el.body.querySelector('[data-mini-ok]');
    ok.addEventListener('click', () => { sfx('click'); close(true); });
    setTimeout(() => { try { ok.focus({ preventScroll: true }); } catch (e) { ok.focus(); } }, 60);
    say(`${name()}, 성공! 정말 잘했어!`);
    if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
  }

  // ---------------- 더하기 / 빼기 ----------------
  function startMath(kind) {
    const c = cur, lv = c.level, total = 3;
    const maxN = lv === 1 ? 10 : lv === 2 ? 15 : 20;
    let idx = 0, last = '';
    setStars(0, total);
    const next = () => {
      let a, b, ans, key;
      do {
        if (kind === 'add') { ans = rint(lv === 1 ? 3 : 7, maxN); a = rint(1, ans - 1); b = ans - a; }
        else { a = rint(lv === 1 ? 3 : 7, maxN); b = rint(1, Math.min(a - 1, lv === 1 ? 5 : 9)); ans = a - b; }
        key = `${a},${b}`;
      } while (key === last);
      last = key;
      const sym = kind === 'add' ? '+' : '−';
      el.ask.textContent = kind === 'add' ? `바나나 ${a}개와 ${b}개, 모두 몇 개일까?` : `바나나 ${a}개 중에 ${b}개를 냠냠! 몇 개 남았을까?`;
      const bananas = (n, from, eatFrom) => {
        let h = '';
        for (let i = 0; i < n; i++) {
          const eaten = eatFrom !== undefined && i >= eatFrom;
          h += `<span class="q-ban${eaten ? ' eaten' : ''}" data-n="${from + i + 1}">🍌</span>`;
        }
        return h;
      };
      let visual;
      if (kind === 'add') visual = `<div class="q-group">${bananas(a, 0)}</div><div class="q-op">+</div><div class="q-group">${bananas(b, a)}</div>`;
      else visual = `<div class="q-group">${bananas(a, 0, a - b)}</div>`;
      const opts = new Set([ans]);
      const cand = shuffle([ans - 2, ans - 1, ans + 1, ans + 2, ans + 3, ans - 3].filter((v) => v >= 0 && v !== ans));
      for (const v of cand) { if (opts.size >= 4) break; opts.add(v); }
      const choices = shuffle([...opts]);
      el.body.innerHTML =
        `<div class="q-visual">${visual}</div>` +
        `<div class="q-eq">${a} ${sym} ${b} = <span class="q-blank">?</span></div>` +
        '<div class="q-choices">' + choices.map((v, i) => `<button class="btn q-choice" type="button" data-v="${v}"><small>${i + 1}</small>${v}</button>`).join('') + '</div>';
      feedback(kind === 'add' ? '바나나를 하나씩 세어 봐요!' : '냠냠 먹은 바나나는 빼고 세어 봐요!', false);
      say(kind === 'add' ? `${a} 더하기 ${b}는 얼마일까?` : `${a} 빼기 ${b}는 얼마일까?`);
      let solved = false;
      const pick = (btn) => {
        if (solved || btn.disabled) return;
        const v = +btn.dataset.v;
        if (v === ans) {
          solved = true;
          btn.classList.add('right');
          el.body.querySelector('.q-blank').textContent = ans;
          idx++; setStars(idx, total);
          const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
          feedback(p, true); sfx('correct'); say(p);
          el.body.querySelectorAll('.q-choice').forEach((b2) => { b2.disabled = true; });
          later(() => { if (idx >= total) finish(`문제 ${total}개를 모두 맞혔어요!`); else next(); }, 1200);
        } else {
          btn.classList.add('wrong'); btn.disabled = true;
          sfx('wrong');
          feedback('괜찮아! 같이 하나씩 세어 볼까?', false);
          say('괜찮아! 같이 세어 볼까?');
          const items = [...el.body.querySelectorAll('.q-ban')].filter((s) => !s.classList.contains('eaten'));
          items.forEach((s, i) => { s.classList.remove('counted'); later(() => { s.classList.add('counted'); sfx('step'); }, 260 * i); });
        }
      };
      el.body.querySelectorAll('.q-choice').forEach((b2) => b2.addEventListener('click', () => pick(b2)));
      const first = el.body.querySelector('.q-choice');
      if (first && Input.device !== 'touch') setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }, 50);
      onKeysMath(pick);
    };
    next();
  }
  function onKeysMath(pick) {
    if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
    onKeys((e) => {
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code];
      if (n === undefined) return false;
      const btns = el.body.querySelectorAll('.q-choice');
      if (btns[n]) pick(btns[n]);
      return true;
    });
  }

  // ---------------- 영어: 단어 · 문장 (보고 고르기) ----------------
  const sayEn = (t, slow) => { try { Voice.sayEn(t, slow); } catch (e) { /* 무시 */ } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function picHtml(p) {
    const one = p.n > 3 ? `<span>${p.e}</span>` : p.e; // 넷 이상이면 두 줄로 나눠 세기 쉽게
    return `<span class="en-pic${p.size ? ' ' + p.size : ''}${p.n > 3 ? ' many' : ''}" aria-hidden="true">${one.repeat(p.n)}</span>`;
  }
  function startEnglishChoice(kind) {
    const c = cur, lv = c.level, total = 3;
    let idx = 0;
    setStars(0, total);
    const next = () => {
      let q, show, en, good, ask, voice;
      if (kind === 'word') {
        q = English.wordQuestion(lv, idx);
        en = q.word; good = `${q.word} = ${q.ko}`;
        if (q.toWord) {
          ask = '그림에 맞는 영어 단어를 골라요!'; voice = '그림에 맞는 영어 단어를 골라 봐!';
          show = `<span class="en-pic big" aria-hidden="true">${q.pic}</span>`;
        } else {
          ask = '영어 단어를 읽고 맞는 그림을 골라요!'; voice = '영어 단어를 읽고 맞는 그림을 골라 봐!';
          show = `<span class="en-word big">${esc(q.word)}</span>`;
        }
      } else {
        q = English.sentenceQuestion(lv);
        en = q.text; good = `${q.text} → ${q.ko}`;
        ask = '영어 문장을 읽고 맞는 그림을 골라요! 단어를 누르면 읽어 줘요.'; voice = '영어 문장을 읽고 맞는 그림을 골라 봐!';
        show = '<p class="en-sentence">' + q.text.split(' ').map((w) => `<button type="button" class="en-tok" data-w="${esc(w.replace(/[.!?]/g, ''))}">${esc(w)}</button>`).join(' ') + '</p>';
      }
      el.ask.textContent = ask;
      const pics = kind === 'sentence' || !q.toWord;
      const choices = q.choices.map((ch, i) => {
        const inner = pics ? (kind === 'sentence' ? picHtml(ch.pic) : `<span class="en-pic" aria-hidden="true">${ch.pic}</span>`) : `<span class="en-word">${esc(ch.en)}</span>`;
        const label = pics ? `그림 ${i + 1}` : ch.en;
        return `<button class="btn q-choice en-choice${pics ? ' pic' : ' word'}" type="button" data-ok="${ch.ok ? 1 : 0}" aria-label="${esc(label)}"><small>${i + 1}</small>${inner}</button>`;
      }).join('');
      el.body.innerHTML =
        `<div class="en-stage">${show}<button class="btn say-btn" type="button" data-say aria-label="영어로 듣기">🔊 듣기</button></div>` +
        `<div class="q-choices en-choices n${q.choices.length}">${choices}</div>`;
      feedback(kind === 'sentence' ? '모르는 단어는 눌러서 들어 봐요.' : '🔊 듣기를 누르면 영어로 읽어 줘요.', false);
      say(voice);
      el.body.querySelector('[data-say]').addEventListener('click', () => { sfx('click'); sayEn(en, true); });
      el.body.querySelectorAll('.en-tok').forEach((b) => b.addEventListener('click', () => { sfx('step'); sayEn(b.dataset.w, true); }));
      let solved = false;
      const pick = (btn) => {
        if (solved || btn.disabled) return;
        if (btn.dataset.ok === '1') {
          solved = true;
          btn.classList.add('right');
          idx++; setStars(idx, total);
          const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
          feedback(`${p} ${good}`, true); sfx('correct');
          sayEn(en);
          el.body.querySelectorAll('.q-choice').forEach((b2) => { b2.disabled = true; });
          later(() => { if (idx >= total) finish(kind === 'word' ? '영어 단어를 모두 맞혔어요!' : '영어 문장을 모두 읽었어요!'); else next(); }, kind === 'sentence' ? 2300 : 1700);
        } else {
          btn.classList.add('wrong'); btn.disabled = true;
          sfx('wrong');
          feedback('괜찮아! 한 번 더 들어 보고 골라 봐요.', false);
          later(() => sayEn(en, true), 350);
        }
      };
      el.body.querySelectorAll('.q-choice').forEach((b2) => b2.addEventListener('click', () => pick(b2)));
      const first = el.body.querySelector('.q-choice');
      if (first && Input.device !== 'touch') setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } }, 50);
      c.answer = () => el.body.querySelector('.q-choice[data-ok="1"]');
      onKeysMath(pick);
    };
    next();
  }

  // ---------------- 영어: 순서대로 놓기 ----------------
  function startOrder() {
    const c = cur, lv = c.level, total = 3;
    let idx = 0;
    setStars(0, total);
    const next = () => {
      const q = English.orderQuestion(lv);
      const letters = q.mode === 'letters';
      el.ask.textContent = letters ? '알파벳을 순서대로 눌러서 영어 단어를 만들어요!' : '단어를 순서대로 눌러서 문장을 만들어요!';
      const slots = q.tokens.map(() => null); // 칸마다 놓인 조각 번호
      const locked = q.tokens.map(() => false);
      el.body.innerHTML =
        `<div class="en-stage"><span class="en-pic big" aria-hidden="true">${q.pic}</span><button class="btn say-btn" type="button" data-say aria-label="영어로 듣기">🔊 듣기</button></div>` +
        `<div class="ord-slots${letters ? ' letters' : ''}">` + q.tokens.map((t, i) => `<button type="button" class="ord-slot" data-i="${i}" aria-label="${i + 1}번째 칸"></button>`).join('') + '</div>' +
        `<div class="ord-pool${letters ? ' letters' : ''}">` + q.pool.map((t, i) => `<button type="button" class="btn ord-tile" data-t="${i}"><small>${i + 1}</small>${esc(t)}</button>`).join('') + '</div>';
      const slotEls = [...el.body.querySelectorAll('.ord-slot')], tileEls = [...el.body.querySelectorAll('.ord-tile')];
      feedback(letters ? `${q.ko}! 영어로는 어떻게 쓸까요?` : `${q.ko} 영어로 만들어 봐요.`, false);
      say(letters ? `${q.ko}! 알파벳을 순서대로 놓아 봐!` : '단어를 순서대로 놓아서 문장을 만들어 봐!');
      el.body.querySelector('[data-say]').addEventListener('click', () => { sfx('click'); sayEn(q.text, true); });
      let solved = false;
      const render = () => {
        slotEls.forEach((s2, i) => {
          const ti = slots[i];
          s2.textContent = ti === null ? '' : q.pool[ti];
          s2.classList.toggle('filled', ti !== null);
          s2.classList.toggle('right', locked[i]);
        });
        tileEls.forEach((t2, i) => { t2.classList.toggle('used', slots.includes(i)); t2.disabled = slots.includes(i) || solved; });
      };
      const check = () => {
        if (slots.includes(null)) return;
        const ok = slots.map((ti, i) => q.pool[ti] === q.tokens[i]);
        if (ok.every(Boolean)) {
          solved = true;
          locked.fill(true); render();
          idx++; setStars(idx, total);
          const p = PRAISE[Math.floor(Math.random() * PRAISE.length)];
          feedback(`${p} ${q.text} = ${q.ko}`, true); sfx('correct');
          sayEn(letters ? `${q.tokens.join(', ')}. ${q.text}!` : q.text);
          later(() => { if (idx >= total) finish(letters ? '영어 단어를 모두 만들었어요!' : '영어 문장을 모두 만들었어요!'); else next(); }, letters ? 2600 : 2400);
          return;
        }
        // 맞게 놓은 칸은 초록색으로 남고, 틀린 칸만 흔들리고 돌아가요
        ok.forEach((v, i) => { if (v) locked[i] = true; else slotEls[i].classList.add('wrong'); });
        sfx('wrong');
        feedback('아깝다! 초록 칸은 맞았어요. 나머지를 다시 놓아 봐요.', false);
        render();
        later(() => {
          ok.forEach((v, i) => { if (!v) { slots[i] = null; slotEls[i].classList.remove('wrong'); } });
          render();
        }, 650);
      };
      const place = (ti) => {
        if (solved || slots.includes(ti)) return;
        const i = slots.indexOf(null);
        if (i < 0) return;
        slots[i] = ti; sfx('pop');
        if (letters) sayEn(q.pool[ti]);
        render(); check();
      };
      const unplace = (i) => {
        if (solved || locked[i] || slots[i] === null) return;
        slots[i] = null; sfx('flip'); render();
      };
      tileEls.forEach((t2, i) => t2.addEventListener('click', () => place(i)));
      slotEls.forEach((s2, i) => s2.addEventListener('click', () => unplace(i)));
      c.order = { q, slots, place, unplace };
      render();
      if (keyHandler) window.removeEventListener('keydown', keyHandler, true);
      onKeys((e) => {
        const n = /^(Digit|Numpad)([1-9])$/.exec(e.code);
        if (n) { const ti = +n[2] - 1; if (ti < q.pool.length) place(ti); return true; }
        if (e.code === 'Backspace') { for (let i = slots.length - 1; i >= 0; i--) if (slots[i] !== null && !locked[i]) { unplace(i); break; } return true; }
        return false;
      });
    };
    next();
  }

  // ---------------- 틀린 그림 찾기 ----------------
  const SW = 320, SH = 220;
  const COLORS = ['#ff4d6d', '#4fc3f7', '#7bd88f', '#ffd23f', '#c77dff', '#ff9f43'];
  function drawThing(g, o) {
    const { x, y } = o;
    const s = o.s || 1;
    g.save(); g.translate(x, y); g.scale(s, s);
    switch (o.kind) {
      case 'sun': {
        g.fillStyle = '#ffd23f';
        for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-2, -26, 4, 9); g.restore(); }
        circ(g, 0, 0, 15); g.fillStyle = '#7a3b00'; circ(g, -5, -2, 1.8); circ(g, 5, -2, 1.8);
        g.strokeStyle = '#7a3b00'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 2, 6, 0.3, Math.PI - 0.3); g.stroke();
        break;
      }
      case 'cloud': g.fillStyle = '#ffffff'; ell(g, 0, 0, 22, 10); ell(g, -14, 4, 12, 8); ell(g, 14, 4, 13, 8); ell(g, 2, -7, 12, 9); break;
      case 'bird': {
        g.strokeStyle = o.color; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-6, -8, 0, 0); g.quadraticCurveTo(6, -8, 12, 0); g.stroke();
        break;
      }
      case 'balloon': {
        g.strokeStyle = '#555'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(4, 24, 0, 34); g.stroke();
        g.fillStyle = o.color; ell(g, 0, 0, 11, 14); poly(g, [[-3, 13], [3, 13], [0, 17]]);
        g.fillStyle = 'rgba(255,255,255,0.6)'; ell(g, -4, -5, 3, 5, -0.4);
        break;
      }
      case 'star': g.fillStyle = o.color; starPath(g, 12, 5.5, 5); g.fill(); break;
      case 'tree': {
        g.fillStyle = '#8a5a33'; g.fillRect(-4, -8, 8, 26);
        g.fillStyle = '#3fae4f'; circ(g, 0, -22, 17); circ(g, -12, -12, 11); circ(g, 12, -12, 11);
        if (o.fruit) { g.fillStyle = '#ff4d6d'; circ(g, -6, -20, 3); circ(g, 7, -14, 3); circ(g, 2, -29, 3); }
        break;
      }
      case 'house': {
        g.fillStyle = '#ffe9b8'; g.fillRect(-18, -16, 36, 30);
        g.fillStyle = o.color; poly(g, [[-23, -15], [0, -36], [23, -15]]);
        g.fillStyle = '#9a6435'; g.fillRect(-5, 0, 10, 14);
        g.fillStyle = '#7fd3ff'; g.fillRect(8, -8, 7, 7);
        break;
      }
      case 'flower': {
        g.strokeStyle = '#3fae4f'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 22); g.stroke();
        g.fillStyle = o.color;
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; circ(g, Math.cos(a) * 6, Math.sin(a) * 6, 5); }
        g.fillStyle = '#ffd23f'; circ(g, 0, 0, 4);
        break;
      }
      case 'mushroom': {
        g.fillStyle = '#f2e6d6'; g.fillRect(-5, -4, 10, 18);
        g.fillStyle = o.color; g.beginPath(); g.ellipse(0, -4, 15, 12, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#ffffff'; circ(g, -6, -9, 2.4); circ(g, 5, -11, 2.8);
        break;
      }
      case 'apple': {
        g.fillStyle = o.color; circ(g, -4, 0, 8); circ(g, 4, 0, 8);
        g.strokeStyle = '#7a5230'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -6); g.lineTo(1, -12); g.stroke();
        g.fillStyle = '#3fae4f'; ell(g, 5, -11, 4, 2, -0.4);
        break;
      }
      case 'banana': drawBananaShape(g, 0, 0, 1.5, -0.3); break;
      case 'gorilla': drawMoongchi(g, 0, 18, { facing: 1, pose: 'idle', t: 0, scale: 0.75, noIdleBeat: true, costume: o.costume || 0 }); break;
      case 'rock': g.fillStyle = '#9aa4ad'; ell(g, 0, 4, 16, 10); g.fillStyle = '#c6ced5'; ell(g, -4, 0, 6, 3); break;
      default: break;
    }
    g.restore();
  }
  function makeScene(lv) {
    const sky = [[48, 38], [140, 30], [232, 42], [92, 82], [190, 80], [282, 86]];
    const ground = [[36, 178], [92, 168], [150, 184], [208, 170], [266, 182], [122, 206]];
    const skyKinds = ['sun', 'cloud', 'bird', 'balloon', 'star', 'cloud'];
    const groundKinds = ['tree', 'house', 'flower', 'mushroom', 'apple', 'banana', 'gorilla', 'rock', 'flower'];
    const objs = [];
    const skyPick = shuffle(sky.slice()).slice(0, 4), groundPick = shuffle(ground.slice()).slice(0, 5);
    let sunUsed = false;
    skyPick.forEach(([x, y]) => {
      let k = skyKinds[rint(0, skyKinds.length - 1)];
      if (k === 'sun') { if (sunUsed) k = 'cloud'; sunUsed = true; }
      objs.push({ kind: k, x, y, color: COLORS[rint(0, COLORS.length - 1)] });
    });
    const gk = shuffle(groundKinds.slice());
    groundPick.forEach(([x, y], i) => objs.push({ kind: gk[i], x, y, color: COLORS[rint(0, COLORS.length - 1)], fruit: Math.random() < 0.5 }));
    const free = [...sky, ...ground].filter(([x, y]) => !objs.some((o) => o.x === x && o.y === y));
    const n = lv === 1 ? 3 : lv === 2 ? 4 : 5;
    const colorable = new Set(['balloon', 'star', 'house', 'flower', 'mushroom', 'apple', 'bird']);
    const diffs = [];
    const order = shuffle(objs.map((o, i) => i));
    for (const i of order) {
      if (diffs.length >= n) break;
      const o = objs[i];
      const roll = Math.random();
      if (colorable.has(o.kind) && roll < 0.45) {
        const others = COLORS.filter((c) => c !== o.color);
        diffs.push({ type: 'color', idx: i, color: others[rint(0, others.length - 1)], x: o.x, y: o.y - (o.kind === 'house' ? 12 : o.kind === 'tree' ? 12 : 0) });
      } else if (o.kind === 'tree' && roll < 0.7) {
        diffs.push({ type: 'fruit', idx: i, x: o.x, y: o.y - 18 });
      } else {
        diffs.push({ type: 'remove', idx: i, x: o.x, y: o.y - (o.kind === 'tree' || o.kind === 'house' ? 12 : 0) });
      }
    }
    while (diffs.length < n && free.length) {
      const [x, y] = free.splice(rint(0, free.length - 1), 1)[0];
      const kinds = y < 120 ? ['star', 'balloon', 'bird'] : ['flower', 'mushroom', 'apple', 'banana'];
      diffs.push({ type: 'add', obj: { kind: kinds[rint(0, kinds.length - 1)], x, y, color: COLORS[rint(0, COLORS.length - 1)] }, x, y });
    }
    return { objs, diffs };
  }
  function drawScene(cv, scene, right, found, hint, t) {
    const g = cv.getContext('2d');
    const dpr = cv.width / SW;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sk = g.createLinearGradient(0, 0, 0, SH);
    sk.addColorStop(0, '#8fdcff'); sk.addColorStop(1, '#dff6ff');
    g.fillStyle = sk; g.fillRect(0, 0, SW, SH);
    g.fillStyle = '#9ad990'; g.beginPath(); g.moveTo(0, 150);
    for (let x = 0; x <= SW; x += 20) g.lineTo(x, 146 + Math.sin(x * 0.03) * 6);
    g.lineTo(SW, SH); g.lineTo(0, SH); g.closePath(); g.fill();
    scene.objs.forEach((o, i) => {
      let obj = o;
      if (right) {
        const d = scene.diffs.find((dd) => dd.idx === i);
        if (d && d.type === 'remove') return;
        if (d && d.type === 'color') obj = { ...o, color: d.color };
        if (d && d.type === 'fruit') obj = { ...o, fruit: !o.fruit };
      }
      drawThing(g, obj);
    });
    if (right) scene.diffs.forEach((d) => { if (d.type === 'add') drawThing(g, d.obj); });
    found.forEach((i) => {
      const d = scene.diffs[i];
      g.strokeStyle = '#ff2f6d'; g.lineWidth = 4; g.beginPath(); g.arc(d.x, d.y, 24, 0, Math.PI * 2); g.stroke();
    });
    if (hint !== null && hint !== undefined) {
      const d = scene.diffs[hint];
      g.strokeStyle = `rgba(255,190,0,${0.5 + 0.5 * Math.sin(t * 10)})`; g.lineWidth = 5;
      g.setLineDash([6, 6]); g.beginPath(); g.arc(d.x, d.y, 30, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    if (cv._miss && cv._miss.t > performance.now()) {
      const m = cv._miss;
      g.strokeStyle = 'rgba(80,80,80,0.7)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(m.x - 7, m.y - 7); g.lineTo(m.x + 7, m.y + 7); g.moveTo(m.x + 7, m.y - 7); g.lineTo(m.x - 7, m.y + 7); g.stroke();
    }
  }
  function startDiff() {
    const c = cur;
    const scene = makeScene(c.level);
    const found = [];
    c.scene = scene; c.found = found;
    let hint = null, hintEnd = 0;
    el.ask.textContent = `두 그림에서 다른 곳 ${scene.diffs.length}군데를 찾아서 눌러 봐요!`;
    setStars(0, scene.diffs.length);
    el.body.innerHTML =
      '<div class="diff-wrap"><figure><canvas class="diff-cv" aria-label="왼쪽 그림"></canvas><figcaption>그림 1</figcaption></figure>' +
      '<figure><canvas class="diff-cv" aria-label="오른쪽 그림"></canvas><figcaption>그림 2</figcaption></figure></div>' +
      '<div class="row mini-tools"><button class="btn" type="button" data-hint>힌트 보기</button></div>';
    const cvs = [...el.body.querySelectorAll('.diff-cv')];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.forEach((cv) => { cv.width = SW * dpr; cv.height = SH * dpr; });
    const redraw = () => cvs.forEach((cv, i) => drawScene(cv, scene, i === 1, found, hint, performance.now() / 1000));
    redraw();
    say(`두 그림에서 다른 곳을 ${scene.diffs.length}군데 찾아 봐!`);
    feedback('다른 곳을 찾으면 동그라미가 생겨요.', false);
    const tap = (cv, e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) * SW / r.width, y = (e.clientY - r.top) * SH / r.height;
      let hit = -1;
      scene.diffs.forEach((d, i) => { if (!found.includes(i) && Math.hypot(d.x - x, d.y - y) < 30) hit = i; });
      if (hit >= 0) {
        found.push(hit); if (hint === hit) hint = null;
        setStars(found.length, scene.diffs.length);
        sfx('found');
        const left = scene.diffs.length - found.length;
        feedback(left ? `찾았다! ${left}군데 남았어요.` : '모두 찾았어요!', true);
        if (!left) { redraw(); later(() => finish('다른 곳을 모두 찾았어요!'), 900); return; }
      } else {
        cv._miss = { x, y, t: performance.now() + 600 };
        sfx('wrong');
        feedback('거기는 같아요. 다시 찾아볼까?', false);
        later(redraw, 620);
      }
      redraw();
    };
    cvs.forEach((cv) => cv.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(cv, e); }));
    el.body.querySelector('[data-hint]').addEventListener('click', () => {
      const left = scene.diffs.map((d, i) => i).filter((i) => !found.includes(i));
      if (!left.length) return;
      hint = left[0]; hintEnd = performance.now() + 2500;
      sfx('click'); feedback('반짝이는 동그라미 안을 잘 봐요!', false);
      const anim = () => {
        if (!cur || cur !== c) return;
        if (performance.now() > hintEnd) { hint = null; redraw(); return; }
        redraw(); c.raf = requestAnimationFrame(anim);
      };
      anim();
    });
  }

  // ---------------- 미로 찾기: 손가락(또는 마우스)으로 길을 그려요 ----------------
  const MZ_D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위, 오른쪽, 아래, 왼쪽 (벽 순서와 같아요)
  function makeMaze(n) {
    const cells = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cells.push({ x, y, w: [true, true, true, true], seen: false });
    const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? null : cells[y * n + x]);
    const stack = [at(0, 0)]; stack[0].seen = true;
    while (stack.length) {
      const c = stack[stack.length - 1];
      const opts = [0, 1, 2, 3].map((d) => [d, at(c.x + MZ_D[d][0], c.y + MZ_D[d][1])]).filter(([, nb]) => nb && !nb.seen);
      if (!opts.length) { stack.pop(); continue; }
      const [d, nb] = opts[Math.floor(Math.random() * opts.length)];
      c.w[d] = false; nb.w[(d + 2) % 4] = false; nb.seen = true; stack.push(nb);
    }
    return { n, cells, at };
  }
  // 출발점에서 모든 칸까지 길 찾기 (가장 먼 칸, 정답 길)
  function mazeBfs(mz, sx, sy) {
    const n = mz.n, dist = new Array(n * n).fill(-1), prev = new Array(n * n).fill(-1);
    const q = [sy * n + sx]; dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], c = mz.cells[i];
      for (let d = 0; d < 4; d++) {
        if (c.w[d]) continue;
        const j = (c.y + MZ_D[d][1]) * n + c.x + MZ_D[d][0];
        if (dist[j] < 0) { dist[j] = dist[i] + 1; prev[j] = i; q.push(j); }
      }
    }
    return { dist, prev };
  }
  function startMaze() {
    const c = cur, lv = c.level;
    el.ask.textContent = '뭉치에서 왕바나나까지 손가락으로 길을 쭉 그려요!';
    el.stars.textContent = '';
    el.body.innerHTML =
      '<div class="maze-wrap"><canvas class="maze-cv" aria-label="미로. 뭉치에서부터 왕바나나까지 길을 그려요"></canvas>' +
      '<div class="maze-side">' +
      '<p class="maze-tip"><b>노란 선</b>을 뭉치에서부터 쭉 끌어요. 뒤로 가면 지워져요.</p>' +
      '<div class="row"><button class="btn" type="button" data-mz-hint>힌트 보기</button><button class="btn" type="button" data-mz-reset>다시 그리기</button></div>' +
      '</div></div>';
    const cv = el.body.querySelector('.maze-cv');
    // 화면이 아주 작으면 칸이 너무 작아지지 않게 미로 크기를 줄여요
    let n = lv === 1 ? 6 : lv === 2 ? 8 : 10;
    if (cv.clientWidth && cv.clientWidth < 300) n = Math.min(n, cv.clientWidth < 260 ? 7 : 8);
    const mz = makeMaze(n);
    const start = { x: 0, y: 0 };
    const bfs0 = mazeBfs(mz, 0, 0);
    let gi = n * n - 1;
    if (lv > 1) { gi = 0; bfs0.dist.forEach((d, i) => { if (d > bfs0.dist[gi]) gi = i; }); } // 가장 멀리 있는 칸
    const goal = { x: gi % n, y: Math.floor(gi / n) };
    const solution = [];
    for (let i = gi; i >= 0; i = bfs0.prev[i]) solution.unshift({ x: i % n, y: Math.floor(i / n) });
    // 길 곳곳의 보너스 바나나 (정답 길에 반, 막다른 길에 반)
    const nb = lv === 1 ? 3 : lv === 2 ? 4 : 5;
    const onSol = new Set(solution.map((p) => p.y * n + p.x));
    const pool = (filterSol) => shuffle(mz.cells.map((cl, i) => i).filter((i) => i !== 0 && i !== gi && onSol.has(i) === filterSol));
    const bananaIdx = [...pool(true).slice(0, Math.ceil(nb / 2)), ...pool(false).slice(0, Math.floor(nb / 2))];
    const bananas = bananaIdx.map((i) => ({ x: i % n, y: Math.floor(i / n), eaten: false }));
    const path = [{ x: 0, y: 0 }];
    const S = 360;
    const cs = S / n;
    let done = false, drawing = false, lastPt = null, bonkT = 0, hintT = 0, pulseT = 0, eaten = 0;
    const mpos = { x: 0, y: 0, face: 1, walk: 0, moving: 0 };
    c.mz = mz; c.goal = goal; c.path = path; c.solution = solution; c.bananas = bananas; c.cellSize = cs; c.S = S;
    Object.defineProperty(c, 'pos', { get: () => path[path.length - 1], configurable: true });
    const g = cv.getContext('2d');
    const inPath = (x, y) => path.findIndex((p) => p.x === x && p.y === y);
    const head = () => path[path.length - 1];
    const showBananas = () => { el.stars.textContent = `🍌 ${eaten} / ${bananas.length}`; };
    showBananas();
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round((cv.clientWidth || S) * dpr);
      if (cv.width !== w) { cv.width = w; cv.height = w; }
      return cv.width / S;
    };
    const ctr = (p) => [p.x * cs + cs / 2, p.y * cs + cs / 2];
    const draw = (now) => {
      const k = fit(), t = now / 1000;
      g.setTransform(k, 0, 0, k, 0, 0);
      // 잔디 바닥 (체크 무늬)
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? '#d9f4c7' : '#e6f9d8';
        g.fillRect(x * cs, y * cs, cs + 0.5, cs + 0.5);
      }
      // 출발 자리
      g.fillStyle = 'rgba(79,195,247,0.35)'; g.fillRect(start.x * cs + 2, start.y * cs + 2, cs - 4, cs - 4);
      // 힌트: 맞는 길의 다음 몇 칸이 반짝여요
      if (hintT > now) {
        let m = 0;
        while (m < path.length && m < solution.length && path[m].x === solution[m].x && path[m].y === solution[m].y) m++;
        const from = Math.max(0, m - 1);
        for (let i = from; i < Math.min(solution.length, from + 6); i++) {
          const [hx, hy] = ctr(solution[i]);
          g.fillStyle = `rgba(255,160,0,${0.35 + 0.35 * Math.sin(t * 9 - i)})`;
          circ(g, hx, hy, cs * 0.2);
        }
      }
      // 바나나
      for (const b of bananas) if (!b.eaten) { const [bx, by] = ctr(b); drawBananaShape(g, bx, by + Math.sin(t * 4 + b.x) * cs * 0.04, cs / 30, -0.3); }
      // 왕바나나 (반짝)
      const [gx, gy] = ctr(goal);
      const glow = g.createRadialGradient(gx, gy, 2, gx, gy, cs * 0.75);
      glow.addColorStop(0, 'rgba(255,240,150,0.85)'); glow.addColorStop(1, 'rgba(255,220,80,0)');
      g.fillStyle = glow; circ(g, gx, gy, cs * 0.75);
      drawKingBanana(g, gx, gy + 2, cs / 46, t, 1, true);
      // 그린 길: 크레파스처럼 두꺼운 노란 선
      if (path.length > 1) {
        g.lineCap = 'round'; g.lineJoin = 'round';
        const line = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); path.forEach((p, i) => { const [px, py] = ctr(p); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke(); };
        line(cs * 0.4, 'rgba(122,74,0,0.85)');
        line(cs * 0.28, '#ffcf3f');
        g.setLineDash([cs * 0.12, cs * 0.18]); line(cs * 0.07, 'rgba(255,255,255,0.75)'); g.setLineDash([]);
      }
      // 울타리 벽 (그림자 → 진한 초록 → 밝은 윗면)
      const walls = (dx, dy, w, col) => {
        g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round';
        g.beginPath();
        for (const cl of mz.cells) {
          const x0 = cl.x * cs + dx, y0 = cl.y * cs + dy;
          if (cl.w[0]) { g.moveTo(x0, y0); g.lineTo(x0 + cs, y0); }
          if (cl.w[3]) { g.moveTo(x0, y0); g.lineTo(x0, y0 + cs); }
          if (cl.x === n - 1 && cl.w[1]) { g.moveTo(x0 + cs, y0); g.lineTo(x0 + cs, y0 + cs); }
          if (cl.y === n - 1 && cl.w[2]) { g.moveTo(x0, y0 + cs); g.lineTo(x0 + cs, y0 + cs); }
        }
        g.stroke();
      };
      const ww = Math.max(4, cs * 0.16);
      walls(1.5, 2.5, ww, 'rgba(20,60,25,0.35)');
      walls(0, 0, ww, '#2f7d44');
      walls(-0.6, -0.8, ww * 0.38, '#6cc070');
      // 뭉치: 그린 길 끝을 부드럽게 따라가요
      const [tx, ty] = ctr(head());
      const dx = tx - mpos.x, dy = ty - mpos.y, dist = Math.hypot(dx, dy);
      const sp = Math.max(cs * 10, dist * 8) / 60;
      if (dist > 0.5) {
        const m = Math.min(dist, sp);
        mpos.x += dx / dist * m; mpos.y += dy / dist * m;
        if (Math.abs(dx) > 0.5) mpos.face = dx > 0 ? 1 : -1;
        mpos.walk += 0.5; mpos.moving = 6;
      } else { mpos.x = tx; mpos.y = ty; if (mpos.moving > 0) mpos.moving--; }
      if (pulseT > now) {
        g.strokeStyle = `rgba(255,79,163,${0.4 + 0.4 * Math.sin(t * 12)})`; g.lineWidth = 4;
        g.beginPath(); g.arc(mpos.x, mpos.y, cs * 0.55, 0, Math.PI * 2); g.stroke();
      }
      drawMoongchi(g, mpos.x, mpos.y + cs * 0.38, { facing: mpos.face, pose: done ? 'cheer' : mpos.moving > 0 ? 'walk' : 'idle', walk: mpos.walk, t, scale: cs / 64, noIdleBeat: true, costume: c.opts.costume || 0 });
    };
    mpos.x = ctr(start)[0]; mpos.y = ctr(start)[1];
    const loop = (now) => { if (!cur || cur !== c) return; draw(now || performance.now()); c.raf = requestAnimationFrame(loop); };
    loop();
    say('뭉치에서부터 왕바나나까지 손가락으로 길을 그려 봐!');
    feedback(Input.device === 'touch' ? '뭉치를 꾹 누르고 길을 따라 쭉 끌어요.' : '뭉치를 누르고 길을 따라 끌거나, 화살표 키로 움직여요.', false);

    const bonk = () => {
      const now = performance.now();
      if (now < bonkT) return;
      bonkT = now + 450;
      sfx('clink');
      feedback('앗, 울타리예요! 다른 길로 가 볼까?', false);
    };
    const arrive = () => {
      const h = head();
      const b = bananas.find((bb) => !bb.eaten && bb.x === h.x && bb.y === h.y);
      if (b) { b.eaten = true; eaten++; showBananas(); sfx('banana'); }
      if (h.x === goal.x && h.y === goal.y && !done) {
        done = true; drawing = false;
        sfx('gem');
        feedback('왕바나나에 도착!', true);
        later(() => finish(eaten === bananas.length ? '길을 찾고 바나나도 모두 먹었어요!' : '왕바나나까지 길을 찾았어요!'), 1100);
      }
    };
    // 지금 길 끝에서 목표 칸까지, 벽을 지나지 않고 두 걸음 안에 갈 수 있으면 이어 그려요 (모퉁이를 살짝 가로질러도 따라가요)
    const reach = (tx, ty) => {
      const h = head();
      const q = [[h.x, h.y, []]];
      const seen = new Set([h.y * n + h.x]);
      for (let qi = 0; qi < q.length; qi++) {
        const [x, y, route] = q[qi];
        if (route.length >= 2) continue;
        const cl = mz.at(x, y);
        for (let d = 0; d < 4; d++) {
          if (cl.w[d]) continue;
          const nx = x + MZ_D[d][0], ny = y + MZ_D[d][1], key = ny * n + nx;
          if (seen.has(key) || inPath(nx, ny) >= 0) continue;
          seen.add(key);
          const r2 = [...route, { x: nx, y: ny }];
          if (nx === tx && ny === ty) return r2;
          q.push([nx, ny, r2]);
        }
      }
      return null;
    };
    const toward = (tx, ty) => {
      if (done) return false;
      tx = Math.max(0, Math.min(n - 1, tx)); ty = Math.max(0, Math.min(n - 1, ty));
      const h = head();
      if (h.x === tx && h.y === ty) return true;
      const j = inPath(tx, ty);
      if (j >= 0) { path.length = j + 1; sfx('step'); feedback('', false); return true; } // 뒤로 가면 지워져요
      const r = reach(tx, ty);
      if (!r) { bonk(); return false; }
      for (const p of r) { path.push(p); arrive(); if (done) break; }
      sfx('step');
      if (!done) feedback('', false);
      return true;
    };
    const toLocal = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * S, (e.clientY - r.top) / r.height * S]; };
    const cellOf = (x, y) => [Math.floor(x / cs), Math.floor(y / cs)];
    const trace = (x, y) => {
      // 손가락이 빨리 움직여도 칸을 건너뛰지 않게 잘게 나눠서 따라가요
      const [lx, ly] = lastPt || [x, y];
      const steps = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / (cs * 0.3)));
      for (let i = 1; i <= steps; i++) {
        const [cx, cy] = cellOf(lx + (x - lx) * i / steps, ly + (y - ly) * i / steps);
        if (!toward(cx, cy)) break;
        if (done) break;
      }
      lastPt = [x, y];
    };
    cv.addEventListener('pointerdown', (e) => {
      if (done) return;
      e.preventDefault();
      const [x, y] = toLocal(e), [cx, cy] = cellOf(x, y);
      const onPath = inPath(cx, cy) >= 0;
      if (onPath || reach(cx, cy)) {
        drawing = true; lastPt = [x, y];
        try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 무시 */ }
        toward(cx, cy);
      } else {
        pulseT = performance.now() + 1500;
        sfx('wrong');
        feedback('노란 선 끝(뭉치)에서부터 그려요!', false);
      }
    });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; e.preventDefault(); const [x, y] = toLocal(e); trace(x, y); });
    const up = () => { drawing = false; lastPt = null; };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    el.body.querySelector('[data-mz-hint]').addEventListener('click', () => {
      sfx('click'); hintT = performance.now() + 2600;
      feedback('반짝이는 점을 따라가 봐요!', false);
    });
    el.body.querySelector('[data-mz-reset]').addEventListener('click', () => {
      if (done) return;
      sfx('click'); path.length = 1;
      feedback('처음부터 다시 그려요.', false);
    });
    // 화살표 키·게임패드: 한 칸씩 (뒤로 가면 지워져요)
    const move = (dir) => {
      const d = { up: 0, right: 1, down: 2, left: 3 }[dir];
      if (d === undefined || done) return;
      const h = head();
      if (mz.at(h.x, h.y).w[d]) { bonk(); return; }
      toward(h.x + MZ_D[d][0], h.y + MZ_D[d][1]);
    };
    c.move = move;
    c.drawTo = toward;
    onKeys((e) => {
      const m = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }[e.code];
      if (!m) return false;
      move(m); return true;
    });
  }

  // ---------------- 짝 맞추기 ----------------
  function startMemory() {
    const c = cur;
    const pairs = c.level === 1 ? 3 : c.level === 2 ? 4 : 6;
    const icons = shuffle(['🍌', '🦍', '🍄', '🦖', '🍭', '🧊', '🌋', '👑', '⭐', '🐌']).slice(0, pairs);
    const cards = shuffle([...icons, ...icons]).map((ic) => ({ ic, open: false, done: false }));
    let first = -1, lock = false, matched = 0, tries = 0;
    c.cards = cards;
    el.ask.textContent = '카드를 두 장씩 뒤집어서 같은 그림을 찾아요!';
    setStars(0, pairs);
    el.body.innerHTML = `<div class="mem-grid cols-${pairs <= 3 ? 3 : 4}">` +
      cards.map((cd, i) => `<button class="mem-card" type="button" data-i="${i}" aria-label="카드 ${i + 1}"><span class="mem-back" aria-hidden="true">?</span><span class="mem-face">${cd.ic}</span></button>`).join('') + '</div>';
    const btns = [...el.body.querySelectorAll('.mem-card')];
    say('같은 그림 카드를 찾아 봐!');
    feedback('기억해 두었다가 같은 그림을 찾아요.', false);
    const flip = (i) => {
      if (lock) return;
      const cd = cards[i];
      if (cd.open || cd.done) return;
      cd.open = true; btns[i].classList.add('open'); sfx('flip');
      if (first < 0) { first = i; return; }
      tries++;
      const a = cards[first], b = cd, ia = first;
      first = -1;
      if (a.ic === b.ic) {
        a.done = b.done = true; matched++;
        btns[ia].classList.add('done'); btns[i].classList.add('done');
        setStars(matched, pairs); sfx('found');
        feedback(matched < pairs ? '짝꿍을 찾았어요!' : '모두 찾았어요!', true);
        if (matched >= pairs) later(() => finish(`카드 ${pairs}쌍을 모두 찾았어요!`), 800);
      } else {
        lock = true;
        feedback(tries > 3 ? '괜찮아요, 천천히 기억해 봐요!' : '다른 그림이네요. 다시!', false);
        later(() => { a.open = b.open = false; btns[ia].classList.remove('open'); btns[i].classList.remove('open'); lock = false; }, 850);
      }
    };
    btns.forEach((b, i) => b.addEventListener('click', () => flip(i)));
  }

  function action(a) {
    if (!cur) return false;
    if (cur.type === 'maze' && cur.move && ['up', 'down', 'left', 'right'].includes(a)) { cur.move(a); return true; }
    return false;
  }

  return { open, close, action, GAMES, GROUPS, get active() { return !!cur; }, get type() { return cur ? cur.type : null; }, debug: () => cur };
})();
