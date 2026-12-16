// Tokyo's private railway (TOKYO_PACKS_PLAN.md phase 1b): a commuter line in Tokyo Residential
// Wards is two narrow-gauge tracks on sleepers under steel portals, fenced both sides; six-car
// trains, none standing across a road; Japanese level crossings (striped posts with lamps and an X
// sign on the traffic's own side, raised striped arms, dark panels, stop lines; no arms on a lane
// under 4 m); a small station with two platforms as long as the train, a station building at one
// end with a forecourt to the road and ticket gates at its door, lots kept off it all; the line
// fence open at crossings and along the platforms; the export carries tracks, portals, crossings,
// line fences, the platforms and the station building; nothing drawn passes through anything else.
// An American pack's commuter line keeps one standard-gauge track, no wires or fence, no station
// building, and American crossings (crossbucks).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-rail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a line north-south; a street and a lane across it, a street alongside it for the station
const build = (o) => W((o) => {
  const w = MB.doc.newWorld('rail');
  w.meta.baseBiome = o.pack;
  w.meta.driveSide = o.side;
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -120, y: 0 }, { kind: 'free', x: 120, y: 0 }, null, o.street);
    R.addRoad({ kind: 'free', x: -120, y: 90 }, { kind: 'free', x: 120, y: 90 }, null, o.lane);
    R.addRoad({ kind: 'free', x: 30, y: -300 }, { kind: 'free', x: 30, y: 250 }, null, o.street);
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => { for (const s of segs) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'low', { biome: o.pack }); });
  MB.doc.transact('rail', () => MB.rail.addPath({ kind: 'free', x: 0, y: -300 }, { kind: 'free', x: 0, y: 250 }, null, { railType: 'commuter', grade: 'surface', line: null }));
  const rs = MB.doc.list('rail.segments').find((s) => MB.rail.geo(s).poly.some((p) => p[1] < -200));
  const g = MB.rail.geo(rs);
  let best = 0, bd = 1e9;
  for (let k = 0; k <= 200; k++) { const p = MB.geom.polyAt(g.poly, g.cum, (g.len * k) / 200); const d = Math.abs(p.y + 150); if (d < bd) (bd = d), (best = k / 200); }
  MB.doc.transact('station', () => MB.doc.add('rail.stations', { id: 'st-a', segment: rs.id, at: best, name: 'A' }));
  return rs.id;
}, o);

const segId = await build({ pack: 'tky-residential', side: 'left', street: 'jp-street', lane: 'jp-lane' });
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));

const tk = await W((segId) => {
  const Rail = MB.rail, seg = Rail.seg(segId), st = MB.doc.get('rail.stations', 'st-a'), L = Rail.stationLayout(st), ts = MB.view3d.transitStats;
  const xs = Rail.crossings().filter((c) => c.kind === 'level').map((c) => Rail.crossingLayout(c));
  const g = Rail.geo(seg), s0 = st.at * g.len, fences = Rail.lineFences();
  // a line-fence point beside the platforms (it must be open there)
  const fenceOnPlatform = fences.some((f) => f.points.some((p) => { const n = MB.geom.nearestOnPoly(g.poly, p[0], p[1]), s = g.cum[n.i] + n.f * ((g.cum[n.i + 1] || g.cum[n.i]) - g.cum[n.i]); return Math.abs(s - s0) < L.half; }));
  const lotsOnPlatform = MB.doc.list('lots').filter((l) => L.keepOut.some((k) => (l.polygon || []).some((p) => MB.geom.pointInPoly(k, p[0], p[1]) && MB.geom.nearestOnPoly([...k, k[0]], p[0], p[1]).d > 0.1))).length;
  return {
    spec: Rail.spec(seg), portals: ts.portals, trains: ts.trains, spans: ts.spans, stationBuildings: ts.stationBuildings,
    crossings: xs.map((x) => ({ style: x.style, posts: x.posts.length, arms: x.arms.length, stop: x.stopLines.length, road: MB.roads.dims(MB.roads.seg(x.road)).roadway })),
    half: L.half, building: L.building && { type: L.building.type, forecourt: !!L.building.forecourt, side: L.building.side }, gates: L.gates.length,
    fences: fences.length, fenceOnPlatform, lotsOnPlatform,
    bld: (() => { const b = MB.view3d.stationBuildingFor(st); return b && b.resolved ? { type: b.buildingType, floors: b.resolved.floors, found: b.resolved.foundation } : null; })(),
  };
}, segId);
check('a Tokyo commuter line: two narrow-gauge tracks on sleepers, overhead, fenced', tk.spec.tracks === 2 && tk.spec.gauge === 1.067 && tk.spec.sleepers && tk.spec.overhead === 'jp' && tk.spec.fence, tk.spec);
check('steel portals carry the overhead', tk.portals >= 8, tk.portals);
check('six-car private-railway trains', tk.trains.length >= 1 && tk.trains.every((x) => x.style === 'jp-private' && x.cars === 6), tk.trains);
check('Japanese level crossings: posts, arms and stop lines both ways', tk.crossings.length === 2 && tk.crossings.every((c) => c.style === 'jp' && c.posts === 2 && c.arms === 2 && c.stop === 2), tk.crossings);
check('the station\'s platforms are as long as its six-car train', tk.half >= 62 && tk.half <= 70, tk.half);
check('a small station building with a forecourt and four ticket gates', tk.building && tk.building.type === 'jp-station-small' && tk.building.forecourt && tk.gates === 4 && tk.stationBuildings === 1, tk.building);
check('the station building is one storey, its floor at the platforms\' height', tk.bld && tk.bld.type === 'jp-station-small' && tk.bld.floors === 1 && tk.bld.found > 0.5 && tk.bld.found < 1.5, tk.bld);
check('the line fence is open along the platforms', tk.fences >= 4 && !tk.fenceOnPlatform, tk);
check('no lot on the platforms, the building or its forecourt', tk.lotsOnPlatform === 0, tk.lotsOnPlatform);

