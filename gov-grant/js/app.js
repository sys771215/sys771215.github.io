/* ==========================================================================
   지원금30초 — 2027 정부지원금 30초 맞춤 조회
   - 모든 상태는 기기(localStorage)에만 저장. 서버 요청·분석도구 없음.
   - 기준일: 2026-12-29 (공식 발표·공고 확인)
   ========================================================================== */
(function () {
  'use strict';

  var STORE = {
    answers: 'gg_answers_v1',
    step: 'gg_step_v1',
    phase: 'gg_phase_v1',
    checks: 'gg_checks_v1',
    big: 'gg_big_v1'
  };

  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable: ignore */ }
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hostOf(url) {
    try { return new URL(url).host; } catch (e) { return ''; }
  }

  /* ---------------------------------------------------------------------- */
  /* Questions                                                              */
  /* ---------------------------------------------------------------------- */
  var QUESTIONS = [
    {
      key: 'status', no: '01',
      title: '지금 어떤 상태이신가요?',
      hint: '사업자등록 여부와 업력으로 지원 트랙이 달라집니다.',
      options: [
        { v: 'pre', label: '예비창업자', desc: '아직 사업자등록 전 · 아이디어 단계' },
        { v: 'sb_under3', label: '1인·소상공인 (3년 미만)', desc: '사업자등록 후 3년 이내' },
        { v: 'sb_over3', label: '소상공인 (3년 이상)', desc: '사업자등록 후 3년 이상' },
        { v: 'sme', label: '중소기업', desc: '중소기업기본법상 중소기업' },
        { v: 'worker', label: '직장인 · N잡', desc: '회사에 다니며 부업·창업 준비' }
      ]
    },
    {
      key: 'region', no: '02',
      title: '사업장(또는 창업 예정지)은 어디인가요?',
      hint: '일부 지원은 비수도권에 우대 혜택이 있습니다.',
      options: [
        { v: 'metro', label: '수도권', desc: '서울 · 경기 · 인천' },
        { v: 'nonmetro', label: '비수도권', desc: '수도권 외 지역' }
      ]
    },
    {
      key: 'industry', no: '03',
      title: '업종은 어디에 가깝나요?',
      hint: '업종에 따라 지원 가능한 사업이 갈립니다.',
      options: [
        { v: 'food', label: '음식 · 카페 · 소매', desc: '음식점, 카페, 도소매 매장' },
        { v: 'edu', label: '교육 · 학원 · 서비스', desc: '학원, 상담, 생활·전문 서비스' },
        { v: 'online', label: '온라인 · IT · 콘텐츠', desc: '쇼핑몰, SNS, 앱·콘텐츠, 개발' },
        { v: 'mfg', label: '제조 · 기타', desc: '제조, 건설, 운수, 기타' }
      ]
    },
    {
      key: 'age', no: '04',
      title: '대표자 연령은 어떻게 되시나요?',
      hint: '청년 대상 지원사업은 만 39세 이하가 기준입니다.',
      options: [
        { v: 'youth', label: '만 39세 이하 · 청년', desc: '청년 대상 지원사업을 함께 확인합니다' },
        { v: 'senior', label: '만 40세 이상', desc: '업력·성장성 중심으로 지원사업을 찾습니다' }
      ]
    },
    {
      key: 'need', no: '05',
      title: '가장 필요한 지원은 무엇인가요?',
      hint: '하나만 골라 주세요. 가장 순위가 높은 결과를 보여드립니다.',
      options: [
        { v: 'fund', label: '운영 · 시설 자금', desc: '운전자금, 시설 투자, 대출·보증' },
        { v: 'startup', label: '초기 창업 · 사업화', desc: '창업 자금, 사업화, 멘토링' },
        { v: 'promo', label: '홍보 · 온라인 판로', desc: '마케팅, 온라인 입점, 배달·판촉' },
        { v: 'digital', label: 'AI · 디지털 전환', desc: '키오스크, 경영 S/W, AI 활용·컨설팅' },
        { v: 'employ', label: '고용 · 교육', desc: '채용 장려금, 직업훈련, 사회보험료' },
        { v: 'recovery', label: '재기 · 컨설팅', desc: '폐업·재창업, 경영 진단, 재도전' }
      ]
    }
  ];

  var LABELS = {
    status: {
      pre: '예비창업자',
      sb_under3: '1인·소상공인 (3년 미만)',
      sb_over3: '소상공인 (3년 이상)',
      sme: '중소기업',
      worker: '직장인·N잡'
    },
    region: { metro: '수도권 (서울·경기·인천)', nonmetro: '비수도권' },
    industry: {
      food: '음식·카페·소매',
      edu: '교육·학원·서비스',
      online: '온라인·IT·콘텐츠',
      mfg: '제조·기타'
    },
    age: { youth: '만 39세 이하 청년', senior: '만 40세 이상' },
    need: {
      fund: '운영·시설 자금',
      startup: '초기 창업·사업화',
      promo: '홍보·온라인 판로',
      digital: 'AI·디지털 전환',
      employ: '고용·교육',
      recovery: '재기·컨설팅'
    }
  };

  /* ---------------------------------------------------------------------- */
  /* Documents                                                              */
  /* ---------------------------------------------------------------------- */
  var DOCS = {
    brn: { label: '사업자등록증명', hint: '정부24·홈택스에서 무료 발급' },
    taxN: { label: '국세 납세증명서', hint: '홈택스(국세청) 발급' },
    taxL: { label: '지방세 납세증명서', hint: '정부24·위택스 발급' },
    vat: { label: '부가가치세 과세표준증명', hint: '홈택스 발급 (면세사업자는 면세사업자 수입금액증명)' },
    id: { label: '대표자 신분증', hint: '주민등록증·운전면허증 등' },
    sbCheck: { label: '소상공인확인서(또는 중소기업확인서)', hint: '중소기업현황정보시스템에서 발급' },
    plan: { label: '사업계획서', hint: '각 공고에 첨부된 양식으로 작성' },
    lease: { label: '사업장 임대차계약서 사본', hint: '임차 사업장인 경우' },
    registry: { label: '사업장·거주지 등기사항전부증명서', hint: '인터넷등기소(iros.go.kr) 발급' },
    loan: { label: '기존 대출 계약서·잔액 증명', hint: '대환대출 검토 시 거래 은행에서 발급' },
    fin: { label: '표준재무제표증명', hint: '홈택스 발급' },
    insure4: { label: '4대보험 완납증명서', hint: '근로복지공단·국민건강보험 발급' },
    empIns: { label: '자영업자 고용보험 가입증명원', hint: '근로복지공단 고용·산재보험 토탈서비스' },
    empHist: { label: '고용보험 자격이력내역서', hint: '근로복지공단·고용24 발급 (재직 확인용)' },
    quote: { label: '견적서', hint: '스마트상점 등록 기술·기기 공급기업 견적서' },
    bank: { label: '본인 명의 통장사본', hint: '지원금 입금 계좌 확인용' },
    checkup: { label: '건강검진 수검 확인서', hint: '국가 일반건강검진 수검 내역' },
    idea: { label: '도전신청서·아이디어 요약', hint: '온라인 양식 작성 (1쪽 분량)' },
    closure: { label: '폐업사실증명', hint: '폐업 이력이 있는 경우 정부24 발급' },
    noBiz: { label: '사업자등록 사실증명(사업자 없음 확인)', hint: '공고 기준일 현재 사업자 미등록 확인' },
    hrd: { label: '고용24 회원가입·본인인증', hint: '공동인증서 또는 간편인증' },
    contract: { label: '청년 근로자 채용계약서·고용보험 취득 확인', hint: '고용24·근로복지공단' },
    payroll: { label: '임금 지급 증빙(급여대장·이체내역)', hint: '장려금 신청 시' },
    jobReg: { label: '구직등록', hint: '실업 상태로 훈련 신청 시 고용24에서 등록' },
    damage: { label: '피해·위기 사실 확인 서류', hint: '재해 확인증·매출 감소 증빙 등' },
    debt: { label: '채무조정·성실상환 확인 서류', hint: '신용회복위원회·채권기관 확인' },
    grow: { label: '매출·고용 성장 증빙', hint: '최근 2~3년 재무제표·부가세 신고서' },
    entry: { label: '공공배달앱 입점 확인', hint: '입점 화면·계약서(해당 시)' },
    creditEdu: { label: '신용관리 교육 수료증', hint: '소상공인 지식배움터 사전 이수(해당 시)' },
    factory: { label: '공장등록증명', hint: '공장등록 여부 확인(해당 시)' }
  };

  /* ---------------------------------------------------------------------- */
  /* Tracks — 2026-12-29 확인 기준 (공식 발표·공고)                          */
  /* ---------------------------------------------------------------------- */
  var ALL_STATUS = ['pre', 'sb_under3', 'sb_over3', 'sme', 'worker'];
  var SB = ['sb_under3', 'sb_over3'];

  var TRACKS = [
    {
      id: 'fund_interest',
      name: '일반경영안정자금 이차보전',
      org: '소상공인시장진흥공단 · 소상공인 정책자금',
      link: 'https://ols.semas.or.kr/',
      base: 40,
      statuses: ['sb_under3', 'sb_over3', 'worker'],
      home: ['sb_under3', 'sb_over3'],
      primary: ['fund'], secondary: ['startup', 'digital'],
      tags: ['운전·시설 자금', '이차보전', '2027 개편'],
      audience: '소상공인(업력 무관) · N잡 사업자는 사업자등록 후 소상공인 요건 확인',
      summary: '2027년부터 일반경영안정자금이 민간금융 연계 이차보전 방식으로 전환됩니다. 선정되면 협약은행에서 대출받고 정부가 3년간 대출금리의 2%p를 지원합니다(최대 1억 원, 2026.12.28 중기부 발표 기준).',
      why: {
        fund: "선택하신 '운영·시설 자금'에 가장 직접적으로 연결되는 2027년 소상공인 대표 자금 트랙입니다.",
        startup: "사업자등록이 있는 초기 사업자라면 운영자금 이차보전을 함께 검토할 수 있습니다."
      },
      note: '2027년 통합공고 발표 기준 · 협약은행·접수 일정·최종 한도는 개별 공고에서 확인하세요.',
      docs: ['brn', 'taxN', 'taxL', 'vat', 'plan']
    },
    {
      id: 'fund_credit',
      name: '신용취약 소상공인자금',
      org: '소상공인시장진흥공단 · 소상공인 정책자금',
      link: 'https://ols.semas.or.kr/',
      base: 26,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['fund'], secondary: ['recovery'],
      tags: ['중·저신용', '운전자금', '2027 확대'],
      audience: '중·저신용 소상공인 (2026년 기준 신용관리 교육 이수·NCB 839점 이하 등 요건)',
      summary: '2027년 지원 규모가 1조 원으로 확대되고, 2027년 한 해 동안 신규 대출과 기존 대출잔액에 적용되는 금리가 1%p 인하됩니다(발표 기준).',
      why: {
        fund: '은행권 대출이 어려운 중·저신용 소상공인이라면 가장 먼저 확인할 자금입니다.',
        recovery: '신용이 낮아 정책자금 문턱이 높았다면 이 자금의 자격 요건을 먼저 확인해 보세요.'
      },
      note: '세부 자격(신용점수·사전 교육)과 접수 일정은 소상공인정책자금 누리집 공고 확인.',
      docs: ['brn', 'taxN', 'vat', 'creditEdu']
    },
    {
      id: 'fund_swap',
      name: '소상공인 정책자금 대환대출',
      org: '소상공인시장진흥공단 · 소상공인 정책자금',
      link: 'https://ols.semas.or.kr/',
      base: 26,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['fund'], secondary: [],
      tags: ['고금리 대환', '운전자금', '2027 확대'],
      audience: '연 7% 이상 고금리 대출을 보유한 소상공인 (2025년 12월 말까지 취급된 대출)',
      summary: '연 7% 이상 고금리 대출을 연 4.5% 고정금리로 바꿀 수 있는 대환대출입니다. 2027년 4,000억 원 규모로 공급하고 대상 채무를 확대했습니다(발표 기준).',
      why: {
        fund: '기존 대출 이자 부담이 크다면 금리 4.5% 고정 전환을 검토할 수 있습니다.'
      },
      note: '대상 대출 범위·한도는 개별 공고 확인.',
      docs: ['brn', 'loan', 'taxN']
    },
    {
      id: 'fund_growth',
      name: '소상공인 성장촉진자금',
      org: '소상공인시장진흥공단 · 소상공인 정책자금',
      link: 'https://ols.semas.or.kr/',
      base: 30,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['fund', 'startup'], secondary: ['digital', 'promo'],
      tags: ['성장', '운전·시설 자금', '2027 통합'],
      audience: '매출·고용 증가 실적과 성장 잠재력이 있는 소상공인',
      summary: '기존 성장지원자금 4개가 7,000억 원 규모의 성장촉진자금으로 통합됩니다. 매출·고용 성장 실적과 성장 잠재력을 반영해 선정하고, 성장 가능성이 높은 소상공인은 한도를 우대합니다(발표 기준).',
      why: {
        fund: '매출과 고용이 성장 중이라면 한도 우대를 받을 수 있는 성장형 자금입니다.',
        startup: '사업을 키우는 단계라면 성장 실적 기반의 정책자금을 함께 검토해 보세요.'
      },
      note: '선정 기준·한도는 2027년 개별 공고 확인.',
      docs: ['brn', 'fin', 'vat', 'grow', 'plan']
    },
    {
      id: 'fund_crisis',
      name: '소상공인 위기대응자금',
      org: '소상공인시장진흥공단 · 소상공인 정책자금',
      link: 'https://ols.semas.or.kr/',
      base: 24,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['fund'], secondary: ['recovery'],
      tags: ['재해·경영위기', '사업장 이전'],
      audience: '재해·재난, 경영위기, 대규모 점포 폐점·도시정비사업으로 사업장 이전이 필요한 소상공인',
      summary: '재해·재난 및 경영위기에 처한 소상공인을 위한 자금으로 2027년 2,500억 원 규모입니다. 대규모 점포 폐점·도시정비사업으로 사업장을 옮겨야 하는 경우를 위한 전용 유형(200억 원)도 신설됩니다(발표 기준).',
      why: {
        fund: '재해·경영위기·사업장 이전 등 특별한 사유가 있다면 이 자금의 대상 여부를 확인해 보세요.',
        recovery: '경영위기나 사업장 이전으로 어려움을 겪고 있다면 위기대응자금과 상담을 함께 받아볼 수 있습니다.'
      },
      note: '대상 사유와 증빙은 개별 공고 확인.',
      docs: ['brn', 'damage', 'taxN']
    },
    {
      id: 'fund_retry',
      name: '재도전특별자금',
      org: '소상공인시장진흥공단 · 소상공인 정책자금',
      link: 'https://ols.semas.or.kr/',
      base: 28,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['recovery'], secondary: ['fund'],
      tags: ['재창업', '채무조정', '재기'],
      audience: '재창업·채무조정 소상공인 (재창업 교육 수료·성실상환 등 요건)',
      summary: '재창업과 채무조정 소상공인의 재기를 위한 자금으로 2027년 2,000억 원 규모입니다. 폐업 후에도 성실하게 상환 중인 소상공인까지 상환연장 대상이 넓어지고 가산금리가 폐지됩니다(발표 기준).',
      why: {
        recovery: '폐업·채무조정 뒤 다시 시작하는 단계라면 재도전특별자금과 희망리턴패키지를 함께 확인해 보세요.',
        fund: '재창업 초기 운영자금이 필요하다면 재도전특별자금의 대상 요건을 확인해 보세요.'
      },
      note: '재창업 교육 이수 등 자금별 요건은 공고 확인.',
      docs: ['brn', 'debt', 'plan']
    },
    {
      id: 'youth_startup_fund',
      name: '청년전용창업자금',
      org: '중소벤처기업진흥공단',
      link: 'https://www.kosmes.or.kr/',
      base: 32,
      statuses: ['pre', 'sb_under3', 'sme', 'worker'],
      home: ['pre', 'sb_under3'],
      youthOnly: true,
      primary: ['startup', 'fund'], secondary: ['digital'],
      tags: ['만 39세 이하', '창업 자금', '융자'],
      audience: '만 39세 이하 예비창업자 또는 창업 3년 이내 기업 대표',
      summary: '만 39세 이하 청년 창업자를 위한 정책자금 융자 트랙입니다. 운전자금·시설자금을 낮은 금리로 지원하며(2026년 기준 최대 1억 원·연 2.5% 고정금리), 2027년 융자계획 공고에서 지원 규모·한도·금리를 확인할 수 있습니다.',
      why: {
        startup: '만 39세 이하 청년 창업자라면 첫 창업 자금으로 검토할 수 있는 중진공 융자 트랙입니다.',
        fund: '청년 창업 초기 운영·시설 자금을 낮은 금리로 빌릴 수 있는지 확인해 보세요.'
      },
      note: '2026년 융자계획 기준 운영 · 2027년 지원 여부·한도·일정은 중진공 2027년 융자계획 공고 확인.',
      docs: ['id', 'plan', 'fin']
    },
    {
      id: 'sme_fund',
      name: '중소기업 정책자금',
      org: '중소벤처기업진흥공단',
      link: 'https://www.kosmes.or.kr/',
      base: 38,
      statuses: ['sme'],
      primary: ['fund', 'startup', 'digital'], secondary: ['promo'],
      tags: ['중소기업', '운전·시설 자금', '2027 융자계획'],
      audience: '「중소기업기본법」상 중소기업 (소상공인은 원칙적으로 중진공 정책자금 대상 아님)',
      summary: '창업기·성장기·재도약기·위기 극복 등 단계별 정책자금을 운전·시설자금으로 지원합니다. 2027년 융자계획이 공고됐고, 지역별 접수 일정은 2027년 1월부터 시작됩니다.',
      why: {
        fund: '중소기업 규모라면 소상공인 정책자금 대신 중진공 정책자금을 확인해야 합니다.',
        startup: '창업·성장 단계에 맞는 중진공 정책자금 트랙을 확인해 보세요.',
        digital: '설비·디지털 전환 투자 자금을 중진공 정책자금으로 검토할 수 있습니다.'
      },
      note: '2027년 융자계획 공고(2026.12.22) 기준 · 지역별 접수 일정·자격은 중진공 누리집 공지 확인.',
      docs: ['brn', 'fin', 'taxN', 'taxL', 'insure4']
    },
    {
      id: 'koreg_guarantee',
      name: '지역신용보증재단 신용보증',
      org: '신용보증재단중앙회 · 지역신용보증재단',
      link: 'https://www.koreg.or.kr/intro/main.do',
      base: 32,
      statuses: ['sb_under3', 'sb_over3', 'sme'],
      home: ['sb_under3', 'sb_over3', 'sme'],
      primary: ['fund'], secondary: ['startup', 'recovery'],
      tags: ['담보 부족', '보증서 대출', '비대면 보증'],
      audience: '담보력이 부족한 소기업·소상공인 (사업장 소재지 지역신용보증재단)',
      summary: '담보가 부족해도 지역신용보증재단의 보증서로 은행 대출을 받을 수 있도록 돕는 제도입니다. 일부 상품은 은행 모바일 앱에서 보증 신청부터 대출 실행까지 비대면으로 진행됩니다.',
      why: {
        fund: '담보나 신용이 부족해 은행 문턱이 높다면 보증서로 대출을 연결하는 지역신용보증재단을 먼저 상담해 보세요.',
        startup: '창업 초기 담보가 없다면 보증서 기반 대출 가능성을 지역신용보증재단에서 확인해 보세요.',
        recovery: '재창업·재기 단계에서 담보가 부족하다면 지역신용보증재단 보증 상품을 확인해 보세요.'
      },
      note: '보증 한도·보증료·상품은 지역신용보증재단 공고 확인 (대표번호 1588-7365).',
      docs: ['id', 'brn', 'vat', 'lease']
    },
    {
      id: 'modoo',
      name: '모두의 창업 (2027 3차 모집 예정)',
      org: '중소벤처기업부 · 창업진흥원',
      link: 'https://www.modoo.or.kr/',
      base: 36,
      statuses: ['pre', 'worker', 'sb_under3', 'sb_over3', 'sme'],
      home: ['pre', 'worker'],
      primary: ['startup'], secondary: ['fund', 'promo', 'recovery', 'digital', 'employ'],
      tags: ['예비창업', '사업화 자금', '2027 통합 창구'],
      audience: '예비창업자, 이종창업을 희망하는 기창업자 (연령·학력 제한 없음, 2027 통합공고 기준)',
      summary: "2027년 예비창업 지원은 '모두의 창업'으로 통합됐습니다. 연 2회·총 2만 명 규모로 운영하며, 3차 모집은 2027년 2~3월 공고 예정입니다(2027 창업지원사업 통합공고). 라운드를 통과할수록 창업활동자금·사업화 자금·멘토링을 단계적으로 지원합니다.",
      why: {
        startup: '사업자등록 전 아이디어만 있다면 2027년 예비창업의 첫 관문은 모두의 창업입니다.',
        fund: '사업자등록 전에는 운영자금 대신 모두의 창업 같은 창업 지원으로 시작 자금을 확보하는 것이 순서입니다.',
        promo: '아이디어를 사업화하는 과정에서 홍보·판로 자금과 멘토링을 함께 받을 수 있습니다.',
        recovery: '폐업 후 다시 도전하는 재창업자도 이종창업·재창업 요건에 맞으면 도전할 수 있습니다.',
        digital: '창업 아이디어를 구체화하는 과정에서 AI·디지털 솔루션과 멘토링을 지원받을 수 있습니다.',
        employ: '창업을 준비하며 팀을 꾸리고 사업화 단계로 나아가는 데 필요한 지원을 받을 수 있습니다.'
      },
      note: '2027년 3차 모집 공고는 modoo.or.kr 공지사항에서 확인 · 예산·규모는 중기부 발표 기준.',
      docs: ['idea', 'id', 'noBiz', 'closure']
    },
    {
      id: 'kstartup_early',
      name: '초기창업패키지',
      org: '중소벤처기업부 · 창업진흥원 (K-Startup)',
      link: 'https://www.k-startup.go.kr/web',
      base: 34,
      statuses: ['sb_under3', 'sme'],
      primary: ['startup'], secondary: ['promo', 'digital', 'fund'],
      tags: ['창업 3년 이내', '사업화 자금', '멘토링'],
      audience: '창업 3년 이내 창업기업 (2027년 520개사 규모, 발표 기준)',
      summary: '창업 3년 이내 기업의 사업화를 위해 사업화 자금, 창업 프로그램, 멘토링, 창업공간 등을 지원합니다. 2027년 참여기업 모집은 1월 공고 예정입니다(2027 창업지원사업 통합공고).',
      why: {
        startup: '창업 3년 이내 기업이라면 사업화 자금과 멘토링을 한 번에 받을 수 있는 대표 창업패키지입니다.',
        promo: '사업화 자금으로 홍보·마케팅과 온라인 판로 구축을 함께 추진할 수 있습니다.',
        digital: '제품·서비스 고도화와 디지털 전환에 사업화 자금을 활용할 수 있습니다.',
        fund: '사업화 자금과 함께 운영자금 조달 방법을 공고에서 함께 확인해 보세요.'
      },
      note: '2027년 참여기업 모집 공고는 2026.12.29 기준 미게시 · K-Startup 공고 확인.',
      docs: ['plan', 'brn', 'fin', 'id']
    },
    {
      id: 'kstartup_jump',
      name: '창업도약패키지',
      org: '중소벤처기업부 · 창업진흥원 (K-Startup)',
      link: 'https://www.k-startup.go.kr/web',
      base: 32,
      statuses: ['sb_over3', 'sme'],
      primary: ['startup', 'digital'], secondary: ['promo', 'fund'],
      tags: ['창업 3~7년', '도약·스케일업', '사업화'],
      audience: '창업 3년 초과 7년 이내 창업기업 (2027년 일반형·스케일업형 모집 계획)',
      summary: '창업 3년을 넘긴 기업이 한 단계 도약할 수 있도록 사업화 자금과 성장 지원을 제공합니다. 2027년 참여기업 모집은 1월 공고 예정입니다(2027 창업지원사업 통합공고).',
      why: {
        startup: '창업 3년을 넘겨 성장 단계에 들어섰다면 도약패키지의 사업화 지원을 확인해 보세요.',
        digital: '성장 단계의 디지털 전환·사업화 투자에 도약패키지 자금을 검토할 수 있습니다.',
        promo: '성장 단계의 판로 확장과 마케팅에 사업화 자금을 활용할 수 있습니다.',
        fund: '성장기 운영자금은 도약패키지와 정책자금을 함께 검토해 보세요.'
      },
      note: '2027년 참여기업 모집 공고는 2026.12.29 기준 미게시 · K-Startup 공고 확인.',
      docs: ['plan', 'brn', 'fin', 'grow']
    },
    {
      id: 'youth_academy',
      name: '청년창업사관학교',
      org: '중소벤처기업진흥공단 (KOSME)',
      link: 'https://start.kosmes.or.kr/yh_mai001_001.do',
      base: 32,
      statuses: ['sb_under3', 'sme'],
      youthOnly: true,
      primary: ['startup', 'digital'], secondary: ['promo'],
      tags: ['만 39세 이하', '창업 3년 이내', '사업화·공간·코칭'],
      audience: '만 39세 이하, 창업 3년 이내 기업 대표 (2026년 공고 기준)',
      summary: '만 39세 이하 청년 창업자를 선발해 사업화 자금, 창업공간, 교육·코칭을 창업 전 과정에 걸쳐 지원합니다. 2027년 사업 예산 300억 원이 확보됐고, 모집 일정·규모는 공고에서 확인해야 합니다.',
      why: {
        startup: '만 39세 이하·창업 3년 이내라면 사업화 자금과 공간·코칭을 패키지로 받을 수 있는 트랙입니다.',
        digital: '제품 고도화와 시제품 제작 등에 사관학교의 사업화 지원을 활용할 수 있습니다.',
        promo: '사관학교의 판로·마케팅 멘토링과 사업화 지원을 활용할 수 있습니다.'
      },
      note: '2027년 모집 공고는 2026.12.29 기준 미게시 · 청년창업사관학교 누리집·K-Startup 공고 확인.',
      docs: ['plan', 'brn', 'fin', 'id']
    },
    {
      id: 'smart_store',
      name: '스마트상점 기술보급사업',
      org: '소상공인시장진흥공단',
      link: 'https://www.sbiz.or.kr/smst/index.do',
      base: 34,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['digital'], secondary: ['promo'],
      industryBonus: ['food', 'edu'],
      tags: ['키오스크·테이블오더', '매출분석 S/W', '디지털 전환'],
      audience: '정상 영업 중인 소상공인 점포 (2026년 공고 기준)',
      summary: '키오스크·테이블오더·서빙로봇·매출분석 소프트웨어 같은 스마트기술 도입비를 국비로 일부 지원합니다. 2027년에는 매출 분석·재고 관리용 데이터 연계형 기술을 2만 개 사업장에 보급할 계획입니다(발표 기준). 2027년 모집 공고는 2026.12.29 기준 미게시.',
      why: {
        digital: '매장에 키오스크·테이블오더·경영 S/W를 들일 계획이라면 국비 지원 여부를 확인해 보세요.',
        promo: '매출 분석과 고객 관리 소프트웨어로 판매·홍보를 개선할 수 있습니다.'
      },
      note: '2026년 공고 기준 구입형 최대 500만 원(배리어프리 700만 원)·국비 50~70% 수준 · 2027년 한도·일정은 공고 확인.',
      docs: ['sbCheck', 'brn', 'quote', 'taxN']
    },
    {
      id: 'ax_dx',
      name: '소상공인 AI·디지털 전환(AX·DX) 컨설팅',
      org: '중소벤처기업부 · 소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 30,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['digital', 'promo'], secondary: [],
      tags: ['2027 신설', '방문 컨설팅', '플랫폼 입점'],
      audience: '디지털 전환이 필요한 소상공인 사업장 (2027년 약 8,000개 사업장 대상, 발표 기준)',
      summary: '청년 AI·디지털 전환 컨설턴트가 전국 약 8,000개 소상공인 사업장을 방문해 플랫폼 입점, 디지털 정보 등록, AI 활용 등을 돕는 2027년 신설 사업입니다.',
      why: {
        digital: '혼자서는 어려운 온라인 입점·AI 활용을 방문 컨설턴트와 함께 시작할 수 있습니다.',
        promo: '네이버·배달앱 등 플랫폼 입점과 매장 정보 등록을 도와주는 사업입니다.'
      },
      note: '2027년 신설 사업 · 세부 신청 방법·일정은 소상공인24 개별 공고 확인.',
      docs: ['brn', 'sbCheck']
    },
    {
      id: 'delivery',
      name: '상생배달앱 지원사업',
      org: '중소벤처기업부 · 소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 30,
      statuses: ['sb_under3', 'sb_over3'],
      industries: ['food'],
      primary: ['promo'], secondary: ['digital'],
      tags: ['2027 신설', '공공배달앱', '음식·카페'],
      audience: '공공배달앱에 입점한 음식점·카페 등 소상공인',
      summary: '공공배달앱에 입점한 소상공인의 매출 확대를 위해 소비자 대상 할인쿠폰, 신규·휴면 고객 쿠폰, 스탬프 적립 쿠폰과 지역 축제·전통시장 연계 판촉을 지원하는 2027년 신설 사업입니다.',
      why: {
        promo: '배달 수수료 부담을 줄이면서 할인쿠폰·판촉으로 신규 고객을 늘릴 수 있는 공공배달앱 사업입니다.',
        digital: '공공배달앱 입점으로 온라인 주문 채널을 넓힐 수 있습니다.'
      },
      note: '2027년 신설 사업 · 대상 앱과 신청 방식은 소상공인24 개별 공고 확인.',
      docs: ['brn', 'entry']
    },
    {
      id: 'strong_sb',
      name: '강한 소상공인 올인원 성장 패키지',
      org: '중소벤처기업부 · 소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 26,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['startup', 'promo', 'digital'], secondary: ['fund'],
      tags: ['2027 신설', '성장 컨설팅', '사업화'],
      audience: '중기업 이상으로 성장하고자 하는 유망 소상공인',
      summary: '성장전략 수립부터 사업화까지 필요한 지원을 묶어서 제공하는 2027년 신설 사업입니다. 세부 지원 규모·선정 방식은 개별 공고에서 확인해야 합니다.',
      why: {
        startup: '사업을 본격적으로 키울 계획이라면 성장전략과 사업화를 묶어 지원하는 2027년 신설 패키지를 확인해 보세요.',
        promo: '브랜드·판로 확장을 포함한 성장 전략 수립을 지원받을 수 있습니다.',
        digital: '성장 단계의 디지털 전환·사업화 과제를 패키지로 지원받을 수 있습니다.',
        fund: '성장 단계의 사업화 자금과 정책자금을 함께 검토해 보세요.'
      },
      note: '2027년 신설 사업 · 세부 내용은 소상공인24 개별 공고 확인.',
      docs: ['brn', 'plan', 'grow']
    },
    {
      id: 'sbi_insurance',
      name: '소상공인 고용·산재보험료 지원',
      org: '중소벤처기업부 · 소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 32,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['employ', 'recovery'], secondary: ['fund'],
      tags: ['자영업자 고용보험', '보험료 50~80%', '최대 5년'],
      audience: '자영업자 고용보험(또는 산재보험)에 가입한 소상공인 사업주',
      summary: '자영업자 고용보험에 가입한 소상공인의 보험료 50~80%를 최대 5년간 지원합니다. 2027년에는 지원 대상이 5만 5,000명으로 늘고 산재보험료 지원도 신설됩니다(발표 기준). 가입자는 정책자금 금리 0.1%p 우대와 희망리턴패키지 가점을 받을 수 있습니다(2026년 사업 안내 기준).',
      why: {
        employ: '직원 채용이 없더라도 사장님 본인의 고용보험료를 50~80% 돌려받을 수 있는 제도입니다.',
        recovery: '폐업 시 실업급여와 직업훈련을 받을 수 있는 자영업자 고용보험 가입을 함께 검토해 보세요.',
        fund: '고용보험에 가입하면 정책자금 금리 0.1%p 우대도 받을 수 있습니다.'
      },
      note: '2027년 세부 공고는 2026.12.30부터 순차 게시 예정 · 가입은 근로복지공단 토탈서비스(total.comwel.or.kr).',
      docs: ['brn', 'empIns', 'bank']
    },
    {
      id: 'youth_insurance',
      name: '청년창업 안심보험',
      org: '중소벤처기업부 · 소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 28,
      statuses: ['sb_under3', 'sb_over3'],
      youthOnly: true,
      primary: ['recovery', 'employ'], secondary: ['fund', 'startup'],
      tags: ['2027 신설', '만 39세 이하', '창업 5년 미만'],
      audience: '창업 5년 미만 청년 소상공인 (약 4만 8,000명, 발표 기준)',
      summary: '창업 초기 청년 소상공인이 경영 위기에도 다시 일어설 수 있도록 보험료를 지원합니다. 창업 1~2년 차 80%, 3~5년 차 60%를 지원하고, 휴업 시 최대 3개월·하루 최대 10만 원, 폐업 시 최대 2,000만 원을 보장합니다(발표 기준).',
      why: {
        recovery: '창업 5년 미만 청년 사장님이라면 폐업·휴업 위기에 대비한 2027년 신설 안심보험을 확인해 보세요.',
        employ: '사장님 본인을 위한 사회안전망으로 창업 초기 청년 소상공인에게 맞는 보험입니다.',
        fund: '휴업·폐업 보장과 더불어 정책자금 연계 혜택이 있는지 공고에서 확인해 보세요.',
        startup: '창업 초기 청년 소상공인의 경영 위기를 대비하는 2027년 신설 보험입니다.'
      },
      note: '2027년 신설 사업 · 세부 가입·신청 방법은 소상공인24 개별 공고 확인.',
      docs: ['brn', 'id']
    },
    {
      id: 'health_care',
      name: '소상공인 건강돌봄 지원사업',
      org: '중소벤처기업부 · 소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 24,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['recovery', 'employ'], secondary: ['fund'],
      tags: ['2027 신설', '건강검진', '최대 10만 원'],
      audience: '국가 일반건강검진을 받은 소상공인 (약 130만 명, 발표 기준)',
      summary: '생업 때문에 건강검진을 미루기 쉬운 소상공인이 국가 일반건강검진을 받으면, 휴업 또는 대체인력 활용 비용을 1인당 연 1회 최대 10만 원까지 지원하는 2027년 신설 사업입니다.',
      why: {
        recovery: '건강검진을 받으면 휴업·대체인력 비용을 최대 10만 원 돌려받을 수 있는 2027년 신설 사업입니다.',
        employ: '검진일 하루 휴업이나 대체인력 비용을 지원받아 건강검진 부담을 줄일 수 있습니다.',
        fund: '경영 부담을 덜어 주는 건강돌봄 지원과 함께 자금 트랙도 확인해 보세요.'
      },
      note: '2027년 신설 사업 · 신청 방법은 소상공인24 개별 공고 확인.',
      docs: ['brn', 'checkup']
    },
    {
      id: 'return_pkg',
      name: '희망리턴패키지 (재기사업화)',
      org: '소상공인시장진흥공단',
      link: 'https://www.sbiz24.kr/#/pbanc',
      base: 32,
      statuses: ['sb_under3', 'sb_over3'],
      primary: ['recovery'], secondary: ['fund', 'startup'],
      tags: ['재기·재창업', '진단·교육·멘토링', '사업화 자금'],
      audience: '폐업 예정·폐업 소상공인, 재창업·경영개선을 원하는 소상공인',
      summary: '전문가 현장 진단, 재창업·경영개선 교육, 밀착 멘토링, 사업화 자금을 연계 지원합니다. 2027년도 재기사업화 주관기관 모집이 2026.12.18~2027.1.1 진행 중이며, 참여 소상공인 모집은 별도 공고로 예정돼 있습니다.',
      why: {
        recovery: '폐업했거나 폐업을 고민 중이라면 진단·교육·멘토링·사업화 자금을 묶어 지원하는 희망리턴패키지를 먼저 확인하세요.',
        fund: '재기·경영개선 과정에서 필요한 사업화 자금을 희망리턴패키지로 연계받을 수 있습니다.',
        startup: '재창업을 준비 중이라면 진단·교육·사업화 지원을 패키지로 받을 수 있습니다.'
      },
      note: '2026.12.29 기준 소상공인 모집 공고 미게시 · 소상공인24 공고 확인.',
      docs: ['brn', 'closure', 'plan', 'taxN']
    },
    {
      id: 'training_card',
      name: '국민내일배움카드',
      org: '고용노동부 · 고용24',
      link: 'https://www.work24.go.kr/hr/h/a/1100/selectIssuGudn.do',
      base: 34,
      statuses: ALL_STATUS,
      primary: ['employ', 'digital'], secondary: ['startup', 'promo', 'recovery'],
      regionBonus: true,
      tags: ['직업훈련', '5년 300~500만 원', '재직자·자영업자'],
      audience: '만 15~74세 국민 (공무원, 사립학교 교직원, 일부 고소득자 등 제외)',
      summary: '직업훈련 비용을 5년간 300만~500만 원 지원합니다. 재직자·자영업자·예비창업자도 신청할 수 있고, 훈련비의 15~55%는 본인 부담(과정별 상이)입니다. 2027년에는 AI 훈련·K-디지털 크레딧 확대와 비수도권 훈련비 자부담 면제가 추진됩니다(고용노동부 2026.12.28).',
      why: {
        employ: '자격증·직무 교육을 받고 싶다면 훈련비를 5년간 300만~500만 원 지원받을 수 있습니다.',
        digital: 'AI·디지털 기초역량(K-디지털 크레딧)부터 실무 과정까지 내일배움카드로 수강할 수 있습니다.',
        startup: '창업에 필요한 회계·마케팅·AI 활용 교육을 내일배움카드로 들을 수 있습니다.',
        promo: '온라인 마케팅·콘텐츠 제작 등 판로 확장에 필요한 교육 과정을 찾아볼 수 있습니다.',
        recovery: '재취업·재창업에 필요한 직업훈련을 받을 수 있고, 조건을 충족하면 훈련장려금도 지급됩니다.'
      },
      note: '고용노동부 2027년 제도 안내(2026.12.28) 기준 · 과정별 자부담·제외 대상은 고용24 확인.',
      docs: ['id', 'hrd', 'jobReg']
    },
    {
      id: 'youth_jump',
      name: '청년일자리도약장려금',
      org: '고용노동부 · 고용24',
      link: 'https://www.work24.go.kr/cm/c/f/1100/selecSystInfo.do?systClId=SC00000117&systId=SI00000524',
      base: 32,
      statuses: ['sb_under3', 'sb_over3', 'sme'],
      primary: ['employ'], secondary: [],
      tags: ['청년 채용', '기업·청년 동시 지원', '2027 확대'],
      audience: '청년(만 15~34세)을 신규 채용한 중소·중견기업과 채용된 청년',
      summary: '청년을 새로 채용한 기업과 청년 근로자를 함께 지원합니다. 2027년에는 지원 규모를 16만 명으로 늘리고 수도권도 요건을 충족한 청년까지 지원합니다(고용노동부 2026.12).',
      why: {
        employ: '청년을 새로 채용할 계획이라면 기업 지원금과 청년 근로자 지원금을 함께 받을 수 있는지 확인해 보세요.'
      },
      note: "세부 요건·신청은 고용24에서 '청년일자리도약장려금' 검색 · 2027년 기준 고용노동부 안내 기준.",
      docs: ['brn', 'contract', 'payroll']
    },
    {
      id: 'smart_factory',
      name: '스마트공장 구축지원사업',
      org: '중소벤처기업부 · 스마트제조혁신추진단',
      link: 'https://www.smart-factory.kr/',
      base: 32,
      statuses: ['sme'],
      industries: ['mfg'],
      primary: ['digital'], secondary: ['fund', 'startup'],
      tags: ['제조 중소기업', '생산·공정 자동화', '2027 공고'],
      audience: '제조 분야 중소·중견기업',
      summary: '제조 현장의 생산·공정 자동화와 데이터 기반 시스템 구축을 지원합니다. 2027년 모집 공고는 2026년 11월에 게시됐으며 세부 유형·일정은 스마트공장 사업관리시스템에서 확인할 수 있습니다.',
      why: {
        digital: '제조 현장의 생산·공정을 디지털화하려면 스마트공장 구축지원사업의 2027년 공고를 확인해 보세요.',
        fund: '설비·자동화 투자와 함께 중진공 정책자금을 검토해 보세요.',
        startup: '공정 자동화·시스템 구축으로 생산성을 높일 수 있습니다.'
      },
      note: '2027년 모집 공고(2026.11.23) 기준 · 유형·일정은 smart-factory.kr 공고 확인.',
      docs: ['brn', 'factory', 'plan']
    },
    {
      id: 'bizinfo',
      name: '기업마당 — 전국·지자체 지원사업 검색',
      org: '중소벤처기업부 기업마당',
      link: 'https://www.bizinfo.go.kr/',
      base: 22,
      kind: 'portal',
      statuses: ALL_STATUS,
      primary: [], secondary: [],
      regionBonus: true,
      tags: ['통합 공고', '지자체 지원', '마감 임박'],
      audience: '중소기업·소상공인·예비창업자 누구나',
      summary: '중앙부처·지자체·공공기관의 지원사업 공고를 한 곳에서 검색할 수 있습니다. 거주·사업장 지역의 지자체 지원금과 마감 임박 공고를 확인해 보세요.',
      why: {},
      fallbackWhy: '선택한 조건과 별개로, 지역·업종별 맞춤 공고를 직접 검색할 수 있는 공식 통합 공고 창구입니다.',
      note: "2026.12.29 확인 · 검색어에 '소상공인', '창업', 지역명을 넣어 보세요.",
      docs: []
    },
    {
      id: 'plus_gov',
      name: '정부24 혜택알리미 — 내 조건 맞춤 혜택',
      org: '행정안전부 정부24',
      link: 'https://plus.gov.kr/portal/benefitV2',
      base: 22,
      kind: 'portal',
      statuses: ALL_STATUS,
      primary: [], secondary: [],
      tags: ['개인·가구 혜택', '중앙·지자체', '무료'],
      audience: '대한민국 국민 누구나 (본인인증 필요)',
      summary: '나이·소득·가구·사업 조건을 입력하면 받을 수 있는 중앙정부·지자체 혜택을 찾아주는 정부24 서비스입니다. 개인·가구 단위 지원금까지 확인할 때 좋습니다.',
      why: {},
      fallbackWhy: '사업 지원 외에 개인·가구 단위로 받을 수 있는 혜택까지 한 번에 확인할 수 있습니다.',
      note: '혜택 조회는 본인인증이 필요합니다.',
      docs: []
    }
  ];

  /* ---------------------------------------------------------------------- */
  /* DOM                                                                    */
  /* ---------------------------------------------------------------------- */
  var htmlEl = document.documentElement;
  var bigToggle = document.getElementById('bigToggle');
  var quizSection = document.getElementById('diagnose');
  var quizBody = document.getElementById('quizBody');
  var resultSection = document.getElementById('result');
  var resultHead = document.getElementById('resultHead');
  var resultCards = document.getElementById('resultCards');
  var resultActions = document.getElementById('resultActions');
  var chkBody = document.getElementById('chkBody');
  var btnPrint = document.getElementById('btnPrint');
  var btnReset = document.getElementById('btnReset');
  var toastEl = document.getElementById('toast');
  var printSheet = document.getElementById('printSheet');

  var answers = {};
  var step = 0;
  var phase = 'quiz';
  var checks = {};
  var big = false;
  var toastTimer = null;

  /* ---------------------------------------------------------------------- */
  /* Matching                                                               */
  /* ---------------------------------------------------------------------- */
  function isHomeStatus(t, status) {
    if (t.home) return t.home.indexOf(status) !== -1;
    return t.statuses.length <= 2 && t.statuses.indexOf(status) !== -1;
  }

  function computePicks() {
    var a = answers;
    if (!a.status || !a.region || !a.industry || !a.age || !a.need) return [];
    var relevant = [];
    var rest = [];

    TRACKS.forEach(function (t, idx) {
      if (t.statuses.indexOf(a.status) === -1) return;
      if (t.youthOnly && a.age !== 'youth') return;
      if (t.industries && t.industries.indexOf(a.industry) === -1) return;

      var s = t.base || 30;
      var isPrimary = t.primary && t.primary.indexOf(a.need) !== -1;
      var isSecondary = t.secondary && t.secondary.indexOf(a.need) !== -1;
      if (isPrimary) s += 34;
      else if (isSecondary) s += 14;
      if (isHomeStatus(t, a.status)) s += 12;
      if (t.youthOnly) s += 6;
      if (t.industries && t.industries.indexOf(a.industry) !== -1) s += 10;
      else if (t.industryBonus && t.industryBonus.indexOf(a.industry) !== -1) s += 6;
      if (t.regionBonus && a.region === 'nonmetro') s += 8;

      var item = { track: t, score: s, idx: idx };
      if (isPrimary || isSecondary || t.kind === 'portal') relevant.push(item);
      else rest.push(item);
    });

    function byScore(x, y) { return (y.score - x.score) || (x.idx - y.idx); }
    relevant.sort(byScore);
    rest.sort(byScore);

    var picks = relevant.slice(0, 6);
    if (picks.length < 3) {
      picks = picks.concat(rest.slice(0, 3 - picks.length));
    }
    picks.sort(byScore);
    picks = picks.slice(0, 6);
    return picks;
  }

  function fitInfo(score) {
    if (score >= 75) return { dots: 5, label: '매우 적합' };
    if (score >= 58) return { dots: 4, label: '적합' };
    if (score >= 42) return { dots: 3, label: '고려해 볼 만함' };
    return { dots: 2, label: '참고' };
  }

  /* ---------------------------------------------------------------------- */
  /* Quiz                                                                   */
  /* ---------------------------------------------------------------------- */
  function renderQuiz() {
    resultSection.hidden = true;
    quizSection.hidden = false;
    var q = QUESTIONS[step];
    var total = QUESTIONS.length;
    var cur = answers[q.key];

    var html = '';
    html += '<div class="quiz-top"><span class="quiz-stepno">' + q.no + ' <span>/ ' + pad2(total) + '</span></span><span class="quiz-time">약 30초 · 선택 즉시 다음으로</span></div>';
    html += '<div class="quiz-bar" aria-hidden="true"><span style="width:' + Math.round(((step + 1) / total) * 100) + '%"></span></div>';
    html += '<h3 class="quiz-q" id="quizQ">' + q.title + '</h3>';
    html += '<p class="quiz-hint">' + q.hint + '</p>';
    html += '<div class="opts" role="radiogroup" aria-labelledby="quizQ">';
    q.options.forEach(function (o) {
      var sel = cur === o.v;
      html += '<button type="button" class="opt" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '" data-q="' + q.key + '" data-v="' + o.v + '">' +
        '<span class="opt-dot" aria-hidden="true"></span>' +
        '<span class="opt-text"><strong>' + o.label + '</strong><small>' + o.desc + '</small></span>' +
        '</button>';
    });
    html += '</div>';
    html += '<div class="quiz-foot">' +
      '<button type="button" class="btn btn-ghost" data-act="prev" ' + (step === 0 ? 'hidden' : '') + '>← 이전 질문</button>' +
      '<span class="quiz-note">답변은 이 기기에만 저장됩니다</span>' +
      '</div>';
    quizBody.innerHTML = html;
  }

  function selectOption(key, val) {
    answers[key] = val;
    save(STORE.answers, answers);
    if (step < QUESTIONS.length - 1) {
      step++;
      save(STORE.step, step);
      renderQuiz();
    } else {
      phase = 'result';
      save(STORE.phase, phase);
      renderResult();
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce) {
        window.setTimeout(function () {
          resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Result                                                                 */
  /* ---------------------------------------------------------------------- */
  function renderResult() {
    quizSection.hidden = true;
    resultSection.hidden = false;

    var a = answers;
    var picks = computePicks();

    var chipDefs = [
      ['상태', LABELS.status[a.status]],
      ['지역', LABELS.region[a.region]],
      ['업종', LABELS.industry[a.industry]],
      ['연령', LABELS.age[a.age]],
      ['필요', LABELS.need[a.need]]
    ];
    var chips = chipDefs.map(function (c) {
      return '<li class="chip"><b>' + c[0] + '</b>' + c[1] + '</li>';
    }).join('');

    resultHead.innerHTML =
      '<div class="result-head">' +
        '<div class="result-head-row">' +
          '<div>' +
            '<p class="eyebrow">진단 완료 · 맞춤 결과</p>' +
            '<h2 class="result-title" id="resultTitle">선택하신 조건에 맞는 지원 트랙 <strong>' + picks.length + '곳</strong>을 찾았습니다</h2>' +
            '<p class="result-desc">적합도 순으로 정리했습니다. 적합도는 선택 조건과 지원 성격의 일치도이며 선정 가능성을 뜻하지 않습니다. 2026.12.29 확인 기준 공식 발표·공고를 바탕으로 했고, 한도·마감일은 각 공고에서 확인하세요.</p>' +
          '</div>' +
          '<button type="button" class="btn btn-line-light result-change" data-act="restart">답변 바꾸기</button>' +
        '</div>' +
        '<ul class="chips" aria-label="진단 조건">' + chips + '</ul>' +
      '</div>';

    resultCards.innerHTML = picks.map(function (p, i) { return cardHtml(p, i); }).join('');

    resultActions.innerHTML =
      '<button type="button" class="btn btn-gold btn-copy" data-act="copy">결과 카톡·문자로 복사하기</button>' +
      '<button type="button" class="btn btn-ghost" data-act="restart">답변 바꾸기</button>' +
      '<button type="button" class="btn btn-ghost" data-act="to-checklist">체크리스트 보기 ↓</button>';

    renderChecklist();
  }

  function cardHtml(p, i) {
    var t = p.track;
    var a = answers;
    var f = fitInfo(p.score);
    var dots = '';
    for (var d = 1; d <= 5; d++) dots += '<i class="' + (d <= f.dots ? 'on' : '') + '"></i>';
    var why = (t.why && t.why[a.need]) ? t.why[a.need] : (t.fallbackWhy || '');
    var tags = t.tags.map(function (x) { return '<li class="tag">#' + x + '</li>'; }).join('');
    var docs = (t.docs && t.docs.length)
      ? t.docs.slice(0, 3).map(function (id) { return '<span class="doc-chip">' + DOCS[id].label + '</span>'; }).join('') +
        (t.docs.length > 3 ? '<span class="doc-chip">외 ' + (t.docs.length - 3) + '개</span>' : '')
      : '<span class="doc-chip">공고문별 요구 서류 상이</span>';
    var host = hostOf(t.link);

    return '<article class="card">' +
      '<div class="card-top">' +
        '<span class="rank">' + (i + 1) + '순위</span>' +
        '<span class="fit"><span class="fit-dots" aria-hidden="true">' + dots + '</span>' + f.label + '</span>' +
      '</div>' +
      '<p class="card-org">' + t.org + '</p>' +
      '<h3>' + t.name + '</h3>' +
      '<ul class="tags" aria-label="지원 목적">' + tags + '</ul>' +
      (why ? '<p class="why">' + why + '</p>' : '') +
      '<p class="card-sum">' + t.summary + '</p>' +
      '<dl class="meta"><div><dt>지원 대상</dt><dd>' + t.audience + '</dd></div></dl>' +
      '<div class="docs-row"><span class="docs-label">준비 서류</span>' + docs + '</div>' +
      '<p class="card-note">※ ' + t.note + '</p>' +
      '<a class="card-link" href="' + t.link + '" target="_blank" rel="noopener noreferrer" aria-label="' + t.name + ' 공식 공고 바로가기 (새 창)">' +
        '<span class="cl-main">공식 공고 바로가기 <span class="arrow" aria-hidden="true">↗</span></span>' +
        '<span class="cl-host">' + host + '</span>' +
      '</a>' +
    '</article>';
  }

  function restartQuiz() {
    phase = 'quiz';
    step = 0;
    save(STORE.phase, phase);
    save(STORE.step, step);
    renderQuiz();
    quizSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------------------------------------------------------------- */
  /* Copy                                                                   */
  /* ---------------------------------------------------------------------- */
  function buildCopyText() {
    var a = answers;
    var picks = computePicks();
    var lines = [];
    lines.push('[지원금30초] 2027 맞춤 정부지원금 진단 결과');
    lines.push('');
    lines.push('■ 내 조건');
    lines.push('· 현재 상태: ' + LABELS.status[a.status]);
    lines.push('· 지역: ' + LABELS.region[a.region]);
    lines.push('· 업종: ' + LABELS.industry[a.industry]);
    lines.push('· 대표자 연령: ' + LABELS.age[a.age]);
    lines.push('· 가장 필요한 지원: ' + LABELS.need[a.need]);
    lines.push('');
    lines.push('■ 추천 트랙 (' + picks.length + '곳 · 적합도 순)');
    picks.forEach(function (p, i) {
      var t = p.track;
      lines.push('');
      lines.push((i + 1) + '. ' + t.name + ' — ' + t.org);
      lines.push('   · ' + t.summary);
      lines.push('   · 지원 대상: ' + t.audience);
      lines.push('   · 준비 서류: ' + (t.docs.length ? t.docs.map(function (id) { return DOCS[id].label; }).join(', ') : '공고문별 요구 서류 상이'));
      lines.push('   · 공식 안내: ' + t.link);
    });
    lines.push('');
    lines.push('※ 2026.12.29 확인 기준 공식 발표·공고를 정리한 안내입니다. 자격·한도·마감일은 각 기관 공식 공고에서 확인하세요.');
    lines.push('지원금30초 — https://sys771215.github.io/gov-grant/');
    return lines.join('\n');
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3200);
  }

  function copyResult() {
    var text = buildCopyText();
    var okMsg = '결과를 복사했어요. 카톡·문자에 붙여넣어 보세요.';
    var failMsg = '복사에 실패했어요. 화면의 내용을 길게 눌러 복사해 주세요.';
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? okMsg : failMsg);
      } catch (e) { showToast(failMsg); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(okMsg); }, fallback);
    } else {
      fallback();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Checklist                                                              */
  /* ---------------------------------------------------------------------- */
  function buildChecklist() {
    var a = answers;
    if (!a.status) return null;
    var base;
    if (a.status === 'pre') base = ['id', 'idea', 'plan', 'noBiz', 'closure'];
    else if (a.status === 'worker') base = ['id', 'hrd', 'empHist', 'idea', 'plan'];
    else base = ['brn', 'taxN', 'taxL', 'vat', 'id', 'sbCheck'];

    var picks = computePicks();
    var extra = [];
    picks.forEach(function (p) {
      (p.track.docs || []).forEach(function (id) {
        if (base.indexOf(id) === -1 && extra.indexOf(id) === -1) extra.push(id);
      });
    });
    extra = extra.slice(0, 8);
    return { base: base, extra: extra };
  }

  function chkItemHtml(id) {
    var d = DOCS[id];
    return '<label class="chk-item">' +
      '<input type="checkbox" data-doc="' + id + '"' + (checks[id] ? ' checked' : '') + '>' +
      '<span class="chk-box" aria-hidden="true"></span>' +
      '<span class="chk-text"><strong>' + d.label + '</strong><small>' + d.hint + '</small></span>' +
      '</label>';
  }

  function renderChecklist() {
    var cl = buildChecklist();
    if (!cl) {
      chkBody.innerHTML = '<div class="chk-empty">아직 진단 전이에요.<br>5문항 진단을 마치면 내 상태에 맞는 준비 서류만 골라 체크리스트로 정리해 드립니다.' +
        '<br><button type="button" class="btn btn-navy" data-act="goto-quiz">30초 진단 하러 가기</button></div>';
      return;
    }
    var all = cl.base.concat(cl.extra);
    var done = all.filter(function (id) { return !!checks[id]; }).length;
    var pct = all.length ? Math.round((done / all.length) * 100) : 0;

    var html = '<div class="chk-summary"><span class="chk-count" id="chkCount">준비 완료 ' + done + ' / ' + all.length + '</span>' +
      '<span class="chk-progress" aria-hidden="true"><span id="chkBar" style="width:' + pct + '%"></span></span></div>';
    html += '<div class="chk-group"><h3 class="chk-group-title">기본 준비 서류</h3><div class="chk-list">' +
      cl.base.map(chkItemHtml).join('') + '</div></div>';
    if (cl.extra.length) {
      html += '<div class="chk-group"><h3 class="chk-group-title">매칭 트랙 추가 서류</h3><div class="chk-list">' +
        cl.extra.map(chkItemHtml).join('') + '</div></div>';
    }
    chkBody.innerHTML = html;
  }

  function updateChkSummary() {
    var boxes = chkBody.querySelectorAll('input[type="checkbox"]');
    if (!boxes.length) return;
    var done = 0;
    for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) done++;
    var count = document.getElementById('chkCount');
    var bar = document.getElementById('chkBar');
    if (count) count.textContent = '준비 완료 ' + done + ' / ' + boxes.length;
    if (bar) bar.style.width = Math.round((done / boxes.length) * 100) + '%';
  }

  /* ---------------------------------------------------------------------- */
  /* Print sheet                                                            */
  /* ---------------------------------------------------------------------- */
  function seoulDate() {
    try {
      return new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' });
    } catch (e) { return ''; }
  }

  function buildPrintSheet() {
    if (!printSheet) return;
    var a = answers;
    var head = '<div class="ps-head"><div><div class="ps-brand">지원금30초 · 2027 정부지원금</div><h1>준비 서류 체크리스트</h1></div><div class="ps-date">' + seoulDate() + ' 기준</div></div>';
    if (!a.status) {
      printSheet.innerHTML = head + '<p style="margin-top:14px">아직 진단을 완료하지 않았습니다. 지원금30초에서 5문항 진단을 마친 뒤 인쇄해 주세요.</p>';
      return;
    }
    var picks = computePicks();
    var cl = buildChecklist();
    var all = cl.base.concat(cl.extra);

    var profileRows = [
      ['현재 상태', LABELS.status[a.status]],
      ['지역', LABELS.region[a.region]],
      ['업종', LABELS.industry[a.industry]],
      ['대표자 연령', LABELS.age[a.age]],
      ['필요 지원', LABELS.need[a.need]]
    ].map(function (r) {
      return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>';
    }).join('');

    var tracksHtml = picks.map(function (p) {
      var t = p.track;
      return '<li><strong>' + t.name + '</strong> <span class="ps-org">— ' + t.org + '</span> <span class="ps-url">' + t.link + '</span></li>';
    }).join('');

    var listHtml = all.map(function (id) {
      var d = DOCS[id];
      var on = !!checks[id];
      return '<li class="' + (on ? 'ps-done' : '') + '"><span class="ps-box" aria-hidden="true">' + (on ? '☑' : '☐') + '</span><span><strong>' + d.label + '</strong> <span class="ps-hint">' + d.hint + '</span></span></li>';
    }).join('');

    printSheet.innerHTML = head +
      '<div class="ps-sec"><h2>진단 조건</h2><table class="ps-profile">' + profileRows + '</table></div>' +
      '<div class="ps-sec"><h2>추천 지원 트랙 (' + picks.length + '곳 · 적합도 순)</h2><ol class="ps-tracks">' + tracksHtml + '</ol></div>' +
      '<div class="ps-sec"><h2>준비 서류 체크리스트 (' + all.length + '개)</h2><ul class="ps-list">' + listHtml + '</ul></div>' +
      '<div class="ps-foot"><strong>※ 꼭 확인하세요.</strong> 본 체크리스트는 2026.12.29 확인 기준 공식 발표·공고를 바탕으로 한 안내이며, 최종 제출 서류·자격·한도·마감일은 반드시 해당 기관의 공식 공고문에서 확인하세요. 본 자료는 정부·공공기관과 무관한 민간 정보 도구이며 선정·지급을 보장하지 않습니다. · 지원금30초 · 에스지 금융교육컴퍼니</div>';
  }

  /* ---------------------------------------------------------------------- */
  /* Big text mode                                                          */
  /* ---------------------------------------------------------------------- */
  function applyBig() {
    htmlEl.setAttribute('data-big', big ? 'on' : 'off');
    if (bigToggle) bigToggle.setAttribute('aria-pressed', big ? 'true' : 'false');
  }

  /* ---------------------------------------------------------------------- */
  /* Events                                                                 */
  /* ---------------------------------------------------------------------- */
  quizBody.addEventListener('click', function (e) {
    var opt = e.target.closest ? e.target.closest('.opt') : null;
    if (opt) {
      selectOption(opt.getAttribute('data-q'), opt.getAttribute('data-v'));
      return;
    }
    var act = e.target.closest ? e.target.closest('[data-act="prev"]') : null;
    if (act && step > 0) {
      step--;
      save(STORE.step, step);
      renderQuiz();
    }
  });

  resultSection.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'copy') copyResult();
    else if (act === 'restart') restartQuiz();
    else if (act === 'to-checklist') {
      document.getElementById('checklist').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  chkBody.addEventListener('change', function (e) {
    var cb = e.target;
    if (!cb || cb.type !== 'checkbox') return;
    var id = cb.getAttribute('data-doc');
    if (cb.checked) checks[id] = true; else delete checks[id];
    save(STORE.checks, checks);
    updateChkSummary();
  });

  chkBody.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-act="goto-quiz"]') : null;
    if (btn) quizSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (btnReset) {
    btnReset.addEventListener('click', function () {
      checks = {};
      save(STORE.checks, checks);
      renderChecklist();
      showToast('체크 상태를 초기화했어요.');
    });
  }

  if (btnPrint) {
    btnPrint.addEventListener('click', function () {
      buildPrintSheet();
      window.print();
    });
  }

  if (bigToggle) {
    bigToggle.addEventListener('click', function () {
      big = !big;
      applyBig();
      save(STORE.big, big);
    });
  }

  window.addEventListener('beforeprint', buildPrintSheet);

  /* ---------------------------------------------------------------------- */
  /* Init                                                                   */
  /* ---------------------------------------------------------------------- */
  function init() {
    var loaded = load(STORE.answers, {});
    answers = (loaded && typeof loaded === 'object') ? loaded : {};
    Object.keys(LABELS).forEach(function (k) {
      if (answers[k] && !LABELS[k][answers[k]]) delete answers[k];
    });

    step = Number(load(STORE.step, 0));
    if (!isFinite(step) || step < 0 || step >= QUESTIONS.length) step = 0;

    phase = load(STORE.phase, 'quiz');
    if (phase !== 'result') phase = 'quiz';

    var loadedChecks = load(STORE.checks, {});
    checks = (loadedChecks && typeof loadedChecks === 'object') ? loadedChecks : {};

    big = !!load(STORE.big, false);
    applyBig();

    var complete = QUESTIONS.every(function (q) { return !!answers[q.key]; });
    if (phase === 'result' && complete) {
      renderResult();
    } else {
      phase = 'quiz';
      // 시작 위치: 마지막으로 풀던 문제, 없으면 첫 미답변 문제
      var firstUnanswered = 0;
      for (var i = 0; i < QUESTIONS.length; i++) {
        if (!answers[QUESTIONS[i].key]) { firstUnanswered = i; break; }
        firstUnanswered = i + 1;
      }
      if (firstUnanswered >= QUESTIONS.length) firstUnanswered = 0;
      if (!answers[QUESTIONS[step].key]) step = firstUnanswered > 0 ? firstUnanswered : 0;
      renderQuiz();
      renderChecklist();
    }
  }

  init();
})();
