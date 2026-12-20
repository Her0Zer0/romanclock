/* Horologium Romanum: UI wiring. Relies on RN (numerals), RC (calendar), RH (hours). */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var body = document.body;

  /* ---------- cities (fallback when geolocation is unavailable or declined) ---------- */
  var CITIES = [
    { n: 'Rome, Italy', lat: 41.90, lon: 12.50, tz: ['Europe/Rome'] },
    { n: 'London, UK', lat: 51.51, lon: -0.13, tz: ['Europe/London'] },
    { n: 'Paris, France', lat: 48.86, lon: 2.35, tz: ['Europe/Paris'] },
    { n: 'Berlin, Germany', lat: 52.52, lon: 13.40, tz: ['Europe/Berlin'] },
    { n: 'Athens, Greece', lat: 37.98, lon: 23.73, tz: ['Europe/Athens'] },
    { n: 'Cairo, Egypt', lat: 30.04, lon: 31.24, tz: ['Africa/Cairo'] },
    { n: 'Moscow, Russia', lat: 55.76, lon: 37.62, tz: ['Europe/Moscow'] },
    { n: 'Dubai, UAE', lat: 25.20, lon: 55.27, tz: ['Asia/Dubai'] },
    { n: 'Mumbai, India', lat: 19.08, lon: 72.88, tz: ['Asia/Kolkata', 'Asia/Calcutta'] },
    { n: 'Singapore', lat: 1.35, lon: 103.82, tz: ['Asia/Singapore'] },
    { n: 'Tokyo, Japan', lat: 35.68, lon: 139.69, tz: ['Asia/Tokyo'] },
    { n: 'Sydney, Australia', lat: -33.87, lon: 151.21, tz: ['Australia/Sydney'] },
    { n: 'Auckland, New Zealand', lat: -36.85, lon: 174.76, tz: ['Pacific/Auckland'] },
    { n: 'Honolulu, USA', lat: 21.31, lon: -157.86, tz: ['Pacific/Honolulu'] },
    { n: 'Anchorage, USA', lat: 61.22, lon: -149.90, tz: ['America/Anchorage'] },
    { n: 'Los Angeles, USA', lat: 34.05, lon: -118.24, tz: ['America/Los_Angeles'] },
    { n: 'Denver, USA', lat: 39.74, lon: -104.99, tz: ['America/Denver'] },
    { n: 'Chicago, USA', lat: 41.88, lon: -87.63, tz: ['America/Chicago'] },
    { n: 'New York, USA', lat: 40.71, lon: -74.01, tz: ['America/New_York'] },
    { n: 'Mexico City, Mexico', lat: 19.43, lon: -99.13, tz: ['America/Mexico_City'] },
    { n: 'Toronto, Canada', lat: 43.65, lon: -79.38, tz: ['America/Toronto'] },
    { n: 'S\u00e3o Paulo, Brazil', lat: -23.55, lon: -46.63, tz: ['America/Sao_Paulo'] },
    { n: 'Johannesburg, South Africa', lat: -26.20, lon: 28.05, tz: ['Africa/Johannesburg'] }
  ];

  function cityByName(name) {
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].n === name) return CITIES[i];
    return null;
  }

  // Best guess from the browser's timezone: exact match first, otherwise the city whose longitude fits the UTC offset.
  function guessCity() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].tz.indexOf(tz) !== -1) return CITIES[i];
    var wantLon = -new Date().getTimezoneOffset() / 60 * 15, best = CITIES[0], bd = 1e9;
    for (var j = 0; j < CITIES.length; j++) {
      var d = Math.abs(CITIES[j].lon - wantLon);
      if (d < bd) { bd = d; best = CITIES[j]; }
    }
    return best;
  }

  /* ---------- settings ---------- */
  var DEFAULTS = { mode: 'modern', h24: false, theme: 'auto', city: null, geo: null, geoAsked: false, wake: false };
  var S = (function () {
    var s = {}, k;
    for (k in DEFAULTS) s[k] = DEFAULTS[k];
    try {
      var saved = JSON.parse(localStorage.getItem('horologium') || '{}');
      for (k in saved) if (k in DEFAULTS) s[k] = saved[k];
    } catch (e) {}
    return s;
  })();
  function save() { try { localStorage.setItem('horologium', JSON.stringify(S)); } catch (e) {} }

  function currentLoc() {
    if (S.geo && typeof S.geo.lat === 'number' && typeof S.geo.lon === 'number') {
      return { lat: S.geo.lat, lon: S.geo.lon, label: 'your location', exact: true };
    }
    var c = (S.city && cityByName(S.city)) || guessCity();
    return { lat: c.lat, lon: c.lon, label: c.n, exact: false, guessed: !S.city };
  }

  /* ---------- helpers ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function setText(el, text) { if (el._t !== text) { el._t = text; el.textContent = text; } }
  function setHTML(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; } }
  function numBtn(roman) {
    return '<button type="button" class="num" data-roman="' + roman + '">' + roman + '</button>';
  }
  function fmtClock(d) {
    try { return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
    catch (e) { return d.getHours() + ':' + pad2(d.getMinutes()); }
  }

  /* ---------- tap-to-decode popover ---------- */
  var pop = $('pop'), popTimer = 0;
  function hidePop() { pop.hidden = true; clearTimeout(popTimer); }
  function showPop(target) {
    var txt = (target.getAttribute('data-roman') || target.textContent || '').trim();
    var html;
    if (txt === 'N') {
      html = '<b>N</b> = <span class="sum">0</span><br>Short for <i>nulla</i>, "nothing". Roman numerals had no symbol for zero.';
    } else {
      var parts = RN.breakdown(txt), value = RN.fromRoman(txt);
      if (!parts.length || value === null) { hidePop(); return; }
      var bits = parts.map(function (p) {
        var sub = p.sym.length === 2 ? ' <small>(' + p.sym[1] + ' \u2212 ' + p.sym[0] + ')</small>' : '';
        return '<b>' + p.sym + '</b> ' + p.val + sub;
      });
      html = '<b>' + txt + '</b> = <span class="sum">' + value + '</span>';
      if (parts.length > 1 || parts[0].sym.length === 2) html += '<br>' + bits.join(' + ');
    }
    pop.innerHTML = html;
    pop.hidden = false;
    var r = target.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var x = r.left + window.scrollX + r.width / 2 - pw / 2;
    x = Math.max(8, Math.min(x, document.documentElement.clientWidth - pw - 8));
    var y = r.bottom + window.scrollY + 10;
    if (r.bottom + ph + 20 > window.innerHeight) y = r.top + window.scrollY - ph - 10;
    pop.style.left = x + 'px';
    pop.style.top = Math.max(8, y) + 'px';
    clearTimeout(popTimer);
    popTimer = setTimeout(hidePop, 4500);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.num') : null;
    if (t) { showPop(t); return; }
    hidePop();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { hidePop(); closeMenu(); }
  });

  /* ---------- menu ---------- */
  var menu = $('menu'), btnMenu = $('btnMenu');
  function openMenu() { menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true'); }
  function closeMenu() { menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); }
  btnMenu.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden ? openMenu() : closeMenu(); });
  menu.addEventListener('click', function (e) { e.stopPropagation(); });
  document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });

  function syncMenu() {
    [].forEach.call(document.querySelectorAll('[data-h24]'), function (b) {
      b.setAttribute('aria-pressed', String((b.getAttribute('data-h24') === 'true') === S.h24));
    });
    [].forEach.call(document.querySelectorAll('[data-theme-pick]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-pick') === S.theme));
    });
    [].forEach.call(document.querySelectorAll('[data-mode-pick]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mode-pick') === S.mode));
    });
    var loc = currentLoc(), sel = $('citySel');
    sel.value = S.geo ? '__geo' : (S.city || '__guess');
    var note = loc.exact
      ? 'Using your location (rounded to about 1 km). It stays on this device.'
      : loc.guessed
        ? 'Using ' + loc.label + ', a guess from your time zone. Pick a city or allow location for exact times.'
        : 'Using ' + loc.label + '.';
    $('locNote').textContent = note;
  }

  function buildCitySelect() {
    var sel = $('citySel'), html = '';
    html += '<option value="__guess">Automatic (from time zone)</option>';
    html += '<option value="__geo" hidden>My location</option>';
    CITIES.forEach(function (c) { html += '<option value="' + c.n + '">' + c.n + '</option>'; });
    sel.innerHTML = html;
    sel.addEventListener('change', function () {
      var v = sel.value;
      if (v === '__guess') { S.city = null; S.geo = null; }
      else if (v === '__geo') { /* stays as is */ }
      else { S.city = v; S.geo = null; }
      save(); lastDateKey = ''; syncMenu(); drawArcStatic = ''; tick();
    });
  }

  document.querySelector('.seg[aria-label="Hour format"]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-h24]'); if (!b) return;
    S.h24 = b.getAttribute('data-h24') === 'true'; save(); syncMenu(); tick();
  });
  document.querySelector('.seg[aria-label="Theme"]').addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme-pick]'); if (!b) return;
    S.theme = b.getAttribute('data-theme-pick'); save(); syncMenu(); tick();
  });

  /* ---------- geolocation ---------- */
  function requestGeo(userInitiated) {
    if (!navigator.geolocation) { if (userInitiated) $('locNote').textContent = 'This browser can\u2019t share a location. Pick a city instead.'; return; }
    S.geoAsked = true; save();
    navigator.geolocation.getCurrentPosition(function (p) {
      S.geo = { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 };
      S.city = null; save(); syncMenu(); drawArcStatic = ''; tick();
    }, function () {
      if (userInitiated) $('locNote').textContent = 'Location wasn\u2019t shared, so I\u2019m keeping ' + currentLoc().label + '. You can pick a city above.';
      else syncMenu();
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 3600000 });
  }
  $('btnGeo').addEventListener('click', function () { requestGeo(true); });

  /* ---------- mode switch ---------- */
  function setMode(m) {
    S.mode = m; save();
    $('modern').hidden = m !== 'modern';
    $('roman').hidden = m !== 'roman';
    body.setAttribute('data-mode', m);
    syncMenu();
    if (m === 'roman' && !S.geo && !S.city && !S.geoAsked) requestGeo(false); // one polite ask the first time
    tick();
  }
  document.querySelector('.modes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode-pick]'); if (b) setMode(b.getAttribute('data-mode-pick'));
  });

  /* ---------- fullscreen ---------- */
  var btnFull = $('btnFull');
  if (document.fullscreenEnabled) {
    btnFull.hidden = false;
    btnFull.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(function () {});
    });
  }

  /* ---------- wake lock ---------- */
  var wakeLock = null;
  function applyWake() {
    if (!('wakeLock' in navigator)) return;
    if (S.wake && !wakeLock) {
      navigator.wakeLock.request('screen').then(function (l) {
        wakeLock = l; l.addEventListener('release', function () { wakeLock = null; });
      }).catch(function () {});
    } else if (!S.wake && wakeLock) { wakeLock.release(); wakeLock = null; }
  }
  if ('wakeLock' in navigator) {
    $('wakeRow').hidden = false;
    $('wakeChk').checked = !!S.wake;
    $('wakeChk').addEventListener('change', function () { S.wake = this.checked; save(); applyWake(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') applyWake(); });
    applyWake();
  }

  /* ---------- install ---------- */
  var deferredInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferredInstall = e; $('installRow').hidden = false;
  });
  $('btnInstall').addEventListener('click', function () {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.then(function () { deferredInstall = null; $('installRow').hidden = true; });
  });
  window.addEventListener('appinstalled', function () { $('installRow').hidden = true; });

  /* ---------- help ---------- */
  var help = $('help');
  $('btnHelp').addEventListener('click', function () {
    closeMenu();
    if (typeof help.showModal === 'function') help.showModal(); else help.setAttribute('open', '');
    tick();
  });
  help.addEventListener('click', function (e) { if (e.target === help) help.close(); });

  /* ---------- date block ---------- */
  var lastDateKey = '';
  function updateDate(now) {
    var key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    if (key === lastDateKey) return;
    lastDateKey = key;
    var info = RC.describe(now, RN.toRoman), rd = info.date;
    $('dies').innerHTML = info.day.la + ' <small>\u00b7 ' + info.day.en + '</small>';
    var label = rd.label;
    if (rd.roman) label = label.replace(rd.roman, '</span>' + numBtn(rd.roman) + '<span>');
    $('rdate').innerHTML = '<span>' + label + '</span>';
    $('rplain').textContent = rd.plain;
    $('auc').innerHTML = 'anno ab urbe condita ' + numBtn(info.aucRoman) + ' <small>\u00b7 ' + now.getFullYear() + ' AD</small>';
  }

  /* ---------- Roman-hours arc ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var arc = $('arc');
  var CX = 200, CY = 192, R = 150, drawArcStatic = '';
  var mk = {}; // marker parts
  function el(name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pt(f, r) {
    var th = Math.PI * (1 - f);
    return { x: CX + r * Math.cos(th), y: CY - r * Math.sin(th) };
  }
  function buildArc(rh) {
    arc.innerHTML = '';
    var a = pt(0, R), b = pt(1, R);
    el('line', { 'class': 'horizon', x1: 20, y1: CY, x2: 380, y2: CY }, arc);
    el('path', { 'class': 'arc-line', d: 'M' + a.x + ',' + a.y + ' A' + R + ',' + R + ' 0 0 1 ' + b.x + ',' + b.y }, arc);
    mk.done = el('path', { 'class': 'arc-done', d: '' }, arc);
    for (var i = 0; i <= 12; i++) {
      var p1 = pt(i / 12, R - 7), p2 = pt(i / 12, R + 7);
      el('line', { 'class': 'tick', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y }, arc);
    }
    mk.nums = [];
    for (var h = 1; h <= 12; h++) {
      var q = pt((h - 0.5) / 12, R + 25);
      var t = el('text', { 'class': 'hnum', x: q.x, y: q.y }, arc);
      t.textContent = RN.toRoman(h);
      mk.nums.push(t);
    }
    mk.sun = el('g', {}, arc);
    if (rh.isDay) {
      for (var r = 0; r < 8; r++) {
        var ang = r * Math.PI / 4;
        el('line', { 'class': 'sun-ray', x1: Math.cos(ang) * 12, y1: Math.sin(ang) * 12, x2: Math.cos(ang) * 17, y2: Math.sin(ang) * 17 }, mk.sun);
      }
      el('circle', { 'class': 'sun-core', r: 8.5 }, mk.sun);
    } else {
      var defs = el('defs', {}, mk.sun);
      var mask = el('mask', { id: 'moonMask', maskUnits: 'userSpaceOnUse', x: -14, y: -14, width: 28, height: 28 }, defs);
      el('rect', { x: -14, y: -14, width: 28, height: 28, fill: '#fff' }, mask);
      el('circle', { r: 8.5, cx: 5, cy: -3, fill: '#000' }, mask);
      el('circle', { 'class': 'moon-body', r: 10, mask: 'url(#moonMask)' }, mk.sun);
    }
    mk.tl = el('text', { 'class': 'tlabel', x: a.x, y: CY + 20 }, arc);
    mk.tr = el('text', { 'class': 'tlabel', x: b.x, y: CY + 20 }, arc);
    mk.phase = el('text', { 'class': 'phase', x: CX, y: CY + 24 }, arc);
  }
  var lastMarkNow = -1;
  function updateArc(rh) {
    var sig = (rh.isDay ? 'd' : 'n') + rh.start.getTime();
    if (drawArcStatic !== sig) {
      drawArcStatic = sig; buildArc(rh); lastMarkNow = -1;
      var l = rh.isDay ? 'ortus ' : 'occasus ', rr = rh.isDay ? 'occasus ' : 'ortus ';
      mk.tl.textContent = l + fmtClock(rh.start);
      mk.tr.textContent = rr + fmtClock(rh.end);
      mk.phase.textContent = rh.isDay ? 'dies' : 'nox';
    }
    var f = Math.max(0, Math.min(1, rh.fraction)), p = pt(f, R);
    mk.sun.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ')');
    var s = pt(0, R), big = f > 0.5 ? 1 : 0;
    mk.done.setAttribute('d', f <= 0.001 ? '' : 'M' + s.x + ',' + s.y + ' A' + R + ',' + R + ' 0 ' + big + ' 1 ' + p.x.toFixed(2) + ',' + p.y.toFixed(2));
    if (lastMarkNow !== rh.hour) {
      lastMarkNow = rh.hour;
      mk.nums.forEach(function (n, i) { n.setAttribute('class', 'hnum' + (i + 1 === rh.hour ? ' now' : '')); });
    }
  }

  /* ---------- theme ---------- */
  var themeColors = { marble: '#ebe5d6', pompeii: '#3a0f14', night: '#0b0f2e' };
  function pickTheme(now, rh) {
    if (S.theme !== 'auto') return S.theme;
    if (!rh) return 'marble';
    if (rh.polar) return rh.polar === 'day' ? 'marble' : 'night';
    var t = now.getTime(), w = 40 * 60000;
    if (Math.abs(t - rh.sunrise.getTime()) <= w || Math.abs(t - rh.sunset.getTime()) <= w) return 'pompeii';
    return rh.isDay ? 'marble' : 'night';
  }
  function applyTheme(name) {
    if (body.getAttribute('data-theme') === name) return;
    body.setAttribute('data-theme', name);
    $('themeColor').setAttribute('content', themeColors[name]);
  }

  /* ---------- main tick ---------- */
  function tick() {
    var now = new Date(), loc = currentLoc();
    var h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();

    var shownH = S.h24 ? h : (h % 12 || 12);
    setText($('hr'), RN.toRoman(shownH));
    setText($('mm'), RN.toRoman(m));
    setText($('ss'), RN.toRoman(s));
    setText($('ampm'), S.h24 ? '\u00a0' : (h < 12 ? 'ante meridiem' : 'post meridiem'));

    updateDate(now);

    // Sun data is needed for the Roman-hours view and for the auto theme.
    var rh = null;
    if (S.mode === 'roman' || S.theme === 'auto') rh = RH.romanHour(now, loc.lat, loc.lon);
    applyTheme(pickTheme(now, rh));

    if (S.mode === 'roman' && rh) {
      if (rh.polar) {
        setText($('rHora'), 'N'); setText($('rPars'), 'N');
        arc.innerHTML = ''; drawArcStatic = '';
        setText($('horaLine'), rh.polar === 'day' ? 'sol non occidit' : 'sol non oritur');
        setText($('horaSub'), rh.polar === 'day' ? 'The sun doesn\u2019t set at this latitude today, so there are no Roman hours.' : 'The sun doesn\u2019t rise at this latitude today, so there are no Roman hours.');
      } else {
        setText($('rHora'), RN.toRoman(rh.hour));
        setText($('rPars'), RN.toRoman(rh.part));
        updateArc(rh);
        setText($('horaLine'), 'hora ' + rh.name + (rh.isDay ? ' diei' : ' noctis') + (rh.watch ? ' \u00b7 vigilia ' + rh.watch : ''));
        setText($('horaSub'), 'This ' + (rh.isDay ? 'daytime' : 'night') + ' hour lasts ' + Math.round(rh.hourMinutes) + ' minutes \u00b7 ' + loc.label);
      }
    }

    if (help.open) {
      var hh = RN.toRoman(shownH), mm = RN.toRoman(m), ss = RN.toRoman(s);
      setText($('liveRoman'), hh + ' : ' + mm + ' : ' + ss);
      setText($('liveArabic'), shownH + ' : ' + pad2(m) + ' : ' + pad2(s));
    }
  }

  /* ---------- boot ---------- */
  buildCitySelect();
  syncMenu();
  $('modern').hidden = S.mode !== 'modern';
  $('roman').hidden = S.mode !== 'roman';
  body.setAttribute('data-mode', S.mode);
  tick();
  setInterval(tick, 250);

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
