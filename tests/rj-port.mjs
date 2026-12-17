// Fishing Port Towns (RURAL_JAPAN_PACKS_PLAN.md phase 4): every zone builds, only from the pack's
// own (or recycled) types, two or more of them, nothing over nine storeys or 30 m; funaya
// boathouses at the water's edge with the bay open at the back, a slipway down into the water and
// a fishing boat afloat at its foot; the fish market's concrete breakwater out past the shore with
// tetrapods along its sea side, a lighthouse at its end and boats moored along it; Japanese fishing
// boats in the boatyards; the 3D view draws it all without a clash; an older map picks the pack up
// (95 -> 96).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-port');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'rj-port';
// the first three streets run along the shore, the sea behind their north side
const ZONES = [['residential', 'medium'], ['industrial', 'medium'], ['industrial', 'low'], ['residential', 'estate'], ['residential', 'low'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'high'], ['residential', 'low']];
const CAP = [9, 30];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length };
}, PACK);
check('Fishing Port Towns is in the library with its three presets, filed under Japan > Nationwide', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Nationwide', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('port');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const shore = zi < 3, x0 = shore ? -520 + zi * 340 : -300 + ((zi - 3) % 2) * 340, y = shore ? 900 : 700 - Math.floor((zi - 3) / 2) * 160, len = 280;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + len, y }, null, z[0] === 'residential' && z[1] !== 'high' ? 'jp-lane' : 'jp-street');
      streets.push({ x: x0 + len / 2, y, use: z[0], density: z[1], shore });
    });
    MB.doc.add('water', { id: 'harbour', kind: 'harbor', polygon: [[-900, 924], [900, 924], [900, 1400], [-900, 1400]] });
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
for (let i = 0; i < 90; i++) {
  if (await W(() => window.__streets.every((s) => { const zs = new Set(MB.doc.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id)); return MB.doc.list('buildings').some((b) => { const l = MB.doc.get('lots', b.lot); return l && zs.has(l.zone); }); }))) break;
  await sleep(500);
}
const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    const tops = bs.map((b) => { const r = b.resolved; if (!r) return 0; return Math.max(r.height || 0, ...(r.sections || []).map((sc) => (sc.z || 0) + (sc.height || 0))); });
    out.push({ zone: s.use + '/' + s.density, n: bs.length, types: [...new Set(bs.map((b) => b.buildingType))], own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)), floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean), heights: tops.filter(Boolean) });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check("every building is one of the pack's types", got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAP[0] || o.h > CAP[1]);
check('nothing over nine storeys or 30 m', !over.length, over);

const water = await W(() => {
  const D = MB.doc, F = MB.furniture, B = MB.buildings, o = { funaya: 0, dryFunaya: 0, slips: 0, afloat: 0, markets: 0, breakwaters: 0, tetrapods: 0, lighthouses: 0, moored: 0, yards: 0, jpBoats: 0, otherBoats: 0 };
  for (const b of D.list('buildings')) {
    if (b.buildingType === 'rjp-funaya') {
      o.funaya++;
      if (!B.waterBehind(D.get('lots', b.lot))) o.dryFunaya++;
      const h = F.boathouse(b);
      if (h) { o.slips++; for (const p of h.props) if (p.t === 'boat' && B.wetAt(...h.world(p.u, p.v))) o.afloat++; }
    }
    if (b.buildingType === 'rjp-fish-market') {
      o.markets++;
      const y = F.yard(b);
      if (y && y.pier && y.pier.breakwater) {
        o.breakwaters++;
        for (const p of y.props) { if (p.t === 'tetrapod') o.tetrapods++; if (p.t === 'lighthouse') o.lighthouses++; if (p.t === 'boat' && p.style === 'jp-fishing') o.moored++; }
      }
    }
    if (b.buildingType === 'rjp-boatyard') {
      const y = F.yard(b);
      if (y) { o.yards++; for (const p of y.props) if (p.t === 'boat') { if (p.style === 'jp-fishing' || p.style === 'wrap') o.jpBoats++; else o.otherBoats++; } }
    }
  }
  return o;
});
console.log('water', JSON.stringify(water));
check('funaya stand only where the lot runs down to the water, each with its slipway and a boat afloat at its foot', water.funaya > 2 && water.dryFunaya === 0 && water.slips >= water.funaya * 0.8 && water.afloat >= water.slips * 0.8, water);
check('the fish market runs a breakwater out with tetrapods along it, a lighthouse at its end and boats moored', water.breakwaters > 0 && water.tetrapods >= water.breakwaters * 8 && water.lighthouses === water.breakwaters && water.moored > 0, water);
check('the boatyards hold Japanese fishing boats, no sailboats or lobster boats', water.yards === 0 || (water.jpBoats > 0 && water.otherBoats === 0), water);
const nets = await W(() => {
  const o = { sheds: 0, roomy: 0, racks: 0 };
  for (const b of MB.doc.list('buildings')) if (b.buildingType === 'rjp-net-shed') {
    o.sheds++;
    const y = MB.furniture.yard(b), n = y ? y.props.filter((p) => p.t === 'netrack').length : 0;
    if (n) o.roomy++;
    o.racks += n;
  }
  return o;
});
console.log('nets', JSON.stringify(nets));
const pines = await W(() => {
  const SEA = ['rjp-shore-house', 'rjp-rebuild', 'rjp-net-owner', 'rjp-hill-house', 'rjp-minshuku', 'rjp-hotel', 'rjp-fisher-row'], o = { seaLots: 0, rows: 0, pines: 0, wet: 0, at: null };
  for (const b of MB.doc.list('buildings')) if (SEA.includes(b.buildingType)) {
    const lot = MB.doc.get('lots', b.lot);
    if (!MB.buildings.waterBehind(lot)) continue;
    o.seaLots++;
    const ts = MB.treegen.forBuilding(b).filter((t) => t.species === 'japanese-black-pine' && t.src && t.src.index >= 500 && t.src.index < 1000);
    if (ts.length) { o.rows++; if (!o.at) o.at = [ts[0].x, ts[0].y, b.resolved.frontDir]; }
    o.pines += ts.length;
    o.wet += ts.filter((t) => MB.buildings.wetAt(t.x, t.y)).length;
  }
  return o;
});
console.log('pines', JSON.stringify(pines));
check('houses and inns whose lots run down to the sea plant black pines along the shore edge, none in the water', pines.seaLots === 0 || (pines.rows >= pines.seaLots * 0.5 && pines.wet === 0), pines);

