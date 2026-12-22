// The restaurant (INTERIORS_GUIDE.md 3; js/interiors.js RECIPES.restaurant and its kinds,
// I.VENUES.restaurant): a vm test over real building sizes, ceilings and seeds. Checks:
// - the odds per look: no shokudo in the US, no Mexican in Tokyo, Okinawa's taco rice a counter only,
//   each kind most common where it leans;
// - every kind, US and Japan where it is found, lays out clean (I.problems) with what it must have
//   (I.restaurantLacks), its seat density at real values, its kitchen 25-45% of the floor when it has
//   one behind (the guide's 30-40% full-service share, its least depth in a shallow room);
// - the kinds differ: each kind's own pieces, and none of another's;
// - the room numbers and the trades pin their kind (I.fromBuilding);
// - the same room twice is the same.
//   node restaurants.mjs [--rolls 200] [--verbose]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const args = process.argv.slice(2), verbose = args.includes('--verbose');
const ROLLS = +(args.includes('--rolls') ? args[args.indexOf('--rolls') + 1] : 200);
const ONLY = args.includes('--kind') ? args[args.indexOf('--kind') + 1] : null;
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors, F = ctx.MB.furnish;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };
const KINDS = Object.keys(I.VENUES.restaurant);

// ---- the odds per look ----------------------------------------------------------------------------
{
  const tally = {};
  for (const look of I.LOOKS) {
    const jp = ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'].includes(look), t = (tally[look] = {});
    for (let seed = 1; seed <= 400; seed++) {
      const k = I.venueOf({ recipe: 'restaurant', look, region: jp ? 'jp' : 'us', W: 10, D: 14, H: 3.2, seed });
      t[k] = (t[k] || 0) + 1;
    }
  }
  const us = I.LOOKS.filter((l) => !['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'].includes(l));
  check('no shokudo in a US look', us.every((l) => !tally[l].shokudo), us.filter((l) => tally[l].shokudo));
  check('no soba shop in a US look, no plate lunch outside the tropics', us.every((l) => !tally[l].soba) && I.LOOKS.every((l) => l === 'tropical' || !tally[l].platelunch), I.LOOKS.filter((l) => tally[l].soba && us.includes(l) || (l !== 'tropical' && tally[l].platelunch)));
  check('no barbecue joint, Italian or buffet in the old towns', ['jp-old', 'jp-snow', 'onsen'].every((l) => !tally[l].bbq && !tally[l].italian && !tally[l].buffet));
  check('no Mexican in Tokyo or the old towns', ['jp-urban', 'jp-old', 'jp-snow', 'onsen'].every((l) => !tally[l].mexican));
  check('a shokudo in every Japanese look', ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'].every((l) => tally[l].shokudo > 40));
  const top = (k) => Object.keys(tally).sort((a, b) => (tally[b][k] || 0) - (tally[a][k] || 0))[0];
  check('each kind most common where it leans', top('family') === 'farm' && ['nautical', 'gulf'].includes(top('seafood')) && top('mexican') === 'southwest' && ['lodge', 'vegas'].includes(top('steakhouse')) && top('bistro') === 'urban' && top('pizzeria') === 'vintage', KINDS.map((k) => k + ':' + top(k)));
  check('the phase-3 kinds most common where they lean', top('italian') === 'vintage' && top('buffet') === 'vegas' && top('bbq') === 'southwest' && top('platelunch') === 'tropical' && top('fastfood') === 'suburban' && ['jp-old', 'onsen', 'jp-snow'].includes(top('soba')) && top('yakiniku') === 'jp-urban' && top('gyudon') === 'jp-urban' && top('kaiten') === 'jp-urban', ['italian', 'buffet', 'bbq', 'platelunch', 'fastfood', 'soba', 'yakiniku', 'gyudon', 'kaiten'].map((k) => k + ':' + top(k)));
  if (verbose) for (const l in tally) console.log('  ', l, JSON.stringify(tally[l]));
  // (a small room never rolls a kind too big for it)
  let big = 0;
  for (let seed = 1; seed <= 200; seed++) { const k = I.venueOf({ recipe: 'restaurant', look: 'lodge', W: 6, D: 8, H: 3.2, seed }); if ((I.VENUES.restaurant[k].minArea || 0) > 48) big++; }
  check('a 6 x 8 room rolls no kind needing more floor', !big, big);
}

// ---- the layouts ----------------------------------------------------------------------------------
// (US: a strip unit, a corner restaurant, a pad building, a big box's; Japan: a shop row's, a
// station front's, a roadside famires)
const US = [[6, 9], [7, 11], [8, 12], [9, 14], [10, 15], [12, 16], [14, 18], [16, 18], [18, 14]];
const JPS = [[4.5, 8], [5, 9], [6, 10], [7, 12], [9, 13], [12, 16]];
const WHERE = { takeout: ['us'], family: ['us', 'jp'], pizzeria: ['us'], steakhouse: ['us', 'okinawa'], seafood: ['us'], mexican: ['us', 'okinawa'], bistro: ['us', 'jp'], shokudo: ['jp'], sushi: ['us', 'jp'], italian: ['us'], buffet: ['us'], bbq: ['us'], platelunch: ['us'], fastfood: ['us', 'jp'], soba: ['jp', 'okinawa'], yakiniku: ['jp', 'us'], gyudon: ['jp'], ramen: ['jp'], kaiten: ['jp', 'us'] };
const LOOK_US = { takeout: 'urban', family: 'suburban', pizzeria: 'vintage', steakhouse: 'lodge', seafood: 'nautical', mexican: 'southwest', bistro: 'urban', sushi: 'urban', italian: 'vintage', buffet: 'vegas', bbq: 'southwest', platelunch: 'tropical', fastfood: 'suburban', yakiniku: 'urban', kaiten: 'socal' };
// (each kind's own pieces, and the pieces only another kind has; a kind's layouts, I.VENUES layouts,
// may add a banquette or booths: a family restaurant's wall of booths, a bistro's booths)
const OWN = { ramen: ['counter', 'counter stool'], takeout: ['order counter', 'menu board', 'register'], family: ['host stand'], pizzeria: ['order counter', 'deck oven'], steakhouse: ['host stand'], seafood: ['raw bar'], mexican: ['salsa bar'], bistro: [], shokudo: ['counter'], sushi: ['sushi counter', 'neta case'],
  italian: ['host stand', 'booth'], buffet: ['steam table', 'drink station'], bbq: ['order counter', 'smoker'], platelunch: ['order counter', 'menu board'], fastfood: ['order counter', 'drink fountain', 'tray return'], soba: ['counter'], yakiniku: ['grill hood'], gyudon: ['counter', 'counter stool'], kaiten: ['sushi lane'] };
// (the phase-3 pieces never in the older kinds: the conveyor lane, the steam table, the smoker, the grill hood)
const NEW = ['sushi lane', 'steam table', 'smoker', 'grill hood'];
const NOT = { ramen: ['host stand', 'raw bar', 'neta case', 'deck oven', 'sushi lane', 'steam table', 'smoker', 'grill hood', 'order counter'], takeout: ['host stand', 'booth', 'raw bar', 'neta case', 'deck oven', 'sushi lane', 'steam table', 'smoker', 'grill hood', 'tray return'], family: ['raw bar', 'neta case', 'deck oven', 'sample case', ...NEW], pizzeria: ['host stand', 'raw bar', 'neta case', ...NEW], steakhouse: ['raw bar', 'neta case', 'deck oven', 'sample case', ...NEW], seafood: ['neta case', 'deck oven', ...NEW], mexican: ['raw bar', 'neta case', 'deck oven', ...NEW], bistro: ['raw bar', 'neta case', 'deck oven', ...NEW], shokudo: ['host stand', 'raw bar', 'neta case', 'deck oven', ...NEW], sushi: ['raw bar', 'deck oven', 'host stand', ...NEW],
  italian: ['raw bar', 'neta case', 'deck oven', 'sample case', 'order counter', 'steam table', 'sushi lane', 'smoker', 'grill hood'], buffet: ['raw bar', 'neta case', 'deck oven', 'order counter', 'sushi lane', 'smoker', 'grill hood'], bbq: ['host stand', 'neta case', 'steam table', 'sushi lane', 'grill hood'], platelunch: ['host stand', 'neta case', 'steam table', 'smoker', 'sushi lane', 'grill hood'], fastfood: ['host stand', 'raw bar', 'neta case', 'steam table', 'smoker', 'sushi lane', 'grill hood'],
  soba: ['host stand', 'raw bar', 'neta case', 'deck oven', 'sushi lane', 'steam table', 'grill hood'], yakiniku: ['raw bar', 'neta case', 'deck oven', 'sushi lane', 'steam table', 'smoker', 'order counter'], gyudon: ['host stand', 'booth', 'raw bar', 'neta case', 'sushi lane', 'grill hood', 'steam table'], kaiten: ['raw bar', 'deck oven', 'host stand', 'steam table', 'smoker', 'grill hood', 'order counter'] };
// (a kind's distinct layout, checked at every size it lays out at: a buffet's steam tables stand on the
// floor once it is 8 m wide; gyudon's U (two arms of counter) once 6.2 m wide; kaiten's lane runs down
// the floor; yakiniku's every grill table under a hood when its ceiling allows)
const SHAPE = {
  // (a takeout shop: a lobby before the counter, the kitchen behind most of the floor; no dining tables)
  takeout: (p) => !p.pieces.some((q) => q.spec && q.spec.family === 'table' && !q.zone) && (p.rooms.length < 2 || p.rooms[0].rect[3] <= 6.01),
  buffet: (p, W) => W < 8 || (p.scheme === 'banquette' && W < 10) || p.pieces.some((q) => q.role === 'steam table' && q.rect[0] > 1.5 && q.rect[2] < W - 1.5),
  gyudon: (p, W) => W < 6.2 || p.scheme === 'straight' || p.pieces.filter((q) => q.role === 'counter' && q.rect[3] - q.rect[1] > q.rect[2] - q.rect[0]).length >= 2,
  kaiten: (p) => p.pieces.some((q) => q.role === 'sushi lane'),
  yakiniku: (p, W, H) => H < 2.75 || p.pieces.filter((q) => q.spec && q.spec.family === 'table' && q.spec.top === 'grill').length <= p.pieces.filter((q) => q.role === 'grill hood').length,
};
const sig = (p) => JSON.stringify(p.pieces.map((q) => [q.family, q.role, +q.x.toFixed(4), +q.y.toFixed(4), +q.a.toFixed(4), +q.z0.toFixed(4)]));
const stats = {};
const bad = { probs: [], lacks: [], density: [], kitchen: [], own: [], det: [], shape: [] };
let n = 0;
for (const kind of KINDS) {
  if (ONLY && kind !== ONLY) continue;
  const st = (stats[kind] = { n: 0, seats: 0, area: 0, perSeat: [], back: 0, share: [], schemes: {}, wc: 0 });
  for (const where of WHERE[kind]) {
    const jp = where !== 'us', sizes = jp ? JPS : US, look = where === 'okinawa' ? 'okinawa' : jp ? 'jp-urban' : LOOK_US[kind];
    const per = Math.max(1, Math.round(ROLLS / sizes.length / WHERE[kind].length));
    for (const [W, D] of sizes) for (let k = 0; k < per; k++) {
      const seed = 1 + k * 7919 + W * 31 + D, H = [2.9, 3.2, 3.6, 4.0][k % 4];
      const room = { recipe: 'restaurant', venue: kind, region: jp ? 'jp' : 'us', look, W, D, H, seed, door: { x: W * [0.3, 0.5, 0.7, 0.2][k % 4], w: k % 2 ? 1.8 : 0.95 } };
      let p;
      try { p = I.plan(Object.assign({}, room)); } catch (e) { bad.probs.push(`${kind} ${where} ${W}x${D} s${seed}: THROWS ${e.message}`); continue; }
      n++; st.n++;
      const tag = `${kind} ${where} ${W}x${D} H${H} s${seed} ${p.scheme || ''}`;
      st.schemes[p.scheme] = (st.schemes[p.scheme] || 0) + 1;
      const probs = I.problems(p);
      if (probs.length) bad.probs.push(`${tag}: ${probs.slice(0, 3).join('; ')}`);
      const lacks = I.restaurantLacks(p);
      if (lacks.length) bad.lacks.push(`${tag}: ${lacks.join(', ')}`);
      const front = p.pieces.filter((q) => !q.zone), roles = new Set(front.map((q) => q.role));
      // (the waiting nook, its bench and the floor its partition closes off, isn't dining floor)
      const nk = front.filter((q) => q.group === 'partition' && q.rect[3] < 2.6), nookA = front.some((q) => q.group === 'wait') && nk.length ? (Math.max(...nk.map((q) => q.rect[2])) - Math.min(...nk.map((q) => q.rect[0]))) * Math.max(...nk.map((q) => q.rect[3])) : 0;
      const Df = p.rooms[0].rect[3], area = W * Df - nookA, seats = front.reduce((s, q) => s + (q.group === 'wait' ? 0 : q.seats.length), 0);
      st.seats += seats; st.area += area;
      const ps = area / Math.max(1, seats);
      st.perSeat.push(ps);
      // (the dining room's sq m a seat: full service 1.1-1.7 of dining floor, our front room with its
      // aisles, host and waiting 1.0-3.2; a small room's own minimums give it more)
      // (a small room carries the same host stand, stations and aisles over fewer tables: its ceiling
      // rises below 100 sq m, and one under 60 is not held to it; a tablecloth room's 0.8 m over)
      // (and 0.25 for a place that rolled bulky chairs, a column of four-tops lost to them: the kinds'
      // average seats unchanged, VENUE_FIXTURES_PLAN.md 6)
      const cap = 3.65 + Math.max(0, 100 - area) * 0.05 + (kind === 'steakhouse' || kind === 'bistro' ? 0.8 : 0);
      if (kind !== 'takeout' && area >= 60 && (ps < 0.9 || ps > cap)) bad.density.push(`${tag}: ${ps.toFixed(2)} sq m a seat (${seats} in ${area.toFixed(0)})`);
      if (p.rooms.some((q) => q.kind === 'restroom')) st.wc++;
      const kr = p.rooms.find((q) => q.kind === 'kitchen');
      if (kr && p.rooms.length > 1 && !p.rooms.slice(1).some((q) => q.rect[1] < Df - 0.01)) {
        st.back++;
        const share = (D - Df) / D;
        st.share.push(share);
        if (kind !== 'takeout' && (share < 0.25 || share > 0.45)) bad.kitchen.push(`${tag}: back of house ${(100 * share).toFixed(0)}%`);
      }
      if (area >= 60) {
        const miss = (kind === 'mexican' && jp ? ['order counter'] : OWN[kind]).filter((q) => !roles.has(q) && !(q === 'host stand' && W < 6)), extra = NOT[kind].filter((q) => roles.has(q));
        if (kind === 'mexican' && p.scheme === 'booths') { const i = miss.indexOf('order counter'); if (i >= 0) miss.splice(i, 1); }
        if (miss.length || extra.length) bad.own.push(`${tag}: missing ${miss.join(',') || '-'}, has ${extra.join(',') || '-'}`);
      }
      if (SHAPE[kind] && !SHAPE[kind](p, W, H)) bad.shape.push(tag);
      if (k < 2 && sig(I.plan(Object.assign({}, room))) !== sig(p)) bad.det.push(tag);
    }
  }
}
const show = (name, list) => { check(name, !list.length, list.length ? `${list.length}: ${list.slice(0, verbose ? 40 : 6).join(' | ')}` : undefined); };
console.log(`  ${n} rooms`);
for (const k in stats) {
  const s = stats[k], sh = s.share.length ? s.share.reduce((a, b) => a + b, 0) / s.share.length : 0;
  console.log(`  ${k.padEnd(10)} n ${s.n}  sq m a seat ${(s.area / Math.max(1, s.seats)).toFixed(2)}  kitchen behind ${s.back} (mean ${(100 * sh).toFixed(0)}%)  restroom ${s.wc}  schemes ${JSON.stringify(s.schemes)}`);
}
show('every room lays out clean', bad.probs);
show('every room has what its kind must', bad.lacks);
show('seat density at real values', bad.density);
show('the kitchen behind 25-45% of the floor', bad.kitchen);
show("each kind's own pieces, none of another's", bad.own);
show('the same room twice is the same', bad.det);
show("each phase-3 kind's own layout (buffet islands, gyudon U, kaiten lane, a hood over every grill)", bad.shape);
{
  const seats = (k) => stats[k] ? stats[k].area / Math.max(1, stats[k].seats) : 0;
  if (!ONLY) check('a steakhouse seats looser than a bistro, a shokudo tighter than a steakhouse', seats('steakhouse') > seats('bistro') && seats('shokudo') < seats('steakhouse'), KINDS.map((k) => k + ' ' + seats(k).toFixed(2)));
}

// ---- Okinawa's taco rice, the taqueria's two schemes ------------------------------------------------
if (!ONLY) {
  let booth = 0, both = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const o = I.plan({ recipe: 'restaurant', venue: 'mexican', region: 'jp', look: 'okinawa', W: 8, D: 12, H: 3.2, seed, door: { x: 3, w: 0.95 } });
    if (o.scheme === 'booths') booth++;
    both.add(I.plan({ recipe: 'restaurant', venue: 'mexican', look: 'southwest', W: 10, D: 14, H: 3.2, seed, door: { x: 3, w: 0.95 } }).scheme);
  }
  check("Okinawa's taco rice is a counter", !booth, booth);
  check('a US taqueria is a counter or seated booths', both.has('counter') && both.has('booths'), [...both]);
}

