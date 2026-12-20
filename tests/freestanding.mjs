// A building of its own (INTERIORS_GUIDE.md 1.4, RECIPE_REWORK.md stage 3; js/interiors.js wayDown,
// utilityCorner, I.freestanding): a vm test over the trades with back zones, a grid of sizes and seeds.
// - I.freestanding: a footprint alone is; one within 0.3 m of another, or a row of shops, is not;
// - a freestanding room's back always has a utility closet, a way down (basement stairs or a cellar
//   hatch) or, when neither fits, the water heater and panel in the trade's room;
// - Japan's rooms have no way down; a room not freestanding is laid out exactly as before;
// - a way down stands inside its room, every plan with one has no problems (its entry reached from the
//   front door), and a guard (rail or walls) closes the opening on both sides and the far end;
// - the floor is cut at the hole (stairs down, an open hatch) in the shell and the walker's solids, and
//   left whole under a shut hatch.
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

// ---- I.freestanding ----------------------------------------------------------------------------
const B = (id, x, y, w, d, extra) => ({ id, resolved: Object.assign({ footprint: [[x, y], [x + w, y], [x + w, y + d], [x, y + d]] }, extra || {}) });
const lone = B('a', 0, 0, 10, 16), gap = B('b', 11, 0, 8, 12), touch = B('c', 10.1, 0, 8, 12), inside = B('d', 2, 2, 2, 2);
check('a building alone is freestanding', I.freestanding(lone, [lone]));
check('a neighbor a metre off leaves it freestanding', I.freestanding(lone, [lone, gap]));
check('a neighbor within 0.3 m (a party wall) does not', !I.freestanding(lone, [lone, touch]));
check('a building inside its footprint does not', !I.freestanding(lone, [lone, inside]));
check('a row of shops (resolved.shops) is not', !I.freestanding(B('e', 0, 0, 10, 16, { shops: [{}, {}] }), []));

