// The furniture catalog's version (js/catalogs.js, js/catalog/versions.js).
//   node tools/catalog-version.mjs            does the catalog still make version `now`'s shapes? (exit 1: no)
//   node tools/catalog-version.mjs --freeze [ref]   it changed on purpose: keep the files of git commit
//        `ref` (HEAD) as the old version, and make today's the next one. Run it before committing.
//   node tools/catalog-version.mjs --init     (once) the first version's fingerprints and sample rooms
// A fingerprint is of what is made, not of the code: every family in every style at both levels of
// detail, every material's pixels (painted small), and the walls, doors and lamps of sample rooms saved once
// (tests/fixtures/catalog-rooms.json.gz). Code tidied without changing a shape is the same version.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import zlib from 'zlib';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRINTS = path.join(APP, 'js/catalog/prints.json'), VERSIONS = path.join(APP, 'js/catalog/versions.js'), KEPT = path.join(APP, 'js/catalog/files'), ROOMS = path.join(APP, 'tests/fixtures/catalog-rooms.json.gz');
const read = (f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n');
const atRef = (ref) => (f) => execFileSync('git', ['show', ref + ':' + f], { cwd: APP, maxBuffer: 1 << 28 }).toString().replace(/\r\n/g, '\n');
// the catalog's files in loading order
export const filesOf = (get) => ['js/meshkit.js', 'js/interior-kinds.js', ...get('js/interiors-live.js').match(/const SRC = (\[[^\]]*\])/)[1].match(/'([^']+)'/g).map((s) => 'js/' + s.slice(1, -1) + '.js')];
export function load(get) {
  const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Uint8ClampedArray, Int32Array, Array, Object, Map, Set, JSON };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of filesOf(get)) vm.runInContext(get(f), ctx, { filename: f });
  vm.runInContext(read('js/room-flat.js'), ctx);
  return ctx.MB;
}
const num = (h, a) => { const b = new Int32Array(a.length); for (let i = 0; i < a.length; i++) b[i] = Math.round(a[i] * 5000); h.update(Buffer.from(b.buffer)); };
const text = (h, v) => h.update(JSON.stringify(v, (k, x) => (typeof x === 'number' ? Math.round(x * 5000) / 5000 : typeof x === 'function' ? undefined : x)) || '');
const done = (h) => h.digest('hex').slice(0, 12);
export function prints(MB, rooms) {
  const F = MB.furnish, FM = MB.furnishMaterials, I = MB.interiors, out = {};
  const shape = (h, spec) => { for (const lod of [0, 1]) { const g = F.grouped(spec, lod); for (const k of ['pos', 'nrm', 'col', 'uv']) num(h, g[k]); text(h, g.groups); text(h, g.meta); } };
  // (the specs are kept with the sample rooms: what is rolled may change, what a spec makes may not, nor may the rules refuse it: a room's saved edits would lose the piece)
  for (const id in rooms.specs) { const h = createHash('sha256'); try { for (const s of rooms.specs[id]) { const p = F.problems(JSON.parse(s)); if (p.length) throw new Error('a saved one is refused: ' + p.join('; ')); shape(h, JSON.parse(s)); } out['piece ' + id] = done(h); } catch (e) { out['piece ' + id] = 'error: ' + e.message; } }
  for (const id of rooms.materials) { const h = createHash('sha256'), M = FM.lib[id]; if (!M) { out['material ' + id] = 'gone'; continue; } const px = M.px; M.px = 128; const p = FM.pixels(id); M.px = px; text(h, px); h.update(p.color); h.update(p.normal); text(h, M.finish); text(h, M.size); out['material ' + id] = done(h); }
  rooms.plans.forEach((j, i) => {
    const h = createHash('sha256'), plan = MB.roomFlat.plan(JSON.parse(j)), sh = I.shell(plan);
    const parts = (P) => { for (const k of Object.keys(P).sort()) { h.update(k); num(h, P[k].pos); num(h, P[k].nrm); num(h, P[k].uv); } };
    parts(sh.parts);
    for (const d of sh.doors) for (const l of d.leaves) { text(h, [l.at, l.rot0, l.kind, l.sign, l.lw]); parts(l.parts); }
    text(h, I.roomLights(plan, sh.lights)); text(h, I.roomLevel(plan));
    out['room ' + i + ' ' + plan.room.recipe] = done(h);
  });
  { const h = createHash('sha256'); text(h, I.SHELL_MATS); out['wall materials'] = done(h); }
  return out;
}
export const rooms = () => JSON.parse(zlib.gunzipSync(fs.readFileSync(ROOMS)));
// what differs from version `now`'s: a list of names (a family made since then has no print: not a change)
export function changed(got) {
  const want = JSON.parse(fs.readFileSync(PRINTS, 'utf8'));
  return Object.keys(want).filter((k) => got[k] !== want[k]);
}
const samples = (MB, keep) => {
  const F = MB.furnish, I = MB.interiors, specs = (keep && keep.specs) || {}, plans = (keep && keep.plans) || [];
  for (const id of F.list) {
    if (specs[id]) continue;
    const def = F.families[id], set = new Set(), styles = [undefined, ...Object.keys(def.styles || {})];
    for (const st of styles) for (let k = 1; k <= 3; k++) { try { set.add(JSON.stringify(F.roll(id, k * 7919 + 13, st))); } catch (e) { /* not a style it takes */ } }
    specs[id] = [...set];
  }
  if (!plans.length) Object.keys(I.RECIPES).forEach((recipe, i) => {
    const big = recipe === 'bigbox';
    for (const [k, W, D] of big ? [[1, 44, 36]] : [[1, 7, 11], [2, 12, 15]]) for (const region of big ? ['us'] : k === 1 ? ['jp'] : ['us']) plans.push(MB.roomFlat.json(I.plan({ recipe, region, seed: i * 31 + k, W, D, H: big ? 7 : 3.4, door: { x: W / 2, w: big ? 1.8 : 1 } })));
  });
  return { specs, plans, materials: Object.keys(MB.furnishMaterials.lib) };
};
const write = (V, rm, MB) => {
  fs.writeFileSync(ROOMS, zlib.gzipSync(JSON.stringify(rm), { level: 9 }));
  fs.writeFileSync(PRINTS, JSON.stringify(prints(MB, rm), null, 1) + '\n');
  if (V) fs.writeFileSync(VERSIONS, read('js/catalog/versions.js').replace(/catalogVersions = .*;/, 'catalogVersions = ' + JSON.stringify(V) + ';'));
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), MB = load(read);
  if (args.includes('--init')) { if (fs.existsSync(PRINTS)) throw new Error('already made'); write(null, samples(MB), MB); console.log('version 1 written'); }
  else {
    const rm = rooms(), diff = changed(prints(MB, rm)), V = JSON.parse(read('js/catalog/versions.js').match(/catalogVersions = (.*);/)[1]);
    if (args.includes('--freeze')) {
      if (!diff.length) { console.log('nothing changed: still version ' + V.now); process.exit(0); }
      const get = atRef(args[args.indexOf('--freeze') + 1] || 'HEAD'), bad = changed(prints(load(get), rm));
      if (bad.length) { console.error('that commit is not version ' + V.now + ' (' + bad.slice(0, 5).join(', ') + '): name the last commit that was'); process.exit(1); }
      fs.mkdirSync(KEPT, { recursive: true });
      V.old[V.now] = filesOf(get).map((f) => { const s = get(f), name = path.basename(f, '.js') + '.' + createHash('sha256').update(s).digest('hex').slice(0, 10) + '.js'; fs.writeFileSync(path.join(KEPT, name), s); return name; });
      V.now++;
      write(V, samples(MB, rm), MB);
      console.log('version ' + (V.now - 1) + ' kept, now version ' + V.now + '; changed: ' + diff.join(', '));
    } else if (diff.length) { console.log('CHANGED since version ' + V.now + ': ' + diff.join(', ') + '\nOn purpose? node tools/catalog-version.mjs --freeze'); process.exit(1); }
    else console.log('still version ' + V.now);
  }
}
