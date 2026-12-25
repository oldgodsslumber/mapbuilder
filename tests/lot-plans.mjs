// A sheet of lots to look at: one kind of place on lots of many sizes, its areas colored and named
// (js/lot-carve.js by js/lot-rules.js). The street is at the bottom.
//   node tests/lot-plans.mjs [kind, default bank] [out.png] [--look suburban] [--seed 11] [--list (no picture: what
//        each size comes out as)] [--n 1 (seeds to a size)]
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
await import(pathToFileURL(path.join(ROOT, 'js/lot-rules.js')).href); await import(pathToFileURL(path.join(ROOT, 'js/lot-carve.js')).href);
const Q = globalThis.MB.lotRules, L = globalThis.MB.lotCarve, args = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < args.length; i++) args[i] === '--list' ? (opt.list = true) : args[i].startsWith('--') ? (opt[args[i].slice(2)] = args[++i]) : rest.push(args[i]);
const kind = rest[0] || 'bank', seed0 = +(opt.seed || 11), n = +(opt.n || 1);
// [lot wide, deep, building wide, deep, drive-up]
export const LOTS = {
  bank: [[23, 34, 10, 11, 1], [27, 24, 13, 10, 1], [27, 34, 12, 12, 1], [34, 30, 13, 12, 1], [38, 40, 14, 13, 1], [48, 36, 14, 13, 1], [30, 34, 12, 12, 0], [40, 44, 14, 13, 1]],
  pharmacy: [[34, 44, 18, 16, 1], [40, 46, 20, 17, 1], [46, 48, 22, 18, 1], [52, 44, 20, 18, 1], [44, 40, 18, 16, 1], [60, 52, 24, 20, 1], [38, 44, 18, 16, 0], [36, 38, 15, 14, 1]],
};
const COLOR = { building: '#8d8f94', 'front walk': '#e9e2d2', path: '#e9e2d2', 'side walk': '#e9e2d2', driveway: '#b9bcc2', aisle: '#c9ccd2', 'one-way drive': '#b8c6d8', bypass: '#b8c6d8', parking: '#9fc4e8', 'accessible parking': '#5f9be0', 'drive-up lane': '#f3b07a', loading: '#d9b84a', dumpsters: '#b98a6a', patio: '#f7c3da', planting: '#a9d38a' };
const plans = [];
for (const [i, [W, D, w, d, dr]] of LOTS[kind].entries()) for (let s = 0; s < n; s++) {
  const seed = seed0 + i * 13 + s * 101, o = { W, D, kind, w, d, door: w * [0.35, 0.5, 0.62][(i + s) % 3], back: w * 0.55, look: opt.look || 'suburban', drive: dr ? { at: Math.max(d * 0.3, d - (kind === 'bank' ? 5.5 : 6.5)), lanes: kind === 'bank' ? 1 + ((i + s) % 3) : 1 } : null }, t = Date.now(), p = L.carve(o, { seed });
  plans.push({ o, p, ms: Date.now() - t });
  if (opt.list) { const q = p || L.carve(o, { seed, debug: true }); console.log(`${W}x${D} building ${w}x${d}${dr ? ' drive-up' : ''} s${s}:`, p ? `${p.scale < 1 ? 'x' + p.scale + ' ' : ''}${p.layout}, ${p.stalls.length} stalls, spare ${Math.round(p.spare * 100)}%, ${p.lane ? `${p.lane.n} lane(s) on the ${p.lane.side}, ${p.waiting} waiting` : 'no lane'}, ${p.cuts.length} cut(s)` : 'NONE ' + (q ? q.problems.join('; ') : 'nothing fits'), Date.now() - t + 'ms'); }
}
if (!opt.list) {
  const { default: puppeteer } = await import('puppeteer-core'), { chromePath } = await import('./harness.mjs');
  const SC = 8.2, esc = (s) => String(s).replace(/&/g, '&amp;'), cells = plans.map(({ o, p }) => {
    const X = (u) => (u * SC).toFixed(1), Y = (v) => ((o.D - v) * SC).toFixed(1), box = (r, c, more = '') => `<rect x="${X(r[0])}" y="${Y(r[3])}" width="${((r[2] - r[0]) * SC).toFixed(1)}" height="${((r[3] - r[1]) * SC).toFixed(1)}" fill="${c}" ${more}/>`;
    const text = (u, v, s, size = 10, rot = 0, c = '#222') => `<text x="${X(u)}" y="${Y(v)}" font-size="${size}" text-anchor="middle" dominant-baseline="middle" fill="${c}" transform="rotate(${rot} ${X(u)} ${Y(v)})">${esc(s)}</text>`;
    const arrow = (u, v, du, dv, c = '#fff') => { const a = Math.atan2(-dv, du) * 180 / Math.PI; return `<g transform="translate(${X(u)} ${Y(v)}) rotate(${a.toFixed(1)})"><path d="M-9 0H7M2 -5L8 0L2 5" stroke="${c}" stroke-width="2.2" fill="none"/></g>`; };
    let s = `<rect width="${X(o.W)}" height="${Y(0)}" fill="#dfe8d2" stroke="#666"/><rect x="0" y="${Y(0)}" width="${X(o.W)}" height="12" fill="#e4dccb"/><rect x="0" y="${+Y(0) + 12}" width="${X(o.W)}" height="16" fill="#70737a"/>`;
    if (p) {
      const order = ['planting', 'aisle', 'one-way drive', 'bypass', 'driveway', 'parking', 'accessible parking', 'drive-up lane', 'loading', 'dumpsters', 'path', 'front walk', 'side walk', 'building'];
      for (const k of order) for (const a of p.areas.filter((q) => q.kind === k)) s += box(a.rect, COLOR[k], k === 'building' ? 'stroke="#333" stroke-width="2"' : k === 'path' && 0 ? '' : '');
      for (const z of p.cuts) s += `<rect x="${X(z.u0)}" y="${Y(0)}" width="${((z.u1 - z.u0) * SC).toFixed(1)}" height="12" fill="${COLOR.driveway}"/>` + (z.way ? arrow((z.u0 + z.u1) / 2, 0.9, 0, z.way, '#333') : arrow((z.u0 + z.u1) / 2 + 1.4, 0.9, 0, 1, '#333') + arrow((z.u0 + z.u1) / 2 - 1.4, 0.9, 0, -1, '#333'));
      const path = p.areas.find((q) => q.kind === 'path').rect; for (const a of p.areas.filter((q) => q.kind === 'aisle' && q.rect[0] < path[2] && q.rect[2] > path[0])) { const lo = Math.max(path[1], a.rect[1]), hi = Math.min(path[3], a.rect[3]); for (let v = lo; v < hi - 0.3; v += 1.1) s += box([path[0], v, path[2], Math.min(hi, v + 0.55)], '#fff'); }
      for (const a of p.areas.filter((q) => ['one-way drive', 'bypass'].includes(q.kind))) { const r = a.rect, m = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; s += a.vertical ? arrow(m[0], m[1], 0, a.way) + arrow(m[0], r[1] + 3, 0, a.way) : arrow(m[0], m[1], a.way, 0) + arrow(r[0] + 4, m[1], a.way, 0); }
      for (const q of p.stalls) { s += box(q.rect, 'none', 'stroke="#fff" stroke-width="1.6"'); if (q.accessible) { s += box(q.stripe, '#dfeaf7', 'stroke="#fff"'); const r = q.rect; s += text((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, '♿', 15, 0, '#fff'); } }
      if (p.lane) { const l = p.lane, r = l.rect; for (let i = 1; i < l.n; i++) s += box([r[0] + (i * (r[2] - r[0])) / l.n - 0.06, Math.max(r[1], l.at - 6), r[0] + (i * (r[2] - r[0])) / l.n + 0.06, Math.min(r[3], l.at + 4)], '#fff');
        for (let i = 0; i < l.waiting; i++) for (let k = 0; k < l.n; k++) { const v = l.at - l.dir * i * Q.CAR, u = r[0] + ((k + 0.5) * (r[2] - r[0])) / l.n; if (v < r[1] || v > r[3]) continue; s += `<rect x="${X(u - 0.95)}" y="${Y(v + 2.3)}" width="${1.9 * SC}" height="${4.6 * SC}" rx="5" fill="#fff" stroke="#a35" />` + arrow(u, v, 0, l.dir, '#a35'); }
        const wu = l.side === 'hi' ? p.building[2] : p.building[0]; s += box([wu - 0.35, l.at - 0.75, wu + 0.35, l.at + 0.75], '#d33'); }
      s += box([p.door - 0.8, p.building[1] - 0.3, p.door + 0.8, p.building[1] + 0.3], '#2a6') + box([p.back[0] - 0.5, p.back[1] - 0.3, p.back[0] + 0.5, p.back[1] + 0.3], '#555');
      for (const [k, name] of [['building', kind === 'bank' ? 'Bank' : 'Pharmacy'], ['drive-up lane', 'Drive-up lane'], ['loading', 'Loading'], ['dumpsters', 'Dumpsters'], ['front walk', 'Front walk']]) for (const a of p.areas.filter((q) => q.kind === k)) { const r = a.rect, tall = r[3] - r[1] > r[2] - r[0]; s += k === 'drive-up lane' ? text((r[0] + r[2]) / 2, r[3] - 0.7 - (p.lane.dir < 0 ? 0 : 0), name, 9) : text((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, name, k === 'building' ? 15 : 9, tall && r[2] - r[0] < 5 ? -90 : 0); }
      for (const a of p.areas.filter((q) => q.kind === 'parking' && q.n > 2)) { const r = a.rect; s += text((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, `Parking (${a.n})`, 10, a.face[0] ? -90 : 0, '#123'); }
    }
    return `<div class="c" style="width:${o.W * SC}px"><b>${o.W} x ${o.D} m lot</b> <span>${p ? `${p.scale < 1 ? `building ${Math.round(p.scale * 100)}%, ` : ''}${p.layout}, ${p.stalls.length} stalls` + (p.lane ? `, room for ${p.waiting} waiting` : ', no drive-up') : 'NOTHING FITS'}</span><svg width="${o.W * SC}" height="${o.D * SC + 28}">${s}</svg></div>`;
  });
  const html = `<style>body{margin:14px;background:#fff;font:14px Segoe UI,sans-serif;display:flex;flex-wrap:wrap;gap:22px;align-items:flex-end;width:1580px}.c svg{display:block;margin-top:4px}.c span{color:#555;font-size:12px}h1{font-size:20px;width:100%;margin:0}</style><h1>${kind === 'bank' ? 'Bank' : 'Pharmacy'} lots, ${opt.look || 'suburban'} (street at the bottom)</h1>${cells.join('')}`;
  const br = await puppeteer.launch({ executablePath: typeof chromePath === 'function' ? chromePath() : chromePath, headless: 'new' }), pg = await br.newPage(); await pg.setViewport({ width: 1620, height: 900 }); await pg.setContent(html); await pg.screenshot({ path: rest[1] || path.join(ROOT, 'tests/out', `lots-${kind}.png`), fullPage: true }); await br.close();
}
