// 그림: 블록 무늬, 뭉치, 적, 아이템, 배경을 모두 캔버스 코드로 그려요.
'use strict';

const T = 32; // 블록 한 칸 크기 (게임 세계 픽셀)

const TILE = {
  AIR: 0, BEDROCK: 1, SOFT: 2, SOFT_TOP: 3, MEDIUM: 4, HARD: 5, BANANA: 6, CRYSTAL: 7,
  BOOM: 8, CRATE: 9, PLATFORM: 10, LAVA: 11, SPIKE: 12, GLASS: 13,
  METAL: 14, GATE: 15, LADDER: 16, BOUNCE: 17, QUIZ: 18, NUMBLK: 19, CAGE: 20,
};
// 둥근 모서리로 그리는 자연 블록
const ROUND_TILES = new Set([TILE.SOFT, TILE.SOFT_TOP, TILE.MEDIUM, TILE.HARD, TILE.BANANA, TILE.CRYSTAL, TILE.BEDROCK]);

const THEMES = {
  jungle: {
    key: 'jungle', art: 'jungle', sky: true,
    bgTop: '#6fc8f5', bgBot: '#d4f3ff', far: '#a5dca0', farDark: '#6cc070', tree: '#3f9e55', treeDark: '#2f7d44',
    soft: { base: '#9c6839', dark: '#7a4f2b', light: '#bb8550', speck: '#6b4423' },
    top: { base: '#5cc94a', dark: '#3a9b37', light: '#8be06d' },
    medium: { base: '#9aa4ad', dark: '#76808a', light: '#c6ced5' },
    hard: { base: '#5d6571', dark: '#424852', light: '#808a97', accent: '#6cb46a' },
    wall: { base: '#553a23', dark: '#45301c', light: '#64462b' },
    bedrock: { base: '#3a3440', dark: '#27222c', light: '#4e4757' },
    crystal: ['#b77bff', '#f1d4ff', '#7b3fd0'],
    outline: 'rgba(35,20,8,0.62)', platform: '#b07a42', spike: '#c8d0d8', ladder: 'vine',
  },
  mushroom: {
    key: 'mushroom', art: 'mushroom', cave: true,
    bgTop: '#163444', bgBot: '#2a1640', far: '#24515f', farDark: '#3b2a5c', glowDot: '#8ff7d3',
    soft: { base: '#3e5a4f', dark: '#2e463d', light: '#557564', speck: '#26392f' },
    top: { base: '#7be3b5', dark: '#45b388', light: '#c4ffe6' },
    medium: { base: '#b062d6', dark: '#8441a8', light: '#d79bf0' },
    hard: { base: '#6b4a3a', dark: '#4e3428', light: '#8a6450', accent: '#9fd66b' },
    wall: { base: '#22332c', dark: '#192620', light: '#2c4239' },
    bedrock: { base: '#2b2f3a', dark: '#1c1f27', light: '#3a4050' },
    crystal: ['#8ff7d3', '#e8fff7', '#3fb894'],
    outline: 'rgba(8,18,14,0.62)', platform: '#e05a8a', spike: '#c9d3dc', ladder: 'vine',
  },
  sand: {
    key: 'sand', art: 'sand', cave: true,
    bgTop: '#d9995a', bgBot: '#7a4120', far: '#b8723a', farDark: '#93552a',
    soft: { base: '#eec67a', dark: '#d6aa5c', light: '#fbe2a6', speck: '#c99a4c' },
    top: { base: '#ffe7b0', dark: '#e6c37e', light: '#fff5d8' },
    medium: { base: '#d98d4a', dark: '#b8703a', light: '#f0ad6d' },
    hard: { base: '#a5442b', dark: '#7e301d', light: '#c8644a', accent: '#e2805f' },
    wall: { base: '#80502a', dark: '#6a4021', light: '#8f5c33' },
    bedrock: { base: '#4a3226', dark: '#33221a', light: '#5d4033' },
    crystal: ['#4fd1c5', '#c6fff9', '#1f8f86'],
    outline: 'rgba(70,30,10,0.55)', platform: '#a46b3a', spike: '#e8d8c0', ladder: 'rope',
  },
  dino: {
    key: 'dino', art: 'dino', cave: true,
    bgTop: '#d8b27c', bgBot: '#6f4626', far: '#b98a55', farDark: '#9a6b3e', bone: '#f3e6cc',
    soft: { base: '#d1a66b', dark: '#b88b52', light: '#e6c38d', speck: '#a87b45' },
    top: { base: '#b5c46a', dark: '#8a9a48', light: '#d9e69a' },
    medium: { base: '#b97f45', dark: '#965f2e', light: '#d9a066' },
    hard: { base: '#7d6450', dark: '#5e4838', light: '#9c8068', accent: '#c9b28f' },
    wall: { base: '#7a5534', dark: '#634328', light: '#8a6440' },
    bedrock: { base: '#4a382a', dark: '#33261c', light: '#5d4736' },
    crystal: ['#f3e6cc', '#ffffff', '#b89e78'],
    outline: 'rgba(60,30,10,0.55)', platform: '#9a6a3a', spike: '#e8dcc8', ladder: 'rope',
  },
  ice: {
    key: 'ice', art: 'ice', cave: true, slippery: true,
    bgTop: '#c9ecff', bgBot: '#5b9fd6', far: '#9fd0f2', farDark: '#76b0de',
    soft: { base: '#f2f9ff', dark: '#d3e6f5', light: '#ffffff', speck: '#c3dcef' },
    top: { base: '#ffffff', dark: '#d9ecfa', light: '#ffffff' },
    medium: { base: '#8fd6f0', dark: '#5fb5da', light: '#d9f6ff' },
    hard: { base: '#3f5f8c', dark: '#2d466c', light: '#5a7fb0', accent: '#a9d8ff' },
    wall: { base: '#4b6f96', dark: '#3b5b80', light: '#5a7fa8' },
    bedrock: { base: '#2c3a52', dark: '#1e283a', light: '#3c4d6a' },
    crystal: ['#7fd3ff', '#ffffff', '#3d8fd0'],
    outline: 'rgba(20,40,80,0.5)', platform: '#a07850', spike: '#dff6ff', ladder: 'ice',
  },
  candy: {
    key: 'candy', art: 'candy', cave: true,
    bgTop: '#ffd1ec', bgBot: '#a983e0', far: '#ffb3dc', farDark: '#d79bf0',
    soft: { base: '#e2b07a', dark: '#c8925c', light: '#f2cd9c', speck: '#6b3e26' },
    top: { base: '#ff9ccf', dark: '#ff6fb5', light: '#ffd6ec' },
    medium: { base: '#ff8fc0', dark: '#e0609d', light: '#ffe1ee' },
    hard: { base: '#6b3e26', dark: '#4e2c1a', light: '#8a5638', accent: '#b07a52' },
    wall: { base: '#c98fae', dark: '#b07a96', light: '#d9a3c0' },
    bedrock: { base: '#5a3a52', dark: '#3e2638', light: '#6e4a66' },
    crystal: ['#a0e7ff', '#ffffff', '#ff9ccf'],
    outline: 'rgba(90,30,60,0.5)', platform: '#f2c27a', spike: '#ffffff', ladder: 'cane',
  },
  lava: {
    key: 'lava', art: 'lava', cave: true,
    bgTop: '#3a1420', bgBot: '#140709', far: '#2e1118', farDark: '#200b10', glow: '#ff5a1f',
    soft: { base: '#5b4a47', dark: '#463735', light: '#6f5d59', speck: '#3a2c2a' },
    top: { base: '#7a6660', dark: '#5d4c48', light: '#ff8c42' },
    medium: { base: '#3d2b2b', dark: '#2b1d1d', light: '#55403f', accent: '#ff7a2a' },
    hard: { base: '#2a1f3d', dark: '#1a1328', light: '#4b3a6e', accent: '#8f7fd0' },
    wall: { base: '#2a1719', dark: '#1f1012', light: '#351d20' },
    bedrock: { base: '#1b1418', dark: '#120d10', light: '#2a2026' },
    crystal: ['#ff9f43', '#fff1c1', '#d1611a'],
    outline: 'rgba(0,0,0,0.62)', platform: '#6b5048', spike: '#9a8f8c', ladder: 'metal',
  },
  boss: {
    key: 'boss', art: 'boss', cave: true,
    bgTop: '#2a1b40', bgBot: '#0f0a18', far: '#231636', farDark: '#180f26', glow: '#ff5a1f',
    soft: { base: '#5b4a47', dark: '#463735', light: '#6f5d59', speck: '#3a2c2a' },
    top: { base: '#7a6660', dark: '#5d4c48', light: '#ff8c42' },
    medium: { base: '#3d2b2b', dark: '#2b1d1d', light: '#55403f', accent: '#ff7a2a' },
    hard: { base: '#2a1f3d', dark: '#1a1328', light: '#4b3a6e', accent: '#8f7fd0' },
    wall: { base: '#2a1d3a', dark: '#1f142c', light: '#352646' },
    bedrock: { base: '#3a3152', dark: '#272038', light: '#4d4270' },
    crystal: ['#ff9f43', '#fff1c1', '#d1611a'],
    outline: 'rgba(0,0,0,0.6)', platform: '#8a6a4a', spike: '#9a8f8c', ladder: 'metal',
  },
};

// ---------- 작은 도우미 ----------
function rng32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
function ell(g, x, y, rx, ry, rot) {
  g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, Math.PI * 2); g.fill();
}
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.01, r), 0, Math.PI * 2); g.fill(); }
function rrect(g, x, y, w, h, r) {
  g.beginPath();
  if (g.roundRect) { g.roundRect(x, y, w, h, r); return; }
  r = Math.min(r, w / 2, h / 2);
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function poly(g, pts) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fill();
}
function roundPath(g, x, y, w, h, tl, tr, br, bl) {
  g.beginPath();
  g.moveTo(x + tl, y);
  g.lineTo(x + w - tr, y);
  if (tr) g.arc(x + w - tr, y + tr, tr, -Math.PI / 2, 0); else g.lineTo(x + w, y);
  g.lineTo(x + w, y + h - br);
  if (br) g.arc(x + w - br, y + h - br, br, 0, Math.PI / 2); else g.lineTo(x + w, y + h);
  g.lineTo(x + bl, y + h);
  if (bl) g.arc(x + bl, y + h - bl, bl, Math.PI / 2, Math.PI); else g.lineTo(x, y + h);
  g.lineTo(x, y + tl);
  if (tl) g.arc(x + tl, y + tl, tl, Math.PI, Math.PI * 1.5); else g.lineTo(x, y);
  g.closePath();
}
function starPath(g, r1, r2, n) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const r = i % 2 === 0 ? r1 : r2;
    if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r); else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}

// ---------- 바나나 / 하트 ----------
function drawBananaShape(g, x, y, s, rot, outline) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
  g.beginPath();
  g.moveTo(-8.5, -3.5);
  g.quadraticCurveTo(-1, 10, 9.5, -4.5);
  g.quadraticCurveTo(0.5, 3.5, -8.5, -3.5);
  g.closePath();
  g.fillStyle = '#ffd93b'; g.fill();
  g.lineWidth = 1.3; g.strokeStyle = outline || '#b9850f'; g.stroke();
  g.beginPath(); g.moveTo(-5, -0.5); g.quadraticCurveTo(0, 4.4, 6, -1.6);
  g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 1.1; g.stroke();
  g.fillStyle = '#6b4a1c'; circ(g, -8.7, -3.7, 1.3); circ(g, 9.7, -4.7, 1.1);
  g.restore();
}
function drawHeartShape(g, x, y, s, color) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath();
  g.moveTo(0, 9);
  g.bezierCurveTo(-13, 0, -9, -11, 0, -5);
  g.bezierCurveTo(9, -11, 13, 0, 0, 9);
  g.closePath();
  g.fillStyle = color || '#ff4d6d'; g.fill();
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(90,10,30,0.7)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.7)'; ell(g, -4.5, -3.5, 2.2, 1.6, -0.6);
  g.restore();
}
function drawBanana(ctx, x, y, s, rot) { drawBananaShape(ctx, x, y, s, rot); }
function drawBunch(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 3) * 0.08);
  drawBananaShape(ctx, -3, 2, 1, -0.9);
  drawBananaShape(ctx, 3, 2, 1, 1.05);
  drawBananaShape(ctx, 0, 4, 1.05, 0.05);
  ctx.fillStyle = '#5b8f2e'; rrect(ctx, -2, -9, 4, 6, 2); ctx.fill();
  ctx.restore();
}
function drawHeartItem(ctx, x, y, s, t) { drawHeartShape(ctx, x, y, s * (1 + Math.sin(t * 5) * 0.06)); }

function drawCrown(g, x, y, w, h, gem) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#ffcc33'; g.strokeStyle = '#a8740a'; g.lineWidth = Math.max(1, w * 0.08); g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-w / 2, h * 0.5); g.lineTo(-w / 2, -h * 0.35); g.lineTo(-w * 0.22, h * 0.05); g.lineTo(0, -h * 0.5);
  g.lineTo(w * 0.22, h * 0.05); g.lineTo(w / 2, -h * 0.35); g.lineTo(w / 2, h * 0.5); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = gem || '#ff4d6d'; circ(g, 0, h * 0.18, w * 0.11);
  g.fillStyle = '#4fc3f7'; circ(g, -w * 0.3, h * 0.25, w * 0.07); circ(g, w * 0.3, h * 0.25, w * 0.07);
  g.fillStyle = 'rgba(255,255,255,0.85)'; circ(g, -w / 2, -h * 0.35, w * 0.06); circ(g, 0, -h * 0.5, w * 0.06); circ(g, w / 2, -h * 0.35, w * 0.06);
  g.restore();
}

// 왕바나나: 왕관을 쓴 커다란 바나나 (얼굴도 있어요)
function drawKingBanana(ctx, x, y, s, t, alpha, noGlow, cracks) {
  ctx.save(); ctx.translate(x, y);
  if (alpha !== undefined) ctx.globalAlpha *= alpha;
  if (!noGlow) {
    const gl = ctx.createRadialGradient(0, 0, 3, 0, 0, 30 * s);
    gl.addColorStop(0, 'rgba(255,230,90,0.65)'); gl.addColorStop(1, 'rgba(255,230,90,0)');
    ctx.fillStyle = gl; circ(ctx, 0, 0, 30 * s);
  }
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 2.4) * 0.12);
  drawBananaShape(ctx, 0, 3, 1.9, -0.12, '#a8740a');
  if (cracks) {
    // 펀치 맞은 만큼 금이 가요
    ctx.strokeStyle = 'rgba(110,62,4,0.9)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const C = [[[-12, -1], [-9, 2], [-11, 5], [-8, 8]], [[9, -2], [11, 2], [8, 4], [10, 8]], [[-2, 7], [0, 9], [-3, 11], [0, 13]]];
    for (let i = 0; i < Math.min(3, cracks); i++) { ctx.beginPath(); C[i].forEach(([cx, cy], k) => (k ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy))); ctx.stroke(); }
  }
  // 얼굴
  ctx.fillStyle = '#3a2410';
  circ(ctx, -3.6, 2.4, 1.35); circ(ctx, 3, 1.6, 1.35);
  ctx.fillStyle = '#ffffff'; circ(ctx, -3.2, 2, 0.45); circ(ctx, 3.4, 1.2, 0.45);
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-0.2, 4.4, 2.2, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,0.55)'; ell(ctx, -6, 5, 1.6, 1); ell(ctx, 5.5, 4, 1.6, 1);
  drawCrown(ctx, 0.5, -7.5, 13, 9);
  // 반짝
  const tw = (Math.sin(t * 5) + 1) / 2;
  ctx.save(); ctx.translate(11, -10); ctx.rotate(t); ctx.globalAlpha *= tw;
  starPath(ctx, 3.4, 1.2, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
  ctx.restore();
}

