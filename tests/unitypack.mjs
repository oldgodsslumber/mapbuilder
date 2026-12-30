// "Unity 18 export" (js/unitypack.js, js/unity-export.js; UNITY18_EXPORT_PLAN.md): the cutting, the box's
// edge, faces outward, whole buildings, holes where the rooms are, furniture detail, the panel.
import { boot } from './harness.mjs';
const t = await boot('unitypack');
const { page, open, check, drag, at, shot } = t, W = (f, a) => page.evaluate(f, a);
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
// 1: the cutting on its own
const c = await W(() => {
  const UP = MB.unityPack, pl = (d) => [[1, 0, 0, d], [-1, 0, 0, d], [0, 1, 0, d], [0, -1, 0, d], [0, 0, 1, d], [0, 0, -1, d]];
  const v = (x, y) => [x, y, 0, 0, 0, 1, 0, 0, x, 0, 0], area = (p) => { let s = 0; for (let i = 2; i < p.length; i++) s += ((p[i - 1][0] - p[0][0]) * (p[i][1] - p[0][1]) - (p[i][0] - p[0][0]) * (p[i - 1][1] - p[0][1])) / 2; return s; };
  const tri = [v(-3, -3), v(3, -3), v(0, 4)], hole = UP.without(tri, pl(0.5)), kept = UP.inside(tri, pl(0.5));
  const off = UP.without(tri, pl(0.5).map((p) => [p[0], p[1], p[2], p[3] + 50 * p[0]]));
  return { whole: area(tri), hole: hole.reduce((s, p) => s + area(p), 0), kept: area(kept), color: hole.every((p) => p.every((q) => Math.abs(q[8] - q[0]) < 1e-9)), off: off.length === 1 && off[0] === tri };
});
check('a hole cut in a triangle: what is left and what went add up, same way round', Math.abs(c.kept - 1) < 1e-9 && Math.abs(c.hole - (c.whole - 1)) < 1e-9, c);
check('colors carried along the cuts; a cut that misses changes nothing', c.color && c.off, c);

// 2: a street
await W(() => {
  const w = MB.doc.newWorld('unity 18 test'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -45, y: 0 }, { kind: 'free', x: 45, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) MB.zones.setZone(s.id, 1, 'commercial', 'medium', { biome: 'northeast-colonial' }); });
  Object.assign(MB.view.cam, { x: 0, y: 0, zoom: 6 }); MB.view.request();
});
await W(() => { MB.tools.set('unity18'); });
await W(() => MB.unityExport.status());
// 3: the panel, by hand
await drag(-14, -12, 14, 24);
await page.waitForSelector('#unity18-build', { timeout: 5000 }).catch(() => {});
const p = await W(() => ({ s: MB.unityExport.get(), n: MB.unityPack.buildings(MB.unityExport.get()).length, undo: MB.doc.world.meta.unity18 != null, panel: !!document.getElementById('unity18-build') }));
check('a box dragged on the map: its size, the marker in the road by its middle looking along it, the panel', Math.abs(p.s.area.w - 28) < 0.6 && Math.abs(p.s.area.d - 36) < 0.6 && Math.abs(p.s.stand.x) < 0.5 && Math.abs(p.s.stand.y) < 0.1 && p.s.stand.heading % 180 === 90 && p.panel && p.n > 0, p);
await drag(p.s.stand.x, p.s.stand.y, 2, 5);
await drag(14, -12, 18, -14);
const q = await W(() => MB.unityExport.get());
check('the marker moved, then a corner: the corner across stays', Math.abs(q.stand.x - 2) < 0.4 && Math.abs(q.stand.y - 5) < 0.4 && Math.abs(q.area.w - 32) < 0.8 && Math.abs(q.area.x - q.area.w / 2 + 14) < 0.5, q);
await shot('unitypack-panel.png');
await W(() => { MB.doc.undo(); });
check('undo takes the last move back', Math.abs((await W(() => MB.unityExport.get().area.w)) - 28) < 0.6);

