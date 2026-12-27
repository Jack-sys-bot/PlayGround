#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
export PORT

/usr/bin/time -p mkdir -p "$PROJECT_DIR/dist" "${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"
# This project is dependency-free; its build consists of copying the static entry point and game code.
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/dist/index.html"
/usr/bin/time -p cp "$PROJECT_DIR/game.js" "$PROJECT_DIR/dist/game.js"
/usr/bin/time -p node - "$PROJECT_DIR" "${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const project = path.resolve(process.argv[2]);
const metadata = path.resolve(process.argv[3]);
fs.mkdirSync(metadata, { recursive: true });
fs.writeFileSync(path.join(metadata, 'deployment-output.json'), JSON.stringify({
  project,
  directory: path.join(project, 'dist')
}));
NODE
/usr/bin/time -p node --input-type=module <<'NODE'
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { resolve, extname, join } from 'node:path';

const root = resolve(process.cwd(), 'dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const filePath = resolve(root, `.${pathname}`);
    if (filePath !== root && !filePath.startsWith(root + '/')) { res.writeHead(403); res.end('Forbidden'); return; }
    const file = statSync(filePath).isDirectory() ? join(filePath, 'index.html') : filePath;
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(readFileSync(file));
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log(`Serving ${root} on port ${process.env.PORT || 3000}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
NODE
