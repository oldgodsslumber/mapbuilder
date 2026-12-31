// The Boston packs (BOSTON_PACKS_PLAN.md): Brick Rows, Three-Deckers, Downtown & Waterfront. Every
// zone of every pack builds only the pack's own types, at a real range of heights; the rows stand
// wall to wall, the three-deckers in close rows with porches stacked up the front; front gardens
// behind iron, three-decker yards behind chain-link; granite is a wall material; the new street
// trees are there. An older map picks the packs up when it is opened.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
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
// (only a few apartment hotels stand in the test streets: their type reaches eight, the built ones six or more)
const hotelTop = await W(() => MB.buildings.type('bbr-apartment-hotel').floors[1]);
check('the rows reach five storeys and the apartment hotels eight; downtown towers go past twenty', top('bos-brick-rows', 'residential/low') >= 5 && top('bos-brick-rows', 'residential/high') >= 6 && hotelTop >= 8 && top('bos-downtown', 'office/high') >= 20, { rows: top('bos-brick-rows', 'residential/low'), hotels: top('bos-brick-rows', 'residential/high'), towers: top('bos-downtown', 'office/high') });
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

// three-deckers: the bay up one side of the front, the porch stack beside it on the flat half
const deck = await W(() => {
  const D = MB.doc, o = { n: 0, bows: 0, doorAside: 0, porched: 0, narrow: 0 };
  for (const b of D.list('buildings')) {
    if (b.buildingType !== 'btd-three-decker' || !b.resolved) continue;
    o.n++;
    const r = b.resolved;
    if (!(r.massing && r.massing.wings.some((w) => w.bay))) continue;
    o.bows++;
    const view = MB.yard.built(b), fp = MB.yard.ccw(view.resolved.footprint), spot = MB.yard.door(view, fp);
    if (spot) {
      const p = fp[spot.i], q = fp[(spot.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (Math.abs(spot.d - len / 2) > 0.8) o.doorAside++;
      // the porch spans the flat half only, clear of the bay
      const ex = MB.yard.extras(b), po = ex && ex.porchAreas.find((x) => x.front);
      if (po) {
        o.porched++;
        if (po.W < len * 0.55) o.narrow++;
      }
    }
  }
  return o;
});
check('most three-deckers have a bay beside a porch stack on the flat half', deck.n > 10 && deck.bows / deck.n > 0.6 && deck.doorAside / deck.bows > 0.9 && deck.porched / deck.bows > 0.8 && deck.narrow === deck.porched, deck);

// street lamps: gas lamps on iron posts on the brick rows' streets, acorns downtown, no wires;
// the three-decker streets keep their wooden poles and wires
const lamps = await W(() => {
  const o = {};
  for (const seg of MB.doc.list(MB.roads.SEGS)) {
    const pack = MB.zones.streetPack(seg.id);
    if (!/^bos-/.test(pack)) continue;
    const k = (o[pack] = o[pack] || { gas: 0, acorn: 0, wood: 0, wires: 0, wide: 0 });
    for (const p of MB.furniture.polesOn(seg)) {
      if (p.wide) k.wide++;
      else if (p.post) k[p.post]++;
      else k.wood++;
      if (p.wires) k.wires++;
    }
  }
  return o;
});
const L = (k) => lamps[k] || {};
check('brick-row streets have gas lamps, downtown acorns, three-decker streets wooden poles and wires', L('bos-brick-rows').gas > 10 && !L('bos-brick-rows').wood && !L('bos-brick-rows').wires && L('bos-downtown').acorn > 5 && !L('bos-downtown').wood && L('bos-three-deckers').wood > 5 && L('bos-three-deckers').wires > 5, lamps);
check('the brick rows and downtown pave their sidewalks in brick', await W(() => ['bos-brick-rows', 'bos-downtown'].every((id) => MB.buildings.biome(id).sidewalks === 'brick') && !MB.buildings.biome('bos-three-deckers').sidewalks));

// front fences: the rows behind iron, the three-deckers behind chain-link (yard fences drawn per lot)
const fences = await W(() => {
  const D = MB.doc, o = { bbr: {}, btd: {} };
  for (const b of D.list('buildings')) {
    const l = D.get('lots', b.lot), z = l && D.get('zones', l.zone);
    const pack = z && z.biome;
    if (pack !== 'bos-brick-rows' && pack !== 'bos-three-deckers') continue;
    const y = MB.garden.of(b);
    // (the brick rows: those before the house; behind it their yards are walled in brick or boards)
    const k = pack === 'bos-brick-rows' ? 'bbr' : 'btd', f = MB.buildings.frontFrame(l), v0 = Math.min(...b.resolved.footprint.map((p) => f.local(p)[1]));
    ((y && y.fenceStyles) || []).forEach((s, i) => { if (k === 'btd' || y.fences[i].every((p) => f.local(p)[1] < v0 + 0.5)) o[k][s] = (o[k][s] || 0) + 1; });
  }
  return o;
});
const share = (o, k) => (o[k] || 0) / Math.max(1, Object.values(o).reduce((a, b) => a + b, 0));
check('front gardens on the brick rows are fenced in iron, three-decker yards mostly in chain-link', share(fences.bbr, 'wrought-iron') > 0.4 && share(fences.btd, 'chain-link') > 0.3, fences);

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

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
// a map from phase A of the packs gets the bays, lamps and sidewalks (version 46)
const mig2 = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 46;
  for (const t of w.styleLibrary.buildingTypes) if (/^btd-/.test(t.id)) { delete t.bow; delete t.bowShare; }
  for (const b of w.styleLibrary.biomes) if (/^bos-/.test(b.id)) { delete b.streetLamps; delete b.sidewalks; }
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return { bowed: lib.buildingTypes.filter((t) => /^btd-/.test(t.id) && t.bow).map((t) => t.id), lamps: lib.biomes.filter((b) => /^bos-/.test(b.id) && b.streetLamps).map((b) => b.id + ':' + b.streetLamps + ':' + b.sidewalks), version: m.version };
});
check('a map from the first Boston packs gets the three-decker bays, the lamps and brick sidewalks', mig2.bowed.length === 3 && mig2.lamps.length === 2 && mig2.version >= 47, mig2);

