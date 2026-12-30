// Farms laid out as areas in the app (js/farm-rules.js, farm-carve.js, farm-plan.js): every sort of farm, zoned fresh, has
// its house, its barnyard, its fields and pens where the plan has them; nothing stands in anything else; a farm from
// before (no b.farmPlan) keeps its old layout.
//   node tests/farm-layouts.mjs [type,type..]   pictures of each in tests/out
import { boot } from './harness.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : null, t = await boot('farm-layouts' + (only ? '-' + only[0] : '')); const { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let ne = 0; page.on('pageerror', (e) => ne++ < 5 && console.log('ERR', (e.stack || e.message).slice(0, 500)));
const settle = async () => { await wait(300); for (let i = 0; i < 90; i++) { await wait(200); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; } await wait(500); };
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const SETS = { 'northeast-colonial': ['farm-orchard', 'farm-pumpkins', 'farm-christmas-trees', 'farm-berries', 'farm-nursery', 'farm-hay'], 'rural-farmland': ['rfl-grain-farm'], 'jh-valley': ['jhv-ranch', 'jhv-dude-ranch'], 'rj-satoyama': ['rjs-paddy-farm', 'rjs-orchard', 'rjs-tea-farm'], 'rj-snow-country': ['rjy-farm'], 'oki-village': ['okv-cane-farm'] };
const PIX = !!only;
for (const types of Object.values(SETS)) for (const type of types) {
  if (only && !only.includes(type)) continue;
  const r = await W((type) => {
    MB.view3d.setMode('off'); const D = MB.doc, B = MB.buildings, w = D.newWorld('w'); const pack = D.newWorld('q') && ((MB.doc.world.styleLibrary.buildingTypes.find((q) => q.id === type) || {}).fills || [])[0]; w.meta.baseBiome = (pack && pack.biome) || 'northeast-colonial'; D.load(w);
    D.transact('m', () => { for (let i = 0; i < 2; i++) MB.roads.addRoad({ kind: 'free', x: -420, y: -i * 520 }, { kind: 'free', x: 420, y: -i * 520 }, null, 'residential-street'); });
    D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'low', { biome: null }); });
    const farms = D.list('buildings').filter((b) => (D.get('lots', b.lot) || {}).land === 'farm'); D.transact('k', () => farms.forEach((b) => D.update('buildings', b.id, B.retype(b, type))));
    const out = { type, pack: w.meta.baseBiome, n: farms.length, planned: 0, kinds: {}, bad: [], at: [] }, over = (a, b, e) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
    for (const b0 of farms) {
      const b = D.get('buildings', b0.id), lot = D.get('lots', b.lot), f = B.frontFrame(lot), pl = b.resolved.farm, y = MB.furniture.yard(b); if (!pl) { out.bad.push('no plan'); continue; } if (!y) { out.bad.push('no yard'); continue; }
      out.planned++; out.kinds[pl.farm] = (out.kinds[pl.farm] || 0) + 1; const box = (p) => { const e = f.ext(p); return [e.u0, e.v0, e.u1, e.v1]; }, blds = [['main', box(b.resolved.footprint)], ...b.resolved.sections.map((s) => [s.id, box(s.footprint)])];
      for (let i = 0; i < blds.length; i++) for (let j = i + 1; j < blds.length; j++) if (over(blds[i][1], blds[j][1], 0.05)) out.bad.push(`${blds[i][0]} in ${blds[j][0]}`);
      for (const [id, q] of blds) for (const l of pl.areas.filter((a) => a.kind === 'lane' || a.kind === 'track')) if (over(q, l.rect, 0.05)) out.bad.push(`${id} on the ${l.kind}`);
      for (const c of y.crops) { const p = [c.u, c.v]; for (const [id, q] of blds) if (p[0] > q[0] && p[0] < q[2] && p[1] > q[1] && p[1] < q[3]) out.bad.push(`${c.species} in ${id}`); if (!MB.geom.pointInPoly(lot.polygon, ...y.world(...p))) out.bad.push(`${c.species} off the lot`); }
      const FLAT = new Set(['farmpond', 'ricerow', 'channel']); for (const o of y.props) { const a = (o.along ? o.w : o.len) / 2, d = (o.along ? o.len : o.w) / 2, q = [o.u - a, o.v - d, o.u + a, o.v + d]; for (const [id, r2] of blds) if (over(q, r2, 0.12) && !FLAT.has(o.t)) out.bad.push(`${o.t} in ${id}`); for (const l of pl.areas.filter((z) => z.kind === 'lane')) if (over(q, l.rect, 0.3)) out.bad.push(`${o.t} on the lane`); }
      if (y.fields.length < 5) out.bad.push('few fields'); const house = b.resolved.sections.find((s) => s.id === 'farmhouse'); if (!house) out.bad.push('no house');
      const c = y.world((pl.room[0] + pl.room[1]) / 2, pl.room[2] / 2), fr = y.world((pl.room[0] + pl.room[1]) / 2, -1), hc = pl.areas.find((a) => a.kind === 'house').rect, ct = pl.areas.find((a) => a.kind === 'court').rect;
      out.at.push({ id: b.id, farm: pl.farm, plan: pl.plan, c, fr, deep: pl.room[2], wide: pl.room[1] - pl.room[0], h: y.world((hc[0] + hc[2]) / 2, hc[1]), ct: y.world((ct[0] + ct[2]) / 2, (ct[1] + ct[3]) / 2), lane: y.world((y.gate.u0 + y.gate.u1) / 2, 2), props: y.props.length, crops: y.crops.length, pens: y.pens.length });
    }
    out.bad = Object.entries(out.bad.reduce((a, q) => ((a[q] = (a[q] || 0) + 1), a), {})).map(([k, n]) => `${k} x${n}`); return out;
  }, type);
  console.log(type, r.pack, JSON.stringify(r.kinds), 'props', r.at.map((q) => q.props).join(' '), 'pens', r.at.map((q) => q.pens).join(' '));
  check(`${type}: every farm laid out by its plan, nothing standing in anything else`, r.n > 2 && r.planned === r.n && !r.bad.length, r.bad.slice(0, 12));
  if (!PIX || !r.at.length) continue;
  await W(() => { MB.view3d.setMode('full'); MB.view3d.setHour(14.5); }); const q = r.at[r.at.length >> 1], look = async (x, y, z, tx, ty, tz, name) => { const yaw = (Math.atan2(tx - x, ty - y) * 180) / Math.PI, p = (Math.atan2(tz - z, Math.hypot(tx - x, ty - y)) * 180) / Math.PI; for (let i = 0; i < 2; i++) { await W((a) => MB.view3d.lookAt(...a), [x, y, z, yaw, p]); await settle(); } const clip = await W(() => { const c = document.querySelector('.v3-canvas').getBoundingClientRect(); return { x: c.left, y: c.top + 48, width: c.width, height: c.height - 80 }; }); await page.screenshot({ path: new URL(`./out/fl-${type}-${name}.png`, import.meta.url).pathname.replace(/^\/(?=[A-Z]:)/i, ''), clip }); };
  const dx = q.fr[0] - q.c[0], dy = q.fr[1] - q.c[1], L = Math.hypot(dx, dy), n = [dx / L, dy / L], s = [-n[1], n[0]];
  await look(q.fr[0] + n[0] * 45 + s[0] * 40, q.fr[1] + n[1] * 45 + s[1] * 40, 95, q.c[0], q.c[1], 0, 'air');
  await look(q.lane[0] + n[0] * 9, q.lane[1] + n[1] * 9, 3.2, q.ct[0], q.ct[1], 2, 'road');
  await look(q.ct[0] + n[0] * 26 + s[0] * 14, q.ct[1] + n[1] * 26 + s[1] * 14, 12, q.ct[0], q.ct[1], 1, 'yard');
}
// ---- one from before keeps the old layout
const old = await W(() => { const D = MB.doc, B = MB.buildings, b = D.list('buildings').find((q) => q.farmPlan); const id = b.id; delete b.farmPlan; b.resolved = B.resolve(b); const y = MB.furniture.yard(b); return { farm: !!b.resolved.farm, stead: !!b.resolved.farmstead, court: !!(y && y.court) }; });
check('a farm from before has its old layout', !old.farm && old.stead && old.court, old);
await t.done();
