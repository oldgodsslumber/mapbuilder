// The second round of regional-pack items (US_PACK_DETAIL_AUDIT.md, GUIDE_7_8_AUDIT.md): storm
// doors on Midwestern and farm front doors; lamp posts carrying the mailbox at some Midwestern
// kerbs; Jackson's snow hoods over doors and the village's ski racks; New England fingerposts at
// village crossroads; slippers at Honolulu doors and concrete post-and-pier blocks; bike racks on
// the Northwest's and the downtowns' walks; the farm town's flashing beacon on a span wire;
// Northeast Colonial's gas lamps and brick walks and the downtown's cobra heads (migration 91 -> 92).
// Every pack's facades pass the facade audit with the new parts on them.
import { boot } from './harness.mjs';
import { facadeAudit } from './lib-clash.mjs';
const t = await boot('pack-items-2');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => MB.view3d.setMode('full'));

// a street of a pack, zoned both sides; cross: a second street across it at x 150
const lay = (pack, zone, roadType, cross) => W(([pack, zone, roadType, cross]) => {
  Math.random = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const w = MB.doc.newWorld('items ' + pack); w.meta.baseBiome = pack; MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: 0, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, roadType || 'residential-street');
    if (cross) MB.roads.addRoad({ kind: 'free', x: 150, y: -150 }, { kind: 'free', x: 150, y: 150 }, null, 'residential-street');
  });
  const [u, d] = zone.split('/');
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, u, d, { biome: pack }); });
}, [pack, zone, roadType, cross]);
const props = (k) => W((k) => MB.doc.list('roads.segments').flatMap((s) => MB.furniture.streetPropsOn(s).filter((o) => o.k === k)), k);
const doors = () => W(() => {
  const out = { doors: 0, storm: 0, hoods: 0, hoodTypes: {} };
  for (const b of MB.doc.list('buildings')) {
    const f = MB.view3d.facadeOf(b);
    if (!f) continue;
    const ds = f.wins.filter((w) => { const r = w.role != null ? w.role : w.solid ? 2.2 : 1; return r >= 1.95 && r <= 2.45 && w.w < 1.8; });
    const low = Math.min(...ds.map((w) => w.z - w.h / 2));
    for (const w of ds) if (w.z - w.h / 2 < low + 0.4) { out.doors++; if (w.storm) out.storm++; }
    const h = f.parts.filter((p) => p.kind === 'hood' && p.hw === 0.05).length;
    if (h) { out.hoods += h; out.hoodTypes[b.buildingType] = (out.hoodTypes[b.buildingType] || 0) + h; }
  }
  return out;
});
const audit = async (name) => {
  const a = await facadeAudit(page);
  check(name + ': facades pass the facade audit', a.facades > 0 && !a.windowCut.length && !a.partOnOpening.length && !a.partThroughRoof.length, { facades: a.facades, cut: a.windowCut.slice(0, 3), on: a.partOnOpening.slice(0, 3), roof: a.partThroughRoof.slice(0, 3) });
};

// ---- the Midwest: storm doors, lamp-post mailboxes ----
await lay('suburban-midwest', 'residential/low');
await sleep(2500);
const mw = await doors();
check('storm doors on most Midwestern front doors (not the back doors)', mw.doors > 5 && mw.storm / mw.doors > 0.2 && mw.storm < mw.doors, mw);
const pb = await props('postbox');
check('some Midwestern kerbside mailboxes ride a lamp post', pb.some((o) => o.style === 'lamp') && pb.some((o) => o.style !== 'lamp'), pb.map((o) => o.style));
await audit('suburban-midwest');
await lay('pacific-northwest', 'residential/low');
await sleep(2500);
check('no storm doors outside the Midwest and the farms', (await doors()).storm === 0);
check('no lamp-post mailboxes outside the Midwest', !(await props('postbox')).some((o) => o.style === 'lamp'));

// ---- Jackson: hoods over doors, ski racks in the village ----
for (const pk of ['jh-town', 'jh-valley']) {
  await lay(pk, 'residential/low');
  await sleep(2500);
  const d = await doors();
  check(pk + ': snow hoods over some house doors', d.hoods > 0, d);
  await audit(pk);
}
await lay('jh-village', 'commercial/medium', 'collector-road');
await sleep(2500);
const ski = await props('skirack');
check('ski racks on the village walks', ski.length > 0, ski.length);
await lay('jh-town', 'commercial/medium', 'collector-road');
await sleep(2500);
check('ski racks only in the village', (await props('skirack')).length === 0);

// ---- New England: fingerposts ----
for (const pk of ['coastal-new-england', 'northeast-colonial']) {
  await lay(pk, 'residential/low', null, true);
  await sleep(2500);
  const f = await W(() => MB.furniture.cornerProps().all.filter((o) => o.k === 'finger'));
  check(pk + ': a fingerpost at the village crossroads, a board down each street', f.length === 1 && f[0].boards.length === 4 && f[0].boards.every((bd) => /^[A-Z]+$/.test(bd.name) && bd.mi > 0), f.map((o) => o.boards));
}
await lay('suburban-midwest', 'residential/low', null, true);
await sleep(2500);
check('no fingerposts outside New England', (await W(() => MB.furniture.cornerProps().all.filter((o) => o.k === 'finger').length)) === 0);

