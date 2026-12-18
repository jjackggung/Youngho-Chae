// 그림 2: 금메달, 티라노 대왕, 미션 물건(탁자, 고드름, 곰, 유령, 노래 상자, 거미…), 새 단계의 테마와 배경
'use strict';

// ---------- 새 단계 테마 (블록 무늬는 art 값이 가리키는 옛 무늬를 빌려 써요) ----------
(function addStageThemes() {
  const base = (k) => JSON.parse(JSON.stringify(THEMES[k]));
  const sky = { sky: true, cave: false };
  THEMES.desert = Object.assign(base('sand'), sky, {
    key: 'desert', art: 'sand', bg: 'desert',
    bgTop: '#5db8ee', bgBot: '#ffe9bc', far: '#f0c47e', farDark: '#dca35e',
    wall: { base: '#b98a55', dark: '#9c7244', light: '#c99a62' },
  });
  THEMES.sea = Object.assign(base('sand'), sky, {
    key: 'sea', art: 'sand', bg: 'sea',
    bgTop: '#58b4ee', bgBot: '#d9f3ff', far: '#2f8fd0', farDark: '#1f6fae',
    soft: { base: '#f0d395', dark: '#d9b874', light: '#fdebc2', speck: '#c4a062' },
    top: { base: '#fff3d2', dark: '#ecd49a', light: '#ffffff' },
    medium: { base: '#cfc0a8', dark: '#ad9e86', light: '#ebe0cc' },
    hard: { base: '#56707f', dark: '#3f5461', light: '#7893a3', accent: '#8fd0c4' },
    wall: { base: '#a8885e', dark: '#8f724c', light: '#b8986c' },
    bedrock: { base: '#34485a', dark: '#243444', light: '#46607a' },
    crystal: ['#ff9ec4', '#ffe4f0', '#d9588f'],
    outline: 'rgba(40,40,60,0.5)', platform: '#b98a52', spike: '#f0f6ff', ladder: 'rope',
  });
  THEMES.land = Object.assign(base('jungle'), { key: 'land', art: 'jungle', bg: 'land', bgTop: '#7ccdf5', bgBot: '#e6f8ff' });
  THEMES.volcano = Object.assign(base('lava'), { key: 'volcano', art: 'lava', props: 'volcano', bgTop: '#4a1a1c', bgBot: '#170707' });
  THEMES.dark = Object.assign(base('dino'), {
    key: 'dark', art: 'dino', props: 'dark',
    bgTop: '#2a2233', bgBot: '#0d0a11', far: '#241d2c', farDark: '#1a1420', bone: '#cfc3ad',
    soft: { base: '#6e5a48', dark: '#594838', light: '#86705a', speck: '#4a3b2e' },
    top: { base: '#7d8a5a', dark: '#5f6b42', light: '#a0ad78' },
    medium: { base: '#6f6a78', dark: '#57525f', light: '#8c8796' },
    hard: { base: '#3f3a4a', dark: '#2c2834', light: '#5a5468', accent: '#8a83a0' },
    wall: { base: '#3a3030', dark: '#2e2626', light: '#463a3a' },
    bedrock: { base: '#231e28', dark: '#17131b', light: '#332c3a' },
    crystal: ['#ffd36e', '#fff6d0', '#c9951c'],
    outline: 'rgba(0,0,0,0.6)', platform: '#7a5a3a', spike: '#cfc6d6', ladder: 'rope',
  });
  THEMES.forest = Object.assign(base('mushroom'), sky, {
    key: 'forest', art: 'mushroom', bg: 'forest', night: true,
    bgTop: '#10163a', bgBot: '#3b3262', far: '#262b4c', farDark: '#191d34',
    soft: { base: '#3f3b35', dark: '#2f2c27', light: '#55504a', speck: '#25231f' },
    top: { base: '#4f7a4a', dark: '#355a33', light: '#86ad7a' },
    medium: { base: '#6a5a7a', dark: '#524562', light: '#8a7a9c' },
    hard: { base: '#4a3a30', dark: '#352a22', light: '#6a5444', accent: '#7aa070' },
    wall: { base: '#262a22', dark: '#1c1f19', light: '#30352b' },
    bedrock: { base: '#1f2128', dark: '#14161b', light: '#2c2f38' },
    crystal: ['#b6f0a0', '#effff0', '#5fae4f'],
    outline: 'rgba(5,8,5,0.65)', platform: '#8a3a4a', spike: '#c9d3dc', ladder: 'vine',
  });
  THEMES.echo = Object.assign(base('ice'), {
    key: 'echo', art: 'ice', slippery: false, props: 'echo',
    bgTop: '#3a3a78', bgBot: '#110e28', far: '#2c2c5e', farDark: '#211f48',
    soft: { base: '#5a5f9a', dark: '#474b80', light: '#7378b4', speck: '#3c3f6e' },
    top: { base: '#c3c9ff', dark: '#8a92e0', light: '#eceeff' },
    medium: { base: '#8a7ae0', dark: '#6a5ac0', light: '#b8acff' },
    hard: { base: '#2f2a5a', dark: '#211d44', light: '#463f7e', accent: '#9a8cff' },
    wall: { base: '#2a2850', dark: '#211f42', light: '#33305e' },
    bedrock: { base: '#1c1a36', dark: '#121026', light: '#2a2750' },
    crystal: ['#7fe0ff', '#ffffff', '#3d8fd0'],
    outline: 'rgba(10,8,40,0.6)', platform: '#7a6aa0', spike: '#dfe6ff', ladder: 'ice',
  });
  THEMES.spider = Object.assign(base('sand'), {
    key: 'spider', art: 'sand', props: 'spider',
    bgTop: '#4a4152', bgBot: '#161219', far: '#3a3242', farDark: '#2a2430',
    soft: { base: '#a8957e', dark: '#8c7a64', light: '#c2b09a', speck: '#6e604f' },
    top: { base: '#cdbfaa', dark: '#a8997f', light: '#e6dccb' },
    medium: { base: '#7e7088', dark: '#62566c', light: '#9c8fa6' },
    hard: { base: '#4a3f52', dark: '#352c3c', light: '#66587a', accent: '#9a8aac' },
    wall: { base: '#4a3e40', dark: '#3c3234', light: '#574a4c' },
    bedrock: { base: '#2a2230', dark: '#1c1620', light: '#3a3042' },
    crystal: ['#c77dff', '#f1d4ff', '#7b3fd0'],
    outline: 'rgba(20,10,20,0.6)', platform: '#7a6050', spike: '#e0d8e6', ladder: 'rope',
  });
  THEMES.trex = Object.assign(base('boss'), {
    key: 'trex', art: 'boss', props: 'trex',
    bgTop: '#3a1d2e', bgBot: '#120910', far: '#2c1624', farDark: '#1f0f19',
    wall: { base: '#4a3a44', dark: '#3a2c35', light: '#5a4854' },
    bedrock: { base: '#5a4a52', dark: '#40343a', light: '#74626c' },
  });
  for (const k in THEMES) if (!THEMES[k].art) THEMES[k].art = THEMES[k].key;
})();

