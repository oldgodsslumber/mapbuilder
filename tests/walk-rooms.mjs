// Several rooms standing at once (js/interiors-live.js; ROOMS_AND_FOUNDRY_PREP_PLAN.md 1): walking
// down a street of shops, the rooms are there before you come to them, simple ones far off and full ones
// near; a shop you pass keeps its room; going from one shop to the next builds nothing at the door.
// Prints how far off each shop was when its room appeared, and the frame times.
import { boot } from './harness.mjs';
const t = await boot('walk-rooms');
const { page, open, check, shot } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('rooms'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -130, y: 0 }, { kind: 'free', x: 130, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: 'northeast-colonial' }); });
});
await W(() => MB.view3d.setMode('full'));
const settle = async () => { for (let i = 0; i < 120; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await settle();
await W(async () => { if (MB.roomBake) await MB.roomBake.all(); });
await W(() => MB.view3d.lookAt(-110, 0, 60, 0, -50)); await sleep(800); await settle();
await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; });
await page.mouse.move(bx[0], bx[1]); await sleep(400); await page.mouse.click(bx[0], bx[1]); await sleep(1200);
// the street's shops (a row's each), and a step down the sidewalk's middle: 1.4 m/s, as a person walks
await W(async () => {
  MB.walk.goTo(-105, 0); await MB.interiorsLive.load();
  const D = MB.doc, IL = MB.interiorsLive, out = (window.rec = { seen: {}, went: [], ft: [], tris: 0, most: 0, rooms: () => (IL.rooms ? IL.rooms() : IL.current() ? [Object.assign({ lod: 0 }, IL.current())] : []) });
  window.doors = [];
  for (const b of D.list('buildings')) {
    if (!b.interior) continue;
    const wins = MB.view3d.buildingWins(b.id) || [], sd = b.resolved.shops && b.resolved.shops.length > 1 ? MB.interiors.shopDoors(b, wins) : null;
    if (sd) sd.forEach((w, i) => doors.push({ key: b.id + '/' + i, x: w.x, y: w.y }));
    else { const at = MB.interiors.fromBuilding(b, wins, b.resolved.floorHeight || 3.6), d = at && MB.interiors.toMap(at.frame, at.room.door.x, 0, 0); if (d) doors.push({ key: b.id + '/', x: d[0], y: d[1] }); }
  }
  out.shops = doors.length;
});
const walk = (x0, x1, speed) => W(async ([a, b, v]) => {
  let prev = performance.now(), gone = 0, before = new Map(); rec.ft = []; rec.want = []; rec.door = [];
  // (a step no longer than a frame at 25 a second: on a busy machine the walk is slower, not in leaps)
  for (;;) {
    await new Promise((r) => requestAnimationFrame(r));
    const now = performance.now(); gone += Math.min(40, now - prev); const x = a + (gone / 1000) * v * Math.sign(b - a), rs = rec.rooms();
    rec.ft.push(now - prev); prev = now;
    if ((b - x) * Math.sign(b - a) < 0) break;
    MB.walk.goTo(x, 0, null, null, false, true);
    const has = new Map(rs.map((r) => [r.id + '/' + (r.unit == null ? '' : r.unit), r.lod]));
    for (const d of doors) {
      const dist = Math.hypot(d.x - x, d.y), lod = has.get(d.key);
      if (lod != null && rec.seen[d.key] == null) rec.seen[d.key] = +dist.toFixed(1);
      if (before.has(d.key) && lod == null && dist < 25) rec.went.push([d.key, +dist.toFixed(1)]);
      if (gone > 15000 && dist < 11) rec.want.push(lod === 0 ? 2 : lod === 1 ? 1 : 0);
      if (gone > 15000 && dist < 5) rec.door.push(lod === 0 ? 2 : lod === 1 ? 1 : 0);
    }
    before = has;
    rec.most = Math.max(rec.most, has.size); rec.tris = Math.max(rec.tris, MB.view3d.walkHost().renderer.info.render.triangles);
  }
  const f = rec.ft.slice(5).sort((p, q) => p - q), s = Object.values(rec.seen).sort((p, q) => p - q), part = (l) => { const n = (k) => +(l.filter((q) => q === k).length / Math.max(1, l.length)).toFixed(3); return { full: n(2), simple: n(1), painted: n(0), n: l.length }; };
  return { shops: rec.shops, seen: s.length, appearedAt: { nearest: s[0], median: s[s.length >> 1], farthest: s[s.length - 1] }, within11m: part(rec.want), within5m: part(rec.door), lostNear: rec.went.length, most: rec.most, frame: { median: +f[f.length >> 1].toFixed(1), p95: +f[Math.floor(f.length * 0.95)].toFixed(1), worst: +f[f.length - 1].toFixed(1), over50: f.filter((q) => q > 50).length, n: f.length }, tris: rec.tris };
}, [x0, x1, speed]);
await sleep(+(process.env.MB_SETTLE || 12000));
const a = await walk(-105, 60, 1.4);
console.log('walking', JSON.stringify(a));
await shot('walk-rooms-street.png');
check('several rooms stand at once', a.most >= 4, a.most);
check('no shop within 25 m goes back to its painted room', a.lostNear === 0, a.lostNear);
// (the rule, 2027-01-02: what you are at the door of is always there; farther off a busy computer may still be at a simple one, or a painted one)
check('a shop you are at the door of (5 m) always has its real room, nearly always the full one', a.within5m.painted < 0.02 && a.within5m.full > 0.9, a.within5m);
check('one within 11 m nearly always has a room, simple or full', a.within11m.painted < 0.1, a.within11m);
// from one shop to the next: only which room you are at changes
const c = await W(async () => {
  const IL = MB.interiorsLive, x = 60;
  for (let i = 0; i < 160; i++) { await new Promise((r) => setTimeout(r, 250)); const near = IL.rooms().filter((r) => r.lod === 0); if (near.length >= 2 && IL.current()) break; }
  const full = IL.rooms().filter((r) => r.lod === 0).map((r) => doors.find((d) => d.key === r.id + '/' + (r.unit == null ? '' : r.unit))).filter(Boolean).slice(0, 2), out = [];
  for (const d of [...full, full[0]]) {
    const built = []; IL.onBuilt = (e) => built.push(e.key);
    const side = Math.sign(-d.y) || 1; MB.walk.goTo(d.x, d.y + side * 1.5);
    const t0 = performance.now(); let at = null;
    while (performance.now() - t0 < 3000) { await new Promise((r) => requestAnimationFrame(r)); const q = IL.current(); if (q && q.id + '/' + (q.unit == null ? '' : q.unit) === d.key) { at = Math.round(performance.now() - t0); break; } }
    out.push({ door: d.key, ms: at, rebuilt: built.includes(d.key) });
  }
  IL.onBuilt = null;
  return out;
});
check('to the next shop\'s door and back: its room is there, nothing built', c.length === 3 && c.every((q) => q.ms != null && q.ms < 700 && !q.rebuilt), c);
await W(() => MB.walk.stop()); await sleep(1000);
check('nothing left standing after the walk', await W(() => MB.interiorsLive.rooms().length === 0 && !MB.view3d.walkHost().scene.children.some((q) => (q.name || '').startsWith('interior:'))));
await t.done();
