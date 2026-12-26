'use strict';

// Pure logic exported for Node tests and used by the browser UI (ES2018-clean).
var DAY_CLOCK_SCHEMA = 1;
var DEFAULT_SETTINGS = {
  schemaVersion: DAY_CLOCK_SCHEMA,
  dailyNote: '',
  dailyNoteDate: '',
  dailyNoteTodayOnly: true,
  weeklyNotes: ['', '', '', '', '', '', ''],
  showDefaultTip: true,
  themeMode: 'auto',
  dayStart: 6,
  nightStart: 19,
  hourFormat: 12,
  fontSize: 'large',
  showSeconds: false,
  showLunar: true
};

function cloneDefaults() {
  return {
    schemaVersion: DAY_CLOCK_SCHEMA,
    dailyNote: '',
    dailyNoteDate: '',
    dailyNoteTodayOnly: true,
    weeklyNotes: ['', '', '', '', '', '', ''],
    showDefaultTip: true,
    themeMode: 'auto',
    dayStart: 6,
    nightStart: 19,
    hourFormat: 12,
    fontSize: 'large',
    showSeconds: false,
    showLunar: true
  };
}

function getLocalDateKey(date) {
  var d = date || new Date();
  var y = d.getFullYear();
  var m = d.getMonth() + 1;
  var day = d.getDate();
  return String(y) + '-' + (m < 10 ? '0' + m : String(m)) + '-' + (day < 10 ? '0' + day : String(day));
}

function isDailyNoteExpired(settings, todayKey) {
  return Boolean(
    settings &&
    settings.dailyNoteTodayOnly !== false &&
    todayKey &&
    settings.dailyNoteDate &&
    settings.dailyNoteDate !== todayKey
  );
}

function restoreSettings(raw) {
  var def = cloneDefaults();
  if (!raw) return def;
  try {
    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return def;
    if (data.schemaVersion !== undefined && data.schemaVersion !== DAY_CLOCK_SCHEMA) return def;
    if (typeof data.dailyNote === 'string') def.dailyNote = data.dailyNote.slice(0, 160);
    if (typeof data.dailyNoteDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dailyNoteDate)) {
      def.dailyNoteDate = data.dailyNoteDate;
    }
    if (typeof data.dailyNoteTodayOnly === 'boolean') def.dailyNoteTodayOnly = data.dailyNoteTodayOnly;
    if (Array.isArray(data.weeklyNotes) && data.weeklyNotes.length === 7) {
      for (var i = 0; i < 7; i++) {
        if (typeof data.weeklyNotes[i] === 'string') def.weeklyNotes[i] = data.weeklyNotes[i].slice(0, 100);
      }
    }
    if (typeof data.showDefaultTip === 'boolean') def.showDefaultTip = data.showDefaultTip;
    if (data.themeMode === 'auto' || data.themeMode === 'day' || data.themeMode === 'night') {
      def.themeMode = data.themeMode;
    }
    if (Number.isInteger(data.dayStart) && data.dayStart >= 4 && data.dayStart <= 10) {
      def.dayStart = data.dayStart;
    }
    if (Number.isInteger(data.nightStart) && data.nightStart >= 16 && data.nightStart <= 23) {
      def.nightStart = data.nightStart;
    }
    if (data.hourFormat === 12 || data.hourFormat === 24) {
      def.hourFormat = data.hourFormat;
    }
    if (data.fontSize === 'standard' || data.fontSize === 'large' || data.fontSize === 'xlarge') {
      def.fontSize = data.fontSize;
    }
    if (typeof data.showSeconds === 'boolean') def.showSeconds = data.showSeconds;
    if (typeof data.showLunar === 'boolean') def.showLunar = data.showLunar;
    return def;
  } catch (e) {
    return cloneDefaults();
  }
}

function getTimePeriodKey(hour, minute) {
  var mins = hour * 60 + minute;
  if (mins >= 300 && mins < 480) return 'periodDawn';       // 05:00 - 07:59
  if (mins >= 480 && mins < 690) return 'periodMorning';    // 08:00 - 11:29
  if (mins >= 690 && mins < 810) return 'periodNoon';       // 11:30 - 13:29
  if (mins >= 810 && mins < 1050) return 'periodAfternoon'; // 13:30 - 17:29
  if (mins >= 1050 && mins < 1140) return 'periodEvening';  // 17:30 - 18:59
  if (mins >= 1140 && mins < 1380) return 'periodNight';    // 19:00 - 22:59
  return 'periodLateNight';                                 // 23:00 - 04:59
}

