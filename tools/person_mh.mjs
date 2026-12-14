// Map Builder person kit from the MakeHuman CC0 body -> js/person-kit.js, js/person-clips.js and
// the textures in assets/people/. Plain Node (18+), plus Python with Pillow to read the JPEG/PNG
// textures. Run from the repo root:
//
//   node tools/person_mh.mjs --src "D:/claudecode/_ext/kblood-cc/output"
//
//   --src DIR   the output/ folder of kblood/CharacterCreator (its generated files are CC0-1.0:
//               base_body.glb, base_body.joints.json, clothing_briefs/panties/bra.glb). Only those
//               CC0 files are read; none of that project's (GPL) code is used.
//
// What it makes
//   * Two frames on one MakeHuman body: 'man' (gender_male 1) and 'woman' (gender_female 1, the
//     breasts at their default size). Each frame's skeleton follows its morphs (the joints sidecar:
//     the offset of every bone head per morph), so animation pivots at the right joints.
//   * Body piece per frame at three levels of detail: lod 0 (the full mesh, eyes, eyebrows, lashes;
//     uv for the textured look), lod 1 (~4,000 triangles, for the map) and lod 2 (~1,200, far off).
//     The map draws flat colours, so every triangle carries a 'tint' (rgb, /128) baked from the skin
//     texture against its mean colour: the person's chosen skin colour times the tint keeps lips,
//     nipples, knuckles and shading.
//   * Default underwear (briefs; panties + bra) merged in as the 'underwear' role.
//   * Slider morphs (offsets at +1 / -1, correctives for the frame's sex included): weight, muscle,
//     breasts (woman), and the weight x muscle cross-correctives as 'weight*muscle:pp|pn|np|nn'.
//   * Clips: the Quaternius clips (tools/ual/clips.js, on the mannequin in tools/ual/skeleton.json,
//     made by tools/person_clips.py) retargeted onto each frame: each bone's world turn away from
//     the mannequin's rest, applied to the body's rest after lining the two rests up (bone
//     direction; hands and fingers also roll, by the palm), hips moved by the hip-height ratio.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SRC = arg('src', 'D:/claudecode/_ext/kblood-cc/output');
const OUT_KIT = path.join(ROOT, 'js', 'person-kit.js');
const OUT_CLIPS = path.join(ROOT, 'js', 'person-clips.js');
const OUT_ASSETS = path.join(ROOT, 'assets', 'people');
const POS_UNIT = 0.0001, Q_UNIT = 1 / 32767;
const LOD_TRIS = { 1: 4000, 2: 1200 };
// MakeHuman's macro ends are mild (its weight_max moves the belly ~2 cm): the slider's +-1 goes this
// many times as far, so the map can have visibly heavier and thinner people
const GAIN = { weight: 2.5, muscle: 1.5, breasts: 1 };
const gainOf = (k) => GAIN[k.replace(/_neg$/, '')] || 1;

