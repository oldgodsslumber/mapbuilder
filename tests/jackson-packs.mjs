// The Jackson Hole packs (JACKSON_HOLE_PLAN.md). Jackson Town: every zone builds only the pack's
// own types; the Western stores have false fronts and covered boardwalks, wall to wall; the
// cabins are log. The Rocky Mountain trees and the buck-and-rail fence. An older map picks the
// pack up when it is opened.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('jackson-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['jh-town', 'jh-valley', 'jh-village'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// one street per zone: streets run east-west 140 m apart
await W(({ PACKS, ZONES }) => {
  const w = MB.doc.newWorld('jackson');
  w.meta.baseBiome = 'jh-town';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    PACKS.forEach((p, pi) => ZONES.forEach((z, zi) => {
      // (ranches are farms, 180 m deep: the valley's low industrial street stands off on its own)
      // (two of them, so both kinds of ranch turn up)
      const farm = p === 'jh-valley' && z[0] === 'industrial' && z[1] === 'low', x0 = farm ? 100 : -300 + pi * 600;
      for (const y of farm ? [-1500, -2100] : [900 - zi * 140]) {
        R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 420, y }, null, 'residential-street');
        streets.push({ pack: p, use: z[0], density: z[1], x: x0 + 210, y });
      }
    }));
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of streets) {
      const seg = segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - s.y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - s.x) < 1; });
      s.seg = seg.id;
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, s.use, s.density, { biome: s.pack });
    }
  });
  // a buck-and-rail fence along a field south of the streets, and a stand of the new trees by it
  MB.doc.transact('fence', () => {
    MB.doc.add('fences', { id: 'fe-buck', points: [[-300, -1000], [-200, -1000], [-150, -1040]], style: 'buck-and-rail' });
    const sp = ['lodgepole-pine', 'engelmann-spruce', 'blue-spruce', 'subalpine-fir', 'quaking-aspen', 'narrowleaf-cottonwood', 'willow'];
    sp.forEach((s, i) => { for (let j = 0; j < 3; j++) MB.doc.add('trees', { id: 'tr-' + s + j, x: -296 + i * 13 + j * 3.5, y: -1012 - j * 4, species: s }); });
  });
  window.__streets = streets;
}, { PACKS, ZONES });
await sleep(2500);

const got = await W(() => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    out.push({
      pack: s.pack, zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === s.pack)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
    });
  }
  return out;
});
for (const g of got) console.log(g.pack.padEnd(10), g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors));
check('every zone of every Jackson pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in a Jackson zone is one of the pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
const top = (pack, zone) => Math.max(0, ...got.filter((g) => g.pack === pack && (!zone || g.zone === zone)).flatMap((g) => g.floors));
// (the built tallest varies run to run: the pack's own types must reach five storeys, the built ones four)
const MB_TYPES_TOP5 = await W(() => MB.doc.list('styleLibrary.buildingTypes').some((t) => (t.fills || []).some((f) => f.biome === 'jh-town' && f.use === 'commercial' && f.density === 'high') && t.floors[1] >= 5));
check('Jackson Town has four- and five-storey hotels, apartments and offices, and nothing over five', Math.max(top('jh-town', 'commercial/high'), top('jh-town', 'residential/high'), top('jh-town', 'office/high')) >= 4 && MB_TYPES_TOP5 && top('jh-town', 'residential/high') >= 3 && top('jh-town', 'office/high') >= 4 && top('jh-town') <= 5, { com: top('jh-town', 'commercial/high'), res: top('jh-town', 'residential/high'), off: top('jh-town', 'office/high') });
check('Teton Village hotels reach seven storeys or more, condos six or more', top('jh-village', 'commercial/high') >= 7 && top('jh-village', 'residential/high') >= 6, { hotel: top('jh-village', 'commercial/high'), condo: top('jh-village', 'residential/high') });

const west = await W(() => {
  const D = MB.doc, B = MB.buildings, Y = MB.yard, o = { stores: 0, falseFront: 0, boardwalk: 0, touching: 0, cabins: 0, log: 0 };
  const stores = D.list('buildings').filter((b) => B.type(b.buildingType).falseFront && b.resolved);
  for (const b of stores) {
    o.stores++;
    o.falseFront++;
    if (Y.porches(b).front === 'boardwalk') o.boardwalk++;
    const fp = b.resolved.footprint;
    if (D.list('buildings').some((c) => c !== b && c.resolved && B.type(c.buildingType).streetWall && c.resolved.footprint.some((p) => fp.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)))) o.touching++;
  }
  for (const b of D.list('buildings')) if (b.buildingType === 'jht-log-cabin' && b.resolved) { o.cabins++; if (b.resolved.wallMaterial === 'log') o.log++; }
  return o;
});
check('the Western stores have false fronts and covered boardwalks', west.stores > 20 && west.boardwalk / west.stores > 0.9, west);
check('the Western stores stand wall to wall', west.touching / west.stores > 0.75, west);
check('the cabins are log', west.cabins > 5 && west.log === west.cabins, west);

