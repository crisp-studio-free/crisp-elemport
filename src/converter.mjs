/**
 * Crisp ElemPort Free edition — converter engine.
 * Free tier only: one top-level section, up to 15 elements, desktop styles, hover/focus button colors.
 * This file contains no Pro code paths. Responsive mapping, multi-section pages, batch conversion,
 * the JSON validator, the full mapping catalogue and the Pro MCP tools ship only in
 * Crisp ElemPort Pro (US$29 lifetime): https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ
 *
 * Crisp ElemPort — core converter.
 * HTML + Tailwind CSS utility classes (plus inline styles and simple <style> rules)
 *  → Elementor Flexbox Container template JSON (version 0.4) + honest conversion report.
 *
 * Pure ESM, zero dependencies, runs in Node 18+ and the browser (no Node built-ins).
 */
import {
  TAILWIND_COLORS,
  STATIC_COLORS,
  SPACING,
  FONT_SIZES,
  FONT_WEIGHTS,
  LINE_HEIGHTS,
  TRACKING,
  RADIUS,
  SHADOWS,
  MAX_WIDTHS,
  GRADIENT_DIRECTIONS,
  FONT_FAMILIES,
  RESPONSIVE_VARIANTS,
} from './palette.mjs';

export const VERSION = '1.0.1';
export const FREE_LIMITS = Object.freeze({ maxElements: 15, maxTopContainers: 1, responsive: false });
export const ALLOWED_TEMPLATE_TYPES = ['page', 'section', 'post', 'header', 'footer', 'popup', 'error-404', 'archive', 'single', 'loop-item', 'product'];

export class ElemPortError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'ElemPortError';
    this.code = code;
    this.details = details;
  }
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW_TEXT_TAGS = new Set(['script', 'style', 'textarea', 'title']);
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const CONTAINER_TAGS = new Set(['div', 'section', 'header', 'footer', 'main', 'article', 'aside', 'nav', 'figure', 'form']);
const INLINE_TAGS = new Set(['span', 'a', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'ins', 'small', 'mark', 'code', 'br', 'sub', 'sup', 'abbr', 'time', 'kbd', 'q', 'cite', 'label']);
const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'head', 'meta', 'link', 'title', 'base']);
const UNSUPPORTED_FORM_TAGS = new Set(['input', 'textarea', 'select', 'option', 'button']); // button handled separately
const ELEMENTOR_HTML_TAGS = new Set(['div', 'section', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'figure']);

/* ────────────────────────────── HTML parser ────────────────────────────── */

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '\u00a9', reg: '\u00ae', trade: '\u2122', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d', times: '\u00d7', middot: '\u00b7', bull: '\u2022', check: '\u2713', rarr: '\u2192', larr: '\u2190' };

export function decodeEntities(str) {
  return String(str).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (m, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    }
    const key = body.toLowerCase();
    return Object.prototype.hasOwnProperty.call(ENTITIES, key) ? ENTITIES[key] : m;
  });
}

export function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function parseAttributes(raw) {
  const attrs = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(raw))) {
    const name = m[1].toLowerCase();
    if (name === '/') continue;
    const value = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
    attrs[name] = decodeEntities(value);
  }
  return attrs;
}

export function parseHtml(html) {
  const src = String(html ?? '');
  const root = { type: 'element', tag: '#root', attrs: {}, children: [], parent: null };
  const stack = [root];
  let i = 0;
  const n = src.length;
  const pushText = (text) => {
    if (!text) return;
    const top = stack[stack.length - 1];
    top.children.push({ type: 'text', text: decodeEntities(text), parent: top });
  };
  while (i < n) {
    const lt = src.indexOf('<', i);
    if (lt === -1) {
      pushText(src.slice(i));
      break;
    }
    if (lt > i) pushText(src.slice(i, lt));
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt + 4);
      i = end === -1 ? n : end + 3;
      continue;
    }
    if (src.startsWith('<![CDATA[', lt)) {
      const end = src.indexOf(']]>', lt + 9);
      i = end === -1 ? n : end + 3;
      continue;
    }
    if (src.startsWith('<!', lt) || src.startsWith('<?', lt)) {
      const end = src.indexOf('>', lt);
      i = end === -1 ? n : end + 1;
      continue;
    }
    if (src.startsWith('</', lt)) {
      const end = src.indexOf('>', lt);
      const raw = src.slice(lt + 2, end === -1 ? n : end).trim();
      const tag = raw.split(/\s+/)[0].toLowerCase();
      for (let k = stack.length - 1; k >= 1; k--) {
        if (stack[k].tag === tag) {
          stack.length = k;
          break;
        }
      }
      i = end === -1 ? n : end + 1;
      continue;
    }
    // opening tag — find the closing '>' while respecting quotes
    let j = lt + 1;
    let quote = null;
    while (j < n) {
      const ch = src[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') break;
      j++;
    }
    if (j >= n) {
      pushText(src.slice(lt));
      break;
    }
    const inner = src.slice(lt + 1, j);
    const selfClosing = /\/\s*$/.test(inner);
    const tagMatch = inner.match(/^([a-zA-Z][a-zA-Z0-9:-]*)/);
    if (!tagMatch) {
      pushText('<');
      i = lt + 1;
      continue;
    }
    const tag = tagMatch[1].toLowerCase();
    const attrs = parseAttributes(inner.slice(tagMatch[0].length).replace(/\/\s*$/, ''));
    const parent = stack[stack.length - 1];
    const node = { type: 'element', tag, attrs, children: [], parent };
    parent.children.push(node);
    i = j + 1;
    if (RAW_TEXT_TAGS.has(tag) && !selfClosing) {
      const closeRe = new RegExp(`</${tag}\\s*>`, 'i');
      const rest = src.slice(i);
      const cm = closeRe.exec(rest);
      const rawContent = cm ? rest.slice(0, cm.index) : rest;
      if (rawContent) node.children.push({ type: 'text', text: rawContent, parent: node });
      i = cm ? i + cm.index + cm[0].length : n;
      continue;
    }
    if (VOID_TAGS.has(tag) || selfClosing) continue;
    stack.push(node);
  }
  return root;
}

function textContent(node) {
  if (node.type === 'text') return node.text;
  if (!node.children) return '';
  return node.children.map(textContent).join('');
}

function collapseWs(str) {
  return String(str).replace(/\s+/g, ' ').trim();
}

function findFirst(node, tag) {
  if (node.type !== 'element') return null;
  if (node.tag === tag) return node;
  for (const c of node.children ?? []) {
    const f = findFirst(c, tag);
    if (f) return f;
  }
  return null;
}

/* ────────────────────────────── value parsing ────────────────────────────── */

