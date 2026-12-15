// Close-up detail (CLOSE_DETAIL_PLAN.md) for the city packs' pieces: fine parts laid over what the
// middle level draws, near the camera only (js/closeup.js draws them with the doors and windows,
// fading in at the edge of the radius). Nothing is hidden; each part stands a little proud of the
// middle level's shape it belongs to, so the two always agree.
//   - iron lace (New Orleans galleries): the flat band becomes open scrollwork, a ring and two
//     C-scrolls in every bay with a drop under, between beaded rails;
//   - iron railings (galleries, balconies): a frieze of rings under the top rail, a row of arches
//     over the bottom rail, a newel post with a ball at each end;
//   - iron columns (galleries): a moulded base, flutes, a collar, and a flared capital;
//   - shutters: louvered leaves get their stiles, rails and real slanted slats; board-and-batten
//     leaves their boards, battens and Z brace and black strap hinges; both hinges and a shutter dog;
//   - cast-iron fronts' pilasters: flutes, a moulded base, a capital with volutes under each floor's
//     entablature;
//   - street lamps (biome.streetLamps): fluted posts and moulded bases, the gas lantern's muntins and
//     finial, the acorn's cage ribs and finial, the globe's collar; the cobra head's lens rim;
//   - wooden utility poles: insulators on the crossarm, its two braces, and a transformer can on some;
//   - Art Deco crowns: fluted piers between the slit windows of each setback, a chevron frieze in
//     the crown's metal under its band;
//   - bays: a band at each floor line, corner boards on a sided angled bay; turrets their shingle
//     courses up the cone and a finial (collar, ball, spike) at the apex.
// The building pieces come from view3d (closeHost().cityNear: records made while each building was
// drawn); poles and lamps from furniture.js polesOn, like the middle level.
// MB.closeCity.build(THREE, host, x, y, R) returns one BufferGeometry (vertex colours) or null.
(function () {
  const MB = window.MB;
  const CC = (MB.closeCity = {});
  const lin = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255].map((v) => Math.pow(v, 2.2));
  const shade = (k, f) => [k[0] * f, k[1] * f, k[2] * f];
  const BLACK = lin(0x1a1b1d), PORCELAIN = lin(0x6f8a7c), GLASSRIM = lin(0x2a2c30), GREYCAN = lin(0x8d9296), WOOD = lin(0x5a4a3a);
  const hash = (a, b, s) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + s * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };

  // ---- a mesh: triangles with a normal and a colour per corner, in map space ([x, y, z up]) -----
  class Mesh {
    constructor() { this.pos = []; this.nrm = []; this.col = []; }
    tri(a, b, c, n, k) {
      // wound to face along n, whichever way round the corners came
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) [b, c] = [c, b];
      for (const p of [a, b, c]) this.pos.push(p[0], p[2], -p[1]);
      for (let i = 0; i < 3; i++) this.nrm.push(n[0], n[2], -n[1]);
      for (let i = 0; i < 3; i++) this.col.push(k[0], k[1], k[2]);
    }
    quad(a, b, c, d, n, k) { this.tri(a, b, c, n, k); this.tri(a, c, d, n, k); }
    get count() { return this.pos.length / 9; }
  }
  const add = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f];
  const neg = (a) => [-a[0], -a[1], -a[2]];
  // a box: centre c, three unit axes with their half sizes; `open` leaves out the two faces along
  // the first axis (the ends of a bar: never seen)
  function obox(m, c, e1, h1, e2, h2, e3, h3, k, open = false, flat = false) {
    const P = (s1, s2, s3) => add(add(add(c, e1, s1 * h1), e2, s2 * h2), e3, s3 * h3);
    const face = (ax, s, u, v, f) => {
      // the face at s along axis ax, spanned by axes u, v (counter-clockwise seen from outside)
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
        const q = [0, 0, 0];
        q[ax] = s; q[u] = a; q[v] = b;
        return P(q[0], q[1], q[2]);
      });
      const n = [e1, e2, e3][ax].map((x) => x * s);
      if (s > 0) m.quad(pts[0], pts[1], pts[2], pts[3], n, shade(k, f));
      else m.quad(pts[0], pts[3], pts[2], pts[1], n, shade(k, f));
    };
    if (!open) { face(0, 1, 1, 2, 0.94); face(0, -1, 1, 2, 0.94); }
    if (!flat) { face(1, 1, 2, 0, 1); face(1, -1, 2, 0, 0.9); }
    face(2, 1, 0, 1, 1.04); face(2, -1, 0, 1, 0.8);
  }
  // a thin bar from a to b (map [x, y, z]) of half thickness th in the plane, half depth dd along n
  // (flat: only the two faces along n, for scrollwork seen face on)
  function bar(m, a, b, n, th, dd, k, flat = false) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]);
    if (L < 1e-4) return;
    const e1 = d.map((x) => x / L);
    // the in-plane perpendicular: e1 x n
    let e2 = [e1[1] * n[2] - e1[2] * n[1], e1[2] * n[0] - e1[0] * n[2], e1[0] * n[1] - e1[1] * n[0]];
    const l2 = Math.hypot(e2[0], e2[1], e2[2]) || 1;
    e2 = e2.map((x) => x / l2);
    obox(m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], e1, L / 2 + th * 0.6, e2, th, n, dd, k, true, flat);
  }
  // an upright round prism, x y, z0..z1, radius r (or a profile of [z, r]), n sides
  function lathe(m, x, y, prof, n, k) {
    for (let j = 0; j + 1 < prof.length; j++) {
      const [za, ra] = prof[j], [zb, rb] = prof[j + 1];
      if (ra < 1e-4 && rb < 1e-4) continue;
      const sl = (ra - rb) / Math.max(1e-4, Math.hypot(zb - za, ra - rb));
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const nn = [Math.cos(am), Math.sin(am), sl];
        m.quad([x + c0 * ra, y + s0 * ra, za], [x + c1 * ra, y + s1 * ra, za], [x + c1 * rb, y + s1 * rb, zb], [x + c0 * rb, y + s0 * rb, zb], nn, k);
      }
    }
    const top = prof[prof.length - 1];
    if (top[1] > 1e-4) for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      m.tri([x, y, top[0]], [x + Math.cos(a0) * top[1], y + Math.sin(a0) * top[1], top[0]], [x + Math.cos(a1) * top[1], y + Math.sin(a1) * top[1], top[0]], [0, 0, 1], k);
    }
  }
  const cyl = (m, x, y, z0, z1, r, n, k) => lathe(m, x, y, [[z0, r], [z1, r]], n, k);
  const ball = (m, x, y, z, r, k) => lathe(m, x, y, [[z - r, 0.001], [z - r * 0.7, r * 0.7], [z, r], [z + r * 0.7, r * 0.7], [z + r, 0.001]], 6, k);
  // flutes round an upright shaft: n thin ribs standing on its surface
  function flutes(m, x, y, z0, z1, r, n, k) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      obox(m, [x + c * (r + 0.004), y + s * (r + 0.004), (z0 + z1) / 2], [0, 0, 1], (z1 - z0) / 2, [-s, c, 0], 0.006, [c, s, 0], 0.005, k, true);
    }
  }
  // a curve in a wall's plane: points (u along t from origin o, v up), as bars
  function curve(m, o, t, n, pts, th, dd, k, flat = false) {
    const P = ([u, v]) => [o[0] + t[0] * u, o[1] + t[1] * u, o[2] + v];
    for (let i = 0; i + 1 < pts.length; i++) bar(m, P(pts[i]), P(pts[i + 1]), n, th, dd, k, flat);
  }
  const arc = (cu, cv, r, a0, a1, steps) => {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      out.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]);
    }
    return out;
  };
  // a C-scroll: a spiral tightening in from radius r0 to r1 over `turn` radians
  const scroll = (cu, cv, r0, r1, a0, turn, steps) => {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps, a = a0 + turn * f, r = r0 + (r1 - r0) * f;
      out.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r]);
    }
    return out;
  };

  // ---- the pieces ---------------------------------------------------------------------------------
  // a run's frame: origin at end a (on the deck / band plane), t along it, n out
  function runFrame(o) {
    const L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) || 1;
    return { L, t: [(o.b[0] - o.a[0]) / L, (o.b[1] - o.a[1]) / L, 0], n: [o.n[0], o.n[1], 0] };
  }
  // iron lace: the band (centre z, half height h) as open scrollwork, bay by bay
  function lace(m, o) {
    const { L, t, n } = runFrame(o), k = shade(o.col, 1.15), z0 = o.z - o.h, H = o.h * 2;
    const org = [o.a[0], o.a[1], z0], cells = Math.max(1, Math.round(L / 0.42)), cw = L / cells;
    const th = 0.009, dd = 0.03;
    curve(m, org, t, n, [[0, H - 0.02], [L, H - 0.02]], 0.018, dd, k); // the top rail
    curve(m, org, t, n, [[0, 0.12], [L, 0.12]], 0.01, dd, k); // the bottom bead
    for (let c = 0; c < cells; c++) {
      const u = (c + 0.5) * cw, vm = 0.12 + (H - 0.14) * 0.5, r = Math.min(cw * 0.22, (H - 0.14) * 0.32);
      curve(m, org, t, n, arc(u, vm, r, 0, Math.PI * 2, 8), th, dd, k, true); // the ring
      curve(m, org, t, n, scroll(u - cw * 0.5, vm, r * 1.25, r * 0.35, -Math.PI / 2, Math.PI * 1.6, 6), th, dd, k, true); // C-scrolls either side
      curve(m, org, t, n, scroll(u + cw * 0.5, vm, r * 1.25, r * 0.35, Math.PI * 1.5, -Math.PI * 1.6, 6), th, dd, k, true);
      curve(m, org, t, n, [[u, 0.12], [u - 0.03, 0.06], [u, 0.0], [u + 0.03, 0.06], [u, 0.12]], th, dd, k, true); // the drop under
      curve(m, org, t, n, [[c * cw, 0.12], [c * cw, H - 0.02]], th, dd, k, true); // the bay's upright
    }
  }
  // an iron railing (deck at z, height h): frieze of rings, arches over the bottom rail, newels
  function rail(m, o) {
    const { L, t, n } = runFrame(o), k = shade(o.col, 1.1), org = [o.a[0], o.a[1], o.z];
    const ft = o.h - 0.24, fb = o.h - 0.08, fr = (fb - ft) / 2 - 0.01, cells = Math.max(2, Math.round(L / 0.32)), cw = L / cells;
    curve(m, org, t, n, [[0, ft], [L, ft]], 0.01, 0.02, k); // the frieze's lower rail
    for (let c = 0; c < cells; c++) {
      const u = (c + 0.5) * cw;
      curve(m, org, t, n, arc(u, (ft + fb) / 2, Math.min(fr, cw * 0.4), 0, Math.PI * 2, 8), 0.007, 0.018, k, true);
      curve(m, org, t, n, arc(u, 0.15, cw * 0.46, 0, Math.PI, 5), 0.007, 0.018, k, true); // an arch over the bottom rail
    }
    for (const u of [0, L]) {
      const p = [o.a[0] + t[0] * u, o.a[1] + t[1] * u];
      obox(m, [p[0], p[1], o.z + o.h / 2 + 0.03], [0, 0, 1], o.h / 2 + 0.03, [t[0], t[1], 0], 0.03, [n[0], n[1], 0], 0.03, k);
      ball(m, p[0], p[1], o.z + o.h + 0.12, 0.05, k);
    }
  }
  // an iron column (radius r, z0..z1)
  function column(m, o) {
    const k = shade(o.col, 1.1), r = o.r;
    obox(m, [o.x, o.y, o.z0 + 0.09], [1, 0, 0], r + 0.06, [0, 1, 0], r + 0.06, [0, 0, 1], 0.09, k); // the plinth
    lathe(m, o.x, o.y, [[o.z0 + 0.18, r + 0.05], [o.z0 + 0.24, r + 0.04], [o.z0 + 0.3, r + 0.01], [o.z0 + 0.32, r + 0.02], [o.z0 + 0.36, r]], 10, k); // base mouldings
    flutes(m, o.x, o.y, o.z0 + 0.4, o.z1 - 0.4, r, 8, k);
    const mid = o.z0 + (o.z1 - o.z0) * 0.42;
    cyl(m, o.x, o.y, mid - 0.04, mid + 0.04, r + 0.018, 10, k); // a collar
    lathe(m, o.x, o.y, [[o.z1 - 0.38, r + 0.01], [o.z1 - 0.32, r + 0.025], [o.z1 - 0.3, r + 0.01], [o.z1 - 0.12, r + 0.07], [o.z1 - 0.08, r + 0.09]], 10, k); // the capital's flare
    obox(m, [o.x, o.y, o.z1 - 0.05], [1, 0, 0], r + 0.1, [0, 1, 0], r + 0.1, [0, 0, 1], 0.03, k); // its abacus
  }
  // a shutter leaf: centre x y z, t along the wall, n out, w its width, h half its height
  function shutter(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], up = [0, 0, 1], k = o.col, fw = 0.05, d0 = 0.025;
    const at = (u, v, d) => [o.x + t[0] * u + n[0] * d, o.y + t[1] * u + n[1] * d, o.z + v];
    const hw = o.w / 2, h = o.h;
    if (o.batten) {
      // boards: a dark groove every 12 cm; two battens and a Z brace; strap hinges
      const nb = Math.max(2, Math.round(o.w / 0.12));
      for (let j = 1; j < nb; j++) obox(m, at(-hw + (o.w * j) / nb, 0, d0 + 0.001), up, h - 0.02, t, 0.005, n, 0.002, shade(k, 0.6), true);
      for (const v of [h * 0.62, -h * 0.62]) obox(m, at(0, v, d0 + 0.012), t, hw - 0.02, up, 0.05, n, 0.012, shade(k, 1.05));
      bar(m, at(-hw + 0.06, -h * 0.62 + 0.05, d0 + 0.012), at(hw - 0.06, h * 0.62 - 0.05, d0 + 0.012), n, 0.04, 0.012, shade(k, 1.05));
      for (const v of [h * 0.62, -h * 0.62]) obox(m, at(-o.sd * (hw - 0.16), v, d0 + 0.028), t, 0.18, up, 0.018, n, 0.004, BLACK);
    } else {
      // louvers: the frame stiles and rails, real slats between them
      for (const s of [-1, 1]) obox(m, at(s * (hw - fw / 2), 0, d0 + 0.008), up, h, t, fw / 2, n, 0.008, shade(k, 1.04));
      const rails = [h - 0.05, -h + 0.06, 0];
      for (const v of rails) obox(m, at(0, v, d0 + 0.008), t, hw - fw, up, v === 0 ? 0.035 : 0.05, n, 0.008, shade(k, 1.04));
      for (const [vt, vb] of [[h - 0.1, 0.035], [-0.035, -h + 0.11]]) {
        for (let v = vt; v > vb + 0.03; v -= 0.045) {
          // a slat slanting down and out: its front edge low and proud, its back edge up at the wall
          const a = at(-hw + fw, v - 0.03, d0 + 0.016), b = at(hw - fw, v - 0.03, d0 + 0.016), c = at(hw - fw, v + 0.008, d0 - 0.008), d = at(-hw + fw, v + 0.008, d0 - 0.008);
          const nn = [n[0] * 0.85, n[1] * 0.85, 0.53];
          m.quad(a, b, c, d, nn, shade(k, 1.0));
          m.quad(at(-hw + fw, v - 0.036, d0 + 0.017), at(hw - fw, v - 0.036, d0 + 0.017), b, a, n, shade(k, 0.7)); // its shadowed front edge
        }
      }
    }
    // hinges on the window side, a shutter dog holding it open on the far side
    for (const v of [h * 0.7, -h * 0.7]) cyl(m, ...at(-o.sd * hw, v, d0 + 0.01).slice(0, 2), o.z + v - 0.05, o.z + v + 0.05, 0.012, 6, BLACK);
    const dog = at(o.sd * (hw + 0.03), -h + 0.1, -0.015);
    curve(m, [dog[0], dog[1], dog[2]], t, n, [[0, 0], [o.sd * 0.015, 0.025], [0, 0.045], [-o.sd * 0.015, 0.065]], 0.006, 0.008, BLACK);
  }
  // a cast-iron front's pilaster: centre x y, half width w along t, half depth d along n, from z0;
  // an entablature's foot at each z in zs
  function pilaster(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], up = [0, 0, 1], k = o.col;
    const at = (u, v, d) => [o.x + t[0] * u + n[0] * d, o.y + t[1] * u + n[1] * d, v];
    let z = o.z0;
    obox(m, at(0, z + 0.05, 0), t, o.w + 0.035, up, 0.05, n, o.d + 0.03, shade(k, 0.95)); // base moulding
    for (const ze of o.zs) {
      if (ze - z < 1) { z = ze + 0.5; continue; }
      const fz0 = z + 0.25, fz1 = ze - 0.32;
      for (const u of [-0.12, -0.04, 0.04, 0.12]) obox(m, at(u * (o.w / 0.22), (fz0 + fz1) / 2, o.d + 0.002), up, (fz1 - fz0) / 2, t, 0.012, n, 0.003, shade(k, 0.62), true); // flutes
      obox(m, at(0, ze - 0.2, 0), t, o.w + 0.03, up, 0.08, n, o.d + 0.025, shade(k, 1.03)); // the capital
      obox(m, at(0, ze - 0.05, 0), t, o.w + 0.06, up, 0.05, n, o.d + 0.045, shade(k, 1.06)); // its abacus
      for (const s of [-1, 1]) curve(m, at(s * (o.w + 0.01), ze - 0.2, o.d + 0.03), t, n, arc(0, 0, 0.045, 0, Math.PI * 2, 8), 0.01, 0.012, shade(k, 0.9)); // volutes
      for (let j = 0, nd = Math.max(3, Math.round((o.w * 2) / 0.07)); j < nd; j++) obox(m, at(-o.w + ((j + 0.5) * o.w * 2) / nd, ze + 0.06, o.d + 0.05), t, 0.018, up, 0.03, n, 0.02, shade(k, 0.98)); // dentils over it
      z = ze + 0.5;
    }
  }
  // a street lamp post (furniture.js polesOn, biome.streetLamps), as the middle level draws it
  function lamp(m, p, z) {
    const iron = lin(0x1d1f21), k = shade(iron, 1.2);
    if (p.post === 'cobra') {
      const steel = lin(0x8b8e94), hx = p.x + p.nx * 2.4, hy = p.y + p.ny * 2.4;
      obox(m, [p.x - p.nx * 0.1, p.y - p.ny * 0.1, z + 0.75], [0, 0, 1], 0.09, [-p.ny, p.nx, 0], 0.035, [p.nx, p.ny, 0], 0.07, shade(steel, 0.9)); // the hand-hole cover
      lathe(m, p.x, p.y, [[z, 0.19], [z + 0.06, 0.19], [z + 0.08, 0.17]], 8, shade(steel, 0.85)); // the base cover
      // the lens rim: a dark frame round the lit lens under the head
      const lz = z + 8.6 - 0.25, tn = [-p.ny, p.nx, 0];
      for (const s of [-1, 1]) {
        obox(m, [hx + p.nx * 0.285 * s, hy + p.ny * 0.285 * s, lz], tn, 0.15, [p.nx, p.ny, 0], 0.015, [0, 0, 1], 0.012, GLASSRIM);
        obox(m, [hx - p.ny * 0.145 * s, hy + p.nx * 0.145 * s, lz], [p.nx, p.ny, 0], 0.3, tn, 0.015, [0, 0, 1], 0.012, GLASSRIM);
      }
      return;
    }
    const gas = p.post === 'gas', top = z + (gas ? 2.75 : 3.6), r = gas ? 0.07 : 0.085;
    lathe(m, p.x, p.y, [[z + 0.45, 0.17], [z + 0.5, 0.15], [z + 0.62, 0.12], [z + 0.66, 0.13], [z + 0.7, r + 0.02]], 10, k); // the base's mouldings
    flutes(m, p.x, p.y, z + 0.75, top - 0.25, r, 8, k);
    cyl(m, p.x, p.y, top - 0.22, top - 0.16, r + 0.02, 10, k); // a collar under the head
    if (gas) {
      const ang = Math.atan2(p.ny, p.nx), t0 = top;
      for (const s of [-1, 1]) ball(m, p.x + Math.cos(ang) * 0.32 * s, p.y + Math.sin(ang) * 0.32 * s, t0 - 0.25, 0.03, k); // the ladder bar's ends
      // each glass side's muntins: a cross of bars
      for (let i = 0; i < 4; i++) {
        const a = ang + (i * Math.PI) / 2, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx;
        const c = [p.x + nx * 0.152, p.y + ny * 0.152, t0 + 0.34];
        obox(m, c, [0, 0, 1], 0.29, [tx, ty, 0], 0.007, [nx, ny, 0], 0.005, k, true);
        obox(m, c, [tx, ty, 0], 0.15, [0, 0, 1], 0.007, [nx, ny, 0], 0.005, k, true);
      }
      ball(m, p.x, p.y, t0 + 0.93, 0.045, k); // the finial
    } else if (p.post === 'globe') {
      lathe(m, p.x, p.y, [[top + 0.08, 0.15], [top + 0.12, 0.15], [top + 0.14, 0.11]], 10, k);
    } else {
      // the acorn's cage: four ribs over the glass, from the collar to the cap
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), prof = [[0.08, 0.135], [0.2, 0.185], [0.39, 0.205], [0.54, 0.17], [0.66, 0.11]];
        for (let j = 0; j + 1 < prof.length; j++) {
          const A = [p.x + c * prof[j][1], p.y + s * prof[j][1], top + prof[j][0]], Bq = [p.x + c * prof[j + 1][1], p.y + s * prof[j + 1][1], top + prof[j + 1][0]];
          bar(m, A, Bq, [c, s, 0], 0.008, 0.008, k);
        }
      }
      ball(m, p.x, p.y, top + 1.02, 0.045, k); // a ball on the finial
    }
  }
  // a wooden utility pole's crossarm hardware (the middle level: pole and crossarm at hgt - 0.5)
  function pole(m, p, z) {
    const hgt = 8.4, za = z + hgt - 0.5, n = [p.nx, p.ny, 0], up = [0, 0, 1];
    for (const s of [-0.95, -0.5, 0.5, 0.95]) {
      const x = p.x + p.nx * s, y = p.y + p.ny * s;
      lathe(m, x, y, [[za + 0.06, 0.025], [za + 0.1, 0.045], [za + 0.12, 0.03], [za + 0.16, 0.045], [za + 0.18, 0.025], [za + 0.22, 0.02]], 6, PORCELAIN); // an insulator
    }
    for (const s of [-1, 1]) bar(m, [p.x, p.y, za - 0.75], [p.x + p.nx * 0.6 * s, p.y + p.ny * 0.6 * s, za - 0.06], [-p.ny, p.nx, 0], 0.025, 0.02, shade(WOOD, 0.8)); // a brace
    if (hash(Math.round(p.x), Math.round(p.y), 3) < 0.3) {
      // a transformer can on the side away from the road, on its bracket
      const x = p.x - p.nx * 0.42, y = p.y - p.ny * 0.42;
      obox(m, [p.x - p.nx * 0.2, p.y - p.ny * 0.2, za - 1.2], n, 0.2, [-p.ny, p.nx, 0], 0.05, up, 0.04, shade(GREYCAN, 0.7));
      lathe(m, x, y, [[za - 1.75, 0.001], [za - 1.75, 0.24], [za - 0.95, 0.24], [za - 0.92, 0.2], [za - 0.92, 0.001]], 12, GREYCAN);
      cyl(m, x, y, za - 0.92, za - 0.8, 0.035, 6, PORCELAIN); // its bushing
    }
  }

  // a bay or turret (a wing, counter-clockwise outline fp): a band at each floor line, corner boards
  // on a sided angled bay; a turret's roof its shingle courses and a finial at the apex
  function bay(m, o) {
    const fp = o.fp, n = fp.length, up = [0, 0, 1], k = o.col;
    for (let i = 0; i < n; i++) {
      const a = fp[i], b = fp[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) continue;
      const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, 0], nn = [t[1], -t[0], 0];
      for (let f = 1; f < o.floors; f++) {
        const z = o.z0 + f * o.fh;
        if (z > o.top - 0.5) break;
        obox(m, [(a[0] + b[0]) / 2 + nn[0] * 0.03, (a[1] + b[1]) / 2 + nn[1] * 0.03, z], t, L / 2 + 0.02, up, 0.08, nn, 0.03, k); // the band between floors
      }
      if (o.siding && !o.round) {
        // a corner board, turned to split the corner
        const p0 = fp[(i + n - 1) % n], L0 = Math.hypot(a[0] - p0[0], a[1] - p0[1]) || 1, n0 = [(a[1] - p0[1]) / L0, -(a[0] - p0[0]) / L0];
        let bx = n0[0] + nn[0], by = n0[1] + nn[1];
        const bl = Math.hypot(bx, by) || 1;
        bx /= bl; by /= bl;
        obox(m, [a[0] + bx * 0.025, a[1] + by * 0.025, (o.z0 + o.top) / 2], up, (o.top - o.z0) / 2, [-by, bx, 0], 0.06, [bx, by, 0], 0.025, k);
      }
    }
    const r = o.roof;
    if (!r) return;
    const poly = r.poly, c = [0, 0];
    for (const p of poly) { c[0] += p[0] / poly.length; c[1] += p[1] / poly.length; }
    const apex = [c[0], c[1], r.apex], H = r.apex - r.zE, dark = shade(r.col, 0.7);
    // the shingles' butt lines: a course every 18 cm up the slope, just proud of each facet
    for (let i = 0; i < poly.length; i++) {
      const a = [poly[i][0], poly[i][1], r.zE], b = [poly[(i + 1) % poly.length][0], poly[(i + 1) % poly.length][1], r.zE];
      const e1 = [b[0] - a[0], b[1] - a[1], 0], e2 = [apex[0] - a[0], apex[1] - a[1], apex[2] - a[2]];
      let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const nl = Math.hypot(N[0], N[1], N[2]) || 1;
      N = N.map((x) => x / nl);
      if (N[2] < 0) N = neg(N);
      const slope = Math.hypot(Math.hypot(a[0] - c[0], a[1] - c[1]), H);
      for (let s = 0.18 / slope; s < 0.93; s += 0.18 / slope) {
        const P = (q) => [q[0] + (apex[0] - q[0]) * s + N[0] * 0.012, q[1] + (apex[1] - q[1]) * s + N[1] * 0.012, q[2] + (apex[2] - q[2]) * s + N[2] * 0.012];
        const pa = P(a), pb = P(b), d = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], dl = Math.hypot(d[0], d[1], d[2]);
        if (dl < 0.12) continue;
        const f = 0.04 / dl; // (stopping short of the hips, so no course pokes past them)
        bar(m, add(pa, d, f), add(pb, d, -f), N, 0.012, 0.008, dark, true);
      }
    }
    // the finial: a collar, a ball and a spike
    const fk = lin(0x2e3033);
    lathe(m, c[0], c[1], [[r.apex - 0.12, 0.09], [r.apex + 0.02, 0.07], [r.apex + 0.06, 0.05], [r.apex + 0.1, 0.03]], 8, fk);
    ball(m, c[0], c[1], r.apex + 0.22, 0.09, fk);
    lathe(m, c[0], c[1], [[r.apex + 0.3, 0.025], [r.apex + 0.75, 0.004]], 6, fk);
  }

  // an Art Deco crown's face (view3d decoCrown): a fluted pier between each pair of slit windows,
  // standing from just over the setback to the metal band, and a zigzag chevron frieze in the
  // band's metal just under it
  function deco(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], up = [0, 0, 1], k = o.col, L = o.len;
    const at = (u, v, d) => [o.x + t[0] * u + n[0] * d, o.y + t[1] * u + n[1] * d, v];
    const z0 = o.z + 0.15, z1 = o.z + o.h - 0.42;
    if (z1 - z0 > 0.6) for (let j = 0; j < o.slits; j++) {
      const u = -L / 2 + (L * (j + 0.5)) / o.slits;
      obox(m, at(u, (z0 + z1) / 2, 0.05), up, (z1 - z0) / 2, t, 0.14, n, 0.05, shade(k, 1.04)); // the pier
      for (const fu of [-0.06, 0, 0.06]) obox(m, at(u + fu, (z0 + z1) / 2, 0.101), up, (z1 - z0) / 2 - 0.08, t, 0.012, n, 0.003, shade(k, 0.7), true); // its flutes
      obox(m, at(u, z0 + 0.06, 0.06), t, 0.18, up, 0.06, n, 0.07, shade(k, 0.92)); // and a stepped foot
    }
    const zc = o.z + o.h - 0.55, a = 0.12, per = 0.5, nz = Math.max(2, Math.round((L - 0.2) / per));
    for (let j = 0; j < nz; j++) {
      const u0 = -L / 2 + 0.1 + ((L - 0.2) * j) / nz, u1 = -L / 2 + 0.1 + ((L - 0.2) * (j + 1)) / nz, um = (u0 + u1) / 2;
      bar(m, at(u0, zc + a, 0.04), at(um, zc - a, 0.04), n, 0.022, 0.025, o.metal);
      bar(m, at(um, zc - a, 0.04), at(u1, zc + a, 0.04), n, 0.022, 0.025, o.metal);
    }
  }

  const DRAW = { lace, rail, column, shutter, pilaster, bay, deco };
  // the finest pieces only this near the camera (beyond, the middle level's own reads the same)
  const FINE = { lace: 50, rail: 50, shutter: 40, bay: 60 };
  // pieces high up (HIGH: Art Deco crowns) are not part of the ground-centred close level: they come
  // with CC.buildHigh, by their distance from the camera itself, so they show when you fly by them
  const HIGH = { deco: true };
  const geometry = (THREE, m) => {
    if (!m.count) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3));
    g.computeBoundingSphere();
    return g;
  };
  CC.buildHigh = function (THREE, H, x, y, z, R) {
    const m = new Mesh(), st = (CC.highStats = { tris: 0 });
    if (H.cityNear) for (const o of H.cityNear(x, y, R)) {
      if (!HIGH[o.k] || Math.hypot(o.x - x, o.y - y, o.z + o.h / 2 - z) > R) continue;
      DRAW[o.k](m, o);
      st[o.k] = (st[o.k] || 0) + 1;
    }
    st.tris = m.count;
    return geometry(THREE, m);
  };
  CC.highStats = null;
  CC.build = function (THREE, H, x, y, R) {
    const m = new Mesh(), st = (CC.stats = { tris: 0 });
    const count = (k) => (st[k] = (st[k] || 0) + 1);
    if (H.cityNear) for (const o of H.cityNear(x, y, R)) {
      const f = DRAW[o.k];
      if (!f || HIGH[o.k] || Math.hypot(o.x - x, o.y - y) > Math.min(R, FINE[o.k] || R)) continue;
      f(m, o);
      count(o.k);
      if (o.k === 'bay' && o.roof) count('turret');
    }
    // poles and lamps along the streets near the camera
    const F = MB.furniture, Rd = MB.roads;
    if (F && Rd && MB.doc) {
      for (const seg of MB.doc.list(Rd.SEGS || 'roads.segments')) {
        const g = Rd.geo(seg), bb = g && g.bbox;
        if (!bb || bb[0] > x + R || bb[2] < x - R || bb[1] > y + R || bb[3] < y - R) continue;
        for (const p of F.polesOn(seg)) {
          if (Math.hypot(p.x - x, p.y - y) > R) continue;
          const z = H.meshGroundAt(p.x, p.y);
          if (p.post) { lamp(m, p, z); count('lamp-' + p.post); }
          else if (p.wires) { pole(m, p, z); count('pole'); }
        }
      }
    }
    st.tris = m.count;
    return geometry(THREE, m);
  };
  CC.stats = null; // what the last build drew: {tris, lace, rail, column, shutter, pilaster, 'lamp-gas', pole, ...}
  CC._test = { lace, rail, column, shutter, pilaster, deco, lamp, pole, Mesh };
})();