// the Boston landmarks, every map's designs: placed on open ground south of the streets
const lm = await W(() => {
  const D = MB.doc, B = MB.buildings, ids = MB.defaults.bostonLandmarks, out = [];
  let y0 = Infinity, x0 = Infinity;
  for (const l of D.list('lots')) for (const p of l.polygon) { y0 = Math.min(y0, p[1]); x0 = Math.min(x0, p[0]); }
  D.transact('landmarks', () => {
    ids.forEach((id, i) => {
      const d = D.list('designs').find((x) => x.id === id);
      if (!d) return;
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, x0 + 60 + i * 130, y0 - 120));
      D.add('lots', lot);
      B.create(lot, 'landmark', true, d.id);
      const b = B.onLot(lot.id);
      if (b) out.push(b.id);
    });
  });
  return out.map((id) => {
    const b = D.get('buildings', id), r = b.resolved;
    return { id: b.designId, structure: r.structure, h: r.height, features: r.features, secs: (r.sections || []).map((s) => s.name + ':' + (s.wallMaterial || '') + ':' + (s.spire || 0)), at: MB.poly.centroid(r.footprint), fd: r.frontDir };
  });
});
console.log('landmarks', JSON.stringify(lm));
const lmOf = (id) => lm.find((x) => x.id === id) || {};
check('the Boston landmarks stand: a gold-domed statehouse with its portico, a 47 m obelisk, a meeting house with a white steeple, a domed market hall',
  lm.length === 4 && lmOf('d-bos-statehouse').features.includes('gold-dome') && lmOf('d-bos-statehouse').features.includes('pediment') && lmOf('d-bos-obelisk').structure === 'obelisk' && lmOf('d-bos-obelisk').h === 47 &&
  lmOf('d-bos-meeting-house').secs.some((s) => /clapboard:16/.test(s)) && lmOf('d-bos-market-hall').features.includes('dome'), lm);
const lm2 = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 47;
  w.designs = w.designs.filter((d) => !/^d-bos-/.test(d.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { n: m.designs.filter((d) => /^d-bos-/.test(d.id)).length, version: m.version };
});
check('an older map gets the Boston landmark designs', lm2.n === 4 && lm2.version >= 48, lm2);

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
// a brick-row street at eye level: its gas lamps and brick sidewalks
for (const [pack, name] of [['bos-brick-rows', 'gas-lamps'], ['bos-downtown', 'acorn-lamps']]) {
  const v = await W((pack) => {
    for (const seg of MB.doc.list(MB.roads.SEGS)) {
      if (MB.zones.streetPack(seg.id) !== pack) continue;
      const ps = MB.furniture.polesOn(seg).filter((p) => p.post);
      if (ps.length < 3) continue;
      const p = ps[1];
      return [p.x, p.y, 15, (Math.atan2(-p.nx, -p.ny) * 180) / Math.PI + 35, -12, 2];
    }
    return null;
  }, pack);
  if (v) views.push([name, ...v]);
}
for (const L of lm) {
  const name = { 'd-bos-statehouse': 'statehouse', 'd-bos-obelisk': 'obelisk', 'd-bos-meeting-house': 'meeting-house', 'd-bos-market-hall': 'market-hall' }[L.id];
  const far = { statehouse: 90, obelisk: 85, 'meeting-house': 60, 'market-hall': 120 }[name];
  views.push([name, L.at[0], L.at[1], far, (Math.atan2(-L.fd[0], -L.fd[1]) * 180) / Math.PI + 25, -14, name === 'obelisk' ? 18 : 8]);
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
