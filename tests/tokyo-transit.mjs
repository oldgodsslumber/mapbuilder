// Tokyo transport extras (TOKYO_PACKS_PLAN.md phase 6): a Tokyo station has a concourse over the
// tracks (transit.concourse, the hashigami station: its columns on the platforms, a stair up from
// each platform, written in the export); the loop and through lines run six-car stainless
// 'jp-commuter' trains, the residential wards' private line keeps 'jp-private'; the subway has
// 'tokyo' entrances (a stair under a flat glass canopy, a cube sign) and six-car 'tokyo-metro'
// trains; the bay's light rail runs six-car 'agt' guideway sets; nothing drawn passes through
// anything else; an older map gets the new keys (migration 73 -> 74).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-transit');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a station-front district: a commuter line north-south with a station, streets across it, a
// subway under an east-west street with a station, and a Bayside street with a light-rail line
await W(() => {
  const w = MB.doc.newWorld('tokyo-transit');
  w.meta.baseBiome = 'tky-ekimae';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, Lv = MB.levels;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -160, y: 0 }, { kind: 'free', x: 160, y: 0 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: 30, y: -300 }, { kind: 'free', x: 30, y: 250 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: 200, y: 400 }, { kind: 'free', x: 700, y: 400 }, null, 'jp-arterial');
    R.addRoad({ kind: 'free', x: 200, y: -500 }, { kind: 'free', x: 700, y: -500 }, null, 'jp-arterial');
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of segs) {
      const p = MB.roads.geo(s).poly, bay = Math.abs(p[0][1] + 500) < 1;
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: bay ? 'tky-bayside' : 'tky-ekimae' });
    }
  });
  MB.doc.transact('rail', () => {
    MB.rail.addPath({ kind: 'free', x: 0, y: -300 }, { kind: 'free', x: 0, y: 250 }, null, { railType: 'commuter', grade: 'surface', line: null });
    MB.rail.addPath({ kind: 'free', x: 160, y: 400 }, { kind: 'free', x: 740, y: 400 }, null, { railType: 'subway', grade: 'underground', line: null }, { nodeProps: { level: -12 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
    MB.rail.addPath({ kind: 'free', x: 160, y: -500 }, { kind: 'free', x: 740, y: -500 }, null, { railType: 'light-rail', grade: 'street', line: null });
  });
  const longest = (y) => MB.doc.list('rail.segments').filter((g) => MB.rail.geo(g).poly.some((p) => Math.abs(p[1] - y) < 1)).sort((a, b) => MB.rail.geo(b).len - MB.rail.geo(a).len)[0];
  const cm = MB.doc.list('rail.segments').find((s) => s.railType === 'commuter' && MB.rail.geo(s).poly.some((p) => p[1] < -200));
  const g = MB.rail.geo(cm);
  let best = 0, bd = 1e9;
  for (let k = 0; k <= 200; k++) { const p = MB.geom.polyAt(g.poly, g.cum, (g.len * k) / 200); const d = Math.abs(p.y + 150); if (d < bd) (bd = d), (best = k / 200); }
  MB.doc.transact('stations', () => {
    MB.doc.add('rail.stations', { id: 'st-c', segment: cm.id, at: best, name: 'C' });
    MB.doc.add('rail.stations', { id: 'st-s', segment: longest(400).id, at: 0.5, name: 'S' });
    MB.doc.add('rail.stations', { id: 'st-g', segment: longest(-500).id, at: 0.5, name: 'G' });
  });
});
await sleep(2500);
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));

