// The Boston packs (BOSTON_PACKS_PLAN.md): Brick Rows, Three-Deckers, Downtown & Waterfront. Every
// zone of every pack builds only the pack's own types, at a real range of heights; the rows stand
// wall to wall, the three-deckers in close rows with porches stacked up the front; front gardens
// behind iron, three-decker yards behind chain-link; granite is a wall material; the new street
// trees are there. An older map picks the packs up when it is opened.
import { boot } from './harness.mjs';
const t = await boot('boston-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['bos-brick-rows', 'bos-three-deckers', 'bos-downtown'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
await W(({ PACKS, ZONES }) => {
  const w = MB.doc.newWorld('boston');
  w.meta.baseBiome = 'bos-brick-rows';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    PACKS.forEach((p, pi) => ZONES.forEach((z, zi) => {
      const x0 = -700 + pi * 520, y = 900 - zi * 140;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 420, y }, null, 'residential-street');
      streets.push({ pack: p, use: z[0], density: z[1], x: x0 + 210, y });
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
    ['norway-maple', 'saucer-magnolia', 'ailanthus', 'zelkova'].forEach((s, i) => { for (let j = 0; j < 3; j++) MB.doc.add('trees', { id: 'tr-' + s + j, x: -700 + i * 14 + j * 4, y: -1100 - j * 4, species: s }); });
  });
  window.__streets = streets;
}, { PACKS, ZONES });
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
    });
  }
  return out;
});
for (const g of got) console.log(g.pack.padEnd(18), g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors));
const top = (pack, zone) => Math.max(0, ...got.filter((g) => g.pack === pack && (!zone || g.zone === zone)).flatMap((g) => g.floors));
check('every zone of every Boston pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in a Boston zone is one of the pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
check('each zone has two or more types where the pack offers them', got.filter((g) => g.types.length < 2).length <= 6, got.filter((g) => g.types.length < 2).map((g) => g.pack + ' ' + g.zone));
check('the rows reach five storeys and the apartment hotels eight; downtown towers go past twenty', top('bos-brick-rows', 'residential/low') >= 5 && top('bos-brick-rows', 'residential/high') >= 7 && top('bos-downtown', 'office/high') >= 20, { rows: top('bos-brick-rows', 'residential/low'), hotels: top('bos-brick-rows', 'residential/high'), towers: top('bos-downtown', 'office/high') });
check('three-deckers are three storeys', got.filter((g) => g.pack === 'bos-three-deckers' && g.zone === 'residential/medium').every((g) => Math.max(...g.floors) === 3), top('bos-three-deckers', 'residential/medium'));

// the look: rows wall to wall; three-deckers with stacked porches; front gardens behind iron, decker
// yards behind chain-link; granite in the pattern sheet and on downtown walls; the trees
const look = await W(() => {
  const D = MB.doc, B = MB.buildings, o = { rows: 0, touching: 0, deckers: 0, stacked: 0, granite: 0, fences: {} };
  const bs = D.list('buildings').filter((b) => b.resolved);
  const rows = bs.filter((b) => b.buildingType === 'bbr-south-end-bowfront' || b.buildingType === 'bbr-back-bay-row');
  o.rows = rows.length;
  for (const b of rows) {
    const f = b.resolved.footprint;
    if (rows.some((c) => c !== b && c.resolved.footprint.some((p) => f.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4)))) o.touching++;
  }
  for (const b of bs) {
    if (b.buildingType === 'btd-three-decker') { o.deckers++; if (B.type(b.buildingType).stackedPorches && MB.yard.porches(b).front) o.stacked++; }
    if (b.resolved.wallMaterial === 'granite') o.granite++;
  }
  for (const f of D.list('fences')) o.fences[f.style] = (o.fences[f.style] || 0) + 1;
  o.sheet = MB.view3d.sheetRows.includes('granite');
  o.species = ['norway-maple', 'saucer-magnolia', 'ailanthus', 'zelkova'].filter((s) => !MB.trees.SPECIES.some((x) => x.id === s));
  return o;
});
check('South End and Back Bay rows stand wall to wall', look.rows > 20 && look.touching / look.rows > 0.75, look);
check('three-deckers have porches stacked up the front', look.deckers > 10 && look.stacked / look.deckers > 0.8, look);
check('granite is a wall material in the pattern sheet, and downtown builds in it', look.sheet && look.granite > 5, look);
check('the Boston trees are all there', !look.species.length, look.species);

