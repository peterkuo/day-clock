'use strict';

// Only an explicit language URL gets its own canonical link.
var canonical = document.querySelector('link[rel="canonical"]');
var initialParams = null;
try {
  if (typeof URLSearchParams === 'function') initialParams = new URLSearchParams(location.search);
} catch (e) {}
var fromDirectory = Boolean(initialParams && initialParams.get('from') === 'webApps');
var requested = matchLanguage(initialParams ? initialParams.get('lang') : null);
if (fromDirectory && location.protocol !== 'file:' && typeof history !== 'undefined' && history.replaceState) {
  var cleanUrl = new URL(location.href);
  cleanUrl.searchParams.delete('from');
  cleanUrl.searchParams.delete('__launch');
  history.replaceState(history.state, '', cleanUrl.href);
}
if (requested && canonical) {
  var home = canonical.href;
  canonical.href = home + '?lang=' + requested;
  document.getElementById('language').addEventListener('change', function () {
    canonical.href = home;
  });
}

function canApplyUpdate() {
  var dlg = document.querySelector('dialog');
  return Boolean(dlg && dlg.open);
}

var installedMode = !fromDirectory && (navigator.standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches));
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  var button = document.getElementById('update');
  var status = document.getElementById('updateStatus');
  var workers = navigator.serviceWorker;
  workers.register('./sw.js', { updateViaCache: 'none' })
    .catch(function (error) { console.warn('Offline cache unavailable', error); });

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  if (!workers.controller) {
    workers.ready.then(function (reg) {
      if (reg && reg.active) reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser');
    }).catch(function () {});
  }
  var hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    var text = messages[document.documentElement.lang].updates;
    if (typeof setRichText === 'function') setRichText(hint, text);
    else hint.textContent = text;
  }
  button.hidden = !installedMode;
  button.onclick = function () {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    var channel = new MessageChannel();
    var timer;
    return new Promise(function (resolve, reject) {
      timer = setTimeout(reject, 30000);
      channel.port1.onmessage = function (event) { resolve(event.data); };
      workers.ready.then(function (reg) {
        reg.active.postMessage('check-and-update', [channel.port2]);
      }).catch(reject);
    }).then(function (version) {
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) {
        report('latest');
      } else {
        report('updated');
        if (document.visibilityState === 'visible' && canApplyUpdate()) location.reload();
      }
    }).catch(function () {
      report('updateFailed');
    }).then(function () {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    });
  };
}

// Count public page visits only. Keep URL parameters and application data private.
(function () {
  var path = '/day-clock/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    var endpoint = 'https://taione.goatcounter.com/count?p=' + path +
      '&t=day-clock&rnd=' + Math.random().toString(36).slice(2);
    fetch(endpoint, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store'
    }).catch(function () {}); // A blocked counter must not affect the tool.
  }
  document.addEventListener('visibilitychange', countVisit);
  countVisit();
})();
// End page count.

(function () {
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== '/day-clock/' && location.pathname !== '/day-clock/index.html')) return;
  var labels = {
    en: 'Online page views only', 'zh-TW': '只統計線上頁面瀏覽', 'zh-CN': '仅统计在线页面浏览',
    ja: 'オンラインのページ閲覧のみ', ko: '온라인 페이지 조회만 집계',
    es: 'Solo visitas en línea', pt: 'Apenas visitas online', fr: 'Consultations en ligne uniquement',
    de: 'Nur Online-Seitenaufrufe', it: 'Solo visualizzazioni online', ru: 'Только просмотры онлайн',
    tr: 'Yalnızca çevrimiçi sayfa görüntülemeleri', ar: 'مشاهدات الصفحة عبر الإنترنت فقط',
    hi: 'केवल ऑनलाइन पेज व्यू', bn: 'শুধু অনলাইন পৃষ্ঠা দর্শন',
    id: 'Hanya kunjungan halaman daring', vi: 'Chỉ đếm lượt xem trực tuyến', th: 'นับเฉพาะการเข้าชมหน้าออนไลน์'
  };
  function notice() {
    var statusEl = document.getElementById('updateStatus');
    if (!statusEl) return;
    var note = document.createElement('small');
    note.dir = 'auto';
    note.style.display = 'block';
    note.style.overflowWrap = 'anywhere';
    function translateNotice() {
      var lang = document.documentElement.lang.replace(/^zh-Hant.*$/, 'zh-TW').replace(/^zh-Hans.*$/, 'zh-CN');
      note.textContent = (labels[lang] || labels.en) + ' · GoatCounter';
    }
    translateNotice();
    statusEl.after(note);
    new MutationObserver(translateNotice).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice, { once: true });
  else notice();
})();