// 대왕바나나: 바나나 정글의 보물
function drawGreatBanana(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y);
  const R = 70 * s;
  ctx.save(); ctx.rotate(t * 0.4);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = i % 2 ? 'rgba(255,240,150,0.28)' : 'rgba(255,200,80,0.2)';
    poly(ctx, [[0, 0], [R * 0.16, -R], [-R * 0.16, -R]]);
  }
  ctx.restore();
  const gl = ctx.createRadialGradient(0, 0, 4, 0, 0, R * 0.8);
  gl.addColorStop(0, 'rgba(255,240,140,0.8)'); gl.addColorStop(1, 'rgba(255,220,80,0)');
  ctx.fillStyle = gl; circ(ctx, 0, 0, R * 0.8);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 1.6) * 0.06);
  drawBananaShape(ctx, 0, 6, 4.2, -0.15, '#8a5a06');
  ctx.fillStyle = '#3a2410';
  circ(ctx, -8, 5, 2.6); circ(ctx, 6, 3, 2.6);
  ctx.fillStyle = '#ffffff'; circ(ctx, -7.2, 4.2, 0.9); circ(ctx, 6.8, 2.2, 0.9);
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-1, 9, 4.5, 0.3, Math.PI - 0.3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,140,0.5)'; ell(ctx, -13, 10, 3, 1.8); ell(ctx, 11, 8, 3, 1.8);
  drawCrown(ctx, 1, -17, 26, 17, '#ff2f6d');
  for (let i = 0; i < 5; i++) {
    const a = t * 1.3 + i * 1.26, r = 30 + Math.sin(t * 3 + i) * 3;
    ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r * 0.7); ctx.rotate(a * 2);
    starPath(ctx, 3.2, 1.2, 4); ctx.fillStyle = '#fffbe0'; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

// ---------- 블록 무늬 ----------
function drawSoftBase(g, c, r, th) {
  g.fillStyle = c.base; g.fillRect(0, 0, 32, 32);
  // 흙이 쌓인 결
  g.fillStyle = c.dark; g.globalAlpha = 0.16;
  for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(16, 7 + k * 14 + r() * 4, 21, 2 + r() * 1.2, (r() - 0.5) * 0.25, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 7; i++) {
    g.fillStyle = r() < 0.5 ? c.dark : c.speck;
    ell(g, r() * 28 + 2, r() * 28 + 2, 1.2 + r() * 1.8, 0.8 + r() * 1.2);
  }
  g.fillStyle = c.light;
  for (let i = 0; i < 4; i++) ell(g, r() * 28 + 2, r() * 28 + 2, 0.9 + r() * 1.3, 0.7 + r());
  // 흙 속 조약돌 (그림자 + 반짝)
  const np = r() < 0.55 ? 1 : 2;
  for (let k = 0; k < np; k++) {
    const px = 6 + r() * 20, py = 6 + r() * 20, pr = 1.7 + r() * 1.5;
    g.fillStyle = 'rgba(0,0,0,0.22)'; ell(g, px + 0.7, py + 1, pr * 1.25, pr * 0.95);
    g.fillStyle = c.light; ell(g, px, py, pr * 1.2, pr * 0.9);
    g.fillStyle = 'rgba(255,255,255,0.42)'; ell(g, px - pr * 0.35, py - pr * 0.35, pr * 0.45, pr * 0.3);
  }
  if (th && th.art === 'jungle' && r() < 0.4) {
    g.strokeStyle = 'rgba(70,40,15,0.5)'; g.lineWidth = 1.1; g.lineCap = 'round';
    const x = 5 + r() * 22;
    g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 4 - r() * 8, 7, x + 3 - r() * 6, 13); g.stroke();
  }
  if (th && th.art === 'candy') {
    g.fillStyle = '#5b3420';
    for (let i = 0; i < 3; i++) { rrect(g, 4 + r() * 22, 4 + r() * 22, 3.5, 3, 1.2); g.fill(); }
  }
  if (th && th.art === 'mushroom') {
    g.fillStyle = 'rgba(143,247,211,0.35)';
    for (let i = 0; i < 2; i++) circ(g, 4 + r() * 24, 4 + r() * 24, 1.2);
  }
}

function drawCrystalArt(g, th, r) {
  const [mid, hi, lo] = th.crystal;
  if (th.art === 'dino') {
    drawSoftBase(g, th.soft, r, th);
    g.fillStyle = 'rgba(0,0,0,0.12)'; rrect(g, 2, 2, 28, 28, 6); g.fill();
    g.strokeStyle = '#7a5a36'; g.lineWidth = 1.2;
    g.fillStyle = mid;
    const bone = (x1, y1, x2, y2) => {
      g.save(); g.lineCap = 'round'; g.strokeStyle = mid; g.lineWidth = 4.2;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
      circ(g, x1 - 1.4, y1 - 1, 2.2); circ(g, x1 + 1.2, y1 + 1.4, 2.2);
      circ(g, x2 - 1.2, y2 - 1.4, 2.2); circ(g, x2 + 1.4, y2 + 1, 2.2);
    };
    bone(7, 23, 24, 9); bone(9, 9, 15, 15);
    g.fillStyle = hi; circ(g, 22, 24, 3.4); g.fillStyle = lo; circ(g, 22.8, 24.4, 1.4);
    return;
  }
  if (th.art === 'mushroom') {
    g.fillStyle = th.soft.base; g.fillRect(0, 0, 32, 32);
    const shrooms = [[9, 30, 6, 13], [20, 30, 8, 18], [27, 30, 5, 10]];
    for (const [x, y, w, h] of shrooms) {
      g.fillStyle = '#e8fff7'; g.fillRect(x - w * 0.18, y - h * 0.65, w * 0.36, h * 0.65);
      g.fillStyle = mid; g.beginPath(); g.ellipse(x, y - h * 0.62, w * 0.7, h * 0.42, 0, Math.PI, 0); g.fill();
      g.fillStyle = hi; circ(g, x - w * 0.25, y - h * 0.78, 1.1); circ(g, x + w * 0.2, y - h * 0.72, 0.9);
    }
    return;
  }
  g.fillStyle = th.medium.dark; g.fillRect(0, 0, 32, 32);
  g.fillStyle = th.medium.base; g.globalAlpha = 0.6; rrect(g, 1, 1, 30, 30, 4); g.fill(); g.globalAlpha = 1;
  const shards = [[8, 31, 7, 22, -0.28], [17, 31, 8, 27, 0.04], [25.5, 31, 6, 17, 0.32]];
  for (const [x, y, w, h, a] of shards) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = mid; poly(g, [[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]]);
    g.fillStyle = lo; poly(g, [[0, 0], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]]);
    g.fillStyle = hi; g.globalAlpha = 0.85; poly(g, [[-w / 2 + 1.3, -2], [-w / 2 + 1.3, -h * 0.68], [-1, -h * 0.86], [-1, -2]]);
    g.globalAlpha = 1;
    g.restore();
  }
}

function drawLadderArt(g, th) {
  const kind = th.ladder;
  const rail = (x) => {
    if (kind === 'vine') {
      g.strokeStyle = '#2f8a3a'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x - 2, 10, x + 2, 22, x, 32); g.stroke();
      g.fillStyle = '#5cc94a'; ell(g, x + 3, 9, 3.2, 1.8, 0.6); ell(g, x - 3, 24, 3.2, 1.8, -0.6);
    } else if (kind === 'cane') {
      g.fillStyle = '#ffffff'; g.fillRect(x - 2.2, 0, 4.4, 32);
      g.fillStyle = '#e63946';
      for (let y = -4; y < 32; y += 8) poly(g, [[x - 2.2, y], [x + 2.2, y - 3], [x + 2.2, y + 1], [x - 2.2, y + 4]]);
    } else {
      const col = kind === 'rope' ? '#9a6a3a' : kind === 'ice' ? '#bfe8ff' : '#8d99a6';
      g.fillStyle = col; g.fillRect(x - 2, 0, 4, 32);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 2, 0, 1.2, 32);
    }
  };
  rail(7); rail(25);
  for (let y = 5; y < 32; y += 9) {
    g.fillStyle = kind === 'vine' ? '#7a5230' : kind === 'cane' ? '#ff9ccf' : kind === 'rope' ? '#c98d4b' : kind === 'ice' ? '#e8f8ff' : '#aeb8c2';
    rrect(g, 6, y, 20, 3.4, 1.6); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(7, y + 2.6, 18, 1);
  }
}

function drawBounceArt(g, th) {
  if (th.art === 'mushroom') {
    g.fillStyle = '#f2e6d6'; rrect(g, 11, 15, 10, 17, 3); g.fill();
    g.fillStyle = '#e6304a'; g.beginPath(); g.ellipse(16, 17, 16, 14, 0, Math.PI, 0); g.lineTo(32, 19); g.lineTo(0, 19); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; circ(g, 9, 9, 3); circ(g, 20, 6, 3.4); circ(g, 26, 13, 2.4); circ(g, 4, 15, 1.8);
    g.strokeStyle = 'rgba(80,0,10,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(16, 17, 16, 14, 0, Math.PI, 0); g.stroke();
  } else if (th.art === 'candy') {
    g.fillStyle = 'rgba(120,230,140,0.85)'; rrect(g, 1, 4, 30, 28, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; rrect(g, 5, 7, 12, 5, 2.5); g.fill();
    g.strokeStyle = 'rgba(30,110,50,0.6)'; g.lineWidth = 1.6; rrect(g, 1, 4, 30, 28, 8); g.stroke();
    g.fillStyle = '#1b4d2a'; circ(g, 11, 18, 1.6); circ(g, 21, 18, 1.6);
    g.strokeStyle = '#1b4d2a'; g.lineWidth = 1.2; g.beginPath(); g.arc(16, 20, 3, 0.3, Math.PI - 0.3); g.stroke();
  } else {
    g.fillStyle = '#4a5260'; rrect(g, 2, 24, 28, 8, 3); g.fill();
    g.strokeStyle = '#c0c8d2'; g.lineWidth = 2.4;
    g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(6, 24 - i * 4); g.lineTo(26, 22 - i * 4); } g.stroke();
    g.fillStyle = '#ffcc33'; rrect(g, 1, 6, 30, 6, 3); g.fill();
  }
}

