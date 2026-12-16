/* 앱 뼈대: 화면 전환(#이름), 머리 띠 조작, 이벤트 위임, 저장소 연결. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store;
  const { html, join, raw } = ui;

  const TABS = [
    ['home', '한눈에'], ['realestate', '부동산'], ['money', '금융·부채'], ['pension', '연금'], ['gifts', '증여'], ['inheritance', '상속'],
    ['advice', '절세 조언'], ['timeline', '일정'], ['law', '세법'], ['data', '가족·데이터'],
  ];
  const app = AM.app = AM.app || {};
  app.views = app.views || {};
  app.acts = app.acts || {};
  app.sel = app.sel || {};
  app.flags = app.flags || {};
  if (!app.flags.remote) app.flags.remote = 'off';

  function current() { const h = (location.hash || '').replace(/^#/, ''); return TABS.some((t) => t[0] === h) ? h : 'home'; }
  app.current = current;
  app.go = (name) => { if (location.hash !== '#' + name) location.hash = name; else render(); };

  // 계산 결과 묶음(화면마다 공유, 상태가 바뀌면 다시 계산)
  app.ctx = function () {
    const st = S.get(); const asOf = S.asOf(); const usePending = !!st.settings.usePending;
    return {
      st, asOf, usePending, ids: S.scopeIds(), scope: S.scopeLabel(),
      advice: () => S.memo('advice', () => AM.advice.generate(st, asOf, { usePending })),
      timeline: (years) => S.memo('tl' + (years || 5), () => AM.timeline.build(st, asOf, { years: years || 5, usePending })),
      pension: () => S.memo('pension', () => AM.pension.summary(st, S.scopeIds(), asOf, { usePending })),
      pensionSim: (id, over) => S.memo('psim_' + id + (over ? JSON.stringify(over) : ''), () => AM.pension.simulate(st, id, asOf, { usePending, over })),
      giftCalc: () => S.memo('gcalc', () => AM.gift.computeAll(st)),
      giftStatus: () => S.memo('gstat', () => AM.gift.status(st, asOf)),
      holding: (y) => S.memo('hold' + y, () => AM.holding.annual(st, y)),
      inherit: (sc) => S.memo('inh_' + sc.id + sc.date, () => AM.inherit.compute(st, sc, asOf)),
      scan: (re, months, price) => S.memo('scan_' + re.id + '_' + (months || 36) + '_' + (price || ''), () => {
        const sc = AM.property.saleScan(re, st, asOf, months || 36, { price: price || (re.plan && +re.plan.sellPrice > 0 ? +re.plan.sellPrice : +re.marketPrice), usePending });
        for (const p of sc.points) { const s = AM.property.sellability(re, st, p.date); p.ok = s.status !== 'restricted'; p.status = s.status; }
        const ok = sc.points.filter((p) => p.ok);
        sc.bestOk = ok.length ? ok.reduce((a, b) => (b.tax < a.tax - 1 ? b : a)) : null;
        return sc;
      }),
      sell: (re) => S.memo('sell_' + re.id, () => AM.property.sellability(re, st, asOf)),
      memberName: (id) => { const m = st.members.find((x) => x.id === id); return m ? (m.name || AM.family.relLabel(m.relation)) : '—'; },
    };
  };

  // ---------- 그리기 ----------
  function renderTabs() {
    const nav = document.getElementById('tabs'); const cur = current();
    let hot = 0; try { hot = app.ctx().advice().all.filter((a) => a.priority >= 80).length; } catch (e) { hot = 0; }
    nav.innerHTML = String(join(TABS, ([k, l]) => html`<a href="#${k}" ${k === cur ? raw('aria-current="page"') : ''}>${l}${k === 'advice' && hot ? html`<span class="cnt" title="우선 확인할 조언">${hot}</span>` : ''}</a>`));
    const a = nav.querySelector('[aria-current]'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function renderHeader() {
    const st = S.get();
    const d = document.getElementById('asOf'); if (document.activeElement !== d) d.value = S.asOf();
    const sel = document.getElementById('viewMode');
    const opts = [['household', '우리 가구'], ['family', '가족 전체']].concat(st.members.map((m) => [m.id, (m.name || AM.family.relLabel(m.relation)) + ' 명의']));
    sel.innerHTML = String(join(opts, (o) => html`<option value="${o[0]}" ${o[0] === (st.settings.view || 'household') ? raw('selected') : ''}>${o[1]}</option>`));
    document.getElementById('usePending').checked = !!st.settings.usePending;
    document.getElementById('undoBtn').disabled = !S.canUndo();
    // 세법 기준일이 오래되면 알림
    const days = u.diffDays(AM.rules.meta.verifiedAt, u.today());
    const n = document.getElementById('notice');
    if (days > AM.rules.meta.staleAfterDays) {
      n.hidden = false;
      n.innerHTML = String(html`<div class="wrap"><b>세법 자료가 ${days}일 전 기준입니다.</b><span>그 사이 개정된 내용이 있을 수 있습니다. 세법 화면의 참고자료에서 최신 개정을 확인하세요.</span><a href="#law">세법 화면</a></div>`);
    } else n.hidden = true;
  }
  // 다시 그리는 도중 또 그리라는 요청(포커스가 빠지며 생기는 change 등)은 끝난 뒤 한 번 더 그린다
  let busy = false, again = false;
  function render() {
    if (busy) { again = true; return; }
    busy = true;
    try { draw(); } finally { busy = false; }
    if (again) { again = false; render(); }
  }
  function draw() {
    const name = current(); const v = app.views[name];
    const root = document.getElementById('view');
    // 입력 중이던 칸은 다시 그린 뒤 같은 칸에 포커스를 돌려준다
    const ae = document.activeElement; let keep = null;
    if (ae && ae !== root && root.contains(ae)) {
      keep = ae.id ? '#' + CSS.escape(ae.id) : ae.name ? `[name="${CSS.escape(ae.name)}"]` : null;
      ae.blur();
    }
    renderHeader(); renderTabs();
    if (!v) { root.innerHTML = '<section class="wrap sec"><p>화면을 찾지 못했습니다.</p></section>'; return; }
    const ctx = app.ctx();
    try {
      root.innerHTML = String(v.render(ctx));
      if (v.after) v.after(root, ctx);
    } catch (e) {
      console.error(e);
      root.innerHTML = String(html`<section class="wrap sec"><div class="callout bad"><b>이 화면을 그리는 중 오류가 났습니다.</b> ${e.message}<br><button type="button" class="ghost sm" data-act="reset-view">처음 화면으로</button></div></section>`);
    }
    ui.bindMoney(root);
    if (keep) { const el = root.querySelector(keep); if (el && el.focus) el.focus({ preventScroll: true }); }
  }
  app.render = render;

  // ---------- 이벤트 위임 ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const fn = app.acts[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  // change는 포커스가 다음 칸으로 옮겨 간 뒤에 처리해, 다시 그려도 사용자가 가려던 칸에 머문다
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-chg]'); if (!el) return;
    const fn = app.acts[el.dataset.chg]; if (fn) setTimeout(() => fn(el, e), 0);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); doUndo(); }
    if (e.key === 'Enter' && e.target.closest && e.target.closest('tr[data-act]')) { const tr = e.target.closest('tr[data-act]'); const fn = app.acts[tr.dataset.act]; if (fn) fn(tr, e); }
  });
  function doUndo() { const l = S.undo(); if (l) ui.toast(`되돌렸습니다: ${l}`, { action: { label: '다시 실행', run: () => S.redo() } }); else ui.toast('되돌릴 변경이 없습니다.'); }
  app.acts['reset-view'] = () => { app.sel = {}; app.go('home'); };

  // 변경 후 안내 + 되돌리기
  app.commit = function (mutator, label) {
    const ok = S.set(mutator, label);
    if (ok) ui.toast(`${label} 완료`, { action: { label: '되돌리기', run: doUndo } });
    return ok;
  };

  function initHeader() {
    document.getElementById('asOf').addEventListener('change', (e) => {
      const v = e.target.value; const today = u.today();
      S.set((d) => { d.settings.asOf = v && v !== today ? v : ''; }, '기준일 변경');
    });
    document.getElementById('viewMode').addEventListener('change', (e) => S.set((d) => { d.settings.view = e.target.value; }, '보기 변경'));
    document.getElementById('usePending').addEventListener('change', (e) => S.set((d) => { d.settings.usePending = e.target.checked; }, '미확정 세법 반영 변경'));
    document.getElementById('undoBtn').addEventListener('click', doUndo);
  }

  function boot() {
    S.init();
    initHeader();
    S.subscribe(() => render());
    window.addEventListener('hashchange', () => { app.sel.re = app.current() === 'realestate' ? app.sel.re : null; render(); window.scrollTo(0, 0); });
    render();
    // claude.ai 안에서는 계정 비공개 저장소에 저장(없으면 이 브라우저에만)
    S.connect((s) => { app.flags.remote = s; if (current() === 'data') render(); }, (msg) => ui.toast(msg, { ms: 9000, action: { label: '되돌리기', run: doUndo } }));
    if (AM.reb && AM.reb.autoRefresh) setTimeout(() => AM.reb.autoRefresh(), 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.AM = window.AM || {});
