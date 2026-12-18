// The rural Japan local line (RURAL_JAPAN_PACKS_PLAN.md phase 6): a commuter line in a rural pack
// is one narrow-gauge track on sleepers, no overhead wire, no line fence; two-car diesel railcars
// (an exhaust stack and radiator on the roof, no pantograph); Japanese level crossings; short
// platforms for the two cars; a wooden country station at a platform's end, its floor at the
// platform, lots kept off it; nothing drawn passes through anything else; an older map with a
// rural pack gets the line and the station type (98 -> 99).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-local-line');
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

const segId = await build({ pack: 'rj-satoyama', side: 'left', street: 'jp-street', lane: 'jp-lane' });
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));

const rl = await W((segId) => {
  const Rail = MB.rail, seg = Rail.seg(segId), st = MB.doc.get('rail.stations', 'st-a'), L = Rail.stationLayout(st), ts = MB.view3d.transitStats;
  const xs = Rail.crossings().filter((c) => c.kind === 'level').map((c) => Rail.crossingLayout(c));
  const lotsOnPlatform = MB.doc.list('lots').filter((l) => L.keepOut.some((k) => (l.polygon || []).some((p) => MB.geom.pointInPoly(k, p[0], p[1]) && MB.geom.nearestOnPoly([...k, k[0]], p[0], p[1]).d > 0.1))).length;
  return {
    spec: Rail.spec(seg), portals: ts.portals || 0, trains: ts.trains, fences: Rail.lineFences().length,
    crossings: xs.map((x) => x.style), half: L.half, platforms: L.platforms.length, sides: L.sides, bside: L.building && L.building.side, building: L.building && { type: L.building.type, forecourt: !!L.building.forecourt },
    lotsOnPlatform,
    bld: (() => { const b = MB.view3d.stationBuildingFor(st); return b && b.resolved ? { type: b.buildingType, floors: b.resolved.floors, found: b.resolved.foundation, roof: b.resolved.roof } : null; })(),
  };
}, segId);
console.log('line', JSON.stringify(rl));
check('a rural line: one narrow-gauge track on sleepers, no overhead wire, no line fence', rl.spec.tracks === 1 && rl.spec.gauge === 1.067 && rl.spec.sleepers && !rl.spec.overhead && !rl.spec.fence && rl.portals === 0 && rl.fences === 0, rl.spec);
check('two-car diesel railcars', rl.trains.length >= 1 && rl.trains.every((x) => x.style === 'jp-dmu' && x.cars === 2), rl.trains);
const ex = await W((segId) => { const o = MB.exporter.railBuild(MB.rail.seg(segId)); return { car: o.car, canopy: o.platformCanopy, tracks: o.tracks && o.tracks.count }; }, segId);
check('the export names the railcar and the canopy colour (WORLD_FORMAT_V1.md, save v101)', ex.car === 'jp-dmu' && ex.canopy === '#5e6b62' && ex.tracks === 1, ex);
check('Japanese level crossings', rl.crossings.length === 2 && rl.crossings.every((c) => c === 'jp'), rl.crossings);
check("the platforms are as long as the two-car train, no longer", rl.half >= 20 && rl.half <= 30, rl.half);
check('one platform at a single-track halt, on the station building\'s side', rl.platforms === 1 && rl.sides.length === 1 && rl.sides[0] === rl.bside, { platforms: rl.platforms, sides: rl.sides, bside: rl.bside });
check('a wooden country station at the platform end, one storey, its floor at the platform', rl.building && rl.building.type === 'rj-station-wood' && rl.bld && rl.bld.type === 'rj-station-wood' && rl.bld.floors === 1 && rl.bld.found > 0.5 && rl.bld.found < 1.5, rl);
check('no lot on the platforms, the building or its forecourt', rl.lotsOnPlatform === 0, rl.lotsOnPlatform);
const a = await clashAudit(page);
check('the clash audit finds the railway checked', a.railSegs >= 1 && a.crossings === 2 && a.stations === 1, a);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
check('no train stands across a road', !a.trainOnRoadN, a.trainOnRoad);

