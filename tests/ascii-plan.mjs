// scratch: one room's layout as text, 0.25 m a character (letters: pieces, # walls, . floor)
//   node ascii-plan.mjs recipe W D seed [freestanding]
import { boot, URL_ } from './harness.mjs';
const [recipe, W, D, seed, fs] = process.argv.slice(2);
const t = await boot('ascii-plan');
const { page } = t;
await page.goto(URL_ + 'furniture.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.MB && MB.interiors && MB.interiors.plan, { timeout: 60000 });
const out = await page.evaluate(([recipe, W, D, seed, fs]) => {
  const I = MB.interiors, G = 0.25, s = +seed;
  const plan = I.plan({ recipe, seed: s, W, D, H: 3.3, door: { x: W * (s % 2 ? 0.3 : 0.7), w: 1.0 }, freestanding: !!fs });
  const nx = Math.ceil(W / G), ny = Math.ceil(D / G), grid = Array.from({ length: ny }, () => Array(nx).fill('.'));
  const legend = {}, keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let k = 0;
  const mark = (r, ch) => { for (let j = Math.max(0, Math.floor(r[1] / G)); j < Math.min(ny, Math.ceil(r[3] / G - 0.01)); j++) for (let i = Math.max(0, Math.floor(r[0] / G)); i < Math.min(nx, Math.ceil(r[2] / G - 0.01)); i++) grid[j][i] = ch; };
  for (const w of plan.walls || []) mark([w.x0, w.y0, w.x1, w.y1], '#');
  for (const p of plan.pieces) {
    if (p.on || p.flat || !(p.z0 < 1.2 && p.z1 > 0.3)) continue;
    const name = p.role || p.spec.family + '/' + p.spec.kind;
    if (!(name in legend)) legend[name] = keys[k++ % keys.length];
    mark(p.rect, legend[name]);
  }
  return { venue: plan.room.venue, rooms: plan.rooms.map((z) => z.id + ' ' + z.rect.map((v) => +v.toFixed(1))), map: grid.reverse().map((r) => r.join('')).join('\n'), legend };
}, [recipe, +W, +D, seed, fs]);
console.log('venue', out.venue, '\n' + out.rooms.join('\n'));
console.log(out.map + '   (front, door, at the bottom)');
console.log(Object.entries(out.legend).map(([n, c]) => c + '=' + n).join('  '));
await t.done();
