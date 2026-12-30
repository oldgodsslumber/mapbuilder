// Regional Roadside Town (RURAL_JAPAN_PACKS_PLAN.md phase 5b): every zone builds, only from the
// pack's own (or recycled) types, two or more of them, nothing over eight storeys or 30 m; the
// shops of the bypass stand behind their car parks; carports over the paved fronts of the siding
// houses; the 3D view draws it all without a clash; an older map picks the pack up (97 -> 98).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-roadside');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'rj-roadside';
const ZONES = [['commercial', 'high'], ['commercial', 'medium'], ['commercial', 'low'], ['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high'], ['residential', 'low']];
const CAP = [8, 30];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length };
}, PACK);
check('Regional Roadside Town is in the library with its three presets, filed under Japan > Nationwide', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Nationwide', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('roadside');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -420 + (zi % 2) * 460, y = 760 - Math.floor(zi / 2) * 220, len = 400;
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
check('nothing over eight storeys or 30 m', !over.length, over);



const park = await W(() => {
  const D = MB.doc, B = MB.buildings, o = { boxes: 0, shallow: [] };
  for (const b of D.list('buildings')) {
    const ty = B.type(b.buildingType), l = D.get('lots', b.lot);
    if (!ty || !l || !b.resolved || !b.resolved.footprint || !(ty.fills || []).some((f) => f.biome === 'rj-roadside' && f.use === 'commercial')) continue;
    if (!['bigbox', 'shop', 'gas', 'restaurant'].includes(B.character(ty)) || ty.bigLot) continue;
    const fr = B.frontFrame(l), e = fr.ext(b.resolved.footprint);
    o.boxes++;
    if (e.v0 < 9) o.shallow.push(b.buildingType + ' ' + e.v0.toFixed(1));
  }
  return o;
});
check('the shops of the bypass stand behind their car parks (9 m or more of forecourt)', park.boxes > 10 && park.shallow.length <= park.boxes * 0.1, park);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const cp = await W(() => {
  const D = MB.doc, V = MB.view3d, o = { houses: 0, carports: 0, outLot: [] };
  for (const b of D.list('buildings')) {
    if (!/^rjr-(siding-house|new-house|show-house)$/.test(b.buildingType)) continue;
    o.houses++;
    const c = V.carportOf(b);
    if (!c) continue;
    o.carports++;
    const l = D.get('lots', b.lot);
    for (const [u, v] of [[c.u0, c.v0], [c.u1, c.v0], [c.u1, c.v1], [c.u0, c.v1]]) { const p = c.world(u, v); if (!MB.geom.pointInPoly(l.polygon, p[0], p[1])) { o.outLot.push(b.id); break; } }
  }
  return o;
});
console.log('carports', JSON.stringify(cp));
check('carports over the paved fronts of many of the houses, inside their lots', cp.houses > 10 && cp.carports >= cp.houses * 0.25 && !cp.outLot.length, cp);
const stor = await W(() => {
  const o = { sites: 0, rows: 0, boxes: 0, bad: 0 };
  for (const b of MB.doc.list('buildings')) if (b.buildingType === 'rjr-self-storage') {
    o.sites++;
    const y = MB.furniture.yard(b), cs = y ? y.props.filter((p) => p.t === 'container') : [];
    const lot = MB.doc.get('lots', b.lot), fp = b.resolved.footprint, plan = MB.industryPlan.of(b), rows = plan ? plan.lot.filter((a) => a.kind === 'unit row') : []; // (laid out by its plan: rows of units, js/industry-plan.js)
    if (cs.length || rows.length) o.rows++;
    o.boxes += cs.length + rows.reduce((s, a) => s + (a.n || 0), 0);
    for (const a of rows) { const r = a.rect; for (const [u, v] of [[r[0] + 0.05, r[1] + 0.05], [r[2] - 0.05, r[1] + 0.05], [r[2] - 0.05, r[3] - 0.05], [r[0] + 0.05, r[3] - 0.05]]) { const p = y.world(u, v); if (!MB.geom.pointInPoly(lot.polygon, p[0], p[1]) || MB.geom.pointInPoly(fp, p[0], p[1])) { o.bad++; break; } } }
    for (const c of cs) for (const [du, dv] of [[-3.03, -1.22], [3.03, -1.22], [3.03, 1.22], [-3.03, 1.22]]) { const p = y.world(c.u + du, c.v + dv); if (!MB.geom.pointInPoly(lot.polygon, p[0], p[1]) || MB.geom.pointInPoly(fp, p[0], p[1])) { o.bad++; break; } }
  }
  return o;
});
console.log('storage', JSON.stringify(stor));
check('the self-storage keeps rows of rental units behind its office, inside the lot', stor.sites === 0 || (stor.rows >= stor.sites * 0.5 && stor.bad === 0), stor);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W((type) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, f = b.resolved.frontDir;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    return [mx, my, Math.atan2(f[0], f[1]) * 180 / Math.PI];
  }, type);
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('rjr-siding-house', 24, -30, 25)) await shot('roadside-houses.png');
if (await focus('rjr-home-center', 110, -30, 20)) await shot('roadside-bypass.png');
if (await focus('rjr-drugstore', 70, -28, 25)) await shot('roadside-drugstore.png');
if (await focus('rjr-konbini', 40, -28, -25)) await shot('roadside-konbini.png');
if (await focus('rjr-funeral-hall', 50, -30, 25)) await shot('roadside-funeral.png');
if (await focus('rjr-logistics', 90, -30, 25)) await shot('roadside-industry.png');
if (await focus('rjr-self-storage', 30, -30, 160)) await shot('roadside-storage.png');
if (await focus('jp-roadside-gas', 22, -10, 30)) await shot('roadside-petrol.png');