// ---------- 금메달 ----------
// 유리 방울 속 금메달. 펀치하면 방울에 금이 가고, 세 번이면 와장창!
function drawMedal(ctx, x, y, s, t, alpha, noGlow, cracks) {
  ctx.save(); ctx.translate(x, y);
  if (alpha !== undefined) ctx.globalAlpha *= alpha;
  const bubble = cracks !== undefined && cracks !== null;
  if (!noGlow) {
    const gl = ctx.createRadialGradient(0, 0, 3, 0, 0, 32 * s);
    gl.addColorStop(0, 'rgba(255,226,90,0.6)'); gl.addColorStop(1, 'rgba(255,226,90,0)');
    ctx.fillStyle = gl; circ(ctx, 0, 0, 32 * s);
  }
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 2.2) * 0.1);
  // 리본
  ctx.fillStyle = '#e63946'; poly(ctx, [[-10, -19], [-3.5, -19], [2, -5], [-4.5, -5]]);
  ctx.fillStyle = '#2f7fd8'; poly(ctx, [[10, -19], [3.5, -19], [-2, -5], [4.5, -5]]);
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; poly(ctx, [[-8.4, -19], [-6.9, -19], [-1.9, -6.5], [-3.4, -6.5]]);
  ctx.strokeStyle = 'rgba(60,20,20,0.45)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-10, -19); ctx.lineTo(-4.5, -5); ctx.moveTo(10, -19); ctx.lineTo(4.5, -5); ctx.stroke();
  ctx.fillStyle = '#c98a10'; rrect(ctx, -3.6, -7.5, 7.2, 4.4, 1.6); ctx.fill();
  // 메달
  const gr = ctx.createLinearGradient(-9, -6, 9, 15);
  gr.addColorStop(0, '#fff3a8'); gr.addColorStop(0.45, '#ffd23f'); gr.addColorStop(1, '#e09a0a');
  ctx.fillStyle = gr; circ(ctx, 0, 4, 10.5);
  ctx.strokeStyle = '#9a6a06'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(0, 4, 10.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,205,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 4, 7.7, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(0, 4.5); starPath(ctx, 5.6, 2.4, 5);
  ctx.fillStyle = '#fff7cc'; ctx.fill(); ctx.strokeStyle = '#c98a10'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ell(ctx, -5.2, -0.6, 2.5, 1.4, -0.6);
  if (bubble) {
    ctx.fillStyle = 'rgba(190,235,255,0.16)'; circ(ctx, 0, -1, 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -1, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -1, 16, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; circ(ctx, 11, -12, 1.6);
    if (cracks > 0) {
      ctx.strokeStyle = 'rgba(40,90,130,0.9)'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round';
      const C = [[[-19, -6], [-13, -4], [-15, 1], [-9, 3]], [[17, 5], [12, 4], [13, 10], [8, 12]], [[-3, 19], [-1, 14], [-5, 11], [-1, 8]]];
      for (let i = 0; i < Math.min(3, cracks); i++) { ctx.beginPath(); C[i].forEach(([cx, cy], k) => (k ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy))); ctx.stroke(); }
    }
  }
  const tw = (Math.sin(t * 5) + 1) / 2;
  ctx.save(); ctx.translate(bubble ? 15 : 10, bubble ? -14 : -4); ctx.rotate(t); ctx.globalAlpha *= tw;
  starPath(ctx, 3.4, 1.2, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
  ctx.restore();
}

// 대왕 금메달: 탐험 대회의 1등 보물
function drawGreatMedal(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y);
  const R = 72 * s;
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
  ctx.rotate(Math.sin(t * 1.6) * 0.05);
  ctx.fillStyle = '#e63946'; poly(ctx, [[-26, -54], [-9, -54], [5, -14], [-12, -14]]);
  ctx.fillStyle = '#2f7fd8'; poly(ctx, [[26, -54], [9, -54], [-5, -14], [12, -14]]);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; poly(ctx, [[-21, -54], [-17, -54], [-4, -18], [-8, -18]]);
  ctx.fillStyle = '#c98a10'; rrect(ctx, -9, -20, 18, 10, 4); ctx.fill();
  // 월계수
  ctx.fillStyle = '#5fae4f';
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * (0.62 + k * 0.1);
    ell(ctx, Math.cos(a) * 32, 10 + Math.sin(a) * 32, 6, 3, a + 1.2);
    ell(ctx, -Math.cos(a) * 32, 10 + Math.sin(a) * 32, 6, 3, -a - 1.2);
  }
  const gr = ctx.createLinearGradient(-20, -12, 20, 34);
  gr.addColorStop(0, '#fff3a8'); gr.addColorStop(0.45, '#ffd23f'); gr.addColorStop(1, '#d98c06');
  ctx.fillStyle = gr; circ(ctx, 0, 10, 26);
  ctx.strokeStyle = '#8a5a06'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 10, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,205,0.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 10, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(0, 11); starPath(ctx, 14, 6, 5); ctx.fillStyle = '#fff7cc'; ctx.fill();
  ctx.strokeStyle = '#c98a10'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, -12, -1, 6, 3, -0.6);
  drawCrown(ctx, 0, -20, 24, 15, '#ff2f6d');
  for (let i = 0; i < 5; i++) {
    const a = t * 1.3 + i * 1.26, r = 40 + Math.sin(t * 3 + i) * 3;
    ctx.save(); ctx.translate(Math.cos(a) * r, 6 + Math.sin(a) * r * 0.7); ctx.rotate(a * 2);
    starPath(ctx, 3.6, 1.3, 4); ctx.fillStyle = '#fffbe0'; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

// 문 옆 미션 표시: 해냈으면 초록 V, 아직이면 깜빡이는 !
function drawMissionBadge(ctx, x, y, done, t) {
  ctx.save(); ctx.translate(x, y);
  const k = done ? 1 : 1 + Math.sin(t * 6) * 0.08;
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; circ(ctx, 1, 2, 10);
  ctx.fillStyle = done ? '#2fa84f' : '#ff8c1a'; circ(ctx, 0, 0, 10);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (done) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(-1, 4); ctx.lineTo(5, -4); ctx.stroke(); }
  else { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -5.5); ctx.lineTo(0, 1.5); ctx.stroke(); ctx.fillStyle = '#ffffff'; circ(ctx, 0, 5.2, 1.7); }
  ctx.restore();
}

// 미션 그림 아이콘 (지름 약 26px)
function drawMissionIcon(ctx, x, y, s, kind, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (kind) {
    case 'storm': {
      ctx.strokeStyle = '#e0a55a'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const yy = -7 + i * 7, o = ((t * 30 + i * 9) % 12) - 6; ctx.beginPath(); ctx.moveTo(-12 + o * 0.3, yy); ctx.quadraticCurveTo(0, yy - 4, 11, yy); ctx.stroke(); }
      ctx.fillStyle = '#ffd08a'; circ(ctx, 9, -9, 2); circ(ctx, -8, 9, 1.6);
      break;
    }
    case 'typhoon': {
      ctx.strokeStyle = '#7fc6ff'; ctx.lineWidth = 3;
      ctx.save(); ctx.rotate(-t * 3);
      ctx.beginPath(); for (let a = 0; a < 11; a += 0.3) { const r = 1 + a * 1.05; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke();
      ctx.restore();
      break;
    }
    case 'quake': {
      ctx.fillStyle = '#ffcf7a'; poly(ctx, [[-11, -2], [0, -12], [11, -2]]);
      ctx.fillStyle = '#f3e2c0'; ctx.fillRect(-9, -2, 18, 13);
      ctx.fillStyle = '#7a4f2b'; ctx.fillRect(-3, 4, 6, 7);
      ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(1, -3); ctx.lineTo(5, 0); ctx.lineTo(2, 4); ctx.stroke();
      break;
    }
    case 'icicle': {
      ctx.fillStyle = '#bfe9ff';
      poly(ctx, [[-11, -11], [-5, -11], [-8, 7]]); poly(ctx, [[-3, -11], [5, -11], [1, 12]]); poly(ctx, [[6, -11], [11, -11], [8.5, 2]]);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-12, -13, 24, 3);
      break;
    }
    case 'eruption': {
      ctx.fillStyle = '#6a4a40'; poly(ctx, [[-13, 11], [-4, -4], [4, -4], [13, 11]]);
      ctx.fillStyle = '#ff7a1a'; poly(ctx, [[-4, -4], [4, -4], [1, 2], [-2, 1]]);
      ctx.fillStyle = '#ffb347'; circ(ctx, -5, -9 - Math.abs(Math.sin(t * 4)) * 3, 2.6); circ(ctx, 5, -11, 2.2); circ(ctx, 0, -13, 2.8);
      break;
    }
    case 'bear': {
      ctx.fillStyle = '#7a5232'; circ(ctx, -8, -8, 4.5); circ(ctx, 8, -8, 4.5); circ(ctx, 0, 1, 11);
      ctx.fillStyle = '#d9b088'; ell(ctx, 0, 5, 5.5, 4);
      ctx.fillStyle = '#2a1a10'; circ(ctx, 0, 3, 1.8);
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-2.5, -2); ctx.moveTo(2.5, -2); ctx.lineTo(6, -2); ctx.stroke();
      break;
    }
    case 'medals': drawMedal(ctx, 0, 2, 0.85, t, 1, true); break;
    case 'song': {
      ctx.fillStyle = '#c9b6ff'; ctx.strokeStyle = '#c9b6ff'; ctx.lineWidth = 2.4;
      ell(ctx, -6, 7, 4.5, 3.4, -0.4); ell(ctx, 7, 4, 4.5, 3.4, -0.4);
      ctx.beginPath(); ctx.moveTo(-2, 6); ctx.lineTo(-2, -10); ctx.lineTo(11, -13); ctx.lineTo(11, 3); ctx.stroke();
      break;
    }
    case 'web': {
      ctx.strokeStyle = '#f2f2ff'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.stroke(); }
      for (const r of [4, 8, 12]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); }
      ctx.fillStyle = '#4a2a5a'; circ(ctx, 3, 3, 3.6);
      break;
    }
    default: break;
  }
  ctx.restore();
}

