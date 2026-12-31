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
//     courses up the cone and a finial (collar, ball, spike) at the apex;
//   - Okinawa: roof water tanks' ribs, valves and plates; shisa faces and mane curls; breeze blocks'
//     own pattern in every cell; an amahaji's post stones and brackets; the arched gate's coursing
//     and mortar; the Ferris wheel's gondolas and bulbs; the monorail's piers and stations.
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
    if (p.post === 'crook') {
      // the bishop's crook close up: the base's mouldings, flutes up the post, a collar where the
      // crook springs, a scroll in the crook's curl and the lantern's ribs and finial
      const g = lin(0x2c3a32), H = 4.6, R0 = 0.42, n = [p.nx, p.ny, 0], t = [-p.ny, p.nx, 0];
      lathe(m, p.x, p.y, [[z + 0.55, 0.18], [z + 0.6, 0.15], [z + 0.72, 0.11], [z + 0.76, 0.12], [z + 0.8, 0.095]], 10, g);
      flutes(m, p.x, p.y, z + 0.85, z + H - 0.3, 0.075, 8, g);
      cyl(m, p.x, p.y, z + H - 0.28, z + H - 0.2, 0.1, 10, g);
      const cx = p.x + p.nx * R0, cy = p.y + p.ny * R0, sc = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.95 - (i / 10) * Math.PI * 1.6, r = 0.2 - i * 0.012; sc.push([cx + p.nx * Math.cos(a) * r, cy + p.ny * Math.cos(a) * r, z + H + Math.sin(a) * r]); }
      for (let i = 0; i + 1 < sc.length; i++) bar(m, sc[i], sc[i + 1], t, 0.012, 0.012, g); // the scroll in the curl
      const a1 = Math.PI - Math.PI * 1.15, hx = cx + p.nx * Math.cos(a1) * R0, hy = cy + p.ny * Math.cos(a1) * R0, hz = z + H + Math.sin(a1) * R0;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), prof = [[-0.74, 0.045], [-0.62, 0.135], [-0.42, 0.155], [-0.32, 0.105]];
        for (let j = 0; j + 1 < prof.length; j++) bar(m, [hx + c * prof[j][1], hy + s * prof[j][1], hz + prof[j][0]], [hx + c * prof[j + 1][1], hy + s * prof[j + 1][1], hz + prof[j + 1][0]], [c, s, 0], 0.007, 0.007, g); // the lantern's ribs
      }
      ball(m, hx, hy, hz - 0.78, 0.03, g); // the drop finial
      void n;
      return;
    }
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


  // ---- Japan (TOKYO_PACKS_PLAN.md phase 7) ----------------------------------------------------------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const UP = [0, 0, 1];
  // a kawara roof (view3d.js records each face as built, eave A-D, high edge B-C): the rolled tile
  // lines up every slope a tile's width apart (265 mm) and the courses' steps across them, a round
  // eave tile at each line's foot, the ridge's stack of flat tiles with a ridge-end tile (onigawara)
  // standing at each end, and a hip ridge down every hip. Ryukyu tile: red with white mortar lines.
  function kawara(m, o) {
    const k = o.col, rib = o.ryukyu ? lin(0xe6e1d6) : shade(k, 1.18), step = shade(k, 0.86), ridgeK = o.ryukyu ? lin(0xe6e1d6) : shade(k, 0.78), oni = shade(k, 0.6);
    const zs = o.faces.flatMap((f) => f.map((q) => q[2])), zMin = Math.min(...zs), zMax = Math.max(...zs);
    const done = new Set(), once = (p, q) => {
      const key = [Math.round((p[0] + q[0]) * 5), Math.round((p[1] + q[1]) * 5), Math.round((p[2] + q[2]) * 5)].join(':');
      if (done.has(key)) return false;
      done.add(key);
      return true;
    };
    // (the far roof's sheet paints the same lines and courses, view3d paint.kawara / 'ryukyu-tile': 21 or
    // 24 lines to its 6.4 m tile, 12 or 14 courses to its 3.2 m row, from the face's eave corner A)
    const pitch = o.ryukyu ? 6.4 / 21 : 6.4 / 24, course = o.ryukyu ? 3.2 / 12 : 3.2 / 14, sc = o.scale || 1; // (sc: a temple's big ridges)
    for (const [A, B, C, D] of o.faces) {
      const e = sub(D, A), W = Math.hypot(e[0], e[1], e[2]);
      if (W < 0.4) continue;
      const eu = e.map((v) => v / W);
      let nf = unit(cross(e, sub(B, A)));
      if (nf[2] < 0) nf = neg(nf);
      let sv = unit(cross(nf, eu));
      if (dot(sv, sub(B, A)) < 0) sv = neg(sv);
      const h = dot(sub(B, A), sv), bu = dot(sub(B, A), eu), cu = dot(sub(C, A), eu);
      if (h < 0.3 || nf[2] < 0.2) continue;
      const at = (u, v, lift) => add(add(add(A, eu, u), sv, v), nf, lift);
      const lo = (v) => (bu > 0.05 ? (bu * v) / h : 0), hi = (v) => (cu < W - 0.05 ? W - ((W - cu) * v) / h : W);
      const eave = Math.abs(A[2] - zMin) < 0.06 && Math.abs(D[2] - zMin) < 0.06;
      // the tile lines, each up to the ridge or to where a hip cuts it off
      for (let u = pitch / 2; u < W - pitch * 0.3; u += pitch) {
        let vmax = h;
        if (bu > 0.05 && u < bu) vmax = Math.min(vmax, (h * u) / bu);
        if (cu < W - 0.05 && u > cu) vmax = Math.min(vmax, (h * (W - u)) / (W - cu));
        if (vmax < 0.15) continue;
        bar(m, at(u, 0, 0.035), at(u, vmax, 0.035), nf, o.ryukyu ? 0.035 : 0.05, 0.035, rib);
        if (eave) obox(m, at(u, -0.01, 0.035), eu, 0.075, nf, 0.06, sv, 0.025, oni); // its round eave tile's face
      }
      // the courses: a small step across the slope at each row of tiles
      for (let v = course; v < h - 0.1; v += course) {
        const u0 = lo(v), u1 = hi(v);
        if (u1 - u0 > 0.2) bar(m, at(u0, v, 0.008), at(u1, v, 0.008), nf, 0.01, 0.012, step);
      }
      // the ridge along the top edge
      const L = Math.hypot(C[0] - B[0], C[1] - B[1]);
      if (L > 0.3 && Math.abs(B[2] - zMax) < 0.06 && Math.abs(C[2] - zMax) < 0.06 && once(B, C)) {
        const ax = unit([C[0] - B[0], C[1] - B[1], 0]), ac = [-ax[1], ax[0], 0], mid = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2, zMax];
        obox(m, add(mid, UP, 0.12 * sc), ax, L / 2 + 0.12 * sc, ac, 0.17 * sc, UP, 0.14 * sc, ridgeK); // the stacked flat tiles
        obox(m, add(mid, UP, 0.3 * sc), ax, L / 2 + 0.1 * sc, ac, 0.1 * sc, UP, 0.05 * sc, shade(ridgeK, 1.1)); // the round cap tiles
        for (const s of [-1, 1]) {
          const end = add(mid, ax, s * (L / 2 + 0.16 * sc));
          if (!o.ryukyu) obox(m, add(end, UP, 0.26 * sc), ax, 0.06 * sc, ac, 0.24 * sc, UP, 0.3 * sc, oni); // the ridge-end tile
          obox(m, add(end, UP, 0.12 * sc), ax, 0.04 * sc, ac, 0.19 * sc, UP, 0.16 * sc, oni);
        }
      }
      // a hip ridge down each side edge that leans in (a hip, not a gable's rake)
      for (const [p, q, lean] of [[A, B, bu], [D, C, W - cu]]) {
        if (lean < 0.3 || !once(p, q)) continue;
        bar(m, add(p, nf, 0.1 * sc), add(q, nf, 0.1 * sc), nf, 0.12 * sc, 0.1 * sc, ridgeK);
        if (!o.ryukyu && eave) obox(m, add(add(p, nf, 0.2 * sc), UP, 0.08 * sc), unit(sub(q, p)), 0.05 * sc, unit(cross(unit(sub(q, p)), UP)), 0.15 * sc, UP, 0.18 * sc, oni);
      }
    }
  }
  // a thatched roof (view3d.js pitchedRoof, roofMaterial 'kayabuki'; its faces as built, eave, high,
  // high, eave): along the ridge a thick bundle of thatch with timber cross-pieces saddled over it
  // every metre or so (umanori) and a board at each end; dark moss in patches on the slopes facing
  // away from the sun (north, +y). (The combed straw is the far sheet's paint: ribs read as planks.)
  // tin over thatch (view3d.js, a type's tinThatch on a metal roof; its faces as built: eave, high,
  // high, eave): the sheet corrugated every 25 cm down each slope, rust bleeding up from the eaves in
  // patches, a rounded cap along the ridge and down every hip and rake
  function tin(m, o) {
    const k = o.col, rib = shade(k, 1.12), capK = shade(k, 0.78), rust = lin(0x5a3a26);
    const zs = o.faces.flatMap((f) => f.map((q) => q[2])), zMax = Math.max(...zs), zMin = Math.min(...zs);
    const done = new Set(), cap = (P, Q) => {
      const key = [P, Q].map((q) => Math.round(q[0] * 5) + ':' + Math.round(q[1] * 5) + ':' + Math.round(q[2] * 5)).sort().join('|');
      if (done.has(key) || Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]) < 0.3) return;
      done.add(key);
      bar(m, add(P, UP, 0.05), add(Q, UP, 0.05), UP, 0.16, 0.07, capK);
    };
    let fi = 0;
    for (const [A, B, C, D] of o.faces) {
      fi++;
      const e = sub(D, A), W = Math.hypot(e[0], e[1], e[2]);
      if (W < 0.6) continue;
      const eu = e.map((v) => v / W);
      let nf = unit(cross(e, sub(B, A)));
      if (nf[2] < 0) nf = neg(nf);
      let sv = unit(cross(nf, eu));
      if (dot(sv, sub(B, A)) < 0) sv = neg(sv);
      const h = dot(sub(B, A), sv), bu = dot(sub(B, A), eu), cu = dot(sub(C, A), eu);
      if (h < 0.4 || nf[2] < 0.2) continue;
      const at = (u, v, lift) => add(add(add(A, eu, u), sv, v), nf, lift);
      // the corrugations: a rib up the slope every 25 cm, as far as the face goes at that point
      const top = (u) => (u < bu ? (bu > 0.01 ? (h * u) / bu : h) : u > cu ? (W - cu > 0.01 ? (h * (W - u)) / (W - cu) : h) : h);
      for (let u = 0.12; u < W - 0.05; u += 0.25) {
        const vt = top(u) - 0.06;
        if (vt > 0.15) bar(m, at(u, 0.02, 0.012), at(u, vt, 0.012), nf, 0.04, 0.012, rib);
      }
      // rust up from the eave, in patches
      // (each patch kept inside the face: a hip face narrows toward its top)
      if (A[2] < zMin + 0.3) for (let u = 0; u < W - 0.3;) { // (at the true eaves only, not along an upper slope's foot)
        const len = 0.4 + hash(u, fi, o.seed || 0) * 1.4, rv = 0.1 + hash(fi, u, (o.seed || 0) + 3) * 0.3, vt = rv + 0.02;
        const uL = Math.max(u, h > 0 ? (Math.max(0, bu) * vt) / h + 0.05 : 0), uR = Math.min(u + len, W - (h > 0 ? (Math.max(0, W - cu) * vt) / h : 0) - 0.05);
        if (uR - uL > 0.2 && hash(u + 1, fi, (o.seed || 0) + 9) < 0.45) obox(m, at((uL + uR) / 2, rv / 2 + 0.02, 0.02), eu, (uR - uL) / 2, sv, rv / 2, nf, 0.004, shade(rust, 0.7 + hash(u, fi, 5) * 0.35));
        u += len + 0.5;
      }
      // the caps: the ridge, the hips and rakes (every edge of the face but its eave)
      cap(B, C);
      if (A[2] < zMax - 0.1 || B[2] > zMin + 0.1) cap(A, B);
      cap(D, C);
    }
  }
  function kaya(m, o) {
    const k = o.col, ridgeK = shade(k, 0.72), wood = lin(0x4a3a2a), moss = lin(0x4a5a2e);
    const zs = o.faces.flatMap((f) => f.map((q) => q[2])), zMax = Math.max(...zs);
    const done = new Set();
    let mi = 0;
    for (const [A, B, C, D] of o.faces) {
      const e = sub(D, A), W = Math.hypot(e[0], e[1], e[2]);
      if (W < 0.6) continue;
      const eu = e.map((v) => v / W);
      let nf = unit(cross(e, sub(B, A)));
      if (nf[2] < 0) nf = neg(nf);
      let sv = unit(cross(nf, eu));
      if (dot(sv, sub(B, A)) < 0) sv = neg(sv);
      const h = dot(sub(B, A), sv), bu = dot(sub(B, A), eu), cu = dot(sub(C, A), eu);
      if (h < 0.5 || nf[2] < 0.2) continue;
      const at = (u, v, lift) => add(add(add(A, eu, u), sv, v), nf, lift);
      // moss on a slope facing north
      if (nf[1] > 0.25) for (let j = 0; j < 5; j++) {
        const u = 0.6 + hash(o.x + j, o.y, (o.seed || 0) + mi) * Math.max(0.1, W - 1.2), v = 0.4 + hash(o.y + j, o.x, (o.seed || 0) + mi + 7) * h * 0.6;
        // (a patch is a few small clumps round its middle, not one square)
        for (let q = 0; q < 4; q++) {
          const r1 = 0.18 + hash(j, mi + q, 3) * 0.3, du = (hash(q, j, mi) - 0.5) * 0.9, dv = (hash(j, q, mi + 5) - 0.5) * 0.6;
          obox(m, at(u + du, v + dv, 0.04 + q * 0.004), eu, r1, sv, r1 * (0.5 + hash(q, mi, 11) * 0.4), nf, 0.02, shade(moss, 0.85 + hash(j + q, mi, 9) * 0.3));
        }
        mi++;
      }
      // the ridge along the top edge
      const L = Math.hypot(C[0] - B[0], C[1] - B[1]);
      const key = [Math.round((B[0] + C[0]) * 5), Math.round((B[1] + C[1]) * 5)].join(':');
      if (L > 0.5 && Math.abs(B[2] - zMax) < 0.08 && Math.abs(C[2] - zMax) < 0.08 && !done.has(key)) {
        done.add(key);
        const ax = unit([C[0] - B[0], C[1] - B[1], 0]), ac = [-ax[1], ax[0], 0], mid = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2, zMax], tan = Math.hypot(nf[0], nf[1]) / nf[2];
        obox(m, add(mid, UP, 0.18), ax, L / 2 + 0.2, ac, 0.42, UP, 0.24, ridgeK); // the bundle
        obox(m, add(mid, UP, 0.44), ax, L / 2 + 0.18, ac, 0.2, UP, 0.06, shade(ridgeK, 0.85)); // its bound top
        const n = Math.max(2, Math.round(L / 1.1));
        for (let i = 0; i <= n; i++) {
          const c = add(mid, ax, -L / 2 + (L * i) / n);
          // a cross-piece: two timbers crossed in an X over the bundle, their ends standing up past it
          // (its low end let into the thatch at this slope: tan of the face's pitch)
          for (const s of [-1, 1]) bar(m, add(add(c, ac, -0.55 * s), UP, -0.55 * tan + 0.04), add(add(c, ac, 0.3 * s), UP, 0.8), [ax[0], ax[1], 0], 0.09, 0.09, wood);
        }
        for (const s of [-1, 1]) obox(m, add(add(mid, ax, s * (L / 2 + 0.22)), UP, 0.25), ax, 0.04, ac, 0.46, UP, 0.3, wood); // the end board
      }
    }
  }
  // a koshi lattice over a ground-floor window (view3d.js koshiFront; o at the window's middle, t along
  // the wall, n out of it): upright bars 3.5 cm square every 7 cm standing 5 cm proud, a head and a
  // sill rail, a tie across a third of the way up, in dark stained wood (or the trim if it is dark)
  function koshi(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], tc = o.col || lin(0x3a2e24);
    const k = tc[0] + tc[1] + tc[2] < 0.25 ? tc : lin(0x4a3a2a), k2 = shade(k, 0.8);
    const at = (u, d, z) => [o.x + t[0] * u + n[0] * d, o.y + t[1] * u + n[1] * d, z];
    const hw = o.w / 2 + 0.04, hh = o.h / 2 + 0.04, nb = Math.max(4, Math.round(o.w / 0.07));
    for (let i = 0; i <= nb; i++) obox(m, at(-o.w / 2 + (o.w * i) / nb, 0.06, o.z), t, 0.0175, UP, hh, n, 0.02, i % 2 ? k : k2);
    for (const z of [o.z - hh, o.z + hh]) obox(m, at(0, 0.07, z), t, hw, UP, 0.035, n, 0.035, k2); // the rails
    obox(m, at(0, 0.085, o.z - hh + o.h / 3), t, hw - 0.02, UP, 0.02, n, 0.012, k2); // the tie
    for (const s of [-1, 1]) obox(m, at(s * hw, 0.05, o.z), t, 0.035, UP, hh + 0.035, n, 0.05, k2); // the stiles
  }
  // a torii's fittings (view3d.js toriiGeo; its frame c, u, sizes as built): the wedges through the
  // nuki outside each pillar, black rings where the pillars meet the shimaki, the framed tablet
  // between nuki and shimaki, copper caps on the kasagi's swept-up ends
  function torii(m, o) {
    const u = [o.u[0], o.u[1], 0], v = [-o.u[1], o.u[0], 0], k = o.col, blk = lin(0x1e1e1e), gold = lin(0xc8a040), cu = lin(0x5a8a78);
    const P = (a, b, z) => [o.c[0] + u[0] * a + v[0] * b, o.c[1] + u[1] * a + v[1] * b, z];
    for (const s of [-1, 1]) {
      obox(m, P(s * (o.span + o.rad * 1.5), 0, o.nz), u, o.rad * 0.18, UP, o.H * 0.03, v, o.rad * 0.7, shade(k, 0.75)); // a wedge
      const p = P(s * o.span, 0, 0);
      cyl(m, p[0], p[1], o.z0 + o.H * 0.835, o.z0 + o.H * 0.85, o.rad * 1.05, 14, blk); // the pillar's top ring
      obox(m, P(s * o.L, 0, o.zk + o.sweep + o.th * 0.2), u, 0.05, UP, o.th * 0.75, v, o.rad * 2.1, cu); // the kasagi's end cap
    }
    const zt0 = o.nz + o.H * 0.035, zt1 = o.z0 + o.H * 0.865 - o.H * 0.03, zc = (zt0 + zt1) / 2, hh = (zt1 - zt0) * 0.42, hw = Math.max(o.rad * 1.4, hh * 0.62);
    obox(m, P(0, 0, zc), u, hw, UP, hh, v, o.rad * 0.5, blk); // the tablet
    for (const s of [-1, 1]) {
      const fn = [v[0] * s, v[1] * s, 0], f0 = (a, z) => add(P(a, 0, z), fn, o.rad * 0.52);
      for (const z of [zc - hh, zc + hh]) bar(m, f0(-hw, z), f0(hw, z), fn, 0.03 * o.rad * 4, 0.012, gold);
      for (const a of [-hw, hw]) bar(m, f0(a, zc - hh), f0(a, zc + hh), fn, 0.03 * o.rad * 4, 0.012, gold);
    }
  }
  // a vending machine (view3d.js vendingMachines; o at its front face, t along, n out): the sample
  // cans in three rows over the selection buttons, the coin slot, note slot and return lever, the
  // drop's flap and handle, a kick plate, a light band across the top
  function vending(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], z = o.z;
    const at = (u, d, zz) => [o.x + t[0] * u + n[0] * d, o.y + t[1] * u + n[1] * d, z + zz];
    const CAN = [0xc83a32, 0x2f5fa8, 0xe3a91c, 0xf0eee8, 0x3a8a4a, 0x2a2c30, 0xe8742a, 0x8a5ad8].map(lin), btn = lin(0x2a8ad8), lit = lin(0xf4f2ea);
    for (let row = 0; row < 3; row++) {
      const zr = 1.07 + row * 0.24;
      for (let j = 0; j < 8; j++) {
        const u = -0.4 + j * 0.0985, c = at(u, 0.045, zr + 0.06), kk = CAN[Math.floor(hash(o.x + j, o.y + row, o.i || 0) * CAN.length)];
        obox(m, c, n, 0.018, t, 0.026, UP, 0.055, kk); // a sample can behind the glass
        obox(m, at(u, 0.04, zr - 0.035), t, 0.018, UP, 0.012, n, 0.008, j % 3 ? btn : lit); // its button
      }
    }
    obox(m, at(0.3, 0.03, 0.95), t, 0.07, UP, 0.14, n, 0.012, lin(0xa8acb0)); // the coin and note panel
    obox(m, at(0.3, 0.045, 1.02), t, 0.035, UP, 0.006, n, 0.006, lin(0x101112)); // the coin slot
    obox(m, at(0.3, 0.045, 0.92), t, 0.05, UP, 0.004, n, 0.006, lin(0x101112)); // the note slot
    obox(m, at(0.3, 0.05, 0.84), t, 0.02, UP, 0.02, n, 0.01, lin(0xc8ccd0)); // the return lever
    obox(m, at(-0.05, 0.02, 0.36), t, 0.34, UP, 0.012, n, 0.015, lin(0x8a8e92)); // the drop's handle bar
    obox(m, at(0, 0.008, 0.07), t, 0.49, UP, 0.07, n, 0.01, lin(0x2a2c30)); // kick plate
    obox(m, at(0, 0.008, 1.76), t, 0.47, UP, 0.045, n, 0.01, lit); // light band
    for (const s of [-1, 1]) obox(m, at(s * 0.47, 0.01, 1.38), t, 0.012, UP, 0.44, n, 0.01, shade(o.col, 0.8)); // the display door's frame
  }
  // a tall standing sign (view3d.js 'tate-kanban'; board from a, near the wall, out to b, z0..z1,
  // its faces along t): a steel angle frame round both faces, a divider between tenants' panels,
  // three gooseneck lamps over each face, the stays back to the wall
  function kanban(m, o) {
    const t = [o.t[0], o.t[1], 0], steel = lin(0x34373b), lamp = lin(0xd8dbde);
    const ax = unit([o.b[0] - o.a[0], o.b[1] - o.a[1], 0]), W = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]);
    for (const s of [-1, 1]) {
      const P = (f, z) => [o.a[0] + ax[0] * W * f + t[0] * s * 0.095, o.a[1] + ax[1] * W * f + t[1] * s * 0.095, z];
      const fn = [t[0] * s, t[1] * s, 0];
      for (const z of [o.z0, o.z1]) bar(m, P(0, z), P(1, z), fn, 0.025, 0.012, steel);
      for (const f of [0, 1]) bar(m, P(f, o.z0), P(f, o.z1), fn, 0.025, 0.012, steel);
      for (let j = 1; j < o.panels; j++) { const z = o.z0 + ((o.z1 - o.z0) * j) / o.panels; bar(m, P(0, z), P(1, z), fn, 0.012, 0.01, steel); }
      for (const f of [0.2, 0.5, 0.8]) {
        const b0 = P(f, o.z1 + 0.1), b1 = add(b0, UP, 0.25), b2 = add(b1, fn, 0.38);
        bar(m, b0, b1, ax, 0.012, 0.012, steel);
        bar(m, b1, b2, ax, 0.012, 0.012, steel);
        obox(m, add(b2, UP, -0.05), fn, 0.06, ax, 0.09, UP, 0.04, lamp); // its lamp's shade
      }
    }
    const w = [o.wall[0], o.wall[1]];
    for (const z of [o.z0 + 0.3, o.z1 - 0.3]) bar(m, [w[0], w[1], z + 0.9], [o.b[0], o.b[1], z], t, 0.015, 0.015, steel); // a stay
    // each panel's name down it, letter under letter, on both faces
    const ph = (o.z1 - o.z0) / o.panels, gs = Math.min(W - 0.2, 0.62);
    for (let j = 0; j < o.panels; j++) {
      const ink = inkFor(o.faces && o.faces[j]);
      const word = o.names && o.names[j];
      if (word) {
        const L = [...word], g = Math.min(gs, (ph - 0.3) / (L.length * 1.14));
        L.forEach((ch, i) => { const zc = o.z0 + ph * (j + 0.5) + (((L.length - 1) / 2 - i) * g * 1.14); for (const s of [-1, 1]) { const fn = [t[0] * s, t[1] * s, 0], q = rightOf(ax, fn); kanaAt(m, [o.a[0] + ax[0] * W * 0.5 + t[0] * s * 0.125, o.a[1] + ax[1] * W * 0.5 + t[1] * s * 0.125, zc], ax.map((v) => v * q), UP, fn, g, ink, ch === 'ー' ? '|' : ch); } });
        continue;
      }
      const nG = Math.max(1, Math.min(4, Math.floor((ph - 0.25) / (gs * 1.15))));
      for (let i = 0; i < nG; i++) {
        const zc = o.z0 + ph * (j + 0.5) + (((nG - 1) / 2 - i) * gs * 1.15);
        for (const s of [-1, 1]) {
          const fn = [t[0] * s, t[1] * s, 0], c = [o.a[0] + ax[0] * W * 0.5 + t[0] * s * 0.125, o.a[1] + ax[1] * W * 0.5 + t[1] * s * 0.125, zc];
          glyph(m, c, s > 0 ? ax : ax.map((v) => -v), UP, fn, gs, ink, j * 7 + i + o.x);
        }
      }
    }
  }
  // Lettering on a sign: a glyph as a few brush strokes (a kanji's look, not a real word), centred
  // at c in the plane of ax (across) and up, standing d off it along nrm; s its size; seed its shape.
  // The letter's colour reads against the face: dark red on a pale face, else near white.
  // (1 when t runs left to right as the face n is read, else -1)
  const rightOf = (t, n) => (t[0] * -n[1] + t[1] * n[0] > 0 ? 1 : -1);
  const inkFor = (face) => (face && face[0] * 0.3 + face[1] * 0.59 + face[2] * 0.11 > 0.45 ? lin(0xa0221c) : lin(0xf6f4ee));
  function glyph(m, c, ax, up, nrm, s, k, seed) {
    const h = (q) => { const v = Math.sin(seed * 12.9898 + q * 78.233) * 43758.5453; return v - Math.floor(v); };
    const th = s * 0.055, P = (a, v) => add(add(c, ax, a * s), up, v * s);
    const st = (a0, v0, a1, v1) => { const a = P(a0, v0), b = P(a1, v1); bar(m, a, b, nrm, th, 0.004, k); };
    st(-0.42, 0.32 - h(1) * 0.12, 0.42, 0.32 - h(1) * 0.12); // a stroke across near the top
    st(-0.05 + h(2) * 0.1, 0.45, -0.05 + h(2) * 0.1, -0.45); // one down the middle
    if (h(3) > 0.35) st(-0.35, -0.05, 0.35, -0.05); // another across
    if (h(4) > 0.5) st(-0.05, 0.05, -0.42, -0.42); else st(-0.4, 0.2, -0.4, -0.3); // a sweep left, or a side stroke
    if (h(5) > 0.45) st(0.05, 0.0, 0.42, -0.42); else st(0.38, 0.2, 0.38, -0.3);
    if (h(6) > 0.6) st(-0.3, -0.42, 0.3, -0.42); // a foot
  }
  // a real letter there, s high (js/meshkit.js kana), its middle at c, each stroke a flat strip
  function kanaAt(m, c, ax, up, nrm, s, k, ch) {
    const g = MB.meshkit.kana(ch); if (!g) return;
    const P = ([a, v]) => add(add(c, ax, (a - g.w / 2) * s), up, (v - 0.5) * s);
    for (const [st, th] of [[g.st, 0.055], [g.ring || [], 0.026]]) for (const q of st) for (let i = 0; i + 1 < q.length; i++) bar(m, P(q[i]), P(q[i + 1]), nrm, th * s, 0.004, k);
  }
  // a sign box on a floor (view3d.js 'floor-signs'): a lip round its face and two lamps over it
  function floorsign(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], steel = lin(0x3a3d42), hw = o.w / 2;
    const at = (u, d, zz) => [o.x + t[0] * u + n[0] * d, o.y + t[1] * u + n[1] * d, o.z + zz];
    for (const zz of [-0.36, 0.36]) bar(m, at(-hw, 0, zz), at(hw, 0, zz), n, 0.018, 0.02, steel);
    for (const u of [-hw, hw]) bar(m, at(u, 0, -0.36), at(u, 0, 0.36), n, 0.018, 0.02, steel);
    for (const u of [-hw * 0.5, hw * 0.5]) {
      bar(m, at(u, -0.02, 0.4), at(u, 0.3, 0.55), t, 0.01, 0.01, steel);
      obox(m, at(u, 0.32, 0.52), n, 0.05, t, 0.07, UP, 0.03, lin(0xd8dbde));
    }
    // the name across its face
    const ink = inkFor(o.face);
    if (o.name) { const L = [...o.name], g = Math.min(0.42, (o.w - 0.22) / (L.length * 1.04)); L.forEach((ch, i) => kanaAt(m, at((i - (L.length - 1) / 2) * g * 1.04 * rightOf(t, n), 0.045, 0), [t[0] * rightOf(t, n), t[1] * rightOf(t, n), 0], UP, n, g, ink, ch)); return; }
    const gs = 0.42, nG = Math.max(1, Math.min(6, Math.floor((o.w - 0.3) / (gs * 1.2))));
    for (let i = 0; i < nG; i++) glyph(m, at((i - (nG - 1) / 2) * gs * 1.2, 0.045, 0), t, UP, n, gs, ink, o.x * 3 + i);
  }
  // a rigid-frame viaduct's column (view3d.js jpViaduct; o at its middle, n out from the deck's
  // centre line, w its half width): a chamfer down each corner, a white number plate facing out,
  // and on the downpipe side its clamps every 1.5 m and a shoe turning out at the foot
  function viaCol(m, o) {
    const n = [o.n[0], o.n[1], 0], t = [-o.n[1], o.n[0], 0], k = lin(0xb5b1a8), w = o.w;
    const at = (a, b, z) => [o.x + n[0] * a + t[0] * b, o.y + n[1] * a + t[1] * b, z];
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c0 = at(a * w, b * w, o.g + 0.3), c1 = at(a * w, b * w, o.top), d = unit([n[0] * a + t[0] * b, n[1] * a + t[1] * b, 0]);
      bar(m, c0, c1, d, 0.035, 0.012, shade(k, 1.08)); // a chamfer
    }
    obox(m, at(w + 0.006, -0.2, o.g + 2.6), n, 0.006, t, 0.16, UP, 0.11, lin(0xf0efe8)); // the number plate
    obox(m, at(w + 0.012, -0.2, o.g + 2.6), n, 0.004, t, 0.1, UP, 0.025, lin(0x2a3a6a)); // its number
    if (!o.pipe) return;
    const px = w + 0.07; // the downpipe stands off the column's outer face
    for (let z = o.g + 1.2; z < o.top - 0.4; z += 1.5) obox(m, at(px - 0.02, 0, z), n, 0.1, t, 0.09, UP, 0.025, lin(0x6a6e72)); // a clamp
    obox(m, at(px + 0.12, 0, o.g + 0.42), n, 0.2, t, 0.075, UP, 0.075, lin(0x8a8e92)); // the shoe at its foot, turned out
  }
  // a logistics hub's truck ramp (view3d.js truckRamp: a helix round a core, a turn a floor): a
  // dashed white line down the middle of the deck, a yellow line along the outer edge, a kerb at
  // the core, a steel handrail on posts on the parapet, a lamp on the core wall each quarter turn
  function truckRamp(m, o) {
    const n = 28, N = o.turns * n, rm = (o.r0 + o.R) / 2, white = lin(0xeeeee8), yel = lin(0xe3b81c), steel = lin(0x8e9297), kerb = lin(0xb8b5ae);
    const P = (a, rr, z) => [o.x + rr * Math.cos(a), o.y - rr * Math.sin(a), z];
    const zAt = (i) => o.z0 + 0.3 + ((o.H - 0.3) * i) / N;
    for (let i = 0; i < N; i++) {
      const s0 = o.start || 0, open = o.start != null && (i % n < 2 || i % n > n - 3), a0 = s0 + (i / n) * 2 * Math.PI, a1 = s0 + ((i + 1) / n) * 2 * Math.PI, za = zAt(i), zb = zAt(i + 1);
      if (i % 2 === 0) bar(m, P(a0, rm, za + 0.012), P((a0 + a1) / 2, rm, (za + zb) / 2 + 0.012), UP, 0.06, 0.006, white); // the centre dash
      bar(m, P(a0, o.R - 0.5, za + 0.012), P(a1, o.R - 0.5, zb + 0.012), UP, 0.05, 0.006, yel); // the edge line
      bar(m, P(a0, o.r0 + 0.18, za + 0.08), P(a1, o.r0 + 0.18, zb + 0.08), UP, 0.18, 0.08, kerb); // the kerb at the core
      if (!open) bar(m, P(a0, o.R - 0.12, za + o.par + 0.42), P(a1, o.R - 0.12, zb + o.par + 0.42), UP, 0.025, 0.025, steel); // the handrail
      if (i % 2 === 0 && !open) bar(m, P(a0, o.R - 0.12, za + o.par), P(a0, o.R - 0.12, za + o.par + 0.42), [Math.cos(a0), -Math.sin(a0), 0], 0.02, 0.02, steel); // a post
      if (i % 7 === 0) {
        const c = P(a0, o.r0 + 0.06, za + 3.2), r = [Math.cos(a0), -Math.sin(a0), 0];
        obox(m, c, r, 0.06, [-r[1], r[0], 0], 0.25, UP, 0.06, lin(0xdcdcd6)); // a lamp on the core wall
      }
    }
  }
  // a station's concourse bridge (view3d.js concourse): glazing bars round its glass band and a
  // rail across them at waist height, yellow nosings on every step of its stairs, the handrails'
  // posts
  function concourse(m, o) {
    const fp = o.fp, steel = lin(0x6f7378), yel = lin(0xe3b81c), cx = o.x, cy = o.y;
    for (let i = 0; i < 4; i++) {
      const a = fp[i], b = fp[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.5) continue;
      const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, 0];
      let nn = [t[1], -t[0], 0];
      if (((a[0] + b[0]) / 2 - cx) * nn[0] + ((a[1] + b[1]) / 2 - cy) * nn[1] < 0) nn = neg(nn);
      const at = (u, z) => [a[0] + t[0] * u + nn[0] * 0.07, a[1] + t[1] * u + nn[1] * 0.07, z];
      const k = Math.max(1, Math.round(L / 1.5));
      for (let j = 0; j <= k; j++) bar(m, at((L * j) / k, o.zc), at((L * j) / k, o.zc + 2.6), nn, 0.03, 0.03, steel); // a glazing bar
      bar(m, at(0, o.zc + 1.05), at(L, o.zc + 1.05), nn, 0.025, 0.03, steel); // the rail across
    }
    for (const st of o.stairs) {
      const dx = st.top[0] - st.bottom[0], dy = st.top[1] - st.bottom[1], run = Math.hypot(dx, dy) || 1, ns = Math.max(8, Math.round(o.rise / 0.17)), w = st.width / 2;
      const px = -dy / run, py = dx / run;
      for (let k = 0; k < ns; k++) {
        const f = k / ns, x = st.bottom[0] + dx * f, y = st.bottom[1] + dy * f, z = o.z + (o.rise * (k + 1)) / ns + 0.004;
        bar(m, [x - px * (w - 0.05), y - py * (w - 0.05), z], [x + px * (w - 0.05), y + py * (w - 0.05), z], UP, 0.025, 0.004, yel); // a nosing
      }
      for (const sg of [1, -1]) for (let f = 0; f <= 1.001; f += 0.2) {
        const x = st.bottom[0] + dx * f + px * (w + 0.05) * sg, y = st.bottom[1] + dy * f + py * (w + 0.05) * sg, z = o.z + o.rise * f;
        bar(m, [x, y, z], [x, y, z + 1.0], [dx / run, dy / run, 0], 0.02, 0.02, steel); // a handrail post
      }
    }
  }
  // a Tokyo subway entrance (view3d.js stationEntrance 'tokyo'; o at the stair's middle, t along it,
  // n across): tile joints and a stone coping on the parapets, a handrail down each side of the
  // well, glazing bars and base plates on the canopy, a cap and collar on the cube sign
  function entranceTokyo(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], z = o.z, joint = lin(0x8a857c), cope = lin(0xd2cec4), steel = lin(0x8e9297), dark = lin(0x5a5e62);
    const P = (u, v, h) => [o.x + t[0] * u + n[0] * v, o.y + t[1] * u + n[1] * v, z + h];
    for (const v of [-1, 1]) {
      obox(m, P(0, v, 1.02), t, 2.56, n, 0.17, UP, 0.025, cope); // the coping
      for (const f of [-1, 1]) {
        const vv = v + f * 0.142, fn = [n[0] * f, n[1] * f, 0];
        for (let u = -2.4; u <= 2.41; u += 0.3) bar(m, P(u, vv, 0.02), P(u, vv, 0.99), fn, 0.006, 0.003, joint, true);
        for (const h of [0.33, 0.66]) bar(m, P(-2.5, vv, h), P(2.5, vv, h), fn, 0.006, 0.003, joint, true);
      }
      bar(m, P(-2.3, v * 0.8, 0.9), P(2.3, v * 0.8, 0.25), n, 0.025, 0.025, steel); // the handrail down the well
      for (const u of [-2.3, 0, 2.3]) bar(m, P(u, v * 0.86, 0.9 - ((u + 2.3) / 4.6) * 0.65), P(u, v * 0.8, 0.9 - ((u + 2.3) / 4.6) * 0.65), UP, 0.02, 0.02, steel); // its brackets
    }
    for (let u = -1.8; u <= 1.81; u += 0.9) bar(m, P(u, -1.3, 2.8), P(u, 1.3, 2.8), UP, 0.025, 0.012, steel); // a glazing bar
    bar(m, P(-2.75, 0, 2.8), P(2.75, 0, 2.8), UP, 0.025, 0.012, steel);
    for (const u of [-2.3, 2.3]) for (const v of [-1.02, 1.02]) obox(m, P(u, v, 0.012), t, 0.12, n, 0.12, UP, 0.012, dark); // a post's base plate
    const s = o.sign;
    obox(m, [s[0], s[1], z + 3.63], t, 0.38, n, 0.38, UP, 0.02, steel); // the cube's cap
    cyl(m, s[0], s[1], z + 2.8, z + 2.92, 0.09, 8, steel); // the collar under it
  }
  // a lattice tower's leg foot (view3d.js latticeTowerGeo; o on its footing's top, up along the
  // leg): a steel base plate with anchor bolts round it, four gusset plates bracing the leg
  function latticeFoot(m, o) {
    const e1 = [Math.cos(o.rot), Math.sin(o.rot), 0], e2 = [-e1[1], e1[0], 0], steel = lin(0x4a4d52), k = o.col;
    obox(m, [o.x, o.y, o.z + 0.03], e1, 1.0, e2, 1.0, UP, 0.03, steel); // the base plate
    for (const a of [-0.8, 0, 0.8]) for (const b of [-0.8, 0, 0.8]) {
      if (!a && !b) continue;
      const c = add(add([o.x, o.y, o.z], e1, a), e2, b);
      lathe(m, c[0], c[1], [[o.z + 0.06, 0.07], [o.z + 0.1, 0.07], [o.z + 0.1, 0.035], [o.z + 0.2, 0.035]], 6, steel); // an anchor bolt
    }
    const L = unit(o.up), foot = [o.x, o.y, o.z + 0.06];
    for (const e of [e1, e2, neg(e1), neg(e2)]) {
      const c = add(add(foot, L, 0.5), e, 0.55);
      obox(m, c, e, 0.3, L, 0.5, unit(cross(e, L)), 0.025, k); // a gusset
    }
  }
  // a red paper lantern (chochin) hung at a gadoshita izakaya's door: a round body with its rings
  // (the middle level's box inside it), black caps, a hook to the wall
  function chochin(m, o) {
    const red = lin(0xc8302a), blk = lin(0x1a1b1d), z = o.z;
    cyl(m, o.x, o.y, z - 0.31, z - 0.26, 0.26, 12, blk);
    lathe(m, o.x, o.y, [[z - 0.26, 0.255], [z - 0.13, 0.295], [z + 0.13, 0.295], [z + 0.26, 0.255]], 12, red);
    for (const zz of [-0.2, -0.1, 0, 0.1, 0.2]) cyl(m, o.x, o.y, z + zz - 0.006, z + zz + 0.006, zz === 0 ? 0.3 : Math.abs(zz) > 0.15 ? 0.272 : 0.293, 12, shade(red, 0.8));
    cyl(m, o.x, o.y, z + 0.26, z + 0.31, 0.26, 12, blk);
    bar(m, [o.x, o.y, z + 0.31], [o.x - o.n[0] * 0.15, o.y - o.n[1] * 0.15, z + 0.45], [-o.n[1], o.n[0], 0], 0.008, 0.008, blk);
  }
  // a Japanese concrete pole's fittings (view3d.js jpPole draws the shaft, arms, cans and lamp):
  // step bolts up the shaft from 2 m, porcelain insulators on the arms, the arms' braces, the
  // transformer cans' bushings, leads and cutouts, the telecom closure, the lamp arm's clamp
  // The whole pole is drawn here (its middle version folds away near the camera, view3d rebuildPoles):
  // the spun-concrete shaft tapering up, its yellow-and-black sleeve, the blue address plate with its
  // number, the steel angle arms, the low-voltage rack with its spools, the transformer cans (ribbed,
  // domed lids, banded to a bracket), the telecom closure's clamp, the lamp's arm and head.
  function jpPole(m, p, z) {
    const n = [p.nx, p.ny, 0], al = [-p.ny, p.nx, 0], steel = lin(0x7f8388), por = lin(0xe9e9e4);
    const at = (a, b, zz) => [p.x + n[0] * a + al[0] * b, p.y + n[1] * a + al[1] * b, z + zz];
    const con = lin(0xa3a39d), dark = lin(0x2a2b2d), yel = lin(0xe6c12e);
    lathe(m, p.x, p.y, [[z, 0.178], [z + 6.5, 0.152], [z + 12.5, 0.125], [z + 12.52, 0.11]], 16, con); // the shaft
    for (let k = 0; k < 4; k++) lathe(m, p.x, p.y, [[z + 0.25 + k * 0.45, 0.19], [z + 0.7 + k * 0.45, 0.188]], 16, k % 2 ? dark : yel); // the sleeve
    lathe(m, p.x, p.y, [[z + 0.24, 0.178], [z + 0.25, 0.19]], 16, dark);
    obox(m, at(0.188, 0, 2.6), n, 0.012, al, 0.09, UP, 0.2, lin(0x2f5f9a)); // the address plate
    for (let i = 0; i < 3; i++) obox(m, at(0.2, 0, 2.72 - i * 0.07), n, 0.002, al, 0.06 - i * 0.012, UP, 0.012, lin(0xf0f0ea)); // its lines
    for (const h of [12.1, 11.6]) {
      // an angle-section arm across the street's line, capped
      obox(m, at(0, 0, h + 0.045), n, 0.95, al, 0.05, UP, 0.005, steel);
      obox(m, at(0, -0.045, h), n, 0.95, al, 0.005, UP, 0.05, steel);
      lathe(m, p.x, p.y, [[z + h - 0.06, 0.15], [z + h + 0.06, 0.15]], 12, shade(steel, 0.9)); // its band on the shaft
    }
    // the low-voltage rack: a short arm with three spool insulators on it
    obox(m, at(0, 0, 9.45), n, 0.4, al, 0.035, UP, 0.035, steel);
    for (const o of [-0.3, 0, 0.3]) { const c = at(o, 0, 9.49); lathe(m, c[0], c[1], [[c[2], 0.03], [c[2] + 0.02, 0.05], [c[2] + 0.06, 0.035], [c[2] + 0.1, 0.05], [c[2] + 0.12, 0.03]], 8, por); }
    if (p.i % 4 === 1) {
      // the transformers: two ribbed cans with domed lids on a bracket behind the pole, banded to it
      const tk = lin(0x8e959a), tb = shade(tk, 0.9);
      obox(m, at(-0.25, 0, 10.3), n, 0.25, al, 0.6, UP, 0.05, steel);
      lathe(m, p.x, p.y, [[z + 10.22, 0.16], [z + 10.38, 0.16]], 12, steel);
      for (const o of [-0.45, 0.45]) {
        const c = at(-0.5, o, 0);
        lathe(m, c[0], c[1], [[z + 9.66, 0.001], [z + 9.68, 0.22], [z + 9.72, 0.26], [z + 10.86, 0.26], [z + 10.9, 0.27], [z + 10.94, 0.25], [z + 11.0, 0.16], [z + 11.02, 0.001]], 16, tk);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2, cx = Math.cos(a), sy = Math.sin(a);
          obox(m, [c[0] + cx * 0.275, c[1] + sy * 0.275, z + 10.25], [cx, sy, 0], 0.02, [-sy, cx, 0], 0.012, UP, 0.48, tb); // a cooling rib
        }
        for (const zz of [9.95, 10.65]) lathe(m, c[0], c[1], [[z + zz, 0.268], [z + zz + 0.04, 0.268]], 16, steel); // its bands
        obox(m, add(add(c, n, -0.27), UP, 10.3), al, 0.08, UP, 0.11, n, 0.004, [0.85, 0.85, 0.82]); // its rating plate
      }
    }
    // the telecom closure's clamp band
    lathe(m, p.x, p.y, [[z + 7.05, 0.158], [z + 7.25, 0.158]], 12, dark);
    obox(m, at(0, 0.2, 7.15), al, 0.06, n, 0.035, UP, 0.08, dark);
    if (p.lamp) {
      // the lamp's arm, rising a little to its head, and the head's housing round the light
      const reach = 1.4, ah = 6.6;
      bar(m, at(0.14, 0, ah - 0.1), at(reach - 0.2, 0, ah + 0.02), al, 0.045, 0.045, steel);
      bar(m, at(0.14, 0, ah - 0.4), at(0.7, 0, ah - 0.05), al, 0.025, 0.025, steel);
      obox(m, at(reach, 0, ah - 0.0), n, 0.24, al, 0.11, UP, 0.045, lin(0xd9dbde));
      obox(m, at(reach + 0.02, 0, ah + 0.05), n, 0.18, al, 0.08, UP, 0.02, shade(lin(0xd9dbde), 0.9));
    }
    for (let j = 0, zz = 2.0; zz < 11.2; zz += 0.45, j++) {
      const s = j % 2 ? 1 : -1, r = zz < 6.5 ? 0.17 : 0.135;
      bar(m, at(0, s * r, zz), at(0, s * (r + 0.2), zz), UP, 0.012, 0.012, steel); // a step bolt
    }
    for (const h of [12.1, 11.6]) {
      for (const o of [-0.72, 0, 0.72]) {
        const c = at(o, 0, h + 0.05);
        lathe(m, c[0], c[1], [[c[2], 0.03], [c[2] + 0.03, 0.07], [c[2] + 0.06, 0.04], [c[2] + 0.09, 0.07], [c[2] + 0.12, 0.04], [c[2] + 0.17, 0.035]], 8, por);
      }
      for (const s of [-1, 1]) bar(m, at(0, 0, h - 0.55), at(s * 0.6, 0, h - 0.04), al, 0.018, 0.015, steel); // a brace
    }
    if (p.i % 4 === 1) {
      for (const o of [-0.45, 0.45]) {
        const c = at(-0.5, o, 10.9);
        for (const q of [-0.1, 0.1]) {
          const b = [c[0] + al[0] * q, c[1] + al[1] * q, c[2]];
          lathe(m, b[0], b[1], [[b[2], 0.035], [b[2] + 0.04, 0.05], [b[2] + 0.08, 0.035], [b[2] + 0.12, 0.045], [b[2] + 0.17, 0.02]], 6, por); // a bushing
          bar(m, add(b, UP, 0.17), at(-0.25 + q, o * 0.3, 11.55), n, 0.008, 0.008, lin(0x1d1e20)); // its lead up to the arm
        }
      }
      for (const o of [-0.3, 0.3]) obox(m, at(o, 0, 11.35), UP, 0.14, n, 0.03, al, 0.03, lin(0xd8d6cf)); // a cutout switch
    }
    const tc = at(0.0, 0.32, 7.15);
    lathe(m, tc[0], tc[1], [[tc[2] - 0.3, 0.001], [tc[2] - 0.28, 0.09], [tc[2] + 0.28, 0.09], [tc[2] + 0.3, 0.001]], 8, lin(0x3a3c3e)); // the telecom closure
    cyl(m, p.x, p.y, z + 2.06, z + 2.12, 0.19, 8, lin(0x2a2b2d)); // the sleeve's top band
    if (p.lamp) {
      cyl(m, p.x, p.y, z + 6.5, z + 6.72, 0.165, 8, steel); // the lamp arm's clamp band
      const e = at(1.4, 0, 6.6);
      obox(m, add(e, UP, 0.06), n, 0.05, al, 0.04, UP, 0.03, lin(0x2a2b2d)); // its photocell
    }
  }
  // a level crossing's fittings (rail.js crossingLayout; view3d.js levelCrossings draws the posts,
  // boards, lamps, arms and signs): round hoods over the red lamps and rims round their lenses, the
  // bell's dome, the X's centre plate, each arm's pivot hub, counterweight and reflectors
  function crossing(m, L, ground) {
    if (L.style !== 'jp') return 0;
    const blk = lin(0x1b1c1e), red = lin(0xd42a1f), yel = lin(0xe5bd1c);
    for (const pt of L.posts) {
      const g = ground(pt.x, pt.y), f = [pt.face[0], pt.face[1], 0], hx = [-pt.face[1], pt.face[0], 0];
      const at = (u, o, zz) => [pt.x + hx[0] * u + f[0] * o, pt.y + hx[1] * u + f[1] * o, g + zz];
      for (const o of [0.1, -0.1]) {
        const s = Math.sign(o), fn = [f[0] * s, f[1] * s, 0];
        for (const u of [-0.3, 0.3]) {
          const c = at(u, o + s * 0.08, 2.55);
          curve(m, c, hx, fn, arc(0, 0, 0.09, 0, Math.PI, 6), 0.008, 0.05, blk); // the hood
          curve(m, at(u, o + s * 0.055, 2.55), hx, fn, arc(0, 0, 0.07, 0, Math.PI * 2, 10), 0.008, 0.006, shade(red, 0.55)); // the lens rim
        }
      }
      const b = at(0, 0, 3.8);
      lathe(m, b[0], b[1], [[b[2] - 0.08, 0.1], [b[2], 0.1], [b[2] + 0.08, 0.06], [b[2] + 0.1, 0.001]], 10, blk); // the bell's dome
      obox(m, at(0, 0.15, 3.15), f, 0.012, hx, 0.06, UP, 0.06, blk); // the X's centre plate
    }
    for (const a of L.arms) {
      const g = ground(a.x, a.y), d = [a.dir[0], a.dir[1], 0], s = [-a.dir[1], a.dir[0], 0];
      obox(m, [a.x, a.y, g + 1.1], s, 0.3, d, 0.09, UP, 0.09, shade(blk, 1.4)); // the pivot hub
      obox(m, [a.x - d[0] * 0.05 + s[0] * 0.3, a.y - d[1] * 0.05 + s[1] * 0.3, g + 0.95], s, 0.06, d, 0.22, UP, 0.12, blk); // the counterweight
      for (const fz of [0.3, 0.6, 0.9]) obox(m, [a.x + s[0] * 0.07, a.y + s[1] * 0.07, g + 1.1 + a.length * fz], s, 0.012, d, 0.04, UP, 0.04, red); // a reflector
      obox(m, [a.x, a.y, g + 1.1 + a.length + 0.03], d, 0.07, s, 0.07, UP, 0.03, yel); // the tip cap
    }
    return L.posts.length;
  }

  // ---- Okinawa (OKINAWA_PACKS_PLAN.md phase 7) --------------------------------------------------
  // a water tank (view3d waterTank; o.z the top of its stand): moulded ribs round the drum, a bolt
  // ring round the lid's cap, the float valve's inlet pipe over the shoulder and down, a vent
  // mushroom, and a maker's plate on the side
  function tank(m, o) {
    const k = o.col, r = o.rad, zt = o.z, h = o.h, grey = lin(0x8a8e92), plate = lin(0xf2f2ee);
    for (let f = 0.14; f < 0.92; f += 0.13) cyl(m, o.x, o.y, zt + h * f, zt + h * f + 0.022, r + 0.012, 16, shade(k, 1.07)); // a rib
    const zl = zt + h + r * 0.22, zc = zt + h + r * 0.32;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; obox(m, [o.x + Math.cos(a) * r * 0.29, o.y + Math.sin(a) * r * 0.29, zc - 0.03], [Math.cos(a), Math.sin(a), 0], 0.015, [-Math.sin(a), Math.cos(a), 0], 0.015, UP, 0.02, shade(k, 0.7)); } // the cap's bolts
    obox(m, [o.x, o.y, zc + 0.02], [1, 0, 0], r * 0.14, [0, 1, 0], 0.012, UP, 0.012, shade(k, 0.8)); // its handle
    const px = o.x + r * 0.62, py = o.y - r * 0.2;
    lathe(m, px, py, [[zl - 0.05, 0.035], [zl + 0.12, 0.035], [zl + 0.12, 0.05], [zl + 0.16, 0.05]], 6, grey); // the inlet's union on the lid
    bar(m, [px, py, zl + 0.14], [o.x + r + 0.12, py, zl + 0.14], UP, 0.025, 0.025, grey); // the pipe out over the shoulder
    bar(m, [o.x + r + 0.12, py, zl + 0.16], [o.x + r + 0.12, py, zt - 0.6], [1, 0, 0], 0.025, 0.025, grey); // and down
    obox(m, [o.x + r + 0.12, py, zt + h * 0.4], [1, 0, 0], 0.05, [0, 1, 0], 0.05, UP, 0.05, lin(0x2a5aa8)); // a valve's handwheel housing
    lathe(m, o.x - r * 0.5, o.y + r * 0.3, [[zl - 0.05, 0.03], [zl + 0.18, 0.03], [zl + 0.18, 0.08], [zl + 0.24, 0.05], [zl + 0.26, 0.001]], 6, shade(k, 0.9)); // the vent
    const n = [Math.cos(0.6), Math.sin(0.6), 0], t = [-n[1], n[0], 0], c = [o.x + n[0] * (r + 0.01), o.y + n[1] * (r + 0.01), zt + h * 0.55];
    obox(m, c, n, 0.006, t, r * 0.32, UP, h * 0.1, plate); // the maker's plate
    obox(m, add(c, n, 0.004), n, 0.004, t, r * 0.3, UP, h * 0.025, lin(0x2a5aa8)); // its band
  }
  // a shisa (view3d shisaGeo: o at its plinth, fd the way it faces, s its height): eyes, brows,
  // nose and teeth, curls round the mane, a curled flame of a tail, a ball under one forepaw
  function shisa(m, o) {
    const s = o.s, k = o.col, dk = shade(k, 0.72), white = lin(0xf2eee4), blk = lin(0x1e1c1a), F3 = [o.fd[0], o.fd[1], 0], S3 = [-o.fd[1], o.fd[0], 0], open = o.open !== false;
    const P = (a, b, z) => [o.x + (F3[0] * a + S3[0] * b) * s, o.y + (F3[1] * a + S3[1] * b) * s, o.z + z * s], D = (a, b, z) => { const l = Math.hypot(a, b, z) || 1; return [(F3[0] * a + S3[0] * b) / l, (F3[1] * a + S3[1] * b) / l, z / l]; };
    // (smooth shaded: a normal of its own at each corner)
    const tri = (p, q, r, kk) => { const [a, b, c] = [p[0], q[0], r[0]], u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]), n = p[1]; if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) [q, r] = [r, q]; for (const e of [p, q, r]) { m.pos.push(e[0][0], e[0][2], -e[0][1]); m.nrm.push(e[1][0], e[1][2], -e[1][1]); m.col.push(kk[0], kk[1], kk[2]); } };
    const egg = (a, b, z, ra, rb, rz, kk, n = 10, h = 6) => { const Q = (i, j) => { const t = (i / n) * Math.PI * 2, w = (j / h) * Math.PI - Math.PI / 2, x = Math.cos(t) * Math.cos(w), y = Math.sin(t) * Math.cos(w), q = Math.sin(w); return [P(a + x * ra, b + y * rb, z + q * rz), D(x / ra, y / rb, q / rz)]; }; for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { if (j) tri(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), kk); if (j < h - 1) tri(Q(i, j), Q(i + 1, j + 1), Q(i, j + 1), kk); } };
    const fang = (a, b, z, l, r) => { const n = 8, L = Math.abs(l), up = Math.sign(l); for (let i = 0; i < n; i++) { const c = (t) => [P(a + Math.cos(t) * r, b + Math.sin(t) * r, z), D(Math.cos(t) * L, Math.sin(t) * L, up * r)], t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2; tri(c(t0), c(t1), [P(a, b, z + l), D(Math.cos(t0) + Math.cos(t1), Math.sin(t0) + Math.sin(t1), up * 0.3)], white); } };
    // (the whole lion again over the middle level's, rounder)
    for (const [a, b, z, ra, rb, rz, tone, only] of (MB.view3d && MB.view3d.SHISA) || []) { if (only >= 5 || (only === 3 && !open) || (only === 4 && open)) continue; for (const e of only === 2 ? [-1, 1] : [1]) egg(a, b * e, z, ra * 1.012, rb * 1.012, rz * 1.012, shade(k, tone), 16, 9); }
    for (const e of [-1, 1]) {
      egg(0.268, e * 0.077, 0.752, 0.048, 0.048, 0.048, white, 14, 9); // an eye, bulging
      egg(0.304, e * 0.082, 0.752, 0.016, 0.023, 0.025, blk); // its pupil
      for (let i = 0; i < 5; i++) egg(0.292 - i * 0.012, e * (0.034 + i * 0.027), 0.79 + i * 0.012, 0.034 + i * 0.004, 0.026, 0.019 + i * 0.0035, shade(k, 0.62), 10, 6); // its brow, drawn down to the nose
      egg(0.3, e * 0.062, 0.655, 0.066, 0.056, 0.042, shade(k, 1.06)); // a cheek, whiskered
      egg(0.385, e * 0.022, 0.692, 0.01, 0.011, 0.009, blk, 8, 5); // a nostril
      if (open) { fang(0.318, e * 0.064, 0.636, -0.055, 0.015); fang(0.3, e * 0.055, 0.566, 0.042, 0.013); for (const b of [0.014, 0.038]) fang(0.342 - b * 0.2, e * b, 0.632, -0.022, 0.011); } else fang(0.33, e * 0.072, 0.61, 0.038, 0.013);
      if (e > 0) for (const t of [-1, 0, 1]) egg(0.288 - Math.abs(t) * 0.008, 0.115 + t * 0.037, 0.147, 0.03, 0.02, 0.028, k, 8, 5); // its toes
    }
    egg(0.355, 0, 0.7, 0.035, 0.05, 0.034, dk); // the nose
    if (open) egg(0.27, 0, 0.583, 0.082, 0.05, 0.014, lin(0xb8483c)); // the tongue
    // the curls of the mane, in rows from the face back, a spiral cut in each
    const curl = (a, b, z, r, d, kk) => {
      egg(a, b, z, r, r, r, kk, 9, 6); const l = Math.hypot(...d), ax = d.map((v) => v / l), h = Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], u0 = x(ax, h), ul = Math.hypot(...u0), u = u0.map((v) => v / ul), v = x(ax, u), N = 13;
      const Q = (i, w) => { const t = i / N, g = t * 8.2, q = 0.12 + 0.72 * t + w, c = Math.sqrt(Math.max(0, 1 - q * q)), e = [0, 1, 2].map((j) => ax[j] * c + (u[j] * Math.cos(g) + v[j] * Math.sin(g)) * q); return [P(a + e[0] * r * 1.04, b + e[1] * r * 1.04, z + e[2] * r * 1.04), D(...e)]; };
      for (let i = 0; i < N; i++) { tri(Q(i, -0.06), Q(i + 1, -0.06), Q(i + 1, 0.06), shade(k, 0.42)); tri(Q(i, -0.06), Q(i + 1, 0.06), Q(i, 0.06), shade(k, 0.42)); }
    };
    for (const [n, a, rb, rz, r, a0, a1, fw] of [[9, 0.115, 0.205, 0.195, 0.07, -55, 235, 0.7], [11, 0.03, 0.235, 0.215, 0.054, -55, 235, 0], [7, -0.085, 0.16, 0.15, 0.06, -30, 210, -1]]) for (let i = 0; i < n; i++) { const t = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180; curl(a, Math.cos(t) * rb, 0.695 + Math.sin(t) * rz, r, [fw, Math.cos(t), Math.sin(t)], shade(dk, 0.94 + (i % 2) * 0.1)); }
    curl(-0.13, 0, 0.7, 0.07, [-1, 0, 0.1], dk);
    for (let i = 0; i < 5; i++) { const t = (i - 2) * 0.045; curl(0.18 - Math.abs(t) * 0.5, t, 0.47 + Math.abs(t) * 0.5, 0.034, [1, t * 4, -0.2], shade(dk, 0.94 + (i % 2) * 0.1)); } // (its beard, down the chest)
    for (const e of [-1, 1]) { egg(-0.245, e * 0.075, 0.5, 0.034, 0.036, 0.1, shade(dk, 1.08), 8, 6); egg(-0.235, e * 0.05, 0.62, 0.028, 0.026, 0.09, dk, 8, 6); } // the tail, in flames
    egg(0.29, -0.115, 0.155, 0.062, 0.062, 0.062, shade(k, 1.12), 14, 8); // the ball its other forepaw rests on
    // (its plinth: a molding at foot and top, a round boss on each side between)
    const C9 = [o.x, o.y], bx = (z0, z1, a, b, kk) => obox(m, [C9[0], C9[1], (z0 + z1) / 2], F3, a, S3, b, UP, (z1 - z0) / 2, kk), pk = shade(k, 0.9); bx(o.z, o.z + 0.011, s * 0.335, s * 0.285, pk); bx(o.z + 0.011, o.z + 0.018, s * 0.322, s * 0.272, pk); bx(o.z + s * 0.12 - 0.012, o.z + s * 0.12 + 0.002, s * 0.325, s * 0.275, pk);
    for (const e of [-1, 1]) for (const [a, b, q, w] of [[0.31, 0, 0.012, 0], [0, 0.26, 0, 0.012]]) for (let i = -2; i <= 2; i++) egg(a * e + (a ? 0 : i * 0.1), b * e + (b ? 0 : i * 0.086), 0.058, q ? 0.016 : 0.032, w ? 0.016 : 0.032, 0.021, shade(k, 0.98), 10, 6);
    // the gatepost it sits on: courses of cut coral stone, no two of a size, a sloped cap, the family's name on a slab
    if (o.post) {
      const p = o.post, z1 = p.h - 0.082, h9 = z1 - 0.165, nr = Math.max(3, Math.round(h9 / 0.17)), rh = h9 / nr, hs = (i) => { const v = Math.sin(i * 12.9898 + o.x * 3.1 + o.y * 1.7) * 43758.5453; return v - Math.floor(v); };
      [[F3, S3], [S3, F3], [F3.map((v) => -v), S3], [S3.map((v) => -v), F3]].forEach(([n, t], f) => { for (let j = 0; j < nr; j++) { const cut = -0.172 + 0.344 * (j % 2 ? 0.36 + 0.1 * hs(j * 7 + f) : 0.56 + 0.1 * hs(j * 5 + f)); [[-0.172, cut], [cut, 0.172]].forEach(([a, b], q) => { const c = add([o.x, o.y, p.g + 0.165 + (j + 0.5) * rh], t, (a + b) / 2), d = 0.0035 + 0.005 * hs(j * 11 + f * 3 + q); obox(m, add(c, n, 0.172 + d / 2), n, d / 2, t, (b - a) / 2 - 0.0045, UP, rh / 2 - 0.0045, shade(p.k, 0.9 + 0.2 * hs(j * 3 + f * 5 + q * 17))); }); } });
      const zc = o.z - 0.031; for (const [n, t] of [[F3, S3], [S3, F3], [F3.map((v) => -v), S3], [S3.map((v) => -v), F3]]) { const q = (a, b, z) => [0, 1, 2].map((i) => [o.x, o.y, z][i] + n[i] * a + t[i] * b), nn = unit([n[0] * 0.026, n[1] * 0.026, 0.032]), A = q(0.2, -0.2, zc + 0.0005), B = q(0.2, 0.2, zc + 0.0005), C = q(0.168, 0.168, zc + 0.027), E = q(0.168, -0.168, zc + 0.027), kk = shade(p.k, 1.05); tri([A, nn], [B, nn], [C, nn], kk); tri([A, nn], [C, nn], [E, nn], kk); }
      if (p.h > 0.9) { const c = add([o.x, o.y, p.g + p.h - 0.33], F3, 0.188), blk2 = lin(0x2a2c30); obox(m, c, F3, 0.009, S3, 0.062, UP, 0.115, lin(0x34373c)); obox(m, add(c, F3, 0.0095), F3, 0.0008, S3, 0.055, UP, 0.108, lin(0xe8e6e0)); const nm = ['ヒガ', 'キナ', 'ミヤギ', 'オナガ', 'チネン', 'アラカキ', 'マエダ', 'シロマ'][Math.floor(hs(40) * 7.99)], sz = 0.19 / nm.length; [...nm].forEach((ch, i) => kanaAt(m, add(add(c, F3, 0.0108), UP, 0.095 - (i + 0.5) * sz), S3, UP, F3, Math.min(0.07, sz * 0.86), blk2, ch)); } // (a family's name, down it)
    }
  }
  // breeze blocks (view3d hanaPanel: a, b along the screen at the webs' plane, z0..z1, n out): each
  // 0.2 m cell gets the block's own pattern, a diamond of webs round a hole
  function hana(m, o) {
    const t = unit([o.b[0] - o.a[0], o.b[1] - o.a[1], 0]), L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), n = [o.n[0], o.n[1], 0];
    const nu = Math.max(2, Math.round(L / 0.2)), nz = Math.max(2, Math.round((o.z1 - o.z0) / 0.2));
    if (nu * nz > 2400) return;
    const k = shade(o.col, 0.97), cu = L / nu, cz = (o.z1 - o.z0) / nz, r = Math.min(cu, cz) * 0.34;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nz; j++) {
      const u = (i + 0.5) * cu, z = o.z0 + (j + 0.5) * cz, c = [o.a[0] + t[0] * u, o.a[1] + t[1] * u, z];
      const q = [add(c, t, r), add(c, UP, r), add(c, t, -r), add(c, UP, -r)];
      for (let e = 0; e < 4; e++) bar(m, q[e], q[(e + 1) % 4], n, 0.014, 0.04, k, true);
    }
  }
  // an amahaji (view3d amahaji): a squat coral stone under each post, rafter tails along the eave,
  // a white mortar flashing where the eave meets the wall
  // a gangi snow arcade (view3d.js gangiArcade; a, b its wall line, n out, d deep, posts at u along
  // it): timber, each post on a dressed stone with a brace up to the beam either side, the roof's
  // sheet ribbed down its slope, a gutter along the edge with a downpipe at one end, a lamp hung
  // under every other bay; concrete, a plinth at each column's foot, a drip edge along the slab and
  // a lit panel in its soffit over every bay
  function gangi(m, o) {
    const t = unit([o.b[0] - o.a[0], o.b[1] - o.a[1], 0]), L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), n = [o.n[0], o.n[1], 0], D = o.d;
    const at = (u, d, z) => [o.a[0] + t[0] * u + n[0] * d, o.a[1] + t[1] * u + n[1] * d, z], stone = lin(0xa8a296), timber = lin(0x4a3628);
    const lampK = lin(0xf2e6c8), steel = lin(0x3a3c3e);
    if (o.kind === 'concrete') {
      for (const u of o.posts) obox(m, at(u, D - 0.25, o.g0 + 0.12), t, 0.22, n, 0.22, UP, 0.12, lin(0x9a968c)); // a plinth
      bar(m, at(0, D + 0.01, o.zs - 0.32), at(L, D + 0.01, o.zs - 0.32), n, 0.03, 0.02, lin(0x8a867e)); // the drip edge
      for (let j = 0; j + 1 < o.posts.length; j++) { const u = (o.posts[j] + o.posts[j + 1]) / 2; obox(m, at(u, D * 0.45, o.zs - 0.115), t, 0.3, n, 0.15, UP, 0.008, lampK); }
      return;
    }
    const zAt = (d) => o.zi + 0.06 + ((o.zo - o.zi - 0.06) * (d + 0.02)) / (D + 0.02);
    for (const u of o.posts) {
      obox(m, at(u, D - 0.1, o.g0 + 0.07), t, 0.13, n, 0.13, UP, 0.09, shade(stone, 0.95 + ((u * 7) % 3) * 0.04)); // the post's stone
      for (const e of [-1, 1]) if (u + e * 0.5 > 0.05 && u + e * 0.5 < L - 0.05) bar(m, at(u, D - 0.1, o.zo - 0.95), at(u + e * 0.5, D - 0.1, o.zo - 0.24), n, 0.045, 0.05, timber); // its braces
    }
    for (let u = 0.08; u < L; u += 0.16) bar(m, at(u, -0.01, zAt(-0.01) + 0.012), at(u, D + 0.02, zAt(D + 0.02) + 0.012), UP, 0.012, 0.01, shade(o.roof || lin(0x4a4e52), 1.15)); // the sheet's ribs
    bar(m, at(0, D + 0.07, o.zo - 0.05), at(L, D + 0.07, o.zo - 0.05), UP, 0.06, 0.05, lin(0x8a8e92)); // the gutter
    bar(m, at(0.08, D + 0.07, o.g0 + 0.05), at(0.08, D + 0.07, o.zo - 0.05), n, 0.035, 0.035, lin(0x8a8e92)); // its downpipe
    for (let j = 0; j + 1 < o.posts.length; j += 2) {
      const u = (o.posts[j] + o.posts[j + 1]) / 2, zl = zAt(D * 0.55) - 0.5;
      bar(m, at(u, D * 0.55, zl + 0.16), at(u, D * 0.55, zAt(D * 0.55) - 0.02), n, 0.008, 0.008, steel); // the lamp's rod
      obox(m, at(u, D * 0.55, zl + 0.16), t, 0.12, n, 0.12, UP, 0.02, steel); // its shade
      obox(m, at(u, D * 0.55, zl + 0.04), t, 0.07, n, 0.07, UP, 0.1, lampK); // the glass
    }
  }
  function amahaji(m, o) {
    const t = unit([o.b[0] - o.a[0], o.b[1] - o.a[1], 0]), L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), n = [o.n[0], o.n[1], 0];
    const at = (u, d, z) => [o.a[0] + t[0] * u + n[0] * d, o.a[1] + t[1] * u + n[1] * d, z], D = o.d, stone = lin(0xcfc6ae), timber = lin(0x4a3a2c);
    const np = Math.max(2, Math.round(L / 1.8));
    for (let i = 0; i <= np; i++) {
      const u = 0.15 + ((L - 0.3) * i) / np;
      if (o.du != null && Math.abs(u - o.du) < 0.9) continue;
      obox(m, at(u, D - 0.15, o.z0 + 0.1), t, 0.15, n, 0.15, UP, 0.1, shade(stone, 0.95 + (i % 3) * 0.04)); // the post's stone
      for (const e of [-1, 1]) bar(m, at(u, D - 0.15, o.zLo - 0.35), at(u + e * 0.4, D - 0.15, o.zLo + 0.02), n, 0.035, 0.05, timber); // its brackets
    }
    for (let u = 0.3; u < L; u += 0.6) obox(m, at(u, D + 0.12, o.zLo - 0.1), t, 0.04, n, 0.12, UP, 0.04, shade(timber, 1.15)); // a rafter tail
    bar(m, at(-0.2, 0.05, o.zHi + 0.05), at(L + 0.2, 0.05, o.zHi + 0.05), UP, 0.07, 0.05, lin(0xe8e4dc)); // the flashing
  }
  // the stone arched gate (view3d archGateGeo): the coral-stone coursing over both faces, the
  // joints staggered course to course and kept out of the arch, and white mortar along the roof's
  // hips and ridge with ribs down its slopes
  function archGate(m, o) {
    const u = [o.u[0], o.u[1], 0], v = [-o.u[1], o.u[0], 0], k = o.col, jk = shade(k, 0.7), white = lin(0xe8e4dc), aw = o.aw, zs = o.z0 + 3;
    const P = (a, b, z) => [o.c[0] + u[0] * a + v[0] * b, o.c[1] + u[1] * a + v[1] * b, z];
    const pier = aw + 3, end = pier + o.wing, Hp = o.z0 + o.H, Hw = o.z0 + o.H * 0.85;
    const open = (a, z) => Math.abs(a) < aw && z < zs + Math.sqrt(Math.max(0, aw * aw - a * a)); // in the arch
    for (const sg of [-1, 1]) {
      const nf = [v[0] * sg, v[1] * sg, 0], dOf = (a) => sg * (Math.abs(a) > pier ? o.T / 2 - 0.1 + 0.006 : o.T / 2 + 0.006);
      let row = 0;
      for (let z = o.z0 + 0.42; z < Hp - 0.05; z += 0.42, row++) {
        // the course line, broken by the arch
        const lim = z < zs ? aw : z < zs + aw ? Math.sqrt(aw * aw - (z - zs) * (z - zs)) : 0;
        const runs = lim > 0 ? [[-pier, -lim], [lim, pier]] : [[-pier, pier]];
        if (z < Hw) runs.push([-end, -pier], [pier, end]);
        for (const [a0, a1] of runs) if (a1 - a0 > 0.05) bar(m, P(a0, dOf((a0 + a1) / 2), z), P(a1, dOf((a0 + a1) / 2), z), nf, 0.012, 0.004, jk, true);
        // the joints up the course below this line, staggered
        for (let a = -end + (row % 2 ? 0.45 : 0.05); a < end; a += 0.9) {
          const zm = z - 0.21;
          if (open(a, z) || open(a, z - 0.42) || (Math.abs(a) > pier && z > Hw)) continue;
          bar(m, P(a, dOf(a), z - 0.42), P(a, dOf(a), z), nf, 0.012, 0.004, jk, true);
        }
      }
    }
    // the roof (hipRect: hl, hw at z, rise, ridge half length)
    const hl = aw + 2.0, hw = o.T / 2 + 0.9, zr0 = Hp + 0.5, rise = 1.3, rg = aw * 0.6, zr = zr0 + rise;
    bar(m, P(-rg, 0, zr + 0.05), P(rg, 0, zr + 0.05), UP, 0.1, 0.07, white); // the ridge
    for (const a of [-1, 1]) for (const b of [-1, 1]) bar(m, P(a * hl, b * hw, zr0 + 0.05), P(a * rg, 0, zr + 0.05), UP, 0.07, 0.05, white); // a hip
    for (let a = -hl + 0.3; a < hl - 0.1; a += 0.3) for (const b of [-1, 1]) {
      const bt = Math.abs(a) <= rg ? 0 : (hw * (Math.abs(a) - rg)) / (hl - rg), zt = zr0 + rise * (1 - bt / hw);
      if (hw - bt < 0.15) continue;
      bar(m, P(a, b * hw, zr0 + 0.03), P(a, b * bt, zt + 0.03), unit([v[0] * b * rise, v[1] * b * rise, hw]), 0.02, 0.025, white); // a mortar rib
    }
  }
  // the seaside Ferris wheel (view3d ferrisWheelGeo): each gondola's window mullions, its door, a
  // domed roof and the hanger's arms, and a bulb at every point round both rims
  function ferrisWheel(m, o) {
    const u = [o.u[0], o.u[1], 0], v = [-o.u[1], o.u[0], 0], R = o.R, zh = o.zh, steel = lin(0xd8dde2), bulb = lin(0xfff2c0), dark = lin(0x2a3440);
    const P = (a, b, z) => [o.c[0] + u[0] * a + v[0] * b, o.c[1] + u[1] * a + v[1] * b, z];
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      for (const b of [-o.gap, o.gap]) { const q = P(Math.cos(t) * (R + 0.4), b, zh + Math.sin(t) * (R + 0.4)); obox(m, q, u, 0.12, v, 0.12, UP, 0.12, bulb); }
    }
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2, pa = Math.cos(t) * R, pz = zh + Math.sin(t) * R, zc = pz - 2.1;
      for (const e of [-1, 1]) bar(m, P(pa, e * 0.7, pz), P(pa, e * 0.9, pz - 1.05), u, 0.04, 0.04, steel); // the hanger's arms
      lathe(m, ...P(pa, 0, 0).slice(0, 2), [[zc + 0.95, 0.95], [zc + 1.15, 0.7], [zc + 1.25, 0.001]], 8, steel); // the domed roof
      for (const e of [-1, 1]) {
        for (const w of [-0.5, 0, 0.5]) obox(m, P(pa + w, e * 1.13, zc + 0.2), u, 0.02, v, 0.01, UP, 0.42, steel); // mullions along the sides
        for (const w of [-0.55, 0, 0.55]) obox(m, P(pa + e * 1.03, w, zc + 0.2), u, 0.01, v, 0.02, UP, 0.42, steel); // and the ends
      }
      obox(m, P(pa, 1.135, zc - 0.25), u, 0.36, v, 0.005, UP, 0.62, dark); // the door's outline (its shadow line)
      obox(m, P(pa, 1.14, zc - 0.25), u, 0.32, v, 0.005, UP, 0.58, shade(lin(0xf4f2ea), 0.95)); // the door
    }
  }
  // a monorail pier (view3d monorailLine): a bearing under each beam on the cap, the beams' joint
  // lines over the pier, a downpipe down the column with its clamps, the pier's number plate
  function monoPier(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [-o.t[1], o.t[0], 0], steel = lin(0x4a4e52), pad = lin(0x2a2a2a), jk = lin(0x6a6862);
    const P = (a, b, z) => [o.x + t[0] * a + n[0] * b, o.y + t[1] * a + n[1] * b, z];
    for (const c of o.tracks) {
      obox(m, P(0, c, o.cap + 0.05), t, 0.4, n, 0.32, UP, 0.05, steel); // the bearing's sole plate
      obox(m, P(0, c, o.cap + 0.13), t, 0.3, n, 0.24, UP, 0.03, pad); // its pad
      for (const e of [-1, 1]) obox(m, P(0, c + e * (o.hw + 0.004), o.cap + o.deep / 2), t, 0.012, n, 0.004, UP, o.deep / 2, jk); // the joint line on each side
      obox(m, P(0, c, o.cap + o.deep + 0.004), t, 0.3, n, o.hw * 0.9, UP, 0.004, lin(0x8a8e92)); // the finger plate on top
    }
    const px = P(0, 0.95, 0);
    cyl(m, px[0], px[1], o.g + 0.1, o.cap - 1.7, 0.07, 6, lin(0x7a7e82)); // the downpipe
    for (let z = o.g + 1.2; z < o.cap - 1.9; z += 1.6) obox(m, P(0, 0.9, z), t, 0.11, n, 0.05, UP, 0.025, steel); // a clamp
    obox(m, P(-0.706, 0, o.g + 2.6), t, 0.006, n, 0.18, UP, 0.12, lin(0xf0efe8)); // the number plate
    obox(m, P(-0.712, 0, o.g + 2.6), t, 0.004, n, 0.11, UP, 0.03, lin(0x2a3a6a)); // its number
  }
  // a monorail station (view3d monorailStation): the platform screen doors' frames, benches down
  // each platform, a name board in the line's colour hanging at each end, gutters on the roof's
  // edges, mullions in the concourse's windows
  function monoStation(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], steel = lin(0x6f787d), white = lin(0xf2f2ee), seat = lin(0x3a6a9a);
    const P = (a, b, z) => [o.x + t[0] * a + n[0] * b, o.y + t[1] * a + n[1] * b, z], f = o.floor, half = o.half;
    for (const sg of [1, -1]) {
      const nf = [n[0] * sg, n[1] * sg, 0];
      for (let a = -half + 0.5; a <= half - 0.5; a += 1.75) obox(m, P(a, sg * (o.pIn + 0.05), f + 0.68), t, 0.05, n, 0.06, UP, 0.68, steel); // a screen door's post
      obox(m, P(0, sg * (o.pIn + 0.05), f + 1.38), t, half - 0.5, n, 0.07, UP, 0.04, steel); // their top rail
      for (let a = -half + 6; a <= half - 6; a += 9) {
        obox(m, P(a, sg * (o.pOut - 0.6), f + 0.44), t, 0.9, n, 0.2, UP, 0.03, seat); // a bench's seat
        obox(m, P(a, sg * (o.pOut - 0.42), f + 0.7), t, 0.9, n, 0.03, UP, 0.22, seat); // its back
        for (const e of [-0.75, 0.75]) obox(m, P(a + e, sg * (o.pOut - 0.55), f + 0.2), t, 0.03, n, 0.15, UP, 0.2, steel); // its legs
      }
      for (const e of [-1, 1]) {
        const a = e * (half - 2);
        obox(m, P(a, sg * (o.pIn + 1.4), f + 3.0), t, 0.04, n, 0.9, UP, 0.28, white); // a name board
        obox(m, P(a, sg * (o.pIn + 1.4), f + 2.78), t, 0.045, n, 0.9, UP, 0.05, o.line); // its band in the line's colour
        for (const w of [-0.6, 0.6]) bar(m, P(a, sg * (o.pIn + 1.4 + w), f + 3.28), P(a, sg * (o.pIn + 1.4 + w), f + 4.45), t, 0.012, 0.012, steel); // its hangers
      }
      bar(m, P(-half - 0.4, sg * (o.pOut + 0.62), f + 4.52), P(half + 0.4, sg * (o.pOut + 0.62), f + 4.52), nf, 0.08, 0.06, steel); // the gutter
      for (let a = -half + 1.5; a < half; a += 1.5) obox(m, P(a, sg * (o.pOut + 0.05), o.cBot + 1.6), t, 0.03, n, 0.01, UP, 0.9, steel); // a concourse mullion
    }
  }

  // snow stops (yukidome) on a steep metal roof: two round rails on brackets every 90 cm, each
  // bracket an upright plate standing square to the slope on a foot plate bolted to the roof
  function snowstop(m, o) {
    const t = unit([o.b[0] - o.a[0], o.b[1] - o.a[1], 0]), L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]);
    const nf = unit([o.n[0] * o.slope, o.n[1] * o.slope, 1]), steel = lin(0x6a6e72), dk = lin(0x4e5256), bolt = lin(0x2e3032);
    const P = (u, z) => [o.a[0] + t[0] * u, o.a[1] + t[1] * u, z];
    const D45 = unit([nf[0] + o.n[0], nf[1] + o.n[1], nf[2]]);
    for (const zr of [0.13, 0.05]) for (const nn of [UP, D45]) bar(m, P(0, o.z + zr), P(L, o.z + zr), nn, 0.024, 0.024, steel);
    for (const zr of [0.13, 0.05]) for (const u of [0, L]) obox(m, P(u, o.z + zr), t, 0.012, UP, 0.03, [o.n[0], o.n[1], 0], 0.03, dk, true); // end caps
    const sv = unit([o.n[0], o.n[1], -o.slope]); // down the slope
    for (let u = 0.1; u <= L - 0.05; u += 0.9) {
      const base = P(u, o.z);
      obox(m, add(base, nf, 0.006), t, 0.035, sv, 0.09, nf, 0.006, dk, true); // the foot plate
      for (const e of [-1, 1]) obox(m, add(add(base, sv, e * 0.06), nf, 0.016), t, 0.012, sv, 0.012, nf, 0.012, bolt, true); // its bolts
      bar(m, add(base, nf, 0.01), P(u, o.z + 0.16), [t[0], t[1], 0], 0.035, 0.008, steel); // the upright
      bar(m, add(add(base, sv, -0.08), nf, 0.01), P(u, o.z + 0.1), [t[0], t[1], 0], 0.012, 0.008, steel); // its back strut
    }
  }
  // a Snow Country house's raised concrete base, its front: the car shutter's side guides, bottom
  // rail and lock, its box's end plates; the store door's louvre, handle and frame; the form-tie
  // holes in rows and the pour line across the bare concrete
  function snowbase(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0];
    const at = (u, d, z) => [o.a[0] + t[0] * u + n[0] * d, o.a[1] + t[1] * u + n[1] * d, z];
    const steel = lin(0x5e6266), dk = lin(0x2e3032), conc = lin(0x4a4e52), lineK = lin(0x8a8e92);
    const [u0, sw, h] = o.sh, zb = o.zb;
    for (const u of [u0 - 0.05, u0 + sw + 0.05]) obox(m, at(u, 0.08, zb + h / 2), t, 0.04, n, 0.05, UP, h / 2, steel, true); // the guides
    obox(m, at(u0 + sw / 2, 0.1, zb + 0.04), t, sw / 2 - 0.02, n, 0.022, UP, 0.035, steel, true); // the bottom rail
    obox(m, at(u0 + sw / 2, 0.125, zb + 0.09), t, 0.08, n, 0.01, UP, 0.025, dk, true); // its lock
    for (const u of [u0 + 0.4, u0 + sw - 0.4]) obox(m, at(u, 0.12, zb + 0.07), t, 0.06, n, 0.012, UP, 0.012, dk, true); // its handles
    for (const u of [u0 - 0.06, u0 + sw + 0.06]) obox(m, at(u, 0.1, zb + h + 0.04), t, 0.012, n, 0.07, UP, 0.075, dk, true); // the box's end plates
    const busy = [[u0 - 0.2, u0 + sw + 0.2]];
    if (o.door != null) {
      const u1 = o.door;
      busy.push([u1 - 0.15, u1 + 0.95]);
      for (const u of [u1 - 0.03, u1 + 0.83]) obox(m, at(u, 0.07, zb + 0.78), t, 0.03, n, 0.04, UP, 0.78, steel, true); // the frame
      obox(m, at(u1 + 0.4, 0.07, zb + 1.56), t, 0.46, n, 0.04, UP, 0.03, steel, true);
      for (let z = zb + 0.18; z < zb + 0.5; z += 0.07) bar(m, at(u1 + 0.18, 0.1, z), at(u1 + 0.62, 0.1, z), UP, 0.022, 0.01, dk); // the louvre
      obox(m, at(u1 + 0.68, 0.11, zb + 0.85), t, 0.012, n, 0.02, UP, 0.07, lin(0xb8bcc0), true); // the handle
      obox(m, at(u1 + 0.68, 0.135, zb + 0.85), t, 0.055, n, 0.012, UP, 0.012, lin(0xb8bcc0), true);
    }
    if (o.stair) busy.push([o.stair[0] - 0.3, o.stair[1] + 0.3]);
    const free = (u) => u > 0.15 && u < o.len - 0.15 && !busy.some(([p, q]) => u > p && u < q);
    const zTop = o.z0 - 0.2;
    if (zTop - o.zG > 0.8) for (let u = 0.3; u < o.len - 0.2; u += 0.6) if (free(u)) { // the form-tie holes, two rows
      for (const z of [o.zG + 0.45, (o.zG + zTop) / 2 + 0.25]) if (z < zTop - 0.1) obox(m, at(u, 0.038, z), t, 0.022, n, 0.004, UP, 0.022, conc, true);
    }
    const zl = (o.zG + zTop) / 2 - 0.05; // the pour line
    let s0 = null;
    for (let u = 0.05; u <= o.len - 0.04; u += 0.05) {
      const ok = free(u);
      if (ok && s0 == null) s0 = u;
      if ((!ok || u + 0.05 > o.len - 0.04) && s0 != null) { if (u - s0 > 0.3) bar(m, at(s0, 0.037, zl), at(u - 0.05, 0.037, zl), n, 0.008, 0.003, lineK, true); s0 = null; }
    }
  }
  // one bay of a snow shed close up: the valley column's chamfered corners, its footing and a
  // yellow-and-black guard band with a reflector at the road side, its number plate; the hill
  // wall's board-form lines and weep holes; the lamp's housing with a wire guard
  function shedbay(m, o) {
    const n = [o.n[0], o.n[1], 0], t = [-o.n[1], o.n[0], 0], h = o.hill;
    const P = (off, along, z) => [o.p[0] + n[0] * off + t[0] * along, o.p[1] + n[1] * off + t[1] * along, o.z + z];
    const con = lin(0xb4b0a6), dk = lin(0x8a867e), yel = lin(0xe8c020), blk = lin(0x222222), wht = lin(0xf0f0ea), refl = lin(0xff9a30);
    const cOff = -h * o.hw, toRoad = [n[0] * h, n[1] * h, 0];
    // the column: chamfer strips down its four corners, a footing, a guard band
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const q = P(cOff + a * 0.215, b * 0.215, 0);
      obox(m, [q[0], q[1], o.z + o.zR / 2 - 0.05], UP, o.zR / 2 - 0.15, unit([n[0] * a + t[0] * b, n[1] * a + t[1] * b, 0]), 0.012, unit([n[0] * a - t[0] * b, n[1] * a - t[1] * b, 0]), 0.03, dk, true);
    }
    obox(m, P(cOff, 0, 0.06), n, 0.3, t, 0.3, UP, 0.07, dk, true); // the footing
    for (let j = 0; j < 4; j++) obox(m, add(P(cOff + h * 0.225, 0, 0.3 + j * 0.15 + 0.075), toRoad, 0), t, 0.225, n, 0.006, UP, 0.075, j % 2 ? blk : yel, true); // the guard band
    obox(m, add(P(cOff + h * 0.232, 0, 1.05), toRoad, 0), t, 0.05, n, 0.006, UP, 0.05, refl, true); // its reflector
    obox(m, add(P(cOff + h * 0.228, 0, 2.2), toRoad, 0), t, 0.12, n, 0.006, UP, 0.07, wht, true); // the number plate
    for (let j = 0; j < Math.min(3, String(o.no).length); j++) obox(m, add(P(cOff + h * 0.233, -0.05 + j * 0.05, 2.2), toRoad, 0), t, 0.015, n, 0.003, UP, 0.035, blk, true);
    // the hill wall: board-form lines across the bay, weep holes near the foot
    const wOff = h * o.hw - h * 0.004;
    const hb = (o.bay || 5) / 2, b0 = o.last ? 0 : -hb, b1 = o.first ? 0 : hb; // (to the shed's ends, no further: 'along' runs back down the road)
    if (b1 - b0 > 0.5) for (let z = 0.6; z < o.zR - 0.2; z += 0.3) bar(m, P(wOff, b0, z), P(wOff, b1, z), n, 0.006, 0.003, dk, true);
    for (const a of [-hb / 2, hb / 2]) if (a > b0 && a < b1) obox(m, P(wOff, a, 0.35), t, 0.04, n, 0.01, UP, 0.04, lin(0x3a3a36), true);
    // the lamp: a housing over the light and a wire guard under it
    if (o.lamp) {
      const L = P(h * (o.hw - 0.6), 0, o.zR - 0.6);
      obox(m, add(L, UP, 0.09), t, 0.28, n, 0.15, UP, 0.03, lin(0x5a5e62), true);
      for (const a of [-0.2, 0, 0.2]) bar(m, add(add(L, t, a), UP, -0.07), add(add(L, t, a), UP, 0.06), n, 0.006, 0.006, blk);
      bar(m, add(add(L, t, -0.27), UP, -0.07), add(add(L, t, 0.27), UP, -0.07), n, 0.006, 0.006, blk);
    }
  }
  // a wooden ryokan's balcony close up: the deck's boards (seams along it) and a fascia on its
  // edge, the beam ends' pale end grain and a short bracket under each from the wall, a towel or two
  // hung over the handrail to dry
  function balconyJp(m, o) {
    const t = [o.t[0], o.t[1], 0], n = [o.n[0], o.n[1], 0], L = o.len, D = o.D, zt = o.zf + 0.06;
    const at = (u, d, z) => [o.a[0] + t[0] * u + n[0] * d, o.a[1] + t[1] * u + n[1] * d, z];
    const k = lin(0x4a3626), seam = lin(0x2a1e14), grain = lin(0x8a6a4a);
    for (let d = 0.12; d < D - 0.06; d += 0.12) bar(m, at(0.02, d, zt + 0.002), at(L - 0.02, d, zt + 0.002), UP, 0.005, 0.002, seam, true); // the boards' seams
    obox(m, at(L / 2, D + 0.012, o.zf - 0.02), t, L / 2, n, 0.012, UP, 0.07, shade(k, 0.9), true); // the fascia
    for (let u = o.beams; u < L; u += 1.8) {
      obox(m, at(u, D + 0.026, o.zf - 0.14), t, 0.05, n, 0.002, UP, 0.07, grain, true); // the end grain
      bar(m, at(u, 0.03, o.zf - 0.4), at(u, 0.45, o.zf - 0.21), t, 0.035, 0.04, k); // a short bracket (kept above the window heads and lanterns under it)
    }
    // towels over the rail (the handrail at d D - 0.04, z zf + 0.89)
    const rnd = (i) => { const x = Math.sin((o.seed + 1) * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
    const nt = Math.floor(rnd(0) * 3);
    for (let i = 0; i < nt; i++) {
      const u = 0.6 + rnd(i + 1) * (L - 1.2), col = rnd(i + 5) < 0.5 ? lin(0xf2f0ea) : lin(0x2a4a7a), zr = o.zf + 0.9;
      for (const e of [-1, 1]) obox(m, at(u, D - 0.04 + e * 0.045, zr - 0.22), t, 0.17, n, 0.004, UP, 0.24, col, true);
      obox(m, at(u, D - 0.04, zr + 0.045), t, 0.17, n, 0.05, UP, 0.006, col, true);
    }
  }
  // (a round bar from a to b: two crossed square ones)
  const rod = (m, a, b, r, k) => { const d = unit(sub(b, a)), s = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : UP, n1 = unit(cross(d, s)), n2 = unit(cross(d, n1)); bar(m, a, b, n1, r, r, k); bar(m, a, b, unit(add(n1, n2)), r, r, k); };
  // a seaside lighthouse close up (view3d.js lighthouseGeo): the gallery's balusters with a top,
  // middle and kick rail round them; the lantern's diamond astragals and a band round its middle;
  // the door at the tower's foot under a little hood; a lightning rod over the vent ball
  function lighthouse(m, o) {
    const c = o.c, dark = lin(0x2a2e34), k = o.col, Rr = o.R1 + 0.94, N = 48;
    const P = (a, r, z) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z];
    for (const [z, th] of [[o.zg + 1.24, 0.03], [o.zg + 0.75, 0.018], [o.zg + 0.34, 0.018]]) for (let i = 0; i < N; i++) rod(m, P((i / N) * Math.PI * 2, Rr, z), P(((i + 1) / N) * Math.PI * 2, Rr, z), th, dark);
    for (let i = 0; i < N; i++) if (i % 3) rod(m, P((i / N) * Math.PI * 2, Rr, o.zg + 0.26), P((i / N) * Math.PI * 2, Rr, o.zg + 1.22), 0.012, dark); // the balusters (between the posts)
    const lr = o.lr + 0.012, za = o.zl + 0.6, zb = o.zl + 2.4, n = 12;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      bar(m, P(a0, lr, za), P(a1, lr, zb), [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], 0.02, 0.012, dark); // the astragals, one way
      bar(m, P(a1, lr, za), P(a0, lr, zb), [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], 0.02, 0.012, dark); // and the other
      bar(m, P(a0, lr, (za + zb) / 2), P(a1, lr, (za + zb) / 2), [Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), 0], 0.025, 0.012, dark); // the band
    }
    const zd = o.z0 + 0.4, rAt = (z) => o.R0 + ((o.R1 - o.R0) * (z - zd)) / (o.zg - zd), out = [-o.v[0], -o.v[1], 0], tg = [-out[1], out[0], 0];
    const dc = (r, z) => [c[0] + out[0] * r, c[1] + out[1] * r, z];
    obox(m, dc(rAt(zd + 1) + 0.04, zd + 1), tg, 0.45, out, 0.03, UP, 1.0, lin(0x2a4a3a), true); // the door
    obox(m, dc(rAt(zd + 1) + 0.07, zd + 1.1), tg, 0.02, out, 0.012, UP, 0.06, lin(0xb8a060), true); // its handle (brass)
    obox(m, dc(rAt(zd + 2.1) + 0.2, zd + 2.12), tg, 0.6, out, 0.2, UP, 0.04, shade(k, 0.9), true); // its hood
    rod(m, [c[0], c[1], o.zl + 3.9], [c[0], c[1], o.zl + 4.8], 0.012, dark); // the lightning rod
  }
  // a hot-water field close up (view3d.js yubatakeGeo): each trough's side boards (seams along
  // them), pale rims, iron bands every 1.5 m, the water spilling over its low end; the pavilion
  // lantern's frame
  function yubatake(m, o) {
    const iron = lin(0x2a2826), seam = lin(0x3a2a1c), rim = lin(0x8a6a4a), water = lin(0xc4dcd0);
    for (const [q0, q1] of o.troughs) {
      const A = [q0[0], q0[1], o.zt0], Bp = [q1[0], q1[1], o.zt1], t = unit(sub(Bp, A)), L = Math.hypot(...sub(Bp, A));
      const sd = unit([-t[1], t[0], 0]), up = unit(cross(t, sd));
      const at = (a, s, z) => add(add(add(A, t, a), sd, s), up, z);
      for (const sg of [-1, 1]) {
        for (const z of [-0.07, 0.07]) bar(m, at(0.02, sg * 0.313, z), at(L - 0.02, sg * 0.313, z), sd, 0.006, 0.003, seam, true);
        bar(m, at(0, sg * 0.27, 0.212), at(L, sg * 0.27, 0.212), up, 0.04, 0.004, rim, true); // the rim
      }
      for (let a = 0.6; a < L - 0.3; a += 1.5) { // an iron band round it
        for (const sg of [-1, 1]) bar(m, at(a, sg * 0.318, -0.21), at(a, sg * 0.318, 0.21), sd, 0.02, 0.005, iron, true);
        bar(m, at(a, -0.318, -0.215), at(a, 0.318, -0.215), up, 0.02, 0.005, iron, true);
      }
      // the water over its low end: a thin sheet falling away
      obox(m, add(at(L + 0.04, 0, -0.03), up, 0), sd, 0.2, t, 0.006, up, 0.24, water, false);
    }
    const Lc = o.lantern, u = [o.u[0], o.u[1], 0], v = [-o.u[1], o.u[0], 0];
    for (const a of [-1, 1]) for (const b of [-1, 1]) rod(m, add(add(add(Lc, u, a * 0.23), v, b * 0.23), UP, -0.31), add(add(add(Lc, u, a * 0.23), v, b * 0.23), UP, 0.31), 0.018, seam);
    for (const z of [-0.31, 0.31]) { obox(m, add(Lc, UP, z), u, 0.25, v, 0.25, UP, 0.02, seam, true); }
  }
  // a fire-watch ladder close up (view3d.js fireLadderGeo): round rungs, a safety cage of hoops
  // up the ladder above head height with straps down it, the bell's lip and band, its lugs, and a
  // striker hung beside it from the hat
  function fireLadder(m, o) {
    const c = o.c, k = shade(o.col, 0.8), u = [o.u[0], o.u[1], 0], out = [-o.v[0], -o.v[1], 0];
    const half = (z) => o.hb + (o.ht - o.hb) * Math.min(1, Math.max(0, (z - o.z0) / (o.zp - o.z0)));
    const ctr = (z) => [c[0] + out[0] * (half(z) + 0.12), c[1] + out[1] * (half(z) + 0.12), z];
    for (let z = o.z0 + 0.3; z < o.zp; z += 0.35) rod(m, add(ctr(z), u, -0.22), add(ctr(z), u, 0.22), 0.016, k); // the rungs
    const hoop = (z, th) => { const q = ctr(z), pts = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push(add(add(q, u, Math.cos(a) * 0.32), out, Math.sin(a) * 0.5 + 0.02)); } return pts; };
    const hz = []; for (let z = o.z0 + 2.4; z < o.zp - 0.1; z += 0.8) hz.push(z);
    for (const z of hz) {
      const pts = hoop(z);
      for (let i = 0; i + 1 < pts.length; i++) rod(m, pts[i], pts[i + 1], 0.012, k);
      for (const s of [-1, 1]) rod(m, add(ctr(z), u, s * 0.22), add(add(ctr(z), u, s * 0.32), out, 0.02), 0.012, k);
    }
    if (hz.length > 1) for (const i of [2, 4, 6]) rod(m, hoop(hz[0])[i], hoop(hz[hz.length - 1])[i], 0.01, k); // the straps
    const zp = o.zp, bell = lin(0x6a5a3a);
    for (const [z, r] of [[zp + 0.77, 0.25], [zp + 0.97, 0.215]]) for (let i = 0; i < 12; i++) { const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2; rod(m, [c[0] + Math.cos(a0) * r, c[1] + Math.sin(a0) * r, z], [c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r, z], 0.014, shade(bell, 0.8)); }
    for (const s of [-1, 1]) obox(m, add([c[0], c[1], zp + 1.5], u, s * 0.03), u, 0.015, out, 0.03, UP, 0.05, shade(bell, 0.8), true); // the lugs
    const hs = add([c[0], c[1], zp + 1.69], u, 0.42);
    rod(m, hs, add(hs, UP, -0.7), 0.008, lin(0x3a3a3a)); // the striker's cord
    rod(m, add(add(hs, UP, -0.7), u, 0), add(hs, UP, -0.95), 0.015, lin(0x6a5038)); // its handle
    obox(m, add(hs, UP, -0.97), u, 0.04, out, 0.09, UP, 0.04, lin(0x4a3a28), true); // its head
  }
  // a gassho house's gable end close up (view3d.js, type.gableWindows): upright boards with a
  // batten on each seam round the shoji tiers, a tie beam across under each tier and over the top one
  function gasshoGable(m, o) {
    const n = [o.n[0], o.n[1], 0], t = [o.t[0], o.t[1], 0], d = Math.min(0.015, (o.wallOut || 0) + 0.015);
    const at = (a, z, dd = 0) => [o.x + n[0] * (d + dd) + t[0] * a, o.y + n[1] * (d + dd) + t[1] * a, z];
    const hwAt = (z) => o.H * (1 - (z - o.top) / o.R) - 0.35, dk = lin(0x3a2e24), batten = lin(0x4a3828);
    const inWin = (a, z) => o.tiers.some(([zb, zt, w]) => Math.abs(a) < w / 2 + 0.06 && z > zb - 0.06 && z < zt + 0.06);
    for (let a = -o.H; a <= o.H; a += 0.3) {
      let z0 = null;
      for (let z = o.top + 0.25; ; z += 0.1) {
        const ok = Math.abs(a) < hwAt(z) && !inWin(a, z);
        if (ok && z0 == null) z0 = z;
        if (!ok && z0 != null) { if (z - z0 > 0.25) bar(m, at(a, z0), at(a, z - 0.1), n, 0.018, 0.012, batten); z0 = null; }
        if (Math.abs(a) >= hwAt(z) && z0 == null) break;
      }
    }
    for (const [zb, zt] of o.tiers) for (const z of [zb - 0.22, zt + 0.22]) { const hw = hwAt(z + 0.06); if (hw > 0.5) bar(m, at(-hw, z, 0.01), at(hw, z, 0.01), n, 0.06, 0.03, dk); }
  }
  const DRAW = { lace, rail, column, shutter, pilaster, bay, deco, kawara, kaya, koshi, kanban, floorsign, chochin, torii, 'via-col': viaCol, 'truck-ramp': truckRamp, concourse, 'entrance-tokyo': entranceTokyo, 'lattice-foot': latticeFoot, tank, shisa, hana, amahaji, 'arch-gate': archGate, 'ferris-wheel': ferrisWheel, 'mono-pier': monoPier, 'mono-station': monoStation, gangi, tin, snowstop, snowbase, shedbay, 'balcony-jp': balconyJp, lighthouse, yubatake, 'fire-ladder': fireLadder, 'gassho-gable': gasshoGable };
  // the finest pieces only this near the camera (beyond, the middle level's own reads the same)
  const FINE = { gangi: 50, lace: 50, rail: 50, shutter: 40, bay: 60, kawara: 50, vending: 30, floorsign: 50, chochin: 40, 'via-col': 50, tank: 45, shisa: 35, hana: 30, amahaji: 50, snowstop: 40, snowbase: 35, shedbay: 45, 'balcony-jp': 40, lighthouse: 60, yubatake: 40, 'fire-ladder': 50, 'gassho-gable': 50 };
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
  // cell (optional, js/closeup.js): [x0, y0, x1, y1], only what stands in that square (x, y, R then
  // its middle and the circle round it), built once and kept while the camera is near: without fine,
  // all but the fine pieces (FINE); with fine ([x, y], the camera's ground point), only the fine
  // pieces within their own reach of it (closeup.js builds those again as the camera moves on)
  // (cell.has, js/unitypack.js: what is in it asked of it instead)
  CC.build = function (THREE, H, x, y, R, cell, fine) {
    const m = new Mesh(), st = (CC.stats = { tris: 0 });
    const count = (k) => (st[k] = (st[k] || 0) + 1);
    const out = cell && cell.has ? (px, py) => !cell.has(px, py) : cell ? (px, py) => !(px >= cell[0] && px < cell[2] && py >= cell[1] && py < cell[3]) : (px, py, r = R) => Math.hypot(px - x, py - y) > r;
    if (H.cityNear) for (const o of H.cityNear(x, y, R)) {
      const f = DRAW[o.k];
      if (!f || HIGH[o.k]) continue;
      if (cell ? out(o.x, o.y) || (fine ? !FINE[o.k] || Math.hypot(o.x - fine[0], o.y - fine[1]) > FINE[o.k] : FINE[o.k]) : out(o.x, o.y, Math.min(R, FINE[o.k] || R))) continue;
      f(m, o);
      count(o.k);
      if (o.k === 'bay' && o.roof) count('turret');
    }
    if (fine) return (st.tris = m.count), geometry(THREE, m);
    // poles and lamps along the streets near the camera
    const F = MB.furniture, Rd = MB.roads;
    if (F && Rd && MB.doc) {
      for (const seg of MB.doc.list(Rd.SEGS || 'roads.segments')) {
        const g = Rd.geo(seg), bb = g && g.bbox;
        if (!bb || bb[0] > x + R || bb[2] < x - R || bb[1] > y + R || bb[3] < y - R) continue;
        for (const p of F.polesOn(seg)) {
          if (out(p.x, p.y)) continue;
          const z = H.meshGroundAt(p.x, p.y);
          if (p.jp) { jpPole(m, p, z); count('pole-jp'); }
          else if (p.post) { lamp(m, p, z); count('lamp-' + p.post); }
          else if (p.wires) { pole(m, p, z); count('pole'); }
        }
      }
    }
    // (vending machines and level crossings: whole models in js/close-props.js)
    st.tris = m.count;
    return geometry(THREE, m);
  };
  CC.FINE = FINE;
  CC.FINE_MAX = Math.max(...Object.values(FINE));
  CC.stats = null; // what the last build drew: {tris, lace, rail, column, shutter, pilaster, 'lamp-gas', pole, ...}
  CC._test = { lace, rail, column, shutter, pilaster, deco, lamp, pole, Mesh, kawara, vending, kanban, floorsign, chochin, torii, viaCol, truckRamp, concourse, entranceTokyo, latticeFoot, jpPole, crossing, tank, shisa, hana, amahaji, archGate, ferrisWheel, monoPier, monoStation };
})();
