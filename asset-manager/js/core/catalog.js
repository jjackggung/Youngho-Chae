/* 화면과 계산이 함께 쓰는 분류표(동산 종류, 부채 종류, 취득 원인, 증여 자산 종류). */
(function (AM) {
  'use strict';
  const MOVABLE = {
    deposit: { label: '예금·적금', group: '현금성', financial: true },
    cash_fin: { label: 'CMA·MMF·현금', group: '현금성', financial: true },
    stock_kr: { label: '국내주식', group: '투자', financial: true },
    stock_us: { label: '해외주식', group: '투자', financial: true },
    fund: { label: '펀드·ETF', group: '투자', financial: true },
    bond: { label: '채권', group: '투자', financial: true },
    isa: { label: 'ISA', group: '절세계좌', financial: true },
    pension: { label: '연금저축·IRP', group: '절세계좌', financial: true },
    insurance: { label: '저축성 보험', group: '절세계좌', financial: true },
    crypto: { label: '가상자산', group: '투자', financial: false },
    gold: { label: '금·실물', group: '실물', financial: false },
    car: { label: '자동차', group: '실물', financial: false },
    membershipRight: { label: '회원권', group: '실물', financial: false },
    loanReceivable: { label: '빌려준 돈', group: '채권', financial: false },
    other: { label: '기타', group: '기타', financial: false },
  };
  const LIABILITY = {
    mortgage: '주택담보대출', credit: '신용대출', jeonse: '전세자금대출', family: '가족에게 빌린 돈', business: '사업자대출', other: '기타 부채',
  };
  const ACQ_CAUSE = {
    purchase: '매매', presale: '분양(청약)', gift: '증여', inherit: '상속', newbuild: '신축', auction: '경매·공매',
  };
  const GIFT_ASSET = { cash: '현금', realestate: '부동산', stock: '주식', other: '기타' };
  const GIFT_FROM = { spouse: '배우자', lineal: '직계존비속', other: '그 외' };
  const REDEV_KIND = { none: '해당 없음', reconstruction: '재건축', redevelopment: '재개발' };
  const REDEV_STAGES = [
    ['union', '조합설립인가'], ['project', '사업시행인가'], ['disposition', '관리처분인가'],
    ['construction', '착공'], ['completion', '준공'], ['transfer', '이전고시'],
  ];
  AM.catalog = { MOVABLE, LIABILITY, ACQ_CAUSE, GIFT_ASSET, GIFT_FROM, REDEV_KIND, REDEV_STAGES };
})(typeof window !== 'undefined' ? (window.AM = window.AM || {}) : (globalThis.AM = globalThis.AM || {}));
