/* 금융·동산과 부채. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, C = AM.catalog;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};

  function render(c) {
    const st = c.st; const t = S.totals();
    const groups = {};
    for (const m of st.movables) { const g = (C.MOVABLE[m.category] || C.MOVABLE.other).group; (groups[g] = groups[g] || []).push(m); }
    const inScope = (id) => c.ids.includes(id);
    const sumScope = (arr, f) => u.sum(arr.filter((x) => inScope(x.ownerId)), f);
    const lb = st.liabilities;
    const deposits = st.realEstates.filter((re) => AM.property.ownedAt(re, c.asOf) && re.rental && re.rental.isRented && +re.rental.deposit > 0);
    return html`<section class="wrap sec">
      <header class="row"><h1 style="margin:0">금융·동산과 부채</h1><span class="spacer"></span><button type="button" class="accent" data-act="mv-add">자산 추가</button><button type="button" class="ghost" data-act="lb-add">부채 추가</button></header>
      <div class="kpis" style="margin:12px 0 4px">
        <div class="kpi"><p class="k">금융자산(${c.scope})</p><p class="v num">${ui.ws(t.fin)}</p><p class="d">상속 시 금융재산공제 대상</p></div>
        <div class="kpi"><p class="k">실물·기타</p><p class="v num">${ui.ws(t.other)}</p><p class="d">가상자산·자동차·회원권 등</p></div>
        <div class="kpi"><p class="k">평가손익</p><p class="v num">${ui.ws(sumScope(st.movables, (m) => (+m.value || 0) - (+m.cost || +m.value || 0)))}</p><p class="d">취득가 입력분 기준</p></div>
        <div class="kpi"><p class="k">부채</p><p class="v num">${ui.ws(t.debt)}</p><p class="d">임대보증금 ${ui.ws(t.dep)} 별도</p></div>
      </div>
      <p class="callout" style="margin-top:12px">연금저축·IRP·퇴직연금(DB·DC)·연금보험은 <a href="#pension">연금 화면</a>에서 따로 관리합니다. 세액공제 한도, 퇴직소득세, 수령 계획을 거기서 계산합니다.</p>
      ${Object.keys(groups).length ? join(Object.keys(groups), (g) => html`<div class="panel" style="margin-top:16px"><header><h2>${g}</h2><span class="mute small">${c.scope} ${ui.won(sumScope(groups[g], (m) => +m.value || 0))}</span></header>
        <table class="stack"><thead><tr><th>이름</th><th>종류</th><th>명의</th><th class="n">평가액</th><th class="n">취득가</th><th class="n">손익</th><th>만기</th></tr></thead>
        <tbody>${join(groups[g], (m) => html`<tr class="click" tabindex="0" data-act="mv-edit" data-id="${m.id}" style="${inScope(m.ownerId) ? '' : 'opacity:.6'}">
          <td data-l="이름"><b>${m.name || '—'}</b></td><td data-l="종류">${(C.MOVABLE[m.category] || C.MOVABLE.other).label}</td><td data-l="명의">${c.memberName(m.ownerId)}</td>
          <td class="n" data-l="평가액">${ui.won(+m.value || 0)}</td><td class="n" data-l="취득가">${+m.cost ? ui.won(+m.cost) : '—'}</td>
          <td class="n" data-l="손익">${+m.cost ? ui.won((+m.value || 0) - (+m.cost || 0)) : '—'}</td><td data-l="만기">${m.maturity ? u.korDate(m.maturity) : ''}</td></tr>`)}</tbody></table></div>`)
        : html`<div class="empty" style="margin-top:16px">금융자산이 없습니다. <button type="button" class="link" data-act="mv-add">추가</button></div>`}
      <div class="panel" style="margin-top:16px"><header><h2>부채</h2><span class="mute small">${c.scope} ${ui.won(t.debt)}</span></header>
        ${lb.length ? html`<table class="stack"><thead><tr><th>이름</th><th>종류</th><th>명의</th><th class="n">잔액</th><th class="n">금리</th><th>만기</th></tr></thead><tbody>${join(lb, (l) => html`<tr class="click" tabindex="0" data-act="lb-edit" data-id="${l.id}" style="${inScope(l.ownerId) ? '' : 'opacity:.6'}">
          <td data-l="이름"><b>${l.name || '—'}</b></td><td data-l="종류">${C.LIABILITY[l.type] || '기타'}</td><td data-l="명의">${c.memberName(l.ownerId)}</td><td class="n" data-l="잔액">${ui.won(+l.balance || 0)}</td><td class="n" data-l="금리">${l.rate ? u.pct(l.rate, 2) : '—'}</td><td data-l="만기">${l.maturity ? u.korDate(l.maturity) : ''}</td></tr>`)}</tbody></table>` : html`<p class="mute">등록한 부채가 없습니다.</p>`}
        ${deposits.length ? html`<h3 style="margin-top:14px">임대보증금(부동산에서 자동 집계)</h3><ul class="list-plain">${join(deposits, (re) => html`<li>${re.name}: ${ui.won(+re.rental.deposit)} · 만기 ${u.korDate(re.rental.endDate)}</li>`)}</ul>` : ''}
        <p class="small mute">가족에게 빌린 돈은 차용증·이자 지급 기록이 있어야 부채로 인정됩니다(적정이자율 ${u.pct(AM.rules.gift.loanRate, 1)}).</p>
      </div>
    </section>`;
  }

  const mvFields = (st) => [
    { name: 'name', label: '이름', placeholder: '예: ○○증권 계좌' },
    { name: 'category', label: '종류', type: 'select', options: Object.keys(C.MOVABLE).filter((k) => k !== 'pension').map((k) => [k, C.MOVABLE[k].label]), hint: '연금저축·IRP·연금보험은 연금 화면에서 넣습니다' },
    { name: 'ownerId', label: '명의자', type: 'select', options: st.members.map((m) => [m.id, m.name || AM.family.relLabel(m.relation)]) },
    { name: 'value', label: '현재 평가액', type: 'money' },
    { name: 'cost', label: '취득가(원금)', type: 'money', hint: '해외주식·가상자산 양도차익 계산용' },
    { name: 'maturity', label: '만기일', type: 'date' },
    { name: 'memo', label: '메모', type: 'textarea', full: true },
  ];
  const lbFields = (st) => [
    { name: 'name', label: '이름', placeholder: '예: 주택담보대출' },
    { name: 'type', label: '종류', type: 'select', options: Object.entries(C.LIABILITY) },
    { name: 'ownerId', label: '채무자', type: 'select', options: st.members.map((m) => [m.id, m.name || AM.family.relLabel(m.relation)]) },
    { name: 'balance', label: '잔액', type: 'money' },
    { name: 'rate', label: '금리(%)', type: 'pct', step: '0.01' },
    { name: 'maturity', label: '만기일', type: 'date' },
    { name: 'reId', label: '담보 부동산', type: 'select', options: [['', '—']].concat(st.realEstates.map((r) => [r.id, r.name])) },
    { name: 'memo', label: '메모', type: 'textarea', full: true },
  ];
  function edit(kind, id) {
    const st = S.get(); const coll = kind === 'mv' ? 'movables' : 'liabilities';
    const fields = kind === 'mv' ? mvFields(st) : lbFields(st);
    const self = (st.members.find((m) => m.relation === 'self') || {}).id;
    const base = id ? st[coll].find((x) => x.id === id) : (kind === 'mv' ? { id: u.uid('mv'), category: 'deposit', ownerId: self } : { id: u.uid('lb'), type: 'mortgage', ownerId: self });
    const label = kind === 'mv' ? '자산' : '부채';
    const actions = [{ label: '취소', kind: 'ghost' }];
    if (id) actions.unshift({ label: '삭제', kind: 'danger', onClick: () => { app.commit((d) => { d[coll] = d[coll].filter((x) => x.id !== id); }, `${label} 삭제`); } });
    actions.push({ label: '저장', kind: 'accent', onClick: (dlg) => {
      const v = ui.read(dlg, fields, JSON.parse(JSON.stringify(base)));
      if (!v.name) { ui.toast('이름을 입력하세요.'); return false; }
      app.commit((d) => { const i = d[coll].findIndex((x) => x.id === v.id); if (i >= 0) d[coll][i] = v; else d[coll].push(v); }, `${label} ${id ? '수정' : '추가'}`);
    } });
    ui.modal({ title: `${label} ${id ? '수정' : '추가'}`, body: ui.form(fields, base), actions });
  }

  app.views.money = { render };
  app.acts['mv-add'] = () => edit('mv');
  app.acts['mv-edit'] = (el) => edit('mv', el.dataset.id);
  app.acts['lb-add'] = () => edit('lb');
  app.acts['lb-edit'] = (el) => edit('lb', el.dataset.id);
})(window.AM = window.AM || {});