function resolveTheme(hour, settings) {
  if (settings.themeMode === 'day') return 'day';
  if (settings.themeMode === 'night') return 'night';
  var ds = settings.dayStart;
  var ns = settings.nightStart;
  if (ds < ns) return (hour >= ds && hour < ns) ? 'day' : 'night';
  return (hour >= ds || hour < ns) ? 'day' : 'night';
}

function formatClock(hour, minute, second, hourFormat) {
  var pad = function (n) { return n < 10 ? '0' + n : String(n); };
  var h = hour;
  if (hourFormat === 12) {
    h = hour % 12;
    if (h === 0) h = 12;
    return String(h) + ':' + pad(minute);
  }
  return pad(h) + ':' + pad(minute);
}

function resolveReminder(settings, dayOfWeek, t, todayKey) {
  var daily = isDailyNoteExpired(settings, todayKey) ? '' : (settings.dailyNote || '').trim();
  var weekly = (settings.weeklyNotes && settings.weeklyNotes[dayOfWeek] ? settings.weeklyNotes[dayOfWeek] : '').trim();
  if (daily && weekly) {
    return { visible: true, main: daily, sub: t['wd' + dayOfWeek] + '：' + weekly };
  }
  if (daily) return { visible: true, main: daily, sub: '' };
  if (weekly) return { visible: true, main: weekly, sub: t['wd' + dayOfWeek] };
  if (settings.showDefaultTip) return { visible: true, main: t.defaultTipText, sub: '' };
  return { visible: false, main: '', sub: '' };
}

if (typeof module !== 'undefined') {
  module.exports = {
    DAY_CLOCK_SCHEMA: DAY_CLOCK_SCHEMA,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    getLocalDateKey: getLocalDateKey,
    isDailyNoteExpired: isDailyNoteExpired,
    restoreSettings: restoreSettings,
    getTimePeriodKey: getTimePeriodKey,
    resolveTheme: resolveTheme,
    formatClock: formatClock,
    resolveReminder: resolveReminder
  };
}

function setRichText(node, text) {
  if (!text || text.indexOf('**') === -1) {
    node.textContent = text || '';
    return;
  }
  var parts = text.split(/(\*\*[^*]+\*\*)/g);
  while (node.firstChild) node.removeChild(node.firstChild);
  for (var i = 0; i < parts.length; i++) {
    var part = parts[i];
    if (!part) continue;
    if (part.indexOf('**') === 0 && part.lastIndexOf('**') === part.length - 2 && part.length > 4) {
      var strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      node.appendChild(strong);
    } else {
      node.appendChild(document.createTextNode(part));
    }
  }
}

