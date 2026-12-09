// 화면과 메뉴: 처음 화면, 지도, 놀이방, 스티커북, 옷장, 설정, 상장
'use strict';

let isTouch = !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0);
function touchVisible() {
  const m = Save.data.touch;
  return m === 'on' || (m === 'auto' && isTouch);
}

const UI = {
  screens: {}, cur: null, back: 'title',
  init() { document.querySelectorAll('.screen').forEach((s) => { if (s.id !== 'scr-mini') this.screens[s.id.replace('scr-', '')] = s; }); },
  show(name) {
    for (const k in this.screens) this.screens[k].hidden = k !== name;
    this.cur = name;
    const s = this.screens[name];
    if (s) s.scrollTop = 0;
    if (s && Input.device !== 'touch') {
      const pf = s.querySelector('[data-primary]:not([hidden])');
      if (pf) setTimeout(() => { try { pf.focus({ preventScroll: true }); } catch (e) { pf.focus(); } }, 40);
    }
  },
  hideAll() { for (const k in this.screens) this.screens[k].hidden = true; this.cur = null; },
  inGame(on, keepPauseBtn) {
    document.getElementById('topbar').hidden = !on || !!keepPauseBtn;
    const tc = document.getElementById('touch');
    tc.hidden = !(on && touchVisible());
    if (on) {
      tc.querySelector('[data-act="grab"]').hidden = !hasGrab();
      tc.querySelector('[data-act="super"]').hidden = !hasSuper();
    } else { tc.querySelectorAll('.on').forEach((n) => n.classList.remove('on')); Input.clearAll(); }
  },
};