// ---- glTF reading ----------------------------------------------------------------------------------
function readGlb(file) {
  const b = fs.readFileSync(file);
  const jl = b.readUInt32LE(12), json = JSON.parse(b.slice(20, 20 + jl).toString());
  const bo = 20 + jl, bl = b.readUInt32LE(bo);
  return { json, bin: b.subarray(bo + 8, bo + 8 + bl), file };
}
const COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const CT = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 0], 5126: [Float32Array, 0] };
// accessor -> Float32Array (normalised ints scaled), or raw ints when raw
function accessor(g, i, raw) {
  const a = g.json.accessors[i], n = COMPS[a.type], [T, norm] = CT[a.componentType], out = new Float32Array(a.count * n);
  if (a.bufferView != null) {
    const v = g.json.bufferViews[a.bufferView], es = T.BYTES_PER_ELEMENT, stride = v.byteStride || es * n;
    const base = (v.byteOffset || 0) + (a.byteOffset || 0), dv = new DataView(g.bin.buffer, g.bin.byteOffset);
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) {
      let x = dv[get](base + e * stride + c * es, true);
      if (a.normalized && norm && !raw) x = Math.max(x / norm, -1);
      out[e * n + c] = x;
    }
  }
  if (a.sparse) {
    const s = a.sparse, idx = accessorView(g, s.indices.bufferView, s.indices.byteOffset || 0, s.count, 1, s.indices.componentType);
    const val = accessorView(g, s.values.bufferView, s.values.byteOffset || 0, s.count, n, a.componentType);
    for (let k = 0; k < s.count; k++) for (let c = 0; c < n; c++) out[idx[k] * n + c] = a.normalized && norm && !raw ? Math.max(val[k * n + c] / norm, -1) : val[k * n + c];
  }
  return out;
}
function accessorView(g, view, off, count, n, ct) {
  const v = g.json.bufferViews[view], [T] = CT[ct], dv = new DataView(g.bin.buffer, g.bin.byteOffset), es = T.BYTES_PER_ELEMENT, out = new Float32Array(count * n);
  const get = { 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32', 5122: 'getInt16' }[ct];
  for (let i = 0; i < count * n; i++) out[i] = dv[get]((v.byteOffset || 0) + off + i * es, true);
  return out;
}

// ---- 4x4 column-major + quaternions ---------------------------------------------------------------
const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function inv(m) {
  const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
  const A = e * i - f * h, B = f * g - d * i, Cc = d * h - e * g, det = a * A + b * B + c * Cc || 1e-12;
  const r = [A / det, B / det, Cc / det, 0, (c * h - b * i) / det, (a * i - c * g) / det, (b * g - a * h) / det, 0, (b * f - c * e) / det, (c * d - a * f) / det, (a * e - b * d) / det, 0, 0, 0, 0, 1];
  r[12] = -(r[0] * m[12] + r[4] * m[13] + r[8] * m[14]);
  r[13] = -(r[1] * m[12] + r[5] * m[13] + r[9] * m[14]);
  r[14] = -(r[2] * m[12] + r[6] * m[13] + r[10] * m[14]);
  return r;
}
function compose(t, q, s) {
  const [x, y, z, w] = q || [0, 0, 0, 1], [sx, sy, sz] = s || [1, 1, 1];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    (t || [0, 0, 0])[0], (t || [0, 0, 0])[1], (t || [0, 0, 0])[2], 1];
}
function quatOf(m) { // rotation part (normalised columns) -> [x,y,z,w]
  const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
  const r00 = m[0] / sx, r10 = m[1] / sx, r20 = m[2] / sx, r01 = m[4] / sy, r11 = m[5] / sy, r21 = m[6] / sy, r02 = m[8] / sz, r12 = m[9] / sz, r22 = m[10] / sz;
  const tr = r00 + r11 + r22; let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(r21 - r12) / s, (r02 - r20) / s, (r10 - r01) / s, s / 4]; }
  else if (r00 > r11 && r00 > r22) { const s = Math.sqrt(1 + r00 - r11 - r22) * 2; q = [s / 4, (r01 + r10) / s, (r02 + r20) / s, (r21 - r12) / s]; }
  else if (r11 > r22) { const s = Math.sqrt(1 + r11 - r00 - r22) * 2; q = [(r01 + r10) / s, s / 4, (r12 + r21) / s, (r02 - r20) / s]; }
  else { const s = Math.sqrt(1 + r22 - r00 - r11) * 2; q = [(r02 + r20) / s, (r12 + r21) / s, s / 4, (r10 - r01) / s]; }
  return qn(q);
}
const qn = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const qrot = (q, v) => { const p = qmul(qmul(q, [v[0], v[1], v[2], 0]), qinv(q)); return [p[0], p[1], p[2]]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => scl(a, 1 / (Math.hypot(...a) || 1));
function qFromTo(a, b) { // shortest turn taking unit a onto unit b
  const d = dot(a, b);
  if (d < -0.999999) { let ax = cross([1, 0, 0], a); if (Math.hypot(...ax) < 1e-6) ax = cross([0, 1, 0], a); return qn([...nrm(ax), 0]); }
  return qn([...cross(a, b), 1 + d]);
}
function qFromBasis(x, y, z) { return quatOf([...x, 0, ...y, 0, ...z, 0, 0, 0, 0, 1]); }
const pos = (m) => [m[12], m[13], m[14]];

// ---- the body ------------------------------------------------------------------------------------
const body = readGlb(path.join(SRC, 'base_body.glb'));
const joints = JSON.parse(fs.readFileSync(path.join(SRC, 'base_body.joints.json'), 'utf8'));
const NODES = body.json.nodes;
const parentOf = new Map();
NODES.forEach((n, i) => (n.children || []).forEach((c) => parentOf.set(c, i)));
const localOf = (n) => (n.matrix ? n.matrix.slice() : compose(n.translation, n.rotation, n.scale));
const worldOf = (i) => { let m = localOf(NODES[i]); for (let p = parentOf.get(i); p != null; p = parentOf.get(p)) m = mul(localOf(NODES[p]), m); return m; };
const skin = body.json.skins[0];
// bones in parent-first order
const jointNodes = skin.joints.slice();
const order = [];
const isJoint = new Set(jointNodes);
(function walk(i) { if (isJoint.has(i)) order.push(i); for (const c of NODES[i].children || []) walk(c); })(body.json.scenes[0].nodes[0]);
for (const r of body.json.scenes[0].nodes.slice(1)) (function walk(i) { if (isJoint.has(i) && !order.includes(i)) order.push(i); for (const c of NODES[i].children || []) walk(c); })(r);
if (order.length !== jointNodes.length) throw new Error('bone order: ' + order.length + ' of ' + jointNodes.length);
const BONES = order.map((ni) => NODES[ni].name);
const boneIdx = new Map(BONES.map((n, i) => [n, i]));
const boneParent = order.map((ni) => { let p = parentOf.get(ni); while (p != null && !isJoint.has(p)) p = parentOf.get(p); return p == null ? -1 : order.indexOf(p); });
const restWorld = order.map((ni) => worldOf(ni)); // rest world matrices (scene space)
// check rest == inverse bind matrices
{
  const ibm = accessor(body, skin.inverseBindMatrices);
  let worst = 0;
  jointNodes.forEach((ni, j) => { const w = restWorld[order.indexOf(ni)], m = mul(w, Array.from(ibm.subarray(j * 16, j * 16 + 16))); for (let k = 0; k < 16; k++) worst = Math.max(worst, Math.abs(m[k] - I4()[k])); });
  console.log('rest vs bind: worst', worst.toExponential(2));
}

// ---- sliders -> morph influences ---------------------------------------------------------------------
// slider values -> {target: weight}: each slider drives its neg / pos target, correctives are the
// products of the two influences they are named after (corr_a__b)
const SL = { gender: ['gender_female', 'gender_male'], weight: ['weight_min', 'weight_max'], muscle: ['muscle_min', 'muscle_max'], breastSize: ['breast_cup_min', 'breast_cup_max'], breastFirm: ['breast_firm_min', 'breast_firm_max'] };
function influences(v) {
  const o = {};
  for (const [k, [neg, posT]] of Object.entries(SL)) { const x = Math.max(-1, Math.min(1, v[k] || 0)); o[neg] = x < 0 ? -x : 0; o[posT] = x > 0 ? x : 0; }
  return o;
}
const FRAMES = {
  man: { name: 'Man', sliders: { gender: 1 } },
  woman: { name: 'Woman', sliders: { gender: -1, breastSize: 0.35, breastFirm: 0.45 } },
};

// ---- mesh parts --------------------------------------------------------------------------------------
// role per primitive material
const ROLE_OF_MAT = { Skin: 'skin', Eyebrow: 'brow', Eyelash: 'lash', Eye: 'sclera', Iris: 'eyes', Cornea: null, Teeth: null, Tongue: null };
function meshNodes(g) { const out = []; g.json.nodes.forEach((n, i) => { if (n.mesh != null) out.push(i); }); return out; }
// every primitive -> {role, pos, nrm, uv, j (body bone index), w, idx, targets: {name: Float32Array}}
function primsOf(g, roleOverride) {
  const parentG = new Map(); g.json.nodes.forEach((n, i) => (n.children || []).forEach((c) => parentG.set(c, i)));
  const wOf = (i) => { let m = localOf(g.json.nodes[i]); for (let p = parentG.get(i); p != null; p = parentG.get(p)) m = mul(localOf(g.json.nodes[p]), m); return m; };
  const out = [];
  for (const ni of meshNodes(g)) {
    const node = g.json.nodes[ni], mesh = g.json.meshes[node.mesh], M = wOf(ni);
    const names = (mesh.extras && mesh.extras.targetNames) || [];
    const sk = g.json.skins[node.skin], remap = sk.joints.map((jn) => { const b = boneIdx.get(g.json.nodes[jn].name); if (b == null) throw new Error('bone ' + g.json.nodes[jn].name); return b; });
    for (const p of mesh.primitives) {
      const mat = g.json.materials[p.material].name;
      const role = roleOverride || ROLE_OF_MAT[mat];
      if (role === undefined) throw new Error('material ' + mat);
      if (!role) continue;
      const P = accessor(g, p.attributes.POSITION), n = P.length / 3;
      const T = p.attributes.TEXCOORD_0 != null ? accessor(g, p.attributes.TEXCOORD_0) : new Float32Array(n * 2);
      const J = accessor(g, p.attributes.JOINTS_0, true), W = accessor(g, p.attributes.WEIGHTS_0);
      const idx = Array.from(accessor(g, p.indices, true));
      const xf = (v) => [M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]];
      const xv = (v) => [M[0] * v[0] + M[4] * v[1] + M[8] * v[2], M[1] * v[0] + M[5] * v[1] + M[9] * v[2], M[2] * v[0] + M[6] * v[1] + M[10] * v[2]];
      const pos3 = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) pos3.set(xf([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), i * 3);
      const targets = {};
      (p.targets || []).forEach((t, k) => {
        const d = accessor(g, t.POSITION), o = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) o.set(xv([d[i * 3], d[i * 3 + 1], d[i * 3 + 2]]), i * 3);
        targets[names[k]] = o;
      });
      const jj = new Uint8Array(n * 4);
      for (let i = 0; i < n * 4; i++) jj[i] = remap[J[i]];
      out.push({ role, mat, pos: pos3, uv: T, j: jj, w: W, idx, targets, n });
    }
  }
  return out;
}
const PARTS_BODY = primsOf(body);
const UNDER = { man: ['clothing_briefs.glb'], woman: ['clothing_panties.glb', 'clothing_bra.glb'] };

