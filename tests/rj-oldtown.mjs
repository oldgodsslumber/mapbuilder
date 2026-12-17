// Castle & Post Towns (RURAL_JAPAN_PACKS_PLAN.md phase 2): every zone builds, only from the pack's
// own (or recycled) types, two or more of them, nothing over fourteen storeys or 44 m; the machiya
// streets wall to wall with lattice fronts, a pent roof and mushiko upstairs; the black kura-zukuri
// under heavy ridges; the brewer's cedar ball; samurai houses behind black board fences; wooden
// lanterns on the preserved shopping streets; the new trees; the 3D view draws it all without a
// clash; an older map picks the pack up (93 -> 94).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-oldtown');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'rj-oldtown';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high'], ['commercial', 'low']];
const CAP = [14, 44];
const TREES = ['weeping-cherry', 'weeping-willow'];

const lib = await W(({ PACK, TREES }) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK), V = MB.defaults.vocab;
  return {
    pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length,
    trees: TREES.filter((s) => !MB.trees.SPECIES.some((x) => x.id === s)), walls: ['kuro-shikkui', 'namako'].every((m) => V.wallMaterials.includes(m)), mushiko: V.windowStyles.includes('mushiko'), fence: MB.fences.TYPES.some((f) => f.id === 'kuroita-bei'),
  };
}, { PACK, TREES });
check('Castle & Post Towns is in the library with its three presets, filed under Japan > Nationwide', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Nationwide', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('its trees, walls, mushiko window and black board fence are registered', !lib.trees.length && lib.walls && lib.mushiko && lib.fence, lib);

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('oldtown');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -300 + (zi % 2) * 340, y = 900 - Math.floor(zi / 2) * 160, len = 280;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + len, y }, null, z[0] === 'residential' && z[1] !== 'high' ? 'jp-lane' : 'jp-street');
      streets.push({ x: x0 + len / 2, y, use: z[0], density: z[1] });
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
await sleep(4500);
for (let i = 0; i < 40; i++) {
  if (await W(() => window.__streets.every((s) => { const zs = new Set(MB.doc.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id)); return MB.doc.list('buildings').some((b) => { const l = MB.doc.get('lots', b.lot); return l && zs.has(l.zone); }); }))) break;
  await sleep(500);
}
const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    const tops = bs.map((b) => { const r = b.resolved; if (!r) return 0; return Math.max(r.height || 0, ...(r.sections || []).map((sc) => (sc.z || 0) + (sc.height || 0))); });
    out.push({
      zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: tops.filter(Boolean),
      tile: bs.filter((b) => b.resolved && /kawara|kayabuki/.test(b.resolved.roofMaterial || '')).length,
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check("every building is one of the pack's types", got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAP[0] || o.h > CAP[1]);
check('nothing over fourteen storeys or 44 m', !over.length, over);
const all = got.reduce((s, g) => s + g.n, 0), tile = got.reduce((s, g) => s + g.tile, 0);
check('tile on most of the roofs', tile > all * 0.5, { tile, all });

const fronts = await W(() => {
  const D = MB.doc, V = MB.view3d, B = MB.buildings;
  const mach = D.list('buildings').filter((b) => ['rjo-machiya-shop', 'rjo-machiya-house', 'rjo-brewer'].includes(b.buildingType) && b.resolved);
  let mushiko = 0, flush = 0;
  for (const b of mach) {
    const f = V.facadeOf ? V.facadeOf(b) : null;
    if (f && (f.wins || []).filter((w) => w.w > 1.2 && w.h < 0.75).length >= 2) mushiko++;
    const l = D.get('lots', b.lot), zn = D.get('zones', l.zone), sg = MB.roads.geo(D.get('roads.segments', zn.segment)).poly;
    const dmin = Math.min(...b.resolved.footprint.map((p) => MB.geom.nearestOnPoly(sg, p[0], p[1]).d));
    if (dmin < MB.roads.dims(D.get('roads.segments', zn.segment)).roadway / 2 + 4.5) flush++;
  }
  const kura = D.list('buildings').filter((b) => b.buildingType === 'rjo-kura-shop' && b.resolved);
  const sam = D.list('buildings').filter((b) => b.buildingType === 'rjo-samurai-house' && b.resolved);
  const black = sam.filter((b) => { const g = MB.garden.of(b); return g && g.fenceStyles.includes('kuroita-bei'); }).length;
  return { mach: mach.length, mushiko, flush, kura: kura.length, kuro: kura.filter((b) => b.resolved.wallMaterial === 'kuro-shikkui').length, sam: sam.length, black };
});
console.log('fronts', JSON.stringify(fronts));
const eaves = await W(() => {
  const D = MB.doc, mach = D.list('buildings').filter((b) => ['rjo-machiya-shop', 'rjo-machiya-house'].includes(b.buildingType) && b.resolved && b.resolved.ridge && b.resolved.frontDir);
  const along = mach.filter((b) => { const [p, q] = b.resolved.ridge, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, f = b.resolved.frontDir; return Math.abs(((q[0] - p[0]) * f[0] + (q[1] - p[1]) * f[1]) / L) < 0.3; }).length;
  return { n: mach.length, along };
});
check('the machiya turn their eaves to the street (ridges along it)', eaves.n > 6 && eaves.along >= eaves.n * 0.9, eaves);
check('the machiya stand flush to the street', fronts.mach > 6 && fronts.flush >= fronts.mach * 0.9, fronts);
check('the kura-zukuri are in black plaster; the samurai houses behind black board fences', fronts.kura > 0 && fronts.kuro === fronts.kura && fronts.sam > 0 && fronts.black >= fronts.sam * 0.5, fronts);
const lamps = await W(() => {
  const o = { lantern: 0, wood: 0 };
  for (const seg of MB.doc.list(MB.roads.SEGS)) for (const p of MB.furniture.polesOn(seg)) { if (p.post === 'jp-lantern') o.lantern++; else if (!p.post && !p.wide) o.wood++; }
  return o;
});
check('wooden lanterns on the shopping streets, concrete poles elsewhere', lamps.lantern > 10 && lamps.wood > 10, lamps);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const fac = await W(() => {
  const D = MB.doc, V = MB.view3d, mach = D.list('buildings').filter((b) => ['rjo-machiya-shop', 'rjo-machiya-house'].includes(b.buildingType) && b.resolved);
  let mushiko = 0;
  for (const b of mach) { const f = V.facadeOf ? V.facadeOf(b) : null; if (f && (f.wins || []).filter((w) => w.w > 1.2 && w.h < 0.75).length >= 2) mushiko++; }
  let buckets = 0, front = 0, inns = 0, oversail = 0;
  for (const b of D.list('buildings')) {
    if (b.buildingType !== 'rjo-post-inn' || !b.resolved || b.resolved.floors < 2) continue;
    inns++;
    const f = V.facadeOf ? V.facadeOf(b) : null;
    if (f && (f.street || []).some((q) => q.k === 'dashi-bari')) oversail++;
  }
  for (const b of D.list('buildings')) {
    if (!/^rjo-(machiya-shop|machiya-house|kura-shop|post-inn)$/.test(b.buildingType) || !b.resolved) continue;
    front++;
    const f = V.facadeOf ? V.facadeOf(b) : null;
    if (f && (f.street || []).some((q) => q.k === 'fire-buckets')) buckets++;
  }
  const low = mach.filter((b) => b.resolved.floors === 2 && b.resolved.lowUpper && b.resolved.height < 2 * (B => B.floorHeight)(MB.buildings.type(b.buildingType)) - 0.4).length, two = mach.filter((b) => b.resolved.floors === 2).length;
  return { n: mach.length, mushiko, front, buckets, inns, oversail, low, two };
});
console.log('mushiko', JSON.stringify(fac));
check('the machiya have mushiko across their low upper floors', fac.mushiko >= fac.n * 0.7, fac);
const chans = await W(() => ({ list: MB.view3d.channels(), lanes: MB.doc.list('roads.segments').filter((sg) => MB.roads.type(sg).shoulder >= 0.45 && MB.zones.streetPack(sg.id) === 'rj-oldtown' && MB.doc.list('zones').some((z) => z.segment === sg.id && z.use !== 'industrial')).length }));
console.log('channels', JSON.stringify(chans));
check('a stone water channel down one side of the old-town lanes, bridged at the doors', chans.lanes === 0 || (chans.list.filter((c) => c.pack === 'rj-oldtown').length === chans.lanes && chans.list.some((c) => c.slabs > 0)), chans);
check('the machiya have a low upper floor (zushi-nikai), their eaves brought down with it', fac.two > 0 && fac.low === fac.two, fac);
check("the post-town inns' upper floors oversail the street on beam ends (dashi-bari)", fac.inns === 0 || fac.oversail === fac.inns, fac);
check('fire buckets stacked against some of the old fronts, not most', fac.front < 6 || (fac.buckets >= 1 && fac.buckets <= fac.front * 0.5), fac);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W(({ type }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, zn = MB.doc.get('zones', MB.doc.get('lots', b.lot).zone), sg = MB.roads.geo(MB.doc.get('roads.segments', zn.segment)).poly;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length, np = MB.geom.nearestOnPoly(sg, mx, my), nl = Math.hypot(np.x - mx, np.y - my) || 1;
    return [mx, my, Math.atan2((np.x - mx) / nl, (np.y - my) / nl) * 180 / Math.PI];
  }, { type });
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('rjo-machiya-shop', 30, -30, 35)) await shot('oldtown-machiya.png');
if (await focus('rjo-kura-shop', 30, -30, -30)) await shot('oldtown-kura.png');
if (await focus('rjo-brewer', 16, -10, 30)) await shot('oldtown-brewer.png');
if (await focus('rjo-samurai-house', 36, -28, 20)) await shot('oldtown-samurai.png');
if (await focus('rjo-post-inn', 28, -28, -30)) await shot('oldtown-inn.png');
{
  // from the street, looking up under an inn's oversail
  const g = await W(() => {
    const bs = MB.doc.list('buildings').filter((b) => b.buildingType === 'rjo-post-inn' && b.resolved && b.resolved.floors >= 2 && !/kayabuki/.test(b.resolved.roofMaterial || ''));
    const b = bs[Math.floor(bs.length / 3)];
    if (!b) return null;
    const fp = b.resolved.footprint, f = b.resolved.frontDir, cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cy = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    let d = 0;
    for (const p of fp) d = Math.max(d, (p[0] - cx) * f[0] + (p[1] - cy) * f[1]);
    return [cx + f[0] * (d + 0.3), cy + f[1] * (d + 0.3), f];
  });
  if (g) {
    await W(([x, y, f]) => MB.view3d.setCamera({ x, y, z: MB.terrain.groundAt(x, y) + 2.6, yaw: Math.atan2(-f[0], -f[1]) * 180 / Math.PI + 48, pitch: 14, dist: 4.4 }), g); // (eye height in the lane, looking up)
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('oldtown-inn-close.png');
  }
}
if (await focus('rjo-kura-museum', 30, -20, 20)) await shot('oldtown-museum.png');
{
  // a water channel with its slab bridges
  const g = await W(() => { const c = MB.view3d.channels().filter((q) => q.slabs > 0)[0]; return c ? c.at : null; });
  if (g) {
    await W(([x, y, nx, ny]) => MB.view3d.lookAt(x, y, 7, Math.atan2(ny, -nx) * 180 / Math.PI - 15, -24), g);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('oldtown-channel.png');
  }
}
{
  // a stack of fire buckets
  const g = await W(() => { for (const b of MB.doc.list('buildings')) { const q = ((MB.view3d.facadeOf(b) || {}).street || []).find((x) => x.k === 'fire-buckets'); if (q) return [q.x, q.y, b.resolved.frontDir]; } return null; });
  if (g) {
    await W(([x, y, f]) => MB.view3d.lookAt(x, y, 5, Math.atan2(-f[0], -f[1]) * 180 / Math.PI + 35, -12), g);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('oldtown-fire-buckets.png');
  }
}
await W(() => MB.view3d.lookAt(-100, 500, 160, 200, -30));
await sleep(1500);
await shot('oldtown-streets.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['rj-oldtown'], d = MB.defaults.styleLibrary();
  w.version = 93;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^rjo-/.test(t.id))
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !packs.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !packs.includes(p.biome));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: packs.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    presets: lib.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
  };
});
check('an older map gets Castle & Post Towns, its types (the recycled ones too) and presets', mig.version >= 94 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
