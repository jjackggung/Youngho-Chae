/* 상태 저장소: 메모리 상태 + 되돌리기 + 저장(브라우저 localStorage, claude.ai에서는 내 계정 비공개 db).
 * API 인증키 같은 기기 전용 설정은 백업·동기화에 넣지 않고 이 브라우저에만 둔다. */
(function (AM) {
  'use strict';
  const u = AM.u;
  const KEY = 'am.state.v1', LOCAL = 'am.local.v1';
  // base: 이 기기가 계정 저장소와 마지막으로 맞춘(또는 불러온) 자료의 시각
  const S = { state: null, ver: 0, undo: [], redo: [], subs: [], remote: null, remoteReady: false, pending: false, writing: false, lastWritten: null, timer: null, cache: {}, base: 0 };

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function migrate(st) {
    const base = AM.sample.empty();
    st = st && typeof st === 'object' ? st : base;
    for (const k of ['members', 'realEstates', 'movables', 'liabilities', 'gifts', 'scenarios', 'pensions']) if (!Array.isArray(st[k])) st[k] = [];
    // 2판: 금융자산에 넣어 둔 '연금저축·IRP'를 연금 목록으로 옮긴다
    if (AM.pension) AM.pension.adopt(st);
    for (const p of st.pensions) { p.contrib = p.contrib && typeof p.contrib === 'object' ? p.contrib : {}; p.isa = p.isa && typeof p.isa === 'object' ? p.isa : {}; p.plan = p.plan && typeof p.plan === 'object' ? p.plan : {}; }
    st.meta = Object.assign({ sample: false, createdAt: Date.now() }, st.meta || {});
    st.settings = Object.assign({}, base.settings, st.settings || {});
    if (!st.members.some((m) => m.relation === 'self')) st.members.unshift({ id: 'me', name: '본인', relation: 'self', birth: '' });
    for (const re of st.realEstates) {
      re.owners = Array.isArray(re.owners) ? re.owners : [];
      re.residence = Array.isArray(re.residence) ? re.residence : [];
      re.rental = re.rental || { isRented: false };
      re.redev = re.redev || { kind: 'none' };
      re.plan = re.plan || {};
    }
    for (const sc of st.scenarios) { sc.growth = sc.growth || { realEstate: 0, financial: 0 }; sc.cohabit = sc.cohabit || { eligible: false }; sc.extraAssets = sc.extraAssets || []; sc.extraDebts = sc.extraDebts || []; }
    st.version = 2;
    return st;
  }

  function init() {
    const raw = lsGet(KEY);
    let st = null;
    if (raw) { try { st = JSON.parse(raw); } catch (e) { st = null; } }
    S.state = migrate(st || AM.sample.sample());
    S.base = +S.state.meta.updatedAt || 0;
    S.ver++;
  }
  const get = () => S.state;
  const version = () => S.ver;
  function subscribe(fn) { S.subs.push(fn); }
  function emit(why) { S.ver++; S.cache = {}; for (const f of S.subs) try { f(why); } catch (e) { console.error(e); } }

  /* 변경: mutator(draft)로 고친 뒤 저장. label은 되돌리기 안내에 쓴다. */
  function set(mutator, label) {
    const before = JSON.stringify(S.state);
    const draft = JSON.parse(before);
    const r = mutator(draft);
    if (r === false) return false;
    draft.meta = Object.assign({}, draft.meta, { updatedAt: Date.now() });
    S.undo.push({ json: before, label: label || '변경' }); if (S.undo.length > 60) S.undo.shift();
    S.redo = [];
    S.state = migrate(draft);
    persist();
    emit('set');
    return true;
  }
  function undo() {
    const last = S.undo.pop(); if (!last) return null;
    S.redo.push({ json: JSON.stringify(S.state), label: last.label });
    S.state = migrate(JSON.parse(last.json)); S.state.meta.updatedAt = Date.now();
    persist(); emit('undo');
    return last.label;
  }
  function redo() {
    const nx = S.redo.pop(); if (!nx) return null;
    S.undo.push({ json: JSON.stringify(S.state), label: nx.label });
    S.state = migrate(JSON.parse(nx.json)); S.state.meta.updatedAt = Date.now();
    persist(); emit('redo');
    return nx.label;
  }
  const canUndo = () => S.undo.length > 0;

  function replace(st, label) {
    S.undo.push({ json: JSON.stringify(S.state), label: label || '불러오기' });
    S.state = migrate(st); S.state.meta.updatedAt = Date.now();
    persist(); emit('replace');
  }

  function persist() {
    lsSet(KEY, JSON.stringify(S.state));
    if (S.remote) { S.pending = true; clearTimeout(S.timer); S.timer = setTimeout(flush, 900); }
  }

  // ---------- claude.ai 비공개 저장소(db) ----------
  async function connect(onStatus, onNotice) {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      if (!db || !user || typeof user.id !== 'function') return;
      const uid = await user.id(); if (!uid) return;
      const ref = db.doc('data/users/' + uid + '/state');
      S.remote = { ref };
      if (onStatus) onStatus('connecting');
      const apply = (snap) => {
        const cached = !!(snap.metadata && snap.metadata.fromCache);
        const first = !cached && !S.remoteReady;
        if (snap.exists) {
          const d = snap.data() || {};
          if (d.json && d.json !== S.lastWritten) {
            let incoming = null; try { incoming = JSON.parse(d.json); } catch (e) { incoming = null; }
            if (incoming) {
              const theirs = +((incoming.meta || {}).updatedAt) || 0;
              const mine = +S.state.meta.updatedAt || 0;
              const pristine = S.state.meta.sample && !S.undo.length;
              // 계정의 자료가 이 기기가 마지막으로 맞춘 뒤 다른 곳에서 바뀌었으면 그것을 따른다.
              // 이 기기에서 그 사이 고친 내용은 되돌리기로 살릴 수 있게 남긴다.
              if (pristine || (first ? theirs > S.base : theirs > mine)) {
                const local = mine > S.base && !pristine && d.json !== JSON.stringify(S.state);
                if (local) S.undo.push({ json: JSON.stringify(S.state), label: '다른 기기 자료 불러오기' });
                S.state = migrate(incoming); S.base = theirs; lsSet(KEY, JSON.stringify(S.state)); emit('remote');
                if (local && onNotice) onNotice('계정에 저장된 더 최근 자료(다른 기기)를 불러왔습니다. 이 기기에서 고친 내용은 되돌리기로 살릴 수 있습니다.');
              } else if (!cached && d.json !== JSON.stringify(S.state)) S.pending = true; // 이 기기의 자료가 더 최신
            }
          }
        } else if (!cached && !S.state.meta.sample) S.pending = true; // 이 브라우저에만 있던 내 자료를 계정 저장소로 옮김
        if (!cached) { S.remoteReady = true; if (onStatus) onStatus('ready'); if (S.pending) flush(); }
      };
      const timer = setTimeout(() => { if (!S.remoteReady && onStatus) onStatus('slow'); }, 10000);
      if (typeof ref.onSnapshot === 'function') ref.onSnapshot((snap) => { clearTimeout(timer); apply(snap); }, () => { clearTimeout(timer); if (onStatus) onStatus('error'); });
      else { const snap = await ref.get(); clearTimeout(timer); apply(snap); }
      // 예시 데이터를 처음 연 경우에는 저장하지 않는다(사용자가 고친 뒤부터 저장)
      if (S.state.meta.sample && !S.undo.length) S.pending = false;
    } catch (e) { if (onStatus) onStatus('error'); }
  }
  async function flush() {
    if (!S.remote || !S.remoteReady || S.writing || !S.pending) return;
    S.writing = true; S.pending = false;
    const json = JSON.stringify(S.state);
    try { await S.remote.ref.set({ json, savedAt: Date.now(), v: 1 }); S.lastWritten = json; S.base = +S.state.meta.updatedAt || S.base; }
    catch (e) { S.pending = true; }
    finally { S.writing = false; if (S.pending) setTimeout(flush, 3000); }
  }
  const remoteOn = () => !!(S.remote && S.remoteReady);

  // ---------- 이 기기 전용 설정(API 인증키 등) ----------
  function local() { try { return JSON.parse(lsGet(LOCAL) || '{}'); } catch (e) { return {}; } }
  function setLocal(patch) { const cur = Object.assign(local(), patch); lsSet(LOCAL, JSON.stringify(cur)); return cur; }

  // ---------- 화면용 파생값(상태 버전·기준일별 캐시) ----------
  function asOf() { const s = S.state.settings.asOf; return u.valid(s) ? s : u.today(); }
  function memo(key, fn) { if (!(key in S.cache)) { try { S.cache[key] = fn(); } catch (e) { console.error(key, e); S.cache[key] = null; } } return S.cache[key]; }

  // 보기 대상: household | family | memberId → 구성원 id 목록
  function scopeIds() {
    const st = S.state; const v = st.settings.view || 'household'; const d = asOf();
    if (v === 'family') return st.members.map((m) => m.id);
    if (v === 'household') return AM.property.householdIds(st, d);
    return st.members.some((m) => m.id === v) ? [v] : AM.property.householdIds(st, d);
  }
  function scopeLabel() {
    const st = S.state; const v = st.settings.view || 'household';
    if (v === 'family') return '가족 전체';
    if (v === 'household') return '우리 가구';
    const m = st.members.find((x) => x.id === v); return m ? (m.name || AM.family.relLabel(m.relation)) : '우리 가구';
  }

  // 순자산 집계
  function totals() {
    return memo('totals', () => {
      const st = S.state; const ids = scopeIds(); const d = asOf();
      const share = (re) => u.sum((re.owners || []).filter((o) => ids.includes(o.memberId)), (o) => +o.share || 0) / 100;
      const reRows = st.realEstates.filter((re) => AM.property.ownedAt(re, d)).map((re) => ({ re, share: share(re), value: (+re.marketPrice || 0) * share(re), deposit: (re.rental && re.rental.isRented ? +re.rental.deposit || 0 : 0) * share(re) })).filter((x) => x.share > 0);
      const mv = st.movables.filter((m) => ids.includes(m.ownerId));
      const lb = st.liabilities.filter((l) => ids.includes(l.ownerId));
      const reVal = u.sum(reRows, (x) => x.value); const dep = u.sum(reRows, (x) => x.deposit);
      const fin = u.sum(mv.filter((m) => (AM.catalog.MOVABLE[m.category] || {}).financial), (m) => +m.value || 0);
      const other = u.sum(mv.filter((m) => !(AM.catalog.MOVABLE[m.category] || {}).financial), (m) => +m.value || 0);
      const debt = u.sum(lb, (l) => +l.balance || 0);
      const pn = (st.pensions || []).filter((p) => ids.includes(p.ownerId));
      const pen = u.sum(pn, (p) => +p.value || 0);
      const assets = reVal + fin + other + pen;
      return { reRows, mv, lb, pn, reVal, dep, fin, other, pen, debt, assets, liab: debt + dep, net: assets - debt - dep };
    });
  }

  // ---------- 백업 ----------
  function exportJSON() { return JSON.stringify({ app: 'asset-manager', exportedAt: new Date().toISOString(), state: S.state }, null, 2); }
  function importJSON(text) {
    const o = JSON.parse(text);
    const st = o && o.state ? o.state : o;
    if (!st || !Array.isArray(st.members)) throw new Error('자산 관리기 백업 파일이 아닙니다.');
    st.meta = Object.assign({}, st.meta, { sample: false });
    replace(st, '백업 불러오기');
  }

  AM.store = { init, get, version, subscribe, set, undo, redo, canUndo, replace, connect, remoteOn, local, setLocal, asOf, memo, scopeIds, scopeLabel, totals, exportJSON, importJSON, migrate };
})(window.AM = window.AM || {});
