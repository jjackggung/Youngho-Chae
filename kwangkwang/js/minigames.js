// 놀이 문제: 더하기, 빼기, 틀린 그림 찾기, 미로 찾기, 짝 맞추기
// 틀려도 괜찮아요. 몇 번이든 다시 할 수 있고, 힌트가 나와요.
'use strict';

const MiniGames = (() => {
  const GAMES = {
    add: { name: '더하기 퀴즈', icon: '➕', desc: '바나나를 세어서 더해요' },
    sub: { name: '빼기 퀴즈', icon: '➖', desc: '먹고 남은 바나나는 몇 개?' },
    diff: { name: '틀린 그림 찾기', icon: '🔍', desc: '두 그림에서 다른 곳 찾기' },
    maze: { name: '미로 찾기', icon: '🌀', desc: '뭉치가 왕바나나까지 가요' },
    memory: { name: '짝 맞추기', icon: '🃏', desc: '같은 그림 카드 찾기' },
  };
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

  // ---------------- 미로 찾기 ----------------
  function makeMaze(n) {
    const cells = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cells.push({ x, y, w: [true, true, true, true], seen: false });
    const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? null : cells[y * n + x]);
    const stack = [at(0, 0)]; stack[0].seen = true;
    const D = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
    while (stack.length) {
      const c = stack[stack.length - 1];
      const opts = D.map((d) => [d, at(c.x + d[0], c.y + d[1])]).filter(([, nb]) => nb && !nb.seen);
      if (!opts.length) { stack.pop(); continue; }
      const [d, nb] = opts[Math.floor(Math.random() * opts.length)];
      c.w[d[2]] = false; nb.w[d[3]] = false; nb.seen = true; stack.push(nb);
    }
    return { n, cells, at };
  }
  function startMaze() {
    const c = cur;
    const n = c.level === 1 ? 5 : c.level === 2 ? 7 : 9;
    const mz = makeMaze(n);
    const pos = { x: 0, y: 0 }, goal = { x: n - 1, y: n - 1 };
    c.mz = mz; c.pos = pos; c.goal = goal;
    const trail = [{ x: 0, y: 0 }];
    let done = false;
    el.ask.textContent = '뭉치를 움직여서 왕바나나까지 데려가요!';
    el.stars.textContent = '';
    el.body.innerHTML =
      '<div class="maze-wrap"><canvas class="maze-cv" aria-label="미로"></canvas>' +
      '<div class="maze-pad" aria-label="방향 버튼">' +
      '<button class="btn mz-up" type="button" data-d="up" aria-label="위">▲</button>' +
      '<button class="btn mz-left" type="button" data-d="left" aria-label="왼쪽">◀</button>' +
      '<button class="btn mz-right" type="button" data-d="right" aria-label="오른쪽">▶</button>' +
      '<button class="btn mz-down" type="button" data-d="down" aria-label="아래">▼</button>' +
      '</div></div>';
    const cv = el.body.querySelector('.maze-cv');
    const S = 320, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = S * dpr; cv.height = S * dpr;
    const g = cv.getContext('2d');
    const cs = S / n;
    const draw = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#e9f9df'; g.fillRect(0, 0, S, S);
      g.fillStyle = 'rgba(255,210,63,0.55)';
      trail.forEach((p) => circ(g, p.x * cs + cs / 2, p.y * cs + cs / 2, cs * 0.12));
      drawKingBanana(g, goal.x * cs + cs / 2, goal.y * cs + cs / 2 + 2, cs / 44, performance.now() / 1000);
      g.strokeStyle = '#2f7d44'; g.lineWidth = Math.max(3, cs * 0.12); g.lineCap = 'round';
      g.beginPath();
      mz.cells.forEach((cl) => {
        const x0 = cl.x * cs, y0 = cl.y * cs;
        if (cl.w[0]) { g.moveTo(x0, y0); g.lineTo(x0 + cs, y0); }
        if (cl.w[1]) { g.moveTo(x0 + cs, y0); g.lineTo(x0 + cs, y0 + cs); }
        if (cl.w[2]) { g.moveTo(x0, y0 + cs); g.lineTo(x0 + cs, y0 + cs); }
        if (cl.w[3]) { g.moveTo(x0, y0); g.lineTo(x0, y0 + cs); }
      });
      g.stroke();
      drawMoongchi(g, pos.x * cs + cs / 2, pos.y * cs + cs * 0.92, { facing: 1, pose: done ? 'cheer' : 'idle', t: performance.now() / 1000, scale: cs / 62, noIdleBeat: true, costume: c.opts.costume || 0 });
    };
    const loop = () => { if (!cur || cur !== c) return; draw(); c.raf = requestAnimationFrame(loop); };
    loop();
    say('뭉치를 왕바나나까지 데려가 줘!');
    feedback('화살표 버튼을 누르거나, 미로를 쓱 밀어서 움직여요.', false);
    const move = (dir) => {
      if (done) return;
      const d = { up: [0, -1, 0], right: [1, 0, 1], down: [0, 1, 2], left: [-1, 0, 3] }[dir];
      if (!d) return;
      const cl = mz.at(pos.x, pos.y);
      if (cl.w[d[2]]) { sfx('clink'); feedback('앗, 벽이에요! 다른 길로 가 볼까?', false); return; }
      pos.x += d[0]; pos.y += d[1];
      const prev = trail[trail.length - 2];
      if (prev && prev.x === pos.x && prev.y === pos.y) trail.pop(); else trail.push({ x: pos.x, y: pos.y });
      sfx('step'); feedback('', false);
      if (pos.x === goal.x && pos.y === goal.y) {
        done = true;
        later(() => finish('왕바나나까지 길을 찾았어요!'), 700);
      }
    };
    c.move = move;
    el.body.querySelectorAll('.maze-pad .btn').forEach((b) => b.addEventListener('click', () => move(b.dataset.d)));
    let sx = 0, sy = 0, sid = null;
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
    cv.addEventListener('pointerup', (e) => {
      if (e.pointerId !== sid) return;
      sid = null;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      const r = cv.getBoundingClientRect();
      if (Math.hypot(dx, dy) < 12) {
        // 바로 옆 칸을 누르면 그쪽으로
        const tx = Math.floor((e.clientX - r.left) / r.width * n), ty = Math.floor((e.clientY - r.top) / r.height * n);
        if (Math.abs(tx - pos.x) + Math.abs(ty - pos.y) === 1) move(tx > pos.x ? 'right' : tx < pos.x ? 'left' : ty > pos.y ? 'down' : 'up');
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left'); else move(dy > 0 ? 'down' : 'up');
    });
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

  return { open, close, action, GAMES, get active() { return !!cur; }, get type() { return cur ? cur.type : null; }, debug: () => cur };
})();
