// Floor plans of the flats over real shops, drawn flat (APARTMENTS_PLAN.md step 2): node tools/flat-plans.mjs
// <shells.json> <out.html> [how many] [skip]. The furniture is only to scale symbols, to judge the rooms by.
import fs from 'node:fs'; import vm from 'node:vm'; import { shells } from './flat-shells.mjs';
const [, , file, out, N = '6', skip = '0'] = process.argv;
const ctx = { Math }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync('js/flats.js', 'utf8'), ctx);
const FL = ctx.MB.flats, T = 0.12, S = 34;
const COL = { living: '#f3e3c3', great: '#f3e3c3', studio: '#f3e3c3', kitchen: '#f6d3b8', dining: '#efe0b0', bed: '#cfe0ee', study: '#dcd6ec', bath: '#c4e6e0', hall: '#ececec', closet: '#dedbd3' };
const NAME = { great: 'Living + kitchen', living: 'Living', studio: 'Studio', kitchen: 'Kitchen', dining: 'Dining', bed: 'Bedroom', study: 'Study', bath: 'Bath', hall: 'Hall', closet: 'Closet' };
// pieces along a room's walls, clear of its doors
function furnish(room, flat, i, D) {
  const [x0, y0, x1, y1] = room.rect.map((v, k) => v + (k < 2 ? T / 2 : -T / 2)), out = [], keep = [];
  for (const d of flat.doors) if (d.from === i || d.to === i) { const h = d.w / 2 + 0.05, g = d.open ? 0.75 : d.w + 0.05; keep.push(d.vert ? [d.at - g, d.c - h, d.at + g, d.c + h] : [d.c - h, d.at - g, d.c + h, d.at + g]); }
  const hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01;
  const put = (k, w, d, walls, gap = 0) => { for (const s of walls) { const len = s === 'n' || s === 's' ? x1 - x0 : y1 - y0, dep = s === 'n' || s === 's' ? y1 - y0 : x1 - x0; if (len < w - 1e-6 || dep < d + 0.5) continue; const n = Math.max(1, Math.round((len - w) / 0.1)), order = Array.from({ length: n + 1 }, (_, q) => q); if (gap === 'mid') order.sort((a, b) => Math.abs(a - n / 2) - Math.abs(b - n / 2)); for (const q of order) { const u = (len - w) * (q / n), r = s === 'n' ? [x0 + u, y0, x0 + u + w, y0 + d] : s === 's' ? [x0 + u, y1 - d, x0 + u + w, y1] : s === 'w' ? [x0, y0 + u, x0 + d, y0 + u + w] : [x1 - d, y0 + u, x1, y0 + u + w]; if (keep.some((q2) => hit(q2, r)) || out.some((o) => hit(o.r, r))) continue; out.push({ k, r, s }); return out[out.length - 1]; } } return null; };
  const wetWalls = (() => { const w = []; flat.rooms.forEach((q, j) => { if (j === i || !['bath', 'kitchen', 'great', 'studio'].includes(q.kind)) return; const a = room.rect, b = q.rect; if (Math.abs(a[0] - b[2]) < 1e-3) w.push('w'); if (Math.abs(a[2] - b[0]) < 1e-3) w.push('e'); if (Math.abs(a[1] - b[3]) < 1e-3) w.push('n'); if (Math.abs(a[3] - b[1]) < 1e-3) w.push('s'); }); return [...new Set([...w, 'w', 'e', 'n', 's'])]; })();
  if (room.closet) out.push({ k: 'reachin', r: room.closet.rect });
  const miss = [], must = (k, ...a) => { const q = put(k, ...a); if (!q) miss.push(k); return q; }, all = ['w', 'e', 'n', 's'], lng = x1 - x0 > y1 - y0 ? ['n', 's', 'w', 'e'] : ['w', 'e', 'n', 's'], k = room.kind;
  if (k === 'bath') { must('tub', 1.52, 0.76, [...wetWalls]) ; must('wc', 0.76, 0.7, wetWalls); must('basin', 0.6, 0.5, wetWalls); }
  if (k === 'kitchen' || k === 'great' || k === 'studio') { let q = null; for (const w of [3.6, 3.0, 2.4]) if ((q = put('counter', w, 0.64, wetWalls))) break; if (!q) { q = put('counter', 1.8, 0.64, wetWalls); const q2 = put('counter', 1.2, 0.64, wetWalls); if (!q || !q2) miss.push('counter'); } must('fridge', 0.8, 0.72, q ? [q.s, ...wetWalls] : wetWalls); }
  if (k === 'bed' || k === 'studio') { must('bed', 1.52, 2.05, lng.slice().reverse(), 'mid') || (miss.pop(), must('bed', 1.0, 1.95, all)); put('dresser', 1.2, 0.5, all); }
  if (k === 'living' || k === 'great') { must('sofa', 2.0, 0.9, lng, 'mid'); const s = out.find((q) => q.k === 'sofa'); if (s) put('tv', 1.4, 0.42, [{ w: 'e', e: 'w', n: 's', s: 'n' }[s.s], ...all], 'mid'); put('chair', 0.8, 0.8, all); }
  if (k === 'dining' || k === 'great' || (k === 'kitchen' && room.area > 10)) { const w = k === 'dining' ? 1.5 : 1.1, d = k === 'dining' ? 0.9 : 0.75; for (const [a, b] of [[w, d], [d, w]]) { let done = false; for (let y = y0 + 0.75; y + b <= y1 - 0.75 && !done; y += 0.1) for (let x = x0 + 0.75; x + a <= x1 - 0.75; x += 0.1) { const r = [x, y, x + a, y + b], R = [x - 0.6, y - 0.6, x + a + 0.6, y + b + 0.6]; if (keep.some((q) => hit(q, r)) || out.some((o) => hit(o.r, R))) continue; out.push({ k: 'table', r }); done = true; break; } if (done) break; } if (k === 'dining' && !out.some((o) => o.k === 'table')) miss.push('table'); }
  if (k === 'study') { must('desk', 1.3, 0.6, all, 'mid'); put('dresser', 0.9, 0.35, all); }
  return { out, miss };
}
const esc = (v) => (+v).toFixed(1);
function sheet(sh, p) {
  let html = `<section><h2>${sh.type.replace(/^northeast-colonial-|^nec-/, '').replace(/-/g, ' ')} <small>${esc(sh.W)} × ${esc(sh.D)} m, ${sh.floors} floors, ${sh.shops} shop${sh.shops > 1 ? 's' : ''} below</small></h2><div class="row">`, misses = [];
  for (const f of p.floors) {
    const m = 0.45, X = (v) => ((v + m) * S).toFixed(1), Y = (v) => ((sh.D - v + m) * S).toFixed(1); // (the street at the bottom)
    const rect = (r, a) => `<rect x="${X(r[0])}" y="${Y(r[3])}" width="${((r[2] - r[0]) * S).toFixed(1)}" height="${((r[3] - r[1]) * S).toFixed(1)}" ${a}/>`, line = (a, b, st) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" ${st}/>`;
    let g = rect([-0.25, -0.25, sh.W + 0.25, sh.D + 0.25], 'fill="#3b3f46"') + rect([0, 0, sh.W, sh.D], 'fill="#fbfaf7"');
    const c = f.core; g += rect([c.x0, 0, c.x1, p.stair.yL], 'fill="#d9d9d9"'); g += rect(c.lane, 'fill="#c9c9c9"');
    for (let y = p.stair.yF; y <= p.stair.yT + 0.01; y += p.stair.tread) g += line([c.lane[0], y], [c.lane[2], y], 'stroke="#8a8a8a" stroke-width="1"');
    if (c.over) g += rect(c.over, 'fill="#e4e4e4" stroke="#aaa" stroke-dasharray="4 3"');
    let info = [];
    for (const q of f.flats) {
      if (!q) { info.push('<b class="bad">no plan found</b>'); continue; }
      const ms = [];
      q.rooms.forEach((r, i) => { g += rect(r.rect, `fill="${COL[r.kind]}" stroke="#3b3f46" stroke-width="${T * S}"`); });
      q.doors.forEach((d) => { const h = d.w / 2, st = `stroke="${d.open ? '#fbf6ea' : '#fff'}" stroke-width="${T * S + 1}"`; g += d.vert ? line([d.at, d.c - h], [d.at, d.c + h], st) : line([d.c - h, d.at], [d.c + h, d.at], st); if (!d.open || d.front) { const into = d.to, R = q.rooms[into].rect, cx = (R[0] + R[2]) / 2, cy = (R[1] + R[3]) / 2, sg = d.vert ? Math.sign(cx - d.at) : Math.sign(cy - d.at); const col = d.front ? '#b8233f' : '#555'; if (d.vert) g += `<path d="M ${X(d.at)} ${Y(d.c - h)} L ${X(d.at + sg * d.w)} ${Y(d.c - h)} A ${d.w * S} ${d.w * S} 0 0 ${sg > 0 ? 0 : 1} ${X(d.at)} ${Y(d.c + h)}" fill="none" stroke="${col}" stroke-width="${d.front ? 2.2 : 1.2}"/>`; else g += `<path d="M ${X(d.c - h)} ${Y(d.at)} L ${X(d.c - h)} ${Y(d.at + sg * d.w)} A ${d.w * S} ${d.w * S} 0 0 ${sg > 0 ? 1 : 0} ${X(d.c + h)} ${Y(d.at)}" fill="none" stroke="${col}" stroke-width="${d.front ? 2.2 : 1.2}"/>`; } });
      q.rooms.forEach((r, i) => { const F = furnish(r, q, i, sh.D); for (const o of F.out) { g += rect(o.r, `fill="${{ reachin: '#dedbd3', tub: '#fff', wc: '#fff', basin: '#fff', counter: '#c98f63', fridge: '#e9eef2', bed: '#7fa3c2', sofa: '#b99a66', tv: '#4a4a4a', table: '#a9835a', desk: '#a9835a', chair: '#cdb380', dresser: '#a88d6d' }[o.k]}" stroke="#666" stroke-width="0.8" rx="2"`); } if (F.miss.length) ms.push(r.kind + ': ' + F.miss.join(', ')); const w = r.rect[2] - r.rect[0], h = r.rect[3] - r.rect[1], tx = X((r.rect[0] + r.rect[2]) / 2), ty = Y((r.rect[1] + r.rect[3]) / 2), v = h > w * 1.5 && w < 1.8, sz = r.kind === 'closet' || r.kind === 'hall' ? 10 : 12.5; if (w * h > 1.1) g += `<text x="${tx}" y="${ty}" font-size="${sz}" text-anchor="middle" ${v ? `transform="rotate(-90 ${tx} ${ty})"` : ''} class="lab">${NAME[r.kind]}${r.kind !== 'closet' && r.kind !== 'hall' ? `<tspan x="${tx}" dy="12" font-size="10">${r.area.toFixed(0)} m²</tspan>` : ''}</text>`; });
      misses.push(...ms); info.push(`Flat ${q.floor}${'AB CD'.replace(' ', '')[q.no - 1]}: ${q.beds ? q.beds + ' bed' : 'studio'}, ${q.area.toFixed(0)} m²` + (ms.length ? ` <span class="bad">(does not fit: ${ms.join('; ')})</span>` : ''));
      for (const r of q.rooms) for (const [a, b] of r.back || []) g += line([a, sh.D + 0.125], [b, sh.D + 0.125], 'stroke="#8fc7ea" stroke-width="8"');
    }
    for (const w of sh.wins[f.flats[0] ? f.flats[0].floor - 2 : 0] || []) { const st = 'stroke="#8fc7ea" stroke-width="8"'; if (w.wall === 'front') g += line([w.a, -0.125], [w.b, -0.125], st); if (w.wall === 'left') g += line([-0.125, w.a], [-0.125, w.b], st); if (w.wall === 'right') g += line([sh.W + 0.125, w.a], [sh.W + 0.125, w.b], st); }
    const [vx, vy] = [(p.stair.x0 + p.stair.x1) / 2, (p.stair.yF + p.stair.yT) / 2]; g += `<text x="${X(vx)}" y="${Y(vy)}" font-size="11" text-anchor="middle" class="lab" transform="rotate(-90 ${X(vx)} ${Y(vy)})">Stair</text>`;
    html += `<figure><svg viewBox="0 0 ${((sh.W + 2 * m) * S).toFixed(0)} ${((sh.D + 2 * m) * S).toFixed(0)}" width="${((sh.W + 2 * m) * S).toFixed(0)}">${g}</svg><figcaption>Floor ${p.floors.indexOf(f) + 2} · ${info.join(' · ')}</figcaption></figure>`;
  }
  return { html: html + '</div></section>', misses };
}
const all = shells(file), pick = []; const kinds = new Map(); for (const s of all.slice(+skip)) { const k = s.type + s.floors + s.shops; kinds.set(k, (kinds.get(k) || 0) + 1); s.o = kinds.get(k); } pick.push(...all.slice(+skip).sort((a, b) => a.o - b.o).slice(0, +N));
let body = '', miss = {}; for (const s of pick) { const p = FL.plan(s); if (!p) { body += `<p class="bad">${s.type}: no plan</p>`; continue; } const h = sheet(s, p); body += h.html; for (const m of h.misses) miss[m] = (miss[m] || 0) + 1; }
fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><title>Flats over shops</title><style>body{font:14px system-ui;margin:24px;background:#fff;color:#222}h2{font-size:17px;margin:18px 0 6px;text-transform:capitalize}h2 small{font-weight:400;color:#666;text-transform:none}.row{display:flex;gap:26px;flex-wrap:wrap}figure{margin:0}figcaption{color:#444;margin-top:4px}.lab{fill:#222;paint-order:stroke;stroke:rgba(255,255,255,.75);stroke-width:3px;font-family:system-ui}.bad{color:#b8233f}</style>${body}`);
console.log('drawn', pick.length, 'does not fit', JSON.stringify(miss));
