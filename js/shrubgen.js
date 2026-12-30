// Close-up greenery the nature pack doesn't have (CLOSE_DETAIL_PLAN.md): clipped cones, boxwood
// balls, rhododendron, mountain laurel, hydrangea, roses, forsythia, sagebrush, creosote, saw
// palmetto, palms, bamboo, the gajumaru with its aerial roots, the pandanus on its stilts, and the leafy
// skin of a hedge. Built here, in the pack's own way, from the
// pack's own pictures: flat cards, each carrying a painted leaf cluster, needle sprig, leaf or
// flower, scattered over the plant's shape. A model comes out in js/closeup.js's form:
// {h, w, crown: [y0, y1, r], parts: [{geo, tex, foliage, mat}]}, normals already set (out from the
// plant's shape, so it is lit as one soft mass).
(function () {
  const MB = window.MB;
  const SG = (MB.shrubgen = {});

  // where each picture sits in its texture (u0, v0, u1, v1; v up), measured from the pack's PNGs
  const R = {
    cluster: ['Leaves_NormalTree_C.png', 0, 0, 1, 1], // the whole sheet: a scatter of leaf clusters
    sprig: ['Leaf_Pine_C.png', 0.19, 0.04, 0.795, 0.978],
    leafLong: ['Leaves.png', 0.047, 0.564, 0.188, 0.959],
    leafRound: ['Leaves.png', 0.778, 0.728, 0.968, 0.962],
    leafHeart: ['Leaves.png', 0.768, 0.434, 0.969, 0.69],
    frond: ['Leaves.png', 0.009, 0.008, 0.295, 0.552],
    flowerCream: ['Flowers.png', 0.005, 0.547, 0.468, 1.0],
    flowerViolet: ['Flowers.png', 0.553, 0.547, 0.988, 0.988],
    flowerPink: ['Flowers.png', 0.335, 0.305, 0.702, 0.669],
    flowerRed: ['Flowers.png', 0, 0, 0.441, 0.437],
    flowerYellow: ['Flowers.png', 0.641, 0, 1, 0.416],
    bark: ['Bark_NormalTree.jpg', 0, 0, 1, 1],
    solidLeaf: ['Leaves_NormalTree_C.png', 0.505, 0.735, 0.505, 0.735], // one opaque texel: a plain leafy core
  };

  const rng = MB.util.mulberry32; // bit-for-bit the generator this file used to carry its own copy of
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // One part's triangles, by texture
  class Part {
    constructor(region, mat, foliage = true) {
      this.tex = region[0];
      this.mat = mat;
      this.foliage = foliage;
      this.pos = []; this.nrm = []; this.uv = []; this.idx = [];
    }
    vert(p, n, u, v) {
      this.pos.push(p[0], p[1], p[2]);
      this.nrm.push(n[0], n[1], n[2]);
      this.uv.push(u, v);
      return this.pos.length / 3 - 1;
    }
    // a card centred at c, its face towards f, `up` turned by rot about f, w by h metres,
    // showing picture r; lit with normal ln (default: f). anchor 'base' puts c at the bottom edge.
    card(r, c, f, w, h, rot, ln, base) {
      f = norm(f);
      let a = Math.abs(f[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
      let t = norm(cross(a, f)), u = cross(f, t);
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const T = [t[0] * cs + u[0] * sn, t[1] * cs + u[1] * sn, t[2] * cs + u[2] * sn];
      const Up = [u[0] * cs - t[0] * sn, u[1] * cs - t[1] * sn, u[2] * cs - t[2] * sn];
      const n = ln || f, y0 = base ? 0 : -h / 2, y1 = base ? h : h / 2;
      const P = (x, y) => [c[0] + T[0] * x + Up[0] * y, c[1] + T[1] * x + Up[1] * y, c[2] + T[2] * x + Up[2] * y];
      const i0 = this.vert(P(-w / 2, y0), n, r[1], r[2]), i1 = this.vert(P(w / 2, y0), n, r[3], r[2]);
      const i2 = this.vert(P(w / 2, y1), n, r[3], r[4]), i3 = this.vert(P(-w / 2, y1), n, r[1], r[4]);
      this.idx.push(i0, i1, i2, i0, i2, i3);
    }
    // a strip along a spine (points), width per point, picture running along it; lit with normal ln
    strip(r, spine, widths, side, ln) {
      const n0 = this.pos.length / 3;
      spine.forEach((p, i) => {
        const v = r[2] + ((r[4] - r[2]) * i) / (spine.length - 1), w = widths[i] / 2, n = ln ? ln(i) : [0, 1, 0];
        this.vert([p[0] - side[0] * w, p[1] - side[1] * w, p[2] - side[2] * w], n, r[1], v);
        this.vert([p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w], n, r[3], v);
      });
      for (let i = 0; i < spine.length - 1; i++) {
        const a = n0 + i * 2;
        this.idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
    // a closed lumpy solid (core) from a radius function over (theta, phi); plain leaf colour
    blob(c, rx, ry, rz, seg) {
      const r = R.solidLeaf, n0 = this.pos.length / 3, rings = Math.max(4, seg >> 1);
      for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
        const ph = -Math.PI / 2 + (j / rings) * Math.PI, th = (i / seg) * Math.PI * 2;
        const d = [Math.cos(ph) * Math.cos(th), Math.sin(ph), Math.cos(ph) * Math.sin(th)];
        this.vert([c[0] + d[0] * rx, c[1] + d[1] * ry, c[2] + d[2] * rz], norm([d[0] / rx, d[1] / ry, d[2] / rz]), r[1], r[2]);
      }
      for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
        const a = n0 + j * (seg + 1) + i, b = a + seg + 1;
        this.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    build(THREE) {
      if (!this.idx.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setIndex(this.idx);
      g.computeBoundingSphere();
      return { geo: g, tex: this.tex, foliage: this.foliage, mat: this.mat };
    }
  }

  // points spread evenly over a unit sphere (a golden spiral), as directions
  function sphereDirs(n, rand, minY = -1) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2;
      if (y < minY) continue;
      const r = Math.sqrt(1 - y * y), th = i * 2.399963 + rand() * 0.4;
      out.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    return out;
  }
  // an ellipsoid crown's surface: centre c, radii; returns [point, outward normal]
  const onEllipsoid = (c, rx, ry, rz, d, k = 1) => [[c[0] + d[0] * rx * k, c[1] + d[1] * ry * k, c[2] + d[2] * rz * k], norm([d[0] / rx, d[1] / ry, d[2] / rz])];
  const jitterDir = (n, rand, s) => norm([n[0] + (rand() - 0.5) * s, n[1] + (rand() - 0.5) * s, n[2] + (rand() - 0.5) * s]);

  // a bark tube along a spine of points, radius per point, `sides` round; bark repeats every vs metres up
  function tube(part, pts, rads, sides, vs) {
    const n0 = part.pos.length / 3;
    let along = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const ref = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], e1 = norm(cross(t, ref)), e2 = cross(e1, t);
      if (i) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
      for (let k = 0; k <= sides; k++) {
        const th = (k / sides) * Math.PI * 2, d = [e1[0] * Math.cos(th) + e2[0] * Math.sin(th), e1[1] * Math.cos(th) + e2[1] * Math.sin(th), e1[2] * Math.cos(th) + e2[2] * Math.sin(th)];
        part.vert([p[0] + d[0] * rads[i], p[1] + d[1] * rads[i], p[2] + d[2] * rads[i]], d, k / sides, along / vs);
      }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) {
      const a = n0 + i * (sides + 1) + k, b = a + sides + 1;
      part.idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  // ---- the plants ---------------------------------------------------------------------------------
  const MAKERS = {
    // a clipped cone (arborvitae, juniper): a dense skin of needle sprigs over a unit cone (r 1 at
    // the foot, 1 high), laid just outside the middle level's own cone, which stays as its core
    Gen_ConeShell(rand) {
      const sp = new Part(R.sprig, 'Leaves_Pine');
      const slope = Math.atan2(1, 1);
      for (let i = 0; i < 520; i++) {
        const y = Math.pow(rand(), 0.8) * 0.97, th = rand() * Math.PI * 2, rr = (1 - y) * 1.04 + 0.02;
        const n = norm([Math.cos(th), 0.75, Math.sin(th)]);
        const p = [Math.cos(th) * rr, y + 0.02, Math.sin(th) * rr];
        const s = 0.16 + 0.12 * (1 - y);
        sp.card(R.sprig, p, jitterDir([n[0], n[1] * 0.4, n[2]], rand, 0.9), s * 0.7, s * 1.25, rand() * Math.PI * 2, n);
      }
      return { parts: [sp], h: 1, w: 2, crown: [0, 1, 1] };
    },
    // boxwood: a tight clipped ball of small leaf clusters on a plain leafy core (unit: 1 m across, 0.9 high)
    Gen_Boxwood(rand) {
      const c = [0, 0.45, 0], core = new Part(R.cluster, 'core'), lf = new Part(R.cluster, 'Leaves');
      core.blob(c, 0.44, 0.4, 0.44, 12);
      for (const d of sphereDirs(420, rand, -0.55)) {
        const [p, n] = onEllipsoid(c, 0.49, 0.44, 0.49, d);
        lf.card(R.cluster, p, jitterDir(n, rand, 0.7), 0.24, 0.24, rand() * 6.28, n);
      }
      return { parts: [core, lf], h: 0.9, w: 1, crown: [0, 0.9, 0.5] };
    },
    // rhododendron: a mound of rosettes of long glossy leaves, pink trusses on many (1.6 m across, 1.3 high)
    Gen_Rhododendron(rand, o = {}) {
      const c = [0, 0.55, 0], core = new Part(R.cluster, 'core'), lf = new Part(R.leafLong, 'Leaves'), fl = new Part(R.flowerPink, 'Flowers');
      core.blob(c, 0.5, 0.38, 0.5, 12);
      const leafR = o.leaf || R.leafLong, flR = o.flower || R.flowerPink, L = o.leafLen || 0.28;
      for (const d of sphereDirs(o.rosettes || 95, rand, -0.35)) {
        // rosettes at more than one depth, so the mound reads as leaves all the way in
        const [p, n] = onEllipsoid(c, 0.78, 0.68, 0.78, d, 0.82 + rand() * 0.2);
        const k = 6 + Math.floor(rand() * 3);
        for (let j = 0; j < k; j++) {
          // leaves radiate from the rosette's middle, tipped a little outward
          const a = (j / k) * Math.PI * 2 + rand() * 0.3;
          let t = norm(cross(n, [0, 1, 0]));
          if (!isFinite(t[0])) t = [1, 0, 0];
          const u = cross(n, t), dir = norm([t[0] * Math.cos(a) + u[0] * Math.sin(a) + n[0] * 0.35, t[1] * Math.cos(a) + u[1] * Math.sin(a) + n[1] * 0.35, t[2] * Math.cos(a) + u[2] * Math.sin(a) + n[2] * 0.35]);
          const mid = [p[0] + dir[0] * L * 0.5, p[1] + dir[1] * L * 0.5, p[2] + dir[2] * L * 0.5];
          // the leaf lies across the rosette: its face towards the rosette's own outward normal
          const face = norm(cross(dir, cross(n, dir)));
          leafCard(lf, leafR, mid, dir, face, L * 0.38, L, n);
        }
        if (rand() < (o.bloom != null ? o.bloom : 0.6)) for (let j = 0; j < 5; j++) {
          const q = jitterDir(n, rand, 1.6), fp = [p[0] + n[0] * 0.07 + q[0] * 0.07, p[1] + n[1] * 0.07 + q[1] * 0.07 + 0.03, p[2] + n[2] * 0.07 + q[2] * 0.07];
          fl.card(flR, fp, q, 0.09, 0.09, rand() * 6.28, n);
        }
      }
      fl.mat = 'Flowers';
      return { parts: [core, lf, fl], h: 1.3, w: 1.6, crown: [0, 1.3, 0.8] };
    },
    // mountain laurel: as the rhododendron, smaller leaves and pale pink-white cups (1.6 m across, 1.3 high)
    Gen_Laurel(rand) {
      return MAKERS.Gen_Rhododendron(rand, { leafLen: 0.23, rosettes: 110, flower: R.flowerCream, bloom: 0.45 });
    },
    // hydrangea: a loose leafy ball with big round flower heads (1.4 m across, 1.2 high)
    Gen_Hydrangea(rand) {
      const c = [0, 0.55, 0], lf = new Part(R.cluster, 'Leaves'), fl = new Part(R.flowerCream, 'Flowers');
      for (const d of sphereDirs(300, rand, -0.5)) {
        const [p, n] = onEllipsoid(c, 0.62, 0.55, 0.62, d, 0.75 + rand() * 0.3);
        lf.card(R.cluster, p, jitterDir(n, rand, 1.2), 0.42, 0.42, rand() * 6.28, n);
      }
      for (const d of sphereDirs(16, rand, -0.1)) {
        const [h, n] = onEllipsoid(c, 0.62, 0.55, 0.62, d, 1.02);
        for (let j = 0; j < 24; j++) {
          const q = norm([rand() - 0.5, rand() - 0.5, rand() - 0.5]);
          fl.card(R.flowerCream, [h[0] + q[0] * 0.14, h[1] + q[1] * 0.14, h[2] + q[2] * 0.14], q, 0.13, 0.13, rand() * 6.28, n);
        }
      }
      return { parts: [lf, fl], h: 1.2, w: 1.4, crown: [0, 1.2, 0.7] };
    },
    // roses: an open shrub of small leaves, flowers scattered through it (1.1 m across, 1 high)
    Gen_Rose(rand) {
      const c = [0, 0.5, 0], lf = new Part(R.cluster, 'Leaves'), fl = new Part(R.flowerRed, 'Flowers');
      for (const d of sphereDirs(260, rand, -0.5)) {
        const [p, n] = onEllipsoid(c, 0.5, 0.48, 0.5, d, 0.6 + rand() * 0.45);
        lf.card(R.cluster, p, jitterDir(n, rand, 1.4), 0.26, 0.26, rand() * 6.28, n);
      }
      for (const d of sphereDirs(34, rand, -0.2)) {
        const [p, n] = onEllipsoid(c, 0.5, 0.48, 0.5, d, 1.0);
        fl.card(R.flowerRed, p, jitterDir(n, rand, 0.6), 0.1, 0.1, rand() * 6.28, n);
      }
      return { parts: [lf, fl], h: 1, w: 1.1, crown: [0, 1, 0.55] };
    },
    // forsythia: long arching wands from the foot, thick with yellow flowers (2 m across, 1.7 high)
    Gen_Forsythia(rand) {
      const fl = new Part(R.flowerYellow, 'Flowers'), lf = new Part(R.cluster, 'Leaves');
      for (let w = 0; w < 34; w++) {
        const th = rand() * Math.PI * 2, reach = 0.6 + rand() * 0.45, top = 1.2 + rand() * 0.5;
        for (let i = 2; i <= 22; i++) {
          const s = i / 22, x = Math.cos(th) * reach * s * 1.2, z = Math.sin(th) * reach * s * 1.2, y = top * Math.sin(s * Math.PI * 0.8) * (1 - s * 0.25);
          const n = norm([Math.cos(th), 0.7, Math.sin(th)]);
          for (let j = 0; j < 2; j++) fl.card(R.flowerYellow, [x + (rand() - 0.5) * 0.09, y + (rand() - 0.5) * 0.05, z + (rand() - 0.5) * 0.09], jitterDir(n, rand, 1.5), 0.11, 0.11, rand() * 6.28, n);
          if (i % 3 === 0) lf.card(R.cluster, [x, y - 0.03, z], jitterDir(n, rand, 1), 0.16, 0.16, rand() * 6.28, n);
        }
      }
      return { parts: [lf, fl], h: 1.7, w: 2, crown: [0, 1.7, 1] };
    },
    // sagebrush: a low silvery dome of small clusters (1.2 m across, 0.9 high; the colour comes from the species)
    Gen_Sage(rand) {
      const c = [0, 0.42, 0], lf = new Part(R.cluster, 'Leaves');
      for (const d of sphereDirs(240, rand, -0.6)) {
        const [p, n] = onEllipsoid(c, 0.6, 0.45, 0.6, d, 0.55 + rand() * 0.5);
        lf.card(R.cluster, p, jitterDir(n, rand, 1.3), 0.22, 0.22, rand() * 6.28, n);
      }
      return { parts: [lf], h: 0.9, w: 1.2, crown: [0, 0.9, 0.6] };
    },
    // creosote: an open vase of thin dark stems with small tufts along them (1.6 m across, 1.6 high)
    Gen_Creosote(rand) {
      const st = new Part(R.bark, 'Bark', false), lf = new Part(R.cluster, 'Leaves');
      for (let k = 0; k < 26; k++) {
        const th = k * 2.399963 + rand() * 0.4, lean = 0.12 + rand() * 0.55, len = 1.05 + rand() * 0.5;
        const spine = [], wid = [];
        for (let i = 0; i <= 5; i++) {
          const s = i / 5;
          spine.push([Math.cos(th) * lean * s * len, len * s, Math.sin(th) * lean * s * len]);
          wid.push(0.035 * (1 - s * 0.7));
        }
        const side = [-Math.sin(th), 0, Math.cos(th)], out = norm([Math.cos(th), 0.3, Math.sin(th)]);
        st.strip(R.bark, spine, wid, side, () => out);
        for (let i = 2; i <= 5; i++) {
          const p = spine[i];
          for (let j = 0; j < 5; j++) lf.card(R.cluster, [p[0] + (rand() - 0.5) * 0.24, p[1] + (rand() - 0.5) * 0.2, p[2] + (rand() - 0.5) * 0.24], jitterDir(out, rand, 1.6), 0.25, 0.25, rand() * 6.28, out);
        }
      }
      return { parts: [st, lf], h: 1.6, w: 1.6, crown: [0.3, 1.6, 0.8] };
    },
    // saw palmetto: fans of long leaflets on stalks rising from the ground (1.8 m across, 1.2 high)
    Gen_Palmetto(rand) {
      const lf = new Part(R.leafLong, 'Leaves'), st = new Part(R.bark, 'Bark', false);
      for (let k = 0; k < 19; k++) {
        // (the outer fans low, near the ground; the inner ones up on their stalks)
        const th = k * 2.399963 + rand() * 0.3, outer = k < 9, lean = outer ? 0.75 + rand() * 0.2 : 0.2 + rand() * 0.45, len = outer ? 0.42 + rand() * 0.2 : 0.65 + rand() * 0.3;
        const tip = [Math.cos(th) * lean * len, len * (1 - lean * 0.4), Math.sin(th) * lean * len];
        const out = norm([Math.cos(th) * 0.6, 0.8, Math.sin(th) * 0.6]);
        st.strip(R.bark, [[0, 0, 0], [tip[0] * 0.45, tip[1] * 0.6, tip[2] * 0.45], tip], [0.03, 0.022, 0.014], [-Math.sin(th), 0, Math.cos(th)], () => out);
        // the fan: leaflets spread in a half circle, in the plane facing out along the stalk
        const side = [-Math.sin(th), 0, Math.cos(th)];
        for (let j = 0; j < 11; j++) {
          const a = -1.35 + (j / 10) * 2.7, dir = norm([out[0] * Math.cos(a) + side[0] * Math.sin(a), out[1] * Math.cos(a) + side[1] * Math.sin(a), out[2] * Math.cos(a) + side[2] * Math.sin(a)]);
          const L = 0.5 + rand() * 0.12, mid = [tip[0] + dir[0] * L * 0.5, tip[1] + dir[1] * L * 0.5, tip[2] + dir[2] * L * 0.5];
          leafCard(lf, R.leafLong, mid, dir, norm(cross(dir, side)), 0.09, L, out);
        }
      }
      return { parts: [st, lf], h: 1.35, w: 2, crown: [0, 1.35, 1] };
    },
    // bramble: a low wide tangle, leaves heaped in humps down to the ground, long canes arching out over them (2.6 m across, 1.2 high)
    Gen_Bramble(rand) {
      const lf = new Part(R.cluster, 'Leaves'), st = new Part(R.bark, 'Bark', false), core = new Part(R.cluster, 'core');
      const humps = [[0, 0, 0.8, 0.95], [0.62, 0.2, 0.6, 0.72], [-0.55, 0.4, 0.66, 0.82], [-0.2, -0.62, 0.62, 0.68], [0.45, -0.5, 0.56, 0.85]];
      for (const [x, z, r, h] of humps) {
        core.blob([x, h * 0.3, z], r * 0.72, h * 0.56, r * 0.72, 9);
        for (const d of sphereDirs(105, rand, -0.25)) { const [p, n] = onEllipsoid([x, h * 0.25, z], r, h * 0.75, r, d, 0.86 + rand() * 0.2); if (p[1] > 0.02) lf.card(R.cluster, p, jitterDir(n, rand, 1.1), 0.3, 0.3, rand() * 6.28, n); }
      }
      for (let k = 0; k < 17; k++) {
        const th = k * 2.399963, c = Math.cos(th), s = Math.sin(th), top = 0.85 + rand() * 0.35, reach = 0.95 + rand() * 0.35, r0 = 0.2 + rand() * 0.25, spine = [];
        for (let i = 0; i <= 6; i++) { const q = i / 6; spine.push([c * (r0 + (reach - r0) * q), 0.45 + (top - 0.45) * Math.sin(Math.min(1, q * 1.5) * 1.57) - Math.max(0, q - 0.55) * top * 1.35, s * (r0 + (reach - r0) * q)]); }
        const out = norm([c, 0.8, s]); st.strip(R.bark, spine, spine.map((_, i) => 0.022 * (1 - i * 0.1)), [-s, 0, c], () => out);
        for (let i = 1; i <= 6; i++) for (let j = 0; j < 2; j++) lf.card(R.cluster, spine[i].map((e) => e + (rand() - 0.5) * 0.08), jitterDir(out, rand, 1.3), 0.2, 0.2, rand() * 6.28, out);
      }
      return { parts: [core, st, lf], h: 1.2, w: 2.6, crown: [0, 1.2, 1.3] };
    },
    // huckleberry: many fine twigs from the ground, small leaves in loose flat layers (1.4 m across, 1 high)
    Gen_Huckleberry(rand) {
      const lf = new Part(R.cluster, 'Leaves'), st = new Part(R.bark, 'Bark', false);
      for (let k = 0; k < 30; k++) {
        const th = k * 2.399963, q = Math.sqrt((k + 0.5) / 30), r = 0.6 * q, h = 0.9 - 0.42 * q * q + (rand() - 0.5) * 0.14, c = Math.cos(th), s = Math.sin(th), tip = [c * r, h, s * r], out = norm([c * q, 0.9, s * q]);
        st.strip(R.bark, [[c * r * 0.2, 0, s * r * 0.2], [c * r * 0.6, h * 0.5, s * r * 0.6], tip], [0.018, 0.013, 0.007], [-s, 0, c], () => out);
        for (let j = 0; j < 9; j++) { const g = 0.3 + 0.7 * ((j + 1) / 9), p = [c * r * (0.3 + 0.7 * g) + (rand() - 0.5) * 0.24, h * g + (rand() - 0.5) * 0.06, s * r * (0.3 + 0.7 * g) + (rand() - 0.5) * 0.24]; lf.card(R.cluster, p, jitterDir(out, rand, 0.8), 0.2, 0.2, rand() * 6.28, out); }
      }
      return { parts: [st, lf], h: 1, w: 1.4, crown: [0, 1, 0.7] };
    },
    // a shrub willow: a sheaf of long whips from one foot, narrow leaves all the way up (2.2 m across, 2.2 high)
    Gen_Willow(rand) {
      const lf = new Part(R.leafLong, 'Leaves'), st = new Part(R.bark, 'Bark', false);
      for (let k = 0; k < 34; k++) {
        const th = k * 2.399963, c = Math.cos(th), s = Math.sin(th), lean = 0.1 + 0.9 * Math.sqrt((k + 0.5) / 34), H = 2.15 - 0.55 * lean * lean + (rand() - 0.5) * 0.2, spine = [];
        for (let i = 0; i <= 6; i++) { const q = i / 6; spine.push([c * lean * q ** 1.4, H * q, s * lean * q ** 1.4]); }
        const out = norm([c, 0.35, s]); st.strip(R.bark, spine, spine.map((_, i) => 0.03 * (1 - i * 0.13)), [-s, 0, c], () => out);
        for (let i = 1; i <= 6; i++) for (let j = 0; j < 5; j++) { const a = rand() * 6.28, d = norm([Math.cos(a) + c * 0.4, 0.75, Math.sin(a) + s * 0.4]), p = spine[i], b = 0.2 * (rand() - 0.5); leafCard(lf, R.leafLong, [p[0] + d[0] * 0.13, p[1] + d[1] * 0.13 + b, p[2] + d[2] * 0.13], d, norm(cross(d, [-d[2], 0.2, d[0]])), 0.075, 0.28, out); }
      }
      return { parts: [st, lf], h: 2.2, w: 2.2, crown: [0, 2.2, 1.1] };
    },
    // bougainvillea: a sprawling mound all but hidden under its papery flowers (2.8 m across, 2.2 high)
    Gen_Bougainvillea(rand) {
      const lf = new Part(R.cluster, 'Leaves'), fl = new Part(R.flowerRed, 'Flowers'), c = [0, 0.85, 0];
      for (const d of sphereDirs(330, rand, -0.6)) { const [p, n] = onEllipsoid(c, 1.25, 1.2, 1.25, d, 0.72 + rand() * 0.34); if (p[1] > 0.03) lf.card(R.cluster, p, jitterDir(n, rand, 1.2), 0.42, 0.42, rand() * 6.28, n); }
      for (const d of sphereDirs(85, rand, -0.35)) { const [h, n] = onEllipsoid(c, 1.28, 1.24, 1.28, d, 0.94 + rand() * 0.14); if (h[1] < 0.1) continue; for (let j = 0; j < 7; j++) { const q = jitterDir(n, rand, 1.6); fl.card(R.flowerRed, [h[0] + q[0] * 0.14, h[1] + q[1] * 0.14, h[2] + q[2] * 0.14], q, 0.15, 0.15, rand() * 6.28, n); } }
      return { parts: [lf, fl], h: 2.15, w: 2.7, crown: [0, 2.15, 1.35] };
    },
    // elephant ears (colocasia, New Orleans' gardens): a clump of long stalks rising and leaning out
    // from the ground, each ending in a great heart-shaped leaf hung tip down (1.6 m across, 1.4 high)
    Gen_ElephantEar(rand) {
      const st = new Part(R.leafLong, 'Leaves'), lf = new Part(R.leafHeart, 'Leaves');
      const n = 9;
      for (let k = 0; k < n; k++) {
        const th = (k / n) * Math.PI * 2 + rand() * 0.5, lean = 0.25 + rand() * 0.35, H = 0.75 + rand() * 0.55;
        const tip = [Math.cos(th) * lean * H, H, Math.sin(th) * lean * H], side = [-Math.sin(th), 0, Math.cos(th)];
        // the stalk: a narrow strip from the ground to the leaf
        const spine = [], wid = [];
        for (let i = 0; i <= 4; i++) { const t = i / 4; spine.push([tip[0] * t * t, H * t, tip[2] * t * t]); wid.push(0.045 - t * 0.02); }
        st.strip(R.leafLong, spine, wid, side, () => norm([Math.cos(th), 0.4, Math.sin(th)]));
        // the leaf: hung from the stalk's top, its blade tipped down and out, about 0.6 m long
        const L = 0.5 + rand() * 0.3, down = 0.55 + rand() * 0.35, dir = norm([Math.cos(th) * (1 - down), -down, Math.sin(th) * (1 - down)]);
        const face = norm([Math.cos(th) * down, 1 - down * 0.5, Math.sin(th) * down]), mid = [tip[0] + dir[0] * L * 0.45, tip[1] + dir[1] * L * 0.45, tip[2] + dir[2] * L * 0.45];
        leafCard(lf, R.leafHeart, mid, dir, face, L * 0.85, L, face);
      }
      return { parts: [st, lf], h: 1.4, w: 1.6, crown: [0, 1.4, 0.8] };
    },
    // a banana: a clump of three or four smooth green pseudostems, the tallest about 3 m, each topped
    // with long paddle leaves arching out and down, a few torn into strips along the veins
    Gen_Banana(rand) {
      const st = new Part(R.bark, 'Bark', false), lf = new Part(R.leafLong, 'Leaves');
      const stems = 3 + Math.floor(rand() * 2);
      for (let s = 0; s < stems; s++) {
        const a0 = rand() * Math.PI * 2, o = s ? 0.18 + rand() * 0.2 : 0, H = s ? 1.4 + rand() * 1.2 : 2.9, bx = Math.cos(a0) * o, bz = Math.sin(a0) * o;
        tube(st, [[bx, -0.05, bz], [bx * 1.1, H * 0.5, bz * 1.1], [bx * 1.2, H, bz * 1.2]], [0.11, 0.09, 0.07], 8, 0.4);
        for (let k = 0, n = 5 + Math.floor(rand() * 3); k < n; k++) {
          const th = k * 2.399963 + rand() * 0.4, rise = 0.5 - k * 0.07, L = 1.1 + rand() * 0.5, side = [-Math.sin(th), 0, Math.cos(th)];
          const spine = [], wid = [];
          for (let i = 0; i <= 6; i++) { const t = i / 6; spine.push([bx * 1.2 + Math.cos(th) * L * t, H + rise * t * 1.6 - t * t * (0.9 + rand() * 0.2), bz * 1.2 + Math.sin(th) * L * t]); wid.push(0.24 * Math.sin(Math.PI * Math.min(0.97, t * 0.9 + 0.06))); }
          lf.strip(R.leafLong, spine, wid, side, () => norm([Math.cos(th) * 0.25, 1, Math.sin(th) * 0.25]));
        }
      }
      return { parts: [st, lf], h: 3.4, w: 2.6, crown: [1.4, 3.4, 1.3] };
    },
    // a bamboo clump (madake, rural Japan's groves): fifteen-odd tall smooth culms, 6-9 m, rising
    // close together and leaning out a little as they go up, the top third feathered with sprays of
    // narrow leaves drooping out from the culm
    Gen_Bamboo(rand) {
      const st = new Part(R.bark, 'Bark', false), lf = new Part(R.leafLong, 'Leaves');
      const culms = 14 + Math.floor(rand() * 5);
      let top = 0;
      for (let s = 0; s < culms; s++) {
        const a0 = rand() * Math.PI * 2, o = Math.sqrt(rand()) * 0.7, H = 6 + rand() * 3, lean = 0.4 + rand() * 0.9;
        const bx = Math.cos(a0) * o, bz = Math.sin(a0) * o, dx = Math.cos(a0) * lean, dz = Math.sin(a0) * lean;
        const at = (t) => [bx + dx * t * t, H * t, bz + dz * t * t];
        tube(st, [at(0), at(0.35), at(0.7), at(1)].map((p, i) => (i ? p : [p[0], -0.05, p[2]])), [0.055, 0.05, 0.04, 0.02], 6, 0.3);
        top = Math.max(top, H);
        for (let k = 0, n = 9 + Math.floor(rand() * 4); k < n; k++) {
          const t = 0.58 + (k / n) * 0.42, c = at(t), th = rand() * Math.PI * 2, L = 0.45 + rand() * 0.25;
          const dir = norm([Math.cos(th), -0.35 - rand() * 0.4, Math.sin(th)]), face = norm([Math.cos(th) * 0.3, 1, Math.sin(th) * 0.3]);
          for (let j = 0; j < 3; j++) {
            const d2 = norm([dir[0] + (rand() - 0.5) * 0.6, dir[1], dir[2] + (rand() - 0.5) * 0.6]);
            leafCard(lf, R.leafLong, [c[0] + d2[0] * L * 0.55, c[1] + d2[1] * L * 0.55, c[2] + d2[2] * L * 0.55], d2, face, L * 0.22, L, face);
          }
        }
      }
      return { parts: [st, lf], h: top + 0.3, w: 3.6, crown: [top * 0.55, top + 0.3, 1.8] };
    },
    // a sago palm (cycad): a short shaggy trunk under a stiff rosette of glossy feather fronds arching
    // out level and a little up (1.8 m across, 1.1 high)
    Gen_Sago(rand) {
      const tr = new Part(R.bark, 'Bark', false), fr = new Part(R.frond, 'Leaves');
      tube(tr, [[0, -0.05, 0], [0, 0.2, 0], [0, 0.42, 0]], [0.2, 0.18, 0.15], 8, 0.4);
      for (let k = 0; k < 18; k++) {
        const th = k * 2.399963 + rand() * 0.2, rise = 0.15 + rand() * 0.45, L = 0.8 + rand() * 0.25, side = [-Math.sin(th), 0, Math.cos(th)];
        const spine = [], wid = [];
        for (let i = 0; i <= 6; i++) { const s = i / 6; spine.push([Math.cos(th) * L * s, 0.42 + rise * s * 1.4 - s * s * 0.35, Math.sin(th) * L * s]); wid.push(0.3 * Math.sin(Math.PI * Math.min(0.95, s * 0.85 + 0.1))); }
        fr.strip(R.frond, spine, wid, side, () => norm([Math.cos(th) * 0.3, 1, Math.sin(th) * 0.3]));
      }
      return { parts: [tr, fr], h: 1.1, w: 1.8, crown: [0.3, 1.1, 0.9] };
    },
    // a palm: a ringed, slightly leaning trunk, a crown of long drooping fronds (crown 2.8 m across)
    Gen_Palm(rand) {
      const tr = new Part(R.bark, 'Bark', false), fr = new Part(R.frond, 'Leaves');
      const H = 6.2, lean = 0.35 + rand() * 0.3, seg = 10, sides = 8;
      const at = (s) => [lean * s * s, H * s, 0];
      const n0 = 0;
      for (let j = 0; j <= seg; j++) {
        const s = j / seg, c = at(s), r = 0.2 - 0.06 * s + (j % 2 ? 0.012 : 0);
        for (let i = 0; i <= sides; i++) {
          const a = (i / sides) * Math.PI * 2, d = [Math.cos(a), 0, Math.sin(a)];
          tr.vert([c[0] + d[0] * r, c[1], c[2] + d[2] * r], d, i / sides, s * 6);
        }
      }
      for (let j = 0; j < seg; j++) for (let i = 0; i < sides; i++) {
        const a = n0 + j * (sides + 1) + i, b = a + sides + 1;
        tr.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
      const top = at(1);
      for (let k = 0; k < 13; k++) {
        const th = (k / 13) * Math.PI * 2 + rand() * 0.3, rise = 0.5 + rand() * 0.5, L = 2.2 + rand() * 0.6;
        const spine = [], wid = [];
        for (let i = 0; i <= 7; i++) {
          const s = i / 7;
          spine.push([top[0] + Math.cos(th) * L * s, top[1] + rise * s - (s * s) * (rise + 1.1), top[2] + Math.sin(th) * L * s]);
          wid.push(0.75 * Math.sin(Math.PI * Math.min(0.95, s * 0.9 + 0.08)));
        }
        const side = [-Math.sin(th), 0, Math.cos(th)];
        fr.strip(R.frond, spine, wid, side, () => norm([Math.cos(th) * 0.4, 1, Math.sin(th) * 0.4]));
      }
      return { parts: [tr, fr], h: H + 0.6, w: 5, crown: [H - 1.6, H + 0.6, 2.5] };
    },
    // a gajumaru (banyan, Okinawa): a few stems fused into one fluted trunk with buttresses at the
    // foot, limbs spreading out under a low, wide, dense dome, and a curtain of aerial roots hanging
    // from the limbs, some down to the ground, where they thicken into props (9 m across, 7 high)
    Gen_Gajumaru(rand) {
      const tr = new Part(R.bark, 'Bark', false), core = new Part(R.cluster, 'core'), lf = new Part(R.cluster, 'Leaves');
      const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const curve = (a, b, c, n) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n; out.push(lerp(lerp(a, b, t), lerp(b, c, t), t)); } return out; };
      const limbs = [];
      for (let k = 0; k < 5; k++) {
        const th = (k / 5) * Math.PI * 2 + rand() * 0.5, c = Math.cos(th), sn = Math.sin(th);
        const foot = [c * 0.45, -0.1, sn * 0.45], mid = [c * 0.35, 1.8, sn * 0.35], fork = [c * 1.2, 3.3 + rand() * 0.4, sn * 1.2];
        tube(tr, curve(foot, mid, fork, 6), [0.42, 0.36, 0.32, 0.3, 0.27, 0.24, 0.21], 7, 0.6);
        // the limb on out under the crown, and a lesser one off it
        const tip = [c * (3.3 + rand() * 0.6), 4.3 + rand() * 0.5, sn * (3.3 + rand() * 0.6)];
        tube(tr, curve(fork, [c * 2.2, 4.1, sn * 2.2], tip, 5), [0.21, 0.17, 0.14, 0.11, 0.08, 0.05], 6, 0.6);
        const t2 = th + (rand() - 0.5) * 1.2, tip2 = [Math.cos(t2) * 2.8, 5.0 + rand() * 0.5, Math.sin(t2) * 2.8];
        tube(tr, curve(fork, [Math.cos(t2) * 1.6, 4.4, Math.sin(t2) * 1.6], tip2, 4), [0.15, 0.11, 0.08, 0.06, 0.04], 5, 0.6);
        limbs.push(curve(fork, [c * 2.2, 4.1, sn * 2.2], tip, 8), curve(fork, [Math.cos(t2) * 1.6, 4.4, Math.sin(t2) * 1.6], tip2, 8));
      }
      // buttresses: thin flared flutes at the foot between the stems
      for (let k = 0; k < 7; k++) {
        const th = (k / 7) * Math.PI * 2 + 0.3, c = Math.cos(th), sn = Math.sin(th);
        tube(tr, [[c * 1.3, -0.1, sn * 1.3], [c * 0.9, 0.25, sn * 0.9], [c * 0.55, 0.9, sn * 0.55], [c * 0.4, 1.5, sn * 0.4]], [0.07, 0.11, 0.13, 0.1], 5, 0.6);
      }
      // the aerial roots: hanging from points along the limbs; about one in five down to the ground
      for (let i = 0; i < 64; i++) {
        const L = limbs[i % limbs.length], p = L[2 + Math.floor(rand() * (L.length - 3))];
        const ground = rand() < 0.2, end = ground ? -0.1 : p[1] - 0.8 - rand() * (p[1] - 1.2);
        const sway = [(rand() - 0.5) * 0.4, 0, (rand() - 0.5) * 0.4], n = ground ? 6 : 4, pts = [], rr = [];
        const r0 = ground ? 0.05 + rand() * 0.05 : 0.012 + rand() * 0.016;
        for (let j = 0; j <= n; j++) {
          const t = j / n;
          pts.push([p[0] + sway[0] * Math.sin(t * 3), p[1] + (end - p[1]) * t, p[2] + sway[2] * Math.sin(t * 3)]);
          rr.push(ground ? r0 * (0.6 + 0.6 * t) : r0 * (1 - 0.5 * t));
        }
        tube(tr, pts, rr, ground ? 5 : 3, 0.3);
      }
      // the crown: a low, wide dome, dense, on a plain leafy core
      const c = [0, 5.3, 0];
      core.blob(c, 4.0, 1.5, 4.0, 14);
      for (const d of sphereDirs(900, rand, -0.5)) {
        const [p, n] = onEllipsoid(c, 4.5, 1.75, 4.5, d, 0.85 + rand() * 0.2);
        lf.card(R.cluster, p, jitterDir(n, rand, 0.9), 0.75, 0.75, rand() * 6.28, n);
      }
      return { parts: [tr, core, lf], h: 7.1, w: 9.2, crown: [0, 7.1, 4.6] };
    },
    // a pandanus (screw pine): a forking trunk raised on a cone of stilt roots, each branch ending in
    // a spiral rosette of long, arching sword leaves (3.6 m across, 4.6 high)
    Gen_Pandanus(rand) {
      const tr = new Part(R.bark, 'Bark', false), lf = new Part(R.leafLong, 'Leaves');
      const lean = [(rand() - 0.5) * 0.5, 0, (rand() - 0.5) * 0.5];
      const base = [0, 1.1, 0], fork = [lean[0], 2.6, lean[2]];
      tube(tr, [base, [lean[0] * 0.5, 1.85, lean[2] * 0.5], fork], [0.15, 0.13, 0.12], 7, 0.5);
      // the stilt roots: straight props from the trunk's foot out and down to the ground
      for (let k = 0; k < 9; k++) {
        const th = (k / 9) * Math.PI * 2 + rand() * 0.4, z0 = 0.5 + rand() * 0.9, out = 0.55 + rand() * 0.55;
        tube(tr, [[Math.cos(th) * 0.1, z0, Math.sin(th) * 0.1], [Math.cos(th) * out * 0.55, z0 * 0.45, Math.sin(th) * out * 0.55], [Math.cos(th) * out, -0.1, Math.sin(th) * out]], [0.045, 0.04, 0.035], 4, 0.4);
      }
      // the branches and their rosettes
      const nb = 4 + Math.floor(rand() * 2);
      for (let b = 0; b < nb; b++) {
        const th = (b / nb) * Math.PI * 2 + rand() * 0.5, reach = 0.9 + rand() * 0.4;
        const tip = [fork[0] + Math.cos(th) * reach, 3.6 + rand() * 0.5, fork[2] + Math.sin(th) * reach];
        tube(tr, [fork, [fork[0] + Math.cos(th) * reach * 0.5, 3.0, fork[2] + Math.sin(th) * reach * 0.5], tip], [0.09, 0.07, 0.06], 5, 0.5);
        for (let j = 0; j < 34; j++) {
          const a = j * 2.399963, up = 0.1 + (j / 34) * 0.85, L = 1.6 + rand() * 0.5, spine = [], wid = [];
          for (let i = 0; i <= 5; i++) {
            const t = i / 5;
            spine.push([tip[0] + Math.cos(a) * L * t * (1 - up * 0.4), tip[1] + L * t * up - t * t * L * 0.65, tip[2] + Math.sin(a) * L * t * (1 - up * 0.4)]);
            wid.push(0.16 * Math.sin(Math.PI * Math.min(0.92, t * 0.85 + 0.12)));
          }
          lf.strip(R.leafLong, spine, wid, [-Math.sin(a), 0, Math.cos(a)], () => norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]));
        }
      }
      return { parts: [tr, lf], h: 4.6, w: 3.6, crown: [2.4, 4.6, 1.8] };
    },
    // the leafy skin of a hedge bay: a unit box (1 long in x, 1 wide in z, 1 high) of clusters,
    // drawn over the middle level's box; scaled to each bay (js/closeup.js)
    Gen_HedgeShell(rand) {
      const lf = new Part(R.cluster, 'Leaves');
      const face = (n, P, count, sz) => { for (let i = 0; i < count; i++) lf.card(R.cluster, P(rand(), rand()), jitterDir(n, rand, 0.9), sz, sz, rand() * 6.28, n); };
      // the sides lean in as the box does (0.72 as wide at the top as at the foot)
      face([0, 0.2, 1], (a, b) => [a - 0.5, b * 0.98, 0.6 - 0.17 * b], 150, 0.36);
      face([0, 0.2, -1], (a, b) => [a - 0.5, b * 0.98, -0.6 + 0.17 * b], 150, 0.36);
      face([0, 1, 0], (a, b) => [a - 0.5, 1.0, (b - 0.5) * 0.86], 70, 0.34);
      return { parts: [lf], h: 1, w: 1, crown: [0, 1, 0.5] };
    },
    // a flowering hedge: the same skin with flowers through its sides and top
    Gen_HedgeBloom(rand) {
      const m = MAKERS.Gen_HedgeShell(rand), fl = new Part(R.flowerPink, 'Flowers');
      for (let i = 0; i < 70; i++) {
        const side = i % 5 === 4 ? 0 : i % 2 ? 1 : -1, a = rand() - 0.5, b = 0.25 + rand() * 0.75;
        const n = side ? [0, 0.3, side] : [0, 1, 0];
        const p = side ? [a, b, side * (0.62 - 0.17 * b)] : [a, 1.02, (rand() - 0.5) * 0.8];
        fl.card(R.flowerPink, p, jitterDir(n, rand, 0.8), 0.09, 0.09, rand() * 6.28, n);
      }
      m.parts.push(fl);
      return m;
    },
  };
  // a leaf card whose length runs along dir and whose face is towards face
  function leafCard(part, r, mid, dir, face, w, L, n) {
    const t = norm(cross(dir, face));
    const P = (x, y) => [mid[0] + t[0] * x + dir[0] * y, mid[1] + t[1] * x + dir[1] * y, mid[2] + t[2] * x + dir[2] * y];
    const i0 = part.vert(P(-w / 2, -L / 2), n, r[1], r[2]), i1 = part.vert(P(w / 2, -L / 2), n, r[3], r[2]);
    const i2 = part.vert(P(w / 2, L / 2), n, r[3], r[4]), i3 = part.vert(P(-w / 2, L / 2), n, r[1], r[4]);
    part.idx.push(i0, i1, i2, i0, i2, i3);
  }

  // (js/tree-close.js makes its trees with the same tools)
  SG.kit = { R, Part, tube, norm, cross, jitterDir, sphereDirs, leafCard };
  SG.add = (id, make) => (MAKERS[id] = make);
  SG.ids = Object.keys(MAKERS);
  SG.has = (id) => !!MAKERS[id];
  // build one model (three geometries); seeded by its name, so it is the same every time
  SG.model = function (id, THREE) {
    let seed = 7;
    for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
    const m = MAKERS[id](rng(seed));
    return { h: m.h, w: m.w, crown: m.crown, foot: m.foot || 0, gen: true, built: m.parts.map((p) => p.build(THREE)).filter(Boolean) };
  };
})();
