# Crisp ElemPort — Free edition

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/crisp-studio-free/crisp-elemport)

**HTML / Tailwind CSS → Elementor Flexbox Container JSON (version 0.4) — zero-dependency CLI + one-tool local stdio MCP server.**

This repository is the public **Free edition** of Crisp ElemPort v1.0.1. It turns one hand-coded Tailwind section into an Elementor template JSON you can import with **Elementor → Templates → Saved Templates → Import Templates** and keep editing — real flex containers, headings, text editors, buttons, images, dividers, spacers and icon lists — plus a conversion report that lists every class that was not mapped so nothing is dropped silently. No SaaS, no telemetry, no API keys, no network calls.

Version **1.0.1** · Node **18+** · **zero runtime dependencies** · CS Crisp Studio

- **Install & Elementor import guide:** [`docs/INSTALL.md`](docs/INSTALL.md) — CLI usage (`node`, `npx`, `npm link`), local stdio MCP setup (Claude Desktop, Cursor, Codex CLI, Claude Code) and the WordPress + Elementor import walkthrough (with its honest testing status)

[![Crisp ElemPort — HTML / Tailwind to Elementor JSON](assets/card.png)](https://crisp-studio-hub.pages.dev/crisp-elemport/demo/?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport)

- **Live demo (offline, no install):** [crisp-studio-hub.pages.dev/crisp-elemport/demo/](https://crisp-studio-hub.pages.dev/crisp-elemport/demo/?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport)
- **Product page:** [crisp-studio-hub.pages.dev/p/crisp-elemport/](https://crisp-studio-hub.pages.dev/p/crisp-elemport/?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport)
- **Pro — US$29 one-time, lifetime, up to 5 devices:** [buy on Polar](https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport)
- **Store:** https://crisp-studio-hub.pages.dev/?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport
- **Official MCP Registry:** `io.github.crisp-studio-free/crisp-elemport` (metadata listing — this repo is the Free MCP server, one tool)
- **Listed on mcpservers.org:** https://mcpservers.org/servers/crisp-studio-free/crisp-elemport
- **Support:** a27685608@gmail.com

![Crisp ElemPort offline demo — HTML/Tailwind editor, Elementor preview, Elementor JSON and conversion report](assets/demo.png)

## What is in this repository

| Path | What it is |
| --- | --- |
| `bin/crisp-elemport-free.mjs` | Free CLI — `convert <file.html \| ->` (one section, up to 15 elements, desktop styles) |
| `mcp/server.mjs` | Local stdio MCP server (MCP `2025-06-18`, zero dependencies) with **one** tool: `convert_html_snippet` |
| `src/converter.mjs` · `src/palette.mjs` | Free-only converter engine (desktop styles only, 1 top-level section, 15 elements, hover/focus button colors) + Tailwind v3 default palette and scales. It contains no Pro code paths — there is no plan flag to flip. |
| `samples/` | 6 realistic Tailwind samples — 3 that fit the Free limit (`03`, `04`, `06`) and 3 Pro pages (`01`, `02`, `05`) |
| `samples/elementor-json/` | Pre-generated, validated Elementor JSON for the Free-eligible `06-faq-accordion` sample |
| `docs/INSTALL.md` | Install, MCP client setup and WordPress + Elementor import guide |
| `examples/` | MCP client config snippets for Claude Desktop, Cursor, Codex CLI and Claude Code |
| `assets/` | Card (1280×720) and offline demo screenshot (1440×900) |
| `LICENSE` · `CHANGELOG.md` · `server.json` | License terms, release notes and the Official MCP Registry metadata |

**Not in this repository:** the Pro CLI (`bin/crisp-elemport.mjs`, `cli/`), license activation (`src/license.mjs`), the Elementor JSON validator (`src/validate.mjs`), the 4-tool Pro MCP server, batch folder conversion, the full mapping catalogue command, the offline demo HTML and the release ZIP (`crisp-elemport-1.0.1.zip`, 44 files) are not published here. They ship in the Pro package that Polar delivers after checkout.

## Quick start

```bash
git clone https://github.com/crisp-studio-free/crisp-elemport.git
cd crisp-elemport

# Convert a single section (Free: one top-level section, max 15 elements, desktop styles)
node bin/crisp-elemport-free.mjs convert samples/03-product-feature.html --out feature.elementor.json
node bin/crisp-elemport-free.mjs convert samples/06-faq-accordion.html --out faq.elementor.json

# Print the Elementor JSON to stdout, or read HTML from stdin
node bin/crisp-elemport-free.mjs convert samples/04-contact-cta-card.html --json
cat my-section.html | node bin/crisp-elemport-free.mjs convert - --out my-section.elementor.json

# Or run it by name on the local package folder (no global install): npx --yes . convert samples/06-faq-accordion.html --out faq.elementor.json
```

Then in WordPress: **Templates → Saved Templates → Import Templates** → pick the `.elementor.json` file. Flexbox Containers must be enabled (**Elementor → Settings → Features → Container**). The step-by-step walkthrough, after-import checklist and troubleshooting table are in [`docs/INSTALL.md`](docs/INSTALL.md) §4.

CLI reference:

```
crisp-elemport-free convert <file.html | -> [options]
  --out <file>      Write the Elementor template JSON
  --title <text>    Template title (default: file name)
  --type <type>     page (default) or section
  --json            Print the Elementor JSON to stdout
  --quiet           No summary line

crisp-elemport-free --version | --help
```

Exit codes: `0` success · `1` conversion error · `2` usage error · `4` Free limit exceeded (multi-section page, or more than 15 elements).

## What the Free edition maps (desktop styles)

- **Layout / flexbox** — `flex`, `inline-flex`, `flex-row`/`flex-col` (+ reverse), `flex-wrap`, `justify-*`, `items-*`, `self-*`, `gap-*`, `space-x/y-*`, `grid` + `grid-cols-1…12` (→ flex row + wrap, flagged)
- **Spacing** — `p-*`, `px-*`, `py-*`, `pt/pr/pb/pl-*`, `m-*`, `mx-auto`, negative margins, arbitrary values (`p-[18px]`, `m-[1.5rem]`)
- **Sizing** — `w-full`, fractions (`w-1/2`), `w-[400px]`, `max-w-sm…7xl`, `max-w-screen-*`, `min-h-screen`, `h-*` on an empty div → Spacer
- **Typography** — `text-xs…9xl`, `text-[15px]`, `font-thin…black`, `leading-*`, `tracking-*`, `text-left/center/right/justify`, `uppercase`/`lowercase`/`capitalize`, `italic`, `underline`, `line-through`, `font-sans/serif/mono`
- **Colors** — the Tailwind v3 default palette (`text-slate-900`, `bg-blue-600/80`, `border-sky-500/30`, `from-*`/`to-*`), `bg-white`, `bg-black`, `bg-transparent`, arbitrary hex/rgb/hsl, `bg-gradient-to-*` (→ Elementor gradient + angle; `via-*` is noted as dropped)
- **Borders & effects** — `border`, `border-2`, `border-t`, `border-dashed`, `rounded-*`, `ring-1` (→ border), `shadow`, `shadow-sm…2xl`, `shadow-[0_10px_30px_rgba(…)]`
- **Button hover / focus colors** — `hover:bg-*`, `hover:text-*`, `focus:*` on buttons → `button_background_hover_color`, `button_hover_color`
- **Inline `style="…"` and simple `<style>` rules** — `.class { … }`, `tag { … }`, `tag.class { … }` (single compound selectors; descendant selectors and at-rules are not parsed)

**Flagged as unsupported (never dropped silently):** `absolute`/`fixed`/`sticky`, `top-*`/`z-*`/`order-*`, `inset-*`, `overflow-*`, `opacity-*`, `transition-*`/`animate-*`/`transform`, `dark:`, `group-hover:`, `before:`/`after:`, `divide-*`, inset shadows, complex grid spans, inline `<svg>`, form fields (`<input>`, `<textarea>`, `<select>`), `<iframe>`/`<video>`. Every flagged item appears in the conversion report with a reason and a suggested fix.

**Responsive prefixes (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`) are not applied in Free** — desktop styles are exported and the report notes the skipped prefix. Responsive mapping (`md:` → `_tablet`, `sm:` → `_mobile`, `hidden md:flex` → `elementor-hidden-mobile`) is a Pro feature.

## What a conversion returns

Root document (Elementor's documented 0.4 template structure):

```json
{ "title": "Product Feature", "type": "page", "version": "0.4", "page_settings": [], "content": [ … ] }
```

Containers (`elType: "container"`, `isInner: false` at top level) carry `flex_direction`, `flex_wrap`, `flex_justify_content`, `flex_align_items`, `flex_gap`, `padding`, `margin`, `width`, `min_height`, `background_background` (`classic` / `gradient`), `border_*`, `border_radius`, `box_shadow_box_shadow_type` + `box_shadow_box_shadow` and `html_tag`. Widgets: `heading`, `text-editor`, `button`, `image`, `divider`, `spacer`, `icon-list`. Element ids are unique 8-character lowercase hex.

Real output for `samples/03-product-feature.html` (10 elements — the button widget):

```json
{
  "id": "…",
  "elType": "widget",
  "widgetType": "button",
  "isInner": false,
  "settings": {
    "text": "Book a walkthrough",
    "link": { "url": "#demo", "is_external": "", "nofollow": "" },
    "size": "md",
    "button_text_color": "#ffffff",
    "background_background": "classic",
    "background_color": "#0f172a",
    "button_background_hover_color": "#334155",
    "border_radius": { "unit": "px", "top": "8", "right": "8", "bottom": "8", "left": "8", "isLinked": true },
    "text_padding": { "unit": "px", "top": "12", "right": "20", "bottom": "12", "left": "20", "isLinked": false },
    "typography_typography": "custom",
    "typography_font_size": { "unit": "px", "size": 14, "sizes": [] },
    "typography_font_weight": "600"
  }
}
```

### Conversion report

Every conversion produces a report (printed by the CLI, and returned by the MCP tool). Real report for `samples/03-product-feature.html`:

```json
{
  "tool": "Crisp ElemPort",
  "version": "1.0.1",
  "tier": "free",
  "title": "Product Feature",
  "type": "page",
  "sourceBytes": 1341,
  "summary": {
    "topContainers": 1, "containers": 4, "widgets": 6, "elements": 10, "maxDepth": 3,
    "widgetTypes": { "text-editor": 2, "heading": 1, "icon-list": 1, "button": 1, "image": 1 }
  },
  "responsive": { "mode": "desktop-only", "tabletKeys": 0, "mobileKeys": 0 },
  "unsupportedClasses": [],
  "warnings": [],
  "notes": [
    "Responsive prefixes (sm:, md:, lg:, xl:, 2xl:) are a Pro feature — desktop styles exported in Free",
    "`flex-1` has no direct Elementor control — size the child container with width % instead",
    "Lists become Elementor Icon List widgets with a check icon — change the icon/marker and typography in Elementor → Icon List",
    "Image border-radius / shadow: set them on the Image widget (Style → Border Radius / Box Shadow) in Elementor",
    "max-w-* on an inner container is applied as a fixed width (px) — Elementor containers have no max-width control",
    "Text Editor widgets inherit paragraph margins from your WordPress theme (Tailwind resets them to 0) — check spacing after import in Elementor → Site Settings → Typography.",
    "Images use the URL from your HTML. Replace placeholder {{name}} URLs with real media URLs or swap them in Elementor."
  ],
  "limits": { "maxElements": 15, "maxTopContainers": 1, "responsive": false }
}
```

## Local MCP server (Free: 1 tool)

Zero-dependency stdio server speaking MCP `2025-06-18` (newline-delimited JSON-RPC 2.0). Node 18+.

```bash
node mcp/server.mjs            # start the Free server
node mcp/server.mjs --help     # tool list and options
```

- **Tool:** `convert_html_snippet { html, title?, type? }` → `{ tier: "free", elementorJson, report }` — single section, up to 15 elements, desktop styles; larger HTML returns a clear Free-limit message pointing at Pro.

Client config (`examples/` has ready-made files for Claude Desktop, Cursor, Codex CLI and Claude Code; per-client steps are in [`docs/INSTALL.md`](docs/INSTALL.md) §3):

```json
{
  "mcpServers": {
    "crisp-elemport": {
      "command": "node",
      "args": ["/absolute/path/to/crisp-elemport/mcp/server.mjs"]
    }
  }
}
```

```toml
# ~/.codex/config.toml  (Codex CLI)
[mcp_servers.crisp-elemport]
command = "node"
args = ["/absolute/path/to/crisp-elemport/mcp/server.mjs"]
```

```bash
# Claude Code — from the cloned repo
bash examples/claude-code-mcp-add.sh
```

## Free vs Pro

| | Free | Pro — US$29 lifetime |
|---|---|---|
| Convert one HTML section | ✅ up to 15 elements, 1 top-level container | ✅ unlimited |
| Multi-section pages | — | ✅ |
| Desktop styles (flex, spacing, typography, colors, gradient, border, radius, shadow) | ✅ | ✅ |
| Responsive `md:` → `_tablet`, `sm:` → `_mobile`, `lg:/xl:/2xl:` desktop, `hidden md:flex` → `elementor-hidden-mobile` | — | ✅ |
| Conversion report with flagged classes | ✅ | ✅ |
| Batch directory conversion (`convert ./pages --out ./dir`) | — | ✅ |
| JSON validator (`validate`) | — | ✅ |
| Full mapping catalogue (`mappings`) | — | ✅ full |
| MCP server | 1 tool: `convert_html_snippet` | 4 tools: `convert_html_to_elementor`, `convert_batch_files`, `validate_elementor_json`, `list_supported_tailwind_mappings` |
| Offline demo | ✅ | ✅ |

Buy Pro (US$29 one-time, lifetime, up to 5 devices; self-serve deactivation): [buy on Polar](https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport)

## Samples

| File | Sections | Elements | Free? | Shows |
|---|---|---|---|---|
| `samples/01-saas-hero-pricing.html` | 2 | 40 | — (Pro) | dark hero, grid → two-column, pricing cards, responsive typography, flagged `absolute` badge |
| `samples/02-agency-services-grid.html` | 3 | 41 | — (Pro) | header with `hidden md:flex` nav, service cards, CTA band |
| `samples/03-product-feature.html` | 1 | 10 | ✅ | split feature section, icon list, button hover, image placeholder |
| `samples/04-contact-cta-card.html` | 1 | 9 | ✅ | dark CTA card (radius, border, shadow), solid + outlined buttons |
| `samples/05-pricing-table.html` | 1 | 30 | — (Pro) | 3-plan pricing table, `md:flex-row` columns, highlighted plan, divider + feature lists |
| `samples/06-faq-accordion.html` | 1 | 15 | ✅ | FAQ list built with `<details>/<summary>` (imports as a static container) |

The Free-eligible `06-faq-accordion` reference output ships in `samples/elementor-json/` (`06-faq-accordion.elementor.json` + report, title `FAQ Accordion`, seed `20261229`).

Image `src` values like `{{feature-dashboard.png}}` are placeholders — swap in real media URLs before import or replace the image in Elementor.

## Known limitations (read before importing)

- **Not tested against a live WordPress + Elementor install yet.** The JSON follows Elementor's documented 0.4 structure (container `elType`, widget types, responsive key suffixes) and passes the bundled validator; the import steps in `docs/INSTALL.md` follow Elementor's documented UI, but a real import is still pending a community/staging check — import fidelity on your Elementor version (4.x) may need small adjustments. Feedback from a real import is welcome.
- `<details>`/`<summary>` (FAQ accordions) become a static container with a question and an answer widget — open/close behaviour is not exported and is listed in the report notes; rebuild with Elementor's Accordion widget for click-to-open.
- CSS grid (`grid`, `grid-cols-*`) becomes a flex row + wrap — set child widths in Elementor if the column ratio matters.
- `max-w-*` on inner containers becomes a fixed `width` in px; on text/heading widgets it is not exported (noted in the report).
- `sm:` → `_mobile` is an approximation (Tailwind 640px vs Elementor's 767px mobile breakpoint) — Pro only.
- Inline `<svg>`, form fields and embeds are skipped with a report entry.
- Tailwind `text-*` colors follow the v3 default palette; custom theme colors must be written as arbitrary values (`text-[#123456]`) or inline styles.
- Font families (`font-sans/serif/mono`) map to Elementor's font family field; the font must exist in Elementor → Site Settings → Fonts.
- Hidden elements (`hidden`) are skipped as `display:none`.

## Verified on the 1.0.1 build

- Full release: `node --test test/` — **67/67** pass (converter 22, validator 10, license 13, CLI 12, MCP 10); `node verify.mjs` — **54/54** from the working tree and again from the unzipped `crisp-elemport-1.0.1.zip` archive with no `node_modules`.
- The Free edition files in this repository are covered by those checks: Free conversions of `samples/03`, `samples/04` and `samples/06`, exit 4 on `samples/01` and `samples/05`, `convertHtml(…, { pro: true })` on this converter still returns `tier: "free"` and desktop-only output (no `_tablet`/`_mobile` keys, Free limits enforced), and a Pro-identifier leak scan over `src/converter.mjs`, `src/palette.mjs`, `bin/crisp-elemport-free.mjs` and `mcp/server.mjs` finds **0 hits**.
- **Free edition hardening (2026-12-29):** every Pro code path (responsive mapping, `_tablet`/`_mobile` keys, visibility classes, the plan flag and the full mapping catalogue) was removed from `src/converter.mjs` in 1.0.0; the Free converter only enforces the Free limits and returns `tier: "free"`, `responsive.mode: "desktop-only"`. Free conversions (elementor JSON) of `samples/03` and `samples/04` are byte-identical to 1.0.0; the conversion report differs only in its `version` field.
- `samples/elementor-json/06-faq-accordion.elementor.json` — validated in the full release (`validate` → VALID, 0 errors, 0 warnings) and deep-equal to a fresh conversion of `samples/06-faq-accordion.html` (title `FAQ Accordion`, seed `20261229`).
- Playwright on the rebuilt offline demo (Free-only converter, six sample presets): **29/29** checks, 0 console errors, **0 external requests**.
- Release ZIP: **44 files** (`crisp-elemport-1.0.1.zip`). Card 1280×720, demo screenshot 1440×900.
- Polar checkout page shows a **US$29 one-time** total.

**What is not verified yet:** there have been **0 paid sales** at the time of this release and no reviews. A real purchase → license key → activation round trip has not been tested end to end, and no JSON produced by this tool has been imported into a live WordPress + Elementor site yet. Built with AI assistance.

## License

See [LICENSE](LICENSE). The Free tier (this repository) may be used, modified and distributed for personal and commercial projects free of charge. The Pro package — CLI, validator, license activation, 4-tool MCP server, offline demo and ZIP — may not be redistributed or published.

---

© 2026 CS Crisp Studio · https://crisp-studio-hub.pages.dev/?utm_source=github&utm_medium=readme_mcp&utm_campaign=crisp-elemport · a27685608@gmail.com · Elementor is a trademark of Elementor Ltd.; this project is not affiliated with or endorsed by Elementor Ltd.