// the batting centre: its hall on the car park, the tall net cage behind over the range (one is
// built on a lot of its own if the commercial street made none)
const bat = await W(() => {
  const D = MB.doc, B = MB.buildings;
  let b = D.list('buildings').find((x) => x.buildingType === 'rjr-batting' && MB.view3d.netsOf(x));
  const made = !b;
  if (!b) {
    D.transact('batting', () => {
      MB.roads.addRoad({ kind: 'free', x: 900, y: -600 }, { kind: 'free', x: 1000, y: -600 }, null, 'jp-street');
      const lot = { id: D.uid('lot', 'lots'), polygon: [[930, -592], [960, -592], [960, -536], [930, -536]], front: [[930, -592], [960, -592]] };
      D.add('lots', lot);
      B.create(lot, 'rjr-batting', true);
    });
    b = D.list('buildings').find((x) => x.buildingType === 'rjr-batting');
  }
  const N = b && MB.view3d.netsOf(b);
  if (!N) return { made, nets: false };
  const lot = D.get('lots', b.lot), c = N.f.world((N.u0 + N.u1) / 2, (N.v0 + N.v1) / 2);
  const corners = [[N.u0, N.v0], [N.u1, N.v0], [N.u1, N.v1], [N.u0, N.v1]].map(([u, v]) => N.f.world(u, v));
  return { made, nets: true, inLot: corners.every((p) => MB.geom.pointInPoly(lot.polygon, p[0], p[1])), depth: +(N.v1 - N.v0).toFixed(1), width: +(N.u1 - N.u0).toFixed(1), at: c, fd: b.resolved.frontDir };
});
console.log('batting', JSON.stringify(bat));
check('the batting centre keeps its net cage behind the hall, inside the lot', bat.nets && bat.inLot && bat.depth >= 12, bat);
if (bat.at) {
  await W((a) => MB.view3d.lookAt(a.at[0], a.at[1], 70, (Math.atan2(a.fd[0], a.fd[1]) * 180) / Math.PI + 180 + 35, -18), bat);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('roadside-batting.png');
}

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['rj-roadside'], d = MB.defaults.styleLibrary();
  w.version = 97;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^rjr-|^jp-roadside-gas$/.test(t.id))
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
check('an older map gets Regional Roadside Town, its types (the recycled ones too) and presets', mig.version >= 98 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