function drawTileArt(g, id, th, v, r) {
  switch (id) {
    case TILE.SOFT: case TILE.SOFT_TOP:
      drawSoftBase(g, th.soft, r, th);
      break;
    case TILE.BANANA:
      drawSoftBase(g, th.soft, r, th);
      g.fillStyle = 'rgba(255,214,70,0.5)'; rrect(g, 2, 2, 28, 28, 6); g.fill();
      g.strokeStyle = '#c58a12'; g.lineWidth = 2.2; rrect(g, 2.5, 2.5, 27, 27, 6); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.18)'; ell(g, 16.5, 18, 11, 6);
      drawBananaShape(g, 16, 16.5, 1.5, -0.35 + v * 0.22);
      break;
    case TILE.MEDIUM: {
      const c = th.medium;
      g.fillStyle = c.base; g.fillRect(0, 0, 32, 32);
      if (th.art === 'candy') {
        g.fillStyle = c.light;
        for (let k = -32; k < 64; k += 12) poly(g, [[k, 32], [k + 6, 32], [k + 38, 0], [k + 32, 0]]);
        g.fillStyle = 'rgba(255,255,255,0.35)'; rrect(g, 3, 3, 10, 4, 2); g.fill();
        break;
      }
      if (th.art === 'mushroom') {
        g.fillStyle = c.light; g.globalAlpha = 0.5; poly(g, [[2, 2], [20, 2], [14, 12], [2, 13]]); g.globalAlpha = 1;
        g.fillStyle = '#fff4fb'; circ(g, 9 + v * 2, 10, 3.2); circ(g, 22, 20 - v, 2.6); circ(g, 12, 25, 1.8);
        break;
      }
      g.fillStyle = c.light; g.globalAlpha = 0.45;
      poly(g, [[2, 2], [18 + r() * 6, 2], [13, 11], [2, 13]]);
      g.globalAlpha = 1;
      if (th.art === 'sand' || th.art === 'dino') {
        g.fillStyle = c.dark; g.globalAlpha = 0.35;
        [8, 17, 25].forEach((y) => g.fillRect(0, y + r() * 2, 32, 2.4));
        g.globalAlpha = 1;
      }
      g.strokeStyle = th.art === 'lava' ? c.accent : c.dark;
      g.lineWidth = th.art === 'lava' ? 1.5 : 1.6;
      g.beginPath();
      const x0 = 4 + r() * 10;
      g.moveTo(x0, 0); g.lineTo(x0 + 4 + r() * 6, 12 + r() * 4); g.lineTo(x0 + r() * 12, 32);
      g.moveTo(x0 + 6, 14); g.lineTo(32, 16 + r() * 8);
      g.stroke();
      if (th.art === 'ice') {
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(5, 26); g.lineTo(14, 17); g.moveTo(17, 28); g.lineTo(27, 18); g.stroke();
      }
      break;
    }
    case TILE.HARD: {
      const c = th.hard;
      if (th.art === 'candy') {
        g.fillStyle = c.base; g.fillRect(0, 0, 32, 32);
        g.fillStyle = c.dark;
        g.fillRect(15, 0, 2, 32); g.fillRect(0, 15, 32, 2);
        g.fillStyle = c.light; g.globalAlpha = 0.6;
        [[1, 1], [17, 1], [1, 17], [17, 17]].forEach(([x, y]) => g.fillRect(x + 1, y + 1, 12, 2.4));
        g.globalAlpha = 1;
        break;
      }
      g.fillStyle = c.dark; g.fillRect(0, 0, 32, 32);
      const lumps = [[1, 1, 16, 15], [17, 2, 14, 13], [2, 17, 14, 14], [16, 16, 15, 15]];
      for (const [x, y, w, h] of lumps) {
        g.fillStyle = c.base; rrect(g, x + r(), y + r(), w - 1, h - 1, 5); g.fill();
        g.fillStyle = c.light; g.globalAlpha = 0.55; rrect(g, x + 2, y + 1.5, w * 0.55, 3, 1.5); g.fill(); g.globalAlpha = 1;
      }
      g.fillStyle = c.accent;
      if (th.art === 'jungle' || th.art === 'mushroom') {
        for (let i = 0; i < 3; i++) ell(g, 3 + r() * 26, 2 + r() * 6, 2.5 + r() * 2, 1.6);
      } else if (th.art === 'ice') {
        for (let i = 0; i < 5; i++) circ(g, 2 + r() * 28, 2 + r() * 28, 0.9);
      } else if (th.art === 'lava' || th.art === 'boss') {
        g.strokeStyle = c.accent; g.globalAlpha = 0.7; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(5, 6); g.lineTo(11, 3); g.moveTo(20, 21); g.lineTo(27, 18); g.stroke(); g.globalAlpha = 1;
      }
      break;
    }
    case TILE.BEDROCK: {
      const c = th.bedrock;
      g.fillStyle = c.dark; g.fillRect(0, 0, 32, 32);
      const off = v % 2 ? 8 : 0;
      g.fillStyle = c.base;
      rrect(g, 1, 1, 30, 14, 3); g.fill();
      rrect(g, 1 - off, 17, 22, 14, 3); g.fill();
      rrect(g, 25 - off, 17, 22, 14, 3); g.fill();
      g.fillStyle = c.light; g.globalAlpha = 0.6;
      g.fillRect(3, 2.5, 26, 2); g.fillRect(3 - off, 18.5, 18, 2); g.fillRect(27 - off, 18.5, 18, 2);
      g.globalAlpha = 1;
      break;
    }
    case TILE.CRYSTAL: drawCrystalArt(g, th, r); break;
    case TILE.BOOM: {
      g.fillStyle = '#d93030'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#ff6b5e'; g.fillRect(0, 0, 32, 3); g.fillRect(0, 0, 3, 32);
      g.fillStyle = '#8e1717'; g.fillRect(0, 29, 32, 3); g.fillRect(29, 0, 3, 32);
      g.fillStyle = '#ffe27a'; circ(g, 16, 17, 10.5);
      g.fillStyle = '#2a2a2a'; circ(g, 15.5, 18.5, 6.6);
      g.fillStyle = '#6a6a6a'; circ(g, 13.3, 16.3, 1.7);
      g.strokeStyle = '#7a4a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(19, 13.5); g.quadraticCurveTo(21, 9, 23.5, 9.5); g.stroke();
      g.fillStyle = '#ff8a00'; circ(g, 24, 9, 2.3); g.fillStyle = '#fff3a0'; circ(g, 24, 9, 1);
      break;
    }
    case TILE.CRATE: {
      g.fillStyle = '#c98b4b'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#a86f36'; [9, 18, 27].forEach((y) => g.fillRect(2, y, 28, 1.6));
      g.strokeStyle = '#b97b40'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 28); g.lineTo(28, 4); g.stroke();
      g.strokeStyle = '#7d4f22'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 29, 29);
      drawHeartShape(g, 16, 16.5, 0.62);
      break;
    }
    case TILE.PLATFORM: {
      if (th.art === 'mushroom') {
        g.fillStyle = 'rgba(0,0,0,0.25)'; ell(g, 16, 11, 15, 3);
        g.fillStyle = th.platform; rrect(g, 0, 1, 32, 9, 4.5); g.fill();
        g.fillStyle = '#ffd6e6'; circ(g, 8, 4.5, 1.8); circ(g, 22, 5, 2.2);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 8, 32, 2);
        break;
      }
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(5, 9, 3, 13); g.fillRect(24, 9, 3, 13);
      g.fillStyle = th.platform; rrect(g, 0, 1, 32, 9, 3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(2, 2.5, 28, 1.5);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 8, 32, 2);
      if (th.art === 'candy') { g.fillStyle = 'rgba(160,100,40,0.5)'; for (let x = 4; x < 32; x += 6) g.fillRect(x, 2, 1.2, 6); }
      else { g.fillStyle = '#5a3a1a'; circ(g, 5, 5.5, 1); circ(g, 27, 5.5, 1); }
      break;
    }
    case TILE.SPIKE: {
      g.fillStyle = th.spike; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const x = i * 10.67;
        g.beginPath(); g.moveTo(x + 0.5, 32); g.lineTo(x + 5.33, 13); g.lineTo(x + 10.17, 32); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = th.art === 'candy' ? '#ff9ccf' : 'rgba(255,255,255,0.7)';
        g.beginPath(); g.moveTo(x + 2.5, 31); g.lineTo(x + 5.33, 16); g.lineTo(x + 5.8, 31); g.closePath(); g.fill();
        g.fillStyle = th.spike;
      }
      break;
    }
    case TILE.GLASS: {
      g.fillStyle = 'rgba(185,232,255,0.6)'; g.fillRect(0, 0, 32, 32);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.strokeRect(1, 1, 30, 30);
      g.lineWidth = 2.4; g.beginPath(); g.moveTo(5, 13); g.lineTo(13, 5); g.moveTo(6, 22); g.lineTo(22, 6); g.stroke();
      g.strokeStyle = 'rgba(40,80,120,0.75)'; g.lineWidth = 1.3;
      g.beginPath(); g.moveTo(20, 18); g.lineTo(27, 14); g.moveTo(20, 18); g.lineTo(25, 27); g.moveTo(20, 18); g.lineTo(13, 24); g.moveTo(20, 18); g.lineTo(18, 9); g.stroke();
      break;
    }
    case TILE.METAL: {
      // 반짝이는 쇠 블록: 절대 안 부서져요
      const gr = g.createLinearGradient(0, 0, 32, 32);
      gr.addColorStop(0, '#d7e0e9'); gr.addColorStop(0.5, '#a3b0bd'); gr.addColorStop(1, '#7c8996');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      g.strokeStyle = '#56626e'; g.lineWidth = 2; g.strokeRect(2, 2, 28, 28);
      g.strokeStyle = 'rgba(86,98,110,0.6)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(6, 6); g.lineTo(26, 26); g.moveTo(26, 6); g.lineTo(6, 26); g.stroke();
      g.fillStyle = '#5d6975';
      [[6, 6], [26, 6], [6, 26], [26, 26]].forEach(([x, y]) => circ(g, x, y, 2.2));
      g.fillStyle = 'rgba(255,255,255,0.8)';
      [[5.4, 5.4], [25.4, 5.4], [5.4, 25.4], [25.4, 25.4]].forEach(([x, y]) => circ(g, x, y, 0.8));
      g.fillStyle = 'rgba(255,255,255,0.45)'; poly(g, [[3, 3], [14, 3], [3, 14]]);
      break;
    }
    case TILE.GATE: {
      // 문 둘레의 금빛 돌
      g.fillStyle = '#9a6a1c'; g.fillRect(0, 0, 32, 32);
      const off = v % 2 ? 8 : 0;
      g.fillStyle = '#e0aa3e';
      rrect(g, 1, 1, 30, 14, 3); g.fill();
      rrect(g, 1 - off, 17, 22, 14, 3); g.fill();
      rrect(g, 25 - off, 17, 22, 14, 3); g.fill();
      g.fillStyle = '#ffd77a'; g.globalAlpha = 0.8;
      g.fillRect(3, 2.5, 26, 2); g.fillRect(3 - off, 18.5, 18, 2); g.fillRect(27 - off, 18.5, 18, 2);
      g.globalAlpha = 1;
      drawBananaShape(g, 16, 9, 0.55, -0.2, '#8a5a06');
      break;
    }
    case TILE.LADDER: drawLadderArt(g, th); break;
    case TILE.BOUNCE: drawBounceArt(g, th); break;
    case TILE.QUIZ: {
      g.fillStyle = '#7d6f9a'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#9a8cb8'; rrect(g, 2, 2, 28, 28, 6); g.fill();
      break;
    }
    case TILE.NUMBLK: {
      // 숫자 블록: 금빛 테두리의 상아색 돌 (숫자는 게임에서 위에 써요)
      g.fillStyle = '#b8761f'; g.fillRect(0, 0, 32, 32);
      const gr = g.createLinearGradient(0, 2, 0, 30);
      gr.addColorStop(0, '#fffdf4'); gr.addColorStop(0.55, '#fbeccb'); gr.addColorStop(1, '#efd29a');
      g.fillStyle = '#e9b44c'; rrect(g, 1.2, 1.2, 29.6, 29.6, 5); g.fill();
      g.fillStyle = gr; rrect(g, 3, 3, 26, 26, 4.5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; rrect(g, 5, 4.2, 22, 3, 1.5); g.fill();
      g.fillStyle = 'rgba(176,112,30,0.22)'; rrect(g, 5, 25.2, 22, 2.6, 1.3); g.fill();
      g.fillStyle = '#c98a2e';
      [[4.6, 4.6], [27.4, 4.6], [4.6, 27.4], [27.4, 27.4]].forEach(([x, y]) => circ(g, x, y, 1.3));
      break;
    }
    default:
      break;
  }
}

function drawWallArt(g, th, r) {
  const c = th.wall;
  g.fillStyle = c.base; g.fillRect(0, 0, 32, 32);
  g.fillStyle = c.dark; g.globalAlpha = 0.55;
  [5, 15, 25].forEach((y) => { g.beginPath(); g.ellipse(16, y + r() * 3, 18, 1.6, r() * 0.2 - 0.1, 0, Math.PI * 2); g.fill(); });
  g.globalAlpha = 0.35; g.fillStyle = c.light;
  for (let i = 0; i < 4; i++) circ(g, r() * 30 + 1, r() * 30 + 1, 0.8 + r());
  g.globalAlpha = 1;
}

function drawTopDeco(g, th, v, r) {
  // 32 x 20 영역, 블록 윗면은 y=8
  const c = th.top;
  if (th.art === 'jungle' || th.art === 'dino' || th.art === 'mushroom') {
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(0, 8);
    for (let x = 0; x <= 32; x += 4) g.lineTo(x, 15 + Math.sin(x * 0.9 + v) * 1.6);
    g.lineTo(32, 8); g.closePath(); g.fill();
    g.fillStyle = c.base; g.fillRect(0, 7, 32, 6);
    const blades = th.art === 'dino' ? 4 : 7;
    for (let i = 0; i < blades; i++) {
      const x = i * (32 / blades) + r() * 3, h = 3 + r() * 4;
      g.beginPath(); g.moveTo(x - 1.6, 8); g.lineTo(x + r() - 0.5, 8 - h); g.lineTo(x + 1.6, 8); g.closePath(); g.fill();
    }
    g.fillStyle = c.light; g.fillRect(0, 7, 32, 1.4);
    if (th.art === 'jungle') {
      if (v === 1) { g.fillStyle = '#ff7eb6'; circ(g, 22, 5, 2); g.fillStyle = '#fff6a0'; circ(g, 22, 5, 0.8); }
      if (v === 3) { g.fillStyle = '#fff6a0'; circ(g, 9, 5.5, 1.8); g.fillStyle = '#ff9f1c'; circ(g, 9, 5.5, 0.7); }
    } else if (th.art === 'mushroom' && v % 2 === 1) {
      g.fillStyle = '#f2e6d6'; g.fillRect(19, 3, 2, 5);
      g.fillStyle = v === 1 ? '#ff6fa8' : '#ffd23f'; g.beginPath(); g.ellipse(20, 3.5, 4, 3, 0, Math.PI, 0); g.fill();
    }
  } else if (th.art === 'sand') {
    g.fillStyle = c.dark; g.fillRect(0, 8, 32, 5);
    g.fillStyle = c.base; g.fillRect(0, 6.5, 32, 4.5);
    g.strokeStyle = c.light; g.lineWidth = 1;
    g.beginPath(); g.moveTo(2, 9); g.quadraticCurveTo(8, 7, 14, 9); g.moveTo(17, 9.5); g.quadraticCurveTo(23, 7.5, 30, 9.5); g.stroke();
  } else if (th.art === 'ice') {
    g.fillStyle = c.dark; ell(g, 16, 12, 17, 4);
    g.fillStyle = c.base;
    ell(g, 6, 9, 8, 5); ell(g, 17, 8, 9, 5.5); ell(g, 27, 9.5, 7, 4.5); g.fillRect(0, 9, 32, 4);
    g.fillStyle = 'rgba(180,220,255,0.8)'; g.fillRect(0, 12.5, 32, 1.4);
  } else if (th.art === 'candy') {
    g.fillStyle = c.dark;
    g.beginPath(); g.moveTo(0, 8);
    for (let x = 0; x <= 32; x += 4) g.lineTo(x, 13 + ((x / 4) % 2 ? 4 : 0) + Math.sin(x + v) * 0.8);
    g.lineTo(32, 8); g.closePath(); g.fill();
    g.fillStyle = c.base; rrect(g, -2, 5, 36, 7, 3.5); g.fill();
    g.fillStyle = c.light; g.fillRect(2, 6, 28, 1.4);
    const sp = ['#ffffff', '#ffe066', '#7bd88f', '#4fc3f7'];
    for (let i = 0; i < 5; i++) { g.fillStyle = sp[(i + v) % 4]; g.save(); g.translate(3 + i * 6.5 + r() * 2, 8 + r() * 2); g.rotate(r() * 3); g.fillRect(-1.6, -0.5, 3.2, 1.1); g.restore(); }
  } else {
    g.fillStyle = c.dark; g.fillRect(0, 8, 32, 4);
    g.fillStyle = c.base; g.fillRect(0, 7, 32, 3);
    g.fillStyle = c.light;
    for (let i = 0; i < 4; i++) circ(g, 3 + r() * 26, 8.5 + r() * 2, 0.9);
  }
}

// 천장 장식: 아랫면이 비어 있는 블록 밑에 매달려요 (32 x 24 영역, y=0 이 블록 아랫면)
function drawCeilDeco(g, th, v, r) {
  if (v === 3) return;
  const k = th.art;
  const drip = (x, len, w, c1, c2) => {
    g.fillStyle = c1;
    g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - w * 0.4, len * 0.6, x, len); g.quadraticCurveTo(x + w * 0.4, len * 0.6, x + w, 0); g.closePath(); g.fill();
    if (c2) { g.fillStyle = c2; g.beginPath(); g.moveTo(x - w * 0.55, 0); g.quadraticCurveTo(x - w * 0.3, len * 0.45, x - w * 0.05, len * 0.8); g.lineTo(x - w * 0.15, 0); g.closePath(); g.fill(); }
  };
  if (k === 'jungle') {
    const n = v === 0 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = 7 + i * 15 + r() * 6, len = v === 2 ? 9 + r() * 5 : 13 + r() * 9;
      if (v === 2) {
        g.strokeStyle = 'rgba(92,58,24,0.85)'; g.lineWidth = 1.3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 3, len * 0.5, x - 1, len); g.moveTo(x + 1, len * 0.4); g.lineTo(x + 5, len * 0.75); g.stroke();
        continue;
      }
      g.strokeStyle = '#2f7d44'; g.lineWidth = 1.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 3, len * 0.5, x, len); g.stroke();
      g.fillStyle = '#5cc94a';
      for (let y = 4; y < len; y += 5) { const sd = (y / 5) % 2 ? 1 : -1; ell(g, x + sd * 2.6, y, 2.6, 1.3, sd * 0.6); }
      if (v === 1) { g.fillStyle = '#ff7eb6'; circ(g, x, len + 1, 2.2); g.fillStyle = '#fff6a0'; circ(g, x, len + 1, 0.9); }
    }
  } else if (k === 'mushroom') {
    for (let i = 0; i < 3; i++) {
      const x = 5 + i * 10 + r() * 4, len = 4 + r() * (v === 0 ? 12 : 7);
      g.strokeStyle = 'rgba(120,230,200,0.75)'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + r() - 0.5, len); g.stroke();
      g.fillStyle = 'rgba(143,247,211,0.35)'; circ(g, x, len + 0.5, 3.2);
      g.fillStyle = '#c9fff0'; circ(g, x, len + 0.5, 1.3);
    }
  } else if (k === 'ice') {
    const n = v === 0 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = 5 + i * (22 / n) + r() * 5, len = 7 + r() * (v === 1 ? 15 : 10), w = 2.4 + r() * 1.6;
      drip(x, len, w, 'rgba(190,232,255,0.92)', 'rgba(255,255,255,0.85)');
      g.strokeStyle = 'rgba(90,150,200,0.55)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x + w, 0); g.quadraticCurveTo(x + w * 0.4, len * 0.6, x, len); g.stroke();
    }
  } else if (k === 'candy') {
    g.fillStyle = v === 1 ? '#ffd1e6' : '#fff4fb';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 0); g.lineTo(32, 3);
    const xs = [26, 19, 12, 5].map((x) => x + r() * 3);
    for (const x of xs) { const len = 4 + r() * 8; g.lineTo(x + 2.4, 3); g.lineTo(x + 2.4, len); g.arc(x, len, 2.4, 0, Math.PI); g.lineTo(x - 2.4, 3); }
    g.lineTo(0, 3); g.closePath(); g.fill();
    const sp = ['#ff6fa8', '#ffe066', '#7bd88f', '#4fc3f7'];
    for (let i = 0; i < 4; i++) { g.fillStyle = sp[(i + v) % 4]; g.fillRect(3 + i * 7.5 + r() * 2, 1 + r(), 2.4, 1); }
  } else if (k === 'lava') {
    for (let i = 0; i < (v === 0 ? 2 : 1); i++) {
      const x = 8 + i * 14 + r() * 6, len = 8 + r() * 9, w = 3 + r() * 1.5;
      drip(x, len, w, '#3a2a2f', '#5a4048');
      g.fillStyle = 'rgba(255,140,40,0.55)'; circ(g, x, len - 1.2, 2.6);
      g.fillStyle = '#ffd36e'; circ(g, x, len - 1.2, 1.1);
    }
  } else {
    // 모래, 공룡, 대왕의 방: 종유석
    const col = th.hard ? th.hard.base : '#6d6470', hi = th.hard ? th.hard.light : '#8f859a';
    const c1 = k === 'sand' ? (th.medium ? th.medium.base : '#c9a46a') : col;
    const c2 = k === 'sand' ? (th.medium ? th.medium.light : '#e8cf9b') : hi;
    for (let i = 0; i < (v === 0 ? 2 : 1); i++) {
      const x = 7 + i * 16 + r() * 6;
      drip(x, 7 + r() * 9, 2.8 + r() * 1.4, c1, c2);
    }
    if (k === 'dino' && v === 2) {
      g.strokeStyle = 'rgba(92,58,24,0.8)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(23, 6, 19, 12); g.stroke();
    }
  }
}

