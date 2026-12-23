// Room layout schemes and restrooms (js/interiors.js I.SCHEMES, the corner restroom, restSize):
// runs in Node, no browser. Over a grid of sizes and seeds: every scheme of a trade gets picked
// somewhere; each scheme forced on a room has no layout problems; every bar has its bar and the
// liquor on a back bar (an island's in its middle); every konbini its ATM; an American bar or diner
// has a restroom (a small one in a corner of its front room) and a cafe about half the time; a
// Japanese small place often none, and a toilet room a person's width when it does; no restroom
// bigger than a single-user room.
//   node room-schemes.mjs [--verbose]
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
const restrooms = (p) => (p.rooms || []).filter((q) => q.kind === 'restroom');
const dims = (q) => [q.rect[2] - q.rect[0], q.rect[3] - q.rect[1]];

// every scheme picked somewhere over the grid
const SIZES = [[6, 6], [6, 7], [7, 8], [8, 11], [10, 12], [11, 14], [13, 17]];
// (an izakaya's: a yokocho's 3 m, Tokyo's 5 x 10, wider shop rows)
const SZ = (recipe) => (recipe === 'izakaya' ? [[2.7, 7], [3, 7.5], [3.5, 8], [4.5, 9], [5, 10], [6, 11], [8, 11], [10, 12]] : SIZES);
const picked = {}, probs = [];
for (const recipe of Object.keys(I.SCHEMES)) {
  picked[recipe] = {};
  for (const [W, D] of SZ(recipe)) for (let seed = 1; seed <= 8; seed++) {
    const p = plan({ recipe, W, D, seed });
    picked[recipe][p.scheme] = (picked[recipe][p.scheme] || 0) + 1;
  }
}
if (verbose) console.log(JSON.stringify(picked));
check('every layout scheme gets picked', Object.entries(I.SCHEMES).every(([r, ss]) => ss.every((s) => picked[r][s] > 0)), picked);

// each scheme forced: no problems (a scheme that does not fit falls back to the trade's default)
for (const [recipe, ss] of Object.entries(I.SCHEMES)) for (const scheme of ss) for (const [W, D] of SZ(recipe)) for (let seed = 1; seed <= 3; seed++) {
  let p;
  try { p = plan({ recipe, W, D, seed, schemes: [scheme] }); } catch (e) { probs.push([recipe, scheme, W, D, seed, 'THROW ' + e.message]); continue; }
  const pr = I.problems(p).filter((t) => !/exit sign/.test(t));
  if (pr.length) probs.push([recipe, scheme, W, D, seed, pr.slice(0, 2)]);
}
check('each scheme forced on a room has no layout problems', !probs.length, probs.slice(0, 6));

// every bar has its bar and its liquor; every konbini its ATM
const noLiquor = [], noATM = [];
for (const region of ['us', 'jp']) for (const [W, D] of SIZES) for (let seed = 1; seed <= 6; seed++) {
  const b = plan({ recipe: 'bar', region, W, D, seed }), roles = b.pieces.filter((q) => !q.zone).map((q) => q.role);
  if (!roles.includes('bar') || !roles.includes('back bar')) noLiquor.push([region, W, D, seed, b.scheme]);
  const k = plan({ recipe: 'konbini', region, W, D, seed });
  if (!k.pieces.some((q) => q.role === 'ATM')) noATM.push([region, W, D, seed]);
}
check('every bar has its bar and a back bar of liquor', !noLiquor.length, noLiquor.slice(0, 6));
check('every konbini has its ATM', !noATM.length, noATM.slice(0, 6));

// restrooms: how often, how big
const SMALL = [[6, 6], [6, 7], [7, 8]];
const rate = (recipe, region) => {
  let n = 0, wc = 0;
  // (24 seeds a size: at 12 one room either way moved the share past its line)
  for (const [W, D] of SMALL) for (let seed = 1; seed <= 24; seed++) { n++; if (restrooms(plan({ recipe, region, W, D, seed })).length) wc++; }
  return wc / n;
};
const us = { bar: rate('bar', 'us'), diner: rate('diner', 'us'), cafe: rate('cafe', 'us') }, jp = { bar: rate('bar', 'jp'), diner: rate('diner', 'jp'), cafe: rate('cafe', 'jp') };
const r2 = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(2)]));
check('a small American bar or diner has a restroom, a cafe about half the time', us.bar >= 0.8 && us.diner >= 0.8 && us.cafe >= 0.25 && us.cafe <= 0.75, r2(us));
check('a small Japanese place often has no customers\' toilet', Object.values(jp).every((v) => v >= 0.15 && v <= 0.7), r2(jp));
// (a room over a single-user one is a busy place's: it has stalls, a men's and a women's, in a building
// of 100 people or more (INTERIORS_GUIDE.md 1.3), so never in a small one)
const big = [], stalled = [];
for (const region of ['us', 'jp']) for (const recipe of ['bar', 'diner', 'cafe', 'konbini', 'bank']) for (const [W, D] of SIZES) for (let seed = 1; seed <= 4; seed++) {
  const p = plan({ recipe, region, W, D, seed });
  for (const q of restrooms(p)) {
    const [w, d] = dims(q), max = region === 'jp' ? [1.1, 1.5] : [1.75, 2.7];
    const st = p.pieces.some((x) => x.role === 'stall' && x.x > q.rect[0] && x.x < q.rect[2] && x.y > q.rect[1] && x.y < q.rect[3]);
    if (st) stalled.push([region, recipe, W, D]);
    if (st && region === 'us' && W * D >= 90 && restrooms(p).length === 2 && w >= 2.45 && d >= 3) continue;
    if (st || w > max[0] + 0.01 || d > max[1] + 0.01) big.push([region, recipe, W, D, seed, +w.toFixed(2), +d.toFixed(2)]);
  }
}
check('a restroom is a single-user room (Japan\'s a toilet room), or a busy place\'s with stalls', !big.length && stalled.length > 0, [stalled.length, big.slice(0, 6)]);
const seats = [];
for (const recipe of ['bar', 'diner', 'cafe']) for (let seed = 1; seed <= 6; seed++) {
  const p = plan({ recipe, region: 'jp', W: 6, D: 7, seed });
  for (const q of p.pieces.filter((x) => x.role === 'toilet')) if (q.spec.seat !== 'washlet') seats.push([recipe, seed, q.spec.seat]);
}
check('a Japanese toilet has a washlet seat', !seats.length, seats.slice(0, 6));

console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