// ---- pins: the room numbers and the trades -------------------------------------------------------
if (!ONLY) {
  const bld = (use, trade, jp) => {
    ctx.MB.buildings = jp ? { biome: () => ({ id: 'tky-residential' }), biomeAt: () => 0, leftHandPack: () => true } : undefined;
    const b = { id: 'r' + use + (trade || ''), resolved: { footprint: [[0, 0], [10, 0], [10, 14], [0, 14]], frontDir: [0, -1], trade } };
    const at = I.fromBuilding(b, [{ x: 5, y: 0, z: 1.2, w: 1.8, h: 2.4, nx: 0, ny: -1, use }], 3.6);
    return at && at.room;
  };
  const pin = (use, trade, jp) => { const r = bld(use, trade, jp); return r ? `${r.recipe}:${r.venue || '-'}` : 'none'; };
  const got = { 12: pin(12), 44: pin(44), 46: pin(46), 21: pin(21, null, true), '7 steak': pin(7, 'restaurant/steakhouse'), '7 sushi': pin(7, 'sushi'), '21 soba': pin(21, 'soba', true), '21 udon': pin(21, 'udon', true), '7 trattoria': pin(7, 'trattoria'), '7 kaiten': pin(7, 'kaiten-sushi', true), '7 bbq': pin(7, 'barbecue'), 6: pin(6), 11: pin(11), 7: pin(7) };
  check('room numbers pin their kind', got[12] === 'restaurant:pizzeria' && got[44] === 'restaurant:mexican' && got[46] === 'restaurant:seafood' && got[21] === 'restaurant:shokudo' && got[7] === 'restaurant:-', got);
  check('a trade names its kind before the room number', got['7 steak'] === 'restaurant:steakhouse' && got['7 sushi'] === 'restaurant:sushi' && got['21 soba'] === 'restaurant:soba' && got['21 udon'] === 'restaurant:soba' && got['7 trattoria'] === 'restaurant:italian' && got['7 kaiten'] === 'restaurant:kaiten' && got['7 bbq'] === 'restaurant:bbq', got);
  check('the fast-food building (6) is a fast-food restaurant', got[6] === 'restaurant:fastfood', got[6]);
  check('the diner (11) stays its own recipe', got[11].startsWith('diner'), got[11]);
  const r7 = bld(7, null, true);
  check('a Japanese dining room (7) rolls a kind of Japan', r7 && ['family', 'shokudo', 'sushi', 'steakhouse', 'bistro', 'pizzeria', 'seafood', 'italian', 'buffet', 'fastfood', 'soba', 'yakiniku', 'gyudon', 'kaiten'].includes(I.plan(r7).room.venue), r7 && I.plan(r7).room.venue);
  ctx.MB.buildings = undefined;
}

console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
