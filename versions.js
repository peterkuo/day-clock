'use strict';

// Only fetch the list on demand. Each archived HTML is independent of the app cache.
(function () {
  var panel = document.getElementById('versions');
  var list = document.getElementById('pastVersions');
  var notice = document.getElementById('versionNotice');
  var more = document.getElementById('allVersions');
  var recent = 3;
  var rows = [];
  var state = '';
  var expanded = false;
  var number = function (version) { return Number(version.slice(1)); };
  var make = function (tag, text) {
    var node = document.createElement(tag);
    node.textContent = text;
    return node;
  };

  function render() {
    var lang = document.documentElement.lang;
    var words = messages[lang];
    notice.textContent = state ? words[state] : '';
    notice.hidden = !state;
    more.hidden = rows.length <= recent || expanded;
    while (list.firstChild) list.removeChild(list.firstChild);
    var limit = expanded ? rows.length : Math.min(rows.length, recent);
    for (var i = 0; i < limit; i++) {
      var item = rows[i];
      var row = document.createElement('li');
      var meta = document.createElement('div');
      var stamp = make('time', item.date);
      stamp.dateTime = item.date;
      var tag = make('bdi', item.version);
      tag.dir = stamp.dir = 'ltr';
      meta.appendChild(tag);
      meta.appendChild(stamp);
      var path = './history/' + item.version + '.html';
      var open = make('a', words.openPast);
      open.href = path + '?lang=' + encodeURIComponent(lang);
      open.target = '_blank';
      open.rel = 'noopener noreferrer';
      var download = make('a', words.savePast);
      download.href = path;
      download.download = 'day-clock-' + item.version + '.html';
      open.setAttribute('aria-label', open.textContent + ' ' + item.version);
      download.setAttribute('aria-label', download.textContent + ' ' + item.version);
      var actions = document.createElement('span');
      actions.appendChild(open);
      actions.appendChild(download);
      row.appendChild(meta);
      row.appendChild(actions);
      list.appendChild(row);
    }
  }

  function load() {
    if (!panel.open || state === 'pastLoading') return;
    expanded = false;
    rows = [];
    state = 'pastLoading';
    render();
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 10000);
    var opts = { cache: 'no-store' };
    if (controller) opts.signal = controller.signal;
    fetch('./history/index.json', opts).then(function (response) {
      if (!response.ok) throw Error();
      return response.json();
    }).then(function (releases) {
      if (!Array.isArray(releases)) throw Error();
      for (var i = 0; i < releases.length; i++) {
        var item = releases[i];
        if (!item || typeof item.version !== 'string' || typeof item.date !== 'string' ||
            !/^v\d{3,}$/.test(item.version) || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
          throw Error();
        }
      }
      rows = releases.filter(function (item) { return number(item.version) < number(RELEASE); });
      state = rows.length ? '' : 'pastEmpty';
    }).catch(function () {
      state = 'pastUnavailable';
    }).then(function () {
      clearTimeout(timer);
      render();
    });
  }

  document.getElementById('activeVersion').textContent = RELEASE;
  panel.addEventListener('toggle', load);
  more.onclick = function () {
    expanded = true;
    render();
    var target = list.children[recent];
    if (target) {
      var firstLink = target.querySelector('a');
      if (firstLink) firstLink.focus({ preventScroll: true });
    }
  };
  new MutationObserver(function () { if (panel.open) render(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