const b = await W(() => MB.rail.stationLayout(MB.doc.get('rail.stations', 'st-a')).building);
const tr = await W(() => { const L = MB.rail.stationLayout(MB.doc.get('rail.stations', 'st-a')); return L ? [L.x, L.y] : null; }); // (the train stands at the station)
for (const [name, x, y, dist, yaw, pitch] of [['rj-line-station', b.x + 3, b.y, 16, 250, -12], ['rj-line-crossing', 0, 90, 14, 90, -18], ['rj-line-line', 0, 150, 40, 180, -24]].concat(tr ? [['rj-line-train', tr[0], tr[1], 30, 60, -18]] : [])) {
  await W(({ x, y, dist, yaw, pitch }) => MB.view3d.lookAt(x, y, dist, yaw, pitch), { x, y, dist, yaw, pitch });
  await settle();
  await shot(name + '.png');
}

// the same station made a halt: a short platform, a shelter, no building, gates or signals; exported
const ht = await W(async () => {
  const D = MB.doc, Rail = MB.rail;
  D.transact('halt', () => D.update('rail.stations', 'st-a', { halt: true }));
  const st = D.get('rail.stations', 'st-a'), L = Rail.stationLayout(st), ex = (await MB.exporter.build({})).world;
  const xs = (ex.rail.stations || []).find((q) => q.id === 'st-a');
  return { half: L.half, platforms: L.platforms.length, building: !!L.building, gates: L.gates.length, shelters: (L.shelters || []).length, signals: Rail.stationSignals(st).length, x: L.x, y: L.y, n: [L.nx * L.sides[0], L.ny * L.sides[0]], off: L.off, exported: xs && xs.resolved ? { halt: xs.resolved.halt, shelters: (xs.resolved.shelters || []).length } : null };
});
check('a halt: a platform as long as the train, one shelter, no building, gates or signals', ht.half >= 10 && ht.half <= 26 && ht.platforms === 1 && !ht.building && !ht.gates && ht.shelters === 1 && !ht.signals, ht);
check('the export marks the halt and its shelter', !!ht.exported && ht.exported.halt && ht.exported.shelters === 1, ht.exported);
await settle();
{
  const sx = ht.x + ht.n[0] * (ht.off + 1), sy = ht.y + ht.n[1] * (ht.off + 1);
  await W(([x, y, n]) => MB.view3d.lookAt(x, y, 16, (Math.atan2(n[0], n[1]) * 180) / Math.PI + 25, -42), [sx, sy, ht.n]);
  await settle();
  await shot('rj-line-halt.png');
}
const ha = await clashAudit(page);
check('nothing drawn passes through anything else at the halt', clashOk(ha), clashBad(ha));

// the same station given a passing loop (st.loop): two platforms, the loop's beyond a second
// track swung out on the side away from the building, through turnouts beyond the platforms' ends
const lp = await W(() => {
  const D = MB.doc, Rail = MB.rail;
  D.transact('loop', () => D.update('rail.stations', 'st-a', { halt: undefined, loop: true }));
  const st = D.get('rail.stations', 'st-a'), L = Rail.stationLayout(st);
  const lots = D.list('lots').filter((l) => L.loop && l.polygon.some((q) => { const dx = q[0] - L.x, dy = q[1] - L.y, a = dx * L.tx + dy * L.ty, o = (dx * L.nx + dy * L.ny) * L.loop.side; return Math.abs(a) < L.half + L.loop.T && o > 0 && o < L.off + L.loop.d + 1.8; })).length;
  return { loop: L.loop, platforms: L.platforms.length, sides: L.sides, bside: L.building ? L.building.side : null, mid: L.loop ? Rail.loopOffset(L, L.s) : 0, end: L.loop ? Rail.loopOffset(L, L.loop.s0 + 1) : null, lots, x: L.x, y: L.y, n: L.loop ? [L.nx * L.loop.side, L.ny * L.loop.side] : null, off: L.off, half: L.half, t: [L.tx, L.ty] };
});
check('a passing loop: a second track swung out away from the building, two platforms, easing in at the turnouts', !!lp.loop && lp.platforms === 2 && lp.loop.side === -lp.bside && Math.abs(Math.abs(lp.mid) - 3.8) < 0.01 && Math.abs(lp.end) < 0.1, lp);
check('lots keep clear of the loop', lp.lots === 0, lp);
await settle();
const loops = await W(() => (MB.view3d.transitStats || {}).loops || 0);
check('the 3D view lays the loop\'s track', loops >= 1, loops);
const lw0 = await W(() => ({ waits: MB.rail.loopWaits(MB.doc.get('rail.stations', 'st-a')), trains: (MB.view3d.transitStats || {}).trains.filter((x) => x.at === 'loop') }));
check('at half the loops (by the station id) the other train waits on the loop: st-a does', lw0.waits && lw0.trains.length === 1 && lw0.trains[0].style === 'jp-dmu' && lw0.trains[0].cars === 2, lw0);
{
  // from the loop's side, over the turnout beyond one end of the platforms
  const sx = lp.x + lp.n[0] * 2 + lp.t[0] * (lp.half + 12), sy = lp.y + lp.n[1] * 2 + lp.t[1] * (lp.half + 12);
  await W(([x, y, n]) => MB.view3d.lookAt(x, y, 45, (Math.atan2(n[0], n[1]) * 180) / Math.PI + 180 + 40, -28), [sx, sy, lp.n]);
  await settle();
  await shot('rj-line-loop.png');
}
const la = await clashAudit(page);
check('nothing drawn passes through anything else at the loop', clashOk(la), clashBad(la));

