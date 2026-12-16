/* 절세 조언 엔진 — "세무서 직원" 관점.
 * 방어적(defensive): 요건·기한·증빙을 지켜 이미 가진 혜택을 잃지 않게 하는 조언
 * 공격적(aggressive): 합법 범위에서 세금을 적극적으로 줄이는 조언(사후검증 가능성·비용이 따름)
 * 각 항목은 가능한 경우 예상 절감액을 계산한다(가정은 note에 적는다). */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family, P = AM.property;

  function safe(fn, fallback) { try { return fn(); } catch (e) { if (typeof console !== 'undefined' && AM.debug) console.warn(e); return fallback; } }
  const name = (state, id) => { const m = F.byId(state.members, id); return m ? (m.name || F.relLabel(m.relation)) : '—'; };
  const reName = (re) => re.name || P.typeLabel(re.type);

  function generate(state, asOf, opts) {
    opts = opts || {};
    const out = []; const push = (x) => out.push(Object.assign({ risk: 'low', priority: 50, refs: [], actions: [] }, x));
    const members = state.members || []; const res = state.realEstates || [];
    const hh = P.householdIds(state, asOf);
    const houses = P.houseList(state, asOf);
    const scenarios = (state.scenarios || []).map((sc) => ({ sc, r: safe(() => AM.inherit.compute(state, sc, asOf), null) })).filter((x) => x.r);
    const mainSc = scenarios[0];
    // 증여자의 상속세 한계세율: 그 사람을 피상속인으로 하는 시나리오가 있으면 그 값, 없으면 '오늘 상속' 가정
    const margCache = {};
    const marg = (donorId) => {
      if (margCache[donorId] !== undefined) return margCache[donorId];
      const hit = scenarios.find((x) => x.sc.decedentId === donorId);
      const r = hit ? hit.r : safe(() => AM.inherit.compute(state, { id: '__m__', decedentId: donorId, date: asOf }, asOf), null);
      return (margCache[donorId] = r && r.base > 0 ? r.rate : 0);
    };

    // ================= 방어적 =================
    // D1 증여세 신고기한
    const gcalc = safe(() => AM.gift.computeAll(state), { byGift: {} });
    for (const g of state.gifts || []) {
      const r = gcalc.byGift[g.id]; if (!r) continue;
      if (g.reported === true) continue;
      const left = u.diffDays(asOf, r.dueDate);
      if (u.cmp(g.date, asOf) > 0) continue;
      if (left < 0) {
        if (g.reported !== false) continue; // 신고 여부 미기록: 경고하지 않음
        if (r.payable > 0 || r.calcTax > 0) push({ style: 'defensive', area: '증여', priority: 95, risk: 'high', due: r.dueDate,
          title: `${name(state, g.recipientId)} 증여 신고기한 경과 — 기한후신고로 가산세 줄이기`,
          body: `${u.korDate(g.date)} 증여(${u.won(AM.gift.net(g))})의 신고기한 ${u.korDate(r.dueDate)}이 지났습니다. 기한후신고를 서두르면 무신고가산세가 감면됩니다(1개월 내 50%, 3개월 내 30%, 6개월 내 20%).`,
          officer: '무신고 상태로 적발되면 무신고가산세 20%와 납부지연가산세(하루 0.022%)가 붙습니다. 공제 한도 안이라 세금이 0원이어도 신고해 두면 나중에 취득자금 출처로 그대로 인정됩니다.',
          basis: '국세기본법 제47조의2, 제48조', refs: [{ type: 'gift', id: g.id }] });
      } else if (left <= 60) {
        push({ style: 'defensive', area: '증여', priority: 90, due: r.dueDate,
          title: `${name(state, g.recipientId)} 증여세 신고기한 D-${left}`,
          body: `신고기한 ${u.korDate(r.dueDate)}. 예상 납부세액 ${u.won(r.payable)}(신고세액공제 3% 반영). 세금이 없어도 신고해 두는 것이 좋습니다.`,
          saving: r.reportCredit || null, savingNote: '기한 내 신고 시 신고세액공제',
          officer: '기한 안에 신고만 해도 산출세액의 3%가 공제되고 가산세가 없습니다. 증여계약서·이체내역을 함께 보관하세요.',
          basis: '상증법 제68조, 제69조', refs: [{ type: 'gift', id: g.id }] });
      }
    }

    for (const re of res) {
      if (!P.ownedAt(re, asOf)) continue;
      const oh = safe(() => P.oneHouse(re, state, asOf), null);
      const sell = safe(() => P.sellability(re, state, asOf), null);
      const planDate = re.plan && u.valid(re.plan.sellDate) ? re.plan.sellDate : null;
      const planPrice = re.plan && +re.plan.sellPrice > 0 ? +re.plan.sellPrice : +re.marketPrice || 0;

      // D2 매도 계획일의 비과세 요건
      if (planDate && P.isHouse(re)) {
        const ohP = safe(() => P.oneHouse(re, state, planDate), null);
        if (ohP && !ohP.eligible && ohP.count <= 1 && !ohP.temp) {
          const fix = [u.addYears(P.holdStart(re, planDate), 2), ohP.needRes ? P.residenceReachDate(re, 2, asOf) : null].filter(Boolean);
          const later = u.maxDate(...fix);
          if (later && u.cmp(later, planDate) > 0) {
            const t1 = safe(() => P.householdTransferTax(re, state, planDate, planPrice).total, 0);
            const t2 = safe(() => P.householdTransferTax(re, state, later, planPrice).total, 0);
            if (t1 - t2 > 1e6) push({ style: 'defensive', area: '양도', priority: 92, refs: [{ type: 're', id: re.id }],
              title: `${reName(re)}: 매도일을 ${u.korDate(later)} 이후로`,
              body: `계획일(${u.korDate(planDate)})에는 1세대1주택 비과세 요건이 부족합니다(${ohP.reasons.join(', ')}). ${u.korDate(later)} 이후 잔금이면 요건을 채웁니다.`,
              saving: t1 - t2, savingNote: '같은 가격 가정',
              officer: '보유·거주기간은 잔금일(또는 등기접수일 중 빠른 날)까지로 셉니다. 계약일이 아니라 잔금일을 요건 충족일 이후로 잡으세요.',
              basis: '소득세법 제89조, 시행령 제154조' });
          }
        }
      }
      // D3 조정지역 취득분 거주요건
      if (oh && P.isHouse(re) && oh.count === 1 && oh.needRes && oh.resYears < 2 && hh.some((id) => (re.owners || []).some((o) => o.memberId === id))) {
        const when = P.residenceReachDate(re, 2, asOf);
        push({ style: 'defensive', area: '양도', priority: 80, refs: [{ type: 're', id: re.id }],
          title: `${reName(re)}: 2년 거주 요건 관리`,
          body: `조정대상지역에서 취득한 주택이라 비과세에 2년 거주가 필요합니다. 현재 ${oh.resYears.toFixed(1)}년${when ? ` — ${u.korDate(when)}에 충족 예정` : ' — 현재 거주 기록이 없습니다'}.`,
          officer: '주민등록만 옮기고 실제로 살지 않으면 비과세가 부인됩니다. 관리비·공과금·카드 사용 내역 등 실거주 자료를 남겨 두세요.',
          basis: '소득세법 시행령 제154조 ①' + (oh.adjCertain ? '' : ' (취득 당시 조정대상지역 여부 추정 — 확인 필요)') });
      }
      // D6 재건축 지위양도 제한
      if (sell && sell.status === 'restricted' && (re.redev || {}).kind && re.redev.kind !== 'none') {
        push({ style: 'defensive', area: '매매', priority: 85, risk: 'mid', refs: [{ type: 're', id: re.id }],
          title: `${reName(re)}: 지금 팔면 매수인이 조합원 자격을 못 받습니다`,
          body: `투기과열지구 정비사업 양도 제한 대상입니다.${sell.nextFree ? ` 가장 빠른 예외 충족 예상일은 ${u.korDate(sell.nextFree)}입니다.` : ''} 예외 요건(10년 소유·5년 거주 1주택, 사업 지연 3년 등)을 확인하고 조합에서 '조합원 지위양도 확인'을 받은 뒤 계약하세요.`,
          officer: '세금 이전에 거래 자체가 무효에 가까워집니다(매수인 현금청산). 계약서 특약에 "조합원 지위 승계 불가 시 해제" 조항을 넣는 것이 안전합니다.',
          basis: '도시정비법 제39조 ②, 시행령 제37조' });
      }
      // D7 토지거래허가 + 임대 중
      const mineRe = (re.owners || []).some((o) => hh.includes(o.memberId)) || !!planDate;
      const lp = safe(() => P.landPermitAt(re, asOf), { on: false });
      if (mineRe && lp.on && (re.rental || {}).isRented) push({ style: 'defensive', area: '매매', priority: 70, refs: [{ type: 're', id: re.id }],
        title: `${reName(re)}: 토지거래허가구역 + 임대 중`,
        body: `매수인은 허가 후 2년 실거주해야 하므로 임대차가 끝나기 전(${u.korDate(re.rental.endDate)})에는 매도가 어렵습니다. 임차인의 계약갱신요구권 행사 여부를 미리 확인하세요.`,
        officer: '허가 없이 체결한 계약은 무효이고 실거주 의무 위반 시 이행강제금이 부과됩니다. 매도 일정은 임대차 만료일에 맞추세요.',
        basis: '부동산거래신고법 제10~12조' });
      // D9 이월과세
      const c = P.carryover(re, asOf);
      if (c && planDate && u.cmp(planDate, c.end) < 0) {
        const t1 = safe(() => P.householdTransferTax(re, state, planDate, planPrice).total, null);
        const t2 = safe(() => P.householdTransferTax(re, state, c.end, planPrice).total, null);
        push({ style: 'defensive', area: '양도', priority: 82, refs: [{ type: 're', id: re.id }],
          title: `${reName(re)}: 이월과세 기간 안 매도 계획`,
          body: `배우자·직계존비속에게 증여받은 부동산을 ${u.korDate(c.end)} 전에 팔면 증여자의 취득가로 양도세를 계산합니다. 종료일 이후로 미루는 것을 검토하세요.`,
          saving: t1 !== null && t2 !== null && t1 > t2 ? t1 - t2 : null, savingNote: '같은 가격 가정',
          officer: '증여 후 단기 양도는 우회양도로 보고 부당행위계산까지 검토합니다. 증여받은 사람이 매매대금을 실제로 갖는지(증여자에게 되돌아가는지)도 봅니다.',
          basis: '소득세법 제97조의2, 제101조 ②' });
      }
      // D5 필요경비 증빙
      if (mineRe && P.isHouse(re) && !(+re.expenses > 0) && (+re.marketPrice || 0) > (+re.acqPrice || 0)) push({ style: 'defensive', area: '양도', priority: 35, refs: [{ type: 're', id: re.id }],
        title: `${reName(re)}: 필요경비 증빙 모아두기`,
        body: '취득세·법무사·중개보수, 샷시·발코니 확장·보일러 교체 같은 자본적 지출은 양도차익에서 빠집니다. 영수증·세금계산서·계좌이체 내역을 지금 정리해 두세요.',
        saving: null, officer: '도배·장판·싱크대 교체 같은 수익적 지출은 인정되지 않습니다. 현금영수증 없이 현금으로 준 공사비는 입증이 어렵습니다.',
        basis: '소득세법 제97조, 시행령 제163조' });
    }

    // D4 다주택 중과(올해 말)
    if (houses.length >= 2 && u.cmp(asOf, '2027-01-01') < 0) {
      const target = houses.find((re) => re.plan && u.valid(re.plan.sellDate) && u.cmp(re.plan.sellDate, '2027-01-01') < 0 && P.adjustedAt(re, re.plan.sellDate).on);
      if (target) {
        const pr = +target.plan.sellPrice || +target.marketPrice;
        const a = safe(() => P.householdTransferTax(target, state, target.plan.sellDate, pr), null);
        const b = safe(() => P.householdTransferTax(target, state, '2027-01-04', pr), null);
        push({ style: 'defensive', area: '양도', priority: 88, risk: 'mid', refs: [{ type: 're', id: target.id }],
          title: `${reName(target)}: 2026년 잔금이면 다주택 중과(+20~30%p)`,
          body: `2026.5.10 이후 조정대상지역 다주택 양도는 중과입니다. 국회를 통과한 개정법은 2027년 양도분부터 +5%p(3주택 +10%p)로 낮추고, 2026년 하반기 양도분도 2027년 이후 신고 시 완화세율을 적용한다고 보도됐습니다. 부칙이 확정될 때까지는 잔금을 2027년 1월 이후로 잡는 편이 안전합니다.`,
          saving: a && b && a.total > b.total ? a.total - b.total : null, savingNote: '2027.1.4 잔금 가정, 같은 가격',
          officer: '양도일은 잔금청산일과 등기접수일 중 빠른 날입니다. 연말에 잔금을 하루 앞당기는 실수가 가장 흔합니다.',
          basis: '소득세법 제104조 ⑦, 2026.12.2 개정 부칙' });
      }
    }

    // D8 보유세 기준일
    for (const re of res) {
      if (!(re.plan && u.valid(re.plan.sellDate) && P.isHouse(re))) continue;
      const d = re.plan.sellDate; const y = u.year(d);
      if (u.cmp(d, `${y}-06-01`) >= 0 && u.cmp(d, `${y}-07-15`) <= 0) {
        const ann = safe(() => AM.holding.annual(state, y), null);
        const p = ann ? ann.prop.find((x) => x.id === re.id) : null;
        push({ style: 'defensive', area: '보유세', priority: 60, refs: [{ type: 're', id: re.id }],
          title: `${reName(re)}: 잔금을 ${y}.5.31까지 앞당기기`,
          body: '재산세·종부세는 6월 1일 소유자에게 1년치가 부과됩니다. 매도인이라면 5월 31일 이전 잔금이 유리합니다.',
          saving: p ? p.t.total : null, savingNote: '해당 주택 재산세 추정(종부세 별도)',
          officer: '6월 1일 당일 잔금이면 매수인이 아니라 매도인이 그해 보유세를 냅니다.', basis: '지방세법 제114조, 종부세법 제3조' });
      }
    }

    // D10 자녀 자금출처
    for (const m of members) {
      if (!['child', 'grandchild', 'childSpouse'].includes(m.relation) || !m.birth) continue;
      const a = u.age(m.birth, asOf);
      const owned = u.sum(res.filter((re) => (re.owners || []).some((o) => o.memberId === m.id)), (re) => (+re.marketPrice || 0) * ((re.owners.find((o) => o.memberId === m.id) || {}).share || 0) / 100)
        + u.sum((state.movables || []).filter((x) => x.ownerId === m.id), (x) => +x.value || 0);
      const gifted = u.sum((state.gifts || []).filter((g) => g.recipientId === m.id), (g) => +g.value || 0);
      const limit = a < 30 ? 5e7 : a < 40 ? 1.5e8 : 3e8;
      if (owned > gifted + limit) push({ style: 'defensive', area: '증여', priority: 65, risk: 'mid',
        title: `${m.name || F.relLabel(m.relation)} 명의 자산의 자금출처`,
        body: `${a}세 명의 자산 ${u.won(owned)}이 신고된 증여(${u.won(gifted)})와 본인 소득으로 설명되는지 정리해 두세요. 부모 돈이 섞였다면 지금이라도 증여 신고하는 편이 낫습니다.`,
        officer: '국세청은 재산 취득·부채 상환 시 소득 대비 자금원을 전산으로 분석합니다(PCI). 증여추정 배제기준(30세 미만 주택 5천만원 등)을 넘으면 소명 요청이 올 수 있습니다.',
        basis: '상증법 제45조, 상증세 사무처리규정 제42조' });
    }

    // D11 상속 전 인출·처분 소명
    if (mainSc) {
      const dec = F.byId(members, mainSc.sc.decedentId);
      if (dec && dec.birth && u.age(dec.birth, asOf) >= 70) push({ style: 'defensive', area: '상속', priority: 55, refs: [{ type: 'scenario', id: mainSc.sc.id }],
        title: `${name(state, dec.id)} 계좌 인출·재산 처분 기록 관리`,
        body: '상속개시 전 1년 내 2억, 2년 내 5억 이상을 인출·처분하고 쓴 곳을 밝히지 못하면 상속재산으로 추정됩니다. 병원비·생활비 등 큰 지출은 카드·이체로 하고 영수증을 남기세요.',
        officer: '상속세 조사에서 가장 먼저 보는 것이 10년 치 금융거래입니다. 현금 인출 후 자녀 계좌로 들어간 돈은 사전증여로 합산됩니다.',
        basis: '상증법 제15조, 제13조' });
    }
    // D12 가족 간 금전 대여
    if ((state.liabilities || []).some((l) => l.type === 'family') || (state.movables || []).some((x) => x.category === 'loanReceivable')) push({ style: 'defensive', area: '증여', priority: 45,
      title: '가족 간 돈거래는 차용증과 이자 기록으로',
      body: `차용증(공증 또는 확정일자), 적정이자율 ${u.pct(AM.rules.gift.loanRate)} 기준 이자 지급, 원금 상환 기록을 남기세요. 무이자라도 이자 차액이 연 1천만원 미만(약 2.17억원 이하 대여)이면 증여로 보지 않습니다.`,
      officer: '형식만 차용이고 상환 기록이 없으면 전액을 증여로 봅니다. 매달 같은 날 이자를 이체하는 것이 가장 강력한 증빙입니다.',
      basis: '상증법 제41조의4, 시행령 제31조의4' });
    // D13 부담부증여 사후관리
    if ((state.gifts || []).some((g) => +g.debt > 0)) push({ style: 'defensive', area: '증여', priority: 50,
      title: '부담부증여 채무는 수증자가 직접 상환',
      body: '부담부증여로 넘긴 대출·전세보증금은 수증자가 자기 소득으로 갚아야 합니다. 부모가 대신 갚으면 그만큼 다시 증여세가 나옵니다.',
      officer: '국세청은 부담부증여 채무를 전산으로 사후관리하며 상환 자금의 출처를 확인합니다.', basis: '상증법 제47조 ③, 시행령 제36조' });
    // D14 부동산 증여 평가
    if ((state.gifts || []).some((g) => g.assetType === 'realestate')) push({ style: 'defensive', area: '증여', priority: 40,
      title: '부동산 증여가액은 시가 원칙',
      body: '아파트는 증여일 전 6개월~후 3개월의 유사매매사례가가 시가로 쓰입니다. 시가가 없는 단독주택·꼬마빌딩을 기준시가로 신고하면 국세청이 감정평가해 시가로 과세할 수 있으니 감정평가를 받아 신고하는 편이 안전합니다.',
      officer: '비주거용 부동산 감정평가 사업으로 기준시가 신고분을 다시 평가하는 사례가 늘었습니다. 감정평가 수수료(500만원 한도)는 공제됩니다.',
      basis: '상증법 제60조, 시행령 제49조' });

    // ================= 공격적 =================
    // A1~A3 분산증여·배우자·혼인출산
    const gst = safe(() => AM.gift.status(state, asOf), { byRecipient: {} });
    const self = members.find((m) => m.relation === 'self');
    for (const m of members) {
      if (m.relation === 'self' || m.relation === 'other' || m.alive === false) continue;
      const k = self ? F.kinship(self, m, members) : null; if (!k || !['ascendant', 'spouse'].includes(k.cat)) continue;
      const estateMarginal = marg(self.id);
      const room = AM.gift.taxFreeRoom(state, m.id, k.cat, asOf);
      const st = gst.byRecipient[m.id];
      if (k.cat === 'spouse') {
        if (room.remaining >= 1e8) push({ style: 'aggressive', area: '증여', priority: 62, risk: 'low',
          title: `배우자 증여공제 ${u.wonShort(room.remaining)} 남음`,
          body: `10년간 6억까지 세금 없이 배우자에게 넘길 수 있습니다. 앞으로 오를 자산이나 취득가가 낮은 자산을 증여하면 상속재산이 줄고, 10년 뒤 배우자가 팔 때 취득가가 증여가액으로 올라갑니다.`,
          saving: estateMarginal ? room.remaining * estateMarginal : null, savingNote: estateMarginal ? `본인 상속세 한계세율 ${u.pct(estateMarginal, 0)}로 단순 추정(증여 후 10년 생존, 배우자 재산의 2차 상속 미반영)` : '본인 상속세 과세표준이 없어 절감액 미산정',
          officer: '정상적인 절세입니다. 단, 부동산은 취득세(3.5~12%)가 들고, 10년 안에 팔면 이월과세로 효과가 사라집니다. 증여 후 배우자가 대금을 다시 돌려주면 증여가 부인됩니다.',
          basis: '상증법 제53조 1호, 소득세법 제97조의2', actions: ['증여계약서 작성', '증여일 기준 시가 확인', '3개월 내 신고'] });
      } else if (k.genGap === 1) {
        if (room.remaining > 0) {
          const minor = F.isMinor(m, asOf);
          push({ style: 'aggressive', area: '증여', priority: 60, risk: 'low',
            title: `${m.name || '자녀'}에게 지금 ${u.wonShort(room.remaining)} 비과세 증여 가능`,
            body: `${minor ? '미성년 10년 2천만원' : '성년 10년 5천만원'} 공제가 ${u.won(room.remaining)} 남았습니다.${room.fullRecovery ? ` 이미 쓴 공제는 ${u.korDate(room.fullRecovery)}에 모두 회복됩니다.` : ''}${minor && st && st.adultDate ? ` ${u.korDate(st.adultDate)} 성년이 되면 한도가 5천만원으로 늘어납니다.` : ''} 0·10·20·30세에 나눠 주면 1억 4천만원(2천+2천+5천+5천)까지 세금 없이 옮길 수 있습니다.`,
            saving: estateMarginal ? room.remaining * estateMarginal : null, savingNote: estateMarginal ? `본인 상속세 한계세율 ${u.pct(estateMarginal, 0)} 가정(증여 후 10년 이상 생존 시)` : '본인 상속세 과세표준이 없어 절감액 미산정',
            officer: '공제 범위 안이라도 신고해 두면 나중에 자녀가 집을 살 때 자금출처로 그대로 인정됩니다. 자녀 명의 계좌로 이체하고 자녀가 직접 관리하게 하세요.',
            basis: '상증법 제53조 2호', actions: ['자녀 명의 계좌로 이체', '홈택스 증여세 신고(세액 0원)'] });
        } else if (room.nextRecovery) {
          const recs = (st && st.cats[k.cat] && st.cats[k.cat].recoveries) || [];
          const first = recs[0];
          push({ style: 'aggressive', area: '증여', priority: 40, risk: 'low',
          title: `${m.name || '자녀'} 증여공제 다음 회복 ${u.korDate(room.nextRecovery)}${first ? `(${u.wonShort(first.amount)})` : ''}`,
          body: `10년 공제 한도를 모두 썼습니다. ${recs.map((r) => `${u.korDate(r.date)}에 ${u.won(r.amount)}`).join(', ')}이 다시 생깁니다${room.fullRecovery && recs.length > 1 ? `(전액 회복 ${u.korDate(room.fullRecovery)})` : ''}. 회복일 이후 증여하면 공제를 새로 받고, 같은 증여자(부모는 부부 합산)의 10년 누진 합산도 끊깁니다.`,
          officer: '회복일 하루 전 증여는 합산됩니다. 날짜를 넉넉히 잡으세요.', basis: '상증법 제47조 ②, 제53조' });
        }
        const a = m.birth ? u.age(m.birth, asOf) : 0;
        if (!F.isMinor(m, asOf) && a <= 40 && !(st && st.mbUsed > 0)) push({ style: 'aggressive', area: '증여', priority: 45, risk: 'low',
          title: `${m.name || '자녀'} 혼인·출산 증여공제 1억 추가`,
          body: '혼인신고일 전후 2년 이내 또는 자녀 출생일부터 2년 이내에 부모·조부모에게 받은 증여는 기본 5천만원과 별도로 1억원(평생)까지 공제됩니다.',
          saving: 1e8 * Math.max(0.1, estateMarginal), savingNote: estateMarginal > 0.1 ? `본인 상속세 한계세율 ${u.pct(estateMarginal, 0)} 가정` : '1억 증여 시 최저 증여세율 10% 가정',
          officer: '혼인 공제를 받고 2년 안에 혼인이 무효·취소되면 반환해야 하고 가산세가 붙습니다. 증여일과 혼인신고일 간격을 확인하세요.',
          basis: '상증법 제53조의2' });
      }
    }
    // A4 세대생략 증여: 시나리오 피상속인 → 손자녀
    for (const { sc, r } of scenarios) {
      const dec = F.byId(members, sc.decedentId); if (!dec || !(r.rate >= 0.3)) continue;
      const grand = members.filter((m) => m.alive !== false && (() => { const k = F.kinship(dec, m, members); return k.cat === 'ascendant' && k.genGap >= 2; })());
      if (!grand.length) continue;
      const anyMinor = grand.some((m) => F.isMinor(m, asOf));
      push({ style: 'aggressive', area: '증여', priority: 50, risk: 'mid', refs: [{ type: 'scenario', id: sc.id }],
        title: `${name(state, dec.id)} → 손자녀(${grand.map((m) => m.name || '손자녀').join(', ')}) 세대생략 증여 검토`,
        body: `조부모가 손자녀에게 직접 증여하면 증여세에 30%(미성년이 20억 초과로 받으면 40%)가 할증되지만, 자녀 단계의 상속·증여를 한 번 건너뜁니다. 손자녀는 상속인이 아니어서 상속재산 합산기간도 10년이 아닌 5년입니다. 현재 시나리오의 상속세 한계세율이 ${u.pct(r.rate, 0)}라 할증을 감안해도 검토할 만합니다.`,
        officer: `손자녀${anyMinor ? '(미성년)' : ''}의 증여세를 부모가 대신 내주면 그 금액도 다시 증여입니다. 증여세 납부 재원까지 함께 증여(현금)하는 구조로 설계하세요.`,
        basis: '상증법 제57조, 제13조 ① 2호' });
    }

    // A5·A7 매도 시점 최적화
    for (const re of res) {
      if (!P.ownedAt(re, asOf) || !(+re.marketPrice > 0)) continue;
      const mine = (re.owners || []).some((o) => hh.includes(o.memberId));
      const hasPlan = !!(re.plan && u.valid(re.plan.sellDate));
      if (!mine && !hasPlan) continue;
      const kind = P.stageKind(re, asOf); if (kind === 'other' && !hasPlan) continue;
      const scan = safe(() => P.saleScan(re, state, asOf, 36, { price: re.plan && +re.plan.sellPrice > 0 ? +re.plan.sellPrice : +re.marketPrice, usePending: opts.usePending }), null);
      if (!scan || !scan.points.length) continue;
      // 매수인이 조합원 자격을 못 받는 등 매매가 제한되는 날짜는 후보에서 뺀다
      const pts = scan.points.map((p) => Object.assign({}, p, { ok: safe(() => P.sellability(re, state, p.date).status !== 'restricted', true) }));
      const okPts = pts.filter((p) => p.ok); if (!okPts.length) continue;
      const best = okPts.reduce((a, b) => (b.tax < a.tax - 1 ? b : a));
      let ref, refLabel;
      if (hasPlan) {
        ref = pts.reduce((a, b) => (Math.abs(u.diffDays(b.date, re.plan.sellDate)) < Math.abs(u.diffDays(a.date, re.plan.sellDate)) ? b : a));
        if (!ref.ok) continue; // 계획일 자체가 매매 제한 기간: 방어적 조언(D6)에서 다룸
        refLabel = '계획일 근처';
      } else { ref = okPts[0]; refLabel = ref === pts[0] ? '이번 달 말' : '가장 빠른 매도 가능일'; }
      const saving = ref.tax - best.tax;
      if (saving > 5e6 && u.cmp(best.date, ref.date) !== 0) {
        let altNote = '';
        if (ref.alt !== null && ref.alt !== undefined && ref.alt < ref.tax - 1e5) {
          const gap = ref.alt - best.tax;
          altNote = ` 다만 2026년 하반기 양도분 소급 완화가 보도대로 확정되면 ${refLabel} 매도 세금도 ${u.won(ref.alt)}이 되어 ${gap <= 1e5 ? '차이가 없어집니다' : `차이가 ${u.won(gap)}으로 줄어듭니다`}(부칙·시행령 확인 필요).`;
        }
        push({ style: 'aggressive', area: '양도', priority: 75, risk: 'low', refs: [{ type: 're', id: re.id }],
          title: `${reName(re)}: ${u.korDate(best.date)} 이후 잔금 시 세금 ${u.wonShort(saving)} 감소`,
          body: `${refLabel}(${u.korDate(ref.date)}) 매도 시 예상 세금 ${u.won(ref.tax)} → ${u.korDate(best.date)} 매도 시 ${u.won(best.tax)}${best.why ? `(${best.why})` : ''}. 앞으로 36개월 동안 보유·거주기간, 중과 완화, 장특공 개편 일정을 모두 대입하고 매매가 제한되는 날짜는 뺀 결과입니다.${altNote}`,
          saving, savingNote: '같은 가격 가정(가격 변동·보유세 미반영)',
          officer: '양도일은 잔금일과 등기접수일 중 빠른 날입니다. 세금만 보고 시점을 정하면 가격 변동 위험을 떠안게 되니, 세금 차이를 시세 변동 폭과 비교해 판단하세요.',
          basis: '소득세법 제98조, 제95조, 제104조' });
      }
    }
    // A7 장특공 개편 전 고가 1주택(보유는 길고 거주가 짧은 경우)
    for (const re of houses) {
      const oh = safe(() => P.oneHouse(re, state, asOf), null); if (!oh || !oh.eligible || !(+re.marketPrice > AM.rules.transfer.oneHouseExemptPrice)) continue;
      if (oh.resYears >= 10) continue;
      const pr = +re.marketPrice;
      const t27 = safe(() => P.householdTransferTax(re, state, '2027-12-31', pr).total, null);
      const t29 = safe(() => P.householdTransferTax(re, state, '2029-01-02', pr).total, null);
      if (t27 !== null && t29 !== null && t29 - t27 > 5e6) push({ style: 'aggressive', area: '양도', priority: 72, risk: 'low', refs: [{ type: 're', id: re.id }],
        title: `${reName(re)}: 2028년 장특공 개편 전 매도 vs 계속 보유`,
        body: `2028년부터 1주택 장기보유특별공제가 거주기간 중심으로 바뀝니다. 지금 거주기간(${oh.resYears.toFixed(1)}년) 기준으로 2027.12.31 매도 시 세금 ${u.won(t27)}, 2029년 매도 시 ${u.won(t29)}입니다. 팔 계획이 있다면 2027년 안에, 계속 살 계획이라면 거주기간을 늘리는 것이 답입니다.`,
        saving: t29 - t27, savingNote: '같은 가격 가정',
        officer: '개정 소득세법은 2027년 양도분까지 현행 표를 적용합니다. 잔금일 기준이니 12월 말 잔금 일정은 여유 있게 잡으세요.',
        basis: '소득세법 제95조 ②(2026.12.2 개정)' });
    }
    // A8 다주택: 2027 완화 구간
    if (houses.length >= 2) {
      const cands = houses.filter((re) => P.adjustedAt(re, '2027-06-30').on && +re.marketPrice > 0);
      if (cands.length) {
        const re = cands.slice().sort((a, b) => ((+a.marketPrice - +a.acqPrice) - (+b.marketPrice - +b.acqPrice)))[0];
        const t27 = safe(() => P.householdTransferTax(re, state, '2027-06-30', +re.marketPrice).total, null);
        const t29 = safe(() => P.householdTransferTax(re, state, '2029-06-30', +re.marketPrice).total, null);
        push({ style: 'aggressive', area: '양도', priority: 70, risk: 'low', refs: [{ type: 're', id: re.id }],
          title: `다주택 정리는 2027년이 창구 — ${reName(re)}부터`,
          body: `2027년 양도분은 중과 가산세율이 +5%p(3주택 이상 +10%p)로 가장 낮고, 2028년 +10/15%p, 2029년 원래대로(+20/30%p) 돌아갑니다. 차익이 작은 주택부터 팔고 마지막 1채는 비과세 요건을 갖춰 파는 순서가 일반적입니다.${t27 !== null && t29 !== null ? ` ${reName(re)} 기준 2027년 ${u.won(t27)}, 2029년 ${u.won(t29)}.` : ''}`,
          saving: t27 !== null && t29 !== null && t29 > t27 ? t29 - t27 : null, savingNote: '같은 가격 가정',
          officer: '완화 기간에도 중과 대상은 장기보유특별공제가 배제됩니다. 장기임대·상속주택 등 중과 배제 주택이 있다면 먼저 확인하세요.',
          basis: '소득세법 제104조 ⑦(2026.12.2 개정), 시행령 제167조의10·11' });
      }
    }
    // A6 부부 공동명의(양도세 분산)
    for (const re of houses) {
      const owners = (re.owners || []).filter((o) => +o.share > 0);
      if (owners.length !== 1 || !hh.includes(owners[0].memberId)) continue;
      const owner = F.byId(members, owners[0].memberId);
      const sp = members.find((x) => owner && F.areSpouses(owner, x, members) && hh.includes(x.id));
      if (!sp || !(+re.marketPrice > +re.acqPrice)) continue;
      const oh = safe(() => P.oneHouse(re, state, asOf), null); if (oh && oh.eligible && +re.marketPrice <= AM.rules.transfer.oneHouseExemptPrice) continue;
      const d = u.addYears(asOf, 10);
      const t1 = safe(() => P.householdTransferTax(re, state, d, +re.marketPrice).total, null);
      const re2 = Object.assign({}, re, { owners: [{ memberId: owner.id, share: 50 }, { memberId: sp.id, share: 50 }] });
      const st2 = Object.assign({}, state, { realEstates: res.map((x) => (x.id === re.id ? re2 : x)) });
      const t2 = safe(() => P.householdTransferTax(re2, st2, d, +re.marketPrice).total, null);
      const half = +re.marketPrice / 2;
      const acq = safe(() => AM.holding.acquisitionTax({ price: half, kind: 'house', cause: 'gift', adjusted: P.adjustedAt(re, asOf).on, official: (+re.officialPrice || 0) / 2, giftFromOneHouseFamily: houses.length === 1, area: re.area }), null);
      const gsim = safe(() => AM.gift.simulate(state, { donorId: owner.id, recipientId: sp.id, date: asOf, value: half, assetType: 'realestate' }), null);
      const giftTax = gsim ? gsim.payable : 0;
      const cost = (acq ? acq.total : 0) + giftTax;
      if (t1 !== null && t2 !== null && t1 - t2 - cost > 1e7) push({ style: 'aggressive', area: '양도', priority: 48, risk: 'mid', refs: [{ type: 're', id: re.id }],
        title: `${reName(re)}: 배우자에게 지분 50% 증여(공동명의) 검토`,
        body: `양도차익이 두 사람에게 나뉘어 누진세율이 낮아지고 기본공제도 2번 받습니다. 10년 뒤 양도 가정 시 양도세 ${u.won(t1)} → ${u.won(t2)}. 지분 50%(${u.won(half)}) 증여 비용은 증여세 ${u.won(giftTax)} + 취득세 약 ${acq ? u.won(acq.total) : '—'}${acq && acq.note ? `(${acq.note})` : ''}입니다.`,
        saving: t1 - t2 - cost, savingNote: '10년 뒤 같은 가격 양도 가정, 증여세·취득세 차감',
        officer: '증여 후 10년 안에 팔면 이월과세로 효과가 없습니다. 2027년부터 비거주 공동명의 1주택 종부세 공제는 합산 12억으로 줄어드니 보유세도 함께 계산하세요.',
        basis: '상증법 제53조, 소득세법 제97조의2, 지방세법 제11조' });
    }
    // A9 배우자 상속비율(1차+2차)
    for (const { sc, r } of scenarios) {
      if (!r.spouseId) continue;
      const sp = safe(() => AM.inherit.spouseSplit(state, sc, asOf), null); if (!sp) continue;
      const legal = sp.steps.find((x) => Math.abs(x.share - sp.legalShare) < 1e-9) || sp.steps[sp.steps.length - 1];
      const gain = legal.total - sp.best.total;
      if (Math.abs(gain) > 5e6) push({ style: 'aggressive', area: '상속', priority: 58, risk: 'low', refs: [{ type: 'scenario', id: sc.id }],
        title: `${sc.name || '상속'}: 배우자 상속 비율 ${u.pct(sp.best.share, 0)}일 때 1·2차 합계 최소`,
        body: `배우자가 법정지분(${u.pct(sp.legalShare, 0)})만큼 받으면 1·2차 상속세 합계 ${u.won(legal.total)}, ${u.pct(sp.best.share, 0)}를 받으면 ${u.won(sp.best.total)}입니다. 배우자공제(최소 5억·최대 30억)와 배우자 본인 재산을 함께 고려한 결과입니다.`,
        saving: gain > 0 ? gain : null, savingNote: '2차 상속은 배우자 사망 시 자녀 상속·일괄공제 5억·자산 증가 없음 가정',
        officer: '배우자공제는 상속세 신고기한 다음 날부터 9개월 안에 배우자 명의로 분할등기·명의이전을 마쳐야 인정됩니다.',
        basis: '상증법 제19조' });
    }
    // A10~A12 상속 준비
    for (const { sc, r } of scenarios) {
      const dec = F.byId(members, sc.decedentId);
      if (dec && dec.birth && u.age(dec.birth, asOf) >= 65 && r.rate >= 0.2) push({ style: 'aggressive', area: '상속', priority: 52, risk: 'low', refs: [{ type: 'scenario', id: sc.id }],
        title: `${name(state, dec.id)}: 사전증여는 '10년 생존'이 관건`,
        body: `상속인에게 한 증여는 10년, 손자녀·며느리·사위 등 비상속인에게 한 증여는 5년 안에 상속이 일어나면 상속재산에 합산됩니다. 현재 시나리오의 상속세 한계세율은 ${u.pct(r.rate, 0)} — 일찍 시작할수록 효과가 큽니다.`,
        officer: '합산되더라도 증여 당시 가액으로 합산되므로 오를 자산을 먼저 증여하는 효과는 남습니다. 이미 낸 증여세는 상속세에서 공제됩니다.',
        basis: '상증법 제13조, 제28조' });
      const hasNoPriceHouse = r.items.some((x) => x.kind === 'realEstate' && ['house', 'multi', 'land', 'commercial'].includes((res.find((y) => y.id === x.refId) || {}).type));
      if (hasNoPriceHouse) push({ style: 'aggressive', area: '상속', priority: 42, risk: 'low', refs: [{ type: 'scenario', id: sc.id }],
        title: '단독주택·토지·상가는 감정평가로 취득가를 높여두기',
        body: '시가가 없는 부동산을 기준시가로 신고하면 상속세는 줄지만, 상속인이 나중에 팔 때 취득가가 낮아 양도세가 커집니다. 상속세 과세표준이 공제 범위 안이라면 감정평가로 신고하는 편이 전체 세금이 적습니다.',
        officer: '상속개시일 전후 6개월(평가기간) 안의 감정가액이 시가로 인정됩니다. 감정평가 수수료도 500만원까지 공제됩니다.',
        basis: '상증법 제60조, 소득세법 시행령 제163조 ⑨' });
    }

    // A13 금융
    const mov = state.movables || [];
    const us = mov.filter((x) => x.category === 'stock_us' && +x.value > +x.cost);
    for (const s of us) {
      const gain = +s.value - (+s.cost || 0);
      if (gain <= 2.5e6) continue;
      const ow = F.byId(members, s.ownerId);
      if (!ow || !members.some((x) => F.areSpouses(ow, x, members) && x.alive !== false)) continue;
      const tax = (gain - 2.5e6) * 0.22;
      push({ style: 'aggressive', area: '금융', priority: 46, risk: 'low', refs: [{ type: 'movable', id: s.id }],
        title: `${s.name || '해외주식'}: 배우자 증여 후 1년 뒤 매도`,
        body: `평가차익 ${u.won(gain)} → 지금 팔면 양도세 약 ${u.won(tax)}. 배우자에게 증여(6억 공제)하면 취득가가 증여가액으로 바뀌어 차익이 사라집니다. 2025년부터 증여받은 주식을 1년 안에 팔면 증여자 취득가로 과세하므로 1년 이상 보유 후 매도하세요.`,
        saving: tax, savingNote: '증여 후 1년간 주가 변동 없음 가정',
        officer: '매도대금이 다시 증여자에게 돌아가면 증여 자체가 부인됩니다. 배우자 계좌에서 배우자가 운용하세요.',
        basis: '소득세법 제97조의2(2025.1.1 이후 증여분), 상증법 제53조' });
    }
    if (!mov.some((x) => x.category === 'isa')) push({ style: 'aggressive', area: '금융', priority: 30, risk: 'low',
      title: 'ISA 계좌로 금융소득 비과세 받기',
      body: '중개형 ISA는 손익통산 후 200만원(서민형 400만원)까지 비과세, 초과분은 9.9% 분리과세입니다. 의무가입 3년 후 연금계좌로 옮기면 추가 세액공제도 받습니다.',
      officer: '금융소득종합과세(연 2천만원 초과) 대상이 되기 쉬운 배당·이자 자산을 ISA로 옮기는 것이 효과적입니다.', basis: '조세특례제한법 제91조의18' });
    const hasPensionAcct = mov.some((x) => x.category === 'pension') || (state.pensions || []).some((p) => ['savings', 'irp', 'dc'].includes(p.kind));
    if (!hasPensionAcct) push({ style: 'aggressive', area: '연금', priority: 28, risk: 'low',
      title: '연금저축·IRP 세액공제(연 900만원 한도)',
      body: '연금저축 600만원 + IRP 합산 900만원까지 납입액의 13.2%(총급여 5,500만원 이하 16.5%)를 세액공제받습니다.',
      saving: 9e6 * 0.132, savingNote: '연 900만원 납입, 13.2% 가정',
      officer: '중도 해지하면 공제받은 세액을 기타소득세(16.5%)로 돌려내야 합니다. 노후자금으로만 쓰세요.', basis: '소득세법 제59조의3' });
    if (mov.some((x) => x.category === 'crypto')) push({ style: 'defensive', area: '금융', priority: 25,
      title: '가상자산 과세는 2029년 1월로 2년 연기',
      body: '2026.12.2 개정으로 가상자산 소득 과세가 2029.1.1부터 시행됩니다(250만원 공제 후 22%). 그 전까지 거래소별 취득가 기록을 보관해 두세요. 결손금은 3년 이월공제가 신설됐습니다.',
      officer: '과세 시행 전 보유분은 의제취득가액 규정이 적용될 예정이니 시행령을 확인하세요.', basis: '소득세법 제37조 ⑤(2026.12.2 개정)' });

    // A·종부세 2027
    const y27 = safe(() => AM.holding.annual(state, 2027), null);
    const y26 = safe(() => AM.holding.annual(state, 2026), null);
    if (y27 && y26) {
      const diff = y27.totalHH - y26.totalHH;
      if (Math.abs(diff) > 1e5) push({ style: 'defensive', area: '보유세', priority: diff > 0 ? 55 : 20, risk: 'low',
        title: `2027년 보유세 ${diff > 0 ? '증가' : '감소'} 예상 ${u.wonShort(Math.abs(diff))}`,
        body: `개정 종부세법(실거주 1주택 공제 14억, 비거주 12억, 세율 인상, 공정시장가액비율 70%) 반영 시 가구 보유세가 ${u.won(y26.totalHH)}에서 ${u.won(y27.totalHH)}으로 바뀝니다(공시가격 동결 가정).${diff > 0 ? ' 비거주 주택은 실거주 전환이나 2027.5.31 이전 매도를 검토하세요.' : ''}`,
        saving: null, savingNote: '',
        officer: '실거주 인정은 주민등록과 실제 거주가 함께 있어야 합니다. 취학·근무·질병·손주 돌봄 등 부득이한 사유는 최대 4년까지 거주로 인정됩니다.',
        basis: '종부세법 제8조(2026.12.2 개정)' });
      if (y26.jointAlt && y26.jointAlt.better) push({ style: 'aggressive', area: '보유세', priority: 57, risk: 'low',
        title: '공동명의 1주택 특례 신청이 유리',
        body: `부부 공동명의 1주택은 9월 16~30일 1주택자 특례를 신청하면 12억 공제와 고령자·장기보유 세액공제를 받을 수 있습니다. 올해 기준 ${u.won(y26.jointAlt.current)} → ${u.won(y26.jointAlt.total)}.`,
        saving: y26.jointAlt.current - y26.jointAlt.total, officer: '한 번 신청하면 다음 해에도 유지되니 매년 유불리를 다시 비교하세요.', basis: '종부세법 제10조의2' });
    }

    // 연금(퇴직연금·개인연금): 세액공제, 퇴직금 수령 방법, 수령 계획, 연금보험 비과세
    if (AM.pension) for (const x of safe(() => AM.pension.adviceItems(state, asOf, opts), [])) push(x);

    // 정렬: 우선순위 → 절감액
    out.sort((a, b) => (b.priority - a.priority) || ((b.saving || 0) - (a.saving || 0)));
    out.forEach((x, i) => { x.id = x.id || `adv_${i}`; });
    return {
      defensive: out.filter((x) => x.style === 'defensive'),
      aggressive: out.filter((x) => x.style === 'aggressive'),
      all: out,
    };
  }

  AM.advice = { generate };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