// ===================== 스티커와 칭호 =====================
const STICKERS = [
  { id: 'banana1', icon: '🍌', name: '첫 바나나', hint: '바나나를 하나 먹어요', test: (d) => d.bananasTotal >= 1 },
  { id: 'banana100', icon: '🍌', name: '바나나 100개', hint: '바나나 100개 모으기', test: (d) => d.bananasTotal >= 100 },
  { id: 'banana500', icon: '🧺', name: '바나나 부자', hint: '바나나 500개 모으기', test: (d) => d.bananasTotal >= 500 },
  { id: 'banana1000', icon: '🏆', name: '바나나 대장', hint: '바나나 1000개 모으기', test: (d) => d.bananasTotal >= 1000 },
  { id: 'king1', icon: '👑', name: '첫 왕바나나', hint: '왕바나나 1개 찾기', test: () => totalKings() >= 1 },
  { id: 'king10', icon: '💛', name: '왕바나나 10개', hint: '왕바나나 10개 찾기', test: () => totalKings() >= 10 },
  { id: 'kingAll', icon: '🌟', name: '왕바나나 박사', hint: `왕바나나 ${TOTAL_KINGS}개 모두 찾기`, test: () => totalKings() >= TOTAL_KINGS },
  { id: 'jungle', icon: '🌴', name: '정글 탐험가', hint: '1층을 깨요', test: (d) => !!d.cleared.jungle },
  { id: 'mushroom', icon: '🍄', name: '버섯 숲 탐험가', hint: '2층을 깨요', test: (d) => !!d.cleared.mushroom },
  { id: 'sand', icon: '🏜️', name: '모래 동굴 탐험가', hint: '3층을 깨요', test: (d) => !!d.cleared.sand },
  { id: 'dino', icon: '🦖', name: '꼬마 공룡 박사', hint: '4층을 깨요', test: (d) => !!d.cleared.dino },
  { id: 'ice', icon: '🧊', name: '얼음 탐험가', hint: '5층을 깨요', test: (d) => !!d.cleared.ice },
  { id: 'candy', icon: '🍭', name: '사탕 탐험가', hint: '6층을 깨요', test: (d) => !!d.cleared.candy },
  { id: 'lava', icon: '🌋', name: '용암 탐험가', hint: '7층을 깨요', test: (d) => !!d.cleared.lava },
  { id: 'boss', icon: '🥇', name: '대왕을 이겼다!', hint: '두더지 대왕 물리치기', test: (d) => !!d.cleared.boss },
  { id: 'super', icon: '⭐', name: '슈퍼 변신!', hint: '슈퍼 뭉치로 변신하기', test: (d) => d.stats.supers >= 1 },
  { id: 'enemies', icon: '🥊', name: '용감한 주먹', hint: '적 30마리 혼내 주기', test: (d) => d.stats.enemies >= 30 },
  { id: 'blocks', icon: '🧱', name: '쾅쾅 대장', hint: '블록 1000개 부수기', test: (d) => d.stats.blocks >= 1000 },
  { id: 'add', icon: '➕', name: '더하기 박사', hint: '더하기 퀴즈 5번 성공', test: (d) => d.mini.add >= 5 },
  { id: 'sub', icon: '➖', name: '빼기 박사', hint: '빼기 퀴즈 5번 성공', test: (d) => d.mini.sub >= 5 },
  { id: 'word', icon: '🔤', name: '영어 단어 박사', hint: '영어 단어 놀이 5번 성공', test: (d) => d.mini.word >= 5 },
  { id: 'sentence', icon: '📖', name: '영어 읽기 왕', hint: '영어 문장 놀이 3번 성공', test: (d) => d.mini.sentence >= 3 },
  { id: 'order', icon: '🧩', name: '영어 순서 왕', hint: '영어 순서 놀이 3번 성공', test: (d) => d.mini.order >= 3 },
  { id: 'diff', icon: '🔍', name: '눈썰미 왕', hint: '틀린 그림 찾기 3번 성공', test: (d) => d.mini.diff >= 3 },
  { id: 'maze', icon: '🌀', name: '미로 탈출 왕', hint: '미로 찾기 3번 성공', test: (d) => d.mini.maze >= 3 },
  { id: 'memory', icon: '🃏', name: '기억력 왕', hint: '짝 맞추기 3번 성공', test: (d) => d.mini.memory >= 3 },
  { id: 'quiz', icon: '❓', name: '물음표 바위 해결사', hint: '물음표 바위 5개 풀기', test: (d) => d.stats.quizRocks >= 5 },
  { id: 'numblock1', icon: '🔢', name: '첫 숫자 블록', hint: '숫자 블록 문제 1개 풀기', test: (d) => (d.stats.numPuz || 0) >= 1 },
  { id: 'numblock', icon: '🧮', name: '숫자 블록 박사', hint: '숫자 블록 문제 10개 풀기', test: (d) => (d.stats.numPuz || 0) >= 10 },
];
const RANKS = [[0, '🌱', '새싹 탐험가'], [3, '🎒', '꼬마 탐험가'], [7, '🔦', '용감한 탐험가'], [12, '🦸', '바나나 영웅'], [18, '👑', '정글의 왕'], [24, '🏆', '전설의 탐험왕']];
function stickerCount() { return STICKERS.filter((s) => Save.data.stickers[s.id]).length; }
function rankOf(n) { let r = RANKS[0]; for (const x of RANKS) if (n >= x[0]) r = x; return r; }
const toastQueue = [];
let toastBusy = false;
function checkStickers() {
  const d = Save.data;
  const before = rankOf(stickerCount());
  let got = 0;
  for (const s of STICKERS) {
    if (!d.stickers[s.id] && s.test(d)) { d.stickers[s.id] = Date.now(); got++; toastQueue.push({ icon: s.icon, title: '새 스티커!', name: s.name }); }
  }
  if (!got) return;
  const after = rankOf(stickerCount());
  if (after !== before) toastQueue.push({ icon: after[1], title: '칭호가 올랐어요!', name: `${playerName()} ${after[2]}`, rank: true });
  Save.save();
  runToasts();
  updateTitle();
}
function runToasts() {
  if (toastBusy || !toastQueue.length) return;
  toastBusy = true;
  let s = toastQueue.shift();
  const more = toastQueue.filter((q) => !q.rank);
  if (!s.rank && more.length >= 2) {
    // 한꺼번에 여러 장이면 하나로 모아서 알려 줘요
    const n = more.length + 1;
    for (let i = toastQueue.length - 1; i >= 0; i--) if (!toastQueue[i].rank) toastQueue.splice(i, 1);
    s = { icon: '🏅', title: `새 스티커 ${n}장!`, name: '스티커북을 열어 봐요' };
  }
  const el = document.getElementById('toast');
  el.innerHTML = `<span class="toast-icon" aria-hidden="true">${s.icon}</span><span class="toast-text"><b>${s.title}</b> ${s.name}</span>`;
  el.classList.toggle('rank', !!s.rank);
  el.classList.toggle('bottom', G.state !== 'play');
  el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  Sound.sfx('sticker');
  if (s.rank) Voice.say(`${callName()}, 칭호가 올랐어! 이제 ${s.name.replace(playerName() + ' ', '')}야!`);
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => { el.hidden = true; toastBusy = false; runToasts(); }, 320); }, 2500);
}

