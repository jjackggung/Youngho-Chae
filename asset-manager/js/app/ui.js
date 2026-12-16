/* 화면 공통 도구: 안전한 HTML 템플릿, 아이콘, 칩, 모달, 토스트, 금액 입력, 폼 읽기, 막대·선 차트. */
(function (AM) {
  'use strict';
  const u = AM.u;

  // ---------- 안전한 템플릿: 값은 항상 이스케이프, raw()로 감싼 것만 그대로 ----------
  class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
  const raw = (s) => new Raw(String(s));
  function val(v) {
    if (v instanceof Raw) return v.s;
    if (Array.isArray(v)) return v.map(val).join('');
    if (v === null || v === undefined || v === false) return '';
    return u.esc(String(v));
  }
  function html(strings, ...vals) {
    let out = strings[0];
    for (let i = 0; i < vals.length; i++) out += val(vals[i]) + strings[i + 1];
    return new Raw(out);
  }
  const join = (arr, fn) => raw((arr || []).map((x, i) => val(fn(x, i))).join(''));

  // ---------- 아이콘(인라인 SVG, 의미는 항상 글자와 함께) ----------
  const ICON = {
    ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor" opacity=".18"/><path d="M4.5 8.2l2.2 2.2 4.8-4.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cond: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8l6.6 11.6H1.4z" fill="currentColor" opacity=".2"/><path d="M8 6v3.6M8 11.6v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    bad: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor" opacity=".18"/><path d="M5.3 5.3l5.4 5.4M10.7 5.3l-5.4 5.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="currentColor" opacity=".16"/><path d="M8 7.2v4M8 4.6v.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  };
  function chip(kind, label, title) {
    const cls = { ok: 'ok', conditional: 'cond', cond: 'cond', restricted: 'bad', bad: 'bad', info: '', acc: 'acc', line: 'line' }[kind] || '';
    const ic = ICON[{ ok: 'ok', conditional: 'cond', cond: 'cond', restricted: 'bad', bad: 'bad', info: 'info' }[kind]] || '';
    return html`<span class="chip ${cls}" ${title ? raw(`title="${u.esc(title)}"`) : ''}>${raw(ic)}${label}</span>`;
  }
  const SELL = { ok: ['ok', '매매 가능'], conditional: ['conditional', '조건부 가능'], restricted: ['restricted', '매매 제한'] };
  function sellChip(st) { const s = SELL[st] || SELL.ok; return chip(s[0], s[1]); }
  function statusChip(status) {
    const map = { current: ['ok', '현행'], passed: ['acc', '국회 통과·시행 전'], proposed: ['cond', '정부안·미확정'], discussed: ['line', '논의 중'] };
    const m = map[status] || ['line', status];
    return chip(m[0], m[1]);
  }

  // ---------- 금액 표시 ----------
  const won = (n) => u.won(n);
  const ws = (n) => u.wonShort(n);

  // ---------- 토스트 ----------
  function toast(msg, opt) {
    opt = opt || {};
    const box = document.getElementById('toasts'); if (!box) return;
    const el = document.createElement('div'); el.className = 'toast';
    const t = document.createElement('span'); t.textContent = msg; t.style.flex = '1'; el.appendChild(t);
    if (opt.action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = opt.action.label; b.onclick = () => { opt.action.run(); el.remove(); }; el.appendChild(b); }
    box.appendChild(el);
    setTimeout(() => el.remove(), opt.ms || 4200);
  }

  // ---------- 모달 ----------
  let lastFocus = null;
  function modal(o) {
    const root = document.getElementById('modalRoot');
    close();
    lastFocus = document.activeElement;
    const ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = String(html`<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">
      <header><h2 id="dlgTitle">${o.title}</h2><button type="button" class="ghost sm" data-close>닫기</button></header>
      <div class="body">${o.body}</div>
      ${o.actions && o.actions.length ? html`<footer>${join(o.actions, (a, i) => html`<button type="button" class="${a.kind || ''}" data-ai="${i}">${a.label}</button>`)}</footer>` : ''}
    </div>`);
    root.appendChild(ov);
    const dlg = ov.querySelector('.dlg');
    ov.addEventListener('click', (e) => {
      if (e.target === ov || e.target.closest('[data-close]')) { close(); return; }
      const b = e.target.closest('[data-ai]');
      if (b) { const a = o.actions[+b.dataset.ai]; const r = a.onClick ? a.onClick(dlg) : true; if (r !== false) close(); }
    });
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    if (o.onMount) o.onMount(dlg);
    bindMoney(dlg);
    const first = dlg.querySelector('input,select,textarea,button:not([data-close])');
    (first || dlg).focus();
    return dlg;
  }
  function close() {
    const root = document.getElementById('modalRoot'); if (!root) return;
    if (root.firstChild) { root.innerHTML = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { /* */ } }
  }

  // ---------- 폼 ----------
  // 필드 정의: {name, label, type:text|money|date|number|pct|select|check|textarea, options:[[v,l]], hint, full, step, placeholder}
  function field(f, v) {
    const id = 'f_' + f.name.replace(/[^a-z0-9_]/gi, '_');
    const common = raw(`id="${id}" name="${u.esc(f.name)}"${f.required ? ' required' : ''}`);
    let input;
    if (f.type === 'select') input = html`<select ${common}>${join(f.options, (o) => html`<option value="${o[0]}" ${String(o[0]) === String(v === undefined || v === null ? '' : v) ? raw('selected') : ''}>${o[1]}</option>`)}</select>`;
    else if (f.type === 'check') return html`<label class="f chk ${f.full ? 'full' : ''}"><input type="checkbox" ${common} ${v ? raw('checked') : ''}><span>${f.label}</span></label>`;
    else if (f.type === 'textarea') input = html`<textarea ${common} placeholder="${f.placeholder || ''}">${v || ''}</textarea>`;
    else if (f.type === 'money') input = html`<input ${common} data-money inputmode="text" autocomplete="off" placeholder="${f.placeholder || '예: 12억 5천, 3500만'}" value="${v || v === 0 ? (+v === 0 ? '0' : u.won(+v, { exact: true }).replace(/원$/, '')) : ''}">`;
    else if (f.type === 'pct') input = html`<input ${common} type="number" inputmode="decimal" step="${f.step || 'any'}" value="${v === null || v === undefined || v === '' ? '' : Math.round(+v * 10000) / 100}" placeholder="${f.placeholder || ''}">`;
    else input = html`<input ${common} type="${f.type || 'text'}" ${f.step ? raw(`step="${f.step}"`) : ''} inputmode="${f.type === 'number' ? 'decimal' : 'text'}" value="${v === null || v === undefined ? '' : v}" placeholder="${f.placeholder || ''}">`;
    return html`<label class="f ${f.full ? 'full' : ''}" for="${id}"><span>${f.label}</span>${input}<span class="hint" data-hint-for="${f.name}">${f.hint || ''}</span></label>`;
  }
  function form(fields, values) {
    values = values || {};
    return html`<div class="form">${join(fields, (f) => (f.section ? html`<h3 class="full" style="margin:8px 0 0">${f.section}</h3>` : field(f, getPath(values, f.name))))}</div>`;
  }
  function getPath(o, path) { return path.split('.').reduce((a, k) => (a === null || a === undefined ? undefined : a[k]), o); }
  function setPath(o, path, v) {
    const ks = path.split('.'); let cur = o;
    for (let i = 0; i < ks.length - 1; i++) { if (typeof cur[ks[i]] !== 'object' || cur[ks[i]] === null) cur[ks[i]] = {}; cur = cur[ks[i]]; }
    cur[ks[ks.length - 1]] = v;
  }
  function read(root, fields, into) {
    const out = into || {};
    for (const f of fields) {
      if (f.section) continue;
      const el = root.querySelector(`[name="${CSS.escape(f.name)}"]`); if (!el) continue;
      let v;
      if (f.type === 'check') v = el.checked;
      else if (f.type === 'money') { v = el.value.trim() === '' ? 0 : u.parseMoney(el.value); if (isNaN(v)) v = 0; }
      else if (f.type === 'number') v = el.value === '' ? null : +el.value;
      else if (f.type === 'pct') v = el.value === '' ? null : (+el.value) / 100;
      else v = el.value.trim();
      setPath(out, f.name, v);
    }
    return out;
  }
  // 금액 입력: 입력하는 동안 해석 결과를 바로 보여 준다
  function bindMoney(root) {
    root.querySelectorAll('input[data-money]').forEach((el) => {
      const hint = root.querySelector(`[data-hint-for="${CSS.escape(el.name)}"]`);
      const base = hint ? hint.textContent : '';
      const show = () => {
        if (!hint) return;
        const s = el.value.trim(); if (!s) { hint.textContent = base; hint.classList.remove('ok'); return; }
        const n = u.parseMoney(s);
        if (isNaN(n)) { hint.textContent = '금액을 읽을 수 없습니다 (예: 12억 5천, 3500만)'; hint.classList.remove('ok'); }
        else { hint.textContent = '= ' + u.won(n, { exact: true }) + (base ? ' · ' + base : ''); hint.classList.add('ok'); }
      };
      el.addEventListener('input', show);
      el.addEventListener('blur', () => { const n = u.parseMoney(el.value); if (!isNaN(n) && el.value.trim()) el.value = n === 0 ? '0' : u.won(n, { exact: true }).replace(/원$/, ''); show(); });
      show();
    });
  }

  // ---------- 막대 행 ----------
  // rows: [{label, value, parts:[{v, cls}], text}]
  function bars(rows, opt) {
    opt = opt || {};
    const max = opt.max || Math.max(1, ...rows.map((r) => (r.parts ? u.sum(r.parts, (p) => p.v) : r.value) || 0));
    return html`<div class="bars">${join(rows, (r) => {
      const parts = r.parts || [{ v: r.value, cls: r.cls || '' }];
      return html`<div class="br" ${r.title ? raw(`title="${u.esc(r.title)}"`) : ''}><span class="lab">${r.label}</span><span class="trk">${join(parts, (p) => html`<span class="fill ${p.cls || ''}" style="width:${Math.max(0, Math.min(100, (p.v || 0) / max * 100)).toFixed(2)}%" title="${p.title || ''}"></span>`)}</span><span class="val">${r.text !== undefined ? r.text : ws(r.value)}</span></div>`;
    })}</div>`;
  }

  // ---------- 선 차트(날짜 x축) ----------
  // o: {series:[{name, color, points:[{x:'YYYY-MM-DD', y}], dash}], marks:[{x, label, accent}], bands:[{from,to}], height, yFmt, small, tip(x, values)}
  const charts = new WeakMap();
  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw))); const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function lineChart(el, o) {
    el.classList.add('chart');
    const prev = charts.get(el); if (prev) prev.ro.disconnect();
    const draw = () => drawLine(el, o);
    const ro = new ResizeObserver(draw); ro.observe(el);
    charts.set(el, { ro });
    draw();
  }
  function drawLine(el, o) {
    const W = el.clientWidth || 300; const H = o.height || (o.small ? 120 : 260);
    const pad = o.small ? { l: 8, r: 8, t: 14, b: 18 } : { l: 56, r: 16, t: 16, b: 28 };
    const all = o.series.flatMap((s) => s.points);
    if (!all.length) { el.innerHTML = '<p class="mute small">표시할 자료가 없습니다.</p>'; return; }
    const xs = all.map((p) => Date.parse(p.x + 'T00:00:00'));
    let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 === x0) x1 = x0 + 864e5;
    let y0 = o.yMin !== undefined ? o.yMin : Math.min(0, ...all.map((p) => p.y));
    let y1 = o.yMax !== undefined ? o.yMax : Math.max(...all.map((p) => p.y));
    if (y1 === y0) y1 = y0 + 1;
    // 눈금은 1·2·2.5·5 단위로 맞춘다
    const step = niceStep((y1 - y0) / 4);
    if (o.yMax === undefined) y1 = Math.ceil(y1 / step - 1e-9) * step;
    if (o.yMin === undefined) y0 = Math.floor(y0 / step + 1e-9) * step;
    const X = (d) => pad.l + (Date.parse(d + 'T00:00:00') - x0) / (x1 - x0) * (W - pad.l - pad.r);
    const Y = (v) => pad.t + (1 - (v - y0) / (y1 - y0)) * (H - pad.t - pad.b);
    const yFmt = o.yFmt || ws;
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${u.esc(o.label || '차트')}">`;
    for (const b of o.bands || []) {
      const a = Math.max(pad.l, X(u.maxDate(b.from, o.series[0].points[0].x))); const z = Math.min(W - pad.r, X(b.to));
      if (z > a) s += `<rect class="band-r" x="${a}" y="${pad.t}" width="${z - a}" height="${H - pad.t - pad.b}"><title>${u.esc(b.label || '')}</title></rect>`;
    }
    if (!o.small) {
      s += '<g class="grid axis">';
      for (let v = Math.ceil(y0 / step - 1e-9) * step; v <= y1 + step * 1e-6; v += step) { const y = Y(v); s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}"/><text x="${pad.l - 6}" y="${y + 4}" text-anchor="end">${u.esc(yFmt(Math.abs(v) < step * 1e-6 ? 0 : v))}</text>`; }
      s += '</g><g class="axis">';
      const yr0 = new Date(x0).getFullYear(), yr1 = new Date(x1).getFullYear();
      const span = (x1 - x0) / 864e5;
      if (span > 400) {
        // 해마다 눈금을 달면 글자가 겹칠 때는 2·5·10년 간격으로 건너뛴다
        const perYear = (W - pad.l - pad.r) / (span / 365.25);
        const every = [1, 2, 5, 10, 20, 50].find((n) => perYear * n >= 40) || 50;
        for (let y = Math.ceil(yr0 / every) * every; y <= yr1 + 1; y += every) { const d = `${y}-01-01`; const t = Date.parse(d + 'T00:00:00'); if (t >= x0 && t <= x1) s += `<text x="${X(d)}" y="${H - 8}" text-anchor="middle">${y}</text>`; }
      }
      else { const n = Math.min(6, Math.max(2, Math.floor(W / 110))); for (let i = 0; i <= n; i++) { const t = new Date(x0 + (x1 - x0) * i / n); const d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-01`; s += `<text x="${pad.l + (W - pad.l - pad.r) * i / n}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${u.esc(d.slice(2, 7).replace('-', '.'))}</text>`; } }
      s += '</g>';
    } else {
      // 작은 차트: 같은 눈금을 쓴다는 것을 보이도록 맨 위 값만 표시
      s += `<g class="grid axis"><line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(y1)}" y2="${Y(y1)}"/><text x="${pad.l}" y="${Math.max(9, Y(y1) - 3)}">${u.esc(yFmt(y1))}</text></g>`;
    }
    s += `<line class="base" x1="${pad.l}" x2="${W - pad.r}" y1="${Y(Math.max(y0, 0))}" y2="${Y(Math.max(y0, 0))}"/>`;
    for (const sr of o.series) {
      const pts = sr.points.slice().sort((a, b) => u.cmp(a.x, b.x));
      const step = sr.step !== false; // 세금은 날짜 사이에서 계단처럼 바뀐다
      let d = '';
      pts.forEach((p, i) => { const x = X(p.x), y = Y(p.y); if (!i) d += `M${x},${y}`; else d += step ? `H${x}V${y}` : `L${x},${y}`; });
      s += `<path class="ln ${sr.dash ? 'dash' : ''}" d="${d}" stroke="${sr.color || 'var(--s1)'}"/>`;
    }
    for (const m of o.marks || []) {
      const x = X(m.x), y = Y(m.y);
      s += `<circle class="mk" cx="${x}" cy="${y}" r="${m.r || 5}" fill="${m.accent ? 'var(--accent)' : (m.color || 'var(--s1)')}"/>`;
      if (m.label) { const right = x > W * 0.6; s += `<text class="lbl ${m.accent ? 'acc' : ''}" x="${x + (right ? -8 : 8)}" y="${Math.max(11, y - 8)}" text-anchor="${right ? 'end' : 'start'}">${u.esc(m.label)}</text>`; }
    }
    s += `<line class="xh" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/><rect x="${pad.l}" y="0" width="${Math.max(0, W - pad.l - pad.r)}" height="${H}" fill="transparent" data-hit/></svg>`;
    el.innerHTML = s + '<div class="tip" hidden></div>';
    const svg = el.querySelector('svg'); const tip = el.querySelector('.tip'); const xh = svg.querySelector('.xh');
    const ptsX = Array.from(new Set(all.map((p) => p.x))).sort(u.cmp);
    const near = (px) => ptsX.reduce((a, b) => (Math.abs(X(b) - px) < Math.abs(X(a) - px) ? b : a), ptsX[0]);
    const move = (ev) => {
      const r = svg.getBoundingClientRect(); const px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      const x = near(px); const vals = o.series.map((sr) => ({ name: sr.name, color: sr.color, p: sr.points.find((p) => p.x === x) })).filter((v) => v.p);
      xh.setAttribute('x1', X(x)); xh.setAttribute('x2', X(x)); xh.setAttribute('visibility', 'visible');
      const lines = o.tip ? o.tip(x, vals) : [u.korDate(x)].concat(vals.map((v) => `${v.name ? v.name + ' ' : ''}${yFmt(v.p.y)}`));
      tip.textContent = ''; lines.forEach((ln, i) => { const dv = document.createElement('div'); if (!i) dv.style.fontWeight = '700'; dv.textContent = ln; tip.appendChild(dv); });
      tip.hidden = false; tip.style.left = Math.min(Math.max(X(x), 70), W - 70) + 'px'; tip.style.top = Math.max(16, Math.min(...vals.map((v) => Y(v.p.y)))) + 'px';
    };
    const hit = svg.querySelector('[data-hit]');
    hit.addEventListener('pointermove', move); hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); });
  }

  // 표 → CSV 문자열
  function csv(rows) { return rows.map((r) => r.map((c) => { const s = c === null || c === undefined ? '' : String(c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n'); }

  AM.ui = { raw, html, join, ICON, chip, sellChip, statusChip, won, ws, toast, modal, close, field, form, read, bindMoney, getPath, setPath, bars, lineChart, csv };
})(window.AM = window.AM || {});