// ---- textures ----------------------------------------------------------------------------------------
fs.mkdirSync(OUT_ASSETS, { recursive: true });
const IMG = body.json.images.map((im) => { const v = body.json.bufferViews[im.bufferView]; return { name: im.name, mime: im.mimeType, bytes: body.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength) }; });
const texOfMat = (name) => { const m = body.json.materials.find((x) => x.name === name), t = m && m.pbrMetallicRoughness.baseColorTexture; return t ? IMG[body.json.textures[t.index].source] : null; };
const TEX = {};
for (const [role, mat] of [['skin', 'Skin'], ['sclera', 'Eye'], ['eyes', 'Iris'], ['brow', 'Eyebrow'], ['lash', 'Eyelash']]) {
  const im = texOfMat(mat);
  if (!im) continue;
  const file = role + (im.mime === 'image/png' ? '.png' : '.jpg');
  fs.writeFileSync(path.join(OUT_ASSETS, file), im.bytes);
  const m = body.json.materials.find((x) => x.name === mat);
  TEX[role] = { src: 'assets/people/' + file, alpha: m.alphaMode === 'MASK' || undefined };
}
// the skin texture's pixels (downsized) through Python + Pillow, for the baked tints
const TW = 512;
const skinPx = execFileSync('python', ['-c', `import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB').resize((${TW}, ${TW}), Image.LANCZOS)
sys.stdout.buffer.write(im.tobytes())`, path.join(OUT_ASSETS, 'skin.jpg')], { maxBuffer: 64 << 20 });
const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
function skinAt(u, v) { // bilinear, linear rgb; glTF uv: v = 0 at the image top
  const x = Math.max(0, Math.min(TW - 1.001, u * TW - 0.5)), y = Math.max(0, Math.min(TW - 1.001, v * TW - 0.5));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, o = [0, 0, 0];
  for (const [xx, yy, w] of [[x0, y0, (1 - fx) * (1 - fy)], [x0 + 1, y0, fx * (1 - fy)], [x0, y0 + 1, (1 - fx) * fy], [x0 + 1, y0 + 1, fx * fy]]) {
    const k = (yy * TW + xx) * 3;
    for (let c = 0; c < 3; c++) o[c] += lin(skinPx[k + c] / 255) * w;
  }
  return o;
}

