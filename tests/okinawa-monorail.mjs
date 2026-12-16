// The monorail (OKINAWA_PACKS_PLAN.md phase 3): a rail type `monorail` drawn at its 10 m preset
// down an avenue's median is a straddle-beam line: a concrete beam per track on T-shaped piers about
// every 21 m, none standing in a cross street; it makes no crossings with the roads under it; lots
// along the avenue still build (only a narrow band under the beams is kept clear) and nothing built
// reaches up into the beams; its cars are two-car straddle sets standing over the beams, at its
// station too, which straddles the street with a platform each side, a concourse under them high
// enough for traffic, and a stair down each side; the export carries the beams and piers.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('okinawa-monorail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const types = await W(() => ({ type: !!MB.rail.TYPES.find((t) => t.id === 'monorail' && t.monorail), preset: MB.rail.PRESETS.monorail, car: !!MB.view3d.TRANSIT_CARS.monorail && MB.view3d.TRANSIT_CARS.monorail.straddle }));
check('the monorail is a rail type with its own 10 m preset and straddle cars', types.type && types.preset === 10 && types.car, types);

await W(() => {
  const w = MB.doc.newWorld('monorail');
  w.meta.baseBiome = 'oki-naha';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, Lv = MB.levels;
  // the avenue along y = 0, two cross streets, the monorail down the avenue's median
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -320, y: 0 }, { kind: 'free', x: 320, y: 0 }, null, 'jp-arterial');
    R.addRoad({ kind: 'free', x: -100, y: -150 }, { kind: 'free', x: -100, y: 150 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: 140, y: -150 }, { kind: 'free', x: 140, y: 150 }, null, 'jp-street');
    MB.rail.addPath({ kind: 'free', x: -320, y: 0 }, { kind: 'free', x: 320, y: 0 }, null, { railType: 'monorail', grade: 'surface', line: null }, { nodeProps: { level: 10 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
  });
  const avenue = MB.doc.list('roads.segments').filter((s) => { const p = MB.roads.geo(s).poly; return Math.abs(p[0][1]) < 1 && Math.abs(p[p.length - 1][1]) < 1; });
  MB.doc.transact('zones', () => { for (const s of avenue) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: 'oki-naha' }); });
  // a station on the longest stretch
  const rs = MB.doc.list('rail.segments').sort((a, b) => MB.rail.geo(b).len - MB.rail.geo(a).len)[0];
  MB.doc.transact('station', () => MB.doc.add('rail.stations', { id: 'st-mono', segment: rs.id, at: 0.5, name: 'Market' }));
  window.__st = rs.id;
});
await sleep(4000);
const data = await W(() => {
  const Rail = MB.rail, segs = MB.doc.list('rail.segments');
  const piers = segs.flatMap((s) => Rail.monorailPiers(s));
  // a pier in a cross street's roadway (x = -100 or 140, the 6 m street's half plus a margin)
  const inStreet = piers.filter((p) => [-100, 140].some((x) => Math.abs(p.x - x) < 3.6));
  const gaps = [];
  const xs = piers.map((p) => p.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) gaps.push(Math.round((xs[i] - xs[i - 1]) * 10) / 10);
  const crossings = Rail.crossings().filter((c) => segs.some((s) => s.id === c.rail || s.id === c.railSeg));
  const D = MB.doc, bs = D.list('buildings').filter((b) => b.resolved && b.resolved.footprint);
  // a building reaching into the band under the beams (3.5 m each side of the line) above 8 m
  const underBeam = bs.filter((b) => b.resolved.footprint.some((p) => Math.abs(p[1]) < 4.2) && b.resolved.height > 8).map((b) => b.buildingType);
  const styles = segs.map((s) => MB.levels.bridgeRuns(s, Rail).length ? MB.levels.bridgeOf(s, null, Rail).style : null);
  return { segs: segs.length, piers: piers.length, inStreet: inStreet.map((p) => [p.x, p.y]), maxGap: Math.max(...gaps), minGap: Math.min(...gaps), crossings: crossings.length, allCrossings: Rail.crossings().length, buildings: bs.length, north: bs.filter((b) => b.resolved.footprint[0][1] > 0).length, south: bs.filter((b) => b.resolved.footprint[0][1] < 0).length, underBeam, styles, tracks: Rail.spec(segs[0]).tracks };
});
console.log('data', JSON.stringify(data));
check('piers stand about every 21 m, none in a cross street', data.piers >= 25 && data.maxGap <= 30 && data.minGap >= 10 && !data.inStreet.length, data);
check('the line is two tracks, built as the monorail beam', data.tracks === 2 && data.styles.filter(Boolean).every((s) => s === 'monorail-beam'), data);
check('it makes no crossings with the roads under it', data.allCrossings === 0, data);
check('lots along the avenue still build on both sides, none reaching into the beams', data.north > 6 && data.south > 6 && !data.underBeam.length, data);

