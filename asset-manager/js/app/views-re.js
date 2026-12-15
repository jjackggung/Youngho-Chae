/* 부동산: 목록, 상세(매매 판단·양도세·보유세·시세), 입력 양식. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, P = AM.property, RG = AM.regions, C = AM.catalog;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};

  const yesNo = (v) => (v === true ? 'true' : v === false ? 'false' : '');
  const toBool = (v) => (v === 'true' ? true : v === 'false' ? false : null);
  const nm = (re) => re.name || P.typeLabel(re.type);

  function flags(re, d) {
    const a = P.adjustedAt(re, d), s = P.speculativeAt(re, d), l = P.landPermitAt(re, d);
    const out = [];
    if (a.on) out.push(ui.chip('line', '조정대상지역' + (a.certain === false ? '(추정)' : '')));
    if (s.on) out.push(ui.chip('line', '투기과열지구'));
    if (l.on) out.push(ui.chip('line', '토지거래허가'));
    if (l.on === null) out.push(ui.chip('line', '토허 연장 확인'));
    return out;
  }

  // ---------------- 목록 ----------------
  function list(c) {
    const st = c.st; const d = c.asOf;
    const mineOf = (re) => (re.owners || []).some((o) => c.ids.includes(o.memberId));
    const rows = st.realEstates.slice().sort((a, b) => (mineOf(b) - mineOf(a)) || (P.ownedAt(b, d) - P.ownedAt(a, d)) || ((+b.marketPrice || 0) - (+a.marketPrice || 0)));
    const t = S.totals();
    return html`<section class="wrap sec">
      <header class="row"><h1 style="margin:0">부동산</h1><span class="spacer"></span><button type="button" class="accent" data-act="re-add">부동산 추가</button></header>
      <p class="mute">${c.scope} 지분 시세 합계 <b class="num">${ui.won(t.reVal)}</b> · 보유 ${t.reRows.length}건. 행을 누르면 매매 가능 여부와 양도세·보유세를 볼 수 있습니다.</p>
      ${rows.length ? html`<div class="panel"><table class="stack">
        <thead><tr><th>이름</th><th>지역·유형</th><th>소유</th><th class="n">시세(전체)</th><th class="n">지금 팔면 세금</th><th>매매</th></tr></thead>
        <tbody>${join(rows, (re) => {
          const owned = P.ownedAt(re, d);
          let tax = null; try { tax = owned && +re.marketPrice > 0 ? P.householdTransferTax(re, st, d, +re.marketPrice, { usePending: c.usePending }).total : null; } catch (e) { tax = null; }
          const sell = owned ? c.sell(re) : null;
          return html`<tr class="click${mineOf(re) ? '' : ' out'}" tabindex="0" data-act="open-re" data-id="${re.id}">
            <td data-l="이름"><b>${nm(re)}</b>${!owned ? html` <span class="chip line">${re.soldDate ? '매도 완료' : '취득 전'}</span>` : ''}${mineOf(re) ? '' : html` <span class="chip line" title="위쪽 '보기'에서 가족 전체를 고르면 합계에 들어갑니다">${c.scope} 밖</span>`}<div class="chips">${flags(re, d)}</div></td>
            <td data-l="지역·유형">${re.sgg || '—'}<br><span class="mute small">${P.typeLabel(re.type)}${re.area ? ` · ${re.area}㎡` : ''}</span></td>
            <td data-l="소유">${join(re.owners, (o) => html`<div>${c.memberName(o.memberId)} ${o.share}%</div>`)}</td>
            <td class="n" data-l="시세">${+re.marketPrice ? ui.won(+re.marketPrice) : '—'}</td>
            <td class="n" data-l="지금 팔면">${tax === null ? '—' : ui.won(tax)}</td>
            <td data-l="매매">${sell ? ui.sellChip(sell.status) : '—'}</td>
          </tr>`;
        })}</tbody></table></div>` : html`<div class="empty"><p>아직 부동산이 없습니다.</p><button type="button" class="accent" data-act="re-add">첫 부동산 추가</button></div>`}
      <p class="mute small">세금은 가구 합계(공동명의면 각 소유자 합산), 양도소득세와 지방소득세 포함. 1세대1주택 여부·다주택 중과·장기보유특별공제를 기준일 기준으로 판단합니다.</p>
    </section>`;
  }

  // ---------------- 상세 ----------------
  const TABS = [['sell', '매매 판단'], ['tax', '양도세 계산'], ['hold', '보유세'], ['price', '시세·실거래']];
  function detail(c, re) {
    const d = c.asOf; const st = c.st; const tab = app.sel.reTab || 'sell';
    const owned = P.ownedAt(re, d);
    const sell = owned ? c.sell(re) : { status: 'ok', items: [], exceptions: [] };
    const oh = safe(() => P.oneHouse(re, st, d));
    const now = owned && +re.marketPrice > 0 ? safe(() => P.householdTransferTax(re, st, d, +re.marketPrice, { usePending: c.usePending })) : null;
    const mine = u.sum((re.owners || []).filter((o) => c.ids.includes(o.memberId)), (o) => +o.share || 0) / 100;
    return html`<section class="wrap sec">
      <button type="button" class="link" data-act="re-back">← 부동산 목록</button>
      <header class="row" style="margin:6px 0 8px"><h1 style="margin:0">${nm(re)}</h1>${owned ? ui.sellChip(sell.status) : ''}<span class="spacer"></span>
        <button type="button" class="ghost sm" data-act="re-edit" data-id="${re.id}">정보 수정</button>
        <button type="button" class="danger sm" data-act="re-del" data-id="${re.id}">삭제</button></header>
      <p class="mute">${[re.sido, re.sgg].filter(Boolean).join(' ')} · ${P.typeLabel(re.type)}${re.area ? ` · 전용 ${re.area}㎡` : ''} · ${C.ACQ_CAUSE[re.acqCause] || '취득'} ${u.korDate(re.acqDate)}</p>
      <div class="chips" style="margin-bottom:12px">${flags(re, d)}</div>
      <div class="kpis">
        <div class="kpi"><p class="k">시세(전체)</p><p class="v num">${ui.ws(+re.marketPrice || 0)}</p><p class="d">${re.marketAsOf ? u.korDate(re.marketAsOf) + ' 기준' : '기준일 없음'} · 공시 ${ui.ws(+re.officialPrice || 0)}</p></div>
        <div class="kpi"><p class="k">${c.scope} 지분</p><p class="v num">${ui.ws((+re.marketPrice || 0) * mine)}</p><p class="d">${u.pct(mine, 0)} · 취득가 대비 ${+re.acqPrice ? '+' + ui.ws((+re.marketPrice || 0) - (+re.acqPrice || 0)) : '—'}</p></div>
        <div class="kpi ${now && now.total > 0 ? 'hot' : ''}"><p class="k">지금 팔면 세금</p><p class="v num">${now ? ui.ws(now.total) : '—'}</p><p class="d">${now && now.altTotal !== null && now.altTotal < now.total ? `소급 완화 시 ${ui.ws(now.altTotal)}` : '양도세+지방소득세, 가구 합계'}</p></div>
        <div class="kpi"><p class="k">1세대1주택 비과세</p><p class="v num" style="font-size:22px">${oh ? (oh.eligible ? (+re.marketPrice > AM.rules.transfer.oneHouseExemptPrice ? '12억 초과분 과세' : '비과세') : '해당 없음') : '—'}</p><p class="d">${oh ? `가구 주택 ${oh.count}채 · 보유 ${oh.holdYears}년 · 거주 ${oh.resYears.toFixed(1)}년` : ''}</p></div>
      </div>
      <div class="subtabs scroll" role="tablist" style="margin-top:18px">${join(TABS, ([k, l]) => html`<button type="button" role="tab" aria-selected="${k === tab}" data-act="re-tab" data-tab="${k}">${l}</button>`)}</div>
      ${tab === 'sell' ? sellTab(c, re, sell, oh) : tab === 'tax' ? taxTab(c, re) : tab === 'hold' ? holdTab(c, re) : priceTab(c, re)}
    </section>`;
  }
  function safe(fn) { try { return fn(); } catch (e) { console.error(e); return null; } }

  function sellTab(c, re, sell, oh) {
    const d = c.asOf;
    const head = { ok: '지금 매매에 법적 제약이 없습니다.', conditional: '조건을 갖추면 매매할 수 있습니다.', restricted: '지금은 매매가 사실상 제한됩니다.' }[sell.status];
    const ms = safe(() => P.milestones(re, c.st, d)) || [];
    const planDate = re.plan && re.plan.sellDate;
    return html`<div class="grid g2">
      <div class="panel">
        <h2>${head}</h2>
        ${sell.items.length ? html`<ul class="list-plain">${join(sell.items, (it) => html`<li><div class="row">${ui.chip(it.level === 'info' ? 'info' : it.level, it.level === 'restricted' ? '제한' : it.level === 'conditional' ? '조건' : '참고')}<b>${it.title}</b></div><div class="small">${it.detail}</div></li>`)}</ul>` : html`<p class="mute">재건축·재개발 지위양도 제한, 토지거래허가, 전매제한·실거주 의무에 해당하지 않습니다.</p>`}
        ${sell.exceptions.length ? html`<h3 style="margin-top:14px">예외가 생기는 날</h3><ul class="list-plain">${join(sell.exceptions, (e) => html`<li><b class="num">${e.date ? u.korDate(e.date) : '날짜 미정'}</b> ${e.label}${e.cond ? html`<div class="small mute">${e.cond}</div>` : ''}</li>`)}</ul><p class="small mute">예외 요건은 조합과 구청에서 '조합원 지위양도 확인'을 받아 확정하세요.</p>` : ''}
      </div>
      <div class="panel">
        <h2>1세대1주택 비과세 판단</h2>
        ${oh ? html`<p>${oh.eligible ? ui.chip('ok', '요건 충족') : ui.chip('bad', '요건 미충족')} ${oh.temp ? ui.chip('info', '일시적 2주택') : ''}</p>
          ${oh.reasons.length ? html`<ul>${join(oh.reasons, (r) => html`<li>${r}</li>`)}</ul>` : html`<p class="small">보유 ${oh.holdYears}년, 거주 ${oh.resYears.toFixed(1)}년${oh.needRes ? '(조정대상지역 취득분 2년 거주 요건 충족)' : ''}. 양도가 12억 이하는 전액 비과세, 초과분만 과세합니다.</p>`}
          ${oh.adjCertain ? '' : html`<p class="callout warn small">취득 당시 조정대상지역 여부가 추정값입니다. 정보 수정에서 직접 지정할 수 있습니다.</p>`}` : ''}
        <h3 style="margin-top:14px">매도 계획</h3>
        <p>${planDate ? html`<b>${u.korDate(planDate)}</b> 매도 예정${+re.plan.sellPrice ? html`, 예상가 <b>${ui.won(+re.plan.sellPrice)}</b>` : ''}${re.plan.note ? html` — ${re.plan.note}` : ''}` : html`<span class="mute">매도 계획이 없습니다.</span>`} <button type="button" class="link" data-act="re-edit" data-id="${re.id}" data-focus="plan">계획 입력</button></p>
      </div>
      <div class="panel" style="grid-column:1/-1">
        <h2>세금이 바뀌는 날</h2>
        ${ms.length ? html`<table class="stack"><thead><tr><th>날짜</th><th>내용</th><th>구분</th></tr></thead><tbody>${join(ms.slice(0, 14), (m) => html`<tr><td data-l="날짜" class="num">${u.korDate(m.date)}<div class="small mute">D-${u.diffDays(d, m.date)}</div></td><td data-l="내용">${m.label}</td><td data-l="구분">${ui.chip('line', (AM.timeline.KIND[m.kind] || { label: m.kind }).label)}</td></tr>`)}</tbody></table>` : html`<p class="mute">앞으로 정해진 날짜가 없습니다.</p>`}
      </div>
    </div>`;
  }

  function taxTab(c, re) {
    const d = app.sel.taxDate || (re.plan && u.valid(re.plan.sellDate) ? re.plan.sellDate : c.asOf);
    const price = app.sel.taxPrice || (re.plan && +re.plan.sellPrice > 0 ? +re.plan.sellPrice : +re.marketPrice || 0);
    const h = safe(() => P.householdTransferTax(re, c.st, d, price, { usePending: c.usePending }));
    const sc = +re.marketPrice > 0 && P.ownedAt(re, c.asOf) ? c.scan(re, 36, price) : null;
    return html`<div class="panel">
      <div class="form" style="margin-bottom:12px">
        <label class="f"><span>매도일(잔금일)</span><input type="date" id="taxDate" value="${d}" data-chg="re-taxin"></label>
        <label class="f"><span>매도가(전체)</span><input id="taxPrice" name="taxPrice" data-money value="${price ? u.won(price, { exact: true }).replace(/원$/, '') : ''}" data-chg="re-taxin"><span class="hint" data-hint-for="taxPrice"></span></label>
        <div class="f"><span class="mute small">합계(가구)</span><p class="num" style="font-size:28px;font-weight:800;margin:4px 0 0;color:var(--accent)">${h ? ui.won(h.total) : '—'}</p>${h && h.altTotal !== null && h.altTotal < h.total ? html`<p class="small">2026년 하반기 양도분 소급 완화 확정 시 <b>${ui.won(h.altTotal)}</b></p>` : ''}</div>
      </div>
      ${h ? html`<div class="grid g2">${join(h.per, (x) => ownerSteps(c, x))}</div>` : html`<p class="mute">계산할 수 없습니다. 취득일·취득가·소유자를 확인하세요.</p>`}
    </div>
    ${sc ? html`<div class="panel" style="margin-top:16px">
      <header><h2>매도 시점별 세금(같은 가격)</h2><span class="small mute">붉은 구간: 매매 제한 · 점: 세금이 가장 적은 매매 가능일</span></header>
      <div id="scanChart"></div>
      ${sc.bestOk ? html`<p>세금이 가장 적은 날은 <b class="accent">${u.korDate(sc.bestOk.date)}</b>(${ui.won(sc.bestOk.tax)})${sc.bestOk.why ? ` — ${sc.bestOk.why}` : ''}. 잔금일은 주말·양력 공휴일을 피해 잡았고, 설·추석 연휴는 따로 확인하세요.</p>` : ''}
      <details><summary>표로 보기</summary><div class="scroll"><table><thead><tr><th>날짜</th><th class="n">세금</th><th class="n">세후 수령액</th><th>매매</th><th>이유</th></tr></thead><tbody>${join(sc.points, (p) => html`<tr><td class="num">${u.korDate(p.date)}</td><td class="n">${ui.won(p.tax)}</td><td class="n">${ui.won(p.net)}</td><td>${p.ok ? '가능' : '제한'}</td><td class="small">${p.why || ''}</td></tr>`)}</tbody></table></div></details>
    </div>` : ''}`;
  }
  function ownerSteps(c, x) {
    const r = x.r;
    return html`<div><h3>${c.memberName(x.memberId)} (지분 ${u.pct(r.share, 0)})</h3>
      <table class="steps"><tbody>${join(r.steps, (s) => html`<tr><td>${s[0]}</td><td class="n">${ui.won(s[1])}</td></tr>`)}
      ${r.exempt ? '' : html`<tr><td>과세표준</td><td class="n">${ui.won(r.base || 0)}</td></tr>
      <tr><td>세율</td><td class="n small">${r.rateLabel || ''}</td></tr>
      <tr><td>양도소득세</td><td class="n">${ui.won(r.tax || 0)}</td></tr><tr><td>지방소득세</td><td class="n">${ui.won(r.local || 0)}</td></tr>`}
      <tr class="tot"><td>합계</td><td class="n">${ui.won(r.total || 0)}</td></tr></tbody></table>
      ${r.ltLabel ? html`<p class="small mute">장기보유특별공제: ${r.ltLabel}</p>` : ''}
      ${r.dueDate ? html`<p class="small">예정신고·납부 기한 <b>${u.korDate(r.dueDate)}</b></p>` : ''}
      ${join(r.notes || [], (n) => html`<p class="callout small">${n}</p>`)}
      ${r.alt ? html`<p class="callout acc small">${r.alt.note}: 이 경우 ${ui.won(r.alt.total)}</p>` : ''}
    </div>`;
  }

  function holdTab(c, re) {
    const y = u.year(c.asOf); const years = [y, y + 1];
    const res = years.map((yy) => ({ y: yy, a: c.holding(yy) }));
    if (!P.isHouse(re)) return html`<div class="panel"><p>주택이 아닌 부동산(${P.typeLabel(re.type)})의 재산세·종부세는 토지·건축물 기준이 달라 이 도구에서 계산하지 않습니다. 위택스에서 고지서를 확인하세요.</p></div>`;
    return html`<div class="grid g2">${join(res, ({ y: yy, a }) => {
      if (!a) return '';
      const p = a.prop.find((x) => x.id === re.id);
      const persons = a.persons.filter((x) => x.houses.includes(re.id));
      return html`<div class="panel"><h2>${yy}년(6월 1일 기준)</h2><p class="small mute">${a.rule.label}</p>
        ${p ? html`<h3>재산세(이 주택)</h3><dl class="kv"><dt>과세표준(공시가×${u.pct(p.t.fmr, 0)})</dt><dd>${ui.won(p.t.base)}</dd><dt>재산세${p.t.special ? '(1주택 특례세율)' : ''}</dt><dd>${ui.won(p.t.tax)}</dd><dt>도시지역분·지방교육세</dt><dd>${ui.won(p.t.city + p.t.edu)}</dd><dt>합계</dt><dd>${ui.won(p.t.total)}</dd></dl>` : ''}
        <h3 style="margin-top:12px">종합부동산세(소유자별, 보유 주택 전체 기준)</h3>
        ${persons.length ? html`<table class="steps"><tbody>${join(persons, (pp) => html`<tr><td>${c.memberName(pp.memberId)}<div class="small mute">${pp.mode}</div></td><td class="n">${ui.won(pp.total)}</td></tr>`)}</tbody></table>` : html`<p class="mute">해당 없음</p>`}
        ${a.jointAlt ? html`<p class="callout small">공동명의 1주택 특례 신청 시 ${ui.won(a.jointAlt.total)}(현재 방식 ${ui.won(a.jointAlt.current)}) — ${a.jointAlt.better ? '특례가 유리' : '현재 방식이 유리'}</p>` : ''}
      </div>`;
    })}</div><p class="small mute" style="margin-top:8px">공시가격 동결 가정. 세부담상한(150%)·합산배제·감면은 반영하지 않은 추정치입니다.</p>`;
  }

  function priceTab(c, re) {
    const est = AM.reb.estimate(re, c.asOf);
    const idx = re.index; const tr = app.sel.trades && app.sel.trades.id === re.id ? app.sel.trades : null;
    const key = S.local();
    return html`<div class="grid g2">
      <div class="panel">
        <header><h2>한국부동산원 가격지수</h2>${idx ? html`<span class="small mute">${idx.source || ''} · ${idx.region || ''} · ${idx.updatedAt ? u.korDate(idx.updatedAt) + ' 갱신' : ''}</span>` : ''}</header>
        ${idx && idx.series && idx.series.length ? html`<div id="idxChart"></div>` : html`<p class="mute">아직 불러온 지수가 없습니다. 아래에서 불러오면 취득일 이후 지역 아파트값 변동률로 현재 시세를 추정합니다.</p>`}
        ${est ? html`<p>취득 이후 지수 ${est.from[1]} → ${est.to[1]} (${est.ratio >= 1 ? '+' : ''}${u.pct(est.ratio - 1, 1)}). 취득가 ${ui.won(+re.acqPrice)} 기준 추정 시세 <b class="accent">${ui.won(est.value)}</b>${est.approx ? ' (지수 시작일이 취득일보다 늦어 근사값)' : ''}.</p>
          <button type="button" class="accent sm" data-act="re-use-est" data-id="${re.id}" data-v="${est.value}">추정치를 시세로 반영</button>` : ''}
        <div class="row" style="margin-top:12px">
          <button type="button" class="sm" data-act="reb-weekly" data-id="${re.id}">주간 아파트 지수 불러오기</button>
          <button type="button" class="ghost sm" data-act="reb-rone" data-id="${re.id}">R-ONE 통계표</button>
          <label class="btn ghost sm" style="cursor:pointer">CSV 가져오기<input type="file" accept=".csv,.txt,text/csv" hidden data-chg="reb-csv" data-id="${re.id}"></label>
        </div>
        <p class="small mute" style="margin-top:8px">${key.dataKey ? '인증키 등록됨.' : html`인증키가 없습니다. <a href="#data">가족·데이터</a>에서 공공데이터포털 인증키를 넣으세요.`} claude.ai 안에서는 외부 연결이 막혀 있어 CSV 가져오기만 됩니다. R-ONE(reb.or.kr/r-one)에서 '주간 아파트 매매가격지수'를 CSV로 내려받아 넣으면 됩니다.</p>
      </div>
      <div class="panel">
        <header><h2>국토교통부 실거래가</h2><span class="small mute">${re.complex ? `단지명 '${re.complex}'` : '단지명 미입력'} · 전용 ${re.area || '—'}㎡ ±3㎡</span></header>
        <div class="row"><button type="button" class="sm" data-act="reb-trades" data-id="${re.id}">최근 6개월 불러오기</button></div>
        ${tr ? (tr.error ? html`<p class="callout bad small">${tr.error}</p>` : html`<p>지역 거래 ${tr.all}건 중 이 단지·면적 ${tr.list.length}건${tr.median ? html`, 중간값 <b class="accent">${ui.won(tr.median)}</b>` : ''}.</p>
          ${tr.median ? html`<button type="button" class="accent sm" data-act="re-use-est" data-id="${re.id}" data-v="${tr.median}" data-src="molit">중간값을 시세로 반영</button>` : ''}
          <div class="scroll"><table><thead><tr><th>계약일</th><th>단지</th><th class="n">면적</th><th class="n">층</th><th class="n">거래가</th></tr></thead><tbody>${join(tr.list.slice(0, 30), (t) => html`<tr><td class="num">${u.korDate(t.date)}</td><td>${t.apt}</td><td class="n">${t.area}</td><td class="n">${t.floor}</td><td class="n">${ui.won(t.price)}</td></tr>`)}</tbody></table></div>`) : html`<p class="mute small">시군구 법정동코드(${re.lawdCd || RG.lawdCode(re.sido, re.sgg) || '없음'})와 계약월로 조회합니다. 해제된 거래는 뺍니다.</p>`}
        <h3 style="margin-top:14px">시세 직접 입력</h3>
        <p class="small mute">KB시세·호가·감정가를 쓰려면 정보 수정에서 시세와 기준일을 직접 넣으세요. 공시가격은 부동산공시가격알리미(realtyprice.kr)에서 확인할 수 있습니다.</p>
      </div>
    </div>`;
  }

  function render(c) {
    const re = app.sel.re && c.st.realEstates.find((x) => x.id === app.sel.re);
    return re ? detail(c, re) : list(c);
  }
  function after(root, c) {
    const re = app.sel.re && c.st.realEstates.find((x) => x.id === app.sel.re); if (!re) return;
    const tab = app.sel.reTab || 'sell';
    if (tab === 'tax') {
      const el = root.querySelector('#scanChart'); if (!el) return;
      const price = app.sel.taxPrice || (re.plan && +re.plan.sellPrice > 0 ? +re.plan.sellPrice : +re.marketPrice || 0);
      const sc = c.scan(re, 36, price);
      const bands = []; let open = null;
      for (const p of sc.points) { if (!p.ok && !open) open = p.date; if (p.ok && open) { bands.push({ from: open, to: p.date, label: '매매 제한' }); open = null; } }
      if (open) bands.push({ from: open, to: sc.points[sc.points.length - 1].date, label: '매매 제한' });
      const hasAlt = sc.points.some((p) => p.alt !== null && p.alt !== undefined);
      const series = [{ name: '세금', color: 'var(--s1)', points: sc.points.map((p) => ({ x: p.date, y: p.tax })) }];
      if (hasAlt) series.push({ name: '소급 완화 시', color: 'var(--s2)', dash: true, points: sc.points.map((p) => ({ x: p.date, y: p.alt !== null && p.alt !== undefined ? p.alt : p.tax })) });
      ui.lineChart(el, { height: 260, yMin: 0, label: '매도 시점별 세금', series, bands,
        marks: sc.bestOk ? [{ x: sc.bestOk.date, y: sc.bestOk.tax, accent: true, label: `${u.korDate(sc.bestOk.date)} ${ui.ws(sc.bestOk.tax)}` }] : [],
        tip: (x, vals) => { const p = sc.points.find((q) => q.date === x); return [u.korDate(x) + (p && !p.ok ? ' · 매매 제한' : '')].concat(vals.map((v) => `${v.name} ${ui.won(v.p.y)}`)).concat(p && p.why ? [p.why] : []); } });
      if (hasAlt) el.insertAdjacentHTML('beforebegin', String(html`<div class="legend"><span><i style="background:var(--s1)"></i>현재 확정 세율</span><span><i style="background:var(--s2)"></i>2026년 하반기 소급 완화가 확정될 경우</span></div>`));
    }
    if (tab === 'price' && re.index && re.index.series && re.index.series.length) {
      const el = root.querySelector('#idxChart');
      const s = re.index.series;
      ui.lineChart(el, { height: 220, label: '가격지수', yMin: Math.floor(Math.min(...s.map((p) => p[1])) * 0.95), yFmt: (v) => v.toFixed(0),
        series: [{ name: '지수', color: 'var(--s1)', step: false, points: s.map((p) => ({ x: p[0], y: p[1] })) }],
        marks: re.acqDate && AM.reb.at(s, re.acqDate) ? [{ x: AM.reb.at(s, re.acqDate)[0], y: AM.reb.at(s, re.acqDate)[1], label: '취득', color: 'var(--s2)' }, { x: s[s.length - 1][0], y: s[s.length - 1][1], accent: true, label: '최근' }] : [] });
    }
    if (app.sel.focusPlan) { app.sel.focusPlan = false; }
  }

  // ---------------- 입력 양식 ----------------
  function typeOpts() { return Object.keys(P.TYPES).map((k) => [k, P.TYPES[k].label]); }
  function memberOpts(st) { return st.members.map((m) => [m.id, (m.name || AM.family.relLabel(m.relation))]); }
  const triOpts = [['', '자동 판단'], ['true', '예(직접 지정)'], ['false', '아니오(직접 지정)']];

  function formBody(st, re) {
    const sido = re.sido || '서울특별시';
    const sggs = RG.sggList(sido);
    const owners = re.owners && re.owners.length ? re.owners : [{ memberId: (st.members.find((m) => m.relation === 'self') || {}).id, share: 100 }];
    const resid = re.residence || [];
    const rd = re.redev || { kind: 'none' };
    return html`
      <h3>기본 정보</h3>
      ${ui.form([
        { name: 'name', label: '이름', placeholder: '예: 송파 아파트' },
        { name: 'type', label: '유형', type: 'select', options: typeOpts() },
        { name: 'complex', label: '단지명(실거래가 검색용)', placeholder: '예: ○○아파트' },
        { name: 'area', label: '전용면적(㎡)', type: 'number', step: '0.01' },
      ], re)}
      <div class="form" style="margin-top:12px">
        <label class="f"><span>시·도</span><select name="sido" data-chg="re-sido">${join(RG.sidoList(), (s) => html`<option ${s === sido ? raw('selected') : ''}>${s}</option>`)}</select></label>
        <label class="f"><span>시·군·구</span><select name="sgg">${join(sggs, (g) => html`<option value="${g[0]}" ${g[0] === re.sgg ? raw('selected') : ''}>${g[0]}</option>`)}</select><span class="hint">조정대상지역·토지거래허가·실거래가 조회에 씁니다.</span></label>
        <label class="f full"><span>주소(메모)</span><input name="address" value="${re.address || ''}"></label>
      </div>

      <h3 style="margin-top:18px">소유자와 지분</h3>
      <div id="owners">${join(owners, (o, i) => ownerRow(st, o, i))}</div>
      <div class="row" style="margin-top:6px"><button type="button" class="ghost sm" data-act="re-owner-add">소유자 추가</button><span class="small mute" id="shareSum"></span></div>

      <h3 style="margin-top:18px">취득</h3>
      ${ui.form([
        { name: 'acqDate', label: '취득일(잔금일)', type: 'date' },
        { name: 'acqCause', label: '취득 원인', type: 'select', options: Object.entries(C.ACQ_CAUSE) },
        { name: 'acqPrice', label: '취득가액(전체)', type: 'money', hint: '증여·상속은 신고가액' },
        { name: 'expenses', label: '필요경비(취득세·중개보수·수리비 등)', type: 'money' },
        { name: 'giftFrom', label: '증여받은 경우: 증여자', type: 'select', options: [['', '—']].concat(Object.entries(C.GIFT_FROM)) },
        { name: 'donorAcqDate', label: '증여자의 취득일', type: 'date', hint: '이월과세(10년) 계산용' },
        { name: 'donorAcqPrice', label: '증여자의 취득가', type: 'money' },
        { name: 'giftTaxPaid', label: '낸 증여세(이월과세 시 경비)', type: 'money' },
        { name: 'decedentAcqDate', label: '상속받은 경우: 피상속인 취득일', type: 'date', hint: '단기세율 판단용' },
      ], re)}

      <h3 style="margin-top:18px">시세</h3>
      ${ui.form([
        { name: 'marketPrice', label: '시세(전체)', type: 'money', hint: '실거래·KB시세·지수 추정 등' },
        { name: 'marketAsOf', label: '시세 기준일', type: 'date' },
        { name: 'officialPrice', label: '공시가격(전체)', type: 'money', hint: '보유세 계산용' },
      ], re)}

      <h3 style="margin-top:18px">거주 기간</h3>
      <div id="resid">${join(resid.length ? resid : [], (p, i) => residRow(p, i))}</div>
      <button type="button" class="ghost sm" data-act="re-resid-add">거주 기간 추가</button>
      <p class="small mute">지금 살고 있으면 종료일을 비워 두세요. 1주택 비과세·장기보유특별공제·종부세 실거주 판단에 씁니다.</p>

      <h3 style="margin-top:18px">임대</h3>
      ${ui.form([
        { name: 'rental.isRented', label: '임대 중', type: 'check' },
        { name: 'rental.deposit', label: '보증금(전체)', type: 'money' },
        { name: 'rental.monthly', label: '월세', type: 'money' },
        { name: 'rental.endDate', label: '임대차 만료일', type: 'date' },
      ], re)}

      <h3 style="margin-top:18px">재건축·재개발</h3>
      ${ui.form([
        { name: 'redev.kind', label: '사업 종류', type: 'select', options: Object.entries(C.REDEV_KIND) },
        { name: 'redev.union', label: '조합설립인가일', type: 'date' },
        { name: 'redev.project', label: '사업시행인가일', type: 'date' },
        { name: 'redev.disposition', label: '관리처분계획인가일', type: 'date', hint: '이후 입주권으로 과세' },
        { name: 'redev.construction', label: '착공일', type: 'date' },
        { name: 'redev.completion', label: '준공일', type: 'date' },
        { name: 'redev.transfer', label: '이전고시일', type: 'date' },
        { name: 'redev.preValue', label: '권리가액(관리처분 기준)', type: 'money', hint: '입주권 장특공 안분용' },
        { name: 'redev.exception', label: '직접 확인한 지위양도 예외 사유', placeholder: '예: 상속으로 취득, 세대원 전원 이전' },
      ], Object.assign({}, re, { redev: rd }))}

      <h3 style="margin-top:18px">매도 계획</h3>
      ${ui.form([
        { name: 'plan.sellDate', label: '매도 예정일(잔금)', type: 'date' },
        { name: 'plan.sellPrice', label: '예상 매도가', type: 'money' },
        { name: 'plan.note', label: '메모' },
        { name: 'soldDate', label: '실제 매도 완료일', type: 'date', hint: '팔았으면 입력(기록은 남김)' },
      ], re)}

      <details style="margin-top:18px"><summary>규제지역·특례 직접 지정(고급)</summary>
      ${ui.form([
        { name: 'adjustedAtAcq', label: '취득 당시 조정대상지역', type: 'select', options: triOpts },
        { name: 'regulatedOverride', label: '현재 조정대상지역', type: 'select', options: triOpts },
        { name: 'speculativeOverride', label: '투기과열지구', type: 'select', options: triOpts },
        { name: 'landPermitOverride', label: '토지거래허가구역', type: 'select', options: triOpts },
        { name: 'resaleUntil', label: '분양권 전매제한 종료일', type: 'date' },
        { name: 'residenceDutyUntil', label: '실거주 의무 종료일', type: 'date' },
        { name: 'surchargeExempt', label: '중과 배제 주택(장기임대·지방 저가 등)', type: 'check' },
        { name: 'tempTwoHouse', label: '일시적 2주택으로 직접 지정', type: 'check' },
        { name: 'excludeFromCount', label: '주택 수에서 제외', type: 'check' },
        { name: 'residentException', label: '종부세 실거주 예외(부득이한 사유)', type: 'check' },
        { name: 'memo', label: '메모', type: 'textarea', full: true },
      ], Object.assign({}, re, { adjustedAtAcq: yesNo(re.adjustedAtAcq), regulatedOverride: yesNo(re.regulatedOverride), speculativeOverride: yesNo(re.speculativeOverride), landPermitOverride: yesNo(re.landPermitOverride) }))}
      </details>`;
  }
  function ownerRow(st, o, i) {
    return html`<div class="form" data-owner style="grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end;margin-bottom:6px">
      <label class="f"><span>소유자</span><select name="ownerId">${join(memberOpts(st), (m) => html`<option value="${m[0]}" ${m[0] === o.memberId ? raw('selected') : ''}>${m[1]}</option>`)}</select></label>
      <label class="f"><span>지분(%)</span><input name="ownerShare" type="number" step="0.01" inputmode="decimal" value="${o.share}" data-chg="re-share"></label>
      <button type="button" class="ghost sm" data-act="re-row-del" aria-label="소유자 ${i + 1} 삭제">삭제</button></div>`;
  }
  function residRow(p) {
    return html`<div class="form" data-resid style="grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:end;margin-bottom:6px">
      <label class="f"><span>전입일</span><input type="date" name="resFrom" value="${p.from || ''}"></label>
      <label class="f"><span>전출일(거주 중이면 비움)</span><input type="date" name="resTo" value="${p.to || ''}"></label>
      <button type="button" class="ghost sm" data-act="re-row-del">삭제</button></div>`;
  }
  function readForm(dlg, st, base) {
    const fields = [
      'name', 'type', 'complex', 'area:number', 'sido', 'sgg', 'address', 'acqDate', 'acqCause', 'acqPrice:money', 'expenses:money', 'giftFrom', 'donorAcqDate', 'donorAcqPrice:money', 'giftTaxPaid:money', 'decedentAcqDate',
      'marketPrice:money', 'marketAsOf', 'officialPrice:money', 'rental.isRented:check', 'rental.deposit:money', 'rental.monthly:money', 'rental.endDate',
      'redev.kind', 'redev.union', 'redev.project', 'redev.disposition', 'redev.construction', 'redev.completion', 'redev.transfer', 'redev.preValue:money', 'redev.exception',
      'plan.sellDate', 'plan.sellPrice:money', 'plan.note', 'soldDate', 'adjustedAtAcq', 'regulatedOverride', 'speculativeOverride', 'landPermitOverride', 'resaleUntil', 'residenceDutyUntil',
      'surchargeExempt:check', 'tempTwoHouse:check', 'excludeFromCount:check', 'residentException:check', 'memo:textarea',
    ].map((s) => { const [name, type] = s.split(':'); return { name, type: type || 'text' }; });
    const out = ui.read(dlg, fields, JSON.parse(JSON.stringify(base)));
    for (const k of ['adjustedAtAcq', 'regulatedOverride', 'speculativeOverride', 'landPermitOverride']) out[k] = toBool(out[k]);
    out.owners = Array.from(dlg.querySelectorAll('[data-owner]')).map((r) => ({ memberId: r.querySelector('[name=ownerId]').value, share: +r.querySelector('[name=ownerShare]').value || 0 })).filter((o) => o.memberId && o.share > 0);
    out.residence = Array.from(dlg.querySelectorAll('[data-resid]')).map((r) => ({ from: r.querySelector('[name=resFrom]').value, to: r.querySelector('[name=resTo]').value })).filter((p) => u.valid(p.from));
    out.lawdCd = RG.lawdCode(out.sido, out.sgg) || out.lawdCd || '';
    if (!out.marketAsOf && +out.marketPrice > 0) out.marketAsOf = u.today();
    return out;
  }
  function validate(re) {
    const errs = [];
    if (!re.name) errs.push('이름을 입력하세요.');
    if (!u.valid(re.acqDate)) errs.push('취득일을 입력하세요(취득 예정이면 예정일).');
    const sum = u.sum(re.owners, (o) => o.share);
    if (!re.owners.length) errs.push('소유자를 한 명 이상 지정하세요.');
    else if (Math.abs(sum - 100) > 0.01 && !(sum < 100 && re.partialOk)) errs.push(`지분 합계가 ${sum}%입니다. 가족 외 공유자가 있으면 그 사람을 '타인'으로 가족에 추가해 100%를 맞추세요.`);
    return errs;
  }
  function openForm(id) {
    const st = S.get();
    const base = id ? st.realEstates.find((x) => x.id === id) : { id: u.uid('re'), type: 'apt', sido: '서울특별시', sgg: '', acqCause: 'purchase', owners: [], residence: [], rental: { isRented: false }, redev: { kind: 'none' }, plan: {} };
    ui.modal({
      title: id ? `${nm(base)} 수정` : '부동산 추가',
      body: formBody(st, base),
      onMount: (dlg) => { updateShareSum(dlg); },
      actions: [{ label: '취소', kind: 'ghost' }, { label: '저장', kind: 'accent', onClick: (dlg) => {
        const re = readForm(dlg, st, base);
        const errs = validate(re);
        if (errs.length) { ui.toast(errs[0]); return false; }
        app.sel.re = re.id;
        app.commit((d) => { const i = d.realEstates.findIndex((x) => x.id === re.id); if (i >= 0) d.realEstates[i] = re; else d.realEstates.push(re); }, id ? '부동산 수정' : '부동산 추가');
        if (app.current() !== 'realestate') app.go('realestate');
        return true;
      } }],
    });
  }
  function updateShareSum(dlg) {
    const el = dlg.querySelector('#shareSum'); if (!el) return;
    const sum = u.sum(Array.from(dlg.querySelectorAll('[name=ownerShare]')), (i) => +i.value || 0);
    el.textContent = `지분 합계 ${Math.round(sum * 100) / 100}%` + (Math.abs(sum - 100) > 0.01 ? ' — 100%가 되어야 합니다' : '');
  }

  // ---------------- 동작 ----------------
  app.views.realestate = { render, after };
  app.acts['re-add'] = () => openForm(null);
  app.acts['re-edit'] = (el) => openForm(el.dataset.id);
  app.acts['re-back'] = () => { app.sel.re = null; app.render(); };
  app.acts['re-tab'] = (el) => { app.sel.reTab = el.dataset.tab; app.render(); };
  app.acts['re-del'] = (el) => {
    const re = S.get().realEstates.find((x) => x.id === el.dataset.id); if (!re) return;
    ui.modal({ title: '부동산 삭제', body: html`<p><b>${nm(re)}</b>을(를) 삭제합니다. 팔았다면 삭제 대신 '실제 매도 완료일'을 입력하면 기록이 남습니다.</p>`,
      actions: [{ label: '취소', kind: 'ghost' }, { label: '삭제', kind: 'danger', onClick: () => { app.commit((d) => { d.realEstates = d.realEstates.filter((x) => x.id !== re.id); }, '부동산 삭제'); app.sel.re = null; } }] });
  };
  app.acts['re-owner-add'] = (el) => {
    const dlg = el.closest('.dlg'); const box = dlg.querySelector('#owners');
    box.insertAdjacentHTML('beforeend', String(ownerRow(S.get(), { memberId: '', share: 0 }, box.children.length)));
    updateShareSum(dlg);
  };
  app.acts['re-resid-add'] = (el) => { const dlg = el.closest('.dlg'); dlg.querySelector('#resid').insertAdjacentHTML('beforeend', String(residRow({}))); };
  app.acts['re-row-del'] = (el) => { const dlg = el.closest('.dlg'); el.closest('[data-owner],[data-resid]').remove(); updateShareSum(dlg); };
  app.acts['re-share'] = (el) => updateShareSum(el.closest('.dlg'));
  app.acts['re-sido'] = (el) => {
    const dlg = el.closest('.dlg'); const sel = dlg.querySelector('[name=sgg]');
    sel.innerHTML = String(join(RG.sggList(el.value), (g) => html`<option value="${g[0]}">${g[0]}</option>`));
  };
  app.acts['re-taxin'] = () => {
    const d = document.getElementById('taxDate').value; const p = u.parseMoney(document.getElementById('taxPrice').value);
    if (u.valid(d)) app.sel.taxDate = d; if (!isNaN(p) && p > 0) app.sel.taxPrice = p;
    app.render();
  };
  app.acts['re-use-est'] = (el) => {
    const v = +el.dataset.v; if (!(v > 0)) return;
    app.commit((d) => { const re = d.realEstates.find((x) => x.id === el.dataset.id); if (re) { re.marketPrice = v; re.marketAsOf = AM.store.asOf(); re.marketSource = el.dataset.src || 'reb-index'; } }, '시세 반영');
  };

  // ---------- 한국부동산원·국토부 자료 ----------
  async function withBusy(el, fn) { const t = el.textContent; el.disabled = true; el.textContent = '불러오는 중…'; try { await fn(); } catch (e) { ui.toast(e.message || String(e), { ms: 7000 }); } finally { el.disabled = false; el.textContent = t; } }
  function saveIndex(id, res) {
    if (!res.series || res.series.length < 2) throw new Error(res.note || `'${res.region || ''}' 지역 자료를 찾지 못했습니다.`);
    app.commit((d) => { const re = d.realEstates.find((x) => x.id === id); if (re) re.index = { series: res.series, region: res.region, source: res.source || '한국부동산원', updatedAt: u.today() }; }, '가격지수 불러오기');
  }
  app.acts['reb-weekly'] = (el) => withBusy(el, async () => {
    const re = S.get().realEstates.find((x) => x.id === el.dataset.id);
    const res = await AM.reb.weeklyIndex(S.local().dataKey, re.sido, re.sgg, (p, n) => { el.textContent = `불러오는 중 ${p}/${n}`; });
    saveIndex(re.id, res);
  });
  app.acts['reb-rone'] = (el) => withBusy(el, async () => {
    const re = S.get().realEstates.find((x) => x.id === el.dataset.id); const L = S.local();
    const res = await AM.reb.roneIndex(L.roneKey, re.sido, re.sgg, L.roneStat, L.roneCycle);
    saveIndex(re.id, res);
  });
  app.acts['reb-trades'] = (el) => withBusy(el, async () => {
    const re = S.get().realEstates.find((x) => x.id === el.dataset.id);
    try { const r = await AM.reb.recentTrades(S.local().dataKey, re, 6, AM.store.asOf(), (p, n) => { el.textContent = `불러오는 중 ${p}/${n}`; }); app.sel.trades = Object.assign({ id: re.id }, r); }
    catch (e) { app.sel.trades = { id: re.id, error: e.message }; }
    app.render();
  });
  app.acts['reb-csv'] = async (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const re = S.get().realEstates.find((x) => x.id === el.dataset.id);
    const readAs = (enc) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error('파일을 읽지 못했습니다.')); r.readAsText(f, enc); });
    try {
      // R-ONE에서 받은 CSV는 EUC-KR인 경우가 있어 깨진 글자가 보이면 다시 읽는다
      let text = await readAs('utf-8'); if (/\uFFFD/.test(text)) text = await readAs('euc-kr');
      const res = AM.reb.csvSeries(text, re.sido, re.sgg);
      el.value = '';
      if (res.needPickRow) {
        ui.modal({ title: 'CSV에서 지역 줄 고르기', body: html`<p>'${re.sgg}' 줄을 자동으로 찾지 못했습니다. 이 부동산이 있는 지역을 고르세요.</p><label class="f"><span>지역</span><select id="csvRow">${join(res.labels, (l, i) => html`<option value="${i}">${l}</option>`)}</select></label>`,
          actions: [{ label: '취소', kind: 'ghost' }, { label: '가져오기', kind: 'accent', onClick: (dlg) => { const i = +dlg.querySelector('#csvRow').value; try { saveIndex(re.id, { series: res.pick(i), region: res.labels[i], source: 'CSV(R-ONE 등)' }); } catch (e) { ui.toast(e.message); } } }] });
        return;
      }
      if (res.needPick) {
        const cols = res.columns.map((c, i) => [i, c]).filter(([i]) => i !== res.dateCol);
        ui.modal({ title: 'CSV에서 지역 열 고르기', body: html`<p>'${re.sgg}' 열을 자동으로 찾지 못했습니다. 지수가 든 열을 고르세요.</p><label class="f"><span>열</span><select id="csvCol">${join(cols, (c) => html`<option value="${c[0]}">${c[1]}</option>`)}</select></label>`,
          actions: [{ label: '취소', kind: 'ghost' }, { label: '가져오기', kind: 'accent', onClick: (dlg) => { const col = +dlg.querySelector('#csvCol').value; try { saveIndex(re.id, { series: AM.reb.csvPick(res, col), region: res.columns[col], source: 'CSV(R-ONE 등)' }); } catch (e) { ui.toast(e.message); } } }] });
        return;
      }
      saveIndex(re.id, Object.assign(res, { source: 'CSV(R-ONE 등)' }));
    } catch (e) { ui.toast(e.message || String(e), { ms: 6000 }); }
  };
})(window.AM = window.AM || {});
