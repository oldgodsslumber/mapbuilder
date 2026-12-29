// What a hand would feel on each furniture material (js/furnish-materials.js and the cloths and floors after it):
// finished things are nearly flat, and what grain they have is fine. For every material named here: how far its
// surface leans on average (degrees), and how wide its lumps are (mm, twice the shift at which the relief is half
// like itself, along x). Painted metal once had 13 mm lumps, and oak leaned 11 degrees, like bark. No browser.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ctx = globalThis; ctx.window = ctx; // (in this context: the pixel loops run many times faster than in one of their own)
for (const f of ['interior-kinds', 'meshkit', 'furnish-materials', 'furnish', 'furnish-floors', 'furnish-garments']) vm.runInThisContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'));
const FM = ctx.MB.furnishMaterials;
// [the most it may lean, the widest its lumps may be (null: they run on, as a board's rings do)]
const MOST = { powder: [1.2, 6], iron: [1.6, 8], plastic: [1, 6], vinyl: [2.2, 5], rubber: [2, 5], paper: [1.2, 5], gloss: [0.5, null], chrome: [0.6, null], brass: [0.6, null],
  oak: [2.2, null], walnut: [2, null], maple: [2, null], cherry: [2, null], pine: [2, null], beech: [2, null], hinoki: [2, null],
  'cloth.camo': [5, 8], 'floor.carpet.0': [14, 6], 'floor.carpet-tile.0': [14, 6] };
let failed = 0;
for (const id in MOST) {
  const M = FM.lib[id], [lean, wide] = MOST[id];
  if (!M) { failed++; console.log(`FAIL ${id}: no such material`); continue; }
  const n = FM.pixels(id).normal, N = n.length / 4, px = M.px; let s = 0;
  for (let i = 0; i < N; i++) s += ((n[i * 4] - 127.5) ** 2 + (n[i * 4 + 1] - 127.5) ** 2) / 127.5 ** 2;
  const deg = (Math.asin(Math.min(1, Math.sqrt(s / N))) * 180) / Math.PI; let mm = 0;
  if (wide) {
    const P = FM.makeP(px, M.size, [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)); M.relief(P);
    const h = (x, y) => P.buf[(y * px + (x % px)) * 3]; let m = 0; for (let i = 0; i < px * px; i++) m += P.buf[i * 3]; m /= px * px;
    const like = (l) => { let a = 0; for (let y = 0; y < px; y += 8) for (let x = 0; x < px; x += 2) a += (h(x, y) - m) * (h(x + l, y) - m); return a; }, a0 = like(0); let l = 1; while (l < px / 2 && like(l) > a0 / 2) l++;
    mm = (2 * l * M.size * 1000) / px;
  }
  const ok = deg <= lean && (!wide || mm <= wide); if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id}: leans ${deg.toFixed(2)} degrees (${lean} at most)${wide ? `, lumps ${mm.toFixed(1)} mm (${wide} at most)` : ''}`);
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED'); process.exit(failed ? 1 : 0);
