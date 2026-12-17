// The Japan foundation's streets (JAPAN_FOUNDATION_PLAN.md): the four Japanese road types (roji,
// lane, street, arterial) are in the library and zone like any street (lots front them, buildings
// fill them); the lane carries white edge lines on its shoulders and the street a white centre
// line; a roji under 4 m keeps its buildings 2 m from its centre line; a pack with Japanese poles
// (biome.poles 'jp-concrete') gets tall concrete poles every 30 m on the lot edge, all wired, with
// drop wires to the buildings, none on the roji; the 'jp-tall' lamp draws; an older map gets the
// road types (migration 64 -> 65).
import { boot } from './harness.mjs';
const t = await boot('jp-streets');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const TYPES = ['jp-roji', 'jp-lane', 'jp-street', 'jp-arterial'];
const lib = await W((TYPES) => TYPES.map((id) => { const t = MB.doc.get('styleLibrary.roadTypes', id); return t && { id, service: !!t.service, total: MB.roads.dims({ roadType: id }, t).total }; }), TYPES);
check('the four Japanese road types are in the library, none a service road', lib.every((x) => x && !x.service), lib);
check('their widths: roji 2 m, lane 4 m, street 6 m, arterial over 20 m', Math.abs(lib[0].total - 2) < 0.01 && Math.abs(lib[1].total - 4) < 0.01 && Math.abs(lib[2].total - 6) < 0.01 && lib[3].total > 20, lib.map((x) => x.total));

// a little Japanese neighbourhood: each road zoned residential low on both sides, the pack given
// Japanese poles (on the map's copy of the pack)
await W((TYPES) => {
  const w = MB.doc.newWorld('jp');
  w.meta.baseBiome = 'suburban-midwest';
  w.meta.driveSide = 'left';
  const pk = w.styleLibrary.biomes.find((b) => b.id === 'suburban-midwest');
  pk.poles = 'jp-concrete';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => TYPES.forEach((id, i) => R.addRoad({ kind: 'free', x: -150, y: 150 - i * 90 }, { kind: 'free', x: 150, y: 150 - i * 90 }, null, id)));
  MB.doc.transact('zones', () => {
    for (const seg of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'suburban-midwest' });
  });
}, TYPES);
await sleep(4000);
const built = await W((TYPES) => {
  const D = MB.doc, R = MB.roads, B = MB.buildings, Fu = MB.furniture, G = MB.geom;
  return TYPES.map((id) => {
    const seg = D.list('roads.segments').find((s) => s.roadType === id);
    const zs = new Set(D.list('zones').filter((z) => z.segment === seg.id).map((z) => z.id));
    const lots = D.list('lots').filter((l) => zs.has(l.zone));
    const bs = D.list('buildings').filter((b) => lots.some((l) => l.id === b.lot));
    // the nearest a building's wall comes to the road's centre line
    const g = R.geo(seg);
    let near = Infinity;
    for (const b of bs) for (const q of (b.resolved && b.resolved.footprint) || []) near = Math.min(near, G.nearestOnPoly(g.poly, q[0], q[1]).d);
    const poles = Fu.polesOn(seg);
    return { id, lots: lots.length, buildings: bs.length, near: Math.round(near * 100) / 100, poles: poles.length, jp: poles.filter((p) => p.jp).length, wired: poles.filter((p) => p.wires).length };
  });
}, TYPES);
const by = Object.fromEntries(built.map((b) => [b.id, b]));
check('lots front every Japanese road and fill with buildings', built.every((b) => b.lots > 0 && b.buildings > 0), built);
check('on the 2 m roji, buildings stand 2 m or more from the centre line', by['jp-roji'].near >= 1.99, by['jp-roji']);
const rule = await W(() => MB.doc.list('roads.segments').map((seg) => {
  const z = MB.doc.list('zones').find((x) => x.segment === seg.id), lot = z && MB.doc.list('lots').find((l) => l.zone === z.id);
  return [seg.roadType, lot ? MB.buildings.narrowRoadSetback(lot) : null];
}));
check('the 2 m setback rule: 1 m back from a 2 m roji\'s edge, none on 4 m and wider roads', rule.every(([id, v]) => (id === 'jp-roji' ? Math.abs(v - 1) < 1e-6 : v === 0)), rule);
check('Japanese concrete poles on the lane and street, every one wired', ['jp-lane', 'jp-street'].every((id) => by[id].poles >= 6 && by[id].jp === by[id].poles && by[id].wired === by[id].poles), built);
check('no poles on the roji; the arterial keeps light poles both sides', by['jp-roji'].poles === 0 && by['jp-arterial'].jp === 0 && by['jp-arterial'].poles > 0, built);

// 3D: draws, and look at the lane and the street
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(-40, 60, 28, 70, -12));
await sleep(1500);
await shot('jp-streets-lane.png');
await W(() => MB.view3d.lookAt(-40, -30, 30, 70, -14));
await sleep(1200);
await shot('jp-streets-street.png');
await W(() => MB.view3d.lookAt(0, 30, 260, 200, -40));
await sleep(1200);
await shot('jp-streets-aerial.png');

// the jp-tall lamp: a pack with it gets steel poles both sides and no wires
await W(() => MB.doc.transact('tall', () => MB.doc.update('styleLibrary.biomes', 'suburban-midwest', { poles: null, streetLamps: 'jp-tall' })));
await sleep(1500);
const tall = await W(() => { const seg = MB.doc.list('roads.segments').find((s) => s.roadType === 'jp-street'); const p = MB.furniture.polesOn(seg); return { n: p.length, post: p[0] && p[0].post, wired: p.filter((q) => q.wires).length }; });
check('jp-tall: steel lamp poles, no wires', tall.n > 0 && tall.post === 'jp-tall' && tall.wired === 0, tall);
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => !MB.view3d.pending())) break; }
await W(() => MB.view3d.lookAt(-40, -30, 30, 70, -14));
await sleep(1200);
await shot('jp-streets-tall.png');

// an older map gets the road types
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 64;
  w.styleLibrary.roadTypes = w.styleLibrary.roadTypes.filter((t) => !/^jp-/.test(t.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  const ids = m.styleLibrary.roadTypes.map((t) => t.id);
  return { version: m.version, jp: ids.filter((id) => /^jp-/.test(id)), before: ids.indexOf('jp-arterial') < ids.indexOf('residential-street') };
});
check('an older map gets the four Japanese road types (64 -> 65; the arcade street in 68 -> 69, the snow shed in 101 -> 102)', mig.version >= 65 && ['jp-roji', 'jp-lane', 'jp-street', 'jp-arterial'].every((id) => mig.jp.includes(id)) && mig.jp.filter((id) => id !== 'jp-shotengai' && id !== 'jp-snowshed').length === 4 && mig.before, mig);

await t.done();