function drawCrackArt(g, level, r) {
  g.strokeStyle = 'rgba(20,10,0,0.6)'; g.lineWidth = 1.6; g.lineCap = 'round';
  const n = level === 1 ? 2 : level === 2 ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.6;
    let x = 16, y = 16;
    g.beginPath(); g.moveTo(x, y);
    const len = 6 + level * 3 + r() * 4;
    for (let k = 1; k <= 3; k++) {
      x = 16 + Math.cos(a + (r() - 0.5) * 0.6) * len * k / 3;
      y = 16 + Math.sin(a + (r() - 0.5) * 0.6) * len * k / 3;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  if (level === 3) { g.fillStyle = 'rgba(20,10,0,0.35)'; circ(g, 16, 16, 3); }
}

function buildAtlas(themeKey, P) {
  const th = THEMES[themeKey];
  const A = { P, th, tiles: {}, wall: [], cracks: [], top: [], round: {}, ao: {} };
  const sc = P / 32;
  const ids = [TILE.BEDROCK, TILE.SOFT, TILE.SOFT_TOP, TILE.MEDIUM, TILE.HARD, TILE.BANANA, TILE.CRYSTAL,
    TILE.BOOM, TILE.CRATE, TILE.PLATFORM, TILE.SPIKE, TILE.GLASS, TILE.METAL, TILE.GATE, TILE.LADDER, TILE.BOUNCE, TILE.QUIZ, TILE.NUMBLK];
  for (const id of ids) {
    A.tiles[id] = [0, 1, 2, 3].map((v) => {
      const c = makeCanvas(P, P), g = c.getContext('2d');
      g.scale(sc, sc);
      drawTileArt(g, id, th, v, rng32(id * 977 + v * 131 + 7));
      return c;
    });
  }
  A.wall = [0, 1, 2, 3].map((v) => {
    const c = makeCanvas(P, P), g = c.getContext('2d'); g.scale(sc, sc);
    drawWallArt(g, th, rng32(4111 + v * 17)); return c;
  });
  A.cracks = [1, 2, 3].map((lv) => {
    const c = makeCanvas(P, P), g = c.getContext('2d'); g.scale(sc, sc);
    drawCrackArt(g, lv, rng32(lv * 53 + 9)); return c;
  });
  A.top = [0, 1, 2, 3].map((v) => {
    const c = makeCanvas(P, P * 20 / 32), g = c.getContext('2d'); g.scale(sc, sc);
    drawTopDeco(g, th, v, rng32(v * 71 + 3)); return c;
  });
  A.ceil = [0, 1, 2, 3].map((v) => {
    const c = makeCanvas(P, Math.ceil(P * 24 / 32)), g = c.getContext('2d'); g.scale(sc, sc);
    drawCeilDeco(g, th, v, rng32(v * 97 + 29)); return c;
  });
  // 굴 벽에 드리우는 그림자 (위, 왼쪽, 오른쪽, 아래)
  const strip = (dir) => {
    const c = makeCanvas(P, P), g = c.getContext('2d');
    let gr;
    if (dir === 't') { gr = g.createLinearGradient(0, 0, 0, P * 0.42); gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, P, P * 0.42); }
    if (dir === 'b') { gr = g.createLinearGradient(0, P, 0, P * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, P * 0.75, P, P * 0.25); }
    if (dir === 'l') { gr = g.createLinearGradient(0, 0, P * 0.3, 0); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, P * 0.3, P); }
    if (dir === 'r') { gr = g.createLinearGradient(P, 0, P * 0.7, 0); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(P * 0.7, 0, P * 0.3, P); }
    return c;
  };
  A.ao = { t: strip('t'), b: strip('b'), l: strip('l'), r: strip('r') };
  return A;
}

// 이웃이 비어 있는 쪽(mask: 1 위, 2 오른쪽, 4 아래, 8 왼쪽)에 테두리와 둥근 모서리를 입힌 블록 그림
function getTileImg(A, t, v, mask) {
  if (!mask) return A.tiles[t][v];
  const key = (t * 4 + v) * 16 + mask;
  const hit = A.round[key];
  if (hit) return hit;
  const P = A.P, base = A.tiles[t][v];
  const c = makeCanvas(P, P), g = c.getContext('2d');
  const rd = ROUND_TILES.has(t) ? P * 0.3 : 0;
  const tl = mask & 1 && mask & 8 ? rd : 0, tr = mask & 1 && mask & 2 ? rd : 0;
  const br = mask & 4 && mask & 2 ? rd : 0, bl = mask & 4 && mask & 8 ? rd : 0;
  const lw = Math.max(1.4, P / 15);
  g.save();
  roundPath(g, 0, 0, P, P, tl, tr, br, bl); g.clip();
  g.drawImage(base, 0, 0);
  if (mask & 1 && t !== TILE.SOFT_TOP) { g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, lw, P, lw * 1.4); }
  if (mask & 4) {
    const gr = g.createLinearGradient(0, P, 0, P * 0.72);
    gr.addColorStop(0, 'rgba(0,0,0,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, P * 0.72, P, P * 0.28);
  }
  g.strokeStyle = A.th.outline; g.lineWidth = lw * 2; g.lineCap = 'butt';
  g.beginPath();
  if (mask & 1) { g.moveTo(tl, 0); g.lineTo(P - tr, 0); }
  if (mask & 2) { g.moveTo(P, tr); g.lineTo(P, P - br); }
  if (mask & 4) { g.moveTo(P - br, P); g.lineTo(bl, P); }
  if (mask & 8) { g.moveTo(0, P - bl); g.lineTo(0, tl); }
  if (tl) { g.moveTo(0, tl); g.arc(tl, tl, tl, Math.PI, Math.PI * 1.5); }
  if (tr) { g.moveTo(P - tr, 0); g.arc(P - tr, tr, tr, Math.PI * 1.5, Math.PI * 2); }
  if (br) { g.moveTo(P, P - br); g.arc(P - br, P - br, br, 0, Math.PI * 0.5); }
  if (bl) { g.moveTo(bl, P); g.arc(bl, P - bl, bl, Math.PI * 0.5, Math.PI); }
  g.stroke();
  g.restore();
  A.round[key] = c;
  return c;
}

// ---------- 뭉치 (힘센 고릴라) ----------
const MC_PAL = { fur: '#3f4352', furD: '#272a35', furL: '#596075', skin: '#e2bf9b', skinD: '#b98f6b', chest: '#a99c90', muzzle: '#f0d6b8', band: '#2fb36b', bandD: '#1f8a4f' };
const MC_SUPER = { fur: '#f2b632', furD: '#b67c0c', furL: '#ffd76a', skin: '#fff0cc', skinD: '#e0b064', chest: '#ffe3a1', muzzle: '#fff7e2', band: '#e63946', bandD: '#9d1c2a' };

