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

  // A modern Japanese house's genkan door (view3d marks it pn [0, 0, 5] hinged or 6 sliding, role 2):
  // a slim aluminium frame, no casing or cornice. The hinged door has ribbed panels across, a tall
  // frosted light down its hinge side, a long pull bar, two lock cylinders (every genkan has two) and
  // a spy hole; the sliding door two leaves, the front one proud, each frosted glass behind bars across
  // over a solid kick panel, a finger pull and a lock on each meeting stile. Beside it on the wall the
  // intercom with its camera, and the family's name plate.
  const FROST = [0.56, 0.59, 0.6];
  function genkan(m, w, F) {
    const W = w.w, Hh = w.h / 2, k = w.k, fk = w.frame, fy = (y) => -Hh + y, D0 = DG + 0.002;
    const sd = hash(w.x, w.y, 5), metal = sd < 0.6 ? [0.66, 0.67, 0.69] : BLACK;
    ring(m, F, -W / 2 - 0.06, W / 2 + 0.06, -Hh - 0.01, Hh + 0.06, 0.06, DF, DG + 0.03, fk); // the frame
    box(m, F, -W / 2 - 0.06, W / 2 + 0.06, -Hh - 0.02, -Hh + 0.015, 0, DG + 0.06, [0.6, 0.61, 0.62]); // the sill
    if (w.pn[2] > 5.5) {
      const lw = W / 2 + 0.02;
      for (const [u0, d0] of [[-W / 2, D0], [W / 2 - lw, D0 + 0.032]]) {
        const u1 = u0 + lw;
        ring(m, F, u0, u1, -Hh + 0.01, Hh, 0.06, d0, d0 + 0.03, shade(k, 0.95));
        box(m, F, u0 + 0.06, u1 - 0.06, -Hh + 0.07, fy(0.36), d0, d0 + 0.022, k); // the kick panel
        box(m, F, u0 + 0.06, u1 - 0.06, fy(0.36), fy(0.4), d0, d0 + 0.026, shade(k, 0.9));
        box(m, F, u0 + 0.06, u1 - 0.06, fy(0.4), Hh - 0.06, d0, d0 + 0.004, FROST);
        for (let y = 0.7; y < w.h - 0.15; y += 0.3) box(m, F, u0 + 0.06, u1 - 0.06, fy(y) - 0.008, fy(y) + 0.008, d0 + 0.004, d0 + 0.02, shade(k, 1.05));
        // the finger pull on its meeting stile, and its lock
        const mu = u0 < 0 ? u1 - 0.03 : u0 + 0.03;
        box(m, F, mu - 0.012, mu + 0.012, fy(0.85), fy(1.15), d0 + 0.03, d0 + 0.036, BLACK);
        knob(m, F, mu, fy(1.3), 0.014, d0 + 0.03, d0 + 0.04, metal, 8);
      }
    } else {
      const hx = (x) => -W / 2 + x;
      // ribbed panels across the leaf (the light's side left for the glass)
      box(m, F, hx(0.3), W / 2 - 0.05, fy(0.1), Hh - 0.1, D0, D0 + 0.004, shade(k, 0.7)); // (the grooves' backing)
      for (let y = 0.1; y < w.h - 0.2; y += 0.15) box(m, F, hx(0.3), W / 2 - 0.05, fy(y) + 0.006, fy(Math.min(y + 0.15, w.h - 0.1)) - 0.006, D0 + 0.004, D0 + 0.012, shade(k, 1.03));
      box(m, F, hx(0.05), hx(0.3), -Hh + 0.05, Hh - 0.05, D0, D0 + 0.006, k);
      // the frosted light in its bead, glazing bars across it on some
      ring(m, F, hx(0.07), hx(0.25), fy(0.14), Hh - 0.14, 0.02, D0 + 0.006, D0 + 0.022, shade(k, 0.85));
      box(m, F, hx(0.09), hx(0.23), fy(0.16), Hh - 0.16, D0 + 0.006, D0 + 0.01, FROST);
      if (sd > 0.35) for (let y = 0.5; y < w.h - 0.3; y += 0.4) box(m, F, hx(0.09), hx(0.23), fy(y) - 0.006, fy(y) + 0.006, D0 + 0.01, D0 + 0.016, shade(k, 0.85));
      // the pull bar on two standoffs
      const pu = W / 2 - 0.12;
      for (const v of [0.72, 1.48]) knob(m, F, pu, fy(v), 0.011, D0 + 0.006, D0 + 0.06, metal, 6, false);
      box(m, F, pu - 0.014, pu + 0.014, fy(0.66), fy(1.54), D0 + 0.06, D0 + 0.088, metal);
      // two locks, each a rose with a key slot, and the spy hole
      for (const v of [0.9, 1.32]) {
        knob(m, F, W / 2 - 0.055, fy(v), 0.02, D0 + 0.006, D0 + 0.018, metal, 10);
        box(m, F, W / 2 - 0.058, W / 2 - 0.052, fy(v) - 0.009, fy(v) + 0.009, D0 + 0.018, D0 + 0.02, BLACK);
      }
      knob(m, F, 0.05, fy(1.5), 0.012, D0 + 0.006, D0 + 0.016, metal, 8);
    }
    // the intercom on the wall by the lock side: a camera lens over the call button; the name plate over it
    const iu = W / 2 + 0.06 + 0.3, ik = [0.86, 0.86, 0.84];
    box(m, F, iu - 0.055, iu + 0.055, fy(1.32), fy(1.5), 0, 0.03, ik);
    knob(m, F, iu, fy(1.46), 0.014, 0.03, 0.036, BLACK, 10);
    box(m, F, iu - 0.03, iu + 0.03, fy(1.36), fy(1.4), 0.03, 0.036, [0.55, 0.6, 0.65]);
    const nk = sd < 0.5 ? [0.3, 0.3, 0.3] : [0.72, 0.6, 0.44];
    box(m, F, iu - 0.06, iu + 0.06, fy(1.58), fy(1.8), 0, 0.02, nk);
    for (let i = 0; i < 2; i++) box(m, F, iu - 0.008, iu + 0.008, fy(1.74 - i * 0.07) - 0.025, fy(1.74 - i * 0.07) + 0.022, 0.02, 0.024, sd < 0.5 ? [0.85, 0.85, 0.82] : BLACK);
  }

  // A shop's back door (view3d w.steel: js/yard.js storeDoor): a flush hollow-metal door in a
  // pressed-steel frame painted with it (no casing), a lever and a keyed deadbolt over it, three
  // barrel hinges, an aluminum threshold, and a caged wall-pack light over the frame
  function steelDoor(m, w, F) {
    const W = w.w, Hh = w.h / 2, k = w.k, fr = shade(k, 0.82), fy = (y) => -Hh + y, D0 = DG + 0.002;
    box(m, F, -W / 2 - 0.05, -W / 2, -Hh, Hh + 0.05, DF, DG + 0.02, fr);
    box(m, F, W / 2, W / 2 + 0.05, -Hh, Hh + 0.05, DF, DG + 0.02, fr);
    box(m, F, -W / 2, W / 2, Hh, Hh + 0.05, DF, DG + 0.02, fr);
    box(m, F, -W / 2 - 0.02, W / 2 + 0.02, -Hh - 0.005, -Hh + 0.015, 0, DG + 0.06, ALU);
    const ku = W / 2 - 0.1;
    knob(m, F, ku, fy(1.0), 0.03, D0, D0 + 0.012, NICKEL, 10);
    knob(m, F, ku, fy(1.0), 0.01, D0 + 0.012, D0 + 0.055, NICKEL, 6, false);
    box(m, F, ku - 0.12, ku + 0.01, fy(1.0) - 0.011, fy(1.0) + 0.011, D0 + 0.045, D0 + 0.068, NICKEL);
    knob(m, F, ku, fy(1.3), 0.028, D0, D0 + 0.016, NICKEL, 10);
    knob(m, F, ku, fy(1.3), 0.012, D0 + 0.016, D0 + 0.02, BLACK, 6);
    for (const hv of [0.25, w.h / 2, w.h - 0.3]) knob(m, F, -W / 2 - 0.004, fy(hv), 0.011, D0 - 0.01, D0 + 0.006, shade(k, 0.9), 6);
    // the wall pack: a dark bronze housing, a guard over its lens
    const lv = Hh + 0.05 + 0.22;
    box(m, F, -0.13, 0.13, lv, lv + 0.2, DF - 0.03, DF + 0.12, [0.16, 0.14, 0.12]);
    box(m, F, -0.1, 0.1, lv + 0.02, lv + 0.12, DF + 0.12, DF + 0.13, [0.95, 0.92, 0.82]);
    for (const gu of [-0.06, 0, 0.06]) box(m, F, gu - 0.006, gu + 0.006, lv + 0.01, lv + 0.13, DF + 0.13, DF + 0.145, [0.16, 0.14, 0.12]);
  }

  function door(m, w, r, F = frameOf(w)) {
    if (w.pn && w.pn[2] > 4.5) return genkan(m, w, F);
    if (w.steel) return steelDoor(m, w, F);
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
      if (shopUse(w) && w.h > 1.9) decals(m, w, F, true, pair); // (a shop's door)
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
      if (!pair && w.storm) stormDoor(m, w, F, fy);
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

  // A storm door hung on the casing's face over a front door (view3d w.storm: 1 white, 2 almond,
  // 3 black, 4 bronze aluminium): a full-view frame, its glass left clear so the door shows
  // through, a solid kick panel at the foot, a push bar across the middle, a lever handle on the
  // knob side
  const STORM_K = [null, [0.86, 0.86, 0.84], [0.8, 0.74, 0.62], [0.05, 0.05, 0.055], [0.24, 0.17, 0.11]];
  function stormDoor(m, w, F, fy) {
    const k = STORM_K[w.storm] || STORM_K[1], W = w.w, Hh = w.h / 2;
    const u0 = -W / 2 - 0.06, u1 = W / 2 + 0.06, v0 = -Hh + 0.012, v1 = Hh + 0.05, d0 = DG + 0.048, d1 = DG + 0.078;
    box(m, F, u0, u0 + 0.065, v0, v1, d0, d1, k); // the stiles
    box(m, F, u1 - 0.065, u1, v0, v1, d0, d1, k);
    box(m, F, u0 + 0.065, u1 - 0.065, v1 - 0.075, v1, d0, d1, k); // the head rail
    box(m, F, u0 + 0.065, u1 - 0.065, v0, v0 + 0.24, d0, d1 - 0.008, shade(k, 0.96)); // the kick panel
    box(m, F, u0 + 0.065, u1 - 0.065, fy(0.93), fy(0.99), d0, d1, k); // the push bar
    box(m, F, u0 + 0.065, u1 - 0.065, v1 - 0.12, v1 - 0.075, d0 - 0.004, d0 + 0.012, shade(k, 0.9)); // the expander under the head
    box(m, F, u0 + 0.02, u0 + 0.045, v0 + 0.25, v1 - 0.1, d1, d1 + 0.006, shade(k, 0.85)); // the hinge rail
    // the handle: a back plate and a lever on the knob side
    const hu = u1 - 0.035, hv = fy(1.05);
    box(m, F, hu - 0.018, hu + 0.018, hv - 0.09, hv + 0.06, d1, d1 + 0.012, k === STORM_K[3] ? ALU : BLACK);
    box(m, F, hu - 0.11, hu, hv - 0.012, hv + 0.012, d1 + 0.012, d1 + 0.04, k === STORM_K[3] ? ALU : BLACK);
    knob(m, F, hu - 0.02, hv + 0.03, 0.008, d1 + 0.012, d1 + 0.024, ALU, 6);
  }

  // What a shop sticks on its glass (US_PACK_DETAIL_AUDIT.md shared 3): on the door the hours card
  // and a row of card-accepted stickers; on the big windows a poster or two, some sale cards along
  // the foot of the glass. Flat on the outside of the pane, each from the opening's own seed.
  const POSTER = [[0.75, 0.12, 0.08], [0.9, 0.62, 0.1], [0.08, 0.3, 0.6], [0.06, 0.4, 0.15], [0.85, 0.85, 0.8], [0.55, 0.1, 0.45]];
  const WHITE = [0.86, 0.86, 0.84];
  // (the room behind is a shop's: not an office, a store room, a school, a church, a home, a bank's
  // hall or a lobby; view3d roomUse's numbers)
  const NOT_SHOP = new Set([0, 2, 3, 4, 5, 8, 17, 49]);
  const shopUse = (w) => w.use != null && !NOT_SHOP.has(Math.floor(w.use + 0.0005));
  function decals(m, w, F, onDoor, pair) {
    const W = w.w, Hh = w.h / 2, d0 = DG + 0.003, d1 = DG + 0.005, fy = (y) => -Hh + y;
    if (onDoor) {
      const u = pair ? 0.32 : -W / 2 + 0.26, v = fy(1.5);
      if (v + 0.12 > Hh - 0.1) return;
      box(m, F, u - 0.08, u + 0.08, v - 0.11, v + 0.11, d0, d1, WHITE); // the hours card
      box(m, F, u - 0.06, u + 0.06, v + 0.07, v + 0.085, d1, d1 + 0.001, BLACK);
      for (let j = 0; j < 5; j++) box(m, F, u - 0.06, u + 0.06 - (j % 2) * 0.03, v + 0.035 - j * 0.03, v + 0.042 - j * 0.03, d1, d1 + 0.001, shade(BLACK, 4));
      for (let i = 0; i < 3; i++) box(m, F, u - 0.08 + i * 0.058, u - 0.03 + i * 0.058, fy(1.27), fy(1.305), d0, d1, POSTER[(i * 2 + Math.floor(hash(w.x, w.y, 9) * 6)) % 6]); // the card stickers
      return;
    }
    const n = hash(w.x, w.y, 11) < 0.35 ? 0 : hash(w.x, w.y, 12) < 0.6 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const pw = 0.24 + hash(w.x, w.y, 13 + i) * 0.1, ph = pw * 1.35, u = -W / 2 + 0.3 + pw + (W - 0.6 - pw * 2) * (n === 1 ? hash(w.x, w.y, 15) : i ? 0.85 : 0.1), v = fy(0.9 + ph);
      if (v + ph > Hh - 0.08 || W < pw * 2 + 0.6) continue;
      const k = POSTER[Math.floor(hash(w.x, w.y, 17 + i) * 6)];
      box(m, F, u - pw, u + pw, v - ph, v + ph, d0, d1, WHITE); // its margin
      box(m, F, u - pw + 0.025, u + pw - 0.025, v - ph + 0.025, v + ph * 0.25, d1, d1 + 0.001, k); // the picture
      box(m, F, u - pw + 0.04, u + pw - 0.04, v + ph * 0.45, v + ph * 0.7, d1, d1 + 0.001, shade(k, 0.6)); // its heading
    }
    if (hash(w.x, w.y, 21) < 0.5) for (let i = 0; i < 3; i++) { const u = -W / 2 + 0.25 + i * 0.32; if (u + 0.12 > W / 2 - 0.1) break; box(m, F, u, u + 0.24, fy(0.12), fy(0.42), d0, d1, i % 2 ? [0.9, 0.75, 0.1] : [0.8, 0.12, 0.1]); } // the sale cards
  }

  // A Japanese aluminium sliding window (pn [1, 1, 4]): no sill or cornice, an aluminium frame in
  // the wall and a drip flashing under it; two leaves in their own tracks, the right one proud, their
  // meeting stiles overlapping up the middle with the crescent lock on them; on most an insect screen
  // in the outer track over one half; on ground-floor windows often a grille of bars on brackets
  // (mengoshi), and over some a little aluminium hood (kiriyoke).
  function slidingWindow(m, w, F) {
    const W = w.w, Hh = w.h / 2, fk = w.frame, sd = hash(w.x, w.y, 7), sd2 = hash(w.x, w.y, 8);
    const lk = shade(fk, 1.08), dark = [0.16, 0.17, 0.18];
    ring(m, F, -W / 2 - 0.05, W / 2 + 0.05, -Hh - 0.05, Hh + 0.05, 0.055, DF, DG + 0.01, fk); // the frame
    box(m, F, -W / 2 - 0.08, W / 2 + 0.08, -Hh - 0.09, -Hh - 0.05, 0, 0.075, shade(fk, 0.95)); // the flashing
    box(m, F, -W / 2 - 0.08, W / 2 + 0.08, -Hh - 0.1, -Hh - 0.09, 0.05, 0.075, shade(fk, 0.8));
    box(m, F, -W / 2, W / 2, -Hh - 0.005, -Hh + 0.012, DG, DG + (w.roll ? 0.03 : 0.075), shade(fk, 0.9)); // the track (shallow under a rolling shutter's curtain)
    const lw = W / 2 + 0.02;
    for (const [u0, d0] of [[-W / 2, DG], [W / 2 - lw, DG + 0.028]]) {
      const u1 = u0 + lw;
      ring(m, F, u0, u1, -Hh, Hh, 0.04, d0, d0 + 0.026, lk);
      const mu = u0 < 0 ? u1 - 0.04 : u0; // its meeting stile, a little wider
      box(m, F, mu, mu + 0.04, -Hh + 0.04, Hh - 0.04, d0, d0 + 0.03, lk);
    }
    // the crescent lock on the meeting stiles, its keeper on the other
    box(m, F, -0.005, 0.04, -0.03, 0.03, DG + 0.054, DG + 0.066, [0.7, 0.71, 0.72]);
    knob(m, F, 0.0, 0.0, 0.016, DG + 0.066, DG + 0.074, [0.7, 0.71, 0.72], 8);
    // the screen over one half, in its own frame, the mesh as fine dark wires
    if (sd < 0.7 && !w.roll) {
      const s0 = sd < 0.35 ? -W / 2 : 0, s1 = s0 + W / 2, d0 = DG + 0.058;
      ring(m, F, s0, s1, -Hh + 0.005, Hh - 0.005, 0.025, d0, d0 + 0.015, dark);
      for (let v = -Hh + 0.08; v < Hh - 0.05; v += 0.07) box(m, F, s0 + 0.025, s1 - 0.025, v - 0.0015, v + 0.0015, d0 + 0.004, d0 + 0.006, dark);
    }
    if (w.roll) {
      // (a rolling shutter's box and rails are over this one: nothing more)
    } else if (!w.up && sd2 < 0.5) {
      // a grille of vertical bars between rails, on four brackets
      const g0 = DG + 0.1, gk = shade(fk, 1.12), u0 = -W / 2 - 0.04, u1 = W / 2 + 0.04;
      for (const u of [u0 + 0.03, u1 - 0.03]) for (const v of [-Hh + 0.02, Hh - 0.02]) box(m, F, u - 0.015, u + 0.015, v - 0.02, v + 0.02, 0, g0 + 0.02, gk);
      for (const v of [-Hh + 0.02, Hh - 0.02]) box(m, F, u0, u1, v - 0.025, v + 0.025, g0, g0 + 0.03, gk);
      const n = Math.max(3, Math.round((u1 - u0) / 0.11));
      for (let i = 1; i < n; i++) { const u = u0 + ((u1 - u0) * i) / n; box(m, F, u - 0.011, u + 0.011, -Hh + 0.045, Hh - 0.045, g0 + 0.004, g0 + 0.026, gk); }
    } else if (sd2 > 0.65) {
      // the hood: a shallow sloping aluminium canopy on two end plates
      const hk = shade(fk, 0.98), t = Hh + 0.08;
      box(m, F, -W / 2 - 0.12, W / 2 + 0.12, t, t + 0.025, 0, 0.32, hk);
      box(m, F, -W / 2 - 0.12, W / 2 + 0.12, t - 0.05, t, 0.3, 0.32, shade(hk, 0.9));
      for (const u of [-W / 2 - 0.12, W / 2 + 0.1]) box(m, F, u, u + 0.02, t - 0.12, t, 0, 0.3, shade(hk, 0.85));
    }
  }

  function windowParts(m, w, F = frameOf(w)) {
    const W = w.w, Hh = w.h / 2, trim = w.frame;
    if (w.pn && w.pn[2] > 3.5) return slidingWindow(m, w, F);
    // the sill under the frame, standing out from the wall, and a cap over it
    // (not where the wall's own trim already has them: view3d windowTrim sets trimSill / trimHead)
    if (!w.trimSill) box(m, F, -W / 2 - FR - 0.06, W / 2 + FR + 0.06, -Hh - FR - 0.05, -Hh - FR + 0.005, 0, 0.12, shade(trim, 0.96));
    if (!w.trimHead) {
      box(m, F, -W / 2 - FR - 0.04, W / 2 + FR + 0.04, Hh + FR - 0.01, Hh + FR + 0.06, 0, 0.085, trim);
      box(m, F, -W / 2 - FR - 0.06, W / 2 + FR + 0.06, Hh + FR + 0.06, Hh + FR + 0.08, 0, 0.1, shade(trim, 1.05));
    }
    // the frame round the glass: stiles and rails a little proud of the pane
    ring(m, F, -W / 2, W / 2, -Hh, Hh, 0.05, DG, DG + 0.03, trim);
    // as painted (view3d windowDetail): a sash's meeting rail, and glazing bars
    const use = w.use || 0, com = use > 0.5 && use < 7.5;
    const sash = !com && w.h >= 1.05;
    const pn = w.pn;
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
  // cell (optional, js/closeup.js): [x0, y0, x1, y1], only the openings in that square
  O.build = function (THREE, wins, x, y, r, cell) {
    const m = new Mesh();
    for (const w of wins) {
      if (cell ? !(w.x >= cell[0] && w.x < cell[2] && w.y >= cell[1] && w.y < cell[3]) : Math.abs(w.x - x) > r || Math.abs(w.y - y) > r || Math.hypot(w.x - x, w.y - y) > r) continue;
      const role = w.role != null ? w.role : w.solid ? 2.2 : 1;
      if (role > 2.65) continue; // shutters, boat-shed doors, signs: as they are
      if (role >= 1.45) door(m, w, role);
      else if (Math.max(w.w, w.h) < 2.3 || (w.pn && w.pn[2] > 1.5)) windowParts(m, w); // (a Chicago window is wide, but has its mullions)
      else if (shopUse(w) && !w.up && w.w >= 1.4) decals(m, w, frameOf(w), false); // (a shop's big glass)
    }
    return m.count ? m.build(THREE) : null;
  };
})();