function round(n, digits = 2) {
  if (!Number.isFinite(n)) return 0;
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function cssLengthToPx(value) {
  const s = String(value).trim().toLowerCase();
  if (s === '0') return 0;
  if (s === 'auto') return 'auto';
  let m;
  if ((m = s.match(/^(-?[\d.]+)px$/))) return round(parseFloat(m[1]));
  if ((m = s.match(/^(-?[\d.]+)rem$/))) return round(parseFloat(m[1]) * 16);
  if ((m = s.match(/^(-?[\d.]+)em$/))) return round(parseFloat(m[1]) * 16);
  if ((m = s.match(/^(-?[\d.]+)(%|vw|vh|ch)$/))) return { value: round(parseFloat(m[1])), unit: m[2] };
  if ((m = s.match(/^(-?[\d.]+)$/))) return round(parseFloat(m[1]));
  return null;
}

function parseColorString(input) {
  let s = String(input).trim().toLowerCase();
  if (!s) return null;
  if (s === 'transparent') return 'transparent';
  if (s === 'currentcolor' || s === 'inherit') return s;
  if (STATIC_COLORS[s]) return STATIC_COLORS[s];
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(s)) return s;
  let m;
  if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
    const parts = m[1].split(/[,\s/]+/).filter(Boolean).map((p) => (p.endsWith('%') ? (parseFloat(p) / 100) : parseFloat(p)));
    const [r, g, b, a] = parts;
    if ([r, g, b].every((v) => Number.isFinite(v))) {
      if (a !== undefined && Number.isFinite(a) && a < 1) return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${round(a, 3)})`;
      return rgbToHex(r, g, b);
    }
  }
  if ((m = s.match(/^hsla?\(([^)]+)\)$/))) {
    const parts = m[1].split(/[,\s/]+/).filter(Boolean);
    const h = parseFloat(parts[0]);
    const sat = parseFloat(parts[1]) / 100;
    const l = parseFloat(parts[2]) / 100;
    const a = parts[3] !== undefined ? parseFloat(parts[3]) : 1;
    const c = hslToRgb(h, sat, l);
    if (c) return a < 1 ? `rgba(${c[0]},${c[1]},${c[2]},${round(a, 3)})` : rgbToHex(c[0], c[1], c[2]);
  }
  return null;
}

function rgbToHex(r, g, b) {
  const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let rgb = [0, 0, 0];
  if (hp < 1) rgb = [c, x, 0];
  else if (hp < 2) rgb = [x, c, 0];
  else if (hp < 3) rgb = [0, c, x];
  else if (hp < 4) rgb = [0, x, c];
  else if (hp < 5) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const m = l - c / 2;
  return rgb.map((v) => Math.round((v + m) * 255));
}

function withAlpha(color, alpha) {
  if (color === 'transparent') return color;
  let hex = color;
  if (/^#[0-9a-f]{3}$/.test(hex)) hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  const m = hex.match(/^#([0-9a-f]{6})$/);
  if (!m) return color;
  const r = parseInt(m[1].slice(0, 2), 16);
  const g = parseInt(m[1].slice(2, 4), 16);
  const b = parseInt(m[1].slice(4, 6), 16);
  return `rgba(${r},${g},${b},${round(alpha, 3)})`;
}

/** Parse "blue-600", "white", "slate-950/80", "[#0f172a]", "[rgb(1,2,3)]" → color string or null. */
function parseColorToken(token) {
  let alpha = null;
  let core = token;
  const slash = core.match(/^(.*)\/(\d+|\[[\d.]+\])$/);
  if (slash) {
    core = slash[1];
    const raw = slash[2].startsWith('[') ? slash[2].slice(1, -1) : slash[2];
    const num = parseFloat(raw);
    if (Number.isFinite(num)) alpha = num > 1 ? num / 100 : num;
  }
  let color = null;
  if (core.startsWith('[') && core.endsWith(']')) {
    color = parseColorString(core.slice(1, -1));
  } else if (STATIC_COLORS[core]) {
    color = STATIC_COLORS[core];
  } else {
    const m = core.match(/^([a-z]+)-(\d{2,3})$/);
    if (m && TAILWIND_COLORS[m[1]] && TAILWIND_COLORS[m[1]][m[2]]) color = TAILWIND_COLORS[m[1]][m[2]];
  }
  if (!color) return null;
  if (alpha !== null && alpha < 1) return withAlpha(color, alpha);
  return color;
}

/** Tailwind spacing/size value → px number | {value, unit} | null. */
function parseSpacingToken(token) {
  if (token.startsWith('[') && token.endsWith(']')) {
    const v = cssLengthToPx(token.slice(1, -1));
    return v;
  }
  if (Object.prototype.hasOwnProperty.call(SPACING, token)) return SPACING[token];
  if (/^\d+(\.\d+)?$/.test(token)) {
    const num = parseFloat(token);
    if (num <= 400) return round(num * 4);
  }
  return null;
}

function fractionToPercent(token) {
  const m = token.match(/^(\d+)\/(\d+)$/);
  if (!m) return null;
  return round((parseFloat(m[1]) / parseFloat(m[2])) * 100, 2);
}

/* ────────────────────────────── style helpers ────────────────────────────── */

export function createBuckets() {
  return { base: {}, hover: {}, focus: {} };
}

const ZERO_SIDES = { top: 0, right: 0, bottom: 0, left: 0 };

function setSides(style, prefix, parts, value) {
  // parts: '' | 'x' | 'y' | 't' | 'r' | 'b' | 'l'
  switch (parts) {
    case '':
      style[`${prefix}t`] = value;
      style[`${prefix}r`] = value;
      style[`${prefix}b`] = value;
      style[`${prefix}l`] = value;
      break;
    case 'x':
      style[`${prefix}r`] = value;
      style[`${prefix}l`] = value;
      break;
    case 'y':
      style[`${prefix}t`] = value;
      style[`${prefix}b`] = value;
      break;
    case 't':
      style[`${prefix}t`] = value;
      break;
    case 'r':
      style[`${prefix}r`] = value;
      break;
    case 'b':
      style[`${prefix}b`] = value;
      break;
    case 'l':
    case 's':
      style[`${prefix}l`] = value;
      break;
    case 'e':
      style[`${prefix}r`] = value;
      break;
  }
}

function setRadius(style, corners, value) {
  // corners: '' | 't' | 'r' | 'b' | 'l' | 'tl' | 'tr' | 'br' | 'bl'
  const set = (c) => {
    style[`radius${c}`] = value;
  };
  switch (corners) {
    case '':
      ['TL', 'TR', 'BR', 'BL'].forEach(set);
      break;
    case 't':
      ['TL', 'TR'].forEach(set);
      break;
    case 'r':
      ['TR', 'BR'].forEach(set);
      break;
    case 'b':
      ['BR', 'BL'].forEach(set);
      break;
    case 'l':
      ['TL', 'BL'].forEach(set);
      break;
    case 'tl':
      set('TL');
      break;
    case 'tr':
      set('TR');
      break;
    case 'br':
      set('BR');
      break;
    case 'bl':
      set('BL');
      break;
  }
}

function justifyMap(v) {
  return {
    'flex-start': 'flex-start', start: 'flex-start', center: 'center', 'flex-end': 'flex-end', end: 'flex-end',
    between: 'space-between', around: 'space-around', evenly: 'space-evenly',
    'space-between': 'space-between', 'space-around': 'space-around', 'space-evenly': 'space-evenly',
  }[v] || null;
}

function alignMap(v) {
  return { 'flex-start': 'flex-start', start: 'flex-start', center: 'center', 'flex-end': 'flex-end', end: 'flex-end', stretch: 'stretch', baseline: 'flex-start' }[v] || null;
}

/* ────────────────────────────── Tailwind utility mapping ────────────────────────────── */

/**
 * Apply one Tailwind utility (already stripped of variants) to a style object.
 * Returns: 'ok' | 'noop' | { unsupported: reason, suggestion? }
 */
export function applyTailwindUtility(style, rawToken) {
  const token = rawToken;
  if (!token) return 'noop';
  const neg = token.startsWith('-');
  const u = neg ? token.slice(1) : token;
  const sign = neg ? -1 : 1;

  // ── display & layout ──
  const displays = { block: 'block', 'inline-block': 'inline-block', inline: 'inline', flex: 'flex', 'inline-flex': 'inline-flex', grid: 'grid', 'inline-grid': 'inline-grid', contents: 'contents', hidden: 'none' };
  if (displays[u]) {
    style.display = displays[u];
    style.hidden = displays[u] === 'none';
    return 'ok';
  }
  if (u === 'container') {
    style.maxWidthUnit = 'px';
    style.maxWidthSize = 1280;
    style.ml = 'auto';
    style.mr = 'auto';
    style.widthUnit = '%';
    style.widthSize = 100;
    return { note: '`container` mapped to max-width 1280px, centered (Elementor boxed content width)' };
  }
  const dirs = { 'flex-row': 'row', 'flex-row-reverse': 'row-reverse', 'flex-col': 'column', 'flex-col-reverse': 'column-reverse' };
  if (dirs[u]) {
    style.display = style.display || 'flex';
    style.flexDirection = dirs[u];
    return 'ok';
  }
  const wraps = { 'flex-wrap': 'wrap', 'flex-wrap-reverse': 'wrap-reverse', 'flex-nowrap': 'nowrap' };
  if (wraps[u]) {
    style.display = style.display || 'flex';
    style.flexWrap = wraps[u];
    return 'ok';
  }
  let m;
  if ((m = u.match(/^(items|justify|content|self)-(.*)$/))) {
    const [, kind, val] = m;
    if (kind === 'items' && alignMap(val)) return void (style.alignItems = alignMap(val)), 'ok';
    if (kind === 'justify' && justifyMap(val)) return void (style.justifyContent = justifyMap(val)), 'ok';
    if (kind === 'self' && alignMap(val)) return void (style.alignSelf = alignMap(val)), 'ok';
    if (kind === 'content') return { unsupported: 'align-content has no Elementor container control', suggestion: 'Adjust alignment per container in Elementor' };
    return { unsupported: `unknown alignment utility ${u}` };
  }
  if ((m = u.match(/^place-(items|content)-(.*)$/))) {
    if (m[1] === 'items' && alignMap(m[2])) {
      style.alignItems = alignMap(m[2]);
      if (justifyMap(m[2])) style.justifyContent = justifyMap(m[2]);
      return { note: '`place-*` mapped to container align + justify (grid → flex)' };
    }
    return { unsupported: `unknown utility ${u}` };
  }
  if (/^flex-(1|auto|initial|none)$/.test(u)) {
    return { note: `\`${u}\` has no direct Elementor control — size the child container with width % instead` };
  }
  if (/^(grow|shrink)(-0)?$/.test(u)) return { note: `\`${u}\` has no direct Elementor control — size the child container with width % instead` };
  if (/^basis-/.test(u)) return { unsupported: 'flex-basis has no Elementor control', suggestion: 'Set the child container Width (%) in Elementor' };
  if ((m = u.match(/^grid-cols-(\d+)$/))) {
    style.display = style.display === 'grid' ? 'grid' : style.display || 'grid';
    style.gridCols = parseInt(m[1], 10);
    return { note: `grid-cols-${m[1]} → flex row + wrap with a ${m[1]}-column layout — set child container widths in Elementor` };
  }
  if ((m = u.match(/^col-span-(\d+)$/))) {
    style.colSpan = parseInt(m[1], 10);
    return { note: `col-span-${m[1]} → set child container width in Elementor` };
  }
  if (/^grid-rows-|^row-span-|^col-start-|^col-end-|^row-start-|^row-end-/.test(u)) {
    return { unsupported: 'grid row/placement utilities have no Elementor equivalent' };
  }
  if (u === 'grid') {
    style.display = 'grid';
    return { note: 'CSS grid → Elementor flex row + wrap (verify column widths)' };
  }

  // ── gap ──
  if ((m = u.match(/^gap(?:-([xy]))?-(.+)$/))) {
    const v = parseSpacingToken(m[2]);
    if (v === null || typeof v !== 'number' && typeof v !== 'object') return { unsupported: `unsupported gap value ${u}` };
    const px = typeof v === 'number' ? v : v.value;
    if (m[1] === 'x') style.gapCol = px;
    else if (m[1] === 'y') style.gapRow = px;
    else {
      style.gapRow = px;
      style.gapCol = px;
    }
    return 'ok';
  }
  if ((m = u.match(/^space-([xy])-(.+)$/))) {
    const v = parseSpacingToken(m[2]);
    if (v === null) return { unsupported: `unsupported space value ${u}` };
    const px = typeof v === 'number' ? v : v.value;
    if (m[1] === 'y') style.gapRow = px;
    else style.gapCol = px;
    return { note: `\`${u}\` mapped to Elementor flex gap (Tailwind applies it as child margins)` };
  }

  // ── padding / margin ──
  if ((m = u.match(/^([pm])([xytrblse]?)-(.+)$/))) {
    const [, kind, side, valToken] = m;
    const prefix = kind === 'p' ? 'p' : 'm';
    let val;
    if (valToken === 'auto' && kind === 'm') val = 'auto';
    else {
      const v = parseSpacingToken(valToken);
      if (v === null) return { unsupported: `unsupported spacing value ${u}` };
      if (typeof v === 'object') return { unsupported: `relative unit (${v.unit}) has no fixed px mapping in ${u}` };
      val = sign * v;
    }
    setSides(style, prefix, side, val);
    return 'ok';
  }

  // ── sizing ──
  if ((m = u.match(/^w-(.+)$/))) return applyWidth(style, 'width', m[1], sign);
  if ((m = u.match(/^max-w-(.+)$/))) return applyWidth(style, 'maxWidth', m[1], sign);
  if ((m = u.match(/^min-w-(.+)$/))) return applyWidth(style, 'minWidth', m[1], sign);
  if ((m = u.match(/^h-(.+)$/))) return applyWidth(style, 'height', m[1], sign);
  if ((m = u.match(/^min-h-(.+)$/))) return applyWidth(style, 'minHeight', m[1], sign);
  if ((m = u.match(/^max-h-(.+)$/))) return applyWidth(style, 'maxHeight', m[1], sign);

  // ── typography ──
  if ((m = u.match(/^text-(.+)$/))) {
    const val = m[1];
    if (FONT_SIZES[val]) {
      const [size, lh] = FONT_SIZES[val];
      style.fontSize = size;
      style.lineHeightEm = round(lh / size, 4);
      return 'ok';
    }
    const aligns = { left: 'left', center: 'center', right: 'right', justify: 'justify', start: 'left', end: 'right' };
    if (aligns[val]) {
      style.textAlign = aligns[val];
      return 'ok';
    }
    if (val.startsWith('[')) {
      const inner = val.slice(1, -1);
      const asLen = cssLengthToPx(inner);
      if (typeof asLen === 'number') {
        style.fontSize = asLen;
        return 'ok';
      }
      const col = parseColorString(inner);
      if (col) {
        style.textColor = col;
        return 'ok';
      }
      return { unsupported: `could not read text value ${u}` };
    }
    const col = parseColorToken(val);
    if (col) {
      style.textColor = col;
      return 'ok';
    }
    if (/^(wrap|nowrap|balance|pretty|ellipsis|clip)$/.test(val)) return { unsupported: 'text wrapping utilities have no Elementor typography control' };
    return { unsupported: `unknown text utility ${u}` };
  }
  if ((m = u.match(/^font-(.+)$/))) {
    if (FONT_WEIGHTS[m[1]]) {
      style.fontWeight = FONT_WEIGHTS[m[1]];
      return 'ok';
    }
    if (FONT_FAMILIES[m[1]]) {
      const ff = FONT_FAMILIES[m[1]];
      if (ff.family) style.fontFamily = ff.family;
      return ff.family ? 'ok' : { note: ff.note };
    }
    if (m[1].startsWith('[')) {
      style.fontFamily = m[1].slice(1, -1).replace(/['"]/g, '').split(',')[0].trim();
      return 'ok';
    }
    return { unsupported: `unknown font utility ${u}` };
  }
  if ((m = u.match(/^leading-(.+)$/))) {
    if (LINE_HEIGHTS[m[1]] !== undefined) {
      style.lineHeightEm = LINE_HEIGHTS[m[1]];
      return 'ok';
    }
    if (m[1].startsWith('[')) {
      const v = m[1].slice(1, -1);
      if (v.endsWith('em')) return void (style.lineHeightEm = parseFloat(v)), 'ok';
      const px = cssLengthToPx(v);
      if (typeof px === 'number') {
        style.lineHeightPx = px;
        return 'ok';
      }
    }
    const sp = parseSpacingToken(m[1]);
    if (typeof sp === 'number' && sp > 0) {
      style.lineHeightPx = sp;
      return 'ok';
    }
    return { unsupported: `unsupported leading value ${u}` };
  }
  if ((m = u.match(/^tracking-(.+)$/))) {
    if (TRACKING[m[1]] !== undefined) {
      style.letterSpacingEm = TRACKING[m[1]];
      return 'ok';
    }
    if (m[1].startsWith('[')) {
      const v = m[1].slice(1, -1);
      if (v.endsWith('em')) return void (style.letterSpacingEm = parseFloat(v)), 'ok';
      const px = cssLengthToPx(v);
      if (typeof px === 'number') return void (style.letterSpacingPx = px), 'ok';
    }
    return { unsupported: `unsupported tracking value ${u}` };
  }
  if (u === 'uppercase' || u === 'lowercase' || u === 'capitalize' || u === 'normal-case') return void (style.textTransform = u === 'normal-case' ? 'none' : u), 'ok';
  if (u === 'italic') return void (style.fontStyle = 'italic'), 'ok';
  if (u === 'not-italic') return void (style.fontStyle = 'normal'), 'ok';
  if (u === 'underline') return void (style.textDecoration = 'underline'), 'ok';
  if (u === 'line-through') return void (style.textDecoration = 'line-through'), 'ok';
  if (u === 'no-underline') return void (style.textDecoration = 'none'), 'ok';
  if (u === 'antialiased' || u === 'subpixel-antialiased') return { unsupported: 'font smoothing is not an Elementor setting', suggestion: 'Leave as-is; Elementor theme typography handles smoothing' };
  if (u === 'truncate' || u.startsWith('line-clamp-')) return { unsupported: 'text truncation/clamping needs custom CSS', suggestion: 'Shorten the text or add custom CSS in Elementor' };

  // ── background & gradients ──
  if ((m = u.match(/^bg-gradient-(to-.+)$/))) {
    if (GRADIENT_DIRECTIONS[m[1]] !== undefined) {
      style.gradAngle = GRADIENT_DIRECTIONS[m[1]];
      return 'ok';
    }
    return { unsupported: `unknown gradient direction ${u}` };
  }
  if ((m = u.match(/^(from|via|to)-(.+)$/))) {
    const col = parseColorToken(m[2]);
    if (!col) return { unsupported: `unknown gradient stop ${u}` };
    if (m[1] === 'from') style.gradFrom = col;
    if (m[1] === 'via') style.gradVia = col;
    if (m[1] === 'to') style.gradTo = col;
    return 'ok';
  }
  if ((m = u.match(/^bg-(.+)$/))) {
    const val = m[1];
    if (val === 'none') return 'ok';
    if (/^(cover|contain|center|top|bottom|left|right|auto|fixed|local|scroll|repeat|no-repeat|repeat-x|repeat-y|origin-.*|clip-.*|opacity-\d+|blend-.*)$/.test(val)) {
      return { unsupported: 'background images/positioning are not converted (Elementor Container → Style → Background handles images)' };
    }
    const col = parseColorToken(val);
    if (col) {
      style.bgColor = col;
      return 'ok';
    }
    return { unsupported: `unknown background utility ${u}` };
  }

  // ── borders ──
  if (u === 'border') {
    style.borderT = style.borderT ?? 1;
    style.borderR = style.borderR ?? 1;
    style.borderB = style.borderB ?? 1;
    style.borderL = style.borderL ?? 1;
    style.borderStyle = style.borderStyle || 'solid';
    return 'ok';
  }
  if ((m = u.match(/^border-([xytrbl])?(-(\d+|\[[^\]]+\]))?$/))) {
    const [, side, , widthToken] = m;
    let px = 1;
    if (widthToken) {
      if (widthToken.startsWith('[')) px = cssLengthToPx(widthToken.slice(1, -1));
      else px = parseFloat(widthToken);
      if (!Number.isFinite(px)) return { unsupported: `unsupported border width ${u}` };
    }
    if (side === 'x') {
      style.borderL = px;
      style.borderR = px;
    } else if (side === 'y') {
      style.borderT = px;
      style.borderB = px;
    } else if (side) {
      style[`border${side.toUpperCase()}`] = px;
    } else {
      style.borderT = px;
      style.borderR = px;
      style.borderB = px;
      style.borderL = px;
    }
    if (px > 0) style.borderStyle = style.borderStyle || 'solid';
    return 'ok';
  }
  if ((m = u.match(/^border-(solid|dashed|dotted|double|none|hidden)$/))) return void (style.borderStyle = m[1]), 'ok';
  if ((m = u.match(/^border-(.+)$/))) {
    const col = parseColorToken(m[1]);
    if (col) {
      style.borderColor = col;
      return 'ok';
    }
    return { unsupported: `unknown border utility ${u}` };
  }
  if (/^divide-/.test(u)) return { unsupported: 'divide-* (child dividers) has no Elementor container control', suggestion: 'Use a Divider widget between children' };

  // ── radius ──
  if ((m = u.match(/^rounded(?:-([trbl]{1,2}))?(?:-(.+))?$/))) {
    let side = m[1] || '';
    let val = m[2];
    if (side && (RADIUS[side] !== undefined) && !/^(t|r|b|l|tl|tr|br|bl)$/.test(side)) {
      val = side;
      side = '';
    }
    let px;
    if (val === undefined) px = RADIUS[''];
    else if (RADIUS[val] !== undefined) px = RADIUS[val];
    else if (val.startsWith('[')) {
      const inner = val.slice(1, -1);
      if (inner.endsWith('%')) return { unsupported: 'percentage border radius has no fixed px mapping' };
      px = cssLengthToPx(inner);
    }
    if (typeof px !== 'number') return { unsupported: `unknown radius ${u}` };
    setRadius(style, side, px);
    return 'ok';
  }

  // ── shadows ──
  if (u === 'shadow' || (m = u.match(/^shadow-(sm|md|lg|xl|2xl|inner)$/))) {
    const key = u === 'shadow' ? '' : m[1];
    const sh = SHADOWS[key];
    if (sh.inset) return { unsupported: 'inset shadows have no Elementor box-shadow field', suggestion: 'Use a border instead, or custom CSS' };
    style.shadowX = sh.x;
    style.shadowY = sh.y;
    style.shadowBlur = sh.blur;
    style.shadowSpread = sh.spread;
    style.shadowColor = sh.color;
    return 'ok';
  }
  if (u === 'shadow-none') {
    delete style.shadowX;
    delete style.shadowY;
    delete style.shadowBlur;
    delete style.shadowSpread;
    delete style.shadowColor;
    return 'ok';
  }
  if ((m = u.match(/^shadow-\[(.+)\]$/))) {
    const parsed = parseShadowValue(m[1]);
    if (!parsed) return { unsupported: 'could not parse arbitrary shadow value' };
    if (parsed.inset) return { unsupported: 'inset shadows have no Elementor box-shadow field' };
    Object.assign(style, parsed);
    return 'ok';
  }
  if (/^shadow-(.+)$/.test(u)) return { unsupported: 'colored shadows are not mapped', suggestion: 'Pick a custom shadow color in Elementor → Advanced' };

  // ── ring → border ──
  if ((m = u.match(/^ring-(\d+|\[[^\]]+\])$/))) {
    const px = m[1].startsWith('[') ? cssLengthToPx(m[1].slice(1, -1)) : parseFloat(m[1]);
    if (typeof px !== 'number') return { unsupported: `unknown ring ${u}` };
    style.ringWidth = px;
    return { note: '`ring-*` mapped to a container Border (Elementor has no outline ring)' };
  }
  if (u === 'ring') {
    style.ringWidth = 3;
    return { note: '`ring` mapped to a container Border' };
  }
  if ((m = u.match(/^ring-(.+)$/))) {
    const col = parseColorToken(m[1]);
    if (col) {
      style.ringColor = col;
      return 'ok';
    }
    return { unsupported: `unknown ring utility ${u}` };
  }

  // ── misc no-ops / unsupported ──
  if (u === 'relative' || u === 'group' || u === 'peer' || u === 'isolate' || u === 'pointer-events-none' || u === 'cursor-pointer' || u === 'select-none') return 'noop';
  if (/^(absolute|fixed|sticky|static)$/.test(u) || /^(top|right|bottom|left|inset|z|order)-/.test(u) || /^translate-|^scale-|^rotate-|^transform|^origin-/.test(u)) {
    return { unsupported: 'positioning/transforms are not exported (Elementor containers flow in order)', suggestion: 'Re-position the element in Elementor or overlay it manually' };
  }
  if (/^(overflow|opacity|transition|duration|ease|delay|animate|cursor|will-change|backdrop|blur|brightness|contrast|saturate|grayscale|invert|sepia|drop-shadow|mix-blend|filter|clip-path|aspect|object|align|float|clear|table|columns|break|box-|outline|accent|caret|resize|snap|touch|scroll|overscroll|line-clamp|indent|whitespace|break-words|break-all|list-|decoration|underline-offset|from-|ring-offset|stroke|fill)/.test(u)) {
    if (/^decoration-|^underline-offset-/.test(u)) return { unsupported: 'text decoration styling beyond underline has no Elementor control' };
    if (/^overflow-/.test(u)) return { unsupported: 'overflow clipping is not an Elementor container control', suggestion: 'Set overflow in Elementor → Advanced → Custom CSS if needed' };
    if (/^opacity-/.test(u)) return { unsupported: 'opacity is not mapped', suggestion: 'Pick an rgba color for the background instead' };
    if (/^object-|^aspect-/.test(u)) return { unsupported: 'image fit/aspect utilities are not mapped', suggestion: 'Set image Size / Object Fit in the Elementor Image widget' };
    if (/^(list-|align-|whitespace|break-|indent-)/.test(u)) return { unsupported: `text flow utility ${u} is not mapped` };
    if (/^(transition|duration|ease|delay|animate|will-change)/.test(u)) return { unsupported: 'animations/transitions are not exported to Elementor' };
    return { unsupported: `utility ${u} has no Elementor setting` };
  }
  return { unsupported: `unknown class "${token}" (not a supported Tailwind utility)` };
}

