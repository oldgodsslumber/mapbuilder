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
      sill: 0.24, arch: 0.68, nose: 0.72, belt: 0.86,
      shield: 0.6, shieldTop: 0.02, roofBack: -1.5, hatchBase: -1.8, tumble: 0.14,
      pillarA: 0.1, b: [-0.44, -0.46], bw: 0.1, c: [-1.02, -1.08],
      seats: { front: -0.38, rear: -1.18 },
      lights: 'round',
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
  function make(S) {
    const solid = [], glass = [];
    const tri = (a, b, c, r) => (r === 'glass' ? glass : solid).push(a, b, c, r);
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
        tri([xo + side * 0.012, R, z], ring(xo + side * 0.012, R * 0.6, i), ring(xo + side * 0.012, R * 0.6, i + 1), 'hub');
      }
    };

    const L = S.len / 2, W = S.wid / 2, yA = S.arch, yB = S.belt, yR = S.hgt;
    // the body above the wheel openings: nose, bonnet rising to the windscreen, flat back
    prism([[-L, yA], [L, yA], [L, S.nose - 0.05], [L - 0.09, S.nose], [S.shield, yB], [-L + 0.06, yB], [-L, yB - 0.05]], -W, W, 'paint');
    // below it: the front and rear ends and the sill between the wheel openings
    const fA = S.axleF + S.archHalf, fB = S.axleF - S.archHalf, rA = S.axleR + S.archHalf, rB = S.axleR - S.archHalf;
    box(-W, W, S.sill, yA, fA, L, 'paint', { bottom: true });
    box(-W, W, S.sill, yA, rA, fB, 'paint', { bottom: true });
    box(-W, W, S.sill, yA, -L, rB, 'paint', { bottom: true });
    // the inner wheel wells, so nothing shows through the openings
    const wi = W - S.wheelW - 0.04;
    box(-wi, wi, S.sill, yA, -L + 0.05, L - 0.05, 'paintDark', { bottom: true });
    for (const z of [S.axleF, S.axleR]) for (const sd of [-1, 1]) wheel(sd, z);
    // a dark rocker strip and the door seams
    for (const sd of [-1, 1]) {
      const x = sd * (W + 0.004);
      quad([x, S.sill, rA], [x, S.sill, fB], [x, S.sill + 0.06, fB], [x, S.sill + 0.06, rA], 'trim');
      for (const zs of [S.shield - 0.02, S.b[0] - S.bw / 2])
        quad([x, S.sill + 0.06, zs - 0.012], [x, S.sill + 0.06, zs + 0.012], [x, yB, zs + 0.012], [x, yB, zs - 0.012], 'paintDark');
      // door handle
      const hz = S.b[0] - S.bw / 2 - 0.14;
      quad([x + sd * 0.006, yB - 0.1, hz - 0.08], [x + sd * 0.006, yB - 0.1, hz + 0.04], [x + sd * 0.006, yB - 0.06, hz + 0.04], [x + sd * 0.006, yB - 0.06, hz - 0.08], 'trim');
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
      sideQuad(sd, B0, B1, 0, 1, 'paint'); // B pillar
      sideQuad(sd, C, Hb, 0, 1, 'paint'); // the wide back pillar
      for (const [za, zb] of [[A2, B0], [B1, C]]) {
        sideQuad(sd, za, zb, 0, g0, 'trim');
        sideQuad(sd, za, zb, g1, 1, 'paint');
        sideQuad(sd, za, zb, g0, g1, 'glass', 0.012);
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
    plane(back, -1, 1, 0, 0.12, 'paint');
    plane(back, -0.72, 0.72, 0.12, 0.9, 'glass', 0.01);
    plane(back, -1, 1, 0.9, 1, 'paint');
    for (const sd of [-1, 1]) plane(back, sd * 0.72, sd, 0.12, 0.9, 'paint');
    // roof, with the headliner under it
    const roof = [[-hw1, yR, S.shieldTop], [hw1, yR, S.shieldTop], [hw1, yR, S.roofBack], [-hw1, yR, S.roofBack]];
    quad(roof[0], roof[1], roof[2], roof[3], 'paint');
    quad(...roof.map((p) => [p[0] * 0.98, yR - 0.02, p[2]]), 'interior');

    // ---- inside: floor at the belt, dash, wheel, seats ------------------------------------------
    quad([-hw0 + 0.05, yB + 0.003, S.hatchBase + 0.05], [hw0 - 0.05, yB + 0.003, S.hatchBase + 0.05], [hw0 - 0.05, yB + 0.003, S.shield - 0.03], [-hw0 + 0.05, yB + 0.003, S.shield - 0.03], 'interiorDark');
    box(-hw0 + 0.04, hw0 - 0.04, yB, yB + 0.13, S.shield - 0.42, S.shield - 0.06, 'interiorDark', { bottom: true });
    const sw = 0.36; // the steering wheel, on the driver's (+x) side
    box(sw - 0.17, sw + 0.17, yB + 0.14, yB + 0.3, S.shield - 0.5, S.shield - 0.46, 'trim', { bottom: true });
    const seat = (x0, x1, z, top, head) => {
      const lean = 0.09, t = 0.13;
      hexa([[x0, yB, z], [x1, yB, z], [x1, yB, z + t], [x0, yB, z + t], [x0, yB + top, z - lean], [x1, yB + top, z - lean], [x1, yB + top, z - lean + t], [x0, yB + top, z - lean + t]], 'interior', { bottom: true });
      for (const hx of head) box(hx - 0.12, hx + 0.12, yB + top, yB + top + 0.15, z - lean - 0.01, z - lean + 0.1, 'interior', { bottom: true });
    };
    const room = H - 0.08; // headrests stay under the headliner
    seat(0.13, 0.6, S.seats.front, room - 0.17, [0.365]);
    seat(-0.6, -0.13, S.seats.front, room - 0.17, [-0.365]);
    seat(-hw0 + 0.1, hw0 - 0.1, S.seats.rear, room - 0.22, [-0.4, 0.4]);

    // ---- front and back -----------------------------------------------------------------------
    const bz = 0.07, by0 = S.sill + 0.04, by1 = S.sill + 0.18;
    box(-W - 0.012, W + 0.012, by0, by1, L - 0.06, L + bz, 'trim', { bottom: true });
    box(-W - 0.012, W + 0.012, by0, by1, -L - bz, -L + 0.06, 'trim', { bottom: true });
    const fz = L + 0.004, rz = -L - 0.004, ly = (S.nose + yA) / 2 - 0.02;
    quad([-0.4, ly - 0.08, fz], [0.4, ly - 0.08, fz], [0.4, ly + 0.08, fz], [-0.4, ly + 0.08, fz], 'trim'); // grille
    for (const sd of [-1, 1]) {
      if (S.lights === 'round') discZ(sd * 0.55, ly, fz + 0.002, 0.085, 8, 'light');
      else quad([sd * 0.42, ly - 0.06, fz], [sd * 0.7, ly - 0.06, fz], [sd * 0.7, ly + 0.06, fz], [sd * 0.42, ly + 0.06, fz], 'light');
      quad([sd * 0.67, ly - 0.05, fz], [sd * 0.76, ly - 0.05, fz], [sd * 0.76, ly + 0.05, fz], [sd * 0.67, ly + 0.05, fz], 'indicator');
      quad([sd * 0.5, yA - 0.06, rz], [sd * 0.76, yA - 0.06, rz], [sd * 0.76, yA + 0.12, rz], [sd * 0.5, yA + 0.12, rz], 'tail');
      // mirrors on stalks at the bottom of the windscreen pillars
      box(sd * (hw0 + 0.02), sd * (hw0 + 0.14), yB + 0.04, yB + 0.14, S.shield - 0.2, S.shield - 0.1, 'trim');
    }
    quad([-0.21, by0 + 0.03, L + bz + 0.003], [0.21, by0 + 0.03, L + bz + 0.003], [0.21, by1 - 0.03, L + bz + 0.003], [-0.21, by1 - 0.03, L + bz + 0.003], 'plate');
    quad([-0.21, yA - 0.04, rz - 0.002], [0.21, yA - 0.04, rz - 0.002], [0.21, yA - 0.16, rz - 0.002], [-0.21, yA - 0.16, rz - 0.002], 'plate');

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
    return { type: S, solid: pack(solid), glass: pack(glass) };
  }
  const cache = new Map();
  Ve.shape = function (id) {
    const S = Ve.get(id);
    if (!S) return null;
    let m = cache.get(id);
    if (!m) cache.set(id, (m = make(S)));
    return m;
  };

  // Put one vehicle into triangle sinks: solid.tri(a, b, c, colour) and glass.tri(...). pal maps a
  // role to a colour (whatever the sink wants). o: {x, y, z, ang, s} like Geo.box (local +z turns
  // to (-sin ang, cos ang) in x/z).
  Ve.emit = function (id, solid, glass, pal, o) {
    const m = Ve.shape(id);
    if (!m) return 0;
    const cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1;
    const P = (pos, j) => {
      const x = pos[j] * s, y = pos[j + 1] * s, z = pos[j + 2] * s;
      return [o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs];
    };
    for (const [part, sink] of [[m.solid, solid], [m.glass, glass]]) {
      if (!sink) continue;
      const { pos, roles, count } = part;
      for (let i = 0; i < count; i++) sink.tri(P(pos, i * 9), P(pos, i * 9 + 3), P(pos, i * 9 + 6), pal[roles[i]] || pal.paint);
    }
    return m.solid.count + m.glass.count;
  };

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
