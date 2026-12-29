# Crisp ElemPort — Install & Elementor Import Guide

Applies to **Crisp ElemPort v1.0.1** (Pro release and the public Free edition). Commands are shown for the Pro CLI (`bin/crisp-elemport.mjs`) and, where they differ, for the Free CLI (`bin/crisp-elemport-free.mjs`).

- Pro download: `crisp-elemport-1.0.1.zip` from your Polar purchase email / customer portal
- Free edition: https://github.com/crisp-studio-free/crisp-elemport
- Product page: https://crisp-studio-hub.pages.dev/p/crisp-elemport/
- Offline demo (no install): https://crisp-studio-hub.pages.dev/crisp-elemport/demo/

**Read this first — what is verified and what is not**

- Verified on the 1.0.1 build: the CLI, batch conversion, validator, license flow, MCP server and all six samples pass the bundled test suite (`node --test test/`) and standalone verifier (`node verify.mjs`).
- **Not yet verified: importing the generated JSON into a live WordPress + Elementor site.** The import steps below follow Elementor's documented UI and template structure (Elementor's 0.4 template format, Flexbox Container elements), and every sample output passes the bundled validator — but a real import has not been confirmed end to end by the maker yet. Treat the import steps as "pending community/staging check" and check the after-import list in section 4.6. If something looks wrong, email a screenshot, your JSON file and your Elementor version to a27685608@gmail.com.

---

## 0. Requirements

| | |
|---|---|
| Node.js | **18 or newer** (`node --version`). No npm packages are installed — the tool has zero runtime dependencies. |
| Network | Only used for Pro license activation / revalidation against Polar's license API. Conversion, validation and the MCP server run offline. |
| WordPress + Elementor | Only for the import step (section 4). Elementor Free is enough — the output uses core widgets only. |
| Licence key (Pro only) | `CELM-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX`, up to 5 devices per key, self-serve deactivation. |

---

## 1. Get the files

### A. Pro release ZIP

```bash
unzip crisp-elemport-1.0.1.zip
cd crisp-elemport-1.0.1
node bin/crisp-elemport.mjs --version        # → 1.0.1
```

Check the download (the `.sha256` file ships next to the ZIP — optional, but a quick way to confirm a complete file):

```bash
# macOS / Linux (from the folder that holds the ZIP and the .sha256 file)
shasum -a 256 -c crisp-elemport-1.0.1.zip.sha256
# Windows PowerShell
Get-FileHash .\crisp-elemport-1.0.1.zip -Algorithm SHA256
```

Run the bundled verifier (no licence needed; it uses a temporary test licence for the Pro checks):

```bash
node verify.mjs
```

### B. Free edition (GitHub)

```bash
git clone https://github.com/crisp-studio-free/crisp-elemport.git
cd crisp-elemport
node bin/crisp-elemport-free.mjs --version   # → 1.0.1
```

The same `free/` folder is also inside the Pro ZIP (`free/bin/crisp-elemport-free.mjs`). It is a standalone Free-only engine: one section, up to 15 elements, desktop styles, one MCP tool.

---

## 2. CLI usage (Node)

### 2.1 Run without installing anything

From the folder you extracted or cloned:

```bash
# Free-eligible sample — one section, 15 elements (works in Free and Pro)
node bin/crisp-elemport.mjs convert samples/06-faq-accordion.html --out faq.elementor.json

# Another Free-eligible sample (10 elements)
node bin/crisp-elemport.mjs convert samples/03-product-feature.html --out feature.elementor.json

# Pro sample — 30 elements, responsive md: breakpoints
node bin/crisp-elemport.mjs convert samples/05-pricing-table.html --out pricing.elementor.json --title "Pricing Table"

# Read HTML from stdin
cat my-section.html | node bin/crisp-elemport.mjs convert - --out my-section.elementor.json
```

Free edition — replace the script path and drop Pro-only options:

```bash
node bin/crisp-elemport-free.mjs convert samples/06-faq-accordion.html --out faq.elementor.json
```

The Pro CLI also runs in Free mode when you pass `--free` (useful to check whether a snippet fits the Free limits before buying):

```bash
node bin/crisp-elemport.mjs convert my-section.html --free --json
```

### 2.2 Run by name (`npx`, `npm link`)

The package is **not published to npm** (the ZIP and the GitHub repo are the distribution). Two ways to get a short command:

```bash
# Option 1 — npx on the local folder (no global install, no registry download)
cd crisp-elemport-1.0.1
npx --yes . convert samples/06-faq-accordion.html --out faq.elementor.json
npx --yes . --version

# Option 2 — link the folder globally as `crisp-elemport`
npm link
crisp-elemport convert samples/06-faq-accordion.html --out faq.elementor.json
# undo later with: npm unlink -g crisp-elemport
```

