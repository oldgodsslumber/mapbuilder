// Rooms lit by their fixtures (ROOM_DETAILS_PLAN.md): every recipe (js/interiors.js) in every regional
// look, across sizes and seeds: its lights come from light pieces (no flat glowing panels on its
// ceiling), every walkable spot of every room is within 3.5 m of a light in that room, the fixtures
// are rolled in the room's look, the looks light differently, and the plans have no problems.
//   node room-lights.mjs [--verbose]
import { boot, URL_ } from './harness.mjs';
const t = await boot('room-lights');
const { page, check } = t;
await page.goto(URL_ + 'furniture.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.MB && MB.interiors && MB.interiors.plan && MB.interiors.LOOKS, { timeout: 60000 });
// (a small property of each trade too, under a low 2.8 m ceiling)
const SIZES = { diner: [[6, 7], [8, 9], [12, 16]], cafe: [[5, 6], [7, 9], [11, 15]], konbini: [[5, 6], [9, 11], [13, 16]], bank: [[6, 7], [8, 10], [14, 18]], bar: [[6, 6], [8, 11], [13, 17]], cleaners: [[4.5, 6], [6, 8], [10, 13]], laundromat: [[5, 7], [7, 10], [11, 15]], izakaya: [[3.5, 8], [5, 10], [8, 11]] };
const res = await page.evaluate((SIZES) => {
  const I = MB.interiors, out = [];
  for (const look of I.LOOKS) for (const [recipe, sizes] of Object.entries(SIZES)) for (const [W, D] of sizes) for (let seed = 1; seed <= 2; seed++) {
    const region = /^(jp|okinawa|onsen)/.test(look) ? 'jp' : 'us';
    const plan = I.plan({ recipe, seed: seed + look.length * 7, W, D, H: W * D < 45 ? 2.8 : 3.3, region, look, door: { x: W * (seed % 2 ? 0.3 : 0.7), w: 1.0 } });
    const sh = I.shell(plan);
    const fixtures = plan.pieces.filter((p) => p.family === 'light');
    const panels = !!(sh.parts.panel && sh.parts.panel.pos && sh.parts.panel.pos.length);
    // (the walkable floor, each spot in its room, against the lights hung in that room)
    const g = I.grid(plan, 0.25), dark = [];
    plan.rooms.forEach((rm, zi) => {
      if (rm.kind === 'chase') return; // (closed, doorless: the pipes', nobody's)
      const [x0, y0, x1, y1] = rm.rect, L = sh.lights.filter((l) => (l.zone || 0) === zi);
      for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
        if (!g.free[j * g.nx + i]) continue;
        const x = (i + 0.5) * g.step, y = (j + 0.5) * g.step;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        // (an open floor's box takes in the rooms walled off within it: those spots are theirs)
        if (plan.rooms.some((o) => o !== rm && x >= o.rect[0] - 0.12 && x <= o.rect[2] + 0.12 && y >= o.rect[1] - 0.12 && y <= o.rect[3] + 0.12 && (o.rect[2] - o.rect[0]) * (o.rect[3] - o.rect[1]) < (x1 - x0) * (y1 - y0))) continue;
        if (!L.some((l) => Math.hypot(l.at[0] - x, -l.at[2] - y) <= 3.5)) dark.push([zi, +x.toFixed(2), +y.toFixed(2)]);
      }
    });
    const offLook = fixtures.filter((p) => p.spec.style !== look).map((p) => p.spec.kind);
    out.push({ look, recipe, W, D, seed, n: fixtures.length, lights: sh.lights.length, panels, dark: dark.length, darkAt: dark.slice(0, 3), offLook, probs: I.problems(plan), kinds: [...new Set(fixtures.map((p) => p.spec.kind + ':' + p.spec.form))].sort() });
  }
  return out;
}, SIZES);
const verbose = process.argv.includes('--verbose');
for (const r of res) if (verbose || r.dark || r.panels || r.probs.length) console.log(`${r.look} ${r.recipe} ${r.W}x${r.D} s${r.seed}: ${r.n} fixtures, ${r.lights} lights${r.panels ? ', PANELS' : ''}${r.dark ? `, ${r.dark} dark spots ${JSON.stringify(r.darkAt)}` : ''} ${r.kinds.join(' ')}`);
check('no layout problems', res.every((r) => !r.probs.length), res.filter((r) => r.probs.length).slice(0, 6).map((r) => [r.look, r.recipe, r.W, r.D, r.seed, r.probs.slice(0, 3)]));
check('every room lit by fixtures, no flat panels', res.every((r) => r.n > 0 && !r.panels), res.filter((r) => !r.n || r.panels).slice(0, 8).map((r) => [r.look, r.recipe, r.W, r.D, r.seed]));
check('no walkable spot over 3.5 m from a light in its room', res.every((r) => !r.dark), res.filter((r) => r.dark).slice(0, 8).map((r) => [r.look, r.recipe, r.W, r.D, r.seed, r.dark, r.darkAt]));
check('the fixtures rolled in the room\'s look', res.every((r) => !r.offLook.length), res.filter((r) => r.offLook.length).slice(0, 6).map((r) => [r.look, r.recipe, r.offLook]));
// (the looks tell apart: the kinds and forms of each look's bars and cafes)
const sig = {};
for (const r of res.filter((q) => q.recipe === 'bar' || q.recipe === 'cafe')) for (const k of r.kinds.filter((q) => !/^(bulkhead|batten|downlight|candle|sconce)/.test(q))) (sig[r.look] = sig[r.look] || new Set()).add(k);
const keys = Object.keys(sig).map((k) => [k, [...sig[k]].sort().join(' ')]);
const distinct = new Set(keys.map((k) => k[1])).size;
console.log(keys.map(([k, v]) => `${k.padEnd(9)} ${v}`).join('\n'));
check('the looks light their bars and cafes in at least 10 different ways', distinct >= 10, { distinct, looks: keys.length });
await t.done();
