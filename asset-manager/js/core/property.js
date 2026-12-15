/* 부동산 자산 판단: 가구 주택 수, 1세대1주택 비과세 요건, 양도세 입력 구성, 매매 가능 여부
 * (도시정비법 제39조 조합원 지위양도 제한·예외, 토지거래허가, 전매제한·실거주의무), 주요 날짜, 매도 시점 비교. */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family, RG = AM.regions;

  const TYPES = {
    apt: { label: '아파트', house: true }, villa: { label: '연립·다세대', house: true }, house: { label: '단독주택', house: true },
    multi: { label: '다가구주택', house: true }, officetelHome: { label: '주거용 오피스텔', house: true },
    officetel: { label: '업무용 오피스텔', house: false }, commercial: { label: '상가·건물', house: false },
    land: { label: '토지', house: false }, presale: { label: '분양권', house: false }, membership: { label: '조합원입주권', house: false },
  };
  const isHouse = (re) => !!(TYPES[re.type] || {}).house;
  const typeLabel = (t) => (TYPES[t] || { label: t }).label;

  function ownedAt(re, date) {
    return u.valid(re.acqDate) && u.cmp(re.acqDate, date) <= 0 && !(u.valid(re.soldDate) && u.cmp(re.soldDate, date) <= 0);
  }
  function householdIds(state, date) { return F.household(state.members || [], date).map((m) => m.id); }
  function householdShare(re, ids) { return u.sum((re.owners || []).filter((o) => ids.includes(o.memberId)), (o) => +o.share || 0) / 100; }

  // 1세대 주택 수(입주권 포함, 2021년 이후 취득 분양권 포함)
  function countsAsHouse(re) {
    if (re.excludeFromCount) return false;
    if (isHouse(re) || re.type === 'membership') return true;
    if (re.type === 'presale') return u.onOrAfter(re.acqDate || '1900-01-01', AM.rules.transfer.houseCountMembershipFrom);
    return false;
  }
  // 자산의 소유자가 속한 1세대: 본인 가구 구성원이 소유자면 본인 가구, 아니면 첫 소유자와 그 배우자
  function householdFor(re, state, date) {
    const ids = householdIds(state, date);
    if ((re.owners || []).some((o) => ids.includes(o.memberId))) return ids;
    const first = (re.owners || [])[0]; if (!first) return ids;
    const m = F.byId(state.members, first.memberId);
    const sp = m ? (state.members || []).find((x) => F.areSpouses(m, x, state.members)) : null;
    return [first.memberId].concat(sp ? [sp.id] : []);
  }
  function houseList(state, date, ids) {
    ids = ids || householdIds(state, date);
    return (state.realEstates || []).filter((re) => ownedAt(re, date) && countsAsHouse(re) && householdShare(re, ids) > 0);
  }

  function residenceDays(re, to) {
    let days = 0;
    for (const p of re.residence || []) {
      if (!u.valid(p.from)) continue;
      const end = u.minDate(u.valid(p.to) ? p.to : to, to);
      if (u.cmp(end, p.from) > 0) days += u.diffDays(p.from, end);
    }
    return Math.max(0, days);
  }
  const residenceYears = (re, to) => residenceDays(re, to) / 365.25;
  // 지금 거주 중이면, 누적 거주 n년이 되는 날
  function residenceReachDate(re, years, asOf) {
    const cur = (re.residence || []).find((p) => u.valid(p.from) && !u.valid(p.to));
    const done = residenceDays(re, asOf);
    const need = Math.ceil(years * 365.25) - done;
    if (need <= 0) return asOf;
    return cur ? u.addDays(asOf, need) : null;
  }

  // 취득 당시 조정대상지역(비과세 2년 거주 요건 판단)
  function adjustedAtAcq(re) {
    const auto = RG.adjusted(re.sido, re.sgg, re.acqDate || '1900-01-01');
    return RG.resolve(re.adjustedAtAcq, auto);
  }
  function adjustedAt(re, date) { return RG.resolve(re.regulatedOverride, RG.adjusted(re.sido, re.sgg, date)); }
  function speculativeAt(re, date) { return RG.resolve(re.speculativeOverride, RG.speculative(re.sido, re.sgg, date)); }
  function landPermitAt(re, date) { return RG.resolve(re.landPermitOverride, RG.landPermit(re.sido, re.sgg, date)); }

  // 보유기간 기산일: 이월과세면 증여자 취득일
  function carryover(re, date) {
    if (re.acqCause !== 'gift' || !u.valid(re.acqDate)) return null;
    if (!['spouse', 'lineal'].includes(re.giftFrom)) return null;
    const yrs = AM.rules.gift.carryoverYears(re.acqDate);
    const end = u.addYears(re.acqDate, yrs);
    if (u.cmp(date, end) >= 0) return null;
    if (!u.valid(re.donorAcqDate) || !(+re.donorAcqPrice > 0)) return { end, incomplete: true };
    return { end, donorAcqDate: re.donorAcqDate, donorAcqPrice: +re.donorAcqPrice, giftTaxPaid: +re.giftTaxPaid || 0 };
  }

  function holdStart(re, date) { const c = carryover(re, date); return c && !c.incomplete ? c.donorAcqDate : re.acqDate; }
  function rateStart(re, date) {
    if (re.acqCause === 'inherit' && u.valid(re.decedentAcqDate)) return re.decedentAcqDate;
    return holdStart(re, date);
  }

  // 입주권으로 전환된 상태인지(관리처분인가 후 ~ 준공 전)
  function stageKind(re, date) {
    if (re.type === 'presale') return 'presale';
    if (re.type === 'membership') return 'membership';
    const rd = re.redev || {};
    if (rd.kind && rd.kind !== 'none' && u.valid(rd.disposition) && u.cmp(rd.disposition, date) <= 0 && !(u.valid(rd.completion) && u.cmp(rd.completion, date) <= 0)) return 'membership';
    if (isHouse(re)) return 'house';
    return 'other';
  }

  /* 1세대1주택 비과세 요건 */
  function oneHouse(re, state, date) {
    const reasons = []; const kind = stageKind(re, date);
    const list = houseList(state, date, householdFor(re, state, date));
    const self = list.find((x) => x.id === re.id) ? list : list.concat([re]);
    const count = self.length;
    let temp = false;
    if (count === 2) {
      const other = self.find((x) => x.id !== re.id);
      if (re.tempTwoHouse) temp = true;
      else if (other && u.valid(other.acqDate) && u.valid(re.acqDate) && u.cmp(other.acqDate, u.addYears(re.acqDate, 1)) >= 0 && u.cmp(date, u.addYears(other.acqDate, AM.rules.transfer.tempTwoHouseYears)) <= 0) temp = true;
    }
    if (!(kind === 'house' || kind === 'membership')) reasons.push('주택(또는 입주권)이 아님');
    if (count > 1 && !temp) reasons.push(`양도일 가구 주택 수 ${count}채`);
    const hs = holdStart(re, date);
    const refDate = kind === 'membership' && u.valid((re.redev || {}).disposition) ? u.minDate(re.redev.disposition, date) : date;
    const hy = u.fullYears(hs, refDate);
    if (hy < 2) reasons.push(`보유 ${hy}년(2년 필요)`);
    const adj = adjustedAtAcq(re);
    const needRes = u.onOrAfter(re.acqDate || '1900-01-01', AM.rules.transfer.residenceRuleFrom) && adj.on === true;
    const ry = residenceYears(re, refDate);
    if (needRes && ry < 2) reasons.push(`조정대상지역 취득분 거주 ${ry.toFixed(1)}년(2년 필요)`);
    return { eligible: reasons.length === 0, reasons, count, temp, holdYears: hy, resYears: residenceYears(re, date), needRes, adjCertain: adj.certain !== false, kind };
  }

  /* 양도세 입력 구성 후 계산(소유자 1명 기준) */
  function transferTax(re, state, opt) {
    const date = opt.date; const ownerId = opt.ownerId;
    const own = (re.owners || []).find((o) => o.memberId === ownerId);
    const share = own ? (+own.share || 0) / 100 : 1;
    const kind = stageKind(re, date);
    const oh = oneHouse(re, state, date);
    const c = carryover(re, date);
    const reg = adjustedAt(re, date);
    const list = houseList(state, date, householdFor(re, state, date));
    const count = Math.max(list.length, list.find((x) => x.id === re.id) ? list.length : list.length + 1);
    const surApplies = kind === 'house' && reg.on === true && count >= 2 && !re.surchargeExempt && !oh.eligible;
    const rd = re.redev || {};
    let preRatio = null;
    if (kind === 'membership' && +rd.preValue > 0 && +opt.price > +re.acqPrice) preRatio = (+rd.preValue - (+re.acqPrice || 0)) / (+opt.price - (+re.acqPrice || 0));
    const r = AM.transfer.compute({
      kind, share, transferDate: date, price: opt.price,
      acqPrice: c && !c.incomplete ? c.donorAcqPrice : re.acqPrice, expenses: re.expenses,
      giftTaxPaid: c && !c.incomplete ? c.giftTaxPaid : 0,
      holdStart: holdStart(re, date), rateStart: rateStart(re, date),
      oneHouse: { eligible: oh.eligible, resYears: oh.resYears },
      surcharge: { applies: surApplies, count },
      membership: { dispositionDate: rd.disposition, preRatio },
      usePending: !!opt.usePending, basicUsed: opt.basicUsed || 0,
    });
    r.oneHouse = oh; r.kind = kind; r.carryover = c; r.surApplies = surApplies; r.count = count; r.regulated = reg; r.share = share;
    if (c && c.incomplete) r.notes.push('배우자·직계존비속에게 증여받은 뒤 이월과세 기간 내 양도 — 증여자 취득일·취득가를 입력해야 정확합니다.');
    if (reg.on === true && reg.certain === false) r.notes.push('조정대상지역 여부가 추정값입니다. 국토부 공고로 확인하세요.');
    return r;
  }

  // 가구 내 모든 소유자 합산 세금
  function householdTransferTax(re, state, date, price, opt) {
    opt = opt || {};
    const owners = (re.owners || []).filter((o) => +o.share > 0);
    const per = owners.map((o) => ({ memberId: o.memberId, r: transferTax(re, state, { date, price, ownerId: o.memberId, usePending: opt.usePending }) }));
    const total = u.sum(per, (x) => x.r.total);
    const altTotal = per.some((x) => x.r.alt) ? u.sum(per, (x) => (x.r.alt ? x.r.alt.total : x.r.total)) : null;
    return { per, total, altTotal, net: price - total };
  }

  /* 매도 시점 비교: from부터 months개월 동안 월말 + 주요 기념일 */
  function saleScan(re, state, from, months, opt) {
    opt = opt || {};
    const g = +opt.growth || 0; const base = +opt.price || +re.marketPrice || 0;
    // 잔금일은 영업일로 맞춘다: 월말·'~까지' 날짜는 앞 영업일, '~부터' 날짜는 다음 영업일
    const dates = new Set(); const why = {};
    const end = u.addMonths(from, months);
    const put = (d, label) => { if (u.valid(d) && u.cmp(d, from) >= 0 && u.cmp(d, end) <= 0) { dates.add(d); if (label) why[d] = label; } };
    for (let k = 0; k <= months; k++) put(u.prevBusinessDay(u.endOfMonth(u.addMonths(from, k))));
    for (const m of milestones(re, state, from)) {
      if (!m.forSale) continue;
      if (m.until) {
        put(u.prevBusinessDay(m.date), m.label);
        // 바뀐 규정이 처음 적용되는 날도 넣어 계단이 제자리에 오게 한다
        const nx = u.nextBusinessDay(u.addDays(m.date, 1)); put(nx, why[nx] ? null : '바뀐 규정 첫 적용일');
      } else put(u.nextBusinessDay(m.date), m.label);
    }
    const out = Array.from(dates).filter(u.valid).sort(u.cmp).map((d) => {
      const yrs = Math.max(0, u.diffDays(from, d) / 365.25);
      const price = base * Math.pow(1 + g, yrs);
      const h = householdTransferTax(re, state, d, price, opt);
      return { date: d, price, tax: h.total, alt: h.altTotal, net: price - h.total, why: why[d] || null };
    });
    const best = out.reduce((a, b) => (b.tax < a.tax - 1 || (Math.abs(b.tax - a.tax) <= 1 && b.net > a.net) ? b : a), out[0]);
    return { points: out, best };
  }

  /* 주요 날짜 */
  function milestones(re, state, asOf) {
    const ms = []; const add = (date, label, kind, extra) => { if (u.valid(date)) ms.push(Object.assign({ date, label, kind, refId: re.id }, extra || {})); };
    if (!u.valid(re.acqDate)) return ms;
    const hs = holdStart(re, asOf); const kindNow = stageKind(re, asOf);
    if (kindNow !== 'other') {
      add(u.addYears(rateStart(re, asOf), 1), '보유 1년 — 단기세율 70%→60%', 'tax', { forSale: true });
      if (kindNow !== 'presale') add(u.addYears(rateStart(re, asOf), 2), '보유 2년 — 단기세율 해소(기본세율)', 'tax', { forSale: true });
      if (kindNow === 'house' || kindNow === 'membership') add(u.addYears(hs, 2), '1주택 비과세 보유 2년 충족', 'tax', { forSale: true });
    } else {
      add(u.addYears(rateStart(re, asOf), 1), '보유 1년 — 단기세율 50%→40%', 'tax', { forSale: true });
      add(u.addYears(rateStart(re, asOf), 2), '보유 2년 — 기본세율', 'tax', { forSale: true });
    }
    const hy = u.fullYears(hs, asOf);
    if (hy < 15 && kindNow !== 'presale') add(u.addYears(hs, Math.max(3, hy + 1)), `보유 ${Math.max(3, hy + 1)}년 — 장기보유특별공제 증가`, 'tax', { forSale: true });
    const rd2 = residenceReachDate(re, 2, asOf);
    if (rd2 && u.cmp(rd2, asOf) > 0) add(rd2, '거주 2년 충족(비과세·표2 장특공)', 'tax', { forSale: true });
    const oh = oneHouse(re, state, asOf);
    if ((kindNow === 'house') && (+re.marketPrice || 0) > AM.rules.transfer.oneHouseExemptPrice && oh.count === 1) {
      add('2027-12-31', '현행 1주택 장특공(보유 40%) 마지막 양도일 — 2028년부터 거주 중심', 'law', { forSale: true, until: true });
      add('2028-12-31', '1주택 장특공 과도기 마지막 날 — 2029년부터 거주 8%·한도 10억', 'law', { forSale: true, until: true, scanOnly: true });
    }
    if (kindNow === 'house' && oh.count >= 2 && adjustedAt(re, asOf).on) {
      add('2027-01-01', '다주택 중과 완화 시작(2주택 +5%p, 3주택 +10%p)', 'law', { forSale: true, scanOnly: true });
      add('2027-12-31', '중과 완화 1단계 마지막 날(2028년 +10%p/+15%p)', 'law', { forSale: true, until: true, scanOnly: true });
      add('2028-12-31', '중과 완화 2단계 마지막 날(2029년부터 +20%p/+30%p)', 'law', { forSale: true, until: true, scanOnly: true });
    }
    // 보유세 기준일
    const y = u.year(asOf); const jun1 = `${u.cmp(asOf, `${y}-06-01`) < 0 ? y : y + 1}-06-01`;
    add(u.addDays(jun1, -1), '보유세 기준일 전날 — 매도 잔금은 이날까지', 'calendar', { forSale: true, until: true, scanOnly: true });
    const c = carryover(re, asOf); if (c) add(c.end, '이월과세 기간 종료(증여자 취득가 적용 끝)', 'tax', { forSale: true });
    if (u.valid(re.resaleUntil)) add(re.resaleUntil, '분양권 전매제한 해제', 'rule');
    if (u.valid(re.residenceDutyUntil)) add(re.residenceDutyUntil, '실거주 의무 종료', 'rule');
    if ((re.rental || {}).isRented && u.valid(re.rental.endDate)) add(re.rental.endDate, '임대차 만료', 'calendar');
    // 일시적 2주택 처분기한
    if (oh.temp) {
      const other = houseList(state, asOf, householdFor(re, state, asOf)).find((x) => x.id !== re.id);
      if (other) add(u.addYears(other.acqDate, AM.rules.transfer.tempTwoHouseYears), '일시적 2주택 처분기한(종전주택)', 'tax', { forSale: true, until: true });
    }
    // 재건축·재개발
    const rd = re.redev || {};
    if (rd.kind && rd.kind !== 'none') {
      const sell = sellability(re, state, asOf);
      for (const e of sell.exceptions || []) if (e.date && u.cmp(e.date, asOf) > 0) add(e.date, e.label, 'rule', { forSale: true });
    }
    if (re.plan && u.valid(re.plan.sellDate)) add(u.deadlineMonths(re.plan.sellDate, AM.rules.transfer.filingMonths), '양도세 예정신고 기한(매도 계획 기준)', 'deadline');
    return ms.filter((m) => u.cmp(m.date, asOf) >= 0).sort((a, b) => u.cmp(a.date, b.date));
  }

  /* 매매 가능 여부(date 기준) */
  function sellability(re, state, date) {
    const items = []; const exceptions = [];
    const push = (level, title, detail, until) => items.push({ level, title, detail, until: until || null });
    if (re.type === 'presale' && u.valid(re.resaleUntil) && u.cmp(date, re.resaleUntil) < 0) push('restricted', '분양권 전매제한 기간', `${u.korDate(re.resaleUntil)}까지 전매 불가`, re.resaleUntil);
    if (u.valid(re.residenceDutyUntil) && u.cmp(date, re.residenceDutyUntil) < 0) push('restricted', '실거주 의무 기간', `${u.korDate(re.residenceDutyUntil)}까지 실거주 의무(위반 시 처분 제한)`, re.residenceDutyUntil);

    const rd = re.redev || {};
    if (rd.kind && rd.kind !== 'none') {
      const spec = speculativeAt(re, date);
      const trigger = rd.kind === 'reconstruction' ? rd.union : rd.disposition;
      const trigLabel = rd.kind === 'reconstruction' ? '조합설립인가' : '관리처분계획인가';
      const ended = u.valid(rd.transfer) && u.cmp(rd.transfer, date) <= 0;
      const P = AM.rules.redevelopment;
      if (u.valid(trigger) && u.cmp(trigger, date) <= 0 && !ended && spec.on) {
        const ownY = u.fullYears(re.acqCause === 'inherit' && u.valid(re.decedentAcqDate) ? re.decedentAcqDate : re.acqDate, date);
        const ok = [];
        // (1) 1세대1주택 10년 소유·5년 거주
        const cnt = houseList(state, date, householdFor(re, state, date)).length || 1;
        const ownDate = u.addYears(re.acqDate, P.exceptionOwnYears);
        const resDate = residenceReachDate(re, P.exceptionResideYears, date);
        const longOK = cnt === 1 && u.cmp(ownDate, date) <= 0 && residenceYears(re, date) >= P.exceptionResideYears;
        if (longOK) ok.push('1세대1주택 10년 소유·5년 거주 예외');
        else if (cnt === 1) {
          const when = resDate ? u.maxDate(ownDate, resDate) : null;
          exceptions.push({ label: '지위양도 예외: 1세대1주택 10년 소유·5년 거주 충족', date: when, cond: resDate ? '' : '현재 거주하지 않아 5년 거주를 채울 수 없음' });
        }
        // (2)~(4) 사업 지연 예외(재건축 중심, 3년 이상 소유)
        const delay = (start, missing, label) => {
          if (!u.valid(start) || u.valid(missing)) return;
          const d = u.maxDate(u.addYears(start, P.delayYears), u.addYears(re.acqDate, P.delayYears));
          if (u.cmp(d, date) <= 0 && ownY >= P.delayYears) ok.push(label);
          else exceptions.push({ label: '지위양도 예외: ' + label, date: d });
        };
        if (rd.kind === 'reconstruction') {
          delay(rd.union, rd.project, '조합설립 후 3년 내 사업시행인가 신청 없음(인가 신청 전 양도)');
          delay(rd.project, rd.construction, '사업시행인가 후 3년 내 미착공(착공 전 양도)');
        }
        delay(rd.construction, rd.completion, '착공 후 3년 이상 미준공');
        if (rd.exception) ok.push(rd.exception);
        if (re.acqCause === 'inherit') exceptions.push({ label: '상속 주택: 세대원 모두 이전 시 예외 가능', date: null });
        if (ok.length) push('conditional', '조합원 지위양도 예외 해당', ok.join(' · ') + ' — 조합·구청에 예외 확인서 발급 후 거래');
        else push('restricted', `투기과열지구 ${rd.kind === 'reconstruction' ? '재건축' : '재개발'}: ${trigLabel} 이후 양수인은 조합원이 될 수 없음`,
          '매수인은 현금청산 대상 → 사실상 매매 곤란(도시정비법 제39조②). 예외 요건 충족일을 확인하세요.');
      } else if (u.valid(trigger) && u.cmp(trigger, date) > 0 && spec.on) {
        push('info', `${trigLabel} 전`, `${u.korDate(trigger)} 인가 후에는 투기과열지구에서 조합원 지위양도가 제한됩니다.`);
      }
      if (u.valid(rd.disposition) && u.cmp(rd.disposition, date) <= 0 && !ended) push('info', '입주권으로 전환됨(관리처분인가 후)', '양도세는 조합원입주권 규정(장특공은 인가 전 차익만, 주택 수 포함)으로 계산됩니다.');
      if (spec.on && u.valid(rd.disposition)) push('info', '재당첨 제한', `관리처분 분양대상자는 ${u.korDate(rd.disposition)}부터 5년간 투기과열지구 정비사업 재분양 신청 제한`);
    }
    const lp = landPermitAt(re, date);
    if (lp.on === true && (isHouse(re) || re.type === 'land')) {
      const rented = (re.rental || {}).isRented && (!u.valid(re.rental.endDate) || u.cmp(re.rental.endDate, date) > 0);
      push('conditional', '토지거래허가구역', '매매 시 구청 허가 필요, 매수인은 취득 후 2년 실거주 의무 → ' + (rented ? '임차인이 있어 실거주 가능한 매수인을 찾기 어렵습니다(임대차 만료 후 매도 검토).' : '전세를 낀 매매(갭투자)는 불가합니다.'));
    } else if (lp.on === null) push('info', '토지거래허가 기한 경과', lp.note || '연장 여부 확인 필요');
    const order = { restricted: 3, conditional: 2, info: 1 };
    const top = items.reduce((m, x) => Math.max(m, order[x.level] || 0), 0);
    const status = top === 3 ? 'restricted' : top === 2 ? 'conditional' : 'ok';
    const nextFree = exceptions.filter((e) => e.date).map((e) => e.date).sort(u.cmp)[0] || null;
    return { status, items, exceptions, nextFree };
  }

  AM.property = {
    TYPES, isHouse, typeLabel, ownedAt, householdIds, householdFor, householdShare, countsAsHouse, houseList,
    residenceDays, residenceYears, residenceReachDate, adjustedAtAcq, adjustedAt, speculativeAt, landPermitAt,
    carryover, holdStart, rateStart, stageKind, oneHouse, transferTax, householdTransferTax, saleScan, milestones, sellability,
  };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