// ===================== 처음 화면 =====================
function updateTitle() {
  const n = playerName();
  const rib = document.getElementById('title-name');
  if (rib) rib.textContent = `${n}의`;
  document.title = `${n}의 쾅쾅 뭉치`;
  const b = document.getElementById('title-bubble');
  if (b) b.textContent = Save.data.endingSeen ? `${callName()}, 숨은 왕바나나를 더 찾아볼까?` : `${callName()}, 같이 대왕바나나 찾으러 가자!`;
  const prof = document.getElementById('title-profile');
  if (prof) {
    const sc = stickerCount(), rk = rankOf(sc);
    prof.innerHTML = `<span class="pill rank-pill">${rk[1]} ${n} · ${rk[2]}</span>` +
      `<span class="pill"><span aria-hidden="true">👑</span><b>${totalKings()} / ${TOTAL_KINGS}</b></span>` +
      `<span class="pill"><span aria-hidden="true">🏅</span><b>${sc} / ${STICKERS.length}</b></span>`;
  }
  const newBadge = document.getElementById('sticker-new');
  if (newBadge) newBadge.hidden = !STICKERS.some((s) => Save.data.stickers[s.id] && !Save.data.seenStickers[s.id]);
}

function showStory(i) {
  G.state = 'story'; G.storyIdx = i;
  const el = UI.screens.story;
  el.querySelector('.story-text').textContent = fill(STORY[i].text);
  el.querySelector('[data-act="story-next"]').textContent = i < STORY.length - 1 ? '다음 ▶' : '출발!';
  el.querySelector('.story-dots').textContent = STORY.map((_, k) => (k === i ? '●' : '○')).join(' ');
  UI.show('story');
  speak(STORY[i].text);
}

// ===================== 땅속 지도 =====================
function buildMap() {
  const list = document.getElementById('map-list');
  list.textContent = '';
  document.getElementById('map-kings').textContent = `${totalKings()} / ${TOTAL_KINGS}`;
  document.getElementById('map-bananas').textContent = `${Save.data.bananasTotal}`;
  document.getElementById('map-title').textContent = `${playerName()}의 땅속 지도`;
  let nextIdx = STAGES.findIndex((s, i) => stageUnlocked(i) && !Save.data.cleared[s.key]);
  STAGES.forEach((s, i) => {
    const open = stageUnlocked(i), done = !!Save.data.cleared[s.key];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `layer layer-${s.key}` + (open ? '' : ' locked') + (i === nextIdx ? ' next' : '');
    card.disabled = !open;
    if (i === nextIdx) card.dataset.primary = '';
    const kings = s.kings ? Save.data.kings[s.key].map((g, k) => `<span class="kb ${g ? 'got' : ''} ${k < s.need ? 'need' : ''}" aria-hidden="true">🍌</span>`).join('') : '<span class="kb-boss">대왕바나나가 기다려요</span>';
    const status = !open ? '잠겨 있어요' : done ? (s.boss ? '되찾았어요!' : '클리어!') : i === nextIdx ? '여기로 가자!' : '';
    card.innerHTML = `<span class="layer-floor">${s.floor}</span><span class="layer-name"><span aria-hidden="true">${s.emoji}</span> ${s.name}</span>` +
      `<span class="layer-gems" aria-label="왕바나나 ${s.kings ? kingCount(s.key) : 0}개">${kings}</span>` +
      `<span class="layer-status">${open ? '' : '<span class="lock" aria-hidden="true">🔒</span>'}${status}</span>`;
    card.addEventListener('click', () => { Sound.init(); Sound.sfx('click'); startStage(i); });
    list.appendChild(card);
  });
}