function applyWidth(style, key, valToken, sign) {
  // key: width | maxWidth | minWidth | height | minHeight | maxHeight
  let unit = null;
  let size = null;
  const tok = valToken;
  if (tok === 'full') [size, unit] = [100, '%'];
  else if (tok === 'screen') [size, unit] = [100, key.includes('Width') ? 'vw' : 'vh'];
  else if (tok === 'auto') return void (style[`${key}Unit`] = 'auto'), 'ok';
  else if (tok === 'none') return void (style[`${key}Unit`] = 'none'), 'ok';
  else if (tok === 'min' || tok === 'max' || tok === 'fit') return { unsupported: `intrinsic size ${tok} has no fixed px mapping` };
  else if (tok.startsWith('[')) {
    const v = cssLengthToPx(tok.slice(1, -1));
    if (v === null) return { unsupported: `unsupported size value ${tok}` };
    if (v === 'auto') return void (style[`${key}Unit`] = 'auto'), 'ok';
    if (typeof v === 'object') [size, unit] = [v.value, v.unit];
    else [size, unit] = [v, 'px'];
  } else {
    const frac = fractionToPercent(tok);
    if (frac !== null) [size, unit] = [frac, '%'];
    else if (key === 'maxWidth' && MAX_WIDTHS[tok] !== undefined) [size, unit] = [MAX_WIDTHS[tok], 'px'];
    else if (key === 'maxWidth' && tok === 'prose') [size, unit] = [720, 'px'];
    else {
      const sp = parseSpacingToken(tok);
      if (typeof sp === 'number') [size, unit] = [sp, 'px'];
      else return { unsupported: `unsupported size value ${tok}` };
    }
  }
  if (sign < 0) size = -size;
  style[`${key}Unit`] = unit;
  style[`${key}Size`] = size;
  return 'ok';
}

