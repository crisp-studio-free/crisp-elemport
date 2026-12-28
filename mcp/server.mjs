#!/usr/bin/env node
/**
 * Crisp ElemPort Free — local stdio MCP server (zero dependencies, Node 18+).
 * Exposes ONE tool: convert_html_snippet (single section, up to 15 elements, desktop styles).
 *
 * Pro adds convert_html_to_elementor, convert_batch_files, validate_elementor_json and
 * list_supported_tailwind_mappings plus responsive mapping — https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ
 */
import readline from 'node:readline';
import { convertHtml, ElemPortError, VERSION, FREE_LIMITS, ALLOWED_TEMPLATE_TYPES } from '../src/converter.mjs';

const PROTOCOL_VERSION = '2025-06-18';
const SERVER_NAME = 'crisp-elemport-free-mcp';
const PRO_URL = 'https://buy.polar.sh/polar_cl_8zcanRqfeK7r77DN9JXJ70tSic9veQGw2yEZI1BMoXQ';

const argv = process.argv.slice(2);
if (argv.includes('--version')) {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}
if (argv.includes('--help') || argv.includes('-h')) {
  process.stdout.write(`Crisp ElemPort Free MCP server v${VERSION}\n\nTool: convert_html_snippet (single section, up to ${FREE_LIMITS.maxElements} elements, desktop styles)\nPro (US$29 lifetime, 4 tools): ${PRO_URL}\n`);
  process.exit(0);
}

const TOOLS = [
  {
    name: 'convert_html_snippet',
    description: `Convert one HTML/Tailwind section into Elementor Flexbox Container template JSON (version 0.4) plus a conversion report. Free: a single section, up to ${FREE_LIMITS.maxElements} elements, desktop styles only.`,
    inputSchema: {
      type: 'object',
      properties: {
        html: { type: 'string', description: 'HTML with Tailwind utility classes (one section, max 15 elements)' },
        title: { type: 'string', description: 'Elementor template title (default: "ElemPort Template")' },
        type: { type: 'string', enum: ALLOWED_TEMPLATE_TYPES, description: 'Elementor template type (default: page)' },
      },
      required: ['html'],
      additionalProperties: false,
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function handle(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    send({ jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid Request' } });
    return;
  }
  const { id, method, params } = msg;
  const notification = id === undefined || id === null;
  if (method === 'initialize') {
    send({ jsonrpc: '2.0', id, result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: { listChanged: false } }, serverInfo: { name: SERVER_NAME, version: VERSION }, instructions: `Crisp ElemPort Free: one section, up to ${FREE_LIMITS.maxElements} elements, desktop styles. Tool: convert_html_snippet.` } });
    return;
  }
  if (method === 'notifications/initialized' || method === 'initialized' || method === 'notifications/cancelled') return;
  if (method === 'ping') {
    if (!notification) send({ jsonrpc: '2.0', id, result: {} });
    return;
  }
  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }
  if (method === 'tools/call') {
    const name = params?.name;
    const args = params?.arguments || {};
    if (name !== 'convert_html_snippet') {
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `Unknown tool "${name}". The Free server exposes only convert_html_snippet. Pro (4 tools): ${PRO_URL}` }], isError: true } });
      return;
    }
    if (typeof args.html !== 'string' || !args.html.trim()) {
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: 'Argument "html" (string) is required.' }], isError: true } });
      return;
    }
    try {
      const res = convertHtml(args.html, { title: args.title, type: args.type || 'page' });
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify({ tier: 'free', elementorJson: res.json, report: res.report }, null, 2) }] } });
    } catch (e) {
      if (e instanceof ElemPortError && e.code === 'FREE_LIMIT') {
        send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `${e.message}\n\nCrisp ElemPort Pro (US$29 lifetime): ${PRO_URL}` }], isError: true } });
      } else {
        send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `${e.code || 'ERROR'}: ${e.message}` }], isError: true } });
      }
    }
    return;
  }
  if (method === 'resources/list') {
    send({ jsonrpc: '2.0', id, result: { resources: [] } });
    return;
  }
  if (method === 'prompts/list') {
    send({ jsonrpc: '2.0', id, result: { prompts: [] } });
    return;
  }
  if (!notification) send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
let chain = Promise.resolve();
rl.on('line', (line) => {
  const t = line.trim();
  if (!t) return;
  chain = chain
    .then(async () => {
      let msg;
      try {
        msg = JSON.parse(t);
      } catch {
        send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        return;
      }
      await handle(msg);
    })
    .catch((e) => process.stderr.write(`crisp-elemport-free-mcp: ${e?.stack || e}\n`));
});
rl.on('close', () => chain.finally(() => process.exit(0)));
