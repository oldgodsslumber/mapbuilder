// Thin zones filled (PACK_AUDIT.md step 4): every zone of every regional pack has at least two types
// of its own; the zones that had one fill from the new types (carriage
// house, savings bank, self-storage, white-brick apartments, mountain duplex, county road shop,
// condo cabins, ski shop) and the types recycled between each city's packs; nothing from another
// pack turns up; an older map picks the new types and fills up (migration 61 -> 62).
import { boot } from './harness.mjs';
const t = await boot('thin-zones');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['nyc-brownstone', 'nyc-outer-boroughs', 'nyc-manhattan-towers', 'jh-town', 'jh-valley', 'jh-village'];
const NEW = ['nyc-carriage-house', 'nyc-savings-bank', 'nyc-self-storage', 'nyt-white-brick', 'jht-duplex', 'jht-road-shop', 'jtv-cabin-condos', 'jtv-ski-shop'];
// the zones that were thin before (fewer than two types of the pack's own)
const THIN = {
  'nyc-brownstone': ['residential/estate', 'commercial/high', 'office/low', 'office/medium', 'industrial/medium', 'industrial/high'],
  'nyc-outer-boroughs': ['commercial/high', 'office/low'],
  'nyc-manhattan-towers': ['residential/estate', 'residential/low', 'residential/high', 'commercial/low', 'commercial/medium', 'office/low', 'industrial/low'],
  'jh-town': ['residential/medium', 'industrial/low', 'industrial/high'],
  'jh-valley': ['residential/estate', 'residential/medium', 'residential/high', 'commercial/high', 'office/low', 'office/medium', 'office/high'],
  'jh-village': ['residential/low', 'residential/medium', 'residential/high', 'commercial/low', 'commercial/high', 'office/low', 'industrial/low', 'industrial/high'],
  // the other packs' (one type of the same place recycled into each)
  'northeast-colonial': ['residential/estate', 'office/low'],
  'bos-brick-rows': ['office/low', 'industrial/high'],
  'chi-flats': ['office/medium'],
  'chi-bungalow': ['office/medium'],
  'chi-loop': ['commercial/medium', 'office/low'],
  'nola-quarter': ['office/low', 'industrial/medium', 'industrial/high'],
  'nola-shotgun': ['office/low'],
  'nola-garden': ['office/medium'],
};

const lib = await W(() => {
  const d = MB.defaults.styleLibrary(), out = {};
  for (const p of d.biomes.map((b) => b.id).filter((id) => d.buildingTypes.some((t) => (t.fills || []).some((f) => f.biome === id)))) {
    const z = {};
    for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === p) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
    out[p] = Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size]));
  }
  return out;
});
const ZK = ['residential', 'commercial', 'office', 'industrial'].flatMap((u) => ['estate', 'low', 'medium', 'high'].filter((d) => u === 'residential' || d !== 'estate').map((d) => u + '/' + d));
const thinNow = Object.keys(lib).flatMap((p) => ZK.filter((k) => (lib[p][k] || 0) < 2).map((k) => p + ' ' + k));
check('every zone of every regional pack has at least two types of its own', Object.keys(lib).length >= 26 && !thinNow.length, [Object.keys(lib).length, thinNow]);

// one street per formerly thin zone, both sides zoned
await W(({ THIN }) => {
  const w = MB.doc.newWorld('thin');
  w.meta.baseBiome = 'nyc-brownstone';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    Object.entries(THIN).forEach(([p, zs], pi) => zs.forEach((z, zi) => {
      const x0 = -1900 + (pi % 7) * 520, y = 1500 - Math.floor(pi / 7) * 1300 - zi * 150;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 440, y }, null, 'residential-street');
      streets.push({ pack: p, zone: z, x: x0 + 220, y });
    }));
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of streets) {
      const seg = segs.find((g) => { const q = MB.roads.geo(g).poly; return Math.abs(q[0][1] - s.y) < 1 && Math.abs((q[0][0] + q[q.length - 1][0]) / 2 - s.x) < 1; });
      s.seg = seg.id;
      const [use, density] = s.zone.split('/');
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, use, density, { biome: s.pack });
    }
  });
  window.__streets = streets;
}, { THIN });
await sleep(3000);

const got = await W(() => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    out.push({ pack: s.pack, zone: s.zone, n: bs.length, types: [...new Set(bs.map((b) => b.buildingType))], own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === s.pack)), floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean) });
  }
  return out;
});
for (const g of got) console.log(g.pack.padEnd(22), g.zone.padEnd(20), String(g.n).padStart(3), g.own ? 'own ' : 'MIXED', g.types.join(', '));
check('every formerly thin zone has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building is one of its pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
const multi = got.filter((g) => g.types.length >= 2).length;
check('most formerly thin zones now show more than one type', multi >= got.length * 0.6, multi + ' of ' + got.length);
const seen = new Set(got.flatMap((g) => g.types));
check('every new type is built somewhere', NEW.every((id) => seen.has(id)), NEW.filter((id) => !seen.has(id)));
const wb = got.find((g) => g.zone === 'residential/high' && g.pack === 'nyc-manhattan-towers');
check('Manhattan residential high still rises past 15 storeys', Math.max(...wb.floors) >= 16, wb.floors);
const errs = await W(() => MB.doc.list('buildings').filter((b) => !b.resolved).length);
check('every building resolves', errs === 0, errs);

// an older map: the new types and the recycled fills come back by migration
const mig = await W((NEW) => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 61;
  const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
  lib.buildingTypes = lib.buildingTypes.filter((t) => !NEW.includes(t.id));
  // and the fills the recycled types gained: back to what they were (drop the jh-valley fills of the Town types)
  for (const t of lib.buildingTypes) if (/^jht-/.test(t.id)) t.fills = (t.fills || []).filter((f) => f.biome !== 'jh-valley');
  const before = lib.buildingTypes.find((t) => t.id === 'jht-motel').fills.length;
  const m = MB.doc.migrate(w);
  const motel = m.styleLibrary.buildingTypes.find((t) => t.id === 'jht-motel');
  const dm = d.buildingTypes.find((t) => t.id === 'jht-motel');
  return { version: m.version, added: NEW.filter((id) => m.styleLibrary.buildingTypes.some((t) => t.id === id)).length, before, after: motel.fills.length, want: dm.fills.length, dup: m.styleLibrary.buildingTypes.length - new Set(m.styleLibrary.buildingTypes.map((t) => t.id)).size };
}, NEW);
check('an older map picks up the new types', mig.added === NEW.length && mig.version >= 62, mig);
check('an older map\'s recycled types take their new fills, once', mig.after === mig.want && mig.after > mig.before && mig.dup === 0, mig);

// shots of the new types
await W(() => MB.view3d.setMode('full'));
await settle();
for (const id of NEW) {
  // from over the street, looking along it at the front (a street-wall block hides everything else)
  const b = await W((id) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && MB.doc.get('lots', x.lot).front);
    if (!b) return null;
    const lot = MB.doc.get('lots', b.lot), [a, e] = lot.front, m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], c = MB.poly.centroid(b.resolved.footprint);
    const l = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1;
    return { m, n: [(m[0] - c[0]) / l, (m[1] - c[1]) / l], h: b.resolved.floors * 3.4 };
  }, id);
  if (!b) continue;
  await W(([x, y, nx, ny, h]) => { MB.view3d.lookAt(x, y, Math.max(40, h * 1.3), (Math.atan2(-nx, -ny) * 180) / Math.PI + 70, -16); }, [b.m[0], b.m[1], b.n[0], b.n[1], b.h]);
  await settle();
  await shot('thin-' + id + '.png');
}
await t.done();
