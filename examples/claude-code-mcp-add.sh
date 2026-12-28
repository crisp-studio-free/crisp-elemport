#!/usr/bin/env bash
# Register the Crisp ElemPort Free MCP server with Claude Code (run from the cloned repo).
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
claude mcp add crisp-elemport -- node "$DIR/mcp/server.mjs"
echo "Added crisp-elemport → $DIR/mcp/server.mjs (Free: 1 tool, convert_html_snippet)"
echo "Check with: claude mcp list"
