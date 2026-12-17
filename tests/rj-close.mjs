// Rural Japan's close level (RURAL_JAPAN_PACKS_PLAN.md phase 8, js/close-city.js kaya,
// js/close-props.js car): with Better GFX on, near the camera, a thatched roof gets its ridge bundle
// with timber cross-pieces and end boards and moss on the north
// slopes (no ribs: they read as planks); the local line's diesel railcar its exhaust stack, radiator fans, engine and fuel tank
// (and no air conditioners standing on them); the town houses' ground-floor windows their wooden
// lattice (koshi); a paddy's rows their rice hills, blade by blade;
// a gangi arcade its post stones, braces, ribbed roof, gutter and lamps; a kura its namako tiling,
// door surround, open fire doors and window bars; tin over thatch its corrugations, rust and caps.
// Shots gfx-rj-*.
import { boot } from './harness.mjs';
const t = await boot('rj-close');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a satoyama street of old farmhouses, the gassho house on open ground, the local line beside them
const setup = await W(() => {
  const w = MB.doc.newWorld('rj-close');
  w.meta.baseBiome = 'rj-satoyama';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const D = MB.doc, R = MB.roads, B = MB.buildings;
  D.transact('map', () => {
    R.addRoad({ kind: 'free', x: -140, y: 300 }, { kind: 'free', x: 140, y: 300 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: -140, y: 700 }, { kind: 'free', x: 140, y: 700 }, null, 'jp-street');
  });
  const segs = D.list('roads.segments'), seg = segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - 300) < 1), old = segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - 700) < 1);
  D.transact('zones', () => { for (const side of [1, -1]) { MB.zones.setZone(seg.id, side, 'residential', 'estate', { biome: 'rj-satoyama' }); MB.zones.setZone(old.id, side, 'residential', 'low', { biome: 'rj-oldtown' }); } });
  const out = {};
  D.transact('landmarks', () => {
    const d = D.list('designs').find((q) => q.id === 'd-rj-gassho-house');
    const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, -400, -400));
    D.add('lots', lot);
    B.create(lot, d.buildingType, true, d.id);
    const b = B.onLot(lot.id);
    out.gassho = b ? { at: MB.poly.centroid(b.resolved.footprint), fd: b.resolved.frontDir } : null;
    out.gasshoId = b && b.id;
  });
  D.transact('rail', () => MB.rail.addPath({ kind: 'free', x: 400, y: -500 }, { kind: 'free', x: 400, y: 100 }, null, { railType: 'commuter', grade: 'surface', line: null }));
  const rs = D.list('rail.segments')[0];
  D.transact('station', () => D.add('rail.stations', { id: 'st-a', segment: rs.id, at: 0.5, name: 'A' }));
  // (the paddy farms on a road of their own, made last so the rest come out as before)
  D.transact('farms', () => R.addRoad({ kind: 'free', x: -300, y: -1100 }, { kind: 'free', x: 300, y: -1100 }, null, 'jp-street'));
  const farmSeg = D.list('roads.segments').find((g) => Math.abs(MB.roads.geo(g).poly[0][1] + 1100) < 1);
  D.transact('farm-zones', () => { for (const side of [1, -1]) MB.zones.setZone(farmSeg.id, side, 'industrial', 'low', { biome: 'rj-satoyama' }); });
  // (a Snow Country gangi shop street, last of all)
  D.transact('gangi', () => R.addRoad({ kind: 'free', x: 600, y: 1100 }, { kind: 'free', x: 800, y: 1100 }, null, 'jp-street'));
  const gSeg = D.list('roads.segments').find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - 1100) < 1);
  D.transact('gangi-zones', () => { for (const side of [1, -1]) MB.zones.setZone(gSeg.id, side, 'commercial', 'low', { biome: 'rj-snow' }); });
  // (Snow Country houses, for the snow stops on their steep roofs)
  D.transact('snow-houses', () => R.addRoad({ kind: 'free', x: 600, y: 1500 }, { kind: 'free', x: 900, y: 1500 }, null, 'jp-street'));
  const hSeg = D.list('roads.segments').find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - 1500) < 1);
  D.transact('snow-house-zones', () => { for (const side of [1, -1]) MB.zones.setZone(hSeg.id, side, 'residential', 'low', { biome: 'rj-snow' }); });
  return out;
});
// (what to look at, once the zones have filled)
await sleep(2500);
Object.assign(setup, await W((gid) => {
  const D = MB.doc, B = MB.buildings, out = {};
  const b = D.get('buildings', gid), G = b && MB.garden.of(b), kp = G && G.props.find((p) => p.t === 'kura');
  if (kp) { const c = G.world(kp.u, kp.v), f = G.world(kp.u, kp.v - 1); out.kura = { at: c, fd: [f[0] - c[0], f[1] - c[1]] }; }
  const gs = D.list('buildings').find((b) => b.buildingType === 'rjy-gangi-shop' && b.resolved && Math.abs(MB.poly.centroid(b.resolved.footprint)[0] - 700) < 50);
  out.gangi = gs ? { at: MB.poly.centroid(gs.resolved.footprint), fd: gs.resolved.frontDir } : null;
  // a paddy in green or gold: the middle of one of its rows of rice hills
  for (const b of D.list('buildings').filter((q) => q.buildingType === 'rjs-paddy-farm')) {
    const y = MB.furniture.yard(b);
    if (!y || !['green', 'gold'].includes(y.season)) continue;
    const r = (y.props || []).find((p) => p.t === 'ricerow');
    if (r) { out.rice = { at: y.world(r.u, r.v), season: y.season }; break; }
  }
  // an old farmhouse under painted tin over thatch
  const tb = D.list('buildings').find((b) => { const ty = B.type(b.buildingType) || {}; return b.resolved && /metal/.test(b.resolved.roofMaterial || '') && (ty.tinThatch || ((ty.roofPitch || 1) >= 1.25 && ty.deepEaves)); });
  out.tin = tb ? { at: MB.poly.centroid(tb.resolved.footprint), fd: tb.resolved.frontDir, id: tb.buildingType } : null;
  out.thatch = D.list('buildings').filter((b) => b.resolved && b.resolved.roofMaterial === 'kayabuki').length;
  return out;
}, setup.gasshoId));
console.log('setup', JSON.stringify(setup));
check('the gassho house stands under its thatch', !!setup.gassho && setup.thatch >= 1, setup);
await sleep(2000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.closeup.toggle(true));
await settle();