// a lane under 4 m gets posts but no arms
const narrow = await W((segId) => {
  const R = MB.roads;
  MB.doc.transact('roji', () => R.addRoad({ kind: 'free', x: -60, y: 180 }, { kind: 'free', x: 60, y: 180 }, null, 'jp-roji'));
  const c = MB.rail.crossings().find((q) => q.kind === 'level' && Math.abs(q.y - 180) < 2), L = c && MB.rail.crossingLayout(c);
  const out = L && { posts: L.posts.length, arms: L.arms.length, width: R.dims(R.seg(c.road)).roadway };
  MB.doc.undo();
  return out;
}, segId);
check('a roji crossing has posts but no arms', narrow && narrow.posts === 2 && narrow.arms === 0, narrow);
await settle();

// the export
const ex = await W(async () => {
  const j = (await MB.exporter.build()).world, s = j.rail.segments.find((q) => q.resolved.tracks);
  const st = j.rail.stations.find((q) => q.id === 'st-a');
  return {
    tracks: s && s.resolved.tracks, portals: s && s.resolved.overhead && s.resolved.overhead.portals.length, bed: s && s.resolved.bedHalfWidth,
    crossings: j.rail.crossings.map((c) => ({ style: c.style, posts: c.posts.length, arms: c.arms.length, raised: c.arms.every((a) => a.raised) })),
    lineFences: j.rail.lineFences.length, platforms: st && st.resolved && st.resolved.platforms.length, sbld: st && st.resolved && st.resolved.building && st.resolved.building.type,
    gates: st && st.resolved && (st.resolved.gates || []).length, bldg: j.buildings.filter((b) => b.station === 'st-a').map((b) => ({ type: b.buildingType, openings: (b.resolved.openings || []).length })),
  };
});
check('the export gives the tracks, gauge and portals', ex.tracks && ex.tracks.count === 2 && ex.tracks.gauge === 1.067 && ex.tracks.offsets.length === 2 && ex.portals >= 8 && ex.bed > 3, ex);
check('the export lists the level crossings with posts and raised arms', ex.crossings.length === 2 && ex.crossings.every((c) => c.style === 'jp' && c.posts === 2 && c.arms === 2 && c.raised), ex.crossings);
check('the export gives the line fences, the platforms, the station building and its gates', ex.lineFences >= 4 && ex.platforms === 2 && ex.sbld === 'jp-station-small' && ex.gates === 4, ex);
check('the station building is written with the buildings, its doors and windows laid out', ex.bldg.length === 1 && ex.bldg[0].type === 'jp-station-small' && ex.bldg[0].openings >= 3, ex.bldg);

// nothing drawn passes through anything else (the railway's own checks included)
const a = await clashAudit(page);
check('the clash audit finds the railway checked', a.railSegs >= 1 && a.crossings === 2 && a.masts >= 16 && a.stations === 1, a);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
check('no train stands across a road', !a.trainOnRoadN, a.trainOnRoad);

const b = await W(() => MB.rail.stationLayout(MB.doc.get('rail.stations', 'st-a')).building);
for (const [name, x, y, dist, yaw, pitch] of [['tokyo-rail-crossing', 0, 90, 12, 90, -16], ['tokyo-rail-station', b.x + 3, b.y, 14, 250, -8], ['tokyo-rail-gates', b.back[0] - 1.2, b.back[1], 9, 160, -16], ['tokyo-rail-line', 0, 150, 34, 180, -22]]) {
  await W(({ x, y, dist, yaw, pitch }) => MB.view3d.lookAt(x, y, dist, yaw, pitch), { x, y, dist, yaw, pitch });
  await settle();
  await shot(name + '.png');
}

// an American pack: one standard-gauge track, no wires, fence or station building; crossbucks
await build({ pack: 'suburban-midwest', side: 'right', street: 'residential-street', lane: 'residential-street' });
await settle();
const us = await W(() => {
  const Rail = MB.rail, seg = MB.doc.list('rail.segments')[0], ts = MB.view3d.transitStats, L = Rail.stationLayout(MB.doc.get('rail.stations', 'st-a'));
  return { spec: Rail.spec(seg), portals: ts.portals || 0, fences: Rail.lineFences().length, building: !!(L && L.building), crossings: Rail.crossings().filter((c) => c.kind === 'level').map((c) => Rail.crossingLayout(c).style) };
});
check('an American commuter line: one standard-gauge track, no overhead, no fence', us.spec.tracks === 1 && us.spec.gauge === 1.435 && !us.spec.overhead && !us.spec.fence && !us.portals && !us.fences, us);
check('American level crossings and no station building', us.crossings.length === 2 && us.crossings.every((s) => s === 'us') && !us.building, us);
const ua = await clashAudit(page);
check('nothing drawn passes through anything else (American line)', clashOk(ua), clashBad(ua));
await W(() => MB.view3d.lookAt(0, 0, 14, 270, -14));
await settle();
await shot('tokyo-rail-us-crossing.png');
await t.done();
