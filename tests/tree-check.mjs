// How good are the trees? Every species as it is drawn close up, in the middle distance and far away, scored against the tree
// it is meant to be.
//   node tests/tree-check.mjs [species ...] [--level close|mid|far] [--sheet] [--json]
// Each level gets up to 100 points:
//   SHAPE  40  how well its outline fits the real tree's: how tall for its width, how much bare trunk, and the form of the
//              crown (REAL below: height and spread in meters of a grown one, its habit, how much of it is bare trunk)
//   OWN    20  how far it can be told, by outline and color, from the nearest tree of another habit
//   DETAIL 20  light and dark in the crown and an uneven edge, for a level: a far tree needs far less than a close one
//   STEADY 20  how little it changes when the next closer level takes over (middle against close, far against middle)
// Beside the points: how tall it is drawn against the real one, and how much the regions plant it (what to mend first).
// --sheet writes tests/out/tree-sheet-N.png: every species at all three levels, next to the outline it should fill.
import { boot, OUT } from './harness.mjs'; import path from 'node:path'; import fs from 'node:fs';
const args = process.argv.slice(2), flag = (n) => args.includes(n), only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--level'), level = flag('--level') ? args[args.indexOf('--level') + 1] : null;

// species: height, spread, habit, bare trunk (share of the height)
export const REAL = {
  maple: [18, 13, 'round', 0.18], oak: [20, 18, 'broad', 0.18], birch: [15, 8, 'oval', 0.22], 'pitch-pine': [15, 9, 'openpine', 0.35], elm: [22, 18, 'vase', 0.3], 'honey-locust': [16, 13, 'vase', 0.25], cottonwood: [26, 20, 'broad', 0.22],
  'douglas-fir': [35, 10, 'spire', 0.12], cedar: [30, 9, 'spire', 0.06], palm: [15, 5, 'palm', 0.8], 'live-oak': [15, 24, 'spread', 0.16], magnolia: [18, 11, 'cone', 0.06], mesquite: [7, 9, 'spread', 0.2], 'palo-verde': [8, 8, 'vase', 0.18],
  'london-plane': [24, 19, 'broad', 0.24], 'pin-oak': [20, 12, 'cone', 0.14], ginkgo: [18, 9, 'oval', 0.2], linden: [18, 11, 'oval', 0.15], 'callery-pear': [12, 8, 'oval', 0.15],
  'lodgepole-pine': [24, 5, 'spire', 0.5], 'engelmann-spruce': [30, 7, 'spire', 0.06], 'blue-spruce': [20, 7, 'cone', 0.03], 'subalpine-fir': [22, 4, 'spire', 0.03], 'quaking-aspen': [14, 6, 'oval', 0.4], 'narrowleaf-cottonwood': [15, 8, 'oval', 0.22],
  'norway-maple': [15, 13, 'round', 0.18], 'saucer-magnolia': [7, 7, 'round', 0.14], ailanthus: [18, 12, 'umbrella', 0.4], zelkova: [18, 15, 'vase', 0.25], 'willow-oak': [22, 14, 'oval', 0.2], 'yoshino-cherry': [10, 12, 'spread', 0.2], 'crape-myrtle': [6, 5, 'vase', 0.3],
  'green-ash': [18, 12, 'oval', 0.22], 'silver-maple': [23, 17, 'vase', 0.18], hackberry: [18, 15, 'round', 0.22], 'bur-oak': [23, 23, 'broad', 0.18], 'bald-cypress': [28, 9, 'spire', 0.15], banana: [5, 4, 'clump', 0.35],
  'fan-palm': [20, 3.5, 'palm', 0.86], 'queen-palm': [12, 6, 'palm', 0.7], 'coconut-palm': [18, 7, 'palm', 0.78], jacaranda: [12, 13, 'umbrella', 0.32], monkeypod: [16, 26, 'umbrella', 0.32], eucalyptus: [32, 14, 'openpine', 0.4], 'monterey-cypress': [16, 17, 'umbrella', 0.3], ficus: [15, 15, 'round', 0.18], plumeria: [6, 6, 'umbrella', 0.35],
  'brisbane-box': [13, 8, 'oval', 0.18], 'victorian-box': [8, 7, 'round', 0.2], 'nz-christmas-tree': [9, 10, 'broad', 0.14], 'red-flowering-gum': [9, 8, 'round', 0.22], hanamizuki: [7, 6, 'round', 0.22], 'trident-maple': [11, 8, 'oval', 0.2], 'japanese-black-pine': [8, 7, 'openpine', 0.2], 'japanese-maple': [6, 7, 'spread', 0.18], camphor: [20, 20, 'broad', 0.15],
  deigo: [11, 13, 'umbrella', 0.28], 'tropical-almond': [15, 15, 'umbrella', 0.25], gajumaru: [13, 20, 'spread', 0.16], 'ryukyu-pine': [15, 14, 'umbrella', 0.45], cycad: [2.5, 2.8, 'palm', 0.4], fukugi: [12, 5, 'column', 0.06], pandanus: [6, 6, 'clump', 0.3],
  'weeping-cherry': [9, 10, 'weeping', 0.05], 'weeping-willow': [14, 13, 'weeping', 0.03], sugi: [32, 6, 'spire', 0.3], hinoki: [26, 7, 'spire', 0.25], bamboo: [14, 5, 'column', 0.3], persimmon: [8, 7, 'round', 0.2], 'konara-oak': [17, 13, 'round', 0.22], 'japanese-red-pine': [20, 11, 'openpine', 0.5], 'japanese-larch': [25, 8, 'spire', 0.2], 'sakhalin-fir': [24, 7, 'spire', 0.05], beech: [23, 17, 'broad', 0.22],
};
const t = await boot('tree-check'), { page, open } = t, W = (f, a) => page.evaluate(f, a);
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const ids = Object.keys(REAL).filter((s) => !only.length || only.includes(s));
const lost = await W((ids) => MB.trees.SPECIES.filter((s) => !s.shrub && !s.crop && !ids.includes(s.id)).map((s) => s.id), Object.keys(REAL));
await W((ids) => { const D = MB.doc, w = D.newWorld('trees'); w.meta.baseBiome = 'coastal-new-england'; D.load(w); D.transact('t', () => D.addItems('trees', ids.map((s, i) => ({ x: (i % 10) * 40 - 180, y: Math.floor(i / 10) * 40 - 180, species: s, scale: 1 })))); MB.view3d.setMode('full'); if (!MB.closeup.on) MB.closeup.toggle(true); }, ids);
await page.waitForFunction(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready(), { timeout: 60000 }); await new Promise((r) => setTimeout(r, 1500));

