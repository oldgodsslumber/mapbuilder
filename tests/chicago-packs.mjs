// The Chicago packs (CHICAGO_PACKS_PLAN.md): Chicago Flats, Chicago Bungalow Belt, Chicago Loop &
// Lakefront. Every zone of every pack builds only the pack's own types; the flats and bungalows
// stand apart across narrow gangways (no street wall), many with an angled bay; greystone and
// terra-cotta are wall materials; the Loop rises to base-and-tower skyscrapers and a supertall;
// cobra-head lamps on steel poles with no wires; the new trees. An older map picks the packs up.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('chicago-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['chi-flats', 'chi-bungalow', 'chi-loop'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
const TREES = ['green-ash', 'silver-maple', 'hackberry', 'bur-oak'];
await W(({ PACKS, ZONES, TREES }) => {
  const w = MB.doc.newWorld('chicago');
  w.meta.baseBiome = 'chi-flats';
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
check('every zone of every Chicago pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in a Chicago zone is one of the pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
check('each zone has two or more types where the pack offers them', got.filter((g) => g.types.length < 2).length <= 6, got.filter((g) => g.types.length < 2).map((g) => g.pack + ' ' + g.zone));
check('the flats are two and three storeys, the bungalows one', top('chi-flats', 'residential/medium') === 3 && top('chi-bungalow', 'residential/low') <= 2, { flats: top('chi-flats', 'residential/medium'), belt: top('chi-bungalow', 'residential/low') });
check('the Loop rises past 120 m, the belt stays low-rise', tallest('chi-loop') > 120 && top('chi-loop', 'office/high') >= 32 && tallest('chi-bungalow') < 50, { loop: tallest('chi-loop'), loopFloors: top('chi-loop', 'office/high'), belt: tallest('chi-bungalow') });

// the look: flats and bungalows apart across gangways, with angled bays; greystone and terra-cotta
const look = await W(() => {
  const D = MB.doc, o = { flats: 0, touching: 0, bays: 0, angled: 0, bungalows: 0, bungalowBays: 0, greystone: 0, terra: 0, courts: 0, tiers: 0, supertall: 0 };
  const bs = D.list('buildings').filter((b) => b.resolved);
  const isFlat = (b) => /^chf-(greystone|brick|frame)-two-flat$|^chf-three-flat$/.test(b.buildingType);
  const flats = bs.filter(isFlat);
  o.flats = flats.length;
  for (const b of flats) {
    const f = b.resolved.footprint, bay = b.resolved.massing && b.resolved.massing.wings.find((w) => w.bay);
    if (flats.some((c) => c !== b && c.resolved.footprint.some((p) => f.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4)))) o.touching++;
    if (bay) { o.bays++; if (bay.bay === 'angled') o.angled++; }
  }
  for (const b of bs) {
    const r = b.resolved;
    if (b.buildingType === 'chb-bungalow') { o.bungalows++; if (r.massing && r.massing.wings.some((w) => w.bay)) o.bungalowBays++; }
    if (r.wallMaterial === 'greystone') o.greystone++;
    if (r.wallMaterial === 'terra-cotta') o.terra++;
    if (/court/.test(b.buildingType) && r.massing && (r.massing.court || r.court)) o.courts++;
    if (b.buildingType === 'chl-base-and-tower' && r.massing && (r.massing.tiers || []).length) o.tiers++;
    if (b.buildingType === 'chl-glass-supertall') o.supertall++;
  }
  o.sheet = ['greystone', 'terra-cotta'].filter((m) => !MB.view3d.sheetRows.includes(m));
  o.species = ['green-ash', 'silver-maple', 'hackberry', 'bur-oak'].filter((s) => !MB.trees.SPECIES.some((x) => x.id === s));
  return o;
});
console.log('look', JSON.stringify(look));
check('the flats stand apart across gangways, never wall to wall', look.flats > 20 && look.touching / look.flats < 0.1, look);
check('many flats have an angled bay up the front', look.bays / look.flats > 0.4 && look.angled === look.bays, look);
check('the bungalows bow out at the front', look.bungalows > 10 && look.bungalowBays / look.bungalows > 0.3, look);
check('greystone and terra-cotta are wall materials in the pattern sheet, and buildings use them', !look.sheet.length && look.greystone > 10 && look.terra > 5, look);
check('the Chicago trees are all there', !look.species.length, look.species);

// cobra-head lamps on steel poles, and the wires in the alleys, not the street
const lamps = await W(() => {
  const o = {};
  for (const seg of MB.doc.list(MB.roads.SEGS)) {
    const pack = MB.zones.streetPack(seg.id), k = (o[pack] = o[pack] || { cobra: 0, wood: 0, wires: 0 });
    for (const p of MB.furniture.polesOn(seg)) {
      if (p.post === 'cobra') k.cobra++;
      else if (!p.post && !p.wide) k.wood++;
      if (p.wires) k.wires++;
    }
  }
  return o;
});
check('Chicago streets have cobra-head lamps on steel poles and no wooden poles or wires', PACKS.every((p) => lamps[p] && lamps[p].cobra > 5 && !lamps[p].wood && !lamps[p].wires), lamps);

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

// an older map opened now picks the packs up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 49;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !b.id.startsWith('chi-'));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^ch[fbl]-/.test(t.id));
  w.styleLibrary.autoZonePresets = (w.styleLibrary.autoZonePresets || []).filter((p) => !/^chi-/.test(p.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { biomes: m.styleLibrary.biomes.filter((b) => b.id.startsWith('chi-')).length, types: m.styleLibrary.buildingTypes.filter((t) => /^ch[fbl]-/.test(t.id)).length, presets: m.styleLibrary.autoZonePresets.filter((p) => /^chi-/.test(p.id)).length, version: m.version };
});
check('a map from before the Chicago packs gets all three and their types', mig.biomes === 3 && mig.types >= 70 && mig.presets >= 8 && mig.version >= 50, mig);

await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
const views = [];
for (const [id, name] of [['chf-greystone-two-flat', 'greystones'], ['chf-frame-cottage', 'cottages'], ['chf-courtyard-building', 'courtyard'], ['chf-streetcar-block', 'streetcar-street'], ['chb-bungalow', 'bungalows'], ['chl-brick-row', 'loop-rows'], ['chl-chicago-school-office', 'chicago-school'], ['chl-base-and-tower', 'base-and-tower'], ['chl-glass-supertall', 'supertall'], ['chl-loft-store', 'loft-store']]) {
  const v = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir);
    if (!b) return null;
    const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    const span = Math.max(...r.footprint.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
    const tall = r.height > 25;
    return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, Math.max(30, (tall ? r.height * 1.1 : r.height * 1.4) + 12, span * 2.2), (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, tall ? -30 : -22, r.height * (tall ? 0.6 : 0.4)];
  }, id);
  if (v) views.push([name, ...v]);
}
{
  const v = await W(() => {
    for (const seg of MB.doc.list(MB.roads.SEGS)) {
      if (MB.zones.streetPack(seg.id) !== 'chi-flats') continue;
      const ps = MB.furniture.polesOn(seg).filter((p) => p.post);
      if (ps.length < 3) continue;
      const p = ps[1];
      return [p.x, p.y, 18, (Math.atan2(-p.nx, -p.ny) * 180) / Math.PI + 35, -12, 4];
    }
    return null;
  });
  if (v) views.push(['cobra-lamps', ...v]);
}
for (const [name, x, y, d, yaw, pitch, lift] of views) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [x, y, d, yaw, pitch, lift]);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(400);
  await shot('chi-' + name + '.png');
}
await t.done();
