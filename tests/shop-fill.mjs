// Shop walls merchandised (INTERIORS_GUIDE.md 4, "Filling the sales floor"): a vm test, no browser.
// Konbini (Japan) and US convenience stores (RECIPES.konbini), dry cleaners and laundromats over
// sizes, seeds and door positions:
// - no layout problems (I.problems);
// - no run of customer-side wall over 0.6 m with nothing standing right against it (I.bareWalls at
//   0.3 m reach), the staff's floor behind the counter and the ways to the doors (1.3 m round each
//   door) aside, a 5 m konbini too; a laundromat's walls the same to within 0.8 m; a cleaner's staff
//   walls (the way round its counter aside) to within 1.3 m;
// - the front glass on the far side of the door (and of the queue before the counter) is
//   merchandised to within 0.6 m (the magazine wall, the copier and ATM), and the magazine racks
//   fill their run: no gap over 0.6 m at either end; every konbini, a 5 m one too, has its magazine
//   run along the glass (the ATM to the side wall when the glass is too short for both);
// - Japan's fill uses manga racks, the US's newspapers; every konbini has its candy rack by the
//   register (the counter long enough);
// - a cleaner has its counter and register, the tag station, the conveyor of bagged orders (rooms
//   4.5 m wide or more), the finished-order racks, the pressing line (in its pressing room, or
//   behind the counter when it has none) and the bagger (most rooms);
// - no loose filler (a plant, the bins, a gumball machine, a fan, a water cooler) in a dead
//   corner: each by the front door (3 m) or the register (1.6 m from the counter).
//   node shop-fill.mjs [--verbose]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const verbose = process.argv.includes('--verbose');
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };

// the bare runs of customer-side wall: I.bareWalls at 0.3 m, less the staff's floor and the ways to
// the doors
const salesBare = (plan) => {
  const Z = plan.rooms[0].rect, out = [];
  const pt = (wall, u) => ({ front: [u, Z[1]], back: [u, Z[3]], left: [Z[0], u], right: [Z[2], u] })[wall];
  const staff = (plan.staff || []);
  for (const r of I.bareWalls(plan, 0.3)) {
    let run = 0, best = 0;
    for (let u = r.a + 0.025; u < r.b; u += 0.05) {
      const [x, y] = pt(r.wall, u);
      const nearDoor = plan.doors.some((d) => d.at && Math.hypot(d.at[0] - x, d.at[1] - y) < 1.3 + d.w / 2);
      const inStaff = staff.some((q) => x >= q[0] - 0.6 && x <= q[2] + 0.6 && y >= q[1] - 0.65 && y <= q[3] + 0.05);
      if (nearDoor || inStaff) { run = 0; continue; }
      run += 0.05; best = Math.max(best, run);
    }
    if (best > 0.001) out.push({ wall: r.wall, a: r.a, b: r.b, len: +best.toFixed(2) });
  }
  return out.sort((p, q) => q.len - p.len);
};

// the staff's walls (a cleaner's): bare runs on the staff's floor, the ways to the doors and the
// way round the counter's end (the pass, 1 m on past the counter's back) aside
const staffBare = (plan) => {
  const Z = plan.rooms[0].rect, pt = (wall, u) => ({ front: [u, Z[1]], back: [u, Z[3]], left: [Z[0], u], right: [Z[2], u] })[wall];
  const ct = plan.pieces.filter((p) => !p.zone && p.role === 'counter'), cy1 = Math.max(...ct.map((p) => p.rect[3]));
  let best = 0;
  for (const r of I.bareWalls(plan, 0.3)) {
    let run = 0;
    for (let u = r.a + 0.025; u < r.b; u += 0.05) {
      const [x, y] = pt(r.wall, u);
      const staff = (plan.staff || []).some((q) => x >= q[0] - 0.05 && x <= q[2] + 0.05 && y >= q[1] - 0.05 && y <= q[3] + 0.05);
      if (!staff || y < cy1 + 1.0 || plan.doors.some((d) => d.at && Math.hypot(d.at[0] - x, d.at[1] - y) < 1.3 + d.w / 2)) { run = 0; continue; }
      run += 0.05; best = Math.max(best, run);
    }
  }
  return +best.toFixed(2);
};

