// Driveways in every kind of regional pack. A street with sidewalks runs sunk below them (terrain.js
// roadProfile ROAD_SINK), so the sidewalk's top lies level with the lawn and the curb stands up from
// the road; where a drive crosses, the curb is cut down to a low ramp (furniture.js F.mouthsOn,
// view3d oneRoad) and the sidewalk carries on level across it; the drive lies flat on the lawn. A
// shot of one drive mouth per pack from the road (gfx-drive-<pack>.png) and one low across the
// drive's edge from the lawn (gfx-drive-<pack>-edge.png), and the heights as drawn, by rays down.
import { boot } from './harness.mjs';
const t = await boot('driveways');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(900); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = (process.env.MB_DRIVE_PACKS || 'suburban-midwest,coastal-new-england,desert-southwest,pacific-northwest,southern-gulf,sd-beach,la-flats,lv-valley,hnl-neighborhoods,oki-town,jh-valley,tky-residential').split(',');
await W((PACKS) => {
  const w = MB.doc.newWorld('driveways');
  w.meta.baseBiome = PACKS[0];
  MB.doc.load(w);
  const R = MB.roads, X0 = (i) => (i - 6) * 450; // (all on the no-terrain ground plane, 6 km across)
  MB.doc.transact('map', () => {
    PACKS.forEach((p, i) => R.addRoad({ kind: 'free', x: X0(i) - 120, y: 0 }, { kind: 'free', x: X0(i) + 120, y: 0 }, null, 'residential-street'));
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)], i = Math.round(m[0] / 450 + 6);
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'residential', 'low', { biome: PACKS[i] });
    }
  });
}, PACKS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.closeup.toggle(true));

const cam = async (x, y, z, yaw, pitch, name) => {
  await W(([x, y, z, yaw, pitch]) => { MB.view3d.lookAt(x, y, 0.01, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { x, y, z: MB.view3d.closeHost().meshGroundAt(x, y) + z })); }, [x, y, z, yaw, pitch]);
  await settle();
  await shot('gfx-drive-' + name + '.png');
};
const facing = (n) => (Math.atan2(-n[0], -n[1]) * 180) / Math.PI;