await W(() => MB.view3d.closeHost().treesNear(0, 0, 900).forEach((r) => MB.closeup.treeItem(r))); await new Promise((r) => setTimeout(r, 2000)); // (their pictures load)
// everything below runs in the page: each tree alone in a scene of its own, flat on, three times over
const got = await W(({ REAL, ids, sheet }) => {
  const H = MB.view3d.closeHost(), { THREE, renderer } = H, N = 128, S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), out = [], tiles = [];
  S.add(new THREE.HemisphereLight(0xdfe8f2, 0x5a6048, 1.7)); const sun = new THREE.DirectionalLight(0xfff2dc, 2.2); sun.position.set(-3, 5, 4); S.add(sun);
  const rt = new THREE.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), recs = H.treesNear(0, 0, 900), m4 = new THREE.Matrix4(), c = new THREE.Color();
  const sets = { mid: [], far: [] }; H.groups.trees.traverse((m) => { if (m.isInstancedMesh && m.instanceColor) sets[m.userData.lod === 'far' ? 'far' : 'mid'].push(m); });
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const lod = (rec, k) => { const g = new THREE.Group(); let tris = 0; for (const m of sets[k]) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, m4); if (Math.abs(m4.elements[12] - rec.x) > 0.01 || Math.abs(-m4.elements[14] - rec.y) > 0.01) continue; m.getColorAt(i, c); const mt = plain.clone(); mt.color.copy(c); const q = new THREE.Mesh(m.geometry, mt); q.matrixAutoUpdate = false; q.matrix.copy(m4); g.add(q); const a = m.geometry; tris += (a.index ? a.index.count : a.attributes.position.count) / 3; } g.userData.tris = tris; return g; };
  const close = (rec) => { const it = MB.closeup.treeItem(rec), g = new THREE.Group(); g.userData.tris = 0; if (!it) return g; g.userData.id = it.id; for (const p of it.parts) { const [r, a, b] = it.colour({ mat: p.mat, foliage: p.kind !== 'bark' }), q = new THREE.InstancedMesh(p.geo, p.material, 1); q.setMatrixAt(0, new THREE.Matrix4()); q.setColorAt(0, c.setRGB(r, a, b)); q.frustumCulled = false; q.position.set(rec.x, it.z, -rec.y); q.rotation.y = it.rot; q.scale.set(it.sx, it.sy, it.sz || it.sx); g.add(q); g.userData.tris += (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3; } return g; };
  const shoot = (g, rec, size, yaw) => { S.add(g); const h = size / 2; Object.assign(cam, { left: -h, right: h, top: h, bottom: -h }); cam.updateProjectionMatrix(); const z = rec.z + h - size * 0.03; cam.position.set(rec.x + Math.sin(yaw) * 150, z, -rec.y + Math.cos(yaw) * 150); cam.lookAt(rec.x, z, -rec.y); const cc = new THREE.Color(); renderer.getClearColor(cc); const al = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(S, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); renderer.setRenderTarget(null); renderer.setClearColor(cc, al); S.remove(g); return px.slice(); };
  // the outline a real one fills: half its width at each height of the crown (0 its foot, 1 its top)
  const HABIT = {
    round: (v) => Math.sqrt(1 - (2 * v - 1) ** 2), oval: (v) => Math.pow(1 - Math.abs(2 * Math.pow(v, 0.9) - 1) ** 2.3, 0.6), broad: (v) => Math.pow(1 - Math.abs(2 * Math.pow(v, 0.85) - 1) ** 2.6, 0.5), spread: (v) => Math.pow(1 - Math.abs(2 * Math.pow(v, 1.1) - 1) ** 2.4, 0.5),
    vase: (v) => (v < 0.65 ? 0.25 + 0.75 * Math.pow(v / 0.65, 0.9) : Math.sqrt(1 - ((v - 0.65) / 0.36) ** 2)), cone: (v) => Math.min(1, v * 12) * Math.pow(1 - v, 0.8), spire: (v) => Math.min(1, v * 10) * (1 - v) ** 0.95 + 0.03, column: (v) => Math.min(1, v * 8 + 0.4) * Math.pow(1 - v ** 5, 0.6),
    umbrella: (v) => (v < 0.45 ? 0.12 + 0.85 * (v / 0.45) ** 1.4 : Math.sqrt(1 - ((v - 0.45) / 0.56) ** 2) ** 0.8), palm: (v) => (v < 0.55 ? 0.35 + 0.65 * v / 0.55 : Math.sqrt(1 - ((v - 0.55) / 0.46) ** 2)), weeping: (v) => (v < 0.6 ? 0.92 : Math.sqrt(1 - ((v - 0.6) / 0.41) ** 2) * 0.96), openpine: (v) => (0.75 + 0.2 * Math.sin(v * 14)) * Math.pow(1 - v ** 3, 0.6) * Math.min(1, 0.4 + v * 2.5), clump: (v) => 0.35 + 0.65 * Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.75),
  };
  const ideal = ([h, w, habit, bare]) => { const m = new Uint8Array(N * N), size = Math.max(h, w) * 1.06, k = N / size, y0 = 0.03 * N; for (let y = 0; y < N; y++) { const z = (y + 0.5 - y0) / k; if (z < 0 || z > h) continue; const v = (z / h - bare) / (1 - bare), hw = Math.max(v < 0.5 ? h * 0.012 + 0.08 : 0, v >= 0 ? HABIT[habit](v) * w / 2 : 0) || 0; for (let x = 0; x < N; x++) if (Math.abs(x + 0.5 - N / 2) < hw * k) m[y * N + x] = 1; } return m; };
  const box = (im) => { let lo = 1e9, hi = -1, a = 1e9, b = -1; for (let i = 0; i < N * N; i++) if (im[i * 4 + 3] > 90) { const y = Math.floor(i / N), x = i % N; lo = Math.min(lo, y); hi = Math.max(hi, y); a = Math.min(a, x); b = Math.max(b, x); } return [lo, hi, a, b]; };
  const look = (im) => { // its mask, mean color, how much light and dark is in it, and how uneven its edge is
    const m = new Uint8Array(N * N); let n = 0, rgb = [0, 0, 0], l1 = 0, l2 = 0, edge = 0; for (let i = 0; i < N * N; i++) if (im[i * 4 + 3] > 90) { m[i] = 1; n++; const L = (im[i * 4] * 0.3 + im[i * 4 + 1] * 0.59 + im[i * 4 + 2] * 0.11) / 255; l1 += L; l2 += L * L; for (let q = 0; q < 3; q++) rgb[q] += im[i * 4 + q]; }
    let step = 0; for (let i = N; i < N * N - N; i++) if (m[i]) { if (!m[i - 1] || !m[i + 1] || !m[i - N] || !m[i + N]) edge++; else { const L = (j) => (im[j * 4] * 0.3 + im[j * 4 + 1] * 0.59 + im[j * 4 + 2] * 0.11) / 255; if (Math.abs(L(i) - L(i + 1)) + Math.abs(L(i) - L(i + N)) > 0.035) step++; } }
    return { m, n, rgb: rgb.map((v) => v / Math.max(1, n)), vary: Math.sqrt(Math.max(0, l2 / Math.max(1, n) - (l1 / Math.max(1, n)) ** 2)), edge: edge / Math.sqrt(Math.max(1, n)), step: step / Math.max(1, n) };
  };
  for (const id of ids) {
    const rec = recs.find((q) => q.species === id); if (!rec) { out.push({ id, none: true }); continue; }
    const real = REAL[id], G = { close: close(rec), mid: lod(rec, 'mid'), far: lod(rec, 'far') }, r = { id, L: {} }; let size = Math.max(rec.trunkH + rec.crownH, rec.crownW) * 1.35;
    const im0 = Object.fromEntries(Object.keys(G).map((k) => [k, box(shoot(G[k], rec, size, 0))])); r.model = G.close.userData.id; r.kind = rec.kind;
    for (const k in G) { const [lo, hi, a, b] = im0[k], per = size / N, h = (hi - lo + 1) * per, w = (b - a + 1) * per; if (hi < 0) continue;
      // SHAPE at its own height, so that size is judged by itself
      const fit = Math.max(h, h * real[1] / real[0]) * 1.06, L = [0, 1.3].map((y) => look(shoot(G[k], rec, fit, y))), same = [0, 1.3].map((y) => look(shoot(G[k], rec, size, y)));
      r.L[k] = { h, w, tris: Math.round(G[k].userData.tris), at: L, same }; }
    r.ideal = ideal(real); out.push(r);
    if (sheet) tiles.push({ id, G, rec, size });
  }
  const iou = (a, b) => { let i = 0, u = 0; for (let q = 0; q < a.length; q++) { if (a[q] && b[q]) i++; if (a[q] || b[q]) u++; } return u ? i / u : 0; };
  // SHAPE goes by how wide it is at each height, so sky between the leaves costs nothing; a palm is the other way about: a
  // solid lump on a pole is no palm, its crown has to be fronds with sky between
  const span = (m) => { const o = new Uint8Array(N * N); let full = 0; for (let y = 0; y < N; y++) { let a = N, b = -1; for (let x = 0; x < N; x++) if (m[y * N + x]) { a = Math.min(a, x); b = Math.max(b, x); } if (b - a > N * 0.08) { full += b - a + 1; let n = 0; for (let x = a; x <= b; x++) { o[y * N + x] = 1; n += m[y * N + x]; } o.on = (o.on || 0) + n; } else for (let x = a; x <= b; x++) o[y * N + x] = 1; } o.solid = full ? o.on / full : 1; return o; };
  const fits = (m, r) => { const o = span(m); return iou(o, r.ideal) * (REAL[r.id][2] === 'palm' ? 1 - 0.6 * Math.min(1, Math.max(0, (o.solid - 0.65) / 0.25)) : 1); };
  const cd = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) / 255, WANT = { close: [0.09, 0.3, 9], mid: [0.08, 0.16, 5.6], far: [0.06, 0.05, 4.4] }, res = [];
  for (const r of out) { if (r.none) { res.push(r); continue; } const o = { id: r.id, model: r.model, kind: r.kind, habit: REAL[r.id][2], L: {} };
    for (const k of ['close', 'mid', 'far']) { const q = r.L[k]; if (!q) { o.L[k] = { score: 0, none: true }; continue; }
      const shape = (fits(q.at[0].m, r) + fits(q.at[1].m, r)) / 2; let own = 1, like = '';
      for (const s of out) if (s !== r && !s.none && s.L[k] && REAL[s.id][2] !== REAL[r.id][2]) { const d = (1 - iou(q.same[0].m, s.L[k].same[0].m)) * 0.8 + cd(q.same[0].rgb, s.L[k].same[0].rgb) * 1.6 ; if (d < own) { own = d; like = s.id; } }
      const [v0, s0, e0] = WANT[k], det = (Math.min(1, q.at[0].vary / v0) + Math.min(1, q.at[0].step / s0) + Math.min(1, q.at[0].edge / e0)) / 3, nx = { mid: 'close', far: 'mid' }[k], p = nx && r.L[nx];
      const steady = p ? Math.max(0, iou(span(q.same[0].m), span(p.same[0].m)) - Math.max(0, cd(q.same[0].rgb, p.same[0].rgb) - 0.06)) : null;
      const pts = [40 * Math.min(1, Math.max(0, (shape - 0.35) / 0.4)), 20 * Math.min(1, own / 0.35), 20 * det, steady == null ? null : 20 * Math.min(1, Math.max(0, (steady - 0.3) / 0.45))];
      o.L[k] = { score: Math.round(pts[3] == null ? ((pts[0] + pts[1] + pts[2]) / 80) * 100 : pts[0] + pts[1] + pts[2] + pts[3]), pts: pts.map((v) => (v == null ? null : Math.round(v))), like, h: Math.round(q.h * 10) / 10, w: Math.round(q.w * 10) / 10, tris: q.tris }; }
    res.push(o); }
  // the sheet: outline, close, middle, far, each species filling its tile
  let sheets = []; if (sheet) { const C = 6, R = 10, cw = 4 * 84 + 10, chh = 112; for (let s = 0; s < tiles.length; s += C * R) { const cv = document.createElement('canvas'); cv.width = C * cw; cv.height = R * chh; const x = cv.getContext('2d'); x.fillStyle = '#a9c0d6'; x.fillRect(0, 0, cv.width, cv.height); const tmp = document.createElement('canvas'); tmp.width = tmp.height = N; const tx = tmp.getContext('2d');
    tiles.slice(s, s + C * R).forEach((q, i) => { const X = (i % C) * cw + 4, Y = Math.floor(i / C) * chh + 2, r = res.find((e) => e.id === q.id), put = (im, j) => { const d = tx.createImageData(N, N); for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) { const a = ((N - 1 - yy) * N + xx) * 4, b = (yy * N + xx) * 4; for (let e = 0; e < 3; e++) d.data[b + e] = Math.min(255, 255 * Math.pow(im[a + e] / 255, 1 / 2.2)); d.data[b + 3] = im[a + 3]; } tx.putImageData(d, 0, 0); x.drawImage(tmp, X + j * 84, Y, 84, 84); };
      const [h, w] = REAL[q.id], m = out.find((e) => e.id === q.id).ideal, im = new Uint8Array(N * N * 4), sz = Math.max(h, w) * 1.06; for (let e = 0; e < N * N; e++) if (m[e]) { im[e * 4] = im[e * 4 + 1] = im[e * 4 + 2] = 20; im[e * 4 + 3] = 255; } put(im, 0); ['close', 'mid', 'far'].forEach((k, j) => put(shoot(q.G[k], q.rec, q.size, 0), j + 1));
      x.fillStyle = '#101418'; x.font = '600 11px sans-serif'; x.fillText(q.id, X, Y + 95); x.font = '10px sans-serif'; x.fillText(`real ${h} m     ` + ['close', 'mid', 'far'].map((k) => k + ' ' + r.L[k].score).join('     '), X, Y + 106); }); sheets.push(cv.toDataURL('image/png').split(',')[1]); } }
  // how much the regions plant each: its share of every pack's streets, and of the woods
  const use = {}, add = (l, k) => { const s = l.reduce((a, e) => a + e.w, 0); for (const e of l) use[e.v] = (use[e.v] || 0) + (k * e.w) / s; }, P = MB.doc.list('styleLibrary.biomes'), F = MB.woods ? Object.values(MB.woods.FLORA).flatMap((f) => f.woods) : [];
  for (const b of P) add(b.treeSpecies || [], 50 / P.length); for (const w of F) add(w.trees, 50 / F.length); for (const r of res) r.use = Math.round((use[r.id] || 0) * 10) / 10;
  return { res, sheets };
}, { REAL, ids, sheet: flag('--sheet') });
got.sheets.forEach((s, i) => fs.writeFileSync(path.join(OUT, `tree-sheet-${i + 1}.png`), Buffer.from(s, 'base64')));
const L = got.res, LV = level ? [level] : ['close', 'mid', 'far'];
if (flag('--json')) console.log(JSON.stringify(L));
else {
  if (lost.length) console.log('no REAL line for: ' + lost.join(', '));
  for (const r of L) r.need = Math.round(r.use * (LV.reduce((a, k) => a + 100 - r.L[k].score, 0) / LV.length)) / 10;
  console.log('species                 planted  size   ' + LV.map((k) => k.padEnd(24)).join('') + ' [shape own detail steady]');
  for (const r of [...L].sort((a, b) => b.need - a.need)) console.log(r.id.padEnd(24) + String(r.use).padStart(5) + '%  ' + (Math.round((r.L.mid.h / REAL[r.id][0]) * 100) + '%').padStart(5) + '  ' + LV.map((k) => (String(r.L[k].score).padStart(3) + ' [' + (r.L[k].pts || []).map((v) => (v == null ? '-' : v)).join(' ') + ']').padEnd(24)).join('') + (LV.includes('mid') ? ' like ' + r.L.mid.like : ''));
  const by = {}; for (const r of L) (by[r.habit] = by[r.habit] || []).push(r); console.log('by habit: ' + Object.entries(by).map(([h, l]) => h + ' ' + l.length + ' (' + LV.map((k) => Math.round(l.reduce((a, r) => a + r.L[k].score, 0) / l.length)).join('/') + ')').join(', '));
  for (const k of LV) { const w = L.reduce((a, r) => a + r.use, 0); console.log(k.padEnd(6), 'mean', Math.round(L.reduce((a, r) => a + r.L[k].score, 0) / L.length), ' as planted', Math.round(L.reduce((a, r) => a + r.L[k].score * r.use, 0) / w), ' under 50:', L.filter((r) => r.L[k].score < 50).length, 'of', L.length, ' triangles', Math.round(L.reduce((a, r) => a + r.L[k].tris, 0) / L.length)); }
}
await page.browser().close().catch(() => {}); process.exit(0);
