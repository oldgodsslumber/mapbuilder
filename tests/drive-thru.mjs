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

// a suburban strip (one side of each road coastal New England's, for its donut shops): the pads' lanes, then the same map loaded again
await W(() => {
  const w = MB.doc.newWorld('drive-thru');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: 400, y: 0 }, null, 'collector-road');
    MB.roads.addRoad({ kind: 'free', x: -400, y: -200 }, { kind: 'free', x: 400, y: -200 }, null, 'collector-road');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'commercial', 'low', { biome: sd > 0 ? 'suburban-midwest' : 'coastal-new-england' });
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

// inside = outside: a pharmacy, a bank, a donut shop or fast food with a lane has its window's unit inside, on that wall at
// the window (within 0.35 m: the wall's thickness), and none without a lane; a bank a tube terminal
// per remote lane
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await W(() => MB.view3d.setMode('full'));
for (const x of [-300, -150, 0, 150, 300]) for (const y of [0, -200]) { await W(([x, y]) => MB.view3d.lookAt(x, y, 140, 0, -60), [x, y]); await settle(); }
await W(() => MB.interiorsLive.load());
const inside = await W(() => {
  const B = MB.buildings, I = MB.interiors, o = [];
  for (const b of MB.doc.list('buildings')) {
    const kind = B.character(B.type(b.buildingType) || {});
    if (!['pharmacy', 'bank', 'donut', 'fastfood'].includes(kind) || !b.resolved) continue;
    const y = MB.furniture.pad(b), wins = MB.view3d.buildingWins(b.id);
    const at = wins && wins.length ? I.fromBuilding(b, wins, b.resolved.floorHeight || 3.6) : null;
    if (!at) { o.push({ id: b.id, kind, lane: !!(y && y.lane), room: false }); continue; }
    const plan = I.plan(at.room), u = plan.pieces.find((p) => p.role === (kind === 'bank' ? 'drive-up window' : kind === 'pharmacy' ? 'pickup window' : 'drive-through window'));
    // (a bank: a tube terminal inside for each remote lane outside, the lanes past the window's less
    // the drive-up ATM's)
    const tubes = plan.pieces.filter((p) => p.role === 'tube terminal').length, want = y && y.lane ? Math.max(0, (y.lane.n || 1) - 1 - (y.lane.atm ? 1 : 0)) : 0;
    let d = null;
    if (u && y && y.window) {
      const wx = u.rect[0] < 0.1 ? 0 : at.room.W, m = I.toMap(at.frame, wx, (u.rect[1] + u.rect[3]) / 2, 0), w = y.world(y.window.u, y.window.v);
      d = +Math.hypot(m[0] - w[0], m[1] - w[1]).toFixed(3);
    }
    o.push({ id: b.id, kind, lane: !!(y && y.lane), lanes: y && y.lane ? y.lane.n || 1 : 0, room: true, unit: !!u, d, tubes, want, probs: I.problems(plan).slice(0, 2) });
  }
  return o;
});
console.log('drive-through rooms', JSON.stringify(inside));
for (const [kind, what, unit] of [['pharmacy', 'pharmacies', 'pickup window'], ['bank', 'banks', 'drive-up window'], ['donut', 'donut shops', 'drive-through station'], ['fastfood', 'fast-food places', 'drive-through station']]) {
  const rooms = inside.filter((q) => q.room && q.kind === kind);
  check(`${what} on the strip build their rooms`, rooms.length >= 2, inside.filter((q) => q.kind === kind));
  check(`a ${kind} with a lane has its ${unit} inside, at the outside window (0.35 m)`, rooms.filter((q) => q.lane).every((q) => q.unit && q.d != null && q.d <= 0.35), rooms);
  check(`a ${kind} without a lane has no ${unit} inside`, rooms.filter((q) => !q.lane).every((q) => !q.unit), rooms);
  check(`the ${what} lay out clean`, rooms.every((q) => !q.probs.length), rooms.filter((q) => q.probs.length));
}
const banks = inside.filter((q) => q.room && q.kind === 'bank' && q.lane);
check('a bank has a tube terminal inside for each remote lane outside', banks.every((q) => q.tubes === q.want), banks);
check('the banks on the strip have more than one lane among them', banks.some((q) => q.lanes > 1), banks.map((q) => q.lanes));

await t.done();
