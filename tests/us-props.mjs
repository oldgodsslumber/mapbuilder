// American street furniture and fronts, close up (US_CLOSE_DETAIL_PLAN.md phase B): hydrants at the
// corners of every street with a sidewalk, litter cans, news boxes, mailboxes and parking meters on
// shopping streets (furniture.js streetPropsOn), drawn plain at the middle level and whole near the
// camera (close-props.js). None on a Japanese pack's street; none on a carriageway, in a building,
// a driveway, at a pole or a street tree. Close shots of each (gfx-usp-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('us-props');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const STREETS = [
  ['nyc-outer-boroughs', 'commercial', 'low'], ['nyc-outer-boroughs', 'residential', 'medium'], ['la-flats', 'commercial', 'low'], ['sf-rows', 'commercial', 'low'],
  ['chi-flats', 'commercial', 'low'], ['nola-quarter', 'commercial', 'low'], ['suburban-midwest', 'residential', 'low'], ['bos-brick-rows', 'residential', 'medium'],
  ['dense-downtown', 'office', 'high'], ['tky-shitamachi', 'commercial', 'low'],
];
await W((STREETS) => {
  const w = MB.doc.newWorld('us-props');
  w.meta.baseBiome = 'nyc-outer-boroughs';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -160, y: -i * 90 }, { kind: 'free', x: 160, y: -i * 90 }, null, i === 8 ? 'avenue' : STREETS[i][1] === 'residential' ? 'residential-street' : 'collector-road')); });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => { STREETS.forEach(([p, u, d], i) => { for (const s of segAt(-i * 90)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
}, STREETS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < STREETS.length; i += 2) { await W((y) => MB.view3d.lookAt(0, y, 260, 0, -60), -i * 90); await settle(); }

const got = await W((STREETS) => {
  const D = MB.doc, R = MB.roads, F = MB.furniture, G = MB.geom, TG = MB.treegen;
  const per = [], bad = { onRoad: [], inBuilding: [], atPole: [], atTree: [], inDrive: [], overlap: [] };
  const all = [], cols = D.list('buildings').flatMap((b) => MB.view3d.galleryPosts(b));
  STREETS.forEach(([p, u], i) => {
    const segs = D.list(R.SEGS).filter((s) => Math.abs(R.geo(s).poly[0][1] + i * 90) < 1);
    const n = {};
    for (const s of segs) {
      const props = F.streetPropsOn(s), dm = R.dims(s), poles = F.polesOn(s), trees = TG.forSeg(s), cuts = F.cutsOn(s.id);
      for (const o of props) {
        n[o.k] = (n[o.k] || 0) + 1;
        all.push(o);
        for (const q of D.list(R.SEGS)) if (G.nearestOnPoly(R.geo(q).poly, o.x, o.y).d < R.dims(q).roadway / 2 + 0.15) bad.onRoad.push(p + ' ' + o.k);
        if (poles.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 0.6)) bad.atPole.push(p + ' ' + o.k);
        if (cols.some((q) => Math.hypot(q[0] - o.x, q[1] - o.y) < 0.4)) bad.atPole.push(p + ' ' + o.k + ' at a gallery column');
        if (trees.some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 0.6)) bad.atTree.push(p + ' ' + o.k);
        if (cuts.some((c) => c.side === o.side && Math.abs(c.s - o.s) < 2.2)) bad.inDrive.push(p + ' ' + o.k);
      }
    }
    per.push({ pack: p, use: u, n });
  });
  for (const b of D.list('buildings')) {
    const fp = b.resolved && b.resolved.footprint;
    if (!fp) continue;
    for (const o of all) if (G.pointInPoly(fp, o.x, o.y)) bad.inBuilding.push(b.buildingType + ' ' + o.k);
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y) < (all[i].r + all[j].r) * 0.9) bad.overlap.push(all[i].k + '/' + all[j].k);
  return { per, bad };
}, STREETS);
for (const p of got.per) console.log(p.pack, p.use, JSON.stringify(p.n));
const P = (pack, use) => got.per.find((p) => p.pack === pack && p.use === use).n;
check('every American street with a sidewalk has hydrants', got.per.filter((p) => p.pack !== 'tky-shitamachi').every((p) => p.n.hydrant >= 1), got.per);
check('shopping streets have litter cans and news boxes', ['nyc-outer-boroughs', 'la-flats', 'sf-rows', 'chi-flats', 'nola-quarter'].every((k) => P(k, 'commercial').trash >= 2 && P(k, 'commercial').newsbox >= 1), got.per);
check('parking meters along shopping kerbs where cars park', got.per.some((p) => p.n.meter >= 4), got.per);
check('no cans, news boxes or meters on a residential street', got.per.filter((p) => p.use === 'residential').every((p) => !p.n.trash && !p.n.newsbox && !p.n.meter), got.per);
check('nothing of this on a Japanese street', Object.keys(P('tky-shitamachi', 'commercial')).length === 0, P('tky-shitamachi', 'commercial'));
check('none on a carriageway, in a building, a driveway, at a pole or a tree, or in each other', Object.values(got.bad).every((l) => l.length === 0), got.bad);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);

