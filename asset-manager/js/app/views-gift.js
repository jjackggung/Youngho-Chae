/* 증여: 수증자별 공제 사용·회복일, 증여 기록과 세금, 다음 증여 시뮬레이터. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, F = AM.family, G = AM.gift, C = AM.catalog;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};
  const CAT = AM.rules.gift.deductionLabel;

  function recipients(st) {
    const ids = new Set(st.gifts.map((g) => g.recipientId));
    for (const m of st.members) if (['child', 'grandchild', 'spouse', 'childSpouse'].includes(m.relation)) ids.add(m.id);
    return st.members.filter((m) => ids.has(m.id));
  }

  function render(c) {
    const st = c.st; const calc = c.giftCalc(); const stat = c.giftStatus();
    const gifts = st.gifts.slice().sort((a, b) => u.cmp(b.date, a.date));
    const recs = recipients(st);
    const sim = app.sel.sim || {};
    return html`<section class="wrap sec">
      <header class="row"><h1 style="margin:0">증여</h1><span class="spacer"></span><button type="button" class="accent" data-act="gift-add">증여 기록 추가</button></header>
      <p class="mute">증여재산공제는 받는 사람 기준 10년 합계입니다. 부모 두 분이 준 증여는 같은 사람이 준 것으로 합산하고, 공제는 증여일로부터 10년이 지나면 다시 생깁니다.</p>

      <h2 style="margin-top:20px">받는 사람별 공제 현황 <span class="mute small">(${u.korDate(c.asOf)} 기준)</span></h2>
      <div class="grid g3">${join(recs, (m) => recCard(c, m, stat.byRecipient[m.id]))}</div>

      <div class="panel" style="margin-top:20px" id="sim">
        <header><h2>다음 증여 계산기</h2><span class="small mute">기존 기록과 합산해 계산합니다</span></header>
        ${simForm(st, sim, c)}
        ${simResult(c, sim)}
      </div>

      <div class="panel" style="margin-top:20px">
        <header><h2>증여 기록</h2><span class="small mute">${gifts.length}건 · 행을 누르면 수정</span></header>
        ${gifts.length ? html`<div class="scroll"><table class="stack"><thead><tr><th>증여일</th><th>주는 사람 → 받는 사람</th><th class="n">증여가액</th><th class="n">합산 과세가액</th><th class="n">공제</th><th class="n">납부세액</th><th>신고</th><th>합산 끝</th></tr></thead>
        <tbody>${join(gifts, (g) => { const r = calc.byGift[g.id]; if (!r) return ''; return html`<tr class="click" tabindex="0" data-act="gift-edit" data-id="${g.id}">
          <td data-l="증여일" class="num">${u.korDate(g.date)}${u.cmp(g.date, c.asOf) > 0 ? html` ${ui.chip('info', '계획')}` : ''}</td>
          <td data-l="주고받은 사람">${c.memberName(g.donorId)} → <b>${c.memberName(g.recipientId)}</b><div class="small mute">${CAT[r.cat] || ''}${r.genSkip ? ' · 세대생략 할증' : ''}${r.aggregated.length ? ` · ${r.aggregated.length}건 합산` : ''}${(C.GIFT_ASSET[g.assetType] ? ' · ' + C.GIFT_ASSET[g.assetType] : '')}${+g.debt ? ' · 부담부' : ''}</div></td>
          <td class="n" data-l="증여가액">${ui.won(G.net(g))}</td><td class="n" data-l="과세가액">${ui.won(r.taxable)}</td><td class="n" data-l="공제">${ui.won(r.deduction + r.mbTotal)}</td>
          <td class="n" data-l="납부세액"><b>${ui.won(r.payable)}</b>${r.surcharge ? html`<div class="small mute">할증 ${ui.won(r.surcharge)}</div>` : ''}</td>
          <td data-l="신고">${g.reported === true ? ui.chip('ok', '신고함') : g.reported === false ? ui.chip('bad', '미신고') : html`<span class="small">기한 ${u.korDate(r.dueDate)}</span>`}</td>
          <td data-l="합산 끝" class="num">${u.korDate(r.dropOut)}</td></tr>`; })}</tbody></table></div>` : html`<p class="mute">증여 기록이 없습니다.</p>`}
        <p class="small mute">합산 끝: 이날부터 이 증여는 같은 사람의 10년 합산과 공제 한도에서 빠집니다(당일 증여도 안전하도록 하루를 더했습니다). 신고세액공제 3%는 기한 내 신고를 가정합니다.</p>
      </div>
    </section>`;
  }

  function recCard(c, m, s) {
    // 이 사람이 주로 받는 경로: 본인은 부모에게서, 그 밖에는 본인에게서 받는다고 보고 그 공제를 맨 앞에 둔다
    const self = c.st.members.find((x) => x.relation === 'self');
    const k = m.relation === 'self' ? { cat: 'ascendant' } : self ? F.kinship(self, m, c.st.members) : { cat: 'none' };
    const mainCat = ['spouse', 'ascendant', 'otherRelative', 'descendant'].includes(k.cat) ? k.cat : 'otherRelative';
    const all = s ? Object.values(s.cats) : [];
    const main = all.find((x) => x.cat === mainCat) || (() => { const lim = G.limitFor(mainCat, m, c.asOf); return { cat: mainCat, used: 0, limit: lim, remaining: lim, recoveries: [] }; })();
    const cats = [main].concat(all.filter((x) => x !== main && (x.used > 0 || x.recoveries.length)));
    return html`<div class="panel">
      <header><h3>${m.name || F.relLabel(m.relation)}</h3><span class="small mute">${m.birth ? `만 ${u.age(m.birth, c.asOf)}세` : ''}${F.isMinor(m, c.asOf) ? ' · 미성년' : ''}</span></header>
      ${join(cats, (x) => html`<div style="margin-bottom:10px">
        <div class="row small"><b>${CAT[x.cat] || x.cat}</b><span class="spacer"></span><span>남은 공제 <b class="accent">${ui.won(x.remaining)}</b> / ${ui.ws(x.limit)}</span></div>
        ${ui.bars([{ label: '사용', parts: [{ v: x.used, cls: '' }, { v: x.remaining, cls: 'ghost' }], text: ui.ws(x.used) }], { max: Math.max(x.limit, x.used) })}
        ${x.recoveries.length ? html`<div class="small">${join(x.recoveries, (r) => html`<div>${u.korDate(r.date)} <b>${ui.ws(r.amount)}</b> 회복</div>`)}</div>` : ''}
      </div>`)}
      ${s && s.adultDate ? html`<p class="small">성년(${u.korDate(s.adultDate)})부터 직계존속 공제 한도가 5천만원으로 늘어납니다.</p>` : ''}
      ${s && s.mbUsed ? html`<p class="small">혼인·출산 공제 ${ui.ws(s.mbUsed)} 사용(평생 1억)</p>` : ''}
      ${s && Object.values(s.groups).length ? html`<div class="small mute" style="margin-bottom:10px">${join(Object.values(s.groups), (g) => html`<div>${/^couple:/.test(g.key) ? g.key.slice(7).split('+').map((id) => c.memberName(id)).join('·') : c.memberName(g.donorId)}에게 받은 10년 합산 ${ui.ws(g.total)} · ${u.korDate(g.resetDate)}부터 다시 0</div>`)}</div>` : ''}
      <button type="button" class="ghost sm" data-act="gift-sim-for" data-id="${m.id}">이 사람에게 증여 계산</button>
    </div>`;
  }

  function simForm(st, sim, c) {
    const opts = st.members.map((m) => [m.id, m.name || F.relLabel(m.relation)]);
    const self = (st.members.find((m) => m.relation === 'self') || {}).id;
    const donor = sim.donorId || self;
    const pri = (m) => (['spouse', 'child', 'grandchild', 'childSpouse'].includes(m.relation) ? 0 : 1);
    const pref = st.members.filter((m) => m.id !== donor && m.alive !== false).sort((a, b) => pri(a) - pri(b));
    if (!sim.recipientId && pref[0]) sim.recipientId = pref[0].id;
    return html`<div class="form">
      <label class="f"><span>주는 사람</span><select id="simDonor" data-chg="gift-sim">${join(opts, (o) => html`<option value="${o[0]}" ${o[0] === (sim.donorId || self) ? raw('selected') : ''}>${o[1]}</option>`)}</select></label>
      <label class="f"><span>받는 사람</span><select id="simRec" data-chg="gift-sim">${join(opts, (o) => html`<option value="${o[0]}" ${o[0] === sim.recipientId ? raw('selected') : ''}>${o[1]}</option>`)}</select></label>
      <label class="f"><span>증여일</span><input type="date" id="simDate" value="${sim.date || c.asOf}" data-chg="gift-sim"></label>
      <label class="f"><span>증여가액</span><input id="simValue" name="simValue" data-money value="${sim.value ? u.won(sim.value, { exact: true }).replace(/원$/, '') : ''}" placeholder="예: 5천만, 3억" data-chg="gift-sim"><span class="hint" data-hint-for="simValue"></span></label>
      <label class="f"><span>인수 채무(부담부증여)</span><input id="simDebt" name="simDebt" data-money value="${sim.debt ? u.won(sim.debt, { exact: true }).replace(/원$/, '') : ''}" data-chg="gift-sim"><span class="hint" data-hint-for="simDebt"></span></label>
      <label class="f"><span>혼인·출산 공제 신청액</span><input id="simMB" name="simMB" data-money value="${sim.marriageBirth ? u.won(sim.marriageBirth, { exact: true }).replace(/원$/, '') : ''}" placeholder="최대 1억" data-chg="gift-sim"><span class="hint" data-hint-for="simMB">혼인신고 전후 2년·출생 후 2년 내</span></label>
    </div>`;
  }
  function simResult(c, sim) {
    if (!sim.recipientId || !(sim.value > 0)) return html`<p class="mute" style="margin-top:10px">받는 사람과 금액을 넣으면 세금, 합산되는 이전 증여, 세금 없이 줄 수 있는 최대 금액을 보여 줍니다.</p>`;
    const g = { donorId: sim.donorId, recipientId: sim.recipientId, date: sim.date || c.asOf, value: sim.value, debt: sim.debt || 0, marriageBirth: sim.marriageBirth || 0 };
    let r = null, max = null;
    try { r = G.simulate(c.st, g); max = G.maxTaxFree(c.st, Object.assign({}, g, { debt: 0 })); } catch (e) { console.error(e); }
    if (!r) return html`<p class="callout bad">계산할 수 없습니다.</p>`;
    return html`<div class="grid g2" style="margin-top:14px">
      <div><table class="steps"><tbody>
        <tr><td>증여가액(채무 제외)</td><td class="n">${ui.won(G.net(g))}</td></tr>
        ${r.aggregated.length ? html`<tr><td>10년 내 같은 사람 증여 합산 ${r.aggregated.length}건</td><td class="n">${ui.won(r.taxable - G.net(g))}</td></tr>` : ''}
        <tr><td>증여재산공제(${CAT[r.cat] || r.cat})</td><td class="n">${ui.won(-r.deduction)}</td></tr>
        ${r.mbTotal ? html`<tr><td>혼인·출산 공제</td><td class="n">${ui.won(-r.mbTotal)}</td></tr>` : ''}
        <tr><td>과세표준</td><td class="n">${ui.won(r.base)}</td></tr>
        <tr><td>산출세액(세율 ${u.pct(r.rate, 0)}${r.genSkip ? ', 세대생략 할증' : ''})</td><td class="n">${ui.won(r.calcTax)}</td></tr>
        ${r.priorCredit ? html`<tr><td>이미 낸 증여세 공제</td><td class="n">${ui.won(-r.priorCredit)}</td></tr>` : ''}
        <tr><td>신고세액공제 3%</td><td class="n">${ui.won(-r.reportCredit)}</td></tr>
        <tr class="tot"><td>납부할 증여세</td><td class="n accent">${ui.won(r.payable)}</td></tr>
      </tbody></table>
      <p class="small">신고기한 <b>${u.korDate(r.dueDate)}</b> · 이 증여가 10년 합산에서 빠지는 날 <b>${u.korDate(r.dropOut)}</b></p></div>
      <div>
        <p>이 날짜에 세금 없이 줄 수 있는 최대 금액(현금 가정): <b class="accent num" style="font-size:22px">${max !== null ? ui.won(max) : '—'}</b></p>
        <div class="row"><button type="button" class="sm" data-act="gift-sim-max">이 금액으로 바꾸기</button><button type="button" class="accent sm" data-act="gift-sim-save">증여 기록으로 저장</button></div>
        <p class="small mute" style="margin-top:8px">부동산을 증여하면 받는 사람이 취득세(3.5%, 조정대상지역 공시가 3억 이상 다주택자 증여 12%)를 냅니다. 부담부증여의 채무 부분은 증여자에게 양도소득세가 나옵니다.</p>
      </div>
    </div>`;
  }

  const gFields = (st) => {
    const opts = st.members.map((m) => [m.id, m.name || F.relLabel(m.relation)]);
    return [
      { name: 'date', label: '증여일', type: 'date' },
      { name: 'donorId', label: '주는 사람', type: 'select', options: opts },
      { name: 'recipientId', label: '받는 사람', type: 'select', options: opts },
      { name: 'assetType', label: '자산 종류', type: 'select', options: Object.entries(C.GIFT_ASSET) },
      { name: 'value', label: '증여재산가액(시가)', type: 'money' },
      { name: 'debt', label: '인수 채무(부담부증여)', type: 'money' },
      { name: 'marriageBirth', label: '혼인·출산 공제 신청액', type: 'money', hint: '최대 1억(평생)' },
      { name: 'appraisalFee', label: '감정평가 수수료', type: 'money', hint: '500만원까지 공제' },
      { name: 'reported', label: '신고 여부', type: 'select', options: [['', '모름·예정'], ['true', '신고함'], ['false', '신고 안 함']] },
      { name: 'relationOverride', label: '관계 구분 직접 지정', type: 'select', options: [['', '자동']].concat(Object.entries(CAT)) },
      { name: 'memo', label: '메모', type: 'textarea', full: true },
    ];
  };
  function edit(id, preset) {
    const st = S.get(); const fields = gFields(st);
    const self = (st.members.find((m) => m.relation === 'self') || {}).id;
    const base = id ? st.gifts.find((x) => x.id === id) : Object.assign({ id: u.uid('g'), date: AM.store.asOf(), donorId: self, assetType: 'cash', reported: '' }, preset || {});
    const view = Object.assign({}, base, { reported: base.reported === true ? 'true' : base.reported === false ? 'false' : '' });
    const actions = [{ label: '취소', kind: 'ghost' }];
    if (id) actions.unshift({ label: '삭제', kind: 'danger', onClick: () => { app.commit((d) => { d.gifts = d.gifts.filter((x) => x.id !== id); }, '증여 기록 삭제'); } });
    actions.push({ label: '저장', kind: 'accent', onClick: (dlg) => {
      const v = ui.read(dlg, fields, JSON.parse(JSON.stringify(base)));
      v.reported = v.reported === 'true' ? true : v.reported === 'false' ? false : null;
      if (!v.relationOverride) delete v.relationOverride;
      if (!u.valid(v.date)) { ui.toast('증여일을 입력하세요.'); return false; }
      if (v.donorId === v.recipientId) { ui.toast('주는 사람과 받는 사람이 같습니다.'); return false; }
      if (!(v.value > 0)) { ui.toast('증여가액을 입력하세요.'); return false; }
      app.commit((d) => { const i = d.gifts.findIndex((x) => x.id === v.id); if (i >= 0) d.gifts[i] = v; else d.gifts.push(v); }, id ? '증여 기록 수정' : '증여 기록 추가');
    } });
    ui.modal({ title: id ? '증여 기록 수정' : '증여 기록 추가', body: html`${ui.form(fields, view)}<p class="small mute" style="margin-top:10px">부동산은 증여일 전 6개월~후 3개월의 유사 매매사례가(아파트)나 감정가가 시가입니다. 가족이 아닌 사람은 가족·데이터 화면에서 '타인'으로 추가하세요.</p>`, actions });
  }

  app.views.gifts = { render };
  app.acts['gift-add'] = () => edit(null);
  app.acts['gift-edit'] = (el) => edit(el.dataset.id);
  app.acts['gift-sim'] = () => {
    const v = (id) => document.getElementById(id);
    const num = (id) => { const n = u.parseMoney(v(id).value); return isNaN(n) ? 0 : n; };
    app.sel.sim = { donorId: v('simDonor').value, recipientId: v('simRec').value, date: v('simDate').value, value: num('simValue'), debt: num('simDebt'), marriageBirth: num('simMB') };
    app.render();
    const el = document.getElementById('sim'); if (el) el.scrollIntoView({ block: 'nearest' });
  };
  app.acts['gift-sim-for'] = (el) => {
    const self = (S.get().members.find((m) => m.relation === 'self') || {}).id;
    const ms = S.get().members; const rid = el.dataset.id;
    const sim = Object.assign({ donorId: self, date: AM.store.asOf(), value: 5e7 }, app.sel.sim || {}, { recipientId: rid });
    if (sim.donorId === rid) { const p = ms.find((m) => m.relation === 'parent' && m.alive !== false) || ms.find((m) => m.id !== rid && m.alive !== false); sim.donorId = p ? p.id : sim.donorId; }
    app.sel.sim = sim;
    app.render(); const s = document.getElementById('sim'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  app.acts['gift-sim-max'] = () => {
    const sim = app.sel.sim || {}; const c = app.ctx();
    const max = G.maxTaxFree(c.st, { donorId: sim.donorId, recipientId: sim.recipientId, date: sim.date || c.asOf, value: sim.value, marriageBirth: sim.marriageBirth || 0 });
    app.sel.sim = Object.assign({}, sim, { value: max, debt: 0 }); app.render();
  };
  app.acts['gift-sim-save'] = () => {
    const sim = app.sel.sim || {};
    edit(null, { donorId: sim.donorId, recipientId: sim.recipientId, date: sim.date, value: sim.value, debt: sim.debt, marriageBirth: sim.marriageBirth });
  };
})(window.AM = window.AM || {});
