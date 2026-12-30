// Tokyo Bayside & Works (TOKYO_PACKS_PLAN.md phase 5): every zone builds, only from the pack's own
// (or recycled) types; each zone keeps under the plan's height cap; the machi-koba machine shops
// stand wall to wall on their lane; the logistics centres carry their spiral truck ramp at one end
// (feature truck-ramp, view3d truckRamp: inside the footprint, one turn a floor to the roof); the
// sawtooth factories have their north-light roof and the incinerator its stack; the tower mansions
// stand on a podium; nothing drawn passes through anything else; an older map picks the pack up
// (migration 72 -> 73).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-bayside');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'tky-bayside';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// the plan's cap table: [storeys, metres of wall]
const CAPS = {
  'residential/estate': [3, 10], 'residential/low': [3, 10], 'residential/medium': [14, 42], 'residential/high': [55, 190],
  'commercial/low': [2, 9], 'commercial/medium': [5, 20], 'commercial/high': [12, 45],
  'office/low': [4, 16], 'office/medium': [10, 42], 'office/high': [30, 135],
  'industrial/low': [3, 14], 'industrial/medium': [5, 30], 'industrial/high': [7, 42],
};
const BIG = ['residential/high', 'commercial/high', 'office/high', 'industrial/high'];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, inList: MB.defaults.tokyoPacks.includes(PACK), lamps: b && b.streetLamps, walks: b && b.sidewalks };
}, PACK);
check('Tokyo Bayside & Works is in the library with its three presets, filed under Japan > Kanto > Tokyo', lib.pack && lib.inList && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Kanto' && lib.place.city === 'Tokyo', lib);
check('every zone has two or more types to fill it', ZONES.every((z) => (lib.zones[z.join('/')] || 0) >= 2), lib.zones);

// a street of each zone (the big-lot zones on an arterial, long enough for their lots)
await W(({ PACK, ZONES, BIG }) => {
  const w = MB.doc.newWorld('bayside');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  const rows = ZONES.map((z) => ({ use: z[0], density: z[1], road: BIG.includes(z.join('/')) ? 'jp-arterial' : 'jp-street' }));
  MB.doc.transact('map', () => {
    rows.forEach((z, zi) => {
      const x0 = -340 + (zi % 2) * 400, y = 1000 - Math.floor(zi / 2) * 170, L = z.road === 'jp-arterial' ? 360 : 240;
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
const got = await W((PACK) => {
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
      feats: Object.fromEntries(['truck-ramp', 'roof-monitors', 'smokestack'].map((f) => [f, bs.filter((b) => { if (!b.resolved) return false; const p = MB.industryPlan.of(b), L = p && p.family === 'factory' && MB.factory3d.style(b); return b.resolved.features.includes(f) || (L && (f === 'roof-monitors' ? L.light === 'saw' : f === 'smokestack' && MB.factory3d.flues(p, L).some((q) => q.kind === 'stack'))); }).map((b) => b.buildingType)])), // (a planned factory has its own teeth and stacks: js/factory-3d.js)
      podiums: bs.filter((b) => b.buildingType === 'tkb-tower-mansion' && b.resolved).map((b) => b.resolved.podium && b.resolved.podium.floors),
      koba: (() => {
        // the machine shops along each side, in order: the gaps between neighbours' walls
        const ks = bs.filter((b) => b.buildingType === 'tkb-machi-koba' && b.resolved && b.resolved.footprint).map((b) => { const xs = b.resolved.footprint.map((p) => p[0]), ys = b.resolved.footprint.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), side: Math.sign(ys.reduce((a, c) => a + c, 0) / ys.length - s.y) }; });
        const gaps = [];
        for (const sd of [1, -1]) { const row = ks.filter((k) => k.side === sd).sort((a, b) => a.x0 - b.x0); for (let i = 1; i < row.length; i++) gaps.push(+(row[i].x0 - row[i - 1].x1).toFixed(2)); }
        return { n: ks.length, gaps };
      })(),
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), g.road.padEnd(12), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m', JSON.stringify(g.feats).replace(/"[a-z-]+":\[\],?/g, ''));
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
check('nearly every zone builds two types or more', got.filter((g) => g.types.length < 2).length <= 4, got.filter((g) => g.types.length < 2).map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1] + 0.01);
check('every zone keeps under the plan\'s height cap', !over.length, over);
const tall = got.find((g) => g.zone === 'office/high'), hi = Math.max(...tall.heights);
check('and the office towers reach well up (over 85 m)', hi > 85, hi);
const koba = got.find((g) => g.zone === 'industrial/low').koba, close = koba.gaps.filter((x) => x < 1.5);
check('the machi-koba machine shops stand wall to wall on their lane (most gaps under 1.5 m)', koba.n >= 8 && close.length >= koba.gaps.length * 0.6, koba);
const F = (f) => got.flatMap((g) => g.feats[f]);
const logi = got.find((g) => g.zone === 'industrial/high').types.includes('tkb-logistics');
// (laid out by its plan, js/industry-plan.js: the round ramp on a wide lot, freight elevators on a narrow one)
const ramps = await W(() => MB.doc.list('buildings').filter((b) => { const p = MB.industryPlan.of(b); return p && p.floors[0].rooms.some((a) => a.kind === 'rampwell'); }).map((b) => b.buildingType)), planned = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'tkb-logistics' && MB.industryPlan.of(b)).length);
check('the logistics centres carry a spiral truck ramp', logi && planned > 0 && ramps.length > 0 && ramps.every((t) => t === 'tkb-logistics'), [planned, ramps.length]);
// (an incinerator is a rare pick: when the street builds one it has its stack; the plating works always have theirs)
const incs = got.flatMap((g) => g.types).filter((t) => t === 'tkb-incinerator').length;
check('the sawtooth factories have their north-light roofs, the incinerators and plating works their stacks', F('roof-monitors').includes('tkb-sawtooth') && (incs === 0 || F('smokestack').includes('tkb-incinerator')) && F('smokestack').length > 0, { saw: F('roof-monitors'), stack: F('smokestack') });
const pods = got.find((g) => g.zone === 'residential/high').podiums;
check('the tower mansions stand on a podium', pods.length > 0 && pods.every((p) => p >= 2 && p <= 4), pods);

await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));
await settle();
const ramp = await W(() => {
  const rs = MB.view3d.truckRamps(), want = MB.doc.list('buildings').filter((b) => b.resolved && (b.resolved.features.includes('truck-ramp') || (MB.industryPlan.of(b) && MB.industryPlan.of(b).floors[0].rooms.some((a) => a.kind === 'rampwell'))));
  const inside = (p, fp) => { let c = false; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) { const a = fp[i], b = fp[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  return { drawn: rs.length, want: want.length, out: rs.filter((r) => { const fp = MB.doc.get('buildings', r.id).resolved.footprint; return [0, 1, 2, 3].some((k) => !inside([r.x + Math.cos(k * Math.PI / 2) * (r.r - 0.3), r.y + Math.sin(k * Math.PI / 2) * (r.r - 0.3)], fp)); }).length, rs: rs.map((r) => ({ r: +r.r.toFixed(1), top: +r.top.toFixed(1) })) };
});
check('the 3D view builds every truck ramp, inside its building\'s footprint and up to the top deck', ramp.want > 0 && ramp.drawn === ramp.want && !ramp.out && ramp.rs.every((r) => r.r >= 9 && r.top >= 16), ramp);
// Japanese trucks at the docks: cab-over wing trucks and container chassis, never a 53 ft US rig
const trucks = await W(() => {
  const out = { kinds: {}, plain: 0, long: 0 };
  for (const b of MB.doc.list('buildings')) {
    const y = MB.furniture.yard(b);
    if (!y) continue;
    for (const t of y.trailers) { if (!t.kind) out.plain++; else out.kinds[t.kind] = (out.kinds[t.kind] || 0) + 1; if (t.len > 16.5) out.long++; }
  }
  return out;
});
console.log('trucks', JSON.stringify(trucks));
check('the yards\' docks have Japanese trucks: wing trucks and container chassis, none longer than 16.5 m', trucks.plain === 0 && trucks.long === 0 && (trucks.kinds.wing10 || 0) + (trucks.kinds.wing4 || 0) >= 2 && (trucks.kinds.chassis40 || 0) >= 1, trucks);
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
if (await focus('tkb-logistics', 110, -20, 35)) await shot('bayside-logistics.png');
// down at a loading court, by a docked truck
const dock = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const y = MB.furniture.yard(b);
    const t = y && y.trailers.find((q) => q.kind === 'wing10') || (y && y.trailers.find((q) => q.kind));
    if (t) { const c = y.world(t.u + 6, y.wall.v - 0.5 - t.len - 6), d = y.world(t.u, y.wall.v - 0.5 - t.len / 2); return { c, d }; }
  }
  return null;
});
if (dock) {
  await W(({ c, d }) => { MB.view3d.lookAt(d[0], d[1], 18, Math.atan2(c[0] - d[0], c[1] - d[1]) * 180 / Math.PI + 180, -14); }, dock);
  await settle(); await sleep(900);
  await shot('bayside-trucks.png');
}
if (await focus('tkb-machi-koba', 55, -30, 195)) await shot('bayside-koba.png');
if (await focus('tkb-sawtooth', 60, -22, 40)) await shot('bayside-sawtooth.png');
if (await focus('tkb-incinerator', 120, -14, 35)) await shot('bayside-incinerator.png');
if (await focus('tkb-tower-mansion', 200, -10, 35)) await shot('bayside-towers.png');
if (await focus('tkb-danchi-slab', 90, -14, 35)) await shot('bayside-danchi.png');
if (await focus('tkb-fisher-house', 30, -14, 40)) await shot('bayside-fisher.png');
await W(() => MB.view3d.lookAt(0, 500, 480, 200, -28));
await settle(); await sleep(900);
await shot('bayside-overview.png');