// ---------- 티라노 대왕 ----------
// (x, y) = 발밑 가운데. b: { facing, state, t, flash, mouth(0~1), tail(꼬리 휘두르기 각도), walk, carry, angry }
function drawTrex(ctx, x, y, b, t) {
  const st = b.state || 'idle';
  const body = '#5aa64c', bodyD = '#3f8238', belly = '#e7ecb4', line = '#22441d';
  ctx.save(); ctx.translate(x, y); ctx.scale(b.facing || 1, 1);
  const run = st === 'charge' ? Math.sin(b.walk !== undefined ? b.walk : t * 16) : st === 'chase' ? Math.sin(t * 12) : 0;
  const air = st === 'jump' || st === 'intro';
  const crouch = st === 'prep' ? 5 + Math.sin(t * 40) : st === 'squat' ? 9 : st === 'tired' || st === 'stunned' || st === 'sorry' ? 4 : 0;
  const breathe = Math.sin(t * 2.4) * 1.2;
  const lean = st === 'charge' ? 0.16 : st === 'roar' ? -0.14 : st === 'sorry' ? 0.08 : 0;
  let mouth = b.mouth !== undefined ? b.mouth : 0;
  if (st === 'roar') mouth = 0.85 + Math.sin(t * 30) * 0.1;
  else if (st === 'tired' || st === 'stunned') mouth = 0.35 + Math.sin(t * 8) * 0.08;
  else if (st === 'prep' || st === 'charge') mouth = 0.25;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 뒤쪽 다리
  const legY = air ? -8 : 0;
  ctx.fillStyle = bodyD;
  ell(ctx, 2, -28 + crouch, 11, 15);
  rrect(ctx, 0 - run * 7, -18 + crouch, 10, 16 + legY * -0.2 - crouch * 0.4, 4); ctx.fill();
  ell(ctx, 8 - run * 7, -3 + legY, 10, 4.5);
  ctx.save(); ctx.translate(0, crouch);
  // 꼬리
  ctx.save(); ctx.translate(-22, -46); ctx.rotate(b.tail || 0);
  const sw = Math.sin(t * 3) * 4 + (st === 'charge' ? run * 3 : 0);
  ctx.fillStyle = body; ctx.strokeStyle = line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(6, -14); ctx.quadraticCurveTo(-30, -16, -60, 4 + sw); ctx.quadraticCurveTo(-30, 2, 8, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = bodyD;
  for (let i = 0; i < 4; i++) { const tx = -10 - i * 12, ty = -12 + i * 3 + sw * (i / 4); poly(ctx, [[tx - 5, ty + 1], [tx, ty - 6 + i], [tx + 5, ty + 1]]); }
  ctx.restore();
  // 몸통
  ctx.save(); ctx.rotate(lean - 0.18);
  ctx.fillStyle = body; ell(ctx, -6, -46 + breathe * 0.3, 34, 25);
  ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-6, -46 + breathe * 0.3, 34, 25, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = belly; ell(ctx, 4, -37, 21, 14, 0.1);
  ctx.strokeStyle = bodyD; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-14 + i * 11, -64, 9, 0.5, 1.6); ctx.stroke(); }
  ctx.fillStyle = bodyD;
  for (let i = 0; i < 5; i++) { const px = -30 + i * 10, py = -66 - Math.sin((i + 1) * 0.7) * 3; poly(ctx, [[px - 5, py + 4], [px, py - 6], [px + 5, py + 4]]); }
  ctx.restore();
  // 앞쪽 다리
  ctx.fillStyle = body; ctx.strokeStyle = line; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(-8, -28, 14, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  rrect(ctx, -10 + run * 7, -18, 12, 15 - crouch * 0.4 + (air ? -6 : 0), 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = body; ell(ctx, -2 + run * 7, -3 + legY - crouch, 12, 5); ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  for (let i = 0; i < 3; i++) poly(ctx, [[5 + run * 7 + i * 3.6, -6 + legY - crouch], [8.5 + run * 7 + i * 3.6, -3 + legY - crouch], [5 + run * 7 + i * 3.6, -1 + legY - crouch]]);
  // 작은 팔
  const armW = st === 'sorry' ? -0.6 : Math.sin(t * 5) * 0.2;
  ctx.save(); ctx.translate(18, -44); ctx.rotate(armW);
  ctx.strokeStyle = bodyD; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, 6); ctx.lineTo(12, 3); ctx.stroke();
  ctx.fillStyle = '#fff6e0'; poly(ctx, [[12, 1], [16, 2], [12, 5]]);
  ctx.restore();
  // 머리
  const headTilt = st === 'roar' ? -0.28 : st === 'charge' ? 0.18 : st === 'sorry' ? 0.3 : st === 'stunned' ? Math.sin(t * 4) * 0.15 : Math.sin(t * 1.7) * 0.04;
  ctx.save(); ctx.translate(16, -60); ctx.rotate(headTilt);
  ctx.fillStyle = body; ctx.strokeStyle = line; ctx.lineWidth = 2;
  // 아래턱 (입 벌리면 돌아가요)
  ctx.save(); ctx.translate(0, -2); ctx.rotate(mouth * 0.55);
  ctx.fillStyle = '#c8344a'; rrect(ctx, 2, -4, 34, 9, 4); ctx.fill();
  ctx.fillStyle = body; rrect(ctx, 0, 0, 38, 11, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) poly(ctx, [[10 + i * 6, 0.5], [12.5 + i * 6, -4.5], [15 + i * 6, 0.5]]);
  if (st === 'stunned') { ctx.fillStyle = '#ff7b9c'; ell(ctx, 30, 8, 5, 3.5, 0.3); }
  ctx.restore();
  // 위턱 + 머리
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-8, -30, 16, -30); ctx.quadraticCurveTo(40, -30, 44, -14); ctx.quadraticCurveTo(46, -2, 38, -1); ctx.lineTo(0, 0); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) poly(ctx, [[6 + i * 5.6, -1], [8.6 + i * 5.6, 4.5], [11.2 + i * 5.6, -1]]);
  ctx.fillStyle = bodyD; circ(ctx, 4, -22, 2.6); circ(ctx, 11, -25, 2); circ(ctx, 24, -27, 1.8);
  ctx.fillStyle = '#22441d'; ell(ctx, 39, -17, 2.2, 1.3, -0.4);
  ctx.fillStyle = 'rgba(255,130,150,0.5)'; ell(ctx, 22, -8, 5, 3);
  // 눈
  const ex = 16, ey = -18;
  if (st === 'stunned') {
    ctx.strokeStyle = '#22441d'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let a = 0; a < 12; a += 0.4) { const r = 0.4 * a; ctx.lineTo(ex + Math.cos(a + t * 6) * r, ey + Math.sin(a + t * 6) * r); } ctx.stroke();
  } else if (st === 'sorry') {
    ctx.strokeStyle = '#22441d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey + 1, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#7fd3ff'; ell(ctx, ex + 2, ey + 6 + ((t * 20) % 8), 1.8, 2.6);
  } else {
    ctx.fillStyle = '#ffffff'; circ(ctx, ex, ey, 5.6);
    ctx.fillStyle = b.angry ? '#d62828' : '#2a2a2a'; circ(ctx, ex + 1.6, ey + 0.4, 2.8);
    ctx.fillStyle = '#ffffff'; circ(ctx, ex + 2.4, ey - 0.6, 0.9);
    ctx.strokeStyle = '#22441d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ex - 6, ey - (b.angry || st === 'prep' ? 9 : 7.5)); ctx.lineTo(ex + 7, ey - (b.angry || st === 'prep' ? 5 : 7)); ctx.stroke();
  }
  // 왕관
  ctx.save(); ctx.translate(10, -32); ctx.rotate(-0.12 + (st === 'stunned' ? Math.sin(t * 9) * 0.25 : 0) + (st === 'sorry' ? -0.3 : 0));
  drawCrown(ctx, 0, -6, 22, 15, '#4fc3f7');
  ctx.restore();
  if (st === 'prep' && Math.sin(t * 20) > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; circ(ctx, 48, -18, 3); circ(ctx, 53, -22, 2.2); }
  if (st === 'roar') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) { const r = 10 + i * 9 + ((t * 60) % 9); ctx.beginPath(); ctx.arc(46, 2, r, -0.6, 0.6); ctx.stroke(); }
  }
  if (b.carry) drawGreatMedal(ctx, 48, 4, 0.28, t);
  ctx.restore();
  ctx.restore();
  if (st === 'stunned') {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + i * 2.1;
      ctx.save(); ctx.translate(26 + Math.cos(a) * 22, -100 + Math.sin(a) * 6);
      starPath(ctx, 5, 2.2, 5); ctx.fillStyle = '#ffe066'; ctx.fill(); ctx.restore();
    }
  }
  if (st === 'tired' || st === 'sorry') { ctx.fillStyle = '#7fd3ff'; ell(ctx, 4, -96 + ((t * 30) % 12), 2.2, 3.2); }
  if (b.flash > 0) {
    ctx.globalAlpha = 0.6; ctx.fillStyle = '#ffffff';
    ell(ctx, -6, -46, 36, 27); ell(ctx, 34, -70, 26, 18);
  }
  ctx.restore();
}

