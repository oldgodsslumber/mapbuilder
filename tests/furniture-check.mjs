// The furniture checker (FURNITURE_GUIDE.md section 9). Builds, for every catalog family (or the
// ones named: node furniture-check.mjs chair), every option of every slot, every style, and seeded
// rolls, at L0 and L1, and checks the geometry: F1 finite, F2 facing, F3 closed, F4 on the floor,
// F5 stable, F6 nothing floating, F7 no z-fighting or buried parts, F8 real size, F9 honest
// anchors, F10 levels agree, F11 materials, F12 thin and sliver, F13 rounded edges, F14 required
// details, F15 collision, F16 same spec same mesh, F17 rules hold. Runs in Node (no browser).
// Options: --rolls N (seeded rolls per family, default 200), --quick (30, while a piece is being worked on), --verbose,
// --shard k/n (the k-th of n shares of the families), --part k/n (the k-th of n shares of each
// family's specs: run the parts of a slow family side by side), --all (inspect every shape again).
// Every piece is built every time, but a shape that has passed is not inspected again: .git/furniture-passed/,
// shared by every work folder, keeps a fingerprint of each one that did (its spec, both meshes to the last digit, what it says of itself, its
// budget and the inspection's own code). A piece whose shape changes at all, or a changed inspection, is looked at anew.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(here, '..');
const ctx = { console, Math, JSON, Object, Array, Set, Map, Float32Array, Int16Array, Uint16Array, Uint8Array };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['js/interior-kinds.js', 'js/meshkit.js', 'js/furnish-materials.js', 'js/furnish.js', 'js/furnish-floors.js', 'js/furnish-garments.js', 'js/furnish-softgoods.js', 'js/furnish-prints.js', 'js/furnish-pictures.js', 'js/furnish-foliage.js', 'js/furnish-counters.js', 'js/furnish-shelving.js', 'js/furnish-coolers.js', 'js/furnish-equipment.js', 'js/furnish-display.js', 'js/furnish-booths.js', 'js/furnish-bars.js', 'js/furnish-alcohol.js', 'js/furnish-vending.js', 'js/furnish-dressing.js', 'js/furnish-decor.js', 'js/furnish-lounge.js', 'js/furnish-salon.js', 'js/furnish-frames.js', 'js/furnish-lockers.js', 'js/furnish-arcade.js', 'js/furnish-games.js', 'js/furnish-sets.js', 'js/furnish-sets2.js', 'js/furnish-backroom.js', 'js/furnish-restroom.js', 'js/furnish-kitchen.js', 'js/furnish-office.js', 'js/furnish-utility.js', 'js/furnish-services.js', 'js/furnish-trades.js', 'js/furnish-pharmacy.js', 'js/furnish-signs.js', 'js/furnish-screens.js', 'js/furnish-stations.js', 'js/furnish-stairs.js', 'js/furnish-fixtures.js', 'js/furnish-apparel.js', 'js/furnish-beds.js', 'js/furnish-home.js', 'js/furnish-gearwall.js', 'js/furnish-lights.js', 'js/furnish-plants.js', 'js/furnish-wallkit.js', 'js/furnish-floorkit.js', 'js/furnish-platform.js', 'js/furnish-party.js', 'js/furnish-antiques.js', 'js/furnish-books.js', 'js/furnish-agency.js', 'js/furnish-curios.js', 'js/furnish-shopfit.js', 'js/furnish-boutique.js', 'js/furnish-gallery.js', 'js/furnish-chandlery.js', 'js/furnish-jeweler.js', 'js/furnish-candy.js', 'js/furnish-florist.js', 'js/furnish-toys.js', 'js/furnish-provisions.js', 'js/furnish-barber.js', 'js/furnish-mercantile.js', 'js/furnish-townshops.js', 'js/furnish-drugstore.js', 'js/furnish-studios.js', 'js/furnish-sweets.js', 'js/furnish-ink.js', 'js/furnish-washpets.js', 'js/furnish-bikes.js', 'js/furnish-workshop.js', 'js/furnish-works.js', 'js/furnish-signworks.js', 'js/furnish-buildstone.js', 'js/furnish-machines.js', 'js/furnish-boatshop.js', 'js/furnish-boatstore.js', 'js/furnish-worksyard.js', 'js/furnish-arcadebar.js', 'js/furnish-tabletop.js', 'js/furnish-artclass.js', 'js/furnish-pottery.js', 'js/furnish-homekit.js', 'js/furnish-homebath.js', 'js/furnish-homebeds.js', 'js/furnish-homebedroom.js', 'js/furnish-homesofas.js', 'js/furnish-hometables.js', 'js/furnish-homemedia.js', 'js/furnish-homeliving.js', 'js/furnish-homecabinets.js', 'js/furnish-homeappliances.js', 'js/furnish-homecounter.js', 'js/furnish-homedining.js', 'js/furnish-homewindows.js', 'js/furnish-homeheat.js', 'js/furnish-homelamps.js', 'js/furnish-homewalls.js', 'js/furnish-homestudy.js', 'js/furnish-yardtrades.js', 'js/furnish-yardwood.js', 'js/furnish-yardgear.js', 'js/furnish-stagehall.js', 'js/furnish-cards.js', 'js/furnish-nailbar.js', 'js/furnish-artstore.js', 'js/furnish-spa.js', 'js/furnish-popcorn.js', 'js/furnish-yoga.js', 'js/furnish-clubhouse.js', 'js/furnish-golf.js', 'js/furnish-yacht.js', 'js/furnish-school.js', 'js/furnish-museum.js', 'js/furnish-whaling.js', 'js/furnish-jazz.js', 'js/furnish-photo.js', 'js/furnish-phones.js', 'js/furnish-rehab.js', 'js/furnish-blackbox.js', 'js/furnish-cinema.js', 'js/furnish-comics.js', 'js/furnish-surplus.js', 'js/furnish-magic.js', 'js/furnish-costume.js', 'js/furnish-joke.js', 'js/furnish-retro.js', 'js/furnish-sports.js', 'js/furnish-sportsgear.js', 'js/furnish-painter.js', 'js/furnish-police.js', 'js/furnish-townhall.js', 'js/furnish-squad.js', 'js/furnish-custody.js', 'js/furnish-basement.js', 'js/furnish-maker.js', 'js/furnish-firehouse.js', 'js/furnish-gas.js', 'js/furnish-rest.js', 'js/furnish-ward.js', 'js/furnish-scan.js', 'js/furnish-oldward.js', 'js/furnish-cafeteria.js', 'js/furnish-navy.js', 'js/furnish-airport.js', 'js/furnish-hangar.js', 'js/furnish-airshed.js', 'js/furnish-bunker.js', 'js/furnish-sailor.js', 'js/furnish-dock.js', 'js/furnish-ware.js', 'js/furnish-tradeshops.js', 'js/furnish-barn.js', 'js/furnish-stable.js', 'js/furnish-dairy.js', 'js/furnish-farmshop.js', 'js/furnish-ricetea.js', 'js/furnish-millkit.js', 'js/furnish-foodline.js', 'js/furnish-linenline.js', 'js/furnish-tankline.js', 'js/furnish-printline.js', 'js/furnish-handline.js', 'js/furnish-assyline.js', 'js/furnish-hallgear.js', 'js/furnish-bulkline.js', 'js/furnish-cleanline.js', 'js/furnish-heatline.js', 'js/furnish-wireline.js', 'js/furnish-wasteline.js', 'js/furnish-depotline.js', 'js/stair-shape.js', 'js/furnish-shafts.js', 'js/furnish-casino.js', 'js/furnish-royal.js', 'js/furnish-feast.js', 'js/furnish-backstairs.js', 'js/furnish-revolt.js', 'js/furnish-getaway.js', 'js/furnish-bourbon.js', 'js/furnish-jptrades.js', 'js/furnish-outpower.js', 'js/furnish-outwater.js', 'js/furnish-outdepot.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const MB = ctx.MB, F = MB.furnish, LIB = MB.furnishMaterials.lib;
// (two files that give their family one name: the later silently takes the place of the earlier)
{ const twice = F.list.filter((id, i) => F.list.indexOf(id) !== i); if (twice.length) { console.log('FAIL two families of one name: ' + twice.join(', ')); process.exit(1); } }
// (--jp: every piece as it stands in Japan, its signs in Japanese)
const rollAt = (...a) => Object.assign(F.roll(...a), process.argv.includes('--jp') ? { jp: 1 } : {});

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const ROLLS = flag('--quick') ? 30 : +(args[args.indexOf('--rolls') + 1] || 0) || 200;
const only = flag('--only') ? args[args.indexOf('--only') + 1].split(',') : null; // (--only 41,46: just these rolls of the families named, their specs printed)
if (only && only.some((o) => !/^\d+$/.test(o))) { console.error('--only takes roll numbers (--only 41,46). For kinds or looks: --kinds ' + only.join(',')); process.exit(2); }
const kinds = flag('--kinds') ? args[args.indexOf('--kinds') + 1].split(',') : null; // (--kinds front,chamber: only pieces with such a kind, or look, or any other slot; each rolled --rolls times)
const VERBOSE = flag('--verbose'), DIGEST = flag('--digest'); // (--digest: each kind of failure once, counted, by the spec's kind)
const want = args.filter((a, i) => !a.startsWith('--') && isNaN(+a) && args[i - 1] !== '--shard' && args[i - 1] !== '--only' && args[i - 1] !== '--kinds' && args[i - 1] !== '--part');
// (--shard k/n: every n-th family from the k-th, so run.mjs can check the catalog n at a time)
const shard = flag('--shard') ? args[args.indexOf('--shard') + 1].split('/').map(Number) : null;
{ const no = want.filter((w) => !F.list.includes(w)); if (no.length) { console.log('FAIL no such family: ' + no.join(', ')); process.exit(1); } } // (a name that matches nothing would pass with nothing looked at)
const fams = (want.length ? F.list.filter((f) => want.includes(f)) : F.list).filter((f, i) => !shard || i % shard[1] === shard[0]);

const digest = new Map();
const part = flag('--part') ? args[args.indexOf('--part') + 1].split('/').map(Number) : null;

// ---- geometry helpers -------------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// the mesh in map space: per triangle its corners, corner normals, face normal, area, part, material
function unpack(m) {
  const T = [];
  for (let t = 0; t < m.count; t++) {
    const P = [0, 1, 2].map((i) => { const o = t * 9 + i * 3; return [m.pos[o], -m.pos[o + 2], m.pos[o + 1]]; });
    const N = [0, 1, 2].map((i) => { const o = t * 9 + i * 3; return [m.nrm[o], -m.nrm[o + 2], m.nrm[o + 1]]; });
    const c = cross(sub(P[1], P[0]), sub(P[2], P[0])), a2 = len(c);
    T.push({ P, N, fn: a2 > 0 ? scl(c, 1 / a2) : [0, 0, 0], area: a2 / 2, part: m.parts[t], mat: m.mats[t] });
  }
  return T;
}
const bboxOf = (pts) => {
  const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const p of pts) for (let i = 0; i < 3; i++) { if (p[i] < b.min[i]) b.min[i] = p[i]; if (p[i] > b.max[i]) b.max[i] = p[i]; }
  return b;
};
// (a hair off, so a point halfway between two cells is not split by the last digit of its sum)
const key = (p, q = 1e4) => Math.round(p[0] * q + 0.013) + ',' + Math.round(p[1] * q + 0.013) + ',' + Math.round(p[2] * q + 0.013);
// closest distance from point p to triangle abc
function ptTri(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return len(bp);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return len(sub(p, add(a, scl(ab, v)))); }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return len(cp);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return len(sub(p, add(a, scl(ac, w)))); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return len(sub(p, add(b, scl(sub(c, b), w)))); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return len(sub(p, add(a, add(scl(ab, v), scl(ac, w)))));
}
// a ray along +x from p: does it cross triangle abc (Moller-Trumbore)?
function rayX(p, a, b, c) {
  const e1 = sub(b, a), e2 = sub(c, a), d = [1, 0.0001234, 0.0000567], h = cross(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-14) return false;
  const f = 1 / det, s = sub(p, a), u = f * dot(s, h);
  if (u < 0 || u > 1) return false;
  const q = cross(s, e1), v = f * dot(d, q);
  if (v < 0 || u + v > 1) return false;
  return f * dot(e2, q) > 1e-9;
}
// the highest point where a vertical line at (x, y) meets an upward face, at or below zTop
function rayDown(T, x, y, zTop, minNz = 0.2) {
  // (nudged off the exact point: a ray through a fan's centre vertex can slip between its triangles)
  x += 7e-5; y += 4e-5;
  let best = -Infinity;
  for (const t of T) {
    if (t.fn[2] < minNz) continue;
    const [a, b, c] = t.P;
    const d0 = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    const d1 = (c[0] - b[0]) * (y - b[1]) - (c[1] - b[1]) * (x - b[0]);
    const d2 = (a[0] - c[0]) * (y - c[1]) - (a[1] - c[1]) * (x - c[0]);
    if (!((d0 >= 0 && d1 >= 0 && d2 >= 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0))) continue;
    const z = a[2] - (t.fn[0] * (x - a[0]) + t.fn[1] * (y - a[1])) / t.fn[2];
    if (z <= zTop + 1e-6 && z > best) best = z;
  }
  return best;
}
function hull2(pts) {
  const P = pts.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
// signed distance from q to the hull's edges (positive inside)
function insideHull(H, q) {
  if (H.length < 3) return -Infinity;
  let d = Infinity;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1;
    d = Math.min(d, (ex * (q[1] - a[1]) - ey * (q[0] - a[0])) / l); // (counter-clockwise: inside on the left)
  }
  return d;
}