// an older map opened now picks the pack up
const mig = await W(() => {
  const PACK = 'tky-bayside', w = MB.doc.newWorld('old'), d = MB.defaults.styleLibrary();
  w.version = 72;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => b.id !== PACK);
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^tkb-/.test(t.id)).map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => f.biome !== PACK) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => p.biome !== PACK);
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  const fills = (l) => l.buildingTypes.filter((t) => (t.fills || []).some((f) => f.biome === PACK)).length;
  return { version: m.version, pack: lib.biomes.some((b) => b.id === PACK), types: fills(lib), want: fills(d), presets: lib.autoZonePresets.filter((p) => p.biome === PACK).length };
});
check('an older map gets the pack, its types (the recycled ones too) and presets', mig.version >= 73 && mig.pack && mig.types === mig.want && mig.presets === 3, mig);
// and a v74 map's Tokyo packs pick up their trucks (migration 74 -> 75)
const mig2 = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 74;
  for (const b of w.styleLibrary.biomes) delete b.trucks;
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), get = (id) => (m.styleLibrary.biomes.find((b) => b.id === id) || {}).trucks;
  return { version: m.version, bay: get('tky-bayside'), res: get('tky-residential'), us: get('suburban-midwest') || null };
});
check('an older map\'s Tokyo packs get Japanese trucks (the port\'s with container chassis), no other pack', mig2.version >= 75 && mig2.bay === 'jp-port' && mig2.res === 'jp' && mig2.us === null, mig2);

await t.done();
