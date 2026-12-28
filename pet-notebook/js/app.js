/* =========================================================
   펫수첩 - 우리 아이 건강수첩
   Standalone PWA · 100% client-side · localStorage persisted
   ========================================================= */
(function () {
  'use strict';

  /* ---------- error capture (used for QA) ---------- */
  window.__pnErrors = [];
  window.addEventListener('error', function (e) { window.__pnErrors.push(String(e.message || e.error)); });
  window.addEventListener('unhandledrejection', function (e) { window.__pnErrors.push(String(e.reason)); });

  var ICONS = window.PET_ICONS || {};
  var KEY = 'petnotebook.v1';
  var APP_VERSION = '2.2.0';

  /* ---------- tiny helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function uid(prefix) { return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDateKey(k) { var p = String(k).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, d.getDate()); }
  function dayDiff(dateStr) { return Math.round((parseDateKey(dateStr) - startOfDay(new Date())) / 86400000); }
  function trimNum(n) { return String(Math.round(Number(n) * 100) / 100); }
  function fmtWon(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDateShort(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')'; }
  function fmtSchedDate(dateStr) {
    var d = parseDateKey(dateStr);
    var y = d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + '년 ';
    return y + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')';
  }
  function fmtTime(ts) {
    var d = new Date(ts); var h = d.getHours(); var ap = h < 12 ? '오전' : '오후'; h = h % 12 || 12;
    return ap + ' ' + h + ':' + pad(d.getMinutes());
  }
  function fmtDateTimeLocal(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function relDayTag(k) {
    var diff = dayDiff(k);
    if (diff === 0) return '오늘';
    if (diff === -1) return '어제';
    if (diff === -2) return '그저께';
    return '';
  }
  function ageText(birthDate) {
    if (!birthDate) return '';
    var b = parseDateKey(birthDate); var t = new Date();
    var months = (t.getFullYear() - b.getFullYear()) * 12 + (t.getMonth() - b.getMonth());
    if (t.getDate() < b.getDate()) months--;
    if (months < 0) months = 0;
    var y = Math.floor(months / 12), m = months % 12;
    if (y === 0) return m + '개월';
    return m ? y + '살 ' + m + '개월' : y + '살';
  }

  /* ---------- domain constants ---------- */
  var TYPES = {
    meal:   { label: '식사', icon: 'soup',        color: '#D96B43', bg: '#FDEDE5', unit: 'g' },
    walk:   { label: '산책', icon: 'footprints',  color: '#1F4E3D', bg: '#E4EFE9', unit: '분' },
    potty:  { label: '배변', icon: 'toilet',      color: '#8A6A3B', bg: '#F5EDDD', unit: '' },
    play:   { label: '놀이', icon: 'gamepad-2',   color: '#6B934F', bg: '#EAF2E1', unit: '분' },
    water:  { label: '음수', icon: 'droplet',     color: '#3E7CA6', bg: '#E4F0F7', unit: 'ml' },
    weight: { label: '체중', icon: 'scale',       color: '#7A5BA6', bg: '#EEE8F7', unit: 'kg' },
    med:    { label: '약·영양제', icon: 'pill',    color: '#6F5A9E', bg: '#EFEAF7', unit: '회' },
    resp:   { label: '호흡수', icon: 'wind',      color: '#2F6F8F', bg: '#E3F0F5', unit: '회/분' },
    spend:  { label: '지출', icon: 'wallet',      color: '#B5532D', bg: '#FBEAE2', unit: '원' },
    photo:  { label: '사진', icon: 'camera',      color: '#B86A8C', bg: '#F9E8F0', unit: '' }
  };
  var QUICK_TYPES = ['meal', 'walk', 'potty', 'play', 'water', 'weight'];
  var DETAIL_TYPES = ['meal', 'walk', 'potty', 'play', 'water', 'weight', 'med', 'spend'];
  var CARE_ITEMS = [
    { key: 'breakfast', label: '아침 식사', icon: 'soup',       type: 'meal' },
    { key: 'dinner',    label: '저녁 식사', icon: 'utensils',   type: 'meal' },
    { key: 'walk',      label: '산책',      icon: 'footprints', type: 'walk' },
    { key: 'med',       label: '약·영양제', icon: 'pill',       type: 'med' }
  ];
  var FOOD_ACT = {
    dog: [
      { k: 'growth',  label: '성장기 (1살 미만)',  short: '성장기',     f: function (m) { return m != null && m < 4 ? 3.0 : 2.0; } },
      { k: 'adult_n', label: '성견 · 중성화',      short: '성견·중성화', f: function () { return 1.6; } },
      { k: 'adult_i', label: '성견 · 미중성',      short: '성견·미중성', f: function () { return 1.8; } },
      { k: 'diet',    label: '체중 감량',          short: '체중 감량',   f: function () { return 1.0; } },
      { k: 'senior',  label: '노령기 (8살 이상)',  short: '노령기',     f: function () { return 1.4; } }
    ],
    cat: [
      { k: 'growth',  label: '성장기 (1살 미만)',  short: '성장기',     f: function (m) { return m != null && m < 4 ? 2.5 : 2.0; } },
      { k: 'adult_n', label: '성묘 · 중성화',      short: '성묘·중성화', f: function () { return 1.2; } },
      { k: 'adult_i', label: '성묘 · 미중성',      short: '성묘·미중성', f: function () { return 1.4; } },
      { k: 'diet',    label: '체중 감량',          short: '체중 감량',   f: function () { return 0.8; } },
      { k: 'senior',  label: '노령기 (10살 이상)', short: '노령기',     f: function () { return 1.1; } }
    ]
  };
  var FOOD_UNIT = { '100g': 100, 'kg': 1000 };
  var SPECIES = {
    dog:   { label: '강아지', icon: 'dog' },
    cat:   { label: '고양이', icon: 'cat' },
    other: { label: '기타',   icon: 'paw' }
  };
  var GENDERS = { female: '암컷', male: '수컷' };
  var SPEND_CATS = ['사료·간식', '진료·접종', '미용', '용품', '기타'];
  var SPEND_COLORS = ['#6B934F', '#D96B43', '#B86A8C', '#3E7CA6', '#C2A15A'];
  var SCHED_CATS = {
    vaccine:    { label: '백신',    icon: 'syringe',       color: '#D96B43', bg: '#FDEDE5' },
    prevention: { label: '예방',    icon: 'shield-check',  color: '#1F4E3D', bg: '#E4EFE9' },
    checkup:    { label: '건강검진', icon: 'stethoscope',   color: '#3E7CA6', bg: '#E4F0F7' },
    grooming:   { label: '미용',    icon: 'scissors',      color: '#B86A8C', bg: '#F9E8F0' },
    other:      { label: '기타',    icon: 'calendar-days', color: '#8A6A3B', bg: '#F5EDDD' }
  };
  var SCHED_PRESETS = [
    { key: '종합백신',   cat: 'vaccine',    title: '종합백신',       days: 21 },
    { key: '광견병',     cat: 'vaccine',    title: '광견병 예방접종', days: 365 },
    { key: '심장사상충', cat: 'prevention', title: '심장사상충 예방약', days: 30 },
    { key: '내부구충',   cat: 'prevention', title: '내부구충 약',     days: 90 },
    { key: '건강검진',   cat: 'checkup',    title: '정기 건강검진',   days: 180 },
    { key: '미용',       cat: 'grooming',   title: '미용',            days: 28 }
  ];
  var FILTERS = [
    { k: 'all', label: '전체' }, { k: 'meal', label: '식사' }, { k: 'walk', label: '산책' },
    { k: 'potty', label: '배변' }, { k: 'play', label: '놀이' }, { k: 'water', label: '음수' },
    { k: 'weight', label: '체중' }, { k: 'med', label: '약·영양제' }, { k: 'resp', label: '호흡수' },
    { k: 'spend', label: '지출' }, { k: 'photo', label: '사진' }
  ];

  /* ---------- state ---------- */
  var state = null;
  var ui = { tab: 'home', filter: 'all' };
  var modalCtx = {};
  var pendingConfirm = null;
  var toastTimer = null;
  var vetDays = 7;

  function blankRecord(o) {
    return Object.assign({ id: uid('r'), petId: null, type: 'meal', ts: Date.now(), amount: null, spend: null, spendCat: null, memo: '', photo: null, care: null, by: null }, o || {});
  }
  function defaultState() {
    return { version: 2, seeded: true, pets: [], records: [], schedules: [], activePetId: null, settings: { bigFont: false, caregiver: '나' } };
  }

  function seed() {
    var now = new Date();
    var today = startOfDay(now);
    var sinceMid = now.getTime() - today.getTime();
    var S = 'pet_tori';

    var pets = [{
      id: S, sample: true, name: '또리', species: 'dog', breed: '포메라니안',
      birthDate: dateKey(addMonths(today, -15)), ageNote: '',
      gender: 'female', neutered: true, weight: 3.2,
      photo: 'assets/pet-default-pom.png', createdAt: now.getTime() - 60 * 86400000, feeding: null
    }];

    var records = [];
    function at(dayOffset, h, m) { var d = new Date(today); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.getTime(); }
    function todayAt(frac) { return today.getTime() + Math.max(20000, Math.floor(sinceMid * frac)); }

    // 6주치 돌봄 기록 — 최근 한 주는 음수·산책이 조금 줄어든 흐름 (진료실 요약 비교용)
    for (var i = 41; i >= 1; i--) {
      var recent = i <= 6;
      records.push(blankRecord({ petId: S, type: 'meal',  ts: at(-i, 7, 40),  amount: 80, memo: '아침 사료' }));
      records.push(blankRecord({ petId: S, type: 'meal',  ts: at(-i, 18, 30), amount: 80, memo: '저녁 사료' }));
      records.push(blankRecord({ petId: S, type: 'walk',  ts: at(-i, 8, 20),  amount: recent ? (i % 2 ? 30 : 25) : 42, memo: '동네 산책' }));
      records.push(blankRecord({ petId: S, type: 'potty', ts: at(-i, 8, 55),  memo: '소변' }));
      records.push(blankRecord({ petId: S, type: 'water', ts: at(-i, 13, 0),  amount: recent ? 120 : 150, memo: '' }));
      if (!recent) records.push(blankRecord({ petId: S, type: 'water', ts: at(-i, 18, 10), amount: 100, memo: '' }));
      if (i % 2 === 0) records.push(blankRecord({ petId: S, type: 'play', ts: at(-i, 20, 10), amount: recent ? 15 : 20, memo: '공놀이' }));
      if (i % 3 !== 0) records.push(blankRecord({ petId: S, type: 'potty', ts: at(-i, 19, 45), memo: '대변' }));
      if (i % 4 === 0) records.push(blankRecord({ petId: S, type: 'med', ts: at(-i, 9, 10), memo: '심장사상충 예방약' }));
    }

    records.push(blankRecord({ petId: S, type: 'meal',  ts: todayAt(0.22), amount: 80, memo: '아침 사료', care: 'breakfast', by: '나' }));
    records.push(blankRecord({ petId: S, type: 'potty', ts: todayAt(0.45), memo: '소변' }));
    records.push(blankRecord({ petId: S, type: 'water', ts: todayAt(0.66), amount: 100, memo: '' }));
    records.push(blankRecord({ petId: S, type: 'walk',  ts: todayAt(0.88), amount: 25, memo: '동네 한 바퀴', care: 'walk', by: '나' }));

    [[-40, 3.62], [-36, 3.58], [-32, 3.55], [-28, 3.5], [-24, 3.46], [-20, 3.42], [-16, 3.39], [-12, 3.36], [-8, 3.3], [-4, 3.24], [-1, 3.2]].forEach(function (w) {
      records.push(blankRecord({ petId: S, type: 'weight', ts: at(w[0], 9, 0), amount: w[1], memo: '' }));
    });
    [[-18, 24], [-11, 24], [-5, 26], [-1, 23]].forEach(function (rp) {
      records.push(blankRecord({ petId: S, type: 'resp', ts: at(rp[0], 22, 30), amount: rp[1], memo: '휴식 중 측정' }));
    });

    var spends = [
      { dom: 3,  cat: '사료·간식', amt: 32000, memo: '로얄캐닌 사료 2kg' },
      { dom: 10, cat: '진료·접종', amt: 55000, memo: '심장사상충 예방약' },
      { dom: 18, cat: '미용',      amt: 35000, memo: '부분 미용' },
      { dom: 24, cat: '용품',      amt: 18000, memo: '배변패드' }
    ];
    spends.forEach(function (sp, idx) {
      var d = new Date(now.getFullYear(), now.getMonth(), Math.min(sp.dom, now.getDate()), 11, 20, 0, 0);
      if (d.getTime() > now.getTime()) d = new Date(todayAt(0.8) - idx * 60000);
      records.push(blankRecord({ petId: S, type: 'spend', ts: d.getTime(), spend: sp.amt, spendCat: sp.cat, memo: sp.memo }));
    });

    records.push(blankRecord({ petId: S, type: 'photo', ts: at(-2, 14, 20), photo: 'assets/pet-default-pom.png', memo: '산책 다녀와서 한 컷' }));

    function dk(n) { return dateKey(addDays(today, n)); }
    var schedules = [
      { id: uid('s'), petId: S, cat: 'vaccine',    title: '광견병 추가 접종',   date: dk(-5), memo: '늦지 않게 가요', done: false, doneDate: null },
      { id: uid('s'), petId: S, cat: 'checkup',    title: '눈곱·귀 상태 점검',  date: dk(0),  memo: '주 1회 확인',  done: false, doneDate: null },
      { id: uid('s'), petId: S, cat: 'prevention', title: '심장사상충 예방약',  date: dk(3),  memo: '한 달마다 챙겨요', done: false, doneDate: null },
      { id: uid('s'), petId: S, cat: 'grooming',   title: '미용실 방문',        date: dk(9),  memo: '',             done: false, doneDate: null },
      { id: uid('s'), petId: S, cat: 'checkup',    title: '정기 건강검진',      date: dk(14), memo: '혈액검사 포함', done: false, doneDate: null },
      { id: uid('s'), petId: S, cat: 'vaccine',    title: '종합백신 1차',       date: dk(-25), memo: '',            done: true, doneDate: dk(-25) }
    ];

    return { version: 2, seeded: true, pets: pets, records: records, schedules: schedules, activePetId: S, settings: { bigFont: false, caregiver: '나' } };
  }

  function normalizeState(raw) {
    var src = raw && raw.data && typeof raw.data === 'object' ? raw.data : raw;
    var s = defaultState();
    if (!src || typeof src !== 'object') return s;
    s.pets = Array.isArray(src.pets) ? src.pets.filter(function (p) { return p && p.id; }).map(function (p) {
      return Object.assign({ id: p.id, sample: !!p.sample, name: p.name || '이름 없음', species: SPECIES[p.species] ? p.species : 'other', breed: p.breed || '', birthDate: p.birthDate || '', ageNote: p.ageNote || '', gender: p.gender || '', neutered: !!p.neutered, weight: p.weight == null || p.weight === '' ? null : Number(p.weight), photo: p.photo || null, createdAt: p.createdAt || Date.now(), feeding: p.feeding || null }, {});
    }) : [];
    s.records = Array.isArray(src.records) ? src.records.filter(function (r) { return r && TYPES[r.type]; }).map(function (r) {
      var ts = typeof r.ts === 'string' ? Date.parse(r.ts) : Number(r.ts);
      return Object.assign(blankRecord({}), r, { ts: isFinite(ts) ? ts : Date.now(), amount: r.amount == null || r.amount === '' ? null : Number(r.amount), spend: r.spend == null || r.spend === '' ? null : Number(r.spend), spendCat: r.spendCat || null, memo: r.memo || '', photo: r.photo || null, care: r.care || null, by: r.by || null });
    }) : [];
    s.schedules = Array.isArray(src.schedules) ? src.schedules.filter(function (x) { return x && x.id && x.date; }).map(function (x) {
      return { id: x.id, petId: x.petId || null, cat: SCHED_CATS[x.cat] ? x.cat : 'other', title: x.title || '일정', date: x.date, memo: x.memo || '', done: !!x.done, doneDate: x.doneDate || null };
    }) : [];
    s.activePetId = src.activePetId || (s.pets[0] ? s.pets[0].id : null);
    s.settings = Object.assign({ bigFont: false, caregiver: '나' }, src.settings || {});
    if (!s.settings.caregiver) s.settings.caregiver = '나';
    s.seeded = true;
    return s;
  }

  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) { state = seed(); save(); return; }
    try {
      var parsed = JSON.parse(raw);
      state = normalizeState(parsed);
    } catch (e) {
      state = seed(); save();
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { toast('저장 공간이 부족해요. 사진을 줄이거나 백업 후 정리해 주세요.'); return false; }
  }

  function activePet() {
    if (!state || !state.pets.length) return null;
    var p = state.pets.find(function (x) { return x.id === state.activePetId; });
    if (!p) { p = state.pets[0]; state.activePetId = p.id; }
    return p;
  }

  /* ---------- computations ---------- */
  function calcStreak(daySet) {
    var d = startOfDay(new Date());
    if (!daySet.has(dateKey(d))) d.setDate(d.getDate() - 1);
    var n = 0;
    while (daySet.has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function monthSpend(recs, now) {
    var y = now.getFullYear(), m = now.getMonth();
    var byCat = {}; SPEND_CATS.forEach(function (c) { byCat[c] = 0; });
    var total = 0;
    recs.forEach(function (r) {
      if (r.type !== 'spend') return;
      var d = new Date(r.ts);
      if (d.getFullYear() !== y || d.getMonth() !== m) return;
      var v = Number(r.spend) || 0; total += v;
      var c = SPEND_CATS.indexOf(r.spendCat) >= 0 ? r.spendCat : '기타';
      byCat[c] += v;
    });
    return { total: total, byCat: byCat };
  }
  function sortSchedulesOpen(list) {
    return list.slice().sort(function (a, b) { return a.date.localeCompare(b.date) || a.title.localeCompare(b.title); });
  }
  function recDetail(r) {
    if (r.type === 'spend') return fmtWon(r.spend || 0);
    if (r.amount == null) return '';
    if (r.type === 'weight') return trimNum(r.amount) + 'kg';
    if (r.type === 'meal') return trimNum(r.amount) + 'g';
    if (r.type === 'water') return trimNum(r.amount) + 'ml';
    if (r.type === 'walk' || r.type === 'play') return trimNum(r.amount) + '분';
    if (r.type === 'resp') return trimNum(r.amount) + '회/분';
    if (r.type === 'med') return trimNum(r.amount) + '회';
    return '';
  }
  function ddayBadge(dateStr, done) {
    if (done) return '<span class="dday done">완료</span>';
    var d = dayDiff(dateStr);
    if (d < 0) return '<span class="dday over">D+' + (-d) + ' 지남</span>';
    if (d === 0) return '<span class="dday today">오늘</span>';
    if (d <= 7) return '<span class="dday soon">D-' + d + '</span>';
    return '<span class="dday far">D-' + d + '</span>';
  }
  function petBadges(pet) {
    var sp = SPECIES[pet.species] || SPECIES.other;
    var out = [];
    out.push('<span class="badge primary">' + icon(sp.icon) + esc(sp.label) + (pet.breed ? ' · ' + esc(pet.breed) : '') + '</span>');
    var age = pet.birthDate ? ageText(pet.birthDate) : (pet.ageNote || '');
    if (age) out.push('<span class="badge">' + esc(age) + '</span>');
    if (pet.gender) out.push('<span class="badge">' + (GENDERS[pet.gender] || '') + '</span>');
    out.push('<span class="badge">' + (pet.neutered ? icon('check') + '중성화 완료' : '중성화 전') + '</span>');
    if (pet.weight) out.push('<span class="badge">' + icon('scale') + trimNum(pet.weight) + 'kg</span>');
    return out.join('');
  }

  /* =========================================================
     v2.0 helpers — clock, clipboard, care checklist, caregiver
     ========================================================= */
  function fmtClock(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function ageMonthsOf(birthDate) {
    if (!birthDate) return null;
    var b = parseDateKey(birthDate); var t = new Date();
    var months = (t.getFullYear() - b.getFullYear()) * 12 + (t.getMonth() - b.getMonth());
    if (t.getDate() < b.getDate()) months--;
    return Math.max(0, months);
  }
  function caregiverName() { return (state && state.settings && state.settings.caregiver) || '나'; }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-2000px'; ta.style.left = '-2000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(fallbackCopy(text)); });
        } else resolve(fallbackCopy(text));
      } catch (e) { resolve(fallbackCopy(text)); }
    });
  }
  function todayCareMap(petId) {
    var tk = dateKey(new Date());
    var map = {};
    state.records.forEach(function (r) {
      if (r.petId !== petId || !r.care) return;
      if (dateKey(new Date(r.ts)) !== tk) return;
      if (!map[r.care] || r.ts > map[r.care].ts) map[r.care] = r;
    });
    return map;
  }
  function careShareText(pet, map) {
    var d = new Date();
    var lines = ['[' + pet.name + ' 오늘 돌봄 현황 ' + (d.getMonth() + 1) + '/' + d.getDate() + ']'];
    CARE_ITEMS.forEach(function (c) {
      var r = map[c.key];
      if (r) {
        var by = r.by && r.by !== '나' ? ' · ' + r.by : '';
        lines.push('✅ ' + c.label + ' (' + fmtClock(r.ts) + by + ')');
      } else {
        lines.push('⬜ ' + c.label);
      }
    });
    lines.push('');
    lines.push('펫수첩에서 공유했어요 🐾');
    return lines.join('\n');
  }
  function toggleCare(key) {
    var pet = activePet(); if (!pet) return;
    var item = CARE_ITEMS.filter(function (c) { return c.key === key; })[0];
    if (!item) return;
    var map = todayCareMap(pet.id);
    if (map[key]) {
      var rid = map[key].id;
      state.records = state.records.filter(function (r) { return r.id !== rid; });
      save(); render();
      toast(item.label + ' 체크를 풀었어요');
      return;
    }
    var rec = blankRecord({ petId: pet.id, type: item.type, ts: Date.now(), amount: null, memo: item.label, care: key, by: caregiverName() });
    state.records.push(rec);
    if (!save()) { state.records = state.records.filter(function (r) { return r.id !== rec.id; }); return; }
    render();
    toast(item.label + ' 완료 · ' + fmtClock(rec.ts) + ' 기록했어요', {
      action: '되돌리기',
      onAction: function () {
        state.records = state.records.filter(function (r) { return r.id !== rec.id; });
        save(); render(); toast('방금 체크를 되돌렸어요');
      }
    });
  }
  function copyCareFlow() {
    var pet = activePet(); if (!pet) return;
    var text = careShareText(pet, todayCareMap(pet.id));
    copyText(text).then(function (ok) {
      if (ok) toast('오늘 돌봄 현황을 복사했어요 · 카카오톡에 붙여넣으세요', { duration: 3200 });
      else toast('복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.', { duration: 3200 });
    });
  }
  function openCaregiverModal() {
    modalCtx = { kind: 'caregiver' };
    openModal('<div class="sheet-head"><h3>기록자 이름</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="caregiver-hint">돌봄 체크를 완료할 때 누가 기록했는지 이름으로 남아요. 예: 엄마, 아빠, 남편, 나</p>' +
      '<form id="caregiverForm" novalidate><label class="field"><span>이름 (최대 10자)</span><input type="text" id="cg_name" maxlength="10" placeholder="예: 엄마" value="' + esc(caregiverName()) + '" autocomplete="off"></label>' +
      '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-forest">저장</button></div></form>');
  }
  function saveCaregiver() {
    var el = $('#cg_name'); var v = el ? String(el.value || '').trim().slice(0, 10) : '';
    if (!v) v = '나';
    state.settings.caregiver = v;
    save(); closeModal(); render();
    toast('기록자를 ' + v + '로 바꿨어요');
  }

  /* =========================================================
     v2.0 호흡수 30초 탭 카운터
     ========================================================= */
  function respStatus(rate) {
    if (rate < 30) return { cls: 'stable', label: '안정 범위', tip: '편안히 쉬는 중 정상 범위예요' };
    if (rate < 35) return { cls: 'watch', label: '관찰 권장', tip: '조용한 상태에서 한 번 더 재어 보세요' };
    return { cls: 'alert', label: '수의사 상담 권장', tip: '쉬는 중 반복되면 진료를 권해요' };
  }
  function respRingColor(cls) { return cls === 'stable' ? '#163F32' : (cls === 'watch' ? '#C99A32' : '#D4653F'); }
  function respGuideHTML(activeCls) {
    var rows = [
      { cls: 'stable', range: '< 30회/분', name: '안정 범위', desc: '편안히 쉬는 중 정상 범위예요' },
      { cls: 'watch',  range: '30~34회/분', name: '관찰 권장', desc: '조용한 상태에서 한 번 더 재어 보세요' },
      { cls: 'alert',  range: '35회/분 이상', name: '수의사 상담 권장', desc: '쉬는 중 반복되면 진료를 권해요' }
    ];
    return rows.map(function (r) {
      return '<div class="resp-guide-row g-' + r.cls + (activeCls === r.cls ? ' on' : '') + '"><span class="dot"></span><span class="rg-range">' + r.range + '</span><span><b>' + r.name + '</b> · ' + r.desc + '</span></div>';
    }).join('');
  }
  function respModalHTML() {
    var m = modalCtx;
    return '<div class="sheet-head"><h3>호흡수 재기</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="resp-intro">아이가 잠들었거나 편히 쉬고 있을 때, <b>숨을 쉴 때마다</b> 가운데 원을 눌러 주세요. 누르면 바로 측정이 시작돼요.</p>' +
      '<div class="seg-row two" role="group" aria-label="측정 시간">' +
        '<button type="button" class="seg-btn' + (m.dur === 30 ? ' on' : '') + '" data-action="resp-dur" data-v="30">30초 측정</button>' +
        '<button type="button" class="seg-btn' + (m.dur === 15 ? ' on' : '') + '" data-action="resp-dur" data-v="15">15초 빠른 측정</button>' +
      '</div>' +
      '<div class="resp-stage">' +
        '<div class="resp-ring" id="respRing" style="--p:0"><button type="button" class="resp-tap" id="respTap" data-action="resp-tap" aria-label="숨 쉴 때마다 누르기">' +
          '<span class="resp-count" id="respCount">0</span><span class="resp-label" id="respLabel">눌러서 시작</span></button></div>' +
        '<div class="resp-time" id="respTime">' + m.dur + '초 동안 · 아직 시작 전</div>' +
      '</div>' +
      '<div class="resp-result" id="respResult" hidden></div>' +
      '<button type="button" class="resp-hosp-btn" id="respHospBtn" data-action="open-hosp" data-mode="emergency" hidden>' + icon('hospital') + ' 가까운 24시 동물병원 찾기</button>' +
      '<div class="resp-guide" id="respGuide">' + respGuideHTML('') + '</div>' +
      '<div class="btn-row resp-actions"><button type="button" class="btn btn-outline" data-action="resp-reset">' + icon('rotate-ccw') + ' 다시 재기</button>' +
      '<button type="button" class="btn btn-primary" id="respSaveBtn" data-action="resp-save" disabled>' + icon('check') + ' 기록에 저장</button></div>' +
      '<p class="resp-note">휴식 중 정상 범위는 보통 분당 15~30회예요. 이 도구는 진단이 아니라 보호자 기록을 돕는 참고용이에요.</p>';
  }
  function openRespModal() {
    modalCtx = { kind: 'resp', dur: 30, count: 0, left: 30, running: false, done: false, timer: null, t0: 0, rate: null };
    openModal(respModalHTML());
  }
  function respReset(dur) {
    if (!modalCtx || modalCtx.kind !== 'resp') return;
    if (modalCtx.timer) clearInterval(modalCtx.timer);
    var d = dur || modalCtx.dur;
    modalCtx = { kind: 'resp', dur: d, count: 0, left: d, running: false, done: false, timer: null, t0: 0, rate: null };
    var sheet = $('#modalRoot .sheet');
    if (sheet) sheet.innerHTML = respModalHTML();
  }
  function respPaint() {
    var m = modalCtx; if (!m || m.kind !== 'resp') return;
    var ring = $('#respRing'), cnt = $('#respCount'), lbl = $('#respLabel'), tm = $('#respTime');
    if (!ring) return;
    if (cnt) cnt.textContent = String(m.count);
    ring.style.setProperty('--p', String(m.running ? Math.round((1 - m.left / m.dur) * 100) : 0));
    if (tm) tm.innerHTML = m.running ? ('남은 시간 <b>' + m.left.toFixed(1) + '초</b><small>숨을 들이쉴 때마다 누르세요</small>') : (m.dur + '초 동안 · 아직 시작 전');
    if (lbl) lbl.textContent = m.running ? '숨 횟수' : '눌러서 시작';
  }
  function respTap() {
    var m = modalCtx; if (!m || m.kind !== 'resp' || m.done) return;
    if (!m.running) {
      m.running = true; m.t0 = Date.now(); m.left = m.dur;
      m.timer = setInterval(respTick, 100);
    }
    m.count++;
    var ring = $('#respRing');
    if (ring) { ring.classList.remove('beat'); void ring.offsetWidth; ring.classList.add('beat'); }
    respPaint();
  }
  function respTick() {
    var m = modalCtx; if (!m || m.kind !== 'resp' || !m.running) return;
    m.left = Math.max(0, m.dur - (Date.now() - m.t0) / 1000);
    if (m.left <= 0) { m.left = 0; respFinish(); return; }
    respPaint();
  }
  function respFinish() {
    var m = modalCtx; if (!m || m.kind !== 'resp') return;
    if (m.timer) { clearInterval(m.timer); m.timer = null; }
    m.running = false; m.done = true;
    var ring = $('#respRing'); if (ring) ring.classList.add('done');
    var cnt = $('#respCount'), lbl = $('#respLabel'), tm = $('#respTime'), res = $('#respResult');
    if (!m.count) {
      m.rate = null;
      if (cnt) cnt.textContent = '0';
      if (lbl) lbl.textContent = '다시 재기';
      if (tm) tm.innerHTML = m.dur + '초 동안 <b>0회</b><small>숨 횟수를 세지 못했어요</small>';
      if (res) { res.className = 'resp-result watch'; res.hidden = false; res.innerHTML = '<div style="font-size:.84rem;font-weight:700;color:var(--muted)">숨 횟수가 기록되지 않았어요. 아래 <b>다시 재기</b>를 눌러 주세요.</div>'; }
      return;
    }
    m.rate = Math.round(m.count * 60 / m.dur);
    var st = respStatus(m.rate);
    if (ring) ring.style.setProperty('--p', '100');
    if (cnt) cnt.textContent = String(m.rate);
    if (lbl) lbl.textContent = '회/분';
    if (tm) tm.innerHTML = m.dur + '초 동안 <b>' + m.count + '회</b><small>측정 완료</small>';
    if (res) {
      res.className = 'resp-result ' + st.cls;
      res.hidden = false;
      res.innerHTML = '<div class="resp-rate"><b>' + m.rate + '</b><span>회/분</span></div>' +
        '<div class="resp-verdict"><span class="delta-badge" style="background:' + respRingColor(st.cls) + ';color:#fff">' + st.label + '</span><small>' + st.tip + '</small></div>';
    }
    var guide = $('#respGuide'); if (guide) guide.innerHTML = respGuideHTML(st.cls);
    var saveBtn = $('#respSaveBtn'); if (saveBtn) saveBtn.disabled = false;
    var hb = $('#respHospBtn'); if (hb) hb.hidden = !(st.cls === 'watch' || st.cls === 'alert');
    var tap = $('#respTap'); if (tap) tap.setAttribute('aria-label', '측정 결과 ' + m.rate + '회/분');
  }
  function respSaveFlow() {
    var m = modalCtx; if (!m || m.kind !== 'resp' || !m.done || !m.rate) return;
    var pet = activePet(); if (!pet) return;
    var rec = blankRecord({ petId: pet.id, type: 'resp', ts: Date.now(), amount: m.rate, memo: m.dur + '초 측정 · ' + m.count + '회' });
    state.records.push(rec);
    if (!save()) { state.records = state.records.filter(function (r) { return r.id !== rec.id; }); return; }
    var st = respStatus(m.rate);
    closeModal(); render();
    toast('호흡수 ' + m.rate + '회/분을 기록했어요 · ' + st.label);
  }

  /* =========================================================
     v2.0 맞춤 급여량·칼로리 계산기 (RER / DER)
     ========================================================= */
  function foodSpecies(d) { return d.species === 'cat' ? 'cat' : 'dog'; }
  function foodAutoActivity(species, months, neutered) {
    if (months != null) {
      if (months < 12) return 'growth';
      if (species === 'cat' && months >= 120) return 'senior';
      if (species !== 'cat' && months >= 96) return 'senior';
    }
    return neutered ? 'adult_n' : 'adult_i';
  }
  function foodActOf(list, k) {
    for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i];
    return list[1];
  }
  function foodCalcFrom(d) {
    var w = Number(d.weight);
    if (!isFinite(w) || w <= 0) return null;
    var sp = foodSpecies(d);
    var list = FOOD_ACT[sp];
    var act = foodActOf(list, d.activity);
    var std = list[1];
    var rer = 70 * Math.pow(w, 0.75);
    var factor = act.f(d.ageMonths);
    var stdFactor = std.f(d.ageMonths);
    var der = rer * factor;
    var kcal = Number(d.kcal);
    var per = FOOD_UNIT[d.kcalUnit] || 100;
    var kcal100 = (isFinite(kcal) && kcal > 0) ? kcal / per * 100 : null;
    var grams = kcal100 ? der / kcal100 * 100 : null;
    var meals = Math.max(1, Number(d.meals) || 2);
    return { w: w, sp: sp, act: act, std: std, rer: rer, factor: factor, stdFactor: stdFactor, der: der, kcal100: kcal100, grams: grams, perMeal: grams != null ? grams / meals : null, meals: meals };
  }
  function fmtG(g) { if (g == null || !isFinite(g)) return '—'; return g >= 100 ? String(Math.round(g)) : String(Math.round(g * 10) / 10); }
  function foodOutHTML(d) {
    var c = foodCalcFrom(d);
    if (!c) return '<div class="food-empty">' + icon('scale') + ' 몸무게를 입력하면 칼로리와 급여량을 바로 계산해 드려요.</div>';
    var diffPct = Math.round((c.factor / c.stdFactor - 1) * 100);
    var cmp;
    if (diffPct === 0) cmp = '<b>' + c.std.short + ' 표준 유지량</b> 기준이에요.';
    else if (diffPct < 0) cmp = c.std.short + ' 표준 유지량보다 <b>' + Math.abs(diffPct) + '% 적은</b> ' + c.act.short + ' 기준이에요.';
    else cmp = c.std.short + ' 표준 유지량보다 <b>' + diffPct + '% 많은</b> ' + c.act.short + ' 기준이에요.';
    return '<div class="food-out">' +
      '<div class="fo-label">1일 권장 칼로리</div>' +
      '<div class="fo-num"><b class="fo-kcal">' + Math.round(c.der) + '</b><span>kcal</span></div>' +
      '<div class="fo-sub">RER ' + Math.round(c.rer) + ' kcal × ' + c.factor.toFixed(1) + ' (' + c.act.short + ')</div>' +
      '<div class="food-out-grid">' +
        '<div><small>하루 총 급여량</small><b class="fo-grams">' + fmtG(c.grams) + '<em>g</em></b></div>' +
        '<div><small>한 끼 (' + c.meals + '회)</small><b class="fo-meal">' + fmtG(c.perMeal) + '<em>g</em></b></div>' +
      '</div>' +
      '<div class="food-compare">' + cmp + ' 사료 <b>' + (c.kcal100 != null ? Math.round(c.kcal100 * 10) / 10 + ' kcal/100g' : '—') + '</b> 기준</div>' +
    '</div>';
  }
  function renderFoodModal() {
    var m = modalCtx; if (!m || m.kind !== 'food') return;
    var d = m.draft;
    var pet = activePet();
    var list = FOOD_ACT[foodSpecies(d)];
    var sp = SPECIES[pet.species] || SPECIES.other;
    var area = sp.label + (pet.breed ? ' · ' + pet.breed : '');
    var html = '<div class="sheet-head"><h3>맞춤 급여량·칼로리 계산기</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="food-top">' + icon('sparkles') + '<span><b>' + esc(pet.name) + '</b> 프로필(' + esc(area) + (d.ageMonths != null ? ' · ' + esc(ageText(pet.birthDate)) : '') + (d.neutered ? ' · 중성화' : '') + ')로 기본값을 채웠어요.</span></div>' +
      '<div class="food-field"><span>몸무게</span><div class="input-unit"><input type="number" id="f_weight" data-food="weight" inputmode="decimal" step="0.1" min="0" placeholder="예: 3.2" value="' + esc(String(d.weight)) + '"><em>kg</em></div></div>' +
      '<div class="food-field"><span>활동 단계</span><div class="food-mini-chips">' +
        list.map(function (a) { return '<button type="button" class="chip' + (d.activity === a.k ? ' on' : '') + '" data-action="food-act" data-v="' + a.k + '">' + a.short + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="food-field"><span>사료 열량</span><div class="food-unit-row">' +
        '<div class="input-unit"><input type="number" id="f_kcal" data-food="kcal" inputmode="decimal" step="10" min="0" placeholder="예: 350" value="' + esc(String(d.kcal)) + '"><em>' + (d.kcalUnit === 'kg' ? 'kcal/kg' : 'kcal/100g') + '</em></div>' +
        '<div class="food-mini-chips food-unit-chips">' +
          '<button type="button" class="chip' + (d.kcalUnit === '100g' ? ' on' : '') + '" data-action="food-unit" data-v="100g">/100g</button>' +
          '<button type="button" class="chip' + (d.kcalUnit === 'kg' ? ' on' : '') + '" data-action="food-unit" data-v="kg">/kg</button>' +
        '</div>' +
      '</div></div>' +
      '<div class="food-field"><span>하루 급여 횟수</span><div class="food-mini-chips">' +
        [2, 3].map(function (n) { return '<button type="button" class="chip' + (Number(d.meals) === n ? ' on' : '') + '" data-action="food-meals" data-v="' + n + '">' + n + '회</button>'; }).join('') +
      '</div></div>' +
      '<div id="foodOutWrap">' + foodOutHTML(d) + '</div>' +
      '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="food-copy">' + icon('copy') + ' 식사 메모로 복사</button>' +
      '<button type="button" class="btn btn-primary" data-action="food-save">' + icon('check') + ' 급여 기준 저장</button></div>' +
      '<p class="food-note">RER(안정 시 에너지) = 70 × 몸무게(kg)^0.75, DER(1일 필요 열량) = RER × 활동 계수(AAHA·WSAVA 지침 참고). 실제 급여량은 체형과 활동량을 보며 조금씩 조절해 주세요.</p>';
    openModal(html);
  }
  function openFoodModal() {
    var pet = activePet(); if (!pet) return;
    var saved = pet.feeding && typeof pet.feeding === 'object' ? pet.feeding : null;
    var months = ageMonthsOf(pet.birthDate);
    var species = pet.species === 'cat' ? 'cat' : 'dog';
    var draft = {
      weight: String((saved && saved.weight) || pet.weight || ''),
      species: species,
      neutered: !!pet.neutered,
      ageMonths: months,
      activity: (saved && saved.activity) || foodAutoActivity(species, months, !!pet.neutered),
      kcal: (saved && saved.kcal) || '350',
      kcalUnit: (saved && saved.kcalUnit) || '100g',
      meals: (saved && saved.meals) || 2
    };
    modalCtx = { kind: 'food', draft: draft, saved: saved };
    renderFoodModal();
  }
  function syncFoodDraft() {
    if (!modalCtx || modalCtx.kind !== 'food') return;
    var d = modalCtx.draft;
    var w = $('#f_weight'); if (w) d.weight = w.value;
    var k = $('#f_kcal'); if (k) d.kcal = k.value;
  }
  function updateFoodOutputs() {
    if (!modalCtx || modalCtx.kind !== 'food') return;
    var wrap = $('#foodOutWrap'); if (wrap) wrap.innerHTML = foodOutHTML(modalCtx.draft);
  }
  function foodCopyText(pet, d) {
    var c = foodCalcFrom(d); if (!c) return null;
    return ['[' + pet.name + ' 하루 급여 기준]',
      '· 1일 권장 열량: ' + Math.round(c.der) + ' kcal (' + c.act.short + ' ' + c.factor.toFixed(1) + '배 · RER ' + Math.round(c.rer) + ' kcal)',
      (c.kcal100 != null ? '· ' + (Math.round(c.kcal100 * 10) / 10) + ' kcal/100g 사료 기준: 하루 ' + fmtG(c.grams) + 'g · 한 끼 ' + fmtG(c.perMeal) + 'g (' + c.meals + '회)' : '· 사료 열량을 입력하면 급여량(g)을 계산해 드려요.'),
      '· 몸무게 ' + trimNum(c.w) + 'kg',
      '펫수첩 급여량 계산기'].join('\n');
  }
  function foodCopyFlow() {
    var pet = activePet(); if (!pet) return;
    syncFoodDraft();
    var text = foodCopyText(pet, modalCtx.draft);
    if (!text) { toast('먼저 몸무게를 입력해 주세요'); return; }
    copyText(text).then(function (ok) {
      if (ok) toast('급여 기준을 복사했어요 · 메모에 붙여넣어 보세요', { duration: 3000 });
      else toast('복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.');
    });
  }
  function foodSaveFlow() {
    var pet = activePet(); if (!pet) return;
    syncFoodDraft();
    var d = modalCtx.draft;
    var c = foodCalcFrom(d);
    if (!c) { toast('먼저 몸무게를 입력해 주세요'); return; }
    pet.feeding = { weight: c.w, activity: d.activity, activityShort: c.act.short, kcal: String(d.kcal), kcalUnit: d.kcalUnit, meals: c.meals, der: Math.round(c.der), grams: Math.round(c.grams * 10) / 10, perMeal: Math.round(c.perMeal * 10) / 10, at: Date.now() };
    if (save()) toast(pet.name + ' 급여 기준을 저장했어요 · 하루 ' + fmtG(c.grams) + 'g');
  }

  /* =========================================================
     v2.0 진료실 요약 1장 (Vet Visit Summary)
     ========================================================= */
  function aggPeriod(recs, fromTs, toTs) {
    var o = { n: 0, activeDays: 0, mealN: 0, mealG: 0, mealGc: 0, waterN: 0, waterMl: 0, waterC: 0, walkN: 0, walkMin: 0, walkC: 0, pottyN: 0, playN: 0, playMin: 0, playC: 0, medN: 0, respSum: 0, respN: 0, weightLast: null, weightFirst: null, weightN: 0 };
    var daySet = {};
    recs.forEach(function (r) {
      if (r.ts < fromTs || r.ts >= toTs) return;
      o.n++;
      if (r.type !== 'spend' && r.type !== 'photo') daySet[dateKey(new Date(r.ts))] = 1;
      if (r.type === 'meal') { o.mealN++; if (r.amount != null) { o.mealG += Number(r.amount); o.mealGc++; } }
      else if (r.type === 'water') { o.waterN++; if (r.amount != null) { o.waterMl += Number(r.amount); o.waterC++; } }
      else if (r.type === 'walk') { o.walkN++; if (r.amount != null) { o.walkMin += Number(r.amount); o.walkC++; } }
      else if (r.type === 'potty') o.pottyN++;
      else if (r.type === 'play') { o.playN++; if (r.amount != null) { o.playMin += Number(r.amount); o.playC++; } }
      else if (r.type === 'med') o.medN++;
      else if (r.type === 'resp') { if (r.amount != null) { o.respSum += Number(r.amount); o.respN++; } }
      else if (r.type === 'weight') { if (r.amount != null) { o.weightN++; if (o.weightFirst == null) o.weightFirst = Number(r.amount); o.weightLast = Number(r.amount); } }
    });
    o.activeDays = Object.keys(daySet).length;
    return o;
  }
  function buildVetSummary(pet, days) {
    var recs = state.records.filter(function (r) { return r.petId === pet.id; }).sort(function (a, b) { return a.ts - b.ts; });
    var today = startOfDay(new Date());
    var curTo = addDays(today, 1).getTime();
    var curFrom = addDays(today, -(days - 1)).getTime();
    var prevFrom = addDays(today, -(days * 2 - 1)).getTime();
    var cur = aggPeriod(recs, curFrom, curTo);
    var prev = aggPeriod(recs, prevFrom, curFrom);
    var curDays = cur.activeDays || days, prevDays = prev.activeDays || days;
    var deltas = [];
    var push = function (o) { deltas.push(o); };

    if (cur.waterC && prev.waterC) {
      var cw = cur.waterMl / curDays, pw = prev.waterMl / prevDays, dw = (cw - pw) / pw * 100;
      if (Math.abs(dw) >= 20) push({ icon: 'droplet', pct: dw, title: '음수량이 평소보다 ' + Math.abs(Math.round(dw)) + '% ' + (dw < 0 ? '줄었어요' : '늘었어요'), sub: '지난 기간 하루 평균 ' + Math.round(pw) + 'ml → 최근 ' + Math.round(cw) + 'ml', status: 'watch', badge: '확인해 보세요' });
    }
    if (cur.mealGc && prev.mealGc) {
      var cm = cur.mealG / curDays, pm = prev.mealG / prevDays, dm = (cm - pm) / pm * 100;
      if (Math.abs(dm) >= 15) push({ icon: 'soup', pct: dm, title: '급여량이 평소보다 ' + Math.abs(Math.round(dm)) + '% ' + (dm < 0 ? '줄었어요' : '늘었어요'), sub: '지난 기간 하루 평균 ' + Math.round(pm) + 'g → 최근 ' + Math.round(cm) + 'g', status: 'watch', badge: '확인해 보세요' });
    }
    if (cur.walkC && prev.walkC) {
      var cwk = cur.walkMin / curDays, pwk = prev.walkMin / prevDays, dwk = (cwk - pwk) / pwk * 100;
      if (Math.abs(dwk) >= 20) push({ icon: 'footprints', pct: dwk, title: '산책 시간이 평소보다 ' + Math.abs(Math.round(dwk)) + '% ' + (dwk < 0 ? '줄었어요' : '늘었어요'), sub: '지난 기간 하루 평균 ' + Math.round(pwk) + '분 → 최근 ' + Math.round(cwk) + '분', status: 'watch', badge: '확인해 보세요' });
    }
    if (cur.playC && prev.playC) {
      var cpl = cur.playMin / curDays, ppl = prev.playMin / prevDays, dpl = (cpl - ppl) / ppl * 100;
      if (Math.abs(dpl) >= 25) push({ icon: 'gamepad-2', pct: dpl, title: '놀이 시간이 평소보다 ' + Math.abs(Math.round(dpl)) + '% ' + (dpl < 0 ? '줄었어요' : '늘었어요'), sub: '지난 기간 하루 평균 ' + Math.round(ppl) + '분 → 최근 ' + Math.round(cpl) + '분', status: 'watch', badge: '확인해 보세요' });
    }
    if (cur.pottyN && prev.pottyN) {
      var cpt = cur.pottyN / curDays, ppt = prev.pottyN / prevDays, dpt = (cpt - ppt) / ppt * 100;
      if (Math.abs(dpt) >= 30) push({ icon: 'toilet', pct: dpt, title: '배변 횟수가 평소보다 ' + Math.abs(Math.round(dpt)) + '% ' + (dpt < 0 ? '줄었어요' : '늘었어요'), sub: '지난 기간 하루 평균 ' + ppt.toFixed(1) + '회 → 최근 ' + cpt.toFixed(1) + '회', status: 'watch', badge: '확인해 보세요' });
    }
    if (cur.weightLast != null && prev.weightLast != null) {
      var dwg = cur.weightLast - prev.weightLast, dwp = dwg / prev.weightLast * 100;
      if (Math.abs(dwp) >= 3) push({ icon: 'scale', pct: dwp, title: '체중이 ' + trimNum(Math.abs(dwg)) + 'kg ' + (dwg < 0 ? '줄었어요' : '늘었어요'), sub: '지난 기간 ' + trimNum(prev.weightLast) + 'kg → 최근 ' + trimNum(cur.weightLast) + 'kg (' + Math.abs(dwp).toFixed(1) + '%)', status: Math.abs(dwp) >= 5 ? 'alert' : 'watch', badge: Math.abs(dwp) >= 5 ? '수의사와 상담' : '확인해 보세요' });
    }
    if (cur.respN) {
      var cra = cur.respSum / cur.respN;
      if (cra >= 35) push({ icon: 'wind', pct: 0, title: '평균 호흡수가 ' + Math.round(cra) + '회/분으로 높아요', sub: '쉬는 중 35회/분 이상이 반복되면 수의사 선생님께 상담해 보세요.', status: 'alert', badge: '수의사 상담 권장' });
      else if (prev.respN) {
        var pra = prev.respSum / prev.respN, dr = (cra - pra) / pra * 100;
        if (Math.abs(dr) >= 15) push({ icon: 'wind', pct: dr, title: '평균 호흡수가 평소보다 ' + Math.abs(Math.round(dr)) + '% ' + (dr < 0 ? '낮아요' : '높아요'), sub: '지난 기간 ' + Math.round(pra) + '회/분 → 최근 ' + Math.round(cra) + '회/분', status: 'watch', badge: '확인해 보세요' });
      }
    }
    deltas.sort(function (a, b) { var sa = a.status === 'alert' ? 0 : 1, sb = b.status === 'alert' ? 0 : 1; if (sa !== sb) return sa - sb; return Math.abs(b.pct || 0) - Math.abs(a.pct || 0); });

    var tiles = [
      { icon: 'scale', label: '체중', c: '#7A5BA6', val: cur.weightLast != null ? trimNum(cur.weightLast) : '—', unit: cur.weightLast != null ? 'kg' : '', sub: cur.weightN ? '최근 기록 ' + cur.weightN + '회' : '기록 없음' },
      { icon: 'soup', label: '식사', c: '#D4653F', val: cur.mealN ? (cur.mealN / curDays).toFixed(1) : '—', unit: cur.mealN ? '회/일' : '', sub: cur.mealGc ? '하루 평균 ' + Math.round(cur.mealG / curDays) + 'g' : '급여량 미기록' },
      { icon: 'droplet', label: '음수', c: '#3E7CA6', val: cur.waterC ? String(Math.round(cur.waterMl / curDays)) : '—', unit: cur.waterC ? 'ml/일' : '', sub: cur.waterN ? '하루 ' + (cur.waterN / curDays).toFixed(1) + '회' : '기록 없음' },
      { icon: 'footprints', label: '산책', c: '#163F32', val: cur.walkC ? String(Math.round(cur.walkMin / curDays)) : '—', unit: cur.walkC ? '분/일' : '', sub: cur.walkN ? '하루 ' + (cur.walkN / curDays).toFixed(1) + '회' : '기록 없음' },
      { icon: 'toilet', label: '배변', c: '#8A6A3B', val: cur.pottyN ? (cur.pottyN / curDays).toFixed(1) : '—', unit: cur.pottyN ? '회/일' : '', sub: '소변·대변 합계' },
      { icon: 'wind', label: '호흡수', c: '#2F6F8F', val: cur.respN ? String(Math.round(cur.respSum / cur.respN)) : '—', unit: cur.respN ? '회/분' : '', sub: cur.respN ? respStatus(cur.respSum / cur.respN).label : '측정 기록 없음' }
    ];
    return { cur: cur, prev: prev, deltas: deltas, tiles: tiles, recCount: cur.n, days: days, from: curFrom, to: curTo, hasPrev: prev.n > 0, activeDays: curDays };
  }
  function vetHTML(pet, days) {
    var s = buildVetSummary(pet, days);
    var fromD = new Date(s.from), toD = new Date(s.to - 1);
    var sp = SPECIES[pet.species] || SPECIES.other;
    var age = pet.birthDate ? ageText(pet.birthDate) : (pet.ageNote || '');
    var metaParts = [sp.label + (pet.breed ? ' · ' + pet.breed : '')];
    if (age) metaParts.push(age);
    if (pet.weight) metaParts.push(trimNum(pet.weight) + 'kg');
    var avatar = pet.photo ? '<img src="' + esc(pet.photo) + '" alt="">' : icon(sp.icon);
    var deltaHTML;
    if (s.deltas.length) {
      deltaHTML = '<div class="delta-list">' + s.deltas.map(function (dd) {
        return '<div class="delta-item ' + dd.status + '">' +
          '<span class="delta-ic">' + icon(dd.icon) + '</span>' +
          '<span class="delta-main"><span class="delta-title" style="display:block">' + esc(dd.title) + '</span><span class="delta-sub" style="display:block">' + esc(dd.sub) + '</span></span>' +
          '<span class="delta-badge">' + dd.badge + '</span>' +
        '</div>';
      }).join('') + '</div>';
    } else if (!s.hasPrev) {
      deltaHTML = '<div class="delta-list"><div class="delta-item stable"><span class="delta-ic">' + icon('clock') + '</span><span class="delta-main"><span class="delta-title" style="display:block">지난 기간 기록이 아직 없어요</span><span class="delta-sub" style="display:block">기록이 쌓이면 평소와 달라진 점을 자동으로 정리해 드려요.</span></span></div></div>';
    } else {
      deltaHTML = '<div class="delta-list"><div class="delta-item stable"><span class="delta-ic">' + icon('check') + '</span><span class="delta-main"><span class="delta-title" style="display:block">평소와 비슷하게 유지되고 있어요</span><span class="delta-sub" style="display:block">지난 ' + days + '일과 비교해 눈에 띄는 변화가 없어요.</span></span><span class="delta-badge">안정적</span></div></div>';
    }
    var tileHTML = '<div class="vet-grid">' + s.tiles.map(function (t) {
      return '<div class="vet-tile"><div class="vet-tile-top" style="--c:' + t.c + '">' + icon(t.icon) + t.label + '</div>' +
        '<div class="vet-tile-val">' + esc(t.val) + (t.unit ? '<small>' + t.unit + '</small>' : '') + '</div>' +
        '<div class="vet-tile-sub">' + esc(t.sub) + '</div></div>';
    }).join('') + '</div>';
    return '<div class="vet-page"><div class="vet-sheet">' +
      '<header class="vet-top"><div><span class="vet-kicker">VET VISIT SUMMARY</span><h2>진료실 요약 1장</h2></div>' +
        '<button type="button" class="vet-close" data-action="close-vet" aria-label="닫기">' + icon('x') + '</button></header>' +
      '<div class="vet-body">' +
        '<section class="vet-hero">' +
          '<div class="vet-pet"><div class="vet-avatar">' + avatar + '</div><div><h3>' + esc(pet.name) + '</h3><p>' + esc(metaParts.join(' · ')) + '</p></div></div>' +
          '<div class="vet-meta">최근 ' + days + '일 · ' + (fromD.getMonth() + 1) + '/' + fromD.getDate() + '(' + WD[fromD.getDay()] + ') ~ ' + (toD.getMonth() + 1) + '/' + toD.getDate() + '(' + WD[toD.getDay()] + ') · 기록 ' + s.recCount + '건</div>' +
          '<div class="seg-row two" role="group" aria-label="기간 선택">' +
            '<button type="button" class="seg-btn' + (days === 7 ? ' on' : '') + '" data-action="vet-period" data-days="7">최근 7일</button>' +
            '<button type="button" class="seg-btn' + (days === 30 ? ' on' : '') + '" data-action="vet-period" data-days="30">최근 30일</button>' +
          '</div>' +
        '</section>' +
        '<section class="vet-section"><h4>' + icon('heart-pulse') + '평소 대비 달라진 점<small>지난 ' + days + '일과 비교</small></h4>' + deltaHTML + '</section>' +
        '<section class="vet-section"><h4>' + icon('list-checks') + '최근 ' + days + '일 기록 요약</h4>' + tileHTML +
          (s.activeDays && s.activeDays < days ? '<p class="vet-note-line">기록이 있는 ' + s.activeDays + '일을 기준으로 하루 평균을 계산했어요.</p>' : '') + '</section>' +
        '<p class="vet-disclaimer">' + icon('info') + '<span>이 요약은 진단을 대신하지 않으며, 보호자가 기록한 원본을 정리한 자료입니다. 아이 상태가 걱정되면 수의사 선생님과 상담해 주세요.</span></p>' +
      '</div>' +
      '<div class="vet-bar">' +
        '<button type="button" class="btn btn-forest" data-action="vet-print">' + icon('printer') + ' 인쇄 / PDF 저장</button>' +
        '<button type="button" class="btn btn-outline" data-action="vet-copy">' + icon('copy') + ' 카톡 전송용 텍스트 복사</button>' +
      '</div>' +
    '</div></div>';
  }
  function renderVet() {
    var pet = activePet();
    var root = $('#vetRoot');
    if (!pet || !root) return;
    root.innerHTML = vetHTML(pet, vetDays);
    document.body.classList.add('vet-open');
    var page = root.querySelector('.vet-page'); if (page) page.scrollTop = 0;
  }
  function openVetSummary(days) {
    if (!activePet()) return;
    vetDays = days || 7;
    renderVet();
  }
  function closeVetSummary() {
    var root = $('#vetRoot'); if (root) root.innerHTML = '';
    document.body.classList.remove('vet-open');
  }
  function vetCopyText(pet, days) {
    var s = buildVetSummary(pet, days);
    var fromD = new Date(s.from), toD = new Date(s.to - 1);
    var lines = ['[' + pet.name + ' 진료실 요약 · 최근 ' + days + '일 (' + (fromD.getMonth() + 1) + '/' + fromD.getDate() + '~' + (toD.getMonth() + 1) + '/' + toD.getDate() + ')]'];
    s.tiles.forEach(function (t) {
      if (t.val === '—') return;
      lines.push('· ' + t.label + ': ' + t.val + t.unit + (t.sub && t.sub !== '기록 없음' ? ' (' + t.sub + ')' : ''));
    });
    lines.push('');
    lines.push('[평소 대비 달라진 점]');
    if (s.deltas.length) s.deltas.forEach(function (dd) { lines.push('· ' + dd.title + ' — ' + dd.sub); });
    else if (!s.hasPrev) lines.push('· 지난 기간 기록이 없어 비교하지 못했어요.');
    else lines.push('· 지난 기간과 비교해 눈에 띄는 변화가 없어요.');
    lines.push('');
    lines.push('※ 진단을 대신하지 않으며, 보호자가 기록한 원본을 정리한 자료입니다.');
    return lines.join('\n');
  }
  function vetCopyFlow() {
    var pet = activePet(); if (!pet) return;
    copyText(vetCopyText(pet, vetDays)).then(function (ok) {
      if (ok) toast('진료실 요약을 복사했어요 · 카카오톡에 붙여넣으세요', { duration: 3000 });
      else toast('복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.');
    });
  }

  /* =========================================================
     v2.0 펫수첩 PRO sheet (정직한 요금 안내 — 실제 결제 없음)
     ========================================================= */
  function proRow(label, free, pro) {
    var yes = function (on, gold) { return on ? '<span class="pc-cell pc-yes' + (gold ? ' gold' : '') + '">' + icon('check') + '</span>' : '<span class="pc-cell pc-no">' + icon('x') + '</span>'; };
    return '<div class="pc-row"><span>' + label + '</span>' + yes(free, false) + yes(pro, true) + '</div>';
  }
  function openProModal() {
    var rows = [
      ['1탭 기록 · 타임라인 · 사진 일기', true, true],
      ['접종·검진 일정 D-day · 캘린더(.ics)', true, true],
      ['통계 그래프 · CSV/JSON 백업', true, true],
      ['가족 돌봄 체크보드 · 카톡 현황 공유', false, true],
      ['진료실 요약 1장 (인쇄·PDF·텍스트)', false, true],
      ['호흡수 30초 측정·기록', false, true],
      ['맞춤 급여량·칼로리 계산기', false, true],
      ['가까운 동물병원 찾기 · 단골 병원 저장', true, true],
      ['새 케어 도구 우선 공개', false, true]
    ];
    var html = '<div class="pro-sheet">' +
      '<div class="pro-hero"><div class="pro-hero-top"><span class="pro-brand"><span class="pro-crown">' + icon('crown') + '</span>PET NOTEBOOK PRO</span>' +
        '<button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
        '<h2>펫수첩 PRO</h2><p>우리 아이의 평소를 기억하고, 진료실에서 바로 보여 주세요.</p></div>' +
      '<div class="pro-body">' +
        '<div class="pro-plans">' +
          '<div class="pro-plan"><span class="pp-name">월간</span><b>3,900<em>원/월</em></b><small>부담 없이 시작해요</small></div>' +
          '<div class="pro-plan featured"><span class="pro-tag">추천</span><span class="pp-name">연간</span><b>39,000<em>원/년</em></b><small>월 3,250원 꼴 · 2개월 무료</small></div>' +
        '</div>' +
        '<div class="pro-compare">' +
          '<div class="pc-row head"><span>기능</span><span class="pc-h">무료</span><span class="pc-h gold">PRO</span></div>' +
          rows.map(function (r) { return proRow(r[0], r[1], r[2]); }).join('') +
        '</div>' +
        '<div class="pro-notice">' + icon('lock') + '<div><b>지금은 결제가 일어나지 않아요</b><p>Google Play 정식 출시 후 앱 안에서 <b>Google Play 인앱 결제</b>로 PRO가 열려요. 출시 전인 지금 웹 버전에서는 PRO 기능을 모두 먼저 무료로 써 보실 수 있고, 어떤 요금도 청구되지 않아요.</p></div></div>' +
        '<button type="button" class="btn btn-forest btn-block pro-cta" data-action="close-modal">확인</button>' +
      '</div></div>';
    openModal(html);
  }

  /* =========================================================
     v2.2 가까운 동물병원 찾기 (내 위치·지역 → 지도 3종 실시간 검색) + 단골 병원 저장
     서버비 0 · API 키 0 · 가짜 병원 정보 0 (지도 앱 실시간 검색 결과로 바로 연결)
     ========================================================= */
  var HOSP_KEY = 'petnotebook.hospitals.v1';
  function hospList() {
    try {
      var raw = localStorage.getItem(HOSP_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (h) { return h && h.id && h.name; }).map(function (h) {
        return { id: String(h.id), name: String(h.name || ''), phone: String(h.phone || ''), address: String(h.address || ''), memo: String(h.memo || ''), createdAt: Number(h.createdAt) || Date.now() };
      });
    } catch (e) { return []; }
  }
  function hospStore(list) {
    try { localStorage.setItem(HOSP_KEY, JSON.stringify(list)); return true; }
    catch (e) { toast('저장 공간이 부족해 단골 병원을 저장하지 못했어요.'); return false; }
  }
  function hospFind(id) { return hospList().find(function (h) { return h.id === id; }) || null; }
  function telHref(phone) {
    var d = String(phone || '').replace(/[^0-9+]/g, '');
    return d ? 'tel:' + d : '';
  }
  function hospSearchQuery(mode) { return mode === 'emergency' ? '24시간 동물병원' : '동물병원'; }
  function hospLinks(m) {
    var q = hospSearchQuery(m.mode);
    var region = String(m.region || '').replace(/\s+/g, ' ').trim();
    var out = { naver: '', kakao: '', google: '', kind: 'none', label: '' };
    if (region) {
      var full = region + ' ' + q;
      out.naver = 'https://map.naver.com/p/search/' + encodeURIComponent(full);
      out.kakao = 'https://map.kakao.com/link/search/' + encodeURIComponent(full);
      out.google = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(full);
      out.kind = 'region'; out.label = full;
    } else if (m.coords) {
      var c = m.coords.lat.toFixed(5) + ',' + m.coords.lng.toFixed(5);
      out.naver = 'https://map.naver.com/p/search/' + encodeURIComponent(q);
      out.kakao = 'https://map.kakao.com/link/search/' + encodeURIComponent(q);
      out.google = 'https://www.google.com/maps/search/' + encodeURIComponent(q) + '/@' + c + ',14z';
      out.kind = 'coords'; out.label = '내 주변 ' + q;
    }
    return out;
  }
  function hospDirLinks(h) {
    var q = (h.name + (h.address ? ' ' + h.address : '')).trim();
    return {
      naver: 'https://map.naver.com/p/search/' + encodeURIComponent(q),
      kakao: 'https://map.kakao.com/link/search/' + encodeURIComponent(q)
    };
  }
  function hospLocMsg(m) {
    if (m.loc === 'locating') return { cls: 'locating', text: '위치를 확인하고 있어요…' };
    if (m.loc === 'ok' && m.coords) return { cls: 'ok', text: '현재 위치를 확인했어요 (' + m.coords.lat.toFixed(4) + ', ' + m.coords.lng.toFixed(4) + ' 부근)' };
    if (m.loc === 'denied') return { cls: 'warn', text: '위치 권한이 꺼져 있어요. 아래에 동·역·지역명을 적어 주시면 바로 찾아드릴게요.' };
    if (m.loc === 'error') return { cls: 'warn', text: (m.locMsg || '위치를 확인하지 못했어요.') + ' 아래에 동·역·지역명을 적어 주세요.' };
    return { cls: '', text: '한 번만 누르면 지금 있는 곳 기준으로 찾아드려요. (위치 정보는 저장하지 않아요)' };
  }
  function hospSumHTML(links, mode) {
    if (links.kind === 'none') return '<b>어디서 찾을까요?</b> 내 위치를 찾거나 동·역 이름을 입력해 주세요.';
    if (links.kind === 'coords') return '<b>내 주변 · ' + hospSearchQuery(mode) + '</b> 결과를 지도 앱에서 열어요';
    return '<b>' + esc(links.label) + '</b> 결과를 지도 앱에서 열어요';
  }
  function hospResHint(links) {
    if (links.kind === 'coords') return '내 위치 기준으로 지도를 열어요. 지도 앱에서 ‘주변’ 결과가 안 보이면 동·역 이름을 입력해 보세요.';
    if (links.kind === 'region') return '지도 앱이 새 창에서 열리고 ‘' + links.label + '’ 검색 결과를 보여줘요.';
    return '내 위치를 찾거나 지역명을 입력하면 지도 앱이 새 창에서 열려요.';
  }
  function hospMapBtn(key, name, links) {
    var badge = key === 'naver' ? 'N' : (key === 'kakao' ? 'K' : 'G');
    var on = !!links[key];
    return '<a class="hosp-map" id="hospMap-' + key + '" data-map="' + key + '" href="' + (on ? esc(links[key]) : '#') + '" target="_blank" rel="noopener noreferrer"' + (on ? '' : ' aria-disabled="true"') + '>' +
      '<span class="hm-badge hm-' + key + '" aria-hidden="true">' + badge + '</span>' +
      '<span class="hm-main"><b>' + name + '</b><small>지도에서 ‘' + esc(hospSearchQuery(modalCtx.mode)) + '’ 찾기</small></span>' +
      '<span class="hm-go">' + icon('chevron-right') + '</span></a>';
  }
  function hospCardHTML(h) {
    var dir = hospDirLinks(h);
    var tel = telHref(h.phone);
    return '<div class="hosp-card" data-hosp-id="' + esc(h.id) + '">' +
      '<div class="hc-top"><div class="hc-name">' + icon('hospital') + '<b>' + esc(h.name) + '</b></div>' +
        '<div class="hc-tools"><button type="button" class="mini-icon" data-action="hosp-edit" data-id="' + esc(h.id) + '" aria-label="단골 병원 수정">' + icon('pencil') + '</button>' +
        '<button type="button" class="mini-icon danger" data-action="hosp-del" data-id="' + esc(h.id) + '" aria-label="단골 병원 삭제">' + icon('trash-2') + '</button></div></div>' +
      (h.phone ? '<a class="hc-phone" href="' + esc(tel) + '">' + icon('phone') + '<span>' + esc(h.phone) + '</span></a>' : '') +
      (h.address ? '<div class="hc-line">' + icon('map-pin') + '<span>' + esc(h.address) + '</span></div>' : '') +
      (h.memo ? '<div class="hc-line">' + icon('file-text') + '<span>' + esc(h.memo) + '</span></div>' : '') +
      '<div class="hc-actions">' +
        (tel ? '<a class="btn btn-primary hc-call" href="' + esc(tel) + '" data-tel="' + esc(tel) + '">' + icon('phone') + ' 바로 전화 걸기</a>' : '') +
        '<div class="hc-dir-row">' +
          '<a class="btn btn-outline hc-dir" data-dir="naver" href="' + esc(dir.naver) + '" target="_blank" rel="noopener noreferrer">' + icon('navigation') + ' 네이버 길찾기</a>' +
          '<a class="btn btn-outline hc-dir" data-dir="kakao" href="' + esc(dir.kakao) + '" target="_blank" rel="noopener noreferrer">' + icon('navigation') + ' 카카오 길찾기</a>' +
        '</div>' +
        '<button type="button" class="btn btn-ghost hc-vet" data-action="hosp-vet">' + icon('clipboard-list') + ' 진료실 요약 열기</button>' +
      '</div></div>';
  }
  function hospFormHTML() {
    var d = modalCtx.edit || {};
    var isEdit = !!d.id;
    return '<form class="hosp-form" id="hospForm" novalidate>' +
      '<div class="hosp-form-head"><b>' + (isEdit ? '단골 병원 수정' : '단골 병원 추가') + '</b><span>이 기기에만 저장돼요</span></div>' +
      '<label class="field"><span>병원 이름 <em class="req">*</em></span><input type="text" id="hf_name" maxlength="40" autocomplete="off" placeholder="예: ○○동물병원" value="' + esc(d.name || '') + '"></label>' +
      '<label class="field"><span>전화번호 <em class="req">*</em></span><input type="tel" id="hf_phone" maxlength="20" inputmode="tel" autocomplete="off" placeholder="예: 031-123-4567" value="' + esc(d.phone || '') + '"></label>' +
      '<label class="field"><span>주소 (선택)</span><input type="text" id="hf_addr" maxlength="80" autocomplete="off" placeholder="예: 수지구 풍덕천로" value="' + esc(d.address || '') + '"></label>' +
      '<label class="field"><span>진료 메모 · 담당 수의사 (선택)</span><textarea id="hf_memo" maxlength="160" placeholder="예: 담당 ○○ 선생님 · 예방접종 3월">' + esc(d.memo || '') + '</textarea></label>' +
      '<div class="form-error" id="hospFormError" hidden></div>' +
      '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="hosp-cancel">취소</button><button type="submit" class="btn btn-forest">' + (isEdit ? '수정 저장' : '저장') + '</button></div>' +
    '</form>';
  }
  function hospSheetHTML() {
    var m = modalCtx;
    var links = hospLinks(m);
    var lmsg = hospLocMsg(m);
    var list = hospList();
    var pet = activePet();
    var editing = !!m.edit;
    var emergency = m.mode === 'emergency';
    var listHTML = '';
    if (editing) listHTML += hospFormHTML();
    if (!list.length && !editing) {
      listHTML += '<div class="hosp-empty" id="hospEmpty">' + icon('hospital') + '<div><b>저장한 단골 병원이 아직 없어요</b><span>자주 가는 동물병원을 추가해 두면 전화 걸기·길찾기·진료실 요약을 한 번에 열 수 있어요.</span></div></div>';
    } else if (list.length) {
      listHTML += '<div class="hosp-list" id="hospList">' + list.map(hospCardHTML).join('') + '</div>';
    }
    return '<div class="sheet-head"><h3>가까운 동물병원 찾기</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="seg-row two hosp-mode" role="group" aria-label="병원 종류">' +
        '<button type="button" class="seg-btn' + (!emergency ? ' on' : '') + '" data-action="hosp-mode" data-v="nearby" aria-pressed="' + (!emergency) + '">' + icon('stethoscope') + ' 가까운 동물병원</button>' +
        '<button type="button" class="seg-btn' + (emergency ? ' on' : '') + '" data-action="hosp-mode" data-v="emergency" aria-pressed="' + emergency + '">' + icon('moon') + ' 24시·야간 응급</button>' +
      '</div>' +
      '<div class="hosp-loc">' +
        '<button type="button" class="btn btn-forest btn-block hosp-geo" id="hospGeoBtn" data-action="hosp-geo"' + (m.loc === 'locating' ? ' disabled' : '') + '>' + icon('map-pin') + (m.loc === 'locating' ? ' 위치 확인 중…' : (m.loc === 'ok' ? ' 내 위치 다시 찾기' : ' 내 위치로 찾기')) + '</button>' +
        '<div class="hosp-loc-msg ' + lmsg.cls + '" id="hospLocMsg" role="status">' + esc(lmsg.text) + '</div>' +
        '<div class="hosp-or"><span>또는</span></div>' +
        '<label class="hosp-region-label" for="hospRegion">동·역·지역명 직접 입력</label>' +
        '<input class="hosp-region" type="text" id="hospRegion" data-hosp="region" autocomplete="off" maxlength="30" enterkeyhint="search" placeholder="예: 풍덕천동, 수지구청역" value="' + esc(m.region || '') + '">' +
        '<p class="hosp-hint">지역을 입력하면 그 동네로 바로 찾아요. (입력한 지역이 내 위치보다 우선해요)</p>' +
      '</div>' +
      '<div class="hosp-res" id="hospRes">' +
        '<div class="hosp-sum" id="hospSum">' + hospSumHTML(links, m.mode) + '</div>' +
        hospMapBtn('naver', '네이버지도', links) +
        hospMapBtn('kakao', '카카오맵', links) +
        hospMapBtn('google', '구글지도', links) +
        '<p class="hosp-hint" id="hospResHint">' + esc(hospResHint(links)) + '</p>' +
      '</div>' +
      '<div class="hosp-notice">' +
        '<span class="hn-ic">' + icon('circle-alert') + '</span>' +
        '<div class="hn-body"><b>내원 전 꼭 확인해 주세요</b>' +
          '<p>24시간 운영 여부·진료비는 지도 결과와 전화로 꼭 먼저 확인해 주세요. 내원 전 <b>진료실 요약 1장</b>을 복사해 두면 설명이 훨씬 빠릅니다.</p>' +
          (pet ? '<button type="button" class="hn-btn" data-action="hosp-vet">' + icon('clipboard-list') + ' 진료실 요약 1장 열기</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="section-head hosp-saved-head"><div><h3 class="section-title">단골 동물병원</h3><div class="section-sub">저장해 두면 전화·길찾기·진료실 요약을 한 번에 열어요</div></div>' +
        '<button type="button" class="btn btn-forest btn-sm" data-action="hosp-add"' + (editing ? ' disabled' : '') + '>' + icon('plus') + ' 병원 추가</button></div>' +
      listHTML;
  }
  function renderHospSheet() {
    var sheet = $('#modalRoot .sheet');
    if (sheet) sheet.innerHTML = hospSheetHTML();
    else openModal(hospSheetHTML());
  }
  function openHospitalSheet(mode) {
    closeModal();
    modalCtx = { kind: 'hosp', mode: mode === 'emergency' ? 'emergency' : 'nearby', region: '', coords: null, loc: 'idle', locMsg: '', edit: null };
    openModal(hospSheetHTML());
    var sheet = $('#modalRoot .sheet'); if (sheet) sheet.classList.add('hosp-sheet');
  }
  function focusHospRegion() {
    setTimeout(function () {
      var el = $('#hospRegion');
      if (el) { try { el.focus(); } catch (e) {} }
    }, 60);
  }
  function updateHospLinks() {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var links = hospLinks(modalCtx);
    var sum = $('#hospSum'); if (sum) sum.innerHTML = hospSumHTML(links, modalCtx.mode);
    var hint = $('#hospResHint'); if (hint) hint.textContent = hospResHint(links);
    ['naver', 'kakao', 'google'].forEach(function (k) {
      var a = document.getElementById('hospMap-' + k);
      if (!a) return;
      if (links[k]) { a.setAttribute('href', links[k]); a.removeAttribute('aria-disabled'); }
      else { a.setAttribute('href', '#'); a.setAttribute('aria-disabled', 'true'); }
    });
  }
  function hospGeoFlow() {
    if (!modalCtx || modalCtx.kind !== 'hosp' || modalCtx.loc === 'locating') return;
    var geo = navigator.geolocation;
    if (!geo) {
      modalCtx.loc = 'error'; modalCtx.locMsg = '이 브라우저에서는 위치 기능을 쓸 수 없어요.';
      renderHospSheet(); focusHospRegion(); return;
    }
    modalCtx.loc = 'locating'; modalCtx.locMsg = '';
    renderHospSheet();
    var done = false;
    var finish = function (loc, coords, msg) {
      if (done) return; done = true;
      if (!modalCtx || modalCtx.kind !== 'hosp') return;
      modalCtx.loc = loc; modalCtx.coords = coords || null; modalCtx.locMsg = msg || '';
      if (loc === 'ok') modalCtx.region = '';
      renderHospSheet();
      if (loc === 'ok') toast('현재 위치를 확인했어요 · 내 주변에서 찾아드릴게요');
      else focusHospRegion();
    };
    var onOk = function (pos) {
      var c = pos && pos.coords ? pos.coords : null;
      if (!c) { finish('error', null, '위치 정보를 받지 못했어요.'); return; }
      finish('ok', { lat: Number(c.latitude), lng: Number(c.longitude) });
    };
    var onErr = function (err) {
      var code = err && err.code;
      if (code === 1) finish('denied', null, '');
      else if (code === 3) finish('error', null, '위치 확인 시간이 초과됐어요.');
      else finish('error', null, '현재 위치를 확인하지 못했어요.');
    };
    try { geo.getCurrentPosition(onOk, onErr, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }); }
    catch (e) { finish('error', null, '현재 위치를 확인하지 못했어요.'); }
  }
  function hospEditStart(id) {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var h = id ? hospFind(id) : null;
    modalCtx.edit = h ? { id: h.id, name: h.name, phone: h.phone, address: h.address, memo: h.memo } : { id: null, name: '', phone: '', address: '', memo: '' };
    renderHospSheet();
    var el = $('#hf_name');
    if (el) { try { el.focus(); } catch (e) {} try { el.scrollIntoView({ block: 'center' }); } catch (e) {} }
  }
  function saveHospForm() {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var name = String(($('#hf_name') || {}).value || '').trim().slice(0, 40);
    var phone = String(($('#hf_phone') || {}).value || '').trim().slice(0, 20);
    var address = String(($('#hf_addr') || {}).value || '').trim().slice(0, 80);
    var memo = String(($('#hf_memo') || {}).value || '').trim().slice(0, 160);
    var err = $('#hospFormError');
    if (err) { err.hidden = true; err.textContent = ''; }
    if (!name) { showFormError('hospFormError', '병원 이름을 입력해 주세요.'); var f1 = $('#hf_name'); if (f1) f1.focus(); return; }
    if (phone.replace(/[^0-9]/g, '').length < 7) { showFormError('hospFormError', '전화번호를 정확히 입력해 주세요. (예: 031-123-4567)'); var f2 = $('#hf_phone'); if (f2) f2.focus(); return; }
    var list = hospList();
    var ed = modalCtx.edit || {};
    if (ed.id) {
      var it = list.find(function (h) { return h.id === ed.id; });
      if (it) { it.name = name; it.phone = phone; it.address = address; it.memo = memo; }
      else list.push({ id: uid('hosp'), name: name, phone: phone, address: address, memo: memo, createdAt: Date.now() });
    } else {
      list.push({ id: uid('hosp'), name: name, phone: phone, address: address, memo: memo, createdAt: Date.now() });
    }
    if (!hospStore(list)) return;
    modalCtx.edit = null;
    render();
    renderHospSheet();
    toast(ed.id ? '단골 병원 정보를 고쳤어요' : '단골 병원을 저장했어요 · 이제 전화 한 번으로 걸 수 있어요');
  }
  function hospDeleteFlow(id) {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var item = hospFind(id); if (!item) return;
    var ctx = modalCtx;
    confirmDialog({ title: '단골 병원을 삭제할까요?', message: '‘' + esc(item.name) + '’ 정보가 이 기기에서 지워져요.', confirmText: '삭제', danger: true }).then(function (ok) {
      modalCtx = ctx;
      if (ok) {
        var list = hospList().filter(function (h) { return h.id !== id; });
        hospStore(list);
        modalCtx.edit = null;
        render();
        renderHospSheet();
        toast('단골 병원을 삭제했어요');
      } else {
        renderHospSheet();
      }
    });
  }

  /* ---------- charts (pure SVG) ---------- */
  function chart7(recs) {
    var today = startOfDay(new Date());
    var days = []; var i;
    for (i = 6; i >= 0; i--) days.push(addDays(today, -i));
    var keys = days.map(dateKey);
    var counts = keys.map(function (k) { return recs.filter(function (r) { return dateKey(new Date(r.ts)) === k; }).length; });
    var W = 340, H = 196, top = 28, bottom = 38, left = 4, right = 4;
    var max = Math.max(4, Math.max.apply(null, counts));
    var plotH = H - top - bottom;
    var slot = (W - left - right) / 7;
    var bw = 24;
    var s = '';
    for (var g = 0; g <= 3; g++) {
      var gy = top + plotH - (plotH * g / 3);
      s += '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + gy + '" y2="' + gy + '" stroke="' + (g === 0 ? '#E2D8C8' : '#EFE7DB') + '" stroke-width="' + (g === 0 ? 1.5 : 1) + '" stroke-dasharray="' + (g === 0 ? '0' : '3 4') + '"/>';
    }
    counts.forEach(function (c, idx) {
      var cx = left + slot * idx + slot / 2;
      var h = c === 0 ? 0 : Math.max(6, plotH * c / max);
      var y = top + plotH - h;
      var isToday = idx === 6;
      var col = isToday ? '#D96B43' : '#BCD5C4';
      if (h > 0) {
        s += '<rect x="' + (cx - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="8" fill="' + col + '"/>';
        if (h > 12) s += '<rect x="' + (cx - bw / 2) + '" y="' + (y + 8) + '" width="' + bw + '" height="' + (h - 8) + '" fill="' + col + '"/>';
      }
      s += '<text x="' + cx + '" y="' + (y - 8) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + (isToday ? '#B44A22' : '#1F4E3D') + '">' + c + '</text>';
      var dl = isToday ? '오늘' : (days[idx].getMonth() + 1) + '/' + days[idx].getDate();
      s += '<text x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12" font-weight="' + (isToday ? 800 : 600) + '" fill="' + (isToday ? '#1F4E3D' : '#7A877F') + '">' + dl + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 7일 기록 횟수 막대그래프">' + s + '</svg>';
  }

  function spendChart(byCat) {
    var rows = SPEND_CATS.map(function (c, i) { return { name: c, val: byCat[c] || 0, color: SPEND_COLORS[i % SPEND_COLORS.length] }; });
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.val; })));
    var W = 340, rowH = 44, top = 6;
    var H = top + rows.length * rowH + 4;
    var trackX = 94, trackW = 160, valRight = W;
    var s = '';
    rows.forEach(function (r, i) {
      var cy = top + i * rowH + 20;
      s += '<text x="0" y="' + (cy + 4) + '" font-size="13" font-weight="700" fill="' + (r.val ? '#34463D' : '#A7B0A9') + '">' + r.name + '</text>';
      s += '<rect x="' + trackX + '" y="' + (cy - 7) + '" width="' + trackW + '" height="14" rx="7" fill="#F1EADF"/>';
      if (r.val) {
        var w = Math.max(10, trackW * r.val / max);
        s += '<rect x="' + trackX + '" y="' + (cy - 7) + '" width="' + w.toFixed(1) + '" height="14" rx="7" fill="' + r.color + '"/>';
      }
      s += '<text x="' + valRight + '" y="' + (cy + 4) + '" text-anchor="end" font-size="12.5" font-weight="800" fill="' + (r.val ? '#1F4E3D' : '#B3BAB4') + '">' + (r.val ? r.val.toLocaleString('ko-KR') + '원' : '0원') + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="이번 달 항목별 지출 막대그래프">' + s + '</svg>';
  }

  function weightChart(wRecs) {
    var items = wRecs.slice().sort(function (a, b) { return a.ts - b.ts; }).slice(-10);
    if (!items.length) return '';
    var W = 340, H = 200, L = 42, R = 18, T = 24, B = 32;
    var vals = items.map(function (r) { return Number(r.amount); });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max - min < 0.2) { var mid = (max + min) / 2; min = mid - 0.1; max = mid + 0.1; }
    var padV = (max - min) * 0.24; var lo = min - padV, hi = max + padV;
    var plotW = W - L - R, plotH = H - T - B;
    function X(i) { return items.length === 1 ? L + plotW / 2 : L + plotW * i / (items.length - 1); }
    function Y(v) { return T + plotH * (1 - (v - lo) / (hi - lo)); }
    var baseY = T + plotH;
    var s = '';
    [0, 0.5, 1].forEach(function (f) {
      var v = hi - (hi - lo) * f; var yy = Y(v);
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#EFE7DB" stroke-width="1" stroke-dasharray="3 4"/>';
      s += '<text x="' + (L - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#8D9A92">' + v.toFixed(1) + '</text>';
    });
    var pts = items.map(function (r, i) { return X(i).toFixed(1) + ',' + Y(Number(r.amount)).toFixed(1); });
    if (items.length > 1) {
      s += '<path d="M ' + X(0).toFixed(1) + ',' + baseY + ' L ' + pts.join(' L ') + ' L ' + X(items.length - 1).toFixed(1) + ',' + baseY + ' Z" fill="url(#pnwg)" opacity=".5"/>';
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#1F4E3D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    var lastI = items.length - 1;
    items.forEach(function (r, i) {
      var last = i === lastI;
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(Number(r.amount)).toFixed(1) + '" r="' + (last ? 5.5 : 4) + '" fill="' + (last ? '#D96B43' : '#FFFFFF') + '" stroke="' + (last ? '#FFFFFF' : '#1F4E3D') + '" stroke-width="' + (last ? 2.5 : 2.4) + '"/>';
    });
    var lx = X(lastI), ly = Y(vals[lastI]);
    s += '<text x="' + Math.min(lx, W - R).toFixed(1) + '" y="' + Math.min(ly + 24, baseY - 8).toFixed(1) + '" text-anchor="' + (lastI === 0 ? 'middle' : 'end') + '" font-size="13.5" font-weight="800" fill="#B44A22">' + trimNum(vals[lastI]) + 'kg</text>';
    var d0 = new Date(items[0].ts), d1 = new Date(items[lastI].ts);
    s += '<text x="' + L + '" y="' + (H - 8) + '" font-size="11.5" font-weight="600" fill="#8D9A92">' + (d0.getMonth() + 1) + '/' + d0.getDate() + '</text>';
    if (lastI > 0) s += '<text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#8D9A92">' + (d1.getMonth() + 1) + '/' + d1.getDate() + '</text>';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="체중 변화 꺾은선그래프"><defs><linearGradient id="pnwg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6B934F" stop-opacity=".55"/><stop offset="1" stop-color="#6B934F" stop-opacity="0"/></linearGradient></defs>' + s + '</svg>';
  }

  /* ---------- views ---------- */
  function renderPetBar() {
    var bar = $('#petBar');
    if (!bar) return;
    if (!state.pets.length) { bar.innerHTML = ''; bar.style.display = 'none'; return; }
    bar.style.display = '';
    bar.innerHTML = state.pets.map(function (p) {
      var on = p.id === state.activePetId;
      var ph = p.photo ? '<img src="' + esc(p.photo) + '" alt="">' : '<span class="chip-ph">' + icon((SPECIES[p.species] || SPECIES.other).icon) + '</span>';
      return '<button type="button" class="pet-chip' + (on ? ' active' : '') + '" data-action="switch-pet" data-id="' + esc(p.id) + '" aria-pressed="' + on + '">' + ph + '<span>' + esc(p.name) + '</span></button>';
    }).join('') + '<button type="button" class="pet-chip add" data-action="add-pet">' + icon('plus') + '<span>아이 추가</span></button>';
  }

  function renderNav() {
    document.querySelectorAll('.nav-item').forEach(function (b) {
      var on = b.dataset.tab === ui.tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  function render() {
    if (['home', 'records', 'schedules', 'stats'].indexOf(ui.tab) < 0) ui.tab = 'home';
    applyBig();
    renderPetBar();
    renderNav();
    var view = $('#view');
    if (ui.tab === 'home') view.innerHTML = viewHome();
    else if (ui.tab === 'records') view.innerHTML = viewRecords();
    else if (ui.tab === 'schedules') view.innerHTML = viewSchedules();
    else view.innerHTML = viewStats();
  }

  function emptyHome() {
    return '<section class="empty-hero">' +
      '<div class="eh-ic">' + icon('paw') + '</div>' +
      '<h2>우리 아이의 첫 기록을<br>시작해 볼까요?</h2>' +
      '<p>이름과 종류만 입력하면 바로 시작할 수 있어요. 가입이나 로그인은 필요 없어요.</p>' +
      '<button type="button" class="btn btn-primary" data-action="add-pet">' + icon('plus') + ' 반려동물 추가하기</button>' +
      '<button type="button" class="btn btn-ghost" data-action="reseed">' + icon('sparkles') + ' 샘플 데이터로 둘러보기</button>' +
      '</section>';
  }

  function emptyTab(title, ic) {
    return '<div class="page-head"><div><h2>' + title + '</h2><p>아직 반려동물이 없어요</p></div></div>' +
      '<div class="card empty-card">' + icon(ic || 'paw') + '<div>반려동물을 추가하면 여기에 기록이 쌓여요.</div><button type="button" class="btn btn-primary" data-action="add-pet">' + icon('plus') + ' 반려동물 추가하기</button></div>';
  }

  function viewHome() {
    var pet = activePet();
    if (!pet) return emptyHome();
    var now = new Date();
    var todayKey = dateKey(now);
    var recs = state.records.filter(function (r) { return r.petId === pet.id; });
    var todayCount = recs.filter(function (r) { return dateKey(new Date(r.ts)) === todayKey; }).length;
    var daySet = {};
    recs.forEach(function (r) { daySet[dateKey(new Date(r.ts))] = true; });
    var streakN = calcStreak({ has: function (k) { return !!daySet[k]; } });
    var photos = recs.filter(function (r) { return r.type === 'photo' && r.photo; }).sort(function (a, b) { return b.ts - a.ts; });
    var openS = sortSchedulesOpen(state.schedules.filter(function (s) { return s.petId === pet.id && !s.done; })).slice(0, 3);
    var ms = monthSpend(recs, now);
    var topCats = Object.keys(ms.byCat).filter(function (k) { return ms.byCat[k] > 0; }).sort(function (a, b) { return ms.byCat[b] - ms.byCat[a]; }).slice(0, 2);

    var heroPhoto = pet.photo
      ? '<img src="' + esc(pet.photo) + '" alt="' + esc(pet.name) + ' 사진">'
      : icon((SPECIES[pet.species] || SPECIES.other).icon);

    var quickHTML = QUICK_TYPES.map(function (t) {
      var T = TYPES[t];
      return '<button type="button" class="quick-btn" data-action="quick" data-type="' + t + '">' +
        '<span class="q-ic" style="--c:' + T.color + ';--bg:' + T.bg + '">' + icon(T.icon) + '</span>' +
        '<span>' + T.label + '</span></button>';
    }).join('');

    var careMap = todayCareMap(pet.id);
    var careHTML = '<div class="card care-card"><div class="care-grid">' + CARE_ITEMS.map(function (c) {
      var r = careMap[c.key];
      var done = !!r;
      var T = TYPES[c.type];
      var status = done ? (fmtClock(r.ts) + ' 완료' + (r.by ? ' · ' + esc(r.by) : '')) : '아직이에요';
      return '<button type="button" class="care-item' + (done ? ' done' : '') + '" data-action="toggle-care" data-key="' + c.key + '" aria-pressed="' + done + '">' +
        '<span class="care-ic" style="--c:' + T.color + ';--bg:' + T.bg + '">' + icon(c.icon) + '</span>' +
        '<span class="care-txt"><b>' + c.label + '</b><small>' + status + '</small></span>' +
        '<span class="care-check">' + (done ? icon('check') : '') + '</span>' +
      '</button>';
    }).join('') + '</div>' +
      '<button type="button" class="btn btn-forest care-share" data-action="copy-care">' + icon('message-circle') + ' 가족에게 오늘 현황 복사</button></div>';

    var toolsHTML = '<div class="tool-grid">' +
      '<button type="button" class="tool-card tool-feature" data-action="open-vet-summary">' +
        '<span class="tool-badge">' + icon('sparkles') + ' 수의사 선생님께 보여주세요</span>' +
        '<span class="tool-feature-row"><span class="tool-ic">' + icon('clipboard-list') + '</span><span><b>진료실 요약 1장</b><small>평소와 달라진 점을 자동으로 정리해 인쇄·카톡 전송</small></span></span>' +
        '<span class="tool-go">요약 만들기 ' + icon('arrow-right') + '</span>' +
      '</button>' +
      '<button type="button" class="tool-card" data-action="open-resp"><span class="tool-ic">' + icon('wind') + '</span><b>호흡수 재기</b><small>30초 탭으로 분당 호흡수를 재요</small></button>' +
      '<button type="button" class="tool-card" data-action="open-food"><span class="tool-ic">' + icon('calculator') + '</span><b>급여량 계산기</b><small>' + esc(pet.name) + ' 몸무게로 칼로리·그램 계산</small></button>' +
      '<button type="button" class="tool-card tool-hosp" data-action="open-hosp"><span class="tool-ic">' + icon('hospital') + '</span><span class="tool-hosp-main"><b>가까운 동물병원 찾기</b><small>24시 응급 · 단골 병원 전화</small></span><span class="tool-go-sm">' + icon('chevron-right') + '</span></button>' +
    '</div>';

    var schedHTML = openS.length ? '<div class="card list-card">' + openS.map(function (s) {
      var c = SCHED_CATS[s.cat] || SCHED_CATS.other;
      return '<button type="button" class="row-item row-btn" data-action="edit-sched" data-id="' + esc(s.id) + '">' +
        '<span class="row-ic" style="--c:' + c.color + ';--bg:' + c.bg + '">' + icon(c.icon) + '</span>' +
        '<span class="row-main"><span class="row-title">' + esc(s.title) + '</span><span class="row-sub">' + c.label + ' · ' + fmtSchedDate(s.date) + '</span></span>' +
        ddayBadge(s.date, s.done) + '</button>';
    }).join('') + '</div>'
      : '<div class="card empty-mini">' + icon('calendar-days') + '<div>예정된 접종·검진 일정이 없어요.</div><button type="button" class="btn btn-ghost btn-sm" data-action="add-sched">' + icon('plus') + ' 일정 추가</button></div>';

    var photoHTML = photos.length
      ? '<div class="photo-grid">' + photos.slice(0, 6).map(function (r) {
          return '<button type="button" class="photo-thumb" data-action="view-photo" data-id="' + esc(r.id) + '" aria-label="사진 크게 보기"><img src="' + esc(r.photo) + '" alt="사진 일기" loading="lazy"></button>';
        }).join('') + '</div>' +
        (photos.length > 6 ? '<button type="button" class="link-btn" data-action="tab-photo" style="margin:8px auto 0;display:flex">사진 ' + photos.length + '장 모두 보기' + icon('chevron-right') + '</button>' : '')
      : '<div class="photo-empty">' + icon('image') + '아직 사진이 없어요.<br>오른쪽 <b>사진 추가</b> 버튼으로 첫 사진을 남겨 보세요.</div>';

    return '' +
      '<section class="card hero">' +
        '<div class="hero-strip">' +
          '<span class="hero-eyebrow">PREMIUM HEALTH BOOK</span>' +
          '<button type="button" class="pro-pill" data-action="open-pro" aria-label="펫수첩 PRO 살펴보기">' + icon('crown') + 'PRO</button>' +
        '</div>' +
        '<div class="hero-body">' +
          '<div class="hero-top">' +
            '<div class="hero-photo">' + heroPhoto + '</div>' +
            '<div class="hero-info">' +
              '<div class="hero-name-row"><h1 class="hero-name">' + esc(pet.name) + '</h1>' +
                '<button type="button" class="icon-btn" data-action="edit-pet" aria-label="프로필 수정">' + icon('pencil') + '</button></div>' +
              '<div class="badges">' + petBadges(pet) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="stats-strip">' +
            '<div><div class="strip-num">' + recs.length + '<small>회</small></div><div class="strip-label">누적 기록</div></div>' +
            '<div><div class="strip-num">' + streakN + '<small>일</small></div><div class="strip-label">연속 기록</div></div>' +
            '<div><div class="strip-num">' + todayCount + '<small>회</small></div><div class="strip-label">오늘 기록</div></div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="section-head"><div><h3 class="section-title">오늘 밥 줬어?</h3><div class="section-sub">체크하면 기록에도 자동 저장돼요</div></div>' +
        '<button type="button" class="link-btn" data-action="edit-caregiver" aria-label="기록자 이름 바꾸기">' + icon('pencil') + '기록자 · ' + esc(caregiverName()) + '</button></div>' +
      careHTML +

      '<div class="section-head"><div><h3 class="section-title">케어 도구</h3><div class="section-sub">진료실·응급 상황에 바로 쓰는 4가지</div></div></div>' +
      toolsHTML +

      '<div class="section-head"><div><h3 class="section-title">빠른 1탭 기록</h3><div class="section-sub">한 번 누르면 바로 기록돼요</div></div></div>' +
      '<div class="quick-grid">' + quickHTML + '</div>' +
      '<button type="button" class="detail-btn" data-action="open-detail">' + icon('plus') + ' 자세히 기록 (메모·사진·금액)</button>' +

      '<div class="section-head"><div><h3 class="section-title">다가오는 접종·검진</h3><div class="section-sub">놓치지 않게 D-day로 알려드려요</div></div>' +
        '<button type="button" class="link-btn" data-action="tab" data-tab="schedules">전체 보기' + icon('chevron-right') + '</button></div>' +
      schedHTML +

      '<div class="section-head"><div><h3 class="section-title">사진 일기</h3><div class="section-sub">' + esc(pet.name) + '의 순간을 남겨요</div></div>' +
        '<button type="button" class="btn btn-forest btn-sm" data-action="add-photo">' + icon('camera') + ' 사진 추가</button></div>' +
      photoHTML +

      '<div class="section-head"><div><h3 class="section-title">이번 달 돌봄·병원 지출</h3><div class="section-sub">' + (now.getMonth() + 1) + '월에 쓴 비용</div></div>' +
        '<button type="button" class="link-btn" data-action="tab" data-tab="stats">통계' + icon('chevron-right') + '</button></div>' +
      '<div class="card spend-card">' +
        '<div class="spend-row">' +
          '<div class="spend-ic">' + icon('wallet') + '</div>' +
          '<div class="spend-main">' +
            '<div class="spend-label">' + (now.getMonth() + 1) + '월 총 지출</div>' +
            '<div class="spend-total">' + fmtWon(ms.total) + '</div>' +
            '<div class="spend-break">' + (topCats.length ? topCats.map(function (k) { return k + ' ' + fmtWon(ms.byCat[k]); }).join(' · ') : '아직 기록된 지출이 없어요') + '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="detail-btn" data-action="open-spend">' + icon('plus') + ' 지출 기록 추가</button>' +
      '</div>';
  }

  function recItem(r) {
    var T = TYPES[r.type];
    var detail = recDetail(r);
    var memoBits = [];
    if (r.type === 'spend' && r.spendCat) memoBits.push('<span class="cat-tag">' + esc(r.spendCat) + '</span>');
    if (r.memo) memoBits.push(esc(r.memo));
    return '<div class="tl-item">' +
      '<div class="tl-ic" style="--c:' + T.color + ';--bg:' + T.bg + '">' + icon(T.icon) + '</div>' +
      '<div class="tl-body">' +
        '<div class="tl-title" style="--c:' + T.color + '"><b>' + T.label + '</b>' + (detail ? ' · ' + detail : '') + '</div>' +
        (memoBits.length ? '<div class="tl-memo">' + memoBits.join(' ') + '</div>' : '') +
        (r.photo ? '<button type="button" class="tl-photo" data-action="view-photo" data-id="' + esc(r.id) + '" aria-label="사진 크게 보기"><img src="' + esc(r.photo) + '" alt="기록 사진" loading="lazy"></button>' : '') +
      '</div>' +
      '<div class="tl-side">' +
        '<div class="tl-time">' + fmtTime(r.ts) + '</div>' +
        '<div class="tl-actions">' +
          '<button type="button" class="mini-icon" data-action="edit-record" data-id="' + esc(r.id) + '" aria-label="수정">' + icon('pencil') + '</button>' +
          '<button type="button" class="mini-icon danger" data-action="delete-record" data-id="' + esc(r.id) + '" aria-label="삭제">' + icon('trash-2') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function viewRecords() {
    var pet = activePet();
    if (!pet) return emptyTab('기록', 'notebook-pen');
    var all = state.records.filter(function (r) { return r.petId === pet.id; });
    var filter = ui.filter || 'all';
    var recs = all.filter(function (r) {
      if (filter === 'all') return true;
      if (filter === 'spend') return r.type === 'spend' || (Number(r.spend) > 0);
      return r.type === filter;
    });
    recs.sort(function (a, b) { return b.ts - a.ts; });

    var chips = FILTERS.map(function (f) {
      return '<button type="button" class="chip' + (filter === f.k ? ' on' : '') + '" data-action="set-filter" data-filter="' + f.k + '">' + (f.k === 'all' ? '' : icon(TYPES[f.k].icon)) + f.label + '</button>';
    }).join('');

    var groups = [];
    var curKey = null, cur = null;
    recs.forEach(function (r) {
      var k = dateKey(new Date(r.ts));
      if (k !== curKey) { curKey = k; cur = { key: k, items: [] }; groups.push(cur); }
      cur.items.push(r);
    });

    var body = '';
    if (!recs.length) {
      body = '<div class="card empty-card">' + icon('notebook-pen') + '<div>' + (filter === 'all' ? '아직 기록이 없어요. 홈에서 1탭으로 남겨 보세요.' : '이 항목의 기록이 아직 없어요.') + '</div><button type="button" class="btn btn-primary btn-sm" data-action="tab" data-tab="home">홈에서 기록하기</button></div>';
    } else {
      body = groups.map(function (g) {
        var d = parseDateKey(g.key);
        var tag = relDayTag(g.key);
        return '<div class="tl-date">' + fmtDateShort(d) + (tag ? '<small>' + tag + '</small>' : '') + '</div>' +
          '<div class="tl-card">' + g.items.map(recItem).join('') + '</div>';
      }).join('');
    }

    return '<div class="page-head"><div><h2>기록</h2><p>' + esc(pet.name) + ' · ' + (filter === 'all' ? '전체 ' + all.length + '개' : recs.length + '개') + '</p></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="export-csv">' + icon('download') + ' CSV 내보내기</button></div>' +
      '<div class="chip-scroll" role="tablist" aria-label="기록 필터">' + chips + '</div>' + body;
  }

  function schedCard(s) {
    var c = SCHED_CATS[s.cat] || SCHED_CATS.other;
    return '<div class="sched-card' + (s.done ? ' done' : '') + '">' +
      '<div class="sched-top">' +
        '<button type="button" class="check-btn" data-action="toggle-sched" data-id="' + esc(s.id) + '" role="checkbox" aria-checked="' + (s.done ? 'true' : 'false') + '" aria-label="' + esc(s.title) + ' 완료 표시"><span class="check-dot' + (s.done ? ' on' : '') + '">' + (s.done ? icon('check') : '') + '</span></button>' +
        '<div class="sched-main">' +
          '<div class="sched-title">' + esc(s.title) + '</div>' +
          '<div class="sched-meta"><span class="sched-cat" style="--c:' + c.color + '">' + icon(c.icon) + c.label + '</span><span>·</span><span>' + fmtSchedDate(s.date) + '</span></div>' +
          (s.memo ? '<div class="sched-memo">' + esc(s.memo) + '</div>' : '') +
        '</div>' +
        ddayBadge(s.date, s.done) +
      '</div>' +
      '<div class="sched-actions">' +
        '<button type="button" class="mini-btn" data-action="ics-sched" data-id="' + esc(s.id) + '">' + icon('calendar-plus') + ' 캘린더 저장 (.ics)</button>' +
        '<button type="button" class="mini-btn" data-action="edit-sched" data-id="' + esc(s.id) + '">' + icon('pencil') + ' 수정</button>' +
        '<button type="button" class="mini-btn danger" data-action="delete-sched" data-id="' + esc(s.id) + '">' + icon('trash-2') + ' 삭제</button>' +
      '</div>' +
    '</div>';
  }

  function viewSchedules() {
    var pet = activePet();
    if (!pet) return emptyTab('일정', 'calendar-days');
    var all = state.schedules.filter(function (s) { return s.petId === pet.id; });
    var open = sortSchedulesOpen(all.filter(function (s) { return !s.done; }));
    var done = all.filter(function (s) { return s.done; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var savedHosp = hospList().length;
    var hospQuick = '<button type="button" class="hosp-quick" data-action="open-hosp">' +
      '<span class="hq-ic">' + icon('hospital') + '</span>' +
      '<span class="hq-main"><b>단골·가까운 병원</b><small>' + (savedHosp ? '단골 병원 ' + savedHosp + '곳 저장됨 · 가까운 병원 찾기' : '가까운 동물병원 · 24시 응급 찾기') + '</small></span>' +
      '<span class="hq-go">' + icon('chevron-right') + '</span></button>';
    return '<div class="page-head"><div><h2>일정</h2><p>' + esc(pet.name) + ' · 예정 ' + open.length + '개 · 완료 ' + done.length + '개</p></div>' +
      '<button type="button" class="btn btn-forest btn-sm" data-action="add-sched">' + icon('plus') + ' 일정 추가</button></div>' +
      hospQuick +
      (open.length ? '<button type="button" class="btn btn-ghost btn-sm ics-all" data-action="ics-all">' + icon('calendar-plus') + ' 예정된 일정 모두 캘린더에 저장 (.ics)</button>' : '') +
      '<div class="sched-list">' +
      (open.length ? open.map(schedCard).join('') : '<div class="card empty-card">' + icon('calendar-days') + '<div>예정된 일정이 없어요.<br>접종·검진·미용 일정을 추가해 보세요.</div></div>') +
      '</div>' +
      (done.length ? '<div class="section-head"><div><h3 class="section-title">완료한 일정</h3></div></div><div class="sched-list">' + done.map(schedCard).join('') + '</div>' : '');
  }

  function viewStats() {
    var pet = activePet();
    if (!pet) return emptyTab('통계', 'chart-column');
    var recs = state.records.filter(function (r) { return r.petId === pet.id; });
    var now = new Date();

    var today = startOfDay(now);
    var total7 = 0;
    var keys7 = [];
    for (var i = 6; i >= 0; i--) keys7.push(dateKey(addDays(today, -i)));
    keys7.forEach(function (k) { total7 += recs.filter(function (r) { return dateKey(new Date(r.ts)) === k; }).length; });

    var ms = monthSpend(recs, now);
    var wRecs = recs.filter(function (r) { return r.type === 'weight' && r.amount != null; }).sort(function (a, b) { return a.ts - b.ts; });
    var latestW = wRecs.length ? wRecs[wRecs.length - 1].amount : null;
    var hasSample = state.pets.some(function (p) { return p.sample; });

    return '<div class="page-head"><div><h2>통계</h2><p>' + esc(pet.name) + '의 기록을 한눈에</p></div></div>' +

      '<div class="card vet-cta">' +
        '<span class="vet-cta-ic">' + icon('clipboard-list') + '</span>' +
        '<span class="vet-cta-main"><b>진료실 요약 1장</b><small>평소와 달라진 점을 자동 정리 · 인쇄·PDF·카톡 전송</small></span>' +
        '<button type="button" class="btn" data-action="open-vet-summary">' + icon('printer') + '만들기</button>' +
      '</div>' +

      '<div class="stat-card">' +
        '<div class="stat-head"><h3>최근 7일 기록</h3><span class="stat-figure">총 ' + total7 + '회</span></div>' +
        chart7(recs) +
        '<p class="stat-note">1탭 기록과 자세히 기록을 모두 포함했어요.</p>' +
      '</div>' +

      '<div class="stat-card">' +
        '<div class="stat-head"><h3>이번 달 항목별 지출</h3><span class="stat-figure">' + fmtWon(ms.total) + '</span></div>' +
        (ms.total ? spendChart(ms.byCat) : '<div class="empty-mini">' + icon('wallet') + '<div>이번 달 지출 기록이 없어요.</div></div>') +
        '<p class="stat-note">' + (now.getMonth() + 1) + '월 1일 ~ 오늘 · 지출 기록을 합산했어요.</p>' +
      '</div>' +

      '<div class="stat-card">' +
        '<div class="stat-head"><h3>체중 변화</h3><span class="stat-figure">' + (latestW != null ? trimNum(latestW) + 'kg' : '—') + '</span></div>' +
        (wRecs.length ? weightChart(wRecs) : '<div class="empty-mini">' + icon('scale') + '<div>체중을 기록하면 변화 그래프가 그려져요.</div></div>') +
        '<p class="stat-note">최근 체중 기록 ' + wRecs.length + '개를 보여드려요.</p>' +
      '</div>' +

      '<div class="stat-card">' +
        '<div class="stat-head"><h3>데이터 관리</h3></div>' +
        '<p class="stat-note" style="margin-top:0">모든 기록은 이 기기에만 저장돼요. 기기를 바꾸기 전에는 백업 파일을 만들어 두세요.</p>' +
        '<div class="manage-grid">' +
          '<button type="button" class="btn btn-outline" data-action="export-json">' + icon('download') + ' 백업 내보내기</button>' +
          '<button type="button" class="btn btn-outline" data-action="import-json">' + icon('upload') + ' 백업 불러오기</button>' +
          (hasSample ? '<button type="button" class="btn btn-ghost span2" data-action="clear-sample">' + icon('sparkles') + ' 샘플 데이터 지우기</button>' : '') +
          '<button type="button" class="btn btn-danger span2" data-action="reset-all">' + icon('rotate-ccw') + ' 전체 데이터 초기화</button>' +
        '</div>' +
      '</div>' +

      '<button type="button" class="pro-banner" data-action="open-pro">' +
        '<span class="pb-ic">' + icon('crown') + '</span>' +
        '<span class="pb-main"><b>펫수첩 PRO</b><small>가족 돌봄 공유 · 진료실 요약 · 케어 도구를 한곳에</small></span>' +
        '<span class="pb-go">살펴보기' + icon('chevron-right') + '</span>' +
      '</button>' +

      '<div class="app-foot"><a href="privacy.html">개인정보 처리방침</a><span>·</span><span>펫수첩 v' + APP_VERSION + '</span><span>·</span><span>이 기기에만 저장</span></div>';
  }

  /* ---------- modal plumbing ---------- */
  function openModal(html, center) {
    var root = $('#modalRoot');
    root.innerHTML = '<div class="modal-backdrop' + (center ? ' center' : '') + '" data-action="backdrop"><div class="sheet" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    if (modalCtx && modalCtx.timer) { clearInterval(modalCtx.timer); modalCtx.timer = null; }
    $('#modalRoot').innerHTML = '';
    document.body.classList.remove('modal-open');
    if (pendingConfirm) { var fn = pendingConfirm; pendingConfirm = null; fn(false); }
    modalCtx = {};
  }
  function confirmDialog(opts) {
    return new Promise(function (resolve) {
      pendingConfirm = resolve;
      openModal('<h3 class="sheet-title">' + opts.title + '</h3><p class="confirm-msg">' + opts.message + '</p>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="confirm-no">' + (opts.cancelText || '취소') + '</button>' +
        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger-solid' : 'btn-primary') + '" data-action="confirm-yes">' + (opts.confirmText || '확인') + '</button></div>', true);
    });
  }
  function showFormError(id, msg) {
    var el = document.getElementById(id);
    if (el) { el.textContent = msg; el.hidden = false; }
  }

  /* ---------- toast / lightbox ---------- */
  function hideToast() {
    var root = $('#toastRoot'); if (root) root.innerHTML = '';
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  }
  function toast(msg, opts) {
    opts = opts || {};
    var root = $('#toastRoot');
    if (toastTimer) clearTimeout(toastTimer);
    root.innerHTML = '<div class="toast' + (opts.action ? '' : ' plain') + '"><span>' + esc(msg) + '</span>' +
      (opts.action ? '<button type="button" id="toastAction">' + esc(opts.action) + '</button>' : '') + '</div>';
    if (opts.action) {
      var b = $('#toastAction');
      if (b) b.addEventListener('click', function () { hideToast(); if (opts.onAction) opts.onAction(); });
    }
    toastTimer = setTimeout(hideToast, opts.duration || (opts.action ? 6000 : 2600));
  }
  function openLightbox(src, caption) {
    $('#lightboxRoot').innerHTML = '<div class="lightbox" data-action="close-lightbox" role="dialog" aria-modal="true" aria-label="사진 크게 보기">' +
      '<button type="button" class="lb-close" data-action="close-lightbox" aria-label="닫기">' + icon('x') + '</button>' +
      '<img src="' + esc(src) + '" alt="사진 크게 보기">' +
      (caption ? '<div class="lb-cap">' + esc(caption) + '</div>' : '') + '</div>';
    document.body.classList.add('modal-open');
  }
  function closeLightbox() {
    $('#lightboxRoot').innerHTML = '';
    if (!$('#modalRoot').innerHTML) document.body.classList.remove('modal-open');
  }

  /* ---------- image processing ---------- */
  function resizeImage(file, maxSize, quality, square) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) { reject(new Error('not-image')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
          if (square) { var s = Math.min(sw, sh); sx = (sw - s) / 2; sy = (sh - s) / 2; sw = sh = s; }
          var scale = Math.min(1, maxSize / Math.max(sw, sh));
          var w = Math.max(1, Math.round(sw * scale)), h = Math.max(1, Math.round(sh * scale));
          var canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (err) { URL.revokeObjectURL(url); reject(err); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('load-failed')); };
      img.src = url;
    });
  }

  /* ---------- pet modal ---------- */
  function openPetModal(petId) {
    var editing = petId ? state.pets.find(function (p) { return p.id === petId; }) : null;
    var draft = editing
      ? { name: editing.name, species: editing.species, breed: editing.breed || '', birthDate: editing.birthDate || '', ageNote: editing.ageNote || '', gender: editing.gender || 'female', neutered: !!editing.neutered, weight: editing.weight == null ? '' : String(editing.weight), photo: editing.photo || null }
      : { name: '', species: 'dog', breed: '', birthDate: '', ageNote: '', gender: 'female', neutered: false, weight: '', photo: null };
    modalCtx = { kind: 'pet', draft: draft, editingId: editing ? editing.id : null };
    renderPetForm();
  }
  function readPetForm() {
    if (!modalCtx || modalCtx.kind !== 'pet') return;
    var d = modalCtx.draft;
    var g = function (id) { var el = document.getElementById(id); return el ? el.value : undefined; };
    var v;
    if ((v = g('p_name')) !== undefined) d.name = v;
    if ((v = g('p_breed')) !== undefined) d.breed = v;
    if ((v = g('p_birth')) !== undefined) d.birthDate = v;
    if ((v = g('p_age')) !== undefined) d.ageNote = v;
    if ((v = g('p_weight')) !== undefined) d.weight = v;
  }
  function renderPetForm() {
    var d = modalCtx.draft; var editing = !!modalCtx.editingId;
    var sp = SPECIES[d.species] || SPECIES.other;
    var prev = d.photo ? '<img src="' + esc(d.photo) + '" alt="반려동물 사진">' : icon(sp.icon);
    openModal(
      '<div class="sheet-head"><h3>' + (editing ? '반려동물 정보 수정' : '반려동물 추가') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="petForm" novalidate>' +
        '<div class="pet-photo-row">' +
          '<div class="pet-photo-prev">' + prev + '</div>' +
          '<div class="pet-photo-btns">' +
            '<button type="button" class="btn btn-outline btn-sm" data-action="pet-photo-pick">' + icon('camera') + ' ' + (d.photo ? '사진 바꾸기' : '사진 선택') + '</button>' +
            (d.photo ? '<button type="button" class="btn btn-ghost btn-sm" data-action="pet-photo-clear">사진 빼기</button>' : '') +
          '</div>' +
        '</div>' +
        '<label class="field"><span>이름</span><input type="text" id="p_name" maxlength="20" placeholder="예: 또리" value="' + esc(d.name) + '" autocomplete="off"></label>' +
        '<div class="field"><span class="field-label">종류</span><div class="seg-row" role="group" aria-label="반려동물 종류">' +
          ['dog', 'cat', 'other'].map(function (k) { return '<button type="button" class="seg-btn' + (d.species === k ? ' on' : '') + '" data-action="pet-species" data-v="' + k + '">' + icon(SPECIES[k].icon) + SPECIES[k].label + '</button>'; }).join('') +
        '</div></div>' +
        '<label class="field"><span>품종 (선택)</span><input type="text" id="p_breed" maxlength="30" placeholder="예: 포메라니안" value="' + esc(d.breed || '') + '" autocomplete="off"></label>' +
        '<div class="seg-row two" style="margin-bottom:6px">' +
          '<label class="field" style="margin-bottom:8px"><span>생년월일 (선택)</span><input type="date" id="p_birth" value="' + esc(d.birthDate || '') + '"></label>' +
          '<label class="field" style="margin-bottom:8px"><span>나이 메모 (선택)</span><input type="text" id="p_age" maxlength="16" placeholder="예: 약 2살" value="' + esc(d.ageNote || '') + '"></label>' +
        '</div>' +
        '<p class="field-hint" style="margin:0 0 14px 2px">생년월일을 알면 나이가 자동 계산돼요. 모르면 나이 메모에 적어 주세요.</p>' +
        '<div class="field"><span class="field-label">성별</span><div class="seg-row two" role="group" aria-label="성별">' +
          ['female', 'male'].map(function (k) { return '<button type="button" class="seg-btn' + (d.gender === k ? ' on' : '') + '" data-action="pet-gender" data-v="' + k + '">' + GENDERS[k] + '</button>'; }).join('') +
        '</div></div>' +
        '<label class="field"><span>몸무게 (kg, 선택)</span><div class="input-unit"><input type="number" id="p_weight" inputmode="decimal" step="0.1" min="0" placeholder="예: 3.2" value="' + (d.weight !== '' && d.weight != null ? esc(String(d.weight)) : '') + '"><em>kg</em></div></label>' +
        '<div class="toggle-row" data-action="pet-neuter" role="switch" aria-checked="' + (d.neutered ? 'true' : 'false') + '" tabindex="0"><span>중성화 완료</span><span class="switch' + (d.neutered ? ' on' : '') + '"></span></div>' +
        '<div class="form-error" id="p_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '추가하기') + '</button></div>' +
        (editing ? '<button type="button" class="btn btn-danger btn-block" style="margin-top:10px" data-action="delete-pet">' + icon('trash-2') + ' 이 아이 삭제하기</button>' : '') +
      '</form>'
    );
  }
  function savePetForm() {
    readPetForm();
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var name = String(d.name || '').trim();
    if (!name) { showFormError('p_error', '이름을 입력해 주세요.'); var n = $('#p_name'); if (n) n.focus(); return; }
    var weight = d.weight === '' || d.weight == null ? null : Number(d.weight);
    if (weight != null && (!isFinite(weight) || weight <= 0)) { showFormError('p_error', '몸무게는 0보다 큰 숫자로 입력해 주세요.'); return; }
    var data = { name: name, species: d.species, breed: String(d.breed || '').trim(), birthDate: d.birthDate || '', ageNote: String(d.ageNote || '').trim(), gender: d.gender || '', neutered: !!d.neutered, weight: weight, photo: d.photo || null };
    if (editingId) {
      var p = state.pets.find(function (x) { return x.id === editingId; });
      if (p) Object.assign(p, data);
    } else {
      var np = Object.assign({ id: uid('pet'), sample: false, createdAt: Date.now() }, data);
      state.pets.push(np); state.activePetId = np.id;
    }
    closeModal();
    save();
    render();
    toast(editingId ? '정보를 저장했어요' : name + '를 가족으로 등록했어요');
  }
  async function deletePetFlow() {
    readPetForm();
    var d = modalCtx.draft; var id = modalCtx.editingId;
    if (!id) return;
    var nm = String(d.name || '이 아이').trim() || '이 아이';
    var ok = await confirmDialog({ title: esc(nm) + '를 삭제할까요?', message: '이 아이의 기록·일정·사진도 함께 지워지고, 되돌릴 수 없어요.', confirmText: '삭제', danger: true });
    if (!ok) { modalCtx = { kind: 'pet', draft: d, editingId: id }; renderPetForm(); return; }
    state.pets = state.pets.filter(function (p) { return p.id !== id; });
    state.records = state.records.filter(function (r) { return r.petId !== id; });
    state.schedules = state.schedules.filter(function (s) { return s.petId !== id; });
    if (state.activePetId === id) state.activePetId = state.pets[0] ? state.pets[0].id : null;
    save(); render(); toast('삭제했어요');
  }

  /* ---------- detail record modal ---------- */
  function amountLabel(t) {
    return { meal: '먹은 양 (선택)', walk: '산책 시간 (선택)', play: '놀이 시간 (선택)', water: '마신 양 (선택)', weight: '체중', med: '횟수 (선택)', resp: '분당 호흡수' }[t] || '값';
  }
  function amountPlaceholder(t) {
    return { meal: '예: 80', walk: '예: 30', play: '예: 15', water: '예: 100', weight: '예: 3.2', med: '예: 1', resp: '예: 24' }[t] || '';
  }
  function memoPlaceholder(t) {
    return { spend: '예: 동물병원 예방접종', meal: '예: 아침 사료', walk: '예: 공원 한 바퀴', potty: '예: 소변', play: '예: 공놀이', water: '', weight: '', med: '예: 심장사상충 예방약', resp: '예: 수면 중 측정' }[t] || '메모를 남겨 보세요';
  }
  function openDetailModal(opts) {
    opts = opts || {};
    var draft;
    if (opts.recordId) {
      var r = state.records.find(function (x) { return x.id === opts.recordId; });
      if (!r) return;
      draft = { type: r.type, tsLocal: fmtDateTimeLocal(r.ts), amount: r.amount != null ? String(r.amount) : '', spend: r.spend != null ? String(r.spend) : '', spendCat: r.spendCat || SPEND_CATS[0], memo: r.memo || '', photo: r.photo || null };
      modalCtx = { kind: 'detail', draft: draft, editingId: r.id };
    } else {
      draft = { type: opts.type || 'meal', tsLocal: fmtDateTimeLocal(Date.now()), amount: '', spend: '', spendCat: SPEND_CATS[0], memo: '', photo: null };
      modalCtx = { kind: 'detail', draft: draft, editingId: null };
    }
    renderDetailForm();
  }
  function syncDetailDraft() {
    if (!modalCtx || modalCtx.kind !== 'detail') return;
    var d = modalCtx.draft;
    var el;
    if ((el = $('#d_ts'))) d.tsLocal = el.value;
    if ((el = $('#d_amount'))) d.amount = el.value;
    if ((el = $('#d_spend'))) d.spend = el.value;
    if ((el = $('#d_cat'))) d.spendCat = el.value;
    if ((el = $('#d_memo'))) d.memo = el.value;
  }
  function renderDetailForm() {
    var d = modalCtx.draft; var editing = !!modalCtx.editingId;
    var isSpend = d.type === 'spend';
    var typeChips = DETAIL_TYPES.map(function (t) {
      var T = TYPES[t];
      return '<button type="button" class="type-chip' + (d.type === t ? ' on' : '') + '" style="--c:' + T.color + ';--bg:' + T.bg + '" data-action="d-type" data-type="' + t + '">' + icon(T.icon) + '<span>' + T.label + '</span></button>';
    }).join('');
    var valueField = isSpend
      ? '<label class="field"><span>지출 항목</span><select id="d_cat">' + SPEND_CATS.map(function (c) { return '<option' + (c === d.spendCat ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>금액</span><div class="input-unit"><input type="number" id="d_spend" inputmode="numeric" min="0" step="100" placeholder="예: 35000" value="' + esc(d.spend) + '"><em>원</em></div></label>'
      : '<label class="field"><span>' + amountLabel(d.type) + '</span><div class="input-unit"><input type="number" id="d_amount" inputmode="decimal" step="any" min="0" placeholder="' + amountPlaceholder(d.type) + '" value="' + esc(d.amount) + '"><em>' + TYPES[d.type].unit + '</em></div></label>';

    openModal(
      '<div class="sheet-head"><h3>' + (editing ? '기록 수정' : '자세히 기록') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="detailForm" novalidate>' +
        '<div class="field"><span class="field-label">종류</span><div class="type-grid">' + typeChips + '</div></div>' +
        '<label class="field"><span>날짜와 시간</span><input type="datetime-local" id="d_ts" value="' + esc(d.tsLocal) + '"></label>' +
        valueField +
        '<label class="field"><span>메모 (선택)</span><textarea id="d_memo" maxlength="200" placeholder="' + memoPlaceholder(d.type) + '">' + esc(d.memo) + '</textarea></label>' +
        '<div class="field"><span class="field-label">사진 첨부 (선택)</span>' +
          (d.photo
            ? '<div class="photo-attach"><img src="' + esc(d.photo) + '" alt="첨부한 사진"><button type="button" class="mini-btn danger" data-action="d-photo-remove">사진 빼기</button></div>'
            : '<button type="button" class="btn btn-outline btn-block" data-action="d-photo-add">' + icon('camera') + ' 사진 첨부하기</button>') +
        '</div>' +
        '<div class="form-error" id="d_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '저장하기') + '</button></div>' +
      '</form>'
    );
  }
  function syncPetWeight(petId) {
    var pet = state.pets.find(function (p) { return p.id === petId; });
    if (!pet) return;
    var ws = state.records.filter(function (r) { return r.petId === petId && r.type === 'weight' && r.amount != null; }).sort(function (a, b) { return b.ts - a.ts; });
    if (ws.length) pet.weight = ws[0].amount;
  }
  function saveDetailForm() {
    syncDetailDraft();
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var ts = new Date(d.tsLocal).getTime();
    if (!d.tsLocal || isNaN(ts)) { showFormError('d_error', '날짜와 시간을 확인해 주세요.'); return; }
    var amount = null, spend = null, spendCat = null;
    if (d.type === 'spend') {
      spend = Number(String(d.spend).replace(/[^0-9.]/g, ''));
      if (!isFinite(spend) || spend <= 0) { showFormError('d_error', '지출 금액을 입력해 주세요.'); var sp = $('#d_spend'); if (sp) sp.focus(); return; }
      spendCat = d.spendCat || '기타';
    } else if (d.type === 'weight') {
      amount = Number(d.amount);
      if (!d.amount || !isFinite(amount) || amount <= 0) { showFormError('d_error', '체중을 숫자로 입력해 주세요.'); var aw = $('#d_amount'); if (aw) aw.focus(); return; }
    } else if (d.amount !== '' && d.amount != null) {
      amount = Number(d.amount);
      if (!isFinite(amount) || amount < 0) { showFormError('d_error', '값은 0보다 큰 숫자로 입력해 주세요.'); return; }
    }
    var petId = activePet() ? activePet().id : state.activePetId;
    var fields = { type: d.type, ts: ts, amount: amount, spend: spend, spendCat: spendCat, memo: String(d.memo || '').trim(), photo: d.photo || null };
    if (editingId) {
      var r = state.records.find(function (x) { return x.id === editingId; });
      if (r) { Object.assign(r, fields); if (r.petId) petId = r.petId; }
    } else {
      var rec = blankRecord(Object.assign({ id: uid('r'), petId: petId }, fields));
      state.records.push(rec);
    }
    if (d.type === 'weight') syncPetWeight(petId);
    closeModal();
    if (save()) { render(); toast(editingId ? '기록을 수정했어요' : TYPES[d.type].label + ' 기록을 저장했어요'); }
  }

  function openPhotoMemoModal(recordId) {
    var r = state.records.find(function (x) { return x.id === recordId; });
    if (!r) return;
    modalCtx = { kind: 'photoMemo', editingId: recordId };
    openModal(
      '<div class="sheet-head"><h3>사진 메모 수정</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="photoMemoForm">' +
        '<img src="' + esc(r.photo) + '" alt="사진" style="width:100%;max-height:230px;object-fit:cover;border-radius:16px;margin-bottom:14px;display:block">' +
        '<label class="field"><span>메모 (선택)</span><textarea id="pm_memo" maxlength="200" placeholder="예: 산책 다녀와서 한 컷">' + esc(r.memo || '') + '</textarea></label>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">저장</button></div>' +
      '</form>'
    );
  }
  function savePhotoMemo() {
    var r = state.records.find(function (x) { return x.id === modalCtx.editingId; });
    var el = $('#pm_memo');
    if (r && el) r.memo = el.value.trim();
    closeModal();
    if (save()) { render(); toast('메모를 저장했어요'); }
  }

  /* ---------- schedule modal ---------- */
  function applyPreset(d, p) {
    if (!p) return;
    d.cat = p.cat; d.title = p.title; d.date = dateKey(addDays(new Date(), p.days));
  }
  function openScheduleModal(scheduleId, presetKey) {
    var editing = scheduleId ? state.schedules.find(function (s) { return s.id === scheduleId; }) : null;
    var draft;
    if (editing) {
      draft = { cat: editing.cat, title: editing.title, date: editing.date, memo: editing.memo || '' };
      modalCtx = { kind: 'schedule', draft: draft, editingId: editing.id };
    } else {
      draft = { cat: 'vaccine', title: '', date: dateKey(addDays(new Date(), 21)), memo: '' };
      if (presetKey) applyPreset(draft, SCHED_PRESETS.find(function (p) { return p.key === presetKey; }));
      modalCtx = { kind: 'schedule', draft: draft, editingId: null };
    }
    renderScheduleForm();
  }
  function readScheduleForm() {
    if (!modalCtx || modalCtx.kind !== 'schedule') return;
    var d = modalCtx.draft;
    var t = document.getElementById('s_title'); if (t) d.title = t.value;
    var dt = document.getElementById('s_date'); if (dt) d.date = dt.value;
    var m = document.getElementById('s_memo'); if (m) d.memo = m.value;
  }
  function renderScheduleForm() {
    var d = modalCtx.draft; var editing = !!modalCtx.editingId;
    var presetsHTML = !editing ? '<div class="field"><span class="field-label">빠른 선택</span><div class="chip-row">' +
      SCHED_PRESETS.map(function (p) {
        return '<button type="button" class="chip' + (d.title === p.title ? ' on' : '') + '" data-action="sched-preset" data-key="' + p.key + '">' + icon(SCHED_CATS[p.cat].icon) + p.key + '</button>';
      }).join('') + '</div></div>' : '';
    var catChips = Object.keys(SCHED_CATS).map(function (k) {
      var c = SCHED_CATS[k];
      return '<button type="button" class="chip' + (d.cat === k ? ' on' : '') + '" data-action="sched-cat" data-v="' + k + '">' + icon(c.icon) + c.label + '</button>';
    }).join('');
    openModal(
      '<div class="sheet-head"><h3>' + (editing ? '일정 수정' : '일정 추가') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="schedForm" novalidate>' +
        presetsHTML +
        '<div class="field"><span class="field-label">종류</span><div class="chip-row" role="group" aria-label="일정 종류">' + catChips + '</div></div>' +
        '<label class="field"><span>일정 이름</span><input type="text" id="s_title" maxlength="40" placeholder="예: 심장사상충 예방약" value="' + esc(d.title || '') + '" autocomplete="off"></label>' +
        '<label class="field"><span>날짜</span><input type="date" id="s_date" value="' + esc(d.date || '') + '"></label>' +
        '<label class="field"><span>메모 (선택)</span><textarea id="s_memo" maxlength="200" placeholder="예: 한 달마다 챙겨요">' + esc(d.memo || '') + '</textarea></label>' +
        '<div class="form-error" id="s_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '일정 추가') + '</button></div>' +
      '</form>'
    );
  }
  function saveScheduleForm() {
    readScheduleForm();
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var title = String(d.title || '').trim();
    if (!title) { showFormError('s_error', '일정 이름을 입력해 주세요.'); var t = $('#s_title'); if (t) t.focus(); return; }
    if (!d.date) { showFormError('s_error', '날짜를 선택해 주세요.'); return; }
    if (editingId) {
      var s = state.schedules.find(function (x) { return x.id === editingId; });
      if (s) { s.cat = d.cat; s.title = title; s.date = d.date; s.memo = String(d.memo || '').trim(); }
    } else {
      var pet = activePet();
      state.schedules.push({ id: uid('s'), petId: pet ? pet.id : null, cat: d.cat, title: title, date: d.date, memo: String(d.memo || '').trim(), done: false, doneDate: null });
    }
    closeModal();
    if (save()) { render(); toast(editingId ? '일정을 수정했어요' : '일정을 추가했어요'); }
  }

  /* ---------- record / schedule flows ---------- */
  function quickLog(type) {
    var pet = activePet(); if (!pet) return;
    if (type === 'weight' && !(Number(pet.weight) > 0)) { openDetailModal({ type: 'weight' }); return; }
    var T = TYPES[type];
    var rec = blankRecord({ petId: pet.id, type: type, ts: Date.now(), amount: type === 'weight' ? Number(pet.weight) : null });
    state.records.push(rec);
    if (!save()) { state.records = state.records.filter(function (r) { return r.id !== rec.id; }); return; }
    render();
    toast(T.label + (type === 'weight' ? ' ' + trimNum(pet.weight) + 'kg' : '') + ' 기록을 남겼어요', {
      action: '되돌리기',
      onAction: function () {
        state.records = state.records.filter(function (r) { return r.id !== rec.id; });
        save(); render(); toast('방금 기록을 취소했어요');
      }
    });
  }
  async function deleteRecordFlow(id) {
    var r = state.records.find(function (x) { return x.id === id; });
    if (!r) return;
    var ok = await confirmDialog({
      title: r.type === 'photo' ? '사진을 삭제할까요?' : '기록을 삭제할까요?',
      message: (r.type === 'photo' ? '사진 일기의 이 사진' : '이 ' + TYPES[r.type].label + ' 기록') + '을 지우면 되돌릴 수 없어요.',
      confirmText: '삭제', danger: true
    });
    if (!ok) return;
    state.records = state.records.filter(function (x) { return x.id !== id; });
    save(); render(); toast('삭제했어요');
  }
  function toggleSchedule(id) {
    var s = state.schedules.find(function (x) { return x.id === id; });
    if (!s) return;
    s.done = !s.done;
    s.doneDate = s.done ? dateKey(new Date()) : null;
    save(); render();
    toast(s.done ? '완료로 표시했어요' : '예정으로 되돌렸어요');
  }
  async function deleteScheduleFlow(id) {
    var s = state.schedules.find(function (x) { return x.id === id; });
    if (!s) return;
    var ok = await confirmDialog({ title: '일정을 삭제할까요?', message: '‘' + esc(s.title) + '’ 일정을 지우면 되돌릴 수 없어요.', confirmText: '삭제', danger: true });
    if (!ok) return;
    state.schedules = state.schedules.filter(function (x) { return x.id !== id; });
    save(); render(); toast('일정을 삭제했어요');
  }
  async function clearSampleFlow() {
    var ok = await confirmDialog({ title: '샘플 데이터를 지울까요?', message: '샘플로 들어 있던 또리와 샘플 기록·일정·사진을 지워요. 내가 추가한 반려동물과 기록은 그대로 남아요.', confirmText: '샘플 지우기', danger: true });
    if (!ok) return;
    var sampleIds = state.pets.filter(function (p) { return p.sample; }).map(function (p) { return p.id; });
    state.pets = state.pets.filter(function (p) { return !p.sample; });
    state.records = state.records.filter(function (r) { return sampleIds.indexOf(r.petId) < 0; });
    state.schedules = state.schedules.filter(function (s) { return sampleIds.indexOf(s.petId) < 0; });
    if (state.activePetId && sampleIds.indexOf(state.activePetId) >= 0) state.activePetId = state.pets[0] ? state.pets[0].id : null;
    save(); render(); toast('샘플 데이터를 정리했어요');
  }
  async function resetAllFlow() {
    var ok = await confirmDialog({ title: '모든 데이터를 초기화할까요?', message: '반려동물 정보, 기록, 일정, 사진, 단골 병원 정보가 이 기기에서 모두 지워지고 처음 상태로 돌아가요. 이 작업은 되돌릴 수 없어요.', confirmText: '전체 초기화', danger: true });
    if (!ok) return;
    state = defaultState();
    save();
    try { localStorage.removeItem(HOSP_KEY); } catch (e) {}
    ui.tab = 'home'; ui.filter = 'all';
    render(); toast('모든 데이터를 지웠어요');
  }
  function reseedFlow() {
    state = seed();
    state.settings.bigFont = document.documentElement.classList.contains('big');
    save(); render(); toast('샘플 데이터로 채워 두었어요');
  }

  /* ---------- export ---------- */
  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"'; }
  function exportCSV() {
    var pet = activePet(); if (!pet) return;
    var recs = state.records.filter(function (r) { return r.petId === pet.id; }).sort(function (a, b) { return a.ts - b.ts; });
    var lines = [['날짜', '시간', '반려동물', '종류', '값', '단위', '지출금액(원)', '지출항목', '메모'].map(csvCell).join(',')];
    recs.forEach(function (r) {
      var d = new Date(r.ts); var T = TYPES[r.type];
      var val = '', unit = '';
      if (r.type === 'spend') { unit = '원'; }
      else if (r.amount != null) { val = trimNum(r.amount); unit = T.unit || ''; }
      lines.push([d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), pad(d.getHours()) + ':' + pad(d.getMinutes()), pet.name, T.label, val, unit, r.type === 'spend' ? (r.spend || 0) : '', r.spendCat || '', r.memo || ''].map(csvCell).join(','));
    });
    download('pet-notebook-' + pet.name + '-' + dateKey(new Date()).replace(/-/g, '') + '.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    toast('CSV 파일을 내보냈어요 (' + recs.length + '개 기록)');
  }
  function exportJSON() {
    var payload = { app: 'petnotebook', version: 1, exportedAt: new Date().toISOString(), data: state, hospitals: hospList() };
    download('pet-notebook-backup-' + dateKey(new Date()).replace(/-/g, '') + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast('백업 파일을 내보냈어요');
  }
  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = async function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var src = parsed && parsed.data ? parsed.data : parsed;
        if (!src || !Array.isArray(src.pets) || !Array.isArray(src.records)) throw new Error('invalid');
        var ok = await confirmDialog({ title: '백업을 불러올까요?', message: '지금 이 기기에 있는 데이터가 백업 파일의 내용으로 바뀌어요. (반려동물 ' + src.pets.length + '마리, 기록 ' + src.records.length + '개)', confirmText: '불러오기' });
        if (!ok) return;
        state = normalizeState(parsed);
        save();
        if (Array.isArray(parsed.hospitals)) {
          hospStore(parsed.hospitals.filter(function (h) { return h && h.name; }).map(function (h) {
            return { id: String(h.id || uid('hosp')), name: String(h.name || '').slice(0, 40), phone: String(h.phone || '').slice(0, 20), address: String(h.address || '').slice(0, 80), memo: String(h.memo || '').slice(0, 160), createdAt: Number(h.createdAt) || Date.now() };
          }));
        }
        ui.tab = 'home'; ui.filter = 'all'; render();
        toast('백업을 불러왔어요 · 반려동물 ' + state.pets.length + '마리');
      } catch (e) {
        toast('백업 파일을 읽을 수 없어요. 펫수첩에서 내보낸 JSON 파일인지 확인해 주세요.', { duration: 4000 });
      }
    };
    reader.onerror = function () { toast('파일을 읽지 못했어요.'); };
    reader.readAsText(file);
  }
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsStamp(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z'; }
  function exportICS(items, filename) {
    if (!items || !items.length) { toast('내보낼 일정이 없어요'); return; }
    var pet = activePet();
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PetNotebook//Pet Health Notebook//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc('펫수첩 - ' + (pet ? pet.name : '내 아이')) + ' 일정'];
    var stamp = icsStamp(new Date());
    items.forEach(function (s) {
      var c = SCHED_CATS[s.cat] || SCHED_CATS.other;
      var dk = s.date.replace(/-/g, '');
      var next = dateKey(addDays(parseDateKey(s.date), 1)).replace(/-/g, '');
      var desc = '[' + c.label + '] ' + (pet ? pet.name + ' · ' : '') + (s.memo || '펫수첩 일정');
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + s.id + '@pet-notebook');
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART;VALUE=DATE:' + dk);
      lines.push('DTEND;VALUE=DATE:' + next);
      lines.push('SUMMARY:' + icsEsc(s.title));
      lines.push('DESCRIPTION:' + icsEsc(desc));
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push('DESCRIPTION:' + icsEsc(s.title));
      lines.push('TRIGGER:-P1D');
      lines.push('END:VALARM');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    var safe = String(filename || 'pet-notebook-schedule.ics').replace(/[\\/:*?"<>|]/g, '_');
    download(safe, lines.join('\r\n'), 'text/calendar;charset=utf-8');
    toast(items.length === 1 ? '캘린더 파일(.ics)을 내보냈어요' : '예정 일정 ' + items.length + '개를 캘린더 파일로 내보냈어요');
  }

  /* ---------- misc UI state ---------- */
  function applyBig() {
    var on = !!(state.settings && state.settings.bigFont);
    document.documentElement.classList.toggle('big', on);
    var b = document.getElementById('bigToggle');
    if (b) {
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? '큰글씨 모드 끄기' : '큰글씨 모드 켜기');
    }
  }
  function toggleBig() {
    if (!state.settings) state.settings = { bigFont: false };
    state.settings.bigFont = !state.settings.bigFont;
    applyBig(); save();
    toast(state.settings.bigFont ? '큰글씨 모드를 켰어요' : '기본 글씨 크기로 돌아왔어요');
  }

  /* ---------- 힐링 배경음악(BGM) — 기본 OFF · 탭하면 페이드인 무한 루프 · 상태 기억 ---------- */
  var BGM_SRC = 'audio/pet_bgm.mp3';
  var BGM_VOL = 0.34;
  var BGM_KEY = 'pet_bgm';
  var bgmAudio = null, bgmOn = false, bgmTimer = null, bgmArmed = false;

  function bgmLoad() { try { return localStorage.getItem(BGM_KEY) === '1'; } catch (e) { return false; } }
  function bgmStore(v) { try { localStorage.setItem(BGM_KEY, v); } catch (e) {} }
  function bgmGet() {
    if (!bgmAudio) {
      var a = document.createElement('audio');
      a.src = BGM_SRC;
      a.loop = true;
      a.preload = 'none';
      a.volume = 0;
      a.setAttribute('data-bgm', '1');
      a.setAttribute('aria-hidden', 'true');
      document.body.appendChild(a);
      bgmAudio = a;
    }
    return bgmAudio;
  }
  function bgmSetUI(on) {
    var b = document.getElementById('bgmToggle');
    if (!b) return;
    var label = on ? '배경음악 끄기' : '배경음악 켜기';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', label);
    b.setAttribute('title', label);
  }
  function bgmClamp(v) { return Math.max(0, Math.min(1, v)); }
  function bgmFade(to, ms, done) {
    var a = bgmGet();
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    var from = a.volume, steps = Math.max(1, Math.round(ms / 30)), i = 0;
    bgmTimer = setInterval(function () {
      i++;
      var t = Math.min(1, i / steps);
      try { a.volume = bgmClamp(from + (to - from) * t); } catch (e) {}
      if (t >= 1) {
        clearInterval(bgmTimer); bgmTimer = null;
        if (done) done();
      }
    }, 30);
  }
  function bgmPlay() {
    var a = bgmGet();
    var p;
    try { p = a.play(); } catch (e) { return Promise.reject(e); }
    if (p && p.then) return p.then(function () { bgmFade(BGM_VOL, 600); });
    bgmFade(BGM_VOL, 600);
    return Promise.resolve();
  }
  function bgmStop() {
    var a = bgmGet();
    if (a.paused) { try { a.volume = 0; } catch (e) {} return; }
    bgmFade(0, 350, function () { try { a.pause(); } catch (e) {} });
  }
  function bgmResume(e) {
    if (e && e.target && e.target.closest && e.target.closest('#bgmToggle')) return;
    bgmDisarm();
    if (bgmOn) bgmPlay().catch(function () { bgmArm(); });
  }
  function bgmArm() {
    if (bgmArmed) return;
    bgmArmed = true;
    document.addEventListener('pointerdown', bgmResume, true);
    document.addEventListener('touchstart', bgmResume, true);
    document.addEventListener('keydown', bgmResume, true);
  }
  function bgmDisarm() {
    if (!bgmArmed) return;
    bgmArmed = false;
    document.removeEventListener('pointerdown', bgmResume, true);
    document.removeEventListener('touchstart', bgmResume, true);
    document.removeEventListener('keydown', bgmResume, true);
  }
  function toggleBgm() {
    var next = !bgmOn;
    bgmOn = next;
    bgmStore(next ? '1' : '0');
    bgmSetUI(next);
    bgmDisarm();
    if (next) {
      bgmPlay().catch(function () {
        bgmOn = false;
        bgmStore('0');
        bgmSetUI(false);
      });
    } else {
      bgmStop();
    }
  }
  function bgmVisibility() {
    if (document.hidden) {
      if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
      if (bgmAudio && !bgmAudio.paused) {
        try { bgmAudio.pause(); bgmAudio.volume = 0; } catch (e) {}
      }
    } else if (bgmOn && bgmAudio && bgmAudio.paused) {
      bgmPlay().catch(function () { bgmArm(); });
    }
  }
  function initBgm() {
    bgmOn = bgmLoad();
    bgmSetUI(bgmOn);
    document.addEventListener('visibilitychange', bgmVisibility);
    if (bgmOn) bgmPlay().catch(function () { bgmArm(); });
  }
  function syncHash(tab) {
    try {
      var target = tab === 'home' ? location.pathname + location.search : '#' + tab;
      if (location.hash !== '#' + tab && !(tab === 'home' && !location.hash)) history.replaceState(null, '', target);
    } catch (e) { /* ignore */ }
  }
  function setTab(tab) {
    if (ui.tab === tab) { window.scrollTo(0, 0); return; }
    ui.tab = tab;
    syncHash(tab);
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () {
    var h = location.hash.replace('#', '');
    if (['home', 'records', 'schedules', 'stats'].indexOf(h) >= 0 && h !== ui.tab) { ui.tab = h; render(); window.scrollTo(0, 0); }
  });
  function switchPet(id) {
    if (!state.pets.some(function (p) { return p.id === id; })) return;
    state.activePetId = id;
    save();
    render();
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var deadMap = e.target.closest ? e.target.closest('a.hosp-map[aria-disabled="true"]') : null;
    if (deadMap) { e.preventDefault(); toast('먼저 내 위치를 찾거나 동·역 이름을 입력해 주세요'); return; }
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var a = el.dataset.action;
    switch (a) {
      case 'backdrop': if (e.target === el) closeModal(); break;
      case 'close-modal': closeModal(); break;
      case 'confirm-yes': { var fy = pendingConfirm; pendingConfirm = null; closeModal(); if (fy) fy(true); break; }
      case 'confirm-no': { var fn = pendingConfirm; pendingConfirm = null; closeModal(); if (fn) fn(false); break; }
      case 'tab': setTab(el.dataset.tab); break;
      case 'tab-photo': ui.tab = 'records'; ui.filter = 'photo'; render(); window.scrollTo(0, 0); break;
      case 'toggle-big': toggleBig(); break;
      case 'toggle-bgm': toggleBgm(); break;
      case 'switch-pet': switchPet(el.dataset.id); break;
      case 'add-pet': openPetModal(null); break;
      case 'edit-pet': openPetModal(state.activePetId); break;
      case 'pet-species': readPetForm(); modalCtx.draft.species = el.dataset.v; renderPetForm(); break;
      case 'pet-gender': readPetForm(); modalCtx.draft.gender = el.dataset.v; renderPetForm(); break;
      case 'pet-neuter': readPetForm(); modalCtx.draft.neutered = !modalCtx.draft.neutered; renderPetForm(); break;
      case 'pet-photo-pick': $('#petPhotoInput').click(); break;
      case 'pet-photo-clear': readPetForm(); modalCtx.draft.photo = null; renderPetForm(); break;
      case 'delete-pet': deletePetFlow(); break;
      case 'quick': quickLog(el.dataset.type); break;
      case 'open-detail': openDetailModal({ type: el.dataset.type || 'meal' }); break;
      case 'open-spend': openDetailModal({ type: 'spend' }); break;
      case 'set-filter': ui.filter = el.dataset.filter; render(); break;
      case 'edit-record': {
        var er = state.records.find(function (x) { return x.id === el.dataset.id; });
        if (!er) break;
        if (er.type === 'photo') openPhotoMemoModal(er.id); else openDetailModal({ recordId: er.id });
        break;
      }
      case 'delete-record': deleteRecordFlow(el.dataset.id); break;
      case 'view-photo': {
        var pr = state.records.find(function (x) { return x.id === el.dataset.id; });
        if (pr && pr.photo) openLightbox(pr.photo, [fmtDateShort(new Date(pr.ts)), pr.memo].filter(Boolean).join(' · '));
        break;
      }
      case 'close-lightbox': closeLightbox(); break;
      case 'add-photo': $('#photoInput').click(); break;
      case 'd-type': syncDetailDraft(); modalCtx.draft.type = el.dataset.type; renderDetailForm(); break;
      case 'd-photo-add': $('#recordPhotoInput').click(); break;
      case 'd-photo-remove': syncDetailDraft(); modalCtx.draft.photo = null; renderDetailForm(); break;
      case 'add-sched': openScheduleModal(null, null); break;
      case 'edit-sched': openScheduleModal(el.dataset.id, null); break;
      case 'sched-preset': readScheduleForm(); applyPreset(modalCtx.draft, SCHED_PRESETS.find(function (p) { return p.key === el.dataset.key; })); renderScheduleForm(); break;
      case 'sched-cat': readScheduleForm(); modalCtx.draft.cat = el.dataset.v; renderScheduleForm(); break;
      case 'toggle-sched': toggleSchedule(el.dataset.id); break;
      case 'delete-sched': deleteScheduleFlow(el.dataset.id); break;
      case 'ics-sched': {
        var icsS = state.schedules.find(function (x) { return x.id === el.dataset.id; });
        if (icsS) exportICS([icsS], 'pet-notebook-' + icsS.date + '.ics');
        break;
      }
      case 'ics-all': {
        var pet = activePet(); if (!pet) break;
        exportICS(sortSchedulesOpen(state.schedules.filter(function (s) { return s.petId === pet.id && !s.done; })), 'pet-notebook-schedules.ics');
        break;
      }
      case 'export-csv': exportCSV(); break;
      case 'export-json': exportJSON(); break;
      case 'import-json': $('#importInput').click(); break;
      case 'clear-sample': clearSampleFlow(); break;
      case 'reset-all': resetAllFlow(); break;
      case 'reseed': reseedFlow(); break;
      case 'toggle-care': toggleCare(el.dataset.key); break;
      case 'copy-care': copyCareFlow(); break;
      case 'edit-caregiver': openCaregiverModal(); break;
      case 'open-vet-summary': openVetSummary(7); break;
      case 'close-vet': closeVetSummary(); break;
      case 'vet-period': vetDays = Number(el.dataset.days) === 30 ? 30 : 7; renderVet(); break;
      case 'vet-print': window.print(); break;
      case 'vet-copy': vetCopyFlow(); break;
      case 'open-resp': openRespModal(); break;
      case 'resp-dur': respReset(Number(el.dataset.v) === 15 ? 15 : 30); break;
      case 'resp-tap': respTap(); break;
      case 'resp-reset': respReset(modalCtx && modalCtx.dur); break;
      case 'resp-save': respSaveFlow(); break;
      case 'open-food': openFoodModal(); break;
      case 'food-act': syncFoodDraft(); modalCtx.draft.activity = el.dataset.v; renderFoodModal(); break;
      case 'food-unit': syncFoodDraft(); modalCtx.draft.kcalUnit = el.dataset.v === 'kg' ? 'kg' : '100g'; renderFoodModal(); break;
      case 'food-meals': syncFoodDraft(); modalCtx.draft.meals = Number(el.dataset.v) === 3 ? 3 : 2; renderFoodModal(); break;
      case 'food-copy': foodCopyFlow(); break;
      case 'food-save': foodSaveFlow(); break;
      case 'open-pro': openProModal(); break;
      case 'open-hosp': openHospitalSheet(el.dataset.mode); break;
      case 'hosp-mode': if (modalCtx && modalCtx.kind === 'hosp') { modalCtx.mode = el.dataset.v === 'emergency' ? 'emergency' : 'nearby'; renderHospSheet(); } break;
      case 'hosp-geo': hospGeoFlow(); break;
      case 'hosp-add': hospEditStart(null); break;
      case 'hosp-edit': hospEditStart(el.dataset.id); break;
      case 'hosp-del': hospDeleteFlow(el.dataset.id); break;
      case 'hosp-cancel': if (modalCtx && modalCtx.kind === 'hosp') { modalCtx.edit = null; renderHospSheet(); } break;
      case 'hosp-vet': closeModal(); openVetSummary(7); break;
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.dataset && t.dataset.food) { syncFoodDraft(); updateFoodOutputs(); }
    if (t && t.id === 'hospRegion' && modalCtx && modalCtx.kind === 'hosp') { modalCtx.region = t.value; updateHospLinks(); }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.id) return;
    if (f.id === 'detailForm') { e.preventDefault(); saveDetailForm(); }
    else if (f.id === 'petForm') { e.preventDefault(); savePetForm(); }
    else if (f.id === 'schedForm') { e.preventDefault(); saveScheduleForm(); }
    else if (f.id === 'photoMemoForm') { e.preventDefault(); savePhotoMemo(); }
    else if (f.id === 'caregiverForm') { e.preventDefault(); saveCaregiver(); }
    else if (f.id === 'hospForm') { e.preventDefault(); saveHospForm(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('#lightboxRoot').innerHTML) { closeLightbox(); return; }
      if ($('#modalRoot').innerHTML) { closeModal(); return; }
      if ($('#vetRoot').innerHTML) { closeVetSummary(); return; }
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.dataset && e.target.dataset.action === 'pet-neuter') {
      e.preventDefault(); e.target.click();
    }
  });

  function bindInputs() {
    var photoInput = $('#photoInput');
    photoInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      var pet = activePet(); if (!pet) return;
      resizeImage(file, 820, 0.78, false).then(function (dataUrl) {
        var rec = blankRecord({ petId: pet.id, type: 'photo', ts: Date.now(), photo: dataUrl, memo: '' });
        state.records.push(rec);
        if (!save()) { state.records = state.records.filter(function (r) { return r.id !== rec.id; }); return; }
        render();
        toast('사진을 사진 일기에 추가했어요', { action: '메모 남기기', onAction: function () { openPhotoMemoModal(rec.id); } });
      }).catch(function () { toast('사진을 불러오지 못했어요. 다른 사진으로 다시 시도해 주세요.'); });
    });

    var petPhotoInput = $('#petPhotoInput');
    petPhotoInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || !modalCtx || modalCtx.kind !== 'pet') return;
      resizeImage(file, 360, 0.82, true).then(function (dataUrl) {
        readPetForm();
        modalCtx.draft.photo = dataUrl;
        renderPetForm();
        toast('사진을 준비했어요. 저장을 눌러 주세요.');
      }).catch(function () { toast('사진을 불러오지 못했어요.'); });
    });

    var recordPhotoInput = $('#recordPhotoInput');
    recordPhotoInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || !modalCtx || modalCtx.kind !== 'detail') return;
      resizeImage(file, 820, 0.78, false).then(function (dataUrl) {
        syncDetailDraft();
        modalCtx.draft.photo = dataUrl;
        renderDetailForm();
      }).catch(function () { toast('사진을 불러오지 못했어요.'); });
    });

    var importInput = $('#importInput');
    importInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      handleImportFile(file);
    });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* offline shell is optional */ });
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    loadState();
    ui.tab = 'home'; ui.filter = 'all';
    var h0 = location.hash.replace('#', '');
    if (['home', 'records', 'schedules', 'stats'].indexOf(h0) >= 0) ui.tab = h0;
    applyBig();
    initBgm();
    bindInputs();
    render();
    registerSW();
    window.__pnReady = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
