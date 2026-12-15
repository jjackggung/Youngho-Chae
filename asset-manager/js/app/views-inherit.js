/* 상속: 상속개시일을 가정한 상속세, 날짜별 비교, 배우자 상속비율(1·2차 합계), 사전증여 합산. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, F = AM.family, I = AM.inherit;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};

  function render(c) {
    const st = c.st;
    if (!st.scenarios.length) return html`<section class="wrap sec"><h1>상속(가정)</h1>
      <div class="empty"><p>상속 시나리오가 없습니다. 누가, 언제 돌아가신다고 가정할지 정하면 그날 기준 상속세와 신고기한, 사전증여 합산, 배우자 상속비율에 따른 1·2차 상속세를 계산합니다.</p><button type="button" class="accent" data-act="sc-add">시나리오 만들기</button></div></section>`;
    const sc = st.scenarios.find((x) => x.id === app.sel.sc) || st.scenarios[0];
    const r = c.inherit(sc);
    const dec = F.byId(st.members, sc.decedentId);
    return html`<section class="wrap sec">
      <header class="row"><h1 style="margin:0">상속(가정)</h1><span class="spacer"></span><button type="button" class="ghost" data-act="sc-add">시나리오 추가</button></header>
      ${st.scenarios.length > 1 ? html`<div class="subtabs scroll" role="tablist">${join(st.scenarios, (x) => html`<button type="button" role="tab" aria-selected="${x.id === sc.id}" data-act="sc-pick" data-id="${x.id}">${x.name || '시나리오'}</button>`)}</div>` : ''}
      <div class="grid g2" style="margin-top:12px">
        <div class="panel">${editor(c, sc)}</div>
        <div class="panel">${r ? result(c, sc, r) : html`<p class="mute">피상속인과 상속개시일을 정하면 계산합니다.</p>`}</div>
      </div>
      ${r ? html`
      <div class="grid g2" style="margin-top:16px">
        <div class="panel"><header><h2>언제 상속이 일어나면</h2><span class="small mute">자산 증가율 반영</span></header>${dateCompare(c, sc)}</div>
        <div class="panel"><header><h2>배우자가 얼마를 받아야 할까</h2><span class="small mute">1차+2차 상속세 합계</span></header>${spouse(c, sc, r)}</div>
      </div>
      <div class="panel" style="margin-top:16px"><header><h2>사전증여 합산</h2><span class="small mute">상속인 10년, 손자녀 등 비상속인 5년</span></header>${prior(c, r)}</div>
      <div class="panel" style="margin-top:16px"><header><h2>${dec ? (dec.name || F.relLabel(dec.relation)) : ''} 명의 재산과 채무</h2><span class="small mute">${u.korDate(sc.date)} 시점 추정</span></header>${items(r)}</div>` : ''}
      <p class="small mute" style="margin-top:12px">상속세는 실제 상속 시점의 재산·평가액·세법으로 다시 계산해야 합니다. 이 화면은 계획용 추정입니다. 실제 상속이 일어나면 정부24 '안심상속 원스톱서비스'로 재산을 조회하세요.</p>
    </section>`;
  }

  function editor(c, sc) {
    const st = c.st; const opts = st.members.map((m) => [m.id, m.name || F.relLabel(m.relation)]);
    const dec = F.byId(st.members, sc.decedentId);
    const heirs = dec ? (sc.heirIds && sc.heirIds.length ? sc.heirIds : F.heirsOf(dec, st.members).map((m) => m.id)) : [];
    const age = dec && dec.birth ? u.age(dec.birth, sc.date) : null;
    const quick = [['지금', c.asOf], ['5년 뒤', u.addYears(c.asOf, 5)], ['10년 뒤', u.addYears(c.asOf, 10)], ['15년 뒤', u.addYears(c.asOf, 15)]];
    return html`<h2>가정</h2>
      <div class="form">
        <label class="f"><span>시나리오 이름</span><input value="${sc.name || ''}" data-chg="sc-set" data-k="name"></label>
        <label class="f"><span>피상속인(돌아가신다고 가정할 분)</span><select data-chg="sc-set" data-k="decedentId">${join(opts, (o) => html`<option value="${o[0]}" ${o[0] === sc.decedentId ? raw('selected') : ''}>${o[1]}</option>`)}</select></label>
        <label class="f full"><span>상속개시일 가정${age !== null ? ` (그때 만 ${age}세)` : ''}</span><input type="date" value="${sc.date}" data-chg="sc-set" data-k="date"></label>
        <div class="full row">${join(quick, (q) => html`<button type="button" class="ghost sm" data-act="sc-date" data-v="${q[1]}">${q[0]}</button>`)}</div>
        <label class="f"><span>평가 기준</span><select data-chg="sc-set" data-k="valuation"><option value="market" ${sc.valuation !== 'official' ? raw('selected') : ''}>시가(원칙)</option><option value="official" ${sc.valuation === 'official' ? raw('selected') : ''}>공시가격(시가 없는 경우)</option></select></label>
        <label class="f"><span>배우자 상속비율</span><select data-chg="sc-set" data-k="spouseShare">${join([['', '법정상속분'], ['0', '0%'], ['0.2', '20%'], ['0.3', '30%'], ['0.4', '40%'], ['0.5', '50%'], ['1', '전부(상한 적용)']], (o) => html`<option value="${o[0]}" ${String(sc.spouseShare === null || sc.spouseShare === undefined ? '' : sc.spouseShare) === o[0] ? raw('selected') : ''}>${o[1]}</option>`)}</select></label>
        <label class="f"><span>부동산 연 상승률(%)</span><input type="number" step="0.1" inputmode="decimal" value="${Math.round(((sc.growth || {}).realEstate || 0) * 1000) / 10}" data-chg="sc-set" data-k="growth.realEstate" data-pct></label>
        <label class="f"><span>금융자산 연 증가율(%)</span><input type="number" step="0.1" inputmode="decimal" value="${Math.round(((sc.growth || {}).financial || 0) * 1000) / 10}" data-chg="sc-set" data-k="growth.financial" data-pct></label>
        <label class="f"><span>장례비</span><input name="scFuneral" data-money value="${sc.funeral ? u.won(sc.funeral, { exact: true }).replace(/원$/, '') : ''}" data-chg="sc-set" data-k="funeral" data-money-k><span class="hint" data-hint-for="scFuneral">500만~1,000만원 공제</span></label>
        <label class="f"><span>봉안·자연장 비용</span><input name="scCharnel" data-money value="${sc.charnel ? u.won(sc.charnel, { exact: true }).replace(/원$/, '') : ''}" data-chg="sc-set" data-k="charnel" data-money-k><span class="hint" data-hint-for="scCharnel">500만원 한도 추가</span></label>
        <label class="f"><span>기타 공제(가업·영농 등)</span><input name="scOther" data-money value="${sc.otherDeduction ? u.won(sc.otherDeduction, { exact: true }).replace(/원$/, '') : ''}" data-chg="sc-set" data-k="otherDeduction" data-money-k><span class="hint" data-hint-for="scOther"></span></label>
        <label class="f chk full"><input type="checkbox" ${sc.cohabit && sc.cohabit.eligible ? raw('checked') : ''} data-chg="sc-set" data-k="cohabit.eligible" data-bool><span>동거주택 상속공제 요건 충족(10년 이상 동거·1세대1주택·무주택 자녀 상속)</span></label>
      </div>
      <p class="small" style="margin-top:10px">상속인: ${heirs.length ? join(heirs, (id, i) => html`${i ? ', ' : ''}<b>${c.memberName(id)}</b>`) : '없음'} <span class="mute">(민법 순위로 자동 판단)</span></p>
      <div class="row" style="margin-top:6px"><button type="button" class="danger sm" data-act="sc-del" data-id="${sc.id}">이 시나리오 삭제</button></div>`;
  }

  function result(c, sc, r) {
    const steps = [
      ['상속재산(시가 추정)', r.gross], ['채무·임대보증금', -r.debtTotal], ['장례비용', -r.funeral],
      ['사전증여재산 합산', r.priorValue], ['과세가액', r.taxable, true],
      [`${r.ded.dedAType}`, -r.ded.dedA], ['배우자 상속공제', -r.ded.spouseDed], ['금융재산 상속공제', -r.ded.finDed],
      ['동거주택 상속공제', -r.ded.cohabitDed], ['기타 공제', -r.ded.otherDed],
      r.ded.limited ? ['공제 종합한도 적용(초과분 제외)', r.ded.sum - r.ded.applied] : null,
      ['과세표준', r.base, true], [`산출세액(세율 ${u.pct(r.rate, 0)})`, r.calcTax], ['증여세액공제', -r.giftCredit], ['신고세액공제 3%', -r.reportCredit],
    ].filter((x) => x && (x[1] !== 0 || x[2]));
    return html`<h2>${u.korDate(sc.date)} 상속 시</h2>
      <p class="num" style="font-size:34px;font-weight:800;color:var(--accent);margin:0">${ui.won(r.payable)}</p>
      <p class="small mute">실효세율 ${u.pct(r.effective, 1)} · 신고·납부 기한 <b>${u.korDate(r.dueDate)}</b>${r.installment ? ' · 연부연납(최장 10년) 가능' : ''}</p>
      <table class="steps"><tbody>${join(steps, (s) => html`<tr ${s[2] ? raw('class="tot"') : ''}><td>${s[0]}</td><td class="n">${ui.won(s[1])}</td></tr>`)}<tr class="tot"><td>납부할 상속세</td><td class="n">${ui.won(r.payable)}</td></tr></tbody></table>
      ${r.spouseId ? html`<p class="small">배우자 공제: 실제 상속분 ${ui.won(r.ded.spouseActual)}, 법정상속분 한도 ${ui.won(r.ded.spouseLimit)}, 최소 5억·최대 30억. 신고기한 다음 날부터 9개월 안에 배우자 명의로 분할등기해야 인정됩니다.</p>` : ''}
      <h3 style="margin-top:12px">법정상속분</h3>
      <table><tbody>${join(r.shares, (s) => html`<tr><td>${c.memberName(s.memberId)}</td><td class="n">${u.pct(s.legal, 1)}</td><td class="n">${ui.won(Math.max(0, r.gross - r.debtTotal) * s.legal)}</td></tr>`)}</tbody></table>`;
  }

  function dateCompare(c, sc) {
    const rows = I.compareDates(c.st, sc, c.asOf, [0, 3, 5, 10, 15]).filter((x) => x.result);
    const main = c.inherit(sc);
    if (main && u.valid(sc.date) && !rows.some((x) => x.date === sc.date)) rows.push({ years: null, date: sc.date, result: main, mine: true });
    rows.sort((a, b) => u.cmp(a.date, b.date));
    return html`${ui.bars(rows.map((x) => ({ label: x.mine ? `가정한 날 (${u.korMonth(x.date)})` : `${x.years ? x.years + '년 뒤' : '지금'} (${x.date.slice(0, 4)})`, value: x.result.payable, cls: x.mine || u.cmp(x.date, sc.date) === 0 ? 'acc' : '', text: ui.ws(x.result.payable) })))}
      <p class="small mute" style="margin-top:8px">시간이 지나면 사전증여가 합산기간(10년)에서 빠지고, 자산은 가정한 증가율만큼 늘어납니다. 분홍 막대가 지금 가정한 날입니다.</p>`;
  }

  function spouse(c, sc, r) {
    if (!r.spouseId) return html`<p class="mute">배우자가 상속인이 아닌 시나리오입니다.</p>`;
    const sp = I.spouseSplit(c.st, sc, c.asOf); if (!sp) return '';
    const max = Math.max(...sp.steps.map((s) => s.total));
    return html`<div class="legend"><span><i style="background:var(--s1)"></i>1차 상속세</span><span><i style="background:var(--s2)"></i>2차(배우자 사망 시) 상속세</span></div>
      ${ui.bars(sp.steps.map((s) => ({ label: `배우자 ${u.pct(s.share, 0)}${Math.abs(s.share - sp.legalShare) < 1e-9 ? '(법정)' : ''}`, parts: [{ v: s.first, cls: '', title: '1차 ' + ui.won(s.first) }, { v: s.second, cls: 's2', title: '2차 ' + ui.won(s.second) }], text: ui.ws(s.total) })), { max })}
      <p style="margin-top:10px">합계가 가장 적은 비율은 <b class="accent">${u.pct(sp.best.share, 0)}</b>(1·2차 합계 ${ui.won(sp.best.total)})입니다.</p>
      <p class="small mute">2차 상속은 배우자 본인 재산 ${ui.ws(sp.ownNet)}에 상속받은 몫을 더하고, 자녀가 일괄공제 5억·금융재산공제로 상속한다고 단순 가정했습니다. 배우자의 나이·생활비·재산 증가를 함께 고려하세요.</p>`;
  }

  function prior(c, r) {
    if (!r.prior.length) return html`<p class="mute">피상속인이 한 증여 기록이 없습니다.</p>`;
    return html`<table class="stack"><thead><tr><th>증여일</th><th>받은 사람</th><th class="n">가액</th><th>합산</th><th>합산에서 빠지는 날</th></tr></thead><tbody>${join(r.prior, (p) => html`<tr>
      <td data-l="증여일" class="num">${u.korDate(p.date)}</td><td data-l="받은 사람">${c.memberName(p.recipientId)} <span class="small mute">${p.isHeir ? '상속인' : '비상속인'}</span></td>
      <td class="n" data-l="가액">${ui.won(p.value)}</td><td data-l="합산">${p.included ? ui.chip('cond', '합산됨') : ui.chip('ok', '합산 안 됨')}</td><td data-l="빠지는 날" class="num">${u.korDate(p.exitDate)}</td></tr>`)}</tbody></table>
      <p class="small mute">합산되는 증여는 증여 당시 가액으로 더하고, 그때 낸 증여세는 상속세에서 공제합니다.</p>`;
  }

  function items(r) {
    return html`<div class="grid g2"><div><h3>재산</h3><table><tbody>${join(r.items, (x) => html`<tr><td>${x.name}${x.share && x.share < 1 ? html` <span class="small mute">지분 ${u.pct(x.share, 0)}</span>` : ''}${x.financial ? html` <span class="chip line">금융</span>` : ''}</td><td class="n">${ui.won(x.value)}</td></tr>`)}</tbody></table></div>
      <div><h3>채무</h3>${r.debts.length ? html`<table><tbody>${join(r.debts, (x) => html`<tr><td>${x.name}</td><td class="n">${ui.won(x.value)}</td></tr>`)}</tbody></table>` : html`<p class="mute">없음</p>`}</div></div>`;
  }

  // ---------- 동작 ----------
  app.views.inheritance = { render };
  app.acts['sc-pick'] = (el) => { app.sel.sc = el.dataset.id; app.render(); };
  app.acts['sc-add'] = () => {
    const st = S.get();
    const elder = st.members.filter((m) => m.relation === 'parent' || m.relation === 'grandparent' || m.relation === 'parentInLaw').sort((a, b) => u.cmp(a.birth || '9999-01-01', b.birth || '9999-01-01'))[0]
      || st.members.find((m) => m.relation === 'self');
    const id = u.uid('sc');
    app.commit((d) => { d.scenarios.push({ id, name: `${elder ? (elder.name || F.relLabel(elder.relation)) : ''} 상속(가정)`, decedentId: elder ? elder.id : '', date: u.addYears(AM.store.asOf(), 5), valuation: 'market', growth: { realEstate: 0.02, financial: 0 }, spouseShare: null, heirIds: [], funeral: 1e7, charnel: 0, cohabit: { eligible: false }, otherDeduction: 0, extraAssets: [], extraDebts: [] }); }, '상속 시나리오 추가');
    app.sel.sc = id;
  };
  app.acts['sc-del'] = (el) => { app.commit((d) => { d.scenarios = d.scenarios.filter((x) => x.id !== el.dataset.id); }, '상속 시나리오 삭제'); app.sel.sc = null; };
  app.acts['sc-date'] = (el) => setField('date', el.dataset.v);
  app.acts['sc-set'] = (el) => {
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.hasAttribute('data-pct')) v = (+v || 0) / 100;
    if (el.hasAttribute('data-money-k')) { v = u.parseMoney(v); if (isNaN(v)) v = 0; }
    if (el.dataset.k === 'spouseShare') v = v === '' ? null : +v;
    if (el.dataset.k === 'date' && !u.valid(v)) return;
    setField(el.dataset.k, v);
  };
  function setField(k, v) {
    const st = S.get(); const sc = st.scenarios.find((x) => x.id === app.sel.sc) || st.scenarios[0]; if (!sc) return;
    app.sel.sc = sc.id;
    S.set((d) => { const x = d.scenarios.find((y) => y.id === sc.id); ui.setPath(x, k, v); if (k === 'decedentId') x.heirIds = []; }, '상속 가정 변경');
  }
})(window.AM = window.AM || {});
