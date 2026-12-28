# Changelog — Crisp ElemPort (Free edition)

## 1.0.0 — 2026-12-28

First public release of the Free edition.

- Zero-dependency ESM converter (`src/converter.mjs`, Node 18+): HTML parser, Tailwind utility mapper, inline `style` + simple `<style>` class rules, Elementor Flexbox Container template JSON emitter (version `0.4`) and a conversion report
- Elementor output: `elType: "container"` flex tree with `flex_direction`, `flex_wrap`, `flex_justify_content`, `flex_align_items`, `flex_gap`, `padding`, `margin`, `width`, `min_height`, `background_background` (classic / gradient + angle), `border_*`, `border_radius`, `box_shadow_box_shadow`, `html_tag`; widgets `heading`, `text-editor`, `button`, `image`, `divider`, `spacer`, `icon-list`; unique 8-character lowercase hex ids
- Free tier: one top-level section, up to 15 elements, desktop styles only (responsive prefixes are skipped and noted in the report)
- Conversion report: element / container / widget counts, widget types, unsupported Tailwind classes and attributes with reasons and suggestions, fidelity notes
- 4 realistic samples: SaaS Hero + Pricing (2 sections, 40 elements), Agency Services Grid (3 sections, 44 elements), Minimal Product Feature (1 section, 10 elements), Contact CTA Card (1 section, 9 elements)
- CLI `bin/crisp-elemport-free.mjs`: `convert <file.html | ->` with `--out`, `--title`, `--type`, `--json`, `--quiet`; exit codes 0 / 1 / 2 / 4
- Local stdio MCP server (`mcp/server.mjs`, MCP 2025-06-18, zero runtime dependencies): one tool `convert_html_snippet`
- MCP client config snippets in `examples/` (Claude Desktop, Cursor, Claude Code)

Pro (US$29 one-time, lifetime) adds multi-section pages of any size, responsive `md:` → `_tablet` / `sm:` → `_mobile` mapping, `hidden md:flex` → `elementor-hidden-mobile`, batch folder conversion, the Elementor JSON validator, the full mapping catalogue and the four Pro MCP tools. It is not part of this repository.
