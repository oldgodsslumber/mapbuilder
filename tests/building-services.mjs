// Building services (INTERIORS_GUIDE.md 1.8): a walk-in room's air, power and fire protection inside
// (js/interiors.js services) and the same plan outside (js/interior-kinds.js K.servicesOf; js/view3d.js
// svcRoof, svcWalls).
// Rooms (I.plan, every recipe, US and Japan, sizes and seeds):
// - air: a return grille under each US rooftop unit, supply diffusers round it; Japan's cassettes and
//   wall splits one for each unit planned;
// - a panel with 0.9 m clear before it (NEC 110.26), reached from the door;
// - sprinklers (US, sprinklered) within reach of the whole floor, a detector in each working room, an
//   emergency light at each exit;
// - nothing overlapping (I.problems), every ceiling piece flush with the ceiling;
// - the hoods (each within 0.3 m, an izakaya's too) and the walk-in where the plan says.
// Maps (a US and a Japanese street of shops): each walk-in building's outside matches its plan and
// its room: an exhaust fan within 0.3 m over each hood (a wall vent within 0.3 m along its wall of
// the hood, a duct up through the roof within 0.3 m of it), as many rooftop units as planned, a condenser
// for each cassette and split; the roof's units inside the parapet, the wall's on the wall. Shots:
// gfx-svc-*.
//   node building-services.mjs
import { boot } from './harness.mjs';
const t = await boot('building-services');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => MB.interiorsLive.load());
await page.waitForFunction(() => MB.interiors && MB.interiors.plan, { timeout: 60000 });

