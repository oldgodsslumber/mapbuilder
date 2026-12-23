// What stands on each lot stays as it was placed (js/lot-bake.js): saved with the map, read back the
// same, shown by a newer version of the app that would lay the lots out another way, worked out again
// only where something it depends on is edited, and back as saved on undo.
import { boot } from './harness.mjs';
const t = await boot('lot-kept'); const { page, open, check } = t; const W = (f, a) => page.evaluate(f, a);
await open();
const r = await W(async () => {
  const D = MB.doc, LB = MB.lotBake, out = {}, J = JSON.stringify;
  const packs = ['northeast-colonial', 'suburban-midwest', 'nola-garden', 'tky-residential', 'desert-southwest', 'jh-valley', 'rural-farmland'].filter((p) => MB.buildings.biome(p) && MB.buildings.biome(p).id === p);
  const w = D.newWorld('y'); w.meta.baseBiome = 'northeast-colonial'; D.load(w);
  D.transact('m', () => packs.forEach((p, i) => { MB.roads.addRoad({ kind: 'free', x: -160, y: i * 160 }, { kind: 'free', x: 160, y: i * 160 }, null, i % 2 ? 'collector-road' : 'residential-street'); }));
  D.transact('cross', () => { for (const y of [80, 240]) { MB.roads.addRoad({ kind: 'free', x: -160, y }, { kind: 'free', x: 160, y }, null, 'residential-street'); } MB.roads.addRoad({ kind: 'free', x: 0, y: 40 }, { kind: 'free', x: 0, y: 280 }, null, 'residential-street'); });
  D.transact('p', () => ['common', 'garden', 'cemetery', 'fieldhouse'].forEach((k, i) => D.add('greenery', { id: 'g' + i, kind: 'park', layout: k, polygon: [[400 + i * 150, 0], [520 + i * 150, 0], [520 + i * 150, 110], [400 + i * 150, 110]] })));
  D.transact('z', () => { for (const s of D.list('roads.segments')) { const p = packs[Math.min(packs.length - 1, Math.round(MB.roads.geo(s).poly[0][1] / 160))]; MB.zones.setZone(s.id, 1, 'residential', 'low', { biome: p }); MB.zones.setZone(s.id, -1, D.list('zones').length % 4 === 1 ? 'industrial' : 'commercial', 'low', { biome: p }); } });
  const K = { yard: (b) => MB.furniture.yard(b), pad: (b) => MB.furniture.pad(b), club: (b) => MB.furniture.club(b), dress: (b) => MB.furniture.dress(b), extras: (b) => MB.yard.extras(b), garden: (b) => MB.garden.of(b), services: (b) => MB.interiorKinds.servicesOf(b), trees: (b) => MB.treegen.forBuilding(b) };
  const Fu = MB.furniture, KS = { poles: (s) => Fu.polesOn(s), streettrees: (s) => MB.treegen.forSeg(s), arrows: (s) => Fu.arrowPolesOn(s), snow: (s) => Fu.snowFencesOn(s), props: (s) => Fu.streetPropsOn(s), fixtures: (s) => Fu.roadFixturesOn(s), corner: (s) => Fu.cornerPropsOn(s.id) };
  const bs = () => D.list('buildings');
  const shot = () => { const m = {}; for (const b of bs()) for (const k in K) { const v = K[k](b); m[b.id + ' ' + k] = v ? J(LB.freeze(v)) : null; } for (const s of D.list('roads.segments')) for (const k in KS) m[s.id + ' ' + k] = J(LB.freeze(KS[k](s))); for (const g of D.list('greenery')) m[g.id + ' layout'] = J(LB.freeze(MB.parks.layout(g))); return m; };
  const diff = (a, b) => Object.keys(Object.assign({}, a, b)).filter((k) => a[k] !== b[k]);
  // every value the same after being saved and read: plain data to the last digit, its frames' points
  const same = (a, b, path, bad) => {
    if (bad.length > 5) return;
    if (typeof a === 'function') { if (typeof b !== 'function') { bad.push(path + ' lost'); return; } for (const [u, v] of [[0, 0], [3.7, -2.1], [11, 25]]) { const p = path.endsWith('local') ? a([u, v]) : a(u, v), q = path.endsWith('local') ? b([u, v]) : b(u, v); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) bad.push(path + ' off'); } return; }
    if (a === undefined && b === undefined) return;
    if (a && typeof a === 'object') { if (!b || typeof b !== 'object') { bad.push(path); return; } if (path.endsWith('.seg')) { if (a !== b) bad.push(path); return; } if (!Array.isArray(a) && Object.getPrototypeOf(a) !== Object.prototype) { bad.push(path + ' ' + a.constructor.name); return; } for (const k of Object.keys(a)) if (a[k] !== undefined) same(a[k], b[k], path + '.' + k, bad); return; }
    if (a !== b && !(a === 0 && b === 0)) bad.push(path + ' ' + a + ' ' + b);
  };
  out.kinds = {}; out.bad = [];
  for (const b of bs()) for (const k in K) { const v = K[k](b); if (!v) continue; out.kinds[k] = (out.kinds[k] || 0) + 1; same(v, LB.thaw(JSON.parse(J(LB.freeze(v)))), k, out.bad); }
  for (const s of D.list('roads.segments')) for (const k in KS) { const v = KS[k](s); if (!v.length) continue; out.kinds[k] = (out.kinds[k] || 0) + 1; same(v, LB.thaw(JSON.parse(J(LB.freeze(v)))), k, out.bad); }
  for (const g of D.list('greenery')) { const v = MB.parks.layout(g); if (!v) continue; out.kinds.layout = (out.kinds.layout || 0) + 1; same(v, LB.thaw(JSON.parse(J(LB.freeze(v)))), 'layout', out.bad); }
  out.n = bs().length;
  let t0 = performance.now(); out.saved = await LB.save(); out.saveMs = Math.round(performance.now() - t0); out.stats = J(LB.stats); out.chunks = D.world.lotBake.chunks.length;
  t0 = performance.now(); await LB.save(); out.againMs = Math.round(performance.now() - t0);
  const first = shot(), file = J(D.world);
  out.refs = D.world.lotBake.chunks.every((c) => MB.mappy.refsOf(D.world).has(c));
  // a newer version of the app: other gardens, other yards (another random stream)
  const real = MB.util.mulberry32; MB.util.mulberry32 = (s) => real((s ^ 0x5bd1e995) >>> 0); LB.made = 'newer';
  const load = async () => { const m = D.migrate(JSON.parse(file)); await LB.open(m); D.load(m); };
  { const m = D.migrate(JSON.parse(file)); delete m.lotBake; await LB.open(m); D.load(m); out.newer = diff(first, shot()).length; } // (what it would have done)
  t0 = performance.now(); await load(); out.openMs = Math.round(performance.now() - t0);
  out.kept = diff(first, shot()).slice(0, 5);
  const one = bs()[0]; out.same = Object.keys(K).every((k) => K[k](one) === K[k](one));
  // an edit: one house's garden rolled again; undone
  const g = bs().find((b) => MB.garden.of(b));
  MB.buildings.setOverride([g], 'wallColor', '#abcdef'); out.color = diff(first, shot()).length; D.undo();
  D.update('buildings', g.id, { yard: Object.assign({}, g.yard, { garden: 7 }) });
  out.edit = diff(first, shot()).map((k) => k.split(' ')); out.g = g.id; D.undo(); out.undo = diff(first, shot()).length;
  // saved by the newer one and opened again: still as placed
  await LB.save(); const f2 = J(D.world); { const m = D.migrate(JSON.parse(f2)); LB.made = 'newest'; await LB.open(m); D.load(m); } MB.util.mulberry32 = (s) => real((s ^ 0x1234567) >>> 0);
  out.third = diff(first, shot()).length;
  // edited at once on opening, before anything was drawn
  MB.util.mulberry32 = (s) => real((s ^ 0x5bd1e995) >>> 0); LB.made = 'newer'; await load();
  D.update('buildings', g.id, { yard: { garden: 7 } }); const e2 = diff(first, shot()).map((k) => k.split(' ')); out.early = e2.length && e2.every((q) => q[0] === g.id);
  MB.util.mulberry32 = real;
  return out;
});
console.log(JSON.stringify(r));
check('lots of every kind', r.n > 60 && ['yard', 'pad', 'dress', 'extras', 'garden', 'services', 'trees', 'poles', 'streettrees', 'props', 'fixtures', 'corner', 'layout'].every((k) => r.kinds[k] > 2), r.kinds);
check('each the same saved and read back', !r.bad.length, r.bad);
check('saved in the map, where its file carries it', r.saved && r.chunks > 0 && r.refs, r.stats);
check('a newer version would lay many out another way', r.newer > 20, r.newer);
check('and shows every one as it was placed', !r.kept.length && r.same, r.kept);
check('a wall painted: every lot as placed', r.color === 0, r.color);
check('one garden rolled again: that lot only', r.edit.length > 0 && r.edit.every((q) => q[0] === r.g), r.edit);
check('undone: as placed', r.undo === 0, r.undo);
check('saved by the newer version, opened by one newer still: as placed', r.third === 0, r.third);
check('an edit before anything is drawn holds', r.early, r.early);
await t.done();