function drawHat(ctx, id, x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 1.5;
  switch (id) {
    case 1: { // 빨간 모자
      ctx.fillStyle = '#b71c2b'; ell(ctx, 10, 3.5, 9, 2.6);
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(0, 3.5, 11.5, 10, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#8c1220'; ctx.stroke();
      ctx.fillStyle = '#ffffff'; circ(ctx, 0, -6.2, 1.8);
      drawBananaShape(ctx, 1, -1, 0.42, 0);
      break;
    }
    case 2: { // 공룡 모자
      ctx.fillStyle = '#f7e35a';
      for (let i = 0; i < 4; i++) poly(ctx, [[-10 + i * 5, -2 - i * 0.6], [-7.5 + i * 5, -10 - i], [-5 + i * 5, -2 - i * 0.6]]);
      ctx.fillStyle = '#58c25a'; ctx.beginPath(); ctx.ellipse(1, 4, 13, 11, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#2e8a35'; ctx.stroke();
      ctx.fillStyle = '#ffffff'; circ(ctx, 5, -2, 2.4); circ(ctx, 10, -1, 2.2);
      ctx.fillStyle = '#1b1b1b'; circ(ctx, 5.6, -2, 1.1); circ(ctx, 10.5, -1, 1);
      ctx.fillStyle = '#ffffff'; poly(ctx, [[-11, 4], [-9, 7.5], [-7, 4]]); poly(ctx, [[-6, 4], [-4, 7.5], [-2, 4]]);
      break;
    }
    case 3: { // 요리사 모자
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c9c2b8';
      rrect(ctx, -9, -2, 18, 6, 2); ctx.fill(); ctx.stroke();
      circ(ctx, -6, -6, 5.5); circ(ctx, 1, -9, 6.5); circ(ctx, 7, -5.5, 5);
      ctx.beginPath(); ctx.arc(1, -9, 6.5, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
      ctx.fillStyle = '#ff9ccf'; circ(ctx, 1, 1, 1.5);
      break;
    }
    case 4: { // 해적 모자
      ctx.fillStyle = '#26232e';
      ctx.beginPath(); ctx.moveTo(-15, 4); ctx.quadraticCurveTo(-8, -14, 1, -11); ctx.quadraticCurveTo(10, -14, 17, 4);
      ctx.quadraticCurveTo(1, -1, -15, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f0c04a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-13, 2.5); ctx.quadraticCurveTo(1, -2.5, 15, 2.5); ctx.stroke();
      ctx.fillStyle = '#ffffff'; circ(ctx, 1, -5, 3);
      ctx.fillStyle = '#26232e'; circ(ctx, 0, -5.4, 0.8); circ(ctx, 2.2, -5.4, 0.8);
      break;
    }
    case 5: { // 우주 헬멧
      ctx.strokeStyle = '#d8f3ff'; ctx.lineWidth = 2.2;
      ctx.fillStyle = 'rgba(200,240,255,0.16)';
      ctx.beginPath(); ctx.arc(0, 11, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 11, 13, -2.6, -1.9); ctx.stroke();
      ctx.strokeStyle = '#9aa7b4'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(-9, -14); ctx.stroke();
      ctx.fillStyle = '#ff4d6d'; circ(ctx, -9, -14.5, 2.4 + Math.sin(t * 6) * 0.4);
      break;
    }
    case 6: { // 생일 고깔모자
      ctx.fillStyle = '#4fc3f7'; poly(ctx, [[-9, 3], [9, 3], [1, -17]]);
      ctx.fillStyle = '#ffe066';
      poly(ctx, [[-6.5, -2], [7, -2], [5.8, 1], [-7.7, 1]]);
      poly(ctx, [[-2.5, -10], [4, -10], [3.2, -7.5], [-3.6, -7.5]]);
      ctx.fillStyle = '#ff4d6d'; circ(ctx, 1, -17.5, 2.8);
      ctx.fillStyle = '#ffffff'; circ(ctx, -3, -4.5, 0.9); circ(ctx, 3, -13, 0.8);
      break;
    }
    case 7: drawCrown(ctx, 0, -4, 22, 14); break;
    case 8: { // 분홍 리본 (노래방의 아기 뭉치)
      const w = Math.sin(t * 5) * 0.08;
      ctx.rotate(-0.25 + w);
      ctx.fillStyle = '#ff7eb6'; ctx.strokeStyle = '#c2457f';
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(1, 1); ctx.quadraticCurveTo(1 + d * 6, -9, 1 + d * 11, -4);
        ctx.quadraticCurveTo(1 + d * 12, 4, 1, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#ffd1e6'; ell(ctx, -4.5, -3.5, 2.2, 1.3, -0.5); ell(ctx, 6.5, -3.5, 2.2, 1.3, 0.5);
      ctx.fillStyle = '#ff4f9a'; circ(ctx, 1, 0.5, 3); ctx.stroke();
      break;
    }
    default: { // 노란 안전모
      ctx.fillStyle = '#e8a91a'; rrect(ctx, -13.5, 1.5, 27.5, 4.2, 2); ctx.fill();
      ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.ellipse(0, 3, 11.5, 10.5, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#b97f0e'; ctx.stroke();
      ctx.fillStyle = '#ffe08a'; rrect(ctx, -1.6, -6.8, 3.2, 9, 1.6); ctx.fill();
      ctx.fillStyle = '#fff7c2'; circ(ctx, 9.5, -1.5, 3.1);
      ctx.strokeStyle = '#a5740c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(9.5, -1.5, 3.1, 0, Math.PI * 2); ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// 굵게 굽은 팔다리 (어깨 → 손)
function drawLimb(ctx, sx, sy, hx, hy, bend, w, col, out) {
  const mx = (sx + hx) / 2, my = (sy + hy) / 2;
  const dx = hx - sx, dy = hy - sy, len = Math.hypot(dx, dy) || 1;
  const ex = mx + (-dy / len) * bend, ey = my + (dx / len) * bend;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = out; ctx.lineWidth = w + 3.2;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke();
  // 아래팔을 더 굵게
  const t0 = 0.58;
  const qx = (1 - t0) * (1 - t0) * sx + 2 * (1 - t0) * t0 * ex + t0 * t0 * hx;
  const qy = (1 - t0) * (1 - t0) * sy + 2 * (1 - t0) * t0 * ey + t0 * t0 * hy;
  ctx.lineWidth = w + 2.2;
  ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(hx, hy); ctx.stroke();
}
function drawFist(ctx, x, y, r, pal, back) {
  ctx.fillStyle = pal.furD; circ(ctx, x, y, r + 1.4);
  ctx.fillStyle = back ? pal.skinD : pal.skin; circ(ctx, x, y, r);
  if (r > 7) {
    ctx.strokeStyle = pal.skinD; ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let k = -1; k <= 1; k++) { ctx.moveTo(x + k * r * 0.34, y - r * 0.55); ctx.lineTo(x + k * r * 0.34, y + r * 0.25); }
    ctx.stroke();
  }
}

// o: {facing, pose, t, walk, climb, superT, costume, scale, alpha, rot}
function drawMoongchi(ctx, x, y, o) {
  const sup = o.superT > 0;
  const pal = sup ? MC_SUPER : MC_PAL;
  const t = o.t || 0;
  ctx.save();
  ctx.translate(x, y);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (sup && !o.ghost) {
    const r = 46 + Math.sin(t * 10) * 4;
    const gl = ctx.createRadialGradient(0, -26, 4, 0, -26, r);
    gl.addColorStop(0, 'rgba(255,236,140,0.6)'); gl.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = gl; circ(ctx, 0, -26, r);
  }
  if (o.rot) ctx.rotate(o.rot);
  const sc = (o.scale || 1) * (sup ? 1.22 : 1);
  ctx.scale((o.facing || 1) * sc, sc);

  let bob = 0, lean = 0, sq = 1, eyes = 'open', mouth = 'smile';
  let hb = [-13, -6], hf = [16, -6], fb = 6, ff = 6.5, lb = [-5, 0], lf = [6, 0], bendB = -6, bendF = 6;
  switch (o.pose) {
    case 'walk': {
      const ph = o.walk || 0, s1 = Math.sin(ph), c1 = Math.cos(ph);
      bob = -Math.abs(c1) * 2; lean = 0.12;
      lb = [-5 - s1 * 3.5, Math.max(0, -c1) * 3]; lf = [6 + s1 * 3.5, Math.max(0, c1) * 3];
      hf = [17 + s1 * 6, -6 - Math.max(0, c1) * 5]; hb = [-12 - s1 * 6, -6 - Math.max(0, -c1) * 5];
      break;
    }
    case 'jump': hb = [-15, -48]; hf = [17, -48]; lb = [-6, 5]; lf = [7, 5]; mouth = 'open'; bendB = 4; bendF = -4; break;
    case 'fall': hb = [-21, -32]; hf = [22, -32]; lb = [-7, 1]; lf = [7, 2]; mouth = 'open'; break;
    case 'punchF': hf = [32, -25]; ff = 10; hb = [-10, -14]; lean = 0.16; mouth = 'yell'; bendF = 2; break;
    case 'punchU': hf = [10, -68]; ff = 10; hb = [-12, -14]; mouth = 'yell'; bendF = -3; break;
    case 'punchD': hf = [12, 3]; hb = [-4, 3]; ff = 9; fb = 8.5; sq = 0.86; mouth = 'yell'; lean = 0.08; break;
    case 'pound': hf = [10, 6]; hb = [-3, 6]; ff = 9; fb = 8.5; sq = 0.78; lb = [-7, 3]; lf = [7, 3]; mouth = 'yell'; break;
    case 'climb': case 'ladder': {
      const c = Math.sin(o.climb || 0) * 6;
      hf = [16, -50 + c]; hb = [13, -37 - c]; lb = [5, 0]; lf = [10, 4 + c * 0.4]; lean = -0.04;
      break;
    }
    case 'hold': hb = [-8, -52]; hf = [12, -52]; bendB = 5; bendF = -5; break;
    case 'hurt': hb = [-21, -30]; hf = [20, -30]; lean = -0.22; eyes = 'shut'; mouth = 'open'; break;
    case 'cheer': { const w2 = Math.sin(t * 10) * 4; hb = [-15, -58 + w2]; hf = [18, -58 - w2]; eyes = 'happy'; mouth = 'open'; bob = -2 * Math.abs(Math.sin(t * 8)); bendB = 5; bendF = -5; break; }
    case 'clap': hb = [10, -33]; hf = [13, -34]; eyes = 'happy'; break;
    case 'chest': {
      const beat = Math.sin(t * 22) > 0;
      hb = beat ? [4, -27] : [-2, -24]; hf = beat ? [8, -24] : [13, -27];
      fb = 7; ff = 7.5; lean = -0.12; mouth = 'open'; eyes = 'happy';
      break;
    }
    case 'dead': hb = [-21, -22]; hf = [21, -22]; eyes = 'x'; mouth = 'open'; break;
    default: {
      // 서 있을 때: 주먹을 땅에 짚고, 가끔 가슴을 쿵쿵
      const br = Math.sin(t * 3) * 0.8;
      bob = br * 0.5;
      if (!o.noIdleBeat && (t % 5) > 4.2) {
        const beat = Math.sin(t * 22) > 0;
        hb = beat ? [4, -27] : [-2, -24]; hf = beat ? [8, -24] : [13, -27];
        fb = 7; ff = 7.5; lean = -0.1; mouth = 'open'; eyes = 'happy';
      } else { hb = [-13, -6 + br]; hf = [16, -6 + br]; }
    }
  }
  if (sup && !o.ghost) {
    // 망토
    const wv = Math.sin(t * 9) * 4;
    ctx.save(); ctx.rotate(lean);
    ctx.fillStyle = '#9d1c2a';
    ctx.beginPath(); ctx.moveTo(-8, -33 + bob); ctx.quadraticCurveTo(-26, -24 + wv, -30 - wv, -4);
    ctx.lineTo(-10, -2); ctx.quadraticCurveTo(-6, -16, 6, -33 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-7, -33 + bob); ctx.quadraticCurveTo(-22, -24 + wv, -26 - wv, -6);
    ctx.lineTo(-11, -4); ctx.quadraticCurveTo(-6, -17, 5, -33 + bob); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.rotate(lean);
  const shY = (-30 + bob) * sq;
  drawLimb(ctx, -7, shY, hb[0], hb[1], bendB, 8.5, pal.furD, pal.furD);
  drawFist(ctx, hb[0], hb[1], fb, pal, true);
  // 다리
  for (const [lx, lift, back] of [[lb[0], lb[1], true], [lf[0], lf[1], false]]) {
    ctx.fillStyle = back ? pal.furD : pal.fur;
    rrect(ctx, lx - 5, -13 - lift, 10, 12, 4.5); ctx.fill();
    ctx.fillStyle = pal.furD; ell(ctx, lx + 1.5, -2 - lift, 6.2, 3.1);
  }
  ctx.save();
  ctx.scale(1, sq);
  // 몸통 (넓은 어깨)
  ctx.fillStyle = pal.fur;
  ctx.beginPath();
  ctx.moveTo(-12, -8 + bob);
  ctx.quadraticCurveTo(-18, -22 + bob, -11, -34 + bob);
  ctx.quadraticCurveTo(1, -42 + bob, 14, -34 + bob);
  ctx.quadraticCurveTo(19, -22 + bob, 11, -8 + bob);
  ctx.quadraticCurveTo(0, -3 + bob, -12, -8 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.furD; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = pal.furL; ctx.globalAlpha *= 0.5; ell(ctx, -4, -31 + bob, 6, 3, -0.3); ctx.globalAlpha /= 0.5;
  // 가슴
  ctx.fillStyle = pal.chest;
  ell(ctx, 2.5, -24 + bob, 5.4, 4.6); ell(ctx, 9.5, -24 + bob, 5, 4.4);
  ctx.fillStyle = pal.chest; ell(ctx, 5.5, -15 + bob, 6.5, 5);
  if (sup) drawBananaShape(ctx, 6, -22 + bob, 0.7, -0.2, '#a8740a');
  // 스카프
  ctx.fillStyle = pal.band; rrect(ctx, -6, -34 + bob, 20, 5, 2.5); ctx.fill();
  ctx.fillStyle = pal.bandD; poly(ctx, [[-6, -32 + bob], [-12, -35 + bob], [-11, -28 + bob]]);
  // 머리
  const hy = -40 + bob;
  ctx.fillStyle = pal.fur; circ(ctx, 7, hy, 10.5);
  ctx.strokeStyle = pal.furD; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(7, hy, 10.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = pal.fur; circ(ctx, -2, hy + 1, 3.3);
  ctx.fillStyle = pal.skinD; circ(ctx, -2, hy + 1, 1.7);
  ctx.fillStyle = pal.skin;
  circ(ctx, 8.6, hy + 0.6, 4.6); circ(ctx, 13.4, hy + 0.6, 4.6);
  ell(ctx, 11.5, hy + 5.2, 6.6, 5.2);
  ctx.fillStyle = pal.muzzle; ell(ctx, 12.4, hy + 6.4, 5.6, 4.1);
  ctx.fillStyle = '#4a3020'; ell(ctx, 11.2, hy + 4.9, 1.2, 0.85); ell(ctx, 14.1, hy + 4.9, 1.2, 0.85);
  ctx.strokeStyle = '#4a3020'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  if (mouth === 'smile') { ctx.beginPath(); ctx.arc(12.6, hy + 7, 2.6, 0.25, Math.PI - 0.25); ctx.stroke(); }
  else if (mouth === 'yell') { ctx.fillStyle = '#7a2b2b'; ell(ctx, 13, hy + 8.6, 2.6, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(11.4, hy + 7, 3.2, 0.9); }
  else { ctx.fillStyle = '#7a2b2b'; ell(ctx, 12.8, hy + 8.4, 2.3, 2.5); }
  // 이마 (튀어나온 눈썹뼈)
  ctx.fillStyle = pal.furD; rrect(ctx, 3.6, hy - 4.6, 14, 3.8, 1.9); ctx.fill();
  if (eyes === 'open') {
    ctx.fillStyle = '#ffffff'; circ(ctx, 8.6, hy - 0.4, 2.4); circ(ctx, 13.6, hy - 0.4, 2.4);
    ctx.fillStyle = sup ? '#7a3b00' : '#1b1b1b'; circ(ctx, 9.2, hy - 0.2, 1.4); circ(ctx, 14.2, hy - 0.2, 1.4);
    ctx.fillStyle = '#ffffff'; circ(ctx, 9.7, hy - 0.8, 0.55); circ(ctx, 14.7, hy - 0.8, 0.55);
  } else {
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.4; ctx.beginPath();
    if (eyes === 'happy') {
      ctx.arc(8.6, hy + 0.4, 2.1, Math.PI + 0.3, -0.3); ctx.moveTo(15.7, hy + 0.1); ctx.arc(13.6, hy + 0.4, 2.1, Math.PI + 0.3, -0.3);
    } else if (eyes === 'x') {
      ctx.moveTo(7.2, hy - 1.8); ctx.lineTo(10, hy + 1); ctx.moveTo(10, hy - 1.8); ctx.lineTo(7.2, hy + 1);
      ctx.moveTo(12.2, hy - 1.8); ctx.lineTo(15, hy + 1); ctx.moveTo(15, hy - 1.8); ctx.lineTo(12.2, hy + 1);
    } else {
      ctx.moveTo(7.2, hy - 1.8); ctx.lineTo(10, hy - 0.4); ctx.lineTo(7.2, hy + 1);
      ctx.moveTo(15, hy - 1.8); ctx.lineTo(12.2, hy - 0.4); ctx.lineTo(15, hy + 1);
    }
    ctx.stroke();
  }
  drawHat(ctx, o.costume || 0, 7, hy - 8.5, t);
  ctx.restore();
  drawLimb(ctx, 8, shY, hf[0], hf[1], bendF, 9, pal.fur, pal.furD);
  drawFist(ctx, hf[0], hf[1], ff, pal, false);
  ctx.restore();
}

// 슈퍼 변신 빛살
function drawSuperBurst(ctx, x, y, t, k, R) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 1.5);
  ctx.globalAlpha *= k;
  for (let i = 0; i < 16; i++) {
    ctx.rotate(Math.PI / 8);
    ctx.fillStyle = i % 2 ? '#fff3a0' : '#ffb000';
    poly(ctx, [[0, 0], [R * 0.13, -R], [-R * 0.13, -R]]);
  }
  ctx.restore();
}

// ---------- 적 ----------
function drawMole(ctx, x, y, o) {
  const snow = o.kind === 'snow';
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const fur = snow ? '#eef5ff' : '#8a6244', furD = snow ? '#b9cde3' : '#5f412b';
  const st = Math.sin((o.t || 0) * 11) * (o.moving ? 2 : 0);
  ctx.fillStyle = '#f3b4a6'; ell(ctx, -6 + st * 0.5, -2, 4, 2.4); ell(ctx, 6 - st * 0.5, -2, 4, 2.4);
  ctx.fillStyle = fur; ell(ctx, 0, -12, 13, 11.5);
  ctx.strokeStyle = furD; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -12, 13, 11.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = snow ? '#ffffff' : '#b88a63'; ell(ctx, 3, -8.5, 7, 6);
  ctx.fillStyle = '#f6a5b4'; ell(ctx, 12, -12, 4.3, 3.3);
  ctx.fillStyle = '#d45a78'; ell(ctx, 14.6, -12.6, 1.7, 1.4);
  ctx.fillStyle = '#1b1b1b'; ell(ctx, 6.6, -16, 1.6, 1.9);
  ctx.fillStyle = '#ffffff'; circ(ctx, 7, -16.6, 0.5);
  ctx.fillStyle = '#fff4e0';
  poly(ctx, [[8, -6], [11, -4], [8, -3]]); poly(ctx, [[5, -6], [8, -4], [5, -3]]);
  if (snow) {
    ctx.fillStyle = '#2f80ed'; rrect(ctx, -9, -16, 18, 4, 2); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(-1, -21, 9, 7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff'; circ(ctx, -1, -28.5, 3); rrect(ctx, -10, -22, 18, 3, 1.5); ctx.fill();
    if (o.throwT > 0) { ctx.fillStyle = '#ffffff'; circ(ctx, 9, -26, 5); }
  } else {
    ctx.fillStyle = '#d96f12'; rrect(ctx, -10, -21.5, 21, 3, 1.5); ctx.fill();
    ctx.fillStyle = '#ff8c2b'; ctx.beginPath(); ctx.ellipse(-0.5, -20.5, 9.5, 7.5, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd08a'; rrect(ctx, -1.6, -27.5, 3.2, 6, 1.4); ctx.fill();
  }
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, 0, -12, 14, 12.5); }
  ctx.restore();
}

function drawBat(ctx, x, y, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const f = Math.sin((o.t || 0) * 18);
  ctx.fillStyle = '#4b2f78';
  poly(ctx, [[-4, -2], [-20, -8 - f * 7], [-16, 2 - f * 3], [-11, -1 - f * 2], [-7, 5]]);
  poly(ctx, [[4, -2], [20, -8 - f * 7], [16, 2 - f * 3], [11, -1 - f * 2], [7, 5]]);
  ctx.fillStyle = '#7350a8'; circ(ctx, 0, 0, 8.5);
  poly(ctx, [[-6, -5], [-4, -13], [-1, -6]]); poly(ctx, [[6, -5], [4, -13], [1, -6]]);
  ctx.fillStyle = '#9d7ccf'; ell(ctx, 0, 3, 4.5, 3.5);
  ctx.fillStyle = '#ffe066'; circ(ctx, -2.8, -1.5, 2.4); circ(ctx, 3.6, -1.5, 2.4);
  ctx.fillStyle = '#1b1b1b'; circ(ctx, -2.2, -1.2, 1.1); circ(ctx, 4.2, -1.2, 1.1);
  ctx.fillStyle = '#ffffff'; poly(ctx, [[-1.5, 3], [-0.6, 5.6], [0.3, 3]]); poly(ctx, [[1.2, 3], [2.1, 5.6], [3, 3]]);
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; circ(ctx, 0, 0, 9.5); }
  ctx.restore();
}

function drawCrab(ctx, x, y, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const t = o.t || 0, st = o.moving ? Math.sin(t * 14) * 2 : 0;
  ctx.strokeStyle = '#d9532c'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const lx = -9 + i * 4.5;
    ctx.moveTo(lx, -6); ctx.lineTo(lx - 3 + (i % 2 ? st : -st), 0);
    ctx.moveTo(-lx, -6); ctx.lineTo(-lx + 3 + (i % 2 ? -st : st), 0);
  }
  ctx.stroke();
  ctx.fillStyle = '#e4572e'; circ(ctx, 15, -9, 5.2); circ(ctx, -14, -9, 4.4);
  ctx.fillStyle = '#ffb199'; poly(ctx, [[15, -9], [21, -12], [20, -7]]);
  ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(5, -18); ctx.lineTo(5, -23); ctx.moveTo(10, -17); ctx.lineTo(10, -22); ctx.stroke();
  ctx.fillStyle = '#ffffff'; circ(ctx, 5, -24, 2.6); circ(ctx, 10, -23, 2.6);
  ctx.fillStyle = '#1b1b1b'; circ(ctx, 5.7, -24, 1.2); circ(ctx, 10.7, -23, 1.2);
  ctx.fillStyle = o.hurt ? '#c9bfb6' : '#9b9088';
  ctx.beginPath(); ctx.ellipse(0, -9, 15, 10, 0, Math.PI, 0); ctx.lineTo(15, -7); ctx.lineTo(-15, -7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e645c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#7f756e'; circ(ctx, -6, -13, 2.4); circ(ctx, 2, -15, 2); circ(ctx, 8, -11, 1.8);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ell(ctx, -4, -16, 5, 1.6, -0.2);
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, 0, -10, 16, 10); }
  ctx.restore();
}

function drawJelly(ctx, x, y, o) {
  const candy = o.theme === 'candy';
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const t = o.t || 0, sq = o.squash || 1;
  ctx.scale(1 / sq, sq);
  const fl = Math.sin(t * 20) * 1.5;
  if (!candy) {
    ctx.fillStyle = '#ff5a1a'; poly(ctx, [[-7, -16], [-3, -27 - fl], [0, -18], [4, -30 + fl], [8, -16]]);
    ctx.fillStyle = '#ffd36e'; poly(ctx, [[-3, -16], [0, -23 + fl], [3, -16]]);
  }
  const gr = ctx.createLinearGradient(0, -22, 0, 0);
  if (candy) { gr.addColorStop(0, 'rgba(255,170,215,0.95)'); gr.addColorStop(1, 'rgba(240,90,160,0.95)'); }
  else { gr.addColorStop(0, '#ffb347'); gr.addColorStop(1, '#ff6a1e'); }
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-14, -20, 0, -20); ctx.quadraticCurveTo(14, -20, 13, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = candy ? '#b8336f' : '#b93d0c'; ctx.lineWidth = 1.5; ctx.stroke();
  if (candy) {
    const sp = ['#ffffff', '#ffe066', '#7bd88f', '#4fc3f7'];
    for (let i = 0; i < 5; i++) { ctx.fillStyle = sp[i % 4]; ctx.fillRect(-8 + i * 4, -16 + (i % 2) * 2, 2.4, 1); }
  }
  ctx.fillStyle = '#ffffff'; circ(ctx, 1, -11, 3); circ(ctx, 8, -11, 3);
  ctx.fillStyle = '#1b1b1b'; circ(ctx, 2, -10.5, 1.5); circ(ctx, 9, -10.5, 1.5);
  ctx.strokeStyle = candy ? '#7a1f45' : '#7a1f05'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(5, -6, 2.4, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ell(ctx, -6, -14, 3, 2, -0.5);
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, 0, -10, 14, 11); }
  ctx.restore();
}

function drawSnail(ctx, x, y, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const t = o.t || 0, st = o.moving ? Math.sin(t * 6) * 1.2 : 0;
  ctx.fillStyle = '#f2e7a6';
  ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-15, -7, -6, -7); ctx.lineTo(9, -7 - st);
  ctx.quadraticCurveTo(15, -8, 15, -2); ctx.lineTo(15, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b5a65a'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#f2e7a6'; ell(ctx, 11, -11 - st, 5, 6);
  ctx.strokeStyle = '#b5a65a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(10, -15); ctx.lineTo(9, -22); ctx.moveTo(13, -15); ctx.lineTo(15, -21); ctx.stroke();
  ctx.fillStyle = '#ffffff'; circ(ctx, 9, -23, 2.4); circ(ctx, 15.2, -22, 2.4);
  ctx.fillStyle = '#1b1b1b'; circ(ctx, 9.6, -23, 1.1); circ(ctx, 15.8, -22, 1.1);
  ctx.strokeStyle = '#7a6a2a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(12.5, -9 - st, 2, 0.2, Math.PI - 0.2); ctx.stroke();
  const shell = ctx.createRadialGradient(-3, -16, 2, -3, -14, 12);
  shell.addColorStop(0, '#d79bf0'); shell.addColorStop(1, '#8441a8');
  ctx.fillStyle = shell; circ(ctx, -3, -14, 10.5);
  ctx.strokeStyle = '#5c2a78'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4.5; a += 0.3) {
    const r = 1 + a * 0.62; const px = -3 + Math.cos(a) * r, py = -14 + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ell(ctx, -7, -20, 3, 1.6, -0.5);
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; circ(ctx, -3, -14, 11); }
  ctx.restore();
}

function drawRaptor(ctx, x, y, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const t = o.t || 0, st = o.moving ? Math.sin(t * 16) * 3 : 0;
  ctx.strokeStyle = '#3f8f45'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, -9); ctx.lineTo(-4 + st, 0); ctx.moveTo(3, -9); ctx.lineTo(4 - st, 0); ctx.stroke();
  ctx.fillStyle = '#57c25a';
  poly(ctx, [[-6, -14], [-22, -18 + Math.sin(t * 6) * 2], [-6, -8]]);
  ell(ctx, 0, -12, 10, 7.5);
  ctx.fillStyle = '#c9f2b0'; ell(ctx, 3, -9.5, 6, 4);
  ctx.fillStyle = '#3f8f45'; circ(ctx, -4, -17, 1.6); circ(ctx, 0, -18.5, 1.6); circ(ctx, 4, -17.5, 1.4);
  ctx.fillStyle = '#57c25a'; ell(ctx, 10, -22, 8.5, 6.5, -0.15);
  ctx.strokeStyle = '#3f8f45'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(7, -11); ctx.lineTo(10, -8); ctx.stroke();
  ctx.fillStyle = '#ffffff'; circ(ctx, 11, -24, 3.2);
  ctx.fillStyle = '#1b1b1b'; circ(ctx, 12, -24, 1.7);
  ctx.fillStyle = '#ffffff'; circ(ctx, 12.6, -24.8, 0.6);
  ctx.fillStyle = '#2e6b33'; ctx.fillRect(13, -18.5, 5, 1.2);
  ctx.fillStyle = '#ffffff'; poly(ctx, [[14, -17.4], [15, -15.6], [16, -17.4]]);
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, 3, -15, 14, 11); }
  ctx.restore();
}

function drawGummy(ctx, x, y, o) {
  const cols = [['rgba(255,90,110,0.9)', '#b3243b'], ['rgba(120,220,120,0.9)', '#2f8a3a'], ['rgba(255,210,70,0.92)', '#b8860b']];
  const [c, d] = cols[(o.hue || 0) % 3];
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  const t = o.t || 0, sq = o.moving ? 1 + Math.sin(t * 12) * 0.06 : 1;
  ctx.scale(1 / sq, sq);
  ctx.fillStyle = c; ctx.strokeStyle = d; ctx.lineWidth = 1.4;
  circ(ctx, -5, -2.5, 3.6); circ(ctx, 5, -2.5, 3.6);
  ell(ctx, 0, -10, 9, 9); ctx.beginPath(); ctx.ellipse(0, -10, 9, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = c; circ(ctx, -9, -12, 3.2); circ(ctx, 9, -12, 3.2);
  circ(ctx, 0, -22, 7.5); ctx.beginPath(); ctx.arc(0, -22, 7.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = c; circ(ctx, -5.5, -28, 3); circ(ctx, 5.5, -28, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ell(ctx, -3, -25, 2.2, 1.4, -0.5); ell(ctx, -4, -14, 2.6, 1.6, -0.5);
  ctx.fillStyle = '#3a1020'; circ(ctx, 2, -23, 1.2); circ(ctx, 5.5, -23, 1.2);
  ctx.beginPath(); ctx.arc(3.8, -20, 1.6, 0.2, Math.PI - 0.2); ctx.strokeStyle = '#3a1020'; ctx.lineWidth = 1; ctx.stroke();
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, 0, -14, 11, 15); }
  ctx.restore();
}

function drawSnowball(ctx, x, y, r) {
  ctx.fillStyle = '#ffffff'; circ(ctx, x, y, r);
  ctx.fillStyle = '#cfe6f7'; circ(ctx, x + r * 0.25, y + r * 0.25, r * 0.55);
  ctx.strokeStyle = '#9ec3e0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

function drawRock(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
  ctx.fillStyle = '#6f6577';
  poly(ctx, [[-12, -3], [-7, -11], [4, -12], [12, -5], [11, 7], [2, 12], [-9, 9]]);
  ctx.fillStyle = '#8f859a'; poly(ctx, [[-8, -6], [-4, -10], [4, -10], [1, -4]]);
  ctx.strokeStyle = '#3e3645'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-7, -11); ctx.lineTo(4, -12); ctx.lineTo(12, -5); ctx.lineTo(11, 7);
  ctx.lineTo(2, 12); ctx.lineTo(-9, 9); ctx.closePath(); ctx.stroke();
  ctx.restore();
}

// 두더지 대왕과 드릴 탱크. (x, y) = 발밑 가운데
function drawBoss(ctx, x, y, b, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(b.facing || 1, 1);
  const spin = b.drill || 0;
  const shake = b.state === 'prep' ? Math.sin(t * 60) * 1.5 : 0;
  ctx.translate(shake, 0);
  ctx.fillStyle = '#2f343b'; rrect(ctx, -38, -17, 68, 17, 8.5); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const wx = -30 + i * 13;
    ctx.fillStyle = '#5b626c'; circ(ctx, wx, -8.5, 5.2);
    ctx.strokeStyle = '#2f343b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(wx + Math.cos(spin) * 4, -8.5 + Math.sin(spin) * 4); ctx.lineTo(wx - Math.cos(spin) * 4, -8.5 - Math.sin(spin) * 4); ctx.stroke();
  }
  ctx.fillStyle = '#7d8a99'; rrect(ctx, -36, -42, 62, 27, 10); ctx.fill();
  ctx.strokeStyle = '#4c5663'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); rrect(ctx, -36, -24, 62, 8, 3); ctx.clip();
  for (let i = -40; i < 30; i += 8) { ctx.fillStyle = (i / 8) % 2 === 0 ? '#ffcc33' : '#2b2b2b'; poly(ctx, [[i, -16], [i + 6, -24], [i + 10, -24], [i + 4, -16]]); }
  ctx.restore();
  ctx.fillStyle = '#5b626c'; rrect(ctx, -42, -50, 7, 14, 2); ctx.fill();
  ctx.fillStyle = '#c9d1d9';
  poly(ctx, [[24, -40], [24, -16], [58, -28]]);
  ctx.save(); ctx.beginPath(); ctx.moveTo(24, -40); ctx.lineTo(24, -16); ctx.lineTo(58, -28); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = '#8d98a3'; ctx.lineWidth = 3;
  for (let i = -1; i < 6; i++) {
    const sx = 24 + ((i * 8 + (spin * 6) % 8) + 8) % 40;
    ctx.beginPath(); ctx.moveTo(sx, -42); ctx.lineTo(sx + 6, -14); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#6f7a85'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(24, -40); ctx.lineTo(58, -28); ctx.lineTo(24, -16); ctx.stroke();
  if (b.carry) {
    ctx.save(); ctx.scale(b.facing || 1, 1);
    drawGreatBanana(ctx, (b.facing || 1) * -6, -96, 0.42, t);
    ctx.restore();
  }
  const hy = -70 + (b.state === 'tired' ? Math.sin(t * 6) * 1.5 : 0);
  ctx.fillStyle = '#7b5a96'; ell(ctx, -6, -50, 17, 13);
  ctx.fillStyle = '#b393cf'; ell(ctx, -2, -47, 9, 8);
  ctx.fillStyle = '#7b5a96'; circ(ctx, -2, hy, 14.5);
  ctx.strokeStyle = '#4e3466'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(-2, hy, 14.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f6a5b4'; ell(ctx, 12, hy + 3, 6, 4.6);
  ctx.fillStyle = '#d45a78'; ell(ctx, 16.5, hy + 2.4, 2.3, 2);
  ctx.fillStyle = '#3a2550'; ell(ctx, 6, hy + 8, 7, 2.2, 0.15);
  if (b.state === 'stunned' || b.state === 'sorry') {
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.4;
    for (const ex of [1, 9]) { ctx.beginPath(); ctx.arc(ex, hy - 3, 3, 0, Math.PI * 1.6); ctx.stroke(); }
  } else {
    ctx.fillStyle = '#16121c'; rrect(ctx, -4, hy - 6.5, 9, 6, 2.5); ctx.fill(); rrect(ctx, 6, hy - 6.5, 9, 6, 2.5); ctx.fill();
    ctx.fillRect(4, hy - 5, 3, 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-2, hy - 5.5, 3, 1.2); ctx.fillRect(8, hy - 5.5, 3, 1.2);
  }
  ctx.fillStyle = '#ffcc33'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-12, hy - 11); ctx.lineTo(-13, hy - 25); ctx.lineTo(-7, hy - 18); ctx.lineTo(-2, hy - 28);
  ctx.lineTo(3, hy - 18); ctx.lineTo(9, hy - 25); ctx.lineTo(8, hy - 11); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e63946'; circ(ctx, -2, hy - 15, 2.4);
  ctx.fillStyle = '#7b5a96'; ell(ctx, 10, -48, 5, 4); ell(ctx, -20, -48, 5, 4);
  if (b.state === 'stunned') {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + i * 2.1;
      ctx.save(); ctx.translate(-2 + Math.cos(a) * 18, hy - 22 + Math.sin(a) * 5);
      starPath(ctx, 4.5, 2, 5); ctx.fillStyle = '#ffe066'; ctx.fill(); ctx.restore();
    }
  }
  if (b.state === 'tired' || b.state === 'sorry') { ctx.fillStyle = '#7fd3ff'; ell(ctx, -16, hy - 8 + ((t * 30) % 10), 2, 3); }
  if (b.flash > 0) {
    ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffffff';
    rrect(ctx, -38, -44, 70, 44, 10); ctx.fill(); circ(ctx, -2, hy, 15);
  }
  ctx.restore();
}