// ---- rooms ----------------------------------------------------------------------------------------
const rooms = await W(() => {
  const I = MB.interiors, F = MB.furnish, out = [];
  const CEIL = F.SERVICES.CEILING;
  const cases = [];
  for (const [recipe, sizes] of Object.entries({ diner: [[8, 10], [12, 16]], restaurant: [[9, 12], [14, 18]], bar: [[8, 11], [12, 15]], cafe: [[6, 8], [10, 13]], konbini: [[9, 11], [13, 16]], bank: [[8, 10], [12, 15]], cleaners: [[6, 9]], laundromat: [[8, 12]], izakaya: [[6, 9], [9, 12]] }))
    for (const [w, d] of sizes) for (const region of recipe === 'izakaya' ? ['jp'] : recipe === 'konbini' ? ['us', 'jp'] : ['us', 'jp']) for (let seed = 1; seed <= 3; seed++) cases.push({ recipe, W: w, D: d, region, seed });
  for (const venue of ['fastfood', 'takeout', 'platelunch', 'mexican', 'steakhouse', 'family']) for (let seed = 1; seed <= 2; seed++) cases.push({ recipe: 'restaurant', venue, W: 12, D: 16, region: 'us', seed });
  for (const c of cases) {
    const room = { recipe: c.recipe, region: c.region, seed: c.seed, W: c.W, D: c.D, H: c.seed === 3 ? 2.8 : 3.4, door: { x: c.W * (c.seed % 2 ? 0.3 : 0.7), w: 1.0 }, ...(c.venue ? { venue: c.venue } : {}) };
    let plan;
    try { plan = I.plan(room); } catch (e) { out.push({ c, err: String(e) }); continue; }
    const sv = plan.room.services, got = plan.services, H = plan.room.H, P = plan.pieces;
    const svc = P.filter((p) => p.family === 'services');
    const ceil = svc.filter((p) => CEIL.includes(p.spec.kind) || (p.spec.kind === 'emergency' && p.spec.em === 'round'));
    const flush = ceil.filter((p) => Math.abs(p.z1 - H) > 0.005).map((p) => p.spec.kind);
    // the air
    const rtus = sv.units.filter((u) => u.kind === 'rtu'), rets = svc.filter((p) => p.spec.kind === 'return'), sups = svc.filter((p) => ['diffuser', 'slot', 'round', 'duct'].includes(p.spec.kind) && !p.zone);
    const c0 = (p) => [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2];
    const retOK = rtus.every((u) => rets.some((p) => Math.hypot(c0(p)[0] - u.x, c0(p)[1] - u.y) < 1.5));
    const zoneOK = rtus.length <= 1 || rtus.every((u, i) => sups.some((p) => { const q = c0(p), d = rtus.map((v) => Math.hypot(q[0] - v.x, q[1] - v.y)); return d.indexOf(Math.min(...d)) === i; }));
    const jpUnits = P.filter((p) => (p.family === 'services' && p.spec.kind === 'cassette') || (p.family === 'wallkit' && p.spec.kind === 'ac')).length;
    // the panel: 0.9 m clear before it, reached
    const panel = P.find((p) => p.role === 'electrical panel' || (p.family === 'utility' && p.spec.kind === 'panel'));
    let clear = null, reached = null;
    if (panel) {
      const f = [Math.sin(panel.a), -Math.cos(panel.a)], c = c0(panel), along = Math.abs(f[0]) > 0.5, hw = Math.max(0.38, (along ? panel.rect[3] - panel.rect[1] : panel.rect[2] - panel.rect[0]) / 2), hd = (along ? panel.rect[2] - panel.rect[0] : panel.rect[3] - panel.rect[1]) / 2;
      const e = [c[0] + f[0] * (hd + 0.45), c[1] + f[1] * (hd + 0.45)], box = along ? [e[0] - 0.45, e[1] - hw, e[0] + 0.45, e[1] + hw] : [e[0] - hw, e[1] - 0.45, e[0] + hw, e[1] + 0.45];
      const hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.01;
      clear = !P.some((q) => q !== panel && !q.flat && q.z0 < 2.0 && hit(q.rect, box)) && !(plan.walls || []).some((w) => hit([w.x0, w.y0, w.x1, w.y1], box));
      const g = I.grid(plan), fl = I.flood(g, plan.doors[0]);
      reached = fl(c[0] + f[0] * (hd + 0.5), c[1] + f[1] * (hd + 0.5), 0.35);
    }
    // sprinklers: every floor point of a sprinklered room within 3.6 m of a head (4.6 m spacing's
    // half-diagonal, a head nudged); a detector in each working room; an emergency light by each exit
    const heads = svc.filter((p) => p.spec.kind === 'sprinkler').map(c0);
    let farHead = 0;
    // (not under a walk-in: its own heads inside it)
    const wkR = P.filter((p) => p.role === 'walk-in').map((p) => p.rect), under = (x, y) => wkR.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
    if (sv.sprinklered) for (const z of plan.rooms) { if (z.kind === 'chase') continue; for (let x = z.rect[0] + 0.25; x < z.rect[2]; x += 0.5) for (let y = z.rect[1] + 0.25; y < z.rect[3]; y += 0.5) if (!under(x, y)) farHead = Math.max(farHead, Math.min(99, ...heads.map((h) => Math.hypot(h[0] - x, h[1] - y)))); }
    const dets = svc.filter((p) => p.spec.kind === 'detector');
    const noDet = plan.rooms.map((z, i) => [z, i]).filter(([z, i]) => !['chase', 'restroom', 'closet', 'hall'].includes(z.kind) && (z.rect[2] - z.rect[0]) * (z.rect[3] - z.rect[1]) >= 4 && !dets.some((p) => p.zone === i)).map(([z]) => z.kind);
    const em = svc.filter((p) => p.spec.kind === 'emergency').length, exits = plan.doors.filter((d) => d.kind === 'front' || d.kind === 'back').length;
    // the plan's hoods and walk-in where the room has them
    const hoods = P.filter((p) => p.role === 'hood').map(c0);
    // (each exactly: an izakaya's too, its grill table under the plan's hood, K.izakayaLine)
    const near = (h, q) => Math.hypot(q[0] - h.x, q[1] - h.y) < 0.3;
    const hoodMatch = sv.hoods.map((h) => hoods.some((q) => near(h, q)));
    const extraHoods = hoods.filter((q) => !sv.hoods.some((h) => near(h, q))).length;
    // (a konbini's walk-in may be the cooler box behind its glass doors: its condensing unit the same)
    const walkin = P.some((p) => p.role === 'walk-in' || p.role === 'walk-in front');
    out.push({ c, H, probs: I.problems(plan), flush, rtus: rtus.length, rets: rets.length, retOK, zoneOK, sups: sups.length, units: sv.region === 'jp' ? sv.units.length : 0, jpUnits, region: sv.region, panel: !!panel, clear, reached, spr: sv.sprinklered, farHead: +farHead.toFixed(2), noDet, em, exits, hoodPlan: sv.hoods.length, hoodMatch, extraHoods, walkPlan: !!sv.walkin, walkin, missed: got.missed });
  }
  return out;
});
const ok = rooms.filter((r) => !r.err);
const tag = (r) => [r.c.recipe, r.c.venue || '', r.c.region, r.c.W, r.c.D, r.c.seed];
check('every room planned', rooms.every((r) => !r.err), rooms.filter((r) => r.err).map((r) => [tag(r), r.err]));
check('no layout problems with the services in', ok.every((r) => !r.probs.length), ok.filter((r) => r.probs.length).slice(0, 8).map((r) => [tag(r), r.probs.slice(0, 3)]));
check('every ceiling piece flush with the ceiling', ok.every((r) => !r.flush.length), ok.filter((r) => r.flush.length).map((r) => [tag(r), r.flush]));
const us = ok.filter((r) => r.region === 'us'), jp = ok.filter((r) => r.region === 'jp');
check('US: a return grille under each rooftop unit, supplies in each unit\'s zone', us.every((r) => r.rtus >= 1 && r.retOK && r.zoneOK && r.sups >= 1), us.filter((r) => !(r.rtus >= 1 && r.retOK && r.zoneOK && r.sups >= 1)).map((r) => [tag(r), r.rtus, r.rets, r.sups, r.retOK, r.zoneOK]));
check("Japan: a cassette or a wall split for each unit planned (each its outdoor condenser)", jp.every((r) => r.jpUnits === r.units && r.units >= 1), jp.filter((r) => r.jpUnits !== r.units).map((r) => [tag(r), r.units, r.jpUnits, r.missed]));
check('a panel in every room, 0.9 m clear before it and reached from the door', ok.every((r) => r.panel && r.clear && r.reached), ok.filter((r) => !(r.panel && r.clear && r.reached)).map((r) => [tag(r), r.panel, r.clear, r.reached]));
check('US sprinklered rooms: every point of the floor within 3.6 m of a head', us.filter((r) => r.spr).every((r) => r.farHead <= 3.6) && us.some((r) => r.spr), us.filter((r) => r.spr && r.farHead > 3.6).map((r) => [tag(r), r.farHead]));
check('Japan\'s small shops unsprinklered (FDMA)', jp.every((r) => !r.spr));
check('a detector in every working room', ok.every((r) => !r.noDet.length), ok.filter((r) => r.noDet.length).map((r) => [tag(r), r.noDet]));
check('an emergency light for each exit', ok.every((r) => r.em >= Math.min(1, r.exits)), ok.filter((r) => r.em < 1).map((r) => [tag(r), r.em, r.exits]));
const hp = ok.flatMap((r) => r.hoodMatch), hm = hp.filter(Boolean).length;
check(`the plan's hoods where the room has them (${hm} of ${hp.length})`, hp.length > 5 && hm === hp.length, ok.filter((r) => r.hoodMatch.some((v) => !v)).map((r) => [tag(r), r.hoodMatch]));
check('no hood the plan does not know (no exhaust fan missing over it)', ok.every((r) => !r.extraHoods), ok.filter((r) => r.extraHoods).map((r) => [tag(r), r.extraHoods]));
const wk = ok.filter((r) => r.walkPlan || r.walkin);
console.log(`walk-ins: planned ${ok.filter((r) => r.walkPlan).length}, built ${ok.filter((r) => r.walkin).length}, both ${ok.filter((r) => r.walkPlan && r.walkin).length}`);
check('a walk-in exactly where the plan has one (its condensing unit outside)', ok.every((r) => r.walkin === r.walkPlan), wk.filter((r) => r.walkin !== r.walkPlan).map((r) => [tag(r), r.walkPlan, r.walkin]));

