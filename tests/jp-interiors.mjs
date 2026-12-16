// Japanese rooms behind the glass (view3d.js windowDetail, roomUse's jpRoom): in a Japanese pack the
// shops, places to eat and offices show Japanese interiors instead of the American ones. 18 konbini,
// 19 ramen counter, 20 izakaya or snack bar, 21 shokudo or soba house, 22 counter shop, 23 sake,
// 24 greengrocer, 25 takeout, 26 pachinko, 27 karaoke, 28 office. No pizzeria or diner turns up in a
// Japanese restaurant; the zakkyo bar towers carry bars and karaoke up their floors. Close shots
// through the glass of each kind (gfx-jpi-*).
import { boot } from './harness.mjs';
const t = await boot('jp-interiors');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// one street per pack and zone: the station front's bars, the shitamachi shop streets, a residential
// shop street, the business district, Naha
const STREETS = [
  ['tky-ekimae', 'commercial', 'low'], ['tky-ekimae', 'commercial', 'medium'], ['tky-ekimae', 'commercial', 'high'],
  ['tky-shitamachi', 'commercial', 'low'], ['tky-shitamachi', 'commercial', 'medium'],
  ['tky-residential', 'commercial', 'low'], ['tky-residential', 'commercial', 'medium'],
  ['tky-marunouchi', 'office', 'medium'], ['tky-ekimae', 'commercial', 'medium'], ['tky-bayside', 'commercial', 'low'], ['oki-naha', 'commercial', 'low'], ['oki-town', 'commercial', 'low'],
];
await W((STREETS) => {
  const w = MB.doc.newWorld('jp-interiors');
  w.meta.baseBiome = 'tky-residential';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -200, y: -i * 90 }, { kind: 'free', x: 200, y: -i * 90 }, null, 'jp-street')); });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => { STREETS.forEach(([p, u, d], i) => { for (const s of segAt(-i * 90)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
}, STREETS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.closeup.toggle(true));
// every building is built once the camera has passed over its chunk: fly the length of the map
for (let i = 0; i < STREETS.length; i += 2) { await W((y) => MB.view3d.lookAt(0, y, 260, 0, -60), -i * 90); await settle(); }

const got = await W(() => {
  const by = {}, bad = [];
  for (const b of MB.doc.list('buildings')) {
    const u = MB.view3d.roomUses(b.id);
    for (const k of u) (by[k] = by[k] || []).push(b.id);
    const chr = MB.buildings.character(MB.buildings.type(b.buildingType));
    // a Japanese restaurant (not an American-style one) never shows a diner (11), pizzeria (12) or Western restaurant (7)
    if (chr === 'restaurant' && !/famires|drive-in|diner|foreign-cafe|tile-cafe/.test(b.buildingType) && u.some((k) => k === 7 || k === 11 || k === 12)) bad.push(b.buildingType);
  }
  const count = {};
  for (const k in by) count[k] = by[k].length;
  return { count, bad, by };
});
console.log('rooms', JSON.stringify(got.count));
const has = (k) => (got.count[k] || 0) >= 1;
check('konbini, ramen counters, izakaya and shokudo are drawn', has(18) && has(19) && has(20) && has(21), got.count);
check('counter shops, sake shops and greengrocers are drawn', has(22) && has(23) && has(24), got.count);
const pk = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'tke-pachinko').length);
check('karaoke is drawn, and pachinko in every pachinko parlour built', has(27) && (pk === 0 || (got.count[26] || 0) >= pk), { pk, n: got.count[26] });
check('Japanese offices (desk islands) are drawn', (got.count[28] || 0) >= 5, got.count[28]);
check('no Japanese restaurant shows a diner, pizzeria or Western dining room', got.bad.length === 0, got.bad);
const zk = await W(() => MB.doc.list('buildings').filter((b) => /^tke-(zakkyo|pencil|tall-pencil)$/.test(b.buildingType) && b.resolved.floors >= 3).map((b) => MB.view3d.roomUses(b.id)));
check('the bar towers carry bars and karaoke up their floors', zk.length === 0 || zk.some((u) => u.includes(20) || u.includes(27)), zk.slice(0, 6));

// through the glass: stand in front of each kind's front wall, eye height, looking in
const front = (id) => W((id) => {
  const b = MB.doc.get('buildings', id), r = b.resolved, fp = r.footprint, fd = r.frontDir || [0, -1];
  let best = null;
  for (let i = 0; i < fp.length; i++) {
    const p = fp[i], q = fp[(i + 1) % fp.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 2) continue;
    let nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L;
    const cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2;
    const mx = fp.reduce((s, v) => s + v[0], 0) / fp.length, my = fp.reduce((s, v) => s + v[1], 0) / fp.length;
    if ((cx - mx) * nx + (cy - my) * ny < 0) { nx = -nx; ny = -ny; }
    const sc = nx * fd[0] + ny * fd[1];
    if (!best || sc > best.sc) best = { sc, x: cx, y: cy, nx, ny, L };
  }
  return best && Object.assign(best, { g: MB.view3d.closeHost().meshGroundAt(best.x, best.y), lift: b._lift || 0 });
}, id);
const NAME = { 18: 'konbini', 19: 'ramen', 20: 'izakaya', 21: 'shokudo', 22: 'counter-shop', 23: 'sake', 24: 'greengrocer', 25: 'takeout', 26: 'pachinko', 27: 'karaoke', 28: 'office' };
for (const k of Object.keys(NAME).map(Number)) {
  // the widest pane of the kind among its buildings (a shop window rather than its door), lowest first
  const pane = await W(([ids, k]) => {
    let best = null;
    for (const id of ids) { const p = MB.view3d.roomPane(id, k); if (p && (!best || p.w * p.h - p.z * 0.5 > best.w * best.h - best.z * 0.5)) best = p; }
    return best;
  }, [got.by[k] || [], k]);
  if (!pane) continue;
  const yaw = (Math.atan2(-pane.nx, -pane.ny) * 180) / Math.PI, dist = Math.max(2.2, pane.w * 0.9);
  await W(([p, yaw, dist]) => {
    MB.view3d.lookAt(p.x, p.y, dist, yaw, -2);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: p.z + 0.05 }));
  }, [pane, yaw, dist]);
  await settle();
  await shot('gfx-jpi-' + NAME[k] + '.png');
}
await t.done();
