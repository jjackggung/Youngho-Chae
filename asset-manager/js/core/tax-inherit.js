/* 상속세 계산 (상증법 제13조 사전증여 합산, 제14조 채무·장례비, 제18~24조 상속공제와 종합한도,
 * 제28조 증여세액공제, 제69조 신고세액공제) + 상속개시일 가정·자산 증가율·배우자 상속비율(1차+2차) 비교. */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family;
  const R = () => AM.rules.inherit;

  const FINANCIAL = ['deposit', 'stock_kr', 'stock_us', 'fund', 'bond', 'pension', 'isa', 'insurance', 'cash_fin'];

  function grow(value, rate, years) { return years > 0 && rate ? value * Math.pow(1 + rate, years) : value; }

  // 피상속인 명의 자산·부채 모으기
  function collectEstate(state, sc, asOf) {
    const id = sc.decedentId; const years = Math.max(0, u.diffDays(asOf, sc.date) / 365.25);
    const g = sc.growth || {}; const items = []; const debts = [];
    for (const re of state.realEstates || []) {
      const own = (re.owners || []).find((o) => o.memberId === id); if (!own) continue;
      if (re.soldDate && u.cmp(re.soldDate, sc.date) <= 0) continue;
      const share = (+own.share || 0) / 100;
      const base = sc.valuation === 'official' && +re.officialPrice > 0 ? +re.officialPrice : (+re.marketPrice || +re.officialPrice || 0);
      const value = grow(base * share, g.realEstate, years);
      items.push({ kind: 'realEstate', refId: re.id, name: re.name, value, share, house: isHouse(re), financial: false });
      const dep = (+((re.rental || {}).deposit) || 0) * share;
      if (dep > 0 && (re.rental || {}).isRented) debts.push({ name: re.name + ' 임대보증금', value: dep, financial: false, refId: re.id });
    }
    for (const m of state.movables || []) {
      if (m.ownerId !== id) continue;
      const fin = FINANCIAL.includes(m.category);
      items.push({ kind: 'movable', refId: m.id, name: m.name, value: grow(+m.value || 0, g.financial, years), financial: fin, category: m.category });
    }
    // 연금계좌 평가액·받지 않은 퇴직급여(간주상속재산)·연금보험(보험금). DB형 퇴직금은 회사에 대한 채권이라 금융재산공제에서 뺀다.
    for (const p of state.pensions || []) {
      if (p.ownerId !== id) continue;
      items.push({ kind: 'pension', refId: p.id, name: p.name || '연금', value: grow(+p.value || 0, g.financial, years), financial: p.kind !== 'db', category: p.kind });
    }
    for (const l of state.liabilities || []) {
      if (l.ownerId !== id) continue;
      debts.push({ name: l.name, value: +l.balance || 0, financial: ['mortgage', 'credit'].includes(l.type), refId: l.id });
    }
    for (const x of sc.extraAssets || []) items.push({ kind: 'extra', name: x.name, value: +x.value || 0, financial: !!x.financial });
    for (const x of sc.extraDebts || []) debts.push({ name: x.name, value: +x.value || 0, financial: !!x.financial });
    return { items, debts, years };
  }
  function isHouse(re) { return ['apt', 'villa', 'house', 'multi', 'officetelHome'].includes(re.type); }

  function financialDeduction(netFin) {
    const f = R().financial; if (netFin <= 0) return 0;
    if (netFin <= f.full) return netFin;
    if (netFin <= f.flatUntil) return f.full;
    return Math.min(netFin * f.rate, f.max);
  }

  /* 상속세 계산. sc: 시나리오, asOf: 기준일 */
  function compute(state, sc, asOf) {
    const members = state.members || [];
    const dec = F.byId(members, sc.decedentId);
    if (!dec || !u.valid(sc.date)) return null;
    const date = sc.date;
    const heirIds = sc.heirIds && sc.heirIds.length ? sc.heirIds : F.heirsOf(dec, members).map((m) => m.id);
    const heirs = heirIds.map((id) => F.byId(members, id)).filter(Boolean);
    const spouse = heirs.find((m) => F.areSpouses(dec, m, members)) || null;
    const children = members.filter((m) => { const k = F.kinship(dec, m, members); return k.cat === 'ascendant' && k.genGap === 1; });
    const descHeirs = heirs.filter((m) => { const k = F.kinship(dec, m, members); return k.cat === 'ascendant'; });
    const ascHeirs = heirs.filter((m) => F.kinship(dec, m, members).cat === 'descendant');

    const est = collectEstate(state, sc, asOf);
    const gross = u.sum(est.items, (x) => x.value);
    const debtTotal = u.sum(est.debts, (x) => x.value);
    const funeral = u.clamp(+sc.funeral || R().funeral.min, R().funeral.min, R().funeral.max) + Math.min(+sc.charnel || 0, R().funeral.charnel);

    // 사전증여재산(상속인 10년, 비상속인 5년)
    const gcalc = AM.gift.computeAll(state);
    const prior = [];
    for (const g of state.gifts || []) {
      if (g.donorId !== dec.id || !u.valid(g.date) || u.cmp(g.date, date) > 0) continue;
      const isHeir = heirIds.includes(g.recipientId);
      const yrs = isHeir ? R().priorGiftYears.heir : R().priorGiftYears.nonHeir;
      const from = u.addYears(date, -yrs);
      const r = gcalc.byGift[g.id]; if (!r) continue;
      const included = u.onOrAfter(g.date, from);
      prior.push({ id: g.id, date: g.date, recipientId: g.recipientId, isHeir, included, value: AM.gift.net(g),
        base: Math.max(0, AM.gift.net(g) - r.deductionNew - r.mbNew), taxCredit: Math.max(0, r.calcTax - r.priorCredit),
        exitDate: u.addDays(u.addYears(g.date, yrs), 1) });
    }
    const inc = prior.filter((p) => p.included);
    const priorValue = u.sum(inc, (p) => p.value);
    const priorBase = u.sum(inc, (p) => p.base);

    const taxable = Math.max(0, gross - debtTotal - funeral + priorValue);

    // ---- 상속공제 ----
    const at = (m) => (m.birth ? u.age(m.birth, date) : 40);
    const childDed = children.length * R().child;
    const others = heirs.filter((m) => !spouse || m.id !== spouse.id);
    let minorDed = 0, elderDed = 0, disabledDed = 0;
    for (const m of others) {
      const a = at(m);
      if (a < R().minorAge) minorDed += (R().minorAge - a) * R().minorPerYear;
      if (a >= R().elderAge) elderDed += R().elder;
    }
    for (const m of heirs) if (m.disabled) disabledDed += (+m.lifeExpectancy || +((sc.disabledLife || {})[m.id]) || 30) * R().disabledPerYear;
    const basicPersonal = R().basic + childDed + minorDed + elderDed + disabledDed;
    const spouseSole = !!spouse && heirs.length === 1;
    const lump = spouseSole ? 0 : R().lumpSum;
    const dedA = Math.max(basicPersonal, lump);
    const dedAType = dedA === lump && lump > basicPersonal ? '일괄공제' : '기초공제+인적공제';

    // 배우자공제
    let spouseDed = 0, legalShare = 0, spouseActual = 0, spouseLimit = 0;
    const netEstate = Math.max(0, gross - debtTotal);
    if (spouse) {
      const n = descHeirs.length || ascHeirs.length;
      legalShare = n ? 1.5 / (1.5 + n) : 1;
      const share = (sc.spouseShare === null || sc.spouseShare === undefined || sc.spouseShare === '') ? legalShare : Math.min(+sc.spouseShare, 1);
      spouseActual = netEstate * share;
      const heirPrior = u.sum(inc.filter((p) => p.isHeir), (p) => p.value);
      const spousePriorBase = u.sum(inc.filter((p) => p.recipientId === spouse.id), (p) => p.base);
      spouseLimit = Math.max(0, (netEstate + heirPrior) * legalShare - spousePriorBase);
      spouseDed = Math.max(R().spouseMin, Math.min(spouseActual, spouseLimit, R().spouseMax));
    }
    const finAssets = u.sum(est.items.filter((x) => x.financial), (x) => x.value);
    const finDebts = u.sum(est.debts.filter((x) => x.financial), (x) => x.value);
    const finDed = financialDeduction(finAssets - finDebts);
    let cohabitDed = 0;
    if (sc.cohabit && sc.cohabit.eligible) {
      const house = est.items.find((x) => x.refId === sc.cohabit.houseId) || est.items.find((x) => x.house);
      const hd = house ? u.sum(est.debts.filter((d) => d.refId === house.refId), (d) => d.value) : 0;
      cohabitDed = house ? Math.min(Math.max(0, house.value - hd), R().cohabitMax) : 0;
    }
    const otherDed = +sc.otherDeduction || 0; // 가업·영농 등 직접 입력
    const dedSum = dedA + spouseDed + finDed + cohabitDed + otherDed;
    const dedLimit = Math.max(0, taxable - (taxable > 5e8 ? priorBase : 0));
    const deduction = Math.min(dedSum, dedLimit);
    const fee = Math.min(+sc.appraisalFee || 0, R().appraisalFeeMax);

    const base = Math.max(0, taxable - deduction - fee);
    const p = base < R().minTaxBase ? { tax: 0, rate: 0 } : u.progressive(base, AM.rules.brackets.giftInherit);
    const calcTax = u.trunc(p.tax);
    let giftCredit = u.sum(inc, (x) => x.taxCredit);
    if (base > 0) giftCredit = Math.min(giftCredit, calcTax * Math.min(1, priorBase / base)); else giftCredit = 0;
    giftCredit = u.trunc(giftCredit);
    const reportCredit = u.trunc(Math.max(0, calcTax - giftCredit) * R().reportCredit);
    const payable = Math.max(0, calcTax - giftCredit - reportCredit);

    // 법정상속분(참고)
    const shares = [];
    if (heirs.length) {
      const w = heirs.map((m) => (spouse && m.id === spouse.id ? 1.5 : 1));
      const tw = u.sum(w);
      heirs.forEach((m, i) => shares.push({ memberId: m.id, legal: w[i] / tw }));
    }
    return {
      date, decedentId: dec.id, heirs: heirs.map((m) => m.id), spouseId: spouse ? spouse.id : null,
      items: est.items, debts: est.debts, years: est.years,
      gross, debtTotal, funeral, prior, priorValue, priorBase, taxable,
      ded: { basicPersonal, lump, dedA, dedAType, childDed, minorDed, elderDed, disabledDed, spouseDed, legalShare, spouseActual, spouseLimit, finDed, finAssets, cohabitDed, otherDed, sum: dedSum, limit: dedLimit, applied: deduction, limited: dedSum > dedLimit },
      fee, base, rate: p.rate, calcTax, giftCredit, reportCredit, payable,
      effective: gross > 0 ? payable / gross : 0,
      dueDate: u.deadlineMonths(date, R().filingMonths),
      installment: payable > R().installmentMin, shares,
    };
  }

  // 같은 시나리오를 여러 날짜로 비교(예: 지금, +3, +5, +10년)
  function compareDates(state, sc, asOf, offsets) {
    return (offsets || [0, 3, 5, 10]).map((y) => {
      const d = y === 0 ? (u.cmp(sc.date, asOf) > 0 ? asOf : sc.date) : u.addYears(asOf, y);
      const r = compute(state, Object.assign({}, sc, { date: d }), asOf);
      return { years: y, date: d, result: r };
    });
  }

  /* 배우자 상속비율에 따른 1차+2차 상속세 합계 비교.
   * 2차 상속은 배우자가 secondAfterYears 뒤 사망, 자녀들이 상속(일괄공제 5억)한다고 가정. */
  function spouseSplit(state, sc, asOf, opts) {
    opts = opts || {};
    const first = compute(state, sc, asOf); if (!first || !first.spouseId) return null;
    const spouse = F.byId(state.members, first.spouseId);
    const own = collectEstate(state, { decedentId: spouse.id, date: sc.date, growth: sc.growth }, asOf);
    const ownNet = Math.max(0, u.sum(own.items, (x) => x.value) - u.sum(own.debts, (x) => x.value));
    const ownFin = u.sum(own.items.filter((x) => x.financial), (x) => x.value);
    const netEstate = Math.max(0, first.gross - first.debtTotal);
    const steps = [];
    const maxShare = first.ded.legalShare;
    const candidates = new Set([0, maxShare]);
    for (let s = 0.1; s < maxShare; s += 0.1) candidates.add(Math.round(s * 100) / 100);
    if (netEstate > 0) candidates.add(Math.min(maxShare, AM.rules.inherit.spouseMin / netEstate));
    for (const s of Array.from(candidates).sort((a, b) => a - b)) {
      const r1 = compute(state, Object.assign({}, sc, { spouseShare: s }), asOf);
      const spouseBurden = r1.payable * s; // 상속세는 받은 비율대로 부담
      const inherited = Math.max(0, netEstate * s - spouseBurden);
      const estate2 = ownNet + inherited;
      const fin2 = ownFin + inherited * (first.ded.finAssets / Math.max(1, first.gross));
      const ded2 = Math.max(AM.rules.inherit.lumpSum, 0) + financialDeduction(fin2);
      const base2 = Math.max(0, estate2 - 5e6 - Math.min(ded2, estate2));
      const t2 = base2 < 5e5 ? 0 : u.trunc(u.progressive(base2, AM.rules.brackets.giftInherit).tax * (1 - AM.rules.inherit.reportCredit));
      steps.push({ share: s, first: r1.payable, second: t2, total: r1.payable + t2, spouseDed: r1.ded.spouseDed });
    }
    const best = steps.reduce((a, b) => (b.total < a.total ? b : a), steps[0]);
    return { steps, best, legalShare: maxShare, ownNet };
  }

  AM.inherit = { compute, compareDates, spouseSplit, collectEstate, financialDeduction, FINANCIAL, isHouse };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