// ---- the plans -----------------------------------------------------------------------------------
const plan = (o) => I.plan(Object.assign({ H: 3.2, door: { x: o.W * (o.seed % 2 ? 0.3 : 0.7), w: 1.0 } }, o));
const TRADES = ['bar', 'diner', 'cafe', 'konbini', 'cleaners', 'bank'];
const SIZES = [[6, 12], [7, 13], [8, 14], [9, 15], [10, 16], [12, 18], [14, 20]];
const inRect = (q, Z, m = 0.02) => q[0] >= Z[0] - m && q[1] >= Z[1] - m && q[2] <= Z[2] + m && q[3] <= Z[3] + m;
// (a floor triangle list covering point (x, y): shell parts are three's (x, up, -y), solids the room's (x, y, z))
const covers = (pos, x, y, three) => {
  for (let i = 0; i < pos.length; i += 9) {
    const P = [0, 1, 2].map((k) => (three ? [pos[i + 3 * k], -pos[i + 3 * k + 2], pos[i + 3 * k + 1]] : [pos[i + 3 * k], pos[i + 3 * k + 1], pos[i + 3 * k + 2]]));
    if (P.some((p) => Math.abs(p[2]) > 0.01)) continue;
    const s = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]), d0 = s(P[0], P[1]), d1 = s(P[1], P[2]), d2 = s(P[2], P[0]);
    if ((d0 >= 0 && d1 >= 0 && d2 >= 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0)) return true;
  }
  return false;
};
const stat = {}, bad = [];
for (const recipe of TRADES) {
  const S = (stat[recipe] = { back: 0, closet: 0, stairs: 0, hatch: 0, open: 0, util: 0, none: 0 });
  for (const [W, D] of SIZES) for (let seed = 1; seed <= 4; seed++) {
    const tag = `${recipe} ${W}x${D} seed ${seed}`;
    const p = plan({ recipe, W, D, seed, freestanding: true });
    // (the same room, not freestanding: laid out as before, nothing of this stage's in it)
    const q = plan({ recipe, W, D, seed, freestanding: false }), q0 = plan({ recipe, W, D, seed });
    if (JSON.stringify(q.pieces.map((x) => [x.family, x.x, x.y, x.a])) !== JSON.stringify(q0.pieces.map((x) => [x.family, x.x, x.y, x.a]))) bad.push(`${tag}: not freestanding differs from unsaid`);
    if (q.pieces.some((x) => x.family === 'stair' || (x.role === 'water heater' && !x.svc))) bad.push(`${tag}: not freestanding, yet a way down or a utility corner`);
    if ((p.rooms || []).length < 2) continue;
    S.back++;
    const way = p.pieces.find((x) => x.family === 'stair'), closet = p.rooms.some((z) => z.kind === 'closet'), util = p.pieces.some((x) => x.role === 'water heater' && !x.svc);
    if (closet) S.closet++;
    if (util) S.util++;
    if (recipe === 'diner' && W >= 8 && !way) bad.push(`${tag}: a freestanding diner (8 m and wider) with back rooms and no way down`);
    if (!closet && !way && !util) { S.none++; bad.push(`${tag}: freestanding with no closet, no way down and no utility corner`); }
    const probs = I.problems(p);
    if (probs.length) bad.push(`${tag}: ${probs.slice(0, 2).join('; ')}`);
    if (!way) continue;
    if (p.room.region === 'jp' || recipe === 'konbini') bad.push(`${tag}: a way down in Japan`);
    const hatch = way.spec.kind === 'hatch', open = !hatch || way.spec.state === 'open';
    S[hatch ? 'hatch' : 'stairs']++;
    if (hatch && open) S.open++;
    const Z = p.rooms[way.zone] && p.rooms[way.zone].rect;
    if (!Z || !inRect(way.rect, Z)) bad.push(`${tag}: the way down outside its room`);
    if (!p.targets.some((t) => /stairs down|cellar hatch/.test(t.what))) bad.push(`${tag}: no target at the way down's entry`);
    // (the hole: cut in the shell's floors and the walker's solids when open, whole under a shut hatch)
    const holes = I.floorHoles(p);
    if (open !== (holes.length === 1)) { bad.push(`${tag}: ${holes.length} holes for a ${open ? 'open' : 'shut'} way down`); continue; }
    const sh = I.shell(p), floors = Object.keys(sh.parts).filter((k) => k === 'floor' || k.startsWith('floor:')).flatMap((k) => sh.parts[k].pos), so = I.solids(p, p.doors.map(() => true));
    const hc = holes[0] ? [(holes[0][0] + holes[0][2]) / 2, (holes[0][1] + holes[0][3]) / 2] : [(way.rect[0] + way.rect[2]) / 2, (way.rect[1] + way.rect[3]) / 2];
    // (the shell's floor quads sit 1 mm up)
    const shellCovers = (() => { for (let i = 0; i < floors.length; i += 3) floors[i + 1] = Math.abs(floors[i + 1] - 0.001) < 1e-4 ? 0 : floors[i + 1]; return covers(floors, hc[0], hc[1], true); })();
    if (open && (shellCovers || covers(so, hc[0], hc[1], false))) bad.push(`${tag}: the floor is not cut at the hole`);
    if (!open && !(shellCovers && covers(so, hc[0], hc[1], false))) bad.push(`${tag}: the floor is cut under a shut hatch`);
    // (the guard: boxes standing 0.9 m and more over the floor along both long sides and the far end
    // of the opening, in the piece's own frame; the entry, -y, open)
    if (open) {
      const fp = I.footprint(way.spec), o = ctx.MB.furnish.build(way.spec, 1).meta.opening.rect, tall = fp.boxes.filter((b) => b.max[2] >= 0.9 && b.min[2] < 0.2);
      const run = (sel, lo, hi, ax) => { const iv = tall.filter(sel).map((b) => [b.min[ax], b.max[ax]]).sort((a, b) => a[0] - b[0]); let u = lo + 0.12; for (const [a, b] of iv) if (a <= u + 0.02) u = Math.max(u, b); return u >= hi - 0.12; };
      const L = run((b) => b.max[0] <= o[0] + 0.03 && b.max[0] >= o[0] - 0.35, o[1], o[3], 1), R = run((b) => b.min[0] >= o[2] - 0.03 && b.min[0] <= o[2] + 0.35, o[1], o[3], 1), Fr = run((b) => b.min[1] >= o[3] - 0.03 && b.min[1] <= o[3] + 0.35, o[0], o[2], 0);
      if (!(L && R && Fr)) bad.push(`${tag}: the ${way.spec.kind}'s opening is not guarded (left ${L}, right ${R}, far ${Fr})`);
    }
  }
}
if (verbose) console.log(JSON.stringify(stat));
check('every freestanding back has a closet, a way down or a utility corner, and no problems; nothing changes when not freestanding', !bad.length, bad.slice(0, 8));
const tot = (k) => Object.values(stat).reduce((a, s) => a + s[k], 0);
check('ways down are laid (stairs and hatches both)', tot('stairs') >= 10 && tot('hatch') >= 5, { stairs: tot('stairs'), hatch: tot('hatch'), open: tot('open') });
check('bars get their cellar hatch', stat.bar.hatch >= 5, stat.bar);
check('konbini (Japan) get no way down', stat.konbini.stairs + stat.konbini.hatch === 0, stat.konbini);
check('the utility corner is the exception', tot('util') <= 0.5 * tot('back'), { util: tot('util'), back: tot('back') });
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
