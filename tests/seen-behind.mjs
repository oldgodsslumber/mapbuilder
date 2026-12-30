// Which furniture do rooms stand with its back to open floor? A piece says how much floor it needs behind it
// (clearance.back); one that says none is a wall piece, and its back is never drawn with care. This lays out places
// of every type (venues/) and looks behind each: those seen from there are kept in seen-behind.json, and
// plain-check.mjs judges their backs too. No browser.
//   node tests/seen-behind.mjs [--jobs N]   fails if a room shows the back of a wall piece not on the list
//   node tests/seen-behind.mjs --write         renews the list
import fs from 'fs';
import path from 'path';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf, sizesOf } from './venue-types.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, '..'), url = (f) => pathToFileURL(path.join(ROOT, f)).href, LIST = path.join(here, 'seen-behind.json');
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d), [k, n] = val('--shard', '0/1').split('/').map(Number);

if (!args.includes('--shard')) { // (the whole: in parts side by side: --jobs N, default 3)
  const N = +val('--jobs', 3), got = {}; let rooms = 0;
  for (const s of await Promise.all(Array.from({ length: N }, (_, i) => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--shard', `${i}/${N}`], { maxBuffer: 1 << 27 }, (e, out) => (e ? no(e) : ok(out))))))) {
    const o = JSON.parse(s.trim().split('\n').pop()); rooms += o.rooms; for (const [id, e] of Object.entries(o.seen)) { const g = (got[id] = got[id] || { n: 0, open: 0, at: '' }); g.n += e.n; g.open += e.open; g.at = e.at || g.at; }
  }
  // (twice or more, and one time in seven: not a single odd corner)
  const now = Object.keys(got).filter((id) => got[id].open >= 2 && got[id].open / got[id].n > 0.15).sort();
  // (--write only ever adds: a run looks at some rooms, so a piece it did not meet this time was still seen from behind before)
  if (args.includes('--write')) { const all = [...new Set([...JSON.parse(fs.readFileSync(LIST, 'utf8')), ...now])].sort(); fs.writeFileSync(LIST, JSON.stringify(all, null, 1) + '\n'); console.log(`${rooms} rooms, ${now.length} seen, ${all.length} on the list`); process.exit(0); }
  const known = new Set(JSON.parse(fs.readFileSync(LIST, 'utf8'))), fresh = now.filter((id) => !known.has(id));
  for (const id of fresh) console.log(`FAIL ${id}: ${got[id].open} of ${got[id].n} stand with their backs to open floor (${got[id].at}), and it is not in seen-behind.json: run --write, then plain-check.mjs ${id}`);
  console.log(`${rooms} rooms, ${now.length} wall pieces seen from behind`); console.log(rooms > 120 ? 'PASS rooms enough to tell' : 'FAIL too few rooms laid out'); console.log(fresh.length || rooms <= 120 ? `${fresh.length || 1} FAILED` : 'ALL PASSED');
  process.exit(fresh.length || rooms <= 120 ? 1 : 0);
}

const MB = (globalThis.MB = (await import(url('tools/catalog-version.mjs'))).load((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')));
for (const f of ['js/venue-rules.js', 'js/venue-carve.js', 'js/venue-furnish.js', 'js/venue-check.js']) await import(url(f));
const R = MB.venueRules, V = MB.venueFurnish, I = MB.interiors, F = MB.furnish, needs = new Map(), seen = {}; let rooms = 0;
const types = fs.readdirSync(path.join(ROOT, 'venues')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((_, i) => i % n === k);
for (const T of types) for (const reg of ['us', 'jp']) {
  const def = typeOf(R, T), L = sizesOf(T)[reg] || [];
  for (const j of new Set([(L.length * 2 / 3) | 0])) { // (one roomy size each: enough to tell)
    if (!L[j]) continue; const [W, D] = L[j]; let p = null;
    // (a type that comes with its own kind of space, a bay, a ward, a bunker, is not laid out here)
    try { p = V.build(def, { W, D, region: reg, door: { x: W * 0.3, w: 1 }, windows: [] }, { seed: 101 + j * 17, look: reg === 'jp' ? 'jp-urban' : 'urban' }); } catch { p = null; }
    if (!p) continue; rooms++;
    const busy = p.pieces.filter((q) => q.z0 < 1 && !q.flat).flatMap((q) => I.pieceRects(q).map((r) => [r, q])), walls = p.walls.map((w) => [w.x0, w.y0, w.x1, w.y1]);
    for (const q of p.pieces) {
      if (q.z0 > 0.3 || q.flat || q.z1 - q.z0 < 0.45) continue; const id = q.family + (q.spec.kind || q.spec.look ? ':' + (q.spec.kind || q.spec.look) : '');
      if (!needs.has(id)) { const m = F.build(q.spec, 1).meta; needs.set(id, m.wall || m.mount === 'wall' ? 9 : (m.clearance || {}).back || 0); } if (needs.get(id) >= 0.5) continue;
      const S = Math.sin(q.a || 0), C = Math.cos(q.a || 0); const fp = I.footprint(q.spec); let open = true;
      for (const u of [-0.35, 0, 0.35]) for (const g of [0.12, 0.35, 0.6]) { const a = (fp.mn[0] + fp.mx[0]) / 2 + u * (fp.mx[0] - fp.mn[0]), b = fp.mx[1] + g, x = q.x + a * C - b * S, y = q.y + a * S + b * C, hit = (r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]; if (!(x > 0 && y > 0 && x < W && y < D) || walls.some(hit) || busy.some(([r, o]) => o !== q && hit(r))) open = false; }
      const e = (seen[id] = seen[id] || { n: 0, open: 0, at: '' }); e.n++; if (open) { e.open++; e.at = T; }
    }
  }
}
console.log(JSON.stringify({ rooms, seen }));
