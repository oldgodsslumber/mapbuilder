// Working kitchens (INTERIORS_GUIDE.md 3, "Back of house: dish pit, stores, bussing"; js/interiors.js
// BACK.kitchen): a vm test over diners, restaurants of every kind that has a kitchen behind, and bars
// that serve food, US and Japan, over sizes, ceilings and seeds. Checks:
// - every kitchen of 15 sq m or more has a dish pit (a door-type dish machine between its soiled and
//   clean tables, or a three-compartment sink with a drying rack of dish racks), the soiled table
//   nearest the door from the floor and cold storage (a walk-in or a reach-in; under 22 sq m the line's
//   refrigerated prep table will do); from 20 sq m dry stores (a rack of sacks, cans or cases) and
//   produce (a rack of produce lugs, or one pantry rack of both);
// - a big kitchen (26 sq m and more, 5.2 m wide) mostly has its walk-in;
// - the dining room of a sit-down kind (a diner, a family restaurant, a steakhouse...) of 60 sq m or
//   more mostly (90%) has a bus station or a bus cart, within 5 m of the kitchen door; the counter kinds none;
// - every room lays out clean (I.problems) and the same twice.
//   node kitchen-fill.mjs [--n 3] [--verbose]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const args = process.argv.slice(2), verbose = args.includes('--verbose');
const N = +(args.includes('--n') ? args[args.indexOf('--n') + 1] : 3);
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };

const SIT = Object.entries(I.VENUES.restaurant).filter(([, v]) => v.sit).map(([k]) => k);
const rooms = [];
const US = [[8, 12], [10, 14], [10, 16], [12, 16], [14, 18], [16, 18]], JPS = [[6, 10], [7, 12], [9, 13], [12, 16]];
for (const venue of Object.keys(I.VENUES.restaurant)) {
  if (venue === 'takeout') continue;
  for (const jp of [false, true]) for (const [W, D] of jp ? JPS : US) for (let k = 0; k < N; k++) rooms.push({ recipe: 'restaurant', venue, region: jp ? 'jp' : 'us', look: jp ? 'jp-urban' : 'suburban', W, D, H: [2.9, 3.2, 3.6][k % 3], seed: 11 + k * 7919 + W * 31 + D, door: { x: W * [0.3, 0.7, 0.5][k % 3], w: 0.95 } });
}
for (const [W, D] of [[10, 13], [12, 16], [14, 18], [9, 14]]) for (let k = 0; k < N; k++) rooms.push({ recipe: 'diner', W, D, H: [2.9, 3.3][k % 2], seed: 5 + k * 131 + W, door: { x: W * (k % 2 ? 0.3 : 0.7), w: 1.0 } });
for (const [W, D] of [[11, 14], [13, 17], [10, 16]]) for (let k = 0; k < N; k++) rooms.push({ recipe: 'bar', venue: 'pub', food: true, W, D, H: 3.2, seed: 3 + k * 977 + W, door: { x: W * 0.3, w: 1.0 } });
rooms.push({ recipe: 'restaurant', venue: 'takeout', W: 8, D: 12, H: 3.2, seed: 9, door: { x: 2.4, w: 1.0 } });

