// Close-up props (js/close-props.js): whole models in place of the middle level's boxes near the
// camera. Vending machines and their can bins, outdoor air conditioners, level crossings (Japanese
// and American) and passenger rail cars are recorded; the middle level's versions are drawn into
// anchored geometry that folds away inside the close radius (each building chunk's fold mesh, the
// rail build's anchored mesh); the close level draws every one of them inside the radius, within the
// triangle budget; close shots of each (gfx-props-*).
import { boot } from './harness.mjs';
const t = await boot('close-props');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a Tokyo shop street crossed by a commuter line with a station (y 0); an American suburb crossed by
// a commuter line (y -1200)
await W(() => {
  const w = MB.doc.newWorld('close-props');
  w.meta.baseBiome = 'tky-residential';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -150, y: 0 }, { kind: 'free', x: 150, y: 0 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: -150, y: -80 }, { kind: 'free', x: 150, y: -80 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: -150, y: -1200 }, { kind: 'free', x: 150, y: -1200 }, null, 'residential');
    for (const y of [-400, -500, -600, -700]) R.addRoad({ kind: 'free', x: -150, y }, { kind: 'free', x: 150, y }, null, 'jp-street');
  });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => {
    for (const s of segAt(0)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'tky-residential' });
    for (const s of segAt(-80)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'medium', { biome: 'tky-residential' });
    for (const s of segAt(-1200)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'suburban-midwest' });
    for (const [y, p] of [[-400, 'tky-residential'], [-500, 'tky-shitamachi'], [-600, 'tky-ekimae']]) for (const s of segAt(y)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: p });
    for (const s of segAt(-700)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'medium', { biome: 'tky-shitamachi' });
  });
  MB.doc.transact('rail', () => {
    MB.rail.addPath({ kind: 'free', x: 70, y: -300 }, { kind: 'free', x: 70, y: 200 }, null, { railType: 'commuter', grade: 'surface', line: null });
    MB.rail.addPath({ kind: 'free', x: 40, y: -1500 }, { kind: 'free', x: 40, y: -1000 }, null, { railType: 'commuter', grade: 'surface', line: null });
  });
  const seg = MB.doc.list('rail.segments').filter((g) => MB.rail.geo(g).poly.every((p) => Math.abs(p[0] - 70) < 1)).sort((a, b) => MB.rail.geo(b).len - MB.rail.geo(a).len)[0];
  MB.doc.transact('stations', () => { if (seg) MB.doc.add('rail.stations', { id: 'st-a', segment: seg.id, at: 0.25, name: 'A' }); });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.closeup.toggle(true));
await settle();

const recs = await W(() => {
  const H = MB.view3d.closeHost(), c = {};
  for (const o of H.cityNear(0, -600, 1400)) c[o.k] = (c[o.k] || 0) + 1;
  return c;
});
console.log('recs', JSON.stringify(recs));
check('vending machines, can bins and air conditioners are recorded', (recs.vending || 0) >= 1 && (recs['can-bin'] || 0) >= 1 && (recs.ac || 0) >= 4, recs);
check('the trains\' passenger cars are recorded', (recs.car || 0) >= 4, recs);
check('the station\'s departure signals are recorded', (recs.signal || 0) >= 2, recs);
const folds = await W(() => {
  const H = MB.view3d.closeHost(), xs = MB.rail.crossings().filter((c) => c.kind === 'level').map((c) => MB.rail.crossingLayout(c).style);
  return { xs };
});
check('a Japanese and an American level crossing', folds.xs.includes('jp') && folds.xs.includes('us'), folds);

// the close level draws them: stand by each
const stand = async (x, y, d, yaw, pitch) => {
  await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [x, y, d, yaw, pitch]);
  await settle();
  return W(() => Object.assign({}, MB.closeProps.stats));
};
const sh = await stand(40, 0, 30, 180, -15);
console.log('shops', JSON.stringify(sh));
check('the close level draws air conditioners and the crossing', (sh.ac || 0) >= 1 && (sh['crossing-jp'] || 0) >= 1, sh);
check('within the triangle budget (under 500k)', sh.tris < 500000, sh.tris);
const us = await stand(40, -1200, 30, 180, -15);
console.log('us', JSON.stringify(us));
check('the American crossing drawn close up', (us['crossing-us'] || 0) >= 1, us);

