// Live 3D preview (three.js): the same world as the 2D map, rebuilt piece by piece as it changes.
// Plain flat shading: graded ground, water, road ribbons with bridges, rail, extruded buildings
// with roofs and instanced windows, instanced trees. Map X/Y (east/north) become three X / -Z,
// and height is three Y.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, Rail = MB.rail, V = MB.view, B = MB.buildings, Tn = MB.terrain, Tr = MB.trees, TG = MB.treegen, ui = MB.ui;
  const h = U.h;
  const V3 = (MB.view3d = { mode: 'off', ready: false, flying: false, stats: { fps: 0, tris: 0, buildMs: 0 } });
  const CHUNK = 256; // meters, for buildings and trees
  // The tile being built ([ix, iy] on the 256 m grid, the export's tiles.json grid) and the items
  // that stand in it: the small things' builders (furniture, objects, poles, fences) draw only
  // those (TILES_AND_INSTANCING_PLAN.md phase 2; see "tiles" below). null: the whole map.
  let tileNow = null, tileItems = null;
  const inTile = (x, y) => !tileNow || (Math.floor(x / CHUNK) === tileNow[0] && Math.floor(y / CHUNK) === tileNow[1]);
  const tileList = (path) => tileItems || D.list(path);
  const TCH = 64; // terrain samples per ground chunk side
  let THREE = null, renderer, scene, camera, host, hud, raf = 0;
  const groups = {};
  const dirty = { ground: true, groundAll: true, water: true, waterDepth: true, furniture: true, objects: true, poles: true, fences: true, surfaces: true, roads: true, rail: true, buildings: true, trees: true };
  const cam = { px: 0, py: 60, pz: 0, yaw: 0, pitch: -0.6, dist: 260 }; // pivot (three coords), look angles, distance
  const keys = new Set();
  let hover = false, lastTerrainEdit = 0;

  const hex = (c) => parseInt(c.slice(1), 16);
  const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  const shadeRgb = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
  // three.js treats vertex colours as linear; convert so they match the 2D map's colours.
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const col = (c) => {
    const a = typeof c === 'number' ? rgb(c) : typeof c === 'string' ? rgb(hex(c)) : c;
    return [lin(a[0]), lin(a[1]), lin(a[2])];
  };

  // ---- geometry builder ----------------------------------------------------------------------
  // Collects triangles with a colour per face (and optionally a building index for picking).
  class Geo {
    constructor(withIds, withUv) {
      this.pos = [];
      this.col = [];
      this.ids = withIds ? [] : null;
      this.uv = withUv ? [] : null;
      this.id = 0;
      this.anc = null; // set to [] to record each corner's anchor (three x, z of the thing it belongs to)
      this.anchor = null; // the anchor for triangles added now: [x, z], or null (never gives way)
      // set to {} to record boxes (and garden shrubs) as placements of one unit shape instead of
      // triangles: { shape: { m: 3x4 matrices (row-major, three space), k: colours, anc } }
      // (TILES_AND_INSTANCING_PLAN.md 1a; placedMeshes() draws them)
      this.inst = null;
    }
    // a placement of unit shape `shape` (UNIT_SHAPES) by matrix m (3x4 row-major), colour k
    place(shape, m, k) {
      const L = this.inst[shape] || (this.inst[shape] = { m: [], k: [], anc: this.anc ? [] : null });
      for (let i = 0; i < 12; i++) L.m.push(m[i]);
      L.k.push(k[0], k[1], k[2]);
      if (L.anc) {
        const a = this.anchor;
        L.anc.push(a ? a[0] : 1e7, a ? a[1] : 1e7);
      }
    }
    // nothing to draw: no triangles and no placements
    get empty() {
      return !this.pos.length && !(this.inst && Object.keys(this.inst).length);
    }
    // ua, ub, uc: optional [u, v] per corner into the pattern sheet; without them the face is plain.
    tri(a, b, c, k, ua, ub, uc) {
      this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      this.col.push(k[0], k[1], k[2], k[0], k[1], k[2], k[0], k[1], k[2]);
      if (this.ids) this.ids.push(this.id, this.id, this.id);
      if (this.anc) {
        const ax = this.anchor ? this.anchor[0] : 1e7, az = this.anchor ? this.anchor[1] : 1e7;
        this.anc.push(ax, az, ax, az, ax, az);
      }
      if (this.uv) {
        if (ua) this.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
        else this.uv.push(0.5, PLAIN_V, 0.5, PLAIN_V, 0.5, PLAIN_V);
      }
    }
    quadT(a, b, c, d, k, ua, ub, uc, ud) {
      this.tri(a, b, c, k, ua, ub, uc);
      this.tri(a, c, d, k, ua, uc, ud);
    }
    quad(a, b, c, d, k) {
      this.tri(a, b, c, k);
      this.tri(a, c, d, k);
    }
    // a triangle wound to face away from point o (so a rounded shape's normals can be smoothed)
    outTri(a, b, c, k, o) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const dx = (a[0] + b[0] + c[0]) / 3 - o[0], dy = (a[1] + b[1] + c[1]) / 3 - o[1], dz = (a[2] + b[2] + c[2]) / 3 - o[2];
      if (nx * dx + ny * dy + nz * dz < 0) this.tri(a, c, b, k);
      else this.tri(a, b, c, k);
    }
    outQuad(a, b, c, d, k, o) {
      this.outTri(a, b, c, k, o);
      this.outTri(a, c, d, k, o);
    }
    // A box from a centre, half sizes and a rotation about the vertical axis.
    box(cx, cy, cz, hx, hy, hz, ang, k) {
      const cs = Math.cos(ang || 0), sn = Math.sin(ang || 0);
      if (this.inst) {
        // a flat panel keeps a hair of thickness, so its instance matrix stays invertible (normals)
        const t = (v) => (Math.abs(v) < 1e-4 ? (v < 0 ? -1e-4 : 1e-4) : v);
        hx = t(hx); hy = t(hy); hz = t(hz);
        return this.place('box', [cs * hx, 0, -sn * hz, cx, 0, hy, 0, cy, sn * hx, 0, cs * hz, cz], k);
      }
      const p = (x, y, z) => [cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs];
      const v = [p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, -hy, hz), p(-hx, -hy, hz), p(-hx, hy, -hz), p(hx, hy, -hz), p(hx, hy, hz), p(-hx, hy, hz)];
      this.quad(v[4], v[7], v[6], v[5], k);
      this.quad(v[0], v[1], v[2], v[3], k);
      this.quad(v[0], v[4], v[5], v[1], k);
      this.quad(v[1], v[5], v[6], v[2], k);
      this.quad(v[2], v[6], v[7], v[3], k);
      this.quad(v[3], v[7], v[4], v[0], k);
    }
    get count() {
      return this.pos.length / 9;
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      if (this.anc) g.setAttribute('anchor', new THREE.Float32BufferAttribute(this.anc, 2));
      if (this.ids) {
        const n = this.ids.length, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const id = this.ids[i];
          a[i * 3] = (id & 255) / 255;
          a[i * 3 + 1] = ((id >> 8) & 255) / 255;
          a[i * 3 + 2] = ((id >> 16) & 255) / 255;
        }
        g.setAttribute('bid', new THREE.BufferAttribute(a, 3));
      }
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return g;
    }
  }
  const w3 = (x, y, z) => [x, z, -y]; // map point + height -> three position
  const m3 = (q) => [q[0], -q[2], q[1]]; // three position -> map point + height

  // ---- unit shapes: one shape, many placements (Geo.inst) ------------------------------------
  // Each is built once, shaded per corner (a colour factor), and coloured per placement.
  //   box:   Geo.box at the origin, half sizes 1
  //   ball:  a garden shrub, a squashed ball of facets lighter on top (radius 1, height 1, base 0)
  //   cone:  a clipped garden cone (radius 1, height 1, base 0)
  const UNIT_SHAPES = {
    box: (g) => g.box(0, 0, 0, 1, 1, 1, 0, [1, 1, 1]),
    ball: (g) => {
      const seg = 7, rings = 3, P = (i, j) => {
        const a = (i / seg) * Math.PI * 2, lat = -0.35 + (j / rings) * (Math.PI / 2 + 0.35), rr = Math.cos(lat);
        return w3(Math.cos(a) * rr, Math.sin(a) * rr, 0.36 + 0.64 * Math.sin(lat));
      };
      for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
        const f = 0.82 + 0.3 * ((j + 0.5) / rings);
        g.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [f, f, f]);
      }
      for (let i = 0; i < seg; i++) g.tri(P(i, rings), P(i + 1, rings), w3(0, 0, 1), [1.15, 1.15, 1.15]);
      for (let i = 0; i < seg; i++) g.tri(P(i + 1, 0), P(i, 0), w3(0, 0, 0.04), [0.7, 0.7, 0.7]);
    },
    cone: (g) => {
      const seg = 7, P = (i, t) => {
        const a = (i / seg) * Math.PI * 2;
        return w3(Math.cos(a) * (1 - t), Math.sin(a) * (1 - t), t);
      };
      for (let i = 0; i < seg; i++) g.tri(P(i, 0), P(i + 1, 0), P(i, 1), [0.97, 0.97, 0.97]);
    },
    // ---- close-range farm things (drawn only near the camera; boxes stand in further off) ----
    // a pumpkin: eight ribbed lobes, flattened, the top dished in round the stem (radius 1,
    // height 1, base 0); the creases darker
    pumpkin: (g) => {
      const lobes = 8, per = 3, seg = lobes * per, rings = 6;
      const P = (i, j) => {
        const a = (i / seg) * Math.PI * 2, t = j / rings, lat = -Math.PI / 2 + t * Math.PI;
        const crease = i % per === 0 ? 0.84 : 1, rr = Math.pow(Math.cos(lat), 0.7) * crease;
        // flattened top and bottom, the top drawn down into a dish where the stem goes
        let z = 0.5 + 0.5 * Math.sin(lat);
        if (j === rings) z = 0.78;
        else if (j === 0) z = 0.06;
        return w3(Math.cos(a) * rr, Math.sin(a) * rr, z);
      };
      const shade = (i, j) => (i % per === 0 ? 0.8 : 1) * (0.86 + 0.22 * (j / rings));
      for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
        const f = (shade(i, j) + shade(i + 1, j)) / 2;
        g.outQuad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [f, f, f], [0, 0.45, 0]);
      }
    },
    // a nursery pot: black plastic, tapered, a lip at the top and the soil in it (radius 1 at the
    // lip, height 1, base 0)
    pot: (g) => {
      const seg = 10, ring = (r, z) => (i) => { const a = (i / seg) * Math.PI * 2; return w3(Math.cos(a) * r, Math.sin(a) * r, z); };
      const bands = [ring(0.74, 0), ring(0.92, 0.84), ring(1, 0.86), ring(1, 1), ring(0.9, 1), ring(0.9, 0.9)];
      const shades = [0.85, 1.25, 1.1, 0.95, 0.5];
      for (let b = 0; b < bands.length - 1; b++) for (let i = 0; i < seg; i++) {
        const A = bands[b], B = bands[b + 1], f = shades[b];
        g.quad(A(i), A(i + 1), B(i + 1), B(i), [f, f, f]);
      }
      const soil = bands[5];
      for (let i = 0; i < seg; i++) g.tri(soil(i), soil(i + 1), w3(0, 0, 0.9), [0.45, 0.4, 0.35]);
    },
    // a nursery shrub: a lumpy round of leaves, lighter on top (radius 1, height 1, base 0)
    shrub: (g) => {
      const seg = 11, rings = 5;
      const P = (i, j) => {
        const a = (i / seg) * Math.PI * 2, lat = -0.5 + (j / rings) * (Math.PI / 2 + 0.5);
        const bump = j === rings ? 1 : 0.88 + 0.12 * Math.sin(i * 2.3 + j * 1.7) * Math.cos(i * 1.1 - j * 2.9), rr = Math.cos(lat) * bump;
        return w3(Math.cos(a) * rr, Math.sin(a) * rr, 0.32 + 0.68 * Math.sin(lat) * (j === rings ? 1 : bump));
      };
      for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
        const f = 0.74 + 0.4 * ((j + 0.5) / rings) + 0.06 * Math.sin(i * 3.1 + j);
        g.outQuad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [f, f, f], [0, 0.35, 0]);
      }
      for (let i = 0; i < seg; i++) g.outTri(P(i, rings), P(i + 1, rings), w3(0, 0, 1), [1.14, 1.14, 1.14], [0, 0.35, 0]);
      for (let i = 0; i < seg; i++) g.outTri(P(i + 1, 0), P(i, 0), w3(0, 0, 0.05), [0.6, 0.6, 0.6], [0, 0.35, 0]);
    },
    // a hoop greenhouse: film over round hoops, the ends closed (half width 1, height 1, half
    // length 1 along three z, base 0)
    hoop: (g) => {
      const seg = 14, P = (i, e) => { const a = (i / seg) * Math.PI; return [Math.cos(a), Math.sin(a), e]; };
      for (let i = 0; i < seg; i++) {
        const f = 0.9 + 0.12 * Math.sin(((i + 0.5) / seg) * Math.PI);
        g.outQuad(P(i, -1), P(i + 1, -1), P(i + 1, 1), P(i, 1), [f, f, f], [0, 0, 0]);
        for (const e of [-1, 1]) g.tri(P(i, e), P(i + 1, e), [0, 0, e], [0.93, 0.93, 0.93]);
      }
    },
  };
  // shapes with rounded surfaces get smooth normals (corners closer than ~50 degrees average)
  const UNIT_SMOOTH = { pumpkin: 0.5, shrub: 0.3, hoop: 0.7, pot: 0.8 };
  function smoothNormals(g, cosLimit) {
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), n = pos.count, at = new Map(), out = new Float32Array(n * 3);
    const key = (i) => Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
    for (let i = 0; i < n; i++) { const k = key(i); (at.get(k) || at.set(k, []).get(k)).push(i); }
    for (const list of at.values()) for (const i of list) {
      let x = 0, y = 0, z = 0;
      const ax = nor.getX(i), ay = nor.getY(i), az = nor.getZ(i);
      for (const j of list) {
        const bx = nor.getX(j), by = nor.getY(j), bz = nor.getZ(j);
        if (ax * bx + ay * by + az * bz >= cosLimit) x += bx, y += by, z += bz;
      }
      const l = Math.hypot(x, y, z) || 1;
      out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  }
  const unitGeos = {};
  const unitGeo = (name) => unitGeos[name] || (unitGeos[name] = (() => {
    const g = new Geo();
    UNIT_SHAPES[name](g);
    const b = g.build();
    if (UNIT_SMOOTH[name]) smoothNormals(b, UNIT_SMOOTH[name]);
    return b;
  })());
  V3.unitGeo = unitGeo; // (the engine cookbook writes each once)
  // Put several Geos' placements together: [{ shape: {m, k, anc} }, ...] -> one { shape: ... }
  function mergeInst(list) {
    const out = {};
    for (const inst of list) {
      if (!inst) continue;
      for (const [shape, L] of Object.entries(inst)) {
        const o = out[shape] || (out[shape] = { m: [], k: [], anc: L.anc ? [] : null });
        for (const v of L.m) o.m.push(v);
        for (const v of L.k) o.k.push(v);
        if (o.anc && L.anc) for (const v of L.anc) o.anc.push(v);
      }
    }
    return out;
  }
  // The placements as InstancedMeshes, one per unit shape, each with its own copy of the (tiny)
  // unit geometry so a per-placement anchor can ride along (plantCloseMat reads `anchor`).
  function placedMeshes(inst, mat) {
    const out = [];
    if (!inst) return out;
    for (const [shape, L] of Object.entries(inst)) {
      const n = L.k.length / 3;
      if (!n) continue;
      const g = unitGeo(shape).clone();
      if (L.anc) g.setAttribute('anchor', new THREE.InstancedBufferAttribute(new Float32Array(L.anc), 2));
      const im = new THREE.InstancedMesh(g, mat, n), a = im.instanceMatrix.array, m = L.m;
      for (let i = 0; i < n; i++) {
        const o = i * 16, q = i * 12;
        a[o] = m[q]; a[o + 1] = m[q + 4]; a[o + 2] = m[q + 8]; a[o + 3] = 0;
        a[o + 4] = m[q + 1]; a[o + 5] = m[q + 5]; a[o + 6] = m[q + 9]; a[o + 7] = 0;
        a[o + 8] = m[q + 2]; a[o + 9] = m[q + 6]; a[o + 10] = m[q + 10]; a[o + 11] = 0;
        a[o + 12] = m[q + 3]; a[o + 13] = m[q + 7]; a[o + 14] = m[q + 11]; a[o + 15] = 1;
      }
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.k), 3);
      im.computeBoundingSphere();
      im.userData.shape = shape;
      out.push(im);
    }
    return out;
  }
  // An upright cylinder (a stack, a tank) on map point (x, y) from height za to zb, capped on top.
  function cyl(geo, x, y, za, zb, r, n, k, capK) {
    const P3 = (i, z) => w3(x + r * Math.cos((i / n) * 2 * Math.PI), y - r * Math.sin((i / n) * 2 * Math.PI), z);
    const c = w3(x, y, zb);
    for (let i = 0; i < n; i++) {
      const sk = i % 2 ? shadeRgb(k, 0.94) : k;
      geo.quad(P3(i, za), P3(i, zb), P3(i + 1, zb), P3(i + 1, za), sk);
      if (capK) geo.tri(c, P3(i + 1, zb), P3(i, zb), capK);
    }
  }
  // Where a driveway meets the road: a lip of paving in the gutter rising from the road to the top
  // of the kerb at the road edge v (A(u, v, z) -> three point in the lot's frame), so the drive
  // rolls up onto the sidewalk instead of standing on the kerb with its face showing.
  // v: one road edge for both sides, or [at u0, at u1] where the kerb runs at a slant to the lot.
  // A rectangle in a lot's frame (world(u, v)), laid on the ground in cells of about 3 m, `lift` above it.
  function frameSheet(geo, world, u0, u1, v0, v1, k, lift) {
    const nu = Math.max(1, Math.ceil((u1 - u0) / 3)), nv = Math.max(1, Math.ceil((v1 - v0) / 3));
    const Pt = (pu, pv) => {
      const p = world(pu, pv);
      return w3(p[0], p[1], meshGroundAt(p[0], p[1]) + lift);
    };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a0 = u0 + ((u1 - u0) * i) / nu, a1 = u0 + ((u1 - u0) * (i + 1)) / nu, c0 = v0 + ((v1 - v0) * j) / nv, c1 = v0 + ((v1 - v0) * (j + 1)) / nv;
      geo.quad(Pt(a0, c0), Pt(a1, c0), Pt(a1, c1), Pt(a0, c1), k);
    }
  }
  // A way in from the road to a yard or pad (furniture.js F.yard / F.pad, y): from u0 to u1 across
  // the sidewalk at its height (kApron, with its curb lip), then down to the lot's paving at vIn.
  function gatewayIn(pave, y, u0, u1, vIn, kApron, kRamp) {
    const mid = y.world((u0 + u1) / 2, 0), rz = roadZNear(y.seg, mid[0], mid[1]), top = rz + (y.apron > 0.3 && R.dims(y.seg).sidewalk > 0 ? 0.185 : 0.03);
    const A = (pu, pv, z) => {
      const p = y.world(pu, pv);
      return w3(p[0], p[1], z);
    };
    const G1 = (pu) => {
      const p = y.world(pu, vIn);
      return w3(p[0], p[1], meshGroundAt(p[0], p[1]) + 0.07);
    };
    if (y.apron > 0.05) {
      pave.quad(A(u0, -y.apron, top), A(u1, -y.apron, top), A(u1, 0, top), A(u0, 0, top), kApron);
      curbLip(pave, A, u0, u1, -y.apron, top, rz, kApron);
    }
    pave.quad(A(u0, 0, top), A(u1, 0, top), G1(u1), G1(u0), kRamp);
  }
  function curbLip(geo, A, u0, u1, v, top, road, k) {
    const [v0, v1] = Array.isArray(v) ? v : [v, v];
    const low = road + 0.012, run = Math.max(0.3, (top - low) * 3.6), lip = shadeRgb(k, 0.93);
    geo.quad(A(u0, v0 - run, low), A(u1, v1 - run, low), A(u1, v1, top), A(u0, v0, top), lip);
    if (top - low < 0.05) return;
    // flared wings either side, sloping from the kerb top at the drive's edge down to the gutter
    // along the kerb, as poured aprons have: no upright face left showing
    const fl = Math.min(0.9, run * 1.4);
    for (const [u, s, ve] of [[u0, -1, v0], [u1, 1, v1]]) {
      const a = A(u, ve - run, low), b = A(u, ve, top), c = A(u + s * fl, ve, low + 0.004), wk = shadeRgb(k, 0.88);
      if (s < 0) geo.tri(a, b, c, wk);
      else geo.tri(a, c, b, wk);
    }
  }
  function clear(group) {
    for (const c of group.children.slice()) {
      group.remove(c);
      if (c.geometry) c.geometry.dispose();
      if (c.isInstancedMesh) c.dispose(); // its instance buffers
    }
  }

  // ---- ground --------------------------------------------------------------------------------

  const groundChunks = new Map(); // "ci,cj" -> {mesh, sum}
  const tmpCol = [0, 0, 0];
  // What the ground is made of at each height, as real materials look from the air (sRGB): wet and
  // dry shore sand, then grass that gets drier and thinner uphill, heath, bare rock, snow. The 2D
  // map keeps its own height colours (Tn.color); those are a map key, not ground.
  const GROUND = [[0, 150, 138, 108], [0.6, 166, 153, 120], [1.1, 118, 120, 78], [1.7, 74, 100, 46], [25, 79, 101, 49], [70, 100, 104, 62], [140, 104, 98, 76], [260, 116, 112, 104], [420, 226, 228, 232]];
  // A regional pack can have ground of its own (biome.ground): the Southwest's sand and caliche with
  // scrub thinning uphill, farm country's summer grass and stubble. Same heights as GROUND.
  const GROUND_RAMPS = {
    grass: GROUND,
    desert: [[0, 168, 150, 118], [0.6, 186, 166, 128], [1.1, 180, 158, 118], [1.7, 172, 150, 108], [25, 164, 142, 102], [70, 152, 130, 96], [140, 140, 120, 94], [260, 128, 116, 104], [420, 226, 228, 232]],
    dry: [[0, 150, 138, 108], [0.6, 166, 153, 120], [1.1, 142, 134, 82], [1.7, 132, 124, 68], [25, 126, 120, 66], [70, 112, 112, 66], [140, 104, 98, 76], [260, 116, 112, 104], [420, 226, 228, 232]],
  };
  // which ramp at a point: the pack there (B.biomeAt); worked out once per rebuild (groundCtx)
  let groundCtx = null;
  function groundRampAt(x, y) {
    if (!groundCtx) {
      const regions = D.list('biomeRegions').filter((r) => r.polygon && r.polygon.length >= 3), rampOf = (id) => GROUND_RAMPS[(B.biome(id) || {}).ground] || GROUND;
      groundCtx = { base: rampOf(D.world.meta.baseBiome), regions: regions.map((r) => ({ poly: r.polygon, ramp: rampOf(r.biome) })), any: regions.some((r) => rampOf(r.biome) !== rampOf(D.world.meta.baseBiome)) };
    }
    if (!groundCtx.any) return groundCtx.base;
    for (let i = groundCtx.regions.length - 1; i >= 0; i--) if (G.pointInPoly(groundCtx.regions[i].poly, x, y)) return groundCtx.regions[i].ramp;
    return groundCtx.base;
  }
  // what decides the ground's colours, to see when a pack or region edit changes them
  const groundLookSig = () => JSON.stringify([D.world.meta.baseBiome, D.list('biomeRegions').map((r) => [r.biome, r.polygon]), D.list('styleLibrary.biomes').map((b) => [b.id, b.ground || ''])]);
  let lastGroundSig = null;
  function groundRamp(above, out, ramp = GROUND) {
    const GROUND = ramp;
    let k = 1;
    while (k < GROUND.length - 1 && GROUND[k][0] < above) k++;
    const a = GROUND[k - 1], b = GROUND[k], t = U.clamp((above - a[0]) / (b[0] - a[0]), 0, 1);
    for (let i = 0; i < 3; i++) out[i] = a[i + 1] + (b[i + 1] - a[i + 1]) * t;
    return out;
  }
  function groundColor(above, slope, out, ramp) {
    if (above < 0) {
      const t = Math.min(1, -above / 10);
      out[0] = 0.62 - 0.3 * t;
      out[1] = 0.58 - 0.26 * t;
      out[2] = 0.44 - 0.14 * t;
    } else {
      groundRamp(above, tmpCol, ramp);
      out[0] = tmpCol[0] / 255;
      out[1] = tmpCol[1] / 255;
      out[2] = tmpCol[2] / 255;
      if (slope > 0.55) {
        const t = Math.min(1, (slope - 0.55) / 0.5); // steep ground shows rock
        out[0] += (0.42 - out[0]) * t;
        out[1] += (0.40 - out[1]) * t;
        out[2] += (0.37 - out[2]) * t;
      }
    }
    out[0] = lin(out[0]);
    out[1] = lin(out[1]);
    out[2] = lin(out[2]);
    return out;
  }
  function buildGroundChunk(ci, cj, Gd) {
    const N = Tn.N, m = Tn.meta(), c = m.sampleMeters, st = Tn.MESH_STEP, n = TCH / st + 1, sea = m.seaLevel;
    const pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), out = [0, 0, 0];
    let sum = 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const gi = Math.min(N - 1, ci * TCH + i * st), gj = Math.min(N - 1, cj * TCH + j * st), o = gj * N + gi, z = Gd[o];
        const q = (j * n + i) * 3;
        pos[q] = m.originX + gi * c;
        pos[q + 1] = z;
        pos[q + 2] = -(m.originY + gj * c);
        const zx = Gd[gj * N + Math.min(N - 1, gi + st)], zy = Gd[Math.min(N - 1, gj + st) * N + gi];
        groundColor(z - sea, Math.hypot(zx - z, zy - z) / (c * st), out, groundRampAt(pos[q], -pos[q + 2]));
        colr[q] = out[0];
        colr[q + 1] = out[1];
        colr[q + 2] = out[2];
        sum += z;
      }
    }
    return { pos, colr, sum, n };
  }
  let groundIndex = null, fineIndex = null, groundMode = 'base', fineSet = new Set();
  // ---- the ground of a map with 2 m detail tiles ----
  // The base chunks (64 base samples a side, a vertex every other sample) cover the map, with a
  // hole wherever a 256 m tile has detail; each such tile has its own chunk with a vertex every
  // 4 m. Every vertex is the graded ground at that point. Along an edge where a detail chunk meets
  // base ground its in-between vertices sit on the base chunk's straight edge, so nothing cracks.
  const FINE_STEP = 2; // detail samples between vertices of a detail chunk (4 m)
  function setChunk(key, pos, colr, index, sum) {
    let ch = groundChunks.get(key);
    if (!ch) {
      ch = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), mats.ground) };
      groups.ground.add(ch.mesh);
      groundChunks.set(key, ch);
    }
    const g = ch.mesh.geometry, pa = g.getAttribute('position');
    if (pa && pa.array.length === pos.length) {
      pa.array.set(pos);
      pa.needsUpdate = true;
      const ca = g.getAttribute('color');
      ca.array.set(colr);
      ca.needsUpdate = true;
    } else {
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    }
    if (g.index !== index) g.setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    ch.sum = sum;
  }
  function dropChunk(key) {
    const ch = groundChunks.get(key);
    if (!ch) return;
    groups.ground.remove(ch.mesh);
    ch.mesh.geometry.dispose();
    groundChunks.delete(key);
  }
  function rebuildGroundDetail(box) {
    Tn.regrade();
    const N = Tn.N, m = Tn.meta(), c = m.sampleMeters, st = Tn.MESH_STEP, F = Tn.FINE, TW = Tn.TILE, sea = m.seaLevel, per = (N - 1) / TCH;
    const zAt = (x, y) => Tn.groundFine(Math.round(x / F), Math.round(y / F));
    const now = Tn.fineTiles(), toggled = [];
    for (const k of now) if (!fineSet.has(k)) toggled.push(k);
    for (const k of fineSet) if (!now.has(k)) toggled.push(k);
    fineSet = now;
    const tileOf = (x, y) => Math.floor(x / TW) + ',' + Math.floor(y / TW);
    // which chunks to build: those the box reaches, and round any tile that gained or lost detail
    const coarse = new Set(), fine = new Set();
    const cOf = (x, y) => U.clamp(Math.floor((x - m.originX) / c / TCH), 0, per - 1) + ',' + U.clamp(Math.floor((y - m.originY) / c / TCH), 0, per - 1);
    if (!box) {
      for (let cj = 0; cj < per; cj++) for (let ci = 0; ci < per; ci++) coarse.add(ci + ',' + cj);
      for (const k of now) fine.add(k);
      for (const key of [...groundChunks.keys()]) if (key[0] === 'f' && !now.has(key.slice(1))) dropChunk(key);
    } else {
      const span = TCH * c;
      for (let y = Math.floor((box[1] - m.originY) / span) * span + m.originY; y <= box[3]; y += span) for (let x = Math.floor((box[0] - m.originX) / span) * span + m.originX; x <= box[2]; x += span) coarse.add(cOf(x, y));
      for (let iy = Math.floor(box[1] / TW); iy <= Math.floor(box[3] / TW); iy++) for (let ix = Math.floor(box[0] / TW); ix <= Math.floor(box[2] / TW); ix++) if (now.has(ix + ',' + iy)) fine.add(ix + ',' + iy);
      for (const k of toggled) {
        const [ix, iy] = k.split(',').map(Number);
        coarse.add(cOf(ix * TW + 1, iy * TW + 1));
        if (now.has(k)) fine.add(k);
        else dropChunk('f' + k);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (now.has(ix + dx + ',' + (iy + dy))) fine.add(ix + dx + ',' + (iy + dy));
      }
    }
    const out = [0, 0, 0];
    // base chunks, holed where tiles have detail
    const n = TCH / st + 1, cellM = c * st;
    for (const key of coarse) {
      const [ci, cj] = key.split(',').map(Number);
      const pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), zs = new Float32Array(n * n);
      let sum = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = m.originX + (ci * TCH + i * st) * c, y = m.originY + (cj * TCH + j * st) * c;
        zs[j * n + i] = zAt(x, y);
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = (j * n + i) * 3, z = zs[j * n + i];
        pos[q] = m.originX + (ci * TCH + i * st) * c;
        pos[q + 1] = z;
        pos[q + 2] = -(m.originY + (cj * TCH + j * st) * c);
        const zx = i < n - 1 ? zs[j * n + i + 1] : z, zy = j < n - 1 ? zs[(j + 1) * n + i] : z;
        groundColor(z - sea, Math.hypot(zx - z, zy - z) / cellM, out, groundRampAt(pos[q], -pos[q + 2]));
        colr[q] = out[0];
        colr[q + 1] = out[1];
        colr[q + 2] = out[2];
        sum += z;
      }
      const idx = [];
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        if (now.has(tileOf(pos[(j * n + i) * 3] + cellM / 2, -pos[(j * n + i) * 3 + 2] + cellM / 2))) continue;
        const a = j * n + i, b = a + 1, d = a + n, e = d + 1;
        idx.push(a, b, e, a, e, d);
      }
      if (!idx.length) dropChunk('c' + key); // wholly under detail tiles
      else setChunk('c' + key, pos, colr, new THREE.BufferAttribute(new Uint16Array(idx), 1), sum);
    }
    // detail chunks
    const fn = TW / (F * FINE_STEP) + 1, fm = F * FINE_STEP, q = cellM / fm; // q: detail vertices per base cell
    if (!fineIndex) {
      const idx = [];
      for (let j = 0; j < fn - 1; j++) for (let i = 0; i < fn - 1; i++) {
        const a = j * fn + i, b = a + 1, d = a + fn, e = d + 1;
        idx.push(a, b, e, a, e, d);
      }
      fineIndex = new THREE.BufferAttribute(new Uint16Array(idx), 1);
    }
    for (const k of fine) {
      const [ix, iy] = k.split(',').map(Number), x0 = ix * TW, y0 = iy * TW;
      const zs = new Float32Array(fn * fn);
      for (let j = 0; j < fn; j++) for (let i = 0; i < fn; i++) zs[j * fn + i] = Tn.groundFine((ix * TW) / F + i * FINE_STEP, (iy * TW) / F + j * FINE_STEP);
      // edges against base ground: straight between the base chunk's vertices
      const snap = (at) => {
        for (let s0 = 0; s0 < fn - 1; s0 += q) for (let t = 1; t < q; t++) {
          const a = at(s0), b = at(s0 + q), v = at(s0 + t);
          zs[v] = zs[a] + ((zs[b] - zs[a]) * t) / q;
        }
      };
      if (!now.has(ix + ',' + (iy - 1))) snap((t) => t);
      if (!now.has(ix + ',' + (iy + 1))) snap((t) => (fn - 1) * fn + t);
      if (!now.has(ix - 1 + ',' + iy)) snap((t) => t * fn);
      if (!now.has(ix + 1 + ',' + iy)) snap((t) => t * fn + fn - 1);
      const pos = new Float32Array(fn * fn * 3), colr = new Float32Array(fn * fn * 3);
      let sum = 0;
      for (let j = 0; j < fn; j++) for (let i = 0; i < fn; i++) {
        const o = j * fn + i, p = o * 3, z = zs[o];
        pos[p] = x0 + i * fm;
        pos[p + 1] = z;
        pos[p + 2] = -(y0 + j * fm);
        const zx = i < fn - 1 ? zs[o + 1] : z, zy = j < fn - 1 ? zs[o + fn] : z;
        groundColor(z - sea, Math.hypot(zx - z, zy - z) / fm, out, groundRampAt(pos[p], -pos[p + 2]));
        colr[p] = out[0];
        colr[p + 1] = out[1];
        colr[p + 2] = out[2];
        sum += z;
      }
      setChunk('f' + k, pos, colr, fineIndex, sum);
    }
  }
  let groundLook = 0, groundLookWas = null; // (bumped when the packs' ground changes: chunks repaint)
  function rebuildGround(box) {
    groundCtx = null;
    const look = groundLookSig();
    if (look !== groundLookWas) {
      groundLookWas = look;
      groundLook++;
    }
    if (!Tn.exists()) {
      for (const ch of groundChunks.values()) {
        groups.ground.remove(ch.mesh);
        ch.mesh.geometry.dispose();
      }
      groundChunks.clear();
      if (!groups.flat) {
        const g = new THREE.PlaneGeometry(6000, 6000);
        g.rotateX(-Math.PI / 2);
        groups.flat = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(...col([86 / 255, 98 / 255, 54 / 255])) }));
        groups.flat.position.y = Tn.BASE - 0.05;
        scene.add(groups.flat);
      }
      // (the base pack's ground, a little darker, as the grass one always was)
      const fr = groundRampAt(0, 0), fk = fr === GROUND ? [86, 98, 54] : groundRamp(4, [0, 0, 0], fr).map((v) => v * 0.92);
      groups.flat.material.color.setRGB(...col(fk.map((v) => v / 255)));
      groups.flat.visible = true;
      return;
    }
    if (groups.flat) groups.flat.visible = false;
    // a map with 2 m detail tiles builds its ground another way: drop the other kind's chunks
    const mode = Tn.detail && Tn.detail() ? 'detail' : 'base';
    if (groundMode !== mode) {
      for (const ch of groundChunks.values()) {
        groups.ground.remove(ch.mesh);
        ch.mesh.geometry.dispose();
      }
      groundChunks.clear();
      fineSet = new Set();
      groundMode = mode;
      box = null;
    }
    if (mode === 'detail') return rebuildGroundDetail(box);
    const Gd = Tn.graded(), N = Tn.N, m = Tn.meta(), c = m.sampleMeters, per = (N - 1) / TCH;
    let c0 = 0, r0 = 0, c1 = per - 1, r1 = per - 1;
    if (box) {
      c0 = U.clamp(Math.floor((box[0] - m.originX) / c / TCH), 0, per - 1);
      r0 = U.clamp(Math.floor((box[1] - m.originY) / c / TCH), 0, per - 1);
      c1 = U.clamp(Math.floor((box[2] - m.originX) / c / TCH), 0, per - 1);
      r1 = U.clamp(Math.floor((box[3] - m.originY) / c / TCH), 0, per - 1);
    }
    if (!groundIndex) {
      const n = TCH / Tn.MESH_STEP + 1, idx = [];
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = j * n + i, b = a + 1, d = a + n, e = d + 1;
        idx.push(a, b, e, a, e, d);
      }
      // One index buffer shared by every chunk (they all have the same grid). Chunks are only
      // ever disposed all together (no terrain), and three re-uploads the index on next use.
      groundIndex = new THREE.BufferAttribute(n * n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1);
    }
    for (let cj = r0; cj <= r1; cj++) {
      for (let ci = c0; ci <= c1; ci++) {
        const key = ci + ',' + cj, data = buildGroundChunk(ci, cj, Gd);
        let ch = groundChunks.get(key);
        if (ch && ch.sum === data.sum && ch.cell === c && ch.sea === m.seaLevel && ch.look === groundLook) continue;
        if (!ch) {
          const g = new THREE.BufferGeometry();
          g.setIndex(groundIndex);
          ch = { mesh: new THREE.Mesh(g, mats.ground) };
          groups.ground.add(ch.mesh);
          groundChunks.set(key, ch);
        }
        const g = ch.mesh.geometry, pa = g.getAttribute('position');
        if (pa) {
          // reuse the GPU buffers: a brush stroke rebuilds chunks many times a second
          pa.array.set(data.pos);
          pa.needsUpdate = true;
          const ca = g.getAttribute('color');
          ca.array.set(data.colr);
          ca.needsUpdate = true;
        } else {
          g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3));
          g.setAttribute('color', new THREE.BufferAttribute(data.colr, 3));
        }
        // Shading is flat (worked out per pixel), but the shadow lookup still nudges each point
        // along its normal: without normals that nudge is not a number and the ground never
        // takes a shadow at all.
        g.computeVertexNormals();
        g.computeBoundingSphere();
        Object.assign(ch, { sum: data.sum, cell: c, sea: m.seaLevel, look: groundLook });
      }
    }
  }

  // whether there is water to see (a pond, a river, or ground below the sea): it ripples, so an idle
  // view still redraws it a little more often (frame(), IDLE_FPS)
  let waterShown = false;
  function rebuildWater() {
    clear(groups.water);
    waterShown = false;
    if (!Tn.exists()) return;
    const e = Tn.extent(), sea = Tn.seaLevel(), size = (e[2] - e[0]) * 3;
    waterShown = D.list('water').length > 0 || (() => {
      const H = Tn.heights();
      for (let i = 0; i < H.length; i++) if (H[i] < sea) return true;
      return false;
    })();
    const g = new THREE.PlaneGeometry(size, size);
    g.rotateX(-Math.PI / 2);
    const plane = new THREE.Mesh(g, waterMat(sea));
    plane.position.set((e[0] + e[2]) / 2, sea, -(e[1] + e[3]) / 2);
    groups.water.add(plane);
    for (const w of D.list('water')) {
      const level = Tn.waterLevel(w);
      if (level <= sea + 0.01) continue; // the sea plane already covers it
      const shape = new THREE.Shape(w.polygon.map((p) => new THREE.Vector2(p[0], p[1])));
      for (const hole of w.holes || []) shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(p[0], p[1]))));
      const sg = new THREE.ShapeGeometry(shape);
      sg.rotateX(-Math.PI / 2); // (x, y, 0) -> (x, 0, -y)
      const mesh = new THREE.Mesh(sg, waterMat(level));
      mesh.position.y = level;
      groups.water.add(mesh);
    }
    // let go of the materials of water levels nothing stands at any more
    const used = new Set(groups.water.children.map((c) => c.material));
    for (const [key, m] of waterMats) {
      if (used.has(m)) continue;
      m.dispose();
      waterMats.delete(key);
    }
  }

  // ---- roads and rail ------------------------------------------------------------------------

  const SURF = { asphalt: 0x48494b, dirt: 0x8a7350, concrete: 0x8d9096, cobblestone: 0x6f6a66, 'coral-sand': 0xd6cfbc };
  // Frames along a profile: position plus the unit vector pointing left of travel.
  function frames(prof) {
    const out = [];
    for (let i = 0; i < prof.length; i++) {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      out.push({ x: prof[i].x, y: prof[i].y, z: prof[i].z, s: prof[i].s, bridge: prof[i].bridge, causeway: prof[i].causeway, cut: prof[i].cut, tunnel: prof[i].tunnel, nx: -(b.y - a.y) / l, ny: (b.x - a.x) / l });
    }
    return out;
  }
  // A ribbon between two sideways offsets (meters left of the centre line), dz above the profile.
  // An offset is a number, or a function of the frame (a road widening into a wider one, R.taper).
  const offAt = (o, f) => (typeof o === 'function' ? o(f) : o);
  // (levels.js) a tunnel's road is drawn like any other, inside a tube: tunnelTube()
  const hidden = () => false;
  function strip(geo, fr, o0, o1, dz, k, keep) {
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if ((keep && !keep(a, b)) || hidden(a, b)) continue;
      const a0 = offAt(o0, a), b0 = offAt(o0, b), a1 = offAt(o1, a), b1 = offAt(o1, b);
      geo.quad(w3(a.x + a.nx * a0, a.y + a.ny * a0, a.z + dz), w3(b.x + b.nx * b0, b.y + b.ny * b0, b.z + dz), w3(b.x + b.nx * b1, b.y + b.ny * b1, b.z + dz), w3(a.x + a.nx * a1, a.y + a.ny * a1, a.z + dz), k);
    }
  }
  // A vertical face along one side of a ribbon, from dz0 up to dz1.
  function side(geo, fr, o, dz0, dz1, k, keep) {
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if ((keep && !keep(a, b)) || hidden(a, b)) continue;
      const oa = offAt(o, a), ob = offAt(o, b);
      geo.quad(w3(a.x + a.nx * oa, a.y + a.ny * oa, a.z + dz0), w3(b.x + b.nx * ob, b.y + b.ny * ob, b.z + dz0), w3(b.x + b.nx * ob, b.y + b.ny * ob, b.z + dz1), w3(a.x + a.nx * oa, a.y + a.ny * oa, a.z + dz1), k);
    }
  }
  // Faces across a ribbon (from offset o0 to o1, dz0 up to dz1) wherever a kept run of it starts or
  // stops: the open ends of a sidewalk cut short at a junction, a dead end or a path's ends.
  function caps(geo, fr, o0, o1, dz0, dz1, k, keep) {
    const kept = (i) => i >= 0 && i < fr.length - 1 && !(keep && !keep(fr[i], fr[i + 1])) && !hidden(fr[i], fr[i + 1]);
    for (let i = 0; i < fr.length; i++) {
      if (kept(i - 1) === kept(i)) continue;
      const f = fr[i], a = offAt(o0, f), b = offAt(o1, f);
      geo.quad(w3(f.x + f.nx * a, f.y + f.ny * a, f.z + dz0), w3(f.x + f.nx * b, f.y + f.ny * b, f.z + dz0), w3(f.x + f.nx * b, f.y + f.ny * b, f.z + dz1), w3(f.x + f.nx * a, f.y + f.ny * a, f.z + dz1), k);
    }
  }
  // How far below its top the sides of a raised walk reach, so a dip in the ground beside it
  // doesn't open a gap under it
  const WALK_SKIRT = -0.5;
  // A concrete barrier along a run of points P [{x, y, z, nx, ny}] ((nx, ny) the unit normal, z its
  // foot): the safety shape (a low upright kerb, a gentle slope, then a steep face up to a narrow
  // top), h high, in 3 m sections a shade apart, capped at both ends.
  const BARRIER_PROFILE = [[0.3, -0.05], [0.3, 0.075], [0.225, 0.33], [0.09, 1]];
  function barrierRun(geo, P, h, k) {
    if (P.length < 2) return;
    const prof = BARRIER_PROFILE.map(([o, z], i) => [o, i === BARRIER_PROFILE.length - 1 ? h : z]);
    const at = (f, i, sg) => w3(f.x + f.nx * prof[i][0] * sg, f.y + f.ny * prof[i][0] * sg, f.z + prof[i][1]);
    let s = 0;
    for (let q = 0; q < P.length - 1; q++) {
      const a = P[q], b = P[q + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      const kk = Math.floor((s + l / 2) / 3) % 2 ? shadeRgb(k, 0.95) : k;
      s += l;
      for (const sg of [1, -1]) for (let i = 0; i < prof.length - 1; i++) geo.quad(at(a, i, sg), at(b, i, sg), at(b, i + 1, sg), at(a, i + 1, sg), i === 1 ? shadeRgb(kk, 0.97) : kk);
      geo.quad(at(a, prof.length - 1, 1), at(b, prof.length - 1, 1), at(b, prof.length - 1, -1), at(a, prof.length - 1, -1), shadeRgb(kk, 1.06));
    }
    for (const f of [P[0], P[P.length - 1]]) for (let i = 0; i < prof.length - 1; i++) geo.quad(at(f, i, 1), at(f, i + 1, 1), at(f, i + 1, -1), at(f, i, -1), shadeRgb(k, 0.9));
  }
  // Deck sides, underside and piers for the stretch of a ribbon that `over(a, b)` picks.
  function deck(geo, fr, half, thick, k, over, groundFn, parapet) {
    side(geo, fr, half, -thick, 0.05, k, over);
    side(geo, fr, -half, -thick, 0.05, k, over);
    strip(geo, fr, -half, half, -thick, k, over);
    if (parapet) {
      // a plain concrete parapet along both edges (levels.js: every road bridge gets one)
      const ph = parapet, pw = 0.3;
      for (const sg of [1, -1]) {
        side(geo, fr, sg * half, 0.05, ph, k, over);
        side(geo, fr, sg * (half - pw), 0.17, ph, k, over);
        strip(geo, fr, sg > 0 ? half - pw : -half, sg > 0 ? half : -half + pw, ph, shadeRgb(k, 1.08), over);
      }
    }
    let next = 0;
    for (let i = 1; i < fr.length - 1; i++) {
      const f = fr[i];
      if (!over(f, fr[i + 1]) || f.s < next) continue;
      next = f.s + 22;
      const ground = groundFn(f.x, f.y), top = f.z - thick;
      if (top - ground < 0.8) continue;
      geo.box(f.x, (top + ground) / 2 - 0.5, -f.y, Math.max(0.6, half * 0.55), (top - ground) / 2 + 0.5, 0.7, Math.atan2(-f.ny, f.nx), k);
    }
  }
  // ---- bridge styles (levels.js Lv.bridgeOf, BRIDGES_PLAN.md phase 2) -------------------------
  const BCOL = {
    concrete: col(0xa3a199), steel: col(0x5d6e74), el: col(0x4c5862), stone: col(0x9d907c), stoneLight: col(0xb3a790),
    timber: col(0x6e5638), timberDark: col(0x56432c), rail: col(0x6f787d),
    covered: col(0xa8483a), coveredTrim: col(0xd9d2c0), shingle: col(0x4b4541), gap: col(0x241c17),
    bascule: col(0x40606e), suspDeck: col(0x7a8a90), house: col(0xd8d3c4), glass: col(0x2c3a44), cable: col(0x8e989c), tower: col(0xa9a69e), warn: col(0xc23b2b),
  };
  // a sloping ribbon along frames: from (offset o0, height dz0) to (o1, dz1)
  function slope(geo, fr, o0, dz0, o1, dz1, k) {
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      geo.quad(w3(a.x + a.nx * o0, a.y + a.ny * o0, a.z + dz0), w3(b.x + b.nx * o0, b.y + b.ny * o0, b.z + dz0), w3(b.x + b.nx * o1, b.y + b.ny * o1, b.z + dz1), w3(a.x + a.nx * o1, a.y + a.ny * o1, a.z + dz1), k);
    }
  }
  // the frames of rf between s = a and s = b (with exact ends), or null when that is not in rf
  const framesBetween = (rf, a, b) => {
    a = Math.max(a, rf[0].s); b = Math.min(b, rf[rf.length - 1].s);
    if (b - a < 0.05) return null;
    return [frameAt(rf, a)].concat(rf.filter((f) => f.s > a && f.s < b), [frameAt(rf, b)]);
  };
  const fAt = (f, o, dz) => ({ x: f.x + f.nx * o, y: f.y + f.ny * o, z: f.z + dz });
  // a square bar between two map points {x, y, z}, r its half thickness
  function bar(geo, p, q, r, k) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dy);
    const u = h < 1e-3 * l ? [1, 0, 0] : [-dy / h, dx / h, 0];
    const t = [dx / l, dy / l, dz / l], v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [(u[0] * a + v[0] * b) * r, (u[1] * a + v[1] * b) * r, (u[2] * a + v[2] * b) * r]);
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4];
      geo.quad(w3(p.x + a[0], p.y + a[1], p.z + a[2]), w3(q.x + a[0], q.y + a[1], q.z + a[2]), w3(q.x + b[0], q.y + b[1], q.z + b[2]), w3(p.x + b[0], p.y + b[1], p.z + b[2]), k);
    }
  }
  // a bar following the frames at a sideways offset and height
  const barAlong = (geo, fr, o, dz, r, k) => { for (let i = 0; i < fr.length - 1; i++) bar(geo, fAt(fr[i], o, dz), fAt(fr[i + 1], o, dz), r, k); };
  // stations: n evenly spaced points strictly inside [s0, s1], about `every` apart
  const stations = (s0, s1, every) => { const n = Math.max(1, Math.round((s1 - s0) / every)), out = []; for (let k = 1; k < n; k++) out.push(s0 + ((s1 - s0) * k) / n); return out; };
  const groundBelow = (f, o) => Tn.heightAt(f.x + f.nx * (o || 0), f.y + f.ny * (o || 0));
  const angOf = (f) => Math.atan2(-f.ny, f.nx);
  // finer frames along a run, for curves (arches) and evenly spaced parts
  const fineFrames = (fr, step) => { const s0 = fr[0].s, s1 = fr[fr.length - 1].s, n = Math.max(1, Math.ceil((s1 - s0) / step)), out = []; for (let k = 0; k <= n; k++) out.push(frameAt(fr, s0 + ((s1 - s0) * k) / n)); return out; };
  function railing(geo, fr, half, kind) {
    const s0 = fr[0].s, s1 = fr[fr.length - 1].s;
    if (kind === 'none') return;
    if (kind === 'parapet' || kind === 'stone') {
      const stone = kind === 'stone', k = stone ? BCOL.stone : BCOL.concrete, ph = stone ? 1.0 : 0.95, pw = stone ? 0.45 : 0.3;
      for (const sg of [1, -1]) {
        side(geo, fr, sg * half, 0.05, ph, k);
        side(geo, fr, sg * (half - pw), 0.17, ph, k);
        if (stone) {
          // a coping a shade proud of the wall
          side(geo, fr, sg * (half + 0.06), ph, ph + 0.14, BCOL.stoneLight);
          side(geo, fr, sg * (half - pw - 0.06), ph, ph + 0.14, BCOL.stoneLight);
          strip(geo, fr, sg > 0 ? half - pw - 0.06 : -half - 0.06, sg > 0 ? half + 0.06 : -half + pw + 0.06, ph + 0.14, BCOL.stoneLight);
        } else strip(geo, fr, sg > 0 ? half - pw : -half, sg > 0 ? half : -half + pw, ph, shadeRgb(k, 1.08));
      }
      return;
    }
    const steel = kind === 'steel', k = steel ? BCOL.rail : BCOL.timber, every = steel ? 2 : 2.4, o = half - (steel ? 0.12 : 0.15);
    for (const sg of [1, -1]) {
      // a low kerb for the posts to stand on
      side(geo, fr, sg * half, 0.05, 0.25, BCOL.concrete);
      side(geo, fr, sg * (half - 0.3), 0.1, 0.25, BCOL.concrete);
      strip(geo, fr, sg > 0 ? half - 0.3 : -half, sg > 0 ? half : -half + 0.3, 0.25, BCOL.concrete);
      barAlong(geo, fr, sg * o, 1.08, steel ? 0.05 : 0.07, k);
      barAlong(geo, fr, sg * o, 0.62, steel ? 0.035 : 0.06, k);
      for (let s = s0; s <= s1 + 0.01; s += every) {
        const f = frameAt(fr, Math.min(s, s1));
        geo.box(f.x + f.nx * sg * o, f.z + 0.67, -(f.y + f.ny * sg * o), steel ? 0.05 : 0.08, 0.45, steel ? 0.05 : 0.08, angOf(f), k);
      }
    }
  }
  // An abutment under each end of a bridge: a wall from below ground up under the deck.
  function abutments(geo, fr, half, under, k, b) {
    for (const f of [b && b.openA ? null : fr[0], b && b.openB ? null : fr[fr.length - 1]]) {
      if (!f) continue;
      const g = Math.min(groundBelow(f, half), groundBelow(f, -half), groundBelow(f)) - 1, top = f.z - under;
      if (top - g < 0.3) continue;
      geo.box(f.x, (top + g) / 2, -f.y, half + 0.7, (top - g) / 2, 1.0, angOf(f), k);
    }
  }
  // One stretch of bridge (rf: its frames, with one frame of approach at each end), built in `b.style`.
  function bridgeRun(geo, rf, half, b) {
    const s0 = rf[0].s, s1 = rf[rf.length - 1].s, L = s1 - s0, style = b.style;
    const pierTop = (f, under) => f.z - under;
    if (style === 'arch') {
      // stone: spandrel walls down to round arches between stone piers, a lighter ring stone at each arch
      const n = Math.max(1, Math.round(L / 16)), ff = fineFrames(rf, 1), crownDepth = 0.9;
      for (let a = 0; a < n; a++) {
        const sa = s0 + (L * a) / n, sb = s0 + (L * (a + 1)) / n, Ls = sb - sa, sm = (sa + sb) / 2, fm = frameAt(rf, sm);
        const rise = U.clamp(fm.z - crownDepth - groundBelow(fm) - 0.6, 1.2, Ls * 0.45);
        const zA = (f) => { const u = (f.s - sm) / (Ls / 2); return f.z - crownDepth - rise * (1 - Math.sqrt(Math.max(0, 1 - u * u))); };
        const span = ff.filter((f) => f.s >= sa - 0.01 && f.s <= sb + 0.01);
        for (let i = 0; i < span.length - 1; i++) {
          const p = span[i], q = span[i + 1], zp = zA(p), zq = zA(q);
          for (const sg of [1, -1]) {
            const o = sg * half;
            geo.quad(w3(p.x + p.nx * o, p.y + p.ny * o, zp + 0.5), w3(q.x + q.nx * o, q.y + q.ny * o, zq + 0.5), w3(q.x + q.nx * o, q.y + q.ny * o, q.z + 0.05), w3(p.x + p.nx * o, p.y + p.ny * o, p.z + 0.05), BCOL.stone);
            const o2 = sg * (half + 0.04);
            geo.quad(w3(p.x + p.nx * o2, p.y + p.ny * o2, zp), w3(q.x + q.nx * o2, q.y + q.ny * o2, zq), w3(q.x + q.nx * o2, q.y + q.ny * o2, zq + 0.5), w3(p.x + p.nx * o2, p.y + p.ny * o2, zp + 0.5), BCOL.stoneLight);
            geo.quad(w3(p.x + p.nx * o, p.y + p.ny * o, zp), w3(q.x + q.nx * o, q.y + q.ny * o, zq), w3(q.x + q.nx * o2, q.y + q.ny * o2, zq), w3(p.x + p.nx * o2, p.y + p.ny * o2, zp), BCOL.stoneLight);
          }
          // the soffit, under the arch
          geo.quad(w3(p.x + p.nx * half, p.y + p.ny * half, zp), w3(q.x + q.nx * half, q.y + q.ny * half, zq), w3(q.x - q.nx * half, q.y - q.ny * half, zq), w3(p.x - p.nx * half, p.y - p.ny * half, zp), shadeRgb(BCOL.stone, 0.85));
        }
        if (a > 0) {
          const f = frameAt(rf, sa), g = groundBelow(f) - 0.8, top = f.z - crownDepth - rise + 0.3;
          if (top > g) geo.box(f.x, (top + g) / 2, -f.y, half + 0.35, (top - g) / 2, 1.1, angOf(f), BCOL.stone);
        }
      }
      abutments(geo, rf, half, 0.05, BCOL.stone, b);
    } else if (style === 'truss') {
      // steel through truss in 6 m panels on concrete piers; a pony truss (no top bracing) when short
      const thick = 0.8, pony = L < 40, H = pony ? 2.6 : 6, o = half + 0.35, k = BCOL.steel;
      side(geo, rf, half + 0.5, -thick, 0.05, k);
      side(geo, rf, -half - 0.5, -thick, 0.05, k);
      strip(geo, rf, -half - 0.5, half + 0.5, -thick, shadeRgb(k, 0.8));
      const spans = [s0].concat(stations(s0, s1, 60), [s1]);
      for (let a = 0; a < spans.length - 1; a++) {
        const sa = spans[a], sb = spans[a + 1], np = Math.max(2, Math.round((sb - sa) / 6)), P = [];
        for (let i = 0; i <= np; i++) P.push(frameAt(rf, sa + ((sb - sa) * i) / np));
        for (const sg of [1, -1]) {
          const lo = (f) => fAt(f, sg * o, 0), hi = (f) => fAt(f, sg * o, H);
          for (let i = 0; i < np; i++) {
            bar(geo, lo(P[i]), lo(P[i + 1]), 0.28, k); // bottom chord
            const openA = a === 0 && b.openA, openB = a === spans.length - 2 && b.openB;
            if ((i > 0 || openA) && (i < np - 1 || openB)) bar(geo, hi(P[i]), hi(P[i + 1]), 0.3, k); // top chord
            // diagonals lean towards mid-span (a Pratt truss); the end posts slope up from the bearings
            if (i === 0 && !openA) bar(geo, lo(P[0]), hi(P[1]), 0.3, k);
            else if (i === np - 1 && !openB) bar(geo, hi(P[i]), lo(P[i + 1]), 0.3, k);
            else if (i < np / 2) bar(geo, hi(P[i]), lo(P[i + 1]), 0.14, k);
            else bar(geo, lo(P[i]), hi(P[i + 1]), 0.14, k);
            if (i > 0 || openA) bar(geo, lo(P[i]), hi(P[i]), 0.16, k); // verticals
          }
        }
        if (!pony) for (let i = a === 0 && b.openA ? 0 : 1; i < np; i++) {
          bar(geo, fAt(P[i], o, H), fAt(P[i], -o, H), 0.12, k); // top struts
          if (i < np - 1 || (a === spans.length - 2 && b.openB)) { bar(geo, fAt(P[i], o, H), fAt(P[i + 1], -o, H), 0.07, k); bar(geo, fAt(P[i], -o, H), fAt(P[i + 1], o, H), 0.07, k); }
        }
        if (a > 0) {
          const f = frameAt(rf, sa), g = groundBelow(f) - 0.8, top = pierTop(f, thick);
          if (top - g > 0.5) {
            geo.box(f.x, (top + g) / 2, -f.y, half + 1.1, (top - g) / 2, 1.3, angOf(f), BCOL.concrete);
            geo.box(f.x, top - 0.25, -f.y, half + 1.4, 0.25, 1.6, angOf(f), shadeRgb(BCOL.concrete, 1.06));
          }
        }
      }
      abutments(geo, rf, half + 0.5, thick, BCOL.concrete, b);
    } else if (style === 'girder') {
      // an elevated steel line: deep plate girders with stiffeners on steel bents every 15 m
      const k = BCOL.el, depth = 1.8, gi = half - 0.35;
      strip(geo, rf, -half, half, -0.5, shadeRgb(k, 0.8));
      for (const sg of [1, -1]) {
        side(geo, rf, sg * (half + 0.05), -depth, 0.05, k);
        side(geo, rf, sg * gi, -depth, -0.5, k);
        strip(geo, rf, sg > 0 ? gi : -half - 0.05, sg > 0 ? half + 0.05 : -gi, -depth, shadeRgb(k, 0.85));
        for (let s = s0 + 1.25; s < s1; s += 2.5) {
          const f = frameAt(rf, s);
          geo.box(f.x + f.nx * sg * (half + 0.1), f.z - depth / 2 + 0.05, -(f.y + f.ny * sg * (half + 0.1)), 0.06, depth / 2 - 0.1, 0.08, angOf(f), shadeRgb(k, 1.1));
        }
      }
      for (const s of stations(s0, s1, 15)) {
        const f = frameAt(rf, s), capZ = f.z - depth - 0.5, ang = angOf(f);
        geo.box(f.x, capZ, -f.y, half + 0.5, 0.5, 0.45, ang, k);
        for (const sg of [1, -1]) {
          const x = f.x + f.nx * sg * (half - 0.2), y = f.y + f.ny * sg * (half - 0.2), g = Tn.heightAt(x, y) - 0.3, top = capZ - 0.5;
          if (top - g > 0.3) geo.box(x, (top + g) / 2, -y, 0.35, (top - g) / 2, 0.35, ang, k);
          if (top - g > 0.3) geo.box(x, g + 0.3, -y, 0.6, 0.3, 0.6, ang, BCOL.concrete); // footing
        }
      }
      abutments(geo, rf, half, depth, BCOL.concrete, b);
    } else if (style === 'jp-rc') {
      jpViaduct(geo, rf, half, b);
    } else if (style === 'covered') {
      // a covered bridge: a timber deck on stone abutments (and a stone pier about every 40 m),
      // closed in by board walls with an open strip under the eaves, under a shingled gable roof
      const under = 0.9, o = half + 0.3, H = 4.6, rise = Math.min(3.2, (o + 0.7) * 0.6), eave = o + 0.7, wk = BCOL.covered;
      strip(geo, rf, -o, o, -under, BCOL.timberDark);
      for (const sg of [1, -1]) {
        side(geo, rf, sg * o, -under, H - 1.1, wk);
        side(geo, rf, sg * (o + 0.02), H - 1.1, H - 0.55, BCOL.gap);
        side(geo, rf, sg * o, H - 0.55, H, wk);
        side(geo, rf, sg * (o + 0.05), -under, -under + 0.3, BCOL.coveredTrim); // a sill board
        for (let s = s0 + 0.6; s < s1; s += 1.2) { // battens over the board joints
          const f = frameAt(rf, s);
          geo.box(f.x + f.nx * sg * (o + 0.04), f.z + (H - 1.1 - under) / 2, -(f.y + f.ny * sg * (o + 0.04)), 0.06, (H - 1.1 + under) / 2, 0.05, angOf(f), shadeRgb(wk, 0.86));
        }
        slope(geo, rf, sg * eave, H - 0.15, 0, H + rise, BCOL.shingle);
        strip(geo, rf, sg > 0 ? o : -eave, sg > 0 ? eave : -o, H - 0.15, shadeRgb(BCOL.shingle, 0.7));
      }
      // gable portals at the true ends: the gable over the opening, a trim board along it
      for (const f of [b.openA ? null : rf[0], b.openB ? null : rf[rf.length - 1]]) {
        if (!f) continue;
        const P = (off, z) => w3(f.x + f.nx * off, f.y + f.ny * off, f.z + z);
        geo.tri(P(o, H), P(-o, H), P(0, H + rise - 0.2), wk);
        geo.quad(P(o, H - 0.5), P(-o, H - 0.5), P(-o, H), P(o, H), wk);
        for (const sg of [1, -1]) {
          geo.quad(P(sg * eave, H - 0.15), P(0, H + rise), P(0, H + rise + 0.25), P(sg * eave, H + 0.1), BCOL.coveredTrim);
          geo.box(f.x + f.nx * sg * o, f.z + (H - under) / 2, -(f.y + f.ny * sg * o), 0.18, (H + under) / 2, 0.18, angOf(f), BCOL.coveredTrim);
        }
      }
      for (const s of stations(s0, s1, 40)) {
        const f = frameAt(rf, s), g = groundBelow(f) - 0.8, top = f.z - under;
        if (top - g > 0.4) geo.box(f.x, (top + g) / 2, -f.y, o + 0.6, (top - g) / 2, 1.3, angOf(f), BCOL.stone);
      }
      abutments(geo, rf, o, under, BCOL.stone, b);
    } else if (style === 'bascule') {
      // a drawbridge: a steel double leaf over the opening in the middle of the whole bridge (no pier
      // in it), a big bascule pier with a counterweight each side, a control house by the first,
      // gate arms before the leaves; concrete beam approaches beyond
      const T = b.total || L, before = b.before || 0, loc = (u) => s0 + (u - before);
      const open = U.clamp(T * 0.35, 14, 45), sA = loc(T / 2 - open / 2), sB = loc(T / 2 + open / 2), sM = loc(T / 2);
      const k = BCOL.concrete, st = BCOL.bascule, slab = 0.6, depth = 1.8, pl = 9;
      const app = [framesBetween(rf, s0, sA - pl), framesBetween(rf, sB + pl, s1)].filter(Boolean);
      for (const fr2 of app) {
        for (const sg of [1, -1]) side(geo, fr2, sg * half, -slab, 0.05, k);
        strip(geo, fr2, -half, half, -slab, shadeRgb(k, 0.9));
        side(geo, fr2, half * 0.62, -depth, -slab, k);
        side(geo, fr2, -half * 0.62, -depth, -slab, k);
        strip(geo, fr2, -half * 0.62, half * 0.62, -depth, shadeRgb(k, 0.85));
      }
      for (const s of stations(s0, s1, 30)) {
        if (s > sA - pl - 6 && s < sB + pl + 6) continue;
        const f = frameAt(rf, s), capTop = f.z - depth, g = groundBelow(f) - 0.5;
        if (capTop - g > 0.5) geo.box(f.x, (capTop + g) / 2, -f.y, Math.max(0.8, half * 0.5), (capTop - g) / 2, 0.9, angOf(f), k);
      }
      // the leaves: plate girders each side with stiffeners, a steel grid deck, a seam at mid-span
      const leaf = framesBetween(rf, sA - pl, sB + pl);
      if (leaf) {
        for (const sg of [1, -1]) {
          side(geo, leaf, sg * (half + 0.1), -1.6, 0.9, st);
          strip(geo, leaf, sg > 0 ? half + 0.1 : -half - 0.4, sg > 0 ? half + 0.4 : -half - 0.1, 0.9, shadeRgb(st, 1.15));
          for (let s = Math.max(leaf[0].s, sA - pl) + 1.5; s < Math.min(leaf[leaf.length - 1].s, sB + pl); s += 3) {
            const f = frameAt(rf, s);
            geo.box(f.x + f.nx * sg * (half + 0.2), f.z - 0.35, -(f.y + f.ny * sg * (half + 0.2)), 0.07, 1.2, 0.1, angOf(f), shadeRgb(st, 1.2));
          }
        }
        strip(geo, leaf, -half - 0.1, half + 0.1, -1.6, shadeRgb(st, 0.75));
      }
      if (sM > s0 && sM < s1) {
        const f = frameAt(rf, sM);
        geo.box(f.x, f.z + 0.06, -f.y, half, 0.02, 0.12, angOf(f), BCOL.gap);
      }
      // the bascule piers, counterweights hanging under the land end of each leaf
      [[sA, -1], [sB, 1]].forEach(([sp, out], i) => {
        const sc = sp + (out * pl) / 2;
        if (sc < s0 - pl / 2 || sc > s1 + pl / 2) return;
        const f = frameAt(rf, U.clamp(sc, s0, s1)), g = groundBelow(f) - 1.5, top = f.z - depth - 0.2, ang = angOf(f);
        if (top - g > 0.4) geo.box(f.x, (top + g) / 2, -f.y, half + 2.2, (top - g) / 2, pl / 2, ang, k);
        geo.box(f.x, f.z - 1.3, -f.y, half - 0.3, 0.9, pl * 0.3, ang, shadeRgb(st, 0.8));
        for (const sg of [1, -1]) {
          // gate arm across the lane: a post and a red and white arm
          const fg = frameAt(rf, U.clamp(sc + out * (pl / 2 + 3), s0, s1)), ox = fg.nx * sg * (half - 0.2), oy = fg.ny * sg * (half - 0.2);
          geo.box(fg.x + ox, fg.z + 0.6, -(fg.y + oy), 0.25, 0.6, 0.25, angOf(fg), BCOL.house);
          for (let q = 0; q < 4; q++) {
            const a = (q + 0.5) / 4 * half * 0.9;
            geo.box(fg.x + fg.nx * sg * (half - 0.2 - a), fg.z + 1.05, -(fg.y + fg.ny * sg * (half - 0.2 - a)), half * 0.11, 0.06, 0.06, angOf(fg), q % 2 ? BCOL.house : BCOL.warn);
          }
        }
        if (i !== 0) return;
        // control house on a ledge of the pier, beside the road
        const ox = f.nx * (half + 2.4), oy = f.ny * (half + 2.4), hx = f.x + ox, hy = f.y + oy;
        geo.box(hx, f.z - 0.3, -hy, 2.2, 0.3, 2.4, ang, k);
        geo.box(hx, f.z + 1.5, -hy, 1.8, 1.5, 2.0, ang, BCOL.house);
        geo.box(hx, f.z + 1.9, -hy, 1.84, 0.6, 2.04, ang, BCOL.glass);
        geo.box(hx, f.z + 3.15, -hy, 2.1, 0.15, 2.3, ang, BCOL.shingle);
        geo.box(hx, f.z + 3.5, -hy, 1.4, 0.25, 1.6, ang, BCOL.shingle);
      });
    } else if (style === 'suspension') {
      // two towers a fifth of the way in, main cables from the anchorages over the towers, hangers
      // down to a steel stiffening girder; laid out over the whole bridge (symmetric, so a reversed
      // neighbouring segment agrees)
      const T = b.total || L, before = b.before || 0, loc = (u) => s0 + (u - before), uOf = (s) => before + (s - s0);
      const uT = T * 0.2, main = T - 2 * uT, H = U.clamp(main / 7, 16, 120), low = 2.4, co = half + 1.0, st = BCOL.suspDeck;
      const cz = (u) => {
        const v = Math.min(u, T - u);
        if (v <= uT) return 1 + (H - 1) * Math.pow(Math.max(0, v) / (uT || 1), 1.6);
        const w = (u - T / 2) / (main / 2);
        return low + (H - low) * w * w;
      };
      for (const sg of [1, -1]) {
        side(geo, rf, sg * (half + 0.4), -2.4, 0.1, st);
        side(geo, rf, sg * (half + 0.2), -2.4, -0.6, shadeRgb(st, 0.85));
      }
      strip(geo, rf, -half - 0.4, half + 0.4, -2.4, shadeRgb(st, 0.75));
      strip(geo, rf, -half, half, -0.6, shadeRgb(st, 0.8));
      // main cables
      const steps = Math.max(2, Math.ceil(L / 2)), pts = [];
      for (let i = 0; i <= steps; i++) { const f = frameAt(rf, s0 + (L * i) / steps); pts.push([f, cz(uOf(f.s))]); }
      for (const sg of [1, -1]) for (let i = 0; i < steps; i++) {
        const [fa, za] = pts[i], [fb, zb] = pts[i + 1];
        bar(geo, fAt(fa, sg * co, za), fAt(fb, sg * co, zb), 0.32, BCOL.cable);
      }
      // hangers every 8 m from mid-span outwards (so both ends agree), not at the towers
      const m = T / 2;
      for (let n = -Math.floor(m / 8); n <= Math.floor(m / 8); n++) {
        const u = m + n * 8, s = loc(u);
        if (s < s0 || s > s1 || Math.abs(u - uT) < 2.5 || Math.abs(u - (T - uT)) < 2.5 || u < 3 || u > T - 3) continue;
        const f = frameAt(rf, s), z = cz(u);
        for (const sg of [1, -1]) bar(geo, fAt(f, sg * co, 0.1), fAt(f, sg * co, z), 0.05, BCOL.cable);
      }
      // the towers: two legs on a caisson, a strut under the deck, one at the top, one between when tall
      for (const u of [uT, T - uT]) {
        const s = loc(u);
        if (s < s0 || s > s1) continue;
        const f = frameAt(rf, s), ang = angOf(f), top = f.z + H + 1.2;
        let gLow = Infinity;
        for (const sg of [1, -1]) {
          const x = f.x + f.nx * sg * co, y = f.y + f.ny * sg * co, g = Tn.heightAt(x, y) - 1;
          gLow = Math.min(gLow, g);
          geo.box(x, (top + g) / 2, -y, 0.8, (top - g) / 2, 1.1, ang, BCOL.tower);
          geo.box(x, top + 0.4, -y, 1.0, 0.4, 1.3, ang, BCOL.cable); // saddle
        }
        geo.box(f.x, gLow + 1, -f.y, co + 2, 2, 3, ang, BCOL.concrete);
        geo.box(f.x, f.z - 3.2, -f.y, co, 0.7, 0.9, ang, BCOL.tower);
        geo.box(f.x, top - 1.2, -f.y, co, 1.0, 0.9, ang, BCOL.tower);
        if (H > 30) geo.box(f.x, f.z + H * 0.55, -f.y, co, 0.8, 0.9, ang, BCOL.tower);
      }
      // anchorages at the true ends: concrete blocks the cables run into
      for (const f of [b.openA ? null : rf[0], b.openB ? null : rf[rf.length - 1]]) {
        if (!f) continue;
        const g = Math.min(groundBelow(f, co), groundBelow(f, -co)) - 1;
        for (const sg of [1, -1]) geo.box(f.x + f.nx * sg * co, (f.z + 2.2 + g) / 2, -(f.y + f.ny * sg * co), 2.2, (f.z + 2.2 - g) / 2, 3.5, angOf(f), BCOL.concrete);
      }
    } else if (style === 'trestle') {
      // timber: stringers under a plank deck on bents of posts every 5 m, X-braced when tall
      const k = BCOL.timber, under = 0.8;
      for (const sg of [1, -1]) side(geo, rf, sg * half, -under, 0.05, BCOL.timberDark);
      strip(geo, rf, -half, half, -under, BCOL.timberDark);
      for (const s of stations(s0, s1, 5)) {
        const f = frameAt(rf, s), cap = f.z - under - 0.2, ang = angOf(f);
        geo.box(f.x, cap, -f.y, half + 0.4, 0.2, 0.25, ang, k);
        const posts = 4, foot = [];
        for (let i = 0; i < posts; i++) {
          const oTop = -half + 0.3 + ((2 * half - 0.6) * i) / (posts - 1);
          const g0 = groundBelow(f, oTop), hgt = cap - g0, oFoot = oTop + (i === 0 ? -1 : i === posts - 1 ? 1 : 0) * 0.12 * Math.max(0, hgt);
          const g = groundBelow(f, oFoot) - 0.3;
          if (cap - 0.2 - g < 0.3) { foot.push(null); continue; }
          bar(geo, fAt(f, oFoot, g - f.z), fAt(f, oTop, cap - 0.2 - f.z), 0.13, k);
          foot.push({ o: oFoot, z: g, top: oTop });
        }
        const L0 = foot[0], L1 = foot[posts - 1];
        if (L0 && L1 && cap - Math.max(L0.z, L1.z) > 3) {
          const mid = (cap - 0.4 + Math.max(L0.z, L1.z) + 0.5) / 2;
          bar(geo, fAt(f, L0.top, cap - 0.4 - f.z), fAt(f, L1.o, Math.max(L0.z, L1.z) + 0.5 - f.z), 0.07, k);
          bar(geo, fAt(f, L1.top, cap - 0.4 - f.z), fAt(f, L0.o, Math.max(L0.z, L1.z) + 0.5 - f.z), 0.07, k);
          bar(geo, fAt(f, -half - 0.2, mid - f.z), fAt(f, half + 0.2, mid - f.z), 0.08, k);
        }
      }
      abutments(geo, rf, half, under, BCOL.timberDark, b);
    } else if (style === 'causeway') {
      // a Gulf causeway: a long low trestle of precast concrete, a flat slab on two beams on pile
      // bents every 25 m (three square piles driven into the bed, a cap beam across)
      const k = BCOL.concrete, slab = 0.45, depth = 1.3, bw = half * 0.55;
      for (const sg of [1, -1]) side(geo, rf, sg * half, -slab, 0.05, k);
      strip(geo, rf, -half, half, -slab, shadeRgb(k, 0.9));
      for (const sg of [1, -1]) {
        side(geo, rf, sg * bw + 0.35, -depth, -slab, shadeRgb(k, 0.92));
        side(geo, rf, sg * bw - 0.35, -depth, -slab, shadeRgb(k, 0.92));
        strip(geo, rf, sg * bw - 0.35, sg * bw + 0.35, -depth, shadeRgb(k, 0.85));
      }
      for (const s of stations(s0, s1, 25)) {
        const f = frameAt(rf, s), cap = f.z - depth - 0.35, ang = angOf(f);
        geo.box(f.x, cap, -f.y, half + 0.3, 0.35, 0.6, ang, k);
        for (const o of [-half * 0.7, 0, half * 0.7]) {
          const p = fAt(f, o, 0), g = groundBelow(f, o) - 1.5;
          if (cap - 0.35 > g) geo.box(p.x, (cap - 0.35 + g) / 2, -p.y, 0.3, (cap - 0.35 - g) / 2, 0.3, ang, shadeRgb(k, 0.95));
        }
        V3.causewayBents = (V3.causewayBents || 0) + 1;
      }
      abutments(geo, rf, half, depth, k, b);
    } else {
      // concrete beam: a slab on a box girder, hammerhead piers about every 32 m
      const k = BCOL.concrete, slab = 0.6, depth = 2.0, gw = half * 0.62;
      side(geo, rf, half, -slab, 0.05, k);
      side(geo, rf, -half, -slab, 0.05, k);
      strip(geo, rf, -half, half, -slab, shadeRgb(k, 0.9));
      side(geo, rf, gw, -depth, -slab, k);
      side(geo, rf, -gw, -depth, -slab, k);
      strip(geo, rf, -gw, gw, -depth, shadeRgb(k, 0.85));
      for (const s of stations(s0, s1, 32)) {
        const f = frameAt(rf, s), capTop = f.z - depth, g = groundBelow(f) - 0.5, ang = angOf(f);
        if (capTop - g < 0.5) continue;
        const capH = Math.min(1.2, (capTop - g) / 2);
        geo.box(f.x, capTop - capH / 2, -f.y, half * 0.8, capH / 2, 0.9, ang, k);
        if (capTop - capH > g) geo.box(f.x, (capTop - capH + g) / 2, -f.y, Math.max(0.7, half * 0.28), (capTop - capH - g) / 2, 0.8, ang, k);
      }
      abutments(geo, rf, half, depth, k, b);
    }
    railing(geo, rf, half, b.railing);
  }
  // ---- the Japanese concrete viaduct (TOKYO_PACKS_PLAN.md phase 3b) --------------------------
  // A rigid frame: a deck slab on deep edge beams, a cross beam over each pair of square columns
  // about every 10 m (none stood on a road, track or water below: the deck spans over them), a
  // drainpipe down every other column. Where an elevated line in a pack with this viaduct
  // (biome.transit.viaduct) runs over open, level ground with 3-10 m under the beams, its bays are
  // closed in as shops, gadoshita: an izakaya with a noren and lanterns, a glass-fronted shop, a
  // shuttered unit, every so often a bay left open as a passage; a sign band over each front.
  const VIA = { k: col(0xb3b0a6), soffit: col(0x8e8b83), pipe: col(0x5a5e62), wall: col(0xc9c1ae), glass: col(0x2c3640), wood: col(0x7a5a3a), shutter: col(0xa3a7a9), rib: col(0x7f8486), noren: col(0x23345a), lantern: col(0xd6402e), frame: col(0x3a3d42) };
  const gadoshita = new Map(); // seg id -> its bays closed in (V3.gadoshita: tests)
  const viaCity = new Map(); // seg id -> its close-level pieces (gadoshita lanterns: js/close-city.js)
  V3.gadoshita = () => [...gadoshita.entries()].filter(([id]) => D.get('rail.segments', id)).flatMap(([, v]) => v);
  const alongPoly = (poly, n) => { let s = 0; for (let i = 0; i < n.i; i++) s += Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]); return s + n.f * Math.hypot(poly[n.i + 1][0] - poly[n.i][0], poly[n.i + 1][1] - poly[n.i][1]); };
  function viaBlocked(x, y, pad, b) {
    for (const s of D.list(R.SEGS)) {
      const g = R.geo(s), half = R.dims(s).total / 2 + pad;
      if (!g || g.bbox[0] > x + half || g.bbox[2] < x - half || g.bbox[1] > y + half || g.bbox[3] < y - half) continue;
      if (G.nearestOnPoly(g.poly, x, y).d < half) return 'road';
    }
    for (const s of D.list('rail.segments')) {
      if (b.seg && s.id === b.seg.id) continue;
      const g = Rail.geo(s);
      if (!g || g.bbox[0] > x + 6 || g.bbox[2] < x - 6 || g.bbox[1] > y + 6 || g.bbox[3] < y - 6) continue;
      const n = G.nearestOnPoly(g.poly, x, y);
      if (n.d < Rail.bedHalf(s) + pad && Rail.gradeAt(s, alongPoly(g.poly, n)) !== 'elevated') return 'rail';
    }
    if (B.wetAt && B.wetAt(x, y)) return 'water';
    return '';
  }
  function jpViaduct(geo, rf, half, b) {
    const s0 = rf[0].s, s1 = rf[rf.length - 1].s, k = VIA.k, slab = 0.6, depth = 1.4, co = half - 0.7, cw = 0.42;
    side(geo, rf, half, -depth, 0.05, k);
    side(geo, rf, -half, -depth, 0.05, k);
    for (const sg of [1, -1]) side(geo, rf, sg * (half - 0.55), -depth, -slab, k);
    strip(geo, rf, -half + 0.55, half - 0.55, -slab, VIA.soffit);
    strip(geo, rf, half - 0.55, half, -depth, VIA.soffit);
    strip(geo, rf, -half, -half + 0.55, -depth, VIA.soffit);
    // the columns, about every 10 m, moved off or left out where they would stand on something
    const cols = [];
    for (const s of stations(s0, s1, 10)) {
      let at = null;
      for (const ds of [0, 1.5, -1.5, 3, -3]) {
        const f = frameAt(rf, U.clamp(s + ds, s0 + 1, s1 - 1));
        if ([1, -1].every((sg) => !viaBlocked(f.x + f.nx * sg * co, f.y + f.ny * sg * co, 0.8, b))) { at = f; break; }
      }
      if (at && (!cols.length || at.s - cols[cols.length - 1].s > 5)) cols.push(at);
    }
    cols.forEach((f, ci) => {
      const ang = angOf(f), capTop = f.z - slab, capBot = f.z - depth;
      geo.box(f.x, (capTop + capBot) / 2, -f.y, half - 0.02, (capTop - capBot) / 2, 0.45, ang, k); // the cross beam
      for (const sg of [1, -1]) {
        const x = f.x + f.nx * sg * co, y = f.y + f.ny * sg * co, g = Tn.heightAt(x, y) - 0.3;
        if (capBot - g < 0.4) continue;
        geo.box(x, (capBot + g) / 2, -y, cw, (capBot - g) / 2, cw, ang, k);
        if (b.seg) {
          if (!viaCity.has(b.seg.id)) viaCity.set(b.seg.id, []);
          viaCity.get(b.seg.id).push({ k: 'via-col', x, y, g, top: capBot, n: [f.nx * sg, f.ny * sg], w: cw, pipe: ci % 2 === 0, no: ci + 1 }); // (its chamfers, plate and pipe clamps close up)
        }
        if (ci % 2 === 0) geo.box(f.x + f.nx * sg * (co + cw + 0.07), (capBot + g) / 2, -(f.y + f.ny * sg * (co + cw + 0.07)), 0.07, (capBot - g) / 2, 0.07, ang, VIA.pipe);
      }
    });
    abutments(geo, rf, half, depth, k, b);
    // gadoshita: the bays between columns, closed in as shops
    const tr = b.rail && Rail.transitAt ? Rail.transitAt(frameAt(rf, (s0 + s1) / 2).x, frameAt(rf, (s0 + s1) / 2).y) : {};
    if (!b.rail || !b.seg || tr.viaduct !== 'jp-rc') return;
    const bays = [];
    for (let i = 0; i < cols.length - 1; i++) {
      const fa = cols[i], fb = cols[i + 1];
      if (fb.s - fa.s > 14) { bays.push(null); continue; } // (a long span over something)
      const fm = frameAt(rf, (fa.s + fb.s) / 2), soff = Math.min(fa.z, fb.z) - depth;
      const gs = [fa, fm, fb].flatMap((f) => [1, -1].map((sg) => Tn.heightAt(f.x + f.nx * sg * co, f.y + f.ny * sg * co)));
      const g = Math.max(...gs), H = soff - g;
      const pts = [fm].flatMap((f) => [0, 1, -1].map((sg) => [f.x + f.nx * sg * (half - 0.4), f.y + f.ny * sg * (half - 0.4)]));
      const ok = H >= 3 && H <= 10 && g - Math.min(...gs) < 0.8 && pts.every((p) => !viaBlocked(p[0], p[1], 1.0, b));
      if (!ok) { bays.push(null); continue; }
      const rng = B.rng((b.seg ? b.seg.id : 'v') + ':' + Math.round(fa.s), 'gadoshita'), u = rng();
      bays.push({ fa, fb, g, soff, kind: u < 0.16 ? 'open' : u < 0.48 ? 'izakaya' : u < 0.78 ? 'shop' : 'shutter', rng });
    }
    const filled = (bay) => bay && bay.kind !== 'open';
    bays.forEach((bay, i) => {
      if (!filled(bay)) return;
      const { fa, fb, g, soff, kind, rng } = bay, fo = half - 0.45, pick = () => col(JSIGN[Math.floor(rng() * JSIGN.length)]);
      const u0 = fa.s + cw + 0.02, u1 = fb.s - cw - 0.02, um = (u0 + u1) / 2, hl = (u1 - u0) / 2, fm = frameAt(rf, um), ang = angOf(fm);
      const P = (sg, o) => [fm.x + fm.nx * sg * o, fm.y + fm.ny * sg * o];
      const zf = g + 2.6, zb = Math.min(soff, g + 3.3);
      const signs = [];
      for (const sg of [1, -1]) {
        let c = P(sg, fo);
        if (soff > zb + 0.05) geo.box(c[0], (zb + soff) / 2, -c[1], 0.08, (soff - zb) / 2, hl, ang, VIA.wall); // wall up to the beams
        c = P(sg, fo + 0.06);
        const sk = pick();
        geo.box(c[0], (zf + zb) / 2, -c[1], 0.08, (zb - zf) / 2, hl, ang, sk); // the sign band
        signs.push(sk);
        c = P(sg, fo + 0.2);
        geo.box(c[0], zf - 0.05, -c[1], 0.12, 0.05, hl + 0.02, ang, VIA.frame); // the head of the front
        if (kind === 'shutter') {
          c = P(sg, fo);
          geo.box(c[0], (g + zf) / 2, -c[1], 0.06, (zf - g) / 2, hl, ang, VIA.shutter);
          for (let z = g + 0.35; z < zf - 0.1; z += 0.45) { c = P(sg, fo + 0.07); geo.box(c[0], z, -c[1], 0.02, 0.025, hl, ang, VIA.rib); }
        } else {
          c = P(sg, fo - 0.25);
          geo.box(c[0], (g + zf) / 2, -c[1], 0.05, (zf - g) / 2, hl, ang, kind === 'izakaya' ? VIA.wood : VIA.glass);
          for (const e of [-1, 1]) { const q = frameAt(rf, um + e * (hl - 0.05)), qc = [q.x + q.nx * sg * (fo - 0.1), q.y + q.ny * sg * (fo - 0.1)]; geo.box(qc[0], (g + zf) / 2, -qc[1], 0.15, (zf - g) / 2, 0.05, ang, VIA.frame); }
          if (kind === 'izakaya') {
            // the noren over the door, a red lantern beside it
            const du = um + (rng() - 0.5) * Math.max(0, hl * 2 - 2.4), q = frameAt(rf, du), nc = [q.x + q.nx * sg * (fo - 0.1), q.y + q.ny * sg * (fo - 0.1)];
            geo.box(nc[0], zf - 0.45, -nc[1], 0.02, 0.4, 0.65, ang, VIA.noren);
            const lq = frameAt(rf, du + 1.0), lc = [lq.x + lq.nx * sg * (fo + 0.12), lq.y + lq.ny * sg * (fo + 0.12)];
            geo.box(lc[0], zf - 0.4, -lc[1], 0.17, 0.26, 0.17, ang, VIA.lantern);
            if (!viaCity.has(b.seg.id)) viaCity.set(b.seg.id, []);
            viaCity.get(b.seg.id).push({ k: 'chochin', x: lc[0], y: lc[1], z: zf - 0.4, n: [lq.nx * sg, lq.ny * sg] }); // (its ribs and caps close up)
          }
        }
      }
      // an end wall across, against a bay left open (or the end of the run)
      for (const [e, fr2] of [[-1, fa], [1, fb]]) {
        if (filled(bays[i + e])) continue;
        const q = frameAt(rf, e < 0 ? u0 - 0.04 : u1 + 0.04);
        geo.box(q.x, (g + soff) / 2, -q.y, fo, (soff - g) / 2, 0.06, angOf(q), VIA.wall);
      }
      if (!gadoshita.has(b.seg.id)) gadoshita.set(b.seg.id, []);
      gadoshita.get(b.seg.id).push({ kind, a: [fa.x, fa.y], b: [fb.x, fb.y], g, soff, half: fo + 0.2, signs: signs.length });
    });
  }
  // Every bridge stretch of one road segment, each in its own style.
  function bridges(geo, fr, half, seg, graph) {
    if (graph === Rail) gadoshita.delete(seg.id), viaCity.delete(seg.id);
    for (let i = 0; i < fr.length; i++) {
      if (!fr[i].bridge) continue;
      let j = i;
      while (j + 1 < fr.length && fr[j + 1].bridge) j++;
      const rf = fr.slice(Math.max(0, i - 1), Math.min(fr.length, j + 2));
      if (rf.length >= 2) {
        const m = rf[rf.length >> 1];
        const b = Object.assign({}, MB.levels ? MB.levels.bridgeOf(seg, { s0: rf[0].s, s1: rf[rf.length - 1].s, mid: [m.x, m.y] }, graph) : { style: 'beam', railing: 'parapet' });
        // an end that is the segment's own end, still on the bridge, carries on into the next segment
        b.openA = i === 0 && fr[0].bridge;
        b.openB = j === fr.length - 1 && fr[j].bridge;
        b.seg = seg; b.rail = graph === Rail;
        // where this stretch lies in the whole bridge (towers, a drawbridge's opening)
        if (MB.levels && MB.levels.HAND_STYLES && MB.levels.HAND_STYLES.has(b.style)) Object.assign(b, MB.levels.bridgeExtent(seg, { s0: rf[0].s, s1: rf[rf.length - 1].s }, graph));
        bridgeRun(geo, rf, half, b);
      }
      i = j;
    }
  }
  // A sunk road (levels.js): retaining walls each side of an open cut, from the road up past the
  // ground beside it, with a coping; and a portal face where it goes into a tunnel.
  function cutWalls(geo, fr, half, k) {
    const o = half + 0.25, cap = shadeRgb(k, 1.08);
    const top = (f, sg) => Math.max(f.z + 1, Tn.heightAt(f.x + f.nx * sg * (o + 1), f.y + f.ny * sg * (o + 1)) + 0.35);
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if (!(a.cut || b.cut) || a.tunnel || b.tunnel) continue;
      for (const sg of [1, -1]) {
        const P = (f, off, z) => w3(f.x + f.nx * off, f.y + f.ny * off, z);
        const ta = top(a, sg), tb = top(b, sg);
        geo.quad(P(a, sg * o, a.z - 0.2), P(b, sg * o, b.z - 0.2), P(b, sg * o, tb), P(a, sg * o, ta), k);
        geo.quad(P(a, sg * (o + 0.4), ta), P(b, sg * (o + 0.4), tb), P(b, sg * (o + 0.4), tb - 1.5), P(a, sg * (o + 0.4), ta - 1.5), k);
        geo.quad(P(a, sg * o, ta), P(b, sg * o, tb), P(b, sg * (o + 0.4), tb), P(a, sg * (o + 0.4), ta), cap);
      }
    }
    // portals: where the road passes from open air into a tunnel
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if (!!a.tunnel === !!b.tunnel) continue;
      const f = a.tunnel ? b : a; // the last frame in the open
      const clear = 5.6, ground = Tn.heightAt(f.x, f.y), H = Math.max(clear + 1.4, ground - f.z + 0.8), ang = Math.atan2(-f.ny, f.nx);
      const pw = 1.2, W = half + 0.25;
      for (const sg of [1, -1]) geo.box(f.x + f.nx * sg * (W + pw / 2), f.z - 0.5 + (H + 0.5) / 2, -(f.y + f.ny * sg * (W + pw / 2)), pw / 2, (H + 0.5) / 2, 0.7, ang, k);
      geo.box(f.x, f.z + (clear + H) / 2, -f.y, W + pw, (H - clear) / 2, 0.7, ang, k);
      geo.box(f.x, f.z + H + 0.15, -f.y, W + pw + 0.2, 0.15, 0.9, ang, cap);
    }
  }
  // Inside a tunnel: tiled walls with a darker dado, a low concrete vault,
  // the road's own sidewalks for walkways, and a double row of lamps (into `lamps`, drawn unlit so they glow).
  const TUBE = { clear: 5.6, vault: 0.85, tile: col(0xd8d4c8), dado: col(0x8f8e88), roof: col(0x9a9ca0), lamp: col(0xfff1c8) };
  // tunnel road samples {x, y, z, r}: the camera may go in there (applyCamera)
  let tunnelPts = [], railTunnelPts = [];
  const tunnelFloor = (x, y, eyeZ) => {
    for (const p of tunnelPts.concat(railTunnelPts)) if (Math.abs(p.x - x) < p.r && Math.abs(p.y - y) < p.r && Math.hypot(p.x - x, p.y - y) < p.r && eyeZ > p.z - 1 && eyeZ < p.z + TUBE.clear + 0.5) return p.z;
    return null;
  };
  function tunnelTube(geo, lamps, fr, half, pts) {
    const W = half + 0.25, H = TUBE.clear, V = H + TUBE.vault;
    for (const f of fr) if (f.tunnel) (pts || tunnelPts).push({ x: f.x, y: f.y, z: f.z, r: Math.max(W, 4) });
    const inT = (a, b) => a.tunnel || b.tunnel;
    for (const sg of [1, -1]) {
      side(geo, fr, sg * W, -0.2, 1.2, TUBE.dado, inT);
      side(geo, fr, sg * W, 1.2, H, TUBE.tile, inT);
    }
    // the vault: wall tops up to a flat crown
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if (!inT(a, b)) continue;
      const P = (f, o, z) => w3(f.x + f.nx * o, f.y + f.ny * o, f.z + z);
      const c = W * 0.55;
      geo.quad(P(a, W, H), P(b, W, H), P(b, c, V), P(a, c, V), TUBE.roof);
      geo.quad(P(a, c, V), P(b, c, V), P(b, -c, V), P(a, -c, V), TUBE.roof);
      geo.quad(P(a, -c, V), P(b, -c, V), P(b, -W, H), P(a, -W, H), TUBE.roof);
    }
    // lamps: 1.5 m fittings every 6 m, two rows under the crown
    const len = fr[fr.length - 1].s;
    for (let s0 = 3; s0 < len - 1; s0 += 6) {
      const f0 = frameAt(fr, s0), f1 = frameAt(fr, Math.min(len, s0 + 1.5));
      if (!f0.tunnel || !f1.tunnel) continue;
      for (const o of [W * 0.3, -W * 0.3]) {
        const P = (f, d, z) => w3(f.x + f.nx * (o + d), f.y + f.ny * (o + d), f.z + z);
        lamps.quad(P(f0, -0.18, V - 0.06), P(f1, -0.18, V - 0.06), P(f1, 0.18, V - 0.06), P(f0, 0.18, V - 0.06), TUBE.lamp);
      }
    }
  }
  // Where a road simply carries on into one other segment, both ends share one cross-section
  // line, so roadway and sidewalks meet at a bend without a wedge-shaped gap or overlap.
  function joinEnds(fr, seg) {
    for (const [nodeId, i] of [[seg.from, 0], [seg.to, fr.length - 1]]) {
      const at = R.segsAt(nodeId);
      if (at.length !== 2) continue;
      const other = at.find((s) => s.id !== seg.id);
      if (!other) continue;
      const op = R.geo(other).poly, f = fr[i];
      const q = other.from === nodeId ? [op[0], op[1]] : [op[op.length - 1], op[op.length - 2]];
      let ax = q[1][0] - q[0][0], ay = q[1][1] - q[0][1];
      const al = Math.hypot(ax, ay);
      if (al < 1e-6) continue;
      ax /= al; ay /= al;
      // this segment's direction of travel at the end, from the same fine outline the other
      // segment is measured on, so both sides work out the very same line
      const mp = R.geo(seg).poly, m0 = i ? mp[mp.length - 2] : mp[0], m1 = i ? mp[mp.length - 1] : mp[1];
      let tx = m1[0] - m0[0], ty = m1[1] - m0[1];
      const tl = Math.hypot(tx, ty);
      if (tl < 1e-6) continue;
      tx /= tl; ty /= tl;
      let ux = i ? tx + ax : tx - ax, uy = i ? ty + ay : ty - ay;
      const ul = Math.hypot(ux, uy);
      if (ul < 0.6) continue; // a hairpin: leave both ends square
      ux /= ul; uy /= ul;
      const k = 1 / Math.max(0.5, ux * tx + uy * ty);
      f.nx = -uy * k;
      f.ny = ux * k;
    }
  }
  // Frames with extra ones every `step` metres within `near` metres of either end.
  function dense(fr, step, near) {
    const out = [], len = fr[fr.length - 1].s;
    for (let i = 0; i < fr.length; i++) {
      out.push(fr[i]);
      if (i === fr.length - 1) break;
      const a = fr[i], b = fr[i + 1];
      if (a.s > near && len - b.s > near) continue;
      const k = Math.ceil((b.s - a.s) / step);
      for (let j = 1; j < k; j++) out.push(mix(a, b, j / k));
    }
    return out;
  }
  const mix = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, s: a.s + (b.s - a.s) * u, bridge: a.bridge, causeway: a.causeway, cut: a.cut, tunnel: u < 0.5 ? a.tunnel : b.tunnel, dr: (a.dr || 0) + ((b.dr || 0) - (a.dr || 0)) * u, dt: (a.dt || 0) + ((b.dt || 0) - (a.dt || 0)) * u, nx: a.nx + (b.nx - a.nx) * u, ny: a.ny + (b.ny - a.ny) * u });
  function frameAt(fr, s) {
    let i = 0;
    while (i < fr.length - 2 && fr[i + 1].s < s) i++;
    const a = fr[i], b = fr[i + 1], f = mix(a, b, Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))));
    const l = Math.hypot(f.nx, f.ny) || 1;
    f.nx /= l; f.ny /= l;
    return f;
  }
  // each road's pieces as last built: id -> {sig, fr, pts, geo, tube, lamp} (see rebuildRoads);
  // let go of when what they stand on may have changed in a way their signature does not see
  // (the ground under a bridge or causeway, the sea, the regional pack's walls, road types)
  let roadKeep = new Map();
  const roadTiles = new Map(); // tile key -> {sig, mesh}: the paved roads drawn, a mesh a tile
  let roadExtras = []; // the tunnel tubes and lamps, built whole every time
  const forgetRoads = () => {
    roadKeep = new Map();
    for (const t of roadTiles.values()) t.sig = null; // (built again next time; kept on show until then)
  };
  // A Geo's triangles by the 256 m tile their middle is in (as tileMeshes): {uid, tris, tiles: key -> {pos, col}}
  let splitUid = 0;
  function splitTiles(geo) {
    const arr = geo.pos, cols = geo.col, n = arr.length / 9, keyOf = new Array(n), count = new Map();
    for (let t = 0; t < n; t++) {
      const o = t * 9, k = Math.floor((arr[o] + arr[o + 3] + arr[o + 6]) / 3 / CHUNK) + ',' + Math.floor(-(arr[o + 2] + arr[o + 5] + arr[o + 8]) / 3 / CHUNK);
      keyOf[t] = k;
      count.set(k, (count.get(k) || 0) + 1);
    }
    const tiles = new Map(), at = new Map();
    for (const [k, c] of count) tiles.set(k, { pos: new Float32Array(c * 9), col: new Float32Array(c * 9) }), at.set(k, 0);
    for (let t = 0; t < n; t++) {
      const k = keyOf[t], ch = tiles.get(k), o = at.get(k);
      for (let i = 0; i < 9; i++) (ch.pos[o + i] = arr[t * 9 + i]), (ch.col[o + i] = cols[t * 9 + i]);
      at.set(k, o + 9);
    }
    return { uid: ++splitUid, tris: n, tiles };
  }
  const chunkHash = (ch) => {
    let h = ch.pos.length;
    for (let i = 0; i < ch.pos.length; i++) h = (Math.imul(h, 31) + Math.round(ch.pos[i] * 1000) + Math.round(ch.col[i] * 255) * 7) | 0;
    return h;
  };
  // (tests) the road meshes as built edit by edit against built from scratch: a hash of each
  V3.roadCheck = () => {
    const hash = () => {
      const each = [];
      let n = 0;
      groups.roads.traverse((m) => {
        const pa = m.geometry && m.geometry.getAttribute('position'), ca = m.geometry && m.geometry.getAttribute('color');
        if (!pa) return;
        each.push((m.userData.tile || '-') + ':' + chunkHash({ pos: pa.array, col: ca ? ca.array : pa.array }));
        n += pa.count;
      });
      return n + ':' + each.sort().join(' ');
    };
    const kept = hash();
    forgetRoads();
    for (const [k, t] of roadTiles) groups.roads.remove(t.mesh), t.mesh.geometry.dispose(), roadTiles.delete(k);
    rebuildRoads();
    return { kept, fresh: hash() };
  };
  function rebuildRoads() {
    for (const m of roadExtras) groups.roads.remove(m), m.geometry.dispose();
    roadExtras = [];
    const geo = new Geo(), lampGeo = new Geo(), tubeGeo = new Geo();
    tunnelPts = [];
    const vergeCol = col(0x59683a);
    const walk = col(0xa9adb3), brickWalk = col(0x8e5546), paverWalk = col(0x9c9d9a), tactile = col(0xe0b62a), yellow = col(0xd8b548), deckCol = col(0x8f9298), green = col(0x56704a), barrier = col(0x9a9da3), white = col(0xe6e6e0);
    let n = 0;
    // Every road's roadway, so kerbs stop exactly where they would cross another street.
    const segs = D.list(R.SEGS);
    const Lv = MB.levels;
    const ways = segs.map((sg) => {
      const g = R.geo(sg), dm = R.dims(sg);
      return { id: sg.id, seg: sg, poly: g.poly, cum: g.cum, half: dm.roadway / 2, box: G.bbox(g.poly, dm.total / 2 + 1), lev: !!(Lv && Lv.leveled(sg)) };
    });
    // A raised or sunk road crossing over or under another (levels.js) is not in its way: kerbs,
    // sidewalks and barriers only give way to a road at their own height.
    const wayZ = (o, x, y) => {
      const nr = G.nearestOnPoly(o.poly, x, y), sAt = o.cum[nr.i] + ((o.cum[nr.i + 1] || o.cum[nr.i]) - o.cum[nr.i]) * nr.f;
      const prof = Tn.roadProfile(o.seg), len = prof[prof.length - 1].s || 1, k = U.clamp((sAt / len) * (prof.length - 1), 0, prof.length - 1);
      const i = Math.min(prof.length - 2, Math.floor(k));
      return prof[i].z + ((prof[i + 1] || prof[i]).z - prof[i].z) * (k - i);
    };
    const apart = (me, o, x, y, z) => (me.lev || o.lev) && Math.abs(wayZ(o, x, y) - z) > 3;
    // the roads whose boxes reach a box, from a grid of 64 m cells (was a scan of every road, per
    // road and per junction), in road order as the scan gave them
    const WCELL = 64, wgrid = new Map();
    const wcells = (bx, fn) => {
      for (let cx = Math.floor(bx[0] / WCELL); cx <= Math.floor(bx[2] / WCELL); cx++) for (let cy = Math.floor(bx[1] / WCELL); cy <= Math.floor(bx[3] / WCELL); cy++) fn(cx + ',' + cy);
    };
    ways.forEach((w, i) => {
      w.i = i;
      wcells(w.box, (k) => (wgrid.get(k) || (wgrid.set(k, []), wgrid.get(k))).push(w));
    });
    const waysNear = (bx) => {
      const got = new Set();
      wcells(bx, (k) => { for (const w of wgrid.get(k) || []) got.add(w); });
      return [...got].sort((p, q) => p.i - q.i);
    };
    const frOf = new Map(), parts = [], tubeParts = [], lampParts = [];
    // Each road's own pieces are kept from last time while nothing they are worked out from has
    // changed: the road itself, its type, its outline and height profile, the roads meeting it at
    // either end, and the roads whose boxes reach it (kerbs and barriers give way to those). Its
    // place in the list counts too (the lift that keeps overlapping ribbons apart).
    const selfSigs = new Map();
    const selfSig = (sg) => {
      let v = selfSigs.get(sg.id);
      if (v == null) {
        const g = R.geo(sg);
        v = JSON.stringify(sg) + JSON.stringify(R.type(sg)) + JSON.stringify(g.poly) + JSON.stringify(Tn.roadProfile(sg)) + JSON.stringify([R.node(sg.from), R.node(sg.to)]);
        selfSigs.set(sg.id, v);
      }
      return v;
    };
    const keptRoads = new Map();
    let reused = 0;
    // the kind of sidewalk each side of a street has from the regional pack its zones build in (biome.sidewalks)
    const walkKind = (si, side) => (MB.zones ? (B.biome(MB.zones.streetPack(segs[si].id, side)) || {}).sidewalks || '' : '');
    for (const [si, seg] of segs.entries()) {
      const me = ways[si];
      let sig = (si % 7) + '#' + selfSig(seg) + walkKind(si, 1) + walkKind(si, -1);
      for (const nodeId of [seg.from, seg.to]) for (const o of R.segsAt(nodeId)) if (o.id !== seg.id) sig += '|n' + nodeId + ':' + selfSig(o);
      for (const o of waysNear(me.box)) if (o.id !== seg.id && G.boxOverlap(o.box, me.box)) sig += '|w' + selfSig(o.seg);
      const c = roadKeep.get(seg.id);
      if (c && c.sig === sig) {
        n++;
        reused++;
        frOf.set(seg.id, c.fr);
        for (const p of c.pts) tunnelPts.push(p);
        parts.push(c);
        if (c.tube.count) tubeParts.push(c.tube);
        if (c.lamp.count) lampParts.push(c.lamp);
        keptRoads.set(seg.id, c);
        continue;
      }
      const sgeo = new Geo(), stube = new Geo(), slamp = new Geo(), pts0 = tunnelPts.length;
      oneRoad(si, seg, sgeo, stube, slamp);
      const k = { sig, fr: frOf.get(seg.id), pts: tunnelPts.slice(pts0), split: splitTiles(sgeo), tube: stube, lamp: slamp };
      parts.push(k);
      if (stube.count) tubeParts.push(stube);
      if (slamp.count) lampParts.push(slamp);
      keptRoads.set(seg.id, k);
    }
    roadKeep = keptRoads;
    V3.stats.roadsReused = reused;
    function oneRoad(si, seg, geo, tubeGeo, lampGeo) {
      const t = R.type(seg), d = R.dims(seg, t), tp = R.taper(seg);
      let fr = frames(Tn.roadProfile(seg));
      joinEnds(fr, seg);
      // carrying on into a wider road: widen over the last few metres to meet it (roads.js R.taper),
      // on frames a metre apart there so the edges run smooth
      if (tp) fr = dense(fr, 1, tp.L + 1);
      for (const f of fr) { const w = tp ? tp.at(f.s) : null; f.dr = w ? w.dr : 0; f.dt = w ? w.dt : 0; }
      frOf.set(seg.id, fr);
      // offsets out to the kerb (plus `plus`) and to the outside edge, on side sg, widening with the taper
      const KO = (sg, plus) => (tp ? (f) => sg * (d.roadway / 2 + f.dr + (plus || 0)) : sg * (d.roadway / 2 + (plus || 0)));
      const TO = (sg, plus) => (tp ? (f) => sg * (d.total / 2 + f.dt + (plus || 0)) : sg * (d.total / 2 + (plus || 0)));
      const lift = 0.03 + (n++ % 7) * 0.004; // overlapping ribbons at a junction never share a plane
      const len = fr[fr.length - 1].s;
      strip(geo, fr, KO(-1), KO(1), lift, col(SURF[t.surface] || SURF.asphalt));
      // Paint and medians stop short of real junctions (three or more arms), not of plain joints.
      const trim = (nodeId) => {
        const others = R.segsAt(nodeId).filter((s) => s.id !== seg.id);
        return others.length >= 2 ? Math.max(...others.map((s) => R.dims(s).roadway / 2)) + 1.5 : 0;
      };
      const t0 = trim(seg.from), t1 = trim(seg.to);
      // Each painted line stops where it would run onto another street, as on the 2D map. Near a
      // junction the paint is laid on finer frames, so lines end where they should, not a frame late.
      const pf = t0 || t1 ? dense(fr, 1, Math.min(len / 2, 45)) : fr;
      const ownAt = (off, div) => [t0 ? R.lineTrim(seg, 0, off, div) : 0, len - (t1 ? R.lineTrim(seg, 1, off, div) : 0)];
      const keep = (off, div) => {
        const e = ownAt(off, div);
        return (a, b) => a.s >= e[0] - 0.01 && b.s <= e[1] + 0.01;
      };
      // (a road with no sidewalk of its own still gets one where it widens into a road that has one)
      const taperWalk = !(d.sidewalk > 0) && tp && tp.ends.some((e) => e.dt - e.dr > 0.05);
      if (d.sidewalk > 0 || taperWalk) {
        // A piece of sidewalk is left out only where it would lie on another street's roadway.
        // (a segment this one simply carries on into, at a joint of two, is the same street: its ends
        // are mitred to meet this one's, and on a bend its roadway closes on this sidewalk's corner,
        // which used to cut a notch out of the sidewalk at the joint)
        const joint = new Set();
        for (const nodeId of [seg.from, seg.to]) { const at = R.segsAt(nodeId); if (at.length === 2) for (const o of at) joint.add(o.id); }
        const me = ways[si], near = waysNear(me.box).filter((o) => o.id !== seg.id && !joint.has(o.id) && G.boxOverlap(o.box, me.box));
        const fine = near.length ? dense(fr, 1, 22) : fr;
        for (const sgn of [1, -1]) {
          const off = sgn * (d.roadway / 2 + d.verge + d.sidewalk / 2), edge = sgn * (d.roadway / 2 + d.verge);
          const wk = walkKind(si, sgn), paved = wk === 'brick' ? brickWalk : wk === 'pavers' ? paverWalk : walk;
          const clear = (a, b) => {
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ux = (a.nx + b.nx) / 2, uy = (a.ny + b.ny) / 2;
            const x = mx + ux * off, y = my + uy * off;
            // ...or where its kerb edge would stand out into that roadway, which leaves a stub of
            // sidewalk poking into the junction where two streets close on each other
            const kx = mx + ux * edge, ky = my + uy * edge;
            for (const o of near) {
              if (x < o.box[0] || x > o.box[2] || y < o.box[1] || y > o.box[3]) continue;
              if (apart(me, o, x, y, (a.z + b.z) / 2)) continue;
              if (G.nearestOnPoly(o.poly, x, y).d < o.half + 0.1) return false;
              if (G.nearestOnPoly(o.poly, kx, ky).d < o.half - 0.25) return false;
            }
            return true;
          };
          const cl = taperWalk ? (a, b) => (a.dt - a.dr > 0.03 || b.dt - b.dr > 0.03) && clear(a, b) : clear;
          strip(geo, fine, sgn > 0 ? KO(1, d.verge) : TO(-1), sgn > 0 ? TO(1) : KO(-1, d.verge), 0.17, paved, cl);
          side(geo, fine, KO(sgn), 0, 0.17, walk, cl); // (the kerb stays granite)
          // the back of the sidewalk, down into the grass, and its ends where it stops
          side(geo, fine, TO(sgn), WALK_SKIRT, 0.17, paved, cl);
          caps(geo, fine, KO(sgn), TO(sgn), WALK_SKIRT, 0.17, paved, cl);
          // (Japanese pavers: a yellow tactile strip along the walk, 0.3 m wide, 0.75 m in from the kerb)
          if (wk === 'pavers' && d.sidewalk >= 2) strip(geo, fine, sgn > 0 ? KO(1, d.verge + 0.75) : KO(-1, d.verge + 1.05), sgn > 0 ? KO(1, d.verge + 1.05) : KO(-1, d.verge + 0.75), 0.173, tactile, cl);
          if (d.verge > 0) {
            // a kerb stone, then grass up to the sidewalk
            strip(geo, fine, sgn > 0 ? KO(1) : KO(-1, 0.16), sgn > 0 ? KO(1, 0.16) : KO(-1), 0.17, walk, cl);
            strip(geo, fine, sgn > 0 ? KO(1, 0.16) : KO(-1, d.verge), sgn > 0 ? KO(1, d.verge) : KO(-1, 0.16), 0.165, vergeCol, cl);
          }
        }
      }
      // Painted lines, the same ones the 2D map shows.
      const dashed = (off, every) => {
        const k = keep(off, true);
        return (a, b) => (every ? Math.floor(a.s / 4) % 3 === 0 : Math.floor(a.s / 4) % 3 !== 2) && k(a, b);
      };
      const lw = t.laneWidth, pz = lift + 0.02, sh = d.shift || 0;
      if (t.oneWay) {
        for (let i = 1; i < d.lanes; i++) {
          const o = sh + (-d.lanes / 2 + i) * lw;
          strip(geo, pf, o - 0.08, o + 0.08, pz, white, dashed(o, true));
        }
      } else {
        if (t.median > 0 && d.lanes >= 2) {
          const mid = keep(sh, true), m0 = sh - t.median / 2, m1 = sh + t.median / 2;
          if (t.divided) {
            strip(geo, pf, m0, m1, 0.2, barrier, mid);
            side(geo, pf, m1, 0, 0.2, barrier, mid);
            side(geo, pf, m0, 0, 0.2, barrier, mid);
          } else {
            // a raised island: a concrete kerb all round, the grass set a little down inside it
            const kw = 0.16, kz = 0.2;
            strip(geo, pf, m0, m0 + kw, kz, walk, mid);
            strip(geo, pf, m1 - kw, m1, kz, walk, mid);
            // the grass sits well down inside the kerb and mounds up a little towards the middle
            const gz = kz - 0.07, crown = Math.min(0.05, t.median * 0.012);
            for (let i = 0; i < pf.length - 1; i++) {
              const a = pf[i], b = pf[i + 1];
              if (!mid(a, b)) continue;
              const P = (f, o, dz) => w3(f.x + f.nx * o, f.y + f.ny * o, f.z + dz);
              geo.quad(P(a, m0 + kw, gz), P(b, m0 + kw, gz), P(b, sh, gz + crown), P(a, sh, gz + crown), green);
              geo.quad(P(a, sh, gz + crown), P(b, sh, gz + crown), P(b, m1 - kw, gz), P(a, m1 - kw, gz), green);
            }
            side(geo, pf, m1, 0, kz, walk, mid);
            side(geo, pf, m0, 0, kz, walk, mid);
            side(geo, pf, m1 - kw, gz, kz, walk, mid);
            side(geo, pf, m0 + kw, gz, kz, walk, mid);
            // ...and across both ends of the island
            let i0 = -1, i1 = -1;
            for (let i = 0; i < pf.length - 1; i++) if (mid(pf[i], pf[i + 1])) (i0 < 0 && (i0 = i)), (i1 = i + 1);
            if (i0 >= 0) {
              for (const [f, g, sgn] of [[pf[i0], pf[i0 + 1], 1], [pf[i1], pf[i1 - 1], 1]]) {
                const l = Math.hypot(g.x - f.x, g.y - f.y) || 1, tx = ((g.x - f.x) / l) * sgn, ty = ((g.y - f.y) / l) * sgn;
                const P = (o, al, dz) => w3(f.x + f.nx * o + tx * al, f.y + f.ny * o + ty * al, f.z + dz);
                geo.quad(P(m0, 0, kz + 0.001), P(m1, 0, kz + 0.001), P(m1, kw, kz + 0.001), P(m0, kw, kz + 0.001), walk);
                geo.quad(P(m0, 0, 0), P(m1, 0, 0), P(m1, 0, kz + 0.001), P(m0, 0, kz + 0.001), walk);
                geo.quad(P(m0, kw, gz), P(m1, kw, gz), P(m1, kw, kz + 0.001), P(m0, kw, kz + 0.001), walk);
              }
            }
          }
        } else if (d.lanes >= 2 && t.centerLine && t.centerLine !== 'none') {
          const cl = t.centerColor === 'white' ? white : yellow; // white centre lines in Japan; yellow where overtaking is banned
          if (t.centerLine === 'double') {
            const mid = keep(sh, true);
            strip(geo, pf, sh + 0.1, sh + 0.24, pz, cl, mid);
            strip(geo, pf, sh - 0.24, sh - 0.1, pz, cl, mid);
          } else strip(geo, pf, sh - 0.08, sh + 0.08, pz, cl, t.centerLine === 'dashed' ? dashed(sh, false) : keep(sh, true));
        }
        const perSide = Math.max(1, Math.floor(d.lanes / 2));
        for (let i = 1; i < perSide; i++) {
          for (const sgn of [1, -1]) {
            const o = sh + sgn * ((t.median || 0) / 2 + i * lw);
            strip(geo, pf, o - 0.08, o + 0.08, pz, white, dashed(o, true));
          }
        }
      }
      // a solid edge line between the lanes and the shoulder; it breaks where a ramp runs in
      if (t.shoulder > 0) {
        for (const sgn of [1, -1]) {
          const o = sh + sgn * d.travel / 2;
          strip(geo, pf, tp ? (f) => o + sgn * f.dr - 0.07 : o - 0.07, tp ? (f) => o + sgn * f.dr + 0.07 : o + 0.07, pz, white, keep(o, false));
        }
      }
      // kerbside parking: a line along parallel spaces, a line between slanted or perpendicular ones
      if (d.parkSides && d.parkStyle === 'parallel') {
        for (const sgn of d.parkSides === 2 ? [1, -1] : [-R.keep()]) {
          const o = sgn * (d.roadway / 2 - d.parkW);
          strip(geo, pf, tp ? (f) => o + sgn * f.dr - 0.06 : o - 0.06, tp ? (f) => o + sgn * f.dr + 0.06 : o + 0.06, pz, white, keep(o, false));
        }
      } else if (d.parkSides) {
        const PP = (s, off) => {
          const f = frameAt(fr, Math.max(0, Math.min(len, s)));
          return w3(f.x + f.nx * off, f.y + f.ny * off, f.z + 0.085);
        };
        const own = (sgn) => { const e = ownAt(sgn * (d.roadway / 2 - d.parkW / 2), false); return [e[0] + (e[0] ? 2 : 0), e[1] - (e[1] < len ? 2 : 0)]; };
        for (const l of R.parkStalls(d, t, 0, len, own).lines) if (!frameAt(fr, l.s).tunnel) geo.quad(PP(l.s - 0.06, l.o), PP(l.s + 0.06, l.o), PP(l.s2 + 0.06, l.o2), PP(l.s2 - 0.06, l.o2), white);
      }
      if (t.id === 'highway' || (t.divided && !t.ramp && !(d.sidewalk > 0))) {
        // a highway: a concrete barrier along each outer edge of the shoulder, stopping at
        // junctions and wherever another road (a ramp merging in) comes onto that edge
        const joint = new Set();
        for (const nodeId of [seg.from, seg.to]) { const at = R.segsAt(nodeId); if (at.length === 2) for (const o of at) joint.add(o.id); }
        const me = ways[si], near = waysNear(me.box).filter((o) => o.id !== seg.id && !joint.has(o.id) && G.boxOverlap(o.box, me.box));
        const bk = col(MB.fences ? MB.fences.TYPES.find((ft) => ft.id === 'concrete-barrier').color : 0xbcb8ae);
        for (const sgn of [1, -1]) {
          const off = sgn * (d.total / 2 - 0.35), e = ownAt(off, true);
          let run = [];
          const flush = () => { if (run.length > 1) barrierRun(geo, run, 0.95, bk); run = []; };
          for (const f of pf) {
            const x = f.x + f.nx * off, y = f.y + f.ny * off;
            const ok = f.s >= e[0] - 0.01 && f.s <= e[1] + 0.01 && !near.some((o) => x >= o.box[0] && x <= o.box[2] && y >= o.box[1] && y <= o.box[3] && !apart(me, o, x, y, f.z) && G.nearestOnPoly(o.poly, x, y).d < o.half + 0.5);
            if (!ok) { flush(); continue; }
            run.push({ x, y, z: f.z + lift, nx: f.nx, ny: f.ny });
          }
          flush();
        }
      }
      if (fr.some((f) => f.bridge)) bridges(geo, fr, d.total / 2, seg);
      if (fr.some((f) => f.cut || f.tunnel)) {
        // stone walls and portals in the old stone-built regional packs, concrete elsewhere
        const m = fr[fr.length >> 1];
        cutWalls(geo, fr, d.total / 2, Lv && Lv.STONE_PACKS.has(Lv.packAt(m.x, m.y)) ? BCOL.stone : deckCol);
      }
      if (fr.some((f) => f.tunnel)) tunnelTube(tubeGeo, lampGeo, fr, d.total / 2);
      if (fr.some((f) => f.causeway)) {
        // a causeway (terrain.js): granite sea walls down both sides, past the sea floor, with a
        // coping along the top
        const cwy = (a, b) => (a.causeway || b.causeway) && !(a.bridge && b.bridge);
        let deep = 0;
        for (const f of fr) if (f.causeway) deep = Math.max(deep, f.z - Math.min(Tn.heightAt(f.x + f.nx * (d.total / 2 + 3), f.y + f.ny * (d.total / 2 + 3)), Tn.heightAt(f.x - f.nx * (d.total / 2 + 3), f.y - f.ny * (d.total / 2 + 3))) + 1);
        const stone = col(0x8a8780), cap = col(0xa8a59e), o = d.total / 2;
        side(geo, fr, o, -deep, 0.02, stone, cwy);
        side(geo, fr, -o, -deep, 0.02, stone, cwy);
        side(geo, fr, -o, 0.02, 0.32, cap, cwy);
        side(geo, fr, o, 0.02, 0.32, cap, cwy);
        side(geo, fr, -o + 0.3, 0.02, 0.32, cap, cwy);
        side(geo, fr, o - 0.3, 0.02, 0.32, cap, cwy);
        strip(geo, fr, o - 0.3, o, 0.32, cap, cwy);
        strip(geo, fr, -o, -o + 0.3, 0.32, cap, cwy);
      }
    }
    // Junction corners. Every arm of a junction ends square, so where two neighbouring arms turn
    // away from each other (the outside of a bend, or the back of a Y) a wedge is left between
    // their ends. It is filled as the 2D map draws it: asphalt out to the kerb and the sidewalk
    // carried round in a curve from one arm to the next.
    const wayAt = new Map(ways.map((w) => [w.id, w]));
    for (const node of D.list(R.NODES)) {
      if (R.segsAt(node.id).length < 3 || R.mergeNode(node.id)) continue;
      const arms = R.junction(node.id).map((a) => {
        const fr = frOf.get(a.seg.id), t = R.type(a.seg), d = R.dims(a.seg, t);
        const f = fr && fr[a.end ? fr.length - 1 : 0], sg = a.end ? -1 : 1;
        // left: the way the arm's left-hand kerb lies from the node, looking out along the arm, taken
        // from the very cross-section its ribbon ends on so the corner meets it without a crack
        return f && (!f.bridge || (Lv && Lv.of(node))) && !f.tunnel ? { a, t, d, z: f.z, ang: Math.atan2(a.dir[1], a.dir[0]), left: Math.atan2(f.ny * sg, f.nx * sg) } : null;
      });
      if (arms.some((x) => !x)) continue;
      arms.sort((p, q) => p.ang - q.ang);
      const mine = new Set(arms.map((x) => x.a.seg.id));
      const near = waysNear([node.x - 12, node.y - 12, node.x + 12, node.y + 12]).filter((o) => !mine.has(o.id) && node.x > o.box[0] - 12 && node.x < o.box[2] + 12 && node.y > o.box[1] - 12 && node.y < o.box[3] + 12);
      const onRoad = (x, y) => near.some((o) => G.nearestOnPoly(o.poly, x, y).d < o.half + 0.1);
      for (let i = 0; i < arms.length; i++) {
        const A = arms[i], B = arms[(i + 1) % arms.length];
        let gap = B.ang - A.ang;
        if (gap <= 0) gap += Math.PI * 2;
        if (gap < Math.PI) continue; // the arms close on each other here: their ribbons already overlap
        // from A's left kerb round to B's right kerb
        const a0 = A.left;
        let span = B.left + Math.PI - a0;
        while (span < -Math.PI) span += Math.PI * 2;
        while (span > Math.PI) span -= Math.PI * 2;
        if (span < 0.03) continue;
        const steps = Math.max(1, Math.ceil(span / 0.2));
        const mixd = (u, f) => f(A.d) + (f(B.d) - f(A.d)) * u;
        const Pt = (u, r, dz) => {
          const an = a0 + span * u;
          return w3(node.x + Math.cos(an) * r, node.y + Math.sin(an) * r, A.z + (B.z - A.z) * u + dz);
        };
        const road = col(SURF[A.t.surface] || SURF.asphalt), centre = w3(node.x, node.y, (A.z + B.z) / 2 + 0.03);
        for (let k = 0; k < steps; k++) {
          const u0 = k / steps, u1 = (k + 1) / steps;
          const h0 = mixd(u0, (d) => d.roadway / 2), h1 = mixd(u1, (d) => d.roadway / 2);
          geo.tri(Pt(u0, h0, 0.03), Pt(u1, h1, 0.03), centre, road);
          const i0 = mixd(u0, (d) => d.roadway / 2 + d.verge), i1 = mixd(u1, (d) => d.roadway / 2 + d.verge);
          const o0 = mixd(u0, (d) => d.total / 2), o1 = mixd(u1, (d) => d.total / 2);
          if ((o0 + o1) / 2 - (i0 + i1) / 2 < 0.2) continue; // no sidewalk on this corner
          const um = (u0 + u1) / 2, an = a0 + span * um, rm = (i0 + i1 + o0 + o1) / 4;
          if (onRoad(node.x + Math.cos(an) * rm, node.y + Math.sin(an) * rm)) continue;
          geo.quad(Pt(u0, o0, 0.17), Pt(u1, o1, 0.17), Pt(u1, i1, 0.17), Pt(u0, i0, 0.17), walk);
          geo.quad(Pt(u0, h0, 0), Pt(u1, h1, 0), Pt(u1, h1, 0.17), Pt(u0, h0, 0.17), walk);
          geo.quad(Pt(u0, o0, WALK_SKIRT), Pt(u1, o1, WALK_SKIRT), Pt(u1, o1, 0.17), Pt(u0, o0, 0.17), walk); // its back, into the grass
          if (i0 - h0 > 0.05 || i1 - h1 > 0.05) geo.quad(Pt(u0, i0, 0.165), Pt(u1, i1, 0.165), Pt(u1, h1, 0.165), Pt(u0, h0, 0.165), vergeCol);
        }
      }
    }
    // Hand-painted markings: crosswalks, stop lines, turn arrows and parking bays.
    const MK = MB.markings;
    for (const m of MK ? D.list(MK.MARKS) : []) {
      const seg = R.seg(m.segment), fr = seg && frOf.get(seg.id);
      if (!fr) continue;
      const t = R.type(seg), d = R.dims(seg, t), half = d.roadway / 2, len = fr[fr.length - 1].s;
      // A point on the road: s metres along it, off metres left of the centre line.
      const P = (s, off) => {
        const f = frameAt(fr, Math.max(0, Math.min(len, s)));
        return w3(f.x + f.nx * off, f.y + f.ny * off, f.z + 0.085);
      };
      const rect = (s0, s1, o0, o1) => geo.quad(P(s0, o0), P(s1, o0), P(s1, o1), P(s0, o1), white);
      if (m.kind === 'crosswalk') {
        const s = m.at * len;
        for (let o = -half; o < half - 0.2; o += 1.1) rect(s - 1.5, s + 1.5, o, Math.min(half, o + 0.55));
      } else if (m.kind === 'stop-line') {
        const s = m.at * len;
        const [a, b] = MB.markings.stopSpan(t, half, m.dir);
        rect(s - 0.25, s + 0.25, a, b);
      } else if (m.kind === 'arrow') {
        const lane = R.lanes(seg).find((l) => l.dir === m.dir && l.index === m.lane);
        if (!lane) continue;
        const s = m.at * len, dir = m.dir;
        // local axes as in the 2D drawing: a = metres ahead, b = metres to the driver's left
        const Q = (a, b) => P(s + a * dir, lane.offset + b * dir);
        const bar = (a0, a1, b0, b1) => geo.quad(Q(a0, b0), Q(a1, b0), Q(a1, b1), Q(a0, b1), white);
        for (const part of (m.arrow || 'straight').split('-')) {
          if (part === 'straight') {
            bar(-1.8, 1.2, -0.14, 0.14);
            geo.tri(Q(2, 0), Q(1.1, 0.45), Q(1.1, -0.45), white);
          } else {
            const sd = part === 'left' ? 1 : -1;
            bar(-1.8, 0.6, -0.14, 0.14);
            bar(0.46, 0.74, 0, 0.6 * sd);
            geo.tri(Q(0.6, 1.4 * sd), Q(1.05, 0.5 * sd), Q(0.15, 0.5 * sd), white);
          }
        }
      } else if (m.kind === 'parking') {
        const s0 = Math.min(m.from, m.to) * len, s1 = Math.max(m.from, m.to) * len;
        const k = Math.max(1, Math.round((s1 - s0) / 6)), o0 = m.side * half, o1 = m.side * (half - 2.3);
        for (let i = 0; i <= k; i++) {
          const s = s0 + ((s1 - s0) * i) / k;
          rect(s - 0.07, s + 0.07, o0, o1);
        }
        const steps = Math.max(1, Math.ceil((s1 - s0) / 2));
        for (let i = 0; i < steps; i++) rect(s0 + ((s1 - s0) * i) / steps, s0 + ((s1 - s0) * (i + 1)) / steps, o1 - 0.07, o1 + 0.07);
      }
    }
    // Scramble crossings (markings.js M.scramble): the zebras and stop lines, at the junction's height
    if (MK && MK.scramble) for (const nd of D.list(R.NODES)) {
      if (!nd.scramble) continue;
      const L = MK.scramble(nd.id);
      if (!L) continue;
      const zs = R.junction(nd.id).map((a) => { const fr = frOf.get(a.seg.id); return fr ? fr[a.end ? fr.length - 1 : 0].z : null; }).filter((z) => z != null);
      if (!zs.length) continue;
      const z = zs.reduce((s, v) => s + v, 0) / zs.length + 0.086;
      for (const wk of L.walks) for (const q of MK.zebra(wk)) geo.quad(...q.map((p) => w3(p[0], p[1], z + (wk.diagonal ? 0.003 : 0))), white);
      for (const st of L.stops) {
        const l = Math.hypot(st.b[0] - st.a[0], st.b[1] - st.a[1]) || 1, ux = (st.b[0] - st.a[0]) / l, uy = (st.b[1] - st.a[1]) / l, vx = -uy * 0.25, vy = ux * 0.25;
        geo.quad(w3(st.a[0] - vx, st.a[1] - vy, z), w3(st.b[0] - vx, st.b[1] - vy, z), w3(st.b[0] + vx, st.b[1] + vy, z), w3(st.a[0] + vx, st.a[1] + vy, z), white);
      }
    }
    // Pedestrian paths: a ribbon at the path's width laid on the ground.
    for (const f of D.list('footpaths')) {
      if (f.points.length < 2) continue;
      const cum = G.cum(f.points), len = cum[cum.length - 1];
      if (len < 0.5) continue;
      // Every corner is kept, with extra samples between so the ribbon follows the ground.
      const stops = [];
      for (let i = 0; i < f.points.length - 1; i++) {
        const k = Math.max(1, Math.ceil((cum[i + 1] - cum[i]) / 3));
        for (let j = 0; j < k; j++) stops.push(cum[i] + ((cum[i + 1] - cum[i]) * j) / k);
      }
      stops.push(len);
      const prof = stops.map((s) => {
        const p = G.polyAt(f.points, cum, s);
        return { x: p.x, y: p.y, z: Tn.groundAt(p.x, p.y), s };
      });
      const half = MB.paths.width(f) / 2, top = 0.07 + (n++ % 5) * 0.004, pc = col(SURF[MB.paths.type(f).surface] || SURF.concrete), pfr = frames(prof);
      strip(geo, pfr, -half, half, top, pc);
      // its edges and ends, down into the ground
      side(geo, pfr, -half, WALK_SKIRT * 0.6, top, pc);
      side(geo, pfr, half, WALK_SKIRT * 0.6, top, pc);
      caps(geo, pfr, -half, half, WALK_SKIRT * 0.6, top, pc);
    }
    // Roundabouts: a raised grass island with a kerb, and a small kerbed island parting each two-way arm.
    const RB = MB.roundabouts;
    for (const rb of RB ? D.list(RB.RBS) : []) {
      const sh = RB.shape(rb), ring = RB.ringSegs(rb);
      // The island follows the ring round a slope: each point of its rim sits at the height of
      // the ring road beside it.
      const prof = [];
      for (const s of ring) for (const p of Tn.roadProfile(s)) prof.push({ a: Math.atan2(p.y - rb.y, p.x - rb.x), z: p.z });
      prof.sort((p, q) => p.a - q.a);
      const rimZ = (a) => {
        if (!prof.length) return Tn.groundAt(rb.x + Math.cos(a) * sh.island, rb.y + Math.sin(a) * sh.island);
        if (a > Math.PI) a -= Math.PI * 2;
        let i = prof.findIndex((p) => p.a >= a);
        const hi = prof[i < 0 ? 0 : i], lo = prof[(i < 0 ? prof.length : i) - 1] || prof[prof.length - 1];
        let span = hi.a - lo.a, off = a - lo.a;
        if (span <= 0) span += Math.PI * 2;
        if (off < 0) off += Math.PI * 2;
        return lo.z + (hi.z - lo.z) * Math.min(1, off / span);
      };
      const mini = sh.size.id === 'mini', up = mini ? 0.1 : 0.28, N = 40;
      const rim = [];
      let zSum = 0;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, zz = rimZ(a);
        zSum += zz;
        rim.push({ x: rb.x + Math.cos(a) * sh.island, y: rb.y + Math.sin(a) * sh.island, z: zz });
      }
      const z = zSum / N;
      const c = w3(rb.x, rb.y, z + 0.04 + up + (mini ? 0.08 : 0.5)); // gently domed
      for (let i = 0; i < N; i++) {
        const p0 = rim[i], p1 = rim[(i + 1) % N], t0 = p0.z + 0.04 + up, t1 = p1.z + 0.04 + up;
        geo.tri(c, w3(p0.x, p0.y, t0), w3(p1.x, p1.y, t1), green);
        geo.tri(c, w3(p1.x, p1.y, t1), w3(p0.x, p0.y, t0), green);
        geo.quad(w3(p0.x, p0.y, p0.z - 0.4), w3(p1.x, p1.y, p1.z - 0.4), w3(p1.x, p1.y, t1), w3(p0.x, p0.y, t0), barrier);
        geo.quad(w3(p1.x, p1.y, p1.z - 0.4), w3(p0.x, p0.y, p0.z - 0.4), w3(p0.x, p0.y, t0), w3(p1.x, p1.y, t1), barrier);
      }
      for (const arm of RB.arms(rb)) {
        if (!arm.twoWay) continue;
        const az = rimZ(arm.angle < 0 ? arm.angle + Math.PI * 2 : arm.angle);
        const t = RB.splitter(rb, arm).map((p) => w3(p[0], p[1], az + 0.2));
        geo.tri(t[0], t[1], t[2], barrier);
        geo.tri(t[2], t[1], t[0], barrier);
      }
    }
    // One mesh per 256 m tile: the roads' own pieces in road order, then the rest (junction
    // corners, markings, paths, roundabouts), as tileMeshes would cut the whole. A tile whose
    // pieces are all the ones it was built from last time keeps its mesh.
    const rest = splitTiles(geo), want = new Map();
    let tris = geo.count;
    const add = (k, id, ch) => {
      let w = want.get(k);
      if (!w) want.set(k, (w = { sig: '', chunks: [] }));
      w.sig += id + ',';
      w.chunks.push(ch);
    };
    for (const e of parts) {
      for (const [k, ch] of e.split.tiles) add(k, e.split.uid, ch);
      tris += e.split.tris;
    }
    for (const [k, ch] of rest.tiles) add(k, 'r' + chunkHash(ch), ch);
    let built = 0;
    for (const [k, t] of roadTiles) if (!want.has(k)) {
      groups.roads.remove(t.mesh);
      t.mesh.geometry.dispose();
      roadTiles.delete(k);
    }
    for (const [k, w] of want) {
      const old = roadTiles.get(k);
      if (old && old.sig === w.sig) continue;
      if (old) groups.roads.remove(old.mesh), old.mesh.geometry.dispose();
      let n3 = 0;
      for (const ch of w.chunks) n3 += ch.pos.length;
      const pos = new Float32Array(n3), cl = new Float32Array(n3);
      let o = 0;
      for (const ch of w.chunks) pos.set(ch.pos, o), cl.set(ch.col, o), (o += ch.pos.length);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats.paved);
      m.userData.tile = k;
      groups.roads.add(m);
      roadTiles.set(k, { sig: w.sig, mesh: m });
      built++;
    }
    V3.stats.roadTilesBuilt = built;
    for (const list of [tubeParts, lampParts]) {
      const into = list === tubeParts ? tubeGeo : lampGeo;
      if (list.length) {
        into.pos = [].concat(...list.map((g) => g.pos), into.pos);
        into.col = [].concat(...list.map((g) => g.col), into.col);
      }
    }
    const before = groups.roads.children.length;
    addTunnelMeshes(groups.roads, tubeGeo, lampGeo);
    roadExtras = groups.roads.children.slice(before);
    V3.stats.roadTris = tris;
  }

  // the tunnel tube glows a little, as if lit by its own lamps: the hill over it shades out the sun
  // A built mesh cut into one per 256 m tile (TILES_AND_INSTANCING_PLAN.md phase 2b): each
  // triangle goes whole to the tile its middle is in, so nothing drawn changes, but an edit
  // changes only the pieces it reaches (what the live link and the engine cookbook send, a tile
  // at a time). Each piece carries userData.tile and a copy of `ud`. Indexed geometry stays whole.
  function tileMeshes(geom, mat, ud) {
    const pa = geom.getAttribute('position'), one = (g, k) => {
      const m = new THREE.Mesh(g, mat);
      Object.assign(m.userData, ud || {});
      if (k) m.userData.tile = k;
      return m;
    };
    if (geom.index || !pa || pa.count < 3) return [one(geom, null)];
    const arr = pa.array, n = Math.floor(pa.count / 3), by = new Map();
    for (let t = 0; t < n; t++) {
      const o = t * 9, k = Math.floor((arr[o] + arr[o + 3] + arr[o + 6]) / 3 / CHUNK) + ',' + Math.floor(-(arr[o + 2] + arr[o + 5] + arr[o + 8]) / 3 / CHUNK);
      let l = by.get(k);
      if (!l) by.set(k, (l = []));
      l.push(t);
    }
    if (by.size === 1) return [one(geom, [...by.keys()][0])];
    const out = [];
    for (const [k, list] of by) {
      const g = new THREE.BufferGeometry();
      for (const [name, at] of Object.entries(geom.attributes)) {
        const st = at.itemSize * 3, src = at.array, dst = new src.constructor(list.length * st);
        list.forEach((t, i) => dst.set(src.subarray(t * st, t * st + st), i * st));
        g.setAttribute(name, new THREE.BufferAttribute(dst, at.itemSize, at.normalized));
      }
      g.computeBoundingSphere();
      out.push(one(g, k));
    }
    geom.dispose();
    return out;
  }
  function addTunnelMeshes(group, tubeGeo, lampGeo) {
    if (tubeGeo.count) group.add(new THREE.Mesh(tubeGeo.build(), mats.tube || (mats.tube = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x6a6458, emissiveIntensity: 0.55 }))));
    if (lampGeo.count) group.add(new THREE.Mesh(lampGeo.build(), mats.lamp || (mats.lamp = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
  }
  // An aerial line (rail type aerial: gondola, aerial tram; JACKSON_HOLE_PLAN.md). Two cables
  // ride sheaves on steel towers (a single tube for a gondola, a tapered four-legged lattice for a
  // tram), sagging a little between them, down into a terminal at each end of the line and at its
  // stations. Gondola cabins hang every so many metres on both cables; a tram runs one big car each
  // way, passing mid-line.
  const AERIAL = { tower: col(0x8b9198), cable: col(0x2a2c30), cabinGlass: col(0x2c3640), roof: col(0x3f4a40), timber: col(0x8c6c48), stone: col(0x9d907c), wheel: col(0x5f6469) };
  // a gable roof over a box: ridge along (tx, ty), half sizes along and across (overhang included),
  // eaves at ze, the ridge `rise` above them; the gable ends in wall colour
  function gableRoof(geo, cx, cy, tx, ty, along, across, ze, rise, k, wallK) {
    const P = (u, v, z) => w3(cx + tx * u - ty * v, cy + ty * u + tx * v, z), o = P(0, 0, ze);
    const r0 = P(-along, 0, ze + rise), r1 = P(along, 0, ze + rise);
    for (const sg of [1, -1]) geo.outQuad(P(-along, sg * across, ze), P(along, sg * across, ze), r1, r0, k, o);
    for (const su of [1, -1]) geo.outTri(P(su * along, across, ze), P(su * along, -across, ze), su > 0 ? r1 : r0, wallK, o);
  }
  // A terminal as a building (built by addBuilding, as any other): board-and-batten over a
  // fieldstone base, a standing-seam gable roof with deep eaves (the Teton Village timber office's
  // look, where the map has that type), the ridge along the line, a door and windows on its long
  // sides, none on the ends the cable runs into. A base station is two storeys with a gabled
  // entrance out of the front.
  function terminalBuilding(seg, p) {
    const { along, across, top } = Rail.terminalSize(seg, p), t = Rail.type(seg.railType);
    const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const design = {
      id: 'term', footprint: rect(-along, -across, along, across), frontSide: 0, floors: 2, floorHeight: top / 2, roof: 'gable', setback: 0,
      roofMaterial: 'standing-seam-metal', wallMaterial: 'board-and-batten', wallColor: '#7a5a3c', roofColor: '#3f4a40', trimColor: '#2f2a24', windowStyle: 'casement', features: [],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }, { side: 1, windows: false }, { side: 2, door: 0.3 }, { side: 3, windows: false }],
      sections: p.base ? [{ id: 'entry', name: 'Entrance', on: '', footprint: rect(-4.5, -across - 4.5, 4.5, -across + 0.2), floors: 1, floorHeight: 4.6, roof: 'gable', facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }, { side: 1, windows: false }, { side: 3, windows: false }] }] : [],
    };
    // the front (side 0, the door) faces out of the line's right-hand side
    const nx = p.ty, ny = -p.tx, lot = Object.assign({ id: 'term-lot' }, B.freeLot(design, p.x, p.y, [-nx, -ny]));
    const type = B.type('jtv-timber-office').id === 'jtv-timber-office' ? 'jtv-timber-office' : 'landmark';
    const b = { id: 'term-' + seg.id + '-' + Math.round(p.s), seed: seg.id + ':' + Math.round(p.s), buildingType: type };
    b.resolved = B.resolveWith(b, lot, design);
    if (b.resolved) Object.assign(b.resolved, { features: [], stoneBase: 1 });
    let low = Infinity;
    for (const q of (b.resolved && b.resolved.footprint) || []) low = Math.min(low, Tn.heightAt(q[0], q[1]));
    b._ground = Number.isFinite(low) ? low : p.ground;
    b._line = t.id;
    return b;
  }
  // A small station building (Rail.stationLayout's building) as a building: one storey in tile
  // cladding under a flat roof, glass doors front (to the town) and back (onto the platform),
  // windows down its long sides.
  function stationBuilding(L, z) {
    const sb = L.building, rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const design = {
      id: 'stn', footprint: rect(-sb.along, -sb.across, sb.along, sb.across), frontSide: 0, floors: 1, floorHeight: 4.2, roof: 'flat', setback: 0,
      roofMaterial: 'standing-seam-metal', wallMaterial: 'tile-cladding', wallColor: '#e8e2d4', roofColor: '#6b6f73', trimColor: '#4a4d50', windowStyle: 'picture', features: [],
      facadeRules: [{ side: 0, door: 0.5, doorType: 'double-glass' }, { side: 1, windows: false }, { side: 2, door: 0.5, doorType: 'double-glass' }, { side: 3, windows: false }],
    };
    const type = B.type(sb.type).id === sb.type ? sb.type : 'landmark';
    const b = { id: 'stn-' + L.seg + '-' + Math.round(L.s), seed: L.seg + ':' + Math.round(L.s), buildingType: type };
    // (a building sits in its lot by the type's setbacks: placed once, then moved by what it was off
    // so it stands on the layout's footprint, where the gates, canopy and forecourt are)
    let x = sb.x, y = sb.y;
    for (let k = 0; k < 2; k++) {
      const lot = Object.assign({ id: 'stn-lot' }, B.freeLot(design, x, y, sb.face));
      b.resolved = B.resolveWith(b, lot, design);
      if (!b.resolved) break;
      const c = P.centroid(b.resolved.footprint);
      x += sb.x - c[0];
      y += sb.y - c[1];
    }
    // on the ground, its floor at the platform's height (steps down from its front door)
    let low = Infinity;
    for (const q of sb.footprint) low = Math.min(low, Tn.heightAt(q[0], q[1]));
    if (!Number.isFinite(low)) low = z - 1;
    if (b.resolved) Object.assign(b.resolved, { features: [], foundation: U.r2(Math.max(0, z - low)) });
    b._ground = low;
    return b;
  }
  // Over a station building's front door (the tallest opening on its front, as drawn): a flat
  // canopy, and the station's name board (white, a band in the line's colour) along the wall top.
  function stationFront(geo, b, wins) {
    const { L, fz, ang, lineCol } = b._front, sb = L.building, fx = sb.face[0], fy = sb.face[1];
    let door = null;
    for (const w of wins) if (w.nx * fx + w.ny * fy > 0.9 && w.h >= 1.9 && (!door || w.z - w.h / 2 < door.z - door.h / 2 - 0.05 || (Math.abs(w.z - w.h / 2 - (door.z - door.h / 2)) < 0.05 && w.h > door.h))) door = w;
    const fp = b.resolved.footprint;
    let wx = sb.x + fx * sb.across, wy = sb.y + fy * sb.across, best = -Infinity;
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], c = fp[(i + 1) % fp.length], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, d = mx * fx + my * fy;
      if (d > best) (best = d), (wx = mx), (wy = my);
    }
    const dx = door ? door.x : wx, dy = door ? door.y : wy, top = door ? door.z + door.h / 2 : fz + 2.4;
    geo.box(dx + fx * 0.9, top + 0.35, -(dy + fy * 0.9), 2.2, 0.08, 0.9, ang, col(0x6b6f73));
    geo.box(wx + fx * 0.12, fz + 3.75, -(wy + fy * 0.12), 4.2, 0.38, 0.06, ang, col(0xf4f2ec));
    geo.box(wx + fx * 0.15, fz + 3.75, -(wy + fy * 0.15), 4.2, 0.07, 0.04, ang, lineCol);
  }
  // a station's building, as the 3D view builds it (the export writes it with the map's buildings):
  // null where there is none
  V3.stationBuildingFor = function (st) {
    const L = Rail.stationLayout(st), seg = Rail.seg(st.segment);
    if (!L || !L.building || !seg) return null;
    const prof = Tn.railProfile(seg), p = Rail.stationPos(st);
    const near = prof.reduce((best, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best));
    return stationBuilding(L, near.z + 1.0);
  };
  // A hashigami station's concourse (rail.js Rail.stationLayout's concourse) over the tracks at
  // platform level z: a floor slab, a glass band with a panel fascia over it, a roof; steel columns
  // down to the platforms; a stair up from each platform under a light roof, the line's colour
  // along the fascia
  function concourse(geo, L, z, lineK) {
    const C = L.concourse, fp = C.footprint, ang = Math.atan2(-L.ty, L.tx), zc = z + C.z;
    const panel = col(0xe6e3dc), glassK = col(0x3a4652), steel = col(0x8e9297), step = col(0x9a9894);
    const cx = fp.reduce((t, q) => t + q[0], 0) / 4, cy = fp.reduce((t, q) => t + q[1], 0) / 4;
    const la = Math.hypot(fp[1][0] - fp[0][0], fp[1][1] - fp[0][1]) / 2, lc = Math.hypot(fp[2][0] - fp[1][0], fp[2][1] - fp[1][1]) / 2;
    geo.box(cx, zc - 0.2, -cy, la, 0.2, lc, ang, col(0x9a9894)); // the floor
    railCity.push({ k: 'concourse', x: cx, y: cy, fp, z, zc, stairs: C.stairs, rise: C.z }); // (its mullions and stair nosings close up)
    geo.box(cx, zc + 1.3, -cy, la - 0.05, 1.3, lc - 0.05, ang, glassK); // the glass band
    geo.box(cx, zc + 3.0, -cy, la, 0.4, lc, ang, panel); // the fascia
    geo.box(cx, zc + 2.7, -cy, la + 0.03, 0.12, lc + 0.03, ang, lineK); // the line's colour along it
    geo.box(cx, zc + 3.45, -cy, la + 0.3, 0.05, lc + 0.3, ang, col(0x6b6f73)); // the roof
    for (const q of C.columns) cyl(geo, q[0], q[1], z, zc - 0.4, 0.22, 10, steel);
    for (const st of C.stairs) {
      const dx = st.top[0] - st.bottom[0], dy = st.top[1] - st.bottom[1], run = Math.hypot(dx, dy) || 1, n = Math.max(8, Math.round(C.z / 0.17));
      const sa = Math.atan2(-dy / run, dx / run), w = st.width / 2;
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n, x = st.bottom[0] + dx * f, y = st.bottom[1] + dy * f, h = (C.z * (k + 1)) / n;
        geo.box(x, z + h / 2, -y, run / n / 2 + 0.01, h / 2, w, sa, step); // each step, solid to the platform
      }
      for (const sg of [1, -1]) {
        const ox = (-dy / run) * (w + 0.05) * sg, oy = (dx / run) * (w + 0.05) * sg;
        beam(geo, [st.bottom[0] + ox, st.bottom[1] + oy, z + 1.0], [st.top[0] + ox, st.top[1] + oy, zc + 1.0], 0.04, 0.04, steel); // the handrails
        beam(geo, [st.bottom[0] + ox, st.bottom[1] + oy, z + 2.6], [st.top[0] + ox, st.top[1] + oy, zc + 2.4], 0.06, 0.06, steel); // the stair roof's edge
      }
      const mx = (st.top[0] + st.bottom[0]) / 2, my = (st.top[1] + st.bottom[1]) / 2;
      const P1 = (f, sg) => [st.bottom[0] + dx * f + (-dy / run) * (w + 0.3) * sg, st.bottom[1] + dy * f + (dx / run) * (w + 0.3) * sg];
      const q00 = P1(0, -1), q01 = P1(0, 1), q10 = P1(1, -1), q11 = P1(1, 1), rz0 = z + 2.65, rz1 = zc + 2.45, rk = col(0xcfd2d4);
      geo.quad(w3(q00[0], q00[1], rz0), w3(q10[0], q10[1], rz1), w3(q11[0], q11[1], rz1), w3(q01[0], q01[1], rz0), rk);
      geo.quad(w3(q01[0], q01[1], rz0), w3(q11[0], q11[1], rz1), w3(q10[0], q10[1], rz1), w3(q00[0], q00[1], rz0), rk);
      void mx; void my;
    }
  }
  // Ticket gates: a row of waist-high grey cabinets across the door onto the platform, each with a
  // dark top and a lit panel at the ends.
  function ticketGates(geo, L, z) {
    const sb = L.building, ang = Math.atan2(-L.ty, L.tx), body = col(0xc9cdd2), top = col(0x2b2e31), lit = col(0x3fa36b);
    for (const g of L.gates) {
      geo.box(g.x, z + 0.5, -g.y, 0.18, 0.5, 0.65, ang, body);
      geo.box(g.x, z + 1.02, -g.y, 0.2, 0.02, 0.67, ang, top);
      for (const e of [1, -1]) geo.box(g.x + L.nx * sb.side * 0.6 * e, z + 0.85, -(g.y + L.ny * sb.side * 0.6 * e), 0.19, 0.1, 0.06, ang, lit);
    }
  }
  // geo: the plain rail mesh (the terminals' bays); ag: the parts that give way to the close level
  // (js/closeup.js) by their anchors: cable, towers, cabins. Each is recorded in aerialRecs for it.
  function aerialLine(geo, ag, seg, terminals) {
    const kind = Rail.type(seg.railType).every ? 'gondola' : 'tram', at = (x, y) => (ag.anchor = [x, -y]), plain = geo;
    const t = Rail.type(seg.railType), sup = Rail.aerialSupports(seg), g = Rail.geo(seg), o = t.width / 2, lineCol = col(Rail.colorOf(seg));
    const sag = (L) => L * (t.every ? 0.02 : 0.035);
    // the cable on side sg, `s` metres along the segment: [x, y, z]
    const cableAt = (s0, sg) => {
      let i = 0;
      while (i < sup.length - 2 && s0 > sup[i + 1].s) i++;
      const a = sup[i], b = sup[i + 1], L = b.s - a.s || 1, f = U.clamp((s0 - a.s) / L, 0, 1), p = G.polyAt(g.poly, g.cum, s0);
      return [p.x - p.ty * o * sg, p.y + p.tx * o * sg, a.z + (b.z - a.z) * f - 4 * sag(L) * f * (1 - f)];
    };
    // the cables: each span in short straight pieces along its curve
    for (let i = 0; i < sup.length - 1; i++) {
      const a = sup[i], b = sup[i + 1], n = Math.max(2, Math.min(16, Math.ceil((b.s - a.s) / 12)));
      for (const sg of [1, -1]) {
        let prev = cableAt(a.s, sg);
        const pts = [prev], m = Math.max(n * 3, 8);
        for (let k = 1; k <= n; k++) {
          const q = cableAt(a.s + ((b.s - a.s) * k) / n, sg);
          at((prev[0] + q[0]) / 2, (prev[1] + q[1]) / 2);
          beam(ag, prev, q, 0.14, 0.14, AERIAL.cable);
          prev = q;
        }
        for (let k = 1; k <= m; k++) pts.push(cableAt(a.s + ((b.s - a.s) * k) / m, sg));
        aerialRecs.cables.push({ kind, pts });
      }
    }
    for (const p of sup) {
      const ang = Math.atan2(-p.ty, p.tx), H = p.z - p.ground;
      if (p.kind === 'terminal') {
        // a terminal is a building (terminalBuilding): here, only the dark bays the cable runs into
        // at each end and the bullwheels in them
        const { along } = Rail.terminalSize(seg, p);
        for (const su of [1, -1]) plain.box(p.x + p.tx * (along + 0.05) * su, p.z, -(p.y + p.ty * (along + 0.05) * su), 0.06, 1.6, o + 1.6, ang, AERIAL.cabinGlass);
        for (const sg of [1, -1]) plain.box(p.x - p.ty * o * sg, p.z, -(p.y + p.tx * o * sg), 1.6, 0.25, 1.6, ang, AERIAL.wheel);
        terminals.push(terminalBuilding(seg, p));
        continue;
      }
      at(p.x, p.y);
      aerialRecs.towers.push({ kind, x: p.x, y: p.y, ground: p.ground, z: p.z, tx: p.tx, ty: p.ty, o });
      geo = ag;
      if (t.every) {
        // a gondola tower: one steel tube, a crossarm, a sheave train under each cable
        geo.box(p.x, p.ground + (H - 0.6) / 2, -p.y, 0.5, (H - 0.6) / 2 + 0.3, 0.5, ang, AERIAL.tower);
        geo.box(p.x, p.ground - 0.2, -p.y, 1.2, 0.5, 1.2, ang, AERIAL.stone); // the footing
        geo.box(p.x, p.z - 0.6, -p.y, 0.35, 0.3, o + 0.6, ang, AERIAL.tower);
        for (const sg of [1, -1]) geo.box(p.x - p.ty * o * sg, p.z - 0.2, -(p.y + p.tx * o * sg), 1.8, 0.18, 0.22, ang, AERIAL.wheel);
      } else {
        // a tram tower: four legs leaning in from a wide base to the head, braced across
        const bw = Math.max(3, H * 0.16), tw = 1.2, legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
        const pt = (u, v, z) => [p.x + p.tx * u - p.ty * v, p.y + p.ty * u + p.tx * v, z];
        for (const [su, sv] of legs) beam(geo, pt(su * bw, sv * bw, p.ground - 0.5), pt(su * tw, sv * tw, p.z - 1), 0.4, 0.4, AERIAL.tower);
        for (const f of [0.3, 0.6]) {
          const w = bw + (tw - bw) * f, z = p.ground + (p.z - 1 - p.ground) * f;
          for (const [a, b] of [[[1, 1], [1, -1]], [[-1, 1], [-1, -1]], [[1, 1], [-1, 1]], [[1, -1], [-1, -1]]]) beam(geo, pt(a[0] * w, a[1] * w, z), pt(b[0] * w, b[1] * w, z), 0.22, 0.22, AERIAL.tower);
        }
        geo.box(p.x, p.z - 0.9, -p.y, tw + 0.3, 0.35, o + 1, ang, AERIAL.tower); // the head across both cables
        for (const sg of [1, -1]) geo.box(p.x - p.ty * o * sg, p.z - 0.3, -(p.y + p.tx * o * sg), 2.6, 0.3, 0.3, ang, AERIAL.wheel); // saddles
      }
    }
    // the cabins
    const [cl, cw, ch] = t.cabin, hang = t.every ? 1.6 : 3.2;
    geo = ag;
    const cabin = (s0, sg) => {
      const c = cableAt(s0, sg), p = G.polyAt(g.poly, g.cum, s0), ang = Math.atan2(-p.ty, p.tx), zt = c[2] - hang;
      // (the cable's slope there, so the close level's grip sits along it)
      const c2 = cableAt(Math.min(g.len, s0 + 1), sg), slope = c2[2] - c[2];
      at(c[0], c[1]);
      aerialRecs.cabins.push({ kind, x: c[0], y: c[1], z: c[2], tx: p.tx, ty: p.ty, nx: -p.ty * sg, ny: p.tx * sg, slope, color: lineCol, size: t.cabin, hang });
      geo.box(c[0], c[2] - hang / 2, -c[1], 0.06, hang / 2, 0.06, ang, AERIAL.cable); // the hanger
      if (!t.every) geo.box(c[0], c[2] - 0.2, -c[1], 1.6, 0.3, 0.35, ang, AERIAL.wheel); // the carriage on the cable
      geo.box(c[0], zt - 0.12, -c[1], cl * 0.35, 0.12, cw * 0.35, ang, AERIAL.roof); // the roof
      geo.box(c[0], zt - 0.24 - ch * 0.22, -c[1], cl / 2 + 0.02, ch * 0.22, cw / 2 + 0.02, ang, AERIAL.cabinGlass); // the window band
      geo.box(c[0], zt - 0.24 - ch * 0.5 - ch * 0.22, -c[1], cl / 2, ch * 0.28 + 0.01, cw / 2, ang, lineCol);
    };
    const end0 = sup[0].kind === 'terminal' ? 12 : 0, end1 = g.len - (sup[sup.length - 1].kind === 'terminal' ? 12 : 0);
    const inStation = (s0) => sup.some((p) => p.kind === 'terminal' && Math.abs(p.s - s0) < 12);
    if (t.every) {
      for (const sg of [1, -1]) for (let s0 = end0 + (sg > 0 ? 0 : t.every / 2); s0 < end1; s0 += t.every) if (!inStation(s0)) cabin(s0, sg);
    } else if (end1 - end0 > 40) {
      // the two cars, one each way: placed where they pass, a little either side of the middle
      cabin(end0 + (end1 - end0) * 0.38, 1);
      cabin(end0 + (end1 - end0) * 0.62, -1);
    }
  }
  // ---- signature transport (PACK_AUDIT.md step 3) --------------------------------------------------
  // A pack names its own in biome.transit: {entrance, car, streetcar}. Subway stations under the
  // street get an entrance on the nearest sidewalk in the pack's style; trains stand at the other
  // stations (and one runs on any long stretch between them); streetcar lines get a trolley wire.
  // Elsewhere the plain ones: a stair under a line-coloured pylon, steel cars, a modern light-rail car.
  const TRANSIT_CARS = {
    // len, wid, hgt in metres; doors a side
    steel: { len: 20, wid: 3.0, hgt: 3.6, body: 0xb9bdc2, roof: 0x8d9196, doors: 4 },
    nyc: { len: 18.4, wid: 3.05, hgt: 3.65, body: 0xb9bdc2, roof: 0x7d8186, doors: 4 }, // a stainless R-car
    boston: { len: 21, wid: 3.05, hgt: 3.6, body: 0xc4c7cb, roof: 0x8d9196, doors: 3 },
    dc: { len: 22.9, wid: 3.1, hgt: 3.6, body: 0xa8a297, roof: 0x5e5a52, doors: 3 }, // Metro's bronze-grey cars
    chicago: { len: 14.6, wid: 2.8, hgt: 3.6, body: 0xbfc3c8, roof: 0x8d9196, doors: 2 }, // an L car
    // New Orleans' Perley Thomas streetcar: olive green, red trim, cream sashes, a clerestory roof and a trolley pole
    perley: { len: 14.6, wid: 2.6, hgt: 3.45, body: 0x2f5636, trim: 0xb8382a, sash: 0xd9c9a0, roof: 0x5a3a30, doors: 2, clerestory: true, pole: true },
    // San Francisco's cable car: short, maroon with cream sashes and a gold-lined belt, a clerestory
    // roof, open at the ends, no pole (it grips a cable under the street)
    cable: { len: 8.6, wid: 2.45, hgt: 3.2, body: 0x7a2228, trim: 0xd9b24a, sash: 0xe8dcc0, roof: 0x4a3a32, doors: 2, clerestory: true },
    lrv: { len: 28, wid: 2.65, hgt: 3.5, body: 0xecece8, roof: 0x9a9da2, doors: 4, joint: true, pantograph: true },
    // a Northeast mill city's trolley: a streamlined PCC car, cream with a green belt, a trolley pole
    pcc: { len: 14.2, wid: 2.7, hgt: 3.25, body: 0xe3d6b0, trim: 0x2f6a45, roof: 0x6f7375, doors: 2, pole: true },
    // the Northwest's light rail: a white low-floor articulated car with a blue stripe, a pantograph
    max: { len: 28, wid: 2.65, hgt: 3.5, body: 0xeceae4, trim: 0x2a5fa8, roof: 0x9a9da2, doors: 4, joint: true, pantograph: true },
    // farm country's grain train: a diesel at the head of a string of covered hoppers (freight lines)
    hopper: { len: 17.7, wid: 3.1, hgt: 4.3, body: 0xa99c84, roof: 0x8f8879, doors: 0, freight: true, loco: true, locoBody: 0x2b4a6b },
    coach: { len: 26, wid: 3.2, hgt: 4.6, body: 0xb9bdc2, roof: 0x8d9196, doors: 2 },
    // a Tokyo private line's commuter car (TOKYO_PACKS_PLAN.md phase 1b): 20 m, four doors a side,
    // a painted body (one of `bodies`, seeded by the line) with the line's colour as its stripe, a
    // pantograph on every other car; six to a train (`cars`)
    // Tokyo's last streetcar line (TOKYO_PACKS_PLAN.md phase 2, the old low city): a short single
    // car, 13 m by 2.2 m, cream with a rose belt, two doors a side and a single-arm pantograph
    toden: { len: 13, wid: 2.2, hgt: 3.7, body: 0xede7d6, trim: 0xc8577a, roof: 0x8f9396, doors: 2, pantograph: true },
    // Tokyo's loop and through commuter lines (phase 6): a 20 m stainless car 2.95 m wide, the line's
    // colour as a stripe at the window band, four doors a side, a pantograph on every other car
    'jp-commuter': { len: 20, wid: 2.95, hgt: 4.05, body: 0xc4c8cc, roof: 0x9a9da2, doors: 4, pantograph: 'alternate', cars: 6 },
    // Tokyo's subway (phase 6): 20 m by 2.8 m, stainless or white with the line's colour band, four
    // doors, six to a train
    'tokyo-metro': { len: 20, wid: 2.8, hgt: 4.0, body: 0xd2d5d8, bodies: [0xd2d5d8, 0xeeeeea], roof: 0x9a9da2, doors: 4, cars: 6 },
    // the bay's rubber-tyred guideway (phase 6, on a Tokyo Bayside light-rail line): short rounded
    // white cars with wide windows, six to a set, no pantograph (it takes power from the guideway)
    agt: { len: 9, wid: 2.5, hgt: 3.3, body: 0xf2f2ee, trim: 0x2f8fc8, roof: 0xd8dadc, doors: 2, cars: 6 },
    // Naha's straddle-beam monorail (OKINAWA_PACKS_PLAN.md phase 3): two-car sets of 14.7 m cars
    // 2.98 m wide, grey above and red below, a dark skirt down over the beam hiding the rubber tyres
    // (`straddle`: no bogies, it rides the beam, view3d monorailLine)
    monorail: { len: 14.7, wid: 2.98, hgt: 3.4, body: 0xc9cdd1, trim: 0xc0282d, roof: 0x8d9196, doors: 2, straddle: true, cars: 2 },
    'jp-private': { len: 20, wid: 2.8, hgt: 4.0, body: 0xe9e4d6, bodies: [0xe9e4d6, 0xf1f1ee, 0xc9cdd2, 0x3d6fa8], roof: 0x9a9da2, doors: 4, pantograph: 'alternate', cars: 6 },
  };
  Object.assign(V3, { TRANSIT_CARS });
  // the pack's transit where a point stands: the pack of the nearest street (as its lamps), else of the lot there
  // the pack's transit where a point stands (rail.js Rail.transitAt: the nearest street's pack, else the lot's)
  const transitOf = (x, y) => Rail.transitAt(x, y);

  // a point on a track's profile at s along it
  function profAt(prof, s) {
    let i = 0;
    while (i < prof.length - 2 && prof[i + 1].s < s) i++;
    const a = prof[i], b = prof[i + 1] || a, f = b.s > a.s ? U.clamp((s - a.s) / (b.s - a.s), 0, 1) : 0;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, tunnel: a.tunnel && b.tunnel };
  }
  // One car from s0 to s1 along the track (rail top dz above the profile): its body, a window band,
  // a stripe in the line's colour, doors, a roof, bogies; a streetcar's clerestory and trolley pole,
  // a light-rail car's pantograph and joint; the first coach of a commuter train is its locomotive.
  // (a passenger car folds away near the camera, by its anchor in railFold, the rail build's
  // anchored geometry, and the close level draws its own: js/close-props.js 'car')
  let railFold = null;
  function railCar(geo, prof, s0, s1, dz, st, lineK, lead, off = 0, idx = 0, tail = false) {
    const a = profAt(prof, s0), b = profAt(prof, s1);
    if (a.tunnel || b.tunnel) return;
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L < 4) return;
    const tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, nx = -ty, ny = tx, ang = Math.atan2(-ty, tx);
    const cx = (a.x + b.x) / 2 + nx * off, cy = (a.y + b.y) / 2 + ny * off, z0 = (a.z + b.z) / 2 + dz, W = st.wid / 2, Hh = st.hgt; // (off: the track's centre, across the line)
    if (railFold && !lowDetail && !st.freight) {
      railFold.anchor = [cx, -cy];
      const body = col(st.body);
      railCity.push({ k: 'car', mono: !!st.straddle, x: cx, y: cy, z0, t: [tx, ty], L, W, H: Hh, body, roof: col(st.roof), stripe: col(st.trim || lineK), trim: st.trim ? col(st.trim) : null, sash: st.sash ? col(st.sash) : null, doors: st.doors, clerestory: !!st.clerestory, pole: !!st.pole, joint: !!st.joint, panto: !!(st.pantograph && (st.pantograph !== 'alternate' || idx % 2 === 1)), cabA: lead, cabB: tail, idx });
      try { railCarBody(railFold, L, tx, ty, nx, ny, ang, cx, cy, z0, W, Hh, st, lineK, lead, idx); } finally { railFold.anchor = null; }
      return;
    }
    railCarBody(geo, L, tx, ty, nx, ny, ang, cx, cy, z0, W, Hh, st, lineK, lead, idx);
  }
  function railCarBody(geo, L, tx, ty, nx, ny, ang, cx, cy, z0, W, Hh, st, lineK, lead, idx) {
    const body = st.loco && lead ? (st.locoBody ? col(st.locoBody) : lineK) : col(st.body), dark = col(0x1d2024), glass = col(0x26323c), roof = col(st.roof);
    const at = (u, v) => [cx + tx * u + nx * v, cy + ty * u + ny * v];
    const box = (u, v, z, hu, hz, hv, k) => { const c = at(u, v); geo.box(c[0], z, -c[1], hu, hz, hv, ang, k); };
    if (st.straddle) {
      // a monorail car: a skirt 1.6 m down from the floor over both sides of the beam, the body red below the windows
      box(0, 0, z0 + 0.25, L / 2 - 0.25, 0.8, W - 0.06, col(0x2a2c30));
      box(0, 0, z0 + 1.5, L / 2 + 0.01, 0.45, W + 0.01, col(st.trim || st.body));
    } else {
      for (const u of [-L / 2 + 2.6, L / 2 - 2.6]) box(u, 0, z0 + 0.45, 1.3, 0.35, W - 0.35, dark); // the bogies
      box(0, 0, z0 + 0.95, L / 2 - 0.4, 0.15, W - 0.2, dark); // the underframe
    }
    box(0, 0, z0 + 1.05 + (Hh - 1.3) / 2, L / 2, (Hh - 1.3) / 2, W, body); // the body
    if (st.freight) {
      if (lead) {
        // the locomotive: a cab at the front, windows round it, a yellow-striped frame, a roof of fans
        const fu = L / 2 - 2.2;
        box(fu, 0, z0 + Hh - 1.05, 0.9, 0.42, W + 0.02, glass);
        box(L / 2 + 0.01, 0, z0 + Hh - 1.05, 0.02, 0.42, W - 0.4, glass);
        box(0, 0, z0 + 1.25, L / 2, 0.08, W + 0.03, col(0xd9b23a));
        for (let u = -L / 2 + 2; u < fu - 1.5; u += 2.2) box(u, 0, z0 + Hh + 0.08, 0.7, 0.1, W * 0.5, dark);
      } else {
        // a covered hopper: ribs down its sides, a hatch walk along the roof, three chutes under it
        for (let u = -L / 2 + 0.9; u <= L / 2 - 0.9; u += 1.6) box(u, 0, z0 + 1.05 + (Hh - 1.3) / 2, 0.05, (Hh - 1.3) / 2 - 0.05, W + 0.04, shadeRgb(body, 0.85));
        box(0, 0, z0 + Hh + 0.05, L / 2 - 0.8, 0.06, 0.35, dark);
        for (const u of [-L / 3, 0, L / 3]) box(u, 0, z0 + 0.75, 1.2, 0.35, W - 0.5, shadeRgb(body, 0.8));
      }
      box(0, 0, z0 + Hh - 0.12, L / 2 - 0.15, 0.08, W - 0.05, roof);
      return;
    }
    const wz0 = z0 + 1.95, wz1 = z0 + Math.min(2.85, Hh - 0.55);
    box(0, 0, (wz0 + wz1) / 2, L / 2 - 0.5, (wz1 - wz0) / 2, W + 0.02, st.sash ? col(st.sash) : glass); // the window band
    if (st.sash) for (let u = -L / 2 + 1; u <= L / 2 - 1; u += 0.9) box(u, 0, (wz0 + wz1) / 2 + 0.05, 0.33, (wz1 - wz0) / 2 - 0.12, W + 0.035, glass); // the sashes' glass
    box(0, 0, wz0 - 0.22, L / 2 - 0.1, 0.07, W + 0.03, col(st.trim || lineK)); // a stripe
    if (st.trim) box(0, 0, z0 + 1.2, L / 2, 0.06, W + 0.03, col(st.trim));
    for (const s of [-1, 1]) box(s * (L / 2 + 0.01), 0, (wz0 + wz1) / 2, 0.02, (wz1 - wz0) / 2, W - 0.35, glass); // the end windows
    for (let d = 0; d < st.doors; d++) {
      const u = -L / 2 + (L * (d + 0.5)) / st.doors;
      for (const s of [-1, 1]) box(u, s * (W + 0.03), z0 + 1.1 + (Hh - 1.75) / 2, 0.65, (Hh - 1.75) / 2, 0.02, shadeRgb(body, 0.78)); // a door each side
    }
    box(0, 0, z0 + Hh - 0.2, L / 2 - 0.15, 0.12, W - 0.08, roof);
    if (st.clerestory) box(0, 0, z0 + Hh + 0.05, L / 2 - 1.6, 0.18, W * 0.45, roof);
    if (st.joint) box(0, 0, z0 + 1.05 + (Hh - 1.3) / 2, 0.35, (Hh - 1.3) / 2 - 0.05, W + 0.04, dark);
    const wireZ = z0 + 5.6;
    if (st.pole) {
      // the trolley pole: from a base on the roof at the back, sloping up to the wire
      const p0 = at(-L / 2 + 2.2, 0), p1 = at(-L / 2 + 6.4, 0);
      beam(geo, [p0[0], p0[1], z0 + Hh + 0.25], [p1[0], p1[1], wireZ - 0.05], 0.07, 0.07, dark);
    }
    if (st.pantograph && (st.pantograph !== 'alternate' || idx % 2 === 1)) {
      const p0 = at(-1.2, 0), p1 = at(0, 0), p2 = at(1.2, 0);
      beam(geo, [p0[0], p0[1], z0 + Hh], [p1[0], p1[1], wireZ - 0.1], 0.05, 0.05, dark);
      beam(geo, [p2[0], p2[1], z0 + Hh], [p1[0], p1[1], wireZ - 0.1], 0.05, 0.05, dark);
      box(0, 0, wireZ - 0.08, 0.15, 0.03, 0.8, dark);
    }
  }
  // a train of n cars standing with its middle at s (gaps of 0.9 m between cars)
  function railTrain(geo, prof, s, n, dz, st, lineK, off = 0) {
    const total = trainLen(st, n), end = prof[prof.length - 1].s;
    let s0 = U.clamp(s - total / 2, 0, Math.max(0, end - total));
    const from = s0;
    for (let i = 0; i < n; i++, s0 += st.len + 0.9) railCar(geo, prof, s0, Math.min(end, s0 + st.len), dz, st, lineK, i === 0, off, i, i === n - 1);
    return [from, Math.min(end, from + total)];
  }
  const trainLen = (st, n) => n * st.len + (n - 1) * 0.9;
  // ---- the monorail (OKINAWA_PACKS_PLAN.md phase 3) --------------------------------------------------
  // A straddle-beam line: a concrete beam per track (Rail.BEAM, its top the track's height), on
  // T-shaped piers (Rail.monorailPiers): a column in the median, a cap across under both beams. A car
  // stands with its floor 0.25 m over the beam (MONO_DZ: the car's rail-top datum, railCar's z0).
  const MONO = { beam: col(0xb4b2aa), pier: col(0xa9a79f), roof: col(0xe6e6e2), wall: col(0xd8d6ce), glass: col(0x5a7482), steel: col(0x6f787d), yellow: col(0xe2b81f) };
  const MONO_DZ = -0.8;
  function monorailLine(geo, seg, tstats) {
    const prof = Tn.railProfile(seg), fr = frames(prof), spec = Rail.spec(seg), tracks = Rail.trackOffsets(spec), Bm = Rail.BEAM, hw = Bm.wide / 2, k = MONO.beam;
    for (const c of tracks) {
      side(geo, fr, c + hw, -Bm.deep, 0, k);
      side(geo, fr, c - hw, -Bm.deep, 0, k);
      strip(geo, fr, c - hw, c + hw, 0, shadeRgb(k, 1.06));
      strip(geo, fr, c - hw, c + hw, -Bm.deep, shadeRgb(k, 0.78));
      caps(geo, fr, c - hw, c + hw, -Bm.deep, 0, k);
    }
    const reach = Math.max(...tracks.map(Math.abs)) + hw + 0.45;
    const piers = [];
    for (const p of Rail.monorailPiers(seg)) {
      const q = profAt(prof, p.s), g = Tn.heightAt(p.x, p.y), capTop = q.z - Bm.deep, ang = Math.atan2(-p.ty, p.tx);
      if (capTop - g < 1.6) continue; // (down where the beam meets the ground: no pier)
      geo.box(p.x, capTop - 0.6, -p.y, 0.8, 0.6, reach, ang, MONO.pier); // the cap, across under the beams
      geo.box(p.x, capTop - 1.45, -p.y, 0.75, 0.25, Math.min(reach, 1.6), ang, shadeRgb(MONO.pier, 0.94)); // a haunch under it
      geo.box(p.x, (capTop - 1.7 + g) / 2, -p.y, 0.7, (capTop - 1.7 - g) / 2, 0.85, ang, MONO.pier); // the column
      geo.box(p.x, g + 0.03, -p.y, 1.3, 0.05, 1.4, ang, shadeRgb(MONO.pier, 0.85)); // its footing, flush with the road
      piers.push({ seg: seg.id, x: p.x, y: p.y, s: p.s, cap: U.r2(capTop), ground: U.r2(g) });
      if (!lowDetail) railCity.push({ k: 'mono-pier', x: p.x, y: p.y, t: [p.tx, p.ty], cap: capTop, g, deep: Bm.deep, hw, tracks }); // (its bearings, joints and downpipe close up)
    }
    // a train out on a long stretch with no station
    const len = prof[prof.length - 1].s, stOn = D.list('rail.stations').filter((x) => x.segment === seg.id);
    const mid = profAt(prof, len / 2), cs = len > 120 && !stOn.length ? carStyleAt(seg, mid.x, mid.y) : null;
    if (cs) {
      const span = railTrain(geo, prof, len / 2, carsOf(cs, seg), MONO_DZ, cs, col(Rail.colorOf(seg)), tracks[tracks.length - 1]);
      tstats.spans.push({ seg: seg.id, span });
      tstats.trains.push({ style: styleName(cs), cars: carsOf(cs, seg), at: 'line', s: len / 2, seg: seg.id });
    }
    const m = (tstats.monorail = tstats.monorail || { beams: 0, piers: [], stations: [] });
    m.beams += tracks.length;
    m.piers.push(...piers);
  }
  // A monorail station, straddling the street up on the beams: a platform outside each beam under
  // one long roof, the concourse box under the platforms (open down the middle where the cars'
  // skirts ride the beams), two columns in the median, and a stair down each side to the pavement.
  function monorailStation(geo, st, p, seg, tstats) {
    const L = Rail.monorailStation(st);
    if (!L) return;
    const prof = Tn.railProfile(seg), s = st.at * Rail.geo(seg).len, q = profAt(prof, s), tracks = Rail.trackOffsets(Rail.spec(seg)), lineK = col(Rail.colorOf(seg));
    const cs = carStyleAt(seg, p.x, p.y), cars = cs ? carsOf(cs, seg) : 2, { half, pIn, pOut, walk } = L, pw = pOut - pIn;
    const nx = L.nx, ny = L.ny, ang = Math.atan2(-L.ty, L.tx), tz = q.z, floor = tz + MONO_DZ + 1.05;
    const at = (a, o) => [L.x + L.tx * a + nx * o, L.y + L.ty * a + ny * o];
    const box = (a, o, z, ha, hz, ho, k) => { const c = at(a, o); geo.box(c[0], z, -c[1], ha, hz, ho, ang, k); };
    const mid = tz - Rail.BEAM.deep - 0.15, cBot = mid - 4.0, g = Tn.heightAt(L.x, L.y);
    if (cBot - g < 2.5) return; // (too low for a concourse under it)
    for (const sg of [1, -1]) {
      box(0, sg * (pIn + pw / 2), (floor + cBot) / 2, half, (floor - cBot) / 2, pw / 2, MONO.wall); // the platform block, down to the concourse's floor
      box(0, sg * (pIn + 0.3), floor + 0.005, half - 0.5, 0.01, 0.15, MONO.yellow); // the tactile strip
      box(0, sg * (pIn + 0.05), floor + 0.65, half - 0.5, 0.65, 0.03, MONO.glass); // platform screen doors' glass
      box(0, sg * (pOut - 0.05), floor + 1.6, half, 1.6, 0.04, MONO.glass); // the glazed outer wall
      box(0, sg * (pOut + 0.02), (floor + cBot) / 2 + 0.6, half + 0.02, 0.45, 0.02, lineK); // a band in the line's colour
      box(0, sg * (pOut + 0.02), cBot + 1.6, half + 0.02, 0.9, 0.025, MONO.glass); // the concourse's windows
      for (let a = -half + 3; a <= half - 3 + 0.01; a += (2 * half - 6) / Math.max(1, Math.round((2 * half - 6) / 10))) box(a, sg * (pOut - 0.45), floor + 2.3, 0.15, 2.3, 0.15, MONO.steel); // the roof's columns
      box(0, sg * (pOut + 0.55), floor + 4.45, half, 0.3, 0.06, lineK); // the roof's fascia
    }
    box(0, 0, (mid + cBot) / 2, half, (mid - cBot) / 2, pIn, MONO.wall); // the concourse under the trackway
    box(0, 0, floor + 4.65, half + 0.4, 0.16, pOut + 0.6, MONO.roof); // the roof
    box(0, 0, floor + 4.9, half - 1, 0.1, pOut * 0.55, MONO.roof); // a raised spine
    for (const a of [-half + 5, half - 5]) box(a, 0, (cBot + g) / 2, 1.1, (cBot - g) / 2, 1.0, MONO.pier); // the columns in the median
    // each side's walkway out over the carriageway at the concourse's floor, then a stair down along the pavement
    const stairs = [];
    for (const qs of L.stairs) {
      const sg = qs.side, a = qs.a, wo = (pOut + walk) / 2, wh = (walk - pOut) / 2 + 0.7, gw = Tn.heightAt(...at(a, sg * walk));
      box(a, sg * wo, cBot - 0.25, 1.2, 0.25, wh, MONO.wall); // the walkway's deck
      for (const e of [-1, 1]) box(a + e * 1.15, sg * wo, cBot + 0.55, 0.05, 0.55, wh, MONO.glass); // its glass sides
      box(a, sg * wo, cBot + 2.6, 1.3, 0.08, wh, MONO.roof); // its roof
      const H = cBot - gw, n = Math.max(4, Math.round(H / 0.17)), run = Math.min(0.29, (Rail.MONO_STAIR_RUN - 1.2) / n), wdt = 0.75;
      for (let i = 0; i < n; i++) {
        const u = a + qs.dir * (1.2 + run * (i + 0.5)), z = cBot - (H * (i + 1)) / n, zb = Math.max(gw, z - 0.6);
        box(u, sg * walk, (z + zb) / 2, run / 2, Math.max(0.04, (z - zb) / 2), wdt, MONO.wall);
      }
      for (const e of [-1, 1]) {
        const c0 = at(a + qs.dir * 1.2, sg * walk + e * (wdt + 0.05)), c1 = at(a + qs.dir * (1.2 + run * n), sg * walk + e * (wdt + 0.05));
        beam(geo, [c0[0], c0[1], cBot + 0.95], [c1[0], c1[1], gw + 0.95], 0.06, 0.06, MONO.steel); // the handrails
      }
      const foot = at(a + qs.dir * (1.2 + run * n), sg * walk);
      stairs.push({ x: U.r2(foot[0]), y: U.r2(foot[1]), walk: U.r2(walk) });
    }
    const m = (tstats.monorail = tstats.monorail || { beams: 0, piers: [], stations: [] });
    if (!lowDetail) railCity.push({ k: 'mono-station', x: L.x, y: L.y, t: [L.tx, L.ty], n: [nx, ny], half, pIn, pOut, floor, cBot, line: lineK }); // (its doors, benches and boards close up)
    m.stations.push({ st: st.id, x: L.x, y: L.y, floor: U.r2(floor - g), concourse: U.r2(cBot - g), half: U.r2(half), pIn: U.r2(pIn), stairs });
    if (cs) {
      const span = railTrain(geo, prof, s, cars, MONO_DZ, cs, lineK, tracks[0]);
      tstats.spans.push({ seg: seg.id, span, station: st.id });
      tstats.trains.push({ style: styleName(cs), cars, at: 'station' });
    }
  }

  // A streetcar line's trolley wire: a contact wire 5.6 m over the rails, hung from arms on poles
  // at the side every 30 m or so.
  // Is this street track in a neutral ground: seg.trackbed, else most of it lies down the middle
  // of a road with a median 6 m or wider (well in from its kerbs)?
  function grassBed(seg) {
    if (seg.trackbed) return seg.trackbed === 'grass';
    const R = MB.roads, g = Rail.geo(seg);
    if (!R || !g || !g.len) return false;
    const wide = D.list(R.SEGS).filter((s) => (R.type(s).median || 0) >= 6);
    if (!wide.length) return false;
    let hits = 0;
    const n = 5;
    for (let i = 0; i < n; i++) {
      const p = G.polyAt(g.poly, g.cum, (g.len * (i + 0.5)) / n);
      for (const s of wide) {
        const rg = R.geo(s), b = rg.bbox, m = R.type(s).median;
        if (p.x < b[0] - m || p.x > b[2] + m || p.y < b[1] - m || p.y > b[3] + m) continue;
        if (G.nearestOnPoly(rg.poly, p.x, p.y).d < m / 2 - 1.5) {
          hits++;
          break;
        }
      }
    }
    return hits >= 3;
  }
  function trolleyWire(geo, prof, dz, half) {
    const wire = col(0x232528), pole = col(0x3a3f3a);
    for (let i = 0; i + 1 < prof.length; i++) {
      const a = prof[i], b = prof[i + 1];
      if (a.tunnel || b.tunnel) continue;
      beam(geo, [a.x, a.y, a.z + dz + 5.6], [b.x, b.y, b.z + dz + 5.6], 0.025, 0.025, wire);
    }
    const end = prof[prof.length - 1].s;
    for (let s = 12; s < end - 6; s += 30) {
      const p = profAt(prof, s), q = profAt(prof, Math.min(end, s + 1));
      if (p.tunnel) continue;
      const l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l, ny = (q.x - p.x) / l, o = half + 1.4;
      const px = p.x + nx * o, py = p.y + ny * o, zg = p.z;
      cyl(geo, px, py, zg, zg + 6.6, 0.09, 6, pole);
      beam(geo, [px, py, zg + 6.1], [p.x, p.y, zg + dz + 5.75], 0.05, 0.05, pole); // the arm reaching over
      beam(geo, [px, py, zg + 6.5], [p.x, p.y, zg + dz + 5.75], 0.02, 0.02, wire); // and its stay
    }
  }
  // An underground station's entrance on the nearest sidewalk, in its pack's style:
  //   nyc: a stair down through the sidewalk behind green iron railings, two green globe lamps at its head;
  //   boston: a small head house (granite base, dark glass, a green copper hip roof) and the round T sign;
  //   dc: an escalator well under a curved bronze-and-glass canopy, granite parapets, the brown pylon
  //       with the lines' colour bands;
  //   chicago: a stair behind dark railings under a blue sign post;
  //   else: a stair behind steel railings under a pylon in the line's colour.
  function stationEntrance(geo, lamps, st, p, lineK) {
    let best = null;
    for (const seg of D.list(R.SEGS)) {
      const g = R.geo(seg);
      if (!g || g.bbox[0] > p.x + 80 || g.bbox[2] < p.x - 80 || g.bbox[1] > p.y + 80 || g.bbox[3] < p.y - 80) continue;
      const q = G.nearestOnPoly(g.poly, p.x, p.y);
      if (!best || q.d < best.q.d) best = { seg, q, g };
    }
    if (!best || best.q.d > 70) return null;
    const { seg, q, g } = best, d = R.dims(seg);
    const sq = g.cum[q.i] + q.f * ((g.cum[q.i + 1] || g.cum[q.i]) - g.cum[q.i]), at = G.polyAt(g.poly, g.cum, U.clamp(sq, 0, g.len));
    let nx = -at.ty, ny = at.tx;
    if ((p.x - at.x) * nx + (p.y - at.y) * ny < 0) (nx = -nx), (ny = -ny);
    const walk = Math.max(2.2, d.sidewalk || 0), off = d.roadway / 2 + (d.verge || 0) + walk / 2 + 0.1;
    // along the sidewalk to the nearest spot clear of its street trees and lamp posts
    const clear = [...(TG && TG.forSeg ? TG.forSeg(seg) : []), ...(MB.furniture ? MB.furniture.polesOn(seg) : [])];
    let slide = 0;
    for (const k of [0, 3, -3, 6, -6, 9, -9, 12, -12, 15, -15]) {
      const cx = at.x + nx * off + at.tx * k, cy = at.y + ny * off + at.ty * k;
      if (clear.every((o) => Math.hypot(o.x - cx, o.y - cy) > 3.4)) { slide = k; break; }
    }
    const x = at.x + nx * off + at.tx * slide, y = at.y + ny * off + at.ty * slide, z = meshGroundAt(x, y) + 0.02, tx = at.tx, ty = at.ty, ang = Math.atan2(-ty, tx);
    const style = transitOf(x, y).entrance || 'plain';
    const P = (u, v) => [x + tx * u + nx * v, y + ty * u + ny * v];
    const box = (u, v, zc, hu, hz, hv, k) => { const c = P(u, v); geo.box(c[0], zc, -c[1], hu, hz, hv, ang, k); };
    const hole = col(0x111214), step = col(0x6f7275);
    const stair = (len, wid, railK, railH) => {
      // the well: a dark opening with steps going down into it, railings round three sides
      box(0, 0, z + 0.005, len / 2, 0.005, wid / 2, hole);
      for (let i = 0; i < 6; i++) box(-len / 2 + 0.35 + i * (len / 6), 0, z + 0.012, 0.03, 0.004, wid / 2 - 0.08, step);
      for (const v of [-wid / 2, wid / 2]) {
        box(0, v, z + railH, len / 2, 0.03, 0.03, railK);
        for (let u = -len / 2; u <= len / 2 + 0.01; u += 0.5) box(u, v, z + railH / 2, 0.025, railH / 2, 0.025, railK);
      }
      box(len / 2, 0, z + railH, 0.03, 0.03, wid / 2, railK); // across the far end (the near end is the way in)
      for (let w = -wid / 2; w <= wid / 2 + 0.01; w += 0.5) box(len / 2, w, z + railH / 2, 0.025, railH / 2, 0.025, railK);
    };
    if (style === 'nyc') {
      const green = col(0x2f4a36);
      stair(4.4, 1.7, green, 1.05);
      for (const v of [-0.85, 0.85]) {
        const c = P(-2.2, v);
        cyl(geo, c[0], c[1], z, z + 2.1, 0.05, 6, green); // a lamp post at the stair's head
        lathe(lamps, c[0], c[1], [[z + 2.1, 0.03], [z + 2.18, 0.15], [z + 2.33, 0.17], [z + 2.48, 0.12], [z + 2.55, 0.03]], 10, [0.06, 0.42, 0.12]); // its green globe, lit
      }
    } else if (style === 'boston') {
      const granite = col(0x9a978f), glassK = col(0x2c3640), copper = col(0x5f8a72);
      box(0, 0, z + 0.45, 2.8, 0.45, 1.7, granite);
      box(0, 0, z + 0.9 + 1.2, 2.7, 1.2, 1.6, glassK);
      for (const u of [-2.7, -0.9, 0.9, 2.7]) for (const v of [-1.6, 1.6]) box(u, v, z + 2.1, 0.06, 1.2, 0.06, col(0x2e3432));
      const c = P(0, 0), r0 = 3.2, r1 = 1.9;
      // the hip roof: four slopes up to a short ridge
      const corners = [P(-r0, -r1 - 0.2), P(r0, -r1 - 0.2), P(r0, r1 + 0.2), P(-r0, r1 + 0.2)], zr = z + 3.3, zt = z + 4.3;
      const ridge = [P(-1.2, 0), P(1.2, 0)];
      geo.quad(w3(corners[0][0], corners[0][1], zr), w3(corners[1][0], corners[1][1], zr), w3(ridge[1][0], ridge[1][1], zt), w3(ridge[0][0], ridge[0][1], zt), copper);
      geo.quad(w3(corners[2][0], corners[2][1], zr), w3(corners[3][0], corners[3][1], zr), w3(ridge[0][0], ridge[0][1], zt), w3(ridge[1][0], ridge[1][1], zt), shadeRgb(copper, 0.88));
      geo.tri(w3(corners[1][0], corners[1][1], zr), w3(corners[2][0], corners[2][1], zr), w3(ridge[1][0], ridge[1][1], zt), shadeRgb(copper, 0.94));
      geo.tri(w3(corners[3][0], corners[3][1], zr), w3(corners[0][0], corners[0][1], zr), w3(ridge[0][0], ridge[0][1], zt), shadeRgb(copper, 0.94));
      box(0, 0, zr - 0.06, r0, 0.08, r1 + 0.2, col(0x3a4440)); // the eaves
      const sp = P(4, 0);
      cyl(geo, sp[0], sp[1], z, z + 3.2, 0.05, 6, col(0x2a2c2e)); // the T sign: a white disc, black ring
      geo.box(sp[0], z + 3.55, -sp[1], 0.42, 0.42, 0.03, ang + Math.PI / 2, col(0x1a1b1c));
      geo.box(sp[0], z + 3.55, -sp[1], 0.35, 0.35, 0.045, ang + Math.PI / 2, col(0xf2f2ee));
      geo.box(sp[0], z + 3.7, -sp[1], 0.2, 0.05, 0.055, ang + Math.PI / 2, col(0x1a1b1c));
      geo.box(sp[0], z + 3.5, -sp[1], 0.05, 0.2, 0.055, ang + Math.PI / 2, col(0x1a1b1c));
      void c;
    } else if (style === 'tokyo') {
      // Tokyo: a stair down between low tiled parapets under a flat glass-and-steel canopy on four
      // slim posts, and a pole with a white cube sign at its head: the line's colour round a white
      // disc on each face, a small dark station-number badge under it
      const steel = col(0x8e9297), tile = col(0xb9b4aa), glassK = col(0x3a4652), white = col(0xf1f1ee);
      box(0, 0, z + 0.005, 2.4, 0.005, 0.85, hole);
      for (let i = 0; i < 8; i++) box(-2.2 + i * 0.6, 0, z + 0.012, 0.03, 0.004, 0.78, step);
      for (const v of [-1, 1]) box(0, v, z + 0.5, 2.5, 0.5, 0.14, tile); // the parapets
      box(2.5, 0, z + 0.5, 0.14, 0.5, 1.12, tile); // across the far end
      for (const u of [-2.3, 2.3]) for (const v of [-1.02, 1.02]) box(u, v, z + 1.0 + 0.85, 0.045, 0.85, 0.045, steel); // the posts
      box(0, 0, z + 2.74, 2.75, 0.05, 1.3, glassK); // the canopy glass
      for (const v of [-1.3, 1.3]) box(0, v, z + 2.74, 2.8, 0.08, 0.05, steel); // its edge beams
      for (const u of [-2.75, 0, 2.75]) box(u, 0, z + 2.74, 0.05, 0.08, 1.32, steel);
      const sp = P(-3.4, 1.1);
      cyl(geo, sp[0], sp[1], z, z + 2.9, 0.06, 8, steel);
      geo.box(sp[0], z + 3.25, -sp[1], 0.36, 0.36, 0.36, ang, white); // the cube sign
      railCity.push({ k: 'entrance-tokyo', x, y, z, t: [tx, ty], n: [nx, ny], sign: sp }); // (its tile joints, glazing bars, handrails close up: js/close-city.js)
      for (const [du, dv, rot] of [[0.365, 0, 0], [-0.365, 0, 0], [0, 0.365, Math.PI / 2], [0, -0.365, Math.PI / 2]]) {
        const c = P(-3.4 + du, 1.1 + dv);
        geo.box(c[0], z + 3.3, -c[1], 0.012, 0.22, 0.22, ang + rot, lineK); // the line's colour ring
        geo.box(c[0], z + 3.3, -c[1], 0.02, 0.13, 0.13, ang + rot, white); // the white disc in it
        geo.box(c[0], z + 3.0, -c[1], 0.02, 0.05, 0.14, ang + rot, col(0x26292c)); // the number badge
      }
    } else if (style === 'dc') {
      const granite = col(0x8f8a82), bronze = col(0x6b5a40), brown = col(0x4a3426), glassK = col(0x33404a);
      box(0, 0, z + 0.005, 4.5, 0.005, 1.6, hole);
      for (let i = 0; i < 10; i++) box(-4.2 + i * 0.9, 0, z + 0.012, 0.03, 0.004, 1.45, step);
      for (const v of [-1.75, 1.75]) box(0, v, z + 0.45, 4.6, 0.45, 0.18, granite); // the parapets
      // the canopy: a barrel of bronze ribs and glass over the well
      for (let i = 0; i <= 6; i++) {
        const a0 = (i / 6) * Math.PI, a1 = ((i + 1) / 6) * Math.PI, v0 = Math.cos(a0) * 1.75, v1 = Math.cos(a1) * 1.75, h0 = z + 2.2 + Math.sin(a0) * 1.1, h1 = z + 2.2 + Math.sin(a1) * 1.1;
        if (i < 6) {
          const A = P(-4.4, v0), Bq = P(4.4, v0), C = P(4.4, v1), Dq = P(-4.4, v1);
          geo.quad(w3(A[0], A[1], h0), w3(Bq[0], Bq[1], h0), w3(C[0], C[1], h1), w3(Dq[0], Dq[1], h1), glassK);
          geo.quad(w3(A[0], A[1], h0), w3(Dq[0], Dq[1], h1), w3(C[0], C[1], h1), w3(Bq[0], Bq[1], h0), glassK);
        }
        const e0 = P(-4.45, v0), e1 = P(4.45, v0);
        beam(geo, [e0[0], e0[1], h0], [e1[0], e1[1], h0], 0.06, 0.06, bronze);
      }
      for (const u of [-4.4, 0, 4.4]) for (let i = 0; i < 6; i++) {
        const a0 = (i / 6) * Math.PI, a1 = ((i + 1) / 6) * Math.PI, c0 = P(u, Math.cos(a0) * 1.75), c1 = P(u, Math.cos(a1) * 1.75);
        beam(geo, [c0[0], c0[1], z + 2.2 + Math.sin(a0) * 1.1], [c1[0], c1[1], z + 2.2 + Math.sin(a1) * 1.1], 0.08, 0.08, bronze);
      }
      for (const u of [-4.4, 4.4]) for (const v of [-1.75, 1.75]) box(u, v, z + 0.9 + 0.65, 0.06, 0.65, 0.06, bronze);
      // the pylon: a tall brown post with the lines' colour bands under a white M plate
      const pp = P(-6, 0.4);
      geo.box(pp[0], z + 2.1, -pp[1], 0.28, 2.1, 0.28, ang, brown);
      geo.box(pp[0], z + 3.85, -pp[1], 0.3, 0.22, 0.3, ang, col(0xf0eee8));
      geo.box(pp[0], z + 3.45, -pp[1], 0.3, 0.08, 0.3, ang, lineK);
    } else {
      const chi = style === 'chicago', railK = col(chi ? 0x2a2d30 : 0x8a8e93);
      stair(4.2, 1.7, railK, 1.05);
      const sp = P(-2.8, 1.2);
      cyl(geo, sp[0], sp[1], z, z + 2.8, 0.05, 6, railK);
      geo.box(sp[0], z + 3.1, -sp[1], 0.45, 0.32, 0.04, ang, chi ? col(0x1f5aa8) : lineK); // the sign
    }
    return { style, x, y };
  }
  // the cars a line runs where a point stands: by its kind and the pack there
  function carStyleAt(seg, x, y) {
    const tr = transitOf(x, y), k = seg.railType;
    if (k === 'light-rail') return TRANSIT_CARS[tr.streetcar] || TRANSIT_CARS.lrv;
    if (k === 'monorail') return TRANSIT_CARS[tr.monorail] || TRANSIT_CARS.monorail;
    if (k === 'subway') {
      const st = TRANSIT_CARS[tr.car] || TRANSIT_CARS.steel;
      return st.bodies ? Object.assign({}, st, { id: tr.car, body: st.bodies[B.hash('body|' + (seg.line || seg.id)) % st.bodies.length] }) : st;
    }
    if (k === 'commuter') {
      // the pack's commuter car (biome.transit.commuter), its body colour seeded by the line
      const st = TRANSIT_CARS[tr.commuter];
      if (!st) return TRANSIT_CARS.coach;
      const pick = st.bodies ? st.bodies[B.hash('body|' + (seg.line || seg.id)) % st.bodies.length] : st.body;
      return Object.assign({}, st, { id: tr.commuter, body: pick });
    }
    if (k === 'freight') return tr.freight ? TRANSIT_CARS[tr.freight] || null : null; // (a freight train only where the pack runs one: farm country's grain trains)
    return null;
  }
  // (a style's own `cars` wins: Tokyo's six-car subway and guideway sets)
  const carsOf = (st, seg) => (st.cars ? st.cars : seg.railType === 'light-rail' ? 1 : seg.railType === 'commuter' ? 3 : st.freight ? 10 : Math.max(2, Math.floor(56 / st.len)));
  // (rail.js sizes platforms to the train that stops there: Rail.platformHalf)
  Rail.trainLength = (seg, x, y) => { const cs = carStyleAt(seg, x, y); return cs ? trainLen(cs, carsOf(cs, seg)) : 0; };
  const styleName = (cs) => cs.id || Object.keys(TRANSIT_CARS).find((k) => TRANSIT_CARS[k] === cs);
  // (tests) the cars a line runs at a point, by name and count: { style, cars }, or null
  V3.carsAt = (seg, x, y) => { const cs = carStyleAt(seg, x, y); return cs ? { style: styleName(cs), cars: carsOf(cs, seg) } : null; };
  // Concrete sleepers under one track (centre o across the line, hw half long): a slab every 0.6 m
  // (none where a road crosses, xs: the panels cover them there)
  function sleepers(geo, fr, o, hw, k, xs = []) {
    let s0 = 0;
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      s0 += L;
      if (a.tunnel || b.tunnel || hidden(a, b)) continue;
      for (let d = 0.3; d < L; d += 0.6) {
        if (xs.some((x) => Math.abs(x.s - (s0 - L + d)) < x.half)) continue;
        const f = d / L, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f + 0.17;
        const nx = a.nx + (b.nx - a.nx) * f, ny = a.ny + (b.ny - a.ny) * f, tx = (b.x - a.x) / L, ty = (b.y - a.y) / L;
        const p = (u, v) => w3(x + nx * (o + v) + tx * u, y + ny * (o + v) + ty * u, z);
        geo.quad(p(-0.12, -hw), p(0.12, -hw), p(0.12, hw), p(-0.12, hw), k);
      }
    }
  }
  // A Japanese line's overhead (biome.transit.overhead 'jp'): a steel portal over the tracks every
  // ~40 m (two pipe masts just off the bed and a beam across), a dropper to each track; each track's
  // contact wire 5.1 m over the rail and its messenger 0.9 m above it; a feeder along the mast tops.
  // Where the portals go is Rail.portals (shared with the export and the clash audit).
  function overheadLine(geo, fr, tracks, dz, seg, spec) {
    const steelK = col(0x5d6266), wire = col(0x26282b), ps = Rail.portals(seg, spec);
    const mo = ps.length ? ps[0].mast : Rail.bedHalf(seg, spec) + 0.45, zc = dz + 5.1, zm = dz + 6.0, zb = dz + 6.6, zt = dz + 7.2;
    // the wires, frame to frame
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if (a.tunnel || b.tunnel) continue;
      for (const o of tracks) for (const h of [zc, zm]) beam(geo, [a.x + a.nx * o, a.y + a.ny * o, a.z + h], [b.x + b.nx * o, b.y + b.ny * o, b.z + h], 0.022, 0.022, wire);
      beam(geo, [a.x + a.nx * mo, a.y + a.ny * mo, a.z + zt], [b.x + b.nx * mo, b.y + b.ny * mo, b.z + zt], 0.03, 0.03, wire);
    }
    for (const p of ps) {
      // (each portal folds away near the camera: the close level draws its own, close-props.js portal)
      const g0 = geo;
      geo = railFold || g0;
      if (railFold) railFold.anchor = [p.x, -p.y];
      railCity.push({ k: 'portal', x: p.x, y: p.y, z: p.z, n: [p.nx, p.ny], mo, tracks: tracks.slice(), zc, zm, zb, zt });
      for (const sg of [1, -1]) cyl(geo, p.x + p.nx * mo * sg, p.y + p.ny * mo * sg, p.z - 0.2, p.z + zt + 0.1, 0.13, 8, steelK);
      beam(geo, [p.x - p.nx * mo, p.y - p.ny * mo, p.z + zb], [p.x + p.nx * mo, p.y + p.ny * mo, p.z + zb], 0.14, 0.24, steelK); // the beam
      for (const o of tracks) beam(geo, [p.x + p.nx * o, p.y + p.ny * o, p.z + zb - 0.12], [p.x + p.nx * o, p.y + p.ny * o, p.z + zc + 0.02], 0.04, 0.04, steelK); // a dropper
      if (railFold) railFold.anchor = null;
      geo = g0;
    }
    return ps.length;
  }
  // Level crossings (rail.js Rail.crossingLayout), in their pack's style. 'jp': rubber panels across
  // the road over the bed, a stop line on each approach, and on the side traffic keeps to a warning
  // post (a yellow-and-black striped foot, the yellow X sign with a black border, two red lamps back
  // to back each way, a direction-arrow box), a gate box with its yellow-and-black arm standing up,
  // a yellow "crossing ahead" diamond out along the road. 'us': concrete panels, the white crossbuck,
  // red lamps on a crossarm, a red-and-white arm, the round yellow advance sign. Arms are drawn
  // raised; the export says how each lowers.
  // (posts, arms and signs go into fgeo, anchored, so the close level's own take their place:
  // js/close-props.js; panels and stop lines stay in geo)
  function levelCrossings(geo, tstats, fgeo) {
    const road = geo, blk = col(0x1b1c1e), yel = col(0xe5bd1c), red = col(0xd42a1f), wht = col(0xf0efea), grey = col(0x8e9296);
    tstats.crossings = [];
    for (const c of Rail.crossings()) {
      if (c.kind !== 'level') continue;
      const L = Rail.crossingLayout(c), seg = R.seg(c.road);
      if (!L || !seg) continue;
      const jp = L.style === 'jp', zAt = (x, y) => roadZNear(seg, x, y);
      const z0 = zAt(L.x, L.y);
      // the panels across the road, and the stop lines
      const pq = L.panel.map((p) => w3(p[0], p[1], zAt(p[0], p[1]) + 0.11));
      geo.quad(pq[0], pq[1], pq[2], pq[3], jp ? col(0x3a3c3f) : col(0x8d8b85));
      for (const [a, b] of L.stopLines) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * 0.2, ny = (dx / l) * 0.2;
        const za = zAt(a[0], a[1]) + 0.115, zb = zAt(b[0], b[1]) + 0.115;
        geo.quad(w3(a[0] - nx, a[1] - ny, za), w3(b[0] - nx, b[1] - ny, zb), w3(b[0] + nx, b[1] + ny, zb), w3(a[0] + nx, a[1] + ny, za), wht);
      }
      const anchorAt = (x, y) => { if (fgeo) fgeo.anchor = [x, -y]; return fgeo || road; };
      for (const pt of L.posts) {
        const geo = anchorAt(pt.x, pt.y), g = standAt(pt.x, pt.y), f = pt.face, ang = Math.atan2(f[0], f[1]), hx = -f[1], hy = f[0];
        const at = (u, o) => [pt.x + hx * u + f[0] * o, pt.y + hy * u + f[1] * o];
        const box = (u, o, z, sx, sz, so, k) => { const q = at(u, o); geo.box(q[0], g + z, -q[1], sx, sz, so, ang, k); };
        cyl(geo, pt.x, pt.y, g, g + (jp ? 3.6 : 3.7), 0.07, 8, jp ? grey : wht);
        if (jp) for (let k = 0; k < 6; k++) cyl(geo, pt.x, pt.y, g + k * 0.22, g + k * 0.22 + 0.22, 0.078, 8, k % 2 ? blk : yel); // the striped foot
        // the X: two boards crossed on the post's top, toward the traffic (and behind them, a black border)
        const xz = g + (jp ? 3.15 : 3.3), xr = jp ? 0.5 : 0.6;
        for (const sg of [1, -1]) {
          const a = at(-xr, 0.1), b = at(xr, 0.1);
          beam(geo, [a[0], a[1], xz - xr * sg], [b[0], b[1], xz + xr * sg], 0.04, jp ? 0.2 : 0.22, blk);
          const a2 = at(-xr + 0.04, 0.13), b2 = at(xr - 0.04, 0.13);
          beam(geo, [a2[0], a2[1], xz - (xr - 0.04) * sg], [b2[0], b2[1], xz + (xr - 0.04) * sg], 0.02, jp ? 0.14 : 0.17, jp ? yel : wht);
        }
        // the lamps: a black board with two red lamps under hoods, toward the traffic and away from it
        const lz = jp ? 2.55 : 2.45;
        for (const o of [0.1, -0.1]) {
          const sgn = Math.sign(o);
          box(0, o, lz, jp ? 0.5 : 0.65, 0.2, 0.03, blk);
          for (const u of [-0.3, 0.3]) {
            box(u * (jp ? 1 : 1.3), o + sgn * 0.04, lz, 0.13, 0.13, 0.02, red);
            box(u * (jp ? 1 : 1.3), o + sgn * 0.12, lz + 0.15, 0.15, 0.02, 0.09, blk); // a hood
          }
        }
        if (jp) {
          box(0, 0.12, 2.05, 0.3, 0.12, 0.05, blk); // the direction box, its arrows
          for (const u of [-0.15, 0.15]) box(u, 0.18, 2.05, 0.08, 0.035, 0.01, yel);
          box(0, 0, 3.72, 0.12, 0.12, 0.12, blk); // the bell housing on top
        } else box(0, 0, 3.82, 0.14, 0.1, 0.14, blk);
      }
      // the gate arms, standing up from their boxes
      for (const a of L.arms) {
        const geo = anchorAt(a.x, a.y), g = standAt(a.x, a.y), ang = Math.atan2(a.dir[0], a.dir[1]);
        geo.box(a.x, g + 0.55, -a.y, 0.22, 0.55, 0.28, ang, jp ? blk : grey);
        if (jp) geo.box(a.x, g + 0.7, -a.y, 0.225, 0.08, 0.285, ang, yel);
        const n = Math.max(3, Math.round(a.length / 0.5));
        for (let k = 0; k < n; k++) cyl(geo, a.x, a.y, g + 1.1 + (a.length * k) / n, g + 1.1 + (a.length * (k + 1)) / n, 0.065, 8, k % 2 ? (jp ? blk : red) : jp ? yel : wht);
      }
      for (const sg of L.signs) {
        const geo = anchorAt(sg.x, sg.y), g = standAt(sg.x, sg.y), ang = Math.atan2(sg.face[0], sg.face[1]);
        cyl(geo, sg.x, sg.y, g, g + 2.3, 0.04, 6, grey);
        geo.box(sg.x + sg.face[0] * 0.05, g + 2.3, -(sg.y + sg.face[1] * 0.05), 0.34, 0.34, 0.015, ang, blk);
        geo.box(sg.x + sg.face[0] * 0.07, g + 2.3, -(sg.y + sg.face[1] * 0.07), 0.3, 0.3, 0.01, ang, yel);
      }
      if (fgeo) fgeo.anchor = null;
      tstats.crossings.push({ style: L.style, posts: L.posts.length, arms: L.arms.length, signs: L.signs.length, z: z0 });
    }
  }
  V3.transitStats = null; // what the last rail build drew: {entrances: [{style}], trains: [{style, cars}], wires, spans: [{seg, span: [s0, s1], station}] (each train's reach along its segment)} (for tests)
  function rebuildRail() {
    clear(groups.rail);
    railCity.length = 0;
    railTracks.length = 0;
    railPlatforms.length = 0;
    const geo = new Geo(), tubeGeo = new Geo(), lampGeo = new Geo(), Lv = MB.levels, terminals = [], ageo = new Geo();
    ageo.anc = [];
    railFold = ageo;
    aerialRecs = { towers: [], cabins: [], cables: [] };
    railTunnelPts = [];
    const ballast = col(0x6b6257), steel = col(0x2c2f34), concrete = col(0x9a9da3);
    const tstats = (V3.transitStats = { entrances: [], trains: [], wires: 0, spans: [] });
    // (levels.js, BRIDGES_PLAN.md phase 3) track follows its nodes' heights: bridges in their
    // styles, cuts with walls and portals, tunnels inside a lit tube, as roads
    for (const seg of D.list(Rail.SEGS)) {
      if (Rail.aerial(seg)) {
        aerialLine(geo, ageo, seg, terminals);
        continue;
      }
      if (Rail.monorail(seg)) {
        monorailLine(geo, seg, tstats);
        continue;
      }
      // (Rail.spec: a commuter line in a Tokyo pack is two narrow-gauge tracks on one wider bed,
      // on concrete sleepers, under steel portals)
      const spec = Rail.spec(seg), tracks = Rail.trackOffsets(spec), gh = spec.gauge / 2;
      // (where roads cross at grade, and how far along the track each road's width reaches)
      const xings = spec.sleepers ? Rail.crossingsOn(seg).map((q) => { const L = Rail.crossingLayout(q.c); return { s: q.s, half: L ? L.reach + 0.3 : 4 }; }) : [];
      const type = Rail.type(seg.railType), fr = frames(Tn.railProfile(seg)), half = Rail.bedHalf(seg, spec), deckHalf = half + 0.6;
      const street = seg.grade === 'street', onBridge = (a, b) => a.bridge || b.bridge;
      // street track down a wide grass median (New Orleans' neutral ground) is set in the turf, up
      // at the median's height: seg.trackbed 'grass' or 'paved' says so, else it goes by the road
      const turf = street && grassBed(seg), dzR = street ? (turf ? 0.24 : 0.06) : 0.28;
      if (turf) {
        strip(geo, fr, -half, half, 0.2, col(0x56704a));
        tstats.turf = (tstats.turf || 0) + 1;
      }
      if (!street) {
        strip(geo, fr, -half, half, 0.1, ballast, (a, b) => !onBridge(a, b));
        if (fr.some((f) => f.bridge)) strip(geo, fr, -deckHalf, deckHalf, 0.06, concrete, onBridge);
        // a floor slab out to the walls of a cut or tunnel (the ballast is narrower)
        if (fr.some((f) => f.cut || f.tunnel)) strip(geo, fr, -deckHalf - 0.3, deckHalf + 0.3, 0.03, shadeRgb(concrete, 0.8), (a, b) => a.cut || b.cut || a.tunnel || b.tunnel);
      }
      for (const c of tracks) {
        if (spec.sleepers && !street) sleepers(geo, fr, c, gh + 0.45, col(0xa7a49c), xings);
        // (off the street, a rail is drawn as its head, 7 cm wide: the close level's own rails
        // (close-props.js track) lay their web and foot under it)
        const rw = street ? 0.07 : 0.035;
        for (const o of [c - gh, c + gh]) strip(geo, fr, o - rw, o + rw, dzR, steel);
      }
      if (!street) railTracks.push({ pts: fr.map((f) => ({ x: f.x, y: f.y, z: f.z, nx: f.nx, ny: f.ny, t: !!f.tunnel })), tracks, gh, dz: dzR, sleepers: !!spec.sleepers, xings, slab: col(0xa7a49c), bed: half, steel });
      // the line's colour down the middle of the track (on sleepers, a thin line between the tracks)
      if (!turf && !spec.sleepers) strip(geo, fr, -0.2, 0.2, street ? 0.05 : 0.12, col(Rail.colorOf(seg)));
      {
        // signature transport: a streetcar line's wire; a train out on a long stretch with no station
        const prof = Tn.railProfile(seg), dz = dzR, len = prof[prof.length - 1].s;
        if (seg.railType === 'light-rail') {
          trolleyWire(geo, prof, dz, half);
          tstats.wires++;
        }
        if (spec.overhead === 'jp' && !street) {
          tstats.portals = (tstats.portals || 0) + overheadLine(geo, fr, tracks, dz, seg, spec);
          tstats.wires++;
        }
        // (on the first track, never standing across a road: Rail.trainSpot)
        const stOn = D.list('rail.stations').filter((x) => x.segment === seg.id);
        const mid = profAt(prof, len / 2), cs = len > 250 && !stOn.length && !mid.tunnel ? carStyleAt(seg, mid.x, mid.y) : null;
        const spot = cs ? Rail.trainSpot(seg, len / 2, trainLen(cs, carsOf(cs, seg))) : null;
        if (cs && spot != null) {
          tstats.spans.push({ seg: seg.id, span: railTrain(geo, prof, spot, carsOf(cs, seg), dz, cs, col(Rail.colorOf(seg)), tracks[0]) });
          tstats.trains.push({ style: styleName(cs), cars: carsOf(cs, seg), at: 'line', s: spot, seg: seg.id });
        }
      }
      if (street) continue;
      if (fr.some((f) => f.bridge)) bridges(geo, fr, deckHalf, seg, Rail);
      if (fr.some((f) => f.cut || f.tunnel)) {
        const m = fr[fr.length >> 1];
        cutWalls(geo, fr, deckHalf, Lv && Lv.STONE_PACKS.has(Lv.packAt(m.x, m.y)) ? BCOL.stone : concrete);
      }
      if (fr.some((f) => f.tunnel)) tunnelTube(tubeGeo, lampGeo, fr, deckHalf, railTunnelPts);
    }
    levelCrossings(geo, tstats, ageo);
    for (const st of D.list('rail.stations')) {
      const p = Rail.stationPos(st), seg = Rail.seg(st.segment);
      if (!p || !seg || Rail.aerial(seg)) continue; // (an aerial line's stations are its terminals)
      if (Rail.monorail(seg)) {
        monorailStation(geo, st, p, seg, tstats);
        continue;
      }
      if (Rail.gradeAt(seg, st.at * Rail.geo(seg).len) === 'underground') {
        // under the street: its entrance up on the nearest sidewalk
        const e = stationEntrance(geo, lampGeo, st, p, col(Rail.colorOf(seg)));
        if (e) tstats.entrances.push(e);
        continue;
      }
      const prof = Tn.railProfile(seg);
      const near = prof.reduce((best, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best));
      const spec = Rail.spec(seg), cs0 = carStyleAt(seg, p.x, p.y), pl = cs0 && seg.grade !== 'street' ? Rail.platformHalf(st) : 30;
      const ang = Math.atan2(-p.ty, p.tx), nx = -p.ty, ny = p.tx, off = Rail.bedHalf(seg, spec) + 2.2, lineCol = col(Rail.colorOf(seg));
      if (seg.grade === 'street') {
        // a streetcar stop in the street: no platform, a stop sign on a post at each kerb's edge of the track
        for (const sgn of [1, -1]) {
          const cx = p.x + nx * (off + 0.4) * sgn, cy = p.y + ny * (off + 0.4) * sgn;
          cyl(geo, cx, cy, near.z, near.z + 2.6, 0.04, 6, steel);
          geo.box(cx, near.z + 2.35, -cy, 0.02, 0.28, 0.24, ang, lineCol);
          geo.box(cx, near.z + 2.35, -cy, 0.025, 0.2, 0.18, ang, col(0xf2f2ee));
        }
      } else for (const sgn of [1, -1]) {
        const cx = p.x + nx * off * sgn, cy = p.y + ny * off * sgn;
        // a platform as long as the train (six 20 m cars in Tokyo), a canopy over its middle, posts
        geo.box(cx, near.z + 0.5, -cy, pl, 0.5, 1.8, ang, concrete);
        const ch = Math.min(pl * 0.75, 22), posts = [];
        geo.box(cx, near.z + 3.6, -cy, ch, 0.12, 2, ang, lineCol);
        // (the canopy's posts fold away near the camera: the close level's own stand there, close-props.js platform)
        for (let k = -ch + 4; k <= ch - 4 + 0.01; k += Math.max(6, (2 * ch - 8) / Math.max(1, Math.round((2 * ch - 8) / 12)))) {
          ageo.anchor = [cx + p.tx * k, -(cy + p.ty * k)];
          ageo.box(cx + p.tx * k, near.z + 2.3, -(cy + p.ty * k), 0.12, 1.3, 0.12, ang, steel);
          posts.push(k);
        }
        ageo.anchor = null;
        railPlatforms.push({ x: cx, y: cy, z: near.z + 1.0, t: [p.tx, p.ty], n: [-nx * sgn, -ny * sgn], pl, ch, posts, line: lineCol, jp: !!spec.sleepers, name: st.name || '' });
        // a Japanese platform's yellow tactile strip along its edge
        if (spec.sleepers) { const ex = cx - nx * sgn * 1.15, ey = cy - ny * sgn * 1.15; geo.box(ex, near.z + 1.005, -ey, pl - 0.5, 0.01, 0.15, ang, col(0xe2b81f)); }
      }
      // its building at a platform's end, with ticket gates (Rail.stationLayout)
      const L = seg.grade === 'street' ? null : Rail.stationLayout(st);
      if (L && L.building) {
        const sbb = stationBuilding(L, near.z + 1.0);
        terminals.push(sbb);
        ticketGates(geo, L, near.z + 1.0);
        if (L.concourse) { concourse(geo, L, near.z + 1.0, lineCol); tstats.concourses = (tstats.concourses || 0) + 1; }
        // (its door canopy and name board wait for the building's door: stationFront, below)
        sbb._front = { L, fz: near.z + 1.0, ang, lineCol };
        const fc = L.building.forecourt;
        if (fc) {
          // the forecourt: concrete paving from the front door out to the road
          const cx = (fc[0][0] + fc[2][0]) / 2, cy = (fc[0][1] + fc[2][1]) / 2, la = Math.hypot(fc[1][0] - fc[0][0], fc[1][1] - fc[0][1]) / 2, lc = Math.hypot(fc[2][0] - fc[1][0], fc[2][1] - fc[1][1]) / 2;
          geo.box(cx, Tn.heightAt(cx, cy) + 0.02, -cy, la, 0.08, lc, ang, col(0xb3b0a8));
        }
        tstats.stationBuildings = (tstats.stationBuildings || 0) + 1;
      }
      // a train standing at the platform
      const cs = carStyleAt(seg, p.x, p.y);
      if (cs) {
        const prof2 = Tn.railProfile(seg), street2 = seg.grade === 'street';
        const span = railTrain(geo, prof2, st.at * Rail.geo(seg).len, carsOf(cs, seg), street2 ? (grassBed(seg) ? 0.24 : 0.06) : 0.28, cs, lineCol, Rail.trackOffsets(spec)[0]);
        if (!street2) tstats.spans.push({ seg: seg.id, span, station: st.id });
        tstats.trains.push({ style: styleName(cs), cars: carsOf(cs, seg), at: 'station' });
      }
      // its departure signals beyond the platforms' ends (Rail.stationSignals), folding away for the
      // close level's own (js/close-props.js 'signal')
      if (L) {
        const prof3 = Tn.railProfile(seg);
        for (const q of Rail.stationSignals(st)) {
          const zb = profAt(prof3, q.s).z, g3 = ageo, f = q.face, ang2 = Math.atan2(f[0], f[1]), jp = q.style === 'jp';
          const lamps = jp ? 4 : 3, lit = jp ? [1, 3, 0][Math.floor(Math.abs(Math.sin((q.x + q.y) * 12.9898)) * 3)] : [0, 2][Math.floor(Math.abs(Math.sin((q.x + q.y) * 7.1)) * 2)];
          g3.anchor = [q.x, -q.y];
          cyl(g3, q.x, q.y, zb, zb + 5.4, 0.09, 8, col(0x8a8e92));
          const hz = zb + 4.6, hx = q.x + f[0] * 0.15, hy = q.y + f[1] * 0.15;
          g3.box(hx, hz, -hy, 0.22, lamps * 0.17 + 0.06, 0.06, ang2, col(0x1b1c1e));
          const K = jp ? [0xe8b020, 0x30c060, 0xe8b020, 0xe03020] : [0x30c060, 0xe8b020, 0xe03020];
          for (let j = 0; j < lamps; j++) {
            const zz = hz + (lamps - 1) * 0.17 - j * 0.34;
            g3.box(hx + f[0] * 0.07, zz, -(hy + f[1] * 0.07), 0.1, 0.1, 0.01, ang2, j === lit ? col(K[j]) : shadeRgb(col(K[j]), 0.25));
          }
          g3.anchor = null;
          railCity.push({ k: 'signal', x: q.x, y: q.y, g: zb, face: f, style: q.style, lamps, lit, side: Math.sign(q.o - q.track) || 1 });
          tstats.signals = (tstats.signals || 0) + 1;
        }
      }
    }
    // aerial lines' terminals and stations' buildings, built as buildings, with their windows (a
    // station's door canopy and name board are rail geometry, put where its door was drawn)
    railWins = [];
    let tgeo = null;
    if (terminals.length) {
      tgeo = new Geo(true, true);
      cityOut = railCity; // (their close-level pieces: a station front's signs, a kawara roof)
      try {
        for (const b of terminals) {
          if (!b.resolved) continue;
          const from = railWins.length;
          addBuilding(tgeo, railWins, b, b._ground);
          if (b._front) stationFront(geo, b, railWins.slice(from));
        }
      } finally { cityOut = null; }
    }
    if (geo.count) for (const m of tileMeshes(geo.build(), mats.flat)) groups.rail.add(m);
    addTunnelMeshes(groups.rail, tubeGeo, lampGeo);
    railFold = null;
    if (ageo.count) {
      const m = new THREE.Mesh(ageo.build(), mats.plant);
      m.customDepthMaterial = mats.plantDepth;
      m.castShadow = m.receiveShadow = true;
      groups.rail.add(m);
    }
    if (tgeo && tgeo.count) {
      groups.rail.add(new THREE.Mesh(tgeo.build(), mats.building));
      const inst = windowMesh(railWins, mats.window);
      inst.frustumCulled = false;
      groups.rail.add(inst);
    }
    buildGen++; // (the close level's doors and windows follow)
  }
  let railWins = []; // the windows and doors of aerial terminals, as drawn
  // the close level's pieces (js/close-city.js) the rail build makes: station buildings' (as cityOut
  // gathers them in a chunk); the viaduct's own (its gadoshita lanterns, k 'chochin') by segment
  const railCity = [];
  const railTracks = [];
  const railPlatforms = []; // each station platform, for the close level's coping, tactile strip, seats, signs and canopy posts (close-props.js platform) // each line's frames and tracks, for the close level's rails and sleepers (close-props.js track)
  let parkWins = []; // the windows and doors of the parks' fieldhouses, as drawn
  let aerialRecs = { towers: [], cabins: [], cables: [] }; // aerial lines' parts, for the close level

  // ---- buildings -----------------------------------------------------------------------------

  const WINDOWS = {
    'double-hung-6over6': [1.0, 1.5, 3.0], 'double-hung-2over2': [1.0, 1.6, 3.0], 'double-hung-1over1': [1.0, 1.5, 3.0], casement: [0.9, 1.3, 2.8], picture: [1.9, 1.4, 3.6],
    bay: [1.7, 1.6, 4.2], storefront: [2.6, 2.3, 3.4], 'curtain-wall': [2.9, 2.9, 3.0], ribbon: [2.9, 1.2, 3.0], arched: [1.0, 1.9, 3.2], 'industrial-grid': [2.4, 2.0, 4.0], chicago: [2.6, 1.8, 3.5], 'small-punched': [0.8, 0.9, 2.6], 'french-door': [1.2, 2.5, 2.8],
    // Japan's aluminium sliding window: wide and low, two leaves
    'sliding-sash': [1.65, 1.15, 3.2],
    // a traditional Japanese house's: a close wooden lattice (koshi), a shoji-like grid of small lights
    'jp-lattice': [1.7, 1.2, 3.0], 'jp-shoji': [1.6, 1.15, 3.0],
    // a jalousie: a narrow frame of horizontal glass louvres (Okinawa's stair halls and bathrooms)
    jalousie: [0.75, 1.05, 2.9],
  };
  const ccw = (poly) => (P.area(poly) < 0 ? poly.slice().reverse() : poly);
  // Glazing bars the window shader draws: [panes across, panes up in each sash, transom]. A sash
  // style shows its panes; a shopfront with a transom has [lights across the big glass, 0, 1]; a
  // Chicago window (a big fixed pane between two narrow sashes, the Chicago School's bay) [1, 1, 2];
  // a pair of French doors (floor to fanlight, a panel at the foot) [lights across, lights up, 3].
  // A Japanese sliding window [1, 1, 4]: two leaves meeting at a stile up the middle, no rail across.
  // A lattice window [9, 1, 0]: close upright bars; a shoji-like window [4, 2, 0]: a grid of small lights.
  const PANES = { 'double-hung-6over6': [3, 2, 0], 'double-hung-2over2': [2, 1, 0], chicago: [1, 1, 2], 'french-door': [4, 4, 3], 'sliding-sash': [1, 1, 4], 'jp-lattice': [9, 1, 0], 'jp-shoji': [4, 2, 0], jalousie: [1, 4, 0] };
  // Businesses whose way in is a pair of glass doors, not a house's front door.
  const TRADE_DOORS = ['shop', 'shack', 'strip', 'gas', 'fastfood', 'donut', 'convenience', 'pharmacy', 'bigbox', 'restaurant', 'bank', 'bankhall', 'hotel', 'office'];
  // Businesses with big windows onto the street on the ground floor.
  const TRADE_FRONTS = ['shop', 'shack', 'strip', 'gas', 'fastfood', 'donut', 'convenience', 'pharmacy', 'bigbox', 'restaurant'];
  // The painted wood of an old shop door: deep green, oxblood, navy, black.
  const SHOP_DOOR_PAINT = [0x2f4a3a, 0x5a2a26, 0x263446, 0x1f2224, 0x3d3a2c];

  // ---- siding and roofing patterns ------------------------------------------------------------
  // One tall sheet with a row per wall material and roof material, drawn in greys and multiplied
  // by the wall or roof colour. A row is 6.4 m wide (it repeats sideways) and one storey tall.
  // These are stand-ins that tell materials apart at a glance; the engine maps names to real ones.
  const SHEET_W = 256, ROW_H = 128, GUT = 8, PITCH = ROW_H + GUT * 2, TILE_M = 6.4;
  // painted at sheetScale() times these units (painters work in the base units) so close up reads
  // sharp: twice where the graphics card takes a texture that tall, else once
  let SHEET_S = 0;
  const sheetScale = () => SHEET_S || (SHEET_S = SHEET_H * 2 <= Math.max(8192, (renderer && renderer.capabilities && renderer.capabilities.maxTextureSize) || 0) ? 2 : 1);
  const SHEET_ROWS = ['plain', ...MB.defaults.vocab.wallMaterials, ...MB.defaults.vocab.roofMaterials];
  const SHEET_H = SHEET_ROWS.length * PITCH;
  const PLAIN_V = 1 - (GUT + ROW_H / 2) / SHEET_H;
  // [v at the bottom of the row, v at the top]
  const rowV = (name) => {
    const i = Math.max(0, SHEET_ROWS.indexOf(name));
    return [1 - (i * PITCH + GUT + ROW_H) / SHEET_H, 1 - (i * PITCH + GUT) / SHEET_H];
  };
  V3.sheetRows = SHEET_ROWS;
  function paintSheet() {
    const cv = document.createElement('canvas');
    const S = sheetScale();
    cv.width = SHEET_W * S;
    cv.height = SHEET_H * S;
    const ctx = cv.getContext('2d');
    const W = SHEET_W, H = ROW_H, y0 = -GUT, y1 = H + GUT;
    const grey = (v) => {
      const n = Math.round(U.clamp(v, 0, 1) * 255);
      return 'rgb(' + n + ',' + n + ',' + n + ')';
    };
    const rect = (x, y, w, h, v) => {
      ctx.fillStyle = grey(v);
      ctx.fillRect(x, y, w, h);
    };
    // horizontal laps: a shadow line under each board
    const laps = (period, dark, soft) => {
      for (let y = Math.floor(y0 / period) * period; y < y1; y += period) {
        rect(0, y, W, 1.2, dark);
        if (soft) rect(0, y + 1.2, W, 1.2, soft);
      }
    };
    const speckle = (rng, count, lo, hi) => {
      for (let i = 0; i < count; i++) rect(Math.floor(rng() * W), y0 + Math.floor(rng() * (y1 - y0)), 1, 1, lo + rng() * (hi - lo));
    };
    // courses of blocks with staggered joints; each block gets its own tone
    const courses = (rng, ch, bw, jitter, lo, hi, joint) => {
      let row = 0;
      for (let y = Math.floor(y0 / ch) * ch; y < y1; y += ch, row++) {
        let x = -bw + ((Math.abs(Math.round(y / ch)) % 2) * bw) / 2;
        while (x < W) {
          const w = bw * (1 + (rng() - 0.5) * jitter);
          const tone = lo + rng() * (hi - lo);
          for (const dx of [0, W, -W]) rect(x + dx, y, w, ch, tone);
          if (joint != null) for (const dx of [0, W, -W]) rect(x + dx, y, 1, ch, joint);
          x += w;
        }
        if (joint != null) rect(0, y, W, 1, joint);
      }
    };
    const paint = {
      plain() {},
      clapboard() { laps(H / 20, 0.66, 0.9); },
      'vinyl-siding'() { laps(H / 26, 0.8, 0.94); },
      'fiber-cement'() { laps(H / 16, 0.72, 0.93); },
      'wood-siding'(rng) {
        for (let i = 0; i < 260; i++) rect(rng() * W, y0 + rng() * (y1 - y0), 6 + rng() * 22, 1, 0.9 + rng() * 0.07);
        laps(H / 12, 0.62, 0.86);
      },
      'board-and-batten'() {
        for (let x = 0; x < W; x += 16) {
          rect(x, y0, 3, y1 - y0, 0.9);
          rect(x - 1, y0, 1, y1 - y0, 0.62);
          rect(x + 3, y0, 1, y1 - y0, 0.7);
        }
      },
      shingle(rng) { courses(rng, H / 16, 9, 0.7, 0.86, 1, 0.66); },
      brick(rng) { courses(rng, H / 32, W / 24, 0, 0.8, 1, 0.7); },
      'brick-veneer'(rng) { courses(rng, H / 32, W / 24, 0, 0.9, 1, 0.74); },
      'painted-brick'(rng) { courses(rng, H / 32, W / 24, 0, 0.97, 1, 0.86); },
      stone(rng) { courses(rng, H / 8, 30, 0.9, 0.82, 1, 0.62); },
      brownstone(rng) { courses(rng, H / 6, 46, 0.5, 0.9, 1, 0.78); }, // dressed smooth: long, fine-jointed blocks
      // Quincy granite: big dressed ashlar, thin dark joints, a fine salt-and-pepper grain
      granite(rng) {
        courses(rng, H / 5, 50, 0.45, 0.88, 1, 0.6);
        for (let i = 0; i < 9000; i++) rect(rng() * W, y0 + rng() * (y1 - y0), 0.5, 0.5, rng() < 0.5 ? 0.78 + rng() * 0.08 : 1);
      },
      // limestone ashlar: big smooth pale blocks, the joints barely darker, a faint fossil mottle
      limestone(rng) {
        courses(rng, H / 6, 56, 0.5, 0.93, 1, 0.8);
        for (let i = 0; i < 2600; i++) rect(rng() * W, y0 + rng() * (y1 - y0), 1 + rng() * 2, 1, 0.94 + rng() * 0.05);
      },
      // Chicago greystone: limestone laid rock-faced, so every block is rough-split, lit on its
      // top edge and shadowed under, in short courses with strongly varied tones
      greystone(rng) {
        const ch = H / 9;
        courses(rng, ch, 26, 0.8, 0.7, 1, 0.5);
        for (let y = Math.floor(y0 / ch) * ch; y < y1; y += ch) { rect(0, y + 1, W, 1, 1.08); rect(0, y + ch - 2, W, 1.5, 0.66); }
        for (let i = 0; i < 7000; i++) rect(rng() * W, y0 + rng() * (y1 - y0), 1 + rng() * 2, 1, 0.72 + rng() * 0.3);
      },
      // glazed terra-cotta: a fine even grid of blocks in near-white glaze, thin pale joints, the
      // glaze catching the light at the top of each block
      'terra-cotta'(rng) {
        const ch = H / 14, bw = W / 12;
        for (let y = Math.floor(y0 / ch) * ch; y < y1; y += ch) {
          for (let x = 0; x < W; x += bw) {
            rect(x, y, bw, ch, 0.93 + rng() * 0.05);
            rect(x, y + 1, bw, 1.5, 1.04);
            rect(x, y, 1, ch, 0.8);
          }
          rect(0, y, W, 1, 0.8);
        }
      },
      // scored stucco (New Orleans): smooth render lined to look like cut stone, long blocks in
      // courses with thin shallow joints, a little lighter just under each
      'scored-stucco'(rng) {
        speckle(rng, 2600, 0.9, 0.99);
        const ch = H / 5, bw = W / 4;
        for (let y = Math.floor(y0 / ch) * ch, i = 0; y < y1; y += ch, i++) {
          rect(0, y, W, 1.2, 0.8);
          rect(0, y + 1.2, W, 1, 1.03);
          for (let x = (i % 2) * (bw / 2); x < W; x += bw) rect(x, y, 1.2, ch, 0.82);
        }
      },
      // rubble set in dark mortar: irregular stones, each shaded from the top left with a shadow
      // under it, grain inside and the odd crack; read as relief, the normal map makes them stand proud
      fieldstone(rng) {
        rect(0, y0, W, y1 - y0, 0.5);
        speckle(rng, 900, 0.42, 0.58);
        const stone = (cx, cy, rx, ry, rot, tone) => {
          const n = 7 + Math.floor(rng() * 4), pts = [];
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + (rng() - 0.5) * 0.5, r = 0.8 + rng() * 0.28;
            // flatter faces: pull the points toward a squarer outline
            const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
            pts.push([Math.cos(a) * rx * r * Math.min(sq, 1.25), Math.sin(a) * ry * r * Math.min(sq, 1.25)]);
          }
          const c = Math.cos(rot), sn = Math.sin(rot);
          const path = (ox, oy, k) => {
            ctx.beginPath();
            pts.forEach(([px, py], j) => {
              const x = cx + ox + (px * c - py * sn) * k, y = cy + oy + (px * sn + py * c) * k;
              j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            });
            ctx.closePath();
          };
          for (const dx of [0, W, -W]) {
            if (cx + dx < -rx - 2 || cx + dx > W + rx + 2) continue;
            ctx.fillStyle = grey(0.3);
            path(dx + 0.7, 0.9, 1.04);
            ctx.fill();
            const g = ctx.createRadialGradient(cx + dx - rx * 0.35, cy - ry * 0.4, 0.5, cx + dx, cy, Math.max(rx, ry) * 1.1);
            g.addColorStop(0, grey(tone + 0.1));
            g.addColorStop(0.6, grey(tone));
            g.addColorStop(1, grey(tone - 0.16));
            ctx.fillStyle = g;
            path(dx, 0, 1);
            ctx.fill();
            ctx.save();
            path(dx, 0, 1);
            ctx.clip();
            for (let k = 0; k < rx * ry * 0.5; k++) rect(cx + dx + (rng() - 0.5) * rx * 2, cy + (rng() - 0.5) * ry * 2, 0.5, 0.5, tone + (rng() - 0.5) * 0.18);
            if (rng() < 0.18) {
              ctx.strokeStyle = grey(tone - 0.22);
              ctx.lineWidth = 0.4;
              ctx.beginPath();
              let x = cx + dx + (rng() - 0.5) * rx, y = cy - ry;
              ctx.moveTo(x, y);
              for (let j = 0; j < 3; j++) ctx.lineTo((x += (rng() - 0.5) * rx * 0.6), (y += ry * 0.7));
              ctx.stroke();
            }
            ctx.restore();
          }
        };
        // loose courses: stones of varied size packed along each, the odd small one filling a gap
        for (let gy = y0 - 6; gy < y1 + 6; gy += 11 + rng() * 4) {
          let x = rng() * 10;
          while (x < W) {
            const rx = 5.5 + rng() * 7, ry = 3.8 + rng() * 2.6;
            stone(x + rx, gy + ry * 0.9 + (rng() - 0.5) * 2, rx, ry, (rng() - 0.5) * 0.5, 0.74 + rng() * 0.22);
            if (rng() < 0.3) stone(x + rx * 2 + 1, gy + 1 + rng() * 6, 1.6 + rng() * 1.4, 1.3 + rng(), rng() * 3, 0.7 + rng() * 0.2);
            x += rx * 2 + 0.2 + rng() * 1.2;
          }
        }
      },
      stucco(rng) { speckle(rng, 2600, 0.88, 0.98); },
      // Japanese mosaic tile (45 x 95 mm): fine courses of small tiles, each its own tone, with pale
      // joints, the kind clad on mansions from the 1970s on
      'tile-cladding'(rng) { courses(rng, H / 56, W / 64, 0.05, 0.8, 1, 1.02); },
      // ALC panels: 600 mm wide autoclaved-concrete boards standing up the wall, thin joints, a
      // faint pitted grain
      'alc-panel'(rng) {
        speckle(rng, 2200, 0.9, 0.98);
        for (let x = 0; x < W; x += W / 10.67) { rect(x, y0, 1, y1 - y0, 0.72); rect(x + 1, y0, 1, y1 - y0, 0.97); }
      },
      // pressed copper sheet (doban) on an old shop front: small squares laid on the diagonal,
      // each a slightly different patina, with pale streaks where rain runs down
      'copper-front'(rng) {
        const s = 9;
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(Math.PI / 4);
        for (let y = -W; y < W; y += s) for (let x = -W; x < W; x += s) {
          rect(x, y, s, s, 0.78 + rng() * 0.2);
          rect(x, y, s, 0.8, 0.62);
          rect(x, y, 0.8, s, 0.62);
        }
        ctx.restore();
        for (let i = 0; i < 40; i++) { const x = rng() * W; rect(x, y0 + rng() * 20, 1 + rng() * 2, 30 + rng() * 80, 1); }
      },
      // weathered concrete: board-formed render gone grey, dark rain streaks running down from the
      // top of the wall and the form-tie holes
      'weathered-concrete'(rng) {
        speckle(rng, 1400, 0.86, 0.98);
        for (let i = 0; i < 46; i++) {
          const x = rng() * W, len = 20 + rng() * 90, w = 1 + rng() * 3, v = 0.62 + rng() * 0.2;
          for (let k = 0; k < len; k += 2) rect(x + (rng() - 0.5), y0 + k, w * (1 - k / len), 2, v + (k / len) * 0.25);
        }
        for (let x = 16; x < W; x += 32) for (const y of [24, H - 24]) rect(x, y, 2, 2, 0.6);
      },
      // Okinawa's coral limestone (nozura-zumi): rounded, irregular pale blocks packed in loose
      // courses, deep joints, the stone pitted with dark pores
      'coral-stone'(rng) {
        paint.fieldstone(rng);
        for (let i = 0; i < 900; i++) { const x = rng() * W, y = y0 + rng() * (y1 - y0); rect(x, y, 0.8 + rng() * 1.4, 0.8 + rng() * 1.2, 0.38 + rng() * 0.2); }
      },
      adobe(rng) {
        speckle(rng, 2200, 0.86, 0.98);
        for (let y = y0; y < y1; y += H / 4) rect(0, y + rng() * 6, W, 2, 0.93);
      },
      concrete(rng) {
        speckle(rng, 900, 0.92, 0.99);
        rect(0, 0, W, 1.5, 0.74);
        for (let x = 0; x < W; x += W / 2) rect(x, y0, 1.5, y1 - y0, 0.74);
        for (let x = 16; x < W; x += 32) for (const y of [24, H - 24]) rect(x, y, 2, 2, 0.7);
      },
      glass() {
        for (let x = 0; x < W; x += 32) rect(x, y0, 2, y1 - y0, 0.68);
        rect(0, 0, W, 2, 0.68);
        rect(0, H / 2, W, 1, 0.8);
      },
      'metal-panel'() {
        for (let x = 0; x < W; x += 32) {
          rect(x, y0, 1.5, y1 - y0, 0.66);
          rect(x + 1.5, y0, 1.5, y1 - y0, 0.95);
        }
        rect(0, 0, W, 1, 0.78);
      },
      'corrugated-metal'() { for (let x = 0; x < W; x++) rect(x, y0, 1, y1 - y0, 0.84 + 0.16 * Math.sin((x / 4) * Math.PI * 2)); },
      log() {
        const lh = H / 8;
        for (let y = Math.floor(y0 / lh) * lh; y < y1; y += lh) for (let i = 0; i < lh; i++) rect(0, y + i, W, 1, 0.55 + 0.45 * Math.sin(((i + 0.5) / lh) * Math.PI));
      },
      // a traditional Japanese house: white plaster between dark timber posts, a beam under the
      // eaves of each storey, and below the sills a skirt of dark cedar boards with battens
      // (the row's foot, canvas y = H, is the floor)
      'jp-plaster-timber'(rng) {
        speckle(rng, 700, 0.94, 1);
        const dk = 0.27, skirt = H * 0.7;
        rect(0, y0, W, GUT + 6, dk); // the beam under the storey above
        for (let x = 0; x < W; x += 58) rect(x, y0, 6, y1 - y0, dk); // posts about 1.45 m apart
        rect(0, skirt, W, y1 - skirt, dk * 1.05);
        for (let y = skirt; y < y1; y += H / 28) rect(0, y, W, 1, dk * 0.8);
        for (let x = 0; x < W; x += 20) rect(x, skirt, 2, y1 - skirt, dk * 0.7);
        rect(0, skirt - 2, W, 3, dk * 0.85);
      },
      // dark cedar boards laid overlapping (shitami-ita), held by thin battens every half metre,
      // the grain and the charring uneven
      'jp-cedar-board'(rng) {
        for (let i = 0; i < 380; i++) rect(rng() * W, y0 + rng() * (y1 - y0), 8 + rng() * 26, 1, 0.84 + rng() * 0.22);
        laps(H / 14, 0.55, 0.8);
        for (let x = 0; x < W; x += 20) { rect(x, y0, 3, y1 - y0, 0.78); rect(x + 3, y0, 1, y1 - y0, 0.55); }
      },
      'half-timber'(rng) {
        speckle(rng, 900, 0.93, 0.99);
        const beam = 0.3;
        rect(0, y0, W, GUT + 5, beam);
        rect(0, H - 5, W, GUT + 5, beam);
        for (let x = 0; x < W; x += 64) rect(x, y0, 5, y1 - y0, beam);
        ctx.strokeStyle = grey(beam);
        ctx.lineWidth = 4.5;
        for (let x = 0, i = 0; x < W; x += 64, i++) {
          if (i % 2) continue;
          ctx.beginPath();
          ctx.moveTo(x + 5, H - 5);
          ctx.lineTo(x + 64, 5);
          ctx.stroke();
        }
      },
      'asphalt-shingle'(rng) {
        speckle(rng, 3000, 0.84, 1);
        const ch = H / 16;
        for (let y = Math.floor(y0 / ch) * ch, row = 0; y < y1; y += ch, row++) {
          rect(0, y, W, 1.4, 0.62);
          for (let x = (row % 2) * 8; x < W; x += 16) rect(x, y, 1, ch * 0.6, 0.72);
        }
      },
      'standing-seam-metal'() {
        for (let x = 0; x < W; x += 16) {
          rect(x, y0, 1.5, y1 - y0, 0.6);
          rect(x + 1.5, y0, 1.5, y1 - y0, 0.97);
        }
      },
      slate(rng) { courses(rng, H / 16, W / 24, 0.15, 0.76, 1, 0.6); },
      'clay-tile'() {
        for (let x = 0; x < W; x++) rect(x, y0, 1, y1 - y0, 0.68 + 0.32 * Math.abs(Math.sin((x / 8) * Math.PI)));
        for (let y = Math.floor(y0 / 16) * 16; y < y1; y += 16) {
          ctx.globalAlpha = 0.45;
          rect(0, y, W, 2, 0.45);
          ctx.globalAlpha = 1;
        }
      },
      'wood-shake'(rng) { courses(rng, H / 12, 9, 0.9, 0.72, 1, 0.55); },
      // Japanese san-gawara (J-tile): rows of shallow S-waves running up the slope, each wave lit on
      // one flank and shaded on the other, and a deep shadow under every course's lapped edge
      kawara(rng) {
        const P = 13, ch = 11;
        for (let x = 0; x < W; x++) {
          const t = (x % P) / P, v = 0.66 + 0.34 * Math.pow(Math.sin(t * Math.PI), 0.7) - (t > 0.75 ? 0.12 : 0);
          rect(x, y0, 1, y1 - y0, v);
        }
        for (let y = Math.floor(y0 / ch) * ch; y < y1; y += ch) {
          rect(0, y, W, 1.6, 0.42);
          rect(0, y + 1.6, W, 1, 0.58);
          for (let x = 0; x < W; x += P) rect(x + P * 0.5, y + 2, 2, 2, 0.95 + rng() * 0.05); // the round lip of each tile
        }
      },
      // Okinawan red tile: wide pan tiles between raised cover tiles, every cover bedded in a rib of
      // white lime mortar either side (lightest in the sheet, so it reads paler than the red)
      'ryukyu-tile'(rng) {
        const P = 16;
        for (let x = 0; x < W; x += P) {
          rect(x, y0, P, y1 - y0, 0.7);
          rect(x + 3, y0, P - 9, y1 - y0, 0.76);
          rect(x + P - 6, y0, 1.5, y1 - y0, 1); // mortar
          rect(x + P - 4.5, y0, 3, y1 - y0, 0.86); // the cover tile
          rect(x + P - 1.5, y0, 1.5, y1 - y0, 1); // mortar
        }
        for (let y = Math.floor(y0 / 14) * 14; y < y1; y += 14) rect(0, y, W, 1.2, 0.55 + rng() * 0.08);
      },
      membrane(rng) {
        speckle(rng, 700, 0.93, 0.99);
        for (let x = 0; x < W; x += 64) rect(x, y0, 1, y1 - y0, 0.9);
      },
    };
    SHEET_ROWS.forEach((name, i) => {
      ctx.save();
      ctx.scale(S, S);
      ctx.beginPath();
      ctx.rect(0, i * PITCH, W, PITCH);
      ctx.clip();
      ctx.translate(0, i * PITCH + GUT);
      rect(0, y0, W, y1 - y0, 1);
      (paint[name] || paint.plain)(U.mulberry32(977 + i * 131));
      ctx.restore();
    });
    return cv;
  }
  let sheetTex = null;
  function sheetTexture() {
    if (sheetTex) return sheetTex;
    sheetTex = new THREE.CanvasTexture(paintSheet());
    sheetTex.colorSpace = THREE.SRGBColorSpace;
    sheetTex.wrapS = THREE.RepeatWrapping;
    sheetTex.wrapT = THREE.ClampToEdgeWrapping;
    sheetTex.anisotropy = 4;
    return sheetTex;
  }
  V3.sheetCanvas = paintSheet;
  // The same sheet as a relief: its shading already marks what is recessed (joints, the shadow
  // under each board) dark and what stands proud light, so brightness is read as height and
  // turned into a normal map. Light then catches courses, laps and seams as the sun moves.
  let sheetNrm = null;
  function sheetNormal() {
    if (sheetNrm) return sheetNrm;
    const src = paintSheet(), w = src.width, hh = src.height;
    const px = src.getContext('2d').getImageData(0, 0, w, hh).data;
    const Hm = new Float32Array(w * hh);
    for (let i = 0; i < w * hh; i++) Hm[i] = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = hh;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(w, hh), out = img.data, K = 5 * Math.sqrt(sheetScale());
    const at = (x, y) => Hm[Math.max(0, Math.min(hh - 1, y)) * w + ((x + w) % w)]; // tiles sideways, not up and down
    for (let y = 0; y < hh; y++) {
      for (let x = 0; x < w; x++) {
        // Sobel slopes; the picture's rows run downward while the texture's v runs up
        const dx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
        const dy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
        let nx = (-dx * K) / 4, ny = (dy * K) / 4;
        const l = Math.hypot(nx, ny, 1), o = (y * w + x) * 4;
        out[o] = Math.round((nx / l * 0.5 + 0.5) * 255);
        out[o + 1] = Math.round((ny / l * 0.5 + 0.5) * 255);
        out[o + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
        out[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    sheetNrm = new THREE.CanvasTexture(cv);
    sheetNrm.wrapS = THREE.RepeatWrapping;
    sheetNrm.wrapT = THREE.ClampToEdgeWrapping;
    sheetNrm.anisotropy = 4;
    return sheetNrm;
  }

  // ---- roofs ---------------------------------------------------------------------------------
  // Roof over a four-cornered section whose ridge runs from ridge[0] to ridge[1]. Returns the
  // height of its peak, or false when the shape doesn't suit. `row` is the roofing pattern.
  // What the roof being built needs to know about its building: the outline (to tell outer edges,
  // which overhang, from edges inside the building, which don't), the trim colour and how far the
  // roof reaches past the walls, and the wall's siding so gable ends carry it on up. Set by
  // addBuilding around its pitchedRoof call; null leaves roofs flush and gables plain.
  let roofCtx = null;
  let roofPitch = 1; // how steep pitched roofs are, as a share of a house's: industrial sheds are low
  // A home's roof over a wide span flattens, as real big roofs do (about 6/12 rather than 9/12):
  // above roofCap it rises at a quarter of the rate, so a mansion's roof stands about 5 m high,
  // not as tall as its two floors of wall. Set by addBuilding for homes only (a church or a hall
  // keeps its steep roof); an ordinary house's span never reaches it.
  let roofCap = Infinity;
  const roofRise = (span, k) => {
    const h = span * k;
    return (h > roofCap ? roofCap + (h - roofCap) * 0.25 : h) * roofPitch;
  };
  const TRIM_DROP = 0.2; // how far fascia and rake boards hang below the roof edge
  // A vertical wall face (a triangle or a four-sided piece, three.js coordinates) with the wall's
  // siding: cut into storey-high bands so the pattern lines up with the walls below.
  function wallFace(geo, pts, k) {
    const sk = roofCtx && roofCtx.skin;
    let far = pts[1], fd = 0;
    for (const q of pts) {
      const d = Math.hypot(q[0] - pts[0][0], q[2] - pts[0][2]);
      if (d > fd) {
        fd = d;
        far = q;
      }
    }
    const ux = fd > 1e-6 ? (far[0] - pts[0][0]) / fd : 1, uz = fd > 1e-6 ? (far[2] - pts[0][2]) / fd : 0;
    // walls running north-south are a shade darker, as walls() draws them
    const kk = Math.abs(ux) > Math.abs(uz) ? k : shadeRgb(k, 0.86);
    if (!sk || !geo.uv) {
      for (let i = 1; i < pts.length - 1; i++) geo.tri(pts[0], pts[i], pts[i + 1], kk);
      return;
    }
    const clip = (poly, y, keepAbove) => {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ina = keepAbove ? a[1] >= y : a[1] <= y, inb = keepAbove ? b[1] >= y : b[1] <= y;
        if (ina) out.push(a);
        if (ina !== inb) {
          const t = (y - a[1]) / (b[1] - a[1]);
          out.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]);
        }
      }
      return out;
    };
    let lo = Infinity, hi = -Infinity;
    for (const q of pts) {
      lo = Math.min(lo, q[1]);
      hi = Math.max(hi, q[1]);
    }
    const [vb, vt] = sk.row;
    for (let zb = sk.base + Math.floor((lo - sk.base) / sk.fh + 1e-6) * sk.fh; zb < hi - 0.01; zb += sk.fh) {
      const band = clip(clip(pts, zb, true), zb + sk.fh, false);
      if (band.length < 3) continue;
      const uv = band.map((q) => [((q[0] - pts[0][0]) * ux + (q[2] - pts[0][2]) * uz) / TILE_M, vb + ((q[1] - zb) / sk.fh) * (vt - vb)]);
      for (let i = 1; i < band.length - 1; i++) geo.tri(band[0], band[i], band[i + 1], kk, uv[0], uv[i], uv[i + 1]);
    }
  }
  function quadRoof(geo, kind, fp, ridge, zE, wallCol, roofCol, row) {
    if (fp.length !== 4 || !ridge) return false;
    const [ra, rb] = ridge;
    let dx = rb[0] - ra[0], dy = rb[1] - ra[1];
    const cx = (fp[0][0] + fp[1][0] + fp[2][0] + fp[3][0]) / 4, cy = (fp[0][1] + fp[1][1] + fp[2][1] + fp[3][1]) / 4;
    let dl = Math.hypot(dx, dy);
    if (dl < 0.01) {
      // a hip on a square footprint has a ridge of no length: take the longer side's direction
      const e0 = Math.hypot(fp[1][0] - fp[0][0], fp[1][1] - fp[0][1]), e1 = Math.hypot(fp[2][0] - fp[1][0], fp[2][1] - fp[1][1]);
      const a = e0 >= e1 ? fp[0] : fp[1], b = e0 >= e1 ? fp[1] : fp[2];
      dx = b[0] - a[0];
      dy = b[1] - a[1];
      dl = Math.hypot(dx, dy);
    }
    dx /= dl;
    dy /= dl;
    const along = (p) => (p[0] - cx) * dx + (p[1] - cy) * dy, across = (p) => -(p[0] - cx) * dy + (p[1] - cy) * dx;
    const L = fp.filter((p) => across(p) > 0).sort((p, q) => along(p) - along(q)), Rt = fp.filter((p) => across(p) <= 0).sort((p, q) => along(p) - along(q));
    if (L.length !== 2 || Rt.length !== 2) return false;
    const [L0, L1] = L, [R0, R1] = Rt;
    const span = Math.max(2, Math.hypot(L0[0] - R0[0], L0[1] - R0[1]));
    const e0 = [(L0[0] + R0[0]) / 2, (L0[1] + R0[1]) / 2], e1 = [(L1[0] + R1[0]) / 2, (L1[1] + R1[1]) / 2];
    const len = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
    const P3 = (p, z) => w3(p[0], p[1], z);
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const roof2 = shadeRgb(roofCol, 0.88);
    const [vb, vt] = row;
    const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    // Overhang: a face edge that lies along the building's outline reaches out past the wall, in
    // the face's own slope, with a fascia board hanging under it and a soffit back to the wall; a
    // gable end's slopes reach out sideways too, edged with a rake board. Edges inside the
    // building (ridges, knees, valleys, a cross gable meeting the main roof) stay where they are.
    const RX = roofCtx, OV = RX ? RX.o : 0;
    const onEdge = (p, q) => {
      if (!RX) return false;
      const ol = RX.outline3;
      for (let i = 0; i < ol.length; i++) {
        const s0 = ol[i], s1 = ol[(i + 1) % ol.length], ex = s1[0] - s0[0], ez = s1[1] - s0[1], l2 = ex * ex + ez * ez || 1;
        const near = (r) => {
          const t = U.clamp(((r[0] - s0[0]) * ex + (r[2] - s0[1]) * ez) / l2, 0, 1);
          return Math.hypot(r[0] - s0[0] - ex * t, r[2] - s0[1] - ez * t) < 0.03;
        };
        if (near(p) && near(q)) return true;
      }
      return false;
    };
    const perpH = (q, a, d) => {
      const ex = d[0] - a[0], ez = d[2] - a[2], l = Math.hypot(ex, ez) || 1;
      return Math.abs((q[0] - a[0]) * ez - (q[2] - a[2]) * ex) / l;
    };
    const away = (q, from, k) => [q[0] + (q[0] - from[0]) * k, q[1] + (q[1] - from[1]) * k, q[2] + (q[2] - from[2]) * k];
    const unitH = (a, b) => {
      const ex = b[0] - a[0], ez = b[2] - a[2], l = Math.hypot(ex, ez) || 1;
      return [ex / l, 0, ez / l];
    };
    const perpOK = (a, b, d) => {
      const u = unitH(a, b), v = unitH(a, d);
      return Math.abs(u[0] * v[0] + u[2] * v[2]) < 0.06;
    };
    const addv = (q, v, k) => [q[0] + v[0] * k, q[1] + v[1] * k, q[2] + v[2] * k];
    const down = (q) => [q[0], q[1] - TRIM_DROP, q[2]];
    const tk = RX ? RX.trim : null, sk2 = RX ? shadeRgb(RX.trim, 0.8) : null;
    // fascia along the eave P0-P1, soffit back to the wall line W0-W1
    const fascia = (P0, P1, W0, W1) => {
      const Q0 = down(P0), Q1 = down(P1);
      geo.quad(P0, Q0, Q1, P1, tk);
      geo.quad(Q0, [W0[0], Q0[1], W0[2]], [W1[0], Q1[1], W1[2]], Q1, sk2);
    };
    // rake board along a gable edge P0-P1, soffit back toward the gable wall (direction `back`)
    const rake = (P0, P1, back) => {
      const Q0 = down(P0), Q1 = down(P1);
      geo.quad(P0, Q0, Q1, P1, tk);
      geo.quad(Q0, addv(Q0, back, OV), addv(Q1, back, OV), Q1, sk2);
    };
    // a roof face given as eave, ridge, ridge, eave (the pattern runs along the eave)
    const rq = (a, b, c, d, k) => {
      let A = a, B = b, C = c, D = d;
      if (RX) {
        const eave = onEdge(a, d), high = onEdge(b, c), ud = unitH(a, d), back = [-ud[0], 0, -ud[2]];
        if (eave) {
          A = away(a, b, OV / Math.max(0.3, perpH(b, a, d)));
          D = away(d, c, OV / Math.max(0.3, perpH(c, a, d)));
        }
        if (high) {
          B = away(b, a, OV / Math.max(0.3, perpH(a, b, c)));
          C = away(c, d, OV / Math.max(0.3, perpH(d, b, c)));
        }
        const rakeA = onEdge(a, b) && perpOK(a, b, d), rakeD = onEdge(d, c) && perpOK(d, c, a);
        if (rakeA) {
          A = addv(A, ud, -OV);
          B = addv(B, ud, -OV);
        }
        if (rakeD) {
          D = addv(D, ud, OV);
          C = addv(C, ud, OV);
        }
        if (eave) fascia(A, D, rakeA ? addv(a, ud, -OV) : a, rakeD ? addv(d, ud, OV) : d);
        if (high) fascia(B, C, rakeA ? addv(b, ud, -OV) : b, rakeD ? addv(c, ud, OV) : c);
        if (rakeA) rake(A, B, ud);
        if (rakeD) rake(D, C, back);
      }
      const u = d3(A, D) / TILE_M;
      geo.quadT(A, B, C, D, k, [0, vb], [0, vt], [u, vt], [u, vb]);
      if (RX && RX.faces) RX.faces.push([A, B, C, D].map(m3)); // (a kawara roof's faces, for the close level)
    };
    // a triangular face given as eave, peak, eave
    const rt = (a, b, c, k) => {
      let A = a, C = c;
      if (RX && onEdge(a, c)) {
        const sc = OV / Math.max(0.3, perpH(b, a, c));
        A = away(a, b, sc);
        C = away(c, b, sc);
        fascia(A, C, a, c);
      }
      const u = d3(A, C) / TILE_M;
      geo.tri(A, b, C, k, [0, vb], [u / 2, vt], [u, vb]);
      if (RX && RX.faces) RX.faces.push([A, b, b, C].map(m3));
    };
    const wt = (a, b, c) => wallFace(geo, [a, b, c], wallCol);
    const wq = (a, b, c, d) => wallFace(geo, [a, b, c, d], wallCol);
    if (kind === 'gable' || kind === 'gambrel' || kind === 'cross-gable' || kind === 'saltbox' || kind === 'jerkinhead') {
      const rise = roofRise(span, kind === 'gambrel' ? 0.5 : kind === 'saltbox' ? 0.3 : 0.36), top = zE + rise;
      if (kind === 'gable' || kind === 'cross-gable') {
        rq(P3(L0, zE), P3(e0, top), P3(e1, top), P3(L1, zE), roofCol);
        rq(P3(R1, zE), P3(e1, top), P3(e0, top), P3(R0, zE), roof2);
        wt(P3(R0, zE), P3(e0, top), P3(L0, zE));
        wt(P3(L1, zE), P3(e1, top), P3(R1, zE));
        if (kind === 'cross-gable' && len > span * 0.9) {
          // a smaller gable across the middle, facing the street side
          const w = Math.min(span * 0.9, len * 0.45), t0 = 0.5 - w / len / 2, t1 = 0.5 + w / len / 2;
          const sub = [lerp2(L0, L1, t0), lerp2(L0, L1, t1), lerp2(R0, R1, t1), lerp2(R0, R1, t0)];
          const m0 = lerp2(sub[0], sub[1], 0.5), m1 = lerp2(sub[3], sub[2], 0.5);
          quadRoof(geo, 'gable', sub, [m0, m1], zE, wallCol, roofCol, row);
        }
      } else if (kind === 'saltbox') {
        // the ridge sits off-centre: a short steep side and a long shallow one
        const s0 = lerp2(e0, L0, 0.4), s1 = lerp2(e1, L1, 0.4);
        rq(P3(L0, zE), P3(s0, top), P3(s1, top), P3(L1, zE), roofCol);
        rq(P3(R1, zE), P3(s1, top), P3(s0, top), P3(R0, zE), roof2);
        wt(P3(R0, zE), P3(s0, top), P3(L0, zE));
        wt(P3(L1, zE), P3(s1, top), P3(R1, zE));
      } else if (kind === 'jerkinhead') {
        // a gable with its two peaks clipped off into small hips
        const t = 0.6, kz = zE + rise * t, clip = Math.min(len * 0.25, span * 0.3);
        const h0 = lerp2(e0, e1, clip / (len || 1)), h1 = lerp2(e1, e0, clip / (len || 1));
        const kL0 = lerp2(L0, e0, t), kL1 = lerp2(L1, e1, t), kR0 = lerp2(R0, e0, t), kR1 = lerp2(R1, e1, t);
        rq(P3(L0, zE), P3(kL0, kz), P3(kL1, kz), P3(L1, zE), roofCol);
        rq(P3(kL0, kz), P3(h0, top), P3(h1, top), P3(kL1, kz), roofCol);
        rq(P3(R1, zE), P3(kR1, kz), P3(kR0, kz), P3(R0, zE), roof2);
        rq(P3(kR1, kz), P3(h1, top), P3(h0, top), P3(kR0, kz), roof2);
        rt(P3(kR0, kz), P3(h0, top), P3(kL0, kz), shadeRgb(roofCol, 0.8));
        rt(P3(kL1, kz), P3(h1, top), P3(kR1, kz), shadeRgb(roofCol, 0.8));
        wq(P3(R0, zE), P3(kR0, kz), P3(kL0, kz), P3(L0, zE));
        wq(P3(L1, zE), P3(kL1, kz), P3(kR1, kz), P3(R1, zE));
      } else {
        const kz = zE + rise * 0.68, kL0 = lerp2(L0, e0, 0.42), kL1 = lerp2(L1, e1, 0.42), kR0 = lerp2(R0, e0, 0.42), kR1 = lerp2(R1, e1, 0.42);
        rq(P3(L0, zE), P3(kL0, kz), P3(kL1, kz), P3(L1, zE), roofCol);
        rq(P3(kL0, kz), P3(e0, top), P3(e1, top), P3(kL1, kz), roof2);
        rq(P3(R1, zE), P3(kR1, kz), P3(kR0, kz), P3(R0, zE), roofCol);
        rq(P3(kR1, kz), P3(e1, top), P3(e0, top), P3(kR0, kz), roof2);
        for (const [a, ka, e, kb, b] of [[R0, kR0, e0, kL0, L0], [L1, kL1, e1, kR1, R1]]) {
          wq(P3(a, zE), P3(ka, kz), P3(kb, kz), P3(b, zE));
          wt(P3(ka, kz), P3(e, top), P3(kb, kz));
        }
      }
      return top;
    }
    if (kind === 'irimoya') {
      // Japanese hip-and-gable: a hip roof below; above a break line the long slopes run on up to a
      // ridge whose ends stand as small vertical gables, set in from the hip ends (temples,
      // shrines, old farmhouses and the odd postwar house)
      const rise = roofRise(span, 0.36), top = zE + rise, t = 0.5, kz = zE + rise * t;
      const ax = [(e1[0] - e0[0]) / (len || 1), (e1[1] - e0[1]) / (len || 1)], d = Math.min((span / 2) * t, len * 0.3);
      const mv = (p, k) => [p[0] + ax[0] * k, p[1] + ax[1] * k];
      const kL0 = mv(lerp2(L0, e0, t), d), kR0 = mv(lerp2(R0, e0, t), d), kL1 = mv(lerp2(L1, e1, t), -d), kR1 = mv(lerp2(R1, e1, t), -d);
      const g0 = mv(e0, d), g1 = mv(e1, -d);
      rq(P3(L0, zE), P3(kL0, kz), P3(kL1, kz), P3(L1, zE), roofCol);
      rq(P3(kL0, kz), P3(g0, top), P3(g1, top), P3(kL1, kz), roofCol);
      rq(P3(R1, zE), P3(kR1, kz), P3(kR0, kz), P3(R0, zE), roofCol);
      rq(P3(kR1, kz), P3(g1, top), P3(g0, top), P3(kR0, kz), roofCol);
      rq(P3(R0, zE), P3(kR0, kz), P3(kL0, kz), P3(L0, zE), roof2);
      rq(P3(L1, zE), P3(kL1, kz), P3(kR1, kz), P3(R1, zE), roof2);
      wt(P3(kR0, kz), P3(g0, top), P3(kL0, kz));
      wt(P3(kL1, kz), P3(g1, top), P3(kR1, kz));
      return top;
    }
    if (kind === 'hip' || kind === 'pyramid') {
      const top = zE + roofRise(span, kind === 'pyramid' ? 0.36 : 0.3), inset = kind === 'pyramid' ? len / 2 : Math.min(span / 2, len / 2);
      const h0 = lerp2(e0, e1, inset / (len || 1)), h1 = lerp2(e1, e0, inset / (len || 1));
      rq(P3(L0, zE), P3(h0, top), P3(h1, top), P3(L1, zE), roofCol);
      rq(P3(R1, zE), P3(h1, top), P3(h0, top), P3(R0, zE), roofCol);
      rt(P3(R0, zE), P3(h0, top), P3(L0, zE), roof2);
      rt(P3(L1, zE), P3(h1, top), P3(R1, zE), roof2);
      return top;
    }
    if (kind === 'shed') {
      const top = zE + roofRise(span, 0.26);
      rq(P3(L0, zE), P3(R0, top), P3(R1, top), P3(L1, zE), roofCol);
      wq(P3(R1, zE), P3(R1, top), P3(R0, top), P3(R0, zE));
      wt(P3(R0, zE), P3(R0, top), P3(L0, zE));
      wt(P3(L1, zE), P3(R1, top), P3(R1, zE));
      return top;
    }
    if (kind === 'butterfly') {
      // two slopes falling to a valley down the middle; the walls rise to meet the high edges
      const top = zE + roofRise(span, 0.2), low = zE + 0.25;
      rq(P3(L0, top), P3(e0, low), P3(e1, low), P3(L1, top), roofCol);
      rq(P3(R1, top), P3(e1, low), P3(e0, low), P3(R0, top), roof2);
      wq(P3(L0, zE), P3(L1, zE), P3(L1, top), P3(L0, top));
      wq(P3(R1, zE), P3(R0, zE), P3(R0, top), P3(R1, top));
      for (const [a, e, b] of [[R0, e0, L0], [L1, e1, R1]]) {
        wt(P3(a, zE), P3(a, top), P3(e, low));
        wt(P3(e, low), P3(b, top), P3(b, zE));
        wt(P3(a, zE), P3(e, low), P3(b, zE));
      }
      return top;
    }
    if (kind === 'mansard') {
      const top = zE + 2.4, k = Math.min(0.3, 1.3 / (span / 2));
      const c = [cx, cy], q = fp.map((p) => lerp2(p, c, k));
      for (let i = 0; i < 4; i++) rq(P3(fp[i], zE), P3(q[i], top), P3(q[(i + 1) % 4], top), P3(fp[(i + 1) % 4], zE), i % 2 ? roof2 : roofCol);
      geo.quad(P3(q[0], top), P3(q[1], top), P3(q[2], top), P3(q[3], top), shadeRgb(roofCol, 0.75));
      return top;
    }
    return false;
  }
  // The whole roof of a building: one section, one per wing, or a tent over an odd outline.
  function pitchedRoof(geo, r, fp, zE, wallCol, roofCol) {
    const row = rowV(r.roofMaterial || 'asphalt-shingle');
    if (r.roofParts && r.roofParts.length) {
      // simpler shapes stand in on wings; where sections overlap they cut into each other as valleys
      const kind = ['cross-gable', 'saltbox', 'butterfly', 'shed'].includes(r.roof) ? 'gable' : r.roof === 'mansard' || r.roof === 'pyramid' || r.roof === 'irimoya' ? 'hip' : r.roof;
      let peak = false;
      for (const part of r.roofParts) {
        const p = quadRoof(geo, kind, ccw(part.quad), part.ridge, zE, wallCol, roofCol, row);
        if (p !== false) peak = Math.max(peak || 0, p);
      }
      return peak;
    }
    if (r.roofSkin) return skinRoof(geo, fp, zE, roofCol);
    if (fp.length === 4 && r.ridge) return quadRoof(geo, r.roof, fp, r.ridge, zE, wallCol, roofCol, row);
    if (fp.length >= 3 && !r.ridge) {
      // tent: every wall carries a slope up to a point over the middle
      const c = P.centroid(fp), top = zE + Math.max(1.5, roofRise(r.roofSpan || 8, 0.3)), apex = w3(c[0], c[1], top);
      const [vb, vt] = row;
      for (let i = 0; i < fp.length; i++) {
        const a = fp[i], b = fp[(i + 1) % fp.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) / TILE_M;
        geo.tri(w3(a[0], a[1], zE), w3(b[0], b[1], zE), apex, i % 2 ? shadeRgb(roofCol, 0.88) : roofCol, [0, vb], [u, vb], [u / 2, vt]);
      }
      return top;
    }
    return false;
  }
  // A sloped roof over any outline: the outline is shrunk a step at a time and each band between
  // two steps is a strip of slope. Narrow wings close to a ridge; wide parts end in a flat deck.
  function skinRoof(geo, fp, zE, roofCol) {
    const K = B.SKIN, dark = shadeRgb(roofCol, 0.88);
    const edgeDist = (shapes, x, y) => {
      let best = Infinity;
      for (const s of shapes) for (const ring of [s.polygon, ...(s.holes || [])]) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[j], b = ring[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
        const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
        if (d < best) best = d;
      }
      return best;
    };
    let cur = [{ polygon: fp, holes: [] }], z = zE;
    for (let k = 0; k < K.steps && cur.length; k++) {
      const next = P.offset(cur, -K.step), z1 = z + K.step * K.rise;
      const band = next.length ? P.diff(cur, next, 0) : cur;
      for (const s of band) {
        const pts = [s.polygon, ...(s.holes || [])].flat();
        const hs = pts.map((p) => (next.length && edgeDist(cur, p[0], p[1]) > K.step * 0.5 ? z1 : z));
        const tris = THREE.ShapeUtils.triangulateShape(s.polygon.map((p) => new THREE.Vector2(p[0], p[1])), (s.holes || []).map((h) => h.map((p) => new THREE.Vector2(p[0], p[1]))));
        for (const t of tris) {
          let [a, b, c] = t;
          const A = pts[a], Bp = pts[b], Cp = pts[c];
          if ((Bp[0] - A[0]) * (Cp[1] - A[1]) - (Bp[1] - A[1]) * (Cp[0] - A[0]) < 0) [b, c] = [c, b]; // facing up
          geo.tri(w3(pts[a][0], pts[a][1], hs[a]), w3(pts[b][0], pts[b][1], hs[b]), w3(pts[c][0], pts[c][1], hs[c]), hs[a] === hs[b] && hs[b] === hs[c] ? dark : roofCol);
        }
      }
      if (!next.length) return z;
      cur = next;
      z = z1;
    }
    for (const s of cur) cap(geo, ccw(s.polygon), z, dark);
    return z;
  }
  // a steeple: every wall carries a slope up to one point, as tall as the design says
  function spireRoof(geo, r, fp, zE, roofCol) {
    const c = P.centroid(fp), top = zE + r.spire, apex = w3(c[0], c[1], top), [vb, vt] = rowV(r.roofMaterial || 'asphalt-shingle');
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], b = fp[(i + 1) % fp.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) / TILE_M;
      geo.tri(w3(a[0], a[1], zE), w3(b[0], b[1], zE), apex, i % 2 ? shadeRgb(roofCol, 0.88) : roofCol, [0, vb], [u, vb], [u / 2, vt]);
    }
    return top;
  }
  function cap(geo, poly, z, k) {
    const tris = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const t of tris) geo.tri(w3(poly[t[0]][0], poly[t[0]][1], z), w3(poly[t[1]][0], poly[t[1]][1], z), w3(poly[t[2]][0], poly[t[2]][1], z), k);
  }
  // Walls from z0 up to z1. With `siding` ({row, base, floors, fh}) each storey above `base` is its
  // own strip carrying the wall material's pattern; anything below the base is a plain foundation.
  function walls(geo, poly, z0, z1, k, siding) {
    const dark = shadeRgb(k, 0.86);
    let run = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const kk = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? k : dark;
      const q = (za, zb, uv) => {
        const A = w3(a[0], a[1], za), Bq = w3(b[0], b[1], za), C = w3(b[0], b[1], zb), Dq = w3(a[0], a[1], zb);
        if (uv) geo.quadT(A, Bq, C, Dq, kk, [uv[0], uv[2]], [uv[1], uv[2]], [uv[1], uv[3]], [uv[0], uv[3]]);
        else geo.quad(A, Bq, C, Dq, kk);
      };
      if (!siding || !geo.uv) q(z0, z1);
      else {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u0 = run / TILE_M, u1 = (run + len) / TILE_M;
        run += len;
        if (siding.base > z0 + 0.01) q(z0, siding.base);
        for (let f = 0; f < siding.floors; f++) {
          const za = siding.base + f * siding.fh, zb = f === siding.floors - 1 ? z1 : za + siding.fh;
          if (zb > za + 0.01) q(za, zb, [u0, u1, siding.row[0], siding.row[1]]);
        }
      }
    }
  }
  // ---- how a generated building's walls are composed ------------------------------------------

  // The wall the front door is on: the one facing the street most squarely; of equals, the longest.
  // The part of the anticlockwise outline fp that lies at least d behind the line through p with
  // outward normal (nx, ny): a half-plane clip. Anticlockwise, or null when nothing is left.
  function clipBehind(fp, p, nx, ny, d) {
    const side = (q) => (q[0] - p[0]) * nx + (q[1] - p[1]) * ny + d; // <= 0 is kept
    const out = [];
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], c = fp[(i + 1) % fp.length], sa = side(a), sc = side(c);
      if (sa <= 0) out.push(a);
      if ((sa < 0 && sc > 0) || (sa > 0 && sc < 0)) {
        const t = sa / (sa - sc);
        out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
      }
    }
    return out.length >= 3 ? ccw(out) : null;
  }
  // How far the front face of a building stepped back by the road slant plane stands behind its
  // footprint's front wall at floor f (0 = the ground floor).
  const slantInset = (r, f) => {
    let d = 0;
    for (const [cut, inset] of r.slant || []) if (f >= cut) d = inset;
    return d;
  };
  function frontWallOf(fp, fd) {
    if (!fd) return -1;
    let best = -1, bd = 0.5, bl = 0;
    for (let i = 0; i < fp.length; i++) {
      const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 2.2) continue;
      const dot = ((q[1] - p[1]) / len) * fd[0] - ((q[0] - p[0]) / len) * fd[1];
      if (dot > bd + 0.01 || (best >= 0 && dot > bd - 0.01 && len > bl)) {
        best = i;
        bd = Math.max(bd, dot);
        bl = len;
      }
    }
    return best;
  }
  // A row of shops across a front of length len: for each shop its stretch [x0, x1] between the
  // pilasters (0.34 m wide), its door (centre dc, width dw) at the end r.shops says, and its glass
  // [g0, g1] filling the rest. Distances along the wall from its start.
  const PILASTER = 0.34;
  function shopBays(shops, len) {
    const n = shops.length, uw = len / n;
    return shops.map((s, k) => {
      const x0 = k * uw + (k ? PILASTER / 2 : PILASTER), x1 = (k + 1) * uw - (k < n - 1 ? PILASTER / 2 : PILASTER);
      const dw = 1.05, left = s.door !== 'right', dc = left ? x0 + 0.1 + dw / 2 : x1 - 0.1 - dw / 2;
      return { k, trade: s.trade, x0, x1, dw, dc, g0: left ? dc + dw / 2 + 0.12 : x0 + 0.06, g1: left ? x1 - 0.06 : dc - dw / 2 - 0.12, left, s };
    });
  }
  // What sort of front a building wears, read from its look so that edited and added types work:
  // industrial (high bands, loading doors), hall (a church: tall windows), band (offices: ribbons
  // and glass), shop (glazed ground floor only), house, or block (everything else of size).
  function facadeKind(r, type, fp, fh) {
    const ws = r.windowStyle, ch = B.character(type);
    if (r.look) return r.look; // a generated section that is its own sort of building (a farmhouse by a farm stand)
    if (B.BOATS.includes(ch) || B.FARMS.includes(ch) || ch === 'fishhouse') return 'block'; // a boat shed or a lobster pound is a wooden barn of a building, not a steel shed
    if (B.WORKS.includes(ch)) return 'industrial';
    if (ch === 'church') return 'hall';
    if (ch === 'strip' || ch === 'gas' || ch === 'fastfood' || ch === 'donut' || ch === 'convenience' || ch === 'pharmacy' || ch === 'bigbox' || ch === 'shack') return 'shop';
    if (ch === 'inn') return 'house'; // an inn: a big house, with its sign out front
    if (ch === 'garage') return 'garage';
    if (ch === 'bankhall') return 'house'; // an old bank: a Federal front, its windows in bays either side of the door
    if (ch === 'bank' || ch === 'hotel') return 'block';
    if (ch === 'firehouse' || ch === 'school' || ch === 'hall' || ch === 'police' || ch === 'hospital') return ws === 'ribbon' ? 'band' : 'block';
    if (ws === 'industrial-grid' || (fh >= 5 && r.floors <= 2 && ws !== 'arched' && ws !== 'storefront')) return 'industrial';
    if (ws === 'arched' && fh >= 5) return 'hall';
    if (ws === 'curtain-wall' || ws === 'ribbon') return 'band';
    if (ws === 'storefront') return 'shop';
    return Math.abs(P.area(fp)) < 260 && r.floors <= 3 ? 'house' : 'block';
  }
  // Where the window columns of one wall stand, as distances along it; every floor uses the same
  // columns, so windows line up. o: {len, role: front|side|rear, kind, spacing, door, party, seed, wall}.
  // Returns {cols, pitch (room each window has), gates (ground-floor big doors, offsets from the middle)}.
  function wallColumns(o) {
    const out = { cols: [], pitch: o.spacing, gates: [] };
    const { len, role, kind } = o;
    if (kind === 'industrial' && o.door) {
      if (len >= 13) out.gates.push(-len * 0.27, len * 0.27);
      if (len >= 34) out.gates.push(-len * 0.42, len * 0.42);
    }
    if (o.party && role === 'side' && kind !== 'band') return out; // a wall shared with the neighbour
    if (kind === 'garage') return out; // a parking garage is open decks, no windows (see garageDecks)
    if (kind === 'shop' && role !== 'front') return out; // shops are glazed to the street only
    if (kind === 'hall' && role === 'rear') return out;
    if (len < 3) return out;
    // windows keep clear of the corners
    const m = U.clamp(len * 0.1, 0.55, kind === 'band' ? 1.2 : 2.2), inner = len - 2 * m;
    let n = Math.floor(inner / o.spacing);
    if (n < 1) {
      if (inner < 1.3) return out;
      n = 1;
    }
    if (kind === 'hall' && o.door) {
      out.cols.push(len / 2); // only the window over the door
      return out;
    }
    if (kind === 'industrial') {
      // every other bay
      const k = Math.max(1, Math.round(n / 2)), gap = inner / k;
      for (let i = 0; i < k; i++) out.cols.push(m + gap * (i + 0.5));
      out.pitch = gap;
      return out;
    }
    if (kind === 'house' && role === 'front') {
      // A house front has windows beside its door: bays about 2.4 m apart (a house's rooms are
      // smaller than a block's), an odd number so the door takes the middle one, and never so few
      // that the door's bay is the only one (that left a narrow front with no windows at all).
      // Each bay needs 1.6 m so the windows either side clear the door.
      const fits = (k) => inner / k >= 1.6;
      n = Math.max(1, Math.floor(inner / Math.min(o.spacing, 2.4)));
      if (o.door) {
        if (n % 2 === 0) n = fits(n + 1) ? n + 1 : n - 1;
        if (n < 3 && fits(3)) n = 3;
        if (n < 3) {
          // too narrow for three bays: a window each side of the door, as wide apart as it can be
          const off = Math.min(len / 2 - m - 0.5, 1.6);
          if (off >= 1.45) { out.cols.push(len / 2 - off, len / 2 + off); out.pitch = Math.min(o.spacing, off * 2 - 0.2); return out; }
          n = 1;
        }
      }
    }
    // an odd count puts the door in the middle bay. A shop rounds up where its glass still fits
    // (2.3 m a bay): rounding down left a small drive-through's front one bay, the door's, and no glass.
    if (kind === 'shop' && o.door && n < 3 && inner / 3 >= 2.3) n = 3;
    if (o.door && n > 1 && n % 2 === 0) n = kind === 'shop' && inner / (n + 1) >= 2.3 ? n + 1 : n - 1;
    const even = () => {
      const gap = inner / n;
      for (let i = 0; i < n; i++) out.cols.push(m + gap * (i + 0.5));
      out.pitch = gap;
    };
    if (kind === 'band' || kind === 'shop' || kind === 'hall') even();
    else if (kind === 'house') {
      even();
      if (role !== 'front' && n > 1) {
        // sides and backs are quieter: some columns are left out, never all
        const drop = role === 'side' ? 0.42 : 0.2, keep = out.cols.filter((_, i) => rnd(o.seed, o.wall * 31 + i, 5) >= drop);
        out.cols = keep.length ? keep : [out.cols[Math.floor(n / 2)]];
      }
    } else {
      // a block: windows in pairs with a wider pier between pairs; on the front the middle bay
      // stands alone over the door
      if (n < 4) even();
      else {
        const gaps = []; // spacing between neighbouring windows, in units
        if (o.door) {
          const h = (n - 1) / 2, side = [];
          for (let i = 0; i < h; i++) side.push(i === 0 ? 1.35 : (i % 2 ? 0.72 : 1.3)); // out from the middle: pier, pair, pier, pair
          gaps.push(...side.slice().reverse(), ...side);
        } else for (let i = 0; i < n - 1; i++) gaps.push(i % 2 ? 1.3 : 0.72);
        const total = gaps.reduce((s, g) => s + g, 0), unit = Math.min(o.spacing * 1.25, (inner - 1.2) / total);
        let d = len / 2 - (total * unit) / 2;
        out.cols.push(d);
        for (const g of gaps) out.cols.push((d += g * unit));
        out.pitch = unit * 0.72;
      }
      if (role === 'side' && len < 9 && out.cols.length > 1) out.cols = [len / 2];
    }
    return out;
  }

  // Windows and doors of one part of a building that another part stands in front of (an attached
  // garage or a lower wing against the house's side): taken out. parts: [{poly, z0, top, r}], the
  // outline, its floor and wall top, and its resolved roof (ridge, roofSpan, roof) for how high the
  // roof stands over a spot. A window goes where any of three points just outside it (its middle
  // and both edges) is inside another part below that part's roof.
  function hideCovered(wins, from, parts) {
    const segDist = (x, y, p, q) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy || 1, t = U.clamp(((x - p[0]) * dx + (y - p[1]) * dy) / l2, 0, 1);
      return Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t);
    };
    const roofOver = (pt, x, y) => {
      const rr = pt.r;
      if (!rr.roof || B.flatRoof(rr.roof)) return pt.top + 0.4; // a parapet or coping
      const half = Math.max(1, (rr.roofSpan || 6) / 2), rise = half * 2 * 0.4 + 0.3;
      if (rr.ridge) return pt.top + rise * Math.max(0, 1 - segDist(x, y, rr.ridge[0], rr.ridge[1]) / half) + 0.2;
      return pt.top + rise; // a tent roof: as high as it gets
    };
    for (let k = wins.length - 1; k >= from; k--) {
      const w = wins[k], tx = -w.ny, ty = w.nx, bot = w.z - w.h / 2;
      let hid = false;
      for (const s of [0, -0.45, 0.45]) {
        const x = w.x + tx * w.w * s + w.nx * 0.3, y = w.y + ty * w.w * s + w.ny * 0.3;
        if (parts.some((pt) => bot > pt.z0 - 1 && bot < roofOver(pt, x, y) && P.inShape({ polygon: pt.poly }, x, y))) { hid = true; break; }
      }
      if (hid) wins.splice(k, 1);
    }
  }
  // The shortest wall that gets doors and windows: a designed wall's own rule (a curve's facets
  // are a metre or two) down to WALL_MIN_DESIGNED, anything else WALL_MIN. (designer.js agrees.)
  const WALL_MIN = 2.2, WALL_MIN_DESIGNED = 1;
  V3.WALL_MIN_DESIGNED = WALL_MIN_DESIGNED;
  // Where a building's doors are on the map: [{x, y, nx, ny}], (nx, ny) pointing out of the wall.
  // The same choice addBuilding makes below, so a front walk can lead to the door that is drawn.
  V3.stepsOf = (id) => { const c = bldKeep.get(id); return c ? c.steps || [] : []; };
  V3.doors = function (b) {
    // an estate house is built as its main part (addBuilding: MB.yard.built), so its doors are on
    // that part's walls. built() returns an already-built view (or a plain building) unchanged.
    if (MB.yard && MB.yard.built && b && b.resolved && b.resolved.massing) b = MB.yard.built(b);
    const r = b.resolved;
    if (!r || !r.footprint || r.footprint.length < 3) return [];
    const fp = ccw(r.footprint);
    const rules = r.facades && r.facades.length === fp.length && fp === r.footprint ? r.facades : null;
    const spec = WINDOWS[r.windowStyle] || WINDOWS['double-hung-1over1'];
    const out = [];
    const side = (i) => {
      const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return { p, len, tx: (q[0] - p[0]) / len, ty: (q[1] - p[1]) / len };
    };
    if (!rules && r.shops && r.shops.length) {
      // a row of shops (addBuilding: shopRow): each shop's own door on the front wall
      const i = frontWallOf(fp, r.frontDir);
      if (i < 0) return out;
      const w = side(i);
      for (const u of shopBays(r.shops, w.len)) out.push({ x: w.p[0] + w.tx * u.dc, y: w.p[1] + w.ty * u.dc, nx: w.ty, ny: -w.tx });
      return out;
    }
    if (!rules) {
      const spot = MB.yard ? MB.yard.door(b, fp) : null, i = spot ? spot.i : frontWallOf(fp, r.frontDir);
      if (i < 0) return out;
      const w = side(i), d = spot ? spot.d : w.len / 2;
      out.push({ x: w.p[0] + w.tx * d, y: w.p[1] + w.ty * d, nx: w.ty, ny: -w.tx });
      return out;
    }
    for (let i = 0; i < fp.length; i++) {
      const rule = rules[i], w = side(i);
      if (w.len >= WALL_MIN_DESIGNED && rule && rule.openings) {
        for (const o of rule.openings) if (o.kind === 'door' && o.z - o.h / 2 < 0.6 && !B.doorType(o.door).car) out.push({ x: w.p[0] + w.tx * o.x, y: w.p[1] + w.ty * o.x, nx: w.ty, ny: -w.tx });
        continue;
      }
      if (w.len < WALL_MIN_DESIGNED || !rule || rule.door == null || B.doorType(rule.doorType).car) continue;
      const sideSpec = rule.windowStyle ? WINDOWS[rule.windowStyle] || spec : spec;
      const bays = Math.max(1, Math.floor(w.len / (rule.spacing || sideSpec[2]))), gap = w.len / bays;
      const bay = U.clamp(Math.floor(rule.door * bays), 0, bays - 1);
      out.push({ x: w.p[0] + w.tx * gap * (bay + 0.5), y: w.p[1] + w.ty * gap * (bay + 0.5), nx: w.ty, ny: -w.tx });
    }
    return out;
  };
  // One building into the chunk's geometry; window and door rectangles go to `wins`.
  const FOUND_LIFT = 0.5;
  // which buildings stand on a foundation wall, their floor FOUND_LIFT up: houses of up to four floors
  const onFoundation = (type, r) => !!type && (type.fills || []).some((f) => f.use === 'residential') && !/apartment/.test(type.id || '') && r.floors <= 4;
  // how far the ground floor stands up on its foundation: a design's own height (designer.js), or
  // FOUND_LIFT for a house and nothing (a slab) for anything else
  // (type.foundation: a type's own height, a New York row house's high stoop over its garden level)
  const foundLift = (type, r) => (r && r.foundation != null ? Math.max(0, +r.foundation || 0) : type && type.foundation != null ? Math.max(0, +type.foundation || 0) : onFoundation(type, r) ? FOUND_LIFT : 0);
  V3.foundLift = (b) => (b && b.resolved ? foundLift(B.type(b.buildingType), b.resolved) : 0);
  // Set while building the plain far-off copy of a chunk: same shapes, heights and colours, but no
  // trim, overhangs, foundation ledges or steps; nobody can see them from that far.
  let lowDetail = false;
  const BUILD_NEAR = 450; // metres from the camera to a chunk's middle within which buildings are drawn in full
  // Where a placed thing stands: on a dock or quay deck if one covers the spot, else the ground.
  function standAt(x, y) {
    return MB.surfaces && MB.surfaces.standAt ? MB.surfaces.standAt(x, y) : Tn.groundAt(x, y);
  }
  // A building's pad, lifted onto any deck under its footprint (its corners and middle).
  function padOf(b) {
    const z = Tn.padHeight(b);
    return MB.surfaces && MB.surfaces.liftPad ? MB.surfaces.liftPad(b, z) : z;
  }
  // A brick chimney on the ridge: brick-pattern sides (the house's own brick if it is brick, else a
  // seeded brick red), a concrete crown a little proud of the stack, and a dark flue on top.
  // Square to the ridge, so it lines up with the roof it comes through.
  const CHIMNEY_BRICKS = ['#8a4a3a', '#7a3f33', '#6b3a2e', '#a35f4a', '#7f4c3e'];
  function chimney(geo, b, r, p, top, peak, wallCol) {
    const brickLike = MB.defaults.vocab.brickLike.includes(r.wallMaterial);
    const k = brickLike ? wallCol : col(CHIMNEY_BRICKS[Math.floor(B.rng(b.seed, 'chimney')() * CHIMNEY_BRICKS.length)]);
    const row = rowV(brickLike ? r.wallMaterial : 'brick');
    const ang = Math.atan2(r.ridge[1][1] - r.ridge[0][1], r.ridge[1][0] - r.ridge[0][0]), ux = Math.cos(ang), uy = Math.sin(ang);
    const sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, c]) => [p[0] + ux * a - uy * c, p[1] + uy * a + ux * c]);
    const z0 = top - 0.3, z1 = peak + 1.5, hw = 0.38;
    const n = Math.max(1, Math.round((z1 - z0) / (r.floorHeight || 3.2))); // brick courses the size of the walls'
    walls(geo, sq(hw), z0, z1, k, { row, base: z0, floors: n, fh: (z1 - z0) / n });
    const crownK = col(0x9a978f), crown = sq(hw + 0.06);
    walls(geo, crown, z1, z1 + 0.12, crownK);
    cap(geo, crown, z1 + 0.12, crownK);
    const flue = sq(0.13);
    walls(geo, flue, z1 + 0.12, z1 + 0.42, col(0x8c5a46));
    cap(geo, flue, z1 + 0.42, col(0x222222));
  }
  // What a sit-down restaurant is inside, for the same building every time: a bar and tables (7),
  // a diner (11) or a pizzeria (12). The Northeast leans to diners.
  const NE = ['classic-northeast-urban', 'coastal-new-england', 'northeast-colonial'];
  function restaurantKind(seed, biome) {
    const t = B.rng(seed, 'cuisine')(), ne = NE.includes(biome);
    return t < (ne ? 0.42 : 0.25) ? 11 : t < (ne ? 0.72 : 0.55) ? 12 : 7;
  }
  V3.restaurantKind = restaurantKind;
  // A portico on a wall of length len facing (nx, ny): columns the height of the front (up to two
  // floors) and a flat porch roof over the door at (dx, dy), an even count so none stands before it.
  // (ped: a grand portico, feature 'pediment': wider and deeper, its columns up to three floors,
  // a triangular pediment over them as on a capitol or a bank)
  function portico(geo, dx, dy, tx, ty, nx, ny, len, fh, floors, z0, ang, trim, ped) {
    const pw = Math.min(len * (ped ? 0.6 : 0.5), ped ? 20 : 9) / 2, pd = ped ? 2.2 : 1.5, ph = Math.min(fh * Math.min(floors, ped ? 3 : 2), ped ? 13 : 7.5) - 0.3;
    const mx = dx + nx * pd, my = dy + ny * pd;
    geo.box(mx, z0 + ph + 0.3, -my, pw + 0.3, 0.3, pd + 0.2, ang, trim);
    geo.box(mx, z0 + 0.12, -my, pw + 0.3, 0.12, pd + 0.2, ang, shadeRgb(trim, 0.8));
    let n = Math.max(2, Math.min(ped ? 8 : 6, Math.round(pw / (ped ? 1.3 : 1))));
    if (n % 2) n = n < (ped ? 8 : 6) ? n + 1 : n - 1;
    const cr = ped ? U.clamp(ph * 0.045, 0.3, 0.5) : 0.24;
    for (let c = 0; c < n; c++) {
      const o = -pw + (2 * pw * c) / (n - 1);
      const cx = dx + tx * o + nx * (pd * 2 - 0.3), cy = dy + ty * o + ny * (pd * 2 - 0.3);
      if (ped) {
        cyl(geo, cx, cy, z0 + 0.24, z0 + ph, cr, 10, trim); // a round column, a square base and capital
        geo.box(cx, z0 + 0.4, -cy, cr + 0.12, 0.16, cr + 0.12, ang, trim);
        geo.box(cx, z0 + ph - 0.14, -cy, cr + 0.14, 0.14, cr + 0.14, ang, trim);
      } else geo.box(cx, z0 + ph / 2, -cy, 0.24, ph / 2, 0.24, ang, trim);
    }
    if (!ped) return;
    // the pediment: a low gable over the columns, its face to the street and its roof back to the wall
    const zt = z0 + ph + 0.6, hp = Math.min(pw * 0.32, 4.5), out = pd * 2 + 0.2, w = pw + 0.3;
    const at = (o, d, z) => w3(dx + tx * o + nx * d, dy + ty * o + ny * d, z);
    const L = at(-w, out, zt), R = at(w, out, zt), A = at(0, out, zt + hp), Lb = at(-w, -0.1, zt), Rb = at(w, -0.1, zt), Ab = at(0, -0.1, zt + hp);
    const face = shadeRgb(trim, 0.96), roofK = shadeRgb(trim, 0.8);
    geo.tri(L, R, A, face); geo.tri(L, A, R, face);
    geo.quad(L, A, Ab, Lb, roofK); geo.quad(L, Lb, Ab, A, roofK);
    geo.quad(A, R, Rb, Ab, roofK); geo.quad(A, Ab, Rb, R, roofK);
    const ip = at(0, out + 0.02, zt + hp * 0.35);
    geo.box(ip[0], ip[1], ip[2], w * 0.42, hp * 0.12, 0.03, ang, shadeRgb(trim, 0.88)); // a plaque in the tympanum
  }
  // An upright solid of revolution on map point (x, y): rings [[z, radius], ...] from the bottom up
  // (a last radius of 0 is a point), n sides, the first corner at angle rot. Domes, drums, obelisks.
  function lathe(geo, x, y, rings, n, k, rot) {
    const Q = (i, z, rad) => w3(x + rad * Math.cos((rot || 0) + (i / n) * 2 * Math.PI), y + rad * Math.sin((rot || 0) + (i / n) * 2 * Math.PI), z);
    for (let j = 0; j < rings.length - 1; j++) {
      const [za, ra] = rings[j], [zb, rb] = rings[j + 1], kk = rings[j][2] || k;
      for (let i = 0; i < n; i++) {
        const sk = i % 2 ? shadeRgb(kk, 0.94) : kk;
        if (rb === 0) geo.tri(Q(i + 1, za, ra), Q(i + 1, zb, 0), Q(i, za, ra), sk);
        else geo.quad(Q(i + 1, za, ra), Q(i + 1, zb, rb), Q(i, zb, rb), Q(i, za, ra), sk);
      }
    }
    const [zl, rl] = rings[rings.length - 1];
    if (rl > 0) for (let i = 0; i < n; i++) geo.tri(w3(x, y, zl), Q(i, zl, rl), Q(i + 1, zl, rl), rings[rings.length - 1][2] || k);
  }
  // A dome on a drum standing on the roof at (x, y) from z (feature 'dome' or 'gold-dome'): a drum
  // with a cornice, a ribbed hemisphere, a lantern with its own little dome. Returns its top.
  function domeGeo(geo, wins, x, y, z, R, wallK, trimK, domeK, great) {
    const hd = R * (great ? 0.75 : 0.55), n = great ? 28 : 20;
    if (great) {
      // the peristyle: columns round the drum on a ring of steps, under the drum's cornice
      lathe(geo, x, y, [[z - 0.3, R + 2.2, trimK], [z + 0.6, R + 2.2, trimK], [z + 0.6, R]], n, trimK);
      const nc = Math.max(12, Math.round((2 * Math.PI * (R + 1.4)) / 2.6)), cr = U.clamp(R * 0.045, 0.3, 0.7);
      for (let i = 0; i < nc; i++) {
        const a = (i / nc) * 2 * Math.PI, cx = x + Math.cos(a) * (R + 1.4), cy = y + Math.sin(a) * (R + 1.4);
        cyl(geo, cx, cy, z + 0.6, z + hd, cr, 8, trimK);
      }
      lathe(geo, x, y, [[z + hd, R + 2.2, trimK], [z + hd + 0.7, R + 2.2, trimK], [z + hd + 0.7, R]], n, trimK);
    }
    lathe(geo, x, y, [[z - 0.5, R + 0.4, trimK], [z + 0.5, R + 0.4, trimK], [z + 0.5, R], [z + hd, R, wallK], [z + hd, R + 0.35, trimK], [z + hd + 0.45, R + 0.35, trimK], [z + hd + 0.45, R]], n, wallK);
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * 2 * Math.PI, ux = Math.cos(a), uy = Math.sin(a);
      wins.push({ x: x + ux * (R + 0.02), y: y + uy * (R + 0.02), z: z + 0.5 + (hd - 0.5) * 0.5, w: Math.min(1.6, R * 0.32), h: Math.max(1.2, (hd - 0.5) * 0.55), nx: ux, ny: uy, k: col(0x2a2d33), frame: trimK, solid: true, role: 2.8 });
    }
    const zd = z + hd + 0.45, ring = [];
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2); ring.push([zd + R * 0.92 * Math.sin(a), Math.max(0.0001, R * Math.cos(a)), domeK]); }
    const rl = R * 0.17, zl = zd + R * 0.92 - 0.1;
    ring[ring.length - 1][1] = rl * 1.05;
    lathe(geo, x, y, ring, n, domeK);
    const hl = Math.max(1.2, R * 0.38);
    lathe(geo, x, y, [[zl, rl, trimK], [zl + hl, rl, trimK], [zl + hl, rl * 1.3, trimK], [zl + hl + 0.2, rl * 1.3, trimK], [zl + hl + 0.2, rl * 0.9, domeK], [zl + hl + 0.2 + rl * 0.8, rl * 0.5, domeK], [zl + hl + 0.3 + rl * 1.1, 0, domeK]], 10, trimK);
    return zl + hl + 0.3 + rl * 1.1;
  }
  // A colonnade (a part's structure 'colonnade', `colonnadeHeight` metres to the top of its attic):
  // a stepped podium the size of the outline, round columns all the way round its edge, an
  // entablature on them and a plain attic over it, open between the columns: a temple memorial's
  // peristyle, with whatever room stands inside it as a section of its own.
  function colonnadeGeo(geo, r, fp, z0, k, trimK) {
    const F = frameOf(fp), H = Math.max(6, r.height), L = F.L, W = F.W, ang = F.ang;
    const box = (a, b, z, ha, hz, hb, kk) => { const p = frAt(F, a, b); geo.box(p[0], z, -p[1], ha, hz, hb, ang, kk); };
    const step = 0.45, ns = 4, zp = z0 + step * ns; // the podium: four steps up from the ground
    for (let i = 0; i < ns; i++) box(0, 0, z0 + step * i + step / 2 - (i ? 0 : 1), L - i * 0.6, step / 2 + (i ? 0 : 1), W - i * 0.6, shadeRgb(k, 0.92 + i * 0.02));
    const hc = H * 0.72, cr = U.clamp(hc * 0.06, 0.4, 0.9), ia = L - ns * 0.6 - cr - 0.3, ib = W - ns * 0.6 - cr - 0.3;
    const sp = cr * 4.4, na = Math.max(2, Math.round((2 * ia) / sp)), nb = Math.max(2, Math.round((2 * ib) / sp));
    const col1 = (a, b) => { const p = frAt(F, a, b); cyl(geo, p[0], p[1], zp, zp + hc, cr, 12, trimK); box(a, b, zp + hc - 0.2, cr + 0.15, 0.2, cr + 0.15, trimK); box(a, b, zp + 0.15, cr + 0.12, 0.15, cr + 0.12, trimK); };
    for (let i = 0; i <= na; i++) for (const sb of [-1, 1]) col1(-ia + (2 * ia * i) / na, sb * ib);
    for (let j = 1; j < nb; j++) for (const sa of [-1, 1]) col1(sa * ia, -ib + (2 * ib * j) / nb);
    const ze = zp + hc, he = H - hc - step * ns;
    box(0, 0, ze + he * 0.2, ia + cr + 0.4, he * 0.2, ib + cr + 0.4, trimK); // the entablature
    box(0, 0, ze + he * 0.4 + 0.1, ia + cr + 0.6, 0.1, ib + cr + 0.6, shadeRgb(trimK, 0.9)); // its cornice
    box(0, 0, ze + he * 0.7 + 0.2, ia + cr - 0.2, he * 0.3, ib + cr - 0.2, k); // the attic
  }
  // An obelisk (a part's structure 'obelisk', `obeliskHeight` metres): a stepped stone base, a
  // square shaft tapering to two thirds of its width, a pyramid on top. The outline sets its base.
  function obeliskGeo(geo, r, fp, z0, k) {
    const F = frameOf(fp), H = Math.max(8, r.height), half = Math.max(0.6, Math.min(F.L, F.W)), rot = Math.atan2(F.u[1], F.u[0]) + Math.PI / 4;
    const c = F.c, sb = half * 0.42, wb = half - sb, wt = wb * 0.67, zs = z0 + sb * 1.1, zp = z0 + H - wt * 1.5;
    const base = shadeRgb(k, 0.9), D = Math.SQRT2;
    lathe(geo, c[0], c[1], [[z0 - 1.2, half * D, base], [z0 + sb * 0.55, half * D, base], [z0 + sb * 0.55, (half - sb * 0.5) * D, base], [zs, (half - sb * 0.5) * D, base], [zs, wb * D]], 4, k, rot);
    lathe(geo, c[0], c[1], [[zs, wb * D], [zp, wt * D], [z0 + H, 0]], 4, k, rot);
  }
  // A fire lookout (a part's structure 'lookout', `towerHeight` metres to the top of its roof, the
  // Northwest's): four timber legs splayed in under a glassed cab about 4.5 m square, girts and X
  // braces between them every 4 m or so, a catwalk with a rail round the cab, a pyramid roof with a
  // lightning rod. The outline sets how wide the legs stand; the walls' colour paints the timber.
  function lookoutGeo(geo, r, fp, z0, k, trim, roofCol) {
    const F = frameOf(fp), H = Math.max(10, r.height), cabH = 2.9, roofH = 1.6, D = Math.SQRT2;
    const c = F.c, hb = Math.max(2.6, Math.min(F.L, F.W) * 0.95), ht = 2.25, zf = z0 + H - cabH - roofH, zr = zf + cabH;
    const rot = Math.atan2(F.u[1], F.u[0]) + Math.PI / 4, dark = shadeRgb(k, 0.82);
    const half = (z) => hb + (ht - 0.25 - hb) * U.clamp((z - z0) / (zf - z0), 0, 1); // (the legs lean in as they rise)
    const at = (i, h2, z) => [c[0] + h2 * D * Math.cos(rot + (i * Math.PI) / 2), c[1] + h2 * D * Math.sin(rot + (i * Math.PI) / 2), z];
    for (let i = 0; i < 4; i++) {
      beam(geo, at(i, hb, z0 - 0.4), at(i, ht - 0.25, zf), 0.32, 0.32, k);
      lathe(geo, ...at(i, hb, 0).slice(0, 2), [[z0 - 0.5, 0.55], [z0 + 0.3, 0.55]], 4, col(0xa8a49a), rot); // its concrete pier
    }
    const n = Math.max(3, Math.round((zf - z0) / 4)), lv = Array.from({ length: n + 1 }, (_, j) => z0 + 0.5 + ((zf - 0.4 - z0 - 0.5) * j) / n);
    for (const zh of lv.slice(1)) for (let i = 0; i < 4; i++) beam(geo, at(i, half(zh), zh), at(i + 1, half(zh), zh), 0.2, 0.2, dark); // girts
    if (!lowDetail) for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) {
      const za = lv[j], zb = lv[j + 1];
      beam(geo, at(i, half(za), za), at(i + 1, half(zb), zb), 0.1, 0.1, dark); // X braces
      beam(geo, at(i + 1, half(za), za), at(i, half(zb), zb), 0.1, 0.1, dark);
    }
    // the catwalk round the cab, on the tower's top
    const R = ht + 0.95;
    lathe(geo, c[0], c[1], [[zf - 0.28, 0], [zf - 0.28, R * D], [zf, R * D]], 4, dark, rot);
    if (!lowDetail) {
      lathe(geo, c[0], c[1], [[zf + 1.0, (R - 0.05) * D], [zf + 1.08, (R - 0.05) * D], [zf + 1.08, (R + 0.03) * D], [zf + 1.0, (R + 0.03) * D], [zf + 1.0, (R - 0.05) * D]], 4, dark, rot);
      for (let i = 0; i < 4; i++) for (const t of [0, 0.5]) {
        const p = at(i, R, 0), q = at(i + 1, R, 0), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
        lathe(geo, x, y, [[zf, 0.06], [zf + 1.06, 0.06]], 4, dark, rot);
      }
    }
    // the cab: a wall to sill height, glass all round above it between corner posts, a head band
    const glass = col(0x2b3a45);
    lathe(geo, c[0], c[1], [[zf, ht * D], [zf + 0.95, ht * D]], 4, trim, rot);
    lathe(geo, c[0], c[1], [[zf + 0.95, (ht - 0.04) * D, glass], [zr - 0.3, (ht - 0.04) * D]], 4, glass, rot);
    lathe(geo, c[0], c[1], [[zr - 0.3, ht * D], [zr, ht * D]], 4, trim, rot);
    if (!lowDetail) for (let i = 0; i < 4; i++) for (const t of [0, 1 / 3, 2 / 3]) {
      const p = at(i, ht + 0.02, 0), q = at(i + 1, ht + 0.02, 0), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      lathe(geo, x, y, [[zf + 0.95, 0.07], [zr - 0.3, 0.07]], 4, trim, rot); // the posts between the panes
    }
    // the roof: a pyramid out past the walls, its soffit under, and the lightning rod
    lathe(geo, c[0], c[1], [[zr, ht * D, shadeRgb(trim, 0.8)], [zr, (ht + 0.55) * D], [zr + roofH, 0]], 4, roofCol, rot);
    lathe(geo, c[0], c[1], [[zr + roofH - 0.1, 0.05], [zr + roofH + 1.2, 0.03]], 4, col(0x3a3d42), rot);
  }
  // Tokyo landmarks (TOKYO_PACKS_PLAN.md phase 6). A rectangle's corners in a part's frame: the
  // point a along its long side and b across it from its middle, at height z.
  const tkAt = (F, a, b, z) => [F.c[0] + F.u[0] * a - F.u[1] * b, F.c[1] + F.u[1] * a + F.u[0] * b, z];
  // A roof over a rectangle of half sizes (hl, hw) in frame F: four slopes from its eaves at z up
  // to a ridge `rise` higher, the ridge `ridge` of hl long (0: a pyramid), and a soffit under it.
  function hipRect(geo, F, hl, hw, z, rise, ridge, k) {
    const P3 = (a, b, h) => w3(...tkAt(F, a, b, h).slice(0, 2), h);
    const r0 = P3(-ridge, 0, z + rise), r1 = P3(ridge, 0, z + rise);
    const c00 = P3(-hl, -hw, z), c10 = P3(hl, -hw, z), c11 = P3(hl, hw, z), c01 = P3(-hl, hw, z);
    geo.quad(c00, c10, r1, r0, k);
    geo.quad(c11, c01, r0, r1, shadeRgb(k, 0.9));
    geo.tri(c10, c11, r1, shadeRgb(k, 0.95));
    geo.tri(c01, c00, r0, shadeRgb(k, 0.95));
    geo.quad(c00, c01, c11, c10, shadeRgb(k, 0.6)); // the soffit
    return [[c00, r0, r1, c10], [c11, r1, r0, c01], [c10, r1, r1, c11], [c01, r0, r0, c00]].map((f) => f.map(m3)); // (its faces, for a kawara record)
  }
  // A lattice broadcast tower (structure 'lattice-tower', `towerHeight` metres to the antenna tip):
  // four legs splayed out to concrete footings and curving in as they rise, girts and X braces
  // between them, two glazed observation decks, a slimmer lattice and a mast above, painted in
  // bands of international orange and white.
  function latticeTowerGeo(geo, r, fp, z0) {
    const F = frameOf(fp), H = Math.max(60, r.height), D = Math.SQRT2, rot = Math.atan2(F.u[1], F.u[0]) + Math.PI / 4;
    const hb = Math.max(6, Math.min(F.L, F.W) * 0.92), zTop = z0 + H * 0.82, red = col(0xd8502a), white = col(0xf2f0ea), conc = col(0xa8a49a);
    const half = (z) => { const t = U.clamp((z - z0) / (zTop - z0), 0, 1); return hb * (0.07 + 0.93 * Math.pow(1 - t, 2.1)); };
    const band = (z) => { const t = (z - z0) / (H * 0.82); return t < 0.5 ? red : Math.floor((t - 0.5) * 14) % 2 ? white : red; };
    const at = (i, h2, z) => [F.c[0] + h2 * D * Math.cos(rot + (i * Math.PI) / 2), F.c[1] + h2 * D * Math.sin(rot + (i * Math.PI) / 2), z];
    const n = Math.max(12, Math.round((zTop - z0) / 7)), lv = Array.from({ length: n + 1 }, (_, j) => z0 + ((zTop - z0) * j) / n);
    for (let i = 0; i < 4; i++) {
      lathe(geo, ...at(i, hb, 0).slice(0, 2), [[z0 - 0.6, 2.4], [z0 + 1.2, 2.0], [z0 + 1.2, 0]], 4, conc, rot); // its footing
      { const p = at(i, hb, 0), q = at(i, half(lv[1]), lv[1]); cityRec({ k: 'lattice-foot', x: p[0], y: p[1], z: z0 + 1.2, up: [q[0] - p[0], q[1] - p[1], lv[1] - z0], rot, w: 1.3, col: band(z0) }); } // (its base plate, bolts and gussets close up)
      for (let j = 0; j < n; j++) beam(geo, at(i, half(lv[j]), lv[j]), at(i, half(lv[j + 1]), lv[j + 1]), 1.3 - 0.9 * (j / n), 1.3 - 0.9 * (j / n), band(lv[j])); // the legs
    }
    for (let j = 1; j <= n; j++) for (let i = 0; i < 4; i++) beam(geo, at(i, half(lv[j]), lv[j]), at(i + 1, half(lv[j]), lv[j]), 0.45, 0.45, band(lv[j])); // girts
    if (!lowDetail) for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) {
      const za = lv[j], zb = lv[j + 1], k = band(za);
      beam(geo, at(i, half(za), za), at(i + 1, half(zb), zb), 0.28, 0.28, k); // X braces
      beam(geo, at(i + 1, half(za), za), at(i, half(zb), zb), 0.28, 0.28, k);
    }
    // the base arches: a girder across each face a fifth of the way up
    const za = z0 + (zTop - z0) * 0.08;
    for (let i = 0; i < 4; i++) beam(geo, at(i, half(za), za), at(i + 1, half(za), za), 1.0, 1.4, red);
    // the observation decks: a glazed box round the lattice, a white floor band and roof
    const glass = col(0x2b3a45);
    for (const [t, hh, out] of [[0.4, 9, 5], [0.66, 5, 2.5]]) {
      const zd = z0 + H * t, R = (half(zd) + out) * D;
      lathe(geo, F.c[0], F.c[1], [[zd - 0.6, 0], [zd - 0.6, R], [zd + 0.6, R]], 4, white, rot);
      lathe(geo, F.c[0], F.c[1], [[zd + 0.6, R - 0.2, glass], [zd + hh - 0.8, R - 0.2]], 4, glass, rot);
      lathe(geo, F.c[0], F.c[1], [[zd + hh - 0.8, R], [zd + hh, R], [zd + hh, 0]], 4, white, rot);
    }
    // the mast: a slim lattice shaft, then a steel antenna, banded
    const h1 = half(zTop) + 0.2, zm = z0 + H * 0.93;
    for (let j = 0; j < 6; j++) {
      const a0 = zTop + ((zm - zTop) * j) / 6, a1 = zTop + ((zm - zTop) * (j + 1)) / 6, w0 = h1 * (1 - 0.5 * (j / 6)), w1 = h1 * (1 - 0.5 * ((j + 1) / 6));
      lathe(geo, F.c[0], F.c[1], [[a0, w0 * D], [a1, w1 * D]], 4, j % 2 ? white : red, rot);
    }
    for (let j = 0; j < 4; j++) {
      const a0 = zm + ((z0 + H - zm) * j) / 4, a1 = zm + ((z0 + H - zm) * (j + 1)) / 4;
      lathe(geo, F.c[0], F.c[1], [[a0, 0.7 - j * 0.12], [a1, 0.58 - j * 0.12]], 8, j % 2 ? white : red);
    }
  }
  // A torii (structure 'torii', its floor height tall): two round pillars on stone bases, the nuki
  // tie beam through them, the kasagi lintel over them sweeping up at its ends with a shimaki under
  // it, a tablet between nuki and lintel. Its walls' colour paints the timber, its roof colour the
  // lintel's top.
  function toriiGeo(geo, r, fp, z0, k, roofK) {
    const F = frameOf(fp), H = Math.max(3, r.height), span = Math.max(2.5, F.L * 0.62), rad = Math.max(0.18, H * 0.042);
    const stone = col(0x8f8a82), dk = shadeRgb(k, 0.85);
    const P = (a, b) => tkAt(F, a, b, 0);
    for (const a of [-span, span]) {
      const p = P(a, 0);
      cyl(geo, p[0], p[1], z0 - 0.2, z0 + 0.35, rad * 1.5, 12, stone, stone); // the stone base
      lathe(geo, p[0], p[1], [[z0 + 0.35, rad * 1.08], [z0 + H * 0.84, rad * 0.94]], 14, k); // the pillar
      lathe(geo, p[0], p[1], [[z0 + 0.35, rad * 1.18], [z0 + 0.9, rad * 1.18]], 14, col(0x2a2a2a)); // its black foot
    }
    const nz = z0 + H * 0.68, ang = Math.atan2(-F.u[1], F.u[0]);
    const box = (a, z, ha, hz, hb, kk) => { const p = P(a, 0); geo.box(p[0], z, -p[1], ha, hz, hb, ang, kk); };
    box(0, nz, span + rad * 2.6, H * 0.035, rad * 0.6, k); // the nuki
    box(0, (nz + z0 + H * 0.86) / 2, rad * 0.9, (z0 + H * 0.86 - nz) / 2, rad * 0.4, dk); // the tablet's post
    box(0, z0 + H * 0.865, span + rad * 3.2, H * 0.03, rad * 0.75, k); // the shimaki
    // the kasagi: a heavy lintel in five pieces, its ends sweeping up
    const L = span + rad * 4.4, zk = z0 + H * 0.92, th = H * 0.05, sweep = H * 0.06;
    const pts = [-1, -0.6, 0, 0.6, 1].map((f) => [f * L, zk + sweep * Math.pow(Math.abs(f), 2.4)]);
    for (let i = 0; i < 4; i++) {
      const [a0, h0] = pts[i], [a1, h1] = pts[i + 1], q0 = P(a0, 0), q1 = P(a1, 0);
      beam(geo, [q0[0], q0[1], h0], [q1[0], q1[1], h1], rad * 1.8, th, k);
      beam(geo, [q0[0], q0[1], h0 + th * 0.65], [q1[0], q1[1], h1 + th * 0.65], rad * 2.0, th * 0.35, roofK);
    }
    // its wedges, tablet and the kasagi's end caps close up (js/close-city.js)
    cityRec({ k: 'torii', x: F.c[0], y: F.c[1], c: F.c, u: F.u, z0, H, span, rad, nz, L, zk, th, sweep, col: k });
  }
  // A two-storey temple gate (structure 'temple-gate', its floor height to the ridge): red columns
  // in three bays, the middle one open as a passage with a great red paper lantern hung in it; a
  // tiled roof over the ground storey, an upper storey with a balcony, a deep hip roof on top.
  // Its walls' colour paints the timber, its roof colour the tiles.
  function templeGateGeo(geo, r, fp, z0, k, trim, roofK) {
    const F = frameOf(fp), H = Math.max(10, r.height), hl = F.L, hw = F.W, ang = Math.atan2(-F.u[1], F.u[0]);
    const z1 = z0 + H * 0.36, z2 = z1 + H * 0.06, z3 = z2 + H * 0.26, white = col(0xece6d8), dk = shadeRgb(k, 0.8);
    const box = (a, b, z, ha, hz, hb, kk) => { const p = tkAt(F, a, b, 0); geo.box(p[0], z, -p[1], ha, hz, hb, ang, kk); };
    const rad = Math.max(0.35, H * 0.022);
    // the ground storey: four rows of columns across, three deep; closed side bays with lattice screens
    for (const a of [-hl * 0.92, -hl * 0.32, hl * 0.32, hl * 0.92]) for (const b of [-hw * 0.85, 0, hw * 0.85]) {
      const p = tkAt(F, a, b, 0);
      cyl(geo, p[0], p[1], z0 - 0.3, z0 + 0.4, rad * 1.6, 8, col(0x8f8a82), col(0x8f8a82));
      lathe(geo, p[0], p[1], [[z0 + 0.4, rad], [z1, rad]], 10, k);
    }
    for (const s of [-1, 1]) {
      box(s * hl * 0.62, 0, (z0 + z1) / 2, hl * 0.29, (z1 - z0) / 2 - 0.4, 0.25, dk); // the side bays' screens (the guardian niches)
      box(s * hl * 0.62, 0, z0 + 0.4, hl * 0.3, 0.4, hw * 0.86, col(0x8f8a82)); // their stone plinths
    }
    box(0, 0, z1 - 0.35, hl * 0.95, 0.35, hw * 0.88, k); // the head beams
    box(0, 0, z1 - 0.9, hl * 0.95, 0.18, hw * 0.9, white); // a white band under them
    // the great lantern in the passage: a red paper barrel, black rims top and bottom
    const lh = Math.min(3.9, (z1 - z0) * 0.55), lr = Math.min(1.7, hl * 0.25), lz1 = z1 - 1.2, lz0 = lz1 - lh, c = tkAt(F, 0, 0, 0);
    lathe(geo, c[0], c[1], [[lz0, lr * 0.82], [lz0 + lh * 0.25, lr * 0.97], [lz0 + lh * 0.5, lr], [lz0 + lh * 0.75, lr * 0.97], [lz1, lr * 0.82]], 18, col(0xc8302a));
    lathe(geo, c[0], c[1], [[lz0 - 0.3, lr * 0.86], [lz0 + 0.05, lr * 0.86], [lz0 + 0.05, 0]], 18, col(0x1e1e1e));
    lathe(geo, c[0], c[1], [[lz1 - 0.05, lr * 0.86], [lz1 + 0.3, lr * 0.86], [lz1 + 0.3, 0]], 18, col(0x1e1e1e));
    lathe(geo, c[0], c[1], [[lz0 + lh * 0.38, lr * 1.005], [lz0 + lh * 0.62, lr * 1.005]], 18, col(0x2a1a18)); // its painted band
    // the ground storey's roof: a skirt of tiles from wide eaves up to the upper storey's walls
    const eo = H * 0.16, P3 = (a, b, h) => w3(...tkAt(F, a, b, h).slice(0, 2), h);
    const ou = [[-hl - eo, -hw - eo], [hl + eo, -hw - eo], [hl + eo, hw + eo], [-hl - eo, hw + eo]], inn = [[-hl * 0.78, -hw * 0.7], [hl * 0.78, -hw * 0.7], [hl * 0.78, hw * 0.7], [-hl * 0.78, hw * 0.7]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, kk = i % 2 ? shadeRgb(roofK, 0.92) : roofK;
      geo.quad(P3(ou[i][0], ou[i][1], z1), P3(ou[j][0], ou[j][1], z1), P3(inn[j][0], inn[j][1], z2), P3(inn[i][0], inn[i][1], z2), kk);
      geo.quad(P3(ou[j][0], ou[j][1], z1 - 0.05), P3(ou[i][0], ou[i][1], z1 - 0.05), P3(inn[i][0], inn[i][1], z2 - 0.2), P3(inn[j][0], inn[j][1], z2 - 0.2), shadeRgb(k, 0.55)); // the rafters' underside
    }
    // the upper storey: red walls with white panels, a balcony round it, then the main roof
    box(0, 0, (z2 + z3) / 2, hl * 0.78, (z3 - z2) / 2, hw * 0.7, k);
    for (const s of [-1, 1]) for (const a of [-0.5, 0, 0.5]) box(a * hl, s * hw * 0.705, (z2 + z3) / 2 + 0.3, hl * 0.12, (z3 - z2) * 0.25, 0.04, white);
    box(0, 0, z2 + 0.15, hl * 0.86, 0.15, hw * 0.8, dk); // the balcony floor
    box(0, 0, z2 + 1.05, hl * 0.86, 0.06, hw * 0.8, k); // its rail
    const top = hipRect(geo, F, hl + eo * 1.05, hw + eo * 1.05, z3, z0 + H - z3, hl * 0.45, roofK);
    box(0, 0, z0 + H + 0.25, hl * 0.48, 0.35, 0.4, shadeRgb(roofK, 0.8)); // the ridge
    // both roofs' tiles close up (js/close-city.js): the skirt's slopes, eave out to the upper walls
    const skirt = ou.map((q, i) => { const j = (i + 1) % 4; return [P3(ou[i][0], ou[i][1], z1), P3(inn[i][0], inn[i][1], z2), P3(inn[j][0], inn[j][1], z2), P3(ou[j][0], ou[j][1], z1)].map(m3); });
    cityRec({ k: 'kawara', x: F.c[0], y: F.c[1], faces: skirt, col: roofK, scale: 1.6 });
    cityRec({ k: 'kawara', x: F.c[0], y: F.c[1], faces: top, col: roofK, scale: 2.2 });
  }
  // A castle's battered stone base (structure 'ishigaki', its floor height tall): dressed stone
  // walls in a concave curve, flared at the foot and near upright at the top, a flat top. Its
  // walls' colour sets the stone.
  function ishigakiGeo(geo, r, fp, z0, k) {
    const F = frameOf(fp), H = Math.max(2, r.height), fl = Math.min(H * 0.35, Math.min(F.L, F.W) * 0.4);
    const prof = [[0, 1], [0.25, 0.5], [0.5, 0.22], [0.75, 0.07], [1, 0]]; // [height fraction, how far in at the foot]
    const P3 = (a, b, h) => w3(...tkAt(F, a, b, h).slice(0, 2), h);
    const ring = (j) => { const [t, f] = prof[j], i = fl * (1 - f), h = z0 - 0.5 + (H + 0.5) * t; return [[-F.L + i, -F.W + i, h], [F.L - i, -F.W + i, h], [F.L - i, F.W - i, h], [-F.L + i, F.W - i, h]]; };
    for (let j = 0; j < prof.length - 1; j++) {
      const A = ring(j), Bq = ring(j + 1);
      for (let i = 0; i < 4; i++) {
        const n = (i + 1) % 4, kk = shadeRgb(k, (i % 2 ? 0.9 : 1) * (0.92 + 0.04 * j));
        geo.quad(P3(...A[i]), P3(...A[n]), P3(...Bq[n]), P3(...Bq[i]), kk);
      }
    }
    const T = ring(prof.length - 1);
    geo.quad(P3(...T[0]), P3(...T[1]), P3(...T[2]), P3(...T[3]), shadeRgb(k, 1.08)); // the top
  }
  // ---- Okinawa landmarks' structures (OKINAWA_PACKS_PLAN.md phase 6) ---------------------------
  // A gusuku wall (structure 'gusuku-wall', its floor height tall): coral limestone round the
  // outline, its corners rounded and swept up into horns, battered (2.4 m thick at the foot, 1.4 m
  // at the rounded top), a gateway gap in the middle of the front side. The walls' colour is the stone.
  function gusukuWallGeo(geo, r, fp, z0, k) {
    const F = frameOf(fp), H = Math.max(2, r.height), rc = Math.min(F.L, F.W) * 0.35, tb = 2.4, tt = 1.4;
    // the front: the gateway is cut where the outline's front side has its middle
    const fi = frontWallOf(fp, r.frontDir), gm = fi >= 0 ? [(fp[fi][0] + fp[(fi + 1) % fp.length][0]) / 2, (fp[fi][1] + fp[(fi + 1) % fp.length][1]) / 2] : null, GAP = 6;
    // round the rounded rectangle (half sizes inset by half the foot), every 1.5 m or so
    const hl = F.L - tb / 2, hw = F.W - tb / 2, pts = [];
    const corners = [[hl - rc, hw - rc, 0], [-(hl - rc), hw - rc, Math.PI / 2], [-(hl - rc), -(hw - rc), Math.PI], [hl - rc, -(hw - rc), Math.PI * 1.5]];
    for (let c = 0; c < 4; c++) {
      const [ca, cb, a0] = corners[c], [na, nb, n0] = corners[(c + 1) % 4];
      for (let i = 0; i <= 6; i++) { const t = a0 + (i / 6) * (Math.PI / 2); pts.push({ a: ca + Math.cos(t) * rc, b: cb + Math.sin(t) * rc, na: Math.cos(t), nb: Math.sin(t), horn: Math.sin((i / 6) * Math.PI) }); }
      const ea = ca + Math.cos(a0 + Math.PI / 2) * rc, eb = cb + Math.sin(a0 + Math.PI / 2) * rc, sa = na + Math.cos(n0) * rc, sb = nb + Math.sin(n0) * rc;
      const L = Math.hypot(sa - ea, sb - eb), n = Math.max(1, Math.round(L / 1.6)), nn = [Math.cos(a0 + Math.PI / 2), Math.sin(a0 + Math.PI / 2)];
      for (let i = 1; i < n; i++) pts.push({ a: ea + ((sa - ea) * i) / n, b: eb + ((sb - eb) * i) / n, na: nn[0], nb: nn[1], horn: 0 });
    }
    const P3 = (a, b, h) => w3(...tkAt(F, a, b, h).slice(0, 2), h);
    const zAt = (q) => meshGroundAt(...tkAt(F, q.a, q.b, 0).slice(0, 2)) - 0.4;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if (gm) { const m = tkAt(F, (p.a + q.a) / 2, (p.b + q.b) / 2, 0); if (Math.hypot(m[0] - gm[0], m[1] - gm[1]) < GAP / 2) continue; }
      const hp = z0 + H * (1 + 0.18 * p.horn), hq = z0 + H * (1 + 0.18 * q.horn), zp = Math.min(z0 - 0.4, zAt(p)), zq = Math.min(z0 - 0.4, zAt(q));
      const o = (x, f) => [x.a + x.na * f, x.b + x.nb * f];
      const kk = shadeRgb(k, 0.92 + ((i * 7) % 5) * 0.03);
      geo.quad(P3(...o(p, tb / 2), zp), P3(...o(q, tb / 2), zq), P3(...o(q, tt / 2), hq), P3(...o(p, tt / 2), hp), kk); // the outer face, battered
      geo.quad(P3(...o(q, -tb / 2), zq), P3(...o(p, -tb / 2), zp), P3(...o(p, -tt / 2), hp), P3(...o(q, -tt / 2), hq), shadeRgb(kk, 0.9)); // the inner face
      geo.quad(P3(...o(p, tt / 2), hp), P3(...o(q, tt / 2), hq), P3(...o(q, 0), hq + 0.3), P3(...o(p, 0), hp + 0.3), shadeRgb(kk, 1.06)); // the rounded top
      geo.quad(P3(...o(p, 0), hp + 0.3), P3(...o(q, 0), hq + 0.3), P3(...o(q, -tt / 2), hq), P3(...o(p, -tt / 2), hp), shadeRgb(kk, 1.02));
      // the ends at the gateway: square faces
      const nxt = pts[(i + 2) % pts.length], prv = pts[(i - 1 + pts.length) % pts.length];
      const cut = (x, y) => { if (!gm) return false; const m = tkAt(F, (x.a + y.a) / 2, (x.b + y.b) / 2, 0); return Math.hypot(m[0] - gm[0], m[1] - gm[1]) < GAP / 2; };
      if (cut(q, nxt)) geo.quad(P3(...o(q, tb / 2), zq), P3(...o(q, -tb / 2), zq), P3(...o(q, -tt / 2), hq), P3(...o(q, tt / 2), hq), shadeRgb(kk, 0.85));
      if (cut(prv, p)) geo.quad(P3(...o(p, -tb / 2), zp), P3(...o(p, tb / 2), zp), P3(...o(p, tt / 2), hp), P3(...o(p, -tt / 2), hp), shadeRgb(kk, 0.85));
    }
  }
  // A stone arched gate (structure 'arch-gate'): a coral-stone wall along the outline's long side,
  // its ends bent back, a round-headed arch through its middle (3.6 m wide, springing at 3 m), voussoirs
  // round the arch, and a small red-tile hip roof over the gateway. The walls' colour is the stone,
  // the roof's the tile.
  function archGateGeo(geo, r, fp, z0, k, roofK) {
    const F = frameOf(fp), H = Math.max(4.5, r.height), T = Math.max(1.6, F.W * 2), aw = 1.8, zs = z0 + 3.0, ang = F.ang;
    const box = (a, b, z, ha, hz, hb, kk) => { const p = tkAt(F, a, b, 0); geo.box(p[0], z, -p[1], ha, hz, hb, ang, kk); };
    const zb = z0 - 0.6, wing = Math.max(2, F.L - aw - 3);
    // the piers either side of the arch and the wall on to the bend
    for (const sd of [-1, 1]) {
      box(sd * (aw + 1.5), 0, (zb + z0 + H) / 2, 1.5, (z0 + H - zb) / 2, T / 2, k);
      box(sd * (aw + 3 + wing / 2), 0, (zb + z0 + H * 0.85) / 2, wing / 2, (z0 + H * 0.85 - zb) / 2, T / 2 - 0.1, shadeRgb(k, 0.95));
    }
    // over the arch: slices from the arch's curve up to the top of the wall
    const n = lowDetail ? 6 : 14;
    for (let i = 0; i < n; i++) {
      const a0 = -aw + (2 * aw * i) / n, a1 = -aw + (2 * aw * (i + 1)) / n, am = (a0 + a1) / 2, zc = zs + Math.sqrt(Math.max(0, aw * aw - am * am));
      box(am, 0, (zc + z0 + H) / 2, (a1 - a0) / 2 + 0.01, (z0 + H - zc) / 2, T / 2, k);
      box(am, 0, zc + 0.02, (a1 - a0) / 2 + 0.01, 0.02, T / 2 - 0.02, shadeRgb(k, 0.7)); // the soffit, in shadow
    }
    // voussoirs: a ring of darker dressed stones round the arch on both faces
    if (!lowDetail) for (let i = 0; i <= 10; i++) {
      const t = Math.PI - (i / 10) * Math.PI, va = Math.cos(t) * (aw + 0.25), vz = zs + Math.sin(t) * (aw + 0.25);
      for (const sd of [-1, 1]) box(va, sd * (T / 2 + 0.03), vz, 0.22, 0.22, 0.04, shadeRgb(k, 0.82 + (i % 2) * 0.08));
    }
    // the little roof over the gateway on the wall top
    box(0, 0, z0 + H + 0.25, aw + 1.2, 0.25, T / 2 + 0.2, shadeRgb(k, 1.05));
    hipRect(geo, F, aw + 2.0, T / 2 + 0.9, z0 + H + 0.5, 1.3, aw * 0.6, roofK);
    cityRec({ k: 'arch-gate', x: F.c[0], y: F.c[1], c: F.c, u: F.u, z0, H, aw, T, wing, col: k });
  }
  // A seaside lighthouse (structure 'lighthouse', the height to the top of its cap): a white tapered
  // concrete tower, a gallery with a rail at the top, the lantern room glazed in a thin frame with a
  // light glowing in it, a red cap and vent ball.
  function lighthouseGeo(geo, wins, r, fp, z0, k) {
    const F = frameOf(fp), H = Math.max(10, r.height), R0 = Math.min(F.L, F.W) * 0.62, R1 = R0 * 0.72, c = F.c;
    const zg = z0 + H - 4.2, red = col(0xc0302a), dark = col(0x2a2e34);
    lathe(geo, c[0], c[1], [[z0 - 0.6, R0 + 0.5], [z0 + 0.4, R0 + 0.5], [z0 + 0.4, R0], [zg, R1], [zg, 0]], 20, k); // the tower on its plinth
    if (!lowDetail) for (let j = 1; j <= 3; j++) { const zw = z0 + ((zg - z0) * j) / 4, rr = R0 + (R1 - R0) * (j / 4); wins.push({ x: c[0] + F.v[0] * -(rr + 0.02), y: c[1] + F.v[1] * -(rr + 0.02), z: zw, w: 0.5, h: 0.8, nx: -F.v[0], ny: -F.v[1], k: col(0x2a3040), frame: k, solid: true, role: 0 }); } // small windows up the stair
    lathe(geo, c[0], c[1], [[zg, R1 + 1.0], [zg + 0.25, R1 + 1.0], [zg + 0.25, 0]], 20, shadeRgb(k, 0.92)); // the gallery floor
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; lathe(geo, c[0] + Math.cos(t) * (R1 + 0.95), c[1] + Math.sin(t) * (R1 + 0.95), [[zg + 0.25, 0.04], [zg + 1.25, 0.04]], 4, dark); }
    lathe(geo, c[0], c[1], [[zg + 1.2, R1 + 0.98], [zg + 1.28, R1 + 0.98], [zg + 1.28, R1 + 0.9], [zg + 1.2, R1 + 0.9], [zg + 1.2, R1 + 0.98]], 20, dark); // the rail
    const lr = R1 * 0.75, zl = zg + 0.25;
    lathe(geo, c[0], c[1], [[zl, lr], [zl + 0.6, lr]], 12, shadeRgb(k, 0.9)); // the lantern's base
    lathe(geo, c[0], c[1], [[zl + 0.6, lr], [zl + 2.4, lr]], 12, col(0x8ab4c8)); // the glazing
    lathe(geo, c[0], c[1], [[zl + 0.9, lr * 0.4], [zl + 2.0, lr * 0.4]], 8, col(0xfff2b0)); // the lamp
    for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; beam(geo, [c[0] + Math.cos(t) * lr, c[1] + Math.sin(t) * lr, zl + 0.6], [c[0] + Math.cos(t) * lr + 0.001, c[1] + Math.sin(t) * lr, zl + 2.4], 0.06, 0.06, dark); }
    lathe(geo, c[0], c[1], [[zl + 2.4, lr + 0.15], [zl + 2.55, lr + 0.15], [zl + 3.3, 0.3], [zl + 3.3, 0]], 12, red); // the cap
    lathe(geo, c[0], c[1], [[zl + 3.3, 0.06], [zl + 3.6, 0.06], [zl + 3.6, 0.2], [zl + 3.85, 0.2], [zl + 3.95, 0]], 8, red); // the vent ball
  }
  // A Ferris wheel (structure 'ferris-wheel', its height to the top of the rim): the wheel in the
  // plane of the outline's long side, a rim of two rings braced together, spokes from the hub, a
  // gondola hanging under each of 24 points, on two A-frames of tapered legs either side. The walls'
  // colour paints the steel.
  function ferrisWheelGeo(geo, r, fp, z0, k) {
    const F = frameOf(fp), H = Math.max(12, r.height), R = (H - 4.5) / 2, zh = z0 + 4.5 + R, gap = Math.max(1.2, Math.min(F.W * 0.5, R * 0.12));
    const W3 = (a, b, z) => [...tkAt(F, a, b, 0).slice(0, 2), z];
    const n = lowDetail ? 24 : 48, white = col(0xf2f0ea), GK = [0xe8402a, 0xf0c020, 0x2a8ad8, 0x3ab07a, 0xe86aa8, 0xf4f2ea].map(col);
    const rim = (i, rad, b) => W3(Math.cos((i / n) * Math.PI * 2) * rad, b, zh + Math.sin((i / n) * Math.PI * 2) * rad);
    for (const b of [-gap, gap]) for (let i = 0; i < n; i++) beam(geo, rim(i, R, b), rim(i + 1, R, b), 0.35, 0.35, k); // the two rings
    if (!lowDetail) for (let i = 0; i < n; i += 2) beam(geo, rim(i, R, -gap), rim(i, R, gap), 0.12, 0.12, white); // ties across
    for (const b of [-gap, gap]) for (let i = 0; i < n; i += lowDetail ? 2 : 4) beam(geo, W3(0, b * 0.4, zh), rim(i, R, b), 0.1, 0.1, white); // the spokes
    lathe(geo, ...W3(0, 0, 0).slice(0, 2), [[zh - 1.2, 0], [zh - 1.2, 1.2], [zh + 1.2, 1.2], [zh + 1.2, 0]], 12, shadeRgb(k, 0.8)); // the hub (a drum)
    // the A-frames: two legs either side, splayed along the wheel's plane, out to footings
    const foot = R * 0.55, side = gap + 2.2;
    for (const b of [-side, side]) for (const a of [-foot, foot]) beam(geo, W3(a, b, z0 - 0.3), W3(0, b * 0.55, zh), 0.6, 0.6, k);
    const tb = (R * 0.5 + 0.3) / (zh - z0 + 0.3); // (the brace halfway up meets the legs where they are at that height)
    for (const b of [-side, side]) beam(geo, W3(-foot * (1 - tb), b * (1 - 0.45 * tb), z0 + R * 0.5), W3(foot * (1 - tb), b * (1 - 0.45 * tb), z0 + R * 0.5), 0.3, 0.3, k);
    beam(geo, W3(0, -side * 0.55, zh), W3(0, side * 0.55, zh), 0.5, 0.5, shadeRgb(k, 0.7)); // the axle
    // the gondolas: a closed cabin hanging under each point, windows round it
    const ng = 24;
    for (let i = 0; i < ng; i++) {
      const t = (i / ng) * Math.PI * 2, pa = Math.cos(t) * R, pz = zh + Math.sin(t) * R, kk = GK[i % GK.length];
      const p = W3(pa, 0, 0);
      geo.box(p[0], pz - 1.0, -p[1], 0.9, 0.05, 1.0, F.ang, shadeRgb(kk, 0.7)); // its hanger bar
      geo.box(p[0], pz - 2.1, -p[1], 1.0, 0.95, 1.1, F.ang, kk); // the cabin
      if (!lowDetail) geo.box(p[0], pz - 1.9, -p[1], 1.02, 0.4, 1.12, F.ang, col(0x2a3440)); // its window band
    }
    cityRec({ k: 'ferris-wheel', x: F.c[0], y: F.c[1], c: F.c, u: F.u, z0, R, zh, gap });
  }
  // A town water tower (a part's structure 'water-tower', `tankHeight` metres to the top of its
  // roof): four legs splayed in under a round steel tank, two rings of struts and X braces between
  // them, a riser pipe up the middle, a catwalk with a rail round the tank's belly, a cone roof with
  // a vent cap. The outline sets how wide the legs stand; the walls' colour paints it.
  function waterTowerGeo(geo, r, fp, z0, k) {
    const F = frameOf(fp), H = Math.max(14, r.height), c = F.c, rl = Math.max(2.5, Math.min(F.L, F.W) * 0.95); // (F.L, F.W: half the outline)
    const rt = Math.max(4, rl * 1.35), roof = rt * 0.4, zr = z0 + H - roof, ze = zr - rt * 0.55, zb = ze - rt * 0.75, legTop = ze - rt * 0.15;
    const dark = shadeRgb(k, 0.8), rot = Math.atan2(F.u[1], F.u[0]) + Math.PI / 4;
    const at = (a, rad, z) => [c[0] + rad * Math.cos(rot + a), c[1] + rad * Math.sin(rot + a), z];
    const legR = (z) => rl + (rt * 0.72 - rl) * ((z - z0) / (legTop - z0)); // the legs lean in as they rise
    for (let i = 0; i < 4; i++) beam(geo, at((i * Math.PI) / 2, rl, z0 - 0.5), at((i * Math.PI) / 2, rt * 0.72, legTop), 0.45, 0.45, k);
    for (let i = 0; i < 4; i++) lathe(geo, ...at((i * Math.PI) / 2, rl, 0).slice(0, 2), [[z0 - 0.5, 0.7], [z0 + 0.4, 0.7], [z0 + 0.4, 0]], 6, shadeRgb(k, 0.7)); // its footing
    const rings = [z0 + (legTop - z0) * 0.36, z0 + (legTop - z0) * 0.7];
    for (const zh of rings) for (let i = 0; i < 4; i++) beam(geo, at((i * Math.PI) / 2, legR(zh), zh), at(((i + 1) * Math.PI) / 2, legR(zh), zh), 0.22, 0.22, dark);
    if (!lowDetail) {
      const lv = [z0 + 0.6, ...rings, legTop - 0.4];
      for (let j = 0; j + 1 < lv.length; j++) for (let i = 0; i < 4; i++) {
        const a0 = (i * Math.PI) / 2, a1 = ((i + 1) * Math.PI) / 2, za = lv[j], zb2 = lv[j + 1];
        beam(geo, at(a0, legR(za), za), at(a1, legR(zb2), zb2), 0.07, 0.07, dark); // X braces
        beam(geo, at(a1, legR(za), za), at(a0, legR(zb2), zb2), 0.07, 0.07, dark);
      }
    }
    lathe(geo, c[0], c[1], [[z0 - 0.2, 0.75], [zb + 0.3, 0.75]], 10, k); // the riser
    // the tank: a rounded bottom, straight sides, then the cone roof and its cap
    const tank = [[zb, 0.6], [zb + rt * 0.18, rt * 0.62], [zb + rt * 0.4, rt * 0.88], [ze - rt * 0.1, rt], [ze + rt * 0.35, rt], [zr, rt * 1.02], [zr + roof * 0.8, rt * 0.22], [zr + roof * 0.8, 0.6], [zr + roof, 0.6], [zr + roof + 0.05, 0]];
    lathe(geo, c[0], c[1], tank, 24, k);
    // the catwalk round its belly, a rail on posts
    const zc = ze - rt * 0.1, rc = rt + 0.9;
    lathe(geo, c[0], c[1], [[zc - 0.12, rt * 0.98], [zc - 0.12, rc], [zc, rc], [zc, rt * 0.98]], 24, dark);
    if (!lowDetail) {
      lathe(geo, c[0], c[1], [[zc + 1.0, rc - 0.04], [zc + 1.08, rc - 0.04], [zc + 1.08, rc + 0.04], [zc + 1.0, rc + 0.04], [zc + 1.0, rc - 0.04]], 24, dark);
      for (let i = 0; i < 16; i++) { const p = at((i / 16) * Math.PI * 2, rc, 0); lathe(geo, p[0], p[1], [[zc, 0.04], [zc + 1.05, 0.04]], 4, dark); }
    }
  }
  // A fabric shop awning: from P0-P1 on the wall at zA, sloping out to Q0-Q1 at zL, with a valance
  // `drop` deep along its front edge. Points are [x, y] map positions.
  // (it folds away near the camera: the close level draws its own, close-props.js awning)
  function shopAwning(geo0, P0, P1, Q0, Q1, zA, zL, drop, k, name) {
    const mx = (P0[0] + P1[0] + Q0[0] + Q1[0]) / 4, my = (P0[1] + P1[1] + Q0[1] + Q1[1]) / 4, geo = foldGeo(geo0, mx, my);
    if (geo !== geo0) {
      const L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) || 1, D = Math.hypot(Q0[0] - P0[0], Q0[1] - P0[1]) || 1;
      cityRec({ k: 'awning', x: mx, y: my, a: P0, t: [(P1[0] - P0[0]) / L, (P1[1] - P0[1]) / L], n: [(Q0[0] - P0[0]) / D, (Q0[1] - P0[1]) / D], L, D, zA, zL, drop, col: k, name: name || null });
    }
    const A = w3(P0[0], P0[1], zA), Bq = w3(P1[0], P1[1], zA), C = w3(Q1[0], Q1[1], zL), Dq = w3(Q0[0], Q0[1], zL);
    geo.quad(A, Dq, C, Bq, k);
    geo.quad(Bq, C, Dq, A, shadeRgb(k, 0.7));
    const C2 = w3(Q1[0], Q1[1], zL - drop), D2 = w3(Q0[0], Q0[1], zL - drop);
    geo.quad(Dq, D2, C2, C, shadeRgb(k, 0.85));
    geo.quad(C, C2, D2, Dq, shadeRgb(k, 0.85));
  }
  // ---- open shelters and skeletal light towers (a design part's `structure`) ------------------
  // The outline's long axis u (along its longest side), v across it, its centre and extents.
  function frameOf(fp) {
    let best = 0, u = [1, 0];
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], b = fp[(i + 1) % fp.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best) (best = l), (u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
    }
    const v = [-u[1], u[0]];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of fp) {
      const a = p[0] * u[0] + p[1] * u[1], b = p[0] * v[0] + p[1] * v[1];
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
    return { u, v, c: [u[0] * am + v[0] * bm, u[1] * am + v[1] * bm], L: (a1 - a0) / 2, W: (b1 - b0) / 2, ang: Math.atan2(-u[1], u[0]) };
  }
  // map point a along u and b along v from the frame's centre
  const frAt = (F, a, b) => [F.c[0] + F.u[0] * a + F.v[0] * b, F.c[1] + F.u[1] * a + F.v[1] * b];
  // A prism (n sides) or a cone between radii r0 and r1, z0 to z1, capped, centred on (cx, cy).
  function prism(geo, cx, cy, z0, z1, r0, r1, n, k, rot) {
    const P = (r, i, z) => w3(cx + Math.cos((i / n) * Math.PI * 2 + (rot || 0)) * r, cy + Math.sin((i / n) * Math.PI * 2 + (rot || 0)) * r, z);
    for (let i = 0; i < n; i++) {
      geo.quad(P(r0, i, z0), P(r0, i + 1, z0), P(r1, i + 1, z1), P(r1, i, z1), k);
      if (r1 > 0.001) geo.tri(w3(cx, cy, z1), P(r1, i, z1), P(r1, i + 1, z1), k);
      geo.tri(w3(cx, cy, z0), P(r0, i + 1, z0), P(r0, i, z0), k);
    }
  }
  const SHELTER = { post: col(0xf2efe6), wood: col(0x8a6a48), iron: col(0x2e3134), pad: col(0xa8a49a) };
  // An open shelter: a concrete pad, posts round the edge carrying beams and a roof (flat, gable,
  // hip or shed) that overhangs them, and benches under it. benches: 'facing' (one row at the back
  // looking out the front), 'facing-back' (the other way), 'back-to-back' (down the middle, looking out both long sides),
  // 'facing-in' (along both long sides), or 'none'.
  function shelterGeo(geo, r, fp, z0, roofCol) {
    const F = frameOf(fp), H = r.height, L = F.L, W = F.W, ang = F.ang, k = SHELTER.post;
    const box = (a, b, z, ha, hz, hb, kk) => { const p = frAt(F, a, b); geo.box(p[0], z, -p[1], ha, hz, hb, ang, kk); };
    box(0, 0, z0 - 1.5, L + 0.2, 1.52, W + 0.2, SHELTER.pad); // deep enough to meet sloping ground
    // posts every ~3.2 m down both long sides (and across the ends when deep)
    const n = Math.max(1, Math.round((2 * L - 0.6) / 3.2)), pb = W - 0.3;
    for (let i = 0; i <= n; i++) for (const sb of [-1, 1]) box(-L + 0.3 + ((2 * L - 0.6) * i) / n, sb * pb, z0 + H / 2, 0.11, H / 2, 0.11, k);
    if (W > 4.5) for (const sa of [-1, 1]) box(sa * (L - 0.3), 0, z0 + H / 2, 0.11, H / 2, 0.11, k);
    for (const sb of [-1, 1]) box(0, sb * pb, z0 + H - 0.16, L - 0.15, 0.16, 0.1, k);
    for (const sa of [-1, 1]) box(sa * (L - 0.3), 0, z0 + H - 0.16, 0.1, 0.16, pb, k);
    // the roof
    const o = 0.5, RL = L + o, RW = W + o, zE = z0 + H, roof = r.roof || 'flat', R = (a, b, z) => { const p = frAt(F, a, b); return w3(p[0], p[1], z); };
    if (B.flatRoof(roof)) {
      box(0, 0, zE + 0.14, RL, 0.14, RW, roofCol);
      box(0, 0, zE + 0.02, RL - 0.05, 0.03, RW - 0.05, shadeRgb(k, 0.95)); // a pale soffit
    } else if (roof === 'shed') {
      const rise = RW * 0.25;
      geo.quad(R(-RL, RW, zE), R(RL, RW, zE), R(RL, -RW, zE + rise), R(-RL, -RW, zE + rise), roofCol);
      for (const sa of [-1, 1]) geo.tri(R(sa * RL, RW, zE), R(sa * RL, -RW, zE + rise), R(sa * RL, -RW, zE), shadeRgb(roofCol, 0.9));
    } else if (roof === 'hip' && RL > RW) {
      const rise = RW * 0.45, rl = RL - RW;
      for (const sb of [-1, 1]) geo.quad(R(-RL, sb * RW, zE), R(RL, sb * RW, zE), R(rl, 0, zE + rise), R(-rl, 0, zE + rise), roofCol);
      for (const sa of [-1, 1]) geo.tri(R(sa * RL, -RW, zE), R(sa * RL, RW, zE), R(sa * rl, 0, zE + rise), shadeRgb(roofCol, 0.92));
    } else {
      // a gable, its ridge down the long axis (any other pitched roof is built this way too)
      const rise = RW * 0.42;
      for (const sb of [-1, 1]) geo.quad(R(-RL, sb * RW, zE), R(RL, sb * RW, zE), R(RL, 0, zE + rise), R(-RL, 0, zE + rise), roofCol);
      for (const sa of [-1, 1]) geo.tri(R(sa * RL, -RW, zE), R(sa * RL, RW, zE), R(sa * RL, 0, zE + rise), k);
    }
    // benches: 1.8 m long, every 2.4 m; `face` is +1 or -1 along v
    const fd = r.frontDir || [-F.v[0], -F.v[1]], front = fd[0] * F.v[0] + fd[1] * F.v[1] >= 0 ? 1 : -1;
    const bench = (a, b, face) => {
      box(a, b, z0 + 0.45, 0.9, 0.035, 0.21, SHELTER.wood);
      box(a, b - face * 0.2, z0 + 0.72, 0.9, 0.14, 0.025, SHELTER.wood);
      for (const s of [-0.75, 0.75]) box(a + s, b, z0 + 0.22, 0.03, 0.22, 0.18, SHELTER.iron);
    };
    const rows = r.benches === 'facing' ? [[-front * (W - 0.9), front]] : r.benches === 'facing-back' ? [[front * (W - 0.9), -front]] : r.benches === 'back-to-back' ? [[0.32, 1], [-0.32, -1]] : r.benches === 'facing-in' ? [[W - 0.9, -1], [-(W - 0.9), 1]] : [];
    if (r.benches === 'picnic') {
      // a bench along each long side facing in, and a picnic table between them: a plank top on
      // splayed legs with a seat plank either side
      for (const sb of [-1, 1]) bench(0, sb * (W - 0.75), -sb);
      const tw = SHELTER.wood, legK = shadeRgb(SHELTER.wood, 0.85);
      box(0, 0, z0 + 0.74, 0.92, 0.025, 0.38, tw);
      for (const sb of [-1, 1]) box(0, sb * 0.62, z0 + 0.44, 0.92, 0.02, 0.13, tw);
      for (const sa of [-0.7, 0.7]) {
        for (const sb of [-1, 1]) {
          const lo = frAt(F, sa, sb * 0.62), hi = frAt(F, sa, sb * 0.12);
          bar(geo, { x: lo[0], y: lo[1], z: z0 }, { x: hi[0], y: hi[1], z: z0 + 0.72 }, 0.04, legK);
        }
        box(sa, 0, z0 + 0.42, 0.035, 0.03, 0.72, legK); // the cross brace carrying the seats
      }
      return;
    }
    const nb = Math.floor((2 * L - 1) / 2.4);
    for (const [b, face] of rows) for (let i = 0; i < nb; i++) bench(-((nb - 1) * 2.4) / 2 + i * 2.4, b, face);
  }
  // A skeletal light tower, after the 1895 iron towers: a central cylinder for the stair, four
  // corner legs leaning in to the watch room and four shorter ones to the cylinder, on concrete
  // footings, tied by rings, struts and crossed rods; an eight-sided watch room, a gallery with a
  // railing, and the lantern. Brown to the gallery, black above.
  const TOWER = { iron: col(0x5b3b28), black: col(0x1d1e20), glass: col(0xbfe8cf), footing: col(0xa9a69f), lamp: col(0x7dffa8) };
  // An antler arch (structure 'antler-arch'): shed elk antlers piled into a round arch over a walk.
  // Two legs and a half-ring of rough mass across the outline's long side, as thick as its short
  // side, bristling with tines pointing every which way, in the bone, tan and grey of old antler.
  const ANTLER = [col(0xd9ccb0), col(0xc4b190), col(0xa8977a), col(0x8f8270), col(0xe6dcc6), col(0x7b6a55)];
  // part: 'mass' (the pile, drawn with the building), 'tines' (the middle level's antlers, which give
  // way to the close level's: archLayer) or both
  const archDims = (fp, height) => {
    const F = frameOf(fp), H = Math.max(3, height), L = F.L, W = Math.max(0.4, F.W), leg = Math.min(1.3, L * 0.4);
    return { F, H, L, W, Ri: L - leg, Ro: L, spring: Math.max(0.8, H - L) }; // the ring springs from the legs' tops
  };
  function antlerArchGeo(geo, r, fp, z0, part) {
    const { F, H, L, W, Ri, Ro, spring } = archDims(fp, r.height);
    let seed = Math.abs(Math.round(F.c[0] * 7.31 + F.c[1] * 3.17)) + 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const P = (u, v, z) => { const p = frAt(F, u, v); return w3(p[0], p[1], z0 + z); };
    const mass = col(0x7d6e58); // (the shadowy inside of the pile, the antlers lighter over it)
    // a solid between two (u, z) sections, inner and outer, the full thickness across
    const solid = (a0, a1, b0, b1, k) => {
      // a0/a1: inner and outer [u, z] of the first section, b0/b1 of the second
      const q = [[a0, -W], [a1, -W], [b1, -W], [b0, -W], [a0, W], [a1, W], [b1, W], [b0, W]].map(([p, v]) => P(p[0], v, p[1]));
      const o = P((a0[0] + a1[0] + b0[0] + b1[0]) / 4, 0, (a0[1] + a1[1] + b0[1] + b1[1]) / 4);
      geo.outQuad(q[0], q[1], q[2], q[3], k, o); geo.outQuad(q[4], q[5], q[6], q[7], k, o);
      geo.outQuad(q[0], q[1], q[5], q[4], k, o); geo.outQuad(q[1], q[2], q[6], q[5], k, o);
      geo.outQuad(q[2], q[3], q[7], q[6], k, o); geo.outQuad(q[3], q[0], q[4], q[7], k, o);
    };
    // the legs (a little splayed at the foot), then the ring in sectors
    if (part !== 'tines') for (const sg of [1, -1]) solid([sg * (Ri - 0.15), -0.3], [sg * (Ro + 0.25), -0.3], [sg * Ri, spring], [sg * Ro, spring], shadeRgb(mass, 0.95));
    const n = 12, ring = (t) => [Math.cos(t), Math.sin(t)];
    for (let i = 0; i < (part === 'tines' ? 0 : n); i++) {
      const t0 = (Math.PI * i) / n, t1 = (Math.PI * (i + 1)) / n, [c0, s0] = ring(t0), [c1, s1] = ring(t1);
      const bulge = 0.12 * Math.sin(i * 2.3); // a pile, not a cut stone: its edge wanders a little
      solid([Ri * c0, spring + Ri * s0], [(Ro + bulge) * c0, spring + (Ro + bulge) * s0], [Ri * c1, spring + Ri * s1], [(Ro + bulge) * c1, spring + (Ro + bulge) * s1], shadeRgb(mass, 0.9 + 0.12 * rnd()));
    }
    if (part === 'mass') return;
    // the antlers: tines sticking out of every face of the pile
    const tine = (u, v, z, du, dv, dz) => {
      const len = 0.25 + rnd() * 0.55, l = Math.hypot(du, dv, dz) || 1, k = ANTLER[Math.floor(rnd() * ANTLER.length)];
      const a = frAt(F, u, v), b = frAt(F, u + (du / l) * len, v + (dv / l) * len);
      bar(geo, { x: a[0], y: a[1], z: z0 + z }, { x: b[0], y: b[1], z: z0 + z + (dz / l) * len }, 0.035 + rnd() * 0.03, k);
    };
    const per = Math.round((Math.PI * Ro + 2 * spring) * W * 26); // about 26 to a square metre of face
    for (let i = 0; i < per; i++) {
      // a point on the pile's middle line, then out to one of its faces
      const f = rnd(), along = Math.PI * Ro + 2 * spring, d = f * along, rm = (Ri + Ro) / 2;
      let u, z, nu, nz;
      if (d < spring) [u, z, nu, nz] = [rm, d, 1, 0];
      else if (d > along - spring) [u, z, nu, nz] = [-rm, along - d, -1, 0];
      else { const t = (d - spring) / Ro; [u, z, nu, nz] = [rm * Math.cos(t), spring + rm * Math.sin(t), Math.cos(t), Math.sin(t)]; }
      const face = rnd(), half = (Ro - Ri) / 2 + 0.05;
      let v = (rnd() * 2 - 1) * W, du = rnd() - 0.5, dv = rnd() - 0.5, dz = rnd() - 0.4;
      if (face < 0.35) { u += nu * half; z += nz * half; du += nu * 1.2; dz += nz * 1.2; } // the outside of the arch
      else if (face < 0.55) { u -= nu * half; z -= nz * half; du -= nu * 1.2; dz -= nz * 1.2; } // under it
      else { const s = face < 0.775 ? 1 : -1; v = s * (W + 0.03); dv += s * 1.2; u += nu * (rnd() - 0.5) * 2 * half; z += nz * (rnd() - 0.5) * 2 * half; } // the two faces
      if (z < 0.05) continue;
      tine(u, v, z, du, dv, dz);
    }
  }
  function lightTowerGeo(geo, wins, r, fp, z0) {
    const F = frameOf(fp), H = Math.max(12, r.height), Rb = Math.max(2, Math.min(F.L, F.W) - 0.4), Rt = 1.4, hW = H - 6.6, cr = 0.85;
    const pt = (a, b, z) => { const p = frAt(F, a, b); return { x: p[0], y: p[1], z }; };
    const c = frAt(F, 0, 0), rot = Math.atan2(F.u[1], F.u[0]), iron = TOWER.iron, blk = TOWER.black;
    const Rz = (z) => Rb + ((Rt - Rb) * (z - z0)) / hW; // the corner legs' half width at height z
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (const [sa, sb] of corners) {
      bar(geo, pt(sa * Rb, sb * Rb, z0), pt(sa * Rt, sb * Rt, z0 + hW), 0.17, iron);
      const f = frAt(F, sa * Rb, sb * Rb);
      prism(geo, f[0], f[1], z0 - 0.4, z0 + 0.35, 0.7, 0.6, 10, TOWER.footing);
    }
    for (const [sa, sb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      bar(geo, pt(sa * Rb, sb * Rb, z0), pt(sa * cr, sb * cr, z0 + hW * 0.55), 0.14, iron);
      const f = frAt(F, sa * Rb, sb * Rb);
      prism(geo, f[0], f[1], z0 - 0.4, z0 + 0.3, 0.6, 0.5, 10, TOWER.footing);
    }
    prism(geo, c[0], c[1], z0, z0 + hW, cr, cr, 14, iron, rot);
    // rings, struts to the cylinder, and crossed rods on each face between rings
    const levels = [0, 1, 2, 3, 4, 5].map((i) => z0 + 0.6 + ((hW - 0.6) * i) / 5);
    for (let li = 0; li < levels.length; li++) {
      const z = levels[li], R = Rz(z);
      for (let i = 0; i < 4; i++) {
        const [sa, sb] = corners[i], [ta, tb] = corners[(i + 1) % 4];
        bar(geo, pt(sa * R, sb * R, z), pt(ta * R, tb * R, z), 0.08, iron);
        bar(geo, pt(sa * R, sb * R, z), pt(sa * cr * 0.72, sb * cr * 0.72, z), 0.06, iron);
        if (li < levels.length - 1) {
          const z2 = levels[li + 1], R2 = Rz(z2);
          bar(geo, pt(sa * R, sb * R, z), pt(ta * R2, tb * R2, z2), 0.035, iron);
          bar(geo, pt(ta * R, tb * R, z), pt(sa * R2, sb * R2, z2), 0.035, iron);
        }
      }
    }
    // the watch room, its floor wider than it, small windows round it
    let z = z0 + hW;
    prism(geo, c[0], c[1], z, z + 0.3, 2.0, 2.0, 8, iron, rot + Math.PI / 8);
    prism(geo, c[0], c[1], z + 0.3, z + 2.4, 1.7, 1.7, 8, iron, rot + Math.PI / 8);
    for (let i = 0; i < 8; i += 2) {
      const a = rot + Math.PI / 8 + (i + 0.5) * (Math.PI / 4), x = c[0] + Math.cos(a) * 1.62, y = c[1] + Math.sin(a) * 1.62;
      geo.box(x, z + 1.45, -y, 0.06, 0.4, 0.3, Math.atan2(-Math.sin(a), Math.cos(a)), blk);
    }
    z += 2.4;
    // the gallery and its railing (black from here up)
    prism(geo, c[0], c[1], z, z + 0.18, 2.6, 2.6, 8, blk, rot + Math.PI / 8);
    const gp = (i, zz) => ({ x: c[0] + Math.cos(rot + Math.PI / 8 + (i * Math.PI) / 4) * 2.5, y: c[1] + Math.sin(rot + Math.PI / 8 + (i * Math.PI) / 4) * 2.5, z: zz });
    for (let i = 0; i < 8; i++) {
      bar(geo, gp(i, z + 0.18), gp(i, z + 1.15), 0.035, blk);
      bar(geo, gp(i, z + 1.15), gp(i + 1, z + 1.15), 0.03, blk);
      bar(geo, gp(i, z + 0.65), gp(i + 1, z + 0.65), 0.02, blk);
    }
    z += 0.18;
    // the lantern: a low parapet, glazing between thin posts, a cone roof and a ventilator ball
    prism(geo, c[0], c[1], z, z + 0.8, 1.3, 1.3, 8, blk, rot + Math.PI / 8);
    z += 0.8;
    prism(geo, c[0], c[1], z, z + 1.8, 1.18, 1.18, 8, TOWER.glass, rot + Math.PI / 8);
    prism(geo, c[0], c[1], z + 0.5, z + 1.2, 0.35, 0.35, 8, TOWER.lamp, rot); // the lens
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4 + Math.PI / 8, p = { x: c[0] + Math.cos(a) * 1.2, y: c[1] + Math.sin(a) * 1.2 };
      bar(geo, { x: p.x, y: p.y, z }, { x: p.x, y: p.y, z: z + 1.8 }, 0.04, blk);
    }
    z += 1.8;
    prism(geo, c[0], c[1], z, z + 0.12, 1.42, 1.42, 8, blk, rot + Math.PI / 8);
    prism(geo, c[0], c[1], z + 0.12, z + 1.1, 1.42, 0.22, 8, blk, rot + Math.PI / 8);
    prism(geo, c[0], c[1], z + 1.1, z + 1.45, 0.24, 0.2, 8, blk);
  }
  const rampsAt = new Map(); // building id -> its spiral truck ramp {x, y, r, top} (V3.truckRamps: tests)
  V3.truckRamps = () => [...rampsAt.entries()].filter(([id]) => D.get('buildings', id)).map(([id, s]) => Object.assign({ id }, s));
  // A spiral truck ramp (feature truck-ramp) round (x, y): a sloping concrete deck from radius 4 to
  // R climbing one turn a floor from z0 to top, its underside, a parapet on its rim, a solid round
  // core, columns at the rim every quarter turn
  function truckRamp(geo, x, y, R, z0, top, floors, k) {
    const r0 = 4.2, n = 28, turns = Math.max(1, floors), H = top - z0, th = 0.7, par = 1.1;
    const P3 = (a, rr, z) => w3(x + rr * Math.cos(a), y - rr * Math.sin(a), z);
    const dq = (a1, b1, c1, d1, kk) => { geo.quad(a1, b1, c1, d1, kk); geo.quad(d1, c1, b1, a1, kk); };
    const deck = k, under = shadeRgb(k, 0.72), edge = shadeRgb(k, 0.86), rim = shadeRgb(k, 1.06);
    for (let i = 0; i < turns * n; i++) {
      const a0 = (i / n) * 2 * Math.PI, a1 = ((i + 1) / n) * 2 * Math.PI, z0a = z0 + 0.3 + (H - 0.3) * i / (turns * n), z1a = z0 + 0.3 + (H - 0.3) * (i + 1) / (turns * n);
      dq(P3(a0, r0, z0a), P3(a0, R, z0a), P3(a1, R, z1a), P3(a1, r0, z1a), deck);
      if (z0a - th > z0 + 0.05) dq(P3(a0, r0, z0a - th), P3(a1, r0, z1a - th), P3(a1, R, z1a - th), P3(a0, R, z0a - th), under);
      dq(P3(a0, R, Math.max(z0, z0a - th)), P3(a1, R, Math.max(z0, z1a - th)), P3(a1, R, z1a + par), P3(a0, R, z0a + par), edge);
      dq(P3(a0, R, z0a + par), P3(a1, R, z1a + par), P3(a1, R - 0.25, z1a + par), P3(a0, R - 0.25, z0a + par), rim);
    }
    cyl(geo, x, y, z0, top + 1.2, r0, 20, shadeRgb(k, 0.95), shadeRgb(k, 0.8));
    cityRec({ k: 'truck-ramp', x, y, R, r0, z0, H, turns, par }); // (its lane lines, kerb, handrail and lamps close up)
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * Math.PI * 2 + Math.PI / 4, zt = z0 + 0.3 + (H - 0.3) * (turns - 1 + j / 4 + 1 / 8) / turns - th;
      if (zt > z0 + 2) cyl(geo, x + (R - 0.6) * Math.cos(a), y - (R - 0.6) * Math.sin(a), z0, zt, 0.4, 8, edge, null);
    }
  }
  const roomUses = new Map(); // building id -> the room kinds behind its glass (windowDetail's numbers; V3.roomUses: tests)
  V3.roomUses = (id) => roomUses.get(id) || [];
  const roomPanes = new Map();
  V3.roomPane = (id, k) => (roomPanes.get(id) || {})[k] || null;
  const podiums = new Map(); // building id -> its podium cut {z, inner, outer} (V3.podiums: tests)
  V3.podiums = () => [...podiums.entries()].filter(([id]) => D.get('buildings', id)).map(([id, s]) => Object.assign({ id }, s));
  const TOKYO_STRUCT = new Set(['lattice-tower', 'torii', 'temple-gate', 'ishigaki', 'gusuku-wall', 'arch-gate', 'lighthouse', 'ferris-wheel']); // (the Tokyo and Okinawa landmarks' structures)
  function addBuilding(geo, wins, b, zBase) {
    // an estate house of a main part and lower wings (buildings.js r.massing): the main part is
    // built as the building, each wing as a section of it on the ground
    if (b.resolved && b.resolved.massing && !b._sec && !b._mass) {
      return addBuilding(geo, wins, MB.yard.built(b), zBase); // (the same view yard.js plans porches on)
    }
    const r = b.resolved, type = B.type(b.buildingType);
    // zG is the ground the building stands on; z0 its ground floor. A house stands on a foundation
    // wall, its floor about half a metre up with steps to the door; other buildings sit on a slab
    // with a low concrete band showing.
    const isHouse = onFoundation(type, r);
    // A section standing on the ground shares the main part's ground and foundation (a wing of a
    // house is lifted with it); one standing on another part starts where that part ends.
    const groundSec = b._sec && !(b._lift > 0) && b._zG != null;
    const zG = groundSec ? b._zG : zBase != null ? zBase : padOf(b), lift = groundSec ? b._found : !b._sec ? foundLift(type, r) : 0;
    const fp = ccw(r.footprint), z0 = zG + lift, fh = r.floorHeight || type.floorHeight || 3.2, winStart = wins.length;
    const rules = r.facades && r.facades.length === fp.length && fp === r.footprint ? r.facades : null; // a designed building: one rule per side
    const wallCol = col(r.wallColor), roofCol = col(r.roofColor), trim = col(r.trimColor);
    const wc = wallClass(r.wallMaterial), fk = facadeKind(r, type, fp, fh), storefront = !!(type.setbacks && type.setbacks.front === 0);
    // a designed building's other sections: each is built like a building of its own, at its own height
    if (r.sections && !b._sec) {
      // (a detached garage, buildings.js r.massing, stands on its own patch of ground, no foundation)
      for (const s of r.sections) addBuilding(geo, wins, { id: b.id, seed: b.seed, buildingType: b.buildingType, _sec: true, _lift: s.z, _zG: s.detached ? null : zG, _found: s.detached ? 0 : lift, _porch: !!(b.yard && b.yard.porch && b.yard.porch !== 'none'), resolved: Object.assign({}, r, { spire: 0, structure: null, benches: null, look: null }, s, { sections: null, features: s.features || [] }) }, s.detached ? Math.min(...s.footprint.map((p) => meshGroundAt(p[0], p[1]))) + 0.08 + (s.z || 0) : z0 + s.z);
    }
    // (designer) a part built as an open shelter or a skeletal light tower, not walls and floors
    if (r.structure === 'shelter' || r.structure === 'light-tower' || r.structure === 'antler-arch' || r.structure === 'obelisk' || r.structure === 'colonnade' || r.structure === 'water-tower' || r.structure === 'lookout' || TOKYO_STRUCT.has(r.structure)) {
      // made bigger or smaller on the map (buildings.js r.scale): built at its design size, then
      // every triangle (and window) scaled about the middle of its base, so the lantern, rails and
      // benches keep their proportions
      const s = r.scale && r.scale !== 1 ? r.scale : 1, base = r.structure === 'shelter' ? z0 : zG;
      const c = fp.reduce((a, p) => [a[0] + p[0] / fp.length, a[1] + p[1] / fp.length], [0, 0]);
      const g2 = s === 1 ? geo : new Geo(), w0 = wins.length;
      const cr0 = cityOut ? cityOut.length : 0; // (close-level records are made at design size: kept only when it is built at that)
      const fp1 = s === 1 ? fp : fp.map((p) => [c[0] + (p[0] - c[0]) / s, c[1] + (p[1] - c[1]) / s]), r1 = s === 1 ? r : Object.assign({}, r, { height: r.height / s });
      if (r.structure === 'shelter') shelterGeo(g2, r1, fp1, base, roofCol);
      else if (r.structure === 'antler-arch') antlerArchGeo(g2, r1, fp1, base, archSplit ? 'mass' : null); // (the view's antlers: archLayer)
      else if (r.structure === 'obelisk') obeliskGeo(g2, r1, fp1, base, wallCol);
      else if (r.structure === 'colonnade') colonnadeGeo(g2, r1, fp1, base, wallCol, trim);
      else if (r.structure === 'water-tower') waterTowerGeo(g2, r1, fp1, base, wallCol);
      else if (r.structure === 'lookout') lookoutGeo(g2, r1, fp1, base, wallCol, trim, roofCol);
      else if (r.structure === 'lattice-tower') latticeTowerGeo(g2, r1, fp1, base);
      else if (r.structure === 'torii') toriiGeo(g2, r1, fp1, base, wallCol, roofCol);
      else if (r.structure === 'temple-gate') templeGateGeo(g2, r1, fp1, base, wallCol, trim, roofCol);
      else if (r.structure === 'ishigaki') ishigakiGeo(g2, r1, fp1, base, wallCol);
      else if (r.structure === 'gusuku-wall') gusukuWallGeo(g2, r1, fp1, base, wallCol);
      else if (r.structure === 'arch-gate') archGateGeo(g2, r1, fp1, base, wallCol, roofCol);
      else if (r.structure === 'lighthouse') lighthouseGeo(g2, wins, r1, fp1, base, wallCol);
      else if (r.structure === 'ferris-wheel') ferrisWheelGeo(g2, r1, fp1, base, wallCol);
      else lightTowerGeo(g2, wins, r1, fp1, base);
      if (s !== 1) {
        const P = g2.pos, K = g2.col, at = (i) => [c[0] + (P[i] - c[0]) * s, base + (P[i + 1] - base) * s, -c[1] + (P[i + 2] + c[1]) * s];
        for (let i = 0; i < P.length; i += 9) geo.tri(at(i), at(i + 3), at(i + 6), [K[i], K[i + 1], K[i + 2]]);
        for (let i = w0; i < wins.length; i++) {
          const w = wins[i];
          Object.assign(w, { x: c[0] + (w.x - c[0]) * s, y: c[1] + (w.y - c[1]) * s, z: base + (w.z - base) * s, w: w.w * s, h: w.h * s });
        }
        if (cityOut) cityOut.length = cr0;
      }
      return;
    }
    let top = z0 + r.height, body = [{ poly: fp, a: b._sec && b._lift > 0 ? z0 : lift ? z0 : z0 - 1.6, b: top, floors: r.floors, base: z0 }];
    // Towers step in for their upper floors: type.tiers is [[fraction of the floors, inset in metres], ...],
    // one setback per entry (a 1916-zoning wedding cake), when type.stepBack is on; without tiers
    // it is one step at 60%.
    const tiers = !rules && r.floors >= 10 && type.stepBack ? (Array.isArray(type.tiers) && type.tiers.length ? type.tiers : [[0.6, 4]]) : null;
    if (tiers) {
      let poly = fp, from = 0, base = z0;
      const parts = [];
      for (const [frac, inset] of tiers.slice().sort((x, y) => x[0] - y[0])) {
        const cut = Math.round(r.floors * frac);
        if (cut <= from || cut >= r.floors) continue;
        const step = Math.min(inset, Math.sqrt(Math.abs(P.area(poly))) * 0.14);
        if (step < 0.5) break;
        const inner = P.offset([{ polygon: poly }], -step);
        if (!inner.length || inner[0].polygon.length < 3 || Math.abs(P.area(inner[0].polygon)) < 60) break;
        const zc = z0 + cut * fh;
        cap(geo, poly, zc, shadeRgb(roofCol, 0.9));
        if (!lowDetail) cornice(geo, poly, zc, 'glass', 'band', trim); // a slim coping along the setback
        parts.push({ poly, a: parts.length ? base : body[0].a, b: zc, floors: cut - from, base });
        poly = ccw(inner[0].polygon);
        from = cut;
        base = zc;
      }
      if (parts.length) {
        parts.push({ poly, a: base, b: top, floors: r.floors - from, base });
        body = parts;
      }
    }
    // A podium tower (buildings.js r.podium, J7): flush to the street up to the podium's floors in
    // its own stone and windows, a stone cornice along its top; the tower above stands back
    // r.podium.inset from the front (from every face when r.podium.all)
    if (r.podium && !rules && body.length === 1 && r.podium.floors < r.floors) {
      const pd = r.podium, zc = z0 + pd.floors * fh;
      let inner = null;
      if (pd.all) { const o = P.offset([{ polygon: fp }], -pd.inset); inner = o.length && o[0].polygon.length >= 3 ? ccw(o[0].polygon) : null; }
      else {
        const fi = frontWallOf(fp, r.frontDir);
        if (fi >= 0) { const p0 = fp[fi], p1 = fp[(fi + 1) % fp.length], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; inner = clipBehind(fp, p0, (p1[1] - p0[1]) / l, -(p1[0] - p0[0]) / l, pd.inset); }
      }
      if (inner && Math.abs(P.area(inner)) > 150) {
        const pk = col(hex(pd.wallColor || r.wallColor)), pwc = wallClass(pd.wallMaterial);
        cap(geo, fp, zc, shadeRgb(roofCol, 0.9));
        podiums.set(b.id, { z: zc - z0, inner: Math.abs(P.area(inner)), outer: Math.abs(P.area(fp)) });
        body = [
          { poly: fp, a: body[0].a, b: zc, floors: pd.floors, base: z0, wallCol: pk, row: rowV(pd.wallMaterial), style: pd.windowStyle, podium: { wc: pwc, mat: pd.wallMaterial } },
          { poly: inner, a: zc, b: top, floors: r.floors - pd.floors, base: zc },
        ];
      }
    }
    // A logistics centre's spiral truck ramp (feature truck-ramp): the building gives up the end of
    // its front nearer the footprint's second front corner, and a round concrete ramp climbs there
    // one turn a floor, from the street to the roof, a parapet on its rim, round a solid core
    if (r.features.includes('truck-ramp') && !rules && body.length === 1 && !b._sec) {
      const fi = frontWallOf(fp, r.frontDir);
      if (fi >= 0) {
        const p0 = fp[fi], p1 = fp[(fi + 1) % fp.length], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        const ux = (p1[0] - p0[0]) / len, uy = (p1[1] - p0[1]) / len, ix = -uy, iy = ux;
        let dep = 0;
        for (const q of fp) dep = Math.max(dep, (q[0] - p0[0]) * ix + (q[1] - p0[1]) * iy);
        const D = Math.min(dep, 30), kept = len - D > 20 && D > 18 ? clipBehind(fp, p1, ux, uy, D) : null;
        if (kept && Math.abs(P.area(kept)) > 300) {
          body = [Object.assign({}, body[0], { poly: kept })];
          const cx = p1[0] - ux * D / 2 + ix * D / 2, cy = p1[1] - uy * D / 2 + iy * D / 2;
          truckRamp(geo, cx, cy, D / 2 - 0.4, z0, top, r.floors, col(0xb4b0a6));
          rampsAt.set(b.id, { x: cx, y: cy, r: D / 2 - 0.4, top: top - z0 });
        }
      }
    }
    // Japan's road slant plane (buildings.js r.slant): the front face steps back storey by storey,
    // a terrace on each step; the other faces run straight up
    const slantFi = r.slant && !rules && body.length === 1 ? frontWallOf(fp, r.frontDir) : -1;
    if (slantFi >= 0) {
      const p0 = fp[slantFi], p1 = fp[(slantFi + 1) % fp.length], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const nx = (p1[1] - p0[1]) / l, ny = -(p1[0] - p0[0]) / l;
      const parts = [];
      let poly = fp, from = 0, base = z0;
      for (const [cut, inset] of r.slant) {
        if (cut <= from || cut >= r.floors) continue;
        const inner = clipBehind(fp, p0, nx, ny, inset);
        if (!inner || Math.abs(P.area(inner)) < 25) break;
        const zc = z0 + cut * fh;
        cap(geo, poly, zc, shadeRgb(roofCol, 0.9));
        if (!lowDetail) cornice(geo, poly, zc, 'glass', 'band', trim); // a slim coping along the terrace
        parts.push({ poly, a: parts.length ? base : body[0].a, b: zc, floors: cut - from, base });
        poly = inner;
        from = cut;
        base = zc;
      }
      if (parts.length) {
        parts.push({ poly, a: base, b: top, floors: r.floors - from, base });
        body = parts;
      }
    }
    const sidingRow = rowV(r.wallMaterial);
    // a stone base (type.stoneBase: floors of it) under timber: the lowest floors in fieldstone
    // (a design sets its own walls, so takes none, unless its record asks: r.stoneBase, an aerial terminal's)
    const sbN = r.stoneBase != null ? r.stoneBase : !rules ? type.stoneBase : 0;
    const stoneN = sbN > 0 && wc !== 'masonry' ? Math.min(sbN, r.floors - 1) : 0;
    const stoneK = stoneN ? col(B.pick(B.rng(b.seed, 'stone-base'), [{ v: 0x9a9282, w: 3 }, { v: 0x857c6c, w: 2 }, { v: 0xb3aa98, w: 1 }])) : null;
    for (const part of body) {
      if (stoneN && part === body[0] && part.floors > stoneN) {
        const zs = part.base + stoneN * fh;
        walls(geo, part.poly, part.a, zs, stoneK, { row: rowV('fieldstone'), base: part.base, floors: stoneN, fh });
        walls(geo, part.poly, zs, part.b, wallCol, { row: sidingRow, base: zs, floors: Math.max(1, part.floors - stoneN), fh });
        if (!lowDetail) band(geo, part.poly, zs - 0.05, zs + 0.1, 0.06, shadeRgb(stoneK, 0.85)); // its cap
      } else walls(geo, part.poly, part.a, part.b, part.wallCol || wallCol, { row: part.row || sidingRow, base: part.base, floors: Math.max(1, part.floors), fh });
      // (a podium's stone cornice along its top, under the tower)
      if (part.podium && !lowDetail) cornice(geo, part.poly, part.b, part.podium.wc, fk, trim, part.podium.mat, part.wallCol);
    }
    if (fk === 'garage' && !lowDetail) garageDecks(geo, fp, z0, r.floors, fh, wallCol);
    if (!b._sec || !(b._lift > 0)) foundation(geo, b, r, fp, zG, z0, lift, trim, fh, wc, fk || (storefront ? 'shop' : null));
    if (!lowDetail) {
      // clapboard and shingle get corner boards; shops and blocks of two storeys or more a belt
      // course where the ground floor ends
      if (wc === 'siding' && /log/.test(r.wallMaterial || '')) for (const part of body) logCorners(geo, part.poly, part !== body[0] ? part.a : lift ? z0 + 0.24 : z0 + 0.1, part.b - 0.05, shadeRgb(wallCol, 0.92));
      if (wc === 'siding' && !/log/.test(r.wallMaterial || '')) for (const part of body) cornerBoards(geo, part.poly, part !== body[0] || (b._sec && b._lift > 0) ? part.a : lift ? z0 + 0.24 : z0 + 0.4, part.b - 0.02, trim);
      if ((fk === 'shop' || fk === 'block' || storefront) && r.floors >= 2 && wc !== 'glass') band(geo, body[0].poly, z0 + fh - 0.08, z0 + fh + 0.12, 0.045, wc === 'masonry' ? col(STONE_TRIM) : trim);
    }
    const roofPoly = body[body.length - 1].poly;
    const lastPart = body[body.length - 1];
    roofCtx = lowDetail ? null : {
      outline3: roofPoly.map((q) => [q[0], -q[1]]), trim, o: type.deepEaves ? 1.1 : fk === 'industrial' ? 0.18 : U.clamp(Math.sqrt(Math.abs(P.area(roofPoly))) * 0.035, 0.3, 0.55),
      skin: { row: sidingRow, base: lastPart.base, fh },
      // a kawara roof's faces as built (eave, high, high, eave; map points), for js/close-city.js
      faces: /kawara|ryukyu/.test(r.roofMaterial || '') && fk !== 'industrial' ? [] : null,
    };
    const roofFaces = roofCtx && roofCtx.faces;
    // A warehouse or works with a pitched roof is a steel shed: a low slope in metal, a tight eave.
    // At a house's pitch it came out a barn.
    const shed = fk === 'industrial';
    let peak;
    try {
      roofPitch = shed ? 0.38 : 1;
      roofCap = isHouse ? 4.6 : Infinity;
      const rr = shed && !/metal/.test(r.roofMaterial || '') ? Object.assign({}, r, { roofMaterial: 'standing-seam-metal' }) : r;
      peak = r.spire > 0 ? spireRoof(geo, r, roofPoly, top, roofCol) : B.flatRoof(r.roof) || body.length > 1 ? false : pitchedRoof(geo, rr, roofPoly, top, wallCol, roofCol);
    } finally {
      roofCtx = null;
      roofPitch = 1;
      roofCap = Infinity;
    }
    if (roofFaces && roofFaces.length && peak !== false) {
      // the kawara's rolled tile lines, eave tiles, ridges and ridge-end tiles (js/close-city.js)
      const c = P.centroid(roofPoly);
      cityRec({ k: 'kawara', x: c[0], y: c[1], faces: roofFaces, col: roofCol, ryukyu: r.roofMaterial === 'ryukyu-tile' });
    }
    if (b._sec && r.bay) {
      // a bay or turret (a wing of r.massing) for the close level: floor bands, corner boards, the
      // turret's shingle courses and finial (js/close-city.js)
      const c = P.centroid(fp);
      cityRec({ k: 'bay', x: c[0], y: c[1], fp, z0, top, fh, floors: r.floors || 1, siding: wc === 'siding', round: r.bay === 'round', col: trim, roof: r.turret && peak !== false && peak > top + 0.5 ? { poly: roofPoly, zE: top, apex: peak, col: roofCol } : null });
    }
    if (peak !== false && !lowDetail && wc === 'siding' && !/log/.test(r.wallMaterial || '') && !(r.spire > 0)) band(geo, roofPoly, top - 0.32, top - 0.07, 0.03, trim); // the frieze board under the eaves
    if (peak !== false && type.deepEaves && !lowDetail && !rules) {
      // deep eaves on heavy timber brackets: a brace out from the wall under the overhang every few metres
      const bk = shadeRgb(trim, 0.8);
      for (let i = 0; i < roofPoly.length; i++) {
        const p = roofPoly[i], q = roofPoly[(i + 1) % roofPoly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 3) continue;
        const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, m = Math.max(1, Math.round(len / 2.8));
        for (let j = 0; j <= m; j++) {
          const d = 0.4 + ((len - 0.8) * j) / m, ax = p[0] + tx * d, ay = p[1] + ty * d;
          beam(geo, [ax, ay, top - 1.2], [ax + nx * 0.95, ay + ny * 0.95, top - 0.08], 0.16, 0.16, bk);
        }
      }
    }
    if (peak === false) {
      const lip = r.roof === 'parapet' ? 1.1 : 0.45; // a parapet roof hides behind a taller wall
      walls(geo, roofPoly, top, top + lip, shadeRgb(wallCol, 0.92));
      cap(geo, roofPoly, top + 0.12, roofCol);
      if (!lowDetail) cornice(geo, roofPoly, top + lip, wc, fk, trim, r.wallMaterial, wallCol, isHouse && !type.cornice); // (type.cornice: a city row house's heavy cornice)
      peak = top + lip;
      if (r.features.includes('roof-monitors') && !b._sec) roofMonitors(geo, roofPoly, r, top + 0.12, roofCol);
      // a band in the business's colour round the top of the wall
      if (r.features.includes('fascia') && !b._sec) band(geo, roofPoly, top - 0.75, top + lip + 0.06, 0.1, col(B.brand(b)));
      if (!b._sec && ['roof-tank', 'roof-terrace', 'rebar-stubs', 'shisa'].some((f) => r.features.includes(f))) peak = Math.max(peak, okinawaRoof(geo, b, r, roofPoly, top + 0.12, top + lip, wallCol));
      if (r.features.includes('ac-units') && !r.features.includes('roof-tank') && !r.features.includes('roof-terrace')) roofUnits(geo, b, r, roofPoly, top + 0.12);
      if (r.features.includes('water-tower') && !b._sec) peak = Math.max(peak, waterTower(geo, b, r, roofPoly, top + 0.12));
      if (r.features.includes('penthouse') && !b._sec) peak = Math.max(peak, penthouse(geo, b, r, roofPoly, top + 0.12, wallCol));
      if (r.features.includes('deco-crown') && !b._sec) peak = Math.max(peak, decoCrown(geo, b, roofPoly, top + lip, wallCol, trim));
    } else if (r.features.includes('parapet-gables') && r.ridge && !b._sec && parapetGables(geo, b, r, roofPoly, top, peak, wallCol)) {
      // (the chimneys in the parapets, one at each end of the ridge)
      if (r.features.includes('chimney')) for (const [e, o] of [[r.ridge[0], r.ridge[1]], [r.ridge[1], r.ridge[0]]]) {
        const l = Math.hypot(o[0] - e[0], o[1] - e[1]) || 1;
        chimney(geo, b, r, [e[0] + ((o[0] - e[0]) / l) * 0.45, e[1] + ((o[1] - e[1]) / l) * 0.45], top, peak, wallCol);
      }
    } else if (r.features.includes('chimney') && r.ridge) {
      const p = [r.ridge[0][0] * 0.7 + r.ridge[1][0] * 0.3, r.ridge[0][1] * 0.7 + r.ridge[1][1] * 0.3];
      chimney(geo, b, r, p, top, peak, wallCol);
    }
    // Okinawa on a pitched roof: a shisa up on the ridge; the house's water tank on a stand out back
    if (!B.flatRoof(r.roof) && typeof peak === 'number' && peak > top + 0.3 && !b._sec) {
      if (r.features.includes('shisa')) ridgeShisa(geo, b, r, roofPoly, peak);
      if (r.features.includes('roof-tank')) groundTank(geo, b, r, fp);
    }
    if (r.features.includes('smokestack') && !b._sec) {
      // a stack rising from near the back corner of the works, banded near the top
      const fi = frontWallOf(fp, r.frontDir);
      if (fi >= 0) {
        const a = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]);
        const tx = (q[0] - a[0]) / len, ty = (q[1] - a[1]) / len;
        let dep = 0;
        for (const p of fp) dep = Math.max(dep, (p[0] - a[0]) * -ty + (p[1] - a[1]) * tx);
        const sr = B.rng(b.seed, 'stack'), at = sr() < 0.5 ? 0.82 : 0.18, works = B.type(b.buildingType).character === 'factory';
        // (a bathhouse's boiler stack is slimmer and lower than a works' chimney)
        const rad = works ? 1.1 + sr() * 0.7 : 0.55 + sr() * 0.2, hgt = works ? r.height + 14 + sr() * 12 : r.height + 9 + sr() * 4;
        const sx = a[0] + tx * len * at - ty * dep * 0.78, sy = a[1] + ty * len * at + tx * dep * 0.78;
        const brick = sr() < 0.55, k = brick ? col(0x8a4a3a) : col(0xb4b1aa);
        cyl(geo, sx, sy, z0, z0 + hgt, rad, 14, k, col(0x1e1f21));
        cyl(geo, sx, sy, z0 + hgt - 2.2, z0 + hgt - 0.2, rad + 0.12, 14, brick ? col(0x3a3d42) : col(0x9a3a2e), null);
        peak = Math.max(peak, z0 + hgt);
      }
    }
    if (r.features.includes('cupola')) {
      // a small lantern with a pointed cap, on the middle of the roof
      const c = r.ridge && peak > top + 0.5 ? [(r.ridge[0][0] + r.ridge[1][0]) / 2, (r.ridge[0][1] + r.ridge[1][1]) / 2] : P.centroid(roofPoly);
      const s = U.clamp(Math.sqrt(Math.abs(P.area(roofPoly))) * 0.09, 0.9, 2.6);
      const ang = r.frontDir ? Math.atan2(-r.frontDir[0], -r.frontDir[1]) : 0;
      const sink = peak > top + 0.5 ? s * 0.9 : 0, hh = s * 1.1 + sink / 2;
      const yTop = peak - sink + hh * 2;
      geo.box(c[0], peak - sink + hh, -c[1], s, hh, s, ang, trim);
      const cs = Math.cos(ang), sn = Math.sin(ang), o = s * 1.18;
      const pc = (x, z) => [c[0] + x * cs - z * sn, yTop, -c[1] + x * sn + z * cs];
      const q = [pc(-o, -o), pc(o, -o), pc(o, o), pc(-o, o)], apex = [c[0], yTop + s * 1.5, -c[1]];
      for (let i = 0; i < 4; i++) geo.tri(q[i], q[(i + 1) % 4], apex, i % 2 ? shadeRgb(roofCol, 0.85) : roofCol);
      peak = yTop + s * 1.5;
    }
    if (r.features.includes('dome') || r.features.includes('gold-dome') || r.features.includes('great-dome')) {
      // a dome on a drum in the middle of the roof, as wide as the roof allows (gold-leafed, or the
      // roof's own colour); a great dome fills most of its roof and stands its drum in a ring of columns
      const great = r.features.includes('great-dome'), c = P.centroid(roofPoly), R = U.clamp(Math.sqrt(Math.abs(P.area(roofPoly))) * (great ? 0.42 : 0.2), 2, great ? 24 : 16);
      const domeK = r.features.includes('gold-dome') ? col(0xc9a23a) : roofCol;
      peak = Math.max(peak || 0, domeGeo(geo, wins, c[0], c[1], top, R, wallCol, trim, domeK, great));
    }
    if (type.falseFront && !rules && !b._sec) {
      // a Western false front (type.falseFront): the street wall carried up square past the gable
      // behind it, so the store looks bigger and has room for its name; some step down at the ends
      const fi = frontWallOf(fp, r.frontDir);
      if (fi >= 0) {
        const p = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, ang = Math.atan2(-ty, tx);
        const fr = B.rng(b.seed, 'false-front'), zt = Math.max(peak, top + 1.6) + 0.5 + fr() * 0.6, stepped = fr() < 0.4 && len > 7;
        const at = (d, o) => [p[0] + tx * d + nx * o, p[1] + ty * d + ny * o];
        const slabK = shadeRgb(wallCol, 0.97);
        const put = (d0, d1, za, zb, o, hd, k) => {
          const c = at((d0 + d1) / 2, o);
          geo.box(c[0], (za + zb) / 2, -c[1], (d1 - d0) / 2, (zb - za) / 2, hd, ang, k);
        };
        const sh = stepped ? Math.min(2.2, len * 0.2) : 0, zs = zt - (stepped ? 0.8 : 0);
        // (thick enough to stand out past the gable's eave, which would otherwise poke through it)
        put(sh, len - sh, top - 0.05, zt, 0.32, 0.36, slabK);
        if (stepped) for (const [d0, d1] of [[0, sh], [len - sh, len]]) put(d0, d1, top - 0.05, zs, 0.32, 0.36, slabK);
        if (!lowDetail) {
          // a cap moulding along the top of each part, and a board across where the store's name goes
          put(sh - 0.1, len - sh + 0.1, zt - 0.06, zt + 0.16, 0.38, 0.42, trim);
          if (stepped) for (const [d0, d1] of [[-0.08, sh + 0.04], [len - sh - 0.04, len + 0.08]]) put(d0, d1, zs - 0.06, zs + 0.14, 0.38, 0.42, trim);
          put(Math.max(0.4, sh * 0.6), len - Math.max(0.4, sh * 0.6), top + 0.3, top + 0.42, 0.7, 0.05, trim);
        }
        peak = Math.max(peak, zt + 0.16);
      }
    }
    if (!rules && !b._sec) {
      const fi = frontWallOf(fp, r.frontDir);
      if (fi >= 0) {
        const p = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, ang = Math.atan2(-ty, tx);
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        const F = (f) => r.features.includes(f);
        if (F('steeple')) {
          // a square tower just inside the front wall, through the roof, with a pointed spire
          const s = U.clamp(len * 0.16, 1.5, 2.6), cx = mx - nx * (s + 0.03), cy = my - ny * (s + 0.03);
          const tTop = Math.max(peak, top) + s * 1.6;
          geo.box(cx, (z0 + tTop) / 2, -cy, s, (tTop - z0) / 2, s, ang, wallCol);
          geo.box(cx, tTop + 0.12, -cy, s + 0.18, 0.12, s + 0.18, ang, trim);
          const cs = Math.cos(ang), sn = Math.sin(ang), o = s + 0.05, yb = tTop + 0.24;
          const pc = (x, z) => [cx + x * cs - z * sn, yb, -cy + x * sn + z * cs];
          const c4 = [pc(-o, -o), pc(o, -o), pc(o, o), pc(-o, o)], apex = [cx, yb + s * 4.2, -cy];
          for (let i = 0; i < 4; i++) geo.tri(c4[i], c4[(i + 1) % 4], apex, i % 2 ? shadeRgb(roofCol, 0.85) : roofCol);
          // a louvred opening on each face of the belfry
          for (const [ux, uy] of [[nx, ny], [-nx, -ny], [tx, ty], [-tx, -ty]]) wins.push({ x: cx + ux * (s + 0.02), y: cy + uy * (s + 0.02), z: tTop - s * 0.9, w: s * 0.8, h: s * 1.1, nx: ux, ny: uy, k: col(0x2a2d33), frame: trim, solid: true, role: 2.8 });
          peak = yb + s * 4.2;
        }
        if (F('shop-canopy')) {
          // a flat canopy over the shop windows, the length of the front, with a sign band above it
          const d = 1.3, zc = z0 + Math.min(fh - 0.55, 3.4), k = shadeRgb(trim, 0.55);
          geo.box(mx + nx * (d / 2), zc, -(my + ny * (d / 2)), len / 2 - 0.15, 0.11, d / 2, ang, k);
          if (r.floors === 1 && fh >= 4) geo.box(mx + nx * 0.06, z0 + fh - 0.45, -(my + ny * 0.06), len / 2 - 0.4, 0.38, 0.06, ang, shadeRgb(trim, 0.92));
        }
        const bays = r.shops && r.shops.length ? shopBays(r.shops, len) : null;
        if (bays) {
          // the shops' fronts: pilasters between them, a painted name board over each (its lettering
          // a lighter band), and an awning in its colours over some
          const zt = z0 + fh - 0.1, top = Math.min(fh - 0.6, 3.0);
          const along = (d, out) => [p[0] + tx * d + nx * out, p[1] + ty * d + ny * out];
          for (let k = 0; k <= bays.length; k++) {
            const x = U.clamp(k * (len / bays.length), PILASTER / 2, len - PILASTER / 2), c = along(x, 0.07);
            geo.box(c[0], (z0 + zt) / 2, -c[1], PILASTER / 2, (zt - z0) / 2, 0.07, ang, trim);
            const cb = along(x, 0.1);
            geo.box(cb[0], z0 + 0.25, -cb[1], PILASTER / 2 + 0.04, 0.25, 0.1, ang, shadeRgb(trim, 0.85)); // its base
          }
          const lettered = !lowDetail && !B.leftHandPack(B.biome(r.biome)); // (the close level letters an American board: js/close-props.js 'shopname')
          for (const u of bays) {
            const [boardC, letterC, awnC] = B.tradeSign(b, u.trade, u.k);
            const mid = (u.x0 + u.x1) / 2, hw = (u.x1 - u.x0) / 2, zb = (z0 + top + zt) / 2 + 0.02, hb = (zt - z0 - top) / 2 - 0.02;
            let c = along(mid, 0.06);
            geo.box(c[0], zb, -c[1], hw, hb, 0.06, ang, col(boardC));
            c = along(mid, 0.075);
            (lettered ? foldGeo(geo, c[0], c[1]) : geo).box(c[0], zb, -c[1], hw * 0.55, Math.min(0.07, hb * 0.35), 0.06, ang, col(letterC));
            if (lettered) { const f = along(mid, 0.121); cityRec({ k: 'shopname', x: f[0], y: f[1], z: zb, t: [tx, ty], n: [nx, ny], w: hw * 2, h: hb * 2, letter: col(letterC), name: B.shopName(b, u.trade, u.k) }); }
            c = along(mid, 0.05);
            geo.box(c[0], z0 + 0.25, -c[1], hw, 0.25, 0.05, ang, shadeRgb(trim, 0.9)); // the stall riser under the glass
            if (u.s.awning && !r.features.includes('sidewalk-canopy')) {
              const d = 1.15, zA = z0 + top + 0.02, a0 = u.x0 + 0.05, a1 = u.x1 - 0.05;
              shopAwning(geo, along(a0, 0.1), along(a1, 0.1), along(a0, d), along(a1, d), zA, zA - 0.62, 0.24, col(awnC), lettered ? B.shopName(b, u.trade, u.k) : null);
            }
          }
        }
        const signs = !F('blade-sign') || len < 4 ? [] : bays ? bays.filter((u) => u.s.sign).map((u) => ({ trade: u.trade, k: u.k, o: (u.left ? u.x0 + 0.3 : u.x1 - 0.3) - len / 2, sg: 1 })) : [{ trade: r.trade || 'bank', k: 0, o: Math.max(0, len / 2 - 0.95), sg: (b.seed | 0) % 2 ? 1 : -1 }];
        for (const sgn of signs) {
          // a painted board hanging from an iron bracket over the walk, in its trade's colours
          // (a Northeast Colonial shop, each of a row of shops, or a bank)
          const [boardC, letterC] = B.tradeSign(b, sgn.trade, sgn.k);
          const sg = sgn.sg, o = sgn.o, za = z0 + Math.min(fh, 4.2) + 0.72;
          const at = (out) => [mx + tx * sg * o + nx * out, my + ty * sg * o + ny * out];
          const iron = col(0x1c1d1f), ph = 0.33, pw = 0.42, zc = za - 0.09 - ph;
          // (near the camera the close level draws the whole sign: js/close-props.js 'blade')
          const cb = at(0.72), geo2 = foldGeo(geo, cb[0], cb[1]);
          if (!lowDetail) { const w0 = at(0); cityRec({ k: 'blade', x: cb[0], y: cb[1], wx: w0[0], wy: w0[1], z: za, t: [tx * sg, ty * sg], n: [nx, ny], board: col(boardC), letter: col(letterC), s: b.seed | 0, name: B.leftHandPack(B.biome(r.biome)) ? null : B.shopName(b, sgn.trade, sgn.k) }); }
          let c = at(0.64);
          geo2.box(c[0], za, -c[1], 0.022, 0.022, 0.64, ang, iron); // the arm
          c = at(0.42);
          geo2.box(c[0], za - 0.2, -c[1], 0.018, 0.018, 0.012, ang, iron); // its brace, down to the wall
          c = at(0.04);
          geo2.box(c[0], za - 0.12, -c[1], 0.05, 0.18, 0.04, ang, iron); // the plate on the wall
          c = at(0.72);
          geo2.box(c[0], zc, -c[1], 0.03, ph, pw, ang, col(letterC)); // the board, edged in the lettering's colour
          geo2.box(c[0], zc, -c[1], 0.04, ph - 0.045, pw - 0.045, ang, col(boardC));
          geo2.box(c[0], zc + 0.08, -c[1], 0.046, 0.05, pw * 0.62, ang, col(letterC)); // two lines of lettering
          geo2.box(c[0], zc - 0.1, -c[1], 0.046, 0.032, pw * 0.42, ang, col(letterC));
          for (const s of [-1, 1]) {
            const h = at(0.72 + s * (pw - 0.07));
            geo2.box(h[0], za - 0.055, -h[1], 0.008, 0.045, 0.008, ang, iron); // the rings it hangs from
          }
        }
        if (F('entrance-canopy')) {
          const hw = Math.min(len * 0.18, 4.5), d = 2.6, zc = z0 + Math.min(fh - 0.3, 3.3), k = shadeRgb(trim, 0.7);
          geo.box(mx + nx * (d / 2), zc, -(my + ny * (d / 2)), hw, 0.14, d / 2, ang, k);
          for (const sg of [-1, 1]) geo.box(mx + tx * sg * (hw - 0.25) + nx * (d - 0.25), (z0 + zc) / 2, -(my + ty * sg * (hw - 0.25) + ny * (d - 0.25)), 0.11, (zc - z0) / 2, 0.11, ang, k);
        }
        if (F('portico') && len >= 7) portico(geo, mx, my, tx, ty, nx, ny, len, fh, r.floors, z0, ang, trim, F('pediment'));
        if (F('entry-tower')) {
          // a square tower in the business's colour at a front corner, standing over the roof
          const s2 = U.clamp(len * 0.14, 1.6, 2.2), sgn = (b.seed | 0) % 2 ? 1 : -1, o = len / 2 - s2 - 0.1;
          const cx = mx + tx * sgn * o - nx * (s2 - 0.25), cy = my + ty * sgn * o - ny * (s2 - 0.25), tt = top + (r.roof === 'parapet' ? 1.1 : 0.45) + 2.2;
          geo.box(cx, (z0 + tt) / 2, -cy, s2, (tt - z0) / 2, s2, ang, col(B.brand(b)));
          geo.box(cx, tt + 0.1, -cy, s2 + 0.12, 0.1, s2 + 0.12, ang, trim);
          peak = Math.max(peak, tt + 0.2);
        }
        // (a fabric awning over the ground-floor front: drawn at the end, frontAwning, once the doors
        // and shop windows are there to clear)
        if (F('porte-cochere') && len >= 12) {
          // a canopy out over the drive at the front door, on two columns at its outer corners
          const hw = Math.min(5, len * 0.22), d = 8.4, zc = z0 + 4.8, cx = mx + nx * (d / 2), cy = my + ny * (d / 2);
          geo.box(cx, zc, -cy, hw, 0.3, d / 2, ang, trim);
          geo.box(cx, zc + 0.35, -cy, hw + 0.08, 0.06, d / 2 + 0.08, ang, shadeRgb(trim, 0.7));
          const g0 = meshGroundAt(cx, cy) + 0.05;
          for (const sg of [-1, 1]) geo.box(mx + tx * sg * (hw - 0.4) + nx * (d - 0.4), (g0 + zc) / 2, -(my + ty * sg * (hw - 0.4) + ny * (d - 0.4)), 0.25, (zc - g0) / 2, 0.25, ang, trim);
        }
        if ((F('porte-cochere') || F('roof-sign')) && B.flatRoof(r.roof) && !lowDetail) {
          // the hotel's sign along the front of the roof, on a frame
          const sw2 = Math.min(len * 0.32, 9), zr = top + (r.roof === 'parapet' ? 1.1 : 0.45), sx = mx - nx * 0.8, sy = my - ny * 0.8;
          geo.box(sx, zr + 0.5, -sy, sw2 * 0.9, 0.5, 0.06, ang, col(0x3a3d42));
          geo.box(sx, zr + 1.0 + 0.9, -sy, sw2, 0.9, 0.18, ang, col(B.brand(b)));
          wins.push({ x: sx + nx * 0.12, y: sy + ny * 0.12, z: zr + 1.9, w: sw2 * 2 - 0.7, h: 1.0, nx, ny, k: col(0xf4f2ea), frame: col(B.brand(b)), solid: true, role: 3 });
        }
        if (F('pump-canopy')) {
          // out by the road: a flat roof on four posts over two pump islands
          const out = 6.5, hw = Math.min(Math.max(len * 0.5, 5), 7), hd = 3, zc = z0 + 4.6;
          const cx = mx + nx * out, cy = my + ny * out, g0 = meshGroundAt(cx, cy) + 0.05;
          geo.box(cx, zc, -cy, hw, 0.28, hd, ang, col(0xe9e6de));
          geo.box(cx, zc - 0.05, -cy, hw + 0.04, 0.1, hd + 0.04, ang, col(0xb5352b));
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) geo.box(cx + tx * sx * (hw - 0.6) + nx * sy * (hd - 0.9), (g0 + zc) / 2, -(cy + ty * sx * (hw - 0.6) + ny * sy * (hd - 0.9)), 0.14, (zc - g0) / 2, 0.14, ang, col(0xd8d6d0));
          for (const sx of [-1, 1]) {
            const ix = cx + tx * sx * hw * 0.45, iy = cy + ty * sx * hw * 0.45;
            geo.box(ix, g0 + 0.08, -iy, 0.5, 0.08, 1.9, ang, col(0x9a9a96));
            for (const sy of [-1, 1]) geo.box(ix + nx * sy * 0.9, g0 + 0.95, -(iy + ny * sy * 0.9), 0.32, 0.8, 0.22, ang, col(0xc9342b));
          }
        }
      }
    }
    if (r.features.includes('fire-escape') && !b._sec) fireEscapes(geo, b, r, fp, z0, fh, top);
    if (r.features.includes('balconies') && !b._sec) balconies(geo, b, r, fp, z0, fh, top, trim);
    if (r.features.includes('iron-gallery') && !b._sec) ironGallery(geo, b, r, fp, z0, zG, fh, top, roofCol);
    if (r.features.includes('iron-balcony') && !b._sec) ironBalcony(geo, b, r, fp, z0, fh, top);
    if (r.features.includes('abat-vent') && !b._sec) abatVent(geo, b, r, fp, z0, fh, top, roofCol);
    if (r.features.includes('jp-balconies') && !b._sec) jpBalconies(geo, b, r, fp, z0, fh, top, wallCol);
    if (r.features.includes('outside-gallery') && !b._sec) outsideGallery(geo, b, r, fp, z0, fh, top);
    if (r.features.includes('vending') && !b._sec) vendingMachines(geo, b, r, fp, zG);
    if (r.features.includes('bike-rack') && !b._sec && !lowDetail) bikeRack(geo, b, r, fp, zG);
    if (r.features.includes('drying-deck') && !b._sec) dryingDeck(geo, b, r, fp, top);
    if (r.features.includes('outside-stair') && !b._sec) outsideStair(geo, b, r, fp, z0, fh, top, zG, wallCol);
    if (r.features.includes('hana-block') && !b._sec) hanaScreens(geo, b, r, fp, z0, fh, top, wallCol);
    if (r.features.includes('sidewalk-canopy') && !b._sec) sidewalkCanopy(geo, b, r, fp, z0, fh, wallCol);
    if (r.sunScreen && !b._sec) sunScreen(geo, b, r, fp, z0, fh, top, wallCol);
    if (r.features.includes('amahaji') && !b._sec) amahaji(geo, b, r, fp, z0, fh);
    if (r.features.includes('climbing-kiln') && !b._sec) climbingKiln(geo, b, r, fp, zG);
    if (r.features.includes('neon') && !b._sec) neonSign(geo, wins, b, r, fp, z0, fh);
    if (r.features.includes('storage-tanks') && !b._sec) storageTanks(geo, b);
    if (!b._sec && (r.features.includes('floor-signs') || r.features.includes('tate-kanban') || r.features.includes('big-fascia') || r.features.includes('screen'))) jpSigns(geo, wins, b, r, fp, z0, fh, Math.min(top, body[0].b)); // (up the front face as far as it runs: not past a setback or the slant plane's first step)
    // a car nosed in to a Japanese house's car bay or on its paved front (type.carportUnder,
    // type.frontPad: furniture.js dress d.drive): a kei wagon most often, a hatchback where it fits
    if ((type.carportUnder || type.frontPad) && !b._sec && !lowDetail && MB.vehicles && MB.furniture) parkedAtHome(geo, b, type, zG);
    if (type.carportUnder && !b._sec && MB.yard && MB.yard.carportUnder) {
      // a skinny house's car bay under its first floor (yard.js Y.carportUnder): a dark open bay,
      // a lintel over it
      const g = MB.yard.carportUnder(b, fp);
      if (g) {
        const h = Math.min(2.3, fh - 0.3), zb = z0 - (lift ? lift : 0), dark = col(0x1d1e20), ang = Math.atan2(-(g.c[1] - g.a[1]), g.c[0] - g.a[0]);
        const out = (p, d) => [p[0] + g.nx * d, p[1] + g.ny * d], a = out(g.a, 0.03), c = out(g.c, 0.03);
        geo.quad(w3(a[0], a[1], zb), w3(c[0], c[1], zb), w3(c[0], c[1], zb + h), w3(a[0], a[1], zb + h), dark);
        const m = out([(g.a[0] + g.c[0]) / 2, (g.a[1] + g.c[1]) / 2], 0.06);
        geo.box(m[0], zb + h + 0.06, -m[1], g.w / 2 + 0.05, 0.07, 0.06, ang, trim); // the lintel
        for (const e of [g.a, g.c]) { const q = out(e, 0.06); geo.box(q[0], zb + h / 2, -q[1], 0.06, h / 2, 0.06, ang, trim); }
      }
    }
    if (r.features.includes('quoins') && !b._sec && !lowDetail) quoins(geo, r, fp, z0, top, trim);
    if (r.features.includes('front-overhang') && !b._sec) frontOverhang(geo, r, fp, top, roofCol, trim);
    if (r.sideGallery && !b._sec) sideGallery(geo, r, fp, zG, z0, top, roofCol, trim);
    // porches, awnings, carports and garages chosen in the building's yard options (yard.js)
    const ex = MB.yard && !b._sec ? MB.yard.extras(b) : null;
    porchCovers.set(b, ex ? ex.covers : null);
    if (ex) {
      // a porch floor in the trim colour, unless the trim is dark: then painted porch grey
      const dark = trim[0] * 0.3 + trim[1] * 0.59 + trim[2] * 0.11 < 0.06; // (linear colour: about a quarter grey)
      // (a New York row house's stoop is the house's own stone)
      const tone = { trim, roof: roofCol, wall: wallCol, deck: type.areaway ? shadeRgb(wallCol, 0.92) : dark ? col(0x8e8a82) : shadeRgb(trim, 0.78) };
      for (const o of ex.boxes) {
        const g0 = o.ground ? meshGroundAt(o.x, o.y) + 0.07 : z0;
        if (o.footing) {
          // built up from the ground (a porch deck): down past the lowest ground under it
          const cs = Math.cos(o.ang), sn = Math.sin(o.ang);
          let low = Infinity;
          for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) low = Math.min(low, meshGroundAt(o.x + cs * o.hx * sx - sn * o.hy * sy, o.y + sn * o.hx * sx + cs * o.hy * sy));
          // a fascia board round the deck's edge; below it, where the ground falls away, a low deck
          // has a dark lattice skirt set back a little, and a high one stands open on 6x6 posts
          // (round its edge, no more than 2.2 m apart) down to the ground: never a solid painted block
          const zb = low - 0.15, zt = z0 + o.z1, k = tone[o.color] || col(hex(o.color)), zf = Math.max(zb, zt - 0.28);
          if (zt > zf) geo.box(o.x, (zf + zt) / 2, -o.y, o.hx, (zt - zf) / 2, o.hy, -o.ang, k);
          if (zf - zb > 0.9) {
            const nx = Math.max(1, Math.ceil((o.hx * 2) / 2.2)), ny = Math.max(1, Math.ceil((o.hy * 2) / 2.2)), ph = 0.07;
            const post = (u, v) => {
              const px = o.x + cs * u - sn * v, py = o.y + sn * u + cs * v, gz = meshGroundAt(px, py) - 0.1;
              if (zf > gz) geo.box(px, (gz + zf) / 2, -py, ph, (zf - gz) / 2, ph, -o.ang, k);
            };
            for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) post(-o.hx + ph + ((o.hx - ph) * 2 * i) / nx, s * (o.hy - ph));
            for (let j = 1; j < ny; j++) for (const s of [-1, 1]) post(s * (o.hx - ph), -o.hy + ph + ((o.hy - ph) * 2 * j) / ny);
          } else if (zf > zb) geo.box(o.x, (zb + zf) / 2, -o.y, o.hx - 0.04, (zf - zb) / 2, o.hy - 0.04, -o.ang, shadeRgb(k, 0.25));
          continue;
        }
        geo.box(o.x, g0 + (o.z0 + o.z1) / 2, -o.y, o.hx, (o.z1 - o.z0) / 2, o.hy, -o.ang, tone[o.color] || col(hex(o.color)));
      }
      if (!lowDetail) for (const st of ex.steps) stepsDown(geo, st.x, st.y, st.nx, st.ny, st.hw, z0 + st.z, st.open ? { tread: tone.deck, rail: trim } : null, type.areaway ? tone.deck : null, b);
      if (type.areaway && !lowDetail) areaways(geo, wins, b, ex, z0, zG, lift, trim);
      if (type.garageUnder) {
        // a garage under the house (yard.js Y.garageUnder): a sectional door in the raised ground
        // floor's wall, from the apron up into the floor above it
        const g = MB.yard.garageUnder(b, fp);
        if (g) {
          const p = fp[g.i], q = fp[(g.i + 1) % fp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, sm = (g.s0 + g.s1) / 2, h = 2.15;
          const paint = col(['#e9e6df', '#e9e6df', '#6b5240', '#8a8f94'][(b.seed >>> 0) % 4]);
          wins.push({ x: p[0] + tx * sm + ty * 0.06, y: p[1] + ty * sm - tx * 0.06, z: zG + 0.03 + h / 2, w: g.s1 - g.s0, h, nx: ty, ny: -tx, k: paint, frame: trim, solid: true, role: 2.6 });
        }
      }
      for (const rf of ex.roofs) {
        // a porch roof: shingled on top, a painted ceiling under it, a fascia round its edges
        const T = 0.13, [p0, p1, p2, p3] = rf.pts, zs = [rf.hi, rf.hi, rf.lo, rf.lo];
        const up = [p0, p1, p2, p3].map((p, i) => w3(p[0], p[1], z0 + zs[i] + T)), dn = [p0, p1, p2, p3].map((p, i) => w3(p[0], p[1], z0 + zs[i]));
        geo.quad(up[0], up[3], up[2], up[1], roofCol);
        geo.quad(up[0], up[1], up[2], up[3], roofCol);
        geo.quad(dn[0], dn[1], dn[2], dn[3], shadeRgb(trim, 0.92));
        geo.quad(dn[0], dn[3], dn[2], dn[1], shadeRgb(trim, 0.92));
        for (const [i, j] of [[1, 2], [2, 3], [3, 0]]) {
          geo.quad(dn[i], dn[j], up[j], up[i], trim);
          geo.quad(dn[i], up[i], up[j], dn[j], trim);
        }
        // an Eastlake porch (type.porchFrieze, New Orleans): a spindle frieze hung under the front
        // edge between the posts, a rail top and bottom and turned spindles close between, sawn
        // brackets down onto the posts at its ends
        if (type.porchFrieze && !b._sec) {
          const a = p2, c = p3, l = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (l > 1.5) {
            const tx = (c[0] - a[0]) / l, ty = (c[1] - a[1]) / l, ang = Math.atan2(-ty, tx), zt = z0 + rf.lo - 0.04, zb = zt - 0.42;
            const back = [p1[0] - p2[0], p1[1] - p2[1]], bl = Math.hypot(back[0], back[1]) || 1, ix = (back[0] / bl) * 0.12, iy = (back[1] / bl) * 0.12;
            const at = (u) => [a[0] + tx * u + ix, a[1] + ty * u + iy];
            const m = at(l / 2);
            geo.box(m[0], zt - 0.03, -m[1], l / 2 - 0.15, 0.035, 0.04, ang, trim);
            geo.box(m[0], zb, -m[1], l / 2 - 0.15, 0.03, 0.035, ang, trim);
            const n = lowDetail ? 0 : Math.floor((l - 0.4) / 0.14);
            for (let i = 1; i < n; i++) {
              const q = at(0.2 + ((l - 0.4) * i) / n);
              geo.box(q[0], (zt + zb) / 2 - 0.015, -q[1], 0.018, (zt - zb) / 2 - 0.035, 0.018, ang, trim);
            }
            for (const [u, s] of [[0.2, 1], [l - 0.2, -1]]) {
              const q0 = at(u), q1 = at(u + s * 0.45);
              beam(geo, [q0[0], q0[1], zb - 0.5], [q1[0], q1[1], zb - 0.02], 0.07, 0.05, trim); // a bracket
            }
            V3.friezes = (V3.friezes || 0) + 1; // (a running count, for tests)
          }
        }
      }
      for (const o of ex.awnings) {
        const k = col(hex(o.color)), dark = shadeRgb(k, 0.72), ox = o.nx * o.depth, oy = o.ny * o.depth;
        const A = w3(o.a[0], o.a[1], z0 + o.top), Bq = w3(o.b[0], o.b[1], z0 + o.top), C = w3(o.b[0] + ox, o.b[1] + oy, z0 + o.low), Dq = w3(o.a[0] + ox, o.a[1] + oy, z0 + o.low);
        const C2 = w3(o.b[0] + ox, o.b[1] + oy, z0 + o.low - 0.22), D2 = w3(o.a[0] + ox, o.a[1] + oy, z0 + o.low - 0.22);
        geo.quad(A, Bq, C, Dq, k);
        geo.quad(Dq, C, C2, D2, dark); // the valance along the front edge
        geo.tri(A, Dq, w3(o.a[0], o.a[1], z0 + o.low), dark);
        geo.tri(Bq, C, w3(o.b[0], o.b[1], z0 + o.low), dark);
      }
      for (const o of ex.doors) wins.push({ x: o.x, y: o.y, z: (o.ground ? meshGroundAt(o.x, o.y) + 0.07 : z0) + o.z, w: o.w, h: o.h, nx: o.nx, ny: o.ny, k: shadeRgb(trim, 0.6), frame: trim, solid: true, role: 2.6 });
    }
    // windows and doors. A designed building follows its per-side rules; every other building is
    // composed by facadeKind / wallColumns above: a front with the door in its middle, quieter
    // sides, blank party walls, and a rhythm that suits what the building is.
    const spec = WINDOWS[r.windowStyle] || WINDOWS['double-hung-1over1'];
    const glass = col(r.windowStyle === 'curtain-wall' ? 0x5d7f95 : 0x26323e);
    const kind = rules ? null : fk, seed = (B_hash(b.seed | 0) % 9973) + 1;
    const frontI = rules ? -1 : frontWallOf(fp, r.frontDir);
    // the yard's own choices (yard.js): a door moved by hand, sides with their windows taken off
    const spot = !rules && MB.yard ? MB.yard.door(b, fp) : null, doorI = spot ? spot.i : frontI;
    // (Y.ccw's copy of the outline, wall for wall the same as fp, so the doors are worked out once)
    const extraDoors = !rules && !b._sec && MB.yard && MB.yard.extraDoors ? MB.yard.extraDoors(b, MB.yard.ccw(r.footprint)) : [];
    const blank = !rules && MB.yard && b.yard && b.yard.blank && b.yard.blank.length ? MB.yard.sides(fp, r.frontDir).map((sd) => b.yard.blank.includes(sd)) : null;
    const party = !!(type.setbacks && type.setbacks.side === 0), shopfront = !!(type.setbacks && type.setbacks.front === 0);
    const doorK = shadeRgb(trim, 0.45);
    // What is behind the glass (see windowDetail): 1 shop, 2 office, 3 warehouse, 4 classroom, 5 church,
    // 6 fast food, 7 restaurant with a bar, 8 a home, 9 shelves only, 10 coffee and donuts, 11 diner,
    // 12 pizzeria, 13 antiques, 14 boutique, 15 marine supply, 16 realtor, 17 a bank's banking hall,
    // 0 unknown (judged by the window's size). The fraction is the same for every window
    // of one building, so a whole shop is one trade and a whole office one layout.
    const chr = B.character(type), homes = (type.fills || []).some((f) => f.use === 'residential'), bfrac = (seed % 97) / 971;
    const dining = chr === 'restaurant' ? restaurantKind(seed, r.biome) : 7;
    // a shop's trade -> what is behind its ground-floor glass (a single shop, and each shop in a row)
    const TRADE_USE = { antique: 13, boutique: 14, marine: 15, realtor: 16, gifts: 14, gallery: 14, outfitter: 14, chandlery: 15, books: 13, general: 9, icecream: 10, seafood: 11 };
    const tradeUse = TRADE_USE[r.trade] || 1;
    // A Japanese pack's rooms (windowDetail's Japanese trades): 18 konbini, 19 ramen counter, 20 izakaya
    // or snack bar, 21 shokudo or soba house, 22 a counter shop (rice crackers, tofu, rice, sweets),
    // 23 sake and liquor, 24 greengrocer, 25 takeout counter, 26 pachinko, 27 karaoke, 28 a Japanese
    // office (desk islands); 0 leaves the room to the ordinary choice.
    const jpPack = B.leftHandPack(B.biome(r.biome));
    const JP_TRADE = { ramen: 19, izakaya: 20, bar: 20, soba: 21, restaurant: 21, sembei: 22, tofu: 22, rice: 22, sweets: 22, sake: 23, liquor: 23, greengrocer: 24, takeout: 25, pachinko: 26, karaoke: 27 };
    const zakkyo = /^tke-(zakkyo|pencil|tall-pencil)$/.test(type.id || '');
    const jpRoom = (h, trade) => {
      const ground = h < fh * 0.95;
      if (type.id === 'jp-konbini') return ground ? 18 : 28;
      if (chr === 'office') return 28;
      // a mixed-use tower of bars: every floor up its own tenant (a snack bar, karaoke, a small office)
      if (zakkyo && !ground) return [20, 27, 20, 28, 27, 20][Math.floor(B_hash((seed | 0) + Math.floor(h / fh) * 131) % 6)];
      if (chr === 'restaurant') {
        if (trade && JP_TRADE[trade]) return ground || trade === 'izakaya' ? JP_TRADE[trade] : 0;
        if (/famires|drive-in|diner|foreign-cafe|tile-cafe/.test(type.id || '')) return 0; // (the American-style places keep their own)
        return ground ? 21 : 0;
      }
      if ((chr === 'shop' || chr === 'shack') && trade && JP_TRADE[trade]) return ground || trade === 'pachinko' || trade === 'karaoke' ? JP_TRADE[trade] : 0;
      return 0;
    };
    // Everywhere else (windowDetail's American rooms): 30 salon, 31 nails, 32 cleaners, 33 liquor, 34 phones,
    // 35 books, 36 takeout, 37 tax office, 38 cards and party, 39 mattresses, 40 gallery, 41 fish market,
    // 42 ice cream, 43 bar, 44 taqueria, 45 banquet hall, 46 oyster or seafood bar, 47 casino, 48 theatre
    // lobby, 49 hotel lobby, 50 cafe; 12 pizzeria, 11 diner, 7 dining room, 5 chapel, 19 noodle counter.
    const US_TRADE = { salon: 30, nails: 31, cleaners: 32, liquor: 33, phones: 34, books: 35, takeout: 36, tax: 37, cards: 38, mattress: 39, gallery: 40, icecream: 42, pizza: 12 };
    const tid = type.id || '';
    const usRoom = (h, trade) => {
      const ground = h < fh * 0.95;
      if (trade === 'seafood') return ground ? (chr === 'shack' ? 46 : 41) : 0;
      if (trade && US_TRADE[trade]) return ground ? US_TRADE[trade] : 0;
      if (chr === 'restaurant' || chr === 'shack') {
        if (!ground) return 0;
        if (/saloon|tavern|creole-bar|corner-bar|sports-bar|brewpub|cantina/.test(tid)) return 43;
        if (/taco|taqueria/.test(tid)) return 44;
        if (/banquet/.test(tid)) return 45;
        if (/seafood/.test(tid)) return 46;
        if (/coffee-shop|diner|jhv-cafe|town-cafe/.test(tid)) return 11;
        if (/cafe/.test(tid)) return 50;
        if (/saimin/.test(tid)) return 19;
        if (/plate-lunch|barbecue/.test(tid)) return 36;
        if (/custard|snowball|ice-cream/.test(tid)) return 42;
        if (/family-restaurant|mission-restaurant|rowhouse-restaurant|market-hall-restaurant/.test(tid)) return 7;
        return 0;
      }
      if (chr === 'hall') {
        if (/casino/.test(tid)) return ground ? 47 : 0;
        if (/chapel/.test(tid)) return 5;
        if (/museum/.test(tid)) return 40;
        if (/movie|theat|opera|convention/.test(tid)) return ground ? 48 : 0;
        return 0;
      }
      if (chr === 'hotel' && ground) return /casino|resort-tower/.test(tid) ? 47 : 49;
      return 0;
    };
    const roomUse = (h) => {
      const ground = h < fh * 0.95;
      if (jpPack) { const j = jpRoom(h, r.trade); if (j) return j + bfrac; }
      else { const u = usRoom(h, r.trade); if (u) return u + bfrac; }
      const u = chr === 'fishhouse' ? (ground ? 3 : 8) : r.trade && (chr === 'shop' || chr === 'shack') ? (ground ? tradeUse : 8) : chr === 'inn' ? (ground ? 7 : 8) : chr === 'bankhall' ? (ground ? 17 : 2) :
        chr === 'fastfood' ? (ground ? 6 : 8) : chr === 'donut' ? (ground ? 10 : 8) : chr === 'restaurant' ? (ground ? dining : 8) : chr === 'convenience' || chr === 'pharmacy' || chr === 'bigbox' ? (ground ? 9 : 8) : chr === 'bank' ? 2 :
        chr === 'shop' || chr === 'strip' || chr === 'gas' ? (ground ? 1 : 8) : chr === 'office' || chr === 'hall' || chr === 'police' || chr === 'hospital' ? 2 : chr === 'warehouse' ? 3 : chr === 'firehouse' ? (ground ? 3 : 8) : chr === 'school' ? 4 : chr === 'church' ? 5 : homes ? 8 : 0;
      return u + bfrac;
    };
    // In a house the rooms upstairs are bedrooms, not living rooms: its upper windows say so.
    const house = (type.fills || []).some((f) => f.use === 'residential') && !/apartment/.test(type.id || '') && r.floors <= 4;
    // a traditional Japanese house (its windows lattice or shoji): a sliding lattice door, and a
    // little tiled canopy (hisashi) over the door and each ground-floor window
    const jpTradF = !rules && house && (r.windowStyle === 'jp-lattice' || r.windowStyle === 'jp-shoji');
    // An old-fashioned business (in Northeast Colonial, or one with sash windows upstairs) has painted wood
    // doors, and often a transom of small lights over its big shop windows; the rest are plate
    // glass in aluminium. Either way its door is a pair of glass doors.
    const oldShop = r.biome === 'northeast-colonial' || (!!PANES[r.windowStyle] && r.windowStyle !== 'sliding-sash' && r.windowStyle !== 'jalousie');
    const chain = ['fastfood', 'donut', 'gas', 'convenience', 'pharmacy', 'bigbox', 'bank'].includes(chr); // chains keep plain plate glass
    const shopRng = B.rng(seed, 'shopfront'), transom = oldShop && !chain && shopRng() < (r.biome === 'northeast-colonial' ? 0.5 : 0.3);
    const shopDoorK = oldShop ? col(SHOP_DOOR_PAINT[Math.floor(shopRng() * SHOP_DOOR_PAINT.length)]) : col(0x8b8e94);
    // a row of shops (r.shops): each shop's ground-floor glass carries its own trade (TRADE_USE above)
    let useOver = null;
    // a cast-iron front's paint: mostly the cream and stone it was cast to look like
    const castFront = !rules && !!type.castIron, castK = castFront ? col(B.pick(B.rng(b.seed, 'cast-iron'), [{ v: 0xe6dfcc, w: 3 }, { v: 0xd2cdc2, w: 2 }, { v: 0xd8cab0, w: 2 }, { v: 0x4e5a4c, w: 1 }, { v: 0x3a3c40, w: 1 }])) : null;
    const panesFor = (sp, style) => (sp === WINDOWS.storefront ? (transom ? [0, 0, 1] : null) : PANES[style] || null);
    const specAll = spec; // (a podium has its own windows: part.style)
    for (const part of body) {
      const spec = part.style ? WINDOWS[part.style] || specAll : specAll, wstyle = part.style || r.windowStyle;
      const poly = part.poly, lower = part === body[0];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], bb = poly[(i + 1) % poly.length], len = Math.hypot(bb[0] - a[0], bb[1] - a[1]);
        if (len < (rules ? WALL_MIN_DESIGNED : WALL_MIN)) continue; // (a designed curve is facets of a metre or two, each with its own window)
        const tx = (bb[0] - a[0]) / len, ty = (bb[1] - a[1]) / len, nx = ty, ny = -tx; // outward for a CCW outline
        const at = (d, z, w, h, k, frame, solid, role, pn) => wins.push({ x: a[0] + tx * d, y: a[1] + ty * d, z, w, h, nx, ny, k, frame: frame || trim, role, solid: solid || k === doorK, up: house && z - z0 + (b._lift || 0) > fh * 0.95, use: useOver != null ? useOver : roomUse(z - z0 + (b._lift || 0)), pn });
        const rule = rules && lower ? rules[i] : null;
        // a little tiled canopy over an opening at d, w wide, its eave z up: a slab of the roof's
        // colour 0.6 m out on two dark brackets
        const hisashi = (d, w, z) => {
          if (lowDetail || b._sec) return;
          const ang = Math.atan2(-ty, tx), c = [a[0] + tx * d + nx * 0.3, a[1] + ty * d + ny * 0.3];
          geo.box(c[0], z, -c[1], w / 2, 0.045, 0.31, ang, roofCol);
          geo.box(c[0] + nx * 0.3, z - 0.02, -(c[1] + ny * 0.3), w / 2 + 0.02, 0.05, 0.025, ang, shadeRgb(roofCol, 0.8));
          for (const sd of [-1, 1]) { const q = [a[0] + tx * (d + sd * (w / 2 - 0.08)) + nx * 0.15, a[1] + ty * (d + sd * (w / 2 - 0.08)) + ny * 0.15]; geo.box(q[0], z - 0.12, -q[1], 0.03, 0.09, 0.15, ang, trim); }
        };
        // a door of one of the kinds in B.DOORS: glass ones are panes, the rest are painted by kind
        const door = (d, z, w, h, kindId, own) => {
          const dt = B.doorType(kindId), glassy = dt.role < 2;
          const k = own ? col(hex(own)) : dt.color ? col(hex(dt.color)) : doorK;
          at(d, z, w, h, glassy ? col(0x26323e) : k, glassy ? (own ? k : trim) : dt.car ? shadeRgb(k, 0.8) : null, !glassy, dt.role);
        };
        if (rule && rule.openings) {
          // this side's doors and windows were placed by hand
          const og = rule.windowStyle === 'curtain-wall' ? col(0x5d7f95) : col(0x26323e);
          for (const o of rule.openings) {
            const ow = Math.min(o.w, len - 0.2), ox = U.clamp(o.x, ow / 2 + 0.1, len - ow / 2 - 0.1);
            if (ow <= 0.2 || o.h <= 0.2) continue;
            if (o.kind === 'door') door(ox, part.base + o.z, ow, o.h, o.door, o.color);
            else at(ox, part.base + o.z, ow, o.h, og);
          }
          continue;
        }
        if (rules) {
          const sideSpec = rule && rule.windowStyle ? WINDOWS[rule.windowStyle] || spec : spec;
          const sideGlass = rule && rule.windowStyle ? col(rule.windowStyle === 'curtain-wall' ? 0x5d7f95 : 0x26323e) : glass;
          const bays = Math.max(1, Math.floor(len / ((rule && rule.spacing) || sideSpec[2]))), gap = len / bays;
          let doorBay = -1, doorW = 0, doorAt = 0;
          if (rule && rule.door != null) {
            // a designed side puts its door where the rule says
            doorBay = U.clamp(Math.floor(rule.door * bays), 0, bays - 1);
            const dd = gap * (doorBay + 0.5), dx = a[0] + tx * dd, dy = a[1] + ty * dd;
            const dt = rule.doorType ? B.doorType(rule.doorType) : null;
            doorW = dt ? Math.min(dt.w, len - 0.4) : len > 14 ? 1.7 : 1.1;
            doorAt = dd;
            if (dt) door(dd, part.base + Math.min(dt.h, fh - 0.2) / 2, doorW, Math.min(dt.h, fh - 0.2), rule.doorType);
            else at(dd, part.base + 1.15, doorW, 2.3, doorK, null, true, 2.2);
            if (r.features.includes('portico')) portico(geo, dx, dy, tx, ty, nx, ny, len, fh, part.floors, part.base, Math.atan2(-ty, tx), trim, r.features.includes('pediment'));
          }
          if (rule && !rule.windows) continue;
          for (let f = 0; f < part.floors; f++) {
            const wh = Math.min(sideSpec[1], fh - 0.5), ww = Math.min(sideSpec[0], gap - 0.35);
            if (ww < 0.4) continue;
            const zc = part.base + f * fh + (sideSpec === WINDOWS.storefront ? wh / 2 + 0.35 : sideSpec === WINDOWS['french-door'] ? wh / 2 + 0.04 : fh * 0.55);
            for (let k = 0; k < bays; k++) {
              if (f === 0 && lower && doorBay >= 0 && (k === doorBay || Math.abs(gap * (k + 0.5) - doorAt) < (doorW + ww) / 2 + 0.25)) continue; // a wide door takes its neighbours' place
              at(gap * (k + 0.5), zc, ww, wh, sideGlass, null, false, undefined, panesFor(sideSpec, (rule && rule.windowStyle) || wstyle));
            }
          }
          continue;
        }
        // ---- a generated building ----
        const dot = r.frontDir ? nx * r.frontDir[0] + ny * r.frontDir[1] : 0;
        const isFront = lower && i === frontI, role = isFront || dot > 0.6 ? 'front' : dot < -0.6 ? 'rear' : 'side';
        const hasDoor = lower && i === doorI;
        let doorD = hasDoor && spot ? spot.d : len / 2;
        const centred = Math.abs(doorD - len / 2) < 0.3;
        // a courtyard house's carriageway (buildings.js r.carriageway): tall plank gates at one end of
        // the front, the door moved along clear of them
        let gate = null;
        if (isFront && r.carriageway) {
          const gd = (r.carriageway.at[0] - a[0]) * tx + (r.carriageway.at[1] - a[1]) * ty, gw = r.carriageway.w;
          if (gd > gw / 2 - 0.1 && gd < len - gw / 2 + 0.1 && Math.abs((r.carriageway.at[0] - a[0]) * nx + (r.carriageway.at[1] - a[1]) * ny) < 0.6) gate = [gd, gw];
          if (gate && hasDoor && Math.abs(doorD - gd) < gw / 2 + 0.85) doorD = gd < len / 2 ? Math.min(len - 0.7, gd + gw / 2 + 0.85) : Math.max(0.7, gd - gw / 2 - 0.85);
        }
        const plan = wallColumns({ len, role, kind, spacing: spec[2], door: hasDoor && centred, party, seed, wall: i });
        const H = part.floors * fh;
        // A row of shops along the front (Northeast Colonial's): between pilasters, each shop is glass from a
        // low stall riser to its name board, wall to wall, a glass door at one end, a transom of
        // small lights across the top. What is behind each one's glass is its own trade.
        const shopRow = isFront && r.shops && r.shops.length ? shopBays(r.shops, len) : null;
        if (shopRow) {
          const top = Math.min(fh - 0.6, 3.0), dh = Math.min(2.3, top - 0.05);
          for (const [k, u] of shopRow.entries()) {
            useOver = ((jpPack ? (JP_TRADE[u.trade] ? jpRoom(0, u.trade) : 0) : usRoom(0, u.trade)) || TRADE_USE[u.trade] || 1) + ((seed + k * 37) % 97) / 971;
            at(u.dc, part.base + dh / 2, u.dw, dh, col(0x26323e), col(SHOP_DOOR_PAINT[(seed + k * 3) % SHOP_DOOR_PAINT.length]), false, 1.5);
            const gw = u.g1 - u.g0;
            if (gw > 0.8) at((u.g0 + u.g1) / 2, part.base + (0.5 + top) / 2, gw, top - 0.5, glass, null, false, undefined, [Math.max(1, Math.round(gw / 1.25)), 0, 1]);
          }
          useOver = null;
        }
        // the door, and whatever else stands at ground level on the front
        const keepOut = []; // [centre, half width] of ground-floor openings that windows give way to
        if (gate) {
          const gh = Math.min(3.6, fh - 0.35);
          at(gate[0], part.base + gh / 2, gate[1], gh, col(0x5b4330), shadeRgb(trim, 0.9), true, 2.4);
          wins[wins.length - 1].gate = true; // (down to the ground, no steps: liftedDoors)
          keepOut.push([gate[0], gate[1] / 2 + 0.45]);
        }
        if (isFront && type.carportUnder && !b._sec && MB.yard && MB.yard.carportUnder) {
          // a skinny house's car bay (yard.js Y.carportUnder): no ground-floor window in it
          const cb = MB.yard.carportUnder(b, fp);
          if (cb && cb.i === i) keepOut.push([(cb.s0 + cb.s1) / 2, cb.w / 2 + 0.3]);
        }
        if (hasDoor && !shopRow) {
          const big = kind !== 'house' && len > 14, trade = TRADE_DOORS.includes(chr) && len >= 4;
          const dw = trade ? 1.8 : kind === 'hall' ? 1.9 : big ? 1.8 : 1.1, dh = trade ? Math.min(2.4, fh - 0.4) : kind === 'hall' ? Math.min(3.2, fh - 0.6) : big ? 2.4 : 2.1;
          if (trade) at(doorD, part.base + dh / 2, dw, dh, col(0x26323e), shopDoorK, false, 1.75);
          else if (jpTradF) {
            // a sliding entry door of two leaves, a grid of small lights in dark wood, under a canopy
            at(doorD, part.base + 1.0, 1.6, 2.0, glass, trim, false, 1.5, [4, 3, 0]);
            hisashi(doorD, 2.2, part.base + 2.3);
          } else if (!rules && house && wstyle === 'sliding-sash' && B.leftHandPack(B.biome(r.biome))) {
            // a modern Japanese house's genkan door (openings.js genkan): aluminium, most a hinged
            // door with a tall frosted light down its hinge side and a long pull, some a pair of
            // sliding leaves; a dark bronze, wood-grain brown, champagne or black finish
            const gr = B.rng(b.seed, 'genkan'), slide = gr() < 0.3;
            const gk = col(B.pick(gr, [{ v: 0x4a3c30, w: 3 }, { v: 0x6b4a30, w: 2 }, { v: 0xb9ac92, w: 2 }, { v: 0x2a2a2c, w: 2 }, { v: 0x8a8d90, w: 1 }]));
            const gw = slide ? 1.65 : 0.92, gh = Math.min(2.25, fh - 0.4);
            at(doorD, part.base + gh / 2, gw, gh, gk, shadeRgb(gk, 0.85), true, 2.0, [0, 0, slide ? 6 : 5]);
          } else at(doorD, part.base + dh / 2, dw, dh, doorK);
          keepOut.push([doorD, (jpTradF ? 0.8 : dw / 2) + 0.45]);
          const bays = r.features.includes('engine-bays'), cars = r.features.includes('car-bays');
          if (cars) {
            // a streetcar barn (type.carBarn): a door for each track, 5.4 m apart, all across its front
            plan.gates = [];
            const n = Math.max(1, Math.floor((len - 1.6) / 5.4));
            for (let j = 0; j < n; j++) plan.gates.push((j - (n - 1) / 2) * 5.4);
          } else if (bays) {
            // a fire station: engine doors either side of the way in (one beside it where the front is narrow)
            plan.gates = [];
            if (len >= 11.5) {
              const per = len >= 21 ? 2 : 1;
              for (let j = 0; j < per; j++) plan.gates.push(-(3.3 + j * 4.3), 3.3 + j * 4.3);
            } else if (len >= 7.6) plan.gates.push(len / 2 - 2.4 > 3.1 ? 3.1 : len / 2 - 2.4);
          }
          for (const o of plan.gates) {
            // loading and engine-house doors: tall, wide and plain
            const gh = Math.min(fh - (cars ? 1.6 : 0.7), cars ? 4.9 : bays ? 4.3 : 4), gw = cars ? 3.9 : bays ? 3.6 : Math.min(3.6, len * 0.2);
            if (cars) {
              // a tall door under a round arch (stepped in), dark green
              const dk = col(0x2f4a3a), fk = col(0x24382c);
              at(len / 2 + o, part.base + gh / 2, gw, gh, dk, fk, true, 2.4);
              at(len / 2 + o, part.base + gh + 0.3, gw * 0.84, 0.6, dk, null, true, 2.4);
              at(len / 2 + o, part.base + gh + 0.75, gw * 0.55, 0.3, dk, null, true, 2.4);
              V3.carBays = (V3.carBays || 0) + 1;
            } else if (bays) at(len / 2 + o, part.base + gh / 2, gw, gh, col(0xa8302a), col(0x8a2620), true, 2.6);
            else at(len / 2 + o, part.base + gh / 2, gw, gh, col(0xb4b8bc), col(0x8f9498), true, 2.8);
            keepOut.push([len / 2 + o, gw / 2 + 0.4]);
          }
        }
        // a house's back door, and on some a side door (yard.js extraDoors); windows give way
        if (lower) for (const xd of extraDoors) {
          if (xd.i !== i || xd.d > len - 0.5) continue;
          const dh = Math.min(2.05, fh - 0.4);
          if (xd.glass) at(xd.d, part.base + dh / 2, 0.92, dh, glass, trim, false, 1.5);
          else at(xd.d, part.base + dh / 2, 0.92, dh, doorK, null, true, 2.2);
          keepOut.push([xd.d, 0.46 + 0.45]);
        }
        if (!plan.cols.length || (blank && lower && blank[i])) continue;
        if (kind === 'hall') {
          // one row of tall windows the height of the hall; over the door, one high up
          const wh = Math.min(H * 0.5, 5), ww = Math.min(spec[0] * 1.15, plan.pitch - 0.4);
          for (const d of plan.cols) {
            const over = isFront && Math.abs(d - len / 2) < 1.6;
            if (over && H < 6.5) continue;
            at(d, part.base + (over ? H - 1.5 : H * 0.52), over ? 1.4 : ww, over ? 1.4 : wh, glass);
          }
          continue;
        }
        for (let f = 0; f < part.floors; f++) {
          const ground = f === 0 && lower;
          if (ground && shopRow) continue; // the shops' fronts, above
          let sp = spec, zc = part.base + f * fh + fh * 0.55;
          if (kind === 'industrial') {
            // a high band of glazing under the eaves of each tall storey
            const wh = Math.min(spec[1], 1.5, fh * 0.3), ww = Math.min(spec[0], plan.pitch - 0.5);
            for (const d of plan.cols) {
              if (ground && fh - wh - 0.7 < 4 && keepOut.some((q) => Math.abs(d - q[0]) < q[1] + ww / 2)) continue;
              at(d, part.base + (f + 1) * fh - wh / 2 - 0.7, ww, wh, glass);
            }
            continue;
          }
          if (ground && (kind === 'shop' || (((shopfront && spec !== WINDOWS['french-door']) || TRADE_FRONTS.includes(chr)) && role === 'front') || (kind === 'band' && role === 'front' && part.floors >= 6))) sp = WINDOWS.storefront;
          else if (kind === 'shop') continue; // a shop's upper wall is its sign band
          // a cast-iron front (type.castIron) is nearly all glass: tall wide sash between its columns
          const cf = castFront && role === 'front' && sp !== WINDOWS.storefront;
          const wh = cf ? fh - 1.2 : Math.min(sp[1], fh - 0.5), ww = cf ? Math.max(Math.min(sp[0], plan.pitch - 0.35), Math.min(plan.pitch - 0.7, 2.4)) : Math.min(sp[0], plan.pitch - 0.35);
          if (ww < 0.4) continue;
          if (cf) zc = part.base + f * fh + 0.55 + wh / 2;
          else if (sp === WINDOWS.storefront) zc = part.base + f * fh + wh / 2 + 0.35;
          else if (sp === WINDOWS['french-door']) zc = part.base + f * fh + wh / 2 + 0.04; // French doors stand on the floor
          else if (B.BOATS.includes(chr) && f === 0) zc = part.base + Math.min(fh * 0.55, 1.0 + wh / 2); // a shed's windows at eye height, not up under its tall eaves
          const pn = panesFor(sp, wstyle);
          for (const d of plan.cols) {
            if (ground && keepOut.some((q) => Math.abs(d - q[0]) < q[1] + ww / 2)) continue;
            at(d, zc, ww, wh, glass, null, false, undefined, pn && pn[2] === 1 ? [ww > 2.2 ? 2 : 1, 0, 1] : pn);
            if (ground && jpTradF) hisashi(d, ww + 0.4, zc + wh / 2 + 0.2);
          }
        }
        if (castFront && role === 'front' && !lowDetail && plan.cols.length) {
          // the cast-iron front itself: a column between each bay, the full height of the wall, and an
          // entablature across at every floor
          const ang = Math.atan2(-ty, tx), ox = nx * 0.12, oy = ny * 0.12, pitch = plan.pitch;
          const stops = [plan.cols[0] - pitch / 2];
          for (let k = 0; k < plan.cols.length; k++) stops.push(k + 1 < plan.cols.length ? (plan.cols[k] + plan.cols[k + 1]) / 2 : plan.cols[k] + pitch / 2);
          for (const d0 of stops) {
            const d = U.clamp(d0, 0.25, len - 0.25);
            geo.box(a[0] + tx * d + ox, part.base + H / 2, -(a[1] + ty * d + oy), 0.22, H / 2, 0.12, ang, castK);
            geo.box(a[0] + tx * d + ox * 1.4, part.base + 0.3, -(a[1] + ty * d + oy * 1.4), 0.3, 0.3, 0.16, ang, shadeRgb(castK, 0.85)); // its plinth
            const zs = [];
            for (let f = 1; f <= part.floors; f++) zs.push(part.base + f * fh - (f === part.floors ? 0.2 : 0.3) - (f === 1 ? 0.3 : 0.2));
            cityRec({ k: 'pilaster', x: a[0] + tx * d + ox, y: a[1] + ty * d + oy, z0: part.base + 0.6, zs, t: [tx, ty], n: [nx, ny], w: 0.22, d: 0.12, col: castK });
          }
          for (let f = 1; f <= part.floors; f++) {
            const zf = part.base + f * fh - (f === part.floors ? 0.2 : 0.3);
            geo.box(a[0] + tx * len / 2 + ox, zf, -(a[1] + ty * len / 2 + oy), len / 2, f === 1 ? 0.3 : 0.2, 0.13, ang, shadeRgb(castK, 0.95));
          }
        }
      }
    }
    if (r.sections && !b._sec) hideCovered(wins, winStart, [{ poly: fp, z0, top, r }, ...r.sections.filter((s) => !s.detached && !s.structure).map((s) => ({ poly: ccw(s.footprint), z0: z0 + s.z, top: z0 + s.z + s.height, r: s }))]);
    const yd = !rules && !b._sec && MB.furniture && MB.furniture.yard ? MB.furniture.yard(b) : null;
    if (yd && (yd.docks.length || yd.bays.length || (yd.boatDoors && yd.boatDoors.length))) dockWall(wins, winStart, fp, r, yd, z0, fh, trim);
    if (yd && yd.backBays && yd.backBays.length) backDoors(wins, winStart, fp, r, yd, z0, fh, trim);
    const pd = !rules && !b._sec && MB.furniture && MB.furniture.pad ? MB.furniture.pad(b) : null;
    if (pd && pd.window) driveWindow(geo, wins, winStart, pd, z0, trim, col(pd.brand));
    if (!lowDetail && fk !== 'band' && !(B.character(type) === 'office' && r.floors > 6)) windowTrim(geo, wins, winStart, wc, r.wallMaterial, wallCol); // office towers and glass fronts have none
    if (!lowDetail && r.shutters) shutters(geo, wins, winStart, r, z0, fh);
    // (any building: a shop's level pad on a sloping street leaves its door above the sidewalk too)
    if (!lowDetail) liftedDoors(geo, b, wins, winStart, zG, z0, lift);
    if (!b._sec && r.features.includes('awnings')) frontAwning(geo, b, r, fp, wins, winStart, z0, fh);
    if (!b._sec) shitamachiFront(geo, b, r, fp, wins, winStart, z0, zG);
    // (after the windows and doors, so the units and their ducts keep clear of every opening)
    if (r.features.includes('wall-ac') && !b._sec && !lowDetail) wallAc(geo, b, r, fp, z0, fh, top, zG, wins, winStart);
    // an American front: A-frame signs and cafe tables out on the sidewalk; window AC units upstairs
    if (!b._sec && !lowDetail && !B.leftHandPack(B.biome(r.biome))) {
      usFront(geo, b, r, fp, wins, winStart, z0);
      windowAcs(geo, b, r, fp, wins, winStart, z0, fh);
    }
    if (!b._sec) {
      const ws = wins.slice(winStart).filter((w) => w.use != null);
      roomUses.set(b.id, [...new Set(ws.map((w) => Math.floor(w.use + 0.0005)))]);
      // (the widest pane of each kind, for tests that look in through it)
      const wide = {};
      for (const w of ws) { const k = Math.floor(w.use + 0.0005); if (!(w.solid && w.role >= 1.9) && (!wide[k] || w.w * w.h > wide[k].w * wide[k].h)) wide[k] = { x: w.x, y: w.y, z: w.z, w: w.w, h: w.h, nx: w.nx, ny: w.ny }; }
      roomPanes.set(b.id, wide);
    }
  }
  // A restaurant's or shop's fabric awning over the ground-floor front, in its colour: fixed to the
  // wall at up to 3.1 m (under the first floor's windows), but always above the top of every
  // ground-floor door and shop window on that wall, so it never cuts across one.
  function frontAwning(geo, b, r, fp, wins, from, z0, fh) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const p = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx;
    let top = 0, upper = Infinity;
    for (let i = from; i < wins.length; i++) {
      const w = wins[i];
      if (w.nx * nx + w.ny * ny < 0.9 || Math.abs((w.x - p[0]) * nx + (w.y - p[1]) * ny) > 0.6) continue;
      const u = (w.x - p[0]) * tx + (w.y - p[1]) * ty;
      if (u + w.w / 2 < 0.6 || u - w.w / 2 > len - 0.6) continue; // (outside the awning's span)
      const bot = w.z - w.h / 2 - z0, tp = w.z + w.h / 2 - z0;
      if (bot < 1.2) top = Math.max(top, tp);
      else upper = Math.min(upper, bot);
    }
    let za = Math.max(Math.min(fh - 0.35, 3.1), top + 0.12);
    if (za > upper - 0.1) za = Math.max(top + 0.12, upper - 0.1); // (squeezed between the door and the window over it)
    const zt = z0 + za, k = col(r.trade ? B.tradeSign(b, r.trade)[2] : B.brand(b)), d = 1.2;
    const P0 = [p[0] + tx * 0.6, p[1] + ty * 0.6], P1 = [q[0] - tx * 0.6, q[1] - ty * 0.6];
    shopAwning(geo, P0, P1, [P0[0] + nx * d, P0[1] + ny * d], [P1[0] + nx * d, P1[1] + ny * d], zt, zt - 0.7, 0.25, k, B.leftHandPack(B.biome(r.biome)) ? null : B.shopName(b, r.trade || 'eatery'));
    awningZ.set(r, za); // (the lanterns hang under it: shitamachiFront)
    awningFit.set(r, { za, top }); // (V3.awningOf: tests check it clears the openings)
  }
  const awningZ = new WeakMap(), awningFit = new WeakMap();
  V3.awningOf = (b) => (b && b.resolved && awningFit.get(b.resolved)) || null;
  // The foundation: a wall a little proud of the siding, from below the ground up to just above
  // the floor, in granite blocks or poured concrete (picked per house); on a slope it shows more
  // on the low side, as it should. Clapboard and shingle houses also get a water table, a trim
  // board along the bottom of the siding.
  const FOUND = { granite: ['stone', ['#8d8b86', '#7f7d78', '#96938c']], concrete: ['concrete', ['#9e9b94', '#a8a59d', '#8f8c86']] };
  function foundation(geo, b, r, fp, zG, z0, lift, trim, fh, wc, fk) {
    const rng = B.rng(b.seed || b.id, 'foundation'), r1 = rng(), r2 = rng();
    // a house: granite or poured concrete. Anything else stands on a plinth to suit its front: a
    // low one under shop windows, granite under brick blocks and halls, dark polished stone under
    // an office's glass, plain concrete under a warehouse.
    // (a house's foundation and water table stop at its floor, under the door sills: above the
    // floor they ran across the bottom of every door)
    if (r.piers && lift > 0) return piers(geo, b, r, fp, zG, z0, trim);
    const water = lift > 0 && !/brick|stone|stucco|adobe|concrete|glass|metal/.test(r.wallMaterial || '');
    let kind = lift > 0 && r1 < 0.6 ? 'granite' : 'concrete', zTop = lift > 0 ? (water ? z0 - 0.18 : z0) : z0 + 0.14, k;
    if (lift > 0) k = col(FOUND[kind][1][Math.floor(r2 * 3) % 3]);
    else {
      const glassy = wc === 'glass' || fk === 'band';
      kind = glassy || (wc === 'masonry' && fk !== 'industrial' && fk !== 'shop') || fk === 'hall' ? 'granite' : 'concrete';
      zTop = z0 + (fk === 'shop' ? 0.3 : fk === 'industrial' ? 0.5 : fk === 'hall' ? 0.6 : glassy ? 0.3 : fk ? 0.42 : 0.14);
      k = glassy ? col('#55575a') : col(FOUND[kind][1][Math.floor(r2 * 3) % 3]);
    }
    let row = FOUND[kind][0];
    // a skinny house over a car bay (type.carportUnder) stands on the ground: no band across the
    // bay's mouth for the car to climb, only the footing flush with the ground
    if (lift <= 0 && B.type(b.buildingType) && B.type(b.buildingType).carportUnder) zTop = z0 + 0.01;
    // a garden level (a type with an areaway) or a garage under the house: the house's own stone or
    // brick, a shade darker, not a foundation wall
    const ty = B.type(b.buildingType);
    if (lift >= 0.9 && ty && (ty.areaway || ty.garageUnder) && r.wallColor) {
      k = shadeRgb(col(r.wallColor), 0.86);
      row = r.wallMaterial || row;
    }
    if (lowDetail) {
      // far off: the same grey band, flush with the wall, no pattern, ledge or trim board
      walls(geo, fp, zG - 1.6, lift > 0 ? z0 : zTop, k);
      return;
    }
    const out = P.offset([{ polygon: fp }], lift > 0 ? 0.035 : 0.05);
    const ring = out.length && out[0].polygon.length >= 3 ? ccw(out[0].polygon) : fp;
    walls(geo, ring, zG - 1.6, zTop, k, { row: rowV(row), base: zG - 1.6, floors: 1, fh: zTop - zG + 1.6 });
    capRing(geo, ring, fp, zTop, shadeRgb(k, 1.05));
    if (water) {
      const wt = P.offset([{ polygon: fp }], 0.045);
      if (wt.length && wt[0].polygon.length >= 3) {
        const wr = ccw(wt[0].polygon);
        walls(geo, wr, z0 - 0.18, z0 + 0.005, trim);
        capRing(geo, wr, fp, z0 + 0.005, shadeRgb(trim, 1.04));
      }
    }
  }
  // What a wall is made of, as far as its trim goes: painted boards, masonry, or glass and metal panels
  const MASONRY_RE = /brick|stone|adobe|stucco|concrete|granite|terra|tile-cladding|alc-panel/, GLASSY_RE = /glass|metal/;
  const wallClass = (m) => (GLASSY_RE.test(m || '') ? 'glass' : MASONRY_RE.test(m || '') ? 'masonry' : 'siding');
  const STONE_TRIM = '#b9b3a7';
  // a flat band a little proud of the wall, all the way round, with a ledge on top and under it
  function band(geo, poly, za, zb, out, k) {
    const o = P.offset([{ polygon: poly }], out);
    if (!o.length || o[0].polygon.length < 3) return;
    const ring = ccw(o[0].polygon);
    walls(geo, ring, za, zb, k);
    capRing(geo, ring, poly, zb, shadeRgb(k, 1.04));
    capRing(geo, ring, poly, za, shadeRgb(k, 0.78));
  }
  // a board down each outside corner of a sided wall
  // A log building's corners: the logs of each wall run on past the corner, the two walls' logs
  // crossing a half-log apart (saddle-notched), the ends showing their lighter cut grain.
  function logCorners(geo, poly, za, zb, k) {
    if (zb - za < 0.5) return;
    const n = poly.length, lh = 0.3, end = shadeRgb(k, 1.25);
    for (let i = 0; i < n; i++) {
      const a = poly[(i + n - 1) % n], c = poly[i], d = poly[(i + 1) % n];
      const turn = (c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]);
      if (turn <= 0) continue;
      const la = Math.hypot(c[0] - a[0], c[1] - a[1]), ld = Math.hypot(d[0] - c[0], d[1] - c[1]);
      if (la < 1.5 || ld < 1.5 || turn / (la * ld) < 0.34) continue;
      const ux = (c[0] - a[0]) / la, uy = (c[1] - a[1]) / la, vx = (c[0] - d[0]) / ld, vy = (c[1] - d[1]) / ld;
      for (let z = za + lh / 2, j = 0; z < zb - lh * 0.4; z += lh / 2, j++) {
        const [dx, dy] = j % 2 ? [vx, vy] : [ux, uy];
        geo.box(c[0] + dx * 0.16, z, -(c[1] + dy * 0.16), 0.3, lh * 0.42, 0.15, Math.atan2(-dy, dx), k);
        geo.box(c[0] + dx * 0.465, z, -(c[1] + dy * 0.465), 0.01, lh * 0.38, 0.13, Math.atan2(-dy, dx), end); // the cut end
      }
    }
  }
  function cornerBoards(geo, poly, za, zb, k) {
    if (zb - za < 0.5) return;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = poly[(i + n - 1) % n], c = poly[i], d = poly[(i + 1) % n];
      const turn = (c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]);
      if (turn <= 0) continue; // an inside corner
      const la = Math.hypot(c[0] - a[0], c[1] - a[1]), ld = Math.hypot(d[0] - c[0], d[1] - c[1]);
      if (la < 0.6 || ld < 0.6) continue;
      if (turn / (la * ld) < 0.34) continue; // (hardly a corner: a joint along a curved wall)
      geo.box(c[0], (za + zb) / 2, -c[1], 0.075, (zb - za) / 2, 0.075, Math.atan2(-(c[1] - a[1]) / la, (c[0] - a[0]) / la), k);
    }
  }
  // A New York walk-up's iron fire escape on the front wall: a balcony at every floor above the
  // ground one, stairs zigzagging between them and a drop ladder hanging under the lowest. One on a
  // narrow front, two on a wide one. Far off (lowDetail) just the balconies.
  const IRON = [[0x1f2124, 5], [0x2b3a30, 2], [0x3b2a26, 1], [0x3a3d42, 1]];
  // The close level's city pieces (js/close-city.js): while a building is drawn at full detail its
  // iron lace, railings, iron columns, shutters and cast-iron pilasters are recorded here (map
  // coordinates), and the close level lays their fine parts over them near the camera.
  let cityOut = null;
  // the flights of steps a building's near version drew, as outlines on the map, kept with it
  // (V3.stepsOf, for the clash tests): [{x, y, nx, ny, hw, reach}] from the door or deck edge out
  let stepsOut = null;
  const stepsRec = (o) => { if (stepsOut && !lowDetail) stepsOut.push(o); };
  const cityRec = (o) => { if (cityOut && !lowDetail) cityOut.push(o); };
  // Pieces the close level draws in full (js/close-props.js: vending machines, wall air
  // conditioners): while a building is drawn at full detail they go into foldOut, a geometry whose
  // corners carry the piece's anchor, and give way inside the close radius (mats.plant). The far
  // copy, export and the designer draw them into the building's own geometry as before.
  let foldOut = null;
  const foldGeo = (geo, x, y) => { if (!foldOut || lowDetail) return geo; foldOut.anchor = [x, -y]; return foldOut; };
  const mid2 = (a, b) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }); // (a run's record is found by its middle)
  // One wall of a footprint as a frame of its own: u along it from corner i, d out from it.
  // box(u, d, z, hu, hz, hd, k) puts a box there turned with the wall (k defaults to k0).
  function wallFrame(geo, fp, i, k0) {
    const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, ang = Math.atan2(-ty, tx);
    const at = (u, d) => [p[0] + tx * u + nx * d, p[1] + ty * u + ny * d];
    const box = (u, d, z, hu, hz, hd, k) => { const c = at(u, d); geo.box(c[0], z, -c[1], hu, hz, hd, ang, k || k0); };
    return { p, len, tx, ty, nx, ny, ang, at, box };
  }
  // the same frame's box drawing into another geometry (a fold geometry: foldGeo)
  const frameBox = (g, fr, k0) => (u, d, z, hu, hz, hd, k) => { const c = fr.at(u, d); g.box(c[0], z, -c[1], hu, hz, hd, fr.ang, k || k0); };
  // A railing along a balcony or gallery front from u0 to u1, d out from the wall, its deck at z: a
  // top rail h up, a bottom rail, close bars (gap apart, half-thick bar), and the same back to the
  // wall at both ends (depth D). Timber balconies give a thicker bar and a wider gap.
  function deckRailing(box, u0, u1, d, z, h, gap, bar, D, k) {
    const W = u1 - u0, mid = (u0 + u1) / 2;
    box(mid, d, z + h, W / 2, 0.04, 0.05, k);
    box(mid, d, z + 0.15, W / 2, 0.03, 0.03, k);
    const nb = Math.max(4, Math.round(W / gap));
    for (let j = 0; j <= nb; j++) box(u0 + (W * j) / nb, d, z + h / 2 + 0.07, bar, h / 2 - 0.07, bar, k);
    for (const u of [u0, u1]) {
      box(u, D / 2, z + h, 0.03, 0.04, D / 2, k);
      const ns = Math.max(2, Math.round(D / gap));
      for (let j = 1; j < ns; j++) box(u, (D * j) / ns, z + h / 2 + 0.07, bar, h / 2 - 0.07, bar, k);
    }
  }
  // A mountain lodge's balconies (feature 'balconies'): on the front and back walls, one at every
  // floor above the ground, nearly the width of the wall: a plank ledge on timber brackets with a
  // timber rail and square balusters.
  function balconies(geo, b, r, fp, z0, fh, top, trim) {
    const rng = B.rng(b.seed, 'balconies'), wood = col(B.pick(rng, [{ v: 0x6a5341, w: 3 }, { v: 0x7a5f48, w: 2 }, { v: 0x4a3a2c, w: 1 }]));
    const fd = r.frontDir || [0, 0], D = 1.5, rail = 1.05;
    for (let i = 0; i < fp.length; i++) {
      const fr = wallFrame(geo, fp, i, wood), { len, nx, ny, box, at } = fr;
      if (len < 4) continue;
      if (Math.abs(nx * fd[0] + ny * fd[1]) < 0.7) continue; // the front and the back
      const u0 = 0.6, u1 = len - 0.6, W = u1 - u0, mid = len / 2;
      for (let f = 1; f < r.floors; f++) {
        const zf = z0 + f * fh - 0.08;
        if (zf > top - 1.4) break;
        box(mid, D / 2, zf, W / 2, 0.08, D / 2); // the ledge
        if (lowDetail) continue;
        deckRailing(box, u0 + 0.06, u1 - 0.06, D - 0.05, zf, rail, 0.35, 0.035, D, wood);
        for (let j = 0, m = Math.max(2, Math.round(W / 2.4)); j <= m; j++) {
          // a bracket under the ledge: a diagonal brace back to the wall
          const u = u0 + 0.2 + ((W - 0.4) * j) / m, a2 = at(u, 0.05), c = at(u, D - 0.15);
          beam(geo, [a2[0], a2[1], zf - 0.9], [c[0], c[1], zf - 0.1], 0.12, 0.12, wood);
        }
      }
    }
  }
  // New Orleans: a house up on brick piers (r.piers): a pier at every corner and every two metres or
  // so round the walls, and between them a lattice skirt set back a little, in the trim colour
  // darkened by the shadow under the house; a sill board over it all.
  function piers(geo, b, r, fp, zG, z0, trim) {
    const brick = col(B.pick(B.rng(b.seed || b.id, 'piers'), [{ v: 0x8a4a3a, w: 3 }, { v: 0x9a5a44, w: 2 }, { v: 0x7a6a5e, w: 1 }]));
    const zb = zG - 0.6;
    for (let i = 0; i < fp.length; i++) {
      const p = fp[i], q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.3) continue;
      const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, ang = Math.atan2(-ty, tx), n = Math.max(1, Math.round(len / 2.2));
      for (let k = 0; k < n; k++) {
        const u = (len * k) / n, x = p[0] + tx * u, y = p[1] + ty * u;
        geo.box(x, (zb + z0) / 2, -y, 0.2, (z0 - zb) / 2, 0.2, ang, brick);
      }
    }
    if (lowDetail) return;
    const inner = P.offset([{ polygon: fp }], -0.1);
    if (inner.length && inner[0].polygon.length >= 3) walls(geo, ccw(inner[0].polygon), zb, z0 - 0.05, shadeRgb(trim, 0.45));
    const out = P.offset([{ polygon: fp }], 0.04);
    if (out.length && out[0].polygon.length >= 3) walls(geo, ccw(out[0].polygon), z0 - 0.12, z0 + 0.06, shadeRgb(trim, 0.95));
  }
  // Shutters (r.shutters): a leaf folded open each side of every window, half its width, standing
  // just proud of the wall, in the shutter colour. Louvered ones show their slats as a few rails;
  // board-and-batten ones are plain and a shade darker; 'mixed' is batten on the ground floor and
  // louvered above.
  // Rolling typhoon shutters (r.shutters 'rolling', Okinawa and Japan): an aluminium box over each
  // window and shopfront with guide rails down its sides, the shutter drawn part way down on some
  // and closed on a few, its slats as ribs.
  function rollingShutters(geo0, wins, from, r) {
    const k = col(r.shutterColor || '#b9bcbf'), box = shadeRgb(k, 1.04), slat = shadeRgb(k, 0.86);
    for (let i = from; i < wins.length; i++) {
      const w = wins[i], role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      if (role >= 1.45 || w.w > 3.4 || w.h < 0.6 || w.w < 0.5) continue;
      w.roll = true; // (openings.js: no grille or hood over it)
      const ang = Math.atan2(w.nx, w.ny), tx = -w.ny, ty = w.nx, hw = w.w / 2 + 0.05, top = w.z + w.h / 2;
      const at = (u, d) => [w.x + tx * u + w.nx * d, w.y + ty * u + w.ny * d];
      const geo = foldGeo(geo0, w.x, w.y); // (the close level draws its own: close-props.js shutterRoll)
      let q = at(0, 0.12);
      geo.box(q[0], top + 0.13, -q[1], hw + 0.04, 0.13, 0.12, ang, box); // the box
      for (const sd of [-1, 1]) { q = at(sd * hw, 0.065); geo.box(q[0], w.z, -q[1], 0.025, w.h / 2, 0.065, ang, slat); } // the rails (deep enough to carry the curtain in front of the glass and its frame)
      const hv = Math.abs(Math.sin(w.x * 3.17 + w.y * 7.31 + w.z * 1.7) * 4375.5) % 1;
      const down = hv < 0.12 ? 1 : hv < 0.4 ? 0.15 + hv : 0; // how far down
      if (down > 0) {
        const h = w.h * down;
        q = at(0, 0.11);
        geo.box(q[0], top - h / 2, -q[1], hw - 0.02, h / 2, 0.012, ang, k);
        if (!lowDetail) for (let z = top - 0.12; z > top - h + 0.05; z -= 0.12) geo.box(q[0], z, -q[1], hw - 0.03, 0.008, 0.016, ang, slat);
      }
      cityRec({ k: 'shutter-roll', x: w.x, y: w.y, z: w.z, t: [tx, ty], n: [w.nx, w.ny], w: w.w, h: w.h, down, col: k });
    }
  }
  function shutters(geo, wins, from, r, z0, fh) {
    if (r.shutters === 'rolling') return rollingShutters(geo, wins, from, r);
    const k = col(r.shutterColor || '#2f4a3a'), dark = shadeRgb(k, 0.8), slat = shadeRgb(k, 0.72);
    for (let i = from; i < wins.length; i++) {
      const w = wins[i], role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      if (role >= 1.45 || w.w > 1.9 || w.h < 0.8) continue;
      const ground = w.z < z0 + fh, batten = r.shutters === 'batten' || (r.shutters === 'mixed' && ground);
      const ang = Math.atan2(w.nx, w.ny), tx = -w.ny, ty = w.nx, lw = w.w / 2 + 0.02, h = w.h / 2 + 0.06;
      for (const sd of [-1, 1]) {
        const u = sd * (w.w / 2 + 0.1 + lw / 2), x = w.x + tx * u + w.nx * 0.05, y = w.y + ty * u + w.ny * 0.05;
        geo.box(x, w.z, -y, lw / 2, h, 0.025, ang, batten ? dark : k);
        cityRec({ k: 'shutter', x, y, z: w.z, t: [tx, ty], n: [w.nx, w.ny], w: lw, h, sd, batten, col: batten ? dark : k });
        if (batten) continue;
        for (const f of [-0.55, 0, 0.55]) geo.box(x + w.nx * 0.02, w.z + f * h, -(y + w.ny * 0.02), lw / 2, 0.025, 0.012, ang, slat);
      }
    }
  }
  // A New Orleans iron gallery (feature 'iron-gallery', r.galleryDecks one or two): over the
  // sidewalk the full width of the front, a deck at each floor above the ground carried on slim
  // iron columns out near the kerb, an iron railing of close bars on each deck, a band of iron lace
  // under each deck and under the roof, and a metal roof over the top deck.
  // On a corner lot of a type with cornerGallery (r.corner, buildings.js cornerSide) it runs along
  // the side street too, the front one carried on round the corner over the gap between them.
  // Where a building's iron gallery columns stand on the sidewalk ([[x, y]]), as ironGallery puts
  // them (furniture.js streetPropsOn keeps the street furniture clear of them)
  V3.galleryPosts = function (b) {
    const r = b && b.resolved;
    if (!r || !r.footprint || r.footprint.length < 3 || !(r.features || []).includes('iron-gallery')) return [];
    const fp = ccw(r.footprint), out = [];
    for (const side of r.corner ? [false, true] : [false]) {
      const fi = frontWallOf(fp, side ? r.corner : r.frontDir);
      if (fi < 0) continue;
      const F = wallFrame(null, fp, fi);
      if (F.len < 3) continue;
      const D = 2.7, toCorner = !side && r.corner ? r.corner[0] * F.tx + r.corner[1] * F.ty : 0, e0 = toCorner < -0.5 ? D : 0, e1 = toCorner > 0.5 ? D : 0;
      const W = F.len + e0 + e1, nc = Math.max(2, Math.round(W / 3.2) + 1);
      for (let j = 0; j < nc; j++) out.push(F.at(-e0 + 0.12 + ((W - 0.24) * j) / (nc - 1), D - 0.12));
    }
    return out;
  };
  function ironGallery(geo, b, r, fp, z0, zG, fh, top, roofK, side) {
    const fi = frontWallOf(fp, side ? r.corner : r.frontDir);
    if (fi < 0) return;
    const iron = col(B.pick(B.rng(b.seed, 'iron'), IRON.map(([v, w]) => ({ v, w })))), deckK = col(0x6a6256);
    const { len: L0, box, at, nx, ny, tx, ty } = wallFrame(geo, fp, fi, iron);
    if (L0 < 3) return;
    const D = 2.7, decks = Math.max(1, r.galleryDecks || 1), roofZ = Math.min(top - 0.1, z0 + (decks + 1) * fh - 0.25);
    // (the front's gallery, on a corner, reaches D past the wall at the corner's end)
    const toCorner = !side && r.corner ? r.corner[0] * tx + r.corner[1] * ty : 0, e0 = toCorner < -0.5 ? D : 0, e1 = toCorner > 0.5 ? D : 0;
    const u0 = -e0, run = (a0, a1, d, z, h, kind) => { const a = at(u0 + a0, d), b2 = at(u0 + a1, d); cityRec({ k: kind, x: (a[0] + b2[0]) / 2, y: (a[1] + b2[1]) / 2, a, b: b2, z, h, n: [nx, ny], col: iron }); };
    const W = L0 + e0 + e1, mid = u0 + W / 2, hw = W / 2;
    if (!side && r.corner) ironGallery(geo, b, r, fp, z0, zG, fh, top, roofK, true);
    // the columns, from the sidewalk to the roof
    const nc = Math.max(2, Math.round(W / 3.2) + 1);
    for (let j = 0; j < nc; j++) {
      const u = u0 + 0.12 + ((W - 0.24) * j) / (nc - 1), c = at(u, D - 0.12);
      box(u, D - 0.12, (zG + roofZ) / 2, 0.06, (roofZ - zG) / 2, 0.06);
      cityRec({ k: 'column', x: c[0], y: c[1], z0: zG, z1: roofZ, r: 0.06, col: iron });
    }
    for (let f = 1; f <= decks; f++) {
      const zf = z0 + f * fh - 0.1;
      if (zf > roofZ - 1.5) break;
      box(mid, D / 2, zf, hw, 0.09, D / 2, deckK); // the deck
      box(mid, D - 0.08, zf - 0.32, hw, 0.22, 0.015); // the lace under it
      run(0.02, W - 0.02, D - 0.08, zf - 0.32, 0.22, 'lace');
      if (!lowDetail) deckRailing(box, u0 + 0.1, u0 + W - 0.1, D - 0.1, zf, 1.0, 0.16, 0.012, D, iron);
      run(0.1, W - 0.1, D - 0.1, zf, 1.0, 'rail');
    }
    box(mid, D / 2, roofZ, hw + 0.05, 0.06, D / 2 + 0.05, roofK || col(0x5a5d62)); // the roof
    box(mid, D, roofZ - 0.05, hw + 0.05, 0.1, 0.03); // its iron edge
    box(mid, D - 0.08, roofZ - 0.35, hw, 0.22, 0.015); // and the lace under it
    run(0.02, W - 0.02, D - 0.08, roofZ - 0.35, 0.22, 'lace');
  }
  // A shallow iron balcony across the front at the second floor (feature 'iron-balcony'): no roof
  // and no posts, a slab on small iron brackets with a railing of close bars.
  function ironBalcony(geo, b, r, fp, z0, fh, top) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const iron = col(B.pick(B.rng(b.seed, 'iron'), IRON.map(([v, w]) => ({ v, w }))));
    const { len, box, at, nx, ny } = wallFrame(geo, fp, fi, iron);
    if (len < 3) return;
    const D = 1.0, u0 = 0.3, u1 = len - 0.3, W = u1 - u0, mid = len / 2;
    const levels = r.floors >= 3 && B.rng(b.seed, 'iron-balcony')() < 0.4 ? 2 : 1;
    for (let f = 1; f <= levels; f++) {
      const zf = z0 + f * fh - 0.08;
      if (zf > top - 1.4) break;
      box(mid, D / 2, zf, W / 2, 0.07, D / 2, shadeRgb(iron, 1.3));
      if (lowDetail) continue;
      deckRailing(box, u0, u1, D - 0.05, zf, 0.98, 0.16, 0.012, D, iron);
      { const a = at(u0, D - 0.05), c2 = at(u1, D - 0.05); cityRec({ k: 'rail', x: (a[0] + c2[0]) / 2, y: (a[1] + c2[1]) / 2, a, b: c2, z: zf, h: 0.98, n: [nx, ny], col: iron }); }
      for (let j = 0, m = Math.max(2, Math.round(W / 1.6)); j <= m; j++) {
        const u = u0 + 0.1 + ((W - 0.2) * j) / m, a = at(u, 0.02), c = at(u, D * 0.7);
        beam(geo, [a[0], a[1], zf - 0.5], [c[0], c[1], zf - 0.06], 0.04, 0.04, iron);
      }
    }
  }
  // A Creole front's abat-vent (feature 'abat-vent'): a pent roof the width of the front at the
  // second floor line, sloping out about a metre over the doors, on small brackets, no posts. On a
  // one-storey cottage it sits just under the eave, the roof's front slope kicking out.
  // Parapet gable ends (feature 'parapet-gables', New Orleans): each gable wall of a side-gabled roof
  // carried up half a metre past the slopes as a thick wall, straight or stepped, standing out
  // past the rake of the roof so its overhang ends in it. False when the roof is not one ridge
  // between two gable walls, or its gables face the street (checked on the first wall, before
  // anything is drawn).
  function parapetGables(geo, b, r, fp, top, peak, wallCol) {
    if (fp.length !== 4 || !r.ridge || !(peak > top + 0.5)) return false;
    const pr = B.rng(b.seed, 'parapet-gables'), stepped = pr() < 0.35, h = 0.5, inn = 0.25, out = 0.62;
    const capK = shadeRgb(wallCol, 1.08), sideK = shadeRgb(wallCol, 0.9);
    for (const e of r.ridge) {
      // the gable wall the ridge ends on
      let wi = -1, bd = Infinity;
      for (let i = 0; i < 4; i++) {
        const p = fp[i], q = fp[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const t = U.clamp(((e[0] - p[0]) * (q[0] - p[0]) + (e[1] - p[1]) * (q[1] - p[1])) / (l * l), 0, 1);
        const dd = Math.hypot(p[0] + (q[0] - p[0]) * t - e[0], p[1] + (q[1] - p[1]) * t - e[1]);
        if (dd < bd) { bd = dd; wi = i; }
      }
      if (bd > 0.6) return false;
      const p = fp[wi], q = fp[(wi + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx; // (outward: the outline runs CCW)
      if (r.frontDir && Math.abs(nx * r.frontDir[0] + ny * r.frontDir[1]) > 0.5) return false; // (on the side walls only: a gable to the street keeps its eaves)
      const de = U.clamp((e[0] - p[0]) * tx + (e[1] - p[1]) * ty, 0.5, len - 0.5);
      const zAt = (d) => top + (peak - top) * (d <= de ? d / de : (len - d) / (len - de));
      // its outline in the wall's plane: [along, up], from the eave at one end over the ridge to the other
      let pts = [[0, top - 0.15]];
      if (stepped) {
        const n = Math.max(2, Math.round(de / 1.6)), m = Math.max(2, Math.round((len - de) / 1.6));
        for (let k = 0; k < n; k++) { const d0 = (de * k) / n, d1 = (de * (k + 1)) / n, z = zAt(d1) + h; pts.push([d0, z], [d1, z]); }
        for (let k = 0; k < m; k++) { const d0 = de + ((len - de) * k) / m, d1 = de + ((len - de) * (k + 1)) / m, z = zAt(d0) + h; pts.push([d0, z], [d1, z]); }
        pts = pts.filter((pt, i) => !i || Math.abs(pt[0] - pts[i - 1][0]) > 1e-4 || Math.abs(pt[1] - pts[i - 1][1]) > 1e-4);
      } else pts.push([0, top + h], [de, peak + h], [len, top + h]);
      pts.push([len, top - 0.15]);
      const W = (d, z, o) => w3(p[0] + tx * d + nx * o, p[1] + ty * d + ny * o, z);
      const tris = THREE.ShapeUtils.triangulateShape(pts.map((v) => new THREE.Vector2(v[0], v[1])), []);
      const mo = (out - inn) / 2;
      for (const [o, k] of [[out, wallCol], [-inn, sideK]]) {
        for (const t of tris) {
          const [a, c, d] = t.map((j) => W(pts[j][0], pts[j][1], o));
          geo.outTri(a, c, d, k, W(pts[t[0]][0], pts[t[0]][1], mo));
        }
      }
      // round the edges: the tops a lighter coping, the ends the wall's colour (each faced away
      // from just inside its own edge: a stepped outline is not convex)
      let A = 0;
      for (let i = 0; i < pts.length; i++) { const u = pts[i], v = pts[(i + 1) % pts.length]; A += u[0] * v[1] - v[0] * u[1]; }
      for (let i = 0; i < pts.length - 1; i++) {
        const [d0, z0] = pts[i], [d1, z1] = pts[i + 1], top2 = i > 0 && i < pts.length - 2;
        const el = Math.hypot(d1 - d0, z1 - z0) || 1, sg = A > 0 ? 1 : -1, ind = [(d0 + d1) / 2 - (sg * (z1 - z0)) / el * 0.05, (z0 + z1) / 2 + (sg * (d1 - d0)) / el * 0.05];
        geo.outQuad(W(d0, z0, -inn), W(d1, z1, -inn), W(d1, z1, out), W(d0, z0, out), top2 ? capK : sideK, W(ind[0], ind[1], mo));
      }
    }
    return true;
  }
  // Quoins (feature 'quoins', New Orleans shotguns): raised blocks up both front corners, long and
  // short in turn, wrapping round onto the side walls, in a lighter shade of the trim.
  function quoins(geo, r, fp, z0, top, trim) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const p = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 3) return;
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, k = shadeRgb(trim, 1.05);
    const angT = Math.atan2(-ty, tx), angN = Math.atan2(-ny, nx), bh = 0.26, step = 0.33, out = 0.045;
    for (const [c, s] of [[p, 1], [q, -1]]) {
      let i = 0;
      for (let z = z0 + 0.25; z + bh < top - 0.15; z += step, i++) {
        const lf = i % 2 ? 0.32 : 0.6, ls = i % 2 ? 0.6 : 0.32; // (along the front, along the side)
        // on the front face, in from the corner; on the side face, back from it
        geo.box(c[0] + tx * s * (lf / 2) + nx * out, z + bh / 2, -(c[1] + ty * s * (lf / 2) + ny * out), lf / 2, bh / 2, out, angT, k);
        geo.box(c[0] - nx * (ls / 2) - tx * s * out, z + bh / 2, -(c[1] - ny * (ls / 2) - ty * s * out), ls / 2, bh / 2, out, angN, k);
      }
    }
  }
  // A shotgun's bracketed front overhang (feature 'front-overhang', New Orleans): the front roof
  // carried out about 1.4 m at the eave over the steps, no posts, on big painted brackets: an arm
  // under it and a brace up from the wall, a drop at the end.
  function frontOverhang(geo, r, fp, top, roofCol, trim) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const { len, at, box } = wallFrame(geo, fp, fi, roofCol);
    if (len < 3) return;
    const D = 1.4, zw = top - 0.02, ze = zw - 0.32, u0 = -0.15, u1 = len + 0.15;
    const a = at(u0, 0.02), c = at(u1, 0.02), d = at(u1, D), e = at(u0, D);
    geo.quad(w3(a[0], a[1], zw), w3(c[0], c[1], zw), w3(d[0], d[1], ze), w3(e[0], e[1], ze), roofCol);
    geo.quad(w3(e[0], e[1], ze - 0.06), w3(d[0], d[1], ze - 0.06), w3(c[0], c[1], zw - 0.06), w3(a[0], a[1], zw - 0.06), shadeRgb(trim, 0.85)); // its soffit
    box((u0 + u1) / 2, D - 0.01, ze - 0.1, (u1 - u0) / 2, 0.12, 0.03, trim); // the fascia
    // (the ends closed, so it reads as a roof, not a sheet)
    for (const u of [u0, u1]) {
      const p0 = at(u, 0.02), p1 = at(u, D);
      geo.quad(w3(p0[0], p0[1], zw - 0.06), w3(p1[0], p1[1], ze - 0.06), w3(p1[0], p1[1], ze), w3(p0[0], p0[1], zw), trim);
      geo.quad(w3(p0[0], p0[1], zw), w3(p1[0], p1[1], ze), w3(p1[0], p1[1], ze - 0.06), w3(p0[0], p0[1], zw - 0.06), trim);
    }
    if (lowDetail) return;
    const m = len > 7 ? 3 : 2, k = trim;
    for (let j = 0; j <= m; j++) {
      const u = 0.25 + ((len - 0.5) * j) / m, p0 = at(u, 0.04), p1 = at(u, D * 0.82), pm = at(u, D * 0.12);
      const zArm = zw - 0.06 - (zw - ze) * 0.82 - 0.07; // (just under the soffit at the arm's end)
      beam(geo, [p0[0], p0[1], zw - 0.14], [p1[0], p1[1], zArm], 0.09, 0.12, k); // the arm
      beam(geo, [p0[0], p0[1], zw - 1.05], [p1[0], p1[1], zArm - 0.05], 0.08, 0.1, k); // the brace
      beam(geo, [p0[0], p0[1], zw - 1.15], [p0[0], p0[1], zw - 0.1], 0.1, 0.12, k); // its back against the wall
      beam(geo, [pm[0], pm[1], zw - 0.7], [pm[0], pm[1], zw - 0.18], 0.06, 0.1, k); // a scroll's upright
      const pd = at(u, D * 0.82);
      beam(geo, [pd[0], pd[1], zArm - 0.02], [pd[0], pd[1], zArm - 0.32], 0.1, 0.1, k); // the drop
    }
  }
  // A side-hall shotgun's side gallery (r.sideGallery, New Orleans): a long porch down one side
  // wall in the strip the footprint left for it, at floor height on posts; a pent roof out from the
  // eave, a rail of turned balusters, piers under the deck.
  function sideGallery(geo, r, fp, zG, z0, top, roofCol, trim) {
    const g = r.sideGallery, fi = frontWallOf(fp, g.dir);
    if (fi < 0) return;
    const { len, at, box } = wallFrame(geo, fp, fi, trim);
    if (len < 4) return;
    const D = (g.w || 1.4) - 0.05, zf = z0, zw = top - 0.05, ze = Math.max(zf + 2.5, zw - 0.45), u0 = 0.05, u1 = len - 0.05;
    const deck = shadeRgb(trim, 0.7), mid = (u0 + u1) / 2, hw = (u1 - u0) / 2;
    box(mid, D / 2, zf - 0.06, hw, 0.06, D / 2, deck); // the deck
    const a = at(u0 - 0.1, 0.02), c = at(u1 + 0.1, 0.02), d = at(u1 + 0.1, D + 0.2), e = at(u0 - 0.1, D + 0.2);
    geo.quad(w3(a[0], a[1], zw), w3(c[0], c[1], zw), w3(d[0], d[1], ze), w3(e[0], e[1], ze), roofCol);
    geo.quad(w3(e[0], e[1], ze - 0.05), w3(d[0], d[1], ze - 0.05), w3(c[0], c[1], zw - 0.05), w3(a[0], a[1], zw - 0.05), shadeRgb(trim, 0.85)); // its ceiling
    box(mid, D + 0.18, ze - 0.08, hw + 0.1, 0.1, 0.03, trim); // the fascia
    const m = Math.max(2, Math.round((u1 - u0) / 2.4));
    for (let j = 0; j <= m; j++) {
      const u = u0 + 0.08 + ((u1 - u0 - 0.16) * j) / m;
      box(u, D - 0.1, (zf + ze) / 2, 0.07, (ze - zf) / 2, 0.07, trim); // a post
      if (zf - zG > 0.2) box(u, D - 0.1, (zG - 0.3 + zf - 0.12) / 2, 0.16, (zf - 0.12 - zG + 0.3) / 2, 0.16, col(0x8a4a3a)); // its brick pier
    }
    if (lowDetail) return;
    box(mid, D - 0.1, ze - 0.25, hw, 0.05, 0.03, trim); // a frieze rail under the roof
    deckRailing(box, u0 + 0.15, u1 - 0.15, D - 0.1, zf, 0.9, 0.16, 0.025, D, trim);
  }
  function abatVent(geo, b, r, fp, z0, fh, top, roofCol) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const { len, at, box } = wallFrame(geo, fp, fi, roofCol);
    if (len < 3) return;
    const D = 0.95, zw = Math.min(z0 + fh + 0.2, top - 0.05), ze = zw - 0.4, u0 = 0.04, u1 = len - 0.04;
    const a = at(u0, 0.02), c = at(u1, 0.02), d = at(u1, D), e = at(u0, D);
    geo.quad(w3(a[0], a[1], zw), w3(c[0], c[1], zw), w3(d[0], d[1], ze), w3(e[0], e[1], ze), roofCol);
    geo.quad(w3(e[0], e[1], ze - 0.05), w3(d[0], d[1], ze - 0.05), w3(c[0], c[1], zw - 0.05), w3(a[0], a[1], zw - 0.05), shadeRgb(roofCol, 0.62)); // its underside
    box((u0 + u1) / 2, D - 0.01, ze - 0.07, (u1 - u0) / 2, 0.09, 0.025, shadeRgb(roofCol, 0.8)); // the fascia
    if (lowDetail) return;
    for (let j = 0, m = Math.max(2, Math.round((u1 - u0) / 1.6)); j <= m; j++) {
      const u = u0 + 0.12 + ((u1 - u0 - 0.24) * j) / m, p0 = at(u, 0.02), p1 = at(u, D * 0.8);
      beam(geo, [p0[0], p0[1], zw - 0.55], [p1[0], p1[1], ze - 0.06], 0.035, 0.035, shadeRgb(roofCol, 0.7)); // a bracket
    }
  }
  let escOut = null; // (the last fire escapes drawn: {b, fi, spans: [[u0, u1]]}, for the window ACs)
  function fireEscapes(geo, b, r, fp, z0, fh, top) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const rng = B.rng(b.seed, 'fire-escape'), k = col(B.pick(rng, IRON.map(([v, w]) => ({ v, w }))));
    const { p, len, tx, ty, nx, ny, ang, at, box } = wallFrame(geo, fp, fi, k); // u along the wall, d out from it
    if (len < 5) return;
    const n = len >= 18 ? 2 : 1, W = Math.min(4.8, len * (n === 2 ? 0.3 : 0.55)), D = 1.1, rail = 0.95, bar = 0.025;
    const ribbon = (a, b2, c, d) => {
      // a flight of stairs: a slanted strip seen from both sides
      geo.quad(a, b2, c, d, k);
      geo.quad(a, d, c, b2, k);
    };
    escOut = { b, fi, spans: [] };
    for (let e = 0; e < n; e++) {
      const mid = n === 2 ? len * (e ? 0.72 : 0.28) : len * (0.38 + rng() * 0.24);
      const u0 = mid - W / 2, u1 = mid + W / 2;
      escOut.spans.push([u0, u1]);
      const levels = [];
      for (let f = 1; f < r.floors; f++) {
        const zf = z0 + f * fh - 0.06;
        if (zf > top - 1.6) break;
        levels.push(zf);
      }
      levels.forEach((zf, i) => {
        box(mid, D / 2 + 0.02, zf, W / 2, 0.04, D / 2); // the balcony floor
        if (lowDetail) return;
        box(mid, D - 0.01, zf + rail, W / 2, bar, bar); // top rail along the front
        box(mid, D - 0.01, zf + rail * 0.5, W / 2, bar * 0.8, bar * 0.8); // middle rail
        for (const u of [u0 + bar, u1 - bar]) {
          box(u, D / 2 + 0.02, zf + rail, bar, bar, D / 2); // top rail at each end
          box(u, D - 0.01, zf + rail / 2, bar, rail / 2, bar); // corner post
        }
        // a few balusters along the front, so it reads as railing and not a pipe
        const nb = Math.max(2, Math.round(W / 0.6));
        for (let j = 1; j < nb; j++) box(u0 + (W * j) / nb, D - 0.01, zf + rail / 2, 0.012, rail / 2, 0.012);
        const up = levels[i + 1];
        if (up != null) {
          // stairs up to the next balcony along the outer half, turning back each floor
          const fwd = i % 2 === 0, ua = fwd ? u0 + 0.35 : u1 - 0.35, ub = fwd ? u1 - 0.35 : u0 + 0.35;
          const w = (u, d, z) => {
            const c = at(u, d);
            return [c[0], z, -c[1]];
          };
          ribbon(w(ua, D * 0.5, zf + 0.04), w(ub, D * 0.5, up), w(ub, D - 0.08, up), w(ua, D - 0.08, zf + 0.04));
        }
      });
      if (levels.length && !lowDetail) {
        // the drop ladder hung under the lowest balcony, its foot well clear of the sidewalk
        const zl = levels[0], ub = u1 - 0.45, zb = Math.max(z0 + 2.4, zl - 2.4);
        for (const s of [-0.22, 0.22]) box(ub + s, D * 0.75, (zl + zb) / 2, bar, (zl - zb) / 2, bar);
        for (let z = zb + 0.3; z < zl - 0.1; z += 0.35) box(ub, D * 0.75, z, 0.22, 0.012, 0.012);
      }
    }
  }
  // ---- Japan (the Tokyo packs) ----
  function parkedAtHome(geo, b, type, zG) {
    const d = MB.furniture.dress(b), dr = d && d.drive;
    if (!dr) return;
    const rng = B.rng(b.seed, 'home-car');
    if (rng() > (type.carportUnder ? 0.85 : 0.7)) return;
    const depth = dr.v1 - dr.v0, under = !!type.carportUnder;
    const shape = !under && depth >= 4.4 && rng() < 0.35 ? 'hatchback' : 'kei-wagon', S = MB.vehicles.get(shape);
    if (!S || (!under && depth < S.len + 0.3)) return;
    // nose to the house: in under the floor by half its length in a bay, up to the wall on a pad
    const vc = under ? dr.v1 + 0.2 : dr.v1 - 0.25 - S.len / 2, um = (dr.u0 + dr.u1) / 2;
    const c = d.world(um, vc), f0 = d.world(um, 0), f1 = d.world(um, 1), fx = f1[0] - f0[0], fy = f1[1] - f0[1];
    const vcl = MB.vehicles.colours(b.seed), pal = Object.assign({}, vehPal(vcl.paint, vcl.interior));
    pal.glass = pal.glassDark;
    MB.vehicles.emit(shape, { solid: geo, glass: geo, paint: geo, chrome: geo }, pal, { x: c[0], y: zG, z: -c[1], ang: Math.atan2(-fx, -fy), lite: true });
  }
  const AC_WHITE = 0xe6e4de;
  // Whether every point given ([x, y] on the map) lies on the building's own lot: what stands in
  // front of or beside a house (bicycles, vending machines, AC units) never pokes into the street or
  // the neighbour's wall. A building without a lot says yes.
  function onOwnLot(b, pts) {
    const lot = b.lot && D.get('lots', b.lot);
    return !lot || !lot.polygon || pts.every((p) => G.pointInPoly(lot.polygon, p[0], p[1]));
  }
  // An outdoor AC unit, its back to the wall: a pale box with a dark round-ish fan grille on the face.
  // (an outdoor AC unit: its casing and fan grille; the close level draws its own, js/close-props.js)
  function acUnit(geo, fr, u, d, z, k) {
    const c = fr.at(u, d + 0.15), g = foldGeo(geo, c[0], c[1]), box = frameBox(g, fr), kk = k || col(AC_WHITE);
    box(u, d + 0.15, z + 0.3, 0.4, 0.3, 0.15, kk);
    box(u - 0.08, d + 0.305, z + 0.3, 0.2, 0.2, 0.01, col(0x5a5c5e));
    cityRec({ k: 'ac', x: c[0], y: c[1], z, t: [fr.tx, fr.ty], n: [fr.nx, fr.ny], col: kk, s: Math.round((u + z) * 100) });
  }
  // A mansion's balconies (feature 'jp-balconies'): a concrete slab across the front at every floor
  // above the ground, a solid parapet panel with a metal rail on it, a fire-escape divider between
  // flats, an AC unit on every flat's slab and (feature 'laundry') washing on two poles.
  function jpBalconies(geo, b, r, fp, z0, fh, top, wallCol) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const rng = B.rng(b.seed, 'jp-balconies');
    const panel = col(B.pick(rng, [{ v: 0xd8d6d0, w: 3 }, { v: 0xa9b4b8, w: 2 }, { v: 0x6a6e72, w: 1 }]));
    const slab = shadeRgb(wallCol, 1.04), rail = col(0x8a8e92);
    const FR = wallFrame(geo, fp, fi, slab), { len, at, box } = FR;
    if (len < 4) return;
    const D = 1.25, H = 1.05, u0 = 0.15, u1 = len - 0.15, flats = Math.max(1, Math.round(len / 6.5)), fw = (u1 - u0) / flats;
    const laundry = r.features.includes('laundry');
    const CLOTH = [0xf2f0ea, 0xf2f0ea, 0x8fb0d0, 0xe8b0b8, 0xd8c070, 0x5a6a8a, 0xb8d0a8];
    for (let f = 1; f < r.floors; f++) {
      const zf = z0 + f * fh - 0.1;
      if (zf > top - 1.2) break;
      const s0 = slantInset(r, f), sNext = slantInset(r, f + 1); // (a stepped front: on the terrace)
      if (s0 !== slantInset(r, f - 1)) continue; // the terrace of a step stands in for the balcony
      const d0 = -s0;
      box((u0 + u1) / 2, d0 + D / 2, zf, (u1 - u0) / 2, 0.1, D / 2); // the slab
      box((u0 + u1) / 2, d0 + D - 0.04, zf + H / 2, (u1 - u0) / 2, H / 2, 0.04, panel); // the parapet panel
      if (lowDetail) continue;
      box((u0 + u1) / 2, d0 + D - 0.04, zf + H + 0.03, (u1 - u0) / 2, 0.03, 0.06, rail);
      for (const u of [u0, u1]) box(u, d0 + D / 2, zf + H / 2, 0.04, H / 2, D / 2, panel); // the ends
      for (let k = 0; k < flats; k++) {
        const a = u0 + k * fw, frng = B.rng(b.seed, 'flat' + f + '|' + k);
        if (k) box(a, d0 + D / 2, zf + 1.1, 0.02, 1.0, D / 2 - 0.05, col(0xe0ded6)); // the divider
        acUnit(geo, FR, a + (frng() < 0.5 ? 0.6 : fw - 0.6), d0, zf + 0.1);
        if (laundry && frng() < 0.6 && sNext === s0) {
          const zp = zf + 1.8, ua = a + 0.9, ub = a + fw - 1.4;
          if (ub - ua < 1) continue;
          // (the washing folds away near the camera: the close level hangs its own, close-props.js laundry)
          const mc = at((ua + ub) / 2, d0 + D - 0.35), lb = frameBox(foldGeo(geo, mc[0], mc[1]), FR), items = [];
          lb((ua + ub) / 2, d0 + D - 0.35, zp, (ub - ua) / 2, 0.015, 0.015, rail); // the pole
          for (let u = ua + 0.2, guard = 0; u < ub - 0.3 && guard++ < 8; u += 0.45 + frng() * 0.4) {
            const w = 0.18 + frng() * 0.22, h = 0.45 + frng() * 0.4, k = col(CLOTH[Math.floor(frng() * CLOTH.length)]);
            lb(u + w, d0 + D - 0.35, zp - h / 2, w, h / 2, 0.01, k);
            items.push({ u: u + w, w, h, k });
            u += w * 2;
          }
          cityRec({ k: 'laundry', x: mc[0], y: mc[1], a: at(0, 0), t: [FR.tx, FR.ty], n: [FR.nx, FR.ny], d: d0 + D - 0.35, zp, ua, ub, zc: zf + H + 0.06, items, rail });
        }
      }
    }
  }
  // A wooden apato's open walkway (feature 'outside-gallery'): a steel deck along the front at each
  // upper floor with a bar railing, on thin posts, and a steel stair up at one end.
  function outsideGallery(geo, b, r, fp, z0, fh, top) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const rng = B.rng(b.seed, 'outside-gallery'), k = col(B.pick(rng, [{ v: 0x5a5e62, w: 3 }, { v: 0x7a4a3a, w: 1 }, { v: 0xd8d6d0, w: 2 }]));
    const { len, at, box } = wallFrame(geo, fp, fi, k);
    if (len < 5) return;
    const D = 1.1, rail = 1.0, stairW = 0.9, left = rng() < 0.5;
    const u0 = 0.05, u1 = len - 0.05;
    for (let f = 1; f < r.floors; f++) {
      const zf = z0 + f * fh - 0.06;
      if (zf > top - 1.4) break;
      box((u0 + u1) / 2, D / 2, zf, (u1 - u0) / 2, 0.05, D / 2); // the deck
      if (lowDetail) continue;
      deckRailing(box, u0, u1, D - 0.03, zf, rail, 0.14, 0.012, D, k);
      for (let j = 0, m = Math.max(1, Math.round(len / 3.6)); j <= m; j++) {
        const u = u0 + 0.05 + ((u1 - u0 - 0.1) * j) / m;
        box(u, D - 0.06, (z0 + zf) / 2, 0.04, (zf - z0) / 2, 0.04); // a post to the ground
      }
      if (f === 1) {
        // the stair: up from the ground beside the walkway's end, along the front
        const run = Math.min(len * 0.6, (zf - z0) * 1.25), ua = left ? u0 + run : u1 - run, ub = left ? u0 : u1;
        const w = (u, d, z) => {
          const c = at(u, d);
          return [c[0], z, -c[1]];
        };
        const s0 = D + 0.05, s1 = D + 0.05 + stairW;
        geo.quad(w(ua, s0, z0 + 0.02), w(ub, s0, zf), w(ub, s1, zf), w(ua, s1, z0 + 0.02), k);
        geo.quad(w(ua, s0, z0 + 0.02), w(ua, s1, z0 + 0.02), w(ub, s1, zf), w(ub, s0, zf), k);
        box(ub, (s0 + s1) / 2, zf, 0.5, 0.05, stairW / 2 + 0.05); // its landing
        const n = 6;
        for (let j = 0; j <= n; j++) {
          const u = ua + ((ub - ua) * j) / n, z = z0 + ((zf - z0) * j) / n;
          box(u, s1, z + rail / 2, 0.012, rail / 2, 0.012); // the stair rail's bars
        }
        beam(geo, [at(ua, s1)[0], at(ua, s1)[1], z0 + rail], [at(ub, s1)[0], at(ub, s1)[1], zf + rail], 0.03, 0.03, k);
      }
    }
  }
  // Where an apato's outside stair comes down (outsideGallery, the same rolls): the stretch of the
  // front wall it stands along, as world points a and c on the wall's line, and how far out from the
  // wall it reaches. Null for a building without one. (furniture.js keeps the bicycles clear of it.)
  V3.galleryStair = function (b) {
    const r = b && b.resolved;
    if (!r || !r.footprint || r.footprint.length < 3 || !(r.features || []).includes('outside-gallery') || !(r.floors >= 2)) return null;
    const fp = ccw(r.footprint), fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return null;
    const p = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 5) return null;
    const rng = B.rng(b.seed, 'outside-gallery');
    B.pick(rng, [{ v: 0x5a5e62, w: 3 }, { v: 0x7a4a3a, w: 1 }, { v: 0xd8d6d0, w: 2 }]);
    const left = rng() < 0.5, type = B.type(b.buildingType) || {}, fh = r.floorHeight || type.floorHeight || 3.2;
    const run = Math.min(len * 0.6, (fh - 0.06) * 1.25), s0 = left ? 0.05 - 0.5 : len - 0.05 - run, s1 = left ? 0.05 + run : len - 0.05 + 0.5;
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len;
    return { a: [p[0] + tx * s0, p[1] + ty * s0], c: [p[0] + tx * s1, p[1] + ty * s1], reach: 2.1 };
  };
  // AC units on a house (feature 'wall-ac'): one or two on the ground against the side or back
  // walls, another on a bracket up the wall, each with its pipe duct climbing to its room.
  function wallAc(geo, b, r, fp, z0, fh, top, zG, wins, from) {
    const rng = B.rng(b.seed, 'wall-ac'), fd = r.frontDir || [0, 0], duct = col(0xdedcd4);
    let n = 1 + Math.floor(rng() * Math.min(3, r.floors + 1));
    for (let i = 0; i < fp.length && n > 0; i++) {
      const fr = wallFrame(geo, fp, i, col(AC_WHITE)), { len, nx, ny, box } = fr;
      if (len < 2.5 || nx * fd[0] + ny * fd[1] > 0.7) continue; // never on the front
      if (rng() < 0.35) continue;
      // the openings in this wall, as [u0, u1, z0, z1, door] along it
      const p = fp[i], ops = [];
      for (let j = from || 0; j < (wins ? wins.length : 0); j++) {
        const w = wins[j];
        if (w.nx * nx + w.ny * ny < 0.9) continue;
        const dx = w.x - p[0], dy = w.y - p[1];
        if (Math.abs(dx * nx + dy * ny) > 0.6) continue;
        const wu = dx * fr.tx + dy * fr.ty, door = w.solid || (w.role != null && w.role >= 1.45) || w.z - w.h / 2 < zG + 0.6;
        ops.push([wu - w.w / 2, wu + w.w / 2, w.z - w.h / 2, w.z + w.h / 2, door]);
      }
      const up = r.floors >= 2 && rng() < 0.5, za = up ? z0 + fh + 0.2 : zG + 0.02;
      const zt = Math.min(top - 0.5, z0 + (up ? 1.8 : 1) * fh + 0.4);
      // never above, in front of or across a door, nor over a window; the duct climbs clear of them too
      const clear = (u) => ops.every(([a0, a1, b0, b1, door]) => {
        const acX = u + 0.55 > a0 - 0.25 && u - 0.45 < a1 + 0.25, ductX = u + 0.6 > a0 - 0.1 && u + 0.4 < a1 + 0.1;
        if (door && (acX || (ductX && zt > b0))) return false;
        if (acX && za + 0.65 > b0 - 0.1 && za < b1 + 0.1) return false;
        return !(ductX && zt > b0 && za + 0.4 < b1);
      });
      let u = -1;
      for (let t = 0; t < 8 && u < 0; t++) { const c = 0.7 + rng() * (len - 1.4); if (clear(c)) u = c; }
      if (u < 0) continue;
      if (!onOwnLot(b, [fr.at(u - 0.45, 0.4), fr.at(u + 0.55, 0.4)])) continue; // (a shared wall, or no room)
      acUnit(geo, fr, u, 0.02, za);
      if (up) box(u, 0.2, za - 0.05, 0.42, 0.03, 0.2, col(0x6a6e72)); // its bracket
      const dc = fr.at(u + 0.5, 0.06);
      frameBox(foldGeo(geo, dc[0], dc[1]), fr)(u + 0.5, 0.06, (za + 0.4 + zt) / 2, 0.05, (zt - za - 0.4) / 2, 0.05, duct);
      cityRec({ k: 'duct', x: dc[0], y: dc[1], z0: za + 0.4, z1: zt, t: [fr.tx, fr.ty], n: [fr.nx, fr.ny], col: duct });
      n--;
    }
  }
  // An American shop or restaurant front at the lot line, once its doors are drawn (wins from `from`):
  // a chalkboard A-frame sign beside a door, or a cafe's bistro tables and chairs along the wall,
  // out on the sidewalk clear of the kerb, the street furniture (furniture.js streetPropsOn), the
  // trees and poles. Folded near the camera, where js/close-props.js draws them whole.
  const CAFE_USES = new Set([50, 11, 7, 43, 44, 46, 42, 19, 10]);
  function usFront(geo, b, r, fp, wins, from, z0) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const F = wallFrame(null, fp, fi), doors = [];
    for (let i = from; i < wins.length; i++) {
      const w = wins[i], role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      if (role < 1.45 || role > 1.8 || Math.abs(w.z - w.h / 2 - z0) > 0.35 || w.nx * F.nx + w.ny * F.ny < 0.9) continue;
      doors.push({ u: (w.x - F.p[0]) * F.tx + (w.y - F.p[1]) * F.ty, w: w.w, use: w.use != null ? Math.floor(w.use + 0.0005) : 1 });
    }
    if (!doors.length) return;
    const lot = b.lot && D.get('lots', b.lot), seg = lot && lot.frontageSegment ? R.seg(lot.frontageSegment) : null;
    if (!seg || !MB.furniture || !MB.furniture.streetPropsOn) return;
    const mid = F.at(F.len / 2, 0.01);
    if (roomOut(b, mid[0], mid[1], F.nx, F.ny, 0.2) > 0.35) return; // (set back: a front yard or a parking lot, not a sidewalk)
    const g = R.geo(seg), dm = R.dims(seg);
    const props = [...MB.furniture.streetPropsOn(seg), ...(MB.furniture.cornerProps ? MB.furniture.cornerProps().all.filter((o) => Math.abs(o.x - mid[0]) < 60 && Math.abs(o.y - mid[1]) < 60) : [])], fixed = [...MB.furniture.polesOn(seg), ...(TG && TG.forSeg ? TG.forSeg(seg) : [])];
    const rng = B.rng(b.seed, 'us-front'), placed = [];
    const clearAt = (c, rad, kerb, depth = rad) => {
      if (G.nearestOnPoly(g.poly, c[0], c[1]).d < dm.roadway / 2 + kerb + depth) return false;
      if (props.some((o) => Math.hypot(o.x - c[0], o.y - c[1]) < (o.r || 0.3) + rad + 0.25)) return false;
      if (fixed.some((o) => Math.hypot(o.x - c[0], o.y - c[1]) < 0.7 + rad)) return false;
      return !placed.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < p[2] + rad + 0.2);
    };
    const doorAt = (u, half) => doors.some((q) => Math.abs(q.u - u) < q.w / 2 + half + 0.35);
    for (const dr of doors.slice(0, 3)) {
      const cafe = CAFE_USES.has(dr.use) && rng() < 0.8;
      if (cafe) {
        // one or two tables each side of the door along the wall, two chairs at each
        for (const sd of rng() < 0.5 ? [1, -1] : [-1, 1]) for (let j = 0; j < 2; j++) {
          const u = dr.u + sd * (dr.w / 2 + 1.1 + j * 1.6), c = F.at(u, 0.62);
          if (u < 0.6 || u > F.len - 0.6 || doorAt(u, 0.7) || !clearAt(c, 0.75, 0.75, 0.36)) break;
          placed.push([c[0], c[1], 0.75]);
          const z = meshGroundAt(c[0], c[1]), fg = foldGeo(geo, c[0], c[1]), seed = Math.floor(rng() * 1e6);
          cyl(fg, c[0], c[1], z + 0.72, z + 0.75, 0.3, 10, col(0xd8d4cc), col(0xe8e4dc)); // the top
          cyl(fg, c[0], c[1], z, z + 0.72, 0.035, 6, col(0x2a2c2e)); // the pedestal
          for (const s of [-1, 1]) frameBox(fg, F)(u + s * 0.52, 0.62, z + 0.45, 0.2, 0.45, 0.2, col(0x3a3430)); // the chairs
          cityRec({ k: 'cafe', x: c[0], y: c[1], z, t: [F.tx, F.ty], n: [F.nx, F.ny], seed });
        }
      } else if (rng() < 0.4) {
        const sd = rng() < 0.5 ? 1 : -1, u = dr.u + sd * (dr.w / 2 + 0.55), c = F.at(u, 0.7);
        if (u < 0.4 || u > F.len - 0.4 || doorAt(u, 0.1) || !clearAt(c, 0.38, 0.9)) continue;
        placed.push([c[0], c[1], 0.38]);
        const z = meshGroundAt(c[0], c[1]), fg = foldGeo(geo, c[0], c[1]), seed = Math.floor(rng() * 1e6);
        frameBox(fg, F)(u, 0.7, z + 0.45, 0.2, 0.45, 0.28, col(0x2a2e2c));
        cityRec({ k: 'aframe', x: c[0], y: c[1], z, t: [F.tx, F.ty], n: [F.nx, F.ny], seed });
      }
    }
  }
  // Window air conditioners in an older city's walk-ups and row houses: a unit sitting on the sill of
  // some of the upstairs windows of the flats, half out over the street, never behind a fire escape.
  const WINAC_RE = /^(nyc-brownstone|nyc-outer|bos-|chi-flats|dc-rowhouse|classic-northeast|nola-|southern-gulf|dense-downtown)/;
  function windowAcs(geo, b, r, fp, wins, from, z0, fh) {
    if (!WINAC_RE.test(r.biome || '') || !(r.floors >= 2)) return;
    const rng = B.rng(b.seed, 'window-ac'), esc = escOut && escOut.b === b ? escOut : null, eF = esc ? wallFrame(null, fp, esc.fi) : null;
    let n = 0;
    for (let i = from; i < wins.length && n < 4; i++) {
      const w = wins[i];
      if (w.solid || (w.role != null && w.role >= 1.45) || w.use == null) continue;
      const use = Math.floor(w.use + 0.0005), bottom = w.z - w.h / 2;
      if ((use !== 0 && use !== 8) || bottom - z0 < fh * 0.8 || w.w < 0.75 || w.w > 2.0 || w.h < 0.9) continue;
      if (rng() > 0.16) continue;
      if (eF && w.nx * eF.nx + w.ny * eF.ny > 0.9) {
        const wu = (w.x - eF.p[0]) * eF.tx + (w.y - eF.p[1]) * eF.ty;
        if (esc.spans.some(([a, c]) => wu > a - w.w / 2 - 0.3 && wu < c + w.w / 2 + 0.3)) continue;
      }
      const T = [-w.ny, w.nx], ang = Math.atan2(-T[1], T[0]), cx = w.x + w.nx * 0.1, cy = w.y + w.ny * 0.1, k = col(rng() < 0.75 ? 0xe2e0da : 0xc8c6c0);
      foldGeo(geo, cx, cy).box(cx, bottom + 0.21, -cy, 0.31, 0.2, 0.3, ang, k);
      cityRec({ k: 'winac', x: w.x, y: w.y, z: bottom, t: T, n: [w.nx, w.ny], ww: w.w, col: k, s: Math.floor(rng() * 1000) });
      n++;
    }
  }
  // Rooftop units on a flat roof (feature 'ac-units'): one to four packaged units squared to the
  // roof's longest edge, each on its curb, clear of the parapet, a penthouse or a water tower.
  function roofUnits(geo, b, r, poly, z) {
    const rng = B.rng(b.seed, 'rtu'), area = Math.abs(P.area(poly)), c0 = P.centroid(poly);
    let n = Math.max(1, Math.min(4, Math.round(area / 320)));
    const middle = r.features.includes('penthouse') || r.features.includes('water-tower');
    let best = 0, tx = 1, ty = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]);
      if (l > best) (best = l), (tx = (q[0] - a[0]) / l), (ty = (q[1] - a[1]) / l);
    }
    const ring = [...poly, poly[0]], bb = G.bbox(poly), units = [];
    for (let t = 0; t < 40 && units.length < n; t++) {
      const x = bb[0] + rng() * (bb[2] - bb[0]), y = bb[1] + rng() * (bb[3] - bb[1]);
      if (!G.pointInPoly(poly, x, y) || G.nearestOnPoly(ring, x, y).d < 2.0) continue;
      if (middle && Math.hypot(x - c0[0], y - c0[1]) < 6) continue;
      if (units.some((u) => Math.hypot(u[0] - x, u[1] - y) < 2.8)) continue;
      units.push([x, y]);
    }
    if (!units.length && !middle && G.pointInPoly(poly, c0[0], c0[1]) && G.nearestOnPoly(ring, c0[0], c0[1]).d > 1.3) units.push(c0);
    const ang = Math.atan2(-ty, tx), K = [0xa8aca8, 0xb8b4a8, 0x9aa0a6, 0xc4c2bc];
    for (const [x, y] of units) {
      const kind = rng() < 0.3 ? 'cond' : 'pkg', k = col(K[Math.floor(rng() * K.length)]), fg = foldGeo(geo, x, y);
      fg.box(x, z + 0.08, -y, 0.95, 0.08, 0.68, ang, col(0x4a4c4e)); // the curb
      fg.box(x, z + 0.16 + 0.45, -y, kind === 'cond' ? 0.6 : 0.85, 0.45, 0.6, ang, k);
      cityRec({ k: 'rtu', x, y, z, t: [tx, ty], n: [-ty, tx], kind, col: k, s: Math.floor(rng() * 1000) });
    }
  }
  // The old low city's fronts (tky-shitamachi), dressed once the doors are drawn (wins from `from`):
  // a shop's noren (feature 'noren'), a short split cloth hung on a rod across the top of its door;
  // an izakaya's red paper lanterns (feature 'chochin') on brackets either side of it; and pots of
  // plants (feature 'roji-pots') out on the lane along the front wall, clear of the doors, where the
  // house stands at its lot line (a house set back has a front garden instead, garden.js).
  const NOREN = [0x24344a, 0x24344a, 0x5a3a26, 0x8a2a20, 0x2a2620, 0xe8e0cc];
  function shitamachiFront(geo, b, r, fp, wins, from, z0, zG) {
    const feats = r.features, noren = feats.includes('noren'), chochin = feats.includes('chochin'), pots = feats.includes('roji-pots');
    if (!noren && !chochin && !pots) return;
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const F = wallFrame(geo, fp, fi), rng = B.rng(b.seed, 'shitamachi-front');
    const doors = [];
    for (let i = from; i < wins.length; i++) {
      const w = wins[i], role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      if (role < 1.45 || role > 2.45 || Math.abs(w.z - w.h / 2 - z0) > 0.35 || w.nx * F.nx + w.ny * F.ny < 0.9) continue;
      doors.push({ u: (w.x - F.p[0]) * F.tx + (w.y - F.p[1]) * F.ty, w: w.w, top: w.z + w.h / 2 });
    }
    // (a shop's glass front may have no door of its own drawn: the middle of the front)
    if (!doors.length) doors.push({ u: F.len / 2, w: Math.min(1.8, F.len - 1), top: z0 + 2.3 });
    doors.sort((p, q) => Math.abs(p.u - F.len / 2) - Math.abs(q.u - F.len / 2));
    const dr = doors[0], cloth = col(NOREN[Math.floor(rng() * NOREN.length)]), rod = col(0x3a2e24);
    if (noren) {
      const hw = Math.min(F.len / 2 - 0.15, dr.w / 2 + 0.15), zt = dr.top + 0.12, h = 0.55, n = hw > 0.8 ? 3 : 2, pw = (2 * hw - (n - 1) * 0.04) / n;
      F.box(dr.u, 0.16, zt + 0.03, hw + 0.08, 0.025, 0.025, rod);
      for (let k = 0; k < n; k++) F.box(dr.u - hw + pw / 2 + k * (pw + 0.04), 0.15, zt - h / 2, pw / 2, h / 2, 0.008, cloth);
    }
    if (chochin && !lowDetail) {
      const red = col(0xc8302a), cap = col(0x1e1f21);
      for (const sd of [-1, 1]) {
        const u = dr.u + sd * (dr.w / 2 + 0.38);
        if (u < 0.25 || u > F.len - 0.25) continue;
        // (under a restaurant's fabric awning, if it has one: it slopes from up to 3.1 m at the wall
        // to 0.7 m lower 1.2 m out)
        const zA = z0 + (awningZ.has(r) ? awningZ.get(r) : Math.min((r.floorHeight || (B.type(b.buildingType) || {}).floorHeight || 3.2) - 0.35, 3.1)), zt = feats.includes('awnings') ? Math.min(dr.top + 0.2, zA - 0.5) : dr.top + 0.2;
        F.box(u, 0.2, zt, 0.025, 0.025, 0.2, rod); // the bracket out from the wall
        const c = F.at(u, 0.36);
        cyl(geo, c[0], c[1], zt - 0.72, zt - 0.62, 0.13, 10, cap);
        cyl(geo, c[0], c[1], zt - 0.62, zt - 0.1, 0.19, 10, red, red);
        cyl(geo, c[0], c[1], zt - 0.1, zt - 0.02, 0.13, 10, cap);
      }
    }
    if (pots && !lowDetail && !feats.includes('vending')) {
      const dress = MB.furniture && MB.furniture.dress(b);
      const mid = F.at(F.len / 2, 0.01);
      if ((dress && dress.bikes) || roomOut(b, mid[0], mid[1], F.nx, F.ny, 0.2) > 1.0) return;
      const POT = [0xa85a3a, 0xa85a3a, 0x8a4a32, 0x3a6aa8, 0xe8e6e0, 0x5a5e62], LEAF = [0x3f6a35, 0x2f5a2e, 0x4f7a3a, 0x5a8a45];
      for (let u = 0.3 + rng() * 0.3; u < F.len - 0.3; u += 0.42 + rng() * 0.4) {
        if (doors.some((q) => Math.abs(u - q.u) < q.w / 2 + 0.45)) continue;
        if (rng() < 0.25) continue;
        const pr = 0.11 + rng() * 0.1, ph = 0.2 + rng() * 0.22, c = F.at(u, 0.22 + rng() * 0.08), box = rng() < 0.25;
        const pk = col(POT[Math.floor(rng() * POT.length)]), lk = col(LEAF[Math.floor(rng() * LEAF.length)]);
        if (box) F.box(u, 0.25, zG - 0.02 + ph / 2, pr * 1.6, ph / 2, pr, pk); // a styrofoam box of greens
        else cyl(geo, c[0], c[1], zG - 0.02, zG - 0.02 + ph, pr, 8, pk);
        const lh = 0.15 + rng() * (rng() < 0.2 ? 0.9 : 0.35);
        cyl(geo, c[0], c[1], zG - 0.02 + ph, zG - 0.02 + ph + lh, pr * (box ? 1.5 : 1.25), 6, lk, shadeRgb(lk, 1.15));
      }
    }
  }
  // A steel drying deck on the roof (feature 'drying-deck', monohoshi-dai): a slatted platform on
  // four legs over the front of the roof, a rail round it, two laundry poles with washing on most
  // days. Stands a little higher than the roof under it (ridge along the front or across it).
  function dryingDeck(geo, b, r, fp, top) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const steel = col(0x9a9ea2), F = wallFrame(geo, fp, fi, steel), rng = B.rng(b.seed, 'drying-deck');
    if (F.len < 3.4) return;
    const flat = B.flatRoof(r.roof), hu = Math.min(1.4, F.len / 2 - 0.35), uc = F.len / 2, d0 = -0.9, d1 = -2.6, dm = (d0 + d1) / 2, hd = (d0 - d1) / 2;
    const zd = top + (flat ? 0.9 : Math.max(1.7, F.len * 0.25 + 0.4));
    F.box(uc, dm, zd, hu, 0.04, hd); // the deck
    for (const su of [-1, 1]) for (const dd of [d0, d1]) F.box(uc + su * (hu - 0.04), dd, (top - 0.15 + zd) / 2, 0.035, (zd - top + 0.15) / 2, 0.035); // its legs
    for (const su of [-1, 1]) for (const dd of [d0, d1]) F.box(uc + su * (hu - 0.04), dd, zd + 0.48, 0.02, 0.45, 0.02); // rail posts
    for (const dd of [d0, d1]) F.box(uc, dd, zd + 0.92, hu, 0.02, 0.02); // the rails
    for (const su of [-1, 1]) F.box(uc + su * (hu - 0.04), dm, zd + 0.92, 0.02, 0.02, hd);
    if (lowDetail) return;
    // two laundry poles, each on a pair of stands at its ends, washing on most days (the close level
    // hangs its own: close-props.js laundry with stands)
    const CLOTH = [0xf2f0ea, 0xf2f0ea, 0x8fb0d0, 0xe8b0b8, 0xd8c070, 0x5a6a8a, 0xb8d0a8], zp = zd + 1.55;
    for (const [k, dd] of [[0, dm + 0.35], [1, dm - 0.35]]) {
      const mc = F.at(uc, dd), g = foldGeo(geo, mc[0], mc[1]), fb = frameBox(g, F);
      fb(uc, dd, zp, hu + 0.1, 0.015, 0.015, col(0xc9ccd0)); // the pole
      for (const su of [-1, 1]) fb(uc + su * (hu - 0.04), dd, (zd + zp) / 2, 0.018, (zp - zd) / 2, 0.018, steel); // its stands
      const items = [];
      if (rng() >= 0.3) for (let u = uc - hu + 0.2; u < uc + hu - 0.3; u += 0.45 + rng() * 0.3) {
        const w = 0.3 + rng() * 0.2, h = 0.4 + rng() * 0.35, kk = col(CLOTH[(k * 3 + Math.floor(rng() * CLOTH.length)) % CLOTH.length]);
        fb(u + w / 2, dd, zp - h / 2, w / 2, h / 2, 0.006, kk);
        items.push({ u: u + w / 2, w: w / 2, h, k: kk });
      }
      cityRec({ k: 'laundry', x: mc[0], y: mc[1], a: F.at(0, 0), t: [F.tx, F.ty], n: [F.nx, F.ny], d: dd, zp, ua: uc - hu + 0.04, ub: uc + hu - 0.04, zc: zp + 0.1, items, rail: steel, stand: zd + 0.04 });
    }
  }
  // ---- Okinawa (OKINAWA_PACKS_PLAN.md phase 1) -------------------------------------------------
  // A flat roof's frame: its middle, the front and side directions, how far it runs each way, and
  // whether a point stands on it clear of the edge by m metres.
  function roofFrame(poly, fd0) {
    const c = P.centroid(poly), fd = fd0 && (fd0[0] || fd0[1]) ? fd0 : [0, 1], sd = [-fd[1], fd[0]];
    let f0 = Infinity, f1 = -Infinity, s0 = Infinity, s1 = -Infinity;
    for (const p of poly) {
      const f = (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1], s = (p[0] - c[0]) * sd[0] + (p[1] - c[1]) * sd[1];
      f0 = Math.min(f0, f); f1 = Math.max(f1, f); s0 = Math.min(s0, s); s1 = Math.max(s1, s);
    }
    const at = (f, s) => [c[0] + fd[0] * f + sd[0] * s, c[1] + fd[1] * f + sd[1] * s];
    const on = (q, m) => [[m, 0], [-m, 0], [0, m], [0, -m], [m * 0.7, m * 0.7], [-m * 0.7, m * 0.7], [m * 0.7, -m * 0.7], [-m * 0.7, -m * 0.7]].every(([a, b2]) => G.pointInPoly(poly, q[0] + a, q[1] + b2));
    const ang = Math.atan2(-sd[1], sd[0]); // (a box turned with the roof: its x along the side direction)
    return { c, fd, sd, f0, f1, s0, s1, at, on, ang };
  }
  const TANK_K = [{ v: 0xc9cdd0, w: 3 }, { v: 0xe8ebe8, w: 2 }, { v: 0x3f6fa8, w: 1.5 }, { v: 0xd8d0b0, w: 0.5 }];
  // One water tank (feature 'roof-tank'): an upright cylinder (stainless or fibreglass, white or
  // blue) with a domed lid, on a steel angle stand, a pipe down from its foot. Returns its top.
  function waterTank(geo, x, y, z, rad, h, stand, k, ang) {
    const steel = col(0x6a6e72);
    for (let a = 0; a < 4; a++) {
      const ox = Math.cos(ang + a * 1.571 + 0.785) * rad * 0.8, oy = Math.sin(ang + a * 1.571 + 0.785) * rad * 0.8;
      geo.box(x + ox, z + stand / 2, -(y + oy), 0.035, stand / 2, 0.035, ang, steel);
    }
    geo.box(x, z + stand - 0.04, -y, rad * 0.95, 0.04, rad * 0.95, ang, steel); // the stand's top frame
    const zt = z + stand;
    cyl(geo, x, y, zt, zt + h, rad, 12, k, null);
    if (!lowDetail) for (const f of [0.3, 0.68]) cyl(geo, x, y, zt + h * f, zt + h * f + 0.05, rad + 0.015, 12, shadeRgb(k, 0.9), null); // the seams
    cyl(geo, x, y, zt + h, zt + h + rad * 0.22, rad * 0.98, 12, shadeRgb(k, 1.04), shadeRgb(k, 1.08)); // the lid
    cyl(geo, x, y, zt + h + rad * 0.22, zt + h + rad * 0.32, rad * 0.25, 8, shadeRgb(k, 0.95), shadeRgb(k, 0.95)); // its cap
    if (!lowDetail) geo.box(x + Math.cos(ang) * rad * 0.6, z + (stand + 0.15) / 2, -(y + Math.sin(ang) * rad * 0.6), 0.03, (stand + 0.15) / 2, 0.03, ang, col(0x9a9ea2)); // the pipe
    cityRec({ k: 'tank', x, y, z: zt, rad, h, col: k });
    return zt + h + rad * 0.32;
  }
  // The things on an Okinawan flat roof: the water tanks (feature 'roof-tank') at the back, the
  // stair hut, rail, laundry poles and pots of a roof used as a terrace (feature 'roof-terrace'),
  // rebar left sticking up from the columns for the next storey (feature 'rebar-stubs'), a shisa
  // on the parapet over the front (feature 'shisa'). zr: the roof deck; zl: the parapet's top.
  // Returns the highest point drawn.
  function okinawaRoof(geo, b, r, poly, zr, zl, wallCol) {
    const F = (f) => r.features.includes(f), type = B.type(b.buildingType) || {}, fr = roofFrame(poly, r.frontDir);
    const rng = B.rng(b.seed, 'oki-roof');
    let peak = zl;
    const box = (f, s, z, hs, hz, hf, k) => { const q = fr.at(f, s); geo.box(q[0], z, -q[1], hs, hz, hf, fr.ang, k); };
    // the stair hut: a concrete box at a back corner with a steel door toward the front
    let hut = null;
    if (F('roof-terrace') && fr.f1 - fr.f0 > 6 && fr.s1 - fr.s0 > 5) {
      const hs = 1.15, hf = 1.25, hh = 2.3, f = fr.f0 + hf + 0.35, s = rng() < 0.5 ? fr.s0 + hs + 0.35 : fr.s1 - hs - 0.35;
      if (fr.on(fr.at(f, s), 0.3)) {
        hut = { f, s, hs, hf, top: zr + hh };
        box(f, s, zr + hh / 2, hs, hh / 2, hf, wallCol);
        box(f, s, zr + hh + 0.06, hs + 0.08, 0.06, hf + 0.08, shadeRgb(wallCol, 0.9));
        box(f + hf + 0.01, s, zr + 1.0, 0.42, 1.0, 0.02, col(0x8a8e92)); // the door
        peak = Math.max(peak, zr + hh + 0.12);
      }
      // a pipe rail round a low parapet
      if (zl - zr < 0.9 && !lowDetail) {
        const rail = col(0xb9bcbf), zt = zr + 1.1;
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (L < 0.5) continue;
          beam(geo, [p[0], p[1], zt], [q[0], q[1], zt], 0.04, 0.04, rail);
          for (let j = 0, m = Math.max(1, Math.round(L / 1.8)); j < m; j++) { const u = j / m; beam(geo, [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, zl], [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, zt], 0.03, 0.03, rail); }
        }
      }
      // two laundry stands across the middle, washing on most days; pots along the front
      if (!lowDetail) {
        const CLOTH = [0xf2f0ea, 0xf2f0ea, 0x8fb0d0, 0xe8b0b8, 0xd8c070, 0x5a6a8a, 0xb8d0a8], pole = col(0xc9ccd0), hw = Math.min(1.6, (fr.s1 - fr.s0) / 2 - 1);
        const fm = (fr.f0 + fr.f1) / 2 + 0.6;
        if (hw > 0.8) {
          for (const ss of [-hw, hw]) box(fm, ss, zr + 0.85, 0.03, 0.85, 0.03, pole);
          box(fm, 0, zr + 1.65, hw, 0.015, 0.015, pole);
          if (rng() < 0.75) for (let s = -hw + 0.2; s < hw - 0.3; s += 0.42 + rng() * 0.3) {
            const w = 0.3 + rng() * 0.2, h = 0.4 + rng() * 0.35;
            box(fm, s + w / 2, zr + 1.65 - h / 2, w / 2, h / 2, 0.006, col(CLOTH[Math.floor(rng() * CLOTH.length)]));
          }
        }
        for (let s = fr.s0 + 0.6; s < fr.s1 - 0.6; s += 0.7 + rng() * 0.9) {
          const q = fr.at(fr.f1 - 0.45, s);
          if (!fr.on(q, 0.2)) continue;
          cyl(geo, q[0], q[1], zr, zr + 0.3, 0.16, 8, col(rng() < 0.6 ? 0xa8583c : 0x5a5e62), null);
          cyl(geo, q[0], q[1], zr + 0.3, zr + 0.65 + rng() * 0.4, 0.22, 7, col(rng() < 0.3 ? 0x4a7a3c : 0x3a6a36), col(0x4a8040));
        }
      }
    }
    // the water tanks: one to three in a row along the back, or up on the stair hut's roof
    if (F('roof-tank')) {
      const tk = Array.isArray(type.tanks) ? type.tanks : [1, 2], n = tk[0] + Math.floor(rng() * (tk[1] - tk[0] + 1));
      const k = col(B.pick(rng, TANK_K)), rad = 0.5 + rng() * 0.25, h = 1.1 + rng() * 0.5;
      if (hut && rng() < 0.55) {
        peak = Math.max(peak, waterTank(geo, ...fr.at(hut.f, hut.s), hut.top + 0.12, Math.min(rad, hut.hs - 0.1), h, 0.35, k, fr.ang));
      } else {
        const side = hut ? (hut.s < 0 ? 1 : -1) : rng() < 0.5 ? 1 : -1;
        let s = side > 0 ? fr.s1 - rad - 0.45 : fr.s0 + rad + 0.45;
        const f = fr.f0 + rad + 0.45;
        for (let i = 0, put = 0; i < n + 2 && put < n; i++, s -= side * (2 * rad + 0.35)) {
          const q = fr.at(f, s);
          if (!fr.on(q, rad + 0.25)) continue;
          if (hut && Math.abs(s - hut.s) < hut.hs + rad + 0.3 && Math.abs(f - hut.f) < hut.hf + rad + 0.3) continue;
          peak = Math.max(peak, waterTank(geo, q[0], q[1], zr + 0.1, rad, h, 0.7 + rng() * 0.5, k, fr.ang));
          put++;
        }
      }
    }
    // rebar stubs: clusters of four rusty bars up from the parapet at the corners and every few
    // metres along the walls (where the columns are)
    if (F('rebar-stubs') && !lowDetail) {
      const rust = col(0x6a4632), rr = B.rng(b.seed, 'rebar');
      const stub = (x, y) => {
        for (const [a, c] of [[-0.09, -0.09], [0.09, -0.09], [0.09, 0.09], [-0.09, 0.09]]) {
          const h = 0.45 + rr() * 0.5;
          geo.box(x + a, zl + h / 2, -(y + c), 0.012, h / 2, 0.012, 0, rust);
        }
      };
      const pc = P.centroid(poly), pts = poly.map((p) => { const dx = pc[0] - p[0], dy = pc[1] - p[1], l = Math.hypot(dx, dy) || 1; return [p[0] + (dx / l) * 0.25, p[1] + (dy / l) * 0.25]; });
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        stub(p[0], p[1]);
        for (let j = 1, m = Math.floor(L / 3.8); j <= m; j++) if (L / (m + 1) > 2.5) stub(p[0] + ((q[0] - p[0]) * j) / (m + 1), p[1] + ((q[1] - p[1]) * j) / (m + 1));
      }
      peak = Math.max(peak, zl + 1.0);
    }
    // a shisa on the parapet over the front, at its middle
    if (F('shisa')) {
      const q = fr.at(fr.f1 - 0.12, (rng() - 0.5) * (fr.s1 - fr.s0) * 0.3);
      shisaGeo(geo, q[0], q[1], zl, fr.fd, 0.42, B.rng(b.seed, 'shisa'));
    }
    return peak;
  }
  const SHISA_K = [{ v: 0xb0583a, w: 4 }, { v: 0xc08a3a, w: 1.5 }, { v: 0x8e8b84, w: 1.5 }, { v: 0x4a5a6a, w: 0.8 }, { v: 0xe0d8c8, w: 0.6 }];
  // A shisa: a squat clay lion sitting up on a little plinth, its big head turned out (fd), a mane
  // and a curled tail; s its height in metres. Glazed terracotta most often, ochre, grey stone.
  function shisaGeo(geo, x, y, z, fd, s, rng, k0) {
    const k = k0 != null ? k0 : col(B.pick(rng, SHISA_K)), dk = shadeRgb(k, 0.78), ang = Math.atan2(-fd[1], fd[0]);
    const P3 = (f, sd, zz) => [x + fd[0] * f - fd[1] * sd, y + fd[1] * f + fd[0] * sd, zz];
    const bx = (f, sd, zz, hf, hs, hz, kk) => { const q = P3(f, sd, zz); geo.box(q[0], q[2], -q[1], hf, hz, hs, ang, kk); };
    bx(0, 0, z + s * 0.06, s * 0.3, s * 0.26, s * 0.06, shadeRgb(k, 0.9)); // the plinth
    bx(-s * 0.05, 0, z + s * 0.32, s * 0.22, s * 0.18, s * 0.2, k); // the body, sitting up
    bx(s * 0.12, 0, z + s * 0.68, s * 0.2, s * 0.22, s * 0.18, k); // the head
    bx(s * 0.08, 0, z + s * 0.7, s * 0.16, s * 0.27, s * 0.2, dk); // the mane round it
    bx(s * 0.3, 0, z + s * 0.6, s * 0.05, s * 0.14, s * 0.05, shadeRgb(k, 0.55)); // the mouth
    bx(-s * 0.26, 0, z + s * 0.52, s * 0.06, s * 0.08, s * 0.1, dk); // the tail curled up the back
    for (const sd of [-1, 1]) bx(s * 0.16, sd * s * 0.12, z + s * 0.22, s * 0.07, s * 0.05, s * 0.14, k); // the forelegs
    cityRec({ k: 'shisa', x, y, z, fd, s, col: k });
  }
  // A shisa up on a pitched roof (feature 'shisa' on tile): on the ridge's middle, facing the front.
  function ridgeShisa(geo, b, r, roofPoly, peak) {
    const c = r.ridge ? [(r.ridge[0][0] + r.ridge[1][0]) / 2, (r.ridge[0][1] + r.ridge[1][1]) / 2] : P.centroid(roofPoly);
    shisaGeo(geo, c[0], c[1], peak - 0.05, r.frontDir && (r.frontDir[0] || r.frontDir[1]) ? r.frontDir : [0, 1], 0.5, B.rng(b.seed, 'shisa'));
  }
  // A tank on a steel stand on the ground behind a house with a pitched roof (feature 'roof-tank'
  // where there is no flat roof to stand it on): against the back wall, near one end.
  function groundTank(geo, b, r, fp) {
    const fd = r.frontDir || [0, 1];
    let bi = -1, best = 0.2;
    for (let i = 0; i < fp.length; i++) {
      const p = fp[i], q = fp[(i + 1) % fp.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, d = -(nx * fd[0] + ny * fd[1]);
      if (d > best && L > 3) { best = d; bi = i; }
    }
    if (bi < 0) return;
    const rng = B.rng(b.seed, 'oki-roof'), F = wallFrame(null, fp, bi), u = rng() < 0.5 ? 1.2 : F.len - 1.2, rad = 0.55 + rng() * 0.15, q = F.at(u, rad + 0.25);
    waterTank(geo, q[0], q[1], meshGroundAt(q[0], q[1]) - 0.02, rad, 1.2 + rng() * 0.3, 1.5 + rng() * 0.5, col(B.pick(rng, TANK_K)), F.ang);
  }
  // Where a ground tank stands (groundTank, the same rolls), for the yard to keep clear: its middle
  // and radius; null without one.
  V3.groundTank = function (b) {
    const r = b && b.resolved;
    if (!r || !r.footprint || !(r.features || []).includes('roof-tank') || B.flatRoof(r.roof)) return null;
    const fp = ccw(r.footprint), fd = r.frontDir || [0, 1];
    let bi = -1, best = 0.2;
    for (let i = 0; i < fp.length; i++) {
      const p = fp[i], q = fp[(i + 1) % fp.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, d = -(nx * fd[0] + ny * fd[1]);
      if (d > best && L > 3) { best = d; bi = i; }
    }
    if (bi < 0) return null;
    const rng = B.rng(b.seed, 'oki-roof'), F = wallFrame(null, fp, bi), u = rng() < 0.5 ? 1.2 : F.len - 1.2, rad = 0.55 + rng() * 0.15, q = F.at(u, rad + 0.25);
    return { x: q[0], y: q[1], r: rad + 0.15 };
  };
  // A panel of breeze blocks (hana-block): a frame of block webs every 0.2 m over a dark backing,
  // u0..u1 along a wall frame, d out from the wall, z0..z1. Far off, a pale pattern panel.
  function hanaPanel(F, u0, u1, d, z0, z1, k) {
    const W = (u1 - u0) / 2, H = (z1 - z0) / 2, um = (u0 + u1) / 2, zm = (z0 + z1) / 2;
    F.box(um, d - 0.06, zm, W, H, 0.01, col(0x2a2c2e)); // the dark behind
    for (const zz of [z0, z1]) F.box(um, d, zz, W + 0.04, 0.05, 0.09, k); // frame top and foot
    for (const uu of [u0, u1]) F.box(uu, d, zm, 0.05, H, 0.09, k); // and sides
    if (lowDetail) { F.box(um, d, zm, W, H, 0.02, shadeRgb(k, 0.82)); return; }
    const nu = Math.max(2, Math.round((u1 - u0) / 0.2)), nz = Math.max(2, Math.round((z1 - z0) / 0.2));
    for (let i = 1; i < nu; i++) F.box(u0 + ((u1 - u0) * i) / nu, d, zm, 0.02, H, 0.08, k);
    for (let j = 1; j < nz; j++) F.box(um, d, z0 + ((z1 - z0) * j) / nz, W, 0.02, 0.08, k);
  }
  // The breeze-block screens on an Okinawan front (feature 'hana-block'): over the stair bay at
  // one end of the front, a screen the height of the upper floors, standing off the wall; and on a
  // flat roof a band of it along the parapet's front. (An outside stair's screen is its own.)
  function hanaScreens(geo, b, r, fp, z0, fh, top, wallCol) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const F = wallFrame(geo, fp, fi, wallCol), rng = B.rng(b.seed, 'hana-block'), k = shadeRgb(wallCol, 1.04);
    if (F.len < 6) return;
    if (r.floors >= 2 && !r.features.includes('outside-stair')) {
      const w = U.clamp(F.len * 0.22, 1.6, 2.8), left = rng() < 0.5, u0 = left ? 0.5 : F.len - 0.5 - w;
      hanaPanel(F, u0, u0 + w, 0.12, z0 + fh * 0.9, Math.min(top - 0.3, z0 + fh * r.floors - 0.3), k);
      cityRec({ k: 'hana', ...mid2(F.at(u0, 0.12), F.at(u0 + w, 0.12)), a: F.at(u0, 0.12), b: F.at(u0 + w, 0.12), z0: z0 + fh * 0.9, z1: Math.min(top - 0.3, z0 + fh * r.floors - 0.3), n: [F.nx, F.ny], col: k });
    }
    // a parapet's front: a stretch of it in breeze block
    if (r.roof === 'parapet') {
      const a = F.len * 0.25, c = F.len * 0.75;
      hanaPanel(F, a, c, 0.03, top + 0.25, top + 0.95, k);
      cityRec({ k: 'hana', ...mid2(F.at(a, 0.03), F.at(c, 0.03)), a: F.at(a, 0.03), b: F.at(c, 0.03), z0: top + 0.25, z1: top + 0.95, n: [F.nx, F.ny], col: k });
    }
  }
  // A main street's canopy (feature 'sidewalk-canopy', Naha): a concrete slab cantilevered 2.4 m out
  // over the pavement the length of the front at the first floor's line, a fascia band at its
  // edge and a row of lights in its soffit; the shop signs stay under it, the blade signs above.
  function sidewalkCanopy(geo, b, r, fp, z0, fh, wallCol) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const F = wallFrame(geo, fp, fi, shadeRgb(wallCol, 0.96)), D = 2.4, zb = z0 + fh - 0.1, zt = z0 + fh + 0.15;
    if (F.len < 3) return;
    F.box(F.len / 2, D / 2, (zb + zt) / 2, F.len / 2, (zt - zb) / 2, D / 2);
    F.box(F.len / 2, D - 0.04, zb + 0.02, F.len / 2, 0.22, 0.05, shadeRgb(wallCol, 0.82)); // the fascia
    if (!lowDetail) for (let u = 1; u < F.len - 0.5; u += 2.2) F.box(u, D * 0.55, zb - 0.01, 0.25, 0.01, 0.08, col(0xf4f0e0)); // soffit lights
    cityRec({ k: 'canopy', ...mid2(F.at(0, 0), F.at(F.len, 0)), a: F.at(0, 0), b: F.at(F.len, 0), d: D, zb, zt, n: [F.nx, F.ny], col: shadeRgb(wallCol, 0.96) });
  }
  // Okinawan modernism's sun screens (r.sunScreen): 'fins' an egg-crate of deep concrete fins up
  // every long wall above the ground floor, an eyebrow slab at each floor; 'hana-block' a skin of
  // breeze block standing 0.6 m off the front from the first floor to the roof, tied back at its ends.
  function sunScreen(geo, b, r, fp, z0, fh, top, wallCol) {
    const k = shadeRgb(wallCol, 1.03), zt = Math.min(top - 0.1, z0 + fh * r.floors - 0.05);
    if (r.floors < 2 || zt < z0 + fh + 1) return;
    if (r.sunScreen === 'hana-block') {
      const fi = frontWallOf(fp, r.frontDir);
      if (fi < 0) return;
      const F = wallFrame(geo, fp, fi, k);
      if (F.len < 5) return;
      hanaPanel(F, 0.3, F.len - 0.3, 0.6, z0 + fh, zt, k);
      for (const u of [0.3, F.len - 0.3]) F.box(u, 0.3, (z0 + fh + zt) / 2, 0.06, (zt - z0 - fh) / 2, 0.3, k);
      for (let f = 1; f < r.floors; f++) F.box(F.len / 2, 0.3, z0 + f * fh - 0.05, F.len / 2 - 0.3, 0.06, 0.3, k); // ties at each floor
      cityRec({ k: 'hana', ...mid2(F.at(0.3, 0.6), F.at(F.len - 0.3, 0.6)), a: F.at(0.3, 0.6), b: F.at(F.len - 0.3, 0.6), z0: z0 + fh, z1: zt, n: [F.nx, F.ny], col: k });
      return;
    }
    const sb = (B.type(b.buildingType) || {}).setbacks || {}, fd = r.frontDir || [0, 1];
    for (let i = 0; i < fp.length; i++) {
      const F = wallFrame(geo, fp, i, k), dn = F.nx * fd[0] + F.ny * fd[1];
      if (F.len < 4) continue;
      if (dn < 0.7 && (dn < -0.7 ? (sb.rear || 0) < 1.2 : (sb.side || 0) < 1.2)) continue; // (not into a neighbour's wall)
      const n = Math.max(2, Math.round(F.len / 1.4));
      for (let j = 0; j <= n; j++) F.box(0.06 + ((F.len - 0.12) * j) / n, 0.28, (z0 + fh + zt) / 2, 0.06, (zt - z0 - fh) / 2, 0.28);
      for (let f = 1; f <= r.floors; f++) { const z = Math.min(zt, z0 + f * fh - 0.05); F.box(F.len / 2, 0.28, z, F.len / 2, 0.06, 0.28); }
    }
  }
  // An open concrete stair up the front corner of an Okinawan block (feature 'outside-stair'): a
  // tower 2.6 m along the front and 1.9 m out, a half landing and a landing at every floor, the
  // flights showing through a screen of breeze blocks on the street face and solid at the side.
  function outsideStair(geo, b, r, fp, z0, fh, top, zG, wallCol) {
    const g = V3.outsideStair(b);
    if (!g) return;
    const F = wallFrame(geo, fp, g.fi, wallCol), k = wallCol, slab = shadeRgb(wallCol, 0.86), ua = g.u0, ub = g.u1, um = (ua + ub) / 2, D = g.reach, zt = Math.min(top, z0 + fh * r.floors);
    // the side and the corner posts, solid
    F.box(g.left ? ua : ub, D / 2, (zG + zt) / 2, 0.08, (zt - zG) / 2, D / 2, k);
    F.box(g.left ? ub : ua, D - 0.08, (zG + zt) / 2, 0.08, (zt - zG) / 2, 0.08, k);
    for (let f = 1; f < r.floors; f++) {
      const zf = z0 + f * fh;
      if (zf > zt - 0.5) break;
      F.box(um, D / 2, zf - 0.08, (ub - ua) / 2, 0.08, D / 2, slab); // the landing at the floor
      F.box(um, D / 2, zf - fh / 2 - 0.08, (ub - ua) / 2, 0.08, 0.45, slab); // the half landing at the front
      if (!lowDetail) {
        // the two flights, as sloped slabs either side of the middle
        const lo = zf - fh, hf = zf - fh / 2;
        for (const [d0, d1, za, zb] of [[0.2, D - 0.95, lo, hf], [D - 0.95, 0.2, hf, zf]]) {
          const s = (za === lo) === g.left ? [ua + 0.1, um - 0.02] : [um + 0.02, ub - 0.1];
          const P3 = (u, d, z) => { const q = F.at(u, d); return [q[0], z, -q[1]]; };
          geo.quad(P3(s[0], d0, za), P3(s[1], d0, za), P3(s[1], d1, zb), P3(s[0], d1, zb), slab);
        }
      }
    }
    F.box(um, D / 2, zt + 0.06, (ub - ua) / 2 + 0.06, 0.08, D / 2 + 0.06, shadeRgb(k, 0.92)); // its roof
    hanaPanel(F, ua + 0.1, ub - 0.1, D, z0 + 0.9, zt - 0.2, shadeRgb(k, 1.04));
    cityRec({ k: 'hana', ...mid2(F.at(ua + 0.1, D), F.at(ub - 0.1, D)), a: F.at(ua + 0.1, D), b: F.at(ub - 0.1, D), z0: z0 + 0.9, z1: zt - 0.2, n: [F.nx, F.ny], col: shadeRgb(k, 1.04) });
  }
  // Where an outside stair stands (the front wall's index, its stretch along it, which end, how far
  // out), for the yard and the cars to keep clear; null without one.
  // The amahaji (feature 'amahaji', the villages): a deep eave of red tile along the front on timber
  // posts, 1.8 m out, its low edge at 2.3 m, a beam along the posts; no post in front of the door.
  V3.AMAHAJI = 1.8;
  function amahaji(geo, b, r, fp, z0, fh) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const timber = col(0x4a3a2c), tile = r.roofMaterial === 'ryukyu-tile' && r.roofColor ? col(r.roofColor) : col(0xb5482f), F = wallFrame(geo, fp, fi, timber), D = V3.AMAHAJI;
    if (F.len < 4) return;
    const zHi = z0 + Math.min(fh, 3.2) - 0.15, zLo = z0 + 2.3, dr = (V3.doors ? V3.doors(b) : []).find((d) => d.nx * F.nx + d.ny * F.ny > 0.7);
    const du = dr ? (dr.x - F.p[0]) * F.tx + (dr.y - F.p[1]) * F.ty : null;
    const n = Math.max(2, Math.round(F.len / 1.8));
    for (let i = 0; i <= n; i++) {
      const u = 0.15 + ((F.len - 0.3) * i) / n;
      if (du != null && Math.abs(u - du) < 0.9) continue;
      F.box(u, D - 0.15, (z0 + zLo) / 2, 0.07, (zLo - z0) / 2, 0.07, timber); // a post
    }
    F.box(F.len / 2, D - 0.15, zLo + 0.08, F.len / 2, 0.08, 0.07, timber); // the beam along the posts
    const P = (u, d, z) => { const q = F.at(u, d); return w3(q[0], q[1], z); };
    geo.quad(P(-0.2, 0, zHi), P(F.len + 0.2, 0, zHi), P(F.len + 0.2, D + 0.2, zLo), P(-0.2, D + 0.2, zLo), tile);
    geo.quad(P(-0.2, 0, zHi - 0.06), P(-0.2, D + 0.2, zLo - 0.06), P(F.len + 0.2, D + 0.2, zLo - 0.06), P(F.len + 0.2, 0, zHi - 0.06), shadeRgb(timber, 1.2)); // the soffit boards
    for (let u = 0.6; u < F.len; u += 1.2) { beam(geo, [F.at(u, 0)[0], F.at(u, 0)[1], zHi + 0.03], [F.at(u, D + 0.2)[0], F.at(u, D + 0.2)[1], zLo + 0.03], 0.07, 0.05, col(0xe8e4dc)); } // white mortar ribs
    cityRec({ k: 'amahaji', ...mid2(F.at(0, 0), F.at(F.len, 0)), a: F.at(0, 0), b: F.at(F.len, 0), d: D, zHi, zLo, z0, du, n: [F.nx, F.ny] });
  }
  // A pottery's climbing kiln (feature 'climbing-kiln'): a row of chambers stepping up the yard
  // behind the workshop from a firebox at the bottom to a chimney at the top, each chamber a low brick
  // vault under its own little red-tile roof.
  V3.climbingKiln = function (b) {
    const r = b && b.resolved;
    if (!r || !r.footprint || !(r.features || []).includes('climbing-kiln')) return null;
    const fp = ccw(r.footprint), fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return null;
    const bi = (fi + 2) % fp.length, p = fp[bi], q = fp[(bi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 5) return null;
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx;
    const at = (u, d) => [p[0] + tx * u + nx * d, p[1] + ty * u + ny * d], u = len / 2, n = 5, cl = 1.5, w = 1.6;
    return { at, u, n, cl, w, nx, ny, tx, ty, quad: [at(u - w, 0.3), at(u + w, 0.3), at(u + w, 0.6 + n * cl + 1.2), at(u - w, 0.6 + n * cl + 1.2)] };
  };
  function climbingKiln(geo, b, r, fp, zG) {
    const K = V3.climbingKiln(b);
    if (!K) return;
    const brick = col(0x9a5a3a), tile = col(0xb5482f), dark = col(0x2a2420), ang = Math.atan2(-K.ny, K.nx);
    const box = (d, z, hd, hz, hw, k) => { const c = K.at(K.u, d); geo.box(c[0], z, -c[1], hd, hz, hw, ang, k); };
    for (let i = 0; i < K.n; i++) {
      const d = 0.6 + K.cl * (i + 0.5), z = zG + i * 0.35;
      box(d, z + 0.6, K.cl / 2 - 0.04, 0.6, K.w / 2, brick); // the chamber
      box(d, z + 1.32, K.cl / 2 + 0.05, 0.12, K.w / 2 + 0.25, tile); // its roof
      box(d - K.cl / 2 + 0.3, z + 0.35, 0.2, 0.3, K.w / 2 + 0.01, dark); // a stoking hole in the side
    }
    box(0.4, zG + 0.45, 0.3, 0.45, K.w / 2 - 0.1, brick); // the firebox
    const top = 0.6 + K.n * K.cl + 0.4;
    box(top, zG + K.n * 0.35 + 1.6, 0.35, 1.6, 0.35, brick); // the chimney
  }
  // A bar's neon (feature 'neon', the base towns' gate streets): a dark board over the ground floor
  // with bright tubes on it, an outline and strokes like lettering, and beside the door the small
  // square licence placard the bars and restaurants carried (blue for a bar, red for a restaurant)
  const NEON = [0xff4fa8, 0x3ae8f0, 0xf8e040, 0x7aff6a, 0xff6a3a, 0xc86aff];
  const neons = new Map(); // building id -> its neon board {w, h, z} (V3.neons: tests)
  V3.neons = () => [...neons.entries()].filter(([id]) => D.get('buildings', id)).map(([id, s]) => Object.assign({ id }, s));
  function neonSign(geo, wins, b, r, fp, z0, fh) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const F = wallFrame(geo, fp, fi), rng = B.rng(b.seed, 'neon');
    if (F.len < 4) return;
    const face = (u, d, z, w, h, k, frame) => { const c = F.at(u, d); wins.push({ x: c[0], y: c[1], z, w, h, nx: F.nx, ny: F.ny, k: col(k), frame: col(frame), solid: true, role: 3 }); };
    const w = Math.min(F.len - 1.2, 2.6 + rng() * 2.6), h = 0.9 + rng() * 0.4, u = F.len / 2 + (rng() - 0.5) * (F.len - w - 1.2) * 0.6;
    const zc = z0 + Math.min(fh, 3.6) + h / 2 + 0.05, kA = NEON[Math.floor(rng() * NEON.length)], kB = NEON[Math.floor(rng() * NEON.length)];
    F.box(u, 0.12, zc, w / 2 + 0.08, h / 2 + 0.08, 0.12, col(0x15161a)); // the board
    for (const sd of [-1, 1]) F.box(u + sd * (w / 2 - 0.3), 0.15, zc, 0.04, 0.04, 0.15, col(0x3a3d42)); // (its standoff brackets)
    // (a tube: a straight run along the face, upright, level or slanting, standing 0.3 m out)
    const tube = (u0, z0t, u1, z1t, k) => {
      const kk = col(k), du = u1 - u0, dz = z1t - z0t;
      if (Math.abs(du) < 0.01) return F.box(u0, 0.3, (z0t + z1t) / 2, 0.03, Math.abs(dz) / 2 + 0.03, 0.03, kk);
      if (Math.abs(dz) < 0.01) return F.box((u0 + u1) / 2, 0.3, z0t, Math.abs(du) / 2 + 0.03, 0.03, 0.03, kk);
      const n = Math.max(2, Math.round(Math.hypot(du, dz) / 0.06));
      for (let i = 0; i < n; i++) F.box(u0 + (du * (i + 0.5)) / n, 0.3, z0t + (dz * (i + 0.5)) / n, Math.abs(du) / n / 2 + 0.03, Math.abs(dz) / n / 2 + 0.03, 0.03, kk);
    };
    const L = u - w / 2 + 0.12, R = u + w / 2 - 0.12, T = zc + h / 2 - 0.12, Bt = zc - h / 2 + 0.12;
    tube(L, Bt, R, Bt, kA); tube(L, T, R, T, kA); tube(L, Bt, L, T, kA); tube(R, Bt, R, T, kA); // the outline
    // the lettering: a run of strokes, each glyph two or three tubes
    const n = Math.max(3, Math.floor((R - L - 0.3) / 0.42));
    for (let i = 0; i < n; i++) {
      const g0 = L + 0.2 + i * ((R - L - 0.4) / n), g1 = g0 + ((R - L - 0.4) / n) * 0.7, gl = Bt + 0.12, gt = T - 0.12, gm = (gl + gt) / 2;
      tube(g0, gl, g0, gt, kB);
      const k2 = Math.floor(rng() * 4);
      if (k2 === 0) tube(g0, gt, g1, gt, kB), tube(g0, gm, g1, gm, kB);
      else if (k2 === 1) tube(g0, gl, g1, gl, kB), tube(g1, gl, g1, gt, kB);
      else if (k2 === 2) tube(g0, gt, g1, gl, kB);
      else tube(g0, gm, g1, gt, kB), tube(g1, gl, g1, gt, kB);
    }
    // the licence placard beside the door (the door is in the middle of the shopfront, or the end)
    const dr = (V3.doors ? V3.doors(b) : []).find((d) => d.nx * F.nx + d.ny * F.ny > 0.7), du = dr ? (dr.x - F.p[0]) * F.tx + (dr.y - F.p[1]) * F.ty : F.len / 2;
    const pu = U.clamp(du + (du < F.len / 2 ? 1.0 : -1.0), 0.4, F.len - 0.4), pk = B.character(B.type(b.buildingType)) === 'restaurant' && rng() < 0.6 ? 0xc8302a : 0x2a5ab0;
    face(pu, 0.04, z0 + 1.85, 0.42, 0.42, pk, 0xf4f2ea);
    neons.set(b.id, { w, h, z: zc, placard: pk });
    cityRec({ k: 'neon', ...mid2(F.at(u - w / 2, 0.2), F.at(u + w / 2, 0.2)), a: F.at(u - w / 2, 0.2), b: F.at(u + w / 2, 0.2), z0: zc - h / 2, z1: zc + h / 2, n: [F.nx, F.ny] });
  }
  // A fuel depot's storage tanks (feature 'storage-tanks'): two to six round steel tanks with
  // shallow cone roofs, a spiral stair up the side of each, standing in a bunded yard (a low
  // concrete wall round them) behind the office on its lot. (Laid out in the lot's frame, so they
  // stay on the lot; trees keep off the bund: treegen.)
  V3.storageTanks = function (b) {
    const r = b && b.resolved;
    if (!r || !r.footprint || !(r.features || []).includes('storage-tanks')) return null;
    const lot = D.get('lots', b.lot);
    if (!lot || !lot.front || lot.front.length < 2) return null;
    const { local, world, ext } = B.frontFrame(lot), be = ext(r.footprint), le = ext(lot.polygon);
    const u0 = le.u0 + 3, u1 = le.u1 - 3, v0 = be.v1 + 4, v1 = le.v1 - 3, W = u1 - u0, Dp = v1 - v0;
    if (W < 12 || Dp < 12) return null;
    const rng = B.rng(b.seed, 'storage-tanks'), Dm = Math.min(16, Dp - 2, 9 + rng() * 6), n = Math.max(1, Math.min(4, Math.floor((W + 3) / (Dm + 3))));
    const rows = Dp >= 2 * Dm + 5 ? 2 : 1, tanks = [], gap = (W - n * Dm) / (n + 1);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const c = world(u0 + gap + Dm / 2 + i * (Dm + gap), v0 + 1 + Dm / 2 + j * (Dm + 3));
      tanks.push({ x: c[0], y: c[1], r: Dm / 2, h: 8 + rng() * 5 });
    }
    const bund = [world(u0, v0), world(u1, v0), world(u1, v0 + 2 + rows * Dm + (rows - 1) * 3), world(u0, v0 + 2 + rows * Dm + (rows - 1) * 3)];
    return { tanks, bund };
  };
  function storageTanks(geo, b) {
    const S = V3.storageTanks(b);
    if (!S) return;
    const steel = col(0xe8e8e4), band = col(0xb8bcc0), concrete = col(0xb5b1a8), rail = col(0xd8a830);
    const zs = S.bund.map((q) => meshGroundAt(q[0], q[1])), zb = Math.min(...zs);
    for (let i = 0; i < 4; i++) {
      const p = S.bund[i], q = S.bund[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      geo.box((p[0] + q[0]) / 2, zb + 0.4, -(p[1] + q[1]) / 2, l / 2 + 0.15, 0.9, 0.15, -Math.atan2(q[1] - p[1], q[0] - p[0]), concrete); // the bund wall
    }
    for (const t of S.tanks) {
      const z0 = meshGroundAt(t.x, t.y) - 0.1;
      cyl(geo, t.x, t.y, z0, z0 + 0.4, t.r + 0.3, 24, concrete); // its ring footing
      cyl(geo, t.x, t.y, z0 + 0.4, z0 + t.h, t.r, 24, steel);
      if (!lowDetail) for (let k = 1; k < 4; k++) cyl(geo, t.x, t.y, z0 + (t.h * k) / 4 - 0.06, z0 + (t.h * k) / 4 + 0.06, t.r + 0.03, 24, band);
      lathe(geo, t.x, t.y, [[z0 + t.h, t.r + 0.05], [z0 + t.h + t.r * 0.18, 0.5], [z0 + t.h + t.r * 0.18 + 0.1, 0]], 24, steel); // the cone roof
      // the stair: a run of steps winding up a quarter of the way round, a rail round the roof edge
      if (!lowDetail) {
        const a0 = Math.atan2(S.bund[0][1] - t.y, S.bund[0][0] - t.x), m = Math.max(8, Math.round(t.h / 0.6));
        for (let k = 0; k < m; k++) {
          const a = a0 + (k / m) * Math.PI * 0.6, z = z0 + 0.4 + ((t.h - 0.4) * k) / m, rr = t.r + 0.45;
          geo.box(t.x + Math.cos(a) * rr, z, -(t.y + Math.sin(a) * rr), 0.45, 0.04, 0.3, -a + Math.PI / 2, rail);
        }
      }
    }
  }

  V3.outsideStair = function (b) {
    const r = b && b.resolved;
    if (!r || !r.footprint || r.footprint.length < 3 || !(r.features || []).includes('outside-stair') || !(r.floors >= 2)) return null;
    const fp = ccw(r.footprint), fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return null;
    const p = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 6) return null;
    const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, reach = 1.9;
    // at the end of the front away from the front door (seeded where there is none)
    const dr = (V3.doors ? V3.doors(b) : []).find((d) => d.nx * nx + d.ny * ny > 0.7), du = dr ? (dr.x - p[0]) * tx + (dr.y - p[1]) * ty : null;
    const left = du != null ? du > len / 2 : B.rng(b.seed, 'outside-stair')() < 0.5, w = 2.6, u0 = left ? 0 : len - w;
    const at = (u, d) => [p[0] + tx * u + nx * d, p[1] + ty * u + ny * d];
    return { fi, left, u0, u1: u0 + w, reach, quad: [at(u0, 0), at(u0 + w, 0), at(u0 + w, reach), at(u0, reach)] };
  };
  // Vending machines (feature 'vending'): one to three against the front wall at one end, facing
  // the street, a bright lit panel of drinks above the slot, a can bin beside them.
  function vendingMachines(geo, b, r, fp, z0) { // (z0: the ground in front)
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const rng = B.rng(b.seed, 'vending'), { len, box } = wallFrame(geo, fp, fi, col(0xe8e8e4));
    if (len < 3) return;
    let n = 1 + Math.floor(rng() * Math.min(3, (len - 1.5) / 1.1)), left = rng() < 0.5;
    const d0 = -slantInset(r, 0);
    const BODY = [0xe8e8e4, 0xc83a32, 0x2f5fa8, 0xe8e8e4, 0x3a8a4a, 0x2a2c30];
    const fr = wallFrame(null, fp, fi), span = (lf, nn) => (lf ? [0.1, 0.6 + (nn - 1) * 1.05 + 0.5] : [len - 0.1, len - 0.6 - (nn - 1) * 1.05 - 0.5]);
    // clear of the bicycles parked along the front (furniture.js dress): the other end, or fewer
    const dr = MB.furniture && MB.furniture.dress ? MB.furniture.dress(b) : null, bk = dr && dr.bikes;
    const bikeQ = bk ? [[bk.u0, bk.v0], [bk.u1, bk.v0], [bk.u1, bk.v1], [bk.u0, bk.v1]].map(([u, v]) => dr.world(u, v)) : null;
    const clear = (lf, nn) => {
      if (!bikeQ) return true;
      const e = span(lf, nn), q = [fr.at(e[0], d0 - 0.05), fr.at(e[1], d0 - 0.05), fr.at(e[1], d0 + 0.9), fr.at(e[0], d0 + 0.9)];
      return !q.some((p) => G.pointInPoly(bikeQ, p[0], p[1])) && !bikeQ.some((p) => G.pointInPoly(q, p[0], p[1]));
    };
    const tries = [];
    for (let nn = n; nn >= 1; nn--) tries.push([left, nn], [!left, nn]);
    const ok = tries.find(([lf, nn]) => clear(lf, nn));
    if (!ok) return;
    [left, n] = ok;
    const ends = span(left, n);
    if (!onOwnLot(b, ends.map((u) => fr.at(u, d0 + 0.85)))) return; // no room in front of it on its lot
    for (let j = 0; j < n; j++) {
      const u = left ? 0.6 + j * 1.05 : len - 0.6 - j * 1.05, k = col(BODY[Math.floor(rng() * BODY.length)]);
      // (near the camera the close level draws the whole machine: js/close-props.js)
      const c = fr.at(u, d0 + 0.78), box = frameBox(foldGeo(geo, c[0], c[1]), fr, col(0xe8e8e4));
      box(u, d0 + 0.4, z0 + 0.92, 0.5, 0.92, 0.38, k);
      if (lowDetail) continue;
      cityRec({ k: 'vending', x: c[0], y: c[1], z: z0, t: [fr.tx, fr.ty], n: [fr.nx, fr.ny], col: k, i: j, d: d0 + 0.78 - 0.02 });
      box(u - 0.05, d0 + 0.79, z0 + 1.35, 0.4, 0.38, 0.01, col(0xf4f0d8)); // the lit display
      for (let row = 0; row < 3; row++) box(u - 0.05, d0 + 0.8, z0 + 1.07 + row * 0.24, 0.38, 0.02, 0.01, col([0xc83a32, 0x2f5fa8, 0xe3a91c][row])); // rows of cans
      box(u + 0.3, d0 + 0.79, z0 + 0.95, 0.08, 0.12, 0.01, col(0x2a2c30)); // the coin slot
      box(u - 0.05, d0 + 0.79, z0 + 0.3, 0.36, 0.1, 0.01, col(0x1d1e20)); // the drop
    }
    const ub = left ? 0.6 + n * 1.05 - 0.2 : len - 0.6 - n * 1.05 + 0.2;
    if (!lowDetail) {
      const q = at3(fp, fi, ub, d0 + 0.35);
      cyl(foldGeo(geo, q[0], q[1]), q[0], q[1], z0, z0 + 0.8, 0.22, 8, col(0x2f5fa8), col(0x6a6e72));
      cityRec({ k: 'can-bin', x: q[0], y: q[1], z: z0, t: [fr.tx, fr.ty], n: [fr.nx, fr.ny] });
    }
  }
  const at3 = (fp, i, u, d) => wallFrame(null, fp, i).at(u, d);
  // A Tokyo station front's signs (TOKYO_PACKS_PLAN.md phase 3) (sign faces go in wins as solid
  // role-3 panels, like a hotel's roof sign):
  //   'floor-signs'  a sign box on the front of every floor above the ground one, near its top,
  //                  each floor a different tenant's colours;
  //   'tate-kanban'  a tall board standing out from the front near one end, from the first floor
  //                  up to near the roof, its tenants' panels stacked up both faces, on a steel frame;
  //   'big-fascia'   a pachinko parlour's front: a lit band across the whole front over the ground
  //                  floor, a bright border round it.
  const signBoards = new Map();
  const screens = new Map(); // building id -> its video screen {w, h, z, end, at} (V3.screens: tests)
  V3.screens = () => [...screens.entries()].filter(([id]) => D.get('buildings', id)).map(([id, s]) => Object.assign({ id }, s));
  V3.signBoards = () => [...signBoards.entries()].filter(([id]) => D.get('buildings', id)).map(([id, s]) => Object.assign({ id }, s));
  const JSIGN = [0xd8302a, 0xf0c020, 0x2a6ab8, 0xf4f2ea, 0x2a2c30, 0x3a9a5a, 0xe86a20, 0xc83a8a, 0x1aa0b0, 0xf4f2ea];
  function jpSigns(geo, wins, b, r, fp, z0, fh, top) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const F = wallFrame(geo, fp, fi), rng = B.rng(b.seed, 'jp-signs'), feats = r.features, steel = col(0x3a3d42);
    const pick = () => JSIGN[Math.floor(rng() * JSIGN.length)];
    const face = (u, d, z, w, h, nx, ny, k, frame) => { const c = F.at(u, d); wins.push({ x: c[0], y: c[1], z, w, h, nx, ny, k: col(k), frame: col(frame), solid: true, role: 3 }); };
    const nF = Math.max(1, r.floors), zTop = Math.min(top - 0.25, z0 + fh * nF - 0.15);
    // the board stands out over the street: at whichever end is clear of the street's poles
    const lot = D.get('lots', b.lot), zone = lot && lot.zone && D.get('zones', lot.zone), seg = zone && R.seg(zone.segment);
    const poles = seg && MB.furniture ? MB.furniture.polesOn(seg) : [];
    const clearAt = (u) => { const c = F.at(u, 0.7); return !poles.some((q) => Math.hypot(q.x - c[0], q.y - c[1]) < 1.2); };
    let end = rng() < 0.5 ? 0 : 1;
    if (!clearAt(end ? F.len - 0.5 : 0.5)) end = 1 - end;
    const uT = end ? F.len - 0.5 : 0.5;
    const tate = feats.includes('tate-kanban') && F.len >= 4 && nF >= 3 && clearAt(uT);
    if (tate) {
      const z1 = z0 + fh + 0.2, z2 = zTop, out0 = 0.25, out1 = 1.15, dm = (out0 + out1) / 2, hd = (out1 - out0) / 2;
      F.box(uT, dm, (z1 + z2) / 2, 0.08, (z2 - z1) / 2, hd + 0.04, steel); // the board's body
      F.box(uT, 0.12, z1 + 0.3, 0.05, 0.05, 0.13, steel); // its brackets to the wall
      F.box(uT, 0.12, z2 - 0.3, 0.05, 0.05, 0.13, steel);
      const n = Math.max(2, nF - 1), ph = (z2 - z1) / n, faces = [];
      for (let k = 0; k < n; k++) {
        const kk = pick(), fr = rng() < 0.5 ? 0x2a2c30 : 0xf4f2ea, zc = z1 + ph * (k + 0.5);
        faces.push(col(kk));
        for (const sd of [-1, 1]) face(uT + sd * 0.05, dm, zc, hd * 2 - 0.08, ph - 0.12, F.tx * sd, F.ty * sd, kk, fr);
      }
      F.box(uT, dm, z2 + 0.06, 0.1, 0.06, hd + 0.06, steel); // a cap
      const a0 = F.at(uT, out0), a1 = F.at(uT, out1);
      signBoards.set(b.id, { a: a0, b: a1, z0: z1, z1: z2 }); // (V3.signBoards: tests check them against poles)
      cityRec({ k: 'kanban', x: (a0[0] + a1[0]) / 2, y: (a0[1] + a1[1]) / 2, a: a0, b: a1, z0: z1, z1: z2, panels: n, faces, t: [F.tx, F.ty], n: [F.nx, F.ny], wall: F.at(uT, 0), h: z2 - z1 });
    }
    // a big video screen high on the front (feature 'screen'): at the end of the front nearer the
    // street's junction (the corner a scramble crossing is on), else the end the board is not at;
    // 16:9, in a dark frame, a picture and a caption band lit on it
    let scr = null;
    if (feats.includes('screen') && nF >= 4 && F.len >= 7) {
      let sEnd = tate ? 1 - end : 0;
      if (!tate && seg) {
        const nodes = [seg.from, seg.to].map((id) => R.node(id)).filter((n) => n && R.segsAt(n.id).length >= 3);
        const a0 = F.at(0, 0), a1 = F.at(F.len, 0), dn = (c) => Math.min(...nodes.map((n) => Math.hypot(n.x - c[0], n.y - c[1])));
        if (nodes.length) sEnd = dn(a1) < dn(a0) ? 1 : 0;
      }
      const zA = z0 + fh * 2 + 0.3, zB = zTop - 0.4;
      let w = Math.min(F.len - 1.4, 5 + rng() * 8), h = w * 0.5625;
      if (h > zB - zA) { h = zB - zA; w = h / 0.5625; }
      if (h >= 2.4 && w >= 4) {
        const u = sEnd ? F.len - 0.7 - w / 2 : 0.7 + w / 2, zc = zB - h / 2;
        F.box(u, 0.12, zc, w / 2 + 0.25, h / 2 + 0.25, 0.12, col(0x1e2024));
        const SCR = [0x3ab0e8, 0xf04a7a, 0xf0d040, 0x6ad06a, 0xf4f2ea, 0xe86a20, 0x8a5ad8];
        const sk = () => SCR[Math.floor(rng() * SCR.length)];
        face(u, 0.26, zc, w, h, F.nx, F.ny, sk(), 0x101214);
        // the picture on it: a block to one side and a caption band across the foot
        const pw = w * (0.35 + rng() * 0.2), side = rng() < 0.5 ? -1 : 1;
        face(u + side * (w / 2 - pw / 2 - w * 0.05), 0.3, zc + h * 0.08, pw, h * 0.62, F.nx, F.ny, sk(), sk());
        face(u, 0.3, zc - h * 0.36, w * 0.9, h * 0.14, F.nx, F.ny, sk(), sk());
        scr = { u0: u - w / 2 - 0.4, u1: u + w / 2 + 0.4, z0: zc - h / 2 - 0.4, z1: zc + h / 2 + 0.4 };
        screens.set(b.id, { w, h, z: zc, end: sEnd, at: F.at(u, 0.26), nx: F.nx, ny: F.ny });
      }
    }
    if (feats.includes('floor-signs')) {
      for (let f = 1; f < nF; f++) {
        const zc = z0 + fh * f + fh * 0.8;
        if (zc + 0.3 > zTop) break;
        const w = Math.min(F.len - 1.6, 1.2 + rng() * 1.4);
        if (w < 0.8) continue;
        // (clear of the tate-kanban's end)
        const lo = tate && !end ? 1.3 : 0.4, hi = tate && end ? F.len - 1.3 : F.len - 0.4;
        if (hi - lo < w) continue;
        const u = lo + w / 2 + rng() * (hi - lo - w), kk = pick();
        if (scr && zc + 0.4 > scr.z0 && zc - 0.4 < scr.z1 && u + w / 2 > scr.u0 && u - w / 2 < scr.u1) continue; // (not over the screen)
        F.box(u, 0.06, zc, w / 2, 0.36, 0.06, steel);
        face(u, 0.09, zc, w - 0.1, 0.62, F.nx, F.ny, kk, kk === 0xf4f2ea ? 0xd8302a : 0xf4f2ea);
        { const c = F.at(u, 0.12); cityRec({ k: 'floorsign', x: c[0], y: c[1], z: zc, w, t: [F.tx, F.ty], n: [F.nx, F.ny], h: 0.36, face: col(kk) }); }
      }
    }
    if (feats.includes('big-fascia')) {
      const zb = z0 + fh * 0.75, zt = Math.min(zTop, z0 + fh * Math.min(nF, 2) - 0.3), kk = rng() < 0.5 ? 0xe8302a : 0x1a50b0;
      if (zt - zb > 1) {
        F.box(F.len / 2, 0.15, (zb + zt) / 2, F.len / 2 - 0.1, (zt - zb) / 2 + 0.12, 0.15, col(0xf0c020));
        face(F.len / 2, 0.27, (zb + zt) / 2, F.len - 0.6, zt - zb - 0.15, F.nx, F.ny, kk, 0xf0d020);
      }
    }
  }
  // Bicycles parked at the front (feature 'bike-rack'), where furniture.js dress lays them out
  // (d.bikes, in the lot's frame: v toward the house): each nose to the house, or one behind
  // another along it where the front is shallow. A Japanese city bike (mamachari): 26" wheels
  // (tyre, silver rim, spokes, hub), a step-through frame, a fork, chain- and seat-stays, swept-back
  // bars with grips, a saddle on its post, a wire basket over the front wheel (most of them), a
  // rear rack, mudguards, a chain guard, cranks and pedals, a lamp, standing on its centre stand.
  // Built from light four-sided tubes (8 triangles each), not boxes.
  function bikeRack(geo, b, r, fp, z0) {
    const d = MB.furniture && MB.furniture.dress(b), k0 = d && d.bikes;
    if (!k0) return;
    const rng = B.rng(b.seed, 'bike-rack');
    const PAINT = [0xc0c4c8, 0xc0c4c8, 0x2a2c30, 0xf0ece0, 0xe8e0c8, 0x8fb3cf, 0xb8423a, 0x5f7f5a, 0xd8a0a8];
    const tire = col(0x1b1c1e), rim = col(0xb8bcc0), dark = col(0x2a2c30), chrome = col(0xd0d4d8);
    const step = k0.along ? 1.9 : 0.6, R = 0.33, WB = 1.05;
    for (let j = 0; j < k0.n; j++) {
      const k = col(PAINT[Math.floor(rng() * PAINT.length)]);
      // a point dd along the bike (0 the front axle, WB the rear), z up, s to its side
      const L = (dd, z, s = 0) => {
        const c = k0.along ? d.world(k0.u0 + j * step + 0.45 + dd, (k0.v0 + k0.v1) / 2 + s) : d.world(k0.u0 + j * step + 0.3 + s, k0.v1 - 0.35 - dd);
        return [c[0], c[1], z0 + z];
      };
      const o0 = L(0, 0), o1 = L(1, 0), hx = o1[0] - o0[0], hy = o1[1] - o0[1], ang = Math.atan2(-hy, hx);
      const s1 = L(0, 0, 1), sx = s1[0] - o0[0], sy = s1[1] - o0[1];
      // a tube from a to b ([x, y, z] map points), its four faces wound outward
      const rod = (a, c, rad, kk) => {
        const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], ul = Math.hypot(ux, uy, uz) || 1;
        // two directions across the tube: one level (or the bike's side, for an upright tube), one square to both
        let px = -uy, py = ux, pz = 0, pl = Math.hypot(px, py);
        if (pl < 1e-3 * ul) (px = sx), (py = sy), (pl = 1);
        px /= pl; py /= pl;
        const qx = (uy * pz - uz * py) / ul, qy = (uz * px - ux * pz) / ul, qz = (ux * py - uy * px) / ul;
        const cs = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([e, f]) => [(px * e + qx * f) * rad, (py * e + qy * f) * rad, (pz * e + qz * f) * rad]);
        const o = w3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
        for (let m = 0; m < 4; m++) {
          const e = cs[m], f = cs[(m + 1) % 4];
          geo.outQuad(w3(a[0] + e[0], a[1] + e[1], a[2] + e[2]), w3(c[0] + e[0], c[1] + e[1], c[2] + e[2]), w3(c[0] + f[0], c[1] + f[1], c[2] + f[2]), w3(a[0] + f[0], a[1] + f[1], a[2] + f[2]), kk, o);
        }
      };
      // a ring in the bike's plane round (dd, z), radius rr, tube rad; from angle a0 to a1
      const ring = (dd, z, rr, rad, kk, n, a0 = 0, a1 = Math.PI * 2, s = 0) => {
        let prev = null;
        for (let m = 0; m <= n; m++) {
          const a = a0 + ((a1 - a0) * m) / n, pt = L(dd + Math.cos(a) * rr, z + Math.sin(a) * rr, s);
          if (prev) rod(prev, pt, rad, kk);
          prev = pt;
        }
      };
      const bx = (dd, z, s, ax, az, as, kk) => { const c = L(dd, z, s); geo.box(c[0], c[2], -c[1], ax, az, as, ang, kk); };
      // the wheels: tyre, rim, eight spokes, the hub
      for (const dw of [0, WB]) {
        ring(dw, R, R - 0.02, 0.02, tire, 18);
        ring(dw, R, R - 0.045, 0.008, rim, 18);
        for (let m = 0; m < 8; m++) { const a = (m / 8) * Math.PI * 2 + (dw ? 0.2 : 0); rod(L(dw, R, m % 2 ? 0.03 : -0.03), L(dw + Math.cos(a) * (R - 0.05), R + Math.sin(a) * (R - 0.05)), 0.0025, rim); }
        rod(L(dw, R, -0.05), L(dw, R, 0.05), 0.02, chrome);
        // the mudguard over its top
        ring(dw, R, R + 0.03, 0.022, k, 8, dw ? 0.1 : 0.35, dw ? 2.8 : 3.05);
      }
      // the frame: head tube, the low step-through tube, seat tube, stays
      const H0 = [0.1, 0.7], H1 = [0.13, 0.86], BB = [0.6, 0.29], ST = [0.76, 0.8];
      rod(L(H0[0], H0[1]), L(H1[0], H1[1]), 0.022, k);
      rod(L(H0[0], H0[1]), L(0.3, 0.42), 0.022, k);
      rod(L(0.3, 0.42), L(BB[0], BB[1]), 0.022, k);
      rod(L(BB[0], BB[1]), L(ST[0], ST[1]), 0.02, k);
      for (const sd of [-0.05, 0.05]) {
        rod(L(H0[0], H0[1]), L(0, R, sd), 0.012, k); // the fork blades
        rod(L(BB[0], BB[1]), L(WB, R, sd), 0.011, k); // chainstays
        rod(L(ST[0] - 0.02, ST[1] - 0.08), L(WB, R, sd), 0.01, k); // seatstays
      }
      // the seat post and saddle
      rod(L(ST[0], ST[1]), L(ST[0] + 0.03, 0.92), 0.012, chrome);
      bx(ST[0] - 0.02, 0.94, 0, 0.08, 0.018, 0.045, dark); // its nose
      bx(ST[0] + 0.07, 0.945, 0, 0.06, 0.022, 0.09, dark); // its broad back
      for (const sd of [-0.06, 0.06]) rod(L(ST[0] + 0.1, 0.93, sd), L(ST[0] + 0.1, 0.89, sd), 0.008, chrome); // the springs
      // stem and swept-back bars, black grips, a bell
      rod(L(H1[0], H1[1]), L(0.15, 1.0), 0.012, chrome);
      for (const sd of [-1, 1]) {
        rod(L(0.15, 1.0), L(0.12, 1.0, sd * 0.16), 0.01, chrome);
        rod(L(0.12, 1.0, sd * 0.16), L(0.26, 1.02, sd * 0.28), 0.01, chrome);
        rod(L(0.26, 1.02, sd * 0.28), L(0.36, 1.02, sd * 0.29), 0.018, dark);
      }
      bx(0.2, 1.02, -0.18, 0.02, 0.015, 0.02, chrome);
      // a lamp on the fork crown
      bx(0.02, 0.66, 0, 0.04, 0.035, 0.035, rng() < 0.5 ? chrome : dark);
      // cranks and pedals, the chain guard on the right
      for (const sd of [-1, 1]) {
        const e = L(BB[0] + sd * 0.1, BB[1] - sd * 0.12, sd * 0.07);
        rod(L(BB[0], BB[1], sd * 0.06), e, 0.01, dark);
        bx(BB[0] + sd * 0.1, BB[1] - sd * 0.12, sd * 0.11, 0.05, 0.012, 0.045, dark);
      }
      const gs = 0.075, gk = rng() < 0.5 ? k : dark;
      rod(L(BB[0] - 0.08, BB[1] + 0.02, gs), L(WB - 0.1, R + 0.02, gs), 0.055, gk);
      // the rear rack over the back wheel, on struts to the axle
      for (const sd of [-0.07, 0.07]) rod(L(WB - 0.22, 0.73, sd), L(WB + 0.18, 0.73, sd), 0.006, chrome);
      for (const e of [-0.22, -0.08, 0.06, 0.18]) rod(L(WB + e, 0.73, -0.07), L(WB + e, 0.73, 0.07), 0.005, chrome);
      for (const sd of [-0.07, 0.07]) rod(L(WB - 0.22, 0.73, sd), L(ST[0] - 0.02, ST[1] - 0.08), 0.005, chrome); // its arms to the seat stays
      for (const sd of [-0.07, 0.07]) rod(L(WB + 0.12, 0.72, sd), L(WB, R, sd), 0.007, chrome);
      // the centre stand, down to the ground
      for (const sd of [-0.09, 0.09]) rod(L(WB - 0.08, R - 0.02, 0), L(WB - 0.14, 0.01, sd), 0.009, dark);
      // the wire basket over the front wheel (most of them)
      if (rng() < 0.75) {
        const bk = rng() < 0.7 ? chrome : dark, cd = -0.14, cz = 0.86, hw = 0.17, hl = 0.13, hh = 0.1;
        bx(cd, cz - hh, 0, hl, 0.006, hw, bk);
        for (const z of [cz - hh, cz, cz + hh]) {
          rod(L(cd - hl, z, -hw), L(cd + hl, z, -hw), 0.005, bk);
          rod(L(cd - hl, z, hw), L(cd + hl, z, hw), 0.005, bk);
          rod(L(cd - hl, z, -hw), L(cd - hl, z, hw), 0.005, bk);
          rod(L(cd + hl, z, -hw), L(cd + hl, z, hw), 0.005, bk);
        }
        for (const [e, f] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) rod(L(cd + e * hl, cz - hh, f * hw), L(cd + e * hl, cz + hh, f * hw), 0.004, bk);
        rod(L(cd + hl, cz - hh, 0), L(H0[0], H0[1]), 0.008, bk); // its stay to the fork
      }
    }
  }
  // A rooftop water tank: a cedar barrel bound with steel hoops under a cone roof, on a steel stand,
  // toward the back of the roof. Returns the height of its tip.
  const CEDAR = [[0x6e5a45, 3], [0x7d6a52, 2], [0x5e4e3e, 2], [0x8a7a66, 1]];
  // An Art Deco tower's crown: a few more setbacks, each a short block with slit windows up its
  // faces and a bright metal band at the top, and a mast to finish. Returns the top of the mast.
  function decoCrown(geo, b, poly, zr, wallCol, trim) {
    const rng = B.rng(b.seed, 'deco-crown'), metal = col(B.pick(rng, [{ v: 0xc9ccd1, w: 3 }, { v: 0xb08d57, w: 1 }]));
    let p = poly, z = zr;
    const steps = 3 + (rng() < 0.5 ? 1 : 0);
    for (let i = 0; i < steps; i++) {
      const size = Math.sqrt(Math.abs(P.area(p)));
      const inner = P.offset([{ polygon: p }], -Math.max(1, size * 0.17));
      if (!inner.length || inner[0].polygon.length < 3 || Math.abs(P.area(inner[0].polygon)) < 9) break;
      p = ccw(inner[0].polygon);
      const h = (2.6 + rng() * 1.6) * (1 - i * 0.12), k = i % 2 ? shadeRgb(wallCol, 0.94) : wallCol;
      walls(geo, p, z - 0.05, z + h, k);
      if (!lowDetail) {
        // tall dark slits up each face: the crown's narrow windows between its piers
        for (let j = 0; j < p.length; j++) {
          const q0 = p[j], q1 = p[(j + 1) % p.length], len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
          if (len < 2) continue;
          const tx = (q1[0] - q0[0]) / len, ty = (q1[1] - q0[1]) / len, ang = Math.atan2(-ty, tx), n = Math.max(1, Math.floor(len / 1.6));
          for (let m = 1; m < n; m++) {
            const d = (len * m) / n;
            geo.box(q0[0] + tx * d + ty * 0.04, z + h * 0.45, -(q0[1] + ty * d - tx * 0.04), 0.32, h * 0.32, 0.03, ang, shadeRgb(k, 0.55));
          }
          // (the close level: fluted piers between the slits, a chevron frieze under the band)
          cityRec({ k: 'deco', x: q0[0] + tx * len / 2, y: q0[1] + ty * len / 2, t: [tx, ty], n: [ty, -tx], len, slits: n, z, h, col: k, metal });
        }
        band(geo, p, z + h - 0.35, z + h, 0.06, metal);
      }
      cap(geo, p, z + h, shadeRgb(wallCol, 0.9));
      z += h;
    }
    const c = P.centroid(p), mh = 7 + rng() * 9;
    cyl(geo, c[0], c[1], z, z + mh * 0.3, 0.95, 10, metal, metal); // the mast's drum
    cyl(geo, c[0], c[1], z + mh * 0.3, z + mh * 0.55, 0.55, 10, metal, metal);
    cyl(geo, c[0], c[1], z + mh * 0.55, z + mh, 0.18, 6, metal, metal);
    return z + mh;
  }
  // A penthouse (Washington's boxes): one storey, 4.2-5.4 m, set back from every edge of the roof
  // by at least its own height; a glass one (a band of dark glass between thin mullions, a metal
  // coping) or a metal-panel one with louvre bands. None on a roof too small for it. Returns its top.
  function penthouse(geo, b, r, poly, zr, wallCol) {
    const rng = B.rng(b.seed, 'penthouse'), h = 4.2 + rng() * 1.2;
    const inner = P.offset([{ polygon: poly }], -Math.max(h, 4.5));
    if (!inner.length || inner[0].polygon.length < 3 || Math.abs(P.area(inner[0].polygon)) < 40) return zr;
    const p = ccw(inner[0].polygon), glass = r.wallMaterial === 'glass' || rng() < 0.45;
    const panel = col(B.pick(rng, [{ v: 0xb9bcbf, w: 3 }, { v: 0x8e9398, w: 2 }, { v: 0xd8d4c8, w: 1 }])), glassK = col(0x3d5566), metal = col(0xc9ccd1);
    walls(geo, p, zr - 0.05, zr + h, glass ? glassK : panel);
    if (!lowDetail) {
      for (let j = 0; j < p.length; j++) {
        const q0 = p[j], q1 = p[(j + 1) % p.length], len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
        if (len < 1.5) continue;
        const tx = (q1[0] - q0[0]) / len, ty = (q1[1] - q0[1]) / len, ang = Math.atan2(-ty, tx), n = Math.max(1, Math.round(len / 1.5));
        if (glass) {
          // mullions every metre and a half, a transom bar near the top
          for (let m = 1; m < n; m++) {
            const d = (len * m) / n;
            geo.box(q0[0] + tx * d + ty * 0.03, zr + h / 2, -(q0[1] + ty * d - tx * 0.03), 0.04, h / 2, 0.03, ang, metal);
          }
          geo.box((q0[0] + q1[0]) / 2 + ty * 0.03, zr + h - 0.9, -((q0[1] + q1[1]) / 2 - tx * 0.03), len / 2, 0.03, 0.03, ang, metal);
        } else {
          // louvre bands round the plant room
          for (let z = zr + 1.0; z < zr + h - 0.6; z += 0.22) geo.box((q0[0] + q1[0]) / 2 + ty * 0.03, z, -((q0[1] + q1[1]) / 2 - tx * 0.03), len / 2 - 0.3, 0.035, 0.03, ang, shadeRgb(panel, 0.72));
        }
      }
      band(geo, p, zr + h - 0.25, zr + h + 0.05, 0.05, glass ? metal : shadeRgb(panel, 0.85)); // the coping
    }
    cap(geo, p, zr + h, glass ? shadeRgb(metal, 0.8) : shadeRgb(panel, 0.9));
    return zr + h + 0.05;
  }
  function waterTower(geo, b, r, poly, zr) {
    const rng = B.rng(b.seed, 'water-tower'), wood = col(B.pick(rng, CEDAR.map(([v, w]) => ({ v, w }))));
    const steel = col(0x2a2c30), size = Math.sqrt(Math.abs(P.area(poly)));
    const rad = U.clamp(size * 0.09, 1.5, 2.6) * (0.9 + rng() * 0.2), hb = rad * (1.7 + rng() * 0.4), stand = 2.4 + rng() * 1.6;
    const c0 = P.centroid(poly), fd = r.frontDir || [0, 0], side = [-fd[1], fd[0]], sv = (rng() - 0.5) * size * 0.4;
    const inside = (x, y) => {
      let s = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
      }
      return s;
    };
    // back from the middle, clear of the edge by the tank's size; else the middle of the roof
    let c = c0;
    for (const back of [0.28, 0.18, 0.08]) {
      const t = [c0[0] - fd[0] * size * back + side[0] * sv, c0[1] - fd[1] * size * back + side[1] * sv];
      if ([0, 1, 2, 3].every((a) => inside(t[0] + Math.cos(a * 1.571) * (rad + 0.6), t[1] + Math.sin(a * 1.571) * (rad + 0.6)))) {
        c = t;
        break;
      }
    }
    const zt = zr + stand, zb = zt + hb;
    for (let a = 0; a < 4; a++) {
      const ox = Math.cos(a * 1.571 + 0.785) * rad * 0.75, oy = Math.sin(a * 1.571 + 0.785) * rad * 0.75;
      geo.box(c[0] + ox, (zr + zt) / 2, -(c[1] + oy), 0.1, stand / 2, 0.1, 0, steel); // a leg
    }
    if (!lowDetail) {
      for (const s of [-1, 1]) geo.box(c[0], zr + stand * 0.45, -c[1], rad * 0.75 * 1.414, 0.04, 0.04, s * 0.785, steel); // ties across the legs
    }
    cyl(geo, c[0], c[1], zt - 0.18, zt, rad + 0.25, 12, steel, steel); // the deck it sits on
    cyl(geo, c[0], c[1], zt, zb, rad, 14, wood, null);
    if (!lowDetail) for (let h = 0.15; h < 1; h += 0.28) cyl(geo, c[0], c[1], zt + hb * h, zt + hb * h + 0.07, rad + 0.03, 14, steel, null); // hoops
    // the cone roof, with a little lip past the barrel
    const ro = rad + 0.12, apex = w3(c[0], c[1], zb + rad * 0.55), m = 14, roofK = shadeRgb(wood, 0.82);
    for (let i = 0; i < m; i++) {
      const a0 = (i / m) * 2 * Math.PI, a1 = ((i + 1) / m) * 2 * Math.PI;
      geo.tri(w3(c[0] + ro * Math.cos(a1), c[1] - ro * Math.sin(a1), zb), w3(c[0] + ro * Math.cos(a0), c[1] - ro * Math.sin(a0), zb), apex, i % 2 ? shadeRgb(roofK, 0.94) : roofK);
    }
    return zb + rad * 0.55 + 0.4;
  }
  // the top of a flat-roofed wall: a deep cornice on masonry and boards, a slim metal coping on
  // glass and panels and a plain one on warehouses
  // (adobe and stucco just get a plain cap in their own colour, as a pueblo or mission wall does)
  function cornice(geo, poly, zt, wc, fk, trim, mat, wallCol, home) {
    const soft = (/adobe|stucco/.test(mat || '') || (home && wc === 'masonry')) && wallCol; // a house in masonry: no grand cornice either
    const thin = wc === 'glass' || fk === 'band', plain = fk === 'industrial' || soft;
    const o = thin ? 0.06 : soft ? 0.05 : plain ? 0.08 : 0.26, h = thin ? 0.22 : soft ? 0.15 : plain ? 0.2 : 0.42;
    const k = thin ? col('#6b6f74') : soft ? shadeRgb(wallCol, 1.05) : plain ? col('#a3a09a') : wc === 'masonry' ? shadeRgb(trim, 0.88) : shadeRgb(trim, 0.95);
    const out = P.offset([{ polygon: poly }], o);
    if (!out.length || out[0].polygon.length < 3) return;
    const ring = ccw(out[0].polygon);
    walls(geo, ring, zt - h, zt + 0.05, k);
    capRing(geo, ring, poly, zt + 0.05, shadeRgb(k, 1.05));
    capRing(geo, ring, poly, zt - h, shadeRgb(k, 0.7));
    if (!thin && !plain) {
      // a smaller moulding a little lower, stepping back to the wall
      const o2 = P.offset([{ polygon: poly }], o * 0.45);
      if (o2.length && o2[0].polygon.length >= 3) {
        const r2 = ccw(o2[0].polygon);
        walls(geo, r2, zt - h - 0.16, zt - h, shadeRgb(k, 0.94));
        capRing(geo, r2, poly, zt - h - 0.16, shadeRgb(k, 0.68));
      }
    }
  }
  // a box against a wall, without the face that would be hidden in it (local +z points into the wall
  // at the angle atan2(nx, ny))
  function ledge(geo, cx, cy, cz, hx, hy, hz, ang, k) {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const p = (x, y, z) => [cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs];
    const v = [p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, -hy, hz), p(-hx, -hy, hz), p(-hx, hy, -hz), p(hx, hy, -hz), p(hx, hy, hz), p(-hx, hy, hz)];
    geo.quad(v[4], v[7], v[6], v[5], k);
    geo.quad(v[0], v[1], v[2], v[3], k);
    geo.quad(v[0], v[4], v[5], v[1], k);
    geo.quad(v[1], v[5], v[6], v[2], k);
    geo.quad(v[3], v[7], v[4], v[0], k);
  }
  // A parking garage: each floor an open deck behind a concrete spandrel, the dark of the deck
  // showing between, with columns at a regular spacing.
  function garageDecks(geo, fp, z0, floors, fh, wallCol) {
    const dark = col(0x1f2226), colK = shadeRgb(wallCol, 0.95), n = fp.length;
    for (let f = 0; f < floors; f++) {
      const za = z0 + f * fh + 1.05, zb = z0 + (f + 1) * fh - 0.3;
      band(geo, fp, za, zb, 0.02, dark);
      for (let i = 0; i < n; i++) {
        const p = fp[i], q = fp[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 4) continue;
        const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = ty, ny = -tx, ang = Math.atan2(-ty, tx);
        const k = Math.max(1, Math.round(len / 8.5));
        for (let c = 1; c < k; c++) {
          const d = (len * c) / k, x = p[0] + tx * d + nx * 0.06, y = p[1] + ty * d + ny * 0.06;
          geo.box(x, (za + zb) / 2, -y, 0.3, (zb - za) / 2, 0.08, ang, colK);
        }
      }
    }
  }
  // A drive-through window on the lane side (furniture.js F.pad), with a small awning over it;
  // whatever window was there is taken off.
  function driveWindow(geo, wins, from, pd, z0, trim, brand) {
    const p = pd.world(pd.window.u, pd.window.v), o = pd.world(pd.window.u + (pd.lane.side === 'hi' ? 1 : -1), pd.window.v);
    const nx = o[0] - p[0], ny = o[1] - p[1], tx = -ny, ty = nx;
    for (let i = wins.length - 1; i >= from; i--) {
      const w = wins[i];
      if (w.nx * nx + w.ny * ny > 0.95 && Math.hypot(w.x - p[0], w.y - p[1]) < 2.6) wins.splice(i, 1);
    }
    wins.push({ x: p[0], y: p[1], z: z0 + 1.6, w: 1.5, h: 1.2, nx, ny, k: col(0x26323e), frame: trim, solid: false, role: 1, use: 1.5 });
    const ang = Math.atan2(-ty, tx);
    geo.box(p[0] + nx * 0.5, z0 + 2.55, -(p[1] + ny * 0.5), 1.2, 0.08, 0.5, ang, brand);
  }
  // A factory's north lights: a sawtooth of glazed teeth across a flat roof, each a steep glass
  // face and a long slope back down, running parallel to the front wall.
  function roofMonitors(geo, poly, r, z, roofCol) {
    if (poly.length !== 4) return;
    const fi = frontWallOf(poly, r.frontDir);
    if (fi < 0) return;
    const a = poly[fi], q = poly[(fi + 1) % 4], len = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const tx = (q[0] - a[0]) / len, ty = (q[1] - a[1]) / len, ix = -ty, iy = tx; // along the front, into the building
    let dep = Infinity;
    for (const p of poly) {
      const d = (p[0] - a[0]) * ix + (p[1] - a[1]) * iy;
      if (d > 1) dep = Math.min(dep, d);
    }
    if (!isFinite(dep) || dep < 12 || len < 12) return;
    const tooth = 6.5, n = Math.min(10, Math.floor((dep - 5) / (tooth + 0.8))), hT = 2.3;
    const glass = col(0x3a4a58), slope = shadeRgb(roofCol, 1.08), end = shadeRgb(roofCol, 0.85);
    const P3 = (u, d, h) => w3(a[0] + tx * u + ix * d, a[1] + ty * u + iy * d, h);
    const u0 = 2.5, u1 = len - 2.5, s0 = (dep - n * (tooth + 0.8)) / 2;
    for (let i = 0; i < n; i++) {
      const d0 = s0 + i * (tooth + 0.8), d1 = d0 + tooth;
      geo.quad(P3(u0, d0, z), P3(u1, d0, z), P3(u1, d0, z + hT), P3(u0, d0, z + hT), glass); // the glass, to the street side
      geo.quad(P3(u0, d0, z + hT), P3(u1, d0, z + hT), P3(u1, d1, z), P3(u0, d1, z), slope);
      geo.tri(P3(u0, d0, z), P3(u0, d0, z + hT), P3(u0, d1, z), end);
      geo.tri(P3(u1, d0, z), P3(u1, d1, z), P3(u1, d0, z + hT), end);
    }
  }
  // A works with a truck court (furniture.js F.yard): its front wall is given over to loading
  // docks, roll-up doors up at the height of a trailer's bed, with the office at one end: a door
  // and two rows of windows. Whatever the wall had before is taken off.
  function dockWall(wins, from, fp, r, yd, z0, fh, trim) {
    const fi = frontWallOf(fp, r.frontDir);
    if (fi < 0) return;
    const a = fp[fi], q = fp[(fi + 1) % fp.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const tx = (q[0] - a[0]) / len, ty = (q[1] - a[1]) / len, nx = ty, ny = -tx;
    for (let i = wins.length - 1; i >= from && !yd.boat; i--) {
      const w = wins[i];
      // (a works of several floors keeps the windows of its upper floors)
      if (w.nx * nx + w.ny * ny > 0.99 && Math.abs((w.x - a[0]) * nx + (w.y - a[1]) * ny) < 0.3 && (r.floors < 2 || w.z < z0 + fh)) wins.splice(i, 1);
    }
    const along = (pu) => {
      const p = yd.world(pu, yd.wall.v);
      return (p[0] - a[0]) * tx + (p[1] - a[1]) * ty;
    };
    const at = (d, z, w, h, k, frame, role, extra) => wins.push(Object.assign({ x: a[0] + tx * d, y: a[1] + ty * d, z, w, h, nx, ny, k, frame, solid: role >= 2, role }, extra));
    const door = col(0xb4b8bc), dframe = col(0x8f9498), glass = col(0x26323e);
    if (yd.boat) {
      // a boat shed keeps its windows; its tall boat door (a pair of board doors) and a person door
      // beside it take the place of whatever stood there
      const clear = (d, hw, ztop) => {
        for (let i = wins.length - 1; i >= from; i--) {
          const w = wins[i];
          if (w.nx * nx + w.ny * ny > 0.99 && Math.abs((w.x - a[0]) * nx + (w.y - a[1]) * ny) < 0.3 && w.z - w.h / 2 < ztop && Math.abs((w.x - a[0]) * tx + (w.y - a[1]) * ty - d) < hw + w.w / 2) wins.splice(i, 1);
        }
      };
      for (const bd of yd.boatDoors) {
        const d = along(bd.u), h = Math.min(fh - 0.8, bd.w * 1.05);
        if (d - bd.w / 2 < 0.3 || d + bd.w / 2 > len - 0.3) continue;
        clear(d, bd.w / 2 + 0.25, z0 + h + 0.3);
        const paint = ['#5e4a36', '#2f4a3a', '#7a2f2a', '#3d4a5a', '#8a7a62', '#4a3d30'][Math.floor(Math.abs(Math.sin(bd.u * 12.9898 + len) * 43758.5)) % 6];
        at(d, z0 + h / 2, bd.w, h, col(paint), trim, 2.9);
        const dm = along(bd.man);
        if (dm > 0.8 && dm < len - 0.8) {
          clear(dm, 0.7, z0 + 2.4);
          at(dm, z0 + 1.05, 0.95, 2.1, col(paint), trim, 2.2);
        }
      }
      return;
    }
    for (const du of yd.docks) at(along(du), z0 + 1.2 + 1.45, 2.7, 2.9, door, dframe, 2.8);
    // a workshop's bays: tall roll-up doors at ground level
    for (const bu of yd.bays) at(along(bu), z0 + 2.05, 3.6, 4.0, door, dframe, 2.8);
    // the office end
    const op = yd.docks.length ? yd.docks : yd.bays, gap = yd.docks.length ? 2.6 : 3.1;
    const ou0 = yd.office === 'lo' ? yd.wall.u0 + 0.8 : op.length ? op[op.length - 1] + gap : yd.wall.u1 - 9;
    const ou1 = yd.office === 'lo' ? (op.length ? op[0] - gap : yd.wall.u0 + 9) : yd.wall.u1 - 0.8;
    const ow = ou1 - ou0;
    if (ow < 3) return;
    const dd = along(yd.office === 'lo' ? ou1 - 1.2 : ou0 + 1.2);
    at(dd, z0 + 1.1, 1.0, 2.2, shadeRgb(trim, 0.45), trim, 2.2);
    const nwin = Math.max(1, Math.floor((ow - 2.6) / 2.2)), w0 = yd.office === 'lo' ? ou0 : ou0 + 2.6;
    for (let k = 0; k < nwin; k++) {
      const d = along(w0 + ((ow - 2.6) * (k + 0.5)) / nwin);
      at(d, z0 + 1.6, 1.5, 1.3, glass, trim, 1, { use: 2 + 0.01 * k });
      if (r.height > 5.2 && r.floors < 2) at(d, z0 + Math.min(r.height - 1.3, 4.4), 1.5, 1.2, glass, trim, 1, { use: 2 + 0.01 * k });
    }
  }
  // A fish house's back wall, where its pier runs out (furniture.js yard: backBays): sectional
  // garage doors in the trim's paint, and maybe a person door; the windows there go.
  function backDoors(wins, from, fp, r, yd, z0, fh, trim) {
    const fd = r.frontDir;
    const bi = fd ? frontWallOf(fp, [-fd[0], -fd[1]]) : -1;
    if (bi < 0) return;
    const a = fp[bi], q = fp[(bi + 1) % fp.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const tx = (q[0] - a[0]) / len, ty = (q[1] - a[1]) / len, nx = ty, ny = -tx;
    const along = (pu) => {
      const p = yd.world(pu, yd.backV);
      return (p[0] - a[0]) * tx + (p[1] - a[1]) * ty;
    };
    const clear = (d, hw, ztop) => {
      for (let i = wins.length - 1; i >= from; i--) {
        const w = wins[i];
        if (w.nx * nx + w.ny * ny > 0.99 && Math.abs((w.x - a[0]) * nx + (w.y - a[1]) * ny) < 0.3 && w.z - w.h / 2 < ztop && Math.abs((w.x - a[0]) * tx + (w.y - a[1]) * ty - d) < hw + w.w / 2) wins.splice(i, 1);
      }
    };
    const paint = shadeRgb(trim, 0.94), frame = shadeRgb(trim, 0.8); // the trim's paint, so the doors read against any siding
    for (const bb of yd.backBays) {
      const d = along(bb.u);
      if (d - bb.w / 2 < 0.3 || d + bb.w / 2 > len - 0.3) continue;
      const h = bb.man ? 2.1 : Math.min(fh - 0.6, 3.4);
      clear(d, bb.w / 2 + 0.25, z0 + h + 0.3);
      wins.push({ x: a[0] + tx * d, y: a[1] + ty * d, z: z0 + h / 2, w: bb.w, h, nx, ny, k: paint, frame, solid: true, role: bb.man ? 2.2 : 2.6 });
    }
  }
  // Sills under the windows and caps over windows and doors: painted boards on a sided wall,
  // stone sills and lintels on masonry; glass and panel walls have none. Shop fronts and ribbon
  // glazing are too wide for them.
  // (adobe has a timber lintel and a sill of its own mud plaster)
  function windowTrim(geo, wins, from, wc, mat, wallCol) {
    if (wc === 'glass') return;
    const adobe = /adobe/.test(mat || '') && wallCol;
    const stone = col(STONE_TRIM), mas = wc === 'masonry', beam = col('#5e4330');
    for (let i = from; i < wins.length; i++) {
      const w = wins[i], role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      const isWin = role < 1.45, isDoor = role >= 1.45 && role <= 2.45;
      if ((!isWin && !isDoor) || w.w > 2.4) continue;
      const k = mas ? stone : w.frame, ang = Math.atan2(w.nx, w.ny), fw = w.w / 2 + 0.11;
      const put = (out, z, hx, hy, hz, kk) => ledge(geo, w.x + w.nx * out, z, -(w.y + w.ny * out), hx, hy, hz, ang, kk);
      if (adobe) {
        if (isWin) put(0.05, w.z - w.h / 2 - 0.11 - 0.03, fw + 0.04, 0.05, 0.05, shadeRgb(wallCol, 0.93));
        put(0.04, w.z + w.h / 2 + 0.11 + 0.1, fw + 0.25, 0.1, 0.04, beam);
        continue;
      }
      if (isWin) put(0.06, w.z - w.h / 2 - 0.11 - 0.03, fw + 0.06, mas ? 0.05 : 0.035, 0.06, shadeRgb(k, 0.97));
      if (mas) put(0.03, w.z + w.h / 2 + 0.11 + 0.09, fw + 0.1, 0.1, 0.03, k);
      else put(0.05, w.z + w.h / 2 + 0.11 + 0.045, fw + (isDoor ? 0.12 : 0.07), isDoor ? 0.06 : 0.045, 0.05, k);
    }
  }
  // An offset ring (P.offset) can come back starting at another corner, or wound the other way,
  // than the outline it was made from; joining corner i to corner i then draws long diagonal
  // wedges across the wall (a colonial with a projecting front block). Turn and, if need be,
  // reverse the ring so each of its corners lines up with the nearest corner of the outline.
  function alignRing(ring, poly) {
    const n = ring.length;
    let best = 0, bestRev = false, bd = Infinity;
    for (const rev of [false, true]) {
      for (let s = 0; s < n; s++) {
        let d = 0;
        for (let i = 0; i < n && d < bd; i++) {
          const q = ring[rev ? (s - i + n * 2) % n : (s + i) % n], p = poly[i];
          d += (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        }
        if (d < bd) { bd = d; best = s; bestRev = rev; }
      }
    }
    if (best === 0 && !bestRev) return ring;
    return Array.from({ length: n }, (_, i) => ring[bestRev ? (best - i + n * 2) % n : (best + i) % n]);
  }
  // the thin ledge between an outer ring and the wall it stands proud of, so it never shows a gap
  function capRing(geo, outer, inner, z, k) {
    if (outer.length !== inner.length) return;
    outer = alignRing(outer, inner);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      geo.quad(w3(inner[i][0], inner[i][1], z), w3(inner[j][0], inner[j][1], z), w3(outer[j][0], outer[j][1], z), w3(outer[i][0], outer[i][1], z), k);
    }
  }
  // With the floor up on its foundation, every door at floor level gets steps up to it (unless a
  // porch is there), and garage doors run down to the ground.
  const porchCovers = new WeakMap(); // building -> doors its porches stand at (yard.js extras)
  // How many steps a flight down from height top needs, and the ground it stands on: groundAt(d)
  // is the ground d metres out; the flight reaches out start + tread * (n + extra) and is sized to
  // the lowest ground along it, so no step comes out much over 0.2 m high.
  function footOfFlight(groundAt, top, near, start, tread, most, extra = 0) {
    let g = groundAt(near);
    for (let k = 0; k < 4; k++) {
      const n = Math.max(1, Math.min(most, Math.round((top - g) / 0.18))), reach = start + tread * (n + extra);
      const lo = Math.min(groundAt(near), groundAt(reach), groundAt((near + reach) / 2));
      if (Math.abs(lo - g) < 0.02) break;
      g = lo;
    }
    return { g, n: Math.max(1, Math.min(most, Math.round((top - g) / 0.18))) };
  }
  // Steps down from a landing at height top, out from (x, y) along (nx, ny), hw half wide.
  const seaNow = () => (Tn.exists() ? Tn.seaLevel() : -1e9);
  // A New York row house's front (type.areaway): iron handrails down both sides of the high stoop,
  // and beside it the areaway, the sunken yard in front of the garden level behind a stone curb and
  // an iron railing, with the garden level's windows looking into it. The ground isn't dug out:
  // the pit's floor is a dark paving that reads as the shadowed hollow from the street.
  const AREA_IRON = col(0x1d1f22);
  function areaways(geo, wins, b, ex, z0, zG, lift, trim) {
    const iron = AREA_IRON, curbK = col(0x8a8680), pitK = col(0x2f2d2b);
    for (const pa of ex.porchAreas) {
      if (!pa.front || pa.style !== 'stoop') continue;
      const { a, tx, ty, nx, ny, c, W, dp, d } = pa, ang = Math.atan2(ty, tx);
      const at = (s, o) => [a[0] + tx * s + nx * o, a[1] + ty * s + ny * o];
      const box = (s, o, hs, ho, za, zb, k) => {
        const p = at(s, o);
        geo.box(p[0], (za + zb) / 2, -p[1], hs, (zb - za) / 2, ho, -ang, k);
      };
      const top = z0 + pa.deckTop, rise = top - zG;
      // the stoop's handrails: along the landing, then down the flight to a newel post at its foot
      const n = Math.max(1, Math.min(12, Math.round(rise / 0.18))), run = 0.3 * n, foot = dp + run;
      // (near the camera they fold away and close-props.js stoopRail draws them in wrought iron)
      for (const sg of [-1, 1]) {
        const s = d + sg * 0.8, A = at(s, 0.1), Bp = at(s, dp), Cp = at(s, foot - 0.1), mid = at(s, (dp + foot) / 2);
        const fg = foldGeo(geo, mid[0], mid[1]), fbox = (s2, o, hs, ho, za, zb, k) => { const p = at(s2, o); fg.box(p[0], (za + zb) / 2, -p[1], hs, (zb - za) / 2, ho, -ang, k); };
        beam(fg, [A[0], A[1], top + 0.9], [Bp[0], Bp[1], top + 0.9], 0.05, 0.05, iron);
        beam(fg, [Bp[0], Bp[1], top + 0.9], [Cp[0], Cp[1], zG + 0.95], 0.05, 0.05, iron);
        fbox(s, foot - 0.1, 0.07, 0.07, zG, zG + 1.05, iron); // the newel post
        fbox(s, foot - 0.1, 0.1, 0.1, zG + 1.05, zG + 1.12, iron);
        const steps = [];
        for (let i = 1; i < n; i++) {
          const o = dp + 0.3 * i - 0.15, zt = top - (rise * i) / (n + 1);
          fbox(s, o, 0.012, 0.012, zt, zt + 0.9, iron); // a baluster on each step
          const q = at(s, o);
          steps.push([q[0], q[1], zt]);
        }
        cityRec({ k: 'stoop-rail', x: mid[0], y: mid[1], A: [A[0], A[1], top], B: [Bp[0], Bp[1], top], C: [Cp[0], Cp[1], zG], steps, n: [nx, ny], t: [tx, ty], side: sg, col: iron });
      }
      // the areaway (yard.js works out where: pa.area)
      if (!pa.area) continue;
      const { s0, s1, D, right } = pa.area, sm = (s0 + s1) / 2, hw = (s1 - s0) / 2;
      box(sm, D / 2, hw, D / 2, zG - 0.05, zG + 0.03, pitK); // the hollow, in shadow
      // the stone curb along the front and the far end, the railing on it
      const cz = zG + 0.25, far = right ? s1 - 0.1 : s0 + 0.1;
      box(sm, D - 0.1, hw, 0.12, zG - 0.05, cz, curbK);
      box(far, D / 2, 0.12, D / 2 - 0.2, zG - 0.05, cz, curbK);
      box(sm, D - 0.1, hw, 0.03, cz + 0.85, cz + 0.9, iron); // top rail
      box(sm, D - 0.1, hw, 0.02, cz + 0.06, cz + 0.1, iron); // bottom rail
      box(far, D / 2, 0.03, D / 2 - 0.2, cz + 0.85, cz + 0.9, iron);
      box(far, D / 2, 0.02, D / 2 - 0.2, cz + 0.06, cz + 0.1, iron);
      for (const [ps, po] of [[s0 + 0.05, D - 0.1], [s1 - 0.05, D - 0.1], [far, 0.15]]) box(ps, po, 0.05, 0.05, cz, cz + 1.0, iron); // posts
      const nb = Math.max(2, Math.round((s1 - s0) / 0.16));
      for (let i = 1; i < nb; i++) box(s0 + ((s1 - s0) * i) / nb, D - 0.1, 0.011, 0.011, cz + 0.1, cz + 0.85, iron);
      for (let i = 1, m = Math.max(2, Math.round((D - 0.3) / 0.16)); i < m; i++) box(far, 0.15 + ((D - 0.35) * i) / m, 0.011, 0.011, cz + 0.1, cz + 0.85, iron);
      // (close up, the iron frieze and finials along it: close-city.js rail)
      { const ra = at(s0 + 0.05, D - 0.1), rb = at(s1 - 0.05, D - 0.1); cityRec({ k: 'rail', x: (ra[0] + rb[0]) / 2, y: (ra[1] + rb[1]) / 2, a: ra, b: rb, z: cz, h: 0.88, n: [nx, ny], col: iron }); }
      // the garden level's windows, looking into the areaway
      const nw = Math.max(1, Math.min(2, Math.floor((s1 - s0) / 1.7))), wh = Math.min(1.2, lift - 0.35);
      if (wh > 0.5) for (let i = 0; i < nw; i++) {
        const p = at(s0 + ((s1 - s0) * (i + 0.5)) / nw, 0.06); // (out past the garden level's stone face)
        wins.push({ x: p[0], y: p[1], z: zG + 0.15 + wh / 2, w: 0.95, h: wh, nx, ny, k: col(0x26323e), frame: trim, solid: false, role: 1, use: 1.5 });
      }
    }
  }
  function stepsDown(geo, x, y, nx, ny, hw, top, wood, stone, b) {
    const stepK = stone || col('#a3a09a'), ang = Math.atan2(nx, ny);
    const tread = 0.3, flight = footOfFlight((d) => meshGroundAt(x + nx * d, y + ny * d), top, 0.5, 0, tread, 12, 1);
    const g = flight.g, rise = top - g;
    if (rise < 0.08 || g < seaNow() + 0.05) return; // (no steps down into the water)
    if (wood && rise > 0.9 && woodStairs(geo, x, y, nx, ny, hw, top, wood, ang)) return;
    let n = flight.n, tr = tread;
    // on the building's own lot (b given): shallower treads, then fewer and steeper steps, to the
    // room there is; a porch built to the sidewalk (under half a metre) comes down on to it
    const room0 = b ? roomOut(b, x, y, nx, ny, hw) : Infinity, room = room0 < 0.5 ? Infinity : room0;
    if (tr * n > room) tr = Math.max(0.22, room / n);
    if (tr * n > room) n = Math.max(1, Math.floor(room / tr));
    stepsRec({ x, y, nx, ny, hw, reach: tr * n });
    for (let s = 1; s <= n; s++) {
      // step s down from the landing: its top, and how far it reaches out from the landing's edge
      const zt = top - (rise * s) / (n + 1), d = tr * s;
      // down to the lowest ground under its outer edge, so on falling ground no step hangs over a gap
      const gb = Math.min(g, lowAcross(x + nx * d, y + ny * d, nx, ny, hw)) - 0.1;
      geo.box(x + nx * (d / 2), (zt + gb) / 2, -(y + ny * (d / 2)), hw, (zt - gb) / 2, d / 2, ang, s % 2 ? shadeRgb(stepK, 0.96) : stepK);
    }
  }
  // a straight beam between two points, w wide (level, across it) and h deep: a stair's stringer or rail
  function beam(geo, a, b, w, h, k) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, px = (-dy / l) * (w / 2), py = (dx / l) * (w / 2);
    const end = (p) => [w3(p[0] - px, p[1] - py, p[2] - h / 2), w3(p[0] + px, p[1] + py, p[2] - h / 2), w3(p[0] + px, p[1] + py, p[2] + h / 2), w3(p[0] - px, p[1] - py, p[2] + h / 2)];
    const A = end(a), B = end(b);
    const face = (q0, q1, q2, q3) => { geo.quad(q0, q1, q2, q3, k); geo.quad(q0, q3, q2, q1, k); };
    for (let i = 0; i < 4; i++) face(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]);
    face(A[0], A[1], A[2], A[3]);
    face(B[0], B[1], B[2], B[3]);
  }
  // a high deck's stairs: open wooden treads (0.18 m rise, 0.27 m run) on a stringer each side, a
  // handrail along each side. They go whichever way meets the ground soonest: straight out from the
  // deck, or (as a deck up a slope is built) from a landing at the gap in its rail, down along its
  // face either way, where the ground keeps level. If none meets it (the ground falls away as fast as
  // the stairs) the shortest ends on a concrete pad built up from the slope.
  const RUN = 0.27, RISE = 0.18;
  // how many steps down from `top`, leaving (x0, y0) along (dx, dy), hw half wide, and the ground at
  // the foot. The ground is the lower of the two sides: a flight across a slope (along a deck's face
  // on a bluff) goes on until its downhill side reaches the ground, its uphill side let into the bank,
  // never ending in the air on the side toward the water.
  function lowAcross(x, y, dx, dy, hw) {
    const sx = -dy * (hw - 0.03), sy = dx * (hw - 0.03);
    return Math.min(meshGroundAt(x, y), meshGroundAt(x + sx, y + sy), meshGroundAt(x - sx, y - sy));
  }
  function probeFlight(x0, y0, dx, dy, top, floor, hw) {
    const gAt = (n) => lowAcross(x0 + dx * RUN * (n + 0.5), y0 + dy * RUN * (n + 0.5), dx, dy, hw);
    let n = 1;
    while (n < 40) {
      const z = top - RISE * n;
      if (z <= floor + 0.02) return { n, g: z, pad: true };
      if (z - gAt(n) < RISE) break;
      n++;
    }
    return { n, g: Math.max(top - RISE * (n + 1), gAt(n)), pad: n >= 40 };
  }
  function drawFlight(geo, x0, y0, dx, dy, hw, top, f, wood) {
    const ang = Math.atan2(dx, dy), g = f.g, rise = top - g, n = f.n, r = rise / n, run = n * RUN, sx = -dy, sy = dx;
    if (f.pad) {
      const lx = x0 + dx * (run + 0.45), ly = y0 + dy * (run + 0.45), low = Math.min(g, meshGroundAt(lx, ly), meshGroundAt(lx + dx * 0.45, ly + dy * 0.45)) - 0.12;
      geo.box(lx, (g + low) / 2, -ly, hw + 0.1, (g - low) / 2, 0.45, ang, col('#a3a09a'));
    }
    for (let s = 1; s < n; s++) geo.box(x0 + dx * RUN * (s - 0.5), top - r * s - 0.02, -(y0 + dy * RUN * (s - 0.5)), hw - 0.06, 0.02, RUN / 2 + 0.02, ang, wood.tread);
    for (const side of [-1, 1]) {
      const o = side * (hw - 0.03), ox = x0 + sx * o, oy = y0 + sy * o, fx = ox + dx * run, fy = oy + dy * run;
      beam(geo, [ox, oy, top - 0.14], [fx, fy, g + 0.05], 0.05, 0.24, wood.tread); // the stringer
      beam(geo, [ox, oy, top + 0.9], [fx, fy, g + 0.9], 0.06, 0.05, wood.rail); // the handrail
      const bx = fx - dx * 0.12, by = fy - dy * 0.12;
      geo.box(bx, g + 0.45, -by, 0.045, 0.5, 0.045, ang, wood.rail); // its post at the foot
      // a long flight stands on posts under its stringers, about every 1.8 m, down to the ground
      const np = Math.floor(run / 1.8);
      for (let k = 1; k <= np; k++) {
        const d = (run * k) / (np + 1), zs = top - 0.26 - ((top - 0.14 - (g + 0.05)) * d) / run, px = ox + dx * d, py = oy + dy * d, gz = meshGroundAt(px, py) - 0.1;
        if (zs - gz > 0.35) geo.box(px, (zs + gz) / 2, -py, 0.055, (zs - gz) / 2, 0.055, ang, wood.tread);
      }
      for (let s = 2; s < n; s += 2) {
        // balusters under the rail, one every other step
        const d = RUN * (s - 0.5);
        geo.box(ox + dx * d, top - r * s + 0.45, -(oy + dy * d), 0.017, 0.45, 0.017, ang, wood.rail);
      }
    }
  }
  function woodStairs(geo, x, y, nx, ny, hw, top, wood, ang) {
    const sx = -ny, sy = nx, edge = meshGroundAt(x + nx * 0.15, y + ny * 0.15);
    // straight out, or from a landing 2hw square in front of the gap, along the face either way
    const options = [{ x0: x, y0: y, dx: nx, dy: ny }];
    for (const side of [-1, 1]) options.push({ x0: x + sx * side * hw + nx * hw, y0: y + sy * side * hw + ny * hw, dx: sx * side, dy: sy * side, side });
    let best = null;
    for (const o of options) {
      o.f = probeFlight(o.x0, o.y0, o.dx, o.dy, top, o.side ? -Infinity : edge, hw);
      if (o.f.n < 3 && !o.f.pad) continue;
      const cost = o.f.n + (o.f.pad ? 50 : 0) + (o.side ? 2 : 0); // straight out when it is no longer
      if (!best || cost < best.cost) best = { ...o, cost };
    }
    if (!best || top - best.f.g < 0.5) return false;
    if (best.side) {
      // the landing: decked like the deck, on two posts, railed on its open sides
      const cx = x + nx * hw, cy = y + ny * hw, ph = 0.06;
      geo.box(cx, top - 0.14, -cy, hw, 0.14, hw, ang, wood.tread);
      for (const s of [-1, 1]) {
        const px = cx + sx * s * (hw - ph) + nx * (hw - ph), py = cy + sy * s * (hw - ph) + ny * (hw - ph), gz = meshGroundAt(px, py) - 0.1;
        if (top - 0.28 > gz) geo.box(px, (gz + top - 0.28) / 2, -py, ph, (top - 0.28 - gz) / 2, ph, ang, wood.tread);
      }
      const rl = (ax, ay, bx, by) => {
        beam(geo, [ax, ay, top + 0.93], [bx, by, top + 0.93], 0.06, 0.05, wood.rail);
        const l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.round(l / 0.12));
        for (let k = 1; k < m; k++) geo.box(ax + ((bx - ax) * k) / m, top + 0.45, -(ay + ((by - ay) * k) / m), 0.017, 0.45, 0.017, ang, wood.rail);
      };
      const c = (s, o) => [x + sx * s * hw + nx * o, y + sy * s * hw + ny * o];
      rl(...c(-best.side, 2 * hw), ...c(best.side, 2 * hw)); // the outer edge
      rl(...c(-best.side, 0), ...c(-best.side, 2 * hw)); // the far end
    }
    drawFlight(geo, best.x0, best.y0, best.dx, best.dy, hw, top, best.f, wood);
    return true;
  }
  // How far out from a door (x, y, facing nx, ny) a flight hw half wide stays on the building's own
  // lot, up to 3 m (a building without a lot: 3 m)
  function roomOut(b, x, y, nx, ny, hw) {
    const lot = b.lot && D.get('lots', b.lot);
    if (!lot || !lot.polygon) return 3;
    const tx = -ny, ty = nx;
    for (let d = 0.05; d <= 3; d += 0.05) {
      for (const s of [-hw, 0, hw]) if (!G.pointInPoly(lot.polygon, x + nx * d + tx * s, y + ny * d + ty * s)) return d - 0.05;
    }
    return 3;
  }
  function liftedDoors(geo, b, wins, from, zG, z0, lift) {
    // a door a porch stands at needs no steps of its own; a designed section's porch covers all
    const porch = b._porch;
    const covered = (w) => (porchCovers.get(b) || []).some((c) => Math.hypot(c.x - w.x, c.y - w.y) < 0.9);
    const stepK = col('#a3a09a');
    for (let i = from; i < wins.length; i++) {
      const w = wins[i], role = w.role != null ? w.role : w.solid ? 2.2 : 1, bottom = w.z - w.h / 2;
      if (Math.abs(bottom - z0) > 0.3) continue;
      if ((role >= 2.55 && role < 2.7) || w.gate) {
        if (!lift) continue;
        // a garage door (or a carriageway's gates): down to the drive
        const nb = zG + 0.03;
        w.h += bottom - nb;
        w.z = nb + w.h / 2;
        continue;
      }
      if (role < 1.45 || role > 2.45 || porch || covered(w)) continue;
      const ang = Math.atan2(w.nx, w.ny), hw = w.w / 2 + 0.3, tread = 0.3;
      // the flight is sized to the ground where it ends, not just outside the door: on falling
      // ground that is lower, and sized from the door the last step would be knee-high
      const flight = footOfFlight((d) => meshGroundAt(w.x + w.nx * d, w.y + w.ny * d), z0, 0.8, 0.55, tread, 10);
      const g = flight.g, rise = z0 - g;
      let n = flight.n;
      if (rise < 0.08 || g < seaNow() + 0.05) continue; // a door over the water gets no steps down into it
      // a house close to the street (or the neighbour) keeps its steps on its own lot: a shorter
      // landing, then shallower treads, then fewer and steeper steps, to the room there is
      // (a row house built to the sidewalk, under half a metre out, keeps its full flight on to the
      // sidewalk, as a city's front steps come down)
      let land = 0.55, tr = tread;
      const room0 = roomOut(b, w.x, w.y, w.nx, w.ny, hw), room = room0 < 0.5 ? Infinity : room0;
      if (land + tr * n > room) land = Math.max(0.15, room - tr * n);
      if (land + tr * n > room) tr = Math.max(0.22, (room - land) / n);
      if (land + tr * n > room) n = Math.max(1, Math.floor((room - land) / tr));
      stepsRec({ x: w.x, y: w.y, nx: w.nx, ny: w.ny, hw, reach: land + tr * n });
      for (let s = 0; s < n; s++) {
        // step s, counted from the door: its top, and how far it reaches out
        const zt = z0 - 0.02 - (rise * s) / n, d = land + tr * (s + 1);
        const gb = Math.min(g, lowAcross(w.x + w.nx * d, w.y + w.ny * d, w.nx, w.ny, hw)) - 0.1;
        geo.box(w.x + w.nx * (d / 2), (zt + gb) / 2, -(w.y + w.ny * (d / 2)), hw, (zt - gb) / 2, d / 2, ang, s % 2 ? shadeRgb(stepK, 0.96) : stepK);
      }
    }
  }

  const buildingChunks = new Map(); // key -> {sig, mesh, windows, ids, cx, cy}
  const uid = new WeakMap();
  let uidNext = 1;
  const idOf = (o) => uid.get(o) || (uid.set(o, uidNext++), uidNext - 1);
  const chunkKey = (x, y) => Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK);
  let winGeo = null;
  // Buildings as last drawn: id -> {sig, near, far, wins}. The signature is the building's own
  // (as the chunk's) plus the ground round it, which its foundation, steps and stoops stand on.
  let bldKeep = new Map();
  const groundSig = (b) => {
    const fp = b.resolved.footprint, bb = G.boxOf(fp, 4), pts = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]], [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2], ...fp];
    let t = '';
    for (const p of pts) t += Math.round(meshGroundAt(p[0], p[1]) * 100) + ',';
    return t;
  };
  const bldSig = (b) => idOf(b.resolved) + ':' + b.buildingType + ':' + padOf(b).toFixed(2) + (b.yard ? JSON.stringify(b.yard) : '') + '#' + styleVersion + '#' + Math.round(seaNow() * 100) + '#' + groundSig(b);
  // One building's triangles, kept as the typed arrays Geo.build would make (its normals worked
  // out once: each triangle's own, as computeVertexNormals gives unindexed geometry)
  function packGeo(g) {
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    bg.computeVertexNormals();
    return { pos: bg.getAttribute('position').array, nrm: bg.getAttribute('normal').array, col: new Float32Array(g.col), uv: new Float32Array(g.uv) };
  }
  // a chunk's mesh from its buildings in order, numbered from 1 (the bid colour, as Geo.build)
  function joinPacked(list) {
    let n = 0;
    for (const p of list) n += p.pos.length;
    const pos = new Float32Array(n), nrm = new Float32Array(n), cl = new Float32Array(n), uv = new Float32Array((n / 3) * 2), bid = new Float32Array(n);
    let o = 0, ou = 0;
    list.forEach((p, i) => {
      pos.set(p.pos, o);
      nrm.set(p.nrm, o);
      cl.set(p.col, o);
      uv.set(p.uv, ou);
      const id = i + 1, r = (id & 255) / 255, gg = ((id >> 8) & 255) / 255, bb = ((id >> 16) & 255) / 255;
      for (let k = o; k < o + p.pos.length; k += 3) (bid[k] = r), (bid[k + 1] = gg), (bid[k + 2] = bb);
      o += p.pos.length;
      ou += p.uv.length;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('bid', new THREE.BufferAttribute(bid, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.computeBoundingSphere();
    return g;
  }
  // (tests) the building meshes as built edit by edit against built from scratch: a hash of each
  V3.bldCheck = () => {
    const hash = () => {
      const each = [];
      for (const [k, ch] of buildingChunks) for (const m of [ch.mesh, ch.far]) {
        const g = m.geometry, pa = g.getAttribute('position'), ca = g.getAttribute('color'), ia = g.getAttribute('bid'), ua = g.getAttribute('uv');
        each.push(k + (m === ch.far ? 'f' : 'n') + ':' + pa.count + ':' + chunkHash({ pos: pa.array, col: ca.array }) + ':' + chunkHash({ pos: ia.array, col: ua.array }) + ':' + ch.wins.length);
      }
      return each.sort().join(' ');
    };
    const kept = hash();
    bldKeep = new Map();
    for (const ch of buildingChunks.values()) ch.sig = null;
    rebuildBuildings();
    return { kept, fresh: hash(), same: kept === hash() };
  };
  function rebuildBuildings() {
    if (bldKeep.size > 2 * D.list('buildings').length + 100) {
      const live = new Set(D.list('buildings').map((b) => b.id));
      for (const id of [...bldKeep.keys()]) if (!live.has(id)) bldKeep.delete(id);
    }
    const buckets = new Map();
    for (const b of D.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || fp.length < 3) continue;
      const key = chunkKey(fp[0][0], fp[0][1]);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(b);
    }
    const drop = (ch) => {
      for (const m of [ch.mesh, ch.far]) {
        groups.buildings.remove(m);
        m.geometry.dispose();
      }
      groups.windows.remove(ch.windows);
      ch.windows.dispose();
      if (ch.fold) { groups.buildings.remove(ch.fold); ch.fold.geometry.dispose(); }
    };
    for (const [key, ch] of buildingChunks) {
      if (buckets.has(key)) continue;
      drop(ch);
      buildingChunks.delete(key);
      buildGen++;
    }
    for (const [key, list] of buckets) {
      const sig = list.map((b) => idOf(b.resolved) + ':' + b.buildingType + ':' + padOf(b).toFixed(2) + (b.yard ? JSON.stringify(b.yard) : '')).join('|') + '#' + styleVersion;
      let ch = buildingChunks.get(key);
      if (ch && ch.sig === sig) continue;
      if (ch) drop(ch);
      // each building as drawn last time, while it and the ground round it are the same
      const wins = [], ids = [], nears = [], fars = [], city = [], folds = [];
      for (const b of list) {
        ids.push(b.id);
        const bs = bldSig(b);
        let c = bldKeep.get(b.id);
        if (!c || c.sig !== bs) {
          const g1 = new Geo(true, true), w1 = [], g2 = new Geo(true, true), f1 = new Geo();
          f1.anc = [];
          archSplit = true;
          let c1 = [], s1 = [];
          try {
            cityOut = c1;
            stepsOut = s1;
            foldOut = f1;
            addBuilding(g1, w1, b);
            cityOut = null;
            stepsOut = null;
            foldOut = null;
            lowDetail = true;
            addBuilding(g2, [], b);
          } finally {
            lowDetail = false;
            archSplit = false;
            cityOut = null;
            stepsOut = null;
            foldOut = null;
          }
          bldKeep.set(b.id, (c = { sig: bs, near: packGeo(g1), far: packGeo(g2), wins: w1, city: c1, steps: s1, fold: f1.count ? { pos: f1.pos, col: f1.col, anc: f1.anc } : null }));
          V3.stats.bldDrawn = (V3.stats.bldDrawn || 0) + 1; // (for tests)
        }
        nears.push(c.near);
        fars.push(c.far);
        for (const w of c.wins) wins.push(w);
        for (const o of c.city || []) city.push(o);
        if (c.fold) folds.push(c.fold);
      }
      const mesh = new THREE.Mesh(joinPacked(nears), mats.building);
      mesh.userData.ids = ids;
      // (the plain copy, for when the chunk is far off: windows are not drawn that far anyway)
      const far = new THREE.Mesh(joinPacked(fars), mats.building);
      far.userData.ids = ids;
      far.userData.lod = 'far';
      far.visible = false;
      const inst = windowMesh(wins, mats.window);
      const [kx, ky] = key.split(',').map(Number);
      inst.frustumCulled = false;
      let fold = null;
      if (folds.length) {
        const fg = new Geo();
        fg.anc = [];
        for (const f of folds) { for (const v of f.pos) fg.pos.push(v); for (const v of f.col) fg.col.push(v); for (const v of f.anc) fg.anc.push(v); }
        fold = new THREE.Mesh(fg.build(), mats.plant);
        fold.customDepthMaterial = mats.plantDepth;
        fold.castShadow = fold.receiveShadow = true;
        fold.visible = mesh.visible;
        groups.buildings.add(fold);
      }
      ch = { sig, mesh, far, fold, windows: inst, wins, city, cx: (kx + 0.5) * CHUNK, cy: (ky + 0.5) * CHUNK, close: null };
      buildingChunks.set(key, ch);
      buildGen++;
      groups.buildings.add(mesh);
      groups.buildings.add(far);
      groups.windows.add(inst);
    }
    archLayer();
  }
  // The antler arches' antlers (antlerArchGeo 'tines'), one mesh for the map, drawn apart from the
  // buildings so they give way to the close level's real antlers (js/closeup.js) by their anchors;
  // archRecs: each arch's shape, for the close level.
  let archMesh = null, archSig = '', archRecs = [];
  let archSplit = false; // set while the view builds its chunks: an arch's antlers are left to archLayer (the export, live link and designer get them whole)
  function archLayer() {
    const list = D.list('buildings').filter((b) => b.resolved && b.resolved.structure === 'antler-arch' && b.resolved.footprint && b.resolved.footprint.length >= 3);
    const sig = list.map((b) => b.id + ':' + JSON.stringify(b.resolved.footprint) + ':' + b.resolved.height + ':' + padOf(b).toFixed(2) + ':' + (b.resolved.scale || 1)).join('|');
    if (sig === archSig) return;
    archSig = sig;
    if (archMesh) {
      groups.buildings.remove(archMesh);
      archMesh.geometry.dispose();
      archMesh = null;
    }
    archRecs = [];
    const geo = new Geo();
    geo.anc = [];
    for (const b of list) {
      const r = b.resolved, fp = ccw(r.footprint), base = padOf(b), s = r.scale && r.scale !== 1 ? r.scale : 1;
      const c = fp.reduce((a, p) => [a[0] + p[0] / fp.length, a[1] + p[1] / fp.length], [0, 0]);
      const fp1 = s === 1 ? fp : fp.map((p) => [c[0] + (p[0] - c[0]) / s, c[1] + (p[1] - c[1]) / s]), r1 = s === 1 ? r : Object.assign({}, r, { height: r.height / s });
      const g2 = new Geo();
      antlerArchGeo(g2, r1, fp1, base, 'tines');
      geo.anchor = [c[0], -c[1]];
      const P = g2.pos, K = g2.col, at = (i) => [c[0] + (P[i] - c[0]) * s, base + (P[i + 1] - base) * s, -c[1] + (P[i + 2] + c[1]) * s];
      for (let i = 0; i < P.length; i += 9) geo.tri(at(i), at(i + 3), at(i + 6), [K[i], K[i + 1], K[i + 2]]);
      const d = archDims(fp1, r1.height);
      archRecs.push({ id: b.id, x: c[0], y: c[1], z0: base, u: d.F.u, v: d.F.v, c: [c[0] + (d.F.c[0] - c[0]) * s, c[1] + (d.F.c[1] - c[1]) * s], s, W: d.W * s, Ri: d.Ri * s, Ro: d.Ro * s, spring: d.spring * s, seed: b.id });
    }
    if (geo.count) {
      archMesh = new THREE.Mesh(geo.build(), mats.plant);
      archMesh.customDepthMaterial = mats.plantDepth;
      archMesh.castShadow = archMesh.receiveShadow = true;
      groups.buildings.add(archMesh);
    }
    buildGen++;
  }
  let buildGen = 0; // bumped whenever a chunk of buildings is rebuilt (the close level's doors and windows follow it)
  // windows: a frame rectangle and a pane in front of it, instanced
  function windowMesh(wins, material) {
    {
      // each mesh has its own copy of the square, because it carries per-window data for the shader
      winGeo = winGeo || new THREE.PlaneGeometry(1, 1);
      const g = winGeo.clone(), cap = Math.max(1, wins.length * 2), wi = new Float32Array(cap * 3), wf = new Float32Array(cap * 3), wp = new Float32Array(cap * 3);
      const inst = new THREE.InstancedMesh(g, material, cap);
      inst.dispose = function () { g.dispose(); THREE.InstancedMesh.prototype.dispose.call(this); };
      const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), c3 = new THREE.Color(), yAxis = new THREE.Vector3(0, 1, 0);
      let n = 0;
      for (const w of wins) {
        q.setFromAxisAngle(yAxis, Math.atan2(w.nx, -w.ny)); // plane faces +Z by default; outward is (nx, 0, -ny)
        const seed = Math.floor(Math.abs(Math.sin(w.x * 12.9898 + w.y * 78.233 + w.z * 37.719) * 43758.5453) % 1 * 4095 + 0.5) / 4096;
        for (const [grow, out, k, role] of [[0.22, 0.04, w.frame, 0], [0, 0.07, w.k, w.role != null ? w.role : w.solid ? 2.2 : w.up ? 1.25 : 1]]) {
          wi[n * 3] = role; wi[n * 3 + 1] = seed; wi[n * 3 + 2] = w.use || 0;
          wf[n * 3] = w.frame[0]; wf[n * 3 + 1] = w.frame[1]; wf[n * 3 + 2] = w.frame[2];
          if (role && w.pn) { wp[n * 3] = w.pn[0]; wp[n * 3 + 1] = w.pn[1]; wp[n * 3 + 2] = w.pn[2]; }
          ps.set(w.x + w.nx * out, w.z, -(w.y + w.ny * out));
          sc.set(w.w + grow, w.h + grow, 1);
          inst.setMatrixAt(n, mtx.compose(ps, q, sc));
          inst.setColorAt(n++, c3.setRGB(k[0], k[1], k[2]));
        }
      }
      g.setAttribute('wi', new THREE.InstancedBufferAttribute(wi, 3));
      g.setAttribute('wf', new THREE.InstancedBufferAttribute(wf, 3));
      g.setAttribute('wp', new THREE.InstancedBufferAttribute(wp, 3));
      inst.count = n;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      return inst;
    }
  }
  let styleVersion = 0;

  // ---- trees ---------------------------------------------------------------------------------

  const CONIFER = new Set(['pitch-pine', 'japanese-black-pine', 'ryukyu-pine', 'douglas-fir', 'cedar', 'balsam-fir', 'lodgepole-pine', 'engelmann-spruce', 'blue-spruce', 'subalpine-fir']);
  // species drawn as one of the shared crowns but in their own proportions: trunk (how much of the
  // trunk is bare, times the usual), h (crown height) and w (crown width), each times the usual.
  // A lodgepole is a tall bare pole with a short narrow crown; a subalpine fir a narrow spire.
  const TREE_FORM = {
    'lodgepole-pine': { trunk: 2.6, h: 0.75, w: 0.62 },
    'subalpine-fir': { trunk: 0.4, h: 1.35, w: 0.55 },
    'engelmann-spruce': { trunk: 0.6, h: 1.2, w: 0.78 },
    'blue-spruce': { trunk: 0.5, h: 1.05, w: 0.95 },
    'quaking-aspen': { trunk: 1.1, h: 0.95, w: 0.78 },
    'narrowleaf-cottonwood': { trunk: 1.1, h: 1.25, w: 0.72 },
    willow: { h: 1.1, w: 1.2 },
    // a Norway maple: a dense dark round crown on a short trunk; a saucer magnolia low and wide;
    // an ailanthus leggy and thin; a zelkova a vase on a tall trunk
    'norway-maple': { trunk: 0.8, h: 0.95, w: 1.1 },
    'saucer-magnolia': { trunk: 0.45, h: 0.75, w: 1.15 },
    ailanthus: { trunk: 1.4, h: 0.85, w: 0.8 },
    zelkova: { trunk: 1.25, h: 1.1, w: 0.9 },
    // a willow oak tall and broad on a long trunk; a Yoshino cherry low and spreading in blossom;
    // a crape myrtle a small upright clump in flower
    'willow-oak': { trunk: 1.3, h: 1.2, w: 1.1 },
    'yoshino-cherry': { trunk: 0.5, h: 0.7, w: 1.3 },
    'crape-myrtle': { trunk: 0.7, h: 0.85, w: 0.75 },
    // a green ash upright and open; a silver maple tall and ragged, spreading wide; a hackberry
    // a rounded elm-like crown; a bur oak massive and broad on a short thick trunk
    'green-ash': { trunk: 1.1, h: 1.05, w: 0.85 },
    'silver-maple': { trunk: 1.15, h: 1.25, w: 1.2 },
    hackberry: { trunk: 1.0, h: 1.0, w: 1.0 },
    'bur-oak': { trunk: 0.75, h: 1.05, w: 1.35 },
    // a bald cypress a tall narrow spire of soft needles; a banana a short clump of broad leaves
    'bald-cypress': { trunk: 0.9, h: 1.4, w: 0.6 },
    banana: { trunk: 0.9, h: 0.55, w: 0.75 },
    // the West: a fan palm a tall bare pole with a small tuft; a queen palm shorter and fuller; a
    // coconut palm tall with a big crown; a jacaranda a low wide purple cloud; a monkeypod a great
    // flat umbrella on a short trunk; a eucalyptus tall and open; a Monterey cypress dark, broad and
    // flat-topped; a ficus a dense round head; a plumeria a small open umbrella
    'fan-palm': { trunk: 2.3, h: 0.7, w: 0.85 },
    'queen-palm': { trunk: 1.1, h: 1.0, w: 1.0 },
    'coconut-palm': { trunk: 1.35, h: 0.9, w: 1.1 },
    jacaranda: { trunk: 0.7, h: 0.75, w: 1.3 },
    monkeypod: { trunk: 0.55, h: 0.5, w: 1.6 },
    eucalyptus: { trunk: 1.5, h: 1.25, w: 0.75 },
    'monterey-cypress': { trunk: 0.6, h: 0.7, w: 1.35 },
    ficus: { trunk: 0.7, h: 1.0, w: 1.15 },
    plumeria: { trunk: 0.7, h: 0.65, w: 1.1 },
    // Tokyo: a dogwood a small round head in flower; a trident maple upright; a pruned black pine
    // low, flat and wide on a leaning trunk; a Japanese maple a low red umbrella; a camphor a great
    // dense dome
    hanamizuki: { trunk: 0.6, h: 0.75, w: 1.0 },
    'trident-maple': { trunk: 1.0, h: 1.0, w: 0.9 },
    'japanese-black-pine': { trunk: 0.9, h: 0.55, w: 1.4 },
    'japanese-maple': { trunk: 0.45, h: 0.65, w: 1.25 },
    camphor: { trunk: 0.7, h: 1.05, w: 1.2 },
    // Okinawa: a deigo a spreading crown; a tropical almond wide and flat on a taller trunk; a
    // gajumaru low, very wide and dense; a Ryukyu pine a flat umbrella on a long leaning trunk; a
    // cycad a stubby trunk under a stiff rosette (drawn as a short palm)
    deigo: { trunk: 0.7, h: 0.7, w: 1.3 },
    'tropical-almond': { trunk: 0.9, h: 0.6, w: 1.4 },
    gajumaru: { trunk: 0.6, h: 0.8, w: 1.5 },
    'ryukyu-pine': { trunk: 1.2, h: 0.45, w: 1.5 },
    cycad: { trunk: 0.25, h: 0.9, w: 1.0 },
    // the villages: a fukugi a tall narrow dense column; a pandanus a low spiky rosette (drawn as a palm)
    fukugi: { trunk: 0.45, h: 1.6, w: 0.55 },
    pandanus: { trunk: 0.45, h: 0.8, w: 1.0 },
  };
  // The widest a tree's crown is drawn, half of it, in metres (crownW below at its widest: an oak's
  // 1.12, the hv spread's 1.08): yard trees keep this much clear of the lot line and the walls.
  V3.crownRadius = (t) => ((TREE_FORM[t.species] || {}).w || 1) * Tr.species(t.species).crown * (t.scale || 1) * 1.12 * 1.08 / 2;

  const PALMS = new Set(['palm', 'fan-palm', 'queen-palm', 'coconut-palm', 'cycad', 'pandanus']);
  let treeGeos = null;
  const treeChunks = new Map(); // key -> {sig, meshes: [], near, far, shade, cx, cy, cz}
  let treeGen = 0; // bumped whenever a chunk of trees is rebuilt (the close level follows it)
  const TREE_NEAR = 450; // metres from the camera to a chunk's middle within which its trees are drawn in full
  function dropTreeChunk(key) {
    const ch = treeChunks.get(key);
    if (!ch) return;
    for (const m of ch.meshes) {
      groups.trees.remove(m);
      m.dispose();
    }
    // the near meshes each own a geometry (withClose) sharing treeGeos' buffers plus its own aClose:
    // unhook the shared buffers first, or disposing would free them for every other chunk too
    for (const m of ch.near) {
      const g = m.geometry;
      for (const nm of Object.keys(g.attributes)) if (nm !== 'aClose') g.deleteAttribute(nm);
      g.setIndex(null);
      g.dispose();
    }
    if (ch.shade) {
      shadeGroup.remove(ch.shade);
      ch.shade.dispose();
    }
    treeChunks.delete(key);
    treeGen++;
  }
  // How wide a pit of earth a tree needs: only street trees on a road with a sidewalk get one.
  function pitOf(t) {
    if (!t.src || t.src.source !== 'road') return 0;
    const seg = R.seg(t.src.id);
    if (!seg) return 0;
    const dm = R.dims(seg), sw = dm.verge > 0 ? 0 : dm.sidewalk;
    return sw > 0.9 ? Math.min(1.5, sw - 0.3) : 0;
  }
  // Tree shapes, built once and shared by every tree of that kind. Each fits a box one unit wide
  // and one high, standing on y = 0, and is stretched to the tree's crown. A crown is a few
  // lumpy blobs run together, shaded darker underneath and lighter on top (in the vertex
  // colours, so it costs nothing to draw); a conifer is a stack of skirts. The four trees are
  // the New England ones the map plants: a rounded maple, a broad oak, a slim birch and a
  // ragged pitch pine.
  function makeTreeGeos() {
    const jit = (x, y, z, s) => {
      const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453;
      return h - Math.floor(h);
    };
    // Crowns carry their own normals: mostly the direction out from the blob's middle, with a
    // little of each facet's own, so light rolls softly round the crown instead of picking out
    // hard facets, but the lumps still read.
    const merge = (parts) => {
      const pos = [], colr = [], nrm = [];
      let smooth = true;
      for (const p of parts) {
        pos.push(...p.pos);
        colr.push(...p.col);
        if (p.nrm) nrm.push(...p.nrm);
        else smooth = false;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      g.computeVertexNormals();
      if (smooth) {
        const fn = g.getAttribute('normal');
        for (let i = 0; i < fn.count; i++) {
          const x = nrm[i * 3] * 0.72 + fn.getX(i) * 0.28, y = nrm[i * 3 + 1] * 0.72 + fn.getY(i) * 0.28, z = nrm[i * 3 + 2] * 0.72 + fn.getZ(i) * 0.28, l = Math.hypot(x, y, z) || 1;
          fn.setXYZ(i, x / l, y / l, z / l);
        }
      }
      return g;
    };
    // light: brightness by height through the whole crown (y 0..1), with the lobe's own tint
    // and, where `normalOf` is given, a soft normal per corner; leaves also get a little warmer
    // or cooler, lighter or darker, corner by corner, so no crown is one flat green
    const finish = (src, place, tint, normalOf) => {
      const g = src.index ? src.toNonIndexed() : src, a = g.getAttribute('position'), pos = [], colr = [], nrm = normalOf ? [] : null;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i), y = a.getY(i), z = a.getZ(i), p = place(x, y, z);
        pos.push(p[0], p[1], p[2]);
        const b = (0.62 + 0.5 * Math.min(1, Math.max(0, p[1]))) * tint;
        if (normalOf) {
          const nn = normalOf(x, y, z), l = Math.hypot(nn[0], nn[1], nn[2]) || 1;
          nrm.push(nn[0] / l, nn[1] / l, nn[2] / l);
          const j1 = jit(p[0], p[1], p[2], 71) - 0.5, j2 = jit(p[2], p[0], p[1], 37) - 0.5, lb = b * (1 + j1 * 0.24);
          colr.push(lb * (1 + j2 * 0.22), lb, lb * (1 - j2 * 0.3));
        } else colr.push(b, b, b);
      }
      src.dispose();
      return { pos, col: colr, nrm };
    };
    // a blob: an icosahedron with every corner pushed in or out a little
    const lobe = (cx, cy, cz, r, hh, seed, tint) => finish(new THREE.IcosahedronGeometry(0.5, 1), (x, y, z) => {
      const k = 0.84 + 0.32 * jit(x, y, z, seed);
      return [cx + x * 2 * r * k, cy + y * hh * k, cz + z * 2 * r * k];
    }, tint || 1, (x, y, z) => [x / r, (y * 2) / hh, z / r]);
    // a skirt of needles: a low six-sided cone, its rim uneven
    const skirt = (cx, y0, cz, r, hh, seed, tint) => finish(new THREE.ConeGeometry(0.5, 1, 6), (x, y, z) => {
      const rim = y < 0 ? 0.82 + 0.36 * jit(x, 0, z, seed) : 1;
      return [cx + x * 2 * r * rim, y0 + (y + 0.5) * hh + (y < 0 ? (jit(z, 1, x, seed) - 0.5) * hh * 0.16 : 0), cz + z * 2 * r * rim];
    }, tint || 1, (x, y, z) => (y > 0.49 ? [0, 1, 0] : [x, 0.55 + (y < 0 ? -0.25 : 0), z]));
    const trunk = finish(new THREE.CylinderGeometry(0.1, 0.18, 1, 5), (x, y, z) => [x, y + 0.5, z], 1);
    for (let i = 0; i < trunk.col.length; i++) trunk.col[i] = 1; // bark keeps its own colour
    return {
      trunk: merge([trunk]),
      maple: merge([lobe(-0.03, 0.42, 0.02, 0.47, 0.82, 1), lobe(0.1, 0.72, -0.05, 0.32, 0.54, 2, 1.04)]),
      oak: merge([lobe(0.12, 0.4, 0.05, 0.38, 0.72, 4), lobe(-0.2, 0.46, -0.08, 0.3, 0.62, 6, 0.97), lobe(0.02, 0.72, 0.04, 0.28, 0.52, 7, 1.05)]),
      birch: merge([lobe(0, 0.36, 0, 0.36, 0.66, 8), lobe(0.05, 0.74, 0.03, 0.25, 0.5, 9, 1.05)]),
      // the same trees for far away: one plain blob or cone and a three-sided trunk
      farTrunk: merge([Object.assign(finish(new THREE.CylinderGeometry(0.1, 0.18, 1, 3, 1, true), (x, y, z) => [x, y + 0.5, z], 1), { col: new Array(3 * 18).fill(1) })]),
      farBall: merge([finish(new THREE.IcosahedronGeometry(0.5, 0), (x, y, z) => [x, y + 0.5, z], 1, (x, y, z) => [x, y, z])]),
      farCone: merge([finish(new THREE.ConeGeometry(0.5, 1, 5, 1, true), (x, y, z) => [x, y + 0.5, z], 1, (x, y, z) => [x, 0.55, z])]),
      pine: merge([skirt(0.03, 0.0, -0.02, 0.5, 0.42, 10, 0.92), skirt(-0.05, 0.27, 0.04, 0.4, 0.42, 11), skirt(0.04, 0.55, 0.0, 0.27, 0.45, 12, 1.06)]),
      fir: merge([skirt(0, 0.0, 0, 0.5, 0.4, 13, 0.92), skirt(0, 0.24, 0, 0.38, 0.4, 14), skirt(0, 0.5, 0, 0.26, 0.5, 15, 1.05)]),
      shrub: merge([lobe(-0.1, 0.42, -0.04, 0.38, 0.8, 16), lobe(0.2, 0.36, 0.08, 0.3, 0.66, 17, 1.04)]),
    };
  }
  const CROWNS = ['maple', 'oak', 'birch', 'pine', 'fir', 'shrub'];
  // The species colours are picked to read on the 2D map; real foliage is darker and duller,
  // most of a crown being leaves in each other's shade.
  const leafCache = new Map();
  function leafCol(hexStr) {
    let k = leafCache.get(hexStr);
    if (!k) {
      const a = rgb(typeof hexStr === 'number' ? hexStr : hex(hexStr)), l = 0.3 * a[0] + 0.59 * a[1] + 0.11 * a[2];
      k = col(a.map((v) => (l + (v - l) * 0.72) * 0.8));
      leafCache.set(hexStr, k);
    }
    return k;
  }
  const BARK = { maple: 0x6a5a4c, oak: 0x4f4034, birch: 0xd8d5ca, 'pitch-pine': 0x6b4a38, apple: 0x5a4636, 'london-plane': 0xa8a08a, 'pin-oak': 0x4f4034, ginkgo: 0x6a5f52, 'quaking-aspen': 0xd9dccd, 'lodgepole-pine': 0x7a5a44, 'narrowleaf-cottonwood': 0x766a5c };
  const crownOf = (t, sp) => (sp.shrub ? 'shrub' : t.species === 'pitch-pine' || t.species === 'japanese-black-pine' || t.species === 'ryukyu-pine' ? 'pine' : CONIFER.has(t.species) ? 'fir' : t.species === 'oak' || t.species === 'pin-oak' ? 'oak' : t.species === 'birch' || t.species === 'quaking-aspen' ? 'birch' : 'maple');
  const spHashes = new Map();
  function spHash(id) {
    let h = spHashes.get(id);
    if (h == null) {
      h = 7;
      for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 99991;
      spHashes.set(id, h);
    }
    return h;
  }
  function rebuildTrees() {
    if (!treeGeos) {
      const shade = new THREE.CircleGeometry(1, 12);
      shade.rotateX(-Math.PI / 2);
      const pit = new THREE.PlaneGeometry(1, 1);
      pit.rotateX(-Math.PI / 2);
      treeGeos = Object.assign(makeTreeGeos(), { shade, pit });
    }
    const e = Tn.extent(), big = [Math.min(e[0], -1e5), Math.min(e[1], -1e5), Math.max(e[2], 1e5), Math.max(e[3], 1e5)];
    TG.forceAll = true;
    let all;
    try {
      all = [...D.list(Tr.TREES), ...TG.inBox(big)];
    } finally {
      TG.forceAll = false;
    }
    const buckets = new Map();
    for (const t of all) {
      const key = chunkKey(t.x, t.y);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(t);
    }
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), c3 = new THREE.Color(), yAxis = new THREE.Vector3(0, 1, 0);
    const barkDef = col(0x5b4636), barks = {};
    for (const id in BARK) barks[id] = col(BARK[id]);
    for (const key of [...treeChunks.keys()]) if (!buckets.has(key)) dropTreeChunk(key);
    for (const [key, list] of buckets) {
      // Skip chunks whose trees (and the ground under them) are the same as last time.
      let acc = 0;
      // heights and shapes are kept here, never on the trees: hand-placed ones are the saved records
      const z3 = new Map(), kindOf = new Map(), zSet = (t, z) => (z3.set(t, z), z);
      for (const t of list) acc += pitOf(t) * 1.37 + t.x * 31 + t.y * 17 + (t.scale || 1) * 7 + zSet(t, standAt(t.x, t.y)) * 13 + (t.species ? spHash(t.species) : 0);
      const sig = list.length + ':' + acc.toFixed(2);
      const old = treeChunks.get(key);
      if (old && old.sig === sig) continue;
      dropTreeChunk(key);
      const counts = {};
      for (const t of list) {
        const kd = crownOf(t, Tr.species(t.species));
        kindOf.set(t, kd);
        counts[kd] = (counts[kd] || 0) + 1;
      }
      // each mesh gets its own copy of the shared shape (same buffers) carrying aClose per tree
      const withClose = (src, count) => {
        const g = new THREE.BufferGeometry();
        for (const nm in src.attributes) g.setAttribute(nm, src.attributes[nm]);
        g.setIndex(src.index);
        g.setAttribute('aClose', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
        return g;
      };
      const closeHas = (t, kd) => (MB.closeup && MB.closeup.has(t.species, kd) ? 1 : 0);
      const meshes = { trunk: new THREE.InstancedMesh(withClose(treeGeos.trunk, list.length), mats.tree, list.length) };
      for (const kd of CROWNS) if (counts[kd]) (meshes[kd] = new THREE.InstancedMesh(withClose(treeGeos[kd], counts[kd]), mats.tree, counts[kd])).customDepthMaterial = mats.leafDepth;
      const n = { trunk: 0 };
      for (const kd of CROWNS) n[kd] = 0;
      // a patch of darker ground under every tree, lying on the slope: with sun shadows on, only a
      // small soft darkening round the foot of the trunk; with them off, a stand-in shadow (see treeShadeMat)
      const shade = new THREE.InstancedMesh(treeGeos.shade, mats.treeShade, list.length), q2 = new THREE.Quaternion(), nrm = new THREE.Vector3();
      let ns = 0;
      // a square of bare earth cut into the sidewalk round every street tree
      const nPit = list.reduce((a, t) => a + (pitOf(t) > 0 ? 1 : 0), 0);
      if (nPit) meshes.pit = new THREE.InstancedMesh(treeGeos.pit, mats.pit, nPit);
      n.pit = 0;
      const qz = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
      let cx = 0, cy = 0, cz = 0, zLo = Infinity, zHi = -Infinity;
      const recs = []; // each tree as drawn, for the close-up level (js/closeup.js)
      for (const t of list) {
        // no two alike: each tree a little wider or taller, lighter or darker, than its neighbour
        const hv = Math.abs(Math.sin(t.x * 12.9898 + t.y * 78.233) * 43758.5453) % 1, hv2 = Math.abs(Math.sin(t.x * 39.346 + t.y * 11.135) * 24634.6345) % 1;
        const sp = Tr.species(t.species), s = t.scale || 1, crown = sp.crown * s, z = z3.get(t);
        const conifer = CONIFER.has(t.species), palm = PALMS.has(t.species);
        const shrub = !!sp.shrub;
        const kind = kindOf.get(t), birch = kind === 'birch', oak = kind === 'oak';
        const form = TREE_FORM[t.species] || {};
        // (V3.crownRadius above must cover this crownW: yard trees keep their crowns in the lot)
        const trunkH = (form.trunk || 1) * (shrub ? crown * 0.1 : conifer ? crown * (kind === 'pine' ? 0.6 : 0.35) : palm ? crown * 2.2 : birch ? crown * 0.85 : oak ? crown * 0.42 : crown * 0.55);
        const crownH = (form.h || 1) * (shrub ? crown * 0.85 : conifer ? crown * (kind === 'pine' ? 1.75 : 2.1) : palm ? crown * 0.5 : birch ? crown * 1.5 : oak ? crown * 0.86 : crown * 0.98) * (0.9 + 0.22 * hv2);
        const crownW = (form.w || 1) * crown * (oak ? 1.12 : birch ? 0.86 : 1) * (0.92 + 0.16 * hv);
        q.setFromAxisAngle(yAxis, (t.x * 12.9898 + t.y * 78.233) % 6.283);
        ps.set(t.x, z - 0.1, -t.y);
        const tw = shrub ? 0.4 : Math.max(1, crown * 0.28) * (birch ? 0.6 : oak ? 1.2 : 1), bark = barks[t.species] || barkDef;
        sc.set(tw, trunkH + 0.3 + (shrub ? 0 : crownH * 0.25), tw); // the trunk runs on up into the crown
        const has = closeHas(t, kind);
        meshes.trunk.geometry.attributes.aClose.array[n.trunk] = has;
        meshes[kind].geometry.attributes.aClose.array[n[kind]] = has;
        meshes.trunk.setMatrixAt(n.trunk, mtx.compose(ps, q, sc));
        meshes.trunk.setColorAt(n.trunk++, c3.setRGB(bark[0], bark[1], bark[2]));
        const k = leafCol(sp.color), kb = 0.84 + 0.3 * hv2, warm = (hv - 0.5) * 0.16;
        ps.set(t.x, z + trunkH, -t.y);
        sc.set(crownW, crownH, crownW);
        meshes[kind].setMatrixAt(n[kind], mtx.compose(ps, q, sc));
        meshes[kind].setColorAt(n[kind]++, c3.setRGB(k[0] * kb * (1 + warm), k[1] * kb, k[2] * kb * (1 - warm)));
        recs.push({ x: t.x, y: t.y, z, kind, species: t.species, crown, crownW, crownH, trunkH, rot: (t.x * 12.9898 + t.y * 78.233) % 6.283, hv, hv2,
          leaf: [k[0] * kb * (1 + warm), k[1] * kb, k[2] * kb * (1 - warm)], bark });
        const pw = pitOf(t);
        if (pw > 0) {
          const seg = R.seg(t.src.id), g = R.geo(seg), near = G.nearestOnPoly(g.poly, t.x, t.y);
          const i0 = Math.min(near.i, g.poly.length - 2), ddx = g.poly[i0 + 1][0] - g.poly[i0][0], ddy = g.poly[i0 + 1][1] - g.poly[i0][1], dl = Math.hypot(ddx, ddy) || 1;
          const tx = ddx / dl, ty = ddy / dl, along = 1.6;
          const za = roadZNear(seg, t.x - tx * 0.8, t.y - ty * 0.8), zb = roadZNear(seg, t.x + tx * 0.8, t.y + ty * 0.8);
          q2.setFromAxisAngle(yAxis, Math.atan2(ty, tx)).multiply(qz.setFromAxisAngle(zAxis, Math.atan2(zb - za, 1.6)));
          ps.set(t.x, (za + zb) / 2 + 0.178, -t.y);
          sc.set(along, 1, pw);
          meshes.pit.setMatrixAt(n.pit++, mtx.compose(ps, q2, sc));
        }
        nrm.set(-(meshGroundAt(t.x + 1, t.y) - meshGroundAt(t.x - 1, t.y)) / 2, 1, (meshGroundAt(t.x, t.y + 1) - meshGroundAt(t.x, t.y - 1)) / 2).normalize();
        q2.setFromUnitVectors(yAxis, nrm);
        // a street tree's patch lies on the road and sidewalk, which stand a little above the
        // ground flattened under them: on the ground it would be hidden under the paving
        let zs = meshGroundAt(t.x, t.y) + 0.09;
        if (z > zs + 0.05) zs = z + 0.02; // standing on a dock: the patch lies on the deck
        const rseg = t.src && t.src.source === 'road' ? R.seg(t.src.id) : null;
        if (rseg) zs = Math.max(zs, roadZNear(rseg, t.x, t.y) + 0.2);
        ps.set(t.x, zs, -t.y);
        const sr = crown * (conifer ? 0.45 : 0.62);
        sc.set(sr, 1, sr);
        shade.setMatrixAt(ns++, mtx.compose(ps, q2, sc));
        zLo = Math.min(zLo, z);
        zHi = Math.max(zHi, z);
        cx += t.x;
        cy += z;
        cz -= t.y;
      }
      const [tkx, tky] = key.split(',').map(Number);
      const sph = new THREE.Sphere(new THREE.Vector3((tkx + 0.5) * CHUNK, (zLo + zHi) / 2, -(tky + 0.5) * CHUNK), Math.hypot(CHUNK * 0.71, (zHi - zLo) / 2 + 30) + 14);
      // a plain copy of every mesh for when the chunk is far off: it shares the same placements
      const far = [];
      for (const kind in meshes) {
        if (kind === 'pit') continue;
        const src = meshes[kind], fm = new THREE.InstancedMesh(kind === 'trunk' ? treeGeos.farTrunk : kind === 'pine' || kind === 'fir' ? treeGeos.farCone : treeGeos.farBall, mats.tree, 1);
        fm.instanceMatrix = src.instanceMatrix;
        if (kind !== 'trunk') fm.customDepthMaterial = mats.leafDepth;
        fm.instanceColor = src.instanceColor;
        fm.count = n[kind];
        fm.visible = false;
        fm.userData.lod = 'far';
        fm.boundingSphere = sph;
        far.push(fm);
        groups.trees.add(fm);
      }
      for (const kind in meshes) {
        const m = meshes[kind];
        m.count = n[kind];
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        // one bounding sphere for the chunk, so whole chunks are culled when off screen
        m.boundingSphere = sph;
        groups.trees.add(m);
      }
      shade.count = ns;
      shade.instanceMatrix.needsUpdate = true;
      shade.boundingSphere = sph;
      shadeGroup.add(shade);
      treeGen++;
      treeChunks.set(key, { sig, recs, meshes: [...Object.values(meshes), ...far], near: Object.keys(meshes).filter((kd) => kd !== 'pit').map((kd) => meshes[kd]), far, shade, cx: cx / list.length, cy: cy / list.length, cz: cz / list.length });
    }
    V3.stats.trees = all.length;
  }

  // ---- driveways, front walks and utility poles -------------------------------------------------

  // Height of the drawn ground at a map point: the very triangles of the ground mesh, which is
  // coarser than the terrain itself, so flat things laid on it neither sink nor float.
  // (a designer preview builds on its own flat ground at 0, not on the map's terrain under the origin)
  let flatGround = null;
  function meshGroundAt(x, y) {
    if (flatGround != null) return flatGround;
    if (!Tn.exists()) return Tn.groundAt(x, y);
    if (Tn.detail && Tn.detail()) return meshGroundDetail(x, y);
    const Gd = Tn.graded(), N = Tn.N, m = Tn.meta(), st = Tn.MESH_STEP, cell = m.sampleMeters * st;
    const fx = (x - m.originX) / cell, fy = (y - m.originY) / cell;
    const i = Math.floor(fx), j = Math.floor(fy);
    if (i < 0 || j < 0 || (i + 1) * st > N - 1 || (j + 1) * st > N - 1) return Tn.groundAt(x, y);
    const u = fx - i, w = fy - j;
    const za = Gd[j * st * N + i * st], zb = Gd[j * st * N + (i + 1) * st], zd = Gd[(j + 1) * st * N + i * st], ze = Gd[(j + 1) * st * N + (i + 1) * st];
    return u >= w ? za + (zb - za) * u + (ze - zb) * w : za + (ze - zd) * u + (zd - za) * w;
  }
  // meshGroundAt on a detail map: the triangles of the 4 m chunk of a detail tile, else of the base
  // chunks (their vertices are the graded ground at those points).
  function meshGroundDetail(x, y) {
    const e = Tn.extent();
    if (x < e[0] || y < e[1] || x >= e[2] || y >= e[3]) return Tn.groundAt(x, y);
    Tn.regrade();
    const m = Tn.meta(), F = Tn.FINE, TW = Tn.TILE;
    const fineHere = fineSet.has(Math.floor(x / TW) + ',' + Math.floor(y / TW));
    const cell = fineHere ? F * FINE_STEP : m.sampleMeters * Tn.MESH_STEP, ox = fineHere ? 0 : m.originX, oy = fineHere ? 0 : m.originY;
    const fx = (x - ox) / cell, fy = (y - oy) / cell, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j;
    const z = (a, b) => Tn.groundFine(Math.round((ox + a * cell) / F), Math.round((oy + b * cell) / F));
    const za = z(i, j), zb = z(i + 1, j), zd = z(i, j + 1), ze = z(i + 1, j + 1);
    return u >= w ? za + (zb - za) * u + (ze - zb) * w : za + (ze - zd) * u + (zd - za) * w;
  }
  // Height of a road's surface beside a map point.
  function roadZNear(seg, x, y) {
    const prof = Tn.roadProfile(seg);
    let best = Infinity, z = prof[0].z;
    for (let i = 0; i < prof.length - 1; i++) {
      const a = prof[i], b = prof[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
      const t = U.clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1), d = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
      if (d < best) {
        best = d;
        z = a.z + (b.z - a.z) * t;
      }
    }
    return z;
  }
  // Paving is kept per building between rebuilds: an edit to one house leaves the rest alone.
  // A road edit regrades the ground beside it (and the sidewalk the drive crosses): what is kept
  // carries the ground round its lot as it stood, and is laid again once that changes.
  let paveCache = new WeakMap(), paveEpoch = 0, paveSeen = -1;
  function lotGroundSig(b) {
    const lot = D.get('lots', b.lot);
    if (!lot || !lot.polygon) return '';
    const ring = lot.polygon;
    let t = '', cx = 0, cy = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 5));
      for (let j = 0; j < n; j++) t += Math.round(meshGroundAt(a[0] + ((c[0] - a[0]) * j) / n, a[1] + ((c[1] - a[1]) * j) / n) * 100) + ',';
      cx += a[0] / ring.length;
      cy += a[1] / ring.length;
    }
    return t + Math.round(meshGroundAt(cx, cy) * 100);
  }
  const dropKind = (kind) => {
    for (const c of groups.furniture.children.slice()) {
      if (c.userData.kind !== kind) continue;
      groups.furniture.remove(c);
      c.geometry.dispose();
      if (c.isInstancedMesh) c.dispose();
    }
  };
  function rebuildFurniture() {
    const tF = performance.now();
    dropKind('paving');
    dropKind('plants');
    const Fu = MB.furniture;
    if (!Fu) return;
    if (paveSeen !== paveEpoch) {
      paveCache = new WeakMap();
      gardenCache = new WeakMap();
      paveSeen = paveEpoch;
    }
    let flat = null;
    const parts = [];
    let total = 0;
    const asphalt = col(0x545557), concrete = col(0xb9b5ac), pale = col(0xa9a69e);
    // A strip of paving lying on the ground between two depths into the lot.
    const pave = (d, r, v0, v1, k, lift) => {
      const n = Math.max(1, Math.ceil((v1 - v0) / 1.5));
      const P = (u, v) => {
        const p = d.world(u, v);
        return w3(p[0], p[1], meshGroundAt(p[0], p[1]) + lift);
      };
      const um = (r.u0 + r.u1) / 2;
      for (let i = 0; i < n; i++) {
        const a = v0 + ((v1 - v0) * i) / n, b = v0 + ((v1 - v0) * (i + 1)) / n;
        flat.quad(P(r.u0, a), P(um, a), P(um, b), P(r.u0, b), k);
        flat.quad(P(um, a), P(r.u1, a), P(r.u1, b), P(um, b), k);
      }
    };
    for (const b of tileList('buildings')) {
      const d = Fu.dress(b);
      if (!d) continue;
      let gs = lotGroundSig(b);
      if (d.seg) gs += '|' + JSON.stringify(R.dims(d.seg)) + Math.round(roadZNear(d.seg, ...d.world(((d.drive || d.walk || { u0: 0, u1: 0 }).u0 + (d.drive || d.walk || { u0: 0, u1: 0 }).u1) / 2, 0)) * 100);
      const had = paveCache.get(d);
      if (had && had.gs === gs) {
        parts.push(had);
        total += had.pos.length;
        continue;
      }
      flat = new Geo();
      const light = B_hash(b.seed) % 4 === 0;
      for (const kind of ['drive', 'walk']) {
        const r = d[kind];
        if (!r) continue;
        const k = kind === 'walk' ? pale : light ? concrete : asphalt;
        let start = 0;
        if (d.seg) {
          // across the sidewalk at its own height, then a short ramp down onto the lot
          const mid = d.world((r.u0 + r.u1) / 2, 0), rz = roadZNear(d.seg, mid[0], mid[1]);
          // (each corner's own distance to the kerb or the sidewalk: furniture.js dress)
          const walked = R.dims(d.seg).sidewalk > 0;
          const ap = kind === 'drive' ? r.ap || [d.apron, d.apron] : r.gap || [0, 0];
          // at the sidewalk's height where there is one (a drive only if it crosses it), else the road's
          const raised = walked && (kind !== 'drive' || Math.min(ap[0], ap[1]) > 0.3);
          const top = rz + (raised ? 0.185 : 0.03);
          const A = (u, v, z) => {
            const p = d.world(u, v);
            return w3(p[0], p[1], z);
          };
          const G1 = (u, v) => {
            const p = d.world(u, v);
            return w3(p[0], p[1], meshGroundAt(p[0], p[1]) + 0.07);
          };
          if (kind === 'drive') {
            // across the sidewalk at its height from the kerb to the lot line, then down onto the lot
            const ramp = Math.min(0.9, r.v1 * 0.5);
            if (Math.max(ap[0], ap[1]) > 0.05) {
              flat.quad(A(r.u0, -ap[0], top), A(r.u1, -ap[1], top), A(r.u1, 0, top), A(r.u0, 0, top), k);
              curbLip(flat, A, r.u0, r.u1, [-ap[0], -ap[1]], top, rz, k);
            }
            flat.quad(A(r.u0, 0, top), A(r.u1, 0, top), G1(r.u1, ramp), G1(r.u0, ramp), k);
            start = ramp;
          } else {
            // the walk starts at the back of the sidewalk (or the road's edge) and eases down to the
            // ground over the first stretch, however far that is from the lot line
            const g = Math.max(ap[0], ap[1]), ramp = Math.min(0.9, (r.v1 + g) * 0.5) - g;
            if (r.row && r.v1 < 1.2) {
              // a shop row's front: the sidewalk carried on, level, right up to the shop doors
              flat.quad(A(r.u0, -ap[0], top), A(r.u1, -ap[1], top), A(r.u1, r.v1 + 0.05, top), A(r.u0, r.v1 + 0.05, top), k);
              continue;
            }
            flat.quad(A(r.u0, -ap[0], top), A(r.u1, -ap[1], top), G1(r.u1, ramp), G1(r.u0, ramp), k);
            start = ramp;
          }
        }
        pave(d, r, start, r.v1, k, 0.07);
      }
      const part = { pos: flat.pos, col: flat.col, gs };
      paveCache.set(d, part);
      V3.stats.paved = (V3.stats.paved || 0) + 1; // (for tests)
      parts.push(part);
      total += part.pos.length;
    }
    if (total) {
      const pos = new Float32Array(total), colr = new Float32Array(total);
      let o = 0;
      for (const p of parts) {
        pos.set(p.pos, o);
        colr.set(p.col, o);
        o += p.pos.length;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mats.paved);
      mesh.userData.flat = true;
      mesh.userData.kind = 'paving';
      groups.furniture.add(mesh);
    }
    try {
      buildYards(Fu);
    } finally {
      yardLod = null;
    }
    try {
      buildPads(Fu);
    } finally {
      yardLod = null;
    }
    buildGardens();
    V3.stats.furnitureMs = Math.round(performance.now() - tF);
  }
  // Works yards (furniture.js F.yard): worn asphalt with tyre tracks and oil, a concrete apron
  // along the docks, painted stalls, trailers at the docks with their dock seals and bumpers,
  // floodlights on poles and lamps over the docks. The fence is drawn with the fences.
  // ---- small things drawn two ways (a farm's pumpkins, a nursery's potted shrubs) ----
  // Their placements are sorted into PROP_CELL squares; within PROP_NEAR of the camera a square
  // draws the close-range shapes (UNIT_SHAPES pumpkin, pot, shrub), further off the plain boxes
  // (propDetail, as buildingLod and treeDetail do for buildings and trees).
  const PROP_CELL = 24, PROP_NEAR = 60, CAR_NEAR = 160; // (parked cars: a full car near, a box car beyond)
  let yardLod = null; // while buildYards runs: (x, z in three space) -> { near: Geo, far: Geo }
  const propCells = new Set(); // { near: [meshes], far: [meshes], x, y, z, close }
  function lodSink(range) {
    const cells = new Map();
    const at = (x, z) => {
      const ix = Math.floor(x / PROP_CELL), iz = Math.floor(z / PROP_CELL), key = ix + ',' + iz;
      let c = cells.get(key);
      if (!c) {
        c = { near: new Geo(), far: new Geo(), veh: { glass: new Geo(), paint: new Geo(), chrome: new Geo() }, x: (ix + 0.5) * PROP_CELL, z: (iz + 0.5) * PROP_CELL };
        c.near.inst = {};
        c.far.inst = {};
        cells.set(key, c);
      }
      return c;
    };
    at.cells = cells;
    at.range = range || PROP_NEAR;
    return at;
  }
  // the squares' meshes into group `grp`, the close ones hidden until propDetail looks
  function lodMeshes(sink, mat, grp, kind) {
    for (const c of sink.cells.values()) {
      const near = placedMeshes(c.near.inst, mat), far = placedMeshes(c.far.inst, mat);
      // (whole cars and the like come as triangles, in the flat material and the cars' own)
      if (c.near.count) near.push(new THREE.Mesh(c.near.build(), mat));
      for (const [k, m] of [['glass', vehicleGlassMat()], ['paint', vehicleMat('paint')], ['chrome', vehicleMat('chrome')]]) if (c.veh[k].count) near.push(new THREE.Mesh(c.veh[k].build(), m));
      let y = 0, ny = 0;
      for (const L of [...Object.values(c.near.inst), ...Object.values(c.far.inst)]) for (let i = 7; i < L.m.length; i += 12) y += L.m[i], ny++;
      const rec = { near, far, x: c.x, y: ny ? y / ny : 0, z: c.z, range: sink.range, close: false };
      for (const m of near) m.visible = false, m.userData.lod = 'near';
      for (const m of far) m.userData.lod = 'far';
      for (const m of [...near, ...far]) {
        m.userData.kind = kind;
        m.userData.lodAt = [rec.x, rec.z];
        m.userData.lodRange = rec.range; // (the engine package passes it on: where the two swap)
        grp.add(m);
      }
      if (near.length) propCells.add(rec);
    }
  }
  function propDetail(full) {
    const cp = camera.position;
    for (const c of propCells) {
      let r = c.near[0];
      while (r.parent) r = r.parent;
      if (r !== scene) {
        propCells.delete(c); // (its tile was rebuilt or dropped)
        continue;
      }
      const close = !!full || Math.hypot(c.x - cp.x, c.y - cp.y, c.z - cp.z) < c.range;
      if (c.close === close) continue;
      c.close = close;
      for (const m of c.near) m.visible = close;
      for (const m of c.far) m.visible = !close;
    }
  }
  V3.propDetail = propDetail;
  // how many placements of the two-way things are showing, close-range and plain (the tests)
  V3.propLodCounts = () => {
    let near = 0, far = 0;
    for (const c of propCells) {
      for (const m of c.near) if (m.visible) near += m.isInstancedMesh ? m.count : 1; // (a mesh of whole cars counts once)
      for (const m of c.far) if (m.visible) far += m.isInstancedMesh ? m.count : 1;
    }
    return { near, far };
  };
  function buildYards(Fu) {
    if (!Fu.yard) return;
    const pave = new Geo(), solid = new Geo(), lamps = new Geo(), carGlass = new Geo(), carPaint = new Geo(), carChrome = new Geo();
    solid.inst = {}; // boxes as placements of one unit box (TILES_AND_INSTANCING_PLAN.md)
    const lod = (yardLod = lodSink()); // (buildFurniture puts it back to null, however this ends)
    const vehSinks = { glass: carGlass, paint: carPaint, chrome: carChrome };
    const asphalt0 = col(0x5a5957), track0 = col(0x444341), apronK = col(0xaaa69d), line = col(0xd8d6cc);
    const gravel = col(0x8e8676), rut = col(0x6f675a); // a boatyard's ground: crushed stone, rutted where the trailers run
    const black = col(0x1e1f21), steel = col(0x8b8e94), head = col(0xcfd2d6), tyre = col(0x232426), legs = col(0x55585c);
    for (const b of tileList('buildings')) {
      const y = Fu.yard(b);
      if (!y) continue;
      const asphalt = y.gravel ? gravel : asphalt0, track = y.gravel ? rut : track0;
      const vx = y.world(0, 1), v0w = y.world(0, 0), vd = [vx[0] - v0w[0], vx[1] - v0w[1]];
      const angV = Math.atan2(-vd[0], -vd[1]); // a box's local z along the lot's depth
      const gz = (p) => meshGroundAt(p[0], p[1]);
      // a rectangle in the lot's frame, laid on the ground in cells of about 3 m
      const sheet = (u0, u1, v0, v1, k, lift) => frameSheet(pave, y.world, u0, u1, v0, v1, k, lift);
      // a farm's ground (furniture.js farmyard): ploughed earth, vine rows, mulch, hay, gravel; the
      // mown grass between orchard rows is left to the ground itself
      for (const f of y.fields || []) if (f.k !== 'grass') sheet(f.u0, f.u1, f.v0, f.v1, col(Fu.FIELD[f.k]), f.k === 'vine' || f.k === 'mulch' || f.k === 'stubble' ? 0.062 : 0.055);
      sheet(y.court.u0, y.court.u1, 0.9, y.court.v1, asphalt, 0.07);
      if (y.lane) sheet(y.lane.u0, y.lane.u1, y.lane.v0 - 0.2, y.lane.v1, asphalt, 0.07);
      if (y.back) sheet(y.back.u0, y.back.u1, y.back.v0, y.back.v1, apronK, 0.07);
      for (const ga of y.gravelAreas || []) sheet(ga[0], ga[1], ga[2], ga[3], gravel, 0.068);
      // the gateway: across the sidewalk at its height, then a short ramp down into the yard
      const g0 = y.gate.u0, g1 = y.gate.u1;
      if (y.seg) {
        gatewayIn(pave, y, g0, g1, 0.9, asphalt0, asphalt);
        sheet(y.court.u0, g0, 0, 0.9, asphalt, 0.07);
        sheet(g1, y.court.u1, 0, 0.9, asphalt, 0.07);
      } else sheet(y.court.u0, y.court.u1, 0, 0.9, asphalt, 0.07);
      // a concrete apron along the docks, and the tyre tracks: in through the gateway, and
      // backing up to each dock
      if (y.docks.length) sheet(y.docks[0] - 2.4, y.docks[y.docks.length - 1] + 2.4, y.wall.v - 4.5, y.wall.v - 0.05, apronK, 0.075);
      const strip = (u, va, vb, w, k, lift) => sheet(u - w / 2, u + w / 2, Math.min(va, vb), Math.max(va, vb), k, lift);
      // a tyre track: worn darkest where every truck runs, fading out along its length, a little
      // wider and fainter where they spread
      const tread = (u, va, vb, w, lift) => {
        const n = 5;
        for (let i = 0; i < n; i++) {
          const t = i / n, a1 = va + (vb - va) * t, b1 = va + (vb - va) * (t + 1 / n);
          const k = [0, 1, 2].map((c) => track[c] + (asphalt[c] * 0.97 - track[c]) * Math.min(1, 0.25 + t * 0.85));
          strip(u + Math.sin(u * 3.1 + i) * 0.06, a1, b1, w * (1 + t * 0.35), k, lift);
        }
      };
      const gc = (g0 + g1) / 2, reach = Math.max(4, y.wall.v * 0.7);
      for (const o of [-0.95, 0.95]) tread(gc + o, 0.2, reach, 0.5, 0.08);
      const apronV = y.docks.length ? y.wall.v - 4.5 : y.wall.v;
      for (const du of y.docks) for (const o of [-0.95, 0.95]) if (apronV - 1 > Math.max(1, y.wall.v - 18)) tread(du + o, apronV - 0.05, Math.max(1, y.wall.v - 18), 0.45, 0.082);
      // a workshop's bays: a concrete pad in front of each, tracks running out from it
      for (const bu of y.bays) {
        sheet(bu - 2.1, bu + 2.1, y.wall.v - 3.2, y.wall.v - 0.05, apronK, 0.075);
        for (const o of [-0.85, 0.85]) if (y.wall.v - 3.2 > 2) tread(bu + o, y.wall.v - 3.25, Math.max(1, y.wall.v - 12), 0.4, 0.082);
      }
      // stall lines
      for (const st of y.stalls) for (const su of [st.u0, st.u1]) strip(su, st.v0, st.v1, 0.1, line, 0.085);
      // docks: a black seal round each door, bumpers under it, a lamp over every other one
      const wallPt = (pu, out, z) => {
        const p = y.world(pu, y.wall.v - out);
        return [p[0], p[1], z];
      };
      const z0b = meshGroundAt(...y.world((y.wall.u0 + y.wall.u1) / 2, y.wall.v + 1));
      const angU = angV + Math.PI / 2;
      y.docks.forEach((du, i) => {
        const zb = z0b + 1.2;
        for (const o of [-1.5, 1.5]) {
          const p = wallPt(du + o, 0.22, 0);
          solid.box(p[0], zb + 1.45, -p[1], 0.17, 1.6, 0.22, angV, black); // seal pads either side
          const bp = wallPt(du + o * 0.75, 0.12, 0);
          solid.box(bp[0], zb - 0.2, -bp[1], 0.13, 0.2, 0.12, angV, black); // bumpers
        }
        const hp = wallPt(du, 0.22, 0);
        solid.box(hp[0], zb + 3.1, -hp[1], 1.67, 0.17, 0.22, angV, black); // the header
        if (i % 2 === 0) {
          const lp = wallPt(du + 2.15, 0.12, 0);
          solid.box(lp[0], zb + 3.6, -lp[1], 0.2, 0.14, 0.12, angV, legs);
          const lq = wallPt(du + 2.15, 0.245, 0);
          lamps.box(lq[0], zb + 3.6, -lq[1], 0.16, 0.1, 0.006, angV, [1, 1, 1]);
        }
      });
      // trailers backed up to the docks: a box on a running gear at the back, legs at the front
      for (const t of y.trailers) {
        if (t.kind) { jpTruck(solid, y, t, angV, gz, tyre); continue; }
        const vc = y.wall.v - 0.5 - t.len / 2, c = y.world(t.u, vc), g = gz(c), k = col(t.color);
        solid.box(c[0], g + 1.25 + 1.4, -c[1], 1.28, 1.4, t.len / 2, angV, k);
        const rw = y.world(t.u, y.wall.v - 0.5 - 2.3), gr = gz(rw);
        solid.box(rw[0], gr + 0.55, -rw[1], 1.22, 0.5, 1.5, angV, tyre);
        for (const o of [-0.9, 0.9]) {
          const lg = y.world(t.u + o, y.wall.v - 0.5 - t.len + 2.8);
          solid.box(lg[0], gz(lg) + 0.65, -lg[1], 0.07, 0.65, 0.07, angV, legs);
        }
      }
      // what stands about the yard: parked vehicles, pallets, a dumpster, containers, tanks
      for (const o of y.props) yardProp(solid, y, o, angV, gz, vehSinks);
      // floodlights on poles, each turned to the building
      for (const L of y.lights) {
        const p = y.world(L.u, L.v), g = gz(p), hgt = 9;
        solid.box(p[0], g + hgt / 2, -p[1], 0.09, hgt / 2, 0.09, angV, steel);
        const toward = [Math.sign((y.wall.u0 + y.wall.u1) / 2 - L.u) * 0.35, Math.sign(y.wall.v - L.v) * 0.6];
        const hq = y.world(L.u + toward[0], L.v + toward[1]);
        solid.box(hq[0], g + hgt, -hq[1], 0.42, 0.1, 0.3, angU, head);
        lamps.box(hq[0], g + hgt - 0.11, -hq[1], 0.36, 0.006, 0.25, angU, [1, 1, 1]);
      }
    }
    yardLod = null;
    lodMeshes(lod, mats.flat, groups.furniture, 'paving');
    for (const [geo, mat, flat] of [[pave, mats.yard, true], [solid, mats.flat, false], [lamps, mats.lamp, false], [carGlass, vehicleGlassMat(), false], [carPaint, vehicleMat('paint'), false], [carChrome, vehicleMat('chrome'), false]]) {
      for (const im of placedMeshes(geo.inst, mat)) {
        im.userData.kind = 'paving';
        groups.furniture.add(im);
      }
      if (!geo.count) continue;
      const g = geo.build();
      if (!g.attributes.normal) g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, mat);
      mesh.userData.kind = 'paving';
      if (flat) mesh.userData.flat = true;
      groups.furniture.add(mesh);
    }
  }
  // Home gardens (garden.js): patios, flower beds, shrubs and patio furniture. The fences go with
  // the fences. Built per garden and kept while the garden is the same.
  let gardenCache = new WeakMap();
  let gardenRecs = { bushes: [], flowers: [] }, gardenGen = 0; // garden plants as drawn, for the close level
  // a house's ground floor, as addBuilding sets it: its pad, lifted onto its foundation
  function floorOf(b) {
    return padOf(b) + foundLift(B.type(b.buildingType), b.resolved);
  }
  function buildGardens() {
    const Gd = MB.garden;
    if (!Gd) return;
    const flatParts = [], solidParts = [], plantParts = [];
    gardenRecs = { bushes: [], flowers: [] };
    const mulch = col(0x4a3828), stem = col(0x3f6b32), pot = col(0x9c5a3c), soil = col(0x3a2c22), steel = col(0x2a2b2d), grillK = col(0x1f2022);
    for (const b of tileList('buildings')) {
      const g = Gd.of(b);
      if (!g) continue;
      const gs = lotGroundSig(b) + '|' + floorOf(b).toFixed(3);
      let had = gardenCache.get(g);
      if (had && had.gs !== gs) had = null;
      if (!had) {
        V3.stats.gardensDrawn = (V3.stats.gardensDrawn || 0) + 1; // (for tests)
        const flat = new Geo(), solid = new Geo(), plant = new Geo(); // plants: bumped into, never stood on (walk.js)
        plant.anc = []; // round shrubs and bed flowers give way to the close level's own (js/closeup.js)
        solid.inst = {}; // boxes and shrubs: one unit shape each, placed (TILES_AND_INSTANCING_PLAN.md)
        plant.inst = {};
        const recs = { bushes: [], flowers: [] };
        const at = (pu, pv) => g.world(pu, pv);
        const gz = (pu, pv) => { const p = at(pu, pv); return meshGroundAt(p[0], p[1]); };
        const o0 = at(0, 0);
        // the box angle (about the vertical) that turns a box's local x along lot direction (du, dv)
        const wAng = (du, dv) => { const p = at(du, dv); return Math.atan2(-(p[1] - o0[1]), p[0] - o0[0]); };
        const angU = wAng(1, 0);
        // a box standing in the lot: centre (pu, pv), half sizes hx along its own x and hz across,
        // turned to angle ang (absolute; default along u), from za to zb above base (default the ground)
        const put = (geo, pu, pv, hx, hz, za, zb, k, ang, base) => {
          const p = at(pu, pv), z = base != null ? base : gz(pu, pv);
          geo.box(p[0], z + (za + zb) / 2, -p[1], hx, (zb - za) / 2, hz, ang != null ? ang : angU, k);
        };
        // both windings, for thin panels seen from either side
        const panel = (a, b, c, d, k) => { solid.quad(a, b, c, d, k); solid.quad(a, d, c, b, k); };
        // the lowest ground under a small round footprint, so nothing floats on the downhill side
        const lowAt = (pu, pv, r) => Math.min(gz(pu, pv), gz(pu + r, pv), gz(pu - r, pv), gz(pu, pv + r), gz(pu, pv - r));
        const samples = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step)), out = []; for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n); return out; };
        const edges = (rc) => [[[rc.u0, rc.v0], [rc.u1, rc.v0]], [[rc.u1, rc.v0], [rc.u1, rc.v1]], [[rc.u1, rc.v1], [rc.u0, rc.v1]], [[rc.u0, rc.v1], [rc.u0, rc.v0]]];
        // a rectangle laid on the ground: a top following the slope in small tiles, lift above it,
        // and an edge all round going down into the ground, so on a hill it neither floats nor gaps
        const slab = (geo, rc, lift, k, sideK) => {
          const us = samples(rc.u0, rc.u1, 1), vs = samples(rc.v0, rc.v1, 1);
          const Pt = (pu, pv) => { const p = at(pu, pv); return w3(p[0], p[1], gz(pu, pv) + lift); };
          for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) geo.quad(Pt(us[i], vs[j]), Pt(us[i + 1], vs[j]), Pt(us[i + 1], vs[j + 1]), Pt(us[i], vs[j + 1]), k);
          for (const [[a0, a1], [b0, b1]] of edges(rc)) {
            const ts = samples(0, 1, 1 / Math.max(1, Math.ceil(Math.hypot(b0 - a0, b1 - a1))));
            for (let i = 0; i < ts.length - 1; i++) {
              const pa = [a0 + (b0 - a0) * ts[i], a1 + (b1 - a1) * ts[i]], pb = [a0 + (b0 - a0) * ts[i + 1], a1 + (b1 - a1) * ts[i + 1]];
              const A = at(pa[0], pa[1]), Bp = at(pb[0], pb[1]), za = gz(pa[0], pa[1]), zb = gz(pb[0], pb[1]);
              panel(w3(A[0], A[1], za - 0.12), w3(Bp[0], Bp[1], zb - 0.12), w3(Bp[0], Bp[1], zb + lift), w3(A[0], A[1], za + lift), sideK);
            }
          }
        };
        // a deck: level boards at one height (the high side of its ground plus a step), on a skirt
        // that runs down to the ground all round
        const deckTop = (rc) => {
          let hi = -Infinity;
          for (const pu of samples(rc.u0, rc.u1, 1)) for (const pv of samples(rc.v0, rc.v1, 1)) hi = Math.max(hi, gz(pu, pv));
          return hi + 0.2 + (rc.lift || 0); // (a Japanese veranda, an engawa, stands higher: rc.lift)
        };
        const deck = (rc, k) => {
          const top = deckTop(rc), P = (pu, pv, z) => { const p = at(pu, pv); return w3(p[0], p[1], z); };
          const nb = Math.max(1, Math.round((rc.u1 - rc.u0) / 0.14));
          for (let i = 0; i < nb; i++) {
            const u0 = rc.u0 + ((rc.u1 - rc.u0) * i) / nb, u1 = rc.u0 + ((rc.u1 - rc.u0) * (i + 1)) / nb - 0.012;
            flat.quad(P(u0, rc.v0, top), P(u1, rc.v0, top), P(u1, rc.v1, top), P(u0, rc.v1, top), i % 3 === 1 ? shadeRgb(k, 0.94) : k);
            flat.quad(P(u1, rc.v0, top - 0.004), P(u1 + 0.012, rc.v0, top - 0.004), P(u1 + 0.012, rc.v1, top - 0.004), P(u1, rc.v1, top - 0.004), shadeRgb(k, 0.55));
          }
          const sk = shadeRgb(k, 0.68);
          for (const [[a0, a1], [b0, b1]] of edges(rc)) {
            const ts = samples(0, 1, 1 / Math.max(1, Math.ceil(Math.hypot(b0 - a0, b1 - a1) / 0.7)));
            for (let i = 0; i < ts.length - 1; i++) {
              const pa = [a0 + (b0 - a0) * ts[i], a1 + (b1 - a1) * ts[i]], pb = [a0 + (b0 - a0) * ts[i + 1], a1 + (b1 - a1) * ts[i + 1]];
              panel(P(pa[0], pa[1], gz(pa[0], pa[1]) - 0.1), P(pb[0], pb[1], gz(pb[0], pb[1]) - 0.1), P(pb[0], pb[1], top), P(pa[0], pa[1], top), sk);
            }
          }
          return top;
        };
        // a rounded shrub: a squashed ball of facets, lighter on top, set into the low side
        const ball = (pu, pv, r, h, k, cone, base) => {
          const c = at(pu, pv), z0 = base != null ? base : lowAt(pu, pv, r * 0.8) - 0.03, seg = 7, rings = cone ? 1 : 3;
          plant.anchor = cone ? null : [c[0], -c[1]];
          recs.bushes.push({ x: c[0], y: c[1], z: z0, r, h, color: k, cone: !!cone }); // a cone stays, under the close level's skin
          if (plant.inst) {
            // the unit ball or cone (UNIT_SHAPES), sized and set in place
            if (cone) plant.place('cone', [r, 0, 0, c[0], 0, h, 0, z0 + 0.05, 0, 0, r, -c[1]], k);
            else plant.place('ball', [r, 0, 0, c[0], 0, h, 0, z0, 0, 0, r, -c[1]], k);
            plant.anchor = null;
            return;
          }
          const P = (i, j) => {
            const a = (i / seg) * Math.PI * 2;
            if (cone) { const t = j; return w3(c[0] + Math.cos(a) * r * (1 - t), c[1] + Math.sin(a) * r * (1 - t), z0 + 0.05 + h * t); }
            const lat = -0.35 + (j / rings) * (Math.PI / 2 + 0.35), rr = r * Math.cos(lat);
            return w3(c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr, z0 + h * 0.36 + h * 0.64 * Math.sin(lat));
          };
          for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
            const kk = shadeRgb(k, 0.82 + 0.3 * ((j + 0.5) / rings));
            if (cone) plant.tri(P(i, 0), P(i + 1, 0), P(i, 1), kk);
            else plant.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), kk);
          }
          if (!cone) for (let i = 0; i < seg; i++) plant.tri(P(i, rings), P(i + 1, rings), w3(c[0], c[1], z0 + h), shadeRgb(k, 1.15));
          if (!cone) for (let i = 0; i < seg; i++) plant.tri(P(i + 1, 0), P(i, 0), w3(c[0], c[1], z0 + 0.04), shadeRgb(k, 0.7));
          plant.anchor = null;
        };
        // patios first: what stands on a deck stands on its boards
        const decks = [];
        for (const p of g.props) {
          if (p.t !== 'patio') continue;
          const k = col(hex(Gd.PATIO[p.mat]));
          if (p.mat === 'deck' || p.mat === 'engawa') decks.push({ rc: p, top: deck(p, k) });
          else {
            slab(flat, p, p.mat === 'gravel' ? 0.04 : 0.06, k, shadeRgb(k, 0.78));
            if (p.mat === 'gravel') {
              // gravel: a speckle of darker and lighter stones
              {
                const rr = U.mulberry32(Math.round(p.u0 * 911 + p.v0 * 173) >>> 0), n = Math.min(500, Math.round((p.u1 - p.u0) * (p.v1 - p.v0) * 6));
                for (let i = 0; i < n; i++) {
                  const su = p.u0 + rr() * (p.u1 - p.u0), sv = p.v0 + rr() * (p.v1 - p.v0), e = 0.03 + rr() * 0.03, z = gz(su, sv) + 0.043;
                  const Q = (du, dv) => { const q = at(su + du, sv + dv); return w3(q[0], q[1], z); };
                  flat.quad(Q(-e, -e), Q(e, -e), Q(e, e), Q(-e, e), shadeRgb(k, rr() < 0.5 ? 0.82 : 1.12));
                }
              }
            }
            if (p.mat !== 'concrete' && p.mat !== 'gravel') for (let bv = p.v0 + 0.45; bv < p.v1 - 0.1; bv += 0.45) {
              const Pt = (pu, pv) => { const q = at(pu, pv); return w3(q[0], q[1], gz(pu, pv) + 0.062); };
              const us = samples(p.u0, p.u1, 1);
              for (let i = 0; i < us.length - 1; i++) flat.quad(Pt(us[i], bv - 0.01), Pt(us[i + 1], bv - 0.01), Pt(us[i + 1], bv + 0.01), Pt(us[i], bv + 0.01), shadeRgb(k, 0.82));
            }
          }
        }
        const onRc = (rc, pu, pv) => pu > rc.u0 && pu < rc.u1 && pv > rc.v0 && pv < rc.v1;
        for (const p of g.props) {
          if (p.t === 'patio') continue;
          if (p.t === 'bed') {
            slab(solid, p, 0.08, mulch, shadeRgb(mulch, 0.8));
            const area = (p.u1 - p.u0) * (p.v1 - p.v0), n = Math.min(90, Math.round(area * 9));
            const rr = U.mulberry32(Math.round(p.u0 * 977 + p.v0 * 131) >>> 0);
            for (let k = 0; k < n; k++) {
              const fu = p.u0 + 0.08 + rr() * (p.u1 - p.u0 - 0.16), fv = p.v0 + 0.08 + rr() * (p.v1 - p.v0 - 0.16), hh = 0.18 + rr() * 0.22;
              const fp = at(fu, fv), fk = col(hex(p.flowers[k % p.flowers.length]));
              plant.anchor = [fp[0], -fp[1]];
              put(plant, fu, fv, 0.05, 0.05, 0.04, 0.08 + hh - 0.06, stem);
              put(plant, fu, fv, 0.07, 0.07, 0.08 + hh - 0.07, 0.08 + hh, fk);
              plant.anchor = null;
              recs.flowers.push({ x: fp[0], y: fp[1], z: gz(fu, fv) + 0.08, h: hh, color: fk, rot: rr() * 6.283 });
            }
            continue;
          }
          if (p.t === 'bush') { ball(p.u, p.v, p.r, p.h, col(hex(p.color)), p.shape === 'cone'); continue; }
          if (p.t === 'pool') {
            // a swimming pool: level at its highest corner, a pale coping round it, the water inset
            const cs = [[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]], zs = cs.map(([pu, pv]) => gz(pu, pv)), zt = Math.max(...zs) + 0.14, zl = Math.min(...zs) - 0.1;
            const a0 = at(0, 0), a1 = at(1, 0), pang = Math.atan2(-(a1[1] - a0[1]), a1[0] - a0[0]), c = at((p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2);
            solid.box(c[0], (zt + zl) / 2, -c[1], (p.u1 - p.u0) / 2 + 0.45, (zt - zl) / 2, (p.v1 - p.v0) / 2 + 0.45, pang, col(0xe4e0d6));
            const W = (pu, pv) => { const q = at(pu, pv); return w3(q[0], q[1], zt + 0.01); };
            flat.quad(W(p.u0, p.v0), W(p.u1, p.v0), W(p.u1, p.v1), W(p.u0, p.v1), col(0x3fa8d8));
            flat.quad(W(p.u0, p.v1), W(p.u1, p.v1), W(p.u1, p.v0), W(p.u0, p.v0), col(0x3fa8d8));
            continue;
          }
          // furniture: everything of one piece stands on one base, the deck's boards or the paving
          // at its middle; legs run a little below it so they meet a sloping patio
          const dk = decks.find((d) => onRc(d.rc, p.u, p.v));
          const paved = g.props.some((q) => q.t === 'patio' && q.mat !== 'deck' && q.mat !== 'engawa' && onRc(q, p.u, p.v));
          // on a porch: its floor, just under the house's (yard.js extras deckTop)
          const fixed = p.porch != null ? floorOf(b) - 0.05 : dk ? dk.top : null;
          const base = fixed != null ? fixed : gz(p.u, p.v) + (paved ? 0.06 : 0), legLow = fixed != null ? 0 : -0.1;
          const fr = p.fur ? col(hex(p.fur.frame)) : steel, seat = p.fur ? col(hex(p.fur.seat)) : steel;
          const P = (pu, pv, z) => { const q = at(pu, pv); return w3(q[0], q[1], base + z); };
          if (p.t === 'shisa') {
            // a gatepost a little over the wall, a shisa sitting on it looking out to the street (-v)
            const c = at(p.u, p.v), f = at(p.u, p.v - 1), gb = meshGroundAt(c[0], c[1]) - 0.03;
            put(solid, p.u, p.v, 0.2, 0.2, -0.05, p.h + 0.14, col(hex(p.post)), null, gb);
            shisaGeo(solid, c[0], c[1], gb + p.h + 0.14, [f[0] - c[0], f[1] - c[1]], 0.36, null, col(hex(p.color)));
            continue;
          }
          if (p.t === 'table') {
            const c = at(p.u, p.v);
            if (p.round) cyl(solid, c[0], c[1], base + 0.7, base + 0.74, p.r, 12, fr, fr);
            else put(solid, p.u, p.v, p.r * 1.2, p.r * 0.8, 0.7, 0.74, fr, null, base);
            put(solid, p.u, p.v, 0.03, 0.03, legLow, 0.7, fr, null, base);
            put(solid, p.u, p.v, 0.22, 0.22, 0, 0.03, fr, null, base);
          } else if (p.t === 'chair') {
            // (fu, fv): the way the chair faces, towards the table; (su, sv): across it
            const fu = Math.cos(p.ang), fv = Math.sin(p.ang), su = -fv, sv = fu, a = wAng(fu, fv);
            const L = (f, s) => [p.u + fu * f + su * s, p.v + fv * f + sv * s];
            put(solid, p.u, p.v, 0.21, 0.21, 0.42, 0.46, seat, a, base);
            for (const [f, s] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const q = L(f, s); put(solid, q[0], q[1], 0.017, 0.017, legLow, 0.42, fr, a, base); }
            // the back: two posts up from the back legs and a thin panel between them, leaning back
            for (const s of [-0.18, 0.18]) { const q = L(-0.19, s); put(solid, q[0], q[1], 0.017, 0.017, 0.46, 0.9, fr, a, base); }
            const b0 = L(-0.2, -0.19), b1 = L(-0.2, 0.19), t0 = L(-0.25, -0.19), t1 = L(-0.25, 0.19);
            panel(P(b0[0], b0[1], 0.58), P(b1[0], b1[1], 0.58), P(t1[0], t1[1], 0.88), P(t0[0], t0[1], 0.88), seat);
          } else if (p.t === 'lounger') {
            // a long low frame with a cushion, its head end raised at a slant
            put(solid, p.u, p.v - 0.2, 0.3, 0.72, 0.26, 0.3, seat, null, base);
            for (const lu of [-0.27, 0.27]) for (const lv of [-0.88, 0.88]) put(solid, p.u + lu, p.v + lv, 0.02, 0.02, legLow, 0.26, fr, null, base);
            const h0 = 0.52, h1 = 0.95;
            panel(P(p.u - 0.3, p.v + h0, 0.3), P(p.u + 0.3, p.v + h0, 0.3), P(p.u + 0.3, p.v + h1, 0.72), P(p.u - 0.3, p.v + h1, 0.72), seat);
            panel(P(p.u - 0.3, p.v + h1, 0.72), P(p.u + 0.3, p.v + h1, 0.72), P(p.u + 0.3, p.v + h1, 0.26), P(p.u - 0.3, p.v + h1, 0.26), fr);
          } else if (p.t === 'bench') {
            put(solid, p.u, p.v, 0.75, 0.2, 0.42, 0.47, seat, null, base);
            const b0 = [p.u - 0.75, p.v + 0.19], b1 = [p.u + 0.75, p.v + 0.19];
            panel(P(b0[0], b0[1], 0.52), P(b1[0], b1[1], 0.52), P(b1[0], b1[1] + 0.06, 0.85), P(b0[0], b0[1] + 0.06, 0.85), seat);
            for (const lu of [-0.65, 0.65]) {
              put(solid, p.u + lu, p.v, 0.03, 0.18, legLow, 0.42, fr, null, base);
              put(solid, p.u + lu, p.v + 0.2, 0.03, 0.03, 0.42, 0.85, fr, null, base);
            }
          } else if (p.t === 'umbrella') {
            const c = at(p.u, p.v), top = base + 2.35, k = col(hex(p.color)), seg = 8;
            solid.box(c[0], base + 1.2, -c[1], 0.022, 1.2, 0.022, 0, col(0xdedad0));
            for (let i = 0; i < seg; i++) {
              const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
              solid.tri(w3(c[0], c[1], top), w3(c[0] + Math.cos(a0) * p.r, c[1] + Math.sin(a0) * p.r, top - 0.42), w3(c[0] + Math.cos(a1) * p.r, c[1] + Math.sin(a1) * p.r, top - 0.42), i % 2 ? k : shadeRgb(k, 0.9));
            }
          } else if (p.t === 'grill') {
            const c = at(p.u, p.v);
            cyl(solid, c[0], c[1], base + 0.62, base + 0.95, 0.27, 10, grillK, grillK);
            for (const [lu, lv] of [[-0.15, -0.12], [0.15, -0.12], [0, 0.17]]) put(solid, p.u + lu, p.v + lv, 0.015, 0.015, legLow, 0.65, steel, null, base);
          } else if (p.t === 'rocker' || p.t === 'armchair') {
            // porch chairs, facing out: a rocking chair on curved runners, or a deep slatted armchair
            const fu = Math.cos(p.ang), fv = Math.sin(p.ang), su = -fv, sv = fu, a = wAng(fu, fv);
            const L = (f, s2) => [p.u + fu * f + su * s2, p.v + fv * f + sv * s2];
            const rock = p.t === 'rocker', sz = rock ? 0.44 : 0.36, hw = rock ? 0.21 : 0.27, armZ = rock ? 0.66 : 0.58;
            const sc = L(0, 0);
            put(solid, sc[0], sc[1], 0.22, hw, sz - 0.04, sz, seat, a, base);
            // the back, leaning
            const bf0 = rock ? -0.2 : -0.24, bf1 = rock ? -0.3 : -0.44, bz1 = rock ? 1.05 : 0.95;
            const b0 = L(bf0, -hw + 0.02), b1 = L(bf0, hw - 0.02), t0 = L(bf1, -hw + 0.02), t1 = L(bf1, hw - 0.02);
            panel(P(b0[0], b0[1], sz + 0.02), P(b1[0], b1[1], sz + 0.02), P(t1[0], t1[1], bz1), P(t0[0], t0[1], bz1), seat);
            for (const s2 of [-hw, hw]) {
              // arms on short posts
              const am = L(0, s2 * 1.08), fp2 = L(0.18, s2 * 1.08);
              put(solid, am[0], am[1], 0.24, rock ? 0.022 : 0.045, armZ - 0.03, armZ, fr, a, base);
              put(solid, fp2[0], fp2[1], 0.018, 0.018, sz, armZ - 0.03, fr, a, base);
            }
            if (rock) {
              // the runners: a shallow curve, lowest under the middle, with the legs standing on them
              const rz = (f) => 0.03 + 0.1 * ((f + 0.03) / 0.36) ** 2;
              for (const s2 of [-0.19, 0.19]) {
                for (let k = 0; k < 6; k++) {
                  const f0 = -0.4 + (0.74 * k) / 6, f1 = -0.4 + (0.74 * (k + 1)) / 6, q0 = L(f0, s2), q1 = L(f1, s2);
                  panel(P(q0[0], q0[1], rz(f0)), P(q1[0], q1[1], rz(f1)), P(q1[0], q1[1], rz(f1) + 0.045), P(q0[0], q0[1], rz(f0) + 0.045), fr);
                }
                for (const f of [-0.17, 0.17]) { const q = L(f, s2); put(solid, q[0], q[1], 0.018, 0.018, rz(f) + 0.04, sz - 0.04, fr, a, base); }
              }
            } else for (const [f, s2] of [[0.18, -0.24], [0.18, 0.24], [-0.22, -0.24], [-0.22, 0.24]]) { const q = L(f, s2); put(solid, q[0], q[1], 0.02, 0.02, 0, sz - 0.04, fr, a, base); }
          } else if (p.t === 'sidetable') {
            const c = at(p.u, p.v);
            cyl(solid, c[0], c[1], base + 0.5, base + 0.53, 0.21, 10, fr, fr);
            put(solid, p.u, p.v, 0.022, 0.022, 0, 0.5, fr, null, base);
            put(solid, p.u, p.v, 0.13, 0.13, 0, 0.025, fr, null, base);
          } else if (p.t === 'porchbench') {
            // a slatted bench along the wall, facing out
            const fu = Math.cos(p.ang), fv = Math.sin(p.ang), su = -fv, sv = fu, aS = wAng(su, sv);
            const L = (f, s2) => [p.u + fu * f + su * s2, p.v + fv * f + sv * s2];
            put(solid, p.u, p.v, 0.7, 0.2, 0.42, 0.46, seat, aS, base);
            const b0 = L(-0.19, -0.7), b1 = L(-0.19, 0.7), t0 = L(-0.25, -0.7), t1 = L(-0.25, 0.7);
            panel(P(b0[0], b0[1], 0.5), P(b1[0], b1[1], 0.5), P(t1[0], t1[1], 0.88), P(t0[0], t0[1], 0.88), seat);
            for (const s2 of [-0.66, 0.66]) {
              const q = L(0, s2), r2 = L(-0.2, s2);
              put(solid, q[0], q[1], 0.03, 0.18, 0, 0.42, fr, aS, base);
              put(solid, r2[0], r2[1], 0.025, 0.025, 0.42, 0.88, fr, aS, base);
            }
          } else if (p.t === 'planter') {
            const c = at(p.u, p.v), z0 = fixed != null ? fixed : Math.min(base, lowAt(p.u, p.v, 0.24));
            cyl(solid, c[0], c[1], z0 - (fixed != null ? 0 : 0.05), z0 + 0.42, 0.24, 8, pot, soil);
            ball(p.u, p.v, 0.26, 0.42, col(hex(p.color)), false, z0 + 0.3);
          } else if (p.t === 'firepit') {
            // a ring of stone blocks round a bed of ash, two logs laid crossways in it, glowing
            const c = at(p.u, p.v), n = 12, stone = col(0x8d8a84);
            for (let k = 0; k < n; k++) {
              const a = (k / n) * Math.PI * 2, su = p.u + Math.cos(a) * (p.r - 0.09), sv = p.v + Math.sin(a) * (p.r - 0.09);
              put(solid, su, sv, 0.16, 0.1, legLow, 0.34, k % 3 ? stone : shadeRgb(stone, 0.9), wAng(-Math.sin(a), Math.cos(a)), base);
            }
            cyl(solid, c[0], c[1], base + 0.02, base + 0.1, p.r - 0.16, 10, col(0x2a2624), col(0x3a3330));
            for (const [du, dv] of [[1, 0.35], [-0.35, 1]]) put(solid, p.u, p.v, 0.32, 0.06, 0.1, 0.22, col(0x5a3e28), wAng(du, dv), base);
            cyl(solid, c[0], c[1], base + 0.1, base + 0.16, 0.16, 6, col(0xe8742a), col(0xf2a03a));
          } else if (p.t === 'adirondack') {
            // a wooden lawn chair: a seat sloping back, a tall fan of back slats leaning well back,
            // broad flat arms on front posts (fu, fv: the way it faces)
            const fu = Math.cos(p.ang), fv = Math.sin(p.ang), su = -fv, sv = fu, a = wAng(fu, fv), k = p.color ? col(hex(p.color)) : seat;
            const L = (f, s2) => [p.u + fu * f + su * s2, p.v + fv * f + sv * s2];
            const s0 = L(0.28, -0.27), s1 = L(0.28, 0.27), s2b = L(-0.22, 0.27), s3 = L(-0.22, -0.27);
            panel(P(s0[0], s0[1], 0.38), P(s1[0], s1[1], 0.38), P(s2b[0], s2b[1], 0.3), P(s3[0], s3[1], 0.3), k);
            for (let i = 0; i < 5; i++) {
              // each back slat fans out a little toward the top
              const sb = -0.2 + i * 0.1, st = sb * 1.35, b0 = L(-0.22, sb - 0.04), b1 = L(-0.22, sb + 0.04), t1 = L(-0.52, st + 0.045), t0 = L(-0.52, st - 0.045);
              panel(P(b0[0], b0[1], 0.32), P(b1[0], b1[1], 0.32), P(t1[0], t1[1], 0.98 - Math.abs(i - 2) * 0.05), P(t0[0], t0[1], 0.98 - Math.abs(i - 2) * 0.05), k);
            }
            for (const sd of [-1, 1]) {
              const am = L(0.06, sd * 0.36);
              put(solid, am[0], am[1], 0.3, 0.065, 0.58, 0.61, k, a, base);
              for (const [f, h] of [[0.28, 0.58], [-0.2, 0.32]]) { const q = L(f, sd * 0.3); put(solid, q[0], q[1], 0.025, 0.025, legLow, h, k, a, base); }
            }
          } else if (p.t === 'pot') {
            // a pot (glazed or terracotta), a little wider at the rim, with its plant, some in flower
            const c = at(p.u, p.v), pk = col(hex(p.pot)), z0 = base, ph = Math.min(0.32, p.h * 0.45);
            cyl(solid, c[0], c[1], z0 - 0.03, z0 + ph, p.r, 8, pk, soil);
            cyl(solid, c[0], c[1], z0 + ph - 0.03, z0 + ph + 0.01, p.r + 0.02, 8, shadeRgb(pk, 1.08), soil);
            ball(p.u, p.v, p.r * 1.25, Math.max(0.2, p.h - ph + 0.1), col(hex(p.color)), false, z0 + ph - 0.05);
            if (p.bloom) ball(p.u, p.v, p.r * 0.75, 0.16, col(hex(p.bloom)), false, z0 + p.h - 0.02);
          } else if (p.t === 'niwaki') {
            // a tree clipped into cloud pads: a crooked trunk, a branch out to each pad, each pad a
            // flattened dome of dark needles
            const tk = col(0x4a3b2e), k = col(hex(p.color)), top = p.pads[0];
            put(solid, p.u, p.v, 0.08, 0.08, legLow, top.z - 0.05, tk, null, base);
            for (const q of p.pads) {
              const L = Math.hypot(q.du, q.dv);
              if (L > 0.05) put(solid, p.u + q.du / 2, p.v + q.dv / 2, L / 2, 0.03, q.z - 0.12, q.z - 0.06, tk, wAng(q.du, q.dv), base);
              ball(p.u + q.du, p.v + q.dv, q.r, q.r * 0.75, shadeRgb(k, 0.95 + ((q.r * 37) % 1) * 0.12), false, base + q.z - q.r * 0.3);
            }
          } else if (p.t === 'azalea') {
            // a low clipped azalea: a broad mound, flowers scattered over its top in season
            ball(p.u, p.v, p.r, p.h, col(hex(p.color)), false);
            if (p.bloom) {
              const bk = col(hex(p.bloom)), z0 = lowAt(p.u, p.v, p.r * 0.8) - 0.03, rr = U.mulberry32(Math.round(p.u * 733 + p.v * 197) >>> 0);
              for (let i = 0; i < 14; i++) {
                const a = rr() * Math.PI * 2, d = Math.sqrt(rr()) * p.r * 0.8, du = Math.cos(a) * d, dv = Math.sin(a) * d;
                const z = z0 + p.h * 0.36 + p.h * 0.64 * Math.sqrt(Math.max(0, 1 - (d / p.r) ** 2));
                put(solid, p.u + du, p.v + dv, 0.045, 0.045, z - 0.03, z + 0.03, bk, null, 0);
              }
            }
          } else if (p.t === 'potstand') {
            // a stepped plant stand against the wall: two shelves (the higher at the back) on side
            // frames, small pots on both
            const fk = col(0x6f6a62), shelves = [[0.32, 0.12], [0.62, -0.1]];
            for (const sd of [-1, 1]) put(solid, p.u + sd * (p.w / 2 - 0.02), p.v, 0.02, 0.24, legLow, 0.64, fk, null, base);
            for (const [z, dv] of shelves) put(solid, p.u, p.v + dv, p.w / 2, 0.11, z - 0.03, z, fk, null, base);
            for (const q of p.pots) {
              const [z, dv] = shelves[q.tier], c = at(p.u + q.o, p.v + dv), pk = col(hex(q.pot));
              cyl(solid, c[0], c[1], base + z, base + z + 0.16, q.r, 7, pk, soil);
              ball(p.u + q.o, p.v + dv, q.r * 1.3, 0.2, col(hex(q.color)), false, base + z + 0.12);
              if (q.bloom) ball(p.u + q.o, p.v + dv, q.r * 0.7, 0.1, col(hex(q.bloom)), false, base + z + 0.27);
            }
          } else if (p.t === 'laundry') {
            // two laundry stands (a weighted foot, a post, a crossarm) holding two poles along u, the
            // washing hanging from them
            const metal = col(0xc3c7ca), poleK = col(0x7f9fb0), hp = 1.72;
            for (const sd of [-1, 1]) {
              const su = p.u + sd * (p.len / 2 + 0.05);
              put(solid, su, p.v, 0.2, 0.3, legLow, 0.1, col(0x8a8a86), null, base);
              put(solid, su, p.v, 0.025, 0.025, 0.1, hp + 0.03, metal, null, base);
              put(solid, su, p.v, 0.025, 0.3, hp + 0.03, hp + 0.07, metal, null, base);
            }
            for (const pv of [p.v - 0.24, p.v + 0.24]) put(solid, p.u, pv, p.len / 2 + 0.2, 0.016, hp + 0.07, hp + 0.1, poleK, null, base);
            for (const w of p.wash || []) {
              const wv = w.pole ? p.v + 0.24 : p.v - 0.24, wk = col(hex(w.k)), u0 = p.u + w.o - w.w / 2, u1 = p.u + w.o + w.w / 2;
              panel(P(u0, wv, hp + 0.07), P(u1, wv, hp + 0.07), P(u1, wv, hp + 0.07 - w.h), P(u0, wv, hp + 0.07 - w.h), wk);
            }
          } else if (p.t === 'shed') {
            // a steel storage shed: a painted box on a dark plinth, a cap a little proud of it, two
            // sliding doors on the face toward the house (-v), each with a handle
            const k = col(hex(p.color)), dk = shadeRgb(k, 0.86);
            put(solid, p.u, p.v, p.w / 2, p.d / 2, legLow, 0.08, col(0x55575a), null, base);
            put(solid, p.u, p.v, p.w / 2, p.d / 2, 0.08, p.h, k, null, base);
            put(solid, p.u, p.v + 0.02, p.w / 2 + 0.04, p.d / 2 + 0.06, p.h, p.h + 0.06, shadeRgb(k, 1.06), null, base);
            for (const sd of [-1, 1]) {
              put(solid, p.u + sd * (p.w / 4), p.v - p.d / 2 - 0.006, p.w / 4 - 0.025, 0.006, 0.14, p.h - 0.1, dk, null, base);
              put(solid, p.u + sd * 0.07, p.v - p.d / 2 - 0.02, 0.012, 0.012, p.h * 0.45, p.h * 0.6, col(0x3a3b3d), null, base);
            }
          } else if (p.t === 'toora') {
            // a village kitchen house: dark timber walls on a coral-stone footing, a sliding door and
            // a window toward the main house, a low red-tile hip with white mortar along its hips
            const wood = col(0x5a4636), stone = col(0xcfc6ae), dk = col(0x2a2420), tileK = col(0xb5482f), mortar = col(0xe8e4dc), z0 = lowAt(p.u, p.v, Math.max(p.w, p.d) / 2) - 0.05;
            put(solid, p.u, p.v, p.w / 2, p.d / 2, 0, 0.45, stone, null, z0);
            put(solid, p.u, p.v, p.w / 2 - 0.05, p.d / 2 - 0.05, 0.45, p.h, wood, null, z0);
            put(solid, p.u - p.w / 4, p.v - p.d / 2 - 0.02, 0.6, 0.03, 0.5, 2.2, dk, null, z0); // the sliding door
            put(solid, p.u + p.w / 4, p.v - p.d / 2 - 0.02, 0.45, 0.03, 1.2, 1.9, col(0x3a4652), null, z0); // a window
            const ze = z0 + p.h, rise = 1.0, eu = p.w / 2 + 0.5, ev = p.d / 2 + 0.5, rv = ev - eu, R = (pu, pv, z) => { const q = at(pu, pv); return w3(q[0], q[1], z); };
            // the hip: a ridge along v, two long slopes and two triangular ends
            for (const su of [-1, 1]) panel(R(p.u + su * eu, p.v - ev, ze - 0.05), R(p.u + su * eu, p.v + ev, ze - 0.05), R(p.u, p.v + rv, ze + rise), R(p.u, p.v - rv, ze + rise), tileK);
            for (const sv of [-1, 1]) panel(R(p.u - eu, p.v + sv * ev, ze - 0.05), R(p.u + eu, p.v + sv * ev, ze - 0.05), R(p.u, p.v + sv * rv, ze + rise), R(p.u, p.v + sv * rv, ze + rise), tileK);
            const hip = (a0, a1) => { const q0 = at(a0[0], a0[1]), q1 = at(a1[0], a1[1]); beam(solid, [q0[0], q0[1], a0[2] + 0.04], [q1[0], q1[1], a1[2] + 0.04], 0.1, 0.07, mortar); };
            hip([p.u, p.v - rv, ze + rise], [p.u, p.v + rv, ze + rise]);
            for (const su of [-1, 1]) for (const sv of [-1, 1]) hip([p.u + su * eu, p.v + sv * ev, ze - 0.05], [p.u, p.v + sv * rv, ze + rise]);
          } else if (p.t === 'kura') {
            // a merchant's storehouse: thick white plaster walls on a footing of dark tiles to waist
            // height, a band between the storeys, a heavy dark door with a deep frame on the face toward
            // the house (-v), small barred windows with thick shutters above, a kawara gable roof with
            // deep eaves, its ridge along u, a ridge tile on top
            const plaster = col(0xeeeae0), tile = col(0x3e4246), dark = col(0x2a2826), rf = col(0x50555a), z0 = lowAt(p.u, p.v, Math.max(p.w, p.d) / 2) - 0.05;
            put(solid, p.u, p.v, p.w / 2, p.d / 2, 0, 1.0, tile, null, z0);
            put(solid, p.u, p.v, p.w / 2 - 0.04, p.d / 2 - 0.04, 1.0, p.h, plaster, null, z0);
            put(solid, p.u, p.v, p.w / 2 + 0.05, p.d / 2 + 0.05, p.h * 0.5, p.h * 0.5 + 0.18, plaster, null, z0); // the band
            put(solid, p.u, p.v - p.d / 2 - 0.02, 0.75, 0.06, 0.05, 2.35, plaster, null, z0); // the door's deep frame
            put(solid, p.u, p.v - p.d / 2 - 0.05, 0.55, 0.03, 0.08, 2.15, dark, null, z0); // the door
            for (const su of [-0.9, 0.9]) {
              put(solid, p.u + su, p.v - p.d / 2 - 0.02, 0.3, 0.04, p.h * 0.62, p.h * 0.62 + 0.55, dark, null, z0); // an upper window
              put(solid, p.u + su - 0.48, p.v - p.d / 2 - 0.04, 0.16, 0.05, p.h * 0.62 - 0.02, p.h * 0.62 + 0.57, plaster, null, z0); // its shutter, open
            }
            // the roof: two slopes and gable ends, eaves out 0.45 m all round, a ridge tile along the top
            const ze = z0 + p.h, rise = 1.5, eu = p.w / 2 + 0.45, ev = p.d / 2 + 0.45, R = (pu, pv, z) => { const q = at(pu, pv); return w3(q[0], q[1], z); };
            for (const sv of [-1, 1]) panel(R(p.u - eu, p.v + sv * ev, ze - 0.1), R(p.u + eu, p.v + sv * ev, ze - 0.1), R(p.u + eu, p.v, ze + rise), R(p.u - eu, p.v, ze + rise), rf);
            for (const su of [-1, 1]) { solid.quad(R(p.u + su * (p.w / 2), p.v - p.d / 2, ze), R(p.u + su * (p.w / 2), p.v + p.d / 2, ze), R(p.u + su * (p.w / 2), p.v, ze + rise - 0.05), R(p.u + su * (p.w / 2), p.v, ze + rise - 0.05), plaster); solid.quad(R(p.u + su * (p.w / 2), p.v, ze + rise - 0.05), R(p.u + su * (p.w / 2), p.v + p.d / 2, ze), R(p.u + su * (p.w / 2), p.v - p.d / 2, ze), R(p.u + su * (p.w / 2), p.v, ze + rise - 0.05), plaster); }
            put(solid, p.u, p.v, eu + 0.05, 0.14, p.h + rise - 0.05, p.h + rise + 0.12, tile, null, z0);
          } else if (p.t === 'lantern') {
            // a stone lantern (the kasuga kind): a foot, a post, a platform, the fire box with its
            // dark openings, a six-sided roof turned up at the eaves, a jewel on top
            const c = at(p.u, p.v), sk = col(0x9a978f), sk2 = shadeRgb(sk, 0.9), H = p.h, z0 = base - 0.05;
            cyl(solid, c[0], c[1], z0, z0 + 0.14, 0.26, 6, sk2, sk);
            cyl(solid, c[0], c[1], z0 + 0.14, z0 + H * 0.5, 0.09, 8, sk, null);
            cyl(solid, c[0], c[1], z0 + H * 0.5, z0 + H * 0.5 + 0.08, 0.24, 6, sk2, sk);
            const fb = z0 + H * 0.5 + 0.08, fh = Math.max(0.2, H * 0.2);
            put(solid, p.u, p.v, 0.15, 0.15, 0, fh, sk, null, fb);
            put(solid, p.u, p.v, 0.08, 0.152, fh * 0.25, fh * 0.8, col(0x2a2826), null, fb);
            put(solid, p.u, p.v, 0.152, 0.08, fh * 0.25, fh * 0.8, col(0x2a2826), null, fb);
            const rz = fb + fh, rr = 0.36, apex = w3(c[0], c[1], rz + 0.22);
            cyl(solid, c[0], c[1], rz, rz + 0.04, rr, 6, sk2, null);
            for (let i = 0; i < 6; i++) {
              const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2;
              solid.tri(apex, w3(c[0] + Math.cos(a1) * rr, c[1] - Math.sin(a1) * rr, rz + 0.04), w3(c[0] + Math.cos(a0) * rr, c[1] - Math.sin(a0) * rr, rz + 0.04), i % 2 ? sk : sk2);
            }
            cyl(solid, c[0], c[1], rz + 0.2, rz + 0.3, 0.06, 6, sk, sk);
            cyl(solid, c[0], c[1], rz + 0.3, rz + 0.36, 0.035, 6, sk2, sk2);
          } else if (p.t === 'basin') {
            // a round stone water basin, the water dark in its bowl, a bamboo spout over it
            const c = at(p.u, p.v), sk = col(0x8e8b84), z0 = Math.min(base, lowAt(p.u, p.v, p.r)) - 0.05;
            cyl(solid, c[0], c[1], z0, z0 + 0.4, p.r, 8, sk, shadeRgb(sk, 1.05));
            cyl(solid, c[0], c[1], z0 + 0.4, z0 + 0.405, p.r * 0.62, 8, col(0x34444c), col(0x3d5058));
            put(solid, p.u, p.v + p.r + 0.08, 0.04, 0.04, 0, 0.6, col(0xb9a46a), null, z0);
            put(solid, p.u, p.v + p.r * 0.6, 0.025, p.r * 0.5, 0.55, 0.6, col(0xc4ad74), null, z0);
          } else if (p.t === 'stone') {
            // a flat stepping stone (the big one before the veranda stands higher)
            const c = at(p.u, p.v), sk = col(0x8f8c84);
            cyl(solid, c[0], c[1], base - 0.08, base + p.h, p.r, 7, shadeRgb(sk, 0.85), shadeRgb(sk, 1 + ((Math.round(p.u * 13 + p.v * 7) % 5) - 2) * 0.03));
          } else if (p.t === 'rock') {
            // a garden rock: a squat, faceted lump, narrower on top
            const c = at(p.u, p.v), sk = col(0x7f7c75), z0 = lowAt(p.u, p.v, p.r) - 0.05;
            cyl(solid, c[0], c[1], z0, z0 + p.r * 0.55, p.r, 6, sk, null);
            cyl(solid, c[0], c[1], z0 + p.r * 0.55, z0 + p.r * 0.85, p.r * 0.72, 6, shadeRgb(sk, 1.05), null);
            cyl(solid, c[0], c[1], z0 + p.r * 0.85, z0 + p.r * 1.0, p.r * 0.42, 6, shadeRgb(sk, 1.1), shadeRgb(sk, 1.15));
          } else if (p.t === 'biggrill') {
            // a grill station: a steel cabinet on casters, a hooded grill on top, a shelf either side
            const steelK = col(0x9da2a6), dark = col(0x2c2e31);
            put(solid, p.u, p.v, 0.42, 0.3, 0.12, 0.86, steelK, null, base);
            put(solid, p.u, p.v - 0.301, 0.38, 0.005, 0.2, 0.8, shadeRgb(steelK, 0.82), null, base); // the doors
            put(solid, p.u, p.v, 0.4, 0.28, 0.86, 1.02, dark, null, base); // the hood
            put(solid, p.u, p.v + 0.04, 0.38, 0.22, 1.02, 1.1, shadeRgb(dark, 1.15), null, base);
            for (const sd of [-1, 1]) put(solid, p.u + sd * 0.64, p.v, 0.22, 0.27, 0.86, 0.89, steelK, null, base);
            for (const [lu, lv] of [[-0.36, -0.24], [0.36, -0.24], [-0.36, 0.24], [0.36, 0.24]]) put(solid, p.u + lu, p.v + lv, 0.035, 0.035, legLow, 0.12, dark, null, base);
          }
        }
        had = { gs, flat: { pos: flat.pos, col: flat.col }, solid: { pos: solid.pos, col: solid.col, inst: solid.inst }, plant: { pos: plant.pos, col: plant.col, anc: plant.anc, inst: plant.inst }, recs };
        gardenCache.set(g, had);
      }
      flatParts.push(had.flat);
      solidParts.push(had.solid);
      plantParts.push(had.plant);
      gardenRecs.bushes.push(...had.recs.bushes);
      gardenRecs.flowers.push(...had.recs.flowers);
    }
    gardenGen++;
    for (const [parts, mat, flat, kind] of [[flatParts, mats.paved, true, 'paving'], [solidParts, mats.flat, false, 'paving'], [plantParts, mats.plant, false, 'plants']]) {
      for (const im of placedMeshes(mergeInst(parts.map((p) => p.inst)), mat)) {
        im.userData.kind = kind;
        if (kind === 'plants') im.customDepthMaterial = mats.plantDepth;
        im.castShadow = !flat;
        groups.furniture.add(im);
      }
      const total = parts.reduce((s, p) => s + p.pos.length, 0);
      if (!total) continue;
      const pos = new Float32Array(total), colr = new Float32Array(total), anc = kind === 'plants' ? new Float32Array((total / 3) * 2) : null;
      let o = 0, oa = 0;
      for (const p of parts) {
        pos.set(p.pos, o);
        colr.set(p.col, o);
        o += p.pos.length;
        if (anc) { anc.set(p.anc, oa); oa += p.anc.length; }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
      if (anc) g.setAttribute('anchor', new THREE.BufferAttribute(anc, 2));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat);
      mesh.userData.kind = kind;
      if (kind === 'plants') mesh.customDepthMaterial = mats.plantDepth;
      if (flat) mesh.userData.flat = true;
      mesh.castShadow = !flat;
      groups.furniture.add(mesh);
    }
  }
  // Business lots (furniture.js F.pad): fresh asphalt with painted stalls, a raised walk along
  // the shop front, entries from the street, the drive-through lane with its curb, arrows, menu
  // board or canopy, a sign in the business's colour, light poles, and what stands about.
  function buildPads(Fu) {
    if (!Fu.pad) return;
    const pave = new Geo(), solid = new Geo(), lamps = new Geo(), carGlass = new Geo(), carPaint = new Geo(), carChrome = new Geo();
    solid.inst = {}; // boxes as placements of one unit box (TILES_AND_INSTANCING_PLAN.md)
    // (a mid-century roadside sign folds away near the camera: close-props.js googie draws it whole)
    const gfold = new Geo();
    gfold.anc = [];
    gfold.inst = {};
    const lod = (yardLod = lodSink(CAR_NEAR)); // (the parked cars; buildFurniture puts it back to null)
    const vehSinks = { glass: carGlass, paint: carPaint, chrome: carChrome };
    const asphalt = col(0x4f5053), line = col(0xe6e4dc), walkK = col(0xb9b5ac), curbK = col(0xa8a49b), steel = col(0x8b8e94), head = col(0xcfd2d6), white = col(0xf2f1ec), dark = col(0x24272b);
    for (const b of tileList('buildings')) {
      const y = Fu.pad(b);
      if (!y) continue;
      const vx = y.world(0, 1), v0w = y.world(0, 0), angV = Math.atan2(-(vx[0] - v0w[0]), -(vx[1] - v0w[1])), angU = angV + Math.PI / 2;
      const gz = (p) => meshGroundAt(p[0], p[1]);
      const sheet = (u0, u1, v0, v1, k, lift, geo2) => {
        if (u1 - u0 < 0.05 || v1 - v0 < 0.05) return;
        frameSheet(geo2 || pave, y.world, u0, u1, v0, v1, k, lift);
      };
      for (const r of y.paved) sheet(r.u0, r.u1, r.v0, r.v1, asphalt, 0.07);
      // entries: across the sidewalk at its height, then down into the lot
      for (const en of y.entries) {
        if (y.seg) gatewayIn(pave, y, en.u0, en.u1, y.strip, asphalt, asphalt);
        else sheet(en.u0, en.u1, 0, y.strip, asphalt, 0.07);
        if (en.v1 > y.strip + 0.05) sheet(en.u0, en.u1, y.strip, en.v1, asphalt, 0.07);
      }
      // the walk along the front: a step up, with its curb face
      const wk = y.walk;
      sheet(wk.u0, wk.u1, wk.v0, wk.v1, walkK, 0.2, solid);
      const c0 = y.world(wk.u0, wk.v0), c1 = y.world(wk.u1, wk.v0);
      solid.quad(w3(c0[0], c0[1], gz(c0) + 0.05), w3(c1[0], c1[1], gz(c1) + 0.05), w3(c1[0], c1[1], gz(c1) + 0.2), w3(c0[0], c0[1], gz(c0) + 0.2), curbK);
      // stall lines
      const strip = (u0, u1, v0, v1, k, lift) => sheet(u0, u1, v0, v1, k, lift);
      for (const st of y.stalls) {
        if (st.across) for (const sv of [st.v0, st.v1]) strip(st.u0, st.u1, sv - 0.05, sv + 0.05, line, 0.085);
        else for (const su of [st.u0, st.u1]) strip(su - 0.05, su + 0.05, st.v0, st.v1, line, 0.085);
      }
      // a shopping centre's planted islands: a curb round a bed of grass and mulch
      for (const isl of y.islands || []) {
        sheet(isl.u0 + 0.15, isl.u1 - 0.15, isl.v0 + 0.15, isl.v1 - 0.15, col(0x6f8a4c), 0.17, solid);
        for (const [a0, a1, b0, b1] of [[isl.u0, isl.u1, isl.v0, isl.v0 + 0.15], [isl.u0, isl.u1, isl.v1 - 0.15, isl.v1], [isl.u0, isl.u0 + 0.15, isl.v0, isl.v1], [isl.u1 - 0.15, isl.u1, isl.v0, isl.v1]]) {
          const c = y.world((a0 + a1) / 2, (b0 + b1) / 2);
          solid.box(c[0], gz(c) + 0.1, -c[1], (a1 - a0) / 2, 0.1, (b1 - b0) / 2, angV, curbK);
        }
      }
      // a hotel's drop-off loop: one way, in at one end and out at the other, round a curbed island
      if (y.loop) {
        const P2 = (pu, pv) => {
          const p = y.world(pu, pv);
          return w3(p[0], p[1], gz(p) + 0.086);
        };
        const arrow = (au, av, du, dv) => {
          const nx = -dv, ny = du;
          pave.tri(P2(au + du * 1.1, av + dv * 1.1), P2(au - du * 0.3 + nx * 0.6, av - dv * 0.3 + ny * 0.6), P2(au - du * 0.3 - nx * 0.6, av - dv * 0.3 - ny * 0.6), line);
          pave.quad(P2(au - du * 0.3 + nx * 0.18, av - dv * 0.3 + ny * 0.18), P2(au - du * 0.3 - nx * 0.18, av - dv * 0.3 - ny * 0.18), P2(au - du * 1.4 - nx * 0.18, av - dv * 1.4 - ny * 0.18), P2(au - du * 1.4 + nx * 0.18, av - dv * 1.4 + ny * 0.18), line);
        };
        const lp = y.loop, inn = y.entries[0], ou = y.entries[1];
        arrow((inn.u0 + inn.u1) / 2, Math.max(1, (y.strip + (inn.v1 || y.strip)) / 2), 0, 1);
        arrow((ou.u0 + ou.u1) / 2, Math.max(1, (y.strip + (ou.v1 || y.strip)) / 2), 0, -1);
        arrow(lp.u0 + (lp.u1 - lp.u0) * 0.3, lp.v, 1, 0);
        arrow(lp.u0 + (lp.u1 - lp.u0) * 0.7, lp.v, 1, 0);
        const isl = lp.island;
        if (isl) {
          // a curb round the island
          for (const [a0, a1, b0, b1] of [[isl.u0, isl.u1, isl.v1 - 0.15, isl.v1], [isl.u0, isl.u0 + 0.15, isl.v0, isl.v1], [isl.u1 - 0.15, isl.u1, isl.v0, isl.v1]]) {
            const c = y.world((a0 + a1) / 2, (b0 + b1) / 2);
            solid.box(c[0], gz(c) + 0.1, -c[1], (a1 - a0) / 2, 0.1, (b1 - b0) / 2, angV, curbK);
          }
        }
      }
      // the drive-through: edge lines, arrows, a curb on its outer side, and the window's menu board or canopy
      const L = y.lane;
      if (L) {
        const out = L.side === 'hi' ? 1 : -1, uo = L.u + out * (L.w / 2), ui = L.u - out * (L.w / 2);
        strip(Math.min(uo, uo - out * 0.12), Math.max(uo, uo - out * 0.12), L.v0, L.v1, line, 0.085);
        const cb0 = y.world(uo + out * 0.15, L.v0 + 2), cb1 = y.world(uo + out * 0.15, L.v1);
        const cl = Math.hypot(cb1[0] - cb0[0], cb1[1] - cb0[1]), cm = [(cb0[0] + cb1[0]) / 2, (cb0[1] + cb1[1]) / 2];
        solid.box(cm[0], gz(cm) + 0.12, -cm[1], 0.15, 0.12, cl / 2, angV, curbK);
        const arrow = (au, av, du, dv) => {
          const P2 = (pu, pv) => {
            const p = y.world(pu, pv);
            return w3(p[0], p[1], gz(p) + 0.086);
          };
          const nx = -dv, ny = du;
          pave.tri(P2(au + du * 1.1, av + dv * 1.1), P2(au - du * 0.3 + nx * 0.6, av - dv * 0.3 + ny * 0.6), P2(au - du * 0.3 - nx * 0.6, av - dv * 0.3 - ny * 0.6), line);
          pave.quad(P2(au - du * 0.3 + nx * 0.18, av - dv * 0.3 + ny * 0.18), P2(au - du * 0.3 - nx * 0.18, av - dv * 0.3 - ny * 0.18), P2(au - du * 1.4 - nx * 0.18, av - dv * 1.4 - ny * 0.18), P2(au - du * 1.4 + nx * 0.18, av - dv * 1.4 + ny * 0.18), line);
        };
        // flows round the back towards the side, then up the side to the front
        arrow(L.u, L.v1 - 4, 0, -1);
        arrow(L.u, (L.v0 + L.v1) / 2 - 2, 0, -1);
        arrow((L.back + L.u) / 2, L.v1, out, 0);
        const trimK = col(b.resolved.trimColor || '#e8e8e4');
        if (y.kind === 'fastfood' || y.kind === 'donut') {
          // the menu board by the lane, round from the window, facing the cars
          const mv = Math.max(y.wall.v + 2, y.wall.v1 - 1.6), mp = y.world(uo + out * 0.9, mv), g = gz(mp);
          for (const o of [-0.9, 0.9]) {
            const pp = y.world(uo + out * 0.9, mv + o);
            solid.box(pp[0], g + 1.0, -pp[1], 0.06, 1.0, 0.06, angV, dark);
          }
          solid.box(mp[0], g + 1.55, -mp[1], 0.16, 0.85, 1.15, angV, col(y.brand));
          lamps.box(mp[0], g + 1.55, -mp[1], 0.17, 0.7, 1.0, angV, [1, 1, 1]);
          const sp = y.world(uo + out * 0.6, mv - 2.6);
          solid.box(sp[0], gz(sp) + 0.65, -sp[1], 0.14, 0.65, 0.2, angV, dark); // the speaker post
        } else if (y.window) {
          // a canopy over the lane at the window, on posts at its outer edge
          const half = y.kind === 'bank' ? 3.2 : 2.4, ua = y.window.u, ub = uo + out * 0.5, um = (ua + ub) / 2;
          const cp = y.world(um, y.window.v), g = gz(cp), zc = g + 4.3;
          solid.box(cp[0], zc, -cp[1], Math.abs(ub - ua) / 2, 0.22, half, angV, trimK);
          solid.box(cp[0], zc - 0.18, -cp[1], Math.abs(ub - ua) / 2 + 0.03, 0.06, half + 0.03, angV, col(y.kind === 'bank' ? 0x3a3d42 : y.brand));
          for (const o of [-half + 0.3, half - 0.3]) {
            const pp = y.world(ub - out * 0.2, y.window.v + o);
            solid.box(pp[0], (g + zc) / 2, -pp[1], 0.15, (zc - g) / 2, 0.15, angV, trimK);
          }
          if (y.kind === 'bank') {
            const kp = y.world(uo + out * 0.35, y.window.v);
            solid.box(kp[0], g + 0.75, -kp[1], 0.35, 0.75, 0.45, angV, col(0x8b8e94)); // the teller kiosk
          }
        }
      }
      // the sign
      for (const sg of y.signs) {
        const p = y.world(sg.u, sg.v), g = gz(p), k = col(y.brand);
        if (sg.t === 'googie') {
          gfold.anchor = [p[0], -p[1]];
          googieGeo(lowDetail ? solid : gfold, y, sg, g);
          gfold.anchor = null;
          continue;
        }
        if (sg.t === 'monument') {
          solid.box(p[0], g + 0.25, -p[1], 1.5, 0.25, 0.45, angV, col(0xa8a39a));
          solid.box(p[0], g + 0.5 + 0.6, -p[1], 1.35, 0.6, 0.28, angV, k);
          lamps.box(p[0], g + 1.1, -p[1], 1.15, 0.42, 0.3, angV, [1, 1, 1]);
          solid.box(p[0], g + 1.22, -p[1], 1.15, 0.13, 0.32, angV, k);
          continue;
        }
        const cabW = sg.panels > 1 ? 1.9 : y.kind === 'gas' ? 1.3 : 1.8, cabH = sg.panels > 1 ? 3.3 : y.kind === 'gas' ? 1.9 : 1.3, cz = g + sg.h - cabH;
        for (const o of sg.panels > 1 || y.kind === 'gas' ? [-cabW + 0.3, cabW - 0.3] : [0]) {
          const pp = y.world(sg.u + o, sg.v);
          solid.box(pp[0], (g + cz) / 2, -pp[1], 0.16, (cz - g) / 2, 0.16, angV, steel);
        }
        solid.box(p[0], cz + cabH, -p[1], cabW, cabH, 0.32, angU - Math.PI / 2, k);
        if (sg.panels > 1) {
          for (let i = 0; i < sg.panels; i++) {
            const ph = (cabH * 2 - 0.3) / sg.panels, zc = cz + 0.15 + ph * (i + 0.5);
            lamps.box(p[0], zc, -p[1], cabW - 0.2, ph / 2 - 0.12, 0.34, angV, [1, 1, 1]);
          }
        } else if (y.kind === 'gas') {
          lamps.box(p[0], cz + cabH * 1.45, -p[1], cabW - 0.18, cabH * 0.42, 0.34, angV, [1, 1, 1]);
          for (let i = 0; i < 3; i++) solid.box(p[0], cz + 0.45 + i * 0.75, -p[1], cabW - 0.25, 0.26, 0.34, angV, i % 2 ? white : dark);
        } else {
          // a lit face with a band of the business's colour across it
          lamps.box(p[0], cz + cabH, -p[1], cabW - 0.25, cabH - 0.25, 0.34, angV, [1, 1, 1]);
          solid.box(p[0], cz + cabH * 0.8, -p[1], cabW - 0.25, cabH * 0.28, 0.36, angV, k);
        }
      }
      // light poles, heads turned to the lot
      const mid = (y.wall.u0 + y.wall.u1) / 2;
      for (const Lt of y.lights) {
        const p = y.world(Lt.u, Lt.v), g = gz(p), hgt = Lt.h || 7.5;
        solid.box(p[0], g + hgt / 2, -p[1], 0.08, hgt / 2, 0.08, angV, steel);
        const hq = y.world(Lt.u + Math.sign(mid - Lt.u) * 0.6, Lt.v + Math.sign(y.wall.v - Lt.v) * 0.3);
        solid.box(hq[0], g + hgt, -hq[1], 0.38, 0.09, 0.22, angU, head);
        lamps.box(hq[0], g + hgt - 0.1, -hq[1], 0.32, 0.006, 0.17, angU, [1, 1, 1]);
      }
      for (const o of y.props) yardProp(solid, y, o, angV, gz, vehSinks);
    }
    // a golf clubhouse's carts and flagpole (furniture.js F.club), with or without a lot of its own
    if (Fu.club) for (const b of tileList('buildings')) {
      const y = Fu.club(b);
      if (!y || !y.props.length) continue;
      const vx = y.world(0, 1), v0w = y.world(0, 0), angV = Math.atan2(-(vx[0] - v0w[0]), -(vx[1] - v0w[1]));
      for (const o of y.props) yardProp(solid, y, o, angV, (p) => meshGroundAt(p[0], p[1]), vehSinks);
    }
    yardLod = null;
    lodMeshes(lod, mats.flat, groups.furniture, 'paving');
    for (const [geo, mat, flat] of [[pave, mats.paved, true], [solid, mats.flat, false], [lamps, mats.lamp, false], [carGlass, vehicleGlassMat(), false], [carPaint, vehicleMat('paint'), false], [carChrome, vehicleMat('chrome'), false], [gfold, mats.plant, false]]) {
      for (const im of placedMeshes(geo.inst, mat)) {
        im.userData.kind = 'paving';
        if (mat === mats.plant) im.customDepthMaterial = mats.plantDepth;
        groups.furniture.add(im);
      }
      if (!geo.count) continue;
      const g = geo.build();
      if (!g.attributes.normal) g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, mat);
      if (mat === mats.plant) mesh.customDepthMaterial = mats.plantDepth;
      mesh.userData.kind = 'paving';
      if (flat) mesh.userData.flat = true;
      groups.furniture.add(mesh);
    }
  }
  // A mid-century roadside sign (furniture.js pad signs t 'googie'), plain: the pylon, the board
  // across it (its faces to the traffic both ways), the star or the arrow, the vacancy box. y.world
  // is the lot's frame (u along the street, v into the lot); the board runs along v.
  const GOOGIE_K = [0x3ab0a8, 0xe85a8a, 0xf0a030, 0x4a8ad8, 0xe8e4d8];
  function googieSign(sg) {
    const r = (j) => { const x = Math.sin((sg.seed + j * 13.7) * 91.7) * 43758.5453; return x - Math.floor(x); };
    return { post: GOOGIE_K[Math.floor(r(1) * GOOGIE_K.length)], board: GOOGIE_K[Math.floor(r(2) * GOOGIE_K.length)], z0: sg.h * 0.52, z1: sg.h * 0.84, r };
  }
  function googieGeo(geo, y, sg, g) {
    const S = googieSign(sg), e0 = y.world(0, 0), eu = y.world(1, 0), ang = Math.atan2(-(eu[1] - e0[1]), eu[0] - e0[0]);
    const box = (dv, z, hu, hz, hv, k) => { const c = y.world(sg.u, sg.v + dv); geo.box(c[0], z, -c[1], hu, hz, hv, ang, col(k)); };
    box(1.0, g + S.z0 / 2, 0.22, S.z0 / 2, 0.35, S.post); // the pylon up to the board
    box(1.0, g + (S.z0 + sg.h) / 2, 0.16, (sg.h - S.z0) / 2, 0.22, S.post); // and on up past it
    box(1.2, g + (S.z0 + S.z1) / 2, 0.22, (S.z1 - S.z0) / 2, 2.1, S.board); // the board
    if (sg.style === 'star') box(1.0, g + sg.h + 0.5, 0.1, 0.6, 0.6, 0xf2e070);
    if (sg.style === 'arrow') box(0.1, g + S.z0 - 0.6, 0.15, 0.3, 1.5, 0xf2e070);
    if (sg.hotel) box(1.6, g + S.z0 - 1.6, 0.18, 0.4, 1.0, 0x2a2c30); // the vacancy box
  }
  // One yard prop (furniture.js F.yard props), u/v in the lot's frame; vehicles face the building.
  const VEHICLES = new Set(['car', 'van', 'pickup', 'box-truck']);
  // colours for a built-in vehicle (vehicles.js roles), per paint + interior
  const vehPals = new Map();
  function vehPal(paint, interior, paint2) {
    paint2 = paint2 || '#ecebe4';
    const key = paint + '|' + interior + '|' + paint2;
    let p = vehPals.get(key);
    if (!p) {
      const k = col(paint), ki = col(interior);
      p = { paint: k, paintDark: shadeRgb(k, 0.5), interior: ki, interiorDark: shadeRgb(ki, 0.62), trim: col(0x1c1d1f), tyre: col(0x19191a), hub: col(0xc4c6c8), rim: col(0x9a9da2),
        light: col(0xf4f2ea), indicator: col(0xe0871c), tail: col(0xa8141a), plate: col(0xececE6), glass: [0, 0, 0], chrome: col(0xdadde0), grilleBar: col(0x5a5d62), paint2: col(paint2), glassDark: col(0x15191e), tank: col(0xcfd2d6), tankBand: col(0x8e9297), stop: col(0xb3141a), beaconRed: col(0xd01822), beaconBlue: col(0x1f4fd8) };
      vehPals.set(key, p);
    }
    return p;
  }
  // Vehicles reflect a small sky: a soft blue dome, a pale horizon, darker ground and a sun
  // spot, pre-filtered once (PMREM) and shared by the car paint, chrome and glass.
  let carEnvTex = null;
  function carEnv() {
    if (carEnvTex || !renderer) return carEnvTex;
    const sc = new THREE.Scene(), geo = new THREE.SphereGeometry(50, 32, 16), cols = [];
    const top = new THREE.Color(0x6f9ccc), hor = new THREE.Color(0xe9eef0), gnd = new THREE.Color(0x4d5240), c = new THREE.Color();
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i) / 50;
      if (h >= 0) c.copy(hor).lerp(top, Math.pow(h, 0.6));
      else c.copy(hor).lerp(gnd, Math.min(1, -h * 6));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.6, 8) }));
    sun.position.set(20, 32, 18);
    sc.add(sun);
    const pm = new THREE.PMREMGenerator(renderer);
    carEnvTex = pm.fromScene(sc, 0.02).texture;
    pm.dispose();
    geo.dispose();
    return carEnvTex;
  }
  function vehicleGlassMat() {
    if (!mats.carGlass) mats.carGlass = new THREE.MeshStandardMaterial({ color: 0x0e1418, metalness: 0.1, roughness: 0.05, envMap: carEnv(), envMapIntensity: 1.5, side: THREE.DoubleSide, transparent: true, opacity: 0.74, depthWrite: false }); // tinted: the cabin shows dimly
    return mats.carGlass;
  }
  // glossy metallic paint and bright chrome (vertex colours carry each car's paint)
  function vehicleMat(kind) {
    if (!mats.carPaint) {
      const env = carEnv();
      mats.carPaint = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.3, envMap: env, envMapIntensity: 1.1, side: THREE.DoubleSide });
      mats.carChrome = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.16, envMap: env, envMapIntensity: 1.2, side: THREE.DoubleSide });
    }
    return kind === 'chrome' ? mats.carChrome : mats.carPaint;
  }
  const TERRACE_UP = 0.12; // a restaurant patio's pavers stand this far up off the lot
  V3.ferryStats = { ferries: 0, dolphins: 0 }; // (a running count of what yardProp drew, for tests)
  // A Japanese truck backed up to a dock (furniture.js yard, biome.trucks 'jp'): a flat-fronted
  // cab-over cab and, behind it, an aluminium wing body (its gull-wing sides' hinge seams along the
  // roof edges, a few ribs) on a 10-tonne (12 m) or 4-tonne (8.4 m) chassis; or ('chassis40') a
  // 40 ft container on a skeletal chassis behind a cab-over tractor. All within 2.5 m wide, 3.8 m
  // high (the container 3.9). b(from, to, z0, z1, hw, k): a box from..to metres out from the dock.
  function jpTruck(geo, y, t, angV, gz, tyre) {
    const v0 = y.wall.v - 0.5, g = gz(y.world(t.u, v0 - t.len / 2)), body = col(t.color), cab = col(t.cab || '#eeeeea');
    const glass = col(0x1e2a33), dark = col(0x2a2b2d), seam = col(0x6a6e72), frame = col(0x3a3c3e);
    const b = (from, to, z0, z1, hw, k) => { const c = y.world(t.u, v0 - (from + to) / 2); geo.box(c[0], g + (z0 + z1) / 2, -c[1], hw, (z1 - z0) / 2, (to - from) / 2, angV, k); };
    const wheels = (at, hw) => { for (const a of at) b(a - 0.5, a + 0.5, 0, 1.0, hw, tyre); };
    const cabOver = (from, to, z0, z1, hw) => {
      b(from, to, z0, z1, hw, cab); // the cab
      b(to - 0.01, to + 0.02, z0 + (z1 - z0) * 0.5, z1 - 0.2, hw - 0.12, glass); // the windscreen
      for (const s of [-1, 1]) { const c = y.world(t.u + s * (hw + 0.005), v0 - (from + to) / 2 - 0.15); geo.box(c[0], g + z0 + (z1 - z0) * 0.68, -c[1], 0.01, (z1 - z0) * 0.17, (to - from) * 0.3, angV, glass); } // the door windows
      b(to - 0.05, to + 0.12, z0 - 0.05, z0 + 0.35, hw + 0.02, dark); // the bumper
      b(to - 0.02, to + 0.03, z0 + 0.45, z0 + 0.75, hw - 0.35, shadeRgb(cab, 0.8)); // the grille
    };
    if (t.kind === 'chassis40') {
      b(0, 12.2, 1.3, 3.89, 1.22, body); // the container
      for (let r = 0.6; r < 12.2; r += 0.6) b(r - 0.02, r + 0.02, 1.35, 3.84, 1.235, shadeRgb(body, 0.85)); // its corrugations
      b(0.2, 12.0, 0.95, 1.3, 0.5, frame); // the chassis's rails
      wheels([1.5, 2.8], 1.22);
      for (const s of [-0.9, 0.9]) { const c = y.world(t.u + s, v0 - 10.4); geo.box(c[0], g + 0.5, -c[1], 0.07, 0.5, 0.07, angV, frame); } // landing legs (up)
      b(10.8, 14.4, 0.6, 1.0, 0.55, frame); // the tractor's frame under the box
      wheels([11.8, 13.1, 15.4], 1.2);
      cabOver(14.3, 16.4, 0.65, 3.25, 1.24);
      return;
    }
    const big = t.kind === 'wing10', bl = big ? 9.6 : 6.2, zb = big ? 1.15 : 1.0, zt = big ? 3.75 : 3.2, hw = big ? 1.245 : 1.1;
    b(0, bl, zb, zt, hw, body); // the wing body
    for (const s of [-1, 1]) { const c = y.world(t.u + s * (hw - 0.02), v0 - bl / 2); geo.box(c[0], g + zt + 0.005, -c[1], 0.03, 0.012, bl / 2, angV, seam); } // the wings' hinge seams
    b(0, bl, zt, zt + 0.012, 0.03, seam); // the roof's middle seam
    for (let r = bl / 4; r < bl - 0.1; r += bl / 4) b(r - 0.03, r + 0.03, zb, zt + 0.01, hw + 0.01, shadeRgb(body, 0.88)); // ribs
    b(bl, bl + 0.4, zb, zt - 0.1, hw - 0.1, shadeRgb(body, 0.75)); // the front bulkhead
    b(0.3, t.len - 0.4, 0.55, zb, 0.45, frame); // the chassis
    wheels(big ? [1.6, 2.9, t.len - 1.2] : [1.4, t.len - 1.1], hw);
    cabOver(bl + 0.3, t.len, 0.5, big ? 3.05 : 2.75, big ? 1.22 : 1.08);
  }
  function yardProp(geo, y, o, angV, gz, veh) {
    const c = y.world(o.u, o.v), g = o.z != null ? o.z : gz(c), k = col(o.color); // (o.z: on a pier's deck, or afloat)
    // which way a vehicle faces: down the lot's depth, or across it (o.along === false) in a stall
    // laid sideways, nose toward o.face (+1 = +u, -1 = -u)
    let angCar = angV;
    if (o.along === false) {
      const a = y.world(1, 0), b = y.world(0, 0), f = o.face || 1;
      angCar = Math.atan2(-f * (a[0] - b[0]), -f * (a[1] - b[1]));
    }
    // an imported object standing in for this kind (assets.js): front toward +v for vehicles and
    // props laid down the lot's depth, across it otherwise; sized to the prop's length
    const AS = MB.assets;
    if (AS && AS.has(o.t)) {
      const a = AS.pick(o.t, Math.round(o.u * 131 + o.v * 17));
      if (a) {
        const turn = o.along ? 0 : Math.PI / 2;
        const s = o.len && a.len > 0.01 ? o.len / a.len : o.h && a.h > 0.01 ? o.h / a.h : 1;
        AS.addTo(geo, a, { x: c[0], y: g, z: -c[1], ang: VEHICLES.has(o.t) ? angCar : angV + turn, s, tint: o.color != null ? k : null });
        return;
      }
    }
    const hx = o.along ? o.w / 2 : o.len / 2, hz = o.along ? o.len / 2 : o.w / 2;
    // a box at an offset along the prop's length (+ toward the building) and height range
    const part = (dl, hl, za, zb, kk, inset) => {
      const p = y.world(o.u, o.v + dl), hw = o.w / 2 - (inset || 0);
      geo.box(p[0], g + (za + zb) / 2, -p[1], hw, (zb - za) / 2, hl, angV, kk);
    };
    const glass = col(0x22282e), dark = col(0x1e1f21);
    if (o.t === 'tank') {
      const r = o.len / 2;
      geo.box(c[0], g + 0.15, -c[1], r + 0.5, 0.15, r + 0.5, angV, col(0xa8a49b));
      cyl(geo, c[0], c[1], g + 0.3, g + o.h, r, 16, k, shadeRgb(k, 0.9));
      cyl(geo, c[0], c[1], g + o.h - 0.25, g + o.h + 0.06, r + 0.06, 16, shadeRgb(k, 0.8), shadeRgb(k, 0.86)); // the rim
      const lp = y.world(o.u + r + 0.15, o.v);
      geo.box(lp[0], g + o.h / 2, -lp[1], 0.08, o.h / 2, 0.3, angV, col(0x55585c)); // a ladder up the side
      return;
    }
    if (o.t === 'car' && MB.vehicles && !o.boxy) {
      // a parking lot's cars (yardLod): the whole car near the camera, the box car further off
      const L = yardLod ? yardLod(c[0], -c[1]) : null;
      if (L) {
        const keep = yardLod;
        yardLod = null;
        try {
          yardProp(L.near, y, o, angV, gz, L.veh);
          yardProp(L.far, y, Object.assign({}, o, { boxy: true }), angV, gz, null);
        } finally {
          yardLod = keep;
        }
        return;
      }
      const seed = Math.round(o.u * 131 + o.v * 17), vc = MB.vehicles.colours(seed);
      // (o.shape names a particular vehicle, in its own colours: a police cruiser, an ambulance)
      const S = o.shape ? MB.vehicles.get(o.shape) : null;
      MB.vehicles.emit(S ? S.id : MB.vehicles.parkedShape(seed), { solid: geo, glass: veh && veh.glass, paint: veh && veh.paint, chrome: veh && veh.chrome }, S ? vehPal(S.paint || vc.paint, S.interior || vc.interior, S.paint2) : vehPal(o.color || vc.paint, vc.interior), { x: c[0], y: g, z: -c[1], ang: angCar, lite: true });
      return;
    }
    if (o.t === 'van' && MB.vehicles) {
      const vc = MB.vehicles.colours(Math.round(o.u * 131 + o.v * 17));
      MB.vehicles.emit('van', { solid: geo, glass: veh && veh.glass, paint: veh && veh.paint, chrome: veh && veh.chrome }, vehPal(o.color || '#e6e6e2', vc.interior), { x: c[0], y: g, z: -c[1], ang: angCar, lite: true });
      return;
    }
    if (o.t === 'car') {
      part(0, o.len / 2, 0.25, 0.9, k);
      part(-0.25, o.len * 0.24, 0.9, o.h - 0.05, glass, 0.12);
      part(-0.25, o.len * 0.22, o.h - 0.07, o.h, k, 0.14);
      part(0, o.len / 2 - 0.4, 0, 0.3, dark, 0.1);
      return;
    }
    if (o.t === 'van') {
      part(-0.3, o.len / 2 - 0.3, 0.35, o.h, k);
      part(o.len / 2 - 0.45, 0.45, 0.35, 1.05, k, 0.02); // the bonnet
      part(o.len / 2 - 0.62, 0.05, 1.3, o.h - 0.25, glass, 0.06); // the windscreen
      part(0, o.len / 2 - 0.5, 0, 0.38, dark, 0.1);
      return;
    }
    if (o.t === 'pickup') {
      part(o.len * 0.15, o.len * 0.35, 0.4, 1.05, k); // bonnet and cab floor
      part(o.len * 0.06, o.len * 0.14, 1.05, o.h, glass, 0.12);
      part(o.len * 0.06, o.len * 0.13, o.h - 0.06, o.h, k, 0.14);
      part(-o.len * 0.3, o.len * 0.2, 0.4, 1.05, shadeRgb(k, 0.85)); // the bed
      part(0, o.len / 2 - 0.4, 0, 0.42, dark, 0.1);
      return;
    }
    if (o.t === 'box-truck') {
      part(o.len / 2 - 1.0, 1.0, 0.45, 2.5, k, 0.08); // cab
      part(o.len / 2 - 0.15, 0.06, 1.5, 2.3, glass, 0.18);
      part(-1.1, o.len / 2 - 1.1, 0.9, o.h, col(0xe8e8e4));
      part(0, o.len / 2 - 0.6, 0, 0.6, dark, 0.15);
      return;
    }
    if (o.t === 'pallets') {
      geo.box(c[0], g + 0.07, -c[1], hx, 0.07, hz, angV, col(0x9a7a4c));
      geo.box(c[0], g + 0.14 + (o.h - 0.14) / 2, -c[1], hx - 0.04, (o.h - 0.14) / 2, hz - 0.04, angV, (o.u * 7) % 2 < 1 ? col(0xc9b48a) : col(0xd6d6cf));
      return;
    }
    if (o.t === 'dumpster') {
      geo.box(c[0], g + 0.15 + (o.h - 0.15) / 2, -c[1], hx, (o.h - 0.15) / 2, hz, angV, k);
      geo.box(c[0], g + o.h + 0.04, -c[1], hx + 0.04, 0.04, hz + 0.04, angV, shadeRgb(k, 0.7));
      return;
    }
    if (o.t === 'enclosure') {
      // three masonry walls round a dumpster, open on one side (o.open, in the lot's frame)
      const hu = o.along ? o.w / 2 : o.len / 2, hv = o.along ? o.len / 2 : o.w / 2, op = o.open || [0, 1];
      for (const sd of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (sd[0] === op[0] && sd[1] === op[1]) continue;
        const p = y.world(o.u + sd[0] * (hu - 0.1), o.v + sd[1] * (hv - 0.1));
        geo.box(p[0], g + o.h / 2, -p[1], sd[0] ? 0.1 : hu, o.h / 2, sd[0] ? hv : 0.1, angV, k);
      }
      geo.box(c[0], g + 0.68, -c[1], hu - 0.45, 0.6, hv - 0.45, angV, col(0x2f5a3a));
      return;
    }
    if (o.t === 'icebox' || o.t === 'propane') {
      geo.box(c[0], g + o.h / 2, -c[1], hx, o.h / 2, hz, angV, k);
      geo.box(c[0], g + o.h - 0.12, -c[1], hx + 0.01, 0.12, hz + 0.01, angV, o.t === 'icebox' ? col(0x2f6db3) : col(0x8b8e94));
      return;
    }
    if (o.t === 'flag') {
      cyl(geo, c[0], c[1], g, g + o.h, 0.055, 8, col(0xd8d6d0), col(0xd8d6d0));
      const fp2 = y.world(o.u + 0.78, o.v);
      geo.box(fp2[0], g + o.h - 0.55, -fp2[1], 0.72, 0.45, 0.02, angV, k);
      return;
    }
    if (o.t === 'bollard') {
      cyl(geo, c[0], c[1], g, g + o.h, 0.11, 8, k, k);
      return;
    }
    if (o.t === 'terrace') {
      // a restaurant patio: pavers a step up off the lot, a low black rail round its open sides,
      // with a way in at the front beside the wall (o.away: the way out from the wall along u)
      const hu = o.len / 2, hv = o.w / 2, a = o.away || 1, top = g + TERRACE_UP, railK = col(0x2b2d30);
      geo.box(c[0], g + TERRACE_UP / 2 - 0.05, -c[1], hu, TERRACE_UP / 2 + 0.05, hv, angV, k);
      const at = (pu, pv, hu2, hv2, za, zb) => { const p = y.world(pu, pv); geo.box(p[0], top + (za + zb) / 2, -p[1], hu2, (zb - za) / 2, hv2, angV, railK); };
      const run = (u0, v0, u1, v1) => {
        // a top rail and a lower one on posts about 1.6 m apart, from (u0, v0) to (u1, v1), along u or v
        const l = Math.hypot(u1 - u0, v1 - v0), alongU = Math.abs(u1 - u0) > Math.abs(v1 - v0), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
        if (l < 0.3) return;
        for (const [za, zb] of [[0.86, 0.9], [0.3, 0.33]]) at(mu, mv, alongU ? l / 2 : 0.025, alongU ? 0.025 : l / 2, za, zb);
        const n = Math.max(1, Math.round(l / 1.6));
        for (let i = 0; i <= n; i++) at(u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n, 0.03, 0.03, 0, 0.9);
      };
      const uw = o.u - a * hu, uo = o.u + a * hu, v0 = o.v - hv + 0.05, v1 = o.v + hv - 0.05;
      run(uw + a * 1.3, v0, uo - a * 0.05, v0); // the front, open by the wall
      run(uo - a * 0.05, v0, uo - a * 0.05, v1);
      run(uw, v1, uo - a * 0.05, v1);
      return;
    }
    if (o.t === 'table') {
      // a patio table under an umbrella, with a chair on each side; on a terrace, up on its pavers
      const gt = g + (o.terrace ? TERRACE_UP : 0);
      geo.box(c[0], gt + 0.74, -c[1], 0.45, 0.03, 0.45, angV, col(0x5a4a3a));
      geo.box(c[0], gt + 0.37, -c[1], 0.05, 0.37, 0.05, angV, col(0x3a3d42));
      cyl(geo, c[0], c[1], gt + 0.77, gt + o.h, 0.03, 6, col(0xd8d6d0), null);
      if (o.chairs) {
        // slim metal chairs: a thin seat on four legs, a thin back on the side away from the table
        const chairK = col(0x34373b), bx = (pu, pv, hu, hv, za, zb) => { const p = y.world(pu, pv); geo.box(p[0], gt + (za + zb) / 2, -p[1], hu, (zb - za) / 2, hv, angV, chairK); };
        for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const cu = o.u + du * 0.75, cv = o.v + dv * 0.75;
          bx(cu, cv, 0.2, 0.2, 0.43, 0.46);
          for (const [lu, lv] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) bx(cu + lu, cv + lv, 0.012, 0.012, 0, 0.43);
          bx(cu + du * 0.19, cv + dv * 0.19, du ? 0.012 : 0.19, du ? 0.19 : 0.012, 0.56, 0.84);
          for (const s of [-0.17, 0.17]) bx(cu + du * 0.19 + (du ? 0 : s), cv + dv * 0.19 + (du ? s : 0), 0.012, 0.012, 0.46, 0.84);
        }
      }
      const top = gt + o.h, r2 = 1.25, ap = w3(c[0], c[1], top + 0.35);
      const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([du, dv]) => {
        const p = y.world(o.u + du * r2, o.v + dv * r2);
        return w3(p[0], p[1], top);
      });
      for (let i = 0; i < 4; i++) {
        geo.tri(cs[i], cs[(i + 1) % 4], ap, i % 2 ? shadeRgb(k, 0.86) : k);
        geo.tri(cs[(i + 1) % 4], cs[i], ap, shadeRgb(k, 0.7));
      }
      return;
    }
    if (o.t === 'golfcart') {
      // a golf cart: a low tub with a taller cowl at the nose, a bench seat, a canopy roof on four
      // posts over a windscreen, two bags in the rack behind, small wheels. o.nose: which way along
      // its length it points (+1 = +u, or +v when along)
      const L = o.len, Wd = o.w, nz = o.nose || 1, seatK = col(0xd9d4c4), dark = col(0x2a2c30), tyre = col(0x19191a);
      const at = (dl, dw, hl, hw, za, zb, kk) => {
        const p = o.along ? y.world(o.u + dw, o.v + dl * nz) : y.world(o.u + dl * nz, o.v + dw);
        geo.box(p[0], g + (za + zb) / 2, -p[1], o.along ? hw : hl, (zb - za) / 2, o.along ? hl : hw, angV, kk);
      };
      at(0, 0, L / 2 - 0.1, Wd / 2 - 0.05, 0.24, 0.62, k); // the tub
      at(L / 2 - 0.4, 0, 0.3, Wd / 2 - 0.05, 0.62, 0.95, k); // the cowl
      at(-0.05, 0, 0.32, Wd / 2 - 0.1, 0.62, 0.74, seatK); // the seat
      at(-0.42, 0, 0.06, Wd / 2 - 0.1, 0.74, 1.18, seatK); // its back
      at(-L / 2 + 0.38, 0, 0.3, Wd / 2 - 0.15, 0.62, 0.7, dark); // the bag well
      for (const dw of [-0.22, 0.22]) at(-L / 2 + 0.32, dw, 0.13, 0.13, 0.7, 1.5, dw < 0 ? col(0x24407a) : col(0x2a2c30)); // the bags
      for (const dl of [L / 2 - 0.62, -0.5]) for (const dw of [-(Wd / 2 - 0.08), Wd / 2 - 0.08]) at(dl, dw, 0.025, 0.025, 0.95, o.h - 0.06, dark);
      at(0.02, 0, L / 2 - 0.28, Wd / 2 + 0.03, o.h - 0.06, o.h, shadeRgb(k, 0.92)); // the canopy
      at(L / 2 - 0.62, 0, 0.02, Wd / 2 - 0.1, 0.98, o.h - 0.12, col(0x2f3a44)); // the windscreen
      for (const dl of [L / 2 - 0.45, -(L / 2 - 0.45)]) for (const dw of [-(Wd / 2 - 0.04), Wd / 2 - 0.04]) at(dl, dw, 0.2, 0.08, 0, 0.4, tyre);
      return;
    }
    if (o.t === 'picnic') {
      // a wooden picnic table with its benches fixed either side (len along u)
      const wood = k, dk = shadeRgb(k, 0.78), at = (pu, pv, hu, hv, za, zb, kk) => { const p = y.world(pu, pv); geo.box(p[0], g + (za + zb) / 2, -p[1], hu, (zb - za) / 2, hv, angV, kk); };
      const hl = o.len / 2;
      at(o.u, o.v, hl, 0.38, 0.72, 0.77, wood);
      for (const sv of [-0.68, 0.68]) at(o.u, o.v + sv, hl, 0.14, 0.42, 0.46, wood);
      for (const su of [-hl + 0.25, hl - 0.25]) {
        at(o.u + su, o.v, 0.04, 0.8, 0.3, 0.35, dk); // the cross brace the benches sit on
        for (const sv of [-0.3, 0.3]) at(o.u + su, o.v + sv, 0.04, 0.04, 0, 0.72, dk);
      }
      return;
    }
    // ---- a farm's things (furniture.js farmyard) ----
    if (o.t === 'pool') {
      // an apartment complex's pool: a concrete deck, the water in it, loungers, a fence round
      const hl = o.len / 2, hw = o.w / 2, deck = col(0xd6d1c6), rail = col(0x2a2c30);
      geo.box(c[0], g + 0.08, -c[1], hl, 0.08, hw, angV, deck);
      geo.box(c[0], g + 0.165, -c[1], hl - 2.6, 0.01, hw - 2.8, angV, col(o.color)); // the water
      geo.box(c[0], g + 0.17, -c[1], hl - 2.4, 0.01, 0.12, angV, col(0x2f6f9a)); // a lane line
      for (let i = 0; i < 4; i++) {
        const p = y.world(o.u - hl + 3 + i * 2.2, o.v - hw + 1.2);
        geo.box(p[0], g + 0.35, -p[1], 0.32, 0.12, 0.95, angV, col(0xf2f1ec)); // the loungers
      }
      for (const [du, dv, lu, lv] of [[0, -hw, hl, 0.03], [0, hw, hl, 0.03], [-hl, 0, 0.03, hw], [hl, 0, 0.03, hw]]) {
        const p = y.world(o.u + du, o.v + dv);
        geo.box(p[0], g + 1.2, -p[1], lu, 0.03, lv, angV, rail);
        geo.box(p[0], g + 0.2, -p[1], lu, 0.03, lv, angV, rail);
      }
      for (let k = 0; k <= 8; k++) for (const [pu, pv] of [[o.u - hl + (k / 8) * o.len, o.v - hw], [o.u - hl + (k / 8) * o.len, o.v + hw]]) {
        const p = y.world(pu, pv);
        geo.box(p[0], g + 0.6, -p[1], 0.03, 0.6, 0.03, angV, rail);
      }
      return;
    }
    if (o.t === 'carport') {
      // a carport over a row of stalls: a flat steel roof on posts along both edges
      const hl = o.len / 2, hw = o.w / 2, n = Math.max(1, Math.round(o.len / 5.4));
      geo.box(c[0], g + o.h, -c[1], hl, 0.08, hw, angV, k);
      geo.box(c[0], g + o.h - 0.12, -c[1], hl - 0.1, 0.05, hw - 0.1, angV, shadeRgb(k, 0.8));
      for (let i = 0; i <= n; i++) for (const sd of [-1, 1]) {
        const p = y.world(o.u - hl + (i / n) * o.len, o.v + sd * (hw - 0.2));
        geo.box(p[0], g + o.h / 2, -p[1], 0.07, o.h / 2, 0.07, angV, col(0x8b8e94));
      }
      return;
    }
    if (o.t === 'mailboxes') {
      // a cluster mailbox: a block of little doors on a pedestal, under a small roof
      geo.box(c[0], g + 0.25, -c[1], o.len / 2 - 0.3, 0.25, o.w / 2 - 0.1, angV, col(0x4a4d52));
      geo.box(c[0], g + 1.05, -c[1], o.len / 2, 0.55, o.w / 2, angV, k);
      geo.box(c[0], g + 1.66, -c[1], o.len / 2 + 0.08, 0.06, o.w / 2 + 0.08, angV, shadeRgb(k, 0.7));
      return;
    }
    if (o.t === 'corral') {
      // a shopping cart corral: a galvanised pipe frame, open at one end, a few carts nested in it
      const hl = o.len / 2, hw = o.w / 2, steelK = col(0x9a9ea4);
      for (const sd of [-1, 1]) {
        const p = y.world(o.u + sd * hw, o.v);
        for (const zz of [0.45, 1.0]) geo.box(p[0], g + zz, -p[1], 0.03, 0.03, hl, angV, steelK);
        for (const e of [-1, 0, 1]) {
          const q = y.world(o.u + sd * hw, o.v + e * (hl - 0.05));
          geo.box(q[0], g + 0.5, -q[1], 0.03, 0.5, 0.03, angV, steelK);
        }
      }
      const back = y.world(o.u, o.v - hl + 0.05);
      geo.box(back[0], g + 1.0, -back[1], hw, 0.03, 0.03, angV, steelK);
      const n = 1 + Math.floor(Math.abs(Math.sin(o.u * 3.7 + o.v)) * 4);
      for (let i = 0; i < n; i++) {
        const q = y.world(o.u, o.v - hl + 0.6 + i * 0.32);
        geo.box(q[0], g + 0.62, -q[1], 0.27, 0.22, 0.42, angV, col(0xb8bcc2)); // the basket
        geo.box(q[0], g + 0.3, -q[1], 0.25, 0.02, 0.4, angV, col(0x7a7e84)); // the bottom rack
      }
      return;
    }
    if (o.t === 'pumpkin') {
      // close by (yardLod), a ribbed pumpkin turned any which way in a couple of vine leaves;
      // further off, a squat box of one, rounder for its narrower top, and a stem
      const L = yardLod ? yardLod(c[0], -c[1]) : null, far = L ? L.far : geo;
      if (L) {
        const turn = angV + ((o.u * 7.3 + o.v * 3.1) % 6.283), cs = Math.cos(turn), sn = Math.sin(turn), h = o.h * 1.05;
        L.near.place('pumpkin', [cs * hx * 1.05, 0, -sn * hz * 1.05, c[0], 0, h, 0, g - 0.02, sn * hx * 1.05, 0, cs * hz * 1.05, -c[1]], k);
        const sx = c[0] + Math.cos(turn * 3) * hx * 0.12, sz = -c[1] + Math.sin(turn * 3) * hz * 0.12;
        L.near.box(sx, g + h * 0.78 + 0.05, sz, 0.026, 0.06, 0.026, turn, col(0x5d5a2c));
        L.near.box(sx, g + h * 0.78 + 0.1, sz, 0.034, 0.016, 0.034, turn + 0.6, col(0x6b6236)); // the cut end
        for (const [da, dd, s] of [[0.9, 1.25, 1], [3.6, 1.15, 0.8]]) {
          const a = turn + da, r = 0.34 * s, lx = c[0] + Math.cos(a) * hx * dd * 1.4, lz = -c[1] + Math.sin(a) * hz * dd * 1.4;
          L.near.place('shrub', [Math.cos(a) * r, 0, -Math.sin(a) * r * 0.8, lx, 0, 0.13 * s, 0, g - 0.01, Math.sin(a) * r, 0, Math.cos(a) * r * 0.8, lz], shadeRgb(col(0x45652e), 0.9 + (s - 0.8) * 0.5));
        }
      }
      far.box(c[0], g + o.h * 0.35, -c[1], hx, o.h * 0.35, hz, angV, k);
      far.box(c[0], g + o.h * 0.8, -c[1], hx * 0.72, o.h * 0.15, hz * 0.72, angV, shadeRgb(k, 0.92));
      far.box(c[0], g + o.h + 0.04, -c[1], 0.025, 0.05, 0.025, angV, col(0x4a5a2a));
      return;
    }
    if (o.t === 'cornrow') {
      // a row of corn, head high: green stalks, the tassels gold along the top
      geo.box(c[0], g + o.h * 0.45, -c[1], hx, o.h * 0.45, hz, angV, k);
      geo.box(c[0], g + o.h * 0.95, -c[1], hx * 0.6, o.h * 0.05, hz, angV, col(0xb8a24a));
      return;
    }
    if (o.t === 'bin') {
      // a wooden bulk bin heaped with apples (or a crate of berries)
      geo.box(c[0], g + o.h / 2, -c[1], hx, o.h / 2, hz, angV, col(0x9a7a4c));
      geo.box(c[0], g + o.h + 0.03, -c[1], hx - 0.06, 0.06, hz - 0.06, angV, k);
      return;
    }
    if (o.t === 'strawbale') {
      geo.box(c[0], g + o.h / 2, -c[1], hx, o.h / 2, hz, angV, k);
      geo.box(c[0], g + o.h / 2, -c[1], hx + 0.01, 0.03, hz + 0.01, angV, shadeRgb(k, 0.7)); // the twine
      return;
    }
    if (o.t === 'bale') {
      // a round bale on its side: two crossed boxes make the round of it, the face darker
      const r = o.h / 2, hl = o.len / 2; // (o.along: the bale's axis down the lot's depth)
      geo.box(c[0], g + r, -c[1], o.along ? r : hl, r * 0.7, o.along ? hl : r, angV, k);
      geo.box(c[0], g + r, -c[1], o.along ? r * 0.7 : hl, r, o.along ? hl : r * 0.7, angV, shadeRgb(k, 0.93));
      return;
    }
    if (o.t === 'wagon') {
      // a hay wagon: a flat bed on four wheels with low rails, straw bales for seats
      const brown = col(0x6a4a2e), tyreK = col(0x232426);
      part(0, o.len / 2, 0.75, 0.9, k);
      for (const sd of [-1, 1]) {
        const p = y.world(o.u + sd * (o.w / 2 - 0.05), o.v);
        geo.box(p[0], g + 1.05, -p[1], 0.05, 0.15, o.len / 2, angV, brown);
        for (const e of [-1, 1]) {
          const w = y.world(o.u + sd * (o.w / 2 - 0.15), o.v + e * (o.len / 2 - 0.8));
          geo.box(w[0], g + 0.38, -w[1], 0.1, 0.38, 0.38, angV, tyreK);
        }
      }
      for (const e of [-1.3, 0, 1.3]) {
        const p = y.world(o.u, o.v + e);
        geo.box(p[0], g + 1.1, -p[1], o.w / 2 - 0.25, 0.2, 0.32, angV, col(0xd6bd73));
      }
      const tg = y.world(o.u, o.v - o.len / 2 - 0.8);
      geo.box(tg[0], g + 0.6, -tg[1], 0.05, 0.05, 0.8, angV, brown); // the tongue
      return;
    }
    if (o.t === 'hoophouse') {
      // a hoop greenhouse: white film over round hoops, a board along the foot of each side
      const hw = o.w / 2, hl = o.len / 2, hgt = o.h, cs = Math.cos(angV), sn = Math.sin(angV);
      if (geo.inst) {
        geo.place('hoop', [cs * hw, 0, -sn * hl, c[0], 0, hgt, 0, g, sn * hw, 0, cs * hl, -c[1]], k);
        // the hoops showing through the film, and the base boards
        const nh = Math.max(2, Math.round(o.len / 1.8)), rib = shadeRgb(k, 0.84);
        for (let i = 0; i <= nh; i++) {
          const p = y.world(o.u, o.v - hl + (i / nh) * o.len);
          geo.place('hoop', [cs * (hw + 0.04), 0, -sn * 0.035, p[0], 0, hgt + 0.04, 0, g, sn * (hw + 0.04), 0, cs * 0.035, -p[1]], rib);
        }
        for (const sd of [-1, 1]) {
          const p = y.world(o.u + sd * (hw - 0.04), o.v);
          geo.box(p[0], g + 0.15, -p[1], 0.04, 0.15, hl, angV, col(0x7a6248));
        }
      } else {
        for (let i = 0, n = 5; i < n; i++) {
          const z0 = (i / n) * hgt, z1 = ((i + 1) / n) * hgt, zm = (z0 + z1) / 2, half = hw * Math.sqrt(Math.max(0.04, 1 - (zm / hgt) ** 2));
          geo.box(c[0], g + zm, -c[1], half, (z1 - z0) / 2, hl, angV, shadeRgb(k, 0.97 + i * 0.008));
        }
      }
      // the end walls' doors
      for (const e of [-1, 1]) {
        const p = y.world(o.u, o.v + e * (hl + 0.01));
        geo.box(p[0], g + 1.05, -p[1], 0.7, 1.05, 0.04, angV, col(0x55605a));
      }
      return;
    }
    if (o.t === 'pots') {
      // a row of potted shrubs, black pots with the plants in them: close by (yardLod) a lipped
      // pot and a leafy round of a shrub, further off a box in a box
      const n = Math.max(2, Math.round(o.len / 0.7)), pot = col(0x1e1f21), potNear = col(0x2c2d30);
      const L = yardLod ? yardLod(c[0], -c[1]) : null, far = L ? L.far : geo;
      for (let i = 0; i < n; i++) for (const sd of [-0.3, 0.3]) {
        const off = -o.len / 2 + (i + 0.5) * (o.len / n), p = o.along ? y.world(o.u + sd, o.v + off) : y.world(o.u + off, o.v + sd);
        const kk = shadeRgb(k, 0.85 + ((i * 7 + (sd > 0 ? 3 : 0)) % 5) * 0.05);
        if (L) {
          const t = angV + i * 1.7 + sd * 4, cs = Math.cos(t), sn = Math.sin(t), q = 0.85 + ((i * 5 + (sd > 0 ? 2 : 0)) % 4) * 0.07;
          L.near.place('pot', [cs * 0.18, 0, -sn * 0.18, p[0], 0, 0.3, 0, g, sn * 0.18, 0, cs * 0.18, -p[1]], potNear);
          const r = 0.27 * q, hh = (o.h - 0.24) * q;
          L.near.place('shrub', [cs * r, 0, -sn * r, p[0], 0, hh, 0, g + 0.24, sn * r, 0, cs * r, -p[1]], kk);
        }
        far.box(p[0], g + 0.15, -p[1], 0.16, 0.15, 0.16, angV, pot);
        far.box(p[0], g + 0.3 + (o.h - 0.3) / 2, -p[1], 0.24, (o.h - 0.3) / 2, 0.24, angV, kk);
      }
      return;
    }
    if (o.t === 'farmsign') {
      // a painted board on two posts by the road, its lettering a lighter band
      const posts = col(0x6a5a46), light = k[0] + k[1] + k[2] > 2 ? col(0x7a2a22) : col(0xf2efe6);
      for (const sd of [-1, 1]) {
        const p = y.world(o.u + sd * (o.len / 2 - 0.15), o.v);
        geo.box(p[0], g + o.h / 2, -p[1], 0.06, o.h / 2, 0.06, angV, posts);
      }
      geo.box(c[0], g + o.h - 0.45, -c[1], o.len / 2, 0.38, 0.03, angV, k);
      geo.box(c[0], g + o.h - 0.45, -c[1], o.len / 2 - 0.25, 0.1, 0.035, angV, light);
      return;
    }
    if (o.t === 'traps') {
      // lobster traps stacked by a wall: wire boxes (green, yellow, black), a few high, a row long
      const n = Math.max(1, Math.round(o.len / 1.0)), tiers = Math.max(1, Math.round(o.h / 0.42)), TR = [0x3f7a4a, 0xd9b23a, 0x2a2d30, 0x2f6a5a, 0xc96a2a];
      for (let i = 0; i < n; i++) for (let j = 0; j < tiers - (i % 3 === 2 ? 1 : 0); j++) {
        const kk = col(TR[(i * 7 + j * 3 + Math.round(o.u * 5)) % TR.length]), off = -o.len / 2 + 0.5 + i;
        const p = o.along ? y.world(o.u, o.v + off) : y.world(o.u + off, o.v), hu = o.along ? 0.27 : 0.46, hv = o.along ? 0.46 : 0.27;
        geo.box(p[0], g + 0.2 + j * 0.42, -p[1], hu, 0.19, hv, angV, kk);
        geo.box(p[0], g + 0.2 + j * 0.42, -p[1], hu + 0.01, 0.025, hv + 0.01, angV, shadeRgb(kk, 0.6)); // the wire's middle runner
      }
      return;
    }
    if (o.t === 'buoys') {
      // a weathered board on the front wall hung with painted lobster buoys
      const board = y.world(o.u, o.v), hl = o.len / 2, BU = [0xc8302a, 0xe3a91c, 0xf2efe6, 0x2f6db3, 0x2f8a4a, 0xe06a1f];
      geo.box(board[0], g + 1.9, -board[1], hl, 0.6, 0.03, angV, col(0x8a7a65));
      const n = Math.max(2, Math.round(o.len / 0.38));
      for (let i = 0; i < n; i++) {
        const p = y.world(o.u - hl + 0.2 + ((o.len - 0.4) * i) / Math.max(1, n - 1), o.v - 0.1), zt = g + (i % 2 ? 1.95 : 2.15);
        const kk = col(BU[(i * 5 + Math.round(o.u * 3)) % BU.length]);
        geo.box(p[0], zt, -p[1], 0.09, 0.2, 0.09, angV, kk);
        geo.box(p[0], zt - 0.06, -p[1], 0.095, 0.05, 0.095, angV, col(BU[(i * 5 + 2) % BU.length])); // its band
      }
      return;
    }
    // ---- boatyard props (furniture.js boatyard) ----
    // a point in the prop's own frame: l along its length (+ toward the bow), s across, z up from g
    const bowS = o.bow || 1;
    const P3 = (l, s2, z) => {
      const p = y.world(o.u + s2, o.v + bowS * l);
      return w3(p[0], p[1], g + z);
    };
    // a square bar between two points of the prop's frame
    const bar = (l0, s0, z0b, l1, s1, z1, r, kk) => {
      const A = P3(l0, s0, z0b), Bq = P3(l1, s1, z1), d = [Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]];
      const dl = Math.hypot(d[0], d[1], d[2]) || 1, ax = d.map((x) => x / dl);
      const up = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let e1 = [ax[1] * up[2] - ax[2] * up[1], ax[2] * up[0] - ax[0] * up[2], ax[0] * up[1] - ax[1] * up[0]];
      const e1l = Math.hypot(...e1) || 1;
      e1 = e1.map((x) => (x / e1l) * r);
      const e2 = [ax[1] * e1[2] - ax[2] * e1[1], ax[2] * e1[0] - ax[0] * e1[2], ax[0] * e1[1] - ax[1] * e1[0]];
      const c4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [e1[0] * i + e2[0] * j, e1[1] * i + e2[1] * j, e1[2] * i + e2[2] * j]);
      for (let i = 0; i < 4; i++) {
        const a1 = c4[i], b1 = c4[(i + 1) % 4];
        geo.quad([A[0] + a1[0], A[1] + a1[1], A[2] + a1[2]], [A[0] + b1[0], A[1] + b1[1], A[2] + b1[2]], [Bq[0] + b1[0], Bq[1] + b1[1], Bq[2] + b1[2]], [Bq[0] + a1[0], Bq[1] + a1[1], Bq[2] + a1[2]], kk);
      }
    };
    if (o.t === 'dolphin') {
      // a dolphin at a ferry slip's mouth: a cluster of tarred timber piles bound at the top
      const r = o.w / 2, wood = col(0x4a3d30);
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 2, rr = i === 6 ? 0 : r * 0.62, p = y.world(o.u + Math.cos(a) * rr, o.v + Math.sin(a) * rr);
        cyl(geo, p[0], p[1], g - 2, g + o.h - (i === 6 ? 0 : 0.3), 0.2, 6, wood);
      }
      cyl(geo, c[0], c[1], g + o.h - 1.2, g + o.h - 0.7, r * 0.85, 8, col(0x2a2c30)); // the wire lashing
      V3.ferryStats.dolphins++;
      return;
    }
    if (o.t === 'ferry') {
      // a double-ended car ferry (the Northwest's): a white hull with a green band, black below
      // the waterline; the car deck walled along its sides and open at both ends; a passenger
      // cabin above with a band of windows, a sun deck, a wheelhouse at each end, a funnel
      const L = o.len, Wd = o.w, green = col(0x0b6b45), white = col(0xf2f1ec), dark = col(0x1f2b33), black = col(0x1a1d1f);
      const N = 16, hbOf = (l) => (Wd / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(l) / (L / 2), 6)), 0.5);
      const bands = [[-2.4, 0.3, black], [0.3, 1.5, white], [1.5, 2.3, o.style === 'gulf' ? col(0x2f5a8a) : green]];
      for (let i = 0; i < N; i++) {
        const l0 = -L / 2 + (L * i) / N, l1 = -L / 2 + (L * (i + 1)) / N, h0 = hbOf(l0), h1 = hbOf(l1);
        for (const sd of [-1, 1]) for (const [z0, z1, kk] of bands) {
          const A = P3(l0, sd * h0, z0), Bq = P3(l1, sd * h1, z0), C = P3(l1, sd * h1, z1), Dq = P3(l0, sd * h0, z1);
          geo.quad(A, Bq, C, Dq, kk);
          geo.quad(A, Dq, C, Bq, kk);
        }
        // the car deck
        geo.quad(P3(l0, -h0, 2.3), P3(l1, -h1, 2.3), P3(l1, h1, 2.3), P3(l0, h0, 2.3), col(0x5a5e62));
        geo.quad(P3(l0, -h0, 2.3), P3(l0, h0, 2.3), P3(l1, h1, 2.3), P3(l1, -h1, 2.3), col(0x5a5e62));
      }
      // boxes in the ferry's frame: l along it, s across, z0..z1
      const bx = (l, s2, z0, z1, hl, hs, kk) => { const p = y.world(o.u + s2, o.v + l); geo.box(p[0], g + (z0 + z1) / 2, -p[1], hs, (z1 - z0) / 2, hl, angV, kk); };
      const cd = L * 0.4, cs = Wd / 2 - 0.6;
      if (o.style === 'gulf') {
        // the Gulf's: an open car deck with low bulwarks, a wheelhouse up on a tower to one side,
        // a mast on it; a blue band in place of the green
        for (const sd of [-1, 1]) bx(0, sd * cs, 2.3, 3.4, L * 0.44, 0.2, white); // the bulwarks
        const ts = cs - 1.6;
        bx(0, ts, 2.3, 7.2, 4, 1.4, white); // the tower
        bx(0, ts, 7.2, 9.0, 3, 2.2, white); // the wheelhouse
        bx(0, ts, 7.9, 8.6, 3.03, 2.23, dark);
        bx(0, ts, 9.0, 11.5, 0.12, 0.12, dark); // the mast
        if (!lowDetail) for (const e of [-1, 1]) bar(e * L * 0.44, -cs, 3.6, e * L * 0.44, cs, 3.6, 0.05, white); // chains across the ends
        V3.ferryStats.ferries++;
        V3.ferryStats.gulf = (V3.ferryStats.gulf || 0) + 1;
        return;
      }
      for (const sd of [-1, 1]) bx(0, sd * cs, 2.3, 6.3, cd, 0.25, white); // the car deck's side walls
      bx(0, 0, 6.2, 6.5, cd, cs + 0.25, white); // the deck over the cars
      bx(0, 0, 6.5, 9.2, L * 0.32, cs - 0.9, white); // the passenger cabin
      bx(0, 0, 7.4, 8.5, L * 0.32 + 0.03, cs - 0.87, dark); // its windows
      bx(0, 0, 9.2, 9.45, L * 0.34, cs - 0.4, white); // the sun deck
      for (const sd of [-1, 1]) {
        bx(sd * L * 0.27, 0, 9.45, 11.3, 1.6, 4.2, white); // a wheelhouse at each end
        bx(sd * L * 0.27, 0, 10.2, 10.9, 1.63, 4.23, dark);
      }
      bx(0, 0, 9.45, 12.4, 1.3, 1.8, white); // the funnel
      bx(0, 0, 12.4, 13.0, 1.33, 1.83, black);
      if (!lowDetail) {
        // the rails round the sun deck and the car deck's open ends
        for (const sd of [-1, 1]) {
          bar(-L * 0.34, sd * (cs - 0.4), 9.45 + 1, L * 0.34, sd * (cs - 0.4), 9.45 + 1, 0.04, white);
          for (const e of [-1, 1]) bar(e * cd, -cs, 3.3, e * cd, cs, 3.3, 0.05, white);
        }
      }
      V3.ferryStats.ferries++;
      return;
    }
    if (o.t === 'boat' || o.t === 'frame') {
      const L = o.len, Bm = o.w, H = o.h, st = o.style || 'power', skiff = st === 'skiff', frame = o.t === 'frame';
      const keelD = o.keel ? L * 0.13 + 0.3 : 0;
      const base = frame ? 0.55 : o.stand === 'float' ? -0.3 : o.stand === 'trailer' ? 0.62 : o.stand === 'horses' ? 0.78 : o.keel ? keelD + 0.28 : 0.85; // the hull's lowest point, up off the ground
      const N = 9, tr = skiff ? 0.62 : o.keel ? 0.62 : 0.86; // the transom's share of the beam
      const sec = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, hb = (Bm / 2) * (t < 0.5 ? tr + (1 - tr) * Math.sin((t / 0.5) * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 2.2)));
        const zk = base + H * 0.62 * Math.max(0, (t - 0.72) / 0.28) ** 1.6, zs = base + H * (1 + 0.18 * t * t);
        const vee = skiff ? 0.2 : o.keel ? 0.55 : 0.4;
        sec.push({ l: -L / 2 + L * t, pts: [[-hb, zs], [-hb * 0.82, zk + (zs - zk) * vee], [0, zk], [hb * 0.82, zk + (zs - zk) * vee], [hb, zs]] });
      }
      const hullK = k, bottomK = col(['#7a2a24', '#1f2f4a', '#26282b', '#7a2a24', '#3a4a2f'][Math.floor(Math.abs(o.u * 7.3 + o.v * 3.1)) % 5]);
      const innerK = skiff ? col(0xcfc6b0) : shadeRgb(k, 0.8);
      if (frame) {
        // a hull in frame: the keel timber, the stem and transom, and the ribs, bare wood
        const wood = k, dk = shadeRgb(k, 0.82);
        bar(-L / 2, 0, base, L / 2, 0, base + H * 0.62, 0.1, dk);
        bar(L / 2, 0, base + H * 0.62, L / 2 + 0.15, 0, base + H * 1.2, 0.08, dk);
        for (let i = 1; i < N; i++) {
          const sc = sec[i], p = sc.pts;
          for (let j = 0; j < 4; j++) bar(sc.l, p[j][0], p[j][1], sc.l, p[j + 1][0], p[j + 1][1], 0.05, wood);
        }
        for (const side of [-1, 1]) for (let i = 1; i < N - 1; i++) bar(sec[i].l, side * sec[i].pts[4][0] * -1, sec[i].pts[4][1], sec[i + 1].l, side * sec[i + 1].pts[4][0] * -1, sec[i + 1].pts[4][1], 0.05, dk); // the sheer clamps
        const p0 = sec[0].pts;
        for (let j = 0; j < 4; j++) bar(sec[0].l, p0[j][0], p0[j][1], sec[0].l, p0[j + 1][0], p0[j + 1][1], 0.06, dk);
        // the building stocks under it
        for (const lf of [-0.3, 0.05, 0.35]) bar(L * lf, -0.6, 0.15, L * lf, 0.6, 0.15, 0.13, col(0x6b5a44));
        return;
      }
      // the hull: two bands a side, bottom paint below the chine, the hull colour above; the transom
      for (let i = 0; i < N; i++) {
        const a1 = sec[i], b1 = sec[i + 1];
        for (let j = 0; j < 4; j++) {
          const kk = j === 1 || j === 2 ? (skiff ? shadeRgb(hullK, 0.9) : bottomK) : hullK;
          geo.quad(P3(a1.l, a1.pts[j][0], a1.pts[j][1]), P3(a1.l, a1.pts[j + 1][0], a1.pts[j + 1][1]), P3(b1.l, b1.pts[j + 1][0], b1.pts[j + 1][1]), P3(b1.l, b1.pts[j][0], b1.pts[j][1]), kk);
        }
        if (!skiff && st !== 'wrap') {
          // a boot stripe along the waterline
          const f = 0.32, z = (pt) => [pt[0] * 1.01, pt[1]];
          for (const side of [1, 3]) {
            const lerp = (sc) => { const q0 = sc.pts[side], q1 = sc.pts[side === 1 ? 0 : 4]; return z([q0[0] + (q1[0] - q0[0]) * f, q0[1] + (q1[1] - q0[1]) * f]); };
            const lerp2 = (sc) => { const q0 = sc.pts[side], q1 = sc.pts[side === 1 ? 0 : 4]; return z([q0[0] + (q1[0] - q0[0]) * (f + 0.07), q0[1] + (q1[1] - q0[1]) * (f + 0.07)]); };
            const pa = lerp(a1), pb = lerp(b1), qa = lerp2(a1), qb = lerp2(b1);
            geo.quad(P3(a1.l, pa[0], pa[1]), P3(b1.l, pb[0], pb[1]), P3(b1.l, qb[0], qb[1]), P3(a1.l, qa[0], qa[1]), col(0x1d2a3a));
          }
        }
      }
      const s0 = sec[0];
      geo.tri(P3(s0.l, s0.pts[0][0], s0.pts[0][1]), P3(s0.l, s0.pts[1][0], s0.pts[1][1]), P3(s0.l, s0.pts[2][0], s0.pts[2][1]), hullK);
      geo.tri(P3(s0.l, s0.pts[2][0], s0.pts[2][1]), P3(s0.l, s0.pts[3][0], s0.pts[3][1]), P3(s0.l, s0.pts[4][0], s0.pts[4][1]), hullK);
      geo.tri(P3(s0.l, s0.pts[0][0], s0.pts[0][1]), P3(s0.l, s0.pts[2][0], s0.pts[2][1]), P3(s0.l, s0.pts[4][0], s0.pts[4][1]), hullK);
      const sheer = (sc, side) => [sc.l, sc.pts[side ? 4 : 0][0], sc.pts[side ? 4 : 0][1]];
      if (skiff) {
        // open: a floor, a seat across, the gunwales
        const fz = base + 0.18;
        geo.quad(P3(-L * 0.42, -Bm * 0.3, fz), P3(L * 0.3, -Bm * 0.25, fz), P3(L * 0.3, Bm * 0.25, fz), P3(-L * 0.42, Bm * 0.3, fz), innerK);
        bar(0, -Bm * 0.44, base + H * 0.82, 0, Bm * 0.44, base + H * 0.82, 0.07, shadeRgb(hullK, 0.85));
        for (const sd of [0, 1]) for (let i = 0; i < N; i++) { const a2 = sheer(sec[i], sd), b2 = sheer(sec[i + 1], sd); bar(a2[0], a2[1], a2[2], b2[0], b2[1], b2[2], 0.04, col(0x8a6a44)); }
      } else if (st === 'wrap') {
        // winter-wrapped: a white shrink-wrap tent over the deck, from a ridge on a frame to the sheer
        const rz = (t) => base + H * 1.12 + Bm * 0.42 * Math.sin(Math.min(1, t / 0.15) * Math.PI / 2) * (1 - Math.max(0, (t - 0.85) / 0.15));
        for (let i = 0; i < N; i++) {
          const a1 = sec[i], b1 = sec[i + 1], ta = i / N, tb = (i + 1) / N;
          for (const sd of [0, 1]) {
            const a2 = sheer(a1, sd), b2 = sheer(b1, sd);
            geo.quad(P3(a2[0], a2[1], a2[2]), P3(b2[0], b2[1], b2[2]), P3(b1.l, 0, rz(tb)), P3(a1.l, 0, rz(ta)), i % 2 ? col(0xeef1f3) : col(0xf6f8f9));
          }
        }
        geo.tri(P3(sec[0].l, sec[0].pts[0][0], sec[0].pts[0][1]), P3(sec[0].l, sec[0].pts[4][0], sec[0].pts[4][1]), P3(sec[0].l, 0, rz(0)), col(0xe6eaec));
      } else {
        // decked: the deck at the sheer, a cabin trunk (a sailboat's low and long, a cruiser's taller
        // with a windscreen forward), a rail of stanchions on a sailboat
        const deckK = col(0xe9e6dc);
        for (let i = 0; i < N; i++) {
          const a1 = sec[i], b1 = sec[i + 1], a0 = sheer(a1, 0), a4 = sheer(a1, 1), b0 = sheer(b1, 0), b4 = sheer(b1, 1);
          geo.quad(P3(a0[0], a0[1], a0[2]), P3(b0[0], b0[1], b0[2]), P3(b4[0], b4[1], b4[2]), P3(a4[0], a4[1], a4[2]), deckK);
        }
        const dz = base + H * 1.04;
        const cab = (l0, l1, hw, hz, kk) => {
          const c2 = y.world(o.u, o.v + bowS * (l0 + l1) / 2);
          geo.box(c2[0], g + dz + hz / 2, -c2[1], hw, hz / 2, Math.abs(l1 - l0) / 2, angV, kk);
        };
        if (st === 'trawler') {
          // a Gulf shrimp trawler: the wheelhouse forward with a band of windows, a mast just aft
          // of it with two outrigger booms raised in a V, a net bag hanging from each tip, stays
          // from the masthead; an A-frame gallows at the stern
          const white = col(0xf4f2ec), dark = col(0x2a3038), steel = col(0x8a8f94), net = col(0x2f4a3a);
          cab(L * 0.12, L * 0.36, Bm * 0.33, 2.5, white);
          const wc = y.world(o.u, o.v + bowS * L * 0.24);
          geo.box(wc[0], g + dz + 1.85, -wc[1], Bm * 0.335, 0.32, L * 0.122, angV, dark); // the windows
          cab(L * 0.14, L * 0.34, Bm * 0.36, 0.12, white); // (and up on the roof)
          const ml = L * 0.06, mz = dz + 9;
          bar(ml, 0, dz, ml, 0, mz, 0.13, white);
          for (const sd of [-1, 1]) {
            const tip = [ml, sd * 5.4, dz + 10.2];
            bar(ml, sd * 0.25, dz + 1.4, tip[0], tip[1], tip[2], 0.09, steel); // the boom, raised
            if (!lowDetail) bar(ml, 0, mz, tip[0], tip[1], tip[2], 0.025, dark); // a stay to its tip
            bar(tip[0], tip[1], tip[2], tip[0] - 0.4, tip[1] * 0.92, tip[2] - 3.6, 0.32, net); // the net bag
            bar(-L * 0.42, sd * Bm * 0.32, dz, -L * 0.42, sd * Bm * 0.26, dz + 3.2, 0.1, steel); // the gallows' legs
          }
          bar(-L * 0.42, -Bm * 0.27, dz + 3.2, -L * 0.42, Bm * 0.27, dz + 3.2, 0.1, steel);
          V3.ferryStats.trawlers = (V3.ferryStats.trawlers || 0) + 1;
        } else if (st === 'sail') {
          cab(-L * 0.12, L * 0.2, Bm * 0.3, 0.5, deckK);
          const c2 = y.world(o.u, o.v + bowS * L * 0.04);
          geo.box(c2[0], g + dz + 0.33, -c2[1], Bm * 0.305, 0.07, L * 0.12, angV, col(0x2a3038)); // the ports
        } else {
          cab(-L * 0.05, L * 0.22, Bm * 0.36, 1.05, deckK);
          const c2 = y.world(o.u, o.v + bowS * L * 0.215);
          geo.box(c2[0], g + dz + 0.75, -c2[1], Bm * 0.34, 0.24, 0.04, angV, col(0x2a3038)); // the windscreen
          // an outboard or two on the transom
          if (L < 9.5) for (const sd of (L > 7.5 ? [-0.35, 0.35] : [0])) {
            const op = y.world(o.u + sd, o.v - bowS * (L / 2 + 0.25));
            geo.box(op[0], g + base + H * 0.6, -op[1], 0.22, H * 0.55, 0.28, angV, col(0xe8e8e4));
            geo.box(op[0], g + base - 0.1, -op[1], 0.07, 0.4, 0.14, angV, col(0x3a3d42));
          }
        }
      }
      // a sailboat's fin keel and rudder, standing on blocks
      if (o.keel) {
        const kb = col(0x2a2a2a);
        for (let i = 0; i < 4; i++) {
          const l0 = -L * 0.08 + (L * 0.2 * i) / 4, l1 = -L * 0.08 + (L * 0.2 * (i + 1)) / 4;
          geo.quad(P3(l0, 0, 0.28 + i * 0.03), P3(l1, 0, 0.28 + (i + 1) * 0.03), P3(l1 + L * 0.05, 0, base + 0.08), P3(l0 + L * 0.05, 0, base + 0.08), bottomK);
        }
        const kc = y.world(o.u, o.v + bowS * L * 0.04);
        geo.box(kc[0], g + 0.14, -kc[1], 0.35, 0.14, L * 0.13, angV, col(0x6b5a44)); // blocks under the keel
        bar(-L * 0.38, 0, base + H * 0.1, -L * 0.42, 0, base - keelD * 0.55, 0.07, kb);
      }
      // the stands
      const zc = (l) => base + H * 0.3;
      if (o.stand === 'jack' || o.stand === 'cradle') {
        const sk = o.stand === 'cradle' ? col(0x3c5f7d) : col(0x6a6d70);
        for (const lf of [-0.25, 0.22]) for (const sd of [-1, 1]) {
          const hb = Bm / 2 * 0.86, l = L * lf;
          bar(l, sd * (hb + 0.45), 0, l, sd * hb * 0.9, zc(l), 0.035, sk);
          if (o.stand === 'cradle') bar(l, sd * (hb + 0.45), 0.06, l, 0, 0.06, 0.07, sk);
        }
      } else if (o.stand === 'trailer') {
        const tk = col(0x9aa0a6);
        for (const sd of [-0.45, 0.45]) bar(-L * 0.46, sd, 0.42, L * 0.42, sd, 0.42, 0.06, tk);
        bar(L * 0.42, -0.45, 0.42, L / 2 + 1.3, 0, 0.42, 0.06, tk);
        bar(L / 2 + 1.3, 0, 0.42, L / 2 + 1.3, 0, 0.05, 0.05, tk); // the jack
        for (const sd of [-1, 1]) {
          const wp = y.world(o.u + sd * (Bm / 2 * 0.75 + 0.18), o.v - bowS * L * 0.08);
          geo.box(wp[0], g + 0.33, -wp[1], 0.11, 0.33, 0.33, angV, col(0x232426));
          geo.box(wp[0], g + 0.6, -wp[1], 0.16, 0.05, 0.5, angV, tk); // the fender
        }
        for (const sd of [-1, 1]) bar(-L * 0.3, sd * Bm * 0.28, 0.45, L * 0.2, sd * Bm * 0.28, base + 0.05, 0.05, col(0x4a3d30)); // bunks
      } else if (o.stand === 'horses') {
        const hk = col(0x9a7a4c);
        for (const lf of [-0.22, 0.22]) {
          const l = L * lf;
          bar(l, -Bm * 0.55, base - 0.04, l, Bm * 0.55, base - 0.04, 0.05, hk);
          for (const sd of [-1, 1]) for (const dl of [-0.18, 0.18]) bar(l + dl, sd * Bm * 0.5, 0, l, sd * Bm * 0.45, base - 0.08, 0.025, hk);
        }
      }
      // a mast stepped, with its boom; or none (it is laid in the rack)
      if (o.mast > 0 && st === 'sail') {
        const mp = y.world(o.u, o.v + bowS * L * 0.16), dz = base + H * 1.04;
        cyl(geo, mp[0], mp[1], g + dz, g + dz + o.mast, 0.07, 6, col(0xc9ccd0), col(0xc9ccd0));
        bar(L * 0.16, 0, dz + 1.25, -L * 0.25, 0, dz + 1.15, 0.055, col(0xb0b4b8));
        bar(L * 0.16, 0, dz + o.mast - 0.2, L / 2, 0, base + H * 1.18, 0.012, col(0x8a8e92)); // the forestay
        bar(L * 0.16, 0, dz + o.mast - 0.2, -L / 2 + 0.2, 0, base + H * 1.05, 0.012, col(0x8a8e92)); // the backstay
      }
      return;
    }
    if (o.t === 'lumber') {
      // boards stacked with stickers between the layers, on bearers off the ground
      const n = Math.max(2, Math.round(o.h / 0.2));
      for (let i = 0; i < n; i++) {
        geo.box(c[0], g + 0.15 + i * 0.2 + 0.07, -c[1], hx - (i % 2) * 0.03, 0.07, hz - (i % 3) * 0.08, angV, i % 2 ? k : shadeRgb(k, 0.9));
      }
      for (const dl of [-o.len * 0.38, 0, o.len * 0.38]) part(dl, 0.08, 0, 0.15, col(0x6b5a44), -0.05);
      return;
    }
    if (o.t === 'dinghy-rack') {
      // a timber rack two arms deep, a dinghy or kayak upside down on each arm
      const rk = k, L = o.len, W = o.w;
      for (const lf of [-0.42, 0, 0.42]) {
        bar(L * lf, -0.08, 0, L * lf, -0.08, o.h, 0.06, rk);
        for (let lv = 0; lv < 3; lv++) bar(L * lf, -0.1, 0.45 + lv * 0.75, L * lf, W, 0.45 + lv * 0.75, 0.04, rk);
      }
      const DK = ['#e1c56a', '#d24a2e', '#2f7a9a', '#f0ede4', '#5b7a52', '#c9ccd0'];
      for (let lv = 0; lv < 3; lv++) {
        if ((o.u * 13 + lv * 7) % 5 < 1) continue;
        const kk = col(DK[Math.floor(Math.abs(o.u * 3.7 + lv * 5.3 + o.v)) % DK.length]);
        const z = 0.5 + lv * 0.75, kay = lv === 2;
        const hw = kay ? 0.3 : 0.6, hl = kay ? L * 0.48 : L * 0.36;
        // upside down: a ridge (the keel) up the middle, the gunwales down on the arms
        for (const sd of [-1, 1]) geo.quad(P3(-hl, W / 2 + sd * hw, z), P3(hl, W / 2 + sd * hw * 0.2, z), P3(hl * 0.9, W / 2, z + hw * 0.6), P3(-hl * 0.95, W / 2, z + hw * 0.6), kk);
      }
      return;
    }
    if (o.t === 'mast-rack') {
      // masts laid down on trestles, a few to a rack
      const L = o.len;
      for (const lf of [-0.4, 0, 0.4]) {
        bar(L * lf, -0.6, 0.85, L * lf, 0.6, 0.85, 0.05, col(0x6b5a44));
        for (const sd of [-0.5, 0.5]) bar(L * lf, sd, 0, L * lf, sd * 0.8, 0.85, 0.04, col(0x6b5a44));
      }
      for (let i = 0; i < 4; i++) bar(-L / 2 + i * 0.4, -0.45 + i * 0.3, 0.97 + (i % 2) * 0.12, L / 2 - 0.3 * i, -0.45 + i * 0.3, 0.97 + (i % 2) * 0.12, 0.07, i % 3 ? col(0xc9ccd0) : col(0xb88a52));
      return;
    }
    if (o.t === 'container') {
      geo.box(c[0], g + o.h / 2 + 0.05, -c[1], hx, o.h / 2, hz, angV, k);
      for (const s2 of [-1, 1]) part(s2 * (o.len / 2 - 0.08), 0.1, 0.05, o.h + 0.07, shadeRgb(k, 0.75), -0.03); // the end frames
    }
  }
  // Placed objects (objects.js): flat-coloured models merge into one mesh; each textured model
  // gets one mesh holding all its copies, with its own texture.
  const objectMats = new Map(); // asset -> {image, mat}
  const hiddenObjs = new Set(); // placed rideables Walk Around has swapped for a live copy (js/ride.js)
  function objectMat(a) {
    const had = objectMats.get(a.id);
    if (had && had.image === a.image) return had.mat;
    const tex = new THREE.Texture(a.image);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    // vertex colours: white, or the chosen paint over the texture's own on a painted asset's body
    const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, vertexColors: true });
    if (had) (had.mat.map && had.mat.map.dispose(), had.mat.dispose());
    objectMats.set(a.id, { image: a.image, mat });
    return mat;
  }
  // Where a placed object's wheels/base rest: on a roadway or sidewalk, a dock or quay deck, a
  // painted surface or sports ground, else the bare ground (like sports pieces in rebuildSurfaces).
  // Standing on a road: the roads with their reach boxes (made once per rebuild), and the height at
  // (x, y) raised to the roadway (+roadLift) or sidewalk (+walkLift) top where one is under it.
  // A road with no sidewalk has grass beside it.
  const standRoads = () => D.list('roads.segments').map((sg) => {
    const gg = R.geo(sg), dm = R.dims(sg);
    return { sg, poly: gg.poly, dm, box: G.bbox(gg.poly, dm.total / 2 + 0.5) };
  });
  function onRoadTop(roads, x, y, z, roadLift, walkLift) {
    for (const r of roads) {
      if (x < r.box[0] || x > r.box[2] || y < r.box[1] || y > r.box[3]) continue;
      const d = G.nearestOnPoly(r.poly, x, y).d;
      if (d > r.dm.total / 2) continue;
      const onWalk = d > r.dm.roadway / 2 + 0.05;
      if (onWalk && !(r.dm.sidewalk > 0)) continue;
      z = Math.max(z, roadZNear(r.sg, x, y) + (onWalk ? walkLift : roadLift));
    }
    return z;
  }
  function objectStander() {
    const Sf = MB.surfaces, Spt = MB.sports;
    const surf = (Sf ? [...D.list('surfaces'), ...(Spt ? Spt.surfaces() : []), ...(MB.golf ? MB.golf.surfaces() : [])] : []).filter((sf) => sf.polygon && sf.polygon.length > 2)
      .map((sf) => ({ shape: { polygon: sf.polygon, holes: sf.holes || [] }, box: G.bbox(sf.polygon) }));
    let roads = null;
    return (x, y) => {
      const g = meshGroundAt(x, y);
      let z = g;
      if (surf.some((b) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && P.inShape(b.shape, x, y))) z = g + 0.08;
      const dk = Sf && Sf.deckAt ? Sf.deckAt(x, y) : null;
      if (dk != null) z = Math.max(z, dk);
      if (!roads) roads = standRoads();
      return onRoadTop(roads, x, y, z, 0.03, 0.15);
    };
  }
  function rebuildObjects() {
    dropKind('objects');
    const O = MB.objects, AS = MB.assets;
    if (!O || !AS) return;
    const standAt = objectStander();
    const flat = new Geo(), textured = new Map(), glass = new Geo(), paint = new Geo(), chrome = new Geo();
    const rides = []; // rideables (scooters): a mesh each, so Walk Around can swap one for a live copy
    for (const o of tileList(O.PATH)) {
      const a = O.asset(o);
      if (!a) continue;
      const t = ((o.angle || 0) * Math.PI) / 180;
      const place = { x: o.x, y: standAt(o.x, o.y), z: -o.y, ang: Math.atan2(-Math.cos(t), -Math.sin(t)), s: O.scaleOf(o) };
      if (a.vehicle) {
        MB.vehicles.emit(a.vehicle, { solid: flat, glass, paint, chrome }, vehPal(O.paintOf(o), O.interiorOf(o), O.paint2Of(o)), place);
      } else if (a.vehicleDesign && MB.vehicleDesigns) {
        MB.vehicleDesigns.emit(a.vehicleDesign, { solid: flat, glass, paint, chrome }, vehPal(O.paintOf(o), O.interiorOf(o), O.paint2Of(o)), place);
      } else if (a.personDesign && MB.personDesigns) {
        MB.personDesigns.emit(a.personDesign, { solid: flat }, place);
      } else if (a.textured) {
        if (!textured.has(a)) textured.set(a, { pos: [], uv: [], col: [] });
        if (a.paintable) place.paintK = AS.paintK(a, O.paintOf(o));
        // a rideable (a scooter) stands parked on its stand: the map version is posed that way;
        // folded, its close-up version is posed (folded, on the stand)
        if (a.rideable) {
          if (o.folded && a.ride.parts.fold) place.tris = AS.posed(a, AS.parkedPose(a, true));
          else place.lod = 1;
          const buf = { pos: [], uv: [], col: [] };
          AS.addTextured(buf, a, place);
          rides.push({ a, buf, id: o.id });
          continue;
        }
        AS.addTextured(textured.get(a), a, place);
      } else AS.addTo(flat, a, place);
    }
    const add = (g, mat) => {
      const mesh = new THREE.Mesh(g, mat);
      mesh.userData.kind = 'objects';
      groups.furniture.add(mesh);
      return mesh;
    };
    if (flat.count) add(flat.build(), mats.flat);
    if (glass.count) add(glass.build(), vehicleGlassMat());
    if (paint.count) add(paint.build(), vehicleMat('paint'));
    if (chrome.count) add(chrome.build(), vehicleMat('chrome'));
    const texMesh = (a, buf) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
      if (buf.col && buf.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return add(g, objectMat(a));
    };
    for (const [a, buf] of textured) texMesh(a, buf);
    for (const r of rides) {
      const m = texMesh(r.a, r.buf);
      m.userData.objId = r.id;
      m.visible = !hiddenObjs.has(r.id);
    }
    // textures of imported models no longer placed anywhere (each is this view's own copy;
    // a tile sees only its own objects, so the tile manager does this for the whole map)
    if (tileNow) return;
    dropUnplacedObjectMats(new Set([...textured.keys(), ...rides.map((r) => r.a)].map((a) => a.id)));
  }
  function dropUnplacedObjectMats(placed) {
    for (const [id, had] of objectMats) {
      if (placed.has(id)) continue;
      if (had.mat.map) had.mat.map.dispose();
      had.mat.dispose();
      objectMats.delete(id);
    }
  }
  // A covered shopping street's arcade (road type `arcade`, Tokyo's shotengai): steel columns at
  // both edges of the street every 6 m, a light steel truss across, a pitched roof of pale
  // translucent panels from 6.8 m at the edges to 8 m on the ridge, a lamp under the ridge every
  // third bay. Drawn piece by piece along the street (and through its bends), not past its ends.
  function arcadeRoof(solid, lamps, seg) {
    const g = R.geo(seg), dm = R.dims(seg), hw = dm.total / 2 - 0.15, steel = col(0x8a8f94), panelK = col(0xdfe3e2), ridgeK = col(0xc9cecf);
    const t0 = 1, t1 = g.len - 1, n = Math.max(1, Math.round((t1 - t0) / 6));
    const at = (s) => { const p = G.polyAt(g.poly, g.cum, s); return { x: p.x, y: p.y, nx: -p.ty, ny: p.tx, z: roadZNear(seg, p.x, p.y) }; };
    const zE = 6.8, zR = 8.0;
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const s = t0 + ((t1 - t0) * i) / n, p = at(s), mid = inTile(p.x, p.y);
      if (mid) {
        for (const sd of [1, -1]) {
          const cx = p.x + p.nx * hw * sd, cy = p.y + p.ny * hw * sd;
          cyl(solid, cx, cy, p.z, p.z + zE, 0.11, 8, steel);
        }
        for (const sd of [1, -1]) beam(solid, [p.x + p.nx * hw * sd, p.y + p.ny * hw * sd, p.z + zE], [p.x, p.y, p.z + zR], 0.07, 0.12, steel); // the truss's top chord
        beam(solid, [p.x + p.nx * hw, p.y + p.ny * hw, p.z + zE - 0.5], [p.x - p.nx * hw, p.y - p.ny * hw, p.z + zE - 0.5], 0.05, 0.05, steel); // its tie
        if (i % 3 === 1) lamps.box(p.x, p.z + zR - 0.55, -p.y, 0.35, 0.05, 0.35, Math.atan2(-p.ny, p.nx), [1, 0.97, 0.9]);
      }
      if (prev && (mid || inTile(prev.x, prev.y))) {
        // the two slopes from the last truss to this one, both windings (seen from under it too)
        for (const sd of [1, -1]) {
          const a = w3(prev.x + prev.nx * (hw + 0.1) * sd, prev.y + prev.ny * (hw + 0.1) * sd, prev.z + zE - 0.1), b = w3(p.x + p.nx * (hw + 0.1) * sd, p.y + p.ny * (hw + 0.1) * sd, p.z + zE - 0.1);
          const c = w3(p.x, p.y, p.z + zR + 0.05), d = w3(prev.x, prev.y, prev.z + zR + 0.05);
          // (a closed slab 0.15 m thick, not a single sheet: a sheet leaks sun through the shadow map)
          const dn = (q) => [q[0], q[1] - 0.15, q[2]], a2 = dn(a), b2 = dn(b), c2 = dn(c), d2 = dn(d);
          solid.quad(a, b, c, d, panelK);
          solid.quad(a, d, c, b, panelK);
          solid.quad(a2, d2, c2, b2, ridgeK);
          solid.quad(a2, b2, c2, d2, ridgeK);
          solid.quad(a, b, b2, a2, steel);
          solid.quad(a, a2, b2, b, steel);
        }
        beam(solid, [prev.x, prev.y, prev.z + zR + 0.02], [p.x, p.y, p.z + zR + 0.02], 1.3, 0.4, ridgeK); // the raised ridge vent (it also closes the seam where the slopes meet)
      }
      prev = p;
    }
  }
  // An ishiganto (furniture.js F.ishiganto): a grey stone slab 0.6 m wide and 0.9 m high, its face
  // to the street that ends here, a dark inscribed panel on it, a cap; set in the wall or the edge.
  function ishigantoGeo(geo, st) {
    const t = [-st.ny, st.nx], ang = Math.atan2(-t[1], t[0]), z = meshGroundAt(st.x, st.y) - 0.05, sk = col(0x9a978f);
    geo.box(st.x, z + 0.48, -st.y, 0.3, 0.48, 0.08, ang, sk);
    geo.box(st.x + st.nx * 0.085, z + 0.5, -(st.y + st.ny * 0.085), 0.2, 0.3, 0.008, ang, col(0x4a4844));
    geo.box(st.x, z + 0.99, -st.y, 0.33, 0.04, 0.1, ang, shadeRgb(sk, 0.9));
  }
  // An American street's piece at the middle level (furniture.js streetPropsOn): the plain shape,
  // the close level draws the rest (js/close-props.js). o.(nx, ny) points to the road, o.(tx, ty)
  // along it; z the ground.
  const NEWS = [0xc23a2c, 0x2f5fa8, 0xe8e4d8, 0x3a8a4a, 0xe0b62a, 0x2a2c30, 0xd8742a];
  function streetPropGeo(geo, o, z) {
    const ang = Math.atan2(-o.ty, o.tx), at = (u, v) => [o.x + o.tx * u - o.nx * v, o.y + o.ty * u - o.ny * v];
    const box = (u, v, zc, hu, hz, hv, k) => { const c = at(u, v); geo.box(c[0], zc, -c[1], hu, hz, hv, ang, k); };
    if (o.k === 'hydrant') {
      cyl(geo, o.x, o.y, z, z + 0.62, 0.12, 8, col(o.body), col(o.cap));
      box(0, 0, z + 0.4, 0.2, 0.05, 0.05, col(o.body)); // the side outlets
    } else if (o.k === 'trash') {
      cyl(geo, o.x, o.y, z, z + 0.92, 0.3, 10, col(0x2a3a30), col(0x1c2420));
    } else if (o.k === 'mailbox') {
      box(0, 0, z + 0.62, 0.27, 0.44, 0.25, col(0x2a4a8a));
      box(0, 0, z + 0.09, 0.22, 0.09, 0.2, col(0x22262a)); // the legs
    } else if (o.k === 'meter') {
      box(0, 0, z + 0.55, 0.03, 0.55, 0.03, col(0x5a5e62));
      box(0, 0, z + 1.22, 0.11, 0.14, 0.08, col(0x7a8088));
    } else if (o.k === 'newsbox') {
      for (let j = 0; j < o.n; j++) box((j - (o.n - 1) / 2) * 0.52, 0, z + 0.5, 0.24, 0.5, 0.22, col(NEWS[(o.seed + j * 3) % NEWS.length]));
    }
  }
  // A street corner's signal or sign at the middle level (furniture.js cornerProps): the plain shape,
  // the close level draws the rest (js/close-props.js tsig, tspan, stop). o.(tx, ty) the way its
  // faces look, o.(nx, ny) the arm's reach over the road; z the ground.
  function cornerPropGeo(geo, o, z) {
    const T = [o.tx || 1, o.ty || 0], Nr = [o.nx || 0, o.ny || 1], ang = Math.atan2(-T[1], T[0]);
    const at = (a, b) => [o.x + T[0] * a + Nr[0] * b, o.y + T[1] * a + Nr[1] * b];
    const box = (a, b, zc, ht, hz, hn, k) => { const c = at(a, b); geo.box(c[0], zc, -c[1], ht, hz, hn, ang, k); };
    const pole = col(o.pole || 0x8a8e92), head = col(o.head || 0x2a2c2e), lens = col(0x3a3020);
    const headBox = (a, b, zc) => { box(a, b, zc, 0.16, 0.48, 0.17, head); box(a + 0.17, b, zc + 0.3, 0.01, 0.09, 0.09, col(0xd83a2a)); box(a + 0.17, b, zc - 0.3, 0.01, 0.09, 0.09, col(0x3ac87a)); box(a + 0.17, b, zc, 0.01, 0.09, 0.09, lens); };
    if (o.k === 'tsig') {
      const h = o.style === 'mast' ? 6.6 : o.style === 'nyc' ? 5.6 : 4.4;
      cyl(geo, o.x, o.y, z, z + h, o.style === 'post' ? 0.07 : 0.12, 8, pole, pole);
      if (o.arm) {
        box(0, o.arm / 2, z + h - 0.35, 0.07, 0.07, o.arm / 2, pole); // the arm
        for (const u of o.heads) headBox(0.05, u, z + h - 0.95);
        if (o.style === 'mast' && o.name) box(0, Math.min(o.arm - 0.5, o.arm * 0.55), z + h - 0.1, 0.02, 0.2, 0.9, col(o.blade)); // the street's name on the arm
      }
      if (o.style !== 'mast') headBox(0.22, 0, z + h - 1.0); // a head on the pole
      box(0.02, 0.17, z + 2.7, 0.14, 0.17, 0.14, head); // the walk signal, across the street
      if (o.topNames) { box(0, 0, z + h + 0.18, 0.02, 0.1, 0.55, col(o.blade)); box(0, 0, z + h + 0.42, 0.55, 0.1, 0.02, col(o.blade)); }
    } else if (o.k === 'tspan' || o.k === 'tspan-pole') {
      cyl(geo, o.x, o.y, z, z + 7.8, 0.14, 7, pole, pole);
      if (o.k === 'tspan') {
        const [ax, ay] = o.a, [bx, by] = o.b, mx = (ax + bx) / 2, my = (ay + by) / 2, l = Math.hypot(bx - ax, by - ay) || 1, wa = Math.atan2(-(by - ay), bx - ax);
        geo.box(mx, z + 6.75, -my, l / 2, 0.012, 0.012, wa, col(0x1c1d20)); // the span wire
        for (const hd of o.heads) {
          const a = Math.atan2(-hd.fy, hd.fx);
          geo.box(hd.x, z + 6.45, -hd.y, 0.01, 0.3, 0.01, a, col(0x1c1d20)); // its hanger
          geo.box(hd.x, z + 5.75, -hd.y, 0.16, 0.42, 0.17, a, head);
        }
      }
    } else if (o.k === 'stop') {
      cyl(geo, o.x, o.y, z, z + 2.45, 0.035, 6, o.post === 'wood' ? col(0x6a5640) : col(0x8a8e92));
      box(0.05, 0, z + 2.15, 0.012, 0.36, 0.36, col(0xc8282a)); // the sign
      if (o.names && o.names.length) { box(0, 0, z + 2.66, 0.02, 0.09, 0.5, col(o.blade)); box(0, 0, z + 2.86, 0.5, 0.09, 0.02, col(o.blade)); }
    }
  }
  function rebuildPoles() {
    dropKind('poles');
    const Fu = MB.furniture;
    if (!Fu) return;
    const solid = new Geo(), lamps = new Geo(), pfold = new Geo();
    solid.inst = {};
    // (a Japanese pole folds away near the camera: the close level draws its own, close-city.js jpPole)
    pfold.anc = [];
    pfold.inst = {};
    const wood = col(0x5a4a3a), steel = col(0x8b8e94), wire = col(0x1c1d20), head = col(0xcfd2d6), iron = col(0x1d1f21);
    // poles, their street lights, and the wires strung between them
    // (Okinawa: the ishiganto stones where a street ends at a T)
    if (Fu.ishiganto) for (const st of Fu.ishiganto()) if (inTile(st.x, st.y)) ishigantoGeo(solid, st);
    // the signals, stop signs and name blades at the corners (furniture.js cornerProps), folding away
    // near the camera for the close level's own
    if (Fu.cornerProps) for (const o of Fu.cornerProps().all) {
      if (!inTile(o.x, o.y)) continue;
      pfold.anchor = [o.x, -o.y];
      cornerPropGeo(lowDetail ? solid : pfold, o, meshGroundAt(o.x, o.y));
      pfold.anchor = null;
    }
    const byNode = new Map();
    let lotsBySeg = null; // (Japanese poles: the built lots along each street, for the drop wires)
    for (const seg of tileList(R.SEGS)) {
      if (R.type(seg).arcade) arcadeRoof(solid, lamps, seg);
      // an American street's hydrants, cans, news boxes, mailboxes and meters (furniture.js
      // streetPropsOn); they fold away near the camera, where js/close-props.js draws them whole
      if (Fu.streetPropsOn) for (const o of Fu.streetPropsOn(seg)) {
        if (!inTile(o.x, o.y)) continue;
        pfold.anchor = [o.x, -o.y];
        streetPropGeo(lowDetail ? solid : pfold, o, meshGroundAt(o.x, o.y));
        pfold.anchor = null;
      }
      const poles = Fu.polesOn(seg);
      if (!poles.length) continue;
      for (const p of poles) {
        p.z = meshGroundAt(p.x, p.y);
        if (!inTile(p.x, p.y)) continue; // (its neighbour tile draws it; the wires still need it)
        if (p.post) { lampPost(solid, lamps, p, iron); continue; }
        if (p.jp) {
          pfold.anchor = [p.x, -p.y];
          jpPole(lowDetail ? solid : pfold, lamps, p);
          pfold.anchor = null;
          continue;
        }
        const ang = Math.atan2(-p.ny, p.nx), hgt = p.wide ? 9 : 8.4, k = p.wide ? steel : wood, r = p.wide ? 0.09 : 0.13;
        solid.box(p.x, p.z + hgt / 2 - 0.2, -p.y, r, hgt / 2 + 0.2, r, ang, k);
        if (p.wires) solid.box(p.x, p.z + hgt - 0.5, -p.y, 1.1, 0.06, 0.07, ang, k); // crossarm, across the road
        if (p.lamp) {
          const reach = p.wide ? 2.6 : 1.9, ah = hgt - (p.wires ? 1.5 : 0.25);
          solid.box(p.x + p.nx * (reach / 2), p.z + ah, -(p.y + p.ny * (reach / 2)), reach / 2, 0.045, 0.045, ang, steel);
          const hx = p.x + p.nx * reach, hy = p.y + p.ny * reach;
          solid.box(hx, p.z + ah - 0.02, -hy, 0.34, 0.07, 0.17, ang, head);
          lamps.box(hx, p.z + ah - 0.1, -hy, 0.26, 0.015, 0.12, ang, [1, 1, 1]);
        }
      }
      const wired = poles.filter((p) => p.wires);
      for (let i = 0; i < wired.length - 1; i++) if (!wired[i + 1].breakBefore) span(solid, wired[i], wired[i + 1], wire, wired[i].jp ? JP_WIRES : undefined);
      if (wired.length && wired[0].jp) {
        if (!lotsBySeg) lotsBySeg = jpLots();
        dropWires(solid, wired, lotsBySeg.get(seg.id) || [], wire);
      }
      if (wired.length) {
        for (const [nodeId, p] of [[seg.from, wired[0]], [seg.to, wired[wired.length - 1]]]) {
          if (!byNode.has(nodeId)) byNode.set(nodeId, []);
          byNode.get(nodeId).push(p);
        }
      }
    }
    // carry the wires on from one road into the next where they meet
    for (const list of byNode.values()) {
      for (let i = 1; i < list.length; i++) if (Math.hypot(list[i].x - list[0].x, list[i].y - list[0].y) < 75) span(solid, list[0], list[i], wire, list[0].jp && list[i].jp ? JP_WIRES : undefined);
    }
    for (const [geo, mat] of [[solid, mats.flat], [lamps, mats.lamp], [pfold, mats.plant]]) {
      for (const im of placedMeshes(geo.inst, mat)) {
        im.userData.kind = 'poles';
        if (mat === mats.plant) im.customDepthMaterial = mats.plantDepth;
        groups.furniture.add(im);
      }
      if (!geo.count) continue;
      const mesh = new THREE.Mesh(geo.build(), mat);
      mesh.userData.kind = 'poles';
      if (mat === mats.plant) mesh.customDepthMaterial = mats.plantDepth;
      groups.furniture.add(mesh);
    }
  }
  // A regional pack's own street lamp on a cast-iron post (furniture.js polesOn, biome.streetLamps):
  // 'gas' a Beacon Hill gas lantern, four glass sides under a little pyramid cap with the
  // lamplighter's ladder bar below it; 'acorn' a taller fluted post under a glass acorn globe;
  // 'globe' a round white globe on a slim post; 'cobra' a tall galvanised steel pole with an arm
  // reaching out over the street to a cobra head, and no wires (they run in the alleys); 'jp-tall'
  // a slim steel pole with a flat LED head (Japan, cables underground).
  function lampPost(solid, lamps, p, iron) {
    const z = p.z, gas = p.post === 'gas';
    if (p.post === 'suzuran') {
      // a Tokyo shopping street's lily-of-the-valley lamp: a slim green-grey post about 4.5 m, a
      // little crown at the top, two curved arms out to the sides, each with two white bell globes
      // hanging from it, and a pennant bracket for the street's banners
      const k = col(0x4f5a52), ang = Math.atan2(-p.ny, p.nx), tx = -p.ny, ty = p.nx, H = 4.4;
      cyl(solid, p.x, p.y, z, z + 0.4, 0.12, 8, k);
      cyl(solid, p.x, p.y, z + 0.4, z + H, 0.06, 8, k);
      cyl(solid, p.x, p.y, z + H, z + H + 0.25, 0.09, 6, k, k);
      for (const sd of [-1, 1]) {
        const ax = p.x + tx * sd * 0.35, ay = p.y + ty * sd * 0.35;
        solid.box(ax, z + H - 0.05, -ay, 0.35, 0.03, 0.03, Math.atan2(-ty, tx), k);
        for (const o of [0.25, 0.6]) {
          const bx = p.x + tx * sd * o, by = p.y + ty * sd * o;
          solid.box(bx, z + H - 0.16, -by, 0.015, 0.1, 0.015, ang, k);
          lamps.box(bx, z + H - 0.34, -by, 0.11, 0.1, 0.11, ang, [1, 0.97, 0.88]);
        }
      }
      solid.box(p.x + p.nx * 0.3, z + 3.2, -(p.y + p.ny * 0.3), 0.3, 0.02, 0.02, ang, k); // the banner bracket
      solid.box(p.x + p.nx * 0.3, z + 2.75, -(p.y + p.ny * 0.3), 0.26, 0.44, 0.008, ang, col(0xc8302a)); // and a banner
      return;
    }
    if (p.post === 'jp-tall') {
      // Japan where the cables are buried: a slim grey steel pole about 10 m tall, curving out at
      // the top into a flat LED head over the road
      const steel = col(0x9a9ea3), ang = Math.atan2(-p.ny, p.nx), hgt = 9.8, reach = 1.6;
      cyl(solid, p.x, p.y, z, z + 0.6, 0.13, 8, steel);
      cyl(solid, p.x, p.y, z + 0.6, z + hgt, 0.075, 8, steel);
      solid.box(p.x + p.nx * (reach / 2), z + hgt + 0.05, -(p.y + p.ny * (reach / 2)), reach / 2, 0.04, 0.04, ang, steel);
      const hx = p.x + p.nx * reach, hy = p.y + p.ny * reach;
      solid.box(hx, z + hgt, -hy, 0.4, 0.04, 0.16, ang, col(0xc9ccd0));
      lamps.box(hx, z + hgt - 0.05, -hy, 0.34, 0.01, 0.12, ang, [0.95, 0.98, 1]);
      return;
    }
    if (p.post === 'crook') {
      // a New York bishop's crook: a fluted cast-iron post about 4.6 m, curling over at the top
      // into a shepherd's crook out over the kerb, a teardrop lantern hanging from its tip
      const k = col(0x2c3a32), H = 4.6, R0 = 0.42, cx = p.x + p.nx * R0, cy = p.y + p.ny * R0;
      cyl(solid, p.x, p.y, z, z + 0.55, 0.18, 8, k); // the base
      cyl(solid, p.x, p.y, z + 0.55, z + H, 0.075, 8, k);
      let q = { x: p.x, y: p.y, z: z + H };
      for (let i = 1; i <= 8; i++) {
        const a = Math.PI - (i / 8) * Math.PI * 1.15, r = { x: cx + p.nx * Math.cos(a) * R0, y: cy + p.ny * Math.cos(a) * R0, z: z + H + Math.sin(a) * R0 };
        bar(solid, q, r, 0.045, k);
        q = r;
      }
      const hx = q.x, hy = q.y, hz = q.z;
      bar(solid, q, { x: hx, y: hy, z: hz - 0.2 }, 0.03, k);
      cyl(solid, hx, hy, hz - 0.32, hz - 0.2, 0.16, 8, k, k); // the lantern's hood
      lathe(lamps, hx, hy, [[hz - 0.75, 0.04], [hz - 0.62, 0.13], [hz - 0.42, 0.15], [hz - 0.32, 0.1]], 10, [1, 0.9, 0.7]);
      return;
    }
    if (p.post === 'cobra') {
      const steel = col(0x8b8e94), head = col(0xcfd2d6), ang = Math.atan2(-p.ny, p.nx), hgt = 8.6, reach = 2.4;
      cyl(solid, p.x, p.y, z, z + 0.5, 0.16, 8, steel); // the base
      cyl(solid, p.x, p.y, z + 0.5, z + hgt, 0.1, 8, steel); // the shaft
      // the arm: rising out from the shaft and levelling off over the road
      solid.box(p.x + p.nx * 0.45, z + hgt - 0.35, -(p.y + p.ny * 0.45), 0.45, 0.05, 0.05, ang, steel);
      solid.box(p.x + p.nx * (0.9 + (reach - 0.9) / 2), z + hgt - 0.12, -(p.y + p.ny * (0.9 + (reach - 0.9) / 2)), (reach - 0.9) / 2, 0.045, 0.045, ang, steel);
      const hx = p.x + p.nx * reach, hy = p.y + p.ny * reach;
      solid.box(hx, z + hgt - 0.14, -hy, 0.36, 0.08, 0.18, ang, head);
      lamps.box(hx, z + hgt - 0.23, -hy, 0.27, 0.015, 0.13, ang, [1, 0.88, 0.62]);
      return;
    }
    cyl(solid, p.x, p.y, z, z + 0.45, 0.17, 8, iron); // the cast base
    cyl(solid, p.x, p.y, z + 0.45, z + (gas ? 2.75 : 3.6), gas ? 0.07 : 0.085, 8, iron);
    if (gas) {
      const ang = Math.atan2(-p.ny, p.nx), t0 = z + 2.75;
      solid.box(p.x, t0 - 0.25, -p.y, 0.32, 0.025, 0.025, ang, iron); // the ladder bar
      solid.box(p.x, t0 + 0.02, -p.y, 0.17, 0.03, 0.17, ang, iron); // the lantern's floor
      lamps.box(p.x, t0 + 0.34, -p.y, 0.15, 0.3, 0.15, ang, [1, 0.86, 0.6]); // its glass, lit
      for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const c = Math.cos(ang), s2 = Math.sin(ang), dx = u * 0.16, dy = v * 0.16;
        solid.box(p.x + dx * c - dy * s2, t0 + 0.34, -(p.y - dx * s2 - dy * c), 0.018, 0.31, 0.018, ang, iron); // corner bars
      }
      solid.box(p.x, t0 + 0.68, -p.y, 0.21, 0.04, 0.21, ang, iron); // the cap's eaves
      cyl(solid, p.x, p.y, t0 + 0.72, t0 + 0.86, 0.1, 4, iron); // and its crown
    } else if (p.post === 'globe') {
      // a Washington post-top lamp: one round white globe on a slim fluted post
      const t0 = z + 3.6, ring = [];
      cyl(solid, p.x, p.y, t0, t0 + 0.1, 0.13, 8, iron);
      for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + (k / 6) * Math.PI; ring.push([t0 + 0.1 + 0.26 + 0.26 * Math.sin(a), Math.max(0.03, 0.26 * Math.cos(a))]); }
      lathe(lamps, p.x, p.y, ring, 12, [1, 0.95, 0.85]);
    } else {
      const t0 = z + 3.6;
      cyl(solid, p.x, p.y, t0, t0 + 0.08, 0.16, 8, iron); // the globe's collar
      // the acorn: a glass globe swelling out from the collar and drawing in to a point under the cap
      for (const [za, zb, rad] of [[0.08, 0.18, 0.13], [0.18, 0.3, 0.18], [0.3, 0.48, 0.2], [0.48, 0.6, 0.16], [0.6, 0.68, 0.1]]) cyl(lamps, p.x, p.y, t0 + za, t0 + zb, rad, 10, [1, 0.92, 0.75]);
      cyl(solid, p.x, p.y, t0 + 0.68, t0 + 0.78, 0.12, 8, iron); // its cap
      cyl(solid, p.x, p.y, t0 + 0.78, t0 + 0.98, 0.03, 6, iron); // and finial
    }
  }
  const B_hash = (n) => ((Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0) >>> 7);
  // Sagging wires between a pair of poles, as thin ribbons. tiers: [[height, [sideways offsets],
  // thickness, sag scale]]; the American line is two wires off the crossarm ends.
  const US_WIRES = [[7.95, [-0.95, 0.95], 0.05, 1]];
  // a Japanese concrete pole's lines (jpPole): three 6.6 kV wires off the top crossarm, the
  // low-voltage pair below the transformers, and the fat black telecom bundle lowest, slackest
  const JP_WIRES = [[11.95, [-0.72, 0, 0.72], 0.035, 0.8], [9.35, [-0.28, 0.28], 0.045, 1.1], [7.05, [0.1], 0.09, 1.6]];
  function span(geo, a, b, k, tiers) {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 1 || !inTile((a.x + b.x) / 2, (a.y + b.y) / 2)) return;
    const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len, px = -dy, py = dx, N = 6, sag0 = Math.min(0.9, len * 0.015);
    for (const [h, sides, th, sk] of tiers || US_WIRES) {
      const sag = sag0 * sk;
      for (const side of sides) {
        for (let i = 0; i < N; i++) {
          const P = (t) => {
            const z = a.z + (b.z - a.z) * t + h - sag * 4 * t * (1 - t);
            return [a.x + (b.x - a.x) * t + px * side, a.y + (b.y - a.y) * t + py * side, z];
          };
          const p = P(i / N), q = P((i + 1) / N), hw = th / 2;
          geo.quad(w3(p[0], p[1], p[2]), w3(q[0], q[1], q[2]), w3(q[0], q[1], q[2] + th), w3(p[0], p[1], p[2] + th), k);
          geo.quad(w3(p[0] - px * hw, p[1] - py * hw, p[2]), w3(q[0] - px * hw, q[1] - py * hw, q[2]), w3(q[0] + px * hw, q[1] + py * hw, q[2]), w3(p[0] + px * hw, p[1] + py * hw, p[2]), k);
        }
      }
    }
  }
  // A Japanese concrete utility pole (biome.poles 'jp-concrete', furniture.js polesOn): a grey
  // tapered shaft about 12.5 m tall with a yellow-and-black striped guard sleeve at its foot and a
  // small address plate; two crossarms at the top with white insulators carrying the 6.6 kV
  // lines; on one pole in four a pair of grey transformer cans hung behind it; the low-voltage rack
  // and the telecom bundle's clamp below; on every other pole an LED street light on a short arm
  // reaching over the lane.
  function jpPole(solid, lamps, p) {
    const z = p.z, ang = Math.atan2(-p.ny, p.nx), con = col(0xa3a39d), dark = col(0x2a2b2d), steel = col(0x7f8388);
    const yel = col(0xe6c12e), ins = col(0xe9e9e4);
    cyl(solid, p.x, p.y, z, z + 6.5, 0.17, 8, con);
    cyl(solid, p.x, p.y, z + 6.5, z + 12.5, 0.135, 8, con, con);
    for (let k = 0; k < 4; k++) cyl(solid, p.x, p.y, z + 0.25 + k * 0.45, z + 0.25 + k * 0.45 + 0.45, 0.185, 8, k % 2 ? dark : yel); // the striped sleeve
    solid.box(p.x + p.nx * 0.19, z + 2.6, -(p.y + p.ny * 0.19), 0.015, 0.2, 0.09, ang, col(0x2f5f9a)); // address plate
    const ax = -p.ny, ay = p.nx; // along the street
    // the top arms: across the street's line, so the three wires sit side by side
    for (const h of [12.1, 11.6]) {
      solid.box(p.x, z + h, -p.y, 0.95, 0.05, 0.05, ang, steel);
      for (const o of [-0.72, 0, 0.72]) solid.box(p.x + p.nx * o, z + h + 0.1, -(p.y + p.ny * o), 0.05, 0.08, 0.05, ang, ins);
    }
    if (p.i % 4 === 1) {
      // transformers: two cans on a bracket behind the pole (the side away from the street)
      for (const o of [-0.45, 0.45]) cyl(solid, p.x - p.nx * 0.5 + ax * o, p.y - p.ny * 0.5 + ay * o, z + 9.7, z + 10.9, 0.27, 8, col(0x8e959a), col(0x7a8085));
      solid.box(p.x - p.nx * 0.25, z + 10.3, -(p.y - p.ny * 0.25), 0.25, 0.05, 0.6, ang, steel);
    }
    solid.box(p.x, z + 9.45, -p.y, 0.4, 0.04, 0.04, ang, steel); // the low-voltage rack
    solid.box(p.x, z + 7.15, -p.y, 0.16, 0.12, 0.12, ang, dark); // the telecom clamp and closure
    if (p.lamp) {
      const reach = 1.4, ah = 6.6;
      solid.box(p.x + p.nx * (reach / 2), z + ah, -(p.y + p.ny * (reach / 2)), reach / 2, 0.035, 0.035, ang, steel);
      const hx = p.x + p.nx * reach, hy = p.y + p.ny * reach;
      solid.box(hx, z + ah - 0.03, -hy, 0.22, 0.05, 0.1, ang, col(0xd9dbde));
      lamps.box(hx, z + ah - 0.09, -hy, 0.18, 0.012, 0.08, ang, [0.95, 0.98, 1]);
    }
  }
  // The built lots along each street, for drop wires: seg id -> [{lot, b}]
  function jpLots() {
    const out = new Map(), zones = new Map();
    for (const zn of D.list('zones')) if (zn.segment) zones.set(zn.id, zn.segment);
    for (const lot of D.list('lots')) {
      const sid = zones.get(lot.zone), b = sid && lot.front && lot.front.length >= 2 && B.onLot(lot.id);
      if (!b) continue;
      if (!out.has(sid)) out.set(sid, []);
      out.get(sid).push({ lot, b });
    }
    return out;
  }
  // Drop wires: a slack service line from the nearest pole to every building along the street,
  // fixed under its eaves a little way in from the lot front (Japan's street-wire tangle).
  function dropWires(geo, poles, lots, k) {
    for (const { lot, b } of lots) {
      const f = lot.front, mx = (f[0][0] + f[1][0]) / 2, my = (f[0][1] + f[1][1]) / 2;
      let cx = 0, cy = 0;
      for (const q of lot.polygon) (cx += q[0]), (cy += q[1]);
      cx /= lot.polygon.length;
      cy /= lot.polygon.length;
      const dl = Math.hypot(cx - mx, cy - my) || 1, type = B.type(b.buildingType) || {};
      const inset = Math.min(6, ((type.setbacks && type.setbacks.front) || 0) + B.narrowRoadSetback(lot) + 0.3);
      const tx = mx + ((cx - mx) / dl) * inset, ty = my + ((cy - my) / dl) * inset;
      let best = null, bd = 32;
      for (const p of poles) {
        const dd = Math.hypot(p.x - tx, p.y - ty);
        if (dd < bd) (bd = dd), (best = p);
      }
      if (!best || !inTile((best.x + tx) / 2, (best.y + ty) / 2)) continue;
      const a = [best.x, best.y, best.z + 9.3], e = [tx, ty, meshGroundAt(tx, ty) + 4.6], N = 5, sag = Math.min(0.8, bd * 0.04);
      const len = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, px = -(e[1] - a[1]) / len, py = (e[0] - a[0]) / len;
      for (let i = 0; i < N; i++) {
        const P = (t) => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, a[2] + (e[2] - a[2]) * t - sag * 4 * t * (1 - t)];
        const p = P(i / N), q = P((i + 1) / N);
        geo.quad(w3(p[0], p[1], p[2]), w3(q[0], q[1], q[2]), w3(q[0], q[1], q[2] + 0.03), w3(p[0], p[1], p[2] + 0.03), k);
        geo.quad(w3(p[0] - px * 0.015, p[1] - py * 0.015, p[2]), w3(q[0] - px * 0.015, q[1] - py * 0.015, q[2]), w3(q[0] + px * 0.015, q[1] + py * 0.015, q[2]), w3(p[0] + px * 0.015, p[1] + py * 0.015, p[2]), k);
      }
    }
  }

  // A laid-out park's pieces (parks.js): the bandstand on the plaza, the pond in its granite rim,
  // the equestrian statue on its plinth. (Its paths are gravel surfaces, its fence a fence.)
  V3.parkStats = null; // {bandstands, ponds, statues} the last build drew (for tests)
  function parkPieces(geo) {
    const st = (V3.parkStats = { bandstands: 0, ponds: 0, statues: 0, frogPonds: 0, lagoons: 0, bridges: 0, beds: 0, terraces: 0, fieldhouses: 0 });
    if (!MB.parks) return;
    const white = col(0xece8de), granite = col(0xa9a59b), roofK = col(0x4f6b5a), bronze = col(0x3f5a4c);
    const POND = { frog: [col(0x7fb3c2), col(0xcfcbc0), 0.22, 1.1], lagoon: [col(0x4a6e6a), granite, 0.25, 0.5] }; // water, rim, rim height, rim width
    const FLOWERS = [0xc8323a, 0xe8b23a, 0xf2efe6, 0xd0629a, 0x8a5ac0, 0xe0703a].map(col);
    for (const { L } of MB.parks.all()) {
      // a fieldhouse's terrace (parks.js fieldhouse): a stone platform out from its front wall, a
      // balustrade with piers round its three open sides, steps down through the middle of the front
      if (L.terrace) {
        const [e0, e1, f1, f0] = L.terrace.poly, nIn = L.terrace.dir, tW = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1;
        const tD = Math.hypot(f0[0] - e0[0], f0[1] - e0[1]), ang = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]);
        const cx = (e0[0] + e1[0] + f0[0] + f1[0]) / 4, cy = (e0[1] + e1[1] + f0[1] + f1[1]) / 4;
        const gs = [e0, e1, f0, f1, [cx, cy]].map((q) => meshGroundAt(q[0], q[1])), zTop = Math.max(...gs) + 0.7, zBot = Math.min(...gs) - 0.3;
        const stone = col(0xb7b0a2), lime = col(0xd9d2c3);
        geo.box(cx, (zTop + zBot) / 2, -cy, tW / 2, (zTop - zBot) / 2, tD / 2, -ang, stone);
        const wall = (p, q) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (l < 0.3) return;
          geo.box((p[0] + q[0]) / 2, zTop + 0.45, -(p[1] + q[1]) / 2, l / 2, 0.45, 0.14, -Math.atan2(q[1] - p[1], q[0] - p[0]), lime);
          if (!lowDetail) geo.box((p[0] + q[0]) / 2, zTop + 0.95, -(p[1] + q[1]) / 2, l / 2 + 0.1, 0.06, 0.22, -Math.atan2(q[1] - p[1], q[0] - p[0]), lime);
        };
        const lerp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], gap = Math.min(2.6, tW * 0.15) / tW;
        wall(e1, f1);
        wall(f0, e0);
        wall(f1, lerp(f1, f0, 0.5 - gap));
        wall(lerp(f1, f0, 0.5 + gap), f0);
        for (const q of [f0, f1, lerp(f1, f0, 0.5 - gap), lerp(f1, f0, 0.5 + gap)]) geo.box(q[0], zTop + 0.6, -q[1], 0.32, 0.6, 0.32, -ang, lime);
        // the steps: down from the terrace to the path, each 0.45 m deep
        const sm = lerp(f0, f1, 0.5), gF = meshGroundAt(sm[0] + nIn[0] * 1.5, sm[1] + nIn[1] * 1.5), nSt = Math.max(2, Math.ceil((zTop - gF) / 0.17));
        for (let k = 0; k < nSt && k < 8; k++) {
          const zt = zTop - ((k + 1) * (zTop - gF)) / (nSt + 1), d = 0.45 * (k + 0.5);
          geo.box(sm[0] + nIn[0] * d, (zt + gF - 0.2) / 2, -(sm[1] + nIn[1] * d), gap * tW, (zt - gF + 0.2) / 2, 0.225, -ang, stone);
        }
        st.terraces++;
      }
      if (L.bandstand) {
      // the bandstand: an octagon on a granite base, eight posts and a rail, a bell-curved roof
      const [bx, by] = L.bandstand.c, R = L.bandstand.r, zb = meshGroundAt(bx, by), rot = Math.PI / 8;
      lathe(geo, bx, by, [[zb - 0.4, R + 0.45, granite], [zb + 0.9, R + 0.45, white], [zb + 0.9, R + 0.3, white], [zb + 1.05, R + 0.3]], 8, white, rot);
      for (let i = 0; i < 8; i++) {
        const t = rot + (i / 8) * Math.PI * 2;
        cyl(geo, bx + Math.cos(t) * R, by + Math.sin(t) * R, zb + 1.05, zb + 4.0, 0.11, 6, white);
      }
      if (!lowDetail) lathe(geo, bx, by, [[zb + 1.8, R - 0.06], [zb + 1.9, R - 0.06], [zb + 1.9, R + 0.06], [zb + 1.8, R + 0.06], [zb + 1.8, R - 0.06]], 8, white, rot);
      lathe(geo, bx, by, [[zb + 3.9, R * 0.9, white], [zb + 3.9, R + 0.55, white], [zb + 4.25, R + 0.55], [zb + 5.3, R * 0.5], [zb + 6.1, 0.3], [zb + 6.6, 0.06], [zb + 6.6, 0]], 8, roofK, rot);
      st.bandstands++;
      }
      // the pond: water level with its lowest bank, a rim round it: the common's frog pond a
      // shallow paddling pool in a wide pale concrete rim, the garden's lagoon a narrow granite edge
      let zLag = null;
      if (L.pond) {
        const ring = L.pond.poly, [cx, cy] = L.pond.c, k = ring.length, [water, rimK, rimH, rimW] = POND[L.pond.kind] || POND.lagoon;
        const zw = Math.min(...ring.map((p) => meshGroundAt(p[0], p[1]))) + 0.06, top = zw + rimH;
        zLag = zw;
        const below = w3(cx, cy, zw - 5);
        for (let i = 0; i < k; i++) geo.outTri(w3(cx, cy, zw), w3(ring[i][0], ring[i][1], zw), w3(ring[(i + 1) % k][0], ring[(i + 1) % k][1], zw), water, below);
        // (out from the bank square to it, so a long lagoon's rim keeps its width)
        const out = (i, d) => {
          const p = ring[i], a = ring[(i + k - 1) % k], b = ring[(i + 1) % k], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
          return [p[0] + (ty / l) * d, p[1] - (tx / l) * d];
        };
        for (let i = 0; i < k; i++) {
          const j = (i + 1) % k, a = ring[i], b = ring[j], ao = out(i, rimW), bo = out(j, rimW);
          const q = (p0, p1, z0, z1) => { const A = w3(p0[0], p0[1], z0), B = w3(p1[0], p1[1], z0), C = w3(p1[0], p1[1], z1), Dd = w3(p0[0], p0[1], z1); geo.quad(A, B, C, Dd, rimK); geo.quad(A, Dd, C, B, rimK); };
          q(a, b, zw - 0.1, top); // the inner face
          q(ao, bo, Math.min(meshGroundAt(ao[0], ao[1]), zw) - 0.2, top); // the outer face
          const A = w3(a[0], a[1], top), B = w3(b[0], b[1], top), C = w3(bo[0], bo[1], top), Dd = w3(ao[0], ao[1], top);
          geo.quad(A, B, C, Dd, shadeRgb(rimK, 1.06));
          geo.quad(A, Dd, C, B, shadeRgb(rimK, 1.06));
        }
        st.ponds++;
        if (L.pond.kind === 'frog') st.frogPonds++;
        if (L.pond.kind === 'lagoon') st.lagoons++;
      }
      // the garden's footbridge over the lagoon's waist: a deck rising in a shallow arch from bank
      // to bank on two granite piers, granite abutments, iron railings both sides
      if (L.bridge) {
        const [ax, ay] = L.bridge.a, [bx2, by2] = L.bridge.b, len = Math.hypot(bx2 - ax, by2 - ay) || 1, ux = (bx2 - ax) / len, uy = (by2 - ay) / len, nx = -uy, ny = ux;
        const hw = L.bridge.w / 2, zA = meshGroundAt(ax, ay), zB = meshGroundAt(bx2, by2), zw = zLag != null ? zLag : Math.min(zA, zB);
        const rise = Math.min(1.4, len * 0.08), N = 10, iron = col(0x2b2f2c), deck = col(0xb9b3a4);
        const M3 = (q) => [q[0], -q[2], q[1]]; // (a three position back to map x, y, height)
        const P3 = (t, o, dz) => { const zt = zA + (zB - zA) * t + rise * Math.sin(Math.PI * t) + 0.25; return w3(ax + ux * len * t + nx * o, ay + uy * len * t + ny * o, zt + dz); };
        for (let i = 0; i < N; i++) {
          const t0 = i / N, t1 = (i + 1) / N;
          geo.quad(P3(t0, -hw, 0), P3(t1, -hw, 0), P3(t1, hw, 0), P3(t0, hw, 0), deck); // the deck
          geo.quad(P3(t0, hw, -0.45), P3(t1, hw, -0.45), P3(t1, -hw, -0.45), P3(t0, -hw, -0.45), shadeRgb(granite, 0.85)); // its underside
          for (const s of [-1, 1]) {
            const o = s * hw;
            geo.quad(P3(t0, o, -0.45), P3(t1, o, -0.45), P3(t1, o, 0), P3(t0, o, 0), granite); // the fascia
            geo.quad(P3(t0, o, 0), P3(t1, o, 0), P3(t1, o, -0.45), P3(t0, o, -0.45), granite);
            beam(geo, M3(P3(t0, o * 0.97, 1.05)), M3(P3(t1, o * 0.97, 1.05)), 0.09, 0.09, iron); // the handrail
            beam(geo, M3(P3(t0, o * 0.97, 0.2)), M3(P3(t1, o * 0.97, 0.2)), 0.06, 0.06, iron); // and the bottom rail
            beam(geo, M3(P3(t0, o * 0.97, 0)), M3(P3(t0, o * 0.97, 1.1)), 0.1, 0.1, iron); // a post
            if (i === N - 1) beam(geo, M3(P3(1, o * 0.97, 0)), M3(P3(1, o * 0.97, 1.1)), 0.1, 0.1, iron);
            if (!lowDetail) for (let k2 = 1; k2 < 4; k2++) {
              const tt = t0 + ((t1 - t0) * k2) / 4;
              beam(geo, M3(P3(tt, o * 0.97, 0)), M3(P3(tt, o * 0.97, 1.05)), 0.035, 0.035, iron); // balusters
            }
          }
        }
        for (const t of [0.33, 0.67]) {
          // a pier: from the lagoon's bed up under the deck
          const zt = P3(t, 0, -0.45)[1], px = ax + ux * len * t, py = ay + uy * len * t;
          geo.box(px, (zw - 0.8 + zt) / 2, -py, 0.55, (zt - zw + 0.8) / 2, hw + 0.25, Math.atan2(-uy, ux), granite);
        }
        for (const [t, z0] of [[0, zA], [1, zB]]) {
          const px = ax + ux * len * t, py = ay + uy * len * t;
          geo.box(px, z0 + 0.1, -py, 0.9, 0.5, hw + 0.4, Math.atan2(-uy, ux), granite); // the abutments
        }
        st.bridges++;
      }
      // flower beds: an edged mound of soil, close-planted with clumps of colour
      for (const bd of L.beds || []) {
        const ring = bd.poly, k = ring.length, [cx, cy] = bd.c, zg = meshGroundAt(cx, cy), top = zg + 0.18;
        const soil = col(0x5a4232), below = w3(cx, cy, zg - 1);
        for (let i = 0; i < k; i++) {
          const a = ring[i], b = ring[(i + 1) % k];
          geo.outTri(w3(cx, cy, top + 0.08), w3(a[0], a[1], top), w3(b[0], b[1], top), soil, below);
          geo.quad(w3(a[0], a[1], zg - 0.1), w3(b[0], b[1], zg - 0.1), w3(b[0], b[1], top), w3(a[0], a[1], top), col(0xd6d2c6)); // its edging
        }
        if (!lowDetail) {
          const rng = U.mulberry32(B.hash('bed|' + bd.c.join(','))), k0 = FLOWERS[Math.floor(rng() * FLOWERS.length)], k1 = FLOWERS[Math.floor(rng() * FLOWERS.length)];
          const n = Math.round(bd.rx * bd.ry * 2.2), cr = Math.cos(bd.rot), sr = Math.sin(bd.rot);
          for (let i = 0; i < n; i++) {
            const t = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.82, lx = Math.cos(t) * bd.rx * rr, ly = Math.sin(t) * bd.ry * rr;
            const x = cx + lx * cr - ly * sr, y = cy + lx * sr + ly * cr, inner = rr < 0.5;
            geo.box(x, top + 0.2, -y, 0.22, 0.16, 0.22, rng() * 3, inner ? k0 : k1);
          }
        }
        st.beds++;
      }
      if (L.kind === 'cemetery') cemeteryPieces(geo, L, st);
      if (L.kind === 'tombs') okinawaTombs(geo, L, st);
      // the statue: a rider on a horse in bronze on a granite plinth, facing down the path
      if (L.statue) {
        const [sx, sy] = L.statue.c, [dx, dy] = L.statue.dir, nx = -dy, ny = dx, ang = Math.atan2(-dy, dx), zs = meshGroundAt(sx, sy);
        const at = (u, v) => [sx + dx * u + nx * v, sy + dy * u + ny * v];
        const box = (u, v, z, hu, hz, hv, k) => { const c = at(u, v); geo.box(c[0], z, -c[1], hu, hz, hv, ang, k); };
        box(0, 0, zs + 0.15, 2.9, 0.3, 1.6, granite); // the step
        box(0, 0, zs + 1.4, 2.5, 1.0, 1.25, granite); // the die
        box(0, 0, zs + 2.5, 2.65, 0.12, 1.38, shadeRgb(granite, 1.08)); // its cap
        const zp = zs + 2.62;
        for (const [u, v] of [[0.85, 0.28], [0.85, -0.28], [-0.8, 0.28], [-0.8, -0.28]]) box(u, v, zp + 0.55, 0.09, 0.55, 0.09, bronze); // the legs
        box(0, 0, zp + 1.42, 1.05, 0.4, 0.36, bronze); // the body
        const n0 = at(0.95, 0), n1 = at(1.45, 0);
        beam(geo, [n0[0], n0[1], zp + 1.6], [n1[0], n1[1], zp + 2.35], 0.32, 0.36, bronze); // the neck
        box(1.62, 0, zp + 2.3, 0.32, 0.16, 0.13, bronze); // the head
        const t0 = at(-1.0, 0), t1 = at(-1.35, 0);
        beam(geo, [t0[0], t0[1], zp + 1.6], [t1[0], t1[1], zp + 0.9], 0.12, 0.12, bronze); // the tail
        box(-0.1, 0, zp + 2.2, 0.2, 0.42, 0.26, bronze); // the rider
        box(-0.08, 0, zp + 2.78, 0.12, 0.14, 0.11, bronze);
        for (const v of [0.3, -0.3]) box(-0.05, v, zp + 1.6, 0.12, 0.35, 0.07, bronze); // the rider's legs down the flanks
        st.statues++;
      }
    }
  }
  // Okinawan family tombs (parks.js 'tombs'): the forecourt levelled at the door's ground and paved,
  // low stone walls round it with a gap in the front, the tomb's front wall with an arched stone
  // door slab, and behind it either a turtleback (a low body under a curved shell) or a gabled
  // vault house; all in weathered grey-white stone, an incense stone before the door.
  function okinawaTombs(geo, L, st) {
    for (const k of ['okTombs', 'turtle', 'gable', 'forecourts']) st[k] = st[k] || 0; // (summed over the parks)
    const STONE = [0xd2cdc2, 0xc4bfb3, 0xb5b0a4, 0xcbc4b4].map(col), door = col(0x8a8478), pave = col(0xd6cfbc), dark = col(0x6e6a62);
    const dsided = (a, b, c, d, k) => { geo.quad(a, b, c, d, k); geo.quad(a, d, c, b, k); };
    for (const t of L.okTombs) {
      const rng = U.mulberry32(t.seed), [cx, cy] = t.c, [fx, fy] = t.face, tx = -fy, ty = fx, ang = Math.atan2(-ty, tx);
      const at = (u, v) => [cx + tx * u + fx * v, cy + ty * u + fy * v];
      const box = (u, v, z0, z1, hu, hv, k) => { const p = at(u, v); geo.box(p[0], (z0 + z1) / 2, -p[1], hu, (z1 - z0) / 2, hv, ang, k); };
      const stone = STONE[Math.floor(rng() * STONE.length)], hw = t.w / 2, d = t.d, fc = t.fc;
      const gs = t.foot.map((q) => meshGroundAt(q[0], q[1])), zLow = Math.min(...gs) - 0.3;
      const zF = meshGroundAt(...at(0, fc * 0.5)); // (the forecourt's level)
      // the forecourt: a paved platform, walls 1 m over it round three sides, a gap in the front
      box(0, fc / 2, zLow, zF + 0.06, hw + 0.3, fc / 2, pave);
      const wh = zF + 0.95 + rng() * 0.25, gap = 0.8;
      for (const s of [-1, 1]) {
        box(s * hw, fc / 2, zLow, wh, 0.25, fc / 2, stone); // the side walls
        box(s * (hw + gap) / 2, fc - 0.25, zLow, wh, (hw - gap) / 2, 0.25, stone); // the front wall each side of the gap
        if (!lowDetail) box(s * hw, fc / 2, wh, wh + 0.06, 0.3, fc / 2 + 0.04, shadeRgb(stone, 1.06)); // copings
      }
      st.forecourts++;
      // the front wall of the tomb, across the whole width, and the arched door slab in its middle
      const zT = zF + t.h * (t.kind === 'turtle' ? 0.72 : 0.85);
      box(0, -0.25, zLow, zT, hw + 0.3, 0.3, stone);
      if (t.kind === 'turtle') box(0, -0.25, zT, zT + 0.35, hw * 0.45, 0.3, stone); // (the brow over the door, the shell's front)
      box(0, 0.07, zF + 0.06, zF + 1.0, 0.5, 0.04, door);
      box(0, 0.07, zF + 1.0, zF + 1.18, 0.38, 0.04, door); // (the arch, stepped)
      box(0, 0.07, zF + 1.18, zF + 1.28, 0.22, 0.04, door);
      box(0, 1.1, zF + 0.06, zF + 0.36, 0.3, 0.2, dark); // the incense stone
      // the body behind
      const zB = Math.max(zF + 0.9, ...[at(-hw, -d), at(hw, -d)].map((q) => meshGroundAt(q[0], q[1]) + 0.4));
      if (t.kind === 'turtle') {
        const a = hw - 0.4, b = (d - 0.6) / 2, vc = -0.55 - b, hs = Math.max(0.9, zF + t.h - zB);
        box(0, vc, zLow, zB, a + 0.2, b + 0.2, stone); // the base round the shell
        // the shell: a half ellipsoid over the vault, rings out from the crown
        const NR = lowDetail ? 4 : 7, NT = lowDetail ? 12 : 22, pt = (r, k) => {
          const th = (k / NT) * Math.PI * 2, p = at(Math.cos(th) * a * r, vc + Math.sin(th) * b * r);
          return w3(p[0], p[1], zB + hs * Math.sqrt(Math.max(0, 1 - r * r)));
        };
        for (let i = 0; i < NR; i++) for (let k = 0; k < NT; k++) {
          const r0 = i / NR, r1 = (i + 1) / NR, sh = shadeRgb(stone, 1.04 - 0.08 * r1);
          dsided(pt(r0, k), pt(r1, k), pt(r1, k + 1), pt(r0, k + 1), sh);
        }
        st.turtle++;
      } else {
        // a gabled vault house: walls to the eaves, the ridge running back from the front
        const zE = zF + t.h * 0.85, zR = zF + t.h + 0.6, v0 = -0.55, v1 = -d;
        box(0, (v0 + v1) / 2, zLow, zE, hw - 0.2, (v0 - v1) / 2, stone);
        const P = (u, v, z) => { const p = at(u, v); return w3(p[0], p[1], z); };
        const e = hw;
        dsided(P(-e, v0 + 0.25, zE), P(0, v0 + 0.25, zR), P(0, v1 - 0.15, zR), P(-e, v1 - 0.15, zE), shadeRgb(stone, 0.95));
        dsided(P(e, v0 + 0.25, zE), P(e, v1 - 0.15, zE), P(0, v1 - 0.15, zR), P(0, v0 + 0.25, zR), shadeRgb(stone, 0.95));
        for (const v of [v0 + 0.25, v1 - 0.15]) { geo.tri(P(-e, v, zE), P(e, v, zE), P(0, v, zR), stone); geo.tri(P(e, v, zE), P(-e, v, zE), P(0, v, zR), stone); }
        st.gable++;
      }
      st.okTombs++;
    }
  }

  // A New Orleans cemetery (parks.js cemetery layout): the tombs, the gate, and the tablets of the
  // wall vaults on the inner face of the walls (the walls themselves are fences, style 'oven-wall').
  function cemeteryPieces(geo, L, st) {
    Object.assign(st, { tombs: 0, society: 0, coping: 0, tablets: 0, gates: 0 });
    const marble = col(0xf3f1ea), iron = col(0x22252a), earth = col(0x5c5040), turf = col(0x5f7a48);
    const WASH = [0xeeebe3, 0xe4e0d6, 0xd6d1c6, 0xc8c3b8, 0xb9b4a9].map(col);
    const dsided = (a, b, c, d, k) => { geo.quad(a, b, c, d, k); geo.quad(a, d, c, b, k); };
    for (const t of L.tombs) {
      const rng = U.mulberry32(t.seed), [cx, cy] = t.c, [fx, fy] = t.face, tx = -fy, ty = fx, ang = Math.atan2(-ty, tx), zg = meshGroundAt(cx, cy) - 0.02;
      const at = (u, v) => [cx + tx * u + fx * v, cy + ty * u + fy * v]; // u along the row, v out of the front
      const box = (u, v, z, hu, hz, hv, k) => { const p = at(u, v); geo.box(p[0], z, -p[1], hu, hz, hv, ang, k); };
      const hw = t.w / 2, hd = t.d / 2, wash = WASH[Math.floor(rng() * WASH.length)];
      if (t.kind === 'coping') {
        // a coping grave: a low plastered kerb, earth and grass inside
        for (const s of [-1, 1]) {
          box(s * (hw - 0.07), 0, zg + t.h / 2, 0.07, t.h / 2 + 0.05, hd, wash);
          box(0, s * (hd - 0.07), zg + t.h / 2, hw - 0.14, t.h / 2 + 0.05, 0.07, wash);
        }
        box(0, 0, zg + t.h - 0.1, hw - 0.14, 0.04, hd - 0.14, rng() < 0.5 ? turf : earth);
        if (!lowDetail) box(0, hd - 0.4, zg + t.h + 0.35, 0.3, 0.35, 0.05, marble); // a headstone tablet at its head
        st.coping++;
        continue;
      }
      const soc = t.kind === 'society', zE = zg + t.h - (soc ? 1.1 : 0.55), zR = zg + t.h;
      box(0, 0, zg + 0.15, hw + 0.12, 0.17, hd + 0.12, shadeRgb(wash, 0.78)); // the plinth, darker with damp
      box(0, 0, (zg + 0.3 + zE) / 2, hw, (zE - zg - 0.3) / 2, hd, wash); // the body
      box(0, 0, zE + 0.07, hw + 0.1, 0.08, hd + 0.1, shadeRgb(wash, 1.04)); // the cornice
      // a gable roof, its pediment to the front: the ridge runs front to back
      const z1 = zE + 0.15, pts = (v) => [at(-hw - 0.05, v), at(0, v), at(hw + 0.05, v)];
      const F = pts(hd + 0.08), Bk = pts(-hd - 0.08);
      const P = (p, z) => w3(p[0], p[1], z);
      dsided(P(F[0], z1), P(F[1], zR), P(Bk[1], zR), P(Bk[0], z1), wash);
      dsided(P(F[2], z1), P(Bk[2], z1), P(Bk[1], zR), P(F[1], zR), wash);
      geo.tri(P(F[0], z1), P(F[2], z1), P(F[1], zR), shadeRgb(wash, 1.03));
      geo.tri(P(F[2], z1), P(F[0], z1), P(F[1], zR), shadeRgb(wash, 1.03));
      geo.tri(P(Bk[0], z1), P(Bk[1], zR), P(Bk[2], z1), wash);
      geo.tri(P(Bk[2], z1), P(Bk[1], zR), P(Bk[0], z1), wash);
      if (soc) {
        // a society tomb: rows of vaults across its front and back, a figure on top
        const cols = Math.max(2, Math.floor((t.w - 0.6) / 0.95)), rows = 3;
        for (const s of [1, -1]) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const u = -hw + 0.3 + ((t.w - 0.6) * (i + 0.5)) / cols, z = zg + 0.55 + j * ((zE - zg - 0.75) / rows);
          box(u, s * (hd + 0.02), z + 0.3, 0.38, 0.3, 0.025, (i + j) % 3 ? marble : shadeRgb(marble, 0.86));
        }
        box(0, 0, zR + 0.6, 0.35, 0.6, 0.35, shadeRgb(wash, 0.95)); // the figure's pedestal
        box(0, 0, zR + 1.6, 0.22, 0.45, 0.16, marble); // the figure
        box(0, 0, zR + 2.15, 0.12, 0.12, 0.12, marble);
        st.society++;
      } else {
        // a family tomb: a marble tablet on the front, a cross or an urn at the peak
        box(0, hd + 0.025, (zg + 0.5 + zE) / 2, Math.min(hw * 0.55, 0.7), (zE - zg - 0.75) / 2, 0.025, marble);
        if (!lowDetail) {
          const r = rng(), top = at(0, hd - 0.05);
          if (r < 0.5) {
            box(0, hd - 0.05, zR + 0.45, 0.05, 0.45, 0.05, marble); // a cross
            box(0, hd - 0.05, zR + 0.62, 0.22, 0.05, 0.05, marble);
          } else if (r < 0.8) {
            cyl(geo, top[0], top[1], zR - 0.05, zR + 0.12, 0.12, 8, marble); // an urn
            cyl(geo, top[0], top[1], zR + 0.12, zR + 0.45, 0.18, 8, marble);
          }
          if (rng() < 0.15) {
            // an iron fence round the front of it
            const o = 0.55;
            for (const [u0, v0, u1, v1] of [[-hw - o, hd + o, hw + o, hd + o], [-hw - o, -hd, -hw - o, hd + o], [hw + o, -hd, hw + o, hd + o]]) {
              const p0 = at(u0, v0), p1 = at(u1, v1);
              beam(geo, [p0[0], p0[1], zg + 0.9], [p1[0], p1[1], zg + 0.9], 0.04, 0.04, iron);
              beam(geo, [p0[0], p0[1], zg + 0.15], [p1[0], p1[1], zg + 0.15], 0.04, 0.04, iron);
              const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.round(l / 0.25);
              for (let i = 0; i <= n; i++) {
                const q = [p0[0] + ((p1[0] - p0[0]) * i) / n, p0[1] + ((p1[1] - p0[1]) * i) / n];
                beam(geo, [q[0], q[1], zg], [q[0], q[1], zg + 1.0], 0.025, 0.025, iron);
              }
            }
          }
        }
      }
      st.tombs++;
    }
    // the gate: two plastered piers with caps, the iron leaves swung open inwards
    if (L.gate) {
      const [gx, gy] = L.gate.c, [dx, dy] = L.gate.dir, tx = -dy, ty = dx, hw = L.gate.w / 2, ang = Math.atan2(-ty, tx), zg = meshGroundAt(gx, gy);
      const wash = col(0xe2ddd2);
      for (const s of [-1, 1]) {
        const px = gx + tx * s * (hw + 0.5), py = gy + ty * s * (hw + 0.5);
        geo.box(px, zg + 1.75, -py, 0.5, 1.85, 1.35, ang, wash);
        geo.box(px, zg + 3.7, -py, 0.6, 0.12, 1.45, ang, shadeRgb(wash, 0.9));
        cyl(geo, px, py, zg + 3.8, zg + 4.3, 0.25, 8, shadeRgb(wash, 1.05)); // an urn on the cap
        // a leaf, swung 70 degrees in
        const hx = gx + tx * s * hw, hy = gy + ty * s * hw, a = 1.22, lx = -tx * s * Math.cos(a) + dx * Math.sin(a), ly = -ty * s * Math.cos(a) + dy * Math.sin(a);
        const ex = hx + lx * hw, ey = hy + ly * hw;
        for (const z of [0.15, 1.2, 2.3]) beam(geo, [hx, hy, zg + z], [ex, ey, zg + z], 0.05, 0.05, iron);
        const n = lowDetail ? 4 : 14;
        for (let i = 0; i <= n; i++) {
          const q = [hx + (ex - hx) * (i / n), hy + (ey - hy) * (i / n)];
          beam(geo, [q[0], q[1], zg + 0.05], [q[0], q[1], zg + 2.45], 0.03, 0.03, iron);
        }
      }
      st.gates++;
    }
    // the wall vaults' tablets: three tiers along the inner face, sealed ones plastered over
    if (!lowDetail) {
      const ring = L.walls;
      for (const run of ring) {
        for (let i = 0; i + 1 < run.length; i++) {
          const p = run[i], q = run[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (l < 1.2) continue;
          const tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l;
          // the inner face: the side towards the tombs
          let nx = -ty, ny = tx;
          const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
          if (Math.hypot(mx + nx * 3 - L.c[0], my + ny * 3 - L.c[1]) > Math.hypot(mx - nx * 3 - L.c[0], my - ny * 3 - L.c[1])) (nx = -nx), (ny = -ny);
          const ang = Math.atan2(-ty, tx), n = Math.floor((l - 0.6) / 0.92), rng = U.mulberry32(Math.round(p[0] * 31 + p[1] * 17));
          for (let k = 0; k < n; k++) {
            const u = 0.3 + ((l - 0.6) * (k + 0.5)) / n, x = p[0] + tx * u + nx * 1.32, y = p[1] + ty * u + ny * 1.32, zg = meshGroundAt(x, y);
            for (let j = 0; j < 3; j++) {
              const r = rng();
              geo.box(x, zg + 0.62 + j * 0.86, -y, 0.38, 0.34, 0.025, ang, r < 0.6 ? marble : r < 0.85 ? shadeRgb(marble, 0.82) : col(0xc9c3b6));
              st.tablets++;
            }
          }
        }
      }
    }
  }
  // ---- painted surfaces: docks, gravel, paving, mud ----------------------------------------------

  // Each surface is cut along the triangles of the ground mesh, so it lies exactly on the drawn
  // ground. A dock is level instead, just above the water, with a rim and piles under it.
  function rebuildSurfaces() {
    dropKind('surface');
    V3.parkStats = { bandstands: 0, ponds: 0, statues: 0 }; // (parkPieces counts again, if anything is left to build)
    const Sf = MB.surfaces, Spt = MB.sports, fields = Spt ? D.list('sports') : [];
    const list = Sf ? [...D.list('surfaces'), ...(Spt ? Spt.surfaces() : []), ...(MB.golf ? MB.golf.surfaces() : []), ...(MB.furniture && MB.furniture.pierSurfaces ? MB.furniture.pierSurfaces() : []), ...(MB.furniture && MB.furniture.courtSurfaces ? MB.furniture.courtSurfaces() : []), ...(MB.parks ? MB.parks.surfaces() : [])] : [];
    if (!list.length && !fields.length) return; // pieces with no ground of their own still stand
    const tS = performance.now();
    const pos = [], colr = [], sp = [], solid = new Geo(), paint = new Geo(), white = col(0xe6e6e0);
    solid.inst = {};
    const has = Tn.exists(), m = has ? Tn.meta() : null, det = has && Tn.detail && Tn.detail();
    // (a detail map is cut on its 4 m lattice: that holds every base triangle's edges too)
    const cell = !has ? 0 : det ? Tn.FINE * FINE_STEP : m.sampleMeters * Tn.MESH_STEP;
    const cells = !has ? 0 : det ? Math.floor(((Tn.N - 1) * m.sampleMeters) / cell) : Math.floor((Tn.N - 1) / Tn.MESH_STEP);
    const waters = D.list('water');
    const grounds = fields.map((f) => Spt.build(f)).filter((b) => b.fills.length);
    const covered = (x, y) => grounds.some((b) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && b.fills.some((fl) => P.inShape(fl, x, y)));
    for (const s of list) {
      if (!s.polygon || s.polygon.length < 3) continue;
      const t = s._type || Sf.type(s), k = col(hex(t.color)), shape = { polygon: s.polygon, holes: s.holes || [] };
      const code = Sf.PATS.indexOf(t.pat) + 1, ang = Sf.angle(s), cs = Math.cos(ang), sn = Math.sin(ang);
      const box = G.bbox(s.polygon), ox = Math.floor(box[0]), oy = Math.floor(box[1]);
      let zOf, deck = null;
      if (t.raised) {
        deck = Sf.deckLevel(s, t);
        zOf = (x, y) => Math.max(deck, meshGroundAt(x, y) + 0.14);
      } else zOf = s._type ? (x, y) => meshGroundAt(x, y) + 0.095 : (x, y) => meshGroundAt(x, y) + 0.05;
      const put = (p) => {
        pos.push(p[0], zOf(p[0], p[1]), -p[1]);
        colr.push(k[0], k[1], k[2]);
        const dx = p[0] - ox, dy = p[1] - oy;
        sp.push(dx * cs + dy * sn, dy * cs - dx * sn, code);
      };
      const tri = (a, b, c) => {
        const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
        put(a);
        put(up ? b : c);
        put(up ? c : b);
      };
      const fill = (sh) => {
        const v2 = (r) => r.map((p) => new THREE.Vector2(p[0], p[1]));
        const outer = v2(sh.polygon), holes = (sh.holes || []).map(v2);
        const all = [].concat(sh.polygon, ...(sh.holes || []));
        for (const f of THREE.ShapeUtils.triangulateShape(outer, holes)) tri(all[f[0]], all[f[1]], all[f[2]]);
      };
      if (!has) fill(shape);
      else {
        // cells an outline passes through are clipped; the rest are simply in or out
        const edge = new Set();
        for (const ring of [shape.polygon, ...shape.holes]) {
          for (let i = 0; i < ring.length; i++) {
            const a = ring[i], b = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cell * 0.45)));
            for (let q = 0; q <= n; q++) {
              const x = (a[0] + ((b[0] - a[0]) * q) / n - m.originX) / cell, y = (a[1] + ((b[1] - a[1]) * q) / n - m.originY) / cell;
              const i0 = Math.floor(x - 0.01), i1 = Math.floor(x + 0.01), j0 = Math.floor(y - 0.01), j1 = Math.floor(y + 0.01);
              for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) edge.add(ii + ',' + jj);
            }
          }
        }
        const i0 = Math.floor((box[0] - m.originX) / cell), i1 = Math.floor((box[2] - m.originX) / cell);
        const j0 = Math.floor((box[1] - m.originY) / cell), j1 = Math.floor((box[3] - m.originY) / cell);
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const x0 = m.originX + i * cell, y0 = m.originY + j * cell, x1 = x0 + cell, y1 = y0 + cell;
            const a = [x0, y0], b = [x1, y0], d = [x0, y1], e = [x1, y1];
            if (!edge.has(i + ',' + j)) {
              if (!P.inShape(shape, x0 + cell / 2, y0 + cell / 2)) continue;
              tri(a, b, e);
              tri(a, e, d);
              continue;
            }
            const off = i < 0 || j < 0 || i >= cells || j >= cells; // beyond the terrain the ground is level
            for (const part of off ? [[a, b, e, d]] : [[a, b, e], [a, e, d]]) for (const sh of P.intersect([shape], [{ polygon: part, holes: [] }], 0.0004)) fill(sh);
          }
        }
      }
      if (t.parking) {
        // stall lines: thin strips laid just over the paving, bent once to follow the ground
        const Z = (x, y) => meshGroundAt(x, y) + 0.075;
        for (const l of Sf.parking(s).lines) {
          const dx = l[2] - l[0], dy = l[3] - l[1], len = Math.hypot(dx, dy) || 1, nx = (-dy / len) * 0.06, ny = (dx / len) * 0.06;
          for (let h = 0; h < 2; h++) {
            const ax = l[0] + (dx * h) / 2, ay = l[1] + (dy * h) / 2, bx = l[0] + (dx * (h + 1)) / 2, by = l[1] + (dy * (h + 1)) / 2;
            if (covered((ax + bx) / 2, (ay + by) / 2)) continue; // a court or play area laid over the lot hides its lines
            paint.quad(w3(ax - nx, ay - ny, Z(ax, ay)), w3(bx - nx, by - ny, Z(bx, by)), w3(bx + nx, by + ny, Z(bx, by)), w3(ax + nx, ay + ny, Z(ax, ay)), white);
          }
        }
      }
      if (t.pat === 'flowers') {
        // a flower bed stands up: leafy mounds with blooms on them and a few taller stems,
        // the colours running in drifts
        const area = Math.abs(P.area ? P.area(s.polygon) : (box[2] - box[0]) * (box[3] - box[1]));
        const gap = Math.max(0.5, Math.sqrt(area / 5000)), sea = has ? Tn.seaLevel() : -1e9;
        const LEAF = [0x3f7a35, 0x4c8a3c, 0x356b30, 0x5a9444, 0x46803a].map((c) => col(c));
        const BLOOM = [0xd63a6c, 0xedbd1f, 0xe8e6d6, 0x8250c4, 0xe2552c, 0xe58fb4].map((c) => col(c));
        const h2 = (a, b, c) => { let n = (Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
        const cone = (x, y, z0, r, h, n, turn, k, k2) => {
          const ring = (rr, z) => { const o = []; for (let q = 0; q < n; q++) { const a = turn + (q * 2 * Math.PI) / n; o.push(w3(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z)); } return o; };
          const lo = ring(r, z0), mid = ring(r * 0.62, z0 + h * 0.7), top = w3(x, y, z0 + h);
          for (let q = 0; q < n; q++) {
            const q1 = (q + 1) % n;
            solid.quad(lo[q], mid[q], mid[q1], lo[q1], q % 2 ? k : k2);
            solid.tri(mid[q], top, mid[q1], q % 2 ? k2 : k);
          }
        };
        const i0 = Math.floor(box[0] / gap), i1 = Math.ceil(box[2] / gap), j0 = Math.floor(box[1] / gap), j1 = Math.ceil(box[3] / gap);
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const x = (i + 0.15 + h2(i, j, 1) * 0.7) * gap, y = (j + 0.15 + h2(i, j, 2) * 0.7) * gap;
            const r = (0.2 + h2(i, j, 3) * 0.14) * Math.min(1.6, gap / 0.5);
            if (!P.inShape(shape, x, y) || !P.inShape(shape, x + r, y) || !P.inShape(shape, x - r, y) || !P.inShape(shape, x, y + r) || !P.inShape(shape, x, y - r)) continue;
            const g = meshGroundAt(x, y);
            if (g < sea + 0.05) continue;
            const hgt = (0.22 + h2(i, j, 4) * 0.3) * (r / 0.27), lf = Math.floor(h2(i, j, 5) * LEAF.length), turn = h2(i, j, 6) * 6.28;
            cone(x, y, g + 0.03, r, hgt, 5, turn, LEAF[lf], shadeRgb(LEAF[lf], 0.82));
            // drifts: most plants in a patch share a colour
            const di = Math.floor(x / 1.7), dj = Math.floor(y / 1.7);
            const bc = h2(i, j, 7) < 0.72 ? Math.floor(h2(di, dj, 8) * BLOOM.length) : Math.floor(h2(i, j, 9) * BLOOM.length);
            const bk = BLOOM[bc], bk2 = shadeRgb(bk, 0.8);
            if (h2(i, j, 10) < 0.22) {
              // a taller stem with a bigger head
              const top = g + hgt + 0.2 + h2(i, j, 11) * 0.3;
              solid.box(x, (g + hgt * 0.5 + top) / 2, -y, 0.012, (top - g - hgt * 0.5) / 2, 0.012, turn, shadeRgb(LEAF[lf], 0.7));
              cone(x, y, top - 0.02, 0.1 * (r / 0.27), 0.11, 4, turn, bk, bk2);
            }
            const nb = 2 + Math.floor(h2(i, j, 12) * 3);
            for (let b = 0; b < nb; b++) {
              const a = turn + b * 2.4 + h2(i, j, 13 + b) * 0.8, d = r * (0.18 + 0.42 * h2(i, j, 17 + b));
              const z = g + 0.03 + hgt * (1 - (d / r) * 0.78) - 0.02;
              cone(x + Math.cos(a) * d, y + Math.sin(a) * d, z, 0.075 * (r / 0.27), 0.075, 4, a, bk, bk2);
            }
          }
        }
      }
      if (deck == null) continue;
      // a dock's rim, and piles down to the bed wherever the deck stands clear of the ground;
      // a quay has a solid wall under a paler coping instead, and mooring posts along the water
      const rim = shadeRgb(k, 0.62), pile = shadeRgb(k, 0.5), coping = shadeRgb(k, 1.08), wallK = shadeRgb(k, 0.66), iron = col(0x2a2c30);
      const rings = [shape.polygon, ...shape.holes];
      rings.forEach((ring, ri) => {
        let run = 0, next = 0;
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len < 0.01) continue;
          const n = Math.max(1, Math.ceil(len / 2.5));
          for (let q = 0; q < n; q++) {
            const p0 = [a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n], p1 = [a[0] + ((b[0] - a[0]) * (q + 1)) / n, a[1] + ((b[1] - a[1]) * (q + 1)) / n];
            const t0 = zOf(p0[0], p0[1]), t1 = zOf(p1[0], p1[1]), g0 = meshGroundAt(p0[0], p0[1]), g1 = meshGroundAt(p1[0], p1[1]);
            if (t0 - g0 < 0.16 && t1 - g1 < 0.16) continue;
            if (t.wall) {
              const c0 = Math.max(g0, t0 - 0.3), c1 = Math.max(g1, t1 - 0.3);
              solid.quad(w3(p0[0], p0[1], t0), w3(p1[0], p1[1], t1), w3(p1[0], p1[1], c1), w3(p0[0], p0[1], c0), coping);
              solid.quad(w3(p0[0], p0[1], c0), w3(p1[0], p1[1], c1), w3(p1[0], p1[1], Math.min(c1, g1 - 0.4)), w3(p0[0], p0[1], Math.min(c0, g0 - 0.4)), wallK);
              continue;
            }
            solid.quad(w3(p0[0], p0[1], t0), w3(p1[0], p1[1], t1), w3(p1[0], p1[1], Math.max(g1, t1 - 0.24)), w3(p0[0], p0[1], Math.max(g0, t0 - 0.24)), rim);
          }
          if (ri) continue;
          const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, eang = Math.atan2(uy, ux);
          while (next <= run + len) {
            const dd = next - run, x = a[0] + ux * dd - uy * 0.16, y = a[1] + uy * dd + ux * 0.16; // just inside the rim (outlines run anticlockwise)
            const g = meshGroundAt(x, y), top = deck + 0.32;
            if (t.wall) {
              // a mooring post set back from the edge, only along the water
              const bx = a[0] + ux * dd - uy * 0.55, by = a[1] + uy * dd + ux * 0.55;
              if (deck - g > 0.7 && P.inShape(shape, bx, by)) {
                solid.box(bx, deck + 0.2, -by, 0.1, 0.2, 0.1, -eang, iron);
                solid.box(bx, deck + 0.43, -by, 0.15, 0.04, 0.15, -eang, iron);
              }
              next += 8;
              continue;
            }
            if (deck - g > 0.3) solid.box(x, (top + g - 0.4) / 2, -y, 0.11, (top - g + 0.4) / 2, 0.11, -eang, pile);
            next += 2.8;
          }
          run += len;
        }
      });
    }
    // sports fields: their lines painted over the turf, and whatever stands on them
    // A placed piece stands on the top of whatever is under it: a dock or quay deck, a roadway or
    // sidewalk, a court or a painted surface (its own bark-mulch pad too), else the bare ground.
    let roadBoxes = null;
    const standOn = (x, y) => {
      const g = meshGroundAt(x, y);
      let z = g + 0.05;
      if (covered(x, y) || list.some((s) => s.polygon && s.polygon.length > 2 && P.inShape({ polygon: s.polygon, holes: s.holes || [] }, x, y))) z = g + 0.105;
      const dk = Sf && Sf.deckAt ? Sf.deckAt(x, y) : null;
      if (dk != null) z = Math.max(z, dk);
      if (!roadBoxes) roadBoxes = standRoads();
      return onRoadTop(roadBoxes, x, y, z, 0.07, 0.17);
    };
    // golf greens: a flagstick in the cup, its flag on the pin (golf.js)
    if (MB.golf) {
      const pinK = col(0xf2f2ee), flagK = col(0xd23a2e), cupK = col(0x1b1d1a);
      for (const a of D.list(MB.golf.PATH)) {
        if (a.kind !== 'green' || !a.polygon || a.polygon.length < 3) continue;
        const p = MB.golf.pin(a);
        if (!p) continue;
        const g = standOn(p[0], p[1]), ang = ((a.id.charCodeAt(a.id.length - 1) % 8) * Math.PI) / 4;
        solid.box(p[0], g + 0.004, -p[1], 0.054, 0.004, 0.054, 0, cupK); // the cup
        solid.box(p[0], g + 1.1, -p[1], 0.012, 1.1, 0.012, 0, pinK); // the pin, 2.2 m
        const fx = p[0] + Math.cos(ang) * 0.26, fy = p[1] + Math.sin(ang) * 0.26;
        solid.box(fx, g + 2.02, -fy, 0.25, 0.17, 0.006, Math.atan2(Math.sin(ang), Math.cos(ang)), flagK); // the flag
      }
    }
    for (const f of fields) {
      const b = Spt.build(f), Z = (x, y) => meshGroundAt(x, y) + 0.125;
      for (const l of b.prop ? [] : b.lines) { // a play piece's lines are only its plan for the map
        const pts = l.closed ? [...l.pts, l.pts[0]] : l.pts, kc = col(hex(l.color)), hw = Math.max(0.05, l.w / 2);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], c = pts[i + 1], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (len < 0.01) continue;
          const nx = (-(c[1] - a[1]) / len) * hw, ny = ((c[0] - a[0]) / len) * hw, n = Math.max(1, Math.ceil(len / 3));
          for (let q = 0; q < n; q++) {
            const ax = a[0] + ((c[0] - a[0]) * q) / n, ay = a[1] + ((c[1] - a[1]) * q) / n, bx = a[0] + ((c[0] - a[0]) * (q + 1)) / n, by = a[1] + ((c[1] - a[1]) * (q + 1)) / n;
            paint.quad(w3(ax - nx, ay - ny, Z(ax, ay)), w3(bx - nx, by - ny, Z(bx, by)), w3(bx + nx, by + ny, Z(bx, by)), w3(ax + nx, ay + ny, Z(ax, ay)), kc);
          }
        }
      }
      const gMid = b.prop ? standOn(f.x, f.y) : 0;
      for (const s of b.solids) {
        if (s.bar) {
          // a beam between two points: hw across (level), ht through its thickness
          const A = [s.x, s.y, gMid + s.z0], B2 = [s.x1, s.y1, gMid + s.z1], dx = B2[0] - A[0], dy = B2[1] - A[1], dz = B2[2] - A[2], len = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dy);
          const ul = s.ux != null ? Math.hypot(s.ux, s.uy) : 0;
          const u = ul > 1e-9 ? [s.ux / ul, s.uy / ul, 0] : flat > 1e-4 ? [-dy / flat, dx / flat, 0] : [Math.cos(s.ang + Math.PI / 2), Math.sin(s.ang + Math.PI / 2), 0];
          const d = [dx / len, dy / len, dz / len], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
          const kc = col(hex(s.color)), c = (P0, su, sv) => w3(P0[0] + u[0] * s.hw * su + v[0] * s.ht * sv, P0[1] + u[1] * s.hw * su + v[1] * s.ht * sv, P0[2] + u[2] * s.hw * su + v[2] * s.ht * sv);
          const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          for (let i = 0; i < 4; i++) {
            const m = q[i], n = q[(i + 1) % 4];
            solid.quad(c(A, m[0], m[1]), c(A, n[0], n[1]), c(B2, n[0], n[1]), c(B2, m[0], m[1]), kc);
          }
          solid.quad(c(A, -1, -1), c(A, -1, 1), c(A, 1, 1), c(A, 1, -1), kc);
          solid.quad(c(B2, -1, -1), c(B2, 1, -1), c(B2, 1, 1), c(B2, -1, 1), kc);
          continue;
        }
        const g0 = b.prop ? gMid : meshGroundAt(s.x, s.y);
        solid.box(s.x, g0 + (s.z0 + s.z1) / 2, -s.y, s.hx, (s.z1 - s.z0) / 2, s.hy, -s.ang, col(hex(s.color)));
      }
    }
    parkPieces(solid);
    // the parks' fieldhouses (parks.js fieldhouse), built as buildings with their windows, like an
    // aerial line's terminals
    parkWins = [];
    if (MB.parks) {
      const tg = new Geo(true, true);
      for (const { L } of MB.parks.all()) {
        const b = L.building;
        if (!b || !b.resolved) continue;
        let low = Infinity;
        for (const q of b.resolved.footprint) low = Math.min(low, meshGroundAt(q[0], q[1]));
        addBuilding(tg, parkWins, b, Number.isFinite(low) ? low : 0);
        V3.parkStats.fieldhouses = (V3.parkStats.fieldhouses || 0) + 1;
      }
      if (tg.count) {
        const m = new THREE.Mesh(tg.build(), mats.building);
        m.castShadow = m.receiveShadow = true;
        m.userData.kind = 'surface';
        groups.furniture.add(m);
        const inst = windowMesh(parkWins, mats.window);
        inst.frustumCulled = false;
        inst.userData.kind = 'surface';
        groups.furniture.add(inst);
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      g.setAttribute('sp', new THREE.Float32BufferAttribute(sp, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      for (const mesh of tileMeshes(g, mats.surface, { flat: true, kind: 'surface' })) groups.furniture.add(mesh);
    }
    if (paint.count) for (const mesh of tileMeshes(paint.build(), mats.surfaceLine, { flat: true, kind: 'surface' })) groups.furniture.add(mesh);
    for (const im of placedMeshes(solid.inst, mats.flat)) {
      im.userData.kind = 'surface';
      groups.furniture.add(im);
    }
    if (solid.count) for (const mesh of tileMeshes(solid.build(), mats.flat, { kind: 'surface' })) groups.furniture.add(mesh);
    V3.stats.surfaceMs = Math.round(performance.now() - tS);
  }

  // ---- fences, walls and hedges ----------------------------------------------------------------

  // A straight piece between two ground points: `wb` wide at the bottom, `wt` at the top, from
  // a0 (b0) to a1 (b1) metres above the ground at its A (B) end. A and B are {x, y, z}.
  function slab(geo, A, B, nx, ny, wb, wt, a0, a1, b0, b1, k, kTop, caps, off = 0) {
    const P = (p, side, w, hgt) => w3(p.x + nx * (side * (w / 2) + off), p.y + ny * (side * (w / 2) + off), p.z + hgt);
    for (const s of [1, -1]) geo.quad(P(A, s, wb, a0), P(B, s, wb, b0), P(B, s, wt, b1), P(A, s, wt, a1), k);
    geo.quad(P(A, 1, wt, a1), P(B, 1, wt, b1), P(B, -1, wt, b1), P(A, -1, wt, a1), kTop || k);
    if (caps) {
      geo.quad(P(A, 1, wb, a0), P(A, -1, wb, a0), P(A, -1, wt, a1), P(A, 1, wt, a1), k);
      geo.quad(P(B, 1, wb, b0), P(B, -1, wb, b0), P(B, -1, wt, b1), P(B, 1, wt, b1), k);
    }
  }
  const rnd = (seed, i, salt) => {
    const v = Math.sin(seed * 12.9898 + i * 78.233 + salt * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  let hedgeRecs = [], hedgeGen = 0; // hedge bays as drawn, for the close level's leafy skin (js/closeup.js)
  function rebuildFences() {
    clear(groups.fences);
    hedgeRecs = [];
    hedgeGen++;
    const Fe = MB.fences;
    if (!Fe) return;
    const geo = new Geo(), mesh = new Geo(), bloomGeo = new Geo();
    bloomGeo.anc = []; // a flowering hedge's blooms give way to the close level's flowers (js/closeup.js)
    geo.inst = {}; // pickets, posts, rails: placements of one unit box (TILES_AND_INSTANCING_PLAN.md)
    const steel = col(0x8f949a), stand = objectStander(), beamBar = beam;
    // a floodwall a road or rail line crosses: the wall in runs between the openings, the
    // floodgates drawn after (fences.js Fe.floodgates)
    const items = [], gateList = [];
    for (const f of tileItems || allFences()) {
      if (Fe.floodgates && f.style === 'floodwall' && f.points && f.points.length >= 2) {
        const fg = Fe.floodgates(f);
        if (fg.gates.length) {
          fg.runs.forEach((r, k) => items.push(Object.assign({}, f, { id: f.id + '~' + k, points: r })));
          for (const g of fg.gates) gateList.push({ g, f });
          continue;
        }
      }
      items.push(f);
    }
    for (const f of items) {
      if (!f.points || f.points.length < 2) continue;
      const t = Fe.type(f), h = Fe.height(f), k = col(t.color), w = t.width;
      let seed = 0;
      for (let i = 0; i < f.id.length; i++) seed = (seed * 31 + f.id.charCodeAt(i)) % 9973;
      if (t.kind === 'barrier') {
        // one continuous run along the whole line, standing on whatever is under it (a road, a
        // sidewalk or the ground), mitred at its corners (drawn by the tile of its first point)
        if (!inTile(f.points[0][0], f.points[0][1])) continue;
        const run = [];
        for (let s = 0; s < f.points.length; s++) {
          const p = f.points[s], a = f.points[Math.max(0, s - 1)], b = f.points[Math.min(f.points.length - 1, s + 1)];
          if (s && Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.05) continue;
          let dx = b[0] - a[0], dy = b[1] - a[1];
          const l = Math.hypot(dx, dy) || 1;
          dx /= l; dy /= l;
          // the mitre: the normal at a corner is stretched so both faces keep the barrier's width
          let m = 1;
          if (s > 0 && s < f.points.length - 1) {
            const l0 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, ux = (p[0] - a[0]) / l0, uy = (p[1] - a[1]) / l0;
            m = 1 / Math.max(0.5, -uy * -dy + ux * dx);
          }
          const nx = -dy * m, ny = dx * m;
          run.push({ x: p[0], y: p[1], z: stand(p[0], p[1]) - 0.02, nx, ny });
          // long straight stretches get points along them so the barrier follows the ground
          if (s < f.points.length - 1) {
            const q = f.points[s + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(L / 3);
            for (let i = 1; i < n; i++) { const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n; run.push({ x, y, z: stand(x, y) - 0.02, nx: -(q[1] - p[1]) / L, ny: (q[0] - p[0]) / L }); }
          }
        }
        barrierRun(geo, run, h, k);
        continue;
      }
      const solid = t.kind === 'wall' || t.kind === 'hedge';
      const step = solid ? (t.kind === 'hedge' ? 1.2 : 1.6) : t.post || 2.4;
      let idx = 0;
      for (let s = 0; s < f.points.length - 1; s++) {
        const p = f.points[s], q = f.points[s + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 0.05) continue;
        const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len, nx = -ty, ny = tx, ang = Math.atan2(-ty, tx);
        const n = Math.max(1, Math.round(len / step));
        // each stretch is drawn by the tile its middle is in (counting its bays all the same, so
        // the rough walls' and hedges' wander stays put whichever tile draws it)
        if (!inTile((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) {
          idx += n;
          continue;
        }
        const st = [];
        for (let i = 0; i <= n; i++) {
          const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n;
          st.push({ x, y, z: meshGroundAt(x, y) - 0.03 });
        }
        // a point part-way along one bay, on the fence line, `off` metres to its side
        const at = (A, B, u, off, hgt) => w3(A.x + (B.x - A.x) * u + nx * off, A.y + (B.y - A.y) * u + ny * off, A.z + (B.z - A.z) * u + hgt);
        const post = (A, half, hgt, kk) => geo.box(A.x, A.z + hgt / 2 - 0.1, -A.y, half, hgt / 2 + 0.1, half, ang, kk);
        const beam = (A, B, hc, thick, deep, kk) => slab(geo, A, B, nx, ny, thick, thick, hc - deep / 2, hc + deep / 2, hc - deep / 2, hc + deep / 2, kk);
        const beam3 = (a, b, wd, ht, kk) => beamBar(geo, a, b, wd, ht, kk);
        for (let i = 0; i < n; i++, idx++) {
          const A = st[i], B = st[i + 1], bay = len / n;
          if (solid) {
            // height wanders a little along a rough wall or hedge; neighbours share the value at their joint
            const jit = (j) => (t.rough ? (rnd(seed, s * 1000 + j, 1) - 0.5) * 2 * t.rough * h : 0);
            const ha = h + jit(i), hb = h + jit(i + 1);
            const kk = shadeRgb(k, 0.9 + rnd(seed, idx, 2) * 0.2);
            if (t.kind === 'hedge') {
              slab(geo, A, B, nx, ny, w, w * 0.72, 0, ha, 0, hb, kk, shadeRgb(kk, 1.12), true);
              hedgeRecs.push({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, z: Math.min(A.z, B.z), ang, len: bay, w, h: Math.max(ha, hb) + Math.abs(A.z - B.z), color: kk, bloom: t.bloom ? col(t.bloom) : null });
              if (t.bloom) {
                const bl = col(t.bloom);
                for (let m = 0; m < 4; m++) {
                  const u = rnd(seed, idx, 10 + m), side = rnd(seed, idx, 20 + m) < 0.5 ? -1 : 1, up = 0.35 + rnd(seed, idx, 30 + m) * 0.6;
                  const hh = (ha + (hb - ha) * u) * up, off = side * (w / 2) * (1 - 0.28 * up) + side * 0.02;
                  const c = at(A, B, u, off, hh);
                  bloomGeo.anchor = [(A.x + B.x) / 2, -(A.y + B.y) / 2];
                  bloomGeo.box(c[0], c[1], c[2], 0.1, 0.1, 0.1, ang, bl);
                }
              }
            } else if (t.hana) {
              // a solid block wall up to the screen, then a band of open breeze blocks: thin
              // block webs every 0.2 m and a rail through the middle, so the band shows two rows of
              // square holes; the cap over it
              const fa = ha * (1 - t.hana), fb = hb * (1 - t.hana);
              slab(geo, A, B, nx, ny, w, w, 0, fa, 0, fb, kk, shadeRgb(kk, 1.08), true);
              const mA = (ha + fa) / 2, mB = (hb + fb) / 2;
              slab(geo, A, B, nx, ny, w, w, mA - 0.025, mA + 0.025, mB - 0.025, mB + 0.025, kk, shadeRgb(kk, 1.08), true);
              const m = Math.max(2, Math.round(bay / 0.2));
              if (!lowDetail) for (let j = 0; j < m; j++) {
                const u = (j + 0.5) / m, P = { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u, z: A.z + (B.z - A.z) * u }, hf = fa + (fb - fa) * u, ht = ha + (hb - ha) * u;
                geo.box(P.x, P.z + (hf + ht) / 2, -P.y, 0.018, (ht - hf) / 2, w / 2, ang, shadeRgb(kk, 0.94));
              }
              if (t.cap) slab(geo, A, B, nx, ny, w + 0.06, w + 0.06, ha, ha + 0.07, hb, hb + 0.07, col(t.cap), null, true);
            } else {
              slab(geo, A, B, nx, ny, w, w * (t.rough ? 0.8 : 1), 0, ha, 0, hb, kk, shadeRgb(kk, 1.08), true);
              // (a temple wall's cap is a small tiled roof, eaves out over both faces)
              if (t.cap && t.capRoof) slab(geo, A, B, nx, ny, w + 0.6, 0.08, ha, ha + 0.34, hb, hb + 0.34, col(t.cap), shadeRgb(col(t.cap), 1.1), true);
              else if (t.cap) slab(geo, A, B, nx, ny, w + 0.1, w + 0.1, ha, ha + 0.09, hb, hb + 0.09, col(t.cap), null, true);
            }
            continue;
          }
          if (t.kind === 'board') {
            slab(geo, A, B, nx, ny, 0.04, 0.04, 0.06, h, 0.06, h, shadeRgb(k, 0.94 + (idx % 2) * 0.08), null, false);
            beam(A, B, h + 0.03, 0.12, 0.06, shadeRgb(k, 0.8));
            post(A, 0.06, h + 0.12, shadeRgb(k, 0.78));
          } else if (t.kind === 'picket') {
            beam(A, B, h * 0.28, 0.04, 0.08, k);
            beam(A, B, h * 0.78, 0.04, 0.08, k);
            post(A, 0.055, h + 0.12, k);
            const m = Math.max(1, Math.round(bay / 0.16));
            for (let j = 0; j < m; j++) {
              const u0 = (j + 0.22) / m, u1 = (j + 0.78) / m, um = (j + 0.5) / m;
              geo.quad(at(A, B, u0, 0.035, 0.07), at(A, B, u1, 0.035, 0.07), at(A, B, u1, 0.035, h - 0.07), at(A, B, u0, 0.035, h - 0.07), k);
              geo.tri(at(A, B, u0, 0.035, h - 0.07), at(A, B, u1, 0.035, h - 0.07), at(A, B, um, 0.035, h), k);
            }
          } else if (t.kind === 'rail') {
            const rails = t.rails || 2;
            for (let j = 0; j < rails; j++) beam(A, B, h * (0.32 + (0.6 * j) / Math.max(1, rails - 1)), 0.06, 0.11, shadeRgb(k, 0.92 + (j % 2) * 0.1));
            post(A, 0.075, h + 0.05, shadeRgb(k, 0.85));
          } else if (t.kind === 'buck') {
            // buck-and-rail (the West's fence where posts can't be dug in): at each bay an X of two
            // leaning legs across the line, and rails along one side of the legs, the top one in the
            // crotch of the X
            const X = (P0, off, hgt) => [P0.x + nx * off, P0.y + ny * off, P0.z + hgt];
            const kl = shadeRgb(k, 0.86);
            beam3(X(A, 0.62, 0), X(A, -0.3, h + 0.28), 0.1, 0.1, kl);
            beam3(X(A, -0.62, 0), X(A, 0.3, h + 0.28), 0.1, 0.1, kl);
            for (const [off, hc] of [[0, h * 0.97], [0.3, h * 0.66], [0.45, h * 0.4], [0.56, h * 0.16]]) {
              slab(geo, A, B, nx, ny, 0.06, 0.06, hc - 0.05, hc + 0.05, hc - 0.05, hc + 0.05, shadeRgb(k, 0.94 + (idx % 2) * 0.08), null, false, off);
            }
          } else if (t.kind === 'mesh') {
            beam(A, B, h, 0.04, 0.04, steel);
            post(A, 0.03, h + 0.04, steel);
            mesh.quad(at(A, B, 0, 0, 0.04), at(A, B, 1, 0, 0.04), at(A, B, 1, 0, h), at(A, B, 0, 0, h), k);
            if (t.outrigger) {
              // (a base fence: the arm leaning out at each post, three strands of barbed wire along them)
              const X = (P0, off, hgt) => [P0.x + nx * off, P0.y + ny * off, P0.z + hgt];
              beam3(X(A, 0, h), X(A, 0.42, h + 0.42), 0.035, 0.035, steel);
              if (s === f.points.length - 2 && i === n - 1) beam3(X(B, 0, h), X(B, 0.42, h + 0.42), 0.035, 0.035, steel);
              for (const o of [0.14, 0.28, 0.42]) beam3(X(A, o, h + o), X(B, o, h + o), 0.014, 0.014, col(0x5c6166));
            }
          } else if (t.kind === 'alu') {
            // flat slats on edge, 0.07 m wide with 0.035 m gaps, between a broad top rail and a
            // bottom rail; square posts a shade darker
            beam(A, B, h - 0.03, 0.09, 0.06, shadeRgb(k, 1.05));
            beam(A, B, 0.12, 0.05, 0.05, k);
            post(A, 0.035, h, shadeRgb(k, 0.86));
            const m = Math.max(1, Math.round(bay / 0.105));
            for (let j = 0; j < m; j++) {
              const um = (j + 0.5) / m, hw = 0.035 / bay;
              geo.quad(at(A, B, um - hw, 0.012, 0.15), at(A, B, um + hw, 0.012, 0.15), at(A, B, um + hw, 0.012, h - 0.06), at(A, B, um - hw, 0.012, h - 0.06), j % 2 ? k : shadeRgb(k, 0.94));
              geo.quad(at(A, B, um + hw, -0.012, 0.15), at(A, B, um - hw, -0.012, 0.15), at(A, B, um - hw, -0.012, h - 0.06), at(A, B, um + hw, -0.012, h - 0.06), shadeRgb(k, 0.9));
            }
          } else if (t.kind === 'bamboo') {
            // a close wall of split bamboo, the strips' tones varying, three dark battens across it on
            // the face, a dark cap and posts
            const dk = col(0x4a3a2a);
            slab(geo, A, B, nx, ny, 0.04, 0.04, 0.04, h, 0.04, h, shadeRgb(k, 0.5), null, false); // (dark between the strips)
            const m = Math.max(1, Math.round(bay / 0.07));
            for (let j = 0; j < m; j++) {
              const u0 = j / m, u1 = (j + 0.78) / m, kk = shadeRgb(k, 0.8 + rnd(seed, idx * 97 + j, 3) * 0.34);
              for (const sd of [1, -1]) geo.quad(at(A, B, sd > 0 ? u0 : u1, sd * 0.024, 0.04), at(A, B, sd > 0 ? u1 : u0, sd * 0.024, 0.04), at(A, B, sd > 0 ? u1 : u0, sd * 0.024, h), at(A, B, sd > 0 ? u0 : u1, sd * 0.024, h), kk);
            }
            for (const hc of [h * 0.22, h * 0.55, h * 0.86]) beam(A, B, hc, 0.07, 0.05, dk);
            beam(A, B, h + 0.03, 0.1, 0.06, dk);
            post(A, 0.05, h + 0.06, dk);
          } else if (t.kind === 'bars') {
            beam(A, B, h - 0.1, 0.04, 0.05, k);
            beam(A, B, 0.16, 0.04, 0.05, k);
            post(A, 0.04, h + 0.1, k);
            const m = Math.max(1, Math.round(bay / 0.14));
            for (let j = 0; j < m; j++) {
              const um = (j + 0.5) / m, hw = 0.014 / bay;
              geo.quad(at(A, B, um - hw, 0, 0.16), at(A, B, um + hw, 0, 0.16), at(A, B, um + hw, 0, h), at(A, B, um - hw, 0, h), k);
              geo.tri(at(A, B, um - hw * 2.4, 0, h), at(A, B, um + hw * 2.4, 0, h), at(A, B, um, 0, h + 0.12), k);
            }
          }
        }
        // the far end: a last post for an open fence, a filled corner for a wall or hedge
        const E = st[n], lastSeg = s === f.points.length - 2;
        if (t.kind === 'buck') {
          if (lastSeg) for (const sd of [1, -1]) beamBar(geo, [E.x + nx * 0.62 * sd, E.y + ny * 0.62 * sd, E.z], [E.x - nx * 0.3 * sd, E.y - ny * 0.3 * sd, E.z + h + 0.28], 0.1, 0.1, shadeRgb(k, 0.86));
        } else if (!solid) post(E, t.kind === 'mesh' || t.kind === 'alu' ? 0.035 : t.kind === 'bars' ? 0.04 : 0.05, t.kind === 'alu' ? h : h + 0.1, t.kind === 'mesh' ? steel : t.kind === 'bamboo' ? col(0x4a3a2a) : shadeRgb(k, 0.85));
        else if (!lastSeg) geo.box(E.x, E.z + h / 2 - 0.05, -E.y, (w * 0.86) / 2, h / 2 + 0.05, (w * 0.86) / 2, ang, k);
      }
    }
    // the floodgates: a concrete jamb each side of the opening, a pair of rails set across it in the
    // wall's line, and the steel gate panel rolled clear, standing beside the wall past the opening
    // on its wheels, ribbed on its faces
    if (!tileItems) V3.floodgates = 0;
    else V3.floodgates = V3.floodgates || 0;
    for (const { g, f } of gateList) {
      if (!inTile(g.p[0], g.p[1])) continue;
      const t = Fe.type(f), h = Fe.height(f), w = t.width, [tx, ty] = g.t, nx = -ty, ny = tx, ang = Math.atan2(-ty, tx);
      const conc = col(t.color), gateK = col(0x5b636b), railK = col(0x3a3d40), half = g.w / 2;
      const pt = (sa, off) => [g.p[0] + tx * sa + nx * off, g.p[1] + ty * sa + ny * off];
      for (const sd of [-1, 1]) {
        const q = pt(sd * (half + 0.45), 0), z = meshGroundAt(q[0], q[1]);
        geo.box(q[0], z + (h + 0.5) / 2 - 0.1, -q[1], 0.45, (h + 0.5) / 2 + 0.1, w / 2 + 0.2, ang, conc);
      }
      const pOff = w / 2 + 0.55, pMid = half + 0.9 + half;
      for (const off of [-0.32, 0.32]) {
        const c0 = pt(0, off), z = meshGroundAt(c0[0], c0[1]);
        geo.box(c0[0], z + 0.02, -c0[1], half + 0.9, 0.05, 0.05, ang, railK); // across the opening
        const c1 = pt(pMid, pOff + off), z1 = meshGroundAt(c1[0], c1[1]);
        geo.box(c1[0], z1 + 0.02, -c1[1], half + 0.6, 0.05, 0.05, ang, railK); // under the panel
      }
      const pc = pt(pMid, pOff), zp = meshGroundAt(pc[0], pc[1]);
      geo.box(pc[0], zp + 0.25 + (h - 0.15) / 2, -pc[1], half + 0.3, (h - 0.15) / 2, 0.18, ang, gateK);
      for (const sd of [-1, 1]) { const wq = pt(pMid + sd * (half - 0.4), pOff), zw = meshGroundAt(wq[0], wq[1]); geo.box(wq[0], zw + 0.2, -wq[1], 0.25, 0.2, 0.22, ang, railK); } // the wheels' trucks
      if (!lowDetail) {
        const nr = Math.max(2, Math.round(g.w / 1.5));
        for (let i = 0; i <= nr; i++) for (const sd of [-1, 1]) {
          const rq = pt(pMid - half - 0.3 + ((g.w + 0.6) * i) / nr, pOff + sd * 0.21);
          geo.box(rq[0], zp + 0.25 + (h - 0.15) / 2, -rq[1], 0.06, (h - 0.15) / 2, 0.04, ang, shadeRgb(gateK, 0.86));
        }
      }
      V3.floodgates++;
    }
    if (geo.count) groups.fences.add(new THREE.Mesh(geo.build(), mats.flat));
    for (const im of placedMeshes(geo.inst, mats.flat)) groups.fences.add(im);
    if (bloomGeo.count) {
      const m = new THREE.Mesh(bloomGeo.build(), mats.plant);
      m.customDepthMaterial = mats.plantDepth;
      groups.fences.add(m);
    }
    if (mesh.count) {
      if (!mats.fenceMesh) mats.fenceMesh = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false });
      const m = new THREE.Mesh(mesh.build(), mats.fenceMesh);
      m.userData.flat = true; // see-through: casts no shadow
      groups.fences.add(m);
    }
  }

  // every fence drawn: the map's own and the yards' and gardens' (furniture.js, garden.js)
  const allFences = () => {
    const Fe = MB.fences;
    return Fe ? [...D.list(Fe.FENCES), ...(MB.furniture && MB.furniture.yardFences ? MB.furniture.yardFences() : []), ...(MB.parks ? MB.parks.fences() : []), ...(Rail.lineFences ? Rail.lineFences() : [])] : [];
  };

  // ---- tiles: the small things, built near the camera (TILES_AND_INSTANCING_PLAN.md phase 2) ----
  // Furniture (drives, yards, pads, gardens), placed objects, poles and fences are built one 256 m
  // tile at a time by their own builders (run with tileNow / tileItems set), into a group of
  // their own. Only tiles within reach of the camera are built, nearest first, a few milliseconds'
  // worth a frame; tiles left far behind are let go. An edit rebuilds only the tiles whose
  // signature changed: the items in the tile and its eight neighbours (a building's garden fence
  // can reach next door), what was edited elsewhere that they all follow (roads, styles: the
  // layer's epoch) and terrain changes over the tile.
  const TILE_REACH = 1100; // metres from the camera to a tile's nearest edge
  let tileRush = false; // build every wanted tile now, whatever the frame budget (snapshots, exports)
  V3.allTiles = false; // every tile, whatever the distance (the engine cookbook, the glTF export)
  const tileBumps = new Map(); // tile key -> terrain changes over it
  const tKey = (ix, iy) => ix + ',' + iy;
  const bldKey = (b) => {
    const fp = b.resolved && b.resolved.footprint;
    return fp && fp.length >= 3 ? chunkKey(fp[0][0], fp[0][1]) : null; // the buildings' own chunks
  };
  // item -> what it looks like, for the signatures: identity where the doc keeps it, else content
  const idSig = (o) => idOf(o);
  // (a yard's or garden's fence is worked out again as a new record, but on the very same points
  // array while its yard or garden stands: their text is kept by the array. A drawn fence's points
  // may be changed in place, so its text is made every time.)
  const ptsText = new WeakMap();
  const pointsSig = (pts) => pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  const fenceSig = (f) => {
    let t;
    if (f.yard || f.garden) {
      t = ptsText.get(f.points);
      if (t == null) ptsText.set(f.points, (t = pointsSig(f.points)));
    } else t = pointsSig(f.points);
    return f.id + ':' + (f.style || '') + ':' + (f.height || '') + ':' + t;
  };
  const tileLayers = {
    furniture: {
      group: 'furniture', own: /^buildings$/, build: rebuildFurniture,
      bucket: (add) => { for (const b of D.list('buildings')) { const k = bldKey(b); if (k) add(k, b); } },
      sig: (b) => idOf(b) + '.' + (b.resolved ? idOf(b.resolved) : 0) + '.' + padOf(b).toFixed(2),
      recs: () => gardenRecs,
    },
    objects: {
      group: 'furniture', own: /^objects$/, build: rebuildObjects,
      bucket: (add) => { const O = MB.objects; if (O) for (const o of D.list(O.PATH)) add(chunkKey(o.x, o.y), o); },
      sig: idSig,
      planned: () => {
        // textures of imported models no longer placed anywhere
        const O = MB.objects;
        if (O) dropUnplacedObjectMats(new Set(D.list(O.PATH).map((o) => O.asset(o)).filter((a) => a && a.textured).map((a) => a.id)));
      },
    },
    poles: {
      group: 'furniture', own: /^roads\.segments$/, build: rebuildPoles,
      // a road's poles, and the wires carried on into the next road, within 80 m of its line
      bucket: (add) => {
        for (const seg of D.list(R.SEGS)) {
          const bb = R.geo(seg).bbox;
          if (!bb) continue;
          for (let ix = Math.floor((bb[0] - 80) / CHUNK); ix <= Math.floor((bb[2] + 80) / CHUNK); ix++)
            for (let iy = Math.floor((bb[1] - 80) / CHUNK); iy <= Math.floor((bb[3] + 80) / CHUNK); iy++) add(tKey(ix, iy), seg);
        }
      },
      sig: idSig,
    },
    fences: {
      // (yard and garden fences change with their building or lot: their content is the signature)
      group: 'fences', own: /^fences$|^buildings$|^lots$/, build: rebuildFences,
      // each stretch in the tile its middle is in (a barrier wholly in its first point's)
      bucket: (add) => {
        const Fe = MB.fences;
        for (const f of allFences()) {
          if (!f.points || f.points.length < 2) continue;
          if (Fe.type(f).kind === 'barrier') { add(chunkKey(f.points[0][0], f.points[0][1]), f); continue; }
          const seen = new Set();
          for (let s = 0; s < f.points.length - 1; s++) {
            const k = chunkKey((f.points[s][0] + f.points[s + 1][0]) / 2, (f.points[s][1] + f.points[s + 1][1]) / 2);
            if (!seen.has(k)) seen.add(k), add(k, f);
          }
        }
      },
      sig: fenceSig,
      recs: () => hedgeRecs,
    },
  };
  for (const [name, L] of Object.entries(tileLayers)) Object.assign(L, { name, epoch: 0, want: new Map(), built: new Map() });
  // what a layer wants now: per tile its items and signature
  function planTiles(L) {
    const items = new Map(), sigs = new Map();
    L.bucket((k, o) => {
      if (!items.has(k)) items.set(k, []), sigs.set(k, []);
      items.get(k).push(o);
      sigs.get(k).push(L.sig(o));
    });
    const own = new Map([...sigs].map(([k, list]) => [k, list.join('|')]));
    L.want = new Map();
    for (const [k, list] of items) {
      const [ix, iy] = k.split(',').map(Number);
      let sig = L.epoch + '#' + styleVersion + '#';
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const n = tKey(ix + dx, iy + dy);
        sig += (own.get(n) || '') + '/' + (tileBumps.get(n) || 0) + ';';
      }
      L.want.set(k, { items: list, sig, ix, iy });
    }
    // tiles with nothing in them any more go now
    for (const k of [...L.built.keys()]) if (!L.want.has(k)) dropTile(L, k);
    if (L.planned) L.planned();
  }
  function dropTile(L, k) {
    const t = L.built.get(k);
    if (!t) return;
    L.built.delete(k);
    t.group.parent && t.group.parent.remove(t.group);
    t.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    if (L.name === 'furniture') gardenGen++; // (the close level looks again)
    else if (L.name === 'fences') hedgeGen++;
  }
  function buildTile(L, k, w) {
    V3.stats.tileBuilds = (V3.stats.tileBuilds || 0) + 1; // (tests: how many tiles an edit rebuilds)
    (V3.stats.tileBuildsBy = V3.stats.tileBuildsBy || {})[L.name] = (V3.stats.tileBuildsBy[L.name] || 0) + 1;
    const grp = new THREE.Group(), real = groups[L.group];
    grp.name = L.name + ':' + k;
    grp.userData.tile = k;
    groups[L.group] = grp;
    tileNow = [w.ix, w.iy];
    tileItems = w.items;
    const tb = performance.now();
    try {
      L.build();
    } finally {
      (V3.stats.tileMsBy = V3.stats.tileMsBy || {})[L.name] = (V3.stats.tileMsBy[L.name] || 0) + performance.now() - tb; // (for tests)
      groups[L.group] = real;
      tileNow = tileItems = null;
    }
    const recs = L.recs ? L.recs() : null;
    dropTile(L, k);
    real.add(grp);
    L.built.set(k, { sig: w.sig, group: grp, recs });
  }
  // the tiles that should be built and are not (or are out of date), nearest first
  function tilesToBuild() {
    const out = [], cp = camera ? camera.position : null;
    const cx = cp ? cp.x : 0, cy = cp ? -cp.z : 0, reach = TILE_REACH + (cp ? Math.max(0, cp.y) : 0);
    for (const L of Object.values(tileLayers)) {
      for (const [k, w] of L.want) {
        const dx = Math.max(w.ix * CHUNK - cx, 0, cx - (w.ix + 1) * CHUNK), dy = Math.max(w.iy * CHUNK - cy, 0, cy - (w.iy + 1) * CHUNK), d = Math.hypot(dx, dy);
        const b = L.built.get(k);
        if (!V3.allTiles && d > reach) {
          if (b && d > reach * 1.3 + CHUNK) dropTile(L, k); // far behind now: let it go
          continue;
        }
        if (!b || b.sig !== w.sig) out.push([d, L, k, w]);
      }
    }
    return out.sort((a, b) => a[0] - b[0]);
  }
  // build some of them: until the budget is spent (the first tile always)
  function stepTiles(budgetMs) {
    const list = tilesToBuild();
    const t0 = performance.now();
    for (const [, L, k, w] of list) {
      buildTile(L, k, w);
      if (!tileRush && performance.now() - t0 > budgetMs) break;
    }
    return list.length > 0;
  }
  V3.tileStats = () => Object.fromEntries(Object.values(tileLayers).map((L) => [L.name, { want: L.want.size, built: L.built.size }]));
  // (tests) each tiled layer built for the whole map at once, against the sum of all its tiles:
  // triangles and placements, which should agree exactly
  V3.tileCheck = () => {
    const count = (root) => {
      let tris = 0, placed = 0;
      root.traverse((o) => {
        if (!o.isMesh) return;
        const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
        if (o.isInstancedMesh) (placed += o.count), (tris += n * o.count);
        else tris += n;
      });
      return { tris, placed };
    };
    V3.allTiles = tileRush = true;
    try {
      for (const L of Object.values(tileLayers)) planTiles(L);
      stepTiles(0);
    } finally {
      V3.allTiles = tileRush = false;
    }
    const out = {};
    for (const L of Object.values(tileLayers)) {
      const tiles = { tris: 0, placed: 0 };
      for (const t of L.built.values()) { const c = count(t.group); tiles.tris += c.tris; tiles.placed += c.placed; }
      const grp = new THREE.Group(), real = groups[L.group];
      groups[L.group] = grp;
      try { L.build(); } finally { groups[L.group] = real; }
      out[L.name] = { tiles, whole: count(grp) };
      grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    }
    return out;
  };
  // (tests) a tiled layer's built tiles against the same tiles built with nothing kept: a hash of each
  V3.tileFreshCheck = (name) => {
    const L = tileLayers[name];
    const hash = () => {
      const each = [];
      for (const [k, t] of L.built) t.group.traverse((o) => {
        if (!o.isMesh) return;
        const pa = o.geometry.attributes.position, ca = o.geometry.attributes.color;
        let h = chunkHash({ pos: pa.array, col: ca ? ca.array : pa.array });
        if (o.isInstancedMesh) h = h * 31 + chunkHash({ pos: o.instanceMatrix.array.subarray(0, o.count * 16), col: o.instanceMatrix.array.subarray(0, o.count * 16) });
        each.push(k + ':' + (o.userData.kind || '') + ':' + h);
      });
      return each.sort().join(' ');
    };
    const kept = hash();
    paveEpoch++;
    for (const t of L.built.values()) t.sig = null;
    tileRush = true;
    try {
      for (const [k, w] of L.want) if (L.built.has(k)) buildTile(L, k, w);
    } finally {
      tileRush = false;
    }
    const fresh = hash();
    return { same: kept === fresh, tiles: L.built.size };
  };
  // the close level's garden plants and hedges: whatever the built tiles drew
  const tileRecs = (name) => [...tileLayers[name].built.values()].map((t) => t.recs).filter(Boolean);

  // ---- camera --------------------------------------------------------------------------------

  const dirOf = () => [Math.cos(cam.pitch) * Math.sin(cam.yaw), Math.sin(cam.pitch), -Math.cos(cam.pitch) * Math.cos(cam.yaw)]; // yaw 0 looks north
  function applyCamera() {
    if (MB.walk && MB.walk.applyCamera(camera)) return; // walking: the walker places the eye
    const d = dirOf();
    let x = cam.px - d[0] * cam.dist, y = cam.py - d[1] * cam.dist, z = cam.pz - d[2] * cam.dist;
    // inside a tunnel (levels.js) the floor is its road, not the hill over it
    const tz = tunnelPts.length || railTunnelPts.length ? tunnelFloor(x, -z, y) : null;
    const floor = tz != null ? tz + 1.2 : Math.max(Tn.groundAt(x, -z), Tn.exists() ? Tn.seaLevel() : -1e9) + 1.6;
    if (y < floor) {
      // keep the eye above the ground by lifting the pivot
      cam.py += floor - y;
      y = floor;
    }
    camera.position.set(x, y, z);
    camera.lookAt(x + d[0], y + d[1], z + d[2]);
    camera.near = cam.dist < 60 ? 0.5 : 2;
    camera.far = 30000;
    camera.updateProjectionMatrix();
  }
  // Put the camera somewhere: looking at map point (x, y) from `dist` meters away.
  V3.lookAt = function (x, y, dist, yawDeg, pitchDeg) {
    cam.px = x;
    cam.pz = -y;
    cam.py = Tn.groundAt(x, y);
    if (dist != null) cam.dist = dist;
    if (yawDeg != null) cam.yaw = (yawDeg * Math.PI) / 180;
    if (pitchDeg != null) cam.pitch = (pitchDeg * Math.PI) / 180;
  };
  V3.camera = () => ({ x: U.r2(cam.px), y: U.r2(-cam.pz), z: U.r2(cam.py), yaw: U.r2((cam.yaw * 180) / Math.PI), pitch: U.r2((cam.pitch * 180) / Math.PI), dist: U.r2(cam.dist), fov: camera ? camera.fov : 55 });
  V3.setCamera = function (c) {
    Object.assign(cam, { px: c.x, pz: -c.y, py: c.z, yaw: (c.yaw * Math.PI) / 180, pitch: (c.pitch * Math.PI) / 180, dist: c.dist });
  };
  function setFly(on) {
    if (on === V3.flying) return;
    const d = dirOf();
    if (on) {
      // the eye becomes the thing you steer
      V3.orbitDist = cam.dist;
      cam.px -= d[0] * (cam.dist - 0.01);
      cam.py -= d[1] * (cam.dist - 0.01);
      cam.pz -= d[2] * (cam.dist - 0.01);
      cam.dist = 0.01;
    } else {
      const dist = V3.orbitDist || 150;
      cam.px += d[0] * dist;
      cam.py += d[1] * dist;
      cam.pz += d[2] * dist;
      cam.dist = dist;
    }
    V3.flying = on;
    refreshHud();
  }
  V3.setFly = setFly;
  function moveKeys(dt) {
    if (!keys.size) return;
    const d = dirOf(), fast = keys.has('shift') ? 3.5 : 1;
    const speed = (V3.flying ? 28 : Math.max(12, cam.dist * 0.9)) * fast * dt;
    // forward: along the view when flying, along the ground when orbiting
    let fx = d[0], fy = V3.flying ? d[1] : 0, fz = d[2];
    if (!V3.flying) {
      const l = Math.hypot(fx, fz) || 1;
      fx /= l;
      fz /= l;
    }
    const rx = -fz / (Math.hypot(fx, fz) || 1), rz = fx / (Math.hypot(fx, fz) || 1);
    let mx = 0, my = 0, mz = 0;
    if (keys.has('w') || keys.has('arrowup')) (mx += fx), (my += fy), (mz += fz);
    if (keys.has('s') || keys.has('arrowdown')) (mx -= fx), (my -= fy), (mz -= fz);
    if (keys.has('d') || keys.has('arrowright')) (mx += rx), (mz += rz);
    if (keys.has('a') || keys.has('arrowleft')) (mx -= rx), (mz -= rz);
    if (keys.has('e')) my += 0.7;
    if (keys.has('q')) my -= 0.7;
    cam.px += mx * speed;
    cam.py += my * speed;
    cam.pz += mz * speed;
    if (!V3.flying && !keys.has('e') && !keys.has('q')) cam.py += (Tn.groundAt(cam.px, -cam.pz) - cam.py) * Math.min(1, dt * 4);
  }
  function bindInput(el) {
    let drag = null;
    const walking = () => MB.walk && MB.walk.state === 'walking';
    el.addEventListener('pointerdown', (e) => {
      el.focus();
      if (walking()) return;
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, button: e.button, moved: 0 };
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || walking()) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.button === 1 || (drag.button === 0 && e.shiftKey)) {
        // pan across the ground
        const k = Math.max(0.05, cam.dist) * 0.0016, cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw);
        cam.px += (-dx * cs + dy * sn) * k;
        cam.pz += (-dx * sn - dy * cs) * k;
        cam.py = Tn.groundAt(cam.px, -cam.pz);
      } else if (drag.button === 2 && !V3.flying) {
        // look around from where the eye is
        const d0 = dirOf(), ex = cam.px - d0[0] * cam.dist, ey = cam.py - d0[1] * cam.dist, ez = cam.pz - d0[2] * cam.dist;
        cam.yaw += dx * 0.004;
        cam.pitch = U.clamp(cam.pitch - dy * 0.004, -1.5, 1.2);
        const d1 = dirOf();
        cam.px = ex + d1[0] * cam.dist;
        cam.py = ey + d1[1] * cam.dist;
        cam.pz = ez + d1[2] * cam.dist;
      } else {
        // orbit: drag turns the world under the pointer; fly: drag turns your head
        cam.yaw += dx * (V3.flying ? 0.004 : 0.005);
        cam.pitch = U.clamp(cam.pitch - dy * (V3.flying ? 0.004 : 0.005), -1.5, V3.flying ? 1.4 : -0.03);
      }
    });
    el.addEventListener('pointerup', (e) => {
      const d = drag;
      drag = null;
      if (walking()) return;
      if (d && d.moved < 4 && d.button === 0) {
        if (MB.walk && MB.walk.state === 'placing') MB.walk.place(e);
        else pick(e);
      }
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (walking()) return MB.walk.wheel(e);
      if (V3.flying) {
        const d = dirOf(), step = e.deltaY < 0 ? 12 : -12;
        cam.px += d[0] * step;
        cam.py += d[1] * step;
        cam.pz += d[2] * step;
      } else cam.dist = U.clamp(cam.dist * (e.deltaY < 0 ? 0.87 : 1.15), 4, 12000);
    }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerenter', () => (hover = true));
    el.addEventListener('pointerleave', () => {
      hover = false;
      keys.clear();
    });
    window.addEventListener('keydown', (e) => {
      if (!V3.wantsKeys(e)) return;
      const k = e.key.toLowerCase();
      if (k === 'f') setFly(!V3.flying);
      keys.add(k);
      e.preventDefault();
    }, true);
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), true);
    window.addEventListener('blur', () => keys.clear());
  }
  const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'f', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  // While the pointer is over the 3D view its movement keys belong to the camera, not to tools.
  V3.wantsKeys = (e) => V3.mode !== 'off' && !(MB.walk && MB.walk.state === 'walking') && (hover || V3.mode === 'full') && !e.ctrlKey && !e.metaKey && !e.altKey && !ui.modalOpen() && !V.isTyping(e) && MOVE_KEYS.has(e.key.toLowerCase());

  // Click a building in 3D to select it on the map.
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(groups.buildings.children.filter((m) => m.visible && m.geometry && m.geometry.getAttribute('bid')), false)[0];
    if (!hit) return;
    const bid = hit.object.geometry.getAttribute('bid'), i = hit.face.a;
    const n = Math.round(bid.getX(i) * 255) | (Math.round(bid.getY(i) * 255) << 8) | (Math.round(bid.getZ(i) * 255) << 16);
    const id = hit.object.userData.ids[n - 1];
    if (!id || !D.get('buildings', id)) return;
    if (MB.tools.current.id !== 'select') MB.tools.set('select');
    MB.sel.only(MB.sel.key('buildings', id));
    V.request();
  }

  // ---- keeping the scene in step with the world ----------------------------------------------

  const OP_DIRTY = [
    [/^roads\.(nodes|segments)$|^styleLibrary\.roadTypes$/, ['roads', 'trees', 'buildings', 'rail']], // (rail: track set in a neutral ground's grass)
    [/^rail\./, ['rail']],
    [/^footpaths$|^roundabouts$/, ['roads', 'trees']],
    [/^roads\.markings$/, ['trees']],
    [/^buildings$|^lots$|^designs$/, ['buildings', 'trees']],
    [/^styleLibrary\.(buildingTypes|biomes)$/, ['buildings', 'trees', 'style']],
    [/^trees$|^treeAreas$|^treeRemovals$|^greenery$|^golf$|^biomeRegions$|^meta$|^surfaces$|^sports$|^objects$|^water$/, ['trees']],
    [/^water$/, ['water']],
    [/^greenery$/, ['fences']], // (a park's layout: its fence)
    [/^biomeRegions$/, ['roads']], // (a pack's own sidewalks: brick, say)
    [/^terrain/, ['ground', 'water', 'roads', 'rail', 'buildings', 'trees']],
  ];
  // Where a road edit can reach the tiled layers: every segment it changed (a node moved: those
  // meeting at it), their outlines before (as last seen) and after, as one box. Their neighbours
  // change too, but only at the junctions they share, which are inside that box: their outlines
  // are just noted for next time. null when it cannot say (a segment never seen before
  // the edit): then the layers follow all their tiles, as for any other edit.
  const segBox = new Map(); // segment id -> its bbox as last seen
  let segBoxReady = false;
  const ROAD_REACH = 80; // metres round a road its poles' wires, lamps and drives may reach
  function fillSegBoxes() {
    segBox.clear();
    for (const seg of D.list(R.SEGS)) {
      const bb = R.geo(seg).bbox;
      if (bb) segBox.set(seg.id, bb.slice());
    }
    segBoxReady = true;
  }
  function roadBox(op) {
    if (!segBoxReady || (op.path !== R.SEGS && op.path !== R.NODES)) return null;
    const oid = op.t === 'upd' ? op.id : op.obj && op.obj.id;
    if (oid == null) return null;
    const segs = D.list(R.SEGS), ids = new Set();
    if (op.path === R.SEGS) ids.add(oid);
    else for (const s of segs) if (s.from === oid || s.to === oid) ids.add(s.id);
    const ends = new Set(), next = new Set();
    for (const id of ids) {
      const s = D.get(R.SEGS, id) || (op.obj && op.obj.id === id ? op.obj : null);
      if (s) ends.add(s.from), ends.add(s.to);
    }
    for (const s of segs) if (!ids.has(s.id) && (ends.has(s.from) || ends.has(s.to))) next.add(s.id);
    let box = [Infinity, Infinity, -Infinity, -Infinity];
    const grow = (bb) => bb && (box = [Math.min(box[0], bb[0]), Math.min(box[1], bb[1]), Math.max(box[2], bb[2]), Math.max(box[3], bb[3])]);
    const note = (id, into) => {
      const s = D.get(R.SEGS, id), now = s ? R.geo(s).bbox : null, old = segBox.get(id);
      if (into) {
        if (!old && !(op.t === 'add' && id === oid)) return false; // (where was it?)
        grow(old);
        grow(now);
      }
      if (now) segBox.set(id, now.slice());
      else segBox.delete(id);
      return true;
    };
    for (const id of ids) if (!note(id, true)) return null;
    for (const id of next) note(id, false);
    return box[0] <= box[2] ? box : false; // false: it reached nothing (a node with no road yet)
  }
  // Where a lot edit can reach them: the lot's outline before and after (a yard, a drive, a
  // garden fence follows its lot, and the lots are laid out again whenever their road moves)
  function lotBox(op) {
    if (op.path !== 'lots') return null;
    const polys = [];
    if (op.t === 'upd') {
      if (op.before && op.before.polygon) polys.push(op.before.polygon);
      if (op.after && op.after.polygon) polys.push(op.after.polygon);
      const cur = D.get('lots', op.id);
      if (cur && cur.polygon) polys.push(cur.polygon);
    } else if (op.obj && op.obj.polygon) polys.push(op.obj.polygon);
    if (!polys.length) return null;
    let box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const poly of polys) for (const p of poly) box = [Math.min(box[0], p[0]), Math.min(box[1], p[1]), Math.max(box[2], p[0]), Math.max(box[3], p[1])];
    return box;
  }
  // the tiles under a box (and reach round it) follow it: their signatures change
  function bumpTiles(box, reach) {
    for (let ix = Math.floor((box[0] - reach) / CHUNK); ix <= Math.floor((box[2] + reach) / CHUNK); ix++)
      for (let iy = Math.floor((box[1] - reach) / CHUNK); iy <= Math.floor((box[3] + reach) / CHUNK); iy++) tileBumps.set(tKey(ix, iy), (tileBumps.get(tKey(ix, iy)) || 0) + 1);
  }
  function mark(op) {
    const path = op.path;
    // which tiled layers this op marks: an op on anything but their own items (a style...) is
    // followed by all their tiles (the layer's epoch); a road edit only by the tiles near it
    const was = {};
    for (const k in tileLayers) (was[k] = dirty[k]), (dirty[k] = false);
    markFlags(path);
    const near = op.path === 'lots' ? lotBox(op) : roadBox(op);
    if (near) bumpTiles(near, op.path === 'lots' ? 10 : ROAD_REACH);
    for (const k in tileLayers) {
      if (dirty[k] && !tileLayers[k].own.test(path) && near == null) tileLayers[k].epoch++;
      dirty[k] = dirty[k] || was[k];
    }
  }
  function markFlags(path) {
    for (const [re, list] of OP_DIRTY) {
      if (!re.test(path)) continue;
      for (const k of list) {
        if (k === 'style') styleVersion++;
        else dirty[k] = true;
      }
    }
    if (/^roads\.|^rail\.|^buildings$|^lots$|^styleLibrary\.roadTypes$/.test(path)) dirty.ground = true;
    // (a pack with ground of its own (biome.ground) painted on or off: all the ground follows)
    if (/^biomeRegions$|^meta$|^styleLibrary\.biomes$/.test(path)) {
      const sig = groundLookSig();
      if (sig !== lastGroundSig) {
        lastGroundSig = sig;
        dirty.ground = dirty.groundAll = true;
      }
    }
    if (/^roads\.(nodes|segments)$|^buildings$|^lots$|^styleLibrary\.|^terrain/.test(path)) dirty.furniture = true;
    if (/^fences$|^roads\.(nodes|segments)$|^buildings$|^lots$|^terrain/.test(path)) dirty.fences = true;
    if (/^objects$|^vehicleDesigns$|^personDesigns$|^terrain|^roads\.(nodes|segments)$|^surfaces$|^sports$|^golf$|^water$/.test(path)) dirty.objects = true;
    if (/^surfaces$|^sports$|^golf$|^greenery$|^water$|^roads\.(nodes|segments)$|^buildings$|^lots$|^terrain/.test(path)) dirty.surfaces = true;
    // anything that can move the ground or a road redoes the poles; styles and the land throw
    // away the kept paving and gardens (a road edit only regrades beside it: they check their ground)
    // (and repainting the packs: a pack can have street lamps of its own, furniture.js polesOn)
    if (/^roads\.(nodes|segments)$|^styleLibrary\.|^terrain|^biomeRegions$|^meta$/.test(path)) dirty.poles = true;
    if (/^styleLibrary\.|^terrain/.test(path)) paveEpoch++;
  }
  D.on('op', (op) => {
    if (/^water$|^biomeRegions$|^roundabouts$|^styleLibrary\.|^meta$|^terrain/.test(op.path)) forgetRoads();
    mark(op);
  });
  MB.bus.on('trees', () => (dirty.trees = true)); // trees recounted after the land changed
  D.on('load', () => {
    forgetRoads();
    for (const k in dirty) dirty[k] = true;
    for (const L of Object.values(tileLayers)) L.epoch++;
    tileBumps.clear();
    segBoxReady = false; // (filled again on the next frame: R.geo of every road)
    paveEpoch++;
    dirty.groundAll = true;
  });
  MB.bus.on('terrain', (box) => {
    forgetRoads();
    paveEpoch++;
    dirty.ground = dirty.water = dirty.waterDepth = dirty.furniture = dirty.poles = dirty.fences = dirty.surfaces = dirty.roads = dirty.rail = dirty.buildings = dirty.trees = true;
    if (!box) dirty.groundAll = true;
    lastTerrainEdit = performance.now();
    // the tiles under the change (and a little round it) follow it; no box: all of them
    if (!box) for (const L of Object.values(tileLayers)) L.epoch++;
    else
      for (let ix = Math.floor((box[0] - 20) / CHUNK); ix <= Math.floor((box[2] + 20) / CHUNK); ix++)
        for (let iy = Math.floor((box[1] - 20) / CHUNK); iy <= Math.floor((box[3] + 20) / CHUNK); iy++) tileBumps.set(tKey(ix, iy), (tileBumps.get(tKey(ix, iy)) || 0) + 1);
  });
  let groundBox = null;
  function sync() {
    const t0 = performance.now();
    // While a brush is moving the ground, only the ground follows every frame; the things
    // standing on it catch up as soon as the brush pauses.
    const painting = t0 - lastTerrainEdit < 220;
    let did = false;
    if (dirty.ground) {
      dirty.ground = false;
      const box = Tn.exists() ? Tn.takeGradeChanges() : null;
      if (dirty.groundAll || !Tn.exists()) rebuildGround(null);
      else if (box) rebuildGround(box);
      dirty.groundAll = false;
      did = true;
    }
    if (dirty.water) {
      dirty.water = false;
      rebuildWater();
      did = true;
    }
    if (!segBoxReady && !painting) fillSegBoxes(); // (where every road is now, for roadBox)
    if (!painting) {
      // (the tiled layers only work out what they want here; their tiles are built below)
      const plan = (k) => () => planTiles(tileLayers[k]);
      for (const [k, fn] of [['waterDepth', rebuildWaterDepth], ['roads', rebuildRoads], ['rail', rebuildRail], ['buildings', rebuildBuildings], ['furniture', plan('furniture')], ['objects', plan('objects')], ['surfaces', rebuildSurfaces], ['poles', plan('poles')], ['fences', plan('fences')], ['trees', rebuildTrees]]) {
        if (!dirty[k]) continue;
        dirty[k] = false;
        const t1 = performance.now();
        fn();
        V3.stats.rebuildMs[k] = (V3.stats.rebuildMs[k] || 0) + performance.now() - t1; // (for tests)
        did = true;
      }
      if (stepTiles(6)) did = true;
    }
    if (did) {
      V3.stats.buildMs = Math.round(performance.now() - t0);
      shadowDirty = true; // new meshes: their shadow flags are set on the next frame
    }
    return did;
  }
  V3.sync = sync;
  // imported objects arrived or changed (assets.js): redraw the props that use them
  V3.redrawProps = () => {
    dirty.furniture = true;
    dirty.objects = true;
    tileLayers.furniture.epoch++;
    tileLayers.objects.epoch++;
  };
  V3.pending = () => Object.values(dirty).some(Boolean) || (THREE && tilesToBuild().length > 0);

  // ---- rendering -----------------------------------------------------------------------------

  const mats = {};
  let lastT = 0, frames_ = 0, fpsT = 0;
  // Drawing only when something changed. Anything happening (the camera moving, the scene being
  // built, walking, a change to the map, the mouse or keys in use) draws every frame, and keeps on
  // for a second after; otherwise the view is idle and is drawn only IDLE_FPS times a second, which
  // still catches anything that changes without telling (a model or texture finishing loading)
  // and keeps the water moving. V3.wake() asks for full speed again.
  const IDLE_FPS = { water: 15, dry: 3 }, AWAKE_MS = 1000;
  let awakeUntil = 0, lastDraw = 0;
  const camSeen = new Float64Array(18);
  V3.wake = () => (awakeUntil = performance.now() + AWAKE_MS);
  V3.stats.rebuildMs = {}; // layer -> total ms spent rebuilding it
  V3.stats.draws = 0; // (drawn frames, for tests)
  D.on('op', V3.wake);
  D.on('load', V3.wake);
  for (const ev of ['pointermove', 'pointerdown', 'wheel', 'keydown']) window.addEventListener(ev, V3.wake, { passive: true, capture: true });
  // the camera as drawn last time; true when it has moved, turned or zoomed since
  function cameraMoved(w, hh) {
    const m = camera.matrixWorld.elements;
    let moved = camSeen[16] !== camera.fov || camSeen[17] !== w * 100000 + hh;
    for (let i = 0; i < 16; i++) if (camSeen[i] !== m[i]) (moved = true), (camSeen[i] = m[i]);
    camSeen[16] = camera.fov;
    camSeen[17] = w * 100000 + hh;
    return moved;
  }
  // the 3D host's size: w, h as last read, aw, ah as last applied to the renderer
  const sizeSeen = { host: null, stale: true, w: 1, h: 1, aw: 0, ah: 0, ro: null };
  if (typeof ResizeObserver === 'function') sizeSeen.ro = new ResizeObserver(() => (sizeSeen.stale = true));
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (V3.mode === 'off' || document.hidden) return;
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016);
    lastT = now;
    // the host's size is read only after it changed (ResizeObserver), not every frame: reading
    // it forces the browser to lay the page out again
    if (sizeSeen.host !== host) {
      if (sizeSeen.ro) {
        if (sizeSeen.host) sizeSeen.ro.unobserve(sizeSeen.host);
        sizeSeen.ro.observe(host);
      }
      sizeSeen.host = host;
      sizeSeen.stale = true;
    }
    if (sizeSeen.stale || !sizeSeen.ro || V3.resized) {
      const r = host.getBoundingClientRect();
      sizeSeen.stale = false;
      sizeSeen.w = Math.max(1, Math.round(r.width));
      sizeSeen.h = Math.max(1, Math.round(r.height));
    }
    const w = sizeSeen.w, hh = sizeSeen.h;
    if (sizeSeen.aw !== w || sizeSeen.ah !== hh || V3.resized) {
      V3.resized = false;
      sizeSeen.aw = w;
      sizeSeen.ah = hh;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, hh, true);
      camera.aspect = w / hh;
    }
    const built = sync();
    if (MB.walk && MB.walk.state !== 'off') MB.walk.tick(dt);
    if (!(MB.walk && MB.walk.state === 'walking')) moveKeys(dt);
    applyCamera();
    // window panes only near the camera; far buildings stay plain boxes
    const cp = camera.position;
    for (const ch of buildingChunks.values()) ch.windows.visible = Math.hypot(ch.cx - cp.x, ch.cy + cp.z) < 700 + cp.y;
    // trees in full only near the camera; beyond that each is a plain blob or cone on a thin trunk
    treeDetail();
    buildingLod();
    propDetail();
    for (const f of V3.frameHooks) f(dt);
    camera.updateMatrixWorld();
    if (cameraMoved(w, hh) || built || (MB.walk && MB.walk.state !== 'off')) V3.wake();
    const idle = now > awakeUntil;
    if (idle && now - lastDraw < 1000 / (waterShown ? IDLE_FPS.water : IDLE_FPS.dry)) return;
    lastDraw = now;
    drawScene();
    V3.stats.draws++;
    frames_++;
    if (now - fpsT > 500) {
      V3.stats.fps = Math.round((frames_ * 1000) / (now - fpsT));
      frames_ = 0;
      fpsT = now;
      const el = hud && hud.querySelector('.v3-stats');
      if (el) el.textContent = `${idle ? 'idle' : V3.stats.fps + ' fps'} · ${(V3.stats.tris / 1000).toFixed(0)}k triangles`;
    }
  }

  let threeLoading = null;
  function loadThree() {
    if (!threeLoading) {
      threeLoading = (async () => {
        try {
          THREE = await import(new URL('js/vendor/three.module.min.js', document.baseURI).href);
        } catch (e) {
          THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
        }
        V3.THREE = THREE;
      })();
    }
    return threeLoading;
  }
  V3.WINDOWS = WINDOWS;

  // A small turntable view of one building (the Building Designer's live preview).
  // set(building, {street}) takes a building with .resolved filled in, standing on flat ground.
  // The turntable both designer previews stand on: a sky-blue scene with sky light and a sun, a
  // camera orbiting view.mid at view.radius * o.dist * view.zoom (drag turns it, the wheel zooms),
  // drawn only when something asked for it (view.need). o: {ground, hemi, sunK, sunAt, fov, near,
  // far, yaw, pitch, pitchMin, dist}. Returns {rn, sc, view, kill()}; kill stops the loop and
  // gives the WebGL context back (the owner disposes its own meshes and materials first).
  function turntable(el, o) {
    const rn = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    rn.domElement.className = 'dz-canvas3d';
    el.append(rn.domElement);
    const sc = new THREE.Scene();
    sc.background = new THREE.Color(0x9fc4e8);
    sc.add(new THREE.HemisphereLight(0xdfeeff, o.ground, o.hemi));
    const sun = new THREE.DirectionalLight(0xfff2dd, o.sunK);
    sun.position.set(...o.sunAt);
    sc.add(sun);
    const cm = new THREE.PerspectiveCamera(o.fov, 1, o.near, o.far);
    const view = { need: true, dead: false, yaw: o.yaw, pitch: o.pitch, zoom: 1, radius: o.radius, mid: o.mid };
    let drag = null;
    rn.domElement.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY };
      rn.domElement.setPointerCapture(e.pointerId);
    });
    rn.domElement.addEventListener('pointercancel', () => (drag = null));
    rn.domElement.addEventListener('lostpointercapture', () => (drag = null));
    rn.domElement.addEventListener('pointermove', (e) => {
      if (!drag) return;
      view.yaw -= (e.clientX - drag.x) * 0.01;
      view.pitch = U.clamp(view.pitch + (e.clientY - drag.y) * 0.007, o.pitchMin, 1.45);
      drag = { x: e.clientX, y: e.clientY };
      view.need = true;
    });
    rn.domElement.addEventListener('pointerup', () => (drag = null));
    rn.domElement.addEventListener('wheel', (e) => {
      e.preventDefault();
      view.zoom = U.clamp(view.zoom * (e.deltaY > 0 ? 1.12 : 0.89), 0.35, 4);
      view.need = true;
    }, { passive: false });
    (function loop() {
      if (view.dead) return;
      requestAnimationFrame(loop);
      if (!el.isConnected) return; // not on screen right now; the owner calls dispose() when done
      const w = Math.max(1, el.clientWidth), hh = Math.max(1, el.clientHeight);
      if (rn.domElement.width !== Math.round(w * rn.getPixelRatio()) || rn.domElement.height !== Math.round(hh * rn.getPixelRatio())) {
        rn.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        rn.setSize(w, hh, true);
        cm.aspect = w / hh;
        cm.updateProjectionMatrix();
        view.need = true;
      }
      if (!view.need) return;
      view.need = false;
      const d = view.radius * o.dist * view.zoom, mid = view.mid, yaw = view.yaw, pitch = view.pitch;
      cm.position.set(mid[0] + Math.sin(yaw) * Math.cos(pitch) * d, mid[1] + Math.sin(pitch) * d, mid[2] + Math.cos(yaw) * Math.cos(pitch) * d);
      cm.lookAt(mid[0], mid[1], mid[2]);
      rn.render(sc, cm);
    })();
    const kill = () => {
      view.dead = true;
      rn.dispose();
      rn.forceContextLoss(); // give the context back now, not when the browser gets round to it
      rn.domElement.remove();
    };
    return { rn, sc, view, kill };
  }
  V3.preview = async function (el) {
    await loadThree();
    const { rn, sc, view, kill } = turntable(el, { ground: 0x6b6253, hemi: 1.5, sunK: 2.2, sunAt: [-0.5, 1, 0.6], fov: 38, near: 0.5, far: 3000, yaw: 0.62, pitch: 0.36, pitchMin: 0.04, dist: 3.1, radius: 20, mid: [0, 4, 0] });
    const mB = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: sheetTexture(), normalMap: sheetNormal(), normalScale: new THREE.Vector2(1.1, 1.1) }), mW = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    windowDetail(mW, true);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshLambertMaterial({ color: 0x6f8f5a }));
    lawn.rotation.x = -Math.PI / 2;
    sc.add(lawn);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(800, 8), new THREE.MeshLambertMaterial({ color: 0x4a4d55 }));
    road.rotation.x = -Math.PI / 2;
    road.visible = false;
    sc.add(road);
    let mesh = null, inst = null;
    const info = { tris: 0, windows: 0 };
    // the chosen wall: a see-through blue sheet just outside it, with a bright frame
    const markMat = new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
    const markLine = new THREE.LineBasicMaterial({ color: 0x4da3ff, depthTest: false });
    let mark = null;
    const api = {
      info, canvas: rn.domElement,
      // mark({a: [x, y], b: [x, y], z0, z1}) in map metres, or null to clear
      mark(m) {
        if (mark) {
          sc.remove(mark);
          mark.traverse((o) => o.geometry && o.geometry.dispose());
          mark = null;
        }
        view.need = true;
        if (!m) return;
        // (m.pts, when given: the wall's corners along a curve, each run marked just outside itself)
        const run = m.pts && m.pts.length > 1 ? m.pts : [m.a, m.b], lo = [], hi = [], tris = [];
        for (let k = 0; k + 1 < run.length; k++) {
          const a = run[k], b = run[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = ((b[1] - a[1]) / l) * 0.25, ny = (-(b[0] - a[0]) / l) * 0.25;
          const P3 = (p, z) => new THREE.Vector3(p[0] + nx, z, -(p[1] + ny));
          const c = [P3(a, m.z0), P3(b, m.z0), P3(b, m.z1), P3(a, m.z1)];
          tris.push(c[0], c[1], c[2], c[0], c[2], c[3]);
          lo.push(c[0], c[1]);
          hi.push(c[3], c[2]);
        }
        const g = new THREE.BufferGeometry().setFromPoints(tris);
        mark = new THREE.Group();
        mark.add(new THREE.Mesh(g, markMat), new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([...lo, ...hi.reverse()]), markLine));
        mark.renderOrder = 5;
        sc.add(mark);
      },
      // turn the camera to look at a wall whose outward normal (map x, y) is given, from a little to one side
      face(nx, ny) {
        view.yaw = Math.atan2(nx, -ny) + 0.4;
        view.need = true;
      },
      set(b, opts) {
        if (mesh) {
          sc.remove(mesh, inst);
          mesh.geometry.dispose();
          inst.dispose();
          mesh = inst = null;
        }
        road.visible = false;
        info.tris = info.windows = 0;
        view.need = true;
        if (!b || !b.resolved || b.resolved.footprint.length < 3) return;
        const geo = new Geo(false, true), wins = [];
        flatGround = 0; // (steps down from a raised door, a detached part's footing)
        try {
          addBuilding(geo, wins, b, 0);
        } finally {
          flatGround = null;
        }
        mesh = new THREE.Mesh(geo.build(), mB);
        inst = windowMesh(wins, mW);
        inst.frustumCulled = false;
        sc.add(mesh, inst);
        mesh.geometry.computeBoundingBox();
        const bb = mesh.geometry.boundingBox;
        view.mid = [(bb.min.x + bb.max.x) / 2, Math.max(2, bb.max.y / 2), (bb.min.z + bb.max.z) / 2];
        view.radius = Math.max(8, Math.hypot(bb.max.x - bb.min.x, bb.max.y, bb.max.z - bb.min.z) / 2);
        info.tris = geo.count;
        info.windows = wins.length;
        if (opts && opts.street != null) {
          road.visible = true;
          road.position.set(0, 0.03, -(opts.street - 5));
        }
      },
      dispose() {
        api.set(null);
        api.mark(null);
        // this preview's own materials and shapes (the sheet textures are shared: left alone)
        for (const o of [mB, mW, markMat, markLine, lawn.material, road.material]) o.dispose();
        lawn.geometry.dispose();
        road.geometry.dispose();
        kill();
      },
    };
    return api;
  };

  // A small turntable view of one custom vehicle design (the Vehicle Designer's live preview).
  // set(vd, {paint, interior, paint2}) takes a design record (or its parts via MB.vehicleDesigns).
  // set(fn) instead calls fn({solid, glass, paint, chrome}) to fill the sinks itself (the Person
  // Builder). opts: {minRadius, yaw, pitch} for smaller things than cars.
  V3.vehiclePreview = async function (el, opts) {
    opts = opts || {};
    await loadThree();
    const { rn, sc, view, kill } = turntable(el, { ground: 0x5a5346, hemi: 1.35, sunK: 2.4, sunAt: [-0.6, 1, 0.5], fov: 40, near: 0.1, far: 2000, yaw: opts.yaw != null ? opts.yaw : 0.9, pitch: opts.pitch != null ? opts.pitch : 0.3, pitchMin: 0.02, dist: 3.9, radius: 3, mid: [0, 0.8, 0] });
    const mPaint = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.34, side: THREE.DoubleSide });
    const mChrome = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.2, side: THREE.DoubleSide });
    const mSolid = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.85, side: THREE.DoubleSide });
    const mGlass = new THREE.MeshStandardMaterial({ color: 0x14202a, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshLambertMaterial({ color: 0x6f8f5a }));
    lawn.rotation.x = -Math.PI / 2;
    sc.add(lawn);
    let meshes = [];
    const info = { tris: 0 };
    let obj = null; // a ready-made object shown instead (setObject): {object3d, dispose()}
    const dropObj = () => { if (obj) { sc.remove(obj.object3d); if (obj.dispose) obj.dispose(); obj = null; } };
    const api = {
      info, canvas: rn.domElement, THREE,
      redraw() { view.need = true; },
      // show a ready-made three.js object (e.g. a textured person); the preview owns it after this
      setObject(o3, owner) {
        api.set(null);
        if (!o3) return;
        obj = { object3d: o3, dispose: owner && owner.dispose };
        sc.add(o3);
        info.tris = (owner && owner.count) || 0;
        const bb = new THREE.Box3().setFromObject(o3);
        view.mid = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2];
        view.radius = Math.max(opts.minRadius || 1.5, bb.getSize(new THREE.Vector3()).length() / 2);
        view.need = true;
      },
      set(vd, paints) {
        dropObj();
        for (const m of meshes) { sc.remove(m); m.geometry.dispose(); }
        meshes = [];
        info.tris = 0;
        view.need = true;
        if (!vd || (typeof vd !== 'function' && !MB.vehicleDesigns)) return;
        const solid = new Geo(), glass = new Geo(), paint = new Geo(), chrome = new Geo();
        if (typeof vd === 'function') vd({ solid, glass, paint, chrome });
        else {
          const pal = vehPal((paints && paints.paint) || vd.paint || '#b8322a', (paints && paints.interior) || '#2a2a2c', (paints && paints.paint2) || undefined);
          MB.vehicleDesigns.emit(vd, { solid, glass, paint, chrome }, pal, { x: 0, y: 0, z: 0, ang: 0, s: 1 });
        }
        for (const [g, mat] of [[solid, mSolid], [paint, mPaint], [chrome, mChrome], [glass, mGlass]]) {
          if (!g.count) continue;
          const mesh = new THREE.Mesh(g.build(), mat);
          sc.add(mesh);
          meshes.push(mesh);
          info.tris += g.count;
        }
        if (meshes.length) {
          const bb = new THREE.Box3();
          for (const m of meshes) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); }
          view.mid = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2];
          view.radius = Math.max(opts.minRadius || 1.5, Math.hypot(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) / 2);
        }
      },
      dispose() {
        api.set(null);
        for (const m of [mPaint, mChrome, mSolid, mGlass, lawn.material]) m.dispose();
        lawn.geometry.dispose();
        kill();
      },
    };
    return api;
  };

  // ---- look: sun, shadows, sky, water and soft corner shading -------------------------------

  // What the picture looks like, kept between visits: time of day and whether the costlier
  // effects (shadows, corner shading) are on.
  const look = { hour: 15, quality: 'high' };
  try {
    const saved = JSON.parse(localStorage.getItem('mb.v3.look') || '{}');
    if (typeof saved.hour === 'number' && saved.hour >= 6 && saved.hour <= 19) look.hour = saved.hour;
    if (saved.quality === 'low' || saved.quality === 'high') look.quality = saved.quality;
  } catch (e) { /* first visit */ }
  const saveLook = () => localStorage.setItem('mb.v3.look', JSON.stringify(look));
  V3.look = look;
  let sun = null, hemi = null, skyMesh = null, post = null, heightTex = null;
  const U3 = { uSea: { value: 0 } }; // uniforms shared by the sky, the water, the ground and the lights
  let shadeGroup = null;
  // The patch under a tree, soft-edged (a round fade, no rim) and neutral dark. With sun shadows on
  // (uShadows 1) it shrinks to the foot of the trunk, where grass really is shaded and worn; with
  // them off it is the tree's whole shadow, pushed away from the sun and drawn out as the sun gets
  // low. The disc is one crown-sized circle per tree; all of this is done to it in the shader.
  function treeShadeMat() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.45, '#bbb');
    gr.addColorStop(1, '#000');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, 64, 64);
    const fade = new THREE.CanvasTexture(cv);
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: fade, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSun = U3.uSun;
      sh.uniforms.uShadows = U3.uShadows;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun; uniform float uShadows; varying float vShK;').replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec2 sd = normalize(uSun.xz + vec2(1e-5)), p = transformed.xz;
          float cot = clamp(length(uSun.xz) / max(uSun.y, 0.05), 0.0, 3.0);
          // stand-in: drawn out along the sun's line and moved off away from it
          vec2 ps = p + sd * dot(p, sd) * cot * 0.6 - sd * (0.25 + cot * 1.25);
          transformed.xz = mix(ps, p * 0.3, uShadows);
          vShK = mix(1.0, 0.7, uShadows);
        }`)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShK;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= vShK;')
    };
    return m;
  }
  // Leaves let light through: in the shadow picture each crown is full of small holes, so trees
  // throw a dappled shadow rather than a solid blob. The holes come from the world position (no
  // data), are about a hand to a forearm across, and close up as the shadow picture gets coarse
  // (far views), where they would only flicker.
  // Inside the close-up radius (js/closeup.js: uClose = camera x, -y, radius) the close level draws
  // its own version of a tree: the middle one folds to a point there.
  // Only trees the close level has a model for (aClose = 1) give way; over the last CLOSE_BAND
  // metres of the radius the two cross-fade (vCloseF, a screen-door dither), so nothing pops.
  const CLOSE_BAND = 10;
  const CLOSE_CUT = `vCloseF = 1.0;
    #ifdef USE_INSTANCING
    if (uClose.z > 0.0 && aClose > 0.5) {
      vCloseF = smoothstep(uClose.z - ${CLOSE_BAND.toFixed(1)}, uClose.z, distance(instanceMatrix[3].xz, uClose.xy));
      if (vCloseF <= 0.0) transformed = vec3(0.0);
    }
    #endif`;
  const CLOSE_DECL = 'uniform vec3 uClose; attribute float aClose; varying float vCloseF;';
  const DITHER = 'float closeDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }';
  V3.CLOSE_BAND = CLOSE_BAND;
  // Garden plants (one merged mesh) give way the same way, by the anchor each corner carries.
  function plantCloseMat(m, dither) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uClose = U3.uClose;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uClose; attribute vec2 anchor; varying float vCloseF;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vCloseF = 1.0;
        if (uClose.z > 0.0 && anchor.x < 1e6) {
          vCloseF = smoothstep(uClose.z - ${CLOSE_BAND.toFixed(1)}, uClose.z, distance(anchor, uClose.xy));
          if (vCloseF <= 0.0) transformed = vec3(0.0);
        }`);
      if (dither) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCloseF;\n' + DITHER).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCloseF < 1.0 && closeDither() > vCloseF) discard;');
    };
    return m;
  }
  function leafDepthMat() {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTexel = U3.uShadowTexel;
      sh.uniforms.uClose = U3.uClose;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW; ' + CLOSE_DECL).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CLOSE_CUT).replace('#include <project_vertex>', `#include <project_vertex>
        {
          vec4 lw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            lw = instanceMatrix * lw;
          #endif
          vLW = (modelMatrix * lw).xyz;
        }`)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLW; uniform float uTexel;
        float lhash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float lnoise(vec3 x) {
          vec3 i = floor(x), f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(lhash(i), lhash(i + vec3(1, 0, 0)), f.x), mix(lhash(i + vec3(0, 1, 0)), lhash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(lhash(i + vec3(0, 0, 1)), lhash(i + vec3(1, 0, 1)), f.x), mix(lhash(i + vec3(0, 1, 1)), lhash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`).replace('void main() {', `void main() {
          {
            float open = 0.36 * (1.0 - smoothstep(0.08, 0.22, uTexel));
            float n = lnoise(vLW * 2.6) * 0.6 + lnoise(vLW * 6.1 + 3.7) * 0.4;
            if (n < open) discard;
          }`)
    };
    return m;
  }
  const waterMats = new Map();
  const SHADOW_MAP = 4096;

  const SKY_VS = `varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SKY_FS = `uniform vec3 uSun, uSunCol, uZenith, uHorizon; varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      vec3 col = mix(uHorizon, uZenith, pow(max(d.y, 0.0), 0.45));
      float s = max(dot(d, uSun), 0.0);
      col += uSunCol * (pow(s, 6.0) * 0.06 + pow(s, 180.0) * 0.3 + smoothstep(0.99955, 0.9998, s) * 6.0);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const WATER_VS = `varying vec3 vW;
    #include <fog_pars_vertex>
    void main() {
      vW = (modelMatrix * vec4(position, 1.0)).xyz;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  const WATER_FS = `uniform vec3 uSun, uSunCol, uZenith, uHorizon; uniform float uTime, uLight, uLevel, uHasHeight;
    uniform sampler2D uHeight; uniform vec4 uExt; varying vec3 vW;
    #include <fog_pars_fragment>
    void main() {
      vec2 p = vW.xz;
      vec3 toEye = cameraPosition - vW;
      float dist = length(toEye);
      vec3 v = toEye / dist;
      // ripples: a few crossing wave trains, flattened with distance so they never shimmer
      float calm = 1.0 / (1.0 + dist * 0.006);
      vec2 g = vec2(0.0);
      vec2 d1 = vec2(0.80, 0.60), d2 = vec2(-0.55, 0.83), d3 = vec2(0.28, -0.96), d4 = vec2(-0.93, -0.36);
      g += d1 * 0.050 * cos(dot(p, d1) * 0.35 + uTime * 0.9);
      g += d2 * 0.060 * cos(dot(p, d2) * 0.80 + uTime * 1.3);
      g += d3 * 0.070 * cos(dot(p, d3) * 1.90 + uTime * 1.9);
      g += d4 * 0.060 * cos(dot(p, d4) * 4.10 + uTime * 2.6);
      vec3 n = normalize(vec3(-g.x * calm, 1.0, -g.y * calm));
      if (v.y < 0.0) n = -n; // seen from below
      float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 refl = reflect(-v, n);
      vec3 skyCol = mix(uHorizon, uZenith, pow(max(refl.y, 0.0), 0.45));
      // how deep the water is here, from the height of the ground under it
      float depth = 8.0;
      if (uHasHeight > 0.5) {
        vec2 uv = (vec2(p.x, -p.y) - uExt.xy) * uExt.zw;
        depth = uLevel - texture2D(uHeight, clamp(uv, 0.0, 1.0)).r;
        float out2 = max(max(-uv.x, uv.x - 1.0), max(-uv.y, uv.y - 1.0));
        depth = mix(depth, 8.0, clamp(out2 * 8.0, 0.0, 1.0));
      }
      vec3 shallow = vec3(0.10, 0.36, 0.42), deep = vec3(0.03, 0.16, 0.30);
      vec3 body = mix(shallow, deep, smoothstep(0.0, 0.9, depth)) * uLight;
      vec3 col = mix(body, skyCol, fres);
      col += uSunCol * pow(max(dot(refl, uSun), 0.0), 260.0) * 1.6 * calm;
      // a soft pale edge where the water meets the shore
      float lap = 0.5 + 0.5 * sin(uTime * 0.8 + dot(p, vec2(0.21, 0.17)));
      float foam = (1.0 - smoothstep(0.0, 0.06 + 0.05 * lap, depth)) * step(0.0, depth);
      col = mix(col, vec3(0.86, 0.90, 0.90) * uLight, foam * 0.5);
      float alpha = max(mix(0.5, 0.95, smoothstep(0.0, 0.6, depth)), fres);
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`;
  const QUAD_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  // Soft shading where surfaces meet, worked out from the depth picture alone.
  const AO_FS = `uniform sampler2D tDepth; uniform mat4 uProj, uProjInv; uniform vec2 uPx; varying vec2 vUv;
    vec3 viewPos(vec2 uv) {
      vec4 c = uProjInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0);
      return c.xyz / c.w;
    }
    void main() {
      if (texture2D(tDepth, vUv).x >= 1.0) { gl_FragColor = vec4(1.0); return; }
      vec3 p = viewPos(vUv);
      vec3 r = viewPos(vUv + vec2(uPx.x, 0.0)), l = viewPos(vUv - vec2(uPx.x, 0.0));
      vec3 u = viewPos(vUv + vec2(0.0, uPx.y)), d = viewPos(vUv - vec2(0.0, uPx.y));
      vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l;
      vec3 dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
      vec3 n = normalize(cross(dx, dy));
      float dist = -p.z;
      float radius = clamp(dist * 0.03, 0.5, 7.0);
      float bias = radius * 0.04 + dist * dist * 0.0000004;
      vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
      vec3 b = cross(n, t);
      float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float a = ang + fi * 2.399963, hgt = (fi + 0.5) / 12.0, rr = sqrt(1.0 - hgt * hgt);
        vec3 dir = t * (cos(a) * rr) + b * (sin(a) * rr) + n * hgt;
        vec3 sp = p + dir * radius * mix(0.3, 1.0, fract(fi * 0.618 + ang));
        vec4 c = uProj * vec4(sp, 1.0);
        vec2 suv = c.xy / c.w * 0.5 + 0.5;
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
        float sz = viewPos(suv).z;
        float inRange = smoothstep(0.0, 1.0, radius / max(abs(p.z - sz), 0.0001));
        occ += (sz > sp.z + bias ? 1.0 : 0.0) * inRange;
      }
      float ao = 1.0 - occ / 12.0;
      ao = mix(ao, 1.0, smoothstep(1200.0, 2600.0, dist)); // too far for the depth picture to be trusted
      gl_FragColor = vec4(ao, ao, ao, 1.0);
    }`;
  // Final picture: the scene, darkened by the smoothed corner shading, then toned for the screen.
  const COMP_FS = `uniform sampler2D tColor, tAO, tDepth; uniform vec2 uAoPx; uniform float uNear, uFar, uStrength; varying vec2 vUv;
    float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    void main() {
      vec4 c = texture2D(tColor, vUv);
      float d0 = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;
      for (int x = -2; x < 2; x++) {
        for (int y = -2; y < 2; y++) {
          vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uAoPx;
          float w = max(0.02, 1.0 - min(1.0, abs(lin(texture2D(tDepth, uv).x) - d0) / (0.04 * d0)));
          sum += texture2D(tAO, uv).r * w;
          wsum += w;
        }
      }
      float ao = sum / wsum;
      gl_FragColor = vec4(c.rgb * mix(1.0, ao * ao, uStrength), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

  // Break up the smooth painted ground: patches of lusher and drier grass, fine mottling, rock
  // on steep faces and darker wet ground at the waterline. Colour only; the shape is untouched.
  function groundDetail(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uSea = U3.uSea;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vGW; uniform float uSea;
        float ghash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float gnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(ghash(i), ghash(i + vec2(1.0, 0.0)), f.x), mix(ghash(i + vec2(0.0, 1.0)), ghash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`).replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 gp = vGW.xz;
          float gh = vGW.y - uSea, gd = length(cameraPosition - vGW);
          vec3 gn = normalize(cross(dFdx(vGW), dFdy(vGW)));
          float nHuge = gnoise(gp * 0.0055 + 31.0);
          float nBig = gnoise(gp * 0.018) * 0.65 + gnoise(gp * 0.051 + 11.0) * 0.35;
          float nMid = gnoise(gp * 0.13 + 7.3), nMid2 = gnoise(gp * 0.09 + 23.7), nFine = gnoise(gp * 1.1 + 3.1);
          float fineK = 1.0 / (1.0 + gd * 0.012);
          vec3 c = diffuseColor.rgb;
          float grass = smoothstep(0.004, 0.02, c.g - max(c.r, c.b)) * step(0.0, gh);
          // fields drift between drier, straw-coloured ground and lusher, darker green over a few
          // hundred metres, with smaller patches of each inside
          float dry = clamp(smoothstep(0.5, 0.85, nHuge) * 0.5 + smoothstep(0.6, 0.88, nBig) * 0.55, 0.0, 1.0);
          float lush = clamp(smoothstep(0.55, 0.2, nHuge) * 0.5 + smoothstep(0.42, 0.12, nBig) * 0.55, 0.0, 1.0);
          c = mix(c, c * vec3(1.4, 1.18, 0.8), grass * dry * 0.6);
          c = mix(c, c * vec3(0.7, 0.9, 0.66), grass * lush * 0.6);
          // clover, weeds and thin spots: a little hue as well as light and dark
          c *= vec3(1.0 + (nMid2 - 0.5) * 0.22 * grass, 1.0 + (nMid - 0.5) * 0.10 * grass, 1.0);
          // the odd worn, bare patch
          float bare = grass * smoothstep(0.74, 0.9, gnoise(gp * 0.07 + 41.0) * 0.6 + nMid * 0.4) * (0.4 + 0.6 * dry);
          c = mix(c, vec3(0.15, 0.115, 0.075) * (0.85 + 0.3 * nFine), bare * 0.65);
          c *= 1.0 + (nMid - 0.5) * 0.22 + (nFine - 0.5) * 0.2 * fineK;
          float rock = smoothstep(0.82, 0.64, abs(gn.y)) * step(0.3, gh);
          c = mix(c, vec3(0.20, 0.19, 0.18) * (0.75 + 0.5 * nMid), rock);
          c *= mix(1.0, 0.74, smoothstep(0.3, 0.0, gh));
          diffuseColor.rgb = c;
        }`);
    };
  }
  // Leaves in clumps: light and dark patches about a metre across over every crown, from the
  // world position, so neighbouring trees never share a pattern. Trunks are dark enough not to show it.
  function treeShade(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uClose = U3.uClose;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; varying vec3 vTN; ' + CLOSE_DECL).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CLOSE_CUT + '\nvTW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vTW; varying vec3 vTN; varying float vCloseF; ${DITHER}
        float thash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float tnoise(vec3 x) {
          vec3 i = floor(x), f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(thash(i), thash(i + vec3(1, 0, 0)), f.x), mix(thash(i + vec3(0, 1, 0)), thash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(thash(i + vec3(0, 0, 1)), thash(i + vec3(1, 0, 1)), f.x), mix(thash(i + vec3(0, 1, 1)), thash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`).replace('#include <color_fragment>', `#include <color_fragment>
        if (vCloseF < 1.0 && closeDither() > vCloseF) discard;
        {
          float td = length(cameraPosition - vTW), k = 1.0 / (1.0 + td * 0.01);
          float clump = tnoise(vTW * 0.9) * 0.65 + tnoise(vTW * 2.3 + 7.0) * 0.35;
          diffuseColor.rgb *= 1.0 + (clump - 0.5) * 0.5 * k;
        }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          // leaves let light through: a crown's underside glows with sky light instead of going
          // black under the brown ground half of the hemisphere light (trunks are thin; they barely show it)
          float under = clamp(-normalize(vTN).y, 0.0, 1.0);
          reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.55 * under + 0.15) * vec3(0.85, 0.95, 1.0);
        }`);
    };
  }
  // Weathering on walls and roofs, all from where the pixel is, so it costs no data: walls darken
  // and warm toward the ground (splash-back, grime), and big soft patches keep two walls of the
  // same paint from matching exactly; pitched roofs get faint streaks running down the slope and
  // blotches of weathering, flat roofs stains.
  function buildingDetail(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uHeight = U3.uHeight;
      sh.uniforms.uHasHeight = U3.uHasHeight;
      sh.uniforms.uExt = U3.uExt;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBW; varying vec3 vBN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBW = (modelMatrix * vec4(transformed, 1.0)).xyz; vBN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vBW; varying vec3 vBN; uniform sampler2D uHeight; uniform float uHasHeight; uniform vec4 uExt;
        float bhash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float bnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(bhash(i), bhash(i + vec2(1.0, 0.0)), f.x), mix(bhash(i + vec2(0.0, 1.0)), bhash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`).replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 c = diffuseColor.rgb, n = normalize(vBN);
          float ny = abs(n.y), bd = length(cameraPosition - vBW), k = 1.0 / (1.0 + bd * 0.006);
          if (ny < 0.3) {
            // a wall: along-the-wall coordinate from whichever way it faces
            float u = abs(n.x) > abs(n.z) ? vBW.z : vBW.x;
            float blot = bnoise(vec2(u, vBW.y) * 0.22) * 0.6 + bnoise(vec2(u, vBW.y) * 0.7 + 3.0) * 0.4;
            c *= 1.0 + (blot - 0.5) * 0.14;
            if (uHasHeight > 0.5) {
              vec2 huv = vec2((vBW.x - uExt.x) * uExt.z, (-vBW.z - uExt.y) * uExt.w);
              float above = vBW.y - texture2D(uHeight, clamp(huv, 0.0, 1.0)).r;
              float grime = smoothstep(1.4, 0.05, above) * (0.75 + 0.5 * bnoise(vec2(u * 1.3, 0.0)));
              c = mix(c, c * vec3(0.62, 0.58, 0.52), clamp(grime, 0.0, 1.0) * 0.85);
            }
          } else if (ny < 0.985) {
            // a pitched roof: streaks run downhill, so they vary across the slope and barely along it
            vec2 dn = normalize(n.xz), p = vBW.xz;
            float across = dot(p, vec2(-dn.y, dn.x)), along = dot(p, dn);
            float streak = bnoise(vec2(across * 2.2, along * 0.12)) * 0.7 + bnoise(vec2(across * 6.0, along * 0.3) + 9.0) * 0.3;
            float blot = bnoise(p * 0.18 + 21.0);
            c *= 1.0 - smoothstep(0.45, 0.85, streak) * 0.18 * (0.4 + 0.6 * k) + (blot - 0.5) * 0.16;
            c = mix(c, c * vec3(1.02, 1.0, 0.9), smoothstep(0.6, 0.85, bnoise(p * 0.35 + 4.0)) * 0.5);
          } else {
            // a flat roof: ponding stains and patching
            float st = bnoise(vBW.xz * 0.15) * 0.6 + bnoise(vBW.xz * 0.5 + 2.0) * 0.4;
            c *= 1.0 + (st - 0.5) * 0.26;
          }
          diffuseColor.rgb = c;
        }`);
    };
  }
  // Rooms behind the glass ("interior mapping"). Nothing is modelled: for each pixel of a pane the
  // shader follows the line of sight through the glass into an imaginary box room and paints the
  // wall, floor or ceiling it lands on, with a few plain shapes for furniture, curtains or blinds
  // across some windows, the sky reflected at glancing angles, and lamps coming on as the sun
  // goes down. wi = (0 frame | 1 glass | 1.25 glass of a house's upstairs room | 1.5 glass door | 1.75 pair of glass doors | 2 plain door | 2.2 panelled | 2.4 panelled pair | 2.6 garage | 2.8 roll-up, a number unique to the window), wf = frame colour.
  function windowDetail(mat, studio) {
    mat.onBeforeCompile = (sh) => {
      // the Building Designer's preview has its own fixed daylight
      sh.uniforms.uSun = studio ? { value: new THREE.Vector3(0.4, 0.8, 0.45) } : U3.uSun;
      sh.uniforms.uZenith = studio ? { value: new THREE.Color(0x3b76c6) } : U3.uZenith;
      sh.uniforms.uHorizon = studio ? { value: new THREE.Color(0xc2d9ee) } : U3.uHorizon;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 wi;
        attribute vec3 wf;
        attribute vec3 wp;
        varying vec3 vWi; varying vec2 vWuv; varying vec2 vWs; varying vec3 vWv; varying vec3 vWf; varying vec3 vWp;`).replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            mat4 wm = modelMatrix * instanceMatrix;
          #else
            mat4 wm = modelMatrix;
          #endif
          vec3 wax = wm[0].xyz, way = wm[1].xyz, waz = normalize(wm[2].xyz);
          vWs = vec2(length(wax), length(way));
          vec3 wv = (wm * vec4(position, 1.0)).xyz - cameraPosition;
          vWv = vec3(dot(wv, wax) / vWs.x, dot(wv, way) / vWs.y, dot(wv, waz));
          vWuv = position.xy; vWi = wi; vWf = wf; vWp = wp;
        }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 uSun; uniform vec3 uZenith; uniform vec3 uHorizon;
        varying vec3 vWi; varying vec2 vWuv; varying vec2 vWs; varying vec3 vWv; varying vec3 vWf; varying vec3 vWp;
        float wh(float x) { return fract(sin(x * 91.345 + 3.17) * 47453.5453); }
        vec3 wbright(float x) { return 0.5 + 0.4 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
        // Japanese rooms: a split noren curtain over a doorway (x across from its middle, y up from the
        // floor; alpha 0 where it is not), brushed characters down a row of menu tags, produce colours
        vec4 jnoren(float x, float y, vec3 k) {
          if (abs(x) > 0.5 || y > 2.0) return vec4(0.0);
          if (y < 1.25) return vec4(0.12, 0.10, 0.08, 1.0);
          vec3 c = k;
          if (abs(fract((x + 0.5) / 0.3333) - 0.5) > 0.465) c = vec3(0.06);
          float r = length(vec2(x, y - 1.66));
          if (r < 0.12 && r > 0.08) c = vec3(0.92);
          return vec4(c, 1.0);
        }
        float jink(float x, float y, float s) {
          float f = fract(x / 0.16) - 0.5;
          return step(abs(f), 0.1) * step(0.42, wh(floor(y / 0.045) * 1.3 + floor(x / 0.16) * 2.7 + s));
        }
        vec3 jveg(float h) {
          return h < 0.2 ? vec3(0.80, 0.14, 0.10) : h < 0.4 ? vec3(0.95, 0.55, 0.12) : h < 0.6 ? vec3(0.30, 0.58, 0.16) : h < 0.8 ? vec3(0.93, 0.83, 0.22) : vec3(0.42, 0.16, 0.36);
        }
        // paint colours for the walls of a home
        vec3 wpal(float x) {
          x *= 9.0;
          return x < 1.0 ? vec3(0.74, 0.66, 0.52) : x < 2.0 ? vec3(0.52, 0.62, 0.68) : x < 3.0 ? vec3(0.62, 0.68, 0.55) : x < 4.0 ? vec3(0.76, 0.73, 0.70)
            : x < 5.0 ? vec3(0.78, 0.62, 0.58) : x < 6.0 ? vec3(0.80, 0.70, 0.42) : x < 7.0 ? vec3(0.68, 0.46, 0.38) : x < 8.0 ? vec3(0.32, 0.47, 0.49) : vec3(0.84, 0.82, 0.76);
        }`).replace('#include <color_fragment>', `#include <color_fragment>
        if (vWi.x > 0.5 && vWi.x < 1.9) {
          float gdoor = step(1.4, vWi.x), gpair = step(1.65, vWi.x);
          vec3 gk = diffuseColor.rgb;
          float sd = floor(vWi.y * 4096.0 + 0.5) * 0.0131; // whole steps: a value carried across a triangle is not exactly constant
          float h1 = wh(sd), h2 = wh(sd + 1.7), h3 = wh(sd + 3.1), h4 = wh(sd + 5.3), h5 = wh(sd + 7.9), h6 = wh(sd + 11.3);
          vec2 S = vWs, p = vWuv * S;
          vec3 d = normalize(vWv);
          d.z = -max(abs(d.z), 0.04);
          float dxs = abs(d.x) < 1e-4 ? 1e-4 : d.x, dys = abs(d.y) < 1e-4 ? 1e-4 : d.y;
          float tint = step(0.08, gk.b);                       // the paler glass of a curtain wall
          float big = max(step(2.3, max(S.x, S.y)), tint);     // shop fronts, offices, halls
          float night = smoothstep(0.34, 0.05, uSun.y);
          // what is behind the glass (the number the window carries; without one, big panes are offices)
          float use = floor(vWi.z + 0.0005), bv = fract(vWi.z) * 10.0;
          // a Japanese pack's rooms (roomUse): 18-27 shops and places to eat (trades 21-30 below), 28 an office
          float jpT = use > 17.5 && use < 29.5 ? use - 17.0 : 0.0, jpo = step(10.5, jpT);
          if (jpT > 0.5) use = jpo > 0.5 ? 2.0 : 1.0;
          // the American trades and places (roomUse's usRoom): 30-49 trades 31-50 below, 50 a cafe
          float usT = use > 29.5 && use < 50.5 ? use - 29.0 : 0.0;
          if (usT > 0.5) use = 1.0;
          // shops of one trade: 6 fast food, 7 restaurant, 9 shelves only (convenience store, pharmacy),
          // 10 coffee and donuts, 11 diner, 12 pizzeria
          // Northeast Colonial's trades: 13 antiques (trade 8), 14 boutique (clothes, 1), 15 marine supply (9),
          // 16 realtor (an office with listings in the window), 17 a banking hall (10)
          float realtor = step(15.5, use) * step(use, 16.5);
          float forceTrade = use > 16.5 ? 10.0 : use > 15.5 ? -1.0 : use > 14.5 ? 9.0 : use > 13.5 ? 1.0 : use > 12.5 ? 8.0 :
            use > 11.5 ? 7.0 : use > 10.5 ? 6.0 : use > 9.5 ? 5.0 : use > 8.5 ? 0.0 : use > 6.5 && use < 7.5 ? 4.0 : use > 5.5 && use < 6.5 ? 3.0 : -1.0;
          if (forceTrade > -0.5) use = 1.0;
          if (realtor > 0.5) use = 2.0;
          float ku = use > 7.5 ? 0.0 : use > 0.5 ? use : big * 2.0;   // 0 home 1 shop 2 office 3 warehouse 4 classroom 5 church
          float com = step(0.5, ku), gb = max(big, com);
          float hr = wh(sd + 17.3), hb = wh(sd + 19.1), hv = wh(floor(bv * 97.0 + 0.5) * 0.37 + 23.7);
          float hv2 = wh(hv * 13.7 + 5.3), hv3 = wh(hv * 7.1 + 2.9);   // more choices, the same for one building
          // which room of a home: 0 sitting room, 1 study, 2 kitchen, 3 dining room, 4 a chair and a plant;
          // upstairs in a house: 5 bed, 6 wardrobe, 7 a child's desk, 8 dresser (one in sixteen is a sitting room all the same)
          float bedroom = step(1.12, vWi.x) * (1.0 - gdoor) * step(wh(sd + 13.7), 0.9375);
          float rm = bedroom > 0.5 ? (hb < 0.52 ? 5.0 : hb < 0.66 ? 6.0 : hb < 0.84 ? 7.0 : 8.0) : (hr < 0.30 ? 0.0 : hr < 0.43 ? 1.0 : hr < 0.66 ? 2.0 : hr < 0.86 ? 3.0 : 4.0);
          float trade = hv < 0.4 ? 0.0 : hv < 0.65 ? 1.0 : 2.0;   // a shop sells off shelves, sells clothes, or is a cafe
          if (forceTrade > -0.5) trade = forceTrade;               // 3 fast food, 4 restaurant, 5 donuts, 6 diner, 7 pizzeria
          // Japan: 21 konbini, 22 ramen, 23 izakaya, 24 shokudo, 25 counter shop, 26 sake, 27 greengrocer,
          // 28 takeout, 29 pachinko, 30 karaoke
          if (jpT > 0.5 && jpo < 0.5) trade = 20.0 + jpT;
          // America: 31 salon, 32 nails, 33 cleaners, 34 liquor, 35 phones, 36 books, 37 takeout, 38 tax office,
          // 39 cards and party, 40 mattresses, 41 gallery, 42 fish market, 43 ice cream, 44 bar, 45 taqueria,
          // 46 banquet hall, 47 oyster bar, 48 casino, 49 theatre lobby, 50 hotel lobby; and a cafe
          if (usT > 0.5) trade = usT > 20.5 ? 2.0 : 30.0 + usT;
          float ut = trade - 30.0;
          float meet = step(0.84, hr);                           // an office window onto a meeting room
          // the room: side walls a little beyond the window, floor below the sill, a back wall
          float yF = -S.y * 0.5 - mix(0.85, 0.12, gb), yC = S.y * 0.5 + mix(0.32, 0.55, gb);
          if (ku > 2.5 && ku < 3.5) { yF -= 3.0 * step(S.y, 1.7); yC += 0.5; }   // a warehouse's high windows: the floor is far below
          if (ku > 4.5) yC += 1.2;
          float hw = S.x * 0.5 + mix(0.6 + h1 * 1.3, 2.6, gb), D = mix(3.2 + h2 * 1.8, 7.5, gb);
          big = com;
          float tx = ((d.x > 0.0 ? hw : -hw) - p.x) / dxs, ty = ((d.y > 0.0 ? yC : yF) - p.y) / dys, tz = -D / d.z;
          float t = min(tz, min(tx, ty));
          vec3 hp = vec3(p, 0.0) + d * t;
          vec3 wallC = wpal(h3);
          wallC = mix(wallC, wallC * 0.55 + 0.42, step(0.5, h1) * 0.6);
          if (ku > 0.5) wallC = ku < 1.5 ? mix(vec3(0.84, 0.83, 0.80), wbright(hv), 0.18) : ku < 2.5 ? vec3(0.74, 0.75, 0.74) : ku < 3.5 ? vec3(0.50, 0.50, 0.49) : ku < 4.5 ? mix(vec3(0.84, 0.80, 0.62), vec3(0.66, 0.78, 0.82), step(0.5, hv)) : vec3(0.80, 0.74, 0.64);
          // the colour of a place to eat: each picks one of its kind's
          vec3 dinerK = hv2 < 0.5 ? vec3(0.78, 0.18, 0.16) : vec3(0.20, 0.55, 0.55);   // a diner's vinyl and counter top
          vec3 brandK = hv < 0.33 ? vec3(0.95, 0.48, 0.16) : hv < 0.66 ? vec3(0.84, 0.30, 0.55) : vec3(0.50, 0.30, 0.20);   // a donut chain's colour
          if (jpo > 0.5) wallC = vec3(0.86, 0.86, 0.84);
          float jt = trade - 20.0;
          vec3 konK = hv < 0.33 ? (fract(hv * 9.0) < 0.5 ? vec3(0.95, 0.50, 0.12) : vec3(0.12, 0.55, 0.32)) : hv < 0.66 ? vec3(0.12, 0.30, 0.66) : vec3(0.16, 0.60, 0.30);   // the chain's colour
          vec3 jIndigo = hv2 < 0.6 ? vec3(0.12, 0.17, 0.32) : hv2 < 0.8 ? vec3(0.55, 0.14, 0.12) : vec3(0.82, 0.78, 0.66);   // the noren's dye
          if (ku > 0.5 && ku < 1.5 && trade > 2.5) {
            if (trade > 30.5) wallC = ut < 1.5 ? vec3(0.90, 0.88, 0.86) : ut < 2.5 ? vec3(0.93, 0.85, 0.87) : ut < 3.5 ? vec3(0.85, 0.86, 0.84) : ut < 4.5 ? vec3(0.80, 0.78, 0.74)
              : ut < 5.5 ? vec3(0.95, 0.95, 0.95) : ut < 6.5 ? vec3(0.52, 0.38, 0.26) : ut < 7.5 ? vec3(0.92, 0.90, 0.86) : ut < 8.5 ? vec3(0.84, 0.84, 0.80) : ut < 9.5 ? vec3(0.92, 0.86, 0.80)
              : ut < 10.5 ? vec3(0.82, 0.84, 0.88) : ut < 11.5 ? vec3(0.96, 0.96, 0.95) : ut < 12.5 ? vec3(0.88, 0.92, 0.93) : ut < 13.5 ? vec3(0.96, 0.88, 0.90) : ut < 14.5 ? vec3(0.28, 0.20, 0.14)
              : ut < 15.5 ? (hv < 0.33 ? vec3(0.92, 0.55, 0.20) : hv < 0.66 ? vec3(0.20, 0.62, 0.60) : vec3(0.95, 0.80, 0.30)) : ut < 16.5 ? vec3(0.62, 0.12, 0.10) : ut < 17.5 ? vec3(0.86, 0.84, 0.78)
              : ut < 18.5 ? vec3(0.36, 0.10, 0.16) : ut < 19.5 ? vec3(0.50, 0.12, 0.14) : vec3(0.82, 0.76, 0.62);
            else if (trade > 20.5) wallC = jt < 1.5 ? vec3(0.93, 0.93, 0.91) : jt < 2.5 ? vec3(0.88, 0.84, 0.74) : jt < 3.5 ? vec3(0.80, 0.72, 0.56) : jt < 4.5 ? vec3(0.86, 0.82, 0.72) : jt < 5.5 ? vec3(0.84, 0.78, 0.64)
              : jt < 6.5 ? vec3(0.36, 0.25, 0.15) : jt < 7.5 ? vec3(0.78, 0.76, 0.70) : jt < 8.5 ? vec3(0.90, 0.88, 0.84) : jt < 9.5 ? vec3(0.32, 0.10, 0.12) : vec3(0.18, 0.12, 0.28);
            else if (trade > 9.5) wallC = vec3(0.82, 0.79, 0.72);   // a banking hall: pale stone
            else if (trade > 8.5) wallC = hv < 0.5 ? vec3(0.22, 0.32, 0.46) : vec3(0.86, 0.87, 0.86);   // a marine supply: navy or white
            else if (trade > 7.5) wallC = hv < 0.33 ? vec3(0.30, 0.36, 0.30) : hv < 0.66 ? vec3(0.46, 0.24, 0.20) : vec3(0.62, 0.55, 0.42);   // antiques: green, oxblood or old gold
            else if (trade > 6.5) wallC = hv < 0.5 ? vec3(0.86, 0.78, 0.62) : vec3(0.72, 0.42, 0.30);   // a pizzeria: cream or terracotta
            else if (trade > 5.5) wallC = hv < 0.25 ? vec3(0.62, 0.82, 0.74) : hv < 0.5 ? vec3(0.93, 0.86, 0.58) : hv < 0.75 ? vec3(0.66, 0.78, 0.88) : vec3(0.92, 0.89, 0.82); // a diner: mint, butter, sky or cream
            else if (trade > 4.5) wallC = mix(vec3(0.93, 0.89, 0.82), brandK, 0.3);   // donuts: cream, warmed by the chain's colour
            else if (trade > 3.5) wallC = hv < 0.25 ? vec3(0.46, 0.20, 0.17) : hv < 0.5 ? vec3(0.26, 0.34, 0.28) : hv < 0.75 ? vec3(0.20, 0.24, 0.34) : vec3(0.62, 0.52, 0.38); // a restaurant: red, green, navy or tan
            else wallC = hv < 0.25 ? vec3(0.82, 0.24, 0.17) : hv < 0.5 ? vec3(0.93, 0.72, 0.24) : hv < 0.75 ? vec3(0.30, 0.52, 0.32) : vec3(0.86, 0.88, 0.90);   // fast food
          }
          float fx = (h5 - 0.5) * hw * 0.9, lx = fx + (h3 > 0.5 ? 1.25 : -1.25);
          float dado = (1.0 - com) * step(h5, 0.3);   // some homes have white panelling to chair height
          vec3 c;
          float glow = 0.0;
          if (tz <= tx && tz <= ty) {
            c = wallC;
            float by = hp.y - yF;
            if (ku < 0.5) {
              if (dado > 0.5 && by < 0.95) c = by > 0.90 ? vec3(0.93) : vec3(0.86, 0.85, 0.82);
              // a doorway, and a picture, a television or a child's posters on the back wall
              float dx0 = (h4 - 0.5) * hw * 1.2;
              if (abs(hp.x - dx0) < 0.46 && by < 2.05) c = wallC * 0.22;
              float px0 = dx0 + (h2 > 0.5 ? 1.5 : -1.5);
              vec2 pq = abs(vec2(hp.x - px0, by - 1.55));
              if (rm < 0.5 && h6 > 0.45) {
                if (pq.x < 0.62 && pq.y < 0.36) c = (pq.x > 0.58 || pq.y > 0.32) ? vec3(0.05) : vec3(0.09, 0.11, 0.15);
              } else if (rm > 6.5 && rm < 7.5) {
                float pi = floor((hp.x - px0) / 0.62 + 1.5);
                vec2 pp = abs(vec2(fract((hp.x - px0) / 0.62 + 0.5) - 0.5, (by - 1.6) / 0.72));
                if (pi > -0.5 && pi < 2.5 && pp.x < 0.38 && pp.y < 0.5) c = wbright(wh(pi * 3.3 + sd));
              } else if (pq.x < 0.42 && pq.y < 0.3) c = (pq.x > 0.36 || pq.y > 0.24) ? vec3(0.16, 0.12, 0.09) : mix(vec3(0.55, 0.42, 0.30), vec3(0.30, 0.42, 0.50), h6);
            } else if (ku < 1.5) {
              if (trade > 30.5) {
                float bay = fract(hp.x / 1.0) - 0.5, bi = floor(hp.x / 1.0);
                if (ut < 1.5) {
                  // a salon: a mirror at each station over a shelf of bottles, a basin at the end
                  if (abs(bay) < 0.38 && by > 1.0 && by < 1.9) c = abs(bay) > 0.35 || by < 1.03 || by > 1.87 ? vec3(0.15) : mix(vec3(0.62, 0.68, 0.74), vec3(0.85, 0.88, 0.90), (by - 1.0) / 0.9);
                  else if (abs(bay) < 0.4 && by > 0.92 && by < 1.0) c = by > 0.97 ? vec3(0.9) : wbright(wh(floor(hp.x / 0.06) * 1.7)) * 0.7;
                } else if (ut < 2.5) {
                  // a nail salon: the wall of polish, row on row of little bottles
                  if (by > 0.95 && by < 2.05) { float r = fract((by - 0.95) / 0.14), bq = fract(hp.x / 0.045) - 0.5; c = r < 0.12 ? vec3(0.95) : abs(bq) < 0.3 && r < 0.7 ? wbright(wh(floor(hp.x / 0.045) * 2.3 + floor(by / 0.14) * 1.1)) * 0.95 : c; }
                } else if (ut < 3.5) {
                  // the cleaners: a counter, and behind it the conveyor of clothes in their bags
                  if (by > 1.95 && by < 2.0) c = vec3(0.6);
                  else if (by > 0.95 && by < 1.95) { float gq = fract(hp.x / 0.14) - 0.5; if (abs(gq) < 0.44 && by > 1.05 + 0.25 * wh(floor(hp.x / 0.14))) c = mix(wbright(wh(floor(hp.x / 0.14) * 3.1)) * 0.6, vec3(0.88, 0.90, 0.94), 0.6); }
                  if (by < 1.0) c = by > 0.95 ? vec3(0.78, 0.74, 0.66) : vec3(0.40, 0.42, 0.46);
                } else if (ut < 4.5) {
                  // a liquor store: shelves of bottles, the cooler doors at one end
                  if (abs(hp.x - (hv - 0.5) * hw) < 1.3 && by < 2.0) { float cd = fract(hp.x / 0.66) - 0.5; c = abs(cd) > 0.46 || by < 0.12 ? vec3(0.2) : mix(wbright(wh(floor(hp.x / 0.08) + floor(by / 0.33) * 3.1)), vec3(0.9), 0.3); glow = 0.7; }
                  else if (by < 2.1) {
                    float sl = fract(by / 0.42), bk = wh(floor(hp.x / 0.09) * 1.3 + floor(by / 0.42) * 7.0), bq = fract(hp.x / 0.09) - 0.5;
                    c = sl < 0.07 ? vec3(0.6) : abs(bq) < (sl > 0.7 ? 0.12 : 0.34) && sl < 0.92 ? (bk < 0.4 ? vec3(0.45, 0.22, 0.06) : bk < 0.7 ? vec3(0.12, 0.25, 0.12) : vec3(0.82, 0.84, 0.80)) : vec3(0.55);
                    if (sl > 0.3 && sl < 0.5 && abs(bq) < 0.3) c = mix(vec3(0.92, 0.90, 0.84), vec3(0.15), step(0.6, bk));
                  }
                } else if (ut < 5.5) {
                  // a phone shop: a lit band, a wall of cases and chargers on hooks
                  if (by > 2.0 && by < 2.25) { c = vec3(0.96); glow = 0.8; }
                  else if (by > 0.9 && by < 1.95) { vec2 pq = abs(vec2(fract(hp.x / 0.16) - 0.5, fract(by / 0.2) - 0.5)); if (pq.x < 0.32 && pq.y < 0.38) c = wbright(wh(floor(hp.x / 0.16) * 1.9 + floor(by / 0.2) * 2.3)) * 0.8 + 0.1; }
                } else if (ut < 6.5) {
                  // a bookshop: bookcases to the ceiling, spines of every colour
                  float sl = fract(by / 0.36), sp = floor(hp.x / 0.035);
                  c = sl < 0.08 ? vec3(0.36, 0.25, 0.16) : sl < 0.72 + 0.2 * wh(sp * 1.3) ? mix(wbright(wh(sp * 2.1 + floor(by / 0.36) * 5.0)), vec3(0.3, 0.25, 0.2), 0.45) * (0.8 + 0.2 * step(0.15, fract(hp.x / 0.035))) : vec3(0.22, 0.16, 0.10);
                  if (fract(hp.x / 1.0) < 0.04) c = vec3(0.36, 0.25, 0.16);
                } else if (ut < 7.5 || (ut > 12.5 && ut < 13.5)) {
                  // takeout or ice cream: the counter, a lit menu board over it (ice cream: pastel), a drinks fridge
                  if (by < 1.0) c = by > 0.95 ? vec3(0.86) : (ut > 12.5 ? vec3(0.92, 0.70, 0.76) : vec3(0.70, 0.18, 0.14));
                  else if (by > 1.75 && by < 2.35) {
                    vec2 mq = abs(vec2(fract(hp.x / 1.3 + hv) - 0.5, (by - 2.05) / 0.6));
                    if (mq.x < 0.46 && mq.y < 0.46) { c = ut > 12.5 ? mix(vec3(0.98, 0.94, 0.96), vec3(0.55, 0.35, 0.42), step(0.6, fract(by * 9.0)) * step(0.3, wh(floor(by * 9.0) + floor(hp.x / 1.3)))) : mix(vec3(0.08), vec3(0.98, 0.92, 0.7), step(0.62, fract(by * 9.0)) * step(0.35, wh(floor(by * 9.0) * 1.7 + floor(hp.x * 3.0)))); glow = 1.0; }
                  } else if (abs(hp.x - (hv - 0.5) * hw) < 0.4 && by < 1.9) { c = abs(fract(hp.x / 0.8 + 0.5) - 0.5) > 0.46 ? vec3(0.2) : mix(wbright(wh(floor(by / 0.3) * 3.0 + hv)), vec3(0.9), 0.3); glow = 0.6; }
                } else if (ut < 8.5) {
                  // a tax office: filing cabinets, a framed certificate, a calendar
                  if (by < 1.3 && abs(bay) < 0.4) c = abs(by - 0.65) < 0.01 || abs(bay) > 0.39 ? vec3(0.4) : vec3(0.58, 0.60, 0.60);
                  vec2 fq = abs(vec2(hp.x - (hv - 0.5) * hw * 0.6, by - 1.65));
                  if (fq.x < 0.25 && fq.y < 0.19) c = fq.x > 0.22 || fq.y > 0.16 ? vec3(0.25, 0.2, 0.12) : vec3(0.95, 0.93, 0.86);
                } else if (ut < 9.5) {
                  // cards and party: racks of cards, bunches of balloons over them
                  if (by > 0.5 && by < 1.8) { vec2 cq = abs(vec2(fract(hp.x / 0.14) - 0.5, fract(by / 0.18) - 0.5)); c = cq.x < 0.4 && cq.y < 0.42 ? mix(wbright(wh(floor(hp.x / 0.14) * 1.3 + floor(by / 0.18) * 2.9)), vec3(0.95), 0.45) : vec3(0.8); }
                  float bl = length(vec2(fract(hp.x / 0.3) - 0.5, (by - 2.1) / 0.3) * vec2(0.3, 0.3));
                  if (by > 1.95 && bl < 0.11) c = wbright(wh(floor(hp.x / 0.3) * 4.1)) * 1.1;
                } else if (ut < 10.5) {
                  // a mattress store: a long banner of the sale along the wall
                  if (by > 1.7 && by < 2.2) c = mix(vec3(0.15, 0.30, 0.65), vec3(0.98), step(0.6, fract(by * 6.0)) * step(abs(fract(hp.x / 3.0) - 0.5), 0.3));
                } else if (ut < 11.5) {
                  // a gallery: pictures spaced along white walls, each under its spot
                  float pq = fract(hp.x / 2.2 + hv) - 0.5, pw = 0.3 + 0.25 * wh(floor(hp.x / 2.2 + hv)), ph = 0.35 + 0.25 * wh(floor(hp.x / 2.2 + hv) + 3.0);
                  if (abs(pq) * 2.2 < pw && abs(by - 1.55) < ph) c = abs(pq) * 2.2 > pw - 0.04 || abs(by - 1.55) > ph - 0.04 ? vec3(0.12) : mix(wbright(wh(floor(hp.x / 0.2) + floor(by / 0.2) * 3.0 + floor(hp.x / 2.2))), vec3(0.6), 0.25);
                  float spot = smoothstep(0.7, 0.0, length(vec2(pq * 2.2, (by - 1.7) * 0.6)));
                  c *= 1.0 + 0.35 * spot;
                } else if (ut < 12.5 || (ut > 16.5 && ut < 17.5)) {
                  // a fish market or oyster bar: white tiles, a chalkboard of the day's prices
                  c = vec3(0.92, 0.94, 0.94) * (0.9 + 0.1 * step(0.06, fract(by / 0.15)) * step(0.06, fract(hp.x / 0.15)));
                  vec2 bq = abs(vec2(hp.x - (hv - 0.5) * hw * 0.5, by - 1.9));
                  if (bq.x < 0.8 && bq.y < 0.35) c = bq.x > 0.76 || bq.y > 0.31 ? vec3(0.4, 0.3, 0.18) : vec3(0.12, 0.14, 0.13) + 0.6 * step(0.65, fract(by * 10.0)) * step(0.4, wh(floor(by * 10.0) + floor(hp.x * 4.0)));
                  if (by < 1.0) c = ut > 16.5 ? (by > 0.95 ? vec3(0.90, 0.90, 0.88) : vec3(0.30, 0.22, 0.14)) : vec3(0.75, 0.77, 0.78);
                } else if (ut < 14.5) {
                  // a bar: the back bar's mirror and lit shelves of bottles, neon signs in the window side
                  if (by < 1.0) c = by > 0.95 ? vec3(0.45, 0.30, 0.15) : vec3(0.22, 0.15, 0.09);
                  else if (by < 2.0) {
                    float sl = fract((by - 1.0) / 0.33), bq = fract(hp.x / 0.1) - 0.5, bk = wh(floor(hp.x / 0.1) * 1.7 + floor(by / 0.33) * 2.0);
                    c = sl < 0.08 ? vec3(0.55, 0.45, 0.3) : abs(bq) < (sl > 0.72 ? 0.12 : 0.32) && sl < 0.9 ? (bk < 0.4 ? vec3(0.55, 0.30, 0.08) : bk < 0.7 ? vec3(0.15, 0.32, 0.18) : vec3(0.85, 0.85, 0.82)) : vec3(0.30, 0.32, 0.34);
                    glow = 0.3;
                  }
                  vec2 nq = vec2(hp.x - (hv - 0.5) * hw, by - 2.2);
                  float nr = abs(length(nq * vec2(1.0, 1.6)) - 0.2);
                  if (nr < 0.025) { c = hv2 < 0.5 ? vec3(1.0, 0.3, 0.25) : vec3(0.3, 0.7, 1.0); glow = 1.0; }
                } else if (ut < 15.5) {
                  // a taquería: the big lit menu with its pictures, strings of papel picado over the room
                  if (by < 1.0) c = by > 0.95 ? vec3(0.9) : vec3(0.85, 0.75, 0.55) * (0.85 + 0.15 * step(0.5, fract(hp.x / 0.15) + fract(by / 0.15)));
                  else if (by > 1.6 && by < 2.25) {
                    vec2 mq = abs(vec2(fract(hp.x / 0.9 + hv) - 0.5, (by - 1.93) / 0.65));
                    if (mq.x < 0.45 && mq.y < 0.46) { float dr = length(vec2((fract(hp.x / 0.9 + hv) - 0.5) * 0.9, by - 2.0)); c = dr < 0.16 ? mix(vec3(0.85, 0.6, 0.25), vec3(0.4, 0.55, 0.2), wh(floor(hp.x / 0.04) + floor(by / 0.04))) : by < 1.75 ? vec3(0.1) : vec3(0.98, 0.96, 0.9); glow = 1.0; }
                  }
                  if (by > 2.35 && by < 2.5) { float fl = fract(hp.x / 0.22); if (fl < 0.8 && by > 2.5 - 0.15 * (1.0 - abs(fl - 0.4) / 0.4)) c = wbright(wh(floor(hp.x / 0.22) * 2.7)); }
                } else if (ut < 16.5) {
                  // a banquet hall: red walls, gold panels, round lanterns hung over the room
                  vec2 gq = abs(vec2(fract(hp.x / 1.6) - 0.5, (by - 1.5) / 0.9));
                  if (gq.x < 0.32 && gq.y < 0.5) c = gq.x > 0.29 || gq.y > 0.46 ? vec3(0.85, 0.65, 0.2) : vec3(0.70, 0.18, 0.12) + 0.2 * step(0.75, wh(floor(hp.x / 0.1) + floor(by / 0.1) * 3.0)) * vec3(1.0, 0.7, 0.2);
                  float lx = (fract(hp.x / 2.0 + hv) - 0.5) * 2.0, ly = by - 2.25;
                  if (lx * lx + ly * ly < 0.03) { c = vec3(0.95, 0.25, 0.12); if (abs(ly) > 0.15) c = vec3(0.85, 0.65, 0.2); glow = 1.0; }
                } else if (ut < 18.5) {
                  // a casino floor: tall lit slot machines along the wall, lights over them
                  float mc = fract(hp.x / 0.62) - 0.5;
                  if (by > 0.6 && by < 2.0) {
                    if (abs(mc) > 0.44) c = vec3(0.72, 0.62, 0.40);
                    else { c = by > 1.45 ? pow(wbright(wh(floor(hp.x / 0.62) * 3.3)), vec3(2.0)) * 1.3 : by > 1.0 ? vec3(0.08, 0.10, 0.20) + 0.6 * step(0.5, fract(by * 6.0 + hp.x * 3.0)) * wbright(hv + by) : vec3(0.75, 0.70, 0.55); glow = step(1.0, by); }
                  } else if (by > 2.1 && by < 2.3) { c = vec3(1.0, 0.82, 0.4); glow = step(0.5, fract(hp.x / 0.25)); }
                } else if (ut < 19.5) {
                  // a theatre lobby: the lit concession stand, its menu, posters in their frames either side
                  float cs = abs(hp.x - (hv - 0.5) * hw * 0.4);
                  if (cs < 1.8 && by < 1.05) { c = by > 0.98 ? vec3(0.85, 0.75, 0.5) : vec3(0.75, 0.15, 0.12); if (by > 0.2 && by < 0.9 && cs < 1.7) { c = vec3(0.95, 0.85, 0.55); glow = 0.8; } }
                  else if (cs < 1.8 && by > 1.75 && by < 2.25) { c = vec3(0.1) + 0.8 * step(0.6, fract(by * 8.0)) * step(0.4, wh(floor(by * 8.0) + floor(hp.x * 3.0))); glow = 1.0; }
                  else if (cs > 2.2) { vec2 pq = abs(vec2(fract(hp.x / 1.3) - 0.5, (by - 1.5) / 1.1)); if (pq.x < 0.32 && pq.y < 0.5) { c = pq.x > 0.29 || pq.y > 0.47 ? vec3(0.8, 0.65, 0.3) : wbright(wh(floor(hp.x / 1.3) * 2.3)) * 0.7; glow = 0.4; } }
                } else {
                  // a hotel lobby: the front desk in dark wood, a panel and the hotel's plaque behind it
                  float dk = abs(hp.x - (hv - 0.5) * hw * 0.5);
                  if (dk < 2.0 && by < 1.1) c = by > 1.05 ? vec3(0.85, 0.82, 0.76) : vec3(0.30, 0.20, 0.12) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.6)));
                  else if (dk < 1.6 && by > 1.4 && by < 2.3) { c = vec3(0.42, 0.30, 0.18) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.4))); if (dk < 0.5 && abs(by - 1.95) < 0.12) c = vec3(0.85, 0.7, 0.35); }
                  if (by > 0.0 && by < 0.12) c = vec3(0.3, 0.25, 0.2);
                }
              } else if (trade > 20.5) {
                float tgx = fract(hp.x / 0.16) - 0.5, ink = jink(hp.x, by, sd);
                if (jt < 1.5) {
                  // a konbini: the wall of lit drinks coolers, a band of the chain's colours over it
                  float cd = fract(hp.x / 0.66) - 0.5;
                  if (by < 2.0) {
                    if (abs(cd) > 0.46 || by < 0.12 || by > 1.94) c = vec3(0.20, 0.21, 0.22);
                    else {
                      float sl = fract((by - 0.12) / 0.33);
                      c = sl < 0.08 ? vec3(0.78) : mix(wbright(wh(floor(hp.x / 0.08) * 1.7 + floor((by - 0.12) / 0.33) * 3.1)), vec3(0.92), 0.2 + 0.35 * step(0.62, sl));
                      glow = 0.8;
                    }
                  } else if (by < 2.36) c = by < 2.12 ? konK : by < 2.24 ? vec3(0.95) : (hv < 0.33 ? vec3(0.85, 0.15, 0.14) : konK);
                } else if (jt < 2.5) {
                  // a ramen counter's kitchen: steel worktop, stock pots steaming on the range, a red band, wooden menu tags
                  if (by < 0.92) c = vec3(0.62, 0.63, 0.64) * (0.88 + 0.12 * step(0.5, fract(hp.x / 0.6)));
                  else if (by < 0.96) c = vec3(0.80);
                  else if (by < 1.75) {
                    c = vec3(0.86, 0.86, 0.84) * (0.9 + 0.1 * step(0.08, fract(by / 0.15)) * step(0.06, fract(hp.x / 0.15)));
                    float pc = fract(hp.x / 0.7 + hv) - 0.5;
                    if (abs(pc) < 0.2 && by < 1.36) c = vec3(0.50, 0.51, 0.53) * (0.75 + 0.35 * (1.0 - abs(pc) / 0.2));
                    if (abs(pc) < 0.26 && by > 1.36) c = mix(c, vec3(0.97), 0.45 * (1.0 - (by - 1.36) / 0.39));
                  } else if (by < 1.86) c = vec3(0.72, 0.12, 0.10);
                  else if (by < 2.32) c = abs(tgx) > 0.44 ? vec3(0.30, 0.20, 0.12) : ink > 0.5 && by > 1.93 && by < 2.26 ? vec3(0.08) : vec3(0.74, 0.58, 0.36);
                } else if (jt < 3.5) {
                  // an izakaya: dark timber to the counter, plaster above, a shelf of big sake bottles, paper menu tags, red lanterns
                  c = by < 1.0 ? vec3(0.30, 0.20, 0.12) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.2))) : wallC;
                  if (by > 1.22 && by < 1.25) c = vec3(0.28, 0.18, 0.10);
                  else if (by > 1.25 && by < 1.62) {
                    float bq = fract(hp.x / 0.14) - 0.5, bi = floor(hp.x / 0.14), bh = 1.52 + 0.08 * wh(bi);
                    if (abs(bq) < (by > bh - 0.1 ? 0.12 : 0.32) && by < bh) {
                      c = wh(bi * 1.9) < 0.6 ? vec3(0.10, 0.22, 0.12) : vec3(0.24, 0.13, 0.06);
                      if (by > 1.31 && by < 1.42 && abs(bq) < 0.3) c = mix(vec3(0.94, 0.92, 0.86), vec3(0.85, 0.20, 0.12), step(0.75, wh(bi * 2.3)));
                    }
                  }
                  if (by > 1.72 && by < 2.12 && abs(tgx) < 0.44) c = ink > 0.5 && by > 1.78 && by < 2.06 ? vec3(0.08) : vec3(0.95, 0.93, 0.87);
                  float lx = (fract(hp.x / 2.4 + hv) - 0.5) * 2.4, ly = by - 2.3;
                  if (lx * lx / 0.0256 + ly * ly / 0.0441 < 1.0) { c = vec3(0.92, 0.22, 0.12) * (0.85 + 0.15 * step(0.3, fract(by / 0.06))); if (abs(ly) > 0.17) c = vec3(0.1); glow = 1.0; }
                } else if (jt < 4.5) {
                  // a shokudo or soba house: wood wainscot, plaster, the noren over the kitchen door, wooden menu tags
                  c = by < 0.9 ? vec3(0.42, 0.30, 0.18) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.12))) : wallC;
                  vec4 nr = jnoren(hp.x - (hv - 0.5) * hw, by, jIndigo);
                  if (nr.a > 0.5) c = nr.rgb;
                  else if (by > 1.72 && by < 2.18 && abs(tgx) < 0.42) c = ink > 0.5 && by > 1.78 && by < 2.12 ? vec3(0.08) : vec3(0.70, 0.55, 0.34);
                } else if (jt < 5.5) {
                  // a counter shop: wooden shelves of boxes, tins and bags, the noren to the back room
                  if (by > 0.5 && by < 2.1) {
                    float sl = fract((by - 0.5) / 0.4), bx = fract(hp.x / 0.3) - 0.5;
                    c = sl < 0.1 ? vec3(0.45, 0.32, 0.20) : mix(vec3(0.82, 0.74, 0.58) * 0.7, wbright(wh(floor(hp.x / 0.3) * 2.1 + floor((by - 0.5) / 0.4) * 1.3 + sd)) * 0.8 + 0.15, step(sl, 0.8) * step(abs(bx), 0.4));
                  }
                  vec4 nr = jnoren(hp.x - (hv - 0.5) * hw, by, jIndigo);
                  if (nr.a > 0.5) c = nr.rgb;
                } else if (jt < 6.5) {
                  // sake and liquor: shelves to the ceiling of tall bottles, their labels white and red
                  if (by < 2.25) {
                    float sl = fract(by / 0.45), bi = floor(hp.x / 0.11) + floor(by / 0.45) * 7.0, bq = fract(hp.x / 0.11) - 0.5;
                    if (sl < 0.06) c = vec3(0.30, 0.20, 0.12);
                    else if (abs(bq) < (sl > 0.72 ? 0.12 : 0.34) && sl < 0.9 + 0.08 * wh(bi)) {
                      float bk = wh(bi * 1.3);
                      c = bk < 0.5 ? vec3(0.08, 0.20, 0.10) : bk < 0.8 ? vec3(0.25, 0.12, 0.05) : vec3(0.82, 0.84, 0.82);
                      if (sl > 0.25 && sl < 0.52 && abs(bq) < 0.3) c = mix(vec3(0.95, 0.93, 0.86), vec3(0.80, 0.15, 0.10), step(0.7, wh(bi * 2.1)));
                    }
                  }
                } else if (jt < 7.5) {
                  // a greengrocer: shelves of produce in boxes along the back
                  if (by < 1.8) {
                    float sl = fract(by / 0.45), bi = floor(hp.x / 0.4) + floor(by / 0.45) * 5.0;
                    c = sl < 0.08 ? vec3(0.5) : sl < 0.5 ? vec3(0.66, 0.52, 0.34) : jveg(wh(bi * 1.7 + sd)) * (0.75 + 0.25 * wh(floor(hp.x / 0.05) + floor(by / 0.05) * 3.0));
                  }
                } else if (jt < 8.5) {
                  // a takeout counter: the kitchen behind, a row of lit photo menus over it
                  if (by < 1.0) c = by > 0.95 ? vec3(0.86) : vec3(0.56, 0.57, 0.59);
                  else if (by < 1.75) c = vec3(0.68, 0.69, 0.70) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.9)));
                  else if (by < 2.32) {
                    vec2 mq = abs(vec2(fract(hp.x / 0.55) - 0.5, (by - 2.03) / 0.5));
                    if (mq.x < 0.45 && mq.y < 0.45) {
                      float mi = floor(hp.x / 0.55), dr = length(vec2((fract(hp.x / 0.55) - 0.5) * 0.55, by - 2.08));
                      vec3 food = wh(mi * 1.3 + sd) < 0.5 ? vec3(0.85, 0.55, 0.22) : wh(mi * 1.3 + sd) < 0.8 ? vec3(0.70, 0.32, 0.15) : vec3(0.92, 0.85, 0.55);
                      c = mq.x > 0.41 || mq.y > 0.41 || by < 1.88 ? vec3(0.96) : dr < 0.1 ? food * (0.85 + 0.15 * wh(floor(hp.x / 0.03) + floor(by / 0.03) * 2.0)) : dr < 0.13 ? vec3(0.95) : vec3(0.30, 0.22, 0.16);
                      glow = 1.0;
                    } else c = vec3(0.80, 0.15, 0.12);
                  }
                } else if (jt < 9.5) {
                  // pachinko: rows of machines, their lit faces, a run of lights over them
                  float mc = fract(hp.x / 0.56) - 0.5;
                  if (by > 0.55 && by < 2.15) {
                    if (abs(mc) > 0.45) c = vec3(0.76, 0.70, 0.58);
                    else {
                      c = pow(wbright(wh(floor(hp.x / 0.56) * 3.7 + floor(by / 0.12) * 0.7)), vec3(2.2)) * 1.25;
                      if (length(vec2(mc * 0.56, by - 1.45)) < 0.2) c = vec3(0.95, 0.92, 0.70);
                      if (by < 0.95) c = vec3(0.82, 0.80, 0.72);
                      glow = 1.0;
                    }
                  } else if (by > 2.15 && by < 2.32) { c = vec3(1.0, 0.85, 0.3); glow = step(0.5, fract(hp.x / 0.2)); }
                } else {
                  // a karaoke room: dark walls dotted with stars, the big screen with its lyrics
                  c = wallC + 0.55 * step(0.7, wh(floor(hp.x / 0.2) * 1.7 + floor(by / 0.2) * 2.3)) * step(length(vec2(fract(hp.x / 0.2), fract(by / 0.2)) - 0.5), 0.12) * wbright(hv);
                  vec2 sq = abs(vec2(hp.x - (hv - 0.5) * hw * 0.5, by - 1.55));
                  if (sq.x < 0.78 && sq.y < 0.46) {
                    c = sq.x > 0.74 || sq.y > 0.42 ? vec3(0.04) : mix(vec3(0.18, 0.36, 0.85), vec3(0.90, 0.45, 0.75), smoothstep(-0.4, 0.4, by - 1.55 + 0.3 * sin(hp.x * 3.0)));
                    if (sq.y < 0.42 && by < 1.28 && by > 1.2 && sq.x < 0.6) c = vec3(1.0, 0.95, 0.55) * step(0.3, fract(hp.x * 6.0));
                    glow = 1.0;
                  }
                }
              } else if (trade > 9.5) {
                // a banking hall: the tellers' counter in dark wood, a brass grille over it with a
                // window at each teller, panelling behind
                float tw = abs(fract(hp.x / 1.7 + hv) - 0.5);
                if (by < 1.1) c = by > 1.03 ? vec3(0.84, 0.82, 0.77) : vec3(0.34, 0.22, 0.13) * (0.88 + 0.12 * step(0.5, fract(hp.x / 0.85)));
                else if (by < 1.95) {
                  c = tw < 0.16 && by < 1.75 ? wallC * 0.55 : vec3(0.36, 0.24, 0.15);
                  if (tw >= 0.16 || by > 1.75) { if (abs(fract(hp.x / 0.11) - 0.5) < 0.16) c = vec3(0.72, 0.58, 0.30); }
                  if (by > 1.88) c = vec3(0.66, 0.53, 0.27);
                } else if (by < 2.05) c = vec3(0.30, 0.20, 0.12);
              } else if (trade > 8.5) {
                // a marine supply: life rings and coils of rope on the wall over shelves of gear
                vec3 mpal = vec3(0.15, 0.22, 0.40);
                if (by < 1.3) {
                  float k = wh(floor(by / 0.42) * 7.3 + floor(hp.x / 0.3) * 1.7 + floor(bv * 31.0));
                  mpal = k < 0.3 ? vec3(0.15, 0.22, 0.40) : k < 0.5 ? vec3(0.92, 0.75, 0.15) : k < 0.7 ? vec3(0.92, 0.42, 0.12) : k < 0.85 ? vec3(0.90) : vec3(0.75, 0.15, 0.12);
                  c = fract(by / 0.42) < 0.12 ? vec3(0.80) : mpal;
                } else {
                  float ri = floor(hp.x / 0.8 + hv);
                  vec2 rc = vec2((fract(hp.x / 0.8 + hv) - 0.5) * 0.8, by - (mod(ri, 2.0) < 0.5 ? 1.7 : 2.25));
                  float rr = length(rc);
                  if (mod(ri, 2.0) < 0.5) {
                    if (rr > 0.13 && rr < 0.24) c = mix(vec3(0.95, 0.40, 0.12), vec3(0.95), step(0.0, rc.x * rc.y));   // a life ring
                  } else if (rr < 0.22) c = vec3(0.80, 0.70, 0.50) * (0.75 + 0.25 * step(0.5, fract(rr / 0.035)));   // a coil of rope
                }
              } else if (trade > 7.5) {
                // antiques: the back wall hung close with gilt-framed pictures and clocks, a sideboard under them
                float ci = floor(hp.x / 0.9 + hv), cj = floor((by - 1.05) / 0.62);
                vec2 cq = vec2((fract(hp.x / 0.9 + hv) - 0.5) * 0.9, (fract((by - 1.05) / 0.62) - 0.5) * 0.62);
                float k = wh(ci * 1.7 + cj * 3.1 + sd), sw = 0.16 + 0.2 * wh(k * 5.3), sht = 0.12 + 0.13 * wh(k * 9.1);
                if (by < 0.95) c = by > 0.9 ? vec3(0.40, 0.26, 0.15) : vec3(0.32, 0.20, 0.12) * (fract(by / 0.3) < 0.07 ? 0.6 : 1.0);
                else if (by > 1.05 && by < 2.9 && k > 0.18) {
                  if (k > 0.86) { float rr = length(cq); if (rr < 0.15) c = rr > 0.125 ? vec3(0.55, 0.42, 0.22) : vec3(0.92, 0.89, 0.80); }   // a clock face
                  else if (abs(cq.x) < sw && abs(cq.y) < sht) c = (abs(cq.x) > sw - 0.045 || abs(cq.y) > sht - 0.045) ? vec3(0.68, 0.53, 0.24) : mix(vec3(0.28, 0.34, 0.28), vec3(0.52, 0.40, 0.26), wh(k * 7.0)) * (0.8 + 0.3 * wh(floor(cq.y * 20.0) + k));
                }
              } else if (trade > 6.5) {
                // a pizzeria: the brick oven in the back wall, its fire glowing, a counter either side
                float oa = abs(hp.x - (hv - 0.5) * 1.5);
                if (oa < 1.3 && by < 2.2) {
                  c = vec3(0.55, 0.26, 0.18) * (0.85 + 0.15 * step(0.12, fract(by / 0.16)) * step(0.06, fract(hp.x / 0.5 + 0.5 * step(0.5, fract(by / 0.32)))));
                  if (oa < 0.55 && by > 1.05 && by < 1.45 + sqrt(max(0.0, 0.3025 - oa * oa)) * 0.6) { c = mix(vec3(1.0, 0.78, 0.38), vec3(0.95, 0.42, 0.12), smoothstep(1.05, 1.5, by)); glow = 1.0; }
                } else {
                  if (by < 1.0) c = by > 0.95 ? vec3(0.85, 0.84, 0.80) : vec3(0.30, 0.20, 0.13);
                  vec2 mq = abs(vec2(fract(hp.x / 3.0 + hv) - 0.5, (by - 2.15) / 0.6));
                  if (mq.x < 0.4 && mq.y < 0.5) c = mq.y > 0.42 ? vec3(0.1) : vec3(0.12, 0.10, 0.09) + 0.55 * step(0.6, fract(by * 8.0)) * step(0.4, wh(floor(by * 8.0) + floor(hp.x / 3.0 + hv) * 2.1));
                }
              } else if (trade > 5.5) {
                // a diner: a long counter, the stainless back bar behind it, pies under glass, a menu board over all
                if (by < 1.05) c = by > 0.98 ? dinerK : vec3(0.78, 0.79, 0.80) * (0.88 + 0.12 * step(0.5, fract(by / 0.12)));
                else if (by < 1.5) {
                  c = vec3(0.72, 0.73, 0.75) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.7)));
                  if (abs(hp.x - (hv - 0.5) * 2.5) < 0.8 && by > 1.1) {
                    c = vec3(0.80, 0.86, 0.88);
                    if (abs(fract(by / 0.18) - 0.5) < 0.3 && by < 1.45) c = mix(vec3(0.85, 0.62, 0.34), vec3(0.92, 0.85, 0.70), step(0.5, wh(floor(hp.x / 0.3) + floor(by / 0.18) * 1.7)));
                  }
                } else if (by > 1.9 && by < 2.5) c = vec3(0.10) + 0.75 * step(0.55, fract(by * 7.0)) * step(0.35, wh(floor(hp.x / 0.35) * 1.3 + floor(by * 7.0) * 2.7));
                if (by > 2.58 && by < 2.66) c = dinerK;   // a coloured band near the ceiling
              } else if (trade > 4.5) {
                // coffee and donuts: the counter in the chain's colour, racks of donuts behind it, lit menus over all
                if (by < 1.05) c = by > 0.98 ? vec3(0.88, 0.87, 0.84) : brandK * (0.85 + 0.15 * step(0.5, fract(hp.x / 1.2)));
                else if (by < 1.9) {
                  float rk = fract((by - 1.05) / 0.28), di = floor(hp.x / 0.17), dl = floor((by - 1.05) / 0.28);
                  vec2 dq = vec2(fract(hp.x / 0.17) - 0.5, rk - 0.55);
                  c = rk < 0.1 ? vec3(0.80) : vec3(0.92, 0.90, 0.86);
                  if (length(dq * vec2(1.0, 1.6)) < 0.36) {
                    float k = wh(di * 1.7 + dl * 3.1 + sd);
                    c = k < 0.3 ? vec3(0.72, 0.48, 0.24) : k < 0.5 ? vec3(0.95, 0.62, 0.72) : k < 0.7 ? vec3(0.32, 0.18, 0.10) : k < 0.85 ? vec3(0.95, 0.92, 0.85) : vec3(0.85, 0.66, 0.36);
                  }
                } else if (by < 2.7) {
                  float mi = floor(hp.x / 1.4 + hv);
                  vec2 mq = abs(vec2(fract(hp.x / 1.4 + hv) - 0.5, (by - 2.3) / 0.75));
                  if (mq.x < 0.45 && mq.y < 0.5) {
                    c = mq.y > 0.42 || mq.x > 0.42 ? brandK * 0.5 : mix(vec3(0.97, 0.95, 0.90), wbright(wh(mi * 2.3 + floor(by / 0.2) + sd)), step(0.4, fract(by / 0.2)) * 0.6);
                    glow = 1.0;
                  }
                }
              } else if (trade > 3.5 && hv2 < 0.35) {
                // a restaurant without a bar: panelling to chair height, framed pictures above
                if (by < 0.95) c = by > 0.9 ? vec3(0.30, 0.20, 0.12) : vec3(0.36, 0.23, 0.14);
                else {
                  vec2 pq = abs(vec2(fract(hp.x / 1.8 + hv) - 0.5, (by - 1.6) / 1.8));
                  if (pq.x < 0.22 && pq.y < 0.16) c = (pq.x > 0.19 || pq.y > 0.14) ? vec3(0.62, 0.50, 0.25) : mix(vec3(0.50, 0.42, 0.30), vec3(0.30, 0.40, 0.45), wh(floor(hp.x / 1.8 + hv) + sd));
                }
              } else if (trade > 3.5) {
                // a restaurant: a bar along the back, bottles on shelves over it, panelling to chair height
                if (by < 1.1) c = by > 1.04 ? vec3(0.30, 0.20, 0.12) : vec3(0.36, 0.23, 0.14) * (0.9 + 0.1 * step(0.5, fract(hp.x / 0.5)));
                else if (by > 1.4 && by < 2.3 && abs(hp.x - (hv - 0.5) * 2.0) < 2.2) {
                  float sv = fract((by - 1.4) / 0.3), bi = floor(hp.x / 0.11);
                  c = sv < 0.12 ? vec3(0.32, 0.22, 0.14) : abs(fract(hp.x / 0.11) - 0.5) < 0.3 && sv < 0.8 ? mix(vec3(0.20, 0.42, 0.22), vec3(0.62, 0.38, 0.14), step(0.5, wh(bi * 1.3 + floor(by / 0.3)))) : wallC * 0.6;
                }
              } else if (trade > 2.5) {
                // fast food: lit menu boards over the counter, the steel of the kitchen behind it
                float mi = floor(hp.x / 1.6 + hv);
                vec2 mq = abs(vec2(fract(hp.x / 1.6 + hv) - 0.5, (by - 2.2) / 0.7));
                if (mq.x < 0.44 && mq.y < 0.5) {
                  c = mq.y > 0.42 || mq.x > 0.41 ? vec3(0.12) : mix(vec3(0.95, 0.93, 0.86), wbright(wh(mi * 2.3 + floor(by / 0.23) * 1.1 + sd)), step(0.35, fract(by / 0.23)) * 0.75);
                  glow = 1.0;
                } else if (by > 1.15 && by < 1.8) c = vec3(0.70, 0.72, 0.74) * (0.85 + 0.15 * step(0.5, fract(hp.x / 0.9)));
                if (by < 1.05) c = by > 0.98 ? vec3(0.86, 0.85, 0.80) : wallC * 0.72;
              } else if (trade > 1.5) {
                // a cafe: menu boards over a counter
                vec2 mq = abs(vec2(fract(hp.x / 3.2 + hv) - 0.5, (by - 2.05) / 0.85));
                if (mq.x < 0.36 && mq.y < 0.5) c = vec3(0.09, 0.10, 0.09) + 0.5 * step(0.55, fract(by * 9.0)) * step(mq.x, 0.28) * step(0.45, wh(floor(by * 9.0) * 1.7 + floor(hp.x / 3.2 + hv) * 3.1));
                if (by < 1.05) c = by > 1.0 ? vec3(0.78, 0.75, 0.68) : vec3(0.36, 0.24, 0.16);
              } else if (by < 2.1) {
                // shelves of goods along the back
                c = fract(by / 0.42) < 0.12 ? vec3(0.80) : mix(wbright(wh(floor(by / 0.42) * 7.3 + floor(hp.x / 0.24) * 1.7 + floor(bv * 31.0))), vec3(0.75), 0.3);
              } else if (by < 2.5) c = wbright(hv) * 0.9;
            } else if (ku < 2.5 && jpo > 0.5) {
              // a Japanese office: grey steel cabinets along the wall, binders behind their glass, a whiteboard
              float wb = hp.x - (hv - 0.5) * hw, cb = fract(hp.x / 0.9) - 0.5;
              if (abs(wb) < 1.0 && by > 0.9 && by < 2.0) c = abs(wb) > 0.96 || by < 0.94 || by > 1.96 ? vec3(0.62) : vec3(0.97) - 0.5 * step(0.8, wh(floor(hp.x / 0.07) * 1.1 + floor(by / 0.06) * 2.3)) * step(by, 1.8) * step(abs(wb), 0.85);
              else if (by < 1.8 && abs(wb) > 1.2) {
                c = vec3(0.70, 0.72, 0.72);
                if (by > 0.95 && by < 1.72 && abs(cb) < 0.46) c = mix(vec3(0.55, 0.60, 0.62), wbright(wh(floor(hp.x / 0.06) * 1.3)) * 0.75, step(0.15, fract(hp.x / 0.06)) * step(by, 1.34));
                if (abs(cb) > 0.485 || abs(by - 0.92) < 0.02) c = vec3(0.45);
                if (abs(cb - 0.4) < 0.015 && abs(by - 0.6) < 0.08) c = vec3(0.3);
              }
            } else if (ku < 2.5 && realtor > 0.5) {
              // a realtor's: a wall of house photographs in white mounts
              vec2 pc = vec2(fract(hp.x / 0.62 + hv) - 0.5, fract((by - 1.0) / 0.5) - 0.5);
              float pk = wh(floor(hp.x / 0.62 + hv) * 2.3 + floor((by - 1.0) / 0.5) * 1.7 + sd);
              if (by > 1.0 && by < 2.5 && abs(pc.x) < 0.42 && abs(pc.y) < 0.42) {
                c = vec3(0.93);
                if (abs(pc.x) < 0.34 && abs(pc.y) < 0.32) c = pc.y < -0.12 ? vec3(0.36, 0.52, 0.30) : abs(pc.x - (pk - 0.5) * 0.2) < 0.18 && pc.y < 0.12 + 0.2 * (0.18 - abs(pc.x - (pk - 0.5) * 0.2)) ? wpal(pk) : vec3(0.58, 0.72, 0.86);
              }
            } else if (ku < 2.5) {
              c *= 0.86 + 0.14 * step(0.06, abs(fract(hp.x / 2.4 + h1) - 0.5));
              vec2 wq = abs(vec2(hp.x, by - 1.5));
              if (meet > 0.5 && wq.x < 1.3 && wq.y < 0.6) c = (wq.x > 1.25 || wq.y > 0.55) ? vec3(0.5) : vec3(0.93);
            } else if (ku < 3.5) {
              // pallet racking: blue uprights, orange beams, boxes on most shelves
              float ux = abs(fract(hp.x / 2.7 + hv) - 0.5) * 2.7, lev = fract(by / 1.5);
              if (by < 6.0) {
                if (ux > 1.29) c = vec3(0.18, 0.28, 0.52);
                else if (lev < 0.07) c = vec3(0.85, 0.45, 0.12);
                else if (lev < 0.62 && wh(floor(by / 1.5) * 3.1 + floor(hp.x / 0.9 + hv * 7.0) * 1.3) > 0.25) c = mix(vec3(0.62, 0.48, 0.32), vec3(0.48, 0.37, 0.26), wh(floor(hp.x / 0.9 + hv * 7.0) + floor(by / 1.5) * 1.3 + sd));
              }
            } else if (ku < 4.5) {
              // a classroom: the board, and work pinned up beside it
              vec2 cq = abs(vec2(hp.x - (hv - 0.5), by - 1.55));
              if (cq.x < 1.9 && cq.y < 0.62) c = (cq.x > 1.84 || cq.y > 0.56) ? vec3(0.55, 0.42, 0.28) : mix(vec3(0.12, 0.25, 0.19), vec3(0.90), step(0.5, hv) * 0.9);
              else if (by > 0.95 && by < 2.0 && cq.x > 2.1) {
                vec2 g = fract(vec2(hp.x, by) / 0.42);
                if (g.x > 0.2 && g.y > 0.2) c = mix(wbright(wh(floor(hp.x / 0.42) * 1.7 + floor(by / 0.42) * 5.1 + sd)), vec3(0.9), 0.3);
              }
            } else {
              // a church: an arched recess behind a table
              float ax = abs(hp.x);
              if (ax < 0.9 && by < 2.6 + sqrt(max(0.0, 0.81 - ax * ax))) c = wallC * 1.14;
              if (ax < 0.75 && by < 0.95) c = vec3(0.90, 0.88, 0.82);
            }
          } else if (tx <= ty) {
            c = wallC * 0.80;
            if (dado > 0.5 && hp.y - yF < 0.95) c = vec3(0.86, 0.85, 0.82) * 0.82;
          } else if (d.y > 0.0) {
            c = vec3(0.80, 0.80, 0.77);
            // offices and shops: rows of ceiling lights; a home: one light in the middle of the room
            float strip = big * step(abs(fract(hp.z / 2.2 + 0.25) - 0.5), 0.09) * step(abs(fract(hp.x / 1.8 + h3) - 0.5), 0.36);
            strip = max(strip, (1.0 - big) * step(length(vec2(hp.x - fx * 0.4, hp.z + D * 0.5)), 0.2));
            c = mix(c, vec3(1.0, 0.98, 0.92), strip);
            glow = strip;
          } else {
            c = mix(mix(vec3(0.33, 0.21, 0.12), vec3(0.28, 0.29, 0.33), step(0.6, h2)), vec3(0.34, 0.34, 0.36), big);
            if (big < 0.5 && h2 < 0.6) c *= 0.88 + 0.12 * step(0.5, fract(hp.x / 0.28));
            if (ku < 0.5) {
              if (rm > 1.5 && rm < 2.5) c = mix(vec3(0.70, 0.68, 0.62), vec3(0.42, 0.42, 0.42), step(0.5, fract(floor(hp.x / 0.4) * 0.5 + floor(hp.z / 0.4) * 0.5 + 0.25)) * step(0.5, h6));   // kitchen tiles
              else if (h1 > 0.5) {
                // a rug
                vec2 rq = abs(vec2(hp.x - fx, hp.z + D * 0.5));
                if (rq.x < 1.15 && rq.y < 0.85) c = (rq.x > 1.03 || rq.y > 0.73) ? wbright(h6) * 0.55 : mix(wbright(h6), vec3(0.72, 0.66, 0.56), 0.55);
              }
            } else if (ku < 1.5 && trade > 30.5) {
              float chk = step(0.5, fract(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25));
              float brd = 0.86 + 0.14 * step(0.5, fract(hp.x / 0.16 + 0.37 * floor(hp.z / 1.8)));
              if (ut < 1.5) c = mix(vec3(0.92), vec3(0.12), chk);                                              // salon: black and white
              else if (ut < 2.5 || (ut > 11.5 && ut < 12.5)) c = mix(vec3(0.86, 0.86, 0.84), vec3(0.80, 0.80, 0.78), chk);
              else if (ut < 5.5 && ut > 4.5) c = vec3(0.70, 0.56, 0.40) * brd;                                 // phones: pale boards
              else if ((ut > 5.5 && ut < 6.5) || (ut > 13.5 && ut < 14.5)) c = vec3(0.34, 0.22, 0.13) * brd;    // books, bar: dark boards
              else if (ut > 6.5 && ut < 7.5) c = vec3(0.58, 0.26, 0.20) * (0.9 + 0.1 * chk);                  // takeout: quarry tiles
              else if ((ut > 7.5 && ut < 8.5) || (ut > 9.5 && ut < 10.5)) c = vec3(0.42, 0.44, 0.48) * (0.95 + 0.05 * chk);   // carpet tiles
              else if (ut > 10.5 && ut < 11.5) c = vec3(0.72, 0.71, 0.68);                                     // gallery: polished concrete
              else if (ut > 12.5 && ut < 13.5) c = mix(vec3(0.95, 0.88, 0.90), vec3(0.62, 0.82, 0.78), chk);
              else if (ut > 14.5 && ut < 15.5) c = vec3(0.68, 0.36, 0.22) * (0.88 + 0.12 * chk);              // taqueria: terracotta
              else if (ut > 15.5 && ut < 16.5) c = vec3(0.55, 0.10, 0.10) * (0.85 + 0.15 * step(0.85, wh(floor(hp.x * 6.0) + floor(hp.z * 6.0) * 2.1)));
              else if (ut > 16.5 && ut < 17.5) c = mix(vec3(0.92), vec3(0.15), step(0.82, abs(fract(hp.x / 0.12) - 0.5) + abs(fract(hp.z / 0.12) - 0.5)));   // oyster bar: little tiles
              else if (ut > 17.5 && ut < 18.5) { float dm = abs(fract((hp.x + hp.z) / 0.5) - 0.5) + abs(fract((hp.x - hp.z) / 0.5) - 0.5); c = dm < 0.3 ? vec3(0.75, 0.55, 0.15) : dm < 0.45 ? vec3(0.15, 0.35, 0.55) : vec3(0.45, 0.08, 0.14); }   // casino carpet
              else if (ut > 18.5 && ut < 19.5) c = vec3(0.55, 0.10, 0.12) * (0.9 + 0.1 * step(0.5, fract((hp.x + hp.z) / 0.3)));
              else if (ut > 19.5) c = mix(vec3(0.88, 0.86, 0.82), vec3(0.30, 0.28, 0.27), step(0.5, fract(floor(hp.x / 0.6) * 0.5 + floor(hp.z / 0.6) * 0.5 + 0.25)));   // hotel: marble squares
              else c = vec3(0.72, 0.72, 0.70) * (0.92 + 0.08 * chk);                                            // linoleum
            } else if (ku < 1.5 && trade > 20.5) {
              float chk = step(0.5, fract(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25));
              if (jt < 1.5) c = mix(vec3(0.90, 0.90, 0.88), vec3(0.82, 0.83, 0.82), chk);   // a konbini's pale tiles
              else if (jt > 2.5 && jt < 3.5) c = vec3(0.30, 0.21, 0.13) * (0.86 + 0.14 * step(0.5, fract(hp.x / 0.2 + 0.3 * floor(hp.z / 1.8))));   // an izakaya's dark boards
              else if (jt > 3.5 && jt < 4.5) c = mix(vec3(0.62, 0.58, 0.52), vec3(0.55, 0.52, 0.47), chk);
              else if (jt > 8.5 && jt < 9.5) { float dm = abs(fract((hp.x + hp.z) / 0.7) - 0.5) + abs(fract((hp.x - hp.z) / 0.7) - 0.5); c = dm < 0.35 ? vec3(0.62, 0.48, 0.16) : dm < 0.5 ? vec3(0.50, 0.08, 0.12) : vec3(0.18, 0.14, 0.38); }   // pachinko carpet: gold diamonds
              else if (jt > 9.5) c = vec3(0.16, 0.12, 0.22) + 0.10 * step(abs(fract((hp.x + hp.z) / 0.5) - 0.5), 0.06) + 0.10 * step(abs(fract((hp.x - hp.z) / 0.5) - 0.5), 0.06);   // karaoke carpet: a lattice
              else c = vec3(0.54, 0.53, 0.50) * (0.9 + 0.1 * wh(floor(hp.x * 3.0) + floor(hp.z * 3.0) * 1.7));   // a concrete floor (doma)
            } else if (ku < 1.5 && trade > 9.5) c = mix(vec3(0.86, 0.84, 0.79), vec3(0.30, 0.30, 0.32), step(0.5, fract(floor(hp.x / 0.5) * 0.5 + floor(hp.z / 0.5) * 0.5 + 0.25)));   // a banking hall's marble squares
            else if (ku < 1.5 && trade > 7.5) c = vec3(0.44, 0.30, 0.19) * (0.84 + 0.16 * step(0.5, fract(hp.x / 0.16 + 0.37 * floor(hp.z / 1.8))));   // old floorboards (antiques, marine supply)
            else if (ku < 1.5 && trade > 6.5) c = mix(vec3(0.62, 0.32, 0.22), vec3(0.55, 0.28, 0.20), step(0.5, fract(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25))) * (0.9 + 0.1 * step(0.05, fract(hp.x / 0.3)) * step(0.05, fract(hp.z / 0.3)));   // a pizzeria's terracotta tiles
            else if (ku < 1.5 && trade > 5.5) c = mix(vec3(0.90, 0.89, 0.86), vec3(0.10), step(0.5, fract(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25)));   // a diner's checkerboard
            else if (ku < 1.5 && trade > 4.5) c = vec3(0.78, 0.77, 0.74) * (0.9 + 0.1 * step(0.5, fract(floor(hp.x / 0.45) * 0.5 + floor(hp.z / 0.45) * 0.5 + 0.25)));
            else if (ku < 1.5 && trade > 3.5 && hv3 < 0.35) c = mix(vec3(0.38, 0.16, 0.14), vec3(0.20, 0.24, 0.30), step(0.5, hv)) * (0.92 + 0.08 * wh(floor(hp.x * 8.0) + floor(hp.z * 8.0) * 3.1));   // a restaurant's carpet
            else if (ku < 1.5 && trade > 2.5 && trade < 3.5 && hv3 < 0.5) c = vec3(0.58, 0.26, 0.20) * (0.9 + 0.1 * step(0.5, fract(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25)));   // fast food on red quarry tiles
            else if (ku < 1.5 && trade > 3.5) c = vec3(0.40, 0.27, 0.17) * (0.86 + 0.14 * step(0.5, fract(hp.x / 0.18 + 0.3 * floor(hp.z / 2.4))));   // a restaurant's boards
            else if (ku < 1.5) c = vec3(0.70, 0.69, 0.66) * (0.9 + 0.1 * step(0.5, fract(floor(hp.x / 0.6) * 0.5 + floor(hp.z / 0.6) * 0.5 + 0.25)));
            else if (ku > 2.5 && ku < 3.5) c = mix(vec3(0.44, 0.44, 0.42), vec3(0.85, 0.72, 0.15), step(abs(fract(hp.z / 3.0 + 0.3) - 0.5), 0.02));
            else if (ku > 3.5 && ku < 4.5) c = vec3(0.60, 0.54, 0.42);
            else if (ku > 4.5) c = abs(hp.x) < 0.6 ? vec3(0.48, 0.12, 0.12) : vec3(0.30, 0.20, 0.13);
          }
          // darker towards the back of the room and into the corners
          c *= mix(1.0, 0.42, clamp(-hp.z / D, 0.0, 1.0));
          c *= 0.78 + 0.22 * smoothstep(0.0, 0.5, min(min(hw - abs(hp.x), hp.y - yF), yC - hp.y));
          // a few plain shapes standing in the room
          // a realtor's office: agents' desks halfway back, each with a screen, a lamp and a chair,
          // seen past (and under) the listing cards hung just inside the window
          if (realtor > 0.5) {
            float td = (-D * 0.5) / d.z;
            if (td < t) {
              vec2 q = p + d.xy * td;
              float fy = q.y - yF, sh = 0.72, cell = fract(q.x / 2.2 + h2) - 0.5;
              if (abs(cell) < 0.32 && fy < 0.76) c = (fy > 0.71 ? vec3(0.46, 0.33, 0.21) : abs(cell) > 0.29 || fy < 0.06 ? vec3(0.24, 0.17, 0.11) : vec3(0.32, 0.23, 0.15)) * sh;   // the desk
              else if (abs(cell + 0.06) < 0.11 && fy > 0.80 && fy < 1.16) c = (fy < 0.84 ? vec3(0.2) : vec3(0.07, 0.08, 0.10)) * sh;   // its screen
              else if (abs(cell - 0.22) < 0.012 && fy > 0.76 && fy < 1.12) c = vec3(0.15) * sh;   // a desk lamp's stem
              else if (abs(cell - 0.22) < 0.06 && fy > 1.08 && fy < 1.16) { c = vec3(0.95, 0.85, 0.6); glow = 1.0; }   // and its shade
              else if (abs(cell + 0.42) < 0.07 && fy > 0.42 && fy < 1.18) c = vec3(0.12, 0.12, 0.14) * sh;   // a chair across from it
            }
          }
          // (a realtor's listings hang just inside the glass of its windows; its door shows the office)
          float zf = realtor > 0.5 && gdoor < 0.5 ? -0.3 : -D * (0.42 + 0.22 * h4), tf = zf / d.z;
          if (tf < t) {
            vec2 q = p + d.xy * tf;
            float fy = q.y - yF, sh = mix(1.0, 0.42, -zf / D);
            if (ku > 4.5) {
              // pews either side of the aisle, lanterns hanging over them
              if (abs(q.x) > 0.7 && fy < 0.95) c = vec3(0.30, 0.19, 0.11) * sh * (0.8 + 0.2 * step(fy, 0.82));
              if (abs(abs(q.x) - 1.7) < 0.11 && abs(fy - (yC - yF - 1.3)) < 0.17) { c = vec3(0.95, 0.82, 0.55); glow = 1.0; }
              else if (abs(abs(q.x) - 1.7) < 0.008 && fy > yC - yF - 1.13) c = vec3(0.1) * sh;
            } else if (ku > 3.5) {
              // rows of small desks, a chair at each
              float cell = fract(q.x / 1.15 + h2) - 0.5;
              if (abs(cell) < 0.33 && fy > 0.60 && fy < 0.66) c = vec3(0.72, 0.60, 0.42) * sh;
              else if (abs(abs(cell) - 0.30) < 0.014 && fy < 0.60) c = vec3(0.35) * sh;
              else if (abs(cell) < 0.16 && fy > 0.68 && fy < 0.94) c = mix(wbright(hv + 0.2), vec3(0.3), 0.25) * sh;
            } else if (ku > 2.5) {
              // goods stacked on pallets, some shrink-wrapped
              float cx = fract(q.x / 1.3 + hv), id = floor(q.x / 1.3 + hv);
              float sth = floor(wh(id * 1.9 + sd) * 4.0) * 0.62;
              if (cx > 0.06 && cx < 0.94 && fy < sth) {
                c = mix(vec3(0.62, 0.48, 0.32), vec3(0.55, 0.66, 0.74), step(0.7, wh(id * 2.3 + floor(fy / 0.62) + sd))) * sh;
                if (fract(fy / 0.62) < 0.1) c = vec3(0.42, 0.32, 0.20) * sh;
              }
            } else if (ku > 1.5 && realtor > 0.5 && gdoor > 0.5) {
              // (a realtor's door: the desks behind it, drawn above, and nothing hung in its glass)
            } else if (ku > 1.5 && realtor > 0.5) {
              // a realtor's window: listing cards on wires, a house photo over the details on each,
              // as many whole cards as fit across the glass, centred, none cut off at its edges
              float nc = max(1.0, floor((S.x - 0.16) / 0.5)), off = mod(nc, 2.0) > 0.5 ? 0.5 : 0.0;
              float rows = clamp(floor((yC - yF - 1.15) / 0.42), 1.0, 3.0);
              vec2 lc = vec2(fract(q.x / 0.5 + off) - 0.5, fract((fy - 0.95) / 0.42) - 0.5);
              float lk = wh(floor(q.x / 0.5 + off) * 1.9 + floor((fy - 0.95) / 0.42) * 2.9 + sd);
              if (abs(q.x) > nc * 0.25) lc.x = 1.0;   // past the last whole card
              if (fy > 0.95 && fy < 0.95 + rows * 0.42 - 0.05 && abs(lc.x) < 0.36 && abs(lc.y) < 0.4) {
                c = vec3(0.95, 0.95, 0.93);
                if (lc.y > -0.02 && abs(lc.x) < 0.3 && lc.y < 0.34) c = lc.y < 0.1 ? wpal(lk) * (abs(lc.x - 0.05) < 0.07 && lc.y < 0.07 ? 0.4 : 1.0) : vec3(0.58, 0.72, 0.86);
                else if (lc.y < -0.08 && abs(lc.x) < 0.28 && fract(lc.y / 0.07) < 0.4) c = vec3(0.35);
                if (lc.y > 0.36) c = mix(vec3(0.12, 0.19, 0.31), vec3(0.62, 0.15, 0.13), step(0.5, hv));   // the agency's colour across the top
              } else if (abs(lc.x) < 0.006 && fy > 0.95) c = vec3(0.6);
            } else if (ku > 1.5) {
              float cell = fract(q.x / 2.3 + h2) - 0.5;
              if (jpo > 0.5 && meet < 0.5) {
                // a Japanese office: desks pushed together in islands, screens facing both ways, binders up the middle, chairs
                if (abs(cell) < 0.47 && fy > 0.69 && fy < 0.74) c = vec3(0.80, 0.80, 0.78) * sh;
                else if (abs(abs(cell) - 0.45) < 0.015 && fy < 0.69) c = vec3(0.5) * sh;
                if (abs(abs(cell) - 0.36) < 0.06 && fy > 0.42 && fy < 0.95 && (fy < 0.69 || fy > 0.74)) c = vec3(0.16, 0.18, 0.24) * sh;
                if (abs(abs(cell) - 0.2) < 0.09 && fy > 0.76 && fy < 1.08) c = (fy < 0.8 ? vec3(0.25) : vec3(0.06, 0.07, 0.09)) * sh;
                if (abs(cell) < 0.05 && fy > 0.74 && fy < 0.98) c = wbright(wh(floor(q.x / 0.03) * 1.7)) * 0.75 * sh;
              } else if (meet > 0.5) {
                // a meeting table with chairs along it
                if (abs(q.x) < 1.4 && fy > 0.70 && fy < 0.77) c = vec3(0.26, 0.20, 0.15) * sh;
                else if (abs(q.x) < 1.5 && abs(fract(q.x / 0.7) - 0.5) < 0.2 && fy > 0.45 && fy < 1.05) c = vec3(0.13, 0.13, 0.15) * sh;
              } else {
                if (hv > 0.5 && abs(cell) < 0.47 && fy < 1.38) c = (fy > 1.34 ? vec3(0.40, 0.42, 0.45) : mix(vec3(0.56, 0.59, 0.63), vec3(0.62, 0.58, 0.50), step(0.75, hv))) * sh;   // cubicle screens
                if (abs(cell) < 0.30 && fy < 0.76) c = vec3(0.30, 0.25, 0.20) * sh;                            // desks
                else if (abs(cell + 0.08) < 0.10 && fy > 0.82 && fy < 1.22) c = vec3(0.07, 0.08, 0.10) * sh;   // a screen on each
                else if (abs(cell - 0.40) < 0.05 && fy < 1.25 && hv <= 0.5) c = vec3(0.13, 0.13, 0.15) * sh;   // a chair back
              }
            } else if (ku > 0.5) {
              float cell = fract(q.x / 2.6 + hv) - 0.5;
              if (trade > 30.5) {
                float uw = hw * 0.85, uc = fract(q.x / 1.0 + h2) - 0.5, tc = fract(q.x / 1.8 + h2) - 0.5;
                if (ut < 1.5) {
                  // salon chairs: a pedestal, the seat, the back, a headrest
                  if (abs(uc) < 0.03 && fy < 0.45) c = vec3(0.6) * sh;
                  if (abs(uc) < 0.18 && fy > 0.0 && fy < 0.03) c = vec3(0.5) * sh;
                  if (abs(uc) < 0.22 && fy > 0.45 && fy < 0.58) c = vec3(0.10) * sh;
                  if (abs(uc) < 0.2 && fy > 0.58 && fy < 1.15) c = vec3(0.12) * sh;
                  if (abs(abs(uc) - 0.24) < 0.03 && fy > 0.5 && fy < 0.72) c = vec3(0.15) * sh;
                } else if (ut < 2.5) {
                  // nail tables: a white table, a lamp on its arm, a chair each side
                  if (abs(tc) < 0.3 && fy > 0.72 && fy < 0.76) c = vec3(0.92) * sh;
                  else if (abs(abs(tc) - 0.27) < 0.02 && fy < 0.72) c = vec3(0.85) * sh;
                  if (abs(tc - 0.2) < 0.012 && fy > 0.76 && fy < 1.15) c = vec3(0.3) * sh;
                  if (abs(tc - 0.12) < 0.08 && fy > 1.12 && fy < 1.17) { c = vec3(1.0, 0.97, 0.88); glow = 1.0; }
                  if (abs(abs(tc) - 0.42) < 0.06 && fy < 0.9 && (fy < 0.42 || fy > 0.47)) c = vec3(0.2, 0.2, 0.22) * sh;
                } else if (ut < 3.5) {
                  // the cleaners' front counter, a till on it
                  if (abs(q.x) < uw * 0.7 && fy < 1.0) c = (fy > 0.96 ? vec3(0.80, 0.76, 0.68) : vec3(0.35, 0.37, 0.42)) * sh;
                  if (abs(q.x - 0.3) < 0.15 && fy > 1.0 && fy < 1.2) c = vec3(0.15) * sh;
                } else if (ut < 4.5) {
                  // liquor: an island of shelves of bottles, cases stacked at its end
                  if (abs(cell) < 0.32 && fy < 1.5) { float bq = fract(q.x / 0.09) - 0.5, bk = wh(floor(q.x / 0.09) + floor(fy / 0.5) * 5.0); c = (fract(fy / 0.5) < 0.08 ? vec3(0.6) : abs(bq) < 0.3 ? (bk < 0.4 ? vec3(0.45, 0.22, 0.06) : bk < 0.7 ? vec3(0.12, 0.25, 0.12) : vec3(0.85)) : vec3(0.5)) * sh; }
                  else if (abs(cell - 0.4) < 0.07 && fy < 0.75) c = mix(vec3(0.65, 0.5, 0.32), vec3(0.4, 0.3, 0.2), step(0.9, fract(fy / 0.25))) * sh;
                } else if (ut < 5.5) {
                  // phones: pale display tables, phones laid out on them
                  if (abs(tc) < 0.36 && fy > 0.86 && fy < 0.92) c = vec3(0.92, 0.90, 0.86) * sh;
                  else if (abs(tc) < 0.33 && fy < 0.86) c = vec3(0.80, 0.74, 0.64) * sh;
                  if (abs(tc) < 0.33 && fy > 0.92 && fy < 0.97 && abs(fract(q.x / 0.12) - 0.5) < 0.25) { c = vec3(0.05, 0.06, 0.08); glow = 0.3; }
                } else if (ut < 6.5) {
                  // books: low shelves, tables of new books in piles
                  if (abs(tc) < 0.35 && fy < 0.75) { float sp = floor(q.x / 0.03); c = (fract(fy / 0.37) < 0.1 || fy > 0.72 ? vec3(0.36, 0.25, 0.16) : mix(wbright(wh(sp * 1.9 + floor(fy / 0.37))), vec3(0.3, 0.25, 0.2), 0.45)) * sh; }
                  if (abs(tc) < 0.3 && fy > 0.75 && fy < 0.75 + 0.12 * wh(floor(q.x / 0.25))) c = wbright(wh(floor(q.x / 0.25) * 3.0 + floor(fy / 0.03))) * 0.7 * sh;
                } else if (ut < 7.5 || (ut > 14.5 && ut < 15.5)) {
                  // small tables, two chairs at each (a taquería's in bright colours)
                  vec3 tk = ut > 14.5 ? wbright(wh(floor(q.x / 1.8 + h2) * 2.1)) * 0.9 : vec3(0.7, 0.68, 0.64);
                  if (abs(tc) < 0.2 && fy > 0.71 && fy < 0.76) c = tk * sh;
                  else if (abs(tc) < 0.02 && fy < 0.71) c = vec3(0.2) * sh;
                  else if (abs(abs(tc) - 0.3) < 0.06 && fy > 0.42 && fy < 0.47) c = (ut > 14.5 ? wbright(wh(floor(q.x / 0.6) * 1.7)) : vec3(0.25)) * sh;
                  else if (abs(abs(tc) - 0.35) < 0.015 && fy < 0.9) c = vec3(0.25) * sh;
                } else if (ut < 8.5) {
                  // the tax office's two desks, a screen and a chair at each
                  if (abs(tc) < 0.3 && fy > 0.71 && fy < 0.76) c = vec3(0.35, 0.28, 0.2) * sh;
                  else if (abs(abs(tc) - 0.28) < 0.02 && fy < 0.71) c = vec3(0.3) * sh;
                  if (abs(tc + 0.1) < 0.1 && fy > 0.78 && fy < 1.1) c = vec3(0.06) * sh;
                  if (abs(tc - 0.4) < 0.07 && fy > 0.42 && fy < 1.0) c = vec3(0.15) * sh;
                } else if (ut < 9.5) {
                  // spinner racks of cards
                  if (abs(tc) < 0.2 && fy < 1.6) c = (fy < 0.1 ? vec3(0.3) : mix(wbright(wh(floor(q.x / 0.1) + floor(fy / 0.16) * 3.0)), vec3(0.95), 0.5)) * sh;
                } else if (ut < 10.5) {
                  // beds on the floor: the base, the mattress, the pillows
                  float bc = fract(q.x / 2.4 + h2) - 0.5;
                  if (abs(bc) < 0.4 && fy < 0.28) c = vec3(0.3, 0.32, 0.38) * sh;
                  else if (abs(bc) < 0.4 && fy < 0.55) c = mix(vec3(0.95), wbright(hv2), 0.15 + 0.2 * step(0.5, fract(q.x / 0.25))) * sh;
                  if (abs(bc) < 0.32 && fy > 0.55 && fy < 0.66 && abs(fract(bc * 2.0 + 0.5) - 0.5) < 0.42) c = vec3(0.98) * sh;
                } else if (ut < 11.5) {
                  // a gallery: a white plinth, a small sculpture on it
                  if (abs(cell) < 0.12 && fy < 0.95) c = vec3(0.96) * sh;
                  if (abs(cell) < 0.06 + 0.04 * sin(fy * 20.0) && fy > 0.95 && fy < 1.35) c = vec3(0.35, 0.3, 0.25) * sh;
                } else if (ut < 12.5) {
                  // the fish case: fish laid on ice under the glass
                  if (abs(q.x) < uw && fy < 0.95) { c = fy < 0.45 ? vec3(0.75, 0.77, 0.78) * sh : vec3(0.92, 0.95, 0.97) * sh; float fq = fract(q.x / 0.3) - 0.5; if (fy > 0.55 && fy < 0.85 && length(vec2(fq * 0.3, (fy - 0.7) * 0.6)) < 0.08) c = (wh(floor(q.x / 0.3)) < 0.5 ? vec3(0.85, 0.45, 0.40) : vec3(0.70, 0.74, 0.78)) * sh; if (fy > 0.92) c = vec3(0.8, 0.86, 0.88) * sh; }
                } else if (ut < 13.5) {
                  // the dipping cabinet: tubs of ice cream under the glass
                  if (abs(q.x) < uw * 0.8 && fy < 1.2) { c = fy < 0.8 ? vec3(0.92, 0.90, 0.88) * sh : vec3(0.85, 0.92, 0.95); if (fy > 0.82 && fy < 1.0 && abs(fract(q.x / 0.22) - 0.5) < 0.42) c = mix(vec3(0.95, 0.85, 0.75), wbright(wh(floor(q.x / 0.22) * 1.3)), 0.45) * sh; }
                } else if (ut < 14.5) {
                  // a bar: the bar counter with its brass foot rail and stools, or a pool table under its lamp
                  if (hv3 < 0.6) {
                    float sc = fract(q.x / 0.6 + h2) - 0.5;
                    if (abs(q.x) < uw && fy < 1.07) c = (fy > 1.02 ? vec3(0.42, 0.26, 0.12) : vec3(0.22, 0.14, 0.08) * (0.9 + 0.1 * step(0.5, fract(q.x / 0.4)))) * sh;
                    if (abs(q.x) < uw && abs(fy - 0.2) < 0.015) c = vec3(0.8, 0.65, 0.3) * sh;
                    if (abs(q.x) < uw && abs(sc) < 0.15 && fy > 0.7 && fy < 0.76) c = vec3(0.15) * sh;
                    else if (abs(q.x) < uw && abs(sc) < 0.015 && fy < 0.7) c = vec3(0.3) * sh;
                  } else {
                    if (abs(q.x) < 1.2 && fy > 0.72 && fy < 0.82) c = (fy > 0.8 ? vec3(0.1, 0.45, 0.22) : vec3(0.30, 0.18, 0.10)) * sh;
                    else if (abs(abs(q.x) - 1.1) < 0.06 && fy < 0.72) c = vec3(0.30, 0.18, 0.10) * sh;
                    if (abs(q.x) < 0.5 && fy > 1.55 && fy < 1.65) { c = vec3(0.2, 0.5, 0.3); glow = 0.6; }
                  }
                } else if (ut < 16.5) {
                  // a banquet hall's round tables in white cloths, red chairs round them
                  float rc = fract(q.x / 2.2 + h2) - 0.5;
                  if (abs(rc) < 0.32 && fy > 0.45 && fy < 0.77) c = vec3(0.95, 0.94, 0.90) * sh * (fy > 0.74 ? 1.0 : 0.9);
                  else if (abs(abs(rc) - 0.38) < 0.05 && fy < 0.95 && (fy < 0.44 || fy > 0.48)) c = vec3(0.65, 0.12, 0.10) * sh;
                  if (abs(rc) < 0.12 && fy > 0.77 && fy < 0.8) c = vec3(0.8, 0.62, 0.2) * sh;
                } else if (ut < 17.5) {
                  // an oyster bar's counter, oysters on ice along it, stools
                  float sc = fract(q.x / 0.6 + h2) - 0.5;
                  if (abs(q.x) < uw && fy < 1.02) c = (fy > 0.97 ? vec3(0.90, 0.90, 0.88) : vec3(0.30, 0.22, 0.14)) * sh;
                  if (abs(q.x) < uw && abs(sc) < 0.15 && fy > 0.68 && fy < 0.74) c = vec3(0.2) * sh;
                  else if (abs(q.x) < uw && abs(sc) < 0.015 && fy < 0.68) c = vec3(0.6) * sh;
                  if (abs(q.x) < uw && fy > 1.02 && fy < 1.07 && abs(fract(q.x / 0.08) - 0.5) < 0.35) c = mix(vec3(0.95), vec3(0.6, 0.58, 0.55), step(1.05, fy)) * sh;
                } else if (ut < 18.5) {
                  // a casino: a bank of slot machines back to back, stools, or a felt table with its chairs
                  float mc = fract(q.x / 0.62) - 0.5;
                  if (hv3 < 0.6) {
                    if (abs(q.x) < uw && fy > 0.6 && fy < 1.8) { if (abs(mc) > 0.44) c = vec3(0.72, 0.62, 0.40) * sh; else { c = fy > 1.35 ? pow(wbright(wh(floor(q.x / 0.62) * 2.3)), vec3(2.0)) * 1.3 : fy > 0.95 ? vec3(0.08, 0.10, 0.2) + 0.5 * step(0.5, fract(fy * 6.0 + q.x * 3.0)) : vec3(0.75, 0.7, 0.55) * sh; glow = step(0.95, fy); } }
                    else if (abs(q.x) < uw && abs(mc) < 0.16 && fy > 0.55 && fy < 0.62) c = vec3(0.55, 0.1, 0.15) * sh;
                  } else {
                    if (abs(q.x) < 1.3 && fy > 0.74 && fy < 0.82) c = (fy > 0.79 ? vec3(0.08, 0.40, 0.22) : vec3(0.32, 0.2, 0.1)) * sh;
                    else if (abs(q.x) < 1.2 && fy < 0.74 && abs(fract(q.x / 0.6) - 0.5) < 0.1) c = vec3(0.45, 0.1, 0.12) * sh;
                  }
                } else if (ut < 19.5) {
                  // a theatre lobby: brass posts and velvet ropes
                  float pc2 = fract(q.x / 1.2 + h2) - 0.5;
                  if (abs(pc2) < 0.02 && fy < 0.95) c = vec3(0.85, 0.68, 0.3) * sh;
                  if (abs(fy - (0.82 - 0.12 * (1.0 - pow(abs(pc2) * 2.0, 2.0)))) < 0.02) c = vec3(0.6, 0.08, 0.1) * sh;
                } else {
                  // a hotel lobby: armchairs about a low table, a palm in a pot
                  if (abs(tc) < 0.2 && fy > 0.38 && fy < 0.44) c = vec3(0.3, 0.2, 0.12) * sh;
                  else if (abs(abs(tc) - 0.34) < 0.1 && fy < 0.85) c = (fy < 0.45 ? vec3(0.62, 0.50, 0.32) : vec3(0.55, 0.42, 0.26)) * sh;
                  if (abs(cell - 0.42) < 0.06 && fy < 0.35) c = vec3(0.55, 0.42, 0.3) * sh;
                  if (abs(cell - 0.42) < 0.2 * smoothstep(1.7, 0.6, fy) && fy > 0.35 && fy < 1.7 && step(0.4, fract((cell - 0.42) * 30.0 + fy * 6.0)) > 0.5) c = vec3(0.2, 0.42, 0.2) * sh;
                }
              } else if (trade > 20.5) {
                float jw = hw * 0.85;
                if (jt < 1.5) {
                  // konbini gondolas: low shelves packed with goods, a yellow price strip on each
                  float gc = fract(q.x / 1.8 + hv) - 0.5;
                  if (abs(gc) < 0.42 && fy < 1.35) {
                    float sl = fract(fy / 0.3);
                    c = (sl < 0.1 || abs(gc) > 0.41 ? vec3(0.86) : mix(wbright(wh(floor(fy / 0.3) * 5.1 + floor(q.x / 0.12) * 1.3 + floor(bv * 31.0))), vec3(0.85), 0.2)) * sh;
                    if (sl > 0.1 && sl < 0.17) c = vec3(0.96, 0.88, 0.25) * sh;
                  }
                } else if (jt < 2.5 || (jt < 3.5 && hv3 < 0.55)) {
                  // a counter along the room, stools in front of it, bowls on it (ramen: red stools and steam)
                  float sc = fract(q.x / 0.6 + h2) - 0.5, rmn = step(jt, 2.5);
                  if (abs(q.x) < jw && fy < 1.02) c = (fy > 0.97 ? mix(vec3(0.42, 0.28, 0.16), vec3(0.74, 0.58, 0.38), rmn) : vec3(0.30, 0.19, 0.11) * (0.9 + 0.1 * step(0.5, fract(q.x / 0.3)))) * sh;
                  if (abs(q.x) < jw && abs(sc) < 0.16 && fy > 0.6 && fy < 0.67) c = mix(vec3(0.40, 0.26, 0.15), vec3(0.75, 0.14, 0.12), rmn) * sh;
                  else if (abs(q.x) < jw && abs(sc) < 0.02 && fy < 0.6) c = mix(vec3(0.30, 0.20, 0.12), vec3(0.70), rmn) * sh;
                  if (abs(q.x) < jw && abs(sc) < 0.08 && fy > 1.02 && fy < 1.09) c = mix(vec3(0.12), vec3(0.82, 0.20, 0.14), step(1.07, fy)) * sh;
                  if (rmn > 0.5 && abs(q.x) < jw && abs(sc) < 0.07 && fy > 1.09 && fy < 1.32) c = mix(c, vec3(0.96), 0.3 * (1.32 - fy) / 0.23);
                } else if (jt < 3.5) {
                  // an izakaya's raised tatami floor: low tables, cushions round them
                  float tc = fract(q.x / 1.8 + h2) - 0.5;
                  if (abs(q.x) < jw && fy < 0.40) c = (fy > 0.36 ? vec3(0.70, 0.68, 0.46) : vec3(0.32, 0.22, 0.13)) * sh;
                  if (abs(q.x) < jw && abs(tc) < 0.26 && fy > 0.40 && fy < 0.75) { if (fy > 0.71) c = vec3(0.30, 0.18, 0.10) * sh; else if (abs(abs(tc) - 0.23) < 0.03) c = vec3(0.22, 0.13, 0.08) * sh; }
                  if (abs(q.x) < jw && abs(abs(tc) - 0.4) < 0.08 && fy > 0.40 && fy < 0.47) c = wbright(hv2 + 0.4) * 0.6 * sh;
                } else if (jt < 4.5) {
                  // a shokudo: square wooden tables, round stools, a tray of condiments on each
                  float tc = fract(q.x / 1.7 + h2) - 0.5;
                  if (abs(tc) < 0.22 && fy > 0.68 && fy < 0.74) c = vec3(0.55, 0.38, 0.22) * sh;
                  else if (abs(abs(tc) - 0.19) < 0.02 && fy < 0.68) c = vec3(0.30, 0.20, 0.12) * sh;
                  else if (abs(abs(tc) - 0.35) < 0.08 && fy > 0.42 && fy < 0.47) c = vec3(0.62, 0.14, 0.10) * sh;
                  else if (abs(abs(tc) - 0.35) < 0.015 && fy < 0.42) c = vec3(0.6) * sh;
                  if (abs(tc - 0.08) < 0.04 && fy > 0.74 && fy < 0.84) c = mix(vec3(0.85, 0.20, 0.12), vec3(0.20), step(0.5, fract(q.x / 0.02))) * sh;
                } else if (jt < 5.5 || (jt > 7.5 && jt < 8.5)) {
                  // a glass showcase across the shop: a wooden base, trays of what it sells under the glass (takeout: kept warm)
                  if (abs(q.x) < jw && fy < 0.95) {
                    c = fy < 0.35 ? vec3(0.42, 0.30, 0.18) * sh : mix(c, vec3(0.75, 0.85, 0.88), 0.25);
                    float tr = fract((fy - 0.35) / 0.3);
                    if (fy > 0.35 && fy < 0.92 && tr < 0.38) {
                      float ix = fract(q.x / 0.14) - 0.5;
                      vec3 ik = jt > 7.5 ? vec3(0.80, 0.52, 0.22) : hv2 < 0.33 ? vec3(0.78, 0.58, 0.32) : hv2 < 0.66 ? vec3(0.95, 0.94, 0.90) : vec3(0.90, 0.58, 0.62);
                      c = length(vec2(ix * 0.14, (tr - 0.19) * 0.3)) < 0.05 ? ik * sh : vec3(0.84, 0.82, 0.78) * sh;
                      if (jt > 7.5) glow = 0.6;
                    }
                    if (fy > 0.92) c = vec3(0.80, 0.85, 0.85) * sh;
                  }
                } else if (jt < 6.5) {
                  // sake: crates of bottles stacked low, an island of shelves
                  float kc = fract(q.x / 0.45) - 0.5;
                  if (abs(q.x) < jw && fy < 0.62) c = (abs(kc) > 0.46 || fract(fy / 0.31) < 0.08 ? vec3(0.2) : step(0.5, wh(floor(q.x / 0.45) * 1.7 + floor(fy / 0.31))) > 0.5 ? vec3(0.90, 0.72, 0.12) : vec3(0.75, 0.14, 0.12)) * sh;
                  else if (abs(cell) < 0.3 && fy < 1.5) { float bq = fract(q.x / 0.11) - 0.5; c = (fract(fy / 0.5) < 0.08 ? vec3(0.32, 0.22, 0.12) : abs(bq) < 0.3 ? (wh(floor(q.x / 0.11) + floor(fy / 0.5) * 5.0) < 0.6 ? vec3(0.10, 0.22, 0.12) : vec3(0.85)) : vec3(0.18, 0.12, 0.08)) * sh; }
                } else if (jt < 7.5) {
                  // a greengrocer's stepped stands: boxes of produce, a price card stuck in each
                  if (abs(q.x) < jw && fy < 1.05) {
                    float st = floor(fy / 0.35), bx = floor(q.x / 0.42) + st * 7.0, sf = fract(fy / 0.35), bxf = fract(q.x / 0.42) - 0.5;
                    c = (sf < 0.25 ? vec3(0.62, 0.48, 0.30) : jveg(wh(bx * 1.7 + sd)) * (0.75 + 0.25 * wh(floor(q.x / 0.05) + floor(fy / 0.05) * 3.0))) * sh;
                    if (abs(bxf) > 0.47) c = vec3(0.40, 0.30, 0.20) * sh;
                    if (sf > 0.78 && abs(bxf - 0.2) < 0.09) c = mix(vec3(0.97), vec3(0.85, 0.10, 0.10), step(0.6, wh(floor(fy * 60.0) + bx))) * sh;
                  }
                } else if (jt < 9.5) {
                  // pachinko: a back-to-back row of machines facing the window, a stool at each
                  float mc = fract(q.x / 0.56) - 0.5;
                  if (abs(q.x) < jw && fy > 0.72 && fy < 1.95) {
                    if (abs(mc) > 0.45) c = vec3(0.80, 0.74, 0.60) * sh;
                    else {
                      c = pow(wbright(wh(floor(q.x / 0.56) * 2.9 + floor(fy / 0.1) * 0.6)), vec3(2.2)) * 1.25;
                      if (length(vec2(mc * 0.56, fy - 1.4)) < 0.17) c = vec3(0.95, 0.90, 0.62);
                      if (fy < 0.9) c = vec3(0.82, 0.80, 0.72) * sh;
                      glow = 1.0;
                    }
                  } else if (abs(q.x) < jw && abs(mc) < 0.17 && fy > 0.55 && fy < 0.62) c = vec3(0.70, 0.10, 0.15) * sh;
                  else if (abs(q.x) < jw && abs(mc) < 0.02 && fy < 0.55) c = vec3(0.6) * sh;
                } else {
                  // karaoke: a long sofa, a low table in front of it
                  vec3 sk = hv2 < 0.5 ? vec3(0.50, 0.10, 0.16) : vec3(0.26, 0.16, 0.42);
                  if (abs(q.x) < min(jw, 1.6) && fy < 0.85) c = (fy < 0.45 ? sk : sk * 0.75) * sh;
                  if (abs(q.x) < min(jw, 1.6) * 0.6 && fy > 0.38 && fy < 0.44) c = vec3(0.30, 0.34, 0.38) * sh;
                }
              } else if (trade < 0.5) {
                // free-standing shelves, a different thing on each
                if (abs(cell) < 0.36 && fy < 1.55) c = (fract(fy / 0.38) < 0.13 || abs(cell) > 0.345 ? vec3(0.82) : mix(wbright(wh(floor(fy / 0.38) * 5.1 + floor(q.x / 0.2) * 1.3 + floor(bv * 31.0))), vec3(0.7), 0.25)) * sh;
              } else if (trade < 1.5) {
                // rails of clothes
                if (abs(cell) < 0.36) {
                  if (fy > 1.46 && fy < 1.5) c = vec3(0.75) * sh;
                  else if (abs(abs(cell) - 0.35) < 0.012 && fy < 1.5) c = vec3(0.6) * sh;
                  else if (fy > 0.50 + 0.3 * wh(floor(q.x / 0.12) * 1.9) && fy < 1.44) c = mix(wbright(wh(floor(q.x / 0.12) * 2.7 + floor(bv * 31.0))), vec3(0.35), 0.35) * sh;
                }
              } else if (trade > 9.5) {
                // a banking hall: a writing desk on a pedestal, brass posts and a rope to queue along
                float tc = fract(q.x / 2.4 + h2) - 0.5;
                if (abs(tc) < 0.32 && fy > 1.0 && fy < 1.06) c = vec3(0.40, 0.26, 0.15) * sh;
                else if (abs(tc) < 0.08 && fy < 1.0) c = vec3(0.34, 0.22, 0.13) * sh;
                else if (abs(abs(tc) - 0.45) < 0.025 && fy < 0.95) c = vec3(0.78, 0.62, 0.30) * sh;
                else if (abs(tc) > 0.45 && abs(fy - 0.86 + 0.08 * cos((abs(tc) - 0.45) * 60.0)) < 0.025) c = vec3(0.55, 0.12, 0.12) * sh;
              } else if (trade > 8.5) {
                // a marine supply: free-standing racks of gear, a pair of oars or a boat hook leant at the end
                if (abs(cell) < 0.36 && fy < 1.55) {
                  float k = wh(floor(fy / 0.38) * 5.1 + floor(q.x / 0.22) * 1.3 + floor(bv * 31.0));
                  c = (fract(fy / 0.38) < 0.13 || abs(cell) > 0.345 ? vec3(0.78) : k < 0.3 ? vec3(0.15, 0.22, 0.40) : k < 0.5 ? vec3(0.92, 0.75, 0.15) : k < 0.7 ? vec3(0.92, 0.42, 0.12) : k < 0.85 ? vec3(0.90) : vec3(0.75, 0.15, 0.12)) * sh;
                } else if (abs(abs(cell) - 0.42) < 0.02 && fy < 2.2) c = vec3(0.70, 0.55, 0.34) * sh;
              } else if (trade > 7.5) {
                // antiques: chests and cabinets, a chair or two, a lamp lit on top
                float pc = fract(q.x / 1.5 + h2) - 0.5, pi2 = floor(q.x / 1.5 + h2), pk = wh(pi2 * 3.7 + sd);
                float ph = pk < 0.4 ? 0.85 : pk < 0.7 ? 1.7 : 0.48;   // a chest of drawers, a tall cabinet or a low table
                vec3 wood = mix(vec3(0.24, 0.14, 0.08), vec3(0.36, 0.22, 0.11), wh(pk * 4.1));
                if (abs(pc) < 0.34 && fy < ph) c = wood * (fract(fy / (ph > 1.0 ? 0.42 : 0.24)) < 0.07 ? 0.6 : 1.0) * sh;
                else if (pk < 0.4 && abs(pc + 0.08) < 0.11 && fy > ph + 0.32 && fy < ph + 0.52) { c = vec3(0.98, 0.84, 0.56); glow = 1.0; }   // a lamp's shade
                else if (pk < 0.4 && abs(pc + 0.08) < 0.012 && fy > ph && fy < ph + 0.32) c = vec3(0.55, 0.45, 0.25) * sh;
                else if (pk >= 0.7 && abs(abs(pc) - 0.40) < 0.06 && fy < 0.95 && (fy < 0.42 || fy > 0.48)) c = wood * 0.8 * sh;   // chairs either side of the table
              } else if (trade > 6.5) {
                // a pizzeria: tables in red and white check, chairs either side
                float tc = fract(q.x / 1.9 + h2) - 0.5;
                if (abs(tc) < 0.28 && fy > 0.62 && fy < 0.77) c = (fy > 0.73 ? mix(vec3(0.85, 0.15, 0.12), vec3(0.95), step(0.5, fract(floor(q.x / 0.12) * 0.5 + floor(fy / 0.04) * 0.5))) : vec3(0.80, 0.14, 0.11)) * sh;
                else if (abs(abs(tc) - 0.39) < 0.05 && fy < 0.95 && (fy < 0.44 || fy > 0.50)) c = vec3(0.22, 0.14, 0.09) * sh;
                else if (abs(abs(tc) - 0.39) < 0.08 && fy > 0.42 && fy < 0.48) c = vec3(0.28, 0.18, 0.11) * sh;
              } else if (trade > 5.5) {
                if (hv3 < 0.5) {
                  // a diner's stools along the counter: chrome posts, round seats in its colour
                  float sc = fract(q.x / 0.62 + h2) - 0.5;
                  if (abs(sc) < 0.17 && fy > 0.68 && fy < 0.78) c = dinerK * sh;
                  else if (abs(sc) < 0.025 && fy < 0.68) c = vec3(0.80, 0.81, 0.83) * sh;
                  else if (abs(sc) < 0.12 && fy < 0.04) c = vec3(0.75) * sh;
                } else {
                  // a diner's booths in two-tone vinyl, chrome-edged tables
                  float tc = fract(q.x / 2.2 + h2) - 0.5;
                  if (abs(tc) < 0.22 && fy > 0.72 && fy < 0.77) c = (fy < 0.735 ? vec3(0.82, 0.83, 0.85) : vec3(0.93, 0.90, 0.80)) * sh;
                  else if (abs(tc) < 0.03 && fy < 0.72) c = vec3(0.78) * sh;
                  else if (abs(abs(tc) - 0.44) < 0.06 && fy < 1.15) c = mix(dinerK, vec3(0.94), step(0.5, fract(fy / 0.22))) * sh;
                  else if (abs(abs(tc) - 0.34) < 0.10 && fy > 0.40 && fy < 0.48) c = dinerK * 0.85 * sh;
                }
              } else if (trade > 4.5) {
                // coffee and donuts: a few small round tables with stools, or nothing but the counter
                float tc = fract(q.x / 1.7 + h2) - 0.5;
                if (hv3 < 0.55) {
                  if (abs(tc) < 0.16 && fy > 0.72 && fy < 0.76) c = vec3(0.86, 0.85, 0.82) * sh;
                  else if (abs(tc) < 0.016 && fy < 0.72) c = vec3(0.25) * sh;
                  else if (abs(abs(tc) - 0.30) < 0.08 && fy > 0.44 && fy < 0.49) c = brandK * 0.8 * sh;
                  else if (abs(abs(tc) - 0.30) < 0.012 && fy < 0.44) c = vec3(0.30) * sh;
                }
              } else if (trade > 3.5) {
                // tables laid with white cloths (or bare dark wood), chairs either side, a warm lamp hanging low over each
                float tc = fract(q.x / 2.0 + h2) - 0.5;
                if (abs(tc) < 0.30 && fy > 0.48 && fy < 0.77) c = mix(vec3(0.92, 0.91, 0.88), vec3(0.34, 0.22, 0.14), step(0.6, hv3)) * sh * (fy > 0.73 ? 1.0 : 0.88);
                else if (abs(abs(tc) - 0.41) < 0.05 && fy < 0.98 && (fy < 0.47 || fy > 0.52)) c = vec3(0.24, 0.15, 0.09) * sh;
                else if (abs(abs(tc) - 0.41) < 0.09 && fy > 0.44 && fy < 0.50) c = vec3(0.30, 0.19, 0.11) * sh;
                if (abs(tc) < 0.11 && fy > 1.62 && fy < 1.78) { c = vec3(0.98, 0.78, 0.48); glow = 1.0; }
                else if (abs(tc) < 0.005 && fy > 1.78) c = vec3(0.1);
              } else if (trade > 2.5) {
                // booths: a table between two high-backed benches in the chain's colours
                float tc = fract(q.x / 2.2 + h2) - 0.5;
                vec3 vinyl = hv < 0.25 ? vec3(0.88, 0.66, 0.18) : hv < 0.5 ? vec3(0.72, 0.16, 0.13) : hv < 0.75 ? vec3(0.55, 0.36, 0.22) : vec3(0.22, 0.36, 0.62);   // set off against the walls
                if (abs(tc) < 0.22 && fy > 0.71 && fy < 0.77) c = vec3(0.82, 0.80, 0.76) * sh;
                else if (abs(tc) < 0.03 && fy < 0.71) c = vec3(0.25) * sh;
                else if (abs(abs(tc) - 0.44) < 0.06 && fy < 1.15) c = vinyl * sh * (fy > 1.1 ? 0.8 : 1.0);
                else if (abs(abs(tc) - 0.34) < 0.10 && fy > 0.40 && fy < 0.48) c = vinyl * 0.85 * sh;
              } else {
                // cafe tables, two chairs at each, a lamp hanging over it
                float tc = fract(q.x / 1.9 + h2) - 0.5;
                if (abs(tc) < 0.17 && fy > 0.71 && fy < 0.76) c = vec3(0.45, 0.32, 0.22) * sh;
                else if (abs(tc) < 0.016 && fy < 0.71) c = vec3(0.15) * sh;
                else if (abs(abs(tc) - 0.27) < 0.06 && fy > 0.42 && fy < 0.48) c = vec3(0.20, 0.16, 0.13) * sh;
                else if (abs(abs(tc) - 0.32) < 0.016 && fy < 0.92) c = vec3(0.20, 0.16, 0.13) * sh;
                if (abs(tc) < 0.10 && fy > 1.85 && fy < 2.02) { c = vec3(0.98, 0.84, 0.58); glow = 1.0; }
                else if (abs(tc) < 0.005 && fy > 2.02) c = vec3(0.1);
              }
            } else {
              vec3 furn = mix(mix(vec3(0.34, 0.20, 0.16), vec3(0.20, 0.26, 0.34), step(0.5, h6)), vec3(0.36, 0.34, 0.28), step(0.72, h1));
              float ax = abs(q.x - fx);
              float lampOn = (rm < 1.5 || (rm > 3.5 && rm < 6.5) || rm > 7.5) ? 1.0 : 0.0;
              if (rm > 7.5) {
                // a chest of drawers under a mirror
                if (ax < 0.6 && fy < 0.86) c = vec3(0.34, 0.24, 0.16) * (fract(fy / 0.27) < 0.08 ? 0.6 : 1.0) * sh;
                else if (ax < 0.36 && fy > 1.0 && fy < 1.75) c = (ax > 0.32 || fy < 1.04 || fy > 1.71) ? vec3(0.62, 0.52, 0.30) : vec3(0.60, 0.68, 0.74) * sh;
              } else if (rm > 6.5) {
                // a child's desk: a screen, a chair pushed in, a shelf of toys above
                if (ax < 0.65 && fy > 0.69 && fy < 0.74) c = vec3(0.80, 0.78, 0.72) * sh;
                else if (abs(ax - 0.6) < 0.02 && fy < 0.69) c = vec3(0.75) * sh;
                else if (abs(q.x - fx - 0.15) < 0.24 && fy > 0.80 && fy < 1.12) c = vec3(0.06, 0.07, 0.09) * sh;
                else if (abs(q.x - fx + 0.3) < 0.19 && fy > 0.40 && fy < 0.95) c = wbright(h6) * 0.8 * sh;
                if (ax < 0.7 && fy > 1.55 && fy < 1.59) c = vec3(0.80, 0.78, 0.72) * sh;
                else if (ax < 0.65 && fy > 1.59 && fy < 1.59 + 0.25 * wh(floor(q.x / 0.16) + sd) && wh(floor(q.x / 0.16) * 1.7 + sd) > 0.3) c = wbright(wh(floor(q.x / 0.16) * 3.1 + sd)) * sh;
              } else if (rm > 5.5) {
                if (ax < 0.62 && fy < 1.95) c = vec3(0.30, 0.21, 0.14) * sh; // a wardrobe
                if (ax < 0.015 && fy < 1.9) c = vec3(0.14, 0.10, 0.07) * sh;
                if (abs(ax - 0.08) < 0.02 && abs(fy - 1.0) < 0.09) c = vec3(0.62, 0.56, 0.42) * sh;
              } else if (rm > 4.5) {
                float hx = fx + (h6 > 0.5 ? 0.92 : -0.92);                             // the headboard end
                if (ax < 0.98 && fy < 0.30) c = vec3(0.26, 0.18, 0.12) * sh;             // a bed: frame,
                else if (ax < 0.95 && fy < 0.56) c = mix(mix(furn, wbright(h4), 0.3), vec3(0.84, 0.82, 0.78), 0.45) * sh; // covers,
                if (abs(q.x - (hx + fx) * 0.5 - (hx - fx) * 0.22) < 0.24 && fy > 0.56 && fy < 0.70) c = vec3(0.90, 0.89, 0.86) * sh; // pillow,
                if (abs(q.x - hx) < 0.07 && fy < 1.05) c = vec3(0.22, 0.15, 0.10) * sh;  // headboard
              } else if (rm > 3.5) {
                // an armchair and a big plant in a pot
                if (ax < 0.45 && fy < 0.45) c = furn * sh;
                else if (ax < 0.36 && fy < 0.98) c = furn * 0.8 * sh;
                else if (abs(ax - 0.45) < 0.09 && fy < 0.62) c = furn * 0.9 * sh;
              } else if (rm > 2.5) {
                // a dining table, chairs round it, a lamp hanging over the middle
                if (ax < 0.95 && fy > 0.70 && fy < 0.76) c = vec3(0.42, 0.28, 0.17) * sh;
                else if (abs(ax - 0.86) < 0.03 && fy < 0.70) c = vec3(0.32, 0.21, 0.13) * sh;
                else if (abs(ax - 0.45) < 0.19 && fy > 0.46 && fy < 1.02 && abs(abs(ax - 0.45) - 0.09) > 0.03) c = furn * 0.8 * sh;
                if (ax < 0.24 - (fy - 1.72) * 0.6 && fy > 1.72 && fy < 1.96) { c = mix(vec3(0.95, 0.84, 0.60), wbright(h6), 0.25); glow = 1.0; }
                else if (ax < 0.006 && fy > 1.96) c = vec3(0.1);
              } else if (rm > 1.5) {
                // a kitchen: cupboards under a worktop, wall cupboards either side of the hood, a fridge at one end
                vec3 cab = mix(mix(vec3(0.86, 0.85, 0.80), vec3(0.48, 0.56, 0.48), step(0.5, h6)), mix(vec3(0.22, 0.28, 0.38), vec3(0.50, 0.36, 0.22), step(0.5, h4)), step(0.6, h1));
                float door = step(0.47, abs(fract(q.x / 0.6) - 0.5));
                float fr = q.x - (fx + (h3 > 0.5 ? 1.75 : -1.75));
                if (abs(fr) < 0.4 && fy < 1.85) c = vec3(0.80, 0.81, 0.82) * (abs(fy - 1.2) < 0.012 ? 0.6 : 1.0) * sh;
                else if (fy < 0.88) c = cab * (1.0 - 0.3 * door) * sh;
                else if (fy < 0.93) c = mix(vec3(0.20, 0.20, 0.21), vec3(0.78, 0.74, 0.66), step(0.5, h2)) * sh;
                else if (fy > 1.45 && fy < 2.15) c = (ax < 0.45 ? (fy > 1.62 ? vec3(0.62, 0.63, 0.64) : c) : cab * (1.0 - 0.3 * door)) * (ax < 0.45 ? 1.0 : sh);
              } else if (rm > 0.5) {
                if (ax < 0.6 && fy < 1.95) c = vec3(0.24, 0.16, 0.10) * sh; // a tall bookcase
                if (ax < 0.54 && fy < 1.9 && fract(fy / 0.38) > 0.16) c = mix(vec3(0.40, 0.22, 0.18), vec3(0.22, 0.30, 0.36), wh(floor(fy / 0.38) + floor(q.x * 9.0) * 0.37 + sd)) * sh;
              } else {
                if (ax < 0.95 && fy < 0.48) c = furn * sh;                 // a sofa: seat,
                else if (ax < 0.95 && fy < 0.88) c = furn * 0.78 * sh;     // back,
                if (abs(ax - 0.95) < 0.11 && fy < 0.66) c = furn * 0.9 * sh; // arms
                if (h4 > 0.5 && abs(ax - 0.5) < 0.2 && fy > 0.5 && fy < 0.8) c = mix(wbright(h2), vec3(0.8), 0.4) * sh; // cushions
              }
              if (rm > 3.5 && rm < 4.5) {
                if (abs(q.x - lx) < 0.17 && fy < 0.36) c = vec3(0.62, 0.36, 0.26) * sh;
                else if (length(vec2(q.x - lx, (fy - 1.02) * 0.75)) < 0.44 + 0.07 * sin(fy * 23.0 + q.x * 19.0)) c = mix(vec3(0.16, 0.36, 0.17), vec3(0.26, 0.48, 0.22), wh(floor(q.x * 11.0) + floor(fy * 11.0) * 1.7)) * sh;
              } else if (lampOn > 0.5) {
                if (abs(q.x - lx) < 0.022 && fy < 1.3) c = vec3(0.08) * sh;             // a standing lamp
                if (abs(q.x - lx) < 0.14 + (1.62 - fy) * 0.22 && fy > 1.3 && fy < 1.62) { c = vec3(0.86, 0.78, 0.60) * max(sh, 0.8); glow = 1.0; }
              }
            }
          }
          // a pot plant on some sills
          if (ku < 0.5 && h4 > 0.84 && gdoor < 0.5) {
            vec2 sp = vec2(p.x - (h2 - 0.5) * S.x * 0.55, p.y + S.y * 0.5);
            if (abs(sp.x) < 0.085 && sp.y < 0.15) c = vec3(0.60, 0.34, 0.24);
            else if (length(vec2(sp.x, sp.y - 0.31)) < 0.17 + 0.03 * sin(sp.x * 60.0 + sp.y * 47.0)) c = vec3(0.20, 0.42, 0.19);
          }
          // who has the lights on: a few by day, most offices, and more as the sun goes down
          float lit = step(1.0 - mix(0.05 + night * 0.62, 0.45 + night * 0.25, big), h6);
          lit = max(lit, com * step(2.5, trade) * step(ku, 1.5));   // an eatery that is open has its lights on
          // curtains at the sides, a blind partway down, or the whole window covered
          float cov = 0.0;
          vec3 covC = mix(mix(vec3(0.86, 0.84, 0.78), vec3(0.74, 0.66, 0.52), step(0.5, h4)), mix(vec3(0.46, 0.55, 0.64), vec3(0.50, 0.24, 0.22), step(0.8, h3)), step(0.66, h1));
          float px = length(fwidth(p));
          if (big < 0.5) {
            if (h5 > 0.36) {
              float cw = h5 > 0.94 ? 0.5 : 0.09 + 0.2 * h3;
              cov = step(0.5 - cw, abs(vWuv.x));
              covC *= 0.86 + 0.14 * sin(p.x * 42.0) * (1.0 - smoothstep(0.04, 0.12, px));
            } else if (h5 > 0.10) {
              cov = step(0.5 - (0.16 + 0.55 * h2), vWuv.y);
              covC = vec3(0.84, 0.83, 0.79) * (0.9 + 0.1 * sin(p.y * 70.0) * (1.0 - smoothstep(0.03, 0.09, px)));
            }
          } else if (h5 < 0.22 && ku > 1.5 && ku < 4.5) {
            cov = step(0.5 - (0.12 + 0.4 * h2), vWuv.y);
            covC = vec3(0.80, 0.80, 0.78) * (0.9 + 0.1 * sin(p.y * 70.0) * (1.0 - smoothstep(0.03, 0.09, px)));
          }
          if (ku > 4.5 && gdoor < 0.5) {
            // a church window: coloured glass in leads
            vec2 sg = vec2(p.x / 0.2 + 0.5, p.y / 0.27);
            covC = mix(wbright(wh(floor(sg.x) * 3.7 + floor(sg.y) * 1.3 + sd)), vec3(0.75, 0.70, 0.55), 0.25);
            cov = 0.62;
            if (fract(sg.x) < 0.09 || fract(sg.y) < 0.07) { covC = vec3(0.05); cov = 0.92; }
          }
          // the bar across a sash window
          float rail = (1.0 - gb) * step(1.05, S.y) * step(abs(p.y), 0.028);
          // a Chicago window (vWp.z 2): mullions a fifth in from each side, the middle pane fixed
          // (no meeting rail), the narrow sashes either side with theirs
          if (vWp.z > 1.5 && vWp.z < 2.5 && gdoor < 0.5) {
            float sx = S.x * 0.28;
            rail = max(rail * step(sx, abs(p.x)), step(abs(abs(p.x) - sx), max(0.035, px * 0.6)));
          }
          // a Japanese sliding window (vWp.z 4): the two leaves' meeting stiles up the middle, no rail
          if (vWp.z > 3.5 && gdoor < 0.5) rail = step(abs(p.x), max(0.035, px * 0.6));
          // glazing bars: a sash's small panes (vWp.x across, vWp.y up each sash) ...
          if (vWp.z < 0.5 && (vWp.x > 1.5 || vWp.y > 1.5) && gdoor < 0.5) {
            float sy = S.y * 0.5, ly = p.y < 0.0 ? p.y + sy : p.y;
            float bx = abs(fract((p.x / S.x + 0.5) * max(vWp.x, 1.0) + 0.5) - 0.5) * S.x / max(vWp.x, 1.0);
            float by2 = abs(fract(ly / sy * max(vWp.y, 1.0) + 0.5) - 0.5) * sy / max(vWp.y, 1.0);
            float mb = max(0.016, px * 0.55); // never thinner than about a pixel, or far windows lose their panes
            rail = max(rail, max(step(bx, mb), step(by2, mb)));
          }
          // ... or a pair of French doors (vWp.z 3): a stile up the middle, a fanlight over a bar at
          // the top, a solid panel at the foot, and lights between (vWp.x across, vWp.y up)
          if (vWp.z > 2.5 && vWp.z < 3.5 && gdoor < 0.5) {
            float tf = S.y * 0.5 - min(0.45, S.y * 0.18), pb = -S.y * 0.5 + min(0.5, S.y * 0.2), mb = max(0.018, px * 0.55);
            float bx = abs(fract((p.x / S.x + 0.5) * max(vWp.x, 1.0) + 0.5) - 0.5) * S.x / max(vWp.x, 1.0);
            float by = abs(fract((p.y - pb) / (tf - pb) * max(vWp.y, 1.0) + 0.5) - 0.5) * (tf - pb) / max(vWp.y, 1.0);
            float mid = step(pb, p.y) * step(p.y, tf);
            rail = max(max(step(abs(p.x), max(0.045, px * 0.6)), step(abs(p.y - tf), max(0.04, px * 0.6))), max(step(p.y, pb), mid * max(step(bx, mb), step(by, mb))));
          }
          // ... or a shop window's transom: a bar across near the top, small lights above it,
          // and the big glass below split into vWp.x lights
          if (vWp.z > 0.5 && vWp.z < 1.5 && gdoor < 0.5) {
            float ty0 = S.y * 0.5 - min(0.6, S.y * 0.24), above = step(ty0, p.y);
            float nT = max(2.0, floor(S.x / 0.42));
            float bT = abs(fract((p.x / S.x + 0.5) * nT + 0.5) - 0.5) * S.x / nT;
            float bL = abs(fract((p.x / S.x + 0.5) * max(vWp.x, 1.0) + 0.5) - 0.5) * S.x / max(vWp.x, 1.0);
            rail = max(rail, max(step(abs(p.y - ty0), max(0.045, px * 0.6)), max(above * step(bT, max(0.02, px * 0.55)), (1.0 - above) * step(1.5, vWp.x) * step(bL, max(0.035, px * 0.6)))));
          }
          // a glass door: stiles round the pane, a deeper rail at the foot, a post between a pair, a pull bar
          cov *= 1.0 - gdoor;
          float stile = max(max(step(S.x * 0.5 - 0.08, abs(p.x)), step(S.y * 0.5 - 0.08, p.y)), max(step(p.y, -S.y * 0.5 + 0.2), gpair * step(abs(p.x), 0.05)));
          float pullX = mix(S.x * 0.5 - 0.17, 0.13, gpair);
          float pull = step(abs(abs(p.x) - pullX), 0.018) * step(abs(p.y + S.y * 0.5 - 1.05), 0.2) * mix(step(0.0, p.x), 1.0, gpair);
          rail = mix(rail, max(stile, pull), gdoor);
          // glass: tinted, and it mirrors the sky more the flatter you look along it
          vec3 gt = mix(vec3(1.0), gk / max(max(gk.r, gk.g), max(gk.b, 1e-3)), 0.28 + 0.3 * tint);
          float fres = 0.07 + 0.93 * pow(1.0 - clamp(-d.z, 0.0, 1.0), 5.0);
          float refl = clamp(fres + 0.10 + 0.16 * tint, 0.0, 1.0);
          vec3 sky = d.y > 0.0 ? mix(uHorizon, uZenith, pow(d.y, 0.55)) : mix(uHorizon * 0.55, vec3(0.10, 0.12, 0.11), clamp(-d.y * 3.0, 0.0, 1.0));
          vec3 inside = mix(c, covC, cov) * gt;
          vec3 warm = mix(vec3(1.0, 0.76, 0.48), vec3(0.95, 0.95, 0.90), big * (1.0 - step(3.5, trade) * step(ku, 1.5)));
          float lamp = lit * mix(0.55, 1.0, night) * mix(1.0, 0.62, cov) + glow * (1.0 - cov) * max(lit, big * 0.5) * 0.6;
          diffuseColor.rgb = mix(inside * mix(0.62, 0.30, night) * (1.0 - refl), vWf, rail);
          totalEmissiveRadiance += (inside * warm * lamp * (1.0 - refl * 0.6) + sky * refl * 0.72) * (1.0 - rail);
        } else if (vWi.x > 2.95) {
          // a lit sign face (role 3): its own colour by day, glowing after dusk
          float dusk = smoothstep(0.34, 0.05, uSun.y);
          totalEmissiveRadiance += diffuseColor.rgb * mix(0.12, 0.95, dusk);
        } else if (vWi.x > 2.1) {
          // a solid door, painted by kind: panels, a pair with a seam, a sectional garage door, a roll-up shutter
          vec2 S = vWs, p = vWuv * S;
          vec3 c = diffuseColor.rgb;
          float fy = p.y + S.y * 0.5;
          if (vWi.x > 2.85) {
            // a boat shed's doors: a pair of vertical boards, battens across top, middle and foot,
            // a diagonal brace in each leaf, a dark seam between them
            float lx = abs(p.x), lw = S.x * 0.5, bx = lx / lw;
            c *= 0.9 + 0.1 * smoothstep(0.0, 0.25, abs(fract(p.x / 0.16) - 0.5) * 2.0);
            float bat = step(abs(fy - 0.25), 0.1) + step(abs(fy - S.y * 0.5), 0.1) + step(abs(fy - S.y + 0.25), 0.1);
            float diag = step(abs((fy - 0.25) / (S.y - 0.5) - (1.0 - bx)), 0.05 * S.y / max(S.y, 1.0)) * step(0.25, fy) * step(fy, S.y - 0.25);
            c *= 1.0 + 0.1 * min(1.0, bat + diag);
            c *= 1.0 - 0.15 * (1.0 - step(0.02, abs(abs(fy - S.y * 0.5) - 0.1)));
            c *= 1.0 - 0.6 * step(lx, 0.025);
            c *= 1.0 - 0.25 * step(fy, 0.08);
          } else if (vWi.x > 2.7) {
            c *= 0.84 + 0.16 * smoothstep(0.15, 0.5, abs(fract(fy / 0.11) - 0.5) * 2.0);
            c *= 1.0 - 0.3 * step(fy, 0.14);
          } else if (vWi.x > 2.5) {
            float rows = max(3.0, floor(S.y / 0.53 + 0.5)), cols = max(2.0, floor(S.x / 1.15 + 0.5));
            vec2 cell = vec2(fract((p.x / S.x + 0.5) * cols), fract(fy / S.y * rows));
            vec2 cs = vec2(S.x / cols, S.y / rows), e = min(cell, 1.0 - cell) * cs;
            c *= 1.0 - 0.38 * step(e.y, 0.012);
            float inPanel = step(0.07, e.x) * step(0.07, e.y), edge = inPanel * (1.0 - step(0.09, e.x) * step(0.09, e.y));
            c *= 1.0 - 0.07 * inPanel - 0.16 * edge;
          } else {
            float pair = step(2.3, vWi.x), lw = S.x / (1.0 + pair);
            float lx = pair > 0.5 ? abs(p.x) : p.x + S.x * 0.5;
            float ex = min(lx, lw - lx);
            float inX = step(0.13, ex);
            float lo = inX * step(0.14, fy) * step(fy, S.y * 0.42), hi = inX * step(S.y * 0.50, fy) * step(fy, S.y - 0.14);
            float ey = min(min(abs(fy - 0.14), abs(fy - S.y * 0.42)), min(abs(fy - S.y * 0.50), abs(fy - S.y + 0.14)));
            float edge = max(lo, hi) * (1.0 - step(0.035, min(ex - 0.13, ey)));
            c *= 1.0 - 0.08 * max(lo, hi) - 0.2 * edge;
            c *= 1.0 - 0.5 * pair * step(abs(p.x), 0.012);
            float hx = pair > 0.5 ? abs(p.x) - 0.09 : p.x - (S.x * 0.5 - 0.1);
            if (length(vec2(hx, fy - 1.02)) < 0.045) c = vec3(0.72, 0.63, 0.36);
          }
          diffuseColor.rgb = c;
        } else if (vWi.x > 1.95) {
          // a plain flat door: a kick plate and a lever handle
          vec2 S = vWs, p = vWuv * S;
          float fy = p.y + S.y * 0.5;
          vec3 c = diffuseColor.rgb;
          vec3 frost = vec3(0.78, 0.8, 0.8) * (0.85 + 0.15 * smoothstep(0.0, 1.0, fy / S.y));
          if (vWp.z > 5.5) {
            // a Japanese sliding genkan door (openings.js genkan): two leaves meeting in the middle,
            // each frosted glass behind bars across, a frame round each leaf
            float lx = abs(p.x), lw = S.x * 0.5, ex = min(lx, lw - lx), ey = min(fy, S.y - fy);
            float fr = step(0.06, ex) * step(0.07, ey);
            c = mix(c, frost, fr);
            c *= 1.0 - 0.35 * fr * step(abs(fract(fy / 0.3) - 0.5), 0.05);
            c *= 1.0 - 0.5 * step(lx, 0.01);
          } else if (vWp.z > 4.5) {
            // a Japanese hinged genkan door: a tall frosted light down its hinge side, grooves across,
            // a long pull bar on the lock side
            float hx = p.x + S.x * 0.5;
            float lt = step(0.08, hx) * step(hx, 0.24) * step(0.15, fy) * step(fy, S.y - 0.15);
            c *= 1.0 - 0.18 * step(abs(fract(fy / 0.15) - 0.5), 0.03) * step(0.3, hx);
            c = mix(c, frost, lt);
            if (abs(p.x - (S.x * 0.5 - 0.12)) < 0.018 && abs(fy - 1.1) < 0.42) c = vec3(0.7, 0.71, 0.72);
          } else {
            c *= 1.0 + 0.12 * step(fy, 0.22);
            if (abs(p.x - (S.x * 0.5 - 0.11)) < 0.05 && abs(fy - 1.02) < 0.022) c = vec3(0.2);
          }
          diffuseColor.rgb = c;
        }`);
    };
  }
  // Paved surfaces get the same treatment as grass: asphalt shows worn and patched areas and a
  // fine grain, concrete shows stains and slab-to-slab tone. Painted lines are left clean. The
  // surface is told apart by its colour, so no extra data is needed.
  // worn: a works yard's beaten asphalt: cracks, patched squares, oil and a dusty fade
  function pavedDetail(mat, worn) {
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vPW;
        float phash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float pnoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(phash(i), phash(i + vec2(1.0, 0.0)), f.x), mix(phash(i + vec2(0.0, 1.0)), phash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`).replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 pp = vPW.xz;
          float pd = length(cameraPosition - vPW), fineK = 1.0 / (1.0 + pd * 0.02);
          vec3 c = diffuseColor.rgb;
          float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), lum = (c.r + c.g + c.b) / 3.0;
          float grey = 1.0 - smoothstep(0.06, 0.12, mx - mn);
          float asph = grey * (1.0 - smoothstep(0.15, 0.21, lum));
          float conc = grey * smoothstep(0.21, 0.28, lum) * (1.0 - smoothstep(0.62, 0.72, lum));
          float nBig = pnoise(pp * 0.07) * 0.6 + pnoise(pp * 0.23 + 5.0) * 0.4;
          float nMid = pnoise(pp * 0.9 + 2.0), nFine = pnoise(pp * 7.0);
          // asphalt: sun-bleached and darker stretches, repair patches, aggregate up close
          c *= 1.0 + asph * ((nBig - 0.5) * 0.60 + (nMid - 0.5) * 0.24 * fineK + (nFine - 0.5) * 0.34 * fineK);
          c *= 1.0 - asph * smoothstep(0.70, 0.78, pnoise(pp * 0.16 + 31.0)) * 0.30;
          // concrete: broad weathering, warm stains, a light grain
          c *= 1.0 + conc * ((nBig - 0.5) * 0.62 + (nMid - 0.5) * 0.34 * fineK + (nFine - 0.5) * 0.22 * fineK);
          c *= 1.0 - conc * smoothstep(0.62, 0.76, pnoise(pp * 0.45 + 17.0)) * 0.22;
          c = mix(c, c * vec3(0.92, 0.88, 0.80), conc * smoothstep(0.50, 0.78, pnoise(pp * 0.31 + 9.0)) * 0.95);
          ${worn ? `{
            // dust and sun: paler, warmer, unevenly
            c = mix(c, c * vec3(1.16, 1.12, 1.05), asph * smoothstep(0.35, 0.8, pnoise(pp * 0.05 + 3.0)));
            // patched squares where it was dug up and filled: darker and cleaner, square-edged
            vec2 cellp = floor(pp / 5.0);
            float patchK = step(0.86, phash(cellp + 7.0)) * step(abs(fract(pp.x / 5.0) - 0.5), 0.42) * step(abs(fract(pp.y / 5.0) - 0.5), 0.36);
            c = mix(c, c * 0.72, asph * patchK);
            // cracks: thin dark lines along two wandering networks, sharper close up
            float cw = 0.010 + 0.012 * (1.0 - fineK);
            float cr = (1.0 - smoothstep(0.0, cw, abs(pnoise(pp * 0.31 + 11.0) - 0.5))) + (1.0 - smoothstep(0.0, cw * 0.8, abs(pnoise(pp * 0.83 + 41.0) - 0.5))) * 0.7;
            c *= 1.0 - asph * (1.0 - patchK) * min(cr, 1.0) * 0.55 * smoothstep(0.2, 0.6, pnoise(pp * 0.11 + 23.0));
            // oil: soft dark blots
            float oil = smoothstep(0.74, 0.9, pnoise(pp * 0.42 + 57.0)) * smoothstep(0.4, 0.7, pnoise(pp * 0.09 + 13.0));
            c *= 1.0 - oil * 0.45;
          }` : ''}
          diffuseColor.rgb = c;
        }`);
    };
  }
  // Painted surfaces: the pattern of each kind (boards, joints, stones, grit) drawn in the shader
  // from metres along and across the surface. vSP = (along, across, pattern number).
  function surfaceDetail(mat) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uSea = U3.uSea;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sp;\nvarying vec3 vSP;\nvarying vec3 vSW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSP = sp;\nvSW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vSP;
        varying vec3 vSW;
        uniform float uSea;
        float sh1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec2 sh2(vec2 p) { return vec2(sh1(p), sh1(p + 17.31)); }
        float sno(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(sh1(i), sh1(i + vec2(1.0, 0.0)), f.x), mix(sh1(i + vec2(0.0, 1.0)), sh1(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        // x: distance to the nearest stone's middle, y: how far inside its edge, z: a number per stone
        vec3 svor(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          float d1 = 9.0, d2 = 9.0, id = 0.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            float d = length(g + 0.15 + 0.7 * sh2(i + g) - f);
            if (d < d1) { d2 = d1; d1 = d; id = sh1(i + g + 3.7); } else if (d < d2) d2 = d;
          }
          return vec3(d1, d2 - d1, id);
        }`).replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 q = vSP.xy;
          float pat = vSP.z, sd = length(cameraPosition - vSW);
          // detail fades out as it shrinks below a pixel, so far surfaces do not shimmer
          float px = length(fwidth(q)) + sd * 0.00002;
          float fine = clamp(1.5 - px / 0.05, 0.0, 1.0), mid = clamp(1.5 - px / 0.16, 0.0, 1.0), far = clamp(1.5 - px / 0.5, 0.0, 1.0);
          float beach = step(13.5, pat);
          if (beach > 0.5) pat = 8.0; // a beach is sand that carries on under the water, out to wading depth
          if (beach > 0.5 && vSW.y < uSea - 1.0 - sno(vSW.xz * 0.4) * 0.5) discard;
          if (pat > 1.5 && beach < 0.5 && vSW.y < uSea - 0.3) discard; // nothing but a dock or a beach shows under the sea
          vec3 c = diffuseColor.rgb;
          float big = sno(q * 0.09) * 0.6 + sno(q * 0.31 + 7.0) * 0.4, grit = sno(q * 9.0), speck = sno(q * 31.0);
          c *= 0.84 + big * 0.32;
          if (pat < 1.5) { // boards, 15 cm wide, in staggered lengths
            float row = floor(q.x / 0.15), fx = fract(q.x / 0.15);
            float along = (q.y + sh1(vec2(row, 3.0)) * 3.4) / 3.4, fy = fract(along);
            float tone = sh1(vec2(row, floor(along)));
            c *= mix(1.0, 0.74 + tone * 0.5, mid);
            c *= 1.0 + (sno(vec2(q.x * 46.0, q.y * 1.7)) - 0.5) * 0.26 * fine;
            float gap = smoothstep(0.0, 0.07, fx) * smoothstep(1.0, 0.93, fx) * smoothstep(0.0, 0.006, fy) * smoothstep(1.0, 0.994, fy);
            c *= mix(0.86, 0.3 + 0.7 * gap, fine);
          } else if (pat < 2.5) { // gravel
            vec3 v = svor(q * 11.0);
            c *= mix(1.0, (0.62 + v.z * 0.7) * (0.8 + 0.3 * smoothstep(0.0, 0.25, v.y)), fine);
            c *= 1.0 + (grit - 0.5) * 0.3 * mid;
          } else if (pat < 3.5) { // concrete, in slabs
            vec2 sl = q / 1.6, fr = abs(fract(sl) - 0.5);
            float joint = (0.5 - max(fr.x, fr.y)) * 1.6;
            c *= 1.0 + (sh1(floor(sl)) - 0.5) * 0.14 * far + (grit - 0.5) * 0.1 * mid + (speck - 0.5) * 0.12 * fine;
            c = mix(c, c * vec3(0.92, 0.88, 0.8), smoothstep(0.55, 0.8, sno(q * 0.4 + 9.0)) * 0.7);
            c *= mix(1.0, 0.55 + 0.45 * smoothstep(0.004, 0.022, joint), far * mid);
            c *= 1.0 - (1.0 - mid) * far * 0.25 * (1.0 - smoothstep(0.0, 0.06, joint));
          } else if (pat < 4.5) { // asphalt
            c *= 1.0 + (grit - 0.5) * 0.26 * mid + (speck - 0.5) * 0.38 * fine;
            c *= 1.0 - smoothstep(0.68, 0.78, sno(q * 0.2 + 31.0)) * 0.28;
          } else if (pat < 5.5) { // cobbles
            vec3 v = svor(q * 6.5);
            c *= mix(1.0, 0.66 + v.z * 0.62, mid);
            c *= mix(0.9, (0.42 + 0.58 * smoothstep(0.02, 0.16, v.y)) * (1.12 - v.x * 0.3), fine);
          } else if (pat < 6.5) { // brick, in running bond
            float row = floor(q.y / 0.105), bx = q.x / 0.215 + 0.5 * mod(row, 2.0);
            float tone = sh1(vec2(floor(bx), row)), fx = fract(bx), fy = fract(q.y / 0.105);
            c *= mix(1.0, 0.7 + tone * 0.55, mid);
            c = mix(c, c * vec3(0.8, 0.9, 1.05), step(0.82, tone) * 0.5 * mid);
            float mortar = smoothstep(0.0, 0.045, fx) * smoothstep(1.0, 0.955, fx) * smoothstep(0.0, 0.09, fy) * smoothstep(1.0, 0.91, fy);
            c = mix(c, mix(vec3(0.5, 0.47, 0.42), c, 0.25 + 0.75 * mortar), fine);
            c *= 1.0 + (speck - 0.5) * 0.14 * fine;
          } else if (pat < 7.5) { // flagstones
            vec3 v = svor(q * 1.5);
            c *= mix(1.0, 0.74 + v.z * 0.48, far);
            c *= 1.0 + (grit - 0.5) * 0.14 * mid;
            c = mix(c, mix(vec3(0.2, 0.19, 0.15), c, smoothstep(0.015, 0.06, v.y)), far * (0.35 + 0.65 * mid));
          } else if (pat < 8.5) { // sand, rippled
            c *= 1.0 + (sno(vec2(q.x * 0.5 + sno(q * 0.3) * 2.0, q.y * 4.5)) - 0.5) * 0.12 * mid + (speck - 0.5) * 0.1 * fine;
          } else if (pat < 9.5) { // bare dirt, with a few stones
            vec3 v = svor(q * 3.2);
            c *= 1.0 + (sno(q * 1.7) - 0.5) * 0.34 * mid + (speck - 0.5) * 0.22 * fine;
            c = mix(c, vec3(0.42, 0.4, 0.36), step(0.86, v.z) * (1.0 - smoothstep(0.1, 0.16, v.x)) * fine);
          } else if (pat < 10.5) { // mud: churned, with standing water
            float churn = sno(q * 2.6 + sno(q * 1.1) * 2.0);
            c *= 1.0 + (churn - 0.5) * 0.5 * mid + (speck - 0.5) * 0.16 * fine;
            float wet = smoothstep(0.52, 0.66, sno(q * 0.45 + 3.0) * 0.7 + sno(q * 1.3) * 0.3);
            c = mix(c, c * 0.55, wet * 0.8);
            float pud = smoothstep(0.66, 0.7, sno(q * 0.45 + 3.0) * 0.7 + sno(q * 1.3) * 0.3);
            c = mix(c, vec3(0.2, 0.235, 0.27), pud * 0.75);
          } else if (pat < 11.5) { // bark mulch
            vec3 v = svor(vec2(q.x * 16.0, q.y * 7.0));
            c *= mix(1.0, 0.5 + v.z * 0.95, fine);
            c = mix(c, c * vec3(1.15, 0.92, 0.8), step(0.6, v.z) * 0.5 * fine);
            c *= 1.0 + (grit - 0.5) * 0.3 * mid;
          } else if (pat < 12.5) { // a flower bed: leaves, with blooms in a few colours
            vec3 lf = svor(q * 6.0), bl = svor(q * 8.5 + 3.0);
            c *= mix(1.0, 0.62 + lf.z * 0.6, mid);
            vec3 bloom = bl.z < 0.5 ? vec3(0.86, 0.22, 0.42) : bl.z < 0.7 ? vec3(0.93, 0.74, 0.12) : bl.z < 0.86 ? vec3(0.9, 0.9, 0.84) : vec3(0.5, 0.3, 0.78);
            float on = (1.0 - smoothstep(0.2, 0.3, bl.x)) * step(0.22, bl.z);
            c = mix(c, bloom, on * mid);
            c = mix(c, vec3(0.5, 0.36, 0.34), 0.3 * (1.0 - mid));
          } else if (pat < 13.5) { // sports turf: mown in stripes
            float stripe = mod(floor(q.x / 4.572), 2.0);
            c *= mix(1.0, 0.92 + 0.16 * stripe, far);
            c *= 1.0 + (grit - 0.5) * 0.14 * mid + (speck - 0.5) * 0.14 * fine;
          } else if (pat < 14.5) { // beach sand, rippled (its wet edge and wrack line below)
            c *= 1.0 + (sno(vec2(q.x * 0.5 + sno(q * 0.3) * 2.0, q.y * 4.5)) - 0.5) * 0.1 * mid + (speck - 0.5) * 0.1 * fine;
          } else if (pat < 15.5) { // golf fairway: mown in wide stripes down its length
            float stripe = mod(floor(q.y / 6.0), 2.0);
            c *= mix(1.0, 0.84 + 0.32 * stripe, far);
            c *= 1.0 + (sno(q * 0.25) - 0.5) * 0.06 * mid + (speck - 0.5) * 0.08 * fine;
          } else if (pat < 16.5) { // golf green: close-cut, crossed both ways
            float chk = mod(floor(q.x / 1.6) + floor(q.y / 1.6), 2.0);
            c *= mix(1.0, 0.96 + 0.08 * chk, far);
            c *= 1.0 + (speck - 0.5) * 0.04 * fine;
          } else if (pat < 17.5) { // rough: long grass in tufts and patches
            c *= 1.0 + (sno(q * 0.6) - 0.5) * 0.26 * mid + (sno(q * 3.1) - 0.5) * 0.2 * fine + (speck - 0.5) * 0.24 * fine;
            c = mix(c, c * vec3(1.08, 1.05, 0.8), smoothstep(0.62, 0.8, sno(q * 0.35 + 7.0)) * 0.5 * mid);
          } else { // tee box: close-cut in narrow stripes
            float stripe = mod(floor(q.y / 1.5), 2.0);
            c *= mix(1.0, 0.94 + 0.12 * stripe, far);
            c *= 1.0 + (speck - 0.5) * 0.06 * fine;
          }
          if (beach > 0.5) {
            // wet sand by the water, a pale line of dried weed and shells at the top of the tide
            float hgt = vSW.y - uSea + (sno(vSW.xz * 0.35) - 0.5) * 0.18;
            c = mix(c, c * vec3(0.60, 0.56, 0.50), 1.0 - smoothstep(0.05, 0.55, hgt));
            float wrack = smoothstep(0.55, 0.68, hgt) * (1.0 - smoothstep(0.72, 0.9, hgt)) * smoothstep(0.35, 0.7, sno(vSW.xz * 1.7));
            c = mix(c, c * vec3(0.66, 0.62, 0.52), wrack * 0.7 * mid);
            c *= 1.0 + smoothstep(1.2, 3.0, hgt) * 0.07;
          }
          diffuseColor.rgb = c;
        }`);
    };
  }

  function setupLook() {
    // AgX toning: bright colours roll off toward white as they do on film, instead of going
    // cartoon-saturated (ACES pushes greens toward lime)
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b6253, 1.5);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
    sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    scene.add(sun.target);
    mats.lamp = new THREE.MeshBasicMaterial({ color: 0xd4d6d8, side: THREE.DoubleSide });
    mats.treeShade = treeShadeMat();
    U3.uClose = { value: new THREE.Vector3(0, 0, 0) };
    mats.leafDepth = leafDepthMat();
    Object.assign(U3, {
      uSea: U3.uSea,
      uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
      uShadows: { value: 1 }, uShadowTexel: { value: 0.1 },
      uTime: { value: 0 }, uLight: { value: 1 }, uHeight: { value: null }, uHasHeight: { value: 0 }, uExt: { value: new THREE.Vector4(0, 0, 1, 1) },
    });
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
      uniforms: { uSun: U3.uSun, uSunCol: U3.uSunCol, uZenith: U3.uZenith, uHorizon: U3.uHorizon },
      vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthTest: false, depthWrite: false,
    }));
    skyMesh.frustumCulled = false;
    skyMesh.renderOrder = -1000;
    skyMesh.scale.setScalar(12000);
    scene.add(skyMesh);
    applySun();
  }
  // One water material per water level (the sea, and each lake that sits above it).
  function waterMat(level) {
    const key = level.toFixed(2);
    let m = waterMats.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: {
          uSun: U3.uSun, uSunCol: U3.uSunCol, uZenith: U3.uZenith, uHorizon: U3.uHorizon, uTime: U3.uTime, uLight: U3.uLight,
          uHeight: U3.uHeight, uHasHeight: U3.uHasHeight, uExt: U3.uExt, uLevel: { value: level },
          fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, fogDensity: { value: 0 },
        },
        vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
      });
      m.color = new THREE.Color(0x3f7fa6); // what the exporter writes out for water
      m.opacity = 0.8;
      waterMats.set(key, m);
    }
    return m;
  }
  // The height of the ground as a picture, so the water knows where it is shallow.
  function rebuildWaterDepth() {
    if (!U3.uHeight) return;
    if (heightTex) heightTex.dispose();
    heightTex = null;
    U3.uHasHeight.value = 0;
    if (!Tn.exists()) return;
    const e = Tn.extent(), N = 512, data = new Float32Array(N * N);
    const sx = (e[2] - e[0]) / N, sy = (e[3] - e[1]) / N;
    for (let j = 0; j < N; j++) {
      const y = e[1] + (j + 0.5) * sy;
      for (let i = 0; i < N; i++) data[j * N + i] = Tn.groundAt(e[0] + (i + 0.5) * sx, y);
    }
    heightTex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.FloatType);
    heightTex.minFilter = heightTex.magFilter = renderer.extensions.has('OES_texture_float_linear') ? THREE.LinearFilter : THREE.NearestFilter;
    heightTex.needsUpdate = true;
    U3.uHeight.value = heightTex;
    U3.uHasHeight.value = 1;
    U3.uExt.value.set(e[0], e[1], 1 / (e[2] - e[0]), 1 / (e[3] - e[1]));
  }
  // Put the sun where the time of day says, and tint light, sky and haze to match.
  function applySun() {
    if (!sun) return;
    const hr = look.hour;
    const el = Math.max(0.1, 1.08 * Math.sin((Math.PI * (hr - 5.5)) / 13.5)), az = (Math.PI * (hr - 6)) / 13; // east, round by south, to west
    U3.uSun.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    const k = U.clamp((el - 0.1) / 0.5, 0, 1), day = k * k * (3 - 2 * k);
    const mixc = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), day);
    sun.color.copy(mixc(0xff9a50, 0xfff2dd));
    sun.intensity = 2.6 + 1.6 * day;
    hemi.color.copy(mixc(0xc8bfd6, 0xdfeeff));
    hemi.groundColor.copy(mixc(0x4a4240, 0x55503f));
    hemi.intensity = 1.7 - 0.6 * day;
    U3.uSunCol.value.copy(sun.color);
    U3.uZenith.value.copy(mixc(0x3f5490, 0x2a68cf));
    U3.uHorizon.value.copy(mixc(0xf0bc92, 0xb4d0ee));
    U3.uLight.value = 0.6 + 0.4 * day;
    // street lights come on toward dusk and before the morning is up
    if (day < 0.45) mats.lamp.color.setRGB(3.2, 2.5, 1.5);
    else mats.lamp.color.set(0xd4d6d8);
    scene.background.copy(U3.uHorizon.value);
    if (scene.fog) scene.fog.color.copy(U3.uHorizon.value);
  }
  V3.setHour = function (hr) {
    look.hour = U.clamp(+hr || 12, 6, 19);
    applySun();
    saveLook();
  };
  V3.setQuality = function (q) {
    look.quality = q === 'low' ? 'low' : 'high';
    shadowDirty = true;
    saveLook();
    refreshHud();
  };
  // Which groups cast and take shadows. The flags are set on their meshes only when marked dirty:
  // a rebuild in sync(), a quality change, or anything added anywhere under them (the close-up
  // level and others add meshes of their own), caught by a 'childadded' listener on every node.
  const SHADOW_GROUPS = [['ground', true, true], ['flat', false, true], ['roads', false, true], ['rail', false, true], ['buildings', true, true], ['furniture', true, true], ['fences', true, true], ['trees', true, true]];
  let shadowDirty = true;
  const shadowWatched = new WeakSet();
  const onShadowChild = (e) => {
    shadowDirty = true;
    if (e.child) watchShadows(e.child);
  };
  function watchShadows(o) {
    if (shadowWatched.has(o)) return;
    shadowWatched.add(o);
    o.addEventListener('childadded', onShadowChild);
    for (const c of o.children) watchShadows(c);
  }
  // The shadow picture covers the part of the map the camera is looking at, and moves in whole
  // steps of its own grid so shadows stay still while the camera glides.
  function updateShadow() {
    const on = look.quality === 'high';
    U3.uShadows.value = on ? 1 : 0;
    if (renderer.shadowMap.enabled !== on) {
      renderer.shadowMap.enabled = on;
      sun.castShadow = on;
      scene.traverse((o) => {
        if (o.material && o !== skyMesh) o.material.needsUpdate = true;
      });
      shadowDirty = true;
    }
    // the shadow flags only need setting again when something was added under these groups
    for (const k of SHADOW_GROUPS) {
      const g = groups[k[0]];
      if (g && !shadowWatched.has(g)) {
        watchShadows(g);
        shadowDirty = true;
      }
    }
    if (shadowDirty) {
      shadowDirty = false;
      for (const [k, cast, recv] of SHADOW_GROUPS) {
        const g = groups[k];
        if (!g) continue;
        g.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = cast && !o.userData.flat;
          o.receiveShadow = recv;
        });
      }
    }
    if (!on) return;
    const d = dirOf(), cp = camera.position, L = U3.uSun.value;
    let reach = cam.dist;
    if (V3.flying || reach < 1) reach = d[1] < -0.05 ? Math.min(900, (cp.y - Tn.groundAt(cp.x, -cp.z)) / -d[1]) : 300;
    const raw = U.clamp(reach * 1.3, 70, 2600), S = 70 * Math.pow(1.3, Math.ceil(Math.log(raw / 70) / Math.log(1.3)));
    const texel = (2 * S) / SHADOW_MAP;
    const fx = cp.x + d[0] * reach, fy = cp.y + d[1] * reach, fz = cp.z + d[2] * reach;
    // the light's own sideways and upward directions
    let rx = L.z, rz = -L.x;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    const ux = L.y * rz, uy = L.z * rx - L.x * rz, uz = -L.y * rx;
    const a = Math.round((fx * rx + fz * rz) / texel) * texel, b = Math.round((fx * ux + fy * uy + fz * uz) / texel) * texel, c = fx * L.x + fy * L.y + fz * L.z;
    const tx = rx * a + ux * b + L.x * c, ty = uy * b + L.y * c, tz = rz * a + uz * b + L.z * c;
    const back = S * 2 + 400;
    sun.target.position.set(tx, ty, tz);
    sun.position.set(tx + L.x * back, ty + L.y * back, tz + L.z * back);
    const sc = sun.shadow.camera;
    if (sc.right !== S) {
      sc.left = sc.bottom = -S;
      sc.right = sc.top = S;
      sc.near = 1;
      sc.far = back + S * 2 + 400;
      sc.updateProjectionMatrix();
    }
    sun.shadow.normalBias = texel * 1.6;
    U3.uShadowTexel.value = texel;
  }
  function ensurePost(w, hh) {
    if (!post) {
      const rt = new THREE.WebGLRenderTarget(w, hh, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, hh) });
      const ao = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(hh / 2), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
      const aoMat = new THREE.ShaderMaterial({
        uniforms: { tDepth: { value: rt.depthTexture }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } },
        vertexShader: QUAD_VS, fragmentShader: AO_FS, depthTest: false, depthWrite: false, toneMapped: false,
      });
      const compMat = new THREE.ShaderMaterial({
        uniforms: { tColor: { value: rt.texture }, tAO: { value: ao.texture }, tDepth: { value: rt.depthTexture }, uAoPx: { value: new THREE.Vector2() }, uNear: { value: 1 }, uFar: { value: 100 }, uStrength: { value: 0.85 } },
        vertexShader: QUAD_VS, fragmentShader: COMP_FS, depthTest: false, depthWrite: false,
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
      quad.frustumCulled = false;
      const sc = new THREE.Scene();
      sc.add(quad);
      post = { rt, ao, aoMat, compMat, quad, scene: sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), w, h: hh };
    } else if (post.w !== w || post.h !== hh) {
      post.rt.setSize(w, hh);
      post.ao.setSize(Math.ceil(w / 2), Math.ceil(hh / 2));
      post.w = w;
      post.h = hh;
    }
    post.aoMat.uniforms.uPx.value.set(1 / w, 1 / hh);
    post.compMat.uniforms.uAoPx.value.set(1 / Math.ceil(w / 2), 1 / Math.ceil(hh / 2));
  }
  const bufSize = { v: null };
  // Draw the scene to the screen with everything the current quality asks for.
  function drawScene() {
    U3.uTime.value = (performance.now() / 1000) % 3600;
    skyMesh.position.copy(camera.position);
    U3.uSea.value = Tn.exists() ? Tn.seaLevel() : -1e5;
    updateShadow();
    if (look.quality !== 'high') {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      V3.stats.tris = renderer.info.render.triangles;
      return;
    }
    const sz = renderer.getDrawingBufferSize(bufSize.v || (bufSize.v = new THREE.Vector2()));
    ensurePost(sz.x, sz.y);
    renderer.setRenderTarget(post.rt);
    renderer.render(scene, camera);
    V3.stats.tris = renderer.info.render.triangles;
    post.aoMat.uniforms.uProj.value.copy(camera.projectionMatrix);
    post.aoMat.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
    post.quad.material = post.aoMat;
    renderer.setRenderTarget(post.ao);
    renderer.render(post.scene, post.cam);
    post.compMat.uniforms.uNear.value = camera.near;
    post.compMat.uniforms.uFar.value = camera.far;
    post.quad.material = post.compMat;
    renderer.setRenderTarget(null);
    renderer.render(post.scene, post.cam);
  }

  // headless: a stand-in renderer (the engine cookbook builds the scene without drawing it)
  async function init(headless) {
    if (V3.ready) return;
    if (V3.loading) return V3.loading;
    V3.loading = (async () => {
      if (headless) {
        threeLoading = threeLoading || Promise.resolve();
        renderer = headless;
      } else {
        await loadThree();
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.domElement.tabIndex = 0;
        renderer.domElement.className = 'v3-canvas';
        host.prepend(renderer.domElement);
      }
      scene = new THREE.Scene();
      const sky = new THREE.Color(0x9fc4e8);
      scene.background = sky;
      scene.fog = new THREE.Fog(sky, 250, 6500); // haze: distant land turns blue-grey
      camera = new THREE.PerspectiveCamera(55, 1, 2, 30000);
      setupLook();
      mats.ground = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      groundDetail(mats.ground);
      mats.flat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      mats.plant = plantCloseMat(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
      mats.plantDepth = plantCloseMat(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false);
      mats.paved = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      pavedDetail(mats.paved);
      mats.yard = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      pavedDetail(mats.yard, true);
      mats.surface = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      surfaceDetail(mats.surface);
      mats.surfaceLine = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      mats.pit = new THREE.MeshLambertMaterial({ color: 0x5a4532, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      mats.building = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: sheetTexture(), normalMap: sheetNormal(), normalScale: new THREE.Vector2(1.1, 1.1) });
      buildingDetail(mats.building);
      mats.window = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
      windowDetail(mats.window);
      mats.tree = new THREE.MeshLambertMaterial({ vertexColors: true });
      treeShade(mats.tree);
      mats.mask = new THREE.ShaderMaterial({
        vertexShader: 'attribute vec3 bid; varying vec3 v; void main(){ v = bid; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 v; void main(){ gl_FragColor = vec4(v, 1.0); }',
        side: THREE.DoubleSide,
      });
      mats.black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
      for (const k of ['ground', 'water', 'roads', 'rail', 'furniture', 'fences', 'buildings', 'windows', 'trees']) scene.add((groups[k] = new THREE.Group()));
      scene.add((shadeGroup = new THREE.Group()));
      if (headless) {
        V3.ready = true;
        return;
      }
      bindInput(renderer.domElement);
      // start above whatever the 2D view is showing
      V3.lookAt(V.cam.x, V.cam.y, U.clamp(Math.max(V.w, V.h) / V.cam.zoom / 2, 60, 2500), 0, -38);
      V3.ready = true;
      raf = requestAnimationFrame(frame);
    })();
    return V3.loading;
  }

  // ---- snapshots from the 3D camera ----------------------------------------------------------

  // Render the current (or a saved) camera to canvases: {image, mask, maskIds, size}. The mask
  // paints each visible building in a colour that encodes its index, hidden behind whatever
  // stands in front of it.
  function buildingLod(full) {
    const cp = camera.position;
    for (const ch of buildingChunks.values()) {
      const close = full || Math.hypot(ch.cx - cp.x, ch.cy + cp.z) < BUILD_NEAR + Math.max(0, cp.y);
      if (ch.close === close) continue;
      ch.close = close;
      ch.mesh.visible = close;
      ch.far.visible = !close;
      if (ch.fold) ch.fold.visible = close;
    }
  }
  function treeDetail() {
    const cp = camera.position;
    for (const ch of treeChunks.values()) {
      const close = Math.hypot(ch.cx - cp.x, ch.cy - cp.y, ch.cz - cp.z) < TREE_NEAR;
      if (ch.close === close) continue;
      ch.close = close;
      for (const m of ch.near) m.visible = close;
      for (const m of ch.far) m.visible = !close;
    }
  }
  V3.capture = async function (widthPx, camState, aspect) {
    await init();
    const saved = V3.camera(), wasFly = V3.flying;
    if (camState) {
      V3.flying = false;
      V3.setCamera(camState);
    }
    tileRush = true;
    try {
      for (let i = 0; i < 4 && V3.pending(); i++) {
        lastTerrainEdit = 0;
        sync();
      }
    } finally {
      tileRush = false;
    }
    const el = renderer.domElement, size = new THREE.Vector2();
    renderer.getSize(size);
    const ratio = renderer.getPixelRatio();
    const asp = aspect || (size.x / size.y) || 16 / 9;
    const w = Math.round(widthPx), hh = Math.round(widthPx / asp);
    const image = document.createElement('canvas'), mask = document.createElement('canvas');
    image.width = mask.width = w;
    image.height = mask.height = hh;
    // what the mask passes change, put back in finally so a throw cannot leave the view broken
    const swapped = [];
    let target = null, bg = null, fog = null, sceneSwapped = false;
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(w, hh, false);
      camera.aspect = w / hh;
      applyCamera();
      for (const ch of buildingChunks.values()) ch.windows.visible = true;
      treeDetail();
      propDetail();
      drawScene();
      image.getContext('2d').drawImage(el, 0, 0);
      renderer.shadowMap.autoUpdate = false; // the mask passes below need no shadows
      // mask pass: off-screen, no anti-aliasing, raw colours
      target = new THREE.WebGLRenderTarget(w, hh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
      const maskIds = [];
      scene.traverse((o) => {
        if (!o.isMesh) return;
        swapped.push([o, o.material, o.visible]);
        if (o.parent === groups.buildings) return;
        if (o.parent === groups.windows || o.parent === groups.water || o === skyMesh) o.visible = false;
        else o.material = mats.black;
      });
      // one mask per chunk would reuse indices, so render chunk by chunk with an index offset
      bg = scene.background;
      fog = scene.fog;
      sceneSwapped = true;
      scene.background = new THREE.Color(0x000000);
      scene.fog = null;
      const px = new Uint8Array(w * hh * 4), out = new Uint8ClampedArray(w * hh * 4), part = new Uint8Array(w * hh * 4);
      const meshes = groups.buildings.children.filter((m) => m.userData.lod !== 'far');
      for (const m of groups.buildings.children) if (m.userData.lod === 'far') m.visible = false;
      for (const m of meshes) m.visible = false;
      for (const m of meshes) {
        m.visible = true;
        m.material = mats.mask;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(target, 0, 0, w, hh, part);
        const base = maskIds.length;
        let used = false;
        for (let i = 0; i < part.length; i += 4) {
          const n = part[i] | (part[i + 1] << 8) | (part[i + 2] << 16);
          if (!n) continue;
          const id = n + base;
          px[i] = id & 255;
          px[i + 1] = (id >> 8) & 255;
          px[i + 2] = (id >> 16) & 255;
          px[i + 3] = 255;
          used = true;
        }
        if (used) maskIds.push(...m.userData.ids);
        m.material = mats.black; // it still hides the chunks drawn after it
      }
      for (let y = 0; y < hh; y++) out.set(px.subarray((hh - 1 - y) * w * 4, (hh - y) * w * 4), y * w * 4); // GL rows run bottom-up
      mask.getContext('2d').putImageData(new ImageData(out, w, hh), 0, 0);
      return { image, mask, maskIds, size: { w, h: hh }, camera: camState || saved, aspect: asp };
    } finally {
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      for (const [o, mat, vis] of swapped) {
        o.material = mat;
        o.visible = vis;
      }
      if (sceneSwapped) {
        scene.background = bg;
        scene.fog = fog;
      }
      if (target) target.dispose();
      renderer.setPixelRatio(ratio);
      renderer.setSize(size.x, size.y, true);
      camera.aspect = size.x / size.y;
      if (camState) {
        V3.setCamera(saved);
        V3.flying = wasFly;
      }
      V3.resized = true;
    }
  };

  // ---- layout and controls -------------------------------------------------------------------

  function refreshHud() {
    if (!hud) return;
    if (MB.walk && MB.walk.state !== 'off') return hud.replaceChildren(...MB.walk.hud().filter(Boolean));
    hud.replaceChildren(
      h('div', { class: 'v3-bar' },
        ui.chip('Orbit', !V3.flying, 'Drag to turn around a point · wheel zooms · Shift-drag or middle-drag pans · WASD moves', () => setFly(false)),
        ui.chip('Fly', V3.flying, 'Drag to look · WASD to fly · Q / E down / up · Shift is faster (F)', () => setFly(true)),
        MB.closeup ? ui.chip('Better GFX', MB.closeup.on, 'Better graphics near the camera: real trees, bushes and grass', () => MB.closeup.toggle()) : null,
        MB.closeup && MB.closeup.on ? ui.select(String(MB.closeup.radius), [['50', '50 m'], ['80', '80 m'], ['120', '120 m'], ['200', '200 m']], (v) => MB.closeup.setRadius(+v), { title: 'How far from the camera close-up detail reaches' }) : null,
        h('button', { class: 'chip', title: 'Move the 3D camera to what the 2D map is showing', onclick: () => { setFly(false); V3.lookAt(V.cam.x, V.cam.y); } }, 'Go to 2D view'),
        MB.walk ? h('button', { class: 'chip', id: 'v3-walk', title: 'Walk the map as a random person: pick where to land, then W A S D and the mouse, like a game', onclick: () => MB.walk.start() }, 'Walk around') : null,
h('label', { class: 'v3-sun', title: 'Time of day: moves the sun and its shadows' }, 'Sun',
          h('input', { type: 'range', min: '6', max: '19', step: '0.25', value: String(look.hour), oninput: (ev) => V3.setHour(ev.target.value) })),
        ui.chip('Shadows', look.quality === 'high', 'Shadows and soft shading in corners. Turn off if the 3D view feels slow.', () => V3.setQuality(look.quality === 'high' ? 'low' : 'high')),
        h('button', { class: 'chip', id: 'v3-snapshot', title: 'Take a picture from this camera to mark up and export', onclick: () => MB.snapshots.create3d() }, 'Snapshot'),
        MB.liveLink ? MB.liveLink.chip() : null),
      h('div', { class: 'v3-stats' }, ''),
      h('div', { class: 'v3-help' }, V3.flying ? 'Drag: look · W A S D: fly · Q / E: down / up · Shift: faster · F: back to orbit' : 'Drag: orbit · right-drag: look · wheel: zoom · Shift-drag: pan · W A S D: move · F: fly · click a building to select it'));
  }
  V3.setMode = async function (mode) {
    if (mode === V3.mode) return;
    if (mode !== 'full' && MB.walk && MB.walk.state !== 'off') MB.walk.stop();
    V3.mode = mode;
    const app = document.getElementById('app');
    app.classList.toggle('v3-split', mode === 'split');
    app.classList.toggle('v3-full', mode === 'full');
    localStorage.setItem('mb.view3d', mode);
    refreshButtons();
    window.dispatchEvent(new Event('resize'));
    if (mode !== 'off') {
      await init();
      refreshHud();
      V3.resized = true;
    }
    V.request();
  };
  let buttons = null;
  function refreshButtons() {
    if (!buttons) return;
    for (const b of buttons.children) b.classList.toggle('on', b.dataset.mode === V3.mode);
  }
  ui.topbarExtras.push(() => {
    buttons = h('div', { class: 'seg', id: 'v3-modes' }, [['off', '2D', 'Map only'], ['split', 'Split', 'Map and 3D side by side'], ['full', '3D', '3D only']].map(([m, label, tip]) => h('button', { class: 'btn' + (V3.mode === m ? ' on' : ''), dataset: { mode: m }, title: tip + ' (Tab cycles)', onclick: () => V3.setMode(m) }, label)));
    return buttons;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || ui.modalOpen() || V.isTyping(e) || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    V3.setMode({ off: 'split', split: 'full', full: 'off' }[V3.mode]);
  });
  V3.mount = function () {
    host = h('section', { id: 'stage3d' }, (hud = h('div', { class: 'v3-hud' })));
    document.getElementById('stage').after(host);
  };
  V3.mount();
  // Plain triangle data for every mesh in the scene, instanced windows and trees baked out, in
  // the scene's own space (metres, Y up, east = +X, north = -Z). Used by the glTF exporter.
  V3.exportMeshes = async function (include) {
    await init();
    V3.allTiles = tileRush = true; // the whole map, not just round the camera
    try {
      for (let i = 0; i < 6 && V3.pending(); i++) {
        lastTerrainEdit = 0;
        sync();
      }
    } finally {
      V3.allTiles = tileRush = false;
    }
    const out = [];
    const m4 = new THREE.Matrix4(), inst = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), c3 = new THREE.Color();
    for (const k of Object.keys(groups)) {
      if (include && include[k] === false) continue;
      let serial = 0;
      groups[k].traverse((o) => {
        if (!o.isMesh || o.userData.lod === 'far' || (!o.visible && o.userData.lod !== 'near' && k !== 'windows' && k !== 'trees' && k !== 'buildings')) return;
        const g = o.geometry, pos = g.getAttribute('position');
        if (!pos || !pos.count) return;
        const nor = g.getAttribute('normal'), vcol = o.material.vertexColors ? g.getAttribute('color') : null;
        o.updateWorldMatrix(true, false);
        // the part of the buffers actually drawn
        const dr = g.drawRange || { start: 0, count: Infinity };
        let index = null, v0 = 0, vn = pos.count;
        if (g.index) index = g.index.array.slice(dr.start, Math.min(g.index.count, dr.start + dr.count));
        else {
          v0 = dr.start;
          vn = Math.min(pos.count - v0, dr.count);
        }
        if (!vn || (index && !index.length)) return;
        const copies = o.isInstancedMesh ? o.count : 1;
        if (!copies) return;
        const position = new Float32Array(copies * vn * 3), normal = nor ? new Float32Array(copies * vn * 3) : null;
        const hasCol = !!vcol || (o.isInstancedMesh && !!o.instanceColor);
        const color = hasCol ? new Float32Array(copies * vn * 3) : null;
        const outIndex = index ? new Uint32Array(copies * index.length) : null;
        for (let c = 0; c < copies; c++) {
          m4.copy(o.matrixWorld);
          if (o.isInstancedMesh) {
            o.getMatrixAt(c, inst);
            m4.multiply(inst);
            if (o.instanceColor) o.getColorAt(c, c3);
            else c3.setRGB(1, 1, 1);
          }
          n3.getNormalMatrix(m4);
          const base = c * vn * 3;
          for (let i = 0; i < vn; i++) {
            v.fromBufferAttribute(pos, v0 + i).applyMatrix4(m4);
            position[base + i * 3] = v.x;
            position[base + i * 3 + 1] = v.y;
            position[base + i * 3 + 2] = v.z;
            if (normal) {
              v.fromBufferAttribute(nor, v0 + i).applyMatrix3(n3).normalize();
              if (!v.lengthSq()) v.set(0, 1, 0);
              normal[base + i * 3] = v.x;
              normal[base + i * 3 + 1] = v.y;
              normal[base + i * 3 + 2] = v.z;
            }
            if (color) {
              const r = vcol ? vcol.getX(v0 + i) : 1, gg = vcol ? vcol.getY(v0 + i) : 1, b = vcol ? vcol.getZ(v0 + i) : 1;
              color[base + i * 3] = o.isInstancedMesh ? r * c3.r : r;
              color[base + i * 3 + 1] = o.isInstancedMesh ? gg * c3.g : gg;
              color[base + i * 3 + 2] = o.isInstancedMesh ? b * c3.b : b;
            }
          }
          if (outIndex) for (let i = 0; i < index.length; i++) outIndex[c * index.length + i] = index[i] + c * vn;
        }
        let normalOut = normal;
        if (!normalOut) {
          // flat-shaded meshes carry no normals: work smooth ones out from the triangles
          normalOut = new Float32Array(position.length);
          const nt = outIndex ? outIndex.length : position.length / 3;
          for (let i = 0; i < nt; i += 3) {
            const a = (outIndex ? outIndex[i] : i) * 3, b = (outIndex ? outIndex[i + 1] : i + 1) * 3, c = (outIndex ? outIndex[i + 2] : i + 2) * 3;
            const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
            const wx = position[c] - position[a], wy = position[c + 1] - position[a + 1], wz = position[c + 2] - position[a + 2];
            const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
            for (const p of [a, b, c]) {
              normalOut[p] += nx;
              normalOut[p + 1] += ny;
              normalOut[p + 2] += nz;
            }
          }
          for (let i = 0; i < normalOut.length; i += 3) {
            const l = Math.hypot(normalOut[i], normalOut[i + 1], normalOut[i + 2]) || 1;
            normalOut[i] /= l;
            normalOut[i + 1] /= l;
            normalOut[i + 2] /= l;
            if (!(normalOut[i] || normalOut[i + 1] || normalOut[i + 2])) normalOut[i + 1] = 1;
          }
        }
        const mc = o.material.color;
        out.push({
          name: k + '_' + serial++, group: k, position, normal: normalOut, color, index: outIndex,
          material: { name: k, color: color || !mc ? [1, 1, 1] : [mc.r, mc.g, mc.b], opacity: o.material.transparent ? o.material.opacity : 1 },
        });
      });
    }
    return out;
  };
  V3.frameHooks = []; // (dt) => void, run each frame before drawing (js/closeup.js)
  // What js/closeup.js needs: the trees as drawn near a point, the uniform that hides them, and the pieces of the scene.
  V3.closeHost = () => ({
    THREE, scene, camera, renderer, groups, meshGroundAt, U3, refreshHud,
    treesNear(x, y, r) {
      const out = [];
      for (const ch of treeChunks.values()) {
        if (!ch.recs || Math.hypot(ch.cx - x, -ch.cz - y) > r + CHUNK) continue;
        for (const t of ch.recs) if (Math.hypot(t.x - x, t.y - y) < r) out.push(t);
      }
      return out;
    },
    treeVersion: () => treeGen + ':' + treeChunks.size + ':' + gardenGen + ':' + hedgeGen + ':' + buildGen,
    // the doors and windows near a point, as drawn (records of each chunk's windows mesh)
    openingsNear(x, y, r) {
      const out = [];
      for (const ch of buildingChunks.values()) {
        if (!ch.wins || !ch.mesh || !ch.mesh.visible || Math.hypot(ch.cx - x, ch.cy - y) > r + CHUNK) continue;
        for (const w of ch.wins) out.push(w);
      }
      for (const w of railWins) if (Math.hypot(w.x - x, w.y - y) < r + CHUNK) out.push(w);
      for (const w of parkWins) if (Math.hypot(w.x - x, w.y - y) < r + CHUNK) out.push(w);
      return out;
    },
    // the city pieces near a point, as recorded while their buildings were drawn (js/close-city.js)
    // every line's track (close-props.js track: real rails and sleepers over the middle level's)
    tracksNear() { return railTracks; },
    platformsNear() { return railPlatforms; },
    cityNear(x, y, r) {
      const out = [];
      for (const ch of buildingChunks.values()) {
        if (!ch.city || !ch.mesh || !ch.mesh.visible || Math.hypot(ch.cx - x, ch.cy - y) > r + CHUNK) continue;
        for (const o of ch.city) if (Math.hypot(o.x - x, o.y - y) < r + 15) out.push(o); // (a run is placed by its middle)
      }
      for (const o of [railCity, ...viaCity.values()].flat()) if (Math.hypot(o.x - x, o.y - y) < r + 15) out.push(o);
      return out;
    },
    // aerial lines' towers, cabins and cable spans, and antler arches, near a point (the close level
    // draws its own; the middle level's give way by their anchors)
    aerialNear(x, y, r) {
      const near = (p) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r && Math.hypot(p.x - x, p.y - y) < r;
      return {
        towers: aerialRecs.towers.filter(near), cabins: aerialRecs.cabins.filter(near),
        cables: aerialRecs.cables.filter((c) => c.pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < r)),
      };
    },
    archesNear: (x, y, r) => archRecs.filter((a) => Math.hypot(a.x - x, a.y - y) < r + 10),
    hedgesNear(x, y, r) {
      return tileRecs('fences').flat().filter((p) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r && Math.hypot(p.x - x, p.y - y) < r);
    },
    gardenNear(x, y, r) {
      const near = (p) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r && Math.hypot(p.x - x, p.y - y) < r;
      const recs = tileRecs('furniture');
      return { bushes: recs.flatMap((g) => g.bushes).filter(near), flowers: recs.flatMap((g) => g.flowers).filter(near) };
    },
    sea: () => (Tn.exists() ? Tn.seaLevel() : -1e5),
  });
  // For the engine package (export.js): a building's doors and windows exactly as the 3D view lays
  // them out (the `wins` records: map x, y, absolute z of the centre, w, h, outward nx, ny, role, use,
  // up, pn), and the lift of its ground floor above the pad (a house stands on a foundation).
  // Runs addBuilding into throwaway lists, so it works whether or not the 3D view was ever opened.
  V3.loadThree = () => loadThree(); // (addBuilding triangulates with THREE.ShapeUtils)
  V3.openingsOf = function (b) {
    if (!THREE || !b || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) return null;
    const wins = [];
    addBuilding(new Geo(false, false), wins, b);
    return { wins, lift: foundLift(B.type(b.buildingType), b.resolved) };
  };
  // The building "cookbook" for engines (Godot template spike): the editor's own geometry for one
  // building, as plain arrays. pos/col: 3 numbers per corner (three's axes: x east, y up, z south;
  // colours linear); uv: 2 per corner into the pattern sheet (V3.sheetRows); wins: the painted
  // doors and windows (the window shader's records). cookbookReady hands in three.js where there
  // is no browser to load it (only its triangulator is used).
  V3.cookbookReady = async (three) => {
    if (three && !THREE) THREE = three;
    else await loadThree();
    return true;
  };
  V3.buildingParts = function (b) {
    if (!THREE || !b || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) return null;
    const geo = new Geo(false, true), wins = [];
    addBuilding(geo, wins, b);
    return { pos: geo.pos, col: geo.col, uv: geo.uv, wins };
  };
  // The whole 3D scene for engines, built by the editor's own code without drawing it: hand in
  // three.js and a stand-in renderer (anything that takes property writes). Returns the scene's
  // groups (ground, water, roads, rail, furniture, fences, buildings, windows, trees), the
  // materials by name (so an engine can tell which look each mesh takes) and closeHost().
  V3.cookbookScene = async (three, fakeRenderer) => {
    if (three && !THREE) (THREE = three), (V3.THREE = three);
    await init(fakeRenderer);
    V3.allTiles = tileRush = true; // every tile: the engine streams them itself
    for (let i = 0; i < 8 && V3.pending(); i++) {
      lastTerrainEdit = 0;
      sync();
    }
    tileRush = false;
    return { groups, shadeGroup, mats, host: V3.closeHost() };
  };
  // The scene as it is now, for the live link (js/livelink.js): the same shape as cookbookScene's,
  // without building anything.
  V3.liveScene = () => ({ groups, shadeGroup, mats, host: V3.closeHost() });
  // What js/walk.js needs from the 3D view (walking around the map as a person).
  V3.walkHost = () => ({
    THREE, scene, camera, renderer, cam, groups, dirOf, refreshHud, setFly, meshGroundAt,
    stander: objectStander,
    buildingMeshes: () => [...buildingChunks.values()].flatMap((ch) => [ch.mesh, ch.far]).filter(Boolean),
    // meshes worth bumping into and standing on (plain meshes; trees are instanced, see walk.js)
    colliders: () => {
      const out = [...buildingChunks.values()].map((ch) => ch.mesh).filter(Boolean);
      // (furniture and fences carry placed unit shapes, InstancedMeshes: walk.js reads each placement)
      for (const k of ['furniture', 'fences', 'roads', 'rail']) if (groups[k]) groups[k].traverse((o) => { if (o.isMesh && o.visible) out.push(o); });
      return out;
    },
    // a placed rideable (a scooter) hidden while its live copy (js/ride.js) stands in; null: show them all
    hideObject: (id, on) => {
      if (id == null) hiddenObjs.clear();
      else if (on) hiddenObjs.add(id);
      else hiddenObjs.delete(id);
      groups.furniture.traverse((o) => { if (o.userData.objId != null) o.visible = !hiddenObjs.has(o.userData.objId); });
    },
    objectMat,
  });
  V3.debug = () => ({ groups, scene, camera, renderer, buildingChunks, groundChunks, dirty });
})();
