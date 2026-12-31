// Okinawa Base Towns & Resort Coast (OKINAWA_PACKS_PLAN.md phase 5): every zone builds, only from
// the pack's own (or recycled) types, two or more of them, nothing over 13 storeys (42 m); foreign
// houses one storey under flat slabs on open lawns; the A-sign bars' neon with the licence placard;
// pools behind the resort villas; the used-car lot nearly full; the fuel depot's tanks inside their
// bund on the lot; Japanese trucks at the docks (port chassis allowed); the base fence's barbed-wire
// outriggers; the 3D view draws it all without a clash; an older map picks the pack up (78 -> 79).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('okinawa-coast');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'oki-coast';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
const CAP = [13, 42];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, fence: !!MB.fences.TYPES.find((f) => f.id === 'base-fence' && f.outrigger && f.height >= 2.5) };
}, PACK);
check('the coast pack is in the library with its three presets, filed under Japan > Okinawa > Central Okinawa', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Okinawa' && lib.place.city === 'Central Okinawa', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('the base fence is a fence style, 2.5 m+ with barbed-wire outriggers', lib.fence, lib);

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('coast');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -300 + (zi % 2) * 340, y = 900 - Math.floor(zi / 2) * 160;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 280, y }, null, z[0] === 'residential' && z[1] !== 'high' ? 'jp-lane' : 'jp-street');
      streets.push({ x: x0 + 140, y, use: z[0], density: z[1] });
    });
    // the base's edge: a base fence along a field to the south
    MB.doc.add('fences', { id: 'f-base', style: 'base-fence', points: [[-300, -200], [-100, -200], [-100, -120]] });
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
    out.push({
      zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAP[0] || o.h > CAP[1]);
check('nothing over 13 storeys or 42 m', !over.length, over);
const tall = got.find((g) => g.zone === 'commercial/high');
check('the resort strip has its tall end (hotels of 8+ storeys)', tall && Math.max(...tall.floors) >= 8, tall);

const sig = await W(() => {
  const D = MB.doc, by = (id) => D.list('buildings').filter((b) => b.buildingType === id && b.resolved);
  const fh = by('okc-foreign-house'), bars = by('okc-asign-bar'), villas = by('okc-resort-villa'), lots = by('okc-car-lot'), depots = by('okc-tank-farm');
  const flat = fh.filter((b) => b.resolved.floors === 1 && ['flat', 'parapet'].includes(b.resolved.roof)).length;
  const neon = bars.filter((b) => b.resolved.features.includes('neon')).length;
  // (a villa's yard is laid out as areas, js/home-plan.js: its pool is drawn with a deck round it, both held to the lot)
  const poolOf = (g) => { const q = g && g.props.find((p) => p.t === 'pool' || (p.t === 'home' && p.k === 'pool')); if (!q) return null; const e = q.deck || q.rect || [q.u0, q.v0, q.u1, q.v1]; return { u0: e[0], v0: e[1], u1: e[2], v1: e[3] }; };
  const pools = villas.filter((b) => poolOf(MB.garden.of(b))).length;
  // a pool inside its lot, clear of the house
  const poolBad = villas.filter((b) => { const g = MB.garden.of(b), p = poolOf(g), l = D.get('lots', b.lot); if (!p) return false; return [[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]].some(([u, v]) => { const q = g.world(u, v); return !MB.geom.pointInPoly(l.polygon, q[0], q[1]) || MB.geom.pointInPoly(b.resolved.footprint, q[0], q[1]); }); }).length;
  const carFill = lots.map((b) => { const p = MB.furniture.pad(b); return p ? [p.stalls.length, p.props.filter((o) => o.t === 'car').length] : null; });
  const tanks = depots.map((b) => { const p = MB.industryPlan.of(b), at = p && p.lot.find((a) => a.m === 'fueltank'); if (at) { const F = MB.buildings.frontFrame(D.get('lots', b.lot)), rm = MB.lotPlan.roomOf(D.get('lots', b.lot).polygon.map(F.local), F.len), r = at.rect, B0 = p.building; return { n: (at.fit || []).length, out: r[0] < rm[0] - 0.1 || r[2] > rm[1] + 0.1 || r[1] < -0.1 || r[3] > rm[2] + 0.1, onHouse: (at.fit || []).some((q) => q[0] < B0[2] + 2 && q[2] > B0[0] - 2 && q[1] < B0[3] + 2 && q[3] > B0[1] - 2) }; } const S = MB.view3d.storageTanks(b), l = D.get('lots', b.lot); return S ? { n: S.tanks.length, out: S.bund.some((q) => !MB.geom.pointInPoly(l.polygon, q[0], q[1])), onHouse: S.tanks.some((tk) => MB.geom.nearestOnPoly([...b.resolved.footprint, b.resolved.footprint[0]], tk.x, tk.y).d < tk.r + 2) } : null; });
  // Japanese trucks: none of the US trailers at any dock
  const trucks = D.list('buildings').map((b) => MB.furniture.yard(b)).filter(Boolean).flatMap((y) => y.trailers || []);
  return { fh: fh.length, flat, bars: bars.length, neon, villas: villas.length, pools, poolBad, carFill, tanks, trucks: trucks.map((x) => x.kind || 'us') };
});
console.log('sig', JSON.stringify(sig));
check('foreign houses: one storey under a flat slab', sig.fh >= 2 && sig.flat === sig.fh, sig);
check('every A-sign bar carries its neon', sig.bars >= 2 && sig.neon === sig.bars, sig);
check('pools behind most resort villas, inside the lot and off the house', sig.villas >= 1 && sig.pools >= Math.ceil(sig.villas * 0.5) && sig.poolBad === 0, sig);
check('the used-car lots are nearly full', sig.carFill.length >= 1 && sig.carFill.every((c) => c && c[0] >= 5 && c[1] >= c[0] * 0.6), sig.carFill);
check('every fuel depot has its tanks inside a bund on its own lot, clear of the office', sig.tanks.length >= 1 && sig.tanks.every((x) => x && x.n >= 2 && !x.out && !x.onHouse), sig.tanks);
check('only Japanese trucks at the docks', sig.trucks.every((k) => k !== 'us'), sig.trucks);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.trees > 30 && clash.props > 30 && clashOk(clash), clashBad(clash));
const recs = await W(() => MB.view3d.neons().length);
check('the neon signs are drawn', recs >= sig.neon, { recs, neon: sig.neon });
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
if (await focus('okc-foreign-house', 34, -32, 25)) await shot('coast-foreign-house.png');
// a street-wall front: from over the street's middle, looking at the face (not from inside the row across)
const facade = async (type, pitch, turn) => {
  const c = await W(({ type }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, zn = MB.doc.get('zones', MB.doc.get('lots', b.lot).zone), sg = MB.roads.geo(MB.doc.get('roads.segments', zn.segment)).poly;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length, np = MB.geom.nearestOnPoly(sg, mx, my);
    const f = MB.geom.nearestOnPoly([...fp, fp[0]], np.x, np.y), d = Math.hypot(np.x - f.x, np.y - f.y) || 1;
    return [f.x, f.y, Math.atan2((f.x - np.x) / d, (f.y - np.y) / d) * 180 / Math.PI, d];
  }, { type });
  if (!c) return false;
  await W(({ c, pitch, turn }) => MB.view3d.setCamera({ x: c[0], y: c[1], z: MB.terrain.heightAt(c[0], c[1]) + 3.6, yaw: c[2] + turn, pitch, dist: (c[3] / Math.cos((pitch * Math.PI) / 180) / Math.cos((turn * Math.PI) / 180)) * 0.95 }), { c, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await facade('okc-asign-bar', -4, 35)) await shot('coast-asign-bar.png');
if (await focus('okc-resort-villa', 40, -42, 160)) await shot('coast-villa-pool.png');
if (await focus('okc-car-lot', 36, -34, 20)) await shot('coast-car-lot.png');
if (await focus('okc-tank-farm', 90, -32, 160)) await shot('coast-tank-farm.png');
if (await focus('okc-resort-hotel', 120, -22, 20)) await shot('coast-resort-hotel.png');
await W(() => MB.view3d.lookAt(-150, -200, 9, 150, -12));
await sleep(1500);
await shot('coast-base-fence.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['oki-coast'], d = MB.defaults.styleLibrary();
  w.version = 78;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^okc-/.test(t.id))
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
check('an older map gets the coast pack, its types (the recycled ones too) and presets', mig.version >= 79 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
