// Satoyama Farm Villages (RURAL_JAPAN_PACKS_PLAN.md phase 1): every zone builds, only from the
// pack's own (or recycled) types, two or more of them, nothing over five storeys or 26 m (the rice
// silo the tallest); the old farmhouses under tall thatch or tile roofs, a kura and a work yard; the
// headman's gatehouse; the paddy farms on a long lone road, mostly farmsteads, paddies to the edge;
// the Satoyama trees; the 3D view draws it all without a clash; an older map picks the pack up
// (92 -> 93).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-satoyama');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'rj-satoyama';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high'], ['residential', 'estate']];
const CAP = [5, 26];
const TREES = ['sugi', 'hinoki', 'bamboo', 'persimmon', 'konara-oak', 'japanese-red-pine', 'tea-bush'];

const lib = await W(({ PACK, TREES }) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return {
    pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length,
    trees: TREES.filter((s) => !MB.trees.SPECIES.some((x) => x.id === s)), thatch: MB.defaults.vocab.roofMaterials.includes('kayabuki'), terrace: MB.fences.TYPES.some((f) => f.id === 'stone-terrace'),
  };
}, { PACK, TREES });
check('Satoyama Farm Villages is in the library with its three presets, filed under Japan > Nationwide', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Nationwide', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('its trees, thatch and stone terrace wall are registered', !lib.trees.length && lib.thatch && lib.terrace, lib);

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('satoyama');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      // (the paddy farms: a long road of their own well away from the rest)
      const farm = z[0] === 'industrial' && z[1] === 'low';
      const x0 = farm ? -700 : -300 + (zi % 2) * 340, y = farm ? -700 : 900 - Math.floor(zi / 2) * 160, len = farm ? 600 : 280;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + len, y }, null, z[0] === 'residential' ? 'jp-lane' : 'jp-street');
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
      farms: bs.filter((b) => b.resolved && b.resolved.farmstead).length,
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
check('nothing over five storeys or 26 m', !over.length, over);
const farm = got.find((g) => g.zone === 'industrial/low');
check('the paddy farms on their long road are mostly farmsteads', farm.n > 0 && farm.farms > farm.n * 0.6, farm);
const all = got.reduce((s, g) => s + g.n, 0), tile = got.reduce((s, g) => s + g.tile, 0);
check('tile or thatch on a good share of the roofs', tile > all * 0.3, { tile, all });

const homes = await W(() => {
  const D = MB.doc, bs = D.list('buildings').filter((b) => ['rjs-minka', 'rjs-headman'].includes(b.buildingType) && b.resolved);
  let thatch = 0, kura = 0, yard = 0, gate = 0, heads = 0, steep = 0;
  for (const b of bs) {
    const r = b.resolved;
    if (r.roofMaterial === 'kayabuki') thatch++;
    if (b.buildingType === 'rjs-headman') { heads++; if (r.gatehouse) gate++; }
    const g = MB.garden.of(b);
    if (g && g.props.some((p) => p.t === 'kura')) kura++;
    if (g && g.props.some((p) => p.t === 'woodpile' || (p.t === 'patio' && p.mat === 'earth'))) yard++;
    if (MB.buildings.type(b.buildingType).roofPitch > 1.2) steep++;
  }
  const allMinka = D.list('buildings').filter((b) => b.buildingType === 'rjs-minka' && b.resolved).length;
  return { n: bs.length, thatch, kura, yard, gate, heads, steep, allMinka };
});
console.log('homes', JSON.stringify(homes));
check('the old farmhouses: some thatched, steep roofs, a kura and a work yard at most', homes.n > 4 && homes.thatch >= 1 && homes.steep === homes.n && homes.kura >= homes.n * 0.4 && homes.yard >= homes.n * 0.4, homes);
check("the headman's house stands behind its gatehouse", homes.heads === 0 || homes.gate >= 1, homes);

