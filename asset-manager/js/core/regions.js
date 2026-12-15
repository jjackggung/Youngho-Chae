/* 규제지역 판정: 조정대상지역 / 투기과열지구 / 토지거래허가구역.
 * 기간은 국토교통부 발표 기준. 2017~2022년 경기 지역의 과거 지정기간은 '추정'이므로
 * 화면에서 확인 필요로 표시하고, 자산마다 직접 덮어쓸 수 있게 한다. */
(function (AM) {
  'use strict';
  const u = AM.u;

  const SEOUL_CORE = ['강남구', '서초구', '송파구', '용산구'];
  const GG_1015 = ['과천시', '광명시', '성남시 분당구', '성남시 수정구', '성남시 중원구', '수원시 영통구', '수원시 장안구', '수원시 팔달구', '안양시 동안구', '용인시 수지구', '의왕시', '하남시'];
  const GG_2607 = ['화성시 동탄구', '용인시 기흥구', '구리시'];

  // 각 항목: { sido, sgg: [...] | '*', periods: [[from,to,certain]] }
  const ADJUSTED = [
    { sido: '서울특별시', sgg: SEOUL_CORE, periods: [['2016-11-03', null, true]] },
    { sido: '서울특별시', sgg: '*', periods: [['2016-11-03', '2023-01-04', true], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['과천시', '성남시 분당구', '성남시 수정구', '하남시'], periods: [['2016-11-03', '2023-01-04', false], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['광명시'], periods: [['2017-06-19', '2023-01-04', false], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['성남시 중원구'], periods: [['2016-11-03', '2022-11-13', false], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['수원시 팔달구'], periods: [['2018-08-28', '2022-11-13', false], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['수원시 영통구', '수원시 장안구', '의왕시'], periods: [['2020-02-21', '2022-11-13', false], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['안양시 동안구', '용인시 수지구'], periods: [['2018-12-31', '2022-11-13', false], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['용인시 기흥구', '구리시'], periods: [['2018-12-31', '2022-11-13', false], ['2026-07-01', null, true]] },
    { sido: '경기도', sgg: ['화성시 동탄구', '화성시'], periods: [['2016-11-03', '2022-11-13', false], ['2026-07-01', null, false]], note: '동탄지구에 한해 지정 — 주소 확인' },
  ];
  const SPECULATIVE = [
    { sido: '서울특별시', sgg: SEOUL_CORE, periods: [['2017-08-03', null, true]] },
    { sido: '서울특별시', sgg: '*', periods: [['2017-08-03', '2023-01-04', true], ['2025-10-16', null, true]] },
    { sido: '경기도', sgg: GG_1015, periods: [['2025-10-16', null, true]] },
    { sido: '경기도', sgg: ['용인시 기흥구', '구리시', '화성시 동탄구'], periods: [['2026-07-01', null, true]] },
    { sido: '경기도', sgg: ['화성시'], periods: [['2026-07-01', null, false]], note: '동탄지구에 한해 지정 — 주소 확인' },
  ];
  // 토지거래허가구역(주택 매수 시 허가 + 2년 실거주 의무)
  const LAND_PERMIT = [
    { sido: '서울특별시', sgg: SEOUL_CORE, periods: [['2025-03-24', '2026-12-31', true]] },
    { sido: '서울특별시', sgg: '*', periods: [['2025-10-20', '2026-12-31', true]] },
    { sido: '경기도', sgg: GG_1015, periods: [['2025-10-20', '2026-12-31', true]] },
    { sido: '경기도', sgg: GG_2607, periods: [['2026-07-01', '2027-12-31', false]] },
  ];
  const LAND_PERMIT_EXPIRY_UNKNOWN = '2026-12-31';

  function matches(entry, sido, sgg) {
    if (entry.sido !== sido) return false;
    if (entry.sgg === '*') return true;
    return entry.sgg.includes(sgg);
  }
  function lookup(list, sido, sgg, date) {
    // 더 구체적인(명시된) 항목을 먼저 본다
    const hits = list.filter((e) => matches(e, sido, sgg)).sort((a, b) => (a.sgg === '*') - (b.sgg === '*'));
    if (!hits.length) return { on: false, certain: true, known: false };
    const e = hits[0];
    for (const [from, to, certain] of e.periods) {
      if (u.onOrAfter(date, from) && (!to || u.cmp(date, to) <= 0)) return { on: true, certain, from, to, note: e.note || '', known: true };
    }
    return { on: false, certain: e.periods.every((p) => p[2]), known: true, note: e.note || '' };
  }

  function adjusted(sido, sgg, date) { return lookup(ADJUSTED, sido, sgg, date); }
  function speculative(sido, sgg, date) { return lookup(SPECULATIVE, sido, sgg, date); }
  function landPermit(sido, sgg, date) {
    const r = lookup(LAND_PERMIT, sido, sgg, date);
    if (!r.on && r.known) {
      // 만료일이 지난 날짜는 연장 여부를 모름
      const e = LAND_PERMIT.filter((x) => matches(x, sido, sgg));
      const lastTo = e.length ? e[0].periods[e[0].periods.length - 1][1] : null;
      if (lastTo && u.cmp(date, lastTo) > 0 && lastTo === LAND_PERMIT_EXPIRY_UNKNOWN) return { on: null, certain: false, known: true, note: '2026.12.31 지정기한 이후 — 연장 여부 확인 필요' };
    }
    return r;
  }

  // 자산에 저장된 수동 값(true/false)이 있으면 그것을 우선
  function resolve(override, auto) {
    if (override === true || override === false) return { on: override, certain: true, manual: true };
    return auto;
  }

  function sidoList() { return (AM.regionList || []).map((r) => r[0]); }
  function sggList(sido) { const r = (AM.regionList || []).find((x) => x[0] === sido); return r ? r[1] : []; }
  function lawdCode(sido, sgg) { const hit = sggList(sido).find((x) => x[0] === sgg); return hit ? hit[1] : ''; }
  // 수도권·광역시·세종 여부(지방 저가주택 중과 배제 판단용)
  function isCapitalOrMetro(sido) {
    return ['서울특별시', '경기도', '인천광역시', '부산광역시', '대구광역시', '광주광역시', '대전광역시', '울산광역시', '세종특별자치시'].includes(sido);
  }

  AM.regions = { adjusted, speculative, landPermit, resolve, sidoList, sggList, lawdCode, isCapitalOrMetro, SEOUL_CORE, GG_1015, GG_2607 };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
