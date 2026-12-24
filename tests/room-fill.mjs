// Rooms that read as furnished: every recipe (js/interiors.js) across seeds and sizes, with no long
// run of bare front-room wall (I.bareWalls: nothing against or on it, glass and doorways aside) and
// the trade's expected pieces (a konbini's ATM, a bar's booths and games), and no layout problems.
//   node room-fill.mjs [--verbose]
import { boot, URL_ } from './harness.mjs';
const t = await boot('room-fill');
const { page, check } = t;
await page.goto(URL_ + 'furniture.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.MB && MB.interiors && MB.interiors.plan, { timeout: 60000 });
// (a small property of each trade too, and every other room under a low 2.8 m ceiling)
const SIZES = { shop: [[4.5, 7], [6, 10], [8, 14], [12, 16]], diner: [[6, 7], [8, 9], [10, 13], [12, 16]], cafe: [[5, 6], [7, 9], [9, 12], [11, 15]], konbini: [[5, 6], [9, 11], [10, 13], [13, 16]], bank: [[6, 7], [8, 10], [11, 14], [14, 18]], bar: [[6, 6], [8, 11], [11, 14], [13, 17]], cleaners: [[4.5, 6], [6, 8], [8, 11], [10, 13]], laundromat: [[5, 7], [7, 10], [9, 13], [11, 15]], izakaya: [[3, 7.5], [3.5, 8], [5, 10], [6, 11], [8, 11]], restaurant: [[6, 9], [8, 12], [10, 15], [12, 16]], salon: [[4.5, 9], [6.5, 12], [9, 14]], countershop: [[4, 7], [6, 9]], office: [[5, 9], [8, 12], [11, 15]], gaming: [[8, 12], [12, 16]], hall: [[8, 10], [12, 15]], civic: [[7, 10], [10, 14], [12, 16]], home: [[7, 9], [9, 11], [12, 10]] };
const res = await page.evaluate((SIZES) => {
  const I = MB.interiors, out = [];
  for (const [recipe, sizes] of Object.entries(SIZES)) for (const [W, D] of sizes) for (let seed = 1; seed <= 4; seed++) {
    const door = { x: W * (seed % 2 ? 0.3 : 0.7), w: 1.0 };
    const plan = I.plan({ recipe, seed, W, D, H: seed > 2 ? 2.8 : 3.3, door });
    const bare = I.bareWalls(plan), roles = plan.pieces.filter((p) => (p.zone || 0) === 0).map((p) => p.role || p.family);
    // (the customers' pieces the fill stood: none of them on the staff's floor behind a counter)
    const CUST = /^(jukebox|plant|sofa|armchair|brochures|bench|pinball|arcade game|dart machine|cigarette machine|freezer|trash station|retail shelves|drinks cooler|vending|change machine|retail rack|candy rack|manga rack|news rack|magazine rack|filler shelf)$/;
    const hit = (r, q) => Math.min(r[2], q[2]) - Math.max(r[0], q[0]) > 0.01 && Math.min(r[3], q[3]) - Math.max(r[1], q[1]) > 0.01;
    const behind = plan.pieces.filter((p) => !p.zone && CUST.test(p.role || '') && (plan.staff || []).some((q) => hit(p.rect, q))).map((p) => p.role);
    const seats = I.places ? I.places(plan) : plan.pieces.filter((p) => !p.zone).reduce((a, p) => a + p.seats.length, 0), area = plan.rooms[0].rect[2] * plan.rooms[0].rect[3] - I.insetRooms(plan).reduce((a, z) => a + (z.rect[2] - z.rect[0] + 0.12) * (z.rect[3] - z.rect[1] + 0.12), 0);
    const venue = plan.room.venue || null, vk = venue && I.VENUES ? I.VENUES[recipe][venue] : null, lacks = recipe === 'bar' && I.venueLacks ? I.venueLacks(plan) : [];
    out.push({ recipe, venue, perSeat: vk && vk.place ? 11 : vk ? vk.perSeat : 3.2, lacks, W, D, seed, pieces: roles.length, worst: bare[0] || null, bare: bare.filter((b) => b.len >= 1.5), probs: I.problems(plan), roles, behind, seats, area, open: plan.openLeft || [0, 0, 0], openBack: Object.values(plan.openBack || {}).map((o) => o[2]) });
  }
  return out;
}, SIZES);
const verbose = process.argv.includes('--verbose');
for (const r of res) if (verbose || (r.worst && r.worst.len > 2.5)) console.log(`${r.recipe} ${r.W}x${r.D} s${r.seed}: ${r.pieces} pieces, bare ${r.bare.map((b) => `${b.wall} ${b.a}-${b.b} (${b.len})`).join(', ') || 'none'}`);
const by = (k) => res.filter((r) => r.recipe === k);
for (const k of Object.keys(SIZES)) console.log(k.padEnd(11), 'worst bare run', Math.max(...by(k).map((r) => (r.worst ? r.worst.len : 0))).toFixed(2), 'm; pieces', Math.min(...by(k).map((r) => r.pieces)), '-', Math.max(...by(k).map((r) => r.pieces)));
check('no layout problems', res.every((r) => !r.probs.length), res.filter((r) => r.probs.length).slice(0, 6).map((r) => [r.recipe, r.W, r.D, r.seed, r.probs.slice(0, 3)]));
check('no front-room wall bare for more than 2.5 m', res.every((r) => !r.worst || r.worst.len <= 2.5), res.filter((r) => r.worst && r.worst.len > 2.5).map((r) => [r.recipe, r.W, r.D, r.seed, r.worst.wall, r.worst.len]));
check('every konbini has its ATM, a wide one its service terminal too', by('konbini').every((r) => r.roles.includes('ATM') && (r.W < 7 || r.roles.includes('terminal'))), by('konbini').map((r) => [r.W, r.D, r.seed, r.roles.includes('ATM'), r.roles.includes('terminal')]));
// (a bar's kind, js/interiors.js I.VENUES: its seating (booths, a lounge's sofa groups, a beer hall's
// long tables) in a big one, and something to play when the kind has games: I.venueLacks)
check("every bar has its kind's seating along a wall (a big one) and something to play (its kind's)", by('bar').every((r) => !r.lacks.length), by('bar').filter((r) => r.lacks.length).map((r) => [r.venue, r.W, r.D, r.seed, r.lacks.join(','), [...new Set(r.roles)].join(',')]));
// (INTERIORS_GUIDE.md 1.7c: past the floor kept for doors, queues and the staff, no open patch a
// real place would use; a building lobby's and a salon's working floor a little more)
const OPEN_OK = { hall: 4.8, salon: 4.2 };
check('no front room left with open floor past its allowance (3.8 m square), no stock room past 3 m', res.every((r) => r.open[2] <= (OPEN_OK[r.recipe] || 3.8) && r.openBack.every((s) => s <= 3.0)), res.filter((r) => r.open[2] > (OPEN_OK[r.recipe] || 3.8) || r.openBack.some((s) => s > 3.0)).map((r) => [r.recipe, r.venue, r.W, r.D, r.seed, r.open, r.openBack]));
check("no customer's piece stood behind a counter", res.every((r) => !r.behind.length), res.filter((r) => r.behind.length).map((r) => [r.recipe, r.W, r.D, r.seed, r.behind]));
// (a bar seats a person for every 2 square metres of its front room, or near it)
// (less the pool table's floor, its cue room round it: 25 sq m)
// (a small one, its bar and aisles taking most of it, a seat for every 4.5 sq m)
// (a kind's own density: a lounge's 4 sq m a seat, a tachinomi's standing places)
check("a bar is seated like a bar: a seat (a standing place) for every 3.2 sq m of its front room, its kind's", by('bar').every((r) => r.seats >= (r.area - (r.roles.includes('pool table') ? 25 : 0)) / (r.area < 50 ? Math.max(4.5, r.perSeat) : r.perSeat)), by('bar').filter((r) => r.seats < (r.area - (r.roles.includes('pool table') ? 25 : 0)) / (r.area < 50 ? Math.max(4.5, r.perSeat) : r.perSeat)).map((r) => [r.venue, r.W, r.D, r.seed, r.seats, Math.round(r.area), r.roles.includes('pool table')]));
await t.done();
