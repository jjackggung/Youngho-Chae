/* 가족·데이터: 가족 구성원, 공공데이터 인증키, 백업·복원, 저장 위치. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, S = AM.store, F = AM.family;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};
  app.flags = app.flags || {};

  const HH = [['', '자동'], ['true', '같은 세대'], ['false', '별도 세대']];

  function render(c) {
    const st = c.st; const L = S.local();
    const remote = app.flags.remote;
    const storage = remote === 'ready' ? '내 claude.ai 계정의 비공개 저장소에 저장됩니다(다른 사람은 볼 수 없음).' : remote === 'connecting' || remote === 'slow' ? '계정 저장소에 연결하는 중입니다…' : '이 브라우저에만 저장됩니다. 다른 기기로 옮기려면 백업 파일을 쓰세요.';
    return html`<section class="wrap sec">
      <h1>가족·데이터</h1>
      <div class="panel">
        <header><h2>가족 구성원</h2><button type="button" class="accent sm" data-act="mem-add">구성원 추가</button></header>
        <p class="small mute">관계와 생년월일로 증여공제 구분(배우자·직계존비속·기타 친족), 미성년 여부, 상속인 순위, 1세대(같은 세대) 주택 수를 자동 판단합니다. 30세 미만 미혼 자녀는 소득이 없으면 따로 살아도 같은 세대로 볼 수 있어 '같은 세대'로 지정하세요.</p>
        <table class="stack"><thead><tr><th>이름</th><th>관계</th><th>생년월일</th><th>세대</th><th>명의 자산</th></tr></thead><tbody>${join(st.members, (m) => {
          const reN = st.realEstates.filter((r) => (r.owners || []).some((o) => o.memberId === m.id)).length;
          const mvN = st.movables.filter((x) => x.ownerId === m.id).length;
          const pnN = (st.pensions || []).filter((x) => x.ownerId === m.id).length;
          return html`<tr class="click" tabindex="0" data-act="mem-edit" data-id="${m.id}"><td data-l="이름"><b>${m.name || '—'}</b>${m.alive === false ? html` <span class="chip line">사망</span>` : ''}</td><td data-l="관계">${F.relLabel(m.relation)}</td>
            <td data-l="생년월일" class="num">${m.birth ? u.korDate(m.birth) + ` (만 ${u.age(m.birth, c.asOf)}세)` : '—'}</td><td data-l="세대">${F.inHousehold(m, c.asOf) ? '같은 세대' : '별도'}${m.household === true || m.household === false ? html` <span class="small mute">직접 지정</span>` : ''}</td>
            <td data-l="명의 자산">${[reN ? `부동산 ${reN}` : '', mvN ? `금융 ${mvN}` : '', pnN ? `연금 ${pnN}` : ''].filter(Boolean).join(' · ')}</td></tr>`;
        })}</tbody></table>
      </div>

      <div class="grid g2" style="margin-top:16px">
        <div class="panel">
          <h2>저장과 백업</h2>
          <p>${storage}</p>
          <div class="row">
            ${app.flags.downloads ? html`<button type="button" data-act="data-export">백업 파일 받기(.json)</button>` : ''}
            <button type="button" class="${app.flags.downloads ? 'ghost' : ''}" data-act="data-copy">백업 내용 복사</button>
            <label class="btn ghost" style="cursor:pointer">백업 불러오기<input type="file" accept=".json,application/json" hidden data-chg="data-import"></label>
          </div>
          <details style="margin-top:12px"><summary>붙여 넣어 복원</summary><textarea id="pasteJSON" placeholder="백업 파일 내용을 붙여 넣으세요"></textarea><button type="button" class="sm" data-act="data-paste" style="margin-top:6px">복원</button></details>
          <h3 style="margin-top:16px">처음 상태로</h3>
          <div class="row"><button type="button" class="ghost sm" data-act="data-sample">예시 자료 다시 보기</button><button type="button" class="danger sm" data-act="start-empty">모두 지우고 새로 시작</button></div>
          <p class="small mute">지운 뒤에도 '되돌리기'로 바로 직전 상태를 되살릴 수 있습니다.</p>
        </div>
        <div class="panel">
          <h2>한국부동산원·국토부 자료 연결</h2>
          <p class="small">공공데이터포털(data.go.kr)에서 <b>한국부동산원_주간아파트동향</b>, <b>국토교통부_아파트 매매 실거래가 자료</b>를 활용신청하면 받는 일반 인증키(Decoding)를 넣으세요. 키는 이 브라우저에만 저장되고 백업에는 들어가지 않습니다.</p>
          <div class="form">
            <label class="f full"><span>공공데이터포털 인증키</span><input type="password" id="dataKey" value="${L.dataKey || ''}" autocomplete="off" spellcheck="false"></label>
            <label class="f"><span>R-ONE 오픈API 인증키(선택)</span><input type="password" id="roneKey" value="${L.roneKey || ''}" autocomplete="off" spellcheck="false"></label>
            <label class="f"><span>R-ONE 통계표 ID</span><input id="roneStat" value="${L.roneStat || AM.reb.RONE_DEFAULT.statId}" spellcheck="false"><span class="hint">${AM.reb.RONE_DEFAULT.note}</span></label>
            <label class="f chk full"><input type="checkbox" id="autoRefresh" ${L.autoRefresh !== false ? raw('checked') : ''}><span>열 때마다(7일에 한 번) 부동산별 가격지수 자동 갱신</span></label>
          </div>
          <div class="row" style="margin-top:8px"><button type="button" data-act="key-save">저장</button><span class="small mute" id="proxyState">${app.flags.proxy === true ? '로컬 프록시 연결됨' : app.flags.proxy === false ? (AM.reb.inClaude() ? 'claude.ai 안: 외부 연결 불가(CSV 사용)' : '로컬 프록시 없음 — node server.js로 실행하세요') : ''}</span></div>
          <p class="small mute" style="margin-top:8px">브라우저 보안 정책 때문에 공공 API는 보통 직접 부를 수 없습니다. 이 폴더에서 <code>node server.js</code>를 실행하고 <code>http://localhost:8080</code>으로 열면 서버가 대신 불러옵니다.</p>
        </div>
      </div>
    </section>`;
  }

  const REL_OPTS = Object.keys(F.REL).map((k) => [k, F.REL[k].label]);
  const INCOME_KIND = [['wage', '근로소득만(총급여)'], ['global', '사업·연금 등 종합소득(종합소득금액)']];
  function editMember(id) {
    const st = S.get();
    const base = id ? st.members.find((m) => m.id === id) : { id: u.uid('m'), relation: 'child' };
    const fields = [
      { name: 'name', label: '이름(별칭)' },
      { name: 'relation', label: '본인과의 관계', type: 'select', options: REL_OPTS },
      { name: 'birth', label: '생년월일', type: 'date' },
      { name: 'household', label: '1세대 판단', type: 'select', options: HH, hint: '자동: 본인·배우자·미성년 자녀' },
      { name: 'side', label: '조부모 쪽 구분', placeholder: '예: 친가 / 외가' },
      { name: 'alive', label: '사망', type: 'check' },
      { name: 'disabled', label: '장애인(상속 공제)', type: 'check' },
      { section: '소득(연금 세액공제율 판단)' },
      { name: 'income.kind', label: '소득 종류', type: 'select', options: INCOME_KIND },
      { name: 'income.amount', label: '연 소득', type: 'money', hint: '근로소득만 있으면 총급여, 그 밖에는 종합소득금액' },
      { name: 'income.taxBefore', label: '연금 공제 전 결정세액(선택)', type: 'money', hint: '연말정산 결과 — 공제받지 못하고 버려지는 금액 계산용' },
      { name: 'military', label: '병역 기간(년, 청년 판단)', type: 'number', step: '1' },
    ];
    const view = Object.assign({}, base, { household: base.household === true ? 'true' : base.household === false ? 'false' : '', alive: base.alive === false });
    const actions = [{ label: '취소', kind: 'ghost' }];
    if (id && base.relation !== 'self') actions.unshift({ label: '삭제', kind: 'danger', onClick: () => {
      const used = st.realEstates.some((r) => (r.owners || []).some((o) => o.memberId === id)) || st.movables.some((x) => x.ownerId === id) || (st.pensions || []).some((x) => x.ownerId === id) || st.gifts.some((g) => g.donorId === id || g.recipientId === id);
      if (used) { ui.toast('이 사람 명의 자산이나 증여 기록이 있어 삭제할 수 없습니다. 먼저 옮기거나 지우세요.'); return false; }
      app.commit((d) => { d.members = d.members.filter((m) => m.id !== id); }, '구성원 삭제');
    } });
    actions.push({ label: '저장', kind: 'accent', onClick: (dlg) => {
      const v = ui.read(dlg, fields, JSON.parse(JSON.stringify(base)));
      if (v.income && !(+v.income.amount > 0) && !(+v.income.taxBefore > 0)) delete v.income;
      if (!(+v.military > 0)) delete v.military;
      v.household = v.household === 'true' ? true : v.household === 'false' ? false : null;
      v.alive = v.alive ? false : undefined;
      if (v.household === null) delete v.household; if (v.alive === undefined) delete v.alive;
      if (v.relation === 'self' && st.members.some((m) => m.relation === 'self' && m.id !== v.id)) { ui.toast('본인은 한 명만 둘 수 있습니다.'); return false; }
      app.commit((d) => { const i = d.members.findIndex((m) => m.id === v.id); if (i >= 0) d.members[i] = v; else d.members.push(v); }, id ? '구성원 수정' : '구성원 추가');
    } });
    ui.modal({ title: id ? '구성원 수정' : '구성원 추가', body: html`${ui.form(fields, view)}<p class="small mute" style="margin-top:10px">조부모는 친가·외가를 구분해 두면 부부 합산을 정확히 합니다. 공동명의자나 증여자가 가족이 아니면 관계를 '타인'으로 추가하세요.</p>`, actions });
  }

  // 파일 내려받기: claude.ai에서는 downloads 기능, 그 밖에서는 브라우저 다운로드
  app.download = async function (filename, text) {
    const dl = app.flags.downloadsFn;
    if (dl) {
      try { await dl.save({ filename, data: text }); ui.toast('파일을 저장했습니다.'); }
      catch (e) { if (e && e.code === 'declined') ui.toast('저장을 취소했습니다.'); else ui.toast('파일로 저장할 수 없는 환경입니다. 백업 내용 복사를 이용하세요.'); }
      return;
    }
    if (AM.reb.inClaude()) { ui.toast('이 화면에서는 파일을 내려받을 수 없습니다. 백업 내용 복사를 이용하세요.'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' })); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };

  app.views.data = { render };
  app.acts['mem-add'] = () => editMember(null);
  app.acts['mem-edit'] = (el) => editMember(el.dataset.id);
  app.acts['data-export'] = () => app.download(`자산관리-백업-${u.today()}.json`, S.exportJSON());
  app.acts['data-copy'] = async () => { try { await navigator.clipboard.writeText(S.exportJSON()); ui.toast('백업 내용을 복사했습니다. 메모장 등에 붙여 넣어 보관하세요.'); } catch (e) { ui.toast('복사하지 못했습니다.'); } };
  app.acts['data-import'] = (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { try { S.importJSON(String(r.result)); ui.toast('백업을 불러왔습니다.', { action: { label: '되돌리기', run: () => S.undo() } }); } catch (e) { ui.toast(e.message || '불러오지 못했습니다.'); } el.value = ''; };
    r.readAsText(f, 'utf-8');
  };
  app.acts['data-paste'] = () => { const t = document.getElementById('pasteJSON').value; try { S.importJSON(t); ui.toast('복원했습니다.', { action: { label: '되돌리기', run: () => S.undo() } }); } catch (e) { ui.toast(e.message || '복원하지 못했습니다.'); } };
  app.acts['data-sample'] = () => {
    const mine = !S.get().meta.sample;
    ui.modal({
      title: '예시 자료로 바꾸기',
      body: html`<p>지금 자료 대신 예시 가족의 자료를 보여 줍니다.${mine ? ' 내 자료는 바뀐 자료로 덮어 저장되니, 먼저 백업 파일을 받아 두세요.' : ''}</p><p class="small mute">바꾼 직후에는 '되돌리기'로 원래 자료를 되살릴 수 있습니다.</p>`,
      actions: [{ label: '취소', kind: 'ghost' }].concat(mine ? [app.flags.downloads
        ? { label: '백업 받기', kind: 'ghost', onClick: () => { app.download(`자산관리-백업-${u.today()}.json`, S.exportJSON()); return false; } }
        : { label: '백업 내용 복사', kind: 'ghost', onClick: () => { app.acts['data-copy'](); return false; } }] : []).concat([{ label: '예시 자료로 바꾸기', kind: 'accent', onClick: () => {
        S.replace(AM.sample.sample(), '예시 자료 보기'); app.sel = {}; app.go('home');
        ui.toast('예시 자료를 불러왔습니다.', { action: { label: '되돌리기', run: () => S.undo() } });
      } }]),
    });
  };
  app.acts['key-save'] = () => {
    S.setLocal({ dataKey: document.getElementById('dataKey').value.trim(), roneKey: document.getElementById('roneKey').value.trim(), roneStat: document.getElementById('roneStat').value.trim(), autoRefresh: document.getElementById('autoRefresh').checked });
    ui.toast('이 브라우저에 저장했습니다.');
  };

  // 기능 감지(내려받기, 프록시)
  (async () => {
    try { if (window.claude && typeof window.claude.use === 'function') { const d = await window.claude.use('downloads'); if (d) { app.flags.downloads = true; app.flags.downloadsFn = d; } } } catch (e) { /* */ }
    if (!app.flags.downloadsFn && !AM.reb.inClaude()) app.flags.downloads = true;
    if (app.render && app.current && ['timeline', 'data'].includes(app.current())) app.render();
  })();
  (async () => { app.flags.proxy = await AM.reb.detectProxy(); if (app.render && app.current && app.current() === 'data') app.render(); })();

  // 부동산별 가격지수 자동 갱신(프록시가 있고 인증키가 있을 때, 7일에 한 번)
  AM.reb.autoRefresh = async function () {
    const L = S.local(); if (L.autoRefresh === false || !L.dataKey) return;
    if (!(await AM.reb.detectProxy())) return;
    if (L.lastAuto && u.diffDays(L.lastAuto, u.today()) < 7) return;
    S.setLocal({ lastAuto: u.today() });
    const st = S.get(); const regions = {};
    for (const re of st.realEstates) if (AM.property.ownedAt(re, S.asOf()) && ['apt', 'officetelHome', 'villa'].includes(re.type) && re.sgg) (regions[re.sido + '|' + re.sgg] = regions[re.sido + '|' + re.sgg] || []).push(re.id);
    for (const key of Object.keys(regions)) {
      const [sido, sgg] = key.split('|');
      try {
        const res = await AM.reb.weeklyIndex(L.dataKey, sido, sgg);
        if (!res.series || res.series.length < 2) continue;
        S.set((d) => { for (const id of regions[key]) { const re = d.realEstates.find((x) => x.id === id); if (!re) continue; re.index = { series: res.series, region: res.region, source: res.source, updatedAt: u.today() }; if (re.marketSource === 'reb-index') { const est = AM.reb.estimate(re, u.today()); if (est) { re.marketPrice = est.value; re.marketAsOf = u.today(); } } } }, '가격지수 자동 갱신');
      } catch (e) { console.warn('지수 갱신 실패', sgg, e.message); }
    }
  };
})(window.AM = window.AM || {});