function parseShadowValue(inner) {
  // Tailwind arbitrary: shadow-[0_10px_30px_rgba(15,23,42,0.08)] — underscores are spaces
  const raw = inner.replace(/_/g, ' ').trim();
  const inset = /\binset\b/.test(raw);
  const colorMatch = raw.match(/(rgba?\([^)]*\)|#[0-9a-f]{3,8}|[a-z]+)$/i);
  const color = colorMatch ? parseColorString(colorMatch[1]) : null;
  const nums = raw.replace(/rgba?\([^)]*\)/i, '').replace(/\binset\b/, '').replace(/#[0-9a-f]{3,8}/i, '').trim().split(/\s+/).map(cssLengthToPx);
  if (nums.length < 2 || nums.some((n) => typeof n !== 'number')) return null;
  const [x, y, blur = 0, spread = 0] = nums;
  return { shadowX: x, shadowY: y, shadowBlur: blur, shadowSpread: spread, shadowColor: color || 'rgba(0,0,0,0.1)', shadowInset: inset };
}

/* ────────────────────────────── CSS declarations (inline style + <style>) ────────────────────────────── */

export function applyCssDecl(style, propRaw, valueRaw) {
  const prop = propRaw.trim().toLowerCase();
  const value = String(valueRaw).replace(/!important/i, '').trim();
  const low = value.toLowerCase();
  const px4 = (v) => v.split(/\s+/).map(cssLengthToPx);
  const setAll = (prefix, vals) => {
    const [t, r = t, b = t, l = r] = vals;
    setSides(style, prefix, '', null);
    style[`${prefix}t`] = t;
    style[`${prefix}r`] = r;
    style[`${prefix}b`] = b;
    style[`${prefix}l`] = l;
  };
  let m;
  if (prop === 'color') {
    const c = parseColorString(low);
    if (c) style.textColor = c;
    return true;
  }
  if (prop === 'background-color') {
    const c = parseColorString(low);
    if (c) style.bgColor = c;
    return true;
  }
  if (prop === 'background' || prop === 'background-image') {
    const grad = low.match(/linear-gradient\(([^)]+)\)/);
    if (grad) {
      const parts = grad[1].split(',').map((p) => p.trim());
      let angle = 180;
      if (/deg$/.test(parts[0])) angle = parseFloat(parts.shift());
      const cols = parts.map((p) => parseColorString(p.split(/\s+/)[0])).filter(Boolean);
      if (cols.length >= 2) {
        style.gradAngle = angle;
        style.gradFrom = cols[0];
        style.gradTo = cols[cols.length - 1];
        if (cols.length > 2) style.gradVia = cols[1];
      }
      return true;
    }
    const c = parseColorString(low);
    if (c) style.bgColor = c;
    return true;
  }
  if (prop === 'font-size') {
    const v = cssLengthToPx(low);
    if (typeof v === 'number') style.fontSize = v;
    return true;
  }
  if (prop === 'font-weight') {
    const map = { normal: '400', bold: '700' };
    style.fontWeight = map[low] || String(parseInt(low, 10) || 400);
    return true;
  }
  if (prop === 'font-family') {
    style.fontFamily = value.split(',')[0].trim().replace(/['"]/g, '');
    return true;
  }
  if (prop === 'font-style') {
    style.fontStyle = low;
    return true;
  }
  if (prop === 'line-height') {
    if (/^[\d.]+$/.test(low)) style.lineHeightEm = parseFloat(low);
    else {
      const v = cssLengthToPx(low);
      if (typeof v === 'number' && v > 0) style.lineHeightPx = v;
    }
    return true;
  }
  if (prop === 'letter-spacing') {
    if (low.endsWith('em')) style.letterSpacingEm = parseFloat(low);
    else {
      const v = cssLengthToPx(low);
      if (typeof v === 'number') style.letterSpacingPx = v;
    }
    return true;
  }
  if (prop === 'text-align') {
    if (['left', 'center', 'right', 'justify'].includes(low)) style.textAlign = low;
    return true;
  }
  if (prop === 'text-transform') {
    style.textTransform = low === 'none' ? 'none' : low;
    return true;
  }
  if (prop === 'text-decoration' || prop === 'text-decoration-line') {
    style.textDecoration = low.split(/\s+/)[0];
    return true;
  }
  if (prop === 'display') {
    const map = { flex: 'flex', 'inline-flex': 'inline-flex', grid: 'grid', 'inline-grid': 'inline-grid', block: 'block', 'inline-block': 'inline-block', inline: 'inline', none: 'none' };
    if (map[low]) style.display = map[low];
    style.hidden = low === 'none';
    return true;
  }
  if (prop === 'flex-direction') {
    style.flexDirection = low;
    return true;
  }
  if (prop === 'flex-wrap') {
    style.flexWrap = low;
    return true;
  }
  if (prop === 'justify-content') {
    const j = justifyMap(low);
    if (j) style.justifyContent = j;
    return true;
  }
  if (prop === 'align-items') {
    const a = alignMap(low);
    if (a) style.alignItems = a;
    return true;
  }
  if (prop === 'align-self') {
    const a = alignMap(low);
    if (a) style.alignSelf = a;
    return true;
  }
  if (prop === 'gap' || prop === 'row-gap' || prop === 'column-gap') {
    const vals = px4(low);
    if (prop === 'gap') {
      const r = typeof vals[0] === 'number' ? vals[0] : null;
      const c = typeof (vals[1] ?? vals[0]) === 'number' ? (vals[1] ?? vals[0]) : null;
      if (r !== null) style.gapRow = r;
      if (c !== null) style.gapCol = c;
    } else if (prop === 'row-gap' && typeof vals[0] === 'number') style.gapRow = vals[0];
    else if (prop === 'column-gap' && typeof vals[0] === 'number') style.gapCol = vals[0];
    return true;
  }
  if (prop === 'padding' || prop === 'margin') {
    const vals = px4(low);
    if (vals.some((v) => v === null)) return false;
    setAll(prop === 'padding' ? 'p' : 'm', vals);
    return true;
  }
  if ((m = prop.match(/^(padding|margin)-(top|right|bottom|left)$/))) {
    const side = { top: 't', right: 'r', bottom: 'b', left: 'l' }[m[2]];
    const v = cssLengthToPx(low);
    if (v === null) return false;
    style[`${m[1] === 'padding' ? 'p' : 'm'}${side}`] = v;
    return true;
  }
  if ((m = prop.match(/^(width|max-width|min-width|height|min-height|max-height)$/))) {
    const key = { width: 'width', 'max-width': 'maxWidth', 'min-width': 'minWidth', height: 'height', 'min-height': 'minHeight', 'max-height': 'maxHeight' }[m[1]];
    const v = cssLengthToPx(low);
    if (v === 'auto') style[`${key}Unit`] = 'auto';
    else if (v === null) return false;
    else if (typeof v === 'object') {
      style[`${key}Size`] = v.value;
      style[`${key}Unit`] = v.unit;
    } else {
      style[`${key}Size`] = v;
      style[`${key}Unit`] = 'px';
    }
    return true;
  }
  if (prop === 'border' || prop === 'border-width') {
    const parts = low.split(/\s+/);
    let width = 1;
    let styleName = 'solid';
    let color = null;
    for (const p of parts) {
      const w = cssLengthToPx(p);
      if (typeof w === 'number' && !/^#|^rgb/.test(p)) width = w;
      else if (['solid', 'dashed', 'dotted', 'double', 'none'].includes(p)) styleName = p;
      else {
        const c = parseColorString(p);
        if (c) color = c;
      }
    }
    style.borderT = width;
    style.borderR = width;
    style.borderB = width;
    style.borderL = width;
    style.borderStyle = styleName;
    if (color) style.borderColor = color;
    return true;
  }
  if ((m = prop.match(/^border-(top|right|bottom|left)-(width|color|style)$/))) {
    const side = { top: 'T', right: 'R', bottom: 'B', left: 'L' }[m[1]];
    if (m[2] === 'width') {
      const v = cssLengthToPx(low);
      if (typeof v === 'number') style[`border${side}`] = v;
    } else if (m[2] === 'color') {
      const c = parseColorString(low);
      if (c) style.borderColor = c;
    } else style.borderStyle = low;
    return true;
  }
  if (prop === 'border-color') {
    const c = parseColorString(low);
    if (c) style.borderColor = c;
    return true;
  }
  if (prop === 'border-style') {
    style.borderStyle = low;
    return true;
  }
  if (prop === 'border-radius') {
    const vals = px4(low);
    if (vals.some((v) => typeof v !== 'number')) return false;
    const [tl, tr = tl, br = tl, bl = tr] = vals;
    style.radiusTL = tl;
    style.radiusTR = tr;
    style.radiusBR = br;
    style.radiusBL = bl;
    return true;
  }
  if (prop === 'box-shadow') {
    if (low === 'none') {
      delete style.shadowX;
      return true;
    }
    const parsed = parseShadowValue(value);
    if (parsed && !parsed.inset) {
      Object.assign(style, parsed);
      return true;
    }
    return false;
  }
  return false;
}

/* ────────────────────────────── stylesheet parsing ────────────────────────────── */

function parseCssBlocks(css) {
  const blocks = [];
  const clean = String(css).replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0;
  const n = clean.length;
  while (i < n) {
    const open = clean.indexOf('{', i);
    if (open === -1) break;
    const selector = clean.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < n && depth > 0) {
      if (clean[j] === '{') depth++;
      else if (clean[j] === '}') depth--;
      j++;
    }
    const body = clean.slice(open + 1, j - 1);
    if (selector && !selector.startsWith('@')) blocks.push({ selector, body });
    i = j;
  }
  return blocks;
}

function collectCssRules(html) {
  const rules = [];
  const re = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;
  let m;
  while ((m = re.exec(String(html)))) {
    for (const block of parseCssBlocks(m[1])) {
      const decls = parseDeclList(block.body);
      if (!decls.length) continue;
      for (const sel of block.selector.split(',').map((s) => s.trim()).filter(Boolean)) {
        const compound = parseCompoundSelector(sel);
        if (compound) rules.push({ ...compound, decls, raw: sel });
      }
    }
  }
  return rules;
}

function parseDeclList(body) {
  const out = [];
  for (const part of String(body).split(';')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const prop = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (prop && value) out.push([prop, value]);
  }
  return out;
}

/** Only single compound selectors (tag, .class, #id, tag.class) are matched — no descendant combinators. */
function parseCompoundSelector(sel) {
  if (/[\s>+~:]/.test(sel)) return null;
  const m = sel.match(/^([a-zA-Z][a-zA-Z0-9-]*)?((?:\.[a-zA-Z0-9_-]+)*)(#[a-zA-Z0-9_-]+)?$/);
  if (!m) return null;
  const tag = (m[1] || '').toLowerCase() || null;
  const classes = m[2] ? m[2].split('.').filter(Boolean) : [];
  const id = m[3] ? m[3].slice(1) : null;
  if (!tag && !classes.length && !id) return null;
  return { tag, classes, id };
}

/* ────────────────────────────── element id generator ────────────────────────────── */

function createIdGen(seed = 0x1f2e3d4c) {
  let state = seed >>> 0 || 1;
  const used = new Set();
  const next = () => {
    for (let tries = 0; tries < 1000; tries++) {
      state ^= state << 13;
      state >>>= 0;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      const id = (state >>> 0).toString(16).padStart(8, '0');
      if (!used.has(id)) {
        used.add(id);
        return id;
      }
    }
    throw new ElemPortError('ID_EXHAUSTED', 'Could not generate a unique element id');
  };
  return { next };
}

/* ────────────────────────────── conversion context ────────────────────────────── */

function createContext({ title, type, seed }) {
  const warnings = new Map();
  const unsupported = new Map();
  const notes = new Map();
  return {
    title: title || 'ElemPort Template',
    type: type || 'page',
    ids: createIdGen(seed),
    warnings,
    unsupported,
    notes,
    cssRules: [],
    stats: { widgets: 0, containers: 0, widgetTypes: {} },
    warn(code, message, count = 1) {
      const cur = warnings.get(code + '|' + message);
      if (cur) cur.count += count;
      else warnings.set(code + '|' + message, { code, message, count });
    },
    flag(token, info) {
      const reason = typeof info === 'string' ? info : info.unsupported;
      const suggestion = typeof info === 'string' ? undefined : info.suggestion;
      const cur = unsupported.get(token);
      if (cur) cur.count += 1;
      else unsupported.set(token, { class: token, count: 1, reason, suggestion });
    },
    note(text, count = 1) {
      const cur = notes.get(text);
      if (cur) cur.count += count;
      else notes.set(text, { message: text, count });
    },
  };
}

/* ────────────────────────────── node style resolution ────────────────────────────── */

const BUCKET_BY_VARIANT = { hover: 'hover', focus: 'focus', 'focus-visible': 'focus' };
const UNSUPPORTED_VARIANTS = new Set(['dark', 'group-hover', 'group-focus', 'peer-hover', 'peer-focus', 'active', 'visited', 'disabled', 'first', 'last', 'odd', 'even', 'before', 'after', 'placeholder', 'selection', 'open', 'checked', 'focus-within', 'motion-safe', 'motion-reduce', 'print', 'rtl', 'ltr', 'aria-selected', 'data-[state=open]']);

function resolveNodeStyle(node, ctx) {
  const buckets = createBuckets();
  const classes = String(node.attrs?.class ?? '').split(/\s+/).filter(Boolean);
  const tag = node.tag.toLowerCase();

  // 1) <style> rules: tag first, then class rules in source order
  for (const rule of ctx.cssRules) {
    let match = true;
    if (rule.tag && rule.tag !== tag) match = false;
    if (match && rule.id && rule.id !== node.attrs?.id) match = false;
    if (match && rule.classes.length && !rule.classes.every((c) => classes.includes(c))) match = false;
    if (!match) continue;
    for (const [prop, value] of rule.decls) applyCssDecl(buckets.base, prop, value);
  }

  // 2) tailwind utility classes
  const custom = [];
  for (const raw of classes) {
    const parts = raw.split(':');
    const utility = parts.pop();
    const variants = parts;
    if (variants.length === 0) {
      const res = applyTailwindUtility(buckets.base, utility);
      if (res === 'ok' || res === 'noop') continue;
      if (res && res.unsupported) ctx.flag(raw, res);
      else if (res && res.note) ctx.note(res.note);
      continue;
    }
    const variant = variants[0];
    if (variants.length === 1 && RESPONSIVE_VARIANTS.includes(variant)) {
      // Free edition: desktop styles only. Still record unsupported utilities so the report can explain them.
      const tmp = {};
      const res = applyTailwindUtility(tmp, utility);
      if (res && res.unsupported) ctx.flag(raw, res);
      ctx.note('Responsive prefixes (sm:, md:, lg:, xl:, 2xl:) are a Pro feature — desktop styles exported in Free');
      continue;
    }
    if (variants.length > 1 || variants.some((v) => !BUCKET_BY_VARIANT[v])) {
      if (variants.some((v) => UNSUPPORTED_VARIANTS.has(v) || v.startsWith('group-') || v.startsWith('peer-') || v.startsWith('data-') || v.startsWith('aria-') || v.startsWith('['))) {
        ctx.flag(raw, { unsupported: `variant \`${variants.join(':')}:\` is not mapped to Elementor`, suggestion: 'Recreate state styles in Elementor (hover, responsive, custom CSS)' });
      } else {
        ctx.flag(raw, { unsupported: `combined/unknown variant ${variants.join(':')}:` });
      }
      continue;
    }
    const bucket = buckets[BUCKET_BY_VARIANT[variant]];
    const res = applyTailwindUtility(bucket, utility);
    if (res === 'ok' || res === 'noop') continue;
    if (res && res.unsupported) ctx.flag(raw, res);
    else if (res && res.note) ctx.note(res.note);
  }

  // 3) inline style attribute (highest priority)
  const inline = node.attrs?.style;
  if (inline) {
    for (const [prop, value] of parseDeclList(inline)) {
      if (!applyCssDecl(buckets.base, prop, value)) ctx.note(`Inline style \`${prop}: ${value}\` has no Elementor mapping and was skipped`);
    }
  }

  // 4) custom classes (not Tailwind, no <style> rule) — informational
  for (const raw of classes) {
    if (raw.includes(':')) continue;
    if (isKnownTailwind(raw)) continue;
    if (ctx.cssRules.some((r) => r.classes.includes(raw))) continue;
    if (/^(btn|button|cta|card|badge|tag|chip|nav|hero|wrapper|inner|panel|box|container-fluid|row|col|grid-)/i.test(raw)) custom.push(raw);
  }
  return { buckets, custom, classes };
}

function isKnownTailwind(token) {
  const probe = {};
  const res = applyTailwindUtility(probe, token.replace(/^-/, ''));
  return res === 'ok' || res === 'noop' || (res && res.note !== undefined && res.unsupported === undefined);
}

/* ────────────────────────────── finalized desktop style ────────────────────────────── */

function resolveFinalStyle(buckets) {
  // Free edition: desktop styles only. Screen-prefixed classes are reported in resolveNodeStyle, never applied.
  return { desktop: buckets.base, hover: buckets.hover, focus: buckets.focus };
}

/* ────────────────────────────── Elementor helpers ────────────────────────────── */

function dim(top, right, bottom, left, unit = 'px') {
  const f = (v) => (v === 'auto' || v === 'none' ? String(v) : String(typeof v === 'number' ? round(v) : v));
  const t = f(top);
  const r = f(right);
  const b = f(bottom);
  const l = f(left);
  return { unit, top: t, right: r, bottom: b, left: l, isLinked: t === r && r === b && b === l };
}

function slider(size, unit = 'px') {
  return { unit, size: round(size), sizes: [] };
}

function has(obj, key) {
  return obj[key] !== undefined && obj[key] !== null;
}

function sidesFrom(style, p) {
  return [style[`${p}t`] ?? 0, style[`${p}r`] ?? 0, style[`${p}b`] ?? 0, style[`${p}l`] ?? 0];
}

function mapHtmlTag(tag) {
  const t = String(tag || '').toLowerCase();
  if (ELEMENTOR_HTML_TAGS.has(t)) return t;
  return 'div';
}

function buildContainerCore(style, ctx, node, isRoot) {
  const s = {};
  const display = style.display || 'block';
  const isFlexy = display === 'flex' || display === 'inline-flex' || display === 'grid' || display === 'inline-grid';
  let direction = style.flexDirection || (isFlexy ? 'row' : 'column');
  if (display === 'grid' || display === 'inline-grid') {
    direction = 'row';
    s.flex_wrap = 'wrap';
  }
  s.flex_direction = direction;
  if (style.flexWrap) s.flex_wrap = style.flexWrap;
  if (style.justifyContent) s.flex_justify_content = style.justifyContent;
  if (style.alignItems) s.flex_align_items = style.alignItems;
  if (has(style, 'gapRow') || has(style, 'gapCol')) {
    const row = style.gapRow ?? style.gapCol ?? 0;
    const col = style.gapCol ?? style.gapRow ?? 0;
    s.flex_gap = { unit: 'px', column: String(round(col)), row: String(round(row)), isLinked: round(row) === round(col) };
  }
  const [pt, pr, pb, pl] = sidesFrom(style, 'p');
  s.padding = dim(pt, pr, pb, pl);
  if (['mt', 'mr', 'mb', 'ml'].some((k) => has(style, k))) {
    const [mt, mr, mb, ml] = sidesFrom(style, 'm');
    s.margin = dim(mt, mr, mb, ml);
  }
  // width / max-width
  const maxW = has(style, 'maxWidthSize') ? { size: style.maxWidthSize, unit: style.maxWidthUnit } : null;
  if (isRoot) {
    if (maxW) {
      if (maxW.unit === '%' && maxW.size >= 100) {
        s.content_width = 'full';
      } else if (maxW.unit === 'px') {
        s.content_width = 'boxed';
        s.boxed_width = slider(maxW.size, 'px');
      }
    }
    if (has(style, 'widthSize') && style.widthUnit === '%' && style.widthSize < 100) s.width = slider(style.widthSize, '%');
  } else {
    if (has(style, 'widthSize')) {
      if (style.widthUnit === 'auto') {
        /* leave default */
      } else if (style.widthUnit === '%' || style.widthUnit === 'px') {
        s.width = slider(style.widthSize, style.widthUnit);
      }
    } else if (maxW && maxW.unit === 'px') {
      s.width = slider(maxW.size, 'px');
      ctx.note('max-w-* on an inner container is applied as a fixed width (px) — Elementor containers have no max-width control');
    }
  }
  if (has(style, 'minHeightSize')) {
    const unit = ['px', 'vh', '%'].includes(style.minHeightUnit) ? style.minHeightUnit : 'px';
    s.min_height = slider(style.minHeightSize, unit);
  }
  // background
  if (has(style, 'gradFrom') && has(style, 'gradTo')) {
    s.background_background = 'gradient';
    s.background_color = style.gradFrom;
    s.background_color_b = style.gradTo;
    s.background_gradient_type = 'linear';
    s.background_gradient_angle = slider(style.gradAngle ?? 180, 'deg');
    if (has(style, 'gradVia')) ctx.note('Three-stop gradients: the `via-*` stop is dropped (Elementor gradients have two colors)');
  } else if (has(style, 'bgColor')) {
    s.background_background = 'classic';
    s.background_color = style.bgColor;
  }
  // border
  const bw = style.ringWidth && !has(style, 'borderT') ? style.ringWidth : null;
  const b = {
    t: bw ?? style.borderT ?? 0,
    r: bw ?? style.borderR ?? 0,
    b: bw ?? style.borderB ?? 0,
    l: bw ?? style.borderL ?? 0,
  };
  if (b.t || b.r || b.b || b.l) {
    s.border_border = style.borderStyle && style.borderStyle !== 'none' ? style.borderStyle : 'solid';
    s.border_width = dim(b.t, b.r, b.b, b.l);
    const bc = style.borderColor || style.ringColor;
    if (bc) s.border_color = bc;
  }
  // radius
  if (['radiusTL', 'radiusTR', 'radiusBR', 'radiusBL'].some((k) => has(style, k))) {
    s.border_radius = dim(style.radiusTL ?? 0, style.radiusTR ?? 0, style.radiusBR ?? 0, style.radiusBL ?? 0);
  }
  // shadow
  if (has(style, 'shadowY')) {
    s.box_shadow_box_shadow_type = 'yes';
    s.box_shadow_box_shadow = {
      horizontal: round(style.shadowX ?? 0),
      vertical: round(style.shadowY ?? 0),
      blur: round(style.shadowBlur ?? 0),
      spread: round(style.shadowSpread ?? 0),
      color: style.shadowColor || 'rgba(0,0,0,0.1)',
    };
  }
  if (node && isRoot) s.html_tag = mapHtmlTag(node.tag);
  else if (node) s.html_tag = mapHtmlTag(node.tag);
  return s;
}

/* ────────────────────────────── inline HTML serialization ────────────────────────────── */

function inlineStyleFromClasses(node, ctx) {
  const { buckets } = resolveNodeStyle(node, ctx);
  const s = buckets.base;
  const css = [];
  if (s.textColor) css.push(`color:${s.textColor}`);
  if (s.bgColor) css.push(`background-color:${s.bgColor}`);
  if (s.fontSize) css.push(`font-size:${s.fontSize}px`);
  if (s.fontWeight) css.push(`font-weight:${s.fontWeight}`);
  if (s.textDecoration === 'underline') css.push('text-decoration:underline');
  if (s.textDecoration === 'line-through') css.push('text-decoration:line-through');
  if (s.fontStyle === 'italic') css.push('font-style:italic');
  if (s.textTransform && s.textTransform !== 'none') css.push(`text-transform:${s.textTransform}`);
  if (s.letterSpacingEm) css.push(`letter-spacing:${s.letterSpacingEm}em`);
  if (s.radiusTL) css.push(`border-radius:${s.radiusTL}px`);
  if (['pt', 'pr', 'pb', 'pl'].some((k) => has(s, k))) css.push(`padding:${s.pt ?? 0}px ${s.pr ?? 0}px ${s.pb ?? 0}px ${s.pl ?? 0}px`);
  if (['mt', 'mr', 'mb', 'ml'].some((k) => has(s, k))) css.push(`margin:${s.mt ?? 0}px ${s.mr ?? 0}px ${s.mb ?? 0}px ${s.ml ?? 0}px`);
  if (s.textAlign) css.push(`text-align:${s.textAlign}`);
  return css.join(';');
}

function serializeInline(nodes, ctx) {
  let out = '';
  for (const node of nodes) {
    if (node.type === 'text') {
      out += escapeHtml(collapseWsKeepBreaks(node.text));
      continue;
    }
    const tag = node.tag.toLowerCase();
    if (SKIP_TAGS.has(tag)) continue;
    if (tag === 'br') {
      out += '<br />';
      continue;
    }
    if (tag === 'img') {
      const src = node.attrs.src || '';
      const alt = node.attrs.alt || '';
      ctx.note('Inline <img> inside a text block was skipped — use an Image widget instead');
      out += src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />` : '';
      continue;
    }
    const inner = serializeInline(node.children, ctx);
    if (tag === 'strong' || tag === 'b') out += `<strong>${inner}</strong>`;
    else if (tag === 'em' || tag === 'i') out += `<em>${inner}</em>`;
    else if (tag === 'u') out += `<u>${inner}</u>`;
    else if (tag === 's' || tag === 'del') out += `<s>${inner}</s>`;
    else if (tag === 'code') out += `<code>${inner}</code>`;
    else if (tag === 'mark') out += `<mark>${inner}</mark>`;
    else if (tag === 'a') {
      const href = node.attrs.href ? ` href="${escapeHtml(node.attrs.href)}"` : '';
      const target = node.attrs.target === '_blank' ? ' target="_blank" rel="noopener"' : '';
      out += `<a${href}${target}>${inner}</a>`;
    } else {
      const style = inlineStyleFromClasses(node, ctx);
      out += style ? `<span style="${escapeHtml(style)}">${inner}</span>` : inner;
    }
  }
  return out;
}

function collapseWsKeepBreaks(text) {
  return String(text).replace(/[ \t\r\n]+/g, ' ');
}

/* ────────────────────────────── widget builders ────────────────────────────── */

function typographySettings(style, prefix) {
  const s = {};
  if (has(style, 'fontSize')) {
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_font_size`] = slider(style.fontSize, 'px');
  }
  if (has(style, 'fontWeight')) {
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_font_weight`] = String(style.fontWeight);
  }
  if (has(style, 'lineHeightEm') || has(style, 'lineHeightPx')) {
    s[`${prefix}_typography`] = 'custom';
    let em = style.lineHeightEm;
    if (em === undefined && has(style, 'lineHeightPx') && has(style, 'fontSize') && style.fontSize > 0) em = round(style.lineHeightPx / style.fontSize, 4);
    if (em === undefined) em = round(style.lineHeightPx / 16, 4);
    s[`${prefix}_line_height`] = slider(em, 'em');
  }
  if (has(style, 'letterSpacingEm') || has(style, 'letterSpacingPx')) {
    let px = style.letterSpacingPx;
    if (px === undefined) {
      const base = style.fontSize ?? 16;
      px = round(style.letterSpacingEm * base, 2);
    }
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_letter_spacing`] = slider(px, 'px');
  }
  if (has(style, 'textTransform')) {
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_text_transform`] = style.textTransform;
  }
  if (has(style, 'fontStyle')) {
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_font_style`] = style.fontStyle;
  }
  if (has(style, 'textDecoration') && style.textDecoration !== 'none') {
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_text_decoration`] = style.textDecoration;
  }
  if (has(style, 'fontFamily')) {
    s[`${prefix}_typography`] = 'custom';
    s[`${prefix}_font_family`] = style.fontFamily;
  }
  return s;
}

function widgetAdvanced(style, s) {
  if (['mt', 'mr', 'mb', 'ml'].some((k) => has(style, k))) {
    const [mt, mr, mb, ml] = sidesFrom(style, 'm');
    s._margin = dim(mt, mr, mb, ml);
  }
  if (['pt', 'pr', 'pb', 'pl'].some((k) => has(style, k))) {
    const [pt, pr, pb, pl] = sidesFrom(style, 'p');
    s._padding = dim(pt, pr, pb, pl);
  }
}

function buildHeading(node, fin, ctx) {
  const d = fin.desktop;
  const s = {};
  s.title = collapseWs(keepHeadingBreaks(node));
  s.header_size = node.tag.toLowerCase();
  const linkNode = node.children.find((c) => c.type === 'element' && c.tag === 'a' && c.attrs.href) || (node.attrs.href ? node : null);
  if (linkNode) s.link = { url: linkNode.attrs.href || '#', is_external: linkNode.attrs.target === '_blank' ? 'on' : '', nofollow: '' };
  if (d.textAlign) s.align = d.textAlign;
  if (d.textColor) s.title_color = d.textColor;
  Object.assign(s, typographySettings(d, 'typography'));
  widgetAdvanced(d, s);
  if (has(d, 'maxWidthSize')) ctx.note('max-w-* on headings is not exported — size the Heading widget width in Elementor (Advanced → Width) if needed');
  // inline styled children note
  if (node.children.some((c) => c.type === 'element' && c.tag !== 'br' && (c.attrs?.class || c.tag !== 'a'))) {
    ctx.note('Inline styling inside headings is flattened to plain text — style the Heading widget in Elementor');
  }
  return s;
}

function keepHeadingBreaks(node) {
  let out = '';
  for (const c of node.children ?? []) {
    if (c.type === 'text') out += c.text;
    else if (c.tag === 'br') out += ' ';
    else out += keepHeadingBreaks(c);
  }
  return out;
}

function buildTextEditor(nodes, fin, ctx, extra = {}) {
  const d = fin.desktop;
  const editorHtml = `<p>${serializeInline(nodes, ctx)}</p>`;
  const s = { editor: editorHtml };
  if (d.textAlign) s.align = d.textAlign;
  if (d.textColor) s.text_color = d.textColor;
  Object.assign(s, typographySettings(d, 'typography'));
  widgetAdvanced(d, s);
  Object.assign(s, extra);
  if (has(d, 'maxWidthSize')) ctx.note('max-w-* on text widgets is not exported — size the text widget width in Elementor (Advanced → Width) if the line length matters');
  return s;
}

function buildButton(node, fin, ctx) {
  const d = fin.desktop;
  const hover = fin.hover;
  const text = collapseWs(textContent(node));
  const href = node.tag === 'a' ? node.attrs.href || '#' : '';
  const s = {};
  s.text = text;
  if (href) s.link = { url: href, is_external: node.attrs.target === '_blank' ? 'on' : '', nofollow: /nofollow/.test(node.attrs.rel || '') ? 'on' : '' };
  s.size = 'md';
  // alignment
  let align = null;
  if (d.textAlign === 'center' || d.alignSelf === 'center') align = 'center';
  else if (d.textAlign === 'right' || d.alignSelf === 'flex-end') align = 'right';
  else if (d.textAlign === 'left' || d.alignSelf === 'flex-start') align = 'left';
  if (d.ml === 'auto' && d.mr === 'auto') align = 'center';
  if (align) s.align = align;
  if (d.textColor) s.button_text_color = d.textColor;
  if (has(d, 'gradFrom') && has(d, 'gradTo')) {
    s.background_background = 'gradient';
    s.background_color = d.gradFrom;
    s.background_color_b = d.gradTo;
    s.background_gradient_type = 'linear';
    s.background_gradient_angle = slider(d.gradAngle ?? 90, 'deg');
  } else if (d.bgColor) {
    s.background_background = 'classic';
    s.background_color = d.bgColor;
  }
  // hover/focus basics (free)
  if (hover.bgColor && !(has(hover, 'gradFrom'))) s.button_background_hover_color = hover.bgColor;
  if (hover.textColor) s.button_hover_color = hover.textColor;
  if (hover.borderColor) s.button_hover_border_color = hover.borderColor;
  if (hover.gradFrom) {
    s.button_background_hover_color = hover.gradFrom;
  }
  if (d.borderT || d.borderR || d.borderB || d.borderL) {
    s.border_border = d.borderStyle && d.borderStyle !== 'none' ? d.borderStyle : 'solid';
    s.border_width = dim(d.borderT ?? 0, d.borderR ?? 0, d.borderB ?? 0, d.borderL ?? 0);
    if (d.borderColor) s.border_color = d.borderColor;
  }
  if (['radiusTL', 'radiusTR', 'radiusBR', 'radiusBL'].some((k) => has(d, k))) {
    s.border_radius = dim(d.radiusTL ?? 0, d.radiusTR ?? 0, d.radiusBR ?? 0, d.radiusBL ?? 0);
  }
  if (['pt', 'pr', 'pb', 'pl'].some((k) => has(d, k))) {
    const [pt, pr, pb, pl] = sidesFrom(d, 'p');
    s.text_padding = dim(pt, pr, pb, pl);
  }
  Object.assign(s, typographySettings(d, 'typography'));
  if (['mt', 'mr', 'mb', 'ml'].some((k) => has(d, k))) {
    const [mt, mr, mb, ml] = sidesFrom(d, 'm');
    // mx-auto already expressed as align; keep explicit margins otherwise
    const clean = [mt === 'auto' ? 0 : mt, mr === 'auto' ? 0 : mr, mb === 'auto' ? 0 : mb, ml === 'auto' ? 0 : ml];
    if (clean.some((v) => v)) s._margin = dim(clean[0], clean[1], clean[2], clean[3]);
  }
  if (d.widthUnit === '%' && d.widthSize >= 100) {
    ctx.note('Full-width buttons (w-full): set Width 100% on the Button widget in Elementor (Advanced → Width)');
  }
  if (d.shadowY !== undefined) ctx.note('Button box-shadow has no native Button control — add a shadow in Elementor → Advanced → Box Shadow is not available on buttons; use a container');
  return s;
}

function buildImage(node, fin, ctx) {
  const d = fin.desktop;
  const src = node.attrs.src || node.attrs['data-src'] || '';
  const alt = node.attrs.alt || '';
  const s = {};
  s.image = { url: src, id: '', alt, source: 'library' };
  s.image_size = 'full';
  if (d.textAlign === 'center' || d.alignSelf === 'center') s.align = 'center';
  else if (d.textAlign === 'right' || d.alignSelf === 'flex-end') s.align = 'right';
  if (has(d, 'widthSize')) {
    if (d.widthUnit === '%') s.width = slider(d.widthSize, '%');
    else if (d.widthUnit === 'px') s.width = slider(d.widthSize, 'px');
  }
  if (has(d, 'heightSize') && d.heightUnit === 'px') s.height = slider(d.heightSize, 'px');
  widgetAdvanced(d, s);
  if (['radiusTL', 'radiusTR', 'radiusBR', 'radiusBL'].some((k) => has(d, k)) || d.shadowY !== undefined) {
    ctx.note('Image border-radius / shadow: set them on the Image widget (Style → Border Radius / Box Shadow) in Elementor');
  }
  if (!src && node.attrs['data-image'] === undefined) ctx.note('Image has no src — replace the placeholder with your media library image in Elementor');
  return s;
}

function buildDivider(node, fin) {
  const d = fin.desktop;
  const s = {};
  s.style = /dashed|dotted|double/.test(d.borderStyle || '') ? d.borderStyle : 'solid';
  s.weight = slider(d.borderT ?? 1, 'px');
  if (d.borderColor) s.color = d.borderColor;
  s.width = slider(100, '%');
  s.align = 'center';
  s.gap = slider(15, 'px');
  widgetAdvanced(d, s);
  return s;
}

function buildSpacer(px) {
  return { space: slider(px, 'px') };
}

function buildIconList(node, fin, ctx) {
  const d = fin.desktop;
  const items = [];
  const recursive = (el) => {
    for (const c of el.children ?? []) {
      if (c.type !== 'element') continue;
      if (c.tag === 'li') {
        const text = collapseWs(textContent(c));
        if (text) items.push({ text, selected_icon: { value: 'fas fa-check', library: 'fa-solid' }, _id: ctx.ids.next().slice(0, 7) });
        // nested list items
        for (const nested of c.children ?? []) {
          if (nested.type === 'element' && (nested.tag === 'ul' || nested.tag === 'ol')) recursive(nested);
        }
      } else if (c.tag === 'ul' || c.tag === 'ol') recursive(c);
    }
  };
  recursive(node);
  const s = {};
  s.icon_list = items;
  s.icon_list_view = (d.display === 'inline-flex' || d.display === 'flex') && d.flexDirection !== 'column' ? 'inline' : 'traditional';
  if (has(d, 'gapRow')) s.space_between = slider(d.gapRow, 'px');
  widgetAdvanced(d, s);
  if (d.textColor) s.text_color = d.textColor;
  if (d.borderColor || d.textColor) s.icon_color = d.borderColor || d.textColor;
  if (has(d, 'fontSize')) {
    s.icon_size = slider(Math.max(10, d.fontSize), 'px');
    s.text_indent = slider(8, 'px');
  }
  if (d.textAlign) s.align = d.textAlign;
  ctx.note('Lists become Elementor Icon List widgets with a check icon — change the icon/marker and typography in Elementor → Icon List');
  return s;
}

/* ────────────────────────────── classification ────────────────────────────── */

function isButtonLike(node, buckets) {
  if (node.tag === 'button') return true;
  if (node.tag !== 'a') return false;
  const classes = String(node.attrs.class ?? '');
  if (/\b(btn|button|cta|c-button|elementor-button)\b/i.test(classes)) return true;
  const s = buckets.base;
  const hasBg = s.bgColor || (s.gradFrom && s.gradTo);
  const hasPad = s.pt !== undefined || s.pb !== undefined || (s.pl !== undefined && s.pr !== undefined);
  const hasRound = s.radiusTL !== undefined;
  const hasBorder = (s.borderT ?? 0) > 0 || (s.borderL ?? 0) > 0 || (s.borderR ?? 0) > 0 || (s.borderB ?? 0) > 0 || (s.ringWidth ?? 0) > 0;
  if (hasPad && hasRound && (hasBg || hasBorder)) return true;
  return Boolean(hasBg && (hasPad || hasRound || hasBorder));
}

function elementChildren(node) {
  return (node.children ?? []).filter((c) => c.type === 'element' && !SKIP_TAGS.has(c.tag.toLowerCase()));
}

function nodeHasContent(n) {
  if (n.type === 'text') return collapseWs(n.text) !== '';
  if (SKIP_TAGS.has(n.tag.toLowerCase())) return false;
  if (['img', 'hr', 'svg', 'picture', 'input', 'textarea', 'select', 'iframe', 'video'].includes(n.tag.toLowerCase())) return true;
  return (n.children ?? []).some(nodeHasContent);
}

function nodesHaveContent(nodes) {
  return nodes.some(nodeHasContent);
}

function hasMeaningfulText(nodes) {
  return nodesHaveContent(nodes);
}

function hasContainerStyle(s) {
  return Boolean(
    s.bgColor || (s.gradFrom && s.gradTo) || s.borderT || s.borderR || s.borderB || s.borderL || s.ringWidth || s.radiusTL !== undefined || s.shadowY !== undefined ||
      s.pt !== undefined || s.pl !== undefined || s.py !== undefined || s.display === 'flex' || s.display === 'inline-flex' || s.display === 'grid' || s.display === 'inline-grid' ||
      s.gapRow !== undefined || s.maxWidthSize !== undefined || s.minHeightSize !== undefined || s.alignItems || s.justifyContent || s.flexDirection,
  );
}

/* ────────────────────────────── conversion ────────────────────────────── */

function convertElement(node, ctx, depth, isRoot, stats) {
  const tag = node.tag.toLowerCase();
  const resolved = resolveNodeStyle(node, ctx);
  const fin = resolveFinalStyle(resolved.buckets);
  stats.depth = Math.max(stats.depth, depth);

  if (fin.desktop.hidden) {
    ctx.note(`Hidden element <${tag} class="hidden"> skipped (display:none)`);
    return null;
  }

  // ── leaf widgets ──
  if (tag === 'img') {
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'image', isInner: false, settings: buildImage(node, fin, ctx), elements: [] };
    stats.widget('image');
    return el;
  }
  if (tag === 'picture') {
    const img = findFirst(node, 'img');
    if (img) return convertElement(img, ctx, depth, isRoot, stats);
    return null;
  }
  if (tag === 'svg') {
    ctx.flag('<svg>', { unsupported: 'inline SVG is not converted', suggestion: 'Upload the SVG to the Media Library and use an Image widget, or use an Icon widget' });
    return null;
  }
  if (tag === 'hr') {
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'divider', isInner: false, settings: buildDivider(node, fin), elements: [] };
    stats.widget('divider');
    return el;
  }
  if (tag === 'button' || (tag === 'a' && isButtonLike(node, resolved.buckets))) {
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'button', isInner: false, settings: buildButton(node, fin, ctx), elements: [] };
    stats.widget('button');
    return el;
  }
  if (HEADING_TAGS.has(tag)) {
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'heading', isInner: false, settings: buildHeading(node, fin, ctx), elements: [] };
    stats.widget('heading');
    return el;
  }
  if (tag === 'a' || tag === 'p' || tag === 'span' || tag === 'small' || tag === 'label' || tag === 'strong' || tag === 'em' || tag === 'blockquote' || tag === 'figcaption' || tag === 'dt' || tag === 'dd') {
    const nodes = tag === 'span' || tag === 'strong' || tag === 'em' ? [node] : node.children;
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'text-editor', isInner: false, settings: buildTextEditor(nodes, fin, ctx), elements: [] };
    stats.widget('text-editor');
    return el;
  }
  if (tag === 'ul' || tag === 'ol') {
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'icon-list', isInner: false, settings: buildIconList(node, fin, ctx), elements: [] };
    stats.widget('icon-list');
    return el;
  }
  if (['input', 'textarea', 'select', 'option', 'fieldset', 'legend'].includes(tag)) {
    ctx.flag(`<${tag}>`, { unsupported: 'Form fields are not converted', suggestion: 'Rebuild the form with Elementor Pro Forms or a form plugin (WPForms/CF7)' });
    return null;
  }
  if (tag === 'iframe' || tag === 'video' || tag === 'audio' || tag === 'canvas' || tag === 'object' || tag === 'embed') {
    ctx.flag(`<${tag}>`, { unsupported: `Embedded <${tag}> is not converted`, suggestion: 'Use the Elementor Video / HTML widget for embeds' });
    return null;
  }
  if (tag === 'nav') {
    ctx.note('<nav> becomes a container — replace with an Elementor Nav Menu widget if you need a real menu');
  }
  if (tag === 'form') {
    ctx.note('<form> becomes a container — form submission must be rebuilt with a form plugin');
  }
  if (tag === 'details' || tag === 'summary') {
    ctx.note('<details>/<summary> become a container and text widgets — open/close behaviour is not exported; rebuild it with the Elementor Accordion widget if you need a real accordion');
  }

  // ── container or text block ──
  const kids = node.children ?? [];
  const elems = elementChildren(node);
  const isContainerTag = CONTAINER_TAGS.has(tag) || ['li', 'dl', 'td', 'th', 'tr', 'table'].includes(tag);
  const textOnly = !isContainerTag && elems.length === 0;

  if (isContainerTag || elems.length > 0) {
    // spacer: empty div with only a height
    if (elems.length === 0 && !hasMeaningfulText(kids)) {
      if (has(fin.desktop, 'heightSize') && fin.desktop.heightUnit === 'px' && fin.desktop.heightSize > 0 && !hasContainerStyle({ ...fin.desktop, minHeightSize: undefined })) {
        const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'spacer', isInner: false, settings: buildSpacer(fin.desktop.heightSize), elements: [] };
        stats.widget('spacer');
        return el;
      }
      if (!hasContainerStyle(fin.desktop)) return null; // drop empty unstyled divs
    }

    const children = [];
    let run = [];
    const flushRun = () => {
      if (!run.length) return;
      const hasReal = nodesHaveContent(run);
      if (hasReal) {
        const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'text-editor', isInner: false, settings: buildTextEditor(run, fin, ctx), elements: [] };
        stats.widget('text-editor');
        children.push(el);
      }
      run = [];
    };
    for (const child of kids) {
      if (child.type === 'text') {
        run.push(child);
        continue;
      }
      if (SKIP_TAGS.has(child.tag)) continue;
      const ctag = child.tag.toLowerCase();
      const cResolved = resolveNodeStyle(child, ctx);
      const cFin = resolveFinalStyle(cResolved.buckets);
      if (cFin.desktop.hidden) {
        ctx.note(`Hidden element <${ctag} class="hidden"> skipped (display:none)`);
        continue;
      }
      const inline = INLINE_TAGS.has(ctag) && ctag !== 'a' ? true : ctag === 'a' ? !isButtonLike(child, cResolved.buckets) : false;
      if (inline) {
        run.push(child);
        continue;
      }
      if (ctag === 'svg') {
        // handle via converter to record warning
        convertElement(child, ctx, depth + 1, false, stats);
        continue;
      }
      flushRun();
      const el = convertElement(child, ctx, depth + 1, false, stats);
      if (el) children.push(el);
    }
    flushRun();

    // a container with only text and no container styling → collapse to a single text-editor
    if (!isRoot && elems.length === 0 && !hasContainerStyle(fin.desktop) && children.length === 1 && children[0].widgetType === 'text-editor') {
      return children[0];
    }
    if (children.length === 0 && !hasContainerStyle(fin.desktop)) return null;

    const settings = buildContainerCore(fin.desktop, ctx, node, isRoot);
    const el = { id: ctx.ids.next(), elType: 'container', isInner: !isRoot, settings, elements: children };
    stats.container();
    return el;
  }

  // text-only non-container element
  if (textOnly && collapseWs(textContent(node)) !== '') {
    const el = { id: ctx.ids.next(), elType: 'widget', widgetType: 'text-editor', isInner: false, settings: buildTextEditor(kids, fin, ctx), elements: [] };
    stats.widget('text-editor');
    return el;
  }
  return null;
}

function makeStats() {
  return {
    depth: 0,
    widgets: 0,
    containers: 0,
    widgetTypes: {},
    widget(type) {
      this.widgets += 1;
      this.widgetTypes[type] = (this.widgetTypes[type] || 0) + 1;
    },
    container() {
      this.containers += 1;
    },
  };
}

function countElements(elements) {
  let n = 0;
  for (const el of elements) {
    n += 1;
    if (el.elements?.length) n += countElements(el.elements);
  }
  return n;
}

function maxDepthOf(elements, depth = 1) {
  let max = depth;
  for (const el of elements) {
    if (el.elements?.length) max = Math.max(max, maxDepthOf(el.elements, depth + 1));
  }
  return max;
}

/**
 * Convert HTML into an Elementor template JSON + report.
 *
 * @param {string} html
 * @param {{ title?: string, type?: 'page'|'section', seed?: number, pretty?: boolean }} options
 * @returns {{ json: object, text: string, report: object }}
 * @throws {ElemPortError} when the HTML is empty or hits a Free limit
 */
export function convertHtml(html, options = {}) {
  const source = String(html ?? '');
  if (!source.trim()) throw new ElemPortError('EMPTY_INPUT', 'Input HTML is empty.');
  const type = options.type || 'page';
  if (!ALLOWED_TEMPLATE_TYPES.includes(type)) throw new ElemPortError('BAD_TYPE', `Unsupported template type "${type}". Use one of: ${ALLOWED_TEMPLATE_TYPES.join(', ')}`);
  const ctx = createContext({ title: options.title, type, seed: options.seed });
  ctx.cssRules = collectCssRules(source);

  const dom = parseHtml(source);
  const body = findFirst(dom, 'body') || dom;
  const rootNodes = (body.children ?? []).filter((c) => !(c.type === 'element' && SKIP_TAGS.has(c.tag.toLowerCase())));
  if (rootNodes.length === 0) throw new ElemPortError('EMPTY_INPUT', 'No renderable HTML elements were found.');

  const stats = makeStats();
  const content = [];
  let run = [];
  const flushRootRun = () => {
    if (!run.length) return;
    if (nodesHaveContent(run)) {
      const wrapper = { type: 'element', tag: 'div', attrs: {}, children: run };
      const fin = resolveFinalStyle(createBuckets());
      const widget = { id: ctx.ids.next(), elType: 'widget', widgetType: 'text-editor', isInner: false, settings: buildTextEditor(run, fin, ctx), elements: [] };
      stats.widget('text-editor');
      const container = { id: ctx.ids.next(), elType: 'container', isInner: false, settings: { flex_direction: 'column', padding: dim(0, 0, 0, 0), html_tag: 'section' }, elements: [widget] };
      stats.container();
      stats.depth = Math.max(stats.depth, 2);
      content.push(container);
      void wrapper;
    }
    run = [];
  };
  for (const node of rootNodes) {
    if (node.type === 'text') {
      run.push(node);
      continue;
    }
    const ctag = node.tag.toLowerCase();
    if (INLINE_TAGS.has(ctag) && ctag !== 'a') {
      run.push(node);
      continue;
    }
    flushRootRun();
    const el = convertElement(node, ctx, 0, true, stats);
    if (!el) continue;
    if (el.elType === 'container') content.push(el);
    else {
      // wrap a lone widget into a root container
      const container = { id: ctx.ids.next(), elType: 'container', isInner: false, settings: { flex_direction: 'column', padding: dim(0, 0, 0, 0), html_tag: 'section' }, elements: [el] };
      stats.container();
      stats.depth = Math.max(stats.depth, 2);
      content.push(container);
    }
  }
  flushRootRun();

  if (content.length === 0) throw new ElemPortError('NO_ELEMENTS', 'Nothing could be converted — the HTML contained only unsupported or empty elements.');

  const topContainers = content.length;
  const elementsTotal = countElements(content);

  if (topContainers > FREE_LIMITS.maxTopContainers || elementsTotal > FREE_LIMITS.maxElements) {
    const reasons = [];
    if (topContainers > FREE_LIMITS.maxTopContainers) reasons.push(`${topContainers} top-level sections (Free allows ${FREE_LIMITS.maxTopContainers})`);
    if (elementsTotal > FREE_LIMITS.maxElements) reasons.push(`${elementsTotal} elements (Free allows ${FREE_LIMITS.maxElements})`);
    throw new ElemPortError('FREE_LIMIT', `This HTML needs Crisp ElemPort Pro: ${reasons.join(' and ')}. Free converts one section up to ${FREE_LIMITS.maxElements} elements with desktop styles.`, {
      requiredPro: true,
      elements: elementsTotal,
      topContainers,
      limits: FREE_LIMITS,
      upgradeUrl: options.upgradeUrl || 'https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ',
    });
  }

  const json = { title: ctx.title, type, version: '0.4', page_settings: [], content };
  const report = buildReport({ ctx, stats, topContainers, elementsTotal, source, options, type });
  const text = JSON.stringify(json, null, options.pretty === false ? 0 : 2);
  return { json, text, report };
}

function buildReport({ ctx, stats, topContainers, elementsTotal, source, options, type }) {
  if (stats.widgetTypes['text-editor']) {
    ctx.note('Text Editor widgets inherit paragraph margins from your WordPress theme (Tailwind resets them to 0) — check spacing after import in Elementor → Site Settings → Typography.');
  }
  if (stats.widgetTypes['image']) {
    ctx.note('Images use the URL from your HTML. Replace placeholder {{name}} URLs with real media URLs or swap them in Elementor.');
  }
  const warnings = [...ctx.warnings.values()].sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  const unsupportedClasses = [...ctx.unsupported.values()].sort((a, b) => b.count - a.count || a.class.localeCompare(b.class));
  const notes = [...ctx.notes.values()];
  return {
    tool: 'Crisp ElemPort',
    version: VERSION,
    tier: 'free',
    title: ctx.title,
    type,
    sourceBytes: source.length,
    summary: {
      topContainers,
      containers: stats.containers,
      widgets: stats.widgets,
      elements: elementsTotal,
      maxDepth: Math.max(stats.depth, maxDepthOf([])),
      widgetTypes: stats.widgetTypes,
    },
    responsive: {
      mode: 'desktop-only',
      tabletKeys: 0,
      mobileKeys: 0,
      note: 'Free exports desktop styles only. Responsive prefixes (sm:, md:, lg:, xl:, 2xl:) and breakpoint keys (_tablet/_mobile) are Pro features.',
    },
    unsupportedClasses,
    warnings,
    notes: notes.map((n) => n.message),
    limits: FREE_LIMITS,
  };
}

/* ────────────────────────────── preview renderer ────────────────────────────── */

function cssFromTypography(s, prefix, tag) {
  const css = [];
  if (s[`${prefix}_font_size`]?.size) css.push(`font-size:${s[`${prefix}_font_size`].size}${s[`${prefix}_font_size`].unit || 'px'}`);
  if (s[`${prefix}_font_weight`]) css.push(`font-weight:${s[`${prefix}_font_weight`]}`);
  if (s[`${prefix}_line_height`]?.size) css.push(`line-height:${s[`${prefix}_line_height`].size}${s[`${prefix}_line_height`].unit || 'em'}`);
  if (s[`${prefix}_letter_spacing`]?.size !== undefined) css.push(`letter-spacing:${s[`${prefix}_letter_spacing`].size}${s[`${prefix}_letter_spacing`].unit || 'px'}`);
  if (s[`${prefix}_text_transform`]) css.push(`text-transform:${s[`${prefix}_text_transform`]}`);
  if (s[`${prefix}_font_style`]) css.push(`font-style:${s[`${prefix}_font_style`]}`);
  if (s[`${prefix}_text_decoration`]) css.push(`text-decoration:${s[`${prefix}_text_decoration`]}`);
  if (s[`${prefix}_font_family`]) css.push(`font-family:'${String(s[`${prefix}_font_family`]).replace(/'/g, '')}',sans-serif`);
  void tag;
  return css;
}

function dimCss(d) {
  if (!d) return null;
  const f = (v) => (v === 'auto' ? 'auto' : `${v}${d.unit || 'px'}`);
  return `${f(d.top)} ${f(d.right)} ${f(d.bottom)} ${f(d.left)}`;
}

function renderWidgetPreview(el) {
  const s = el.settings || {};
  const wrapStyle = [];
  const m = dimCss(s._margin);
  const p = dimCss(s._padding);
  if (m) wrapStyle.push(`margin:${m}`);
  if (p) wrapStyle.push(`padding:${p}`);
  const align = s.align ? `text-align:${s.align}` : '';
  let inner = '';
  switch (el.widgetType) {
    case 'heading': {
      const tag = /^h[1-6]$/.test(s.header_size || '') ? s.header_size : 'h2';
      const css = ['margin:0', ...cssFromTypography(s, 'typography')];
      if (s.title_color) css.push(`color:${s.title_color}`);
      if (align) css.push(align);
      inner = `<${tag} style="${css.join(';')}">${s.title ?? ''}</${tag}>`;
      break;
    }
    case 'text-editor': {
      const css = ['margin:0', ...cssFromTypography(s, 'typography')];
      if (s.text_color) css.push(`color:${s.text_color}`);
      if (align) css.push(align);
      inner = `<div style="${css.join(';')}">${(s.editor || '').replace(/<p>/g, '<p style="margin:0 0 8px">')}</div>`;
      break;
    }
    case 'button': {
      const css = ['display:inline-block', 'text-decoration:none', 'cursor:pointer', ...cssFromTypography(s, 'typography')];
      if (s.button_text_color) css.push(`color:${s.button_text_color}`);
      if (s.background_background === 'gradient') css.push(`background:linear-gradient(${s.background_gradient_angle?.size ?? 90}deg, ${s.background_color || '#111'}, ${s.background_color_b || '#333'})`);
      else if (s.background_color) css.push(`background:${s.background_color}`);
      if (s.border_border && s.border_border !== 'none') css.push(`border:${s.border_width?.top ?? 1}px ${s.border_border} ${s.border_color || '#000'}`);
      if (s.border_radius) css.push(`border-radius:${dimCss(s.border_radius)}`);
      css.push(`padding:${dimCss(s.text_padding) || '8px 16px'}`);
      inner = `<a href="${s.link?.url || '#'}" style="${css.join(';')}">${escapeHtml(s.text ?? 'Button')}</a>`;
      break;
    }
    case 'image': {
      const css = ['display:block', 'max-width:100%'];
      if (s.width?.size) css.push(`width:${s.width.size}${s.width.unit || '%'}`);
      if (s.height?.size) css.push(`height:${s.height.size}${s.height.unit || 'px'}`, 'object-fit:cover');
      const url = s.image?.url || '';
      const ph = !url || !/^https?:\/\//i.test(url);
      const src = ph ? svgPlaceholder(s.image?.alt || 'Image') : url;
      inner = `<img src="${escapeHtml(src)}" alt="${escapeHtml(s.image?.alt || '')}" style="${css.join(';')};${ph ? "background:#1c1f26;border:1px solid #2c313c;border-radius:8px;min-height:120px;" : ''}" />`;
      break;
    }
    case 'divider': {
      const w = s.weight?.size ?? 1;
      inner = `<div style="border-top:${w}px ${s.style || 'solid'} ${s.color || '#d4d4d8'};width:${s.width?.size ?? 100}%"></div>`;
      break;
    }
    case 'spacer': {
      inner = `<div style="height:${s.space?.size ?? 16}px"></div>`;
      break;
    }
    case 'icon-list': {
      const items = (s.icon_list || []).map((i) => `<li style="margin-bottom:${s.space_between?.size ?? 6}px;color:${s.text_color || '#111'};list-style:none"><span style="color:${s.icon_color || s.text_color || '#111'};margin-right:8px">✓</span>${escapeHtml(i.text)}</li>`).join('');
      inner = `<ul style="margin:0;padding:0">${items}</ul>`;
      break;
    }
    default:
      inner = '';
  }
  const wrapper = wrapStyle.length ? `<div style="${wrapStyle.join(';')}">${inner}</div>` : inner;
  if (el.widgetType === 'button' && align) return `<div style="${align}">${wrapper}</div>`;
  if ((el.widgetType === 'image' || el.widgetType === 'divider' || el.widgetType === 'icon-list') && align) return `<div style="${align}">${wrapper}</div>`;
  return wrapper;
}

function svgPlaceholder(label) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="#1c1f26"/><rect x="1" y="1" width="638" height="398" fill="none" stroke="#2c313c" stroke-width="2" rx="10"/><text x="50%" y="50%" fill="#7c8494" font-family="Arial" font-size="22" text-anchor="middle">${label}</text></svg>`);
}

function renderContainerPreview(el) {
  const s = el.settings || {};
  const css = ['box-sizing:border-box', 'display:flex'];
  css.push(`flex-direction:${s.flex_direction || 'column'}`);
  if (s.flex_wrap) css.push(`flex-wrap:${s.flex_wrap}`);
  if (s.flex_justify_content) css.push(`justify-content:${s.flex_justify_content}`);
  if (s.flex_align_items) css.push(`align-items:${s.flex_align_items === 'flex-start' ? 'flex-start' : s.flex_align_items}`);
  if (s.flex_gap) css.push(`gap:${s.flex_gap.row ?? s.flex_gap.size ?? 0}px ${s.flex_gap.column ?? s.flex_gap.size ?? 0}px`);
  css.push(`padding:${dimCss(s.padding) || '0px'}`);
  if (s.margin) css.push(`margin:${dimCss(s.margin)}`);
  if (s.width?.size) css.push(`width:${s.width.size}${s.width.unit || '%'}`);
  if (s.content_width === 'boxed' && s.boxed_width?.size) css.push(`max-width:${s.boxed_width.size}px`, 'margin-left:auto', 'margin-right:auto', 'width:100%');
  if (s.content_width === 'full') css.push('width:100%');
  if (s.min_height?.size) css.push(`min-height:${s.min_height.size}${s.min_height.unit || 'px'}`);
  if (s.background_background === 'gradient') css.push(`background:linear-gradient(${s.background_gradient_angle?.size ?? 180}deg, ${s.background_color || '#000'}, ${s.background_color_b || '#fff'})`);
  else if (s.background_background === 'classic' && s.background_color) css.push(`background:${s.background_color}`);
  if (s.border_border && s.border_border !== 'none') css.push(`border:${s.border_width?.top ?? 1}px ${s.border_border} ${s.border_color || '#000'}`);
  if (s.border_radius) css.push(`border-radius:${dimCss(s.border_radius)}`);
  if (s.box_shadow_box_shadow_type === 'yes' && s.box_shadow_box_shadow) {
    const b = s.box_shadow_box_shadow;
    css.push(`box-shadow:${b.horizontal}px ${b.vertical}px ${b.blur}px ${b.spread}px ${b.color}`);
  }
  const tag = mapHtmlTag(s.html_tag || 'div');
  const inner = (el.elements || []).map((c) => (c.elType === 'container' ? renderContainerPreview(c) : renderWidgetPreview(c))).join('\n');
  return `<${tag} style="${css.join(';')}">${inner}</${tag}>`;
}

/** Render a desktop visual preview straight from the Elementor JSON (what the converted structure holds). */
export function renderElementorPreview(json) {
  const content = Array.isArray(json?.content) ? json.content : [];
  const body = content.map((el) => (el.elType === 'container' ? renderContainerPreview(el) : renderWidgetPreview(el))).join('\n');
  return body;
}

/** Render preview as a standalone HTML document (used by the demo iframe + tests). */
export function renderPreviewDocument(json, options = {}) {
  const bg = options.background || '#ffffff';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;background:${bg};font-family:Inter,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#111;line-height:1.5}img{max-width:100%}</style></head><body>${renderElementorPreview(json)}</body></html>`;
}

export { parseColorString, cssLengthToPx, parseSpacingToken, dim, slider };
