// Tiny static server for local use:  node serve.mjs  ->  http://localhost:8317
// (OpenStreetMap tiles need a real http origin, so open the app through this, not as a file.)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 8317;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    // ("Unity 18 export": tools/unity18/server.mjs)
    if (url.pathname.startsWith('/unity18/')) return void import('./tools/unity18/server.mjs').then((m) => m.handle(req, res, url, port)).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(root, rel);
    if (!file.startsWith(root)) return res.writeHead(403).end();
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404).end('Not found');
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  })
  .listen(port, '127.0.0.1', () => console.log(`Map Builder: http://localhost:${port}`));
