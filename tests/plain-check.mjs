// The "too plain, too simple" check: does a piece of furniture hold up from a meter away?
//   node tests/plain-check.mjs [family[:kind] ...] [--rolls N] [--shard k/n] [--rank] [--write] [--json]
// Counting triangles does not answer that, so each piece is drawn flat from its front, its sides and (when a
// person looks down on it) its top, and what shows is measured:
//   PLAIN   blank   the widest square of one surface with nothing on it (a bare panel, a blank top)
//           bare    the share of its goods and fittings that are blocks with nothing on their faces
//           stiff   soft things (cloth, leather, felt) lying in big flat planes, like cardboard cut-outs
//   SIMPLE  lines   how much there is to see: meters of edge, seam and color change per square meter
//           small   how many small parts it has (handles, feet, screws, hinges, labels)
//           boxy    the share of what shows that faces square on, front, side or top: nothing round or sloped
//           same    many goods, all cut from one shape
//   BEHIND  back    its back, judged alone, when people get behind it: it asks for half a meter or more of floor there
//                   (clearance.back), says so (meta.behind), or rooms stand it with its back to open floor
//                   (seen-behind.json, kept by seen-behind.mjs)
// Pieces that were weak when the check was made are listed with their marks in plain-known.json: those may stay
// as they are but not get worse. Anything new has to pass. (--rank lists the weakest; --write renews the list.)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), APP = path.resolve(here, '..');
const ctx = { console, Math, JSON, Object, Array, Set, Map, Float32Array, Int16Array, Uint16Array, Uint8Array };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
// (the same files the furniture check loads, read from it, so a new furniture file is named once)
const FILES = JSON.parse(fs.readFileSync(path.join(here, 'furniture-check.mjs'), 'utf8').match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const F = ctx.MB.furnish, LIB = ctx.MB.furnishMaterials.lib;

const args = process.argv.slice(2), flag = (n) => args.includes(n), val = (n) => (flag(n) ? args[args.indexOf(n) + 1] : null);
const ROLLS = +val('--rolls') || 3, shard = (val('--shard') || '0/1').split('/').map(Number);
if (!(shard[0] >= 0 && shard[0] < shard[1])) { console.log('FAIL --shard counts from 0: 0/4, 1/4, 2/4, 3/4'); process.exit(1); }
const want = args.filter((a, i) => !a.startsWith('--') && !['--rolls', '--shard'].includes(args[i - 1]));
{ const no = want.filter((w) => !F.list.includes(w.split(':')[0])); if (no.length) { console.log('FAIL no such family: ' + no.join(', ')); process.exit(1); } }

// surfaces with a pattern of their own are less blank than paint: by how much a bare stretch of one counts
const CLEAR = new Set(['glass', 'glass.case', 'voile']);
const own = (id) => { const g = (LIB[id] || {}).group; return /^(floor|walltile|print)\./.test(id) || ['blockwork', 'gravel', 'mirror', 'screen', 'lamp', 'bulb', 'pegboard', 'slatwall', 'perforated', 'rattan', 'treadplate', 'food'].includes(id) ? 0 : g === 'wood' || ['marble', 'terrazzo', 'granite', 'stone', 'brick', 'soil', 'cork', 'tatami', 'cloth.camo', 'cloth.plaid', 'cloth.stripe', 'cloth.floral'].includes(id) ? 0.5 : /^cloth|fabric|leather|velvet|felt|carton|concrete/.test(id) ? 0.7 : 1; };

// (meters of joint in a square meter of the ones laid in courses)
const COURSES = { blockwork: 7.5, 'walltile.square': 20, 'walltile.subway': 20, 'walltile.large': 5 };

const SOFT = /^cloth\.|^(fabric|leather|velvet|felt)$/;
function shapes(m) { // (which triangles hang together: one good, one handle, one board)
  const id = new Map(), up = [], find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, own = new Int32Array(m.count);
  for (let t = 0; t < m.count; t++) for (let i = 0; i < 3; i++) {
    const o = t * 9 + i * 3, k = m.parts[t] + Math.round(m.pos[o] * 1e4) + ',' + Math.round(m.pos[o + 1] * 1e4) + ',' + Math.round(m.pos[o + 2] * 1e4);
    let v = id.get(k); if (v === undefined) { v = up.length; up.push(v); id.set(k, v); }
    if (!i) own[t] = v; else up[find(v)] = find(own[t]);
  }
  const S = new Map(), of = new Int32Array(m.count);
  for (let t = 0; t < m.count; t++) {
    const r = find(own[t]); let s = S.get(r); if (!s) S.set(r, (s = { i: S.size, n: 0, lo: [9, 9, 9], hi: [-9, -9, -9], flat: 0, area: 0, seen: 0, marks: 0, part: m.parts[t], mat: m.mats[t] }));
    s.n++; of[t] = s.i;
    for (let i = 0; i < 9; i++) { const v = m.pos[t * 9 + i], x = i % 3; if (v < s.lo[x]) s.lo[x] = v; if (v > s.hi[x]) s.hi[x] = v; }
  }
  // soft things: the triangles that lie in one plane of their shape with others, and how big that plane is
  const PL = new Map(), key = new Array(m.count), stiff = new Uint8Array(m.count);
  for (let t = 0; t < m.count; t++) {
    if (!SOFT.test(m.mats[t])) continue; const o = t * 9, p = m.pos, N = m.nrm; if ([3, 6].some((v) => N[o] * N[o + v] + N[o + 1] * N[o + v + 1] + N[o + 2] * N[o + v + 2] < 0.985)) { stiff[t] = 1; continue; } const a = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]], b = [p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 1e-9 || n[1] > 0.9 * l) continue; // (cloth laid flat on something may be flat; one shaded round, a pleat's side, does not look it)
    const q = n.map((v) => v / l), k = (key[t] = of[t] + ':' + q.map((v) => Math.round(v * 40)).join() + ':' + Math.round((q[0] * p[o] + q[1] * p[o + 1] + q[2] * p[o + 2]) * 400)); PL.set(k, (PL.get(k) || 0) + l / 2);
  }
  for (let t = 0; t < m.count; t++) if (key[t]) stiff[t] = PL.get(key[t]) > 0.012 ? 2 : 1;
  const L = [...S.values()]; for (const s of L) s.d = s.hi.map((v, i) => v - s.lo[i]).sort((a, b) => b - a);
  return { L, of, stiff };
}