check('net sheds dry their nets on racks out front', nets.sheds === 0 || (nets.roomy > 0 && nets.racks >= nets.roomy), nets);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const bays = await W(() => {
  const D = MB.doc, V = MB.view3d, fs = D.list('buildings').filter((b) => b.buildingType === 'rjp-funaya' && MB.furniture.boathouse(b));
  return { n: fs.length, open: fs.filter((b) => (V.facadeOf(b).wins || []).some((w) => w.role === 2.9 && w.w >= 2.4)).length };
});
check('each funaya with a slipway has its boat bay open at the back', bays.n > 0 && bays.open === bays.n, bays);
// each funaya's boat shed (furniture.js boathouse `shed`, view3d funayaShed) runs out from its back
// wall over the slipway and the boat, inside the house's width, its sea end out over the water
const sheds = await W(() => {
  const o = { n: 0, drawn: MB.view3d.stats.funayaSheds || 0, over: 0, covers: 0, inside: 0 };
  for (const b of MB.doc.list('buildings')) {
    const h = b.buildingType === 'rjp-funaya' && MB.furniture.boathouse(b);
    if (!h || !h.shed) continue;
    o.n++;
    const s = h.shed, be = MB.buildings.frontFrame(MB.doc.get('lots', b.lot)).ext(b.resolved.footprint);
    if (MB.buildings.wetAt(...h.world((s.u0 + s.u1) / 2, s.v1 - 0.3))) o.over++;
    if (s.v1 >= h.slip.v1 && (!h.props.length || s.v1 >= h.props[0].v + h.props[0].len / 2 - 0.01)) o.covers++;
    if (s.u0 >= be.u0 - 0.01 && s.u1 <= be.u1 + 0.01) o.inside++;
  }
  return o;
});
check('each funaya runs a boat shed out over the water, over its slipway and boat, inside the house\'s width', sheds.n > 0 && sheds.drawn >= 1 && sheds.over === sheds.n && sheds.covers === sheds.n && sheds.inside === sheds.n, sheds);
const ice = await W(() => {
  const o = { plants: 0, chutes: 0, legInProp: 0, at: null };
  for (const b of MB.doc.list('buildings')) if (b.buildingType === 'rjp-ice-plant') {
    o.plants++;
    const p = (MB.view3d.facadeOf(b).parts || []).find((q) => q.kind === 'ice-chute');
    if (!p) continue;
    o.chutes++;
    if (!o.at) o.at = [p.x, p.y, p.nx, p.ny];
    const lx = p.x + p.nx * 4.62, ly = p.y + p.ny * 4.62, y = MB.furniture.yard(b);
    if (y && y.props.some((q) => { const c = y.world(q.u, q.v); return Math.hypot(c[0] - lx, c[1] - ly) < Math.max(q.len || 1, q.w || 1) / 2 + 0.3; })) o.legInProp++;
  }
  return o;
});
console.log('ice', JSON.stringify(ice));
check('the ice plants run an ice chute out of the front wall, its leg clear of the yard', ice.plants === 0 || (ice.chutes >= ice.plants * 0.6 && ice.legInProp === 0), ice);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25, back = false) => {
  const c = await W(({ type, back }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint && (!back || MB.furniture.boathouse(x) || (MB.furniture.yard(x) || {}).pier) && (type !== 'rjp-net-shed' || ((MB.furniture.yard(x) || {}).props || []).some((p) => p.t === 'netrack')));
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, f = b.resolved.frontDir;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    return [mx, my, Math.atan2(f[0], f[1]) * 180 / Math.PI];
  }, { type, back });
  if (!c) return false;
  await W(({ c, dist, pitch, turn, back }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + (back ? 0 : 180) + turn, pitch), { c, dist, pitch, turn, back });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('rjp-funaya', 30, -18, 200, true)) await shot('port-funaya.png');