// ---- Honolulu: slippers by the door ----
await lay('hnl-neighborhoods', 'residential/low');
await sleep(2500);
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const slip = await W(() => MB.view3d.closeHost().cityNear(150, 0, 400).filter((o) => o.k === 'slippers'));
check('slippers outside Honolulu front doors', slip.length > 2 && slip.every((o) => o.pairs >= 2 && o.pairs <= 4), slip.length);
await audit('hnl-neighborhoods');

// ---- bike racks ----
for (const pk of ['pacific-northwest', 'dense-downtown']) {
  await lay(pk, 'commercial/medium', 'collector-road');
  await sleep(2500);
  const br = await props('bikerack');
  check(pk + ': bike racks on the shopping walks', br.length > 0 && br.every((o) => o.n >= 2 && o.n <= 4), br.length);
}

// ---- planters on the downtown walks ----
for (const [pk, zone, style] of [['dense-downtown', 'commercial/high', 'trough'], ['dc-downtown', 'commercial/high', 'bowl'], ['dc-federal', 'office/high', 'security'], ['pacific-northwest', 'commercial/medium', null]]) {
  await lay(pk, zone, 'avenue');
  await sleep(2500);
  const pl = await props('planter');
  if (style) check(pk + ': ' + style + ' planters on the wide walks', pl.length > 0 && pl.every((o) => o.style === style), pl.map((o) => o.style));
  else check(pk + ': no planters', pl.length === 0, pl.length);
}

// ---- DC federal: bronze doors up stone steps ----
await lay('dc-federal', 'office/medium', 'avenue');
await sleep(2500);
const fed = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'dcf-agency-building').map((b) => { const f = MB.view3d.facadeOf(b); const d = f.wins.filter((w) => w.bronze); return { bronze: d.length, big: d.filter((w) => w.h > 3).length, lift: MB.view3d.foundLift(b), hood: f.parts.filter((p) => p.kind === 'hood').length }; }));
check('dc-federal: the agency buildings have bronze doors (most of them the tall pair, in a hooded surround) on a raised base', fed.length > 0 && fed.every((o) => o.bronze >= 1 && o.lift >= 1) && fed.some((o) => o.big && o.hood), fed);

// ---- the grain elevator's bins and the feed store's front ----
await lay('rural-farmland', 'industrial/medium', 'collector-road');
await sleep(2500);
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const elev = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'rfl-grain-elevator').map((b) => { const r = b.resolved; return r.elevator ? [r.elevator.bins.length, (r.sections || []).some((s) => s.id === 'elev-head' && s.z >= 18)] : null; }));
check('rural-farmland: the grain elevators are rows of round bins under a headhouse', elev.length > 0 && elev.every((e) => e && e[0] >= 2 && e[1]), elev);
const feed = await W(() => MB.view3d.closeHost().cityNear(150, 0, 400).filter((o) => o.k === 'feedfront'));
const mills = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'rfl-feed-mill').length);
check('rural-farmland: feed sacks on pallets by the feed mills\' doors', mills === 0 || (feed.length > 0 && feed.every((o) => o.pallets >= 1 && o.pallets <= 2)), { mills, feed: feed.length, pallets: feed.map((o) => o.pallets) });
await audit('rural-farmland');

// ---- misting lines under the desert's shop canopies ----
for (const [pk, want] of [['desert-southwest', true], ['suburban-midwest', false]]) {
  await lay(pk, 'commercial/low', 'collector-road'); // (low: the strip centers whose canopies carry the lines)
  await sleep(2500);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  const mist = await W(() => MB.view3d.closeHost().cityNear(150, 0, 400).filter((o) => o.k === 'misting'));
  check(pk + (want ? ': misting lines under the shop canopies' : ': no misting lines'), want ? mist.length > 0 && mist.every((o) => o.L > 5 && o.g < o.z) : mist.length === 0, mist.length);
}

// ---- the farm town's beacon ----
await lay('rural-farmland', 'commercial/medium', 'collector-road', true);
await sleep(2500);
const bc = await W(() => MB.furniture.cornerProps().all.filter((o) => o.beacon));
check('a flashing beacon on a span wire over the farm town\'s crossroads', bc.length === 1 && bc[0].heads.length === 1, bc.length);
const stops = await W(() => MB.furniture.cornerProps().all.filter((o) => o.k === 'stop').length);
check('the stop signs still stand under it', stops > 0, stops);

// ---- lamps: migration ----
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 91;
  for (const id of ['northeast-colonial', 'dense-downtown']) { const b = w.styleLibrary.biomes.find((x) => x.id === id); delete b.streetLamps; delete b.sidewalks; }
  const kept = w.styleLibrary.biomes.find((x) => x.id === 'dense-downtown');
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  const nc = m.styleLibrary.biomes.find((x) => x.id === 'northeast-colonial'), dd = m.styleLibrary.biomes.find((x) => x.id === 'dense-downtown');
  return { v: m.version, nc: [nc.streetLamps, nc.sidewalks], dd: dd.streetLamps, kept: !!kept };
});
check('an older map gives Northeast Colonial gas lamps and brick walks, the downtown cobra heads', mig.v >= 92 && mig.nc[0] === 'gas' && mig.nc[1] === 'brick' && mig.dd === 'cobra', mig);
await t.done();
