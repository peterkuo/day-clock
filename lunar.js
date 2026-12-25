'use strict';

// Offline Chinese lunar calendar & 24 solar terms lookup table (2024-2035), ES2018-clean.
// No dependency on Intl chinese calendar (which is missing or inconsistent on older iPad/Android WebViews).
(function (root) {
  // [lunarYear, cnyMonth, cnyDay, leapMonth (0=none), month30Bitmask (bit 0 = first month)]
  var LUNAR_YEARS = [
    [2023, 1, 22, 2, 0x15b2],
    [2024, 2, 10, 0, 0x06d2],
    [2025, 1, 29, 6, 0x0ea5],
    [2026, 2, 17, 0, 0x0f25],
    [2027, 2, 7, 0, 0x064a],
    [2028, 1, 26, 5, 0x0c97],
    [2029, 2, 13, 0, 0x04ab],
    [2030, 2, 2, 0, 0x055b],
    [2031, 1, 23, 3, 0x0ad6],
    [2032, 2, 11, 0, 0x0b69],
    [2033, 1, 31, 11, 0x1752],
    [2034, 2, 19, 0, 0x0b52],
    [2035, 2, 8, 0, 0x0b25]
  ];

  // Compact 24 solar terms day-of-month table for 2024-2035 ('A'=1 .. 'X'=24, UTC+8).
  var SOLAR_TERM_DAYS = {
    2024: 'FTDSETDSETEUFVGVGVHWGVFU',
    2025: 'ETCRETDTEUEUGVGWGWHWGVGU',
    2026: 'ETDRETETEUEUGWGWGWHWGVGV',
    2027: 'ETDSFUETFUFUGWHWHWHWGVGV',
    2028: 'FTDSETDSETEUFVGVGVHWGVFU',
    2029: 'ETCRETDTEUEUGVGWGWHWGVGU',
    2030: 'ETDRETETEUEUGWGWGWHWGVGV',
    2031: 'ETDSFUETFUFUGWHWHWHWGVGV',
    2032: 'FTDSETDSETEUFVGVGVHWGVFU',
    2033: 'ETCRETDTEUEUGVGWGWHWGVGU',
    2034: 'ETDRETETEUEUGWGWGWHWGVGV',
    2035: 'ETDSFUETEUFUGWGWHWHWGVGV'
  };

  var TERMS_TW = [
    '小寒', '大寒', '立春', '雨水', '驚蟄', '春分',
    '清明', '穀雨', '立夏', '小滿', '芒種', '夏至',
    '小暑', '大暑', '立秋', '處暑', '白露', '秋分',
    '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
  ];
  var TERMS_CN = [
    '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
    '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
    '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
    '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
  ];
  var MONTHS_ZH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  var DAYS_ZH = [
    '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];
  var STEMS = '甲乙丙丁戊己庚辛壬癸';
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  var ZODIAC_TW = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
  var ZODIAC_CN = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

  function dayNumber(y, m, d) {
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function getSolarTerm(y, m, d) {
    var row = SOLAR_TERM_DAYS[y];
    if (!row) return null;
    var idx0 = (m - 1) * 2;
    if (row.charCodeAt(idx0) - 64 === d) {
      return { index: idx0, tw: TERMS_TW[idx0], cn: TERMS_CN[idx0] };
    }
    var idx1 = idx0 + 1;
    if (row.charCodeAt(idx1) - 64 === d) {
      return { index: idx1, tw: TERMS_TW[idx1], cn: TERMS_CN[idx1] };
    }
    return null;
  }

  function getLunarDate(y, m, d) {
    if (y < 2024 || y > 2035) return null;
    var target = dayNumber(y, m, d);
    var entry = null;
    for (var i = LUNAR_YEARS.length - 1; i >= 0; i--) {
      var cny = dayNumber(LUNAR_YEARS[i][0], LUNAR_YEARS[i][1], LUNAR_YEARS[i][2]);
      if (target >= cny) {
        entry = LUNAR_YEARS[i];
        target -= cny;
        break;
      }
    }
    if (!entry) return null;

    var lunarYear = entry[0];
    var leap = entry[3];
    var mask = entry[4];
    var totalMonths = leap > 0 ? 13 : 12;
    var lunarMonth = 1;
    var isLeap = false;
    var found = false;

    for (var idx = 0; idx < totalMonths; idx++) {
      var len = (mask & (1 << idx)) ? 30 : 29;
      if (target < len) {
        if (leap > 0) {
          if (idx === leap) {
            lunarMonth = leap;
            isLeap = true;
          } else if (idx > leap) {
            lunarMonth = idx;
          } else {
            lunarMonth = idx + 1;
          }
        } else {
          lunarMonth = idx + 1;
        }
        found = true;
        break;
      }
      target -= len;
    }
    if (!found) return null;

    var lunarDay = target + 1;
    var gzIdx = ((lunarYear - 1984) % 60 + 60) % 60;
    var ganZhi = STEMS.charAt(gzIdx % 10) + BRANCHES.charAt(gzIdx % 12);
    var zodiacIdx = gzIdx % 12;
    var term = getSolarTerm(y, m, d);

    return {
      lunarYear: lunarYear,
      lunarMonth: lunarMonth,
      isLeap: isLeap,
      lunarDay: lunarDay,
      monthTW: (isLeap ? '閏' : '') + MONTHS_ZH[lunarMonth - 1] + '月',
      monthCN: (isLeap ? '闰' : '') + MONTHS_ZH[lunarMonth - 1] + '月',
      dayLabel: DAYS_ZH[lunarDay - 1],
      ganZhi: ganZhi,
      zodiacTW: ZODIAC_TW.charAt(zodiacIdx),
      zodiacCN: ZODIAC_CN.charAt(zodiacIdx),
      isFirst: lunarDay === 1,
      isFifteenth: lunarDay === 15,
      solarTerm: term
    };
  }

  var api = { getLunarDate: getLunarDate, getSolarTerm: getSolarTerm };
  root.dayClockLunar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