await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));
await settle();
const ts = await W(() => {
  const s = MB.view3d.transitStats, m = s.monorail || {};
  return { beams: m.beams, piers: (m.piers || []).length, pierLow: (m.piers || []).filter((p) => p.cap - p.ground < 6).length, stations: m.stations, trains: s.trains, spans: s.spans };
});
console.log('ts', JSON.stringify(ts));
check('the 3D view draws the beams and the piers', ts.beams >= 2 && ts.piers >= 25 && ts.pierLow === 0, { beams: ts.beams, piers: ts.piers, low: ts.pierLow });
const st = ts.stations && ts.stations[0];
check('its station straddles the street: platforms at the cars\' floor, a concourse over the traffic (4 m+ clear), a stair down each side', !!st && st.floor > 9.5 && st.floor < 11 && st.concourse >= 4 && st.stairs.length === 2, st);
check('two-car monorail sets stand at the station and out on the line', ts.trains.filter((x) => x.style === 'monorail' && x.cars === 2).length >= 1 && ts.trains.some((x) => x.at === 'station' && x.style === 'monorail'), ts.trains);
// the stairs come down on the pavement, not in the traffic lanes (the avenue: 4 lanes of 3.25 m and a 2 m median)
const carriage = 2 * 3.25 + 1 + 0.5;
check('each stair comes down on the pavement, beyond the carriageway', st && st.stairs.every((p) => Math.abs(p.y) > carriage + 0.5 && Math.abs(p.y) < carriage + 3.5), st && st.stairs);
const trees = await W(() => {
  const L = MB.rail.monorailStation(MB.doc.get('rail.stations', 'st-mono')), all = MB.doc.list('roads.segments').flatMap((s) => MB.treegen.forSeg(s));
  return { n: all.length, under: all.filter((t) => L.keepOut.some((k) => MB.geom.pointInPoly(k, t.x, t.y))).length };
});
check('no street tree stands under the station, its walkways or stairs', trees.n > 20 && trees.under === 0, trees);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(clash), clashBad(clash));

const ex = await W(async () => {
  const w = (await MB.exporter.build()).world, s = w.rail.segments[0];
  return { type: s.railType, mono: s.resolved.monorail ? { beam: s.resolved.monorail.beam, piers: s.resolved.monorail.piers.length } : null, tracks: s.resolved.tracks };
});
check('the export carries the beams and the piers', ex.type === 'monorail' && ex.mono && ex.mono.beam.width === 0.85 && ex.mono.piers > 3 && ex.tracks.count === 2, ex);

await W(() => MB.view3d.lookAt(-150, 0, 80, 84, -13));
await settle();
await sleep(800);
await shot('okinawa-monorail-line.png');
const sp = await W(() => { const st = MB.doc.get('rail.stations', 'st-mono'), p = MB.rail.stationPos(st); return [p.x, p.y]; });
await W((sp) => MB.view3d.lookAt(sp[0], sp[1], 52, 80, -12), sp);
await settle();
await sleep(800);
await shot('okinawa-monorail-station.png');
await W((sp) => MB.view3d.lookAt(sp[0], sp[1] + 4, 34, 96, 6), sp);
await settle();
await sleep(800);
await shot('okinawa-monorail-street.png');

await t.done();
