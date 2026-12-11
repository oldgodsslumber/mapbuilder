// Built-in vehicles made from simple parts, driven by a short list of measurements per shape.
// A shape is built once into triangles tagged with a colour ROLE (paint, interior, trim, glass…);
// the colours are filled in when it is drawn, so every car can have its own paint and interior.
// Local frame: x across (+x = the driver's side, left when facing forward), y up, z forward
// (+z = the front), metres, the middle of the car at x = z = 0 and the ground at y = 0.
(function () {
  const MB = window.MB;
  const Ve = (MB.vehicles = {});

  // ---- the shapes ----------------------------------------------------------------------------
  // len/wid/hgt: overall size. Heights: sill (bottom of the body), arch (top of the wheel
  // openings), nose (top of the front face), belt (bottom of the windows). Lengths along z from the
  // middle: axleF/axleR wheel centres, archHalf half the opening, shield/shieldTop the windscreen
  // at the belt and at the roof, roofBack/hatchBase the back glass at the roof and at the belt.
  // tumble: how much narrower the roof is than the body each side. Pillars are z pairs
  // [at belt, at roof]: b = the middle pillar, c = where the wide back pillar starts.
  Ve.TYPES = [
    {
      id: 'hatchback', name: 'Hatchback',
      len: 3.85, wid: 1.66, hgt: 1.4,
      wheelR: 0.29, wheelW: 0.19, axleF: 1.2, axleR: -1.2, archHalf: 0.4,
      sill: 0.24, arch: 0.7, nose: 0.8, belt: 0.88,
      shield: 0.6, shieldTop: 0.02, roofBack: -1.5, hatchBase: -1.8, tumble: 0.14,
      pillarA: 0.1, b: [-0.44, -0.46], bw: 0.1, c: [-1.02, -1.08],
      seats: { front: -0.38, rear: -1.18 },
      lights: 'round', lightY: 0.63, lightX: 0.51, bumper: [0.36, 0.5],
    },
    {
      // four doors and a trunk: the back glass ends on a deck at the belt, the body runs on
      id: 'sedan', name: 'Sedan',
      len: 4.55, wid: 1.74, hgt: 1.42,
      wheelR: 0.3, wheelW: 0.2, axleF: 1.42, axleR: -1.25, archHalf: 0.41,
      sill: 0.24, arch: 0.71, nose: 0.8, belt: 0.88,
      shield: 0.78, shieldTop: 0.16, roofBack: -0.72, hatchBase: -1.3, tumble: 0.15,
      pillarA: 0.1, b: [-0.12, -0.14], bw: 0.1, c: [-0.86, -0.56],
      doors: 4, rearSeam: -0.8, trunk: true,
      seats: { front: -0.2, rear: -0.78, rearTop: 0.2 },
      lights: 'round', lightY: 0.63, lightX: 0.55, bumper: [0.36, 0.5],
    },
  ];
  Ve.byId = {};
  for (const t of Ve.TYPES) Ve.byId[t.id] = t;
  Ve.get = (id) => Ve.byId[id] || null;

  Ve.PAINTS = ['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e', '#c9c9c4', '#b8322a', '#1f3f6e'];
  Ve.INTERIORS = ['#2a2a2c', '#2a2a2c', '#55575b', '#6a5442', '#b9ad94', '#5e2622'];
  Ve.DEFAULT_PAINT = '#b8322a';
  Ve.DEFAULT_INTERIOR = '#2a2a2c';

  // ---- building --------------------------------------------------------------------------------
  // Roles: paint, paintDark (seams, sills), interior, interiorDark (dash, floor), trim (black
  // plastic), tyre, hub, light, indicator, tail, plate, glass (a separate see-through list).
  const SINK = { glass: 'glass', paint: 'paint', paintDark: 'paint', chrome: 'chrome', grilleBar: 'chrome', light: 'chrome' };
  function make(S) {
    const lists = { solid: [], glass: [], paint: [], chrome: [] };
    const tri = (a, b, c, r) => lists[SINK[r] || 'solid'].push(a, b, c, r);
    const quad = (a, b, c, d, r) => (tri(a, b, c, r), tri(a, c, d, r));
    // eight corners: 0-3 bottom, 4-7 top, each ring going -x-z, +x-z, +x+z, -x+z
    const hexa = (v, r, skip) => {
      quad(v[4], v[7], v[6], v[5], r);
      if (!(skip && skip.bottom)) quad(v[0], v[1], v[2], v[3], r);
      quad(v[0], v[4], v[5], v[1], r);
      quad(v[1], v[5], v[6], v[2], r);
      quad(v[2], v[6], v[7], v[3], r);
      quad(v[3], v[7], v[4], v[0], r);
    };
    const box = (x0, x1, y0, y1, z0, z1, r, skip) =>
      hexa([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], r, skip);
    // a side profile (convex, [z, y] points) pushed across from x0 to x1
    const prism = (prof, x0, x1, r) => {
      const n = prof.length;
      for (let i = 1; i < n - 1; i++) {
        tri([x0, prof[0][1], prof[0][0]], [x0, prof[i][1], prof[i][0]], [x0, prof[i + 1][1], prof[i + 1][0]], r);
        tri([x1, prof[0][1], prof[0][0]], [x1, prof[i + 1][1], prof[i + 1][0]], [x1, prof[i][1], prof[i][0]], r);
      }
      for (let i = 0; i < n; i++) {
        const p = prof[i], q = prof[(i + 1) % n];
        quad([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], r);
      }
    };
    // a flat round-ish disc facing along z (sign dz) or along x (sign dx)
    const discZ = (cx, cy, z, rad, n, r) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI;
        tri([cx, cy, z], [cx + rad * Math.cos(a), cy + rad * Math.sin(a), z], [cx + rad * Math.cos(b), cy + rad * Math.sin(b), z], r);
      }
    };
    // a wheel: a tyre band round the x axis from x0 to x1, the outer face at x1 with a hub disc
    const wheel = (side, z) => {
      const R = S.wheelR, n = 10, xo = side * (S.wid / 2 - 0.015), xi = side * (S.wid / 2 - 0.015 - S.wheelW);
      const ring = (x, rad, i) => {
        const a = (i / n) * 2 * Math.PI + Math.PI / n;
        return [x, R + rad * Math.sin(a), z + rad * Math.cos(a)];
      };
      for (let i = 0; i < n; i++) {
        quad(ring(xi, R, i), ring(xo, R, i), ring(xo, R, i + 1), ring(xi, R, i + 1), 'tyre');
        quad(ring(xo, R, i), ring(xo + side * 0.004, R * 0.62, i), ring(xo + side * 0.004, R * 0.62, i + 1), ring(xo, R, i + 1), 'tyre');
        quad(ring(xo + side * 0.008, R * 0.62, i), ring(xo + side * 0.016, R * 0.5, i), ring(xo + side * 0.016, R * 0.5, i + 1), ring(xo + side * 0.008, R * 0.62, i + 1), 'chrome');
        quad(ring(xo + side * 0.016, R * 0.5, i), ring(xo + side * 0.018, R * 0.2, i), ring(xo + side * 0.018, R * 0.2, i + 1), ring(xo + side * 0.016, R * 0.5, i + 1), 'hub');
        tri([xo + side * 0.03, R, z], ring(xo + side * 0.024, R * 0.2, i), ring(xo + side * 0.024, R * 0.2, i + 1), 'trim');
      }
    };

    const L = S.len / 2, W = S.wid / 2, yA = S.arch, yB = S.belt, yR = S.hgt;
    // the body above the wheel openings: nose, bonnet rising to the windscreen, flat back
    prism([[-L, yA], [L, yA], [L, S.nose - 0.03], [L - 0.06, S.nose], [S.shield, yB], [-L + 0.06, yB], [-L, yB - 0.05]], -W, W, 'paint');
    // below it: the front and rear ends and the sill between the wheel openings
    const fA = S.axleF + S.archHalf, fB = S.axleF - S.archHalf, rA = S.axleR + S.archHalf, rB = S.axleR - S.archHalf;
    box(-W, W, S.sill, yA, fA, L, 'paint', { bottom: true });
    box(-W, W, S.sill, yA, rA, fB, 'paint', { bottom: true });
    box(-W, W, S.sill, yA, -L, rB, 'paint', { bottom: true });
    // the inner wheel wells, so nothing shows through the openings
    const wi = W - S.wheelW - 0.04;
    box(-wi, wi, S.sill, yA, -L + 0.05, L - 0.05, 'paintDark', { bottom: true });
    for (const z of [S.axleF, S.axleR]) for (const sd of [-1, 1]) wheel(sd, z);
    // flared lips round the wheel openings
    for (const z of [S.axleF, S.axleR])
      for (const sd of [-1, 1]) {
        const x0 = sd * W, x1 = sd * (W + 0.03), a0 = z - S.archHalf - 0.05, a1 = z + S.archHalf + 0.05;
        box(x0, x1, yA - 0.01, yA + 0.05, a0, a1, 'paint');
        box(x0, x1, S.sill + 0.06, yA - 0.01, a0, a0 + 0.05, 'paint', { bottom: true });
        box(x0, x1, S.sill + 0.06, yA - 0.01, a1 - 0.05, a1, 'paint', { bottom: true });
      }
    // a dark rocker strip and the door seams
    for (const sd of [-1, 1]) {
      const x = sd * (W + 0.004);
      quad([x, S.sill, rA], [x, S.sill, fB], [x, S.sill + 0.06, fB], [x, S.sill + 0.06, rA], 'trim');
      // seams: front edge of the front door, then each door's back edge; a handle just ahead of it.
      // Two doors: the one door ends at the back of the middle pillar. Four: the front door ends at
      // the front of it, the rear door starts at its back and ends at S.rearSeam.
      const bF = S.b[0] + S.bw / 2, bR = S.b[0] - S.bw / 2;
      const seams = S.doors === 4 ? [S.shield - 0.02, bF, bR, S.rearSeam] : [S.shield - 0.02, bR];
      const backs = S.doors === 4 ? [bF, S.rearSeam] : [bR];
      for (const zs of seams)
        quad([x, S.sill + 0.06, zs - 0.012], [x, S.sill + 0.06, zs + 0.012], [x, yB, zs + 0.012], [x, yB, zs - 0.012], 'paintDark');
      const hx = x + sd * 0.004;
      for (const dr of backs) box(hx, hx + sd * 0.018, yB - 0.1, yB - 0.065, dr + 0.06, dr + 0.18, 'trim');
    }

    // ---- the cabin: pillars, roof and glass on four leaning planes ----------------------------
    const hw0 = W - 0.04, hw1 = W - S.tumble, H = yR - yB;
    // a point on a side: v = 0 at the belt to 1 at the roof, z where it crosses height v
    const sideP = (sd, z, v) => [sd * (hw0 + (hw1 - hw0) * v), yB + H * v, z];
    const lineZ = (pair, v) => pair[0] + (pair[1] - pair[0]) * v;
    const A = [S.shield, S.shieldTop], A2 = [S.shield - S.pillarA, S.shieldTop - S.pillarA * 0.8];
    const B0 = [S.b[0] + S.bw / 2, S.b[1] + S.bw / 2], B1 = [S.b[0] - S.bw / 2, S.b[1] - S.bw / 2];
    const C = S.c, Hb = [S.hatchBase, S.roofBack];
    const g0 = 0.07, g1 = 0.9; // the glass runs from here to here up the side
    // a strip of a side between two pillar lines and two heights
    const sideQuad = (sd, za, zb, v0, v1, r, inset) => {
      const p = [sideP(sd, lineZ(za, v0), v0), sideP(sd, lineZ(zb, v0), v0), sideP(sd, lineZ(zb, v1), v1), sideP(sd, lineZ(za, v1), v1)];
      if (inset) for (const q of p) q[0] -= sd * inset;
      quad(p[0], p[1], p[2], p[3], r);
    };
    for (const sd of [-1, 1]) {
      sideQuad(sd, A, A2, 0, 1, 'paint'); // A pillar
      sideQuad(sd, B0, B1, 0, 1, 'trim'); // B pillar, black
      sideQuad(sd, C, Hb, 0, 1, 'paint'); // the wide back pillar
      const fr = 0.028, sh = (p, d) => [p[0] + d, p[1] + d];
      for (const [za, zb] of [[A2, B0], [B1, C]]) {
        const za2 = sh(za, -fr), zb2 = sh(zb, fr);
        sideQuad(sd, za, zb, 0, g0, 'trim');
        sideQuad(sd, za, zb, g1, g1 + 0.035, 'trim');
        sideQuad(sd, za, zb, g1 + 0.035, 1, 'paint');
        sideQuad(sd, za, za2, g0, g1, 'trim');
        sideQuad(sd, zb2, zb, g0, g1, 'trim');
        sideQuad(sd, za2, zb2, g0, g1, 'glass', 0.012);
      }
    }
    // the windscreen and the back glass: planes between the two sides
    const front = (u, v) => [u * (hw0 + (hw1 - hw0) * v), yB + H * v, lineZ(A, v)];
    const back = (u, v) => [u * (hw0 + (hw1 - hw0) * v), yB + H * v, lineZ(Hb, v)];
    const plane = (P, u0, u1, v0, v1, r, dz) => {
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      if (dz) for (const q of [a, b, c, d]) q[2] += dz;
      quad(a, b, c, d, r);
    };
    plane(front, -1, 1, 0, 0.04, 'trim');
    plane(front, -1, 1, 0.93, 1, 'paint');
    plane(front, -1, 1, 0.04, 0.93, 'glass', -0.01);
    plane(back, -1, 1, 0, 0.1, 'paint');
    plane(back, -0.76, 0.76, 0.1, 0.14, 'trim');
    plane(back, -0.76, 0.76, 0.88, 0.92, 'trim');
    plane(back, -0.72, 0.72, 0.14, 0.88, 'glass', 0.01);
    plane(back, -1, 1, 0.92, 1, 'paint');
    for (const sd of [-1, 1]) {
      plane(back, sd * 0.72, sd * 0.76, 0.14, 0.88, 'trim');
      plane(back, sd * 0.76, sd, 0.1, 0.92, 'paint');
    }
    // wipers lying at the bottom of the windscreen
    for (const [x0, x1] of [[-0.62, -0.08], [0.02, 0.56]]) box(x0, x1, yB + 0.025, yB + 0.045, S.shield - 0.05, S.shield - 0.02, 'trim');
    // roof, with the headliner under it
    const roof = [[-hw1, yR, S.shieldTop], [hw1, yR, S.shieldTop], [hw1, yR, S.roofBack], [-hw1, yR, S.roofBack]];
    quad(roof[0], roof[1], roof[2], roof[3], 'paint');
    quad(...roof.map((p) => [p[0] * 0.98, yR - 0.02, p[2]]), 'interior');

    // ---- inside: floor at the belt, dash, wheel, seats ------------------------------------------
    quad([-hw0 + 0.05, yB + 0.003, S.hatchBase + 0.05], [hw0 - 0.05, yB + 0.003, S.hatchBase + 0.05], [hw0 - 0.05, yB + 0.003, S.shield - 0.03], [-hw0 + 0.05, yB + 0.003, S.shield - 0.03], 'interiorDark');
    box(-hw0 + 0.04, hw0 - 0.04, yB, yB + 0.13, S.shield - 0.42, S.shield - 0.06, 'interiorDark', { bottom: true });
    // the steering wheel, on the driver's (+x) side: a ring tilted back toward the driver, three
    // spokes, a hub and the column into the dash
    {
      const tilt = 0.45, C = [0.36, yB + 0.15, S.shield - 0.52], Rw = 0.17, tube = 0.022, n = 12;
      const vv = [0, Math.cos(tilt), Math.sin(tilt)], nn = [0, -Math.sin(tilt), Math.cos(tilt)];
      const P = (r, a, d) => [C[0] + r * Math.cos(a), C[1] + vv[1] * r * Math.sin(a) + nn[1] * d, C[2] + vv[2] * r * Math.sin(a) + nn[2] * d];
      const seg = (r0, r1, a0, a1, d0, d1) => hexa([P(r0, a0, d0), P(r0, a1, d0), P(r1, a1, d0), P(r1, a0, d0), P(r0, a0, d1), P(r0, a1, d1), P(r1, a1, d1), P(r1, a0, d1)], 'trim');
      for (let i = 0; i < n; i++) seg(Rw - tube, Rw + tube, (i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI, -tube * 0.7, tube * 0.7);
      for (const a of [0, Math.PI, -Math.PI / 2]) seg(0.04, Rw - tube, a - 0.12, a + 0.12, -0.012, 0.012);
      for (let i = 0; i < 6; i++) seg(0.001, 0.05, (i / 6) * 2 * Math.PI, ((i + 1) / 6) * 2 * Math.PI, -0.03, 0.02); // hub
      const col0 = P(0, 0, 0.02), dir = nn;
      hexa([0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const dx = k % 4 === 1 || k % 4 === 2 ? 0.025 : -0.025, dyy = k < 4 ? -0.025 : 0.025, t = k % 4 >= 2 ? 0.28 : 0;
        return [col0[0] + dx, col0[1] + dyy + dir[1] * t, col0[2] + dir[2] * t];
      }), 'trim');
    }
    const seat = (x0, x1, z, top, head) => {
      const lean = 0.09, t = 0.13;
      hexa([[x0, yB, z], [x1, yB, z], [x1, yB, z + t], [x0, yB, z + t], [x0, yB + top, z - lean], [x1, yB + top, z - lean], [x1, yB + top, z - lean + t], [x0, yB + top, z - lean + t]], 'interior', { bottom: true });
      for (const hx of head) box(hx - 0.12, hx + 0.12, yB + top, yB + top + 0.15, z - lean - 0.01, z - lean + 0.1, 'interior', { bottom: true });
    };
    const room = H - 0.08; // headrests stay under the headliner
    seat(0.13, 0.6, S.seats.front, room - 0.17, [0.365]);
    seat(-0.6, -0.13, S.seats.front, room - 0.17, [-0.365]);
    seat(-hw0 + 0.1, hw0 - 0.1, S.seats.rear, S.seats.rearTop || room - 0.22, [-0.4, 0.4]); // under the back glass on a sedan

    // ---- front ------------------------------------------------------------------------------
    // body front face runs from the sill to the bonnet edge (S.nose); from top to bottom: a strip
    // of body, the light row (black panel, chrome-ringed round lamps, barred grille, corner
    // indicators), a strip of body, the wrap-round bumper with the plate, the valance and a lip.
    const fz = L, ly = S.lightY, lx = S.lightX, [bu0, bu1] = S.bumper;
    const fquad = (x0, x1, y0, y1, z, r) => quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], r);
    box(-0.66, 0.66, ly - 0.075, ly + 0.075, fz - 0.02, fz + 0.008, 'trim'); // the black light-row panel
    for (const yb of [-0.04, 0, 0.04]) box(-0.36, 0.36, ly + yb - 0.007, ly + yb + 0.007, fz, fz + 0.016, 'grilleBar');
    box(-0.04, 0.04, ly - 0.06, ly + 0.06, fz, fz + 0.014, 'grilleBar');
    for (const sd of [-1, 1]) {
      if (S.lights === 'round') {
        discZ(sd * lx, ly, fz + 0.012, 0.072, 12, 'chrome');
        discZ(sd * lx, ly, fz + 0.02, 0.058, 12, 'light');
      } else {
        box(sd * (lx - 0.11), sd * (lx + 0.11), ly - 0.055, ly + 0.055, fz, fz + 0.014, 'chrome');
        box(sd * (lx - 0.095), sd * (lx + 0.095), ly - 0.042, ly + 0.042, fz, fz + 0.02, 'light');
      }
      // indicators wrapping the corners
      box(sd * 0.67, sd * (W + 0.006), ly - 0.05, ly + 0.05, fz - 0.07, fz + 0.01, 'indicator');
      // side markers just behind the front wheels
      box(sd * W, sd * (W + 0.008), ly - 0.02, ly + 0.02, fB - 0.2, fB - 0.12, 'indicator');
    }
    // the bumpers: a thick bar across each end, returning down the sides
    for (const e of [1, -1]) {
      const z0 = e * (L - 0.1), z1 = e * (L + 0.09);
      box(-W - 0.02, W + 0.02, bu0, bu1, Math.min(z0, z1), Math.max(z0, z1), 'trim', { bottom: true });
      for (const sd of [-1, 1]) box(sd * W, sd * (W + 0.02), bu0, bu1, Math.min(e * (L - 0.32), z0), Math.max(e * (L - 0.32), z0), 'trim', { bottom: true });
      box(-W + 0.06, W - 0.06, S.sill, S.sill + 0.035, Math.min(e * (L - 0.05), e * (L + 0.035)), Math.max(e * (L - 0.05), e * (L + 0.035)), 'trim', { bottom: true }); // a lip under the valance
    }
    fquad(-0.2, 0.2, bu0 + 0.025, bu1 - 0.025, L + 0.093, 'plate');
    // bonnet creases
    const hood = (z) => S.nose + ((yB - S.nose) * (L - 0.06 - z)) / (L - 0.06 - S.shield);
    for (const xc of [-0.44, 0.44]) {
      const za = L - 0.08, zb = S.shield + 0.04;
      quad([xc - 0.008, hood(za) + 0.004, za], [xc + 0.008, hood(za) + 0.004, za], [xc + 0.008, hood(zb) + 0.004, zb], [xc - 0.008, hood(zb) + 0.004, zb], 'paintDark');
    }
    // mirrors on stalks at the bottom of the windscreen pillars
    for (const sd of [-1, 1]) {
      box(sd * (hw0 - 0.01), sd * (hw0 + 0.06), yB + 0.05, yB + 0.08, S.shield - 0.16, S.shield - 0.12, 'trim');
      box(sd * (hw0 + 0.05), sd * (hw0 + 0.16), yB + 0.03, yB + 0.15, S.shield - 0.2, S.shield - 0.1, 'trim');
    }

    // ---- back -------------------------------------------------------------------------------
    const rz = -L;
    if (S.trunk) {
      const zt = S.hatchBase - 0.06, xt = W - 0.07, yt = yB + 0.004, sm = 0.008;
      quad([-xt, yt, zt - sm], [xt, yt, zt - sm], [xt, yt, zt + sm], [-xt, yt, zt + sm], 'paintDark');
      for (const sd of [-1, 1]) quad([sd * xt - sm, yt, zt], [sd * xt + sm, yt, zt], [sd * xt + sm, yt - 0.04, rz], [sd * xt - sm, yt - 0.04, rz], 'paintDark');
      quad([-xt, 0.785 - sm, rz - 0.003], [xt, 0.785 - sm, rz - 0.003], [xt, 0.785 + sm, rz - 0.003], [-xt, 0.785 + sm, rz - 0.003], 'paintDark');
    }
    for (const sd of [-1, 1]) {
      box(sd * 0.46, sd * (W + 0.004), 0.6, 0.76, rz - 0.012, rz + 0.04, 'tail');
      box(sd * 0.46, sd * (W + 0.004), 0.555, 0.6, rz - 0.012, rz + 0.04, 'indicator');
      box(sd * 0.46, sd * 0.56, 0.555, 0.6, rz - 0.016, rz + 0.04, 'light'); // reversing lamp
    }
    box(-0.25, 0.25, 0.56, 0.7, rz - 0.006, rz + 0.04, 'trim'); // plate recess
    fquad(0.2, -0.2, 0.575, 0.685, rz - 0.009, 'plate');
    box(-0.08, 0.08, 0.72, 0.745, rz - 0.012, rz + 0.04, 'chrome'); // hatch handle

    // pack the triangles: positions + one role per triangle
    const pack = (list) => {
      const n = list.length / 4, pos = new Float32Array(n * 9), roles = new Array(n);
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 3; k++) {
          const p = list[i * 4 + k];
          pos[i * 9 + k * 3] = p[0];
          pos[i * 9 + k * 3 + 1] = p[1];
          pos[i * 9 + k * 3 + 2] = p[2];
        }
        roles[i] = list[i * 4 + 3];
      }
      return { pos, roles, count: n };
    };
    const out = { type: S, count: 0 };
    for (const k in lists) (out[k] = pack(lists[k])), (out.count += out[k].count);
    return out;
  }
  const cache = new Map();
  Ve.shape = function (id) {
    const S = Ve.get(id);
    if (!S) return null;
    let m = cache.get(id);
    if (!m) cache.set(id, (m = make(S)));
    return m;
  };

  // Put one vehicle into triangle sinks {solid, glass, paint, chrome}, each with .tri(a, b, c,
  // colour); a missing paint/chrome sink falls back to solid, a missing glass sink drops the glass.
  // pal maps a role to a colour. o: {x, y, z, ang, s} like Geo.box (local +z turns to
  // (-sin ang, cos ang) in x/z).
  Ve.emit = function (id, sinks, pal, o) {
    const m = Ve.shape(id);
    if (!m) return 0;
    const cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1;
    const P = (pos, j) => {
      const x = pos[j] * s, y = pos[j + 1] * s, z = pos[j + 2] * s;
      return [o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs];
    };
    for (const k of ['solid', 'glass', 'paint', 'chrome']) {
      const sink = sinks[k] || (k === 'glass' ? null : sinks.solid);
      if (!sink) continue;
      const { pos, roles, count } = m[k];
      for (let i = 0; i < count; i++) sink.tri(P(pos, i * 9), P(pos, i * 9 + 3), P(pos, i * 9 + 6), pal[roles[i]] || pal.paint);
    }
    return m.count;
  };

  // A seeded body for a parked car.
  Ve.PARKED = ['hatchback', 'sedan', 'sedan'];
  Ve.parkedShape = (seed) => Ve.PARKED[Math.abs(Math.floor(Math.sin(seed * 3.7 + 1.3) * 1e4)) % Ve.PARKED.length];
  // A seeded pick of paint and interior for a parked car.
  Ve.colours = function (seed) {
    const h = (n) => {
      const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return { paint: Ve.PAINTS[Math.floor(h(1) * Ve.PAINTS.length)], interior: Ve.INTERIORS[Math.floor(h(2) * Ve.INTERIORS.length)] };
  };

  // As a placeable model for the Objects tool: {id: 'vehicle:hatchback', name, len, w, h}
  Ve.PREFIX = 'vehicle:';
  Ve.asset = function (aid) {
    if (!aid || aid.indexOf(Ve.PREFIX) !== 0) return null;
    const S = Ve.get(aid.slice(Ve.PREFIX.length));
    return S ? { id: aid, name: S.name, len: S.len, w: S.wid + 0.3, h: S.hgt, replaces: [], vehicle: S.id } : null;
  };
  Ve.placeable = () => Ve.TYPES.map((S) => Ve.asset(Ve.PREFIX + S.id));
})();
