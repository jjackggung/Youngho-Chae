const test = require('node:test');
const assert = require('node:assert/strict');
const AM = require('./load');
const u = AM.u;

const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} (±${tol})`);

test('금액 파싱·날짜 유틸', () => {
  assert.equal(u.parseMoney('12억 5천'), 1.25e9);
  assert.equal(u.parseMoney('3억5000만'), 3.5e8);
  assert.equal(u.parseMoney('3억5000'), 3.5e8);
  assert.equal(u.parseMoney('4,500만원'), 4.5e7);
  assert.equal(u.parseMoney('1,250,000,000'), 1.25e9);
  assert.equal(u.parseMoney('12.5억'), 1.25e9);
  assert.equal(u.deadlineMonths('2026-03-15', 3), '2026-06-30');
  assert.equal(u.deadlineMonths('2026-12-10', 6), '2027-06-30');
  assert.equal(u.deadlineMonths('2026-08-31', 2), '2026-10-31');
  assert.equal(u.fullYears('2024-03-10', '2026-03-10'), 2);
  assert.equal(u.fullYears('2024-03-10', '2026-03-09'), 1);
  assert.equal(u.addYears('2024-02-29', 1), '2025-02-28');
  assert.equal(u.won(1234500000), '12억 3,450만원');
  assert.equal(u.wonShort(2.35e9), '23.5억');
  // 같은 금액은 짧은 표기와 긴 표기가 같은 만 단위로 보여야 함(82.5만 → 82만)
  assert.equal(u.wonShort(825000), '82만');
  assert.equal(u.won(825000), '82만원');
  assert.equal(u.wonShort(-1485000), '−148만');
});

const fam = [
  { id: 'me', name: '본인', relation: 'self', birth: '1975-05-12' },
  { id: 'sp', name: '배우자', relation: 'spouse', birth: '1977-09-03' },
  { id: 'c1', name: '첫째', relation: 'child', birth: '2003-02-14' },
  { id: 'c2', name: '둘째', relation: 'child', birth: '2012-11-20' },
  { id: 'fa', name: '아버지', relation: 'parent', birth: '1948-03-02' },
  { id: 'mo', name: '어머니', relation: 'parent', birth: '1951-07-19' },
];

test('가족 관계 판정', () => {
  const k = (a, b) => AM.family.kinship(fam.find((m) => m.id === a), fam.find((m) => m.id === b), fam);
  assert.equal(k('fa', 'me').cat, 'ascendant');
  assert.equal(k('me', 'fa').cat, 'descendant');
  assert.equal(k('me', 'sp').cat, 'spouse');
  assert.equal(k('fa', 'mo').cat, 'spouse');
  assert.equal(k('fa', 'c1').cat, 'ascendant');
  assert.equal(k('fa', 'c1').genSkip, true);
  assert.equal(k('sp', 'c1').cat, 'ascendant');
  assert.equal(k('fa', 'sp').cat, 'otherRelative');
  const heirs = AM.family.heirsOf(fam.find((m) => m.id === 'fa'), fam).map((m) => m.id).sort();
  assert.deepEqual(heirs, ['me', 'mo']);
});

test('증여세: 성년 자녀 1억, 5년 뒤 같은 부모 1억 합산', () => {
  const st = { members: fam, gifts: [
    { id: 'g1', date: '2018-03-10', donorId: 'me', recipientId: 'c1', value: 1e8 },
    { id: 'g2', date: '2023-03-10', donorId: 'sp', recipientId: 'c1', value: 1e8 },
  ] };
  const r = AM.gift.computeAll(st).byGift;
  // 2018: 첫째는 만 15세(미성년) → 공제 2천만
  assert.equal(r.g1.deduction, 2e7);
  near(r.g1.calcTax, 8e6);
  near(r.g1.payable, 8e6 * 0.97);
  // 2023: 성년, 부모는 동일인 합산 → 과세가액 2억, 공제 한도 5천만(이미 2천만 사용 + 3천만 추가)
  assert.equal(r.g2.taxable, 2e8);
  assert.equal(r.g2.deduction, 5e7);
  assert.equal(r.g2.base, 1.5e8);
  near(r.g2.calcTax, 2e7);
  // 기납부세액공제: 종전분 과세표준 8천만 → 800만
  near(r.g2.priorCredit, 8e6);
  near(r.g2.payable, (2e7 - 8e6) * 0.97);
});

test('증여세: 세대생략 할증·다른 직계존속 공제 공유·10년 회복', () => {
  const st = { members: fam, gifts: [
    { id: 'a', date: '2020-05-20', donorId: 'fa', recipientId: 'c2', value: 1e8 },
    { id: 'b', date: '2022-01-10', donorId: 'me', recipientId: 'c2', value: 2e7 },
  ] };
  const r = AM.gift.computeAll(st).byGift;
  assert.equal(r.a.genSkip, true);
  assert.equal(r.a.deduction, 2e7); // 미성년
  near(r.a.calcTax, 8e6 * 1.3); // 30% 할증
  assert.equal(r.b.deduction, 0); // 직계존속 공제 2천만은 조부 증여에서 이미 사용
  near(r.b.calcTax, 2e6);
  const s1 = AM.gift.status(st, '2026-12-15').byRecipient.c2.cats.ascendant;
  assert.equal(s1.used, 2e7);
  assert.equal(s1.remaining, 0);
  assert.equal(s1.fullRecovery, '2030-05-21');
  const s2 = AM.gift.status(st, '2030-05-21').byRecipient.c2.cats.ascendant;
  assert.equal(s2.used, 0);
});

test('증여세: 배우자 6억 공제, 혼인 공제 1억', () => {
  const st = { members: fam, gifts: [{ id: 's', date: '2025-01-05', donorId: 'me', recipientId: 'sp', value: 6e8 }] };
  assert.equal(AM.gift.computeAll(st).byGift.s.payable, 0);
  const st2 = { members: fam, gifts: [{ id: 'm', date: '2025-06-01', donorId: 'me', recipientId: 'c1', value: 1.5e8, marriageBirth: 1e8 }] };
  assert.equal(AM.gift.computeAll(st2).byGift.m.payable, 0);
});

test('상속세: 배우자+자녀 2명(성년), 아파트 20억·예금 5억', () => {
  const members = [
    { id: 'fa', relation: 'self', birth: '1950-01-01' },
    { id: 'mo', relation: 'spouse', birth: '1952-01-01' },
    { id: 'k1', relation: 'child', birth: '1980-01-01' },
    { id: 'k2', relation: 'child', birth: '1982-01-01' },
  ];
  const state = { members, gifts: [], liabilities: [],
    realEstates: [{ id: 'h', name: '아파트', type: 'apt', marketPrice: 20e8, owners: [{ memberId: 'fa', share: 100 }], acqDate: '2000-01-01' }],
    movables: [{ id: 'd', name: '예금', category: 'deposit', ownerId: 'fa', value: 5e8 }] };
  const r = AM.inherit.compute(state, { decedentId: 'fa', date: '2026-12-15', funeral: 1e7 }, '2026-12-15');
  assert.equal(r.gross, 25e8);
  assert.equal(r.taxable, 25e8 - 1e7);
  assert.equal(r.ded.dedA, 5e8);
  near(r.ded.legalShare, 1.5 / 3.5, 1e-9);
  near(r.ded.spouseDed, 25e8 * 1.5 / 3.5, 2);
  assert.equal(r.ded.finDed, 1e8);
  const base = 25e8 - 1e7 - (5e8 + 25e8 * 1.5 / 3.5 + 1e8);
  near(r.base, base, 2);
  near(r.calcTax, Math.floor(base * 0.3 - 6e7), 2);
  near(r.payable, r.calcTax - Math.floor(r.calcTax * 0.03), 2);
  assert.equal(r.dueDate, '2027-06-30');
});

test('상속세: 10년 내 사전증여 합산과 증여세액공제', () => {
  const members = [
    { id: 'fa', relation: 'parent', birth: '1948-01-01' },
    { id: 'me', relation: 'self', birth: '1975-01-01' },
  ];
  const state = { members, liabilities: [], realEstates: [],
    movables: [{ id: 'd', name: '예금', category: 'deposit', ownerId: 'fa', value: 10e8 }],
    gifts: [{ id: 'g', date: '2020-01-01', donorId: 'fa', recipientId: 'me', value: 3e8 }, { id: 'old', date: '2010-01-01', donorId: 'fa', recipientId: 'me', value: 1e8 }] };
  const r = AM.inherit.compute(state, { decedentId: 'fa', date: '2026-12-15' }, '2026-12-15');
  const inc = r.prior.filter((p) => p.included).map((p) => p.id);
  assert.deepEqual(inc, ['g']);
  assert.equal(r.priorValue, 3e8);
  assert.ok(r.giftCredit > 0);
  // 2030년 이후 개시면 2020년 증여는 합산 제외
  const r2 = AM.inherit.compute(state, { decedentId: 'fa', date: '2030-01-02' }, '2026-12-15');
  assert.equal(r2.priorValue, 0);
});

const seoulOne = {
  id: 'p1', name: '송파 아파트', type: 'apt', sido: '서울특별시', sgg: '송파구',
  owners: [{ memberId: 'me', share: 100 }], acqDate: '2015-06-20', acqCause: 'purchase', acqPrice: 10.2e8, expenses: 3e7,
  marketPrice: 24e8, officialPrice: 16.8e8, residence: [{ from: '2015-07-01' }],
};

test('양도세: 1세대1주택 고가주택(12억 초과분 과세, 표2 80%)', () => {
  const state = { members: fam, realEstates: [seoulOne], gifts: [] };
  const r = AM.property.transferTax(seoulOne, state, { date: '2026-12-20', price: 24e8, ownerId: 'me' });
  assert.equal(r.oneHouse.eligible, true);
  near(r.gain, 13.5e8);
  near(r.taxableGain, 13.5e8 * 12 / 24);
  near(r.ltRate, 0.8, 1e-9);
  const base = 13.5e8 * 0.5 * 0.2 - 2.5e6;
  near(r.base, base, 2);
  near(r.tax, Math.floor(base * 0.35 - 15.44e6), 2);
  near(r.local, Math.floor(r.tax * 0.1), 1);
});

test('양도세: 2028년 장특공 과도기(보유 2%+거주 6%) — 거주 2년', () => {
  const re = Object.assign({}, seoulOne, { residence: [{ from: '2024-01-01', to: '2026-03-01' }] });
  const state = { members: fam, realEstates: [re], gifts: [] };
  const r = AM.property.transferTax(re, state, { date: '2028-03-02', price: 24e8, ownerId: 'me' });
  near(r.ltRate, 0.20 + 0.12, 1e-9);
  const r29 = AM.property.transferTax(re, state, { date: '2029-03-02', price: 24e8, ownerId: 'me' });
  near(r29.ltRate, 0.16, 1e-9);
  const r27 = AM.property.transferTax(re, state, { date: '2027-03-02', price: 24e8, ownerId: 'me' });
  near(r27.ltRate, 0.40 + 0.08, 1e-9);
});

test('양도세: 조정대상지역 2주택 중과(2026 하반기 +20%p) vs 2027 +5%p', () => {
  const other = { id: 'p2', name: '수원', type: 'apt', sido: '경기도', sgg: '수원시 영통구', owners: [{ memberId: 'sp', share: 100 }], acqDate: '2021-09-01', acqPrice: 5.4e8, marketPrice: 6.1e8, officialPrice: 4.3e8 };
  const state = { members: fam, realEstates: [seoulOne, other], gifts: [] };
  const r26 = AM.property.transferTax(other, state, { date: '2026-12-20', price: 6.1e8, ownerId: 'sp' });
  assert.equal(r26.surApplies, true);
  assert.equal(r26.add, 0.2);
  assert.equal(r26.ltAmount, 0);
  assert.ok(r26.alt && r26.alt.total < r26.total);
  const r27 = AM.property.transferTax(other, state, { date: '2027-03-20', price: 6.1e8, ownerId: 'sp' });
  assert.equal(r27.add, 0.05);
  assert.ok(r27.total < r26.total);
  // 2025년 유예 기간에는 중과 없음
  const r25 = AM.property.transferTax(other, state, { date: '2025-03-20', price: 6.1e8, ownerId: 'sp' });
  assert.equal(r25.add, 0);
});

test('매매 가능 여부: 투기과열지구 재건축 조합설립인가 후 + 사업 지연 예외일', () => {
  const re = { id: 'r', name: '강남 재건축', type: 'apt', sido: '서울특별시', sgg: '강남구', owners: [{ memberId: 'me', share: 100 }],
    acqDate: '2019-04-10', acqPrice: 9.5e8, marketPrice: 23e8, rental: { isRented: true, deposit: 6e8, endDate: '2027-04-30' },
    redev: { kind: 'reconstruction', union: '2021-06-15', project: '2024-03-20' } };
  const state = { members: fam, realEstates: [re, seoulOne], gifts: [] };
  const s = AM.property.sellability(re, state, '2026-12-15');
  assert.equal(s.status, 'restricted');
  assert.ok(s.exceptions.some((e) => e.date === '2027-03-20'));
  const later = AM.property.sellability(re, state, '2027-03-21');
  assert.equal(later.status, 'conditional');
});

test('규제지역 판정', () => {
  assert.equal(AM.regions.adjusted('서울특별시', '마포구', '2024-05-01').on, false);
  assert.equal(AM.regions.adjusted('서울특별시', '마포구', '2026-01-01').on, true);
  assert.equal(AM.regions.adjusted('서울특별시', '강남구', '2024-05-01').on, true);
  assert.equal(AM.regions.speculative('경기도', '과천시', '2026-12-15').on, true);
  assert.equal(AM.regions.adjusted('부산광역시', '해운대구', '2026-12-15').on, false);
  assert.equal(AM.regions.landPermit('서울특별시', '노원구', '2027-03-01').on, null);
});

test('보유세: 2027년 실거주 1주택 단독 14억 공제', () => {
  const re = Object.assign({}, seoulOne, { owners: [{ memberId: 'me', share: 100 }] });
  const st = { members: fam, realEstates: [re] };
  const y27 = AM.holding.annual(st, 2027);
  const p = y27.persons.find((x) => x.memberId === 'me');
  near(p.base, (16.8e8 - 14e8) * 0.7, 1);
  const y26 = AM.holding.annual(st, 2026);
  const p26 = y26.persons.find((x) => x.memberId === 'me');
  near(p26.base, (16.8e8 - 12e8) * 0.6, 1);
  // 비거주로 바꾸면 2027년 공제 12억
  const re2 = Object.assign({}, re, { residence: [{ from: '2015-07-01', to: '2020-01-01' }] });
  const y27b = AM.holding.annual({ members: fam, realEstates: [re2] }, 2027);
  near(y27b.persons[0].base, (16.8e8 - 12e8) * 0.7, 1);
});

test('취득세', () => {
  assert.equal(AM.rules.acquisition.houseBase(7.5e8), 0.02);
  const g = AM.holding.acquisitionTax({ price: 10e8, kind: 'house', cause: 'gift', adjusted: true, official: 7e8 });
  assert.equal(g.rate, 0.12);
  const b = AM.holding.acquisitionTax({ price: 10e8, kind: 'house', cause: 'purchase', houses: 2, adjusted: true });
  assert.equal(b.rate, 0.08);
});
