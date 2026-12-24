// A placed building keeps the shape it was drawn with (js/shape-bake.js): saved with the map, read back
// the same, shown by a newer version of the app that would draw it another way, drawn again only when it
// is edited or asked to be (B.redraw), and back as saved on undo.
import fs from 'node:fs';
import { boot } from './harness.mjs';
const t = await boot('shape-kept'); const { page, open, check, shot } = t; const W = (f, a) => page.evaluate(f, a);
await open();
const src = fs.readFileSync(new URL('./lot-kept.mjs', import.meta.url), 'utf8');
await page.evaluate(`(() => { const D = MB.doc; ${src.slice(src.indexOf('  const packs ='), src.indexOf("  D.transact('p'"))} ${src.slice(src.indexOf("  D.transact('z'"), src.indexOf('  const K = {'))} })()`);
const r = await W(async () => {
  const D = MB.doc, SB = MB.shapeBake, V3 = MB.view3d, B = MB.buildings, out = {}, J = JSON.stringify;
  // (a pass gives way when another starts, the app's own among them: until one is through)
  const saved = async () => { while (!(await SB.save())) await new Promise((q) => setTimeout(q, 50)); return true; };
  await V3.cookbookReady();
  const bs = () => D.list('buildings'), sheet = V3.sheetSpec;
  const nums = (a) => { let h = 7; for (let i = 0; i < a.length; i++) h = (Math.imul(h, 31) + Math.round(a[i] * 1000)) | 0; return h; };
  out.n = bs().length;
  // every building the same read back: corners to 0.2 mm, colors exactly, textures, windows and records
  const w = { pos: 0, col: 0, u: 0, v: 0, nrm: 0, anc: 0 }, bad = []; let len = 0, city = 0, steps = 0, fold = 0, smooth = 0;
  const worst = (k, a, b, id) => { if ((a || []).length !== (b || []).length) { bad.push(id + ' ' + k + ' ' + (a || []).length + ' ' + (b || []).length); return; } for (let i = 0; i < (a || []).length; i++) { const d = Math.abs(a[i] - b[i]); if (!(d <= w[k])) w[k] = d; } };
  const deep = (a, b, path) => { if (bad.length > 5) return; if (typeof a === 'number' && typeof b === 'number') { if (a !== b && !(a === 0 && b === 0)) bad.push(path + ' ' + a + ' ' + b); return; } if (a === undefined && b === undefined) return; if (a && typeof a === 'object') { if (!b || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b) || (!Array.isArray(a) && Object.getPrototypeOf(a) !== Object.prototype)) { bad.push(path); return; } for (const k of Object.keys(a)) if (a[k] !== undefined) deep(a[k], b[k], path + '.' + k); return; } if (a !== b) bad.push(path + ' ' + a + ' ' + b); };
  let t0 = performance.now(), encMs = 0;
  for (const b of bs()) {
    const c = V3.shapeFor(b), t1 = performance.now(), z = SB.encode(c, sheet); encMs += performance.now() - t1; const q = SB.decode(z, sheet, sheet.rows);
    len += z.length; city += c.city.length; steps += c.steps.length; if (c.fold) fold++; if (c.near.sn) smooth++;
    for (const k of ['near', 'far']) { worst('pos', c[k].pos, q[k].pos, b.id); worst('col', c[k].col, q[k].col, b.id); worst('nrm', c[k].sn, q[k].sn, b.id); for (let i = 0; i < c[k].uv.length; i++) { const d = Math.abs(c[k].uv[i] - q[k].uv[i]); if (i % 2) w.v = Math.max(w.v, d * sheet.h); else w.u = Math.max(w.u, d); } }
    if (c.fold) { worst('pos', c.fold.pos, q.fold.pos, b.id); worst('col', Float32Array.from(c.fold.col), q.fold.col, b.id); worst('anc', c.fold.anc, q.fold.anc, b.id); }
    deep([c.wins, c.city, c.steps], [q.wins, q.city, q.steps], b.id);
  }
  out.read = { w, bad, city, steps, fold, smooth, kb: +(len / bs().length / 1024).toFixed(1), encMs: +(encMs / bs().length).toFixed(1) };
  // a pattern sheet with other rows since: each found by its name
  { const c = V3.shapeFor(bs()[0]), s2 = { rows: ['plain', 'new-a', 'new-b', ...sheet.rows.slice(1)], pitch: sheet.pitch, h: sheet.h + 2 * sheet.pitch }, q = SB.decode(SB.encode(c, sheet), s2, sheet.rows), rowOf = (v, s) => s.rows[Math.floor(((1 - v) * s.h) / s.pitch + 1e-6)]; out.rows = true; for (let i = 1; i < c.near.uv.length; i += 2) if (rowOf(c.near.uv[i], sheet) !== rowOf(q.near.uv[i], s2)) out.rows = [rowOf(c.near.uv[i], sheet), rowOf(q.near.uv[i], s2)]; }
  t0 = performance.now(); out.saved = await saved(); out.saveMs = Math.round(performance.now() - t0); out.stats = J(SB.stats); out.chunks = D.world.shapeBake.chunks.length;
  t0 = performance.now(); await saved(); out.againMs = Math.round(performance.now() - t0); out.refs = D.world.shapeBake.chunks.every((c) => MB.mappy.refsOf(D.world).has(c));
  const shot = () => { const m = {}; for (const b of bs()) { const p = V3.buildingParts(b), o = V3.openingsOf(b); m[b.id] = [p.pos.length, nums(p.pos.map((q) => Math.round(q * 100) / 100 + 0)), p.wins.length, o.wins.length].join(); } return m; };
  const count = () => { const m = {}; for (const b of bs()) { const p = V3.buildingParts(b); m[b.id] = p.pos.length + ',' + p.wins.length; } return m; };
  const diff = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]);
  void shot;
  const first = count(), file = J(D.world);
  // a newer version of the app: every shop and house drawn with other features
  const real = B.rng, newer = () => { B.rng = (s, k) => real((s ^ 0x5bd1e995) >>> 0, k); };
  const load = async (made, bare) => { const m = D.migrate(JSON.parse(file)); if (bare) delete m.shapeBake; MB.lotBake.made = made; await SB.open(m); D.load(m); };
  newer();
  await load('newer', true); out.newer = diff(first, count()).length;
  t0 = performance.now(); await load('newer'); out.openMs = Math.round(performance.now() - t0);
  out.kept = diff(first, count()); out.old = SB.old();
  const g = bs().find((b) => out.pick === undefined && b.resolved && SB.isOld(b)); 
  B.setOverride([g], 'wallColor', '#abcdef'); out.edited = [SB.isOld(g), SB.old()]; D.undo(); out.undo = [SB.isOld(g), diff(first, count()).length];
  // asked for: one, undone; then the whole map
  const look = J(g.resolved);
  out.one = B.redraw([g]); out.after = [SB.isOld(g), J(g.resolved) === look, SB.old(), diff(first, count()).filter((k) => k !== g.id).length]; D.undo(); out.back = [SB.isOld(g), diff(first, count()).length];
  B.redraw([g]); await saved(); const f2 = J(D.world);
  // opened by one newer still: the redrawn one as redrawn, the others as placed
  const redrawn = count()[g.id];
  { const m = D.migrate(JSON.parse(f2)); MB.lotBake.made = 'newest'; await SB.open(m); D.load(m); } B.rng = (s, k) => real((s ^ 0x1234567) >>> 0, k);
  const c3 = count(); out.third = [diff(first, c3).filter((k) => k !== g.id).length, c3[g.id] === redrawn, SB.old()];
  out.all = B.redraw(); out.left = SB.old();
  D.undo(); out.allBack = SB.old();
  B.rng = real;
  return out;
});
console.log(JSON.stringify(r));
check('buildings of every kind of record', r.n > 60 && r.read.city > 20 && r.read.steps > 5 && r.read.fold > 2, r.read);
check('each the same saved and read back', !r.read.bad.length && r.read.w.pos < 3e-4 && r.read.w.col < 1e-6 && r.read.w.u < 1e-4 && r.read.w.v < 0.02 && r.read.w.nrm < 0.002 && r.read.w.anc < 1e-9, r.read);
check('its textures found by name in a sheet whose rows have moved', r.rows === true, r.rows);
check('saved in the map, where its file carries it', r.saved && r.chunks > 0 && r.refs, r.stats);
check('a newer version would draw many another way', r.newer > 20, r.newer);
check('and shows every one as it was placed', !r.kept.length && r.old === r.n, [r.kept.slice(0, 5), r.old, r.n]);
check('one edited: drawn by today\'s version, and as placed again undone', !r.edited[0] && r.edited[1] === r.n - 1 && r.undo[0] && r.undo[1] === 0, [r.edited, r.undo]);
check('one redrawn on asking: the same building, that one only, and undone', r.one === 1 && !r.after[0] && r.after[1] && r.after[2] === r.n - 1 && r.after[3] === 0 && r.back[0] && r.back[1] === 0, [r.after, r.back]);
check('opened by a version newer still: as placed, the redrawn one as redrawn', r.third[0] === 0 && r.third[1] && r.third[2] === r.n, r.third);
check('the whole map redrawn, and undone', r.all === r.n && r.left === 0 && r.allBack === r.n, [r.all, r.left, r.allBack]);
// on hilly ground, saved before the 3D view was ever open: the picture a newer version shows is the one
// the first version drew
const sleep = (ms) => new Promise((q) => setTimeout(q, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(1200); };
await W(async () => {
  const D = MB.doc, w = D.newWorld('hills'); w.meta.baseBiome = 'northeast-colonial'; MB.lotBake.made = 'one'; D.load(w);
  MB.terrain.ensure();
  for (const [x, y, a] of [[-60, 40, 6], [40, -30, 4], [90, 60, 9]]) for (let i = 0; i < 6; i++) MB.terrain.brush('raise', x, y, 90, a / 6);
  D.transact('m', () => { MB.roads.addRoad({ kind: 'free', x: -120, y: 0 }, { kind: 'free', x: 120, y: 0 }, null, 'residential-street'); });
  D.transact('z', () => { for (const s of D.list('roads.segments')) { MB.zones.setZone(s.id, 1, 'commercial', 'low', { biome: 'northeast-colonial' }); MB.zones.setZone(s.id, -1, 'residential', 'low', { biome: 'northeast-colonial' }); } });
  await MB.terrain.flush();
});
const view = async (name) => {
  await W(() => { MB.view3d.setHour(14); const b = MB.doc.list('buildings').find((q) => q.interior), c = MB.poly.centroid(b.resolved.footprint); MB.view3d.lookAt(c[0], c[1], 55, 200, -28); });
  await settle();
  const el = await page.$('#stage3d canvas'); await shot(name + '.png');
  return (await el.screenshot({ encoding: 'base64' }));
};
await W(() => MB.view3d.setMode('full')); await settle();
// (saved with its rooms built: a kitchen's vent and a row's signs are part of what is drawn, js/room-bake.js)
await W(async () => { await MB.roomBake.all(); }); await settle();
await W(async () => { await MB.lotBake.save(); while (!(await MB.shapeBake.save())) await new Promise((q) => setTimeout(q, 50)); window.FILE = JSON.stringify(MB.doc.world); });
await W(() => MB.closeup.toggle(true));
const A = await view('shape-kept-placed'), A2 = await view('shape-kept-placed');
const reopen = (made, bare) => W(async ([made, bare]) => { const m = MB.doc.migrate(JSON.parse(window.FILE)); if (bare) delete m.shapeBake; MB.lotBake.made = made; await MB.lotBake.open(m); await MB.shapeBake.open(m); MB.shapeBake.stats.kept = 0; MB.doc.load(m); }, [made, bare]);
await W(() => { const B = MB.buildings; window.REAL = B.rng; B.rng = (s, k) => window.REAL((s ^ 0x5bd1e995) >>> 0, k); });
await reopen('two'); await sleep(1500); const Bk = await view('shape-kept-newer');
const hill = await W(() => ({ n: MB.doc.list('buildings').length, old: MB.shapeBake.old(), kept: MB.shapeBake.stats.kept, spread: (() => { const z = MB.doc.list('buildings').map((b) => MB.view3d.groundOf(b)[0]); return Math.max(...z) - Math.min(...z); })() }));
await W(() => MB.buildings.redraw()); const C = await view('shape-kept-redrawn');
const off = (a, b) => W(async ([a, b]) => { const px = async (s) => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }; const p = await px(a), q = await px(b); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 40) n++; return +((400 * n) / p.length).toFixed(2); }, [a, b]);
const d = { again: await off(A, A2), kept: await off(A, Bk), redrawn: await off(A, C) };
check('on hills, every building held at its height', hill.n > 6 && hill.spread > 100 && hill.old === hill.n && hill.kept >= hill.n, hill);
check('the newer version shows the picture the first one drew, until asked to redraw (% of the picture off)', d.kept <= d.again + 0.03 && d.redrawn > d.kept + 0.05, d);
await t.done();
