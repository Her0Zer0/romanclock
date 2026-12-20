/* Roman calendar: Kalends / Nones / Ides dating, Latin names, ab urbe condita year. */
(function (root) {
  'use strict';

  var MONTHS = [
    { abbr: 'Ian.', abl: 'Ianuariis',  nom: 'Ianuarius',  en: 'January' },
    { abbr: 'Feb.', abl: 'Februariis', nom: 'Februarius', en: 'February' },
    { abbr: 'Mart.', abl: 'Martiis',   nom: 'Martius',    en: 'March' },
    { abbr: 'Apr.', abl: 'Aprilibus',  nom: 'Aprilis',    en: 'April' },
    { abbr: 'Mai.', abl: 'Maiis',      nom: 'Maius',      en: 'May' },
    { abbr: 'Iun.', abl: 'Iuniis',     nom: 'Iunius',     en: 'June' },
    { abbr: 'Iul.', abl: 'Iuliis',     nom: 'Iulius',     en: 'July' },
    { abbr: 'Aug.', abl: 'Augustis',   nom: 'Augustus',   en: 'August' },
    { abbr: 'Sept.', abl: 'Septembribus', nom: 'September', en: 'September' },
    { abbr: 'Oct.', abl: 'Octobribus', nom: 'October',    en: 'October' },
    { abbr: 'Nov.', abl: 'Novembribus', nom: 'November',  en: 'November' },
    { abbr: 'Dec.', abl: 'Decembribus', nom: 'December',  en: 'December' }
  ];

  var DAYS = [
    { la: 'dies Solis',    en: 'Sunday' },
    { la: 'dies Lunae',    en: 'Monday' },
    { la: 'dies Martis',   en: 'Tuesday' },
    { la: 'dies Mercurii', en: 'Wednesday' },
    { la: 'dies Iovis',    en: 'Thursday' },
    { la: 'dies Veneris',  en: 'Friday' },
    { la: 'dies Saturni',  en: 'Saturday' }
  ];

  // In these months the Nones fall on the 7th and the Ides on the 15th (otherwise 5th and 13th).
  var LONG_MONTHS = { 2: true, 4: true, 6: true, 9: true }; // Mar, May, Jul, Oct (0-based)

  function daysInMonth(year, month) { return new Date(year, month + 1, 0).getDate(); }

  /**
   * Roman date for a Gregorian y/m/d (month 0-based).
   * Returns { kind, count, marker, monthIndex, label, plain }
   *  kind: 'kalends' | 'nones' | 'ides' | 'pridie' | 'ante'
   *  count: the inclusive day count (1 = the marker itself, 2 = pridie, 3+ = a.d. N)
   *  marker: 'Kal.' | 'Non.' | 'Id.'
   */
  function romanDate(year, month, day, toRoman) {
    var nones = LONG_MONTHS[month] ? 7 : 5;
    var ides = LONG_MONTHS[month] ? 15 : 13;
    var target, marker, mIdx = month, count;

    if (day === 1) { target = 1; marker = 'Kal.'; count = 1; }
    else if (day === nones) { marker = 'Non.'; count = 1; }
    else if (day === ides) { marker = 'Id.'; count = 1; }
    else if (day < nones) { marker = 'Non.'; count = nones - day + 1; }
    else if (day < ides) { marker = 'Id.'; count = ides - day + 1; }
    else {
      marker = 'Kal.'; mIdx = (month + 1) % 12;
      count = daysInMonth(year, month) - day + 2;
    }

    var monthAbbr = MONTHS[mIdx].abbr;
    var kind, label, plain;
    var markerName = { 'Kal.': 'Kalends', 'Non.': 'Nones', 'Id.': 'Ides' }[marker];
    var monthEn = MONTHS[mIdx].en;

    if (count === 1) {
      kind = marker === 'Kal.' ? 'kalends' : marker === 'Non.' ? 'nones' : 'ides';
      label = marker + ' ' + monthAbbr;
      plain = 'The ' + markerName + ' of ' + monthEn;
      return { kind: kind, count: 1, marker: marker, monthIndex: mIdx, label: label, plain: plain, roman: null };
    }
    if (count === 2) {
      label = 'prid. ' + marker + ' ' + monthAbbr;
      plain = 'The day before the ' + markerName + ' of ' + monthEn;
      return { kind: 'pridie', count: 2, marker: marker, monthIndex: mIdx, label: label, plain: plain, roman: null };
    }
    var r = toRoman(count);
    label = 'a.d. ' + r + ' ' + marker + ' ' + monthAbbr;
    plain = count + ' days before the ' + markerName + ' of ' + monthEn + ' (counting both ends)';
    return { kind: 'ante', count: count, marker: marker, monthIndex: mIdx, label: label, plain: plain, roman: r };
  }

  /** Year ab urbe condita (Rome founded 753 BC). Year 1 AD = AUC 754. */
  function aucYear(year) { return year + 753; }

  function describe(date, toRoman) {
    var rd = romanDate(date.getFullYear(), date.getMonth(), date.getDate(), toRoman);
    return {
      day: DAYS[date.getDay()],
      date: rd,
      auc: aucYear(date.getFullYear()),
      aucRoman: toRoman(aucYear(date.getFullYear()))
    };
  }

  var api = { MONTHS: MONTHS, DAYS: DAYS, romanDate: romanDate, aucYear: aucYear, describe: describe, daysInMonth: daysInMonth };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RC = api;
})(typeof window !== 'undefined' ? window : globalThis);
