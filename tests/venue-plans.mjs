// A sheet of floor plans to look at: one type of place at many sizes, its areas colored and named, no
// furniture (js/venue-carve.js). Red dashes: the ways kept clear.
//   node tests/venue-plans.mjs [type, default bar] [out folder, default the system's temp]
//        [--row 6 (that many side by side, each told of the two before it)] [--furnished] [--region us|jp] [--sizes 5x8,9x7] [--seed 11]
// Writes plans-us.png and plans-jp.png; furnished: furnished-us.png .. with every piece's outline
// (js/venue-furnish.js), what is wrong with a place in red under it.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf } from './venue-types.mjs';
import puppeteer from 'puppeteer-core';
import { chromePath } from './harness.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), load = (f) => import(pathToFileURL(path.join(ROOT, f)).href);
const args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) args[i] === '--furnished' ? (opt.furnished = true) : args[i].startsWith('--') ? (opt[args[i].slice(2)] = args[++i]) : rest.push(args[i]);
if (opt.furnished) globalThis.MB = (await load('tools/catalog-version.mjs')).load((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'));
await load('js/venue-rules.js'); await load('js/venue-carve.js'); if (opt.furnished) { await load('js/venue-furnish.js'); await load('js/venue-check.js'); }
const R = globalThis.MB.venueRules, C = globalThis.MB.venueCarve, id = rest[0] || 'bar', OUT = path.resolve(rest[1] || os.tmpdir()), def = typeOf(R, id);
const COLOR = { booths: '#d98f7a', banquettes: '#cfa1b8', 'private room': '#b7a06a', 'raw bar': '#8ec5dd', 'server station': '#5d7f56', 'singing room': '#f2a7c8', 'front desk': '#f6d5a0', 'drink station': '#7cc7c0', stage: '#e0533d', 'host corner': '#7a5cc0', 'dance floor': '#f7a8d8', 'dj booth': '#4b3fa8', 'coat check': '#d8b48a', vip: '#d9b84a', entry: '#ffffff', hostess: '#f6d5e5', waiting: '#e8d9f3', bar: '#f2b872', dining: '#a9d3a0', tables: '#d5e6a3', lounge: '#c3b1e1', games: '#f3e08a', kitchen: '#e79a8f', storage: '#c9b8a3', office: '#a8c6e8', utility: '#b9bdc2', hall: '#ececec', restroom: '#8fd3d8' };
const US = [[7, 12], [10, 12], [14, 10], [13, 14], [18, 14], [20, 18]], JP = [[5, 9], [7, 9], [10, 10], [10, 14], [15, 13]];
const OWN = { 'family-restaurant': { us: [[8, 13], [13, 11], [13, 14], [18, 14], [20, 18]], jp: [[8, 10], [10, 12], [14, 12], [18, 16]] }, steakhouse: { us: [[9, 14], [14, 11], [13, 14], [18, 14], [20, 18]], jp: JP.slice(1) }, italian: { us: US, jp: JP.slice(0, 4) }, bistro: { us: US.slice(0, 5), jp: [[4.5, 8], [5, 9], [7, 9], [10, 12]] }, seafood: { us: US, jp: JP.slice(1, 4) }, mexican: { us: US, jp: JP.slice(0, 3) }, 'karaoke-rooms': { us: [[9, 10], [14, 9], [13, 13], [20, 16]], jp: [[5, 9], [7, 9], [10, 10], [12, 16]] }, 'karaoke-bar': { us: [[6, 9], [9, 7], [10, 10], [13, 13], [18, 14]], jp: [[3.2, 7], [4, 5], [5, 7], [7, 9], [10, 10]] }, nightclub: { us: [[7, 10], [10, 10], [14, 10], [18, 14], [20, 18]], jp: [[5, 8], [7, 9], [10, 10], [12, 15]] } };
const SIZES = OWN[id] || { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 15]] };
if (opt.sizes) for (const r in SIZES) SIZES[r] = opt.sizes.split(',').map((v) => v.split('x').map(Number));
const WOOD = { bar: '#8a4b20', 'back bar': '#5e3213', 'bar stool': '#c98a4b', stool: '#c98a4b', chair: '#b98a5b', table: '#e2b98a', 'high table': '#e2b98a', 'booth table': '#e2b98a', booth: '#8c3b3b', sofa: '#6d5aa8', 'club chair': '#8d79c9', 'low table': '#e2b98a', 'pool table': '#2f7d4f', dartboard: '#c0392b', plant: '#3f8f3f', banquette: '#b0305a', 'reception counter': '#8a4b20', 'karaoke machine': '#1a1a1a', 'speaker stack': '#222', 'dj desk': '#4b3fa8', 'host desk': '#7a5cc0', stage: '#c96a4a', riser: '#9a8ad0', 'lit floor': '#e87ac8', 'mic stand': '#111', 'waiting bench': '#8a6ab0' };
// (each piece's own boxes, turned as it stands: what hangs over head height, thin outlines)
const pieces = (p, box) => p.pieces.slice().sort((a, b) => a.z0 - b.z0).map((q) => {
  const c = Math.cos(q.a), s = Math.sin(q.a), high = q.z0 > 1.9, fill = q.flat && !WOOD[q.role] ? '#ddd' : q.z0 > 0.9 ? '#444' : WOOD[q.role] || '#9aa3ab';
  return globalThis.MB.interiors.footprint(q.spec).boxes.slice(0, 40).map((b) => { const xs = [], ys = []; for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) { xs.push(q.x + c * x - s * y); ys.push(q.y + s * x + c * y); } return box([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], high ? 'fill="none" stroke="#e0a800" stroke-width=".5"' : `fill="${fill}" stroke="#222" stroke-width=".35"`); }).join('');
}).join('');
const PX = +opt.px || (opt.furnished ? 34 : 26), name = (a) => { const l = R.AREAS[a.kind].label.replace(' area', '').replace('Utility closet', 'Utility').replace('Back hall', 'Hall').replace('Singing room', 'Room'), n = a.part ? '' : (a.id.match(/-(?:more)?(\d+)$/) || [])[1]; return a.part ? '(' + l.toLowerCase() + ')' : l + (n ? ' ' + n : ''); };
const svg = (p) => {
  const { W, D } = p.room, X = (v) => (v * PX).toFixed(1), Y = (v) => ((D - v) * PX).toFixed(1), box = (r, more) => `<rect x="${X(r[0])}" y="${Y(r[3])}" width="${X(r[2] - r[0])}" height="${X(r[3] - r[1])}" ${more}/>`;
  let s = '';
  for (const a of p.areas) if (!a.inset) s += box(a.rect, `fill="${COLOR[a.kind]}"`);
  for (const a of [...p.areas, ...(p.insets || []).filter((q) => q.on)]) if (a.inset) s += box(a.rect, a.on ? `fill="${COLOR[a.kind]}" stroke="#222" stroke-width=".8"` : 'fill="#fff" fill-opacity=".55"');
  for (const r of p.ways) s += box(r, 'fill="none" stroke="#d33" stroke-width=".8" stroke-dasharray="3 3" opacity=".55"');
  for (const w of p.walls) s += box([w.x0, w.y0, w.x1, w.y1], 'fill="#333"');
  s += `<rect x="-2" y="-2" width="${W * PX + 4}" height="${D * PX + 4}" fill="none" stroke="#222" stroke-width="5"/>`;
  const line = (x0, y0, x1, y1, c, w) => `<line x1="${X(x0)}" y1="${Y(y0)}" x2="${X(x1)}" y2="${Y(y1)}" stroke="${c}" stroke-width="${w}"/>`;
  for (const w of p.windows) { const on = { front: [w.a, -0.08, w.b, -0.08], back: [w.a, D + 0.08, w.b, D + 0.08], left: [-0.08, w.a, -0.08, w.b], right: [W + 0.08, w.a, W + 0.08, w.b] }[w.wall]; s += line(...on, '#4aa3e0', 5); }
  for (const d of p.doors) {
    if (d.wall !== 'inner') { const y = d.wall === 'front' ? -0.08 : D + 0.08; s += line(d.x - d.w / 2, y, d.x + d.w / 2, y, '#fff', 6) + `<text x="${X(d.x)}" y="${(+Y(y) + (d.wall === 'front' ? 15 : -7)).toFixed(1)}" class="d">${d.wall === 'front' ? 'front door' : 'back door'}</text>`; continue; }
    const w = p.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, h = d.w / 2, [cx, cy] = d.at;
    s += box(sw ? [w.x0 - 0.01, cy - h, w.x1 + 0.01, cy + h] : [cx - h, w.y0 - 0.01, cx + h, w.y1 + 0.01], 'fill="#fff"');
    if (d.fixed) continue;
    const e = d.hinge === 'end' ? 1 : -1, hx = sw ? cx : cx + e * h, hy = sw ? cy + e * h : cy, tx = sw ? cx + d.swing * d.w : hx, ty = sw ? hy : cy + d.swing * d.w, ox = sw ? cx : cx - e * h, oy = sw ? cy - e * h : cy, turn = (tx - hx) * (oy - hy) - (ty - hy) * (ox - hx) > 0 ? 0 : 1;
    s += line(hx, hy, tx, ty, '#333', 1.6) + `<path d="M${X(tx)} ${Y(ty)} A${d.w * PX} ${d.w * PX} 0 0 ${turn} ${X(ox)} ${Y(oy)}" fill="none" stroke="#333" stroke-width=".7"/>`;
  }
  if (p.pieces) s += pieces(p, box);
  for (const a of p.areas) { if (a.inset && !a.on) continue; const w = (a.rect[2] - a.rect[0]) * PX, d = (a.rect[3] - a.rect[1]) * PX, n = name(a), up = w < n.length * 6 && d > w, len = up ? d : w, f = Math.max(7, Math.min(13, (len - 4) / (n.length * 0.56))), x = X((a.rect[0] + a.rect[2]) / 2), y = Y((a.rect[1] + a.rect[3]) / 2 + (!a.on && p.areas.some((q) => q.on === a.id && Math.abs(q.rect[0] + q.rect[2] - a.rect[0] - a.rect[2]) < 3.4 && q.rect[3] > (a.rect[1] + a.rect[3]) / 2 - 0.9 && q.rect[1] < (a.rect[1] + a.rect[3]) / 2 + 0.9) ? Math.min((a.rect[3] - a.rect[1]) / 2 - 0.6, 1.7) : 0)), m2 = Math.round((w * d) / PX / PX); s += `<text x="${x}" y="${y}" font-size="${f}"${a.on && !['drink station', 'hostess'].includes(a.kind) ? ' style="fill:#fff"' : ''}${up ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${n}${Math.min(w, d) > 44 ? `<tspan x="${x}" dy="13" font-size="10" fill="#555">${m2} m²</tspan>` : ''}</text>`; }
  return `<svg width="${W * PX + 24}" height="${D * PX + 44}" viewBox="-12 -20 ${W * PX + 24} ${D * PX + 44}">${s}</svg>`;
};
const browser = await puppeteer.launch({ headless: 'new', executablePath: chromePath() });
try {
  for (const region of opt.region ? [opt.region] : ['us', 'jp']) {
    let rows = '';
    for (const [W, D] of SIZES[region]) {
      const avoid = []; let cells = '';
      for (let k = 0; k < (+opt.row || 4); k++) {
        const i = opt.row ? 0 : k;
        const space = { W, D, region, door: { x: W * [0.3, 0.68, 0.5, 0.3][i], w: 1 }, windows: [{ wall: 'front', a: W * [0.52, 0.08, 0.74, 0.52][i], b: W * [0.92, 0.46, 0.94, 0.92][i] }, ...(i === 1 ? [{ wall: 'right', a: D * 0.15, b: D * 0.4 }] : [])], backAt: i === 3 ? null : W * [0.6, 0.25, 0.75][i] };
        const seed = (+opt.seed || 11) + k, p = opt.furnished ? globalThis.MB.venueFurnish.build(def, space, { seed, look: region === 'jp' ? 'jp-urban' : 'urban', near: avoid.slice(-2) }) : C.carve(def, space, { seed, avoid }); if (!p) { cells += '<div>nothing fits</div>'; continue; }
        avoid.push(opt.furnished ? p.card : p.sig); cells += `<div>${svg(p)}${p.pieces ? `<p>${p.mood}, ${p.seats} seats${[...p.wrong, ...p.unlike].map((q) => `<br><b>${q.what}</b>`).join('')}</p>` : ''}</div>`;
      }
      rows += `<h2>${W} × ${D} m, ${Math.round(W * D)} m² (${Math.round(W * D * 10.764)} sq ft)</h2><section>${cells}</section>`;
    }
    const page = await browser.newPage(), f = path.join(OUT, `${opt.furnished ? 'furnished' : 'plans'}-${region}.png`);
    await page.setViewport({ width: Math.max(700, 60 + (+opt.row || 4) * (Math.max(...SIZES[region].map((q) => q[0])) * PX + 42)), height: 800 });
    await page.setContent(`<style>body{font:14px Segoe UI,sans-serif;margin:24px;background:#fff}h1{margin:0 0 4px}h2{font-size:16px;margin:18px 0 6px}section{display:flex;gap:18px;align-items:flex-end}text{text-anchor:middle;dominant-baseline:middle;fill:#111}.d{font-size:9px;fill:#666}p{font-size:11px;max-width:320px;margin:2px 0}b{color:#c00}</style><h1>${def.label}: ${R.REGIONS[region].label}, ${opt.furnished ? 'furnished' : 'areas only'}</h1>Front of each at the bottom. Blue: windows. Red dashes: floor kept clear to walk. Side by side, each unlike the ones by it.${rows}`);
    await page.screenshot({ path: f, fullPage: true }); console.log(f);
  }
} finally { await browser.close(); }