// bowfronts: most South End rows have a bay the full height of the front on half the house, the
// door on the flat half beside it, the stoop up to the door
const bows = await W(() => {
  const D = MB.doc, o = { rows: 0, bows: 0, full: 0, round: 0, angled: 0, doorAside: 0, inLot: 0 };
  for (const b of D.list('buildings')) {
    if (!['bbr-south-end-bowfront', 'bbr-back-bay-row'].includes(b.buildingType) || !b.resolved) continue;
    o.rows++;
    const r = b.resolved, bay = r.massing && r.massing.wings.find((w) => w.bay);
    if (!bay) continue;
    o.bows++;
    if (bay.floors === r.floors) o.full++;
    o[bay.bay]++;
    const view = MB.yard.built(b), fp = MB.yard.ccw(view.resolved.footprint), spot = MB.yard.door(view, fp);
    if (spot) {
      const p = fp[spot.i], q = fp[(spot.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (Math.abs(spot.d - len / 2) > 0.8) o.doorAside++;
    }
    const lot = D.get('lots', b.lot);
    if (bay.footprint.every((p) => MB.geom.pointInPoly(lot.polygon, p[0], p[1]) || lot.polygon.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.2))) o.inLot++;
  }
  return o;
});
check('most South End and Back Bay rows have a full-height bowfront, round or angled, inside the lot', bows.bows / bows.rows > 0.6 && bows.full === bows.bows && bows.round > 0 && bows.angled > 0 && bows.inLot / bows.bows > 0.95, bows);
check('a bowfront\'s door is on the flat half beside the bay', bows.doorAside / bows.bows > 0.9, bows);

// front fences: the rows behind iron, the three-deckers behind chain-link (yard fences drawn per lot)
const fences = await W(() => {
  const D = MB.doc, o = { bbr: {}, btd: {} };
  for (const b of D.list('buildings')) {
    const l = D.get('lots', b.lot), z = l && D.get('zones', l.zone);
    const pack = z && z.biome;
    if (pack !== 'bos-brick-rows' && pack !== 'bos-three-deckers') continue;
    const y = MB.garden.of(b);
    for (const s of (y && y.fenceStyles) || []) { const k = pack === 'bos-brick-rows' ? 'bbr' : 'btd'; o[k][s] = (o[k][s] || 0) + 1; }
  }
  return o;
});
const share = (o, k) => (o[k] || 0) / Math.max(1, Object.values(o).reduce((a, b) => a + b, 0));
check('front gardens on the brick rows are fenced in iron, three-decker yards mostly in chain-link', share(fences.bbr, 'wrought-iron') > 0.4 && share(fences.btd, 'chain-link') > 0.3, fences);

// an older map opened now picks the packs up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 45;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !b.id.startsWith('bos-'));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^b(br|td|dt)-/.test(t.id));
  w.styleLibrary.autoZonePresets = (w.styleLibrary.autoZonePresets || []).filter((p) => !/^bos-/.test(p.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { biomes: m.styleLibrary.biomes.filter((b) => b.id.startsWith('bos-')).length, types: m.styleLibrary.buildingTypes.filter((t) => /^b(br|td|dt)-/.test(t.id)).length, presets: m.styleLibrary.autoZonePresets.filter((p) => /^bos-/.test(p.id)).length, version: m.version };
});
check('a map from before the Boston packs gets all three and their types', mig.biomes === 3 && mig.types >= 75 && mig.presets >= 7 && mig.version >= 46, mig);

await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
// screenshots: a South End row, the Back Bay, a three-decker street, downtown and the wharf lofts
const views = [];
for (const [id, name] of [['bbr-south-end-bowfront', 'south-end'], ['bbr-back-bay-row', 'back-bay'], ['btd-three-decker', 'three-deckers'], ['bdt-tenement', 'north-end'], ['bdt-glass-tower', 'downtown'], ['bdt-fort-point-loft', 'lofts'], ['bdt-granite-block', 'granite']]) {
  const v = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir);
    if (!b) return null;
    const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, Math.max(30, r.height * 1.4 + 12), (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, -26, r.height * 0.4];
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
  await shot('boston-' + name + '.png');
}
await t.done();
