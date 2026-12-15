// New Orleans' French doors (NEW_ORLEANS_PACKS_PLAN.md, window style `french-door`): floor-length
// pairs with a fanlight and a panel at the foot, on the Creole cottages and townhouses; an older
// map's Creole types take them where they still have their old window styles.
import { boot } from './harness.mjs';
const t = await boot('nola-french-doors');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('nola-french-doors');
  w.meta.baseBiome = 'nola-quarter';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    for (const y of [0, -120]) MB.roads.addRoad({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, 'street');
  });
  const segs = MB.doc.list('roads.segments');
  const at = (y) => segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => {
    for (const side of [1, -1]) MB.zones.setZone(at(0).id, side, 'residential', 'low', { biome: 'nola-quarter' });
    for (const side of [1, -1]) MB.zones.setZone(at(-120).id, side, 'residential', 'medium', { biome: 'nola-quarter' });
  });
});
await sleep(3000);
const got = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const fd = bs.filter((b) => b.resolved.windowStyle === 'french-door');
  const mid = (b) => { const fp = b.resolved.footprint, d = b.resolved.frontDir || [0, -1], c = MB.poly.centroid(fp); let m = -1e9; for (const p of fp) m = Math.max(m, (p[0] - c[0]) * d[0] + (p[1] - c[1]) * d[1]); return [c[0] + d[0] * m, c[1] + d[1] * m]; };
  const c = fd.find((b) => /cottage/.test(b.buildingType) && Math.abs(MB.poly.centroid(b.resolved.footprint)[0]) < 150);
  return { n: bs.length, fd: fd.length, types: [...new Set(fd.map((b) => b.buildingType))], front: c ? mid(c) : null };
});
console.log(JSON.stringify(got));
check('Creole cottages and townhouses carry French doors', got.fd >= 10 && got.types.some((x) => /cottage/.test(x)) && got.types.some((x) => /townhouse/.test(x)), got);
check('the style is in the vocabulary', await W(() => MB.defaults.vocab.windowStyles.includes('french-door')), '');
await W(() => MB.view3d.setMode('full'));
if (got.front) {
  const tg = got.front, road = Math.round(tg[1] / 120) * 120, eye = [tg[0] + 5, road - (tg[1] > road ? 1 : -1) * 2];
  const dx = tg[0] - eye[0], dy = tg[1] - eye[1], dist = Math.hypot(dx, dy);
  await W(([x, y, yaw, dist]) => MB.view3d.setCamera({ x, y, z: 2.4, yaw, pitch: 4, dist }), [tg[0], tg[1], (Math.atan2(dx, dy) * 180) / Math.PI, dist]);
  await settle();
  await shot('nola-french-doors.png');
}
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  const old = { 'nfq-creole-cottage': ['double-hung-6over6'], 'nfq-creole-townhouse': ['double-hung-6over6', 'arched'], 'nfq-creole-bar': ['casement'] };
  for (const t of w.styleLibrary.buildingTypes) if (old[t.id]) t.windowStyles = old[t.id].slice();
  for (const bm of w.styleLibrary.biomes) if (/^nola-/.test(bm.id) && Array.isArray(bm.windowStyles)) bm.windowStyles = bm.windowStyles.filter((o) => o.v !== 'french-door');
  const m = MB.doc.migrate(w), get = (id) => m.styleLibrary.buildingTypes.find((t) => t.id === id).windowStyles;
  return { pack: m.styleLibrary.biomes.find((x) => x.id === 'nola-quarter').windowStyles.some((o) => o.v === 'french-door'), cottage: get('nfq-creole-cottage'), town: get('nfq-creole-townhouse'), bar: get('nfq-creole-bar'), v: m.version };
});
check('an older map\'s Creole types take French doors, unless their styles were changed', mig.pack && mig.cottage.includes('french-door') && mig.town.includes('french-door') && mig.bar.join() === 'casement', mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
