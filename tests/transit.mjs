// Signature transport (PACK_AUDIT.md step 3, biome.transit): subway stations under the street get
// an entrance on the nearest sidewalk in their pack's style (New York's stair behind green railings
// and globes, Boston's head house and T, Washington's canopied escalator and pylon, Chicago's stair
// and blue sign, a plain one elsewhere); trains stand at surface and elevated stations in the
// pack's cars (Chicago L cars on the L); New Orleans' Perley Thomas streetcar under a trolley wire,
// a PCC trolley in Classic Northeast urban, the Northwest's white light-rail car;
// a train out on a long stretch with no station. Old maps pick the packs' transit up (migration).
import { boot } from './harness.mjs';
const t = await boot('transit');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(600); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// [name, pack, use, density, y, line: under (subway under the street) | el | streetcar | none]
const STREETS = [
  ['nyc', 'nyc-manhattan-towers', 'commercial', 'medium', 900, 'under'],
  ['boston', 'bos-downtown', 'commercial', 'medium', 600, 'under'],
  ['dc', 'dc-downtown', 'commercial', 'medium', 300, 'under'],
  ['chicago', 'chi-loop', 'commercial', 'medium', 0, 'el'],
  ['nola', 'nola-garden', 'residential', 'low', -300, 'streetcar'],
  ['plain', 'suburban-midwest', 'commercial', 'low', -600, 'under'],
  ['cnu', 'classic-northeast-urban', 'commercial', 'medium', -900, 'streetcar'],
  ['pnw', 'pacific-northwest', 'commercial', 'medium', -1200, 'streetcar'],
];
await W((STREETS) => {
  const w = MB.doc.newWorld('transit');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads, Lv = MB.levels;
  MB.doc.transact('map', () => {
    for (const s of STREETS) R.addRoad({ kind: 'free', x: -160, y: s[4] }, { kind: 'free', x: 160, y: s[4] }, null, 'avenue');
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const [, pack, use, density, y] of STREETS) {
      const seg = segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - y) < 1);
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, use, density, { biome: pack });
    }
  });
  MB.doc.transact('rail', () => {
    for (const [, , , , y, line] of STREETS) {
      if (line === 'under') MB.rail.addPath({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, { railType: 'subway', grade: 'underground', line: null }, { nodeProps: { level: -12 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
      if (line === 'el') MB.rail.addPath({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, { railType: 'subway', grade: 'surface', line: null }, { nodeProps: { level: 8 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
      if (line === 'streetcar') MB.rail.addPath({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, { railType: 'light-rail', grade: 'street', line: null });
    }
    // a long commuter line out in the country, no station on it
    MB.rail.addPath({ kind: 'free', x: 500, y: -1400 }, { kind: 'free', x: 500, y: 200 }, null, { railType: 'commuter', grade: 'surface', line: null });
  });
  // a station in the middle of every city line
  MB.doc.transact('stations', () => {
    for (const [name, , , , y, line] of STREETS) {
      if (line === 'none') continue;
      const seg = MB.doc.list('rail.segments').filter((g) => { const p = MB.rail.geo(g).poly; return Math.abs(p[0][1] - y) < 1; }).sort((a, b) => MB.rail.geo(b).len - MB.rail.geo(a).len)[0];
      if (seg) MB.doc.add('rail.stations', { id: 'st-' + name, segment: seg.id, at: 0.5, name: name });
    }
  });
}, STREETS);
await sleep(2500);
await W(() => MB.view3d.setMode('full'));
await settle();
const ts = await W(() => JSON.parse(JSON.stringify(MB.view3d.transitStats)));
console.log(JSON.stringify(ts));
const styles = ts.entrances.map((e) => e.style).sort();
check('subway entrances in each pack\'s style', ['boston', 'dc', 'nyc', 'plain'].every((s) => styles.includes(s)), styles);
const entr = await W(() => {
  // each entrance stands on a sidewalk: beside its street, clear of the roadway
  const out = [];
  for (const e of MB.view3d.transitStats.entrances) {
    let best = Infinity, rw = 0;
    for (const s of MB.doc.list('roads.segments')) {
      const q = MB.geom.nearestOnPoly(MB.roads.geo(s).poly, e.x, e.y);
      if (q.d < best) (best = q.d), (rw = MB.roads.dims(s).roadway / 2);
    }
    out.push([e.style, Math.round(best * 10) / 10, rw]);
  }
  return out;
});
check('entrances on the sidewalk, off the roadway', entr.every(([, d, rw]) => d > rw + 0.5 && d < rw + 8), entr);
const clearOf = await W(() => MB.view3d.transitStats.entrances.map((e) => Math.round(Math.min(99, ...MB.treegen.within(e.x, e.y, 20).map((t) => Math.hypot(t.x - e.x, t.y - e.y))) * 10) / 10));
check('entrances clear of the street trees', clearOf.every((d) => d > 3), clearOf);
const trains = ts.trains;
check('Chicago: L cars standing at the elevated station', trains.some((x) => x.style === 'chicago' && x.at === 'station' && x.cars >= 3), trains);
check('New Orleans: a Perley Thomas streetcar under a trolley wire', trains.some((x) => x.style === 'perley' && x.cars === 1) && ts.wires >= 1, [trains, ts.wires]);
check('Classic Northeast urban: a PCC trolley; the Northwest: its light rail', trains.some((x) => x.style === 'pcc' && x.cars === 1) && trains.some((x) => x.style === 'max' && x.cars === 1) && ts.wires >= 3, [trains, ts.wires]);
check('a commuter train out on a long stretch', trains.some((x) => x.style === 'coach' && x.at === 'line' && x.cars === 3), trains);

// migration: a pack saved without transit picks it up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 59;
  for (const b of w.styleLibrary.biomes) delete b.transit;
  const ww = MB.doc.migrate(w);
  const b = ww.styleLibrary.biomes.find((x) => x.id === 'nyc-brownstone'), n = ww.styleLibrary.biomes.find((x) => x.id === 'nola-quarter');
  const c = ww.styleLibrary.biomes.find((x) => x.id === 'classic-northeast-urban'), p = ww.styleLibrary.biomes.find((x) => x.id === 'pacific-northwest');
  return { nyc: b && b.transit, nola: n && n.transit, cnu: c && c.transit, pnw: p && p.transit, v: ww.version };
});
check('old maps: the city packs pick up their transit', mig.nyc && mig.nyc.entrance === 'nyc' && mig.nola && mig.nola.streetcar === 'perley' && mig.cnu && mig.cnu.streetcar === 'pcc' && mig.pnw && mig.pnw.streetcar === 'max', mig);

for (const [name, y, x, d, yaw, pitch, lift] of [
  // (the entrances stand on the north sidewalks: seen from over the road, looking north)
  ['nyc', 900, 0, 12, 20, -24, 1],
  ['boston', 600, 0, 16, 20, -14, 1],
  ['dc', 300, 0, 12, 20, -16, 1],
  ['chicago', 0, 0, 45, 75, -6, 8],
  ['nola', -300, 0, 22, 60, -10, 1],
  ['cnu', -900, 0, 22, 60, -10, 1],
  ['pnw', -1200, 0, 30, 60, -10, 1],
  ['plain', -600, 0, 12, 20, -24, 1],
  ['commuter', -600, 500, 60, 250, -16, 4],
]) {
  // stand by the station's entrance (or the train) and look at it
  await W(([name, x, y, d, yaw, pitch, lift]) => {
    const e = MB.view3d.transitStats.entrances.find((q) => Math.abs(q.y - y) < 30);
    const cx = e && !['chicago', 'nola', 'cnu', 'pnw', 'commuter'].includes(name) ? e.x : x, cy = e && !['chicago', 'nola', 'cnu', 'pnw', 'commuter'].includes(name) ? e.y : y;
    MB.view3d.lookAt(cx, cy, d, yaw, pitch);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [name, x, y, d, yaw, pitch, lift]);
  await settle();
  await shot('transit-' + name + '.png');
}
await t.done();