// ---- build a frame -----------------------------------------------------------------------------------
function frameMesh(fid) {
  const F = FRAMES[fid], inf = influences(F.sliders);
  const parts = PARTS_BODY.concat(...UNDER[fid].map((f) => primsOf(readGlb(path.join(SRC, f)), 'underwear')));
  // offsets for a slider setting, relative to the frame's base: per part Float32Array
  const allNames = new Set(); parts.forEach((p) => Object.keys(p.targets).forEach((k) => allNames.add(k)));
  const corr = [...allNames].filter((k) => k.startsWith('corr_')).map((k) => { const m = k.slice(5).split('__'); return [k, m[0], m[1]]; });
  const full = (vals) => { const o = influences(vals); for (const [k, a, b] of corr) o[k] = (o[a] || 0) * (o[b] || 0); return o; };
  const infBase = full(F.sliders);
  const deltaOf = (p, w) => { const o = new Float32Array(p.n * 3); for (const [k, x] of Object.entries(w)) { if (!x || !p.targets[k]) continue; const d = p.targets[k]; for (let i = 0; i < o.length; i++) o[i] += d[i] * x; } return o; };
  const diff = (p, vals) => { const a = deltaOf(p, full(vals)), b = deltaOf(p, infBase); for (let i = 0; i < a.length; i++) a[i] -= b[i]; return a; };
  const S = (o) => Object.assign({}, F.sliders, o);
  const morphDefs = { weight: S({ weight: 1 }), weight_neg: S({ weight: -1 }), muscle: S({ muscle: 1 }), muscle_neg: S({ muscle: -1 }) };
  if (fid === 'woman') Object.assign(morphDefs, { breasts: S({ breastSize: 1 }), breasts_neg: S({ breastSize: -1 }) });
  const crossDefs = { 'weight*muscle:pp': [1, 1], 'weight*muscle:pn': [1, -1], 'weight*muscle:np': [-1, 1], 'weight*muscle:nn': [-1, -1] };
  // gather into one vertex list
  const V = { pos: [], uv: [], j: [], w: [], morph: {} }, tris = [], roles = [];
  for (const k of [...Object.keys(morphDefs), ...Object.keys(crossDefs)]) V.morph[k] = [];
  for (const p of parts) {
    const base = V.pos.length / 3, b = deltaOf(p, infBase);
    for (let i = 0; i < p.n; i++) {
      V.pos.push(p.pos[i * 3] + b[i * 3], p.pos[i * 3 + 1] + b[i * 3 + 1], p.pos[i * 3 + 2] + b[i * 3 + 2]);
      V.uv.push(p.uv[i * 2], p.uv[i * 2 + 1]);
      // 4 strongest weights, uint8 summing to 255
      const ws = [0, 1, 2, 3].map((k) => [p.j[i * 4 + k], p.w[i * 4 + k]]).sort((a, c) => c[1] - a[1]);
      const tot = ws.reduce((s, x) => s + x[1], 0) || 1;
      let q = ws.map((x) => Math.round((x[1] / tot) * 255));
      q[0] += 255 - q.reduce((s, x) => s + x, 0);
      ws.forEach((x, k) => { V.j.push(q[k] ? x[0] : 0); V.w.push(q[k]); });
    }
    for (const [k, vals] of Object.entries(morphDefs)) { const d = diff(p, vals), gk = gainOf(k); for (let i = 0; i < d.length; i++) V.morph[k].push(d[i] * gk); }
    for (const [k, [sw, sm]] of Object.entries(crossDefs)) {
      const both = diff(p, S({ weight: sw, muscle: sm })), w1 = diff(p, S({ weight: sw })), m1 = diff(p, S({ muscle: sm }));
      for (let i = 0; i < both.length; i++) V.morph[k].push(both[i] - w1[i] - m1[i]); // (not boosted: their product runs away)
    }
    for (let t = 0; t < p.idx.length; t += 3) { tris.push(base + p.idx[t], base + p.idx[t + 1], base + p.idx[t + 2]); roles.push(p.role); }
  }
  // the skeleton follows the frame's morphs (bone heads moved, rotations kept)
  const heads = restWorld.map((m) => pos(m));
  for (const [k, x] of Object.entries(inf)) { if (!x || !joints.morphs[k]) continue; for (const [bn, d] of Object.entries(joints.morphs[k])) { const i = boneIdx.get(bn); if (i != null) heads[i] = add(heads[i], scl(d, x)); } }
  const world = restWorld.map((m, i) => { const o = m.slice(); o[12] = heads[i][0]; o[13] = heads[i][1]; o[14] = heads[i][2]; return o; });
  const bind = world.map((m, i) => (boneParent[i] < 0 ? m : mul(inv(world[boneParent[i]]), m)));
  return { V, tris, roles, world, bind };
}

