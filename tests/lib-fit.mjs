// What must hold in a room furnished by hand (js/jazz-fit.js), looked at piece by piece: check(room) -> { out, over, shut, lost,
// bare, thin }. room: { id, W, D, H, doors, windows, blocks, walls, pieces: [{ k, x, y, a, b: its box [x0, y0, x1, y1] before
// it is turned, z0, z1, g, flat }] }, in the room's own meters. Used by tests/jazz-rooms.mjs; runs in Node.
const FLAT = /^(panel|pilaster|overdoor|ceilpanel|mat|matplain|small|medium|large|runner)$/, ROUND = /^(ring|roundbar)$/;
export const poly = (p, e = 0.03) => { const c = Math.cos(p.a), s = Math.sin(p.a), [x0, y0, x1, y1] = p.b, L = ROUND.test(p.k) ? Array.from({ length: 24 }, (_, i) => [Math.cos((i / 12) * Math.PI) * (x1 - e), Math.sin((i / 12) * Math.PI) * (x1 - e)]) : [[x0 + e, y0 + e], [x1 - e, y0 + e], [x1 - e, y1 - e], [x0 + e, y1 - e]]; return L.map(([u, v]) => [p.x + u * c - v * s, p.y + u * s + v * c]); };
const box = (r) => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
const hit = (A, B) => { for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0], x = A.map((q) => nx * q[0] + ny * q[1]), y = B.map((q) => nx * q[0] + ny * q[1]); if (Math.max(...x) <= Math.min(...y) || Math.max(...y) <= Math.min(...x)) return false; } return true; };
const span = (q) => [Math.min(...q.map((v) => v[0])), Math.min(...q.map((v) => v[1])), Math.max(...q.map((v) => v[0])), Math.max(...q.map((v) => v[1]))];