// 4: packed
const r = await W(async () => {
  const UP = MB.unityPack, base = Object.assign(MB.unityExport.get(), { area: { x: 0, y: 4, w: 24, d: 30, turn: 10 }, stand: { x: 3, y: 1, z: null, heading: 90 }, collision: true, beyond: 0, sky: 'none' }), out = {};
  const read = async (p) => { const b = new Uint8Array(await p.bytes.arrayBuffer()), hl = new DataView(b.buffer).getUint32(4, true), j = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + hl))), at = 8 + hl, arr = (T, ref) => new T(b.buffer.slice(at + ref[0], at + ref[0] + ref[1])); return { b, j, arr, magic: String.fromCharCode(...b.subarray(0, 4)) }; };
  const p1 = await UP.pack(Object.assign({}, base, { preset: 'street' })), A = await read(p1);
  const p2 = await UP.pack(Object.assign({}, base, { preset: 'street' })), B = await read(p2);
  out.magic = A.magic; out.street = p1.stats; out.same = A.b.length === B.b.length && A.b.every((v, i) => v === B.b[i]);
  // Unity's x, z back to the map
  const h = ((base.stand.heading + 180) * Math.PI) / 180, map = (x, z) => [base.stand.x + x * Math.cos(h) + z * Math.sin(h), base.stand.y - x * Math.sin(h) + z * Math.cos(h)];
  const L = UP.buildings(base), R = [base.area].concat(L.map((b) => { const f = b.resolved.footprint, xs = f.map((p) => p[0]), ys = f.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) + 2.02, d: Math.max(...ys) - Math.min(...ys) + 2.02, turn: 0 }; }));
  const look = (S) => {
    const o = { bad: 0, outside: 0, back: 0, faces: 0, ground: 0, lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] };
    const two = new Set((S.j.materials || []).filter((q) => q.shader === 'leaf' && q.double).map((q) => q.id)); // (leaves are drawn from both sides)
    for (const m of S.j.meshes) {
      const P = S.arr(Float32Array, m.pos), N = S.arr(Int8Array, m.nrm), I = S.arr(Uint32Array, m.idx);
      if (P.length !== m.n * 3 || I.length !== m.i || I.some((i) => i >= m.n) || P.some((v) => !Number.isFinite(v))) o.bad++;
      if (m.layer === 'ground') { o.ground += m.i / 3; for (let i = 0; i < P.length; i += 3) { const [x, y] = map(P[i], P[i + 2]); if (!R.some((a) => UP.holds(a, x, y, 0.02))) o.outside++; } }
      for (let i = 0; i < P.length; i++) { o.lo[i % 3] = Math.min(o.lo[i % 3], P[i]); o.hi[i % 3] = Math.max(o.hi[i % 3], P[i]); }
      for (let k = 0; k < I.length; k += 3) {
        const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3], u = [0, 1, 2].map((q) => P[b + q] - P[a + q]), v = [0, 1, 2].map((q) => P[c + q] - P[a + q]);
        // (clockwise from the front, in a left-handed space: the cross product points out)
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n), j = I[k] * 4, d = n[0] * N[j] + n[1] * N[j + 1] + n[2] * N[j + 2];
        if (len < 1e-5) continue;
        o.faces++; if (d < 0 && !two.has(m.mat)) o.back++;
      }
    }
    return o;
  };
  out.look = look(A);
  // the close level's own pieces: in the box or on its buildings
  { const d = A.j.meshes.filter((m) => m.layer === 'detail'), feet = MB.doc.list('buildings').map((b) => b.resolved && b.resolved.footprint).filter((q) => q && q.length > 2); out.detail = { n: p1.stats.detail, away: 0, plain: 0, whole: 0 };
    for (const m of d) { const P = A.arr(Float32Array, m.pos); for (let i = 0; i < P.length; i += 3) { const [x, y] = map(P[i], P[i + 2]); if (!UP.holds(base.area, x, y, 6) && !feet.some((q) => MB.geom.nearestOnPoly([...q, q[0]], x, y).d < 8)) out.detail.away++; } }
    for (const b of UP.buildings(base)) { const p = MB.view3d.nearParts(b), w = MB.view3d.buildingParts(b); out.detail.plain += p.pos.length; out.detail.whole += w.pos.length - (p.fold ? p.fold.pos.length : 0); } }
  // the view: the same street with the map going on round it
  const pv = await UP.pack(Object.assign({}, base, { preset: 'street', beyond: 60, sky: 'day' })), V = await read(pv), far = pv.json.haze.to, box = V.j.meshes.filter((m) => m.layer !== 'view');
  const v = { sky: V.j.sky, haze: V.j.haze, none: [A.j.sky, A.j.haze], stats: pv.stats, box: box.reduce((q, m) => q + m.i / 3, 0), away: 0, inBox: 0, look: look({ j: { meshes: V.j.meshes.filter((m) => m.layer === 'view') }, arr: V.arr }) };
  const flatMats = new Set(box.filter((m) => m.layer === 'ground').map((m) => m.mat));
  for (const m of V.j.meshes) if (m.layer === 'view') {
    const P = V.arr(Float32Array, m.pos);
    for (let i = 0; i < P.length; i += 3) { if (Math.hypot(P[i], P[i + 2]) > far / 0.97 + 45) v.away++; const [x, y] = map(P[i], P[i + 2]); if (flatMats.has(m.mat) && P[i + 1] < 0.3 && UP.holds(base.area, x, y, -0.05)) v.inBox++; }
  }
  // the editor's own surfaces, painted openings, what is mirrored
  const kinds = {}; for (const m of A.j.meshes) { const k = A.j.materials.find((q) => q.id === m.mat).shader; (kinds[k] = kinds[k] || new Set()).add(m.layer); }
  const w0 = A.j.windows.map((w) => ({ w, d: A.arr(Float32Array, w.data) })), p0 = A.j.probes[0], [px, py] = map(p0.x, p0.z), dry = (await UP.pack(Object.assign({}, base, { preset: 'street', reflect: false }))).json;
  out.looks = { kinds: Object.keys(kinds).sort(), frame: A.j.frame, surf: A.j.surf, sea: A.j.sea, windows: w0.reduce((n, q) => n + q.w.n, 0), wrong: w0.filter((q) => q.d.length !== q.w.n * 19 || q.d.some((v) => !Number.isFinite(v)) || q.w.n < 1).length, unit: w0.every((q) => { for (let i = 0; i < q.d.length; i += 19) if (Math.abs(Math.hypot(q.d[i + 3], q.d[i + 4]) - 1) > 1e-3 || q.d[i + 5] <= 0 || q.d[i + 6] <= 0) return false; return true; }),
    probes: A.j.probes.length, outdoors: !L.some((b) => { const f = b.resolved.footprint; let c = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) if ((f[i][1] > py) !== (f[j][1] > py) && px < ((f[j][0] - f[i][0]) * (py - f[i][1])) / (f[j][1] - f[i][1]) + f[i][0]) c = !c; return c; }), dry: dry.probes.length,
    road: Math.min(...MB.doc.list(MB.roads.SEGS).map((g) => MB.geom.nearestOnPoly(MB.roads.geo(g).poly, px, py).d)) };
  // three trees past the box: the close models (their bark's smoothed normals disagree at a fold here and
  // there, so only: not inside out)
  MB.doc.transact('trees', () => MB.doc.addItems('trees', [[26, -14], [34, -18], [-30, -16]].map(([x, y]) => ({ x, y, scale: 1, species: MB.trees.SPECIES.find((q) => !q.shrub && !q.crop).id }))));
  { const T = await read(await UP.pack(Object.assign({}, base, { preset: 'street', beyond: 60, sky: 'day' }))), leaf = new Set(T.j.materials.filter((m) => m.shader === 'leaf').map((m) => m.id)), old = new Set(V.j.meshes.map((m) => m.name)); out.trees = { n: T.j.stats.viewTrees, leaves: T.j.meshes.filter((m) => m.layer === 'view' && leaf.has(m.mat)).length, look: look({ j: { meshes: T.j.meshes.filter((m) => m.layer === 'view' && !leaf.has(m.mat) && !old.has(m.name)) }, arr: T.arr }) }; }
  out.view = v; v.night = (await UP.pack(Object.assign({}, base, { preset: 'street', sky: 'night' }))).json;
  v.night = [v.night.sky.night, v.night.sky.zenith[2] < v.sky.zenith[2] / 10, v.night.haze];
  await MB.roomBake.all();
  const rolled = MB.interiors.plan; let planned = 0; MB.interiors.plan = (...a) => { planned++; return rolled(...a); };
  const near = await UP.pack(Object.assign({}, base, { preset: 'rooms', detail: 'near' })), simple = await UP.pack(Object.assign({}, base, { preset: 'rooms', detail: 'simple' })), one = await UP.pack(Object.assign({}, base, { preset: 'room', detail: 'simple' }));
  MB.interiors.plan = rolled;
  out.planned = planned; out.near = near.stats; out.simple = simple.stats; out.one = one.stats; out.oneLayers = [...new Set(one.json.meshes.map((m) => m.layer))]; out.solids = near.json.solids.length;
  const N = await read(near); out.nearLook = look(N);
  // the baked light: every lamp of the rooms, inside the box and over the floor; walls a row a material, with the ground under them
  { const k = N.j.bake, F = N.arr(Float32Array, k.lamps), n = F.length / 14, lamps = Array.from({ length: n }, (_, i) => [...F.subarray(i * 14, i * 14 + 14)]), M = new Map(N.j.materials.map((m) => [m.id, m])), wall = N.j.meshes.filter((m) => M.get(m.mat).shader === 'wall');
    const soft = (await UP.pack(Object.assign({}, base, { preset: 'street', light: 'soft' }))).json.bake, none = (await UP.pack(Object.assign({}, base, { preset: 'street', light: 'none' }))).json.bake, dark = await read(await UP.pack(Object.assign({}, base, { preset: 'street', sky: 'night' })));
    const road = dark.arr(Float32Array, dark.j.bake.lamps);
    out.bake = { mode: k.mode, n, rooms: near.stats.rooms, stats: near.stats.lamps, sun: Math.abs(Math.hypot(...k.sun) - 1) < 1e-6 && k.sun[1] > 0.3 && k.sunE > 0.5, finite: lamps.every((l) => l.every(Number.isFinite)), odd: lamps.filter((l) => { const [x, y] = map(l[0], l[2]); return l[13] !== 1 || l[1] < 0.2 || l[1] > 8 || !(l[6] > 0) || l[3] + l[4] + l[5] <= 0 || Math.abs(Math.hypot(l[8], l[9], l[10]) - 1) > 1e-4 || !L.some((b) => { const f = b.resolved.footprint, xs = f.map((p) => p[0]), ys = f.map((p) => p[1]); return x > Math.min(...xs) - 1 && x < Math.max(...xs) + 1 && y > Math.min(...ys) - 1 && y < Math.max(...ys) + 1; }); }).length,
      soft: soft.mode === 'soft' && soft.sunE === 0, none, night: [dark.j.bake.sunE, dark.j.bake.skyK < 0.2, road.length / 14, Array.from(road).every((v, i) => i % 14 !== 13 || v === 0)],
      walls: wall.length, wrong: wall.filter((m) => { const q = M.get(m.mat), g = m.gnd && N.arr(Float32Array, m.gnd); return !(q.row >= 0 && q.row < q.rows && q.wood.length === 3 && q.grain >= 0) || !g || g.length !== m.n || g.some((v) => !(Math.abs(v) < 3)); }).length, others: N.j.meshes.filter((m) => m.gnd && M.get(m.mat).shader !== 'wall').length }; }
 out.roomProbes = N.j.probes.filter((p) => p.room).length;
  { const G = MB.interiors.SHELL_MATS.glass, pane = new Set(N.j.materials.filter((m) => m.pane).map((m) => m.id)); out.panes = { n: N.j.meshes.filter((m) => pane.has(m.mat)).length, odd: N.j.materials.filter((m) => m.pane && (m.shader !== 'glass' || m.map != null || Math.abs(m.opacity - G.opacity) > 0.05)).length, rooms: N.j.meshes.filter((m) => pane.has(m.mat)).every((m) => m.layer === 'room') }; }
  // through every room's front door, at chest height: no building wall left across it
  out.doors = 0; out.blocked = [];
  const tris = []; for (const m of N.j.meshes) if (m.layer === 'building') { const P = N.arr(Float32Array, m.pos), I = N.arr(Uint32Array, m.idx); for (let k = 0; k < I.length; k += 3) tris.push([0, 1, 2].map((q) => [P[I[k + q] * 3], P[I[k + q] * 3 + 1], P[I[k + q] * 3 + 2]])); }
  const hit = (o, d, t) => { const s = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], e1 = s(t[1], t[0]), e2 = s(t[2], t[0]), p = x(d, e2), q = dot(e1, p); if (Math.abs(q) < 1e-9) return null; const w = s(o, t[0]), u = dot(w, p) / q, r = x(w, e1), v = dot(d, r) / q; return u < 0 || v < 0 || u + v > 1 ? null : dot(e2, r) / q; };
  const fl = near.json.stand.z;
  for (const b of L) for (const w of MB.interiors.fromBuilding(b, MB.view3d.buildingWins(b.id), b.resolved.floorHeight || 3.6, (b.resolved.shops || []).length > 1 ? 0 : null)?.wins.slice(0, 1) || []) {
    out.doors++;
    const dx = w.x + w.nx - base.stand.x, dy = w.y + w.ny - base.stand.y, c = Math.cos(h), s = Math.sin(h), o = [dx * c - dy * s, w.z - fl, dx * s + dy * c], d = [-(w.nx * c - w.ny * s), 0, -(w.nx * s + w.ny * c)];
    const k = tris.map((q) => hit(o, d, q)).filter((v) => v != null && v > 0.5 && v < 1.6); if (k.length) out.blocked.push([b.id, k.slice(0, 3)]);
  }
  return out;
});
check('a pack of the street: its mark, sound numbers, nothing upside down', r.magic === 'MBUP' && !r.look.bad && r.street.buildings > 0 && r.look.faces > 1000 && r.look.back < r.look.faces * 0.002, r.look);
check('signs, trim and street things as they are close up, in the box or on its buildings; their plain stand-ins left out', r.detail.n > 1000 && !r.detail.away && r.detail.plain === r.detail.whole, r.detail);
check('the ground ends at the box, and under the buildings that stick out of it', r.look.ground > 0 && r.look.outside === 0, r.look);
check('the view beyond: buildings and ground round the box, none of it in the box, nor past its end', r.view.stats.view > 0 && r.view.stats.viewTriangles > 100 && !r.view.look.bad && r.view.look.back < r.view.look.faces * 0.01 && !r.view.inBox && !r.view.away, r.view);
check('the trees next to the box are the close ones', r.trees.n === 3 && r.trees.leaves > 0 && !r.trees.look.bad && r.trees.look.faces > 0 && r.trees.look.back < r.trees.look.faces * 0.2, r.trees);
check('the box itself the same with a view or without; a sky and haze only when asked for', r.view.stats.triangles - r.view.stats.viewTriangles === r.street.triangles && r.view.box > 0 && r.view.sky.zenith.length === 3 && Math.abs(Math.hypot(...r.view.sky.sun) - 1) < 1e-6 && r.view.haze.from < r.view.haze.to && r.view.none.every((q) => q === null) && r.view.night[0] === 1 && r.view.night[1] && r.view.night[2] === null, { box: r.view.box, street: r.street.triangles });
check('ground and paving keep the editor\'s shaders, with their pictures and place on the map', r.looks.kinds.includes('ground') && r.looks.kinds.includes('paved') && r.looks.surf && r.looks.surf.asph != null && r.looks.frame.length === 5 && Math.abs(r.looks.frame[4] + 1) < 1e-9, r.looks);
check('painted windows and doors: a record each, its size and way out sound', r.looks.windows > 20 && !r.looks.wrong && r.looks.unit, r.looks.windows);
check('mirrored: the street from outdoors, each room from inside; nothing when off', r.looks.probes === 1 && r.looks.outdoors && r.roomProbes === Math.min(12, r.near.rooms) && r.looks.dry === 0, { rooms: r.roomProbes, looks: r.looks });
check('the street is mirrored from the road, and shopfronts\' glass mirrors it, not its room', r.looks.road < 0.1 && r.panes.n > 0 && !r.panes.odd && r.panes.rooms, { road: r.looks.road, panes: r.panes });
check('packed twice, the same bytes', r.same);
check('baked light: the rooms\' lamps where they hang, the sun by day, none in the soft one, the street\'s own at night', r.bake.mode === 'full' && r.bake.n >= r.bake.rooms && r.bake.n === r.bake.stats && r.bake.sun && r.bake.finite && !r.bake.odd && r.bake.soft && r.bake.none === null && r.bake.night[0] === 0 && r.bake.night[1] && r.bake.night[2] > 0 && r.bake.night[3], r.bake);
check('walls keep the editor\'s close-up detail: their row of the sheet, the ground under their corners', r.bake.walls > 0 && !r.bake.wrong && !r.bake.others, { walls: r.bake.walls, wrong: r.bake.wrong });
check('with rooms: furnished as they were saved, none laid out again', r.near.rooms > 0 && r.near.triangles > r.simple.triangles && r.simple.triangles > r.street.triangles && r.planned === 0 && r.solids === r.near.rooms, { near: r.near, simple: r.simple, planned: r.planned });
check('the rooms\' faces turned right too', !r.nearLook.bad && r.nearLook.back < r.nearLook.faces * 0.01, r.nearLook);
check('one building: its walls and rooms, no street', r.one.buildings === 1 && r.one.rooms > 0 && !r.oneLayers.includes('ground'), r.oneLayers);
check('every front door opens through the building\'s wall', r.doors > 0 && !r.blocked.length, { doors: r.doors, blocked: r.blocked });
await t.done();