// ---- one built spec's checks ------------------------------------------------------------------
// (grid cells keyed by one number, not a string: cells within ±1000 of the origin on each axis)
const CK = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024), RK = (y, z) => (y + 1024) * 2048 + (z + 1024);
let STAMP = 0;
function partsOf(T, m) {
  const P = new Map();
  for (const t of T) {
    let p = P.get(t.part);
    if (!p) P.set(t.part, (p = { name: t.part, tris: [], info: m.partInfo[t.part] || {} }));
    p.tris.push(t);
  }
  for (const p of P.values()) {
    const vs = new Map();
    for (const t of p.tris) for (const v of t.P) vs.set(key(v), v);
    p.verts = [...vs.values()];
    // (a mat as wide as a hall: samples and cells to match, or it takes a minute a spec)
    p.box = bboxOf(p.verts); const far = Math.max(p.box.max[0] - p.box.min[0], p.box.max[1] - p.box.min[1]), wide = far > 9 ? 0.1 : far > 6 || Math.min(p.box.max[0] - p.box.min[0], p.box.max[1] - p.box.min[1]) > 3 ? 0.05 : 0;
    const sm = new Map(vs);
    for (const t of p.tris) {
      for (let i = 0; i < 3; i++) {
        const a = t.P[i], b = t.P[(i + 1) % 3], n = Math.floor(len(sub(b, a)) / (wide || 0.01));
        for (let j = 1; j < n; j++) { const q = add(a, scl(sub(b, a), j / n)); sm.set(key(q), q); }
      }
      const c = scl(add(add(t.P[0], t.P[1]), t.P[2]), 1 / 3);
      sm.set(key(c), c);
    }
    p.samples = [...sm.values()];
    // a grid of its triangles for distance and ray tests (2 cm cells)
    const g = new Map(), C = wide || 0.02;
    for (const t of p.tris) {
      const b = bboxOf(t.P);
      for (let x = Math.floor(b.min[0] / C); x <= Math.floor(b.max[0] / C); x++)
        for (let y = Math.floor(b.min[1] / C); y <= Math.floor(b.max[1] / C); y++)
          for (let z = Math.floor(b.min[2] / C); z <= Math.floor(b.max[2] / C); z++) {
            const k = CK(x, y, z);
            let L = g.get(k);
            if (!L) g.set(k, (L = []));
            L.push(t);
          }
    }
    p.grid = g; p.C = C;
    // rows of triangles for +x rays, by (y, z) cell
    const rows = new Map(), slip = 0.0005 + 0.00013 * (p.box.max[0] - p.box.min[0]); // (the ray leans a little to the side: by 4 mm over 30 m)
    for (const t of p.tris) {
      const b = bboxOf(t.P);
      // (padded: the ray drifts a little in y and z, and a sample may sit on a cell's edge)
      for (let y = Math.floor((b.min[1] - slip) / C); y <= Math.floor((b.max[1] + slip) / C); y++)
        for (let z = Math.floor((b.min[2] - slip) / C); z <= Math.floor((b.max[2] + slip) / C); z++) {
          const k = RK(y, z);
          let L = rows.get(k);
          if (!L) rows.set(k, (L = []));
          L.push(t);
        }
    }
    p.rows = rows;
  }
  return P;
}
function nearDist(p, v, cap) {
  const C = p.C, r = Math.ceil(cap / C);
  const cx = Math.floor(v[0] / C), cy = Math.floor(v[1] / C), cz = Math.floor(v[2] / C);
  let best = Infinity;
  // (each triangle tried once: stamped with this call's number)
  const st = ++STAMP;
  for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (let z = cz - r; z <= cz + r; z++) {
    const L = p.grid.get(CK(x, y, z));
    if (!L) continue;
    for (const t of L) { if (t._st === st) continue; t._st = st; const d = ptTri(v, t.P[0], t.P[1], t.P[2]); if (d < best) best = d; }
  }
  return best;
}
function inside(p, v) {
  if (v[0] < p.box.min[0] || v[0] > p.box.max[0] || v[1] < p.box.min[1] || v[1] > p.box.max[1] || v[2] < p.box.min[2] || v[2] > p.box.max[2]) return false;
  const L = p.rows.get(RK(Math.floor(v[1] / p.C), Math.floor(v[2] / p.C)));
  if (!L) return false;
  let n = 0;
  for (const t of L) if (rayX(v, t.P[0], t.P[1], t.P[2])) n++;
  return n % 2 === 1;
}
const boxesTouch = (a, b, e) => a.min[0] <= b.max[0] + e && b.min[0] <= a.max[0] + e && a.min[1] <= b.max[1] + e && b.min[1] <= a.max[1] + e && a.min[2] <= b.max[2] + e && b.min[2] <= a.max[2] + e;

