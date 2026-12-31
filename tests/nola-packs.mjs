// The New Orleans packs (NEW_ORLEANS_PACKS_PLAN.md): French Quarter, Shotgun Neighbourhoods,
// Garden District & Uptown. Every zone of every pack builds only the pack's own types; the Quarter
// stands wall to wall at the sidewalk under iron galleries and balconies, shuttered; the shotguns
// are narrow and deep, up on brick piers, some camelbacks; the Garden District's raised cottages
// and galleried mansions behind iron fences; gas lamps in the Quarter; the new trees; migration.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('nola-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['nola-quarter', 'nola-shotgun', 'nola-garden'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
const TREES = ['bald-cypress', 'banana'];
await W(({ PACKS, ZONES, TREES }) => {
  const w = MB.doc.newWorld('new-orleans');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    PACKS.forEach((p, pi) => ZONES.forEach((z, zi) => {
      const x0 = -760 + pi * 560, y = 900 - zi * 150;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 460, y }, null, 'residential-street');
      streets.push({ pack: p, use: z[0], density: z[1], x: x0 + 230, y });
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
  MB.doc.transact('trees', () => {
    TREES.forEach((s, i) => { for (let j = 0; j < 3; j++) MB.doc.add('trees', { id: 'tr-' + s + j, x: -760 + i * 14 + j * 4, y: -1200 - j * 4, species: s }); });
  });
  window.__streets = streets;
}, { PACKS, ZONES, TREES });
await sleep(3000);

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
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
    });
  }
  return out;
});
for (const g of got) console.log(g.pack.padEnd(12), g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
const top = (pack, zone) => Math.max(0, ...got.filter((g) => g.pack === pack && (!zone || g.zone === zone)).flatMap((g) => g.floors));
const tallest = (pack) => Math.max(0, ...got.filter((g) => g.pack === pack).flatMap((g) => g.heights));
check('every zone of every New Orleans pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in a New Orleans zone is one of the pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
check('each zone has two or more types where the pack offers them', got.filter((g) => g.types.length < 2).length <= 6, got.filter((g) => g.types.length < 2).map((g) => g.pack + ' ' + g.zone));
check('the Quarter is two to four storeys, its edge offices up to fifteen', top('nola-quarter', 'residential/medium') === 3 && top('nola-quarter', 'office/high') >= 12, { q: top('nola-quarter', 'residential/medium'), edge: top('nola-quarter', 'office/high') });
check('the shotguns and cottages are one storey, the belt of doubles two at most', top('nola-shotgun', 'residential/low') === 1 && top('nola-shotgun', 'residential/high') <= 3, { low: top('nola-shotgun', 'residential/low'), high: top('nola-shotgun', 'residential/high') });

const look = await W(() => {
  const D = MB.doc, o = { townhouses: 0, touching: 0, quarter: 0, galleries: 0, doubleDecks: 0, balconies: 0, shuttered: 0, colours: {}, shotguns: 0, narrow: 0, piers: 0, lifts: [], camels: 0, humped: 0, raised: 0, raisedHigh: 0 };
  const bs = D.list('buildings').filter((b) => b.resolved);
  const packOf = (b) => { const l = D.get('lots', b.lot), z = l && D.get('zones', l.zone); return z && z.biome; };
  const rows = bs.filter((b) => b.buildingType === 'nfq-creole-townhouse' || b.buildingType === 'nfq-greek-townhouse' || b.buildingType === 'nfq-double-gallery-townhouse');
  o.townhouses = rows.length;
  for (const b of rows) {
    const f = b.resolved.footprint;
    if (rows.some((c) => c !== b && c.resolved.footprint.some((p) => f.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4)))) o.touching++;
  }
  for (const b of bs) {
    const r = b.resolved, pk = packOf(b);
    if (pk === 'nola-quarter') {
      o.quarter++;
      if (r.features.includes('iron-gallery')) { o.galleries++; if (r.galleryDecks === 2) o.doubleDecks++; }
      if (r.features.includes('iron-balcony')) o.balconies++;
      if (r.shutters) { o.shuttered++; o.colours[r.shutterColor] = (o.colours[r.shutterColor] || 0) + 1; }
    }
    if (b.buildingType === 'nsg-single-shotgun') {
      o.shotguns++;
      if (r.piers) { o.piers++; o.lifts.push(r.foundation); }
    }
    if (b.buildingType === 'nsg-camelback' && r.massing) {
      o.camels++;
      if (r.massing.wings.some((w) => w.height > r.massing.main.height + 2)) o.humped++;
    }
    if (b.buildingType === 'ngd-raised-center-hall') { o.raised++; if (r.piers && r.foundation >= 1.5) o.raisedHigh++; }
  }
  o.lo = Math.min(...o.lifts); o.hi = Math.max(...o.lifts); delete o.lifts;
  o.species = ['bald-cypress', 'banana'].filter((s) => !MB.trees.SPECIES.some((x) => x.id === s));
  return o;
});
console.log('look', JSON.stringify(look));
check('the Quarter\'s townhouses stand wall to wall at the sidewalk', look.townhouses > 20 && look.touching / look.townhouses > 0.75, look);
check('the Quarter has iron galleries over the sidewalk, some two decks high, and iron balconies', look.galleries > 15 && look.doubleDecks > 5 && look.balconies > 30, look);
check('nearly everything in the Quarter is shuttered, mostly in green', look.shuttered / look.quarter > 0.7 && (look.colours['#2f4a3a'] || 0) > look.shuttered * 0.3, look);
check('the shotguns stand up on brick piers 0.6 to 1 m high', look.shotguns > 20 && look.piers === look.shotguns && look.lo >= 0.6 && look.hi <= 1.0, look);
check('the camelbacks rise a storey at the back', look.camels > 5 && look.humped / look.camels > 0.7, look);
check('the raised center-hall cottages stand 1.5 m and more up on piers', look.raised > 5 && look.raisedHigh === look.raised, look);
check('the New Orleans trees are all there', !look.species.length, look.species);
const shape = await W(() => {
  const o = { n: 0, narrow: 0 };
  for (const b of MB.doc.list('buildings')) {
    if (b.buildingType !== 'nsg-single-shotgun' || !b.resolved || !b.resolved.frontDir) continue;
    const r = b.resolved, fd = r.frontDir, c = MB.poly.centroid(r.footprint);
    const along = r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]), across = r.footprint.map((p) => -(p[0] - c[0]) * fd[1] + (p[1] - c[1]) * fd[0]);
    const dep = Math.max(...along) - Math.min(...along), wid = Math.max(...across) - Math.min(...across);
    o.n++;
    if (wid <= 6 && dep >= 14) o.narrow++;
  }
  return o;
});
check('a shotgun is one room wide and three or more deep', shape.n > 20 && shape.narrow / shape.n > 0.9, shape);

