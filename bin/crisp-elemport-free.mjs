#!/usr/bin/env node
/**
 * Crisp ElemPort Free — CLI (public edition).
 * Converts ONE HTML section (max 15 elements) into Elementor Flexbox Container JSON (desktop styles).
 * Multi-section pages, responsive breakpoints, batch conversion, the JSON validator and the Pro MCP
 * tools are part of Crisp ElemPort Pro (US$29 lifetime).
 */
import fs from 'node:fs';
import path from 'node:path';
import { convertHtml, ElemPortError, FREE_LIMITS, VERSION } from '../src/converter.mjs';

const PRO_URL = 'https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ';
const HELP = `Crisp ElemPort Free v${VERSION} — HTML / Tailwind CSS → Elementor Container JSON

USAGE
  node bin/crisp-elemport-free.mjs convert <file.html | -> [--out file.json] [--title text] [--type page|section] [--json] [--quiet]
  node bin/crisp-elemport-free.mjs --version | --help

FREE TIER
  One top-level section · up to ${FREE_LIMITS.maxElements} elements · desktop styles only.
  The conversion report lists flagged classes/attributes that need a manual touch in Elementor.

PRO (US$29 lifetime): multi-section pages, responsive _tablet/_mobile keys, batch folder conversion,
  JSON validator, full mapping catalogue and 4 MCP tools.  ${PRO_URL}`;

function parse(argv) {
  const flags = {};
  const pos = [];
  const takes = new Set(['--out', '--title', '--type']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, inline] = a.split(/=(.*)/s);
      if (takes.has(k)) flags[k] = inline !== undefined ? inline : argv[++i] ?? '';
      else flags[k] = true;
    } else pos.push(a);
  }
  return { flags, pos };
}

const { flags, pos } = parse(process.argv.slice(2));
if (flags['--version']) {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}
if (flags['--help'] || pos.length === 0) {
  process.stdout.write(HELP + '\n');
  process.exit(pos.length === 0 && !flags['--help'] && !flags['--version'] ? 2 : 0);
}
if (pos[0] !== 'convert' || !pos[1]) {
  process.stderr.write('crisp-elemport-free: usage → crisp-elemport-free convert <file.html | ->\n');
  process.exit(2);
}
const input = pos[1];
let html;
try {
  html = input === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(input, 'utf8');
} catch (e) {
  process.stderr.write(`crisp-elemport-free: cannot read ${input}: ${e.message}\n`);
  process.exit(2);
}
const base = input === '-' ? 'stdin' : path.basename(input).replace(/\.html?$/i, '');
try {
  const res = convertHtml(html, { title: flags['--title'] || base, type: flags['--type'] || 'page' });
  if (flags['--out']) {
    fs.mkdirSync(path.dirname(path.resolve(flags['--out'])), { recursive: true });
    fs.writeFileSync(path.resolve(flags['--out']), res.text + '\n');
  }
  if (flags['--json']) process.stdout.write(res.text + '\n');
  else if (!flags['--quiet']) {
    const s = res.report.summary;
    process.stdout.write(`Free · Crisp ElemPort — ${base}\n  ${s.topContainers} section · ${s.containers} containers · ${s.widgets} widgets · ${s.elements} elements\n`);
    if (flags['--out']) process.stdout.write(`  wrote ${path.resolve(flags['--out'])}\n`);
    if (res.report.unsupportedClasses.length) process.stdout.write(`  flagged (${res.report.unsupportedClasses.length}): ${res.report.unsupportedClasses.map((u) => u.class).join(', ')}\n`);
    process.stdout.write(`  Free edition: desktop styles, 1 section, up to ${FREE_LIMITS.maxElements} elements. Pro: ${PRO_URL}\n`);
  }
  process.exit(0);
} catch (e) {
  if (e instanceof ElemPortError && e.code === 'FREE_LIMIT') {
    process.stderr.write(`✖ Free limit: ${e.message}\n  Pro (US$29 lifetime): ${PRO_URL}\n`);
    process.exit(4);
  }
  process.stderr.write(`✖ ${e.code || 'ERROR'}: ${e.message}\n`);
  process.exit(1);
}