const look = async (x, y, d, yaw, pitch, up, name) => {
  await W(([x, y, d, yaw, pitch, up]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + up }));
  }, [x, y, d, yaw, pitch, up]);
  await settle();
  const cs = await W(() => Object.assign({}, MB.closeCity.stats)), ps = await W(() => Object.assign({}, MB.closeProps.stats));
  console.log(name.padEnd(14), JSON.stringify(cs), JSON.stringify({ car: ps.car || 0, rice: ps.rice || 0, kura: ps.kura || 0, tris: ps.tris }));
  await shot('gfx-rj-' + name + '.png');
  return { cs, ps };
};
const g = setup.gassho, yawOf = (o, off) => (Math.atan2(-o.fd[0], -o.fd[1]) * 180) / Math.PI + off;
const a = await look(g.at[0], g.at[1], 24, yawOf(g, 30), -14, 4, 'gassho');
check('the close level draws the thatch: its ridge, cross-pieces and moss', (a.cs.kaya || 0) >= 1, a.cs);
await look(g.at[0], g.at[1], 20, yawOf(g, 150), -24, 8, 'gassho-ridge');
await look(0, 300, 22, 200, -16, 6, 'satoyama-street');
const o = await look(0, 692, 13, 220, -5, 0, 'oldtown-koshi');
check('the close level draws the lattice (koshi) over the town houses\' ground-floor windows', (o.cs.koshi || 0) >= 2, o.cs);

// tin over thatch: corrugations, rust at the eaves, caps on the ridge and hips
if (setup.tin) {
  const tn = await look(setup.tin.at[0], setup.tin.at[1], 18, yawOf(setup.tin, 30), -26, 4, 'tin');
  check('the close level corrugates tin over thatch, with rust and caps', (tn.cs.tin || 0) >= 1, tn.cs);
} else check('a farmhouse under tin over thatch to look at', false, setup);

// snow stops: round rails, brackets bolted down on foot plates
setup.stops = await W(() => {
  const sb = MB.doc.list('buildings').find((b) => b.resolved && /^rjy-.*house/.test(b.buildingType) && ((MB.view3d.facadeOf(b) || {}).snow || []).includes('stops'));
  const rec = sb && MB.view3d.cityRecsOf(sb).find((o) => o.k === 'snowstop');
  return sb ? { at: MB.poly.centroid(sb.resolved.footprint), fd: sb.resolved.frontDir, rail: rec && [rec.x, rec.y, rec.z], rn: rec && rec.n } : MB.doc.list('buildings').filter((b) => /^rjy-/.test(b.buildingType)).map((b) => b.buildingType);
});
if (setup.stops && setup.stops.at) {
  const st = setup.stops, sx = st.at[0] + st.fd[0] * 4, sy = st.at[1] + st.fd[1] * 4;
  const sc = await look(sx, sy, 9, yawOf(st, 25), -22, 6, 'snow-stops');
  check('the close level details the snow stops', (sc.cs.snowstop || 0) >= 1, sc.cs);
  if (st.rail) await look(st.rail[0] + st.rn[0] * 2.5, st.rail[1] + st.rn[1] * 2.5, 4, yawOf({ fd: st.rn }, 30), -30, st.rail[2] + 0.5, 'snow-stops-close');
} else check('a house with snow stops to look at', false, setup);
// the raised concrete base's front: shutter guides and lock, the store door's louvre, form-tie holes
const sbase = await W(() => {
  const sb = MB.doc.list('buildings').find((b) => b.resolved && ((MB.view3d.facadeOf(b) || {}).snow || []).includes('shutter'));
  const rec = sb && MB.view3d.cityRecsOf(sb).find((o) => o.k === 'snowbase');
  return rec ? { x: rec.a[0] + rec.t[0] * (rec.sh[0] + rec.sh[1] / 2), y: rec.a[1] + rec.t[1] * (rec.sh[0] + rec.sh[1] / 2), n: rec.n, door: rec.door } : null;
});
if (sbase) {
  const bc = await look(sbase.x + sbase.n[0] * 3, sbase.y + sbase.n[1] * 3, 4, yawOf({ fd: sbase.n }, 25), -8, 0.6, 'snow-base');
  check('the close level details the raised base\'s shutter, door and concrete', (bc.cs.snowbase || 0) >= 1, bc.cs);
} else check('a house on a raised base with a shutter to look at', false);

