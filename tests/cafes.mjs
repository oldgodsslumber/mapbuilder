// Cafe kinds (js/interiors.js I.VENUES.cafe, RECIPES.cafe; RECIPE_REWORK.md "Venue kinds";
// INTERIORS_GUIDE.md 3 "Cafe kinds"): a vm test, no browser. Over many seeds:
// - the odds by regional look: no kissaten in an American look, Okinawa's shave ice its commonest,
//   each kind's share near the odds table's (its area allowing it);
// - each kind laid out over sizes, seeds and both countries has no layout problems and has what its
//   kind needs (I.venueLacks: its counter or dipping cabinet, its register, its kind's pieces);
// - the kinds differ in layout: an espresso bar's machine on the front counter and its communal
//   table or window ledge, a kissaten's counter stools, siphons and booths, a donut shop's racks, a
//   bakery's bread and its few tables, a tea room's clothed tables, wall bench and cake stands, a chain's long
//   counter and condiment station, an ice cream parlor's dipping cabinet;
// - seated like its kind (a seat for every perSeat sq m of the front room on average, no room under half);
// - a named kind is honored (room.venue, an alias, room 10 the donut shop's, a building's trade
//   'cafe/kissaten', a type's venue);
// - the same seed gives the same kind and the same pieces.
//   node cafes.mjs [--verbose] [--n 3 (seeds a size)]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const verbose = process.argv.includes('--verbose');
const NSEED = process.argv.includes('--n') ? +process.argv[process.argv.indexOf('--n') + 1] : 3;
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors, KINDS = I.VENUES.cafe;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };
const JP_LOOKS = ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'];

// ---- the odds -------------------------------------------------------------------------------------
// (a US room of 8 x 11 and a Japanese one of 6 x 9: every kind fits both)
{
  const N = 2000, off = [], usKissa = [], oki = {};
  for (const look of I.LOOKS) {
    const jp = JP_LOOKS.includes(look), [W, D] = jp ? [6, 9] : [8, 11], area = W * D;
    const cnt = {};
    for (let seed = 1; seed <= N; seed++) { const k = I.venueOf({ recipe: 'cafe', region: jp ? 'jp' : 'us', look, W, D, seed }); cnt[k] = (cnt[k] || 0) + 1; }
    const fits = (k) => (KINDS[k].minArea == null || area >= KINDS[k].minArea) && (KINDS[k].maxArea == null || area <= KINDS[k].maxArea);
    const tot = Object.keys(KINDS).reduce((a, k) => a + (fits(k) ? KINDS[k].odds[look] : 0), 0);
    for (const k of Object.keys(KINDS)) {
      const want = fits(k) ? KINDS[k].odds[look] / tot : 0, got = (cnt[k] || 0) / N;
      if (Math.abs(got - want) > 0.04 || (want === 0 && got > 0)) off.push([look, k, +want.toFixed(3), +got.toFixed(3)]);
    }
    if (!jp && cnt.kissaten) usKissa.push([look, cnt.kissaten]);
    if (look === 'okinawa') Object.assign(oki, cnt);
    if (verbose) console.log(look.padEnd(10), JSON.stringify(cnt));
  }
  check('no kissaten in an American look (2000 seeds each)', !usKissa.length, usKissa);
  check("Okinawa's commonest cafe is its ice cream and shave ice parlor", Object.entries(oki).sort((a, b) => b[1] - a[1])[0][0] === 'icecream', oki);
  check("each look's kinds come up near the odds table's shares (within 4 points)", !off.length, off.slice(0, 8));
  const small = {}, big = {};
  for (let seed = 1; seed <= 400; seed++) {
    const a = I.venueOf({ recipe: 'cafe', region: 'us', look: 'suburban', W: 5, D: 6, seed }), b = I.venueOf({ recipe: 'cafe', region: 'jp', look: 'jp-old', W: 11, D: 15, seed });
    small[a] = (small[a] || 0) + 1; big[b] = (big[b] || 0) + 1;
  }
  check('the area rules the kind out: no chain cafe in 30 sq m, no kissaten in 165', !small.chain && !big.kissaten, { small, big });
}

