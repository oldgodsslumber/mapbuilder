// The catalog and the queue (catalog.bat):  node tools/catalog-server.mjs [--open]  ->  http://localhost:8320/catalog/
// Serves Map Builder's files to this computer alone and keeps the queue's file (tools/queue-store.mjs).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { save as saveEdits, FILE as EDITS } from './edits-store.mjs';
import { DIR, PICS, load, change, addPic, picName } from './queue-store.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port = Number(process.env.PORT) || 8320, at = `http://localhost:${port}/catalog/`;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary' };
const open = () => { if (process.argv.includes('--open')) execFile('cmd', ['/c', 'start', '', at]); };

// the counts, made by a run of their own so a change to the code is always read afresh, and kept while no file changes
const stampOf = () => { const h = createHash('sha256'); for (const f of fs.readdirSync(path.join(root, 'js')).sort()) { const s = fs.statSync(path.join(root, 'js', f)); if (s.isFile()) h.update(`${f} ${s.size} ${s.mtimeMs}\n`); } h.update(fs.readFileSync(path.join(root, 'tools/catalog-index.mjs'))); h.update(fs.readFileSync(EDITS)); return h.digest('hex').slice(0, 16); };
// (the little pictures are kept while no furniture file changes)
const artOf = () => { const h = createHash('sha256'); for (const f of fs.readdirSync(path.join(root, 'js')).sort()) if (/^(furnish.*|meshkit|venue-rules)\.js$/.test(f)) h.update(fs.readFileSync(path.join(root, 'js', f))); return h.digest('hex').slice(0, 16); };
let kept = null, making = null;
const index = () => {
  const stamp = stampOf(); if (kept && kept.stamp === stamp) return Promise.resolve(kept.json); if (making && making.stamp === stamp) return making.done;
  const done = new Promise((ok, no) => {
    const p = spawn(process.execPath, ['--input-type=module', '-e', `import { build, have } from ${JSON.stringify(new URL('./catalog-index.mjs', import.meta.url).href)}; const x = build(); x.have = have(x); process.stdout.write(JSON.stringify(x));`], { cwd: root }), out = [], err = [];
    p.stdout.on('data', (d) => out.push(d)); p.stderr.on('data', (d) => err.push(d));
    p.on('close', (code) => { making = null; if (code) return no(new Error(Buffer.concat(err).toString().slice(0, 2000))); const x = JSON.parse(Buffer.concat(out).toString()); x.stamp = stamp; x.art = artOf(); kept = { stamp, json: JSON.stringify(x) }; ok(kept.json); });
  });
  making = { stamp, done }; return done;
};
const body = (req, most) => new Promise((ok, no) => { const l = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > most) { no(new Error('too big')); req.destroy(); } else l.push(d); }); req.on('end', () => ok(Buffer.concat(l))); req.on('error', no); });
const send = (res, code, v, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)); };
const THUMBS = path.join(DIR, 'thumbs');

const server = http.createServer(async (req, res) => {
  try {
    // (only this computer's own page: a web site open in the same browser cannot read or change it)
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(req.headers.host)) return send(res, 403, { error: 'not from here' });
    const url = new URL(req.url, at), rel = decodeURIComponent(url.pathname);
    if (req.method === 'POST') {
      if (req.headers.origin !== `http://${req.headers.host}`) return send(res, 403, { error: 'not from here' });
      if (rel === '/api/queue') { const { q, got } = change(JSON.parse((await body(req, 4e6)).toString())); return send(res, 200, { queue: q, got }); }
      if (rel === '/api/edits') { const x = JSON.parse(await index()), book = saveEdits(JSON.parse((await body(req, 4e6)).toString()), x); return send(res, 200, { book }); }
      const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[req.headers['content-type']];
      if (rel === '/api/pic' && ext) return send(res, 200, { name: addPic(await body(req, 25e6), ext) });
      if (rel === '/api/thumb' && ext === 'webp' && /^[0-9a-f]{16}-[0-9a-f]{8}$/.test(url.searchParams.get('key'))) { fs.mkdirSync(THUMBS, { recursive: true }); const key = url.searchParams.get('key'); for (const f of fs.readdirSync(THUMBS)) if (!f.startsWith(key.slice(0, 16))) fs.unlinkSync(path.join(THUMBS, f)); fs.writeFileSync(path.join(THUMBS, key + '.webp'), await body(req, 1e6)); return send(res, 200, {}); }
      return send(res, 404, { error: 'no such thing' });
    }
    if (req.method !== 'GET') return send(res, 405, { error: 'no' });
    if (rel === '/api/hello') return send(res, 200, { catalog: true });
    if (rel === '/api/index') return send(res, 200, await index());
    if (rel === '/api/queue') { const q = load(); return send(res, 200, url.searchParams.get('rev') === String(q.rev) ? { same: true } : { queue: q }); }
    if (rel === '/api/thumbs') return send(res, 200, fs.existsSync(THUMBS) ? fs.readdirSync(THUMBS).map((f) => f.replace('.webp', '')) : []);
    let file;
    if (rel.startsWith('/pics/')) { const n = rel.slice(6); if (!picName(n)) return send(res, 404, 'Not found', 'text/plain'); file = path.join(PICS, n); }
    else if (rel.startsWith('/thumbs/')) { const n = rel.slice(8); if (!/^[0-9a-f-]+\.webp$/.test(n)) return send(res, 404, 'Not found', 'text/plain'); file = path.join(THUMBS, n); }
    else { if (rel === '/') { res.writeHead(302, { Location: '/catalog/' }); return res.end(); } file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel); if (!file.startsWith(root + path.sep) || /(^|[\\/])\.git([\\/]|$)/.test(path.relative(root, file))) return send(res, 403, 'No', 'text/plain'); }
    fs.readFile(file, (e, data) => (e ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, data, types[path.extname(file)] || 'application/octet-stream')));
  } catch (e) { if (!res.headersSent) send(res, 400, { error: e.message }); }
});
server.on('error', async (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  const there = await fetch(`http://127.0.0.1:${port}/api/hello`, { headers: { Host: `localhost:${port}` } }).then((r) => r.json()).then((x) => x.catalog, () => false);
  if (there) { console.log(`The catalog is already running: ${at}`); open(); } else { console.log(`Something else is using port ${port}.`); process.exitCode = 1; }
});
server.listen(port, '127.0.0.1', () => { console.log(`Catalog and queue: ${at}\nLeave this window open while you use it.`); open(); index().catch((e) => console.error('The counts failed:', e.message)); });