In the Free repo the command name is `crisp-elemport-free` (`npx --yes . convert …` or `npm link` → `crisp-elemport-free …`).

`npm install -g .` from the extracted folder also works and copies the files instead of linking them.

### 2.3 Options

```
crisp-elemport convert <file.html | -> [options]
  --out <file|dir>       Write the Elementor template JSON (file, or folder for batch)
  --title <text>         Template title (default: "ElemPort Template" or the file name)
  --type <type>          page (default), section, post, header, footer, popup, error-404,
                         archive, single, loop-item, product
  --report <file>        Also save the conversion report JSON
  --json                 Print the Elementor template JSON to stdout
  --report-json          Print the conversion report JSON to stdout
  --compact              Minified JSON output
  --seed <number>        Deterministic element ids (tests / diffs)
  --free                 Run as the Free edition
  --quiet                No human summary

crisp-elemport validate <file.json | directory> [--json] [--free]
crisp-elemport mappings [--category <name>] [--json]
crisp-elemport samples [--json]
crisp-elemport license status | activate <key> | deactivate
crisp-elemport --version | --help
```

### 2.4 Batch conversion (Pro)

```bash
node bin/crisp-elemport.mjs convert ./pages --out ./elementor-json
```

Every `.html` file in the folder becomes `<name>.elementor.json` + `<name>.report.json`, plus a `batch-summary.json` with per-file counts and any failures. Sub-folders are not scanned; JSON/report files are ignored.

### 2.5 Validate before importing (Pro)

```bash
node bin/crisp-elemport.mjs validate pricing.elementor.json
node bin/crisp-elemport.mjs validate ./elementor-json          # every template in a folder → "6/6 valid"
node bin/crisp-elemport.mjs validate pricing.elementor.json --json
```

The validator checks the structure Elementor expects: `version: "0.4"`, `type`, `content[]`, element id format and uniqueness, `elType`, root `isInner: false`, `widgetType`, required widget keys, dimension objects, colour strings, flex values, shadow numbers and responsive key names. Unknown control keys are warnings, not errors. With `--free` the same check can be run without a licence (it still validates, it does not unlock Pro conversion).

### 2.6 Activate a Pro licence (Pro)

```bash
node bin/crisp-elemport.mjs license activate CELM-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
node bin/crisp-elemport.mjs license status
node bin/crisp-elemport.mjs license deactivate     # frees this device's slot
```

- Keys are validated against Polar's public licence API (`activate` → `validate`).
- A validated key is cached for 24 hours; if Polar is unreachable the licence keeps working for 7 days in grace mode.
- `CRISP_ELEMPORT_HOME` overrides the cache folder (default `~/.crisp-elemport`); `CRISP_ELEMPORT_LICENSE_KEY` supplies the key from the environment instead of the cache.
- 5 devices per key. `license deactivate` on a machine frees its slot so you can activate another one.

### 2.7 Exit codes

| Code | Meaning | What to do |
|---|---|---|
| `0` | Success | — |
| `1` | Conversion or validation error | Read the error message; check the HTML/JSON |
| `2` | Usage error (missing file, bad flag) | Check `--help` |
| `3` | Pro licence required | Run `license activate <key>`, or use the Free edition commands |
| `4` | Free limit exceeded (more than 1 section or 15 elements) | Use Pro, or pass `--free` with a smaller single section |

---

## 3. Local stdio MCP server

The MCP server is a zero-dependency Node process that speaks MCP `2025-06-18` (newline-delimited JSON-RPC 2.0 over stdin/stdout). It never opens a port: your MCP client starts it with `node` and talks to it over stdio.

| | Free edition | Pro |
|---|---|---|
| Start command | `node mcp/server.mjs` (in the Free repo) or `node free/mcp/server.mjs` | `node mcp/server.mjs` |
| Tools | `convert_html_snippet` | `convert_html_to_elementor`, `convert_batch_files`, `validate_elementor_json`, `list_supported_tailwind_mappings` |

Tool inputs in short:

- `convert_html_snippet { html, title?, type? }` → `{ tier, elementorJson, report }` — one section, ≤15 elements, desktop styles.
- `convert_html_to_elementor { html, title?, type?, responsive?, seed? }` → full Pro conversion.
- `convert_batch_files { inputDir, outputDir, titlePrefix?, type? }` → writes `<name>.elementor.json`, `<name>.report.json`, `batch-summary.json`.
- `validate_elementor_json { json | path }` → `{ valid, errors, warnings, stats }`.
- `list_supported_tailwind_mappings { category? }` → mapping catalogue.

