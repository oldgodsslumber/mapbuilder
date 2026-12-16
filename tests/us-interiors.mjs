// American rooms behind the glass (view3d.js windowDetail, roomUse's usRoom): every trade and place
// to eat, drink or stay in the non-Japan packs has a room of its own. 30 salon, 31 nails, 32 cleaners,
// 33 liquor, 34 phones, 35 books, 36 takeout, 37 tax office, 38 cards, 39 mattresses, 40 gallery,
// 41 fish market, 42 ice cream, 43 bar, 44 taqueria, 45 banquet hall, 46 oyster bar, 47 casino,
// 48 theatre lobby, 49 hotel lobby, 50 cafe. A restaurant with a cuisine never rolls a pizzeria or a
// diner; no hall shows an office. Close shots through the glass of each kind (gfx-usi-*).
import { boot } from './harness.mjs';
const t = await boot('us-interiors');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// one street per pack and zone: the West, New Orleans, the Midwest strip plaza, New York, Chicago,
// the Southwest and New England shop streets
const STREETS = [
  ['la-flats', 'commercial', 'low'], ['la-flats', 'commercial', 'medium'], ['la-downtown', 'commercial', 'medium'], ['la-downtown', 'commercial', 'high'],
  ['sf-rows', 'commercial', 'low'], ['sf-downtown', 'commercial', 'medium'], ['sd-beach', 'commercial', 'low'], ['sd-downtown', 'commercial', 'low'],
  ['lv-strip', 'commercial', 'high'], ['lv-strip', 'commercial', 'medium'], ['lv-valley', 'commercial', 'medium'], ['hnl-waikiki', 'commercial', 'medium'],
  ['hnl-neighborhoods', 'commercial', 'low'], ['nola-quarter', 'commercial', 'low'], ['nola-shotgun', 'commercial', 'low'], ['suburban-midwest', 'commercial', 'medium'],
  ['nyc-outer-boroughs', 'commercial', 'low'], ['chi-flats', 'commercial', 'low'], ['desert-southwest', 'commercial', 'low'], ['coastal-new-england', 'commercial', 'low'],
];
await W((STREETS) => {
  const w = MB.doc.newWorld('us-interiors');
  w.meta.baseBiome = 'la-flats';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -200, y: -i * 90 }, { kind: 'free', x: 200, y: -i * 90 }, null, 'residential')); });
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
  const by = {}, bad = [], halls = [];
  for (const b of MB.doc.list('buildings')) {
    const u = MB.view3d.roomUses(b.id);
    for (const k of u) (by[k] = by[k] || []).push(b.id);
    const chr = MB.buildings.character(MB.buildings.type(b.buildingType));
    if (/taco|taqueria|banquet|cantina|tavern|bar|seafood|saimin/.test(b.buildingType) && u.some((k) => k === 11 || k === 12)) bad.push(b.buildingType);
    if (chr === 'hall' && /casino|movie|theat|opera|chapel|museum/.test(b.buildingType) && ![47, 48, 5, 40].some((k) => u.includes(k))) halls.push(b.buildingType);
  }
  const count = {};
  for (const k in by) count[k] = by[k].length;
  return { count, bad, halls, by };
});
console.log('rooms', JSON.stringify(got.count));
const has = (k) => (got.count[k] || 0) >= 1;
check('salons, nail salons, cleaners, liquor and phone shops', [30, 31, 32, 33, 34].every(has), got.count);
check('bookshops, takeout, tax offices, card shops and galleries', [35, 36, 37, 38, 40].every(has), got.count);
check('bars, taquerias, casinos, theatre lobbies and hotel lobbies', [43, 44, 47, 48, 49].every(has), got.count);
check('cafes and the noodle counter', has(50) && has(19), got.count);
check('no taqueria, bar, banquet hall or seafood place rolls a diner or pizzeria', got.bad.length === 0, got.bad);
check('every theatre, casino, chapel and museum shows its own room (offices only upstairs)', got.halls.length === 0, got.halls);
// through the glass: stand in front of each kind's front wall, eye height, looking in
const NAME = { 30: 'salon', 31: 'nails', 32: 'cleaners', 33: 'liquor', 34: 'phones', 35: 'books', 36: 'takeout', 37: 'tax', 38: 'cards', 39: 'mattress', 40: 'gallery', 41: 'fish-market', 42: 'icecream', 43: 'bar', 44: 'taqueria', 45: 'banquet', 46: 'oyster-bar', 47: 'casino', 48: 'theatre', 49: 'hotel', 50: 'cafe' };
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
  await shot('gfx-usi-' + NAME[k] + '.png');
}
await t.done();
