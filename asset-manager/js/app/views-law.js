/* 세법: 계산에 쓰는 현행 규칙, 변경 예정·논의 중인 개정, 참고자료. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, R = AM.rules;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};

  const pctr = (x) => u.pct(x, x * 100 % 1 ? 1 : 0);
  function brackets(rows, unit) {
    let prev = 0;
    return html`<table><thead><tr><th>과세표준</th><th class="n">세율</th><th class="n">누진공제</th></tr></thead><tbody>${join(rows, ([lim, rate, ded]) => { const r = html`<tr><td>${ui.ws(prev)} 초과 ${lim === Infinity ? '' : '~ ' + ui.ws(lim) + ' 이하'}</td><td class="n">${pctr(rate)}</td><td class="n">${ded ? ui.ws(ded) : '—'}</td></tr>`; prev = lim; return r; })}</tbody></table>`;
  }

  function render(c) {
    const days = u.diffDays(R.meta.verifiedAt, u.today());
    const order = { passed: 0, proposed: 1, discussed: 2 };
    const pend = R.pending.slice().sort((a, b) => (order[a.status] - order[b.status]) || u.cmp(a.effective || '9999-12-31', b.effective || '9999-12-31'));
    const comp = R.holding.comp;
    const srcGroups = {}; for (const k of Object.keys(R.sources)) { const s = R.sources[k]; (srcGroups[s.kind] = srcGroups[s.kind] || []).push(s); }
    return html`<section class="wrap sec">
      <h1>세법</h1>
      <p>${R.meta.label} 세법으로 계산합니다. ${R.meta.note}</p>
      ${days > R.meta.staleAfterDays ? html`<p class="callout warn"><b>세법 자료가 ${days}일 지났습니다.</b> 아래 참고자료에서 최신 개정을 확인하세요.</p>` : html`<p class="small mute">자료 확인일로부터 ${Math.max(0, days)}일 지났습니다. ${R.meta.staleAfterDays}일이 넘으면 화면 위에 알림이 뜹니다.</p>`}

      <h2 style="margin-top:22px">바뀌는 세법</h2>
      <p class="small mute">국회를 통과한 개정은 시행일부터 계산에 반영합니다. 정부안·논의 단계는 '미확정 세법도 반영'을 켰을 때만(정부안 일부) 반영하거나 표시만 합니다.</p>
      <div class="grid g2">${join(pend, (p) => html`<article class="adv">
        <div class="top">${ui.statusChip(p.status)}${ui.chip('line', p.area)}${p.effective ? ui.chip('line', u.korDate(p.effective) + ' 시행') : ''}</div>
        <h3>${p.title}</h3><p style="margin:0">${p.summary}</p>
        ${R.sources[p.source] ? html`<p class="basis">출처: <a href="${R.sources[p.source].u}" rel="noopener" target="_blank">${R.sources[p.source].t}</a></p>` : ''}
      </article>`)}</div>

      <h2 style="margin-top:26px">계산에 쓰는 현행 규칙</h2>
      <div class="grid g2">
        <div class="panel"><h3>양도소득세 기본세율(지방소득세 10% 별도)</h3>${brackets(R.brackets.income)}</div>
        <div class="panel"><h3>상속세·증여세 세율</h3>${brackets(R.brackets.giftInherit)}
          <h3 style="margin-top:12px">증여재산공제(10년 합계)</h3><dl class="kv"><dt>배우자</dt><dd>6억</dd><dt>직계존속 → 성년 자녀</dt><dd>5,000만</dd><dt>직계존속 → 미성년 자녀</dt><dd>2,000만</dd><dt>자녀 → 부모</dt><dd>5,000만</dd><dt>기타 친족</dt><dd>1,000만</dd><dt>혼인·출산(평생, 2024~)</dt><dd>1억</dd></dl></div>
        <div class="panel"><h3>다주택 중과(조정대상지역, 양도일 기준)</h3>
          <table><thead><tr><th>기간</th><th class="n">2주택</th><th class="n">3주택+</th><th>상태</th></tr></thead><tbody>${join(R.transfer.surcharge, (s) => html`<tr><td>${u.korDate(s.from)} ~ ${s.to ? u.korDate(s.to) : ''}</td><td class="n">+${u.pct(s.two, 0)}p</td><td class="n">+${u.pct(s.three, 0)}p</td><td>${ui.statusChip(s.status)}</td></tr>`)}</tbody></table>
          <p class="small mute">중과 대상은 장기보유특별공제를 받지 못합니다. ${R.transfer.surcharge[2].retro.note}</p></div>
        <div class="panel"><h3>1세대1주택 장기보유특별공제(표2)</h3>
          <table><thead><tr><th>양도 시기</th><th>보유</th><th>거주</th><th class="n">공제액 한도</th></tr></thead><tbody>${join(R.transfer.ltOneHouse, (s) => html`<tr><td>${s.from ? u.korDate(s.from) + ' ~' : '~ ' + u.korDate(s.to)}</td><td>연 ${pctr(s.holdPerYear)} (최대 ${pctr(s.holdMax)})</td><td>연 ${pctr(s.resPerYear)} (최대 ${pctr(s.resMax)})</td><td class="n">${s.cap ? ui.ws(s.cap) : '없음'}</td></tr>`)}</tbody></table>
          <p class="small mute">2년 이상 거주해야 표2를 적용합니다. 3년 이상 보유부터 공제합니다(거주 2~3년은 별도 비율).</p></div>
        <div class="panel"><h3>종합부동산세(주택)</h3>
          <table><thead><tr><th></th>${join(comp, (r) => html`<th class="n">${r.year}년</th>`)}</tr></thead><tbody>
            <tr><td>기본공제(일반)</td>${join(comp, (r) => html`<td class="n">${ui.ws(r.deduct)}</td>`)}</tr>
            <tr><td>1세대1주택 실거주</td>${join(comp, (r) => html`<td class="n">${ui.ws(r.oneHouseResident)}</td>`)}</tr>
            <tr><td>1세대1주택 비거주</td>${join(comp, (r) => html`<td class="n">${ui.ws(r.oneHouse)}${r.cutoffNonResident ? html`<div class="small mute">공시 ${ui.ws(r.cutoffNonResident)} 이하 비과세</div>` : ''}</td>`)}</tr>
            <tr><td>공정시장가액비율</td>${join(comp, (r) => html`<td class="n">${pctr(r.fmr)}</td>`)}</tr>
            <tr><td>세율(과표 12~25억, 1·2주택)</td>${join(comp, (r) => html`<td class="n">${pctr(r.rates2[3][1])}</td>`)}</tr>
          </tbody></table>
          <p class="small mute">${R.holding.residentException}. 세부담상한 150%.</p></div>
        <div class="panel"><h3>상속공제</h3><dl class="kv"><dt>일괄공제(또는 기초 2억+인적공제)</dt><dd>5억</dd><dt>배우자 상속공제</dt><dd>5억~30억</dd><dt>금융재산 상속공제</dt><dd>최대 2억</dd><dt>동거주택 상속공제</dt><dd>최대 6억</dd><dt>사전증여 합산(상속인/비상속인)</dt><dd>10년/5년</dd><dt>신고기한</dt><dd>개시 달 말일부터 6개월</dd></dl></div>
      </div>

      <h2 style="margin-top:26px">재건축·재개발 조합원 지위양도 제한</h2>
      <div class="panel"><p>투기과열지구에서는 재건축은 <b>조합설립인가 후</b>, 재개발은 <b>관리처분계획인가 후</b> 산 사람이 조합원이 될 수 없습니다(도시정비법 제39조②). 예외: 1세대1주택자로 10년 보유·5년 거주, 조합설립 후 3년 내 사업시행인가 신청이 없을 때, 사업시행인가 후 3년 내 착공하지 못했을 때, 착공 후 3년 내 준공되지 않았을 때(각각 3년 이상 소유), 상속·이혼·근무지 이전·해외 이주 등, 경매·공매, 지정 전 계약 후 60일 내 신고. 관리처분 분양대상자는 5년간 다른 투기과열지구 정비사업 재분양 신청이 제한됩니다.</p></div>

      <h2 style="margin-top:26px">참고자료</h2>
      <div class="grid g3">${join(['공식', '전문가', '보도'], (k) => srcGroups[k] ? html`<div class="panel"><h3>${k === '공식' ? '정부·공공기관' : k === '전문가' ? '전문가 자료' : '언론 보도(개정 내용 확인용)'}</h3><ul class="list-plain">${join(srcGroups[k], (s) => html`<li><a href="${s.u}" rel="noopener" target="_blank">${s.t}</a></li>`)}</ul></div>` : '')}</div>
      <p class="callout" style="margin-top:16px">이 도구는 세무 상담이나 신고를 대신하지 않습니다. 같은 사실관계라도 예규·판례에 따라 결과가 달라질 수 있으니, 큰 거래 전에는 국세청 126 상담이나 세무사의 확인을 받으세요.</p>
    </section>`;
  }

  app.views.law = { render };
})(window.AM = window.AM || {});
