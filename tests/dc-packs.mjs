// The Washington, DC packs (DC_PACKS_PLAN.md): DC Rowhouse, DC Downtown, DC Federal City. Every
// zone of every pack builds only the pack's own types; the bay-front rows stand wall to wall with
// a projecting bay up most fronts and a low iron fence round the front yard; downtown stops under
// the height limit (39.6 m); limestone is a wall material and the federal blocks are built in it;
// globe lamps and brick sidewalks; the new trees. An older map picks the packs up when it is opened.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('dc-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['dc-rowhouse', 'dc-downtown', 'dc-federal'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
const TREES = ['willow-oak', 'yoshino-cherry', 'crape-myrtle'];
await W(({ PACKS, ZONES, TREES }) => {
  const w = MB.doc.newWorld('washington');
  w.meta.baseBiome = 'dc-rowhouse';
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
check('every zone of every DC pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in a DC zone is one of the pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
check('each zone has two or more types where the pack offers them', got.filter((g) => g.types.length < 2).length <= 6, got.filter((g) => g.types.length < 2).map((g) => g.pack + ' ' + g.zone));
check('the rows are two and three storeys, the apartment houses reach seven', top('dc-rowhouse', 'residential/medium') === 3 && top('dc-rowhouse', 'residential/high') >= 7, { rows: top('dc-rowhouse', 'residential/medium'), apts: top('dc-rowhouse', 'residential/high') });
check('downtown fills up to the height limit and never past it (39.6 m)', top('dc-downtown', 'office/medium') >= 11 && tallest('dc-downtown') <= 39.7, { boxes: top('dc-downtown', 'office/medium'), tallest: tallest('dc-downtown') });

// the look: bay-front rows wall to wall with a bay on most fronts; porch-front rows with porches;
// limestone in the pattern sheet and on the federal blocks; the trees
const look = await W(() => {
  const D = MB.doc, B = MB.buildings, o = { rows: 0, touching: 0, bays: 0, square: 0, porchRows: 0, porched: 0, limestone: 0, federal: 0 };
  const bs = D.list('buildings').filter((b) => b.resolved);
  const rows = bs.filter((b) => b.buildingType === 'dcr-bay-front-row'), anyRow = bs.filter((b) => /^dcr-(bay-front|second-empire|romanesque|porch-front)-row$/.test(b.buildingType));
  o.rows = rows.length;
  for (const b of rows) {
    const f = b.resolved.footprint, bay = b.resolved.massing && b.resolved.massing.wings.find((w) => w.bay);
    if (anyRow.some((c) => c !== b && c.resolved.footprint.some((p) => f.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4)))) o.touching++;
    if (bay) { o.bays++; if (bay.bay === 'square') o.square++; }
  }
  for (const b of bs) {
    if (b.buildingType === 'dcr-porch-front-row') { o.porchRows++; if (MB.yard.porches(b).front === 'full') o.porched++; }
    if (b.buildingType.startsWith('dcf-') && b.resolved.wallMaterial === 'limestone') o.federal++;
    if (b.resolved.wallMaterial === 'limestone') o.limestone++;
  }
  o.sheet = MB.view3d.sheetRows.includes('limestone');
  o.species = ['willow-oak', 'yoshino-cherry', 'crape-myrtle'].filter((s) => !MB.trees.SPECIES.some((x) => x.id === s));
  return o;
});
check('bay-front rows stand wall to wall, most with a projecting bay, mostly square', look.rows > 20 && look.touching / look.rows > 0.75 && look.bays / look.rows > 0.6 && look.square / look.bays > 0.4, look);
check('porch-front rows each have a full front porch', look.porchRows > 10 && look.porched / look.porchRows > 0.8, look);
check('limestone is a wall material in the pattern sheet, and the federal blocks build in it', look.sheet && look.federal > 5, look);
const turrets = await W(() => {
  const o = { rows: 0, turrets: 0, taller: 0, capped: 0 };
  for (const b of MB.doc.list('buildings')) {
    if (b.buildingType !== 'dcr-romanesque-row' || !b.resolved || !b.resolved.massing) continue;
    o.rows++;
    const t = b.resolved.massing.wings.find((w) => w.turret);
    if (!t) continue;
    o.turrets++;
    if (t.height > b.resolved.massing.main.height + 2) o.taller++;
    if (t.roof === 'hip') o.capped++;
  }
  return o;
});
check('some Romanesque rows carry their bay up a floor past the cornice as a capped turret', turrets.turrets >= 2 && turrets.taller === turrets.turrets && turrets.capped === turrets.turrets, turrets);
check('the DC trees are all there', !look.species.length, look.species);

// front yards behind low iron fences; globe lamps on posts and brick sidewalks
const fences = await W(() => {
  const D = MB.doc, o = {};
  for (const b of D.list('buildings')) {
    const l = D.get('lots', b.lot), z = l && D.get('zones', l.zone);
    if (!z || z.biome !== 'dc-rowhouse' || !/^dcr-(bay-front|second-empire|romanesque)-row/.test(b.buildingType)) continue;
    const y = MB.garden.of(b);
    // (those before the house: behind it a city's yards are walled in brick or boards)
    const f = MB.buildings.frontFrame(l), v0 = Math.min(...b.resolved.footprint.map((p) => f.local(p)[1]));
    ((y && y.fenceStyles) || []).forEach((s, i) => { if (y.fences[i].every((p) => f.local(p)[1] < v0 + 0.5)) o[s] = (o[s] || 0) + 1; });
  }
  return o;
});
const share = (o, k) => (o[k] || 0) / Math.max(1, Object.values(o).reduce((a, b) => a + b, 0));
check('row-house front yards are fenced in iron', share(fences, 'wrought-iron') > 0.4, fences);
const lamps = await W(() => {
  const o = {};
  for (const seg of MB.doc.list(MB.roads.SEGS)) {
    const pack = MB.zones.streetPack(seg.id), k = (o[pack] = o[pack] || { globe: 0, wood: 0, wires: 0 });
    for (const p of MB.furniture.polesOn(seg)) {
      if (p.post === 'globe') k.globe++;
      else if (!p.post && !p.wide) k.wood++;
      if (p.wires) k.wires++;
    }
  }
  return o;
});
check('DC streets have globe lamps on posts and no wooden poles or wires', PACKS.every((p) => lamps[p] && lamps[p].globe > 5 && !lamps[p].wood && !lamps[p].wires), lamps);
check('the rowhouse and downtown packs pave their sidewalks in brick', await W(() => ['dc-rowhouse', 'dc-downtown'].every((id) => MB.buildings.biome(id).sidewalks === 'brick')));

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

// an older map opened now picks the packs up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 48;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !b.id.startsWith('dc-'));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^dc[rdf]-/.test(t.id));
  w.styleLibrary.autoZonePresets = (w.styleLibrary.autoZonePresets || []).filter((p) => !/^dc-/.test(p.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { biomes: m.styleLibrary.biomes.filter((b) => b.id.startsWith('dc-')).length, types: m.styleLibrary.buildingTypes.filter((t) => /^dc[rdf]-/.test(t.id)).length, presets: m.styleLibrary.autoZonePresets.filter((p) => /^dc-/.test(p.id)).length, version: m.version };
});
check('a map from before the DC packs gets all three and their types', mig.biomes === 3 && mig.types >= 60 && mig.presets >= 7 && mig.version >= 49, mig);

// the DC landmarks, every map's designs: placed on open ground south of the streets
const lm = await W(() => {
  const D = MB.doc, B = MB.buildings, out = [];
  let y0 = Infinity, x0 = Infinity;
  for (const l of D.list('lots')) for (const p of l.polygon) { y0 = Math.min(y0, p[1]); x0 = Math.min(x0, p[0]); }
  D.transact('landmarks', () => {
    MB.defaults.dcLandmarks.forEach((id, i) => {
      const d = D.list('designs').find((x) => x.id === id);
      if (!d) return;
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, x0 + 80 + i * 180, y0 - 160));
      D.add('lots', lot);
      B.create(lot, 'landmark', true, d.id);
      const b = B.onLot(lot.id);
      if (b) out.push(b.id);
    });
  });
  return out.map((id) => {
    const b = D.get('buildings', id), r = b.resolved;
    return { id: b.designId, structure: r.structure, h: r.height, features: r.features, secs: (r.sections || []).map((s) => s.name + ':' + (s.features || []).join('+')), at: MB.poly.centroid(r.footprint), fd: r.frontDir };
  });
});
console.log('landmarks', JSON.stringify(lm));
const lmOf = (id) => lm.find((x) => x.id === id) || {};
check('the DC landmarks stand: a domed hall with a great dome on its rotunda, a temple memorial in a colonnade, a 100 m obelisk',
  lm.length === 3 && lmOf('d-dc-domed-hall').secs.some((s) => /Rotunda:great-dome/.test(s)) && lmOf('d-dc-domed-hall').features.includes('pediment') && lmOf('d-dc-temple-memorial').structure === 'colonnade' && lmOf('d-dc-obelisk').h === 100, lm);
