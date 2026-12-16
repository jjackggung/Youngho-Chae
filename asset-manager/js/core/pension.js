/* 연금 계산 — 퇴직연금(DB·DC·IRP)과 개인연금(연금저축·연금보험).
 * 1) 연금계좌 세액공제(소득세법 제59조의3): 연금저축 600만·합계 900만·ISA 만기 전환 추가 한도, 올해 남은 한도
 * 2) 퇴직소득세(제48조·제55조)와 IRP로 옮겨 연금으로 받을 때 경감(실제 수령연차 10년까지 70%, 20년까지 60%, 그 뒤 50%)
 * 3) 연금수령 요건(55세·가입 5년)·연금수령한도(평가액 ÷ (11 − 연차) × 120%)·인출 순서(과세제외 → 이연퇴직소득 → 그 밖의 소득)
 * 4) 사적연금 연 1,500만원 분리과세 기준, 연금외수령(한도 초과·중도 인출) 기타소득 15%
 * 5) 연금보험 이자 비과세 요건(시행령 제25조)
 * 세금은 지방소득세(10%)를 포함한 금액이다. */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family;
  const R = () => AM.rules.pension;
  const LOCAL = () => 1 + AM.rules.pension.local;

  const KIND = {
    savings: { label: '연금저축', group: '개인연금', account: true, credit: 'savings', hint: '연금저축펀드·보험·신탁. 연 600만원까지 세액공제' },
    irp: { label: 'IRP', group: '퇴직연금', account: true, credit: 'retire', hint: '개인형 퇴직연금. 퇴직금을 옮겨 두거나 직접 납입(연금저축과 합쳐 900만원까지 세액공제)' },
    dc: { label: '퇴직연금 DC형', group: '퇴직연금', account: true, credit: 'retire', job: true, hint: '확정기여형. 회사가 매년 임금의 1/12 이상을 넣고 내가 운용. 내 추가납입은 세액공제' },
    db: { label: '퇴직연금 DB형', group: '퇴직연금', account: false, job: true, hint: '확정급여형. 퇴직 때 평균임금 × 근속연수만큼 받음' },
    annuity: { label: '연금보험', group: '개인연금', account: false, hint: '세제비적격 보험. 세액공제는 없고 10년 유지 등 요건을 채우면 이자 비과세' },
  };
  const SUBTYPE = { fund: '펀드', insurance: '보험', trust: '신탁' };
  const PAY = { monthly: '월납', lump: '일시납', lifetime: '종신형' };

  const num = (x) => Math.max(0, +x || 0);
  const byId = (state, id) => F.byId(state.members || [], id);
  const nameOf = (state, id) => { const m = byId(state, id); return m ? (m.name || F.relLabel(m.relation)) : '—'; };
  const isAlive = (m) => m && m.alive !== false;
  function list(state, ids) { return (state.pensions || []).filter((p) => KIND[p.kind] && (!ids || ids.includes(p.ownerId))); }
  const midYear = (y) => `${y}-07-01`;
  const ageIn = (m, y) => (m && m.birth ? u.age(m.birth, midYear(y)) : null);

  // ---------- 예전 자료 옮기기: 금융자산에 넣어 둔 '연금저축·IRP'를 연금 목록으로 ----------
  function adopt(st) {
    if (!Array.isArray(st.pensions)) st.pensions = [];
    if (!Array.isArray(st.movables)) return st;
    const moved = st.movables.filter((m) => m.category === 'pension');
    if (!moved.length) return st;
    for (const m of moved) {
      if (st.pensions.some((p) => p.id === m.id)) continue;
      st.pensions.push({
        id: m.id, name: m.name || '연금저축', kind: /irp/i.test(m.name || '') ? 'irp' : 'savings', subtype: 'fund', ownerId: m.ownerId,
        joinDate: '', value: num(m.value), nonDeducted: 0, retirement: 0, retirementTax: 0, contrib: {}, isa: {},
        plan: { startAge: 60, years: 20, growth: 0.03, annual: 0 }, memo: m.memo || '',
      });
    }
    st.movables = st.movables.filter((m) => m.category !== 'pension');
    return st;
  }

  // ---------- 1) 세액공제 ----------
  function rateFor(m) {
    const c = R().credit; const inc = (m && m.income) || {};
    const amt = num(inc.amount);
    if (!amt) return { rate: c.low, known: false, basis: '소득을 넣지 않아 낮은 공제율(13.2%)로 계산' };
    const global = inc.kind === 'global';
    const cut = global ? c.globalCut : c.wageCut;
    const high = amt <= cut;
    return { rate: high ? c.high : c.low, known: true, basis: `${global ? '종합소득금액' : '총급여'} ${u.wonShort(amt)} — ${u.wonShort(cut)} ${high ? '이하' : '초과'}` };
  }
  function youthOK(m, year) {
    const y = R().credit.youth; if (!m || !m.birth) return false;
    const a = u.age(m.birth, `${year}-12-31`) - Math.min(num(m.military), y.militaryMax);
    return year >= u.year(y.from) && a >= y.minAge && a <= y.maxAge;
  }
  const yearMap = (o, year) => num((o || {})[String(year)]);

  /* 한 사람의 어느 해 연금계좌 세액공제. opts.usePending이면 청년 IRP 15%(정부안)도 반영 */
  function credit(state, memberId, year, opts) {
    opts = opts || {};
    const c = R().credit; const m = byId(state, memberId);
    const accts = list(state, [memberId]).filter((p) => KIND[p.kind].credit);
    const savings = u.sum(accts.filter((p) => KIND[p.kind].credit === 'savings'), (p) => yearMap(p.contrib, year));
    const retire = u.sum(accts.filter((p) => KIND[p.kind].credit === 'retire'), (p) => yearMap(p.contrib, year));
    const isa = u.sum(accts, (p) => yearMap(p.isa, year));
    const eligSavings = Math.min(savings, c.savingsLimit);
    const eligRetire = Math.min(retire, Math.max(0, c.totalLimit - eligSavings));
    const isaExtra = Math.min(isa * c.isaRate, c.isaMax);
    const base = rateFor(m);
    const youth = !!(opts.usePending && youthOK(m, year) && c.youth.rate > base.rate);
    const rRetire = youth ? c.youth.rate : base.rate;
    const L = LOCAL();
    const national = u.trunc(eligSavings * base.rate + eligRetire * rRetire + isaExtra * base.rate);
    const roomTotal = Math.max(0, c.totalLimit - eligSavings - eligRetire);
    const roomSavings = Math.min(roomTotal, Math.max(0, c.savingsLimit - savings));
    const fillRefund = u.trunc(roomTotal * Math.max(base.rate, rRetire) * L);
    const taxBefore = m && m.income && num(m.income.taxBefore) > 0 ? num(m.income.taxBefore) : null;
    const usable = taxBefore === null ? national : Math.min(national, taxBefore);
    return {
      memberId, year, accounts: accts.map((p) => p.id),
      savings, retire, isa, eligSavings, eligRetire, isaExtra, eligible: eligSavings + eligRetire + isaExtra,
      rate: base.rate, rateRetire: rRetire, rateKnown: base.known, rateBasis: base.basis, youth,
      national, credit: u.trunc(national * L), usable: u.trunc(usable * L), lost: u.trunc((national - usable) * L), taxBefore,
      roomTotal, roomSavings, fillRefund,
      over: Math.max(0, savings - c.savingsLimit) + Math.max(0, retire - Math.max(0, c.totalLimit - eligSavings)), // 한도를 넘겨 낸 돈(다음 해 전환 가능)
    };
  }
  /* 세액공제를 따질 사람.
   * 기본: 소득을 넣었거나 그해 납입한 사람(조언·일정에 씀 — 소득 없는 은퇴자에게 '더 내면 환급'을 권하지 않도록)
   * all: 공제 대상 계좌가 있거나 소득을 넣은 사람(화면 목록용) */
  function creditPeople(state, ids, year, all) {
    const accts = list(state, ids).filter((p) => KIND[p.kind].credit);
    const owners = new Set(accts.map((p) => p.ownerId));
    const paid = new Set(accts.filter((p) => yearMap(p.contrib, year) > 0 || yearMap(p.isa, year) > 0).map((p) => p.ownerId));
    return (state.members || []).filter((m) => isAlive(m) && (!ids || ids.includes(m.id)) && (num((m.income || {}).amount) > 0 || (all ? owners.has(m.id) : paid.has(m.id))));
  }

  // ---------- 2) 퇴직소득세 ----------
  function serviceYears(hire, retire) {
    if (!u.valid(hire) || !u.valid(retire) || u.cmp(retire, hire) < 0) return 0;
    const end = u.addDays(retire, 1);
    const full = u.fullYears(hire, end);
    return u.cmp(u.addYears(hire, full), end) < 0 ? full + 1 : Math.max(1, full); // 1년 미만은 1년
  }
  function serviceDeduction(n) {
    for (const [upTo, base, per, after] of R().serviceDeduction) if (n <= upTo) return base + per * (n - after);
    return 0;
  }
  function convertedDeduction(x) {
    for (const [upTo, base, rate, after] of R().convertedDeduction) if (x <= upTo) return base + rate * (x - after);
    return 0;
  }
  function retirementTax(amount, years) {
    amount = num(amount); years = Math.max(1, Math.round(+years || 1));
    const sd = Math.min(amount, serviceDeduction(years));
    const converted = (amount - sd) * 12 / years;
    const cd = Math.min(converted, convertedDeduction(converted));
    const base = Math.max(0, converted - cd);
    const convTax = u.progressive(base, AM.rules.brackets.income).tax;
    const tax = u.trunc(convTax * years / 12);
    const local = u.trunc(tax * R().local);
    return { amount, years, serviceDed: sd, converted, convertedDed: cd, base, convTax, tax, local, total: tax + local, rate: amount > 0 ? (tax + local) / amount : 0 };
  }
  // 이연퇴직소득 연금수령 시 원천징수 비율(연금 실제 수령연차 기준)
  function retireRatio(actualYear, date) {
    const row = u.pick(R().retireRatio, date);
    for (const [upTo, r] of row.steps) if (actualYear <= upTo) return r;
    return row.steps[row.steps.length - 1][1];
  }
  // 퇴직급여를 n년 동안 똑같이 나눠 받을 때(운용수익 0 가정) 평균 비율
  function avgRatio(n, fromYear) {
    let s = 0; for (let i = 1; i <= n; i++) s += retireRatio(i, `${fromYear + i - 1}-07-01`);
    return s / n;
  }
  /* 퇴직급여 받는 방법 비교: 일시금 vs IRP로 옮겨 n년 연금 */
  function retireOptions(amount, svcYears, fromYear, opts) {
    opts = opts || {};
    const rt = opts.retTax !== undefined ? { tax: num(opts.retTax), total: u.trunc(num(opts.retTax) * LOCAL()) } : retirementTax(amount, svcYears);
    const L = LOCAL();
    const ns = opts.years || [10, 15, 20, 25, 30];
    return {
      amount: num(amount), years: svcYears, tax: rt, lump: rt.total,
      options: ns.map((n) => { const t = u.trunc(rt.tax * avgRatio(n, fromYear) * L); return { years: n, tax: t, saving: rt.total - t, perYear: num(amount) / n }; }),
    };
  }

  // ---------- 3) 연금수령 요건과 한도 ----------
  function oldAccount(p) { return !!p.pre2013 || (u.valid(p.joinDate) && u.before(p.joinDate, R().oldAccountBefore)); }
  // 연금으로 받을 수 있게 되는 날: 55세 생일과 가입 5년 중 늦은 날(이연퇴직소득이 있으면 가입기간 요건 없음)
  function eligibleDate(p, m) {
    const d55 = m && m.birth ? u.addYears(m.birth, R().minAge) : null;
    const d5 = u.valid(p.joinDate) && !(num(p.retirement) > 0) && p.kind !== 'db' && p.kind !== 'dc' ? u.addYears(p.joinDate, R().minJoinYears) : null;
    if (!d55) return null;
    return u.maxDate(d55, d5);
  }
  function limitFor(balance, k) { return k === null || k >= R().limitFreeYear ? Infinity : balance / (R().limitFreeYear - k) * R().limitFactor; }
  function pensionRate(age, lifetime, date) {
    let r = R().ageRates.find(([a]) => (age === null ? 0 : age) >= a); r = r ? r[1] : R().ageRates[R().ageRates.length - 1][1];
    if (lifetime) { const t = u.pick(R().lifetime, date); if (t && t.rate < r) r = t.rate; }
    return r;
  }

  // DB·DC: 퇴직일의 예상 퇴직급여
  function retireAmount(p, asOf) {
    const r = p.retire || {}; if (!u.valid(r.date)) return num(p.value);
    const t = Math.max(0, u.diffDays(asOf, r.date) / 365.25);
    const wg = r.wageGrowth === undefined || r.wageGrowth === null || r.wageGrowth === '' ? 0.02 : +r.wageGrowth;
    const hire = r.hire || p.joinDate;
    if (p.kind === 'db') {
      if (num(r.wage) > 0 && u.valid(hire)) return u.round(num(r.wage) * Math.pow(1 + wg, t) * serviceYears(hire, r.date));
      const now = u.valid(hire) ? serviceYears(hire, asOf) : 0; const then = u.valid(hire) ? serviceYears(hire, r.date) : 0;
      return u.round(num(p.value) * (now > 0 ? then / now : 1) * Math.pow(1 + wg, t));
    }
    const g = planOf(p).growth;
    const grown = num(p.value) * Math.pow(1 + g, t);
    const yearly = num(r.wage); // 회사 부담금: 연 임금총액의 1/12 ≈ 월평균임금
    const add = yearly > 0 ? yearly * (g ? (Math.pow(1 + g, t) - 1) / g : t) : 0;
    return u.round(grown + add);
  }
  function planOf(p) {
    const pl = Object.assign({ startAge: 60, years: 20, lifetime: false, growth: 0.03, annual: 0, lump: false, received: null }, p.plan || {});
    pl.startAge = Math.max(R().minAge, +pl.startAge || 60);
    pl.years = Math.max(1, Math.round(+pl.years || 20));
    pl.growth = pl.growth === null || pl.growth === '' || isNaN(+pl.growth) ? 0.03 : +pl.growth;
    return pl;
  }

  /* 한 사람의 연금 수령 계획을 해마다 계산한다.
   * over: { [계좌 id]: plan 일부 } — 비교용으로 계획을 바꿔 계산할 때 */
  function simulate(state, memberId, asOf, opts) {
    opts = opts || {};
    const m = byId(state, memberId); if (!m) return null;
    const y0 = u.year(asOf); const L = LOCAL(); const P = R();
    const lastYear = m.birth ? u.year(m.birth) + 100 : y0 + 45;
    const warnings = []; const buckets = [];
    for (const p of list(state, [memberId])) {
      const plan = Object.assign(planOf(p), (opts.over || {})[p.id] || {});
      const b = { id: p.id, name: p.name || KIND[p.kind].label, kind: p.kind, plan, g: plan.growth, non: 0, ret: 0, retUnit: 0, taxable: 0, principal: 0, gain: 0,
        active: true, startYear: null, endYear: null, eligible: null, base: oldAccount(p) ? P.oldAccountBase : 1, received: 0, lumpEvent: null, skipped: null, ins: null };
      if (!m.birth) { b.skipped = '생년월일이 없어 수령 시기를 계산할 수 없습니다'; buckets.push(b); continue; }
      if (p.kind === 'db' || p.kind === 'dc') {
        const r = p.retire || {};
        if (!u.valid(r.date) || u.cmp(r.date, asOf) <= 0) { b.skipped = '퇴직 예정일을 넣으면 퇴직금 수령 계획에 넣습니다'; buckets.push(b); continue; }
        b.active = false; b.activateYear = u.year(r.date); b.retireDate = r.date;
        b.retireAmount = retireAmount(p, asOf); b.svc = serviceYears(r.hire || p.joinDate, r.date) || 1;
        b.eligible = u.maxDate(u.addYears(m.birth, P.minAge), r.date);
      } else if (p.kind === 'annuity') {
        b.ins = insuranceCheck(p, m, asOf);
        b.principal = Math.min(num(p.value), num((p.ins || {}).paid) || num(p.value));
        b.gain = Math.max(0, num(p.value) - b.principal);
        b.eligible = u.addYears(m.birth, Math.max(45, Math.min(plan.startAge, 100)));
      } else {
        b.non = Math.min(num(p.value), num(p.nonDeducted));
        b.ret = Math.min(num(p.value) - b.non, num(p.retirement));
        b.retUnit = b.ret > 0 ? num(p.retirementTax) / b.ret : 0;
        b.taxable = Math.max(0, num(p.value) - b.non - b.ret);
        b.eligible = eligibleDate(p, m);
      }
      const wantStart = u.year(m.birth) + plan.startAge;
      b.startYear = Math.max(wantStart, u.year(b.eligible), b.activateYear || 0);
      if (plan.received !== null && plan.received !== '' && !isNaN(+plan.received) && b.startYear <= y0) b.received = Math.max(0, +plan.received);
      else if (b.startYear < y0) b.received = y0 - b.startYear;
      buckets.push(b);
    }

    const rows = [];
    for (let Y = y0; Y <= lastYear; Y++) {
      const age = ageIn(m, Y);
      const row = { year: Y, age, gross: 0, items: [], retTax: 0, otherTax: 0, insTax: 0, penBase: 0, penTaxLow: 0, penTax: 0, sep: false, overLimit: 0, lumpTax: 0, events: [] };
      for (const b of buckets) {
        if (b.skipped) continue;
        if (!b.active) {
          if (Y !== b.activateYear) continue;
          const rt = retirementTax(b.retireAmount, b.svc);
          if (b.plan.lump) {
            b.lumpEvent = { year: Y, amount: b.retireAmount, tax: rt.total };
            row.lumpTax += rt.total; row.gross += b.retireAmount;
            row.items.push({ id: b.id, name: b.name, gross: b.retireAmount, lump: true, tax: rt.total });
            row.events.push(`${b.name} 퇴직금 일시금`);
            b.skipped = 'lump'; continue;
          }
          b.active = true; b.ret = b.retireAmount; b.retUnit = b.retireAmount > 0 ? rt.tax / b.retireAmount : 0; b.taxable = 0; b.non = 0;
          row.events.push(`${b.name} 퇴직 — 퇴직금 ${u.wonShort(b.retireAmount)} IRP로 이전`);
        }
        const bal = b.kind === 'annuity' ? b.principal + b.gain : b.non + b.ret + b.taxable;
        if (bal <= 1) continue;
        if (Y < b.startYear) { // 수령 전: 계속 납입·운용
          const add = b.kind === 'annuity' ? 0 : num(b.plan.annual);
          if (b.kind === 'annuity') b.gain += bal * b.g; else b.taxable += bal * b.g + add;
          continue;
        }
        const k = b.kind === 'annuity' ? null : b.base + (Y - u.year(b.eligible));
        const limit = b.kind === 'annuity' ? Infinity : limitFor(bal, k);
        const n = b.plan.lifetime ? Math.max(1, P.lifeExpectancy - (age || 60) + 1) : Math.max(1, b.startYear + b.plan.years - Y);
        const v = 1 / (1 + b.g);
        let W = b.g ? bal * (1 - v) / (1 - Math.pow(v, n)) : bal / n;
        W = Math.min(bal, W);
        const item = { id: b.id, name: b.name, gross: W, k, limit, non: 0, ret: 0, taxable: 0, over: 0, retTax: 0, otherTax: 0, rate: 0, actual: b.received + 1 };
        if (b.kind === 'annuity') {
          const gainPart = W * (b.gain / bal);
          const free = b.ins && b.ins.status !== 'fail';
          item.insTax = free ? 0 : u.trunc(gainPart * P.insurance.interestRate);
          row.insTax += item.insTax;
          b.gain -= gainPart; b.principal -= W - gainPart;
        } else {
          let rest = W, inLeft = Math.min(W, limit);
          const take = (key) => { const a = Math.min(rest, b[key]); const wi = Math.min(a, inLeft); inLeft -= wi; rest -= a; b[key] -= a; return [wi, a - wi]; };
          const [nIn, nOut] = take('non');
          const [rIn, rOut] = take('ret');
          const [tIn, tOut] = take('taxable');
          item.non = nIn + nOut; item.ret = rIn + rOut; item.taxable = tIn + tOut; item.over = nOut + rOut + tOut;
          item.retTax = u.trunc((rIn * b.retUnit * retireRatio(b.received + 1, midYear(Y)) + rOut * b.retUnit) * L);
          item.otherTax = u.trunc(tOut * P.otherRate * L);
          item.rate = pensionRate(age, b.plan.lifetime, midYear(Y));
          item.penIn = tIn;
          row.retTax += item.retTax; row.otherTax += item.otherTax; row.penBase += tIn; row.penTaxLow += tIn * item.rate; row.overLimit += item.over;
        }
        b.received += 1;
        if (b.endYear === null || Y > b.endYear) b.endYear = Y;
        const left = b.kind === 'annuity' ? b.principal + b.gain : b.non + b.ret + b.taxable;
        if (b.kind === 'annuity') b.gain += left * b.g; else b.taxable += left * b.g;
        row.gross += W; row.items.push(item);
      }
      // 사적연금 1,500만원 기준(세액공제 원금·운용수익을 연금으로 받은 금액만 셈)
      row.sep = row.penBase > P.separateLimit;
      row.penTax = u.trunc((row.sep ? row.penBase * P.overRate : row.penTaxLow) * L);
      row.penTaxIfLow = u.trunc(row.penTaxLow * L);
      row.tax = row.penTax + row.retTax + row.otherTax + row.insTax + row.lumpTax;
      if (row.gross > 0 || row.events.length) rows.push(row);
      if (Y > y0 + 5 && buckets.every((b) => b.skipped || (b.active && (b.kind === 'annuity' ? b.principal + b.gain : b.non + b.ret + b.taxable) <= 1))) break;
    }
    const sepYears = rows.filter((r) => r.sep).map((r) => r.year);
    if (sepYears.length) warnings.push({ kind: 'sep', years: sepYears, extra: u.sum(rows.filter((r) => r.sep), (r) => r.penTax - r.penTaxIfLow) });
    const overYears = rows.filter((r) => r.overLimit > 1).map((r) => r.year);
    if (overYears.length) warnings.push({ kind: 'limit', years: overYears, amount: u.sum(rows, (r) => r.overLimit) });
    for (const b of buckets) if (b.skipped && b.skipped !== 'lump') warnings.push({ kind: 'skip', id: b.id, name: b.name, text: b.skipped });
    const gross = u.sum(rows, (r) => r.gross); const tax = u.sum(rows, (r) => r.tax);
    return { memberId, rows, buckets, warnings, totals: { gross, tax, eff: gross > 0 ? tax / gross : 0, first: rows.length ? rows[0].year : null } };
  }

  // 지금 모두 해지(연금외수령)하면: 과세제외 0, 이연퇴직소득 → 퇴직소득세 100%, 그 밖의 소득 → 기타소득 16.5%
  function lumpSum(p) {
    const L = LOCAL(); const val = num(p.value);
    const non = Math.min(val, num(p.nonDeducted)); const ret = Math.min(val - non, num(p.retirement)); const taxable = Math.max(0, val - non - ret);
    const retTax = ret > 0 ? u.trunc(num(p.retirementTax) * (ret / Math.max(ret, num(p.retirement))) * L) : 0;
    const other = u.trunc(taxable * R().otherRate * L);
    return { value: val, non, ret, taxable, retTax, other, total: retTax + other };
  }

  // ---------- 5) 연금보험 비과세 요건 ----------
  function insuranceCheck(p, m, asOf) {
    const I = R().insurance; const ins = p.ins || {}; const items = [];
    const keepDate = u.valid(p.joinDate) ? u.addYears(p.joinDate, I.keepYears) : null;
    const newRules = !u.valid(p.joinDate) || u.onOrAfter(p.joinDate, I.rulesFrom);
    const kept = keepDate ? (u.onOrAfter(asOf, keepDate) ? true : null) : null;
    const pay = ins.pay || 'monthly';
    if (pay === 'lifetime') {
      const sa = +((p.plan || {}).startAge) || 0;
      items.push({ ok: sa >= I.lifetimeStartAge, text: `55세 이후 연금 개시(계획 ${sa ? sa + '세' : '미입력'})` });
      items.push({ ok: true, text: '사망할 때까지 연금으로만 받음(중도 해지·일시 수령 불가)' });
      items.push({ ok: ins.sameHolder !== false, text: '계약자·피보험자·수익자가 같은 사람' });
    } else if (pay === 'lump') {
      const max = newRules ? I.lumpMax : I.oldLumpMax;
      items.push({ ok: num(ins.premium) <= max, text: `일시납 보험료 1인 합계 ${u.wonShort(max)} 이하(입력 ${u.wonShort(num(ins.premium))})` });
      items.push({ ok: kept, text: `10년 이상 유지${keepDate ? ` — ${u.korDate(keepDate)}` : '(가입일 미입력)'}`, wait: keepDate ? 'keep' : 'input' });
    } else {
      items.push({ ok: !newRules || num(ins.premium) <= I.monthlyMax, text: newRules ? `월 보험료 150만원 이하(입력 ${u.wonShort(num(ins.premium))})` : '2017.4.1 전 계약: 월 보험료 한도 없음' });
      items.push({ ok: (+ins.payYears || 0) >= I.monthlyPayYears ? true : (+ins.payYears ? false : null), text: `납입기간 5년 이상(입력 ${ins.payYears ? ins.payYears + '년' : '없음'})`, wait: 'input' });
      items.push({ ok: kept, text: `10년 이상 유지${keepDate ? ` — ${u.korDate(keepDate)}` : '(가입일 미입력)'}`, wait: keepDate ? 'keep' : 'input' });
    }
    const fail = items.some((x) => x.ok === false); const wait = items.some((x) => x.ok === null);
    return { status: fail ? 'fail' : wait ? 'wait' : 'ok', items, keepDate, pay };
  }

  // ---------- 요약·일정·조언 ----------
  function summary(state, ids, asOf, opts) {
    const ps = list(state, ids); const y = u.year(asOf);
    const people = creditPeople(state, ids, y);
    const credits = people.map((m) => credit(state, m.id, y, opts));
    const elig = ps.map((p) => ({ p, d: eligibleDate(p, byId(state, p.ownerId)) })).filter((x) => x.d && KIND[x.p.kind].account && x.p.kind !== 'dc');
    const next = elig.filter((x) => u.cmp(x.d, asOf) > 0).sort((a, b) => u.cmp(a.d, b.d))[0] || null;
    return {
      total: u.sum(ps, (p) => num(p.value)), count: ps.length, accounts: ps,
      byGroup: { 개인연금: u.sum(ps.filter((p) => KIND[p.kind].group === '개인연금'), (p) => num(p.value)), 퇴직연금: u.sum(ps.filter((p) => KIND[p.kind].group === '퇴직연금'), (p) => num(p.value)) },
      credits, credit: u.sum(credits, (c) => c.credit), fill: u.sum(credits, (c) => c.fillRefund), room: u.sum(credits, (c) => c.roomTotal),
      nextEligible: next ? { date: next.d, id: next.p.id, ownerId: next.p.ownerId } : null,
    };
  }

  function events(state, asOf, opts) {
    opts = opts || {};
    const out = []; const y = u.year(asOf);
    const add = (date, title, refId, asset) => { if (u.valid(date) && u.cmp(date, asOf) >= 0) out.push({ date, title, refId, asset }); };
    for (const m of creditPeople(state, null, y)) {
      const c = credit(state, m.id, y, opts);
      if (c.roomTotal > 0) add(`${y}-12-31`, `${nameOf(state, m.id)} 연금계좌 세액공제 납입 마감 — 남은 한도 ${u.wonShort(c.roomTotal)}(최대 ${u.wonShort(c.fillRefund)} 환급)`, c.accounts[0] || '', '연금');
    }
    const owners = new Set();
    for (const p of list(state)) {
      const m = byId(state, p.ownerId); if (!isAlive(m)) continue;
      const nm = nameOf(state, p.ownerId); const label = p.name || KIND[p.kind].label;
      if (KIND[p.kind].account && p.kind !== 'dc') {
        const e = eligibleDate(p, m);
        if (e) add(e, `${nm} ${label} 연금 수령 가능(55세·가입 5년 충족)`, p.id, label);
      }
      if ((p.kind === 'db' || p.kind === 'dc') && p.retire && u.valid(p.retire.date)) add(p.retire.date, `${nm} 퇴직 예정 — 퇴직금은 IRP로 옮겨 연금으로 받으면 퇴직소득세 30% 이상 경감`, p.id, label);
      if (p.kind === 'annuity' && u.valid(p.joinDate)) add(u.addYears(p.joinDate, R().insurance.keepYears), `${nm} ${label} 10년 유지 — 이자 비과세 요건 충족`, p.id, label);
      if (KIND[p.kind].account || p.kind === 'db') owners.add(p.ownerId);
    }
    for (const id of owners) {
      const m = byId(state, id); if (!m || !m.birth) continue;
      const sim = simulate(state, id, asOf, opts); if (!sim) continue;
      for (const b of sim.buckets) {
        if (b.skipped || !b.startYear) continue;
        const start = u.maxDate(u.addYears(m.birth, b.plan.startAge), b.eligible, `${b.startYear}-01-01`);
        if (u.year(start) === b.startYear) add(start, `${nameOf(state, id)} ${b.name} 연금 받기 시작(계획)`, b.id, b.name);
        if (b.kind !== 'annuity' && b.eligible) {
          const k0 = b.base + (b.startYear - u.year(b.eligible));
          const free = b.startYear + (R().limitFreeYear - k0);
          if (k0 < R().limitFreeYear && b.endYear && b.endYear >= free) add(`${free}-01-01`, `${nameOf(state, id)} ${b.name} 연금수령한도 없어짐(11년차)`, b.id, b.name);
        }
      }
      // 이연퇴직소득 실제 수령 11·21년차
      const firstRet = {};
      for (const r of sim.rows) for (const it of r.items) if (it.ret > 0) {
        if (it.actual === 11 && !firstRet[it.id + '11']) { firstRet[it.id + '11'] = 1; add(`${r.year}-01-01`, `${nameOf(state, id)} ${it.name} 퇴직소득 연금 11년차 — 원천징수 70%→60%`, it.id, it.name); }
        if (it.actual === 21 && !firstRet[it.id + '21']) { firstRet[it.id + '21'] = 1; add(`${r.year}-01-01`, `${nameOf(state, id)} ${it.name} 퇴직소득 연금 21년차 — 원천징수 60%→50%`, it.id, it.name); }
      }
      add(u.addYears(m.birth, 70), `${nameOf(state, id)} 70세 — 연금소득세 5.5%→4.4%`, '', '연금');
      add(u.addYears(m.birth, 80), `${nameOf(state, id)} 80세 — 연금소득세 4.4%→3.3%`, '', '연금');
    }
    return out;
  }

  /* 절세 조언 — advice.js와 같은 모양으로 돌려준다 */
  function adviceItems(state, asOf, opts) {
    opts = opts || {};
    const out = []; const y = u.year(asOf); const L = LOCAL(); const P = R();
    const daysLeft = u.diffDays(asOf, `${y}-12-31`);
    // 1) 올해 세액공제 채우기
    for (const m of creditPeople(state, null, y)) {
      const c = credit(state, m.id, y, opts); const nm = nameOf(state, m.id);
      const ref = c.accounts[0] ? [{ type: 'pension', id: c.accounts[0] }] : [{ type: 'pension', id: '' }];
      if (c.roomTotal > 0 && c.fillRefund >= 1e4) {
        const near = daysLeft <= 92;
        out.push({ style: 'defensive', area: '연금', priority: daysLeft <= 45 ? 88 : near ? 70 : 40, risk: 'low', due: `${y}-12-31`, refs: ref,
          title: near ? `${nm}: 12월 31일까지 연금계좌에 ${u.wonShort(c.roomTotal)} 더 내면 ${u.wonShort(c.fillRefund)} 환급` : `${nm}: 올해 연금계좌 세액공제 한도 ${u.wonShort(c.roomTotal)} 남음`,
          body: `올해 연금저축 ${u.won(c.savings)}, 퇴직연금(IRP·DC 추가납입) ${u.won(c.retire)}을 냈습니다. 공제 대상 ${u.won(c.eligible)} → 환급 ${u.won(c.credit)}. 연금저축은 ${u.won(c.roomSavings)}까지, IRP는 ${u.won(c.roomTotal)}까지 더 낼 수 있습니다(공제율 ${u.pct(c.rate * L, 1)}${c.rateKnown ? '' : ', 소득 미입력'}).`,
          saving: c.fillRefund, savingNote: `${c.rateBasis}${c.youth ? ' · 청년 IRP 15%(정부안) 반영' : ''}`,
          officer: '세액공제는 낼 세금(결정세액) 안에서만 쓰입니다. 한도를 넘겨 낸 돈은 다음 해 이후 납입액으로 돌려 공제받을 수 있고(금융회사에 전환 신청), 55세 전에 빼면 공제받은 원금과 수익에 기타소득세 16.5%가 붙습니다. 12월 31일 입금분까지 인정되니 금융회사 마감 시간을 확인하세요.',
          basis: '소득세법 제59조의3, 시행령 제118조의3' });
      }
      if (c.lost > 1e4) out.push({ style: 'defensive', area: '연금', priority: 60, risk: 'mid', refs: ref,
        title: `${nm}: 연금 세액공제 ${u.wonShort(c.lost)}는 낼 세금이 모자라 쓰지 못합니다`,
        body: `연금 공제 전 결정세액 ${u.won(c.taxBefore)}보다 공제액이 큽니다. 남는 만큼은 올해 납입을 줄이고 배우자 등 세금을 더 내는 사람의 계좌로 넣는 편이 낫습니다. 공제받지 않은 납입액은 나중에 세금 없이 먼저 찾을 수 있습니다.`,
        officer: '공제받지 않은 원금(과세제외 금액)은 연금으로 받든 일시에 찾든 세금이 없습니다. 증빙으로 연금납입확인서를 보관하세요.', basis: '소득세법 제59조의3, 제146조' });
      if (c.over > 1e4) out.push({ style: 'defensive', area: '연금', priority: 46, risk: 'low', refs: ref,
        title: `${nm}: 한도를 넘겨 낸 ${u.wonShort(c.over)}는 다음 해 공제로 돌릴 수 있습니다`,
        body: `올해 세액공제 한도(연금저축 600만원, 합계 900만원)를 넘겨 낸 금액은 다음 해 이후 한도가 남는 해에 '납입액 전환'을 신청하면 그 해 납입액으로 보고 공제합니다.`,
        saving: u.trunc(Math.min(c.over, P.credit.totalLimit) * c.rate * L), savingNote: '다음 해 다른 납입 없이 전환한다고 가정',
        officer: '전환은 납입한 금융회사에 신청합니다. 전환하지 않은 초과 납입분은 과세제외 금액으로 남아 나중에 세금 없이 찾을 수 있습니다.', basis: '소득세법 시행령 제118조의3' });
    }
    // 2) ISA 만기 자금 → 연금계좌
    for (const mv of state.movables || []) {
      if (mv.category !== 'isa' || !u.valid(mv.maturity)) continue;
      const d = u.diffDays(asOf, mv.maturity); if (d < -60 || d > 450) continue;
      const m = byId(state, mv.ownerId); if (!isAlive(m)) continue;
      const extra = Math.min(num(mv.value) * P.credit.isaRate, P.credit.isaMax);
      const rt = rateFor(m);
      out.push({ style: 'aggressive', area: '연금', priority: d <= 60 ? 75 : 50, risk: 'low', due: mv.maturity, refs: [{ type: 'movable', id: mv.id }],
        title: `${nameOf(state, mv.ownerId)}: ISA 만기(${u.korDate(mv.maturity)}) 자금을 연금계좌로 옮기면 ${u.wonShort(u.trunc(extra * rt.rate * L))} 추가 환급`,
        body: `ISA가 끝난 뒤 60일 안에 연금저축·IRP로 옮기면 옮긴 금액의 10%(최대 300만원)를 그해 세액공제 한도에 더해 줍니다. ${u.won(num(mv.value))}를 모두 옮기면 한도 ${u.won(extra)} 추가 → 환급 ${u.won(u.trunc(extra * rt.rate * L))}(공제율 ${u.pct(rt.rate * L, 1)}).`,
        saving: u.trunc(extra * rt.rate * L), savingNote: `${rt.rateBasis} · 900만원 기본 한도와 별도`,
        officer: '옮긴 돈은 연금계좌 돈이 되므로 55세 이후 연금으로 받아야 3.3~5.5%로 끝납니다. 중간에 찾으면 16.5%입니다. ISA를 다시 열어 3년을 반복하면 해마다 같은 효과를 노릴 수 있습니다.',
        basis: '소득세법 제59조의3 ③, 조세특례제한법 제91조의18' });
    }
    // 3) 퇴직금: 일시금 대신 IRP 연금 수령
    for (const p of list(state)) {
      const m = byId(state, p.ownerId); if (!isAlive(m) || !m.birth) continue;
      const nm = nameOf(state, p.ownerId); const plan = planOf(p);
      let amount = 0, rt = null, fromYear = y, when = '';
      if ((p.kind === 'db' || p.kind === 'dc') && p.retire && u.valid(p.retire.date) && u.cmp(p.retire.date, asOf) > 0) {
        amount = retireAmount(p, asOf); const svc = serviceYears(p.retire.hire || p.joinDate, p.retire.date) || 1;
        rt = retirementTax(amount, svc); fromYear = Math.max(u.year(p.retire.date), u.year(m.birth) + plan.startAge); when = `${u.korDate(p.retire.date)} 퇴직(근속 ${svc}년)`;
      } else if (num(p.retirement) > 0 && num(p.retirementTax) > 0) {
        amount = num(p.retirement); rt = { tax: num(p.retirementTax), total: u.trunc(num(p.retirementTax) * L) }; fromYear = Math.max(y, u.year(m.birth) + plan.startAge); when = 'IRP에 옮겨 둔 퇴직금';
      } else continue;
      if (!(rt.total > 1e5)) continue;
      const opt = retireOptions(amount, 0, fromYear, { retTax: rt.tax, years: [10, 20, 25] });
      const best = opt.options[opt.options.length - 1];
      // 계획이 일시금이면 가장 긴 연금과, 연금이면 일시금과 비교한다
      const mine = plan.lump ? best.tax : u.trunc(rt.tax * avgRatio(plan.years, fromYear) * L);
      const saving = rt.total - mine;
      if (saving < 3e5) continue;
      const soon = p.retire && u.valid(p.retire.date) && u.diffDays(asOf, p.retire.date) <= 730;
      out.push({ style: 'aggressive', area: '연금', priority: soon ? 72 : 44, risk: 'low', refs: [{ type: 'pension', id: p.id }],
        title: `${nm}: 퇴직금은 일시금 대신 IRP 연금으로 — 퇴직소득세 ${u.wonShort(saving)} 절감`,
        body: `${when}, 예상 퇴직급여 ${u.won(amount)}. 일시금이면 퇴직소득세 ${u.won(rt.total)}${plan.lump ? '' : `, 지금 계획(${plan.years}년 연금)이면 ${u.won(mine)}`}입니다. 연금으로 10년 받으면 ${u.won(opt.options[0].tax)}(30% 경감), 20년 ${u.won(opt.options[1].tax)}, 25년 ${u.won(best.tax)} — 실제 수령 21년차부터는 퇴직소득세의 50%만 냅니다.`,
        saving, savingNote: plan.lump ? '25년 동안 같은 금액씩 받는다고 가정(운용수익 0)' : `계획대로 ${plan.years}년 동안 같은 금액씩 받는다고 가정(운용수익 0)`,
        officer: '퇴직금을 연금으로 나눠 받는 부분은 연 1,500만원 기준에 넣지 않고 건강보험료에도 반영되지 않습니다. 다만 연금수령한도를 넘겨 찾거나 해지하면 그 부분은 경감 없이 과세됩니다. 55세 전 퇴직이면 퇴직금은 IRP로 자동 이전됩니다.',
        basis: '소득세법 제146조 ②, 시행령 제40조의2, 제202조의3(2026.1.1 이후 20년 초과 50%)' });
    }
    // 4) 수령 계획 점검: 1,500만원 초과, 한도 초과
    const owners = new Set(list(state).map((p) => p.ownerId));
    for (const id of owners) {
      const m = byId(state, id); if (!isAlive(m) || !m.birth) continue;
      const sim = simulate(state, id, asOf, opts); if (!sim) continue;
      const nm = nameOf(state, id);
      const sep = sim.warnings.find((w) => w.kind === 'sep');
      const firstAcct = list(state, [id])[0];
      const ref = firstAcct ? [{ type: 'pension', id: firstAcct.id }] : [];
      if (sep && sep.extra > 1e5) out.push({ style: 'defensive', area: '연금', priority: 56, risk: 'mid', refs: ref,
        title: `${nm}: ${sep.years[0]}년부터 사적연금이 연 1,500만원을 넘습니다`,
        body: `지금 계획대로면 ${sep.years.length}개 연도(${sep.years[0]}~${sep.years[sep.years.length - 1]}년 중)에 세액공제 원금·운용수익에서 받는 연금이 연 1,500만원을 넘습니다. 그 해에는 3.3~5.5% 분리과세를 쓸 수 없고 16.5% 분리과세와 종합과세 중에서 골라야 해, 16.5%를 고르면 세금이 최대 ${u.won(sep.extra)} 늘어납니다. 계좌별 수령 기간을 늘리거나 시작 시기를 나누면 1,500만원 안으로 맞출 수 있습니다.`,
        saving: sep.extra, savingNote: '16.5% 분리과세 기준 최대치 · 다른 소득이 적으면 종합과세가 더 쌀 수 있음',
        officer: '1,500만원은 퇴직금을 옮긴 부분(이연퇴직소득)과 공제받지 않은 원금, 의료비 등 부득이한 인출은 빼고 셉니다. 넘는 해에는 다음 해 5월 종합소득세 신고 때 종합과세와 16.5% 분리과세 중 유리한 쪽을 고릅니다. 국민연금 등 다른 소득이 많을수록 16.5%가 유리합니다.',
        basis: '소득세법 제14조 ③ 9호, 제64조의4' });
      const lim = sim.warnings.find((w) => w.kind === 'limit');
      if (lim && lim.amount > 1e5) out.push({ style: 'defensive', area: '연금', priority: 62, risk: 'mid', refs: ref,
        title: `${nm}: 연금수령한도를 넘는 인출 ${u.wonShort(lim.amount)} — 경감 없이 과세`,
        body: `${lim.years.join('·')}년 인출액 일부가 연금수령한도(평가액 ÷ (11 − 연차) × 120%)를 넘습니다. 넘는 부분은 연금외수령이 되어 퇴직소득세 100%, 그 밖의 소득은 16.5%를 냅니다. 수령 기간을 늘리면 한도 안으로 들어옵니다.`,
        officer: '연금수령 11년차부터는 한도가 없습니다. 2013.3.1 전에 가입한 계좌는 6년차부터 셉니다.', basis: '소득세법 시행령 제40조의2 ③' });
      // 5) 연금저축보험 종신형
      for (const p of list(state, [id])) {
        if (p.kind !== 'savings' || p.subtype !== 'insurance' || planOf(p).lifetime) continue;
        const a = ageIn(m, y); if (a !== null && a >= 70) continue;
        const alt = simulate(state, id, asOf, Object.assign({}, opts, { over: { [p.id]: { lifetime: true } } }));
        const cur = sim.rows.reduce((s, r) => s + u.sum(r.items.filter((it) => it.id === p.id), (it) => (it.penIn || 0) * it.rate), 0) * L;
        const nxt = alt.rows.reduce((s, r) => s + u.sum(r.items.filter((it) => it.id === p.id), (it) => (it.penIn || 0) * it.rate), 0) * L;
        if (cur - nxt > 3e5) out.push({ style: 'aggressive', area: '연금', priority: 34, risk: 'mid', refs: [{ type: 'pension', id: p.id }],
          title: `${p.name || '연금저축보험'}: 종신형으로 받으면 연금소득세 3.3%`,
          body: `생명보험사 연금저축은 종신형으로 받으면 나이와 관계없이 3.3%(2026년부터 4%→3%)입니다. 지금 계획(${planOf(p).years}년 확정)보다 세금이 약 ${u.won(u.trunc(cur - nxt))} 줄어듭니다(기대수명 ${P.lifeExpectancy}세 가정).`,
          saving: u.trunc(cur - nxt), savingNote: `${P.lifeExpectancy}세까지 산다고 가정`,
          officer: '종신형은 중도 해지가 안 되고 일찍 사망하면 받는 총액이 줄어듭니다. 건강과 다른 노후자금을 함께 따지세요.', basis: '소득세법 제129조 ① 5호의2(2026.1.1 이후 3%)' });
      }
    }
    // 6) 연금보험 비과세 요건
    for (const p of list(state)) {
      if (p.kind !== 'annuity') continue;
      const m = byId(state, p.ownerId); if (!isAlive(m)) continue;
      const chk = insuranceCheck(p, m, asOf); const nm = nameOf(state, p.ownerId);
      const gain = Math.max(0, num(p.value) - num((p.ins || {}).paid));
      if (chk.status === 'wait' && chk.keepDate) out.push({ style: 'defensive', area: '연금', priority: u.diffDays(asOf, chk.keepDate) <= 365 ? 50 : 32, risk: 'low', due: chk.keepDate, refs: [{ type: 'pension', id: p.id }],
        title: `${nm} ${p.name || '연금보험'}: ${u.korDate(chk.keepDate)}까지 유지해야 이자 비과세`,
        body: `가입 10년이 되기 전에 해지하면 보험차익(지금 약 ${u.won(gain)})에 이자소득세 15.4%가 붙습니다. 급하면 해지 대신 약관대출을 검토하세요.`,
        saving: num((p.ins || {}).paid) > 0 ? u.trunc(gain * P.insurance.interestRate) : null, savingNote: '지금 해지할 때 낼 이자소득세',
        officer: '월납은 5년 이상 납입·월 150만원 이하, 일시납은 1인 합계 1억원 이하여야 합니다(2017.4.1 이후 계약). 중간에 계약자를 바꾸면 요건을 다시 따집니다.', basis: '소득세법 시행령 제25조' });
      if (chk.status === 'fail') out.push({ style: 'defensive', area: '연금', priority: 48, risk: 'mid', refs: [{ type: 'pension', id: p.id }],
        title: `${nm} ${p.name || '연금보험'}: 비과세 요건을 채우지 못함`,
        body: `${chk.items.filter((x) => x.ok === false).map((x) => x.text).join(', ')} — 보험차익에 이자소득세 15.4%가 붙고 금융소득이 연 2,000만원을 넘으면 종합과세됩니다.`,
        officer: '보험료를 줄이거나 납입기간을 바꾸는 변경은 요건 판단에 영향을 줄 수 있으니 보험사에 확인하세요.', basis: '소득세법 시행령 제25조' });
    }
    // 7) 상속: 연금계좌 배우자 승계
    for (const sc of state.scenarios || []) {
      const dec = byId(state, sc.decedentId); if (!dec) continue;
      const accts = list(state, [dec.id]).filter((p) => KIND[p.kind].account);
      const total = u.sum(accts, (p) => num(p.value)); if (total < 1e6) continue;
      const sp = (state.members || []).find((x) => F.areSpouses(dec, x, state.members) && isAlive(x));
      out.push({ style: 'defensive', area: '연금', priority: 30, risk: 'low', refs: [{ type: 'scenario', id: sc.id }],
        title: `${nameOf(state, dec.id)} 연금계좌 ${u.wonShort(total)}: 상속재산에 들어가고${sp ? ', 배우자는 승계 가능' : ''}`,
        body: `연금계좌 평가액과 받지 않은 퇴직급여는 상속재산에 합산됩니다(금융재산 상속공제 대상).${sp ? ' 배우자가 상속받으면 계좌를 해지하지 않고 승계해 연금으로 이어 받을 수 있습니다.' : ''} 다른 상속인이 받으면 해지되며 사망은 부득이한 사유라 3.3~5.5%(퇴직금 부분은 퇴직소득세 70%)로 과세됩니다.`,
        officer: '승계는 사망일이 속한 달의 말일부터 6개월 안에 금융회사에 신청합니다. 상속세 신고 때 연금계좌 잔액증명서를 함께 냅니다.', basis: '소득세법 시행령 제40조의4, 상증법 제10조' });
    }
    return out;
  }

  AM.pension = {
    KIND, SUBTYPE, PAY, list, adopt, rateFor, credit, creditPeople, serviceYears, serviceDeduction, convertedDeduction, retirementTax,
    retireRatio, avgRatio, retireOptions, eligibleDate, limitFor, pensionRate, retireAmount, planOf, simulate, lumpSum, insuranceCheck,
    summary, events, adviceItems, oldAccount,
  };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
