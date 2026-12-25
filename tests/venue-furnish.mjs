// The builder (js/venue-furnish.js): a bar carved, styled, furnished and decorated, at every size, in
// the US and Japan, measured here on the finished places. No browser, about 40 seconds.
//   node tests/venue-furnish.mjs [type, default bar] [--n 4 (places a size)] [--region us|jp]
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf, sizesOf } from './venue-types.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), url = (f) => pathToFileURL(path.join(ROOT, f)).href;
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const MB = (globalThis.MB = (await import(url('tools/catalog-version.mjs'))).load((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')));
for (const f of ['js/venue-rules.js', 'js/venue-carve.js', 'js/venue-furnish.js', 'js/venue-check.js']) await import(url(f));
const R = MB.venueRules, V = MB.venueFurnish, I = MB.interiors, TYPE = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'bar', def = typeOf(R, TYPE), N = +arg('n', 4);
let bad = 0;
const ok = (name, l) => { console.log((l.length ? 'FAIL  ' : 'PASS  ') + name + (l.length ? `: ${l.length}, e.g. ${l.slice(0, 3).join(' / ')}` : '')); if (l.length) bad++; };

const SIZES = sizesOf(TYPE);
const spaceOf = (region, W, D, s) => ({ W, D, region, door: { x: W * [0.3, 0.68, 0.5, 0.3][s % 4], w: 1 }, windows: [{ wall: 'front', a: W * [0.52, 0.08, 0.74, 0.52][s % 4], b: W * [0.92, 0.46, 0.94, 0.92][s % 4], sill: 0.9, head: 2.5 }], backAt: s % 4 === 3 ? null : W * [0.6, 0.25, 0.75][s % 4] });
const look = (r) => (r === 'jp' ? 'jp-urban' : 'urban');
const L = { lacks: [], wrong: [], wood: [], pitch: [], behind: [], hood: [], seats: [], empty: [], hall: [], same: [], unlike: [], dress: [], lit: [], glare: [] }, layouts = {}, moods = {};
let count = 0, slow = 0;
for (const region of ['us', 'jp']) {
  if (arg('region', region) !== region) continue;
  const reg = R.REGIONS[region];
  for (const [W, D] of SIZES[region]) {
    let last = null;
    for (let s = 0; s < N; s++) {
      const id = `${region} ${W}x${D} #${s}`, t0 = Date.now(), p = V.build(def, spaceOf(region, W, D, s), { seed: 101 + s * 17, look: look(region) });
      slow = Math.max(slow, Date.now() - t0); count++;
      if (!p) { L.lacks.push(id + ' nothing fits'); continue; }
      if (p.lacks.length) L.lacks.push(id + ' ' + p.lacks[0]);
      const wrong = I.problems(p); if (wrong.length) L.wrong.push(id + ' ' + wrong[0]);
      const by = (r) => p.pieces.filter((q) => q.role === r);
      // each bar and its back bar: one species, one stain; the bartenders between them
      for (const g of new Set(by('bar').map((q) => q.group))) {
        const b = by('bar').filter((q) => q.group === g), k = by('back bar').filter((q) => q.group === g);
        for (const q of k) if (q.spec.species !== b[0].spec.species || (q.spec.finish === 'wood' && q.spec.colors.wood !== b[0].spec.colors.wood) || (q.spec.counter === 'wood' && q.spec.colors.top !== b[0].spec.colors.wood)) L.wood.push(`${id} ${b[0].spec.species}/${q.spec.species}`);
        if (b[0].spec.plan === 'straight') { const gap = Math.max(b[0].rect[0] - k[0].rect[2], k[0].rect[0] - b[0].rect[2], b[0].rect[1] - k[0].rect[3], k[0].rect[1] - b[0].rect[3]); if (gap < reg.barAisle - 0.03) L.behind.push(`${id} ${gap.toFixed(2)} m behind the bar`); }
        const st = by('bar stool').filter((q) => q.group === g);
        for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) { const d = Math.hypot(st[i].x - st[j].x, st[i].y - st[j].y); if (d < reg.stool - 0.03) L.pitch.push(`${id} stools ${d.toFixed(2)} m apart`); }
      }
      // a hood over every range
      for (const c of by('cook line')) if (!by('hood').some((h) => h.z0 > 1.5 && Math.min(h.rect[2], c.rect[2]) - Math.max(h.rect[0], c.rect[0]) > 0.3 && Math.min(h.rect[3], c.rect[3]) - Math.max(h.rect[1], c.rect[1]) > 0.3)) L.hood.push(id);
      const m2 = (W * D) / Math.max(1, p.seats); if (!def.shop && (m2 < 1.5 || (m2 > 11 && !MB.venueCheck.waits(p)))) L.seats.push(`${id} ${m2.toFixed(1)} m2 a seat`);
      // no open floor the size of a room left bare: the largest square clear of everything, the ways too
      const busy = p.pieces.filter((q) => q.z0 < 1.5 && !q.flat).flatMap((q) => I.pieceRects(q)).concat(p.walls.map((w) => [w.x0, w.y0, w.x1, w.y1]), p.staff, p.ways, [...p.areas, ...(p.insets || [])].filter((a) => R.AREAS[a.kind].open).map((a) => a.rect)); // (a dance floor is meant to be open)
      let big = 0, spot = ''; for (let x = 0.3; x < W; x += 0.3) for (let y = 0.3; y < D; y += 0.3) { let r = Math.min(x, y, W - x, D - y); for (const b of busy) { r = Math.min(r, Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3])); if (r <= big) break; } if (r > big) { big = r; spot = `${x.toFixed(1)}, ${y.toFixed(1)}`; } }
      if (big * 2 > 3.4) L.empty.push(`${id} ${(big * 2).toFixed(1)} m square at ${spot}`);
      for (const a of p.areas) { if (!a.finish || !a.finish.floorMat || a.finish.wall == null) L.dress.push(`${id} ${a.id}`); if (!p.pieces.some((q) => /^(light|lamp|pool lamp|dance floor lights)$/.test(q.role) && q.x > a.rect[0] && q.x < a.rect[2] && q.y > a.rect[1] && q.y < a.rect[3]) && (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]) > 2) L.lit.push(`${id} ${a.id}`); }
      for (const q of p.pieces) if (/lamp|light/.test(q.role || '') && !['pool lamp', 'floor lamp'].includes(q.role) && q.z0 < 2) L.glare.push(`${id} ${q.role} ${q.z0.toFixed(2)} m up`);
      // the same place again, the same; the next one, not
      const key = (q) => JSON.stringify([q.areas, q.pieces.map((e) => [e.spec, e.x, e.y, e.a, e.z])]);
      if (s === 0 && key(V.build(def, spaceOf(region, W, D, s), { seed: 101, look: look(region) })) !== key(p)) L.same.push(id);
      const k = key(p); if (k === last) L.unlike.push(id); last = k;
      for (const a of p.areas) if (a.kind === 'bar' && !a.part) layouts[a.layout] = (layouts[a.layout] || 0) + 1;
      moods[region + ' ' + p.mood] = (moods[region + ' ' + p.mood] || 0) + 1;
    }
  }
}
ok(`${count} places: every area has what it needs`, L.lacks);
ok('nothing overlaps, blocks a door or a window, or stands where nobody can get to it', L.wrong);
ok('each back bar is its bar’s own wood', L.wood);
ok('stools the region’s distance apart', L.pitch);
ok('room for the bartenders', L.behind);
ok('a hood over every range', L.hood);
ok('seats for the floor there is', L.seats);
ok('no open floor left bare', L.empty);
ok('every area has its walls and floor', L.dress);
ok('every area is lit', L.lit);
ok('no lamp to walk into', L.glare);
ok('the same seed, the same place', L.same);
ok('the next seed, another', L.unlike);
ok('each layout of a bar comes up', arg('region', '') || N < 4 || TYPE !== 'bar' ? [] : ['straight', 'L', 'U'].filter((k) => !layouts[k]).map((k) => 'no ' + k));
console.log(JSON.stringify({ layouts, moods, slowestMs: slow }));
console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
process.exit(bad ? 1 : 0);
