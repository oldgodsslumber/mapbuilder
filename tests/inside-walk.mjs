// A building whose inside was drawn in the Building Designer, walked into on the map (js/inside-live.js): the
// layout saved with the design, its rooms, the way in, up the stairs; set up as tests/designer-levels.mjs is,
// the Inside view over several floors: the whole building laid out with its stairs and elevators,
// which stand in one spot on every floor; one library for the building; stairs dropped, turned, moved and removed;
// what is said where a floor has no way up.
import { boot } from './harness.mjs';
const t = await boot('inside-walk');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.doc.load(MB.doc.newWorld('designer levels')); MB.designer.open();
});
await page.waitForSelector('#dz-new', { timeout: 120000 }).catch(async (e) => { await shot('designer-levels-fail.png'); console.log(await W(() => [document.querySelectorAll('.modal').length, document.body.innerText.slice(0, 200)])); throw e; }); await page.click('#dz-new'); await page.waitForSelector('#dz-floor');
await W(() => {
  const st = MB.designer.state;
  MB.doc.transact('t', () => MB.doc.update('designs', st.id, { name: 'Clubhouse', buildingType: 'golf-clubhouse', floors: 3, floorHeight: 3.6, footprint: [[30.53, 10.23], [-30, 10.5], [-30, -11], [-10, -11], [-10, -18], [7, -18], [7, -11], [30.33, -10.78]], frontSide: 4, facadeRules: [{ side: 4, door: 0.5 }] }));
});
await page.click('#dz-mode-inside');
await page.waitForFunction(() => MB.designer.inside.state.meta, { timeout: 60000 });
const L = () => W(() => JSON.parse(JSON.stringify((MB.doc.get('designs', MB.designer.state.id) || {}).inside || [])));
const idle = async () => { await sleep(150); await page.waitForFunction(() => !MB.designer.inside.busy(), { timeout: 240000, polling: 200 }); await sleep(150); };
const plans = () => W(() => (MB.doc.get('designs', MB.designer.state.id).inside || []).filter((z) => !z.hall).map((z) => { const p = MB.designer.inside.planOf(z.id).plan; return { name: z.name, fail: p && p.fail, error: p && p.error, areas: p && p.areas ? p.areas.length : 0, pieces: p && p.pieces ? p.pieces.length : 0, unbuilt: !!(p && p.unbuilt), notes: p && p.notes }; }));
const at = (p) => W(([x, y]) => { const st = MB.designer.state, r = st.canvas.getBoundingClientRect(), q = MB.designer.kit.toC([x, y]); return [r.left + q[0], r.top + q[1]]; }, p);
const drag = async (a, b) => { const p = await at(a), q = await at(b); await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, { steps: 3 }); await page.mouse.move(...q, { steps: 3 }); await page.mouse.up(); await sleep(120); };
const click = async (a) => { await page.mouse.click(...(await at(a))); await sleep(120); };
const act = async (key) => { await W((k) => [...document.querySelectorAll('.dz-line')].find((e) => e.dataset.key === k).querySelector('.dz-act').click(), key); await sleep(80); };
const over = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.05 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.05;


const go = async (k) => { await page.select('#dz-floor', String(k)); await sleep(200); }, notes = () => W(() => [...document.querySelectorAll('.dz-settings .note.warn')].map((e) => e.textContent)), undo = async () => { await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await sleep(200); };
const base = (z) => z.floor, reach = (l, k) => l.filter((z) => z.shaft && z.floor <= k && z.to >= k);

await page.click('#dz-in-lay'); await idle(); const drawn = await L(); await page.keyboard.press('Escape'); await W(() => { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Done'); if (b) b.click(); });
// a road, a lot big enough, the building on it
const made = await W(() => {
  const D = MB.doc, B = MB.buildings, des = D.list('designs').find((d) => d.name === 'Clubhouse');
  D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -150, y: 0 }, { kind: 'free', x: 150, y: 0 }, null, 'residential'));
  D.transact('put', () => { const lot = { id: D.uid('l', 'lots'), polygon: [[-45, 10], [45, 10], [45, 70], [-45, 70]], front: 0, manual: true }; D.add('lots', lot); const b = B.create(D.get('lots', lot.id), des.buildingType, true, des.id); return b && b.id; });
  const b = D.list('buildings').find((q) => q.designId === des.id); return b ? { id: b.id, fp: b.resolved && b.resolved.footprint, floors: b.resolved && b.resolved.floors, fh: b.resolved && b.resolved.floorHeight } : null;
});
console.log(JSON.stringify(made));
await W(() => MB.view3d.setMode('full')); const settle = async () => { for (let i = 0; i < 120; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } }; await settle();
const t0 = Date.now(); await W(() => MB.insideLive.all()); const rec = await W((id) => { const b = MB.doc.get('buildings', id), o = MB.insideLive.of(b), d = MB.doc.get('designs', b.designId); return { took: MB.insideLive.took, laid: d.laid, n: o && o.rooms.length, rooms: o && o.rooms.map((r) => [r.unit, r.floor, r.name, r.frame.o.map((v) => +v.toFixed(1)), r.frame.z]) }; }, made.id);
console.log('baked in', Date.now() - t0, JSON.stringify(rec)); check('the inside is worked out and saved with the design', rec.n === drawn.filter((z) => !z.shaft).length && rec.laid.length === 1, { n: rec.n, want: drawn.filter((z) => !z.shaft).length });