// the gassho house's kura: namako tiling, the door's surround and open fire doors, window bars
if (setup.kura) {
  const ku = setup.kura;
  const kc = await look(ku.at[0], ku.at[1], 9, yawOf(ku, 35), -10, 1.5, 'kura');
  check('the close level details the kura', (kc.ps.kura || 0) >= 1, kc.ps.kura);
} else check('the gassho house has a kura to look at', false, setup);

// the gangi: the post stones and braces, the ribbed roof, the gutter, the lamps
if (setup.gangi) {
  const gg = setup.gangi, fx = gg.at[0] + gg.fd[0] * 9, fy = gg.at[1] + gg.fd[1] * 9;
  const gi = await look(fx, fy, 9, yawOf(gg, 40), -8, 1.2, 'gangi');
  check('the close level details the gangi snow arcade', (gi.cs.gangi || 0) >= 2, gi.cs);
} else check('a gangi shop to look at', false, setup);

// the paddies' rice hills, blade by blade near the camera
if (setup.rice) {
  const ri = await look(setup.rice.at[0], setup.rice.at[1], 7, 30, -22, 1, 'paddy-' + setup.rice.season);
  check('the close level draws the paddy rows as rice hills', (ri.ps.rice || 0) >= 5, ri.ps.rice);
} else check('a paddy farm in green or gold to look at', false, setup);

// the platform canopies in the pack's painted steel, not the line's colour; an older map gets it
const cn = await W(() => {
  const spec = MB.rail.spec(MB.doc.list('rail.segments')[0]);
  const w = MB.doc.newWorld('old');
  w.version = 100;
  for (const b of w.styleLibrary.biomes) if (/^rj-/.test(b.id) && b.transit) delete b.transit.canopy;
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { canopy: spec.canopy, migrated: m.styleLibrary.biomes.filter((b) => /^rj-/.test(b.id)).every((b) => b.transit && b.transit.canopy === '#5e6b62'), version: m.version };
});
check('the rural platforms\' canopies are painted grey-green steel (an older map too: 100 -> 101)', cn.canopy === '#5e6b62' && cn.migrated && cn.version >= 101, cn);
// the railcar standing at the station
const rc = await W(() => MB.view3d.closeHost().cityNear(400, -200, 300).find((q) => q.k === 'car') || null);
check('the diesel railcar is recorded for the close level as a diesel', !!rc && rc.diesel === true, rc && { L: rc.L, diesel: rc.diesel });
if (rc) {
  const n = [-rc.t[1], rc.t[0]];
  for (const [name, along, side, up, d, pitch] of [['dmu', 0.3, 1, 2.2, 14, -8], ['dmu-roof', 0.35, 0.6, 5.5, 9, -30]]) {
    await W(([c, z, dir, up, d, pitch]) => {
      const yaw = (Math.atan2(-dir[0], -dir[1]) * 180) / Math.PI;
      MB.view3d.lookAt(c[0], c[1], d, yaw, pitch);
      MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: z + up }));
    }, [[rc.x + rc.t[0] * rc.L * along, rc.y + rc.t[1] * rc.L * along], rc.z0, [n[0] * side + rc.t[0] * 0.4, n[1] * side + rc.t[1] * 0.4], up, d, pitch]);
    await settle();
    const ps = await W(() => Object.assign({}, MB.closeProps.stats));
    if (name === 'dmu') check('the close level draws the railcar', (ps.car || 0) >= 1, ps);
    await shot('gfx-rj-' + name + '.png');
  }
}
// the rural platform: wooden benches, knee braces under the canopy beams
const pf = await W(() => { const p = MB.view3d.closeHost().platformsNear()[0]; return p ? { x: p.x, y: p.y, z: p.z, t: p.t, n: p.n, rural: !!p.rural, pl: p.pl } : null; });
check('the local line\'s platform is a rural one', !!pf && pf.rural, pf);
if (pf) {
  await W(([p]) => {
    // (standing on the platform at eye height, looking along it under the canopy)
    const dir = [-p.t[0] + p.n[0] * 0.12, -p.t[1] + p.n[1] * 0.12], yaw = (Math.atan2(-dir[0], -dir[1]) * 180) / Math.PI;
    MB.view3d.lookAt(p.x + p.t[0] * 4, p.y + p.t[1] * 4, 8, yaw, -6);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: p.z + 1.6 }));
  }, [pf]);
  await settle();
  const ps = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level draws the platform', (ps.platform || 0) >= 1, ps.platform);
  await shot('gfx-rj-platform.png');
}
await t.done();
