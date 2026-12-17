// Chicago's street character (US_PACK_DETAIL_AUDIT.md, Chicago): the grid numbers on the street-name
// blades (800 to a mile from State and Madison), the iron gangway gates between the flats and the
// cottages (chain link on a frame house), the garden apartments' window wells,
// the bungalows' brick cheek-wall stoops and limestone sill courses; none in the Loop, whose towers
// get bronze revolving doors under marquees. Close shots (gfx-chid-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('chicago-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['chi-flats', 'chi-bungalow', 'chi-loop', 'suburban-midwest'];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('chicago-detail');
  w.meta.baseBiome = 'chi-flats';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    PACKS.forEach((p, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      const loop = PACKS[best] === 'chi-loop';
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, loop ? 'commercial' : 'residential', loop ? 'high' : PACKS[best] === 'chi-bungalow' ? 'low' : 'medium', { biome: PACKS[best] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }

const got = await W(([PACKS, OR]) => {
  const D = MB.doc, G = MB.geom;
  const packOf = (x, y) => { let best = 0, bd = 1e9; PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(x - (x0 + 75), y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return PACKS[best]; };
  const recs = MB.view3d.closeHost().cityNear(300, -200, 4000);
  const gates = recs.filter((o) => o.k === 'gangwaygate'), per = {}, bad = [];
  const fps = D.list('buildings').map((b) => b.resolved && b.resolved.footprint).filter(Boolean);
  for (const o of gates) {
    const p = packOf(o.x, o.y); per[p] = per[p] || { iron: 0, link: 0 }; per[p][o.frame ? 'link' : 'iron']++;
    // the gate spans the gap: both ends against a wall, the middle in the open
    if (fps.some((fp) => G.pointInPoly(fp, o.x, o.y))) bad.push('a gate inside a building');
    const end = [o.a[0] + o.t[0] * o.W, o.a[1] + o.t[1] * o.W];
    const near = (q) => fps.some((fp) => G.nearestOnPoly([...fp, fp[0]], q[0], q[1]).d < 0.15);
    if (!near(o.a) || !near(end)) bad.push('a gate end off the wall');
  }
  const pick = gates.filter((o) => !o.frame && packOf(o.x, o.y) !== 'chi-loop')[0] || null;
  const link = gates.filter((o) => o.frame)[0] || null;
  // the garden windows' wells: on the flats, none in the Loop; clear of the stoops and of the next house
  const wells = recs.filter((o) => o.k === 'windowwell'), wper = {};
  for (const o of wells) {
    const p = packOf(o.x, o.y); wper[p] = (wper[p] || 0) + 1;
    const out = [o.x + o.n[0] * (o.R + 0.1), o.y + o.n[1] * (o.R + 0.1)];
    if (fps.some((fp) => G.pointInPoly(fp, out[0], out[1]))) bad.push('a well running into the next house');
  }
  const steps = D.list('buildings').flatMap((b) => (b.resolved && MB.yard.extras(b) ? MB.yard.extras(b).steps : []));
  for (const o of wells) if (steps.some((st) => Math.hypot(st.x - o.x, st.y - o.y) < 1.2)) bad.push('a well at the foot of a stoop');
  const well = wells.filter((o) => packOf(o.x, o.y) === 'chi-flats' && D.list('buildings').some((b) => b.resolved && b.resolved.frontDir && G.pointInPoly(b.resolved.footprint, o.x - o.n[0] * 0.5, o.y - o.n[1] * 0.5) && (o.n[0] * b.resolved.frontDir[0] + o.n[1] * b.resolved.frontDir[1]) > 0.9))[0] || wells[0] || null;
  const sills = {}; for (const o of recs) if (o.k === 'sillcourse') { const p = packOf(o.x, o.y); sills[p] = (sills[p] || 0) + 1; }
  const cheeks = recs.filter((o) => o.k === 'cheekwall'), cper = {};
  for (const o of cheeks) { const p = packOf(o.x, o.y); cper[p] = (cper[p] || 0) + 1; }
  const cheek = cheeks.filter((o) => packOf(o.x, o.y) === 'chi-bungalow')[0] || null;
  const revs = recs.filter((o) => o.k === 'revolver'), rper = {};
  for (const o of revs) { const p = packOf(o.x, o.y); rper[p] = (rper[p] || 0) + 1; }
  return { per, bad, pick, link, n: gates.length, wper, well, cper, cheek, sills, rper, rev: revs[0] || null };
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
console.log('gates', JSON.stringify(got.per));
const gp = (k) => got.per[k] || { iron: 0, link: 0 };
check('gangway gates between the flats and the bungalows', gp('chi-flats').iron + gp('chi-flats').link >= 3 && gp('chi-bungalow').iron + gp('chi-bungalow').link >= 2, got.per);
check('none in the Loop or the Midwest', !got.per['chi-loop'] && !got.per['suburban-midwest'], got.per);
check('each gate spans a gap, wall to wall', got.bad.length === 0, got.bad);
console.log('wells', JSON.stringify(got.wper));
check('garden-unit window wells on the flats, none in the Loop', (got.wper['chi-flats'] || 0) >= 6 && !got.wper['chi-loop'], got.wper);
console.log('cheek walls', JSON.stringify(got.cper));
check('brick cheek walls up the bungalows\' stoops, none in the Loop', (got.cper['chi-bungalow'] || 0) >= 3 && !got.cper['chi-loop'] && !got.cper['suburban-midwest'], got.cper);
check('limestone sill courses on the brick bungalows and flats, none in the Loop', (got.sills['chi-bungalow'] || 0) >= 5 && (got.sills['chi-flats'] || 0) >= 3 && !got.sills['chi-loop'], got.sills);
check('bronze revolving doors under marquees in the Loop, nowhere else', (got.rper['chi-loop'] || 0) >= 2 && Object.keys(got.rper).every((p) => p === 'chi-loop'), got.rper);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse));

// close up
await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, keys, turn = 20) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + turn; // (yaw 0 looks north; pitch up is positive)
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  await shot('gfx-chid-' + name + '.png');
  return keys.map((k) => st[k] || 0);
};
const drawn = {};
if (got.pick) { const o = got.pick; [drawn.gangwaygate] = await view(o, o.n, 4.5, 1.6, -6, 'gangway', ['gangwaygate'], 10); }
if (got.link) { const o = got.link; [drawn.link] = await view(o, o.n, 4.5, 1.6, -6, 'gangway-link', ['gangwaygate'], -15); }
if (got.well) { const o = got.well; [drawn.windowwell] = await view(o, o.n, 2.8, 1.5, -22, 'window-well', ['windowwell'], 25); }
if (got.cheek) { const o = got.cheek; await view({ x: o.x + o.n[0] * 2, y: o.y + o.n[1] * 2 }, [o.n[0] * 0.8 + o.t[0] * 0.6, o.n[1] * 0.8 + o.t[1] * 0.6], 4.5, 1.7, -8, 'stoop', [], 0); }
if (got.rev) { const o = got.rev; [drawn.revolver] = await view(o, o.n, 6, 1.7, 4, 'revolving-door', ['revolver'], 25); await view(o, o.n, 7, 4.2, -8, 'marquee', [], -30); }
// a street-name blade at a flats corner, its grid number at the end
const corner = await W(([x0, y0]) => {
  const o = MB.doc.list(MB.roads.SEGS).flatMap((s) => MB.furniture.cornerPropsOn(s.id)).filter((q) => q.k === 'stop' && q.names && q.names.length === 2 && Math.hypot(q.x - x0 - 75, q.y - y0 + 75) < 200).sort((a, b) => Math.hypot(b.x - x0, b.y - y0) - Math.hypot(a.x - x0, a.y - y0))[0];
  return o ? { x: o.x, y: o.y, z: o.z, n: [o.tx + o.ty, o.ty - o.tx] } : null;
}, ORIGIN(0));
if (corner) [drawn.gridblade] = await view({ x: corner.x, y: corner.y }, corner.n, 3.2, 1.9, 18, 'grid-blade', ['gridblade'], 0);
check('a named stop sign at a flats corner', !!corner, corner);
console.log('drawn', JSON.stringify(drawn));
check('the close level draws the gates, the wells, and the grid numbers on the blades', (drawn.gangwaygate || 0) >= 1 && (drawn.windowwell || 0) >= 1 && (drawn.revolver || 0) >= 1 && (drawn.gridblade || 0) >= 1, drawn);
await t.done();