// ---- each kind laid out ---------------------------------------------------------------------------
const SIZES = [[5, 6], [6, 8], [7, 9], [8, 11], [9, 12], [11, 15]];
const plan = (o) => I.plan(Object.assign({ recipe: 'cafe', H: o.seed % 3 === 0 ? 2.8 : 3.3, door: { x: o.W * (o.seed % 2 ? 0.3 : 0.7), w: 1.0 } }, o));
const layout = { n: 0, probs: [], lacks: [], throws: [], sparse: [] }, feat = {};
const regionsOf = (k) => (k === 'kissaten' ? ['jp'] : ['us', 'jp']);
for (const k of Object.keys(KINDS)) for (const region of regionsOf(k)) for (const [W, D] of SIZES) for (let seed = 1; seed <= NSEED; seed++) {
  let p;
  try { p = plan({ venue: k, region, W, D, seed }); } catch (e) { layout.throws.push([k, region, W, D, seed, e.message]); continue; }
  layout.n++;
  const tag = [k, region, W, D, seed, p.scheme];
  if (p.room.venue !== k) layout.lacks.push([...tag, 'kind ' + p.room.venue]);
  const pr = I.problems(p);
  if (pr.length) layout.probs.push([...tag, pr.slice(0, 2)]);
  const lk = I.venueLacks(p);
  if (lk.length) layout.lacks.push([...tag, lk.join(',')]);
  const front = p.pieces.filter((q) => !q.zone), roles = front.map((q) => q.role || '');
  const area = p.rooms[0].rect[2] * p.rooms[0].rect[3] - I.insetRooms(p).reduce((a, z) => a + (z.rect[2] - z.rect[0] + 0.12) * (z.rect[3] - z.rect[1] + 0.12), 0), seats = I.places(p);
  // (seated like its kind: a small room's counter and aisles take most of it, a seat for every 4.5 sq m)
  // (no room of 50 sq m or more under half its kind's density, no smaller one under a two-top; the
  // kind's average is checked below)
  const per = KINDS[k].perSeat, need = area < 50 ? 2 : area / (2 * Math.max(5, per));
  if (seats < need) layout.sparse.push([...tag, seats, +need.toFixed(1)]);
  const f = feat[k] || (feat[k] = { n: 0, big: 0, wide: 0, cond50: 0, n50: 0, frontMachine: 0, communal: 0, ledge: 0, counterStools: 0, booths: 0, siphon: 0, racks: 0, bread: 0, tables: 0, maxTables: 0, cloth: 0, four: 0, stands: 0, condiment: 0, longRun: 0, dipping: 0, banquette: 0, armchair: 0, seats: 0, area: 0 });
  f.n++;
  if (W * D >= 60) f.big++;
  if (W >= 9) f.wide++;
  if (area >= 50) { f.n50++; if (roles.includes('condiment station')) f.cond50++; }
  const tables = front.filter((q) => q.role === 'table');
  if (front.some((q) => q.role === 'espresso' && q.on && q.on.role === 'counter')) f.frontMachine++;
  if (roles.includes('communal table')) f.communal++;
  if (roles.includes('drink rail') || roles.includes('stool')) f.ledge++;
  if (roles.includes('counter stool')) f.counterStools++;
  if (roles.includes('booth') && W * D >= 60) f.booths++;
  if (roles.includes('siphon')) f.siphon++;
  if (roles.includes('donut rack')) f.racks++;
  if (roles.some((q) => /^bread /.test(q))) f.bread++;
  f.tables += tables.length; f.maxTables = Math.max(f.maxTables, tables.length);
  if (tables.length && tables.every((q) => q.spec.top === 'tablecloth')) f.cloth++;
  if (tables.some((t) => front.filter((q) => q.group === t.group && q.role === 'chair').length === 4)) f.four++;
  if (front.some((q) => q.role === 'cake stand')) f.stands++;
  if (roles.includes('condiment station')) f.condiment++;
  const run = front.filter((q) => q.group === 'counter' && (q.role === 'counter' || q.role === 'dipping cabinet')).reduce((a, q) => a + Math.max(q.rect[2] - q.rect[0], q.rect[3] - q.rect[1]), 0);
  if (W >= 9 && run >= 3.8) f.longRun++;
  if (roles.includes('dipping cabinet')) f.dipping++;
  if (roles.includes('banquette')) f.banquette++;
  if (roles.includes('armchair')) f.armchair++;
  f.seats += seats; f.area += area;
}
if (verbose) for (const [k, f] of Object.entries(feat)) console.log(k.padEnd(9), JSON.stringify(f), 'sq m a seat', (f.area / f.seats).toFixed(2));
check('every kind lays out without throwing', !layout.throws.length, layout.throws.slice(0, 4));
check(`every kind laid out has no layout problems (${layout.n} rooms)`, !layout.probs.length, layout.probs.slice(0, 6));
check('every kind laid out has what its kind needs (I.venueLacks)', !layout.lacks.length, layout.lacks.slice(0, 6));
check("every cafe is seated like its kind (a seat for every perSeat sq m on average, no room under half that or a two-top)", !layout.sparse.length && Object.entries(feat).every(([k, f]) => f.area / f.seats <= KINDS[k].perSeat), { rooms: layout.sparse.slice(0, 40), avg: Object.fromEntries(Object.entries(feat).map(([k, f]) => [k, +(f.area / f.seats).toFixed(2) + ' of ' + KINDS[k].perSeat])) });
const share = (k, key) => feat[k][key] / feat[k].n;
check("an espresso bar's machine faces the guests from the front counter in most, its communal table or window ledge in all, a few tables", share('espresso', 'frontMachine') >= 0.7 && share('espresso', 'ledge') + share('espresso', 'communal') >= 1 && feat.espresso.maxTables <= 3, feat.espresso);
check('a kissaten seats its counter, keeps its siphons, and its booths in most rooms of 60 sq m or more', share('kissaten', 'counterStools') === 1 && share('kissaten', 'siphon') === 1 && feat.kissaten.booths >= 0.6 * feat.kissaten.big, feat.kissaten);
check('a donut shop has its racks of donuts behind the counter', share('donuts', 'racks') === 1, feat.donuts);
check('a bakery has its bread shelves or bread table, and a few tables, six at most', share('bakery', 'bread') === 1 && feat.bakery.maxTables <= 6, feat.bakery);
check("a tea room's tables are clothed, cake stands on them, a wall bench in most", share('tearoom', 'cloth') >= 0.8 && share('tearoom', 'stands') === 1 && share('tearoom', 'banquette') >= 0.6, feat.tearoom);
check("a chain cafe has its condiment station (50 sq m and more), a long counter run (3.8 m) in most rooms 9 m wide", feat.chain.cond50 === feat.chain.n50 && feat.chain.longRun >= 0.8 * feat.chain.wide, feat.chain);
check('an ice cream parlor has its dipping cabinet', share('icecream', 'dipping') === 1, feat.icecream);
check("a coffee shop has its wall bench or armchairs in most", (feat.coffee.banquette + feat.coffee.armchair) / feat.coffee.n >= 0.6, feat.coffee);
check('no communal table, no booths in a donut shop or an ice cream parlor; no counter stools but a kissaten\'s', feat.donuts.communal === 0 && feat.icecream.communal === 0 && feat.donuts.booths === 0 && Object.entries(feat).every(([k, f]) => k === 'kissaten' || f.counterStools === 0), Object.fromEntries(Object.entries(feat).map(([k, f]) => [k, [f.communal, f.booths, f.counterStools]])));

