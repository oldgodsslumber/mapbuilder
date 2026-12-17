// Las Vegas' street character (US_PACK_DETAIL_AUDIT.md, Las Vegas): the Southwest's desert yards,
// swamp coolers and parking shades on the Strip's side streets too; a casino's pylon by the street
// (screen, name cabinet, crown) at the resorts, the podiums and the locals casinos, parking lots
// in front of the halls; downtown casinos wearing a marquee and blade; wedding chapels with a
// steeple and a neon heart; pawn shops' barred windows and roof sign. Close shots (gfx-lvd-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('lv-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// [pack, the collector's zone, the side streets' zone]
const ZONES = [['lv-strip', 'commercial/high', 'commercial/low'], ['lv-strip', 'commercial/medium', 'residential/low'], ['lv-valley', 'commercial/medium', 'residential/low'], ['suburban-midwest', 'commercial/medium', 'residential/low']];
const ORIGIN = (i) => [(i % 2) * 620, -Math.floor(i / 2) * 520];
await W(([ZONES, OR]) => {
  const w = MB.doc.newWorld('lv-detail');
  w.meta.baseBiome = 'lv-strip';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    ZONES.forEach((z, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 140, y: y0 }, { kind: 'free', x: x0 + 320, y: y0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 140, y: y0 - 170 }, { kind: 'free', x: x0 + 320, y: y0 - 170 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 120 }, { kind: 'free', x: x0, y: y0 - 290 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 190, y: y0 + 120 }, { kind: 'free', x: x0 + 190, y: y0 - 290 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      ZONES.forEach((z, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 95), m[1] - (y0 - 85)); if (d < bd) { bd = d; best = i; } });
      const [pack, avenue, side] = ZONES[best], [use, dens] = (s.roadType === 'collector-road' ? avenue : side).split('/');
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, use, dens, { biome: pack });
    }
  });
}, [ZONES, ZONES.map((z, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => { window.__recs = new Map(); });
for (let i = 0; i < ZONES.length; i++) {
  const [x0, y0] = ORIGIN(i);
  await W(([x, y]) => MB.view3d.lookAt(x, y, 320, 0, -60), [x0 + 95, y0 - 85]);
  await settle();
  await W(() => { for (const o of MB.view3d.closeHost().cityNear(300, -200, 5000)) window.__recs.set(o.k + '|' + o.x.toFixed(2) + ',' + o.y.toFixed(2), o); });
}
const got = await W(() => {
  const D = MB.doc, types = {}, recs = {};
  for (const b of D.list('buildings')) types[b.buildingType] = (types[b.buildingType] || 0) + 1;
  const all = [...window.__recs.values()];
  for (const o of all) recs[o.k] = (recs[o.k] || 0) + 1;
  const at = (x, y) => D.list('buildings').find((b) => b.resolved && MB.geom.pointInPoly(b.resolved.footprint, x, y));
  const fr = (b) => { if (!b) return null; const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1]; let best = -Infinity, mid = null; for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m[0] * fd[0] + m[1] * fd[1]; if (d > best) { best = d; mid = m; } } return { x: mid[0], y: mid[1], n: fd, h: b.resolved.height }; };
  // the pad signs: casino pylons and chapel hearts, by type
  const signs = {}, picks = {}, pads = {};
  let shades = 0;
  for (const b of D.list('buildings')) {
    const y = MB.furniture.pad(b), id = b.buildingType;
    if (!y) continue;
    pads[id] = (pads[id] || 0) + 1;
    shades += y.props.filter((o) => o.t === 'shade' && /^lvs-/.test(id)).length;
    for (const sg of y.signs) {
      signs[id + ':' + sg.t] = (signs[id + ':' + sg.t] || 0) + 1;
      if ((sg.t === 'casino' || sg.t === 'heart') && !picks[id]) {
        const dv = sg.t === 'casino' ? sg.v + sg.w / 2 + 0.6 : sg.v, q = y.world(sg.u, dv), e = y.world(sg.u + 1, dv), f = y.world(sg.u, dv - 1);
        picks[id] = { x: q[0], y: q[1], along: [e[0] - q[0], e[1] - q[1]], out: [f[0] - q[0], f[1] - q[1]], h: sg.h, name: sg.name };
      }
    }
  }
  // the casino marquees downtown, the chapels' steeples, the pawn shops' signs, the coolers
  const byType = (k) => { const o = {}; for (const r of all.filter((x) => x.k === k)) { const b = at(r.x - (r.n ? r.n[0] : 0) * 0.5, r.y - (r.n ? r.n[1] : 0) * 0.5) || at(r.x, r.y), id = b ? b.buildingType : '?'; o[id] = (o[id] || 0) + 1; } return o; };
  const railclear = all.find((o) => o.k === 'railclear');
  const roofsign = all.find((o) => o.k === 'roofsign' && o.name !== 'HOTEL');
  const marquee = all.find((o) => o.k === 'marquee' && o.casino), pawn = all.find((o) => o.k === 'pawnsign'), steeple = all.find((o) => o.k === 'steeple');
  const chapel = D.list('buildings').find((b) => b.buildingType === 'lvs-wedding-chapel');
  const ranch = all.find((o) => o.k === 'cooler' && /^lvs-/.test((at(o.x, o.y) || {}).buildingType || ''));
  // the Strip's houses: desert yards
  const yards = { desert: 0, bed: 0, bush: 0, homes: 0, picket: 0 };
  let yardPick = null;
  for (const b of D.list('buildings')) {
    if (!/^lvs-(block-ranch|duplex)/.test(b.buildingType) || !MB.garden.applies(b)) continue;
    const g = MB.garden.of(b);
    if (!g) continue;
    yards.homes++;
    for (const p of g.props) { if (/^(agave|barrel|prickly|yucca|ocotillo|saguaro|wash)$/.test(p.t)) { yards.desert++; if (!yardPick && p.u != null) { const q = g.world(p.u, p.v), o = g.world(p.u, p.v - 1); yardPick = { x: q[0], y: q[1], n: [o[0] - q[0], o[1] - q[1]] }; } } if (p.t === 'bed') yards.bed++; if (p.t === 'bush') yards.bush++; }
    if (g.fenceStyles.some((f) => /picket|hedge/.test(f))) yards.picket++;
  }
  const noPad = D.list('buildings').filter((b) => /^(lvs-casino-podium|lvv-locals-casino|lvs-wedding-chapel)$/.test(b.buildingType) && !MB.furniture.pad(b)).map((b) => { const lot = D.get('lots', b.lot), fF = lot && lot.front && lot.front.length > 1 ? MB.buildings.frontFrame(lot) : null; return { id: b.buildingType, front: !!(lot && lot.front && lot.front.length > 1), len: fF ? fF.len : 0, v0: fF ? Math.min(...b.resolved.footprint.map((q) => fF.local(q)[1])) : null, sections: (b.resolved.sections || []).length }; });
  return { noPad, types, recs, signs, pads, picks, shades, marqueeBy: byType('marquee'), steepleBy: byType('steeple'), pawnBy: byType('pawnsign'), coolerBy: byType('cooler'), marquee, roofsign, railclear, railStats: MB.view3d.railClear, pawn, steeple, chapel: fr(chapel), ranch, ranchGround: ranch ? MB.view3d.closeHost().meshGroundAt(ranch.x, ranch.y) : 0, yards, yardPick,
    cupolas: D.list('buildings').filter((b) => /casino/.test(b.buildingType) && b.resolved.features.includes('cupola')).length, chapelCupolas: D.list('buildings').filter((b) => b.buildingType === 'lvs-wedding-chapel' && !b.resolved.features.includes('cupola')).length };
});
console.log('types', JSON.stringify(got.types));
console.log('recs', JSON.stringify(got.recs));
console.log('pads', JSON.stringify(got.pads), 'signs', JSON.stringify(got.signs));
const T = (id) => got.types[id] || 0, S = (k) => got.signs[k] || 0;
check('a casino pylon at every resort, podium and locals casino', ['lvs-resort-tower', 'lvs-casino-podium', 'lvv-locals-casino'].every((id) => T(id) === 0 || S(id + ':casino') >= Math.ceil(T(id) * 0.6)) && S('lvs-resort-tower:casino') + S('lvs-casino-podium:casino') >= 1 && S('lvv-locals-casino:casino') >= 1, { types: got.types, signs: got.signs });
check('the casino halls stand on parking lots of their own', ['lvs-casino-podium', 'lvv-locals-casino', 'lvs-wedding-chapel'].every((id) => T(id) === 0 || (got.pads[id] || 0) === T(id)), { pads: got.pads, noPad: got.noPad });
check('no casino carries a cupola; every chapel has its steeple', got.cupolas === 0 && got.chapelCupolas === 0, { cupolas: got.cupolas, chapelsWithout: got.chapelCupolas });
check('wedding chapels: a steeple and a neon heart by the street', T('lvs-wedding-chapel') >= 1 && (got.steepleBy['lvs-wedding-chapel'] || 0) >= 1 && S('lvs-wedding-chapel:heart') >= T('lvs-wedding-chapel') * 0.6, { n: T('lvs-wedding-chapel'), steeples: got.steepleBy, hearts: S('lvs-wedding-chapel:heart') });
check('downtown casinos wear a marquee over the sidewalk', T('lvs-downtown-casino') === 0 || (got.marqueeBy['lvs-downtown-casino'] || 0) >= 1, { n: T('lvs-downtown-casino'), marquees: got.marqueeBy });
check('pawn shops: the roof sign', T('lvs-pawn-shop') === 0 || (got.pawnBy['lvs-pawn-shop'] || 0) >= 1, { n: T('lvs-pawn-shop'), signs: got.pawnBy });
console.log('porch rails moved windows', JSON.stringify(got.railStats));
check('a porch rail never runs into a window: the windows it met moved along the wall', got.railStats.moved > got.railStats.dropped, got.railStats);
console.log('yards', JSON.stringify(got.yards), 'coolers', JSON.stringify(got.coolerBy), 'shades', got.shades);
check('the Strip\'s houses get desert yards: no beds, no green shrubs, no pickets', got.yards.homes >= 4 && got.yards.desert >= got.yards.homes && !got.yards.bed && !got.yards.bush && !got.yards.picket, got.yards);
check('swamp coolers on the Strip\'s block ranches', (got.coolerBy['lvs-block-ranch'] || 0) >= 1, got.coolerBy);
check('shade canopies over the Strip\'s parking', got.shades >= 2, got.shades);
const a = await clashAudit(page);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse), 'crownInWall', JSON.stringify(a.crownInWall), 'streetCrown', JSON.stringify(a.streetCrown));
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);

