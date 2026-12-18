// 쾅쾅 뭉치 — 게임 본체 (규칙, 주인공, 적, 보스, 그리기)
'use strict';

// ===================== 기본 값 =====================
const GRAV = 1900, MAX_FALL = 780, WALK = 215, JUMP_V = 650, CLIMB_V = 165, LADDER_V = 175;
const METER_NEED = 40, STEP = 1 / 60, SUPER_TIME = 14, SNEAK = 95;
const ROCK = 100; // 보스가 던진 바위를 들고 있을 때
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const FONT = 'Jua, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

const TDEF = [];
TDEF[TILE.AIR] = { solid: false };
TDEF[TILE.BEDROCK] = { solid: true, hp: 0 };
TDEF[TILE.SOFT] = { solid: true, hp: 1, kind: 'soft', drop: 0.07 };
TDEF[TILE.SOFT_TOP] = { solid: true, hp: 1, kind: 'soft', drop: 0.07 };
TDEF[TILE.MEDIUM] = { solid: true, hp: 2, kind: 'medium', drop: 0.12 };
TDEF[TILE.HARD] = { solid: true, hp: 4, kind: 'hard', drop: 0.4 };
TDEF[TILE.BANANA] = { solid: true, hp: 1, kind: 'soft', bananas: 3 };
TDEF[TILE.CRYSTAL] = { solid: true, hp: 2, kind: 'crystal', bananas: 5 };
TDEF[TILE.BOOM] = { solid: true, hp: 1, kind: 'boom' };
TDEF[TILE.CRATE] = { solid: true, hp: 1, kind: 'wood', heart: true, bananas: 2 };
TDEF[TILE.PLATFORM] = { solid: false, oneway: true, hp: 0 };
TDEF[TILE.LAVA] = { solid: false, hazard: 'lava' };
TDEF[TILE.SPIKE] = { solid: false, hazard: 'spike' };
TDEF[TILE.GLASS] = { solid: true, hp: 1, kind: 'glass', onlyThrow: true };
TDEF[TILE.METAL] = { solid: true, hp: 0, kind: 'metal' };
TDEF[TILE.GATE] = { solid: true, hp: 0, kind: 'metal' };
TDEF[TILE.LADDER] = { solid: false, ladder: true };
TDEF[TILE.BOUNCE] = { solid: true, hp: 0, bounce: true };
TDEF[TILE.QUIZ] = { solid: true, hp: 0, quiz: true };
TDEF[TILE.NUMBLK] = { solid: true, hp: 0, num: true }; // 숫자 블록: 펀치로 정답 고르기
TDEF[TILE.CAGE] = { solid: true, hp: 0, kind: 'metal' }; // 금빛 우리: 정답을 맞히면 열려요

// 지도 글자 → 블록 (범례는 README.md)
const CHAR_TILE = { '.': 0, '#': 1, d: 2, g: 3, s: 4, R: 5, b: 6, c: 7, x: 8, w: 9, '=': 10, L: 11, '^': 12, Y: 13, M: 14, H: 16, u: 17, '%': 18, o: 19, C: 20 };
const GEM_INHERIT = { d: 2, g: 2, b: 2, s: 4, R: 5, c: 7 };

const STAGES = [
  { key: 'desert', floor: '1단계', name: '모래바람 사막', music: 'desert', medals: 6, need: 3, skyRows: 11, horizonRow: 11, emoji: '🏜️', mission: 'storm',
    reward: { title: '잡아 던지기', text: '{grab} 눌러 블록을 번쩍 들고, 한 번 더 눌러 휙 던져요!' } },
  { key: 'sea', floor: '2단계', name: '출렁출렁 바닷가', music: 'sea', medals: 6, need: 3, skyRows: 11, horizonRow: 11, emoji: '🌊', mission: 'typhoon',
    reward: { title: '두 번 점프', text: '공중에서 {jump} 한 번 더 누르면 한 번 더 뛰어올라요!' } },
  { key: 'land', floor: '3단계', name: '흔들흔들 바나나 마을', music: 'land', medals: 6, need: 3, skyRows: 13, horizonRow: 13, emoji: '🏘️', mission: 'quake',
    reward: { title: '슈퍼 뭉치', text: '바나나를 40개 모으면 {super} 눌러 슈퍼 뭉치로 변신해요!' } },
  { key: 'ice', floor: '4단계', name: '꽁꽁 얼음 동굴', music: 'ice', medals: 6, need: 4, emoji: '🧊', mission: 'icicle',
    reward: { title: '바나나 자석', text: '멀리 있는 바나나도 쏙쏙 끌려와요!' } },
  { key: 'volcano', floor: '5단계', name: '부글부글 화산', music: 'volcano', medals: 6, need: 4, emoji: '🌋', mission: 'eruption',
    reward: { title: '왕주먹', text: '펀치가 더 세지고, 한 번에 더 넓게 부서져요!' } },
  { key: 'dark', floor: '6단계', name: '깜깜 곰 동굴', music: 'dark', medals: 6, need: 4, emoji: '🐻', mission: 'bear',
    reward: { title: '하트 하나 더', text: '이제 하트가 5개예요. 더 튼튼해졌어요!' } },
  { key: 'forest', floor: '7단계', name: '오싹오싹 숲', music: 'forest', medals: 6, need: 6, skyRows: 17, horizonRow: 17, emoji: '🌲', mission: 'medals',
    reward: { title: '오래가는 슈퍼', text: '슈퍼 뭉치 시간이 14초에서 20초로 길어졌어요!' } },
  { key: 'echo', floor: '8단계', name: '노래하는 동굴', music: 'echo', medals: 6, need: 4, emoji: '🎵', mission: 'song',
    reward: { title: '하트 또 하나', text: '이제 하트가 6개예요. 아주 튼튼해요!' } },
  { key: 'spider', floor: '9단계', name: '거미줄 동굴', music: 'spider', medals: 6, need: 4, emoji: '🕷️', mission: 'web',
    reward: { title: '티라노 대왕의 성', text: '마지막 문이 열렸어요. 대왕 금메달을 되찾으러 가자!' } },
  { key: 'trex', floor: '10단계', name: '티라노 대왕의 성', music: 'trex', medals: 0, need: 0, boss: true, emoji: '🦖' },
];
const TOTAL_MEDALS = STAGES.reduce((a, s) => a + s.medals, 0);
const quizLevel = (i) => (i <= 1 ? 1 : i <= 4 ? 2 : 3);

const COSTUMES = [
  { name: '노란 안전모', test: () => true, hint: '' },
  { name: '빨간 모자', test: (d) => d.bananasTotal >= 150, hint: '바나나 150개 모으면' },
  { name: '공룡 모자', test: (d) => !!d.cleared.land, hint: '3단계 바나나 마을을 깨면' },
  { name: '요리사 모자', test: (d) => !!d.cleared.dark, hint: '6단계 곰 동굴을 깨면' },
  { name: '해적 모자', test: (d) => d.bananasTotal >= 600, hint: '바나나 600개 모으면' },
  { name: '우주 헬멧', test: (d) => d.bananasTotal >= 1200, hint: '바나나 1200개 모으면' },
  { name: '생일 고깔모자', test: () => (typeof stickerCount === 'function' ? stickerCount() : 0) >= 12, hint: '스티커 12개 모으면' },
  { name: '황금 왕관', test: () => totalMedals() >= TOTAL_MEDALS, hint: `금메달 ${TOTAL_MEDALS}개를 모두 모으면` },
];

const STORY = [
  { scene: 'village', text: '여기는 바나나 마을. 오늘은 신나는 탐험 대회 날! 1등 보물은 반짝반짝 대왕 금메달이에요. 고릴라 뭉치와 {name_은} 단짝 친구예요.' },
  { scene: 'theft', text: '그런데 쿵쿵쿵! 욕심쟁이 티라노 대왕이 나타나 대왕 금메달과 금메달을 몽땅 가져가 버렸어요!' },
  { scene: 'go', text: '{call}, 뭉치랑 같이 열 단계 모험을 떠나자! 단계마다 미션을 해내고 금메달을 찾으면 다음 문이 열려!' },
];

// ===================== 저장 =====================
const SAVE_KEY = 'kwangkwang-moongchi-v1';
const Save = {
  data: null,
  defaults() {
    return {
      version: 3, name: '진우', friend: '서우', cleared: {}, medals: {}, missions: {}, mazes: {}, bananasTotal: 0, costume: 0, sfx: true, music: true, voice: true,
      touch: 'auto', storySeen: false, endingSeen: false,
      stats: { enemies: 0, blocks: 0, supers: 0, quizRocks: 0, specials: 0, numPuz: 0, missions: 0 },
      mini: { add: 0, sub: 0, word: 0, sentence: 0, order: 0, diff: 0, maze: 0, memory: 0 }, miniLevel: 1, stickers: {}, seenStickers: {},
    };
  },
  fix() {
    const d = this.data, def = this.defaults();
    if (!(d.version >= 3)) {
      // 10단계 모험으로 바뀌었어요: 단계 기록만 새로 시작하고, 바나나·스티커·놀이 기록은 그대로 둬요
      if (d.version) d.upgraded = true;
      d.cleared = {}; d.medals = {}; d.missions = {}; d.storySeen = false; d.endingSeen = false;
    }
    delete d.kings; delete d.gems;
    for (const k of ['cleared', 'medals', 'missions', 'mazes', 'stickers', 'seenStickers']) if (typeof d[k] !== 'object' || !d[k] || Array.isArray(d[k])) d[k] = {};
    for (const s of STAGES) {
      if (!s.medals) continue;
      const g = d.medals[s.key];
      if (!Array.isArray(g) || g.length !== s.medals) d.medals[s.key] = new Array(s.medals).fill(false).map((v, i) => !!(Array.isArray(g) && g[i]));
    }
    d.stats = Object.assign({}, def.stats, d.stats || {});
    d.mini = Object.assign({}, def.mini, d.mini || {});
    if (!(d.costume >= 0 && d.costume < COSTUMES.length) || !COSTUMES[d.costume].test(d)) d.costume = 0;
    d.version = 3;
  },
  load() {
    this.data = this.defaults();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) { const d = JSON.parse(raw); if (d && typeof d === 'object') { this.data = Object.assign(this.defaults(), d); if (!d.version) this.data.version = 1; } }
    } catch (e) { /* 저장 공간을 못 쓰면 이번만 기억해요 */ }
    this.fix();
  },
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* 무시 */ } },
  reset() {
    const keep = { name: this.data.name, friend: this.data.friend, sfx: this.data.sfx, music: this.data.music, voice: this.data.voice, touch: this.data.touch };
    this.data = Object.assign(this.defaults(), keep); this.fix(); this.save();
  },
};

// 단계를 깨면 생기는 힘
const POWER_STAGE = { grab: 'desert', double: 'sea', super: 'land', magnet: 'ice', bigFist: 'volcano', heart5: 'dark', longSuper: 'forest', heart6: 'echo' };
const powerOn = (k) => !!Save.data.cleared[POWER_STAGE[k]];
const hasGrab = () => powerOn('grab');
const hasDouble = () => powerOn('double');
const hasSuper = () => powerOn('super');
const hasMagnet = () => powerOn('magnet');
const hasBigFist = () => powerOn('bigFist');
const maxHearts = () => 4 + (powerOn('heart5') ? 1 : 0) + (powerOn('heart6') ? 1 : 0);
const superTime = () => (powerOn('longSuper') ? 20 : SUPER_TIME);
const medalCount = (key) => (Save.data.medals[key] || []).filter(Boolean).length;
const totalMedals = () => STAGES.reduce((a, s) => a + (s.medals ? medalCount(s.key) : 0), 0);
const medalSaved = (id) => !!(Save.data.medals[stage.key] || [])[id - 1];
const missionOk = () => !stage.mission || (typeof Mission !== 'undefined' && Mission.done());
const stageUnlocked = (i) => i === 0 || !!Save.data.cleared[STAGES[i - 1].key] || !!Save.data.cleared[STAGES[i].key];
const costumeUnlocked = (i) => !!COSTUMES[i] && COSTUMES[i].test(Save.data);

// ===================== 글자 도우미 =====================
function hasBatchim(word) {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return false;
  return (c - 0xAC00) % 28 !== 0;
}
function playerName() { return (Save.data.name || '').trim() || '친구'; }
function callName() { const n = playerName(); return n + (hasBatchim(n) ? '아' : '야'); }
function josa(pairWith, pairWithout) { const n = playerName(); return n + (hasBatchim(n) ? pairWith : pairWithout); }
const nameWa = () => josa('과', '와');
const nameI = () => josa('이', '가');
const nameEun = () => josa('은', '는');

function labels() {
  const d = Input.device;
  if (d === 'touch') return { move: '◀ ▶ 버튼', jump: '점프 버튼', punch: '펀치 버튼', grab: '잡기 버튼', clap: '짝짝 버튼', super: '슈퍼 버튼', down: '▼', up: '▲' };
  if (d === 'pad') return { move: '왼쪽 스틱', jump: 'B 버튼', punch: 'Y 버튼', grab: 'A 버튼', clap: 'X 버튼', super: 'L 버튼', down: '스틱 아래', up: '스틱 위' };
  return { move: '← → 키', jump: '스페이스바', punch: 'Z 키', grab: 'X 키', clap: 'C 키', super: 'V 키', down: '↓ 키', up: '↑ 키' };
}
const SPEAK = {
  '← → 키': '왼쪽 오른쪽 화살표', 'Z 키': '제트 키', 'X 키': '엑스 키', 'C 키': '씨 키', 'V 키': '브이 키',
  '↓ 키': '아래 화살표', '↑ 키': '위 화살표', '◀ ▶ 버튼': '왼쪽 오른쪽 버튼', '▼': '아래 버튼', '▲': '위 버튼',
  'B 버튼': '비 버튼', 'Y 버튼': '와이 버튼', 'A 버튼': '에이 버튼', 'X 버튼': '엑스 버튼', 'L 버튼': '엘 버튼',
};
function token(k, L, speech) {
  if (k === 'call') return callName();
  if (k === 'name') return playerName();
  if (k === 'name_은') return nameEun();
  if (k === 'name_이') return nameI();
  if (k === 'name_와') return nameWa();
  const v = L[k];
  if (v === undefined) return null;
  return speech ? (SPEAK[v] || v) : v;
}
function fill(tpl) {
  const L = labels();
  return tpl.replace(/\{([\w은이와_]+)\}/g, (m, k) => { const v = token(k, L, false); return v === null ? m : v; });
}
function speak(tpl) {
  const L = labels();
  const txt = tpl.replace(/\{([\w은이와_]+)\}/g, (m, k) => token(k, L, true) || '');
  Voice.say(txt.replace(/[◀▶▲▼←→↑↓]/g, ''));
}

// ===================== 수학 도우미 =====================
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ===================== 지도 =====================
class Level {
  constructor(st) {
    const map = MAPS[st.key];
    const rows = map.rows;
    this.iw = rows[0].length; this.ih = rows.length;
    this.w = this.iw + 2; this.h = this.ih + 2;
    const n = this.w * this.h;
    this.t = new Uint8Array(n).fill(TILE.BEDROCK);
    this.hp = new Uint8Array(n);
    this.bg = new Uint8Array(n);
    this.v = new Uint8Array(n);
    this.spawns = [];
    this.signs = map.signs || {};
    this.quizzes = map.quizzes || {};
    this.numpuz = map.numpuz || {};
    for (let y = 0; y < this.ih; y++) {
      const row = rows[y];
      for (let x = 0; x < this.iw; x++) {
        const ch = row[x] || '.';
        let tile = CHAR_TILE[ch];
        if (tile === undefined) {
          this.spawns.push({ ch, tx: x + 1, ty: y + 1, key: x + ',' + y });
          if (ch === 'q') tile = TILE.QUIZ;
          else tile = ch >= '1' && ch <= '6' ? (GEM_INHERIT[row[x - 1]] || 0) : 0;
        }
        const i = (y + 1) * this.w + x + 1;
        this.t[i] = tile; this.hp[i] = TDEF[tile].hp || 0;
      }
    }
    for (let ty = 0; ty < this.h; ty++) {
      for (let tx = 0; tx < this.w; tx++) {
        const i = ty * this.w + tx, tile = this.t[i];
        this.v[i] = hash2(tx, ty) & 3;
        let bg = (TDEF[tile].solid && tile !== TILE.CAGE) || tile === TILE.LAVA || tile === TILE.SPIKE ? 1 : 0;
        if (st.skyRows !== undefined && ty - 1 >= st.skyRows) bg = 1;
        if (tile === TILE.LADDER && st.skyRows === undefined) bg = 1;
        this.bg[i] = bg;
      }
    }
    // 문, 깃발, 출발 자리 둘레는 절대 안 부서지는 블록으로
    for (const s of this.spawns) {
      if (s.ch === 'D') {
        for (let x = s.tx - 2; x <= s.tx + 3; x++) {
          for (let y = s.ty - 1; y <= s.ty + 2; y++) { const t = this.get(x, y); if (TDEF[t].solid && t !== TILE.BEDROCK) this.set(x, y, TILE.GATE); }
          if (this.get(x, s.ty + 3) !== TILE.BEDROCK) this.set(x, s.ty + 3, TILE.GATE);
        }
      } else if (s.ch === 'F' || s.ch === 'P') {
        for (let x = s.tx - 1; x <= s.tx + 1; x++) { const t = this.get(x, s.ty + 1); if (TDEF[t].solid && t !== TILE.BEDROCK) this.set(x, s.ty + 1, TILE.GATE); }
      }
    }
  }
  get(tx, ty) { return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? TILE.BEDROCK : this.t[ty * this.w + tx]; }
  solid(tx, ty) { return TDEF[this.get(tx, ty)].solid; }
  set(tx, ty, tile) {
    if (tx < 1 || ty < 1 || tx >= this.w - 1 || ty >= this.h - 1) return;
    const i = ty * this.w + tx; this.t[i] = tile; this.hp[i] = TDEF[tile].hp || 0;
  }
}

// ===================== 게임 상태 =====================
const G = {
  state: 'title', time: 0, uiTime: 0, stageT: 0,
  shake: 0, hitstop: 0, flash: 0, fade: 0, fadeDir: 0,
  camX: 0, camY: 0, banner: null, banners: [], bubble: null, activeSign: null,
  revealT: 0, compassT: 0, hintT: 0, saveT: 0, stickerT: 0, storyIdx: 0,
  stageBananas: 0, firstOpen: false, transform: null, comboPulse: 0,
};
let stage = STAGES[0], stageIndex = 0, theme = THEMES.jungle, L = null;
let player = null, boss = null, door = null;
let enemies = [], items = [], projectiles = [], parts = [], booms = [], flags = [], signs = [], quizRocks = [], numPuz = [];
let checkpoint = null, startPos = null, floorY = 0;
const bounceAnim = new Map();
const cam = { x: 0, y: 0 };
const sfxStep = new Set();
let breakCount = 0;

function sfx(name) { if (sfxStep.has(name)) return; sfxStep.add(name); Sound.sfx(name); }

// ===================== 화면 크기 =====================
const app = document.getElementById('app');
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const view = { cssW: 800, cssH: 450, dpr: 1, scale: 1, s: 1, w: 800, h: 450 };
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
let atlas = null, menuAtlas = null;

function readSafe() {
  const probe = document.getElementById('safe-probe');
  if (!probe) return;
  const cs = getComputedStyle(probe);
  safe.top = parseFloat(cs.paddingTop) || 0; safe.right = parseFloat(cs.paddingRight) || 0;
  safe.bottom = parseFloat(cs.paddingBottom) || 0; safe.left = parseFloat(cs.paddingLeft) || 0;
}
function resize() {
  const r = app.getBoundingClientRect();
  const W = Math.max(240, r.width), H = Math.max(200, r.height);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const tilesH = clamp(H / 34, 11, 17);
  let scale = H / (tilesH * T);
  if (W / scale < 12 * T) scale = W / (12 * T);
  if (W / scale > 34 * T) scale = W / (34 * T);
  view.cssW = W; view.cssH = H; view.dpr = dpr; view.scale = scale; view.s = scale * dpr;
  view.w = W / scale; view.h = H / scale;
  readSafe();
  atlas = null; menuAtlas = null;
  document.body.classList.toggle('portrait', H > W * 1.05);
}
function getAtlas() {
  const P = Math.ceil(T * view.s);
  const tk = THEMES[stage.key] ? stage.key : 'jungle';
  const key = tk + P;
  if (!atlas || atlas.key !== key) { atlas = buildAtlas(tk, P); atlas.key = key; }
  return atlas;
}