if (await focus('rjp-funaya', 30, -18, 20, true)) await shot('port-funaya-b.png');
if (await focus('rjp-funaya', 45, -75, 0, true)) await shot('port-funaya-top.png');
if (await focus('rjp-fish-market', 70, -25, 30, true)) await shot('port-breakwater.png');
if (await focus('rjp-boatyard', 30, -30, 20)) await shot('port-boatyard.png');
if (await focus('rjp-net-shed', 30, -24, 40)) await shot('port-netshed.png');
{
  const r = await W(() => {
    for (const b of MB.doc.list('buildings')) if (b.buildingType === 'rjp-net-shed') {
      const y = MB.furniture.yard(b), p = y && y.props.find((q) => q.t === 'netrack');
      if (p) { const f = b.resolved.frontDir; return [...y.world(p.u, p.v), Math.atan2(f[0], f[1]) * 180 / Math.PI]; }
    }
    return null;
  });
  if (r) {
    await W((r) => MB.view3d.lookAt(r[0], r[1], 7, r[2] + 150, -15), r);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('port-netrack.png');
    // close up (close-props.js netrack): the mesh, round floats on their rope, the head rope, lashings
    await W(() => MB.closeup.toggle(true));
    await W((r) => MB.view3d.lookAt(r[0], r[1], 4, r[2] + 150, -12), r);
    for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; }
    await sleep(900);
    await shot('port-netrack-close.png');
    const ps = await W(() => Object.assign({}, MB.closeProps.stats));
    check('the close level draws the drying nets\' mesh and floats', (ps.netrack || 0) >= 1, ps);
    await W(() => MB.closeup.toggle(false));
  }
}
if (ice.at) {
  const a = ice.at;
  await W((a) => MB.view3d.lookAt(a[0] + a[2] * 4, a[1] + a[3] * 4, 30, Math.atan2(-a[2], -a[3]) * 180 / Math.PI + 35, -3), a);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('port-ice-chute.png');
}
if (pines.at) {
  const f = pines.at[2];
  await W(({ p, f }) => MB.view3d.lookAt(p[0], p[1], 22, Math.atan2(f[0], f[1]) * 180 / Math.PI + 20, -18), { p: pines.at, f });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('port-pines.png');
}
if (await focus('rjp-shore-house', 22, -20, 30)) await shot('port-shore.png');
if (await focus('rjp-seafood-shop', 20, -15, -30)) await shot('port-seafood.png');
await W(() => MB.view3d.lookAt(-200, 880, 220, 160, -28));
await sleep(1500);
await shot('port-harbour.png');

// a black pine belt (greenery kind 'pine-belt', treegen.js FILL): painted anywhere, a dense stand
// of pruned black pines, whatever the pack's own trees
const belt = await W(() => {
  const D = MB.doc;
  D.transact('belt', () => D.add('greenery', { id: 'g-pinebelt', kind: 'pine-belt', polygon: [[560, -940], [700, -940], [700, -905], [560, -905]] }));
  const ts = MB.treegen.forArea(D.get('greenery', 'g-pinebelt')).filter((t) => t.src.source !== 'under');
  return { n: ts.length, pines: ts.filter((t) => t.species === 'japanese-black-pine').length, per100: Math.round((ts.length / (140 * 35)) * 1000) / 10 };
});
check('a pine belt is a dense stand of black pines', belt.n > 60 && belt.pines === belt.n && belt.per100 >= 1.5, belt);
await W(() => MB.view3d.lookAt(630, -922, 70, 200, -20));
for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await sleep(900);
await shot('port-pine-belt.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['rj-port'], d = MB.defaults.styleLibrary();
  w.version = 95;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^rjp-/.test(t.id))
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
check('an older map gets Fishing Port Towns, its types (the recycled ones too) and presets', mig.version >= 96 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
