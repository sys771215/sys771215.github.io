/* =====================================================================
   K-SAJU — app.js : bilingual UI, rendering, copy-card, modal, toast
   ===================================================================== */
(function () {
  'use strict';

  var E = window.KSajuEngine;
  var D = window.KSajuData;
  var I = D.i18n;
  var SITE = 'https://sys771215.github.io/k-saju/';

  var STEM_ROM = ['Gap', 'Eul', 'Byeong', 'Jeong', 'Mu', 'Gi', 'Gyeong', 'Sin', 'Im', 'Gye'];
  var BRANCH_ROM = ['Ja', 'Chuk', 'In', 'Myo', 'Jin', 'Sa', 'O', 'Mi', 'Sin', 'Yu', 'Sul', 'Hae'];
  var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var state = {
    lang: 'en',
    cal: 'solar',
    style: 'neutral',
    nameEl: null,
    chart: null,
    input: null
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function t(key, vars) {
    var s = I[state.lang][key];
    if (s === undefined) s = I.en[key] || key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    return s;
  }
  function elName(key) { return state.lang === 'en' ? D.elements[key].en : D.elements[key].ja; }
  function elNameFull(key) { return state.lang === 'en' ? (D.elements[key].en + ' ' + D.elements[key].hanja) : D.elements[key].ja; }
  function tenGod(key) { return key ? (D.tenGods[key][state.lang] || key) : ''; }
  function fmtDate(y, m, d) {
    if (state.lang === 'ja') return y + '年' + m + '月' + d + '日';
    return d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
  }
  function joinList(arr) {
    if (arr.length <= 1) return arr.join('');
    if (state.lang === 'ja') return arr.join('・');
    if (arr.length === 2) return arr[0] + ' and ' + arr[1];
    return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  }

  /* ---------------------------------------------------------------- toast */
  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2800);
  }

  /* ---------------------------------------------------------------- modal */
  var lastFocus = null;
  function openModal() {
    lastFocus = document.activeElement;
    $('modal').hidden = false;
    setTimeout(function () { $('modal-close').focus(); }, 30);
  }
  function closeModal() {
    $('modal').hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------------------------------------------------------------- selects */
  function fillSelect(sel, items, selected) {
    var html = '';
    for (var i = 0; i < items.length; i++) {
      html += '<option value="' + items[i].value + '"' + (String(items[i].value) === String(selected) ? ' selected' : '') + '>' + esc(items[i].label) + '</option>';
    }
    sel.innerHTML = html;
  }

  function initSelects() {
    var years = [{ value: '', label: '—' }];
    for (var y = 2026; y >= 1900; y--) years.push({ value: y, label: y });
    fillSelect($('f-year'), years, '');

    var months = [];
    for (var m = 1; m <= 12; m++) months.push({ value: m, label: m });
    fillSelect($('f-month'), months, 1);

    fillHourSelect();
    updateDays();
    fillYearBounds();
  }

  function fillYearBounds() {
    /* lunar supports 1900–2050, solar 1900–2100 */
    var sel = $('f-year');
    var cur = sel.value;
    var maxY = state.cal === 'lunar' ? 2050 : 2026;
    var years = [{ value: '', label: '—' }];
    for (var y = maxY; y >= 1900; y--) years.push({ value: y, label: y });
    fillSelect(sel, years, cur);
  }

  function updateDays() {
    var sel = $('f-day');
    var cur = parseInt(sel.value, 10) || 1;
    var y = parseInt($('f-year').value, 10);
    var m = parseInt($('f-month').value, 10) || 1;
    var maxD = 31;
    if (state.cal === 'lunar') {
      if (y) {
        var leap = $('f-leap').checked;
        var lm = E.lunarLeapMonth(y);
        var useLeap = leap && lm === m;
        maxD = E.lunarMonthDays(y, m, useLeap);
      } else {
        maxD = 30;
      }
    } else if (y) {
      maxD = new Date(y, m, 0).getDate();
    } else {
      maxD = [1, 3, 5, 7, 8, 10, 12].indexOf(m) >= 0 ? 31 : (m === 2 ? 29 : 30);
    }
    var days = [];
    for (var d = 1; d <= maxD; d++) days.push({ value: d, label: d });
    fillSelect(sel, days, Math.min(cur, maxD));
  }

  function fillHourSelect() {
    var sel = $('f-hour');
    var cur = sel.value || 'unknown';
    var names = I[state.lang].hourNames;
    var html = '';
    for (var i = 0; i < E.TIME_OPTIONS.length; i++) {
      var o = E.TIME_OPTIONS[i];
      html += '<option value="' + o.key + '"' + (o.key === cur ? ' selected' : '') + '>' + esc(names[o.key] || o.key) + '</option>';
    }
    sel.innerHTML = html;
  }

  /* ---------------------------------------------------------------- static i18n */
  function buildFaq() {
    var host = $('faq-list');
    var html = '';
    for (var i = 1; i <= 7; i++) {
      html += '<details class="faq-item"><summary>' + esc(t('faqQ' + i)) + '</summary><p class="faq-a">' + esc(t('faqA' + i)) + '</p></details>';
    }
    host.innerHTML = html;
  }

  function applyStatic() {
    var lang = state.lang;
    document.documentElement.lang = I[lang].htmlLang;
    document.title = I[lang].docTitle;
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', I[lang].metaDesc);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (I[lang][k] !== undefined) el.textContent = I[lang][k];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-html');
      if (I[lang][k] !== undefined) el.innerHTML = I[lang][k];
    });
    document.querySelectorAll('[data-i18n-list]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-list');
      var arr = I[lang][k] || [];
      el.innerHTML = arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    });
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    fillHourSelect();
    buildFaq();
    if (state.chart) renderResult();
  }

  function setLang(lang) {
    if (!I[lang] || state.lang === lang) return;
    state.lang = lang;
    try {
      var u = new URL(window.location.href);
      if (lang === 'en') u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
      window.history.replaceState(null, '', u.toString());
    } catch (e) { /* ignore */ }
    applyStatic();
  }

  /* ---------------------------------------------------------------- render result */
  function pillarCols() {
    var p = state.chart.pillars;
    return [
      { pos: 'year', label: t('colYear'), pl: p.year },
      { pos: 'month', label: t('colMonth'), pl: p.month },
      { pos: 'day', label: t('colDay'), pl: p.day },
      { pos: 'hour', label: t('colHour'), pl: p.hour }
    ];
  }

  function renderPillars() {
    var c = state.chart;
    var cols = pillarCols();
    var ss = c.ssPillars;
    var head = '<thead><tr><th scope="col"><span class="sr-only">' + esc(t('rowPillar')) + '</span></th>';
    var rowStem = '<tr><th scope="row">' + esc(t('rowStem')) + '</th>';
    var rowBranch = '<tr><th scope="row">' + esc(t('rowBranch')) + '</th>';
    var rowTen = '<tr><th scope="row">' + esc(t('rowTenGod')) + '</th>';

    cols.forEach(function (col) {
      var cls = col.pos === 'day' ? ' class="day-col"' : '';
      head += '<th scope="col"' + (col.pos === 'day' ? ' class="day-col"' : '') + '>' + esc(col.label) + '</th>';
      var pl = col.pl;
      if (!pl) {
        rowStem += '<td' + (col.pos === 'day' ? ' class="day-col"' : '') + '><span class="hour-blank">' + esc(t('hourBlank')) + '</span><span class="rom">' + esc(t('resHourUnknown')) + '</span></td>';
        rowBranch += '<td' + (col.pos === 'day' ? ' class="day-col"' : '') + '><span class="hour-blank">' + esc(t('hourBlank')) + '</span></td>';
        rowTen += '<td' + (col.pos === 'day' ? ' class="day-col"' : '') + '><span class="ten">—</span></td>';
        return;
      }
      var sKey = D.elementOrder[E.STEM_EL[pl.stem]];
      var bKey = D.elementOrder[E.BRANCH_EL[pl.branch]];
      var dayTag = col.pos === 'day' ? '<span class="dm-tag">' + esc(t('dayMasterTag')) + '</span>' : '';
      rowStem += '<td' + cls + '>' + dayTag + '<span class="hanja el-' + sKey + '">' + E.STEMS[pl.stem] + '</span><span class="rom">' + STEM_ROM[pl.stem] + '</span><span class="elname el-' + sKey + '">' + esc(elNameFull(sKey)) + '</span></td>';
      rowBranch += '<td' + cls + '><span class="hanja el-' + bKey + '">' + E.BRANCHES[pl.branch] + '</span><span class="rom">' + BRANCH_ROM[pl.branch] + '</span><span class="elname el-' + bKey + '">' + esc(elNameFull(bKey)) + '</span></td>';
      var tgStem = (col.pos === 'day') ? '' : tenGod(ss[col.pos].stem);
      var tgBranch = tenGod(ss[col.pos].branch);
      var tgCls = col.pos === 'day' ? ' class="day-col"' : '';
      if (col.pos === 'day') rowTen += '<td' + tgCls + '><span class="ten-branch-only">' + esc(tgBranch) + '</span></td>';
      else rowTen += '<td' + tgCls + '><span class="ten">' + esc(tgStem) + '</span><small class="ten-sub">' + esc(tgBranch) + '</small></td>';
    });
    head += '</tr></thead>';
    rowStem += '</tr>'; rowBranch += '</tr>'; rowTen += '</tr>';
    $('pillars-table').innerHTML = head + '<tbody>' + rowStem + rowBranch + rowTen + '</tbody>';
  }

  function renderChips() {
    var c = state.chart, inp = state.input;
    var chips = [];
    if (inp.cal === 'lunar' && c.lunar) {
      var lun = (c.lunar.leap ? t('leapWord') + ' ' : '') + c.lunar.m + (state.lang === 'ja' ? '月' : '/') + c.lunar.d;
      chips.push(t('resLunar') + ' · ' + lun + ' → ' + t('resSolar') + ' ' + fmtDate(c.solar.y, c.solar.m, c.solar.d));
    } else {
      chips.push(t('resSolar') + ' · ' + fmtDate(c.solar.y, c.solar.m, c.solar.d));
    }
    var hourText = I[state.lang].hourNames[c.timeKey] || t('resHourUnknown');
    chips.push(c.pillars.hour ? (t('resHourLabel') + ' · ' + hourText) : t('resHourUnknown'));
    $('res-chips').innerHTML = chips.map(function (x) { return '<li class="chip">' + esc(x) + '</li>'; }).join('');
  }

  function renderChartNotes() {
    var notes = state.chart.notes || [];
    var host = $('chart-notes');
    var out = [];
    notes.forEach(function (n) {
      if (n.code === 'no_leap') out.push(t('noteNoLeap', { y: n.y, m: n.m }));
      if (n.code === 'clamped') out.push(t('noteClamped', { y: n.y, m: n.m, maxD: n.maxD }));
    });
    if (!state.chart.pillars.hour) out.push(t('hourBlankNote'));
    if (out.length) { host.textContent = out.join(' '); host.hidden = false; } else { host.hidden = true; }
  }

  function renderDayMaster() {
    var dm = D.dayMasters[state.chart.dayMaster];
    var L = dm[state.lang];
    $('dm-seal').textContent = dm.hanja;
    $('dm-name').textContent = L.name;
    $('dm-title').textContent = L.title;
    $('dm-poetic').textContent = L.poetic;
    $('dm-desc').textContent = L.desc;
    $('dm-strengths').innerHTML = L.strengths.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    $('dm-cautions').innerHTML = L.cautions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  }

  function lackingElements() {
    var c = state.chart.ohaeng.counts;
    var out = [];
    for (var i = 0; i < 5; i++) if (c[i] === 0) out.push(D.elementOrder[i]);
    return out;
  }
  function weakestElement() {
    var c = state.chart.ohaeng.counts;
    var minV = 999, minI = 0;
    for (var i = 0; i < 5; i++) if (c[i] < minV) { minV = c[i]; minI = i; }
    return D.elementOrder[minI];
  }

  function renderElements() {
    var c = state.chart.ohaeng.counts, total = state.chart.ohaeng.total || 1;
    var host = $('el-bars');
    var html = '';
    for (var i = 0; i < 5; i++) {
      var key = D.elementOrder[i];
      var el = D.elements[key];
      var pct = Math.round(c[i] / total * 100);
      var w = c[i] > 0 ? Math.max(pct, 8) : 0;
      html += '<div class="bar-row" data-el="' + key + '" data-count="' + c[i] + '">' +
        '<span class="bar-h el-' + key + '">' + el.hanja + '</span>' +
        '<span class="bar-name">' + esc(elName(key)) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + w + '%;background:linear-gradient(90deg,' + el.color + ',' + el.color + 'b8)"></span></span>' +
        '<span class="bar-val">' + c[i] + ' · ' + pct + '%</span>' +
        '</div>';
    }
    host.innerHTML = html;

    var lacks = lackingElements();
    var verdict;
    if (lacks.length === 0) verdict = t('elAllPresent');
    else if (lacks.length === 1) verdict = t('elMissingOne', { el: elNameFull(lacks[0]) });
    else verdict = t('elMissingMany', { list: joinList(lacks.map(elNameFull)) });
    $('el-verdict').textContent = verdict;

    var maxI = 0, minI = 0;
    for (var k = 1; k < 5; k++) { if (c[k] > c[maxI]) maxI = k; if (c[k] < c[minI]) minI = k; }
    $('el-minmax').textContent = t('elStrongest') + ': ' + elName(D.elementOrder[maxI]) + ' (' + t('elOfTotal', { n: c[maxI], t: total }) + ') · ' +
      t('elWeakest') + ': ' + elName(D.elementOrder[minI]) + ' (' + t('elOfTotal', { n: c[minI], t: total }) + ')';
  }

  function render2027() {
    var dm = D.dayMasters[state.chart.dayMaster];
    var L = dm[state.lang];
    $('y-sub').textContent = t('y2027Sub', { hanja: E.STEMS[state.chart.dayMaster] });
    $('y-kw').textContent = L.kw;
    $('y-lines').innerHTML = L.preview.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
    var rel = E.branchInteraction(state.chart.pillars.day.branch, E.Y2027.branch);
    var relEl = $('y-rel');
    if (rel && D.relations[rel]) {
      relEl.textContent = D.relations[rel][state.lang];
      relEl.hidden = false;
    } else {
      relEl.hidden = true;
    }
  }

  function nameCandidates() {
    var lacks = lackingElements();
    if (lacks.length > 0) return { list: lacks, lacking: true };
    return { list: [weakestElement()], lacking: false };
  }

  function renderNames() {
    var cand = nameCandidates();
    if (cand.list.indexOf(state.nameEl) === -1) state.nameEl = cand.list[0];
    else if (!state.nameEl) state.nameEl = cand.list[0];
    var key = state.nameEl || cand.list[0];
    state.nameEl = key;

    $('name-sub').textContent = cand.lacking ? t('nameSubLacking', { el: elNameFull(key) }) : t('nameSubWeakest', { el: elNameFull(key) });

    var elCtrl = $('el-ctrl');
    var elSeg = $('el-seg');
    if (cand.list.length > 1) {
      elCtrl.hidden = false;
      elSeg.innerHTML = cand.list.map(function (k) {
        var on = k === key;
        return '<button type="button" class="seg-btn' + (on ? ' is-active' : '') + '" data-el="' + k + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '"><span class="dot" style="background:' + D.elements[k].color + '"></span>' + esc(elName(k)) + '</button>';
      }).join('');
    } else {
      elCtrl.hidden = true;
      elSeg.innerHTML = '';
    }

    var list = D.names[key][state.style];
    var html = '';
    list.forEach(function (n) {
      html += '<li class="name-item">' +
        '<div class="n-hangul" lang="ko">' + esc(n.ko) + '</div>' +
        '<div class="n-rom">' + esc(n.rom) + '</div>' +
        '<div class="n-hanja"><span>' + esc(state.lang === 'ja' ? '漢字' : 'Hanja') + '</span>' + esc(n.hanja) + '</div>' +
        '<p class="n-meaning">' + esc(n[state.lang]) + '</p>' +
        '</li>';
    });
    $('name-list').innerHTML = html;

    $('why-title').textContent = t('nameWhyTitle', { el: elName(key) });
    $('why-text').textContent = state.lang === 'en' ? D.elements[key].nameWhyEn : D.elements[key].nameWhyJa;

    document.querySelectorAll('#style-seg .seg-btn').forEach(function (b) {
      var on = b.getAttribute('data-style') === state.style;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function renderResult() {
    renderChips();
    renderPillars();
    renderChartNotes();
    renderDayMaster();
    renderElements();
    render2027();
    renderNames();
  }

  /* ---------------------------------------------------------------- share card */
  function buildShareText() {
    var c = state.chart;
    var L = state.lang;
    var dm = D.dayMasters[c.dayMaster][L];
    var p = c.pillars;
    var pillarStr = [p.year, p.month, p.day].map(function (x) { return E.STEMS[x.stem] + E.BRANCHES[x.branch]; }).join(' · ');
    if (p.hour) pillarStr += ' · ' + E.STEMS[p.hour.stem] + E.BRANCHES[p.hour.branch];
    var elParts = [];
    for (var i = 0; i < 5; i++) elParts.push(elName(D.elementOrder[i]) + ' ' + c.ohaeng.counts[i]);
    var names = D.names[state.nameEl][state.style];
    var n = names[0];
    var lines = [];
    lines.push(I[L].copyCardTitle);
    lines.push(pillarStr + (p.hour ? '' : '  (' + I[L].resHourUnknown + ')'));
    lines.push((L === 'ja' ? '日干' : 'Day Master') + ': ' + E.STEMS[c.dayMaster] + ' ' + dm.name + ' — ' + dm.title);
    lines.push((L === 'ja' ? '五行' : 'Five Elements') + ': ' + elParts.join(' · '));
    lines.push((L === 'ja' ? '2027年のテーマ' : '2027 theme') + ': ' + dm.kw);
    lines.push(I[L].copyCardName + ': ' + n.ko + ' (' + n.rom + ') ' + n.hanja);
    lines.push(I[L].copyCardLink + ' ' + SITE);
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------------------------------------------------------------- events */
  function setError(key) {
    var el = $('form-err');
    if (!key) { el.hidden = true; el.textContent = ''; return; }
    el.textContent = t(key);
    el.hidden = false;
  }

  function onCalc(ev) {
    if (ev) ev.preventDefault();
    setError(null);
    var y = parseInt($('f-year').value, 10);
    var m = parseInt($('f-month').value, 10);
    var d = parseInt($('f-day').value, 10);
    if (!y || !m || !d) { setError('errPickDate'); return; }
    var inp = { y: y, m: m, d: d, cal: state.cal, leap: state.cal === 'lunar' && $('f-leap').checked, time: $('f-hour').value || 'unknown' };
    var chart = E.buildChart(inp);
    if (!chart.ok) {
      var map = { invalid: 'errPickDate', invalid_date: 'errInvalidDate', range: 'errRange', lunar_range: 'errLunarRange', lunar_day: 'errLunarDay' };
      setError(map[chart.error] || 'errInvalidDate');
      return;
    }
    state.chart = chart;
    state.input = inp;
    state.nameEl = null;
    renderResult();
    var res = $('result');
    res.hidden = false;
    setTimeout(function () {
      try { res.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { res.scrollIntoView(); }
    }, 60);
  }

  function bind() {
    /* language */
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });

    /* calendar toggle */
    document.querySelectorAll('#cal-seg .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var cal = b.getAttribute('data-cal');
        if (state.cal === cal) return;
        state.cal = cal;
        document.querySelectorAll('#cal-seg .seg-btn').forEach(function (x) {
          var on = x.getAttribute('data-cal') === cal;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        $('leap-row').hidden = cal !== 'lunar';
        if (cal !== 'lunar') $('f-leap').checked = false;
        fillYearBounds();
        updateDays();
      });
    });
    $('f-year').addEventListener('change', updateDays);
    $('f-month').addEventListener('change', updateDays);
    $('f-leap').addEventListener('change', updateDays);

    /* form */
    $('reading').addEventListener('submit', onCalc);
    $('btn-again').addEventListener('click', function () {
      var f = $('reading');
      try { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { f.scrollIntoView(); }
      setTimeout(function () { $('f-year').focus(); }, 450);
    });

    /* style toggle */
    document.querySelectorAll('#style-seg .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.style = b.getAttribute('data-style');
        renderNames();
      });
    });
    /* element chips (delegated) */
    $('el-seg').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.seg-btn') : null;
      if (!b) return;
      state.nameEl = b.getAttribute('data-el');
      renderNames();
    });

    /* copy */
    $('btn-copy').addEventListener('click', function () {
      if (!state.chart) return;
      var text = buildShareText();
      copyText(text).then(function (ok) { showToast(ok ? t('copyDone') : t('copyFail')); });
    });

    /* reports modal */
    document.querySelectorAll('.rep-btn').forEach(function (b) {
      b.addEventListener('click', openModal);
    });
    $('modal-close').addEventListener('click', closeModal);
    $('modal').addEventListener('click', function (ev) {
      if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-close')) closeModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !$('modal').hidden) closeModal();
    });
  }

  /* ---------------------------------------------------------------- init */
  function initialLang() {
    try {
      var u = new URL(window.location.href);
      var q = (u.searchParams.get('lang') || '').toLowerCase();
      if (q === 'ja' || q === 'jp') return 'ja';
      if (q === 'en') return 'en';
    } catch (e) { /* ignore */ }
    var nav = (navigator.language || 'en').toLowerCase();
    return nav.indexOf('ja') === 0 ? 'ja' : 'en';
  }

  function init() {
    state.lang = initialLang();
    initSelects();
    applyStatic();
    bind();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
