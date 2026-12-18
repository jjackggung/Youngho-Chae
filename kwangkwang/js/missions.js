// 미션: 단계마다 하나씩! 금메달을 모으고 미션까지 해내면 문이 열려요.
// 1 모래폭풍 피하기 · 2 태풍 피하기 · 3 지진 대비 · 4 고드름 피하기 · 5 화산 불꽃 피하기
// 6 잠자는 곰 몰래 지나가기 · 7 오싹한 숲에서 금메달 6개 찾기 · 8 노래 상자 멈추기 · 9 거미줄 피하기
// game.js 다음에 불러요. 게임 쪽에서는 Mission.xxx() 만 불러요.
'use strict';

const Mission = (() => {
  const INFO = {
    storm: { name: '모래폭풍', goal: 3, goalText: '모래폭풍 3번 피하기!', hud: '모래폭풍 피하기' },
    typhoon: { name: '태풍', goal: 3, goalText: '태풍 3번 피하기!', hud: '태풍 피하기' },
    quake: { name: '지진 대비', goal: 3, goalText: '비상 가방 챙기고 지진에 대비하기!', hud: '지진 대비' },
    icicle: { name: '고드름', goal: 10, goalText: '떨어지는 고드름 10번 피하기!', hud: '고드름 피하기' },
    eruption: { name: '화산 불꽃', goal: 15, goalText: '화산 불꽃 15번 피하기!', hud: '불꽃 피하기' },
    bear: { name: '잠자는 곰', goal: 3, goalText: '잠자는 곰 3마리 몰래 지나가기!', hud: '곰 몰래 지나가기' },
    medals: { name: '오싹한 숲', goal: 6, goalText: '금메달 6개 찾아서 숲 빠져나가기!', hud: '금메달 6개 찾기' },
    song: { name: '노래 상자', goal: 5, goalText: '오싹한 노래 상자 5개 멈추기!', hud: '노래 상자 멈추기' },
    web: { name: '거미줄', goal: 10, goalText: '거미줄 10번 피하기!', hud: '거미줄 피하기' },
  };
  const KIT_ORDER = ['water', 'light', 'aid'];
  const KIT_NAME = { water: '물병', light: '손전등', aid: '구급상자' };

  let kind = null, info = null;
  let M = fresh();
  function fresh() {
    return {
      t: 0, prog: 0, achieved: false, saved: false, active: false, startX: 0, pulse: 0,
      phase: 'calm', phaseT: 0, windDir: -1, hurtThis: false, expo: 0, sand: 0, rain: 0, flash: 0, sfxT: 0,
      tornado: null, told: {},
      kits: 0, tables: [], evac: null, step: 0, tableT: 0, dropT: 0, quakeK: 0,
      icicles: [], bears: [], torches: [], ghosts: [], boxes: [], lamps: [], spiders: [],
      drops: [], webs: [], notes: [], chill: 0, shiverT: 0, sneakT: 0, fireK: 0,
    };
  }

  // ---------- 도우미 ----------
  const isAlive = (p) => p.state !== 'dead' && p.state !== 'door';
  const josaEul = (w) => w + (hasBatchim(w) ? '을' : '를');
  function tileHit(x, y) { const d = TDEF[L.get(Math.floor(x / T), Math.floor(y / T))]; return d.solid; }
  // 머리 위로 range칸 안에 지붕(블록이나 발판)이 있나요?
  function roofAbove(x, yTop, range) {
    const tx = Math.floor(x / T);
    let ty = Math.floor((yTop - 2) / T);
    for (let k = 0; k < range && ty >= 1; k++, ty--) { const d = TDEF[L.get(tx, ty)]; if (d.solid || d.oneway) return true; }
    return false;
  }
  function underground(p) { return stage.skyRows !== undefined && p.y >= stage.skyRows * T + 12; }
  function sheltered(p) {
    if (p.superT > 0 || underground(p)) return true;
    return roofAbove(p.cx, p.y, 12) || roofAbove(p.x + 3, p.y, 12) || roofAbove(p.x + p.w - 3, p.y, 12);
  }
  // 하늘이 열린 곳의 맨 위 땅 높이 (태풍이 지나가는 길)
  function surfaceY(x) {
    const tx = Math.floor(x / T);
    for (let ty = 1; ty < L.h; ty++) { const d = TDEF[L.get(tx, ty)]; if (d.solid || d.oneway) return ty * T; }
    return (L.h - 1) * T;
  }
  function clearLine(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 12));
    for (let i = 1; i < n; i++) { const k = i / n; if (tileHit(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return false; }
    return true;
  }
  function circleHitsPlayer(x, y, r, p) {
    const bx = p.x + 3, by = p.y + 4, bw = p.w - 6, bh = p.h - 5;
    const cx = clamp(x, bx, bx + bw), cy = clamp(y, by, by + bh);
    return (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;
  }
  const rectHitsCircle = (r, x, y, rad) => {
    const cx = clamp(x, r.x, r.x + r.w), cy = clamp(y, r.y, r.y + r.h);
    return (x - cx) * (x - cx) + (y - cy) * (y - cy) < rad * rad;
  };
  // 땅바닥 찾기: (x, 시작 높이)에서 아래로
  function floorBelow(x, y0, rows) {
    const tx = Math.floor(x / T);
    const ty0 = Math.floor(y0 / T);
    for (let ty = ty0; ty < Math.min(L.h, ty0 + rows); ty++) { const d = TDEF[L.get(tx, ty)]; if (d.solid || d.oneway || d.hazard === 'lava') return ty * T; }
    return null;
  }
  function ceilingAbove(x, fy, rows) {
    const tx = Math.floor(x / T), ty0 = Math.floor(fy / T) - 1;
    for (let ty = ty0; ty >= Math.max(1, ty0 - rows); ty--) if (L.solid(tx, ty)) return (ty + 1) * T;
    return null;
  }
  function tell(key, fn) { if (M.told[key]) return; M.told[key] = true; fn(); }

  // ---------- 진행 ----------
  function addProg(n, x, y, msg) {
    if (!kind) return;
    if (M.prog >= info.goal) { popText(x, y, msg, '#ffffff', 16); return; }
    M.prog = Math.min(info.goal, M.prog + n);
    M.pulse = 0.5;
    popText(x, y, `${msg} ${M.prog}/${info.goal}`, '#9dffb0', 19);
    Sound.sfx('found');
    if (M.prog >= info.goal) complete();
  }
  function complete() {
    if (!kind || M.achieved) return;
    M.achieved = true;
    if (!Save.data.missions[stage.key]) {
      Save.data.missions[stage.key] = true;
      Save.data.stats.missions = (Save.data.stats.missions || 0) + 1;
      Save.save();
    }
    const p = player;
    Sound.sfx('mission');
    sparkle(p.cx, p.cy, 26, '#b6ffb0'); ring(p.cx, p.cy, 120, '#7bd88f', 0.6);
    M.pulse = 1.2;
    if (kind === 'medals') { popText(p.cx, p.y - 56, '미션 성공!', '#9dffb0', 26); }
    else {
      const n = medalCount(stage.key);
      pushBanner('미션 성공!', `${info.name} 미션을 해냈어요!`, '#9dffb0');
      if (n >= stage.need) {
        if (!M.saved) { pushBanner('문이 열렸어요!', `${callName()}, 이제 문으로 가요!`, '#ffe066'); G.compassT = 9; }
        say(`미션 성공! ${callName()}, 이제 문으로 가자!`);
      } else {
        pushBanner(`이제 금메달 ${stage.need - n}개만 더!`, '짝짝으로 금메달이 있는 곳을 찾아봐요', '#ffe066');
        say(`미션 성공! 이제 금메달을 ${stage.need - n}개 더 찾자!`);
      }
    }
    if (typeof checkStickers === 'function') checkStickers();
  }

  // ---------- 단계 시작 ----------
  function reset(stg) {
    kind = stg && stg.mission ? stg.mission : null;
    info = kind ? INFO[kind] : null;
    M = fresh();
    M.saved = !!(kind && Save.data.missions[stg.key]);
  }
  function spawn(s) {
    if (!kind) return;
    const x = s.tx * T, y = s.ty * T;
    switch (s.ch) {
      case 'i':
        M.kitN = (M.kitN || 0) + 1;
        spawnItem('kit', x + T / 2, y + T / 2, false, { kind: KIT_ORDER[(M.kitN - 1) % 3] });
        break;
      case 't': M.tables.push({ x, y: y + T, hit: 0 }); break;
      case 'E': M.evac = { x: x + T / 2, y: y + T }; break;
      case 'O': M.bears.push({ x: x + T / 2, y: y + T, hx: x + T / 2, state: 'sleep', wake: 0, t: Math.random() * 5, facing: Math.random() < 0.5 ? -1 : 1, side: 0, passed: false, stT: 0, flash: 0, near: false }); break;
      case 'l':
        if (kind === 'song') M.lamps.push({ x: x + T / 2, y: y + T });
        else M.torches.push({ x: x + T / 2, y: y + T });
        break;
      case 'G': M.ghosts.push({ x: x + T / 2, y: y + T / 2, hx: x + T / 2, hy: y + T / 2, state: 'float', t: Math.random() * 6, facing: 1, alpha: 1, respawnT: 0, fleeT: 0 }); break;
      case 'N': M.boxes.push({ x: x + T / 2, y: y + T, on: true, hits: 0, wob: 0, t: Math.random() * 3, noteT: Math.random() }); break;
      case 'S': {
        let ay = s.ty;
        while (ay > 1 && !L.solid(s.tx, ay - 1)) ay--;
        const by = y + T / 2 + 6;
        M.spiders.push({ x: x + T / 2, ay: Math.min(ay * T, by - 18), by, y: by, cd: rand(1.2, 2.6), wind: 0, state: 'hang', retreatT: 0, t: Math.random() * 4, flash: 0 });
        break;
      }
      case 'I': M.icicles.push({ x: x + T / 2, y, state: 'hang', grow: 1, t: Math.random() * 3, shakeT: 0, off: 0, vy: 0, regrow: 0 }); break;
      default: break;
    }
  }
  function start() {
    if (!kind) return;
    const sg = signs.find((s) => /미션/.test(s.text || ''));
    M.startX = sg ? sg.x : 0;
    if (kind === 'medals') { M.prog = medalCount(stage.key); if (M.prog >= info.goal) M.achieved = true; }
    M.phase = 'calm'; M.phaseT = 0;
  }
  function activate() {
    M.active = true;
    if (kind === 'storm' || kind === 'typhoon') { M.phase = 'calm'; M.phaseT = 6; }
    else if (kind === 'eruption') { M.phase = 'calm'; M.phaseT = 5; }
  }

  // ---------- 매 순간 ----------
  function update(dt) {
    if (!kind) return;
    const p = player;
    M.t += dt; M.pulse = Math.max(0, M.pulse - dt); M.flash = Math.max(0, M.flash - dt * 2.4);
    if (!M.active && (p.cx > M.startX || G.stageT > 30)) activate();
    switch (kind) {
      case 'storm': upStorm(dt, p); break;
      case 'typhoon': upTyphoon(dt, p); break;
      case 'quake': upQuake(dt, p); break;
      case 'icicle': upIcicles(dt, p); break;
      case 'eruption': upEruption(dt, p); break;
      case 'bear': upBears(dt, p); break;
      case 'medals': upGhosts(dt, p); break;
      case 'song': upSong(dt, p); break;
      case 'web': upSpiders(dt, p); break;
      default: break;
    }
    upDrops(dt, p);
    upWebs(dt, p);
    upNotes(dt);
  }

  // ===== 1 모래폭풍 =====
  function upStorm(dt, p) {
    const a = isAlive(p);
    let target = 0;
    if (M.active) {
      M.phaseT -= dt;
      if (M.phase === 'calm') {
        if (M.prog < info.goal && M.phaseT <= 0) {
          M.phase = 'warn'; M.phaseT = 4; M.windDir = Math.random() < 0.5 ? -1 : 1; M.hurtThis = false; M.expo = 0;
          pushBanner('모래폭풍이 와요!', '지붕 밑이나 땅속으로 쏙 숨어요!', '#ffcf6e');
          say('모래폭풍이 온다! 지붕 밑이나 땅속으로 숨자!');
          Sound.sfx('siren');
        }
      } else if (M.phase === 'warn') {
        target = 0.35 * (1 - M.phaseT / 4);
        if (M.phaseT <= 0) { M.phase = 'storm'; M.phaseT = 6.5; M.sfxT = 0; }
      } else if (M.phase === 'storm') {
        target = 1;
        M.sfxT -= dt; if (M.sfxT <= 0) { M.sfxT = 1.2; Sound.sfx('wind'); }
        if (a && !sheltered(p)) {
          M.expo += dt;
          if (p.state === 'normal') moveX(p, M.windDir * 70 * dt);
          if (M.expo >= 1.6 && !M.hurtThis) {
            M.hurtThis = true;
            popText(p.cx, p.y - 30, '모래가 따가워!', '#ffcf6e', 19);
            hurtPlayer(M.windDir);
          }
        } else M.expo = Math.max(0, M.expo - dt * 0.8);
        if (Math.random() < dt * 30) addPart({ k: 'dust', x: G.camX + (M.windDir > 0 ? -10 : view.w + 10), y: G.camY + rand(0, view.h), vx: M.windDir * rand(300, 520), vy: rand(-20, 20), life: 1.4, max: 1.4, size: rand(4, 9) });
        if (M.phaseT <= 0) {
          M.phase = 'calm'; M.phaseT = 15;
          if (!M.hurtThis) addProg(1, p.cx, p.y - 34, '폭풍을 피했어요!');
          else popText(p.cx, p.y - 34, '다음 폭풍엔 꼭 숨어요!', '#ffffff', 17);
        }
      }
    }
    M.sand = approach(M.sand, target, dt * (target > M.sand ? 0.9 : 0.6));
  }

  // ===== 2 태풍 =====
  function upTyphoon(dt, p) {
    const a = isAlive(p);
    let target = 0;
    if (M.active) {
      M.phaseT -= dt;
      if (M.phase === 'calm') {
        if (M.prog < info.goal && M.phaseT <= 0) {
          M.phase = 'warn'; M.phaseT = 4;
          pushBanner('태풍이 와요!', '바위 밑이나 땅속으로 숨어요!', '#9fd8ff');
          say('태풍이 온다! 바위 밑이나 땅속으로 숨자!');
          Sound.sfx('siren');
        }
      } else if (M.phase === 'warn') {
        target = 1 - M.phaseT / 4;
        if (M.phaseT <= 0) {
          const roomR = L.w * T - p.cx;
          const dir = roomR > p.cx ? -1 : 1;
          const x = clamp(p.cx - dir * 18 * T, 2 * T, (L.w - 2) * T);
          M.tornado = { x, dir, h: 230, a: 0, passed: false, caught: false, out: false, gy: surfaceY(x) };
          M.phase = 'storm'; M.sfxT = 0;
        }
      } else if (M.phase === 'storm') {
        target = 1;
        const tn = M.tornado;
        tn.x += tn.dir * 190 * dt;
        tn.gy = approach(tn.gy, surfaceY(tn.x), 600 * dt);
        tn.a = tn.out ? Math.max(0, tn.a - dt * 1.5) : Math.min(1, tn.a + dt * 2);
        M.sfxT -= dt; if (M.sfxT <= 0) { M.sfxT = 1.1; Sound.sfx('wind'); }
        if (Math.random() < dt * 0.4) { M.flash = 1; Sound.sfx('thunder'); }
        if (Math.random() < dt * 25) addPart({ k: 'dust', x: tn.x + rand(-40, 40), y: tn.gy - rand(0, 10), vx: tn.dir * rand(60, 160), vy: rand(-90, -20), life: 0.8, max: 0.8, size: rand(5, 10) });
        const dx = tn.x - p.cx;
        if (a && !tn.caught && !tn.out && Math.abs(dx) < 70 && !sheltered(p)) {
          tn.caught = true;
          popText(p.cx, p.y - 30, '휘이잉!', '#ffffff', 24);
          hurtPlayer(tn.dir);
          if (p.state !== 'dead') {
            if (p.hold) dropHeld(p);
            if (p.state !== 'hurt') { p.state = 'hurt'; p.stateT = 0.35; }
            p.vy = -700; p.vx = tn.dir * 300; p.onGround = false;
          }
        }
        if (!tn.passed && dx * tn.dir > 90) {
          tn.passed = true;
          if (!tn.caught) addProg(1, p.cx, p.y - 34, '태풍을 피했어요!');
          else popText(p.cx, p.y - 34, '다음 태풍엔 꼭 숨어요!', '#ffffff', 17);
        }
        if (tn.passed && !tn.out && (Math.abs(dx) > 14 * T || tn.x < 2 * T || tn.x > (L.w - 2) * T)) tn.out = true;
        if (tn.out && tn.a <= 0) { M.tornado = null; M.phase = 'calm'; M.phaseT = 13; }
      }
    }
    M.rain = approach(M.rain, target, dt * 0.7);
  }

  // ===== 3 지진 대비 =====
  function tableUnder(p) {
    if (!p.onGround) return null;
    for (const tb of M.tables) if (p.cx > tb.x + 2 && p.cx < tb.x + 62 && Math.abs(p.y + p.h - tb.y) < 6) return tb;
    return null;
  }
  function quakeRock(p, under) {
    let x;
    if (under && Math.random() < 0.5) x = under.x + rand(10, 54);
    else if (Math.random() < 0.4) x = p.cx + rand(-16, 16);
    else x = p.cx + (Math.random() < 0.5 ? -1 : 1) * rand(1.5, 6) * T;
    x = clamp(x, 2 * T, (L.w - 2) * T);
    if (tileHit(x, p.y + 4)) return;
    const fy = floorBelow(x, p.y + 4, 8);
    if (fy === null) return;
    const cy = ceilingAbove(x, fy, 9);
    const top = G.camY - 30;
    const sy = cy === null ? top : Math.max(cy + 10, top);
    const wait = 0.75, fall = Math.sqrt((2 * Math.max(20, fy - sy)) / 1100);
    addMark(x, fy, wait + fall);
    M.drops.push({ kind: 'rock', x, y: sy, vy: 0, g: 1100, r: 11, wait, rot: rand(0, 6), t: 0 });
  }
  function upQuake(dt, p) {
    const a = isAlive(p);
    for (const tb of M.tables) tb.hit = Math.max(0, tb.hit - dt);
    M.quakeK = approach(M.quakeK, M.step === 1 && M.phase === 'quake' ? 1 : 0, dt * 2);
    if (M.step === 1) {
      M.phaseT -= dt;
      if (M.phase === 'wait') {
        if (M.phaseT <= 0) {
          M.phase = 'quake'; M.phaseT = 9; M.dropT = 1; M.sfxT = 0;
          pushBanner('지진이다!', '튼튼한 탁자 밑으로 쏙! 머리를 지켜요!', '#ffb347');
          say('지진이다! 얼른 탁자 밑으로 숨자!');
          Sound.sfx('quake');
        }
      } else if (M.phase === 'quake') {
        shake(3.2);
        M.sfxT -= dt; if (M.sfxT <= 0) { M.sfxT = 0.8; Sound.sfx('rumble'); }
        const under = a ? tableUnder(p) : null;
        if (under) {
          M.tableT += dt;
          tell('table', () => popText(p.cx, p.y - 30, '탁자 밑은 안전해!', '#9dffb0', 18));
        }
        M.dropT -= dt;
        if (M.dropT <= 0 && a) { M.dropT = rand(0.45, 0.75); quakeRock(p, under); }
        if (M.tableT >= 3) {
          M.step = 2; M.prog = 2; M.phase = 'calm'; M.pulse = 0.6;
          Sound.sfx('correct');
          pushBanner('잘했어요! 머리를 지켰어요!', '흔들림이 멈췄어요. 이제 초록 대피소로 가요!', '#9dffb0');
          say(`잘했어 ${callName()}! 이제 초록 대피소로 가자!`);
          G.compassT = 8;
        } else if (M.phaseT <= 0) {
          M.phase = 'wait'; M.phaseT = 7;
          pushBanner('흔들림이 멈췄어요', '또 흔들릴 거예요! 탁자를 찾아 두세요', '#ffffff');
          say('또 흔들릴 거야! 탁자를 찾아 두자!');
        }
      }
    } else if (M.step === 2 && a && M.evac) {
      const e = M.evac;
      if (Math.abs(p.cx - e.x) < 1.3 * T && Math.abs(p.y + p.h - e.y) < 1.6 * T) {
        M.step = 3; M.prog = 3;
        sparkle(e.x, e.y - 60, 20, '#9dffb0');
        complete();
      }
    }
  }
  function collectKit(it) {
    if (kind !== 'quake') return;
    M.kits++;
    Sound.sfx('gem'); sparkle(it.x, it.y, 14, '#ffffff'); ring(it.x, it.y, 50, '#9dffb0', 0.4);
    const nm = KIT_NAME[it.kind] || '물건';
    popText(it.x, it.y - 22, `${nm} 챙겼다! ${Math.min(3, M.kits)}/3`, '#9dffb0', 18);
    M.pulse = 0.5;
    if (M.kits >= 3 && M.step === 0) {
      M.step = 1; M.prog = 1; M.phase = 'wait'; M.phaseT = 4;
      pushBanner('비상 가방 완성!', '곧 땅이 흔들려요! 튼튼한 탁자를 찾아요!', '#9dffb0');
      say('비상 가방 완성! 곧 땅이 흔들릴 거야. 탁자를 찾아 두자!');
    } else if (M.step === 0) say(`${josaEul(nm)} 챙겼어! 비상 가방 물건이 ${3 - M.kits}개 남았어.`);
  }

  // ===== 4 고드름 =====
  function upIcicles(dt, p) {
    const a = isAlive(p);
    for (const ic of M.icicles) {
      ic.t += dt;
      if (ic.state === 'hang') {
        if (a && Math.abs(p.cx - ic.x) < 36 && p.y > ic.y + 4 && p.y - ic.y < 9 * T && clearLine(ic.x, ic.y + 32, ic.x, p.y)) {
          ic.state = 'shake'; ic.shakeT = 0.55;
          sfx('iceCrack');
          tell('icicle', () => { bubbleAt(ic.x, ic.y + 44, '고드름이 흔들려요! 얼른 피해요!', 2.4); speak('고드름이 흔들려! 얼른 피해!'); });
        }
      } else if (ic.state === 'shake') {
        ic.shakeT -= dt;
        if (ic.shakeT <= 0) { ic.state = 'fall'; ic.vy = 0; ic.off = 0; }
      } else if (ic.state === 'fall') {
        ic.vy = Math.min(ic.vy + 1600 * dt, 900); ic.off += ic.vy * dt;
        const tipY = ic.y + ic.off + 30;
        if (a && p.x < ic.x + 7 && p.x + p.w > ic.x - 7 && p.y < tipY && p.y + p.h > ic.y + ic.off + 6) {
          if (p.superT > 0) { shatterIcicle(ic, false); addProg(1, ic.x, ic.y + ic.off, '쨍그랑!'); }
          else { shatterIcicle(ic, false); popText(p.cx, p.y - 26, '아야!', '#bfe9ff', 19); hurtPlayer(-p.facing); }
          continue;
        }
        const d = TDEF[L.get(Math.floor(ic.x / T), Math.floor(tipY / T))];
        if (d.solid || d.oneway || d.hazard || ic.off > 16 * T) {
          shatterIcicle(ic, true);
          if (a && Math.abs(p.cx - ic.x) < 10 * T && Math.abs(p.cy - tipY) < 8 * T) addProg(1, ic.x, tipY - 30, '피했다!');
        }
      } else if (ic.state === 'gone') {
        ic.regrow -= dt;
        if (ic.regrow <= 0) { ic.state = 'grow'; ic.grow = 0; }
      } else if (ic.state === 'grow') {
        ic.grow = Math.min(1, ic.grow + dt / 1.5);
        if (ic.grow >= 1) ic.state = 'hang';
      }
    }
  }
  function shatterIcicle(ic, ground) {
    const y = ic.y + ic.off + (ground ? 28 : 14);
    debris(ic.x, y, ['#d9f6ff', '#ffffff', '#9fd8f0'], 7, 0.8);
    sparkle(ic.x, y, 6, '#ffffff');
    sfx('breakCrystal');
    ic.state = 'gone'; ic.regrow = 12; ic.off = 0; ic.vy = 0; ic.grow = 0;
  }

  // ===== 5 화산 불꽃 =====
  function upEruption(dt, p) {
    let target = 0;
    if (M.active) {
      M.phaseT -= dt;
      if (M.phase === 'calm') {
        if (M.prog < info.goal && M.phaseT <= 0) {
          M.phase = 'warn'; M.phaseT = 2;
          Sound.sfx('rumble'); Sound.sfx('siren');
          if (!M.told.erupt) {
            M.told.erupt = true;
            pushBanner('화산이 부글부글!', '빨간 표시가 보이면 얼른 피해요!', '#ffb347');
            say('화산이 부글부글! 빨간 표시가 보이면 피하자!');
          } else popText(p.cx, p.y - 36, '부글부글!', '#ffb347', 21);
        }
      } else if (M.phase === 'warn') {
        target = 0.6; shake(1.6);
        if (M.phaseT <= 0) {
          M.phase = 'wave'; M.phaseT = 4.6;
          for (let i = 0; i < 7; i++) fireAt(p, i);
        }
      } else if (M.phase === 'wave') {
        target = 1;
        if (M.phaseT <= 0) { M.phase = 'calm'; M.phaseT = 12; }
      }
    }
    M.fireK = approach(M.fireK, target, dt * 1.2);
  }
  function fireAt(p, i) {
    const near = i % 3 === 0;
    const off = near ? rand(-0.6, 0.6) * T : (Math.random() < 0.5 ? -1 : 1) * rand(1.3, 6) * T;
    const x = clamp(p.cx + off, 2 * T, (L.w - 2) * T);
    if (tileHit(x, p.y + 4)) return;
    const fy = floorBelow(x, p.y + 4, 9);
    if (fy === null) return;
    const cy = ceilingAbove(x, fy, 12);
    const top = G.camY - 30;
    const sy = cy === null ? top : Math.max(cy + 8, top);
    const wait = 0.9 + i * 0.42, fall = Math.sqrt((2 * Math.max(20, fy - sy)) / 760);
    addMark(x, fy, wait + fall);
    M.drops.push({ kind: 'fire', x, y: sy, vy: 0, g: 760, r: 10, wait, rot: 0, t: 0, sy });
  }

  // ----- 떨어지는 것들 (지진 돌, 화산 불꽃) -----
  function upDrops(dt, p) {
    if (!M.drops.length) return;
    const a = isAlive(p);
    for (const d of M.drops) {
      if (d.dead) continue;
      if (d.wait > 0) {
        d.wait -= dt;
        if (Math.random() < dt * 7) addPart({ k: 'chunk', x: d.x + rand(-8, 8), y: d.y, vx: rand(-20, 20), vy: rand(20, 80), life: 0.5, max: 0.5, size: rand(2, 4), color: d.kind === 'fire' ? '#ff9a3c' : '#8a7a6a', rot: 0, vr: 3 });
        continue;
      }
      d.t += dt;
      const prevBottom = d.y + d.r;
      d.vy = Math.min(d.vy + d.g * dt, 900); d.y += d.vy * dt; d.rot += dt * 5;
      if (d.kind === 'rock') {
        for (const tb of M.tables) {
          if (d.x > tb.x - 6 && d.x < tb.x + 70 && d.y + d.r > tb.y - 47 && prevBottom <= tb.y - 40) {
            d.dead = true; tb.hit = 0.35;
            debris(d.x, tb.y - 48, tileColors(ROCK), 6, 0.7); sfx('hit');
            popText(d.x, tb.y - 62, '탁!', '#ffffff', 17);
            break;
          }
        }
        if (d.dead) continue;
      }
      if (a && circleHitsPlayer(d.x, d.y, d.r, p)) {
        d.dead = true;
        if (p.superT > 0) {
          sparkle(d.x, d.y, 10, '#ffffff'); popText(d.x, d.y - 10, '팡!', '#ffe066', 18);
          if (d.kind === 'fire') addProg(1, d.x, d.y - 30, '팡!');
        } else {
          debris(d.x, d.y, d.kind === 'fire' ? ['#ff7a1a', '#ffd36e', '#5a2f22'] : tileColors(ROCK), 6, 0.8);
          popText(p.cx, p.y - 26, d.kind === 'fire' ? '앗 뜨거!' : '아야!', '#ffb347', 19);
          hurtPlayer(Math.sign(p.cx - d.x) || 1);
        }
        continue;
      }
      const tx = Math.floor(d.x / T), ty = Math.floor((d.y + d.r) / T);
      const td = TDEF[L.get(tx, ty)];
      if (td.solid || td.hazard === 'lava' || (td.oneway && prevBottom <= ty * T + 1) || d.y > L.h * T) {
        d.dead = true;
        const gy = ty * T;
        if (d.kind === 'fire') {
          sparkle(d.x, gy - 6, 10, '#ffb347');
          debris(d.x, gy - 6, ['#ff7a1a', '#ffd36e', '#c0392b'], 6, 0.7);
          for (let k = 0; k < 4; k++) addPart({ k: 'spark', x: d.x + rand(-12, 12), y: gy - 4, vx: rand(-30, 30), vy: rand(-120, -50), life: 0.7, max: 0.7, size: 3, color: '#ff9a3c' });
          sfx('sizzle');
          if (a && Math.abs(d.x - p.cx) < 8 * T && Math.abs(gy - (p.y + p.h)) < 6 * T) addProg(1, d.x, gy - 34, '피했다!');
        } else {
          debris(d.x, gy - 6, tileColors(ROCK), 7, 0.8); dust(d.x, gy - 2, 2); sfx('hit');
        }
      }
    }
    M.drops = M.drops.filter((d) => !d.dead);
  }

  // ===== 6 잠자는 곰 =====
  function bearBox(b) { return { x: b.x - 32, y: b.y - (b.state === 'sleep' || b.state === 'stir' ? 34 : 52), w: 64, h: b.state === 'sleep' || b.state === 'stir' ? 34 : 52 }; }
  function wakeBear(b, why) {
    if (b.state !== 'sleep' && b.state !== 'stir') return;
    b.state = 'awake'; b.stT = 0.9; b.wake = 1;
    b.facing = Math.sign(player.cx - b.x) || 1;
    Sound.sfx('growl'); shake(5);
    popText(b.x, b.y - 74, '크아앙!', '#ffb347', 24);
    tell('bearAwake', () => say(why || '앗, 곰이 깼어! 얼른 도망가자! 조금 있으면 다시 잠들어.'));
  }
  function upBears(dt, p) {
    const a = isAlive(p);
    const quiet = p.sneak || !p.onGround || Math.abs(p.vx) < 30 || p.superT > 0;
    if (p.sneak) { M.sneakT -= dt; if (M.sneakT <= 0) { M.sneakT = 2.4; popText(p.cx, p.y - 18, '살금살금…', '#d9d2ff', 14); } }
    for (const b of M.bears) {
      b.t += dt; b.flash = Math.max(0, b.flash - dt);
      const dx = p.cx - b.x, dy = Math.abs(p.y + p.h - b.y);
      const dist = Math.abs(dx);
      if (b.state === 'sleep' || b.state === 'stir') {
        if (a && !quiet && dist < 7 * T && dy < 3 * T) b.wake += 0.7 * (dist < 3 * T ? 1.5 : 1) * dt;
        else b.wake = Math.max(0, b.wake - 0.15 * dt);
        b.state = b.wake > 0.5 ? 'stir' : 'sleep';
        if (b.wake >= 1) wakeBear(b);
        if (a && dist < 8 * T && dy < 3 * T) tell('bearNear', () => {
          const msg = '쉿! 곰이 자고 있어요. {down} 누른 채로 걸으면 살금살금!';
          bubbleAt(b.x, b.y - 80, fill(msg), 3.6); speak(msg);
        });
        // 몰래 지나가기: 곰이 자는 동안 곰의 이쪽에서 저쪽으로!
        if (a && dy < 3 * T && dist < 6 * T) {
          const side = Math.sign(dx) || b.side;
          if (b.side && side !== b.side && !b.passed) { b.passed = true; addProg(1, b.x, b.y - 80, '쉿! 몰래 지나갔다!'); }
          b.side = side;
        }
      } else {
        b.side = 0;
        b.stT -= dt;
        if (b.state === 'awake') {
          if (b.stT <= 0) { b.state = 'chase'; b.stT = 4; }
        } else if (b.state === 'chase') {
          const dir = Math.sign(dx) || b.facing;
          b.facing = dir;
          bearStep(b, dir * 170 * dt);
          if (b.stT <= 0 || !a) { b.state = 'back'; b.stT = 8; }
        } else if (b.state === 'back') {
          const dir = Math.sign(b.hx - b.x);
          b.facing = dir || b.facing;
          if (Math.abs(b.hx - b.x) > 4) bearStep(b, dir * 70 * dt);
          if (Math.abs(b.hx - b.x) <= 4 || b.stT <= 0) { b.state = 'sleep'; b.wake = 0; b.x = b.hx; popText(b.x, b.y - 60, '쿨쿨…', '#d9d2ff', 16); }
        }
        if (a && (b.state === 'awake' || b.state === 'chase') && p.invuln <= 0 && overlap(p, bearBox(b))) {
          popText(p.cx, p.y - 26, '으앗!', '#ffb347', 19);
          hurtPlayer(Math.sign(dx) || 1);
        }
      }
    }
  }
  function bearStep(b, dx) {
    const nx = b.x + dx, lead = nx + Math.sign(dx) * 30;
    const ty = Math.floor(b.y / T);
    const ltx = Math.floor(lead / T);
    if (!L.solid(ltx, ty) && !TDEF[L.get(ltx, ty)].oneway) return;
    if (L.solid(ltx, ty - 1) || L.solid(ltx, ty - 2)) return;
    b.x = nx;
  }

  // ===== 7 오싹한 숲: 유령 =====
  function upGhosts(dt, p) {
    const a = isAlive(p);
    for (const g of M.ghosts) {
      g.t += dt;
      if (g.state === 'poof') {
        g.respawnT -= dt;
        if (g.respawnT <= 0) { g.state = 'float'; g.x = g.hx; g.y = g.hy; g.alpha = 0; }
        continue;
      }
      g.alpha = Math.min(1, g.alpha + dt * 1.2);
      const dx = p.cx - g.x, dy = p.cy - g.y, d = Math.hypot(dx, dy) || 1;
      if (g.state === 'flee' || (a && p.superT > 0 && d < 8 * T)) {
        g.fleeT -= dt;
        g.x -= (dx / d) * 70 * dt; g.y -= (dy / d) * 40 * dt; g.facing = -(Math.sign(dx) || 1);
        if (g.fleeT <= 0 && g.state === 'flee') g.state = 'float';
      } else if (a && d < 8 * T) {
        if (g.state !== 'chase') { sfx('ghost'); tell('ghost', () => { bubbleAt(g.x, g.y - 34, '유령이다! 펀치로 펑!', 2.6); speak('유령이다! 펀치로 펑 하자!'); }); }
        g.state = 'chase';
        g.x += (dx / d) * 45 * dt; g.y += (dy / d) * 45 * dt; g.facing = Math.sign(dx) || 1;
        if (d < 24 && p.invuln <= 0) {
          popText(p.cx, p.y - 26, '으스스!', '#d9d2ff', 19);
          hurtPlayer(Math.sign(dx) || 1);
          g.state = 'flee'; g.fleeT = 2.4;
        }
      } else {
        g.state = 'float';
        const tx = g.hx + Math.sin(g.t * 0.7) * 40, ty = g.hy + Math.sin(g.t * 1.1) * 14;
        const ddx = tx - g.x, ddy = ty - g.y, dd = Math.hypot(ddx, ddy);
        if (dd > 1) { const sp = Math.min(dd, 34 * dt); g.x += (ddx / dd) * sp; g.y += (ddy / dd) * sp; g.facing = Math.sign(ddx) || g.facing; }
      }
    }
  }
  function poofGhost(g) {
    g.state = 'poof'; g.respawnT = 10;
    sparkle(g.x, g.y, 16, '#e6e0ff'); ring(g.x, g.y, 50, '#d9d2ff', 0.4);
    popText(g.x, g.y - 20, '펑!', '#ffffff', 22);
    Sound.sfx('pop');
  }

  // ===== 8 노래 상자 =====
  function upSong(dt, p) {
    const a = isAlive(p);
    let rate = 0;
    for (const b of M.boxes) {
      b.t += dt; b.wob = Math.max(0, b.wob - dt);
      if (!b.on) continue;
      const d = Math.hypot(p.cx - b.x, p.cy - (b.y - 14));
      if (d < 8 * T) rate += 0.06 + 0.16 * (1 - d / (8 * T));
      b.noteT -= dt;
      if (b.noteT <= 0 && Math.abs(p.cx - b.x) < 15 * T && Math.abs(p.cy - b.y) < 10 * T) {
        b.noteT = rand(0.35, 0.7);
        M.notes.push({ x: b.x + rand(-8, 8), y: b.y - 26, vx: rand(-25, 25), vy: rand(-45, -25), t: 0, life: rand(1.6, 2.4), rot: rand(-0.4, 0.4), s: rand(0.9, 1.3), c: pick(['#d9ccff', '#bfe9ff', '#ffd6f0']) });
      }
    }
    let warm = false;
    for (const l of M.lamps) if (Math.abs(p.cx - l.x) < 3 * T && Math.abs(p.cy - (l.y - 30)) < 3 * T) warm = true;
    if (!a || p.superT > 0) rate = 0;
    if (warm) M.chill = Math.max(0, M.chill - 0.5 * dt);
    else if (rate > 0) M.chill = Math.min(1, M.chill + rate * dt);
    else M.chill = Math.max(0, M.chill - 0.12 * dt);
    if (warm && M.chill > 0.1) tell('warm', () => popText(p.cx, p.y - 30, '따뜻해!', '#ffd36e', 17));
    if (M.chill > 0.35) tell('chill', () => {
      const msg = '오싹오싹! 노래 상자를 {punch}로 세 번 쾅! 등불 옆은 따뜻해요.';
      bubbleAt(p.cx, p.y - 44, fill(msg), 3.4); speak(msg);
    });
    M.shiverT -= dt;
    if (M.chill > 0.7 && M.shiverT <= 0) { M.shiverT = 2.2; Sound.sfx('shiver'); }
    if (M.chill >= 1 && a) {
      M.chill = 0.4;
      popText(p.cx, p.y - 28, '으스스!', '#d9d2ff', 20);
      hurtPlayer(-p.facing);
    }
  }
  function hitBox(b, dmg) {
    if (!b.on) return false;
    b.hits = Math.min(3, b.hits + (dmg >= 9 ? 3 : dmg >= 2 ? 2 : 1)); b.wob = 0.4;
    sfx('hit');
    if (b.hits >= 3) {
      b.on = false; b.stopped = true;
      sparkle(b.x, b.y - 18, 14, '#e6dcff'); ring(b.x, b.y - 16, 54, '#c9b6ff', 0.4);
      Sound.sfx('pop');
      addProg(1, b.x, b.y - 46, '노래 멈춤!');
    } else popText(b.x, b.y - 34, `${3 - b.hits}번 더!`, '#ffe066', 17);
    return true;
  }
  function upNotes(dt) {
    if (!M.notes.length) return;
    for (const n of M.notes) { n.t += dt; n.x += (n.vx + Math.sin(n.t * 3) * 14) * dt; n.y += n.vy * dt; }
    if (M.notes.length > 60) M.notes.splice(0, M.notes.length - 60);
    M.notes = M.notes.filter((n) => n.t < n.life);
  }

  // ===== 9 거미줄 =====
  function upSpiders(dt, p) {
    const a = isAlive(p);
    for (const s of M.spiders) {
      s.t += dt; s.flash = Math.max(0, s.flash - dt);
      if (s.state === 'retreat') {
        s.retreatT -= dt;
        s.y = approach(s.y, s.ay + 12, 160 * dt);
        if (s.retreatT <= 0) s.state = 'down';
        continue;
      }
      if (s.state === 'down') { s.y = approach(s.y, s.by, 60 * dt); if (s.y >= s.by) s.state = 'hang'; continue; }
      s.y = s.by + Math.sin(s.t * 1.3) * 5;
      const dx = p.cx - s.x, dy = p.cy - s.y, d = Math.hypot(dx, dy);
      const see = a && d < 9 * T && clearLine(s.x, s.y + 8, p.cx, p.cy);
      if (s.state === 'wind') {
        s.wind = Math.min(1, s.wind + dt / 0.5);
        if (s.wind >= 1) {
          s.state = 'hang'; s.wind = 0; s.cd = rand(2.2, 3.4);
          if (see) {
            const dd = d || 1;
            M.webs.push({ x: s.x, y: s.y + 10, vx: (dx / dd) * 255, vy: (dy / dd) * 255, r: 9, t: 0, minD: Infinity, dead: false });
            Sound.sfx('thwip');
          }
        }
      } else if (see) {
        tell('spider', () => { bubbleAt(s.x, s.y - 34, '거미가 거미줄을 쏴요! 피하거나 펀치로 팡!', 3); speak('거미가 거미줄을 쏴! 피하거나 펀치로 팡 하자!'); });
        s.cd -= dt;
        if (s.cd <= 0) s.state = 'wind';
      } else s.cd = Math.max(s.cd, 0.8);
    }
  }
  function upWebs(dt, p) {
    if (!M.webs.length) return;
    const a = isAlive(p);
    for (const w of M.webs) {
      if (w.dead) continue;
      w.t += dt; w.x += w.vx * dt; w.y += w.vy * dt;
      const dd = Math.hypot(w.x - p.cx, w.y - p.cy);
      if (dd < w.minD) w.minD = dd;
      if (a && circleHitsPlayer(w.x, w.y, w.r, p)) {
        w.dead = true;
        if (p.superT > 0) { sparkle(w.x, w.y, 8, '#ffffff'); addProg(1, w.x, w.y - 20, '팡!'); }
        else if (p.webImmune > 0 || p.state === 'webbed') { sparkle(w.x, w.y, 6, '#ffffff'); }
        else if (p.state === 'normal' || p.state === 'ladder' || p.state === 'climb' || p.state === 'hurt' || p.state === 'pound') {
          if (p.hold) dropHeld(p);
          p.state = 'webbed'; p.stateT = 1.6; p.vx = 0; p.webShake = 0;
          popText(p.cx, p.y - 26, '칭칭!', '#ffffff', 20);
          Sound.sfx('thwip');
          tell('webbed', () => { const msg = '거미줄에 걸렸어! 버튼을 마구 눌러서 빠져나와!'; bubbleAt(p.cx, p.y - 50, msg, 2.6); speak(msg); });
        }
        continue;
      }
      if (tileHit(w.x, w.y) || w.t > 3.2) {
        w.dead = true;
        sparkle(w.x, w.y, 6, '#f2f2ff');
        if (w.minD < 3.5 * T) addProg(1, w.x, w.y - 18, '피했다!');
      }
    }
    M.webs = M.webs.filter((w) => !w.dead);
  }

  // ---------- 게임에서 부르는 것들 ----------
  function punch(r, dmg, p, dir) {
    if (!kind) return false;
    let hit = false;
    if (kind === 'icicle') {
      for (const ic of M.icicles) {
        if (ic.state === 'gone' || (ic.state === 'grow' && ic.grow < 0.6)) continue;
        const iy = ic.y + ic.off;
        if (overlap(r, { x: ic.x - 9, y: iy, w: 18, h: 30 })) { shatterIcicle(ic, false); addProg(1, ic.x, iy + 10, '쨍그랑!'); hit = true; }
      }
    } else if (kind === 'bear') {
      for (const b of M.bears) {
        if (!overlap(r, bearBox(b))) continue;
        b.flash = 0.2; hit = true;
        if (b.state === 'sleep' || b.state === 'stir') wakeBear(b, '앗, 곰을 치면 깨어나! 얼른 도망가자!');
        else { sfx('clink'); popText(b.x, b.y - 60, '끄떡없어!', '#ffffff', 16); }
      }
    } else if (kind === 'medals') {
      for (const g of M.ghosts) if (g.state !== 'poof' && g.alpha > 0.4 && rectHitsCircle(r, g.x, g.y, 18)) { poofGhost(g); hit = true; }
    } else if (kind === 'song') {
      for (const b of M.boxes) if (b.on && overlap(r, { x: b.x - 17, y: b.y - 24, w: 34, h: 24 }) && hitBox(b, dmg)) hit = true;
    } else if (kind === 'web') {
      for (const w of M.webs) if (!w.dead && rectHitsCircle(r, w.x, w.y, w.r + 3)) { w.dead = true; sparkle(w.x, w.y, 10, '#ffffff'); addProg(1, w.x, w.y - 18, '팡!'); hit = true; }
      for (const s of M.spiders) {
        if (s.state === 'retreat' || !rectHitsCircle(r, s.x, s.y, 16)) continue;
        s.state = 'retreat'; s.retreatT = 6; s.wind = 0; s.flash = 0.25; hit = true;
        popText(s.x, s.y - 22, '도망가자!', '#ffffff', 16); sfx('hit');
      }
      M.webs = M.webs.filter((w) => !w.dead);
    }
    for (const d of M.drops) {
      if (d.dead || d.wait > 0 || !rectHitsCircle(r, d.x, d.y, d.r + 2)) continue;
      d.dead = true; hit = true;
      sparkle(d.x, d.y, 8, '#ffffff');
      if (d.kind === 'fire') addProg(1, d.x, d.y - 20, '팡!'); else popText(d.x, d.y - 12, '팡!', '#ffffff', 17);
    }
    return hit;
  }
  function noise(x, y, amt) {
    if (kind !== 'bear') return;
    for (const b of M.bears) {
      if (b.state !== 'sleep' && b.state !== 'stir') continue;
      const d = Math.abs(x - b.x), dy = Math.abs(y - b.y);
      if (amt >= 9) { if (d < 10 * T && dy < 6 * T) wakeBear(b, '펑 소리에 곰이 깼어! 얼른 도망가자!'); }
      else if (d < 7 * T && dy < 4 * T) { b.wake += amt * (d < 3 * T ? 1.5 : 1); if (b.wake >= 1) wakeBear(b); }
    }
  }
  function shockwave(x, y) {
    if (!kind) return;
    const R = 6 * T, near = (ox, oy) => Math.hypot(ox - x, oy - y) < R;
    if (kind === 'icicle') for (const ic of M.icicles) { if ((ic.state === 'hang' || ic.state === 'shake' || ic.state === 'fall') && near(ic.x, ic.y + ic.off)) { shatterIcicle(ic, false); addProg(1, ic.x, ic.y, '쨍그랑!'); } }
    if (kind === 'song') for (const b of M.boxes) if (b.on && near(b.x, b.y)) hitBox(b, 9);
    if (kind === 'medals') for (const g of M.ghosts) if (g.state !== 'poof' && near(g.x, g.y)) poofGhost(g);
    if (kind === 'web') {
      for (const w of M.webs) if (!w.dead && near(w.x, w.y)) { w.dead = true; addProg(1, w.x, w.y, '팡!'); }
      for (const s of M.spiders) if (near(s.x, s.y)) { s.state = 'retreat'; s.retreatT = 6; s.wind = 0; }
      M.webs = M.webs.filter((w) => !w.dead);
    }
    if (kind === 'bear') for (const b of M.bears) if (Math.abs(b.x - x) < 10 * T && Math.abs(b.y - y) < 6 * T) wakeBear(b, '쿵쿵 소리에 곰이 깼어! 슈퍼 뭉치는 괜찮아!');
    for (const d of M.drops) if (!d.dead && d.wait <= 0 && near(d.x, d.y)) { d.dead = true; sparkle(d.x, d.y, 8, '#ffffff'); if (d.kind === 'fire') addProg(1, d.x, d.y, '팡!'); }
  }
  function respawn() {
    if (!kind) return;
    M.drops = []; M.webs = []; M.chill = 0; M.expo = 0;
    for (const b of M.bears) if (b.state !== 'sleep' && b.state !== 'stir') { b.state = 'sleep'; b.wake = 0; b.x = b.hx; }
    for (const b of M.bears) { b.wake = Math.min(b.wake, 0.2); b.side = 0; }
    for (const g of M.ghosts) if (g.state === 'chase') { g.state = 'flee'; g.fleeT = 2; }
    for (const s of M.spiders) s.cd = Math.max(s.cd, 2);
  }
  function onHurt() { if (kind === 'song') M.chill = Math.min(M.chill, 0.6); }
  function onMedal(n) {
    if (kind !== 'medals') return;
    M.prog = n; M.pulse = 0.5;
    if (n >= info.goal) complete();
  }
  function sneakOK() { return kind === 'bear'; }
  function crouch() { return kind === 'quake' && M.step === 1 && M.phase === 'quake' && !!tableUnder(player); }
  function dark() { return kind === 'bear' || kind === 'medals'; }
  function done() { return !kind || M.saved || M.achieved || (kind === 'medals' && medalCount(stage.key) >= info.goal); }
  function name() { return info ? info.name : ''; }
  function goalText() { return info ? info.goalText : ''; }
  function doorText() {
    if (!kind) return '';
    const left = Math.max(0, info.goal - M.prog);
    switch (kind) {
      case 'storm': return `미션이 남았어요! 모래폭풍을 ${left}번 더 피해요.`;
      case 'typhoon': return `미션이 남았어요! 태풍을 ${left}번 더 피해요.`;
      case 'quake':
        if (M.step === 0) return `미션이 남았어요! 비상 가방 물건을 ${3 - M.kits}개 더 찾아요.`;
        if (M.step === 1) return '미션이 남았어요! 지진이 오면 탁자 밑으로 숨어요.';
        return '미션이 남았어요! 초록 대피소로 가요.';
      case 'icicle': return `미션이 남았어요! 고드름을 ${left}번 더 피해요.`;
      case 'eruption': return `미션이 남았어요! 화산 불꽃을 ${left}번 더 피해요.`;
      case 'bear': return `미션이 남았어요! 잠자는 곰을 ${left}번 더 몰래 지나가요.`;
      case 'song': return `미션이 남았어요! 노래 상자를 ${left}개 더 멈춰요.`;
      case 'web': return `미션이 남았어요! 거미줄을 ${left}번 더 피해요.`;
      default: return '미션을 해내야 문이 열려요!';
    }
  }
  function compass() {
    if (!kind || done() && M.prog >= info.goal) return null;
    const p = player;
    let best = null, bd = Infinity;
    const consider = (x, y) => { const d = Math.hypot(x - p.cx, y - p.cy); if (d < bd) { bd = d; best = { x, y, icon: kind }; } };
    if (kind === 'quake') {
      if (M.step === 0) for (const it of items) { if (it.type === 'kit' && !it.dead) consider(it.x, it.y); }
      else if (M.step === 1) for (const tb of M.tables) consider(tb.x + 32, tb.y - 20);
      else if (M.step === 2 && M.evac) consider(M.evac.x, M.evac.y - 40);
    } else if (kind === 'bear') {
      for (const b of M.bears) if (!b.passed) consider(b.x, b.y - 20);
    } else if (kind === 'song') {
      for (const b of M.boxes) if (b.on) consider(b.x, b.y - 14);
    }
    return best;
  }

  // ---------- 그리기 ----------
  function worldTransform() {
    const s = view.s * (G.zoom || 1);
    ctx.setTransform(s, 0, 0, s, -G.camX * s, -G.camY * s);
  }
  function inView(x, y, m) {
    const z = G.zoom || 1, mm = m || 120;
    return x > G.camX - mm && x < G.camX + view.w / z + mm && y > G.camY - mm && y < G.camY + view.h / z + mm;
  }
  function drawBack() {
    if (!kind) return;
    const t = G.time;
    for (const tb of M.tables) if (inView(tb.x, tb.y)) drawTable(ctx, tb.x, tb.y, t, M.quakeK * 1.6 + tb.hit * 6);
    if (M.evac && inView(M.evac.x, M.evac.y)) drawEvac(ctx, M.evac.x, M.evac.y, t, M.step === 2, M.step >= 3);
    for (const l of M.torches) if (inView(l.x, l.y)) drawLantern(ctx, l.x, l.y, t, 'torch');
    for (const l of M.lamps) if (inView(l.x, l.y)) drawLantern(ctx, l.x, l.y, t, 'lamp');
    for (const b of M.boxes) if (inView(b.x, b.y)) drawMusicBox(ctx, b.x, b.y, { on: b.on, hits: b.hits, wob: b.wob, stopped: b.stopped, t: b.t });
    for (const ic of M.icicles) {
      if (ic.state === 'gone' || ic.state === 'fall' || !inView(ic.x, ic.y)) continue;
      drawIcicle(ctx, ic.x, ic.y, { grow: ic.state === 'grow' ? ic.grow : 1, shake: ic.state === 'shake' ? 1.8 : 0, t: ic.t });
    }
  }
  function drawWorld() {
    if (!kind) return;
    for (const b of M.bears) if (inView(b.x, b.y)) drawBear(ctx, b.x, b.y, { state: b.state === 'back' ? 'awake' : b.state, facing: b.facing, t: b.t, flash: b.flash });
    for (const s of M.spiders) if (inView(s.x, s.y)) drawSpider(ctx, s.x, s.y, { anchorY: s.ay, wind: s.state === 'wind' ? s.wind : 0, t: s.t, flash: s.flash });
  }
  function drawFront() {
    if (!kind) return;
    const t = G.time;
    for (const ic of M.icicles) if (ic.state === 'fall' && inView(ic.x, ic.y + ic.off)) drawIcicle(ctx, ic.x, ic.y + ic.off, { grow: 1, t: ic.t });
    for (const d of M.drops) {
      if (d.wait > 0) {
        if (d.kind === 'fire' && inView(d.x, d.y)) {
          ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 20);
          ctx.fillStyle = '#ff7a1a'; ell(ctx, d.x, d.y - 4, 9, 3.5);
          ctx.fillStyle = '#ffd36e'; ell(ctx, d.x, d.y - 4, 4, 1.6);
          ctx.restore();
        }
        continue;
      }
      if (!inView(d.x, d.y)) continue;
      if (d.kind === 'fire') drawFireball(ctx, d.x, d.y, d.r, t);
      else drawRock(ctx, d.x, d.y, 0.9, d.rot);
    }
    for (const w of M.webs) drawWebBall(ctx, w.x, w.y, w.r, w.t);
    for (const n of M.notes) {
      const a = Math.min(1, n.t / 0.3, (n.life - n.t) / 0.5);
      ctx.save(); ctx.globalAlpha = Math.max(0, a) * 0.9; drawNote(ctx, n.x, n.y, n.s, n.rot + Math.sin(n.t * 4) * 0.2, n.c); ctx.restore();
    }
    const tn = M.tornado;
    if (tn && tn.a > 0 && inView(tn.x, tn.gy, 200)) drawTornado(ctx, tn.x, tn.gy, tn.h, t, tn.a * 0.92);
  }
  function badge(x, y, str, col, blink) {
    ctx.save();
    if (blink) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(G.time * 12);
    ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(str).width + 16;
    ctx.fillStyle = col; rrect(ctx, x - w / 2, y - 10, w, 20, 10); ctx.fill();
    ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.lineWidth = 3; ctx.strokeText(str, x, y + 1); ctx.fillText(str, x, y + 1);
    ctx.restore();
  }
  function drawTop() {
    if (!kind) return;
    const p = player;
    if (!isAlive(p)) return;
    if ((kind === 'storm' || kind === 'typhoon') && (M.phase === 'warn' || M.phase === 'storm')) {
      const ok = sheltered(p);
      badge(p.cx, p.y - 24, ok ? '안전!' : '숨어요!', ok ? '#3fae5a' : '#e5484d', !ok);
    } else if (kind === 'quake' && M.step === 1 && (M.phase === 'quake' || M.phase === 'wait')) {
      const ok = !!tableUnder(p);
      if (M.phase === 'quake' || ok) badge(p.cx, p.y - 24, ok ? `안전! ${Math.min(3, Math.floor(M.tableT) + 1)}` : '탁자 밑으로!', ok ? '#3fae5a' : '#e5484d', !ok);
    }
  }
  // 어둠: 작은 캔버스에 까맣게 칠하고 빛나는 곳만 동그랗게 지워요
  let darkCv = null, darkG = null;
  function darkness(alpha, lights, tint) {
    const W = view.cssW, H = view.cssH, q = 0.25;
    const w = Math.max(2, Math.ceil(W * q)), h = Math.max(2, Math.ceil(H * q));
    if (!darkCv) { darkCv = document.createElement('canvas'); darkG = darkCv.getContext('2d'); }
    if (!darkG) return;
    if (darkCv.width !== w || darkCv.height !== h) { darkCv.width = w; darkCv.height = h; }
    const g = darkG, k = view.scale * (G.zoom || 1) * q;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.fillStyle = tint || `rgba(5,4,12,${alpha})`; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      const x = (l.x - G.camX) * k, y = (l.y - G.camY) * k, r = l.r * k;
      if (r <= 0 || x < -r || y < -r || x > w + r || y > h + r) continue;
      const gr = g.createRadialGradient(x, y, r * 0.12, x, y, r);
      const s = l.a === undefined ? 1 : l.a;
      gr.addColorStop(0, `rgba(0,0,0,${s})`); gr.addColorStop(0.5, `rgba(0,0,0,${s * 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(darkCv, 0, 0, w, h, 0, 0, w / q, h / q);
    ctx.restore();
  }
  function commonLights(list, pr) {
    const p = player;
    const clapK = G.revealT > 0 ? Math.min(1, G.revealT / 2) : 0;
    if (p.state !== 'dead') list.push({ x: p.cx, y: p.cy - 4, r: (p.superT > 0 ? pr + 150 : pr) + clapK * 140 });
    if (door) list.push({ x: door.x + door.w / 2, y: door.y + door.h / 2, r: 110 });
    for (const q of quizRocks) if (!q.solved) list.push({ x: q.tx * T + T, y: q.ty * T + T, r: 64, a: 0.8 });
    for (const sg of signs) list.push({ x: sg.x + T / 2, y: sg.y + T / 2, r: 48, a: 0.7 });
    for (const f of flags) list.push({ x: f.x + T / 2, y: f.y, r: 56, a: 0.7 });
    for (const it of items) if (!it.embedded && !it.dead && (it.type === 'medal' || it.type === 'great')) list.push({ x: it.x, y: it.y, r: 52, a: 0.8 });
    return list;
  }
  function drawScreen() {
    if (!kind) return;
    const W = view.cssW, H = view.cssH, t = G.time, p = player;
    if (kind === 'storm' && M.sand > 0.01) {
      const k = M.sand * (underground(p) ? 0.35 : 1);
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.fillStyle = `rgba(214,160,90,${0.42 * k})`; ctx.fillRect(0, 0, W, H);
      if (M.phase === 'warn') {
        const kw = 1 - M.phaseT / 4, ww = W * 0.4 * kw;
        const gx = M.windDir > 0 ? 0 : W;
        const gr = ctx.createLinearGradient(gx, 0, gx + (M.windDir > 0 ? ww : -ww), 0);
        gr.addColorStop(0, `rgba(190,130,70,${0.7 * kw})`); gr.addColorStop(1, 'rgba(190,130,70,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = `rgba(255,228,175,${0.6 * k})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 0; i < 48; i++) {
        const sp = 700 + (i % 5) * 170;
        const yy = ((i * 97.31) % H) + Math.sin(t * 2 + i) * 6;
        let xx = ((i * 211.7 + t * sp) % (W + 240)) - 120;
        if (M.windDir < 0) xx = W - xx;
        const len = 24 + (i % 4) * 14;
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - M.windDir * len, yy - 2); ctx.stroke();
      }
    }
    if (kind === 'typhoon' && M.rain > 0.01) {
      const k = M.rain * (underground(p) ? 0.35 : 1);
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.fillStyle = `rgba(14,24,52,${0.4 * k})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(200,222,255,${0.5 * k})`; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      const dir = M.tornado ? M.tornado.dir : -1;
      for (let i = 0; i < 80; i++) {
        const xx = ((i * 73.13 + t * 90 * dir) % (W + 100) + W + 100) % (W + 100) - 50;
        const yy = ((i * 151.7 + t * (820 + (i % 3) * 120)) % (H + 80)) - 40;
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + dir * 6, yy + 18); ctx.stroke();
      }
      if (M.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${0.5 * M.flash * k})`; ctx.fillRect(0, 0, W, H); }
    }
    if (kind === 'quake' && M.quakeK > 0.01) {
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.fillStyle = `rgba(160,120,80,${0.14 * M.quakeK})`; ctx.fillRect(0, 0, W, H);
    }
    if (kind === 'eruption' && M.fireK > 0.01) {
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, `rgba(255,90,20,${0.2 * M.fireK})`); gr.addColorStop(1, `rgba(255,60,0,${0.08 * M.fireK})`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    if (kind === 'bear') {
      const lights = commonLights([], 170);
      for (const l of M.torches) lights.push({ x: l.x, y: l.y - 50, r: 128 + Math.sin(t * 9 + l.x) * 5 });
      darkness(0.88, lights);
      worldTransform();
      // 어둠 속에서도 보이는 것: 곰의 쿨쿨 소리, 깨어나는 눈, 깨어남 막대
      for (const b of M.bears) {
        if (!inView(b.x, b.y)) continue;
        if (b.state === 'sleep' || b.state === 'stir') {
          drawZzz(ctx, b.x + b.facing * 18, b.y - 44, b.t, 0.9);
          if (b.state === 'stir') { ctx.fillStyle = '#ffe066'; circ(ctx, b.x + b.facing * 25, b.y - 23, 2.2); }
          if (b.wake > 0.05) {
            const bw = 46, bx = b.x - bw / 2, by = b.y - 64;
            ctx.fillStyle = 'rgba(20,14,30,0.75)'; rrect(ctx, bx - 2, by - 2, bw + 4, 9, 4.5); ctx.fill();
            ctx.fillStyle = b.wake > 0.7 ? '#ff6b6b' : b.wake > 0.4 ? '#ffb347' : '#9dffb0';
            rrect(ctx, bx, by, Math.max(5, bw * Math.min(1, b.wake)), 5, 2.5); ctx.fill();
          }
        } else {
          ctx.fillStyle = '#ffe066';
          const hx = b.x + b.facing * 28, hy = b.y - 42;
          circ(ctx, hx, hy, 2.6); circ(ctx, hx + b.facing * 9, hy + 1, 2.4);
        }
      }
    }
    if (kind === 'medals') {
      const lights = commonLights([], 230);
      for (const g of M.ghosts) if (g.state !== 'poof') lights.push({ x: g.x, y: g.y, r: 60, a: 0.6 * g.alpha });
      darkness(0.42, lights);
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      for (let i = 0; i < 3; i++) {
        const yy = H * (0.45 + i * 0.2) + Math.sin(t * 0.4 + i * 2) * 14;
        const gr = ctx.createLinearGradient(0, yy - 40, 0, yy + 40);
        gr.addColorStop(0, 'rgba(200,210,255,0)'); gr.addColorStop(0.5, `rgba(200,210,255,${0.09 + i * 0.02})`); gr.addColorStop(1, 'rgba(200,210,255,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, yy - 40, W, 80);
      }
      worldTransform();
      for (const g of M.ghosts) if (g.state !== 'poof' && inView(g.x, g.y)) drawGhost(ctx, g.x, g.y, { alpha: g.alpha, facing: g.facing, t: g.t, chase: g.state === 'chase' });
    }
    if (kind === 'song' && M.chill > 0.02) {
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      const k = M.chill;
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.55 - 0.25 * k), W / 2, H / 2, Math.max(W, H) * 0.75);
      gr.addColorStop(0, 'rgba(190,220,255,0)'); gr.addColorStop(1, `rgba(200,225,255,${0.75 * k})`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      if (k > 0.6) {
        ctx.strokeStyle = `rgba(255,255,255,${(k - 0.6) * 1.6})`; ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.3, r0 = Math.max(W, H) * 0.62;
          const x0 = W / 2 + Math.cos(a) * r0, y0 = H / 2 + Math.sin(a) * r0 * 0.8;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - Math.cos(a) * 60 * k, y0 - Math.sin(a) * 50 * k); ctx.stroke();
        }
      }
    }
  }
  function drawHud(W, H, big) {
    if (!kind) return;
    const t = G.uiTime;
    const pw = Math.round(178 * big), ph = Math.round(50 * big);
    const right = W - Math.max(16, safe.right) - 2;
    const y = Math.max(10, safe.top) + 64;
    const x = right - pw;
    const ok = done();
    const pk = M.pulse > 0 ? Math.sin(Math.min(1, M.pulse / 0.5) * Math.PI) : 0;
    ctx.save();
    ctx.translate(x + pw / 2, y + ph / 2); ctx.scale(1 + pk * 0.08, 1 + pk * 0.08); ctx.translate(-(x + pw / 2), -(y + ph / 2));
    ctx.fillStyle = 'rgba(43,29,20,0.62)'; rrect(ctx, x, y, pw, ph, 14 * big); ctx.fill();
    ctx.strokeStyle = ok ? '#7bd88f' : 'rgba(255,255,255,0.28)'; ctx.lineWidth = ok ? 3 : 2; ctx.stroke();
    const ix = x + 25 * big, iy = y + ph / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; circ(ctx, ix, iy, 18 * big);
    drawMissionIcon(ctx, ix, iy, 1.0 * big, kind, t);
    const tx = x + 50 * big;
    text('미션', tx, y + 13 * big, 11 * big, '#ffcf6e', 'left');
    text(info.hud, tx + 30 * big, y + 13 * big, 13 * big, '#ffffff', 'left');
    if (kind === 'quake') {
      const steps = [`가방 ${Math.min(3, M.kits)}/3`, '탁자', '대피소'];
      for (let i = 0; i < 3; i++) {
        const cx = tx + 6 * big + i * 40 * big, cy = y + 34 * big;
        const st = M.step > i ? 2 : M.step === i ? 1 : 0;
        ctx.fillStyle = st === 2 ? '#7bd88f' : st === 1 ? '#ffd23f' : 'rgba(255,255,255,0.25)';
        circ(ctx, cx, cy, 5 * big);
        text(steps[i], cx + 8 * big, cy, 10 * big, st ? '#ffffff' : 'rgba(255,255,255,0.6)', 'left');
      }
    } else {
      const bw = pw - 50 * big - 50 * big, bx = tx, by = y + 30 * big, bh = 10 * big;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, bx, by, bw, bh, bh / 2); ctx.fill();
      // 전에 이미 해낸 미션이면 막대를 꽉 채우고 '완료'라고 보여 줘요
      const before = ok && M.prog < info.goal;
      const k = before ? 1 : Math.min(1, M.prog / info.goal);
      if (k > 0) { ctx.fillStyle = ok ? '#7bd88f' : '#ffd23f'; rrect(ctx, bx, by, Math.max(bh, bw * k), bh, bh / 2); ctx.fill(); }
      text(before ? '완료' : `${M.prog}/${info.goal}`, bx + bw + 8 * big, by + bh / 2, 14 * big, ok ? '#9dffb0' : '#ffe066', 'left');
    }
    if (ok) drawMissionBadge(ctx, x + pw - 8 * big, y + 8 * big, true, t);
    ctx.restore();
    let ly = y + ph + 16 * big;
    const line = (str, col) => { text(str, right - pw / 2, ly, 13 * big, col || '#ffffff'); ly += 18 * big; };
    const p = player;
    if ((kind === 'storm' || kind === 'typhoon') && M.phase === 'warn') line(`${kind === 'storm' ? '모래폭풍' : '태풍'}이 와요! ${Math.ceil(Math.max(0, M.phaseT))}초`, '#ffcf6e');
    else if ((kind === 'storm' || kind === 'typhoon') && M.phase === 'storm' && isAlive(p)) line(sheltered(p) ? '잘 숨었어요! 그대로!' : '얼른 숨어요!', sheltered(p) ? '#9dffb0' : '#ff8a8a');
    else if (kind === 'quake' && M.step === 1 && M.phase === 'quake') line(`탁자 밑에서 ${Math.min(3, M.tableT).toFixed(1)} / 3초`, '#ffcf6e');
    else if (kind === 'quake' && M.step === 1 && M.phase === 'wait') line(`곧 흔들려요! ${Math.ceil(Math.max(0, M.phaseT))}초`, '#ffcf6e');
    if (kind === 'song') {
      const bw = pw - 20 * big, bx = right - pw + 10 * big, by = ly + 8 * big, bh = 10 * big;
      text('오싹 게이지', bx, by - 9 * big, 11 * big, '#d9d2ff', 'left');
      ctx.fillStyle = 'rgba(43,29,20,0.62)'; rrect(ctx, bx - 3, by + 2 * big - 3, bw + 6, bh + 6, (bh + 6) / 2); ctx.fill();
      const k = M.chill;
      if (k > 0.01) {
        ctx.fillStyle = k > 0.75 ? (Math.floor(t * 8) % 2 ? '#ffffff' : '#9fc8ff') : k > 0.45 ? '#9fc8ff' : '#c9b6ff';
        rrect(ctx, bx, by + 2 * big, Math.max(bh, bw * k), bh, bh / 2); ctx.fill();
      }
    }
  }

  return {
    reset, spawn, start, update, done, name, goalText, doorText, punch, noise, sneakOK, crouch, respawn, onHurt, onMedal,
    collectKit, shockwave, drawBack, drawWorld, drawFront, drawTop, drawScreen, drawHud, compass, dark,
    INFO, state: () => M, kind: () => kind, sheltered,
  };
})();