// tint per triangle (skin only): texture / its mean, sampled at the centroid and the corners
function tints(V, tris, roles) {
  const t = new Float32Array(roles.length * 3).fill(1), samples = [];
  for (let i = 0; i < roles.length; i++) {
    if (roles[i] !== 'skin') continue;
    const uv = (c) => [V.uv[tris[i * 3 + c] * 2], V.uv[tris[i * 3 + c] * 2 + 1]];
    const a = uv(0), b = uv(1), c = uv(2), m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
    const s = [skinAt(...m), skinAt(...a), skinAt(...b), skinAt(...c)];
    const rgb = [0, 1, 2].map((k) => s[0][k] * 0.5 + (s[1][k] + s[2][k] + s[3][k]) / 6);
    samples.push([i, rgb]);
  }
  // the mean of the middle tones (not the darkest creases or brightest highlights)
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const sorted = samples.map((s) => s[1]).sort((a, b) => lum(a) - lum(b)), mid = sorted.slice(Math.floor(sorted.length * 0.2), Math.floor(sorted.length * 0.8));
  const mean = [0, 1, 2].map((k) => mid.reduce((s, c) => s + c[k], 0) / mid.length);
  for (const [i, rgb] of samples) for (let k = 0; k < 3; k++) t[i * 3 + k] = Math.min(1.99, rgb[k] / mean[k]);
  return { t, mean };
}

// vertex clustering for the lighter copies: one vertex per grid cell (per role), triangles that
// collapse dropped. Cell size searched to land near the wanted triangle count.
function cluster(V, tris, roles, tint, want, keepRoles) {
  const nv = V.pos.length / 3;
  let lo = 0.004, hi = 0.2, best = null;
  for (let it = 0; it < 18; it++) {
    const cell = Math.sqrt(lo * hi), r = clusterAt(cell);
    if (!best || Math.abs(r.count - want) < Math.abs(best.count - want)) best = r;
    if (r.count > want) lo = cell; else hi = cell;
  }
  return best;
  function clusterAt(cell) {
    const key = new Map(), of = new Int32Array(nv).fill(-1);
    const used = new Uint8Array(nv);
    for (let i = 0; i < roles.length; i++) if (keepRoles.includes(roles[i])) for (let c = 0; c < 3; c++) used[tris[i * 3 + c]] = 1;
    const roleOfV = new Array(nv);
    for (let i = 0; i < roles.length; i++) for (let c = 0; c < 3; c++) roleOfV[tris[i * 3 + c]] = roles[i];
    let n = 0;
    for (let v = 0; v < nv; v++) {
      if (!used[v]) continue;
      const k = roleOfV[v] + ':' + Math.floor(V.pos[v * 3] / cell) + ',' + Math.floor(V.pos[v * 3 + 1] / cell) + ',' + Math.floor(V.pos[v * 3 + 2] / cell);
      if (!key.has(k)) key.set(k, n++);
      of[v] = key.get(k);
    }
    const out = [], outRoles = [], outTint = [], seen = new Set();
    for (let i = 0; i < roles.length; i++) {
      if (!keepRoles.includes(roles[i])) continue;
      const a = of[tris[i * 3]], b = of[tris[i * 3 + 1]], c = of[tris[i * 3 + 2]];
      if (a === b || b === c || a === c) continue;
      const s = [a, b, c].sort((x, y) => x - y).join(',');
      if (seen.has(s)) continue;
      seen.add(s);
      out.push(a, b, c); outRoles.push(roles[i]); outTint.push(tint[i * 3], tint[i * 3 + 1], tint[i * 3 + 2]);
    }
    return { count: outRoles.length, cell, of, n, tris: out, roles: outRoles, tint: outTint };
  }
}
// the clustered vertex data: means of positions / morphs, weights of the member nearest the mean
function clusterVerts(V, r) {
  const nv = V.pos.length / 3, sum = new Float64Array(r.n * 3), cnt = new Float64Array(r.n);
  for (let v = 0; v < nv; v++) { const c = r.of[v]; if (c < 0) continue; cnt[c]++; for (let k = 0; k < 3; k++) sum[c * 3 + k] += V.pos[v * 3 + k]; }
  const P = []; for (let c = 0; c < r.n; c++) for (let k = 0; k < 3; k++) P.push(sum[c * 3 + k] / (cnt[c] || 1));
  const near = new Int32Array(r.n).fill(-1), nd = new Float64Array(r.n).fill(Infinity);
  for (let v = 0; v < nv; v++) { const c = r.of[v]; if (c < 0) continue; const d = (V.pos[v * 3] - P[c * 3]) ** 2 + (V.pos[v * 3 + 1] - P[c * 3 + 1]) ** 2 + (V.pos[v * 3 + 2] - P[c * 3 + 2]) ** 2; if (d < nd[c]) (nd[c] = d), (near[c] = v); }
  const out = { pos: P, uv: [], j: [], w: [], morph: {} };
  for (let c = 0; c < r.n; c++) { const v = near[c]; out.uv.push(V.uv[v * 2], V.uv[v * 2 + 1]); for (let k = 0; k < 4; k++) { out.j.push(V.j[v * 4 + k]); out.w.push(V.w[v * 4 + k]); } }
  for (const [k, arr] of Object.entries(V.morph)) {
    const s = new Float64Array(r.n * 3);
    for (let v = 0; v < nv; v++) { const c = r.of[v]; if (c < 0) continue; for (let q = 0; q < 3; q++) s[c * 3 + q] += arr[v * 3 + q]; }
    out.morph[k] = Array.from(s, (x, i) => x / (cnt[Math.floor(i / 3)] || 1));
  }
  return out;
}
// drop vertices no triangle uses
function compact(V, tris) {
  const map = new Map(), out = { pos: [], uv: [], j: [], w: [], morph: {} }, idx = [];
  for (const k of Object.keys(V.morph)) out.morph[k] = [];
  for (const v of tris) {
    if (!map.has(v)) {
      map.set(v, map.size);
      out.pos.push(V.pos[v * 3], V.pos[v * 3 + 1], V.pos[v * 3 + 2]); out.uv.push(V.uv[v * 2], V.uv[v * 2 + 1]);
      for (let k = 0; k < 4; k++) { out.j.push(V.j[v * 4 + k]); out.w.push(V.w[v * 4 + k]); }
      for (const k of Object.keys(V.morph)) out.morph[k].push(V.morph[k][v * 3], V.morph[k][v * 3 + 1], V.morph[k][v * 3 + 2]);
    }
    idx.push(map.get(v));
  }
  return { V: out, tris: idx };
}

