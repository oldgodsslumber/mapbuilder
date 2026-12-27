// The odds and names changed on the catalog's page (js/catalog-edits.js): buildings that stand keep their kinds
// and their signs, through saving, opening and an edit; new ones, and ones randomized, take the change.
import { boot } from './harness.mjs';
const t = await boot('catalog-books'), { page, open, check } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.roomBake.enabled = false; const w = MB.doc.newWorld('books'); w.meta.baseBiome = 'suburban-midwest'; MB.doc.load(w); MB.catalogEdits = { now: 0, books: [null] };
  window.street = (y) => { MB.doc.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, 'residential')); MB.doc.transact('zone', () => { for (const s of MB.doc.list('roads.segments')) if (Math.abs(MB.roads.geo(s).poly[0][1] - y) < 5) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: 'suburban-midwest' }); }); };
  // every sign and kind, as they would be drawn and rolled now
  window.told = () => Object.fromEntries(MB.doc.list('buildings').map((b) => { const B = MB.buildings, r = b.resolved || {}; return [b.id, JSON.stringify([b.book || 0, B.shopName(b, r.trade), (r.shops || []).map((s, k) => B.shopName(b, s.trade, k)), b.interior || null, B.rollInterior(b)])]; }));
  street(0);
});
await sleep(3000);
const old = await W(() => told()), n = Object.keys(old).length; check('a street of businesses stands, none with a book', n >= 6 && Object.values(old).every((s) => s.startsWith('[0,')), n);
await W(() => {
  const K = MB.interiorKinds, odds = {}; for (const tr of ['shop', 'bar', 'restaurant', 'cafe', 'office']) odds[tr] = { suburban: Object.fromEntries(Object.keys(K.VENUES[tr]).map((k) => [k, 0])) }; odds.restaurant.suburban.steakhouse = 5; odds.shop.suburban['place:toy-store'] = 5; odds.cafe.suburban.tearoom = 5;
  MB.catalogEdits = { now: 1, books: [null, { odds, names: { owners: ["ZED'S"], plain: ['ZEBRA'], never: ['BAKERY', 'COFFEE'] } }] };
});
const same = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);
check('a change saved: every one that stands is as it was', same(old, await W(() => told())));
await W(() => MB.doc.load(MB.doc.migrate(JSON.parse(JSON.stringify(MB.doc.world))))); await sleep(400); check('and once saved and opened again', same(old, await W(() => told())));
await W(() => street(160)); await sleep(3000);
const now = await W(() => told()), fresh = Object.keys(now).filter((k) => !old[k]), names = fresh.flatMap((k) => { const [, a, l] = JSON.parse(now[k]); return [a, ...l]; });
check('the old street is untouched by a new one', same(old, now)); check('the new street has the new book', fresh.length >= 6 && fresh.every((k) => JSON.parse(now[k])[0] === 1), fresh.length);
check('its signs use the new words, never the barred names', names.some((s) => /^ZED'S |^ZEBRA /.test(s)) && !names.some((s) => /^(ROSA|TONY|MAY|SAL|LEE|JOE|ANNA|NICK|KIM|RAY|LUCY|GUS|DOT|MARIA|OMAR|PAT)'S |^(CORNER|CITY|STAR|GOLDEN|UNION) /.test(s)) && !names.includes('BAKERY') && !names.includes('COFFEE'), names.slice(0, 12));
const roll = await W(() => [0, 1].map((book) => { const m = {}; for (let s = 0; s < 200; s++) { const v = MB.interiorKinds.venueOf({ recipe: 'restaurant', look: 'suburban', region: 'us', seed: s * 7, W: 12, D: 14, H: 3.3, ...(book ? { book } : {}) }); m[v] = (m[v] || 0) + 1; } return m; }));
check('a new restaurant comes up at the new odds, an old one at the old', Object.keys(roll[1]).length === 1 && roll[1].steakhouse === 200 && Object.keys(roll[0]).length > 4, roll);
const re = await W((id) => { MB.buildings.randomize([MB.doc.get('buildings', id)]); const a = MB.doc.get('buildings', id).book; MB.doc.undo(); return [a, MB.doc.get('buildings', id).book || 0, told()[id]]; }, Object.keys(old)[0]);
check('one randomized takes the new book; undone, its old self', re[0] === 1 && re[1] === 0 && re[2] === old[Object.keys(old)[0]], re.slice(0, 2));
await t.done();
