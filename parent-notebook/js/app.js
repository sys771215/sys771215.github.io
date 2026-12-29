/* =========================================================
   부모님 수첩 - 가족 건강 기록
   Standalone PWA · 100% client-side · localStorage persisted
   ※ 의료기기·진단·처방 서비스가 아닌 일상 기록·진료 준비 도구
   ========================================================= */
(function () {
  'use strict';

  /* ---------- error capture (used for QA) ---------- */
  window.__pnErrors = [];
  window.addEventListener('error', function (e) { window.__pnErrors.push(String(e.message || e.error)); });
  window.addEventListener('unhandledrejection', function (e) { window.__pnErrors.push(String(e.reason)); });

  var ICONS = window.PARENT_ICONS || {};
  var KEY = 'parent_notebook_v1_state';
  var PLACE_KEY = 'parent_notebook_v1_places';
  var APP_VERSION = '1.0.0';
  var DISCLAIMER = '※ 본 앱은 의료기기·진단·처방 서비스가 아니며, 가족의 일상 기록 및 진료 준비 메모 도구입니다. 이상 증상은 반드시 의료기관과 상담하세요.';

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
  function numOrNull(v) { if (v == null || v === '') return null; var n = Number(v); return isFinite(n) ? n : null; }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDateShort(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')'; }
  function fmtDateMD(d) { return (d.getMonth() + 1) + '/' + d.getDate() + ' (' + WD[d.getDay()] + ')'; }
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
  function fmtClock(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function relDayTag(k) {
    var diff = dayDiff(k);
    if (diff === 0) return '오늘';
    if (diff === -1) return '어제';
    if (diff === -2) return '그저께';
    return '';
  }
  function ageYears(birthDate) {
    if (!birthDate) return null;
    var b = parseDateKey(birthDate); var t = new Date();
    var y = t.getFullYear() - b.getFullYear();
    if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) y--;
    return Math.max(0, y);
  }

  /* ---------- domain constants ---------- */
  var TYPES = {
    bp:     { label: '혈압',       icon: 'heart-pulse', color: '#1E3A5F', bg: '#E8EEF6', unit: 'mmHg' },
    sugar:  { label: '혈당',       icon: 'droplet',     color: '#9A7638', bg: '#F6EEDF', unit: 'mg/dL' },
    pulse:  { label: '맥박',       icon: 'activity',    color: '#2E6E8E', bg: '#E4EFF4', unit: 'bpm' },
    weight: { label: '체중',       icon: 'scale',       color: '#4A6A93', bg: '#E9EFF7', unit: 'kg' },
    med:    { label: '복약',       icon: 'pill',        color: '#5B5F9E', bg: '#ECECF8', unit: '' },
    meal:   { label: '식사',       icon: 'utensils',    color: '#B8733E', bg: '#F9EEE3', unit: '' },
    water:  { label: '물·수분',    icon: 'droplet',     color: '#2F7FA3', bg: '#E3F1F7', unit: '' },
    walk:   { label: '산책·운동',  icon: 'footprints',  color: '#4F7A5C', bg: '#E9F2EC', unit: '' },
    sleep:  { label: '수면 메모',  icon: 'bed',         color: '#5C5E8A', bg: '#ECECF6', unit: '' },
    note:   { label: '컨디션 메모', icon: 'file-text',   color: '#7A5B3E', bg: '#F4ECE3', unit: '' }
  };
  var VITAL_TYPES = ['bp', 'sugar', 'pulse', 'weight'];
  var FILTERS = [
    { k: 'all', label: '전체' }, { k: 'bp', label: '혈압' }, { k: 'sugar', label: '혈당' }, { k: 'pulse', label: '맥박' },
    { k: 'weight', label: '체중' }, { k: 'med', label: '복약' }, { k: 'meal', label: '식사' }, { k: 'water', label: '물·수분' },
    { k: 'walk', label: '산책·운동' }, { k: 'sleep', label: '수면' }, { k: 'note', label: '컨디션 메모' }
  ];
  var CARE_ITEMS = [
    { key: 'med_morning', label: '아침 약',          icon: 'sunrise',    type: 'med' },
    { key: 'med_noon',    label: '점심 약',          icon: 'pill',       type: 'med' },
    { key: 'med_evening', label: '저녁 약',          icon: 'moon',       type: 'med' },
    { key: 'meal',        label: '식사',             icon: 'utensils',   type: 'meal' },
    { key: 'water',       label: '물·수분',          icon: 'droplet',    type: 'water' },
    { key: 'walk',        label: '산책·가벼운 운동', icon: 'footprints', type: 'walk' },
    { key: 'sleep',       label: '수면 메모',        icon: 'bed',        type: 'sleep', memo: true, wide: true }
  ];
  var MED_KEYS = ['med_morning', 'med_noon', 'med_evening'];
  var SUGAR_TIMINGS = ['공복', '식후 2시간', '식사 전', '취침 전', '수시'];
  var NOTE_TAGS = ['기운 좋음', '기운 보통', '기운 없음', '식욕 좋음', '식욕 보통', '식욕 없음', '수면 부족', '어지럼', '기침', '부종', '변비', '통증'];
  var SCHED_CATS = {
    hospital: { label: '병원 진료', icon: 'stethoscope',    color: '#1E3A5F', bg: '#E8EEF6' },
    test:     { label: '검사',      icon: 'clipboard-list', color: '#2E6E8E', bg: '#E4EFF4' },
    med:      { label: '약 수령',   icon: 'pill',           color: '#5B5F9E', bg: '#ECECF8' },
    checkup:  { label: '검진',      icon: 'heart-pulse',    color: '#B8733E', bg: '#F9EEE3' },
    vaccine:  { label: '예방접종',  icon: 'syringe',        color: '#4F7A5C', bg: '#E9F2EC' },
    other:    { label: '기타',      icon: 'calendar-days',  color: '#8A6A3B', bg: '#F5EDDD' }
  };
  var SCHED_PRESETS = [
    { key: '정기 진료', cat: 'hospital', title: '정기 진료',     days: 14 },
    { key: '검사 결과', cat: 'test',     title: '검사 결과 확인', days: 7 },
    { key: '약 받기',   cat: 'med',      title: '처방약 받기',   days: 30 },
    { key: '건강검진',  cat: 'checkup',  title: '건강검진',      days: 180 },
    { key: '예방접종',  cat: 'vaccine',  title: '예방접종',      days: 365 }
  ];
  var RELATIONS = ['어머니', '아버지', '할머니', '할아버지', '장모님', '시어머니', '기타'];
  var PLACE_KINDS = { hospital: { label: '병원', icon: 'stethoscope' }, pharmacy: { label: '약국', icon: 'pill' } };
  var HOSP_MODES = {
    internal:  { label: '내과',   q: '내과',   icon: 'stethoscope' },
    clinic:    { label: '의원',   q: '의원',   icon: 'hospital' },
    pharmacy:  { label: '약국',   q: '약국',   icon: 'pill' },
    emergency: { label: '응급실', q: '응급실', icon: 'circle-alert' }
  };
  var HOSP_MODE_KEYS = ['internal', 'clinic', 'pharmacy', 'emergency'];
  var EMERG_NUMBERS = [
    { num: '119',  label: '응급 · 구급차',   cls: 'e119' },
    { num: '1339', label: '응급의료 상담',   cls: '' },
    { num: '129',  label: '보건복지상담',    cls: '' }
  ];

  /* ---------- state ---------- */
  var state = null;
  var ui = { tab: 'home', filter: 'all' };
  var modalCtx = {};
  var pendingConfirm = null;
  var toastTimer = null;
  var docDays = 7;

  function blankRecord(o) {
    return Object.assign({
      id: uid('r'), personId: null, type: 'bp', ts: Date.now(), sys: null, dia: null, pulse: null, value: null,
      timing: null, memo: '', tags: null, care: null, by: null
    }, o || {});
  }
  function defaultState() {
    return { version: 1, seeded: true, people: [], records: [], schedules: [], questions: [], activePersonId: null, lastCheck: null, settings: { bigFont: false, caregiver: '나' } };
  }

  function seed() {
    var now = new Date();
    var today = startOfDay(now);
    var sinceMid = now.getTime() - today.getTime();
    var P = 'person_mom';

    var people = [{
      id: P, sample: true, name: '어머니', relation: '어머니', birthDate: '', ageNote: '70대',
      memo: '정기 진료: 동네 내과 (한 달에 한 번)', createdAt: now.getTime() - 60 * 86400000
    }];

    var records = [];
    function at(dayOffset, h, m) { var d = new Date(today); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.getTime(); }
    function todayAt(frac) { return today.getTime() + Math.max(20000, Math.floor(sinceMid * frac)); }

    [[-38, 128, 80, 72], [-35, 130, 81, 73], [-32, 126, 79, 70], [-29, 133, 83, 75], [-26, 129, 80, 72], [-23, 131, 82, 74],
     [-20, 127, 80, 71], [-17, 134, 84, 76], [-14, 130, 81, 73], [-11, 128, 79, 71], [-8, 132, 82, 74], [-5, 129, 81, 72],
     [-3, 135, 84, 76], [-1, 131, 82, 73]].forEach(function (b) {
      records.push(blankRecord({ personId: P, type: 'bp', ts: at(b[0], 8, 30), sys: b[1], dia: b[2], pulse: b[3], memo: '아침 식전 측정' }));
    });

    [[-36, 97, '공복'], [-33, 143, '식후 2시간'], [-30, 96, '공복'], [-27, 139, '식후 2시간'], [-24, 98, '공복'], [-21, 145, '식후 2시간'],
     [-18, 95, '공복'], [-15, 141, '식후 2시간'], [-12, 97, '공복'], [-9, 138, '식후 2시간'], [-6, 96, '공복'], [-4, 140, '식후 2시간'],
     [-2, 98, '공복'], [-1, 136, '식후 2시간']].forEach(function (s) {
      var fasting = s[2] === '공복';
      records.push(blankRecord({ personId: P, type: 'sugar', ts: at(s[0], fasting ? 7 : 14, fasting ? 20 : 10), value: s[1], timing: s[2], memo: fasting ? '아침 식사 전' : '점심 식사 후' }));
    });

    [[-33, 72], [-20, 71], [-10, 74], [-2, 73]].forEach(function (p) {
      records.push(blankRecord({ personId: P, type: 'pulse', ts: at(p[0], 20, 0), value: p[1], memo: '저녁 휴식 중' }));
    });

    [[-40, 62.4], [-33, 62.2], [-26, 62.0], [-19, 61.8], [-12, 61.5], [-6, 61.4], [-1, 61.2]].forEach(function (w) {
      records.push(blankRecord({ personId: P, type: 'weight', ts: at(w[0], 7, 50), value: w[1], memo: '' }));
    });

    for (var i = 20; i >= 1; i--) {
      var day = -i;
      records.push(blankRecord({ personId: P, type: 'med', ts: at(day, 7, 45), care: 'med_morning', memo: '', by: '나' }));
      if (i % 5 !== 2) records.push(blankRecord({ personId: P, type: 'med', ts: at(day, 12, 30), care: 'med_noon', memo: '', by: '나' }));
      if (i % 7 !== 4) records.push(blankRecord({ personId: P, type: 'med', ts: at(day, 18, 50), care: 'med_evening', memo: '', by: '나' }));
      if (i % 4 !== 3) records.push(blankRecord({ personId: P, type: 'meal', ts: at(day, 8, 10), care: 'meal', memo: '', by: '나' }));
      if (i % 3 !== 0) records.push(blankRecord({ personId: P, type: 'water', ts: at(day, 10, 30), care: 'water', memo: '', by: '나' }));
      if (i % 2 === 0) records.push(blankRecord({ personId: P, type: 'walk', ts: at(day, 16, 30), care: 'walk', memo: '', by: '나' }));
    }

    [[-6, '밤 11시~아침 6시 · 7시간'], [-4, '밤에 두 번 깨심 · 5시간'], [-1, '밤 10시 30분~아침 6시 · 7시간 반']].forEach(function (sl) {
      records.push(blankRecord({ personId: P, type: 'sleep', ts: at(sl[0], 7, 20), care: 'sleep', memo: sl[1], by: '나' }));
    });

    [[-9, ['기운 보통'], '아침 식사 잘하심. 오후에 조금 피곤해 보였어요.'],
     [-4, ['수면 부족'], '밤에 두 번 깨심. 낮에 졸려하셨다고 하세요.'],
     [-1, ['기운 좋음'], '산책 20분 다녀오심. 오늘은 컨디션이 좋아 보여요.']].forEach(function (nt) {
      records.push(blankRecord({ personId: P, type: 'note', ts: at(nt[0], 19, 0), memo: nt[2], tags: nt[1], by: '나' }));
    });

    records.push(blankRecord({ personId: P, type: 'med', ts: todayAt(0.25), care: 'med_morning', memo: '', by: '나' }));
    records.push(blankRecord({ personId: P, type: 'meal', ts: todayAt(0.32), care: 'meal', memo: '', by: '나' }));

    function dk(n) { return dateKey(addDays(today, n)); }
    var schedules = [
      { id: uid('s'), personId: P, cat: 'hospital', title: '동네 내과 정기 진료', date: dk(2), memo: '혈압 기록 챙겨 가기', done: false, doneDate: null },
      { id: uid('s'), personId: P, cat: 'test', title: '혈액검사 결과 확인', date: dk(5), memo: '', done: false, doneDate: null },
      { id: uid('s'), personId: P, cat: 'med', title: '처방약 받기', date: dk(9), memo: '오전 중에 방문', done: false, doneDate: null },
      { id: uid('s'), personId: P, cat: 'checkup', title: '건강검진 예약', date: dk(18), memo: '전날 저녁 9시 이후 금식', done: false, doneDate: null },
      { id: uid('s'), personId: P, cat: 'vaccine', title: '독감 예방접종', date: dk(-12), memo: '', done: true, doneDate: dk(-12) }
    ];
    var questions = [
      { id: uid('q'), personId: P, text: '최근 혈압 기록을 보고 지금 드시는 약을 조절할 필요가 있는지 여쭤보기', done: false, createdAt: now.getTime() - 3 * 86400000, doneAt: null },
      { id: uid('q'), personId: P, text: '식후 혈당이 조금 오르는 편인데 식사에서 신경 쓸 부분이 있는지', done: false, createdAt: now.getTime() - 2 * 86400000, doneAt: null },
      { id: uid('q'), personId: P, text: '요즘 밤에 자주 깨시는데 수면 때문에 걱정해야 할 점이 있는지', done: false, createdAt: now.getTime() - 1 * 86400000, doneAt: null }
    ];

    return { version: 1, seeded: true, people: people, records: records, schedules: schedules, questions: questions, activePersonId: P, lastCheck: null, settings: { bigFont: false, caregiver: '나' } };
  }

  function normalizeState(raw) {
    var src = raw && raw.data && typeof raw.data === 'object' ? raw.data : raw;
    var s = defaultState();
    if (!src || typeof src !== 'object') return s;
    s.people = Array.isArray(src.people) ? src.people.filter(function (p) { return p && p.id; }).map(function (p) {
      return { id: String(p.id), sample: !!p.sample, name: p.name || '이름 없음', relation: p.relation || '', birthDate: p.birthDate || '', ageNote: p.ageNote || '', memo: p.memo || '', createdAt: Number(p.createdAt) || Date.now() };
    }) : [];
    s.records = Array.isArray(src.records) ? src.records.filter(function (r) { return r && TYPES[r.type]; }).map(function (r) {
      var ts = typeof r.ts === 'string' ? Date.parse(r.ts) : Number(r.ts);
      return blankRecord(Object.assign({}, r, {
        ts: isFinite(ts) ? ts : Date.now(),
        sys: numOrNull(r.sys), dia: numOrNull(r.dia), pulse: numOrNull(r.pulse), value: numOrNull(r.value),
        timing: r.timing || null, memo: r.memo || '', tags: Array.isArray(r.tags) ? r.tags.map(String).slice(0, 6) : null,
        care: r.care || null, by: r.by || null
      }));
    }) : [];
    s.schedules = Array.isArray(src.schedules) ? src.schedules.filter(function (x) { return x && x.id && x.date; }).map(function (x) {
      return { id: x.id, personId: x.personId || null, cat: SCHED_CATS[x.cat] ? x.cat : 'other', title: x.title || '일정', date: x.date, memo: x.memo || '', done: !!x.done, doneDate: x.doneDate || null };
    }) : [];
    s.questions = Array.isArray(src.questions) ? src.questions.filter(function (q) { return q && q.text; }).map(function (q) {
      return { id: q.id || uid('q'), personId: q.personId || null, text: String(q.text).slice(0, 200), done: !!q.done, createdAt: Number(q.createdAt) || Date.now(), doneAt: q.doneAt || null };
    }) : [];
    s.activePersonId = src.activePersonId || (s.people[0] ? s.people[0].id : null);
    if (!s.people.some(function (p) { return p.id === s.activePersonId; })) s.activePersonId = s.people[0] ? s.people[0].id : null;
    s.settings = Object.assign({ bigFont: false, caregiver: '나' }, src.settings || {});
    if (!s.settings.caregiver) s.settings.caregiver = '나';
    var lc = src.lastCheck;
    if (lc && (lc.kind === 'add' || lc.kind === 'remove' || lc.kind === 'edit')) {
      s.lastCheck = { kind: lc.kind, id: lc.id || null, rec: lc.kind === 'remove' && lc.rec && TYPES[lc.rec.type] ? lc.rec : null, key: lc.key || null, label: lc.label || '', prevMemo: lc.prevMemo };
    }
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
    catch (e) { toast('저장 공간이 부족해요. 백업 후 정리해 주세요.'); return false; }
  }

  function activePerson() {
    if (!state || !state.people.length) return null;
    var p = state.people.find(function (x) { return x.id === state.activePersonId; });
    if (!p) { p = state.people[0]; state.activePersonId = p.id; }
    return p;
  }
  function caregiverName() { return (state && state.settings && state.settings.caregiver) || '나'; }
  function recsOf(personId) { return state.records.filter(function (r) { return r.personId === personId; }); }
  function vitalRecs(personId, type) {
    return state.records.filter(function (r) { return r.personId === personId && r.type === type && (type === 'bp' ? (r.sys != null && r.dia != null) : r.value != null); })
      .sort(function (a, b) { return a.ts - b.ts; });
  }

  /* ---------- computations ---------- */
  function calcStreak(has) {
    var d = startOfDay(new Date());
    if (!has(dateKey(d))) d.setDate(d.getDate() - 1);
    var n = 0;
    while (has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function sortSchedulesOpen(list) {
    return list.slice().sort(function (a, b) { return a.date.localeCompare(b.date) || a.title.localeCompare(b.title); });
  }
  function careItemOf(key) { return CARE_ITEMS.filter(function (c) { return c.key === key; })[0] || null; }
  function recTitle(r) {
    if (r.type === 'med' || r.type === 'meal' || r.type === 'water' || r.type === 'walk' || r.type === 'sleep') {
      var c = r.care ? careItemOf(r.care) : null;
      if (c) return c.label;
    }
    return TYPES[r.type] ? TYPES[r.type].label : '기록';
  }
  function recDetail(r) {
    if (r.type === 'bp') return trimNum(r.sys) + '/' + trimNum(r.dia) + ' mmHg' + (r.pulse != null ? ' · 맥박 ' + trimNum(r.pulse) + ' bpm' : '');
    if (r.type === 'sugar') return trimNum(r.value) + ' mg/dL' + (r.timing ? ' · ' + r.timing : '');
    if (r.type === 'pulse') return trimNum(r.value) + ' bpm';
    if (r.type === 'weight') return trimNum(r.value) + ' kg';
    if (r.type === 'sleep') return r.memo || '';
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
  function personBadges(person) {
    var out = [];
    out.push('<span class="badge primary">' + icon('users') + esc(person.relation || '가족') + '</span>');
    var yy = person.birthDate ? ageYears(person.birthDate) : null;
    if (yy != null) out.push('<span class="badge">' + yy + '세' + (person.birthDate ? ' · ' + person.birthDate.replace(/-/g, '.') : '') + '</span>');
    else if (person.ageNote) out.push('<span class="badge">' + esc(person.ageNote) + '</span>');
    if (person.sample) out.push('<span class="badge">샘플 데이터</span>');
    return out.join('');
  }

  /* ---------- clipboard / toast / modal plumbing ---------- */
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
  function hideToast() {
    var root = $('#toastRoot'); if (root) root.innerHTML = '';
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  }
  function toast(msg, opts) {
    opts = opts || {};
    var root = $('#toastRoot');
    if (!root) return;
    if (toastTimer) clearTimeout(toastTimer);
    root.innerHTML = '<div class="toast' + (opts.action ? '' : ' plain') + '"><span>' + esc(msg) + '</span>' +
      (opts.action ? '<button type="button" id="toastAction">' + esc(opts.action) + '</button>' : '') + '</div>';
    if (opts.action) {
      var b = $('#toastAction');
      if (b) b.addEventListener('click', function () { hideToast(); if (opts.onAction) opts.onAction(); });
    }
    toastTimer = setTimeout(hideToast, opts.duration || (opts.action ? 6000 : 2600));
  }
  function openModal(html, center) {
    var root = $('#modalRoot');
    root.innerHTML = '<div class="modal-backdrop' + (center ? ' center' : '') + '" data-action="backdrop"><div class="sheet" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.classList.add('modal-open');
  }
  function closeModal() {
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

  /* =========================================================
     오늘 체크보드 (복약 · 식사 · 물 · 산책 · 수면)
     ========================================================= */
  function todayCareMap(personId) {
    var tk = dateKey(new Date());
    var map = {};
    state.records.forEach(function (r) {
      if (r.personId !== personId || !r.care) return;
      if (dateKey(new Date(r.ts)) !== tk) return;
      if (!map[r.care] || r.ts > map[r.care].ts) map[r.care] = r;
    });
    return map;
  }
  function careShareText(person, map) {
    var d = new Date();
    var lines = ['[' + person.name + ' 오늘 현황 ' + (d.getMonth() + 1) + '/' + d.getDate() + ']'];
    CARE_ITEMS.forEach(function (c) {
      var r = map[c.key];
      if (r) {
        var by = r.by && r.by !== '나' ? ' · ' + r.by : '';
        var extra = c.memo && r.memo ? ' — ' + r.memo : '';
        lines.push('✅ ' + c.label + ' (' + fmtClock(r.ts) + by + ')' + extra);
      } else {
        lines.push('⬜ ' + c.label);
      }
    });
    lines.push('');
    lines.push('부모님 수첩에서 공유했어요');
    return lines.join('\n');
  }
  function toggleCare(key) {
    var person = activePerson(); if (!person) return;
    var item = careItemOf(key);
    if (!item) return;
    if (item.memo) { openSleepModal(null); return; }
    var map = todayCareMap(person.id);
    if (map[key]) {
      var old = map[key];
      state.records = state.records.filter(function (r) { return r.id !== old.id; });
      state.lastCheck = { kind: 'remove', rec: old, key: key, label: item.label };
      save(); render();
      toast(item.label + ' 체크를 풀었어요', { action: '되돌리기', onAction: undoCheck });
      return;
    }
    var rec = blankRecord({ personId: person.id, type: item.type, ts: Date.now(), care: key, memo: '', by: caregiverName() });
    state.records.push(rec);
    state.lastCheck = { kind: 'add', id: rec.id, key: key, label: item.label };
    if (!save()) { state.records = state.records.filter(function (r) { return r.id !== rec.id; }); state.lastCheck = null; return; }
    render();
    toast(item.label + ' 완료 · ' + fmtClock(rec.ts) + ' 기록했어요', { action: '되돌리기', onAction: undoCheck });
  }
  function undoCheck() {
    var u = state.lastCheck;
    if (!u) { toast('되돌릴 체크가 없어요'); return; }
    if (u.kind === 'add') {
      state.records = state.records.filter(function (r) { return r.id !== u.id; });
    } else if (u.kind === 'remove' && u.rec) {
      if (!state.records.some(function (r) { return r.id === u.rec.id; })) state.records.push(u.rec);
    } else if (u.kind === 'edit' && u.id) {
      var r = state.records.find(function (x) { return x.id === u.id; });
      if (r) r.memo = u.prevMemo || '';
    }
    state.lastCheck = null;
    save(); render();
    toast((u.label || '방금 체크') + '를 되돌렸어요');
  }
  function copyCareFlow() {
    var person = activePerson(); if (!person) return;
    var text = careShareText(person, todayCareMap(person.id));
    copyText(text).then(function (ok) {
      if (ok) toast('오늘 현황을 복사했어요 · 카카오톡에 붙여넣으세요', { duration: 3200 });
      else toast('복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.', { duration: 3200 });
    });
  }
  function openCaregiverModal() {
    modalCtx = { kind: 'caregiver' };
    openModal('<div class="sheet-head"><h3>기록자 이름</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="caregiver-hint">체크를 완료할 때 누가 기록했는지 이름으로 남아요. 예: 나, 큰딸, 아들, 며느리</p>' +
      '<form id="caregiverForm" novalidate><label class="field"><span>이름 (최대 10자)</span><input type="text" id="cg_name" maxlength="10" placeholder="예: 나" value="' + esc(caregiverName()) + '" autocomplete="off"></label>' +
      '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-forest">저장</button></div></form>');
  }
  function saveCaregiver() {
    var el = $('#cg_name'); var v = el ? String(el.value || '').trim().slice(0, 10) : '';
    if (!v) v = '나';
    state.settings.caregiver = v;
    save(); closeModal(); render();
    toast('기록자를 ' + v + '로 바꿨어요');
  }
  function openSleepModal(recordId) {
    var person = activePerson(); if (!person) return;
    var ex = null;
    if (recordId) ex = state.records.find(function (x) { return x.id === recordId && x.type === 'sleep'; }) || null;
    else ex = todayCareMap(person.id).sleep || null;
    var isToday = !!ex && dateKey(new Date(ex.ts)) === dateKey(new Date());
    modalCtx = { kind: 'sleep', editingId: ex ? ex.id : null, todayRec: isToday };
    openModal('<div class="sheet-head"><h3>수면 메모</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="caregiver-hint">오늘 밤잠은 어땠나요? 잔 시간이나 자다가 깬 횟수를 짧게 적어 두면 진료 때 도움이 돼요.</p>' +
      '<form id="sleepForm" novalidate>' +
        '<label class="field"><span>수면 메모</span><textarea id="sleepMemo" maxlength="200" placeholder="예: 밤 11시~아침 6시, 7시간 · 밤에 한 번 깸">' + esc(ex ? ex.memo : '') + '</textarea></label>' +
        '<div class="btn-row">' +
          (isToday ? '<button type="button" class="btn btn-outline" data-action="sleep-uncheck">체크 해제</button>' : '<button type="button" class="btn btn-outline" data-action="close-modal">취소</button>') +
          '<button type="submit" class="btn btn-primary">저장</button>' +
        '</div>' +
      '</form>');
  }
  function saveSleep() {
    if (!modalCtx || modalCtx.kind !== 'sleep') return;
    var person = activePerson(); if (!person) return;
    var el = $('#sleepMemo'); var v = el ? String(el.value || '').trim().slice(0, 200) : '';
    if (!v) { toast('수면 메모를 입력해 주세요'); if (el) el.focus(); return; }
    var editingId = modalCtx.editingId;
    if (editingId) {
      var r = state.records.find(function (x) { return x.id === editingId; });
      if (r) {
        var prev = r.memo;
        r.memo = v;
        state.lastCheck = { kind: 'edit', id: r.id, prevMemo: prev, label: '수면 메모' };
      }
    } else {
      var rec = blankRecord({ personId: person.id, type: 'sleep', ts: Date.now(), care: 'sleep', memo: v, by: caregiverName() });
      state.records.push(rec);
      state.lastCheck = { kind: 'add', id: rec.id, key: 'sleep', label: '수면 메모' };
    }
    closeModal();
    if (save()) { render(); toast('수면 메모를 저장했어요', { action: '되돌리기', onAction: undoCheck }); }
  }
  function sleepUncheck() {
    if (!modalCtx || modalCtx.kind !== 'sleep') return;
    var person = activePerson(); if (!person) return;
    var ex = todayCareMap(person.id).sleep;
    closeModal();
    if (!ex) return;
    state.records = state.records.filter(function (r) { return r.id !== ex.id; });
    state.lastCheck = { kind: 'remove', rec: ex, key: 'sleep', label: '수면 메모' };
    save(); render();
    toast('수면 메모 체크를 해제했어요', { action: '되돌리기', onAction: undoCheck });
  }

  /* =========================================================
     건강 수치 기록 (혈압 · 혈당 · 맥박 · 체중) — 판정 없음
     ========================================================= */
  function vitalPlaceholder(type) {
    if (type === 'bp') return { sys: '예: 130', dia: '예: 82', pulse: '예: 72', memo: '예: 아침 식전 측정' };
    if (type === 'sugar') return { value: '예: 98', memo: '예: 아침 식사 전' };
    if (type === 'pulse') return { value: '예: 72', memo: '예: 저녁 휴식 중' };
    return { value: '예: 61.5', memo: '예: 아침 공복' };
  }
  function openVitalModal(type, recordId) {
    if (!TYPES[type] || VITAL_TYPES.indexOf(type) < 0) return;
    var person = activePerson(); if (!person) return;
    var editing = recordId ? state.records.find(function (x) { return x.id === recordId; }) : null;
    var draft;
    if (editing) {
      draft = {
        type: type, tsLocal: fmtDateTimeLocal(editing.ts),
        sys: editing.sys != null ? String(editing.sys) : '', dia: editing.dia != null ? String(editing.dia) : '',
        pulse: editing.pulse != null ? String(editing.pulse) : '', value: editing.value != null ? String(editing.value) : '',
        timing: editing.timing || SUGAR_TIMINGS[0], memo: editing.memo || ''
      };
    } else {
      draft = { type: type, tsLocal: fmtDateTimeLocal(Date.now()), sys: '', dia: '', pulse: '', value: '', timing: SUGAR_TIMINGS[0], memo: '' };
    }
    modalCtx = { kind: 'vital', draft: draft, editingId: editing ? editing.id : null };
    renderVitalForm();
  }
  function syncVitalDraft() {
    if (!modalCtx || modalCtx.kind !== 'vital') return;
    var d = modalCtx.draft;
    var el;
    if ((el = $('#v_ts'))) d.tsLocal = el.value;
    if ((el = $('#v_sys'))) d.sys = el.value;
    if ((el = $('#v_dia'))) d.dia = el.value;
    if ((el = $('#v_pulse'))) d.pulse = el.value;
    if ((el = $('#v_value'))) d.value = el.value;
    if ((el = $('#v_memo'))) d.memo = el.value;
  }
  function renderVitalForm() {
    var d = modalCtx.draft; var editing = !!modalCtx.editingId;
    var T = TYPES[d.type];
    var ph = vitalPlaceholder(d.type);
    var fields = '';
    if (d.type === 'bp') {
      fields += '<div class="vital-pair">' +
        '<label class="field vital-num"><span>수축기 (mmHg)</span><input type="number" id="v_sys" inputmode="numeric" min="0" step="1" placeholder="' + ph.sys + '" value="' + esc(d.sys) + '"></label>' +
        '<label class="field vital-num"><span>이완기 (mmHg)</span><input type="number" id="v_dia" inputmode="numeric" min="0" step="1" placeholder="' + ph.dia + '" value="' + esc(d.dia) + '"></label>' +
      '</div>' +
      '<p class="vital-hint">보통 ‘수축기 / 이완기’ 순서로 적어요. 예: 130 / 82</p>' +
      '<label class="field vital-big"><span>맥박 (선택, bpm)</span><input type="number" id="v_pulse" inputmode="numeric" min="0" step="1" placeholder="' + ph.pulse + '" value="' + esc(d.pulse) + '"></label>';
    } else if (d.type === 'sugar') {
      fields += '<label class="field vital-big"><span>혈당 (mg/dL)</span><input type="number" id="v_value" inputmode="decimal" min="0" step="any" placeholder="' + ph.value + '" value="' + esc(d.value) + '"></label>' +
        '<div class="field"><span class="field-label">측정 시점</span><div class="tag-chips" role="group" aria-label="측정 시점">' +
          SUGAR_TIMINGS.map(function (t) { return '<button type="button" class="tag-chip' + (d.timing === t ? ' on' : '') + '" data-action="vital-timing" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
        '</div></div>';
    } else if (d.type === 'pulse') {
      fields += '<label class="field vital-big"><span>맥박 (bpm)</span><input type="number" id="v_value" inputmode="numeric" min="0" step="1" placeholder="' + ph.value + '" value="' + esc(d.value) + '"></label>';
    } else {
      fields += '<label class="field vital-big"><span>체중 (kg)</span><input type="number" id="v_value" inputmode="decimal" min="0" step="0.1" placeholder="' + ph.value + '" value="' + esc(d.value) + '"></label>';
    }
    openModal(
      '<div class="sheet-head"><h3>' + T.label + (editing ? ' 기록 수정' : ' 기록') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="vitalForm" novalidate>' +
        fields +
        '<label class="field"><span>날짜와 시간</span><input type="datetime-local" id="v_ts" value="' + esc(d.tsLocal) + '"></label>' +
        '<label class="field"><span>메모 (선택)</span><textarea id="v_memo" maxlength="200" placeholder="' + esc(ph.memo) + '">' + esc(d.memo) + '</textarea></label>' +
        '<p class="vital-note">' + icon('info') + '<span>단순 기록 도구 · 판정은 담당 의료진 확인</span></p>' +
        '<div class="form-error" id="v_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '기록 저장') + '</button></div>' +
        (editing ? '<button type="button" class="btn btn-danger btn-block" style="margin-top:10px" data-action="vital-delete">' + icon('trash-2') + ' 이 기록 삭제하기</button>' : '') +
      '</form>'
    );
  }
  function saveVitalForm() {
    syncVitalDraft();
    if (!modalCtx || modalCtx.kind !== 'vital') return;
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var person = activePerson(); if (!person) return;
    var ts = new Date(d.tsLocal).getTime();
    if (!d.tsLocal || isNaN(ts)) { showFormError('v_error', '날짜와 시간을 확인해 주세요.'); return; }
    var fields = { ts: ts, memo: String(d.memo || '').trim().slice(0, 200) };
    if (d.type === 'bp') {
      var sys = Number(d.sys), dia = Number(d.dia);
      if (d.sys === '' || d.dia === '' || !isFinite(sys) || !isFinite(dia) || sys <= 0 || dia <= 0) { showFormError('v_error', '수축기와 이완기 수치를 숫자로 입력해 주세요.'); return; }
      if (sys <= dia) { showFormError('v_error', '수축기 수치가 이완기보다 커야 해요. 예: 130 / 82'); return; }
      var pl = null;
      if (d.pulse !== '' && d.pulse != null) { pl = Number(d.pulse); if (!isFinite(pl) || pl <= 0) { showFormError('v_error', '맥박은 숫자로 입력해 주세요.'); return; } }
      fields.sys = sys; fields.dia = dia; fields.pulse = pl; fields.value = null; fields.timing = null;
    } else {
      var val = Number(d.value);
      if (d.value === '' || d.value == null || !isFinite(val) || val <= 0) { showFormError('v_error', TYPES[d.type].label + ' 수치를 숫자로 입력해 주세요.'); return; }
      fields.value = val; fields.sys = null; fields.dia = null; fields.pulse = null;
      fields.timing = d.type === 'sugar' ? (d.timing || SUGAR_TIMINGS[0]) : null;
    }
    if (editingId) {
      var r = state.records.find(function (x) { return x.id === editingId; });
      if (r) Object.assign(r, fields);
    } else {
      var rec = blankRecord(Object.assign({ personId: person.id, type: d.type, care: null, by: caregiverName() }, fields));
      state.records.push(rec);
    }
    closeModal();
    if (save()) { render(); toast(editingId ? '기록을 수정했어요' : TYPES[d.type].label + ' 기록을 저장했어요'); }
  }
  function vitalDeleteFromModal() {
    if (!modalCtx || modalCtx.kind !== 'vital') return;
    var id = modalCtx.editingId;
    if (!id) return;
    closeModal();
    deleteRecordFlow(id);
  }

  /* =========================================================
     컨디션 메모
     ========================================================= */
  function openNoteModal(recordId) {
    var person = activePerson(); if (!person) return;
    var editing = recordId ? state.records.find(function (x) { return x.id === recordId; }) : null;
    var draft = editing
      ? { tsLocal: fmtDateTimeLocal(editing.ts), memo: editing.memo || '', tags: (editing.tags || []).slice() }
      : { tsLocal: fmtDateTimeLocal(Date.now()), memo: '', tags: [] };
    modalCtx = { kind: 'note', draft: draft, editingId: editing ? editing.id : null };
    renderNoteForm();
  }
  function syncNoteDraft() {
    if (!modalCtx || modalCtx.kind !== 'note') return;
    var m = $('#n_memo'); if (m) modalCtx.draft.memo = m.value;
    var t = $('#n_ts'); if (t) modalCtx.draft.tsLocal = t.value;
  }
  function renderNoteForm() {
    var d = modalCtx.draft; var editing = !!modalCtx.editingId;
    openModal(
      '<div class="sheet-head"><h3>' + (editing ? '컨디션 메모 수정' : '컨디션 메모') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="noteForm" novalidate>' +
        '<div class="field"><span class="field-label">오늘 눈에 띈 점 (여러 개 선택 가능)</span><div class="tag-chips" role="group" aria-label="컨디션 태그">' +
          NOTE_TAGS.map(function (t) { return '<button type="button" class="tag-chip' + (d.tags.indexOf(t) >= 0 ? ' on' : '') + '" data-action="note-tag" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
        '</div></div>' +
        '<label class="field"><span>메모</span><textarea id="n_memo" maxlength="200" placeholder="예: 아침 식사 잘하심. 오후에 조금 피곤해 보였어요.">' + esc(d.memo) + '</textarea></label>' +
        '<label class="field"><span>날짜와 시간</span><input type="datetime-local" id="n_ts" value="' + esc(d.tsLocal) + '"></label>' +
        '<div class="form-error" id="n_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '저장') + '</button></div>' +
        (editing ? '<button type="button" class="btn btn-danger btn-block" style="margin-top:10px" data-action="note-delete">' + icon('trash-2') + ' 이 메모 삭제하기</button>' : '') +
      '</form>'
    );
  }
  function saveNoteForm() {
    syncNoteDraft();
    if (!modalCtx || modalCtx.kind !== 'note') return;
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var person = activePerson(); if (!person) return;
    var ts = new Date(d.tsLocal).getTime();
    if (!d.tsLocal || isNaN(ts)) { showFormError('n_error', '날짜와 시간을 확인해 주세요.'); return; }
    var memo = String(d.memo || '').trim().slice(0, 200);
    var tags = d.tags.filter(function (t) { return NOTE_TAGS.indexOf(t) >= 0; }).slice(0, 6);
    if (!memo && !tags.length) { showFormError('n_error', '태그를 고르거나 메모를 입력해 주세요.'); return; }
    var fields = { ts: ts, memo: memo, tags: tags.length ? tags : null };
    if (editingId) {
      var r = state.records.find(function (x) { return x.id === editingId; });
      if (r) Object.assign(r, fields);
    } else {
      state.records.push(blankRecord(Object.assign({ personId: person.id, type: 'note', care: null, by: caregiverName() }, fields)));
    }
    closeModal();
    if (save()) { render(); toast(editingId ? '컨디션 메모를 수정했어요' : '컨디션 메모를 저장했어요'); }
  }
  function noteDeleteFromModal() {
    if (!modalCtx || modalCtx.kind !== 'note') return;
    var id = modalCtx.editingId; if (!id) return;
    closeModal(); deleteRecordFlow(id);
  }

  /* =========================================================
     의사에게 물어볼 질문 메모
     ========================================================= */
  function openQuestionModal(id) {
    var person = activePerson(); if (!person) return;
    var editing = id ? state.questions.find(function (q) { return q.id === id; }) : null;
    modalCtx = { kind: 'question', editingId: editing ? editing.id : null };
    openModal(
      '<div class="sheet-head"><h3>' + (editing ? '질문 수정' : '의사에게 물어볼 질문') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<p class="caregiver-hint">진료실에서 여쭤볼 것을 적어 두면 <b>진료실 1장 요약</b>에 그대로 정리돼요.</p>' +
      '<form id="questionForm" novalidate>' +
        '<label class="field"><span>질문 내용</span><textarea id="q_text" maxlength="200" placeholder="예: 최근 혈압 기록을 보고 약 조절이 필요한지">' + esc(editing ? editing.text : '') + '</textarea></label>' +
        '<div class="form-error" id="q_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '질문 추가') + '</button></div>' +
        (editing ? '<button type="button" class="btn btn-danger btn-block" style="margin-top:10px" data-action="question-delete">' + icon('trash-2') + ' 질문 삭제하기</button>' : '') +
      '</form>'
    );
  }
  function saveQuestion() {
    if (!modalCtx || modalCtx.kind !== 'question') return;
    var person = activePerson(); if (!person) return;
    var el = $('#q_text'); var text = el ? String(el.value || '').trim().slice(0, 200) : '';
    if (!text) { showFormError('q_error', '질문 내용을 입력해 주세요.'); if (el) el.focus(); return; }
    var editingId = modalCtx.editingId;
    if (editingId) {
      var q = state.questions.find(function (x) { return x.id === editingId; });
      if (q) q.text = text;
    } else {
      state.questions.push({ id: uid('q'), personId: person.id, text: text, done: false, createdAt: Date.now(), doneAt: null });
    }
    closeModal();
    if (save()) { render(); toast(editingId ? '질문을 수정했어요' : '질문을 추가했어요 · 진료실 요약에 함께 정리돼요'); }
  }
  function toggleQuestion(id) {
    var q = state.questions.find(function (x) { return x.id === id; });
    if (!q) return;
    q.done = !q.done; q.doneAt = q.done ? Date.now() : null;
    save(); render();
    toast(q.done ? '물어본 질문으로 표시했어요' : '다시 물어볼 질문으로 되돌렸어요');
  }
  async function deleteQuestionFlow(id) {
    var q = state.questions.find(function (x) { return x.id === id; });
    if (!q) return;
    closeModal();
    var ok = await confirmDialog({ title: '질문을 삭제할까요?', message: '‘' + esc(q.text.slice(0, 30)) + (q.text.length > 30 ? '…' : '') + '’ 질문을 지우면 되돌릴 수 없어요.', confirmText: '삭제', danger: true });
    if (!ok) return;
    state.questions = state.questions.filter(function (x) { return x.id !== id; });
    save(); render(); toast('질문을 삭제했어요');
  }

  /* =========================================================
     진료실 1장 요약 (Doctor Visit 1-Page Summary)
     ========================================================= */
  function aggWindow(recs, fromTs, toTs) {
    var o = {
      n: 0, daySet: {}, bpN: 0, sysSum: 0, diaSum: 0, bpLast: null,
      sugarN: 0, sugarSum: 0, fastN: 0, fastSum: 0, postN: 0, postSum: 0,
      pulseN: 0, pulseSum: 0, pulseLast: null,
      weightN: 0, weightFirst: null, weightLast: null,
      medChecks: 0, mealN: 0, waterN: 0, walkN: 0, sleepN: 0, noteN: 0
    };
    recs.forEach(function (r) {
      if (r.ts < fromTs || r.ts >= toTs) return;
      o.n++;
      o.daySet[dateKey(new Date(r.ts))] = 1;
      if (r.type === 'bp' && r.sys != null && r.dia != null) { o.bpN++; o.sysSum += Number(r.sys); o.diaSum += Number(r.dia); o.bpLast = r; }
      else if (r.type === 'sugar' && r.value != null) {
        o.sugarN++; o.sugarSum += Number(r.value);
        if (r.timing === '공복') { o.fastN++; o.fastSum += Number(r.value); }
        else if (r.timing === '식후 2시간') { o.postN++; o.postSum += Number(r.value); }
      }
      else if (r.type === 'pulse' && r.value != null) { o.pulseN++; o.pulseSum += Number(r.value); o.pulseLast = r; }
      else if (r.type === 'weight' && r.value != null) { o.weightN++; if (o.weightFirst == null) o.weightFirst = Number(r.value); o.weightLast = Number(r.value); }
      else if (r.type === 'med' && r.care && MED_KEYS.indexOf(r.care) >= 0) o.medChecks++;
      else if (r.type === 'meal' && r.care === 'meal') o.mealN++;
      else if (r.type === 'water' && r.care === 'water') o.waterN++;
      else if (r.type === 'walk' && r.care === 'walk') o.walkN++;
      else if (r.type === 'sleep' && r.care === 'sleep') o.sleepN++;
      else if (r.type === 'note') o.noteN++;
    });
    o.activeDays = Object.keys(o.daySet).length;
    o.medRate = o.activeDays ? Math.round(o.medChecks / (3 * o.activeDays) * 100) : null;
    return o;
  }
  function buildDocSummary(person, days) {
    var recs = recsOf(person.id).sort(function (a, b) { return a.ts - b.ts; });
    var today = startOfDay(new Date());
    var curTo = addDays(today, 1).getTime();
    var curFrom = addDays(today, -(days - 1)).getTime();
    var prevFrom = addDays(today, -(days * 2 - 1)).getTime();
    var cur = aggWindow(recs, curFrom, curTo);
    var prev = aggWindow(recs, prevFrom, curFrom);
    var deltas = [];
    function push(iconName, title, sub, badge) { deltas.push({ icon: iconName, title: title, sub: sub, badge: badge }); }

    var cSys = cur.bpN ? cur.sysSum / cur.bpN : null, pSys = prev.bpN ? prev.sysSum / prev.bpN : null;
    if (cSys != null && pSys != null && Math.abs(cSys - pSys) >= 3) {
      push('heart-pulse', '평균 수축기 혈압이 지난 기간보다 ' + Math.round(Math.abs(cSys - pSys)) + 'mmHg ' + (cSys > pSys ? '높아요' : '낮아요'),
        '지난 기간 평균 ' + Math.round(pSys) + ' → 최근 ' + Math.round(cSys) + ' mmHg', cSys > pSys ? '높음' : '낮음');
    }
    var cDia = cur.bpN ? cur.diaSum / cur.bpN : null, pDia = prev.bpN ? prev.diaSum / prev.bpN : null;
    if (cDia != null && pDia != null && Math.abs(cDia - pDia) >= 3) {
      push('heart-pulse', '평균 이완기 혈압이 지난 기간보다 ' + Math.round(Math.abs(cDia - pDia)) + 'mmHg ' + (cDia > pDia ? '높아요' : '낮아요'),
        '지난 기간 평균 ' + Math.round(pDia) + ' → 최근 ' + Math.round(cDia) + ' mmHg', cDia > pDia ? '높음' : '낮음');
    }
    var cFast = cur.fastN ? cur.fastSum / cur.fastN : null, pFast = prev.fastN ? prev.fastSum / prev.fastN : null;
    var cSg, pSg, sgLabel;
    if (cFast != null && pFast != null) { cSg = cFast; pSg = pFast; sgLabel = '공복 혈당'; }
    else { cSg = cur.sugarN ? cur.sugarSum / cur.sugarN : null; pSg = prev.sugarN ? prev.sugarSum / prev.sugarN : null; sgLabel = '평균 혈당'; }
    if (cSg != null && pSg != null && Math.abs(cSg - pSg) >= 10) {
      push('droplet', sgLabel + '이 지난 기간보다 ' + Math.round(Math.abs(cSg - pSg)) + 'mg/dL ' + (cSg > pSg ? '높아요' : '낮아요'),
        '지난 기간 평균 ' + Math.round(pSg) + ' → 최근 ' + Math.round(cSg) + ' mg/dL', cSg > pSg ? '높음' : '낮음');
    }
    var cPl = cur.pulseN ? cur.pulseSum / cur.pulseN : null, pPl = prev.pulseN ? prev.pulseSum / prev.pulseN : null;
    if (cPl != null && pPl != null && Math.abs(cPl - pPl) >= 5) {
      push('activity', '평균 맥박이 지난 기간보다 ' + Math.round(Math.abs(cPl - pPl)) + 'bpm ' + (cPl > pPl ? '높아요' : '낮아요'),
        '지난 기간 평균 ' + Math.round(pPl) + ' → 최근 ' + Math.round(cPl) + ' bpm', cPl > pPl ? '높음' : '낮음');
    }
    if (cur.weightLast != null && prev.weightLast != null) {
      var dw = cur.weightLast - prev.weightLast;
      if (Math.abs(dw) >= 0.3) {
        push('scale', '체중이 지난 기간보다 ' + trimNum(Math.abs(dw)) + 'kg ' + (dw > 0 ? '늘었어요' : '줄었어요'),
          '지난 기간 마지막 ' + trimNum(prev.weightLast) + 'kg → 최근 ' + trimNum(cur.weightLast) + 'kg', dw > 0 ? '늘어남' : '줄어듦');
      }
    }
    if (cur.medRate != null && prev.medRate != null && Math.abs(cur.medRate - prev.medRate) >= 15) {
      push('pill', '복약 체크율이 지난 기간보다 ' + Math.abs(cur.medRate - prev.medRate) + '%p ' + (cur.medRate > prev.medRate ? '높아요' : '낮아요'),
        '지난 기간 ' + prev.medRate + '% → 최근 ' + cur.medRate + '% (기록한 날 기준)', cur.medRate > prev.medRate ? '높음' : '낮음');
    }

    var sugarVal = '—', sugarUnit = '', sugarSub = '기록 없음';
    if (cur.sugarN) {
      var fAvg = cur.fastN ? Math.round(cur.fastSum / cur.fastN) : null;
      var pAvg = cur.postN ? Math.round(cur.postSum / cur.postN) : null;
      if (fAvg != null && pAvg != null) { sugarVal = String(fAvg); sugarUnit = 'mg/dL'; sugarSub = '공복 평균 · 식후 평균 ' + pAvg + ' (측정 ' + cur.sugarN + '회)'; }
      else if (fAvg != null) { sugarVal = String(fAvg); sugarUnit = 'mg/dL'; sugarSub = '공복 평균 · 측정 ' + cur.sugarN + '회'; }
      else if (pAvg != null) { sugarVal = String(pAvg); sugarUnit = 'mg/dL'; sugarSub = '식후 평균 · 측정 ' + cur.sugarN + '회'; }
      else { sugarVal = String(Math.round(cur.sugarSum / cur.sugarN)); sugarUnit = 'mg/dL'; sugarSub = '평균 · 측정 ' + cur.sugarN + '회'; }
    }
    var tiles = [
      { icon: 'heart-pulse', label: '혈압', c: '#1E3A5F', val: cur.bpN ? Math.round(cur.sysSum / cur.bpN) + '/' + Math.round(cur.diaSum / cur.bpN) : '—', unit: cur.bpN ? 'mmHg' : '', sub: cur.bpN ? '평균 · 측정 ' + cur.bpN + '회' : '기록 없음' },
      { icon: 'droplet', label: '혈당', c: '#9A7638', val: sugarVal, unit: sugarUnit, sub: sugarSub },
      { icon: 'activity', label: '맥박', c: '#2E6E8E', val: cur.pulseN ? String(Math.round(cur.pulseSum / cur.pulseN)) : '—', unit: cur.pulseN ? 'bpm' : '', sub: cur.pulseN ? '평균 · 측정 ' + cur.pulseN + '회' : '기록 없음' },
      { icon: 'scale', label: '체중', c: '#4A6A93', val: cur.weightLast != null ? trimNum(cur.weightLast) : '—', unit: cur.weightLast != null ? 'kg' : '', sub: cur.weightN > 1 ? '기간 변화 ' + (cur.weightLast - cur.weightFirst > 0 ? '+' : '') + trimNum(cur.weightLast - cur.weightFirst) + ' kg' : (cur.weightN ? '최근 기록 ' + cur.weightN + '회' : '기록 없음') },
      { icon: 'pill', label: '복약 체크', c: '#5B5F9E', val: cur.medChecks ? cur.medChecks + '/' + (3 * cur.activeDays) : '—', unit: cur.medChecks ? '칸' : '', sub: cur.medRate != null ? '기록한 ' + cur.activeDays + '일 기준 ' + cur.medRate + '%' : '기록 없음' },
      { icon: 'calendar-days', label: '기록한 날', c: '#8A6A3B', val: String(cur.activeDays), unit: '일', sub: '컨디션 메모 ' + cur.noteN + '개 · 수면 메모 ' + cur.sleepN + '개' }
    ];

    var curRecs = recs.filter(function (r) { return r.ts >= curFrom && r.ts < curTo; });
    return {
      cur: cur, prev: prev, deltas: deltas, tiles: tiles, curRecs: curRecs,
      recCount: cur.n, days: days, from: curFrom, to: curTo, hasPrev: prev.n > 0, activeDays: cur.activeDays
    };
  }
  function sumRow(dateTs, main, sub, memo) {
    var d = new Date(dateTs);
    return '<div class="sum-row"><span class="sr-date">' + fmtDateMD(d) + ' ' + fmtTime(dateTs) + '</span><b>' + esc(main) + '</b><small>' + esc(sub || '') + '</small>' +
      (memo ? '<span class="sr-memo">' + esc(memo) + '</span>' : '') + '</div>';
  }
  function docRecentHTML(s) {
    var bp = s.curRecs.filter(function (r) { return r.type === 'bp'; }).slice(-5).reverse();
    var sg = s.curRecs.filter(function (r) { return r.type === 'sugar'; }).slice(-5).reverse();
    var pl = s.curRecs.filter(function (r) { return r.type === 'pulse'; }).slice(-3).reverse();
    var wt = s.curRecs.filter(function (r) { return r.type === 'weight'; }).slice(-3).reverse();
    var blocks = [];
    if (bp.length) {
      blocks.push('<div class="doc-section" style="margin-top:10px"><h4 style="margin:0 2px 6px;font-size:.86rem;font-weight:800">혈압 <small style="font-weight:700;color:var(--muted);margin-left:6px">최근 ' + bp.length + '회</small></h4><div class="sum-block">' +
        bp.map(function (r) { return sumRow(r.ts, r.sys + '/' + r.dia + ' mmHg', (r.pulse != null ? '맥박 ' + r.pulse + ' bpm' : '') + (r.memo ? ' · ' + r.memo : ''), ''); }).join('') + '</div></div>');
    }
    if (sg.length) {
      blocks.push('<div class="doc-section" style="margin-top:10px"><h4 style="margin:0 2px 6px;font-size:.86rem;font-weight:800">혈당 <small style="font-weight:700;color:var(--muted);margin-left:6px">최근 ' + sg.length + '회</small></h4><div class="sum-block">' +
        sg.map(function (r) { return sumRow(r.ts, trimNum(r.value) + ' mg/dL', (r.timing || '') + (r.memo ? ' · ' + r.memo : ''), ''); }).join('') + '</div></div>');
    }
    if (pl.length) {
      blocks.push('<div class="doc-section" style="margin-top:10px"><h4 style="margin:0 2px 6px;font-size:.86rem;font-weight:800">맥박 <small style="font-weight:700;color:var(--muted);margin-left:6px">최근 ' + pl.length + '회</small></h4><div class="sum-block">' +
        pl.map(function (r) { return sumRow(r.ts, trimNum(r.value) + ' bpm', r.memo || '', ''); }).join('') + '</div></div>');
    }
    if (wt.length) {
      var wDelta = s.cur.weightN > 1 ? ' (' + (s.cur.weightLast - s.cur.weightFirst > 0 ? '+' : '') + trimNum(s.cur.weightLast - s.cur.weightFirst) + ' kg)' : '';
      blocks.push('<div class="doc-section" style="margin-top:10px"><h4 style="margin:0 2px 6px;font-size:.86rem;font-weight:800">체중 <small style="font-weight:700;color:var(--muted);margin-left:6px">최근 ' + wt.length + '회' + wDelta + '</small></h4><div class="sum-block">' +
        wt.map(function (r) { return sumRow(r.ts, trimNum(r.value) + ' kg', r.memo || '', ''); }).join('') + '</div></div>');
    }
    if (!blocks.length) return '<div class="doc-empty-line">최근 ' + s.days + '일 동안 기록한 건강 수치가 없어요.</div>';
    return blocks.join('');
  }
  function docQuestionsHTML(person) {
    var qs = state.questions.filter(function (q) { return q.personId === person.id; });
    if (!qs.length) return '<div class="doc-empty-line">아직 적어 둔 질문이 없어요. 홈의 <b>의사에게 물어볼 것</b>에서 추가할 수 있어요.</div>';
    qs = qs.slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || a.createdAt - b.createdAt; });
    return '<div class="sum-block">' + qs.map(function (q) {
      return '<div class="q-print' + (q.done ? ' done' : '') + '"><span class="qp-box">' + (q.done ? icon('check') : '') + '</span><span>' + esc(q.text) + (q.done ? '<small>물어봄</small>' : '') + '</span></div>';
    }).join('') + '</div>';
  }
  function docNotesHTML(s) {
    var notes = s.curRecs.filter(function (r) { return r.type === 'note'; }).slice(-6).reverse();
    var sleeps = s.curRecs.filter(function (r) { return r.type === 'sleep' && r.memo; }).slice(-4).reverse();
    if (!notes.length && !sleeps.length) return '<div class="doc-empty-line">최근 ' + s.days + '일 동안 남긴 컨디션·수면 메모가 없어요.</div>';
    var html = '<div class="sum-block">';
    notes.forEach(function (r) {
      var d = new Date(r.ts);
      var tags = (r.tags && r.tags.length) ? (r.tags.join(', ') + ' · ') : '';
      html += '<div class="note-print"><b>' + fmtDateMD(d) + ' ' + fmtTime(r.ts) + ' · 컨디션 메모</b>' + (tags ? '<span class="cat-tag">' + esc(r.tags.join(' · ')) + '</span> ' : '') + esc(r.memo || '') + '</div>';
    });
    sleeps.forEach(function (r) {
      var d = new Date(r.ts);
      html += '<div class="note-print"><b>' + fmtDateMD(d) + ' · 수면 메모</b>' + esc(r.memo) + '</div>';
    });
    html += '</div>';
    return html;
  }
  function docHTML(person, days) {
    var s = buildDocSummary(person, days);
    var fromD = new Date(s.from), toD = new Date(s.to - 1);
    var yy = person.birthDate ? ageYears(person.birthDate) : null;
    var metaParts = [person.relation || '가족'];
    if (yy != null) metaParts.push(yy + '세');
    else if (person.ageNote) metaParts.push(person.ageNote);
    if (person.memo) metaParts.push(person.memo);
    var deltaHTML;
    if (s.deltas.length) {
      deltaHTML = '<div class="delta-list">' + s.deltas.map(function (dd) {
        return '<div class="delta-item info"><span class="delta-ic">' + icon(dd.icon) + '</span>' +
          '<span class="delta-main"><span class="delta-title" style="display:block">' + esc(dd.title) + '</span><span class="delta-sub" style="display:block">' + esc(dd.sub) + '</span></span>' +
          '<span class="delta-badge">' + esc(dd.badge) + '</span></div>';
      }).join('') + '</div>';
    } else if (!s.hasPrev) {
      deltaHTML = '<div class="delta-list"><div class="delta-item stable"><span class="delta-ic">' + icon('clock') + '</span><span class="delta-main"><span class="delta-title" style="display:block">앞선 기간 기록이 아직 없어요</span><span class="delta-sub" style="display:block">기록이 쌓이면 지난 기간과 견줘 달라진 수치를 숫자로 정리해 드려요.</span></span></div></div>';
    } else {
      deltaHTML = '<div class="delta-list"><div class="delta-item stable"><span class="delta-ic">' + icon('check') + '</span><span class="delta-main"><span class="delta-title" style="display:block">지난 기간과 큰 차이가 없어요</span><span class="delta-sub" style="display:block">앞선 ' + days + '일 평균과 견줘 눈에 띄는 수치 변화가 없어요.</span></span><span class="delta-badge">비슷함</span></div></div>';
    }
    var tileHTML = '<div class="doc-grid">' + s.tiles.map(function (t) {
      return '<div class="doc-tile"><div class="doc-tile-top" style="--c:' + t.c + '">' + icon(t.icon) + t.label + '</div>' +
        '<div class="doc-tile-val">' + esc(t.val) + (t.unit ? '<small>' + t.unit + '</small>' : '') + '</div>' +
        '<div class="doc-tile-sub">' + esc(t.sub) + '</div></div>';
    }).join('') + '</div>';
    return '<div class="doc-page"><div class="doc-sheet">' +
      '<header class="doc-top"><div><span class="doc-kicker">DOCTOR VISIT SUMMARY</span><h2>진료실 1장 요약</h2></div>' +
        '<button type="button" class="doc-close" data-action="close-doc" aria-label="닫기">' + icon('x') + '</button></header>' +
      '<div class="doc-body">' +
        '<section class="doc-hero">' +
          '<div class="doc-person"><div class="doc-avatar">' + icon('heart') + '</div><div><h3>' + esc(person.name) + '</h3><p>' + esc(metaParts.join(' · ')) + '</p></div></div>' +
          '<div class="doc-meta">최근 ' + days + '일 · ' + (fromD.getMonth() + 1) + '/' + fromD.getDate() + '(' + WD[fromD.getDay()] + ') ~ ' + (toD.getMonth() + 1) + '/' + toD.getDate() + '(' + WD[toD.getDay()] + ') · 기록 ' + s.recCount + '건</div>' +
          '<div class="seg-row two" role="group" aria-label="기간 선택">' +
            '<button type="button" class="seg-btn' + (days === 7 ? ' on' : '') + '" data-action="doc-period" data-days="7">최근 7일</button>' +
            '<button type="button" class="seg-btn' + (days === 30 ? ' on' : '') + '" data-action="doc-period" data-days="30">최근 30일</button>' +
          '</div>' +
        '</section>' +
        '<section class="doc-section"><h4>' + icon('list-checks') + '기간 요약<small>단순 기록 요약</small></h4>' + tileHTML +
          (s.activeDays && s.activeDays < days ? '<p class="doc-note-line">기록이 있는 ' + s.activeDays + '일을 기준으로 계산했어요.</p>' : '') + '</section>' +
        '<section class="doc-section"><h4>' + icon('heart-pulse') + '지난 기간 대비 변화<small>앞선 ' + days + '일과 비교</small></h4>' + deltaHTML + '</section>' +
        '<section class="doc-section"><h4>' + icon('activity') + '최근 측정값</h4>' + docRecentHTML(s) + '</section>' +
        '<section class="doc-section"><h4>' + icon('message-circle') + '의사에게 물어볼 질문</h4>' + docQuestionsHTML(person) + '</section>' +
        '<section class="doc-section"><h4>' + icon('file-text') + '컨디션 · 수면 메모<small>최근 ' + days + '일</small></h4>' + docNotesHTML(s) + '</section>' +
        '<p class="doc-disclaimer">' + icon('info') + '<span>' + esc(DISCLAIMER) + '</span></p>' +
      '</div>' +
      '<div class="doc-bar">' +
        '<button type="button" class="btn btn-forest" data-action="doc-print">' + icon('printer') + ' 인쇄 / PDF</button>' +
        '<button type="button" class="btn btn-outline" data-action="doc-copy">' + icon('copy') + ' 복사</button>' +
        '<button type="button" class="btn btn-outline" data-action="doc-share">' + icon('share') + ' 공유</button>' +
      '</div>' +
    '</div></div>';
  }
  function renderDoc() {
    var person = activePerson();
    var root = $('#docRoot');
    if (!person || !root) return;
    root.innerHTML = docHTML(person, docDays);
    document.body.classList.add('doc-open');
    var page = root.querySelector('.doc-page'); if (page) page.scrollTop = 0;
  }
  function openDocSummary(days) {
    if (!activePerson()) return;
    docDays = days || 7;
    renderDoc();
  }
  function closeDocSummary() {
    var root = $('#docRoot'); if (root) root.innerHTML = '';
    document.body.classList.remove('doc-open');
  }
  function docCopyText(person, days) {
    var s = buildDocSummary(person, days);
    var fromD = new Date(s.from), toD = new Date(s.to - 1);
    var lines = ['[' + person.name + ' 진료실 1장 요약 · 최근 ' + days + '일 (' + (fromD.getMonth() + 1) + '/' + fromD.getDate() + '~' + (toD.getMonth() + 1) + '/' + toD.getDate() + ')]'];
    s.tiles.forEach(function (t) {
      if (t.val === '—') return;
      lines.push('· ' + t.label + ': ' + t.val + (t.unit ? ' ' + t.unit : '') + (t.sub && t.sub !== '기록 없음' ? ' (' + t.sub + ')' : ''));
    });
    lines.push('');
    lines.push('[지난 기간 대비 변화]');
    if (s.deltas.length) s.deltas.forEach(function (dd) { lines.push('· ' + dd.title + ' — ' + dd.sub); });
    else if (!s.hasPrev) lines.push('· 앞선 기간 기록이 없어 비교하지 못했어요.');
    else lines.push('· 지난 기간과 비교해 눈에 띄는 수치 변화가 없어요.');
    var bp = s.curRecs.filter(function (r) { return r.type === 'bp'; }).slice(-5).reverse();
    var sg = s.curRecs.filter(function (r) { return r.type === 'sugar'; }).slice(-5).reverse();
    var wt = s.curRecs.filter(function (r) { return r.type === 'weight'; }).slice(-3).reverse();
    if (bp.length || sg.length || wt.length) {
      lines.push('');
      lines.push('[최근 측정값]');
      bp.forEach(function (r) { var d = new Date(r.ts); lines.push('· ' + (d.getMonth() + 1) + '/' + d.getDate() + ' 혈압 ' + r.sys + '/' + r.dia + ' mmHg' + (r.pulse != null ? ' (맥박 ' + r.pulse + ')' : '')); });
      sg.forEach(function (r) { var d = new Date(r.ts); lines.push('· ' + (d.getMonth() + 1) + '/' + d.getDate() + ' 혈당 ' + trimNum(r.value) + ' mg/dL' + (r.timing ? ' (' + r.timing + ')' : '')); });
      wt.forEach(function (r) { var d = new Date(r.ts); lines.push('· ' + (d.getMonth() + 1) + '/' + d.getDate() + ' 체중 ' + trimNum(r.value) + ' kg'); });
    }
    var qs = state.questions.filter(function (q) { return q.personId === person.id && !q.done; });
    if (qs.length) {
      lines.push('');
      lines.push('[의사에게 물어볼 질문]');
      qs.forEach(function (q, i) { lines.push((i + 1) + '. ' + q.text); });
    }
    var notes = s.curRecs.filter(function (r) { return r.type === 'note' || (r.type === 'sleep' && r.memo); }).slice(-6).reverse();
    if (notes.length) {
      lines.push('');
      lines.push('[컨디션 · 수면 메모]');
      notes.forEach(function (r) {
        var d = new Date(r.ts);
        var tag = r.type === 'note' && r.tags && r.tags.length ? '[' + r.tags.join(', ') + '] ' : '';
        lines.push('· ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + (r.type === 'sleep' ? '[수면] ' : '') + tag + (r.memo || ''));
      });
    }
    lines.push('');
    lines.push(DISCLAIMER);
    return lines.join('\n');
  }
  function docCopyFlow() {
    var person = activePerson(); if (!person) return;
    copyText(docCopyText(person, docDays)).then(function (ok) {
      if (ok) toast('진료실 요약을 복사했어요 · 카카오톡에 붙여넣으세요', { duration: 3000 });
      else toast('복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.');
    });
  }
  function docShareFlow() {
    var person = activePerson(); if (!person) return;
    var text = docCopyText(person, docDays);
    var title = person.name + ' 진료실 1장 요약';
    if (navigator.share) {
      try {
        navigator.share({ title: title, text: text }).then(function () { toast('공유 창을 열었어요'); }, function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(text).then(function (ok) {
            toast(ok ? '공유를 쓸 수 없어 텍스트를 복사했어요' : '공유·복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.', { duration: 3200 });
          });
        });
        return;
      } catch (e) { /* fall through to copy */ }
    }
    copyText(text).then(function (ok) {
      toast(ok ? '공유를 지원하지 않아 텍스트를 복사했어요 · 카카오톡에 붙여넣으세요' : '복사가 되지 않았어요. 잠시 후 다시 눌러 주세요.', { duration: 3200 });
    });
  }

  /* =========================================================
     부모님 수첩 PRO sheet (정직한 요금 안내 — 실제 결제 없음)
     ========================================================= */
  function proRow(label, free, pro) {
    var yes = function (on, gold) { return on ? '<span class="pc-cell pc-yes' + (gold ? ' gold' : '') + '">' + icon('check') + '</span>' : '<span class="pc-cell pc-no">' + icon('x') + '</span>'; };
    return '<div class="pc-row"><span>' + label + '</span>' + yes(free, false) + yes(pro, true) + '</div>';
  }
  function openProModal() {
    var rows = [
      ['혈압·혈당·맥박·체중 기록 · 그래프', true, true],
      ['복약·식사·수면 체크보드 · 현황 공유', true, true],
      ['진료 일정 D-day · 캘린더(.ics) 저장', true, true],
      ['진료실 요약 1장 · 인쇄·공유', true, true],
      ['병원·약국·응급실 찾기 · 단골 전화', true, true],
      ['CSV·JSON 백업 · 데이터 관리', true, true],
      ['가족 여러 명이 실시간으로 함께 체크', false, true],
      ['클라우드 자동 백업 · 기기 이전', false, true],
      ['진료 기록 장기 보관 · 새 기능 우선 공개', false, true]
    ];
    var html = '<div class="pro-sheet">' +
      '<div class="pro-hero"><div class="pro-hero-top"><span class="pro-brand"><span class="pro-crown">' + icon('crown') + '</span>FAMILY NOTEBOOK PRO</span>' +
        '<button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
        '<h2>부모님 수첩 PRO</h2><p>가족이 함께 기록하고, 진료실에서 바로 보여 주세요.</p></div>' +
      '<div class="pro-body">' +
        '<div class="pro-plans">' +
          '<div class="pro-plan"><span class="pp-name">월간</span><b>3,900<em>원/월</em></b><small>부담 없이 시작해요</small></div>' +
          '<div class="pro-plan featured"><span class="pro-tag">추천</span><span class="pp-name">연간</span><b>39,000<em>원/년</em></b><small>월 3,250원 꼴 · 2개월 무료</small></div>' +
        '</div>' +
        '<div class="pro-compare">' +
          '<div class="pc-row head"><span>기능</span><span class="pc-h">무료</span><span class="pc-h gold">PRO</span></div>' +
          rows.map(function (r) { return proRow(r[0], r[1], r[2]); }).join('') +
        '</div>' +
        '<div class="pro-notice">' + icon('lock') + '<div><b>출시 준비 중 · 사전 안내</b><p>지금은 결제가 일어나지 않아요. 출시 전인 지금 웹 버전에서는 모든 기능을 무료로 써 보실 수 있고, 어떤 요금도 청구되지 않아요. 가족 실시간 공유와 클라우드 백업은 출시 후 PRO로 열릴 예정이에요.</p></div></div>' +
        '<button type="button" class="btn btn-forest btn-block pro-cta" data-action="close-modal">확인</button>' +
      '</div></div>';
    openModal(html);
  }

  /* ---------- charts (pure SVG) ---------- */
  function sparkline(vals, color) {
    if (!vals.length) return '';
    var W = 160, H = 40, pad = 5;
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (max - min < 0.001) { max = min + 1; min = min - 1; }
    var n = vals.length;
    function X(i) { return n === 1 ? W / 2 : pad + (W - pad * 2) * i / (n - 1); }
    function Y(v) { return H - pad - (H - pad * 2) * (v - min) / (max - min); }
    var s = '';
    if (n > 1) {
      var pts = vals.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
    }
    s += '<circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(vals[n - 1]).toFixed(1) + '" r="3.4" fill="' + color + '" stroke="#fff" stroke-width="1.8"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 추세 미니 그래프">' + s + '</svg>';
  }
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
      s += '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + gy + '" y2="' + gy + '" stroke="' + (g === 0 ? '#DED6C8' : '#EBE5D9') + '" stroke-width="' + (g === 0 ? 1.5 : 1) + '" stroke-dasharray="' + (g === 0 ? '0' : '3 4') + '"/>';
    }
    counts.forEach(function (c, idx) {
      var cx = left + slot * idx + slot / 2;
      var h = c === 0 ? 0 : Math.max(6, plotH * c / max);
      var y = top + plotH - h;
      var isToday = idx === 6;
      var col = isToday ? '#B89352' : '#B9C9DE';
      if (h > 0) {
        s += '<rect x="' + (cx - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="8" fill="' + col + '"/>';
        if (h > 12) s += '<rect x="' + (cx - bw / 2) + '" y="' + (y + 8) + '" width="' + bw + '" height="' + (h - 8) + '" fill="' + col + '"/>';
      }
      s += '<text x="' + cx + '" y="' + (y - 8) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + (isToday ? '#8A6A34' : '#1E3A5F') + '">' + c + '</text>';
      var dl = isToday ? '오늘' : (days[idx].getMonth() + 1) + '/' + days[idx].getDate();
      s += '<text x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12" font-weight="' + (isToday ? 800 : 600) + '" fill="' + (isToday ? '#1E3A5F' : '#75849A') + '">' + dl + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 7일 기록 횟수 막대그래프">' + s + '</svg>';
  }
  function lineChart(items, opt) {
    if (!items.length) return '';
    var vals = items.map(function (r) { return Number(r.v); });
    var W = 340, H = 200, L = 46, R = 18, T = 24, B = 32;
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var span = max - min;
    var minGap = opt.minGap || Math.max(0.1, Math.abs(max) * 0.02);
    if (span < minGap) { var mid = (max + min) / 2; min = mid - minGap / 2; max = mid + minGap / 2; }
    var padV = (max - min) * 0.22; var lo = min - padV, hi = max + padV;
    var plotW = W - L - R, plotH = H - T - B;
    function X(i) { return items.length === 1 ? L + plotW / 2 : L + plotW * i / (items.length - 1); }
    function Y(v) { return T + plotH * (1 - (v - lo) / (hi - lo)); }
    var baseY = T + plotH;
    var gid = 'pclg-' + (opt.gid || 'a');
    var s = '';
    [0, 0.5, 1].forEach(function (f) {
      var v = hi - (hi - lo) * f; var yy = Y(v);
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#EBE5D9" stroke-width="1" stroke-dasharray="3 4"/>';
      s += '<text x="' + (L - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#75849A">' + (opt.decimals ? v.toFixed(opt.decimals) : Math.round(v)) + '</text>';
    });
    var pts = items.map(function (r, i) { return X(i).toFixed(1) + ',' + Y(Number(r.v)).toFixed(1); });
    if (items.length > 1) {
      s += '<path d="M ' + X(0).toFixed(1) + ',' + baseY + ' L ' + pts.join(' L ') + ' L ' + X(items.length - 1).toFixed(1) + ',' + baseY + ' Z" fill="url(#' + gid + ')" opacity=".45"/>';
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + opt.color + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    var lastI = items.length - 1;
    items.forEach(function (r, i) {
      var last = i === lastI;
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(Number(r.v)).toFixed(1) + '" r="' + (last ? 5.5 : 4) + '" fill="' + (last ? opt.color : '#FFFFFF') + '" stroke="' + (last ? '#FFFFFF' : opt.color) + '" stroke-width="' + (last ? 2.5 : 2.4) + '"/>';
    });
    var lx = X(lastI), ly = Y(vals[lastI]);
    var lv = opt.decimals ? Number(vals[lastI]).toFixed(opt.decimals) : trimNum(vals[lastI]);
    s += '<text x="' + Math.min(lx, W - R).toFixed(1) + '" y="' + Math.max(ly - 10, 14).toFixed(1) + '" text-anchor="' + (lastI === 0 ? 'middle' : 'end') + '" font-size="13.5" font-weight="800" fill="' + opt.color + '">' + lv + (opt.unit ? ' ' + opt.unit : '') + '</text>';
    var d0 = new Date(items[0].ts), d1 = new Date(items[lastI].ts);
    s += '<text x="' + L + '" y="' + (H - 8) + '" font-size="11.5" font-weight="600" fill="#75849A">' + (d0.getMonth() + 1) + '/' + d0.getDate() + '</text>';
    if (lastI > 0) s += '<text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#75849A">' + (d1.getMonth() + 1) + '/' + d1.getDate() + '</text>';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.label || '추세 그래프') + '">' +
      '<defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + opt.color + '" stop-opacity=".5"/><stop offset="1" stop-color="' + opt.color + '" stop-opacity="0"/></linearGradient></defs>' + s + '</svg>';
  }
  function bpChart(items) {
    if (!items.length) return '';
    var W = 340, H = 210, L = 40, R = 16, T = 22, B = 30;
    var all = [];
    items.forEach(function (r) { all.push(Number(r.sys)); all.push(Number(r.dia)); });
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    if (max - min < 10) { var mid = (max + min) / 2; min = mid - 10; max = mid + 10; }
    var padV = (max - min) * 0.16; var lo = min - padV, hi = max + padV;
    var plotW = W - L - R, plotH = H - T - B;
    function X(i) { return items.length === 1 ? L + plotW / 2 : L + plotW * i / (items.length - 1); }
    function Y(v) { return T + plotH * (1 - (v - lo) / (hi - lo)); }
    var s = '';
    [0, 0.5, 1].forEach(function (f) {
      var v = hi - (hi - lo) * f; var yy = Y(v);
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#EBE5D9" stroke-width="1" stroke-dasharray="3 4"/>';
      s += '<text x="' + (L - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#75849A">' + Math.round(v) + '</text>';
    });
    function series(key, color) {
      var pts = items.map(function (r, i) { return X(i).toFixed(1) + ',' + Y(Number(r[key])).toFixed(1); });
      var out = '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
      items.forEach(function (r, i) {
        var last = i === items.length - 1;
        out += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(Number(r[key])).toFixed(1) + '" r="' + (last ? 5 : 3.6) + '" fill="' + (last ? color : '#FFFFFF') + '" stroke="' + (last ? '#FFFFFF' : color) + '" stroke-width="' + (last ? 2.4 : 2.2) + '"/>';
      });
      var li = items.length - 1;
      out += '<text x="' + X(li).toFixed(1) + '" y="' + (Y(Number(items[li][key])) + (key === 'sys' ? -9 : 17)).toFixed(1) + '" text-anchor="end" font-size="12.5" font-weight="800" fill="' + color + '">' + items[li][key] + '</text>';
      return out;
    }
    s += series('dia', '#B89352');
    s += series('sys', '#1E3A5F');
    var d0 = new Date(items[0].ts), d1 = new Date(items[items.length - 1].ts);
    s += '<text x="' + L + '" y="' + (H - 6) + '" font-size="11.5" font-weight="600" fill="#75849A">' + (d0.getMonth() + 1) + '/' + d0.getDate() + '</text>';
    if (items.length > 1) s += '<text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="#75849A">' + (d1.getMonth() + 1) + '/' + d1.getDate() + '</text>';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="혈압 변화 꺾은선그래프">' + s + '</svg>';
  }

  /* ---------- views ---------- */
  function renderProfileBar() {
    var bar = $('#profileBar');
    if (!bar) return;
    if (!state.people.length) { bar.innerHTML = ''; bar.style.display = 'none'; return; }
    bar.style.display = '';
    bar.innerHTML = state.people.map(function (p) {
      var on = p.id === state.activePersonId;
      return '<button type="button" class="profile-chip' + (on ? ' active' : '') + '" data-action="switch-person" data-id="' + esc(p.id) + '" aria-pressed="' + on + '">' +
        '<span class="chip-ph">' + icon('heart') + '</span><span>' + esc(p.name) + '</span></button>';
    }).join('') + '<button type="button" class="profile-chip add" data-action="add-person">' + icon('plus') + '<span>가족 추가</span></button>';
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
    renderProfileBar();
    renderNav();
    var view = $('#view');
    if (ui.tab === 'home') view.innerHTML = viewHome();
    else if (ui.tab === 'records') view.innerHTML = viewRecords();
    else if (ui.tab === 'schedules') view.innerHTML = viewSchedules();
    else view.innerHTML = viewStats();
  }

  function emptyHome() {
    return '<section class="empty-hero">' +
      '<div class="eh-ic">' + icon('heart') + '</div>' +
      '<h2>부모님의 건강 기록을<br>가볍게 시작해 볼까요?</h2>' +
      '<p>이름만 입력하면 바로 시작할 수 있어요. 가입이나 로그인은 필요 없어요.</p>' +
      '<button type="button" class="btn btn-primary" data-action="add-person">' + icon('plus') + ' 가족 추가하기</button>' +
      '<button type="button" class="btn btn-ghost" data-action="reseed">' + icon('sparkles') + ' 샘플 데이터로 둘러보기</button>' +
      '</section>';
  }
  function emptyTab(title, ic) {
    return '<div class="page-head"><div><h2>' + title + '</h2><p>아직 등록한 가족이 없어요</p></div></div>' +
      '<div class="card empty-card">' + icon(ic || 'heart') + '<div>가족을 추가하면 여기에 기록이 쌓여요.</div><button type="button" class="btn btn-primary" data-action="add-person">' + icon('plus') + ' 가족 추가하기</button></div>';
  }
  function metricCardHTML(person, type) {
    var T = TYPES[type];
    var recs = vitalRecs(person.id, type);
    var latest = recs.length ? recs[recs.length - 1] : null;
    var vals = recs.slice(-8).map(function (r) { return type === 'bp' ? Number(r.sys) : Number(r.value); });
    var valHTML = '—', sub = '아직 기록 없음';
    if (latest) {
      if (type === 'bp') valHTML = latest.sys + '/' + latest.dia + '<small>mmHg</small>';
      else if (type === 'sugar') valHTML = trimNum(latest.value) + '<small>mg/dL' + (latest.timing ? ' · ' + esc(latest.timing) : '') + '</small>';
      else if (type === 'pulse') valHTML = trimNum(latest.value) + '<small>bpm</small>';
      else { valHTML = trimNum(latest.value) + '<small>kg</small>'; }
      var d = new Date(latest.ts);
      sub = fmtDateMD(d) + ' ' + fmtTime(latest.ts);
      if (type === 'weight' && recs.length > 1) {
        var diff = latest.value - recs[recs.length - 2].value;
        sub += ' · 전보다 ' + (diff > 0 ? '+' : '') + trimNum(diff) + 'kg';
      }
    }
    var sparkHTML = vals.length ? '<div class="metric-spark">' + sparkline(vals, T.color) + '</div>' : '<div class="spark-empty">아직 기록 없음</div>';
    return '<button type="button" class="metric-card" data-action="open-vital" data-type="' + type + '" aria-label="' + T.label + ' 기록하기">' +
      '<span class="metric-top" style="--c:' + T.color + '">' + icon(T.icon) + T.label + '<span class="metric-add" style="margin-left:auto">' + icon('plus') + '기록</span></span>' +
      '<span class="metric-val">' + valHTML + '</span>' +
      '<span class="metric-sub">' + esc(sub) + '</span>' + sparkHTML + '</button>';
  }

  function viewHome() {
    var person = activePerson();
    if (!person) return emptyHome();
    var now = new Date();
    var todayKey = dateKey(now);
    var recs = recsOf(person.id);
    var todayCount = recs.filter(function (r) { return dateKey(new Date(r.ts)) === todayKey; }).length;
    var daySet = {};
    recs.forEach(function (r) { daySet[dateKey(new Date(r.ts))] = true; });
    var streakN = calcStreak(function (k) { return !!daySet[k]; });
    var openS = sortSchedulesOpen(state.schedules.filter(function (s) { return s.personId === person.id && !s.done; })).slice(0, 3);

    var careMap = todayCareMap(person.id);
    var careHTML = '<div class="card care-card"><div class="care-grid">' + CARE_ITEMS.map(function (c) {
      var r = careMap[c.key];
      var done = !!r;
      var T = TYPES[c.type];
      var status;
      if (done) {
        if (c.memo) status = (r.memo ? esc(r.memo) + ' · ' : '') + fmtClock(r.ts) + ' 완료';
        else status = fmtClock(r.ts) + ' 완료' + (r.by ? ' · ' + esc(r.by) : '');
      } else {
        status = c.memo ? '눌러서 메모 남기기' : '아직이에요';
      }
      return '<button type="button" class="care-item' + (done ? ' done' : '') + (c.wide ? ' wide' : '') + '" data-action="toggle-care" data-key="' + c.key + '" aria-pressed="' + done + '">' +
        '<span class="care-ic" style="--c:' + T.color + ';--bg:' + T.bg + '">' + icon(c.memo && done ? 'bed' : c.icon) + '</span>' +
        '<span class="care-txt"><b>' + c.label + '</b><small>' + status + '</small></span>' +
        '<span class="care-check">' + (done ? icon('check') : '') + '</span>' +
      '</button>';
    }).join('') + '</div>' +
      '<div class="care-foot">' +
        '<button type="button" class="care-undo" data-action="undo-check"' + (state.lastCheck ? '' : ' disabled') + ' aria-label="마지막 체크 되돌리기">' + icon('rotate-ccw') + ' 되돌리기</button>' +
        '<button type="button" class="btn btn-forest care-share" data-action="copy-care">' + icon('message-circle') + ' 가족에게 오늘 현황 복사</button>' +
      '</div></div>';

    var toolsHTML = '<div class="tool-grid">' +
      '<button type="button" class="tool-card tool-feature" data-action="open-doc-summary">' +
        '<span class="tool-badge">' + icon('sparkles') + ' 의사 선생님께 보여주세요</span>' +
        '<span class="tool-feature-row"><span class="tool-ic">' + icon('clipboard-list') + '</span><span><b>진료실 요약 1장</b><small>혈압·혈당·체중·복약·질문을 한 장으로 정리해 인쇄·공유</small></span></span>' +
        '<span class="tool-go">요약 만들기 ' + icon('arrow-right') + '</span>' +
      '</button>' +
      '<button type="button" class="tool-card" data-action="open-note"><span class="tool-ic">' + icon('file-text') + '</span><b>컨디션 메모</b><small>오늘 눈에 띈 점을 짧게 남겨요</small></button>' +
      '<button type="button" class="tool-card" data-action="open-question"><span class="tool-ic">' + icon('message-circle') + '</span><b>질문 메모</b><small>의사에게 물어볼 것을 적어 둬요</small></button>' +
      '<button type="button" class="tool-card tool-hosp" data-action="open-hosp"><span class="tool-ic">' + icon('hospital') + '</span><span class="tool-hosp-main"><b>가까운 병원·약국 찾기</b><small>내과·의원·약국·응급실 · 단골 전화</small></span><span class="tool-go-sm">' + icon('chevron-right') + '</span></button>' +
    '</div>';

    var quickHTML = VITAL_TYPES.map(function (t) {
      var T = TYPES[t];
      return '<button type="button" class="quick-btn" data-action="open-vital" data-type="' + t + '">' +
        '<span class="q-ic" style="--c:' + T.color + ';--bg:' + T.bg + '">' + icon(T.icon) + '</span>' +
        '<span>' + T.label + '</span></button>';
    }).join('');

    var metricsHTML = '<div class="metric-grid">' + VITAL_TYPES.map(function (t) { return metricCardHTML(person, t); }).join('') + '</div>';

    var qs = state.questions.filter(function (q) { return q.personId === person.id; });
    var qOpen = qs.filter(function (q) { return !q.done; });
    var qDone = qs.filter(function (q) { return q.done; });
    var qShow = qOpen.concat(qDone).slice(0, 4);
    var qHTML = qShow.length ? '<div class="card list-card"><div class="q-list">' + qShow.map(function (q) {
      return '<div class="q-item">' +
        '<button type="button" class="q-check' + (q.done ? ' on' : '') + '" data-action="toggle-question" data-id="' + esc(q.id) + '" aria-label="물어본 질문 표시" aria-pressed="' + q.done + '">' + (q.done ? icon('check') : '') + '</button>' +
        '<button type="button" class="q-text' + (q.done ? ' done' : '') + '" data-action="edit-question" data-id="' + esc(q.id) + '">' + esc(q.text) + (q.done ? '<small>물어봄</small>' : '') + '</button>' +
        '<button type="button" class="mini-icon danger" data-action="delete-question" data-id="' + esc(q.id) + '" aria-label="질문 삭제">' + icon('trash-2') + '</button>' +
      '</div>';
    }).join('') + '</div>' + (qs.length > qShow.length ? '<div class="q-empty" style="padding:8px 12px 2px">질문이 ' + (qs.length - qShow.length) + '개 더 있어요 · 진료실 요약에서 모두 볼 수 있어요</div>' : '') + '</div>'
      : '<div class="card empty-mini">' + icon('message-circle') + '<div>아직 적어 둔 질문이 없어요.</div><button type="button" class="btn btn-ghost btn-sm" data-action="open-question">' + icon('plus') + ' 질문 추가</button></div>';

    var schedHTML = openS.length ? '<div class="card list-card">' + openS.map(function (s) {
      var c = SCHED_CATS[s.cat] || SCHED_CATS.other;
      return '<button type="button" class="row-item row-btn" data-action="edit-sched" data-id="' + esc(s.id) + '">' +
        '<span class="row-ic" style="--c:' + c.color + ';--bg:' + c.bg + '">' + icon(c.icon) + '</span>' +
        '<span class="row-main"><span class="row-title">' + esc(s.title) + '</span><span class="row-sub">' + c.label + ' · ' + fmtSchedDate(s.date) + '</span></span>' +
        ddayBadge(s.date, s.done) + '</button>';
    }).join('') + '</div>'
      : '<div class="card empty-mini">' + icon('calendar-days') + '<div>예정된 진료·검사 일정이 없어요.</div><button type="button" class="btn btn-ghost btn-sm" data-action="add-sched">' + icon('plus') + ' 일정 추가</button></div>';

    return '' +
      '<section class="card hero">' +
        '<div class="hero-strip">' +
          '<span class="hero-eyebrow">FAMILY HEALTH RECORD</span>' +
          '<button type="button" class="pro-pill" data-action="open-pro" aria-label="부모님 수첩 PRO 살펴보기">' + icon('crown') + 'PRO</button>' +
        '</div>' +
        '<div class="hero-body">' +
          '<div class="hero-top">' +
            '<div class="hero-photo">' + icon('heart') + '</div>' +
            '<div class="hero-info">' +
              '<div class="hero-name-row"><h1 class="hero-name">' + esc(person.name) + '</h1>' +
                '<button type="button" class="icon-btn" data-action="edit-person" aria-label="프로필 수정">' + icon('pencil') + '</button></div>' +
              '<div class="badges">' + personBadges(person) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="stats-strip">' +
            '<div><div class="strip-num">' + recs.length + '<small>회</small></div><div class="strip-label">누적 기록</div></div>' +
            '<div><div class="strip-num">' + streakN + '<small>일</small></div><div class="strip-label">연속 기록</div></div>' +
            '<div><div class="strip-num">' + todayCount + '<small>회</small></div><div class="strip-label">오늘 기록</div></div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="section-head"><div><h3 class="section-title">오늘 아침 약 드셨나요?</h3><div class="section-sub">체크하면 기록에도 자동 저장돼요</div></div>' +
        '<button type="button" class="link-btn" data-action="edit-caregiver" aria-label="기록자 이름 바꾸기">' + icon('pencil') + '기록자 · ' + esc(caregiverName()) + '</button></div>' +
      careHTML +

      '<div class="section-head"><div><h3 class="section-title">진료 준비 도구</h3><div class="section-sub">진료실과 응급 상황에 바로 쓰는 도구</div></div></div>' +
      toolsHTML +

      '<div class="section-head"><div><h3 class="section-title">건강 수치 기록</h3><div class="section-sub">큰 버튼을 누르면 바로 입력할 수 있어요</div></div></div>' +
      '<div class="quick-grid four">' + quickHTML + '</div>' +

      '<div class="section-head" style="margin-top:18px"><div><h3 class="section-title">최근 건강 수치</h3><div class="section-sub">눌러서 새 기록을 남기거나 최근 값을 확인해요</div></div></div>' +
      metricsHTML +
      '<p class="vital-note" style="margin-top:9px">' + icon('info') + '<span>단순 기록 도구 · 판정은 담당 의료진 확인</span></p>' +

      '<div class="section-head"><div><h3 class="section-title">의사에게 물어볼 것</h3><div class="section-sub">진료실 요약에 그대로 정리돼요</div></div>' +
        '<button type="button" class="link-btn" data-action="open-question">' + icon('plus') + '질문 추가</button></div>' +
      qHTML +

      '<div class="section-head"><div><h3 class="section-title">다가오는 진료·검사 일정</h3><div class="section-sub">놓치지 않게 D-day로 알려드려요</div></div>' +
        '<button type="button" class="link-btn" data-action="tab" data-tab="schedules">전체 보기' + icon('chevron-right') + '</button></div>' +
      schedHTML +

      '<div class="app-disclaim">' + icon('info') + '<span>' + esc(DISCLAIMER) + '</span></div>' +
      '<div class="app-foot"><a href="privacy.html">개인정보 처리방침</a><span>·</span><span>부모님 수첩 v' + APP_VERSION + '</span><span>·</span><span>이 기기에만 저장</span></div>';
  }

  function recItem(r) {
    var T = TYPES[r.type];
    var title = recTitle(r);
    var detail = recDetail(r);
    var memoBits = [];
    if (r.tags && r.tags.length) memoBits.push(r.tags.map(function (t) { return '<span class="cat-tag">' + esc(t) + '</span>'; }).join(''));
    if (r.type === 'note' && r.memo) memoBits.push(esc(r.memo));
    if (r.memo && r.type !== 'note' && r.type !== 'sleep') memoBits.push(esc(r.memo));
    return '<div class="tl-item">' +
      '<div class="tl-ic" style="--c:' + T.color + ';--bg:' + T.bg + '">' + icon(T.icon) + '</div>' +
      '<div class="tl-body">' +
        '<div class="tl-title" style="--c:' + T.color + '"><b>' + esc(title) + '</b>' + (detail ? ' · ' + esc(detail) : '') + '</div>' +
        (memoBits.length ? '<div class="tl-memo">' + memoBits.join(' ') + '</div>' : '') +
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
    var person = activePerson();
    if (!person) return emptyTab('기록', 'notebook-pen');
    var all = recsOf(person.id);
    var filter = ui.filter || 'all';
    var recs = all.filter(function (r) { return filter === 'all' ? true : r.type === filter; });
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
      body = '<div class="card empty-card">' + icon('notebook-pen') + '<div>' + (filter === 'all' ? '아직 기록이 없어요. 홈에서 큰 버튼으로 남겨 보세요.' : '이 항목의 기록이 아직 없어요.') + '</div><button type="button" class="btn btn-primary btn-sm" data-action="tab" data-tab="home">홈에서 기록하기</button></div>';
    } else {
      body = groups.map(function (g) {
        var d = parseDateKey(g.key);
        var tag = relDayTag(g.key);
        return '<div class="tl-date">' + fmtDateShort(d) + (tag ? '<small>' + tag + '</small>' : '') + '</div>' +
          '<div class="tl-card">' + g.items.map(recItem).join('') + '</div>';
      }).join('');
    }

    return '<div class="page-head"><div><h2>기록</h2><p>' + esc(person.name) + ' · ' + (filter === 'all' ? '전체 ' + all.length + '개' : recs.length + '개') + '</p></div>' +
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
    var person = activePerson();
    if (!person) return emptyTab('일정', 'calendar-days');
    var all = state.schedules.filter(function (s) { return s.personId === person.id; });
    var open = sortSchedulesOpen(all.filter(function (s) { return !s.done; }));
    var done = all.filter(function (s) { return s.done; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var savedPlaces = placeList().length;
    var hospQuick = '<button type="button" class="hosp-quick" data-action="open-hosp">' +
      '<span class="hq-ic">' + icon('hospital') + '</span>' +
      '<span class="hq-main"><b>단골·가까운 병원 · 약국</b><small>' + (savedPlaces ? '단골 ' + savedPlaces + '곳 저장됨 · 가까운 병원·약국·응급실 찾기' : '내과·의원·약국·응급실 찾기 · 단골 전화 저장') + '</small></span>' +
      '<span class="hq-go">' + icon('chevron-right') + '</span></button>';
    return '<div class="page-head"><div><h2>일정</h2><p>' + esc(person.name) + ' · 예정 ' + open.length + '개 · 완료 ' + done.length + '개</p></div>' +
      '<button type="button" class="btn btn-forest btn-sm" data-action="add-sched">' + icon('plus') + ' 일정 추가</button></div>' +
      hospQuick +
      (open.length ? '<button type="button" class="btn btn-ghost btn-sm ics-all" data-action="ics-all">' + icon('calendar-plus') + ' 예정된 일정 모두 캘린더에 저장 (.ics)</button>' : '') +
      '<div class="sched-list">' +
      (open.length ? open.map(schedCard).join('') : '<div class="card empty-card">' + icon('calendar-days') + '<div>예정된 일정이 없어요.<br>병원 진료·검사·약 수령 일정을 추가해 보세요.</div></div>') +
      '</div>' +
      (done.length ? '<div class="section-head"><div><h3 class="section-title">완료한 일정</h3></div></div><div class="sched-list">' + done.map(schedCard).join('') + '</div>' : '');
  }

  function statCardForVital(person, type, gid) {
    var T = TYPES[type];
    var recs = vitalRecs(person.id, type);
    var figure = '—', chart = '', note = '';
    if (type === 'bp') {
      var items = recs.slice(-12).map(function (r) { return { ts: r.ts, sys: r.sys, dia: r.dia }; });
      if (items.length) { figure = items[items.length - 1].sys + '/' + items[items.length - 1].dia + ' mmHg'; chart = bpChart(items); }
      note = items.length ? '최근 혈압 기록 ' + items.length + '개 · 위(수축기) / 아래(이완기) · 단순 기록, 판정은 담당 의료진 확인' : '혈압을 기록하면 변화 그래프가 그려져요.';
    } else {
      var items2 = recs.slice(-12).map(function (r) { return { ts: r.ts, v: Number(r.value) }; });
      if (items2.length) { figure = trimNum(items2[items2.length - 1].v) + ' ' + T.unit; chart = lineChart(items2, { color: T.color, unit: T.unit, label: T.label + ' 변화 꺾은선그래프', gid: gid, decimals: type === 'weight' ? 1 : 0, minGap: type === 'weight' ? 0.5 : (type === 'sugar' ? 10 : 5) }); }
      note = items2.length ? '최근 ' + T.label + ' 기록 ' + items2.length + '개 · 단순 기록, 판정은 담당 의료진 확인' : T.label + '을 기록하면 변화 그래프가 그려져요.';
    }
    return '<div class="stat-card">' +
      '<div class="stat-head"><h3>' + T.label + ' 변화</h3><span class="stat-figure">' + figure + '</span></div>' +
      (chart || '<div class="empty-mini">' + icon(T.icon) + '<div>' + note + '</div></div>') +
      (chart ? '<p class="stat-note">' + note + '</p>' : '') +
      '</div>';
  }

  function viewStats() {
    var person = activePerson();
    if (!person) return emptyTab('통계', 'chart-column');
    var recs = recsOf(person.id);
    var now = new Date();
    var today = startOfDay(now);
    var total7 = 0;
    for (var i = 6; i >= 0; i--) {
      var k = dateKey(addDays(today, -i));
      total7 += recs.filter(function (r) { return dateKey(new Date(r.ts)) === k; }).length;
    }
    var hasSample = state.people.some(function (p) { return p.sample; });

    return '<div class="page-head"><div><h2>통계</h2><p>' + esc(person.name) + '의 기록을 한눈에</p></div></div>' +

      '<div class="card doc-cta">' +
        '<span class="doc-cta-ic">' + icon('clipboard-list') + '</span>' +
        '<span class="doc-cta-main"><b>진료실 요약 1장</b><small>혈압·혈당·체중·복약·질문을 한 장으로 · 인쇄·공유</small></span>' +
        '<button type="button" class="btn" data-action="open-doc-summary">' + icon('printer') + '만들기</button>' +
      '</div>' +

      '<div class="stat-card" style="margin-top:14px">' +
        '<div class="stat-head"><h3>최근 7일 기록</h3><span class="stat-figure">총 ' + total7 + '회</span></div>' +
        chart7(recs) +
        '<p class="stat-note">체크보드와 건강 수치 기록을 모두 포함했어요.</p>' +
      '</div>' +

      statCardForVital(person, 'bp', 'bp') +
      statCardForVital(person, 'sugar', 'sg') +
      statCardForVital(person, 'pulse', 'pl') +
      statCardForVital(person, 'weight', 'wt') +

      '<div class="stat-card">' +
        '<div class="stat-head"><h3>데이터 관리</h3></div>' +
        '<p class="stat-note" style="margin-top:0">모든 기록은 이 기기에만 저장돼요. 기기를 바꾸기 전에는 백업 파일을 만들어 두세요.</p>' +
        '<div class="manage-grid">' +
          '<button type="button" class="btn btn-outline" data-action="export-json">' + icon('download') + ' 백업 내보내기</button>' +
          '<button type="button" class="btn btn-outline" data-action="export-csv">' + icon('download') + ' CSV 내보내기</button>' +
          '<button type="button" class="btn btn-outline span2" data-action="import-json">' + icon('upload') + ' 백업 불러오기</button>' +
          (hasSample ? '<button type="button" class="btn btn-ghost span2" data-action="clear-sample">' + icon('sparkles') + ' 샘플 데이터 지우기</button>' : '') +
          '<button type="button" class="btn btn-danger span2" data-action="reset-all">' + icon('rotate-ccw') + ' 전체 데이터 초기화</button>' +
        '</div>' +
      '</div>' +

      '<button type="button" class="pro-banner" data-action="open-pro">' +
        '<span class="pb-ic">' + icon('crown') + '</span>' +
        '<span class="pb-main"><b>부모님 수첩 PRO</b><small>가족 실시간 공유 · 클라우드 백업 · 진료 기록 장기 보관 (출시 준비 중)</small></span>' +
        '<span class="pb-go">살펴보기' + icon('chevron-right') + '</span>' +
      '</button>' +

      '<div class="app-disclaim">' + icon('info') + '<span>' + esc(DISCLAIMER) + '</span></div>' +
      '<div class="app-foot"><a href="privacy.html">개인정보 처리방침</a><span>·</span><span>부모님 수첩 v' + APP_VERSION + '</span><span>·</span><span>이 기기에만 저장</span></div>';
  }

  /* =========================================================
     가족 프로필 (어머니 · 아버지 등) 관리
     ========================================================= */
  function openPersonModal(personId) {
    var editing = personId ? state.people.find(function (p) { return p.id === personId; }) : null;
    var draft = editing
      ? { name: editing.name, relation: editing.relation || '어머니', birthDate: editing.birthDate || '', ageNote: editing.ageNote || '', memo: editing.memo || '' }
      : { name: '', relation: '어머니', birthDate: '', ageNote: '', memo: '' };
    modalCtx = { kind: 'person', draft: draft, editingId: editing ? editing.id : null };
    renderPersonForm();
  }
  function readPersonForm() {
    if (!modalCtx || modalCtx.kind !== 'person') return;
    var d = modalCtx.draft;
    var g = function (id) { var el = document.getElementById(id); return el ? el.value : undefined; };
    var v;
    if ((v = g('p_name')) !== undefined) d.name = v;
    if ((v = g('p_relation')) !== undefined) d.relation = v;
    if ((v = g('p_birth')) !== undefined) d.birthDate = v;
    if ((v = g('p_age')) !== undefined) d.ageNote = v;
    if ((v = g('p_memo')) !== undefined) d.memo = v;
  }
  function renderPersonForm() {
    var d = modalCtx.draft; var editing = !!modalCtx.editingId;
    openModal(
      '<div class="sheet-head"><h3>' + (editing ? '가족 정보 수정' : '가족 추가') + '</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<form id="personForm" novalidate>' +
        '<label class="field"><span>이름 (호칭)</span><input type="text" id="p_name" maxlength="20" placeholder="예: 어머니, 아버지" value="' + esc(d.name) + '" autocomplete="off"></label>' +
        '<div class="field"><span class="field-label">관계</span><div class="tag-chips" role="group" aria-label="관계">' +
          RELATIONS.map(function (r) { return '<button type="button" class="tag-chip' + (d.relation === r ? ' on' : '') + '" data-action="person-relation" data-v="' + esc(r) + '">' + esc(r) + '</button>'; }).join('') +
        '</div></div>' +
        '<div class="seg-row two" style="margin-bottom:6px">' +
          '<label class="field" style="margin-bottom:8px"><span>생년월일 (선택)</span><input type="date" id="p_birth" value="' + esc(d.birthDate) + '"></label>' +
          '<label class="field" style="margin-bottom:8px"><span>나이 메모 (선택)</span><input type="text" id="p_age" maxlength="16" placeholder="예: 70대" value="' + esc(d.ageNote) + '"></label>' +
        '</div>' +
        '<p class="field-hint" style="margin:0 0 14px 2px">생년월일을 알면 나이가 자동 계산돼요. 모르면 나이 메모에 적어 주세요.</p>' +
        '<label class="field"><span>진료 참고 메모 (선택)</span><textarea id="p_memo" maxlength="160" placeholder="예: 복용 중인 약, 자주 가는 병원">' + esc(d.memo) + '</textarea></label>' +
        '<div class="form-error" id="p_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '추가하기') + '</button></div>' +
        (editing ? '<button type="button" class="btn btn-danger btn-block" style="margin-top:10px" data-action="delete-person">' + icon('trash-2') + ' 이 가족 삭제하기</button>' : '') +
      '</form>'
    );
  }
  function savePersonForm() {
    readPersonForm();
    if (!modalCtx || modalCtx.kind !== 'person') return;
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var name = String(d.name || '').trim().slice(0, 20);
    if (!name) { showFormError('p_error', '이름을 입력해 주세요.'); var n = $('#p_name'); if (n) n.focus(); return; }
    var data = { name: name, relation: String(d.relation || '').trim() || '가족', birthDate: d.birthDate || '', ageNote: String(d.ageNote || '').trim().slice(0, 16), memo: String(d.memo || '').trim().slice(0, 160) };
    if (editingId) {
      var p = state.people.find(function (x) { return x.id === editingId; });
      if (p) Object.assign(p, data);
    } else {
      var np = Object.assign({ id: uid('person'), sample: false, createdAt: Date.now() }, data);
      state.people.push(np); state.activePersonId = np.id;
    }
    closeModal();
    save(); render();
    toast(editingId ? '정보를 저장했어요' : name + '를 가족으로 등록했어요');
  }
  async function deletePersonFlow() {
    readPersonForm();
    if (!modalCtx || modalCtx.kind !== 'person') return;
    var d = modalCtx.draft; var id = modalCtx.editingId;
    if (!id) return;
    var nm = String(d.name || '이 가족').trim() || '이 가족';
    var ctx = { kind: 'person', draft: d, editingId: id };
    var ok = await confirmDialog({ title: esc(nm) + '를 삭제할까요?', message: '이 분의 기록·일정·질문도 함께 지워지고, 되돌릴 수 없어요.', confirmText: '삭제', danger: true });
    if (!ok) { modalCtx = ctx; renderPersonForm(); return; }
    state.people = state.people.filter(function (p) { return p.id !== id; });
    state.records = state.records.filter(function (r) { return r.personId !== id; });
    state.schedules = state.schedules.filter(function (s) { return s.personId !== id; });
    state.questions = state.questions.filter(function (q) { return q.personId !== id; });
    if (state.activePersonId === id) state.activePersonId = state.people[0] ? state.people[0].id : null;
    save(); render(); toast('삭제했어요');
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
      draft = { cat: 'hospital', title: '', date: dateKey(addDays(new Date(), 7)), memo: '' };
      if (presetKey) applyPreset(draft, SCHED_PRESETS.filter(function (p) { return p.key === presetKey; })[0]);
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
        return '<button type="button" class="chip' + (d.title === p.title ? ' on' : '') + '" data-action="sched-preset" data-key="' + esc(p.key) + '">' + icon(SCHED_CATS[p.cat].icon) + p.key + '</button>';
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
        '<label class="field"><span>일정 이름</span><input type="text" id="s_title" maxlength="40" placeholder="예: 동네 내과 정기 진료" value="' + esc(d.title || '') + '" autocomplete="off"></label>' +
        '<label class="field"><span>날짜</span><input type="date" id="s_date" value="' + esc(d.date || '') + '"></label>' +
        '<label class="field"><span>메모 (선택)</span><textarea id="s_memo" maxlength="200" placeholder="예: 혈압 기록 챙겨 가기">' + esc(d.memo || '') + '</textarea></label>' +
        '<div class="form-error" id="s_error" hidden></div>' +
        '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="close-modal">취소</button><button type="submit" class="btn btn-primary">' + (editing ? '수정 저장' : '일정 추가') + '</button></div>' +
      '</form>'
    );
  }
  function saveScheduleForm() {
    readScheduleForm();
    if (!modalCtx || modalCtx.kind !== 'schedule') return;
    var d = modalCtx.draft; var editingId = modalCtx.editingId;
    var title = String(d.title || '').trim();
    if (!title) { showFormError('s_error', '일정 이름을 입력해 주세요.'); var t = $('#s_title'); if (t) t.focus(); return; }
    if (!d.date) { showFormError('s_error', '날짜를 선택해 주세요.'); return; }
    if (editingId) {
      var s = state.schedules.find(function (x) { return x.id === editingId; });
      if (s) { s.cat = d.cat; s.title = title; s.date = d.date; s.memo = String(d.memo || '').trim(); }
    } else {
      var person = activePerson();
      state.schedules.push({ id: uid('s'), personId: person ? person.id : null, cat: d.cat, title: title, date: d.date, memo: String(d.memo || '').trim(), done: false, doneDate: null });
    }
    closeModal();
    if (save()) { render(); toast(editingId ? '일정을 수정했어요' : '일정을 추가했어요'); }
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
    closeModal();
    var ok = await confirmDialog({ title: '일정을 삭제할까요?', message: '‘' + esc(s.title) + '’ 일정을 지우면 되돌릴 수 없어요.', confirmText: '삭제', danger: true });
    if (!ok) return;
    state.schedules = state.schedules.filter(function (x) { return x.id !== id; });
    save(); render(); toast('일정을 삭제했어요');
  }

  /* ---------- record flows ---------- */
  async function deleteRecordFlow(id) {
    var r = state.records.find(function (x) { return x.id === id; });
    if (!r) return;
    var ok = await confirmDialog({
      title: '기록을 삭제할까요?',
      message: '이 ' + recTitle(r) + ' 기록을 지우면 되돌릴 수 없어요.',
      confirmText: '삭제', danger: true
    });
    if (!ok) return;
    state.records = state.records.filter(function (x) { return x.id !== id; });
    if (state.lastCheck && (state.lastCheck.id === id || (state.lastCheck.rec && state.lastCheck.rec.id === id))) state.lastCheck = null;
    save(); render(); toast('삭제했어요');
  }
  async function clearSampleFlow() {
    var ok = await confirmDialog({ title: '샘플 데이터를 지울까요?', message: '샘플로 들어 있던 어머니와 샘플 기록·일정·질문을 지워요. 내가 추가한 가족과 기록은 그대로 남아요.', confirmText: '샘플 지우기', danger: true });
    if (!ok) return;
    var sampleIds = state.people.filter(function (p) { return p.sample; }).map(function (p) { return p.id; });
    state.people = state.people.filter(function (p) { return !p.sample; });
    state.records = state.records.filter(function (r) { return sampleIds.indexOf(r.personId) < 0; });
    state.schedules = state.schedules.filter(function (s) { return sampleIds.indexOf(s.personId) < 0; });
    state.questions = state.questions.filter(function (q) { return sampleIds.indexOf(q.personId) < 0; });
    if (state.activePersonId && sampleIds.indexOf(state.activePersonId) >= 0) state.activePersonId = state.people[0] ? state.people[0].id : null;
    state.lastCheck = null;
    save(); render(); toast('샘플 데이터를 정리했어요');
  }
  async function resetAllFlow() {
    var ok = await confirmDialog({ title: '모든 데이터를 초기화할까요?', message: '가족 정보, 기록, 일정, 질문이 이 기기에서 모두 지워지고 처음 상태로 돌아가요. 이 작업은 되돌릴 수 없어요.', confirmText: '전체 초기화', danger: true });
    if (!ok) return;
    state = defaultState();
    placeStore([]);
    save();
    ui.tab = 'home'; ui.filter = 'all';
    render(); toast('모든 데이터를 지웠어요');
  }
  function reseedFlow() {
    state = seed();
    state.settings.bigFont = document.documentElement.classList.contains('big');
    save(); render(); toast('샘플 데이터로 채워 두었어요');
  }

  /* =========================================================
     가까운 병원 · 약국 · 응급실 찾기 + 단골 병원·약국 저장
     서버비 0 · API 키 0 · 가짜 병원 정보 0 (지도 앱 실시간 검색으로 연결)
     ========================================================= */
  function placeList() {
    try {
      var raw = localStorage.getItem(PLACE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (h) { return h && h.id && h.name; }).map(function (h) {
        return { id: String(h.id), kind: h.kind === 'pharmacy' ? 'pharmacy' : 'hospital', name: String(h.name || ''), phone: String(h.phone || ''), address: String(h.address || ''), memo: String(h.memo || ''), createdAt: Number(h.createdAt) || Date.now() };
      });
    } catch (e) { return []; }
  }
  function placeStore(list) {
    try { localStorage.setItem(PLACE_KEY, JSON.stringify(list)); return true; }
    catch (e) { toast('저장 공간이 부족해 단골 병원·약국을 저장하지 못했어요.'); return false; }
  }
  function placeFind(id) { return placeList().filter(function (h) { return h.id === id; })[0] || null; }
  function telHref(phone) {
    var d = String(phone || '').replace(/[^0-9+]/g, '');
    return d ? 'tel:' + d : '';
  }
  function hospModeDef(mode) { return HOSP_MODES[mode] || HOSP_MODES.internal; }
  function hospLinks(m) {
    var q = hospModeDef(m.mode).q;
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
  function hospDirLinks(p) {
    var q = (p.name + (p.address ? ' ' + p.address : '')).trim();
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
    var q = hospModeDef(mode).q;
    if (links.kind === 'none') return '<b>어디서 찾을까요?</b> 내 위치를 찾거나 동·역 이름을 입력해 주세요.';
    if (links.kind === 'coords') return '<b>내 주변 · ' + esc(q) + '</b> 결과를 지도 앱에서 열어요';
    return '<b>' + esc(links.label) + '</b> 결과를 지도 앱에서 열어요';
  }
  function hospResHint(links) {
    if (links.kind === 'coords') return '내 위치 기준으로 지도를 열어요. 지도 앱에서 ‘주변’ 결과가 안 보이면 동·역 이름을 입력해 보세요.';
    if (links.kind === 'region') return '지도 앱이 새 창에서 열리고 ‘' + links.label + '’ 검색 결과를 보여줘요.';
    return '내 위치를 찾거나 지역명을 입력하면 지도 앱이 새 창에서 열려요.';
  }
  function hospMapBtn(key, name, links, mode) {
    var badge = key === 'naver' ? 'N' : (key === 'kakao' ? 'K' : 'G');
    var on = !!links[key];
    return '<a class="hosp-map" id="hospMap-' + key + '" data-map="' + key + '" href="' + (on ? esc(links[key]) : '#') + '" target="_blank" rel="noopener noreferrer"' + (on ? '' : ' aria-disabled="true"') + '>' +
      '<span class="hm-badge hm-' + key + '" aria-hidden="true">' + badge + '</span>' +
      '<span class="hm-main"><b>' + name + '</b><small>지도에서 ‘' + esc(hospModeDef(mode).q) + '’ 찾기</small></span>' +
      '<span class="hm-go">' + icon('chevron-right') + '</span></a>';
  }
  function placeCardHTML(p) {
    var dir = hospDirLinks(p);
    var tel = telHref(p.phone);
    var kd = PLACE_KINDS[p.kind] || PLACE_KINDS.hospital;
    return '<div class="hosp-card" data-place-id="' + esc(p.id) + '">' +
      '<div class="hc-top"><div class="hc-name">' + icon(kd.icon) + '<span class="hc-kind' + (p.kind === 'pharmacy' ? ' pharm' : '') + '">' + kd.label + '</span><b>' + esc(p.name) + '</b></div>' +
        '<div class="hc-tools"><button type="button" class="mini-icon" data-action="place-edit" data-id="' + esc(p.id) + '" aria-label="단골 병원·약국 수정">' + icon('pencil') + '</button>' +
        '<button type="button" class="mini-icon danger" data-action="place-del" data-id="' + esc(p.id) + '" aria-label="단골 병원·약국 삭제">' + icon('trash-2') + '</button></div></div>' +
      (p.phone ? '<a class="hc-phone" href="' + esc(tel) + '">' + icon('phone') + '<span>' + esc(p.phone) + '</span></a>' : '') +
      (p.address ? '<div class="hc-line">' + icon('map-pin') + '<span>' + esc(p.address) + '</span></div>' : '') +
      (p.memo ? '<div class="hc-line">' + icon('file-text') + '<span>' + esc(p.memo) + '</span></div>' : '') +
      '<div class="hc-actions">' +
        (tel ? '<a class="btn btn-primary hc-call" href="' + esc(tel) + '" data-tel="' + esc(tel) + '">' + icon('phone') + ' 바로 전화 걸기</a>' : '') +
        '<div class="hc-dir-row">' +
          '<a class="btn btn-outline hc-dir" data-dir="naver" href="' + esc(dir.naver) + '" target="_blank" rel="noopener noreferrer">' + icon('navigation') + ' 네이버 길찾기</a>' +
          '<a class="btn btn-outline hc-dir" data-dir="kakao" href="' + esc(dir.kakao) + '" target="_blank" rel="noopener noreferrer">' + icon('navigation') + ' 카카오 길찾기</a>' +
        '</div>' +
        '<button type="button" class="btn btn-ghost hc-doc" data-action="hosp-doc">' + icon('clipboard-list') + ' 진료실 요약 열기</button>' +
      '</div></div>';
  }
  function placeFormHTML() {
    var d = modalCtx.edit || {};
    var isEdit = !!d.id;
    var kind = d.kind === 'pharmacy' ? 'pharmacy' : 'hospital';
    return '<form class="hosp-form" id="hospForm" novalidate>' +
      '<div class="hosp-form-head"><b>' + (isEdit ? '단골 병원·약국 수정' : '단골 병원·약국 추가') + '</b><span>이 기기에만 저장돼요</span></div>' +
      '<div class="field"><span class="field-label">종류</span><div class="tag-chips" role="group" aria-label="병원·약국 종류">' +
        '<button type="button" class="tag-chip' + (kind === 'hospital' ? ' on' : '') + '" data-action="place-kind" data-v="hospital">' + icon('stethoscope') + ' 병원</button>' +
        '<button type="button" class="tag-chip' + (kind === 'pharmacy' ? ' on' : '') + '" data-action="place-kind" data-v="pharmacy">' + icon('pill') + ' 약국</button>' +
      '</div></div>' +
      '<label class="field"><span>이름 <em class="req">*</em></span><input type="text" id="hf_name" maxlength="40" autocomplete="off" placeholder="예: ○○내과의원 / ○○약국" value="' + esc(d.name || '') + '"></label>' +
      '<label class="field"><span>전화번호 <em class="req">*</em></span><input type="tel" id="hf_phone" maxlength="20" inputmode="tel" autocomplete="off" placeholder="예: 031-123-4567" value="' + esc(d.phone || '') + '"></label>' +
      '<label class="field"><span>주소 (선택)</span><input type="text" id="hf_addr" maxlength="80" autocomplete="off" placeholder="예: 수지구 풍덕천로 ○○" value="' + esc(d.address || '') + '"></label>' +
      '<label class="field"><span>진료과 · 담당 선생님 · 메모 (선택)</span><textarea id="hf_memo" maxlength="160" placeholder="예: 내과 1차 진료 · 오전 진료 · 담당 ○○ 선생님">' + esc(d.memo || '') + '</textarea></label>' +
      '<div class="form-error" id="hospFormError" hidden></div>' +
      '<div class="btn-row"><button type="button" class="btn btn-outline" data-action="hosp-cancel">취소</button><button type="submit" class="btn btn-forest">' + (isEdit ? '수정 저장' : '저장') + '</button></div>' +
    '</form>';
  }
  function emergCardHTML() {
    return '<div class="emerg-card" aria-label="응급 전화 빠른 연결">' +
      '<div class="emerg-head">' + icon('phone') + '<b>응급 전화</b><small>급한 상황에는 바로 눌러 연결하세요</small></div>' +
      '<div class="emerg-grid">' + EMERG_NUMBERS.map(function (e) {
        return '<a class="emerg-btn ' + e.cls + '" href="tel:' + e.num + '" data-tel="tel:' + e.num + '"><b>' + e.num + '</b><small>' + e.label + '</small></a>';
      }).join('') + '</div></div>';
  }
  function hospSheetHTML() {
    var m = modalCtx;
    var links = hospLinks(m);
    var lmsg = hospLocMsg(m);
    var list = placeList();
    var person = activePerson();
    var editing = !!m.edit;
    var curMode = hospModeDef(m.mode);
    var listHTML = '';
    if (editing) listHTML += placeFormHTML();
    if (!list.length && !editing) {
      listHTML += '<div class="hosp-empty" id="placeEmpty">' + icon('hospital') + '<div><b>저장한 단골 병원·약국이 아직 없어요</b><span>자주 가는 병원이나 약국을 추가해 두면 전화 걸기·길찾기·진료실 요약을 한 번에 열 수 있어요.</span></div></div>';
    } else if (list.length) {
      listHTML += '<div class="hosp-list" id="placeList">' + list.map(placeCardHTML).join('') + '</div>';
    }
    return '<div class="sheet-head"><h3>가까운 병원 · 약국 · 응급실</h3><button type="button" class="close-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="seg-row two hosp-mode" role="group" aria-label="찾을 곳 종류">' +
        HOSP_MODE_KEYS.map(function (k) {
          var d = HOSP_MODES[k];
          return '<button type="button" class="seg-btn' + (m.mode === k ? ' on' : '') + '" data-action="hosp-mode" data-v="' + k + '" aria-pressed="' + (m.mode === k) + '">' + icon(d.icon) + ' ' + d.label + '</button>';
        }).join('') +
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
        hospMapBtn('naver', '네이버지도', links, m.mode) +
        hospMapBtn('kakao', '카카오맵', links, m.mode) +
        hospMapBtn('google', '구글지도', links, m.mode) +
        '<p class="hosp-hint" id="hospResHint">' + esc(hospResHint(links)) + '</p>' +
      '</div>' +
      emergCardHTML() +
      '<div class="hosp-notice">' +
        '<span class="hn-ic">' + icon('circle-alert') + '</span>' +
        '<div class="hn-body"><b>방문 전 꼭 확인해 주세요</b>' +
          '<p>운영 시간·진료 여부·진료비는 지도 결과와 전화로 꼭 먼저 확인해 주세요. 응급 상황이면 먼저 <b>119</b>에 연락하세요. 내원 전 <b>진료실 요약 1장</b>을 준비해 가면 설명이 빠릅니다.</p>' +
          (person ? '<button type="button" class="hn-btn" data-action="hosp-doc">' + icon('clipboard-list') + ' 진료실 요약 1장 열기</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="section-head hosp-saved-head"><div><h3 class="section-title">단골 병원 · 약국</h3><div class="section-sub">저장해 두면 전화·길찾기·진료실 요약을 한 번에 열어요</div></div>' +
        '<button type="button" class="btn btn-forest btn-sm" data-action="place-add"' + (editing ? ' disabled' : '') + '>' + icon('plus') + ' 추가</button></div>' +
      listHTML;
  }
  function renderHospSheet() {
    var sheet = $('#modalRoot .sheet');
    if (sheet) sheet.innerHTML = hospSheetHTML();
    else openModal(hospSheetHTML());
  }
  function openHospitalSheet(mode) {
    closeModal();
    modalCtx = { kind: 'hosp', mode: HOSP_MODES[mode] ? mode : 'internal', region: '', coords: null, loc: 'idle', locMsg: '', edit: null };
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
  function placeEditStart(id) {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var h = id ? placeFind(id) : null;
    modalCtx.edit = h ? { id: h.id, kind: h.kind, name: h.name, phone: h.phone, address: h.address, memo: h.memo } : { id: null, kind: 'hospital', name: '', phone: '', address: '', memo: '' };
    renderHospSheet();
    var el = $('#hf_name');
    if (el) { try { el.focus(); } catch (e) {} try { el.scrollIntoView({ block: 'center' }); } catch (e) {} }
  }
  function savePlaceForm() {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var ed = modalCtx.edit || {};
    var kind = ed.kind === 'pharmacy' ? 'pharmacy' : 'hospital';
    var name = String(($('#hf_name') || {}).value || '').trim().slice(0, 40);
    var phone = String(($('#hf_phone') || {}).value || '').trim().slice(0, 20);
    var address = String(($('#hf_addr') || {}).value || '').trim().slice(0, 80);
    var memo = String(($('#hf_memo') || {}).value || '').trim().slice(0, 160);
    var err = $('#hospFormError');
    if (err) { err.hidden = true; err.textContent = ''; }
    if (!name) { showFormError('hospFormError', (kind === 'pharmacy' ? '약국' : '병원') + ' 이름을 입력해 주세요.'); var f1 = $('#hf_name'); if (f1) f1.focus(); return; }
    if (phone.replace(/[^0-9]/g, '').length < 7) { showFormError('hospFormError', '전화번호를 정확히 입력해 주세요. (예: 031-123-4567)'); var f2 = $('#hf_phone'); if (f2) f2.focus(); return; }
    var list = placeList();
    if (ed.id) {
      var it = list.filter(function (h) { return h.id === ed.id; })[0];
      if (it) { it.kind = kind; it.name = name; it.phone = phone; it.address = address; it.memo = memo; }
      else list.push({ id: uid('place'), kind: kind, name: name, phone: phone, address: address, memo: memo, createdAt: Date.now() });
    } else {
      list.push({ id: uid('place'), kind: kind, name: name, phone: phone, address: address, memo: memo, createdAt: Date.now() });
    }
    if (!placeStore(list)) return;
    modalCtx.edit = null;
    render();
    renderHospSheet();
    toast(ed.id ? '단골 정보를 고쳤어요' : (kind === 'pharmacy' ? '단골 약국을 저장했어요' : '단골 병원을 저장했어요') + ' · 이제 전화 한 번으로 걸 수 있어요');
  }
  function placeDeleteFlow(id) {
    if (!modalCtx || modalCtx.kind !== 'hosp') return;
    var item = placeFind(id); if (!item) return;
    var ctx = modalCtx;
    confirmDialog({ title: '단골 정보를 삭제할까요?', message: '‘' + esc(item.name) + '’ 정보가 이 기기에서 지워져요.', confirmText: '삭제', danger: true }).then(function (ok) {
      modalCtx = ctx;
      if (ok) {
        placeStore(placeList().filter(function (h) { return h.id !== id; }));
        modalCtx.edit = null;
        render();
        renderHospSheet();
        toast('삭제했어요');
      } else {
        renderHospSheet();
      }
    });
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
    var person = activePerson(); if (!person) return;
    var recs = recsOf(person.id).sort(function (a, b) { return a.ts - b.ts; });
    var lines = [['날짜', '시간', '대상', '종류', '수축기', '이완기', '맥박', '값', '단위', '측정시점', '메모'].map(csvCell).join(',')];
    recs.forEach(function (r) {
      var d = new Date(r.ts); var T = TYPES[r.type];
      var sys = '', dia = '', pulse = '', val = '', unit = '', timing = '';
      if (r.type === 'bp') { sys = r.sys != null ? r.sys : ''; dia = r.dia != null ? r.dia : ''; pulse = r.pulse != null ? r.pulse : ''; unit = 'mmHg'; }
      else if (r.value != null) { val = trimNum(r.value); unit = T.unit || ''; timing = r.timing || ''; }
      var memo = r.memo || '';
      if (r.type === 'note' && r.tags && r.tags.length) memo = '[' + r.tags.join(', ') + '] ' + memo;
      lines.push([d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), pad(d.getHours()) + ':' + pad(d.getMinutes()), person.name, recTitle(r), sys, dia, pulse, val, unit, timing, memo].map(csvCell).join(','));
    });
    download('parent-notebook-' + person.name + '-' + dateKey(new Date()).replace(/-/g, '') + '.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    toast('CSV 파일을 내보냈어요 (' + recs.length + '개 기록)');
  }
  function exportJSON() {
    var payload = { app: 'parentnotebook', version: 1, exportedAt: new Date().toISOString(), data: state, places: placeList() };
    download('parent-notebook-backup-' + dateKey(new Date()).replace(/-/g, '') + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast('백업 파일을 내보냈어요');
  }
  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = async function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var src = parsed && parsed.data ? parsed.data : parsed;
        if (!src || !Array.isArray(src.people) || !Array.isArray(src.records)) throw new Error('invalid');
        var ok = await confirmDialog({ title: '백업을 불러올까요?', message: '지금 이 기기에 있는 데이터가 백업 파일의 내용으로 바뀌어요. (가족 ' + src.people.length + '명, 기록 ' + src.records.length + '개)', confirmText: '불러오기' });
        if (!ok) return;
        state = normalizeState(parsed);
        if (Array.isArray(parsed.places)) {
          placeStore(parsed.places.filter(function (h) { return h && h.name; }).map(function (h) {
            return { id: String(h.id || uid('place')), kind: h.kind === 'pharmacy' ? 'pharmacy' : 'hospital', name: String(h.name || '').slice(0, 40), phone: String(h.phone || '').slice(0, 20), address: String(h.address || '').slice(0, 80), memo: String(h.memo || '').slice(0, 160), createdAt: Number(h.createdAt) || Date.now() };
          }));
        }
        save(); ui.tab = 'home'; ui.filter = 'all'; render();
        toast('백업을 불러왔어요 · 가족 ' + state.people.length + '명');
      } catch (e) {
        toast('백업 파일을 읽을 수 없어요. 부모님 수첩에서 내보낸 JSON 파일인지 확인해 주세요.', { duration: 4000 });
      }
    };
    reader.onerror = function () { toast('파일을 읽지 못했어요.'); };
    reader.readAsText(file);
  }
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsStamp(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z'; }
  function exportICS(items, filename) {
    if (!items || !items.length) { toast('내보낼 일정이 없어요'); return; }
    var person = activePerson();
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ParentNotebook//Family Health Notebook//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc('부모님 수첩 - ' + (person ? person.name : '가족')) + ' 일정'];
    var stamp = icsStamp(new Date());
    items.forEach(function (s) {
      var c = SCHED_CATS[s.cat] || SCHED_CATS.other;
      var dk = s.date.replace(/-/g, '');
      var next = dateKey(addDays(parseDateKey(s.date), 1)).replace(/-/g, '');
      var desc = '[' + c.label + '] ' + (person ? person.name + ' · ' : '') + (s.memo || '부모님 수첩 일정');
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + s.id + '@parent-notebook');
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
    var safe = String(filename || 'parent-notebook-schedule.ics').replace(/[\\/:*?"<>|]/g, '_');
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
    if (!state.settings) state.settings = { bigFont: false, caregiver: '나' };
    state.settings.bigFont = !state.settings.bigFont;
    applyBig(); save();
    toast(state.settings.bigFont ? '큰글씨 모드를 켰어요' : '기본 글씨 크기로 돌아왔어요');
  }
  function setTab(tab) {
    if (ui.tab === tab) { window.scrollTo(0, 0); return; }
    ui.tab = tab;
    try { history.replaceState(null, '', tab === 'home' ? location.pathname + location.search : '#' + tab); } catch (e) { /* ignore */ }
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () {
    var h = location.hash.replace('#', '');
    if (['home', 'records', 'schedules', 'stats'].indexOf(h) >= 0 && h !== ui.tab) { ui.tab = h; render(); window.scrollTo(0, 0); }
  });
  function switchPerson(id) {
    if (!state.people.some(function (p) { return p.id === id; })) return;
    state.activePersonId = id;
    save();
    render();
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var a = el.dataset.action;
    switch (a) {
      case 'backdrop': if (e.target === el) closeModal(); break;
      case 'close-modal': closeModal(); break;
      case 'confirm-yes': { var fy = pendingConfirm; pendingConfirm = null; closeModal(); if (fy) fy(true); break; }
      case 'confirm-no': { var fn = pendingConfirm; pendingConfirm = null; closeModal(); if (fn) fn(false); break; }
      case 'tab': setTab(el.dataset.tab); break;
      case 'toggle-big': toggleBig(); break;
      case 'switch-person': switchPerson(el.dataset.id); break;
      case 'add-person': openPersonModal(null); break;
      case 'edit-person': openPersonModal(state.activePersonId); break;
      case 'person-relation': readPersonForm(); modalCtx.draft.relation = el.dataset.v; renderPersonForm(); break;
      case 'delete-person': deletePersonFlow(); break;
      case 'toggle-care': toggleCare(el.dataset.key); break;
      case 'undo-check': undoCheck(); break;
      case 'copy-care': copyCareFlow(); break;
      case 'edit-caregiver': openCaregiverModal(); break;
      case 'sleep-uncheck': sleepUncheck(); break;
      case 'open-vital': openVitalModal(el.dataset.type, null); break;
      case 'vital-timing': syncVitalDraft(); modalCtx.draft.timing = el.dataset.v; renderVitalForm(); break;
      case 'vital-delete': vitalDeleteFromModal(); break;
      case 'open-note': openNoteModal(null); break;
      case 'note-tag': {
        syncNoteDraft();
        var tg = el.dataset.v;
        var arr = modalCtx.draft.tags;
        var idx = arr.indexOf(tg);
        if (idx >= 0) arr.splice(idx, 1); else if (arr.length < 6) arr.push(tg);
        renderNoteForm();
        break;
      }
      case 'note-delete': noteDeleteFromModal(); break;
      case 'open-question': openQuestionModal(null); break;
      case 'edit-question': openQuestionModal(el.dataset.id); break;
      case 'toggle-question': toggleQuestion(el.dataset.id); break;
      case 'delete-question': deleteQuestionFlow(el.dataset.id); break;
      case 'question-delete': { var qid = modalCtx && modalCtx.editingId; closeModal(); if (qid) deleteQuestionFlow(qid); break; }
      case 'open-doc-summary': openDocSummary(7); break;
      case 'close-doc': closeDocSummary(); break;
      case 'doc-period': docDays = Number(el.dataset.days) === 30 ? 30 : 7; renderDoc(); break;
      case 'doc-print': window.print(); break;
      case 'doc-copy': docCopyFlow(); break;
      case 'doc-share': docShareFlow(); break;
      case 'set-filter': ui.filter = el.dataset.filter; render(); break;
      case 'edit-record': {
        var er = state.records.find(function (x) { return x.id === el.dataset.id; });
        if (!er) break;
        if (VITAL_TYPES.indexOf(er.type) >= 0) openVitalModal(er.type, er.id);
        else if (er.type === 'note') openNoteModal(er.id);
        else if (er.type === 'sleep') openSleepModal(er.id);
        break;
      }
      case 'delete-record': deleteRecordFlow(el.dataset.id); break;
      case 'add-sched': openScheduleModal(null, null); break;
      case 'edit-sched': openScheduleModal(el.dataset.id, null); break;
      case 'sched-preset': readScheduleForm(); applyPreset(modalCtx.draft, SCHED_PRESETS.filter(function (p) { return p.key === el.dataset.key; })[0]); renderScheduleForm(); break;
      case 'sched-cat': readScheduleForm(); modalCtx.draft.cat = el.dataset.v; renderScheduleForm(); break;
      case 'toggle-sched': toggleSchedule(el.dataset.id); break;
      case 'delete-sched': deleteScheduleFlow(el.dataset.id); break;
      case 'ics-sched': {
        var icsS = state.schedules.find(function (x) { return x.id === el.dataset.id; });
        if (icsS) exportICS([icsS], 'parent-notebook-' + icsS.date + '.ics');
        break;
      }
      case 'ics-all': {
        var person = activePerson(); if (!person) break;
        exportICS(sortSchedulesOpen(state.schedules.filter(function (s) { return s.personId === person.id && !s.done; })), 'parent-notebook-schedules.ics');
        break;
      }
      case 'export-csv': exportCSV(); break;
      case 'export-json': exportJSON(); break;
      case 'import-json': $('#importInput').click(); break;
      case 'clear-sample': clearSampleFlow(); break;
      case 'reset-all': resetAllFlow(); break;
      case 'reseed': reseedFlow(); break;
      case 'open-hosp': openHospitalSheet(el.dataset.mode || 'internal'); break;
      case 'hosp-mode': if (modalCtx && modalCtx.kind === 'hosp') { modalCtx.mode = HOSP_MODES[el.dataset.v] ? el.dataset.v : 'internal'; renderHospSheet(); } break;
      case 'hosp-geo': hospGeoFlow(); break;
      case 'place-add': placeEditStart(null); break;
      case 'place-edit': placeEditStart(el.dataset.id); break;
      case 'place-del': placeDeleteFlow(el.dataset.id); break;
      case 'place-kind': if (modalCtx && modalCtx.kind === 'hosp' && modalCtx.edit) { var f = { name: ($('#hf_name') || {}).value || '', phone: ($('#hf_phone') || {}).value || '', address: ($('#hf_addr') || {}).value || '', memo: ($('#hf_memo') || {}).value || '' }; Object.assign(modalCtx.edit, f); modalCtx.edit.kind = el.dataset.v === 'pharmacy' ? 'pharmacy' : 'hospital'; renderHospSheet(); } break;
      case 'hosp-cancel': if (modalCtx && modalCtx.kind === 'hosp') { modalCtx.edit = null; renderHospSheet(); } break;
      case 'hosp-doc': closeModal(); openDocSummary(7); break;
      case 'open-pro': openProModal(); break;
    }
  });

  document.addEventListener('click', function (e) {
    var deadMap = e.target.closest ? e.target.closest('a.hosp-map[aria-disabled="true"]') : null;
    if (deadMap) { e.preventDefault(); toast('먼저 내 위치를 찾거나 동·역 이름을 입력해 주세요'); }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.id === 'hospRegion' && modalCtx && modalCtx.kind === 'hosp') {
      modalCtx.region = t.value;
      if (modalCtx.region && modalCtx.region.trim()) { modalCtx.coords = null; }
      updateHospLinks();
    }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.id) return;
    if (f.id === 'personForm') { e.preventDefault(); savePersonForm(); }
    else if (f.id === 'vitalForm') { e.preventDefault(); saveVitalForm(); }
    else if (f.id === 'noteForm') { e.preventDefault(); saveNoteForm(); }
    else if (f.id === 'questionForm') { e.preventDefault(); saveQuestion(); }
    else if (f.id === 'sleepForm') { e.preventDefault(); saveSleep(); }
    else if (f.id === 'schedForm') { e.preventDefault(); saveScheduleForm(); }
    else if (f.id === 'caregiverForm') { e.preventDefault(); saveCaregiver(); }
    else if (f.id === 'hospForm') { e.preventDefault(); savePlaceForm(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('#modalRoot').innerHTML) { closeModal(); return; }
      if ($('#docRoot').innerHTML) { closeDocSummary(); return; }
    }
  });

  function bindInputs() {
    var importInput = $('#importInput');
    if (importInput) {
      importInput.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        e.target.value = '';
        handleImportFile(file);
      });
    }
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
    bindInputs();
    render();
    registerSW();
    window.__pnReady = true;
  }
  window.__pnGetState = function () { return JSON.parse(JSON.stringify(state)); };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
