/* 가족 관계 판정: 증여재산공제 구분(배우자/직계존속/직계비속/기타친족/타인), 세대생략 여부,
 * 동일인 합산 그룹(직계존속은 그 배우자를 동일인으로 봄), 1세대(가구) 구성. */
(function (AM) {
  'use strict';
  const u = AM.u;

  const REL = {
    self: { label: '본인', gen: 0 },
    spouse: { label: '배우자', gen: 0 },
    child: { label: '자녀', gen: -1 },
    childSpouse: { label: '며느리·사위', gen: -1 },
    grandchild: { label: '손자녀', gen: -2 },
    parent: { label: '부모', gen: 1 },
    parentInLaw: { label: '배우자의 부모', gen: 1 },
    grandparent: { label: '조부모', gen: 2 },
    sibling: { label: '형제자매', gen: 0 },
    other: { label: '타인', gen: null },
  };
  const BLOOD_LINE = ['self', 'parent', 'grandparent', 'child', 'grandchild'];

  function byId(members, id) { return (members || []).find((m) => m.id === id) || null; }
  function relLabel(r) { return (REL[r] || REL.other).label; }

  function areSpouses(a, b, members) {
    if (!a || !b || a.id === b.id) return false;
    if (a.spouseId === b.id || b.spouseId === a.id) return true;
    const pair = [a.relation, b.relation].sort().join('|');
    if (pair === 'self|spouse') return true;
    // 부모 두 명, 배우자의 부모 두 명, 조부모 두 명은 서로 배우자로 간주(같은 쪽 기준)
    if (a.relation === b.relation && ['parent', 'parentInLaw'].includes(a.relation)) {
      const same = (members || []).filter((m) => m.relation === a.relation);
      return same.length === 2;
    }
    if (a.relation === 'grandparent' && b.relation === 'grandparent' && (a.side || '') === (b.side || '')) {
      const same = (members || []).filter((m) => m.relation === 'grandparent' && (m.side || '') === (a.side || ''));
      return same.length === 2;
    }
    return false;
  }

  function isLineal(a, b) {
    const ra = a.relation, rb = b.relation;
    if (ra === 'other' || rb === 'other') return false;
    const ga = REL[ra].gen, gb = REL[rb].gen;
    if (ga === gb) return false;
    const has = (x, y) => (ra === x && rb === y) || (ra === y && rb === x);
    if (BLOOD_LINE.includes(ra) && BLOOD_LINE.includes(rb)) return true;
    if (has('sibling', 'parent') || has('sibling', 'grandparent')) return true;
    if (has('spouse', 'child') || has('spouse', 'grandchild') || has('spouse', 'parentInLaw')) return true;
    if (has('parentInLaw', 'child') || has('parentInLaw', 'grandchild')) return true;
    if (has('childSpouse', 'grandchild')) return true;
    return false;
  }

  /* donor → recipient 관계를 수증자 입장에서 분류.
   * 반환: { cat: 'spouse'|'ascendant'|'descendant'|'otherRelative'|'none', genGap, genSkip } */
  function kinship(donor, recipient, members) {
    if (!donor || !recipient) return { cat: 'none', genGap: 0, genSkip: false };
    if (areSpouses(donor, recipient, members)) return { cat: 'spouse', genGap: 0, genSkip: false };
    if (isLineal(donor, recipient)) {
      const gap = REL[donor.relation].gen - REL[recipient.relation].gen;
      if (gap > 0) return { cat: 'ascendant', genGap: gap, genSkip: gap >= 2 };
      return { cat: 'descendant', genGap: gap, genSkip: false };
    }
    if (donor.relation === 'other' || recipient.relation === 'other') return { cat: 'none', genGap: 0, genSkip: false };
    const pair = [donor.relation, recipient.relation].sort().join('|');
    if (pair === 'parentInLaw|sibling') return { cat: 'none', genGap: 0, genSkip: false }; // 사돈
    return { cat: 'otherRelative', genGap: 0, genSkip: false };
  }

  // 증여 1건의 관계(수동 지정 우선)
  function giftRelation(gift, members) {
    const donor = byId(members, gift.donorId);
    const rec = byId(members, gift.recipientId);
    const k = kinship(donor, rec, members);
    if (gift.relationOverride) {
      k.cat = gift.relationOverride;
      if (k.cat !== 'ascendant') k.genSkip = false;
    }
    if (gift.genSkipOverride === true || gift.genSkipOverride === false) k.genSkip = gift.genSkipOverride;
    return k;
  }

  // 동일인 합산 그룹 키: 직계존속이 증여한 경우 그 배우자와 같은 그룹
  function donorGroupKey(gift, members) {
    const donor = byId(members, gift.donorId);
    if (!donor) return 'name:' + (gift.donorName || '?');
    const k = giftRelation(gift, members);
    if (k.cat === 'ascendant') {
      const sp = (members || []).find((m) => m.id !== donor.id && areSpouses(donor, m, members));
      if (sp) return 'couple:' + [donor.id, sp.id].sort().join('+');
    }
    return 'p:' + donor.id;
  }

  function isMinor(member, at) { return !!(member && member.birth && u.age(member.birth, at) < 19); }
  function defaultHousehold(rel) { return ['self', 'spouse'].includes(rel); }
  function inHousehold(m, at) {
    if (m.household === true || m.household === false) return m.household;
    if (defaultHousehold(m.relation)) return true;
    return m.relation === 'child' && isMinor(m, at || u.today());
  }
  function household(members, at) { return (members || []).filter((m) => inHousehold(m, at)); }

  // 피상속인 기준 상속인(민법 순위) 추정: 배우자 + 직계비속, 없으면 직계존속, 그다음 형제자매
  function heirsOf(decedent, members) {
    if (!decedent) return [];
    const others = members.filter((m) => m.id !== decedent.id && m.alive !== false);
    const spouse = others.find((m) => areSpouses(decedent, m, members));
    const desc = others.filter((m) => { const k = kinship(decedent, m, members); return k.cat === 'ascendant' && k.genGap === 1; });
    // 손자녀는 자녀(부모)가 사망한 경우만 대습상속인
    const asc = others.filter((m) => { const k = kinship(decedent, m, members); return k.cat === 'descendant'; });
    const sib = others.filter((m) => (decedent.relation === 'self' && m.relation === 'sibling') || (decedent.relation === 'sibling' && m.relation === 'self'));
    let blood = desc.length ? desc : (asc.length ? asc : (spouse ? [] : sib));
    return (spouse ? [spouse] : []).concat(blood);
  }

  AM.family = { REL, byId, relLabel, areSpouses, isLineal, kinship, giftRelation, donorGroupKey, isMinor, inHousehold, household, heirsOf };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
