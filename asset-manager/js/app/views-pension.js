/* 연금: 퇴직연금(DB·DC·IRP)과 개인연금(연금저축·연금보험).
 * 올해 세액공제(12월 31일 마감), 계좌 목록, 사람별 수령 계획과 해마다 내는 세금, 퇴직금 받는 방법 비교, 연금보험 비과세 점검. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, PN = AM.pension, R = AM.rules;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};
  const LOC = () => 1 + R.pension.local;
  const INCOME_KIND = [['wage', '근로소득만(총급여)'], ['global', '사업·연금 등 종합소득(종합소득금액)']];
  const credKind = (k) => !!(PN.KIND[k] && PN.KIND[k].credit);

  function render(c) {
    const st = c.st; const y = u.year(c.asOf);
    const sum = c.pension();
    const accts = PN.list(st);
    const inScope = (id) => c.ids.includes(id);
    const mine = accts.filter((p) => inScope(p.ownerId));
    const people = PN.creditPeople(st, c.ids, y, true);
    const daysLeft = u.diffDays(c.asOf, `${y}-12-31`);
    const owners = Array.from(new Set(mine.map((p) => p.ownerId))).map((id) => st.members.find((m) => m.id === id)).filter((m) => m && m.alive !== false);
    const who = owners.find((m) => m.id === app.sel.pnWho) || owners.find((m) => m.relation === 'self') || owners[0] || null;
    const next = sum.nextEligible;
    const fss = R.sources['fss-pension'];
    return html`<section class="wrap sec">
      <header class="row"><h1 style="margin:0">연금</h1><span class="spacer"></span><button type="button" class="accent" data-act="pn-add">연금 추가</button></header>
      <p class="mute" style="max-width:74ch">퇴직연금(DB·DC·IRP)과 개인연금(연금저축·연금보험)을 모아 올해 세액공제, 퇴직소득세, 연금을 받을 때 내는 세금을 계산합니다. 가입한 연금은 <a href="${fss.u}" rel="noopener" target="_blank">금융감독원 통합연금포털</a>에서 한 번에 확인할 수 있습니다.</p>
      <div class="kpis" style="margin:12px 0 4px">
        <div class="kpi"><p class="k">연금 자산(${c.scope})</p><p class="v num">${ui.ws(sum.total)}</p><p class="d">개인연금 ${ui.ws(sum.byGroup['개인연금'])} · 퇴직연금 ${ui.ws(sum.byGroup['퇴직연금'])}</p></div>
        <div class="kpi"><p class="k">${y}년 세액공제 환급(예상)</p><p class="v num">${ui.ws(sum.credit)}</p><p class="d">지방소득세 포함 · 올해 납입분</p></div>
        <div class="kpi ${sum.fill > 0 && daysLeft >= 0 ? 'hot' : ''}"><p class="k">남은 한도를 채우면 더 받는 환급</p><p class="v num">${ui.ws(sum.fill)}</p><p class="d">${daysLeft >= 0 ? `12월 31일 입금분까지 · D-${daysLeft}` : '올해 납입 기한이 지났습니다'}</p></div>
        <div class="kpi"><p class="k">다음 연금 수령 가능</p><p class="v num">${next ? u.korDate(next.date) : '—'}</p><p class="d">${next ? `${c.memberName(next.ownerId)} · ${(accts.find((p) => p.id === next.id) || {}).name || ''}` : '55세·가입 5년 기준'}</p></div>
      </div>

      ${creditPanel(c, people, y, daysLeft)}
      ${accountsPanel(c, accts, y)}
      ${planPanel(c, owners, who)}
      ${retirePanel(c, mine)}
      <div class="grid g2" style="margin-top:16px">
        ${insurancePanel(c, mine)}
        ${notesPanel(c)}
      </div>
    </section>`;
  }

  // ---------- 올해 세액공제 ----------
  function creditPanel(c, people, y, daysLeft) {
    const lim = R.pension.credit;
    if (!people.length) return html`<div class="panel" style="margin-top:16px"><header><h2>${y}년 연금계좌 세액공제</h2></header><p class="mute" style="margin:0">연금저축·IRP·DC형 계좌를 넣거나 가족의 소득을 넣으면 사람별 남은 한도와 환급액을 계산합니다.</p></div>`;
    return html`<div class="panel" style="margin-top:16px">
      <header><h2>${y}년 연금계좌 세액공제</h2><span class="small mute">연금저축 ${ui.ws(lim.savingsLimit)} + IRP·DC 추가납입 합계 ${ui.ws(lim.totalLimit)}${daysLeft >= 0 ? ` · 12월 31일 입금분까지(D-${daysLeft})` : ''}</span></header>
      <div class="legend"><span><i style="background:var(--s1)"></i>연금저축</span><span><i style="background:var(--s2)"></i>IRP·DC 추가납입</span><span><i class="ghost"></i>남은 한도</span>${people.some((m) => PN.credit(c.st, m.id, y).isaExtra > 0) ? html`<span><i style="background:var(--accent)"></i>ISA 전환 추가 한도</span>` : ''}</div>
      <div class="grid g2">${join(people, (m) => creditCard(c, m, y))}</div>
      ${c.usePending ? '' : html`<p class="small mute" style="margin:10px 0 0">청년(만 15~34세) IRP 공제율 15% 일원화는 2027년 납입분부터 적용하자는 정부안입니다. 화면 위 '미확정 세법도 반영'을 켜면 계산에 넣습니다.</p>`}
    </div>`;
  }
  function creditCard(c, m, y) {
    const cr = PN.credit(c.st, m.id, y, { usePending: c.usePending });
    const L = LOC(); const lim = R.pension.credit;
    const rows = [{ label: `${ui.ws(lim.totalLimit)} 한도`, parts: [{ v: cr.eligSavings, cls: '', title: `연금저축 ${u.won(cr.eligSavings)}` }, { v: cr.eligRetire, cls: 's2', title: `IRP·DC ${u.won(cr.eligRetire)}` }, { v: cr.roomTotal, cls: 'ghost', title: `남은 한도 ${u.won(cr.roomTotal)}` }], text: `${ui.ws(cr.eligSavings + cr.eligRetire)} / ${ui.ws(lim.totalLimit)}` }];
    if (cr.isaExtra > 0) rows.push({ label: 'ISA 전환 추가', parts: [{ v: cr.isaExtra, cls: 'acc' }], text: ui.ws(cr.isaExtra) });
    return html`<div class="pn-card">
      <div class="row"><b>${c.memberName(m.id)}</b>${ui.chip(cr.rate >= lim.high ? 'ok' : 'line', `공제율 ${u.pct(cr.rate * L, 1)}`, cr.rateBasis)}${cr.youth ? ui.chip('cond', `청년 IRP ${u.pct(cr.rateRetire * L, 1)}(정부안)`) : ''}<span class="spacer"></span><button type="button" class="link" data-act="pn-income" data-id="${m.id}">소득 ${cr.rateKnown ? '고치기' : '넣기'}</button></div>
      ${ui.bars(rows, { max: lim.totalLimit })}
      <p style="margin:0">올해 낸 돈 연금저축 <b>${u.won(cr.savings)}</b>, IRP·DC <b>${u.won(cr.retire)}</b> → 공제 대상 ${u.won(cr.eligible)}, 환급 <b class="accent">${u.won(cr.credit)}</b></p>
      ${cr.roomTotal > 0 ? html`<p class="small" style="margin:0">남은 한도 ${u.won(cr.roomTotal)}(연금저축은 ${u.won(cr.roomSavings)}까지)를 채우면 <b class="accent">${u.won(cr.fillRefund)}</b> 더 돌려받습니다.</p>` : html`<p class="small" style="margin:0">올해 한도를 다 채웠습니다.</p>`}
      ${cr.lost > 1e4 ? html`<p class="callout warn small" style="margin:0">연금 공제 전 결정세액(${u.won(cr.taxBefore)})이 모자라 ${u.won(cr.lost)}는 공제받지 못합니다. 남는 만큼은 세금을 더 내는 가족의 계좌로 넣는 편이 낫습니다.</p>` : ''}
      ${cr.over > 1e4 ? html`<p class="small mute" style="margin:0">한도를 넘겨 낸 ${u.won(cr.over)}는 다음 해 이후 납입액으로 전환 신청하면 그 해에 공제받을 수 있습니다.</p>` : ''}
      ${cr.rateKnown ? '' : html`<p class="small mute" style="margin:0">소득을 넣지 않아 낮은 공제율로 계산했습니다.</p>`}
    </div>`;
  }

  // ---------- 계좌 목록 ----------
  function startText(c, p) {
    const m = c.st.members.find((x) => x.id === p.ownerId); const pl = PN.planOf(p);
    if ((p.kind === 'db' || p.kind === 'dc') && pl.lump) return '퇴직 때 일시금';
    if (!m || !m.birth) return '생년월일 필요';
    const sim = c.pensionSim(p.ownerId); const b = sim && sim.buckets.find((x) => x.id === p.id);
    if (!b || b.skipped) return b && b.skipped !== 'lump' ? '퇴직일 필요' : '—';
    const age = b.startYear - u.year(m.birth);
    return `${b.startYear}년(${age}세)부터 ${pl.lifetime ? '종신' : pl.years + '년'}`;
  }
  function statusChips(c, p) {
    const m = c.st.members.find((x) => x.id === p.ownerId);
    if (p.kind === 'annuity') {
      const chk = PN.insuranceCheck(p, m, c.asOf);
      return chk.status === 'ok' ? ui.chip('ok', '이자 비과세') : chk.status === 'fail' ? ui.chip('bad', '비과세 요건 미충족') : ui.chip('cond', chk.keepDate ? `${u.korDate(chk.keepDate)}까지 유지` : '가입일 필요');
    }
    if (p.kind === 'db' || p.kind === 'dc') {
      const r = p.retire || {};
      return u.valid(r.date) ? (u.cmp(r.date, c.asOf) > 0 ? ui.chip('line', `퇴직 ${u.korDate(r.date)}`) : ui.chip('cond', '퇴직일 지남 — IRP로 옮겼는지 확인')) : ui.chip('cond', '퇴직 예정일 필요');
    }
    const e = PN.eligibleDate(p, m);
    if (!e) return ui.chip('cond', '생년월일 필요');
    return u.cmp(e, c.asOf) <= 0 ? ui.chip('ok', '연금 수령 가능') : ui.chip('line', `${u.korDate(e)}부터 수령 가능`);
  }
  function accountsPanel(c, accts, y) {
    const inScope = (id) => c.ids.includes(id);
    const sorted = accts.slice().sort((a, b) => (inScope(b.ownerId) - inScope(a.ownerId)) || String(a.ownerId).localeCompare(String(b.ownerId)));
    return html`<div class="panel" style="margin-top:16px">
      <header><h2>연금 계좌</h2><span class="small mute">${c.scope} ${u.won(u.sum(accts.filter((p) => inScope(p.ownerId)), (p) => +p.value || 0))}</span></header>
      ${accts.length ? html`<table class="stack"><thead><tr><th>이름</th><th>종류</th><th>명의</th><th class="n">평가액</th><th class="n">${y}년 납입</th><th>받는 계획</th><th>상태</th></tr></thead>
        <tbody>${join(sorted, (p) => html`<tr class="click" tabindex="0" data-act="pn-edit" data-id="${p.id}" data-pn="${p.id}" style="${inScope(p.ownerId) ? '' : 'opacity:.6'}">
          <td data-l="이름"><b>${p.name || PN.KIND[p.kind].label}</b>${p.memo ? html`<div class="small mute">${p.memo}</div>` : ''}</td>
          <td data-l="종류">${PN.KIND[p.kind].label}${p.subtype && PN.SUBTYPE[p.subtype] && p.kind === 'savings' ? html` <span class="small mute">${PN.SUBTYPE[p.subtype]}</span>` : ''}</td>
          <td data-l="명의">${c.memberName(p.ownerId)}</td>
          <td class="n" data-l="${p.kind === 'db' ? '퇴직금 추계액' : '평가액'}">${u.won(+p.value || 0)}</td>
          <td class="n" data-l="${y}년 납입">${credKind(p.kind) ? u.won(+(p.contrib || {})[y] || 0) : '—'}</td>
          <td data-l="받는 계획">${startText(c, p)}</td>
          <td data-l="상태">${statusChips(c, p)}</td></tr>`)}</tbody></table>`
        : html`<div class="empty">연금 계좌가 없습니다. <button type="button" class="link" data-act="pn-add">연금 추가</button><br><span class="small">금융자산에 넣어 두었던 연금저축·IRP는 이 화면으로 자동으로 옮겨 옵니다.</span></div>`}
    </div>`;
  }

  // ---------- 수령 계획 ----------
  function planPanel(c, owners, who) {
    if (!owners.length) return '';
    const sim = who ? c.pensionSim(who.id) : null;
    const rows = sim ? sim.rows : [];
    const t = sim ? sim.totals : null;
    const first = rows.find((r) => r.gross > 0);
    const last = rows.slice().reverse().find((r) => r.gross > 0);
    const warn = sim ? sim.warnings : [];
    const sep = warn.find((w) => w.kind === 'sep'); const lim = warn.find((w) => w.kind === 'limit');
    const skips = warn.filter((w) => w.kind === 'skip');
    return html`<div class="panel" style="margin-top:16px">
      <header><h2>연금 받는 계획과 세금</h2>${owners.length > 1 ? html`<div class="seg" role="group" aria-label="사람">${join(owners, (m) => html`<button type="button" aria-pressed="${who && m.id === who.id}" data-act="pn-who" data-id="${m.id}">${c.memberName(m.id)}</button>`)}</div>` : html`<span class="small mute">${c.memberName(who.id)}</span>`}</header>
      ${who && !who.birth ? html`<p class="callout warn">생년월일이 있어야 언제부터 얼마를 받는지 계산할 수 있습니다. <a href="#data">가족·데이터</a>에서 넣으세요.</p>` : ''}
      ${rows.length ? html`
        <dl class="kv pn-sum"><dt>받는 기간</dt><dd>${first ? `${first.year}~${last.year}년(${first.age}~${last.age}세)` : '—'}</dd>
          <dt>받는 돈 합계(세전, 물가 미반영)</dt><dd>${u.won(t.gross)}</dd>
          <dt>세금 합계</dt><dd>${u.won(t.tax)} · 실효세율 ${u.pct(t.eff, 1)}</dd></dl>
        <div class="legend"><span><i style="background:var(--s1)"></i>받는 돈(세전)</span><span><i style="background:var(--s2)"></i>그중 1,500만원 기준에 드는 돈(세액공제 원금·수익)</span><span><i class="dash"></i>연 1,500만원</span></div>
        <div id="pnChart" style="height:260px"></div>` : ''}
      ${sep ? html`<p class="callout warn">${sep.years.length}개 연도(${sep.years[0]}~${sep.years[sep.years.length - 1]}년 중)에 사적연금이 연 1,500만원을 넘습니다. 그 해에는 16.5% 분리과세와 종합과세 중 골라야 하며, 16.5%를 고르면 3.3~5.5%보다 최대 <b>${u.won(sep.extra)}</b> 더 냅니다. 계좌별 수령 기간을 늘리거나 시작 시기를 나눠 보세요.</p>` : ''}
      ${lim ? html`<p class="callout bad">${lim.years.slice(0, 6).join('·')}${lim.years.length > 6 ? ' 등' : ''}년 인출 중 ${u.won(lim.amount)}가 연금수령한도를 넘어 연금외수령으로 과세됩니다(퇴직금 부분 100%, 그 밖에는 16.5%). 수령 기간을 늘리면 한도 안으로 들어옵니다.</p>` : ''}
      ${join(skips, (w) => html`<p class="callout">${w.name}: ${w.text}. <button type="button" class="link" data-act="pn-edit" data-id="${w.id}">고치기</button></p>`)}
      ${rows.length ? html`<details style="margin-top:10px"><summary>연도별 표 보기</summary><div class="scroll"><table class="pn-tbl"><thead><tr><th>연도</th><th class="n">나이</th><th class="n">받는 돈</th><th class="n">1,500만 기준</th><th class="n">연금소득세</th><th class="n">퇴직소득세</th><th class="n">그 밖의 세금</th><th class="n">세금 합계</th><th>메모</th></tr></thead>
        <tbody>${join(rows, (r) => html`<tr><td class="num">${r.year}</td><td class="n">${r.age === null ? '—' : r.age}</td><td class="n">${ui.ws(r.gross)}</td><td class="n">${r.penBase > 0 ? ui.ws(r.penBase) : '—'}</td><td class="n">${ui.ws(r.penTax)}</td><td class="n">${ui.ws(r.retTax)}</td><td class="n">${ui.ws(r.otherTax + r.insTax + r.lumpTax)}</td><td class="n"><b>${ui.ws(r.tax)}</b></td>
          <td>${r.sep ? ui.chip('cond', '1,500만 초과') : ''}${r.overLimit > 1 ? ui.chip('bad', '한도 초과') : ''}${r.events.length ? html`<span class="small">${r.events.join(' · ')}</span>` : ''}</td></tr>`)}</tbody></table></div></details>` : ''}
      <p class="small mute" style="margin:10px 0 0">해마다 초에 같은 금액(계좌별 수익률 반영)을 받는다고 가정했습니다. 국민연금 등 공적연금과 다른 소득은 넣지 않았고, 종신형은 ${R.pension.lifeExpectancy}세까지 받는다고 계산합니다. 계좌를 눌러 받는 나이·기간·수익률을 바꾸면 바로 다시 계산합니다.</p>
    </div>`;
  }

  // ---------- 퇴직금 받는 방법 비교 ----------
  function retireCases(c, mine) {
    const out = [];
    for (const p of mine) {
      const m = c.st.members.find((x) => x.id === p.ownerId); if (!m || m.alive === false) continue;
      const pl = PN.planOf(p); const by = m.birth ? u.year(m.birth) : null;
      if ((p.kind === 'db' || p.kind === 'dc') && p.retire && u.valid(p.retire.date) && u.cmp(p.retire.date, c.asOf) > 0) {
        const amount = PN.retireAmount(p, c.asOf); const svc = PN.serviceYears(p.retire.hire || p.joinDate, p.retire.date) || 1;
        const from = Math.max(u.year(p.retire.date), by ? by + pl.startAge : 0);
        out.push({ p, m, amount, svc, when: `${u.korDate(p.retire.date)} 퇴직 예정`, opt: PN.retireOptions(amount, svc, from) });
      } else if (p.kind === 'irp' && +p.retirement > 0 && +p.retirementTax > 0) {
        const from = Math.max(u.year(c.asOf), by ? by + pl.startAge : 0);
        out.push({ p, m, amount: +p.retirement, svc: null, when: 'IRP에 옮겨 둔 퇴직금', opt: PN.retireOptions(+p.retirement, 0, from, { retTax: +p.retirementTax }) });
      }
    }
    return out;
  }
  function retirePanel(c, mine) {
    const cases = retireCases(c, mine); if (!cases.length) return '';
    return html`<div class="panel" style="margin-top:16px">
      <header><h2>퇴직금 받는 방법 비교</h2><span class="small mute">일시금 vs IRP로 옮겨 연금으로 · 퇴직소득세(지방세 포함)</span></header>
      <div class="grid g2">${join(cases, (x) => {
        const max = x.opt.lump || 1;
        const rows = [{ label: '일시금', parts: [{ v: x.opt.lump, cls: 's2' }], text: ui.ws(x.opt.lump) }].concat(x.opt.options.map((o) => ({ label: `${o.years}년 연금`, value: o.tax, text: html`${ui.ws(o.tax)} <span class="small mute">−${ui.ws(o.saving)}</span>` })));
        const t = x.opt.tax;
        return html`<div class="pn-card">
          <div class="row"><b>${x.p.name || PN.KIND[x.p.kind].label}</b><span class="small mute">${c.memberName(x.p.ownerId)} · ${x.when}</span></div>
          <dl class="kv"><dt>예상 퇴직급여</dt><dd>${u.won(x.amount)}</dd>${x.svc ? html`<dt>근속연수</dt><dd>${x.svc}년</dd><dt>근속연수공제 · 환산급여</dt><dd>${ui.ws(t.serviceDed)} · ${ui.ws(t.converted)}</dd>` : ''}<dt>일시금 퇴직소득세</dt><dd>${u.won(x.opt.lump)}${x.amount > 0 ? ` (${u.pct(x.opt.lump / x.amount, 1)})` : ''}</dd></dl>
          ${ui.bars(rows, { max })}
          <p class="small mute" style="margin:0">연금으로 받으면 실제 수령 10년차까지 퇴직소득세의 70%, 11~20년차 60%, 21년차부터 50%만 냅니다(운용수익 0, 같은 금액씩 받는다고 가정). ${x.p.kind === 'db' ? '추계액은 월평균 임금 × 근속연수로 계산했습니다.' : ''}</p>
        </div>`;
      })}</div>
    </div>`;
  }

  // ---------- 연금보험 비과세 ----------
  function insurancePanel(c, mine) {
    const list = mine.filter((p) => p.kind === 'annuity');
    if (!list.length) return html`<div class="panel"><h3>연금보험 이자 비과세</h3><p class="small mute" style="margin:0">세액공제를 받지 않는 연금보험(저축성 보험)은 10년 이상 유지하고 납입 요건을 채우면 이자(보험차익)에 세금이 없습니다. 연금보험을 넣으면 요건을 하나씩 점검합니다.</p></div>`;
    return html`<div class="panel"><h3>연금보험 이자 비과세 점검</h3>${join(list, (p) => {
      const m = c.st.members.find((x) => x.id === p.ownerId);
      const chk = PN.insuranceCheck(p, m, c.asOf);
      return html`<div class="pn-check"><div class="row"><b>${p.name || '연금보험'}</b><span class="small mute">${c.memberName(p.ownerId)} · ${PN.PAY[chk.pay] || ''}</span><span class="spacer"></span>${chk.status === 'ok' ? ui.chip('ok', '요건 충족') : chk.status === 'fail' ? ui.chip('bad', '요건 미충족') : ui.chip('cond', '유지 중')}</div>
        <ul class="list-plain">${join(chk.items, (it) => html`<li>${it.ok === true ? ui.chip('ok', '충족') : it.ok === false ? ui.chip('bad', '미충족') : ui.chip('cond', it.wait === 'keep' ? '유지 중' : '입력 필요')} ${it.text}</li>`)}</ul></div>`;
    })}</div>`;
  }

  // ---------- 알아 두면 좋은 것 ----------
  function notesPanel(c) {
    const pend = R.pending.filter((p) => p.area === '연금');
    return html`<div class="panel"><h3>알아 두면 좋은 것</h3>
      <ul class="list-plain small">
        <li><b>건강보험료</b> — ${R.pension.health}</li>
        <li><b>부득이한 인출</b> — 본인·부양가족의 6개월 이상 요양(의료비), 천재지변, 개인회생·파산, 사망·해외 이주 등은 55세 전이라도 3.3~5.5%(퇴직금 부분은 퇴직소득세 70%)로 찾을 수 있고 1,500만원 기준에도 넣지 않습니다. 사유가 생긴 날부터 6개월 안에 신청합니다.</li>
        <li><b>중도 해지</b> — 55세 전에 찾거나 연금수령한도를 넘겨 찾으면 세액공제 받은 원금과 수익에 16.5%, 퇴직금 부분은 경감 없이 퇴직소득세를 냅니다. 급하면 일부 인출보다 연금계좌 담보대출을 먼저 알아보세요.</li>
        <li><b>상속</b> — 연금계좌는 배우자만 승계해 연금으로 이어 받을 수 있습니다(사망한 달 말일부터 6개월 안). 계좌 평가액은 상속재산에 들어갑니다.</li>
      </ul>
      ${pend.length ? html`<h3 style="margin-top:12px">바뀔 수 있는 연금 제도</h3><ul class="list-plain small">${join(pend, (p) => html`<li>${ui.statusChip(p.status)} <b>${p.title}</b>${p.effective ? html` <span class="mute">(${u.korDate(p.effective)}~)</span>` : ''}</li>`)}</ul><p class="small" style="margin:6px 0 0"><a href="#law">세법 화면에서 자세히</a></p>` : ''}
    </div>`;
  }

  // ---------- 차트·강조 ----------
  function after(root, c) {
    const el = root.querySelector('#pnChart');
    const owners = Array.from(new Set(PN.list(c.st).filter((p) => c.ids.includes(p.ownerId)).map((p) => p.ownerId))).map((id) => c.st.members.find((m) => m.id === id)).filter((m) => m && m.alive !== false);
    const who = owners.find((m) => m.id === app.sel.pnWho) || owners.find((m) => m.relation === 'self') || owners[0];
    if (el && who) {
      const sim = c.pensionSim(who.id); const rows = sim ? sim.rows : [];
      if (rows.length) {
        const x = (r) => `${r.year}-01-01`;
        const sepRow = rows.find((r) => r.sep);
        const cap = R.pension.separateLimit;
        ui.lineChart(el, {
          height: 260, yMin: 0, label: `${c.memberName(who.id)} 연금 수령 계획`,
          series: [
            { name: '받는 돈', color: 'var(--s1)', points: rows.map((r) => ({ x: x(r), y: r.gross })) },
            { name: '1,500만 기준', color: 'var(--s2)', points: rows.map((r) => ({ x: x(r), y: r.penBase })) },
            { name: '연 1,500만원', color: 'var(--mute)', dash: true, points: [{ x: x(rows[0]), y: cap }, { x: x(rows[rows.length - 1]), y: cap }] },
          ],
          marks: sepRow ? [{ x: x(sepRow), y: sepRow.penBase, accent: true }] : [],
          tip: (d) => { const r = rows.find((q) => x(q) === d); return r ? [`${r.year}년 · ${r.age}세`, `받는 돈 ${u.won(r.gross)}`, `1,500만 기준 ${u.won(r.penBase)}`, `세금 ${u.won(r.tax)}`] : [u.korDate(d)]; },
        });
      }
    }
    // 조언·일정에서 넘어온 계좌를 잠깐 강조
    if (app.sel.pn) {
      const tr = root.querySelector(`[data-pn="${CSS.escape(app.sel.pn)}"]`);
      if (tr) { tr.classList.add('flash'); if (tr.scrollIntoView) tr.scrollIntoView({ block: 'center' }); }
      app.sel.pn = null;
    }
  }

  // ---------- 입력 ----------
  function fieldsFor(kind, st, y) {
    const owners = st.members.map((m) => [m.id, m.name || AM.family.relLabel(m.relation)]);
    const job = kind === 'db' || kind === 'dc'; const acct = kind === 'savings' || kind === 'irp';
    const f = [
      { name: 'name', label: '이름', placeholder: { savings: '예: ○○증권 연금저축펀드', irp: '예: ○○은행 IRP', dc: '예: 회사 퇴직연금(DC)', db: '예: 회사 퇴직연금(DB)', annuity: '예: ○○생명 연금보험' }[kind] },
      { name: 'ownerId', label: '가입자(명의)', type: 'select', options: owners },
    ];
    if (kind === 'savings') f.push({ name: 'subtype', label: '상품', type: 'select', options: Object.entries(PN.SUBTYPE), hint: '종신형으로 받을 수 있는 것은 생명보험사 연금저축보험' });
    if (!job) f.push({ name: 'joinDate', label: '가입일', type: 'date', hint: kind === 'annuity' ? '10년 유지 판단 기준' : '가입 5년이 지나야 연금으로 받을 수 있음' });
    f.push({ name: 'value', label: kind === 'db' ? '현재 퇴직금 추계액(적립금)' : kind === 'annuity' ? '현재 해지환급금' : '현재 평가액', type: 'money' });
    if (credKind(kind)) {
      f.push({ section: `${y}년에 낸 돈(세액공제)` });
      f.push({ name: `contrib.${y}`, label: kind === 'dc' ? `${y}년 내 추가납입액` : `${y}년 납입액`, type: 'money', hint: '12월 31일 입금분까지 그해 공제' });
      if (kind !== 'dc') f.push({ name: `isa.${y}`, label: `${y}년 ISA 만기 자금 전환액`, type: 'money', hint: '옮긴 금액의 10%(최대 300만원)를 한도에 더함' });
    }
    if (acct) {
      f.push({ section: '계좌 안의 돈(찾을 때 세금이 다름)' });
      f.push({ name: 'nonDeducted', label: '세액공제 받지 않은 납입액', type: 'money', hint: '가장 먼저 찾아지고 세금 없음' });
      if (kind === 'irp') {
        f.push({ name: 'retirement', label: '옮겨 온 퇴직금(이연퇴직소득)', type: 'money' });
        f.push({ name: 'retirementTax', label: '이연된 퇴직소득세(지방세 제외)', type: 'money', hint: '퇴직소득 원천징수영수증의 이연퇴직소득세' });
      }
      f.push({ name: 'pre2013', label: '2013년 3월 1일 전에 가입한 계좌(연금수령연차를 6년차부터 셈)', type: 'check', full: true });
    }
    if (job) {
      f.push({ section: '퇴직' });
      f.push({ name: 'retire.hire', label: '입사일(근속 시작일)', type: 'date' });
      f.push({ name: 'retire.date', label: '퇴직 예정일', type: 'date' });
      f.push({ name: 'retire.wage', label: kind === 'db' ? '월평균 임금(퇴직 전 3개월 평균)' : '월평균 임금(회사 부담금 계산용)', type: 'money', hint: kind === 'db' ? '퇴직금 ≈ 월평균 임금 × 근속연수' : '회사는 해마다 연 임금의 1/12 이상을 넣음' });
      if (kind === 'db') f.push({ name: 'retire.wageGrowth', label: '임금상승률(연, %)', type: 'pct', step: '0.1' });
    }
    if (kind === 'annuity') {
      f.push({ section: '보험료' });
      f.push({ name: 'ins.pay', label: '납입 방식', type: 'select', options: Object.entries(PN.PAY) });
      f.push({ name: 'ins.premium', label: '월 보험료(일시납이면 일시납 보험료)', type: 'money' });
      f.push({ name: 'ins.payYears', label: '납입기간(년)', type: 'number', step: '1' });
      f.push({ name: 'ins.paid', label: '지금까지 낸 보험료', type: 'money', hint: '보험차익(이자) 계산용' });
    }
    f.push({ section: '받는 계획' });
    if (job) f.push({ name: 'plan.lump', label: '퇴직금을 일시금으로 받기', type: 'check', full: true });
    f.push({ name: 'plan.startAge', label: '받기 시작할 나이', type: 'number', step: '1', hint: '55세 이후' });
    f.push({ name: 'plan.years', label: '받는 기간(년)', type: 'number', step: '1', hint: '10년 이상이면 연금수령한도 걱정이 줄어듦' });
    if (kind === 'savings') f.push({ name: 'plan.lifetime', label: '종신형으로 받기(생명보험사 연금저축)', type: 'check' });
    f.push({ name: 'plan.growth', label: '예상 운용수익률(연, %)', type: 'pct', step: '0.1' });
    if (acct) f.push({ name: 'plan.annual', label: '받기 전까지 해마다 더 낼 금액', type: 'money' });
    f.push({ name: 'plan.received', label: '이미 받은 햇수(받고 있으면)', type: 'number', step: '1' });
    f.push({ name: 'memo', label: '메모', type: 'textarea', full: true });
    return f;
  }
  function newPension(kind, st) {
    const self = (st.members.find((m) => m.relation === 'self') || st.members[0] || {}).id;
    const base = { id: u.uid('pn'), kind, ownerId: self, name: '', joinDate: '', value: 0, contrib: {}, isa: {}, plan: { startAge: 60, years: 20, growth: 0.03 }, memo: '' };
    if (kind === 'savings') base.subtype = 'fund';
    if (kind === 'savings' || kind === 'irp') Object.assign(base, { nonDeducted: 0, retirement: 0, retirementTax: 0 });
    if (kind === 'db' || kind === 'dc') base.retire = { hire: '', date: '', wage: 0, wageGrowth: kind === 'db' ? 0.02 : null };
    if (kind === 'annuity') base.ins = { pay: 'monthly', premium: 0, payYears: 10, paid: 0 };
    return base;
  }
  function edit(id, kind) {
    const st = S.get(); const y = u.year(S.asOf());
    const base = id ? st.pensions.find((p) => p.id === id) : newPension(kind, st);
    if (!base) return;
    const k = base.kind; const fields = fieldsFor(k, st, y);
    const m = st.members.find((x) => x.id === base.ownerId);
    let info = '';
    if (id && (k === 'savings' || k === 'irp')) {
      const ls = PN.lumpSum(base); const e = PN.eligibleDate(base, m);
      info = html`<p class="callout small" style="margin-top:12px">${e ? html`${u.cmp(e, S.asOf()) <= 0 ? '지금 연금으로 받을 수 있습니다.' : `${u.korDate(e)}부터 연금으로 받을 수 있습니다.`} ` : ''}지금 모두 해지하면(연금외수령) 세금 약 <b>${u.won(ls.total)}</b>${ls.retTax ? ` — 퇴직소득세 ${u.won(ls.retTax)}` : ''}${ls.other ? ` — 기타소득세 ${u.won(ls.other)}` : ''}.</p>`;
    }
    const label = PN.KIND[k].label;
    const actions = [{ label: '취소', kind: 'ghost' }];
    if (id) actions.unshift({ label: '삭제', kind: 'danger', onClick: () => { app.commit((d) => { d.pensions = d.pensions.filter((x) => x.id !== id); }, `${label} 삭제`); } });
    actions.push({ label: '저장', kind: 'accent', onClick: (dlg) => {
      const v = ui.read(dlg, fields, JSON.parse(JSON.stringify(base)));
      v.name = v.name || label;
      for (const key of ['contrib', 'isa']) { v[key] = v[key] || {}; for (const yr of Object.keys(v[key])) if (!(+v[key][yr] > 0)) delete v[key][yr]; }
      if (v.plan && v.plan.startAge !== null && v.plan.startAge !== undefined && +v.plan.startAge < R.pension.minAge && k !== 'annuity') { ui.toast(`연금은 ${R.pension.minAge}세부터 받을 수 있습니다.`); return false; }
      if (k === 'annuity' && v.ins && v.ins.pay === 'lifetime') v.plan.lifetime = true;
      if (k === 'db' || k === 'dc') v.joinDate = (v.retire && v.retire.hire) || v.joinDate || '';
      app.commit((d) => { const i = d.pensions.findIndex((x) => x.id === v.id); if (i >= 0) d.pensions[i] = v; else d.pensions.push(v); }, `${label} ${id ? '수정' : '추가'}`);
    } });
    ui.modal({ title: `${label} ${id ? '수정' : '추가'}`, body: html`<p class="small mute" style="margin-top:0">${PN.KIND[k].hint}</p>${ui.form(fields, base)}${info}`, actions });
  }
  function choose() {
    ui.modal({
      title: '어떤 연금인가요?',
      body: html`<div class="kind-pick">${join(Object.keys(PN.KIND), (k) => html`<button type="button" class="ghost" data-act="pn-new" data-kind="${k}"><b>${PN.KIND[k].label}</b><span>${PN.KIND[k].hint}</span></button>`)}</div>
        <p class="small mute" style="margin:12px 0 0">국민연금 등 공적연금은 세금 계산 방식이 달라 여기에 넣지 않습니다.</p>`,
      actions: [{ label: '취소', kind: 'ghost' }],
    });
  }
  function editIncome(id) {
    const st = S.get(); const m = st.members.find((x) => x.id === id); if (!m) return;
    const fields = [
      { name: 'income.kind', label: '소득 종류', type: 'select', options: INCOME_KIND },
      { name: 'income.amount', label: '연 소득', type: 'money', hint: '근로소득만 있으면 총급여, 그 밖에는 종합소득금액' },
      { name: 'income.taxBefore', label: '연금 공제 전 결정세액(선택)', type: 'money', hint: '연말정산 결과 — 공제받지 못하고 버려지는 금액 계산용' },
      { name: 'military', label: '병역 기간(년)', type: 'number', step: '1', hint: '청년 IRP(정부안) 나이 계산용' },
    ];
    const nm = m.name || AM.family.relLabel(m.relation);
    ui.modal({ title: `${nm}의 소득`, body: html`${ui.form(fields, m)}<p class="small mute" style="margin:10px 0 0">총급여 ${ui.ws(R.pension.credit.wageCut)}(종합소득금액 ${ui.ws(R.pension.credit.globalCut)}) 이하면 공제율 16.5%, 넘으면 13.2%입니다. 소득은 이 계산에만 쓰입니다.</p>`,
      actions: [{ label: '취소', kind: 'ghost' }, { label: '저장', kind: 'accent', onClick: (dlg) => {
        const v = ui.read(dlg, fields, JSON.parse(JSON.stringify(m)));
        if (v.income && !(+v.income.amount > 0) && !(+v.income.taxBefore > 0)) delete v.income;
        if (!(+v.military > 0)) delete v.military;
        app.commit((d) => { const i = d.members.findIndex((x) => x.id === id); if (i >= 0) d.members[i] = v; }, `${nm} 소득 입력`);
      } }] });
  }

  app.views.pension = { render, after };
  app.acts['pn-add'] = () => choose();
  app.acts['pn-new'] = (el) => edit(null, el.dataset.kind);
  app.acts['pn-edit'] = (el) => edit(el.dataset.id);
  app.acts['pn-who'] = (el) => { app.sel.pnWho = el.dataset.id; app.render(); };
  app.acts['pn-income'] = (el) => editIncome(el.dataset.id);
})(window.AM = window.AM || {});