### 3.1 Check the server before wiring a client

```bash
# in the extracted folder (Pro ZIP)
node mcp/server.mjs --version        # → 1.0.1
node mcp/server.mjs --help
node mcp/server.mjs --status         # licence status + which tools this device exposes

# Free repo
node mcp/server.mjs --version
```

### 3.2 Claude Desktop

Edit (or create) the Claude Desktop config file:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "crisp-elemport": {
      "command": "node",
      "args": ["/absolute/path/to/crisp-elemport-1.0.1/mcp/server.mjs"]
    }
  }
}
```

- Use the **absolute** path to `mcp/server.mjs`. In the Free repo the file is also `mcp/server.mjs`.
- Windows: write paths with forward slashes (`C:/Tools/crisp-elemport-1.0.1/mcp/server.mjs`) or doubled backslashes (`C:\\Tools\\...`).
- If Claude Desktop cannot find `node` (common when Node is installed through nvm or a non-default location), put the absolute path to the `node` binary in `"command"` instead of `"node"`.
- Save, then **quit Claude Desktop completely and reopen it** (not just close the window). The tool list in a new chat should show `convert_html_snippet` (Free) or the four Pro tools.

A ready-made copy is in `examples/claude_desktop_config.json`.

### 3.3 Cursor

Cursor reads MCP servers from `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` inside a project (macOS: `~/.cursor/mcp.json`, Windows: `%USERPROFILE%\.cursor\mcp.json`).

```json
{
  "mcpServers": {
    "crisp-elemport": {
      "command": "node",
      "args": ["/absolute/path/to/crisp-elemport-1.0.1/mcp/server.mjs"]
    }
  }
}
```

Open **Cursor → Settings → MCP** (or the MCP panel in the sidebar), confirm `crisp-elemport` is listed and enabled, and use it from the Agent / chat with tools enabled. A ready-made copy is in `examples/cursor-mcp.json`.

### 3.4 Codex CLI (OpenAI)

Codex reads MCP servers from `~/.codex/config.toml` (or `.codex/config.toml` inside a trusted project). Add a table:

```toml
[mcp_servers.crisp-elemport]
command = "node"
args = ["/absolute/path/to/crisp-elemport-1.0.1/mcp/server.mjs"]
```

Or let Codex write it:

```bash
codex mcp add crisp-elemport -- node /absolute/path/to/crisp-elemport-1.0.1/mcp/server.mjs
codex mcp list
```

Inside a Codex session, `/mcp` shows the running servers. A ready-made copy is in `examples/codex-config.toml`.

### 3.5 Claude Code

From the extracted folder:

```bash
bash examples/claude-code-mcp-add.sh
# equivalent to:
claude mcp add crisp-elemport -- node "$PWD/mcp/server.mjs"
claude mcp list
```

### 3.6 Unlock the Pro tools in MCP

The MCP server reads the same licence cache as the CLI (`~/.crisp-elemport`, or `CRISP_ELEMPORT_HOME`):

```bash
node mcp/server.mjs --activate CELM-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
node mcp/server.mjs --status        # → PRO (active) · tools: convert_html_to_elementor, …
```

Restart the MCP client after activating. Alternatively, pass the key to the server process through the client config's `env` block (the key is read from the environment, not stored by the client):

```json
{
  "mcpServers": {
    "crisp-elemport": {
      "command": "node",
      "args": ["/absolute/path/to/crisp-elemport-1.0.1/mcp/server.mjs"],
      "env": { "CRISP_ELEMPORT_LICENSE_KEY": "CELM-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX" }
    }
  }
}
```

Without a licence the Pro tools are still listed by name but return a clear upgrade message; `convert_html_snippet` works either way.

### 3.7 MCP troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Server not listed in the client | Wrong path, or the client was not restarted | Use an absolute path to `mcp/server.mjs`; fully restart the client |
| "command not found" / server exits at start | Client cannot find `node` | Set `command` to the absolute path of your `node` binary |
| Tools list is empty | Config JSON/TOML syntax error | Validate the file; on Windows escape backslashes or use `/` |
| Pro tools say "needs Crisp ElemPort Pro" | No licence on this device | `node mcp/server.mjs --activate CELM-…` then restart the client, or set `CRISP_ELEMPORT_LICENSE_KEY` |
| `convert_html_snippet` returns a Free-limit message | HTML is more than one section or over 15 elements | Send one section, or use Pro |

---

## 4. WordPress + Elementor: import the JSON

> **Testing status (honest):** the import steps below follow Elementor's documented template library and its 0.4 template structure, and the generated files pass the bundled validator — but **the maker has not yet confirmed an import on a live WordPress + Elementor install**. This is pending a community/staging check. Try it on a staging page first and report what you see (a27685608@gmail.com).

### 4.1 Convert and validate

```bash
# 1) Convert your HTML/Tailwind section (use --title for a readable name in Elementor)
node bin/crisp-elemport.mjs convert my-section.html --out my-section.elementor.json --title "My Section" --report my-section.report.json