if (typeof document !== 'undefined') {
  var el = function (id) { return document.getElementById(id); };
  var langKey = 'dayClock.language';
  var settingsKey = 'dayClock.settings.v1' + (location.protocol === 'file:' ? location.pathname : '');
  var language = el('language');
  var dialog = el('settingsDialog');
  var dialogBackdrop = el('dialogBackdrop');
  var errorBanner = el('errorBanner');
  var settingsDot = el('settingsDot');
  var holdRing = el('holdRing');
  var holdHint = el('holdHint');
  var shareStatus = el('shareStatus');
  var noteUndoBar = el('noteUndoBar');
  var undoNoteBtn = el('undoNoteBtn');
  var settings = restoreSettings(null);
  try { settings = restoreSettings(localStorage.getItem(settingsKey)); } catch (e) {}
  if (settings.dailyNote && settings.dailyNote.trim() && !settings.dailyNoteDate) {
    settings.dailyNoteDate = getLocalDateKey(new Date());
    try { localStorage.setItem(settingsKey, JSON.stringify(settings)); } catch (e) {}
  }

  function readQueryParam(name) {
    try {
      if (typeof URLSearchParams === 'function') {
        return new URLSearchParams(location.search).get(name);
      }
    } catch (e) {}
    var search = (location && location.search) ? location.search.slice(1) : '';
    if (!search) return null;
    var pairs = search.split('&');
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf('=');
      var key = eq === -1 ? pairs[i] : pairs[i].slice(0, eq);
      if (key === name) {
        try { return decodeURIComponent((eq === -1 ? '' : pairs[i].slice(eq + 1)).replace(/\+/g, ' ')); }
        catch (e) { return null; }
      }
    }
    return null;
  }

  var choice = matchLanguage(readQueryParam('lang'));
  if (!choice) {
    try { choice = matchLanguage(localStorage.getItem(langKey)); } catch (e) {}
  }

  var shareTimer;
  var holdHintTimer;
  var undoNoteTimer;
  var lastNoteSnapshot = null;
  var tickTimer;
  var wakeLock = null;
  var requestingWake = false;

  function showErrorEscape(err) {
    var msg = typeof err === 'string' ? err : (err && err.message ? err.message : '');
    if (!msg || msg === 'Script error.' || /ResizeObserver loop/i.test(msg)) return;
    if (!errorBanner) return;
    closeDialog();
    errorBanner.hidden = false;
  }

  var prevOnError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    if (typeof prevOnError === 'function') prevOnError(message, source, lineno, colno, error);
    if (source && location.protocol !== 'file:' && source.indexOf(location.origin) !== 0) return false;
    showErrorEscape(error || message);
    return false;
  };
  window.addEventListener('error', function (event) {
    if (event.filename && location.protocol !== 'file:' && event.filename.indexOf(location.origin) !== 0) return;
    if (event.error || event.message) showErrorEscape(event.error || event.message);
  });
  window.addEventListener('unhandledrejection', function (event) {
    if (event.reason) showErrorEscape(event.reason);
  });

  if (el('errorReload')) {
    el('errorReload').onclick = function () { location.assign(location.href); };
  }
  if (el('errorReset')) {
    el('errorReset').onclick = function () {
      try { localStorage.removeItem(settingsKey); } catch (e) {}
      try { localStorage.removeItem(langKey); } catch (e) {}
      location.assign(location.href);
    };
  }

  function clearUndoNote() {
    clearTimeout(undoNoteTimer);
    lastNoteSnapshot = null;
    if (noteUndoBar) noteUndoBar.hidden = true;
  }

  function showUndoNote(prevText, prevDate) {
    if (!noteUndoBar) return;
    clearTimeout(undoNoteTimer);
    lastNoteSnapshot = { text: prevText, date: prevDate };
    noteUndoBar.hidden = false;
    undoNoteTimer = setTimeout(clearUndoNote, 5000);
  }

  function openDialog() {
    if (!dialog) return;
    clearUndoNote();
    syncSettingsInputs();
    updateWakeLockStatus();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      if (dialogBackdrop) dialogBackdrop.hidden = false;
    }
  }

  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
      if (dialogBackdrop) dialogBackdrop.hidden = true;
    }
    clearShareStatus();
    clearUndoNote();
  }

  var closeBtn = el('close');
  if (closeBtn) {
    closeBtn.onclick = function (event) {
      if (typeof dialog.showModal !== 'function') {
        event.preventDefault();
        closeDialog();
      }
    };
  }
  var doneBtn = el('doneSettings');
  if (doneBtn) {
    doneBtn.onclick = closeDialog;
  }
  if (dialogBackdrop) {
    dialogBackdrop.onclick = closeDialog;
  }
  if (dialog) {
    dialog.addEventListener('close', function () {
      clearShareStatus();
      clearUndoNote();
      if (dialogBackdrop) dialogBackdrop.hidden = true;
    });
  }

  function saveSettings() {
    try {
      localStorage.setItem(settingsKey, JSON.stringify(settings));
    } catch (e) {}
    renderClock();
  }

  // Long-press 2000ms on top-right subtle dot to unlock family settings (zero misoperation).
  var HOLD_MS = 2000;
  var holdStart = 0;
  var holdTimer = null;
  var holdRaf = null;
  var holdTriggered = false;

  function showCornerWhisper() {
    var lang = document.documentElement.lang || 'en';
    var t = messages[lang] || messages.en;
    clearTimeout(holdHintTimer);
    holdHint.classList.remove('holding');
    holdHint.textContent = t.holdHint;
    holdHintTimer = setTimeout(function () {
      holdHint.textContent = '';
    }, 3000);
  }

  function updateHoldCountdown(elapsed) {
    var lang = document.documentElement.lang || 'en';
    var t = messages[lang] || messages.en;
    var remainSec = Math.max(1, Math.ceil((HOLD_MS - elapsed) / 1000));
    var tpl = t.holdUnlocking || 'Hold to unlock ({s}s)…';
    holdHint.classList.add('holding');
    holdHint.textContent = tpl.replace('{s}', String(remainSec));
  }

  function resetHoldVisual(keepHint) {
    clearTimeout(holdTimer);
    holdTimer = null;
    if (holdRaf) cancelAnimationFrame(holdRaf);
    holdRaf = null;
    holdStart = 0;
    settingsDot.classList.remove('holding');
    holdRing.style.strokeDashoffset = '88';
    holdHint.classList.remove('holding');
    if (!keepHint) {
      holdHint.textContent = '';
    }
  }

  function stepHoldVisual() {
    if (!holdStart) return;
    var elapsed = Date.now() - holdStart;
    var pct = Math.min(1, elapsed / HOLD_MS);
    holdRing.style.strokeDashoffset = String(88 * (1 - pct));
    updateHoldCountdown(elapsed);
    if (pct < 1) {
      holdRaf = requestAnimationFrame(stepHoldVisual);
    }
  }

  function beginHold(event) {
    if (event && event.button && event.button !== 0) return;
    if (holdStart) return;
    clearTimeout(holdHintTimer);
    holdTriggered = false;
    holdStart = Date.now();
    settingsDot.classList.add('holding');
    stepHoldVisual();
    holdTimer = setTimeout(function () {
      holdTriggered = true;
      resetHoldVisual(false);
      openDialog();
    }, HOLD_MS);
  }

  function endHold(fromClick) {
    var wasHolding = holdStart > 0;
    var fired = holdTriggered;
    resetHoldVisual(false);
    if (!fired && (wasHolding || fromClick)) {
      showCornerWhisper();
    }
    holdTriggered = false;
  }

  if (window.PointerEvent) {
    settingsDot.addEventListener('pointerdown', beginHold);
    settingsDot.addEventListener('pointerup', function () { endHold(false); });
    settingsDot.addEventListener('pointercancel', function () { resetHoldVisual(false); });
    settingsDot.addEventListener('pointerleave', function () { resetHoldVisual(false); });
  } else {
    settingsDot.addEventListener('touchstart', beginHold);
    settingsDot.addEventListener('touchend', function () { endHold(false); });
    settingsDot.addEventListener('touchcancel', function () { resetHoldVisual(false); });
    settingsDot.addEventListener('mousedown', beginHold);
    settingsDot.addEventListener('mouseup', function () { endHold(false); });
    settingsDot.addEventListener('mouseleave', function () { resetHoldVisual(false); });
  }
  settingsDot.onclick = function () {
    if (holdTriggered) {
      holdTriggered = false;
      return;
    }
    showCornerWhisper();
  };
  settingsDot.addEventListener('keydown', function (event) {
    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
      beginHold(null);
    }
  });
  settingsDot.addEventListener('keyup', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      endHold(false);
    }
  });

  window.addEventListener('keydown', function (event) {
    if (!event.defaultPrevented && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
        event.key === '?' && !/^(INPUT|TEXTAREA|SELECT)$/.test((event.target && event.target.tagName) || '')) {
      event.preventDefault();
      if (dialog.open) closeDialog();
      else openDialog();
    }
  });

  function clearShareStatus() {
    clearTimeout(shareTimer);
    if (!shareStatus) return;
    shareStatus.removeAttribute('data-kind');
    shareStatus.textContent = '';
  }

  var shareBtn = el('share');
  if (shareBtn) {
    shareBtn.onclick = function () {
      var code = document.documentElement.lang || 'en';
      var t = messages[code] || messages.en;
      var url = 'https://peterkuo.github.io/day-clock/' + (choice ? '?lang=' + encodeURIComponent(choice) : '');
      clearShareStatus();
      if (navigator.share) {
        try {
          navigator.share({ title: document.title, url: url }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            fallbackCopy(url, t);
          });
          return;
        } catch (e) {}
      }
      fallbackCopy(url, t);
    };
  }

  function fallbackCopy(url, t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(url).then(function () {
          shareStatus.dataset.kind = 'toast';
          shareStatus.textContent = t.shareCopied;
          shareTimer = setTimeout(clearShareStatus, 1800);
        }).catch(function () {
          showManualShare(url, t);
        });
        return;
      } catch (e) {}
    }
    showManualShare(url, t);
  }

  function showManualShare(url, t) {
    shareStatus.dataset.kind = 'manual';
    shareStatus.textContent = t.shareManual + ' ' + url;
  }

  // Wake Lock with graceful degradation on older tablets
  function updateWakeLockStatus() {
    var info = el('wakeLockInfo');
    if (!info) return;
    var lang = document.documentElement.lang || 'en';
    var t = messages[lang] || messages.en;
    var supported = Boolean(navigator.wakeLock && typeof navigator.wakeLock.request === 'function');
    info.textContent = supported ? t.wakeLockActive : t.wakeLockFallback;
  }

  function syncWakeLock() {
    if (!navigator.wakeLock || typeof navigator.wakeLock.request !== 'function' || requestingWake) return;
    if (document.hidden) {
      if (wakeLock) {
        var oldLock = wakeLock;
        wakeLock = null;
        try { oldLock.release().catch(function () {}); } catch (e) {}
      }
      return;
    }
    if (!wakeLock || wakeLock.released) {
      requestingWake = true;
      try {
        navigator.wakeLock.request('screen').then(function (lock) {
          wakeLock = lock;
          requestingWake = false;
          if (document.hidden && wakeLock) syncWakeLock();
        }).catch(function () {
          requestingWake = false;
        });
      } catch (e) {
        requestingWake = false;
      }
    }
  }

  var WEEK_IDS = ['wk0', 'wk1', 'wk2', 'wk3', 'wk4', 'wk5', 'wk6'];

  // Wire settings controls
  function syncSettingsInputs() {
    el('noteInput').value = settings.dailyNote;
    el('todayOnlyToggle').checked = settings.dailyNoteTodayOnly !== false;
    el('defaultTipToggle').checked = settings.showDefaultTip;
    for (var d = 0; d < 7; d++) {
      el(WEEK_IDS[d]).value = settings.weeklyNotes[d] || '';
    }
    el('themeMode').value = settings.themeMode;
    el('dayStart').value = String(settings.dayStart);
    el('nightStart').value = String(settings.nightStart);
    el('scheduleRow').hidden = settings.themeMode !== 'auto';
    el('hourFormat').value = String(settings.hourFormat);
    el('fontSize').value = settings.fontSize;
    el('showSeconds').checked = settings.showSeconds;
    el('showLunar').checked = settings.showLunar !== false;
  }

  el('noteInput').addEventListener('input', function () {
    clearUndoNote();
    settings.dailyNote = this.value.slice(0, 160);
    settings.dailyNoteDate = settings.dailyNote.trim() ? getLocalDateKey(new Date()) : '';
    saveSettings();
  });
  el('todayOnlyToggle').addEventListener('change', function () {
    settings.dailyNoteTodayOnly = this.checked;
    if (this.checked && settings.dailyNote.trim() && !settings.dailyNoteDate) {
      settings.dailyNoteDate = getLocalDateKey(new Date());
    }
    saveSettings();
  });
  el('defaultTipToggle').addEventListener('change', function () {
    settings.showDefaultTip = this.checked;
    saveSettings();
  });

  function applyNoteWithUndo(nextText) {
    var prevText = settings.dailyNote || '';
    var prevDate = settings.dailyNoteDate || '';
    if (prevText.trim() && prevText !== nextText) {
      showUndoNote(prevText, prevDate);
    } else {
      clearUndoNote();
    }
    settings.dailyNote = nextText;
    settings.dailyNoteDate = nextText.trim() ? getLocalDateKey(new Date()) : '';
    el('noteInput').value = settings.dailyNote;
    saveSettings();
  }

  function bindPreset(btnId, textKey) {
    el(btnId).onclick = function () {
      var t = messages[document.documentElement.lang] || messages.en;
      applyNoteWithUndo(t[textKey]);
    };
  }
  bindPreset('presetMed', 'presetMed');
  bindPreset('presetClinic', 'presetClinic');
  bindPreset('presetWarm', 'presetWarm');
  el('clearNoteBtn').onclick = function () {
    applyNoteWithUndo('');
  };
  if (undoNoteBtn) {
    undoNoteBtn.onclick = function () {
      if (!lastNoteSnapshot) return;
      settings.dailyNote = lastNoteSnapshot.text;
      settings.dailyNoteDate = lastNoteSnapshot.date;
      el('noteInput').value = settings.dailyNote;
      clearUndoNote();
      saveSettings();
    };
  }

  for (var w = 0; w < 7; w++) {
    (function (idx) {
      el(WEEK_IDS[idx]).addEventListener('input', function () {
        settings.weeklyNotes[idx] = this.value.slice(0, 100);
        saveSettings();
      });
    })(w);
  }

  el('themeMode').addEventListener('change', function () {
    settings.themeMode = this.value;
    el('scheduleRow').hidden = settings.themeMode !== 'auto';
    saveSettings();
  });
  el('dayStart').addEventListener('change', function () {
    settings.dayStart = Number(this.value) || 6;
    saveSettings();
  });
  el('nightStart').addEventListener('change', function () {
    settings.nightStart = Number(this.value) || 19;
    saveSettings();
  });
  el('hourFormat').addEventListener('change', function () {
    settings.hourFormat = Number(this.value) === 24 ? 24 : 12;
    saveSettings();
  });
  el('fontSize').addEventListener('change', function () {
    settings.fontSize = this.value;
    saveSettings();
  });
  el('showSeconds').addEventListener('change', function () {
    settings.showSeconds = this.checked;
    saveSettings();
  });
  el('showLunar').addEventListener('change', function () {
    settings.showLunar = this.checked;
    saveSettings();
  });

  // Language initialization
  el('version').textContent = RELEASE + ' · Beta';
  language.add(new Option('', 'auto'));
  var langEntries = Object.keys(messages);
  for (var li = 0; li < langEntries.length; li++) {
    var lCode = langEntries[li];
    language.add(new Option(messages[lCode].name, lCode));
  }

  function translate() {
    var code = choice || detectLanguage(navigator.languages, navigator.language);
    var t = messages[code] || messages.en;
    document.documentElement.lang = code;
    if (typeof updateInstallName === 'function') updateInstallName(code);
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    el('language').setAttribute('aria-label', t.language);
    el('settingsDot').setAttribute('aria-label', t.help);
    el('close').setAttribute('aria-label', t.close);
    el('moreApps').setAttribute('aria-label', t.moreAppsLabel);
    el('noteInput').placeholder = t.reminderPlaceholder;
    var nodes = document.querySelectorAll('[data-text]');
    for (var i = 0; i < nodes.length; i++) {
      setRichText(nodes[i], t[nodes[i].dataset.text]);
    }
    updateWakeLockStatus();
    renderClock();
  }

  language.onchange = function () {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langKey, choice);
      else localStorage.removeItem(langKey);
    } catch (e) {}
    if (location.protocol !== 'file:' && typeof history !== 'undefined' && history.replaceState) {
      var url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', function () {
    if (!choice) translate();
  });

  function updatePeriodIcon(periodKey) {
    var icon = el('periodIcon');
    if (!icon) return;
    if (periodKey === 'periodNight' || periodKey === 'periodLateNight') {
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    } else if (periodKey === 'periodDawn' || periodKey === 'periodEvening') {
      icon.innerHTML = '<path d="M12 3v3M5.6 7.6l2.1 2.1M18.4 7.6l-2.1 2.1M2 16h20M7 16a5 5 0 0 1 10 0"/>';
    } else {
      icon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>';
    }
  }

  function formatGregorianDate(now, code, t) {
    var y = now.getFullYear();
    var m = now.getMonth() + 1;
    var d = now.getDate();
    var wd = t['wd' + now.getDay()];
    if (code === 'zh-TW' || code === 'zh-CN') {
      return y + ' 年 ' + m + ' 月 ' + d + ' 日 · ' + wd;
    }
    if (code === 'ja') {
      return y + '年' + m + '月' + d + '日（' + wd + '）';
    }
    if (code === 'ko') {
      return y + '년 ' + m + '월 ' + d + '일 · ' + wd;
    }
    try {
      if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
        return new Intl.DateTimeFormat(code, {
          year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
        }).format(now);
      }
    } catch (e) {}
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d) + ' · ' + wd;
  }

  function renderLunar(now, code, t) {
    var lunarRow = el('lunarRow');
    var lunarText = el('lunarText');
    var badges = el('lunarBadges');
    while (badges.firstChild) badges.removeChild(badges.firstChild);
    if (settings.showLunar === false) {
      lunarRow.hidden = true;
      return;
    }
    var info = (typeof dayClockLunar !== 'undefined')
      ? dayClockLunar.getLunarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
      : null;

    if (!info) {
      lunarRow.hidden = true;
      return;
    }
    lunarRow.hidden = false;

    if (code === 'zh-TW') {
      lunarText.textContent = '農曆 ' + info.monthTW + info.dayLabel + ' · ' + info.ganZhi + '年（' + info.zodiacTW + '）';
    } else if (code === 'zh-CN') {
      lunarText.textContent = '农历 ' + info.monthCN + info.dayLabel + ' · ' + info.ganZhi + '年（' + info.zodiacCN + '）';
    } else {
      lunarText.textContent = t.lunarPrefix + ' ' + info.lunarMonth + '/' + info.lunarDay + (info.isLeap ? '*' : '');
    }

    if (info.isFirst) {
      var b1 = document.createElement('span');
      b1.className = 'lunar-badge';
      b1.textContent = t.lunarFirstBadge;
      badges.appendChild(b1);
    } else if (info.isFifteenth) {
      var b15 = document.createElement('span');
      b15.className = 'lunar-badge';
      b15.textContent = t.lunarFifteenthBadge;
      badges.appendChild(b15);
    }

    if (info.solarTerm) {
      var bt = document.createElement('span');
      bt.className = 'lunar-badge';
      if (code === 'zh-TW') bt.textContent = '節氣 · ' + info.solarTerm.tw;
      else if (code === 'zh-CN') bt.textContent = '节气 · ' + info.solarTerm.cn;
      else bt.textContent = t.solarTermPrefix + ' · ' + info.solarTerm.tw;
      badges.appendChild(bt);
    }
  }

  function renderClock() {
    clearTimeout(tickTimer);
    var now = new Date();
    var code = document.documentElement.lang || 'en';
    var t = messages[code] || messages.en;
    var h = now.getHours();
    var m = now.getMinutes();
    var s = now.getSeconds();

    var theme = resolveTheme(h, settings);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-size', settings.fontSize);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'night' ? '#11100e' : '#f5f3ec');

    var periodKey = getTimePeriodKey(h, m);
    el('periodLabel').textContent = t[periodKey];
    updatePeriodIcon(periodKey);

    el('clockTime').textContent = formatClock(h, m, s, settings.hourFormat);
    var secEl = el('clockSec');
    secEl.hidden = !settings.showSeconds;
    var digitsEl = secEl.parentNode;
    if (digitsEl && digitsEl.classList) {
      digitsEl.classList.toggle('has-seconds', Boolean(settings.showSeconds));
    }
    if (settings.showSeconds) {
      secEl.textContent = ':' + (s < 10 ? '0' + s : String(s));
    }

    el('dateMain').textContent = formatGregorianDate(now, code, t);
    renderLunar(now, code, t);

    var todayKey = getLocalDateKey(now);
    if (isDailyNoteExpired(settings, todayKey) && settings.dailyNote) {
      settings.dailyNote = '';
      settings.dailyNoteDate = '';
      try { localStorage.setItem(settingsKey, JSON.stringify(settings)); } catch (e) {}
      if (dialog && dialog.open && el('noteInput')) el('noteInput').value = '';
    }

    var rem = resolveReminder(settings, now.getDay(), t, todayKey);
    el('reminderCard').hidden = !rem.visible;
    if (rem.visible) {
      el('reminderText').textContent = rem.main;
      var subEl = el('reminderWeekly');
      subEl.hidden = !rem.sub;
      subEl.textContent = rem.sub;
    }

    if (!document.hidden) {
      var msWait = settings.showSeconds
        ? (1000 - now.getMilliseconds())
        : ((60 - s) * 1000 - now.getMilliseconds());
      tickTimer = setTimeout(renderClock, Math.max(100, msWait));
    }
  }

  document.addEventListener('visibilitychange', function () {
    renderClock();
    syncWakeLock();
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      try { settings = restoreSettings(localStorage.getItem(settingsKey)); } catch (e) {}
    }
    renderClock();
    syncWakeLock();
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== settingsKey) return;
    settings = restoreSettings(event.newValue);
    if (dialog && dialog.open) syncSettingsInputs();
    renderClock();
  });

  translate();
  syncWakeLock();
}