// the fronts: A-frames and cafe tables on the sidewalk, window ACs upstairs, units on the roofs
const fr = await W(() => {
  const D = MB.doc, R = MB.roads, F = MB.furniture, G = MB.geom, out = { n: {}, onRoad: [], inBuilding: [], atProp: [], low: [], jp: [] };
  const recs = MB.view3d.closeHost().cityNear(0, -400, 3000).filter((o) => ['aframe', 'cafe', 'winac', 'rtu'].includes(o.k));
  const props = D.list(R.SEGS).flatMap((s) => F.streetPropsOn(s));
  const blds = D.list('buildings').filter((b) => b.resolved && b.resolved.footprint);
  const H = MB.view3d.closeHost();
  for (const o of recs) {
    out.n[o.k] = (out.n[o.k] || 0) + 1;
    if (o.y < -800 && o.k !== 'rtu') out.jp.push(o.k); // (the Japanese street is the last one; its flat roofs have units too)
    if (o.k === 'aframe' || o.k === 'cafe') {
      const rad = o.k === 'cafe' ? 0.7 : 0.35;
      for (const s of D.list(R.SEGS)) if (G.nearestOnPoly(R.geo(s).poly, o.x, o.y).d < R.dims(s).roadway / 2 + rad) out.onRoad.push(o.k);
      for (const b of blds) if (G.pointInPoly(b.resolved.footprint, o.x, o.y)) out.inBuilding.push(o.k + ' ' + b.buildingType);
      for (const p of props) if (Math.hypot(p.x - o.x, p.y - o.y) < rad + p.r) out.atProp.push(o.k + '/' + p.k);
    }
    if (o.k === 'winac' && o.z - H.meshGroundAt(o.x, o.y) < 2.2) out.low.push(o.z);
  }
  return out;
});
console.log('fronts', JSON.stringify(fr.n));
check('A-frames and cafe tables out front, window ACs in the walk-ups, units on the flat roofs', fr.n.aframe >= 2 && fr.n.cafe >= 2 && fr.n.winac >= 4 && fr.n.rtu >= 3, fr.n);
check('none of them on a Japanese street', fr.jp.length === 0, fr.jp);
check('no sign or table on a carriageway, in a building or at the street furniture', !fr.onRoad.length && !fr.inBuilding.length && !fr.atProp.length, fr);
check('window ACs only upstairs', fr.low.length === 0, fr.low);

// close up: the close level draws them whole
await W(() => MB.closeup.toggle(true));
const near = async (k, pick) => W(([k, pick]) => {
  const F = MB.furniture, D = MB.doc;
  const l = D.list(MB.roads.SEGS).flatMap((s) => F.streetPropsOn(s)).filter((o) => o.k === k);
  return l[Math.min(l.length - 1, pick || 0)] || null;
}, [k, pick]);
const look = async (o, dist, h, along) => {
  // stand on the sidewalk, a little along the street, looking at it
  const yaw0 = (Math.atan2(-o.nx, -o.ny) * 180) / Math.PI; // (from the road side, looking at it)
  await W(([o, dist, h, yaw]) => {
    MB.view3d.lookAt(o.x, o.y, dist, yaw, -12);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h }));
  }, [o, dist, h, yaw0 + (along || 35)]);
  await settle();
};
const drawn = {};
for (const [k, dist, pick, h] of [['hydrant', 1.9, 0, 0.45], ['trash', 2.4, 1, 0.6], ['newsbox', 1.5, 0, 0.75], ['mailbox', 2.6, 0, 0.7], ['meter', 2.6, 3, 1.0]]) {
  const o = await near(k, pick);
  if (!o) continue;
  await look(o, dist, h, k === 'newsbox' ? 190 : 35); // (news boxes face the sidewalk)
  const st = await W(() => MB.closeProps.stats || {});
  drawn[k] = st[k] || 0;
  await shot('gfx-usp-' + k + '.png');
}
check('the close level draws each of them whole', ['hydrant', 'trash', 'newsbox', 'meter'].every((k) => drawn[k] >= 1), drawn);
// a whole shopping street from the sidewalk
const o = await near('meter', 6);
if (o) { await look(o, 12, 1.4, 60); await shot('gfx-usp-street.png'); }
// the fronts close up
const rec = (k, pick) => W(([k, pick]) => { const l = MB.view3d.closeHost().cityNear(0, -400, 3000).filter((o) => o.k === k); return l[Math.min(l.length - 1, pick)] || null; }, [k, pick]);
for (const [k, dist, h, pitch, pick] of [['aframe', 2.4, 0.6, -10, 0], ['cafe', 3.2, 0.7, -14, 0], ['winac', 2.6, 0, 8, 2], ['rtu', 4.5, 0.7, -25, 1]]) {
  const r = await rec(k, pick);
  if (!r) continue;
  // from out in front (n), a little to one side
  const yaw = (Math.atan2(-r.n[0], -r.n[1]) * 180) / Math.PI + 30;
  await W(([r, dist, h, pitch, yaw]) => {
    MB.view3d.lookAt(r.x, r.y, dist, yaw, pitch);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: (r.k === 'winac' || r.k === 'rtu' ? r.z : MB.view3d.closeHost().meshGroundAt(c.x, c.y)) + h }));
  }, [r, dist, h, pitch, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  drawn[k] = st[k] || 0;
  await shot('gfx-usp-' + k + '.png');
}
check('the close level draws the fronts whole', ['aframe', 'cafe', 'winac', 'rtu'].every((k) => drawn[k] >= 1), drawn);
await t.done();