// the loop's walkway (kounai fumikiri): ramps down each platform's end and a deck over both tracks
// at the building's end, short of the departure signals, the deck's top just under the rails'
const wk = await W(() => {
  const D = MB.doc, Rail = MB.rail, G = MB.geom, st = D.get('rail.stations', 'st-a'), L = Rail.stationLayout(st), Wk = L.walkway;
  if (!Wk) return null;
  const seg = Rail.seg(st.segment), g = Rail.geo(seg), p = G.polyAt(g.poly, g.cum, Wk.s);
  const loopAt = Rail.loopOffset(L, Wk.s), dk = Wk.deck, ring = [...dk, dk[0]];
  const across = dk.map((c) => (c[0] - p.x) * L.nx + (c[1] - p.y) * L.ny), lo = Math.min(...across), hi = Math.max(...across);
  const sig = Rail.stationSignals(st).map((q) => (G.pointInPoly(dk, q.x, q.y) ? 0 : G.nearestOnPoly(ring, q.x, q.y).d));
  const bf = L.building.footprint, bclear = Wk.ramps.every((r) => r.poly.every((c) => !G.pointInPoly(bf, c[0], c[1]))) && dk.every((c) => !G.pointInPoly(bf, c[0], c[1]));
  const lots = D.list('lots').filter((l) => (l.polygon || []).some((q) => G.pointInPoly(dk, q[0], q[1]) || Wk.ramps.some((r) => G.pointInPoly(r.poly, q[0], q[1])))).length;
  return { end: Wk.end, bend: L.building.end, spans: lo < -1 && hi > 1 && lo < loopAt - 1 && hi > loopAt + 1 && Math.min(-lo, hi) > 0, lo, hi, loopAt, sig: Math.min(...sig), bclear, lots, ramps: Wk.ramps.length, x: p.x, y: p.y, t: [L.tx, L.ty], n: [L.nx, L.ny], side: L.loop.side, ts: (MB.view3d.transitStats || {}).walkways || 0, ex: !!MB.exporter };
});
console.log('walkway', JSON.stringify(wk));
check('a passing loop has a walkway at the building\'s end: two ramps, a deck over both tracks', !!wk && wk.end === wk.bend && wk.ramps === 2 && wk.spans, wk);
check('the walkway keeps clear of the departure signals (0.5 m), the building and the lots', !!wk && wk.sig > 0.5 && wk.bclear && wk.lots === 0, wk);
check('the 3D view builds the walkway', !!wk && wk.ts >= 1, wk);
{
  // from between the tracks beyond the walkway, looking back along the platforms
  const sx = wk.x + wk.t[0] * wk.end * 13 + wk.n[0] * wk.side * 1.9, sy = wk.y + wk.t[1] * wk.end * 13 + wk.n[1] * wk.side * 1.9;
  await W(([x, y, h]) => MB.view3d.setCamera({ x, y, z: 2.4, yaw: h, pitch: -14, dist: 0.1 }), [sx, sy, (Math.atan2(-wk.t[0] * wk.end, -wk.t[1] * wk.end) * 180) / Math.PI]);
  await settle();
  await shot('rj-line-walkway.png');
}
const lw = await clashAudit(page);
check('nothing drawn passes through anything else at the walkway', clashOk(lw), clashBad(lw));