const bad = { probs: [], pit: [], soiled: [], dry: [], produce: [], cold: [], walkin: [], bus: [], busFar: [], counterBus: [], det: [] };
let nK = 0, nBig = 0, nWalk = 0, nBus = 0, nPitFull = 0;
const sig = (p) => JSON.stringify(p.pieces.map((q) => [q.family, q.role, +q.x.toFixed(4), +q.y.toFixed(4), +q.a.toFixed(4)]));
rooms.forEach((room, i) => {
  const p = I.plan(Object.assign({}, room));
  const tag = `${room.recipe}${room.venue ? ':' + room.venue : ''} ${room.region || ''} ${room.W}x${room.D} H${room.H} s${room.seed}`;
  const probs = I.problems(p);
  if (probs.length) bad.probs.push(`${tag}: ${probs.slice(0, 3).join('; ')}`);
  if (i % 5 === 0 && sig(I.plan(Object.assign({}, room))) !== sig(p)) bad.det.push(tag);
  const ki = p.rooms.findIndex((q) => q.kind === 'kitchen');
  if (ki > 0) {
    const kr = p.rooms[ki].rect, area = (kr[2] - kr[0]) * (kr[3] - kr[1]), K = p.pieces.filter((q) => q.zone === ki);
    const has = (f) => K.some(f), kind = (k) => (q) => q.family === 'kitchen' && q.spec.kind === k, rack = (g) => (q) => q.family === 'rack' && g.includes(q.spec.goods);
    if (area >= 15) {
      nK++;
      const mach = K.find(kind('dishmachine')), compact = has(kind('sink3')) && has(rack(['dishes']));
      if (mach) nPitFull++;
      if (!mach && !compact) bad.pit.push(`${tag}: ${(kr[2] - kr[0]).toFixed(1)} x ${(kr[3] - kr[1]).toFixed(1)}`);
      // (the soiled table nearer the door from the floor than the machine is)
      if (mach) {
        const door = p.doors.find((d) => d.wall === 'inner' && (d.kind === 'kitchen' || d.kind === undefined) && d.x > kr[0] && d.x < kr[2]);
        const so = K.find((q) => q.family === 'kitchen' && q.spec.kind === 'dishtable' && q.spec.side === 'soiled');
        const dd = (q) => Math.hypot((q.rect[0] + q.rect[2]) / 2 - door.x, (q.rect[1] + q.rect[3]) / 2 - kr[1]);
        if (!so || (door && dd(so) > dd(mach))) bad.soiled.push(tag);
      }
      const kt = `${tag} (${(kr[2] - kr[0]).toFixed(1)} x ${(kr[3] - kr[1]).toFixed(1)})`;
      // (the stores: a kitchen of 20 sq m and more has a rack of each; a smaller one's cold storage may
      // be the line's refrigerated prep table)
      if (area >= 20 && !has(rack(['sacks', 'cans', 'boxes', 'mixed', 'pantry']))) bad.dry.push(kt);
      if (area >= 20 && !has(rack(['produce', 'pantry']))) bad.produce.push(kt);
      if (!has(kind('reachin')) && !has(kind('walkin')) && (area >= 22 || !has(kind('prepfridge')))) bad.cold.push(kt);
      if (area >= 26 && kr[2] - kr[0] >= 5.2 && kr[3] - kr[1] >= 4.5) { nBig++; if (has(kind('walkin'))) nWalk++; else bad.walkin.push(tag); }
    }
  }
  // the dining room's bus station
  const front = p.pieces.filter((q) => !q.zone), bus = front.find((q) => q.family === 'station' && (q.spec.kind === 'bus' || q.spec.kind === 'buscart'));
  const sit = room.recipe === 'diner' || (room.recipe === 'restaurant' && SIT.includes(p.room.venue));
  const fr = p.rooms[0].rect, farea = (fr[2] - fr[0]) * (fr[3] - fr[1]);
  if (sit && farea >= 60) {
    if (!bus) bad.bus.push(tag);
    else {
      nBus++;
      const kd = p.doors.find((d) => d.kind === 'kitchen' && d.wall === 'inner') || p.doors.find((d) => d.kind === 'kitchen');
      const kxy = kd ? [kd.x, kd.wall === 'inner' ? p.walls[kd.wi].y0 : p.room.D] : null;
      const c = [(bus.rect[0] + bus.rect[2]) / 2, (bus.rect[1] + bus.rect[3]) / 2];
      if (kxy && Math.hypot(c[0] - kxy[0], c[1] - kxy[1]) > 5.0) bad.busFar.push(`${tag}: ${Math.hypot(c[0] - kxy[0], c[1] - kxy[1]).toFixed(1)} m`);
    }
  }
  if (room.recipe === 'restaurant' && ['fastfood', 'takeout', 'gyudon', 'kaiten', 'pizzeria', 'bbq', 'platelunch'].includes(p.room.venue) && bus) bad.counterBus.push(tag);
});
const show = (name, list) => check(name, !list.length, list.length ? `${list.length}: ${list.slice(0, verbose ? 40 : 6).join(' | ')}` : undefined);
console.log(`  ${rooms.length} rooms, ${nK} kitchens (${nPitFull} with a dish machine), ${nBig} big (${nWalk} with a walk-in), ${nBus} dining rooms with a bus station`);
show('every room lays out clean', bad.probs);
show('every kitchen has a dish pit (machine between dish tables, or a sink and a drying rack)', bad.pit);
show('the soiled table nearest the door from the floor', bad.soiled);
show('every kitchen has dry stores', bad.dry);
show('every kitchen has produce', bad.produce);
show('every kitchen has cold storage', bad.cold);
check('a big kitchen mostly has its walk-in', nWalk >= 0.8 * nBig, bad.walkin.slice(0, 6));
// (90%: a dining room whose walls by the kitchen door its kind's own pieces need (a steakhouse's back
// bar, meat case and wine racks) may go without; the misses listed)
check('a sit-down dining room of 60 sq m mostly has a bus station (90%)', bad.bus.length <= 0.1 * (nBus + bad.bus.length), bad.bus.length ? `${bad.bus.length} of ${nBus + bad.bus.length} without: ${bad.bus.slice(0, verbose ? 40 : 6).join(' | ')}` : undefined);
show('the bus station within 5 m of the kitchen door', bad.busFar);
show('no bus station in a counter-service kind', bad.counterBus);
show('the same room twice is the same', bad.det);
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