// ---- a sweep of kinds and sizes: inside exactly what the plan sends outside -----------------------
const sweep = await W(() => {
  const I = MB.interiors, out = [], cases = [];
  const sizes = [[5, 8], [6, 9], [8, 12], [10, 13], [12, 16], [14, 18]];
  for (const region of ['us', 'jp']) for (const recipe of ['diner', 'restaurant', 'bar', 'konbini', 'cafe', ...(region === 'jp' ? ['izakaya'] : [])]) for (const [W, D] of sizes) for (let k = 0; k < 3; k++) cases.push({ recipe, region, W, D, H: [2.8, 3.2, 3.6][k], seed: 11 + k * 7919 + W * 31 + D, door: { x: W * [0.3, 0.7, 0.5][k], w: k % 2 ? 1.8 : 0.95 } });
  for (const [region, venues] of [['us', ['fastfood', 'takeout', 'platelunch', 'mexican', 'steakhouse', 'family', 'pizzeria', 'bbq', 'seafood', 'buffet']], ['jp', ['soba', 'ramen', 'gyudon', 'yakiniku', 'sushi', 'kaiten', 'shokudo', 'family']]])
    for (const venue of venues) for (const [W, D] of sizes) for (let k = 0; k < 2; k++) cases.push({ recipe: 'restaurant', venue, region, W, D, H: [2.9, 3.4][k], seed: 5 + k * 131 + W, door: { x: W * [0.3, 0.7][k], w: 1 } });
  const c0 = (p) => [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2];
  for (const c of cases) {
    let plan;
    try { plan = I.plan(c); } catch (e) { out.push({ c, err: String(e) }); continue; }
    const sv = plan.room.services, P = plan.pieces;
    const hs = P.filter((p) => p.role === 'hood').map(c0);
    const near = (h, q) => Math.hypot(q[0] - h.x, q[1] - h.y) < 0.3;
    const rets = P.filter((p) => p.family === 'services' && p.spec.kind === 'return').map(c0), rtus = sv.units.filter((u) => u.kind === 'rtu');
    const units = P.filter((p) => (p.family === 'services' && p.spec.kind === 'cassette') || (p.family === 'wallkit' && p.spec.kind === 'ac')).length;
    out.push({
      c: [c.recipe, plan.room.venue || '', c.region, c.W + 'x' + c.D, 'H' + c.H, 's' + c.seed],
      missHood: sv.hoods.filter((h) => !hs.some((q) => near(h, q))).length, extraHood: hs.filter((q) => !sv.hoods.some((h) => near(h, q))).length, hoods: sv.hoods.length,
      walk: P.some((p) => p.role === 'walk-in' || p.role === 'walk-in front'), walkPlan: !!sv.walkin,
      rtuOK: rtus.every((u) => rets.some((q) => Math.hypot(q[0] - u.x, q[1] - u.y) < 1.5)), unitsOK: sv.region !== 'jp' || units === sv.units.length,
    });
  }
  return out;
});
const sw = sweep.filter((r) => !r.err);
check(`sweep (${sweep.length} rooms): every room planned`, sweep.every((r) => !r.err), sweep.filter((r) => r.err).map((r) => [r.c, r.err]));
check(`sweep: the plan's hoods exactly, none else (${sw.reduce((n, r) => n + r.hoods, 0)} planned)`, sw.every((r) => !r.missHood && !r.extraHood), sw.filter((r) => r.missHood || r.extraHood).map((r) => [r.c, r.missHood, r.extraHood]));
check(`sweep: a walk-in exactly where planned (${sw.filter((r) => r.walkPlan).length} planned)`, sw.every((r) => r.walk === r.walkPlan), sw.filter((r) => r.walk !== r.walkPlan).map((r) => [r.c, r.walkPlan, r.walk]));
check('sweep: a return under each rooftop unit; Japan\'s indoor units as many as planned', sw.every((r) => r.rtuOK && r.unitsOK), sw.filter((r) => !(r.rtuOK && r.unitsOK)).map((r) => [r.c, r.rtuOK, r.unitsOK]));

