const test = require('node:test');
const assert = require('node:assert/strict');
const AM = require('./load');
const u = AM.u;
const asOf = '2026-12-15';

test('영업일 보정', () => {
  assert.equal(u.isBusinessDay('2027-01-01'), false); // 신정(금)
  assert.equal(u.nextBusinessDay('2027-01-01'), '2027-01-04');
  assert.equal(u.prevBusinessDay('2027-01-31'), '2027-01-29'); // 일요일 → 금요일
  assert.equal(u.prevBusinessDay('2026-12-31'), '2026-12-31');
});

test('예시 데이터: 계산이 모두 돈다', () => {
  const st = AM.sample.sample();
  assert.equal(st.meta.sample, true);
  const ann = AM.holding.annual(st, 2027);
  assert.ok(ann.totalHH > 0);
  const inh = AM.inherit.compute(st, st.scenarios[0], asOf);
  assert.ok(inh.payable > 0);
  assert.deepEqual(inh.heirs.slice().sort(), ['me', 'mo']);
  const sell = AM.property.sellability(st.realEstates.find((r) => r.id === 're_gangnam'), st, asOf);
  assert.equal(sell.status, 'restricted');
});

test('매도 시점 비교: 2027년 첫 영업일이 최저(3주택 중과 완화)', () => {
  const st = AM.sample.sample();
  const re = st.realEstates.find((r) => r.id === 're_songpa');
  const scan = AM.property.saleScan(re, st, asOf, 12, {});
  assert.equal(scan.points[0].date, '2026-12-31');
  assert.ok(scan.points.every((p) => u.isBusinessDay(p.date)));
  const jan = scan.points.find((p) => p.date === '2027-01-04');
  assert.ok(jan, '2027-01-04 후보가 있어야 함');
  assert.ok(jan.tax < scan.points[0].tax);
  assert.ok(scan.points[0].alt !== null && scan.points[0].alt < scan.points[0].tax); // 소급 완화 대안
});

test('절세 조언: 방어적·공격적 모두 생성, 핵심 항목 포함', () => {
  const st = AM.sample.sample();
  const adv = AM.advice.generate(st, asOf);
  assert.ok(adv.defensive.length >= 3);
  assert.ok(adv.aggressive.length >= 3);
  const titles = adv.all.map((a) => a.title).join('\n');
  assert.match(titles, /강남 재건축 아파트: 지금 팔면 매수인이 조합원 자격을 못 받습니다/);
  assert.match(titles, /배우자 상속 비율/);
  assert.match(titles, /미국주식 계좌: 배우자 증여 후 1년 뒤 매도/);
  for (const a of adv.all) {
    assert.ok(['defensive', 'aggressive'].includes(a.style));
    assert.ok(a.title && a.body && a.officer && a.basis, a.title);
    if (a.saving !== null && a.saving !== undefined) assert.ok(a.saving > 0, a.title);
  }
  // 우선순위 내림차순
  for (let i = 1; i < adv.all.length; i++) assert.ok(adv.all[i - 1].priority >= adv.all[i].priority);
});

test('절세 조언: 빈 데이터에서도 오류 없이 동작', () => {
  const st = AM.sample.empty();
  const adv = AM.advice.generate(st, asOf);
  assert.ok(Array.isArray(adv.all));
  const tl = AM.timeline.build(st, asOf, { years: 2 });
  assert.ok(tl.some((e) => e.kind === 'law'));
});

test('증여 신고기한 조언: 미신고 표시된 기한 경과 증여', () => {
  const st = AM.sample.sample();
  st.gifts.push({ id: 'late', date: '2026-07-01', donorId: 'me', recipientId: 'c1', value: 3e8, reported: false });
  const adv = AM.advice.generate(st, asOf);
  const hit = adv.defensive.find((a) => (a.refs || []).some((r) => r.id === 'late'));
  assert.ok(hit, '기한후신고 조언');
  assert.equal(hit.risk, 'high');
  const soon = AM.sample.sample();
  soon.gifts.push({ id: 'soon', date: '2026-10-20', donorId: 'me', recipientId: 'c1', value: 3e8 });
  const adv2 = AM.advice.generate(soon, asOf);
  assert.ok(adv2.defensive.some((a) => /신고기한 D-/.test(a.title)));
});

test('일정: 예외 충족일·공제 회복·세법 시행일', () => {
  const st = AM.sample.sample();
  const tl = AM.timeline.build(st, asOf, { years: 3 });
  assert.ok(tl.some((e) => e.date === '2027-03-20' && e.kind === 'rule'));
  assert.ok(tl.some((e) => e.date === '2029-01-11' && e.kind === 'gift'));
  assert.ok(tl.some((e) => e.date === '2028-01-01' && e.kind === 'law'));
  for (let i = 1; i < tl.length; i++) assert.ok(u.cmp(tl[i - 1].date, tl[i].date) <= 0);
  assert.ok(!tl.some((e) => /보유세 기준일 전날 — 매도 잔금/.test(e.title))); // 자산별 중복 제거
});
