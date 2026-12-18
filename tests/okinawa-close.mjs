// Okinawa's close level (OKINAWA_PACKS_PLAN.md phase 7, js/close-city.js, js/shrubgen.js): with
// Better GFX on, near the camera, roof water tanks get their ribs, valves and plates, shisa their
// faces and mane curls, breeze-block screens the block's own pattern in every cell, an amahaji
// its post stones and brackets; the arched gate its coursing and white mortar, the Ferris wheel
// its gondolas' frames and rim bulbs; the monorail's piers their bearings and downpipes, its
// stations their screen doors, benches and name boards; and the gajumaru and the pandanus their
// own close models (aerial roots, stilt roots). Within the city pieces' triangle budget.
import { boot } from './harness.mjs';
const t = await boot('okinawa-close');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const STREETS = [
  ['town', 'oki-town', 'residential', 'medium'],
  ['village', 'oki-village', 'residential', 'low'],
  ['naha', 'oki-naha', 'commercial', 'medium'],
];
const setup = await W((STREETS) => {
  const w = MB.doc.newWorld('okinawa-close');
  w.meta.baseBiome = 'oki-town';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const D = MB.doc, R = MB.roads, B = MB.buildings, Lv = MB.levels;
  D.transact('map', () => {
    STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -120, y: 900 - i * 300 }, { kind: 'free', x: 120, y: 900 - i * 300 }, null, 'jp-street'));
    // the monorail down an avenue of its own
    R.addRoad({ kind: 'free', x: -200, y: -300 }, { kind: 'free', x: 200, y: -300 }, null, 'jp-arterial');
    MB.rail.addPath({ kind: 'free', x: -200, y: -300 }, { kind: 'free', x: 200, y: -300 }, null, { railType: 'monorail', grade: 'surface', line: null }, { nodeProps: { level: 10 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
  });
  const segs = D.list('roads.segments');
  D.transact('zones', () => {
    STREETS.forEach(([, pack, use, density], i) => {
      const seg = segs.find((g) => Math.abs(R.geo(g).poly[0][1] - (900 - i * 300)) < 1);
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, use, density, { biome: pack });
    });
  });
  const rs = D.list('rail.segments').sort((a, b) => MB.rail.geo(b).len - MB.rail.geo(a).len)[0];
  D.transact('station', () => D.add('rail.stations', { id: 'st-mono', segment: rs.id, at: 0.5, name: 'Harbour' }));
  // the arched gate and the Ferris wheel on open ground; a gajumaru and pandanus grove
  const out = {};
  D.transact('landmarks', () => {
    [['d-oki-arch-gate', -600, -900], ['d-oki-ferris-wheel', 600, -900]].forEach(([id, x, y]) => {
      const d = D.list('designs').find((q) => q.id === id);
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, x, y));
      D.add('lots', lot);
      B.create(lot, 'landmark', true, d.id);
      const b = B.onLot(lot.id);
      out[id] = b ? { at: MB.poly.centroid(b.resolved.footprint), fd: b.resolved.frontDir } : null;
    });
  });
  D.transact('trees', () => {
    for (let j = 0; j < 3; j++) D.add('trees', { id: 'tr-gaj' + j, x: -20 + j * 14, y: -1500, species: 'gajumaru' });
    for (let j = 0; j < 4; j++) D.add('trees', { id: 'tr-pan' + j, x: -14 + j * 7, y: -1488, species: 'pandanus' });
  });
  return out;
}, STREETS);
await sleep(3000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.closeup.toggle(true));
await settle();
const look = async (x, y, d, yaw, pitch, up, name) => {
  await W(([x, y, d, yaw, pitch, up]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + up }));
  }, [x, y, d, yaw, pitch, up]);
  await settle();
  const st = await W(() => Object.assign({}, MB.closeCity.stats));
  console.log(name.padEnd(12), JSON.stringify(st));
  await shot('okinawa-close-' + name + '.png');
  return st;
};
const seen = {};
// the streets from the sidewalk; the town's roofs from up by them
seen.town = await look(10, 914, 16, 200, -4, 3, 'town');
seen.roofs = await look(10, 914, 22, 200, -24, 12, 'town-roofs');
seen.village = await look(10, 588, 14, 200, -8, 3, 'village');
seen.naha = await look(10, 314, 16, 200, -4, 3, 'naha');
// (and a building that has the breeze-block screens, from its street: which buildings roll them is
// the city's own choice, so the fixed views above may miss every one)
const hb = await W(() => {
  const b = MB.doc.list('buildings').find((q) => q.resolved && q.resolved.frontDir && (q.resolved.features || []).includes('hana-block'));
  if (!b) return null;
  const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
  return { x: c[0] + fd[0] * dep, y: c[1] + fd[1] * dep, yaw: (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI };
});
if (hb) seen.screens = await look(hb.x, hb.y, 14, hb.yaw + 20, -6, 3, 'screens');
const g = setup['d-oki-arch-gate'], f = setup['d-oki-ferris-wheel'], yawOf = (o, off) => (Math.atan2(-o.fd[0], -o.fd[1]) * 180) / Math.PI + off;
seen.gate = await look(g.at[0], g.at[1], 14, yawOf(g, 20), -6, 0, 'arch-gate');
seen.wheel = await look(f.at[0], f.at[1], 40, yawOf(f, 15), 4, 0, 'ferris-wheel');
seen.station = await look(0, -300, 34, 160, -8, 4, 'monorail');
// a monorail car standing at the station, close (js/close-props.js car, o.mono)
const mc = await W(() => MB.view3d.closeHost().cityNear(0, -300, 200).find((q) => q.k === 'car' && q.mono) || null);
check('the monorail\'s cars are recorded for the close level', !!mc, mc && { L: mc.L, cabA: mc.cabA, cabB: mc.cabB });
if (mc) {
  const cab = mc.cabA ? -1 : 1, n = [-mc.t[1], mc.t[0]], e = [mc.x + mc.t[0] * cab * mc.L / 2, mc.y + mc.t[1] * cab * mc.L / 2];
  await W(([e, z, d]) => {
    const yaw = (Math.atan2(-d[0], -d[1]) * 180) / Math.PI;
    MB.view3d.lookAt(e[0], e[1], 9, yaw, -6);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: z + 2.2 }));
  }, [e, mc.z0, [mc.t[0] * cab + n[0] * 0.7, mc.t[1] * cab + n[1] * 0.7]]);
  await settle();
  const ms = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level draws the monorail car', (ms.car || 0) >= 1, ms);
  await shot('okinawa-close-monorail-car.png');
}
// a rolling shutter drawn part way or all the way down, close (js/close-props.js shutterRoll)
let sr = null;
for (const [x, y] of [[10, 914], [10, 588], [10, 314]]) {
  await W(([x, y]) => MB.view3d.lookAt(x, y, 16, 200, -4), [x, y]);
  await settle();
  sr = await W(([x, y]) => MB.view3d.closeHost().cityNear(x, y, 200).filter((q) => q.k === 'shutter-roll' && q.down > 0.3 && q.z < 6).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null, [x, y]);
  if (sr) break;
}
check('a rolling shutter drawn down', !!sr, sr && { down: sr.down, w: sr.w, h: sr.h });
if (sr) {
  await W(([o]) => { MB.view3d.lookAt(o.x, o.y, 0, 0, 0); }, [sr]);
  await settle();
  await W(([o]) => {
    const d = 3, yaw = (Math.atan2(-(o.n[0] + o.t[0] * 0.4), -(o.n[1] + o.t[1] * 0.4)) * 180) / Math.PI;
    MB.view3d.lookAt(o.x, o.y, d, yaw, -4);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: o.z + 0.3 }));
  }, [sr]);
  await settle();
  const ps = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level draws the shutter', (ps['shutter-roll'] || 0) >= 1, ps);
  await shot('okinawa-close-shutter.png');
}
const sum = (k) => Object.values(seen).reduce((a, s) => a + (s[k] || 0), 0);
check('roof water tanks close up', sum('tank') >= 2, Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.tank || 0])));
check('shisa close up', sum('shisa') >= 1, Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.shisa || 0])));
check('amahaji close up', sum('amahaji') >= 1, Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.amahaji || 0])));
check('breeze-block screens close up', sum('hana') >= 1, Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.hana || 0])));
check('the arched gate close up', (seen.gate['arch-gate'] || 0) === 1, seen.gate);
check('the Ferris wheel close up', (seen.wheel['ferris-wheel'] || 0) === 1, seen.wheel);
check('the monorail: piers and the station close up', (seen.station['mono-pier'] || 0) >= 1 && (seen.station['mono-station'] || 0) === 1, seen.station);
check('the city pieces stay within budget (under 400k triangles)', Object.values(seen).every((s) => s.tris < 400000), Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.tris])));
// the trees: their own close models
await W(() => { MB.view3d.lookAt(0, -1494, 22, 180, -4); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + 1 })); });
await settle();
const drawn = await W(() => Object.assign({}, MB.closeup.drawn));
console.log('trees', JSON.stringify(drawn));
check('the gajumaru and the pandanus have their own close models', drawn.Gen_Gajumaru >= 3 && drawn.Gen_Pandanus >= 4, drawn);
await shot('okinawa-close-trees.png');
await t.done();