// walking: set down at the front door, then in, by the same steps a person takes
await W(() => MB.view3d.lookAt(0, 0, 60, 0, -50)); await sleep(500); await settle(); await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; });
await page.mouse.move(bx[0], bx[1]); await sleep(400); await page.mouse.click(bx[0], bx[1]); await sleep(1200);
// (design meters to the map's, and to where a named room's middle is)
const way = await W((id) => { const o = MB.insideLive.of(MB.doc.get('buildings', id)), l = MB.doc.get('designs', MB.doc.get('buildings', id).designId).inside, g = l.find((z) => z.shaft === 'grand'), lob = o.rooms.find((r) => r.name === 'Lobby'), at = MB.insideLive.at(MB.doc.get('buildings', id), lob.unit, MB.view3d.buildingWins(id)); return { exits: at.exits, grand: g.rect, face: g.face, lob: lob.g.rect, z0: o.z0 }; }, made.id);
console.log(JSON.stringify(way)); check('the lobby has the building\'s front door', way.exits.length === 1, way.exits);
const e0 = way.exits[0]; await W(([x, y]) => { MB.walk.goTo(x, y - 6, Math.PI / 2); MB.walk.look(0, 0.05); [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'First person').click(); }, e0);
const stood = async (n, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if ((await W(() => MB.interiorsLive.rooms().filter((r) => r.lod === 0).length)) >= n) break; await sleep(300); } return Date.now() - t0; };
console.log('rooms full after', await stood(3), 'ms', JSON.stringify(await W(() => MB.interiorsLive.rooms().map((r) => r.unit + ':' + r.lod)))); await shot('inside-walk-door.png');
// hold W toward a point of the design until there, or stuck
const go9 = (to, ms = 14000) => W(async ([to, ms, id]) => {
  const o = MB.insideLive.of(MB.doc.get('buildings', id)), p = to.map ? o.X.to(to[0], to[1]) : null, t0 = performance.now(); const side = { k: 0, t: 0, a: 0 }; let still = 0, best = 1e9;
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', key: 'w', bubbles: true })); key('keydown');
  try { while (performance.now() - t0 < ms) { const m = MB.walk.where(), d = Math.hypot(p[0] - m.x, p[1] - m.y); if (d < 0.35) return { ok: true, z: +(m.z - o.z0).toFixed(2), room: (MB.interiorsLive.current() || {}).unit }; const now = performance.now(); if (d < best - 0.05) { best = d; still = now; } still = still || now; if (now - still > 450 && now > side.t) { side.k++; side.t = now + 500 + side.k * 90; side.a = (side.k % 2 ? 1 : -1) * 1.25; best = 1e9; } /* (something stands in the way: a few steps to one side, then the other) */ if (side.k > 9) break; MB.walk.look(Math.atan2(p[0] - m.x, p[1] - m.y) + (now < side.t ? side.a : 0), -0.1); await new Promise((r) => requestAnimationFrame(r)); } } finally { key('keyup'); }
  const m = MB.walk.where(), q = o.X.from(m.x, m.y); return { ok: false, at: q.map((v) => +v.toFixed(2)), z: +(m.z - o.z0).toFixed(2), room: (MB.interiorsLive.current() || {}).unit };
}, [to, ms, made.id]);
const inn = await W(([id, e]) => MB.insideLive.of(MB.doc.get('buildings', id)).X.from(e[0], e[1]), [made.id, e0]);
const doors = await W((id) => { const b = MB.doc.get('buildings', id), o = MB.insideLive.of(b), out = {}; for (const r of o.rooms) { const p = MB.roomFlat.unflat(r.g.plan), { W, D } = r.g; out[r.unit] = { name: r.name, floor: r.floor, doors: p.doors.filter((d) => /front|back|left|right/.test(d.wall)).map((d) => { const q = { front: [d.x, 0], back: [d.x, D], left: [0, d.x], right: [W, d.x] }[d.wall], m = MB.interiors.toMap(r.frame, q[0], q[1], 0); return [...o.X.from(m[0], m[1]).map((v) => +v.toFixed(2)), d.kind || '', d.w]; }) }; } return out; }, made.id);
const room9 = (n, k = 0) => Object.entries(doors).find(([, r]) => r.name === n && r.floor === k), G = way.grand, thru = room9('Lobby')[1].doors.find((d) => d[2] === 'opening'), x9 = (G[0] + G[2]) / 2;
const walkTo = async (name, pts, z, pic) => { let r; for (const p of pts) { r = await go9(p); if (!r.ok) break; } check(name, r.ok && Math.abs(r.z - z) < 0.12, r); if (pic) { await sleep(600); await shot('inside-walk-' + pic + '.png'); } return r.ok; };
await walkTo('in at the front door', [[inn[0], inn[1] + 1.8]], 0, 'lobby'); console.log(JSON.stringify(await W(() => MB.interiorsLive.rooms().map((r) => r.unit + ':' + r.lod))));
await walkTo('through the lobby into the stair hall', [[thru[0] - 2.4, (inn[1] + thru[1]) / 2], [thru[0], thru[1] - 1.1], [thru[0], thru[1] + 1]], 0, 'hall');
await walkTo('up the grand staircase to its landing', [[x9, G[1] - 0.7], [x9, G[3] - 0.7]], 1.8, 'landing');
await walkTo('and on up to the floor above', [[G[0] + 0.7, G[3] - 0.7], [G[0] + 0.7, G[1] - 0.6]], 3.6, 'above');
// (nothing stands or hangs across a way through: door or opening, any room)
const block = await W((id) => { const o = MB.insideLive.of(MB.doc.get('buildings', id)), out = []; for (const r of o.rooms) { const p = MB.roomFlat.unflat(r.g.plan), { W, D } = r.g; for (const d of p.doors) { const a = d.x - d.w / 2 + 0.2, b = d.x + d.w / 2 - 0.2, q = { front: [a, 0, b, 0.4], back: [a, D - 0.4, b, D], left: [0, a, 0.4, b], right: [W - 0.4, a, W, b] }[d.wall]; if (!q) continue; for (const e of p.pieces) if (e.rect && e.z0 < 2 && e.z1 > 0.05 && Math.min(e.rect[2], q[2]) - Math.max(e.rect[0], q[0]) > 0.004 && Math.min(e.rect[3], q[3]) - Math.max(e.rect[1], q[1]) > 0.004) out.push([r.name, r.floor, d.wall, d.kind, e.key]); } } return out; }, made.id); check('nothing stands or hangs across a way through', !block.length, block);
// (a third floor by the flight over the first, and back down it)
await walkTo('up the next flight to its landing', [[G[0] + 0.7, G[1] - 1], [x9, G[1] - 1], [x9, G[3] - 0.7]], 5.4);
await walkTo('and to the third floor', [[G[0] + 0.7, G[3] - 0.7], [G[0] + 0.7, G[1] - 0.6]], 7.2, 'third');
await walkTo('back down to the second', [[G[0] + 0.7, G[3] - 0.7], [x9, G[3] - 0.7], [x9, G[1] - 1]], 3.6);
const lounge = room9("Members' lounge", 1)[1].doors[0]; await walkTo("into the members' lounge upstairs", [[lounge[0], lounge[1] + 1.2], [lounge[0], lounge[1] - 1.5]], 3.6, 'lounge');
const g3 = room9('Gallery hall', 1), sw = drawn.find((z) => z.shaft === 'stairwell'), swx = sw.face === 'w' ? sw.rect[0] : sw.rect[2], swy = (sw.rect[1] + sw.rect[3]) / 2;
const hd = g3[1].doors.concat(room9('Landing', 1)[1].doors).filter((d) => Math.abs(d[0] - lounge[0]) < 12 && d[1] > -6 && d[1] < 0); console.log('hall doors', JSON.stringify(hd), JSON.stringify(sw), JSON.stringify(doors));
await t.done();

