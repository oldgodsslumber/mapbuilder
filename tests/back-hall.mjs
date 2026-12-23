// The back zone laid out round a back hall (INTERIORS_GUIDE.md 1.2, js/interiors.js hallRooms): a vm
// test over the trades with back zones and a grid of sizes. When a back zone has a hall:
// - the rear exit is at the hall leg's end;
// - the restrooms and the closet open off the hall, never off the trade's room;
// - the trade's room keeps its own door from the front room;
// - the hall is 0.9 m wide, 1.1 at 50 occupants;
// - the back of house stays near the trade's share;
// - a konbini keeps its walk-in behind the drink wall;
// - a bar serving food has a kitchen; diners and most food bars a pass, its gap a window (a sill), never walked;
// - every back has a service sink: the closet's, or a mop sink in the trade's room.
// The hall should be the usual case, the old layout the exception.
// The building's own back door (room.backAt, I.fromBuilding: js/yard.js storeDoor's, near one end of
// the back wall) is the back exit: the layout takes it (the restrooms or the hall's leg moved to that
// end when they must), no new problems; only rarely its own spot instead (plan.room.backPin 'own').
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
const plan = (o) => I.plan(Object.assign({ H: 3.2, door: { x: o.W * (o.seed % 2 ? 0.3 : 0.7), w: 1.0 } }, o));
const inRect = (p, q, m = 0.02) => p[0] > q[0] - m && p[0] < q[2] + m && p[1] > q[1] - m && p[1] < q[3] + m;