// the valley's ranches: a log house, a log barn with a lean-to down each side, buck-and-rail fences,
// sagebrush pasture; dude ranches a lodge and a row of guest cabins
const ranch = await W(() => {
  const D = MB.doc, o = { ranches: 0, leanTos: 0, logHouse: 0, dude: 0, cabins: 0, silos: 0, sage: 0, fences: [] };
  for (const b of D.list('buildings')) {
    const r = b.resolved;
    if (!r || !['jhv-ranch', 'jhv-dude-ranch'].includes(b.buildingType) || !r.farmstead) continue;
    const secs = r.sections || [], house = secs.find((x) => x.id === 'farmhouse');
    if (secs.some((x) => x.id === 'silo')) o.silos++;
    if (b.buildingType === 'jhv-ranch') {
      o.ranches++;
      if (secs.filter((x) => /^lean-to/.test(x.id)).length === (b.resolved.farm ? 1 : 2)) // (laid out as areas, js/farm-plan.js: one, on the side away from its neighbor)
        o.leanTos++;
      if (house && house.wallMaterial === 'log') o.logHouse++;
    } else {
      o.dude++;
      if (secs.filter((x) => /^cabin-/.test(x.id)).length >= 3) o.cabins++;
    }
    const y = MB.furniture.yard(b);
    if (y && (y.crops || []).some((c) => c.species === 'sagebrush')) o.sage++;
  }
  const ids = D.list('buildings').filter((b) => ['jhv-ranch', 'jhv-dude-ranch'].includes(b.buildingType)).map((b) => 'yard-' + b.id + '-');
  o.fences = [...new Set(MB.furniture.yardFences().filter((f) => ids.some((p) => f.id.startsWith(p))).map((f) => f.style))];
  return o;
});
check('valley ranches have a log house and a barn with lean-tos, and no silo', ranch.ranches > 0 && ranch.leanTos / ranch.ranches > 0.7 && ranch.logHouse === ranch.ranches && !ranch.silos, ranch);
check('dude ranches have a row of guest cabins', ranch.dude > 0 && ranch.cabins / ranch.dude > 0.7, ranch);
check('ranches graze sagebrush pasture inside buck-and-rail', ranch.sage > 0 && ranch.fences.length === 1 && ranch.fences[0] === 'buck-and-rail', ranch);

// Teton Village: balconies up the lodges and hotels, a stone base under the timber, deep eaves
const tv = await W(() => {
  const D = MB.doc, B = MB.buildings, o = { lodges: 0, balconies: 0, stone: 0, eaves: 0, stray: 0 };
  for (const b of D.list('buildings')) {
    const r = b.resolved, t = B.type(b.buildingType);
    if (!r) continue;
    const bal = (r.features || []).includes('balconies');
    if (!/^jtv-/.test(b.buildingType)) { if (bal && !['jht-workforce-block', 'jht-resort-hotel', 'jht-office-block'].includes(b.buildingType)) o.stray++; continue; }
    if (['jtv-condo-lodge', 'jtv-slopeside-hotel'].includes(b.buildingType)) { o.lodges++; if (bal) o.balconies++; if (t.stoneBase > 0) o.stone++; if (t.deepEaves) o.eaves++; }
  }
  return o;
});
check('Teton Village lodges and hotels have balconies, a stone base and deep eaves; only Town apartment blocks, resort hotels and office blocks have them elsewhere', tv.lodges > 5 && tv.balconies / tv.lodges > 0.8 && tv.stone === tv.lodges && tv.eaves === tv.lodges && !tv.stray, tv);

