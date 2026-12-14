// Scooter step 1: the app's asset loader reads the new GLB.
import { boot } from './harness.mjs';
const t = await boot('scooter-asset');
const { page, open, check } = t;
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const r = await page.evaluate(() => {
  const a = MB.assets.get('escooter-folding');
  return a && { lods: a.lods.map((l) => l.count), textured: a.textured, size: [a.w, a.h, a.len].map((v) => +v.toFixed(3)), base: +a.base.toFixed(3), placeable: MB.assets.placeable().some((x) => x.id === 'escooter-folding') };
});
console.log(JSON.stringify(r));
check('scooter asset loads with two detail levels', r && r.lods[0] === 18502 && Math.abs(r.lods[1] - 3000) <= 2 && r.textured && r.placeable, r);
check('stands on the ground, real size', r && Math.abs(r.base) < 0.01 && Math.abs(r.size[1] - 1.154) < 0.02 && Math.abs(r.size[2] - 1.06) < 0.02, r);
await t.done();