// one flat view: right, up and toward are the view's axes in the mesh's own (x right, y up, z to the front)
function view(m, of, L, stiff, R, U, D, box, out, weight = 1) {
  const at = (o, a) => m.pos[o] * a[0] + m.pos[o + 1] * a[1] + m.pos[o + 2] * a[2];
  const span = (a) => { let p = 0, q = 0; for (let i = 0; i < 3; i++) { p += a[i] * (a[i] > 0 ? box.lo[i] : box.hi[i]); q += a[i] * (a[i] > 0 ? box.hi[i] : box.lo[i]); } return [p, q]; };
  const [u0, u1] = span(R), [v0, v1] = span(U), px = Math.min(0.012, Math.max(0.003, Math.max(u1 - u0, v1 - v0) / 260)), W = Math.ceil((u1 - u0) / px) + 2, H = Math.ceil((v1 - v0) / px) + 2;
  const Z = new Float32Array(W * H).fill(-1e9), I = new Int32Array(W * H).fill(-1), fn = new Float32Array(m.count * 3);
  for (let t = 0; t < m.count; t++) {
    if (CLEAR.has(m.mats[t])) continue;
    const o = t * 9, A = [at(o, R), at(o, U), at(o, D)], B = [at(o + 3, R), at(o + 3, U), at(o + 3, D)], C = [at(o + 6, R), at(o + 6, U), at(o + 6, D)];
    const X = [(A[0] - u0) / px + 1, (B[0] - u0) / px + 1, (C[0] - u0) / px + 1], Y = [(A[1] - v0) / px + 1, (B[1] - v0) / px + 1, (C[1] - v0) / px + 1];
    const ar = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (ar < 1e-6) continue; // (facing away, or edge on)
    for (let y = Math.max(0, Math.ceil(Math.min(...Y) - 0.5)); y + 0.5 <= Math.max(...Y) && y < H; y++) for (let x = Math.max(0, Math.ceil(Math.min(...X) - 0.5)); x + 0.5 <= Math.max(...X) && x < W; x++) {
      const p = x + 0.5, q = y + 0.5, a = ((X[1] - p) * (Y[2] - q) - (X[2] - p) * (Y[1] - q)) / ar, b = ((X[2] - p) * (Y[0] - q) - (X[0] - p) * (Y[2] - q)) / ar, c = 1 - a - b;
      if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue;
      const z = a * A[2] + b * B[2] + c * C[2], i = y * W + x; if (z > Z[i]) { Z[i] = z; I[i] = t; }
    }
  }
  const N = (t) => { const o = t * 9; return [(m.nrm[o] + m.nrm[o + 3] + m.nrm[o + 6]) / 3, (m.nrm[o + 1] + m.nrm[o + 4] + m.nrm[o + 7]) / 3, (m.nrm[o + 2] + m.nrm[o + 5] + m.nrm[o + 8]) / 3]; };
  const g = (v) => Math.sqrt(Math.max(0, v)), tint = (t) => { const o = t * 9; return [g(m.col[o]), g(m.col[o + 1]), g(m.col[o + 2])]; };
  const NN = new Map(), nt = (t) => { let v = NN.get(t); if (!v) NN.set(t, (v = [N(t), tint(t)])); return v; };
  const edge = new Uint8Array(W * H);
  let seen = 0, marks = 0, square = 0, soft = 0, card = 0;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, t = I[i]; if (t < 0) { edge[i] = 1; continue; }
    seen++; const s = L[of[t]], [n, k] = nt(t); s.seen++; if (stiff[t]) { soft++; if (stiff[t] > 1) card++; }
    if (Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])) > 0.995) square++;
    let hit = 0;
    for (const j of [i + 1, i + W]) {
      const u = I[j]; if (u < 0) { edge[i] = 1; continue; } if (u === t) continue;
      const [n2, k2] = nt(u), dz = Math.abs(Z[i] - Z[j]), turn = n[0] * n2[0] + n[1] * n2[1] + n[2] * n2[2], dc = Math.abs(k[0] - k2[0]) + Math.abs(k[1] - k2[1]) + Math.abs(k[2] - k2[2]);
      if (dc > 0.09 || turn < 0.9 || dz > px * 2 + 0.003 || m.mats[t] !== m.mats[u]) { hit = 1; edge[i] = edge[j] = 1; if (dz < 0.009) { s.marks++; if (of[u] !== of[t]) L[of[u]].marks++; } }
    }
    marks += hit || (COURSES[m.mats[t]] || 0) * px;
  }
  // the widest blank square, by how plain its surface is
  const Q = new Uint16Array(W * H); let blank = 0, where = '';
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const i = y * W + x; if (edge[i] || I[i] < 0) continue; Q[i] = 1 + Math.min(Q[i - 1], Q[i - W], Q[i - W - 1]); const w = Q[i] * px * weight * own(m.mats[I[i]]); if (w > blank) { blank = w; where = m.parts[I[i]]; } }
  out.push({ area: seen * px * px, line: marks * px, blank, where, square, seen, soft, card });
}

