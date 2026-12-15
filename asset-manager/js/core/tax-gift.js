/* 증여세 계산 (상증법 제47조 합산, 제53조 증여재산공제, 제53조의2 혼인·출산공제, 제57조 세대생략 할증,
 * 제58조 납부세액공제, 제69조 신고세액공제) + 공제 회복일·다음 증여 가능 시점 추정. */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family;

  function R() { return AM.rules.gift; }
  function net(g) { return Math.max(0, (+g.value || 0) - (+g.debt || 0)); }
  // 증여일 기준 10년 합산 창에서 빠지는 날(당일 포함 보수적 처리)
  function dropOut(date) { return u.addDays(u.addYears(date, R().aggregateYears), 1); }
  function inWindow(h, date) { return u.cmp(h.date, date) <= 0 && u.cmp(dropOut(h.date), date) > 0; }

  function limitFor(cat, recipient, date) {
    const d = R().deduction;
    if (cat === 'ascendant') return F.isMinor(recipient, date) ? d.ascendantMinor : d.ascendant;
    return d[cat] || 0;
  }

  function taxOn(base, genSkip, surchargeRate) {
    if (base < R().minTaxBase) return { calc: 0, base: Math.max(0, base), rate: 0, surcharge: 0 };
    const p = u.progressive(base, AM.rules.brackets.giftInherit);
    const sc = genSkip ? p.tax * surchargeRate : 0;
    return { calc: u.trunc(p.tax + sc), base, rate: p.rate, surcharge: u.trunc(sc) };
  }

  /* 모든 증여를 시간순으로 계산. state = {members, gifts}
   * 반환: { byGift: {id: result}, order: [ids] } */
  function computeAll(state) {
    const members = state.members || [];
    const gifts = (state.gifts || []).filter((g) => u.valid(g.date) && g.recipientId)
      .slice().sort((a, b) => u.cmp(a.date, b.date) || ((a.createdAt || 0) - (b.createdAt || 0)));
    const byGift = {}; const done = [];
    for (const g of gifts) {
      const rec = F.byId(members, g.recipientId);
      const rel = F.giftRelation(g, members);
      const group = F.donorGroupKey(g, members);
      const prior = done.filter((h) => h.recipientId === g.recipientId && inWindow(h, g.date));
      const sameGroup = prior.filter((h) => byGift[h.id].group === group);
      const priorNet = u.sum(sameGroup, net);
      const totalNet = net(g) + priorNet;
      const aggregate = sameGroup.length > 0 && totalNet >= R().aggregateMin;
      const aggSet = aggregate ? sameGroup : [];
      const taxable = aggregate ? totalNet : net(g);

      // 공제(수증자·구분별 10년 한도)
      const limit = limitFor(rel.cat, rec, g.date);
      const usedInWindow = u.sum(prior.filter((h) => byGift[h.id].cat === rel.cat), (h) => byGift[h.id].deductionNew);
      const usedSame = u.sum(aggSet, (h) => byGift[h.id].deductionNew);
      const available = Math.max(0, limit - usedInWindow);
      const dedTotal = Math.min(usedSame + available, taxable);
      const deductionNew = Math.max(0, dedTotal - usedSame);

      // 혼인·출산 공제(직계존속 증여, 평생 1억)
      let mbNew = 0; const mbSame = u.sum(aggSet, (h) => byGift[h.id].mbNew);
      if (rel.cat === 'ascendant' && +g.marriageBirth > 0 && u.onOrAfter(g.date, R().marriageBirth.from)) {
        const mbUsedLife = u.sum(done.filter((h) => h.recipientId === g.recipientId), (h) => byGift[h.id].mbNew);
        mbNew = Math.max(0, Math.min(+g.marriageBirth, R().marriageBirth.amount - mbUsedLife, taxable - dedTotal - mbSame));
      }
      const fee = Math.min(+g.appraisalFee || 0, 5e6);
      const base = Math.max(0, taxable - dedTotal - mbSame - mbNew - fee);
      const minorLarge = F.isMinor(rec, g.date) && net(g) > R().genSkip.minorLargeThreshold;
      const scRate = minorLarge ? R().genSkip.minorLarge : R().genSkip.rate;
      const cur = taxOn(base, rel.genSkip, scRate);

      // 기납부세액: 합산되는 종전 증여분만으로 다시 계산한 산출세액
      let priorCredit = 0;
      if (aggSet.length) {
        const pBase = Math.max(0, priorNet - usedSame - mbSame - u.sum(aggSet, (h) => Math.min(+h.appraisalFee || 0, 5e6)));
        priorCredit = Math.min(taxOn(pBase, rel.genSkip, scRate).calc, cur.calc);
        if (cur.base > 0) priorCredit = Math.min(priorCredit, cur.calc * Math.min(1, pBase / cur.base));
        priorCredit = u.trunc(priorCredit);
      }
      const afterCredit = Math.max(0, cur.calc - priorCredit);
      const reportCredit = g.reported === false ? 0 : u.trunc(afterCredit * R().reportCredit);
      const payable = Math.max(0, afterCredit - reportCredit);
      byGift[g.id] = {
        id: g.id, date: g.date, cat: rel.cat, genSkip: rel.genSkip, group, limit,
        aggregated: aggSet.map((h) => h.id), taxable, deduction: dedTotal, deductionNew,
        mbNew, mbTotal: mbSame + mbNew, fee, base: cur.base, rate: cur.rate, surcharge: cur.surcharge,
        calcTax: cur.calc, priorCredit, reportCredit, payable,
        dueDate: u.deadlineMonths(g.date, R().filingMonths),
        dropOut: dropOut(g.date), minor: F.isMinor(rec, g.date),
      };
      done.push(g);
    }
    return { byGift, order: gifts.map((g) => g.id) };
  }

  /* 수증자별 공제 사용 현황(기준일 asOf) + 회복 일정 + 동일인 그룹별 합산 리셋일 */
  function status(state, asOf) {
    const members = state.members || [];
    const calc = computeAll(state);
    const out = {};
    for (const id of calc.order) {
      const r = calc.byGift[id]; const g = state.gifts.find((x) => x.id === id);
      const rec = F.byId(members, g.recipientId); if (!rec) continue;
      const o = out[rec.id] || (out[rec.id] = { recipientId: rec.id, cats: {}, groups: {}, mbUsed: 0, gifts: [] });
      o.gifts.push(id);
      o.mbUsed += r.mbNew;
      if (u.cmp(g.date, asOf) > 0) continue; // 미래 증여(계획)는 현황에서 제외
      const c = o.cats[r.cat] || (o.cats[r.cat] = { cat: r.cat, used: 0, recoveries: [], lastDropOut: null });
      if (inWindow(g, asOf)) {
        c.used += r.deductionNew;
        if (r.deductionNew > 0) { c.recoveries.push({ date: r.dropOut, amount: r.deductionNew, giftId: id }); c.lastDropOut = u.maxDate(c.lastDropOut, r.dropOut); }
        const gr = o.groups[r.group] || (o.groups[r.group] = { key: r.group, donorId: g.donorId, total: 0, resetDate: null, gifts: [] });
        gr.total += net(g); gr.resetDate = u.maxDate(gr.resetDate, r.dropOut); gr.gifts.push(id);
      }
    }
    for (const rid of Object.keys(out)) {
      const rec = F.byId(members, rid);
      for (const c of Object.values(out[rid].cats)) {
        c.limit = limitFor(c.cat, rec, asOf);
        c.remaining = Math.max(0, c.limit - c.used);
        c.recoveries.sort((a, b) => u.cmp(a.date, b.date));
        c.fullRecovery = c.used > 0 ? c.lastDropOut : null;
      }
      // 미성년 → 성년 전환 시 직계존속 공제 한도 2천만 → 5천만
      if (rec && rec.birth && F.isMinor(rec, asOf)) out[rid].adultDate = u.addYears(rec.birth, 19);
    }
    return { calc, byRecipient: out };
  }

  // 특정 수증자가 특정 구분에서 지금 세금 없이 받을 수 있는 금액
  function taxFreeRoom(state, recipientId, cat, asOf) {
    const st = status(state, asOf);
    const rec = F.byId(state.members, recipientId);
    const c = st.byRecipient[recipientId] && st.byRecipient[recipientId].cats[cat];
    const limit = limitFor(cat, rec, asOf);
    return { limit, used: c ? c.used : 0, remaining: c ? c.remaining : limit, nextRecovery: c && c.recoveries[0] ? c.recoveries[0].date : null, fullRecovery: c ? c.fullRecovery : null };
  }

  // 가상 증여 시뮬레이션: 기존 기록 + 이 증여를 넣고 계산
  function simulate(state, gift) {
    const g = Object.assign({ id: '__sim__', createdAt: Number.MAX_SAFE_INTEGER, reported: true }, gift);
    const s2 = Object.assign({}, state, { gifts: (state.gifts || []).concat([g]) });
    const r = computeAll(s2).byGift['__sim__'];
    return r;
  }

  // 공제 한도만큼 증여할 때 세금이 0이 되는 최대 금액(합산·누적 고려) — 이분 탐색
  function maxTaxFree(state, gift) {
    let lo = 0, hi = 3e9;
    for (let i = 0; i < 40; i++) {
      const mid = Math.floor((lo + hi) / 2);
      const r = simulate(state, Object.assign({}, gift, { value: mid, debt: 0 }));
      if (r && r.payable === 0) lo = mid; else hi = mid;
    }
    return Math.floor(lo / 1e4) * 1e4;
  }

  AM.gift = { computeAll, status, taxFreeRoom, simulate, maxTaxFree, limitFor, dropOut, net };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