const kit = await W(() => {
  const sp = MB.trees.SPECIES.map((s) => s.id);
  const pack = MB.defaults.styleLibrary().biomes.find((b) => b.id === 'jh-town');
  MB.treegen.forceAll = true;
  let street;
  try { street = MB.treegen.inBox([-400, -100, 300, 1000]).filter((t) => t.src && t.src.source === 'road'); } finally { MB.treegen.forceAll = false; }
  return {
    species: ['lodgepole-pine', 'engelmann-spruce', 'blue-spruce', 'subalpine-fir', 'quaking-aspen', 'narrowleaf-cottonwood', 'willow'].filter((s) => !sp.includes(s)),
    packTrees: pack.treeSpecies.map((x) => x.v),
    streetSpecies: [...new Set(street.map((t) => t.species))],
    fence: !!MB.fences.TYPES.find((f) => f.id === 'buck-and-rail' && f.kind === 'buck'),
  };
});
check('the Rocky Mountain trees are all there', !kit.species.length, kit.species);
check('Jackson Town plants its own street trees', kit.streetSpecies.length > 0 && kit.streetSpecies.every((s) => kit.packTrees.includes(s)), kit);
check('the buck-and-rail fence is a fence design', kit.fence, kit);

// pictures: the Western main street, the cabins, and the fence with the trees
await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const views = [['cabins', -90, 760, 70, 160, -24], ['town', -90, 340, 220, 160, -22], ['fence', -240, -1010, 26, 10, -10, 1]];
for (const id of ['jhv-ranch', 'jhv-dude-ranch']) {
  const v = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.farmstead && (x.resolved.sections || []).length >= 3);
    if (!b) return null;
    const hs = b.resolved.sections.find((x) => x.id === 'farmhouse') || b.resolved.sections[0], c = MB.poly.centroid(hs.footprint), fd = b.resolved.frontDir;
    return [c[0] - fd[0] * 14, c[1] - fd[1] * 14, 85, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, -30];
  }, id);
  if (v) views.push([id === 'jhv-ranch' ? 'ranch' : 'dude-ranch', ...v]);
}
const store = await W(() => {
  const b = MB.doc.list('buildings').find((x) => x.buildingType === 'jht-false-front' && x.resolved && x.resolved.frontDir && MB.yard.porches(x).front === 'boardwalk');
  if (!b) return null;
  const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
  return [c[0] + fd[0] * (dep + 3), c[1] + fd[1] * (dep + 3), 26, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, -8, 3];
});
if (store) views.push(['main-street', ...store]);
for (const [id, name] of [['jtv-slopeside-hotel', 'hotel'], ['jtv-chalet', 'chalets']]) {
  const v = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir && (x.resolved.features || []).includes('balconies'));
    if (!b) return null;
    // from the front yard, looking up at the front (yaw 0 looks north)
    const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, r.height * 1.3 + 10, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 25, -18, r.height * 0.45];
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
  await shot('jackson-' + name + '.png');
}

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

// an older map opened now picks the pack up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 39;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !b.id.startsWith('jh-'));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^j(h[a-z]?|tv)-/.test(t.id));
  w.styleLibrary.autoZonePresets = (w.styleLibrary.autoZonePresets || []).filter((p) => !/^jh-/.test(p.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { biomes: m.styleLibrary.biomes.filter((b) => b.id.startsWith('jh-')).length, types: m.styleLibrary.buildingTypes.filter((t) => /^j(h[a-z]?|tv)-/.test(t.id)).length, presets: m.styleLibrary.autoZonePresets.filter((p) => /^jh-/.test(p.id)).length, version: m.version };
});
check('a map from before the Jackson packs gets all three and their types', mig.biomes >= 3 && mig.types >= 38 && mig.presets >= 6 && mig.version >= 42, mig);

// a map saved before Jackson grew taller: types still at their old floor counts take the new ones,
// a type the user changed keeps theirs, and the new Town types come in
const tall = await W(() => {
  const old = MB.doc.newWorld('old');
  old.version = 44;
  const types = old.styleLibrary.buildingTypes;
  const get = (id) => types.find((x) => x.id === id);
  get('jtv-slopeside-hotel').floors = [5, 6];
  get('jht-lodge-hotel').floors = [3, 3];
  get('jtv-condo-lodge').floors = [3, 3];
  old.styleLibrary.buildingTypes = types.filter((x) => x.id !== 'jht-resort-hotel');
  const m = MB.doc.migrate(old), t = (id) => m.styleLibrary.buildingTypes.find((x) => x.id === id);
  return { hotel: t('jtv-slopeside-hotel').floors, lodge: t('jht-lodge-hotel').floors, edited: t('jtv-condo-lodge').floors, resort: !!t('jht-resort-hotel'), version: m.version };
});
check('an older map gets the taller Jackson heights, keeps hand-set ones, and gains the new Town types', tall.hotel[1] === 8 && tall.lodge[1] === 4 && tall.edited[1] === 3 && tall.resort && tall.version >= 45, tall);
await t.done();
