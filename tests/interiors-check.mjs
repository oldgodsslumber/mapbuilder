// Interiors check (INTERIORS_PLAN.md step 1): rolls every recipe in js/interiors.js on many rooms
// (widths, depths, ceiling heights, front door positions) and reports pieces outside the room,
// overlaps, and seats or counters the front door can't reach.
//   node interiors-check.mjs [recipe] [--rolls N] [--verbose]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const args = process.argv.slice(2);
const opt = (n, d) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : d);
const only = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const rolls = +opt('rolls', 120), verbose = args.includes('--verbose');
// (--part 2/4: every fourth room from the second, the parts run side by side)
const [PART, PARTS] = String(opt('part', '1/1')).split('/').map(Number);

// the same scripts as the furniture checker, then the recipes
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors;

let failed = 0;
for (const recipe of Object.keys(I.RECIPES)) {
  if (only && recipe !== only) continue;
  const seen = new Map();
  let bad = 0, pieces = 0;
  // (a big box, ~800 pieces a room: 40 rolls, the rest's time)
  const nR = recipe === 'bigbox' ? Math.min(rolls, 40) : rolls;
  for (let i = PART - 1; i < nR; i += PARTS) {
    const r = ctx.MB.furnish.rng(i * 7919 + 13);
    const W = +(5 + r() * 15).toFixed(2), D = +(6 + r() * 12).toFixed(2), H = +(3.0 + r() * 1.2).toFixed(2);
    const room = { recipe, seed: i + 1, W, D, H, door: { x: +(1.0 + r() * (W - 2.0)).toFixed(2), w: 1.0 } };
    // (a big box: its own sizes, BIGBOX_PLAN.md (js/defaults.js's types, 38 to 56 m by 32 to 48), a
    // pair of sliders anywhere along its front)
    if (recipe === 'bigbox') Object.assign(room, { region: 'us', W: +(38 + r() * 18).toFixed(2), D: +(32 + r() * 16).toFixed(2), H: +(6.5 + r() * 1.3).toFixed(2), freestanding: true, slab: true }, { door: { x: 0, w: 1.8, leaves: 2, open: 'slide', top: 2.2 } }), (room.door.x = +(4 + r() * (room.W - 8)).toFixed(2)); // (below: its back door, two in three)
    if (recipe === 'bigbox' && r() < 0.67) room.backAt = +(2 + r() * (room.W - 4)).toFixed(2);
    // (every third diner or cafe a real building's openings: side windows down the whole depth, as
    // I.fromBuilding passes them; none may open into a back room)
    const fr = I.FRONTS[recipe];
    if (i % 3 === 2 && fr && fr.side) {
      room.windows = [{ wall: 'front', a: 0.3, b: Math.max(0.9, room.door.x - 0.65), sill: fr.sill, head: 2.5 }];
      for (const wall of ['left', 'right']) for (let y = 0.6; y + 1.6 < D - 0.3; y += 2.6) room.windows.push({ wall, a: +y.toFixed(2), b: +(y + 1.6).toFixed(2), sill: 1.0, head: 2.4 });
    }
    let plan, probs;
    try { plan = I.plan(room); probs = I.problems(plan); } catch (e) { probs = ['threw ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')]; }
    pieces += plan ? plan.pieces.length : 0;
    if (probs.length) bad++;
    for (const p of probs) {
      const key = p.replace(/\([^)]*\)/g, '').replace(/[-\d.]+/g, '#');
      if (!seen.has(key)) seen.set(key, { n: 0, eg: p, room });
      seen.get(key).n++;
    }
  }
  const ok = !seen.size;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${recipe.padEnd(10)} ${Math.ceil((nR - PART + 1) / PARTS)} rooms, ${bad} with problems, ${(pieces / Math.ceil((nR - PART + 1) / PARTS)).toFixed(1)} pieces a room`);
  for (const [k, v] of seen) console.log(`  x${v.n}  ${verbose ? v.eg + '  ' + JSON.stringify(v.room) : k}`);
}
// the walker (js/walk.js) is as wide as the rooms are checked for (I.grid): wider, it can't reach what passed here
{
  const at = (file, re) => +(re.exec(fs.readFileSync(path.join(APP, file), 'utf8')) || [])[1];
  const walker = at('js/walk.js', /const RADIUS = ([0-9.]+)/), grid = at('js/interiors.js', /I\.grid = \(plan, step = [0-9.]+, r = ([0-9.]+)\)/);
  if (!(walker > 0) || walker !== grid) { failed++; console.log('FAIL  the walker is ' + walker + ' m in radius, the rooms are checked for ' + grid); }
}
console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
process.exitCode = failed ? 1 : 0;
