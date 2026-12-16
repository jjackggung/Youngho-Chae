/* 일정: 신고기한, 세금이 바뀌는 날, 공제 회복일, 세법 시행일을 월별로. 캘린더(.ics) 내보내기. */
(function (AM) {
  'use strict';
  const u = AM.u, ui = AM.ui, T = AM.timeline;
  const { html, join, raw } = ui;
  const app = AM.app = AM.app || {}; app.views = app.views || {}; app.acts = app.acts || {};
  const TONE = { deadline: 'bad', tax: 'ok', rule: 'cond', calendar: 'line', law: 'acc', gift: 'ok', plan: 'info', pension: 'ok' };

  function render(c) {
    const years = app.sel.tlYears || 3; const kind = app.sel.tlKind || '';
    const all = c.timeline(years);
    const ev = all.filter((e) => !kind || e.kind === kind);
    const months = {};
    for (const e of ev) (months[e.date.slice(0, 7)] = months[e.date.slice(0, 7)] || []).push(e);
    const counts = {}; for (const e of all) counts[e.kind] = (counts[e.kind] || 0) + 1;
    return html`<section class="wrap sec">
      <header class="row"><h1 style="margin:0">일정</h1><span class="spacer"></span>
        <div class="seg" role="group" aria-label="기간">${join([1, 3, 5, 10], (y) => html`<button type="button" aria-pressed="${y === years}" data-act="tl-years" data-v="${y}">${y}년</button>`)}</div>
        <button type="button" class="ghost" data-act="tl-ics" ${app.flags.downloads ? '' : raw('hidden')}>캘린더 파일(.ics)</button></header>
      <div class="chips" style="margin:12px 0">${join([['', '전체', all.length]].concat(Object.keys(T.KIND).filter((k) => counts[k]).map((k) => [k, T.KIND[k].label, counts[k]])), ([k, l, n]) => html`<button type="button" class="${k === kind ? '' : 'ghost'} sm" data-act="tl-kind" data-v="${k}" aria-pressed="${k === kind}">${l} ${n}</button>`)}</div>
      ${ev.length ? html`<div class="tl">${join(Object.keys(months), (m) => html`<div class="m">${u.korMonth(m + '-01')}</div>${join(months[m], (e) => html`<div class="e">
        <div class="d">${e.date.slice(5).replace('-', '.')}<small>${dday(c.asOf, e.date)}</small></div>
        <div><div class="w">${ui.chip(TONE[e.kind] || 'line', (T.KIND[e.kind] || { label: e.kind }).label)}${e.asset ? html`<b>${e.asset}</b>` : ''}</div><div>${e.title}</div></div>
      </div>`)}`)}</div>` : html`<div class="empty">이 기간에 일정이 없습니다.</div>`}
      <p class="small mute" style="margin-top:14px">신고기한이 토요일·공휴일이면 그다음 날까지입니다. 설·추석 연휴는 날짜 계산에 넣지 않았습니다.</p>
    </section>`;
  }
  function dday(a, b) { const n = u.diffDays(a, b); return n === 0 ? '오늘' : `D-${n}`; }

  function ics(events) {
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//asset-manager//KO', 'CALSCALE:GREGORIAN'];
    events.forEach((e, i) => {
      const d = e.date.replace(/-/g, ''); const n = u.addDays(e.date, 1).replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:am-${d}-${i}@asset-manager`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${n}`, `SUMMARY:${esc((e.asset ? e.asset + ' · ' : '') + e.title)}`, `CATEGORIES:${esc((T.KIND[e.kind] || {}).label || e.kind)}`, 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  app.views.timeline = { render };
  app.acts['tl-years'] = (el) => { app.sel.tlYears = +el.dataset.v; app.render(); };
  app.acts['tl-kind'] = (el) => { app.sel.tlKind = el.dataset.v; app.render(); };
  app.acts['tl-ics'] = async () => {
    const c = app.ctx(); const ev = c.timeline(app.sel.tlYears || 3).filter((e) => e.kind !== 'calendar');
    await app.download(`자산관리-일정-${c.asOf}.ics`, ics(ev));
  };
  AM.timelineICS = ics;
})(window.AM = window.AM || {});
