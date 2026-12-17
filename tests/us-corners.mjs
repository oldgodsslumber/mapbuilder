// American street corners (US_PACK_DETAIL_AUDIT.md, shared 1): traffic signals where bigger streets
// cross, stop signs where a small street meets a bigger one, all-way stops where small streets
// cross (the West: two-way), name blades on one post at each corner (furniture.js cornerProps). Each
// pack's own style: NYC's poles, the West's mast arms, the South's span wires, posts elsewhere.
// None at a Japanese crossing; none on a carriageway, in a building, a driveway, at a pole or a
// street tree; the street furniture keeps clear of them. Close shots (gfx-usc-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('us-corners');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// one small grid per pack: a collector across a collector (signals), residential streets meeting
// them (stop signs), two residential streets crossing (all-way or two-way)
const PACKS = ['nyc-outer-boroughs', 'nyc-manhattan-towers', 'la-flats', 'southern-gulf', 'bos-brick-rows', 'suburban-midwest', 'jh-town', 'tky-shitamachi'];
const ORIGIN = (i) => [(i % 4) * 520, -Math.floor(i / 4) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('us-corners');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads, origin = (i) => OR[i];
  MB.doc.transact('map', () => {
    PACKS.forEach((p, i) => {
      const [x0, y0] = origin(i);
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = origin(i); const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, s.roadType === 'collector-road' ? 'commercial' : 'residential', 'low', { biome: PACKS[best] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }

const got = await W(([PACKS, OR]) => {
  const D = MB.doc, R = MB.roads, F = MB.furniture, G = MB.geom, TG = MB.treegen, origin = (i) => OR[i];
  const all = F.cornerProps().all, per = {}, bad = { onRoad: [], inBuilding: [], atPole: [], atTree: [], inDrive: [], atProp: [] };
  const packOf = (o) => { let best = 0, bd = 1e9; PACKS.forEach((p, i) => { const [x0, y0] = origin(i); const d = Math.hypot(o.x - (x0 + 75), o.y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return PACKS[best]; };
  for (const o of all) {
    const p = packOf(o);
    per[p] = per[p] || { tsig: 0, tspan: 0, stop: 0, allway: 0, styles: [], names: [] };
    per[p][o.k] = (per[p][o.k] || 0) + 1;
    if (o.allway) per[p].allway++;
    if (o.style && !per[p].styles.includes(o.style)) per[p].styles.push(o.style);
    for (const n of [o.name, ...(o.names || []), ...(o.topNames || [])]) if (n && !per[p].names.includes(n)) per[p].names.push(n);
    for (const q of D.list(R.SEGS)) if (G.nearestOnPoly(R.geo(q).poly, o.x, o.y).d < R.dims(q).roadway / 2 + 0.2) bad.onRoad.push(p + ' ' + o.k);
    const seg = R.seg(o.seg);
    if (F.polesOn(seg).some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 0.6)) bad.atPole.push(p + ' ' + o.k);
    if (TG.forSeg(seg).some((q) => Math.hypot(q.x - o.x, q.y - o.y) < 0.8)) bad.atTree.push(p + ' ' + o.k);
    for (const s of D.list(R.SEGS)) for (const pr of F.streetPropsOn(s)) if (Math.hypot(pr.x - o.x, pr.y - o.y) < pr.r + (o.r || 0.3)) bad.atProp.push(p + ' ' + o.k + '/' + pr.k);
  }
  for (const b of D.list('buildings')) {
    const fp = b.resolved && b.resolved.footprint;
    if (fp) for (const o of all) if (G.pointInPoly(fp, o.x, o.y)) bad.inBuilding.push(b.buildingType + ' ' + o.k);
  }
  return { per, bad, n: all.length };
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
for (const [p, v] of Object.entries(got.per)) console.log(p.padEnd(22), JSON.stringify(v));
const P = (k) => got.per[k] || { tsig: 0, tspan: 0, stop: 0, allway: 0, styles: [], names: [] };
check('signals where the collectors cross, in every American pack', PACKS.filter((p) => p !== 'tky-shitamachi').every((p) => P(p).tsig + P(p).tspan >= 1), got.per);
check('stop signs where a residential street meets a collector', ['nyc-outer-boroughs', 'la-flats', 'bos-brick-rows', 'suburban-midwest', 'jh-town', 'southern-gulf'].every((p) => P(p).stop >= 2), got.per);
check('Manhattan signals every crossing, no stop signs', P('nyc-manhattan-towers').stop === 0 && P('nyc-manhattan-towers').tsig >= 6, P('nyc-manhattan-towers'));
check('all-way stops where small streets cross in the East; two-way in the West', P('bos-brick-rows').allway >= 3 && P('la-flats').allway === 0, { bos: P('bos-brick-rows'), la: P('la-flats') });
check('each pack its own style: NYC poles, West mast arms, South span wires, posts elsewhere', P('nyc-outer-boroughs').styles.includes('nyc') && P('la-flats').styles.includes('mast') && P('southern-gulf').tspan >= 1 && P('bos-brick-rows').styles.includes('post'), got.per);
check('the blades carry street names', PACKS.filter((p) => p !== 'tky-shitamachi').every((p) => P(p).names.length >= 2 && P(p).names.every((n) => /^[A-Z0-9 &'.-]+$/.test(n) && !/UNDEFINED/.test(n))), got.per);
check('nothing at a Japanese crossing', !got.per['tky-shitamachi'], got.per['tky-shitamachi']);
check('none on a carriageway, in a building, at a pole, a street tree or the street furniture', Object.values(got.bad).every((l) => l.length === 0), got.bad);
const a = await clashAudit(page);
// (the test packs' lots meet head on at the grids' edges, where one pack's fence can run into the next
// one's shop: not a corner's doing)
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse));

// close up
await W(() => MB.closeup.toggle(true));
const drawn = {}, ramps = {};
for (const [pack, k, dist, h, pitch] of [['la-flats', 'tsig', 9, 1.6, 12], ['nyc-outer-boroughs', 'tsig', 6, 1.6, 10], ['southern-gulf', 'tspan', 12, 1.6, 14], ['bos-brick-rows', 'stop', 3.2, 1.6, 4], ['jh-town', 'stop', 3.2, 1.6, 4], ['bos-brick-rows', 'tsig', 5, 1.6, 8]]) {
  const i = PACKS.indexOf(pack), [x0, y0] = ORIGIN(i);
  const o = await W(([k, x0, y0]) => MB.furniture.cornerProps().all.filter((o) => o.k === k && Math.hypot(o.x - (x0 + 75), o.y - (y0 - 75)) < 220).sort((a, b) => (b.names ? b.names.length : 0) - (a.names ? a.names.length : 0))[0] || null, [k, x0, y0]);
  if (!o) continue;
  // from the traffic it serves, a little to the side
  const f = o.k === 'tspan' ? [o.heads[0].fx, o.heads[0].fy] : [o.tx, o.ty];
  const yaw = (Math.atan2(-f[0], -f[1]) * 180) / Math.PI + 25;
  await W(([o, dist, h, pitch, yaw]) => {
    MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h }));
  }, [o, dist, h, pitch, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  drawn[pack + ' ' + k] = st[k] || 0;
  ramps[pack + ' ' + k] = [st.ramp || 0, st.joint || 0];
  await shot('gfx-usc-' + pack + '-' + k + '.png');
}
{
  // a corner from above: the ramps' pads and the joints
  const i = PACKS.indexOf('la-flats'), [x0, y0] = ORIGIN(i);
  const pad = await W(([x0, y0]) => {
    const R = MB.roads, nd = MB.doc.list('roads.nodes').filter((n) => R.junction(n.id).length >= 4).sort((a, b) => Math.hypot(a.x - x0, a.y - y0) - Math.hypot(b.x - x0, b.y - y0))[0];
    return nd ? { x: nd.x, y: nd.y } : null;
  }, [x0, y0]);
  if (pad) {
    await W((o) => { MB.view3d.lookAt(o.x, o.y, 16, 35, -55); }, pad);
    await settle();
    await shot('gfx-usc-ramp.png');
  }
}
check('curb ramps with warning pads at the corners, joints scored across the walks', Object.values(ramps).length >= 5 && Object.entries(ramps).every(([k, [r, j]]) => r >= 2 && (j >= 10 || /^bos-brick/.test(k))), ramps); // (a brick walk has no scored joints)
check('the close level draws them whole', Object.values(drawn).length >= 5 && Object.values(drawn).every((v) => v >= 1), drawn);

// shop lettering (US_PACK_DETAIL_AUDIT.md shared 2): every American shop board and blade sign
// carries a name; none of them in Japan (its boards keep their own characters)
const sh = await W(() => {
  const recs = MB.view3d.closeHost().cityNear(800, -300, 4000);
  const boards = recs.filter((o) => o.k === 'shopname'), blades = recs.filter((o) => o.k === 'blade');
  return { boards: boards.length, names: [...new Set(boards.map((o) => o.name))].slice(0, 12), bladeNames: blades.filter((o) => o.name).length, blades: blades.length, jp: boards.filter((o) => o.y < -300 && o.x > 1400).length, pick: boards[Math.floor(boards.length / 2)] || null };
});
console.log('shop boards', JSON.stringify(sh.names), sh.boards, 'blades', sh.bladeNames, '/', sh.blades);
check('American shop boards carry made-up names in the sign font', sh.boards >= 6 && sh.names.length >= 4 && sh.names.every((n) => /^[A-Z0-9 &'.-]+$/.test(n)), sh);
check('no lettered board on the Japanese street', sh.jp === 0, sh.jp);
if (sh.pick) {
  const o = sh.pick, yaw = (Math.atan2(-o.n[0], -o.n[1]) * 180) / Math.PI + 20;
  await W(([o, yaw]) => { MB.view3d.lookAt(o.x, o.y, 6, yaw, 6); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + 1.7 })); }, [o, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  check('the close level letters the boards', (st.shopname || 0) >= 1, st);
  await shot('gfx-usc-shopname.png');
}
await t.done();