# 2) Validate the file before it goes anywhere near WordPress (Pro; --free works without a licence)
node bin/crisp-elemport.mjs validate my-section.elementor.json
```

Free edition: `node bin/crisp-elemport-free.mjs convert my-section.html --out my-section.elementor.json --title "My Section"` (one section, ≤15 elements).

Open the report (`--report` file, `--report-json`, or the CLI summary) before importing. It lists every Tailwind class that was **not** mapped with a reason and a suggested fix (`unsupportedClasses`), plus notes such as fixed `max-w-*` widths, theme paragraph margins and placeholder image URLs.

### 4.2 Turn on Flexbox Containers

The template's elements are Flexbox Containers (`elType: "container"`), so Elementor must have Containers enabled:

1. WordPress admin → **Elementor → Settings** (on newer versions: **Elementor → Editor → Settings**).
2. Open the **Features** tab.
3. Find **Container** (labelled "Flexbox Container" on some versions) and set it to **Active**.
4. Click **Save Changes**.

Elementor 3.16+ enables Containers by default on new sites; sites built with the older Sections/Columns layout may still have it Inactive. You can switch it back to Inactive later — see Elementor's "Deactivate Containers" help page for what that does to existing content.

### 4.3 Import the `.elementor.json` file

Use **one** of these routes:

**Route A — WordPress admin (recommended, works on every Elementor version)**

1. WordPress admin → **Templates → Saved Templates**. (On older Elementor versions: **Elementor → Templates → Saved Templates**.)
2. Click **Import Templates** at the top of the screen.
3. **Choose File** → select `my-section.elementor.json` → **Import Now**.
4. If Elementor warns "JSON files may be unsafe" → **Continue** (it is your own file).
5. If it offers "Enable Unfiltered File Uploads" → **Import Without Enabling**. ElemPort exports no inline SVG, so nothing is left out; keep unfiltered uploads off.
6. The template now appears in the Saved Templates list.

**Route B — from inside the Elementor editor**

1. Open a page with **Edit with Elementor**.
2. Click the folder icon (**Add Template**) on the canvas to open the template library.
3. Open the **My Templates** tab → click the upload/import icon → choose the `.json` file → confirm.
4. Click **Insert** next to the imported template.

**Route C — WP-CLI (advanced)**

Elementor ships a CLI import command (requires WP-CLI and Elementor):

```bash
wp elementor library import my-section.elementor.json
```

### 4.4 Insert it on a page

1. Edit the page with Elementor.
2. Click the folder icon (**Add Template**) → **My Templates** tab → find the template → **Insert**.
3. Click **Publish** / **Update**.

For a full-page template, open **Page Settings → Layout** and choose **Elementor Full Width** or **Elementor Canvas** if the template should not sit inside your theme's header/footer.

### 4.5 After-import checklist

- **Images** — placeholder URLs such as `{{feature-dashboard.png}}` are not real media. Replace them with Media Library images (in the Image widget) or convert from HTML that uses real URLs.
- **Flagged classes** — work through `unsupportedClasses` in the report. Typical ones: `absolute`/`z-*`/`top-*` positioning, `overflow-*`, `opacity-*`, transitions/animations, `dark:`/`group-hover:` variants, `divide-*`, complex grid spans. The report says why each was skipped and what to do in Elementor.
- **CSS grid** — `grid` / `grid-cols-*` is converted to a flex row with wrapping; set child widths in Elementor if the column ratio matters.
- **Widths** — `max-w-*` on an inner container becomes a fixed `width` in px (Elementor containers have no max-width control); `max-w-*` on text/heading widgets is not exported — size the widget under Advanced → Width.
- **Typography** — text widgets inherit paragraph margins from your theme (Tailwind resets them to 0). Check spacing in Elementor → Site Settings → Typography.
- **Style not applied / page looks unstyled** — go to **Elementor → Tools → Regenerate CSS & Data** and clear any page cache.
- **FAQ / accordion** — `<details>`/`<summary>` is imported as a static container with a question and an answer widget; the open/close behaviour is not exported. Rebuild the list with Elementor's Accordion widget if you need click-to-open.
- **Forms** — `<form>` becomes a container; `<input>`, `<textarea>`, `<select>` are skipped. Rebuild the form with a form plugin (WPForms, Contact Form 7) or Elementor Pro Forms.
- **Embeds** — `<iframe>`, `<video>`, `<audio>` are skipped; use Elementor's Video widget or an HTML widget.
- **Fonts** — `font-sans` / `font-serif` / `font-mono` map to Elementor's font-family field; the font must exist under Elementor → Site Settings → Fonts.
- **Duplicate imports** — Elementor assigns new internal IDs on import, so importing the same template twice does not clash.

### 4.6 What the JSON contains

Root document: `{ "title", "type", "version": "0.4", "page_settings": [], "content": [ … ] }` — the same 0.4 structure Elementor's own template exporter writes.

- Containers: `elType: "container"`, `isInner: false` at top level, `flex_direction`, `flex_wrap`, `flex_justify_content`, `flex_align_items`, `flex_gap`, `padding`, `margin`, `width`, `boxed_width`, `min_height`, `background_background` (`classic` / `gradient`) with `background_color` / `background_color_b` / `background_gradient_angle`, `border_*`, `border_radius`, `box_shadow_box_shadow_type` + `box_shadow_box_shadow`, `html_tag`.
- Widgets: `heading`, `text-editor`, `button`, `image`, `divider`, `spacer`, `icon-list`.
- Element ids: unique 8-character lowercase hex; deterministic with `--seed`.
- Responsive (Pro): `_tablet` / `_mobile` keys only when a value differs from the larger device; `hidden md:flex` → `_css_classes: "elementor-hidden-mobile"`.

### 4.7 Import troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Invalid file" / nothing happens on import | Not a template JSON, file edited or truncated | Re-run `convert`; check with `crisp-elemport validate file.elementor.json` |
| "Uploading JSON files is not allowed for this user" | Account lacks upload rights | Import with an administrator account |
| Page is blank / layout collapsed | Containers are Inactive | Enable **Container** under Elementor → Settings → Features (section 4.2) |
| Sections stack vertically instead of side by side | Grid/flex behaviour or missing container styles | Regenerate CSS; check flex direction / widths in Elementor |
| File too large to upload | Server `upload_max_filesize` | Raise the limit with your host, or split the page into sections (one JSON per section) |
| Import works but styling is partial | Bespoke classes in the HTML | Check the report's `unsupportedClasses` and notes |

---

## 5. Sample templates and reference outputs

HTML sources live in `samples/`. A pre-generated, validated Elementor JSON for the Free sample `06-faq-accordion` is in `samples/elementor-json/` (see the README there for the exact parameters); the Pro samples' reference outputs ship in the Pro package.

| File | Sections | Elements | Converts in Free? | Shows |
|---|---|---|---|---|
| `01-saas-hero-pricing.html` | 2 | 40 | — (Pro) | dark hero, grid → two columns, pricing cards, responsive type, flagged `absolute` badge |
| `02-agency-services-grid.html` | 3 | 41 | — (Pro) | header with `hidden md:flex` nav, 6 service cards, CTA band |
| `03-product-feature.html` | 1 | 10 | ✅ | split feature section, icon list, button hover, image placeholder |
| `04-contact-cta-card.html` | 1 | 9 | ✅ | dark CTA card (radius, border, shadow), solid + outlined buttons |
| `05-pricing-table.html` | 1 | 30 | — (Pro) | 3-plan pricing table, `md:flex-row` columns, highlighted plan, divider + feature lists |
| `06-faq-accordion.html` | 1 | 15 | ✅ | FAQ list built with `<details>/<summary>` (static after import — see 4.5) |

```bash
node bin/crisp-elemport.mjs samples          # list each sample, element count and whether Free converts it
```

---

## 6. Uninstall / reset

- **WordPress** — Templates → Saved Templates → move the imported templates to Trash (and remove elements from pages that used them).
- **MCP clients** — remove the `crisp-elemport` entry from the client config (`claude_desktop_config.json`, `~/.cursor/mcp.json`, `~/.codex/config.toml`) and restart the client.
- **CLI** — delete the extracted folder. If you ran `npm link`, run `npm unlink -g crisp-elemport` (or `crisp-elemport-free`).
- **Licence cache** — delete `~/.crisp-elemport` (or run `license deactivate` first to free the device slot on Polar).

---

## 7. Get help

Email **a27685608@gmail.com** with your OS, Node version (`node --version`), the command you ran, and — for import questions — your WordPress and Elementor versions plus a screenshot. For Pro licensing issues include the masked key shown by `license status` (never send the full key).
