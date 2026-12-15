/* 예시 데이터(가상의 가족). 처음 열었을 때 화면이 비어 있지 않도록 쓰며 '예시'로 표시한다.
 * 단지명·주소는 실제 단지를 가리키지 않도록 일반 명칭만 쓴다. */
(function (AM) {
  'use strict';

  function sample() {
    return {
      version: 1,
      meta: { sample: true, createdAt: Date.now() },
      settings: { asOf: '', view: 'household', usePending: false, reb: { serviceKey: '', proxy: '', lastSync: null } },
      members: [
        { id: 'me', name: '본인', relation: 'self', birth: '1975-05-12' },
        { id: 'sp', name: '배우자', relation: 'spouse', birth: '1977-09-03' },
        { id: 'c1', name: '첫째', relation: 'child', birth: '2003-02-14', household: true },
        { id: 'c2', name: '둘째', relation: 'child', birth: '2012-11-20' },
        { id: 'fa', name: '아버지', relation: 'parent', birth: '1948-03-02' },
        { id: 'mo', name: '어머니', relation: 'parent', birth: '1951-07-19' },
      ],
      realEstates: [
        {
          id: 're_songpa', name: '송파 아파트', type: 'apt', sido: '서울특별시', sgg: '송파구', lawdCd: '11710', address: '서울 송파구 (예시)', complex: '', area: 84.9,
          owners: [{ memberId: 'me', share: 50 }, { memberId: 'sp', share: 50 }],
          acqDate: '2015-06-20', acqCause: 'purchase', acqPrice: 1.02e9, expenses: 4.1e7,
          marketPrice: 2.4e9, marketAsOf: '2026-11-30', marketSource: 'manual', officialPrice: 1.68e9,
          residence: [{ from: '2015-07-01', to: '' }], rental: { isRented: false },
          redev: { kind: 'none' }, plan: {}, memo: '실거주 중',
        },
        {
          id: 're_gangnam', name: '강남 재건축 아파트', type: 'apt', sido: '서울특별시', sgg: '강남구', lawdCd: '11680', address: '서울 강남구 (예시)', complex: '', area: 76.5,
          owners: [{ memberId: 'me', share: 100 }],
          acqDate: '2019-04-10', acqCause: 'purchase', acqPrice: 9.5e8, expenses: 3.2e7,
          marketPrice: 2.3e9, marketAsOf: '2026-11-30', marketSource: 'manual', officialPrice: 1.5e9,
          residence: [], rental: { isRented: true, deposit: 6e8, monthly: 0, endDate: '2027-08-31' },
          redev: { kind: 'reconstruction', union: '2021-06-15', project: '2024-03-20', disposition: '', construction: '', completion: '', transfer: '', preValue: 0, exception: '' },
          plan: {}, memo: '조합설립인가 후 매수 아님(인가 전 취득)',
        },
        {
          id: 're_suwon', name: '수원 영통 아파트', type: 'apt', sido: '경기도', sgg: '수원시 영통구', lawdCd: '41117', address: '경기 수원시 영통구 (예시)', complex: '', area: 59.9,
          owners: [{ memberId: 'sp', share: 100 }],
          acqDate: '2021-09-01', acqCause: 'purchase', acqPrice: 5.4e8, expenses: 1.4e7,
          marketPrice: 6.1e8, marketAsOf: '2026-11-30', marketSource: 'manual', officialPrice: 4.3e8,
          residence: [], rental: { isRented: true, deposit: 3.2e8, monthly: 0, endDate: '2027-04-30' },
          redev: { kind: 'none' }, plan: { sellDate: '2027-05-20', sellPrice: 6.1e8, note: '임대차 만료 후 매도' }, memo: '',
        },
        {
          id: 're_mapo', name: '아버지 마포 다가구주택', type: 'multi', sido: '서울특별시', sgg: '마포구', lawdCd: '11440', address: '서울 마포구 (예시)', complex: '', area: 198,
          owners: [{ memberId: 'fa', share: 100 }],
          acqDate: '1995-03-02', acqCause: 'purchase', acqPrice: 2.1e8, expenses: 0,
          marketPrice: 1.8e9, marketAsOf: '2026-11-30', marketSource: 'manual', officialPrice: 9.8e8,
          residence: [{ from: '1995-03-10', to: '' }], rental: { isRented: true, deposit: 2e8, monthly: 0, endDate: '2028-02-28' },
          redev: { kind: 'none' }, plan: {}, memo: '1층 거주, 2~3층 전세',
        },
        {
          id: 're_land', name: '춘천 토지', type: 'land', sido: '강원특별자치도', sgg: '춘천시', lawdCd: '51110', address: '강원 춘천시 (예시)', complex: '', area: 1650,
          owners: [{ memberId: 'me', share: 100 }],
          acqDate: '2012-10-05', acqCause: 'purchase', acqPrice: 1.2e8, expenses: 5e6,
          marketPrice: 3e8, marketAsOf: '2026-06-30', marketSource: 'manual', officialPrice: 1.6e8,
          residence: [], rental: { isRented: false }, redev: { kind: 'none' }, plan: {}, memo: '',
        },
      ],
      movables: [
        { id: 'mv_dep', name: '정기예금', category: 'deposit', ownerId: 'me', value: 1.2e8, cost: 1.2e8, maturity: '2027-03-31' },
        { id: 'mv_kr', name: '국내주식 계좌', category: 'stock_kr', ownerId: 'me', value: 8.5e7, cost: 7e7 },
        { id: 'mv_us', name: '미국주식 계좌', category: 'stock_us', ownerId: 'me', value: 1.6e8, cost: 9e7 },
        { id: 'mv_isa', name: '중개형 ISA', category: 'isa', ownerId: 'sp', value: 3e7, cost: 2.7e7 },
        { id: 'mv_pen', name: '연금저축', category: 'pension', ownerId: 'me', value: 4.2e7, cost: 3.6e7 },
        { id: 'mv_coin', name: '가상자산', category: 'crypto', ownerId: 'me', value: 1.2e7, cost: 1.5e7 },
        { id: 'mv_car', name: '자동차', category: 'car', ownerId: 'me', value: 3.5e7, cost: 6.2e7 },
        { id: 'mv_fa', name: '아버지 예금', category: 'deposit', ownerId: 'fa', value: 6e8, cost: 6e8 },
        { id: 'mv_mo', name: '어머니 예금', category: 'deposit', ownerId: 'mo', value: 2e8, cost: 2e8 },
      ],
      liabilities: [
        { id: 'lb_mort', name: '송파 아파트 주택담보대출', type: 'mortgage', ownerId: 'me', balance: 3e8, rate: 0.041, maturity: '2045-06-20', reId: 're_songpa' },
      ],
      gifts: [
        { id: 'g_fa_me', date: '2017-08-10', donorId: 'fa', recipientId: 'me', value: 1e8, debt: 0, assetType: 'cash', reported: true, memo: '' },
        { id: 'g_me_c2', date: '2019-01-10', donorId: 'me', recipientId: 'c2', value: 2e7, debt: 0, assetType: 'cash', reported: true, memo: '' },
        { id: 'g_fa_c1', date: '2022-05-20', donorId: 'fa', recipientId: 'c1', value: 3e7, debt: 0, assetType: 'cash', reported: true, memo: '할아버지 대학 입학 축하금' },
        { id: 'g_me_c1', date: '2023-03-15', donorId: 'me', recipientId: 'c1', value: 5e7, debt: 0, assetType: 'cash', reported: true, memo: '' },
      ],
      scenarios: [
        { id: 'sc_fa', name: '아버지 상속(가정)', decedentId: 'fa', date: '2030-12-31', valuation: 'market', growth: { realEstate: 0.02, financial: 0 }, spouseShare: null, heirIds: [], funeral: 1e7, charnel: 0, cohabit: { eligible: false }, otherDeduction: 0, extraAssets: [], extraDebts: [] },
      ],
    };
  }

  function empty() {
    return {
      version: 1, meta: { sample: false, createdAt: Date.now() },
      settings: { asOf: '', view: 'household', usePending: false, reb: { serviceKey: '', proxy: '', lastSync: null } },
      members: [{ id: 'me', name: '본인', relation: 'self', birth: '' }],
      realEstates: [], movables: [], liabilities: [], gifts: [], scenarios: [],
    };
  }

  AM.sample = { sample, empty };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