// ---- encoding ----------------------------------------------------------------------------------------
const b64 = (typed) => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString('base64');
const i16 = (arr, unit) => Int16Array.from(arr, (x) => Math.max(-32767, Math.min(32767, Math.round(x / unit))));
const ROLES = ['skin', 'eyes', 'hair', 'hair2', 'top', 'top2', 'detail', 'bottom', 'socks', 'shoes', 'underwear', 'sclera', 'sole', 'outer', 'brow', 'lash'];
function piece(fid, lod, V, tris, roles, tint, uv) {
  const n = V.pos.length / 3, box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], V.pos[i * 3 + k]); box[k + 3] = Math.max(box[k + 3], V.pos[i * 3 + k]); }
  if (n > 65535) throw new Error('too many vertices for Uint16 indices: ' + n);
  const p = {
    id: fid, slot: 'body', frame: fid, name: FRAMES[fid].name, from: 'MakeHuman base mesh (CC0) via kblood/CharacterCreator output', native: true, lod,
    verts: n, tris: roles.length, box: box.map((x) => Math.round(x * 1e4) / 1e4),
    pos: b64(i16(V.pos, POS_UNIT)), joints: b64(Uint8Array.from(V.j)), weights: b64(Uint8Array.from(V.w)),
    index: b64(Uint16Array.from(tris)), roles: b64(Uint8Array.from(roles, (r) => ROLES.indexOf(r))),
    tint: b64(Uint8Array.from(tint, (x) => Math.max(0, Math.min(255, Math.round(x * 128))))),
    morphs: {},
  };
  if (uv) p.uv = b64(Uint16Array.from(V.uv, (x) => Math.max(0, Math.min(65535, Math.round(x * 65535)))));
  for (const [k, arr] of Object.entries(V.morph)) {
    let mx = 0; for (const x of arr) mx = Math.max(mx, Math.abs(x));
    if (mx > 0.0003) p.morphs[k] = b64(i16(arr, POS_UNIT));
  }
  return p;
}

// ---- clips -------------------------------------------------------------------------------------------
global.window = {};
const ual = JSON.parse(fs.readFileSync(path.join(here, 'ual', 'skeleton.json'), 'utf8'));
new Function('window', fs.readFileSync(path.join(here, 'ual', 'clips.js'), 'utf8'))(global.window);
const SRC_CLIPS = global.window.MB.personClips;
const sBones = ual.bones, sIdx = new Map(sBones.map((b, i) => [b.name.toLowerCase(), i]));
const sWorlds = (locals) => { const out = []; for (let i = 0; i < sBones.length; i++) out.push(sBones[i].parent >= 0 ? mul(out[sBones[i].parent], locals[i]) : locals[i].slice()); return out; };
const sRest = sWorlds(sBones.map((b) => b.bind));
const fromB64 = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