// the footbridge (st.footbridge, kosenkyo) in place of the walkway: a deck over both tracks at the
// end away from the building, high enough over the rails, a stair down each platform inside it,
// clear of the building, the gates and the departure signals
await W(() => MB.doc.transact('footbridge', () => MB.doc.update('rail.stations', 'st-a', { footbridge: true })));
await sleep(1500);
const fb = await W(() => {
  const D = MB.doc, Rail = MB.rail, G = MB.geom, st = D.get('rail.stations', 'st-a'), L = Rail.stationLayout(st), F = L.footbridge;
  if (!F) return { none: true, walkway: !!L.walkway };
  const loopAt = Rail.loopOffset(L, F.s), across = F.deck.map((c) => (c[0] - L.x) * L.nx + (c[1] - L.y) * L.ny), lo = Math.min(...across), hi = Math.max(...across);
  const inPlat = F.stairs.every((q) => L.platforms.some((pl) => q.poly.every((c) => G.pointInPoly(pl, c[0], c[1]) || G.nearestOnPoly([...pl, pl[0]], c[0], c[1]).d < 0.2)));
  const bf = L.building.footprint, all = [F.deck, ...F.stairs.map((q) => q.poly)];
  const bclear = all.every((pl) => pl.every((c) => !G.pointInPoly(bf, c[0], c[1])));
  const gclear = L.gates.every((g) => all.every((pl) => !G.pointInPoly(pl, g.x, g.y)));
  const sig = Rail.stationSignals(st).map((q) => Math.min(...all.map((pl) => (G.pointInPoly(pl, q.x, q.y) ? 0 : G.nearestOnPoly([...pl, pl[0]], q.x, q.y).d))));
  return { walkway: !!L.walkway, end: F.end, bend: L.building.end, spans: lo < Math.min(0, loopAt) - 1 && hi > Math.max(0, loopAt) + 1, under: F.under, stairs: F.stairs.length, inPlat, bclear, gclear, sig: Math.min(...sig), drawn: (MB.view3d.transitStats || {}).footbridges || 0, x: L.x, y: L.y, t: [L.tx, L.ty], n: [L.nx, L.ny], a: F.a, o: F.stairs[0].o, foot: F.stairs[0].aFoot };
});
console.log('footbridge', JSON.stringify(fb));
check('a footbridge takes the walkway\'s place: a deck over both tracks at the end away from the building, 5 m or more over the rails', !fb.none && !fb.walkway && fb.end === -fb.bend && fb.spans && fb.under >= 5, fb);
check('a stair down each platform, inside it; clear of the building, the gates and the signals', fb.stairs === 2 && fb.inPlat && fb.bclear && fb.gclear && fb.sig > 0.5, fb);
check('the 3D view builds the footbridge', fb.drawn >= 1, fb);
{
  // from the platform beyond the stair's foot, looking along it to the bridge
  const back = fb.foot - Math.sign(fb.a) * 7, sx = fb.x + fb.t[0] * back + fb.n[0] * (fb.o - Math.sign(fb.o) * 1.2), sy = fb.y + fb.t[1] * back + fb.n[1] * (fb.o - Math.sign(fb.o) * 1.2);
  await W(([x, y, h]) => MB.view3d.setCamera({ x, y, z: 3.2, yaw: h, pitch: 4, dist: 0.1 }), [sx, sy, (Math.atan2(fb.t[0] * Math.sign(fb.a), fb.t[1] * Math.sign(fb.a)) * 180) / Math.PI]);
  await settle();
  await shot('rj-line-footbridge.png');
  await W(([x, y]) => MB.view3d.lookAt(x, y, 40, 60, -22), [fb.x + fb.t[0] * fb.a, fb.y + fb.t[1] * fb.a]);
  await settle();
  await shot('rj-line-footbridge-oblique.png');
}
const fa = await clashAudit(page);
check('nothing drawn passes through anything else at the footbridge', clashOk(fa), clashBad(fa));

const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 98;
  for (const b of w.styleLibrary.biomes) if (/^rj-/.test(b.id)) delete b.transit;
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => t.id !== 'rj-station-wood');
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  const rj = lib.biomes.filter((b) => /^rj-/.test(b.id));
  return { version: m.version, rj: rj.length, lines: rj.filter((b) => b.transit && b.transit.commuter === 'jp-dmu').length, station: lib.buildingTypes.some((t) => t.id === 'rj-station-wood') };
});
check('an older map with the rural packs gets the local line and the wooden station', mig.version >= 99 && mig.rj >= 6 && mig.lines === mig.rj && mig.station, mig);

await t.done();
