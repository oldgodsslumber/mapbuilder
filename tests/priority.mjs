// Priority (INTERIORS_GUIDE.md 1.7i): each kind with a list in I.TIERS (js/interior-kinds.js) is built
// from its smallest room to a large one, and must always hold what it cannot do without, hold what is
// expected of it from that size up, keep its roomy extras to rooms big enough for them (and, with --wide, use them
// in some of those), and come out with no layout fault.
// Run: node tests/priority.mjs [kind ...] [--wide]   (a kind: office:realtor; --wide: every size)
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console }; vm.createContext(ctx);
for (const f of [...files, 'js/interior-kinds.js', 'js/interiors.js']) if (fs.existsSync(path.join(APP, f))) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors, args = process.argv.slice(2), wide = args.includes('--wide'), named = args.filter((a) => !a.startsWith('--'));
const SIZES = wide ? [4, 5, 6, 7, 8, 10, 12, 15].flatMap((W) => [6, 8, 11, 14, 17].map((D) => [W, D])) : [[4, 6], [5, 8], [6, 10], [6.5, 14], [8, 11], [12, 9], [10, 14], [15, 17]];
let failed = 0;
for (const id of Object.keys(I.TIERS).filter((k) => !named.length || named.includes(k))) {
  const T = I.TIERS[id], [recipe, venue] = id.split(':'), bad = [], had = {}, rows = {}, min = Math.max(15, ((I.VENUES[recipe] || {})[venue] || {}).minArea || 0), jp = /:(jp|sakaya|pachinko)$/.test(id);
  let n = 0;
  // (from its own minimum: a smaller room is never given to it)
  for (const [W, D] of SIZES.filter(([a, b]) => a * b >= min)) for (let k = 0; k < (wide ? 3 : /^office:(realtor|tax)/.test(id) ? 4 : 1); k++) {
    const seed = 77 + k * 7919 + Math.round(W * 31) + D + (wide ? 0 : Math.round(W)) * 7919, at = `${W}x${D} seed ${seed}`;
    const p = I.plan({ recipe, venue: venue || undefined, region: jp ? 'jp' : 'us', look: jp ? 'jp-urban' : 'suburban', W, D, H: 3.3, seed, door: { x: +(W * [0.25, 0.5, 0.75][k % 3]).toFixed(2), w: 1 } }); n++;
    const R = I.rolesOf(p), row = rows[`${W}x${D}`] = rows[`${W}x${D}`] || {};
    for (const l of I.tierLacks(p)) bad.push(`${at}: lacks ${l}`);
    for (const q of I.problems(p)) bad.push(`${at}: ${q}`);
    for (const t of T.roomy || []) if (R.has(t.role)) { had[t.role] = (had[t.role] || 0) + 1; if (W * D < t.from) bad.push(`${at}: a ${t.role} in ${W * D} m2 (from ${t.from})`); }
    for (const r of [...(T.roomy || []).map((t) => t.role), 'sofa', 'front desk']) row[r] = (row[r] || 0) + R.has(r);
    row.desks = (row.desks || 0) + p.pieces.filter((q) => q.role === 'desk' && !q.inRoom).length;
  }
  // (a rare one may miss a short run: asked of the wide one only)
  if (wide) for (const t of T.roomy || []) if (!had[t.role]) bad.push(`no room of any size has a ${t.role}`);
  if (wide || args.includes('--table')) console.table(rows);
  console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${id}: ${n} rooms, ${bad.length} faults`);
  for (const b of bad.slice(0, 12)) console.log('   ' + b);
  if (bad.length) failed++;
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