// ===================== 게임 흐름 =====================
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; UI.show('pause'); UI.inGame(false, true);
  Voice.stop();
}
function resumeGame() {
  if (G.state !== 'pause') return;
  G.state = 'play'; UI.hideAll(); UI.inGame(true); Input.clearAll();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function goMap() {
  Save.save(); releaseWake(); Voice.stop();
  G.state = 'map'; UI.inGame(false); buildMap(); UI.show('map'); Sound.playMusic('title');
}
function goTitle() {
  Save.save(); releaseWake(); Voice.stop(); Sing.close();
  G.state = 'title'; UI.inGame(false); updateTitle(); UI.show('title'); Sound.playMusic('title');
}
function showClearScreen(first) {
  const el = UI.screens.clear;
  const n = kingCount(stage.key);
  el.querySelector('.clear-title').textContent = `${stage.floor} 클리어!`;
  el.querySelector('.clear-praise').textContent = pick([`${playerName()} 최고! 정말 잘했어요!`, `우와, ${playerName()} 대단해요!`, `${callName()}, 멋져요! 뭉치가 엄청 기뻐해요!`]);
  el.querySelector('.clear-bananas').textContent = `${G.stageBananas}개`;
  el.querySelector('.clear-gems').textContent = `${n} / ${stage.kings}개`;
  el.querySelector('.clear-tip').textContent = n < stage.kings ? `숨은 왕바나나가 ${stage.kings - n}개 더 있어요. 나중에 다시 찾아봐요!` : '이 층의 왕바나나를 모두 찾았어요!';
  const rw = el.querySelector('.reward');
  if (first && stage.reward) {
    rw.hidden = false;
    rw.querySelector('.reward-title').textContent = stage.reward.title;
    rw.querySelector('.reward-text').textContent = fill(stage.reward.text);
  } else rw.hidden = true;
  const next = STAGES[stageIndex + 1];
  const nb = el.querySelector('[data-act="next"]');
  nb.hidden = !next;
  if (next) nb.textContent = next.boss ? '대왕의 방으로!' : '다음 층으로!';
  UI.show('clear');
  say(first && stage.reward ? `${stage.floor} 클리어! ${playerName()} 최고! 새로운 힘, ${stage.reward.title}!` : `${stage.floor} 클리어! 잘했어, ${callName()}!`);
  checkStickers();
}
function showEndingScreen() {
  const el = UI.screens.ending;
  el.querySelector('.end-text').textContent = `해냈다! ${nameWa()} 뭉치 덕분에 대왕바나나와 바나나가 정글로 돌아왔어요. 두더지 대왕도 "미안해!" 하고 사과했대요.`;
  el.querySelector('.end-gems').textContent = `${totalKings()} / ${TOTAL_KINGS}개`;
  el.querySelector('.end-bananas').textContent = `${Save.data.bananasTotal}개`;
  el.querySelector('.end-tip').textContent = totalKings() < TOTAL_KINGS ? '숨은 왕바나나를 모두 모으면 황금 왕관을 받을 수 있어요!' : '왕바나나를 모두 모았어요! 옷장에서 황금 왕관을 써 봐요!';
  UI.show('ending');
  say(`해냈다! ${callName()}, 대왕바나나가 돌아왔어! 고마워! 상장도 받아 봐!`);
  checkStickers();
}

// ===================== 상장 =====================
function showCertificate(from) {
  UI.back = from || 'stickers';
  const el = UI.screens.cert;
  const d = new Date();
  el.querySelector('.cert-name').textContent = playerName();
  el.querySelector('.cert-text').textContent =
    `위 어린이는 고릴라 뭉치와 함께 땅속 일곱 층을 용감하게 내려가 두더지 대왕을 물리치고 대왕바나나를 되찾아 왔기에 이 상장을 줍니다.`;
  el.querySelector('.cert-stats').textContent = `찾은 왕바나나 ${totalKings()}개 · 모은 바나나 ${Save.data.bananasTotal}개 · 스티커 ${stickerCount()}개`;
  el.querySelector('.cert-date').textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  G.state = 'cert';
  UI.show('cert');
  Sound.sfx('great');
  say(`상장! ${playerName()}. 정말 자랑스러워!`);
}

// ===================== 스티커북 =====================
function buildStickers() {
  const grid = document.getElementById('sticker-grid');
  grid.textContent = '';
  const sc = stickerCount(), rk = rankOf(sc);
  const nextRank = RANKS.find((r) => r[0] > sc);
  document.getElementById('sticker-rank').textContent = `${rk[1]} ${playerName()} · ${rk[2]}`;
  document.getElementById('sticker-count').textContent = `${sc} / ${STICKERS.length}`;
  document.getElementById('sticker-next').textContent = nextRank ? `스티커 ${nextRank[0] - sc}개 더 모으면 ${nextRank[1]} ${nextRank[2]}!` : '모든 칭호를 얻었어요!';
  document.getElementById('sticker-bar').style.width = `${Math.round((sc / STICKERS.length) * 100)}%`;
  STICKERS.forEach((s) => {
    const got = !!Save.data.stickers[s.id];
    const fresh = got && !Save.data.seenStickers[s.id];
    const li = document.createElement('li');
    li.className = 'sticker' + (got ? ' got' : '') + (fresh ? ' fresh' : '');
    li.innerHTML = `<span class="st-icon" aria-hidden="true">${got ? s.icon : '?'}</span><span class="st-name">${got ? s.name : '아직 비밀'}</span><span class="st-hint">${s.hint}</span>` +
      (fresh ? '<span class="st-new">새것!</span>' : '');
    grid.appendChild(li);
    if (got) Save.data.seenStickers[s.id] = true;
  });
  document.querySelector('#scr-stickers [data-act="cert"]').hidden = !Save.data.cleared.boss;
  Save.save();
  updateTitle();
}

// ===================== 놀이방 =====================
function buildPlay() {
  const grid = document.getElementById('play-grid');
  grid.textContent = '';
  document.getElementById('play-title').textContent = `${playerName()}의 놀이방`;
  document.querySelectorAll('#play-level [data-lv]').forEach((b) => {
    const on = +b.dataset.lv === Save.data.miniLevel;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const cards = [];
  MiniGames.GROUPS.forEach(([gk, gname, gicon]) => {
    const h = document.createElement('h3');
    h.className = 'play-group';
    h.innerHTML = `<span aria-hidden="true">${gicon}</span> ${gname}`;
    cards.push(h);
    Object.entries(MiniGames.GAMES).filter(([, g]) => g.group === gk).forEach(([key, g]) => cards.push([key, g]));
  });
  cards.forEach((it) => {
    if (it instanceof HTMLElement) { grid.appendChild(it); return; }
    const [key, g] = it;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'play-card';
    const cnt = Save.data.mini[key] || 0;
    b.innerHTML = `<span class="pc-icon" aria-hidden="true">${g.icon}</span><span class="pc-name">${g.name}</span>` +
      `<span class="pc-desc">${g.desc}</span><span class="pc-count">${cnt ? `성공 ${cnt}번` : '처음 해 봐요'}</span>`;
    b.addEventListener('click', () => {
      Sound.init(); Sound.sfx('click');
      G.state = 'play-room';
      Sound.playMusic('mini');
      MiniGames.open(key, Save.data.miniLevel, {
        name: playerName(), costume: Save.data.costume, closeText: '그만할래',
        rewardText: '칭찬 도장 꾹! 스티커에 한 걸음 더 가까워졌어요.',
        onDone: (ok) => {
          if (ok) { Save.data.mini[key] = (Save.data.mini[key] || 0) + 1; Save.save(); checkStickers(); }
          G.state = 'play-room'; buildPlay(); UI.show('play'); Sound.playMusic('title');
        },
      });
    });
    grid.appendChild(b);
  });
}

// ===================== 옷장 =====================
function buildCloset() {
  const grid = document.getElementById('closet-grid');
  grid.textContent = '';
  COSTUMES.forEach((c, i) => {
    const ok = costumeUnlocked(i);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'costume' + (ok ? '' : ' locked') + (Save.data.costume === i ? ' selected' : '');
    b.disabled = !ok;
    const cvs = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = 96 * dpr; cvs.height = 96 * dpr; cvs.style.width = '96px'; cvs.style.height = '96px';
    const g = cvs.getContext('2d');
    g.setTransform(dpr * 1.45, 0, 0, dpr * 1.45, 0, 0);
    drawMoongchi(g, 30, 62, { facing: 1, pose: 'idle', t: 0, costume: i, alpha: ok ? 1 : 0.35, noIdleBeat: true });
    b.appendChild(cvs);
    const nm = document.createElement('span'); nm.className = 'costume-name'; nm.textContent = c.name; b.appendChild(nm);
    const req = document.createElement('span'); req.className = 'costume-req';
    req.textContent = ok ? (Save.data.costume === i ? '쓰고 있어요' : '써 보기') : c.hint;
    b.appendChild(req);
    b.addEventListener('click', () => { Save.data.costume = i; Save.save(); Sound.sfx('click'); buildCloset(); });
    grid.appendChild(b);
  });
  document.getElementById('closet-bananas').textContent = `${Save.data.bananasTotal}`;
}

// ===================== 설정 =====================
function syncSettings() {
  document.getElementById('set-name').value = Save.data.name || '';
  document.getElementById('set-friend').value = Save.data.friend || '';
  document.getElementById('set-sfx').checked = !!Save.data.sfx;
  document.getElementById('set-music').checked = !!Save.data.music;
  document.getElementById('set-voice').checked = !!Save.data.voice;
  document.getElementById('set-touch').value = Save.data.touch || 'auto';
  document.getElementById('voice-note').hidden = Voice.available;
  const rb = document.getElementById('btn-reset'); rb.dataset.arm = ''; rb.textContent = '처음부터 다시 하기';
}
function applySettings() { Sound.setSfx(!!Save.data.sfx); Sound.setMusic(!!Save.data.music); Voice.enabled = !!Save.data.voice; }

// ===================== 화면 켜짐 유지 =====================
let wakeLock = null;
function requestWake() {
  try { if (navigator.wakeLock && !wakeLock) navigator.wakeLock.request('screen').then((l) => { wakeLock = l; l.addEventListener('release', () => { wakeLock = null; }); }).catch(() => {}); } catch (e) { /* 무시 */ }
}
function releaseWake() { try { if (wakeLock) wakeLock.release(); } catch (e) { /* 무시 */ } wakeLock = null; }

// ===================== 버튼 연결 =====================
function focusables(scr) {
  return [...scr.querySelectorAll('button, input, select')].filter((b) => !b.disabled && !b.hidden && b.offsetParent !== null);
}
function bindUI() {
  const on = (sel, fn) => document.querySelectorAll(sel).forEach((n) => n.addEventListener('click', (e) => { Sound.init(); Sound.sfx('click'); fn(e); }));
  on('[data-act="start"]', () => { if (!Save.data.storySeen) showStory(0); else goMap(); });
  on('[data-act="story-next"]', () => {
    if (G.storyIdx < STORY.length - 1) showStory(G.storyIdx + 1);
    else { Save.data.storySeen = true; Save.save(); goMap(); }
  });
  on('[data-act="story-skip"]', () => { Save.data.storySeen = true; Save.save(); goMap(); });
  on('[data-act="story-again"]', () => showStory(0));
  on('[data-act="closet"]', () => { G.state = 'closet'; buildCloset(); UI.show('closet'); });
  on('[data-act="help"]', () => { G.state = 'help'; UI.show('help'); });
  on('[data-act="settings"]', () => { G.state = 'settings'; syncSettings(); UI.show('settings'); });
  on('[data-act="play"]', () => { G.state = 'play-room'; buildPlay(); UI.show('play'); });
  on('[data-act="sing"]', () => Sing.open());
  on('[data-act="stickers"]', () => { G.state = 'stickers'; buildStickers(); UI.show('stickers'); });
  on('[data-act="cert"]', () => showCertificate(UI.cur === 'ending' ? 'ending' : 'stickers'));
  on('[data-act="cert-close"]', () => {
    if (UI.back === 'ending') { G.state = 'ending'; UI.show('ending'); }
    else { G.state = 'stickers'; buildStickers(); UI.show('stickers'); }
  });
  on('[data-act="title"]', () => goTitle());
  on('[data-act="map"]', () => goMap());
  on('[data-act="resume"]', () => resumeGame());
  on('[data-act="retry"]', () => startStage(stageIndex));
  on('[data-act="next"]', () => { if (STAGES[stageIndex + 1]) startStage(stageIndex + 1); else goMap(); });
  on('#btn-pause', () => pauseGame());
  on('[data-act="fullscreen"]', () => {
    const d = document.documentElement;
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (d.requestFullscreen) d.requestFullscreen().catch(() => {});
      else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
    } catch (e) { /* 전체 화면을 못 쓰는 곳 */ }
  });
  document.querySelectorAll('#play-level [data-lv]').forEach((b) => b.addEventListener('click', () => {
    Sound.init(); Sound.sfx('click'); Save.data.miniLevel = +b.dataset.lv; Save.save(); buildPlay();
  }));
  document.getElementById('set-name').addEventListener('input', (e) => {
    Save.data.name = e.target.value.slice(0, 10); Save.save(); updateTitle();
  });
  document.getElementById('set-friend').addEventListener('input', (e) => { Save.data.friend = e.target.value.slice(0, 10); Save.save(); });
  Sing.bind();
  document.getElementById('set-sfx').addEventListener('change', (e) => { Save.data.sfx = e.target.checked; Save.save(); applySettings(); });
  document.getElementById('set-music').addEventListener('change', (e) => { Save.data.music = e.target.checked; Save.save(); applySettings(); });
  document.getElementById('set-voice').addEventListener('change', (e) => { Save.data.voice = e.target.checked; Save.save(); applySettings(); if (e.target.checked) Voice.say('목소리 안내를 켰어요.'); });
  document.getElementById('set-touch').addEventListener('change', (e) => { Save.data.touch = e.target.value; Save.save(); });
  document.getElementById('btn-reset').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; return; }
    Save.reset(); applySettings(); syncSettings(); updateTitle();
    b.textContent = '모두 지웠어요';
  });
  const pauseSfx = document.getElementById('pause-sfx'), pauseMusic = document.getElementById('pause-music');
  pauseSfx.addEventListener('change', (e) => { Save.data.sfx = e.target.checked; Save.save(); applySettings(); });
  pauseMusic.addEventListener('change', (e) => { Save.data.music = e.target.checked; Save.save(); applySettings(); });
  new MutationObserver(() => { pauseSfx.checked = !!Save.data.sfx; pauseMusic.checked = !!Save.data.music; })
    .observe(UI.screens.pause, { attributes: true, attributeFilter: ['hidden'] });
  Input.bindTouch(document.getElementById('touch'));
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      Input.device = 'touch';
      if (!isTouch) { isTouch = true; if (G.state === 'play') UI.inGame(true); }
    }
    Sound.init();
  }, { capture: true });
  window.addEventListener('pointerup', () => Sound.init(), { capture: true });
  window.addEventListener('touchend', () => Sound.init(), { capture: true, passive: true });
  window.addEventListener('keydown', (e) => {
    Sound.init();
    if (G.state === 'play') return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    if (MiniGames.active) {
      if (e.code === 'Escape') { e.preventDefault(); MiniGames.close(false); }
      return;
    }
    const scr = UI.cur && UI.screens[UI.cur];
    if (!scr) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (G.state === 'pause') resumeGame();
      else if (UI.cur === 'cert') document.querySelector('[data-act="cert-close"]').click();
      else if (['closet', 'help', 'settings', 'play', 'stickers', 'map', 'sing'].includes(UI.cur)) goTitle();
      return;
    }
    const btns = focusables(scr);
    if (!btns.length) return;
    if (/^Arrow/.test(e.code)) {
      e.preventDefault();
      const i = btns.indexOf(document.activeElement);
      const d = e.code === 'ArrowDown' || e.code === 'ArrowRight' ? 1 : -1;
      btns[(i < 0 ? 0 : i + d + btns.length) % btns.length].focus();
    } else if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') && !btns.includes(document.activeElement)) {
      e.preventDefault();
      (scr.querySelector('[data-primary]:not([hidden]):not([disabled])') || btns[0]).click();
    }
  });
  Input.onPress((a, dev) => {
    if (dev !== 'pad' || G.state === 'play') return;
    let scr;
    if (MiniGames.active) {
      if (MiniGames.action(a)) return;
      scr = document.getElementById('scr-mini');
      if (a === 'pause' || a === 'grab') { MiniGames.close(false); return; }
    } else scr = UI.cur && UI.screens[UI.cur];
    if (!scr) return;
    const btns = focusables(scr);
    if (!btns.length) return;
    const i = btns.indexOf(document.activeElement);
    if (a === 'down' || a === 'right') btns[(i + 1 + btns.length) % btns.length].focus();
    else if (a === 'up' || a === 'left') btns[(i - 1 + btns.length * 2) % btns.length].focus();
    else if (a === 'jump' || a === 'punch' || a === 'grab') { (i >= 0 ? btns[i] : (scr.querySelector('[data-primary]:not([hidden]):not([disabled])') || btns[0])).click(); }
    else if (a === 'pause' && G.state === 'pause') resumeGame();
  });
}

// ===================== 시작 =====================
function boot(data) {
  Save.load();
  if (data && data.save && typeof data.save === 'object') { Object.assign(Save.data, data.save); Save.fix(); }
  if (isTouch) Input.device = 'touch';
  applySettings();
  UI.init();
  bindUI();
  resize();
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (G.state === 'play') pauseGame(); Save.save(); Sound.suspend(); Voice.stop(); }
    else { Sound.resume(); if (G.state === 'play') requestWake(); }
  });
  window.addEventListener('pagehide', () => Save.save());
  if (document.fonts && document.fonts.load) { document.fonts.load('20px Jua').catch(() => {}); document.fonts.load('20px "Black Han Sans"').catch(() => {}); }
  updateTitle();
  UI.inGame(false);
  UI.show('title');
  G.state = 'title';
  Sound.playMusic('title');
  setTimeout(checkStickers, 1200);
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) {
    try { window.claude.hot.snapshot(() => ({ save: Save.data })); } catch (e) { /* 무시 */ }
  }
  startLoop();
}
(function start() {
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(boot);
  else boot((hot && hot.data) || {});
})();