// ---------- 지형 장식 ----------
function drawFlag(ctx, x, y, active, raise, t, label) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#6b4a2a'; rrect(ctx, -2, -58, 4, 58, 2); ctx.fill();
  ctx.fillStyle = '#ffd23f'; circ(ctx, 0, -59, 3.4);
  const fy = -54 + (1 - raise) * 34;
  const wv = Math.sin(t * 6) * 2;
  ctx.fillStyle = active ? '#ffd23f' : '#b7b0a3';
  ctx.beginPath(); ctx.moveTo(2, fy); ctx.quadraticCurveTo(16, fy - 3 + wv, 30, fy + 2 + wv);
  ctx.quadraticCurveTo(20, fy + 10, 30, fy + 18 - wv); ctx.quadraticCurveTo(16, fy + 15, 2, fy + 18); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = active ? '#b9850f' : '#7f786c'; ctx.lineWidth = 1.4; ctx.stroke();
  if (active && label) {
    ctx.fillStyle = '#7a3b00'; ctx.font = '10px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 14, fy + 9 + wv * 0.3);
  } else if (active) drawBananaShape(ctx, 14, fy + 9, 0.55, -0.2, '#8a5a0a');
  ctx.restore();
}

function drawSign(ctx, x, y, near, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#7a5230'; rrect(ctx, -2.5, -24, 5, 24, 2); ctx.fill();
  const by = -40 + (near ? Math.sin(t * 6) * 1.2 : 0);
  ctx.fillStyle = near ? '#ffe9a8' : '#e7c48c'; rrect(ctx, -14, by, 28, 19, 4); ctx.fill();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#7a5230'; ctx.font = 'bold 15px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, by + 10);
  ctx.restore();
}

function drawDoor(ctx, x, y, w, h, lit, need, open, t, th, mission) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#9a6a1c';
  ctx.beginPath(); ctx.moveTo(-6, h); ctx.lineTo(-6, 18); ctx.quadraticCurveTo(w / 2, -18, w + 6, 18); ctx.lineTo(w + 6, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e0aa3e';
  ctx.beginPath(); ctx.moveTo(-3, h); ctx.lineTo(-3, 19); ctx.quadraticCurveTo(w / 2, -13, w + 3, 19); ctx.lineTo(w + 3, h); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(5, h); ctx.lineTo(5, 24); ctx.quadraticCurveTo(w / 2, 2, w - 5, 24); ctx.lineTo(w - 5, h); ctx.closePath(); ctx.clip();
  const inner = ctx.createLinearGradient(0, 10, 0, h);
  inner.addColorStop(0, '#fff1b8'); inner.addColorStop(1, '#ffb347');
  ctx.fillStyle = open > 0 ? inner : '#2b1d14'; ctx.fillRect(0, 0, w, h);
  if (open > 0) {
    ctx.globalAlpha = 0.5 + Math.sin(t * 4) * 0.2; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) poly(ctx, [[w / 2, h], [w / 2 - 30 + i * 20, 0], [w / 2 - 22 + i * 20, 0]]);
    ctx.globalAlpha = 1;
  }
  const dy = -open * (h - 10);
  ctx.fillStyle = '#9a6435'; ctx.fillRect(0, dy, w, h);
  ctx.fillStyle = '#7d4f28'; for (let i = 1; i < 4; i++) ctx.fillRect(i * w / 4 - 1, dy, 2, h);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(0, dy + h * 0.38, w, 4); ctx.fillRect(0, dy + h * 0.72, w, 4);
  ctx.fillStyle = '#ffd23f'; circ(ctx, w - 14, dy + h * 0.56, 3);
  ctx.restore();
  const sp = need > 4 ? 14 : 18, rr = need > 4 ? 6 : 7;
  for (let i = 0; i < need; i++) {
    const gx = w / 2 + (i - (need - 1) / 2) * sp, gy = 6 + Math.abs(i - (need - 1) / 2) * (need > 4 ? 3.2 : 5);
    ctx.fillStyle = '#5a3a0e'; circ(ctx, gx, gy, rr);
    if (i < lit) drawMedal(ctx, gx, gy + 1, need > 4 ? 0.36 : 0.42, t + i, 1, true);
    else { ctx.fillStyle = '#8a6a3a'; circ(ctx, gx, gy, rr - 2); }
  }
  if (mission !== undefined) drawMissionBadge(ctx, w + 3, 30, mission, t);
  ctx.restore();
}

