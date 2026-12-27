// A drawn inside over its life on the map (js/inside-live.js): the design changed, undone, its saved layout lost, a
// worker that stops, the ground raised under it, many such designs on one map; and in it a straight stair climbed, the
// building's doors on every side of its places, a door shut by hand, stairs to a floor with nothing on it.
import { boot } from './harness.mjs';
const t = await boot('inside-life');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 60000 });
const SX = -4 - (Math.ceil(3.5 / 0.178 - 1e-6) - 1) * 0.28, made = await W((SX) => {
  MB.doc.load(MB.doc.newWorld('inside life')); const D = MB.doc, B = MB.buildings; let id = null;
  const inside = [
    { id: 'h1', floor: 0, name: 'Hall', hall: true, rect: [-12, -3, 12, 3], seed: 1 }, { id: 'z1', floor: 0, name: 'South bar', place: 'upscale-bar', rect: [-12, -9, 12, -3], seed: 1 },
    { id: 'z2', floor: 0, name: 'North bar', place: 'upscale-bar', rect: [-12, 3, 0, 9], seed: 1 }, { id: 'z3', floor: 0, name: 'East bar', place: 'upscale-bar', rect: [0, 3, 12, 9], seed: 2 },
    { id: 's1', floor: 0, to: 1, name: 'Stairs', shaft: 'straight', rect: [SX, -0.7, -4, 0.7], face: 'w' }, { id: 'h2', floor: 1, name: 'Upper hall', hall: true, rect: [-12, -3, 12, 3], seed: 1 }];
  D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: 400, y: 0 }, null, 'residential'));
  D.transact('put', () => {
    const d = { id: D.uid('d', 'designs'), name: 'House of bars', buildingType: 'golf-clubhouse', floors: 2, floorHeight: 3.5, footprint: [[-12, -9], [12, -9], [12, 9], [-12, 9]], frontSide: 0, sections: [], facadeRules: [{ side: 0, door: 0.5 }, { side: 1, door: 0.85 }, { side: 2, door: 0.3 }, { side: 3, door: 0.42 }], inside }; D.add('designs', d);
    const lot = { id: D.uid('l', 'lots'), polygon: [[-22, 10], [22, 10], [22, 40], [-22, 40]], front: 0, manual: true }; D.add('lots', lot); const b = B.create(D.get('lots', lot.id), 'golf-clubhouse', true, d.id); id = (b && b.id) || D.list('buildings')[0].id;
  });
  window.LV = { b: () => MB.doc.get('buildings', id), d: () => MB.doc.get('designs', MB.doc.get('buildings', id).designId), of: () => MB.insideLive.of(MB.doc.get('buildings', id)) }; return id;
}, SX);
await W(() => MB.view3d.setMode('full')); const settle = async () => { for (let i = 0; i < 200; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } }; await settle();
const bake = async () => { await W(() => MB.insideLive.all()); await page.waitForFunction(() => { const o = LV.of(); return o && o.rooms.length; }, { timeout: 20000 }).catch(() => {}); };
await bake(); const names = () => W(() => LV.of().rooms.map((r) => r.name)), laid = () => W(() => (LV.d().laid || []).map((e) => e.r));
check('its inside is worked out', (await names()).length === 5, await names());

// the design changed, and put back
const first = await laid(); await W(() => MB.doc.transact('n', () => MB.doc.update('designs', LV.d().id, { inside: LV.d().inside.map((z) => (z.id === 'z3' ? Object.assign({}, z, { name: 'Gin bar' }) : z)) })));
await bake(); check('a changed design is worked out again, and stands on the map', (await names()).includes('Gin bar') && (await laid()).length === 2, [await names(), await laid()]);
await W(() => MB.doc.undo()); await sleep(200); const took = await W(async () => { const t0 = MB.insideLive.took; MB.insideLive.took = -1; await MB.insideLive.all(); const n = MB.insideLive.took; MB.insideLive.took = t0; return n; });
check('undone, the one saved before is there at once', (await names()).includes('East bar') && took === -1, [await names(), took]);
await W(() => MB.doc.transact('c', () => MB.doc.update('designs', LV.d().id, { name: 'House of four bars', wallColor: '#aa8866' }))); check('its name and colors change nothing inside', (await laid())[0] !== undefined && await W(async () => { const n = LV.d().laid.length; await MB.insideLive.all(); return LV.d().laid.length === n; }));

