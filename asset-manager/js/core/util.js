/* 공통 유틸: 날짜(로컬 기준 YYYY-MM-DD 문자열), 금액 포맷·파싱, 누진세 계산.
 * 브라우저와 Node(테스트) 모두에서 동작하도록 전역 AM 네임스페이스에 붙인다. */
(function (AM) {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');

  // 'YYYY-MM-DD' -> {y,m,d}. 잘못된 값이면 null.
  function parts(s) {
    if (!s || typeof s !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }
  function valid(s) { return !!parts(s); }
  function fmt(y, m, d) { return `${y}-${pad(m)}-${pad(d)}`; }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }

  // 로컬 날짜 기준 오늘 (toISOString 금지: UTC로 하루 밀림)
  function today() {
    const t = new Date();
    return fmt(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }
  function toNum(s) { const p = parts(s); return p ? p.y * 10000 + p.m * 100 + p.d : NaN; }
  function cmp(a, b) { return toNum(a) - toNum(b); }
  function before(a, b) { return cmp(a, b) < 0; }
  function onOrAfter(a, b) { return cmp(a, b) >= 0; }
  function minDate(...ds) { return ds.filter(valid).sort(cmp)[0] || null; }
  function maxDate(...ds) { const v = ds.filter(valid).sort(cmp); return v[v.length - 1] || null; }

  function addYears(s, n) {
    const p = parts(s); if (!p) return null;
    const y = p.y + n; const d = Math.min(p.d, daysInMonth(y, p.m));
    return fmt(y, p.m, d);
  }
  function addMonths(s, n) {
    const p = parts(s); if (!p) return null;
    let total = p.y * 12 + (p.m - 1) + n;
    const y = Math.floor(total / 12); const m = total - y * 12 + 1;
    return fmt(y, m, Math.min(p.d, daysInMonth(y, m)));
  }
  function addDays(s, n) {
    const p = parts(s); if (!p) return null;
    const t = new Date(p.y, p.m - 1, p.d + n);
    return fmt(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }
  function endOfMonth(s) { const p = parts(s); return p ? fmt(p.y, p.m, daysInMonth(p.y, p.m)) : null; }
  // 신고기한: 기준일이 속하는 달의 말일부터 n개월 (예: 증여 3개월, 상속 6개월)
  function deadlineMonths(s, n) { const e = endOfMonth(s); return e ? endOfMonth(addMonths(fmt(+e.slice(0, 4), +e.slice(5, 7), 1), n)) : null; }
  function diffDays(a, b) {
    const pa = parts(a), pb = parts(b); if (!pa || !pb) return NaN;
    return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86400000);
  }
  // 만 n년 경과 판단(민법 초일불산입·역에 의한 계산): from + n년이 되는 날(같은 월일)에 n년 충족
  function fullYears(from, to) {
    const a = parts(from), b = parts(to); if (!a || !b || cmp(to, from) < 0) return 0;
    let y = b.y - a.y;
    if (b.m < a.m || (b.m === a.m && b.d < a.d)) y -= 1;
    return Math.max(0, y);
  }
  function age(birth, at) { return fullYears(birth, at); }
  function year(s) { const p = parts(s); return p ? p.y : NaN; }
  function korDate(s) { const p = parts(s); return p ? `${p.y}.${pad(p.m)}.${pad(p.d)}` : '—'; }
  function korMonth(s) { const p = parts(s); return p ? `${p.y}년 ${p.m}월` : '—'; }

  // ---------- 금액 ----------
  const EOK = 1e8, MAN = 1e4;
  function round(n) { return Math.round(n || 0); }
  function trunc(n, unit) { unit = unit || 1; return Math.floor((n || 0) / unit) * unit; }

  // 12억 3,400만원 처럼 표시
  function won(n, opt) {
    opt = opt || {};
    if (n === null || n === undefined || isNaN(n)) return '—';
    const neg = n < 0; let v = Math.abs(Math.round(n));
    if (v === 0) return '0원';
    const eok = Math.floor(v / EOK); const man = Math.floor((v % EOK) / MAN); const rest = v % MAN;
    const out = [];
    if (eok) out.push(eok.toLocaleString('ko-KR') + '억');
    if (man) out.push(man.toLocaleString('ko-KR') + '만');
    if (!eok && !man) out.push(rest.toLocaleString('ko-KR'));
    else if (rest && opt.exact) out.push(rest.toLocaleString('ko-KR'));
    return (neg ? '−' : '') + out.join(' ') + '원';
  }
  // 12.3억 / 4,500만 처럼 짧게
  function wonShort(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    const neg = n < 0; const v = Math.abs(n);
    let s;
    if (v >= EOK) s = (v / EOK).toFixed(v >= 10 * EOK ? 1 : 2).replace(/\.?0+$/, '') + '억';
    else if (v >= MAN) s = Math.floor(Math.round(v) / MAN).toLocaleString('ko-KR') + '만'; // won()과 같게 만 미만은 버림
    else s = Math.round(v).toLocaleString('ko-KR');
    return (neg ? '−' : '') + s;
  }
  function num(n) { return (n === null || n === undefined || isNaN(n)) ? '—' : Math.round(n).toLocaleString('ko-KR'); }
  function pct(x, d) { return (x === null || x === undefined || isNaN(x)) ? '—' : (x * 100).toFixed(d === undefined ? 1 : d).replace(/\.0+$/, '') + '%'; }

  // "12억 5천", "12.5억", "3억5000만", "1,250,000,000", "4500만" 등을 원 단위 숫자로
  function parseMoney(input) {
    if (input === null || input === undefined) return NaN;
    if (typeof input === 'number') return input;
    let s = String(input).replace(/[,\s원]/g, '');
    if (!s) return NaN;
    if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    let total = 0, matched = false;
    const re = /(-?\d+(?:\.\d+)?)(조|억|천만|백만|만|천)?/g; let m;
    const unit = { '조': 1e12, '억': 1e8, '천만': 1e7, '백만': 1e6, '만': 1e4, '천': 1e3 };
    // "12억5천" -> 천은 바로 앞 단위가 억이면 천만으로 해석
    let prevUnit = null;
    while ((m = re.exec(s))) {
      if (!m[0]) { re.lastIndex++; continue; }
      matched = true;
      let u = m[2] || null;
      if (u === '천' && prevUnit === '억') u = '천만';
      if (!u && prevUnit === '억') u = '만';
      total += parseFloat(m[1]) * (u ? unit[u] : 1);
      prevUnit = m[2] || prevUnit;
    }
    return matched ? Math.round(total) : NaN;
  }

  // 누진세: brackets = [[상한, 세율, 누진공제], ...]
  function progressive(base, brackets) {
    if (!(base > 0)) return { tax: 0, rate: brackets[0][1], deduction: 0 };
    for (const [limit, rate, ded] of brackets) {
      if (base <= limit) return { tax: Math.max(0, base * rate - ded), rate, deduction: ded };
    }
    const last = brackets[brackets.length - 1];
    return { tax: base * last[1] - last[2], rate: last[1], deduction: last[2] };
  }
  // 누진세율에 가산(중과) 세율을 더해 계산: 구간별로 (세율+add)
  function progressiveAdd(base, brackets, add) {
    const r = progressive(base, brackets);
    return { tax: Math.max(0, r.tax + base * add), rate: r.rate + add, deduction: r.deduction };
  }

  // 영업일: 주말과 양력 고정 공휴일만 반영(설·추석·대체공휴일은 화면에서 '확인 필요'로 안내)
  const FIXED_HOLIDAYS = ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'];
  function isBusinessDay(s) {
    const p = parts(s); if (!p) return false;
    const wd = new Date(p.y, p.m - 1, p.d).getDay();
    return wd !== 0 && wd !== 6 && !FIXED_HOLIDAYS.includes(s.slice(5));
  }
  function nextBusinessDay(s) { let d = s; for (let i = 0; i < 10 && valid(d) && !isBusinessDay(d); i++) d = addDays(d, 1); return d; }
  function prevBusinessDay(s) { let d = s; for (let i = 0; i < 10 && valid(d) && !isBusinessDay(d); i++) d = addDays(d, -1); return d; }

  function uid(prefix) { return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function sum(arr, f) { return (arr || []).reduce((s, x) => s + (f ? (+f(x) || 0) : (+x || 0)), 0); }
  // 기간 테이블에서 날짜에 맞는 항목 고르기 [{from,to,...}]
  function pick(table, date) {
    return table.find((r) => (!r.from || onOrAfter(date, r.from)) && (!r.to || cmp(date, r.to) <= 0)) || table[table.length - 1];
  }

  AM.u = {
    parts, valid, today, cmp, before, onOrAfter, minDate, maxDate, addYears, addMonths, addDays,
    endOfMonth, deadlineMonths, diffDays, fullYears, age, year, korDate, korMonth,
    EOK, MAN, round, trunc, won, wonShort, num, pct, parseMoney, progressive, progressiveAdd,
    uid, esc, clamp, sum, pick, isBusinessDay, nextBusinessDay, prevBusinessDay,
  };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
