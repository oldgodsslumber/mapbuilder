// The Gulf's signature transport (SOUTHERN_GULF_PLAN.md): a road across a lake more than 300 m in
// a Gulf or New Orleans pack is built as a causeway (bridge style 'causeway', levels.js autoStyle:
// a low concrete trestle on pile bents every 25 m); the ferry landing (type.ferry 'gulf') comes up
// only on lots that run down to the water, with a smaller open-decked ferry in its slip; an older
// map with the pack gets the type.
import { boot } from './harness.mjs';
const t = await boot('gulf-causeway');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('gulf-causeway');
  w.meta.baseBiome = 'southern-gulf';
  MB.doc.load(w);
  // the Gulf's industrial medium down to the ferry landing and the plain warehouse (for the dry
  // lots), so the test does not hang on the dice
  const isIt = (f) => f.biome === 'southern-gulf' && f.use === 'industrial' && f.density === 'medium';
  MB.doc.transact('types', () => {
    for (const ty of MB.doc.list('styleLibrary.buildingTypes')) if (ty.id !== 'sgf-ferry-landing' && ty.id !== 'warehouse' && (ty.fills || []).some(isIt)) MB.doc.update('styleLibrary.buildingTypes', ty.id, { fills: ty.fills.filter((f) => !isIt(f)) });
  });
  const Tn = MB.terrain;
  Tn.ensure();
  // a lake north of the waterfront street, 4 m deep
  Tn.ramp(-200, 350, 500, 350, 300, -4, -4);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'collector-road');
    // the causeway: straight across the lake
    MB.roads.addRoad({ kind: 'free', x: 450, y: -30 }, { kind: 'free', x: 450, y: 760 }, null, 'collector-road');
  });
  const seg = MB.doc.list('roads.segments').find((s) => Math.abs(MB.roads.geo(s).poly[0][1]) < 1);
  MB.doc.transact('zones', () => { for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'industrial', 'medium', { biome: 'southern-gulf' }); });
});
await sleep(4000);
const got = await W(() => {
  const cw = MB.doc.list('roads.segments').find((s) => Math.abs(MB.roads.geo(s).poly[0][0] - 450) < 1);
  const runs = MB.levels.bridgeRuns(cw, MB.roads), longest = runs.sort((p, q) => q.s1 - q.s0 - (p.s1 - p.s0))[0];
  const style = longest ? MB.levels.bridgeOf(cw, longest, MB.roads).style : null;
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const fl = bs.filter((b) => b.buildingType === 'sgf-ferry-landing');
  const dry = fl.filter((b) => !MB.buildings.waterBehind(MB.doc.get('lots', b.lot))).length;
  const ys = fl.map((b) => MB.furniture.yard(b)).filter((y) => y && y.pier);
  const ferries = ys.filter((y) => y.props.some((p) => p.t === 'ferry' && p.style === 'gulf')).length;
  const f0 = ys.find((y) => y.props.some((p) => p.t === 'ferry'));
  const fp = f0 ? f0.props.find((p) => p.t === 'ferry') : null;
  return { span: longest ? Math.round(longest.s1 - longest.s0) : 0, style, fl: fl.length, dry, slips: ys.length, ferries, len: fp ? fp.len : 0, at: f0 ? f0.world(fp.u, fp.v) : null };
});
console.log(JSON.stringify(got));
check('the long crossing is a causeway', got.span > 300 && got.style === 'causeway', got);
check('ferry landings only on lots down to the water, a Gulf ferry in each slip', got.fl >= 1 && got.dry === 0 && got.ferries >= 1 && got.len === 42, got);
await W(() => MB.view3d.setMode('full'));
await settle();
const st = await W(() => ({ bents: MB.view3d.causewayBents || 0, gulf: (MB.view3d.ferryStats || {}).gulf || 0 }));
check('the causeway\'s pile bents and the Gulf ferry are drawn', st.bents >= 12 && st.gulf >= 1, st);
await W(() => MB.view3d.setCamera({ x: 450, y: 300, z: 0, yaw: 235, pitch: -14, dist: 110 }));
await settle();
await shot('gulf-causeway.png');
if (got.at) {
  await W((p) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 3, yaw: 210, pitch: -20, dist: 60 }), got.at);
  await settle();
  await shot('gulf-ferry.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => t.id !== 'sgf-ferry-landing');
  return MB.doc.migrate(w).styleLibrary.buildingTypes.some((t) => t.id === 'sgf-ferry-landing' && t.ferry === 'gulf');
});
check('an older map with the pack gets the ferry landing', mig, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