const found = {};
for (let i = 0; i < PACKS.length; i++) {
  const pk = PACKS[i];
  await W((x) => MB.view3d.lookAt(x, -10, 120, 0, -60), (i - 6) * 450);
  await settle();
  // a drive near the middle of the street: its mouth at the lot line, the way out to the road
  const dv = await W(([x0, pk]) => {
    let best = null;
    for (const b of MB.doc.list('buildings')) {
      if (!b.resolved || b.resolved.biome !== pk) continue;
      const d = MB.furniture.dress(b);
      if (!d || !d.drive || !d.seg) continue;
      const um = (d.drive.u0 + d.drive.u1) / 2, m = d.world(um, 0), o = d.world(um, -1), r = d.world(um + 1, 0);
      const sc = Math.abs(m[0] - x0);
      if (!best || sc < best.sc) best = { sc, m, out: [o[0] - m[0], o[1] - m[1]], along: [r[0] - m[0], r[1] - m[1]], w: d.drive.u1 - d.drive.u0, ap: d.drive.ap || [d.apron, d.apron], walk: MB.roads.dims(d.seg).sidewalk };
    }
    return best;
  }, [(i - 6) * 450, pk]);
  found[pk] = dv ? { w: Math.round(dv.w * 10) / 10, ap: dv.ap.map((v) => Math.round(v * 10) / 10), walk: dv.walk } : null;
  if (!dv) continue;
  // from the far side of the road, a little up the street, looking at the mouth
  const d0 = 3.2 + (dv.ap[0] || 0), sw = dv.w / 2 + 3, v = [dv.out[0] * d0 + dv.along[0] * sw, dv.out[1] * d0 + dv.along[1] * sw];
  await cam(dv.m[0] + v[0], dv.m[1] + v[1], 1.6, facing(v), -24, pk);
  // the heights as drawn, by rays straight down: the curb at the mouth (cut to a ramp: well under a
  // full 17 cm curb above the road), the curb away from it (whole), the drive 3 m into the lot over
  // the lawn beside it (flush)
  found[pk].z = await W(([m, out, along, ap]) => {
    const H = MB.view3d.closeHost(), T = H.THREE, ray = new T.Raycaster();
    const hit = (grp, x, y) => {
      ray.set(new T.Vector3(x, 60, -y), new T.Vector3(0, -1, 0));
      const h = ray.intersectObject(H.groups[grp], true).filter((q) => q.object.visible !== false)[0];
      return h ? h.point.y : null;
    };
    const P = (u, v) => [m[0] + along[0] * u - out[0] * v, m[1] + along[1] * u - out[1] * v]; // (v into the lot)
    const road = hit('roads', ...P(0, -ap - 1.5)), r = (z) => (z == null || road == null ? null : Math.round((z - road) * 1000) / 1000);
    const lawnAt = P(0, 3), dz = hit('furniture', ...lawnAt);
    // (the curb away from the drive: the highest of a few spots, some may be at a neighbour's drive)
    const curb = Math.max(...[-14, -10, 10, 14].map((u) => r(hit('roads', ...P(u, -ap + 0.12))) ?? -1));
    // the sidewalk's top at its back edge, against the ground just behind it (the plane, or the
    // terrain's chunks), 10 m along the street from the drive
    const wk = hit('roads', ...P(10, -ap + 1)), gd = hit('ground', ...P(10, 0.6)) ?? (H.groups.flat ? hit('flat', ...P(10, 0.6)) : null);
    const walkOverLawn = wk != null && gd != null ? Math.round((wk - gd) * 1000) / 1000 : null;
    return { walkOverLawn, cut: r(hit('roads', ...P(0, -ap + 0.12))), curb, drive: dz == null ? null : Math.round((dz - H.meshGroundAt(...lawnAt)) * 1000) / 1000 };
  }, [dv.m, dv.out, dv.along, dv.ap[0]]);
  // low, from the lawn beside the drive, across its edge
  const e = [dv.along[0] * -(dv.w / 2 + 2.5) - dv.out[0] * 5, dv.along[1] * -(dv.w / 2 + 2.5) - dv.out[1] * 5];
  const tgt = [-dv.out[0] * 2, -dv.out[1] * 2]; // (the drive 2 m in from the lot line)
  await cam(dv.m[0] + e[0], dv.m[1] + e[1], 0.7, facing([e[0] - tgt[0], e[1] - tgt[1]]), -14, pk + '-edge');
}
console.log('drives', JSON.stringify(found));
check('a drive found in every pack', PACKS.every((p) => found[p]), found);
// (a full curb is 0.17 over the road; the cut's ramp starts at 0.065 and the probe is 0.12 m up it)
check('the curb is cut at every drive mouth', PACKS.every((p) => !found[p] || (found[p].z.cut != null && found[p].z.cut < 0.12)), Object.fromEntries(PACKS.map((p) => [p, found[p] && found[p].z])));
// (the road's own surface rides 3-5 cm over its line, so a whole curb reads ~0.12-0.14 over it)
check('the curb stands whole away from the drives', PACKS.every((p) => !found[p] || found[p].z.curb > 0.1));
check('drives lie flush with the lawn', PACKS.every((p) => !found[p] || found[p].z.drive == null || found[p].z.drive < 0.05) && PACKS.filter((p) => found[p] && found[p].z.drive != null).length >= 9);
// and the sidewalk's top level with the lawn behind it (the street sunk below them: terrain.js roadProfile)
check('sidewalks lie level with the lawns', PACKS.every((p) => !found[p] || found[p].z.walkOverLawn == null || Math.abs(found[p].z.walkOverLawn) < 0.05), Object.fromEntries(PACKS.map((p) => [p, found[p] && found[p].z.walkOverLawn])));
await t.done();