// ---- a named kind, honored ------------------------------------------------------------------------
{
  const bad = [];
  for (const [name, want] of [['kissaten', 'kissaten'], ['tea-room', 'tearoom'], ['third-wave', 'espresso'], ['coffee-and-donuts', 'donuts'], ['Shave-Ice', 'icecream'], ['bakery', 'bakery']]) {
    for (let seed = 1; seed <= 20; seed++) { const k = I.venueOf({ recipe: 'cafe', region: 'us', look: 'farm', W: 7, D: 9, seed, venue: name }); if (k !== want) bad.push([name, seed, k]); }
  }
  check('a named kind is honored (an id, an alias) whatever the look', !bad.length, bad.slice(0, 6));
  // a building: room 10 (coffee and donuts) is the cafe's donut shop; a Japanese ice cream shop's
  // room 10 its parlor; a type's venue, a trade's 'cafe/kissaten'
  const bld = (resolved, use) => {
    const fp = [[0, 0], [9, 0], [9, 12], [0, 12]];
    const door = { x: 3, y: 0, z: 1.15, w: 1.0, h: 2.3, nx: 0, ny: -1, use };
    return I.fromBuilding({ id: 'b' + JSON.stringify(resolved).length + use, resolved: Object.assign({ footprint: fp, frontDir: [0, -1] }, resolved) }, [door, { x: 6.5, y: 0, z: 1.6, w: 3, h: 2, nx: 0, ny: -1, use }], 4);
  };
  const a = bld({}, 10.2), b = bld({ trade: 'icecream' }, 10.2), c = bld({ venue: 'espresso' }, 10.2), d = bld({ trade: 'cafe', venue: 'kissaten' }, 50.3), e = bld({ trade: 'cafe' }, 50.3);
  check("room 10 is a donut shop, a Japanese ice cream shop's its parlor, a type's venue wins, a trade's 'cafe/kissaten' is one; a plain cafe is rolled", a && a.room.recipe === 'cafe' && a.room.venue === 'donuts' && b && b.room.venue === 'icecream' && c && c.room.venue === 'espresso' && d && d.room.venue === 'kissaten' && e && !e.room.venue, [a && a.room.venue, b && b.room.venue, c && c.room.venue, d && d.room.venue, e && e.room.venue]);
  if (a) { const p = I.plan(a.room); check('a pinned donut shop in a building is laid out as one', p.room.venue === 'donuts' && p.pieces.some((q) => q.role === 'donut rack'), p.room.venue); }
}

// ---- the same seed, the same room -----------------------------------------------------------------
{
  const sig = (p) => p.room.venue + '|' + p.pieces.map((q) => `${q.family}:${q.role}:${q.x},${q.y},${q.a}`).join(';');
  const diff = [];
  for (const look of ['suburban', 'urban', 'colonial', 'jp-urban', 'jp-old', 'okinawa']) for (let seed = 1; seed <= 6; seed++) {
    const o = { recipe: 'cafe', region: JP_LOOKS.includes(look) ? 'jp' : 'us', look, W: 8, D: 11, H: 3.3, seed, door: { x: 3, w: 1 } };
    if (sig(I.plan(Object.assign({}, o))) !== sig(I.plan(Object.assign({}, o)))) diff.push([look, seed]);
  }
  check('the same seed gives the same kind and the same pieces', !diff.length, diff);
}

console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
