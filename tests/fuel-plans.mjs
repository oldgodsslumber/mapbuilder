// Sheets of gas stations to look at: the lot (js/fuel-carve.js by js/lot-rules.js Q.FUEL) with the store's and the
// garage's rooms in it (venues/gas-mart.json, station-garage.json), the street at the bottom.
//   node tests/fuel-plans.mjs [out folder] [--seed 11] [--only 2] [--list] [--japan 1]
import path from 'path';
import os from 'os';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf } from './venue-types.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) args[i] === '--list' ? (opt.list = true) : args[i].startsWith('--') ? (opt[args[i].slice(2)] = args[++i]) : rest.push(args[i]);
for (const f of ['lot-rules', 'fuel-carve', 'fuel-carve-jp', 'venue-rules', 'venue-carve', 'venue-colors']) await import(pathToFileURL(path.join(ROOT, `js/${f}.js`)).href);
const MB = globalThis.MB, R = MB.venueRules, C = MB.venueCarve, COLOR = MB.venueColors, OUT = path.resolve(rest[0] || os.tmpdir()), seed0 = +(opt.seed || 11);
export const bays = (n, d = 9.8) => ({ w: 4.6 * n + 2.6, d, n, doors: Array.from({ length: n }, (_, i) => 1.9 + 4.6 * (i + 0.5)) });
// [title, [lot wide, deep, store wide, deep, garage bays, pumps, canopy]..]
export const pits = (n, d = 6.8) => ({ w: 3.9 * n + 2.8, d, n, doors: Array.from({ length: n }, (_, i) => 2.4 + 3.9 * (i + 0.5)) });
// (Japan's, js/fuel-carve-jp.js: .., hanging pumps, car washes, spaces wanted)
export const JAPAN = [
  ['Tiny town stand, pumps hanging from the canopy', [[13.5, 16, 5.4, 4.2, 0, 1, 1, 1, 0, 0], [17, 19, 6.4, 5, 0, 2, 1, 1, 0, 1]]],
  ['Neighborhood stand', [[21, 23.5, 6, 6.8, 1, 2, 1, 0, 0, 2], [27, 26.5, 8, 7, 1, 2, 1, 0, 1, 2]]],
  ['Roadside, with pits and a car wash', [[31, 29, 9, 7.6, 2, 4, 1, 0, 1, 4]]],
  ['Large self-service', [[42, 34, 12.6, 8.4, 3, 6, 1, 0, 2, 6]]],
];
export const SHEETS = opt.japan ? JAPAN : [
  ['One pump', [[20, 26, 6, 5, 0, 1, 0], [22, 28, 7.6, 6.2, 0, 1, 1], [28, 33, 7.5, 8, 1, 1, 0]]],
  ['Corner station', [[33, 36, 11, 8, 0, 2, 1], [38, 40, 14, 9, 0, 4, 1]]],
  ['Service station with a garage', [[38, 37, 9, 7.5, 2, 2, 1], [44, 41, 11, 9.8, 3, 3, 1]]],
  ['Large store', [[46, 42, 18, 11, 0, 4, 1], [48, 48, 20, 12, 0, 6, 1]]],
  ['Everything: large store, garage and eight pumps', [[60, 50, 21, 13, 3, 8, 1]]],
];
const LOT = { forecourt: '#c9ccd2', driveway: '#b9bcc2', planting: '#c4d9ac', 'front walk': '#efe7d6', dumpsters: '#8a7a66', 'pump island': '#f4f1ea', 'garage apron': '#d8d4c8', 'tank covers': '#a7adb8', 'price sign': '#e25b4a', 'air and water': '#8cc7d6', 'ice chest': '#7fc4ee', 'propane cage': '#e8a23c', 'vent pipes': '#777', 'fire wall': '#5a5550', 'car wash': '#6fa8dc', 'vacuum and mats': '#b6a4d6', 'kerosene pump': '#e08a5a', 'vending machines': '#e6c15a' };
const PX = 25, esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const station = ([W, D, sw, sd, n, pumps, roof, hang, wash, park], seed) => {
  if (opt.japan) {
    const t = Date.now(), why = {}, lot = MB.fuelCarve.japan({ W, D, store: [sw, sd], garage: n ? pits(n, sd) : null, door: sw * [0.38, 0.5, 0.62][seed % 3], pumps, canopy: !!roof, hang: !!hang, wash, park, oil: W > 18 }, { seed, why }); if (lot.fail) { console.log(why); return { lot, W, D }; }
    const t1 = Date.now(), w = sw - 0.3, x = lot.door[0] - lot.store[0] - 0.15, dw = w > 7 ? 1.7 : 0.95, win = [[0.3, x - dw / 2 - 0.2], [x + dw / 2 + 0.2, w - 0.3]].filter((q) => q[1] - q[0] > 0.8).map(([a, b]) => ({ wall: 'front', a, b })), store = C.carve(typeOf(R, 'jp-gas-room'), { W: w, D: sd - 0.3, region: 'jp', door: { x, w: dw }, windows: win, backAt: null }, { seed }), t2 = Date.now(); let garage = null;
    if (n) { const G = lot.garage, gw = G[2] - G[0] - 0.3, left = G[0] < lot.store[0]; garage = C.carve(typeOf(R, 'jp-gas-pit'), { W: gw, D: G[3] - G[1] - 0.3, region: 'jp', door: { x: left ? gw - 0.65 : 0.65, w: 0.9 }, bays: lot.doors.map((u) => ({ x: u - G[0] - 0.15, w: 3, h: 3 })), windows: [], backAt: null }, { seed }); }
    return { W, D, lot, store, garage, ms: [t1 - t, t2 - t1, Date.now() - t2] };
  }
  const t = Date.now(), lot = MB.fuelCarve.carve({ W, D, store: [sw, sd], garage: n ? bays(n) : null, door: sw * [0.38, 0.5, 0.62][seed % 3], pumps, canopy: !!roof }, { seed }); if (lot.fail) return { lot, W, D };
  const t1 = Date.now(), wall = 0.15, w = sw - 0.3, x = lot.door[0] - lot.store[0] - wall, dw = w > 9 ? 1.9 : 1, win = [[0.5, x - dw / 2 - 0.4], [x + dw / 2 + 0.4, w - 0.5]].filter((q) => q[1] - q[0] > 0.9).map(([a, b]) => ({ wall: 'front', a, b }));
  const store = C.carve(typeOf(R, 'gas-mart'), { W: w, D: sd - 0.3, region: 'us', door: { x, w: dw }, windows: win, backAt: w * (x > w / 2 ? 0.25 : 0.75) }, { seed }), t2 = Date.now(); let garage = null;
  if (n) { const G = lot.garage, gw = G[2] - G[0] - 0.3, left = G[0] < lot.store[0], gd = G[3] - G[1] - 0.3; garage = C.carve(typeOf(R, 'station-garage'), { W: gw, D: gd, region: 'us', door: { x: left ? gw - 0.85 : 0.85, w: 1 }, bays: lot.doors.map((u) => ({ x: u - G[0] - wall, w: 3.3, h: 3.4 })), windows: [], backAt: left ? 1 : gw - 1 }, { seed }); }
  return { W, D, lot, store, garage, ms: [t1 - t, t2 - t1, Date.now() - t2] };
};
const draw = (s) => {
  const { W, D, lot } = s, X = (u) => (u * PX).toFixed(1), Y = (v) => ((D - v) * PX).toFixed(1), box = (r, more) => `<rect x="${X(r[0])}" y="${Y(r[3])}" width="${X(r[2] - r[0])}" height="${X(r[3] - r[1])}" ${more}/>`;
  const text = (r, str, { max = 14, min = 8, c = '#222', b = '' } = {}) => { const w = (r[2] - r[0]) * PX, h = (r[3] - r[1]) * PX, up = h > w * 1.25 && w < str.length * 7, len = up ? h : w, f = Math.max(min, Math.min(max, (len - 5) / (str.length * 0.55), (up ? w : h) * 0.8)), x = X((r[0] + r[2]) / 2), y = Y((r[1] + r[3]) / 2), ws = str.split(' '); if (!up && f * str.length * 0.55 > w && ws.length > 1 && h > 26) { const k = Math.ceil(ws.length / 2); return `<text x="${x}" y="${+y - 6}" font-size="${Math.min(max, 11)}" fill="${c}">${esc(ws.slice(0, k).join(' '))}</text><text x="${x}" y="${+y + 7}" font-size="${Math.min(max, 11)}" fill="${c}">${esc(ws.slice(k).join(' '))}</text>`; } return `<text x="${x}" y="${y}" font-size="${f.toFixed(1)}" fill="${c}" ${b} ${up ? `transform="rotate(-90 ${x} ${y})"` : ''}>${esc(str)}</text>`; };
  let q = `<rect x="0" y="${Y(0)}" width="${X(W)}" height="${PX * 1.6}" fill="#e6dfd0"/><rect x="0" y="${+Y(0) + PX * 1.6}" width="${X(W)}" height="${PX * 1.7}" fill="#6d7078"/><text x="${X(W / 2)}" y="${+Y(0) + PX * 2.45}" font-size="15" fill="#fff">Street</text>`;
  for (const a of lot.areas) q += box(a.rect, `fill="${LOT[a.kind]}"${['pump island', 'tank covers', 'air and water', 'dumpsters', 'car wash', 'vacuum and mats', 'kerosene pump', 'vending machines'].includes(a.kind) ? ' stroke="#444"' : ''}`); for (const c of lot.cuts) q += `<rect x="${X(c.u0)}" y="${Y(0)}" width="${X(c.u1 - c.u0)}" height="${PX * 1.6}" fill="${LOT.driveway}"/>` + `<text x="${X((c.u0 + c.u1) / 2)}" y="${+Y(0) + PX * 0.8}" font-size="12">${c.way ? (c.way > 0 ? 'way in' : 'way out') : 'in and out'}</text>`;
  for (const r of lot.spots) q += box(r, 'fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="1.5" stroke-dasharray="6 4"') + text(r, 'car filling up', { max: 11, c: '#555' });
  for (const p of lot.pumps) q += box(p.along ? [p.at[0] - 0.5, p.at[1] - 0.3, p.at[0] + 0.5, p.at[1] + 0.3] : [p.at[0] - 0.3, p.at[1] - 0.5, p.at[0] + 0.3, p.at[1] + 0.5], 'fill="#d23c32" stroke="#222"');
  if (lot.canopy) q += box(lot.canopy, 'fill="none" stroke="#d23c32" stroke-width="2.5" stroke-dasharray="12 6"') + `<text x="${opt.japan ? X(lot.canopy[0] + 1.3) : X((lot.canopy[0] + lot.canopy[2]) / 2)}" y="${opt.japan ? +Y(lot.canopy[1]) - 9 : +Y(lot.canopy[3]) - 8}" font-size="13" fill="#b02a22">canopy</text>`;
  for (const z of lot.stalls) { q += box(z.rect, `fill="${z.accessible ? '#5f9be0' : '#a9c8ea'}" stroke="#fff" stroke-width="2"`) + (z.accessible ? text(z.rect, '♿', { max: 22, c: '#fff' }) : text(z.rect, 'parking', { max: 11, c: '#345' })); if (z.stripe) q += box(z.stripe, 'fill="#dfeaf7" stroke="#5f9be0"'); }
  for (const a of lot.areas) if (['tank covers', 'air and water', 'dumpsters', 'ice chest', 'propane cage', 'price sign', 'garage apron', 'car wash', 'vacuum and mats', 'kerosene pump', 'vending machines'].includes(a.kind)) q += text(a.rect, { 'tank covers': 'fuel tanks (buried)', 'garage apron': '', 'price sign': 'price sign', 'vending machines': 'vending', 'propane cage': 'propane', 'ice chest': 'ice' }[a.kind] ?? a.kind[0].toUpperCase() + a.kind.slice(1), { max: 12, min: 7 });
  const room = (p, at) => {
    if (!p) return ''; q += box(at, 'fill="#333"'); const o = [at[0] + 0.15, at[1] + 0.15], m = (r) => [r[0] + o[0], r[1] + o[1], r[2] + o[0], r[3] + o[1]]; if (p.fail) { q += text(at, 'NO PLAN', { c: '#fff' }); console.log('  no plan', p.fail); return ''; }
    q += box(m([0, 0, p.room.W, p.room.D]), 'fill="#fff"'); for (const a of p.areas) if (!a.inset) q += box(m(a.rect), `fill="${COLOR[a.kind]}"`); for (const a of [...p.areas, ...(p.insets || [])]) if (a.inset && a.on) q += box(m(a.rect), `fill="${COLOR[a.kind]}" stroke="#222" stroke-width=".8"`);
    for (const w of p.walls) q += box(m([w.x0, w.y0, w.x1, w.y1]), 'fill="#333"');
    for (const w of p.windows) q += box(m({ front: [w.a, -0.14, w.b, -0.02], back: [w.a, p.room.D + 0.02, w.b, p.room.D + 0.14], left: [-0.14, w.a, -0.02, w.b], right: [p.room.W + 0.02, w.a, p.room.W + 0.14, w.b] }[w.wall]), 'fill="#6bbcf0"');
    for (const z of p.stands || []) q += box(m(z.rect), 'fill="#fff" fill-opacity=".6" stroke="#555" stroke-dasharray="7 4" rx="8"') + text(m(z.rect), 'car on a lift', { max: 12 });
    for (const d of p.doors) { if (d.kind === 'bay') q += box(m([d.x - d.w / 2, -0.15, d.x + d.w / 2, 0]), 'fill="#e07b2a"'); else if (d.wall !== 'inner') { const y = d.wall === 'front' ? -0.15 : p.room.D; q += box(m([d.x - d.w / 2, y, d.x + d.w / 2, y + 0.15]), 'fill="#fff" stroke="#2a6" stroke-width="1.5"'); } else { const w = p.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, h = d.w / 2, [cx, cy] = d.at; q += box(m(sw ? [w.x0, cy - h, w.x1, cy + h] : [cx - h, w.y0, cx + h, w.y1]), 'fill="#fff"'); } }
    for (const a of p.areas) if (!a.inset || a.on) q += text(m(a.kind === 'service bays' && p.stands && p.stands[0] ? [a.rect[0], p.stands[0].rect[3], a.rect[2], Math.max(a.rect[3], p.stands[0].rect[3] + 0.6)] : a.rect), R.AREAS[a.kind].label, { max: 13 });
  };
  room(s.store, lot.store); room(s.garage, lot.garage);
  return `<svg width="${W * PX + 4}" height="${(D + 3.3) * PX + 4}" viewBox="-2 -2 ${W * PX + 4} ${(D + 3.3) * PX + 4}">${q}<rect width="${X(W)}" height="${X(D)}" fill="none" stroke="#555"/></svg>`;
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sheets = SHEETS.map(([title, list], i) => ({ title, i, all: opt.only && +opt.only !== i + 1 ? [] : list.map((l, k) => ({ l, s: station(l, seed0 + i * 7 + k) })) })).filter((z) => z.all.length);
  for (const z of sheets) for (const { l, s } of z.all) console.log(z.title, l.join(' '), s.lot.fail ? 'NO LOT' : `${s.lot.layout}, ${s.lot.pumps.length}/${l[5]} pumps, ${s.lot.stalls.length}/${s.lot.want} spaces, ${s.ms.join('+')} ms, left out: ${[...(s.store ? s.store.dropped || [] : ['NO STORE']), ...(l[4] && !s.garage ? ['NO GARAGE'] : []), ...((s.garage && s.garage.dropped) || [])].join(', ')}`);
  if (!opt.list) {
    const { default: puppeteer } = await import('puppeteer-core'), { chromePath } = await import('./harness.mjs'), br = await puppeteer.launch({ executablePath: typeof chromePath === 'function' ? chromePath() : chromePath, headless: 'new' });
    for (const z of sheets) {
      const pg = await br.newPage(), f = path.join(OUT, `${opt.japan ? 'jp-gas' : 'gas'}-${z.i + 1}.png`), wide = z.all.reduce((t, { l }) => t + l[0] * PX + 34, 30); await pg.setViewport({ width: Math.ceil(wide), height: 900 });
      await pg.setContent(`<style>body{margin:16px;background:#fff;font:15px Segoe UI,sans-serif}h1{margin:0 0 8px;font-size:28px}div.r{display:flex;gap:28px;align-items:flex-end}b{font-size:18px}text{text-anchor:middle;dominant-baseline:middle;font-family:Segoe UI}</style><h1>${z.title}</h1><div class="r">${z.all.map(({ l, s }) => `<div><b>${l[0]} x ${l[1]} m lot</b><br>store ${Math.round(l[2] * l[3])} m²${l[4] ? `, ${l[4]} ${opt.japan ? 'pit' : 'garage bay'}${l[4] > 1 ? 's' : ''}` : ''}, ${s.lot.fail ? 'NO LOT' : `${s.lot.pumps.length} pump${s.lot.pumps.length > 1 ? 's' : ''} (${s.lot.spots.length} cars), ${s.lot.stalls.length} parking`}<br>${s.lot.fail ? '' : draw(s)}</div>`).join('')}</div>`);
      await pg.screenshot({ path: f, fullPage: true }); console.log(f);
    }
    await br.close();
  }
}