const rows = [];
const SIZES = { konbini: [[5, 6], [5, 10], [6.5, 8], [8, 12], [9, 11], [10, 13], [13, 16]], cleaners: [[4.5, 6], [6, 8], [8, 11], [10, 13]], laundromat: [[5, 7], [7, 10], [9, 13], [11, 15]], shop: [[4.5, 7], [6, 9], [7, 14], [10, 12], [12, 16]] };
for (const [recipe, sizes] of Object.entries(SIZES)) for (const region of recipe === 'konbini' ? ['jp', 'us'] : ['us', 'jp']) for (const [W, D] of sizes) for (let seed = 1; seed <= 4; seed++) {
  const door = { x: +(W * (seed % 2 ? 0.3 : 0.7)).toFixed(2), w: 1.0 };
  const plan = I.plan({ recipe, region, seed, W, D, H: seed > 2 ? 2.8 : 3.2, door });
  const front = plan.pieces.filter((p) => !p.zone), roles = front.map((p) => p.role || p.family);
  const kinds = plan.pieces.map((p) => (p.family === 'pressing' || p.family === 'laundry' ? p.spec && p.spec.kind : null)).filter(Boolean);
  const dead = front.filter((p) => I.SHOP_FILLERS.test(p.role || '') && !I.nearSpot(plan, p, 'door|counter')).map((p) => p.role);
  const bare = salesBare(plan);
  // the front glass on the far side of the door: covered by pieces standing at it
  let glassGap = 0, magGap = 0;
  if (recipe === 'konbini') {
    const d = plan.doors[0], right = d.x < W / 2, ct = front.find((p) => p.role === 'counter'), a = right ? Math.max(d.x + d.w / 2 + 0.5, ct.rect[2] + 1.2) : 0, b = right ? W : Math.min(d.x - d.w / 2 - 0.5, ct.rect[0] - 1.2);
    const at = front.filter((p) => !p.flat && !p.on && p.rect[1] < 0.3 && p.z0 < 1.0 && p.z1 > 0.5).map((p) => [p.rect[0], p.rect[2]]);
    let run = 0;
    for (let u = a + 0.025; u < b; u += 0.05) { if (at.some(([x0, x1]) => u >= x0 && u <= x1)) run = 0; else { run += 0.05; glassGap = Math.max(glassGap, run); } }
    // each magazine rack's ends: the gap to the next thing along the glass (or the door's way, a wall)
    for (const m of front.filter((p) => p.role === 'magazines')) {
      const others = at.filter(([x0, x1]) => !(x0 === m.rect[0] && x1 === m.rect[2]));
      const lo = Math.max(a, ...others.filter(([, x1]) => x1 <= m.rect[0] + 0.01).map(([, x1]) => x1)), hi = Math.min(b, ...others.filter(([x0]) => x0 >= m.rect[2] - 0.01).map(([x0]) => x0));
      magGap = Math.max(magGap, m.rect[0] - lo, hi - m.rect[2]);
    }
  }
  rows.push({ recipe, region, W, D, seed, probs: I.problems(plan).filter((t) => !/exit sign/.test(t)), bare, worst: bare[0] ? bare[0].len : 0, glassGap: +glassGap.toFixed(2), magGap: +magGap.toFixed(2), roles, kinds, dead, staffWorst: recipe === 'cleaners' ? staffBare(plan) : 0, cLen: front.filter((p) => p.role === 'counter').reduce((s, p) => s + Math.max(p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]), 0) });
}
for (const r of rows) if (verbose || r.worst > 0.6 || r.glassGap > 0.6) console.log(`${r.recipe} ${r.region} ${r.W}x${r.D} s${r.seed}: bare ${r.bare.slice(0, 3).map((b) => `${b.wall} ${b.a}-${b.b} (${b.len})`).join(', ') || 'none'}; glass gap ${r.glassGap}, magazine end gap ${r.magGap}${r.recipe === 'cleaners' ? ', staff walls ' + r.staffWorst : ''}`);
const K = rows.filter((r) => r.recipe === 'konbini');
for (const k of ['konbini', 'cleaners', 'laundromat']) console.log(k.padEnd(10), 'worst bare customer-side run', Math.max(...rows.filter((r) => r.recipe === k).map((r) => r.worst)).toFixed(2), 'm');
console.log('cleaners   worst bare staff-side run', Math.max(...rows.filter((r) => r.recipe === 'cleaners').map((r) => r.staffWorst)).toFixed(2), 'm');
check('no layout problems', rows.every((r) => !r.probs.length), rows.filter((r) => r.probs.length).slice(0, 6).map((r) => [r.recipe, r.region, r.W, r.D, r.seed, r.probs.slice(0, 3)]));
check('no customer-side konbini wall bare for more than 0.6 m (5 m wide ones too)', K.every((r) => r.worst <= 0.6), K.filter((r) => r.worst > 0.6).map((r) => [r.region, r.W, r.D, r.seed, r.bare[0]]));
check('the front glass past the door merchandised to within 0.6 m', K.every((r) => r.glassGap <= 0.6), K.filter((r) => r.glassGap > 0.6).map((r) => [r.region, r.W, r.D, r.seed, r.glassGap]));
check('the magazine racks fill their run (no gap over 0.6 m at either end)', K.every((r) => r.magGap <= 0.6), K.filter((r) => r.magGap > 0.6).map((r) => [r.region, r.W, r.D, r.seed, r.magGap]));
check('every konbini has its magazine run along the glass (a 5 m one too: its ATM to the side wall)', K.every((r) => r.roles.includes('magazines') && r.roles.includes('ATM')), K.filter((r) => !r.roles.includes('magazines') || !r.roles.includes('ATM')).map((r) => [r.region, r.W, r.D, r.seed]));
check('a candy rack by the register (a counter 2 m long)', K.every((r) => r.cLen < 2.0 || r.roles.includes('candy rack')), K.filter((r) => r.cLen >= 2.0 && !r.roles.includes('candy rack')).map((r) => [r.region, r.W, r.D, r.seed]));
check("Japan's fill has manga racks, the US's no manga (newspapers instead)", K.some((r) => r.region === 'jp' && r.roles.includes('manga rack')) && K.every((r) => r.region === 'jp' || !r.roles.includes('manga rack')) && K.some((r) => r.region === 'us' && r.roles.includes('news rack')), null);
const C = rows.filter((r) => r.recipe === 'cleaners'), U = rows.filter((r) => r.recipe === 'laundromat');
check("a cleaner's customer side gets its retail rack (most rooms)", C.filter((r) => r.roles.includes('retail rack')).length >= C.length / 2, C.filter((r) => !r.roles.includes('retail rack')).map((r) => [r.region, r.W, r.D, r.seed]));
check("no customer-side cleaner's wall bare for more than 0.6 m", C.every((r) => r.worst <= 0.6), C.filter((r) => r.worst > 0.6).map((r) => [r.region, r.W, r.D, r.seed, r.bare[0]]));
check("no cleaner's staff wall bare for more than 1.3 m (the way round its counter aside)", C.every((r) => r.staffWorst <= 1.3), C.filter((r) => r.staffWorst > 1.3).map((r) => [r.region, r.W, r.D, r.seed, r.staffWorst]));
check('every cleaner has its counter, register and tag station', C.every((r) => ['counter', 'register', 'tag station'].every((k) => r.roles.includes(k))), C.filter((r) => !['counter', 'register', 'tag station'].every((k) => r.roles.includes(k))).map((r) => [r.region, r.W, r.D, r.seed, ['counter', 'register', 'tag station'].filter((k) => !r.roles.includes(k))]));
// (a small shop's side walls behind the counter are the staff's ways round the conveyor, to the
// back rooms: there the conveyor holds the finished orders)
check('finished-order racks: every cleaner 8 m wide or more, most smaller ones', C.every((r) => r.W < 8 || r.roles.includes('order rack')) && C.filter((r) => r.roles.includes('order rack')).length >= C.length * 0.7, C.filter((r) => !r.roles.includes('order rack')).map((r) => [r.region, r.W, r.D, r.seed]));
check('every cleaner has its conveyor of bagged orders and a press', C.every((r) => r.kinds.includes('conveyor') && r.kinds.includes('press')), C.filter((r) => !r.kinds.includes('conveyor') || !r.kinds.includes('press')).map((r) => [r.region, r.W, r.D, r.seed]));
check('a spotting board and a bagger: every cleaner 8 m wide or more, most smaller ones (a 4.5 m shop with no back room has room for its press only)', C.every((r) => r.W < 8 || (r.kinds.includes('spotter') && r.kinds.includes('bagger'))) && C.filter((r) => r.kinds.includes('spotter') && r.kinds.includes('bagger')).length >= C.length * 0.6, C.filter((r) => !r.kinds.includes('spotter') || !r.kinds.includes('bagger')).map((r) => [r.region, r.W, r.D, r.seed]));
check("no laundromat wall bare for more than 0.8 m", U.every((r) => r.worst <= 0.8), U.filter((r) => r.worst > 0.8).map((r) => [r.region, r.W, r.D, r.seed, r.bare[0]]));
check('no loose filler in a dead corner (each by the door or the register)', rows.every((r) => !r.dead.length), rows.filter((r) => r.dead.length).map((r) => [r.recipe, r.region, r.W, r.D, r.seed, r.dead]));
// (the same seed, the same pieces)
const a = I.plan({ recipe: 'konbini', region: 'jp', seed: 3, W: 8, D: 12, H: 3.2, door: { x: 2.4, w: 1 } }), b = I.plan({ recipe: 'konbini', region: 'jp', seed: 3, W: 8, D: 12, H: 3.2, door: { x: 2.4, w: 1 } });
check('the same seed lays out the same konbini', JSON.stringify(a.pieces.map((p) => [p.role, p.x, p.y, p.a])) === JSON.stringify(b.pieces.map((p) => [p.role, p.x, p.y, p.a])));
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