const look = async (name, x, y, z, nx, ny, d, pitch) => {
  const yaw = (Math.atan2(-nx, -ny) * 180) / Math.PI;
  await W(([x, y, z, d, yaw, pitch]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    const c = MB.view3d.camera(), g = MB.view3d.closeHost().meshGroundAt(c.x, c.y);
    MB.view3d.setCamera(Object.assign(c, { z: Math.max(g + 1.2, z - Math.sin((pitch * Math.PI) / 180) * d) }));
  }, [x, y, z, d, yaw, pitch]);
  await settle();
  await shot('gfx-props-' + name + '.png');
};
const near = (k, x, y, f = () => true) => W(([k, x, y, fs]) => {
  const ok = new Function('o', 'return (' + fs + ')(o)');
  return MB.view3d.closeHost().cityNear(x, y, 400).filter((q) => q.k === k && ok(q)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null;
}, [k, x, y, f.toString()]);

// (records come from the chunks drawn near the camera: stand over the shop streets first)
let vrec = null;
for (const y of [0, -400, -500, -600]) {
  await stand(0, y, 60, 0, -30);
  vrec = await W((y) => MB.view3d.closeHost().cityNear(0, y, 160).filter((q) => q.k === 'vending')[0] || null, y);
  if (vrec) break;
}
check('a vending machine on one of the shop streets', !!vrec, vrec);
if (vrec) {
  const vs = await stand(vrec.x, vrec.y, 20, 0, -20);
  check('the close level draws the vending machines and their bins', (vs.vending || 0) >= 1 && (vs['can-bin'] || 0) >= 1, vs);
}
const vm = vrec;
if (vm) {
  await look('vending', vm.x, vm.y, vm.z + 1.1, vm.n[0] + vm.t[0] * 0.35, vm.n[1] + vm.t[1] * 0.35, 2.6, -3);
  await look('vending-display', vm.x, vm.y, vm.z + 1.35, vm.n[0], vm.n[1], 1.2, -4);
}
const bin = vrec ? await near('can-bin', vrec.x, vrec.y) : null;
if (bin) await look('can-bin', bin.x, bin.y, bin.z + 0.5, bin.n[0] + bin.t[0] * 0.5, bin.n[1] + bin.t[1] * 0.5, 1.6, -25);
await stand(0, -80, 40, 0, -20);
const ac = await near('ac', 0, -80, (o) => o.z < 8);
// (a duct on a side wall often faces its neighbour a metre away: pick one whose camera spot is open)
const du = await near('duct', 0, -80, (o) => o.z0 < 8 && [1, 2, 3].every((k) => { const d = Math.hypot(o.n[0] + o.t[0] * 0.5, o.n[1] + o.t[1] * 0.5), px = o.x + ((o.n[0] + o.t[0] * 0.5) / d) * 0.8 * k, py = o.y + ((o.n[1] + o.t[1] * 0.5) / d) * 0.8 * k; return !MB.doc.list('buildings').some((b) => b.resolved && b.resolved.footprint.length > 2 && MB.geom.pointInPoly(b.resolved.footprint, px, py)); }));
if (du) await look('duct', du.x, du.y, du.z0 + 0.8, du.n[0] + du.t[0] * 0.5, du.n[1] + du.t[1] * 0.5, 2.2, 5);
const bl = await W(() => { for (const y of [-400, -500, -600, 0]) { const o = MB.view3d.closeHost().cityNear(0, y, 300).find((q) => q.k === 'blade'); if (o) return o; } return null; });
check('a blade sign is recorded', !!bl, bl);
// doors and windows on the Tokyo houses (js/openings.js): a front door, a ground floor window, one up
const opn = (f) => W(([fs]) => {
  const ok = new Function('w', 'return (' + fs + ')(w)'), H = MB.view3d.closeHost();
  const free = (w, d) => !MB.doc.list('buildings').some((b) => b.resolved && b.resolved.footprint.length > 2 && MB.geom.pointInPoly(b.resolved.footprint, w.x + w.nx * d, w.y + w.ny * d));
  return H.openingsNear(0, -80, 120).filter((w) => ok(w) && free(w, 1.2) && free(w, 2.4)).sort((a, b) => Math.hypot(a.x, a.y + 80) - Math.hypot(b.x, b.y + 80))[0] || null;
}, [f.toString()]);
const dr = await opn((w) => { const r = w.role != null ? w.role : w.solid ? 2.2 : 1; return r >= 1.45 && r < 2.5; });
check('a house door found', !!dr, dr && { role: dr.role, w: dr.w, h: dr.h, pn: dr.pn, style: dr.style });
if (dr) { await look('door', dr.x, dr.y, dr.z, dr.nx, dr.ny, 2.8, -2); await look('door-hw', dr.x - dr.ny * 0.3, dr.y + dr.nx * 0.3, dr.z, dr.nx - dr.ny * 0.5, dr.ny + dr.nx * 0.5, 1.3, -5); }
const ds = await opn((w) => !!w.pn && w.pn[2] > 5.5);
check('a sliding genkan door found', !!ds, ds && { w: ds.w, pn: ds.pn });
if (ds) await look('door-slide', ds.x, ds.y, ds.z, ds.nx - ds.ny * 0.25, ds.ny + ds.nx * 0.25, 3.0, -2);
const wn = await opn((w) => (w.role == null || w.role < 1.45) && !w.solid && !w.up && !!w.pn && w.pn[2] > 3.5);
if (wn) await look('window', wn.x, wn.y, wn.z, wn.nx + 0.3 * -wn.ny, wn.ny + 0.3 * wn.nx, 2.0, -2);
const wu = await opn((w) => (w.role == null || w.role < 1.45) && !w.solid && w.z > 4 && w.w < 2.3);
if (wu) await look('window-up', wu.x, wu.y, wu.z, wu.nx, wu.ny, 3.5, 20);
if (ac) await look('ac',ac.x, ac.y, ac.z + 0.3, ac.n[0] + ac.t[0] * 0.6, ac.n[1] + ac.t[1] * 0.6, 1.8, -12);
if (bl) await look('blade', bl.x, bl.y, bl.z - 0.4, bl.t[0] + bl.n[0] * 0.6, bl.t[1] + bl.n[1] * 0.6, 2.2, 10);
const xg = await W(() => {
  const c = MB.rail.crossings().find((q) => q.kind === 'level' && MB.rail.crossingLayout(q).style === 'jp'), L = c && MB.rail.crossingLayout(c);
  return L ? { p: L.posts[0], a: L.arms[0], s: L.signs[0] } : null;
});
if (xg && xg.p) {
  await look('crossing-post', xg.p.x, xg.p.y, 2.4, xg.p.face[0], xg.p.face[1], 3.2, -5);
  await look('crossing-lamps', xg.p.x, xg.p.y, 2.6, xg.p.face[0] - xg.p.face[1] * 0.4, xg.p.face[1] + xg.p.face[0] * 0.4, 1.4, 8);
}
if (xg && xg.a) await look('crossing-arm', xg.a.x, xg.a.y, 1.6, -xg.a.dir[0] * 0.5 + xg.a.dir[1], -xg.a.dir[1] * 0.5 - xg.a.dir[0], 3.0, 15);
if (xg && xg.s) await look('crossing-sign', xg.s.x, xg.s.y, 2.2, xg.s.face[0], xg.s.face[1], 2.4, 0);
const xu = await W(() => {
  const c = MB.rail.crossings().find((q) => q.kind === 'level' && MB.rail.crossingLayout(q).style === 'us'), L = c && MB.rail.crossingLayout(c);
  return L && L.posts[0] ? L.posts[0] : null;
});
if (xu) await look('crossing-us', xu.x, xu.y, 2.6, xu.face[0], xu.face[1], 4, -3);
// a train standing at the station: its side, its cab, a bogie, the pantograph
await stand(70, -60, 40, 0, -20);
const cr = await near('car', 70, -60, (o) => o.cabA || o.cabB);
check('a cab car found', !!cr, cr);
if (cr) {
  const n = [-cr.t[1], cr.t[0]], sg = cr.cabA ? -1 : 1, e = [cr.x + cr.t[0] * sg * cr.L / 2, cr.y + cr.t[1] * sg * cr.L / 2];
  await look('car-side', cr.x, cr.y, cr.z0 + 2, n[0], n[1], 9, -2);
  await look('car-cab', e[0], e[1], cr.z0 + 2.2, cr.t[0] * sg + n[0] * 0.5, cr.t[1] * sg + n[1] * 0.5, 5, -3);
  // (the end bogie, seen from beyond the platform's end, low along the track)
  const b = [cr.x + cr.t[0] * sg * (cr.L / 2 - 2.6), cr.y + cr.t[1] * sg * (cr.L / 2 - 2.6)];
  await look('car-bogie', b[0], b[1], cr.z0 + 0.7, cr.t[0] * sg + n[0] * 0.55, cr.t[1] * sg + n[1] * 0.55, 6, -3);
}
const pc = await near('car', 70, -60, (o) => o.panto);
if (pc) {
  const n = [-pc.t[1], pc.t[0]];
  await look('car-pantograph', pc.x, pc.y, pc.z0 + pc.H + 0.8, n[0] + pc.t[0] * 0.4, n[1] + pc.t[1] * 0.4, 5, 25);
}
// a departure signal
const sg = await near('signal', 70, -60);
if (sg) {
  await stand(sg.x, sg.y, 20, 0, -20);
  const ss = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level draws the signals', (ss.signal || 0) >= 1, ss);
  await look('signal', sg.x, sg.y, sg.g + 3.5, sg.face[0] + sg.face[1] * 0.3, sg.face[1] - sg.face[0] * 0.3, 7, 12);
  await look('signal-head', sg.x, sg.y, sg.g + 5.6, sg.face[0], sg.face[1], 2.4, 5);
}
// on the platform: its edge, the tactile blocks, seats, the name board, the canopy's posts
const pf = await W(() => (MB.view3d.closeHost().platformsNear() || [])[0] || null);
check('a platform is recorded for the close level', !!pf, pf && { pl: pf.pl, posts: pf.posts.length, jp: pf.jp });
if (pf) {
  await stand(pf.x, pf.y, 20, 0, -20);
  const pp = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level draws the platform', (pp.platform || 0) >= 1, pp);
  const q = [pf.x + pf.t[0] * (pf.pl * 0.42 - 6) + pf.n[0] * 0.6, pf.y + pf.t[1] * (pf.pl * 0.42 - 6) + pf.n[1] * 0.6];
  await look('platform', q[0], q[1], pf.z + 1.4, -pf.t[0] + pf.n[0] * 0.25, -pf.t[1] + pf.n[1] * 0.25, 5, -4);
  const e = [pf.x + pf.n[0] * 1.3, pf.y + pf.n[1] * 1.3];
  await look('platform-edge', e[0], e[1], pf.z + 0.1, pf.t[0] * 0.4 - pf.n[0], pf.t[1] * 0.4 - pf.n[1], 1.6, -45);
}
// the track (real rails and sleepers over the middle level's) and an overhead portal, away from the station
await stand(70, 130, 30, 0, -20);
const po = await near('portal', 70, 130);
check('an overhead portal is recorded', !!po, po && { z: po.z, mo: po.mo, tracks: po.tracks });
if (po) {
  await stand(po.x, po.y, 20, 0, -20);
  const sp = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level draws the portal and the sleepers', (sp.portal || 0) >= 1 && (sp.sleepers || 0) > 100, sp);
  const tt = [-po.n[1], po.n[0]];
  await look('portal', po.x, po.y, po.z + 5.2, tt[0] + po.n[0] * 0.45, tt[1] + po.n[1] * 0.45, 8, 18);
  await look('portal-hanger', po.x + po.n[0] * po.tracks[0], po.y + po.n[1] * po.tracks[0], po.z + 6, tt[0] + po.n[0] * 0.3, tt[1] + po.n[1] * 0.3, 2.4, 8);
  const r0 = po.tracks[0] - 0.53, tp = [po.x + po.n[0] * r0 + tt[0] * 6, po.y + po.n[1] * r0 + tt[1] * 6];
  await look('track', tp[0], tp[1], po.z + 0.25, tt[0] * 0.5 - po.n[0] * 0.8, tt[1] * 0.5 - po.n[1] * 0.8, 1.5, -40);
  await look('track-run', tp[0], tp[1], po.z + 0.3, tt[0] - po.n[0] * 0.15, tt[1] - po.n[1] * 0.15, 4, -12);
}
// an American line's timber ties (drawn only here: the middle level has none on it)
await stand(40, -1300, 20, 0, -20);
const usT = await W(() => Object.assign({}, MB.closeProps.stats, { gz: MB.view3d.closeHost().meshGroundAt(40, -1300) }));
check('timber ties under the American line', (usT.sleepers || 0) > 100, usT);
await look('track-us', 40.7, -1300, usT.gz + 0.3, 0.55, 0.8, 2.2, -30);
// washing on a balcony
let lr = null;
for (const [x, y] of [[0, -80], [-90, -80], [90, -80], [0, -700], [0, -400], [0, -500], [0, -600], [0, 0]]) {
  await stand(x, y, 30, 0, -20);
  lr = await W(([x, y]) => MB.view3d.closeHost().cityNear(x, y, 90).filter((q) => q.k === 'laundry' && q.stand == null).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null, [x, y]);
  if (lr) break;
}
check('washing on a balcony is recorded', !!lr, lr && { items: lr.items.length, zp: lr.zp });
if (lr) await look('laundry', lr.x, lr.y, lr.zp - 0.3, lr.n[0] + lr.t[0] * 0.5, lr.n[1] + lr.t[1] * 0.5, 2.6, 5);
// washing on a rooftop drying deck: poles on stands, hung up close like the balconies' washing
let dk = null;
for (const y of [-700, -80, -500]) {
  await stand(0, y, 40, 0, -25);
  dk = await W(([y]) => MB.view3d.closeHost().cityNear(0, y, 90).filter((q) => q.k === 'laundry' && q.stand != null && q.items.length).sort((a, b) => Math.hypot(a.x, a.y - y) - Math.hypot(b.x, b.y - y))[0] || null, [y]);
  if (dk) break;
}
check('washing on a rooftop drying deck is recorded, on stands', !!dk, dk && { items: dk.items.length, zp: dk.zp, stand: dk.stand });
if (dk) await look('laundry-deck', dk.x, dk.y, dk.zp + 0.4, dk.n[0] + dk.t[0] * 0.4, dk.n[1] + dk.t[1] * 0.4, 3.4, -12);
// a shop's fabric awning, from under its front edge
let aw = null;
for (const y of [-500, -600, -400]) {
  await stand(0, y, 30, 0, -20);
  aw = await W(([y]) => MB.view3d.closeHost().cityNear(0, y, 60).filter((q) => q.k === 'awning').sort((a, b) => Math.hypot(a.x, a.y - y) - Math.hypot(b.x, b.y - y))[0] || null, [y]);
  if (aw) break;
}
check('a shop awning is recorded', !!aw, aw && { L: aw.L, D: aw.D, zA: aw.zA, zL: aw.zL });
if (aw) {
  const fx = aw.a[0] + aw.t[0] * aw.L / 2 + aw.n[0] * aw.D, fy = aw.a[1] + aw.t[1] * aw.L / 2 + aw.n[1] * aw.D;
  await look('awning', fx, fy, aw.zL - 0.2, aw.n[0] + aw.t[0] * 0.6, aw.n[1] + aw.t[1] * 0.6, 3.2, 8);
}
// eye-level street views, for review: the houses' street, the shop streets
for (const [nm, x, y, yaw] of [['street-res', -20, -80, 90], ['street-shita', -20, -500, 90], ['street-ekimae', -20, -600, 90]]) {
  await stand(x, y, 12, yaw, -3);
  await W(() => { const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + 1.6 })); });
  await settle();
  await shot('gfx-props-' + nm + '.png');
}
await t.done();