// saved, but its layout lost from this browser
const lost = await W(async () => { const d = LV.d(), w = JSON.parse(JSON.stringify(MB.doc.world)), get = MB.media.get, ref = d.laid.map((e) => e.r); let bakes = 0; const put = MB.media.put; MB.media.get = (r) => (ref.includes(r) ? Promise.resolve(null) : get.call(MB.media, r)); MB.media.put = (...a) => { if (new Error().stack.split('\n')[2].includes('inside-live')) bakes++;  return put.apply(MB.media, a); }; MB.doc.load(w); const t0 = performance.now(); let ok = false; while (performance.now() - t0 < 40000) { const o = LV.of(); if (o && o.rooms.length) { ok = true; break; } await new Promise((r) => setTimeout(r, 300)); } await new Promise((r) => setTimeout(r, 6000)); MB.media.get = get; MB.media.put = put; return { ok, bakes }; });
check('a lost layout is worked out once more, by itself', lost.ok && lost.bakes === 1, lost);

// a worker that stops
const dead = await W(async () => { const Wk = window.Worker; let hits = 0; const run = async (max) => { hits = 0; window.Worker = class extends Wk { postMessage(m, x) { if (m && m.inside && m.inside.place === 'upscale-bar' && m.inside.W > 20 && hits < max) { hits++; setTimeout(() => this.onerror && this.onerror(new Event('error')), 30); return; } super.postMessage(m, x); } }; MB.doc.transact('s', () => MB.doc.update('designs', LV.d().id, { inside: LV.d().inside.map((z) => (z.id === 'z1' ? Object.assign({}, z, { seed: z.seed + 1 }) : z)) })); const was = LV.d().laid.length; await MB.insideLive.all(); window.Worker = Wk; return [hits, LV.d().laid.length - was, LV.of().rooms.length]; }; return { once: await run(1), always: await run(99) }; });
check('a worker that stops once is asked again; one that always stops saves nothing', dead.once[2] === 5 && dead.always[1] <= 0 && dead.always[2] === 5, dead); await W(() => MB.doc.undo()); await bake();

// the ground raised under it
await W(() => { MB.terrain.ensure(); for (let i = 0; i < 6; i++) MB.terrain.brush('raise', 0, 25, 90, 1); MB.doc.poke('terrain'); }); await sleep(1500); await settle(); await sleep(1000); await settle();
const high = await W(() => ({ z0: LV.of().z0, doors: Math.min(...MB.view3d.buildingWins(LV.b().id).filter((q) => q.h > 1.9).map((q) => q.z - q.h / 2)) })); check('it stands as high as its building when the ground is raised', Math.abs(high.z0 - high.doors) < 0.01 && high.z0 > 0.3, high);

