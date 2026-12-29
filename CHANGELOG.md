# Changelog — Crisp ElemPort (Free edition)

## 1.0.1 — 2026-12-29

Documentation and sample upgrade. No breaking changes — the converter API, CLI flags, MCP tool and Elementor 0.4 JSON structure are unchanged.

- **New `docs/INSTALL.md`** — install and WordPress + Elementor import guide: CLI usage (`node`, `npx` on the local package folder, `npm link`), local stdio MCP setup for Claude Desktop / Cursor / Codex CLI / Claude Code, and the Elementor Flexbox Container import walkthrough with an honest note that a live WordPress + Elementor import is still pending a community/staging check
- **New Free-eligible sample** `samples/06-faq-accordion.html` — 4-question FAQ built with `<details>/<summary>` (1 section, exactly 15 elements → converts in Free; desktop-only)
- **New Pro samples** `samples/05-pricing-table.html` (1 section, 30 elements, responsive `md:` columns → needs Pro)
- **Pre-generated, validated Free output** `samples/elementor-json/06-faq-accordion.elementor.json` + its conversion report (title `FAQ Accordion`, seed `20261229`)
- **Converter report note for `<details>`/`<summary>`** — the elements become a container and text widgets; open/close behaviour is not exported (rebuild with Elementor's Accordion widget for a real accordion)
- **New MCP config example** `examples/codex-config.toml` (`[mcp_servers.crisp-elemport]` for `~/.codex/config.toml`); Claude Code script message unchanged
- README: links to `docs/INSTALL.md`, six-sample table, honest limitations (live import pending, `<details>/<summary>` static), 1.0.1 verification record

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