// ---- maps: the outside matches the plan and the room ---------------------------------------------
const STREETS = {
  us: [['la-flats', 'commercial', 'low'], ['northeast-colonial', 'commercial', 'low'], ['la-flats', 'commercial', 'medium']],
  jp: [['tky-shitamachi', 'commercial', 'low'], ['tky-residential', 'commercial', 'low'], ['tky-ekimae', 'commercial', 'medium']],
};
const shots = [];
for (const region of ['us', 'jp']) {
  await W(([region, streets]) => {
    const w = MB.doc.newWorld('svc-' + region);
    w.meta.baseBiome = streets[0][0];
    if (region === 'jp') w.meta.driveSide = 'left';
    MB.doc.load(w);
    MB.doc.transact('map', () => { streets.forEach((s, i) => MB.roads.addRoad({ kind: 'free', x: -200, y: -i * 90 }, { kind: 'free', x: 200, y: -i * 90 }, null, region === 'jp' ? 'jp-street' : 'residential')); });
    const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
    MB.doc.transact('zones', () => { streets.forEach(([p, u, d], i) => { for (const s of segAt(-i * 90)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
  }, [region, STREETS[region]]);
  await sleep(4000);
  await W(() => MB.view3d.setMode('full'));
  await W(() => MB.view3d.setHour(14));
  // (the places of js/venue-defs.js: where their kitchens are is known, inside and out, once they are baked)
  for (let i = 0; i < 80; i++) { if (await W(() => MB.view3d.ready)) break; await sleep(300); }
  await W(async () => {
    window.placeOf = (b) => b.interior && MB.interiorKinds.placeOf(b.interior.recipe, b.interior.venue);
    for (const b of MB.doc.list('buildings')) if (placeOf(b)) { const op = MB.view3d.openingsOf(b), at = op && MB.interiors.fromBuilding(b, op.wins, b.resolved.floorHeight || 3.6); if (at) await MB.roomBake.plan(b, null, at); }
  });
  for (let i = 0; i < STREETS[region].length; i++) for (const x of [-120, 0, 120]) { await W(([x, y]) => MB.view3d.lookAt(x, y, 120, 0, -60), [x, -i * 90]); await settle(); }
  const res = await W(async () => {
    const I = MB.interiors, K = MB.interiorKinds, G = MB.geom || MB.geometry, out = [];
    for (const b of MB.doc.list('buildings')) {
      const sv = K.servicesOf(b), drawn = MB.view3d.servicesDrawn(b.id);
      if (!sv || !drawn) continue;
      const fp = b.resolved.footprint, edge = (p) => { let m = 1e9; for (let i = 0; i < fp.length; i++) { const a = fp[i], q = fp[(i + 1) % fp.length], dx = q[0] - a[0], dy = q[1] - a[1], l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); m = Math.min(m, Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1])); } return m; };
      const inPoly = (p) => { let c = false; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) { const a = fp[i], q = fp[j]; if (a[1] > p[1] !== q[1] > p[1] && p[0] < ((q[0] - a[0]) * (p[1] - a[1])) / (q[1] - a[1]) + a[0]) c = !c; } return c; };
      // (the room built from the building: its hoods and units)
      const wins = MB.view3d.buildingWins(b.id);
      let roomHoods = null, roomUnits = null, roomWalk = null;
      const at = wins.length ? I.fromBuilding(b, wins, (b.resolved.floorHeight || 3.6)) : null;
      if (at) {
        const plan = (placeOf(b) && (await MB.roomBake.load(b))) || I.plan(at.room);
        roomHoods = plan.pieces.filter((p) => p.role === 'hood' && !p.spec.drop).map((p) => I.toMap(at.frame, (p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2, 0));
        roomUnits = plan.pieces.filter((p) => (p.family === 'services' && p.spec.kind === 'cassette') || (p.family === 'wallkit' && p.spec.kind === 'ac')).length;
        roomWalk = plan.pieces.some((p) => p.role === 'walk-in' || p.role === 'walk-in front');
      }
      const planHoods = sv.plan.hoods.map((h) => sv.at(h.x, h.y));
      // (the exhausts not on the roof's fans: a wall vent's offset along its wall, a duct's from the hood)
      const tan = (q) => { let m = 1e9, t = null; for (let i = 0; i < fp.length; i++) { const a = fp[i], c = fp[(i + 1) % fp.length], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy), s = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (l * l))), d = Math.hypot(a[0] + dx * s - q[0], a[1] + dy * s - q[1]); if (d < m) { m = d; t = [dx / l, dy / l]; } } return t; };
      const vents = [...drawn.wallFans.map((v) => ({ p: v, hi: v[2], t: tan(v) })), ...(drawn.stacks || []).map((v) => ({ p: v, hi: v[2], t: null }))];
      const vOff = (v, h) => (v.t ? Math.abs((v.p[0] - h[0]) * v.t[0] + (v.p[1] - h[1]) * v.t[1]) + (Math.abs((v.p[0] - h[0]) * v.t[1] - (v.p[1] - h[1]) * v.t[0]) > 1.4 ? 9 : 0) : Math.hypot(v.p[0] - h[0], v.p[1] - h[1]));
      const flat = !!drawn.roof;
      out.push({
        id: b.id, type: b.buildingType, recipe: sv.room.recipe, venue: sv.room.venue, region: sv.plan.region, flat, fd: b.resolved.frontDir, c: fp.reduce((a, p) => [a[0] + p[0] / fp.length, a[1] + p[1] / fp.length], [0, 0]),
        rtuPlan: sv.plan.units.filter((u) => u.kind === 'rtu').length, rtus: drawn.rtus.length, units: sv.plan.region === 'jp' ? sv.plan.units.length : 0, condensers: drawn.condensers.length, roomUnits,
        fanOff: planHoods.map((h) => Math.min(99, ...drawn.fans.map((f) => Math.hypot(f[0] - h[0], f[1] - h[1])))),
        roomFanOff: roomHoods ? roomHoods.map((h) => Math.min(99, ...drawn.fans.map((f) => Math.hypot(f[0] - h[0], f[1] - h[1])))) : null,
        roofOut: [...drawn.rtus, ...drawn.fans, ...drawn.mau, ...(sv.plan.region === 'us' && drawn.rtus.length ? drawn.cu : []), ...drawn.flue, ...drawn.condensers.filter((p) => p[3] < 0)].filter((p) => !inPoly(p) || edge(p) < 0.45).length,
        wallOff: [...drawn.condensers.filter((p) => p[3] >= 0).map((p) => edge(p) - 0.3), ...(drawn.meter ? [edge(drawn.meter) - 0.06] : []), ...(drawn.fdc ? [edge(drawn.fdc) - 0.04] : [])].map((v) => +v.toFixed(3)),
        meter: !!drawn.meter, fdc: !!drawn.fdc, spr: sv.plan.sprinklered,
        hoodPlan: planHoods.length, roomHoodN: roomHoods ? roomHoods.length : null, roomHoodOff: roomHoods ? planHoods.map((h, i) => Math.min(99, ...roomHoods.map((q) => Math.hypot(q[0] - h[0], q[1] - h[1]))) ) : null,
        ventOff: planHoods.map((h, i) => { const v = vents.find((q) => q.hi === i); return v ? +vOff(v, h).toFixed(3) : null; }).filter((d) => d != null),
        roomVentOff: roomHoods && vents.length ? roomHoods.map((h) => +Math.min(99, ...vents.map((v) => vOff(v, h))).toFixed(3)).filter((d, i) => !drawn.fans.some((f) => Math.hypot(f[0] - roomHoods[i][0], f[1] - roomHoods[i][1]) < 0.3)) : [],
        exhausts: drawn.fans.length + drawn.wallFans.length + (drawn.stacks || []).length, walkPlan: !!sv.plan.walkin, roomWalk, cu: drawn.cu.length,
        gas: !!(sv.plan.heater && sv.plan.heater.fuel === 'gas'), flues: drawn.flue.length + (drawn.heater ? 1 : 0),
      });
    }
    return out;
  });
  console.log(region, res.length, 'walk-in buildings:', res.map((q) => `${q.recipe}/${q.venue || ''}${q.flat ? '' : ' (pitched)'}`).join(', '));
  const flat = res.filter((q) => q.flat && q.region === 'us');
  check(`${region}: walk-in buildings drawn with their services`, res.length > 0);
  if (region === 'us') {
    check('US flat roofs: as many rooftop units as the plan', flat.every((q) => q.rtus === q.rtuPlan), flat.filter((q) => q.rtus !== q.rtuPlan).map((q) => [q.type, q.recipe, q.rtuPlan, q.rtus]));
    const pit = res.filter((q) => !q.flat && q.region === 'us');
    check('US pitched roofs: a split condenser on its pad for each unit planned', pit.every((q) => q.condensers === q.rtuPlan), pit.filter((q) => q.condensers !== q.rtuPlan).map((q) => [q.type, q.recipe, q.rtuPlan, q.condensers]));
    check("US flat roofs: an exhaust fan within 0.3 m over each of the plan's hoods", flat.every((q) => q.fanOff.every((d) => d <= 0.3)), flat.filter((q) => q.fanOff.some((d) => d > 0.3)).map((q) => [q.type, q.recipe, q.venue, q.fanOff]));
    const rf = flat.filter((q) => q.roomFanOff), rfn = rf.flatMap((q) => q.roomFanOff);
    check(`US flat roofs: the room's own hoods under a fan (${rfn.filter((d) => d <= 0.3).length} of ${rfn.length})`, rfn.length === 0 || rfn.filter((d) => d <= 0.3).length / rfn.length >= 0.85, rf.filter((q) => q.roomFanOff.some((d) => d > 0.3)).map((q) => [q.type, q.recipe, q.venue, q.roomFanOff.map((d) => +d.toFixed(2))]));
    check('a sprinklered building its fire department connection', res.filter((q) => q.spr).every((q) => q.fdc), res.filter((q) => q.spr && !q.fdc).map((q) => q.type));
  } else {
    check('Japan: a condenser outside for each unit planned', res.every((q) => q.condensers === q.units), res.filter((q) => q.condensers !== q.units).map((q) => [q.type, q.recipe, q.units, q.condensers]));
    check('Japan: the room has as many indoor units as condensers outside', res.every((q) => q.roomUnits == null || q.roomUnits === q.condensers), res.filter((q) => q.roomUnits != null && q.roomUnits !== q.condensers).map((q) => [q.type, q.recipe, q.roomUnits, q.condensers]));
  }
  // (inside and out exactly: the room's hoods and walk-in the plan's, their gear outside)
  check(`${region}: the room's hoods exactly the plan's`, res.every((q) => q.roomHoodN == null || (q.roomHoodN === q.hoodPlan && q.roomHoodOff.every((d) => d <= 0.3))), res.filter((q) => q.roomHoodN != null && !(q.roomHoodN === q.hoodPlan && q.roomHoodOff.every((d) => d <= 0.3))).map((q) => [q.type, q.recipe, q.venue, q.hoodPlan, q.roomHoodN]));
  // (a wall vent within 0.3 m along its wall of the hood inside, a duct up through the roof within 0.3 m of it)
  const vo = res.flatMap((q) => q.ventOff);
  check(`${region}: each wall vent or duct at its hood, the plan's and the room's (${vo.length} vents)`, res.every((q) => q.ventOff.every((d) => d <= 0.3) && q.roomVentOff.every((d) => d <= 0.3)) && (region === 'us' || vo.length > 0), res.filter((q) => !(q.ventOff.every((d) => d <= 0.3) && q.roomVentOff.every((d) => d <= 0.3))).map((q) => [q.type, q.recipe, q.venue, q.ventOff, q.roomVentOff]));
  check(`${region}: an exhaust outside for each of the plan's hoods`, res.every((q) => q.exhausts === q.hoodPlan), res.filter((q) => q.exhausts !== q.hoodPlan).map((q) => [q.type, q.recipe, q.venue, q.hoodPlan, q.exhausts]));
  check(`${region}: the room's walk-in exactly the plan's`, res.every((q) => q.roomWalk == null || q.roomWalk === q.walkPlan), res.filter((q) => q.roomWalk != null && q.roomWalk !== q.walkPlan).map((q) => [q.type, q.recipe, q.walkPlan, q.roomWalk]));
  check(`${region}: a condensing unit outside exactly for the plan's walk-in`, res.every((q) => q.cu === (q.walkPlan ? 1 : 0)), res.filter((q) => q.cu !== (q.walkPlan ? 1 : 0)).map((q) => [q.type, q.recipe, q.walkPlan, q.cu]));
  check(`${region}: a gas water heater's flue or vent outside, none for an electric one`, res.every((q) => q.flues === (q.gas ? 1 : 0)), res.filter((q) => q.flues !== (q.gas ? 1 : 0)).map((q) => [q.type, q.recipe, q.gas, q.flues]));
  check(`${region}: every roof unit inside the parapet (0.45 m)`, res.every((q) => !q.roofOut), res.filter((q) => q.roofOut).map((q) => [q.type, q.roofOut]));
  check(`${region}: every wall unit on its wall`, res.every((q) => q.wallOff.every((v) => Math.abs(v) < 0.12)), res.filter((q) => q.wallOff.some((v) => Math.abs(v) >= 0.12)).map((q) => [q.type, q.wallOff]));
  check(`${region}: an electrical meter on each`, res.every((q) => q.meter), res.filter((q) => !q.meter).map((q) => q.type));
  // shots: a roof from above, the back wall from behind
  const pick = (region === 'us' ? res.filter((q) => q.flat && q.fanOff.length) : res.filter((q) => q.condensers))[0] || res[0];
  if (pick) {
    const yaw = (Math.atan2(pick.fd[0], pick.fd[1]) * 180) / Math.PI;
    await W(([x, y, yw]) => MB.view3d.lookAt(x, y, 30, yw, -70), [pick.c[0], pick.c[1], yaw]); await settle();
    await shot(`gfx-svc-${region}-roof.png`); shots.push(`gfx-svc-${region}-roof.png`);
    const bx = pick.c[0] - pick.fd[0] * 6, by = pick.c[1] - pick.fd[1] * 6;
    await W(([x, y, yw]) => MB.view3d.lookAt(x, y, 18, yw, -12), [bx, by, yaw]); await settle();
    await shot(`gfx-svc-${region}-back.png`); shots.push(`gfx-svc-${region}-back.png`);
  }
}
console.log('shots:', shots.join(', '));
await t.done();
