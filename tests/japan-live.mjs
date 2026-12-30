// Everything standing in Japan knows it (js/interior-kinds.js inJapan, saidIn), so its signs are in Japanese
// (js/furnish-prints.js): on a map of a Japanese pack a gas station's forecourt and the rooms of a fire station drawn in
// the designer; and on an American map none of them.
import { boot } from './harness.mjs';
const { page, open, check, done } = await boot('japan-live'), W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 60000 });
for (const [biome, jp] of [['tky-residential', true], ['suburban-midwest', false]]) {
  const ids = await W((biome) => {
    const w = MB.doc.newWorld('signs'); w.meta.baseBiome = biome; MB.doc.load(w); const D = MB.doc, B = MB.buildings, out = {};
    D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'residential'));
    D.transact('put', () => { for (const [k, x, wd, dp, type, design] of [['gas', -80, 40, 40, 'gas-station', null], ['fire', 40, 46, 50, 'civic-fire-station', 'd-fire-small']]) { const lot = { id: D.uid('l', 'lots'), polygon: [[x, 10], [x + wd, 10], [x + wd, 10 + dp], [x, 10 + dp]], front: [[x, 10], [x + wd, 10]], manual: true }; D.add('lots', lot); const b = B.create(D.get('lots', lot.id), type, true, design); const id = (b && b.id) || D.list('buildings').find((q) => q.lot === lot.id).id; out[k] = id; if (k === 'gas') { const h = D.get('buildings', id), n = Object.assign({}, h, B.retype(h, type), { manual: true, lotPlan: 1 }); D.update('buildings', id, Object.assign({}, n, { resolved: B.resolve(n) })); } } });
    return out;
  }, biome);
  await W(() => MB.interiorsLive.load()); await W(() => MB.view3d.setMode('full')); for (let i = 0; i < 100; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await W(() => MB.insideLive.all()); await page.waitForFunction((id) => { const o = MB.insideLive.of(MB.doc.get('buildings', id)); return o && o.rooms.length; }, { timeout: 60000 }, ids.fire).catch(() => {});
  const got = await W(async (ids) => {
    const D = MB.doc, f = D.get('buildings', ids.fire), g = D.get('buildings', ids.gas), o = MB.insideLive.of(f), wins = MB.view3d.buildingWins(f.id), tell = (l) => [l.length, l.filter((s) => s.jp).length], rooms = [];
    for (const r of (o && o.rooms) || []) rooms.push(...MB.insideLive.at(f, r.unit, wins).plan.pieces.filter((p) => p.spec).map((p) => p.spec)); const y = await MB.worksLive.placed(g);
    return { fire: tell(rooms), gas: tell(y ? y.specs : []), home: MB.interiorKinds.inJapan(f) };
  }, ids);
  const all = (q) => q[0] > 0 && q[1] === (jp ? q[0] : 0), where = jp ? 'in Japan' : 'in America';
  check(`the fire station's rooms ${where}: ${jp ? 'every piece says so' : 'no piece says Japan'}`, all(got.fire), got); check(`the gas station's forecourt ${where} the same`, all(got.gas), got); check('the building itself', got.home === jp, got);
  console.log(biome, JSON.stringify(got));
}
await done();
