// The Gulf's shrimp-boat harbour (SOUTHERN_GULF_PLAN.md landmarks): the shrimp dock type
// (type.waterfront + type.shrimp) comes up only on a lot that runs down to the water; its yard runs
// a wide dock out past the shore with shrimp trawlers tied up along it where it stands in water,
// bows out (furniture.js); the trawlers are drawn with a wheelhouse, a mast and outrigger booms
// raised in a V with net bags (view3d yardProp 'boat', style 'trawler'); an older map with the
// pack gets the type.
import { boot } from './harness.mjs';
const t = await boot('gulf-shrimp-dock');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a waterfront street with a bayou harbour behind its north side
await W(() => {
  const w = MB.doc.newWorld('gulf-shrimp-dock');
  w.meta.baseBiome = 'southern-gulf';
  MB.doc.load(w);
  // only the shrimp dock fills the Gulf's light industry here, so the test does not hang on the dice
  MB.doc.transact('types', () => {
    for (const ty of MB.doc.list('styleLibrary.buildingTypes')) {
      if (ty.id === 'sgf-shrimp-dock' || !(ty.fills || []).some((f) => f.biome === 'southern-gulf' && f.use === 'industrial' && f.density === 'low')) continue;
      MB.doc.update('styleLibrary.buildingTypes', ty.id, { fills: ty.fills.filter((f) => !(f.biome === 'southern-gulf' && f.use === 'industrial' && f.density === 'low')) });
    }
  });
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -260, y: 0 }, { kind: 'free', x: 260, y: 0 }, null, 'collector-road');
    MB.doc.add('water', { id: 'bayou', kind: 'harbor', polygon: [[-700, 52], [700, 52], [700, 700], [-700, 700]] });
  });
});
// the waterfront side only (nothing else may fill these zones, so a dry lot would take a dock too)
for (const side of [1, -1]) {
  await W((side) => MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) MB.zones.setZone(s.id, side, 'industrial', 'low', { biome: 'southern-gulf' }); }), side);
  await sleep(3500);
  const wet = await W(() => MB.doc.list('lots').some((l) => MB.buildings.waterBehind(l)));
  if (wet) break;
  await W((side) => MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const z of MB.zones.runsOn(s.id, side)) MB.doc.remove('zones', z.id); }), side);
  await sleep(1500);
}
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const sd = bs.filter((b) => b.buildingType === 'sgf-shrimp-dock');
  const dry = sd.filter((b) => !MB.buildings.waterBehind(MB.doc.get('lots', b.lot)));
  const docks = sd.map((b) => MB.furniture.yard(b)).filter((y) => y && y.pier);
  const boats = docks.flatMap((y) => y.props.filter((p) => p.t === 'boat' && p.style === 'trawler').map((p) => ({ p, y })));
  // every trawler afloat: its middle and both ends over water
  const afloat = boats.every(({ p, y }) => [-0.45, 0, 0.45].every((k) => MB.buildings.wetAt(...y.world(p.u, p.v + p.len * k))));
  // and clear of the dock (alongside, not on it)
  const alongside = boats.every(({ p, y }) => p.u - p.w / 2 >= y.pier.u1 - 0.01 || p.u + p.w / 2 <= y.pier.u0 + 0.01);
  const d0 = docks[0], pw = d0 ? Math.round(d0.pier.u1 - d0.pier.u0) : 0;
  const best = docks.slice().sort((a, b) => b.props.filter((p) => p.style === 'trawler').length - a.props.filter((p) => p.style === 'trawler').length)[0];
  return { n: bs.length, sd: sd.length, dry: dry.length, docks: docks.length, boats: boats.length, afloat, alongside, pw, shotAt: best ? best.world((best.pier.u0 + best.pier.u1) / 2, best.pier.v1 - 12) : null };
});
console.log(JSON.stringify(got));
check('shrimp docks only where the lot runs down to the water', got.sd >= 1 && got.dry === 0, got);
check('each has an 8 m dock with trawlers tied up alongside, afloat', got.docks === got.sd && got.pw === 8 && got.boats >= got.docks && got.afloat && got.alongside, got);
await W(() => MB.view3d.setMode('full'));
await settle();
const fs = await W(() => Object.assign({}, MB.view3d.ferryStats));
check('the trawlers are drawn', fs.trawlers >= got.boats, fs);
if (got.shotAt) {
  await W((p) => MB.view3d.setCamera({ x: p[0], y: p[1], z: 4, yaw: 230, pitch: -16, dist: 60 }), got.shotAt);
  await settle();
  await shot('gulf-shrimp-dock.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => t.id !== 'sgf-shrimp-dock');
  return MB.doc.migrate(w).styleLibrary.buildingTypes.some((t) => t.id === 'sgf-shrimp-dock' && t.shrimp);
});
check('an older map with the pack gets the shrimp dock', mig, mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
