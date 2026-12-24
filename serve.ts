// Local static server for GEYSERLOCK (Node 22 stdlib only).
import { createServer } from 'node:http';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_DIR = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const PORT = Number(process.env.PORT ?? 8080);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

const server = createServer((req, res) => {
  const rawUrl = req.url ?? '/';
  const pathname = rawUrl.split('?')[0] || '/';
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const safePath = normalize(join(GAME_DIR, rel));
  if (!safePath.startsWith(GAME_DIR) || !existsSync(safePath) || !lstatSync(safePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = extname(safePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  res.end(readFileSync(safePath));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`GEYSERLOCK serving ${GAME_DIR} at http://127.0.0.1:${PORT}`);
});
