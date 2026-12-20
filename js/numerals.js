/* Roman numeral helpers. Classic script (no modules) so index.html also works from file://. */
(function (root) {
  'use strict';

  var TABLE = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];

  var SYMBOLS = [
    { sym: 'I', val: 1 }, { sym: 'V', val: 5 }, { sym: 'X', val: 10 },
    { sym: 'L', val: 50 }, { sym: 'C', val: 100 }, { sym: 'D', val: 500 },
    { sym: 'M', val: 1000 }
  ];

  /** 0 -> "N" (nulla), 1..3999 -> standard numeral. Anything else -> String(n). */
  function toRoman(n) {
    n = Math.floor(n);
    if (n === 0) return 'N';
    if (n < 0 || n > 3999) return String(n);
    var out = '';
    for (var i = 0; i < TABLE.length; i++) {
      while (n >= TABLE[i][0]) { out += TABLE[i][1]; n -= TABLE[i][0]; }
    }
    return out;
  }

  /** Parse a numeral back to a number. Returns null if it isn't a canonical numeral. */
  function fromRoman(s) {
    s = String(s).trim().toUpperCase();
    if (s === 'N') return 0;
    if (!/^[IVXLCDM]+$/.test(s)) return null;
    var total = 0, i = 0;
    while (i < s.length) {
      var two = s.substr(i, 2), hit = false;
      for (var k = 0; k < TABLE.length; k++) {
        if (TABLE[k][1] === two && two.length === 2) { total += TABLE[k][0]; i += 2; hit = true; break; }
      }
      if (hit) continue;
      for (var j = 0; j < SYMBOLS.length; j++) {
        if (SYMBOLS[j].sym === s[i]) { total += SYMBOLS[j].val; break; }
      }
      i += 1;
    }
    return toRoman(total) === s ? total : null;
  }

  /** Split a numeral into its additive parts: "XLIV" -> [{sym:"XL",val:40},{sym:"IV",val:4}] */
  function breakdown(s) {
    s = String(s).trim().toUpperCase();
    if (s === 'N') return [{ sym: 'N', val: 0 }];
    var parts = [], i = 0;
    while (i < s.length) {
      var two = s.substr(i, 2), val = null;
      for (var k = 0; k < TABLE.length; k++) {
        if (TABLE[k][1] === two && two.length === 2) { val = TABLE[k][0]; break; }
      }
      if (val !== null) { parts.push({ sym: two, val: val }); i += 2; continue; }
      for (var j = 0; j < SYMBOLS.length; j++) {
        if (SYMBOLS[j].sym === s[i]) { parts.push({ sym: s[i], val: SYMBOLS[j].val }); break; }
      }
      i += 1;
    }
    return parts;
  }

  var api = { toRoman: toRoman, fromRoman: fromRoman, breakdown: breakdown, SYMBOLS: SYMBOLS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RN = api;
})(typeof window !== 'undefined' ? window : globalThis);
