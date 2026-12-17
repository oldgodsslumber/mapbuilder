// Los Angeles' street character (US_PACK_DETAIL_AUDIT.md, Los Angeles): the movie palaces'
// marquees, blades and ticket booths (every pack's palaces), the dingbats' tuck-under carports with
// their named fascias and starbursts, the Spanish Revival homes' iron grilles, lanterns, gable
// pipes and roof spouts, the Craftsman porches' tapered columns on piers, the block numbers on the
// street blades, the street lights' cobra heads drawn whole up close. Close shots (gfx-lad-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('la-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// [pack, the avenue's zone, the side streets' zone]
const ZONES = [['la-flats', 'commercial/high', 'residential/low'], ['la-downtown', 'commercial/medium', 'commercial/high'], ['la-flats', 'residential/medium', 'residential/low'], ['suburban-midwest', 'commercial/medium', 'residential/low']];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([ZONES, OR]) => {
  const w = MB.doc.newWorld('la-detail');
  w.meta.baseBiome = 'la-flats';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    ZONES.forEach((z, i) => {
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
      ZONES.forEach((z, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      const [pack, avenue, side] = ZONES[best], [use, dens] = (s.roadType === 'collector-road' ? avenue : side).split('/');
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, use, dens, { biome: pack });
    }
  });
}, [ZONES, ZONES.map((z, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
// (the records gathered zone by zone, each while it is near the camera: a far chunk is rebuilt at
// low detail, which records nothing)
await W(() => { window.__recs = new Map(); });
for (let i = 0; i < ZONES.length; i++) {
  const [x0, y0] = ORIGIN(i);
  await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]);
  await settle();
  await W(() => { for (const o of MB.view3d.closeHost().cityNear(300, -200, 4000)) window.__recs.set(o.k + '|' + o.x.toFixed(2) + ',' + o.y.toFixed(2), o); });
}

const got = await W(([ZONES, OR]) => {
  const D = MB.doc, G = MB.geom;
  const zoneOf = (x, y) => { let best = 0, bd = 1e9; ZONES.forEach((z, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(x - (x0 + 75), y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return best; };
  const recs = [...window.__recs.values()], bad = [];
  const palaces = D.list('buildings').filter((b) => /movie|theat/.test(b.buildingType || '')).map((b) => zoneOf(b.resolved.footprint[0][0], b.resolved.footprint[0][1]));
  const marquees = recs.filter((o) => o.k === 'marquee'), mq = {};
  for (const o of marquees) { const z = zoneOf(o.x, o.y); mq[z] = (mq[z] || 0) + 1; }
  const fps = D.list('buildings').map((b) => b.resolved && b.resolved.footprint).filter(Boolean);
  for (const o of marquees) {
    const tip = [o.x + o.n[0] * o.depth, o.y + o.n[1] * o.depth];
    if (fps.some((fp) => G.pointInPoly(fp, tip[0], tip[1]))) bad.push('a marquee into a building');
    if (!o.name || o.shows.length !== 3) bad.push('a marquee with no name or titles');
    if (o.booth != null) { const bx = o.x + o.t[0] * o.booth + o.n[0], by = o.y + o.t[1] * o.booth + o.n[1]; if (fps.some((fp) => G.nearestOnPoly([...fp, fp[0]], bx, by).d < 0.75 && G.pointInPoly(fp, bx, by))) bad.push('a booth in a building'); }
  }
  // the dingbats: a row of bays under the front, a named fascia over them
  const dings = recs.filter((o) => o.k === 'dingbat'), dper = {};
  for (const o of dings) { const z = zoneOf(o.x, o.y); dper[z] = (dper[z] || 0) + 1; }
  const dingB = D.list('buildings').filter((b) => b.buildingType === 'laf-dingbat'), nDing = dingB.length;
  const missing = dingB.filter((b) => !dings.some((o) => G.pointInPoly(b.resolved.footprint, o.x - o.n[0] * 0.3, o.y - o.n[1] * 0.3))).map((b) => ({ z: zoneOf(b.resolved.footprint[0][0], b.resolved.footprint[0][1]), cp: MB.yard.carportUnder(b, b.resolved.footprint), fl: b.resolved.floors, fh: b.resolved.floorHeight }));
  const drives = D.list('buildings').filter((b) => b.buildingType === 'laf-dingbat').map((b) => MB.furniture && MB.furniture.dress ? MB.furniture.dress(b) : null).filter((d) => d && d.drive && d.drive.under).length;
  const span = {}; for (const o of recs) if (['grille', 'claypipes'].includes(o.k) || (o.k === 'gaslantern' && o.iron)) { const z = zoneOf(o.x, o.y), key = o.k + '@' + z; span[key] = (span[key] || 0) + 1; }
  const grillePick = recs.find((o) => o.k === 'grille' && zoneOf(o.x, o.y) === 0) || recs.find((o) => o.k === 'grille') || null;
  const pipePick = recs.find((o) => o.k === 'claypipes') || null;
  const crafts = D.list('buildings').filter((b) => b.buildingType === 'laf-craftsman-bungalow' && b.resolved);
  const craftPorch = crafts.filter((b) => MB.yard.extras(b).boxes.some((q) => q.taper)).length;
  const cb = crafts.find((b) => MB.yard.extras(b).boxes.some((q) => q.taper)), cpa = cb && MB.yard.extras(cb).porchAreas.find((q) => q.front);
  const craftPick = cpa ? { x: cpa.a[0] + cpa.tx * cpa.c + cpa.nx * cpa.dp, y: cpa.a[1] + cpa.ty * cpa.c + cpa.ny * cpa.dp, n: [cpa.nx, cpa.ny] } : null;
  return { nCraft: crafts.length, craftPorch, craftPick, span, grillePick, pipePick, missing, dper, nDing, drives, ding: dings.find((o) => o.star) || dings[0] || null, palaces, mq, bad, mqPick: marquees.find((o) => o.blade && o.booth != null) || marquees[0] || null };
}, [ZONES, ZONES.map((z, i) => ORIGIN(i))]);
console.log('palaces by zone', JSON.stringify(got.palaces), 'marquees', JSON.stringify(got.mq));
check('a marquee on the movie palaces of both LA packs', (got.mq[0] || 0) >= 1 && (got.mq[1] || 0) >= 1, got.mq);
check('the marquees stand clear over the sidewalk, named and titled', got.bad.length === 0, got.bad);
console.log('dingbats', got.nDing, 'fronts', JSON.stringify(got.dper), 'aprons', got.drives);
check('the dingbats park under their fronts, with a named fascia over the bays', got.nDing >= 3 && Object.values(got.dper).reduce((a, b) => a + b, 0) >= got.nDing * 0.9 && got.drives === got.nDing, { n: got.nDing, fronts: got.dper });
console.log('spanish', JSON.stringify(got.span));
const sp = (k) => Object.entries(got.span).filter(([key]) => key.startsWith(k + '@')).reduce((a, [, v]) => a + v, 0);
check('Spanish Revival fronts: iron grilles, lanterns by the doors, clay pipes in the gables', sp('grille') >= 10 && sp('gaslantern') >= 3 && sp('claypipes') >= 3 && !Object.keys(got.span).some((k) => k.endsWith('@3')), got.span);
check('the Craftsman bungalows\' porches: tapered columns on piers, a knee wall', got.nCraft >= 2 && got.craftPorch >= got.nCraft * 0.8, { n: got.nCraft, porches: got.craftPorch });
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
  await shot('gfx-lad-' + name + '.png');
  return keys.map((k) => st[k] || 0);
};
const drawn = {};
// a street blade at an LA corner, its block number at the end
const corner = await W(([x0, y0]) => {
  const o = MB.doc.list(MB.roads.SEGS).flatMap((s) => [...MB.furniture.cornerPropsOn(s.id)]).filter((q) => (q.k === 'stop' && q.names && q.names.length === 2) || (q.k === 'tsig' && q.topNames)).filter((q) => Math.hypot(q.x - x0 - 75, q.y - y0 + 75) < 200).sort((a, b) => Math.hypot(b.x - x0, b.y - y0) - Math.hypot(a.x - x0, a.y - y0))[0];
  return o ? { x: o.x, y: o.y, k: o.k, n: o.k === 'stop' ? [o.tx + o.ty, o.ty - o.tx] : [-o.nx, -o.ny] } : null;
}, ORIGIN(2));
if (corner) [drawn.gridblade] = await view({ x: corner.x, y: corner.y }, corner.n, corner.k === 'stop' ? 3.2 : 5, corner.k === 'stop' ? 1.9 : 2.5, corner.k === 'stop' ? 18 : 30, 'grid-blade', ['gridblade'], 0);
check('an LA corner with name blades', !!corner, corner);
// a street light up close: the steel pole and its cobra head, drawn whole
const pole = await W(([x0, y0]) => {
  const p = MB.doc.list(MB.roads.SEGS).flatMap((s) => MB.furniture.polesOn(s)).filter((q) => q.post === 'cobra' && Math.hypot(q.x - x0 - 75, q.y - y0 + 75) < 150)[0];
  return p ? { x: p.x, y: p.y, n: [p.nx, p.ny] } : null;
}, ORIGIN(2));
if (pole) [drawn.cobra] = await view({ x: pole.x + pole.n[0] * 1.6, y: pole.y + pole.n[1] * 1.6 }, [-pole.n[1], pole.n[0]], 4.5, 8.0, -12, 'street-light', ['cobra'], 25);
check('LA streets have steel poles with cobra heads', !!pole, pole);
if (got.mqPick) {
  const o = got.mqPick;
  [drawn.marquee] = await view(o, o.n, 12, 2.0, 18, 'marquee', ['marquee'], 25);
  if (o.booth != null) await view({ x: o.x + o.t[0] * o.booth + o.n[0] * 1.0, y: o.y + o.t[1] * o.booth + o.n[1] * 1.0 }, o.n, 4, 1.6, 6, 'booth', [], -30);
}
if (got.ding) { const o = got.ding; [drawn.dingbat] = await view(o, o.n, 9, 1.8, 14, 'dingbat', ['dingbat'], 15); }
if (got.grillePick) { const o = got.grillePick; [drawn.grille, drawn.lantern] = await view(o, o.n, 3.5, 1.6, 0, 'grille', ['grille', 'gaslantern'], 25); }
if (got.pipePick) { const o = got.pipePick; [drawn.claypipes] = await view(o, o.n, 5, o.z - (await W(([x, y]) => MB.view3d.closeHost().meshGroundAt(x, y), [o.x, o.y])) - 0.5, 8, 'gable-vents', ['claypipes'], 10); }
if (got.craftPick) await view(got.craftPick, got.craftPick.n, 6.5, 1.7, 2, 'craftsman', [], 25);
console.log('drawn', JSON.stringify(drawn));
check('the close level draws the marquees, the dingbats, the grilles, the gable vents and the block numbers', (drawn.marquee || 0) >= 1 && (drawn.dingbat || 0) >= 1 && (drawn.grille || 0) >= 1 && (drawn.claypipes || 0) >= 1 && (drawn.gridblade || 0) >= 1 && (drawn.cobra || 0) >= 1, drawn);
await t.done();