const paddy = await W(() => {
  const D = MB.doc, farms = D.list('buildings').filter((b) => b.buildingType === 'rjs-paddy-farm' && b.resolved && b.resolved.farmstead);
  return farms.map((b) => { const y = MB.furniture.yard(b), fs = b.resolved.farmstead; return { season: y && y.season, fields: y ? y.fields.filter((f) => /paddy|rice/.test(f.k)).length : 0, rows: y ? (y.props || []).filter((p) => p.t === 'ricerow' || p.t === 'hazekake').length : 0, channels: y ? (y.props || []).filter((p) => p.t === 'channel').length : 0, terraced: !!(y && y.terraced && y.terraced.length), house: !!fs.house, wall: (b.resolved.sections || []).find((sc) => sc.id === 'farmhouse')?.wallMaterial, silo: (b.resolved.sections || []).some((sc) => sc.id === 'silo'), fences: (y && y.fences.length) || 0 }; });
});
console.log('paddy', JSON.stringify(paddy.slice(0, 4)));
check('the paddy farms: paddies with rice or drying racks, a minka farmhouse, no silo', paddy.length > 0 && paddy.every((p) => p.fields >= 4 && p.rows > 0 && p.house && /^jp-/.test(p.wall || '') && !p.silo), paddy);
check('a concrete irrigation channel down the middle levee of the flat paddy farms', paddy.filter((p) => !p.terraced && p.fields >= 4).some((p) => p.channels > 0), paddy.map((p) => [p.fields, p.channels, p.terraced]));
const sp = await W((TREES) => {
  const seen = {};
  for (const tr of MB.treegen.inBox([-2000, -2000, 2000, 2000])) if (TREES.includes(tr.species)) seen[tr.species] = (seen[tr.species] || 0) + 1;
  return seen;
}, TREES);
console.log('species', JSON.stringify(sp));
const holy = await W(() => {
  const D = MB.doc, sh = D.list('buildings').filter((b) => b.buildingType === 'jp-shrine-small' && b.resolved), tp = D.list('buildings').filter((b) => b.buildingType === 'jp-temple' && b.resolved);
  return { shrines: sh.length, torii: sh.filter((b) => (b.resolved.sections || []).some((sc) => sc.structure === 'torii')).length, lanterns: sh.filter((b) => (b.resolved.sections || []).filter((sc) => sc.structure === 'stone-lantern').length === 2).length, temples: tp.length, gates: tp.filter((b) => b.resolved.gatehouse).length, steeples: sh.concat(tp).filter((b) => (b.resolved.features || []).includes('steeple')).length };
});
console.log('holy', JSON.stringify(holy));
check('the village shrine stands behind its torii (stone lanterns on the approach where there is room), the temple behind its gate, no steeples', holy.shrines > 0 && holy.torii === holy.shrines && holy.lanterns >= 1 && holy.temples > 0 && holy.gates >= 1 && !holy.steeples, holy);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.trees > 30 && clash.props > 30 && clashOk(clash), clashBad(clash));
const chans = await W(() => ({ list: MB.view3d.channels().filter((c) => c.pack === 'rj-satoyama'), lanes: MB.doc.list('roads.segments').filter((sg) => MB.roads.type(sg).shoulder >= 0.45 && MB.zones.streetPack(sg.id) === 'rj-satoyama' && MB.doc.list('zones').some((z) => z.segment === sg.id && z.use !== 'industrial')).length }));
console.log('channels', JSON.stringify(chans));
check('a concrete irrigation channel down one side of the village lanes, bridged at the farm gateways', chans.list.length === chans.lanes && (chans.lanes === 0 || chans.list.some((c) => c.slabs > 0)), chans);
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
{
  // a paddy's irrigation channel, close
  const g = await W(() => {
    for (const b of MB.doc.list('buildings')) {
      if (b.buildingType !== 'rjs-paddy-farm') continue;
      const y = MB.furniture.yard(b), c = y && (y.props || []).find((p) => p.t === 'channel');
      if (c) { const a = y.world(c.u, c.v), e = y.world(c.u, c.v + 3); return [a[0], a[1], e[0] - a[0], e[1] - a[1]]; }
    }
    return null;
  });
  if (g) {
    await W(([x, y, tx, ty]) => MB.view3d.setCamera({ x, y, z: MB.terrain.groundAt(x, y) + 0.5, yaw: Math.atan2(tx, ty) * 180 / Math.PI + 25, pitch: -25, dist: 6 }), g);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('satoyama-paddy-channel.png');
  }
}
{
  // a channel bridged at a farm gateway
  const g = await W(() => { const c = MB.view3d.channels().filter((q) => q.pack === 'rj-satoyama' && q.slabs > 0)[0]; return c ? c.at : null; });
  if (g) {
    await W(([x, y, nx, ny]) => MB.view3d.lookAt(x, y, 8, Math.atan2(ny, -nx) * 180 / Math.PI - 15, -26), g);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('satoyama-channel.png');
  }
}
if (await focus('rjs-minka', 34, -32, 30)) await shot('satoyama-minka.png');
if (await focus('rjs-headman', 40, -30, -20)) await shot('satoyama-headman.png');
if (await focus('rjs-tin-cottage', 24, -28, 25)) await shot('satoyama-tin.png');
if (await focus('rjs-paddy-farm', 90, -28, 20)) await shot('satoyama-paddies.png');
if (await focus('rjs-rice-silo', 70, -22, 30)) await shot('satoyama-silo.png');
// the tea factory (save 108): a ridge ventilator on every one (built on a lot of its own if the
// zones made none)
const tf = await W(() => {
  const D = MB.doc, B = MB.buildings;
  if (!D.list('buildings').some((x) => x.buildingType === 'rjs-tea-factory')) D.transact('tea-factory', () => {
    MB.roads.addRoad({ kind: 'free', x: 900, y: -900 }, { kind: 'free', x: 1000, y: -900 }, null, 'jp-street');
    const lot = { id: D.uid('lot', 'lots'), polygon: [[930, -892], [962, -892], [962, -866], [930, -866]], front: [[930, -892], [962, -892]] };
    D.add('lots', lot);
    B.create(lot, 'rjs-tea-factory', true);
  });
  const bs = D.list('buildings').filter((x) => x.buildingType === 'rjs-tea-factory' && x.resolved);
  return { n: bs.length, vents: bs.filter((b) => b.resolved.features.includes('ridge-vent')).length, stacks: bs.filter((b) => b.resolved.features.includes('smokestack')).length };
});
check('the tea factory carries a ridge ventilator', tf.n >= 1 && tf.vents === tf.n, tf);
if (await focus('rjs-tea-factory', 36, -34, -50)) await shot('satoyama-tea-factory.png');
// the town petrol station (jp-town-gas, on a double lot): its canopy beside the shop over the
// forecourt, inside the lot, clear of the shop and of the yard's signs and props
const gas = await W(() => {
  const D = MB.doc, B = MB.buildings, G = MB.geom;
  let b = D.list('buildings').find((x) => x.buildingType === 'jp-town-gas');
  const made = !b;
  if (!b) {
    D.transact('town-gas', () => {
      MB.roads.addRoad({ kind: 'free', x: 900, y: -1000 }, { kind: 'free', x: 1000, y: -1000 }, null, 'jp-street');
      const lot = { id: D.uid('lot', 'lots'), big: true, polygon: [[930, -992], [958, -992], [958, -972], [930, -972]], front: [[930, -992], [958, -992]] };
      D.add('lots', lot);
      B.create(lot, 'jp-town-gas', true);
    });
    b = D.list('buildings').find((x) => x.buildingType === 'jp-town-gas');
  }
  // (a station laid out on its lot, js/fuel-plan.js: the canopy where its plan has it)
  const L = b && b.resolved && b.resolved.lot;
  if (L && L.fuel) {
    const lot = D.get('lots', b.lot), f = B.frontFrame(lot), c = L.canopy, w = L.building, rect = c && [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]].map((p) => f.world(...p)), y = MB.furniture.yard(b);
    if (!c) return { made, canopy: false, plan: L.layout };
    const near = (p) => G.pointInPoly(lot.polygon, ...p) || G.nearestOnPoly([...lot.polygon, lot.polygon[0]], ...p).d < 0.25;
    return { made, canopy: true, planned: true, islands: L.pumps.length, inLot: rect.every(near), clearShop: c[0] >= w[2] - 0.05 || c[2] <= w[0] + 0.05 || c[1] >= w[3] - 0.05 || c[3] <= w[1] + 0.05, inside: ((y && y.signs) || []).filter((o) => G.pointInPoly(rect, ...y.world(o.u, o.v))).map((o) => o.t), c, w };
  }
  const C = b && MB.view3d.gasCanopy(b);
  if (!C) return { made, canopy: false, w: b && D.get('lots', b.lot).polygon };
  const lot = D.get('lots', b.lot), P = (u, v) => [C.cx + C.t[0] * u + C.n[0] * v, C.cy + C.t[1] * u + C.n[1] * v];
  const rect = [P(-C.hw, -C.hd), P(C.hw, -C.hd), P(C.hw, C.hd), P(-C.hw, C.hd)];
  const inLot = rect.every((p) => G.pointInPoly(lot.polygon, p[0], p[1]));
  const fp = b.resolved.footprint, clearShop = !fp.some((p) => G.pointInPoly(rect, p[0], p[1])) && !rect.some((p) => G.pointInPoly(fp, p[0], p[1]));
  const y = MB.furniture.yard(b), inside = [];
  for (const o of [...((y && y.props) || []), ...((y && y.signs) || [])]) { const q = y.world(o.u, o.v); if (G.pointInPoly(rect, q[0], q[1])) inside.push(o.t); }
  return { made, canopy: true, islands: C.islands, hw: +C.hw.toFixed(2), hd: +C.hd.toFixed(2), inLot, clearShop, inside, at: [C.cx, C.cy], n: C.n };
});
console.log('town gas', JSON.stringify(gas));
check('the town petrol station: its canopy beside the shop over the forecourt, in the lot, nothing of the yard under it', gas.canopy && gas.inLot && gas.clearShop && gas.inside.length === 0 && gas.islands >= 1, gas);
if (await focus('jp-town-gas', 26, -24, 30)) await shot('satoyama-town-gas.png');
if (await focus('jp-shrine-small', 30, -22, 15)) await shot('satoyama-shrine.png');
if (await focus('jp-temple', 44, -28, -15)) await shot('satoyama-temple.png');
await W(() => MB.view3d.lookAt(-140, 820, 220, 200, -30));
await sleep(1500);
await shot('satoyama-hamlet.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['rj-satoyama'], d = MB.defaults.styleLibrary();
  w.version = 92;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^rjs-|^jp-roadside|^jp-school$|^jp-shrine-small$|^jp-temple$/.test(t.id))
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
check('an older map gets the Satoyama pack, its types (the recycled ones too) and presets', mig.version >= 93 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