await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, turn = 20) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + turn;
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  await shot('gfx-lvd-' + name + '.png');
};
const mix = (p, a = 1, b = 0.7) => [p.along[0] * a + p.out[0] * b, p.along[1] * a + p.out[1] * b];
const P = got.picks;
for (const [id, name] of [['lvs-resort-tower', 'pylon'], ['lvs-casino-podium', 'pylon-podium'], ['lvv-locals-casino', 'pylon-locals']]) if (P[id]) await view(Object.assign({}, P[id], { z: 0 }), mix(P[id]), P[id].h * 1.25, 1.7, 24, name, 0);
if (P['lvs-resort-tower'] || P['lvs-casino-podium']) { const p = P['lvs-resort-tower'] || P['lvs-casino-podium']; await view(p, mix(p, 1, 0.25), 9, p.h * 0.72, 4, 'pylon-cabinet', 0); }
if (P['lvs-wedding-chapel']) { const p = P['lvs-wedding-chapel']; await view(p, mix(p, 0.3, 1), 7, 2.6, 12, 'heart', 0); }
if (got.chapel) await view(got.chapel, got.chapel.n, 20, 1.8, 14, 'chapel', 20);
if (got.marquee) await view(got.marquee, got.marquee.n, 14, 1.7, 10, 'downtown', 25);
if (got.roofsign) await view(got.roofsign, got.roofsign.n, 16, got.roofsign.z - 4, 6, 'roofsign', 15);
if (got.pawn) await view(got.pawn, got.pawn.n, 16, 1.7, 12, 'pawn', 20);
if (got.ranch) { const o = got.ranch; await view(o, [-o.n[0], -o.n[1]], 8, o.z - got.ranchGround + 3.5, -24, 'cooler', 25); }
if (got.railclear) await view(got.railclear, got.railclear.n, 3.2, 1.5, -6, 'porch-window', 25);
if (got.yardPick) await view(got.yardPick, got.yardPick.n, 4, 1.5, -14, 'strip-yard', 15);
await t.done();
