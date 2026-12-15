// Close-up doors and windows (CLOSE_DETAIL_PLAN.md step 4-5): real parts laid over the middle
// level's painted openings, near the camera only (js/closeup.js draws them). Nothing is hidden:
// each part stands a little proud of the painted rectangle it belongs to, in the same layout the
// window shader paints (view3d.js windowDetail), so the painted door and the built one agree.
//   doors: casing, threshold, raised panel mouldings, knob and rose, hinges, kick plate, mail slot;
//          glass doors their stiles and pull bars; a plain flat door a lever; a garage door its handle
//   windows: sill, head cap, frame stiles round the glass, the sash's meeting rail, glazing bars
// An opening is a record from view3d (the `wins` list): {x, y, z (centre height), w, h, nx, ny,
// k (colour), frame (trim colour), role, solid, pn (panes), use}.
(function () {
  const MB = window.MB;
  const O = (MB.openings = {});

  const BRASS = [0.62, 0.45, 0.16], BLACK = [0.035, 0.035, 0.04], NICKEL = [0.5, 0.5, 0.52], ALU = [0.55, 0.57, 0.6];
  const hash = (a, b, s) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + s * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  const shade = (k, f) => [k[0] * f, k[1] * f, k[2] * f];

  // triangles with a normal and a colour per corner
  class Mesh {
    constructor() { this.pos = []; this.nrm = []; this.col = []; }
    tri(a, b, c, n, k) {
      this.pos.push(...a, ...b, ...c);
      this.nrm.push(...n, ...n, ...n);
      this.col.push(...k, ...k, ...k);
    }
    quad(a, b, c, d, n, k) { this.tri(a, b, c, n, k); this.tri(a, c, d, n, k); }
    get count() { return this.pos.length / 9; }
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      g.computeBoundingSphere();
      return g;
    }
  }

  // An opening's own frame: u across it (map direction (-ny, nx)), v up from its centre, d out of
  // the wall. Its parts are boxes and short prisms in that frame, turned into three coordinates.
  function frameOf(w) {
    const ux = -w.ny, uy = w.nx;
    const P = (u, v, d) => [w.x + ux * u + w.nx * d, w.z + v, -(w.y + uy * u + w.ny * d)];
    const N = (a, b, c) => [ux * a + w.nx * c, b, -(uy * a + w.ny * c)]; // a direction (u, v, d)
    return { P, N };
  }
  // a box from u0..u1, v0..v1, d0..d1 (the back face left out: it is against the door or wall)
  function box(m, F, u0, u1, v0, v1, d0, d1, k) {
    const { P, N } = F;
    m.quad(P(u0, v0, d1), P(u1, v0, d1), P(u1, v1, d1), P(u0, v1, d1), N(0, 0, 1), k);
    m.quad(P(u0, v1, d0), P(u0, v1, d1), P(u1, v1, d1), P(u1, v1, d0), N(0, 1, 0), shade(k, 1.04));
    m.quad(P(u0, v0, d0), P(u1, v0, d0), P(u1, v0, d1), P(u0, v0, d1), N(0, -1, 0), shade(k, 0.8));
    m.quad(P(u0, v0, d0), P(u0, v0, d1), P(u0, v1, d1), P(u0, v1, d0), N(-1, 0, 0), shade(k, 0.92));
    m.quad(P(u1, v0, d0), P(u1, v1, d0), P(u1, v1, d1), P(u1, v0, d1), N(1, 0, 0), shade(k, 0.92));
  }
  // a short round prism along d (a knob, a rose, a standoff): centre (u, v), radius r, d0..d1
  function knob(m, F, u, v, r, d0, d1, k, n = 8, cap = true) {
    const { P, N } = F;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const c0 = Math.cos(a0) * r, s0 = Math.sin(a0) * r, c1 = Math.cos(a1) * r, s1 = Math.sin(a1) * r;
      const am = (a0 + a1) / 2;
      m.quad(P(u + c0, v + s0, d0), P(u + c1, v + s1, d0), P(u + c1, v + s1, d1), P(u + c0, v + s0, d1), N(Math.cos(am), Math.sin(am), 0), shade(k, 0.85 + 0.25 * Math.max(0, Math.sin(am))));
      if (cap) m.tri(P(u + c0, v + s0, d1), P(u + c1, v + s1, d1), P(u, v, d1), N(0, 0, 1), shade(k, 1.15));
    }
  }
  // a bar between two points in the (u, v) plane, thickness t, d0..d1
  function bar(m, F, ua, va, ub, vb, t, d0, d1, k) {
    if (Math.abs(ua - ub) < 1e-6) box(m, F, ua - t / 2, ua + t / 2, Math.min(va, vb), Math.max(va, vb), d0, d1, k);
    else box(m, F, Math.min(ua, ub), Math.max(ua, ub), va - t / 2, va + t / 2, d0, d1, k);
  }
  // the four sides of a rectangle as bars of width t (inside the rectangle)
  function ring(m, F, u0, u1, v0, v1, t, d0, d1, k) {
    box(m, F, u0, u1, v0, v0 + t, d0, d1, k);
    box(m, F, u0, u1, v1 - t, v1, d0, d1, k);
    box(m, F, u0, u0 + t, v0 + t, v1 - t, d0, d1, k);
    box(m, F, u1 - t, u1, v0 + t, v1 - t, d0, d1, k);
  }

  // where the middle level puts things (view3d windowMesh): the frame square 0.22 bigger at 0.04
  // out of the wall, the door or glass at 0.07
  const FR = 0.11, DF = 0.04, DG = 0.07;

  function door(m, w, r, F = frameOf(w)) {
    const W = w.w, Hh = w.h / 2, sd = hash(w.x, w.y, 1), sd2 = hash(w.x, w.y, 2), sd3 = hash(w.x, w.y, 3);
    const hw = sd < 0.5 ? BRASS : sd < 0.8 ? BLACK : NICKEL, trim = w.frame, k = w.k;
    const fy = (y) => -Hh + y; // height above the door's foot
    // the casing round the door, proud of it, and a threshold at its foot
    if (r < 2.65) {
      box(m, F, -W / 2 - FR, -W / 2, -Hh, Hh, DF, DG + 0.035, trim);
      box(m, F, W / 2, W / 2 + FR, -Hh, Hh, DF, DG + 0.035, trim);
      box(m, F, -W / 2 - FR - 0.02, W / 2 + FR + 0.02, Hh, Hh + FR + 0.02, DF, DG + 0.045, trim);
      box(m, F, -W / 2 - 0.02, W / 2 + 0.02, -Hh - 0.005, -Hh + 0.035, 0, DG + 0.09, shade(trim, 0.75));
    }
    const D0 = DG + 0.002;
    if (r > 1.45 && r < 1.9) {
      // glass: the stiles and the deep bottom rail standing proud, a post between a pair, pull bars
      const pair = r > 1.65, K = trim;
      ring(m, F, -W / 2, W / 2, -Hh, Hh, 0.08, D0, D0 + 0.025, K);
      box(m, F, -W / 2 + 0.08, W / 2 - 0.08, -Hh + 0.08, -Hh + 0.2, D0, D0 + 0.025, K);
      if (pair) box(m, F, -0.05, 0.05, -Hh + 0.08, Hh - 0.08, D0, D0 + 0.028, K);
      const pulls = pair ? [-0.13, 0.13] : [W / 2 - 0.17];
      for (const pu of pulls) {
        knob(m, F, pu, fy(0.88), 0.012, D0 + 0.02, D0 + 0.07, ALU, 6, false);
        knob(m, F, pu, fy(1.22), 0.012, D0 + 0.02, D0 + 0.07, ALU, 6, false);
        box(m, F, pu - 0.016, pu + 0.016, fy(0.84), fy(1.26), D0 + 0.07, D0 + 0.1, ALU);
      }
      return;
    }
    if (r > 2.1 && r < 2.5) {
      // a painted panel door (or a pair): two panels a leaf, as painted, each in a raised moulding
      // round a raised field; the knob and its rose, three hinges on the hinge side
      const pair = r > 2.3, lw = W / (pair ? 2 : 1);
      for (let l = 0; l < (pair ? 2 : 1); l++) {
        const L0 = -W / 2 + l * lw;
        for (const [a, b] of [[0.14, w.h * 0.42], [w.h * 0.5, w.h - 0.14]]) {
          const u0 = L0 + 0.13, u1 = L0 + lw - 0.13, v0 = fy(a), v1 = fy(b);
          if (u1 - u0 < 0.1 || v1 - v0 < 0.1) continue;
          ring(m, F, u0, u1, v0, v1, 0.028, D0, D0 + 0.016, shade(k, 1.06));
          box(m, F, u0 + 0.07, u1 - 0.07, v0 + 0.07, v1 - 0.07, D0, D0 + 0.01, shade(k, 1.02));
        }
      }
      const knobs = pair ? [-0.09, 0.09] : [W / 2 - 0.1];
      for (const ku of knobs) {
        knob(m, F, ku, fy(1.02), 0.034, D0, D0 + 0.012, hw, 10);
        knob(m, F, ku, fy(1.02), 0.011, D0 + 0.012, D0 + 0.045, hw, 6, false);
        knob(m, F, ku, fy(1.02), 0.03, D0 + 0.045, D0 + 0.072, hw, 10);
      }
      const hinges = pair ? [-W / 2 + 0.008, W / 2 - 0.008] : [-W / 2 + 0.008];
      for (const hu of hinges) for (const hv of [0.25, w.h / 2, w.h - 0.3]) box(m, F, hu - 0.012, hu + 0.012, fy(hv) - 0.05, fy(hv) + 0.05, D0, D0 + 0.012, hw === BRASS ? BRASS : BLACK);
      // a kick plate on some, a mail slot on some (in the rail between the panels)
      if (!pair && sd2 < 0.35) box(m, F, -W / 2 + 0.04, W / 2 - 0.04, fy(0.02), fy(0.2), D0, D0 + 0.006, hw);
      if (!pair && sd3 < 0.4) {
        const mv = fy(w.h * 0.46);
        box(m, F, -0.19, 0.11, mv - 0.035, mv + 0.035, D0, D0 + 0.01, hw);
        box(m, F, -0.17, 0.09, mv - 0.012, mv + 0.012, D0 + 0.01, D0 + 0.014, BLACK);
      }
      return;
    }
    if (r > 1.95 && r < 2.1) {
      // a plain flat door: a lever on a rose, a kick plate
      const ku = W / 2 - 0.11;
      knob(m, F, ku, fy(1.02), 0.03, D0, D0 + 0.012, NICKEL, 10);
      knob(m, F, ku, fy(1.02), 0.01, D0 + 0.012, D0 + 0.055, NICKEL, 6, false);
      box(m, F, ku - 0.12, ku + 0.01, fy(1.02) - 0.011, fy(1.02) + 0.011, D0 + 0.045, D0 + 0.068, NICKEL);
      box(m, F, -W / 2 + 0.03, W / 2 - 0.03, fy(0.01), fy(0.22), D0, D0 + 0.004, shade(w.k, 1.12));
      for (const hv of [0.25, w.h / 2, w.h - 0.3]) box(m, F, -W / 2 - 0.004, -W / 2 + 0.016, fy(hv) - 0.05, fy(hv) + 0.05, D0, D0 + 0.012, NICKEL);
      return;
    }
    if (r > 2.5 && r < 2.65) {
      // a sectional garage door: a lift handle at the foot, a lock, a rubber seal along the bottom
      box(m, F, -0.1, 0.1, fy(0.42) - 0.012, fy(0.42) + 0.012, D0 + 0.03, D0 + 0.05, BLACK);
      box(m, F, -0.1, -0.08, fy(0.42) - 0.012, fy(0.42) + 0.012, D0, D0 + 0.05, BLACK);
      box(m, F, 0.08, 0.1, fy(0.42) - 0.012, fy(0.42) + 0.012, D0, D0 + 0.05, BLACK);
      knob(m, F, 0, fy(0.7), 0.025, D0, D0 + 0.015, NICKEL, 8);
      box(m, F, -W / 2, W / 2, fy(0), fy(0.035), D0, D0 + 0.02, BLACK);
    }
  }

  function windowParts(m, w, F = frameOf(w)) {
    const W = w.w, Hh = w.h / 2, trim = w.frame;
    // the sill under the frame, standing out from the wall, and a cap over it
    box(m, F, -W / 2 - FR - 0.06, W / 2 + FR + 0.06, -Hh - FR - 0.05, -Hh - FR + 0.005, 0, 0.12, shade(trim, 0.96));
    box(m, F, -W / 2 - FR - 0.04, W / 2 + FR + 0.04, Hh + FR - 0.01, Hh + FR + 0.06, 0, 0.085, trim);
    box(m, F, -W / 2 - FR - 0.06, W / 2 + FR + 0.06, Hh + FR + 0.06, Hh + FR + 0.08, 0, 0.1, shade(trim, 1.05));
    // the frame round the glass: stiles and rails a little proud of the pane
    ring(m, F, -W / 2, W / 2, -Hh, Hh, 0.05, DG, DG + 0.03, trim);
    // as painted (view3d windowDetail): a sash's meeting rail, and glazing bars
    const use = w.use || 0, com = use > 0.5 && use < 7.5;
    const sash = !com && w.h >= 1.05;
    const pn = w.pn;
    if (pn && pn[2] > 3.5) {
      // a Japanese aluminium sliding window: two leaves, their meeting stiles side by side up the middle
      box(m, F, -0.05, 0.05, -Hh + 0.05, Hh - 0.05, DG, DG + 0.05, trim);
      box(m, F, -0.005, 0.005, -Hh + 0.05, Hh - 0.05, DG + 0.05, DG + 0.06, shade(trim, 0.8));
      return;
    }
    if (pn && pn[2] > 2.5) {
      // a pair of French doors: a stile up the middle, a fanlight bar, a panel at the foot, glazing
      // bars between
      const tf = Hh - Math.min(0.45, w.h * 0.18), pb = -Hh + Math.min(0.5, w.h * 0.2), t = 0.022;
      box(m, F, -0.04, 0.04, -Hh + 0.05, Hh - 0.05, DG, DG + 0.04, trim);
      box(m, F, -W / 2 + 0.05, W / 2 - 0.05, tf - 0.035, tf + 0.035, DG, DG + 0.035, trim);
      box(m, F, -W / 2 + 0.05, W / 2 - 0.05, -Hh + 0.05, pb, DG, DG + 0.03, trim);
      const nx = Math.max(1, Math.round(pn[0])), ny = Math.max(1, Math.round(pn[1]));
      for (let i = 1; i < nx; i++) if (i * 2 !== nx) { const u = -W / 2 + (W * i) / nx; box(m, F, u - t / 2, u + t / 2, pb, tf, DG, DG + 0.018, trim); }
      for (let j = 1; j < ny; j++) { const v = pb + ((tf - pb) * j) / ny; box(m, F, -W / 2 + 0.05, W / 2 - 0.05, v - t / 2, v + t / 2, DG, DG + 0.018, trim); }
      return;
    }
    if (pn && pn[2] > 1.5) {
      // a Chicago window: two mullions, the narrow sashes either side with their meeting rails
      const sx = W * 0.28, t = 0.07;
      for (const s of [-1, 1]) {
        box(m, F, s * sx - t / 2, s * sx + t / 2, -Hh + 0.05, Hh - 0.05, DG, DG + 0.04, trim);
        const a = s < 0 ? -W / 2 + 0.05 : sx + t / 2, b = s < 0 ? -sx - t / 2 : W / 2 - 0.05;
        box(m, F, a, b, -0.035, 0.035, DG, DG + 0.035, trim);
      }
      return;
    }
    if (sash) box(m, F, -W / 2 + 0.05, W / 2 - 0.05, -0.035, 0.035, DG, DG + 0.035, trim);
    if (pn && pn[2] < 0.5 && (pn[0] > 1.5 || pn[1] > 1.5)) {
      const nx = Math.max(1, Math.round(pn[0])), ny = Math.max(1, Math.round(pn[1])), t = 0.022;
      for (let i = 1; i < nx; i++) {
        const u = -W / 2 + (W * i) / nx;
        box(m, F, u - t / 2, u + t / 2, -Hh + 0.05, Hh - 0.05, DG, DG + 0.018, trim);
      }
      // each sash (the window's lower and upper halves) split into ny rows
      const halves = sash ? [[-Hh, 0], [0, Hh]] : [[-Hh, Hh]];
      for (const [a, b] of halves) for (let j = 1; j < ny; j++) {
        const v = a + ((b - a) * j) / ny;
        box(m, F, -W / 2 + 0.05, W / 2 - 0.05, v - t / 2, v + t / 2, DG, DG + 0.018, trim);
      }
    }
  }

  // which openings get parts: 'door', 'window' or null (left as the middle level paints them)
  const partsOf = (w) => {
    const role = w.role != null ? w.role : w.solid ? 2.2 : 1;
    if (role > 2.65) return null; // shutters, boat-shed doors, signs: as they are
    if (role >= 1.45) return 'door';
    return Math.max(w.w, w.h) < 2.3 || (w.pn && w.pn[2] > 1.5) ? 'window' : null; // (a Chicago window or French doors: big, but with their bars)
  };
  const roleOf = (w) => (w.role != null ? w.role : w.solid ? 2.2 : 1);

  // The same parts for engines (TILES_AND_INSTANCING_PLAN.md 1b): each opening built in its own
  // frame (u across = three x, v up = three y, d out of the wall = three z), and openings whose
  // parts come out the same share one design, however many times a house repeats its windows.
  // designs: a Map kept across calls (key -> index) and a list of { pos, nrm, col } (plain arrays).
  // Returns the placements: [[design index, 3x4 row-major matrix (three space)], ...].
  const LOCAL = frameOf({ x: 0, y: 0, z: 0, nx: 0, ny: -1 });
  O.designs = function (wins, designs) {
    designs.keys = designs.keys || new Map();
    designs.list = designs.list || [];
    const out = [];
    for (const w of wins) {
      const kind = partsOf(w);
      if (!kind) continue;
      const m = new Mesh();
      if (kind === 'door') door(m, w, roleOf(w), LOCAL);
      else windowParts(m, w, LOCAL);
      if (!m.count) continue;
      let h1 = 2166136261, h2 = 5381;
      for (const a of [m.pos, m.col]) for (const v of a) {
        const q = Math.round(v * 1e4);
        h1 = Math.imul(h1 ^ q, 16777619);
        h2 = (Math.imul(h2, 33) + q) | 0;
      }
      const key = m.pos.length + ':' + (h1 >>> 0) + ':' + (h2 >>> 0);
      let d = designs.keys.get(key);
      if (d == null) {
        d = designs.list.length;
        designs.keys.set(key, d);
        designs.list.push({ pos: m.pos, nrm: m.nrm, col: m.col });
      }
      // the opening's frame (frameOf): u along (-ny, nx), d along (nx, ny), in three coordinates
      out.push([d, [-w.ny, 0, w.nx, w.x, 0, 1, 0, w.z, -w.nx, 0, -w.ny, -w.y]]);
    }
    return out;
  };

  // The parts of every opening within r of (x, y), as one geometry (null when there are none).
  // Big glass (shop fronts, offices, curtain walls) and signs are left as they are.
  O.build = function (THREE, wins, x, y, r) {
    const m = new Mesh();
    for (const w of wins) {
      if (Math.abs(w.x - x) > r || Math.abs(w.y - y) > r || Math.hypot(w.x - x, w.y - y) > r) continue;
      const role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      if (role > 2.65) continue; // shutters, boat-shed doors, signs: as they are
      if (role >= 1.45) door(m, w, role);
      else if (Math.max(w.w, w.h) < 2.3 || (w.pn && w.pn[2] > 1.5)) windowParts(m, w); // (a Chicago window is wide, but has its mullions)
    }
    return m.count ? m.build(THREE) : null;
  };
})();
