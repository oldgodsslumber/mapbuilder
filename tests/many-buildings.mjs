// One design that is several buildings on one lot, each standing by itself with its own rooms (sections marked detached,
// js/inside-live.js): every room worked out; on foot out of one, over the ground, in at the next, up its stairs and back;
// a tall shop beside them; what is far off let go and there again on the way back. SHOTS=1: pictures too. PART=under|over: half of the walk.
import { boot } from './harness.mjs';
const t = await boot('many-buildings' + (process.env.PART || '')), { page, open, shot, check } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]]; let n = 0;
const door = (kind, x, w, h = 2.4) => ({ id: 'o' + ++n, kind: 'door', door: kind, x, z: h / 2, w, h }), win = (x, up = 0, w = 1.6) => ({ id: 'o' + ++n, kind: 'window', x, z: 1.95 + up * 4, w, h: 1.7 });
const Z = (id, floor, name, place, rect, more) => ({ id, floor, name, place, rect, seed: +id.slice(1), ...more }), hall = (id, floor, name, rect) => ({ id, floor, hall: true, name, rect, seed: +id.slice(1) }), stairs = (id, rect, face, floor, to) => ({ id, floor, to, shaft: 'stairwell', name: 'Stairs', rect, face, seed: +id.slice(1) });
const look = { roof: 'parapet', wallMaterial: 'brick', wallColor: '#b98f6c', trimColor: '#efeae0', windowStyle: 'ribbon' };
const design = {
  id: 'd-test-base', name: 'Test base', buildingType: 'civic-police-station', frontSide: 0, floors: 2, floorHeight: 4, parking: false, features: [], roofColor: null, ...look, footprint: rect(0, 0, 24, 15.2),
  facadeRules: [{ side: 0, openings: [door('double-glass', 7, 2), win(2.5), win(11.5), win(17), win(21), win(4, 1), win(10, 1), win(17, 1), win(21, 1)] }, { side: 1, openings: [win(3), win(12), win(3, 1), win(12, 1)] }, { side: 2, openings: [win(4), win(8), win(14), win(18), win(4, 1), win(8, 1), win(14, 1), win(18, 1)] }, { side: 3, openings: [door('metal', 7, 1.1, 2.2), win(12)] }],
  sections: [
    { id: 'bunks', name: 'Bunkhouse', on: '', detached: true, footprint: rect(44, 0, 62.4, 15), floors: 2, floorHeight: 4, ...look, wallColor: '#8d9a94', facadeRules: [{ side: 0, openings: [door('double-glass', 11.2, 1.8), win(3), win(7), win(3, 1), win(7, 1), win(11.2, 1)] }, { side: 1, openings: [win(6), win(12), win(6, 1), win(12, 1)] }, { side: 2, openings: [door('metal', 7, 1.1, 2.2), win(11), win(15.5), win(3), win(3, 1), win(11, 1), win(15.5, 1)] }, { side: 3, openings: [win(3), win(11), win(3, 1), win(11, 1)] }] },
    { id: 'shop', name: 'Shop', on: '', detached: true, footprint: rect(12, 36, 29, 51.5), floors: 1, floorHeight: 6, ...look, roof: 'gable', wallMaterial: 'metal', wallColor: '#9fb0b8', facadeRules: [{ side: 0, openings: [2.95, 8.5, 14.05].map((x) => door('engine', x, 4.27, 4.27)) }, { side: 1, openings: [door('metal', 9.7, 1.1, 2.2)] }, { side: 2, openings: [win(5), win(12)] }, { side: 3, windows: false }] },
    { id: 'tunnel', name: 'Tunnel', buried: true, footprint: rect(-10, 6.8, 0, 9.2), floors: 1, floorHeight: 4 }, { id: 'bunker', name: 'Bunker', buried: true, footprint: rect(-26, 0, -10, 15), floors: 1, floorHeight: 4 },
  ],
  inside: [
    Z('z1', 0, 'Front desk', 'police-lobby', [0, 0, 14, 6.8], { face: 's' }), Z('z2', 0, 'Classroom', 'classroom', [14, 0, 24, 6.8], { face: 'n' }), hall('h1', 0, 'Hall', [0, 6.8, 24, 9.2]), Z('z3', 0, 'Day room', 'day-room', [2.8, 9.2, 14, 15], { face: 's' }), Z('z4', 0, 'Break room', 'police-break', [14, 9.2, 24, 15], { face: 's' }),
    Z('z5', 1, 'Meetings', 'police-conference', [0, 0, 12, 6.8], { face: 'n' }), Z('z6', 1, 'Classroom', 'classroom', [12, 0, 24, 6.8], { face: 'n' }), hall('h2', 1, 'Hall', [0, 6.8, 24, 9.2]), Z('z7', 1, 'Day room', 'day-room', [2.8, 9.2, 14, 15], { face: 's' }), Z('z8', 1, 'Patrol room', 'patrol-room', [14, 9.2, 24, 15], { face: 's' }),
    Z('z9', -1, 'Boilers', 'mechanical-room', [0, 0, 14, 6.8], { face: 'n' }), Z('z10', -1, 'Range', 'firing-range', [2.8, 9.2, 24, 15], { face: 's' }), hall('h3', -1, 'Hall', [0, 6.8, 24, 9.2]), Z('z11', -1, 'Storage', 'basement-storage', [14, 0, 24, 6.8], { face: 'n' }), stairs('s1', [0.2, 9.2, 3, 15], 's', -1, 1),
    hall('h4', -1, 'Tunnel', [-26, 6.8, 0, 9.2]), Z('z12', -1, 'Old ward', 'old-ward', [-26, 0, -10, 6.8], { face: 'n' }), Z('z13', -1, 'Bunker store', 'cold-case-store', [-26, 9.2, -10, 15], { face: 's' }),
    hall('h11', 0, 'Hall', [54, 0, 56.4, 15]), Z('z21', 0, 'Lounge', 'day-room', [44, 0, 54, 8], { face: 'e' }), Z('z22', 0, 'Watch room', 'patrol-room', [44, 8, 54, 15], { face: 'e' }), Z('z23', 0, 'Bunk room', 'bunk-room', [56.4, 3, 62.4, 8.9], { face: 'w' }), Z('z24', 0, 'Lockers', 'crew-lockers', [56.4, 8.9, 62.4, 15], { face: 'w' }),
    hall('h12', 1, 'Hall', [54, 0, 56.4, 15]), Z('z25', 1, 'Classroom', 'classroom', [44, 0, 54, 8], { face: 'e' }), Z('z26', 1, 'Break room', 'police-break', [44, 8, 54, 15], { face: 'e' }), Z('z27', 1, 'Bunk room', 'bunk-room', [56.4, 3, 62.4, 8.9], { face: 'w' }), Z('z28', 1, 'Lockers', 'crew-lockers', [56.4, 8.9, 62.4, 15], { face: 'w' }), stairs('s2', [56.4, 0.2, 62.2, 3], 'w', 0, 1),
    Z('z31', 0, 'Shop floor', 'engine-bays', [12, 36, 29, 51.5], { face: 'e', at: 0.625, tall: 1.45 }),
  ],
};
const r = await W((design) => {
  const D = MB.doc, B = MB.buildings; D.load(D.newWorld('base')); let id;
  D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential'));
  D.transact('design', () => D.add('designs', design));
  D.transact('put', () => { const q = [[60, 8], [60, 100], [-60, 100], [-60, 8]], lot = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', lot); id = B.create(D.get('lots', lot.id), 'civic-police-station', true, design.id).id; });
  const b = D.get('buildings', window.SC = id); return { flag: b.flag || null, main: b.resolved.footprint, sections: (b.resolved.sections || []).map((s) => [s.id, s.detached, s.footprint]), notes: MB.inside.floorNotes ? null : null };
}, design);
check('the three buildings stand on one lot', !r.flag && r.sections.length >= 2, r);
await W(() => MB.view3d.setMode('full')); const settle = async () => { for (let i = 0; i < 160; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } }; await settle(); const T0 = Date.now(); await W(() => MB.insideLive.all()); console.log('worked out in', Date.now() - T0, 'ms');
const views = async (l) => { for (const [k, a] of Object.entries(l)) { await W((a) => MB.view3d.lookAt(...a), a); await sleep(500); await settle(); await sleep(700); await shot('many-buildings-' + k + '.png'); } };
if (process.env.SHOTS) await views({ aerial: [0, 45, 110, 20, -40], front: [0, 30, 60, 0, -14], back: [0, 50, 95, 170, -30] });
const R = await W((id) => { const b = MB.doc.get('buildings', id), o = MB.insideLive.of(b), out = []; for (const r of (o && o.rooms) || []) { const p = MB.roomFlat.unflat(r.g.plan), a = MB.insideLive.at(b, r.unit, MB.view3d.buildingWins(b.id)); const z9 = MB.doc.get('designs', b.designId).inside.find((z) => z.id === r.g.id); out.push({ name: r.name, floor: r.floor, bare: !z9.hall && (p.areas || []).some((a) => a.type === MB.inside.HALL), n: p.pieces.length, doors: p.doors.map((d) => d.wall + d.x), outs: a.outs, at: o.X.from(...r.frame.o).map((v) => +v.toFixed(1)) }); } return out; }, await W(() => window.SC));
console.log(R.map((q) => JSON.stringify(q)).join('\n')); check('each is the place it was asked for, not a bare room in its stead', !R.some((q) => q.bare), R.filter((q) => q.bare).map((q) => q.name)); check('every room is worked out, with things in it', R.length === design.inside.filter((z) => !z.shaft).length && R.every((q) => q.n > 0), R.length);
for (const [n, w] of [['Front desk', 1], ['Shop floor', 1]]) check(`${n}: its ways out are in its own walls`, (R.find((q) => q.name === n) || { outs: [] }).outs.length >= Math.min(w, 1), R.find((q) => q.name === n));
// ---- on foot
await W(() => { HTMLElement.prototype.requestPointerLock = undefined; MB.walk.spawnScooter = false; MB.view3d.lookAt(0, 0, 60, 0, -50); }); await sleep(400); await settle(); await page.click('#v3-walk'); for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); await page.mouse.move(...bx); await sleep(400); await page.mouse.click(...bx); await sleep(1000);
await W(() => { [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'First person').click(); });
const go = (to, ms = 30000) => W(async ([to, ms]) => {
  const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), p = o.X.to(to[0], to[1]), t0 = performance.now(), key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', key: 'w', bubbles: true })), side = { k: 0, t: 0, a: 0 }, sh = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'ShiftLeft', key: 'Shift', shiftKey: type === 'keydown', bubbles: true })), m0 = MB.walk.where(), far = Math.hypot(p[0] - m0.x, p[1] - m0.y) > 8; let fast = far; let still = 0, best = 1e9; key('keydown'); if (fast) sh('keydown'); // (a long way: run, and walk the last of it)
  try { while (performance.now() - t0 < ms) { const m = MB.walk.where(), d = Math.hypot(p[0] - m.x, p[1] - m.y), now = performance.now(); if (fast && d < 2.5) { fast = false; sh('keyup'); } if (d < 0.35) return { ok: true, z: +(m.z - o.z0).toFixed(2) }; if (d < best - 0.05) { best = d; still = now; } still = still || now; if (now - still > 450 && now > side.t) { side.k++; side.t = now + 450 + side.k * 90; side.a = (side.k % 2 ? 1 : -1) * 1.25; best = 1e9; } if (side.k > 8) break; MB.walk.look(Math.atan2(p[0] - m.x, p[1] - m.y) + (now < side.t ? side.a : 0), -0.08); await new Promise((r) => requestAnimationFrame(r)); } } finally { key('keyup'); sh('keyup'); }
  const m = MB.walk.where(), q = o.X.from(m.x, m.y); return { ok: false, at: q.map((v) => +v.toFixed(2)), z: +(m.z - o.z0).toFixed(2), room: (MB.interiorsLive.current() || {}).unit };
}, [to, ms]);
const way = (name, floor, from, to) => W(([name, floor, from, to]) => {
  const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), r = o.rooms.find((q) => q.g.id === name), p = MB.roomFlat.unflat(r.g.plan), { W, D } = r.g, map = (x, y) => { const m = MB.interiors.toMap(r.frame, x, y, 0); return o.X.from(m[0], m[1]); };
  const g = 0.25, nx = Math.floor(W / g), ny = Math.floor(D / g), at = (i, j) => [(i + 0.5) * g, (j + 0.5) * g], bad = (x, y) => x < 0.3 || y < 0.3 || x > W - 0.3 || y > D - 0.3 || p.pieces.some((e) => e.rect && e.z0 < 1.9 && e.z1 > 0.1 && x > e.rect[0] - 0.36 && x < e.rect[2] + 0.36 && y > e.rect[1] - 0.36 && y < e.rect[3] + 0.36);
  const near = (q) => { let b = null, d = 1e9; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const [x, y] = at(i, j), m = map(x, y), e = Math.hypot(m[0] - q[0], m[1] - q[1]); if (e < d && !bad(x, y)) { d = e; b = [i, j]; } } return b; }, a = near(from), z = near(to), key = (i, j) => i * 4096 + j, prev = new Map([[key(...a), null]]), Q = [a];
  while (Q.length) { const [i, j] = Q.shift(); if (i === z[0] && j === z[1]) break; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + u, n = j + v; if (m < 0 || n < 0 || m >= nx || n >= ny || prev.has(key(m, n)) || bad(...at(m, n))) continue; prev.set(key(m, n), [i, j]); Q.push([m, n]); } }
  if (!prev.has(key(...z))) return null; const l = []; for (let c = z; c; c = prev.get(key(...c))) l.unshift(c); return l.filter((c, i) => i === l.length - 1 || !i || (l[i + 1][0] - c[0] !== c[0] - l[i - 1][0]) || (l[i + 1][1] - c[1] !== c[1] - l[i - 1][1])).map((c) => map(...at(...c)));
}, [name, floor, from, to]);
const doorOf = (id) => W((id) => { const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), r = o.rooms.find((q) => q.g.id === id), p = MB.roomFlat.unflat(r.g.plan), { W, D } = r.g; return p.doors.map((d) => { const q = { front: [d.x, 0], back: [d.x, D], left: [0, d.x], right: [W, d.x] }[d.wall], m = MB.interiors.toMap(r.frame, q[0], q[1], 0); return o.X.from(m[0], m[1]); }); }, id);
const leg = async (name, pts, z, pic, to) => { let q = { ok: false, none: true }; for (const p of pts || []) { q = await go(p); if (!q.ok) break; } check(name, q.ok && Math.abs(q.z - z) < 0.2, q); if (process.env.SHOTS && pic) { if (to) await W((p) => { const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), m = MB.walk.where(), a = o.X.to(...p); MB.walk.look(Math.atan2(a[0] - m.x, a[1] - m.y), -0.1); }, to); await sleep(1500); await shot('many-buildings-' + pic + '.png'); } };
const near = () => W(() => MB.interiorsLive.rooms().map((q) => ({ unit: q.unit, lod: q.lod })));
await W((p) => { const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), a = o.X.to(...p); MB.walk.goTo(a[0], a[1], 0); }, [7, -3]); for (let i = 0; i < 60; i++) { await sleep(300); if ((await near()).filter((q) => q.lod === 0).length >= 2) break; }
const dk = (await doorOf('z1')).sort((a, b) => b[1] - a[1])[0];
await leg('in at the first building', [[7, 1], [7, 2]], 0, 'desk', [10, 6]); await leg('through to its hall', [...((await way('z1', 0, [7, 2], [dk[0], dk[1] - 0.8])) || []), [dk[0], dk[1] + 1.2]], 0);
const PART = process.env.PART; // (under: the first building, its basement and what is buried beside it; over: the other two)
if (PART !== 'over') {
const up1 = [[1.6, 8.2], [2.25, 10], [2.25, 14.4], [0.95, 14.4], [0.95, 10], [1.6, 8.2]];
await leg('to its stairs', await way('h1', 0, dk, [1.4, 8.2]), 0); let U = await leg('up them', up1, 4); const down1 = up1.slice().reverse(); await leg('down again', down1, 0); await leg('and to the basement', down1, -4); await leg('along the basement hall and out into the tunnel', [[4, 8], [2, 8], [-1.5, 8], [-9, 8]], -4, 'tunnel', [-26, 8]); await leg('to its far end', await way('h4', -1, [-9, 8], [-18, 8]), -4, 'bunker', [-18, 0]); await leg('and back', [...((await way('h4', -1, [-18, 8], [-1.5, 8])) || []), [1.4, 8.2]], -4); await leg('and up', up1, 0);
await leg('out at its side door', [[1, 8], [-1.5, 8]], 0, 'out', [-5, 20]);
}
if (PART !== 'under') {
if (PART) { await W((p) => { const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), a = o.X.to(...p); MB.walk.goTo(a[0], a[1], 0); }, [-6, 20]); await sleep(1500); }
if (process.env.SHOTS && PART === 'over') { await leg('over the bunker', [[-14, 20]], 0, 'lawn', [-14, 4]); }
await leg('round behind and over the ground to the second building', [...(PART ? [] : [[-2, 18]]), [30, 19], [47, 17.5], [55.2, 17.5]], 0, 'second', [55.2, 10]);
for (let i = 0; i < 40; i++) { if ((await near()).some((q) => q.unit === 'in:h11' && q.lod === 0)) break; await sleep(250); }
await leg('in at its back door', [[55.2, 14.2], [55.2, 12]], 0, 'hall2', [55.2, 0]); const up2 = [[55.2, 1.6], [57.2, 0.95], [61.6, 0.95], [61.6, 2.25], [57.2, 2.25], [55.2, 1.6]];
await leg('along its hall', await way('h11', 0, [55.2, 12], [55.2, 1.4]), 0); await leg('up its stairs', up2, 4, 'upstairs2', [55.2, 14]); await leg('and down', up2.slice().reverse(), 0); await leg('out at its front', [[55.2, -1.8]], 0, 'front2', [20, 0]);
console.log('rooms shown beside the second building:', JSON.stringify(await near()));
await leg('over to the tall shop', [[66, -2], [66, 20], [36, 28], [33, 45.7]], 0, 'shopfront', [24, 45.7]); for (let i = 0; i < 40; i++) { if ((await near()).some((q) => q.unit === 'in:z31' && q.lod === 0)) break; await sleep(250); }
await leg('in at its door', [[30.4, 45.7], [27.8, 45.7]], 0, 'shop', [15, 40]); await leg('out again', [[31, 45.7]], 0, 'shopout', [20, 25]); await leg('back to the first building', [[31, 30], [-2, 22], [-2, 8], [1, 8]], 0, 'again', [20, 8]);
}
if (process.env.SHOTS) for (const f of ['aerial']) await shot('many-buildings-end.png');
await t.done();
