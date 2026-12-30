/* Garden and porch furniture as it is seen from near by: each piece modeled once, from the mesh kit's rounded boxes, tubes
 * and turned shapes, and placed wherever one stands (view3d.js buildGardens; the plain shapes there stand in further off).
 *   yardModels.of(p)          the shapes that make up prop p: [{ shape, color, s: [forward, across, up] }], or null
 *   yardModels.geometry(THREE, shape)   one of them, in its own frame: x the way it faces, y across, z up, 0 the ground
 * A shape takes one color where it is placed; what is always one color (cast iron, ash, clay) is in the shape itself.
 */
(function () {
  const MB = window.MB, Y = (MB.yardModels = {}), PI = Math.PI;
  const X = [1, 0, 0], S = [0, 1, 0], UP = [0, 0, 1], ONE = [1, 1, 1];
  const K = () => MB.meshkit, lin = (h) => K().lin(h);
  const box = (m, x, y, z, hx, hy, hz, r, k = ONE) => K().rbox(m, [x, y, z], X, hx, S, hy, UP, hz, r, k);
  const tube = (m, a, b, r, n, k = ONE, rb = r) => K().tube(m, a, b, r, n, k, rb);
  const rod = (m, pts, r, n, k = ONE) => K().sweepPath(m, pts, Array.from({ length: n }, (_, i) => [Math.cos((i / n) * PI * 2) * r, Math.sin((i / n) * PI * 2) * r]), k, Math.abs(pts[0][1] - pts[pts.length - 1][1]) > 0.3 ? X : S, { smooth: true });
  const turned = (m, c, prof, n, k = ONE, caps) => K().revolve(m, c, UP, prof, n, k, caps);
  // a board from a to b (its middle line), w across, t thick, its face square to `up`
  const board = (m, a, b, w, t, k = ONE, up = UP, r = 0.006) => { const { sub, unit, cross } = K(), d = sub(b, a), l = Math.hypot(...d), e = unit(d), s = unit(cross(up, e)); K().rbox(m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], e, l / 2, s, w / 2, cross(e, s), t / 2, r, k); };
  // a round bend through the corners of a path
  const bend = (pts, r, n = 4) => { const { sub, unit, add } = K(), out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], a = sub(pts[i - 1], p), b = sub(pts[i + 1], p), q = Math.min(r, Math.hypot(...a) * 0.48, Math.hypot(...b) * 0.48), A = add(p, unit(a), q), B = add(p, unit(b), q); for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; out.push([0, 1, 2].map((c) => u * u * A[c] + 2 * u * t * p[c] + t * t * B[c])); } } out.push(pts[pts.length - 1]); return out; };
  const hash = (i, j = 0) => { const v = Math.sin(i * 12.99 + j * 78.23) * 43758.55; return v - Math.floor(v); };

  // each shape: how it is made, on mesh m
  const G = {
    // ---- a patio chair: a bent tube down each side for leg, arm and leg again, slats in a frame, the back's stiles raked
    'chair-frame': (m) => {
      for (const s of [-0.25, 0.25]) { rod(m, bend([[0.24, s, -0.08], [0.2, s, 0.62], [-0.2, s, 0.64], [-0.27, s, -0.08]], 0.09), 0.013, 7); box(m, 0, s, 0.652, 0.17, 0.024, 0.009, 0.007); }
      for (const s of [-0.215, 0.215]) rod(m, bend([[0.22, s, 0.425], [-0.18, s, 0.405], [-0.3, s, 0.93]], 0.08), 0.012, 7);
      tube(m, [0.22, -0.25, 0.42], [0.22, 0.25, 0.42], 0.011, 7); tube(m, [-0.21, -0.25, 0.4], [-0.21, 0.25, 0.4], 0.011, 7); tube(m, [-0.295, -0.215, 0.92], [-0.295, 0.215, 0.92], 0.013, 7);
    },
    'chair-seat': (m) => {
      for (let i = 0; i < 6; i++) { const x = 0.2 - i * 0.068; box(m, x, 0, 0.443 - i * 0.004, 0.028, 0.212, 0.008, 0.005); }
      for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.145, a = [-0.187 - 0.11 * t, -0.205, 0.44 + 0.49 * t], b = [a[0], 0.205, a[2]]; board(m, a, b, 0.055, 0.014, ONE, [1, 0, 0.22], 0.005); }
    },
    // ---- tables: a slatted top in a rim on four splayed legs; a round one on a turned foot (1 m across, scaled)
    'table-frame': (m) => {
      for (const s of [-0.48, 0.48]) { box(m, 0, s, 0.715, 0.5, 0.02, 0.022, 0.008); box(m, s, 0, 0.715, 0.02, 0.5, 0.022, 0.008); }
      box(m, 0, 0, 0.7, 0.46, 0.025, 0.012, 0.004); for (const a of [-1, 1]) for (const b of [-1, 1]) K().tube(m, [a * 0.45, b * 0.44, 0.7], [a * 0.47, b * 0.47, -0.08], 0.022, 8, ONE, 0.015);
    },
    'table-top': (m) => { for (let i = 0; i < 9; i++) box(m, 0, -0.41 + i * 0.1025, 0.733, 0.462, 0.0455, 0.011, 0.005); },
    'round-frame': (m) => {
      turned(m, [0, 0, 0], [[-0.08, 0.05], [0.05, 0.045], [0.12, 0.06], [0.2, 0.034], [0.55, 0.03], [0.62, 0.05], [0.69, 0.11], [0.7, 0.11]], 12, ONE, [false, true]);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); rod(m, bend([[c * 0.03, s * 0.03, 0.17], [c * 0.2, s * 0.2, 0.12], [c * 0.42, s * 0.42, 0.0], [c * 0.47, s * 0.47, 0.0]], 0.1, 3), 0.018, 6); }
      K().torus(m, [0, 0, 0.715], UP, 0.985, 0.018, 28, 6, ONE);
    },
    'round-top': (m) => { turned(m, [0, 0, 0], [[0.704, 0.02], [0.704, 0.97], [0.712, 0.985], [0.724, 0.985], [0.732, 0.97], [0.732, 0.02]], 28, ONE, [false, true]); for (const r of [0.35, 0.68]) K().ring(m, [0, 0, 0.733], UP, r, 0.006, 24, [0.62, 0.62, 0.62]); },
    // ---- a market umbrella (1 m to the eaves, scaled): eight panels sagging between the ribs, a scalloped valance, a vent
    'umbrella-cloth': (m) => {
      const n = 8, { unit, cross, sub } = K(), P = (i, t, sag) => { const a = (i / n) * PI * 2, r = 0.1 + 0.9 * t; return [Math.cos(a) * r * sag, Math.sin(a) * r * sag, 2.44 - 0.42 * Math.pow(t, 1.25) - (1 - sag) * 0.45]; };
      const face = (a, b, c, d, k) => { const nn = unit(cross(sub(b, a), sub(d, a))), u = nn[2] < 0 ? nn.map((v) => -v) : nn; m.quad(a, b, c, d, u, k); m.quad(a, b, c, d, u.map((v) => -v), K().shade(k, 0.62)); };
      for (let i = 0; i < n; i++) { const k = i % 2 ? ONE : [0.94, 0.94, 0.94]; for (let j = 0; j < 4; j++) for (let h = 0; h < 4; h++) { const sg = (q, t) => 1 - 0.076 * 4 * q * (1 - q) * (0.4 + 0.6 * t), at = (q, t) => P(i + q, t, sg(q, t)); face(at(h / 4, j / 4), at((h + 1) / 4, j / 4), at((h + 1) / 4, (j + 1) / 4), at(h / 4, (j + 1) / 4), k); }
        for (let h = 0; h < 6; h++) { const q0 = h / 6, q1 = (h + 1) / 6, e = (q) => { const p = P(i + q, 1, 1 - 0.076 * 4 * q * (1 - q)); return [p, [p[0] * 1.005, p[1] * 1.005, p[2] - 0.075 - 0.035 * Math.abs(Math.sin(q * PI * 3))]]; }, [a, a2] = e(q0), [b, b2] = e(q1), am = ((i + 0.5) / n) * PI * 2, o = [Math.cos(am), Math.sin(am), 0]; m.quad(a, b, b2, a2, o, K().shade(k, 0.9)); m.quad(a, b, b2, a2, o.map((v) => -v), K().shade(k, 0.6)); } }
      turned(m, [0, 0, 2.43], [[0, 0.19], [0.055, 0.05], [0.06, 0.02]], 16, [0.97, 0.97, 0.97], [false, true]);
    },
    'umbrella-pole': (m) => {
      const wood = lin(0x9a7348), brass = lin(0x8d8a80), n = 8; tube(m, [0, 0, 0], [0, 0, 2.5], 0.021, 10, wood); turned(m, [0, 0, 2.48], [[0, 0.02], [0.03, 0.032], [0.06, 0.026], [0.09, 0.004]], 10, wood, [false, false]);
      turned(m, [0, 0, 1.78], [[0, 0.04], [0.07, 0.04]], 12, brass); turned(m, [0, 0, 2.36], [[0, 0.045], [0.06, 0.045]], 12, brass); turned(m, [0, 0, 1.25], [[0, 0.03], [0.05, 0.03]], 10, brass); tube(m, [0.02, 0, 1.275], [0.09, 0, 1.275], 0.007, 6, brass); tube(m, [0.09, 0, 1.275], [0.09, 0, 1.22], 0.008, 6, wood);
    },
    'umbrella-ribs': (m) => { const wood = lin(0x9a7348); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, c = Math.cos(a), s = Math.sin(a); tube(m, [c * 0.05, s * 0.05, 2.41], [c * 0.99, s * 0.99, 2.005], 0.008, 5, wood); tube(m, [c * 0.03, s * 0.03, 1.83], [c * 0.52, s * 0.52, 2.225], 0.007, 5, wood); } },
    'umbrella-foot': (m) => turned(m, [0, 0, 0], [[-0.02, 0.23], [0.03, 0.23], [0.055, 0.2], [0.07, 0.07], [0.2, 0.034], [0.21, 0.03]], 18, lin(0x4a4c4e), [false, true]),
    // ---- a chaise: a tube frame on wheels at the foot, webbing, a thick pad in quilted sections, the back propped up
    'lounger-frame': (m) => {
      for (const s of [-0.3, 0.3]) { rod(m, bend([[-0.92, s, 0.27], [0.92, s, 0.27]], 0.05), 0.016, 7); tube(m, [-0.42, s, 0.27], [-0.86, s, 0.7], 0.014, 7); tube(m, [-0.72, s, 0.55], [-0.62, s, 0.27], 0.01, 6); rod(m, bend([[0.8, s, 0.27], [0.76, s, -0.06]], 0.05), 0.015, 7); tube(m, [-0.7, s, 0.27], [-0.74, s, 0.09], 0.014, 7); K().revolve(m, [-0.74, s * 1.1 - 0.02, 0.07], S, [[0, 0.075], [0.04, 0.075]], 14, lin(0x2a2b2d)); }
      for (const [x, z] of [[-0.92, 0.27], [0.92, 0.27], [-0.86, 0.7], [0.3, 0.27], [-0.42, 0.27]]) tube(m, [x, -0.3, z], [x, 0.3, z], 0.013, 7); tube(m, [-0.74, -0.33, 0.07], [-0.74, 0.33, 0.07], 0.008, 6);
    },
    'lounger-pad': (m) => {
      for (let i = 0; i < 4; i++) box(m, 0.74 - i * 0.325, 0, 0.325, 0.159, 0.285, 0.042, 0.026); const { unit, cross } = K(), e = unit([-0.44, 0, 0.43]), up = cross(S, e).map((v) => -v), n = up[2] < 0 ? up.map((v) => -v) : up;
      for (let i = 0; i < 2; i++) { const t = 0.15 + i * 0.3; K().rbox(m, [-0.42 + e[0] * t + n[0] * 0.05, 0, 0.27 + e[2] * t + n[2] * 0.05], e, 0.147, S, 0.285, n, 0.042, 0.026, ONE); } K().rbox(m, [-0.42 + e[0] * 0.46 + n[0] * 0.125, 0, 0.27 + e[2] * 0.46 + n[2] * 0.125], e, 0.1, S, 0.21, n, 0.045, 0.035, [0.93, 0.93, 0.93]);
    },
    // ---- a garden bench: a cast end each side, curled at the arm, and slats screwed to it
    'bench-frame': (m) => { for (const s of [-0.68, 0.68]) { rod(m, bend([[0.24, s, -0.06], [0.18, s, 0.4], [-0.16, s, 0.4], [-0.27, s, 0.9]], 0.07), 0.02, 7); rod(m, bend([[-0.13, s, 0.4], [-0.24, s, -0.06]], 0.04), 0.02, 7); rod(m, bend([[-0.21, s, 0.63], [0.12, s, 0.66], [0.25, s, 0.6], [0.23, s, 0.52], [0.17, s, 0.55]], 0.06), 0.016, 7); tube(m, [0.19, s, 0.4], [0.17, s, 0.62], 0.013, 6); for (const x of [0.24, -0.24]) turned(m, [x, s, -0.02], [[0, 0.04], [0.02, 0.035], [0.03, 0.02]], 10, ONE, [false, true]); } tube(m, [-0.03, -0.68, 0.3], [-0.03, 0.68, 0.3], 0.011, 6); },
    'bench-slats': (m) => { for (let i = 0; i < 5; i++) box(m, 0.18 - i * 0.082, 0, 0.435 - (i === 0 ? 0.006 : 0), 0.034, 0.76, 0.013, 0.008); for (let i = 0; i < 4; i++) { const t = i / 3, x = -0.178 - t * 0.075, z = 0.52 + t * 0.34; board(m, [x, -0.76, z], [x, 0.76, z], 0.075, 0.024, ONE, [1, 0, 0.22], 0.008); } },
    // ---- an Adirondack chair: a fan of round-topped back boards in an arc, a curved seat, wide arms on brackets
    adirondack: (m) => {
      const { unit } = K(); for (const s of [-0.27, 0.27]) { board(m, [0.36, s, 0.33], [-0.52, s, 0.03], 0.1, 0.024, ONE, S, 0.006); box(m, 0.31, s * 1.1, 0.24, 0.05, 0.013, 0.32, 0.006); board(m, [0.42, s * 1.32, 0.575], [-0.4, s * 1.24, 0.555], 0.13, 0.024, ONE, UP, 0.01); box(m, 0.31, s * 1.24, 0.5, 0.035, 0.03, 0.06, 0.01, [0.9, 0.9, 0.9]); }
      for (let i = 0; i < 7; i++) { const t = i / 6, x = 0.36 - t * 0.58, z = 0.365 - t * 0.19 - 0.02 * Math.sin(t * PI); board(m, [x, -0.285, z], [x, 0.285, z], 0.088, 0.02, i % 2 ? ONE : [0.95, 0.95, 0.95], unit([0.3, 0, 1]), 0.006); }
      for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, y0 = a * 0.2, y1 = a * 0.31, top = 1.0 - 0.13 * a * a, bow = 0.045 * (1 - a * a), A = [-0.19 - bow, y0, 0.2], B = [-0.53 - bow, y1, top], w = 0.079, f = unit([1, -a * 0.35, 0.4]); board(m, A, B, w, 0.018, i % 2 ? [0.95, 0.95, 0.95] : ONE, f, 0.006); const d = unit([B[0] - A[0], B[1] - A[1], B[2] - A[2]]); K().revolve(m, [B[0] - f[0] * 0.009, B[1] - f[1] * 0.009, B[2] - f[2] * 0.009], f, [[0, w / 2], [0.018, w / 2]], 12, i % 2 ? [0.95, 0.95, 0.95] : ONE); void d; }
      board(m, [-0.33, -0.3, 0.52], [-0.33, 0.3, 0.52], 0.07, 0.022, [0.9, 0.9, 0.9], X, 0.006); board(m, [-0.24, -0.27, 0.25], [-0.24, 0.27, 0.25], 0.07, 0.022, [0.9, 0.9, 0.9], X, 0.006);
    },
    // ---- a kettle grill: bowl and lid turned, the seam between, vent, handles, three legs, two wheels, the ash pan
    grill: (m) => {
      const enamel = lin(0x17181a), steel = lin(0xa4a8ab), wood = lin(0x6a4a30), c = [0, 0, 0], q = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
      turned(m, c, [[0.58, 0.05], [0.6, 0.14], [0.66, 0.225], [0.74, 0.27], [0.82, 0.284]], 22, enamel, [true, false]); turned(m, c, [[0.815, 0.292], [0.835, 0.292], [0.9, 0.275], [0.97, 0.225], [1.02, 0.14], [1.045, 0.04], [1.047, 0.001]], 22, enamel, [true, false]); K().torus(m, [0, 0, 0.82], UP, 0.288, 0.007, 22, 5, steel);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.5; tube(m, q(a, 0.2, 0.64), q(a, 0.31, i === 2 ? -0.06 : 0.07), 0.012, 7, steel); } for (const i of [0, 1]) { const a = (i / 3) * PI * 2 + 0.5, p = q(a, 0.32, 0.07); K().revolve(m, [p[0], p[1] - 0.015, p[2]], S, [[0, 0.03], [0.004, 0.072], [0.026, 0.072], [0.03, 0.03]], 14, lin(0x232425)); }
      turned(m, [0, 0, 0.36], [[0, 0.15], [0.012, 0.16], [0.035, 0.165]], 16, steel, [true, false]); tube(m, [0, 0, 0.38], [0, 0, 0.58], 0.018, 8, steel); K().ring(m, [0, 0, 0.24], UP, 0.255, 0.006, 16, steel);
      rod(m, bend([[0.02, -0.075, 1.03], [0.02, -0.065, 1.1], [0.02, 0.065, 1.1], [0.02, 0.075, 1.03]], 0.03, 3), 0.007, 6, steel); tube(m, [0.02, -0.055, 1.1], [0.02, 0.055, 1.1], 0.015, 8, wood); turned(m, [0.13, 0.08, 1.0], [[0, 0.035], [0.012, 0.035]], 10, steel); for (const s of [-1, 1]) { rod(m, bend([[-0.06, s * 0.28, 0.78], [-0.05, s * 0.35, 0.78], [0.05, s * 0.35, 0.78], [0.06, s * 0.28, 0.78]], 0.03, 3), 0.007, 6, steel); box(m, 0, s * 0.35, 0.78, 0.045, 0.012, 0.014, 0.008, wood); }
    },
    // ---- a gas grill: a rolled hood with its bar and dial, a row of knobs, cupboard doors, shelves with hooks, casters
    biggrill: (m) => {
      const st = lin(0xaeb2b5), dk = lin(0x232528), mid = lin(0x8b9093), { sweepPath } = K();
      box(m, 0, 0, 0.44, 0.27, 0.42, 0.34, 0.012, dk); for (const s of [-1, 1]) { box(m, 0.278, s * 0.205, 0.41, 0.008, 0.195, 0.28, 0.006, st); tube(m, [0.305, s * 0.04, 0.32], [0.305, s * 0.04, 0.58], 0.009, 7, mid); for (const z of [0.33, 0.57]) tube(m, [0.28, s * 0.04, z], [0.305, s * 0.04, z], 0.006, 5, mid); }
      box(m, 0.02, 0, 0.81, 0.29, 0.44, 0.055, 0.014, st); for (let i = 0; i < 4; i++) { const y = -0.27 + i * 0.18; K().revolve(m, [0.308, y, 0.81], X, [[0, 0.034], [0.008, 0.032], [0.012, 0.024], [0.035, 0.021], [0.038, 0.001]], 12, dk, [false, false]); }
      const prof = []; for (let i = 0; i <= 8; i++) { const a = -0.1 + (i / 8) * (PI / 2 + 0.35); prof.push([Math.cos(a) * 0.27, 0.88 + Math.sin(a) * 0.27]); } prof.push([-0.26, 1.08], [-0.26, 0.87]); const L = prof.length; for (let i = 0; i < L - 1; i++) { const a = prof[i], b = prof[i + 1], n = K().unit([b[1] - a[1], 0, -(b[0] - a[0])]); m.quad([a[0], -0.41, a[1]], [a[0], 0.41, a[1]], [b[0], 0.41, b[1]], [b[0], -0.41, b[1]], n, st); } for (const s of [-1, 1]) for (let i = 0; i < L - 1; i++) m.tri([0, s * 0.41, 0.95], [prof[i][0], s * 0.41, prof[i][1]], [prof[i + 1][0], s * 0.41, prof[i + 1][1]], [0, s, 0], dk);
      tube(m, [0.315, -0.34, 0.99], [0.315, 0.34, 0.99], 0.014, 9, mid); for (const s of [-0.3, 0.3]) tube(m, [0.25, s, 0.985], [0.315, s, 0.99], 0.01, 6, mid); K().revolve(m, [0.215, 0, 1.045], K().unit([0.8, 0, 0.6]), [[0, 0.042], [0.014, 0.042], [0.015, 0.036]], 14, mid); K().revolve(m, [0.228, 0, 1.055], K().unit([0.8, 0, 0.6]), [[0, 0.034], [0.003, 0.034]], 12, lin(0xf2f0e8));
      for (const s of [-1, 1]) { box(m, 0.01, s * 0.65, 0.855, 0.24, 0.2, 0.014, 0.01, st); board(m, [0, s * 0.45, 0.6], [0, s * 0.72, 0.84], 0.03, 0.02, mid, X); for (let i = 0; i < 3; i++) tube(m, [0.255, s * (0.55 + i * 0.09), 0.845], [0.275, s * (0.55 + i * 0.09), 0.815], 0.004, 5, mid); } tube(m, [0.27, 0.6, 0.82], [0.272, 0.6, 0.52], 0.006, 5, mid); box(m, 0.272, 0.6, 0.5, 0.004, 0.035, 0.05, 0.003, mid);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { K().revolve(m, [a * 0.21, b * 0.36 - 0.014, 0.045], S, [[0, 0.045], [0.028, 0.045]], 12, dk); box(m, a * 0.21, b * 0.36, 0.09, 0.02, 0.022, 0.02, 0.004, mid); } void sweepPath;
    },
    // ---- a ring of rough stones round a bed of ash, a stack of split logs in it, coals underneath
    firepit: (m) => {
      const { unit, rbox } = K(), n = 13; for (const [row, z, R] of [[0, 0.03, 0.51], [1, 0.22, 0.5]]) for (let i = 0; i < n; i++) { const a = ((i + row * 0.5) / n) * PI * 2, f = 0.86 + hash(i, row) * 0.24, k = lin([0x9a948a, 0x857f76, 0xa59e92, 0x8d8a86][Math.floor(hash(i, row + 7) * 4)]), t = a + (hash(i, row + 3) - 0.5) * 0.14, e = [Math.cos(t), Math.sin(t), 0]; rbox(m, [Math.cos(a) * R, Math.sin(a) * R, z + (row ? hash(i, 5) * 0.02 : 0)], e, 0.09 * f, [-e[1], e[0], 0], 0.117 * (0.93 + hash(i, row + 9) * 0.1), unit([hash(i, 1) * 0.08 - 0.04, 0, 1]), 0.1, 0.028, k); }
      turned(m, [0, 0, 0], [[0.02, 0.45], [0.09, 0.4], [0.12, 0.2], [0.125, 0.01]], 16, lin(0x4a4542), [false, false]); for (let i = 0; i < 14; i++) { const a = hash(i, 11) * PI * 2, r = hash(i, 12) * 0.22, s = 0.022 + hash(i, 13) * 0.025; box(m, Math.cos(a) * r, Math.sin(a) * r, 0.135, s, s * 0.8, s * 0.7, s * 0.3, i % 3 ? lin(0x1c1a19) : lin(0xe8702a)); }
      const bark = lin(0x4e3826), cut = lin(0xb48a5a); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + 0.3, b = [Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.14], t = [Math.cos(a + 0.25) * 0.045, Math.sin(a + 0.25) * 0.045, 0.43 + hash(i, 21) * 0.05]; tube(m, b, t, 0.042, 8, i % 2 ? bark : lin(0x3a2a1e)); K().disc(m, t, unit([t[0] - b[0], t[1] - b[1], t[2] - b[2]]), 0.035, 8, cut); }
    },
    // ---- a clay pot on its saucer, turned with a rolled rim; a mound of leaves; the flowers over them take their color
    'planter-pot': (m) => {
      const clay = lin(0xa8623f); turned(m, [0, 0, 0], [[-0.03, 0.2], [0.02, 0.22], [0.035, 0.22], [0.035, 0.17]], 18, clay, [false, false]); turned(m, [0, 0, 0], [[0.02, 0.15], [0.1, 0.175], [0.32, 0.232], [0.325, 0.255], [0.385, 0.262], [0.4, 0.25], [0.395, 0.228], [0.36, 0.222]], 20, clay, [false, false]); K().disc(m, [0, 0, 0.365], UP, 0.224, 16, lin(0x35281f));
      leaves(m, 46, 0.36, 0.27, 0.34, [0x4a7a3b, 0x3d6e35, 0x5d8a3e]);
    },
    'planter-bloom': (m) => { for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.03 + 0.25 * Math.sqrt(i / 17), z = 0.68 - r * r * 2.6 + hash(i, 31) * 0.05; petals(m, [Math.cos(a) * r, Math.sin(a) * r, z], 0.042 + hash(i, 32) * 0.014, [Math.cos(a) * r * 2.4, Math.sin(a) * r * 2.4, 1]); } },
    // ---- the porch's: a side table, an armchair of broad slats, a rocker with spindles, a long bench
    sidetable: (m) => { turned(m, [0, 0, 0], [[0.485, 0.02], [0.49, 0.2], [0.5, 0.215], [0.515, 0.215], [0.522, 0.205], [0.522, 0.01]], 20, ONE, [false, false]); turned(m, [0, 0, 0], [[0, 0.03], [0.1, 0.026], [0.2, 0.034], [0.35, 0.022], [0.49, 0.05]], 10, ONE, [false, false]); for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.4; rod(m, bend([[0, 0, 0.16], [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.11], [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.008]], 0.05, 3), 0.012, 6); } },
  };
  // ---- what is planted: leaves over a dark middle, each the size of the plain shape it takes the place of
  // one leaf at c on a face looking out along o: folded down its middle, pointed, lying any way round
  const leaf = (m, c, o, l, i, top) => {
    const { unit, cross, add, scl } = K(), s = unit(cross(Math.abs(o[2]) > 0.95 ? X : UP, o)), up = cross(o, s), w = hash(i, 51) * PI * 2, d = unit(add(add(scl(up, Math.cos(w)), s, Math.sin(w)), o, (hash(i, 54) - 0.3) * 0.7)), e = unit(cross(o, d)), h = l * (0.26 + 0.1 * hash(i, 55)), t = hash(i, 53), k = 0.66 + 0.42 * t * t + 0.2 * top, b = add(c, d, -l * 0.5), tip = add(c, d, l * 0.5), mid = add(c, o, l * 0.1), kk = [k * (0.94 + 0.14 * hash(i, 56)), k, k * 0.92], k2 = kk.map((x) => x * 0.88), n1 = unit(add(o, e, 0.3)), n2 = unit(add(o, e, -0.3));
    m.tri(b, add(mid, e, h), tip, o, kk, o, n1, o); m.tri(b, tip, add(mid, e, -h), o, k2, o, o, n2);
  };
  // (round, 1 across the half and 1 high: two of them, so that neighbors in a row are not alike)
  for (const v of [0, 1]) G['shrub-' + v] = (m) => {
    const { unit } = K(), at = (a, lat, f) => { const r = Math.cos(lat) * f; return [Math.cos(a) * r, Math.sin(a) * r, 0.36 + 0.64 * Math.sin(lat) * f]; }, lump = (a, lat) => 1 + 0.06 * Math.sin(a * 3 + v * 2 + lat * 4) + 0.04 * Math.cos(a * 5 - lat * 7 + v);
    const n = 10, nn = (p) => unit([p[0], p[1], p[2] - 0.3]); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const q = (x, y) => { const a = (x / n) * PI * 2, lat = -0.5 + (y / 4) * (PI / 2 + 0.5); return at(a, lat, 0.87 * lump(a, lat)); }, a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1), s = 0.4 + 0.09 * j; m.tri(a, b, c, nn(a), [s, s, s], nn(a), nn(b), nn(c)); if (j < 3) m.tri(a, c, d, nn(a), [s, s, s], nn(a), nn(c), nn(d)); }
    for (let i = 0, N = 250; i < N; i++) { const lat = Math.asin(-0.42 + (1.41 * (i + hash(i, 61 + v))) / N), a = hash(i, 62 + v) * PI * 2, c = at(a, lat, (0.88 + 0.09 * hash(i, 63)) * lump(a, lat)); leaf(m, c, unit([c[0], c[1], (c[2] - 0.3) * 1.2]), 0.15 + 0.08 * hash(i, 64), i + v * 300, Math.max(0, Math.sin(lat))); }
  };
  // (a clipped cone, 1 across the half and 1 high)
  G['shrub-cone'] = (m) => {
    const { unit } = K(), n = 12; for (let i = 0; i < n; i++) { const P = (a) => [Math.cos((a / n) * PI * 2) * 0.92, Math.sin((a / n) * PI * 2) * 0.92, 0], a = P(i), b = P(i + 1), nn = (p) => unit([p[0], p[1], 0.35]); m.tri(a, b, [0, 0, 0.97], nn(a), [0.45, 0.45, 0.45], nn(a), nn(b), nn([a[0] + b[0], a[1] + b[1]])); }
    for (let i = 0, N = 300; i < N; i++) { const z = 1 - Math.sqrt(1 - (i + hash(i, 71)) / N), a = hash(i, 72) * PI * 2, r = (1 - z) * (0.9 + 0.09 * hash(i, 73)); leaf(m, [Math.cos(a) * r, Math.sin(a) * r, z * 0.985], unit([Math.cos(a), Math.sin(a), 0.35]), 0.12 + 0.07 * hash(i, 74), i + 900, z); }
  };
  // (over a length of clipped hedge: 1.2 long, a tall one 1 m through and 2.1 high, a low one 0.7 and 0.8; narrower at the top)
  Y.HEDGE = { 'hedge-tall': [1.2, 1, 2.1, 860, 0.13], 'hedge-low': [1.2, 0.7, 0.8, 170], 'hedge-box': [0.9, 0.24, 0.37, 150, 0.065, 1] }; // (long, through, high, leaves, a leaf's size, how wide at the top)
  for (const name of Object.keys(Y.HEDGE)) G[name] = (m) => {
    const [L, W, H, N, l0 = 0.12, top = 0.72] = Y.HEDGE[name], { unit } = K(), side = H * L, cap = W * top * L, all = side * 2 + cap, lean = (W * (1 - top)) / 2 / H, big = (i) => l0 * (1 + 0.58 * hash(i, 84)); for (let i = 0; i < N; i++) { const q = ((i + 0.5) / N) * all, x = (hash(i, 81) - 0.5) * L, f = hash(i, 82), bump = 0.02 * hash(i, 83); if (q < side * 2) { const s = q < side ? 1 : -1, z = 0.03 + f * (H - 0.03); leaf(m, [x, s * (W / 2 - z * lean + bump), z], unit([0, s, lean + 0.1]), big(i), i, z / H - 0.3); } else leaf(m, [x, (f - 0.5) * W * top, H + bump], [0, 0, 1], big(i), i, 0.9); }
  };
  // (the leaves over a hedge's end, facing x: as wide and high as its kind)
  for (const [name, W, H, N, l0] of [['hedge-end-tall', 1, 2.1, 200, 0.13], ['hedge-end-low', 0.7, 0.8, 60, 0.12]]) G[name] = (m) => { for (let i = 0; i < N; i++) { const z = 0.03 + ((i + 0.5) / N) * (H - 0.04), wide = W * (1 - (0.28 * z) / H); leaf(m, [0.01 + 0.02 * hash(i, 86), (hash(i, 87) - 0.5) * wide, z], [0.98, 0, 0.2], l0 * (1 + 0.5 * hash(i, 88)), i, z / H - 0.3); } };
  // a mound of leaves: folded blades leaning out from the middle
  function leaves(m, n, z, R, h, ks) {
    const { unit, cross, add } = K(); for (let i = 0; i < n; i++) { const a = i * 2.39996, t = Math.sqrt((i + 0.5) / n), r = R * t, lean = 0.25 + t * 0.9, o = [Math.cos(a), Math.sin(a), 0], d = unit([o[0] * lean, o[1] * lean, 1]), s = unit(cross(d, UP)), l = h * (0.5 + 0.3 * hash(i, 41)) * (1.15 - t * 0.45), w = 0.04 + hash(i, 42) * 0.02, b = [o[0] * r * 0.45, o[1] * r * 0.45, z], mid = add(b, d, l * 0.6), tip = add(add(b, d, l), o, 0.05 * t + 0.01), k = lin(ks[i % ks.length]), nr = unit(cross(s, d)), up = nr[2] < 0 ? nr.map((v) => -v) : nr; for (const g of [1, -1]) { const nn = g > 0 ? up : up.map((v) => -v), kk = g > 0 ? k : K().shade(k, 0.75); m.tri(b, add(mid, s, w), add(mid, s, -w), nn, kk); m.tri(add(mid, s, w), tip, add(mid, s, -w), nn, K().shade(kk, 1.12)); } }
  }
  function petals(m, c, r, out) {
    const { unit, cross, add, basis } = K(), d = unit(out), [u, v] = basis(d), n = 5; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, q = (t, s, z) => add(add(add(c, u, Math.cos(t) * s), v, Math.sin(t) * s), d, z), k = i % 2 ? ONE : [0.92, 0.92, 0.92]; m.tri(c, q(a - 0.55, r, r * 0.35), q(a + 0.55, r, r * 0.35), d, k); m.tri(c, q(a - 0.55, r, r * 0.35), q(a + 0.55, r, r * 0.35), d.map((x) => -x), k); } m.tri(add(add(c, d, r * 0.3), u, r * 0.28), add(add(c, d, r * 0.3), v, r * 0.28), add(add(c, d, r * 0.3), u, -r * 0.28), d, lin(0xe8b830)); void cross;
  }
  // (porch seating: the seat, what carries it, and its back, in the porch's two colors)
  Object.assign(G, {
    'rocker-frame': (m) => {
      for (const s of [-0.21, 0.21]) { const arc = Array.from({ length: 11 }, (_, i) => { const f = -0.42 + (0.8 * i) / 10; return [f, s * 0.95, 0.028 + 0.1 * ((f + 0.03) / 0.38) ** 2]; }); K().sweepPath(m, arc, K().rrect(0.017, 0.022, 0.006, 2), ONE, S, { smooth: true }); for (const f of [-0.17, 0.18]) turned(m, [f, s * 0.95, 0], [[0.05, 0.015], [0.14, 0.021], [0.2, 0.014], [0.26, 0.022], [0.41, 0.017]], 9, ONE, [false, false]); turned(m, [0.18, s * 1.1, 0], [[0.43, 0.014], [0.5, 0.02], [0.56, 0.013], [0.64, 0.016]], 8, ONE, [false, false]); board(m, [0.25, s * 1.14, 0.655], [-0.25, s * 1.08, 0.67], 0.055, 0.022, ONE, UP, 0.009); tube(m, [-0.18, s * 0.93, 0.42], [-0.31, s * 0.93, 1.07], 0.017, 9); }
      for (const [f, z] of [[0.18, 0.22], [-0.17, 0.24]]) tube(m, [f, -0.2, z], [f, 0.2, z], 0.011, 7); board(m, [-0.302, -0.215, 1.03], [-0.302, 0.215, 1.03], 0.13, 0.022, ONE, [1, 0, 0.2], 0.01); board(m, [-0.205, -0.19, 0.56], [-0.205, 0.19, 0.56], 0.04, 0.02, ONE, [1, 0, 0.2], 0.008); for (let i = 0; i < 6; i++) { const y = -0.155 + i * 0.062; tube(m, [-0.207, y, 0.57], [-0.29, y * 1.05, 0.98], 0.009, 6); }
    },
    'rocker-seat': (m) => { for (let i = 0; i < 6; i++) box(m, 0.21 - i * 0.078, 0, 0.428 - 0.012 * Math.sin((i / 5) * PI), 0.036, 0.22, 0.011, 0.006); },
    'armchair-frame': (m) => { for (const s of [-0.27, 0.27]) { box(m, 0.2, s, 0.26, 0.026, 0.024, 0.28, 0.006); board(m, [-0.22, s, -0.02], [-0.42, s, 0.9], 0.05, 0.045, ONE, X, 0.006); board(m, [0.29, s * 1.06, 0.565], [-0.36, s * 1.06, 0.555], 0.105, 0.024, ONE, UP, 0.01); box(m, -0.01, s, 0.305, 0.23, 0.013, 0.035, 0.005); } box(m, 0.215, 0, 0.3, 0.013, 0.25, 0.04, 0.005); for (const [z, h] of [[0.9, 0.05], [0.42, 0.03]]) { const x = -0.225 - ((z - 0.02) / 0.92) * 0.2; board(m, [x, -0.25, z], [x, 0.25, z], h * 2, 0.022, ONE, [1, 0, 0.22], 0.007); } },
    'armchair-seat': (m) => { box(m, 0, 0, 0.375, 0.225, 0.24, 0.045, 0.03); for (let i = 0; i < 6; i++) { const y = -0.2 + i * 0.08; board(m, [-0.3, y, 0.43], [-0.4, y, 0.86], 0.058, 0.014, ONE, [1, 0, 0.22], 0.005); } K().rbox(m, [-0.24, 0, 0.6], K().unit([-0.22, 0, 1]), 0.17, S, 0.23, K().unit([1, 0, 0.22]), 0.04, 0.03, [0.95, 0.95, 0.95]); },
  });

  // ---- flowers: a stem and its leaves (1 high), and each kind's head at true size, its middle at the top of the stem
  // a blade along pts, w[i] wide at each, lying across `side`
  const blade = (m, pts, w, side, k = ONE) => { const { sub, cross, unit, add, shade } = K(); for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n0 = unit(cross(sub(b, a), side)), n = n0[2] < 0 ? n0.map((v) => -v) : n0, c = shade(k, 0.8 + (0.25 * i) / pts.length), A = add(a, side, -w[i] / 2), B = add(a, side, w[i] / 2), C = add(b, side, w[i + 1] / 2), D = add(b, side, -w[i + 1] / 2); if (w[i + 1] < 0.002) m.tri(A, B, b, n, c); else m.quad(A, B, C, D, n, c); } };
  const pol = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z], round = (a) => [-Math.sin(a), Math.cos(a), 0];
  // a ring of n petals: from r0 out to r1, z0 to z1, widest (w) at the middle, that raised by b
  const whorl = (m, n, r0, r1, z0, z1, w, b, k = ONE, turn = 0) => { for (let i = 0; i < n; i++) { const a = turn + (i / n) * PI * 2, c = i % 2 ? k : K().shade(k, 0.9); blade(m, [pol(a, r0, z0), pol(a, (r0 + r1) / 2, (z0 + z1) / 2 + b), pol(a, r1, z1)], [w * 0.45, w, 0.001], round(a), c); } };
  Object.assign(G, {
    'flower-stem': (m) => { tube(m, [0, 0, 0], [0.008, 0.004, 1], 0.0055, 4, [0.95, 0.95, 0.95]); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, h = 0.45 + 0.2 * hash(i, 91), o = 0.07 + 0.05 * hash(i, 92); blade(m, [pol(a, 0.006, 0.02), pol(a, o * 0.45, h * 0.62), pol(a, o, h)], [0.014, 0.024, 0.001], round(a), [0.85 + 0.1 * (i % 3), 0.9 + 0.1 * (i % 3), 0.85]); } },
    'flower-tulip': (m) => { whorl(m, 3, 0.012, 0.034, -0.025, 0.09, 0.066, 0, [0.88, 0.88, 0.88], 0.5); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, r = i % 2 ? 0.045 : 0.041; blade(m, [pol(a, 0.01, -0.025), pol(a, r, 0.012), pol(a, r, 0.055), pol(a, 0.03, 0.095)], [0.018, 0.05, 0.048, 0.001], round(a), i % 2 ? ONE : [0.9, 0.9, 0.9]); } },
    'flower-daisy': (m) => { whorl(m, 11, 0.012, 0.072, 0.004, 0.006, 0.03, 0.008); turned(m, [0, 0, 0], [[0, 0.022], [0.012, 0.018], [0.017, 0.006]], 7, lin(0xe2a92c), [false, true]); },
    'flower-daffodil': (m) => { whorl(m, 6, 0.01, 0.07, 0.0, 0.012, 0.044, 0.006); turned(m, [0, 0, 0], [[0, 0.016], [0.03, 0.02], [0.046, 0.032]], 8, [1, 0.72, 0.5], [false, false]); },
    'flower-lavender': (m) => { for (let i = 0; i < 24; i++) { const t = i / 23, a = i * 2.4, r = 0.016 * (1.25 - t); leaf(m, pol(a, r, -0.03 + 0.25 * t), K().unit(pol(a, 1, 0.5)), 0.042 - 0.014 * t, i, t); } },
    'flower-iris': (m) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; blade(m, [pol(a, 0.008, 0), pol(a, 0.034, 0.05), pol(a, 0.012, 0.112)], [0.016, 0.052, 0.012], round(a)); const b = a + PI / 3; blade(m, [pol(b, 0.008, 0.005), pol(b, 0.045, 0.02), pol(b, 0.075, -0.02), pol(b, 0.078, -0.05)], [0.016, 0.04, 0.052, 0.012], round(b), [0.82, 0.82, 0.86]); blade(m, [pol(b, 0.012, 0.012), pol(b, 0.045, 0.025)], [0.008, 0.012], round(b), lin(0xe8b830)); } },
    'flower-sunflower': (m) => { const f = m.pos.length; whorl(m, 15, 0.06, 0.15, 0.0, 0.012, 0.05, 0.01); whorl(m, 13, 0.06, 0.135, -0.006, 0.0, 0.05, 0.006, [0.85, 0.85, 0.85], 0.2); turned(m, [0, 0, 0], [[-0.02, 0.04], [0, 0.07], [0.014, 0.062], [0.02, 0.03]], 12, lin(0x4a3018), [true, true]); const c = Math.cos(0.8), s = Math.sin(0.8); for (const L of [m.pos, m.nrm]) for (let i = f; i < L.length; i += 3) { const x = L[i], up = L[i + 1]; L[i] = x * c + up * s; L[i + 1] = up * c - x * s; } }, // (its face tipped to the sun)
    // (the plain ones, for further off: a stem and leaves in three triangles, a head in a few: 1 across the half, 1 high)
    'far-stem': (m) => { for (let i = 0; i < 3; i++) flatTri(m, pol(i * 2.094, 1, 0.03), pol((i + 1) * 2.094, 1, 0.03), [0, 0, 1], i ? ONE : [0.82, 0.82, 0.82]); },
    'far-head3': (m) => farHead(m, 3), 'far-head4': (m) => farHead(m, 4),
  });
  function flatTri(m, a, b, c, k) { const { sub, cross, unit } = K(); m.tri(a, b, c, unit(cross(sub(b, a), sub(c, a))), k); }
  function farHead(m, n) { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, b = a + (PI * 2) / n; flatTri(m, pol(a, 1, 0.35), pol(b, 1, 0.35), [0, 0, 1], i % 2 ? ONE : [0.9, 0.9, 0.9]); flatTri(m, pol(b, 1, 0.35), pol(a, 1, 0.35), [0, 0, -0.3], [0.72, 0.72, 0.72]); } }

  // ---- what grows in the vegetable beds, a plant to a shape, in its own colors
  const GR = [0x4a7a3b, 0x5d8a3e, 0x3d6e35, 0x6f9a4a].map((h) => () => lin(h)), grn = (i) => GR[i % 4]();
  // (a leaf in a color of its own)
  const leafK = (m, c, o, l, i, k) => { const f = m.col.length; leaf(m, c, o, l, i, 0.5); for (let j = f; j < m.col.length; j++) m.col[j] *= k[(j - f) % 3]; };
  const fruit = (m, c, r, k, n = 8) => turned(m, c, [[-r * 0.92, r * 0.35], [-r * 0.5, r * 0.88], [0.05 * r, r], [r * 0.6, r * 0.78], [r * 0.86, r * 0.3]], n, k, [true, true]);
  Object.assign(G, {
    'crop-tomato': (m) => {
      const wire = lin(0x9aa0a6), { unit } = K(); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; tube(m, pol(a, 0.17, 0), pol(a, 0.22, 1.25), 0.004, 5, wire); } for (const [z, r] of [[0.4, 0.186], [0.8, 0.202], [1.2, 0.218]]) K().torus(m, [0, 0, z], UP, r, 0.004, 14, 4, wire);
      for (let i = 0; i < 3; i++) rod(m, bend([[0, 0, 0], pol(i * 2.1, 0.07, 0.4), pol(i * 2.1 + 0.6, 0.09, 0.8 + i * 0.14)], 0.1, 3), 0.007, 5, grn(3));
      for (let i = 0; i < 120; i++) { const z = 0.1 + 1.08 * hash(i, 101), a = i * 2.4, r = (0.09 + 0.16 * hash(i, 102)) * (1.12 - 0.45 * (z / 1.25)), o = unit(pol(a, 1, 0.55)); leafK(m, pol(a, r, z), o, 0.1 + 0.06 * hash(i, 103), i, grn(i)); }
      for (let i = 0; i < 7; i++) { const a = i * 2.05 + 0.5; fruit(m, pol(a, 0.175, 0.28 + 0.1 * i), 0.034 + 0.008 * hash(i, 104), lin(i % 4 === 3 ? 0x8aa04a : 0xc8331f)); }
    },
    'crop-corn': (m) => {
      tube(m, [0, 0, 0], [0.02, 0.01, 1.5], 0.014, 7, grn(3), 0.007); for (let i = 0; i < 9; i++) { const a = i * PI + hash(i, 111) * 0.8, z = 0.18 + i * 0.145, L = 0.5 - Math.abs(i - 4) * 0.03; blade(m, [pol(a, 0.012, z), pol(a, L * 0.3, z + 0.2), pol(a, L * 0.62, z + 0.24), pol(a, L * 0.88, z + 0.12), pol(a, L, z - 0.03)], [0.03, 0.055, 0.052, 0.032, 0.001], round(a), i % 2 ? grn(0) : grn(1)); }
      for (let i = 0; i < 7; i++) blade(m, [[0.02, 0.01, 1.48], pol(i * 0.9, 0.05, 1.63), pol(i * 0.9, 0.1, 1.68)], [0.008, 0.012, 0.001], round(i * 0.9), lin(0xc9a860)); for (const [a, z] of [[0.7, 0.72], [3.6, 0.9]]) { tube(m, pol(a, 0.02, z), pol(a, 0.065, z + 0.17), 0.022, 7, grn(3), 0.012); for (let i = 0; i < 3; i++) blade(m, [pol(a, 0.065, z + 0.17), pol(a + i * 0.3 - 0.3, 0.09, z + 0.2), pol(a + i * 0.3 - 0.3, 0.1, z + 0.16)], [0.012, 0.01, 0.001], round(a), lin(0x7a4a28)); }
    },
    'crop-kale': (m) => { for (let i = 0; i < 15; i++) { const a = i * 2.4, t = i / 14, L = 0.26 - 0.1 * t, h = 0.14 + 0.24 * t, side = round(a), c = lin(i % 3 ? 0x4a6f5a : 0x5c8068); tube(m, pol(a, 0.01, 0.02), pol(a, L * 0.4, h * 0.7), 0.005, 4, lin(0x9fb890)); const n = 5, P = (j, s) => { const f = j / n, w = 0.075 * Math.sin(PI * Math.min(0.94, 0.16 + f * 0.8)) * (1 + (j % 2 ? 0.22 : -0.1)), q = pol(a, L * (0.35 + 0.65 * f), h * (0.62 + 0.75 * f - 0.42 * f * f) + (s ? (j % 2 ? 0.018 : -0.008) + w * 0.25 : 0)); return K().add(q, side, s * w); }; for (let j = 0; j < n; j++) for (const s of [-1, 1]) { flatTri(m, P(j, 0), P(j + 1, 0), P(j, s), K().shade(c, s > 0 ? 1 : 0.9)); flatTri(m, P(j + 1, 0), P(j + 1, s), P(j, s), K().shade(c, s > 0 ? 1.1 : 0.97)); } } },
    'crop-lettuce': (m) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, t = i / 21, L = 0.15 - 0.1 * t, h = 0.05 + 0.1 * t, s = round(a), k = 0.78 + 0.34 * t; blade(m, [pol(a, 0.012, 0.01), pol(a, L * 0.6, h * 0.75), pol(a, L, h + 0.012), pol(a, L * 1.04, h - 0.012 + 0.02 * hash(i, 121))], [0.03, 0.1 - 0.03 * t, 0.11 - 0.05 * t, 0.06], s, [k, k, k * 0.9]); } },
    'crop-carrot': (m) => { const { unit } = K(); for (let i = 0; i < 8; i++) { const a = i * 2.4, o = 0.05 + 0.05 * hash(i, 131), h = 0.16 + 0.08 * hash(i, 132); blade(m, [pol(a, 0.006, 0), pol(a, o * 0.5, h * 0.7), pol(a, o, h)], [0.005, 0.005, 0.004], round(a), grn(3)); for (let j = 0; j < 5; j++) { const f = 0.45 + j * 0.13; leafK(m, pol(a + (j % 2 ? 0.25 : -0.25), o * f, h * Math.min(1, f + 0.1)), unit([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 1]), 0.05, i * 5 + j, grn(3)); } } fruit(m, [0, 0, 0.004], 0.016, lin(0xd9772c), 6); },
    'crop-squash': (m) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.08 + 0.3 * Math.sqrt(hash(i, 141)), h = 0.16 + 0.16 * hash(i, 142), c = pol(a, r, h), R = 0.1 + 0.045 * hash(i, 143), n = 9; tube(m, pol(a, r * 0.3, 0), c, 0.007, 4, grn(3)); for (let j = 0; j < n; j++) { const P = (q) => { const t = (q / n) * PI * 2, f = R * (q % 3 === 0 ? 1.08 : 0.86); return [c[0] + Math.cos(t) * f, c[1] + Math.sin(t) * f, h + (q % 2 ? 0.022 : 0.034) - 0.12 * f * Math.cos(t - a)]; }; flatTri(m, c, P(j), P((j + 1) % n), K().shade(grn(i), j % 2 ? 1 : 0.9)); } } tube(m, [0.14, 0.05, 0.045], [0.31, 0.13, 0.05], 0.042, 9, lin(0xd89a2f), 0.028); fruit(m, [0.14, 0.05, 0.045], 0.043, lin(0xd89a2f)); fruit(m, [0.31, 0.13, 0.05], 0.028, lin(0xd89a2f)); for (const a of [2.2, 4.4]) whorl(m, 5, 0.01, 0.055, 0.17, 0.2, 0.045, 0, lin(0xeab02c), a); },
    // (0.6 of a row of poles: 0.32 to each side at the foot, scaled)
    'crop-bean': (m) => { const { unit } = K(), wood = lin(0x9c8468); for (const s of [-1, 1]) { tube(m, [s * 0.32, 0, -0.03], [-s * 0.05, 0, 1.8], 0.012, 6, wood); rod(m, [[s * 0.32, 0.03, 0], [s * 0.18, -0.03, 0.7], [s * 0.04, 0.025, 1.4]], 0.005, 4, grn(3)); for (let i = 0; i < 46; i++) { const t = (i + hash(i, 151)) / 46; leafK(m, [s * 0.32 * (1 - t) + (hash(i, 152) - 0.5) * 0.07, (hash(i, 153 + s) - 0.5) * 0.6 * (1 - t * 0.3), 0.06 + t * 1.55], unit([s, (hash(i, 154) - 0.5) * 0.8, 0.45]), 0.1 + 0.04 * hash(i, 155), i, grn(i)); } for (let i = 0; i < 5; i++) { const t = 0.2 + i * 0.15, x = s * (0.32 * (1 - t) + 0.045), y = (hash(i, 156 + s) - 0.5) * 0.45, z = 0.1 + t * 1.5; blade(m, [[x, y, z], [x + s * 0.01, y, z - 0.07], [x, y, z - 0.14]], [0.006, 0.011, 0.003], S, lin(0x7fae4a)); } } },
  });

  // ---- garden ornaments, turned from stone (the fountain's basins 1 across the half, scaled; its middle as it is)
  Object.assign(G, {
    urn: (m) => {
      box(m, 0, 0, 0.02, 0.26, 0.26, 0.05, 0.012); box(m, 0, 0, 0.27, 0.2, 0.2, 0.22, 0.008); for (const a of [0, 1, 2, 3]) { const c = Math.cos((a * PI) / 2), s = Math.sin((a * PI) / 2); box(m, c * 0.2, s * 0.2, 0.27, c ? 0.006 : 0.14, s ? 0.006 : 0.14, 0.15, 0.004, [0.9, 0.9, 0.9]); } box(m, 0, 0, 0.485, 0.245, 0.245, 0.022, 0.01);
      box(m, 0, 0, 0.525, 0.12, 0.12, 0.02, 0.006); turned(m, [0, 0, 0], [[0.54, 0.11], [0.56, 0.1], [0.585, 0.055], [0.615, 0.055], [0.625, 0.07], [0.635, 0.055], [0.66, 0.1], [0.7, 0.18], [0.75, 0.225], [0.8, 0.235], [0.85, 0.225], [0.89, 0.24], [0.915, 0.285], [0.94, 0.29], [0.95, 0.275], [0.93, 0.24]], 28, ONE, [false, false]);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; rod(m, [pol(a, 0.1, 0.655), pol(a, 0.185, 0.7), pol(a, 0.23, 0.75)], 0.012, 5, [0.96, 0.96, 0.96]); } K().disc(m, [0, 0, 0.925], UP, 0.245, 20, lin(0x3a2c22));
    },
    'urn-bloom': (m) => { const { unit } = K(); for (let i = 0; i < 17; i++) { const t = (i + 0.5) / 17, a = i * 2.4, l = Math.asin(1 - t * 0.95), c = [Math.cos(a) * Math.cos(l) * 0.29, Math.sin(a) * Math.cos(l) * 0.29, 1.02 + Math.sin(l) * 0.24]; petals(m, c, 0.05 + 0.015 * hash(i, 161), unit([c[0], c[1], c[2] - 1])); } },
    sundial: (m) => {
      turned(m, [0, 0, 0], [[-0.08, 0.3], [0.05, 0.3], [0.065, 0.285], [0.065, 0.22], [0.12, 0.22], [0.14, 0.2], [0.15, 0.13], [0.2, 0.1], [0.32, 0.13], [0.42, 0.115], [0.62, 0.07], [0.74, 0.065], [0.78, 0.09], [0.81, 0.08], [0.86, 0.15], [0.89, 0.22], [0.9, 0.24], [0.94, 0.24], [0.95, 0.23]], 28, ONE, [false, true]);
      const br = lin(0x8a6a34); turned(m, [0, 0, 0], [[0.95, 0.17], [0.958, 0.17], [0.961, 0.165]], 28, br, [false, true]); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; board(m, pol(a, 0.12, 0.963), pol(a, 0.155, 0.963), 0.009, 0.004, lin(0x4a3818), UP, 0.001); } for (const s of [-0.005, 0.005]) m.tri([-0.11, s, 0.96], [0.1, s, 0.96], [0.1, s, 1.12], [0, Math.sign(s), 0], br); board(m, [-0.11, 0, 0.96], [0.1, 0, 1.12], 0.011, 0.006, br, UP, 0.002); tube(m, [0.1, 0, 0.96], [0.1, 0, 1.12], 0.006, 6, br);
    },
    birdbath: (m) => {
      turned(m, [0, 0, 0], [[-0.08, 0.2], [0.03, 0.2], [0.05, 0.185], [0.055, 0.14], [0.09, 0.11], [0.13, 0.07], [0.22, 0.062], [0.34, 0.085], [0.44, 0.07], [0.58, 0.052], [0.63, 0.07], [0.65, 0.06], [0.68, 0.1], [0.73, 0.22], [0.78, 0.3], [0.815, 0.325], [0.84, 0.325], [0.848, 0.31], [0.83, 0.285], [0.8, 0.24], [0.785, 0.14], [0.78, 0.02]], 30, ONE, [false, false]);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * PI * 2; rod(m, [pol(a, 0.1, 0.682), pol(a, 0.215, 0.726), pol(a, 0.3, 0.782)], 0.009, 4, [0.95, 0.95, 0.95]); } K().disc(m, [0, 0, 0.815], UP, 0.262, 26, lin(0x5f8fa8));
    },
    'fountain-basin': (m) => { turned(m, [0, 0, 0], [[-0.15, 1], [0.08, 1], [0.1, 0.985], [0.12, 0.95], [0.3, 0.95], [0.33, 0.97], [0.35, 1.01], [0.41, 1.02], [0.43, 1.0], [0.43, 0.87], [0.41, 0.85], [0.1, 0.85]], 40, ONE, [false, false]); K().disc(m, [0, 0, 0.31], UP, 0.855, 40, lin(0x4f8598)); for (const r of [0.34, 0.55, 0.74]) K().ring(m, [0, 0, 0.314], UP, r, 0.012, 32, lin(0x86b4c2)); },
    'fountain-middle': (m) => {
      const wt = lin(0x5f93a8), jet = lin(0xd8eaf0); turned(m, [0, 0, 0], [[0.1, 0.2], [0.34, 0.2], [0.37, 0.17], [0.4, 0.1], [0.5, 0.085], [0.6, 0.12], [0.7, 0.09], [0.76, 0.1], [0.8, 0.2], [0.87, 0.36], [0.92, 0.43], [0.96, 0.44], [0.97, 0.42], [0.95, 0.38], [0.92, 0.3]], 30, ONE, [false, false]); K().disc(m, [0, 0, 0.945], UP, 0.385, 28, wt);
      turned(m, [0, 0, 0], [[0.94, 0.08], [1.0, 0.055], [1.12, 0.07], [1.2, 0.05], [1.24, 0.1], [1.29, 0.18], [1.32, 0.19], [1.325, 0.17], [1.31, 0.14]], 22, ONE, [false, false]); K().disc(m, [0, 0, 1.314], UP, 0.15, 20, wt); tube(m, [0, 0, 1.31], [0, 0, 1.62], 0.012, 7, jet, 0.005);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; rod(m, [pol(a, 0.005, 1.6), pol(a, 0.05, 1.63), pol(a, 0.1, 1.52), pol(a, 0.125, 1.33)], 0.004, 4, jet); } for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; rod(m, [pol(a, 0.435, 0.965), pol(a, 0.475, 0.9), pol(a, 0.51, 0.65), pol(a, 0.525, 0.32)], 0.0045, 4, jet); }
    },
  });

  // (js/yard-japan.js adds a Japanese yard's: Y.parts[t](p) its parts)
  Y.kit = { box, tube, rod, turned, board, bend, hash, leaves, petals, blade, pol }; Y.parts = {}; Y.add = (more) => { Object.assign(G, more); Y.SHAPES = Object.keys(G).filter((k) => !k.startsWith('far-')); };

  const FUR = { frame: '#2a2b2d', seat: '#2a2b2d' };
  Y.of = (p) => {
    const f = p.fur || FUR, W = '#ffffff';
    switch (p.t) {
      case 'chair': return [['chair-frame', f.frame], ['chair-seat', f.seat]];
      case 'table': return p.round ? [['round-frame', f.frame, [p.r, p.r, 1]], ['round-top', f.seat, [p.r, p.r, 1]]] : [['table-frame', f.frame, [p.r * 2.4, p.r * 1.6, 1]], ['table-top', f.seat, [p.r * 2.4, p.r * 1.6, 1]]];
      case 'umbrella': return [['umbrella-cloth', p.color, [p.r, p.r, 1]], ['umbrella-ribs', W, [p.r, p.r, 1]], ['umbrella-pole', W], ['umbrella-foot', W]];
      case 'lounger': return [['lounger-frame', f.frame], ['lounger-pad', f.seat]];
      case 'bench': case 'porchbench': return [['bench-frame', f.frame], ['bench-slats', f.seat]];
      case 'adirondack': return [['adirondack', p.color || f.seat]];
      case 'grill': return [['grill', W]];
      case 'biggrill': return [['biggrill', W]];
      case 'firepit': return [['firepit', W, [(p.r || 0.6) / 0.6, (p.r || 0.6) / 0.6, 1]]];
      case 'planter': return [['planter-pot', W], ['planter-bloom', p.color]];
      case 'sidetable': return [['sidetable', f.frame]];
      case 'rocker': return [['rocker-frame', f.frame], ['rocker-seat', f.seat]];
      case 'armchair': return [['armchair-frame', f.frame], ['armchair-seat', f.seat]];
    }
    return Object.hasOwn(Y.parts, p.t) ? Y.parts[p.t](p) : null;
  };
  // which way a piece faces, along (u, v): as it was turned, or for the ones set square to the house, their front
  Y.face = (p) => (p.ang != null ? [Math.cos(p.ang), Math.sin(p.ang)] : p.t === 'table' ? [1, 0] : p.t === 'umbrella' || p.t === 'planter' || p.t === 'sidetable' || p.t === 'firepit' ? [1, 0] : [0, -1]);
  Y.SHAPES = Object.keys(G).filter((k) => !k.startsWith('far-'));
  Y.geometry = (THREE, shape) => { const m = new (K().Mesh)(); G[shape](m); const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', m.pos], ['normal', m.nrm], ['color', m.col]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), 3)); return g; };
})();