// ===================== 효과 (파티클) =====================
function addPart(p) { if (parts.length > 500) parts.splice(0, parts.length - 500); parts.push(p); }
function tileColors(tile) {
  const th = theme;
  switch (tile) {
    case TILE.MEDIUM: return [th.medium.base, th.medium.dark, th.medium.light];
    case TILE.HARD: return [th.hard.base, th.hard.dark, th.hard.light];
    case TILE.BANANA: return [th.soft.base, '#ffd93b', th.soft.dark];
    case TILE.CRYSTAL: return [th.crystal[0], th.crystal[1], th.crystal[2]];
    case TILE.BOOM: return ['#d93030', '#ffe27a', '#2a2a2a'];
    case TILE.CRATE: return ['#c98b4b', '#7d4f22', '#a86f36'];
    case TILE.GLASS: return ['#d9f6ff', '#ffffff', '#9fd8f0'];
    case TILE.QUIZ: return ['#9a8cc4', '#6f5f94', '#ffd23f'];
    case TILE.NUMBLK: return ['#fbeccb', '#e9b44c', '#fffdf4'];
    case ROCK: return ['#6f6577', '#8f859a', '#3e3645'];
    default: return [th.soft.base, th.soft.dark, th.soft.light];
  }
}
function debris(x, y, cols, n, power) {
  const k = power || 1;
  for (let i = 0; i < n; i++) {
    addPart({ k: 'chunk', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: rand(-170, 170) * k, vy: rand(-330, -80) * k,
      life: rand(0.5, 0.9), max: 0.9, size: rand(3, 7), color: pick(cols), rot: rand(0, 6), vr: rand(-12, 12) });
  }
}
function dust(x, y, n) {
  for (let i = 0; i < n; i++) addPart({ k: 'dust', x: x + rand(-8, 8), y: y + rand(-4, 2), vx: rand(-40, 40), vy: rand(-40, -10), life: 0.5, max: 0.5, size: rand(5, 9) });
}
function sparkle(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(40, 170);
    addPart({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.4, 0.8), max: 0.8, size: rand(2.5, 5), color: color || '#fff6b0' });
  }
}
function popText(x, y, text, color, size) {
  addPart({ k: 'text', x, y, vx: 0, vy: -46, life: 0.8, max: 0.8, text, color: color || '#ffffff', size: size || 18 });
}
function ring(x, y, maxR, color, dur) { addPart({ k: 'ring', x, y, vx: 0, vy: 0, life: dur || 0.5, max: dur || 0.5, size: maxR, color: color || '#ffffff' }); }
function shake(n) { G.shake = Math.max(G.shake, REDUCED ? n * 0.3 : n); }
function updateParts(dt) {
  for (const p of parts) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.k === 'chunk') { p.vy += 1500 * dt; p.rot += p.vr * dt; }
    else if (p.k === 'spark') { p.vx *= 0.92; p.vy *= 0.92; }
    else if (p.k === 'dust') { p.vx *= 0.95; p.size += dt * 10; }
  }
  if (parts.length && parts.some((p) => p.life <= 0)) parts = parts.filter((p) => p.life > 0);
}
function drawParts(list) {
  for (const p of list) {
    if (p.life <= 0) continue;
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = p.k === 'chunk' ? Math.min(1, a * 2) : a;
    switch (p.k) {
      case 'chunk':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); ctx.restore();
        break;
      case 'dust': ctx.fillStyle = 'rgba(255,255,255,0.55)'; circ(ctx, p.x, p.y, p.size); break;
      case 'spark':
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 8); starPath(ctx, p.size, p.size * 0.4, 4); ctx.fillStyle = p.color; ctx.fill(); ctx.restore();
        break;
      case 'text': {
        const sc = 1 + Math.max(0, (p.life - p.max + 0.15)) * 4;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        ctx.font = `${p.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = p.size * 0.28; ctx.strokeStyle = '#2b1d14'; ctx.strokeText(p.text, 0, 0);
        ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0);
        ctx.restore();
        break;
      }
      case 'ring': {
        const r = p.size * (1 - a);
        ctx.strokeStyle = p.color; ctx.lineWidth = 3 + 6 * a;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, r), 0, Math.PI * 2); ctx.stroke();
        break;
      }
      default: break;
    }
  }
  ctx.globalAlpha = 1;
}

// ===================== 충돌 =====================
function rectSolid(x, y, w, h) {
  const x0 = Math.floor(x / T), x1 = Math.floor((x + w - 0.01) / T);
  const y0 = Math.floor(y / T), y1 = Math.floor((y + h - 0.01) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (L.solid(tx, ty)) return true;
  return false;
}
function forTiles(r, fn) {
  const x0 = Math.floor(r.x / T), x1 = Math.floor((r.x + r.w - 0.01) / T);
  const y0 = Math.floor(r.y / T), y1 = Math.floor((r.y + r.h - 0.01) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) fn(tx, ty);
}
const isLadderTop = (tx, ty) => L.get(tx, ty) === TILE.LADDER && L.get(tx, ty - 1) !== TILE.LADDER;
function moveX(e, dx) {
  e.x += dx;
  const y0 = Math.floor((e.y + 0.01) / T), y1 = Math.floor((e.y + e.h - 0.01) / T);
  if (dx > 0) {
    const tx = Math.floor((e.x + e.w - 0.0001) / T);
    for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { e.x = tx * T - e.w; return 1; }
  } else if (dx < 0) {
    const tx = Math.floor(e.x / T);
    for (let ty = y0; ty <= y1; ty++) if (L.solid(tx, ty)) { e.x = (tx + 1) * T; return -1; }
  }
  return 0;
}
function moveY(e, dy) {
  const prevBottom = e.y + e.h;
  e.y += dy;
  const x0 = Math.floor((e.x + 0.01) / T), x1 = Math.floor((e.x + e.w - 0.01) / T);
  if (dy > 0) {
    const ty = Math.floor((e.y + e.h - 0.0001) / T);
    for (let tx = x0; tx <= x1; tx++) {
      const d = TDEF[L.get(tx, ty)];
      const above = prevBottom <= ty * T + 0.5;
      if (d.solid || (d.oneway && !(e.dropT > 0) && above) ||
          (e.isPlayer && d.ladder && e.state !== 'ladder' && !(e.dropT > 0) && above && isLadderTop(tx, ty))) { e.y = ty * T - e.h; return 1; }
    }
  } else if (dy < 0) {
    const ty = Math.floor(e.y / T);
    for (let tx = x0; tx <= x1; tx++) if (L.solid(tx, ty)) { e.y = (ty + 1) * T; return -1; }
  }
  return 0;
}
function moveBody(e, dt, isPlayer) {
  e.hitWall = 0;
  const dx = e.vx * dt;
  if (dx) {
    const h = moveX(e, dx);
    if (h) {
      e.hitWall = h;
      if (isPlayer) {
        if (e.superT > 0 && bulldoze(e, h)) moveX(e, dx);
        else if (e.onGround && e.state === 'normal' && stepFree(e, h)) { e.vy = -420; e.onGround = false; sfx('hop'); }
        else if (e.state !== 'climb') e.vx = 0;
      } else e.vx = 0;
    }
  }
  const r = moveY(e, e.vy * dt);
  e.landV = 0;
  if (r === 1) { if (e.vy > 0) { e.landV = e.vy; e.vy = 0; } e.onGround = true; }
  else { e.onGround = false; if (r === -1 && e.vy < 0) e.vy = 0; }
}
function bulldoze(p, dir) {
  const tx = dir > 0 ? Math.floor((p.x + p.w + 1) / T) : Math.floor((p.x - 1) / T);
  const y0 = Math.floor((p.y + 1) / T), y1 = Math.floor((p.y + p.h - 1) / T);
  let clear = true;
  for (let ty = y0; ty <= y1; ty++) {
    const d = TDEF[L.get(tx, ty)];
    if (!d.solid) continue;
    if (d.hp && !d.onlyThrow) damageTile(tx, ty, 9, 'punch');
    if (L.solid(tx, ty)) clear = false;
  }
  if (clear) shake(2.5);
  return clear;
}
function stepFree(e, dir) {
  if (rectSolid(e.x, e.y - T - 2, e.w, T + 2)) return false;
  return !rectSolid(e.x + dir * 3, e.y - T - 2, e.w, e.h);
}
function wallBand(e, dir, y0, y1) {
  const tx = dir > 0 ? Math.floor((e.x + e.w + 1) / T) : Math.floor((e.x - 1) / T);
  for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) if (L.solid(tx, ty)) return true;
  return false;
}
const wallAt = (e, dir) => wallBand(e, dir, e.y + 4, e.y + e.h - 4);
function underFeet(e) {
  const ty = Math.floor((e.y + e.h + 1) / T), out = [];
  for (let tx = Math.floor((e.x + 1) / T); tx <= Math.floor((e.x + e.w - 1) / T); tx++) out.push(L.get(tx, ty));
  return out;
}
function hazardIn(r) {
  let h = null;
  forTiles(r, (tx, ty) => { const z = TDEF[L.get(tx, ty)].hazard; if (z === 'lava' || (z && !h)) h = z; });
  return h;
}
function ladderBody(p) {
  const tx = Math.floor(p.cx / T);
  for (let ty = Math.floor((p.y + 6) / T); ty <= Math.floor((p.y + p.h - 2) / T); ty++) if (L.get(tx, ty) === TILE.LADDER) return true;
  return false;
}
const ladderBelow = (p) => L.get(Math.floor(p.cx / T), Math.floor((p.y + p.h + 2) / T)) === TILE.LADDER;

// ===================== 블록 부수기 =====================
function quizAt(tx, ty) { return quizRocks.find((q) => !q.solved && tx >= q.tx && tx <= q.tx + 1 && ty >= q.ty && ty <= q.ty + 1); }
function damageTile(tx, ty, dmg, src) {
  const tile = L.get(tx, ty), d = TDEF[tile];
  if (!d.solid) return 'none';
  if (d.quiz) { if (src === 'punch' || src === 'pound') { const q = quizAt(tx, ty); if (q) openQuiz(q); } return 'quiz'; }
  if (d.num) { if (src === 'punch' || src === 'pound') { numHit(tx, ty); return 'num'; } return 'clink'; }
  if (!d.hp) return 'clink';
  if (d.onlyThrow && src !== 'throw' && src !== 'boom') return 'clink';
  if (tile === TILE.BOOM) { armBoom(tx, ty, src === 'boom' ? 0.14 : 0.55); return 'armed'; }
  const i = ty * L.w + tx;
  const left = L.hp[i] - dmg;
  if (left <= 0) { breakTile(tx, ty, src); return 'broke'; }
  L.hp[i] = left;
  debris(tx * T + T / 2, ty * T + T / 2, tileColors(tile), 3, 0.6);
  sfx('hit');
  return 'hit';
}
function breakTile(tx, ty, src) {
  const tile = L.get(tx, ty), d = TDEF[tile];
  L.set(tx, ty, TILE.AIR);
  const cx = tx * T + T / 2, cy = ty * T + T / 2;
  debris(cx, cy, tileColors(tile), d.kind === 'hard' ? 10 : 7, src === 'boom' ? 1.5 : 1);
  if (Math.random() < 0.5) dust(cx, cy, 1);
  sfx(d.kind === 'hard' ? 'breakHard' : d.kind === 'medium' ? 'breakMedium' : d.kind === 'crystal' ? 'breakCrystal' : d.kind === 'glass' ? 'breakGlass' : 'breakSoft');
  let nb = d.bananas || 0;
  if (!nb && d.drop && (hash2(tx * 7 + 3, ty * 13 + 5) % 1000) / 1000 < d.drop) nb = d.kind === 'hard' ? 2 : 1;
  for (let k = 0; k < nb; k++) spawnItem('banana', cx, cy, true);
  if (d.heart) spawnItem('heart', cx, cy, true);
  if (d.kind === 'crystal') sparkle(cx, cy, 8, theme.crystal[1]);
  breakCount++;
  Save.data.stats.blocks++;
  Mission.noise(cx, cy, 0.18);
  if (player && player.superT > 0) { player.combo++; G.comboPulse = 0.18; if (player.combo % 10 === 0) sfx('combo'); }
  if (src !== 'boom' && (d.kind === 'hard' || breakCount % 5 === 0)) popText(cx, cy - 6, pick(['쾅!', '퍽!', '콰직!', '와장창!']), '#ffe066', d.kind === 'hard' ? 22 : 17);
  if (tile === TILE.GLASS) {
    for (const [nx, ny] of [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]) if (L.get(nx, ny) === TILE.GLASS) breakTile(nx, ny, src);
    if (src === 'throw') popText(cx, cy - 10, '와장창!', '#bfefff', 22);
  }
  for (const it of items) {
    if (it.embedded && it.tx === tx && it.ty === ty) {
      it.embedded = false; sparkle(it.x, it.y, 14, '#fff2a0'); sfx('pop');
      if (it.type === 'medal' && !it.ghost) popText(it.x, it.y - 24, '금메달이다!', '#ffe066', 20);
    }
  }
}
function armBoom(tx, ty, fuse) {
  if (booms.some((b) => b.tx === tx && b.ty === ty)) return;
  booms.push({ tx, ty, t: fuse, max: fuse });
  sfx('fuse');
}
function updateBooms(dt) {
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i];
    b.t -= dt;
    if (b.t <= 0) { booms.splice(i, 1); explode(b.tx * T + T / 2, b.ty * T + T / 2); }
  }
}
function explode(x, y) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T), R = 2.6;
  if (L.get(tx, ty) === TILE.BOOM) L.set(tx, ty, TILE.AIR);
  for (let yy = ty - 3; yy <= ty + 3; yy++) {
    for (let xx = tx - 3; xx <= tx + 3; xx++) {
      if ((xx - tx) * (xx - tx) + (yy - ty) * (yy - ty) > R * R) continue;
      const t = L.get(xx, yy);
      if (t === TILE.BOOM) armBoom(xx, yy, 0.13);
      else if (TDEF[t].solid && TDEF[t].hp) damageTile(xx, yy, 4, 'boom');
    }
  }
  const rad = R * T + 12;
  for (const e of enemies) if (!e.dead && Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < rad) hurtEnemy(e, 3, Math.sign(e.x + e.w / 2 - x) || 1);
  if (boss && boss.state !== 'defeated' && Math.hypot(boss.x + boss.w / 2 - x, boss.y + boss.h / 2 - y) < rad + 40) bossHurt(1);
  Mission.noise(x, y, 9);
  const p = player;
  if (Math.hypot(p.cx - x, p.cy - y) < rad + 10 && p.state !== 'dead') {
    p.vx = (Math.sign(p.cx - x) || 1) * 300; p.vy = Math.min(p.vy, -380);
    if (p.state === 'climb' || p.state === 'ladder') p.state = 'normal';
  }
  addPart({ k: 'ring', x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: rad + 20, color: '#ffe066' });
  for (let i = 0; i < 6; i++) addPart({ k: 'dust', x: x + rand(-30, 30), y: y + rand(-30, 30), vx: rand(-60, 60), vy: rand(-80, -10), life: 0.8, max: 0.8, size: rand(10, 18) });
  sparkle(x, y, 10, '#ffb000');
  popText(x, y - 10, '펑!', '#ffb000', 28);
  Sound.sfx('boom'); shake(11); G.hitstop = Math.max(G.hitstop, 0.04); if (!REDUCED) G.flash = Math.max(G.flash, 0.25);
}

// ===================== 아이템 =====================
function spawnItem(type, x, y, pop, extra) {
  const it = { type, x, y, vx: 0, vy: 0, phys: !!pop, t: rand(0, 6), delay: pop ? 0.32 : 0, embedded: false, dead: false };
  if (pop) { it.vx = rand(-130, 130); it.vy = rand(-400, -220); }
  if (extra) Object.assign(it, extra);
  items.push(it);
  return it;
}
function updateItems(dt) {
  const p = player;
  const alive = p.state !== 'dead' && p.state !== 'door';
  const bigMag = hasMagnet();
  for (const it of items) {
    if (it.dead) continue;
    it.t += dt;
    if (it.caged) continue;
    if (it.embedded) {
      if (!L.solid(it.tx, it.ty)) it.embedded = false;
      else {
        if (it.type === 'medal' && !it.ghost && Math.random() < dt * 1.4 && Math.abs(it.x - p.cx) < 9 * T && Math.abs(it.y - p.cy) < 7 * T) {
          addPart({ k: 'spark', x: it.x + rand(-12, 12), y: it.y + rand(-12, 12), vx: 0, vy: -20, life: 0.6, max: 0.6, size: 3.5, color: '#fff2a0' });
        }
        continue;
      }
    }
    if (it.delay > 0) it.delay -= dt;
    const dx = p.cx - it.x, dy = p.y + p.h * 0.45 - it.y, dist = Math.hypot(dx, dy) || 1;
    let mag = 0;
    if (it.type === 'banana' || it.type === 'bunch') mag = p.superT > 0 ? 170 : bigMag ? 140 : 74;
    else if (it.type === 'heart') mag = bigMag ? 100 : 60;
    else if (it.type === 'great') mag = 56;
    if (alive && it.delay <= 0 && mag && dist < mag) {
      it.phys = false;
      const sp = 600 * dt;
      it.x += (dx / dist) * Math.min(dist, sp); it.y += (dy / dist) * Math.min(dist, sp);
    } else if (it.phys) itemPhysics(it, dt);
    if (it.type === 'medal') {
      it.wob = Math.max(0, (it.wob || 0) - dt); it.hitCd = (it.hitCd || 0) - dt; it.tipT = (it.tipT || 0) - dt;
      if (alive && it.hitCd <= 0 && overlap(p, medalBox(it))) {
        // 슈퍼 뭉치는 닿기만 해도 쨍그랑! 위에서 밟거나 아래에서 머리로 박아도 한 번 친 거예요
        if (p.superT > 0 || p.state === 'pound') hitMedal(it, 3);
        else if (p.vy > 100 && p.y + p.h < it.y + 8) { if (hitMedal(it, 1)) { p.vy = -440; p.onGround = false; } }
        else if (p.vy < -100 && p.y > it.y - 4) { if (hitMedal(it, 1)) p.vy = 80; }
      }
      if (!it.dead && alive && dist < 44 && it.tipT <= 0) medalTip(it);
      continue;
    }
    if (alive && it.delay <= 0 && it.type !== 'rock' && dist < (it.type === 'great' ? 40 : 27)) collect(it);
  }
  if (items.some((i) => i.dead)) items = items.filter((i) => !i.dead);
}
function itemPhysics(it, dt) {
  const r = it.type === 'rock' ? 12 : it.type === 'great' ? 26 : it.type === 'medal' ? 20 : it.type === 'kit' ? 12 : 10;
  it.vy = Math.min(it.vy + 1300 * dt, 700);
  const nx = it.x + it.vx * dt;
  if (L.solid(Math.floor((nx + Math.sign(it.vx) * r) / T), Math.floor(it.y / T))) it.vx *= -0.45;
  else it.x = nx;
  let ny = it.y + it.vy * dt;
  if (it.vy > 0) {
    const ty = Math.floor((ny + r) / T), tx = Math.floor(it.x / T);
    const d = TDEF[L.get(tx, ty)];
    if (d.solid || d.oneway) {
      ny = ty * T - r; it.vy = -it.vy * 0.35; it.vx *= 0.7;
      if (Math.abs(it.vy) < 60) { it.vy = 0; if (Math.abs(it.vx) < 15) it.vx = 0; }
    } else if (d.hazard === 'lava' && it.type !== 'medal' && it.type !== 'great' && it.type !== 'kit') { it.dead = true; return; }
  } else if (it.vy < 0 && L.solid(Math.floor(it.x / T), Math.floor((ny - r) / T))) { it.vy = 0; ny = it.y; }
  it.y = ny;
  if (L.solid(Math.floor(it.x / T), Math.floor(it.y / T))) it.y -= 4;
}
function addBananas(n) {
  G.stageBananas += n; Save.data.bananasTotal += n;
  const p = player;
  if (hasSuper() && p.superT <= 0 && !G.transform) {
    const was = p.meter;
    p.meter = Math.min(1, p.meter + n / METER_NEED);
    if (was < 1 && p.meter >= 1) {
      popText(p.cx, p.y - 30, '슈퍼 준비!', '#ffe066', 20); sfx('heart');
      if (!G.superTold) { G.superTold = true; say('{super} 누르면 슈퍼 뭉치로 변신!', true); }
    }
  }
}
function hudFly(wx, wy, n) {
  if (!G.fly) G.fly = [];
  const [sx, sy] = toScreen(wx, wy);
  for (let i = 0; i < n; i++) if (G.fly.length < 16) G.fly.push({ sx: sx + rand(-8, 8), sy: sy + rand(-8, 8), t: -i * 0.07, dur: 0.5 + rand(0, 0.15), rot: rand(-1, 1) });
}
function collect(it) {
  it.dead = true;
  if (it.type === 'banana') hudFly(it.x, it.y, 1);
  else if (it.type === 'bunch') hudFly(it.x, it.y, 3);
  switch (it.type) {
    case 'banana': addBananas(1); Sound.sfx('banana'); addPart({ k: 'spark', x: it.x, y: it.y, vx: 0, vy: -30, life: 0.3, max: 0.3, size: 4, color: '#fff3a0' }); break;
    case 'bunch': addBananas(5); Sound.sfx('bunch'); sparkle(it.x, it.y, 6); popText(it.x, it.y - 10, '+5', '#ffe066'); break;
    case 'heart':
      if (player.hearts < maxHearts()) { player.hearts++; Sound.sfx('heart'); popText(it.x, it.y - 10, '하트!', '#ff7b9c'); }
      else { addBananas(3); Sound.sfx('bunch'); popText(it.x, it.y - 10, '+3', '#ffe066'); }
      break;
    case 'medal': collectMedal(it); break;
    case 'kit': Mission.collectKit(it); break;
    case 'great': collectGreat(it); break;
    default: break;
  }
}
// ===================== 금메달 깨기 =====================
// 금메달은 유리 방울 속에 있어요. 펀치로 세 번 쾅쾅! (왕주먹은 두 번, 슈퍼 뭉치와 쿵 내려찍기는 한 번) 깨지면 바나나가 와르르!
function medalNeed(it) { return it.ghost ? 1 : 3; }
function medalTip(it) {
  it.tipT = 6;
  const left = medalNeed(it) - (it.hits || 0);
  bubbleAt(it.x, it.y - 40, fill(left >= 3 ? '{punch}로 쾅쾅쾅! 세 번 치면 유리 방울이 와장창!' : `{punch}로 ${left}번 더 쾅!`), 2.4);
  if (!G.medalTold) { G.medalTold = true; speak('금메달 유리 방울을 펀치로 세 번 쾅쾅 쳐 봐!'); }
}
function medalBox(it) { return { x: it.x - 20, y: it.y - 22, w: 40, h: 44 }; }
function hitMedal(it, power) {
  if (it.dead || it.embedded || it.type !== 'medal' || (it.hitCd || 0) > 0) return false;
  it.hitCd = 0.16; it.wob = 0.45;
  it.hits = (it.hits || 0) + power;
  const need = medalNeed(it);
  if (it.hits >= need) { burstMedal(it); return true; }
  const left = need - it.hits;
  Sound.sfx('hit'); Sound.sfx('breakGlass'); shake(3); G.hitstop = Math.max(G.hitstop, 0.04);
  sparkle(it.x, it.y, 12, '#e8f8ff'); ring(it.x, it.y, 38, '#bfefff', 0.3);
  debris(it.x, it.y, ['#d9f6ff', '#ffffff', '#9fd8f0'], 4, 0.6);
  popText(it.x, it.y - 34, left === 1 ? '한 번 더!' : `${left}번 더!`, '#ffe066', 19);
  for (let k = 0; k < 2; k++) spawnItem('banana', it.x, it.y, true);
  return true;
}
function burstMedal(it) {
  const x = it.x, y = it.y;
  Sound.sfx('breakGlass'); Sound.sfx('breakCrystal'); shake(it.ghost ? 4 : 9); G.hitstop = Math.max(G.hitstop, it.ghost ? 0.03 : 0.08);
  ring(x, y, it.ghost ? 60 : 120, '#ffe066', 0.55); ring(x, y, it.ghost ? 30 : 70, '#ffffff', 0.35);
  sparkle(x, y, it.ghost ? 12 : 30, '#fff2a0');
  debris(x, y, ['#d9f6ff', '#ffffff', '#ffd23f', '#9fd8f0'], it.ghost ? 6 : 14, 1.2);
  if (!it.ghost) {
    popText(x, y - 40, pick(['와장창!', '금메달 반짝!', '깨졌다!']), '#ffe066', 26);
    for (let k = 0; k < 14; k++) spawnItem('banana', x, y, true, { vx: rand(-220, 220), vy: rand(-520, -240) });
    spawnItem('bunch', x, y, true);
  }
  collect(it);
}

function collectMedal(it) {
  if (it.ghost) { addBananas(5); Sound.sfx('bunch'); popText(it.x, it.y - 12, '+5', '#ffe066'); return; }
  Save.data.medals[stage.key][it.id - 1] = true;
  Save.save();
  const n = medalCount(stage.key);
  const p = player;
  if (p.state === 'normal' || p.state === 'climb' || p.state === 'ladder') { p.state = 'celebrate'; p.stateT = 1.5; p.vx = 0; p.vy = Math.min(p.vy, 0); }
  p.invuln = Math.max(p.invuln, 2);
  if (p.hold) dropHeld(p);
  Sound.sfx('gem'); sparkle(it.x, it.y, 26, '#fff2a0'); ring(it.x, it.y, 90, '#ffe066', 0.6);
  if (!REDUCED) G.flash = Math.max(G.flash, 0.3);
  G.hintT = 0;
  const all = n >= stage.medals;
  pushBanner(`${nameI()} 금메달을 찾았다!`, all ? `${stage.name}의 금메달을 모두 찾았어요!` : `${n} / ${stage.medals}개`, '#ffe066');
  if (n === stage.need && !G.firstOpen) {
    G.firstOpen = true;
    if (missionOk()) {
      pushBanner('문이 열렸어요!', `${callName()}, 짝짝으로 문 위치를 알 수 있어요.`, '#ffe066');
      say(`금메달 ${stage.need}개를 다 모았어! ${callName()}, 이제 문으로 가자!`);
      G.compassT = 9;
    } else {
      pushBanner(`금메달 ${stage.need}개 모으기 성공!`, `이제 ${Mission.name()} 미션을 해내면 문이 열려요!`, '#ffe066');
      say(`금메달 ${stage.need}개를 다 모았어! 이제 ${Mission.name()} 미션을 해내자!`);
    }
  } else say(all ? `${callName()}, 금메달을 모두 찾았어! 최고야!` : `금메달을 찾았어! 지금 ${n}개야.`);
  Mission.onMedal(n);
  if (typeof checkStickers === 'function') checkStickers();
}
function collectGreat(it) {
  const p = player;
  p.state = 'celebrate'; p.stateT = 999; p.vx = 0; p.great = true; p.invuln = 99;
  Sound.stopMusic(); Sound.sfx('great');
  sparkle(it.x, it.y, 40, '#fff2a0'); ring(it.x, it.y, 160, '#ffe066', 0.9);
  if (!REDUCED) G.flash = 0.6;
  pushBanner('대왕 금메달을 되찾았다!', `${callName()}, 정말 대단해!`, '#ffe066');
  say(`대왕 금메달을 되찾았다! ${callName()}, 정말 대단해!`);
  G.greatT = 3.4;
  for (let i = 0; i < 40; i++) spawnItem('banana', rand(2 * T, (L.w - 2) * T), T * 1.5, true, { vy: rand(0, 120), vx: rand(-30, 30), delay: 0.2 });
}

// ===================== 주인공 =====================
function makePlayer(x, y) {
  return {
    x, y, w: 24, h: 38, vx: 0, vy: 0, facing: 1, onGround: false, coyote: 0, jumpBuf: 0, isPlayer: true,
    state: 'normal', stateT: 0, climbDir: 1, climbPh: 0, punchCd: 0, punchT: 0, punchDir: 'fwd', punchBuf: 0,
    hold: 0, hearts: maxHearts(), invuln: 0, superT: 0, meter: 0, clapCd: 0, clapT: 0, walkPh: 0,
    poundDepth: 0, poundHang: 0, dropT: 0, mantleT: 0, bounceT: 0, airJumps: 0, rot: 0, alpha: 1, safeX: x, safeY: y, landV: 0,
    combo: 0, special: false, chestT: 0, trail: [], trailT: 0, great: false, sneak: false, webImmune: 0, webShake: 0,
    get cx() { return this.x + this.w / 2; }, get cy() { return this.y + this.h / 2; },
  };
}

function updatePlayer(dt) {
  const p = player, S = Input.state;
  p.invuln = Math.max(0, p.invuln - dt);
  p.punchCd -= dt; p.punchT = Math.max(0, p.punchT - dt); p.clapCd -= dt; p.clapT = Math.max(0, p.clapT - dt);
  p.dropT -= dt; p.mantleT -= dt; p.punchBuf -= dt; p.bounceT -= dt; p.webImmune = Math.max(0, p.webImmune - dt);
  if (p.superT > 0) {
    p.superT -= dt;
    p.trailT -= dt;
    if (p.trailT <= 0) { p.trailT = 0.05; p.trail.push({ x: p.cx, y: p.y + p.h, f: p.facing, pose: playerPose(p), walk: p.walkPh }); if (p.trail.length > 6) p.trail.shift(); }
    if (Math.random() < dt * 22) addPart({ k: 'spark', x: p.cx + rand(-18, 18), y: p.y + rand(-14, p.h), vx: 0, vy: -40, life: 0.5, max: 0.5, size: 3, color: pick(['#ffe066', '#ffffff', '#ff9fd2']) });
    if (p.superT <= 0) endSuper();
  } else if (p.trail.length) p.trail.length = 0;

  switch (p.state) {
    case 'dead':
      p.stateT -= dt; p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL); p.y += p.vy * dt; p.rot += dt * 7 * p.facing;
      if (p.stateT < 0.5) G.fade = Math.max(G.fade, 1 - p.stateT / 0.5);
      if (p.stateT <= 0) respawn();
      return;
    case 'door':
      p.stateT -= dt; p.vx = 0;
      p.x = approach(p.x, door.x + door.w / 2 - p.w / 2, 70 * dt);
      p.alpha = clamp(p.stateT / 0.9, 0, 1);
      G.fade = clamp(1 - p.stateT / 0.9, 0, 1);
      if (p.stateT <= 0) stageClear();
      return;
    case 'celebrate':
      p.stateT -= dt; p.vx = approach(p.vx, 0, 2000 * dt);
      p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL); moveBody(p, dt, false);
      if (p.stateT <= 0) p.state = 'normal';
      return;
    case 'hurt':
      p.stateT -= dt; p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL); moveBody(p, dt, false); checkHazards(p);
      if (p.stateT <= 0 && p.state === 'hurt') p.state = 'normal';
      return;
    case 'chest':
      p.stateT -= dt; p.vx = 0; p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL); moveBody(p, dt, false);
      if (p.stateT <= 0) { p.state = 'normal'; superShockwave(); }
      return;
    case 'webbed': {
      // 거미줄에 칭칭! 버튼을 마구 누르면 더 빨리 빠져나와요
      const S2 = Input.state;
      p.stateT -= dt; p.vx = approach(p.vx, 0, 2000 * dt); p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL); moveBody(p, dt, false);
      p.webShake = Math.max(0, p.webShake - dt);
      if (S2.jump.pressed || S2.punch.pressed || S2.left.pressed || S2.right.pressed || S2.grab.pressed || S2.up.pressed) { p.stateT -= 0.22; p.webShake = 0.15; sfx('step'); }
      if (p.stateT <= 0) {
        p.state = 'normal'; p.webImmune = 1.3;
        popText(p.cx, p.y - 20, '탈출!', '#ffffff', 19); sparkle(p.cx, p.cy, 12, '#ffffff'); Sound.sfx('pop');
      }
      checkHazards(p);
      return;
    }
    default: break;
  }

  const ax = (S.right.down ? 1 : 0) - (S.left.down ? 1 : 0);
  const sup = p.superT > 0;
  if (S.jump.pressed) p.jumpBuf = 0.14; else p.jumpBuf -= dt;

  // 사다리 잡기
  if (p.state !== 'ladder' && p.state !== 'pound' && !p.hold) {
    if ((S.up.down && ladderBody(p)) || (S.down.down && ladderBelow(p) && (p.onGround || ladderBody(p)))) {
      p.state = 'ladder'; p.vx = 0; p.vy = 0; p.airJumps = 0;
      if (!ladderBody(p)) p.y += 4;
    }
  }

  if (p.state === 'ladder') {
    ladderUpdate(p, dt, ax);
  } else if (p.state === 'climb') {
    climbUpdate(p, ax);
  } else if (p.state === 'pound') {
    p.vx = 0;
    if (p.poundHang > 0) { p.poundHang -= dt; p.vy = 0; } else p.vy = 980;
  } else {
    if (ax) p.facing = ax;
    const ice = p.onGround && theme.slippery && underFeet(p).includes(TILE.MEDIUM);
    p.sneak = !sup && p.onGround && S.down.down && ax !== 0 && Mission.sneakOK();
    const spd = sup ? 290 : p.sneak ? SNEAK : WALK;
    if (ax) p.vx = approach(p.vx, ax * spd, (p.onGround ? (ice ? 700 : 2300) : 1500) * dt);
    else if (p.mantleT <= 0) p.vx = approach(p.vx, 0, (p.onGround ? (ice ? 240 : 2600) : 700) * dt);
    if (p.onGround) { p.coyote = 0.1; p.airJumps = 0; } else p.coyote -= dt;
    if (p.jumpBuf > 0 && p.coyote > 0) {
      const feet = underFeet(p);
      const thin = feet.every((t) => !TDEF[t].solid) && feet.some((t) => t === TILE.PLATFORM || t === TILE.LADDER);
      if (S.down.down && thin) { p.dropT = 0.3; p.y += 3; }
      else { p.vy = -(sup ? 730 : JUMP_V); Sound.sfx('jump'); dust(p.cx, p.y + p.h, 3); }
      p.jumpBuf = 0; p.coyote = 0; p.onGround = false;
    } else if (p.jumpBuf > 0 && !p.onGround && p.coyote <= 0 && (hasDouble() || sup) && p.airJumps < 1) {
      p.airJumps++; p.jumpBuf = 0; p.vy = -(sup ? 660 : 600); p.bounceT = 0;
      sfx('doubleJump'); ring(p.cx, p.y + p.h, 26, '#ffffff', 0.3); sparkle(p.cx, p.y + p.h, 6, '#bfefff');
    }
    let g = GRAV;
    if (p.vy < 0 && !S.jump.down && p.mantleT <= 0 && p.bounceT <= 0) g *= 2.2;
    else if (p.vy > 0) g *= 1.08;
    p.vy = Math.min(p.vy + g * dt, MAX_FALL);
    if (!p.onGround && ax && !p.hold && p.vy > -150 && wallAt(p, ax)) {
      p.state = 'climb'; p.climbDir = ax; p.vy = Math.max(p.vy * 0.3, -CLIMB_V); p.airJumps = 0;
    }
  }
  playerActions(p);
  if (p.state === 'chest' || G.transform || G.state !== 'play') return;
  const wasPound = p.state === 'pound';
  moveBody(p, dt, true);
  if (p.hitWall) {
    const tx = p.hitWall > 0 ? Math.floor((p.x + p.w + 1) / T) : Math.floor((p.x - 1) / T);
    for (let ty = Math.floor((p.y + 2) / T); ty <= Math.floor((p.y + p.h - 2) / T); ty++) {
      const q = quizAt(tx, ty);
      if (q && (S.left.down || S.right.down)) { openQuiz(q); return; }
    }
  }
  const onBounce = p.onGround && underFeet(p).includes(TILE.BOUNCE);
  if (onBounce && (p.state === 'normal' || p.state === 'pound')) {
    p.state = 'normal'; p.vy = -(sup ? 1250 : 1120); p.onGround = false; p.bounceT = 0.75; p.airJumps = 0;
    sfx('boing'); popText(p.cx, p.y + p.h, '보잉!', '#ffffff', 16);
    const bx = Math.floor(p.cx / T), by = Math.floor((p.y + p.h + 40) / T);
    bounceAnim.set(by * L.w + bx, 0.35);
  } else if (wasPound && p.onGround) poundImpact(p);
  if (p.landV > 560 && p.state === 'normal') { dust(p.cx, p.y + p.h, 4); sfx('stomp'); }
  if (p.landV > 320) Mission.noise(p.cx, p.y + p.h, p.landV > 560 ? 0.35 : 0.2);
  checkHazards(p);
  if (p.state === 'climb' || p.state === 'ladder') p.climbPh += Math.abs(p.vy) * dt * 0.11;
  if (p.onGround && p.state === 'normal') {
    p.walkPh += Math.abs(p.vx) * dt * (p.sneak ? 0.13 : 0.085);
    const feet = underFeet(p);
    if (feet.some((t) => TDEF[t].solid) && !hazardIn({ x: p.x - T, y: p.y, w: p.w + 2 * T, h: p.h + 4 })) { p.safeX = p.x; p.safeY = p.y; }
  }
}

function ladderUpdate(p, dt, ax) {
  const S = Input.state;
  if (p.jumpBuf > 0) { p.jumpBuf = 0; p.state = 'normal'; p.vy = -540; p.vx = ax * 160; Sound.sfx('jump'); return; }
  const tx = Math.floor(p.cx / T);
  if (!ax) p.x = approach(p.x, tx * T + T / 2 - p.w / 2, 260 * dt);
  p.vx = ax * 80;
  const up = S.up.down, down = S.down.down;
  p.vy = up ? -LADDER_V : down ? LADDER_V : 0;
  if (p.vy && Math.floor(p.climbPh * 2) !== Math.floor((p.climbPh + Math.abs(p.vy) * dt * 0.11) * 2)) sfx('ladder');
  if (ax) p.facing = ax;
  moveBody(p, dt, true);
  if (!ladderBody(p) && !(down && ladderBelow(p))) { p.state = 'normal'; if (up) p.vy = -260; }
  else if (p.onGround && down && !ladderBelow(p)) p.state = 'normal';
}

function climbUpdate(p, ax) {
  const S = Input.state, d = p.climbDir;
  p.facing = d;
  if (!wallAt(p, d)) { p.state = 'normal'; return; }
  if (p.jumpBuf > 0) {
    p.jumpBuf = 0; p.state = 'normal'; p.vy = -600; p.vx = -d * 240; p.facing = -d; p.mantleT = 0.16; Sound.sfx('jump');
    return;
  }
  if (ax === -d) { p.state = 'normal'; p.vx = -d * 110; return; }
  const up = ax === d || S.up.down;
  if (up) p.vy = -CLIMB_V * (p.superT > 0 ? 1.4 : 1);
  else if (S.down.down) p.vy = CLIMB_V;
  else p.vy = 42;
  if (p.onGround && !up) { p.state = 'normal'; return; }
  if (up && !wallBand(p, d, p.y + 2, p.y + 13)) {
    p.state = 'normal'; p.vy = -450; p.vx = d * 150; p.mantleT = 0.3; sfx('hop');
    return;
  }
  p.vx = d * 25;
}

function playerActions(p) {
  const S = Input.state;
  if (p.state === 'pound') return;
  if (S.punch.pressed && p.hold) { throwHeld(p); p.punchCd = 0.25; return; }
  if (S.punch.pressed && p.punchCd > 0) p.punchBuf = 0.12;
  if ((S.punch.pressed || S.punch.down || p.punchBuf > 0) && p.punchCd <= 0 && !p.hold) {
    p.punchBuf = 0;
    let dir = 'fwd';
    if (S.up.down) dir = 'up';
    else if (S.down.down) dir = p.onGround || p.state === 'climb' || p.state === 'ladder' ? 'down' : 'pound';
    if (dir === 'pound') { if (S.punch.pressed) startPound(p); }
    else doPunch(p, dir);
  }
  if (S.grab.pressed && hasGrab() && p.state !== 'ladder') doGrab(p);
  if (S.clap.pressed) doClap(p);
  if (S.super.pressed) startSuper();
}

function punchRect(p, dir) {
  const sup = p.superT > 0, big = hasBigFist() || sup;
  const reach = sup ? 46 : big ? 34 : 28;
  if (dir === 'fwd') {
    const h = sup ? p.h + 30 : big ? p.h + 14 : p.h - 4;
    const y = sup ? p.y - 18 : big ? p.y - 10 : p.y + 2;
    return { x: p.facing > 0 ? p.x + p.w : p.x - reach, y, w: reach, h };
  }
  const w = sup ? p.w + 56 : big ? p.w + 40 : p.w + 8;
  if (dir === 'up') return { x: p.cx - w / 2, y: p.y - reach, w, h: reach };
  return { x: p.cx - w / 2, y: p.y + p.h, w, h: sup ? 44 : big ? 28 : 22 };
}

function doPunch(p, dir) {
  const sup = p.superT > 0, big = hasBigFist();
  p.punchCd = sup ? 0.14 : 0.21; p.punchT = 0.16; p.punchDir = dir;
  const dmg = sup ? 9 : big ? 2 : 1;
  const r = punchRect(p, dir);
  let broke = false, hit = false, clink = false;
  forTiles(r, (tx, ty) => {
    const res = damageTile(tx, ty, dmg, 'punch');
    if (res === 'broke' || res === 'armed') broke = true; else if (res === 'hit' || res === 'num') hit = true; else if (res === 'clink') clink = true;
  });
  resolveNumHits();
  if (G.state !== 'play') return;
  let hitEnemy = false;
  for (const e of enemies) {
    if (!e.dead && overlap(r, e)) { hurtEnemy(e, sup ? 5 : big ? 2 : 1, dir === 'fwd' ? p.facing : (Math.sign(e.x - p.x) || 1)); hitEnemy = true; }
  }
  for (const pr of projectiles) {
    if (!pr.dead && pr.enemy && overlap(r, pr)) { pr.dead = true; sparkle(pr.x + pr.w / 2, pr.y + pr.h / 2, 8, '#ffffff'); popText(pr.x, pr.y, '팡!', '#ffffff'); hitEnemy = true; }
  }
  for (const it of items) {
    if (it.type === 'medal' && !it.dead && !it.embedded && overlap(r, medalBox(it)) && hitMedal(it, sup ? 3 : big ? 2 : 1)) hitEnemy = true;
  }
  if (boss && boss.state !== 'defeated' && overlap(r, bossBox())) { punchBoss(sup ? 2 : 1); hitEnemy = true; }
  if (Mission.punch(r, dmg, p, dir)) hitEnemy = true;
  if (broke || hitEnemy || hit) Mission.noise(p.cx, p.cy, 0.12);
  const fx = dir === 'fwd' ? (p.facing > 0 ? r.x + r.w : r.x) : p.cx;
  const fy = dir === 'up' ? r.y : dir === 'down' ? r.y + r.h : p.cy;
  if (broke || hitEnemy) {
    shake(sup ? 6 : 3); G.hitstop = Math.max(G.hitstop, sup ? 0.025 : 0.035);
    ring(fx, fy, sup ? 46 : 26, sup ? '#ffe066' : '#ffffff', 0.25);
    if (sup) popText(fx, fy - 6, pick(['쾅!!', '콰광!', '우르르!']), '#ffe066', 24);
  } else if (hit) { shake(1.5); ring(fx, fy, 18, '#ffffff', 0.2); }
  else if (clink) { sfx('clink'); popText(fx, fy, '팅!', '#d8e6f0', 15); }
  else sfx('whoosh');
}

function startPound(p) { p.state = 'pound'; p.poundDepth = 0; p.poundHang = 0.1; p.vx = 0; p.vy = 0; sfx('whoosh'); }
function poundImpact(p) {
  const sup = p.superT > 0;
  const ty = Math.floor((p.y + p.h + 2) / T), cx = Math.floor(p.cx / T);
  const span = sup ? 2 : 1;
  for (let tx = cx - span; tx <= cx + span; tx++) damageTile(tx, ty, sup ? 9 : 2, 'pound');
  resolveNumHits();
  if (G.state !== 'play') return;
  for (const e of enemies) {
    if (!e.dead && Math.abs(e.x + e.w / 2 - p.cx) < 64 && Math.abs(e.y + e.h - (p.y + p.h)) < 40) hurtEnemy(e, 2, Math.sign(e.x - p.x) || 1);
  }
  if (boss && boss.state !== 'defeated' && Math.abs(boss.x + boss.w / 2 - p.cx) < boss.w / 2 + 30 && Math.abs(boss.y + boss.h - (p.y + p.h)) < 40) punchBoss(1);
  for (const it of items) if (it.type === 'medal' && !it.dead && !it.embedded && Math.abs(it.x - p.cx) < 52 && Math.abs(it.y - (p.y + p.h)) < 50) hitMedal(it, 3);
  Mission.punch({ x: p.cx - 40, y: p.y + p.h - 36, w: 80, h: 44 }, 2, p, 'pound');
  Mission.noise(p.cx, p.y + p.h, 0.3);
  dust(p.cx - 14, p.y + p.h, 3); dust(p.cx + 14, p.y + p.h, 3);
  ring(p.cx, p.y + p.h, 60, '#ffffff', 0.35);
  sfx('pound'); shake(sup ? 8 : 6);
  const below = L.get(cx, ty);
  if (!TDEF[below].solid && p.poundDepth < (sup ? 6 : 3)) { p.poundDepth++; p.onGround = false; p.vy = 980; }
  else { p.state = 'normal'; p.vy = -170; p.poundDepth = 0; popText(p.cx, p.y + p.h - 4, '쿵!', '#ffe066', 22); }
}

function doGrab(p) {
  if (p.hold) { throwHeld(p); return; }
  const S = Input.state;
  for (const it of items) {
    if (it.type === 'rock' && !it.dead && Math.abs(it.x - (p.cx + p.facing * 18)) < 34 && Math.abs(it.y - (p.y + p.h - 12)) < 30) {
      it.dead = true; p.hold = ROCK; sfx('grab'); p.punchT = 0.12; p.punchDir = 'fwd';
      return;
    }
  }
  const fx = p.facing > 0 ? Math.floor((p.x + p.w + 4) / T) : Math.floor((p.x - 4) / T);
  const cands = [];
  if (S.down.down) cands.push([Math.floor(p.cx / T), Math.floor((p.y + p.h + 2) / T)]);
  cands.push([fx, Math.floor((p.y + p.h - 6) / T)], [fx, Math.floor((p.y + 6) / T)]);
  if (!S.down.down) cands.push([Math.floor(p.cx / T), Math.floor((p.y + p.h + 2) / T)]);
  for (const [tx, ty] of cands) {
    const t = L.get(tx, ty), d = TDEF[t];
    if (d.solid && d.hp && !d.onlyThrow) {
      L.set(tx, ty, TILE.AIR);
      booms = booms.filter((b) => !(b.tx === tx && b.ty === ty));
      for (const it of items) if (it.embedded && it.tx === tx && it.ty === ty) { it.embedded = false; sparkle(it.x, it.y, 12, '#fff2a0'); }
      p.hold = t; sfx('grab');
      debris(tx * T + T / 2, ty * T + T / 2, tileColors(t), 4, 0.6);
      return;
    }
  }
  popText(p.cx + p.facing * 20, p.y, '?', '#ffffff', 16);
}
function throwHeld(p) {
  const S = Input.state, up = S.up.down;
  projectiles.push({
    kind: 'chunk', tile: p.hold, x: p.cx - 12 + p.facing * 6, y: up ? p.y - 22 : p.y - 4, w: 24, h: 24,
    vx: up ? p.facing * 110 + p.vx * 0.3 : p.facing * 580, vy: up ? -760 : -70, g: 1300, t: 0, rot: 0, enemy: false,
  });
  p.hold = 0; p.punchT = 0.14; p.punchDir = up ? 'up' : 'fwd';
  sfx('throw');
}
function dropHeld(p) {
  projectiles.push({ kind: 'chunk', tile: p.hold, x: p.cx - 12, y: p.y - 22, w: 24, h: 24, vx: p.facing * 60, vy: -120, g: 1300, t: 0, rot: 0, enemy: false });
  p.hold = 0;
}

function doClap(p) {
  if (p.clapCd > 0) return;
  p.clapCd = 1.0; p.clapT = 0.3;
  Sound.sfx('clap');
  ring(p.cx, p.cy, 14 * T, 'rgba(255,240,180,0.9)', 0.9);
  ring(p.cx, p.cy, 9 * T, 'rgba(255,220,120,0.8)', 0.7);
  G.revealT = 6; G.compassT = 7; G.hintT = 0;
  if (!G.clapUsed) { G.clapUsed = true; if (stage.medals) say('금메달이 있는 쪽으로 화살표가 생겼어!'); }
}

// ----- 슈퍼 뭉치 -----
function startSuper() {
  const p = player;
  if (!hasSuper() || G.transform) return;
  if (p.superT > 0) {
    if (p.special) { p.special = false; p.state = 'chest'; p.stateT = 0.75; p.vx = 0; sfx('drum'); popText(p.cx, p.y - 30, '쿵쿵쿵!', '#ffe066', 24); }
    return;
  }
  if (p.meter < 1) {
    if (!G.meterHintT || G.time - G.meterHintT > 3) { G.meterHintT = G.time; popText(p.cx, p.y - 24, '바나나가 더 필요해!', '#ffe066', 15); }
    return;
  }
  p.meter = 0; p.vx = 0;
  if (p.state === 'climb' || p.state === 'ladder') p.state = 'normal';
  G.transform = { t: 0, dur: 1.15 };
  Sound.stopMusic(); Sound.sfx('transform');
  Save.data.stats.supers++;
  say('슈퍼 뭉치로 변신!');
}
function updateTransform(dt) {
  const tr = G.transform;
  tr.t += dt;
  const p = player;
  if (Math.random() < dt * 40) {
    const a = rand(0, Math.PI * 2), r = rand(60, 110);
    addPart({ k: 'spark', x: p.cx + Math.cos(a) * r, y: p.cy + Math.sin(a) * r, vx: -Math.cos(a) * 160, vy: -Math.sin(a) * 160, life: 0.5, max: 0.5, size: 4, color: pick(['#ffe066', '#ffffff', '#ff9fd2']) });
  }
  updateParts(dt);
  if (tr.t >= tr.dur) {
    G.transform = null;
    p.superT = superTime(); p.special = true; p.combo = 0; p.invuln = 0;
    Sound.sfx('super'); Sound.playMusic('super');
    sparkle(p.cx, p.cy, 34, '#ffe066'); ring(p.cx, p.cy, 140, '#ffe066', 0.6);
    shake(8); if (!REDUCED) G.flash = 0.55;
    pushBanner('슈퍼 뭉치 변신!', `${labels().super} 한 번 더: 쿵쿵 충격파!`, '#ffe066');
    if (typeof checkStickers === 'function') checkStickers();
  }
}
function superShockwave() {
  const p = player;
  const R = 4.6, tx0 = Math.floor(p.cx / T), ty0 = Math.floor(p.cy / T);
  for (let ty = ty0 - 5; ty <= ty0 + 5; ty++) {
    for (let tx = tx0 - 5; tx <= tx0 + 5; tx++) {
      if ((tx - tx0) * (tx - tx0) + (ty - ty0) * (ty - ty0) > R * R) continue;
      const d = TDEF[L.get(tx, ty)];
      if (d.solid && d.hp && !d.onlyThrow) { if (L.get(tx, ty) === TILE.BOOM) armBoom(tx, ty, 0.2); else breakTile(tx, ty, 'boom'); }
    }
  }
  for (const e of enemies) if (!e.dead && Math.abs(e.x - p.x) < view.w * 0.6 && Math.abs(e.y - p.y) < view.h * 0.6) killEnemy(e, Math.sign(e.x - p.x) || 1);
  if (boss && boss.state !== 'defeated') { boss.inv = 0; bossHurt(2); }
  Mission.shockwave(p.cx, p.cy);
  for (let i = 0; i < 10; i++) spawnItem('banana', p.cx, p.cy - 10, true);
  addPart({ k: 'ring', x: p.cx, y: p.cy, vx: 0, vy: 0, life: 0.6, max: 0.6, size: R * T * 1.4, color: '#ffe066' });
  addPart({ k: 'ring', x: p.cx, y: p.cy, vx: 0, vy: 0, life: 0.8, max: 0.8, size: R * T * 2, color: '#ffffff' });
  popText(p.cx, p.y - 30, '고릴라 충격파!', '#ffe066', 26);
  Sound.sfx('boom'); shake(16); G.hitstop = 0.08; if (!REDUCED) G.flash = 0.5;
  Save.data.stats.specials++;
}
function endSuper() {
  const p = player;
  p.superT = 0; p.special = false;
  Sound.sfx('superEnd');
  Sound.playMusic(stage.music);
  sparkle(p.cx, p.cy, 14, '#ffe066');
  const bonus = Math.floor(p.combo / 4);
  if (bonus > 0) { addBananas(bonus); popText(p.cx, p.y - 34, `콤보 ${p.combo}! 바나나 +${bonus}`, '#ffe066', 20); sfx('bunch'); }
  p.combo = 0;
}

function checkHazards(p) {
  if (p.state === 'dead' || p.state === 'door') return;
  const h = hazardIn({ x: p.x + 3, y: p.y + 6, w: p.w - 6, h: p.h - 6 });
  if (!h) return;
  if (h === 'lava') {
    if (p.superT > 0) { p.vy = -820; return; }
    const died = hurtPlayer(0, true);
    popText(p.cx, p.y - 10, '앗 뜨거!', '#ffb347', 20);
    if (!died) {
      let sx = p.safeX, sy = p.safeY;
      if (!rectSolid(sx, sy + p.h + 1, p.w, 4) || rectSolid(sx, sy, p.w, p.h)) { sx = checkpoint.x; sy = checkpoint.y; }
      p.x = sx; p.y = sy; p.vx = 0; p.vy = 0; p.state = 'normal';
      sparkle(p.cx, p.cy, 10, '#ffffff');
    }
  } else if (h === 'spike') {
    if (p.superT > 0) return;
    if (hurtPlayer(-p.facing)) return;
    p.vy = -520;
  }
}
function hurtPlayer(dir, lava) {
  const p = player;
  if (p.state === 'dead' || p.state === 'door' || p.superT > 0 || p.invuln > 0) return false;
  p.hearts -= 1; p.invuln = 1.7;
  Sound.sfx('hurt'); shake(5);
  if (p.hold) dropHeld(p);
  if (p.hearts <= 0) { die(); return true; }
  if (!lava) { p.state = 'hurt'; p.stateT = 0.35; p.vx = (dir || -p.facing) * 230; p.vy = -330; }
  Mission.onHurt();
  if (p.hearts === 1 && !G.lowTold) { G.lowTold = true; say('하트가 하나 남았어! 나무 상자를 부수면 하트가 나와.'); }
  return false;
}
function die() {
  const p = player;
  p.state = 'dead'; p.stateT = 1.5; p.vy = -520; p.vx = 0; p.rot = 0;
  Sound.sfx('die');
  say(`괜찮아 ${callName()}, 다시 해 보자!`);
}
function respawn() {
  const p = player;
  p.x = checkpoint.x; p.y = checkpoint.y; p.vx = 0; p.vy = 0; p.rot = 0;
  p.hearts = maxHearts(); p.invuln = 2.2; p.state = 'normal'; p.hold = 0;
  G.fade = 1; G.fadeDir = -1;
  Mission.respawn();
  updateCamera(0, true);
  pushBanner('다시 힘내자!', `${playerName()} 파이팅! 하트가 가득 찼어요`, '#ffffff');
}

// ===================== 적 =====================
const EDEF = {
  e: { type: 'mole', w: 26, h: 24, hp: 1, speed: 46, bananas: 2 },
  k: { type: 'crab', w: 30, h: 22, hp: 2, speed: 34, bananas: 4 },
  v: { type: 'bat', w: 26, h: 18, hp: 1, speed: 80, bananas: 2, fly: true },
  n: { type: 'snow', w: 26, h: 26, hp: 1, speed: 0, bananas: 3 },
  f: { type: 'jelly', w: 24, h: 22, hp: 1, speed: 95, bananas: 2 },
  a: { type: 'snail', w: 30, h: 22, hp: 1, speed: 26, bananas: 3 },
  r: { type: 'raptor', w: 26, h: 26, hp: 1, speed: 66, bananas: 3 },
  j: { type: 'gummy', w: 24, h: 30, hp: 1, speed: 42, bananas: 3 },
};
function spawnEnemy(ch, tx, ty) {
  const d = EDEF[ch];
  const e = Object.assign({}, d, {
    x: tx * T + (T - d.w) / 2, y: (ty + 1) * T - d.h, vx: 0, vy: 0, dir: Math.random() < 0.5 ? -1 : 1,
    t: rand(0, 5), flash: 0, stun: 0, dead: false, deadT: 0, onGround: false, cool: rand(1, 2.5), hopT: rand(0.5, 1.5),
    throwT: 0, squash: 1, rot: 0, moving: false, dropT: 0, hue: Math.floor(Math.random() * 3),
  });
  if (d.fly) { e.y = ty * T + (T - d.h) / 2; e.homeX = e.x; e.homeY = e.y; }
  enemies.push(e);
}
function updateEnemies(dt) {
  const p = player;
  for (const e of enemies) {
    if (e.dead) {
      if (e.deadT > 0) { e.deadT -= dt; e.vy += GRAV * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 9; }
      continue;
    }
    if (Math.abs(e.x - p.x) > view.w + 260 || Math.abs(e.y - p.y) > view.h + 260) continue;
    e.t += dt; e.flash -= dt; e.stun -= dt; e.throwT -= dt;
    if (e.type === 'bat') batAI(e, dt);
    else if (e.type === 'snow') snowAI(e, dt);
    else if (e.type === 'jelly') jellyAI(e, dt);
    else walker(e, dt);
    if (hazardIn(e) === 'lava') { killEnemy(e, 0, true); continue; }
    if (rectSolid(e.x + 2, e.y + 2, e.w - 4, e.h - 4) && e.type !== 'bat') e.y -= 2;
    if (p.state !== 'dead' && p.state !== 'door' && !G.transform) {
      const box = { x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 3 };
      if (overlap(p, box)) contactEnemy(p, e);
    }
  }
  if (enemies.some((e) => e.dead && e.deadT <= 0)) enemies = enemies.filter((e) => !e.dead || e.deadT > 0);
}
function walker(e, dt) {
  if (e.stun > 0) e.vx = approach(e.vx, 0, 900 * dt);
  else {
    e.vx = e.dir * e.speed;
    if (e.onGround) {
      const fx = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
      const ftx = Math.floor(fx / T);
      const below = TDEF[L.get(ftx, Math.floor((e.y + e.h + 4) / T))];
      if (L.solid(ftx, Math.floor((e.y + e.h - 4) / T)) || !(below.solid || below.oneway)) e.dir *= -1;
    }
  }
  e.vy = Math.min(e.vy + GRAV * dt, MAX_FALL);
  moveBody(e, dt, false);
  if (e.hitWall && e.stun <= 0) e.dir = -e.hitWall;
  e.moving = Math.abs(e.vx) > 5;
}
function batAI(e, dt) {
  const p = player;
  const dx = p.cx - (e.x + e.w / 2), dy = p.cy - (e.y + e.h / 2), d = Math.hypot(dx, dy) || 1;
  if (e.stun > 0) { e.vx *= 0.9; e.vy *= 0.9; }
  else if (d < 7 * T && p.state !== 'dead') {
    e.vx = approach(e.vx, (dx / d) * e.speed, 320 * dt);
    e.vy = approach(e.vy, (dy / d) * e.speed + Math.sin(e.t * 5) * 50, 320 * dt);
  } else {
    const tx = e.homeX + Math.sin(e.t * 1.3) * 40, ty = e.homeY + Math.sin(e.t * 2.1) * 14;
    e.vx = (tx - e.x) * 1.6; e.vy = (ty - e.y) * 1.6;
  }
  e.dir = e.vx >= 0 ? 1 : -1;
  moveBody(e, dt, false);
}
function snowAI(e, dt) {
  const p = player;
  const dx = p.cx - (e.x + e.w / 2), dy = p.cy - (e.y + e.h / 2);
  e.dir = dx >= 0 ? 1 : -1;
  e.cool -= dt;
  if (e.cool <= 0 && Math.abs(dx) < 9 * T && Math.abs(dy) < 6 * T && p.state !== 'dead' && e.stun <= 0) {
    e.cool = rand(2.6, 3.6); e.throwT = 0.35;
    const tf = clamp(Math.abs(dx) / 250, 0.6, 1.3), g = 1100;
    const vx = dx / tf, vy = (dy - 0.5 * g * tf * tf) / tf;
    projectiles.push({ kind: 'snow', x: e.x + e.w / 2 - 7, y: e.y - 8, w: 14, h: 14, vx, vy: Math.max(vy, -720), g, t: 0, rot: 0, enemy: true });
    sfx('throw');
  }
  e.vy = Math.min(e.vy + GRAV * dt, MAX_FALL); e.vx = approach(e.vx, 0, 900 * dt);
  moveBody(e, dt, false);
}
function jellyAI(e, dt) {
  const p = player;
  if (e.onGround) {
    e.vx = 0; e.hopT -= dt; e.squash = approach(e.squash, 1, dt * 3);
    if (e.hopT <= 0 && e.stun <= 0) {
      const dx = p.cx - (e.x + e.w / 2);
      if (Math.abs(dx) < 8 * T) e.dir = Math.sign(dx) || e.dir;
      const ahead = Math.floor((e.x + e.w / 2 + e.dir * 3 * T) / T);
      const landing = L.get(ahead, Math.floor((e.y + e.h + 4) / T));
      if (TDEF[landing].hazard === 'lava' || TDEF[L.get(ahead - e.dir, Math.floor((e.y + e.h + 4) / T))].hazard === 'lava') e.dir *= -1;
      e.vy = -430; e.vx = e.dir * e.speed; e.hopT = rand(1.1, 1.9); e.squash = 0.72;
    }
  } else e.squash = approach(e.squash, 1.12, dt * 4);
  e.vy = Math.min(e.vy + GRAV * dt, MAX_FALL);
  moveBody(e, dt, false);
  if (e.hitWall) e.dir = -e.hitWall;
}
function contactEnemy(p, e) {
  if (p.superT > 0) { killEnemy(e, Math.sign(e.x - p.x) || 1); popText(e.x + e.w / 2, e.y - 8, '뿅!', '#ffe066', 18); return; }
  const stomp = p.vy > 40 && p.y + p.h - e.y < 15 && p.state !== 'climb' && p.state !== 'ladder';
  if (stomp) {
    hurtEnemy(e, p.state === 'pound' ? 2 : 1, 0);
    p.vy = Input.state.jump.down ? -580 : -430;
    if (p.state === 'pound') p.state = 'normal';
    sfx('stomp'); popText(e.x + e.w / 2, e.y - 4, '꾹!', '#ffffff', 16);
    return;
  }
  if (e.stun > 0.3) return;
  hurtPlayer(Math.sign(p.cx - (e.x + e.w / 2)) || -p.facing);
}
function hurtEnemy(e, dmg, dir) {
  if (e.dead) return;
  e.hp -= dmg; e.flash = 0.15; e.stun = 0.55;
  if (dir) { e.vx = dir * 220; if (e.type !== 'bat') e.vy = -240; }
  if (e.hp <= 0) killEnemy(e, dir || 1);
  else { sfx('hit'); popText(e.x + e.w / 2, e.y - 6, '한 번 더!', '#ffffff', 14); }
}
function killEnemy(e, dir, noDrop) {
  if (e.dead) return;
  e.dead = true; e.deadT = 1.2; e.vy = -380; e.vx = (dir || 1) * 140;
  sfx('pop');
  sparkle(e.x + e.w / 2, e.y + e.h / 2, 8, '#ffffff');
  if (!noDrop) {
    for (let i = 0; i < e.bananas; i++) spawnItem('banana', e.x + e.w / 2, e.y + e.h / 2, true);
    if (player.hearts < maxHearts() && Math.random() < 0.22) spawnItem('heart', e.x + e.w / 2, e.y, true);
    popText(e.x + e.w / 2, e.y - 6, '퍽!', '#ffffff', 18);
  }
  Save.data.stats.enemies++;
}

// ===================== 던진 것들 =====================
function updateProjectiles(dt) {
  const p = player;
  for (const pr of projectiles) {
    if (pr.dead) continue;
    pr.t += dt;
    pr.vy = Math.min(pr.vy + pr.g * dt, 900);
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    pr.rot += pr.vx * 0.012 * dt;
    if (pr.kind === 'chunk') {
      const hits = [];
      forTiles(pr, (tx, ty) => { if (L.solid(tx, ty)) hits.push([tx, ty]); });
      if (hits.length) { for (const [tx, ty] of hits) damageTile(tx, ty, 3, 'throw'); shatter(pr); continue; }
      for (const e of enemies) if (!e.dead && overlap(pr, e)) { hurtEnemy(e, 2, Math.sign(pr.vx) || 1); shatter(pr); break; }
      if (!pr.dead) for (const it of items) if (it.type === 'medal' && !it.dead && !it.embedded && overlap(pr, medalBox(it))) { hitMedal(it, 2); shatter(pr); break; }
      if (!pr.dead && boss && boss.state !== 'defeated' && overlap(pr, bossBox())) { bossHurt(1); shatter(pr); }
      if (!pr.dead && Mission.punch(pr, 2, player, 'throw')) shatter(pr);
      if (!pr.dead && (pr.t > 3 || hazardIn(pr) === 'lava')) shatter(pr);
    } else {
      if (rectSolid(pr.x, pr.y, pr.w, pr.h) || (pr.kind === 'rock' && pr.vy > 0 && onewayUnder(pr, dt))) {
        if (pr.kind === 'rock') landRock(pr);
        else if (pr.kind === 'wave') { dust(pr.x + pr.w / 2, pr.y + pr.h, 3); }
        else { sparkle(pr.x + 7, pr.y + 7, 6, '#ffffff'); sfx('hit'); }
        pr.dead = true; continue;
      }
      if (p.state !== 'dead' && p.state !== 'door' && overlap(pr, { x: p.x + 3, y: p.y + 3, w: p.w - 6, h: p.h - 4 })) {
        if (p.invuln <= 0 && p.superT <= 0) hurtPlayer(Math.sign(pr.vx) || 1);
        sparkle(pr.x + pr.w / 2, pr.y + pr.h / 2, 6, '#ffffff');
        pr.dead = true; continue;
      }
      if (pr.t > 4) pr.dead = true;
    }
  }
  if (projectiles.some((q) => q.dead)) projectiles = projectiles.filter((q) => !q.dead);
}
function onewayUnder(pr, dt) {
  const ty = Math.floor((pr.y + pr.h) / T), prevBottom = pr.y + pr.h - pr.vy * dt;
  if (prevBottom > ty * T + 0.5) return false;
  for (let tx = Math.floor((pr.x + 2) / T); tx <= Math.floor((pr.x + pr.w - 2) / T); tx++) if (TDEF[L.get(tx, ty)].oneway) { pr.y = ty * T - pr.h; return true; }
  return false;
}
function shatter(pr) {
  pr.dead = true;
  const x = pr.x + pr.w / 2, y = pr.y + pr.h / 2;
  debris(x, y, tileColors(pr.tile), 9, 1);
  sfx(pr.tile === TILE.CRYSTAL ? 'breakCrystal' : pr.tile === ROCK ? 'breakHard' : 'breakSoft');
  shake(3);
  const d = TDEF[pr.tile] || {};
  if (pr.tile === TILE.BOOM) { explode(x, y); return; }
  for (let i = 0; i < (d.bananas || 0); i++) spawnItem('banana', x, y - 4, true);
  if (d.heart) spawnItem('heart', x, y - 4, true);
  popText(x, y - 8, '와장창!', '#ffe066', 16);
}
function landRock(pr) {
  const rocks = items.filter((i) => i.type === 'rock' && !i.dead);
  if (rocks.length >= 4) { rocks[0].dead = true; debris(rocks[0].x, rocks[0].y, tileColors(ROCK), 5, 0.6); }
  const x = pr.x + pr.w / 2; let y = pr.y + pr.h / 2;
  if (rectSolid(x - 1, y - 1, 2, 2)) y -= T * 0.6;
  spawnItem('rock', x, y, false, { phys: true, vx: 0, vy: 0 });
  shake(3); sfx('hit'); dust(x, y + 8, 3);
  if (!G.rockTold && hasGrab()) { G.rockTold = true; bubbleAt(x, y - 30, fill('바위를 {grab} 눌러 들고 던져 봐!'), 4); speak('바위를 {grab} 눌러 들고 던져 봐!'); }
}

// ===================== 보스: 티라노 대왕 =====================
// 강하고 튼튼해요 (하트 15칸). 벽에 쿵 부딪혀 어지러울 때, 쿵쿵 점프하고 헉헉댈 때만 펀치가 들어가요.
// 던진 바위나 블록은 언제든 1칸! 화가 날수록 꼬리 휘두르기와 랩터 부르기가 더해져요.
const TREX_SEQ = [
  ['charge', 'stomp', 'charge', 'roar'],
  ['charge', 'stomp', 'roar', 'charge', 'tail'],
  ['charge', 'stomp2', 'roar', 'charge', 'tail', 'summon'],
];
function spawnBoss(tx, ty) {
  boss = { x: tx * T - 48, y: ty * T - 60, w: 96, h: 86, vx: 0, vy: 0, facing: -1, hp: 15, maxHp: 15, state: 'intro', t: 0,
    onGround: false, flash: 0, inv: 0, cycle: 0, rocks: 0, landed: false, angry: false, hitWall: 0, dropT: 99,
    exploded: 0, openHits: 0, dropped: false, stomps: 0, tail: 0, walk: 0, tailCd: 2, summoned: false };
}
function bossBox() { const b = boss; return { x: b.x + 10, y: b.y + 6, w: b.w - 20, h: b.h - 6 }; }
function setBoss(s) { boss.state = s; boss.t = 0; boss.rocks = 0; if (s === 'stunned' || s === 'tired') boss.openHits = 0; }
const bossOpen = () => boss && (boss.state === 'stunned' || boss.state === 'tired');
const bossPhase = () => (boss.hp > 10 ? 0 : boss.hp > 5 ? 1 : 2);

function updateBoss(dt) {
  const b = boss, p = player;
  b.t += dt; b.flash -= dt; b.inv -= dt; b.tailCd -= dt; b.dropT = 99;
  const ph = bossPhase();
  const bcx = b.x + b.w / 2;
  const face = () => { b.facing = p.cx < bcx ? -1 : 1; };
  const fall = () => { b.vy = Math.min(b.vy + GRAV * dt, MAX_FALL); moveBody(b, dt, false); };
  const near = Math.abs(p.cx - bcx) < b.w / 2 + 80 && Math.abs(p.y + p.h - (b.y + b.h)) < 60;
  switch (b.state) {
    case 'intro':
      fall();
      if (b.onGround && !b.landed) {
        b.landed = true; b.t = 0; shake(15); Sound.sfx('crash'); Sound.sfx('bossRoar');
        for (let i = 0; i < 8; i++) dust(bcx + rand(-50, 50), b.y + b.h, 1);
        pushBanner('티라노 대왕이 나타났다!', '벽에 쿵 부딪혀 어지러울 때 펀치!', '#ff9fd2');
        say(`${callName()}, 티라노 대왕이 나타났다! 대왕이 벽에 쿵 부딪혀서 어지러울 때 펀치해!`);
      }
      if (b.landed && b.t > 3) setBoss('idle');
      break;
    case 'idle':
      face(); if (b.onGround) b.vx = approach(b.vx, 0, 900 * dt); fall();
      if (b.t > [1.0, 0.8, 0.6][ph]) {
        if (ph >= 1 && near && b.tailCd <= 0) { setBoss('tailPrep'); break; }
        const next = TREX_SEQ[ph][b.cycle++ % TREX_SEQ[ph].length];
        if (next === 'charge') setBoss('prep');
        else if (next === 'stomp' || next === 'stomp2') { setBoss('squat'); b.stomps = next === 'stomp2' ? 2 : 1; }
        else if (next === 'tail') { if (b.tailCd <= 0) setBoss('tailPrep'); else setBoss('prep'); }
        else setBoss(next);
      }
      break;
    case 'prep':
      b.vx = 0; fall();
      if (b.t < dt * 1.5) { Sound.sfx('drill'); popText(bcx, b.y - 30, '!', '#ff4d6d', 34); }
      if (Math.random() < dt * 12) dust(bcx - b.facing * 24, b.y + b.h, 1);
      if (b.t > [1.0, 0.85, 0.7][ph]) setBoss('charge');
      break;
    case 'charge':
      b.vx = b.facing * [380, 440, 500][ph]; b.walk += dt * 16; fall();
      if (Math.random() < dt * 30) dust(bcx - b.facing * 36, b.y + b.h, 1);
      if ((b.t % 0.28) < dt) { sfx('stomp'); shake(2.5); }
      if (b.hitWall) {
        const tx = b.hitWall > 0 ? Math.floor((b.x + b.w + 2) / T) : Math.floor((b.x - 2) / T);
        for (let ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - 1) / T); ty++) damageTile(tx, ty, 9, 'boss');
        setBoss('stunned'); b.vx = -b.facing * 160; b.vy = -280;
        shake(16); Sound.sfx('crash'); popText(bcx, b.y - 20, '쿵!', '#ffe066', 32);
        if (!G.stunTold) { G.stunTold = true; bubbleAt(bcx, b.y - 50, '지금이야! 펀치!', 2.5); say('지금이야! 펀치!'); }
      }
      if (b.t > 4) setBoss('idle');
      break;
    case 'stunned':
      b.vx = approach(b.vx, 0, 600 * dt); fall();
      if (b.t > [3.2, 2.8, 2.4][ph]) setBoss('idle');
      break;
    case 'squat':
      face(); b.vx = 0; fall();
      if (b.t > 0.42) {
        setBoss('jump'); b.vy = -720; b.onGround = false;
        b.vx = clamp((p.cx - bcx) * 1.1, -260, 260); Sound.sfx('jump');
      }
      break;
    case 'jump':
      fall();
      if (b.onGround && b.t > 0.15) {
        b.vx = 0; shake(16); Sound.sfx('crash');
        const fy = b.y + b.h;
        for (let i = 0; i < 6; i++) dust(bcx + rand(-50, 50), fy, 1);
        for (const d of [-1, 1]) projectiles.push({ kind: 'wave', dir: d, x: bcx + d * 44 - 13, y: fy - 22, w: 26, h: 22, vx: d * 330, vy: 0, g: 0, t: 0, rot: 0, enemy: true });
        popText(bcx, b.y - 20, '쿵쿵!', '#ffe066', 30);
        if (!G.waveTold) { G.waveTold = true; bubbleAt(p.cx, p.y - 30, fill('충격파는 {jump}로 폴짝 뛰어 넘어요!'), 3); speak('충격파는 {jump}로 폴짝 뛰어 넘어요!'); }
        b.stomps--;
        setBoss(b.stomps > 0 ? 'squat' : 'tired');
      }
      break;
    case 'tired':
      b.vx = approach(b.vx, 0, 900 * dt); fall();
      if (b.t > 1.8) setBoss('idle');
      break;
    case 'roar': {
      face(); b.vx = 0; fall();
      if (b.t < dt * 1.5) { Sound.sfx('bossRoar'); shake(9); popText(bcx, b.y - 34, '크아앙!', '#ff9fd2', 28); }
      const n = [4, 5, 6][ph];
      if (b.rocks < n && b.t > 0.45 + b.rocks * 0.24) { trexRock(b.rocks === 0); b.rocks++; }
      if (b.t > 0.45 + n * 0.24 + 0.9) setBoss('idle');
      break;
    }
    case 'tailPrep':
      b.vx = 0; fall();
      b.facing = p.cx < bcx ? 1 : -1;
      if (b.t < dt * 1.5) popText(bcx - b.facing * 40, b.y - 10, '!', '#ff4d6d', 30);
      b.tail = -0.45 * Math.min(1, b.t / 0.5);
      if (b.t > 0.6) setBoss('tail');
      break;
    case 'tail': {
      b.vx = 0; fall();
      const k = Math.min(1, b.t / 0.36);
      b.tail = -0.45 + 1.25 * Math.sin(k * Math.PI);
      if (b.t < dt * 1.5) Sound.sfx('whoosh');
      const hb = { x: b.facing > 0 ? b.x - 96 : b.x + b.w - 10, y: b.y + b.h - 46, w: 106, h: 46 };
      if (b.t > 0.06 && b.t < 0.4 && p.state !== 'dead' && overlap(p, hb)) hurtPlayer(-b.facing);
      if (b.t > 0.75) { b.tail = 0; b.tailCd = 3.5; setBoss('idle'); }
      break;
    }
    case 'summon':
      face(); b.vx = 0; fall();
      if (b.t < dt * 1.5) { Sound.sfx('bossRoar'); popText(bcx, b.y - 34, '랩터들아, 나와라!', '#ff9fd2', 22); }
      if (b.t > 0.6 && !b.summoned) {
        b.summoned = true;
        const alive = enemies.filter((e) => !e.dead && e.type === 'raptor').length;
        for (let i = alive; i < 2; i++) { const tx = i ? L.w - 4 : 3; spawnEnemy('r', tx, Math.floor(floorY / T) - 1); sparkle(tx * T + T / 2, floorY - 20, 10, '#ffffff'); }
      }
      if (b.t > 1.4) { b.summoned = false; setBoss('idle'); }
      break;
    case 'defeated':
      b.vx = 0; b.tail = 0; fall();
      if (b.t - b.exploded > 0.22 && b.t < 2.2) {
        b.exploded = b.t;
        const x = b.x + rand(0, b.w), y = b.y + rand(0, b.h);
        addPart({ k: 'ring', x, y, vx: 0, vy: 0, life: 0.4, max: 0.4, size: 50, color: '#ffe066' });
        sparkle(x, y, 8, '#ffb000'); Sound.sfx('boom'); shake(6);
      }
      if (b.t > 2.4 && !b.dropped) {
        b.dropped = true;
        spawnItem('great', clamp(bcx + b.facing * -70, 3 * T, (L.w - 3) * T), b.y - 30, true, { vx: 0, vy: -420, delay: 0.6 });
        bubbleAt(bcx, b.y - 50, '미안해! 대왕 금메달 돌려줄게!', 3.5);
        say('으앙, 미안해! 대왕 금메달 돌려줄게!');
        pushBanner('대왕 금메달이다!', `${callName()}, 어서 대왕 금메달을 잡아!`, '#ffe066');
      }
      break;
    default: break;
  }
  if (b.state !== 'defeated' && p.state !== 'dead' && p.state !== 'door') {
    const box = bossBox();
    if (overlap(p, box)) {
      const stomp = p.vy > 40 && p.y + p.h - box.y < 20;
      if (stomp) {
        if (bossOpen() || p.superT > 0) bossHurt(1); else { sfx('clink'); popText(p.cx, p.y + p.h, '팅!', '#d8e6f0', 16); }
        p.vy = -580; if (p.state === 'pound') p.state = 'normal';
      } else if (bossOpen() || p.superT > 0) {
        p.vx = (Math.sign(p.cx - bcx) || 1) * 160;
        if (p.superT > 0 && b.inv <= 0) bossHurt(1);
      } else hurtPlayer(Math.sign(p.cx - bcx) || -1);
    }
  }
}
// 크아앙! 천장에서 바위가 떨어져요. 바닥에 빨간 표시가 먼저 나와요. 떨어진 바위는 들어서 던질 수 있어요!
function trexRock(aim) {
  const p = player;
  const x = clamp(aim ? p.cx + rand(-24, 24) : rand(3 * T, (L.w - 3) * T), 2 * T, (L.w - 2) * T);
  const y = 2 * T;
  let fy = floorY;
  for (let ty = Math.floor(y / T) + 1; ty < L.h; ty++) { const d = TDEF[L.get(Math.floor(x / T), ty)]; if (d.solid || d.oneway) { fy = ty * T; break; } }
  addMark(x, fy, 1.15);
  projectiles.push({ kind: 'rock', x: x - 12, y: y - 12, w: 24, h: 24, vx: 0, vy: 40, g: 900, t: 0, rot: 0, enemy: true });
}
function punchBoss(dmg) {
  if (!boss || boss.state === 'defeated') return;
  if (bossOpen() || player.superT > 0) bossHurt(dmg);
  else {
    sfx('clink'); popText(boss.x + boss.w / 2, boss.y - 10, '팅!', '#d8e6f0', 18);
    if (!G.bossTip || G.time - G.bossTip > 8) { G.bossTip = G.time; bubbleAt(boss.x + boss.w / 2, boss.y - 46, '너무 튼튼해! 벽에 부딪힐 때를 노려! 바위를 던져도 돼!', 3.2); }
  }
}
function bossHurt(n) {
  const b = boss;
  if (!b || b.inv > 0 || b.state === 'defeated' || b.state === 'intro') return;
  const before = bossPhase();
  b.hp -= n; b.inv = 0.3; b.flash = 0.2;
  Sound.setTempo(1 + 0.5 * (1 - Math.max(0, b.hp) / b.maxHp)); // 대왕이 약해질수록 음악이 빨라져요
  Sound.sfx('bossHit'); shake(8); G.hitstop = Math.max(G.hitstop, 0.06);
  popText(b.x + b.w / 2, b.y - 16, '쾅!', '#ffe066', 30);
  for (let i = 0; i < 3; i++) spawnItem('banana', b.x + b.w / 2, b.y + 10, true);
  if (bossOpen() && b.hp > 0) {
    b.openHits = (b.openHits || 0) + 1;
    if (b.openHits >= 3) {
      setBoss('idle'); b.inv = 0.8;
      b.vx = (Math.sign(b.x + b.w / 2 - player.cx) || 1) * 240; b.vy = -400;
      popText(b.x + b.w / 2, b.y - 40, '으악!', '#ffffff', 22);
    }
  }
  if (b.hp <= 0) {
    b.hp = 0; setBoss('defeated'); b.exploded = 0;
    projectiles = projectiles.filter((q) => !q.enemy);
    for (const e of enemies) if (!e.dead) killEnemy(e, 1, true);
    Sound.stopMusic(); Sound.sfx('win');
    pushBanner('해냈다!', `${playerName()} 최고! 티라노 대왕을 물리쳤어요!`, '#ffe066');
    player.invuln = 30;
  } else if (bossPhase() > before) {
    b.angry = true;
    const ph = bossPhase();
    pushBanner(ph === 1 ? '티라노 대왕이 화났다!' : '티라노 대왕이 엄청 화났다!', ph === 1 ? '꼬리 휘두르기를 조심! 가까이 붙지 마요' : '랩터 친구들까지 불러요. 힘내!', '#ff9fd2');
    say(ph === 1 ? '티라노 대왕이 화났어! 꼬리를 조심해!' : `조금만 더! ${callName()}, 힘내!`);
    for (let i = 0; i < 2; i++) spawnItem('heart', b.x + b.w / 2, b.y, true);
  }
}

// 바닥 경고 표시 (떨어지는 바위, 불꽃, 고드름)
let marks = [];
function addMark(x, y, dur) { marks.push({ x, y, t: 0, dur }); }
function updateMarks(dt) { for (const m of marks) m.t += dt; if (marks.some((m) => m.t >= m.dur)) marks = marks.filter((m) => m.t < m.dur); }

// ===================== 문, 깃발, 표지판, 물음표 바위 =====================
function updateObjects(dt) {
  const p = player;
  G.activeSign = null;
  for (const s of signs) {
    s.near = Math.abs(p.cx - (s.x + T / 2)) < 1.6 * T && Math.abs(p.y + p.h - (s.y + T)) < 2.4 * T && p.state !== 'dead';
    if (s.near) { G.activeSign = s; if (!s.spoken) { s.spoken = true; speak(s.text); } }
  }
  for (const f of flags) {
    if (f.active) f.raise = Math.min(1, f.raise + dt * 2);
    if (!f.active && overlap(p, { x: f.x, y: f.y - T, w: T, h: 2 * T }) && p.state !== 'dead') {
      f.active = true;
      checkpoint = { x: f.x + (T - p.w) / 2, y: f.y + T - p.h };
      Sound.sfx('checkpoint'); sparkle(f.x + T / 2, f.y - 10, 10, '#ffe066');
      popText(f.x + T / 2, f.y - 30, `${playerName()} 깃발! 여기서 다시 시작`, '#ffe066', 15);
    }
  }
  for (const q of quizRocks) {
    if (q.solved) continue;
    q.cd -= dt;
    const qcx = q.tx * T + T, qcy = q.ty * T + T;
    q.near = Math.abs(p.cx - qcx) < 2.6 * T && Math.abs(p.cy - qcy) < 2.4 * T && p.state !== 'dead';
    if (q.near && !q.told) {
      q.told = true;
      const gname = (MiniGames.GAMES[q.game] || {}).name || '퀴즈';
      const reward = q.md && !medalSaved(q.md) ? '금메달' : '바나나 선물';
      bubbleAt(qcx, q.ty * T - 4, fill(`물음표 바위! {punch} 하면 ${gname}! 성공하면 ${reward}!`), 4);
      speak(`물음표 바위야! ${gname}를 하고 ${reward}를 받자!`);
    }
  }
  if (door) {
    const n = medalCount(stage.key), mOk = missionOk();
    door.lit = Math.min(n, stage.need);
    door.msgT -= dt;
    if (door.state === 'opening') { door.open = Math.min(1, door.open + dt * 1.3); if (door.open >= 1) door.state = 'open'; }
    if ((p.state === 'normal' || p.state === 'climb' || p.state === 'ladder') && overlap(p, { x: door.x + 12, y: door.y + 10, w: door.w - 24, h: door.h - 10 })) {
      if (n >= stage.need && mOk) {
        if (door.state === 'locked') { door.state = 'opening'; Sound.sfx('door'); }
        if (door.state === 'open' && p.onGround) {
          p.state = 'door'; p.stateT = 0.9; p.vx = 0;
          if (p.superT > 0) { p.superT = 0; p.special = false; }
        }
      } else if (door.msgT <= 0) {
        door.msgT = 4.5;
        Sound.sfx('locked');
        if (n < stage.need) {
          bubbleAt(door.x + door.w / 2, door.y - 16, `금메달이 ${stage.need}개 있어야 열려요. 지금 ${n}개!${mOk ? '' : ' 미션도 해내요!'}`, 3.5);
          say(`${callName()}, 금메달이 ${stage.need}개 있어야 문이 열려. 지금은 ${n}개야. 짝짝으로 찾아봐!`);
        } else {
          const msg = Mission.doorText();
          bubbleAt(door.x + door.w / 2, door.y - 16, msg, 3.8);
          say(`${callName()}, ${msg}`);
        }
      }
    }
  }
}

function openQuiz(q) {
  if (!q || q.solved || q.cd > 0 || G.state !== 'play' || player.state === 'dead') return;
  q.cd = 1.5;
  G.state = 'mini';
  UI.inGame(false); Input.clearAll(); Voice.stop();
  Sound.playMusic('mini');
  const lv = quizLevel(stageIndex);
  const medalReward = q.md && !medalSaved(q.md);
  MiniGames.open(q.game, lv, {
    name: playerName(), costume: Save.data.costume,
    rewardText: medalReward ? '금메달이 짠 나타나요!' : '바나나 선물을 받아요!',
    onDone: (ok) => quizDone(q, ok),
  });
}
function quizDone(q, ok) {
  G.state = 'play'; UI.inGame(true); Input.clearAll();
  Sound.playMusic(player.superT > 0 ? 'super' : stage.music);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  if (!ok) { q.cd = 3; bubbleAt(q.tx * T + T, q.ty * T - 4, '괜찮아요. 언제든 다시 와서 풀어요!', 3); return; }
  q.solved = true;
  Save.data.mini[q.game] = (Save.data.mini[q.game] || 0) + 1;
  Save.data.stats.quizRocks++;
  Save.save();
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) L.set(q.tx + dx, q.ty + dy, TILE.AIR);
  const cx = q.tx * T + T, cy = q.ty * T + T;
  debris(cx, cy, tileColors(TILE.QUIZ), 16, 1.2);
  sparkle(cx, cy, 24, '#fff2a0'); ring(cx, cy, 80, '#ffe066', 0.5);
  popText(cx, cy - 30, '정답 바위가 열렸다!', '#ffe066', 20);
  Sound.sfx('door');
  if (q.md) spawnItem('medal', cx, cy - 6, false, { id: q.md, ghost: medalSaved(q.md) });
  else for (let i = 0; i < 10; i++) spawnItem('banana', cx, cy, true);
  if (typeof checkStickers === 'function') checkStickers();
}

// ===================== 분위기 입자 (나뭇잎, 나비, 포자, 눈, 거품, 불씨) =====================
const amb = [];
function newAmb(a, anywhere) {
  const z = G.zoom || 1, vw = view.w / z, vh = view.h / z;
  a.x = G.camX + rand(-20, vw + 20); a.y = G.camY + rand(-20, vh + 20);
  a.t = 0; a.life = rand(5, 10); a.ph = rand(0, 6.28); a.s = rand(0.75, 1.3); a.c = null;
  switch (theme.key) {
    case 'desert': a.kind = 'grain'; a.vx = rand(-90, -40); a.vy = rand(-6, 10); a.c = pick(['#f3d39a', '#e8bd78', '#fff0c8']); break;
    case 'sea': a.kind = Math.random() < 0.5 ? 'bubble' : 'mote'; a.vx = rand(-8, 8); a.vy = rand(-16, -6); break;
    case 'forest': a.kind = Math.random() < 0.55 ? 'firefly' : 'dleaf'; a.vx = rand(-14, 6); a.vy = a.kind === 'dleaf' ? rand(12, 24) : rand(-6, 6); a.c = pick(['#8a5a3a', '#6a4a2a', '#a8743a']); if (!anywhere && a.kind === 'dleaf') a.y = G.camY - 10; break;
    case 'echo': a.kind = Math.random() < 0.35 ? 'note' : 'snow'; a.vx = rand(-8, 8); a.vy = a.kind === 'note' ? rand(-18, -8) : rand(10, 22); break;
    case 'volcano': case 'trex': a.kind = 'ember'; a.vx = rand(-8, 8); a.vy = rand(-32, -14); if (!anywhere) a.y = G.camY + vh + 10; break;
    case 'land':
    case 'jungle':
      a.kind = Math.random() < 0.3 ? 'fly' : 'leaf'; a.vx = rand(-12, 12);
      a.vy = a.kind === 'leaf' ? rand(14, 28) : rand(-5, 5); a.c = pick(['#ffb3d9', '#ffe066', '#9fd8ff']);
      if (!anywhere && a.kind === 'leaf') a.y = G.camY - 10;
      break;
    case 'mushroom': a.kind = 'spore'; a.vx = rand(-6, 6); a.vy = rand(-16, -6); a.c = pick(['#8ff7d3', '#ff9fd2', '#c9b6ff']); break;
    case 'ice': a.kind = 'snow'; a.vx = rand(-10, 10); a.vy = rand(18, 34); if (!anywhere) a.y = G.camY - 10; break;
    case 'candy':
      a.kind = Math.random() < 0.5 ? 'bubble' : 'sprinkle'; a.vx = rand(-8, 8);
      a.vy = a.kind === 'bubble' ? rand(-18, -8) : rand(10, 20); a.c = pick(['#ff6fa8', '#ffe066', '#7bd88f', '#4fc3f7']);
      break;
    case 'lava': case 'boss': a.kind = 'ember'; a.vx = rand(-8, 8); a.vy = rand(-32, -14); if (!anywhere) a.y = G.camY + vh + 10; break;
    default: a.kind = 'mote'; a.vx = rand(-10, 10); a.vy = rand(-4, 4); break;
  }
  return a;
}
function updateAmbient(dt) {
  const n = REDUCED ? 6 : 22;
  while (amb.length < n) amb.push(newAmb({}, true));
  for (const a of amb) {
    a.t += dt;
    const sway = a.kind === 'leaf' || a.kind === 'fly' ? 22 : 6;
    a.x += (a.vx + Math.sin(a.t * 1.7 + a.ph) * sway) * dt;
    a.y += (a.vy + (a.kind === 'fly' ? Math.cos(a.t * 3 + a.ph) * 18 : 0)) * dt;
    if (a.t > a.life || a.x < G.camX - 60 || a.x > G.camX + view.w / (G.zoom || 1) + 60 || a.y < G.camY - 60 || a.y > G.camY + view.h / (G.zoom || 1) + 60) newAmb(a, false);
  }
}
function drawAmbient() {
  const skyY = stage.skyRows !== undefined ? (stage.skyRows + 1) * T : -1e9;
  for (const a of amb) {
    if (L.solid(Math.floor(a.x / T), Math.floor(a.y / T))) continue;
    const f = Math.min(1, a.t / 0.8, (a.life - a.t) / 0.8);
    if (f <= 0) continue;
    ctx.globalAlpha = f;
    let kind = a.kind;
    if ((kind === 'leaf' || kind === 'fly') && a.y > skyY) kind = 'mote';
    switch (kind) {
      case 'leaf':
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.sin(a.t * 2 + a.ph) * 0.9);
        ctx.fillStyle = '#5cc94a'; ell(ctx, 0, 0, 4.5 * a.s, 2 * a.s);
        ctx.strokeStyle = '#2f7d44'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-4 * a.s, 0); ctx.lineTo(4 * a.s, 0); ctx.stroke();
        ctx.restore(); break;
      case 'fly': {
        const w = 0.35 + Math.abs(Math.sin(a.t * 13)) * 0.65;
        ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.s, a.s);
        ctx.fillStyle = a.c; ell(ctx, -3.2 * w, -1.5, 3.4 * w, 3); ell(ctx, 3.2 * w, -1.5, 3.4 * w, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ell(ctx, -2.6 * w, -2.2, 1.2 * w, 1); ell(ctx, 2.6 * w, -2.2, 1.2 * w, 1);
        ctx.fillStyle = '#4a3014'; ell(ctx, 0, 0, 0.9, 3);
        ctx.restore(); break;
      }
      case 'spore':
        ctx.fillStyle = a.c; ctx.globalAlpha = f * 0.3; circ(ctx, a.x, a.y, 4 * a.s);
        ctx.globalAlpha = f * (0.6 + 0.4 * Math.sin(a.t * 4 + a.ph)); circ(ctx, a.x, a.y, 1.4 * a.s); break;
      case 'snow': ctx.fillStyle = 'rgba(255,255,255,0.35)'; circ(ctx, a.x, a.y, 3.4 * a.s); ctx.fillStyle = '#ffffff'; circ(ctx, a.x, a.y, 1.9 * a.s); break;
      case 'bubble':
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(a.x, a.y, 3.6 * a.s, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; circ(ctx, a.x - 1.2 * a.s, a.y - 1.2 * a.s, 0.9 * a.s); break;
      case 'sprinkle':
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.t * 3 + a.ph); ctx.fillStyle = a.c; ctx.fillRect(-2.2 * a.s, -0.7, 4.4 * a.s, 1.4); ctx.restore(); break;
      case 'grain': ctx.fillStyle = a.c; ctx.fillRect(a.x, a.y, 2.4 * a.s, 1.4); break;
      case 'firefly': {
        const fa = 0.5 + 0.5 * Math.sin(a.t * 4 + a.ph);
        ctx.globalAlpha = f * fa * 0.4; ctx.fillStyle = '#c8ff8a'; circ(ctx, a.x, a.y, 5 * a.s);
        ctx.globalAlpha = f * (0.4 + fa * 0.6); ctx.fillStyle = '#f4ffc8'; circ(ctx, a.x, a.y, 1.6 * a.s); break;
      }
      case 'dleaf':
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.sin(a.t * 2 + a.ph) * 1.2);
        ctx.fillStyle = a.c; ell(ctx, 0, 0, 4.5 * a.s, 2.2 * a.s); ctx.restore(); break;
      case 'note': ctx.globalAlpha = f * 0.75; drawNote(ctx, a.x, a.y, 0.9 * a.s, Math.sin(a.t * 2 + a.ph) * 0.4, '#d9ccff'); break;
      case 'ember':
        ctx.fillStyle = 'rgba(255,120,30,0.35)'; circ(ctx, a.x, a.y, 3.2 * a.s);
        ctx.fillStyle = Math.sin(a.t * 9 + a.ph) > 0 ? '#ffd36e' : '#ff9a3c'; circ(ctx, a.x, a.y, 1.3 * a.s); break;
      default: ctx.fillStyle = 'rgba(255,244,214,0.55)'; circ(ctx, a.x, a.y, 1.3 * a.s); break;
    }
  }
  ctx.globalAlpha = 1;
}

// ===================== 숫자 블록 퍼즐 =====================
// 문제판을 보고 정답이 적힌 숫자 블록을 펀치하면 금빛 우리가 열려요. 틀려도 괜찮아요: 힌트가 나오고 다시 해요.
const numHits = [];
const numEun = (n) => ([0, 1, 3, 6, 7, 8].includes(Math.abs(n) % 10) ? '은' : '는');
const wordEun = (w) => w + (hasBatchim(w) ? '은' : '는');
const wordIga = (w) => w + (hasBatchim(w) ? '이' : '가');
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function shuffled(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function numChoices(ans, lo, hi, spread) {
  const set = new Set([ans]);
  for (let guard = 0; set.size < 3 && guard < 60; guard++) {
    const v = ans + (rint(1, 2) * spread) * (Math.random() < 0.5 ? -1 : 1);
    if (v >= lo && v <= hi) set.add(v);
  }
  for (let v = lo; set.size < 3; v++) set.add(v);
  return shuffled([...set]);
}
// 받아올림 실수(10 차이)와 하나 차이를 섞은 보기
function numChoices10(ans, lo, hi) {
  const set = new Set([ans]);
  for (const d of shuffled([1, -1, 10, -10, 2, -2])) { if (set.size >= 3) break; const v = ans + d; if (v >= lo && v <= hi) set.add(v); }
  for (let v = lo; set.size < 3; v++) set.add(v);
  return shuffled([...set]);
}
function makeNumQuestion(kind, lv) {
  switch (kind) {
    case 'count': {
      const n = lv === 1 ? rint(4, 8) : lv === 2 ? rint(6, 10) : rint(8, 12);
      const obj = pick(['banana', 'star', 'heart']);
      const ko = { banana: '바나나', star: '별', heart: '하트' }[obj];
      return { kind, obj, n, answer: n, choices: numChoices(n, 1, 15, 1), say: `${wordIga(ko)} 몇 개일까? 정답 숫자 블록을 펀치!`,
        hint: '하나씩 같이 세어 보자!' };
    }
    case 'add': {
      let a, b, miss = false;
      if (lv === 1) { a = rint(3, 8); b = rint(2, 7); }
      else if (lv === 2) { do { a = rint(11, 29); b = rint(3, 9); } while ((a % 10) + b < 10 && Math.random() < 0.7); miss = Math.random() < 0.35; }
      else { a = rint(15, 49); b = rint(11, 39); miss = Math.random() < 0.4; }
      const sum = a + b;
      if (miss) return { kind, a, b, miss, answer: b, choices: lv >= 3 ? numChoices10(b, 1, 99) : numChoices(b, 1, 20, 1), say: `${a} 더하기 몇이 ${sum}일까?`, hint: `${sum} 빼기 ${a}${numEun(a)} 얼마일까? 거꾸로 생각해 봐!` };
      return { kind, a, b, dots: lv === 1, answer: sum, choices: lv === 1 ? numChoices(sum, 1, 20, 1) : numChoices10(sum, 1, 99), say: `${a} 더하기 ${b}${numEun(b)} 얼마일까?`,
        hint: lv === 1 ? '노란 점을 모두 세어 봐!' : '낱개끼리 더해서 10이 넘으면, 10을 하나 올려 줘!' };
    }
    case 'sub': {
      let a, b;
      if (lv === 1) { a = rint(8, 15); b = rint(2, 7); }
      else if (lv === 2) { do { a = rint(20, 45); b = rint(3, 9); } while ((a % 10) >= b && Math.random() < 0.7); }
      else { a = rint(40, 90); b = rint(12, a - 11); }
      const d = a - b;
      return { kind, a, b, dots: lv === 1 && a <= 10, answer: d, choices: lv === 1 ? numChoices(d, 0, 18, 1) : numChoices10(d, 0, 99), say: `${a} 빼기 ${b}${numEun(b)} 얼마일까?`,
        hint: lv === 1 ? `${a}에서 거꾸로 ${b}번 세어 봐!` : '낱개가 모자라면 10을 하나 빌려 와!' };
    }
    case 'big': {
      const hi = lv === 1 ? 30 : lv === 2 ? 60 : 99;
      const small = lv >= 2 && Math.random() < 0.45;
      const set = new Set();
      // 어려울수록 비슷한 수끼리 (십의 자리가 같은 수)
      const base = rint(1, Math.floor(hi / 10) - (lv >= 2 ? 1 : 0)) * 10;
      while (set.size < 3) set.add(lv >= 2 && Math.random() < 0.7 ? base + rint(0, 9) : rint(1, hi));
      const arr = shuffled([...set]);
      const answer = small ? Math.min(...arr) : Math.max(...arr);
      return { kind, small, answer, choices: arr, say: small ? '가장 작은 수를 찾아서 펀치!' : '가장 큰 수를 찾아서 펀치!',
        hint: small ? '십의 자리부터 비교해 봐! 같으면 일의 자리!' : '십의 자리부터 비교해 봐! 같으면 일의 자리!' };
    }
    case 'next': {
      let step, start;
      if (lv === 1) { step = pick([1, 2]); start = rint(1, 10); }
      else if (lv === 2) { step = pick([2, 5, 10, -1, -2]); start = step < 0 ? rint(12, 20) : step === 2 ? rint(1, 10) : step * rint(1, 4); }
      else { step = pick([3, 4, 5, 10, -5, -10]); start = step < 0 ? -step * rint(6, 9) : step >= 5 ? step * rint(1, 5) : rint(1, 9); }
      const seq = [start, start + step, start + 2 * step];
      const answer = start + 3 * step;
      return { kind, seq, step, answer, choices: numChoices(answer, 0, 99, Math.abs(step)), say: '다음에 올 숫자는 뭘까? 정답 블록을 펀치!',
        hint: step < 0 ? `${-step}씩 작아지고 있어요!` : step === 1 ? '하나씩 커지고 있어요!' : `${step}씩 커지고 있어요!` };
    }
    case 'word': default: {
      const w = English.blockWord(lv);
      return { kind: 'word', pic: w.pic, ko: w.ko, word: w.word, answer: w.word, choices: w.choices,
        say: `${wordEun(w.ko)} 영어로 뭘까? 영어 단어 블록을 펀치!`, hint: '' };
    }
  }
}
function makeNumPuzzle(d) {
  const q = makeNumQuestion(d.kind, quizLevel(stageIndex));
  const blocks = d.blocks.map(([x, y], i) => ({ tx: x + 1, ty: y + 1, label: String(q.choices[i]), ok: q.choices[i] === q.answer, wrong: false, wob: 0 }));
  const [x0, y0, x1, y1] = d.cage;
  const cage = { x0: x0 + 1, y0: y0 + 1, x1: x1 + 1, y1: y1 + 1 };
  for (let y = cage.y0; y <= cage.y1; y++) for (let x = cage.x0; x <= cage.x1; x++) L.set(x, y, TILE.CAGE);
  for (const b of blocks) L.set(b.tx, b.ty, TILE.NUMBLK);
  const mid = blocks[1];
  const z = { q, blocks, cage, cx: mid.tx * T + T / 2, floorY: (mid.ty + 1) * T, boardBottom: mid.ty * T - 12,
    t: rand(0, 5), near: false, told: false, solved: false, doneT: 0, tries: 0, cd: 0, countT: -1, openT: 0, cageOpen: false, items: [] };
  const ccx = (cage.x0 + cage.x1 + 1) * T / 2, ccy = (cage.y0 + cage.y1 + 1) * T / 2;
  z.items.push(spawnItem('bunch', ccx, ccy + 6, false, { caged: true }));
  numPuz.push(z);
}
function numHit(tx, ty) {
  for (const z of numPuz) {
    if (z.solved) continue;
    const b = z.blocks.find((k) => k.tx === tx && k.ty === ty);
    if (b) { numHits.push({ z, b }); return; }
  }
}
// 한 번의 펀치가 블록 여러 개에 닿으면 뭉치와 가장 가까운 블록 하나만 골라요
function resolveNumHits() {
  if (!numHits.length) return;
  const p = player, d = (h) => Math.abs(h.b.tx * T + T / 2 - p.cx) + Math.abs(h.b.ty * T + T / 2 - p.cy) * 0.5;
  numHits.sort((a, b) => d(a) - d(b));
  const done = new Set();
  for (const h of numHits) { if (!done.has(h.z)) { done.add(h.z); chooseNum(h.z, h.b); } }
  numHits.length = 0;
}
function chooseNum(z, b) {
  const bx = b.tx * T + T / 2, by = b.ty * T + T / 2;
  if (z.solved || z.cd > 0) return;
  if (b.wrong) { b.wob = 0.25; sfx('clink'); return; }
  if (b.ok) { solveNumPuzzle(z, b); return; }
  b.wrong = true; b.wob = 0.5; z.tries++; z.cd = 0.4;
  Sound.sfx('wrong'); shake(2);
  popText(bx, by - 26, pick(['땡!', '아니야~', '다시!']), '#ffb0b0', 19);
  debris(bx, by, ['#d9c7a3', '#b99b6b'], 4, 0.5);
  const left = z.blocks.filter((k) => !k.wrong).length;
  let hint = z.q.hint;
  if (z.q.kind === 'word') hint = '단어 소리를 잘 들어 봐!';
  if (left <= 1) hint = '반짝이는 블록을 펀치해 봐!';
  bubbleAt(z.cx, z.boardBottom - 86, hint, 3.4);
  if (z.q.kind === 'word' && left > 1) Voice.sayEn(z.q.word, true); else speak(hint);
  if (z.q.kind === 'count') z.countT = 0;
}
function solveNumPuzzle(z, b) {
  z.solved = true; z.doneT = 0; z.openT = 0.5; z.countT = -1;
  const bx = b.tx * T + T / 2, by = b.ty * T + T / 2;
  Sound.sfx('correct'); shake(3); G.hitstop = Math.max(G.hitstop, 0.05);
  popText(bx, by - 30, pick(['딩동댕!', '정답!', '맞았어!']), '#ffe066', 24);
  ring(bx, by, 56, '#ffe066', 0.45); sparkle(bx, by, 18, '#fff2a0');
  for (const k of z.blocks) {
    L.set(k.tx, k.ty, TILE.AIR);
    const kx = k.tx * T + T / 2, ky = k.ty * T + T / 2;
    debris(kx, ky, k === b ? ['#ffe066', '#ffffff', '#ff9fd2', '#7ec8ff'] : ['#fbeccb', '#e9b44c'], k === b ? 12 : 6, 0.9);
  }
  if (z.q.kind === 'word') { Voice.sayEn(z.q.word, true); popText(z.cx, z.boardBottom - 80, `${z.q.word} = ${z.q.ko}`, '#bfe6ff', 18); }
  else speak(`정답! ${z.q.answer}! ${callName()}, 최고야!`);
  Save.data.stats.numPuz = (Save.data.stats.numPuz || 0) + 1;
  Save.save();
  if (typeof checkStickers === 'function') checkStickers();
}
function openNumCage(z) {
  z.cageOpen = true;
  const c = z.cage;
  for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) L.set(x, y, TILE.AIR);
  const cx = (c.x0 + c.x1 + 1) * T / 2, cy = (c.y0 + c.y1 + 1) * T / 2;
  debris(cx, cy, ['#f2c14e', '#fff1a8', '#a8740a'], 18, 1.3);
  sparkle(cx, cy, 22, '#fff2a0'); ring(cx, cy, 80, '#ffe066', 0.55);
  Sound.sfx('door'); Sound.sfx('pop'); shake(5);
  popText(cx, cy - 34, '우리가 열렸다!', '#ffe066', 19);
  for (const it of z.items) { it.caged = false; it.delay = 0.25; }
  for (let i = 0; i < 6; i++) spawnItem('banana', cx, cy, true);
  if (player.hearts < maxHearts()) spawnItem('heart', cx, cy, true);
}
function updateNumPuzzles(dt) {
  const p = player;
  for (const z of numPuz) {
    z.t += dt;
    for (const b of z.blocks) b.wob = Math.max(0, b.wob - dt);
    if (z.solved) {
      z.doneT += dt;
      if (!z.cageOpen && z.openT > 0) { z.openT -= dt; if (z.openT <= 0) openNumCage(z); }
      z.near = false;
      continue;
    }
    z.cd -= dt;
    if (z.countT >= 0) {
      const before = Math.floor(z.countT / 0.55);
      z.countT += dt;
      const after = Math.floor(z.countT / 0.55);
      if (after > before && after < (z.q.n || 0)) sfx('step');
    }
    z.near = p.state !== 'dead' && Math.abs(p.cx - z.cx) < 5 * T && Math.abs(p.y + p.h - z.floorY) < 3.5 * T;
    if (z.near && !z.told) {
      z.told = true;
      speak(z.q.say);
      if (z.q.kind === 'word') setTimeout(() => { if (!z.solved && G.state === 'play' && numPuz.includes(z)) Voice.say('블록에 적힌 영어 단어를 읽어 봐!'); }, 3800);
    }
    if (z.blocks.filter((k) => !k.wrong).length <= 1 && Math.random() < dt * 5) {
      const b = z.blocks.find((k) => k.ok);
      addPart({ k: 'spark', x: b.tx * T + rand(4, 28), y: b.ty * T + rand(0, 10), vx: 0, vy: -30, life: 0.5, max: 0.5, size: 3, color: '#fff2a0' });
    }
  }
}
function drawNumPuzzle(z, A) {
  const st = { t: z.t, near: z.near, solved: z.solved, doneT: z.doneT, countT: z.countT };
  drawNumBoard(ctx, z.cx, z.boardBottom, z.floorY, z.q, st);
  if (z.solved) return;
  const glowOk = z.blocks.filter((k) => !k.wrong).length <= 1;
  for (const b of z.blocks) {
    const x = b.tx * T, y = b.ty * T;
    const wx = b.wob > 0 ? Math.sin(b.wob * 50) * 3 * (b.wob / 0.5) : 0;
    const hop = !b.wrong && z.near ? Math.max(0, Math.sin(z.t * 4 + b.tx)) * -1.5 : 0;
    ctx.save(); ctx.translate(x + T / 2 + wx, y + T / 2 + hop);
    if (b.wrong) ctx.globalAlpha = 0.75;
    ctx.drawImage(A.tiles[TILE.NUMBLK][0], -T / 2, -T / 2, T, T);
    ctx.strokeStyle = 'rgba(80,46,10,0.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(-T / 2 + 0.75, -T / 2 + 0.75, T - 1.5, T - 1.5);
    ctx.globalAlpha = 1;
    drawNumLabel(ctx, 0, 0, b.label, { t: z.t, wrong: b.wrong, glow: glowOk && b.ok });
    ctx.restore();
  }
}

// ===================== 안내 문구 =====================
function pushBanner(text, sub, color) { G.banners.push({ text, sub: sub || '', color: color || '#ffffff', t: 0, dur: 2.6 }); }
function bubbleAt(x, y, text, dur) { G.bubble = { x, y, text, t: 0, dur: dur || 3 }; }
function say(tpl, show) { speak(tpl); if (show) bubbleAt(player.cx, player.y - 30, fill(tpl), 3); }
function updateHints(dt) {
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
  if (!G.banner && G.banners.length) G.banner = G.banners.shift();
  if (G.bubble) { G.bubble.t += dt; if (G.bubble.t > G.bubble.dur) G.bubble = null; }
  G.revealT = Math.max(0, G.revealT - dt);
  G.compassT = Math.max(0, G.compassT - dt);
  G.comboPulse = Math.max(0, G.comboPulse - dt);
  if (G.fadeDir < 0) { G.fade = Math.max(0, G.fade - dt * 2.5); if (G.fade <= 0) G.fadeDir = 0; }
  if (stage.medals && medalCount(stage.key) < stage.medals && player.state === 'normal') {
    G.hintT += dt;
    if (G.hintT > 55) { G.hintT = 0; say(`${callName()}, {clap} 누르면 짝짝! 금메달이 어디 있는지 알려 줄게.`, true); }
  }
  for (const [k, v] of bounceAnim) { if (v - dt <= 0) bounceAnim.delete(k); else bounceAnim.set(k, v - dt); }
  G.saveT += dt;
  if (G.saveT > 8) { G.saveT = 0; Save.save(); }
  G.stickerT += dt;
  if (G.stickerT > 4) { G.stickerT = 0; if (typeof checkStickers === 'function') checkStickers(); }
  if (G.greatT > 0) { G.greatT -= dt; if (G.greatT <= 0) finishGame(); }
}

// ===================== 카메라 =====================
function updateCamera(dt, snap) {
  const p = player;
  const lookY = Input.state.down.down && p.onGround && p.state === 'normal' ? 70 : 0;
  let fx = p.cx + p.facing * 50;
  if (boss && boss.state !== 'defeated') {
    const margin = Math.min(140, view.w * 0.25);
    fx = clamp((p.cx + boss.x + boss.w / 2) / 2, p.cx - view.w / 2 + margin, p.cx + view.w / 2 - margin);
  }
  let tx = fx - view.w / 2;
  let ty = p.cy - 24 + lookY - view.h / 2;
  const minX = 0, maxX = L.w * T - view.w;
  const minY = stage.skyRows !== undefined ? T : 0, maxY = L.h * T - view.h;
  tx = maxX < minX ? (minX + maxX) / 2 : clamp(tx, minX, maxX);
  ty = maxY < minY ? (minY + maxY) / 2 : clamp(ty, minY, maxY);
  if (snap) { cam.x = tx; cam.y = ty; return; }
  cam.x += (tx - cam.x) * (1 - Math.exp(-dt * 7));
  cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 6));
}

// ===================== 스테이지 시작 / 끝 =====================
function startStage(i) {
  stageIndex = i; stage = STAGES[i];
  theme = THEMES[stage.key] || THEMES.jungle;
  L = new Level(stage);
  atlas = null;
  enemies = []; items = []; projectiles = []; parts = []; booms = []; flags = []; signs = []; quizRocks = []; numPuz = []; numHits.length = 0; amb.length = 0;
  bounceAnim.clear();
  boss = null; door = null; floorY = 0; marks = [];
  Mission.reset(stage);
  Object.assign(G, { time: 0, stageT: 0, shake: 0, hitstop: 0, flash: 0, fade: 1, fadeDir: -1, banner: null, banners: [], bubble: null,
    revealT: 0, compassT: 0, hintT: 0, stageBananas: 0, firstOpen: medalCount(stage.key) >= stage.need, transform: null, greatT: 0,
    clapUsed: false, lowTold: false, rockTold: false, stunTold: false, superTold: false, medalTold: false, waveTold: false, bossTip: 0, comboPulse: 0, fly: [], hudBump: 0 });
  const saved = Save.data.medals[stage.key] || [];
  for (const s of L.spawns) {
    const x = s.tx * T, y = s.ty * T;
    switch (s.ch) {
      case 'P': startPos = { x: x + (T - 24) / 2, y: y + T - 38 }; break;
      case 'B': spawnItem('banana', x + T / 2, y + T / 2, false); break;
      case 'Q': spawnItem('bunch', x + T / 2, y + T / 2, false); break;
      case 'h': spawnItem('heart', x + T / 2, y + T / 2, false); break;
      case 'F': flags.push({ x, y, active: false, raise: 0 }); break;
      case 'D': door = { x, y, w: 2 * T, h: 3 * T, state: 'locked', open: 0, lit: 0, msgT: 0 }; break;
      case 'T': signs.push({ x, y, text: L.signs[s.key] || '', near: false, spoken: false }); break;
      case 'K': spawnBoss(s.tx, s.ty); break;
      case 'q': {
        const qd = L.quizzes[s.key] || { game: 'add', md: 0 };
        quizRocks.push({ tx: s.tx, ty: s.ty, game: qd.game, md: qd.md || 0, solved: false, near: false, cd: 0, told: false });
        break;
      }
      default:
        if (EDEF[s.ch]) spawnEnemy(s.ch, s.tx, s.ty);
        else if (s.ch >= '1' && s.ch <= '6') {
          const id = +s.ch;
          const it = spawnItem('medal', x + T / 2, y + T / 2, false, { id, ghost: !!saved[id - 1], tx: s.tx, ty: s.ty });
          it.embedded = L.solid(s.tx, s.ty);
        } else Mission.spawn(s);
    }
  }
  for (const key in L.numpuz) makeNumPuzzle(L.numpuz[key]);
  if (!startPos) startPos = { x: 3 * T, y: 3 * T };
  player = makePlayer(startPos.x, startPos.y);
  checkpoint = { ...startPos };
  if (boss) {
    const mid = Math.floor(L.w / 2);
    for (let ty = 2; ty < L.h; ty++) if (L.solid(mid, ty)) { floorY = ty * T; break; }
  }
  Mission.start();
  updateCamera(0, true);
  G.state = 'play';
  UI.hideAll();
  UI.inGame(true);
  Input.clearAll();
  Sound.playMusic(stage.music);
  if (stage.boss) pushBanner(`${stage.floor} ${stage.name}`, `${callName()}, 대왕 금메달을 되찾자!`, '#ffe066');
  else {
    pushBanner(`${stage.floor} ${stage.name}`, `미션: ${Mission.goalText()}`, '#ffe066');
    pushBanner(`금메달 ${stage.need}개 + 미션`, '둘 다 해내면 문이 열려요!', '#ffffff');
  }
  say(stage.boss ? `${stage.name}! ${callName()}, 대왕 금메달을 되찾자!` : `${stage.floor} ${stage.name}! 미션은 ${Mission.goalText()} ${callName()}, 출발!`);
  requestWake();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function stageClear() {
  const first = !Save.data.cleared[stage.key];
  Save.data.cleared[stage.key] = true;
  Save.save();
  G.state = 'clear';
  UI.inGame(false);
  const p = player;
  p.state = 'celebrate'; p.stateT = 999; p.alpha = 1; p.hold = 0; p.superT = 0;
  if (door) { p.x = door.x + door.w / 2 - p.w / 2; p.y = door.y + door.h - p.h; p.facing = 1; }
  G.fade = 0; G.banner = null; G.banners = []; G.bubble = null; G.activeSign = null;
  updateCamera(0, true);
  Sound.playMusic('win');
  Sound.sfx('win');
  showClearScreen(first);
  releaseWake();
}
function finishGame() {
  Save.data.cleared.trex = true; Save.data.endingSeen = true; Save.save();
  G.state = 'ending'; UI.inGame(false);
  showEndingScreen();
  Sound.playMusic('win');
  releaseWake();
}

// ===================== 그리기: 세계 =====================
function drawLava(x0, y0, w, h, tx, ty) {
  const top = L.get(tx, ty - 1) !== TILE.LAVA;
  if (top && !TDEF[L.get(tx, ty - 1)].solid) {
    const gh = h * 1.8, gr = ctx.createLinearGradient(0, y0 - gh, 0, y0);
    gr.addColorStop(0, 'rgba(255,110,30,0)'); gr.addColorStop(1, `rgba(255,130,40,${0.2 + 0.07 * Math.sin(G.time * 2.2 + tx * 0.9)})`);
    ctx.fillStyle = gr; ctx.fillRect(x0, y0 - gh, w, gh);
  }
  ctx.fillStyle = '#e2400f'; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#ff7a1a'; ctx.fillRect(x0, y0 + h * 0.35, w, h * 0.3);
  if (top) {
    ctx.fillStyle = '#ffc23a';
    ctx.beginPath(); ctx.moveTo(x0, y0 + h * 0.42);
    for (let k = 0; k <= 4; k++) ctx.lineTo(x0 + (w * k) / 4, y0 + h * (0.14 + 0.08 * Math.sin(G.time * 3 + tx * 1.7 + k * 1.3)));
    ctx.lineTo(x0 + w, y0 + h * 0.42); ctx.closePath(); ctx.fill();
  }
  const hs = hash2(tx, ty);
  const ph = (G.time * 0.7 + (hs % 100) / 100) % 1;
  ctx.fillStyle = '#ffd36e';
  circ(ctx, x0 + w * (((hs >> 8) % 80) / 100 + 0.1), y0 + h * (0.95 - ph * 0.7), w * 0.07 * (1 - ph * 0.5));
}
const CEIL_TILES = new Set([TILE.SOFT, TILE.SOFT_TOP, TILE.MEDIUM, TILE.HARD, TILE.BEDROCK]);
function drawTiles(A, ox, oy, s) {
  const vwW = view.cssW * view.dpr / s, vwH = view.cssH * view.dpr / s;
  const tx0 = Math.max(0, Math.floor(-ox / s / T) - 1), tx1 = Math.min(L.w - 1, Math.floor((-ox / s + vwW) / T) + 1);
  const ty0 = Math.max(0, Math.floor(-oy / s / T) - 1), ty1 = Math.min(L.h - 1, Math.floor((-oy / s + vwH) / T) + 1);
  const X = (tx) => Math.round(tx * T * s + ox), Y = (ty) => Math.round(ty * T * s + oy);
  const W1 = L.w;
  // 1단계: 뒷벽 + 그림자
  for (let ty = ty0; ty <= ty1; ty++) {
    const y0 = Y(ty), hh = Y(ty + 1) - y0;
    for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * W1 + tx, t = L.t[i];
      const solid = TDEF[t].solid;
      if (!solid) {
        if (!L.bg[i]) continue;
        const x0 = X(tx), ww = X(tx + 1) - x0;
        ctx.drawImage(A.wall[L.v[i]], x0, y0, ww, hh);
        if (TDEF[L.get(tx, ty - 1)].solid) ctx.drawImage(A.ao.t, x0, y0, ww, hh);
        if (TDEF[L.get(tx - 1, ty)].solid) ctx.drawImage(A.ao.l, x0, y0, ww, hh);
        if (TDEF[L.get(tx + 1, ty)].solid) ctx.drawImage(A.ao.r, x0, y0, ww, hh);
        if (TDEF[L.get(tx, ty + 1)].solid) ctx.drawImage(A.ao.b, x0, y0, ww, hh);
      } else if (ROUND_TILES.has(t)) {
        const up = !TDEF[L.get(tx, ty - 1)].solid, dn = !TDEF[L.get(tx, ty + 1)].solid;
        const lf = !TDEF[L.get(tx - 1, ty)].solid, rt = !TDEF[L.get(tx + 1, ty)].solid;
        if ((up || dn) && (lf || rt)) {
          const nb = (up && L.bg[i - W1]) || (dn && L.bg[i + W1]) || (lf && L.bg[i - 1]) || (rt && L.bg[i + 1]);
          if (nb) { const x0 = X(tx); ctx.drawImage(A.wall[L.v[i]], x0, y0, X(tx + 1) - x0, hh); }
        }
      }
    }
  }
  // 2단계: 블록
  const armed = new Set(booms.map((b) => b.ty * W1 + b.tx));
  for (let ty = ty0; ty <= ty1; ty++) {
    const y0 = Y(ty), hh = Y(ty + 1) - y0;
    for (let tx = tx0; tx <= tx1; tx++) {
      const i = ty * W1 + tx, t = L.t[i];
      if (t === TILE.AIR || t === TILE.QUIZ || t === TILE.NUMBLK || t === TILE.CAGE) continue;
      const x0 = X(tx), ww = X(tx + 1) - x0;
      if (t === TILE.LAVA) { drawLava(x0, y0, ww, hh, tx, ty); continue; }
      const d = TDEF[t];
      if (!d.solid) { const imgs = A.tiles[t]; if (imgs) ctx.drawImage(imgs[L.v[i]], x0, y0, ww, hh); continue; }
      const up = !TDEF[L.get(tx, ty - 1)].solid, dn = !TDEF[L.get(tx, ty + 1)].solid;
      const lf = !TDEF[L.get(tx - 1, ty)].solid, rt = !TDEF[L.get(tx + 1, ty)].solid;
      const mask = (up ? 1 : 0) | (rt ? 2 : 0) | (dn ? 4 : 0) | (lf ? 8 : 0);
      if (t === TILE.BOUNCE) {
        const k = bounceAnim.get(i) || 0;
        const sq = 1 - Math.sin(k / 0.35 * Math.PI) * 0.35;
        ctx.drawImage(A.tiles[t][0], x0, y0 + hh * (1 - sq), ww, hh * sq);
        continue;
      }
      ctx.drawImage(getTileImg(A, t, L.v[i], mask), x0, y0, ww, hh);
      if (dn && CEIL_TILES.has(t) && L.t[i + W1] === TILE.AIR && A.ceil) ctx.drawImage(A.ceil[L.v[i]], x0, y0 + hh - 1, ww, Math.round(24 * s));
      if (t === TILE.CRYSTAL) {
        const hs = hash2(tx * 3 + 1, ty * 5 + 2), ph = (G.time * 0.45 + (hs % 997) / 997) % 1;
        if (ph < 0.2) {
          const a = Math.sin((ph / 0.2) * Math.PI);
          ctx.save(); ctx.translate(x0 + ww * (0.25 + ((hs >> 3) % 50) / 100), y0 + hh * (0.2 + ((hs >> 7) % 50) / 100));
          ctx.scale(s, s); ctx.rotate(ph * 5); ctx.globalAlpha = a;
          starPath(ctx, 1.5 + 5.5 * a, 1.3, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
        }
      }
      if (d.hp > 1 && L.hp[i] < d.hp) {
        const r = 1 - L.hp[i] / d.hp;
        ctx.drawImage(A.cracks[r > 0.7 ? 2 : r > 0.4 ? 1 : 0], x0, y0, ww, hh);
      }
      if (armed.has(i) && Math.floor(G.time * 16) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(x0, y0, ww, hh); }
      if (up && t === TILE.SOFT_TOP) ctx.drawImage(A.top[L.v[i]], x0, y0 - Math.round(8 * s), ww, Math.round(20 * s));
    }
  }
}
function drawHeld(tile, x, y, size, rot, A) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  if (tile === ROCK) drawRock(ctx, 0, 0, size / 24, 0);
  else if (A.tiles[tile]) {
    ctx.drawImage(A.tiles[tile][0], -size / 2, -size / 2, size, size);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(-size / 2, -size / 2, size, size);
  }
  ctx.restore();
}
function playerPose(p) {
  if (p.state === 'dead') return 'dead';
  if (p.state === 'hurt') return 'hurt';
  if (p.state === 'webbed') return 'idle';
  if (p.state === 'celebrate') return 'cheer';
  if (p.state === 'pound') return 'pound';
  if (p.state === 'chest' || G.transform) return 'chest';
  if (p.state === 'climb') return 'climb';
  if (p.state === 'ladder') return 'ladder';
  if (p.punchT > 0) return p.punchDir === 'up' ? 'punchU' : p.punchDir === 'down' ? 'punchD' : 'punchF';
  if (p.clapT > 0) return 'clap';
  if (p.hold) return 'hold';
  if (!p.onGround) return p.vy < 0 ? 'jump' : 'fall';
  if (Math.abs(p.vx) > 20) return 'walk';
  return 'idle';
}
function groundShadow(x, y, w) {
  const tx = Math.floor(x / T);
  let gy = null;
  for (let ty = Math.floor((y - 2) / T); ty < Math.floor(y / T) + 5; ty++) {
    const d = TDEF[L.get(tx, ty)];
    if (d.solid || d.oneway) { gy = ty * T; break; }
  }
  if (gy === null) return;
  const dist = Math.max(0, gy - y);
  const a = 0.32 - dist / 420;
  if (a <= 0.02) return;
  ctx.fillStyle = `rgba(0,0,0,${a})`;
  ell(ctx, x, gy + 1, w * Math.max(0.4, 1 - dist / 260), 3.6);
}
function drawWorld() {
  const A = getAtlas();
  let zoom = 1, k = 0;
  if (G.transform) {
    k = clamp(G.transform.t / G.transform.dur, 0, 1);
    zoom = 1 + 0.38 * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * (k > 0.85 ? (1 - k) / 0.15 : 1);
  }
  const s = view.s * zoom;
  let sx = 0, sy = 0;
  if (G.shake > 0.2) { sx = rand(-G.shake, G.shake); sy = rand(-G.shake, G.shake); }
  const p = player;
  let camX = cam.x, camY = cam.y;
  if (zoom > 1) {
    const vw = view.w / zoom, vh = view.h / zoom;
    camX = cam.x + view.w / 2 - vw / 2 + (p.cx - (cam.x + view.w / 2)) * (1 - 1 / zoom);
    camY = cam.y + view.h / 2 - vh / 2 + (p.cy - (cam.y + view.h / 2)) * (1 - 1 / zoom);
  }
  G.camX = camX + sx; G.camY = camY + sy; G.zoom = zoom;
  const ox = -G.camX * s, oy = -G.camY * s;
  ctx.setTransform(view.s, 0, 0, view.s, 0, 0);
  drawBackground(ctx, theme, cam.x + sx, cam.y + sy, view.w, view.h, G.time, stage.horizonRow !== undefined ? (stage.horizonRow + 1) * T : 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawTiles(A, ox, oy, s);
  ctx.setTransform(s, 0, 0, s, ox, oy);
  drawAmbient();
  const vw2 = view.w / zoom, vh2 = view.h / zoom;
  const vx0 = G.camX - 80, vx1 = G.camX + vw2 + 80, vy0 = G.camY - 120, vy1 = G.camY + vh2 + 120;
  const vis = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
  if (door && vis(door.x, door.y)) drawDoor(ctx, door.x, door.y, door.w, door.h, door.lit, stage.need, door.open, G.time, theme, stage.mission ? missionOk() : undefined);
  for (const m of marks) if (vis(m.x, m.y)) drawWarnMark(ctx, m.x, m.y, m.t / m.dur, G.time);
  Mission.drawBack();
  for (const f of flags) if (vis(f.x, f.y)) drawFlag(ctx, f.x + T / 2, f.y + T, f.active, f.raise, G.time, playerName().slice(0, 4));
  for (const sg of signs) if (vis(sg.x, sg.y)) drawSign(ctx, sg.x + T / 2, sg.y + T, sg.near, G.time);
  for (const q of quizRocks) if (!q.solved && vis(q.tx * T, q.ty * T)) drawQuizRock(ctx, q.tx * T, q.ty * T, G.time, q.near, q.game);
  for (const z of numPuz) if (vis(z.cx, z.floorY)) drawNumPuzzle(z, A);
  for (const it of items) {
    if (it.embedded || !vis(it.x, it.y)) continue;
    const bob = it.phys || it.magnet ? 0 : Math.sin(it.t * 3) * 3;
    switch (it.type) {
      case 'banana': drawBanana(ctx, it.x, it.y + bob, 1.55, Math.sin(it.t * 2) * 0.3); break;
      case 'bunch': drawBunch(ctx, it.x, it.y + bob, 1.6, it.t); break;
      case 'heart': drawHeartItem(ctx, it.x, it.y + bob, 1, it.t); break;
      case 'medal': {
        const w = it.wob > 0 ? it.wob / 0.45 : 0;
        groundShadow(it.x, it.y + 24, 15);
        ctx.save(); ctx.translate(it.x, it.y + bob); ctx.rotate(Math.sin(w * 18) * 0.3 * w);
        drawMedal(ctx, 0, 0, (it.ghost ? 0.95 : 1.15) * (1 + w * 0.18), it.t, it.ghost ? 0.38 : 1, false, it.hits || 0);
        ctx.restore();
        break;
      }
      case 'kit': groundShadow(it.x, it.y + 16, 11); drawKit(ctx, it.x, it.y + bob, it.kind, it.t); break;
      case 'great': drawGreatMedal(ctx, it.x, it.y - 6 + bob, 0.55, it.t); break;
      case 'rock': drawRock(ctx, it.x, it.y, 1, 0); break;
      default: break;
    }
  }
  for (const z of numPuz) {
    if (z.cageOpen || !vis(z.cage.x0 * T, z.cage.y0 * T)) continue;
    const c = z.cage;
    drawNumCage(ctx, c.x0 * T, c.y0 * T, (c.x1 - c.x0 + 1) * T, (c.y1 - c.y0 + 1) * T, G.time, z.near);
  }
  for (const e of enemies) {
    if (!vis(e.x, e.y)) continue;
    const ecx = e.x + e.w / 2;
    if (!e.dead && e.type !== 'bat') groundShadow(ecx, e.y + e.h, e.w * 0.5);
    ctx.save();
    if (e.dead) { ctx.translate(ecx, e.y + e.h / 2); ctx.rotate(e.rot); ctx.translate(-ecx, -(e.y + e.h / 2)); ctx.globalAlpha = clamp(e.deadT, 0, 1); }
    const o = { facing: e.dir, t: e.t, flash: e.flash, moving: e.moving, throwT: e.throwT, squash: e.squash, kind: e.type, theme: theme.key, hue: e.hue };
    if (e.type === 'mole' || e.type === 'snow') drawMole(ctx, ecx, e.y + e.h, o);
    else if (e.type === 'crab') drawCrab(ctx, ecx, e.y + e.h, o);
    else if (e.type === 'bat') drawBat(ctx, ecx, e.y + e.h / 2, o);
    else if (e.type === 'jelly') drawJelly(ctx, ecx, e.y + e.h, o);
    else if (e.type === 'snail') drawSnail(ctx, ecx, e.y + e.h, o);
    else if (e.type === 'raptor') drawRaptor(ctx, ecx, e.y + e.h, o);
    else if (e.type === 'gummy') drawGummy(ctx, ecx, e.y + e.h, o);
    ctx.restore();
  }
  if (boss) {
    const b = boss;
    groundShadow(b.x + b.w / 2, b.y + b.h, 46);
    let ds = b.state;
    if (ds === 'defeated') ds = 'sorry';
    else if (ds === 'intro') ds = b.landed && b.t < 1.6 ? 'roar' : 'jump';
    else if (ds === 'summon') ds = 'roar';
    else if (ds === 'tailPrep' || ds === 'tail') ds = 'idle';
    drawTrex(ctx, b.x + b.w / 2, b.y + b.h, { facing: b.facing, state: ds, flash: b.flash, tail: b.tail, walk: b.walk, angry: b.angry }, G.time);
  }
  Mission.drawWorld();
  // 슈퍼 잔상
  if (p.superT > 0) {
    p.trail.forEach((tr, i) => {
      drawMoongchi(ctx, tr.x, tr.y, { facing: tr.f, pose: tr.pose, t: G.time, walk: tr.walk, superT: 1, ghost: true, costume: Save.data.costume, alpha: 0.08 + i * 0.045 });
    });
  }
  if (G.transform) {
    const k2 = clamp(G.transform.t / G.transform.dur, 0, 1);
    ctx.fillStyle = `rgba(20,10,30,${0.45 * Math.sin(k2 * Math.PI)})`;
    ctx.fillRect(G.camX - 50, G.camY - 50, vw2 + 100, vh2 + 100);
    drawSuperBurst(ctx, p.cx, p.cy - 6, G.time, Math.sin(k2 * Math.PI), 120);
  }
  const blink = p.invuln > 0 && p.state !== 'dead' && p.state !== 'celebrate' && Math.floor(G.time * 14) % 2 === 0;
  if (p.state !== 'dead' && p.state !== 'door') groundShadow(p.cx, p.y + p.h, 13);
  if (!blink) {
    const tk = G.transform ? clamp(G.transform.t / G.transform.dur, 0, 1) : 0;
    const squash = p.sneak || Mission.crouch();
    if (squash) { ctx.save(); ctx.translate(p.cx, p.y + p.h); ctx.scale(1.08, 0.86); ctx.translate(-p.cx, -(p.y + p.h)); }
    drawMoongchi(ctx, p.cx, p.y + p.h, {
      facing: p.facing, pose: playerPose(p), t: G.time, walk: p.walkPh, climb: p.climbPh, superT: p.superT > 0 || tk > 0.8 ? 1 : 0,
      costume: Save.data.costume, rot: p.state === 'dead' ? p.rot : 0, alpha: p.state === 'door' ? p.alpha : 1,
    });
    if (squash) ctx.restore();
    if (p.hold) drawHeld(p.hold, p.cx + p.facing * 2, p.y - 22, 24, 0, A);
    if (p.state === 'celebrate') {
      if (p.great) drawGreatMedal(ctx, p.cx, p.y - 48, 0.5, G.time);
      else drawMedal(ctx, p.cx + p.facing, p.y - 40 - Math.sin(G.time * 8) * 2, 1.1, G.time * 2);
    }
    if (p.state === 'webbed') drawWebWrap(ctx, p.cx + (p.webShake > 0 ? Math.sin(G.time * 70) * 2 : 0), p.y + p.h, p.w, p.h, G.time);
  }
  for (const pr of projectiles) {
    if (pr.kind === 'chunk') drawHeld(pr.tile, pr.x + 12, pr.y + 12, 24, pr.rot, A);
    else if (pr.kind === 'snow') drawSnowball(ctx, pr.x + 7, pr.y + 7, 7);
    else if (pr.kind === 'rock') drawRock(ctx, pr.x + 12, pr.y + 12, 1, pr.rot);
    else if (pr.kind === 'wave') drawShockwave(ctx, pr.x + pr.w / 2, pr.y + pr.h, G.time, pr.dir);
  }
  Mission.drawFront();
  drawParts(parts);
  if (G.revealT > 0) {
    const a = Math.min(1, G.revealT / 1.2);
    for (const it of items) {
      if (it.type !== 'medal' || !it.embedded || it.ghost) continue;
      if (Math.abs(it.x - p.cx) > 16 * T || Math.abs(it.y - p.cy) > 12 * T) continue;
      ctx.save(); ctx.globalAlpha = a * (0.55 + 0.35 * Math.sin(G.time * 8));
      drawMedal(ctx, it.x, it.y, 1.2, G.time);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -G.time * 20;
      ctx.beginPath(); ctx.arc(it.x, it.y, 30, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }
  }
  Mission.drawTop();
  if (p.superT <= 0 && theme.cave && p.state !== 'dead' && !Mission.dark()) {
    const lx = p.cx + p.facing * 9, ly = p.y - 6;
    const gl = ctx.createRadialGradient(lx, ly, 2, lx, ly, 96);
    gl.addColorStop(0, 'rgba(255,245,190,0.26)'); gl.addColorStop(1, 'rgba(255,245,190,0)');
    ctx.fillStyle = gl; circ(ctx, lx, ly, 96);
  }
  Mission.drawScreen(zoom);
  // 동굴 가장자리 어둡게
  if (theme.cave && !Mission.dark()) {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const W = view.cssW, H = view.cssH;
    const px = (p.cx - G.camX) * view.scale * zoom, py = (p.cy - G.camY) * view.scale * zoom;
    const vg = ctx.createRadialGradient(px, py, Math.min(W, H) * 0.3, px, py, Math.max(W, H) * 0.85);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
}

// ===================== 그리기: 화면 위 글씨 (HUD) =====================
function text(str, x, y, size, color, align, stroke) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.24); ctx.strokeStyle = stroke || '#2b1d14';
  ctx.strokeText(str, x, y); ctx.fillStyle = color || '#ffffff'; ctx.fillText(str, x, y);
}
function wrapLines(str, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = str.split(' '), lines = [];
  let cur = '';
  for (const w of words) {
    const tryL = cur ? cur + ' ' + w : w;
    if (ctx.measureText(tryL).width <= maxW || !cur) cur = tryL;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function speech(str, x, y, maxW) {
  const size = view.cssW < 560 ? 16 : 19;
  const lines = wrapLines(str, maxW, size);
  ctx.font = `${size}px ${FONT}`;
  const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width))) + 26;
  const lh = size * 1.3, h = lines.length * lh + 18;
  const bx = clamp(x - w / 2, 10 + safe.left, view.cssW - w - 10 - safe.right);
  let by = y - h - 14;
  if (by < 60 + safe.top) by = 60 + safe.top;
  ctx.fillStyle = 'rgba(43,29,20,0.35)'; rrect(ctx, bx + 3, by + 5, w, h, 14); ctx.fill();
  ctx.fillStyle = '#fff8e1'; rrect(ctx, bx, by, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 3; ctx.stroke();
  const tx = clamp(x, bx + 18, bx + w - 18);
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath(); ctx.moveTo(tx - 9, by + h - 1.5); ctx.lineTo(tx, by + h + 11); ctx.lineTo(tx + 9, by + h - 1.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tx - 9, by + h); ctx.lineTo(tx, by + h + 11); ctx.lineTo(tx + 9, by + h); ctx.stroke();
  ctx.fillStyle = '#2b1d14'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + 13, by + 9 + lh * (i + 0.5)));
  return { y: by, h: h + 12 };
}
function toScreen(wx, wy) { const z = G.zoom || 1; return [(wx - G.camX) * view.scale * z, (wy - G.camY) * view.scale * z]; }

function drawCompass() {
  if (G.compassT <= 0) return;
  const p = player;
  const targets = [];
  let best = null, bd = Infinity;
  for (const it of items) {
    if (it.type !== 'medal' || it.ghost || it.dead) continue;
    const d = Math.hypot(it.x - p.cx, it.y - p.cy);
    if (d < bd) { bd = d; best = it; }
  }
  if (!best) for (const q of quizRocks) {
    if (q.solved || !q.md || medalSaved(q.md)) continue;
    const qx = q.tx * T + T, qy = q.ty * T + T, d = Math.hypot(qx - p.cx, qy - p.cy);
    if (d < bd) { bd = d; best = { x: qx, y: qy }; }
  }
  if (best && medalCount(stage.key) < stage.medals) targets.push({ x: best.x, y: best.y, kind: 'medal' });
  const mt = Mission.compass();
  if (mt) targets.push({ x: mt.x, y: mt.y, kind: 'mission', icon: mt.icon });
  if (door && medalCount(stage.key) >= stage.need && missionOk()) targets.push({ x: door.x + door.w / 2, y: door.y + door.h / 2, kind: 'door' });
  const [px, py] = toScreen(p.cx, p.cy);
  const a = Math.min(1, G.compassT / 1.2);
  targets.forEach((tg, i) => {
    const ang = Math.atan2(tg.y - p.cy, tg.x - p.cx);
    if (Math.hypot(tg.x - p.cx, tg.y - p.cy) < 40) return;
    const r = 64 + i * 28 + Math.sin(G.uiTime * 6) * 4;
    const ax = px + Math.cos(ang) * r, ay = py + Math.sin(ang) * r;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(ax, ay); ctx.rotate(ang);
    ctx.fillStyle = tg.kind === 'medal' ? '#ffd23f' : tg.kind === 'mission' ? '#ff8c1a' : '#7bd88f'; ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-6, -13); ctx.lineTo(-1, 0); ctx.lineTo(-6, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = a;
    const ix = px + Math.cos(ang) * (r - 28), iy = py + Math.sin(ang) * (r - 28);
    if (tg.kind === 'medal') drawMedal(ctx, ix, iy, 0.6, G.uiTime * 2, 1, true);
    else if (tg.kind === 'mission') { ctx.fillStyle = 'rgba(43,29,20,0.7)'; circ(ctx, ix, iy, 13); drawMissionIcon(ctx, ix, iy, 0.75, tg.icon || stage.mission, G.uiTime); }
    else { ctx.fillStyle = '#7d4f28'; rrect(ctx, ix - 7, iy - 9, 14, 18, 4); ctx.fill(); ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  });
}

function drawHUD() {
  const W = view.cssW, H = view.cssH, p = player;
  const x0 = 14 + safe.left, y0 = 12 + safe.top;
  const big = W >= 700 ? 1.15 : W < 480 ? 0.85 : 1;
  const mh = maxHearts();
  for (let i = 0; i < mh; i++) {
    const hx = x0 + 18 * big + i * 34 * big, hy = y0 + 17 * big;
    const full = i < p.hearts;
    drawHeartShape(ctx, hx, hy, 1.32 * big * (full && p.hearts === 1 ? 1 + Math.sin(G.uiTime * 9) * 0.08 : 1), full ? '#ff4d6d' : 'rgba(40,20,20,0.45)');
  }
  const by = y0 + 50 * big;
  ctx.fillStyle = 'rgba(43,29,20,0.55)'; rrect(ctx, x0, by - 16 * big, 108 * big, 32 * big, 16 * big); ctx.fill();
  const hdt = Math.min(0.1, Math.max(0, G.uiTime - (G.hudT || G.uiTime))); G.hudT = G.uiTime;
  G.hudBump = Math.max(0, (G.hudBump || 0) - hdt);
  const bump = 1 + (G.hudBump > 0 ? Math.sin((G.hudBump / 0.2) * Math.PI) * 0.28 : 0);
  const hx = x0 + 19 * big, hy = by + 1;
  drawBanana(ctx, hx, hy, 1.45 * big * bump, -0.2);
  text(String(G.stageBananas), x0 + 40 * big, by + 1, 21 * big * (1 + (bump - 1) * 0.6), '#ffe066', 'left');
  if (G.fly && G.fly.length) {
    for (const f of G.fly) {
      f.t += hdt;
      if (f.t < 0) continue;
      const k = Math.min(1, f.t / f.dur), e = k * k;
      const fx = f.sx + (hx - f.sx) * e, fy = f.sy + (hy - f.sy) * e - Math.sin(k * Math.PI) * 50;
      drawBanana(ctx, fx, fy, 1.5 * big * (1 - 0.35 * k), f.rot + k * 4);
      if (k >= 1) { f.done = true; G.hudBump = 0.2; }
    }
    G.fly = G.fly.filter((f) => !f.done);
  }
  const sb = document.querySelector('.tb-super');
  const ready = hasSuper() && ((p.meter >= 1 && p.superT <= 0) || (p.superT > 0 && p.special));
  if (sb && sb.dataset.ready !== String(ready)) { sb.dataset.ready = String(ready); sb.classList.toggle('ready', ready); }
  if (hasSuper()) {
    const my = by + 32 * big, mw = 108 * big, mhh = 14 * big;
    ctx.fillStyle = 'rgba(43,29,20,0.55)'; rrect(ctx, x0, my - mhh / 2, mw, mhh, mhh / 2); ctx.fill();
    const k = p.superT > 0 ? p.superT / superTime() : p.meter;
    const full = p.superT <= 0 && p.meter >= 1;
    ctx.fillStyle = p.superT > 0 ? `hsl(${(G.uiTime * 200) % 360},90%,62%)` : full ? (Math.floor(G.uiTime * 6) % 2 ? '#fff3a0' : '#ffd23f') : '#ffd23f';
    if (k > 0) { rrect(ctx, x0 + 2, my - mhh / 2 + 2, Math.max(mhh - 4, (mw - 4) * k), mhh - 4, (mhh - 4) / 2); ctx.fill(); }
    ctx.save(); ctx.translate(x0 + mw + 12 * big, my); starPath(ctx, 10 * big, 4.5 * big, 5);
    ctx.fillStyle = full || p.superT > 0 ? '#ffd23f' : 'rgba(255,255,255,0.4)'; ctx.fill(); ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    if (full && Input.device !== 'touch') text(`${labels().super} 슈퍼!`, x0 + mw + 28 * big, my, 14 * big, '#ffe066', 'left');
    else if (p.superT > 0 && p.special && Input.device !== 'touch') text(`${labels().super} 충격파!`, x0 + mw + 28 * big, my, 14 * big, '#ffe066', 'left');
  }
  if (stage.medals) {
    const arr = Save.data.medals[stage.key];
    const nm = stage.medals;
    const gw = 30 * big;
    const half = ((nm - 1) * gw) / 2 + gw * 0.75;
    const heartsRight = x0 + mh * 34 * big + 6;
    const gcx = Math.max(W / 2, heartsRight + half);
    const gx = gcx - ((nm - 1) * gw) / 2, gy = y0 + 18 * big;
    ctx.fillStyle = 'rgba(43,29,20,0.55)'; rrect(ctx, gx - gw * 0.75, gy - 18 * big, gw * (nm - 1) + gw * 1.5, 36 * big, 18 * big); ctx.fill();
    for (let i = 0; i < nm; i++) {
      const cx = gx + i * gw;
      if (arr[i]) drawMedal(ctx, cx, gy + 2, 0.62 * big, G.uiTime * 2 + i, 1, true);
      else {
        ctx.save(); ctx.globalAlpha = i < stage.need ? 0.6 : 0.3;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx, gy + 4, 7 * big, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 5 * big, gy - 9 * big); ctx.lineTo(cx - 1 * big, gy - 2 * big); ctx.moveTo(cx + 5 * big, gy - 9 * big); ctx.lineTo(cx + 1 * big, gy - 2 * big); ctx.stroke();
        ctx.restore();
      }
    }
    const n = medalCount(stage.key), mOk = missionOk();
    const msg = n >= stage.need ? (mOk ? '문이 열렸어요!' : '금메달 OK! 이제 미션!') : `금메달 ${stage.need}개${stage.mission ? ' + 미션' : ''}이면 문이 열려요`;
    text(msg, gcx, gy + 31 * big, 14 * big, n >= stage.need && mOk ? '#ffe066' : '#ffffff');
    Mission.drawHud(W, H, big, x0, y0);
  }
  if (boss) {
    const bw = Math.min(340, W * 0.52), bx = W / 2 - bw / 2, byy = y0 + 14;
    ctx.fillStyle = 'rgba(43,29,20,0.65)'; rrect(ctx, bx - 4, byy - 4, bw + 8, 22, 11); ctx.fill();
    ctx.fillStyle = '#3a5a32'; rrect(ctx, bx, byy, bw, 14, 7); ctx.fill();
    if (boss.hp > 0) { ctx.fillStyle = boss.hp > 10 ? '#7bd88f' : boss.hp > 5 ? '#ffb347' : '#ff4f6d'; rrect(ctx, bx, byy, bw * (boss.hp / boss.maxHp), 14, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(43,29,20,0.8)'; ctx.fillRect(bx + bw / 3 - 1, byy, 2, 14); ctx.fillRect(bx + (bw * 2) / 3 - 1, byy, 2, 14);
    text('티라노 대왕', W / 2, byy + 34, 15, '#ffffff');
  }
  if (p.superT > 0 && p.combo > 0) {
    const sc = 1 + G.comboPulse * 2;
    ctx.save(); ctx.translate(W - 110 - safe.right, 96 + safe.top); ctx.scale(sc, sc); ctx.rotate(-0.06);
    text(`쾅쾅 콤보 ${p.combo}`, 0, 0, 22, `hsl(${(G.uiTime * 240) % 360},95%,65%)`);
    ctx.restore();
  }
  drawCompass();
  let talk = null;
  if (G.activeSign && G.activeSign.text) {
    const [sx, sy] = toScreen(G.activeSign.x + T / 2, G.activeSign.y - 10);
    talk = speech(fill(G.activeSign.text), sx, sy, Math.min(340, W * 0.6));
  } else if (G.bubble) {
    const [sx, sy] = toScreen(G.bubble.x, G.bubble.y);
    talk = speech(G.bubble.text, sx, sy, Math.min(320, W * 0.6));
  }
  if (G.banner) {
    const b = G.banner;
    const kk = clamp(Math.min(1, b.t / 0.25, (b.dur - b.t) / 0.3), 0, 1);
    ctx.save(); ctx.globalAlpha = kk;
    let sz = W < 560 || H < 460 ? 30 : 40;
    ctx.font = `${sz}px ${FONT}`;
    let tw = ctx.measureText(b.text).width + 14;
    // 위쪽 금메달 줄 아래에 두고, 오른쪽 위 미션 판과 겹치면 글자를 줄이거나 판 아래로 내려요
    let top = 12 + safe.top + 58 * big;
    let want = Math.max(H * 0.3, top + sz * 0.62);
    if (stage.mission) {
      const px = W - Math.max(16, safe.right) - 12 - Math.round(178 * big);
      const pb = Math.max(10, safe.top) + 64 + Math.round(50 * big) + 40;
      if (want - sz * 0.62 < pb && W / 2 + tw / 2 > px) {
        const fit = Math.max(22, Math.floor((sz * 2 * (px - W / 2)) / tw));
        if (fit < sz) { tw *= fit / sz; sz = fit; }
        if (W / 2 + tw / 2 > px) top = pb;
        want = Math.max(H * 0.3, top + sz * 0.62);
      }
    }
    const up = sz * 0.62, down = b.sub ? sz * 1.32 : sz * 0.62;
    // 말풍선과 겹치면 큰 글자를 말풍선 위나 아래로 비켜 줘요
    if (talk && want - up < talk.y + talk.h + 8 && want + down > talk.y - 8) {
      const above = talk.y - 12 - down;
      want = above - up >= top ? above : Math.min(H - down - 20, talk.y + talk.h + 12 + up);
    }
    G.bannerY = G.bannerY == null || b.t < 0.05 ? want : G.bannerY + (want - G.bannerY) * Math.min(1, hdt * 12);
    const yy = G.bannerY - (1 - kk) * 20;
    text(b.text, W / 2, yy, sz, b.color);
    if (b.sub) text(b.sub, W / 2, yy + sz * 0.95, Math.max(14, sz * 0.5), '#ffffff');
    ctx.restore();
  }
  if (G.state === 'play' && Input.device === 'keyboard' && G.stageT < 45 && !G.banner && !G.activeSign && !touchVisible()) {
    const L2 = labels();
    const bits = [`${L2.move} 이동`, `${L2.jump} 점프`, `${L2.punch} 펀치`, '↓+Z 파기', '↑ 사다리', `${L2.clap} 짝짝`];
    if (hasGrab()) bits.push(`${L2.grab} 잡기`);
    if (hasSuper()) bits.push(`${L2.super} 슈퍼`);
    const str = bits.join('  ·  ');
    ctx.font = `15px ${FONT}`;
    const tw = ctx.measureText(str).width + 28;
    ctx.globalAlpha = clamp((45 - G.stageT) / 3, 0, 1) * 0.92;
    ctx.fillStyle = 'rgba(43,29,20,0.7)'; rrect(ctx, W / 2 - tw / 2, H - 44 - safe.bottom, tw, 30, 15); ctx.fill();
    ctx.fillStyle = '#fff8e1'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, W / 2, H - 29 - safe.bottom);
    ctx.globalAlpha = 1;
  }
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, G.flash)})`; ctx.fillRect(0, 0, W, H); }
  if (G.fade > 0) { ctx.fillStyle = `rgba(20,12,8,${clamp(G.fade, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
}

// ===================== 그리기: 메뉴 장면 =====================
const menu = { camX: 0, punchT: 0, blockT: 0, blockOn: true, parts: [], next: 1.2, pop: 0, burst: false };
function updateMenu(dt) {
  menu.camX += dt * 14;
  menu.next -= dt;
  if (menu.next <= 0) {
    if (menu.blockOn) { menu.punchT = 0.18; menu.blockOn = false; menu.blockT = 0.9; menu.burst = true; menu.next = 1.6; }
    else menu.next = 0.3;
  }
  menu.punchT = Math.max(0, menu.punchT - dt);
  if (!menu.blockOn) { menu.blockT -= dt; if (menu.blockT <= 0) { menu.blockOn = true; menu.pop = 0.25; } }
  if (menu.pop > 0) menu.pop -= dt;
  for (const p of menu.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; if (p.k === 'chunk') p.rot += p.vr * dt; }
  menu.parts = menu.parts.filter((p) => p.life > 0);
}
function renderMenu() {
  const W = view.cssW, H = view.cssH, dpr = view.dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (G.state === 'story') { drawStoryScene(ctx, STORY[G.storyIdx].scene, W, H, G.uiTime); return; }
  if (G.state === 'ending') { drawStoryScene(ctx, 'ending', W, H, G.uiTime); return; }
  const sc = clamp(Math.min(W, H) / 300, 0.9, 3);
  const vw = W / sc, vh = H / sc;
  const groundY = Math.round(vh * 0.8 / T) * T;
  const P = Math.ceil(T * sc * dpr);
  if (!menuAtlas || menuAtlas.P !== P) menuAtlas = buildAtlas('jungle', P);
  ctx.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
  drawBackground(ctx, THEMES.jungle, menu.camX, 0, vw, vh, G.uiTime, groundY);
  const off = menu.camX % T;
  for (let x = -T; x < vw + T; x += T) {
    for (let y = groundY; y < vh + T; y += T) {
      const id = y === groundY ? TILE.SOFT_TOP : TILE.SOFT;
      const v = hash2(Math.floor((x + menu.camX) / T), y / T) & 3;
      ctx.drawImage(menuAtlas.tiles[id][v], x - off, y, T, T);
      if (y === groundY) ctx.drawImage(menuAtlas.top[v], x - off, y - 8, T, 20);
    }
  }
  const portrait = H > W * 1.05;
  const cxm = portrait ? vw * 0.5 : vw * 0.74;
  const mx = cxm - 18, bx = cxm + 12;
  if (!portrait && vw > 360) {
    drawPedestal(ctx, cxm + 72, groundY, 0.8);
    drawGreatMedal(ctx, cxm + 72, groundY - 46, 0.42, G.uiTime);
  }
  if (menu.burst) {
    menu.burst = false;
    for (let i = 0; i < 9; i++) menu.parts.push({ k: 'chunk', x: bx + 16, y: groundY - 16, vx: rand(-60, 220), vy: rand(-380, -160), life: 1, max: 1, size: rand(3, 6), color: pick([THEMES.jungle.soft.base, '#ffd93b']), rot: 0, vr: rand(-10, 10) });
    for (let i = 0; i < 3; i++) menu.parts.push({ k: 'banana', x: bx + 16, y: groundY - 16, vx: rand(20, 160), vy: rand(-420, -260), life: 1.3, max: 1.3, rot: rand(0, 6) });
    if (Sound.ready && G.state === 'title') Sound.sfx('breakSoft');
  }
  if (menu.blockOn) {
    const k = menu.pop > 0 ? 1 - menu.pop / 0.25 : 1;
    ctx.save(); ctx.translate(bx + 16, groundY - 16); ctx.scale(k, k);
    ctx.drawImage(menuAtlas.tiles[TILE.BANANA][1], -16, -16, 32, 32); ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ell(ctx, mx, groundY + 1, 15, 3.5);
  drawMoongchi(ctx, mx, groundY, { facing: 1, pose: menu.punchT > 0 ? 'punchF' : 'idle', t: G.uiTime, costume: Save.data.costume, scale: 1 });
  for (const p of menu.parts) {
    ctx.globalAlpha = clamp(p.life / p.max * 2, 0, 1);
    if (p.k === 'banana') drawBanana(ctx, p.x, p.y, 1.4, p.rot + p.life * 6);
    else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vg = ctx.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(20,12,30,0.0)'); vg.addColorStop(1, 'rgba(20,12,30,0.25)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if ((G.state === 'play' || G.state === 'pause' || G.state === 'clear' || G.state === 'mini') && L && player) {
    drawWorld();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    drawHUD();
  } else renderMenu();
}

// ===================== 반복 =====================
let last = performance.now(), acc = 0;
function step(dt) {
  sfxStep.clear();
  if (Input.state.pause.pressed) { pauseGame(); return; }
  if (G.transform) {
    G.time += dt; updateTransform(dt); updateCamera(dt);
    if (G.fadeDir < 0) { G.fade = Math.max(0, G.fade - dt * 2.5); if (G.fade <= 0) G.fadeDir = 0; }
    return;
  }
  G.time += dt; G.stageT += dt;
  if (G.hitstop > 0) { G.hitstop -= dt; updateParts(dt * 0.25); return; }
  updatePlayer(dt);
  if (G.state !== 'play') return;
  updateEnemies(dt);
  if (boss) updateBoss(dt);
  if (G.state !== 'play') return;
  updateProjectiles(dt);
  updateItems(dt);
  updateBooms(dt);
  updateObjects(dt);
  Mission.update(dt);
  if (G.state !== 'play') return;
  updateMarks(dt);
  updateNumPuzzles(dt);
  updateAmbient(dt);
  updateParts(dt);
  updateCamera(dt);
  updateHints(dt);
  G.shake = Math.max(0, G.shake - dt * 32);
  G.flash = Math.max(0, G.flash - dt * 2.2);
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
  Input.readPad();
  G.uiTime += dt;
  if (G.state === 'play') {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) { Input.poll(); step(STEP); acc -= STEP; n++; if (G.state !== 'play') break; }
    if (n >= 5) acc = 0;
  } else {
    acc = 0; Input.poll();
    if (G.state === 'pause' && Input.state.pause.pressed) resumeGame();
    if (G.state === 'clear' && L) {
      G.time += dt;
      if (Math.random() < dt * 14) {
        addPart({ k: 'chunk', x: cam.x + rand(0, view.w), y: cam.y - 10, vx: rand(-40, 40), vy: rand(-60, 40),
          life: 1.6, max: 1.6, size: rand(4, 8), color: pick(['#ff4d6d', '#ffd23f', '#4fc3f7', '#7bd88f', '#c77dff']), rot: rand(0, 6), vr: rand(-8, 8) });
      }
      updateParts(dt);
    }
    if (G.state === 'mini' && L) G.time += dt * 0.25;
    updateMenu(dt);
  }
  try { render(); } catch (e) { if (!frame.warned) { frame.warned = true; console.error(e); } }
}
function startLoop() { requestAnimationFrame((t) => { last = t; frame(t); }); }
