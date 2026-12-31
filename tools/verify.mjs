import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { homeFiles } from './home.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const { messages, matchLanguage, detectLanguage } = require('../locales.js');
const lunar = require('../lunar.js');
const appLogic = require('../app.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length, 18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(detectLanguage(['pl-PL', 'pt-BR']), 'en');
  assert.equal(detectLanguage(['zh-Hant-CN']), 'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']), 'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'), 'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const moreAppsTag = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/;
  assert.match(html, moreAppsTag);
  assert.doesNotMatch(html.replace(moreAppsTag, '').replace(/<a\b[^>]*id="feedback"[^>]*href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/[^"]*"[^>]*>[^<]*<\/a>/g, ''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline\.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} },
      navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: {
        match: async (url, options) => {
          assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
          return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
        }
      },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {
    registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} }
  };
  runInNewContext(read('sw.js'), {
    self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); }
  });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and reloads when settings dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = {
      documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: dialogOpen } : null
    };
    const active = {
      postMessage(message, [port]) {
        assert.equal(message, 'check-and-update');
        checks++;
        port.postMessage(10);
      }
    };
    const navigator = {
      standalone: true,
      serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) }
    };
    runInNewContext(read('site.js'), {
      document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ }
    });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /--clear-top:\s*calc\(env\(safe-area-inset-top,\s*0px\)\s*\+/);
});

test('localized public directory names', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(), Object.keys(messages).sort());
  validateDirectoryNames(names, 'day-clock');
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), {
    self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); }
  });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=ja'), /navigator\.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/day-clock/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/day-clock/');
    assert.equal(u.searchParams.get('t'), 'day-clock');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///day-clock/index.html', 'http://localhost/day-clock/',
    'https://example.org/day-clock/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
      'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:day-clock:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input|textarea)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('R042, R053, R034 and sitemap consistency', () => {
  const home = 'https://peterkuo.github.io/day-clock/';
  for (const file of ['index.html', 'offline.html']) {
    const html = read(file);
    assert.match(html, /<span class="version-line" dir="ltr"><small id="version"><\/small> <small class="credit">by TaiOne<\/small><\/span>/);
    assert.match(html, /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]+<\/a>/);
    const main = html.match(/<main\b[\s\S]*?<\/main>/)[0];
    assert.doesNotMatch(main, /id="share"/);
  }
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps.includes('TaiOne') && t.moreApps.includes('↗'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel.includes('TaiOne'), lang + ' moreAppsLabel');
    for (const key of ['usage', 'updates', 'downloadHelp', 'fixedVersion', 'installApple', 'installAndroid']) {
      const value = t[key];
      const count = (value.match(/\*\*/g) || []).length;
      assert.ok(count >= 2 && count % 2 === 0, `${lang}.${key} bold count=${count}`);
      assert.ok(!(value.startsWith('**') && value.endsWith('**') && count === 2), `${lang}.${key} whole paragraph bold`);
    }
  }
  const html = read('index.html');
  const expected = [['x-default', home], ...Object.keys(messages).map(lang => [lang, home + '?lang=' + lang])];
  assert.ok(html.includes('<link rel="canonical" href="' + home + '">'));
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
  assert.deepEqual(alternates.map(match => match.slice(1)), expected);
  const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(locations.map(match => match[1]), expected.map(pair => pair[1]));
});

