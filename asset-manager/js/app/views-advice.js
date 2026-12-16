/* 절세 조언: 세무서 직원의 눈으로 본 방어적·공격적 제안 + (claude.ai에서) Claude 검토. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};
  const RISK = { low: ['ok', '위험 낮음'], mid: ['cond', '검토 필요'], high: ['bad', '즉시 조치'] };

  function render(c) {
    const adv = c.advice();
    const tab = app.sel.advTab || 'defensive';
    const area = app.sel.advArea || '';
    const list = (tab === 'all' ? adv.all : adv[tab]).filter((a) => !area || a.area === area);
    const areas = Array.from(new Set(adv.all.map((a) => a.area)));
    const ai = app.sel.ai || {};
    return html`<section class="wrap sec">
      <h1>절세 조언</h1>
      <p class="mute" style="max-width:70ch">세무서 직원이 상담 창구에서 말해 줄 법한 내용으로 정리했습니다. <b>방어적</b>은 이미 받을 수 있는 혜택을 놓치지 않고 가산세·추징을 피하는 조언, <b>공격적</b>은 합법적인 범위에서 세금을 적극적으로 줄이되 비용·조건·사후검증 가능성이 따르는 조언입니다.</p>
      <div class="row" style="margin:12px 0">
        <div class="seg" role="group" aria-label="조언 구분">${join([['defensive', `방어적 ${adv.defensive.length}`], ['aggressive', `공격적 ${adv.aggressive.length}`], ['all', '전체']], ([k, l]) => html`<button type="button" aria-pressed="${k === tab}" data-act="adv-tab" data-tab="${k}">${l}</button>`)}</div>
        <span class="spacer"></span>
        <label class="ctl" style="color:var(--mute)"><span>분야</span><select data-chg="adv-area" style="min-height:40px;width:auto">${join([['', '전체']].concat(areas.map((a) => [a, a])), (o) => html`<option value="${o[0]}" ${o[0] === area ? raw('selected') : ''}>${o[1]}</option>`)}</select></label>
      </div>
      ${list.length ? html`<div class="grid g2">${join(list, (a) => card(c, a))}</div>` : html`<div class="empty">이 구분에 해당하는 조언이 없습니다.</div>`}

      <div class="panel" style="margin-top:24px" id="aiBox" ${app.flags.sample ? '' : raw('hidden')}>
        <header><h2>Claude에게 한 번 더 검토받기</h2><span class="small mute">이름 없이 계산 결과 요약만 보냅니다</span></header>
        <p class="small">위 조언 외에 놓친 절세 방법이나 주의할 점을 방어적·공격적으로 나눠 물어봅니다. 답은 참고용이며 법령 확인이 필요합니다.</p>
        <div class="row"><button type="button" class="accent" data-act="adv-ai" ${ai.busy ? raw('disabled') : ''}>${ai.busy ? '검토 중…' : '검토 요청'}</button></div>
        <div id="aiOut" style="margin-top:12px;white-space:pre-wrap"></div>
      </div>
      <p class="small mute" style="margin-top:16px">예상 절감액은 입력한 자료와 2026.12.15 기준 세법으로 계산한 추정치이며, 가격 변동·다른 세금(취득세·보유세)·개인 사정을 모두 반영하지는 못합니다. 실행 전에는 세무 전문가와 확인하세요.</p>
    </section>`;
  }

  function card(c, a) {
    const risk = RISK[a.risk] || RISK.low;
    const ref = (a.refs || [])[0];
    return html`<article class="adv">
      <div class="top">${a.style === 'defensive' ? ui.chip('info', '방어적') : ui.chip('acc', '공격적')}${ui.chip('line', a.area)}${ui.chip(risk[0], risk[1])}${a.due ? ui.chip('cond', '기한 ' + u.korDate(a.due)) : ''}</div>
      <h3>${a.title}</h3>
      ${a.saving ? html`<p class="save">${ui.won(a.saving)}<small>${a.savingNote || '예상 절감액'}</small></p>` : ''}
      <p style="margin:0">${a.body}</p>
      ${a.actions && a.actions.length ? html`<ul class="small">${join(a.actions, (x) => html`<li>${x}</li>`)}</ul>` : ''}
      <div class="memo"><b>세무서 직원 메모</b>${a.officer}</div>
      <div class="row"><span class="basis">근거: ${a.basis}</span><span class="spacer"></span>${ref ? html`<button type="button" class="link" data-act="adv-go" data-type="${ref.type}" data-id="${ref.id}">관련 항목 보기</button>` : ''}</div>
    </article>`;
  }

  // 개인 이름 없이 숫자 요약만 만든다
  function summary(c) {
    const st = c.st; const t = S.totals(); const adv = c.advice();
    const rel = (id) => { const m = st.members.find((x) => x.id === id); return m ? AM.family.relLabel(m.relation) + (m.birth ? `(만 ${u.age(m.birth, c.asOf)}세)` : '') : '?'; };
    const lines = [];
    lines.push(`기준일 ${c.asOf}. 가족: ${st.members.map((m) => rel(m.id)).join(', ')}`);
    lines.push(`순자산 ${u.wonShort(t.net)}, 부동산 ${u.wonShort(t.reVal)}, 금융 ${u.wonShort(t.fin)}, 부채 ${u.wonShort(t.debt)}, 임대보증금 ${u.wonShort(t.dep)}`);
    for (const re of st.realEstates.filter((x) => AM.property.ownedAt(x, c.asOf))) {
      const oh = AM.property.oneHouse(re, st, c.asOf);
      lines.push(`부동산: ${AM.property.typeLabel(re.type)} ${re.sido} ${re.sgg}, 소유 ${re.owners.map((o) => rel(o.memberId) + ' ' + o.share + '%').join('/')}, 취득 ${re.acqDate} ${u.wonShort(+re.acqPrice)}, 시세 ${u.wonShort(+re.marketPrice)}, 공시 ${u.wonShort(+re.officialPrice)}, 거주 ${oh.resYears.toFixed(1)}년, 가구 주택 ${oh.count}채${re.rental && re.rental.isRented ? ', 임대 중' : ''}${re.redev && re.redev.kind !== 'none' ? ', ' + AM.catalog.REDEV_KIND[re.redev.kind] + ' 진행' : ''}${re.plan && re.plan.sellDate ? ', 매도 계획 ' + re.plan.sellDate : ''}`);
    }
    for (const m of st.movables) lines.push(`금융·동산: ${(AM.catalog.MOVABLE[m.category] || {}).label} ${rel(m.ownerId)} ${u.wonShort(+m.value)}${+m.cost ? ' (취득 ' + u.wonShort(+m.cost) + ')' : ''}`);
    for (const p of st.pensions || []) {
      const k = AM.pension.KIND[p.kind]; if (!k) continue;
      const yr = String(u.year(c.asOf));
      lines.push(`연금: ${k.label} ${rel(p.ownerId)} 평가 ${u.wonShort(+p.value || 0)}${(p.contrib || {})[yr] ? ', 올해 납입 ' + u.wonShort(+p.contrib[yr]) : ''}${+p.retirement ? ', 이연퇴직소득 ' + u.wonShort(+p.retirement) : ''}${p.retire && p.retire.date ? ', 퇴직 예정 ' + p.retire.date : ''}${p.plan ? `, ${p.plan.lump ? '일시금' : `${p.plan.startAge || 60}세부터 ${p.plan.lifetime ? '종신' : (p.plan.years || 20) + '년'}`} 수령 계획` : ''}`);
    }
    for (const m of st.members) if (m.income && +m.income.amount) lines.push(`소득: ${rel(m.id)} ${m.income.kind === 'global' ? '종합소득금액' : '총급여'} ${u.wonShort(+m.income.amount)}`);
    for (const g of st.gifts) lines.push(`증여: ${g.date} ${rel(g.donorId)}→${rel(g.recipientId)} ${u.wonShort(+g.value)}`);
    for (const sc of st.scenarios) { const r = c.inherit(sc); if (r) lines.push(`상속 가정: ${rel(sc.decedentId)} ${sc.date}, 과세표준 ${u.wonShort(r.base)}, 상속세 ${u.wonShort(r.payable)}`); }
    lines.push('이미 드린 조언 제목: ' + adv.all.map((a) => a.title).join(' / '));
    return lines.join('\n');
  }

  app.views.advice = { render, after(root) { const out = root.querySelector('#aiOut'); const ai = app.sel.ai || {}; if (out && ai.text) out.textContent = ai.text; } };
  app.acts['adv-tab'] = (el) => { app.sel.advTab = el.dataset.tab; app.render(); };
  app.acts['adv-area'] = (el) => { app.sel.advArea = el.value; app.render(); };
  app.acts['adv-go'] = (el) => {
    const t = el.dataset.type, id = el.dataset.id;
    if (t === 're') { app.sel.re = id; app.sel.reTab = 'tax'; app.sel.taxDate = null; app.sel.taxPrice = null; app.go('realestate'); }
    else if (t === 'gift') app.go('gifts');
    else if (t === 'scenario') { app.sel.sc = id; app.go('inheritance'); }
    else if (t === 'movable') app.go('money');
    else if (t === 'pension') { app.sel.pn = id || null; app.go('pension'); }
  };
  app.acts['adv-ai'] = async () => {
    const sample = app.flags.sampleFn; if (!sample) return;
    const c = app.ctx();
    app.sel.ai = { busy: true, text: '' }; app.render();
    const prompt = `당신은 한국 국세청 상담 직원입니다. 2026년 12월 15일 시행·국회 통과 세법 기준으로, 아래 가족 자산 요약을 보고 이미 드린 조언에 없는 절세 방법과 주의사항을 제안하세요.
형식: '방어적' 3개, '공격적' 3개. 각 항목은 한 줄 제목, 두세 문장 설명, 근거 법조문. 확실하지 않은 개정 사항은 '확인 필요'라고 표시하세요. 탈세나 차명·가장거래는 제안하지 마세요.

${summary(c)}`;
    try {
      const out = document.getElementById('aiOut');
      const r = await sample(prompt, { modelTier: 'default', onText: ({ text }) => { app.sel.ai.text = text; if (out) out.textContent = text; } });
      app.sel.ai = { busy: false, text: r.text };
    } catch (e) {
      app.sel.ai = { busy: false, text: e && e.code === 'rate_limited' ? '요청이 많습니다. 잠시 후 다시 시도하세요.' : (e && e.code === 'not_granted' ? 'Claude 사용이 허용되지 않았습니다.' : '검토를 받지 못했습니다: ' + ((e && e.message) || e)) };
      if (e && e.code === 'not_granted') app.flags.sample = false;
    }
    app.render();
  };

  // claude.ai에서만: Claude 검토 기능 켜기
  (async () => {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return;
      const s = await window.claude.use('sample');
      if (s) { app.flags.sample = true; app.flags.sampleFn = s; if (app.current && app.current() === 'advice') app.render(); }
    } catch (e) { /* 없으면 숨김 */ }
  })();
})(window.AM = window.AM || {});
