// 소리: 효과음과 배경음악을 모두 Web Audio로 즉석에서 만들어요 (소리 파일 없음).
'use strict';

const Sound = (() => {
  let ctx = null, comp = null, sfxBus = null, musicBus = null, musicFilter = null, noiseBuf = null;
  let sfxOn = true, musicOn = true;
  let combo = 0, comboT = 0;

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.5 : 0; sfxBus.connect(comp);
    musicFilter = ctx.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 3400;
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.2 : 0;
    musicFilter.connect(musicBus); musicBus.connect(comp);
    // 살짝 울리는 메아리: 칩튠 소리가 더 풍성하게 들려요
    try {
      const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
      dl.delayTime.value = 0.19; fb.gain.value = 0.22; wet.gain.value = 0.2;
      musicFilter.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(musicBus);
    } catch (e) { /* 메아리 없이도 괜찮아요 */ }
    // 옛 게임기 같은 펄스파 (25%, 12.5%)
    for (const [k, duty] of [['pulse25', 0.25], ['pulse12', 0.125]]) {
      try {
        const n = 40, re = new Float32Array(n), im = new Float32Array(n);
        for (let i = 1; i < n; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
        waves[k] = ctx.createPeriodicWave(re, im);
      } catch (e) { /* 기본 파형을 써요 */ }
    }
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(tickMusic, 25);
  }

  function tone(o) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.at || 0);
    const dur = o.dur || 0.12;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f || 440, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + dur);
    const g = ctx.createGain();
    const vol = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  function noise(o) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.at || 0);
    const dur = o.dur || 0.2;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = o.filter || 'lowpass';
    flt.frequency.setValueAtTime(o.f || 1200, t0);
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t0 + dur);
    flt.Q.value = o.q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(o.bus || sfxBus);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.03);
  }

  const N = (name) => {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    if (!m) return 0;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    const midi = 12 * (parseInt(m[3], 10) + 1) + base + acc;
    return 440 * Math.pow(2, (midi - 69) / 12);
  };

  const SFX = {
    jump() { tone({ f: 300, f2: 640, dur: 0.13, type: 'square', vol: 0.12 }); },
    hop() { tone({ f: 340, f2: 520, dur: 0.08, type: 'square', vol: 0.07 }); },
    whoosh() { noise({ filter: 'bandpass', f: 1600, f2: 500, dur: 0.09, vol: 0.18, q: 1.2 }); },
    hit() {
      tone({ f: 190, f2: 120, dur: 0.07, type: 'triangle', vol: 0.25 });
      noise({ f: 900, dur: 0.06, vol: 0.18 });
    },
    clink() {
      tone({ f: 1250, dur: 0.07, type: 'triangle', vol: 0.12 });
      tone({ f: 1870, dur: 0.06, type: 'triangle', vol: 0.08, at: 0.025 });
    },
    breakSoft() {
      noise({ f: 1000, f2: 260, dur: 0.15, vol: 0.38 });
      tone({ f: 150, f2: 60, dur: 0.11, type: 'sine', vol: 0.28 });
    },
    breakMedium() {
      noise({ filter: 'bandpass', f: 1900, f2: 500, dur: 0.17, vol: 0.4, q: 0.9 });
      tone({ f: 230, f2: 90, dur: 0.09, type: 'square', vol: 0.09 });
    },
    breakHard() {
      noise({ f: 700, f2: 120, dur: 0.25, vol: 0.5 });
      tone({ f: 95, f2: 40, dur: 0.22, type: 'sine', vol: 0.4 });
    },
    breakCrystal() {
      noise({ filter: 'highpass', f: 3000, dur: 0.2, vol: 0.18 });
      [1568, 2093, 2637].forEach((f, i) => tone({ f, dur: 0.12, type: 'triangle', vol: 0.09, at: i * 0.03 }));
    },
    breakGlass() {
      noise({ filter: 'highpass', f: 2500, f2: 6000, dur: 0.3, vol: 0.3 });
      [2200, 2900, 3500].forEach((f, i) => tone({ f, dur: 0.1, type: 'triangle', vol: 0.07, at: i * 0.04 }));
    },
    banana() {
      combo = comboT > 0 ? Math.min(combo + 1, 14) : 0;
      comboT = 0.6;
      const f = 880 * Math.pow(2, combo / 24);
      tone({ f, dur: 0.07, type: 'triangle', vol: 0.13 });
      tone({ f: f * 1.5, dur: 0.07, type: 'triangle', vol: 0.09, at: 0.045 });
    },
    bunch() { [988, 1319, 1568, 1976].forEach((f, i) => tone({ f, dur: 0.08, type: 'triangle', vol: 0.12, at: i * 0.04 })); },
    gem() {
      ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => tone({ f: N(n), dur: 0.16, type: 'square', vol: 0.09, at: i * 0.09 }));
      ['C5', 'E5', 'G5'].forEach((n) => tone({ f: N(n), dur: 0.9, type: 'triangle', vol: 0.08, at: 0.36 }));
      noise({ filter: 'highpass', f: 5000, dur: 0.6, vol: 0.06, at: 0.3 });
    },
    heart() { [660, 880, 1175].forEach((f, i) => tone({ f, dur: 0.1, type: 'sine', vol: 0.18, at: i * 0.06 })); },
    hurt() { tone({ f: 420, f2: 150, dur: 0.28, type: 'sawtooth', vol: 0.13 }); noise({ f: 600, dur: 0.12, vol: 0.18 }); },
    die() { ['E5', 'C5', 'A4', 'F4'].forEach((n, i) => tone({ f: N(n), dur: 0.2, type: 'square', vol: 0.09, at: i * 0.16 })); },
    boom() {
      noise({ f: 1400, f2: 70, dur: 0.85, vol: 0.65 });
      tone({ f: 85, f2: 30, dur: 0.55, type: 'sine', vol: 0.55 });
    },
    fuse() { noise({ filter: 'highpass', f: 4500, dur: 0.35, vol: 0.06 }); },
    clap() {
      noise({ filter: 'bandpass', f: 2100, dur: 0.05, vol: 0.45, q: 1.4 });
      noise({ filter: 'bandpass', f: 2300, dur: 0.05, vol: 0.45, q: 1.4, at: 0.12 });
      tone({ f: 1300, f2: 520, dur: 0.6, type: 'sine', vol: 0.06, at: 0.14 });
    },
    grab() { tone({ f: 200, f2: 420, dur: 0.09, type: 'square', vol: 0.09 }); noise({ f: 800, dur: 0.07, vol: 0.18 }); },
    throw() { noise({ filter: 'bandpass', f: 700, f2: 2200, dur: 0.14, vol: 0.25 }); },
    stomp() { tone({ f: 320, f2: 140, dur: 0.1, type: 'square', vol: 0.12 }); noise({ f: 900, dur: 0.06, vol: 0.2 }); },
    pop() { tone({ f: 620, f2: 1250, dur: 0.1, type: 'sine', vol: 0.2 }); tone({ f: 940, dur: 0.08, type: 'triangle', vol: 0.1, at: 0.06 }); },
    pound() { noise({ f: 800, f2: 90, dur: 0.3, vol: 0.5 }); tone({ f: 120, f2: 45, dur: 0.25, type: 'sine', vol: 0.45 }); },
    checkpoint() { ['G5', 'C6', 'E6'].forEach((n, i) => tone({ f: N(n), dur: 0.14, type: 'square', vol: 0.08, at: i * 0.08 })); },
    door() {
      noise({ f: 300, f2: 90, dur: 1.0, vol: 0.3 });
      ['C5', 'G5', 'C6'].forEach((n, i) => tone({ f: N(n), dur: 0.4, type: 'triangle', vol: 0.1, at: 0.3 + i * 0.12 }));
    },
    locked() { tone({ f: 220, dur: 0.12, type: 'square', vol: 0.08 }); tone({ f: 196, dur: 0.16, type: 'square', vol: 0.08, at: 0.12 }); },
    super() {
      ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => tone({ f: N(n), dur: 0.12, type: 'square', vol: 0.08, at: i * 0.05 }));
      noise({ filter: 'highpass', f: 3000, dur: 0.7, vol: 0.08, at: 0.1 });
    },
    superEnd() { ['G5', 'E5', 'C5'].forEach((n, i) => tone({ f: N(n), dur: 0.12, type: 'triangle', vol: 0.1, at: i * 0.08 })); },
    bossHit() { tone({ f: 220, f2: 70, dur: 0.22, type: 'sawtooth', vol: 0.16 }); noise({ f: 1500, f2: 200, dur: 0.2, vol: 0.35 }); },
    bossRoar() {
      tone({ f: 140, f2: 90, dur: 0.7, type: 'sawtooth', vol: 0.14 });
      tone({ f: 147, f2: 95, dur: 0.7, type: 'sawtooth', vol: 0.1 });
    },
    drill() { tone({ f: 90, f2: 180, dur: 0.5, type: 'sawtooth', vol: 0.08 }); noise({ filter: 'bandpass', f: 1200, dur: 0.5, vol: 0.12 }); },
    crash() { noise({ f: 900, f2: 60, dur: 0.6, vol: 0.6 }); tone({ f: 70, f2: 35, dur: 0.4, type: 'sine', vol: 0.5 }); },
    rumble() { noise({ f: 220, f2: 120, dur: 0.6, vol: 0.25 }); },
    click() { tone({ f: 880, dur: 0.05, type: 'triangle', vol: 0.12 }); },
    boing() { tone({ f: 220, f2: 880, dur: 0.22, type: 'sine', vol: 0.25 }); tone({ f: 330, f2: 1100, dur: 0.18, type: 'triangle', vol: 0.1, at: 0.02 }); },
    ladder() { tone({ f: 520, dur: 0.03, type: 'triangle', vol: 0.05 }); },
    doubleJump() { tone({ f: 500, f2: 1000, dur: 0.12, type: 'square', vol: 0.09 }); noise({ filter: 'highpass', f: 3000, dur: 0.12, vol: 0.06 }); },
    quizOpen() { ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => tone({ f: N(n), dur: 0.12, type: 'triangle', vol: 0.12, at: i * 0.06 })); },
    correct() { ['C5', 'E5', 'G5'].forEach((n, i) => tone({ f: N(n), dur: 0.18, type: 'square', vol: 0.1, at: i * 0.11 })); tone({ f: N('C6'), dur: 0.35, type: 'triangle', vol: 0.12, at: 0.33 }); },
    wrong() { tone({ f: 330, f2: 260, dur: 0.18, type: 'triangle', vol: 0.12 }); tone({ f: 262, f2: 220, dur: 0.22, type: 'triangle', vol: 0.1, at: 0.14 }); },
    found() { tone({ f: N('E6'), dur: 0.1, type: 'triangle', vol: 0.14 }); tone({ f: N('A6'), dur: 0.16, type: 'triangle', vol: 0.12, at: 0.07 }); },
    flip() { noise({ filter: 'bandpass', f: 2600, dur: 0.06, vol: 0.18, q: 1.5 }); },
    step() { tone({ f: 660, dur: 0.04, type: 'triangle', vol: 0.06 }); },
    sticker() {
      ['G5', 'C6', 'E6', 'G6'].forEach((n, i) => tone({ f: N(n), dur: 0.16, type: 'square', vol: 0.08, at: i * 0.08 }));
      noise({ filter: 'highpass', f: 6000, dur: 0.5, vol: 0.05, at: 0.25 });
    },
    transform() {
      tone({ f: 120, f2: 900, dur: 0.9, type: 'sawtooth', vol: 0.06 });
      noise({ filter: 'bandpass', f: 400, f2: 4000, dur: 0.9, vol: 0.12 });
      [0, 0.22, 0.44].forEach((d) => tone({ f: 90, f2: 50, dur: 0.15, type: 'sine', vol: 0.45, at: d }));
    },
    drum() { [0, 0.12, 0.24, 0.36].forEach((d, i) => { tone({ f: i % 2 ? 110 : 85, f2: 45, dur: 0.12, type: 'sine', vol: 0.5, at: d }); noise({ f: 500, dur: 0.06, vol: 0.2, at: d }); }); },
    great() {
      ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => tone({ f: N(n), dur: 0.22, type: 'square', vol: 0.08, at: i * 0.1 }));
      ['C4', 'G4', 'C5', 'E5'].forEach((n) => tone({ f: N(n), dur: 1.4, type: 'triangle', vol: 0.07, at: 0.7 }));
    },
    combo() { tone({ f: 1320, dur: 0.05, type: 'square', vol: 0.05 }); },
    win() { ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'].forEach((n, i) => tone({ f: N(n), dur: 0.2, type: 'square', vol: 0.09, at: i * 0.12 })); },
    // ---------- 미션 소리 (아이가 놀라지 않게 작고 귀엽게) ----------
    siren() {
      [0, 0.42].forEach((d) => { tone({ f: 620, f2: 880, dur: 0.2, type: 'triangle', vol: 0.11, at: d }); tone({ f: 880, f2: 620, dur: 0.2, type: 'triangle', vol: 0.11, at: d + 0.2 }); });
    },
    wind() { noise({ filter: 'bandpass', f: 380, f2: 1100, dur: 1.1, vol: 0.16, q: 0.7 }); noise({ filter: 'bandpass', f: 900, f2: 420, dur: 0.9, vol: 0.08, q: 1.2, at: 0.35 }); },
    thunder() {
      noise({ f: 900, f2: 70, dur: 1.3, vol: 0.4 });
      noise({ f: 300, f2: 60, dur: 1.0, vol: 0.25, at: 0.18 });
      tone({ f: 70, f2: 34, dur: 0.9, type: 'sine', vol: 0.3, at: 0.04 });
    },
    quake() {
      noise({ f: 180, f2: 70, dur: 1.5, vol: 0.42 });
      tone({ f: 48, f2: 36, dur: 1.4, type: 'sine', vol: 0.4 });
      [0.25, 0.6, 0.95].forEach((d) => noise({ f: 500, f2: 150, dur: 0.18, vol: 0.18, at: d }));
    },
    iceCrack() { noise({ filter: 'highpass', f: 2600, dur: 0.1, vol: 0.2 }); tone({ f: 1900, f2: 1200, dur: 0.09, type: 'triangle', vol: 0.06, at: 0.02 }); },
    sizzle() { noise({ filter: 'highpass', f: 3800, f2: 1800, dur: 0.45, vol: 0.12 }); },
    growl() {
      tone({ f: 96, f2: 74, dur: 0.7, type: 'sawtooth', vol: 0.12 });
      tone({ f: 101, f2: 77, dur: 0.7, type: 'sawtooth', vol: 0.09, at: 0.02 });
      noise({ filter: 'bandpass', f: 320, f2: 220, dur: 0.6, vol: 0.14, q: 1.5 });
    },
    ghost() {
      tone({ f: 520, f2: 360, dur: 0.95, type: 'sine', vol: 0.07, attack: 0.25 });
      tone({ f: 527, f2: 366, dur: 0.95, type: 'sine', vol: 0.06, attack: 0.25 });
    },
    shiver() { [0, 0.07, 0.14, 0.21].forEach((d, i) => tone({ f: i % 2 ? 1480 : 1560, dur: 0.06, type: 'triangle', vol: 0.045, at: d })); },
    thwip() { noise({ filter: 'bandpass', f: 1700, f2: 3600, dur: 0.12, vol: 0.22, q: 2 }); tone({ f: 900, f2: 1700, dur: 0.1, type: 'sine', vol: 0.06 }); },
    mission() {
      ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => tone({ f: N(n), dur: 0.14, type: 'square', vol: 0.09, at: i * 0.08 }));
      ['E6', 'G6', 'C7'].forEach((n) => tone({ f: N(n), dur: 0.7, type: 'triangle', vol: 0.06, at: 0.34 }));
      noise({ filter: 'highpass', f: 5000, dur: 0.5, vol: 0.05, at: 0.3 });
    },
  };

  function sfx(name) {
    if (!ctx || !sfxOn) return;
    const fn = SFX[name];
    if (fn) { try { fn(); } catch (e) { /* 소리 실패는 무시 */ } }
  }

  // ---------- 배경음악: 옛날부터 불러 온 동요 가락을 칩튠으로 연주해요 ----------
  // 가락 적는 법: 음이름/길이 (길이는 스텝 수, 없으면 1), '.' 쉼표, '|' 마디 줄(읽을 때 무시해요).
  // div: 한 박을 몇 스텝으로 나눌지 (2 = 8분음표, 4 = 16분음표), beats: 한 마디의 박 수.
  // chords: 마디마다 화음 ('|'로 마디를 나누고 ','로 마디 안을 똑같이 나눠요). style: 반주 모양.
  // 가락은 모두 지은이가 알려지지 않은 옛 동요이거나 아주 오래된 곡이고, 편곡과 반주는 이 게임에서 새로 만들었어요.
  const oct = (s, d) => s.replace(/([A-G][#b]?)(-?\d)/g, (m, n, o) => n + (parseInt(o, 10) + d));
  const rep = (s, n) => new Array(n).fill(s).join(' ');
  const J = (...a) => a.join(' ');

  // 아기상어 (옛 캠프 노래 가락): 아기 → 엄마(반짝 소리 겹침) → 아빠(낮은 소리)
  const bs5A = 'G5/4 G5/2 G5/2 G5 G5 G5 G5 D5/2 E5/2';
  const bs5C = 'G5/4 G5/2 G5/2 G5 G5 G5 G5 G5/2 G5/2';
  const bs4A = oct(bs5A, -1), bs4C = oct(bs5C, -1);
  const bsMel = J('./12 D5/2 E5/2',
    bs5A, bs5A, bs5C, 'F#5/8 ./4 D5/2 E5/2',
    bs5A, bs5A, bs5C, 'F#5/8 ./4 D4/2 E4/2',
    bs4A, bs4A, bs4C, 'F#4/8 ./4 D5/2 E5/2');
  const bsMel2 = J('./16', rep('./16', 4),
    oct(bs5A, 1), oct(bs5A, 1), oct(bs5C, 1), 'F#6/8 ./4 D5/2 E5/2',
    bs5A, bs5A, bs5C, 'F#5/8 ./8');
  const bsChords = J('G |', rep('G | Em | C | D |', 3)).replace(/\|\s*$/, '');

  // 곰 세 마리
  const gbV = J('C5/4 C5/2 C5/2 C5/4 C5/4', 'E5/4 G5/2 G5/2 E5/4 C5/4', 'G5/2 G5/2 E5/4 G5/2 G5/2 E5/4', 'C5/2 C5/2 C5/4 ./8',
    'G5/2 G5/2 E5/2 C5/2 G5/2 G5/2 G5/4', 'G5/2 G5/2 E5/2 C5/2 G5/2 G5/2 G5/4',
    'G5/2 G5/2 E5/2 C5/2 G5/2 G5/2 G5 A5 G5/2', 'C6/2 G5/2 C6/2 G5/2 E5/2 D5/2 C5/4');
  const gbC = 'C | C | C | C,C,G7,G7 | C | C | C,C,F,G7 | C,C,G7,C';

  // 나비야
  const nbV = J('G5 E5 E5/2 F5 D5 D5/2', 'C5 D5 E5 F5 G5 G5 G5/2', 'G5 E5 E5 E5 F5 D5 D5/2', 'C5 E5 G5 G5 E5 E5 E5/2',
    'D5 D5 D5 D5 D5 E5 F5/2', 'E5 E5 E5 E5 E5 F5 G5/2', 'G5 E5 E5/2 F5 D5 D5/2', 'C5 E5 G5 G5 E5 E5 C5/2');
  const nbC = 'C,G7 | C,C | C,G7 | C,C | G7,G7 | C,C | C,G7 | C,C';

  // 런던 다리 (세 번째는 단조로 바꿔서 사막 느낌)
  const ldV = J('G5/3 A5 G5/2 F5/2 E5/2 F5/2 G5/4', 'D5/2 E5/2 F5/4 E5/2 F5/2 G5/4', 'G5/3 A5 G5/2 F5/2 E5/2 F5/2 G5/4', 'D5/4 G5/4 E5/2 C5/6');
  const ldM = J('G5/3 Ab5 G5/2 F5/2 Eb5/2 F5/2 G5/4', 'D5/2 Eb5/2 F5/4 Eb5/2 F5/2 G5/4', 'G5/3 Ab5 G5/2 F5/2 Eb5/2 F5/2 G5/4', 'D5/4 G5/4 Eb5/2 C5/6');
  const ldC = 'C,C | G7,C | C,C | G7,C', ldCm = 'Cm,Cm | G7,Cm | Cm,Cm | G7,Cm';

  // 떴다 떴다 비행기
  const fpV = J('E5/2 D5/2 C5/2 D5/2', 'E5/2 E5/2 E5/4', 'D5/2 D5/2 D5/4', 'E5/2 G5/2 G5/4',
    'E5/2 D5/2 C5/2 D5/2', 'E5/2 E5/2 E5/4', 'D5/2 D5/2 E5/2 D5/2', 'C5/8');
  const fpC = 'C | C | G7 | C | C | C | G7 | C';

  // 징글벨
  const jbV = J('E5/2 E5/2 E5/4', 'E5/2 E5/2 E5/4', 'E5/2 G5/2 C5/3 D5', 'E5/8',
    'F5/2 F5/2 F5/3 F5', 'F5/2 E5/2 E5/2 E5 E5', 'E5/2 D5/2 D5/2 E5/2', 'D5/4 G5/4',
    'E5/2 E5/2 E5/4', 'E5/2 E5/2 E5/4', 'E5/2 G5/2 C5/3 D5', 'E5/8',
    'F5/2 F5/2 F5/3 F5', 'F5/2 E5/2 E5/2 E5 E5', 'G5/2 G5/2 F5/2 D5/2', 'C5/8');
  const jbC = 'C | C | C | C | F | C | D7 | G7 | C | C | C | C | F | C | G7 | C';

  // 생일 축하합니다 (3박자)
  const hbV = J('A4/4 G4/4 C5/4', 'B4/8 G4/3 G4', 'A4/4 G4/4 D5/4', 'C5/8 G4/3 G4',
    'G5/4 E5/4 C5/4', 'B4/4 A4/4 F5/3 F5', 'E5/4 C5/4 D5/4', 'C5/8 G4/3 G4');
  const hbC = 'C | G7 | G7 | C | C7 | F | C,C,G7 | C';

  // 자크 형제 (단조 돌림노래): 두 번째 목소리가 두 마디 늦게 따라 불러요
  const fj = ['D5/2 E5/2 F5/2 D5/2', 'D5/2 E5/2 F5/2 D5/2', 'F5/2 G5/2 A5/4', 'F5/2 G5/2 A5/4',
    'A5 Bb5 A5 G5 F5/2 D5/2', 'A5 Bb5 A5 G5 F5/2 D5/2', 'D5/2 A4/2 D5/4', 'D5/2 A4/2 D5/4'];

  // 산속 왕의 궁전
  const mkV = J('A4 B4 C5 D5 E5 C5 E5/2', 'D#5 B4 D#5/2 D5 Bb4 D5/2', 'A4 B4 C5 D5 E5 C5 E5 A5', 'G5 E5 C5 E5 G5/4',
    'E5 F#5 G5 A5 B5 G5 B5/2', 'A#5 F#5 A#5/2 A5 F5 A5/2', 'E5 F#5 G5 A5 B5 G5 B5 E6', 'D6 B5 G5 B5 D6/4');

  // 반짝반짝 작은 별
  const twA = J('C5/2 C5/2 G5/2 G5/2', 'A5/2 A5/2 G5/4', 'F5/2 F5/2 E5/2 E5/2', 'D5/2 D5/2 C5/4');
  const twB = J('G5/2 G5/2 F5/2 F5/2', 'E5/2 E5/2 D5/4');

  // 노를 저어라 (Row, Row, Row Your Boat, 6/8 돌림노래): 두 번째에는 낮은 목소리가 두 마디 늦게 따라 불러요
  const rrB = ['C5/3 C5/3', 'C5/2 D5 E5/3', 'E5/2 D5 E5/2 F5', 'G5/6', 'C6 C6 C6 G5 G5 G5', 'E5 E5 E5 C5 C5 C5', 'G5/2 F5 E5/2 D5', 'C5/6'];
  const rrV = J(...rrB);

  // 그린슬리브스 (아주 오래된 영국 민요, 3/4): 오싹한 숲에 어울리는 단조 가락
  const gsA = J('C5/4 D5/2', 'E5/3 F5 E5/2', 'D5/4 B4/2', 'G4/3 A4 B4/2', 'C5/4 A4/2', 'A4/3 G#4 A4/2', 'B4/4 G#4/2');
  const gsB = J('G5/6', 'G5/3 F#5 E5/2', 'D5/4 B4/2', 'G4/3 A4 B4/2', 'C5/4 A4/2', 'A4/3 G#4 A4/2', 'B4/4 G#4/2', 'E4/6',
    'G5/6', 'G5/3 F#5 E5/2', 'D5/4 B4/2', 'G4/3 A4 B4/2', 'C5/3 B4 A4/2', 'G#4/3 F#4 G#4/2', 'A4/6', 'A4/4 A4/2');
  const gsV = J('./4 A4/2', gsA, 'E4/4 A4/2', 'C5/4 D5/2', 'E5/3 F5 E5/2', 'D5/4 B4/2', 'G4/3 A4 B4/2', 'C5/3 B4 A4/2', 'G#4/3 F#4 G#4/2', 'A4/6', 'A4/6', gsB);
  const gsC = J('Am | Am | C | G | Em | Am | Am | E | E,E,Am | Am | C | G | Em | Am | E | Am | Am |',
    'C | C | G | Em | Am | Am | E | E | C | C | G | Em | Am | E | Am | Am');

  // 엘리제를 위하여 (베토벤, 3/8): 동굴 속 오르골처럼 느리고 높게
  const feA = J('E5 D#5 E5 B4 D5 C5', 'A4/2 . C4 E4 A4', 'B4/2 . E4 G#4 B4', 'C5/2 . E4 E5 D#5', 'E5 D#5 E5 B4 D5 C5', 'A4/2 . C4 E4 A4', 'B4/2 . E4 C5 B4');
  const feE1 = 'A4/2 ./2 E5 D#5', feE2 = 'A4/2 . B4 C5 D5';
  const feB = J('E5/3 G4 F5 E5', 'D5/3 F4 E5 D5', 'C5/3 E4 D5 C5', 'B4/2 ./2 E5 D#5');
  const feV = J('./4 E5 D#5', feA, feE1, feA, feE2, feB, feA, feE1);
  const feAC = 'E | Am | E | Am | E | Am | E';
  const feC = J('Am |', feAC, '| Am |', feAC, '| Am | C | G | Am | E |', feAC, '| Am');

  // 거미가 줄을 타고 올라갑니다 (Itsy Bitsy Spider, 6/8)
  const isV = J('./5 G4', 'C5/2 C5 C5/2 D5', 'E5/2 E5 E5 D5 C5', 'D5/2 E5 C5/3', 'E5/3 E5/2 F5', 'G5/6', 'G5/2 F5 E5/2 F5', 'G5/2 E5/4',
    'C5/3 C5/2 D5', 'E5/6', 'E5/2 D5 C5/2 D5', 'E5/2 C5/2 G4 G4', 'C5/2 C5 C5/2 D5', 'E5/2 E5 E5 D5 C5', 'D5/2 E5 C5/3', './5 G4');
  const isC = 'C | C | C | G7,C | C | C | G7 | C | C | C | C,G7 | C | C | C | G7,C | C';

  const SONGS = {
    title: { name: '아기상어', icon: '🦈', bpm: 116, div: 4, lead: 'pulse25', lead2: 'triangle', style: 'pop', loop: 1,
      melody: bsMel, melody2: bsMel2, chords: bsChords, drum: 'k.h.s.h.k.hks.h.' },
    jungle: { name: '곰 세 마리', icon: '🐻', bpm: 112, div: 4, lead: 'pulse25', lead2: 'triangle', style: 'oompah', loop: 1,
      melody: J('./16', gbV, gbV), melody2: J('./16', rep('./16', 8), oct(gbV, 1)), chords: J('C |', gbC, '|', gbC),
      drum: 'k...h.h.s...h.h.' },
    mushroom: { name: '나비야', icon: '🦋', bpm: 120, div: 2, lead: 'pulse25', lead2: 'triangle', style: 'oompah', loop: 1,
      melody: J('./8', nbV, nbV), melody2: J('./8', rep('./8', 8), oct(nbV, 1)), chords: J('C,G7 |', nbC, '|', nbC),
      drum: 'k.s.k.sh' },
    sand: { name: '런던 다리', icon: '🌉', bpm: 116, div: 4, lead: 'pulse25', lead2: 'triangle', style: 'march', loop: 1,
      melody: J('./16', ldV, ldV, ldM, ldV), melody2: J('./16', rep('./16', 4), oct(ldV, 1), rep('./16', 4), oct(ldV, 1)),
      chords: J('C |', ldC, '|', ldC, '|', ldCm, '|', ldC), drum: 'k...s..hk.k.s...' },
    dino: { name: '떴다 떴다 비행기', icon: '✈️', bpm: 108, div: 2, lead: 'pulse25', lead2: 'triangle', style: 'march', loop: 1,
      melody: J('./8', fpV, oct(fpV, -1)), melody2: J('./8', rep('./8', 8), fpV), chords: J('C |', fpC, '|', fpC), drum: 'k.hks.h.' },
    ice: { name: '징글벨', icon: '🔔', bpm: 132, div: 2, lead: 'pulse25', lead2: 'triangle', style: 'pop', loop: 1,
      melody: J('./8', jbV, jbV), melody2: J('./8', rep('./8', 16), oct(jbV, 1)), chords: J('C |', jbC, '|', jbC), drum: 'khshkhsh' },
    candy: { name: '생일 축하합니다', icon: '🎂', bpm: 132, div: 4, beats: 3, lead: 'pulse25', lead2: 'triangle', style: 'oompah', loop: 1,
      melody: J('./8 G4/3 G4', hbV, hbV), melody2: J('./12', rep('./12', 8), oct(hbV, 1)), chords: J('C |', hbC, '|', hbC),
      drum: 'k...s.h.s.h.' },
    lava: { name: '자크 형제', icon: '🔥', bpm: 140, div: 2, lead: 'square', lead2: 'triangle', style: 'drive', loop: 2,
      melody: J(fj[0], fj[1], fj[2], fj[3], fj[4], fj[5], fj[6], fj[7], fj[0], fj[1]),
      melody2: J('./8 ./8', oct(J(...fj), -1)), chords: rep('Dm |', 9) + ' Dm', drum: 'khskkhsh' },
    boss: { name: '산속 왕의 궁전', icon: '👑', bpm: 120, div: 2, lead: 'square', lead2: 'triangle', style: 'pizz', stacc: 0.55,
      melody: mkV, melody2: oct(mkV, -1), chords: 'Am | B,Bb | Am | C | Em | F#,F | Em | G', drum: 'k.h.s.h.' },
    mini: { name: '반짝반짝 작은 별', icon: '⭐', bpm: 96, div: 2, lead: 'triangle', style: 'arp',
      melody: J(twA, twB, twB, twA), chords: 'C | F,C | F,C | G7,C | C,F | C,G7 | C,F | C,G7 | C | F,C | F,C | G7,C', drum: '....h...' },
    win: { name: '축하 노래', icon: '🎉', bpm: 104, div: 2, lead: 'pulse25', style: 'pop',
      melody: 'C5 E5 G5 C6/3 G5 . A5 F5 A5 C6/3 A5 . G5 E5 C5 E5 G5/2 E5 . D5 E5 F5 D5 C5/3 .', chords: 'C | F | C | G7,C', drum: 'k.h.s.h.' },
  };
  SONGS.super = Object.assign({}, SONGS.title, { name: '슈퍼 아기상어', bpm: 168, transpose: 2, lead: 'square', drum: 'k.hhs.hhk.hks.hh' });
  // 새 노래들
  SONGS.sea = { name: '노를 저어라', icon: '🚣', bpm: 76, div: 3, beats: 2, lead: 'pulse25', lead2: 'triangle', style: 'oompah',
    melody: J(rrV, rrV), melody2: J(rep('./6', 10), oct(J(...rrB.slice(0, 6)), -1)),
    chords: 'C | C | C | C | C | C | G7 | C | C | C | C | C | C | C | C | C', drum: 'k.hs.h' };
  SONGS.forest = { name: '그린슬리브스', icon: '🌲', bpm: 92, div: 2, beats: 3, lead: 'triangle', style: 'arp', loop: 1,
    melody: gsV, chords: gsC, drum: '' };
  SONGS.echo = { name: '엘리제를 위하여 (오르골)', icon: '🎶', bpm: 112, div: 2, beats: 3, lead: 'triangle', lead2: 'sine', style: 'box', loop: 1,
    transpose: 12, stacc: 0.8, melody: feV, melody2: oct(feV, 1), chords: feC, drum: '' };
  SONGS.spider = { name: '거미가 줄을 타고', icon: '🕷️', bpm: 84, div: 3, beats: 2, lead: 'pulse25', lead2: 'triangle', style: 'pizz', stacc: 0.62, loop: 1,
    melody: isV, chords: isC, drum: 'k.hs.h' };
  // 단계 음악: 이미 있는 동요를 같이 써요
  SONGS.desert = SONGS.sand;                 // 런던 다리 (단조 부분이 사막 느낌)
  SONGS.land = SONGS.mushroom;               // 나비야 (꽃이 핀 바나나 마을)
  SONGS.volcano = SONGS.lava;                // 자크 형제 (부글부글 돌림노래)
  SONGS.trex = Object.assign({}, SONGS.boss, { name: '산속 왕의 궁전 (티라노)', bpm: 126 });
  SONGS.dark = Object.assign({}, SONGS.jungle, { name: '살금살금 곰 세 마리', bpm: 84, lead: 'triangle', style: 'pizz', stacc: 0.45, melody2: null, drum: 'k.......' });
  const JUKEBOX = ['title', 'jungle', 'mushroom', 'sand', 'sea', 'dino', 'ice', 'candy', 'forest', 'echo', 'spider', 'mini', 'lava', 'boss'];

  const CH_Q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6], aug: [0, 4, 8], maj7: [0, 4, 7, 11], sus4: [0, 5, 7] };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function parseMel(str, tr) {
    const out = [];
    if (!str) return out;
    for (const tok of str.trim().split(/\s+/)) {
      if (!tok || tok === '|') continue;
      const sl = tok.indexOf('/');
      const n = sl < 0 ? tok : tok.slice(0, sl), len = sl < 0 ? 1 : parseInt(tok.slice(sl + 1), 10);
      if (n === '.') { for (let i = 0; i < len; i++) out.push(0); continue; }
      out.push({ f: N(n) * Math.pow(2, (tr || 0) / 12), len });
      for (let i = 1; i < len; i++) out.push(0);
    }
    return out;
  }
  function parseChord(c, tr) {
    const m = /^([A-G])(#|b)?(.*)$/.exec(c);
    if (!m) return null;
    const pc = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (tr || 0) + 24) % 12;
    return { pc, iv: CH_Q[m[3]] || CH_Q[''] };
  }
  function parseChords(str, barSteps, tr) {
    const out = [];
    for (const bar of str.split('|')) {
      const cs = bar.split(',').map((x) => x.trim()).filter(Boolean);
      if (!cs.length) continue;
      const seg = barSteps / cs.length;
      for (let i = 0; i < barSteps; i++) out.push(i % seg === 0 ? parseChord(cs[Math.floor(i / seg)], tr) : null);
    }
    return out;
  }
  const parsed = {};
  function getSong(name) {
    if (parsed[name]) return parsed[name];
    const s = SONGS[name];
    if (!s) return null;
    const div = s.div || 2, beats = s.beats || 4, barSteps = div * beats;
    const mel = parseMel(s.melody, s.transpose);
    const p = {
      name, div, beats, barSteps, bpm: s.bpm, lead: s.lead || 'square', lead2: s.lead2 || 'triangle', style: s.style || 'pop',
      stacc: s.stacc || 0.92, mel, mel2: s.melody2 ? parseMel(s.melody2, s.transpose) : null,
      chords: parseChords(s.chords, barSteps, s.transpose), drum: (s.drum || '').split(''), len: mel.length,
      loop: (s.loop || 0) * barSteps,
    };
    // 화음은 마디가 바뀔 때만 적혀 있으니, 반주가 쓸 수 있게 이어서 채워 둬요
    let last = null;
    p.chordAt = p.chords.map((c) => (last = c || last));
    parsed[name] = p;
    return p;
  }
  // 테스트에서 길이를 확인할 수 있게
  function checkSongs() {
    const bad = [];
    for (const k in SONGS) {
      const s = getSong(k);
      if (s.len % s.barSteps) bad.push(`${k}: 가락 ${s.len}스텝이 마디(${s.barSteps})로 안 나눠져요`);
      if (s.chords.length !== s.len) bad.push(`${k}: 화음 ${s.chords.length} / 가락 ${s.len}`);
      if (s.mel2 && s.mel2.length !== s.len) bad.push(`${k}: 둘째 가락 ${s.mel2.length} / 가락 ${s.len}`);
      if (s.mel.some((m) => m && !(m.f > 20))) bad.push(`${k}: 읽을 수 없는 음이 있어요`);
    }
    return bad;
  }

  let song = null, songName = '', step = 0, nextT = 0, tempo = 1, curChord = null;
  const waves = {};

  function playMusic(name, again) {
    if (songName === name && !again) return;
    songName = name;
    song = getSong(name);
    step = 0; tempo = 1; curChord = null;
    if (ctx) nextT = ctx.currentTime + 0.08;
  }
  function stopMusic() { songName = ''; song = null; }
  function setTempo(k) { tempo = Math.max(0.5, Math.min(2, k || 1)); }

  const midiF = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function chordNote(c, k, o) { const n = c.iv.length; return midiF(12 * (o + 1 + Math.floor(k / n)) + c.pc + c.iv[k % n]); }

  function accomp(s, i, t, dur) {
    const c = s.chordAt[i];
    if (!c) return;
    const inBar = i % s.barSteps, div = s.div, beat = Math.floor(inBar / div), sub = inBar % div;
    const e8 = Math.max(1, div / 2); // 8분음표 하나의 스텝 수
    const beatLen = div * dur;
    const bass = (k, o, len, v) => voice(chordNote(c, k, o), t, len, 'triangle', v || 0.26);
    const stab = (len, v) => { for (let k = 0; k < 3; k++) voice(chordNote(c, k, 4), t, len, 'pulse25', v || 0.04); };
    switch (s.style) {
      case 'pop':
        if (sub % e8 === 0) bass(0, (inBar / e8) % 2 ? 3 : 2, e8 * dur * 0.8);
        if (sub === 0 && beat % 2 === 1) stab(e8 * dur * 0.7);
        break;
      case 'oompah':
        if (sub !== 0) break;
        if (s.beats === 3) { if (beat === 0) bass(0, 2, beatLen * 0.9); else stab(beatLen * 0.45); }
        else if (beat % 2 === 0) bass(beat === 0 ? 0 : 2, 2, beatLen * 0.85); else stab(beatLen * 0.45);
        break;
      case 'march':
        if (sub === 0) bass(beat % 2 ? 2 : 0, 2, beatLen * 0.6);
        else if (sub === e8 && div > 1) stab(e8 * dur * 0.6, 0.035);
        break;
      case 'arp': {
        if (sub % e8 === 0) voice(chordNote(c, [0, 1, 2, 3, 2, 1][(inBar / e8) % 6], 4), t, e8 * dur * 1.6, 'triangle', 0.07);
        if (inBar === 0 || inBar === s.barSteps / 2) bass(0, 2, s.barSteps * dur * 0.45, 0.2);
        break;
      }
      case 'drive':
        if (sub % e8 === 0) voice(chordNote(c, 0, (inBar / e8) % 2 ? 3 : 2), t, e8 * dur * 0.55, 'square', 0.08);
        if (inBar === 0) { voice(chordNote(c, 0, 3), t, s.barSteps * dur * 0.8, 'sawtooth', 0.025); voice(chordNote(c, 2, 3), t, s.barSteps * dur * 0.8, 'sawtooth', 0.025); }
        break;
      case 'pizz':
        if (sub === 0) bass(beat % 2 ? 2 : 0, 2, beatLen * 0.35, 0.3);
        break;
      case 'box': // 오르골: 마디 첫 박에 낮은 울림, 나머지 박에 작은 종소리
        if (inBar === 0) voice(chordNote(c, 0, 3), t, s.barSteps * dur * 0.95, 'sine', 0.16);
        else if (sub === 0) voice(chordNote(c, beat, 4), t, beatLen * 0.9, 'triangle', 0.03);
        break;
      default: break;
    }
  }

  function scheduleStep(st, t, dur) {
    const s = song;
    const i = st < s.len ? st : s.loop + ((st - s.loop) % (s.len - s.loop));
    const m = s.mel[i];
    if (m) voice(m.f, t, m.len * dur * s.stacc, s.lead, 0.13, true);
    const m2 = s.mel2 && s.mel2[i];
    if (m2) voice(m2.f, t, m2.len * dur * s.stacc, s.lead2, 0.075, false);
    if (s.chordAt[i]) curChord = s.chordAt[i];
    accomp(s, i, t, dur);
    const d = s.drum.length ? s.drum[i % s.drum.length] : '.';
    if (d === 'k') kick(t);
    else if (d === 's') snare(t);
    else if (d === 'h') hat(t);
  }

  function voice(f, t, len, type, vol, vib) {
    if (!f) return;
    len = Math.max(0.03, len);
    const o = ctx.createOscillator();
    if (waves[type]) o.setPeriodicWave(waves[type]); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    const g = ctx.createGain();
    const rel = Math.min(0.06, len * 0.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol, t + Math.max(0.012, len - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(musicFilter);
    if (vib && len > 0.34) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(13, t + Math.min(0.3, len * 0.5));
      lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + len + 0.02);
    }
    o.start(t); o.stop(t + len + 0.02);
  }
  function kick(t) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.17);
  }
  function snare(t) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(f); f.connect(g); g.connect(musicBus); src.start(t, Math.random() * 0.5); src.stop(t + 0.14);
  }
  function hat(t) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(f); f.connect(g); g.connect(musicBus); src.start(t, Math.random() * 0.5); src.stop(t + 0.05);
  }

  function tickMusic() {
    if (comboT > 0) comboT -= 0.025;
    if (!ctx || !song) return;
    if (ctx.state !== 'running') return;
    const dur = 60 / (song.bpm * tempo) / song.div;
    if (nextT < ctx.currentTime - 0.3) { nextT = ctx.currentTime + 0.05; }
    while (nextT < ctx.currentTime + 0.12) {
      scheduleStep(step, nextT, dur);
      nextT += dur;
      step++;
    }
  }
  // 노래방에서 박자에 맞춰 춤추려고: 지금 들리는 소리가 노래의 몇 번째 박인지 (빠르기를 바꿔도 이어져요)
  function beat() {
    if (!ctx || !song || ctx.state !== 'running') return -1;
    const dur = 60 / (song.bpm * tempo) / song.div;
    return Math.max(0, (step - (nextT - ctx.currentTime) / dur) / song.div);
  }
  function info() { return song ? { key: songName, name: SONGS[songName].name, icon: SONGS[songName].icon, beats: song.beats, tempo } : null; }
  function songList() { return JUKEBOX.map((k) => ({ key: k, name: SONGS[k].name, icon: SONGS[k].icon })); }
  // 노래방 무대를 누르면: 지금 반주 화음에 맞는 종소리가 나서, 아무 데나 눌러도 노래와 어울려요
  const PENTA = { pc: 0, iv: [0, 2, 4, 7, 9] };
  function tapNote(k) {
    if (!ctx || !sfxOn) return;
    const c = (song && curChord) || PENTA;
    const f = chordNote(c, Math.max(0, Math.min(7, k | 0)), 4);
    tone({ f, dur: 0.9, type: 'sine', vol: 0.2 });
    tone({ f: f * 2, dur: 0.35, type: 'triangle', vol: 0.05 });
    tone({ f: f * 3, dur: 0.18, type: 'sine', vol: 0.025 });
  }

  function setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.value = on ? 0.5 : 0; }
  function setMusic(on) { musicOn = on; if (musicBus) musicBus.gain.value = on ? 0.2 : 0; }
  function suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); }

  return {
    init, sfx, playMusic, stopMusic, setTempo, setSfx, setMusic, suspend, resume, beat, info, songList, tapNote, checkSongs,
    get ready() { return !!ctx; }, get current() { return songName; },
  };
})();

