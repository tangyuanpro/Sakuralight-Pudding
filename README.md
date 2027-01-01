# Sakuralight-Pudding

English | [简体中文](README.zh-CN.md)

Standalone flagship Pongo2 blog theme for **[PuddingCMS](https://github.com/<your-username>/PuddingCMS)**, maintained in a separate repository under the **GNU General Public License v3.0 (GPL-3.0)**.

## Features

- **Zero External Dependencies**: Pure Pongo2 templates, modern CSS, zero-dependency Vanilla ES2020 JS, and inline `currentColor` SVG icons (no jQuery, no FontAwesome CDN).
- **Segmented 3-Pill Glass Header**: Floating brand pill, center navigation + search pill with article **scroll-swap title**, and circular user/admin avatar pill.
- **Full-Viewport Hero**: Circular spinning avatar or bold luminous title, typewriter subtitle with blinking cursor, rounded-square social tiles, optional dual-layer animated SVG waves, and fixed blurred wallpaper backdrop.
- **Showcase & Article Feeds**:
  - `Display` section with live stat & medal capsules (announcement/memoir, running days, word count, posts, friend links, last update) and 2-column Bento showcase cards.
  - `Article` section supporting both **Sakuralight-Pudding Cover-Seam Cards** (`v3`, default) and **Classic 55/45 Alternating Cards** (`classic`), plus AJAX load-more.
- **Article Reading Experience**: Full-bleed cover banner, AI summary slot, sticky desktop TOC + mobile collapsible TOC, line-numbered macOS-style code blocks with one-click copy, lightbox, donate QR popover, frosted meta pills, full-width single adjacent card, and collapsible comments.
- **3-Panel Appearance Drawer**: Font switcher (`Sans`/`Serif`), 4 background patterns, light/dark mode toggle, 5 accent color swatches, and falling sakura petals (`localStorage` persisted, anti-FOUC).
- **PJAX Navigation & i18n**: Partial `X-PJAX: true` rendering with inline plugin `<script>` re-execution, `zh-CN` / `en` / `ja` locales, and clean graceful degradation when any plugin is disabled.

## Installation

Clone this repository into your PuddingCMS `themes/` directory:

```bash
git clone https://github.com/tangyuanpro/Sakuralight-Pudding.git themes/sakuralight-pudding
```

Then open **PuddingCMS Admin → Themes** and activate **Sakuralight-Pudding**.

## Configuration (`theme.yaml`)

Six grouped option tabs are exposed declaratively in the Admin UI:
1. **Hero** — centerpiece mode, title, subtitle, avatar, height, image/random API/video, filter, waves, typewriter.
2. **Appearance** — locale, header style (`capsule` / `bar`), brand segments, accent color, dark mode default, wallpaper backdrop, card layout (`v3` / `classic`), launch date, radius, glass blur, custom webfont.
3. **Featured** — stat capsules toggle, showcase title, Bento cards repeater, excerpt toggle.
4. **Post & Reading** — TOC default, macOS code header, lightbox, copyright label.
5. **Social & Donate** — social links repeater, Alipay/WeChat QR popover.
6. **Footer & Custom** — footer text, ICP/badge text, rotating sakura emblem, custom CSS/JS.

## Optional Plugin Compatibility

Gracefully degrades when any plugin is disabled:
- `memoir` — latest memoir announcement capsule, `/c/memoir` bubble stream, postscript card.
- `comments` — comment count pill and collapsible nested comments section.
- `post-engagement` — views counter and circular AJAX like button.
- `friend-links` — link count capsule and 360° avatar-spin directory (`/pages/links`).
- `shortcodes` — `[callout]`, `[spoiler]`, `[collapse]`, `[link-card]`, `[bili]`, `[music]`.
- `bangumi-media` & `ai-summary` — supported via locked `plugin_data(...)` contracts.

## Credits & Inspiration

The visual design, layout language, and interactive experience of **Sakuralight-Pudding** are inspired by the following open-source WordPress themes:

- **[Sakurairo](https://github.com/mirai-mamori/Sakurairo)** by Fuukei — visual aesthetic, hero presentation, navigation layout, card rhythm, and personalization drawer inspiration.
- **[Sakura](https://github.com/mashirozx/Sakura)** by Mashiro — classic alternating post card and anime-inspired blog design lineage.

`Sakuralight-Pudding` is an independent clean-room implementation built from scratch for PuddingCMS using Pongo2 templates, modern CSS, and zero-dependency Vanilla JavaScript, and is distributed under **GNU GPL-3.0**.

## Documentation

- [`docs/THEME_PLAN.md`](docs/THEME_PLAN.md) — Design tokens, layout architecture, and performance notes.

## License

This theme is licensed under the **GNU General Public License v3.0 (GPL-3.0)** — see [LICENSE](LICENSE).

It is developed and distributed **separately** from **PuddingCMS**, whose core remains licensed under the **MIT License**.
