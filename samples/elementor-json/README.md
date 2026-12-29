# Pre-generated sample output — FAQ Accordion (Free)

Validated Elementor template JSON for the Free-eligible `06-faq-accordion` sample. It is produced by the Free-only converter engine in this repository with a fixed title and seed (so the element ids are stable) and was run through the bundled validator in the full release build.

| Output | Source HTML | Tier | Sections | Elements | Validator |
|---|---|---|---|---|---|
| `06-faq-accordion.elementor.json` + `.report.json` | `samples/06-faq-accordion.html` | Free (desktop styles) | 1 | 15 | VALID — 0 errors, 0 warnings |

- Title `FAQ Accordion`, seed `20261229`, element ids are 8-character lowercase hex.
- Reproduce it from this repository (the Free CLI uses its default seed, so the ids differ — everything else is the same):

```bash
node bin/crisp-elemport-free.mjs convert samples/06-faq-accordion.html \
  --out samples/elementor-json/06-faq-accordion.elementor.json --title "FAQ Accordion"
```

- Notes from the conversion report: `<details>/<summary>` become a container and text widgets — open/close behaviour is not exported (rebuild with Elementor's Accordion widget for a real accordion); `md:` responsive classes are a Pro feature, so this Free output is desktop-only; `max-w-*` on the inner container becomes a fixed px width.
- Pro samples (`01`, `02`, `05` and the responsive version of `06`) are converted with the Pro converter; their outputs are not included in this repository. Import steps, after-import checklist and the honest live-import testing status are in `docs/INSTALL.md` §4.