// two triangles in one plane (to within tol): do their insides overlap?
function coplanarOverlap(t, u) {
  const n = t.fn, ax = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2;
  const pr = (p) => (ax === 0 ? [p[1], p[2]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]]);
  const A = t.P.map(pr), B = u.P.map(pr);
  // shrink each a little toward its middle, so triangles meeting along an edge don't count
  const shrink = (Q) => { const c = [(Q[0][0] + Q[1][0] + Q[2][0]) / 3, (Q[0][1] + Q[1][1] + Q[2][1]) / 3]; return Q.map((q) => [c[0] + (q[0] - c[0]) * 0.98, c[1] + (q[1] - c[1]) * 0.98]); };
  const a = shrink(A), b = shrink(B);
  for (const Q of [a, b]) for (let i = 0; i < 3; i++) {
    const p0 = Q[i], p1 = Q[(i + 1) % 3], nx = p1[1] - p0[1], ny = p0[0] - p1[0];
    const pa = a.map((q) => q[0] * nx + q[1] * ny), pb = b.map((q) => q[0] * nx + q[1] * ny);
    if (Math.max(...pa) < Math.min(...pb) + 1e-12 || Math.max(...pb) < Math.min(...pa) + 1e-12) return false;
  }
  return true;
}

// the pieces (triangles joined by corners, one part and one material): the closed ones whose volume is negative, and
// those where faces disagree which side is out along many of their edges (a few may: cloth folded on itself, a knot)
function facing(T) {
  const id = new Map(), par = [], find = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  const K3 = T.map((t) => t.P.map((p) => {
    const q = t.part + '|' + t.mat + '|' + p.map((x) => Math.round(x * 1e4)).join();
    let a = id.get(q);
    if (a === undefined) { a = par.length; par.push(a); id.set(q, a); }
    return a;
  }));
  for (const k of K3) { par[find(k[0])] = find(k[1]); par[find(k[1])] = find(k[2]); }
  const C = new Map();
  T.forEach((t, i) => {
    const k = K3[i], r = find(k[0]);
    let e = C.get(r);
    if (!e) C.set(r, (e = { part: t.part, mat: t.mat, V: 0, o: t.P[0], E: new Map() }));
    const [a, b, d] = t.P.map((p) => p.map((x, j) => x - e.o[j]));
    e.V += (a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6;
    for (let j = 0; j < 3; j++) { const p = k[j], q = k[(j + 1) % 3], h = p < q ? p + '_' + q : q + '_' + p; let g = e.E.get(h); if (!g) e.E.set(h, (g = { s: 0, f: [] })); g.s += p < q ? 1 : -1; g.f.push(t.fn); }
  });
  const inOut = [], mixed = [];
  for (const e of C.values()) {
    const G = [...e.E.values()];
    if (e.V < -1e-6 && G.every((g) => g.f.length % 2 === 0)) inOut.push(e.part);
    const bad = G.filter((g) => g.f.length === 2 && g.s !== 0 && dot(g.f[0], g.f[1]) < 0.5).length;
    if (bad >= 12 && bad >= G.length * (/cloth|fabric|felt|leather|vinyl/.test(e.mat) ? 0.15 : 0.04)) mixed.push(e.part);
  }
  return { inOut, mixed };
}

function check(spec, def, B0, B1) {
  const fails = [];
  const fail = (code, msg) => fails.push(code + ' ' + msg);
  const lv = [[0, B0], [1, B1]];
  const T0 = unpack(B0.mesh), T1 = unpack(B1.mesh);
  const TT = [T0, T1];
  for (const [L, { mesh: m, meta }] of lv) {
    const T = TT[L], tag = 'L' + L;
    // F1
    let bad = 0, tiny = 0;
    for (const t of T) { if (t.P.some((p) => p.some((v) => !isFinite(v)))) bad++; else if (t.area < 1e-8) tiny++; }
    if (bad) fail('F1', `${tag}: ${bad} triangles with NaN`);
    if (tiny) fail('F1', `${tag}: ${tiny} triangles under 1e-8 m2 (first in ${T.find((t) => t.area < 1e-8).part})`);
    // F2
    const flip = T.filter((t) => t.area >= 1e-8 && t.N.some((n) => dot(n, t.fn) < -1e-4));
    if (flip.length) fail('F2', `${tag}: ${flip.length} triangles with a corner normal facing away (parts ${[...new Set(flip.map((t) => t.part))].slice(0, 4).join(', ')})`);
    const P = partsOf(T, m);
    // F3
    for (const p of P.values()) {
      if (!p.info.solid) continue;
      const E = new Map();
      for (const t of p.tris) {
        const k = t.P.map((v) => key(v));
        if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
        for (let i = 0; i < 3; i++) { const a = k[i], b = k[(i + 1) % 3], e = a < b ? a + '|' + b : b + '|' + a; E.set(e, (E.get(e) || 0) + 1); }
      }
      const open = [...E.values()].filter((c) => c % 2).length; // (four: two closed things of one part brushing edges, as clothes on a rail do)
      if (open) fail('F3', `${tag}: part ${p.name} is not closed (${open} edges used other than twice)`);
    }
    // F2, whole pieces: a closed piece whose triangles all face inward shows its far wall instead of its near one
    // (its normals agree with its winding, so the corner test above cannot see it)
    const { inOut, mixed } = facing(T);
    if (inOut.length) fail('F2', `${tag}: ${inOut.length} pieces inside out (parts ${[...new Set(inOut)].slice(0, 4).join(', ')})`);
    // and one with a wall or an end turned the wrong way (the inside of a pot, a lid's top): two faces that meet
    // at an angle must run along their edge opposite ways
    if (mixed.length) fail('F2', `${tag}: ${mixed.length} pieces with some faces turned the wrong way (parts ${[...new Set(mixed)].slice(0, 4).join(', ')})`);
    // F4
    const allV = T.flatMap((t) => t.P), box = bboxOf(allV);
    // (a floor is a surface laid on the room's floor, not a standing piece: no F4 or F5)
    if (!meta.wall && !meta.floor && Math.abs(box.min[2]) > 0.001) fail('F4', `${tag}: lowest point at ${box.min[2].toFixed(4)} m, not on the floor`);
    // F5
    if (!meta.wall && !meta.floor) {
      let V = 0, Cx = 0, Cy = 0;
      for (const p of P.values()) {
        if (p.info.solid) {
          let v = 0, cx = 0, cy = 0;
          for (const t of p.tris) { const [a, b, c] = t.P, tv = dot(a, cross(b, c)) / 6; v += tv; cx += tv * (a[0] + b[0] + c[0]) / 4; cy += tv * (a[1] + b[1] + c[1]) / 4; }
          V += v; Cx += cx; Cy += cy;
        } else for (const t of p.tris) { const w = t.area * 0.002, c = scl(add(add(t.P[0], t.P[1]), t.P[2]), 1 / 3); V += w; Cx += w * c[0]; Cy += w * c[1]; }
      }
      const com = [Cx / V, Cy / V], H = hull2(allV.filter((p) => p[2] < 0.002));
      const mrg = insideHull(H, com);
      if (!(mrg >= 0.02)) fail('F5', `${tag}: center of mass ${mrg === -Infinity ? 'has no feet under it' : `is ${(mrg * 100).toFixed(1)} cm inside the feet's outline (needs 2)`}`);
    }
    // F6 and F7: contacts, buried corners, z-fighting
    const parts = [...P.values()], link = new Map(parts.map((p) => [p.name, new Set()]));
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i], b = parts[j];
      if (!boxesTouch(a.box, b.box, 0.0016)) continue;
      const joint = a.info.joint || b.info.joint, tol = joint ? 0.02 : 0.005;
      let touch = false, deep = null;
      for (const [x, y] of [[a, b], [b, a]]) {
        for (const v of x.samples) {
          if (!boxesTouch({ min: v, max: v }, y.box, 0.0016)) continue;
          if (!touch && nearDist(y, v, 0.02) <= 0.0015) touch = true;
          if (y.info.solid && inside(y, v)) {
            touch = true;
            // (within tol is no fault: the near search, 27 cells, settles most; the far one only when not)
            const dn = nearDist(y, v, tol);
            const dd = dn <= tol ? dn : nearDist(y, v, 0.06);
            if (dd > tol && (!deep || dd > deep.d)) deep = { d: dd, of: x.name, in: y.name, v };
          }
        }
      }
      if (touch) { link.get(a.name).add(b.name); link.get(b.name).add(a.name); }
      if (deep) fail('F7', `${tag}: ${deep.of} reaches ${deep.d === Infinity ? 'over 60' : (deep.d * 1000).toFixed(1)} mm inside ${deep.in} (allowed ${tol * 1000} mm) at (${deep.v.map((q) => q.toFixed(3))})`);
    }
    const grounded = parts.filter((p) => p.box.min[2] < (meta.floor ? 0.06 : 0.001) || (meta.wall && p.info.wall));
    const seen = new Set(), stack = grounded.map((p) => p.name);
    while (stack.length) { const n = stack.pop(); if (seen.has(n)) continue; seen.add(n); for (const o of link.get(n)) stack.push(o); }
    const floating = parts.filter((p) => !seen.has(p.name)).map((p) => p.name);
    if (floating.length) fail('F6', `${tag}: floating ${floating.slice(0, 6).join(', ')}`);
    // z-fighting: coplanar overlapping faces of two parts
    {
      const g = new Map(), C = 0.03;
      for (const t of T) {
        if (t.area < 1e-8) continue;
        const c = scl(add(add(t.P[0], t.P[1]), t.P[2]), 1 / 3), x = Math.floor(c[0] / C), y = Math.floor(c[1] / C), z = Math.floor(c[2] / C), k = CK(x, y, z);
        let L = g.get(k);
        if (!L) { g.set(k, (L = [])); L.at3 = [x, y, z]; }
        L.push(t);
      }
      let zf = null;
      outer: for (const L of g.values()) {
        const [x, y, z] = L.at3;
        const near = [];
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const M = g.get(CK(x + dx, y + dy, z + dz)); if (M) for (const u of M) near.push(u); }
        for (const t of L) for (const u of near) {
          // (faces back to back are a hidden contact; faces looking the same way flicker)
          if (u === t || u.part === t.part || dot(t.fn, u.fn) < 0.9995) continue;
          if (u.P.some((q) => Math.abs(dot(sub(q, t.P[0]), t.fn)) > 0.0003)) continue; // (every corner in the plane, not one)
          if (coplanarOverlap(t, u)) { zf = [t.part, u.part, scl(add(add(t.P[0], t.P[1]), t.P[2]), 1 / 3)]; break outer; }
        }
      }
      if (zf) fail('F7', `${tag}: ${zf[0]} and ${zf[1]} have overlapping faces in one plane (z-fighting) near (${zf[2].map((x) => x.toFixed(3)).join(', ')})`);
    }
    // F8
    for (const pr of meta.probes || []) {
      let v;
      if (pr.part) { const ps = parts.filter((p) => p.name === pr.part || p.name.startsWith(pr.part + '.')); if (!ps.length) { fail('F8', `${tag}: no part ${pr.part} to measure ${pr.name}`); continue; } v = pr.from - Math.max(...ps.map((p) => p.box.max[2])); }
      else if (pr.size) v = pr.value;
      else v = rayDown(T, pr.x, pr.y, 5);
      const slack = L === 0 ? 0.0025 : 0.01; // (a cloth's thickness at L0; L1 is seen from across the room, so a centimeter)
      if (!(v >= pr.range[0] - slack && v <= pr.range[1] + slack)) fail('F8', `${tag}: ${pr.name} ${v === -Infinity ? 'not found' : v.toFixed(3) + ' m'} outside ${pr.range[0]}–${pr.range[1]}`);
    }
    // F9
    for (const s of meta.seats || []) {
      const z = rayDown(T, s.p[0], s.p[1], s.p[2] + 0.02);
      if (!(Math.abs(z - s.p[2]) <= 0.01)) fail('F9', `${tag}: seat anchor at ${s.p[2].toFixed(3)} but the seat under it is at ${z === -Infinity ? 'nothing' : z.toFixed(3)}`);
      const over = allV.find((v) => Math.hypot(v[0] - s.p[0], v[1] - s.p[1]) < 0.1 && v[2] > s.p[2] + 0.05 && v[2] < s.p[2] + 0.6);
      if (over) fail('F9', `${tag}: something over the seat anchor (${over.map((x) => x.toFixed(2)).join(', ')})`);
    }
    for (const sf of meta.surfaces || []) {
      const pts = [[sf.rect[0], sf.rect[1]], [sf.rect[2], sf.rect[1]], [sf.rect[2], sf.rect[3]], [sf.rect[0], sf.rect[3]], [(sf.rect[0] + sf.rect[2]) / 2, (sf.rect[1] + sf.rect[3]) / 2]];
      for (const q of pts) { const z = rayDown(T, q[0], q[1], sf.z + 0.02); if (!(Math.abs(z - sf.z) <= 0.01)) { fail('F9', `${tag}: surface anchor at ${sf.z.toFixed(3)} not over a top at (${q.map((x) => x.toFixed(2))})`); break; } }
    }
    // F11
    const mats = new Set(T.map((t) => t.mat));
    for (const id of mats) { const M = LIB[id]; if (!M) fail('F11', `${tag}: unknown material ${id}`); else if (!M.paint || !M.relief || !M.finish) fail('F11', `${tag}: material ${id} lacks a painter, relief or finish`); }
    if (T.some((t) => !t.mat)) fail('F11', `${tag}: triangles with no material`);
    // (plywood's striped edge on a face broader than an edge: every height of the triangle over 10 cm. F.plyFaces should have caught it)
    { const w = T.find((t) => t.mat === 'plyedge' && (2 * t.area) / Math.max(...[0, 1, 2].map((i) => Math.hypot(...t.P[i].map((v, k) => v - t.P[(i + 1) % 3][k])))) > 0.1); if (w) fail('F11', `${tag}: plywood edge stripes on a broad face (${w.part})`); }
    // F12
    for (const p of parts) {
      if (!p.info.solid || p.info.decal) continue;
      const e = sub(p.box.max, p.box.min);
      if (Math.min(...e) < 0.003) fail('F12', `${tag}: part ${p.name} is ${(Math.min(...e) * 1000).toFixed(1)} mm thin`);
    }
    const sliver = T.find((t) => { if (t.area < 1e-8) return false; const e = Math.max(len(sub(t.P[1], t.P[0])), len(sub(t.P[2], t.P[1])), len(sub(t.P[0], t.P[2]))); return e / ((2 * t.area) / e) > 200; });
    if (sliver) { const c = scl(add(add(sliver.P[0], sliver.P[1]), sliver.P[2]), 1 / 3); fail('F12', `${tag}: a sliver triangle in ${sliver.part} ${process.env.DBG ? JSON.stringify(sliver.P.map((p) => p.map((x) => +x.toFixed(4)))) : ''}at (${c.map((x) => x.toFixed(3)).join(', ')})`); }
    // F13
    if (L === 0) for (const pr of m.prims) if (!pr.sharp && pr.h.every((h) => h > 0.01) && pr.r < 0.0015) { fail('F13', `L0: an unrounded box in ${pr.part}`); break; }
    // F14
    const names = parts.map((p) => p.name);
    if (L === 0) for (const d of B0.meta.details) if (!names.some((n) => n === d || n.startsWith(d + '.') || n.startsWith(d))) fail('F14', `${tag}: no ${d} drawn`);
    // F15
    const CB = meta.collide || [];
    if (!CB.length) fail('F15', `${tag}: no collision boxes`);
    else {
      const out = allV.filter((v) => !CB.some((c) => v.every((x, i) => x >= c.min[i] - 0.01 && x <= c.max[i] + 0.01))).length;
      if (out / allV.length > 0.02) fail('F15', `${tag}: the collision boxes miss ${((out / allV.length) * 100).toFixed(1)}% of the corners`);
      const U = { min: [0, 1, 2].map((i) => Math.min(...CB.map((c) => c.min[i]))), max: [0, 1, 2].map((i) => Math.max(...CB.map((c) => c.max[i]))) };
      for (let i = 0; i < 3; i++) if (U.min[i] < box.min[i] - 0.02 || U.max[i] > box.max[i] + 0.02) { fail('F15', `${tag}: the collision boxes reach past the piece by ${(Math.max(box.min[i] - U.min[i], U.max[i] - box.max[i]) * 100).toFixed(1)} cm (${'xyz'[i]})`); break; }
    }
  }
  // F10
  const b0 = bboxOf(T0.flatMap((t) => t.P)), b1 = bboxOf(T1.flatMap((t) => t.P));
  // (a floor's trims stand at the walls, which hide them from afar: its outline is compared across the floor only)
  for (let i = 0; i < (B0.meta.floor ? 2 : 3); i++) for (const k of ['min', 'max']) if (Math.abs(b0[k][i] - b1[k][i]) > 0.02) { fail('F10', `L1 outline differs from L0 by ${(Math.abs(b0[k][i] - b1[k][i]) * 100).toFixed(1)} cm (${k} ${'xyz'[i]})`); break; }
  if (T1.length > T0.length / 4) fail('F10', `L1 has ${T1.length} triangles, over a quarter of L0's ${T0.length}`);
  if (def.budget) {
    // (a budget may depend on the spec: a counter's grows with its length)
    const bud = typeof def.budget === 'function' ? def.budget(spec) : def.budget;
    if (T0.length > bud.l0) fail('F10', `L0 ${T0.length} triangles, over the budget of ${bud.l0}`);
    if (T1.length > bud.l1) fail('F10', `L1 ${T1.length} triangles, over the budget of ${bud.l1}`);
  }
  // F16
  const again = F.build(spec, 0).mesh;
  if (again.pos.length !== B0.mesh.pos.length || again.pos.some((v, i) => v !== B0.mesh.pos[i])) fail('F16', 'a second build of the same spec differs');
  return { fails, t0: T0.length, t1: T1.length };
}

