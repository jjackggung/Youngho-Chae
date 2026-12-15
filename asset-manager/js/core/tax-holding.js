/* 보유세(재산세·종합부동산세) 개략 추정과 취득세 계산.
 * 과세기준일은 매년 6월 1일. 세부담상한·합산배제·감면은 반영하지 않으므로 '추정'으로 표시한다. */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family, P = AM.property;
  const H = () => AM.rules.holding;

  function marginal(base, table) { // table: [[상한, 세율], ...]
    let tax = 0, prev = 0;
    for (const [lim, rate] of table) {
      if (base <= prev) break;
      tax += (Math.min(base, lim) - prev) * rate; prev = lim;
    }
    return tax;
  }

  function isResident(re, date) {
    if (re.residentException) return true;
    return (re.residence || []).some((p) => u.valid(p.from) && u.cmp(p.from, date) <= 0 && (!u.valid(p.to) || u.cmp(p.to, date) >= 0));
  }

  /* 재산세(주택 1채 전체 기준) */
  function propertyTax(official, oneHouse) {
    const r = H().property; if (!(official > 0)) return { base: 0, tax: 0, city: 0, edu: 0, total: 0 };
    let fmr = r.fmr;
    if (oneHouse) for (const [lim, v] of r.fmrOneHouse) if (official <= lim) { fmr = v; break; }
    const base = official * fmr;
    const special = oneHouse && official <= r.oneHouseSpecialMax;
    const tax = u.progressive(base, special ? r.bracketsOneHouse : r.brackets).tax;
    const city = base * r.cityRate; const edu = tax * r.eduRate;
    return { base, fmr, special, tax: u.trunc(tax, 10), city: u.trunc(city, 10), edu: u.trunc(edu, 10), total: u.trunc(tax + city + edu, 10) };
  }

  function credits(member, re, date) {
    let elder = 0, hold = 0;
    if (member && member.birth) { const a = u.age(member.birth, date); for (const [age, v] of H().elderCredit) if (a >= age) { elder = v; break; } }
    const hy = u.fullYears(re.acqDate, date);
    for (const [y, v] of H().longHoldCredit) if (hy >= y) { hold = v; break; }
    return { elder, hold, total: Math.min(H().creditMax, elder + hold) };
  }

  function compRule(year) { return u.pick(H().comp, `${year}-06-01`); }

  function compCalc(official, deduction, rule, rates, propTaxBase) {
    const base = Math.max(0, (official - deduction) * rule.fmr);
    if (!(base > 0)) return { base: 0, gross: 0, ptCredit: 0, tax: 0 };
    const gross = marginal(base, rates);
    const ptCredit = Math.min(propTaxBase || Infinity, base * H().property.fmr * 0.004);
    return { base, gross, ptCredit, tax: Math.max(0, gross - ptCredit) };
  }

  /* 연도별 가구 보유세 추정 */
  function annual(state, year) {
    const date = `${year}-06-01`;
    const rule = compRule(year);
    const members = state.members || [];
    const hh = P.householdIds(state, date);
    const houses = (state.realEstates || []).filter((re) => P.ownedAt(re, date) && P.isHouse(re));
    const hhHouses = houses.filter((re) => P.householdShare(re, hh) > 0);
    const oneHouseHH = hhHouses.length === 1;
    // 재산세
    const prop = houses.map((re) => {
      const one = oneHouseHH && hhHouses[0].id === re.id;
      const t = propertyTax(+re.officialPrice || 0, one);
      return { id: re.id, name: re.name, one, t, byOwner: (re.owners || []).map((o) => ({ memberId: o.memberId, amount: t.total * (+o.share || 0) / 100 })) };
    });
    // 종부세(인별)
    const persons = [];
    const ownerIds = Array.from(new Set(houses.flatMap((re) => (re.owners || []).map((o) => o.memberId))));
    for (const mid of ownerIds) {
      const m = F.byId(members, mid);
      const mine = houses.filter((re) => (re.owners || []).some((o) => o.memberId === mid && +o.share > 0));
      const official = u.sum(mine, (re) => (+re.officialPrice || 0) * (+(re.owners.find((o) => o.memberId === mid) || {}).share || 0) / 100);
      const myProp = u.sum(prop.filter((p) => mine.some((re) => re.id === p.id)), (p) => (p.byOwner.find((b) => b.memberId === mid) || {}).amount || 0);
      const rates = mine.length >= 3 ? rule.rates3 : rule.rates2;
      const inHH = hh.includes(mid);
      let res;
      if (inHH && oneHouseHH && mine.length === 1) {
        const re = mine[0]; const own = re.owners.find((o) => o.memberId === mid);
        const resident = isResident(re, date);
        const sole = (+own.share || 0) >= 100;
        if (sole) {
          const full = +re.officialPrice || 0;
          if (rule.cutoffNonResident && !resident && full <= rule.cutoffNonResident) res = { mode: '비거주 1주택(14억 이하 비과세)', tax: 0, base: 0 };
          else {
            const ded = resident ? rule.oneHouseResident : rule.oneHouse;
            const c = compCalc(full, ded, rule, rule.rates2, myProp);
            const cr = credits(m, re, date);
            const tax = c.tax * (1 - cr.total);
            res = { mode: `1세대1주택 단독(${resident ? '실거주' : '비거주'}, 공제 ${u.wonShort(ded)})`, base: c.base, gross: c.gross, credit: cr, tax };
          }
        } else {
          // 공동명의: 인별 공제 vs (2026) 1주택 특례 중 유리한 쪽은 가구 합계에서 비교
          const resident2 = resident;
          let ded;
          if (rule.jointNonResidentTotal && !resident2) ded = rule.jointNonResidentTotal * (+own.share || 0) / 100;
          else ded = rule.jointResidentPerPerson;
          if (rule.cutoffNonResident && !resident2 && (+re.officialPrice || 0) <= rule.cutoffNonResident) res = { mode: '공동명의 비거주 1주택(14억 이하 비과세)', tax: 0, base: 0 };
          else {
            const c = compCalc(official, ded, rule, rule.rates2, myProp);
            res = { mode: `공동명의 1주택(인별 공제 ${u.wonShort(ded)})`, base: c.base, gross: c.gross, tax: c.tax, joint: true };
          }
        }
      } else {
        const c = compCalc(official, rule.deduct, rule, rates, myProp);
        res = { mode: `일반(${mine.length}주택, 공제 ${u.wonShort(rule.deduct)})`, base: c.base, gross: c.gross, tax: c.tax };
      }
      res.tax = u.trunc(res.tax || 0, 10);
      res.rural = u.trunc(res.tax * H().ruralRate, 10);
      res.total = res.tax + res.rural;
      persons.push(Object.assign({ memberId: mid, official, houses: mine.map((x) => x.id), propTax: myProp, inHH }, res));
    }
    // 2026년 공동명의 1주택: 1주택 특례(12억+세액공제) 신청 시와 비교
    let jointAlt = null;
    if (oneHouseHH) {
      const re = hhHouses[0];
      const owners = (re.owners || []).filter((o) => +o.share > 0);
      if (owners.length > 1) {
        const main = owners.slice().sort((a, b) => b.share - a.share)[0];
        const m = F.byId(members, main.memberId);
        const resident = isResident(re, date);
        const ded = resident ? rule.oneHouseResident : rule.oneHouse;
        const full = +re.officialPrice || 0;
        let tax = 0;
        if (!(rule.cutoffNonResident && !resident && full <= rule.cutoffNonResident)) {
          const c = compCalc(full, ded, rule, rule.rates2, u.sum(prop.filter((p) => p.id === re.id), (p) => p.t.total));
          tax = c.tax * (1 - credits(m, re, date).total);
        }
        tax = u.trunc(tax, 10);
        const jointNow = u.sum(persons.filter((p) => re.owners.some((o) => o.memberId === p.memberId)), (p) => p.total);
        jointAlt = { tax, total: tax + u.trunc(tax * H().ruralRate, 10), current: jointNow, better: tax + tax * H().ruralRate < jointNow };
      }
    }
    const hhPersons = persons.filter((p) => p.inHH);
    const propHH = u.sum(prop, (p) => u.sum(p.byOwner.filter((b) => hh.includes(b.memberId)), (b) => b.amount));
    let compHH = u.sum(hhPersons, (p) => p.total);
    if (jointAlt && jointAlt.better) compHH = compHH - jointAlt.current + jointAlt.total;
    return { year, rule, prop, persons, jointAlt, propHH, compHH, totalHH: propHH + compHH };
  }

  /* 취득세(주택·기타) — opts: {price, kind:'house'|'other', cause:'purchase'|'gift'|'inherit', houses(취득 후 가구 주택 수), adjusted, area, official, giftFromOneHouseFamily, noHouseHeir} */
  function acquisitionTax(o) {
    const A = AM.rules.acquisition; let rate, note = '';
    const price = +o.price || 0;
    if (o.cause === 'gift') {
      rate = A.gift;
      if (o.kind === 'house' && o.adjusted && (+o.official || price) >= A.giftHeavyMinOfficial && !o.giftFromOneHouseFamily) { rate = A.giftHeavy; note = '조정대상지역 공시가 3억 이상 주택 증여: 12% 중과'; }
    } else if (o.cause === 'inherit') {
      rate = o.kind === 'house' && o.noHouseHeir ? A.inheritNoHouse : A.inherit;
    } else if (o.kind === 'house') {
      rate = A.houseBase(price);
      const n = +o.houses || 1;
      const tbl = o.adjusted ? A.heavy.adjusted : A.heavy.normal;
      const keys = Object.keys(tbl).map(Number).sort((a, b) => a - b);
      for (const k of keys) if (n >= k) { rate = tbl[k]; note = `${n}주택 중과 ${u.pct(rate, 0)}`; }
      if (o.adjusted && n === 2 && o.temporary) { rate = A.houseBase(price); note = '일시적 2주택: 기본세율'; }
    } else rate = A.other;
    const tax = price * rate;
    const edu = rate >= 0.08 ? price * 0.004 : (o.cause === 'purchase' && o.kind === 'house' ? tax * 0.1 : price * 0.003);
    const rural = (+o.area || 0) > 85 ? price * (rate >= 0.08 ? (rate >= 0.12 ? 0.01 : 0.006) : 0.002) : 0;
    return { rate, tax: u.trunc(tax, 10), edu: u.trunc(edu, 10), rural: u.trunc(rural, 10), total: u.trunc(tax + edu + rural, 10), note };
  }

  AM.holding = { propertyTax, annual, acquisitionTax, compRule, isResident, marginal, credits };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
