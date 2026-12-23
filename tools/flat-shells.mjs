// tests/out/shells.json (tests/probe-shells.mjs) -> shells for MB.flats.plan
import fs from 'node:fs';
export const E = 0.25;
export function shells(file) {
  return JSON.parse(fs.readFileSync(file)).map((b, bi) => {
    const fp = b.fp, i = b.door.k ? null : null; void i;
    // the front: the wall with the shops' glass doors (a tavern's: the wall across from its steel back door)
    const edges = fp.map((p, k) => { const q = fp[(k + 1) % fp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [u[1], -u[0]]; return { p, l, u, n, on: b.wins.filter((w) => w.nx * n[0] + w.ny * n[1] > 0.9 && Math.abs((w.x - p[0]) * n[0] + (w.y - p[1]) * n[1]) < 0.4) }; });
    const steel = edges.findIndex((e) => e.on.some((w) => w.solid && w.role === 2)), glass = edges.findIndex((e) => e.on.some((w) => w.role === 1.5)), f = glass >= 0 ? glass : (steel + 2) % 4, F = edges[f];
    const W = F.l - 2 * E, D = edges[(f + 1) % 4].l - 2 * E, fh = 3.5, ground = Math.min(...b.wins.filter((w) => !w.solid && w.role !== 1.5).map((w) => w.z));
    // x along the front, y inward
    const o = F.p, at = (w) => [(w.x - o[0]) * F.u[0] + (w.y - o[1]) * F.u[1] - E, -((w.x - o[0]) * F.n[0] + (w.y - o[1]) * F.n[1]) - E];
    const wins = Array.from({ length: b.floors - 1 }, () => []);
    edges.forEach((e, k) => { const wall = ['front', 'right', 'back', 'left'][(k - f + 4) % 4]; for (const w of e.on) { const fl = Math.round((w.z - ground) / fh); if (w.solid || fl < 1 || fl >= b.floors || w.w < 0.4) continue; const [x, y] = at(w), c = wall === 'front' || wall === 'back' ? x : y; wins[fl - 1].push({ wall, a: +(c - w.w / 2).toFixed(3), b: +(c + w.w / 2).toFixed(3) }); } });
    return { id: b.id, type: b.type, W: +W.toFixed(2), D: +D.toFixed(2), fh, floors: b.floors, shops: Math.max(1, b.shops.length), seed: (bi * 7919 + 13) >>> 0, wins };
  });
}
