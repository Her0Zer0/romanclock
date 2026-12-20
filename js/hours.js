/* Roman hours (horae): daylight and night are each split into 12 equal "hours" that change length with the seasons. */
(function (root) {
  'use strict';

  var RAD = Math.PI / 180;

  function dayOfYear(d) {
    var start = Date.UTC(d.getUTCFullYear(), 0, 0);
    return Math.floor((d.getTime() - start) / 86400000);
  }

  /**
   * Sunrise/sunset (NOAA general solar position algorithm).
   * `ref` is any Date on the wanted local day; the local calendar date of `ref` is used.
   * Returns { sunrise: Date, sunset: Date } or { polar: 'day'|'night' } near the poles.
   */
  function sunTimes(ref, lat, lon) {
    var y = ref.getFullYear(), m = ref.getMonth(), d = ref.getDate();
    // Work from local noon to keep the right calendar day regardless of offset.
    var noonLocal = new Date(y, m, d, 12, 0, 0);
    var n = dayOfYear(new Date(Date.UTC(y, m, d)));
    var gamma = (2 * Math.PI / 365) * (n - 1 + (12 - 12) / 24);

    var eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
    var decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
      - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
      - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);

    var zenith = 90.833 * RAD; // official sunrise/sunset, includes refraction and solar radius
    var cosH = (Math.cos(zenith) / (Math.cos(lat * RAD) * Math.cos(decl))) - Math.tan(lat * RAD) * Math.tan(decl);
    if (cosH > 1) return { polar: 'night' };
    if (cosH < -1) return { polar: 'day' };
    var ha = Math.acos(cosH) / RAD; // degrees

    // Minutes after 00:00 UTC of that calendar date
    var riseMin = 720 - 4 * (lon + ha) - eqtime;
    var setMin = 720 - 4 * (lon - ha) - eqtime;
    var base = Date.UTC(y, m, d);
    var sunrise = new Date(base + riseMin * 60000);
    var sunset = new Date(base + setMin * 60000);

    // Longitudes far from the timezone can push the UTC-based result onto the neighbouring day; realign to the local day.
    var shift = Math.round((noonLocal.getTime() - (sunrise.getTime() + sunset.getTime()) / 2) / 86400000);
    if (shift !== 0) {
      sunrise = new Date(sunrise.getTime() + shift * 86400000);
      sunset = new Date(sunset.getTime() + shift * 86400000);
    }
    return { sunrise: sunrise, sunset: sunset };
  }

  var ORD = ['prima', 'secunda', 'tertia', 'quarta', 'quinta', 'sexta', 'septima', 'octava', 'nona', 'decima', 'undecima', 'duodecima'];
  var WATCH = ['prima', 'secunda', 'tertia', 'quarta'];

  function offsetDay(d, k) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12, 0, 0); }

  /**
   * Which Roman hour is it at `now`?
   * Returns { isDay, hour (1-12), part (0..59), fraction (0..1 through the whole day/night), hourFraction (0..1 within the hour),
   *           hourMinutes (length of this hour in minutes), start, end, sunrise, sunset, watch (night only) }
   * or { polar } when the sun never rises/sets today.
   */
  function romanHour(now, lat, lon) {
    var today = sunTimes(now, lat, lon);
    if (today.polar) return { polar: today.polar };
    var t = now.getTime(), start, end, isDay;

    if (t >= today.sunrise.getTime() && t < today.sunset.getTime()) {
      isDay = true; start = today.sunrise; end = today.sunset;
    } else if (t >= today.sunset.getTime()) {
      var tomorrow = sunTimes(offsetDay(now, 1), lat, lon);
      if (tomorrow.polar) return { polar: tomorrow.polar };
      isDay = false; start = today.sunset; end = tomorrow.sunrise;
    } else {
      var yesterday = sunTimes(offsetDay(now, -1), lat, lon);
      if (yesterday.polar) return { polar: yesterday.polar };
      isDay = false; start = yesterday.sunset; end = today.sunrise;
    }

    var span = end.getTime() - start.getTime();
    var fraction = (t - start.getTime()) / span;
    var f12 = fraction * 12;
    var hour = Math.min(12, Math.floor(f12) + 1);
    var hourFraction = f12 - Math.floor(f12);
    if (hour === 12 && f12 >= 12) hourFraction = 1;
    var part = Math.min(59, Math.floor(hourFraction * 60));

    return {
      isDay: isDay, hour: hour, part: part, fraction: fraction, hourFraction: hourFraction,
      hourMinutes: span / 12 / 60000, start: start, end: end,
      sunrise: today.sunrise, sunset: today.sunset,
      name: ORD[hour - 1],
      watch: isDay ? null : WATCH[Math.floor((hour - 1) / 3)]
    };
  }

  var api = { sunTimes: sunTimes, romanHour: romanHour, ORD: ORD, WATCH: WATCH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RH = api;
})(typeof window !== 'undefined' ? window : globalThis);