function retargetSetup(world) {
  // per target bone: source index, source rest rotation inverse, target rest rotation, alignment
  const prefer = { hand_l: 'middle_01_l', hand_r: 'middle_01_r', pelvis: 'spine_01', spine_03: 'neck_01', foot_l: 'ball_l', foot_r: 'ball_r' };
  const tHead = world.map(pos), tQ = world.map(quatOf), sHead = sRest.map(pos), sQ = sRest.map(quatOf);
  const S = (n) => sIdx.get(n.toLowerCase());
  const map = BONES.map((n, i) => {
    const s = S(n);
    if (s == null) throw new Error('no source bone for ' + n);
    let child = prefer[n] || null;
    if (!child) { const c = BONES.findIndex((m, k) => boneParent[k] === i && S(m) != null); child = c >= 0 ? BONES[c] : null; }
    return { s, child };
  });
  const A = [];
  BONES.forEach((n, i) => {
    const { s, child } = map[i];
    let a = [0, 0, 0, 1];
    if (child && n !== 'Root' && n !== 'pelvis') {
      const ci = boneIdx.get(child), cs = S(child);
      const dS = nrm(sub(sHead[cs], sHead[s])), dT = nrm(sub(tHead[ci], tHead[i]));
      a = qFromTo(dT, dS);
      const side = n.match(/_([lr])$/);
      if (side && /^(hand|index|middle|ring|pinky|thumb)/.test(n)) {
        const k = side[1];
        const frameQ = (head, at, d) => { const w = sub(head(at('index_01_' + k)), head(at('pinky_01_' + k))); const y = nrm(sub(w, scl(d, dot(w, d)))); return qFromBasis(d, y, cross(d, y)); };
        const fs_ = frameQ((i2) => sHead[i2], S, dS), ft = frameQ((i2) => tHead[i2], (m) => boneIdx.get(m), dT);
        a = qmul(fs_, qinv(ft));
      }
    } else if (!child && boneParent[i] >= 0) a = A[boneParent[i]];
    A.push(a);
  });
  const hipS = sHead[S('pelvis')], hipT = tHead[boneIdx.get('pelvis')];
  return { map, A, tQ, sQinv: sQ.map(qinv), hipS, hipT, hipScale: hipT[1] / hipS[1] };
}
// one source pose (locals, 16 per bone) -> target local [quat, translation] per bone
function retargetPose(R, world, bind, srcLocals) {
  const sw = sWorlds(srcLocals), out = [], tw = [];
  for (let i = 0; i < BONES.length; i++) {
    const s = R.map[i].s;
    const D = qmul(quatOf(sw[s]), R.sQinv[s]);
    const W = qmul(qmul(D, R.A[i]), R.tQ[i]);
    const p = boneParent[i];
    const pq = p >= 0 ? tw[p].q : [0, 0, 0, 1];
    const lq = qn(qmul(qinv(pq), W));
    let lt = pos(bind[i]);
    let wpos;
    if (BONES[i] === 'pelvis') {
      wpos = add(R.hipT, scl(sub(pos(sw[s]), R.hipS), R.hipScale));
      const pw = tw[p];
      lt = qrot(qinv(pw.q), sub(wpos, pw.p));
    } else wpos = p >= 0 ? add(tw[p].p, qrot(tw[p].q, lt)) : lt;
    tw.push({ q: W, p: p >= 0 ? wpos : pos(bind[i]) });
    if (p < 0) tw[i].q = W;
    out.push([lq, lt]);
  }
  return out;
}
function clipsFor(fid, world, bind) {
  const R = retargetSetup(world), C = SRC_CLIPS.frames.man.clips, out = {};
  let stand = null;
  for (const [name, c] of Object.entries(C)) {
    const r = c.r.map((s) => fromB64(s, Int16Array)), t = c.t.map((s) => fromB64(s, Int16Array));
    const at = (arr, f, n) => (arr.length === n ? arr : arr.subarray(f * n, f * n + n));
    const R4 = BONES.map(() => []), T3 = BONES.map(() => []);
    for (let f = 0; f < c.frames; f++) {
      const locals = sBones.map((b, i) => { const q = Array.from(at(r[i], f, 4), (v) => v * SRC_CLIPS.qUnit), tt = Array.from(at(t[i], f, 3), (v) => v * SRC_CLIPS.posUnit); return compose(tt, qn(q)); });
      const pose = retargetPose(R, world, bind, locals);
      pose.forEach(([q, tt], i) => { R4[i].push(...q); T3[i].push(...tt); });
      if (name === 'idle' && f === 0) stand = pose;
    }
    // continuity of quaternion signs, constant tracks to one key
    const enc = (arr, n, unit) => {
      if (n === 4) for (let k = 4; k < arr.length; k += 4) if (arr[k] * arr[k - 4] + arr[k + 1] * arr[k - 3] + arr[k + 2] * arr[k - 2] + arr[k + 3] * arr[k - 1] < 0) for (let q = 0; q < 4; q++) arr[k + q] = -arr[k + q];
      const q = i16(arr, unit);
      let same = true; for (let k = n; k < q.length && same; k++) if (q[k] !== q[k % n]) same = false;
      return b64(same ? q.slice(0, n) : q);
    };
    const meta = Object.fromEntries(Object.entries(c).filter(([k]) => k !== 'r' && k !== 't'));
    if (meta.speed) meta.speed = Math.round(meta.speed * R.hipScale * 1000) / 1000;
    if (meta.metresPerCycle) meta.metresPerCycle = Math.round(meta.metresPerCycle * R.hipScale * 1000) / 1000;
    out[name] = Object.assign(meta, { r: R4.map((a) => enc(a, 4, Q_UNIT)), t: T3.map((a) => enc(a, 3, POS_UNIT)) });
  }
  return { clips: out, stand, hipScale: R.hipScale };
}

