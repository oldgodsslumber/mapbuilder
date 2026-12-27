// A sheet of floor plans to look at: one type of place at many sizes, its areas colored and named, no
// furniture (js/venue-carve.js). Red dashes: the ways kept clear.
//   node tests/venue-plans.mjs [type, default bar] [out folder, default the system's temp]
//        [--row 6 (that many side by side, each told of the two before it)] [--furnished] [--drive 1 (a drive-up window on every other one)] [--region us|jp] [--sizes 5x8,9x7] [--seed 11]
// Writes plans-us.png and plans-jp.png; furnished: furnished-us.png .. with every piece's outline
// (js/venue-furnish.js), what is wrong with a place in red under it.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf, worksSpace, LOTS, lotOf } from './venue-types.mjs';
import puppeteer from 'puppeteer-core';
import { chromePath } from './harness.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), load = (f) => import(pathToFileURL(path.join(ROOT, f)).href);
const args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) ['--furnished', '--lot'].includes(args[i]) ? (opt[args[i].slice(2)] = true) : args[i].startsWith('--') ? (opt[args[i].slice(2)] = args[++i]) : rest.push(args[i]);
if (opt.furnished) globalThis.MB = (await load('tools/catalog-version.mjs')).load((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'));
await load('js/venue-rules.js'); await load('js/venue-carve.js'); if (opt.furnished) { await load('js/venue-furnish.js'); await load('js/venue-check.js'); }
const R = globalThis.MB.venueRules, C = globalThis.MB.venueCarve, id = rest[0] || 'bar', OUT = path.resolve(rest[1] || os.tmpdir()), def = typeOf(R, id);
await load('js/venue-colors.js'); const COLOR = globalThis.MB.venueColors;
const US = [[7, 12], [10, 12], [14, 10], [13, 14], [18, 14], [20, 18]], JP = [[5, 9], [7, 9], [10, 10], [10, 14], [15, 13]];
const OWN = { 'phone-store': { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [17, 14]], jp: [] }, 'physical-therapy': { us: [[8, 11], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [18, 18]], jp: [] }, 'black-box-theater': { us: [[12, 11], [11, 14], [15, 11], [13, 15], [18, 14], [20, 17]], jp: [] }, 'comic-shop': { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [17, 17]], jp: [] }, 'oil-heating': { us: [[12, 13], [14, 14], [16, 13], [15.5, 18], [18, 16], [20, 18]], jp: [] }, 'sign-shop': { us: [[11.5, 12], [12, 16], [15, 13], [15.5, 17], [18, 15], [20, 18]], jp: [] }, 'construction-company': { us: [[12, 13], [14, 14], [17, 13], [15.5, 18], [18, 16], [20, 18]], jp: [] }, 'stone-yard': { us: [[12, 13], [14, 14], [17, 13], [15.5, 18], [18, 16], [20, 18]], jp: [] }, 'boat-repair': { us: [[9.7, 14.7], [9.7, 20], [11.7, 17.7], [13.2, 21], [14.7, 23.7]], jp: [] }, 'boat-builder': { us: [[8.7, 19.7], [9.7, 23], [10.7, 27], [12.7, 21], [12.7, 28]], jp: [] }, 'boat-storage': { us: [[7.7, 8.7], [8.7, 11], [9.7, 9.7], [11.7, 9.5], [11.7, 13.7]], jp: [] }, 'auto-garage': { us: [[11.7, 9.7], [11.7, 13.7], [13.7, 11.7], [15.7, 15.7], [17.7, 11.7], [19.7, 15.7]], jp: [] }, 'arcade-bar': { us: [[7, 10], [9, 12], [12, 10], [11, 15], [16, 13], [20, 17]], jp: [] }, 'board-game-store': { us: [[5.5, 8], [7, 10], [10, 8], [9, 13], [14, 12], [18, 17]], jp: [] }, 'painting-studio': { us: [[6.5, 8.5], [8, 10], [10, 8.5], [9, 13], [14, 11], [16, 14]], jp: [] }, 'pottery-painting': { us: [[5.5, 8.5], [7, 10], [10, 8.5], [9, 13], [14, 12], [16, 15]], jp: [] }, drugstore: { us: [[12, 11], [10, 14], [15, 12], [14, 16], [18, 14], [20, 16], [16, 18], [20, 18]], jp: [] }, 'cheese-shop': { us: [[5, 7.5], [6, 9], [8, 10], [10, 13], [14, 14]], jp: [] }, 'barber-shop': { us: [[4.5, 6.5], [5, 9], [7, 9], [8, 12], [12, 13]], jp: [] }, 'yarn-shop': { us: [[5, 8], [6.5, 9], [8, 11], [11, 13], [16, 17]], jp: [] }, 'tea-shop': { us: [[4.5, 7], [6, 9], [8, 10], [10, 13], [13, 14]], jp: [] }, jeweler: { us: [[4.5, 7], [6, 9], [8, 10], [10, 13], [14, 14]], jp: [] }, 'candy-shop': { us: [[4.5, 7], [6, 9], [8, 10], [10, 13], [14, 14]], jp: [] }, florist: { us: [[4.5, 7], [6, 9], [8, 10], [10, 13], [14, 14]], jp: [] }, 'toy-store': { us: [[4.5, 7], [6, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, 'gift-shop': { us: [[5, 7], [6.5, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, gallery: { us: [[5, 7], [6.5, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, boutique: { us: [[5, 7], [6.5, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, 'marine-supply': { us: [[6.5, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, antiques: { us: [[5, 7], [6.5, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, 'real-estate': { us: [[5, 7], [6.5, 9], [8, 10], [10, 12], [14, 13], [18, 13]], jp: [] }, bookstore: { us: [[5, 7], [6.5, 9], [8, 10], [10, 13], [14, 14], [18, 17]], jp: [] }, ramen: { us: [], jp: [[5, 7], [5, 8], [6, 9], [8, 11]] }, soba: { us: [], jp: [[5, 7], [6, 8], [8, 9], [10, 13]] }, gyudon: { us: [], jp: [[5, 7], [7, 8], [9, 10], [10, 13]] }, sushi: { us: [[7, 11], [12, 9], [13, 14], [18, 14]], jp: [[5, 7], [6, 8], [8, 10], [10, 14]] }, 'conveyor-sushi': { us: [[10, 12], [14, 12], [18, 16]], jp: [[8, 10], [10, 13], [15, 15]] }, 'fast-food': { us: [[8, 12], [13, 9], [12, 13], [18, 13], [20, 16]], jp: [[5, 10], [7, 9], [10, 10], [12, 15]] }, pizzeria: { us: [[7, 10], [8, 12], [12, 9], [13, 13], [18, 14]], jp: [[4.5, 8], [6, 9], [9, 10], [10, 13]] }, takeout: { us: [[5.5, 8.5], [6, 11], [10, 8], [9, 14]], jp: [[5, 5.5], [5, 7], [6, 9]] }, 'plate-lunch': { us: [[7, 9], [7, 11], [11, 8], [12, 13]], jp: [] }, barbecue: { us: [[8, 12], [14, 10], [13, 14], [18, 14], [20, 16]], jp: [] }, buffet: { us: [[13, 14], [18, 13], [20, 14], [20, 18]], jp: [[10, 12], [13, 13], [18, 14], [18, 18]] }, 'family-restaurant': { us: [[8, 13], [13, 11], [13, 14], [18, 14], [20, 18]], jp: [[8, 10], [10, 12], [14, 12], [18, 16]] }, steakhouse: { us: [[9, 14], [14, 11], [13, 14], [18, 14], [20, 18]], jp: JP.slice(1) }, italian: { us: US, jp: JP.slice(0, 4) }, bistro: { us: US.slice(0, 5), jp: [[4.5, 8], [5, 9], [7, 9], [10, 12]] }, seafood: { us: US, jp: JP.slice(1, 4) }, mexican: { us: US, jp: JP.slice(0, 3) }, 'karaoke-rooms': { us: [[9, 10], [14, 9], [13, 13], [20, 16]], jp: [[5, 9], [7, 9], [10, 10], [12, 16]] }, 'karaoke-bar': { us: [[6, 9], [9, 7], [10, 10], [13, 13], [18, 14]], jp: [[3.2, 7], [4, 5], [5, 7], [7, 9], [10, 10]] }, nightclub: { us: [[7, 10], [10, 10], [14, 10], [18, 14], [20, 18]], jp: [[5, 8], [7, 9], [10, 10], [12, 15]] } };
const SIZES = OWN[id] || { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 15]] };
if (opt.sizes) for (const r in SIZES) SIZES[r] = opt.sizes.split(',').map((v) => v.split('x').map(Number));
const WOOD = { 'order counter': '#7a4a2c', 'steam table': '#8f5a44', 'long table': '#e2b98a', bench: '#b98a5b', 'window ledge': '#7a4a2c', smoker: '#2d2a2a', register: '#222', bar: '#8a4b20', 'back bar': '#5e3213', 'bar stool': '#c98a4b', stool: '#c98a4b', chair: '#b98a5b', table: '#e2b98a', 'high table': '#e2b98a', 'booth table': '#e2b98a', booth: '#8c3b3b', sofa: '#6d5aa8', 'club chair': '#8d79c9', 'low table': '#e2b98a', 'pool table': '#2f7d4f', dartboard: '#c0392b', plant: '#3f8f3f', banquette: '#b0305a', 'reception counter': '#8a4b20', 'karaoke machine': '#1a1a1a', 'speaker stack': '#222', 'dj desk': '#4b3fa8', 'host desk': '#7a5cc0', stage: '#c96a4a', riser: '#9a8ad0', 'lit floor': '#e87ac8', 'mic stand': '#111', 'waiting bench': '#8a6ab0' };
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
  for (const w of p.windows) { const on = { front: [w.a, -0.08, w.b, -0.08], back: [w.a, D + 0.08, w.b, D + 0.08], left: [-0.08, w.a, -0.08, w.b], right: [W + 0.08, w.a, W + 0.08, w.b] }[w.wall]; s += line(...on, w.overhead ? '#f08a24' : '#4aa3e0', w.overhead ? 7 : 5); if (w.overhead) s += `<text x="${X((w.a + w.b) / 2)}" y="${(+Y(0) + 15).toFixed(1)}" class="d">overhead door</text>`; }
  for (const q of p.stands || []) { const x = X((q.rect[0] + q.rect[2]) / 2), y = Y((q.rect[1] + q.rect[3]) / 2); s += box(q.rect, 'fill="#fff" fill-opacity=".6" stroke="#555" stroke-width="1.4" stroke-dasharray="7 4" rx="8"') + `<text x="${x}" y="${y}" font-size="11" transform="rotate(-90 ${x} ${y})">${q.what}</text>`; }
  for (const d of p.doors) {
    if (d.kind === 'bay') { s += line(d.x - d.w / 2, -0.08, d.x + d.w / 2, -0.08, '#e07b2a', 8) + `<text x="${X(d.x)}" y="${(+Y(-0.08) + 15).toFixed(1)}" class="d">big door ${d.w.toFixed(1)} m</text>`; continue; }
    if (d.wall !== 'inner') { const y = d.wall === 'front' ? -0.08 : D + 0.08; s += line(d.x - d.w / 2, y, d.x + d.w / 2, y, '#fff', 6) + `<text x="${X(d.x)}" y="${(+Y(y) + (d.wall === 'front' ? 15 : -7)).toFixed(1)}" class="d">${d.wall === 'front' ? 'front door' : 'back door'}</text>`; continue; }
    const w = p.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, h = d.w / 2, [cx, cy] = d.at;
    s += box(sw ? [w.x0 - 0.01, cy - h, w.x1 + 0.01, cy + h] : [cx - h, w.y0 - 0.01, cx + h, w.y1 + 0.01], 'fill="#fff"');
    if (d.fixed) continue;
    const e = d.hinge === 'end' ? 1 : -1, hx = sw ? cx : cx + e * h, hy = sw ? cy + e * h : cy, tx = sw ? cx + d.swing * d.w : hx, ty = sw ? hy : cy + d.swing * d.w, ox = sw ? cx : cx - e * h, oy = sw ? cy - e * h : cy, turn = (tx - hx) * (oy - hy) - (ty - hy) * (ox - hx) > 0 ? 0 : 1;
    s += line(hx, hy, tx, ty, '#333', 1.6) + `<path d="M${X(tx)} ${Y(ty)} A${d.w * PX} ${d.w * PX} 0 0 ${turn} ${X(ox)} ${Y(oy)}" fill="none" stroke="#333" stroke-width=".7"/>`;
  }
  if (p.pieces) s += pieces(p, box);
  for (const a of p.areas) { if (a.inset && !a.on) continue; const w = (a.rect[2] - a.rect[0]) * PX, d = (a.rect[3] - a.rect[1]) * PX, n = name(a), at0 = p.stands && R.AREAS[a.kind].bay && p.stands[0] ? [0, p.stands[0].rect[3] + 0.5] : null, up = w < n.length * 6 && d > w, len = up ? d : w, f = Math.max(7, Math.min(13, (len - 4) / (n.length * 0.56))), x = X((a.rect[0] + a.rect[2]) / 2), y = Y((a.rect[1] + a.rect[3]) / 2 + (!a.on && p.areas.some((q) => q.on === a.id && !def.works && Math.abs(q.rect[0] + q.rect[2] - a.rect[0] - a.rect[2]) < 3.4 && q.rect[3] > (a.rect[1] + a.rect[3]) / 2 - 0.9 && q.rect[1] < (a.rect[1] + a.rect[3]) / 2 + 0.9) ? Math.min((a.rect[3] - a.rect[1]) / 2 - 0.6, 1.7) : 0)), m2 = Math.round((w * d) / PX / PX); s += `<text x="${x}" y="${at0 ? Y(Math.min(a.rect[3] - 0.9, at0[1])) : y}" font-size="${f}"${a.on && !def.works && !['drink station', 'hostess'].includes(a.kind) ? ' style="fill:#fff"' : ''}${up ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${n}${Math.min(w, d) > 44 ? `<tspan x="${x}" dy="13" font-size="10" fill="#555">${m2} m²</tspan>` : ''}</text>`; }
  return `<svg width="${W * PX + 24}" height="${D * PX + 44}" viewBox="-12 -20 ${W * PX + 24} ${D * PX + 44}">${s}</svg>`;
};
// (--lot: a works on its whole lot, the building's rooms and what stands outside it together: js/works-carve.js)
const OUTSIDE = { 'customer parking': '#c9d6e6', 'staff parking': '#d5dde6', 'spare ground': '#bcd6a4', 'front green': '#bcd6a4', 'bulk tanks': '#e58f7a', 'loading rack': '#f0b46a', 'oil trucks': '#e8cf7a', 'van row': '#a9c8e6', 'pickup row': '#b5c4e0', dumpster: '#8fa08f', 'scrap tanks': '#b99a86', 'hull row': '#8fc6d8', 'trailer boats': '#a5d8cf', 'boats for sale': '#f3c0d2', 'mast rack': '#d8b07a', 'cradles and stands': '#c3a5d8', 'wash pad': '#7fb7ea', 'hull shed': '#cdb6a0', 'timber shed': '#d9a860', 'timber lean-to': '#d9a860', 'log pile': '#b98a5b', 'launch trailer': '#8fc6d8', 'cars waiting': '#e8cf7a', 'cars done': '#a9d3a0', 'tire cage': '#8d8d95', 'waste oil': '#b99a86', 'covered bay': '#f0b46a', 'tow drop': '#e58f7a', 'bucket trucks': '#e8cf7a', 'posts and steel': '#9fb0bd', 'finished signs': '#f3c0d2', 'sign garden': '#f59fc0', 'paint shed': '#cdb6a0', 'machine row': '#f2c14e', 'trailer row': '#a9c8e6', containers: '#7ea6a0', 'lumber shed': '#d9a860', 'material racks': '#c3a5d8', 'cold barn': '#cdb6a0', 'staging lean-to': '#d9a860', bins: '#e0c48c', 'pallet rows': '#d98f76', 'slab racks': '#9fb0bd', 'cutting shed': '#cdb6a0', 'stone garden': '#a9d38a', 'truck loading': '#e8cf7a' };
const lotSvg = (o, p, inner) => {
  const Q = globalThis.MB.worksRules, X = (v) => (v * PX).toFixed(1), Y = (v) => ((o.D - v) * PX).toFixed(1), box = (r, more) => `<rect x="${X(r[0])}" y="${Y(r[3])}" width="${X(r[2] - r[0])}" height="${X(r[3] - r[1])}" ${more}/>`;
  let s = box([0, 0, o.W, o.D], 'fill="#d9e6cc"');
  s += box([0, 1, o.W, o.D], 'fill="#e4e1d8"'); for (const r of p.drives) s += box(r, 'fill="#d2d3d3"'); for (const r of p.walks) s += box(r, 'fill="#f1efe8" stroke="#aaa" stroke-width=".8"');
  for (const a of p.areas) {
    const K = Q.KINDS[a.kind], roof = K.roof; s += box(a.rect, `fill="${OUTSIDE[a.kind]}" stroke="#444" stroke-width="${roof ? 3 : 1}" ${roof && roof !== 'building' ? 'stroke-dasharray="9 5"' : ''}`);
    const st = a.stands || K.stands, along = (a.face === 'left' || a.face === 'right') !== !!a.along;
    for (const r of a.spaces) { s += box(r, 'fill="none" stroke="#fff" stroke-width="1.4"'); if (!st) continue; const [w, l] = Q.STANDS[st], cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, h = along ? [l / 2, w / 2] : [w / 2, l / 2]; s += box([cx - h[0], cy - h[1], cx + h[0], cy + h[1]], `rx="${/boat/.test(st) ? w * PX * 0.45 : 6}" fill="#fff" fill-opacity=".65" stroke="#555" stroke-width="1" stroke-dasharray="4 3"`); }
    const w = (a.rect[2] - a.rect[0]) * PX, d = (a.rect[3] - a.rect[1]) * PX, up = d > w * 1.25, L0 = up ? d : w, S0 = up ? w : d, name1 = K.label + (roof && !/shed|rack|barn|lean-to|cage/i.test(K.label) ? ' (' + roof + ')' : ''), words = name1.split(' '), rows = []; let f = 16;
    const wrap = () => { rows.length = 0; let t = ''; for (const q of words) { if (t && (t + ' ' + q).length * f * 0.54 > L0 - 8) { rows.push(t); t = q; } else t = t ? t + ' ' + q : q; } rows.push(t); return rows.length * f * 1.15 <= S0 - 2 && rows.every((q) => q.length * f * 0.54 <= L0 - 4); };
    while (!wrap() && f > 7) f -= 1; const cx = +X((a.rect[0] + a.rect[2]) / 2), cy = +Y((a.rect[1] + a.rect[3]) / 2);
    s += `<g transform="translate(${cx} ${cy})${up ? ' rotate(-90)' : ''}" text-anchor="middle" font-size="${f}" font-weight="600" fill="#111" stroke="#fff" stroke-width="3" paint-order="stroke">${rows.map((q, i) => `<text y="${((i - (rows.length - 1) / 2) * f * 1.15 + f * 0.35).toFixed(1)}">${q}</text>`).join('')}</g>`;
  }
  const fence = [[0, 1, 0, o.D], [0, o.D, o.W, o.D], [o.W, 1, o.W, o.D], [0, 1, p.gate[0], 1], [p.gate[1], 1, o.W, 1]]; for (const [a, b, c, d] of fence) s += `<line x1="${X(a)}" y1="${Y(b)}" x2="${X(c)}" y2="${Y(d)}" stroke="#6b5a48" stroke-width="3" stroke-dasharray="2 4"/>`;
  s += `<text x="${X((p.gate[0] + p.gate[1]) / 2)}" y="${+Y(0) + 17}" text-anchor="middle" font-size="14" font-weight="600">way in</text>`;
  const bx = (p.building[0] + 0.15) * PX, by = (o.D - p.building[3] + 0.15) * PX;
  s += box(p.building, 'fill="#fff" stroke="#111" stroke-width="3"') + inner.replace('<svg ', `<svg overflow="visible" x="${(bx - 12).toFixed(1)}" y="${(by - 20).toFixed(1)}" `);
  return `<svg width="${o.W * PX + 10}" height="${o.D * PX + 30}" viewBox="-5 -5 ${o.W * PX + 10} ${o.D * PX + 30}">${s}</svg>`;
};
const browser = await puppeteer.launch({ headless: 'new', executablePath: chromePath() });
if (opt.lot) try {
  await load('js/works-rules.js'); await load('js/works-carve.js'); const page = await browser.newPage(); let rows = '';
  for (const s of LOTS[id]) {
    const seen = [], near = []; let cells = '';
    for (let k = 0; k < (+opt.row || 3); k++) {
      const { space, o } = lotOf(R, def, s, k), seed = (+opt.seed || 11) + k, p = C.carve(def, space, { seed, near: seen.slice(-2) }), l = globalThis.MB.worksCarve.carve(o, { seed: seed + 90, near: near.slice(-2) });
      if (!p || p.fail || !l) { console.log(id, s.join('x'), k, 'no plan', p && p.fail); continue; } if (l.problems.length) console.log(id, s.join('x'), k, l.problems.join('; ')); seen.push(p.sig); near.push(l.sig); cells += `<div>${lotSvg(o, l, svg(p))}</div>`;
    }
    rows += `<h2>Lot ${s[0]} × ${s[1]} m, building ${s[2]} × ${s[3]} m inside</h2><section>${cells}</section>`;
  }
  await page.setViewport({ width: Math.ceil(80 + (+opt.row || 3) * (Math.max(...LOTS[id].map((q) => q[0])) * PX + 28)), height: 900 });
  await page.setContent(`<style>body{font:14px Segoe UI,sans-serif;margin:24px;background:#fff}h1{margin:0 0 4px;font-size:34px}p{font-size:19px;margin:0 0 6px}h2{font-size:22px;margin:22px 0 8px}section{display:flex;gap:18px;align-items:flex-end}svg svg text{text-anchor:middle;dominant-baseline:middle;fill:#111}.d{font-size:9px;fill:#666}</style><h1>${def.label}: the whole lot, inside and out</h1><p>The street is at the bottom. Heavy outline: the building and its rooms. Dashed outline: a roof on posts. Dark gray: kept clear to drive. Brown dots: fence.</p>${rows}`);
  const f = path.join(OUT, `lot-${id}.png`); await page.screenshot({ path: f, fullPage: true }); console.log(f); await browser.close(); process.exit(0);
} catch (e) { console.log(e); await browser.close(); process.exit(1); }
try {
  for (const region of opt.region ? [opt.region] : ['us', 'jp']) {
    if (!SIZES[region].length) continue;
    let rows = '';
    for (const [W, D] of SIZES[region]) {
      const avoid = []; let cells = '';
      for (let k = 0; k < (+opt.row || 4); k++) {
        const i = opt.row ? 0 : k;
        const space = def.works === true ? worksSpace(id, W, D, k) : { W, D, region, door: { x: W * [0.3, 0.68, 0.5, 0.3][i], w: 1 }, windows: [{ wall: 'front', a: W * [0.52, 0.08, 0.74, 0.52][i], b: W * [0.92, 0.46, 0.94, 0.92][i] }, ...(i === 1 && id !== 'black-box-theater' ? [{ wall: 'right', a: D * 0.15, b: D * 0.4 }] : [])], backAt: i === 3 ? null : W * [0.6, 0.25, 0.75][i] };
        // (a works: the front its building shows, js/venue-rules.js R.worksFront; the office at one end or the other)
        if (def.works && def.works !== true) { const f = R.worksFront(def, W, ['lo', 'hi'][k % 2]), far = k % 2 ? 'left' : 'right'; Object.assign(space, { door: f.door, windows: [...f.windows, ...f.overhead, ...(k > 1 ? [{ wall: k > 2 ? (k % 2 ? 'right' : 'left') : far, a: D * 0.42, b: D * 0.42 + 1.4 }] : [])], backAt: k === 3 ? null : W * [0.72, 0.4, 0.55][k % 3] }); }
        if (opt.drive && k % 2) { const at = Math.max(D * 0.3, D - (D > 11 ? 4.92 : Math.max(2, D * 0.3)) - (id === 'bank' ? 1 : 1.9)); space.windows = [...space.windows.filter((w) => w.wall === 'front'), { wall: k > 1 ? 'left' : 'right', a: at - 0.7, b: at + 0.7, drive: id }]; }
        const seed = (+opt.seed || 11) + k, p = opt.furnished ? globalThis.MB.venueFurnish.build(def, space, { seed, look: region === 'jp' ? 'jp-urban' : 'urban', near: avoid.slice(-2) }) : C.carve(def, space, { seed, avoid }); if (!p) { cells += '<div>nothing fits</div>'; continue; }
        avoid.push(opt.furnished ? p.card : p.sig); cells += `<div>${svg(p)}${p.pieces ? `<p>${p.mood}, ${p.seats} seats${[...p.wrong, ...p.unlike].map((q) => `<br><b>${q.what}</b>`).join('')}</p>` : ''}</div>`;
      }
      rows += `<h2>${W} × ${D} m, ${Math.round(W * D)} m² (${Math.round(W * D * 10.764)} sq ft)</h2><section>${cells}</section>`;
    }
    const page = await browser.newPage(), f = path.join(OUT, `${opt.furnished ? 'furnished' : 'plans'}-${region}.png`);
    await page.setViewport({ width: Math.ceil(Math.max(700, 60 + (+opt.row || 4) * (Math.max(...SIZES[region].map((q) => q[0])) * PX + 42))), height: 800 });
    await page.setContent(`<style>body{font:14px Segoe UI,sans-serif;margin:24px;background:#fff}h1{margin:0 0 4px}h2{font-size:16px;margin:18px 0 6px}section{display:flex;gap:18px;align-items:flex-end}text{text-anchor:middle;dominant-baseline:middle;fill:#111}.d{font-size:9px;fill:#666}p{font-size:11px;max-width:320px;margin:2px 0}b{color:#c00}</style><h1>${def.label}: ${R.REGIONS[region].label}, ${opt.furnished ? 'furnished' : 'areas only'}</h1>Front of each at the bottom. Blue: windows. Red dashes: floor kept clear to walk. Side by side, each unlike the ones by it.${rows}`);
    await page.screenshot({ path: f, fullPage: true }); console.log(f);
  }
} finally { await browser.close(); }