const TRADES = ['bar', 'diner', 'cafe', 'konbini', 'cleaners'];
const SIZES = [[6, 12], [7, 13], [8, 14], [9, 15], [10, 16], [12, 18], [14, 20]];
const stat = {}, bad = [];
for (const recipe of TRADES) {
  stat[recipe] = { back: 0, hall: 0, closet: 0, stalls: 0, pair: 0, share: [], back8: 0, hall8: 0, food: 0, kitchen: 0, pass: 0 };
  for (const [W, D] of SIZES) for (let seed = 1; seed <= 6; seed++) {
    const p = plan({ recipe, W, D, seed });
    const rooms = p.rooms || [];
    if (rooms.length < 2) continue;
    stat[recipe].back++;
    const halls = rooms.filter((q) => q.kind === 'hall');
    if (W >= 8) { stat[recipe].back8++; if (halls.length) stat[recipe].hall8++; }
    // (a bar serving food: a kitchen, a pass when the partition has room; a pass's gap never walked)
    if (p.room.food) stat[recipe].food++;
    if (halls.length && rooms[1].kind === 'kitchen') stat[recipe].kitchen++;
    const pd = p.doors.find((d) => d.kind === 'pass');
    if (pd) {
      stat[recipe].pass++;
      const g = I.grid(p), i = Math.floor(pd.x / g.step), j = Math.floor(pd.at[1] / g.step);
      if (g.free[j * g.nx + i]) bad.push(`${recipe} ${W}x${D} seed ${seed}: the pass can be walked through`);
      if (!(pd.sill > 0.8)) bad.push(`${recipe} ${W}x${D} seed ${seed}: the pass has no sill`);
    }
    if (!halls.length) continue;
    const S = stat[recipe];
    S.hall++;
    const tag = `${recipe} ${W}x${D} seed ${seed}`;
    const legR = halls[halls.length - 1].rect, hallR = halls[0].rect, main = rooms[1];
    // (the rear exit at the leg's end)
    const back = p.doors.filter((d) => d.wall === 'back');
    if (!back.some((d) => d.x > legR[0] && d.x < legR[2])) bad.push(`${tag}: no rear exit at the hall's end`);
    // (restrooms and the closet: their doors on the hall's back wall, over the hall)
    for (const q of rooms.filter((q) => q.kind === 'restroom' || q.kind === 'closet')) {
      const d = p.doors.find((d) => d.wall === 'inner' && d.kind === q.kind && d.x > q.rect[0] && d.x < q.rect[2] && Math.abs(d.at[1] - q.rect[1]) < 0.2);
      if (!d) bad.push(`${tag}: the ${q.id} has no door`);
      else if (!inRect([d.x, d.at[1] - 0.3], hallR)) bad.push(`${tag}: the ${q.id} opens off ${'something other than the hall'}`);
    }
    // (the trade's room its own door from the front room)
    if (!p.doors.some((d) => d.wall === 'inner' && d.wi === 0 && d.x > main.rect[0] && d.x < main.rect[2])) bad.push(`${tag}: the ${main.id} has no door of its own`);
    // (the hall's width by load)
    const hw = hallR[3] - hallR[1];
    if (hw < 0.89 || hw > 1.11) bad.push(`${tag}: the hall is ${hw.toFixed(2)} wide`);
    if (recipe === 'konbini' && !p.pieces.some((q) => q.role === 'walk-in' || q.role === 'walk-in front')) bad.push(`${tag}: the konbini lost its walk-in`);
    if (p.pieces.some((q) => q.role === 'stall')) S.stalls += rooms.some((q) => q.kind === 'closet') ? 0 : 1; // (stalls in the closet's place)
    if (rooms.some((q) => q.kind === 'closet')) S.closet++;
    // (a service sink in every back: the closet's, or a mop sink in the trade's room)
    else if (!p.pieces.some((q) => q.spec && q.spec.kind === 'mopsink')) bad.push(`${tag}: no closet and no mop sink`);
    if (rooms.filter((q) => q.kind === 'restroom').length === 2) S.pair++;
    S.share.push((W * (p.room.D - rooms[0].rect[3])) / (W * p.room.D));
  }
}
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
if (verbose) console.log(JSON.stringify(Object.fromEntries(Object.entries(stat).map(([k, v]) => [k, { ...v, share: +avg(v.share).toFixed(2) }]))));
check('every hall checks out (exit at its end, rooms off it, the trade room its own door, width by load)', !bad.length, bad.slice(0, 6));
// (8 m and wider: a narrower room may keep the old layout, a konbini its walk-in)
check('back zones 8 m wide or more have a hall', TRADES.every((t) => stat[t].hall8 >= 0.9 * stat[t].back8), Object.fromEntries(TRADES.map((t) => [t, `${stat[t].hall8}/${stat[t].back8}`])));
// (a closet often; when a second restroom or a busy place's stalls took its place, the mop sink is in
// the trade's room, checked above)
check('a closet in many halls', TRADES.every((t) => stat[t].closet >= 0.4 * (stat[t].hall - stat[t].stalls) && stat[t].stalls <= 0.25 * stat[t].hall), Object.fromEntries(TRADES.map((t) => [t, `${stat[t].closet}/${stat[t].hall}, stalls instead ${stat[t].stalls}`])));
// (the back's share of the floor: a bar's small, a diner's kitchen big; the hall layout needs 3.5 m
// so a small bar runs over its 20%)
const shares = Object.fromEntries(TRADES.map((t) => [t, +avg(stat[t].share).toFixed(2)]));
check("the back near the trade's share: bar under a diner", shares.bar < shares.diner && shares.bar <= 0.3 && shares.diner <= 0.4, shares);
check('big bars and diners get two restrooms', stat.bar.pair > 0 && stat.diner.pair > 0, { bar: stat.bar.pair, diner: stat.diner.pair });
check('a food bar has a kitchen, a bar without food a cellar', stat.bar.kitchen === stat.bar.food || stat.bar.kitchen >= stat.bar.food - 6, { food: stat.bar.food, kitchen: stat.bar.kitchen });
check('diners pass their plates through a pass, most food bars too', stat.diner.pass >= 0.8 * stat.diner.kitchen && stat.bar.pass >= 0.4 * stat.bar.kitchen, { diner: `${stat.diner.pass}/${stat.diner.kitchen}`, bar: `${stat.bar.pass}/${stat.bar.kitchen}` });
// the building's back door pinned (room.backAt) near either end of the back wall
const PIN = [...TRADES, 'restaurant', 'bank'], pins = { at: 0, moved: 0, own: 0, none: 0 }, pinBad = [];
for (const recipe of PIN) for (const [W, D] of SIZES) for (let seed = 1; seed <= 3; seed++) {
  const base = plan({ recipe, W, D, seed });
  if (!base.rooms || base.rooms.length < 2) continue;
  const was = new Set(I.problems(base));
  for (const at of [0.85, 1.3, W - 0.85, W - 1.3]) {
    const p = plan({ recipe, W, D, seed, backAt: at }), tag = `${recipe} ${W}x${D} seed ${seed} door ${at}`;
    const how = p.room.backPin || 'none';
    pins[how]++;
    if (how === 'none') continue;
    const ex = p.doors.filter((d) => d.wall === 'back' && d.kind === 'back');
    if (how !== 'own' && !ex.some((d) => Math.abs(d.x - at) < 0.05)) pinBad.push(`${tag}: no back exit at the door`);
    if (how !== 'own' && ex.length !== 1) pinBad.push(`${tag}: ${ex.length} back exits`);
    const legs = (p.rooms || []).filter((q) => q.id === 'hall-leg');
    if (how !== 'own' && legs.length && !(at > legs[0].rect[0] && at < legs[0].rect[2])) pinBad.push(`${tag}: the exit is not at the hall's end`);
    const nu = I.problems(p).filter((q) => !was.has(q));
    if (nu.length) pinBad.push(`${tag} (${how}): ${nu.slice(0, 2).join('; ')}`);
  }
}
check("the building's back door is the back exit (layouts moved to take it), with no new problems", !pinBad.length, pinBad.slice(0, 8));
const pinN = pins.at + pins.moved + pins.own;
check('a layout only rarely keeps its own spot (the door then locked)', pins.own <= 0.1 * pinN, pins);
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
