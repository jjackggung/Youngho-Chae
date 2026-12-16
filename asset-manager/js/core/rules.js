/* 세법 규칙표 (기준일 2026-12-15 검증).
 * - 모든 계산은 이 파일의 숫자만 읽는다. 세법이 바뀌면 이 파일만 고치면 된다.
 * - 기간이 있는 규칙은 {from,to} 테이블로 두고 거래일(양도일·증여일·상속개시일·과세기준일)로 고른다.
 * - status: current(현행) | passed(국회 통과, 시행 전) | proposed(정부안·발의, 미확정) | discussed(논의 단계)
 */
(function (AM) {
  'use strict';

  const R = {};

  R.meta = {
    verifiedAt: '2026-12-15',
    label: '2026년 12월 15일 기준',
    staleAfterDays: 120,
    note: '2026.12.2 국회 본회의 통과 세법(종부세법·소득세법·상증세법 등)을 반영. 공포문·시행령으로 세부 요건을 다시 확인하세요.',
  };

  // ---------------- 세율표 ----------------
  R.brackets = {
    // 종합·양도소득세 기본세율 (2023년 이후 양도분)
    income: [
      [14e6, 0.06, 0], [50e6, 0.15, 1.26e6], [88e6, 0.24, 5.76e6], [150e6, 0.35, 15.44e6],
      [300e6, 0.38, 19.94e6], [500e6, 0.40, 25.94e6], [1e9, 0.42, 35.94e6], [Infinity, 0.45, 65.94e6],
    ],
    // 상속세·증여세 (상증법 제26조, 제56조) — 2000년 이후 동일
    giftInherit: [
      [1e8, 0.10, 0], [5e8, 0.20, 1e7], [1e9, 0.30, 6e7], [3e9, 0.40, 1.6e8], [Infinity, 0.50, 4.6e8],
    ],
  };

  // ---------------- 증여세 ----------------
  R.gift = {
    // 증여재산공제 (상증법 제53조) — 수증자 기준, 10년 합계 한도
    deduction: { spouse: 6e8, ascendant: 5e7, ascendantMinor: 2e7, descendant: 5e7, otherRelative: 1e7, none: 0 },
    deductionLabel: { spouse: '배우자', ascendant: '직계존속→자녀', descendant: '직계비속→부모', otherRelative: '기타친족', none: '타인' },
    marriageBirth: { amount: 1e8, from: '2024-01-01', windowYears: 2 }, // 혼인·출산 증여재산공제 (제53조의2)
    aggregateYears: 10, // 동일인(직계존속은 그 배우자 포함) 10년 합산 (제47조②)
    aggregateMin: 1e7,
    filingMonths: 3, // 증여일이 속하는 달의 말일부터 3개월
    reportCredit: 0.03,
    minTaxBase: 5e5, // 과세최저한 50만원
    genSkip: { rate: 0.3, minorLarge: 0.4, minorLargeThreshold: 2e9 }, // 세대생략 할증
    carryoverYears: (giftDate) => (giftDate && AM.u.onOrAfter(giftDate, '2023-01-01') ? 10 : 5), // 부동산 이월과세 기간
    stockCarryoverYears: 1, // 2025.1.1 이후 증여받은 주식 1년 내 양도 시 증여자 취득가 (소득세법 97조의2)
    lowPriceSafe: { ratio: 0.3, amount: 3e8 }, // 특수관계인 저가·고가 양수도: 시가와 차이 30% 또는 3억 이상이면 증여 과세
    loanRate: 0.046, // 적정이자율 (가족 간 금전대여)
  };

  // ---------------- 상속세 ----------------
  R.inherit = {
    basic: 2e8, child: 5e7, minorPerYear: 1e7, minorAge: 19, elder: 5e7, elderAge: 65,
    disabledPerYear: 1e7, lumpSum: 5e8,
    spouseMin: 5e8, spouseMax: 3e9,
    financial: { full: 2e7, flatUntil: 1e8, rate: 0.2, max: 2e8 },
    cohabitMax: 6e8,
    funeral: { min: 5e6, max: 1e7, charnel: 5e6 },
    priorGiftYears: { heir: 10, nonHeir: 5 },
    presumedDisposal: [{ years: 1, amount: 2e8 }, { years: 2, amount: 5e8 }], // 용도 불분명 처분재산 추정
    filingMonths: 6, reportCredit: 0.03, installmentYears: 10, installmentMin: 2e7,
    appraisalFeeMax: 5e6,
    minTaxBase: 5e5,
    shortReinherit: [0.1, 0.9], // 단기재상속: 1년 이내 100%, 매년 10%p 감소
  };

  // ---------------- 양도소득세 ----------------
  R.transfer = {
    basicDeduction: 2.5e6,
    oneHouseExemptPrice: 1.2e9, // 1세대1주택 고가주택 기준 (실지거래가 합계)
    localRate: 0.1, // 지방소득세
    filingMonths: 2, // 예정신고: 양도일이 속하는 달의 말일부터 2개월
    residenceRuleFrom: '2017-08-03', // 이후 조정대상지역 취득분은 2년 거주 요건
    tempTwoHouseYears: 3, // 일시적 2주택 처분기한
    houseCountMembershipFrom: '2021-01-01', // 이후 취득 입주권·분양권은 주택 수 포함
    shortTerm: {
      house: [{ maxYears: 1, rate: 0.7 }, { maxYears: 2, rate: 0.6 }],
      membership: [{ maxYears: 1, rate: 0.7 }, { maxYears: 2, rate: 0.6 }],
      presale: [{ maxYears: 1, rate: 0.7 }, { maxYears: Infinity, rate: 0.6 }],
      other: [{ maxYears: 1, rate: 0.5 }, { maxYears: 2, rate: 0.4 }],
    },
    // 조정대상지역 다주택 중과 가산세율 (주택 양도일 기준)
    surcharge: [
      { from: '2018-04-01', to: '2022-05-09', two: 0.2, three: 0.3, status: 'current', label: '중과 시행' },
      { from: '2022-05-10', to: '2026-05-09', two: 0, three: 0, status: 'current', label: '한시 배제(유예)' },
      { from: '2026-05-10', to: '2026-12-31', two: 0.2, three: 0.3, status: 'current', label: '유예 종료 후 중과',
        retro: { two: 0.05, three: 0.10, note: '2026.5.10~12.31 양도분도 2027년 이후 신고 시 2027년 완화세율 적용(부칙) 보도 — 공포문 확인 필요' } },
      { from: '2027-01-01', to: '2027-12-31', two: 0.05, three: 0.10, status: 'passed', label: '한시 완화(2027)' },
      { from: '2028-01-01', to: '2028-12-31', two: 0.10, three: 0.15, status: 'passed', label: '한시 완화(2028)' },
      { from: '2029-01-01', to: null, two: 0.2, three: 0.3, status: 'passed', label: '원래 중과세율 복귀' },
    ],
    surchargeContractGrace: { contractBy: '2026-05-09', oldZoneMonths: 4, newZoneMonths: 6, newZoneLast: '2026-11-09' },
    ltGeneral: { minYears: 3, perYear: 0.02, max: 0.30 }, // 장기보유특별공제 표1
    // 1세대1주택 장기보유특별공제 표2 (2년 이상 거주 필요)
    ltOneHouse: [
      { from: null, to: '2027-12-31', holdPerYear: 0.04, holdMax: 0.40, resPerYear: 0.04, resMax: 0.40, resTwoYears: 0.08, cap: null, status: 'current', label: '현행(보유 4%+거주 4%)' },
      { from: '2028-01-01', to: '2028-12-31', holdPerYear: 0.02, holdMax: 0.20, resPerYear: 0.06, resMax: 0.60, resTwoYears: 0.12, cap: 2e9, status: 'passed', label: '2028 과도기(보유 2%+거주 6%, 한도 20억)' },
      { from: '2029-01-01', to: null, holdPerYear: 0, holdMax: 0, resPerYear: 0.08, resMax: 0.80, resTwoYears: 0.16, cap: 1e9, status: 'passed', label: '2029~ 거주 중심(거주 8%, 한도 10억)' },
    ],
    // 미확정: 10년 이상 거주 1주택(양도가 30억 이하) 기본공제 2,500만원 — 정부안
    pendingBasicDeduction: { from: '2027-01-01', amount: 2.5e7, minResidenceYears: 10, maxPrice: 3e9, status: 'proposed' },
  };

  // ---------------- 보유세 ----------------
  R.holding = {
    property: { // 재산세(주택)
      fmr: 0.6,
      fmrOneHouse: [[3e8, 0.43], [6e8, 0.44], [Infinity, 0.45]], // 1세대1주택 특례(2026년 유지)
      brackets: [[6e7, 0.001, 0], [1.5e8, 0.0015, 3e4], [3e8, 0.0025, 1.8e5], [Infinity, 0.004, 6.3e5]],
      bracketsOneHouse: [[6e7, 0.0005, 0], [1.5e8, 0.001, 3e4], [3e8, 0.002, 1.8e5], [Infinity, 0.0035, 6.3e5]],
      oneHouseSpecialMax: 9e8, // 특례세율: 공시가 9억 이하 1세대1주택
      cityRate: 0.0014, eduRate: 0.2,
    },
    // 종합부동산세(주택분) — 과세연도(6월 1일 기준)별
    comp: [
      {
        from: null, to: '2026-12-31', year: 2026, status: 'current', fmr: 0.6,
        deduct: 9e8, oneHouse: 12e8, oneHouseResident: 12e8, cutoffNonResident: null,
        jointResidentPerPerson: 9e8, jointNonResidentTotal: null,
        rates2: [[3e8, 0.005], [6e8, 0.007], [12e8, 0.010], [25e8, 0.013], [50e8, 0.015], [94e8, 0.020], [Infinity, 0.027]],
        rates3: [[3e8, 0.005], [6e8, 0.007], [12e8, 0.010], [25e8, 0.020], [50e8, 0.030], [94e8, 0.040], [Infinity, 0.050]],
        label: '2026년 과세분(현행)',
      },
      {
        from: '2027-01-01', to: null, year: 2027, status: 'passed', fmr: 0.7,
        deduct: 9e8, oneHouse: 12e8, oneHouseResident: 14e8, cutoffNonResident: 14e8,
        jointResidentPerPerson: 9e8, jointNonResidentTotal: 12e8,
        rates2: [[3e8, 0.005], [6e8, 0.007], [12e8, 0.013], [25e8, 0.015], [50e8, 0.020], [94e8, 0.027], [Infinity, 0.035]],
        rates3: [[3e8, 0.005], [6e8, 0.007], [12e8, 0.013], [25e8, 0.020], [50e8, 0.030], [94e8, 0.040], [Infinity, 0.050]],
        label: '2027년 과세분(개정, 2028년부터 주택 수 구분 없는 단일세율로 전환 — 세부 확인 필요)',
      },
    ],
    elderCredit: [[70, 0.4], [65, 0.3], [60, 0.2]],
    longHoldCredit: [[15, 0.5], [10, 0.4], [5, 0.2]],
    creditMax: 0.8,
    ruralRate: 0.2, // 농어촌특별세(종부세의 20%)
    burdenCap: 1.5,
    residentException: '1년 이상 거주 후 취학·근무·질병·손주 돌봄 등 부득이한 사유로 이사한 경우 최대 4년 실거주 인정(2027년~)',
  };

  // ---------------- 취득세 ----------------
  R.acquisition = {
    houseBase(price) { // 유상 주택 1~3%
      if (price <= 6e8) return 0.01;
      if (price <= 9e8) return Math.round(((price / 1e8) * (2 / 3) - 3) * 100) / 10000;
      return 0.03;
    },
    heavy: { adjusted: { 2: 0.08, 3: 0.12 }, normal: { 3: 0.08, 4: 0.12 } },
    gift: 0.035, giftHeavy: 0.12, giftHeavyMinOfficial: 3e8,
    inherit: 0.028, inheritNoHouse: 0.008, other: 0.04,
  };

  // ---------------- 도시정비법 (재건축·재개발) ----------------
  R.redevelopment = {
    // 투기과열지구: 재건축은 조합설립인가 후, 재개발은 관리처분계획인가 후 양수인은 조합원 불가 (제39조②)
    exceptionOwnYears: 10, exceptionResideYears: 5, // 1세대1주택 10년 소유·5년 거주
    delayYears: 3, // 사업 지연 예외(조합설립→사업시행 3년, 사업시행→착공 3년, 착공→준공 3년) + 3년 이상 소유
    reWinYears: 5, // 관리처분 분양대상자 재당첨 제한(투기과열지구)
    stages: [
      ['none', '해당 없음'], ['safety', '안전진단 통과'], ['zone', '정비구역 지정'], ['committee', '추진위 승인'],
      ['union', '조합설립인가'], ['project', '사업시행인가'], ['disposition', '관리처분계획인가'],
      ['relocation', '이주·철거'], ['construction', '착공'], ['completion', '준공'], ['transfer', '이전고시(등기)'],
    ],
  };

  // ---------------- 연금(퇴직연금·개인연금) ----------------
  R.pension = {
    // 연금계좌 세액공제 (소득세법 제59조의3) — 2023년 납입분부터 같은 한도
    credit: {
      savingsLimit: 6e6, // 연금저축 연 600만원
      totalLimit: 9e6, // 연금저축 + 퇴직연금계좌(IRP·DC 개인부담금) 합계 900만원
      isaRate: 0.1, isaMax: 3e6, // ISA 만기 자금을 연금계좌로 옮기면 옮긴 금액의 10%(최대 300만원) 한도 추가
      high: 0.15, low: 0.12, // 공제율(지방소득세 10% 별도 → 16.5%·13.2%)
      wageCut: 5.5e7, // 근로소득만 있으면 총급여 5,500만원 이하 15%
      globalCut: 4.5e7, // 그 밖에는 종합소득금액 4,500만원 이하 15%
      // 정부안(2026.8.3 세제개편안): 청년(만 15~34세, 병역 최대 6년 가산) 퇴직연금계좌 납입분 공제율 15% 일원화 — 국회 통과 확인 전
      youth: { from: '2027-01-01', rate: 0.15, minAge: 15, maxAge: 34, militaryMax: 6, status: 'proposed' },
    },
    local: 0.1, // 지방소득세
    // 연금수령 요건 (소득세법 시행령 제40조의2): 55세 이후, 가입 5년 경과(이연퇴직소득이 있으면 제외), 연금수령한도 이내
    minAge: 55, minJoinYears: 5,
    limitFactor: 1.2, limitFreeYear: 11, // 한도 = 평가액 ÷ (11 − 연금수령연차) × 120%, 11년차부터 한도 없음
    oldAccountBefore: '2013-03-01', oldAccountBase: 6, // 2013.3.1 전 가입 계좌는 6년차부터 셈
    // 연금소득 원천징수세율 (소득세법 제129조): 나이별, 종신계약이면 둘 중 낮은 세율
    ageRates: [[80, 0.03], [70, 0.04], [0, 0.05]],
    lifetime: [
      { from: null, to: '2025-12-31', rate: 0.04, status: 'current' },
      { from: '2026-01-01', to: null, rate: 0.03, status: 'current', label: '종신계약 4%→3%(2026.1.1 이후 수령분)' },
    ],
    separateLimit: 1.5e7, // 사적연금(세액공제 원금·운용수익) 연 1,500만원 이하 분리과세 (2024~)
    overRate: 0.15, // 1,500만원 초과 시 전액 15% 분리과세 또는 종합과세 선택
    otherRate: 0.15, // 연금외수령(중도 인출·한도 초과) 기타소득세 15%
    // 이연퇴직소득을 연금으로 받을 때 퇴직소득세 원천징수 비율 (연금 실제 수령연차 기준)
    retireRatio: [
      { from: null, to: '2025-12-31', steps: [[10, 0.7], [Infinity, 0.6]], status: 'current' },
      { from: '2026-01-01', to: null, steps: [[10, 0.7], [20, 0.6], [Infinity, 0.5]], status: 'current', label: '20년 초과 수령분 50%(2026.1.1 이후 수령분)' },
    ],
    // 퇴직소득세 (소득세법 제48조·제55조, 2023.1.1 이후 퇴직): [근속연수 이하, 기본, 1년당, 기준연수]
    serviceDeduction: [[5, 0, 1e6, 0], [10, 5e6, 2e6, 5], [20, 1.5e7, 2.5e6, 10], [Infinity, 4e7, 3e6, 20]],
    // 환산급여공제: [환산급여 이하, 기본, 초과분 비율, 기준금액]
    convertedDeduction: [[8e6, 0, 1, 0], [7e7, 8e6, 0.6, 8e6], [1e8, 4.52e7, 0.55, 7e7], [3e8, 6.17e7, 0.45, 1e8], [Infinity, 1.517e8, 0.35, 3e8]],
    // 연금보험(저축성보험) 이자 비과세 (소득세법 시행령 제25조) — 2017.4.1 이후 계약 기준
    insurance: { keepYears: 10, lumpMax: 1e8, oldLumpMax: 2e8, monthlyMax: 1.5e6, monthlyPayYears: 5, lifetimeStartAge: 55, rulesFrom: '2017-04-01', interestRate: 0.154 },
    lifeExpectancy: 90, // 종신형 수령기간을 셀 때 쓰는 가정
    health: '연금저축·IRP·퇴직연금에서 받는 연금은 현재 건강보험료 부과 소득에 들어가지 않습니다. 국민연금 등 공적연금은 피부양자 소득 기준(연 2,000만원)과 지역보험료에 반영됩니다.',
  };

  // ---------------- 변경 예정·논의 중 세법 ----------------
  R.pending = [
    { id: 'jb27', area: '보유세', status: 'passed', effective: '2027-01-01', title: '1세대1주택 종부세 실거주 공제 14억',
      summary: '실거주 1주택 기본공제 12억→14억, 비거주 1주택 12억 유지(공시가 14억 이하는 비과세). 실거주 부부 공동명의 1인당 9억(합계 18억), 비거주 공동명의 합산 12억.',
      source: 'fn-jb' },
    { id: 'jbRate', area: '보유세', status: 'passed', effective: '2027-01-01', title: '종부세 세율 인상·공정시장가액비율 70%',
      summary: '과세표준 6~12억 1.0→1.3%, 12~25억 1.3→1.5%(1·2주택) 등 인상. 공정시장가액비율 60→70%(2027). 2028년부터 주택 수 구분 없는 단일 세율, 다주택 중과세율 폐지. 세부담상한 150% 유지.',
      source: 'jkn-jb' },
    { id: 'surRelief', area: '양도세', status: 'passed', effective: '2027-01-01', title: '다주택 양도세 중과 한시 완화',
      summary: '조정대상지역 2주택 +20%p→2027년 +5%p·2028년 +10%p, 3주택 이상 +30%p→+10%p·+15%p. 2029년 원래대로. 2026.5.10~12.31 양도분 소급 적용(2027년 이후 신고 시) 보도.',
      source: 'hk-tax' },
    { id: 'ltd28', area: '양도세', status: 'passed', effective: '2028-01-01', title: '1주택 장기보유특별공제 거주 중심 전환',
      summary: '2027년 양도분까지 현행(보유 4%+거주 4%, 최대 80%). 2028년 보유 2%(최대 20%)+거주 6%(최대 60%), 공제액 한도 20억. 2029년~ 거주 8%(최대 80%)만, 한도 10억.',
      source: 'kair-ltd' },
    { id: 'crypto29', area: '금융', status: 'passed', effective: '2029-01-01', title: '가상자산 과세 2년 유예',
      summary: '가상자산 소득(기본공제 250만원 초과분 22%) 과세 시행일 2027.1.1→2029.1.1. 결손금 3년 이월공제 신설.',
      source: 'news1-crypto' },
    { id: 'pbr28', area: '상속·증여', status: 'passed', effective: '2028-01-01', title: '저PBR 상장주식 평가 특례(주가 누르기 방지)',
      summary: 'PBR 0.8 미만 상장주식은 보충적 평가방법으로 재평가(상속 6개월·증여 3개월 내 재신고). 당초 2027.4.1→2028.1.1로 연기. 가업상속공제 대상 정비.',
      source: 'ntn-pbr' },
    { id: 'basic2500', area: '양도세', status: 'proposed', effective: '2027-01-01', title: '10년 거주 1주택 양도 기본공제 2,500만원',
      summary: '10년 이상 거주한 1세대1주택(양도가액 30억 이하) 양도소득 기본공제 250만→2,500만원(부부 각각). 정부안 — 최종 통과 여부 확인 필요.',
      source: 'bizwatch' },
    { id: 'nonbiz', area: '양도세', status: 'proposed', effective: '2027-01-01', title: '비사업용 토지 중과 강화',
      summary: '비사업용 토지 양도 중과세율 +10%p 추가 인상안(정부안). 확정 여부 확인 필요.',
      source: 'pwc-2026' },
    { id: 'heritage', area: '상속·증여', status: 'discussed', effective: '2028-01-01', title: '유산취득세 전환',
      summary: '상속인별 취득분 기준 과세로 전환하는 정부 방안(목표 2028). 국회 미처리.',
      source: 'eroun' },
    { id: 'lumpUp', area: '상속·증여', status: 'discussed', effective: null, title: '상속세 일괄공제·배우자공제 상향',
      summary: '일괄공제 5억→8억·10억, 배우자공제 최저 5억→7억·10억 등 의원 발의. 2024년 자녀공제 5억 정부안은 부결. 현재는 현행 유지.',
      source: 'eroun' },
    { id: 'irpYouth', area: '연금', status: 'proposed', effective: '2027-01-01', title: '청년 IRP 세액공제율 15% 일원화',
      summary: '만 15~34세(병역 최대 6년 가산) 청년이 퇴직연금계좌(IRP·DC 개인부담)에 낸 돈은 소득과 관계없이 15%(지방세 포함 16.5%) 세액공제. 2027년 납입분부터. 2026.8.3 정부안 — 12.2 본회의 통과 법안에 들어갔는지 확인되지 않아 \'미확정 세법도 반영\'을 켰을 때만 계산합니다.',
      source: 'korea-taxreform26' },
    { id: 'retireFund', area: '연금', status: 'discussed', effective: '2028-01-01', title: '퇴직연금 의무화(사외적립)·기금형 퇴직연금',
      summary: '정부 퇴직연금 기능강화 방안(2026.10.29): 2028년 100인 이상, 2029년 10~99인, 2030년 10인 미만 사업장 퇴직급여 사외적립 의무화와 기금형 퇴직연금 확대. 근로자퇴직급여보장법 개정안 국회 심사 중. 세금 계산 방식은 바뀌지 않습니다.',
      source: 'lawtimes-retire' },
    { id: 'thz', area: '부동산 규제', status: 'discussed', effective: '2027-01-01', title: '토지거래허가구역(서울 전역·경기 12곳) 기한 만료',
      summary: '2026.12.31 지정 기한 만료 예정 — 연장 여부 발표를 확인하세요. 동탄·기흥·구리는 2027.12.31까지.',
      source: 'mediapen-thz' },
  ];

  R.statusLabel = { current: '현행', passed: '국회 통과', proposed: '정부안·미확정', discussed: '논의 중' };

  // ---------------- 참고자료 ----------------
  R.sources = {
    'nts-home': { t: '국세청 홈택스 — 상속·증여세, 양도소득세 모의계산', u: 'https://www.hometax.go.kr', kind: '공식' },
    'nts-guide': { t: '국세청 발간책자 — 세금절약 가이드 Ⅰ·Ⅱ, 상속·증여 세금상식', u: 'https://www.nts.go.kr', kind: '공식' },
    'nts-law': { t: '국세법령정보시스템 — 예규·판례·질의회신', u: 'https://taxlaw.nts.go.kr', kind: '공식' },
    'law': { t: '국가법령정보센터 — 상증법·소득세법·종부세법·지방세법·도시정비법 원문', u: 'https://www.law.go.kr', kind: '공식' },
    'mofe-2026': { t: '재정경제부 — 2026년 세제개편안 한눈에 보기', u: 'https://mofe.go.kr/2026/taxlaw.do', kind: '공식' },
    'assembly': { t: '국회 의안정보시스템 — 세법 개정안 심사·의결 현황', u: 'https://likms.assembly.go.kr/bill', kind: '공식' },
    'reb-rone': { t: '한국부동산원 R-ONE 부동산통계정보 — 주간·월간 가격지수', u: 'https://www.reb.or.kr/r-one', kind: '공식' },
    'realty': { t: '부동산공시가격알리미 — 공동주택·개별주택 공시가격', u: 'https://www.realtyprice.kr', kind: '공식' },
    'rt': { t: '국토교통부 실거래가 공개시스템', u: 'https://rt.molit.go.kr', kind: '공식' },
    'datago': { t: '공공데이터포털 — 한국부동산원·국토부 실거래가 API 활용신청', u: 'https://www.data.go.kr', kind: '공식' },
    'wetax': { t: '위택스 — 취득세·재산세 신고·조회', u: 'https://www.wetax.go.kr', kind: '공식' },
    'gov24': { t: '정부24 — 안심상속 원스톱서비스(사망자 재산조회)', u: 'https://www.gov.kr', kind: '공식' },
    'fine': { t: '금융감독원 파인 — 상속인 금융거래조회·내 계좌 한눈에', u: 'https://fine.fss.or.kr', kind: '공식' },
    'seoul-cleanup': { t: '서울시 정비사업 정보몽땅 — 조합 단계·일정 확인', u: 'https://cleanup.seoul.go.kr', kind: '공식' },
    'molit': { t: '국토교통부 보도자료 — 규제지역(조정대상·투기과열·토지거래허가) 지정', u: 'https://www.molit.go.kr', kind: '공식' },
    'pwc-2026': { t: '삼일PwC Tax News Flash — 2026년 세제개편안 요약', u: 'https://www.pwc.com/kr/ko/insights/tax-news-flash/samilpwc_tax-news-flash_260803_kr.pdf', kind: '전문가' },
    'fn-jb': { t: '파이낸셜뉴스(2026.12.2) — 실거주 1주택자 종부세 14억까지 면제, 종부세법 개정안 국회 통과', u: 'https://www.fnnews.com/news/202612022130578940', kind: '보도' },
    'jkn-jb': { t: '재경일보 — 종부세율 2027년 인상, 2028년 주택 수 구분 폐지', u: 'https://news.jkn.co.kr/post/1165620', kind: '보도' },
    'hk-tax': { t: '한국경제(2026.12.2) — 가상자산 소득 과세 2년 유예 소득세법 본회의 통과(중과 완화 포함)', u: 'https://www.hankyung.com/article/2026120257567', kind: '보도' },
    'kair-ltd': { t: '한국AI부동산신문 — 2028년부터 장기보유특별공제 전면 개편', u: 'https://www.kairnews.com/news/510242', kind: '보도' },
    'news1-crypto': { t: '뉴스1 — 가상자산 과세 네번째 유예 소득세법 개정안 본회의 통과', u: 'https://www.news1.kr/politics/assembly/6374017', kind: '보도' },
    'ntn-pbr': { t: '日刊NTN — 주가 누르기 상장주식 평가제도 2028년 시행', u: 'https://www.intn.co.kr/news/articleView.html?idxno=3000629', kind: '보도' },
    'bizwatch': { t: '비즈워치 — 2026 세제개편안 양도세(10년 거주 기본공제 2,500만원)', u: 'https://news.bizwatch.co.kr/article/real_estate/2026/08/03/0018', kind: '보도' },
    'eroun': { t: '이로운넷 — 상속세 공제·세율·과세방식 개편 국회 검토', u: 'https://www.eroun.net/news/articleView.html?idxno=67122', kind: '보도' },
    'mediapen-thz': { t: '미디어펜 — 동탄·기흥·구리 3중 규제, 서울 토허제 해제 멀어져', u: 'https://www.mediapen.com/news/view/1107540', kind: '보도' },
    'lawtimes-sur': { t: '법률신문 — 시행령 개정으로 본 다주택자 양도소득세 중과 유예 종료', u: 'https://www.lawtimes.co.kr/news/articleView.html?idxno=218007', kind: '보도' },
    'nts-pension': { t: '국세청 126 자주 묻는 질문 — 연금계좌 세액공제(소득세법 제59조의3)', u: 'https://call.nts.go.kr/call/qna/selectQnaInfo.do?mi=1318&ctgId=CTG11905', kind: '공식' },
    'fss-pension': { t: '금융감독원 통합연금포털 — 내 연금(퇴직연금·개인연금) 한 번에 조회', u: 'https://100lifeplan.fss.or.kr', kind: '공식' },
    'korea-taxreform26': { t: '정책브리핑 — 청년·서민 세 부담 낮추고 지방 지원 늘린다…2026 세제개편안', u: 'https://www.korea.kr/news/policyNewsView.do?newsId=148969870', kind: '공식' },
    'fn-retire50': { t: '파이낸셜뉴스 — 퇴직급여, 20년 넘게 연금으로 받으면 세금 절반 깎아준다', u: 'https://www.fnnews.com/news/202502241820548966', kind: '보도' },
    'bravo-2026': { t: '브라보마이라이프 — 2026년 이렇게 달라진다①(종신형 연금 3%, 퇴직소득 연금수령 50% 경감)', u: 'https://bravo.etoday.co.kr/view/atc_view/18390', kind: '보도' },
    'jkn-1500': { t: '재경일보 — 사적연금 1,500만원 넘으면 과세 방식 바뀐다', u: 'https://news.jkn.co.kr/post/1046723', kind: '보도' },
    'mt-irp-youth': { t: '머니투데이(2026.8.3) — 청년에게 월세·퇴직연금 세제혜택 두텁게', u: 'https://www.mt.co.kr/economy/2026/08/03/2026080215352172442', kind: '보도' },
    'nate-health': { t: '네이트뉴스(2026.10.20) — 사적연금 건보료 부과 0…한도 초과 인출 땐 세금 100%', u: 'https://m.news.nate.com/view/20261020n00414', kind: '보도' },
    'lawtimes-retire': { t: '법률신문 — 퇴직급여 사외적립 의무화 및 기금형 퇴직연금 확대 추진', u: 'https://www.lawtimes.co.kr/news/articleView.html?idxno=229276', kind: '보도' },
  };

  AM.rules = R;
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
