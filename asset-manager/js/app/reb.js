/* 한국부동산원·국토교통부 공개 자료 연결.
 * - 한국부동산원 주간아파트동향(공공데이터포털 odcloud): 지역별 매매가격지수
 * - 한국부동산원 R-ONE 통계 OpenAPI: 월간 아파트 매매가격지수 등(STATBL_ID 지정)
 * - 국토교통부 아파트 매매 실거래가(apis.data.go.kr)
 * 브라우저 보안 정책(CORS) 때문에 대부분 로컬 프록시(server.js)를 거쳐야 하며,
 * claude.ai 안에서는 외부 요청이 막혀 있으므로 CSV 가져오기와 직접 입력을 함께 제공한다. */
(function (AM) {
  'use strict';
  const u = AM.u;

  const API = {
    weekly: 'https://api.odcloud.kr/api/WeeklyAptTrendSvc/v1/getAptTradingPriceIndex',
    monthlyHouse: 'https://api.odcloud.kr/api/HousePriceTrendSvc/v1/getHousePriceIndex',
    rone: 'https://www.reb.or.kr/r-one/openapi/SttsApiTblData.do',
    trades: 'https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade',
  };
  const RONE_DEFAULT = { statId: 'A_2024_00045', cycle: 'MM', note: '월간 아파트 매매가격지수(통계표 ID는 R-ONE 통계표 화면에서 확인)' };

  // claude.ai 아티팩트 안인지: 런타임이 claude.use를 넣어 준다(호스트 이름은 보조 판단)
  function inClaude() {
    const c = globalThis.claude;
    if (c && typeof c.use === 'function') return true;
    return typeof location !== 'undefined' && /(^|\.)claude\.ai$|claudeusercontent\.com$|claude\.site$/.test(location.hostname);
  }
  // 로컬 프록시(server.js)는 http(s)로 연 페이지에만 있을 수 있다. 아티팩트·file:// 에서는 묻지 않는다(콘솔 404 방지).
  function proxyPossible() {
    return typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && !inClaude();
  }
  let proxyOK = null;
  async function detectProxy() {
    if (proxyOK !== null) return proxyOK;
    if (!proxyPossible()) return (proxyOK = false);
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
      const r = await fetch('proxy/ping', { signal: ctl.signal, cache: 'no-store' }); clearTimeout(t);
      proxyOK = r.ok && (await r.text()).trim() === 'ok';
    } catch (e) { proxyOK = false; }
    return proxyOK;
  }

  async function get(url, as) {
    const useProxy = await detectProxy();
    const target = useProxy ? 'proxy?url=' + encodeURIComponent(url) : url;
    let r;
    try { r = await fetch(target, { cache: 'no-store' }); }
    catch (e) {
      throw new Error(inClaude()
        ? 'claude.ai 안에서는 외부 사이트에 연결할 수 없습니다. 내려받은 폴더에서 `node server.js`로 실행하거나, R-ONE에서 받은 CSV를 가져오세요.'
        : '연결하지 못했습니다(CORS 또는 네트워크). 이 폴더에서 `node server.js`를 실행한 뒤 http://localhost:8080 으로 열어 보세요.');
    }
    const text = await r.text();
    if (!r.ok) throw new Error(`서버 응답 ${r.status}: ${text.slice(0, 160)}`);
    if (as === 'text') return text;
    try { return JSON.parse(text); } catch (e) {
      if (/SERVICE_KEY|SERVICE KEY|인증/.test(text)) throw new Error('인증키 오류입니다. 공공데이터포털에서 받은 일반 인증키(Decoding)를 넣었는지 확인하세요.');
      throw new Error('JSON이 아닌 응답: ' + text.slice(0, 160));
    }
  }
  // 공공데이터포털의 '인코딩' 키를 넣어도 동작하도록 한 번 풀어 둔다(이중 인코딩 방지)
  const plainKey = (k) => { k = String(k || '').trim(); if (/%[0-9A-Fa-f]{2}/.test(k)) { try { return decodeURIComponent(k); } catch (e) { return k; } } return k; };
  const qs = (o) => Object.keys(o).filter((k) => o[k] !== undefined && o[k] !== '').map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(o[k])).join('&');

  // ---------- 필드 자동 인식 ----------
  function toDate(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    let m = /^(\d{4})[-./]?(\d{2})[-./]?(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = /^(\d{4})[-./]?(\d{2})$/.exec(s); if (m) return u.endOfMonth(`${m[1]}-${m[2]}-01`);
    m = /^(\d{4})년\s*(\d{1,2})월(?:\s*(\d{1,2})일)?/.exec(s); if (m) return m[3] ? `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}` : u.endOfMonth(`${m[1]}-${String(m[2]).padStart(2, '0')}-01`);
    return null;
  }
  function detect(rows) {
    const keys = Object.keys(rows[0] || {});
    const sample = rows.slice(0, 50);
    const score = (k, fn) => sample.filter((r) => fn(r[k])).length / Math.max(1, sample.length);
    const dateKey = keys.find((k) => /일자|날짜|기준|WRTTIME_IDTFR|date|ymd|조사/i.test(k) && score(k, toDate) > 0.8) || keys.find((k) => score(k, toDate) > 0.9);
    const valKey = keys.find((k) => /지수|DTA_VAL|index|value|값/i.test(k) && score(k, (v) => !isNaN(parseFloat(v))) > 0.8)
      || keys.filter((k) => k !== dateKey).find((k) => score(k, (v) => { const n = parseFloat(v); return !isNaN(n) && n > 20 && n < 300; }) > 0.8);
    const regionKey = keys.find((k) => /지역|시군구|CLS_FULLNM|CLS_NM|region|area/i.test(k) && score(k, (v) => typeof v === 'string' && /[가-힣]/.test(v)) > 0.8)
      || keys.find((k) => k !== dateKey && k !== valKey && score(k, (v) => typeof v === 'string' && /[가-힣]{2,}/.test(v)) > 0.8);
    return { keys, dateKey, valKey, regionKey };
  }
  function matchRegion(v, sido, sgg) {
    if (!v) return false;
    const s = String(v).replace(/\s+/g, '');
    const g = String(sgg || '').replace(/\s+/g, '');
    if (!g) return false;
    if (s === g || s.endsWith(g)) return true;
    const sd = String(sido || '').replace(/(특별자치시|특별자치도|특별시|광역시|도)$/, '');
    return s.includes(g) && (!sd || s.includes(sd) || s.length <= g.length + 6);
  }
  // [{date,value}] → 월말 1개씩(용량 절약)
  function monthly(series) {
    const by = {};
    for (const p of series) { if (!u.valid(p.date) || !(p.value > 0)) continue; const k = p.date.slice(0, 7); if (!by[k] || u.cmp(p.date, by[k].date) > 0) by[k] = p; }
    return Object.keys(by).sort().map((k) => [by[k].date, Math.round(by[k].value * 1000) / 1000]);
  }

  // ---------- 한국부동산원 주간 아파트 매매가격지수(odcloud) ----------
  async function weeklyIndex(key, sido, sgg, onProgress) {
    if (!key) throw new Error('공공데이터포털 인증키가 필요합니다(데이터 화면에서 입력).');
    const first = await get(API.weekly + '?' + qs({ serviceKey: plainKey(key), page: 1, perPage: 50, returnType: 'JSON' }));
    const rows0 = first.data || [];
    if (!rows0.length) throw new Error('자료가 비어 있습니다. 활용신청 승인 여부를 확인하세요.');
    const f = detect(rows0);
    if (!f.dateKey || !f.valKey || !f.regionKey) return { raw: rows0.slice(0, 5), fields: f, series: [], note: '필드를 자동 인식하지 못했습니다.' };
    // 지역 조건으로 다시 요청(지원하지 않으면 전체를 페이지로 읽음)
    let rows = [];
    try {
      const r = await get(API.weekly + '?' + qs({ serviceKey: plainKey(key), page: 1, perPage: 5000, returnType: 'JSON', [`cond[${f.regionKey}::LIKE]`]: sgg }));
      rows = (r.data || []).filter((x) => matchRegion(x[f.regionKey], sido, sgg));
    } catch (e) { rows = []; }
    if (!rows.length) {
      const total = first.totalCount || first.matchCount || 0; const per = 5000; const pages = Math.min(40, Math.ceil(total / per) || 1);
      for (let p = 1; p <= pages; p++) {
        const r = await get(API.weekly + '?' + qs({ serviceKey: plainKey(key), page: p, perPage: per, returnType: 'JSON' }));
        rows = rows.concat((r.data || []).filter((x) => matchRegion(x[f.regionKey], sido, sgg)));
        if (onProgress) onProgress(p, pages);
      }
    }
    const series = monthly(rows.map((x) => ({ date: toDate(x[f.dateKey]), value: parseFloat(x[f.valKey]) })));
    return { fields: f, series, region: rows[0] ? String(rows[0][f.regionKey]) : sgg, raw: rows.slice(0, 3), source: '한국부동산원 주간아파트동향(매매가격지수)' };
  }

  // ---------- R-ONE 통계표 ----------
  async function roneIndex(key, sido, sgg, statId, cycle) {
    if (!key) throw new Error('R-ONE 인증키가 필요합니다(R-ONE 오픈API에서 발급).');
    let rows = []; let p = 1; let total = Infinity;
    while (rows.length < total && p <= 30) {
      const r = await get(API.rone + '?' + qs({ KEY: plainKey(key), Type: 'json', pIndex: p, pSize: 1000, STATBL_ID: statId || RONE_DEFAULT.statId, DTACYCLE_CD: cycle || RONE_DEFAULT.cycle }));
      const arr = r.SttsApiTblData || [];
      const head = (arr[0] && arr[0].head) || [];
      const res = head.find((h) => h.RESULT); if (res && res.RESULT && !/000/.test(res.RESULT.CODE)) throw new Error('R-ONE: ' + res.RESULT.MESSAGE);
      const cnt = head.find((h) => h.list_total_count); if (cnt) total = +cnt.list_total_count;
      const part = (arr[1] && arr[1].row) || []; if (!part.length) break;
      rows = rows.concat(part); p++;
    }
    const pick = rows.filter((x) => matchRegion(x.CLS_FULLNM || x.CLS_NM, sido, sgg));
    const series = monthly(pick.map((x) => ({ date: toDate(x.WRTTIME_IDTFR_ID || x.WRTTIME_DESC), value: parseFloat(x.DTA_VAL) })));
    return { series, region: pick[0] ? (pick[0].CLS_FULLNM || pick[0].CLS_NM) : sgg, raw: rows.slice(0, 3), source: 'R-ONE 통계표 ' + (statId || RONE_DEFAULT.statId) };
  }

  // ---------- 국토교통부 아파트 매매 실거래가 ----------
  function parseTradesXML(text) {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    const code = (doc.querySelector('resultCode') || {}).textContent || '';
    if (code && !/^0+$/.test(code.trim())) throw new Error('실거래가 API: ' + ((doc.querySelector('resultMsg') || {}).textContent || code));
    return Array.from(doc.querySelectorAll('item')).map((it) => {
      const g = (n) => { const e = it.querySelector(n); return e ? e.textContent.trim() : ''; };
      return {
        apt: g('aptNm'), dong: g('umdNm'), jibun: g('jibun'), area: parseFloat(g('excluUseAr')), floor: g('floor'),
        price: (parseFloat(g('dealAmount').replace(/,/g, '')) || 0) * 1e4,
        date: `${g('dealYear')}-${String(g('dealMonth')).padStart(2, '0')}-${String(g('dealDay')).padStart(2, '0')}`,
        cancelled: !!g('cdealType'), built: g('buildYear'),
      };
    });
  }
  async function trades(key, lawdCd, ym) {
    if (!key) throw new Error('공공데이터포털 인증키가 필요합니다.');
    if (!/^\d{5}$/.test(lawdCd || '')) throw new Error('시군구 법정동코드(5자리)가 없습니다. 지역을 다시 골라 주세요.');
    const text = await get(API.trades + '?' + qs({ serviceKey: plainKey(key), LAWD_CD: lawdCd, DEAL_YMD: ym, pageNo: 1, numOfRows: 1000 }), 'text');
    return parseTradesXML(text);
  }
  async function recentTrades(key, re, months, asOf, onProgress) {
    const out = [];
    for (let k = 0; k < months; k++) {
      const d = u.addMonths(asOf, -k); const ym = d.slice(0, 4) + d.slice(5, 7);
      const list = await trades(key, re.lawdCd || AM.regions.lawdCode(re.sido, re.sgg), ym);
      out.push(...list); if (onProgress) onProgress(k + 1, months);
    }
    const name = String(re.complex || '').replace(/\s+/g, '');
    const area = +re.area || 0;
    const mine = out.filter((t) => !t.cancelled && (!name || t.apt.replace(/\s+/g, '').includes(name)) && (!area || Math.abs(t.area - area) <= 3));
    mine.sort((a, b) => u.cmp(b.date, a.date));
    const prices = mine.map((t) => t.price).sort((a, b) => a - b);
    const median = prices.length ? (prices.length % 2 ? prices[(prices.length - 1) / 2] : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2) : null;
    return { all: out.length, list: mine, median, months };
  }

  // ---------- CSV 가져오기(R-ONE 화면에서 내려받은 표) ----------
  function parseCSV(text) {
    const rows = []; let row = []; let cur = ''; let q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',' || c === '\t') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
  }
  // 세로 표(첫 열 날짜, 나머지 열 지역), 가로 표(머리글 기간, 줄마다 지역), 긴 표(날짜·지역·지수 열)를 모두 받는다
  function csvSeries(text, sido, sgg) {
    const rows = parseCSV(text); if (rows.length < 2) throw new Error('CSV 내용이 비어 있습니다.');
    // 머리글 줄: 날짜가 아닌 글자가 가장 많은 앞쪽 줄
    let h = 0; for (let i = 0; i < Math.min(rows.length, 10); i++) { if (rows[i].filter((c) => /[가-힣A-Za-z]/.test(c)).length >= 2) { h = i; break; } }
    const head = rows[h].map((c) => c.trim()); const body = rows.slice(h + 1);
    const dateCol = head.findIndex((c, i) => body.slice(0, 10).filter((r) => toDate(r[i])).length >= Math.min(5, body.length));
    // 가로 표(R-ONE 내려받기 형태): 머리글이 기간, 각 줄이 지역
    const dateHeads = head.map((c, i) => [i, toDate(c)]).filter((x) => x[1]);
    if (dateHeads.length >= 3 && dateCol < 0) {
      const labelIdx = head.map((c, i) => i).filter((i) => !dateHeads.some((x) => x[0] === i));
      const label = (r) => labelIdx.map((i) => String(r[i] || '').trim()).filter(Boolean).join(' ');
      const sd = String(sido || '').replace(/(특별자치시|특별자치도|특별시|광역시|도)$/, '');
      const rowsWith = body.filter((r) => label(r));
      const cand = rowsWith.filter((r) => matchRegion(label(r), sido, sgg));
      const row = cand.find((r) => sd && label(r).includes(sd)) || cand[0];
      const seriesOf = (r) => monthly(dateHeads.map((x) => ({ date: x[1], value: parseFloat(String(r[x[0]]).replace(/,/g, '')) })));
      if (row) return { series: seriesOf(row), region: label(row), columns: head };
      return { series: [], region: '', columns: head, needPickRow: true, labels: rowsWith.map(label), pick: (i) => seriesOf(rowsWith[i]) };
    }
    // 넓은 표(세로): 첫 열 날짜, 나머지 열 지역
    const regionCol = head.findIndex((c, i) => i !== dateCol && matchRegion(c, sido, sgg));
    if (dateCol >= 0 && regionCol >= 0) {
      return { series: monthly(body.map((r) => ({ date: toDate(r[dateCol]), value: parseFloat(String(r[regionCol]).replace(/,/g, '')) }))), region: head[regionCol], columns: head };
    }
    // 긴 표
    const objs = body.map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
    const f = detect(objs);
    if (f.dateKey && f.valKey && f.regionKey) {
      const pick = objs.filter((o) => matchRegion(o[f.regionKey], sido, sgg));
      return { series: monthly(pick.map((o) => ({ date: toDate(o[f.dateKey]), value: parseFloat(String(o[f.valKey]).replace(/,/g, '')) }))), region: pick[0] ? pick[0][f.regionKey] : '', columns: head };
    }
    // 날짜 열이 있고 지역 열을 찾지 못하면 열 목록을 돌려줘 사용자가 고르게 한다
    return { series: [], region: '', columns: head, dateCol, body, needPick: true };
  }
  function csvPick(res, col) {
    return monthly(res.body.map((r) => ({ date: toDate(r[res.dateCol]), value: parseFloat(String(r[col]).replace(/,/g, '')) })));
  }

  // ---------- 지수로 현재 시세 추정 ----------
  function at(series, date) {
    let best = null;
    for (const [d, v] of series || []) { if (u.cmp(d, date) <= 0) best = [d, v]; else break; }
    return best;
  }
  function estimate(re, asOf) {
    const s = re.index && re.index.series; if (!s || s.length < 2 || !(+re.acqPrice > 0) || !u.valid(re.acqDate)) return null;
    const a = at(s, re.acqDate) || s[0]; const b = at(s, asOf) || s[s.length - 1];
    if (!a || !b || !(a[1] > 0)) return null;
    const ratio = b[1] / a[1];
    return { value: Math.round(+re.acqPrice * ratio / 1e5) * 1e5, ratio, from: a, to: b, approx: u.cmp(a[0], re.acqDate) > 0 };
  }

  AM.reb = { API, RONE_DEFAULT, detectProxy, proxyPossible, inClaude, weeklyIndex, roneIndex, trades, recentTrades, parseCSV, csvSeries, csvPick, estimate, at, toDate, monthly, matchRegion, parseTradesXML };
})(window.AM = window.AM || {});
