/* =====================================================================
   K-SAJU — engine.js
   Four Pillars (Saju) calculation core — ported verbatim from the
   verified Barun Saju engine (work/barun-saju/core.js) so both sites
   compute the same chart. Pure logic, no DOM access.
   ===================================================================== */
(function (global) {
  'use strict';

  /* ---------- 1. stems / branches ---------- */
  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];          /* 0 木 1 火 2 土 3 金 4 水 */
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; /* branch main stem (本氣) */
  var EL_KEY = ['mok', 'hwa', 'to', 'geum', 'su'];
  var Y2027 = { year: 2027, stem: 3, branch: 7 };          /* 丁未 */

  var TIME_OPTIONS = [
    { key: 'ja',      hour: 0.5 },
    { key: 'chuk',    hour: 2.5 },
    { key: 'in',      hour: 4.5 },
    { key: 'myo',     hour: 6.5 },
    { key: 'jin',     hour: 8.5 },
    { key: 'sa',      hour: 10.5 },
    { key: 'o',       hour: 12.5 },
    { key: 'mi',      hour: 14.5 },
    { key: 'sin',     hour: 16.5 },
    { key: 'yu',      hour: 18.5 },
    { key: 'sul',     hour: 20.5 },
    { key: 'hae',     hour: 22.5 },
    { key: 'unknown', hour: null }
  ];
  function timeOption(key) {
    for (var i = 0; i < TIME_OPTIONS.length; i++) if (TIME_OPTIONS[i].key === key) return TIME_OPTIONS[i];
    return TIME_OPTIONS[5];
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  function generatesChild(e) { return (e + 1) % 5; }
  function controlsTarget(e) { return (e + 2) % 5; }

  function shishenStem(dayStem, other) {
    var e1 = STEM_EL[dayStem], e2 = STEM_EL[other];
    var same = (dayStem % 2) === (other % 2);
    if (e2 === e1) return same ? '비견' : '겁재';
    if (generatesChild(e1) === e2) return same ? '식신' : '상관';
    if (controlsTarget(e1) === e2) return same ? '편재' : '정재';
    if (controlsTarget(e2) === e1) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }
  function shishenBranch(dayStem, branch) { return shishenStem(dayStem, BRANCH_MAIN[branch]); }

  /* ---------- 2. Julian day · solar longitude · 24 solar terms ---------- */
  function jdnFromYMD(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function ymdFromJdn(J) {
    var a = J + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor(146097 * b / 4);
    var dd = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor(1461 * dd / 4);
    var m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + dd - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day };
  }
  var RAD = Math.PI / 180;
  function sinD(deg) { return Math.sin(deg * RAD); }
  function sunLongitude(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sinD(M) + (0.019993 - 0.000101 * T) * sinD(2 * M) + 0.000289 * sinD(3 * M);
    var omega = 125.04 - 1934.136 * T;
    var lambda = L0 + C - 0.00569 - 0.00478 * sinD(omega);
    return mod(lambda, 360);
  }
  function findTermJd(targetLon, approxJd) {
    var jd = approxJd;
    for (var i = 0; i < 12; i++) {
      var lon = sunLongitude(jd);
      var diff = ((targetLon - lon + 540) % 360) - 180;
      jd += diff / 0.9856473;
      if (Math.abs(diff) < 0.00005) break;
    }
    return jd;
  }
  var TERM_LONS = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];
  var _termCache = {};
  /* 13 solar-term instants (UT JD) from Ipchun of solar year S to Ipchun of S+1 */
  function solarTerms(S) {
    if (_termCache[S]) return _termCache[S];
    var jds = [];
    jds.push(findTermJd(315, jdnFromYMD(S, 2, 4) - 0.5));
    for (var k = 1; k < 12; k++) jds.push(findTermJd(TERM_LONS[k], jds[jds.length - 1] + 30.44));
    jds.push(findTermJd(315, jds[jds.length - 1] + 30.44));
    _termCache[S] = jds;
    return jds;
  }

  /* ---------- 3. four pillars ---------- */
  function fourPillars(year, month, day, hour) {
    /* hour: 0~23.99 KST, or null (hour unknown) */
    var hasHour = (hour !== null && hour !== undefined);
    var jd = jdnFromYMD(year, month, day) - 0.5 + ((hasHour ? hour : 12) - 9) / 24;
    var S = year;
    var ts = solarTerms(S);
    if (jd < ts[0]) { S = year - 1; ts = solarTerms(S); }
    var mi = 0;
    for (var i = 0; i < 12; i++) if (jd >= ts[i]) mi = i;
    var yStem = mod(S - 4, 10), yBranch = mod(S - 4, 12);
    var mBranch = (2 + mi) % 12;
    var mStem = (mod(yStem, 5) * 2 + 2 + mi) % 10;
    var dj = jdnFromYMD(year, month, day);
    if (hasHour && hour >= 23) dj += 1;
    var di = mod(dj + 49, 60);
    var dStem = di % 10, dBranch = di % 12;
    var hourPillar = null;
    if (hasHour) {
      var hb = Math.floor(((hour + 1) % 24) / 2);
      var hs = (mod(dStem, 5) * 2 + hb) % 10;
      hourPillar = { stem: hs, branch: hb };
    }
    return {
      solarYear: S, monthIndex: mi,
      year: { stem: yStem, branch: yBranch },
      month: { stem: mStem, branch: mBranch },
      day: { stem: dStem, branch: dBranch },
      hour: hourPillar
    };
  }

  /* ---------- 4. lunar calendar (KARI 1900~2050) ---------- */
  var LUNAR_Y0 = 1900, LUNAR_Y1 = 2050;
  var LUNAR_NY = [2415051,2415435,2415789,2416144,2416527,2416881,2417236,2417620,2417974,2418329,2418713,2419067,2419451,2419805,2420159,2420543,2420898,2421252,2421636,2421991,2422375,2422729,2423083,2423467,2423821,2424175,2424560,2424914,2425269,2425653,2426007,2426390,2426744,2427099,2427483,2427838,2428192,2428576,2428930,2429314,2429668,2430022,2430406,2430761,2431116,2431500,2431854,2432208,2432592,2432946,2433330,2433684,2434039,2434423,2434778,2435132,2435516,2435870,2436254,2436608,2436962,2437346,2437701,2438055,2438439,2438794,2439148,2439531,2439886,2440270,2440624,2440979,2441363,2441717,2442071,2442455,2442809,2443193,2443547,2443902,2444286,2444641,2444995,2445379,2445733,2446117,2446471,2446825,2447210,2447564,2447919,2448303,2448657,2449011,2449394,2449749,2450133,2450488,2450842,2451226,2451580,2451934,2452318,2452672,2453027,2453411,2453765,2454150,2454504,2454858,2455242,2455596,2455950,2456334,2456689,2457073,2457427,2457782,2458166,2458520,2458874,2459258,2459612,2459967,2460351,2460705,2461089,2461444,2461798,2462181,2462536,2462890,2463274,2463629,2464013,2464367,2464721,2465105,2465459,2465813,2466197,2466552,2466907,2467291,2467645,2468029,2468383,2468737,2469121,2469475,2469830,2470214];
  var LUNAR_INFO = [0x10bd2,0x752,0xea5,0xab2a,0x64b,0xa9b,0x9aa6,0x56a,0xb59,0x4baa,0x752,0xcda5,0xb25,0xa4b,0xa95b,0xaad,0x56a,0x45b5,0xba9,0xedd2,0xd92,0xd25,0xad2d,0x956,0x2b5,0x8add,0x6d4,0xda9,0x4eca,0xe92,0xc6a6,0x527,0xa57,0xb956,0xada,0x6d4,0x7751,0x749,0xfb13,0xa93,0x52b,0xd51b,0x96d,0xb6a,0x9da4,0xba4,0xb49,0x4d4b,0xa95,0xeaab,0x52d,0xaad,0xbaaa,0xdb2,0xda4,0x7ea1,0xd4a,0x10d95,0xa96,0x556,0xc575,0xad5,0x6d2,0x8755,0xea5,0xe4a,0x664e,0xa9b,0xead6,0x56a,0xb59,0xabb2,0x752,0x725,0x8b2b,0xa4b,0x109ab,0x2ad,0x56b,0xd5a9,0xda9,0xd92,0x8d95,0xd25,0x14e4d,0xa56,0x2b6,0xcaed,0x6d4,0xda9,0xaed2,0xe92,0xd26,0x652e,0xa57,0x109b6,0xb5a,0x6d4,0xa769,0x749,0x693,0x8a97,0x52b,0xa5b,0x4aae,0x36a,0xedd5,0xba4,0xb49,0xad53,0xa95,0x52d,0x752d,0xaad,0x12baa,0x5d2,0xda5,0xaeaa,0xd4a,0xa95,0x8a9d,0x556,0xab5,0x4ad6,0x6d2,0xc765,0xea5,0xe4a,0xa656,0xc9b,0x55a,0x656d,0xb69,0x16f52,0x752,0xb25,0xdb0b,0xa4b,0x4ab,0xa2bb,0x56d,0xb69,0x4daa,0xd92,0xeea5,0xd25,0xa4d,0xba4d,0x2b6,0x5b5,0x76d1];

  function lunarLeapMonth(y) { return (LUNAR_INFO[y - LUNAR_Y0] >> 13) & 0xF; }
  function lunarMonthDays(y, m, isLeap) {
    var v = LUNAR_INFO[y - LUNAR_Y0];
    var lm = (v >> 13) & 0xF;
    if (isLeap && lm === m) return ((v >> 12) & 1) ? 30 : 29;
    return ((v >> (m - 1)) & 1) ? 30 : 29;
  }
  function lunarToJdn(y, m, d, isLeap) {
    var j = LUNAR_NY[y - LUNAR_Y0];
    var lm = lunarLeapMonth(y);
    for (var mm = 1; mm < m; mm++) {
      j += lunarMonthDays(y, mm, false);
      if (mm === lm) j += lunarMonthDays(y, lm, true);
    }
    if (isLeap && lm === m) j += lunarMonthDays(y, m, false);
    return j + d - 1;
  }
  function jdnToLunar(J) {
    if (J < LUNAR_NY[0] || J >= LUNAR_NY[LUNAR_NY.length - 1]) return null;
    var lo = 0, hi = LUNAR_NY.length - 2;
    while (lo < hi) { var mid = Math.floor((lo + hi + 1) / 2); if (LUNAR_NY[mid] <= J) lo = mid; else hi = mid - 1; }
    var y = LUNAR_Y0 + lo;
    var off = J - LUNAR_NY[lo];
    var lm = lunarLeapMonth(y);
    for (var m = 1; m <= 12; m++) {
      var d1 = lunarMonthDays(y, m, false);
      if (off < d1) return { y: y, m: m, d: off + 1, leap: false };
      off -= d1;
      if (m === lm) {
        var d2 = lunarMonthDays(y, m, true);
        if (off < d2) return { y: y, m: m, d: off + 1, leap: true };
        off -= d2;
      }
    }
    return null;
  }
  function isRealSolarDate(y, mo, d) {
    if (d > 31) return false;
    var back = ymdFromJdn(jdnFromYMD(y, mo, d));
    return back.y === y && back.m === mo && back.d === d;
  }

  /* ---------- 5. chart ---------- */
  function buildChart(input) {
    /* input: {y, m, d, cal:'solar'|'lunar', leap:bool, time:'sa'...} */
    var p = { y: input.y, m: input.m, d: input.d };
    if (!p.y || !p.m || !p.d) return { ok: false, error: 'invalid' };
    var sy = p.y, sm = p.m, sd = p.d;
    var lunar = null, leapUsed = false, notes = [];
    if (input.cal === 'lunar') {
      if (p.y < LUNAR_Y0 || p.y > LUNAR_Y1) return { ok: false, error: 'lunar_range' };
      if (p.d > 30) return { ok: false, error: 'lunar_day' };
      var lm = lunarLeapMonth(p.y);
      leapUsed = !!input.leap && lm === p.m;
      if (input.leap && lm !== p.m) notes.push({ code: 'no_leap', y: p.y, m: p.m });
      var maxD = lunarMonthDays(p.y, p.m, leapUsed);
      var ld = p.d;
      if (p.d > maxD) { notes.push({ code: 'clamped', y: p.y, m: p.m, maxD: maxD }); ld = maxD; }
      var J = lunarToJdn(p.y, p.m, ld, leapUsed);
      var s = ymdFromJdn(J);
      sy = s.y; sm = s.m; sd = s.d;
      lunar = { y: p.y, m: p.m, d: ld, leap: leapUsed };
    } else {
      if (p.y < 1900 || p.y > 2100) return { ok: false, error: 'range' };
      if (!isRealSolarDate(p.y, p.m, p.d)) return { ok: false, error: 'invalid_date' };
      lunar = jdnToLunar(jdnFromYMD(sy, sm, sd));
    }
    var to = timeOption(input.time || 'unknown');
    var fp = fourPillars(sy, sm, sd, to.hour);
    var counts = [0, 0, 0, 0, 0];
    var pillars = [
      { pos: 'year',  stem: fp.year.stem,  branch: fp.year.branch },
      { pos: 'month', stem: fp.month.stem, branch: fp.month.branch },
      { pos: 'day',   stem: fp.day.stem,   branch: fp.day.branch }
    ];
    if (fp.hour) pillars.push({ pos: 'hour', stem: fp.hour.stem, branch: fp.hour.branch });
    for (var i = 0; i < pillars.length; i++) { counts[STEM_EL[pillars[i].stem]]++; counts[BRANCH_EL[pillars[i].branch]]++; }
    var total = 0; for (var k = 0; k < 5; k++) total += counts[k];
    var dm = fp.day.stem;
    var chart = {
      ok: true, notes: notes,
      inputCal: input.cal, leap: leapUsed,
      solar: { y: sy, m: sm, d: sd },
      lunar: lunar,
      timeKey: to.key, hour: to.hour,
      pillars: fp,
      pillarList: pillars,
      dayMaster: dm, dayMasterEl: STEM_EL[dm], dayMasterYang: (dm % 2 === 0),
      ohaeng: { counts: counts, total: total },
      monthIndex: fp.monthIndex, yearSolar: fp.solarYear
    };
    chart.ss2027 = { stem: shishenStem(dm, Y2027.stem), branch: shishenBranch(dm, Y2027.branch) };
    chart.ssPillars = {};
    for (var j = 0; j < pillars.length; j++) {
      var pl = pillars[j];
      chart.ssPillars[pl.pos] = {
        stem: (pl.pos === 'day') ? null : shishenStem(dm, pl.stem),
        branch: shishenBranch(dm, pl.branch)
      };
    }
    return chart;
  }

  /* ---------- 6. branch interactions ---------- */
  var YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var SAMHAP = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var XING3 = [[2, 5, 8], [1, 10, 7]];
  var XING2 = [[0, 3]];
  var HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  function pairIn(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i], hasA = false, hasB = false;
      for (var j = 0; j < p.length; j++) { if (p[j] === a) hasA = true; if (p[j] === b) hasB = true; }
      if (hasA && hasB) return true;
    }
    return false;
  }
  function branchInteraction(a, b) {
    if (a === b) return 'same';
    if (pairIn(YUKHAP, a, b)) return 'yukhap';
    if (mod(a - b, 12) === 6) return 'chung';
    if (pairIn(SAMHAP, a, b)) return 'samhap';
    if (pairIn(XING3, a, b) || pairIn(XING2, a, b)) return 'hyung';
    if (pairIn(HAI, a, b)) return 'hae';
    return null;
  }

  global.KSajuEngine = {
    STEMS: STEMS, BRANCHES: BRANCHES, STEM_EL: STEM_EL, BRANCH_EL: BRANCH_EL,
    BRANCH_MAIN: BRANCH_MAIN, EL_KEY: EL_KEY, TIME_OPTIONS: TIME_OPTIONS, Y2027: Y2027,
    timeOption: timeOption, shishenStem: shishenStem, shishenBranch: shishenBranch,
    fourPillars: fourPillars, buildChart: buildChart, branchInteraction: branchInteraction,
    lunarLeapMonth: lunarLeapMonth, lunarMonthDays: lunarMonthDays,
    jdnFromYMD: jdnFromYMD, ymdFromJdn: ymdFromJdn
  };
})(typeof window !== 'undefined' ? window : this);
