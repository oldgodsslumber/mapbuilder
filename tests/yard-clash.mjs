// Every region whose homes have planned yards (js/home-plan.js, js/niwa.js), on that region's own residential streets, put
// through the clash audit the region tests use (lib-clash.mjs): nothing in a yard stands in the house, on the paving, over
// the lot line or in another thing. A region with no test of its own is covered here, and before its own test runs.
//   node tests/yard-clash.mjs [--biome a,b] [--part 1/3]
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] || '' : ''; }, one = arg('biome'), part = arg('part');
const t = await boot('yard-clash' + (part ? '-' + part[0] : '')), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms)); page.setDefaultTimeout(0);
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
let biomes = one ? one.split(',') : await W(() => { const H = MB.homeRules.HOUSES, N = MB.niwa.HOMES; return [...new Set(MB.defaults.styleLibrary().buildingTypes.filter((q) => H[q.id] || N[q.id]).flatMap((q) => q.fills.map((f) => f.biome)).filter(Boolean))].sort(); });
check('regions with planned yards', biomes.length > 0, biomes.length);
if (part) { const [i, n] = part.split('/').map(Number); biomes = biomes.filter((_, k) => k % n === i - 1); }
for (const biome of biomes) {
  await W((biome) => {
    MB.view3d.setMode('off'); const D = MB.doc, w = D.newWorld('yards'); w.meta.baseBiome = biome; D.load(w); const Tn = MB.terrain; Tn.ensure(); const N = Tn.N, c = Tn.cell(), e = Tn.extent(), Z = Tn.heights().slice(), sea = Tn.seaLevel(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Z[j * N + i] = sea + 20 + Math.max(0, e[1] + j * c - 60) * 0.05; Tn.setBase(Z); Tn.version++;
    const K = ['low', 'medium', 'estate', 'high']; D.transact('map', () => K.forEach((z, i) => MB.roads.addRoad({ kind: 'free', x: -120, y: i * 160 - 240 }, { kind: 'free', x: 120, y: i * 160 - 240 }, null, 'residential')));
    D.transact('zones', () => D.list('roads.segments').forEach((s) => { const z = K[Math.round((MB.roads.geo(s).poly[0][1] + 240) / 160)]; for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'residential', z, { biome }); }));
  }, biome);
  let n = -1; for (let i = 0; i < 40; i++) { await sleep(500); const m = await W(() => MB.doc.list('buildings').length); if (m && m === n) break; n = m; }
  const a = await clashAudit(page); check(`${biome}: nothing in ${a.houses} yards stands in anything else`, a.houses > 0 && clashOk(a), clashOk(a) ? a.houses : clashBad(a));
}
await t.done();
