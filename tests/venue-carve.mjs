// The carver (js/venue-carve.js): one place's floor divided into areas, at every size, in the US and
// Japan, checked here by its own measuring, not the carver's. No browser, about 20 seconds.
//   node tests/venue-carve.mjs [type, default bar]
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf, sizesOf } from './venue-types.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), load = (f) => import(pathToFileURL(path.join(ROOT, f)).href);
await load('js/venue-rules.js'); await load('js/venue-carve.js');
const R = globalThis.MB.venueRules, C = globalThis.MB.venueCarve, TYPE = process.argv[2] || 'bar', def = typeOf(R, TYPE);
let bad = 0;
const ok = (name, list) => { const l = Array.isArray(list) ? list : list ? [] : ['no']; console.log((l.length ? 'FAIL  ' : 'PASS  ') + name + (l.length ? `: ${l.length}, e.g. ${l.slice(0, 3).join(' / ')}` : '')); if (l.length) bad++; };

const SIZES = sizesOf(TYPE);
const plain = (region, W, D, s) => ({ W, D, region, door: { x: W * [0.3, 0.65, 0.5][s % 3], w: 1 }, windows: s % 2 ? [{ wall: 'front', a: W * 0.8, b: W * 0.95 }, ...(s % 4 === 1 ? [{ wall: 'left', a: D * 0.2, b: D * 0.45 }, { wall: 'right', a: D * 0.6, b: D * 0.8 }] : [])] : [], backAt: s % 3 === 2 ? null : W * [0.6, 0.25][s % 2] });
// (a works: the front its building shows, the office at one end or the other; US only)
const spaceOf = (region, W, D, s) => { if (!def.works) return plain(region, W, D, s); const f = R.worksFront(def, W, s % 2 ? 'lo' : 'hi'); return { W, D, region, door: f.door, windows: [...f.windows, ...f.overhead], backAt: s % 3 === 2 ? null : W * [0.6, 0.4][s % 2] }; };

