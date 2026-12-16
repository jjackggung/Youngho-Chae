/* 한눈에: 순자산, 가장 큰 절세 기회, 부동산별 '언제 팔면 세금이 얼마' 작은 차트, 챙길 일과 일정. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, P = AM.property;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};

  function render(c) {
    const st = c.st; const t = S.totals();
    const adv = c.advice();
    const top = adv.all.filter((a) => a.saving > 0).sort((a, b) => b.saving - a.saving)[0];
    const now = c.holding(u.year(c.asOf)); const next = c.holding(u.year(c.asOf) + 1);
    const sc = st.scenarios[0]; const inh = sc ? c.inherit(sc) : null;
    const props = t.reRows.filter((x) => +x.re.marketPrice > 0).map((x) => x.re);
    const upcoming = c.timeline(2).filter((e) => e.kind !== 'calendar' || u.diffDays(c.asOf, e.date) <= 45).slice(0, 7);
    const urgent = adv.defensive.slice(0, 3).concat(adv.aggressive.slice(0, 2));
    const reShare = t.assets > 0 ? t.reVal / t.assets : 0;

    const blank = !st.realEstates.length && !st.movables.length && !st.gifts.length && !(st.pensions || []).length;
    const pen = c.pension();
    const hero = blank ? html`
      <p class="kicker">${u.korDate(c.asOf)} 기준 · 처음 시작</p>
      <h1>자산을 넣으면 <span class="hl">세금과 절세 기회</span>를 계산합니다</h1>
      <p class="lede">가족 → 부동산 → 금융·부채 → 연금 → 증여 기록 순서로 넣으면, 매매 가능 여부와 매도 시점별 양도세, 연금 세액공제와 수령 계획, 증여공제 회복일, 상속세, 보유세와 절세 조언이 자동으로 채워집니다.</p>
      <ol class="start">
        <li><a href="#data">가족 구성원</a><span>관계·생년월일로 공제와 세대를 판단</span></li>
        <li><button type="button" class="link" data-act="re-add">부동산 추가</button><span>지분·취득일·재건축 단계</span></li>
        <li><button type="button" class="link" data-act="mv-add">금융·부채 추가</button><span>예금·주식·대출</span></li>
        <li><button type="button" class="link" data-act="pn-add">연금 추가</button><span>연금저축·IRP·퇴직연금·연금보험</span></li>
        <li><button type="button" class="link" data-act="gift-add">증여 기록 추가</button><span>10년 합산·공제 회복일</span></li>
      </ol>
      <p class="sample">먼저 둘러보고 싶다면 <button type="button" class="link" data-act="data-sample">예시 가족 자료 보기</button></p>` : html`
      <p class="kicker">${c.scope} · ${u.korDate(c.asOf)} 기준</p>
      <h1>순자산 ${ui.ws(t.net)}${top ? html`, <span class="hl">절세 기회 ${ui.ws(top.saving)}</span>` : ''}</h1>
      <p class="lede">${top ? html`가장 큰 기회는 <b>${top.title}</b>입니다. ` : ''}방어적 조언 ${adv.defensive.length}건, 공격적 조언 ${adv.aggressive.length}건을 세무서 직원의 눈으로 정리했습니다.</p>
      ${st.meta.sample ? html`<p class="sample">지금 보이는 숫자는 예시 가족의 자료입니다. <button type="button" class="link" data-act="start-empty">내 자료로 새로 시작</button></p>` : ''}`;
    return html`
    <section class="hero"><div class="wrap">${hero}</div></section>
    <div class="hero-pad"></div>
    <div class="wrap overlap">
      <div class="kpis">
        <div class="kpi"><p class="k">순자산</p><p class="v num">${ui.ws(t.net)}</p><p class="d">자산 ${ui.ws(t.assets)} − 부채·보증금 ${ui.ws(t.liab)}</p></div>
        <div class="kpi"><p class="k">부동산(지분 기준)</p><p class="v num">${ui.ws(t.reVal)}</p><p class="d">총자산의 ${u.pct(reShare, 0)} · ${t.reRows.length}건</p></div>
        <div class="kpi"><p class="k">금융자산</p><p class="v num">${ui.ws(t.fin)}</p><p class="d">실물·기타 ${ui.ws(t.other)}</p></div>
        <div class="kpi"><p class="k">연금(퇴직·개인)</p><p class="v num">${ui.ws(t.pen)}</p><p class="d">${pen && pen.fill > 0 ? html`올해 더 내면 <b class="accent">${ui.ws(pen.fill)}</b> 환급 · <a href="#pension">한도 보기</a>` : html`<a href="#pension">${t.pn.length ? `계좌 ${t.pn.length}개 · 수령 계획 보기` : '연금 추가하기'}</a>`}</p></div>
        <div class="kpi"><p class="k">${u.year(c.asOf)}년 보유세(가구)</p><p class="v num">${ui.ws(now ? now.totalHH : 0)}</p><p class="d">${u.year(c.asOf) + 1}년 ${next ? ui.ws(next.totalHH) : '—'} 예상${next && now && next.totalHH !== now.totalHH ? html` (<b class="${next.totalHH > now.totalHH ? 'accent' : ''}">${next.totalHH > now.totalHH ? '+' : ''}${ui.ws(next.totalHH - now.totalHH)}</b>)` : ''}</p></div>
        ${inh ? html`<div class="kpi hot"><p class="k">${sc.name || '상속'} 상속세</p><p class="v num">${ui.ws(inh.payable)}</p><p class="d">${u.korDate(sc.date)} 개시 가정 · 실효세율 ${u.pct(inh.effective, 1)}</p></div>` : html`<div class="kpi"><p class="k">상속세 가정</p><p class="v num">—</p><p class="d"><a href="#inheritance">상속 시나리오 만들기</a></p></div>`}
      </div>

      <section class="sec">
        <header><h2>언제 팔면 세금이 얼마인가요</h2><span class="mute small">앞으로 36개월, 같은 가격 가정 · 붉은 구간은 매매 제한 · 점은 세금이 가장 적은 날</span></header>
        ${props.length ? html`<div class="sm-row" id="smRow">${join(props, (re) => smCard(c, re))}</div>` : html`<div class="empty">시세를 넣은 부동산이 없습니다. <a href="#realestate">부동산 추가</a></div>`}
      </section>

      <section class="sec grid g2">
        <div class="panel">
          <header><h2>지금 챙길 것</h2><a href="#advice">조언 전체</a></header>
          <ul class="list-plain">${join(urgent, (a) => html`<li><div class="row">${a.style === 'defensive' ? ui.chip('info', '방어적') : ui.chip('acc', '공격적')}<b>${a.title}</b></div>${a.saving ? html`<div class="small">예상 절감 <b class="accent">${ui.won(a.saving)}</b></div>` : ''}</li>`)}</ul>
        </div>
        <div class="panel">
          <header><h2>다가오는 일정</h2><a href="#timeline">일정 전체</a></header>
          <ul class="list-plain">${join(upcoming, (e) => html`<li><div class="row"><b class="num">${u.korDate(e.date)}</b><span class="mute small">D-${Math.max(0, u.diffDays(c.asOf, e.date))}</span></div><div>${e.asset ? html`<span class="mute">${e.asset} · </span>` : ''}${e.title}</div></li>`)}</ul>
        </div>
      </section>

      <section class="sec">
        <header><h2>자산 구성</h2><span class="mute small">${c.scope}, 부채에는 임대보증금 포함</span></header>
        <div class="panel">${t.assets > 0 || t.debt > 0 ? composition(t) : html`<p class="mute" style="margin:0">자산을 넣으면 부동산·현금성·투자·절세계좌·연금·부채 비중이 여기에 보입니다.</p>`}</div>
      </section>
    </div>`;
  }

  function composition(t) {
    const cat = {};
    for (const m of t.mv) { const k = (AM.catalog.MOVABLE[m.category] || { group: '기타' }).group; cat[k] = (cat[k] || 0) + (+m.value || 0); }
    const rows = [{ label: '부동산', value: t.reVal }].concat(Object.keys(cat).map((k) => ({ label: k, value: cat[k] })), [{ label: '연금', value: t.pen }]);
    rows.push({ label: '대출 등 부채', value: t.debt, cls: 's2' }, { label: '임대보증금', value: t.dep, cls: 's2' });
    return ui.bars(rows.filter((r) => r.value > 0).map((r) => ({ label: r.label, value: r.value, cls: r.cls, text: ui.ws(r.value) })));
  }

  function smCard(c, re) {
    const sell = c.sell(re); const sc = c.scan(re, 36);
    const first = sc.points[0]; const best = sc.bestOk;
    const own = (re.owners || []).filter((o) => c.ids.includes(o.memberId)).map((o) => `${c.memberName(o.memberId)} ${o.share}%`).join(', ');
    return html`<a class="sm" href="#realestate" data-act="open-re" data-id="${re.id}">
      <div class="t"><b>${re.name || P.typeLabel(re.type)}</b>${ui.sellChip(sell.status)}</div>
      <div class="meta">${re.sgg || ''} · ${own || '지분 없음'} · 시세 ${ui.ws(+re.marketPrice)}</div>
      <div class="chart" data-sm="${re.id}" style="height:120px"></div>
      <div class="best">${best ? (first && best.date !== first.date && first.tax - best.tax > 1e6
        ? html`이번 달 ${ui.ws(first.tax)} → <b>${u.korDate(best.date)} ${ui.ws(best.tax)}</b>`
        : html`지금 팔면 세금 <b>${ui.ws(first ? first.tax : 0)}</b>${sell.status === 'restricted' && sell.nextFree ? html` · 제한 해제 예상 ${u.korDate(sell.nextFree)}` : ''}`) : html`36개월 안에 매매 가능한 날이 없습니다${sell.nextFree ? html` · ${u.korDate(sell.nextFree)}부터 예외 검토` : ''}`}</div>
    </a>`;
  }

  function after(root, c) {
    const t = S.totals();
    const props = t.reRows.filter((x) => +x.re.marketPrice > 0).map((x) => x.re);
    const scans = props.map((re) => ({ re, sc: c.scan(re, 36) }));
    const yMax = Math.max(1, ...scans.flatMap((x) => x.sc.points.map((p) => p.tax)));
    for (const { re, sc } of scans) {
      const el = root.querySelector(`[data-sm="${CSS.escape(re.id)}"]`); if (!el) continue;
      const bands = []; let open = null;
      for (const p of sc.points) { if (!p.ok && !open) open = p.date; if (p.ok && open) { bands.push({ from: open, to: p.date, label: '매매 제한' }); open = null; } }
      if (open) bands.push({ from: open, to: sc.points[sc.points.length - 1].date, label: '매매 제한' });
      ui.lineChart(el, {
        small: true, height: 120, yMin: 0, yMax, label: `${re.name} 매도 시점별 세금`,
        series: [{ name: '세금', color: 'var(--s1)', points: sc.points.map((p) => ({ x: p.date, y: p.tax })) }],
        marks: sc.bestOk ? [{ x: sc.bestOk.date, y: sc.bestOk.tax, accent: true }] : [], bands,
        tip: (x, vals) => { const p = sc.points.find((q) => q.date === x); return [u.korDate(x) + (p && !p.ok ? ' (매매 제한)' : ''), '세금 ' + ui.won(vals[0].p.y), p && p.why ? p.why : '']; },
      });
    }
  }

  app.views.home = { render, after };
  app.acts['open-re'] = (el) => { app.sel.re = el.dataset.id; app.sel.reTab = 'sell'; app.sel.taxDate = null; app.sel.taxPrice = null; app.sel.trades = null; if (app.current() === 'realestate') app.render(); else app.go('realestate'); };
  app.acts['start-empty'] = () => {
    ui.modal({
      title: '내 자료로 새로 시작',
      body: html`<p>예시 가족 자료를 지우고 빈 상태로 시작합니다. 지금 화면의 예시 자료는 되돌리기로 다시 불러올 수 있습니다.</p><p class="mute small">가족 구성원부터 입력하면 증여공제·상속인·1세대 주택 수가 자동으로 계산됩니다.</p>`,
      actions: [{ label: '취소', kind: 'ghost' }, { label: '빈 상태로 시작', kind: 'accent', onClick: () => { S.replace(AM.sample.empty(), '예시 지우기'); app.sel = {}; location.hash = 'data'; ui.toast('빈 상태로 시작합니다. 가족 구성원부터 입력하세요.'); } }],
    });
  };
})(window.AM = window.AM || {});