// ---------- 미션 물건 ----------
// 탁자: (x, y) = 왼쪽 아래 바닥. 2칸(64px) 너비, 46px 높이. 뭉치가 밑에 쏙 들어가요.
function drawTable(ctx, x, y, t, shake) {
  ctx.save(); ctx.translate(x + (shake ? Math.sin(t * 47) * shake : 0), y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ell(ctx, 32, -1, 31, 3.5);
  ctx.fillStyle = '#6e4521'; ctx.fillRect(13, -38, 4, 36); ctx.fillRect(47, -38, 4, 36);
  ctx.fillStyle = '#8a5a30'; rrect(ctx, 4, -40, 7, 40, 2); ctx.fill(); rrect(ctx, 53, -40, 7, 40, 2); ctx.fill();
  ctx.fillStyle = '#a8703c'; ctx.fillRect(6, -34, 52, 4);
  ctx.fillStyle = '#c98b4b'; rrect(ctx, -2, -47, 68, 9, 3); ctx.fill();
  ctx.strokeStyle = '#7d4f22'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(125,79,34,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(6, -43); ctx.quadraticCurveTo(24, -45, 40, -43); ctx.moveTo(30, -41); ctx.quadraticCurveTo(46, -40, 60, -42); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(0, -46, 64, 1.5);
  ctx.restore();
}
// 비상 가방 물건: water 물병, light 손전등, aid 구급상자. (x, y) = 가운데
function drawKit(ctx, x, y, kind, t, noGlow) {
  ctx.save(); ctx.translate(x, y);
  if (!noGlow) {
    const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    gl.addColorStop(0, 'rgba(255,255,200,0.55)'); gl.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.fillStyle = gl; circ(ctx, 0, 0, 26);
  }
  ctx.rotate(Math.sin(t * 2.5) * 0.08);
  ctx.lineJoin = 'round';
  if (kind === 'water') {
    ctx.fillStyle = '#2f7fd8'; rrect(ctx, -3.5, -15, 7, 5, 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(160,220,255,0.95)'; rrect(ctx, -7, -11, 14, 24, 5); ctx.fill();
    ctx.strokeStyle = '#2a6ab0'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#4fa8f0'; rrect(ctx, -7, 0, 14, 13, 5); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-7, -4, 14, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-4.5, -9, 2, 18);
  } else if (kind === 'light') {
    ctx.fillStyle = 'rgba(255,240,150,0.35)'; poly(ctx, [[9, -4], [26, -11], [26, 11], [9, 4]]);
    ctx.fillStyle = '#ffcc33'; rrect(ctx, -13, -5, 18, 10, 3); ctx.fill();
    ctx.strokeStyle = '#a8740a'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#d9dee3'; poly(ctx, [[4, -5], [11, -8], [11, 8], [4, 5]]);
    ctx.fillStyle = '#fff6b0'; ctx.fillRect(10, -6.5, 2, 13);
    ctx.fillStyle = '#e63946'; ctx.fillRect(-6, -7, 4, 2.5);
  } else {
    ctx.fillStyle = '#c0392b'; rrect(ctx, -5, -14, 10, 5, 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; rrect(ctx, -12, -10, 24, 19, 4); ctx.fill();
    ctx.strokeStyle = '#b23a3a'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.fillRect(-2.5, -7, 5, 13); ctx.fillRect(-6.5, -3, 13, 5);
  }
  ctx.restore();
}
// 대피소 표지판: (x, y) = 바닥 가운데
function drawEvac(ctx, x, y, t, active, done) {
  ctx.save(); ctx.translate(x, y);
  if (active) {
    const k = (t * 1.2) % 1;
    ctx.strokeStyle = `rgba(120,255,160,${1 - k})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -2, 30 + k * 24, 7 + k * 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#2fa84f'; rrect(ctx, -34, -4, 68, 5, 2); ctx.fill();
  ctx.fillStyle = '#7a5230'; rrect(ctx, -2.5, -66, 5, 64, 2); ctx.fill();
  ctx.fillStyle = done ? '#ffd23f' : '#2fa84f'; rrect(ctx, -26, -86, 52, 30, 6); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  circ(ctx, -12, -79, 2.8);
  ctx.beginPath(); ctx.moveTo(-12, -76); ctx.lineTo(-13, -68); ctx.moveTo(-13, -68); ctx.lineTo(-17, -62); ctx.moveTo(-13, -68); ctx.lineTo(-8, -63);
  ctx.moveTo(-12, -74); ctx.lineTo(-17, -71); ctx.moveTo(-12, -74); ctx.lineTo(-7, -72); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -71); ctx.lineTo(16, -71); ctx.moveTo(10, -77); ctx.lineTo(17, -71); ctx.lineTo(10, -65); ctx.stroke();
  ctx.font = '11px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1d6a33'; ctx.lineWidth = 3; ctx.strokeText('대피소', 0, -48); ctx.fillText('대피소', 0, -48);
  ctx.restore();
}
// 곰: (x, y) = 발밑 가운데. o.state: sleep, stir, awake, chase
function drawBear(ctx, x, y, o) {
  const t = o.t || 0, st = o.state || 'sleep';
  const fur = '#7a5232', furD = '#5a3a22', muz = '#d9b088';
  ctx.save(); ctx.translate(x, y); ctx.scale(o.facing || 1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ell(ctx, 0, -1, 34, 4);
  if (st === 'sleep' || st === 'stir') {
    const br = 1 + Math.sin(t * 2) * 0.04;
    ctx.save(); ctx.translate(-4, -2); ctx.scale(1, br);
    ctx.fillStyle = fur; ell(ctx, 0, -15, 30, 16);
    ctx.fillStyle = furD; ell(ctx, -22, -6, 8, 5); ell(ctx, -6, -3, 9, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ell(ctx, -6, -24, 16, 5);
    ctx.restore();
    const hy = st === 'stir' ? -20 : -14;
    ctx.fillStyle = fur; circ(ctx, 24, hy, 12.5);
    circ(ctx, 16, hy - 10, 4.6); circ(ctx, 30, hy - 11, 4.6);
    ctx.fillStyle = '#b88a63'; circ(ctx, 16, hy - 10, 2.4); circ(ctx, 30, hy - 11, 2.4);
    ctx.fillStyle = muz; ell(ctx, 31, hy + 3, 7, 5);
    ctx.fillStyle = '#2a1a10'; ell(ctx, 35, hy + 1, 2.4, 1.8);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    if (st === 'stir') {
      ctx.fillStyle = '#ffffff'; ell(ctx, 25, hy - 3, 3, 1.6); ctx.fillStyle = '#2a1a10'; circ(ctx, 25.6, hy - 3, 1.2);
    } else { ctx.beginPath(); ctx.arc(25, hy - 4, 2.6, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.fillStyle = fur; ell(ctx, 30, -4, 9, 4.5);
  } else {
    const run = st === 'chase' ? Math.sin(t * 16) : 0;
    ctx.fillStyle = furD;
    rrect(ctx, -20 - run * 5, -22, 10, 21, 4); ctx.fill(); rrect(ctx, 12 + run * 5, -22, 10, 21, 4); ctx.fill();
    ctx.fillStyle = fur; ell(ctx, 0, -28, 29, 17);
    rrect(ctx, -14 + run * 5, -24, 11, 23, 4); ctx.fill(); rrect(ctx, 18 - run * 5, -24, 11, 23, 4); ctx.fill();
    ctx.fillStyle = '#f3e6cc'; for (const fx of [-9 + run * 5, 23 - run * 5]) for (let k = 0; k < 3; k++) poly(ctx, [[fx - 4 + k * 3, -3], [fx - 2.5 + k * 3, 1], [fx - 1 + k * 3, -3]]);
    const hy = -38 + Math.sin(t * 8) * (st === 'chase' ? 1.5 : 0);
    ctx.fillStyle = fur; circ(ctx, 28, hy, 14);
    circ(ctx, 19, hy - 11, 5); circ(ctx, 35, hy - 12, 5);
    ctx.fillStyle = '#b88a63'; circ(ctx, 19, hy - 11, 2.6); circ(ctx, 35, hy - 12, 2.6);
    ctx.fillStyle = muz; ell(ctx, 37, hy + 4, 8, 6);
    ctx.fillStyle = '#2a1a10'; ell(ctx, 42, hy + 1, 2.6, 2);
    ctx.fillStyle = '#7a1a1a'; ell(ctx, 38, hy + 8, 5, 3.5);
    ctx.fillStyle = '#ffffff'; poly(ctx, [[34, hy + 5.5], [35.5, hy + 8.5], [37, hy + 5.5]]); poly(ctx, [[39, hy + 5.5], [40.5, hy + 8.5], [42, hy + 5.5]]);
    ctx.fillStyle = '#ffffff'; circ(ctx, 29, hy - 4, 3.4);
    ctx.fillStyle = '#2a1a10'; circ(ctx, 30, hy - 3.6, 1.8);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(24, hy - 10); ctx.lineTo(33, hy - 7); ctx.stroke();
  }
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ell(ctx, 6, -20, 34, 20); }
  ctx.restore();
}
function drawZzz(ctx, x, y, t, a) {
  ctx.save(); ctx.font = `16px ${typeof FONT !== 'undefined' ? FONT : 'sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.6 + i / 3) % 1);
    ctx.globalAlpha = (a === undefined ? 1 : a) * Math.sin(k * Math.PI);
    const s = 0.7 + k * 0.6;
    ctx.save(); ctx.translate(x + k * 16 + Math.sin(k * 6) * 3, y - k * 30); ctx.scale(s, s);
    ctx.lineWidth = 3; ctx.strokeStyle = '#2a2050'; ctx.strokeText('Z', 0, 0); ctx.fillStyle = '#d9d2ff'; ctx.fillText('Z', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
// 횃불(kind 'torch')과 초롱(kind 'lamp'): (x, y) = 바닥 가운데
function drawLantern(ctx, x, y, t, kind) {
  ctx.save(); ctx.translate(x, y);
  const fl = Math.sin(t * 13) * 0.12 + Math.sin(t * 7.3) * 0.08;
  if (kind === 'lamp') {
    ctx.fillStyle = '#4a3a2a'; rrect(ctx, -2, -46, 4, 46, 2); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; rrect(ctx, -11, -4, 22, 4, 2); ctx.fill();
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(8, -46); ctx.lineTo(8, -42); ctx.stroke();
    const gl = ctx.createRadialGradient(8, -32, 2, 8, -32, 22);
    gl.addColorStop(0, 'rgba(255,214,120,0.7)'); gl.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = gl; circ(ctx, 8, -32, 22);
    ctx.fillStyle = '#ffcf6e'; rrect(ctx, 2, -42, 12, 16, 4); ctx.fill();
    ctx.strokeStyle = '#7a4a1a'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fff6c8'; ell(ctx, 8, -34, 2.6, 4 * (1 + fl));
    ctx.fillStyle = '#7a4a1a'; ctx.fillRect(1, -44, 14, 3); ctx.fillRect(1, -27, 14, 2);
  } else {
    ctx.fillStyle = '#5a3a1a'; rrect(ctx, -2.5, -38, 5, 38, 2); ctx.fill();
    ctx.fillStyle = '#7a5230'; rrect(ctx, -6, -42, 12, 6, 2); ctx.fill();
    const gl = ctx.createRadialGradient(0, -48, 2, 0, -48, 24);
    gl.addColorStop(0, 'rgba(255,170,60,0.75)'); gl.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = gl; circ(ctx, 0, -48, 24);
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(-6, -42); ctx.quadraticCurveTo(-7, -52, 0, -60 - fl * 10); ctx.quadraticCurveTo(7, -52, 6, -42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd36e';
    ctx.beginPath(); ctx.moveTo(-3, -42); ctx.quadraticCurveTo(-3.5, -48, 0, -53 - fl * 6); ctx.quadraticCurveTo(3.5, -48, 3, -42); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// 유령: (x, y) = 가운데
function drawGhost(ctx, x, y, o) {
  const t = o.t || 0;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.6) * 3); ctx.scale(o.facing || 1, 1);
  ctx.globalAlpha *= o.alpha === undefined ? 1 : o.alpha;
  const gl = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
  gl.addColorStop(0, 'rgba(190,210,255,0.4)'); gl.addColorStop(1, 'rgba(190,210,255,0)');
  ctx.fillStyle = gl; circ(ctx, 0, 0, 30);
  ctx.fillStyle = 'rgba(244,244,255,0.93)';
  ctx.beginPath(); ctx.moveTo(-14, 2); ctx.arc(0, -4, 14, Math.PI, 0);
  ctx.lineTo(14, 14);
  for (let i = 0; i < 4; i++) { const bx = 14 - (i + 1) * 7; ctx.quadraticCurveTo(bx + 3.5, 14 + (i % 2 ? -4 : 5) + Math.sin(t * 6 + i) * 2, bx, 14); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,130,200,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(244,244,255,0.93)'; ell(ctx, 13, 3, 4, 2.6, -0.5); ell(ctx, -12, 4, 4, 2.6, 0.5);
  ctx.fillStyle = '#2a2050';
  ell(ctx, 1, -6, 2.6, 3.6); ell(ctx, 9, -6, 2.6, 3.6);
  ctx.fillStyle = '#ffffff'; circ(ctx, 1.8, -7.4, 0.9); circ(ctx, 9.8, -7.4, 0.9);
  ctx.fillStyle = '#2a2050'; ell(ctx, 5.5, 2.5, o.chase ? 3.2 : 2.2, o.chase ? 3.6 : 2.6);
  ctx.fillStyle = 'rgba(255,150,190,0.45)'; ell(ctx, -3, 0, 2.6, 1.6); ell(ctx, 13, 0, 2.6, 1.6);
  ctx.restore();
}
// 노래 상자: (x, y) = 바닥 가운데. o.on 노래 중, o.hits 맞은 수
function drawMusicBox(ctx, x, y, o) {
  const t = o.t || 0;
  ctx.save(); ctx.translate(x, y);
  if (o.on) {
    const gl = ctx.createRadialGradient(0, -16, 4, 0, -16, 40);
    gl.addColorStop(0, 'rgba(170,140,255,0.45)'); gl.addColorStop(1, 'rgba(170,140,255,0)');
    ctx.fillStyle = gl; circ(ctx, 0, -16, 40);
  }
  const sh = o.wob > 0 ? Math.sin(o.wob * 60) * 2.5 : 0;
  ctx.translate(sh, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ell(ctx, 0, -1, 18, 3);
  ctx.fillStyle = '#7a4a6a'; rrect(ctx, -16, -20, 32, 19, 3); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-16, -12, 32, 2);
  ctx.fillStyle = '#ffe9a8'; circ(ctx, 0, -6, 2.4);
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  const ca = o.on ? t * 5 : 0;
  ctx.beginPath(); ctx.moveTo(16, -10); ctx.lineTo(21, -10); ctx.lineTo(21 + Math.cos(ca) * 5, -10 + Math.sin(ca) * 5); ctx.stroke();
  ctx.save(); ctx.translate(-16, -20); ctx.rotate(o.on ? -1.9 : 0);
  ctx.fillStyle = '#8a5a7a'; rrect(ctx, 0, -6, 32, 6, 2); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
  if (o.on) {
    ctx.save(); ctx.translate(0, -24); ctx.rotate(t * 3);
    starPath(ctx, 5.5, 2.4, 5); ctx.fillStyle = '#e6dcff'; ctx.fill(); ctx.restore();
  }
  if (o.hits) {
    ctx.strokeStyle = 'rgba(40,10,30,0.85)'; ctx.lineWidth = 1.2;
    const C = [[[-12, -18], [-8, -13], [-11, -8]], [[10, -19], [7, -14], [11, -9], [8, -4]], [[-3, -19], [0, -15], [-2, -10]]];
    for (let i = 0; i < Math.min(3, o.hits); i++) { ctx.beginPath(); C[i].forEach(([cx, cy], k) => (k ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy))); ctx.stroke(); }
  }
  if (o.stopped) {
    ctx.strokeStyle = '#7bd88f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, -30); ctx.lineTo(-1, -25); ctx.lineTo(8, -35); ctx.stroke();
  }
  ctx.restore();
}
function drawNote(ctx, x, y, s, rot, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
  ctx.fillStyle = color || '#d9ccff'; ctx.strokeStyle = color || '#d9ccff'; ctx.lineWidth = 1.8;
  ell(ctx, -2, 4, 3.6, 2.6, -0.4);
  ctx.beginPath(); ctx.moveTo(1.3, 3.4); ctx.lineTo(1.3, -9); ctx.quadraticCurveTo(5, -6, 6.5, -3); ctx.stroke();
  ctx.restore();
}
// 거미: (x, y) = 몸 가운데. o.anchorY 줄 시작, o.wind 쏘기 전 부르르(0~1)
function drawSpider(ctx, x, y, o) {
  const t = o.t || 0;
  ctx.save();
  if (o.anchorY !== undefined) {
    ctx.strokeStyle = 'rgba(240,240,255,0.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, o.anchorY); ctx.lineTo(x, y - 8); ctx.stroke();
  }
  ctx.translate(x + (o.wind > 0 ? Math.sin(t * 70) * 1.6 * o.wind : 0), y);
  const sc = 1 + (o.wind > 0 ? o.wind * 0.12 : 0);
  ctx.scale(sc, sc);
  ctx.strokeStyle = '#2a1a33'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; i++) {
      const w = Math.sin(t * 8 + i * 1.3 + side) * 2;
      const ay = -4 + i * 3.4;
      ctx.beginPath(); ctx.moveTo(side * 6, ay); ctx.lineTo(side * (14 + i), ay - 7 + i * 2 + w); ctx.lineTo(side * (19 + i * 0.5), ay + 4 + i * 2.6 - w); ctx.stroke();
    }
  }
  ctx.fillStyle = '#4a2a5a'; ell(ctx, 0, -5, 10.5, 10);
  ctx.fillStyle = '#7a4a8a'; ell(ctx, -3, -9, 3.5, 2.4, -0.4);
  ctx.fillStyle = '#ff6fb5'; ell(ctx, 0, -3, 3, 4);
  ctx.fillStyle = '#3a1f48'; circ(ctx, 0, 7, 7.5);
  ctx.fillStyle = '#ffffff'; circ(ctx, -2.8, 6, 2.8); circ(ctx, 2.8, 6, 2.8);
  ctx.fillStyle = '#1a0f20'; circ(ctx, -2.4, 6.6, 1.4); circ(ctx, 3.2, 6.6, 1.4);
  ctx.fillStyle = '#ff4d6d'; circ(ctx, -5, 3.2, 0.9); circ(ctx, 5, 3.2, 0.9);
  ctx.fillStyle = '#e8e0f0'; poly(ctx, [[-2, 12], [-0.6, 15.5], [0.4, 12]]); poly(ctx, [[0.6, 12], [2, 15.5], [3, 12]]);
  if (o.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; circ(ctx, 0, 0, 13); }
  ctx.restore();
}
function drawWebBall(ctx, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 4);
  ctx.fillStyle = 'rgba(250,250,255,0.35)'; circ(ctx, 0, 0, r);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
  for (const k of [0.4, 0.75, 1]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); } ctx.stroke(); }
  ctx.restore();
}
function drawWebWrap(ctx, x, y, w, h, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(245,245,255,0.42)'; rrect(ctx, -w / 2 - 4, -h - 4, w + 8, h + 6, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    const yy = -h + i * (h / 5) + Math.sin(t * 6 + i) * 1.5;
    ctx.beginPath(); ctx.moveTo(-w / 2 - 4, yy); ctx.quadraticCurveTo(0, yy + 6, w / 2 + 4, yy - 3); ctx.stroke();
  }
  for (let i = 0; i < 4; i++) { const xx = -w / 2 + i * (w / 3); ctx.beginPath(); ctx.moveTo(xx, -h - 3); ctx.lineTo(xx + 4, 1); ctx.stroke(); }
  ctx.restore();
}
// 고드름: (x, y) = 천장에 붙은 곳. o.grow 0~1, o.shake
function drawIcicle(ctx, x, y, o) {
  const g = o.grow === undefined ? 1 : o.grow;
  if (g <= 0) return;
  ctx.save(); ctx.translate(x + (o.shake ? Math.sin((o.t || 0) * 80) * o.shake : 0), y);
  ctx.scale(g, g);
  const gr = ctx.createLinearGradient(-8, 0, 8, 0);
  gr.addColorStop(0, '#a9dcff'); gr.addColorStop(0.5, '#eaf8ff'); gr.addColorStop(1, '#7fc0ee');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-5, 12, 0, 30); ctx.quadraticCurveTo(5, 12, 9, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,120,170,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; poly(ctx, [[-4, 2], [-1.5, 2], [-0.6, 18]]);
  ctx.fillStyle = 'rgba(190,230,255,0.9)'; ell(ctx, 0, 0.5, 10, 2.5);
  ctx.restore();
}
function drawFireball(ctx, x, y, r, t) {
  ctx.save(); ctx.translate(x, y);
  const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4);
  gl.addColorStop(0, 'rgba(255,170,60,0.7)'); gl.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = gl; circ(ctx, 0, 0, r * 2.4);
  ctx.fillStyle = 'rgba(255,120,30,0.8)';
  for (let i = 0; i < 3; i++) { const w = r * (0.9 - i * 0.2); ctx.beginPath(); ctx.moveTo(-w, 0); ctx.quadraticCurveTo(-w * 0.6, -r * (2 + i * 0.6) + Math.sin(t * 20 + i) * 3, 0, -r * (2.6 + i * 0.5)); ctx.quadraticCurveTo(w * 0.6, -r * 2, w, 0); ctx.fill(); }
  ctx.fillStyle = '#5a2f22'; circ(ctx, 0, 0, r);
  ctx.fillStyle = '#ff7a1a'; circ(ctx, -r * 0.3, -r * 0.2, r * 0.45); circ(ctx, r * 0.35, r * 0.3, r * 0.3);
  ctx.fillStyle = '#ffd36e'; circ(ctx, -r * 0.3, -r * 0.2, r * 0.2);
  ctx.restore();
}
// 태풍 회오리: (x, y) = 바닥 가운데, h 높이
function drawTornado(ctx, x, y, h, t, a) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a === undefined ? 1 : a;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), yy = -k * h, w = 12 + k * k * 70;
    const ox = Math.sin(t * 3 + k * 5) * 10 * k;
    ctx.strokeStyle = i % 2 ? 'rgba(200,215,230,0.85)' : 'rgba(140,160,185,0.85)'; ctx.lineWidth = 6 + k * 6;
    ctx.beginPath(); ctx.ellipse(ox, yy, w, 5 + k * 7, 0, (t * 6 + i) % 6.28, (t * 6 + i) % 6.28 + 4.4); ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const ang = t * 5 + i * 1.26, k = 0.2 + (i / 5) * 0.7;
    const px = Math.cos(ang) * (16 + k * 60), py = -k * h + Math.sin(ang) * 6;
    if (i % 2) drawBananaShape(ctx, px, py, 1, ang); else { ctx.fillStyle = '#5cc94a'; ell(ctx, px, py, 4.5, 2, ang); }
  }
  ctx.restore();
}
// 바닥 경고 표시: (x, y) = 바닥. k = 0(방금) ~ 1(곧 떨어져요)
function drawWarnMark(ctx, x, y, k, t) {
  ctx.save(); ctx.translate(x, y);
  const p = 0.5 + 0.5 * Math.sin(t * (10 + k * 14));
  ctx.fillStyle = `rgba(255,60,60,${0.2 + 0.25 * k + 0.15 * p})`; ell(ctx, 0, -2, 20 - k * 4, 5.5);
  ctx.strokeStyle = `rgba(255,220,90,${0.6 + 0.4 * p})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -2, 20 - k * 4, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.translate(0, -24 - p * 3);
  ctx.fillStyle = '#ffd23f'; poly(ctx, [[0, -9], [9, 6], [-9, 6]]);
  ctx.strokeStyle = '#7a3b00'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(9, 6); ctx.lineTo(-9, 6); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#7a3b00'; ctx.fillRect(-1.1, -4, 2.2, 5.5); circ(ctx, 0, 3.4, 1.2);
  ctx.restore();
}
// 티라노 쿵쿵 충격파: (x, y) = 바닥, dir 방향
function drawShockwave(ctx, x, y, t, dir) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir || 1, 1);
  ctx.fillStyle = 'rgba(255,190,90,0.85)';
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-4, -26 - Math.sin(t * 30) * 3, 12, -6); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,245,200,0.95)';
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -16, 10, -3); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,120,90,0.7)'; circ(ctx, -18, -4, 4); circ(ctx, -24, -8, 3); circ(ctx, -12, -12, 2.4);
  ctx.restore();
}

// ---------- 새 배경 ----------
function skyBase(ctx, th, vw, vh) {
  const g = ctx.createLinearGradient(0, 0, 0, vh);
  g.addColorStop(0, th.bgTop); g.addColorStop(1, th.bgBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
}
function skyClouds(ctx, camX, camY, vw, t, n, a) {
  for (let i = 0; i < n; i++) {
    const span = vw + 320;
    const cx = ((((i * 290 + t * 6 - camX * 0.12) % span) + span) % span) - 160;
    const cy = 46 + ((i * 53) % 90) - camY * 0.08;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ell(ctx, cx, cy, 34, 13); ell(ctx, cx - 22, cy + 5, 22, 10); ell(ctx, cx + 24, cy + 4, 24, 11);
  }
}
function wavyBand(ctx, vw, vh, color, base, amp1, f1, amp2, f2, shift) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, vh);
  for (let x = 0; x <= vw + 20; x += 20) { const wx = x + shift; ctx.lineTo(x, base - amp1 * Math.sin(wx * f1) - amp2 * Math.sin(wx * f2 + 1)); }
  ctx.lineTo(vw, vh); ctx.closePath(); ctx.fill();
}
const BG_ART = {
  desert(ctx, th, camX, camY, vw, vh, t, horizonY) {
    skyBase(ctx, th, vw, vh);
    const hy = horizonY - camY;
    const sx = vw * 0.8, sy = 70 - camY * 0.05;
    const gl = ctx.createRadialGradient(sx, sy, 10, sx, sy, 110);
    gl.addColorStop(0, 'rgba(255,250,210,0.9)'); gl.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = gl; circ(ctx, sx, sy, 110);
    ctx.fillStyle = '#fff7c8'; circ(ctx, sx, sy, 34);
    skyClouds(ctx, camX, camY, vw, t, 3, 0.55);
    wavyBand(ctx, vw, vh, th.far, hy - 64, 22, 0.005, 9, 0.013, camX * 0.2);
    // 피라미드
    const step = 520, off = camX * 0.3;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const px = i * step - off + (hash2(i, 41) % 160), ph = 70 + (hash2(i, 43) % 60), by = hy - 40;
      ctx.fillStyle = '#e9b96e'; poly(ctx, [[px - ph, by], [px, by - ph], [px + ph, by]]);
      ctx.fillStyle = '#cf9a50'; poly(ctx, [[px, by - ph], [px + ph, by], [px + ph * 0.25, by]]);
      ctx.strokeStyle = 'rgba(160,110,50,0.35)'; ctx.lineWidth = 1.2;
      for (let k = 1; k < 5; k++) { const yy = by - ph + (ph * k) / 5; ctx.beginPath(); ctx.moveTo(px - (ph * k) / 5, yy); ctx.lineTo(px + (ph * k) / 5, yy); ctx.stroke(); }
    }
    wavyBand(ctx, vw, vh, th.farDark, hy - 22, 16, 0.008, 7, 0.02, camX * 0.45);
    // 선인장
    const st2 = 260, off2 = camX * 0.5;
    for (let i = Math.floor(off2 / st2) - 1; i < Math.floor((off2 + vw) / st2) + 2; i++) {
      const cx = i * st2 - off2 + (hash2(i, 47) % 120), by = hy - 12, h = 34 + (hash2(i, 49) % 30);
      ctx.fillStyle = '#5f9e4a'; rrect(ctx, cx - 5, by - h, 10, h + 14, 5); ctx.fill();
      rrect(ctx, cx - 16, by - h * 0.7, 7, h * 0.4, 3.5); ctx.fill(); rrect(ctx, cx - 16, by - h * 0.38, 14, 6, 3); ctx.fill();
      rrect(ctx, cx + 9, by - h * 0.85, 7, h * 0.45, 3.5); ctx.fill(); rrect(ctx, cx + 2, by - h * 0.46, 14, 6, 3); ctx.fill();
      ctx.fillStyle = '#ff7eb6'; circ(ctx, cx, by - h - 1, 3);
    }
  },
  sea(ctx, th, camX, camY, vw, vh, t, horizonY) {
    skyBase(ctx, th, vw, vh);
    const hy = horizonY - camY;
    ctx.fillStyle = 'rgba(255,248,200,0.5)'; circ(ctx, vw * 0.2, 70 - camY * 0.05, 44);
    ctx.fillStyle = '#fff3b0'; circ(ctx, vw * 0.2, 70 - camY * 0.05, 30);
    skyClouds(ctx, camX, camY, vw, t, 6, 0.92);
    const top = hy - 96;
    const sg = ctx.createLinearGradient(0, top, 0, hy);
    sg.addColorStop(0, '#3aa0e0'); sg.addColorStop(1, '#1c6aa8');
    ctx.fillStyle = sg; ctx.fillRect(0, top, vw, vh - top);
    // 먼 섬과 돛단배
    const ix = ((vw * 0.65 - camX * 0.08) % (vw + 300) + vw + 300) % (vw + 300) - 150;
    ctx.fillStyle = '#3f8f55'; ell(ctx, ix, top + 2, 60, 12);
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ix + 8, top - 4); ctx.quadraticCurveTo(ix + 12, top - 24, ix + 6, top - 36); ctx.stroke();
    ctx.fillStyle = '#3fae4f'; for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(ix + 6, top - 36); ctx.rotate(-Math.PI / 2 + (k - 2) * 0.6); ell(ctx, 13, 0, 14, 4); ctx.restore(); }
    const bx = ((t * 14 - camX * 0.12) % (vw + 200) + vw + 200) % (vw + 200) - 100, by = top + 22 + Math.sin(t * 1.6) * 2;
    ctx.fillStyle = '#ffffff'; poly(ctx, [[bx, by - 4], [bx, by - 34], [bx + 20, by - 6]]);
    ctx.fillStyle = '#ff6b6b'; poly(ctx, [[bx - 2, by - 4], [bx - 2, by - 26], [bx - 16, by - 6]]);
    ctx.fillStyle = '#8a5a30'; poly(ctx, [[bx - 20, by - 3], [bx + 24, by - 3], [bx + 16, by + 5], [bx - 14, by + 5]]);
    // 물결
    for (let r = 0; r < 5; r++) {
      const yy = top + 12 + r * 18, sp = 0.2 + r * 0.12;
      ctx.strokeStyle = `rgba(255,255,255,${0.35 + r * 0.1})`; ctx.lineWidth = 2;
      for (let i = -1; i < vw / 60 + 2; i++) {
        const x = i * 60 - ((camX * sp + t * (10 + r * 4)) % 60) + (r % 2) * 30;
        ctx.beginPath(); ctx.arc(x, yy + Math.sin(t * 2 + i + r) * 1.5, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      }
    }
    // 갈매기
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const gx = ((i * 230 + t * 30 - camX * 0.15) % (vw + 100) + vw + 100) % (vw + 100) - 50, gy = 110 + i * 26 - camY * 0.06 + Math.sin(t * 2 + i) * 6;
      const f = Math.sin(t * 8 + i) * 3;
      ctx.beginPath(); ctx.moveTo(gx - 9, gy - f); ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy); ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 9, gy - f); ctx.stroke();
    }
    // 야자나무
    const step = 300, off = camX * 0.5;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const tx = i * step - off + (hash2(i, 61) % 100), baseY = hy + 4, h = 80 + (hash2(i, 63) % 30);
      ctx.strokeStyle = '#8a6038'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(tx, baseY); ctx.quadraticCurveTo(tx + 18, baseY - h * 0.5, tx + 10, baseY - h); ctx.stroke();
      ctx.fillStyle = '#3f9e55';
      for (let k = 0; k < 6; k++) { ctx.save(); ctx.translate(tx + 10, baseY - h); ctx.rotate(-Math.PI / 2 + (k - 2.5) * 0.65 + Math.sin(t * 1.5 + k) * 0.05); ell(ctx, 22, 0, 24, 5.5); ctx.restore(); }
      ctx.fillStyle = '#7a5230'; circ(ctx, tx + 7, baseY - h + 6, 3.6); circ(ctx, tx + 13, baseY - h + 7, 3.6);
    }
  },
  land(ctx, th, camX, camY, vw, vh, t, horizonY) {
    drawBackgroundBase(ctx, th, camX, camY, vw, vh, t, horizonY);
    const hy = horizonY - camY;
    const step = 210, off = camX * 0.55;
    const cols = ['#ffcf7a', '#ff9f9f', '#9fd8ff', '#c9e88f', '#e0b8ff'];
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      if (hash2(i, 71) % 3 === 0) continue;
      const hx = i * step - off + (hash2(i, 73) % 90), w = 44 + (hash2(i, 75) % 20), h = 32 + (hash2(i, 77) % 16), by = hy + 6;
      ctx.fillStyle = '#f6ead2'; ctx.fillRect(hx - w / 2, by - h, w, h);
      ctx.fillStyle = cols[hash2(i, 79) % cols.length]; poly(ctx, [[hx - w / 2 - 6, by - h], [hx, by - h - 26], [hx + w / 2 + 6, by - h]]);
      ctx.fillStyle = '#7a4f2b'; ctx.fillRect(hx - 6, by - 18, 12, 18);
      ctx.fillStyle = '#7fd3ff'; ctx.fillRect(hx - w / 2 + 6, by - h + 8, 10, 9); ctx.fillRect(hx + w / 2 - 16, by - h + 8, 10, 9);
      ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(hx - w / 2, by - h, w, h);
    }
  },
  forest(ctx, th, camX, camY, vw, vh, t, horizonY) {
    skyBase(ctx, th, vw, vh);
    const hy = horizonY - camY;
    for (let i = 0; i < 60; i++) {
      const sx = (hash2(i, 81) % 1000) / 1000 * vw, sy = (hash2(i, 83) % 1000) / 1000 * vh * 0.7;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.8 + (i % 5) * 0.3) + i));
      ctx.fillStyle = '#fffbe6'; circ(ctx, sx, sy, 0.8 + (i % 3) * 0.5);
    }
    ctx.globalAlpha = 1;
    const mx = vw * 0.78, my = 78 - camY * 0.04;
    const gl = ctx.createRadialGradient(mx, my, 20, mx, my, 120);
    gl.addColorStop(0, 'rgba(230,235,255,0.5)'); gl.addColorStop(1, 'rgba(230,235,255,0)');
    ctx.fillStyle = gl; circ(ctx, mx, my, 120);
    ctx.fillStyle = '#f4f1dc'; circ(ctx, mx, my, 36);
    ctx.fillStyle = 'rgba(190,185,160,0.55)'; circ(ctx, mx - 10, my - 8, 7); circ(ctx, mx + 12, my + 6, 5); circ(ctx, mx - 2, my + 14, 4);
    const batX = ((t * 40) % (vw + 200)) - 100;
    ctx.fillStyle = '#141428';
    for (let k = 0; k < 2; k++) {
      const bx2 = batX - k * 40, by2 = my - 20 + k * 14 + Math.sin(t * 4 + k) * 6, f = Math.sin(t * 16 + k) * 4;
      poly(ctx, [[bx2 - 10, by2 - f], [bx2, by2 + 2], [bx2 + 10, by2 - f], [bx2, by2 - 3]]);
    }
    wavyBand(ctx, vw, vh, th.far, hy - 120, 30, 0.004, 12, 0.011, camX * 0.18);
    const deadTree = (x, by, h, col, lw) => {
      ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + 2, by - h); ctx.stroke();
      ctx.lineWidth = lw * 0.55;
      for (let k = 0; k < 4; k++) {
        const yy = by - h * (0.45 + k * 0.14), d = k % 2 ? 1 : -1, len = h * (0.32 - k * 0.05);
        ctx.beginPath(); ctx.moveTo(x + 1, yy); ctx.quadraticCurveTo(x + d * len * 0.6, yy - len * 0.2, x + d * len, yy - len * 0.55); ctx.stroke();
      }
    };
    const s1 = 180, o1 = camX * 0.3;
    for (let i = Math.floor(o1 / s1) - 1; i < Math.floor((o1 + vw) / s1) + 2; i++) deadTree(i * s1 - o1 + (hash2(i, 85) % 90), hy - 60, 110 + (hash2(i, 87) % 60), '#1e2240', 7);
    wavyBand(ctx, vw, vh, th.farDark, hy - 46, 18, 0.007, 8, 0.019, camX * 0.45);
    const s2 = 240, o2 = camX * 0.5;
    for (let i = Math.floor(o2 / s2) - 1; i < Math.floor((o2 + vw) / s2) + 2; i++) deadTree(i * s2 - o2 + (hash2(i, 89) % 120), hy - 20, 150 + (hash2(i, 91) % 70), '#10132a', 10);
    for (let i = 0; i < 4; i++) {
      const fx = ((i * 330 + t * 12 - camX * 0.35) % (vw + 400) + vw + 400) % (vw + 400) - 200;
      ctx.fillStyle = 'rgba(200,200,240,0.12)'; ell(ctx, fx, hy - 30 + (i % 2) * 24, 200, 22);
    }
  },
};
const PROP_ART = {
  volcano(ctx, th, camX, camY, vw, vh, t) {
    const off = camX * 0.15, step = 640;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const x = i * step - off + (hash2(i, 95) % 200), by = vh * 0.95 - camY * 0.03, h = 160 + (hash2(i, 97) % 80);
      ctx.fillStyle = 'rgba(60,20,22,0.85)'; poly(ctx, [[x - h * 1.1, by], [x - 22, by - h], [x + 22, by - h], [x + h * 1.1, by]]);
      ctx.fillStyle = 'rgba(255,110,30,0.6)'; poly(ctx, [[x - 22, by - h], [x + 22, by - h], [x + 8, by - h + 40], [x - 6, by - h + 30]]);
      for (let k = 0; k < 4; k++) {
        const ph = (t * 0.6 + k * 0.25 + i * 0.13) % 1;
        ctx.fillStyle = `rgba(255,170,60,${1 - ph})`; circ(ctx, x + Math.sin(k * 2 + i) * 30 * ph, by - h - ph * 90 + ph * ph * 60, 4 - ph * 2);
      }
    }
  },
  dark(ctx, th, camX, camY, vw, vh, t) {
    for (let i = 0; i < 16; i++) {
      const x = ((hash2(i, 101) % 1000) / 1000 * (vw + 60) - camX * 0.2) % (vw + 60);
      const y = (hash2(i, 103) % 1000) / 1000 * vh;
      ctx.fillStyle = `rgba(255,214,110,${0.15 + 0.15 * Math.sin(t * 2 + i)})`; circ(ctx, (x + vw + 60) % (vw + 60) - 30, y, 2);
    }
  },
  echo(ctx, th, camX, camY, vw, vh, t) {
    for (let i = 0; i < 14; i++) {
      const x = ((hash2(i, 107) % 1000) / 1000 * (vw + 80) + Math.sin(t * 0.5 + i) * 30 - camX * 0.25) % (vw + 80);
      const y = ((hash2(i, 109) % 1000) / 1000 * vh - t * (8 + (i % 4) * 4)) % vh;
      ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t + i);
      drawNote(ctx, (x + vw + 80) % (vw + 80) - 40, (y + vh) % vh, 1.4 + (i % 3) * 0.4, Math.sin(t + i) * 0.3, '#b8a8ff');
    }
    ctx.globalAlpha = 1;
  },
  spider(ctx, th, camX, camY, vw, vh, t) {
    const off = camX * 0.3, step = 340;
    ctx.strokeStyle = 'rgba(230,225,240,0.22)'; ctx.lineWidth = 1.4;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const cx = i * step - off + (hash2(i, 111) % 120), cy = 40 + (hash2(i, 113) % 140) - camY * 0.05, R = 70 + (hash2(i, 115) % 50);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
      for (let r = 14; r < R; r += 14) { ctx.beginPath(); for (let k = 0; k <= 8; k++) { const a = k * Math.PI / 4; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.stroke(); }
      const sy = cy + 30 + Math.sin(t * 1.2 + i) * 20;
      ctx.beginPath(); ctx.moveTo(cx + R * 0.7, cy); ctx.lineTo(cx + R * 0.7, sy + 60); ctx.stroke();
      ctx.fillStyle = 'rgba(40,20,50,0.5)'; circ(ctx, cx + R * 0.7, sy + 64, 6);
    }
  },
  trex(ctx, th, camX, camY, vw, vh, t) {
    const off = camX * 0.4, step = 260;
    for (let i = Math.floor(off / step) - 1; i < Math.floor((off + vw) / step) + 2; i++) {
      const x = i * step - off;
      ctx.fillStyle = 'rgba(90,70,80,0.55)'; ctx.fillRect(x - 22, 0, 44, vh);
      ctx.fillStyle = 'rgba(120,96,108,0.5)'; ctx.fillRect(x - 28, vh * 0.12 - camY * 0.05, 56, 14);
      ctx.fillStyle = 'rgba(30,14,24,0.6)'; rrect(ctx, x + 60, vh * 0.2 - camY * 0.05, 70, 110, 35); ctx.fill();
      ctx.fillStyle = 'rgba(255,170,80,0.2)'; rrect(ctx, x + 66, vh * 0.2 + 6 - camY * 0.05, 58, 100, 29); ctx.fill();
      const fy = vh * 0.36 - camY * 0.05;
      ctx.fillStyle = '#c0392b'; poly(ctx, [[x - 18, fy], [x + 18, fy], [x + 18, fy + 64], [x, fy + 52], [x - 18, fy + 64]]);
      ctx.save(); ctx.translate(x, fy + 24); ctx.globalAlpha = 0.9; drawCrown(ctx, 0, 0, 22, 15, '#4fc3f7'); ctx.restore();
      const fl = Math.sin(t * 12 + i) * 3;
      ctx.fillStyle = 'rgba(255,150,50,0.85)';
      ctx.beginPath(); ctx.moveTo(x - 30, fy - 20); ctx.quadraticCurveTo(x - 36, fy - 36, x - 30, fy - 46 - fl); ctx.quadraticCurveTo(x - 24, fy - 36, x - 30, fy - 20); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 30, fy - 20); ctx.quadraticCurveTo(x + 24, fy - 36, x + 30, fy - 46 + fl); ctx.quadraticCurveTo(x + 36, fy - 36, x + 30, fy - 20); ctx.fill();
    }
  },
};

// ---------- 이야기 장면 ----------
function storyGround(ctx, w, h, top, bot, hill, groundCol, grassCol) {
  const groundY = h * 0.85;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, top); sky.addColorStop(1, bot);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = hill;
  ctx.beginPath(); ctx.moveTo(0, groundY);
  for (let x = 0; x <= w; x += 20) ctx.lineTo(x, groundY - 60 - 30 * Math.sin(x * 0.008));
  ctx.lineTo(w, groundY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = groundCol; ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = grassCol; ctx.fillRect(0, groundY - 4, w, 12);
  return groundY;
}
function bunting(ctx, w, y, t) {
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(w / 2, y + 40, w, y); ctx.stroke();
  const cols = ['#ff4d6d', '#ffd23f', '#4fc3f7', '#7bd88f', '#c77dff'];
  for (let i = 1; i < 14; i++) {
    const k = i / 14, x = w * k, yy = y + 40 * 4 * k * (1 - k) * 0.5 * 2 * 0.5 + Math.sin(t * 3 + i) * 1.5;
    ctx.fillStyle = cols[i % 5]; poly(ctx, [[x - 9, yy], [x + 9, yy], [x, yy + 18]]);
  }
}
function confetti(ctx, w, h, t, n) {
  for (let i = 0; i < n; i++) {
    const cx = (hash2(i, 3) % 1000) / 1000 * w, sp = 40 + (i % 5) * 20;
    const cy = ((t * sp + (hash2(i, 9) % 1000)) % (h + 40)) - 20;
    ctx.fillStyle = ['#ff4d6d', '#ffd23f', '#4fc3f7', '#7bd88f', '#c77dff'][i % 5];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 3 + i); ctx.fillRect(-3, -5, 6, 10); ctx.restore();
  }
}
const STORY_ART = {
  village(ctx, w, h, t) {
    const gy = storyGround(ctx, w, h, '#6fc8f5', '#d4f3ff', '#a5dca0', '#9c6839', '#5cc94a');
    const s = Math.min(w, h) / 410;
    bunting(ctx, w, h * 0.12, t);
    drawBananaTree(ctx, w * 0.16, gy, s * 1.1, true, t);
    drawPedestal(ctx, w * 0.45, gy, s * 1.6);
    drawGreatMedal(ctx, w * 0.45, gy - 100 * s, s * 0.9, t);
    drawMoongchi(ctx, w * 0.72, gy, { facing: -1, pose: 'chest', walk: t * 8, t, scale: s * 2.2, costume: 0 });
    ctx.save(); ctx.font = `${Math.round(22 * s + 6)}px Jua, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = '#7a3b00'; ctx.strokeText('탐험 대회', w * 0.45, h * 0.22); ctx.fillStyle = '#ffe066'; ctx.fillText('탐험 대회', w * 0.45, h * 0.22);
    ctx.restore();
  },
  theft(ctx, w, h, t) {
    const gy = storyGround(ctx, w, h, '#5f6fb5', '#c9a7d8', '#7d90c8', '#7a5a3a', '#4f9a45');
    const s = Math.min(w, h) / 410;
    drawBananaTree(ctx, w * 0.16, gy, s * 1.1, false, t);
    drawPedestal(ctx, w * 0.4, gy, s * 1.6);
    ctx.save(); ctx.translate(w * 0.68, gy + Math.abs(Math.sin(t * 6)) * -6); ctx.scale(s * 1.5, s * 1.5);
    drawTrex(ctx, 0, 0, { facing: 1, state: 'chase', mouth: 0.2, carry: true }, t);
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const a = t * 2 + i;
      drawMedal(ctx, w * 0.62 + Math.cos(a) * 70 * s, gy - 170 * s + Math.sin(a * 1.3) * 30 * s, 1.1 * s, a, 1, true);
    }
    drawMoongchi(ctx, w * 0.12, gy, { facing: 1, pose: 'hurt', t, scale: s * 2.2, costume: 0 });
  },
  go(ctx, w, h, t) {
    const gy = storyGround(ctx, w, h, '#6fc8f5', '#d4f3ff', '#a5dca0', '#7a4f2b', '#5cc94a');
    const s = Math.min(w, h) / 410;
    const icons = ['storm', 'typhoon', 'quake', 'icicle', 'eruption', 'bear', 'medals', 'song', 'web'];
    const y0 = h * 0.3;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6; ctx.setLineDash([10, 10]);
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const x = w * (0.08 + i * 0.084), y = y0 + Math.sin(i * 1.4) * 34 * s; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i <= 9; i++) {
      const x = w * (0.08 + i * 0.084), y = y0 + Math.sin(i * 1.4) * 34 * s, bob = Math.sin(t * 3 + i) * 3;
      ctx.fillStyle = i === 9 ? '#ff4d6d' : '#2b1d14'; circ(ctx, x, y + bob, 17 * s + 6);
      if (i < 9) drawMissionIcon(ctx, x, y + bob, (0.6 * s + 0.35), icons[i], t);
      else drawCrown(ctx, x, y + bob, 20 * s + 6, 14 * s + 4, '#4fc3f7');
    }
    drawMoongchi(ctx, w * 0.3, gy, { facing: 1, pose: 'walk', walk: t * 9, t, scale: s * 2.2, costume: 0 });
    drawMedal(ctx, w * 0.75, gy - 70 * s, s * 2, t);
  },
  ending(ctx, w, h, t) {
    const gy = storyGround(ctx, w, h, '#6fc8f5', '#d4f3ff', '#a5dca0', '#9c6839', '#5cc94a');
    const s = Math.min(w, h) / 410;
    bunting(ctx, w, h * 0.12, t);
    drawPedestal(ctx, w * 0.42, gy, s * 1.6);
    drawGreatMedal(ctx, w * 0.42, gy - 100 * s, s * 0.9, t);
    drawMoongchi(ctx, w * 0.18, gy, { facing: 1, pose: 'cheer', walk: t * 8, t, scale: s * 2.2, costume: 0 });
    ctx.save(); ctx.translate(w * 0.74, gy); ctx.scale(s * 1.4, s * 1.4);
    drawTrex(ctx, 0, 0, { facing: -1, state: 'sorry' }, t);
    ctx.restore();
    confetti(ctx, w, h, t, 40);
  },
};