const fences = await W(() => {
  const D = MB.doc, o = {};
  for (const b of D.list('buildings')) {
    const l = D.get('lots', b.lot), z = l && D.get('zones', l.zone);
    if (!z || z.biome !== 'nola-garden' || !/^ngd-(greek-mansion|italianate-villa|queen-anne-villa|raised-center-hall)/.test(b.buildingType)) continue;
    const y = MB.garden.of(b);
    // (those before the house: behind it are its garden's own)
    const f = MB.buildings.frontFrame(l), v0 = Math.min(...b.resolved.footprint.map((p) => f.local(p)[1]));
    ((y && y.fenceStyles) || []).forEach((s, i) => { if (y.fences[i].every((p) => f.local(p)[1] < v0 + 0.5)) o[s] = (o[s] || 0) + 1; });
  }
  return o;
});
const share = (o, k) => (o[k] || 0) / Math.max(1, Object.values(o).reduce((a, b) => a + b, 0));
check('the Garden District houses stand behind iron fences', share(fences, 'wrought-iron') > 0.4, fences);
const lamps = await W(() => {
  const o = {};
  for (const seg of MB.doc.list(MB.roads.SEGS)) {
    const pack = MB.zones.streetPack(seg.id), k = (o[pack] = o[pack] || { gas: 0, wood: 0, wires: 0 });
    for (const p of MB.furniture.polesOn(seg)) {
      if (p.post === 'gas') k.gas++;
      else if (!p.post && !p.wide) k.wood++;
      if (p.wires) k.wires++;
    }
  }
  return o;
});
check('gas lamps in the Quarter; wooden poles and wires down the shotgun streets', lamps['nola-quarter'] && lamps['nola-quarter'].gas > 5 && !lamps['nola-quarter'].wires && lamps['nola-shotgun'] && lamps['nola-shotgun'].wires > 5, lamps);

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

// an older map opened now picks the packs up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 50;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !b.id.startsWith('nola-'));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^n(fq|sg|gd)-/.test(t.id));
  w.styleLibrary.autoZonePresets = (w.styleLibrary.autoZonePresets || []).filter((p) => !/^nola-/.test(p.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { biomes: m.styleLibrary.biomes.filter((b) => b.id.startsWith('nola-')).length, types: m.styleLibrary.buildingTypes.filter((t) => /^n(fq|sg|gd)-/.test(t.id)).length, presets: m.styleLibrary.autoZonePresets.filter((p) => /^nola-/.test(p.id)).length, version: m.version };
});
check('a map from before the New Orleans packs gets all three and their types', mig.biomes === 3 && mig.types >= 75 && mig.presets >= 8 && mig.version >= 51, mig);

await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const views = [];
for (const [id, name, want] of [['nfq-creole-townhouse', 'townhouses', 'iron-balcony'], ['nfq-gallery-shop-townhouse', 'galleries', 'iron-gallery'], ['nfq-corner-store-house', 'single-gallery', 'iron-gallery'], ['nfq-creole-cottage', 'creole-cottages'], ['nsg-single-shotgun', 'shotguns'], ['nsg-camelback', 'camelbacks'], ['nsg-double-gallery-double', 'double-galleries'], ['nsg-corner-store', 'corner-store'], ['ngd-raised-center-hall', 'raised-cottage'], ['ngd-greek-mansion', 'greek-mansion'], ['ngd-queen-anne-villa', 'queen-anne']]) {
  const v = await W(([id, want]) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir && (!want || x.resolved.features.includes(want)));
    if (!b) return null;
    const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    const span = Math.max(...r.footprint.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
    return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, Math.max(34, r.height * 1.6 + 14, span * 2.4), (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 25, -24, r.height * 0.5];
  }, [id, want]);
  if (v) views.push([name, ...v]);
}
for (const [name, x, y, d, yaw, pitch, lift] of views) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [x, y, d, yaw, pitch, lift]);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(400);
  await shot('nola-' + name + '.png');
}
await t.done();