// ---- run ---------------------------------------------------------------------------------------------
const kit = {
  format: 'open-world-map-builder/person-kit', version: 3,
  units: "metres; x across (+x = the person's left), y up, z forward (the person faces +z); feet at y = 0",
  posUnit: POS_UNIT, roles: ROLES, slots: ['body'],
  morphs: { weight: '+1 heavier, -1 thinner', muscle: '+1 muscular, -1 slim', breasts: '+1 larger, -1 smaller (woman)', 'weight*muscle:pp|pn|np|nn': 'cross-correctives, weighted by the product of the two sliders (p = above 0, n = below)' },
  textures: TEX, frames: {}, pieces: [],
  credits: 'Body, eyes, eyebrows, eyelashes, skin textures and underwear: MakeHuman system assets (CC0, makehumancommunity.org), as generated by kblood/CharacterCreator (output files CC0-1.0). Converted by tools/person_mh.mjs.',
};
const clipsOut = { format: 'open-world-map-builder/person-clips', version: 3, fps: SRC_CLIPS.fps, kit: 'open-world-map-builder/person-kit@3', posUnit: POS_UNIT, qUnit: Q_UNIT, frames: {}, credits: 'Universal Animation Library by Quaternius (quaternius.com), CC0. Sampled by tools/person_clips.py, retargeted onto the MakeHuman skeleton by tools/person_mh.mjs.' };
for (const fid of Object.keys(FRAMES)) {
  const { V, tris, roles, world, bind } = frameMesh(fid);
  // feet on y = 0
  let minY = Infinity; for (let i = 1; i < V.pos.length; i += 3) minY = Math.min(minY, V.pos[i]);
  for (let i = 1; i < V.pos.length; i += 3) V.pos[i] -= minY;
  world.forEach((m) => (m[13] -= minY));
  bind.forEach((m, i) => { if (boneParent[i] < 0) m[13] -= minY; });
  const { t: tint, mean } = tints(V, tris, roles);
  kit.textures.skin.mean = mean.map((x) => Math.round(x * 1e4) / 1e4);
  const { clips, stand, hipScale } = clipsFor(fid, world, bind);
  clipsOut.frames[fid] = { bones: BONES.length, clips };
  let maxY = 0; for (let i = 1; i < V.pos.length; i += 3) maxY = Math.max(maxY, V.pos[i]);
  kit.frames[fid] = {
    name: FRAMES[fid].name, height: Math.round(maxY * 1e4) / 1e4, scale: 1,
    bones: BONES.map((n, i) => ({ name: n, parent: boneParent[i], bind: bind[i].map((x) => Math.round(x * 1e6) / 1e6), stand: compose(stand[i][1], stand[i][0]).map((x) => Math.round(x * 1e6) / 1e6) })),
    head: boneIdx.get('head'), hips: boneIdx.get('pelvis'), clip: 'Idle_Loop',
  };
  kit.pieces.push(piece(fid, 0, V, tris, roles, tint, true));
  for (const lod of [1, 2]) {
    const r = cluster(V, tris, roles, tint, LOD_TRIS[lod], ['skin', 'underwear', 'sclera', 'eyes']);
    const CV = clusterVerts(V, r), c = compact(CV, r.tris);
    kit.pieces.push(piece(fid, lod, c.V, c.tris, r.roles, r.tint, false));
    console.log(fid, 'lod', lod, 'tris', r.roles.length, 'cell', r.cell.toFixed(4));
  }
  console.log(fid, 'lod 0 tris', roles.length, 'verts', V.pos.length / 3, 'height', kit.frames[fid].height, 'hip scale', hipScale.toFixed(3));
}
const header = (what, tool) => `// GENERATED by ${tool} - do not edit by hand; re-run the tool instead.\n// ${what}\n`;
fs.writeFileSync(OUT_KIT, header('The Person Builder\'s bodies (format: see tools/person_mh.mjs and js/person-designs.js).', 'tools/person_mh.mjs') + '(window.MB = window.MB || {}).personKit = ' + JSON.stringify(kit) + ';\n');
fs.writeFileSync(OUT_CLIPS, header('Animation clips for the Person Builder\'s bodies (js/person-kit.js), in the kit\'s bone order and space. Loaded on demand.\n//   frames[f].clips[name] = {source, frames, loop, duration (s), r, t, speed (m/s at the kit height), dir, metresPerCycle}\n//     r[bone]: base64 int16 quaternion xyzw * qUnit; 4 numbers = constant, else 4 per frame.\n//     t[bone]: base64 int16 local translation * posUnit metres; 3 numbers = constant, else 3 per frame.', 'tools/person_mh.mjs') + '(window.MB = window.MB || {}).personClips = ' + JSON.stringify(clipsOut) + ';\n');
console.log('kit', (fs.statSync(OUT_KIT).size / 1e6).toFixed(2), 'MB, clips', (fs.statSync(OUT_CLIPS).size / 1e6).toFixed(2), 'MB');