const SEEN_AT = path.join(here, 'seen-behind.json'), SEEN = new Set(fs.existsSync(SEEN_AT) ? JSON.parse(fs.readFileSync(SEEN_AT, 'utf8')) : []);
export function measure(spec) {
  const B = F.build(spec, 0), m = B.mesh, box = { lo: [9, 9, 9], hi: [-9, -9, -9] };
  for (let i = 0; i < m.count * 9; i++) { const v = m.pos[i], x = i % 3; if (v < box.lo[x]) box.lo[x] = v; if (v > box.hi[x]) box.hi[x] = v; }
  const { L, of, stiff } = shapes(m), V = [], [w, h, d] = box.hi.map((v, i) => v - box.lo[i]);
  view(m, of, L, stiff, [1, 0, 0], [0, 1, 0], [0, 0, 1], box, V);
  if (d > 0.08) { view(m, of, L, stiff, [0, 0, -1], [0, 1, 0], [1, 0, 0], box, V, 0.7); view(m, of, L, stiff, [0, 0, 1], [0, 1, 0], [-1, 0, 0], box, V, 0.7); } // (a side is mostly against its neighbor)
  if (h < 1.5 && d > 0.08 && !B.meta.wall) view(m, of, L, stiff, [1, 0, 0], [0, 0, -1], [0, 1, 0], box, V);
  // its back, alone (a good front must not hide a bare one)
  let back = null; if (d > 0.08 && !B.meta.wall && (B.meta.behind || (B.meta.clearance || {}).back >= 0.5 || SEEN.has(spec.family + ':' + (spec.kind || spec.look || '')) || SEEN.has(spec.family))) { const K = []; view(m, of, L.map((s) => ({ ...s })), stiff, [-1, 0, 0], [0, 1, 0], [0, 0, -1], box, K); back = { blank: K[0].blank, where: K[0].where, lines: K[0].line / Math.max(1e-6, K[0].area), most: K[0].blank / Math.min(w, h) }; }
  const sum = (k) => V.reduce((a, v) => a + v[k], 0), worst = V.reduce((a, v) => (v.blank > a.blank ? v : a));
  // its goods and fittings: things a hand could pick up, that show
  const goods = L.filter((s) => s.d[0] > 0.05 && s.d[0] < 0.6 && s.d[1] > 0.03 && s.d[2] > 0.012 && s.seen > 25), bare = goods.filter((s) => s.n <= 44 && !(s.marks > 6) && own(s.mat) > 0);
  const cut = new Map(); for (const s of goods) { const k = s.d.map((v) => Math.round(v * 100)).join('x') + ':' + s.n; cut.set(k, (cut.get(k) || 0) + 1); }
  return { back, lines: sum('line') / Math.max(1e-6, sum('area')), blank: worst.blank, where: worst.where, boxy: sum('square') / Math.max(1, sum('seen')), small: L.filter((s) => s.d[0] < 0.09 || (s.d[1] < 0.035 && s.d[0] < 0.4)).length, goods: goods.length, bare: goods.length ? bare.reduce((a, s) => a + s.seen * own(s.mat), 0) / Math.max(1, sum('seen')) : 0, bareN: bare.length, same: goods.length >= 10 ? Math.max(...cut.values()) / goods.length : 0, soft: sum('soft') / Math.max(1, sum('seen')), stiff: sum('card') / Math.max(1, sum('soft')), size: Math.max(w, h, d), tris: m.count, floor: !!B.meta.floor, wall: !!B.meta.wall, thin: Math.min(w, h, d) };
}
// parts of a building, bare because the real thing is: their surface comes from the room they stand in
const BUILDING = { stair: 1, shaft: 1, dikewall: 1, yardshed: 1, yardroof: 1, platform: 1, stallwall: 1, partition: 1 };