// ---- what has passed before --------------------------------------------------------------------
// (one record for every work folder: it lies in the project's own .git, which they share; a list for each inspection)
const SHARED = (() => { try { return path.resolve(here, execSync('git rev-parse --git-common-dir', { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), 'furniture-passed'); } catch { return path.join(here, 'out/furniture-passed'); } })(), ALL = flag('--all');
const INSPECTION = (() => { const src = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').replace(/\r\n/g, '\n'); return createHash('sha256').update(src.slice(src.indexOf('// ---- geometry helpers'), src.indexOf('// ---- what has passed before'))).digest('hex'); })();
const exact = (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : typeof v === 'function' ? 'fn ' + v : v);
function fingerprint(spec, def, builds) {
  const h = createHash('sha256').update(INSPECTION), put = (v) => h.update(JSON.stringify(v, exact) + '\n');
  put(spec); put((typeof def.budget === 'function' ? def.budget(spec) : def.budget) || null);
  for (const { mesh, meta } of builds) {
    put(meta);
    for (const k of Object.keys(mesh)) {
      const v = mesh[k]; h.update(k);
      if (Array.isArray(v) && typeof v[0] === 'number' && v.every((x) => typeof x === 'number')) { put(v.length); h.update(Float64Array.from(v)); }
      else if (Array.isArray(v) && typeof v[0] === 'string') { const runs = []; let at = 0; for (let i = 1; i <= v.length; i++) if (v[i] !== v[at]) { runs.push(v[at], i); at = i; } put(runs); }
      else put(v === undefined ? null : v);
    }
    // (whether the materials it is made of are whole)
    for (const id of new Set([...(mesh.mats || []), mesh.mat])) { const M = LIB[id]; put([id, !!M, !!(M && M.paint), !!(M && M.relief), !!(M && M.finish)]); }
  }
  return h.digest('hex').slice(0, 24);
}
const KEEP = path.join(SHARED, INSPECTION.slice(0, 12));
const passedOf = (fid) => { try { return new Set(fs.readFileSync(path.join(KEEP, fid + '.txt'), 'utf8').split('\n').filter((l) => l.length === 24)); } catch (e) { return new Set(); } };
// (only ever added to, a line a shape, so runs side by side and folders with other work lose nothing of each other's; the
// lists of an inspection nobody has used for two weeks go)
const keepPassed = (fid, now) => {
  const had = passedOf(fid), more = [...now].filter((p) => !had.has(p)); fs.mkdirSync(KEEP, { recursive: true }); fs.utimesSync(KEEP, new Date(), new Date());
  if (more.length) fs.appendFileSync(path.join(KEEP, fid + '.txt'), '\n' + more.join('\n') + '\n');
};
if (fs.existsSync(SHARED)) for (const d of fs.readdirSync(SHARED)) { const p = path.join(SHARED, d); try { if (/^[0-9a-f]{12}$/.test(d) && Date.now() - fs.statSync(p).mtimeMs > 14 * 864e5) fs.rmSync(p, { recursive: true, force: true }); } catch { /* another run is at it */ } }

// ---- the specs to build -----------------------------------------------------------------------
function specsFor(fid) {
  const def = F.families[fid], out = [];
  out.push(['defaults', F.defaults(fid)]);
  for (const st of Object.keys(def.styles || {})) out.push(['style ' + st, F.defaults(fid, st)]);
  // (a family of big things: its own list, every kind of it once)
  if (def.sweep) { def.sweep(F).forEach((s) => out.push([[s.kind, s.span, s.look, s.h].join(), s])); return out; }
  for (const slot in def.slots) for (const o of def.slots[slot]) for (const seed of [1, 2]) {
    const s = rollAt(fid, seed * 7919 + o.length, { [slot]: [o] });
    if (s[slot] === o) out.push([`${slot}=${o}`, s]);
    else out.push([`${slot}=${o} (could not be rolled)`, null]);
  }
  if (kinds) { const l = []; for (const slot in def.slots) for (const o of def.slots[slot]) if (kinds.includes(String(o))) for (let i = 0; i < ROLLS; i++) { const v = rollAt(fid, 1000 + i, { [slot]: [o] }); if (v[slot] === o) l.push([`${o} ${i}`, v]); } if (!l.length) { console.error(`${fid}: nothing in it is called ${kinds.join(', ')}`); process.exit(2); } return l; }
  const styles = [null, ...Object.keys(def.styles || {})];
  for (let i = 0; i < ROLLS; i++) if (!only || only.includes(String(i))) out.push([`roll ${i}`, rollAt(fid, 1000 + i, styles[i % styles.length])]);
  if (only) { const l = out.filter(([k]) => k.startsWith('roll ')); for (const [k, v] of l) console.log(k, JSON.stringify(v)); return l; }
  return part ? out.filter((_, i) => i % part[1] === part[0] - 1) : out;
}

// ---- run ----------------------------------------------------------------------------------------
let total = 0;
const summary = [];
for (const fid of fams) {
  const def = F.families[fid];
  const t0 = Date.now();
  const byCode = new Map(), counts0 = [], counts1 = [];
  let built = 0, known = 0;
  const before = passedOf(fid), passed = new Set();
  const note = (code, label, msg) => { if (!byCode.has(code)) byCode.set(code, []); byCode.get(code).push(label + ': ' + msg); };
  // F17: rules
  const seen = {};
  for (const k in def.slots) seen[k] = new Set();
  const styles = [null, ...Object.keys(def.styles || {})];
  for (let i = 0; i < 2000; i++) {
    const s = rollAt(fid, 50000 + i, i % 3 === 0 ? null : styles[i % styles.length]);
    const p = F.problems(s);
    if (p.length) note('F17', `roll ${50000 + i}`, 'breaks ' + p.join('; '));
    for (const k in def.slots) seen[k].add(s[k]);
  }
  for (const k in def.slots) for (const o of def.slots[k]) if (!seen[k].has(o)) note('F17', 'rolls', `${k}=${o} never rolled in 2,000 rolls`);
  for (const b of def.bad || []) { const s = Object.assign(F.defaults(fid), b); if (!F.problems(s).length) note('F17', 'bad ' + JSON.stringify(b), 'the rules let it through'); }
  for (const [label, s] of specsFor(fid)) {
    if (!s) { note('F17', label, 'no valid spec has it'); continue; }
    const pr = F.problems(s);
    if (pr.length) { note('F17', label, 'invalid: ' + pr.join('; ')); continue; }
    let r;
    try {
      const B0 = F.build(s, 0), B1 = F.build(s, 1), print = fingerprint(s, def, [B0, B1]);
      if (!ALL && before.has(print)) { known++; r = { fails: [], t0: B0.mesh.pos.length / 9, t1: B1.mesh.pos.length / 9 }; } else r = check(s, def, B0, B1);
      if (!r.fails.length) passed.add(print);
    } catch (e) { note('ERR', label, e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
    built++;
    counts0.push(r.t0); counts1.push(r.t1);
    for (const f of r.fails) { const sp = f.indexOf(' '); if (DIGEST) { const k = f.slice(0, sp) + ' ' + (s.kind || '') + ': ' + f.slice(sp + 1).replace(/ (at|near) \([^)]*\)/, '').replace(/-?\d+\.\d+|(?<=L1 |has |: |\.|part [a-z.]*)\d+/g, '#'); if (!digest.has(k)) digest.set(k, [0, f]); digest.get(k)[0]++; } note(f.slice(0, sp), label + (VERBOSE ? ' ' + JSON.stringify(s) : ''), f.slice(sp + 1)); }
  }
  keepPassed(fid, passed);
  if (DIGEST) { console.log(`\n=== ${fid}`); for (const [k, [n, f]] of [...digest].sort((x, y) => (x[0] < y[0] ? -1 : 1))) console.log(`${n} x ${k}   e.g. ${(f.match(/-?\d+\.?\d* mm| at .*| near .*|L1 .*/) || [''])[0]}`); digest.clear(); total += [...byCode.values()].reduce((a, l) => a + l.length, 0); continue; }
  const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1] || 0; };
  const nf = [...byCode.values()].reduce((a, l) => a + l.length, 0);
  total += nf;
  console.log(`\n=== ${fid}: ${built} specs built in ${((Date.now() - t0) / 1000).toFixed(1)} s${known ? `, ${known} the same as passed before` : ''}`);
  console.log(`L0 triangles ${Math.min(...counts0)} / ${med(counts0)} / ${Math.max(...counts0)} (least / median / most); L1 ${Math.min(...counts1)} / ${med(counts1)} / ${Math.max(...counts1)}`);
  for (const [code, L] of [...byCode].sort()) {
    console.log(`FAIL ${code} x${L.length}`);
    for (const l of L.slice(0, VERBOSE ? 50 : 6)) console.log('   ' + l);
    if (L.length > (VERBOSE ? 50 : 6)) console.log(`   ... and ${L.length - (VERBOSE ? 50 : 6)} more`);
  }
  summary.push([fid, built, nf]);
}
console.log('\n=== Summary');
for (const [f, b, n] of summary) console.log(`${n ? 'FAIL' : 'PASS'}  ${f.padEnd(12)} ${b} specs, ${n} failures`);
console.log(total ? `\n${total} FAILED` : '\nALL PASSED');
process.exit(total ? 1 : 0);