// 물음표 바위 (2칸 x 2칸). (x, y) = 왼쪽 위
function drawQuizRock(ctx, x, y, t, near, game) {
  ctx.save(); ctx.translate(x + 32, y + 34);
  const b = Math.sin(t * 3) * 1.5;
  if (near) {
    const gl = ctx.createRadialGradient(0, -4, 10, 0, -4, 52);
    gl.addColorStop(0, 'rgba(255,240,120,0.5)'); gl.addColorStop(1, 'rgba(255,240,120,0)');
    ctx.fillStyle = gl; circ(ctx, 0, -4, 52);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ell(ctx, 0, 28, 30, 5);
  ctx.fillStyle = '#6f5f94';
  ctx.beginPath(); ctx.moveTo(-31, 30); ctx.quadraticCurveTo(-36, -6, -18, -26); ctx.quadraticCurveTo(0, -38, 20, -27);
  ctx.quadraticCurveTo(37, -8, 31, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9a8cc4';
  ctx.beginPath(); ctx.moveTo(-26, 24); ctx.quadraticCurveTo(-30, -4, -15, -21); ctx.quadraticCurveTo(0, -31, 16, -22);
  ctx.quadraticCurveTo(29, -6, 26, 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ell(ctx, -12, -18, 9, 4, -0.5);
  ctx.strokeStyle = '#3e3160'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-31, 30); ctx.quadraticCurveTo(-36, -6, -18, -26); ctx.quadraticCurveTo(0, -38, 20, -27);
  ctx.quadraticCurveTo(37, -8, 31, 30); ctx.stroke();
  ctx.font = '40px "Black Han Sans", Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#3e3160'; ctx.strokeText('?', 0, -2 + b);
  ctx.fillStyle = '#ffd23f'; ctx.fillText('?', 0, -2 + b);
  const icon = { add: '+', sub: '−', diff: '◎', maze: '↯', memory: '♥', word: 'A', sentence: 'Aa', order: '⇄', count: '#' }[game] || '';
  if (icon) {
    ctx.fillStyle = '#ffffff'; circ(ctx, 21, -21, 9);
    ctx.strokeStyle = '#3e3160'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(21, -21, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3e3160'; ctx.font = '14px Jua, sans-serif'; ctx.fillText(icon, 21, -20);
  }
  for (let i = 0; i < 3; i++) {
    const a = t * 2 + i * 2.1;
    ctx.save(); ctx.translate(Math.cos(a) * 30, -10 + Math.sin(a * 1.3) * 18); ctx.rotate(a);
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
    starPath(ctx, 3.4, 1.2, 4); ctx.fillStyle = '#fff6b0'; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

// ---------- 숫자 블록 퍼즐 ----------
// 문제판: 칠판 + 나무 기둥 두 개. (cx, bottom) = 칠판 아래 가운데, floorY = 바닥 높이
const NUM_TAB = { count: '몇 개?', add: '더하기', sub: '빼기', big: '크기 비교', next: '다음 숫자', word: 'ENGLISH' };
function chalkText(ctx, text, x, y, size, color, font) {
  ctx.font = `${size}px ${font || 'Jua, sans-serif'}`;
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillText(text, x + 1, y + 1.5);
  ctx.fillStyle = color || '#fffbe8'; ctx.fillText(text, x, y);
}
function numBoardObj(ctx, kind, x, y, r) {
  if (kind === 'star') { ctx.save(); ctx.translate(x, y); starPath(ctx, r * 1.15, r * 0.5, 5); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#a8740a'; ctx.stroke(); ctx.restore(); }
  else if (kind === 'heart') drawHeartShape(ctx, x, y + 1, r / 9.5);
  else drawBananaShape(ctx, x, y, r / 8.5, -0.25);
}
// 수식 글자들을 나란히 놓고 각 글자의 가운데 x 를 돌려줘요
function chalkRow(ctx, toks, cx, y, size) {
  ctx.font = `${size}px Jua, sans-serif`;
  const gap = size * 0.28;
  const ws = toks.map((t) => ctx.measureText(t.s).width);
  const total = ws.reduce((a, w) => a + w, 0) + gap * (toks.length - 1);
  let x = cx - total / 2;
  const mids = [];
  toks.forEach((t, i) => {
    const m = x + ws[i] / 2;
    mids.push(m);
    chalkText(ctx, t.s, m, y, size, t.c);
    x += ws[i] + gap;
  });
  return mids;
}
function chalkDots(ctx, n, cx, y, color) {
  const rows = Math.ceil(n / 5);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / 5), c = i % 5, cnt = r < rows - 1 ? 5 : n - r * 5;
    ctx.fillStyle = color || '#ffe9a8';
    circ(ctx, cx + (c - (cnt - 1) / 2) * 8, y + r * 8, 2.9);
  }
}
function drawNumBoard(ctx, cx, bottom, floorY, q, st) {
  const W = 176, H = 64, t = st.t;
  const bob = st.near && !st.solved ? Math.sin(t * 5) * 1 : 0;
  const L0 = cx - W / 2, top = bottom - H + bob;
  ctx.save();
  // 기둥
  for (const px of [cx - 32, cx + 32]) {
    ctx.fillStyle = '#6b4321'; ctx.fillRect(px - 3.5, bottom - 6, 7, floorY - bottom + 6);
    ctx.fillStyle = '#9a6a3a'; ctx.fillRect(px - 3.5, bottom - 6, 2.5, floorY - bottom + 6);
  }
  // 반짝 테두리 (가까이 오면)
  if (st.near && !st.solved) {
    ctx.fillStyle = `rgba(255,236,140,${0.28 + Math.sin(t * 6) * 0.12})`;
    rrect(ctx, L0 - 6, top - 6, W + 12, H + 12, 12); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; rrect(ctx, L0 + 2, top + 4, W, H, 9); ctx.fill();
  ctx.fillStyle = '#a8703a'; rrect(ctx, L0, top, W, H, 9); ctx.fill();
  ctx.fillStyle = '#c98f4f'; rrect(ctx, L0 + 1.5, top + 1.5, W - 3, 4, 2); ctx.fill();
  const gr = ctx.createLinearGradient(0, top + 5, 0, top + H - 5);
  gr.addColorStop(0, st.solved ? '#2f6b55' : '#2e5e4e'); gr.addColorStop(1, st.solved ? '#24523f' : '#22463b');
  ctx.fillStyle = gr; rrect(ctx, L0 + 5, top + 5, W - 10, H - 10, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ell(ctx, cx - 40, top + 20, 30, 7, -0.2); ell(ctx, cx + 46, top + 44, 26, 6, 0.2);
  // 위쪽 이름표
  const tab = NUM_TAB[q.kind] || '';
  if (tab) {
    ctx.font = '12px Jua, sans-serif';
    const tw = Math.max(44, ctx.measureText(tab).width + 16);
    ctx.fillStyle = q.kind === 'word' ? '#7ec8ff' : '#ffd23f'; rrect(ctx, cx - tw / 2, top - 10, tw, 16, 8); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#4a3014'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tab, cx, top - 1.5);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const Y = '#ffe066', ans = String(q.answer);
  const qm = (solvedTxt) => (st.solved ? { s: solvedTxt, c: Y } : { s: '?', c: Y });
  switch (q.kind) {
    case 'count': {
      const n = q.n, per = n <= 5 ? n : n <= 10 ? 5 : 6, rows = Math.ceil(n / per);
      const sp = 22, r = 8.5;
      const shown = st.countT >= 0 ? Math.min(n, Math.floor(st.countT / 0.55) + 1) : 0;
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / per), col = i % per, cnt = row < rows - 1 ? per : n - row * per;
        const x = cx - 14 + (col - (cnt - 1) / 2) * sp, y = top + (rows === 1 ? 33 : 22 + row * 21);
        const hi = i < shown;
        if (hi) { ctx.fillStyle = 'rgba(255,240,150,0.35)'; circ(ctx, x, y, r + 3); }
        numBoardObj(ctx, q.obj, x, y + Math.sin(t * 4 + i) * 0.8, r);
        if (hi) chalkText(ctx, String(i + 1), x, y - 13, 11, Y);
      }
      if (st.solved) chalkText(ctx, ans, L0 + W - 22, top + 33, 26, Y);
      else chalkText(ctx, '?', L0 + W - 22, top + 33 + Math.sin(t * 4) * 1.5, 26, Y);
      break;
    }
    case 'add': case 'sub': {
      const op = q.kind === 'add' ? '+' : '−';
      const y0 = top + (q.dots ? 25 : 33);
      let toks;
      if (q.miss) toks = [{ s: String(q.a) }, { s: op }, qm(ans), { s: '=' }, { s: String(q.a + q.b) }];
      else toks = [{ s: String(q.a) }, { s: op }, { s: String(q.b) }, { s: '=' }, qm(ans)];
      const mids = chalkRow(ctx, toks, cx, y0, 28);
      if (q.dots) { chalkDots(ctx, q.a, mids[0], top + 47); chalkDots(ctx, q.b, mids[2], top + 47, q.kind === 'sub' ? '#ff9f9f' : '#ffe9a8'); }
      break;
    }
    case 'big': {
      chalkText(ctx, q.small ? '가장 작은 수는?' : '가장 큰 수는?', cx, top + 26, 21);
      const arrow = q.small ? '▼' : '▲';
      chalkText(ctx, st.solved ? `${arrow} ${ans}` : `${arrow} ? ${arrow}`, cx, top + 47, 17, Y);
      break;
    }
    case 'next': {
      const toks = q.seq.map((v) => ({ s: String(v) + ',' }));
      toks.push(qm(ans));
      chalkRow(ctx, toks, cx, top + 33, 25);
      break;
    }
    case 'word': {
      ctx.font = '34px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.fillStyle = '#000'; ctx.fillText(q.pic, cx - 44, top + 33 + Math.sin(t * 3) * 1.5);
      if (st.solved) {
        chalkText(ctx, q.word, cx + 30, top + 25, 24, Y, 'Andika, "Comic Sans MS", sans-serif');
        chalkText(ctx, q.ko, cx + 30, top + 47, 14);
      } else {
        chalkText(ctx, q.ko, cx + 30, top + 25, 17);
        chalkText(ctx, '영어로?', cx + 30, top + 46, 13, Y);
      }
      break;
    }
    default: break;
  }
  if (st.solved) {
    const k = Math.min(1, st.doneT * 3);
    ctx.save(); ctx.translate(L0 + W - 10, top + 8); ctx.scale(k, k); ctx.rotate(Math.sin(t * 3) * 0.2);
    starPath(ctx, 11, 5, 5); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#a8740a'; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
// 숫자 블록 위의 글자. (x, y) = 블록 가운데
function drawNumLabel(ctx, x, y, label, st) {
  ctx.save(); ctx.translate(x, y);
  if (st.glow) {
    const a = 0.45 + Math.sin(st.t * 8) * 0.25;
    ctx.fillStyle = `rgba(255,230,90,${a})`; rrect(ctx, -19, -19, 38, 38, 8); ctx.fill();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const word = /[a-z]/i.test(label);
  let size = word ? 15 : label.length > 1 ? 19 : 22;
  const font = word ? 'Andika, "Comic Sans MS", sans-serif' : '"Black Han Sans", Jua, sans-serif';
  ctx.font = `${size}px ${font}`;
  const w = ctx.measureText(label).width;
  if (w > 26) { size = Math.max(9, size * 26 / w); ctx.font = `${size}px ${font}`; }
  ctx.fillStyle = st.wrong ? '#9b8a70' : '#5a3410';
  ctx.fillText(label, 0, 1);
  if (st.wrong) {
    ctx.strokeStyle = 'rgba(214,64,64,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); ctx.stroke();
  }
  ctx.restore();
}
// 금빛 우리. (x, y) = 왼쪽 위, w x h 크기
function drawNumCage(ctx, x, y, w, h, t, near) {
  ctx.save(); ctx.translate(x, y);
  const gl = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.75);
  gl.addColorStop(0, `rgba(255,230,120,${near ? 0.35 : 0.2})`); gl.addColorStop(1, 'rgba(255,230,120,0)');
  ctx.fillStyle = gl; circ(ctx, w / 2, h / 2, w * 0.75);
  const gold = '#f2c14e', dark = '#a8740a', light = '#fff1a8';
  // 지붕 (둥근 돔)
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.moveTo(-2, 10); ctx.quadraticCurveTo(w / 2, -14, w + 2, 10); ctx.lineTo(w + 2, 14); ctx.lineTo(-2, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = gold;
  ctx.beginPath(); ctx.moveTo(1, 10); ctx.quadraticCurveTo(w / 2, -10, w - 1, 10); ctx.lineTo(w - 1, 12); ctx.lineTo(1, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark; circ(ctx, w / 2, -2, 4.5); ctx.fillStyle = light; circ(ctx, w / 2 - 1, -3, 1.6);
  // 창살
  const n = 6;
  for (let i = 0; i < n; i++) {
    const bx = 3 + (i * (w - 6)) / (n - 1);
    ctx.fillStyle = dark; ctx.fillRect(bx - 2.2, 10, 4.4, h - 14);
    ctx.fillStyle = gold; ctx.fillRect(bx - 1.4, 10, 2.8, h - 14);
    ctx.fillStyle = light; ctx.fillRect(bx - 1.1, 12, 1, h - 20);
  }
  ctx.fillStyle = dark; ctx.fillRect(-2, h * 0.5 - 2.5, w + 4, 5);
  ctx.fillStyle = gold; ctx.fillRect(-1, h * 0.5 - 1.5, w + 2, 3);
  ctx.fillStyle = dark; rrect(ctx, -3, h - 7, w + 6, 7, 2); ctx.fill();
  ctx.fillStyle = gold; rrect(ctx, -2, h - 6, w + 4, 4, 2); ctx.fill();
  // 자물쇠 (물음표)
  const sw = near ? Math.sin(t * 7) * 0.18 : Math.sin(t * 2) * 0.06;
  ctx.save(); ctx.translate(w - 10, h * 0.6); ctx.rotate(sw);
  ctx.strokeStyle = '#8a8f98'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 2, 5.5, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; rrect(ctx, -9, 2, 18, 15, 3.5); ctx.fill();
  ctx.strokeStyle = '#a8740a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#7a4a10'; ctx.font = '13px "Black Han Sans", Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 10);
  ctx.restore();
  ctx.restore();
}

// ---------- 배경 ----------
function caveProps(ctx, th, camX, camY, vw, vh, t) {
  const off = camX * 0.3;
  if (th.art === 'mushroom') {
    const step = 170;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const x = i * step - off + (hash2(i, 5) % 60);
      const h = 120 + (hash2(i, 9) % 140), w = 60 + (hash2(i, 13) % 60);
      const baseY = vh + 30 - camY * 0.05;
      ctx.fillStyle = 'rgba(200,240,230,0.13)'; ctx.fillRect(x - w * 0.09, baseY - h, w * 0.18, h);
      ctx.fillStyle = (hash2(i, 3) % 2) ? 'rgba(176,98,214,0.32)' : 'rgba(224,90,138,0.3)';
      ctx.beginPath(); ctx.ellipse(x, baseY - h, w * 0.6, w * 0.32, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(143,247,211,0.45)';
      circ(ctx, x - w * 0.2, baseY - h - w * 0.12, 3); circ(ctx, x + w * 0.18, baseY - h - w * 0.18, 2.5);
    }
    for (let i = 0; i < 26; i++) {
      const fx = ((hash2(i, 51) % 1000) / 1000 * (vw + 60) + Math.sin(t * 0.7 + i) * 30 - camX * 0.6) % (vw + 60);
      const fy = ((hash2(i, 57) % 1000) / 1000 * vh + Math.cos(t * 0.9 + i) * 20) % vh;
      const px = (fx + vw + 60) % (vw + 60) - 30;
      const a = 0.4 + 0.4 * Math.sin(t * 3 + i * 2);
      ctx.fillStyle = `rgba(143,247,211,${a * 0.35})`; circ(ctx, px, fy, 6);
      ctx.fillStyle = `rgba(230,255,240,${a})`; circ(ctx, px, fy, 1.8);
    }
  } else if (th.art === 'dino') {
    const step = 420;
    ctx.strokeStyle = 'rgba(243,230,204,0.22)'; ctx.fillStyle = 'rgba(243,230,204,0.18)'; ctx.lineCap = 'round';
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const x = i * step - off + (hash2(i, 7) % 80), by = vh * 0.82 - camY * 0.04;
      if (hash2(i, 11) % 2) {
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(x - 90, by - 30); ctx.quadraticCurveTo(x - 10, by - 80, x + 60, by - 60);
        ctx.quadraticCurveTo(x + 110, by - 70, x + 120, by - 160); ctx.stroke();
        ctx.lineWidth = 4;
        for (let k = 0; k < 7; k++) { const rx = x - 50 + k * 14; ctx.beginPath(); ctx.moveTo(rx, by - 60 + k); ctx.quadraticCurveTo(rx + 6, by - 28, rx - 4, by - 10); ctx.stroke(); }
        ell(ctx, x + 124, by - 168, 16, 10, -0.3);
        ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 30, by - 40); ctx.lineTo(x - 36, by + 10); ctx.moveTo(x + 30, by - 50); ctx.lineTo(x + 36, by + 10); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(x, by - 70, 46, 30, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = th.bgBot ? 'rgba(111,70,38,0.55)' : 'rgba(0,0,0,0.2)'; circ(ctx, x + 12, by - 78, 9);
        ctx.fillStyle = 'rgba(243,230,204,0.18)';
        for (let k = 0; k < 5; k++) poly(ctx, [[x + 10 + k * 7, by - 48], [x + 13 + k * 7, by - 38], [x + 16 + k * 7, by - 48]]);
      }
    }
  } else if (th.art === 'candy') {
    const step = 190;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const x = i * step - off + (hash2(i, 21) % 70), by = vh + 20 - camY * 0.05;
      const kind = hash2(i, 23) % 3;
      if (kind === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 3, by - 150, 6, 150);
        ctx.fillStyle = 'rgba(255,111,181,0.35)'; circ(ctx, x, by - 160, 34);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 6;
        ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) { const r = a * 2.6; ctx.lineTo(x + Math.cos(a) * r, by - 160 + Math.sin(a) * r); } ctx.stroke();
      } else if (kind === 1) {
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by - 170); ctx.arc(x + 22, by - 170, 22, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(230,57,70,0.35)'; ctx.lineWidth = 12; ctx.setLineDash([10, 12]);
        ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by - 170); ctx.stroke(); ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(242,194,122,0.4)'; poly(ctx, [[x - 30, by - 100], [x + 30, by - 100], [x, by]]);
        ctx.fillStyle = 'rgba(160,231,255,0.4)'; circ(ctx, x - 14, by - 112, 20);
        ctx.fillStyle = 'rgba(255,156,207,0.45)'; circ(ctx, x + 14, by - 116, 22);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; circ(ctx, x, by - 138, 18);
      }
    }
    const sp = ['#ffffff', '#ffe066', '#7bd88f', '#4fc3f7', '#ff6fb5'];
    for (let i = 0; i < 30; i++) {
      const sx = ((hash2(i, 61) % 1000) / 1000 * (vw + 40) + t * 8 - camX * 0.5) % (vw + 40);
      const sy = ((hash2(i, 67) % 1000) / 1000 * vh + t * 14 * ((i % 3) + 1)) % vh;
      ctx.save(); ctx.translate((sx + vw + 40) % (vw + 40) - 20, sy); ctx.rotate(t + i);
      ctx.globalAlpha = 0.55; ctx.fillStyle = sp[i % 5]; ctx.fillRect(-4, -1.2, 8, 2.4); ctx.restore();
    }
  }
}

function drawBackground(ctx, th, camX, camY, vw, vh, t, horizonY) {
  if (th.bg && typeof BG_ART !== 'undefined' && BG_ART[th.bg]) { BG_ART[th.bg](ctx, th, camX, camY, vw, vh, t, horizonY); return; }
  drawBackgroundBase(ctx, th, camX, camY, vw, vh, t, horizonY);
}
function drawBackgroundBase(ctx, th, camX, camY, vw, vh, t, horizonY) {
  const g = ctx.createLinearGradient(0, 0, 0, vh);
  g.addColorStop(0, th.bgTop); g.addColorStop(1, th.bgBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
  if (th.art === 'jungle') {
    const hy = horizonY - camY;
    ctx.fillStyle = 'rgba(255,248,200,0.5)'; circ(ctx, vw * 0.82, 74 - camY * 0.05, 46);
    ctx.fillStyle = '#fff3b0'; circ(ctx, vw * 0.82, 74 - camY * 0.05, 32);
    for (let i = 0; i < 6; i++) {
      const span = vw + 320;
      const cx = ((((i * 290 + t * 6 - camX * 0.12) % span) + span) % span) - 160;
      const cy = 46 + ((i * 53) % 90) - camY * 0.08;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ell(ctx, cx, cy, 34, 13); ell(ctx, cx - 22, cy + 5, 22, 10); ell(ctx, cx + 24, cy + 4, 24, 11);
    }
    ctx.fillStyle = th.far;
    ctx.beginPath(); ctx.moveTo(0, vh);
    for (let x = 0; x <= vw + 20; x += 20) {
      const wx = x + camX * 0.25;
      ctx.lineTo(x, hy - 70 - 34 * Math.sin(wx * 0.006) - 16 * Math.sin(wx * 0.017));
    }
    ctx.lineTo(vw, vh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = th.farDark;
    ctx.beginPath(); ctx.moveTo(0, vh);
    for (let x = 0; x <= vw + 20; x += 20) {
      const wx = x + camX * 0.45;
      ctx.lineTo(x, hy - 26 - 22 * Math.sin(wx * 0.009 + 1) - 10 * Math.sin(wx * 0.023));
    }
    ctx.lineTo(vw, vh); ctx.closePath(); ctx.fill();
    const step = 230;
    const off = camX * 0.5;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const tx = i * step - off + (hash2(i, 7) % 80);
      const baseY = hy - 18 - (hash2(i, 3) % 20);
      const th2 = 70 + (hash2(i, 5) % 40);
      ctx.strokeStyle = th.treeDark; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx, baseY + 30); ctx.quadraticCurveTo(tx + 10, baseY - th2 / 2, tx + 4, baseY - th2); ctx.stroke();
      ctx.fillStyle = th.tree;
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.62;
        ctx.save(); ctx.translate(tx + 4, baseY - th2); ctx.rotate(a);
        ell(ctx, 22, 0, 24, 6.5); ctx.restore();
      }
      ctx.fillStyle = '#ffd23f'; circ(ctx, tx + 1, baseY - th2 + 7, 3.5); circ(ctx, tx + 7, baseY - th2 + 8, 3.5);
    }
    return;
  }
  // 동굴 배경: 먼 바위, 빛줄기, 테마 소품
  const off = camX * 0.3, offY = camY * 0.3;
  const step = 120;
  ctx.fillStyle = th.far;
  for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
    const x = i * step - off;
    const h1 = 40 + (hash2(i, 11) % 90), h2 = 30 + (hash2(i, 13) % 80);
    const topY = -offY % 400 - 60;
    poly(ctx, [[x - 26, topY], [x + 26, topY], [x + (hash2(i, 2) % 10) - 5, topY + h1 + 60]]);
    const by = vh + 40;
    poly(ctx, [[x + 30, by], [x + 86, by], [x + 58, by - h2 - 40]]);
  }
  ctx.fillStyle = th.farDark;
  const off2 = camX * 0.5;
  for (let i = Math.floor(off2 / 200) - 1; i < Math.floor((off2 + vw) / 200) + 2; i++) {
    const x = i * 200 - off2 + (hash2(i, 17) % 60);
    const w = 40 + (hash2(i, 19) % 40);
    rrect(ctx, x, vh * 0.15 + (hash2(i, 23) % 80) - camY * 0.08, w, vh * 1.2, w / 2); ctx.fill();
  }
  caveProps(ctx, th, camX, camY, vw, vh, t);
  if (th.props && typeof PROP_ART !== 'undefined' && PROP_ART[th.props]) PROP_ART[th.props](ctx, th, camX, camY, vw, vh, t);
  // 빛줄기
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const x = ((i * 0.37 + 0.15) * vw + Math.sin(t * 0.2 + i) * 40 - camX * 0.1) % (vw + 200);
    const gr = ctx.createLinearGradient(0, 0, 0, vh);
    gr.addColorStop(0, 'rgba(255,255,230,0.09)'); gr.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = gr;
    poly(ctx, [[x, 0], [x + 70, 0], [x + 170, vh], [x + 60, vh]]);
  }
  ctx.restore();
  if (th.art === 'ice') {
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 26; i++) {
      const x = ((hash2(i, 31) % 1000) / 1000 * (vw + 40) + t * 12 * ((i % 3) + 1) - camX * 0.2) % (vw + 40);
      const y = (((hash2(i, 37) % 1000) / 1000 * vh + t * 20 * ((i % 2) + 1)) % vh);
      circ(ctx, (x + vw + 40) % (vw + 40) - 20, y, 1.4 + (i % 3));
    }
    ctx.globalAlpha = 1;
  }
  if (th.glow) {
    const gg = ctx.createLinearGradient(0, vh * 0.55, 0, vh);
    gg.addColorStop(0, 'rgba(255,90,31,0)'); gg.addColorStop(1, 'rgba(255,90,31,0.28)');
    ctx.fillStyle = gg; ctx.fillRect(0, vh * 0.55, vw, vh * 0.45);
    ctx.fillStyle = '#ffb347';
    for (let i = 0; i < 18; i++) {
      const sp = 20 + (i % 5) * 9;
      const x = ((hash2(i, 41) % 1000) / 1000 * vw + Math.sin(t + i) * 20 + vw) % vw;
      const y = vh - ((t * sp + (hash2(i, 43) % 1000)) % (vh + 20));
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3 + i);
      circ(ctx, x, y, 1.6);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- 이야기 장면 ----------
function drawBananaTree(ctx, x, y, s, full, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -70, 4, -140); ctx.stroke();
  ctx.strokeStyle = '#5e3e22'; ctx.lineWidth = 3;
  for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-6 + i * 1.4, -i * 20); ctx.lineTo(8 + i * 1.2, -i * 20 - 4); ctx.stroke(); }
  ctx.fillStyle = '#3fae4f';
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.5 + Math.sin(t * 1.5 + k) * 0.04;
    ctx.save(); ctx.translate(4, -140); ctx.rotate(a); ell(ctx, 48, 0, 52, 13); ctx.restore();
  }
  if (full) {
    for (let i = 0; i < 9; i++) {
      const bx = -34 + (i % 5) * 18 + (i > 4 ? 9 : 0), by = -126 + (i > 4 ? 18 : 0);
      drawBananaShape(ctx, bx, by, 1.1, 1.4 + (i % 3) * 0.2);
    }
  }
  ctx.restore();
}
function drawPedestal(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#c9a26b'; rrect(ctx, -26, -26, 52, 26, 5); ctx.fill();
  ctx.fillStyle = '#e0bd84'; rrect(ctx, -32, -32, 64, 9, 4); ctx.fill();
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; rrect(ctx, -26, -26, 52, 26, 5); ctx.stroke();
  ctx.restore();
}