// at: [x, y] of the room's corner in the plan, for what is said; staff: a room of theirs (longer bare walls); wide: how far
// from everything a point of its floor may be; gap: the longest bare stretch of wall
export function look(r, { at = [0, 0], staff = false, gap = staff ? 3 : 1.1, body = 0.3 } = {}) {
  const P = r.pieces.filter((p) => p.b), Q = P.map((p) => poly(p)), say = (p) => `${r.id} ${p.k} ${(p.x + at[0]).toFixed(2)},${(p.y + at[1]).toFixed(2)}`, H = (a, b) => Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
  const R = { out: [], over: [], shut: [], lost: [], bare: [], wide: 0, at: null }, doors = r.doors.filter((d) => d.wall !== 'inner'), tall = r.walls.map((w) => ({ rect: w, z0: 0, z1: 9 }));
  const way = (d, deep) => { const h = d.w / 2 - 0.05; return { front: [d.x - h, 0, d.x + h, deep], back: [d.x - h, r.D - deep, d.x + h, r.D], left: [0, d.x - h, deep, d.x + h], right: [r.W - deep, d.x - h, r.W, d.x + h] }[d.wall]; };
  P.forEach((a, i) => {
    const s = span(poly(a, 0)); if (s[0] < -0.02 || s[1] < -0.02 || s[2] > r.W + 0.02 || s[3] > r.D + 0.02 || a.z1 > r.H + 0.02 || a.z0 < -0.02) R.out.push(say(a) + ` ${s.map((v) => v.toFixed(2))} z ${a.z0.toFixed(2)}-${a.z1.toFixed(2)}`);
    if (FLAT.test(a.k)) return;
    for (const d of doors) if (a.z0 < (d.top || 2.1) - 0.05 && hit(Q[i], box(way(d, a.z0 < 1.9 ? 0.85 : 0.1)))) R.shut.push(say(a) + ' in the door ' + d.wall + ' ' + d.x);
    for (const b of r.blocks.concat(tall)) if (H(a, b) > 0.03 && hit(Q[i], box(b.rect))) R.over.push(say(a) + ' in what is built');
    for (let j = 0; j < i; j++) { const b = P[j]; if (!FLAT.test(b.k) && H(a, b) > 0.03 && !(a.g && a.g === b.g) && hit(Q[i], Q[j])) R.over.push(say(a) + ' / ' + say(b)); }
  });
  // the floor walked, in cells of 10 cm: how far each is from what stands
  const G = 0.1, nx = Math.ceil(r.W / G), ny = Math.ceil(r.D / G), dist = new Float32Array(nx * ny).fill(9);
  const low = P.map((p, i) => [p, Q[i]]).filter(([p]) => p.z0 < 1.9 && p.z1 > 0.05 && !FLAT.test(p.k)).map(([, q]) => q).concat(r.blocks.filter((b) => b.z0 < 1.9 && b.z1 > 0.05 && !b.soft).map((b) => box(b.rect)), r.walls.map(box));
  const far = (q, x, y) => { let inn = true, m = 9; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], ux = b[0] - a[0], uy = b[1] - a[1], l = ux * ux + uy * uy || 1e-9; if (ux * (y - a[1]) - uy * (x - a[0]) < 0) inn = false; const k = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / l)); m = Math.min(m, Math.hypot(x - a[0] - ux * k, y - a[1] - uy * k)); } return inn ? 0 : m; };
  for (const q of low) { const s = span(q), e = 3; for (let j = Math.max(0, Math.floor((s[1] - e) / G)); j < Math.min(ny, (s[3] + e) / G); j++) for (let i = Math.max(0, Math.floor((s[0] - e) / G)); i < Math.min(nx, (s[2] + e) / G); i++) { const k = j * nx + i, d = far(q, (i + 0.5) * G, (j + 0.5) * G); if (d < dist[k]) dist[k] = d; } }
  const id = new Int32Array(nx * ny); let c = 0; for (let k = 0; k < id.length; k++) if (!id[k] && dist[k] >= body) { c++; const st = [k]; id[k] = c; while (st.length) { const a = st.pop(), i = a % nx; for (const b of [i ? a - 1 : -1, i < nx - 1 ? a + 1 : -1, a - nx, a + nx]) if (b >= 0 && b < id.length && !id[b] && dist[b] >= body) { id[b] = c; st.push(b); } } }
  const near = (p, e) => { const s = new Set(); for (let j = Math.max(0, Math.floor((p[1] - e) / G)); j <= Math.min(ny - 1, (p[1] + e) / G); j++) for (let i = Math.max(0, Math.floor((p[0] - e) / G)); i <= Math.min(nx - 1, (p[0] + e) / G); i++) if (id[j * nx + i]) s.add(id[j * nx + i]); return s; }, stand = (d) => ({ front: [d.x, 0.5], back: [d.x, r.D - 0.5], left: [0.5, d.x], right: [r.W - 0.5, d.x] }[d.wall]);
  const size = new Map(); for (const v of id) if (v) size.set(v, (size.get(v) || 0) + 1); const big = [...size].sort((a, b) => b[1] - a[1])[0]?.[0], inner = r.doors.filter((d) => d.wall === 'inner'), many = inner.length > 0 || !!r.many;
  // (a zone of several rooms: each is a room of its own, reached from the hall or through a door between two of them)
  const ok = new Set([big]); if (many) for (const d of r.doors) for (const v of d.wall === 'inner' ? near(d.at, 0.75) : near(stand(d), 0.35)) ok.add(v); const main = { of: (s) => [...s].some((v) => ok.has(v)) };
  for (const d of inner) { const q = box([d.at[0] - 0.36, d.at[1] - 0.36, d.at[0] + 0.36, d.at[1] + 0.36]); P.forEach((p, i) => { if (p.z0 < 1.9 && !FLAT.test(p.k) && hit(Q[i], q)) R.shut.push(say(p) + ' in a door between rooms'); }); }
  for (const d of doors) if (!main.of(near(stand(d), 0.35))) R.lost.push(`${r.id} door ${d.wall} ${d.x.toFixed(1)}`);
  for (const [i, p] of P.entries()) if (/stool|chair|club|bench|sofa|desk|cage|kiosk|levers|piano|washer|dryer|big|booth|run|shoeshine|foldtable|pigeon|players|counter|reception|lounge/i.test(p.k) && p.z0 < 0.6) { const s = span(Q[i]), m = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]; if (!main.of(near(m, Math.max(s[2] - s[0], s[3] - s[1]) / 2 + 0.6))) R.lost.push(say(p) + ' not reached'); }
  for (let k = 0; k < dist.length; k++) { const x = (k % nx + 0.5) * G, y = (Math.floor(k / nx) + 0.5) * G, d = Math.min(dist[k], x, y, r.W - x, r.D - y); if (d > R.wide) { R.wide = +d.toFixed(2); R.at = [x + at[0], y + at[1]].map((v) => +v.toFixed(1)); } }
  for (const [s, len] of [['front', r.W], ['back', r.W], ['left', r.D], ['right', r.D]]) { const e = [], f = s === 'front' || s === 'back' ? at[0] : at[1]; for (const d of doors) if (d.wall === s) e.push([d.x - d.w / 2 - 0.15, d.x + d.w / 2 + 0.15]); for (const w of r.windows) if (w.wall === s) e.push([w.a - 0.15, w.b + 0.15]); for (const q of [...P.filter((p) => p.z1 > 1 && p.k !== 'light').map((p, i) => [span(poly(p, 0)), p]), ...r.blocks.filter((b) => b.z1 > 1.5 && b.z0 < 1).map((b) => [b.rect, b])]) { const b = q[0], m = { front: b[1], back: r.D - b[3], left: b[0], right: r.W - b[2] }[s]; if (m < 0.4) e.push(s === 'front' || s === 'back' ? [b[0], b[2]] : [b[1], b[3]]); } e.sort((a, b) => a[0] - b[0]); let u = 0; for (const [a, b] of [...e, [len, len]]) { if (a - u > gap) R.bare.push(`${r.id} ${s} ${(u + f).toFixed(1)}-${(a + f).toFixed(1)}`); u = Math.max(u, b); } }
  return R;
}