const tk = await W(() => {
  const Rail = MB.rail, ts = JSON.parse(JSON.stringify(MB.view3d.transitStats)), L = Rail.stationLayout(MB.doc.get('rail.stations', 'st-c'));
  const inPlat = (q) => L.platforms.some((pl) => MB.geom.pointInPoly(pl, q[0], q[1]));
  return {
    trains: ts.trains, entrances: (ts.entrances || []).map((e) => e.style), concourses: ts.concourses || 0,
    conc: L.concourse && { z: L.concourse.z, cols: L.concourse.columns.length, colsOnPlat: L.concourse.columns.every(inPlat), stairs: L.concourse.stairs.length, stairsOnPlat: L.concourse.stairs.every((s) => inPlat(s.top) && inPlat(s.bottom)) },
    building: L.building && L.building.type,
  };
});
console.log(JSON.stringify(tk));
check('the Tokyo station has a concourse over the tracks, its columns and stairs on the platforms', tk.concourses >= 1 && tk.conc && tk.conc.z > 6 && tk.conc.cols === 4 && tk.conc.colsOnPlat && tk.conc.stairs === 2 && tk.conc.stairsOnPlat && tk.building === 'jp-station-small', tk);
const by = (s) => tk.trains.filter((x) => x.style === s);
check('the station-front line runs six-car stainless commuter trains', by('jp-commuter').length >= 1 && by('jp-commuter').every((x) => x.cars === 6) && !by('jp-private').length, tk.trains);
const sub = await W(() => { const st = MB.doc.get('rail.stations', 'st-s'), p = MB.rail.stationPos(st); return MB.view3d.carsAt(MB.rail.seg(st.segment), p.x, p.y); });
check('the subway runs six-car Tokyo metro trains (standing underground, so not drawn)', sub && sub.style === 'tokyo-metro' && sub.cars === 6, sub);
check('the bay\'s light rail runs six-car guideway sets', by('agt').length >= 1 && by('agt').every((x) => x.cars === 6), tk.trains);
check('the subway entrances are Tokyo\'s', tk.entrances.length >= 1 && tk.entrances.every((s) => s === 'tokyo'), tk.entrances);

const ex = await W(async () => {
  const j = (await MB.exporter.build()).world, st = j.rail.stations.find((q) => q.id === 'st-c');
  const c = st && st.resolved && st.resolved.concourse;
  return c ? { fp: c.footprint.length, z: c.floorAbovePlatform, cols: c.columns.length, stairs: c.stairs.length } : null;
});
check('the export writes the concourse: footprint, floor height, columns, stairs', ex && ex.fp === 4 && ex.z > 6 && ex.cols === 4 && ex.stairs === 2, ex);

const a = await clashAudit(page);
console.log('clash', JSON.stringify(a));
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));

// shots: the concourse from the platform end, the entrance, the guideway set
const c = await W(() => { const L = MB.rail.stationLayout(MB.doc.get('rail.stations', 'st-c')), f = L.concourse.footprint; return { x: (f[0][0] + f[2][0]) / 2, y: (f[0][1] + f[2][1]) / 2, ang: Math.atan2(L.tx, L.ty) * 180 / Math.PI, end: L.building.end }; });
await W((c) => MB.view3d.lookAt(c.x, c.y, 40, c.ang + (c.end > 0 ? 180 : 0) + 30, -14), c);
await settle(); await sleep(800);
await shot('tokyo-transit-concourse.png');
const e = await W(() => (MB.view3d.transitStats.entrances || [])[0]);
if (e) { await W((e) => MB.view3d.lookAt(e.x, e.y, 12, 30, -18), e); await settle(); await sleep(600); await shot('tokyo-transit-entrance.png'); }
await W(() => { const st = MB.doc.get('rail.stations', 'st-g'), p = MB.rail.stationPos(st); MB.view3d.lookAt(p.x, p.y, 45, 70, -14); });
await settle(); await sleep(600);
await shot('tokyo-transit-agt.png');

// an older map gets the new keys, and its packs' shared private-line car moves on
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 73;
  for (const b of w.styleLibrary.biomes) if (MB.defaults.tokyoPacks.includes(b.id) && b.transit) { for (const k of ['entrance', 'car', 'concourse']) delete b.transit[k]; if (b.id === 'tky-bayside') delete b.transit.streetcar; b.transit.commuter = 'jp-private'; }
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  const tr = (id) => m.styleLibrary.biomes.find((b) => b.id === id).transit;
  return { version: m.version, ent: MB.defaults.tokyoPacks.map((id) => tr(id).entrance), car: tr('tky-ekimae').car, conc: tr('tky-marunouchi').concourse, agt: tr('tky-bayside').streetcar, res: tr('tky-residential').commuter, eki: tr('tky-ekimae').commuter };
});
check('an older map gets the Tokyo transport keys', mig.version >= 74 && mig.ent.every((x) => x === 'tokyo') && mig.car === 'tokyo-metro' && mig.conc === true && mig.agt === 'agt' && mig.res === 'jp-private' && mig.eki === 'jp-commuter', mig);
await t.done();
