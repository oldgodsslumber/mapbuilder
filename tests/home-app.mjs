// A home's yard laid out as areas (js/home-plan.js, js/home-yard.js, js/home-3d.js) in the app: a new house has one,
// its driveway, garage, trees, fences and gates follow it, it is the same every time, saved and loaded it holds, and a
// house made before keeps the yard it had. A person walks from the street through the gates.
//   node tests/home-app.mjs [--shots dir] [--walk]
import path from 'path';
import { boot } from './harness.mjs';
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] || true : ''; }, dir = arg('shots'), walk = process.argv.includes('--walk');
const t = await boot('home-app' + (walk ? '-walk' : dir ? '-shots' : '')), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const D = MB.doc, w = D.newWorld('homes'); w.meta.baseBiome = 'coastal-new-england'; D.load(w); const Tn = MB.terrain; Tn.ensure(); const N = Tn.N, c = Tn.cell(), e = Tn.extent(), Z = Tn.heights().slice(), sea = Tn.seaLevel();
  // (three streets: one on level ground, one on a slope, one with the sea behind it)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = e[0] + i * c, y = e[1] + j * c, s = 247 + 4 * Math.sin(x / 23); Z[j * N + i] = sea + (y > s ? Math.max(-3, (s - y) * 0.3) : y > 150 ? Math.min(5, 0.6 + (s - y) * 0.2) : 5 + Math.max(0, -y - 60) * 0.09); }
  Tn.setBase(Z); Tn.version++;
  D.transact('map', () => { for (const [y, x] of [[0, 170], [-190, 130], [212, 150]]) MB.roads.addRoad({ kind: 'free', x: -x, y }, { kind: 'free', x, y }, null, 'residential'); });
  D.transact('zones', () => { D.list('roads.segments').forEach((s, i) => { for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'residential', i === 2 ? (sd > 0 ? 'low' : 'estate') : i ? 'estate' : sd > 0 ? 'low' : 'medium', { biome: 'coastal-new-england' }); }); });
});
await sleep(2500);
const state = () => W(() => {
  const B = MB.buildings, F = MB.furniture, G = MB.geom, o = [];
  for (const b of MB.doc.list('buildings')) {
    const H = b.resolved && b.resolved.home, ty = B.type(b.buildingType); if (!MB.homeRules.HOUSES[b.buildingType]) continue; const lot = MB.doc.get('lots', b.lot), f = B.frontFrame(lot), bad = [], q = { id: b.id, type: b.buildingType, home: !!H, flag: b.flag || null, bad }; o.push(q); if (!H) continue;
    const dr = F.dress(b), a = H.areas, d = a.find((x) => x.kind === 'driveway' && !x.turn), g = MB.garden.of(b), gar = b.resolved.garage; q.key = JSON.stringify(H); q.kinds = a.map((x) => x.kind); q.notes = H.notes; q.closed = H.lines.closed; q.gates = H.edges.filter((e) => e.kind === 'gate').length; q.props = g ? g.props.length : 0; q.gateProps = g ? g.props.filter((p) => p.k === 'gate').length : 0;
    if (!!d !== !!dr.drive || (d && Math.abs(dr.drive.u0 - d.rect[0]) > 0.02)) bad.push('the driveway is not where the plan has it');
    const pg = a.find((x) => x.kind === 'garage'); if (!!pg !== !!(gar && gar.kind === 'detached')) bad.push('the garage does not follow the plan'); else if (pg) { const e = f.ext(gar.polygon); if (Math.abs(e.u0 - pg.rect[0]) + Math.abs(e.v1 - pg.rect[3]) > 0.1) bad.push('the garage stands somewhere else'); }
    const tr = MB.treegen.forBuilding(b) || []; q.trees = tr.length; q.planned = H.trees.length;
    if (g) for (const p of g.props) if (Object.values(p).some((v) => typeof v === 'number' && !isFinite(v))) bad.push('a ' + (p.k || p.t) + ' at no place');
  }
  return o;
});
const a = await state(), H = a.filter((q) => q.home), n = {}; for (const q of H) for (const k of new Set(q.kinds)) n[k] = (n[k] || 0) + 1; console.log(a.length, 'homes', H.length, 'with a plan', JSON.stringify(n), 'closed', H.filter((q) => q.closed).length, 'gates', H.reduce((s, q) => s + q.gates, 0), JSON.stringify(H.slice(0, 3).map((q) => ({ ...q, key: 0 }))));
check('every new house of these kinds has its yard laid out', a.length > 15 && a.every((q) => q.home), a.filter((q) => !q.home).map((q) => [q.type, q.flag]));
check('nothing amiss in any', H.every((q) => !q.notes), H.filter((q) => q.notes).map((q) => [q.id, q.notes])); check('its driveway and garage follow the plan', H.every((q) => !q.bad.length), H.filter((q) => q.bad.length).map((q) => [q.id, q.bad]));
check('a yard that is closed in has a gate', H.every((q) => !q.closed || q.gates), 0); check('every gate is drawn', H.every((q) => q.gates === q.gateProps), H.filter((q) => q.gates !== q.gateProps).map((q) => [q.id, q.gates, q.gateProps])); check('its trees are the planned ones', H.every((q) => q.trees <= q.planned) && H.some((q) => q.trees), H.map((q) => [q.trees, q.planned]).slice(0, 5)); check('some have docks', n.dock > 0, n);
const err = await W(() => { const B = MB.buildings, o = []; for (const b of MB.doc.list('buildings')) { if (!b.resolved || !b.resolved.home) continue; const r = B.resolve(b), c = Object.assign({}, b, { resolved: Object.assign({}, b.resolved, { home: null }), id: b.id + 'x' }); if (JSON.stringify(r.home) !== JSON.stringify(b.resolved.home)) o.push(b.id); } return o; }); check('worked out again, the same yard', !err.length, err);
const old = await W((id) => { const o = Object.assign({}, MB.doc.get('buildings', id)); delete o.homePlan; o.resolved = null; const r = MB.buildings.resolve(o); return { home: r.home || null, ok: !!r.footprint }; }, H[0].id); check('one made before has the yard it had', old.ok && !old.home, old);
const opts = await W((id) => { const B = MB.buildings, o = {}; for (const [k, y] of [['none', { garage: 'none' }], ['detached', { garage: 'detached' }], ['noDrive', { drive: 'none' }], ['left', { drive: 'left' }], ['right', { drive: 'right' }], ['another', { garden: 3 }]]) { const r = B.resolve(Object.assign({}, MB.doc.get('buildings', id), { yard: y })), h = r.home, d = h && h.areas.find((x) => x.kind === 'driveway'), hs = h && MB.buildings.frontFrame(MB.doc.get('lots', MB.doc.get('buildings', id).lot)).ext(r.footprint); o[k] = { drive: d ? (d.rect[0] < (hs.u0 + hs.u1) / 2 ? 'lo' : 'hi') : null, gar: r.garage ? r.garage.kind : null, sig: h && JSON.stringify(h.areas) }; } return o; }, (H.find((q) => q.type === 'cne-cape') || H[0]).id);
check("the yard's own choices are kept", opts.noDrive.drive == null && opts.none.gar !== 'detached' && (!opts.left.drive || !opts.right.drive || opts.left.drive !== opts.right.drive), Object.fromEntries(Object.entries(opts).map(([k, v]) => [k, [v.drive, v.gar]]))); check('another garden is another yard', opts.another.sig !== opts.none.sig, 0);
if (!dir && !walk) { await W(() => MB.doc.load(JSON.parse(JSON.stringify(MB.doc.save ? MB.doc.save() : MB.doc.world)))); await sleep(2500); const b = await state(), k = (l) => l.map((q) => q.id + q.key).sort().join(); check('saved and opened again, the same yards', k(a) === k(b), 0); }
const settle = async () => { for (let i = 0; i < 160; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
if (dir) {
  await W(() => MB.view3d.setMode('full')); const want = [['dock'], ['pool'], ['flowers', 'dining'], ['play'], ['vegetables', 'shed'], ['garage'], ['boat'], ['tennis'], ['overlook'], ['forecourt'], ['greenhouse'], ['clothesline']], pick = []; for (const l of want) { const q = H.find((x) => !pick.includes(x) && l.every((k) => x.kinds.includes(k))); if (q) pick.push(q); } const cl = H.find((x) => x.closed && !pick.includes(x)); if (cl) pick.push(cl); console.log(pick.map((q, i) => [i, q.type, [...new Set(q.kinds)].join(' ')].join(': ')).join('\n'));
  const only = arg('only'); for (const [i, q] of pick.entries()) { if (only && !String(only).split(',').includes(String(i))) continue;
    const c = await W((id) => { const b = MB.doc.get('buildings', id), f = MB.buildings.frontFrame(MB.doc.get('lots', b.lot)), h = f.ext(b.resolved.footprint), e = f.ext(MB.doc.get('lots', b.lot).polygon), m = f.world((h.u0 + h.u1) / 2, (h.v1 + e.v1) / 2), y = b.resolved.home, g = y.edges.find((x) => x.kind === 'gate'), gp = g && f.world((g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2); return { m, size: Math.max(e.v1 - h.v0, e.u1 - e.u0), dir: (Math.atan2(f.v[1], f.v[0]) * 180) / Math.PI, gp }; }, q.id);
    for (const [name, m, d, yaw, pitch] of [['top', c.m, c.size * 1.25, 0, -75], ['oblique', c.m, c.size * 0.95, 145, -32], ['low', c.m, c.size * 0.6, 205, -14], ...(c.gp ? [['gate', c.gp, 7, 20, -14]] : [])]) { await W(([x, y, d, yw, p]) => MB.view3d.lookAt(x, y, d, yw, p), [m[0], m[1], d, 90 - c.dir + yaw, pitch]); await settle(); await page.screenshot({ path: path.join(String(dir), `home-${i}-${name}.png`) }); }
  }
}
if (walk) {
  await W(() => { MB.view3d.setMode('full'); }); await settle(); await W(() => { MB.walk.spawnScooter = false; MB.view3d.lookAt(0, 0, 50, 0, -50); }); await sleep(400); await settle(); await page.click('#v3-walk'); for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
  const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); for (const f of [0, 60, -60, 150]) { await page.mouse.move(bx[0] + f, bx[1]); await sleep(500); await page.mouse.click(bx[0] + f, bx[1]); await sleep(900); if (await W(() => MB.walk.state !== 'placing')) break; }
  const ids = H.filter((q) => q.gates).slice(0, 30).map((q) => q.id), out = await W(async (ids) => {
    HTMLElement.prototype.requestPointerLock = undefined; const wk = MB.walk, L = [], key = (t) => dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true })); key('keydown');
    for (const id of ids) { const b = MB.doc.get('buildings', id), f = MB.buildings.frontFrame(MB.doc.get('lots', b.lot)); for (const g of b.resolved.home.edges.filter((e) => e.kind === 'gate')) { const m = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2], l = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), n = [-(g.b[1] - g.a[1]) / l, (g.b[0] - g.a[0]) / l], P = (k) => f.world(m[0] + n[0] * k, m[1] + n[1] * k), a = P(-1), c = P(1); wk.goTo(...a); let ok = false; for (let k = 0; k < 160; k++) { const w = wk.where(), dx = c[0] - w.x, dy = c[1] - w.y; if (Math.hypot(dx, dy) < 0.4) { ok = true; break; } wk.look(Math.atan2(dx, dy)); wk.tick(1 / 20); } const w = wk.where(); L.push({ id, in: g.in, car: !!g.car, ok, at: f.local([w.x, w.y]).map((v) => +v.toFixed(1)), g: [g.a, g.b], ...(ok ? {} : { why: wk.whyNot && wk.whyNot(...P(-0.4)), near: MB.garden.of(b).props.filter((p) => Math.hypot(p.u - m[0], p.v - m[1]) < 1.8).map((p) => [p.k || p.t, p.u, p.v]), areas: b.resolved.home.areas.map((x) => [x.kind, ...x.rect]), type: b.buildingType, house: b.resolved.footprint.map(f.local) }) }); await new Promise((r) => setTimeout(r)); } } key('keyup'); return L; }, ids);
  check(`walked through all ${out.length} gates`, out.length > 3 && out.every((q) => q.ok), out.filter((q) => !q.ok));
}
await t.done();