const lm2 = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 48;
  w.designs = w.designs.filter((d) => !/^d-dc-/.test(d.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { n: m.designs.filter((d) => /^d-dc-/.test(d.id)).length, version: m.version };
});
check('an older map gets the DC landmark designs', lm2.n === 3 && lm2.version >= 49, lm2);

await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
// screenshots: the rows, the porch fronts, an apartment court, downtown boxes, a federal block, alley cottages
const views = [];
for (const [id, name] of [['dcr-bay-front-row', 'bay-fronts'], ['dcr-porch-front-row', 'porch-fronts'], ['dcr-romanesque-row', 'romanesque'], ['dcr-court-apartments', 'apartments'], ['dcd-k-street-box', 'downtown'], ['dcd-retained-front-office', 'kept-fronts'], ['dcf-departmental-block', 'federal'], ['dcf-alley-cottage', 'alley-cottages']]) {
  const v = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir);
    if (!b) return null;
    const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    const span = Math.max(...r.footprint.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
    return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, Math.max(30, r.height * 1.4 + 12, span * 2.2), (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, r.height > 25 ? -38 : -22, r.height * (r.height > 25 ? 1.2 : 0.4)];
  }, id);
  if (v) views.push([name, ...v]);
}
{
  const v = await W(() => {
    for (const seg of MB.doc.list(MB.roads.SEGS)) {
      if (MB.zones.streetPack(seg.id) !== 'dc-rowhouse') continue;
      const ps = MB.furniture.polesOn(seg).filter((p) => p.post);
      if (ps.length < 3) continue;
      const p = ps[1];
      return [p.x, p.y, 15, (Math.atan2(-p.nx, -p.ny) * 180) / Math.PI + 35, -12, 2];
    }
    return null;
  });
  if (v) views.push(['globe-lamps', ...v]);
}
for (const L of lm) {
  const name = { 'd-dc-domed-hall': 'domed-hall', 'd-dc-temple-memorial': 'temple', 'd-dc-obelisk': 'obelisk' }[L.id];
  const far = { 'domed-hall': 150, temple: 80, obelisk: 170 }[name];
  views.push([name, L.at[0], L.at[1], far, (Math.atan2(-L.fd[0], -L.fd[1]) * 180) / Math.PI + 25, -12, name === 'obelisk' ? 40 : 10]);
}
for (const [name, x, y, d, yaw, pitch, lift] of views) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [x, y, d, yaw, pitch, lift]);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(400);
  await shot('dc-' + name + '.png');
}
await t.done();