// 한국어 음성으로 안내를 읽어 줘요 (기기에 한국어 목소리가 있을 때만). 영어 문제는 영어 목소리로 읽어요.
const Voice = (() => {
  const ok = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  let voice = null, voiceEn = null, on = true, last = '', lastT = 0;
  function pick() {
    if (!ok) return;
    try {
      const vs = window.speechSynthesis.getVoices();
      voice = vs.find((v) => /^ko/i.test(v.lang) && /female|여|yuna|heami|sun/i.test(v.name)) ||
              vs.find((v) => /^ko/i.test(v.lang)) || null;
      voiceEn = vs.find((v) => /^en[-_]US/i.test(v.lang) && /samantha|female|zira|aria|jenny|google us/i.test(v.name)) ||
                vs.find((v) => /^en[-_](US|GB|AU)/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
    } catch (e) { voice = null; voiceEn = null; }
  }
  if (ok) {
    pick();
    try { window.speechSynthesis.addEventListener('voiceschanged', pick); } catch (e) { /* 일부 브라우저 */ }
  }
  function say(text) {
    if (!ok || !on || !voice || !text) return;
    const now = performance.now();
    if (text === last && now - lastT < 4000) return;
    last = text; lastT = now;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice.lang || 'ko-KR'; u.voice = voice; u.rate = 1.02; u.pitch = 1.15; u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 읽기 실패는 무시 */ }
  }
  // 영어 단어·문장: 천천히, 또박또박 (영어 목소리를 못 찾아도 브라우저 기본 영어로 읽어 봐요)
  function sayEn(text, slow) {
    if (!ok || !on || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voiceEn ? voiceEn.lang : 'en-US';
      if (voiceEn) u.voice = voiceEn;
      u.rate = slow ? 0.62 : 0.82; u.pitch = 1.08; u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { /* 읽기 실패는 무시 */ }
  }
  function stop() { if (ok) { try { window.speechSynthesis.cancel(); } catch (e) { /* 무시 */ } } }
  return {
    say, sayEn, stop,
    set enabled(v) { on = v; if (!v) stop(); },
    get available() { return ok && !!voice; },
    get canSpeak() { return ok && on; },
  };
})();