// ---- the pass marks ---------------------------------------------------------------------------
const MARKS = { blank: 0.55, bare: 0.1, stiff: 0.5, lines: 9, boxy: 0.92, most: 0.6, backLines: 5 };
export function weak(r) { // (each fault by how far past its mark it is: 0 none, 2 the most)
  const w = {}, put = (k, v) => { if (v > 0.04) w[k] = Math.min(2, Math.round(v * 100) / 100); };
  put('blank', r.blank / MARKS.blank - 1); if (r.bareN >= 8) put('bare', (r.bare - MARKS.bare) / 0.1); // (a pile or a row of them, not a bench's legs)
  if (r.soft > 0.3 && r.thin > 0.08) put('stiff', (r.stiff - MARKS.stiff) / 0.25);
  if (r.thin > 0.08) { put('lines', MARKS.lines / Math.max(0.1, r.lines) - 1); if (r.small < 4) put('boxy', (r.boxy - MARKS.boxy) / 0.05 + 0.3 * (r.boxy > MARKS.boxy)); }
  // (a back may be plainer than a front, not a bare board: no blank square past the mark, nor one that is most of it)
  if (r.back) put('back', Math.max(r.back.blank / MARKS.blank - 1, r.back.blank > 0.35 ? (r.back.most - MARKS.most) / 0.4 : 0, MARKS.backLines / Math.max(0.1, r.back.lines) - 1));
  return w;
}
const total = (w) => Object.values(w).reduce((a, v) => a + v, 0);
const SAY = {
  blank: (r) => `too plain: ${Math.round(r.blank * 100)} cm of ${r.where} with nothing on it (panel it, seam it, wear it, or put something there)`,
  bare: (r) => `too plain: ${Math.round(r.bare * 100)}% of what shows is ${r.bareN} blocks with bare faces (use a kit: clothes, books, bottles, packs; or label them)`,
  stiff: (r) => `too plain: ${Math.round(r.stiff * 100)}% of its cloth is dead flat, like cardboard (F.garments hangs, folds and drapes)`,
  lines: (r) => `too simple: ${r.lines.toFixed(1)} m of edges and seams per square meter (needs ${MARKS.lines})`,
  boxy: (r) => `too simple: ${Math.round(r.boxy * 100)}% of it is square-on and only ${r.small} small parts (feet, handles, hinges, screws; round or slope something)`,
  back: (r) => `bare back, and people walk behind it: ${Math.round(r.back.blank * 100)} cm of ${r.back.where} with nothing on it, ${r.back.lines.toFixed(1)} m of edges per square meter (needs ${MARKS.backLines}): a framed panel, doors or shelves on a counter's staff side, vents, jacks, a cord`,
  same: (r) => `(advice) ${r.goods} goods, ${Math.round(r.same * 100)}% cut from one shape`,
};