function drawStoryScene(ctx, key, w, h, t) {
  if (typeof STORY_ART !== 'undefined' && STORY_ART[key]) { STORY_ART[key](ctx, w, h, t); return; }
  const groundY = h * 0.85;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (key === 'theft') { sky.addColorStop(0, '#5f6fb5'); sky.addColorStop(1, '#c9a7d8'); }
  else { sky.addColorStop(0, '#6fc8f5'); sky.addColorStop(1, '#d4f3ff'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = key === 'theft' ? '#7d90c8' : '#a5dca0';
  ctx.beginPath(); ctx.moveTo(0, groundY);
  for (let x = 0; x <= w; x += 20) ctx.lineTo(x, groundY - 60 - 30 * Math.sin(x * 0.008));
  ctx.lineTo(w, groundY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9c6839'; ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = '#5cc94a'; ctx.fillRect(0, groundY - 4, w, 12);
  const s = Math.min(w, h) / 410;
  if (key === 'village' || key === 'ending') {
    drawBananaTree(ctx, w * 0.22, groundY, s * 1.1, true, t);
    drawPedestal(ctx, w * 0.45, groundY, s * 1.6);
    drawGreatBanana(ctx, w * 0.45, groundY - 92 * s, s * 0.9, t);
    drawMoongchi(ctx, w * 0.7, groundY, { facing: -1, pose: key === 'ending' ? 'cheer' : 'chest', walk: t * 8, t, scale: s * 2.2, costume: 0 });
    if (key === 'ending') {
      ctx.save(); ctx.globalAlpha = 0.95;
      drawBoss(ctx, w * 0.9, groundY, { facing: -1, state: 'sorry', drill: t * 4 }, t);
      ctx.restore();
      for (let i = 0; i < 40; i++) {
        const cx = (hash2(i, 3) % 1000) / 1000 * w, sp = 40 + (i % 5) * 20;
        const cy = ((t * sp + (hash2(i, 9) % 1000)) % (h + 40)) - 20;
        ctx.fillStyle = ['#ff4d6d', '#ffd23f', '#4fc3f7', '#7bd88f', '#c77dff'][i % 5];
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 3 + i); ctx.fillRect(-3, -5, 6, 10); ctx.restore();
      }
    }
  } else if (key === 'theft') {
    drawBananaTree(ctx, w * 0.22, groundY, s * 1.1, false, t);
    drawPedestal(ctx, w * 0.45, groundY, s * 1.6);
    ctx.fillStyle = '#2b1d14'; ell(ctx, w * 0.66, groundY + 6, 60 * s, 14 * s);
    const bob = Math.sin(t * 3) * 4;
    drawBoss(ctx, w * 0.66, groundY + bob, { facing: -1, state: 'idle', drill: t * 14, carry: true }, t);
    for (let i = 0; i < 7; i++) {
      const a = t * 2 + i;
      drawBananaShape(ctx, w * 0.55 + Math.cos(a) * 60 * s, groundY - 140 * s + Math.sin(a * 1.3) * 30 * s, 1.4 * s, a);
    }
    drawMoongchi(ctx, w * 0.1, groundY, { facing: 1, pose: 'hurt', t, scale: s * 2.2, costume: 0 });
  } else if (key === 'go') {
    ctx.fillStyle = '#7a4f2b'; ctx.fillRect(0, groundY, w, h - groundY);
    const bands = ['#7be3b5', '#eec67a', '#d1a66b', '#8fd6f0', '#ff9ccf', '#3d2b2b'];
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, groundY + 14 + i * 9, w, 9); });
    drawMoongchi(ctx, w * 0.5, groundY, { facing: 1, pose: 'punchD', t, scale: s * 2.4, costume: 0 });
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = '#9c6839';
      const a = t * 4 + i;
      ctx.fillRect(w * 0.5 + Math.cos(a) * 40 * s, groundY - 10 - Math.abs(Math.sin(a)) * 40 * s, 8, 8);
    }
    drawKingBanana(ctx, w * 0.8, groundY - 70 * s, s * 2, t);
  }
}
