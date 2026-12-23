// A row of shops' doorways (js/interiors.js I.fromBuilding, I.plan, I.fitDoors): the room's front door
// exactly where the building's is, clear of the walls between the shops, hinged on the side nearer a
// wall so it never opens across the way in; the back door, when the room has one that opens, the
// building's own. The same for a room saved before (js/room-bake.js) with its doorways a step off.
import { boot } from './harness.mjs';
const t = await boot('row-doors'); const { page, open, check } = t; const W = (f, a) => page.evaluate(f, a); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { MB.roomBake.enabled = false; const w = MB.doc.newWorld('y'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('m', () => { for (const y of [0, 90]) MB.roads.addRoad({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, 'residential'); });
  MB.doc.transact('z', () => { const d = ['low', 'medium']; MB.doc.list('roads.segments').forEach((s, i) => { for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', d[i % 2], { biome: 'northeast-colonial' }); }); }); });
await W(() => MB.view3d.setMode('full')); for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const r = await W(async () => {
  await MB.interiorsLive.load(); const I = MB.interiors, out = { shops: 0, front: [], wall: [], swing: [], back: [], backs: 0, own: 0, old: [], probs: [], lost: [] };
  const off = (p, at, key, list) => { const f = p.doors.find((d) => d.wall === 'front'), m = I.toMap(at.frame, f.x, 0, 0), c = at.cuts[0], d = Math.hypot(m[0] - c.cx, m[1] - c.cy); if (d > 0.35) list.push(key + ' ' + d.toFixed(2)); const along = Math.abs((m[0] - c.cx) * at.frame.u[0] + (m[1] - c.cy) * at.frame.u[1]); if (along > 0.01) list.push(key + ' along ' + along.toFixed(2)); };
  for (const b of MB.doc.list('buildings')) {
    const sh = b.resolved.shops; if (!b.interior || !sh || sh.length < 2) continue; const g = MB.view3d.openingsOf(b);
    for (let u = 0; u < sh.length; u++) {
      const at = I.fromBuilding(b, g.wins, b.resolved.floorHeight || 3.6, u), key = b.id + '/' + u + ' ' + sh[u].trade; if (!at) continue;
      const p = I.plan(at.room), f = p.doors.find((d) => d.wall === 'front'), k = p.doors.find((d) => d.wall === 'back'); out.shops++;
      off(p, at, key, out.front);
      if (f.x - f.w / 2 < 0.05 || f.x + f.w / 2 > p.room.W - 0.05) out.wall.push(key);
      const leaf = I.shell(p).doors[p.doors.indexOf(f)].leaves; if (leaf.length === 1 && leaf[0].kind === 'swing' && (leaf[0].x0 > p.room.W / 2) !== (f.x > p.room.W / 2)) out.swing.push(key);
      if (k) { out.backs++; if (k.kind === 'back' && at.room.backAt != null && Math.abs(k.x - at.room.backAt) < 0.051) out.own++; }
      for (const q of p.pieces) if (q.zone && !p.rooms[q.zone]) out.lost.push(key + ' ' + q.role + ' ' + q.zone);
      const pr = I.problems(p); if (pr.length) out.probs.push(key + ': ' + pr.slice(0, 2).join('; '));
      // (saved before: the doorway where it used to be)
      const q = Object.assign({}, p, { doors: p.doors.map((d) => Object.assign({}, d)), windows: p.windows.map((w) => Object.assign({}, w)) }), qf = q.doors.find((d) => d.wall === 'front'); qf.x += qf.x > p.room.W / 2 ? -0.3 : 0.3; qf.at = [qf.x, 0];
      I.fitDoors(q, at.room); off(q, at, key, out.old);
    }
  }
  return out; });
console.log(JSON.stringify(Object.assign({}, r, { probs: r.probs.length })));
for (const x of r.probs.slice(0, 60)) console.log('  ' + x);
check('shops enough to tell', r.shops > 60, r.shops);
check('every shop\'s doorway is in line with the building\'s', !r.front.length, r.front.slice(0, 5));
check('no front door runs into the wall between two shops', !r.wall.length, r.wall.slice(0, 5));
check('a front door hangs on the side nearer a wall', !r.swing.length, r.swing.slice(0, 5));
check('most back doors are the building\'s own', r.own > r.backs * 0.6, [r.own, r.backs]);
check('every piece stands in a room the plan has', !r.lost.length, r.lost.slice(0, 5));
check('a room saved with its doorway a step off is brought into line', !r.old.length, r.old.slice(0, 5));
await t.done();
