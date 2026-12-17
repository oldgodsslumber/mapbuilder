// The snow shed (RURAL_JAPAN_PACKS_PLAN.md, Snow Country; road type `jp-snowshed`, view3d
// snowShedRoof): a mountain road under a concrete roof on columns, a wall on the hill side, open to
// the valley, through a bend; no wooden poles or arrow poles under it; nothing clashes; an older
// map gets the road type (101 -> 102). Shots rj-snowshed-*.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-snowshed');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const setup = await W(() => {
  const w = MB.doc.newWorld('snowshed');
  w.meta.baseBiome = 'rj-snow';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    // (one road, each piece starting from the node the last one ended at, as drawing it does)
    const at = (x, y) => { const n = MB.doc.list('roads.nodes').find((q) => Math.hypot(q.x - x, q.y - y) < 0.01); return n ? { kind: 'node', id: n.id, x, y } : { kind: 'free', x, y }; };
    R.addRoad(at(-200, 0), at(-40, 0), null, 'jp-street');
    R.addRoad(at(-40, 0), at(80, 0), null, 'jp-snowshed');
    R.addRoad(at(80, 0), at(160, 70), null, 'jp-snowshed');
    R.addRoad(at(160, 70), at(260, 90), null, 'jp-street');
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => { for (const s of segs) if (MB.roads.type(s).id === 'jp-street') for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'low', { biome: 'rj-snow' }); });
  const shed = segs.filter((s) => MB.roads.type(s).snowShed);
  return { sheds: shed.length, poles: shed.reduce((a, s) => a + MB.furniture.polesOn(s).length + (MB.furniture.arrowPolesOn ? MB.furniture.arrowPolesOn(s).length : 0), 0), streetPoles: segs.filter((s) => !MB.roads.type(s).snowShed).reduce((a, s) => a + MB.furniture.polesOn(s).length, 0) };
});
console.log('setup', JSON.stringify(setup));
check('two snow-shed segments, no poles under them (the streets either side keep theirs)', setup.sheds === 2 && setup.poles === 0 && setup.streetPoles > 0, setup);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(11));
await settle();
const st = await W(() => MB.view3d.stats.snowSheds || 0);
// two sheds joined at a node keep the hill wall on the same side (decided for the run as a whole)
const hills = await W(() => {
  const R = MB.roads, sh = MB.doc.list('roads.segments').filter((s) => R.type(s).snowShed), out = [];
  for (const a of sh) for (const b of sh) {
    if (a.id >= b.id) continue;
    const node = [a.from, a.to].find((n) => n === b.from || n === b.to);
    if (!node) continue;
    const same = (a.to === node) !== (b.to === node), ha = MB.view3d.shedHill(a), hb = MB.view3d.shedHill(b);
    out.push({ ok: same ? ha === hb : ha === -hb, ha, hb, same });
  }
  return out;
});
check('sheds joined end to end keep their hill wall on the same side', hills.length > 0 && hills.every((h) => h.ok), hills);
check('the 3D view builds the sheds', st >= 2, st);
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
for (const [name, x, y, d, yaw, pitch] of [['rj-snowshed-out', 20, 0, 55, 25, -14], ['rj-snowshed-bend', 82, 4, 48, 210, -32], ['rj-snowshed-in', -30, 0, 12, 270, -4]]) {
  await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [x, y, d, yaw, pitch]);
  await settle();
  await shot(name + '.png');
}
// close up (close-city.js shedbay): the columns' chamfers, guard bands and number plates, the hill
// wall's board-form lines and weep holes, the lamps' guards
await W(() => MB.closeup.toggle(true));
for (const [name, x, y, d, yaw, pitch, up] of [['rj-snowshed-close', 10, 0, 7, 250, -4, 1.4], ['rj-snowshed-column', 10, -5, 5, 200, -2, 1]]) {
  await W(([x, y, d, yaw, pitch, up]) => { MB.view3d.lookAt(x, y, d, yaw, pitch); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + up })); }, [x, y, d, yaw, pitch, up]);
  await settle();
  await shot(name + '.png');
}
const cs = await W(() => Object.assign({}, MB.closeCity.stats));
check('the close level details the snow shed\'s bays', (cs.shedbay || 0) >= 3, cs);
await W(() => MB.closeup.toggle(false));
// a snow shed over the railway (a rail segment's snowShed): the local line below the road, under
// the same concrete roof, high enough for the train
await W(() => MB.doc.transact('rail', () => {
  MB.rail.addPath({ kind: 'free', x: -200, y: -60 }, { kind: 'free', x: 200, y: -60 }, null, { railType: 'commuter', grade: 'surface', line: null });
  for (const s of MB.doc.list('rail.segments')) MB.doc.update('rail.segments', s.id, { snowShed: true });
}));
await settle();
const rs = await W(() => ({ sheds: MB.view3d.stats.railSnowSheds || 0, segs: MB.doc.list('rail.segments').filter((s) => s.snowShed).length }));
check('the railway runs under a snow shed of its own', rs.segs >= 1 && rs.sheds >= 1, rs);
await W(() => MB.view3d.lookAt(0, -60, 45, 30, -14));
await settle();
await shot('rj-snowshed-rail.png');
const ra = await clashAudit(page);
check('nothing drawn passes through anything else with the railway shed', clashOk(ra), clashBad(ra));
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 101;
  w.styleLibrary.roadTypes = w.styleLibrary.roadTypes.filter((x) => x.id !== 'jp-snowshed');
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { version: m.version, has: m.styleLibrary.roadTypes.some((x) => x.id === 'jp-snowshed' && x.snowShed) };
});
check('an older map gets the snow shed road type', mig.version >= 102 && mig.has, mig);
await t.done();
