// 노래방: 동요를 골라 듣고, 뭉치와 아기 뭉치가 박자에 맞춰 춤춰요.
// 무대를 톡톡 누르면 지금 화음에 맞는 종소리가 나서, 글을 모르는 동생도 같이 연주할 수 있어요.
'use strict';

const Sing = (() => {
  // 노래마다 무대 꾸미기: 배경색, 양옆 소품, 떠다니는 것
  const SCENES = {
    title: { kind: 'sea', sky: ['#0b4f8a', '#2aa7e8'], floor: '#e9d29a' },
    jungle: { kind: 'bears', sky: ['#2f7d3b', '#8fdc7b'], floor: '#b98552' },
    mushroom: { kind: 'butterfly', sky: ['#f7a8d4', '#fff0f8'], floor: '#9fd67f' },
    sand: { kind: 'bridge', sky: ['#f2a65a', '#ffe7b0'], floor: '#d7a35e' },
    dino: { kind: 'plane', sky: ['#3fa9f5', '#d6f1ff'], floor: '#8fd16f' },
    ice: { kind: 'snow', sky: ['#4f7fc0', '#cfeeff'], floor: '#f4fbff' },
    candy: { kind: 'party', sky: ['#ff7ab8', '#ffe2f0'], floor: '#ffd1e6' },
    mini: { kind: 'stars', sky: ['#0f1640', '#3b3a8a'], floor: '#52508f' },
    lava: { kind: 'bells', sky: ['#ff7a3d', '#ffd9a8'], floor: '#c9764a' },
    boss: { kind: 'king', sky: ['#2c1a45', '#7b5aa6'], floor: '#5b3f7a' },
    sea: { kind: 'boat', sky: ['#3aa6e8', '#bfeaff'], floor: '#e9d29a' },
    forest: { kind: 'forest', sky: ['#1d3326', '#557a5c'], floor: '#4f3a2a' },
    echo: { kind: 'musicbox', sky: ['#2a2350', '#6a5aa8'], floor: '#5a4a7a' },
    spider: { kind: 'spider', sky: ['#4b5a75', '#a9b8cc'], floor: '#7a6a5a' },
    none: { kind: 'none', sky: ['#3a2a55', '#8a6aa8'], floor: '#a8734a' },
  };
  const NOTE_CH = ['♪', '♫', '♩', '♬', '★'];
  const NOTE_COL = ['#ff4d6d', '#ffd23f', '#4fc3f7', '#7bd88f', '#c77dff', '#ff9f43'];
  let cv = null, g = null, raf = 0, opened = false, speed = 1, last = 0, t = 0;
  let W = 0, H = 0, dpr = 1, parts = [], hop = [0, 0], lastBeat = -1;

  function friendName() { return ((Save.data && Save.data.friend) || '').trim(); }
  const rang = (n) => n + (hasBatchim(n) ? '이랑' : '랑');
  function titleText() {
    const f = friendName();
    return f ? `${rang(playerName())} ${rang(f)} 노래방` : `${playerName()}의 노래방`;
  }

  // ---------- 화면 ----------
  function buildList() {
    const list = document.getElementById('sing-list');
    list.textContent = '';
    const cur = Sound.current;
    for (const s of Sound.songList()) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sing-song' + (s.key === cur ? ' on' : '');
      b.setAttribute('aria-pressed', s.key === cur ? 'true' : 'false');
      b.innerHTML = `<span class="ss-icon" aria-hidden="true">${s.icon}</span><span class="ss-name">${s.name}</span>`;
      b.addEventListener('click', () => { Sound.init(); play(s.key); });
      list.appendChild(b);
    }
    document.querySelectorAll('#sing-speed [data-sp]').forEach((b) => {
      const on = +b.dataset.sp === speed;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function play(key) {
    Sound.playMusic(key, true);
    Sound.setTempo(speed);
    lastBeat = -1;
    buildList();
    burst(W * 0.5, H * 0.45, 14);
  }
  function stop() { Sound.stopMusic(); buildList(); }

  function open() {
    G.state = 'sing';
    document.getElementById('sing-title').textContent = titleText();
    // 노래방에 들어오면 아기상어부터 (처음 화면 음악이 이미 아기상어면 이어서 들어요)
    if (!JUKE_KEYS().includes(Sound.current)) Sound.playMusic('title');
    Sound.setTempo(speed);
    buildList();
    UI.show('sing');
    resize();
    parts = []; hop = [0, 0]; lastBeat = -1;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    opened = true;
    const f = friendName();
    Voice.say(f ? `${rang(playerName())} ${rang(f)} 노래방이야! 듣고 싶은 노래를 골라 봐!` : '노래방이야! 듣고 싶은 노래를 골라 봐!');
  }
  function close() {
    opened = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    Sound.setTempo(1);
  }
  const JUKE_KEYS = () => Sound.songList().map((s) => s.key);

  function resize() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth || 320; H = cv.clientHeight || 160;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }

  // ---------- 톡톡 ----------
  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 160;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, life: 1.4, max: 1.4, ch: pick(NOTE_CH), col: pick(NOTE_COL), size: 16 + Math.random() * 14, rot: rand(-0.5, 0.5), wob: Math.random() * 6 });
    }
  }
  function onTap(e) {
    e.preventDefault();
    Sound.init();
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const k = Math.round((1 - Math.max(0, Math.min(1, y / r.height))) * 6);
    Sound.tapNote(k);
    burst(x, y, 4);
    const mx = W * 0.42, bx = W * 0.6;
    hop[Math.abs(x - mx) < Math.abs(x - bx) ? 0 : 1] = 1;
  }

  // ---------- 그리기 ----------
  function emo(ch, x, y, size, rot, alpha) {
    g.save(); g.translate(x, y);
    if (rot) g.rotate(rot);
    if (alpha !== undefined) g.globalAlpha *= alpha;
    g.font = `${Math.max(8, Math.round(size))}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#000000'; // 색 그림 글자도 채우기 색의 투명도를 따라가요
    g.fillText(ch, 0, 0);
    g.restore();
  }
  function note(p) {
    const k = Math.min(1, p.life / p.max * 2.2);
    g.save(); g.translate(p.x + Math.sin(t * 5 + p.wob) * 6, p.y); g.rotate(p.rot);
    g.globalAlpha = k;
    g.font = `${Math.round(p.size)}px Jua, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 4; g.strokeStyle = '#2b1d14'; g.lineJoin = 'round';
    g.strokeText(p.ch, 0, 0);
    g.fillStyle = p.col; g.fillText(p.ch, 0, 0);
    g.restore();
  }
  function curtains(u) {
    const cw = Math.max(26, W * 0.07);
    for (const side of [0, 1]) {
      g.save();
      if (side) { g.translate(W, 0); g.scale(-1, 1); }
      const gr = g.createLinearGradient(0, 0, cw, 0);
      gr.addColorStop(0, '#7a0f22'); gr.addColorStop(0.35, '#d6334f'); gr.addColorStop(0.6, '#9c1a30'); gr.addColorStop(1, '#c82a45');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(cw, 0);
      g.quadraticCurveTo(cw * 0.55, H * 0.55, cw * 0.9, H); g.lineTo(0, H); g.closePath(); g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(cw * 0.25, H * 0.52, cw * 0.55, 4 * u);
      g.restore();
    }
    // 위쪽 주름 장식
    const n = Math.max(6, Math.round(W / 70)), sw = W / n;
    g.fillStyle = '#b3243b';
    g.fillRect(0, 0, W, 9 * u);
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(sw * (i + 0.5), 9 * u, sw / 2, 0, Math.PI); g.fill(); }
    g.fillStyle = '#ffd23f';
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(sw * (i + 0.5), 9 * u + sw / 2 - 2 * u, 2.2 * u, 0, Math.PI * 2); g.fill(); }
  }
  function floorStrip(sc, b, playing, fy, u) {
    g.fillStyle = sc.floor; g.fillRect(0, fy, W, H - fy);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, fy, W, 3 * u);
    // 반짝 마루: 박자마다 불이 옮겨 가요
    const n = 8, tw = W / n, lit = playing ? Math.floor(b) % n : -1;
    for (let i = 0; i < n; i++) {
      const on = i === lit || i === (lit + 4) % n;
      g.fillStyle = on ? NOTE_COL[(Math.floor(b) + i) % NOTE_COL.length] : 'rgba(0,0,0,0.10)';
      g.globalAlpha = on ? 0.55 : 1;
      g.beginPath(); g.ellipse(tw * (i + 0.5), fy + (H - fy) * 0.55, tw * 0.36, (H - fy) * 0.24, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }
  function spotlights(b, playing) {
    if (!playing) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const side of [0, 1]) {
      const sx = side ? W * 0.86 : W * 0.14, a = Math.sin(b * Math.PI / 2 + side * Math.PI) * 0.35;
      const tx = W * 0.5 + Math.sin(a) * W * 0.5, ty = H * 0.95;
      const gr = g.createLinearGradient(sx, 0, tx, ty);
      gr.addColorStop(0, 'rgba(255,240,170,0.32)'); gr.addColorStop(1, 'rgba(255,240,170,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(sx - 6, 0); g.lineTo(sx + 6, 0); g.lineTo(tx + W * 0.1, ty); g.lineTo(tx - W * 0.1, ty); g.closePath(); g.fill();
    }
    g.restore();
  }

  function props(sc, b, playing, fy, u) {
    const bi = Math.floor(b), ph = b - bi, kick = playing ? Math.pow(1 - ph, 3) : 0;
    const L = W * 0.18, R = W * 0.82, big = 30 * u;
    switch (sc.kind) {
      case 'sea': {
        // 물방울 무늬 빛 + 헤엄치는 상어와 물고기
        g.fillStyle = 'rgba(255,255,255,0.16)';
        for (let i = 0; i < 9; i++) { const x = (i * 97 + t * 24) % (W + 40) - 20, y = fy - ((t * 30 + i * 53) % (fy * 0.9)); g.beginPath(); g.arc(x, y, (2 + (i % 3)) * u, 0, Math.PI * 2); g.fill(); }
        const sx = ((t * 55) % (W + 160)) - 80;
        emo('🦈', sx, fy * 0.36 + Math.sin(t * 2.4) * 8 * u, big * (1 + kick * 0.15), Math.sin(t * 2.4) * 0.1);
        emo('🐟', W - ((t * 40 + 120) % (W + 120)) + 60, fy * 0.6, big * 0.55);
        emo('🐠', W - ((t * 32 + 380) % (W + 120)) + 60, fy * 0.22, big * 0.5);
        break;
      }
      case 'bears': {
        emo('🏠', L, fy - big * 0.45, big * 1.1);
        const sz = [1, 0.84, 0.64];
        for (let i = 0; i < 3; i++) {
          const jump = playing && bi % 3 === i ? Math.sin(ph * Math.PI) * 14 * u : 0;
          emo('🐻', R - 26 * u + i * 22 * u, fy - big * sz[i] * 0.5 - jump, big * sz[i]);
        }
        break;
      }
      case 'butterfly': {
        for (let i = 0; i < 3; i++) {
          const a = t * (0.6 + i * 0.17) + i * 2.1;
          emo('🦋', W * 0.5 + Math.sin(a) * W * 0.36, fy * 0.42 + Math.sin(a * 2) * fy * 0.22, big * 0.7, Math.sin(t * 9 + i) * 0.25);
        }
        emo('🌷', L, fy - big * 0.4, big * 0.9 * (1 + kick * 0.12));
        emo('🌼', R, fy - big * 0.4, big * 0.9 * (1 + kick * 0.12));
        break;
      }
      case 'bridge':
        emo('🌉', L, fy - big * 0.5, big * 1.2, Math.sin(b * Math.PI) * 0.05);
        emo('🏰', R, fy - big * 0.55 - kick * 6 * u, big * 1.15);
        break;
      case 'plane': {
        for (let i = 0; i < 3; i++) emo('☁️', ((t * (14 + i * 6) + i * 210) % (W + 120)) - 60, fy * (0.18 + i * 0.16), big * (0.9 - i * 0.12), 0, 0.9);
        const px = ((t * 80) % (W + 200)) - 100;
        emo('✈️', px, fy * 0.3 + Math.sin(t * 2) * 10 * u, big * 0.9, Math.sin(t * 2) * 0.12);
        break;
      }
      case 'snow': {
        g.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 26; i++) { const x = (i * 61 + Math.sin(t + i) * 14 + W) % W, y = (t * (20 + (i % 5) * 7) + i * 37) % fy; g.beginPath(); g.arc(x, y, (1.5 + (i % 3)) * u, 0, Math.PI * 2); g.fill(); }
        emo('🎄', L, fy - big * 0.55, big * 1.2);
        emo('🔔', R - 12 * u, fy * 0.28, big * 0.75, Math.sin(b * Math.PI) * 0.5);
        emo('🔔', R + 14 * u, fy * 0.28, big * 0.75, -Math.sin(b * Math.PI) * 0.5);
        emo('🎁', R, fy - big * 0.38 - kick * 5 * u, big * 0.8);
        break;
      }
      case 'party': {
        for (let i = 0; i < 4; i++) emo('🎈', (i * 0.27 + 0.1) * W, fy - ((t * 26 + i * 70) % (fy + 40)) + 20, big * 0.7, Math.sin(t * 2 + i) * 0.15);
        emo('🎂', L, fy - big * 0.45 - kick * 4 * u, big * 1.05);
        emo('🎁', R, fy - big * 0.4 - kick * 6 * u, big * 0.85);
        break;
      }
      case 'stars': {
        for (let i = 0; i < 14; i++) {
          const x = ((i * 0.137 + 0.05) % 1) * W, y = ((i * 0.291 + 0.06) % 0.8) * fy;
          const k = playing && (bi + i) % 4 === 0 ? 1 + kick * 0.6 : 0.8 + Math.sin(t * 3 + i) * 0.12;
          emo('⭐', x, y, 14 * u * k);
        }
        emo('🌙', L, fy * 0.3, big * 0.95, -0.2);
        break;
      }
      case 'bells':
        emo('⏰', L, fy - big * 0.45, big * 0.95, playing ? Math.sin(t * 40) * 0.08 * kick * 3 : 0);
        emo('🔔', R, fy * 0.32, big * 0.85, Math.sin(b * Math.PI) * 0.55);
        emo('💤', L + 22 * u, fy * 0.35 - (t * 12) % (16 * u), big * 0.5, 0, 0.8);
        break;
      case 'boat': {
        // 출렁이는 물결 위로 노 젓는 배가 지나가요
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2.5 * u;
        for (let i = 0; i < 3; i++) {
          const yy = fy * (0.55 + i * 0.13);
          g.beginPath();
          for (let x = 0; x <= W; x += 8) { const y = yy + Math.sin(x * 0.035 + t * (1.6 + i * 0.4) + i) * 4 * u; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
          g.stroke();
        }
        const bx = ((t * 34) % (W + 160)) - 80;
        emo('🚣', bx, fy * 0.46 + Math.sin(t * 2.2) * 5 * u, big * (1 + kick * 0.12), Math.sin(t * 2.2) * 0.12);
        emo('⛵', W - ((t * 16 + 200) % (W + 120)) + 60, fy * 0.3, big * 0.65, Math.sin(t * 1.7) * 0.08);
        emo('☀️', R, fy * 0.16, big * 0.8 * (1 + kick * 0.08));
        break;
      }
      case 'forest': {
        // 반딧불이가 반짝이는 밤 숲, 부엉이가 박자에 맞춰 고개를 갸웃
        for (let i = 0; i < 12; i++) {
          const x = ((i * 0.173 + 0.04) % 1) * W + Math.sin(t * 0.7 + i) * 18 * u, y = ((i * 0.317 + 0.1) % 0.8) * fy + Math.cos(t * 0.9 + i * 2) * 10 * u;
          const a = 0.35 + 0.35 * Math.sin(t * 3 + i * 1.7);
          g.fillStyle = `rgba(255,240,140,${a.toFixed(2)})`; g.beginPath(); g.arc(x, y, 2.6 * u, 0, Math.PI * 2); g.fill();
        }
        emo('🌲', L - 8 * u, fy - big * 0.6, big * 1.3);
        emo('🌲', R + 10 * u, fy - big * 0.62, big * 1.35);
        emo('🦉', R - 6 * u, fy * 0.26, big * 0.62, Math.sin(b * Math.PI) * 0.18);
        emo('🍄', L + 28 * u, fy - big * 0.22, big * 0.5 * (1 + kick * 0.15));
        emo('🌙', W * 0.5, fy * 0.14, big * 0.6, -0.2, 0.85);
        break;
      }
      case 'musicbox': {
        // 촛불 옆 오르골: 작은 발레 인형이 빙글빙글, 음표가 동굴 위로 둥실
        emo('🎁', L, fy - big * 0.38, big * 0.95);
        emo('🩰', L, fy - big * 1.0 - kick * 4 * u, big * 0.5, Math.sin(t * 3) * 0.35);
        emo('🕯️', R, fy - big * 0.45, big * 0.8, 0, 0.75 + Math.sin(t * 11) * 0.1 + Math.sin(t * 7.3) * 0.1);
        for (let i = 0; i < 6; i++) {
          const k = (t * 0.25 + i / 6) % 1;
          emo(i % 2 ? '♪' : '♫', L + 20 * u + Math.sin(k * 6 + i) * 30 * u + k * W * 0.25, fy - big - k * fy * 0.7, 14 * u + 6 * u * (1 - k), Math.sin(k * 8) * 0.3, 1 - k);
        }
        break;
      }
      case 'spider': {
        // 거미가 박자에 맞춰 줄을 타고 오르내려요. 비가 오다가 해가 떠요
        const sx = R, top = fy * 0.04, sy = fy * (0.2 + 0.42 * (0.5 + 0.5 * Math.sin(b * Math.PI / 4)));
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.6 * u;
        g.beginPath(); g.moveTo(sx, top); g.lineTo(sx, sy); g.stroke();
        emo('🕷️', sx, sy + big * 0.3, big * 0.8 * (1 + kick * 0.1), Math.sin(t * 4) * 0.12);
        const sunny = Math.floor(b / 12) % 2 === 1;
        if (!sunny) {
          g.strokeStyle = 'rgba(220,235,255,0.7)'; g.lineWidth = 1.4 * u;
          for (let i = 0; i < 16; i++) { const x = (i * 53 + t * 40) % W, y = (t * 260 + i * 71) % fy; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3 * u, y + 9 * u); g.stroke(); }
        }
        emo(sunny ? '☀️' : '🌧️', L, fy * 0.24, big * 0.9 * (1 + kick * 0.08));
        emo('🕸️', L + 6 * u, fy - big * 0.45, big * 0.85, 0, 0.8);
        break;
      }
      case 'king':
        emo('🏔️', W * 0.5, fy - big * 0.4, big * 2.6, 0, 0.35);
        emo('🏰', L, fy - big * 0.55, big * 1.1);
        emo('👑', R, fy - big * 0.5 - kick * 9 * u, big * (0.9 + kick * 0.2));
        break;
      default:
        emo('🎤', W * 0.5, fy * 0.32, big, Math.sin(t * 2) * 0.1);
    }
  }

  function dancer(x, fy, s, b, playing, baby, hk) {
    const bi = Math.floor(b), ph = b - bi;
    const move = playing ? (Math.floor(b / 4) + (baby ? 2 : 0)) % 5 : -1;
    let pose = 'idle', yy = 0, rot = 0, facing = baby ? -1 : 1;
    const tt = playing ? b * 0.6283 : t; // 팔 흔들기를 박자에 맞춰요
    switch (move) {
      case 0: pose = 'cheer'; rot = Math.sin(b * Math.PI) * 0.15; yy = -Math.abs(Math.sin(b * Math.PI)) * 6; break;
      case 1: pose = ph < 0.4 ? 'clap' : 'idle'; yy = -Math.pow(1 - ph, 2) * 5; facing = Math.floor(b / 2) % 2 ? -facing : facing; break;
      case 2: pose = ph < 0.55 ? 'jump' : 'fall'; yy = -Math.sin(ph * Math.PI) * 16; break;
      case 3: pose = 'chest'; yy = -Math.pow(1 - ph, 2) * 3; break;
      case 4: pose = 'cheer'; facing = bi % 2 ? -1 : 1; yy = -Math.sin(ph * Math.PI) * 9; rot = (bi % 2 ? -1 : 1) * 0.08; break;
      default: break;
    }
    if (hk > 0) { pose = 'jump'; yy -= Math.sin(hk * Math.PI) * 26; }
    const air = Math.max(0, -yy);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath(); g.ellipse(x, fy + 2 * s, Math.max(4, 16 - air * 0.3) * s, 3.6 * s, 0, 0, Math.PI * 2); g.fill();
    drawMoongchi(g, x, fy + yy * s, { facing, pose, t: tt, costume: baby ? 8 : Save.data.costume, scale: s, rot, noIdleBeat: !playing });
  }

  function draw() {
    const info = Sound.info();
    const playing = !!info && Sound.beat() >= 0;
    const b = playing ? Sound.beat() : t * 1.6;
    const key = info && SCENES[info.key] ? info.key : 'none';
    const sc = SCENES[key];
    const u = Math.max(0.6, Math.min(W, H * 2) / 300);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, sc.sky[0]); sky.addColorStop(1, sc.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const fy = Math.round(H * 0.8);
    spotlights(b, playing);
    props(sc, b, playing, fy, u);
    floorStrip(sc, b, playing, fy, u);
    const s = Math.max(0.75, Math.min(H / 128, W / 260));
    dancer(W * 0.42, fy, s, b, playing, false, hop[0]);
    dancer(W * 0.6, fy, s * 0.66, b + (playing ? 0 : 0.7), playing, true, hop[1]);
    for (const p of parts) note(p);
    curtains(u);
    // 노래 이름 간판
    const label = info ? `${info.icon} ${info.name}` : '노래를 골라 봐요!';
    g.font = `${Math.round(15 * u)}px Jua, sans-serif`;
    const tw = g.measureText(label).width + 26 * u, th = 24 * u, lx = W / 2 - tw / 2, ly = 14 * u;
    g.fillStyle = 'rgba(43,29,20,0.82)';
    g.beginPath(); g.moveTo(lx + 10 * u, ly); g.arcTo(lx + tw, ly, lx + tw, ly + th, 10 * u); g.arcTo(lx + tw, ly + th, lx, ly + th, 10 * u);
    g.arcTo(lx, ly + th, lx, ly, 10 * u); g.arcTo(lx, ly, lx + tw, ly, 10 * u); g.closePath(); g.fill();
    g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, W / 2, ly + th / 2 + 1);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    let dt = (now - last) / 1000; last = now;
    if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
    t += dt;
    if (!opened || !cv || UI.cur !== 'sing') return;
    if (cv.clientWidth !== W || cv.clientHeight !== H) resize();
    for (let i = 0; i < 2; i++) hop[i] = Math.max(0, hop[i] - dt * 2.4);
    // 노래에 맞춰 뭉치 머리 위로 음표가 퐁퐁
    const bt = Sound.beat();
    if (bt >= 0) {
      const bi = Math.floor(bt);
      if (bi !== lastBeat) {
        lastBeat = bi;
        if (bi % 2 === 0) parts.push({ x: W * (bi % 4 ? 0.6 : 0.42), y: H * 0.38, vx: rand(-30, 30), vy: rand(-90, -60), life: 1.6, max: 1.6, ch: pick(NOTE_CH), col: pick(NOTE_COL), size: 18, rot: rand(-0.4, 0.4), wob: Math.random() * 6 });
        // 산속 왕의 궁전은 원래 곡처럼 점점 빨라져요 (아주 빨라지면 다시 처음 빠르기로)
        if (Sound.current === 'boss') Sound.setTempo(speed * (1 + Math.floor((bi % 96) / 16) * 0.15));
      }
    }
    for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.vx *= 0.99; }
    parts = parts.filter((p) => p.life > 0);
    if (parts.length > 120) parts.splice(0, parts.length - 120);
    try { draw(); } catch (e) { if (!loop.warned) { loop.warned = true; console.error(e); } }
  }

  function bind() {
    cv = document.getElementById('sing-cv');
    g = cv.getContext('2d');
    cv.addEventListener('pointerdown', onTap);
    document.querySelectorAll('#sing-speed [data-sp]').forEach((b) => b.addEventListener('click', () => {
      Sound.init(); Sound.sfx('click');
      speed = +b.dataset.sp;
      Sound.setTempo(speed);
      buildList();
    }));
    document.getElementById('sing-stop').addEventListener('click', () => { Sound.sfx('click'); stop(); });
    window.addEventListener('resize', () => { if (opened) resize(); });
  }

  return { open, close, bind, get active() { return opened; }, debug: () => ({ parts: parts.length, W, H, speed, song: Sound.current }) };
})();