// in it. Every door of the building opens into the place behind it
const outs = await W(() => { const b = LV.b(), o = LV.of(), w = MB.view3d.buildingWins(b.id); return { doors: w.filter((q) => q.h > 1.9 && Math.abs(q.z - q.h / 2 - o.z0) < 0.4).map((q) => o.X.from(q.x, q.y).map((v) => +v.toFixed(1))), exits: o.rooms.flatMap((r) => MB.insideLive.at(b, r.unit, w).exits.map((e) => [r.name, ...o.X.from(...e).map((v) => +v.toFixed(1))])) }; });
check('each of its doors leads into a room', outs.doors.length === 4 && outs.exits.length === 4, outs);
await W(() => { const p = LV.of().X.to(0, -30); MB.view3d.lookAt(p[0], p[1], 40, 0, -50); }); await sleep(400); await settle(); await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk'); for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); await page.mouse.move(...bx); await sleep(400); await page.mouse.click(...bx); await sleep(1200); await W(() => [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'First person').click());
const put = async (x, y, ms = 800) => { await W(([x, y]) => { const p = LV.of().X.to(x, y); MB.walk.goTo(p[0], p[1], 0); }, [x, y]); await sleep(ms); };
const go = (x, y, ms = 12000) => W(async ([x, y, ms]) => {
  const p = LV.of().X.to(x, y), t0 = performance.now(), k = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', key: 'w', bubbles: true })); k('keydown'); let ok = false;
  while (performance.now() - t0 < ms) { const m = MB.walk.where(), d = Math.hypot(p[0] - m.x, p[1] - m.y); if (d < 0.35) { ok = true; break; } MB.walk.look(Math.atan2(p[0] - m.x, p[1] - m.y), -0.1); await new Promise((q) => requestAnimationFrame(q)); } k('keyup');
  await new Promise((q) => setTimeout(q, 500)); const m = MB.walk.where(), at = LV.of().X.from(m.x, m.y).map((v) => +v.toFixed(2)); return { ok, at, z: +(m.z - LV.of().z0).toFixed(2) };
}, [x, y, ms]);
const stood = (n) => page.waitForFunction((n) => MB.interiorsLive.rooms().filter((r) => r.lod === 0).length >= n, { timeout: 60000 }, n).catch(() => {});
// in at the front, and up the straight stair from the west end of the hall (its own door may have the bins before it)
const W9 = outs.doors.find((q) => q[0] < -11.5)[1]; const S9 = outs.doors.find((q) => q[1] < -8.5)[0]; await put(S9, -13, 2500); await stood(3); let r = await go(S9, -7.6); check('in at the front door', r.ok, r); await put(-11, W9, 1500); await stood(3); await go(-10.6, 0, 5000); r = await go(-3.4, 0, 16000); check('up a straight stair', r.ok && Math.abs(r.z - 3.5) < 0.1, r); await shot('inside-life-up.png');
// the door on the side of the east bar
await W(() => MB.walk.goTo(...LV.of().X.to(16, 0), 0)); const side = outs.exits.find((e) => e[1] > 11.5); await put(15, side[2], 3000); await stood(3); await shot('inside-life-side.png'); r = await go(11, side[2]); check('in at a door on a place\'s side wall', r.ok, r); await shot('inside-life-in.png');
// a place's door on the hall, shut by hand and opened again from the other side
await put(-11, W9, 1500); await stood(3); const door = await W(() => { const o = LV.of(), r = o.rooms.find((q) => q.name === 'South bar'), p = MB.roomFlat.unflat(r.g.plan), d = p.doors.find((q) => q.wall === 'back' || q.wall === 'front'), f = r.frame, y = d.wall === 'front' ? 0 : r.g.D; return { wall: d.wall, at: o.X.from(f.o[0] + f.u[0] * d.x + f.n[0] * y, f.o[1] + f.u[1] * d.x + f.n[1] * y).map((v) => +v.toFixed(2)) }; }); const din = door.at[1] + (door.at[1] < 0 ? -1.2 : 1.2);
await go(-10.8, -2.1, 6000); await go(door.at[0], -2.1, 16000); const press = async () => { await W(() => { for (const k of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(k, { code: 'KeyE', key: 'e', bubbles: true })); }); await sleep(1300); };
await sleep(900); await press(); r = await go(door.at[0], din, 3500); const kept = r; await press(); r = await go(door.at[0], din, 6000); check('a door shut by hand stays shut, and E opens it again from the hall', !kept.ok && r.ok, [kept, r]);
// many designs on one map: the rooms round the walker stay while others are read
await W(() => MB.walk.stop()); await sleep(400); await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world)), b0 = w.buildings[0], l0 = w.lots[0], d0 = w.designs.find((d) => d.id === b0.designId), mv = (o, dx) => JSON.parse(JSON.stringify(o), (k, v) => (Array.isArray(v) && v.length === 2 && v.every((q) => typeof q === 'number') && !/Dir/.test(k) ? [v[0] + dx, v[1]] : v));
  for (let i = 1; i < 11; i++) { const dx = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 60, d = JSON.parse(JSON.stringify(d0)), l = mv(l0, dx), b = mv(b0, dx); delete d.laid; d.id += 'c' + i; d.name = 'Copy ' + i; d.inside = [{ id: 'q', floor: 0, name: 'Hall ' + i, hall: true, rect: [-12, -9, 12, 9], seed: 1 }]; l.id += 'c' + i; b.id += 'c' + i; b.lot = l.id; b.designId = d.id; if (b.resolved) b.resolved.design = d.id; w.designs.push(d); w.lots.push(l); w.buildings.push(b); } MB.doc.load(w);
}); await settle(); await W(() => MB.insideLive.all()); await sleep(500);
const many = await W(async () => { const n = MB.doc.list('designs').filter((d) => (d.laid || []).length).length, seen = [1e9, 1e9]; for (let k = 0; k < 25; k++) { if (k > 5) seen[0] = Math.min(seen[0], LV.of().rooms.length); for (const b of MB.doc.list('buildings')) { const o = MB.insideLive.of(b); if (k > 12) seen[1] = Math.min(seen[1], o ? o.rooms.length : -1); } if (k % 5 === 4) MB.doc.poke('x'); await new Promise((r) => setTimeout(r, 150)); } return { n, seen }; });
check('eleven drawn insides on one map, none let go while it is used', many.n === 11 && many.seen[0] === 5 && many.seen[1] >= 1, many);
// stairs up to a floor with nothing on it: not built, so nobody climbs into nothing
await W(() => MB.doc.transact('e', () => MB.doc.update('designs', LV.d().id, { inside: LV.d().inside.filter((z) => z.id !== 'h2') }))); await W(() => MB.insideLive.all()); await sleep(800);
const none = await W(() => LV.of().rooms.map((r) => [r.name, MB.roomFlat.unflat(r.g.plan).pieces.filter((p) => p.family === 'shaft').length])); check('open stairs to an empty floor are not built', none.length === 4 && none.every((q) => !q[1]), none);
await t.done();
