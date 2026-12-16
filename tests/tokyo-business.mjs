// Tokyo Business Core (TOKYO_PACKS_PLAN.md phase 4): every zone builds, only from the pack's own
// (or recycled) types; each zone keeps under the plan's height cap; the 31 m blocks line up at the
// old height line (8 x 3.8 m or 9 x 3.45 m); the podium towers stand on a stone podium that also
// tops out near 31 m, the glass tower set back above it (J7, buildings.js r.podium, view3d's cut);
// nothing drawn passes through anything else; an older map picks the pack up (migration 71 -> 72).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-business');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'tky-marunouchi';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// the plan's cap table: [storeys, metres of wall]
const CAPS = {
  'residential/estate': [3, 12], 'residential/low': [6, 20], 'residential/medium': [12, 38], 'residential/high': [45, 160],
  'commercial/low': [8, 31], 'commercial/medium': [9, 34], 'commercial/high': [40, 180],
  'office/low': [8, 31], 'office/medium': [9, 34], 'office/high': [45, 210],
  'industrial/low': [3, 14], 'industrial/medium': [5, 24], 'industrial/high': [8, 38],
};
const BIG = ['residential/high', 'commercial/high', 'office/high', 'industrial/high'];
const PODIUM = ['tkm-podium-tower', 'tkm-podium-tower-shops', 'tkm-residence-tower'];
const LINE = ['tkm-31m-block', 'tkm-arcade-block', 'tkm-classic-hotel', 'tkm-dept-store', 'tkm-postwar-office'];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, inList: MB.defaults.tokyoPacks.includes(PACK), lamps: b && b.streetLamps, walks: b && b.sidewalks };
}, PACK);
check('Tokyo Business Core is in the library with its three presets, filed under Japan > Kanto > Tokyo', lib.pack && lib.inList && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Kanto' && lib.place.city === 'Tokyo', lib);
check('every zone has two or more types to fill it', ZONES.every((z) => (lib.zones[z.join('/')] || 0) >= 2), lib.zones);

// a street of each zone (the big-lot zones on an arterial, long enough for their lots)
await W(({ PACK, ZONES, BIG }) => {
  const w = MB.doc.newWorld('marunouchi');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  const rows = ZONES.map((z) => ({ use: z[0], density: z[1], road: BIG.includes(z.join('/')) ? 'jp-arterial' : 'jp-street' }));
  MB.doc.transact('map', () => {
    rows.forEach((z, zi) => {
      const x0 = -340 + (zi % 2) * 400, y = 1000 - Math.floor(zi / 2) * 170, L = z.road === 'jp-arterial' ? 340 : 240;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + L, y }, null, z.road);
      streets.push(Object.assign({ x: x0 + L / 2, y }, z));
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
}, { PACK, ZONES, BIG });
await sleep(5000);
const got = await W(({ PACK, PODIUM, LINE }) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    out.push({
      zone: s.use + '/' + s.density, road: s.road, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
      podiums: bs.filter((b) => PODIUM.includes(b.buildingType) && b.resolved).map((b) => ({ type: b.buildingType, floors: b.resolved.floors, p: b.resolved.podium && b.resolved.podium.floors, z: b.resolved.podium ? b.resolved.podium.floors * b.resolved.height / b.resolved.floors : null, mat: b.resolved.podium && b.resolved.podium.wallMaterial, tower: b.resolved.wallMaterial })),
      line: bs.filter((b) => LINE.includes(b.buildingType) && b.resolved).map((b) => +b.resolved.height.toFixed(1)),
    });
  }
  return out;
}, { PACK, PODIUM, LINE });
for (const g of got) console.log(g.zone.padEnd(20), g.road.padEnd(12), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m', g.podiums.length ? '| podiums ' + JSON.stringify(g.podiums) : '');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
check('nearly every zone builds two types or more', got.filter((g) => g.types.length < 2).length <= 4, got.filter((g) => g.types.length < 2).map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1] + 0.01);
check('every zone keeps under the plan\'s height cap', !over.length, over);
const tall = got.find((g) => g.zone === 'office/high'), hi = Math.max(...tall.heights);
check('and the office towers reach well up (over 120 m)', hi > 120, hi);
const line = got.flatMap((g) => g.line);
check('the 31 m blocks line up at the old height line (29-32 m)', line.length > 6 && line.every((h) => h >= 29 && h <= 32), line);
const pods = got.flatMap((g) => g.podiums), offPods = pods.filter((p) => p.type !== 'tkm-residence-tower');
check('the podium towers stand on a stone podium topping out near 31 m', offPods.length >= 2 && offPods.every((p) => p.p && p.z > 27 && p.z < 35 && p.mat !== 'glass' && p.tower === 'glass'), offPods);
const walks = await W(() => MB.doc.list('roads.segments').filter((s) => s.roadType === 'jp-arterial').map((s) => (MB.buildings.biome(MB.zones.streetPack(s.id)) || {}).sidewalks));
check('the arterials\' sidewalks are pavers', walks.length && walks.every((k) => k === 'pavers'), walks);

await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));
await settle();
const cut = await W((PODIUM) => {
  const ps = MB.view3d.podiums(), want = MB.doc.list('buildings').filter((b) => PODIUM.includes(b.buildingType) && b.resolved && b.resolved.podium);
  return { drawn: ps.length, want: want.length, missing: want.filter((b) => !ps.some((p) => p.id === b.id)).map((b) => b.buildingType), cuts: ps.map((p) => ({ z: +p.z.toFixed(1), keep: +(p.inner / p.outer).toFixed(2) })) };
}, PODIUM);
check('the 3D view builds every podium, the tower set back inside it', cut.want > 0 && cut.drawn >= cut.want && cut.cuts.every((c) => c.keep > 0.4 && c.keep < 0.95), cut);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 20 && clashOk(clash), clashBad(clash));

const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W((type) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    if (!b) return null;
    const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1];
    return [fp.reduce((s, p) => s + p[0], 0) / fp.length, fp.reduce((s, p) => s + p[1], 0) / fp.length, Math.atan2(fd[0], fd[1]) * 180 / Math.PI];
  }, type);
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  await settle();
  await sleep(900);
  return true;
};
if (await focus('tkm-podium-tower', 200, -10, 35)) await shot('business-podium.png');
if (await focus('tkm-podium-tower-shops', 200, -24, 20)) await shot('business-podium-shops.png');
if (await focus('tkm-31m-block', 70, -12, 40)) await shot('business-31m.png');
if (await focus('tkm-brick-office', 50, -14, 40)) await shot('business-brick.png');
if (await focus('tkm-residence-tower', 170, -10, 35)) await shot('business-residence.png');
if (await focus('tkm-dhc', 60, -16, 40)) await shot('business-dhc.png');
await W(() => MB.view3d.lookAt(0, 500, 480, 200, -28));
await settle(); await sleep(900);
await shot('business-overview.png');

// an older map opened now picks the pack up
const mig = await W(() => {
  const PACK = 'tky-marunouchi', w = MB.doc.newWorld('old'), d = MB.defaults.styleLibrary();
  w.version = 71;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => b.id !== PACK);
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^tkm-/.test(t.id)).map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => f.biome !== PACK) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => p.biome !== PACK);
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  const fills = (l) => l.buildingTypes.filter((t) => (t.fills || []).some((f) => f.biome === PACK)).length;
  return { version: m.version, pack: lib.biomes.some((b) => b.id === PACK), types: fills(lib), want: fills(d), presets: lib.autoZonePresets.filter((p) => p.biome === PACK).length };
});
check('an older map gets the pack, its types (the recycled ones too) and presets', mig.version >= 72 && mig.pack && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
