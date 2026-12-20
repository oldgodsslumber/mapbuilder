// Drive-throughs (DRIVE_THRU_PLAN.md): which pad businesses get one is rolled once on the building's
// seed (B.drives: food always, a bank or a pharmacy most often in a low zone, less in medium and high);
// the lane and its window are identical on every load; the window stands where the shared plan
// (K.drivePlan) puts it.
import { boot } from './harness.mjs';
const t = await boot('drive-thru');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// the roll: the same every time for one building, at the odds for its kind (no lot: a low zone)
const roll = await W(() => {
  const B = MB.buildings, o = {};
  for (const kind of ['fastfood', 'donut', 'bank', 'pharmacy', 'shop']) {
    let yes = 0, same = true;
    for (let s = 1; s <= 600; s++) {
      const b = { id: 'x' + s, seed: s * 7919, buildingType: 'nope', lot: 'none' }, a = B.drives(b, kind);
      if (a !== B.drives(b, kind)) same = false;
      if (a) yes++;
    }
    o[kind] = { share: yes / 600, same };
  }
  return o;
});
console.log('roll', JSON.stringify(roll));
check('the roll is the same every time', Object.values(roll).every((r) => r.same), roll);
check('fast food and a donut shop always have one, a plain shop never', roll.fastfood.share === 1 && roll.donut.share === 1 && roll.shop.share === 0, roll);
check('a bank or a pharmacy in a low zone mostly has one (75-93%)', ['bank', 'pharmacy'].every((k) => roll[k].share > 0.75 && roll[k].share < 0.93), roll);

// a suburban strip: the pads' lanes, then the same map loaded again
await W(() => {
  const w = MB.doc.newWorld('drive-thru');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: 400, y: 0 }, null, 'collector-road');
    MB.roads.addRoad({ kind: 'free', x: -400, y: -200 }, { kind: 'free', x: 400, y: -200 }, null, 'collector-road');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'commercial', 'low', { biome: 'suburban-midwest' });
  });
});
await sleep(5000);
const lanes = () => W(() => {
  const B = MB.buildings, K = MB.interiorKinds, o = [];
  for (const b of MB.doc.list('buildings')) {
    const kind = B.character(B.type(b.buildingType) || {});
    if (!K.DRIVE_KINDS.includes(kind) || !b.resolved) continue;
    const y = MB.furniture.pad(b);
    if (!y) continue;
    o.push({ id: b.id, kind, lane: y.lane ? [y.lane.side, +y.lane.u.toFixed(3), +y.lane.v0.toFixed(3), +y.lane.v1.toFixed(3)] : null, win: y.window ? [+y.window.u.toFixed(3), +y.window.v.toFixed(3)] : null });
  }
  return o;
});
const a = await lanes();
console.log('pads', a.length, JSON.stringify(a.reduce((m, p) => ((m[p.kind + (p.lane ? '+lane' : '')] = (m[p.kind + (p.lane ? '+lane' : '')] || 0) + 1), m), {})));
await W(() => MB.doc.load(JSON.parse(JSON.stringify(MB.doc.save ? MB.doc.save() : MB.doc.world))));
await sleep(5000);
const b2 = await lanes();
const key = (l) => JSON.stringify(l.slice().sort((p, q) => (p.id < q.id ? -1 : 1)));
check('the strip has drive-through pads to look at', a.length >= 2 && a.some((p) => p.lane), a.length);
check('every lane and window is identical on a second load', key(a) === key(b2), { a: a.length, b: b2.length });

await t.done();
