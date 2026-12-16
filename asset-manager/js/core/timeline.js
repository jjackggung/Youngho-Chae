/* 일정: 자산별 주요 날짜, 증여·상속 신고기한, 공제 회복일, 세금 달력, 세법 시행일을 한 줄로 모은다. */
(function (AM) {
  'use strict';
  const u = AM.u, F = AM.family, P = AM.property;

  const KIND = {
    deadline: { label: '신고·납부기한', tone: 'critical' },
    tax: { label: '세금 유불리', tone: 'good' },
    rule: { label: '거래 규제', tone: 'warning' },
    calendar: { label: '세금 달력', tone: 'neutral' },
    law: { label: '세법 시행', tone: 'info' },
    gift: { label: '증여 공제', tone: 'good' },
    plan: { label: '내 계획', tone: 'neutral' },
    pension: { label: '연금', tone: 'good' },
  };

  function safe(fn, fb) { try { return fn(); } catch (e) { return fb; } }

  function build(state, asOf, opts) {
    opts = opts || {};
    const horizon = opts.until || u.addYears(asOf, opts.years || 5);
    const ev = [];
    const add = (date, title, kind, extra) => {
      if (!u.valid(date) || u.cmp(date, asOf) < 0 || u.cmp(date, horizon) > 0) return;
      ev.push(Object.assign({ date, title, kind }, extra || {}));
    };
    const members = state.members || [];
    const nm = (id) => { const m = F.byId(members, id); return m ? (m.name || F.relLabel(m.relation)) : '—'; };

    // 부동산 주요 날짜
    for (const re of state.realEstates || []) {
      if (!P.ownedAt(re, asOf) && !(u.valid(re.acqDate) && u.cmp(re.acqDate, asOf) > 0)) continue;
      for (const m of safe(() => P.milestones(re, state, asOf), [])) if (!m.scanOnly) add(m.date, m.label, m.kind, { refType: 're', refId: re.id, asset: re.name });
      if (re.plan && u.valid(re.plan.sellDate)) add(re.plan.sellDate, '매도 계획일', 'plan', { refType: 're', refId: re.id, asset: re.name });
      const rd = re.redev || {};
      const stage = { union: '조합설립인가', project: '사업시행인가', disposition: '관리처분인가', construction: '착공', completion: '준공', transfer: '이전고시' };
      for (const k of Object.keys(stage)) if (u.valid(rd[k]) && u.cmp(rd[k], asOf) > 0) add(rd[k], `${stage[k]}(예정)`, 'plan', { refType: 're', refId: re.id, asset: re.name });
    }

    // 증여: 신고기한·공제 회복
    const calc = safe(() => AM.gift.computeAll(state), { byGift: {} });
    for (const g of state.gifts || []) {
      const r = calc.byGift[g.id]; if (!r) continue;
      if (g.reported !== true) add(r.dueDate, `${nm(g.donorId)} → ${nm(g.recipientId)} 증여세 신고기한`, 'deadline', { refType: 'gift', refId: g.id });
      if (u.cmp(g.date, asOf) > 0) add(g.date, `${nm(g.donorId)} → ${nm(g.recipientId)} 증여 계획`, 'plan', { refType: 'gift', refId: g.id });
      if (r.deductionNew > 0) add(r.dropOut, `${nm(g.recipientId)} 증여공제 ${u.wonShort(r.deductionNew)} 회복(${u.korDate(g.date)} 증여분 10년 경과)`, 'gift', { refType: 'gift', refId: g.id });
      else add(r.dropOut, `${nm(g.donorId)}→${nm(g.recipientId)} ${u.korDate(g.date)} 증여 합산기간 종료`, 'gift', { refType: 'gift', refId: g.id });
    }
    // 미성년 → 성년(공제 2천만 → 5천만)
    for (const m of members) if (m.birth && F.isMinor(m, asOf) && ['child', 'grandchild'].includes(m.relation)) add(u.addYears(m.birth, 19), `${m.name || '자녀'} 성년 — 직계존속 증여공제 한도 5천만원`, 'gift', { refType: 'member', refId: m.id });

    // 상속 시나리오
    for (const sc of state.scenarios || []) {
      if (!u.valid(sc.date)) continue;
      const r = safe(() => AM.inherit.compute(state, sc, asOf), null);
      add(sc.date, `[가정] ${nm(sc.decedentId)} 상속개시`, 'plan', { refType: 'scenario', refId: sc.id });
      if (r) {
        add(r.dueDate, `[가정] 상속세 신고기한`, 'deadline', { refType: 'scenario', refId: sc.id });
        for (const p of r.prior || []) if (p.included) add(p.exitDate, `[가정] ${u.korDate(p.date)} 증여분 상속 합산 제외 시작`, 'gift', { refType: 'scenario', refId: sc.id });
      }
    }

    // 임대차·부채 만기
    for (const l of state.liabilities || []) if (u.valid(l.maturity)) add(l.maturity, `${l.name || '대출'} 만기`, 'calendar', { refType: 'liability', refId: l.id });
    for (const m of state.movables || []) if (u.valid(m.maturity)) add(m.maturity, `${m.name || '금융상품'} 만기`, 'calendar', { refType: 'movable', refId: m.id });

    // 세금 달력(매년 반복)
    const hasHouse = (state.realEstates || []).some((re) => P.ownedAt(re, asOf));
    const hasStock = (state.movables || []).some((m) => ['stock_us', 'stock_kr'].includes(m.category));
    for (let y = u.year(asOf); y <= u.year(horizon); y++) {
      if (hasHouse) {
        add(`${y}-05-31`, '보유세 과세기준일 전날(6/1 소유자에게 1년치 부과)', 'calendar');
        add(`${y}-07-31`, '재산세 1기분 납부기한(주택 1/2, 건축물)', 'calendar');
        add(`${y}-09-30`, '재산세 2기분 납부기한(주택 1/2, 토지) · 종부세 공동명의 1주택 특례 신청기한', 'calendar');
        add(`${y}-12-15`, '종합부동산세 납부기한', 'calendar');
      }
      add(`${y}-05-31`, '종합소득세·해외주식 양도세 확정신고 기한', 'calendar');
    }
    if (hasStock) add(u.endOfMonth(`${u.year(asOf)}-12-01`), '해외주식 손익통산 기준일(연말 매도 시 결제일 확인)', 'calendar');

    // 연금: 연말 납입 마감, 수령 가능일, 퇴직, 연금보험 10년, 세율 변경 나이
    if (AM.pension) for (const e of safe(() => AM.pension.events(state, asOf, opts), [])) add(e.date, e.title, 'pension', { refType: 'pension', refId: e.refId, asset: e.asset });

    // 세법 시행일
    const law = [
      ['2027-01-01', '다주택 중과 완화(2027: +5%p/+10%p) · 종부세 개편(실거주 14억) 시행'],
      ['2027-06-01', '개편 종부세 첫 과세기준일'],
      ['2027-12-31', '다주택 중과 완화 1단계(+5%p/+10%p) 마지막 양도일 · 현행 1주택 장특공 마지막 해'],
      ['2028-01-01', '1주택 장특공 거주 중심 개편 · 저PBR 상장주식 평가특례 · 중과 +10/15%p'],
      ['2029-01-01', '가상자산 소득 과세 시행 · 1주택 장특공 거주 8%(최대 80%) · 중과 원래대로(+20/30%p)'],
    ];
    for (const [d, t] of law) add(d, t, 'law', { refType: 'law' });
    const lpEnd = '2026-12-31';
    add(lpEnd, '서울·경기 12곳 토지거래허가구역 지정 만료(연장 여부 확인)', 'law', { refType: 'law' });

    ev.sort((a, b) => u.cmp(a.date, b.date) || a.title.localeCompare(b.title));
    // 같은 날 같은 제목 중복 제거
    const seen = new Set();
    return ev.filter((e) => { const k = e.date + '|' + e.title + '|' + (e.refId || ''); if (seen.has(k)) return false; seen.add(k); return true; });
  }

  AM.timeline = { build, KIND };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
