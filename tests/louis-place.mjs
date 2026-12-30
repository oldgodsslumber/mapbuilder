// Louis' (js/louis-design.js), a palace casino, put down on a map: listed with the Las Vegas landmarks and found by search from
// anywhere, never built by zoning; on flat, sloping and tight ground its garden is all there (js/louis-carve.js), nothing stands in
// another thing, no cars, the tower's windows come one to a guest room, both ways to the roof; saved and opened again it is the same.
import { boot } from './harness.mjs';
const t = await boot('louis-place'), { page, open, check } = t, W = (fn, arg) => page.evaluate(fn, arg), wait = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const ID = 'd-lv-louis-casino';
{
  const got = await W((ID) => { const w = MB.doc.newWorld('old'); w.version = 128; w.designs = w.designs.filter((d) => d.id !== ID); w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((q) => q.id !== 'landmark-casino'); const m = MB.doc.migrate(w); return [m.designs.filter((d) => d.id === ID).length, m.styleLibrary.buildingTypes.filter((q) => q.id === 'landmark-casino').map((q) => q.fills.length)]; }, ID);
  check('an older map gets the palace and its type, no zone building it', got[0] === 1 && got[1].length === 1 && got[1][0] === 0, got);
}
// ---- the menu
await W(() => { document.querySelectorAll('#modal-root > *').forEach((e) => e.remove()); const D = MB.doc, w = D.newWorld('menu'); w.meta.baseBiome = 'coastal-new-england'; D.load(w); });
await page.click('.tool[data-tab=buildings]'); await wait(200); await page.click('#build-menu .civic-kind[data-kind=landmark]'); await wait(150); const items = () => page.$$eval('.build-card', (l) => l.map((e) => e.dataset.item)), here = await items();
check('not among another region\'s landmarks', !here.some((i) => i.includes('louis')), here); await page.type('#build-search', 'palace casino'); await wait(250); check('the search finds it from there', (await items()).some((i) => i.includes('louis')), await items());
await page.$eval('#build-search', (e) => { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); }); const lv = await page.$$eval('#build-region option', (l) => l.map((e) => e.value).find((v) => /^lv/.test(v))); await page.select('#build-region', lv); await wait(200); check('it is one of the Las Vegas landmarks', (await items()).some((i) => i.includes('louis')), [lv, await items()]); await page.keyboard.press('Escape');
// ---- on the ground
const put = (LW, LD, slope) => W(([ID, LW, LD, slope]) => {
  const D = MB.doc, B = MB.buildings, w = D.newWorld('louis'); D.load(w); let id;
  if (slope) { const Tn = MB.terrain; Tn.ensure(); const N = Tn.N, c = Tn.cell(), e = Tn.extent(), Z = Tn.heights().slice(), sea = Tn.seaLevel(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Z[j * N + i] = sea + 25 + (e[1] + j * c) * slope + (e[0] + i * c) * slope * 0.3; Tn.setBase(Z); Tn.version++; }
  D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential'));
  D.transact('put', () => { const q = [[LW / 2, 5], [LW / 2, 5 + LD], [-LW / 2, 5 + LD], [-LW / 2, 5]], lot = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', lot); id = B.create(D.get('lots', lot.id), 'landmark-casino', true, ID).id; });
  const b = D.get('buildings', window.SC = id), s = b.resolved.shore || {}, pad = MB.furniture.pad(b), sum = (k) => (s.areas || []).filter((a) => a.kind === k).length, lot = D.get('lots', b.lot).polygon, hit = [], hard = (s.areas || []).filter((a) => !/lawn/.test(a.kind)).map((a) => a.rect);
  for (const p of [...(pad.trees || []), ...(pad.lights || [])]) if (hard.some((q) => p.u > q[0] && p.u < q[2] && p.v > q[1] && p.v < q[3])) hit.push(p);
  // (nothing of the street's in front of a drive: its trees, poles, lamps)
  const seg = D.list('roads.segments')[0], F = MB.furniture, st = [...MB.treegen.forSeg(seg), ...F.polesOn(seg), ...F.streetPropsOn(seg)].filter((q) => Number.isFinite(q.x)), wo = MB.shorePlan.world(s), way = (s.areas || []).filter((q) => q.kind === 'driveway').map((q) => q.rect), before = st.filter((q) => way.some((w) => { const p = wo((w[0] + w[2]) / 2, w[1]); return Math.abs(q.x - p[0]) < (w[2] - w[0]) / 2 + 0.4 && q.y > 0; })).map((q) => [q.x, q.y]);
  // (the ground as graded: under the palace, at the curb, and each way in from one to the other)
  const T = MB.terrain, hz = (p) => (T.exists() ? T.groundAt(p[0], p[1]) : 0), ft = b.resolved.footprint.map(hz), ramps = (s.flats || []).filter((q) => q.z1 != null).map((q) => { const v = q.poly.map((p) => (p[0] - s.o[0]) * s.v[0] + (p[1] - s.o[1]) * s.v[1]); return (q.z1 - q.z) / (Math.max(...v) - Math.min(...v)); }), curb = way.map((w) => hz(wo((w[0] + w[2]) / 2, w[1])));
  return { street: st.length, before, base: s.base, ground: [Math.min(...ft), Math.max(...ft)], curb, ramps, flag: b.flag || null, palace: !!s.palace, notes: s.notes, n: Object.fromEntries(['court', 'fountain', 'parterre', 'statue', 'lamp', 'gate pier', 'railing', 'loading', 'driveway'].map((k) => [k, sum(k)])), stalls: (s.stalls || []).length, easy: (s.stalls || []).filter((q) => q.accessible).length, cars: pad.props.filter((q) => /car|truck|van|bus/.test(q.t)).length, hit, on: b.resolved.footprint.every((p) => MB.geom.pointInPoly(lot, p[0], p[1])), secs: b.resolved.sections.map((q) => [q.name, q.z, q.floors]) };
}, [ID, LW, LD, slope]);
const a = await put(86, 86); check('it stands on its lot with all of its garden', !a.flag && a.palace && a.on && a.notes && !a.notes.length && a.n.court === 1 && a.n.fountain === 1 && a.n.parterre >= 2 && a.n.statue >= 2 && a.n.lamp >= 4 && a.n['gate pier'] >= 4 && a.n.loading === 1 && a.n.driveway === 2, a); check('parking down its side, two places by the side door for whoever needs one', a.stalls >= 34 && a.easy === 2, a); check('no cars anywhere', a.cars === 0, a.cars); check('no tree or lamp in a drive, a walk or a bed', !a.hit.length, a.hit);
check('the tower on the palace, both ways to the roof on the tower', a.secs.length === 3 && Math.abs(a.secs[0][1] - 11) < 0.01 && a.secs[0][2] === 8 && a.secs.slice(1).every((q) => Math.abs(q[1] - 38.2) < 0.01), a.secs);
// (its shape as drawn: the windows, and how much of it there is)
const drawn = await W(() => { const b = MB.doc.get('buildings', window.SC); return MB.view3d.cookbookReady().then(() => { const p = MB.view3d.buildingParts(b), w = p.wins, g0 = b.resolved.shore.base, up = w.filter((q) => q.z > g0 + 11.5 && q.z < g0 + 38); return { tris: p.pos.length / 9, wins: w.length, up: up.length, doors: w.filter((q) => q.role != null).length, nan: p.pos.some((v) => !Number.isFinite(v)), high: p.pos.reduce((m, v, i) => (i % 3 === 1 && v > m ? v : m), -1e9) }; }); });
check('a window for each of 11 bays on 8 floors, front and back', drawn.up >= 11 * 8 * 2 && drawn.up < 11 * 8 * 2 + 40, drawn); check('sound geometry, not too much of it', !drawn.nan && drawn.tris < 300000 && drawn.high > 46 && drawn.high < 70, drawn);
// ---- saved and opened again
const again = await W(async () => { const D = MB.doc, of = () => JSON.stringify(D.list('buildings').map((b) => b.resolved)), one = of(), g = () => { const p = MB.view3d.buildingParts(D.list('buildings')[0]); return MB.buildings.hash(p.pos.map((v) => v.toFixed(3)).join()); }, h1 = g(), save = JSON.stringify(D.world); D.load(JSON.parse(save)); const two = of(), h2 = g(); return [one === two, h1 === h2, save.length]; }); check('saved and opened again it is the same to the last piece', again[0] && again[1], again);
// ---- zoning never builds it
const zoned = await W(() => { const T = MB.doc.list('styleLibrary.buildingTypes').find((q) => q.id === 'landmark-casino'); return (T.fills || []).length; }); check('no zone builds it', zoned === 0, zoned);
// ---- tight ground
const s1 = await put(76, 80); check('on a tighter lot: no flag, its fountain, its dock, still parking', !s1.flag && s1.on && s1.n.court === 1 && s1.n.fountain === 1 && s1.n.loading === 1 && s1.stalls >= 10, s1); const s2 = await put(62, 58); check('on the tightest: the palace, a court, a bed each side', !s2.flag && s2.on && s2.n.court === 1 && s2.n.parterre >= 2 && s2.stalls === 0, s2);
// ---- the street before its gates
check('no tree, pole or lamp of the street before a drive', a.street > 4 && !a.before.length, [a.street, a.before]);
// ---- a slope: up from the street, and down from it
for (const g of [0.03, 0.06, -0.04]) { const q = await put(86, 86, g); check('on ground that ' + (g > 0 ? 'climbs' : 'falls') + ' ' + Math.abs(g * 100) + ' in 100: stands, all of its garden, no drive too steep', !q.flag && q.palace && q.on && !q.notes.length && q.n.parterre >= 2 && q.ramps.length === 2 && q.ramps.every((k) => Math.abs(k) < 0.13) && q.curb.some((z) => Math.abs(z - q.base) > 0.2) && q.ground[0] > q.base - 0.15 && q.ground[1] < q.base + 0.15 && !q.before.length, q); }
// ---- each palace its own garden pieces: every look comes up, the same one for the same seed
const looks = await W(async () => { const out = {}, L = MB.louis3d.LOOKS; for (const k in L) out[k] = L[k].length; const b = MB.doc.list('buildings')[0], v = new Set(), n = () => { const p = MB.view3d.buildingParts(b); return p.pos.length; }; for (let s = 1; s <= 6; s++) { MB.doc.transact('s', () => MB.doc.update('buildings', b.id, { seed: s })); v.add(n()); } return { out, v: v.size }; });
check('four looks of each piece', Object.values(looks.out).every((n) => n >= 4) && looks.v >= 4, looks);
await t.done();