// the whole list renewed: measured in six parts side by side, then written once
async function renew() {
  const N = 6, got = {}, parts = await Promise.all(Array.from({ length: N }, (_, k) => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--json', '--rolls', String(ROLLS), '--shard', `${k}/${N}`], { maxBuffer: 1 << 28 }, (e, s) => (e ? no(e) : ok(s))))));
  for (const l of parts.join('\n').split('\n')) if (l.startsWith('{')) { const o = JSON.parse(l); if (o.sum) got[o.id] = o.sum; }
  save(got); console.log('wrote', Object.keys(got).length);
}
const save = (known) => fs.writeFileSync(path.join(here, 'plain-known.json'), '{\n' + Object.keys(known).sort().map((k) => ` ${JSON.stringify(k)}: ${known[k]}`).join(',\n') + '\n}\n');

// ---- hard edges -------------------------------------------------------------------------------
// "Sharp" is for glass panes and thin sheet. A box thicker than 2 cm each way, drawn with no rounding and marked
// sharp to get past the furniture check, is a plain block whatever is printed on it: none in a new piece. Counted
// over the rolls of each kind, and of each sort of goods a piece can carry. Old ones are listed with their number
// in hard-known.json and may only go down; a lower number is written back with --write, a higher one never is.
const PANE = /glass|mirror|screen|lamp|acrylic|water|ice/, HARD = path.join(here, 'hard-known.json');
export const hardOf = (spec) => F.build(spec, 0).mesh.prims.filter((p) => p.sharp && p.r < 0.0015 && p.h.every((h) => h > 0.01) && !PANE.test(p.mat)).length;
function hardEdges() {
  const first = !fs.existsSync(HARD), known = first ? {} : JSON.parse(fs.readFileSync(HARD, 'utf8')); let bad = 0, n = 0, less = 0;
  F.list.forEach((id, q) => {
    if (want.length ? !want.some((w) => w.split(':')[0] === id) : q % shard[1] !== shard[0]) return;
    const sl = F.families[id].slots || {}, key = sl.kind ? 'kind' : sl.look ? 'look' : null, sets = [...(key ? sl[key].map((v) => [id + ':' + v, { [key]: [v] }]) : [[id, {}]]), ...(sl.goods || []).map((v) => [id + '#' + v, { goods: [v] }])];
    for (const [name, fix] of sets) {
      if (want.length && !want.some((w) => w === id || w === name)) continue;
      let c = 0, ok = false; for (let i = 0; i < 2; i++) try { c = Math.max(c, hardOf(F.roll(id, 70 + i, fix))); ok = true; } catch (e) { /* (a pairing the rules do not allow) */ }
      if (!ok) continue; n++; const was = known[name] || 0;
      if (first) { if (c) known[name] = c; continue; }
      if (c > was) { bad++; console.log(`FAIL ${name}: ${c} hard-edged blocks (${was ? 'was ' + was : 'a new piece may have none'}): round their edges (r 0.002 to 0.006), or draw what they really are`); } else if (c < was) { less++; if (c) known[name] = c; else delete known[name]; }
    }
  });
  if (first || (less && flag('--write'))) fs.writeFileSync(HARD, '{\n' + Object.keys(known).sort().map((k) => ` ${JSON.stringify(k)}: ${known[k]}`).join(',\n') + '\n}\n');
  console.log(`hard edges: ${n} looked at, ${bad} worse, ${less} better`); return bad;
}

function main() {
  if (flag('--hard')) { if (hardEdges()) { console.log('FAILED'); process.exit(1); } console.log('ALL PASSED'); return; }
  if (flag('--write') && !want.length) return renew();
  const KNOWN = path.join(here, 'plain-known.json'), known = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) : {};
  const out = []; let bad = 0, n = 0;
  F.list.forEach((id, q) => {
    if (want.length ? !want.some((w) => w.split(':')[0] === id) : q % shard[1] !== shard[0]) return;
    if (BUILDING[id] || F.families[id].kind === 'floor') return;
    const sl = F.families[id].slots || {}, key = sl.kind ? 'kind' : sl.look ? 'look' : null;
    for (const v of key ? sl[key] : [null]) {
      const name = id + (v ? ':' + v : ''); if (want.length && !want.some((w) => w === id || w === name)) continue;
      const R = []; for (let i = 0; i < ROLLS; i++) { const r = measure(F.roll(id, 70 + i, v ? { [key]: [v] } : {})); if (!r.floor) R.push([r, weak(r)]); }
      if (!R.length) continue;
      n++; R.sort((a, b) => total(a[1]) - total(b[1])); const [r, w] = R[R.length >> 1], sum = Math.round(total(w) * 100) / 100; // (its middle roll)
      if (flag('--json')) { console.log(JSON.stringify({ id: name, sum, w, ...r })); continue; }
      const was = known[name] || 0; out.push({ name, sum, w, r });
      if (sum > 0 && (flag('--rank') || want.length || sum > was + 0.2)) { const fail = sum > was + 0.2; if (fail) bad++; if (!flag('--rank') && !flag('--write')) { console.log(`${fail ? 'FAIL' : 'known'} ${name} (${sum}${was ? ', was ' + was : ''})`); for (const k of Object.keys(w)) console.log('     ' + SAY[k](r)); if (r.same > 0.85 && want.length) console.log('     ' + SAY.same(r)); } }
    }
  });
  if (flag('--json')) return;
  if (flag('--rank')) for (const o of out.filter((o) => o.sum).sort((a, b) => b.sum - a.sum)) console.log(String(o.sum).padEnd(5), o.name.padEnd(28), Object.entries(o.w).map(([k, v]) => k + ' ' + v).join('  '));
  if (flag('--write')) { for (const o of out) if (o.sum) known[o.name] = o.sum; else delete known[o.name]; save(known); console.log('wrote', Object.keys(known).length); return; }
  console.log(`${n} kinds of piece, ${out.filter((o) => o.sum).length} below the mark, ${Object.keys(known).length} known`);
  if (!flag('--rank')) bad += hardEdges();
  console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); if (bad && !flag('--rank')) process.exit(1);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
