// 한국부동산원·국토부 자료 해석(네트워크 없이 확인할 수 있는 부분)
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const AM = require('./load');
globalThis.window = globalThis; // 앱 스크립트는 window.AM에 붙는다
require(path.join(__dirname, '..', 'js', 'app', 'reb.js'));
const R = AM.reb;

test('날짜 해석', () => {
  assert.equal(R.toDate('2024-03-11'), '2024-03-11');
  assert.equal(R.toDate('20240311'), '2024-03-11');
  assert.equal(R.toDate('2024.03'), '2024-03-31');
  assert.equal(R.toDate('202402'), '2024-02-29');
  assert.equal(R.toDate('2024년 3월'), '2024-03-31');
  assert.equal(R.toDate('지역'), null);
});

test('지역 맞추기', () => {
  assert.ok(R.matchRegion('서울 송파구', '서울특별시', '송파구'));
  assert.ok(R.matchRegion('송파구', '서울특별시', '송파구'));
  assert.ok(R.matchRegion('경기 수원시 영통구', '경기도', '수원시 영통구'));
  assert.ok(!R.matchRegion('서울 강남구', '서울특별시', '송파구'));
});

test('CSV: 세로 표(첫 열 날짜, 지역 열)', () => {
  const csv = '날짜,서울 송파구,서울 강남구\n2025-01-06,100.1,101\n2025-02-03,100.5,101.4\n2025-02-24,100.9,101.9\n2025-03-03,101.2,102\n2025-04-07,101.8,102.2\n';
  const r = R.csvSeries(csv, '서울특별시', '송파구');
  assert.equal(r.region, '서울 송파구');
  assert.deepEqual(r.series[1], ['2025-02-24', 100.9]); // 달마다 마지막 값
  assert.equal(r.series.length, 4);
});

test('CSV: 가로 표(머리글 기간, 줄마다 지역) — R-ONE 내려받기 형태', () => {
  const csv = '﻿지역,세부,2025.01,2025.02,2025.03\n서울,,95.1,95.4,95.9\n,강남구,"1,01.2",101.5,102.0\n,송파구,99.0,99.3,99.9\n부산,해운대구,88,88.1,88.3\n';
  const r = R.csvSeries(csv, '서울특별시', '송파구');
  assert.equal(r.region, '송파구');
  assert.deepEqual(r.series, [['2025-01-31', 99], ['2025-02-28', 99.3], ['2025-03-31', 99.9]]);
  const miss = R.csvSeries(csv, '서울특별시', '마포구');
  assert.ok(miss.needPickRow);
  assert.ok(miss.labels.includes('부산 해운대구'));
  assert.equal(miss.pick(miss.labels.indexOf('부산 해운대구'))[2][1], 88.3);
});

test('CSV: 긴 표(날짜·지역·지수 열)', () => {
  const csv = '기준일자,지역명,매매가격지수\n2025-01-06,서울 송파구,100\n2025-01-06,서울 마포구,90\n2025-02-03,서울 송파구,101\n2025-02-03,서울 마포구,91\n2025-03-03,서울 송파구,102\n2025-03-03,서울 마포구,92\n';
  const r = R.csvSeries(csv, '서울특별시', '마포구');
  assert.deepEqual(r.series.map((p) => p[1]), [90, 91, 92]);
});

test('지수로 시세 추정', () => {
  const re = { acqPrice: 1e9, acqDate: '2020-03-15', index: { series: [['2020-02-29', 80], ['2020-03-31', 82], ['2026-11-30', 123]] } };
  const e = R.estimate(re, '2026-12-15');
  assert.equal(e.from[0], '2020-02-29'); // 취득일 직전 값
  assert.equal(e.value, 1537500000);
});

test('로컬 프록시 확인은 http(s)로 연 claude.ai 밖 페이지에서만', async () => {
  const had = { location: 'location' in globalThis, claude: 'claude' in globalThis };
  const saved = { location: globalThis.location, claude: globalThis.claude, fetch: globalThis.fetch };
  try {
    globalThis.location = { protocol: 'http:', hostname: '127.0.0.1' };
    assert.equal(R.proxyPossible(), true);
    globalThis.location = { protocol: 'file:', hostname: '' };
    assert.equal(R.proxyPossible(), false);
    globalThis.location = { protocol: 'https:', hostname: 'abc.frame.claudeusercontent.com' };
    assert.equal(R.proxyPossible(), false);
    // 호스트 이름과 상관없이 런타임(claude.use)이 있으면 아티팩트 안으로 본다
    globalThis.location = { protocol: 'http:', hostname: 'abc.frame.localhost' };
    globalThis.claude = { use: async () => null };
    assert.equal(R.inClaude(), true);
    assert.equal(R.proxyPossible(), false);
    let calls = 0;
    globalThis.fetch = async () => { calls++; return { ok: true, text: async () => 'ok' }; };
    assert.equal(await R.detectProxy(), false);
    assert.equal(calls, 0); // 아티팩트 안에서는 proxy/ping을 묻지 않는다(콘솔 404 방지)
  } finally {
    globalThis.fetch = saved.fetch;
    if (had.location) globalThis.location = saved.location; else delete globalThis.location;
    if (had.claude) globalThis.claude = saved.claude; else delete globalThis.claude;
  }
});
