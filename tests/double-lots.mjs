// Double lots (js/zones.js Z.bigDeal): along a new street they come as often as the types made for them weigh in the
// zone, not by the block (a street of nothing but pachinko halls), and where only one type is made for one no two stand
// side by side; a zone from an older map (no zone.deal) keeps the lots it had; one rezoned takes the new deal.
import { boot } from './harness.mjs';
const t = await boot('double-lots');
const { page, open, check } = t;
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const lay = (use, density, biome, old) => page.evaluate(async ([use, density, biome, old]) => {
  const w = MB.doc.newWorld('deal'), R = MB.roads, D = MB.doc, wait = (ms) => new Promise((q) => setTimeout(q, ms));
  D.load(w);
  D.transact('map', () => { for (let i = 0; i < 5; i++) R.addRoad({ kind: 'free', x: -200, y: i * 250 }, { kind: 'free', x: 200, y: i * 250 }, null, 'jp-street'); });
  D.transact('zones', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, use, density, { biome }); });
  if (old) D.transact('old', () => { for (const z of D.list('zones')) D.update('zones', z.id, { deal: undefined }); });
  await wait(1800);
  const row = () => { const out = {}; for (const l of D.list('lots')) if (l.zone && l.front) (out[l.zone] = out[l.zone] || []).push([l.front[0][0] + l.front[1][0], !!l.big]); return Object.entries(out).map(([z, q]) => [z, q.sort((a, b) => a[0] - b[0]).map((e) => e[1])]); };
  const rows = row(), flat = rows.flatMap((r) => r[1]); let run = 0;
  for (const [, r] of rows) { let k = 0; for (const b of r) { k = b ? k + 1 : 0; run = Math.max(run, k); } }
  // (as the old rule cut them: each zone's roll by its own hash)
  const want = rows.every(([id, r]) => { const z = D.get('zones', id), n = Math.round(MB.zones.cellsOf(R.seg(z.segment)).L / MB.zones.spec(z.use, z.density, biome).width); const e = []; for (let i = 0; i < n; i++) { const b = i + 1 < n && (MB.buildings.hash(id + '|big|' + i) >>> 0) / 4294967296 < 0.3; e.push(b); if (b) i++; } return JSON.stringify(e) === JSON.stringify(r) || JSON.stringify(e.reverse()) === JSON.stringify(r); });
  const deals = D.list('zones').map((z) => z.deal), z0 = D.list('zones')[0];
  D.transact('re', () => MB.zones.retype(z0, { density: density === 'low' ? 'medium' : 'low' }));
  return { n: flat.length, share: +(flat.filter(Boolean).length / flat.length).toFixed(3), run, asOld: want, deals: [...new Set(deals)], after: D.get('zones', z0.id).deal };
}, [use, density, biome, old]);
const pach = await lay('commercial', 'medium', 'tky-ekimae');
check('new station-front streets: pachinko halls about one building in ten, never two side by side', pach.n > 200 && pach.share > 0.04 && pach.share < 0.15 && pach.run === 1, pach);
const tower = await lay('commercial', 'high', 'tky-ekimae');
check('a zone with several types for double lots: under a third of the lots, not whole blocks', tower.share > 0.1 && tower.share < 0.42 && tower.run <= 8, tower);
const old = await lay('commercial', 'medium', 'tky-ekimae', true);
check('a zone from an older map keeps the lots it was laid out with', old.asOld && old.deals.length === 1 && old.deals[0] == null, old);
check('and takes the new deal once it is rezoned', old.after === 2, old);
await t.done();
