// Suburban Midwest rebuilt (SUBURBAN_MIDWEST_PLAN.md): every zone builds the pack's own types (the
// recycled strip pads included, which carry a fill for the pack); the heights stay suburban (houses
// one and two storeys, offices in the parks two or three, a tower only at an interchange); ranches,
// split-levels and attached garages two cars wide; cobra-head lamps. An older map picks it up and
// only its own buildings pick their type again.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('suburban-midwest');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'suburban-midwest';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('midwest');
  w.meta.baseBiome = PACK;
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  // two streets a zone, long ones: the suburban lots are wide
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      for (const k of [0, 1]) {
        const x0 = -900 + k * 950, y = 1200 - zi * 190;
        R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 820, y }, null, 'residential-street');
        streets.push({ use: z[0], density: z[1], x: x0 + 410, y });
      }
    });
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of streets) {
      const seg = segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - s.y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - s.x) < 1; });
      s.seg = seg.id;
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, s.use, s.density, { biome: PACK });
    }
  });
  window.__streets = streets;
}, { PACK, ZONES });
await sleep(3500);

const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, by = {};
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const k = s.use + '/' + s.density, g = (by[k] = by[k] || { zone: k, n: 0, types: new Set(), own: true, floors: [], heights: [] });
    for (const b of D.list('buildings')) {
      const l = D.get('lots', b.lot);
      if (!l || !zs.has(l.zone)) continue;
      g.n++;
      g.types.add(b.buildingType);
      if (!(B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)) g.own = false;
      const r = b.resolved;
      if (!r) continue;
      const tallest = Math.max(r.floors, ...((r.massing && r.massing.wings) || []).map((w) => w.floors));
      g.floors.push(tallest);
      g.heights.push(r.height);
    }
  }
  return Object.values(by).map((g) => Object.assign(g, { types: [...g.types] }));
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
const top = (zone) => Math.max(0, ...got.filter((g) => g.zone === zone).flatMap((g) => g.floors));
const tallest = (re) => Math.max(0, ...got.filter((g) => re.test(g.zone)).flatMap((g) => g.heights));
check('every zone of Suburban Midwest has buildings', got.length === 13 && got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s own types (or a shared one it recycles)', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
check("each zone has two or more types", got.filter((g) => g.types.length < 2).length <= 1, got.filter((g) => g.types.length < 2).map((g) => g.zone));
// heights (SUBURBAN_MIDWEST_PLAN.md): houses 1-2 storeys (a split-level's high side 2), apartments
// up to 4, hotels 5, the park offices 3, the campus 6, an interchange tower 12; industry 1-2
const houses = Math.max(top('residential/estate'), top('residential/low'), top('residential/medium'));
check('houses are one and two storeys', houses <= 2 && top('residential/low') === 2, { houses, low: top('residential/low') });
check('apartments stop at four storeys, shops and hotels at five', top('residential/high') <= 4 && top('commercial/high') <= 5 && top('commercial/low') <= 4, { res: top('residential/high'), shops: top('commercial/high') });
check('office parks are two or three storeys, a campus up to six, a tower twelve', top('office/low') === 1 && top('office/medium') <= 3 && top('office/high') <= 12, { low: top('office/low'), med: top('office/medium'), high: top('office/high') });
check('industry stays one or two storeys and nothing in the pack passes 50 m', top('industrial/high') <= 2 && tallest(/./) < 50, { ind: top('industrial/high'), tallest: tallest(/./) });

const look = await W(() => {
  const D = MB.doc, o = { houses: 0, garages: 0, twoCar: 0, split: 0, splitUp: 0, ranch: 0 };
  for (const b of D.list('buildings')) {
    const r = b.resolved;
    if (!r || !/^smw-(ranch|split-level|two-storey|executive|modern|estate-ranch)/.test(b.buildingType)) continue;
    o.houses++;
    if (r.garage) { o.garages++; if (r.garage.bays >= 2) o.twoCar++; }
    if (b.buildingType === 'smw-split-level') { o.split++; if (r.massing && r.massing.wings.some((w) => !w.bay && !w.detached && w.floors === r.floors + 1)) o.splitUp++; }
    if (b.buildingType === 'smw-ranch') o.ranch++;
  }
  o.species = ['silver-maple', 'green-ash', 'bur-oak', 'hackberry', 'callery-pear', 'norway-maple'].filter((s) => !MB.trees.SPECIES.some((x) => x.id === s));
  return o;
});
console.log('look', JSON.stringify(look));
check('most subdivision houses have a garage built with them, most two cars wide', look.houses > 30 && look.garages / look.houses > 0.6 && look.twoCar / look.garages > 0.5, look);
check('the split-levels have their high side a floor up', look.split >= 4 && look.splitUp / look.split > 0.7, look);
check('the pack\'s trees are all in the library', !look.species.length, look.species);

const lamps = await W(() => {
  const k = { cobra: 0, wood: 0 };
  for (const seg of MB.doc.list(MB.roads.SEGS)) {
    if (MB.zones.streetPack(seg.id) !== 'suburban-midwest') continue;
    for (const p of MB.furniture.polesOn(seg)) { if (p.post === 'cobra') k.cobra++; else if (!p.post && !p.wide) k.wood++; }
  }
  return k;
});
check('the streets have cobra-head lamps on steel poles', lamps.cobra > 20 && !lamps.wood, lamps);

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

// an older map: the pack takes its new fields and types; only its buildings pick their type again
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 53;
  const lib = w.styleLibrary;
  lib.buildingTypes = lib.buildingTypes.filter((t) => !t.id.startsWith('smw-')).map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => f.biome !== 'suburban-midwest') }));
  const b = lib.biomes.find((x) => x.id === 'suburban-midwest');
  delete b.lots; delete b.streetLamps; delete b.frontFence;
  w.meta.baseBiome = 'suburban-midwest';
  w.buildings = [{ id: 'b1', lot: 'l1', buildingType: 'single-family', seed: 1 }];
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  const mb = m.styleLibrary.biomes.find((x) => x.id === 'suburban-midwest');
  return {
    version: m.version, types: m.styleLibrary.buildingTypes.filter((t) => t.id.startsWith('smw-')).length,
    gas: (m.styleLibrary.buildingTypes.find((t) => t.id === 'gas-station').fills || []).some((f) => f.biome === 'suburban-midwest'),
    lots: !!mb.lots, lamps: mb.streetLamps, retype: m.pendingRetypeBiomes, relot: !!m.pendingRelot,
  };
});
check('a map from before the rebuild gets the new types, lots, lamps and recycled fills, retyping only this pack', mig.version >= 54 && mig.types >= 22 && /* (the shared kit took the office park, big box, tower, HQ, hotel and medical office) */ mig.gas && mig.lots && mig.lamps === 'cobra' && JSON.stringify(mig.retype) === '["suburban-midwest"]' && mig.relot, mig);

await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const views = [];
for (const [id, name] of [['smw-ranch', 'ranch'], ['smw-split-level', 'split-level'], ['smw-two-storey', 'two-storey'], ['smw-executive-colonial', 'executive'], ['smw-foursquare', 'foursquare'], ['us-office-park', 'office-park'], ['us-big-box', 'big-box'], ['smw-tilt-up', 'tilt-up']]) {
  const v = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir);
    if (!b) return null;
    const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    const span = Math.max(...r.footprint.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
    return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, Math.max(26, r.height * 1.6 + 12, span * 2.4), (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, -20, r.height * 0.4];
  }, id);
  if (v) views.push([name, ...v]);
}
for (const [name, x, y, d, yaw, pitch, lift] of views) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [x, y, d, yaw, pitch, lift]);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(400);
  await shot('smw-' + name + '.png');
}
await t.done();
