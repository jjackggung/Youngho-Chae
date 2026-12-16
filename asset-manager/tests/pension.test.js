const test = require('node:test');
const assert = require('node:assert/strict');
const AM = require('./load');
const P = AM.pension;
const near = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} (±${tol})`);

const me = (extra) => Object.assign({ id: 'me', name: '본인', relation: 'self', birth: '1966-03-01' }, extra || {});
const state = (pensions, members, more) => Object.assign({ members: members || [me()], pensions, movables: [], scenarios: [] }, more || {});

test('퇴직소득세: 근속연수공제·환산급여공제 구간이 이어지고 1억·20년은 112만원', () => {
  for (const n of [5, 10, 20]) {
    const rows = AM.rules.pension.serviceDeduction;
    const i = rows.findIndex((r) => n <= r[0]);
    const [, base, per, after] = rows[i + 1];
    assert.equal(P.serviceDeduction(n), base + per * (n - after), `근속 ${n}년 경계`);
  }
  assert.equal(P.serviceDeduction(3), 3e6);
  assert.equal(P.serviceDeduction(21), 4.3e7);
  for (const x of [8e6, 7e7, 1e8, 3e8]) {
    const rows = AM.rules.pension.convertedDeduction;
    const i = rows.findIndex((r) => x <= r[0]);
    const [, base, rate, after] = rows[i + 1];
    near(P.convertedDeduction(x), base + rate * (x - after), 1e-6);
  }
  const t = P.retirementTax(1e8, 20);
  assert.equal(t.serviceDed, 4e7);
  assert.equal(t.converted, 3.6e7);
  near(t.convertedDed, 2.48e7, 1e-6);
  assert.equal(t.tax, 1120000);
  assert.equal(t.local, 112000);
  assert.equal(t.total, 1232000);
  // 근속연수공제가 퇴직급여보다 크면 세금 0
  assert.equal(P.retirementTax(3e6, 5).tax, 0);
});

test('근속연수: 1년 미만 끝수는 1년으로', () => {
  assert.equal(P.serviceYears('2006-03-02', '2026-03-01'), 20);
  assert.equal(P.serviceYears('2006-03-02', '2026-03-02'), 21);
  assert.equal(P.serviceYears('2026-01-01', '2026-03-31'), 1);
  assert.equal(P.serviceYears('2026-05-01', '2026-03-31'), 0);
});

test('이연퇴직소득 연금수령 경감: 2026년부터 21년차 이후 50%', () => {
  assert.equal(P.retireRatio(1, '2026-07-01'), 0.7);
  assert.equal(P.retireRatio(10, '2026-07-01'), 0.7);
  assert.equal(P.retireRatio(11, '2026-07-01'), 0.6);
  assert.equal(P.retireRatio(20, '2026-07-01'), 0.6);
  assert.equal(P.retireRatio(21, '2026-07-01'), 0.5);
  assert.equal(P.retireRatio(21, '2025-07-01'), 0.6);
  near(P.avgRatio(10, 2027), 0.7, 1e-12);
  near(P.avgRatio(20, 2027), 0.65, 1e-12);
  near(P.avgRatio(30, 2027), (10 * 0.7 + 10 * 0.6 + 10 * 0.5) / 30, 1e-12);
  const o = P.retireOptions(1e8, 20, 2027, { years: [10, 30] });
  assert.equal(o.lump, 1232000);
  assert.equal(o.options[0].tax, Math.floor(1120000 * 0.7 * 1.1));
  assert.ok(o.options[1].saving > o.options[0].saving);
});

test('연금소득세율: 나이별, 종신계약은 2026년부터 3%', () => {
  assert.equal(P.pensionRate(60, false, '2026-07-01'), 0.05);
  assert.equal(P.pensionRate(70, false, '2026-07-01'), 0.04);
  assert.equal(P.pensionRate(85, false, '2026-07-01'), 0.03);
  assert.equal(P.pensionRate(60, true, '2026-07-01'), 0.03);
  assert.equal(P.pensionRate(60, true, '2025-07-01'), 0.04);
  assert.equal(P.pensionRate(82, true, '2025-07-01'), 0.03);
});

test('세액공제: 연금저축 600만·합계 900만, 총급여 5,500만원 기준 15%/12%', () => {
  const ps = [
    { id: 's', kind: 'savings', ownerId: 'me', value: 1e7, contrib: { 2026: 7e6 } },
    { id: 'i', kind: 'irp', ownerId: 'me', value: 5e6, contrib: { 2026: 3e6 } },
  ];
  let c = P.credit(state(ps, [me({ income: { kind: 'wage', amount: 5e7 } })]), 'me', 2026);
  assert.equal(c.eligSavings, 6e6);
  assert.equal(c.eligRetire, 3e6);
  assert.equal(c.rate, 0.15);
  assert.equal(c.national, 1350000);
  assert.equal(c.credit, 1485000);
  assert.equal(c.roomTotal, 0);
  assert.equal(c.over, 1e6);
  c = P.credit(state(ps, [me({ income: { kind: 'wage', amount: 6e7 } })]), 'me', 2026);
  assert.equal(c.rate, 0.12);
  assert.equal(c.credit, Math.floor(9e6 * 0.12) * 1.1);
  // 종합소득은 4,500만원 기준
  assert.equal(P.credit(state(ps, [me({ income: { kind: 'global', amount: 5e7 } })]), 'me', 2026).rate, 0.12);
  // 소득을 모르면 낮은 공제율
  const unknown = P.credit(state(ps), 'me', 2026);
  assert.equal(unknown.rate, 0.12);
  assert.equal(unknown.rateKnown, false);
  // IRP만 900만원 넘게 내면 초과분은 다음 해로
  const irpOnly = P.credit(state([{ id: 'i', kind: 'irp', ownerId: 'me', contrib: { 2026: 1.2e7 } }]), 'me', 2026);
  assert.equal(irpOnly.eligRetire, 9e6);
  assert.equal(irpOnly.over, 3e6);
});

test('세액공제: 남은 한도와 채우면 받을 환급, ISA 전환 추가 한도, 결정세액 부족', () => {
  const ps = [{ id: 's', kind: 'savings', ownerId: 'me', contrib: { 2026: 2e6 }, isa: { 2026: 3e7 } }];
  const c = P.credit(state(ps, [me({ income: { kind: 'wage', amount: 4e7, taxBefore: 5e5 } })]), 'me', 2026);
  assert.equal(c.roomTotal, 7e6);
  assert.equal(c.roomSavings, 4e6);
  assert.equal(c.fillRefund, Math.floor(7e6 * 0.15 * 1.1));
  assert.equal(c.isaExtra, 3e6);
  assert.equal(c.national, Math.floor((2e6 + 3e6) * 0.15));
  assert.equal(c.usable, 550000);
  assert.equal(c.lost, Math.floor((750000 - 500000) * 1.1));
  // 다른 해 납입은 섞이지 않는다
  assert.equal(P.credit(state(ps), 'me', 2025).savings, 0);
});

test('청년 IRP 15%는 미확정 세법을 켰을 때 2027년 납입분부터만', () => {
  const young = { id: 'y', name: '자녀', relation: 'child', birth: '2000-06-01', military: 2, income: { kind: 'wage', amount: 7e7 } };
  const ps = [{ id: 'i', kind: 'irp', ownerId: 'y', contrib: { 2026: 3e6, 2027: 3e6 } }];
  const st = state(ps, [young]);
  assert.equal(P.credit(st, 'y', 2027).rateRetire, 0.12);
  assert.equal(P.credit(st, 'y', 2026, { usePending: true }).rateRetire, 0.12);
  const c = P.credit(st, 'y', 2027, { usePending: true });
  assert.equal(c.youth, true);
  assert.equal(c.rateRetire, 0.15);
  // 병역 기간을 빼고도 34세를 넘으면 해당 없음
  const older = Object.assign({}, young, { birth: '1985-01-01', military: 2 });
  assert.equal(P.credit(state(ps, [older]), 'y', 2027, { usePending: true }).youth, false);
});

test('연금수령 개시일: 55세와 가입 5년 중 늦은 날, 퇴직금이 들어 있으면 가입기간 요건 없음', () => {
  const m = me({ birth: '1970-05-10' });
  assert.equal(P.eligibleDate({ kind: 'savings', joinDate: '2020-03-01' }, m), '2025-05-10');
  assert.equal(P.eligibleDate({ kind: 'savings', joinDate: '2022-01-01' }, m), '2027-01-01');
  assert.equal(P.eligibleDate({ kind: 'irp', joinDate: '2022-01-01', retirement: 1e8 }, m), '2025-05-10');
  assert.equal(P.eligibleDate({ kind: 'savings', joinDate: '2022-01-01' }, { id: 'x' }), null);
  assert.equal(P.limitFor(1e8, 1), 1.2e7);
  assert.equal(P.limitFor(1e8, 6), 2.4e7);
  assert.equal(P.limitFor(1e8, 11), Infinity);
  assert.equal(P.oldAccount({ joinDate: '2012-12-01' }), true);
  assert.equal(P.oldAccount({ joinDate: '2013-03-01' }), false);
});

test('수령 시뮬레이션: 과세제외 → 퇴직소득 → 그 밖의 소득 순서와 세금', () => {
  const p = { id: 'a', kind: 'irp', ownerId: 'me', joinDate: '2015-01-01', value: 1e8, nonDeducted: 1e7, retirement: 3e7, retirementTax: 3e6,
    plan: { startAge: 60, years: 10, growth: 0 } };
  const sim = P.simulate(state([p]), 'me', '2026-12-15');
  const [r1, r2, r3, r4] = sim.rows;
  assert.equal(r1.year, 2026);
  assert.equal(r1.items[0].k, 6); // 2021년 55세 → 2026년 6년차
  near(r1.gross, 1e7);
  near(r1.items[0].non, 1e7);
  assert.equal(r1.tax, 0);
  // 2027~2029: 퇴직소득 3,000만원을 1,000만원씩, 퇴직소득세의 70%
  near(r2.items[0].ret, 1e7);
  assert.equal(r2.retTax, Math.floor(1e7 * 0.1 * 0.7 * 1.1));
  assert.equal(r2.penTax, 0);
  near(r3.items[0].ret, 1e7);
  near(r4.items[0].ret, 1e7);
  // 2030년부터 세액공제 원금·수익: 61세 이후 5.5%
  const r5 = sim.rows[4];
  near(r5.items[0].taxable, 1e7);
  near(r5.penTax, 1e7 * 0.05 * 1.1, 1);
  assert.equal(sim.rows.length, 10);
  near(sim.totals.gross, 1e8, 5);
  assert.equal(sim.warnings.length, 0);
});

test('수령 시뮬레이션: 1,500만원 초과 해는 전액 16.5%, 한도 초과분은 연금외수령', () => {
  const p = { id: 'a', kind: 'savings', ownerId: 'me', joinDate: '2015-01-01', value: 2e8, plan: { startAge: 60, years: 8, growth: 0 } };
  const sim = P.simulate(state([p]), 'me', '2026-12-15');
  const r = sim.rows[0];
  near(r.gross, 2.5e7);
  assert.equal(r.sep, true);
  near(r.penTax, 2.5e7 * 0.15 * 1.1, 1);
  const sep = sim.warnings.find((w) => w.kind === 'sep');
  assert.ok(sep && sep.extra > 0);
  // 한도: 5년 만에 다 찾으면 6년차 2억 ÷ 5 × 1.2 = 4,800만원 넘는 부분 없음, 2년이면 넘는다
  const fast = P.simulate(state([Object.assign({}, p, { plan: { startAge: 60, years: 2, growth: 0 } })]), 'me', '2026-12-15');
  const f1 = fast.rows[0];
  near(f1.items[0].limit, 4.8e7);
  near(f1.overLimit, 1e8 - 4.8e7);
  assert.equal(f1.otherTax, Math.floor((1e8 - 4.8e7) * 0.15 * 1.1));
  assert.ok(fast.warnings.some((w) => w.kind === 'limit'));
});

test('수령 시뮬레이션: DB형 퇴직 → IRP 이전, 일시금 선택, 생년월일 없음', () => {
  const db = { id: 'd', kind: 'db', ownerId: 'me', joinDate: '2001-01-02', value: 1.5e8,
    retire: { hire: '2001-01-02', date: '2028-12-31', wage: 6e6, wageGrowth: 0 }, plan: { startAge: 63, years: 10, growth: 0 } };
  const sim = P.simulate(state([db]), 'me', '2026-12-15');
  const b = sim.buckets[0];
  assert.equal(b.svc, 28);
  assert.equal(b.retireAmount, 6e6 * 28);
  const ev = sim.rows.find((r) => r.year === 2028);
  assert.ok(ev && ev.events.some((e) => e.includes('IRP')));
  const first = sim.rows.find((r) => r.gross > 0);
  assert.equal(first.year, 2029); // 1966년생 63세
  const rt = P.retirementTax(6e6 * 28, 28);
  assert.equal(first.retTax, Math.floor(6e6 * 28 / 10 * (rt.tax / (6e6 * 28)) * 0.7 * 1.1));
  const lump = P.simulate(state([Object.assign({}, db, { plan: { lump: true } })]), 'me', '2026-12-15');
  assert.equal(lump.rows.length, 1);
  assert.equal(lump.rows[0].lumpTax, rt.total);
  const noBirth = P.simulate(state([db], [{ id: 'me', relation: 'self' }]), 'me', '2026-12-15');
  assert.ok(noBirth.warnings.some((w) => w.kind === 'skip'));
  // 퇴직일이 지났으면 계획에서 빼고 안내
  const past = P.simulate(state([Object.assign({}, db, { retire: { date: '2026-01-31' } })]), 'me', '2026-12-15');
  assert.ok(past.warnings.some((w) => w.kind === 'skip'));
});

test('연금보험 비과세 요건', () => {
  const m = me();
  const ok = P.insuranceCheck({ joinDate: '2010-01-01', ins: { pay: 'monthly', premium: 3e6, payYears: 10 } }, m, '2026-12-15');
  assert.equal(ok.status, 'ok'); // 2017.4.1 전 계약은 월 보험료 한도 없음
  const over = P.insuranceCheck({ joinDate: '2020-01-01', ins: { pay: 'monthly', premium: 2e6, payYears: 10 } }, m, '2026-12-15');
  assert.equal(over.status, 'fail');
  const wait = P.insuranceCheck({ joinDate: '2020-01-01', ins: { pay: 'monthly', premium: 1e6, payYears: 5 } }, m, '2026-12-15');
  assert.equal(wait.status, 'wait');
  assert.equal(wait.keepDate, '2030-01-01');
  assert.equal(P.insuranceCheck({ joinDate: '2015-01-01', ins: { pay: 'lump', premium: 1.5e8 } }, m, '2026-12-15').status, 'ok');
  assert.equal(P.insuranceCheck({ joinDate: '2018-01-01', ins: { pay: 'lump', premium: 1.5e8 } }, m, '2026-12-15').status, 'fail');
  assert.equal(P.insuranceCheck({ joinDate: '2018-01-01', ins: { pay: 'lifetime' }, plan: { startAge: 50 } }, m, '2026-12-15').status, 'fail');
});

test('예전 금융자산의 연금저축·IRP를 연금 목록으로 옮긴다(두 번 해도 같음)', () => {
  const st = { movables: [
    { id: 'p1', category: 'pension', name: '미래 IRP', ownerId: 'me', value: 1e7 },
    { id: 'p2', category: 'pension', name: '연금저축펀드', ownerId: 'me', value: 2e7 },
    { id: 'd1', category: 'deposit', name: '예금', ownerId: 'me', value: 5e7 },
  ] };
  P.adopt(st);
  assert.deepEqual(st.pensions.map((p) => [p.id, p.kind, p.value]), [['p1', 'irp', 1e7], ['p2', 'savings', 2e7]]);
  assert.deepEqual(st.movables.map((m) => m.id), ['d1']);
  P.adopt(st);
  assert.equal(st.pensions.length, 2);
});

test('일정·조언: 연말 납입 마감, 퇴직금 연금수령, 연금보험 유지', () => {
  const ps = [
    { id: 's', kind: 'savings', ownerId: 'me', joinDate: '2015-01-01', value: 3e7, contrib: { 2026: 1e6 } },
    { id: 'd', kind: 'db', ownerId: 'me', joinDate: '2001-01-02', value: 1.5e8, retire: { hire: '2001-01-02', date: '2027-12-31', wage: 6e6, wageGrowth: 0 }, plan: { lump: true } },
    { id: 'a', kind: 'annuity', ownerId: 'me', joinDate: '2020-01-01', value: 4e7, ins: { pay: 'monthly', premium: 5e5, payYears: 10, paid: 3.6e7 } },
  ];
  const st = state(ps, [me({ income: { kind: 'wage', amount: 5e7 } })]);
  const ev = P.events(st, '2026-12-15');
  assert.ok(ev.some((e) => e.date === '2026-12-31' && e.title.includes('세액공제')));
  assert.ok(ev.some((e) => e.date === '2027-12-31' && e.title.includes('퇴직')));
  assert.ok(ev.some((e) => e.date === '2030-01-01' && e.title.includes('10년')));
  const adv = P.adviceItems(st, '2026-12-15');
  const fill = adv.find((a) => a.title.includes('12월 31일'));
  assert.ok(fill && fill.style === 'defensive' && fill.priority === 88);
  assert.equal(fill.saving, Math.floor(8e6 * 0.15 * 1.1));
  const ret = adv.find((a) => a.title.includes('퇴직금'));
  assert.ok(ret && ret.style === 'aggressive');
  const rt = P.retirementTax(6e6 * 27, 27);
  assert.equal(ret.saving, rt.total - Math.floor(rt.tax * P.avgRatio(25, 2027) * 1.1));
  const keep = adv.find((a) => a.title.includes('이자 비과세'));
  assert.ok(keep && keep.due === '2030-01-01');
  for (const a of adv) {
    assert.ok(['defensive', 'aggressive'].includes(a.style));
    assert.ok(a.title && a.body && a.basis);
    assert.ok(Array.isArray(a.refs));
  }
  // 소득도 올해 납입도 없는 사람(은퇴한 부모)에게는 '더 내면 환급'을 권하지 않는다
  const retired = { id: 'fa', name: '아버지', relation: 'parent', birth: '1948-03-02' };
  const st2 = state(ps.concat([{ id: 'f', kind: 'savings', ownerId: 'fa', joinDate: '2001-03-02', value: 8e7 }]), [me({ income: { kind: 'wage', amount: 5e7 } }), retired]);
  assert.ok(!P.adviceItems(st2, '2026-12-15').some((a) => a.title.startsWith('아버지') && a.title.includes('환급')));
  assert.deepEqual(P.creditPeople(st2, null, 2026).map((m) => m.id), ['me']);
  assert.deepEqual(P.creditPeople(st2, null, 2026, true).map((m) => m.id), ['me', 'fa']);
  const sum = P.summary(st, null, '2026-12-15');
  assert.equal(sum.total, 3e7 + 1.5e8 + 4e7);
  assert.equal(sum.byGroup['퇴직연금'], 1.5e8);
  assert.equal(sum.fill, Math.floor(8e6 * 0.15 * 1.1));
});
