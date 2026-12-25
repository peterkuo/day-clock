# Day Clock

**[Open Day Clock](https://peterkuo.github.io/day-clock/)** · [Browse all apps](https://peterkuo.github.io/webApps/)

**A calm, high-contrast day and night bedside calendar clock for older adults and older tablets.** Designed around a Muji-style desk calendar aesthetic, it turns an unused iPad or Android tablet into an always-readable clock with zero operating buttons on the main screen.

- **Large-print time and plain time-of-day**: Oversized tabular digits paired with clear daytime/nighttime period labels (early morning, morning, midday, afternoon, evening, night, late night).
- **Date, weekday and offline lunar calendar (2024–2035)**: Built-in ~3.5 KB lookup table with zero reliance on inconsistent `Intl` Chinese calendar implementations, highlighting the 1st (`初一`), 15th (`十五`), and all 24 solar terms (`節氣`).
- **Today's note and weekly schedule**: Family members can set a one-line daily reminder plus Monday–Sunday repeating notes shown calmly at the bottom of the screen.
- **Automatic day and night contrast**: Warm paper high contrast during the day (`06:00–18:59` default) and low-glare warm amber on dark charcoal at night (`19:00–05:59` default), with graceful screen Wake Lock degradation on older browsers.
- **Zero-misoperation lock**: The main clock has **no visible settings button**. Press and hold the subtle dot in the top-right corner for **2 seconds** (or press `?` on a keyboard) to open family settings.

## Updates and offline use

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached copy and update only when you open the family settings dialog and tap **Check for updates and install**. Both modes work offline using their last complete copy.

To keep a fixed version, press Ctrl+S, ⌘S, or tap **Download offline HTML** inside settings. The saved HTML file stays on that version even online.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**. On older tablets without web Wake Lock support, set system Auto-Lock to **Never** and keep the tablet plugged in.

All reminders, display settings, and language preference stay in local browser storage and are never uploaded. On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page views under `/day-clock/` without cookies or personal parameters.

[English](https://peterkuo.github.io/day-clock/?lang=en) · [繁體中文](https://peterkuo.github.io/day-clock/?lang=zh-TW) · [简体中文](https://peterkuo.github.io/day-clock/?lang=zh-CN) · [日本語](https://peterkuo.github.io/day-clock/?lang=ja) · [한국어](https://peterkuo.github.io/day-clock/?lang=ko) · [Español](https://peterkuo.github.io/day-clock/?lang=es) · [Português](https://peterkuo.github.io/day-clock/?lang=pt) · [Français](https://peterkuo.github.io/day-clock/?lang=fr) · [Deutsch](https://peterkuo.github.io/day-clock/?lang=de) · [Italiano](https://peterkuo.github.io/day-clock/?lang=it) · [Русский](https://peterkuo.github.io/day-clock/?lang=ru) · [Türkçe](https://peterkuo.github.io/day-clock/?lang=tr) · [العربية](https://peterkuo.github.io/day-clock/?lang=ar) · [हिन्दी](https://peterkuo.github.io/day-clock/?lang=hi) · [বাংলা](https://peterkuo.github.io/day-clock/?lang=bn) · [Bahasa Indonesia](https://peterkuo.github.io/day-clock/?lang=id) · [Tiếng Việt](https://peterkuo.github.io/day-clock/?lang=vi) · [ไทย](https://peterkuo.github.io/day-clock/?lang=th)

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the local preview](http://127.0.0.1:4173/). Rebuild `offline.html`, `home-names.js`, and localized manifests with `node tools/offline.mjs` after editing `tools/directory-names.json`, `index.html`, `style.css`, or client scripts.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