test('offline lunar calendar covers all 4,383 days of 2024-2035 accurately', () => {
  const fmt = new Intl.DateTimeFormat('en-US-u-ca-chinese', { year: 'numeric', month: 'numeric', day: 'numeric' });
  let cur = new Date(Date.UTC(2024, 0, 1));
  const end = new Date(Date.UTC(2036, 0, 1));
  let checked = 0;
  while (cur < end) {
    const y = cur.getUTCFullYear(), m = cur.getUTCMonth() + 1, d = cur.getUTCDate();
    const got = lunar.getLunarDate(y, m, d);
    const p = Object.fromEntries(fmt.formatToParts(new Date(Date.UTC(y, m - 1, d, 12))).map(x => [x.type, x.value]));
    const expYear = Number(p.relatedYear);
    const expMonth = parseInt(p.month, 10);
    const expLeap = p.month.endsWith('bis');
    const expDay = Number(p.day);
    assert.ok(got, `Missing lunar date for ${y}-${m}-${d}`);
    assert.equal(got.lunarYear, expYear, `${y}-${m}-${d} year`);
    assert.equal(got.lunarMonth, expMonth, `${y}-${m}-${d} month`);
    assert.equal(got.isLeap, expLeap, `${y}-${m}-${d} leap`);
    assert.equal(got.lunarDay, expDay, `${y}-${m}-${d} day`);
    assert.equal(got.isFirst, expDay === 1);
    assert.equal(got.isFifteenth, expDay === 15);
    checked++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  assert.equal(checked, 4383);
  assert.equal(lunar.getLunarDate(2026, 12, 25).dayLabel, '十七');
  assert.equal(lunar.getLunarDate(2026, 12, 22).solarTerm.tw, '冬至');
  assert.equal(lunar.getLunarDate(2025, 7, 25).monthTW, '閏六月');
  assert.equal(lunar.getLunarDate(2025, 7, 25).isFirst, true);
  assert.equal(lunar.getLunarDate(2023, 12, 31), null);
  assert.equal(lunar.getLunarDate(2036, 1, 1), null);
});

test('clock periods, day/night themes, reminders and corrupt storage resilience', () => {
  assert.equal(appLogic.getTimePeriodKey(5, 30), 'periodDawn');
  assert.equal(appLogic.getTimePeriodKey(9, 0), 'periodMorning');
  assert.equal(appLogic.getTimePeriodKey(12, 15), 'periodNoon');
  assert.equal(appLogic.getTimePeriodKey(15, 0), 'periodAfternoon');
  assert.equal(appLogic.getTimePeriodKey(18, 0), 'periodEvening');
  assert.equal(appLogic.getTimePeriodKey(21, 0), 'periodNight');
  assert.equal(appLogic.getTimePeriodKey(1, 0), 'periodLateNight');

  const auto = appLogic.restoreSettings(null);
  assert.equal(appLogic.resolveTheme(6, auto), 'day');
  assert.equal(appLogic.resolveTheme(18, auto), 'day');
  assert.equal(appLogic.resolveTheme(19, auto), 'night');
  assert.equal(appLogic.resolveTheme(5, auto), 'night');
  assert.equal(appLogic.resolveTheme(12, { ...auto, themeMode: 'night' }), 'night');
  assert.equal(appLogic.resolveTheme(23, { ...auto, themeMode: 'day' }), 'day');

  assert.equal(appLogic.formatClock(0, 5, 9, 12), '12:05');
  assert.equal(appLogic.formatClock(15, 45, 0, 12), '3:45');
  assert.equal(appLogic.formatClock(15, 45, 0, 24), '15:45');

  for (const bad of [null, '{bad', '[]', '{"schemaVersion":2}', '{"dayStart":99,"fontSize":"bogus"}']) {
    const restored = appLogic.restoreSettings(bad);
    assert.equal(restored.schemaVersion, appLogic.DAY_CLOCK_SCHEMA);
    assert.equal(restored.dayStart, 6);
    assert.equal(restored.fontSize, 'large');
  }

  const r1 = appLogic.resolveReminder({ ...auto, dailyNote: '回診帶健保卡', dailyNoteDate: '2026-12-26', weeklyNotes: ['', '', '', '', '', '復健', ''] }, 5, messages['zh-TW'], '2026-12-26');
  assert.equal(r1.visible, true);
  assert.equal(r1.main, '回診帶健保卡');
  assert.match(r1.sub, /復健/);
  const rExpired = appLogic.resolveReminder({ ...auto, dailyNote: '昨天看牙醫', dailyNoteDate: '2026-12-25', dailyNoteTodayOnly: true, showDefaultTip: false }, 6, messages['zh-TW'], '2026-12-26');
  assert.equal(rExpired.visible, false);
  const rPinned = appLogic.resolveReminder({ ...auto, dailyNote: '每日量血壓', dailyNoteDate: '2026-12-25', dailyNoteTodayOnly: false, showDefaultTip: false }, 6, messages['zh-TW'], '2026-12-26');
  assert.equal(rPinned.visible, true);
  assert.equal(rPinned.main, '每日量血壓');
  const r2 = appLogic.resolveReminder({ ...auto, showDefaultTip: false }, 1, messages['zh-TW'], '2026-12-26');
  assert.equal(r2.visible, false);

  const restoredExtra = appLogic.restoreSettings('{"dailyNote":"吃藥","dailyNoteDate":"2026-12-26","dailyNoteTodayOnly":false,"showLunar":false}');
  assert.equal(restoredExtra.dailyNoteDate, '2026-12-26');
  assert.equal(restoredExtra.dailyNoteTodayOnly, false);
  assert.equal(restoredExtra.showLunar, false);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.holdUnlocking.includes('{s}'), lang + ' holdUnlocking placeholder');
  }
  assert.match(read('style.css'), /dialog\[open\]\s*\{[\s\S]*top:\s*0;[\s\S]*right:\s*0;[\s\S]*bottom:\s*0;[\s\S]*left:\s*0;/);
});

test('ES2018 compatibility and zero-misoperation main screen', () => {
  const html = read('index.html');
  const main = html.match(/<main\b[\s\S]*?<\/main>/)[0];
  assert.doesNotMatch(main, /設定|Settings|⚙/);
  const browserFiles = ['lunar.js', 'locales.js', 'home-names.js', 'app.js', 'site.js', 'download.js', 'versions.js'];
  for (const file of browserFiles) {
    const code = read(file);
    assert.doesNotMatch(code, /\?\./, file + ' must not use ES2020 optional chaining');
    assert.doesNotMatch(code, /\?\?/, file + ' must not use ES2020 nullish coalescing');
    assert.doesNotMatch(code, /\|\|=|\?\?=|&&=/, file + ' must not use ES2021 logical assignment');
    assert.doesNotMatch(code, /\.replaceAll\b/, file + ' must not use ES2021 replaceAll');
    assert.doesNotMatch(code, /Object\.hasOwn\b/, file + ' must not use ES2022 Object.hasOwn');
    assert.doesNotMatch(code, /\bcatch\s*\{/, file + ' must not use ES2019 optional catch binding');
  }
});
