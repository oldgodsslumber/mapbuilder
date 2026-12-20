// Wasted floor (INTERIORS_GUIDE.md 1.7c): every commercial recipe across seeds and sizes, each room of
// each plan (front, back rooms, halls) marked on a 10 cm grid where a standing piece or a wall takes
// the floor, and the largest square of floor nothing stands on found. Aisles leave squares of about
// 1.2 m; a much bigger one is floor a real place would use.
//   node empty-floor.mjs [--verbose] [--recipe=bank]
import { boot, URL_ } from './harness.mjs';
const t = await boot('empty-floor');
const { page } = t;
await page.goto(URL_ + 'furniture.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.MB && MB.interiors && MB.interiors.plan, { timeout: 60000 });
const SIZES = { shop: [[4.5, 7], [6, 10], [8, 14], [12, 16]], diner: [[6, 7], [8, 9], [10, 13], [12, 16]], cafe: [[5, 6], [7, 9], [9, 12], [11, 15]], konbini: [[5, 6], [9, 11], [10, 13], [13, 16]], bank: [[6, 7], [8, 10], [11, 14], [14, 18]], bar: [[6, 6], [8, 11], [11, 14], [13, 17]], cleaners: [[4.5, 6], [6, 8], [8, 11], [10, 13]], laundromat: [[5, 7], [7, 10], [9, 13], [11, 15]], izakaya: [[3, 7.5], [3.5, 8], [5, 10], [6, 11], [8, 11]], restaurant: [[6, 9], [8, 12], [10, 15], [12, 16]], salon: [[4.5, 9], [6.5, 12], [9, 14]], countershop: [[4, 7], [6, 9]], office: [[5, 9], [8, 12], [11, 15]], gaming: [[8, 12], [12, 16]], hall: [[8, 10], [12, 15]], civic: [[7, 10], [10, 14], [12, 16]] };
const only = (process.argv.find((a) => a.startsWith('--recipe=')) || '').slice(9);
const res = await page.evaluate((SIZES, only) => {
  const I = MB.interiors, out = [], G = 0.1;
  for (const [recipe, sizes] of Object.entries(SIZES)) {
    if (only && recipe !== only) continue;
    for (const [W, D] of sizes) for (let seed = 1; seed <= 6; seed++) {
      const door = { x: W * (seed % 2 ? 0.3 : 0.7), w: 1.0 };
      const plan = I.plan({ recipe, seed, W, D, H: 3.3, door, freestanding: seed % 3 === 0 });
      const nx = Math.ceil(W / G), ny = Math.ceil(D / G), occ = new Uint8Array(nx * ny);
      const mark = (r, pad = 0) => { for (let j = Math.max(0, Math.floor((r[1] - pad) / G)); j < Math.min(ny, Math.ceil((r[3] + pad) / G)); j++) for (let i = Math.max(0, Math.floor((r[0] - pad) / G)); i < Math.min(nx, Math.ceil((r[2] + pad) / G)); i++) occ[j * nx + i] = 1; };
      // (standing pieces and what hangs low enough to use the floor under it; a rug or a mat is no use
      // of the floor by itself)
      for (const p of plan.pieces) if (!p.on && !p.flat && p.z0 < 1.2 && p.z1 > 0.3) mark(p.rect);
      for (const w of plan.walls || []) mark([w.x0, w.y0, w.x1, w.y1]);
      // the largest empty square in each room's rect
      for (const [zi, z] of plan.rooms.entries()) {
        const r = z.rect, i0 = Math.max(0, Math.round(r[0] / G)), i1 = Math.min(nx, Math.round(r[2] / G)), j0 = Math.max(0, Math.round(r[1] / G)), j1 = Math.min(ny, Math.round(r[3] / G));
        const w = i1 - i0, h = j1 - j0;
        if (w < 5 || h < 5) continue;
        const dp = new Uint16Array(w * h);
        let best = 0, at = null;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          if (occ[(j0 + j) * nx + i0 + i]) continue;
          const v = i && j ? 1 + Math.min(dp[(j - 1) * w + i], dp[j * w + i - 1], dp[(j - 1) * w + i - 1]) : 1;
          dp[j * w + i] = v;
          if (v > best) { best = v; at = [+((i0 + i + 1 - v) * G).toFixed(1), +((j0 + j + 1 - v) * G).toFixed(1)]; }
        }
        out.push({ recipe, venue: plan.room.venue || null, W, D, seed, room: z.id || String(zi), rw: +((r[2] - r[0])).toFixed(1), rd: +((r[3] - r[1])).toFixed(1), sq: +(best * G).toFixed(1), at });
      }
    }
  }
  return out;
}, SIZES, only);
const verbose = process.argv.includes('--verbose');
res.sort((p, q) => q.sq - p.sq);
for (const r of res.slice(0, verbose ? 400 : 60)) console.log(`${r.sq.toFixed(1).padStart(4)} m  ${r.recipe}/${r.venue || '-'} ${r.W}x${r.D} s${r.seed}  room ${r.room} (${r.rw}x${r.rd}) at ${r.at}`);
// per recipe and room kind: the worst
const worst = {};
for (const r of res) { const k = r.recipe + ' ' + r.room; if (!worst[k] || r.sq > worst[k].sq) worst[k] = r; }
console.log('\nworst by recipe and room:');
for (const [k, r] of Object.entries(worst).sort((a, b) => b[1].sq - a[1].sq)) console.log(`${r.sq.toFixed(1).padStart(4)} m  ${k}  (${r.venue || '-'} ${r.W}x${r.D} s${r.seed})`);
await t.done();