// a walker's floor on a 5 cm grid: r clear of every wall, straight through the doorways; without `shut` rooms
const S = 0.05;
const reached = (p, r, shut = []) => {
  const { W, D } = p.room, nx = Math.round(W / S), ny = Math.round(D / S), m = new Uint8Array(nx * ny), dir = (d) => { const w = p.walls[d.wi]; return w.x1 - w.x0 < w.y1 - w.y0; };
  const gaps = p.doors.filter((d) => d.wall === 'inner').map((d) => (dir(d) ? [d.at[0] - 0.06 - r - S, d.at[1] - d.w / 2 + r - S, d.at[0] + 0.06 + r + S, d.at[1] + d.w / 2 - r + S] : [d.at[0] - d.w / 2 + r - S, d.at[1] - 0.06 - r - S, d.at[0] + d.w / 2 - r + S, d.at[1] + 0.06 + r + S]));
  const within = (q, x, y, g = 0) => x > q[0] - g && x < q[2] + g && y > q[1] - g && y < q[3] + g, closed = p.areas.filter((a) => shut.includes(a.id));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * S, y = (j + 0.5) * S;
    if (closed.some((a) => within(a.rect, x, y))) continue;
    const free = x > r && y > r && x < W - r && y < D - r && !p.walls.some((w) => within([w.x0, w.y0, w.x1, w.y1], x, y, r));
    if (free || gaps.some((g) => within(g, x, y))) m[j * nx + i] = 1;
  }
  const seen = new Uint8Array(nx * ny), q = [Math.floor((r + 0.06) / S) * nx + Math.floor(p.doors[0].x / S)];
  if (!m[q[0]]) return new Set();
  seen[q[0]] = 1;
  for (let k = 0; k < q.length; k++) { const c = q[k], i = c % nx; for (const n of [i ? c - 1 : -1, i < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (n >= 0 && n < m.length && m[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
  return new Set(p.areas.filter((a) => q.some((c) => within(a.rect, ((c % nx) + 0.5) * S, (Math.floor(c / nx) + 0.5) * S))).map((a) => a.id));
};

const F = {}, note = (k, v) => (F[k] || (F[k] = [])).push(v), sigs = {}, eased = new Set();
let plans = 0;
const many = new Set(); // (the sizes with more than three areas: a counter, a kitchen and a storeroom stand two ways)
for (const k of ['fits', 'tiles', 'sizes', 'windows', 'reach', 'staff', 'doors', 'apart', 'ways', 'seed', 'back', 'food', 'laid', 'halls', 'mix', 'slow', 'onto', 'off']) F[k] = [];
for (const region of def.works ? ['us'] : ['us', 'jp']) for (const [W, D] of SIZES[region]) for (let s = 1; s <= 12; s++) {
  const t0 = Date.now(), space = spaceOf(region, W, D, s), at = `${region} ${W}x${D} seed ${s}`, p = C.carve(def, space, { seed: s }), reg = R.REGIONS[region];
  if (Date.now() - t0 > 4000) note('slow', `${at} ${Date.now() - t0} ms`);
  if (!p) { note('fits', at); continue; }
  plans++;
  (sigs[`${region} ${W}x${D}`] || (sigs[`${region} ${W}x${D}`] = new Set())).add(p.sig);
  if (p.areas.filter((a) => !a.inset).length > 3) many.add(`${region} ${W}x${D}`);
  const A = p.areas.filter((a) => !a.inset), rooms = A.filter((a) => a.room), wall = (a) => R.AREAS[a.kind].walled;
  // every spot of floor in one area and one only, or in a wall
  for (let y = 0.07; y < D; y += 0.21) for (let x = 0.07; x < W; x += 0.21) {
    const on = A.filter((a) => x > a.rect[0] && x < a.rect[2] && y > a.rect[1] && y < a.rect[3]).length, inWall = p.walls.some((w) => x >= w.x0 - 1e-6 && x <= w.x1 + 1e-6 && y >= w.y0 - 1e-6 && y <= w.y1 + 1e-6);
    if (on > 1 || (!on && !inWall && !A.some((a) => [a.rect[0], a.rect[2]].some((v) => Math.abs(v - x) < 0.002) || [a.rect[1], a.rect[3]].some((v) => Math.abs(v - y) < 0.002)))) { note('tiles', `${at} at ${x.toFixed(2)}, ${y.toFixed(2)}: ${on}`); break; }
  }
  for (const a of A) {
    const w = a.rect[2] - a.rect[0], d = a.rect[3] - a.rect[1], T = R.AREAS[a.kind];
    if (a.part) { if (Math.min(w, d) < reg.aisle - 0.01) note('sizes', `${at} ${a.id} ${Math.min(w, d)}`); continue; }
    // (the last resort, C.carve's `loose`: a walled room up to half as big again, a kitchen a little small)
    if (!p.suites && T.walled && ((w * d > T.m2[region][1] + 0.05 && w * d <= T.m2[region][1] * 1.5 + 0.05) || (a.kind === 'kitchen' && w * d < T.m2[region][0] - 0.05 && w * d >= T.m2[region][0] * 0.85 - 0.05)) && Math.min(w, d) >= T.short[region] - 0.011) { eased.add(at); continue; }
    if (Math.min(w, d) < T.short[region] - 0.011 || (w * d > T.m2[region][1] * (p.suites && ['restroom', 'utility'].includes(a.kind) ? 1.35 : 1) + 0.05 && !(p.suites && a.kind === 'hall')) || (a.kind !== 'hall' && w * d < T.m2[region][0] - 0.05)) note('sizes', `${at} ${a.id} ${w.toFixed(2)} x ${d.toFixed(2)}`);
  }
  if (A.some((a) => a.kind === 'dining') && !A.some((a) => a.kind === 'kitchen')) note('food', at);
  R.wallHits(p).forEach((h) => note('windows', `${at}: ${h}`));
  const got = reached(p, reg.door[1] < 0.8 ? 0.34 : 0.4), pub = reached(p, reg.door[1] < 0.8 ? 0.34 : 0.4, A.filter((a) => R.AREAS[a.kind].who === 'staff').map((a) => a.id));
  A.forEach((a) => { if (!got.has(a.id)) note('reach', `${at} ${a.id}`); if (R.AREAS[a.kind].who === 'public' && !pub.has(a.id) && !(a.kind === 'restroom' && p.doors.some((d) => d.into === a.id && R.AREAS[(A.find((q) => q.id === d.from) || {}).kind]?.bay))/* the crew's own, off the bay */) note('staff', `${at} ${a.id}`); });
  // one way into each room, on its own wall, clear of the wall's ends; into none it is kept apart from
  for (const r of rooms) { const l = p.doors.filter((d) => d.into === r.id); if (l.length !== 1 && !(p.suites && r.kind === 'hall' && !l.length)) note('doors', `${at} ${r.id}: ${l.length} doors`); }
  for (const d of p.doors) if (d.wall === 'inner') {
    const w = p.walls[d.wi], sw = w.x1 - w.x0 < w.y1 - w.y0, u = d.at[sw ? 1 : 0], a = A.find((q) => q.id === d.into), b = A.find((q) => q.id === d.from);
    if (Math.abs(d.x - u) > 0.002 || u - d.w / 2 < (sw ? w.y0 : w.x0) || u + d.w / 2 > (sw ? w.y1 : w.x1)) note('doors', `${at} ${d.into}: off its wall`);
    for (const q of [a, b]) { const i = sw ? 1 : 0; if (u - d.w / 2 < q.rect[i] - 0.13 || u + d.w / 2 > q.rect[i + 2] + 0.13) note('doors', `${at} ${d.into}: past the end of ${q.id}`); }
    if ((R.AREAS[a.kind].apart || []).includes(b.kind) || (R.AREAS[b.kind].apart || []).includes(a.kind)) note('apart', `${at}: ${a.id} off ${b.id}`);
    if (!wall(a)) note('doors', `${at} ${a.id}: a door into the open floor`);
  }
  // what works out of the kitchen: its door opens there
  for (const w of def.areas) if (w.off && A.some((q) => q.kind === w.off)) for (const a of A) if (a.kind === w.type && !p.doors.some((d) => d.into === a.id && (A.find((q) => q.id === d.from) || {}).kind === w.off)) note('off', `${at}: ${a.id}`);
  for (const a of A) for (const k in R.AREAS[a.kind].onto || {}) if (R.AREAS[k].walled && !p.doors.some((d) => d.kind === k && A.some((q) => q.id === d.from && (R.AREAS[q.kind].onto || {})[k])) && !a.part) note('onto', `${at}: ${a.id}`);
  // a small area laid on another: inside it, its back on a wall, off the windows and the doors
  for (const a of p.areas) if (a.on) {
    const o = A.find((q) => q.id === a.on), r = a.rect, i = { left: 0, right: 2, back: 3 }[a.wall], v = r[i], edge = i === 0 ? v < 0.01 : i === 2 ? v > W - 0.01 : v > D - 0.01, up = i !== 3, T = R.AREAS[a.kind].lies;
    if (!o || !T.on.includes(o.kind) || r[0] < o.rect[0] - 0.08 || r[1] < o.rect[1] - 0.08 || r[2] > o.rect[2] + 0.08 || r[3] > o.rect[3] + 0.08) note('laid', `${at} ${a.id} is off its area`);
    // (one that goes by the front door may stand free, facing it)
    // (one along the front glass: on a front window, its back to it)
    if (T.glass) { if (a.wall !== 'front' || r[1] > 0.01 || !space.windows.some((q) => q.wall === 'front' && r[0] > q.a - 0.12 && r[2] < q.b + 0.12)) note('laid', `${at} ${a.id} is not along a window`); }
    else if (!(T.door && (a.wall === 'front' ? r[1] < 0.01 : !a.wall)) && !edge && !p.walls.some((q) => Math.abs((up ? [q.x0, q.x1] : [q.y0, q.y1])[i === 0 ? 1 : 0] - v) < 0.02 && (up ? q.y0 : q.x0) <= r[up ? 1 : 0] + 0.02 && (up ? q.y1 : q.x1) >= r[up ? 3 : 2] - 0.02)) note('laid', `${at} ${a.id} has no wall behind it`);
    if (edge && space.windows.some((q) => q.wall === a.wall && q.b > r[up ? 1 : 0] && q.a < r[up ? 3 : 2])) note('laid', `${at} ${a.id} covers a window`);
    for (const d of p.doors) { const c = d.wall === 'front' ? [d.x, 0.4] : d.wall === 'back' ? [d.x, D - 0.4] : d.at; if (c[0] > r[0] - 0.3 && c[0] < r[2] + 0.3 && c[1] > r[1] - 0.3 && c[1] < r[3] + 0.3) note('laid', `${at} ${a.id} is before a door`); }
    if (p.ways.some((q) => Math.min(q[2], r[2]) - Math.max(q[0], r[0]) > 0.12 && Math.min(q[3], r[3]) - Math.max(q[1], r[1]) > 0.12)) note('laid', `${at} ${a.id} stands in a way`);
  }
  for (const m of def.areas.filter((q) => q.must && R.AREAS[q.type].lies)) if (!p.areas.some((q) => q.kind === m.type)) note('laid', `${at}: no ${m.type}`);
  if (p.suites) {
    const S = A.filter((a) => a.kind === 'singing room').map((a) => (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1])), H = A.filter((a) => a.kind === 'hall');
    for (const h of H) if (Math.min(h.rect[2] - h.rect[0], h.rect[3] - h.rect[1]) < reg.hallRooms[1] - 0.02) note('halls', `${at} ${h.id} ${Math.min(h.rect[2] - h.rect[0], h.rect[3] - h.rect[1]).toFixed(2)}`);
    if (S.length < 2 || S.reduce((u, v) => u + v, 0) < W * D * (W * D <= 90 ? 0.19 : 0.29)) note('mix', `${at}: ${S.length} rooms, ${Math.round((100 * S.reduce((u, v) => u + v, 0)) / W / D)}%`);
    if (S.length > 5 && Math.max(...S) < Math.min(...S) * 1.4) note('mix', `${at}: all one size`);
  }
  if (space.backAt != null) { const c = A.find((a) => a.rect[3] > D - 0.01 && a.rect[0] < space.backAt && a.rect[2] > space.backAt); if (!c || ['restroom', 'office', 'utility', 'singing room'].includes(c.kind) || (R.people(W * D, region, def) >= reg.exits2 && A.some((a) => R.AREAS[a.kind].seats) && c.room && c.kind !== 'hall')) note('back', `${at}: ${c && c.id}`); }
  if (!p.ways.length || p.ways.some((r) => r[0] < 0 || r[1] < 0 || r[2] > W || r[3] > D || Math.min(r[2] - r[0], r[3] - r[1]) < reg.aisle - 0.06)) note('ways', at);
  if (s < 4 && JSON.stringify(C.carve(def, space, { seed: s })) !== JSON.stringify(p)) note('seed', at);
}
ok('every size gets a plan, US and Japan', F.fits);
ok('the areas tile the floor', F.tiles);
ok('every area within its sizes', F.sizes);
ok('few plans need the last resort (1 in 20)', eased.size > plans / 20 ? [...eased] : []);
ok('no wall ends on a window or a door', F.windows);
ok('every area is walked to from the front door', F.reach);
ok('the public never goes through a staff room', F.staff);
ok("the kitchen's door opens to its counter", F.onto);
ok('a storeroom off the kitchen opens into it', F.off);
ok('one door into each room, on its wall', F.doors);
ok('no door between areas kept apart', F.apart);
ok('dining only with a kitchen', F.food);
ok('the back door opens where it may', F.back);
ok('ways as wide as the rules', F.ways);
ok('a laid-on area stands on its own, back to a wall', F.laid);
if (TYPE === 'karaoke-rooms') { ok('halls between rooms as wide as the rules', F.halls); ok('two rooms at least, most of a third of the floor or more, of mixed sizes', F.mix); }
ok('none takes over 4 s', F.slow);
ok('the same seed gives the same plan', F.seed);
ok('places of one size differ (3 plans in 12 or more)', Object.entries(sigs).filter(([k, v]) => v.size < (many.has(k) && !def.alike ? 3 : 2)).map(([k, v]) => `${k}: ${v.size}`));

if (TYPE !== 'bar') { console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0); }
// beside three others like it
const same = [];
for (const [region, W, D] of [['us', 10, 10], ['us', 18, 14], ['jp', 4, 5], ['jp', 3.2, 7], ['jp', 7, 9]]) { const l = [], sp = spaceOf(region, W, D, 3); for (let i = 0; i < 4; i++) { const p = C.carve(def, sp, { seed: 5, avoid: l }); if (!p || l.includes(p.sig)) same.push(`${region} ${W}x${D} number ${i + 1}`); else l.push(p.sig); } }
ok('four in a row all differ', same);

// areas drawn by hand take the same path
const cells = [{ type: 'bar', rect: [0, 0, 6, 6] }, { type: 'dining', rect: [6, 0, 10, 6] }, { type: 'storage', rect: [0, 6, 4, 8] }, { type: 'restroom', rect: [4, 6, 6, 8] }, { type: 'lounge', rect: [6, 6, 10, 8] }], hand = C.build({ W: 10, D: 8, region: 'us', door: { x: 5, w: 1 }, windows: [], backAt: null }, cells);
ok('areas drawn by hand get walls, doors and ways', !hand.fail && hand.plan.doors.length === 3 && hand.plan.walls.length >= 3 && C.ways(hand.plan).length > 0 && reached(hand.plan, 0.4).size === 6);
ok('a room drawn with no way in is refused', !!C.build({ W: 10, D: 8, region: 'us', door: { x: 2, w: 1 }, windows: [], backAt: null }, [{ type: 'bar', rect: [0, 0, 5, 8] }, { type: 'kitchen', rect: [5, 0, 10, 6] }, { type: 'restroom', rect: [5, 6, 10, 8] }].map((c) => c.type === 'bar' ? { ...c, type: 'games' } : c)).fail);
console.log(bad ? `${bad} FAILED` : 'all passed');
process.exit(bad ? 1 : 0);
