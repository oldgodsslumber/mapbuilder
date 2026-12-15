// The Northwest's ferry dock (PACIFIC_NORTHWEST_PLAN.md signature transport): the ferry terminal
// type (type.waterfront + type.ferry) comes up only on a lot that runs down to the water, and its
// yard runs a 14 m car slip out past the shore with timber dolphins at its mouth and a double-ended
// ferry in it (furniture.js, view3d yardProp 'ferry' and 'dolphin'); none on a dry lot; an older
// map with the pack gets the type.
import { boot } from './harness.mjs';
const t = await boot('pnw-ferry');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// an industrial waterfront street with a harbour behind its north side, and a dry street inland
await W(() => {
  const w = MB.doc.newWorld('pnw-ferry');
  w.meta.baseBiome = 'pacific-northwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'collector-road');
    MB.roads.addRoad({ kind: 'free', x: -300, y: -400 }, { kind: 'free', x: 300, y: -400 }, null, 'collector-road');
    MB.doc.add('water', { id: 'harbor', kind: 'harbor', polygon: [[-700, 62], [700, 62], [700, 700], [-700, 700]] });
  });
  // the Northwest's industrial medium down to the ferry terminal and the plain warehouse (for the
  // dry lots), so the test does not hang on the dice
  const isIt = (f) => f.biome === 'pacific-northwest' && f.use === 'industrial' && f.density === 'medium';
  MB.doc.transact('types', () => {
    for (const ty of MB.doc.list('styleLibrary.buildingTypes')) if (ty.id !== 'pnw-ferry-terminal' && ty.id !== 'warehouse' && (ty.fills || []).some(isIt)) MB.doc.update('styleLibrary.buildingTypes', ty.id, { fills: ty.fills.filter((f) => !isIt(f)) });
  });
  const T = MB.doc.list('styleLibrary.buildingTypes').find((x) => x.id === 'pnw-ferry-terminal');
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'medium', { biome: 'pacific-northwest' });
  });
  return !!T;
});
await sleep(3500);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const ft = bs.filter((b) => b.buildingType === 'pnw-ferry-terminal');
  const wet = ft.filter((b) => MB.buildings.waterBehind(MB.doc.get('lots', b.lot)));
  const slips = ft.map((b) => MB.furniture.yard(b)).filter((y) => y && y.pier);
  const ferries = slips.filter((y) => y.props.some((p) => p.t === 'ferry')).length;
  const dolphins = slips.reduce((a, y) => a + y.props.filter((p) => p.t === 'dolphin').length, 0);
  const s0 = slips[0], pw = s0 ? Math.round(s0.pier.u1 - s0.pier.u0) : 0;
  const fb = ft.find((b) => { const y = MB.furniture.yard(b); return y && y.props.some((p) => p.t === 'ferry'); });
  let shotAt = null;
  if (fb) { const y = MB.furniture.yard(fb), f = y.props.find((p) => p.t === 'ferry'); shotAt = y.world(f.u, f.v); }
  return { n: bs.length, ft: ft.length, dry: ft.length - wet.length, slips: slips.length, ferries, dolphins, pw, shotAt };
});
console.log(JSON.stringify(got));
check('ferry terminals only where the lot runs down to the water', got.ft >= 1 && got.dry === 0, got);
check('each has a 14 m slip with dolphins and a ferry in it', got.slips === got.ft && got.pw === 14 && got.ferries >= 1 && got.dolphins === got.slips * 4, got);
await W(() => MB.view3d.setMode('full'));
await settle();
const fs = await W(() => Object.assign({}, MB.view3d.ferryStats));
check('the ferry and dolphins are drawn', fs.ferries >= 1 && fs.dolphins >= 4, fs);
if (got.shotAt) {
  await W((p) => MB.view3d.setCamera({ x: p[0], y: p[1] - 20, z: 4, yaw: 215, pitch: -18, dist: 85 }), got.shotAt);
  await settle();
  await shot('pnw-ferry.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => t.id !== 'pnw-ferry-terminal');
  return MB.doc.migrate(w).styleLibrary.buildingTypes.some((t) => t.id === 'pnw-ferry-terminal' && t.ferry);
});
check('an older map with the pack gets the ferry terminal', mig, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
