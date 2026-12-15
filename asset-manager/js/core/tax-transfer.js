/* 양도소득세 계산(부동산). 입력은 property.js가 자산·가구 정보로부터 만들어 준다.
 * 소득세법 제89조(1세대1주택 비과세·12억 초과분 과세), 제95조(장기보유특별공제), 제97조의2(이월과세),
 * 제103조(기본공제), 제104조(세율·단기세율·조정대상지역 다주택 중과). */
(function (AM) {
  'use strict';
  const u = AM.u;
  const T = () => AM.rules.transfer;

  function shortRate(kind, years) {
    const tbl = T().shortTerm[kind] || T().shortTerm.other;
    for (const r of tbl) if (years < r.maxYears) return r.rate;
    return null;
  }
  function surchargeAt(date) { return u.pick(T().surcharge, date); }
  function oneHouseSchedule(date) { return u.pick(T().ltOneHouse, date); }

  function ltOneHouseRate(sch, holdYears, resYears) {
    const hold = holdYears >= 3 ? Math.min(sch.holdMax, sch.holdPerYear * Math.floor(holdYears)) : 0;
    let res = 0;
    if (holdYears >= 3 && resYears >= 2) {
      res = resYears < 3 ? sch.resTwoYears : Math.min(sch.resMax, sch.resPerYear * Math.floor(resYears));
    }
    return { hold, res, total: hold + res };
  }

  /* in: {
   *  kind: house|membership|presale|other, share(0~1), transferDate, price(전체 양도가), acqPrice(전체), expenses(전체),
   *  holdStart(장특공·비과세 보유 기산일), rateStart(세율 판단 기산일), oneHouse:{eligible,resYears}, surcharge:{applies,count},
   *  membership:{dispositionDate, preRatio}, usePending, basicUsed, giftTaxPaid }
   */
  function compute(i) {
    const steps = []; const notes = [];
    const share = i.share === undefined ? 1 : i.share;
    const price = (+i.price || 0) * share;
    const acq = (+i.acqPrice || 0) * share;
    const exp = (+i.expenses || 0) * share + (+i.giftTaxPaid || 0) * share;
    const gain = price - acq - exp;
    const holdYears = u.fullYears(i.holdStart, i.transferDate);
    const rateYears = u.fullYears(i.rateStart || i.holdStart, i.transferDate);
    const res = { gain, holdYears, rateYears, price, acq, exp, steps, notes };
    steps.push(['양도가액(지분)', price], ['취득가액(지분)', -acq], ['필요경비', -exp], ['양도차익', gain]);
    if (gain <= 0) return Object.assign(res, { taxableGain: 0, tax: 0, local: 0, total: 0, base: 0, rateLabel: '양도차손', exempt: false, ltRate: 0, ltAmount: 0, income: 0, basic: 0 });

    // 1세대1주택 비과세
    let taxableGain = gain; let exempt = false; let exemptPortion = 0;
    const oh = i.oneHouse || {};
    if (oh.eligible && (i.kind === 'house' || i.kind === 'membership')) {
      const full = +i.price || 0;
      if (full <= T().oneHouseExemptPrice) {
        exempt = true; taxableGain = 0; exemptPortion = gain;
        steps.push(['1세대1주택 비과세', -gain]);
      } else {
        taxableGain = gain * (full - T().oneHouseExemptPrice) / full;
        exemptPortion = gain - taxableGain;
        steps.push(['12억 이하분 비과세', -exemptPortion]);
      }
    }
    if (exempt) return Object.assign(res, { taxableGain: 0, exempt: true, exemptPortion, tax: 0, local: 0, total: 0, base: 0, ltRate: 0, ltAmount: 0, income: 0, basic: 0, rateLabel: '비과세' });

    // 다주택 중과 판단
    const sc = surchargeAt(i.transferDate);
    const surOn = !!(i.surcharge && i.surcharge.applies && i.kind === 'house' && !oh.eligible);
    const count = (i.surcharge && i.surcharge.count) || 1;
    const add = surOn ? (count >= 3 ? sc.three : sc.two) : 0;

    // 장기보유특별공제
    let ltRate = 0, ltLabel = '', ltAmount = 0;
    if (i.kind === 'presale') { ltLabel = '분양권: 공제 없음'; }
    else if (surOn && add > 0) { ltLabel = '중과 대상: 장기보유특별공제 배제'; }
    else {
      let base = taxableGain; let hold = holdYears;
      if (i.kind === 'membership' && i.membership && u.valid(i.membership.dispositionDate)) {
        hold = u.fullYears(i.holdStart, i.membership.dispositionDate);
        const pr = i.membership.preRatio === undefined || i.membership.preRatio === null ? 1 : u.clamp(+i.membership.preRatio, 0, 1);
        base = taxableGain * pr;
        if (i.membership.preRatio === undefined || i.membership.preRatio === null) notes.push('입주권: 관리처분인가 전 양도차익에만 공제가 적용됩니다. 권리가액을 입력하면 더 정확해집니다.');
      }
      if (oh.eligible && (oh.resYears || 0) >= 2) {
        const sch = oneHouseSchedule(i.transferDate);
        const r = ltOneHouseRate(sch, hold, oh.resYears || 0);
        ltRate = r.total; ltLabel = `1주택 표2 — 보유 ${u.pct(r.hold, 0)} + 거주 ${u.pct(r.res, 0)} (${sch.label})`;
        ltAmount = base * ltRate;
        if (sch.cap) { const cap = sch.cap * share; if (ltAmount > cap) { ltAmount = cap; notes.push(`장특공 한도 ${u.wonShort(sch.cap)} 적용(지분 비례 가정)`); } }
      } else if (hold >= T().ltGeneral.minYears) {
        ltRate = Math.min(T().ltGeneral.max, T().ltGeneral.perYear * Math.floor(hold));
        ltLabel = `일반 표1 — 보유 ${Math.floor(hold)}년 × 2%`;
        ltAmount = base * ltRate;
      } else ltLabel = '보유 3년 미만: 공제 없음';
    }
    ltAmount = u.trunc(ltAmount);
    if (ltAmount) steps.push(['장기보유특별공제', -ltAmount]);
    const income = Math.max(0, taxableGain - ltAmount);

    // 기본공제
    let basic = T().basicDeduction;
    const pb = T().pendingBasicDeduction;
    if (i.usePending && oh.eligible && u.onOrAfter(i.transferDate, pb.from) && (oh.resYears || 0) >= pb.minResidenceYears && (+i.price || 0) <= pb.maxPrice) {
      basic = pb.amount; notes.push('정부안(미확정) 기본공제 2,500만원 적용');
    }
    basic = Math.max(0, Math.min(basic - (+i.basicUsed || 0), income));
    steps.push(['양도소득 기본공제', -basic]);
    const base = Math.max(0, income - basic);

    // 세율
    const kind = i.kind === 'house' ? 'house' : i.kind;
    const sr = shortRate(kind, rateYears);
    const prog = u.progressiveAdd(base, AM.rules.brackets.income, add);
    let tax = prog.tax, rateLabel = add ? `기본세율+${u.pct(add, 0)}p 중과(${count >= 3 ? '3주택 이상' : '2주택'}, ${sc.label})` : '기본세율(6~45%)';
    if (sr !== null) {
      const st = base * sr;
      if (st >= tax) { tax = st; rateLabel = `단기세율 ${u.pct(sr, 0)} (보유 ${rateYears}년)`; }
      else if (add) rateLabel += ' — 단기세율보다 큼';
    }
    tax = u.trunc(tax);
    const local = u.trunc(tax * T().localRate);
    let alt = null;
    if (surOn && add > 0 && sc.retro) {
      const altAdd = count >= 3 ? sc.retro.three : sc.retro.two;
      let at = u.progressiveAdd(base, AM.rules.brackets.income, altAdd).tax;
      if (sr !== null) at = Math.max(at, base * sr);
      at = u.trunc(at);
      alt = { tax: at, local: u.trunc(at * T().localRate), total: at + u.trunc(at * T().localRate), note: sc.retro.note };
    }
    return Object.assign(res, {
      taxableGain, exempt: false, exemptPortion, ltRate, ltLabel, ltAmount, income, basic, base,
      add, rateLabel, marginal: prog.rate, tax, local, total: tax + local, alt,
      effective: price > 0 ? (tax + local) / price : 0,
      dueDate: u.deadlineMonths(i.transferDate, T().filingMonths),
    });
  }

  AM.transfer = { compute, shortRate, surchargeAt, oneHouseSchedule, ltOneHouseRate };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
