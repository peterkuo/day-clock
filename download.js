'use strict';

// Keep the blank file for this page even if a newer worker takes over mid-session.
var offlineLink = document.getElementById('offline');
if (offlineLink && offlineLink.href && 'caches' in window && navigator.serviceWorker && URL.createObjectURL) {
  navigator.serviceWorker.ready.then(function (reg) {
    var name = installedMode ? 'manual' : 'browser';
    return caches.match(offlineLink.href, {
      cacheName: 'webapp:' + reg.scope + ':' + name, ignoreSearch: true
    });
  }).then(function (response) {
    if (!response || !response.ok) return null;
    return response.blob();
  }).then(function (file) {
    if (!file) return;
    return file.text().then(function (text) {
      if (text.indexOf("const RELEASE = '" + RELEASE + "';") !== -1) {
        offlineLink.href = URL.createObjectURL(file);
      }
    });
  }).catch(function () {});
}

document.addEventListener('keydown', function (event) {
  if (event.defaultPrevented || event.altKey || event.shiftKey ||
      event.ctrlKey === event.metaKey || event.key.toLowerCase() !== 's') return;
  var link = document.getElementById('offline');
  if (!link || !event.cancelable) return;
  event.preventDefault();
  if (!event.repeat) link.click();
});
