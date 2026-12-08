// Sports fields and courts: placed at their real size, turned and moved as one piece. Stored in
// world.sports as {id, kind, x, y, angle} (centre in metres, angle in degrees anticlockwise
// from east along the field's length). Everything drawn (turf, clay, lines, goals, nets) is
// worked out from those, the same in the 2D map, the 3D view and the export.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, P = MB.poly, T = MB.tools;
  const PATH = 'sports';
  const Sp = (MB.sports = { PATH });

  const TURF = '#4c8a43', TURF_DARK = '#3d7a3a', CLAY = '#b0714a', WHITE = '#f2f2ec';
  const rect = (cx, cy, w, hh) => [[cx - w / 2, cy - hh / 2], [cx + w / 2, cy - hh / 2], [cx + w / 2, cy + hh / 2], [cx - w / 2, cy + hh / 2]];
  const arc = (cx, cy, r, a0, a1, n) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return out;
  };
  const circle = (cx, cy, r, n) => arc(cx, cy, r, 0, Math.PI * 2, n || 32).slice(0, -1);
  const line = (pts, w, color, closed) => ({ pts, w: w || 0.1, color: color || WHITE, closed: !!closed });
  const post = (x, y, z0, z1, hx, hy, color) => ({ x, y, z0, z1, hx, hy, color });

  // Each kind draws itself about (0, 0) with its length along x. fills: later ones lie on top.
  // solids: boxes standing on the ground (z0..z1 above it), hx along the field, hy across.
  function baseball(base, R) {
    const k = base / 27.43, H = [-R / 2, 0], q = Math.PI / 4;
    const pm = [H[0] + 18.44 * k, 0];
    const sector = [H, ...arc(H[0], H[1], R, -q, q, 28)];
    const grass = P.offset([{ polygon: sector }], 9 * Math.max(0.7, k), true)[0].polygon;
    const fair = P.offset([{ polygon: sector }], 2.5 * k, true);
    const dirt = P.union([...P.intersect([{ polygon: circle(pm[0], 0, 29 * k, 40) }], fair, 0), { polygon: circle(H[0], H[1], 4 * k, 20) }], 0);
    const b1 = [H[0] + base * Math.cos(-q), base * Math.sin(-q)], b2 = [H[0] + base * Math.SQRT2, 0], b3 = [H[0] + base * Math.cos(q), base * Math.sin(q)];
    const mid = [H[0] + (base * Math.SQRT2) / 2, 0], inset = (p) => [mid[0] + (p[0] - mid[0]) * 0.84, mid[1] + (p[1] - mid[1]) * 0.84];
    const fills = [
      { polygon: grass, color: TURF, pat: 'turf' },
      { polygon: [...arc(H[0], 0, R, -q, q, 28), ...arc(H[0], 0, R - 4.5 * Math.max(0.7, k), q, -q, 28)], color: CLAY, pat: 'sand' },
      ...dirt.map((s) => ({ polygon: s.polygon, color: CLAY, pat: 'sand' })),
      { polygon: [H, b1, b2, b3].map(inset), color: TURF_DARK, pat: 'turf' },
      { polygon: circle(pm[0], 0, 2.74 * k, 18), color: CLAY, pat: 'sand' },
    ];
    const bag = (p) => line([[p[0] - 0.19, p[1]], [p[0] + 0.19, p[1]]], 0.38);
    const lines = [
      line([H, [H[0] + R * Math.cos(-q), R * Math.sin(-q)]], 0.1), line([H, [H[0] + R * Math.cos(q), R * Math.sin(q)]], 0.1),
      bag(b1), bag(b2), bag(b3), bag(H), line([[pm[0], -0.3], [pm[0], 0.3]], 0.15),
    ];
    // a backstop behind home plate, and the outfield fence
    const solids = [];
    for (const a of [-0.55, 0, 0.55]) {
      const d = 8 * Math.max(0.7, k), ang = Math.PI + a;
      solids.push(Object.assign(post(H[0] + Math.cos(ang) * d, Math.sin(ang) * d, 0, 4.5, 0.05, 2.3, '#5d6468'), { turn: a }));
    }
    const fence = arc(H[0], 0, R + 0.4, -q, q, 26);
    for (let i = 0; i < fence.length - 1; i++) {
      const a = fence[i], c = fence[i + 1];
      solids.push(Object.assign(post((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0, 2.4, Math.hypot(c[0] - a[0], c[1] - a[1]) / 2 + 0.02, 0.04, '#2f5d3a'), { turn: Math.atan2(c[1] - a[1], c[0] - a[0]) }));
    }
    return { fills, lines, solids };
  }
  function football() {
    const L = 109.73, W = 48.77, half = L / 2, gl = half - 9.144;
    const fills = [{ polygon: rect(0, 0, L + 10, W + 9), color: TURF, pat: 'turf' }, { polygon: rect(-half + 4.572, 0, 9.144, W), color: '#2d5f86', pat: 'turf' }, { polygon: rect(half - 4.572, 0, 9.144, W), color: '#8a3434', pat: 'turf' }];
    const lines = [line(rect(0, 0, L, W), 0.15, WHITE, true)];
    for (let i = 0; i <= 20; i++) {
      const x = -gl + i * 4.572;
      lines.push(line([[x, -W / 2], [x, W / 2]], i % 2 ? 0.08 : 0.12));
    }
    for (let i = 0; i <= 100; i++) {
      if (i % 5 === 0) continue; // hash marks between the five-yard lines
      const x = -gl + i * 0.9144;
      for (const y of [-W / 2 + 0.6, -5.64 / 2 - 0.6, 5.64 / 2, W / 2 - 1.2]) lines.push(line([[x, y], [x, y + 0.6]], 0.08));
    }
    const solids = [];
    for (const sx of [-1, 1]) {
      const x = sx * (half + 0.3), yel = '#e3c530';
      solids.push(post(x, 0, 0, 3.05, 0.09, 0.09, yel), post(x, 0, 3.0, 3.18, 0.08, 2.82, yel), post(x, -2.82, 3.05, 9.5, 0.06, 0.06, yel), post(x, 2.82, 3.05, 9.5, 0.06, 0.06, yel));
    }
    return { fills, lines, solids };
  }
  function soccer() {
    const L = 105, W = 68, half = L / 2;
    const fills = [{ polygon: rect(0, 0, L + 8, W + 8), color: TURF, pat: 'turf' }];
    const lines = [line(rect(0, 0, L, W), 0.12, WHITE, true), line([[0, -W / 2], [0, W / 2]], 0.12), line(circle(0, 0, 9.15, 40), 0.12, WHITE, true)];
    const solids = [];
    for (const sx of [-1, 1]) {
      const b = sx * half, in1 = b - sx * 16.5, in2 = b - sx * 5.5, spot = b - sx * 11, a = Math.acos(5.5 / 9.15);
      lines.push(line([[b, -20.16], [in1, -20.16], [in1, 20.16], [b, 20.16]], 0.12), line([[b, -9.16], [in2, -9.16], [in2, 9.16], [b, 9.16]], 0.12));
      lines.push(line(arc(spot, 0, 9.15, (sx > 0 ? Math.PI : 0) - a, (sx > 0 ? Math.PI : 0) + a, 14), 0.12), line([[spot - 0.11, 0], [spot + 0.11, 0]], 0.22));
      solids.push(post(b, -3.66, 0, 2.44, 0.06, 0.06, WHITE), post(b, 3.66, 0, 2.44, 0.06, 0.06, WHITE), post(b, 0, 2.38, 2.5, 0.06, 3.72, WHITE));
    }
    return { fills, lines, solids };
  }
  function basketball() {
    const L = 28.65, W = 15.24, half = L / 2;
    const fills = [{ polygon: rect(0, 0, L + 4, W + 4), color: '#3c6e55', pat: 'asphalt' }, { polygon: rect(0, 0, L, W), color: '#35618f', pat: 'asphalt' }];
    const lines = [line(rect(0, 0, L, W), 0.08, WHITE, true), line([[0, -W / 2], [0, W / 2]], 0.08), line(circle(0, 0, 1.83, 28), 0.08, WHITE, true)];
    const solids = [];
    for (const sx of [-1, 1]) {
      const b = sx * half, ft = b - sx * 5.79, hoop = b - sx * 1.575, a = Math.asin(6.6 / 6.75), mid = sx > 0 ? Math.PI : 0;
      fills.push({ polygon: rect(b - sx * 2.895, 0, 5.79, 4.88), color: '#a8482f', pat: 'asphalt' });
      lines.push(line([[b, -2.44], [ft, -2.44], [ft, 2.44], [b, 2.44]], 0.08), line(circle(ft, 0, 1.83, 24), 0.08, WHITE, true));
      lines.push(line([[b, -6.6], ...arc(hoop, 0, 6.75, mid - a, mid + a, 22).sort((u, v) => u[1] - v[1]), [b, 6.6]], 0.08));
      solids.push(post(b + sx * 0.7, 0, 0, 3.1, 0.08, 0.08, '#3a3f44'), post(b + sx * 0.05, 0, 3.0, 3.12, 0.72, 0.06, '#3a3f44'), post(b - sx * 1.2, 0, 2.9, 3.97, 0.03, 0.915, '#e8e8e4'), post(b - sx * 1.45, 0, 3.02, 3.07, 0.23, 0.23, '#d8602a'));
    }
    return { fills, lines, solids };
  }
  function tennis() {
    const L = 23.77, W = 10.97;
    const fills = [{ polygon: rect(0, 0, 36.58, 18.29), color: '#3f7a52', pat: 'asphalt' }, { polygon: rect(0, 0, L, W), color: '#2f5f9a', pat: 'asphalt' }];
    const lines = [
      line(rect(0, 0, L, W), 0.06, WHITE, true), line([[-L / 2, -4.115], [L / 2, -4.115]], 0.06), line([[-L / 2, 4.115], [L / 2, 4.115]], 0.06),
      line([[-6.4, -4.115], [-6.4, 4.115]], 0.06), line([[6.4, -4.115], [6.4, 4.115]], 0.06), line([[-6.4, 0], [6.4, 0]], 0.06),
      line([[-L / 2, 0], [-L / 2 + 0.2, 0]], 0.06), line([[L / 2, 0], [L / 2 - 0.2, 0]], 0.06),
    ];
    const solids = [post(0, 0, 0.05, 0.95, 0.02, 6.4, '#22262a'), post(0, 0, 0.93, 1.0, 0.03, 6.4, WHITE), post(0, -6.4, 0, 1.07, 0.05, 0.05, '#2a2e33'), post(0, 6.4, 0, 1.07, 0.05, 0.05, '#2a2e33')];
    return { fills, lines, solids };
  }
  // ---- playground and park furniture ------------------------------------------------------
  // Small pieces placed the same way as a field. bar(): a beam between two points (x, y, height),
  // hw wide and ht thick, for the slanted parts a box cannot make. A fill marked none gives the
  // piece its outline for picking without painting any ground; lines are its plan for the 2D map.
  const STEEL = '#8d9499', WOOD = '#9a7650', WOOD_D = '#7c5c3c', MULCH = '#6f4e36', RED = '#c2412f', BLUE = '#2f6fb0', YELLOW = '#e0b62a', GREEN = '#3f7d4a';
  const bar = (x, y, z0, x1, y1, z1, hw, ht, color) => ({ bar: true, x, y, z0, x1, y1, z1, hw, ht: ht == null ? hw : ht, color });
  function swings(seats) {
    const half = seats * 0.75 + 0.3, H = 2.4, solids = [], lines = [];
    solids.push(bar(-half - 0.1, 0, H, half + 0.1, 0, H, 0.045, 0.045, STEEL));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) solids.push(bar(sx * half, sy * 1.15, 0, sx * half, 0, H, 0.04, 0.04, STEEL));
    lines.push(line([[-half - 0.1, 0], [half + 0.1, 0]], 0.12, STEEL), line([[-half, -1.15], [-half, 1.15]], 0.09, STEEL), line([[half, -1.15], [half, 1.15]], 0.09, STEEL));
    for (let i = 0; i < seats; i++) {
      const x = -half + 0.3 + 0.75 + i * 1.5 - 0.0, sw = (i % 2 ? -1 : 1) * 0.18 * (i % 3 === 2 ? 0 : 1), k = [RED, BLUE, YELLOW, GREEN][i % 4];
      for (const s of [-0.22, 0.22]) solids.push(bar(x + s, 0, H, x + s, sw, 0.5, 0.012, 0.012, '#3d4246'));
      solids.push(bar(x - 0.25, sw, 0.48, x + 0.25, sw, 0.48, 0.09, 0.02, k));
      lines.push(line([[x - 0.25, sw], [x + 0.25, sw]], 0.2, k));
    }
    return { fills: [{ polygon: rect(0, 0, half * 2 + 1.6, 6.4), color: MULCH, pat: 'mulch' }], lines, solids };
  }
  function slide() {
    const top = 1.8, x0 = -0.9, x1 = 1.9, solids = [], lines = [];
    // the platform on four posts, with a rail each side
    solids.push(post(-1.25, 0, top - 0.06, top, 0.36, 0.32, WOOD));
    for (const sx of [-1.58, -0.92]) for (const sy of [-0.3, 0.3]) solids.push(post(sx, sy, 0, top + 0.85, 0.035, 0.035, STEEL));
    for (const sy of [-0.3, 0.3]) solids.push(bar(-1.58, sy, top + 0.85, -0.92, sy, top + 0.85, 0.025, 0.025, STEEL));
    // the ladder
    for (const sy of [-0.24, 0.24]) solids.push(bar(-2.25, sy, 0, -1.6, sy, top, 0.03, 0.03, STEEL));
    for (let i = 1; i <= 5; i++) solids.push(bar(-2.25 + 0.65 * (i / 6), -0.24, top * (i / 6), -2.25 + 0.65 * (i / 6), 0.24, top * (i / 6), 0.02, 0.02, STEEL));
    // the chute, its sides, and the level run-out at the bottom
    solids.push(bar(x0, 0, top, x1, 0, 0.28, 0.27, 0.02, YELLOW), bar(x1, 0, 0.28, x1 + 0.55, 0, 0.26, 0.27, 0.02, YELLOW));
    for (const sy of [-0.28, 0.28]) solids.push(bar(x0, sy, top + 0.1, x1, sy, 0.38, 0.02, 0.07, RED), bar(x1, sy, 0.38, x1 + 0.55, sy, 0.34, 0.02, 0.05, RED));
    solids.push(post(x1 + 0.3, 0, 0, 0.26, 0.03, 0.2, STEEL));
    lines.push(line([[-1.6, 0], [-0.9, 0]], 0.64, WOOD), line([[x0, 0], [x1 + 0.55, 0]], 0.54, YELLOW), line([[-2.25, 0], [-1.6, 0]], 0.5, STEEL));
    return { fills: [{ polygon: rect(0.1, 0, 6.6, 3), color: MULCH, pat: 'mulch' }], lines, solids };
  }
  function picnic() {
    const solids = [post(0, 0, 0.72, 0.76, 0.92, 0.38, WOOD)], lines = [];
    for (const sy of [-0.64, 0.64]) solids.push(post(0, sy, 0.42, 0.46, 0.92, 0.13, WOOD));
    for (const sx of [-0.68, 0.68]) {
      solids.push(bar(sx, -0.72, 0, sx, 0.26, 0.72, 0.045, 0.02, WOOD_D), bar(sx, 0.72, 0, sx, -0.26, 0.72, 0.045, 0.02, WOOD_D), bar(sx, -0.74, 0.4, sx, 0.74, 0.4, 0.045, 0.02, WOOD_D));
    }
    lines.push(line([[-0.92, 0], [0.92, 0]], 0.76, WOOD), line([[-0.92, -0.64], [0.92, -0.64]], 0.26, WOOD_D), line([[-0.92, 0.64], [0.92, 0.64]], 0.26, WOOD_D));
    return { fills: [{ polygon: rect(0, 0, 2.1, 1.8), none: true }], lines, solids };
  }
  function bench() {
    // faces the side its seat sticks out on (-y); the back stands along +y
    const solids = [post(0, -0.02, 0.42, 0.46, 0.85, 0.2, WOOD), bar(-0.85, 0.2, 0.52, -0.85, 0.27, 0.9, 0.03, 0.02, '#2c2f33'), bar(0.85, 0.2, 0.52, 0.85, 0.27, 0.9, 0.03, 0.02, '#2c2f33')];
    for (const z of [0.62, 0.82]) solids.push(bar(-0.85, 0.2 + (z - 0.52) * 0.18, z, 0.85, 0.2 + (z - 0.52) * 0.18, z, 0.015, 0.07, WOOD));
    for (const sx of [-0.72, 0.72]) solids.push(post(sx, 0, 0, 0.42, 0.03, 0.2, '#2c2f33'));
    const lines = [line([[-0.85, -0.02], [0.85, -0.02]], 0.4, WOOD), line([[-0.85, 0.24], [0.85, 0.24]], 0.1, WOOD_D)];
    return { fills: [{ polygon: rect(0, 0, 1.9, 0.75), none: true }], lines, solids };
  }
  function seesaw() {
    const solids = [post(0, 0, 0, 0.55, 0.07, 0.16, STEEL), bar(-1.7, 0, 0.26, 1.7, 0, 0.86, 0.11, 0.025, RED)];
    for (const [sx, z] of [[-1.25, 0.34], [1.25, 0.78]]) solids.push(bar(sx, -0.16, z + 0.08, sx, -0.16, z + 0.34, 0.015, 0.015, STEEL), bar(sx, 0.16, z + 0.08, sx, 0.16, z + 0.34, 0.015, 0.015, STEEL), bar(sx, -0.16, z + 0.34, sx, 0.16, z + 0.34, 0.015, 0.015, STEEL));
    return { fills: [{ polygon: rect(0, 0, 4.8, 2.2), color: MULCH, pat: 'mulch' }], lines: [line([[-1.7, 0], [1.7, 0]], 0.22, RED), line([[0, -0.16], [0, 0.16]], 0.14, STEEL)], solids };
  }
  function sandbox() {
    const S = 3.6, h = S / 2, solids = [];
    for (const s of [-1, 1]) solids.push(post(0, s * h, 0, 0.22, h + 0.08, 0.08, WOOD_D), post(s * h, 0, 0, 0.22, 0.08, h + 0.08, WOOD_D));
    return { fills: [{ polygon: rect(0, 0, S + 0.2, S + 0.2), color: WOOD_D, pat: 'plank' }, { polygon: rect(0, 0, S - 0.16, S - 0.16), color: '#dccb9c', pat: 'sand' }], lines: [], solids };
  }
  // ---- dog park pieces ---------------------------------------------------------------------
  const IRON = '#2c2f33', MESH = '#9aa0a6', DBLUE = '#2b6cb0', DYEL = '#e3b92c';
  const pad = (w, hh) => [{ polygon: rect(0, 0, w, hh), none: true }];
  // a ring of flat panels in the plane across the piece (y, height), each `half` long either way along x
  const ring = (x, cz, r, half, thick, color, n, from, to) => {
    const out = [], a0 = from == null ? 0 : from, a1 = to == null ? Math.PI * 2 : to;
    for (let i = 0; i < n; i++) {
      const p = a0 + ((a1 - a0) * i) / n + 0.0001, q = a0 + ((a1 - a0) * (i + 1)) / n + 0.0001;
      out.push(bar(x, Math.cos(p) * r, cz + Math.sin(p) * r, x, Math.cos(q) * r, cz + Math.sin(q) * r, half, thick, color));
    }
    return out;
  };
  function dogGate() {
    // the double gate: a small pen you step into and shut behind you before opening the inner gate
    const S = 2.4, h = S / 2, H = 1.5, solids = [], lines = [];
    for (const sx of [-h, h]) for (const sy of [-h, h]) solids.push(post(sx, sy, 0, H + 0.08, 0.04, 0.04, MESH));
    const panel = (x0, y0, x1, y1, color) => {
      for (const z of [0.08, H]) solids.push(bar(x0, y0, z, x1, y1, z, 0.022, 0.022, color));
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.14));
      for (let i = 1; i < n; i++) solids.push(bar(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 0.08, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, H, 0.006, 0.006, color));
    };
    panel(-h, -h, h, -h, MESH);
    panel(-h, h, h, h, MESH);
    // a gate at each end, shut and in line with the fence, in a darker frame with a latch post
    panel(-h, -h, -h, -h + 1.15, IRON);
    solids.push(post(-h, -h + 1.175, 0, H + 0.08, 0.03, 0.03, IRON), post(h, h - 1.175, 0, H + 0.08, 0.03, 0.03, IRON));
    panel(-h, h, -h, -h + 1.2, MESH);
    panel(h, h, h, h - 1.15, IRON);
    panel(h, -h, h, h - 1.2, MESH);
    lines.push(line(rect(0, 0, S, S), 0.07, MESH, true), line([[-h, -h], [-h, -h + 1.15]], 0.12, IRON), line([[h, h], [h, h - 1.15]], 0.12, IRON));
    return { fills: [{ polygon: rect(0, 0, S + 0.5, S + 0.2), color: '#b3b0a8', pat: 'concrete' }], lines, solids };
  }
  function hurdle() {
    const solids = [], lines = [line([[0, -0.75], [0, 0.75]], 0.12, DYEL)];
    for (const sy of [-0.7, 0.7]) solids.push(post(0, sy, 0, 1.0, 0.03, 0.03, DBLUE), bar(-0.3, sy, 0.02, 0.3, sy, 0.02, 0.03, 0.02, DBLUE));
    solids.push(bar(0, -0.7, 0.5, 0, 0.7, 0.5, 0.025, 0.025, DYEL), bar(0, -0.7, 0.3, 0, 0.7, 0.3, 0.02, 0.02, WHITE));
    return { fills: pad(0.9, 1.7), lines, solids };
  }
  function aframe() {
    const solids = [bar(-1.35, 0, 0.02, 0, 0, 1.45, 0.45, 0.025, DBLUE), bar(1.35, 0, 0.02, 0, 0, 1.45, 0.45, 0.025, DBLUE)];
    // yellow contact zones at the foot of each ramp, and slats to climb by
    for (const sx of [-1, 1]) {
      solids.push(bar(sx * 1.35, 0, 0.035, sx * 0.9, 0, 0.52, 0.45, 0.028, DYEL));
      for (let i = 1; i <= 3; i++) solids.push(bar(sx * (0.9 - i * 0.22), -0.45, 0.52 + i * 0.236 + 0.03, sx * (0.9 - i * 0.22), 0.45, 0.52 + i * 0.236 + 0.03, 0.015, 0.012, WHITE));
    }
    return { fills: pad(2.9, 1.1), lines: [line([[-1.35, 0], [1.35, 0]], 0.9, DBLUE), line([[0, -0.45], [0, 0.45]], 0.06, WHITE)], solids };
  }
  function tunnel() {
    const solids = [...ring(0, 0.34, 0.33, 1.5, 0.015, DBLUE, 10)];
    for (const sx of [-1.5, -0.75, 0, 0.75, 1.5]) solids.push(...ring(sx, 0.34, 0.345, 0.03, 0.02, DYEL, 10));
    for (const sx of [-1, 1]) solids.push(post(sx, 0, 0, 0.06, 0.08, 0.42, IRON));
    return { fills: pad(3.2, 0.9), lines: [line([[-1.5, 0], [1.5, 0]], 0.68, DBLUE)], solids };
  }
  function weave() {
    const solids = [bar(-1.6, 0, 0.015, 1.6, 0, 0.015, 0.04, 0.012, IRON)], lines = [line([[-1.6, 0], [1.6, 0]], 0.08, IRON)];
    for (let i = 0; i < 6; i++) {
      const x = -1.5 + i * 0.6;
      solids.push(post(x, 0, 0, 1.0, 0.018, 0.018, i % 2 ? DYEL : DBLUE), post(x, 0, 0.6, 0.72, 0.02, 0.02, WHITE));
      lines.push(line([[x - 0.06, 0], [x + 0.06, 0]], 0.14, i % 2 ? DYEL : DBLUE));
    }
    return { fills: pad(3.5, 0.6), lines, solids };
  }
  function tire() {
    const solids = [...ring(0, 0.95, 0.36, 0.06, 0.05, DYEL, 10)];
    for (const sy of [-0.75, 0.75]) solids.push(post(0, sy, 0, 1.6, 0.03, 0.03, DBLUE), bar(-0.45, sy, 0.02, 0.45, sy, 0.02, 0.03, 0.02, DBLUE));
    solids.push(bar(0, -0.75, 1.6, 0, 0.75, 1.6, 0.03, 0.03, DBLUE));
    for (const [y, z] of [[-0.75, 1.55], [0.75, 1.55], [-0.75, 0.3], [0.75, 0.3]]) solids.push(bar(0, y, z, 0, Math.sign(y) * 0.26, z < 1 ? 0.7 : 1.2, 0.008, 0.008, IRON));
    return { fills: pad(1.0, 1.8), lines: [line([[0, -0.75], [0, 0.75]], 0.1, DBLUE), line([[0, -0.36], [0, 0.36]], 0.14, DYEL)], solids };
  }
  function dogwalk() {
    const solids = [bar(-3.3, 0, 0.02, -1.2, 0, 1.0, 0.15, 0.02, DBLUE), bar(-1.2, 0, 1.0, 1.2, 0, 1.0, 0.15, 0.02, DBLUE), bar(1.2, 0, 1.0, 3.3, 0, 0.02, 0.15, 0.02, DBLUE)];
    for (const sx of [-1, 1]) {
      solids.push(bar(sx * 3.3, 0, 0.03, sx * 2.55, 0, 0.38, 0.15, 0.023, DYEL));
      for (const sy of [-0.28, 0.28]) solids.push(bar(sx * 1.15, sy, 0, sx * 1.15, sy * 0.4, 1.0, 0.02, 0.02, IRON));
    }
    return { fills: pad(6.8, 0.7), lines: [line([[-3.3, 0], [3.3, 0]], 0.3, DBLUE)], solids };
  }
  function pauseTable() {
    const solids = [post(0, 0, 0.36, 0.42, 0.46, 0.46, DYEL)];
    for (const sx of [-0.38, 0.38]) for (const sy of [-0.38, 0.38]) solids.push(post(sx, sy, 0, 0.36, 0.03, 0.03, DBLUE));
    return { fills: pad(1.0, 1.0), lines: [line([[-0.46, 0], [0.46, 0]], 0.92, DYEL)], solids };
  }
  function dogWater() {
    // a drinking post with a spout, and a bowl set low for the dogs
    const solids = [post(0, 0, 0, 0.95, 0.07, 0.07, '#4a6f5a'), post(0.11, 0, 0.9, 0.96, 0.08, 0.05, STEEL), post(0.2, 0, 0.1, 0.16, 0.16, 0.16, STEEL), post(0.2, 0, 0, 0.1, 0.03, 0.03, STEEL)];
    return { fills: [{ polygon: rect(0.1, 0, 1.2, 1.0), color: '#b3b0a8', pat: 'concrete' }], lines: [line([[-0.07, 0], [0.36, 0]], 0.3, STEEL)], solids };
  }
  function dogWaste() {
    // a post with a bag dispenser, a sign and a lidded bin beside it
    const solids = [post(0, 0, 0, 1.5, 0.03, 0.03, IRON), post(0, -0.04, 1.0, 1.3, 0.11, 0.05, GREEN), post(0, -0.02, 1.34, 1.62, 0.15, 0.012, '#f2f2ec'), post(0.42, 0, 0, 0.78, 0.2, 0.2, '#35523f'), post(0.42, 0, 0.78, 0.83, 0.22, 0.22, IRON)];
    return { fills: pad(1.0, 0.6), lines: [line([[-0.1, 0], [0.1, 0]], 0.2, GREEN), line([[0.22, 0], [0.62, 0]], 0.4, '#35523f')], solids };
  }

  // ---- street furniture ---------------------------------------------------------------------
  const turned = (s, a) => Object.assign(s, { turn: a });
  // an upright eight-sided drum: two square boxes, one turned an eighth of a turn
  const drum = (x, y, z0, z1, r, color) => [post(x, y, z0, z1, r, r, color), turned(post(x, y, z0, z1, r, r, color), Math.PI / 4)];
  function bikeHoops(count) {
    const solids = [], lines = [], gap = 0.8, x0 = (-(count - 1) * gap) / 2;
    for (let i = 0; i < count; i++) {
      const x = x0 + i * gap;
      for (const sy of [-0.35, 0.35]) solids.push(post(x, sy, 0, 0.52, 0.025, 0.025, STEEL));
      solids.push(...ring(x, 0.5, 0.35, 0.025, 0.025, STEEL, 6, 0, Math.PI));
      lines.push(line([[x, -0.35], [x, 0.35]], 0.07, STEEL));
    }
    return { fills: pad(count * gap + 0.2, 1.9), lines, solids };
  }
  function bikeWave() {
    const solids = [], pts = [], N = 20, L = 2.4;
    for (let i = 0; i <= N; i++) pts.push([-L / 2 + (L * i) / N, 0.47 + 0.36 * Math.cos((i / N) * Math.PI * 5)]);
    pts.unshift([-L / 2, 0]);
    pts.push([L / 2, pts[pts.length - 1][1] > 0.5 ? 0 : 0]);
    for (let i = 0; i < pts.length - 1; i++) solids.push(bar(pts[i][0], 0, pts[i][1], pts[i + 1][0] + (i === 0 || i === pts.length - 2 ? 0.0001 : 0), 0, pts[i + 1][1], 0.028, 0.028, STEEL));
    for (const sx of [-L / 2, L / 2]) solids.push(post(sx, 0, 0, 0.015, 0.09, 0.09, STEEL));
    return { fills: pad(L + 0.3, 1.9), lines: [line([[-L / 2, 0], [L / 2, 0]], 0.09, STEEL)], solids };
  }
  function hydrant() {
    const solids = [...drum(0, 0, 0, 0.06, 0.15, RED), ...drum(0, 0, 0.06, 0.56, 0.105, RED), ...drum(0, 0, 0.56, 0.6, 0.13, RED), ...drum(0, 0, 0.6, 0.7, 0.085, RED), ...drum(0, 0, 0.7, 0.76, 0.035, STEEL)];
    // a hose outlet each side and the big pumper outlet facing the road
    solids.push(bar(0, -0.2, 0.42, 0, 0.2, 0.42, 0.05, 0.05, RED), bar(0, -0.23, 0.42, 0, -0.2, 0.42, 0.06, 0.06, STEEL), bar(0, 0.2, 0.42, 0, 0.23, 0.42, 0.06, 0.06, STEEL));
    solids.push(bar(0, 0, 0.38, 0.19, 0, 0.38, 0.068, 0.068, RED), bar(0.19, 0, 0.38, 0.22, 0, 0.38, 0.078, 0.078, STEEL));
    return { fills: pad(0.8, 0.8), lines: [line([[-0.14, 0], [0.14, 0]], 0.28, RED), line([[0, -0.22], [0, 0.22]], 0.1, RED)], solids };
  }
  function mailbox() {
    // the blue street collection box: a rounded top, four short legs, a white label
    const solids = [post(0, 0, 0.14, 1.02, 0.25, 0.275, BLUE), ...ring(0, 1.02, 0.275, 0.25, 0.012, BLUE, 6, 0, Math.PI)];
    for (const sx of [-0.24, 0.24]) solids.push(post(sx, 0, 1.02, 1.16, 0.012, 0.24, BLUE), post(sx, 0, 1.16, 1.25, 0.012, 0.16, BLUE));
    for (const sx of [-0.2, 0.2]) for (const sy of [-0.22, 0.22]) solids.push(post(sx, sy, 0, 0.14, 0.03, 0.03, BLUE));
    solids.push(post(0, -0.28, 0.5, 0.74, 0.17, 0.006, '#f2f2ec'), post(0, -0.262, 1.06, 1.1, 0.2, 0.03, IRON));
    return { fills: pad(0.8, 0.8), lines: [line([[-0.25, 0], [0.25, 0]], 0.55, BLUE), line([[-0.17, -0.23], [0.17, -0.23]], 0.07, '#f2f2ec')], solids };
  }
  function houseMailbox() {
    // a kerbside box on a timber post, its flag up
    const solids = [post(0, 0, 0, 1.06, 0.05, 0.05, WOOD_D), bar(0, 0, 0.74, 0.2, 0, 1.02, 0.03, 0.03, WOOD_D), post(0.14, 0, 1.06, 1.17, 0.24, 0.085, IRON), ...ring(0.14, 1.17, 0.085, 0.24, 0.008, IRON, 6, 0, Math.PI)];
    for (const sx of [-0.095, 0.375]) solids.push(post(sx, 0, 1.17, 1.235, 0.006, 0.07, IRON));
    solids.push(post(0.2, -0.095, 1.12, 1.34, 0.012, 0.006, RED), post(0.245, -0.095, 1.27, 1.34, 0.04, 0.006, RED));
    return { fills: pad(0.8, 0.7), lines: [line([[-0.1, 0], [0.38, 0]], 0.18, IRON), line([[-0.05, 0], [0.05, 0]], 0.1, WOOD_D)], solids };
  }

  // ---- finishes ----------------------------------------------------------------------------
  // A play or park piece is drawn in a handful of stock colours, each standing for a part: the
  // frame (metal), the boards (timber) and the bright parts. A piece can swap any of the three,
  // and the ground laid under it: f.frame, f.boards, f.accent, f.ground hold the choice.
  const shadeHex = (hexc, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hexc.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
  const ROLE = {};
  for (const c of [STEEL, MESH, IRON]) ROLE[c] = 'frame';
  for (const c of [WOOD, WOOD_D]) ROLE[c] = 'boards';
  for (const c of [RED, BLUE, YELLOW, GREEN, DBLUE]) ROLE[c] = 'accent';
  Sp.FRAMES = [['', 'As made'], ['#8d9499', 'Galvanised steel'], ['#c9ccd0', 'Bright aluminium'], ['#2c2f33', 'Black iron'], ['#7a4a32', 'Rusted steel'], ['#35523f', 'Painted green'], ['#2b4f7a', 'Painted blue'], ['#8f2f28', 'Painted red'], ['#e6e4dc', 'Painted white'], ['#8a6844', 'Timber posts']];
  Sp.BOARDS = [['', 'As made'], ['#9a7650', 'Natural timber'], ['#c9a877', 'Pale pine'], ['#5c4028', 'Dark stained timber'], ['#8e8a82', 'Weathered grey timber'], ['#8c4a34', 'Redwood'], ['#3f6a4a', 'Painted green'], ['#e6e4dc', 'Painted white'], ['#8d9499', 'Metal'], ['#3a3c40', 'Black recycled plastic'], ['#b9b6ae', 'Concrete']];
  Sp.ACCENTS = [['', 'As made'], ['#c2412f', 'Red'], ['#d9772a', 'Orange'], ['#e0b62a', 'Yellow'], ['#3f7d4a', 'Green'], ['#2f6fb0', 'Blue'], ['#6a4a9c', 'Purple'], ['#c85a8e', 'Pink'], ['#9a7650', 'Natural timber'], ['#8d9499', 'Bare metal'], ['#2c2f33', 'Black']];
  Sp.GROUNDS = [['', 'Bark mulch'], ['sand', 'Sand'], ['gravel', 'Pea gravel'], ['rubber-red', 'Rubber, red'], ['rubber-green', 'Rubber, green'], ['rubber-black', 'Rubber, black'], ['none', 'None (bare ground)']];
  const GROUND = { sand: ['#dccb9c', 'sand'], gravel: ['#aaa499', 'gravel'], 'rubber-red': ['#9c4a3a', 'asphalt'], 'rubber-green': ['#4d7a55', 'asphalt'], 'rubber-black': ['#3a3c40', 'asphalt'] };
  const paintOf = (f) => (c) => {
    const role = ROLE[c];
    if (role === 'frame' && f.frame) return c === IRON && f.frame !== IRON ? shadeHex(f.frame, 0.7) : f.frame;
    if (role === 'boards' && f.boards) return c === WOOD_D ? shadeHex(f.boards, 0.8) : f.boards;
    if (role === 'accent' && f.accent) return c === YELLOW ? shadeHex(f.accent, 1.22) : f.accent;
    return c;
  };
  // which of the choices mean anything for a kind of piece
  const partsCache = new Map();
  Sp.parts = function (t) {
    if (!t.prop) return {};
    if (!partsCache.has(t.id)) {
      const m = t.make(), has = {};
      for (const s of [...m.solids, ...m.lines]) if (ROLE[s.color]) has[ROLE[s.color]] = true;
      has.ground = m.fills.some((fl) => fl.pat === 'mulch');
      partsCache.set(t.id, has);
    }
    return partsCache.get(t.id);
  };
  Sp.TYPES = [
    { id: 'baseball', name: 'Baseball diamond', size: '99 m fences, 90 ft bases', color: CLAY, make: () => baseball(27.43, 99) },
    { id: 'baseball-youth', name: 'Youth ball field', size: '61 m fences, 60 ft bases', color: CLAY, make: () => baseball(18.29, 61) },
    { id: 'football', name: 'Football field', size: '110 × 49 m', color: TURF, make: football },
    { id: 'soccer', name: 'Soccer pitch', size: '105 × 68 m', color: TURF_DARK, make: soccer },
    { id: 'basketball', name: 'Basketball court', size: '28.7 × 15.2 m', color: '#35618f', make: basketball },
    { id: 'tennis', name: 'Tennis court', size: '36.6 × 18.3 m with surround', color: '#2f5f9a', make: tennis },
    { id: 'swings', group: 'play', prop: true, name: 'Swing set', size: '2 swings, on bark mulch', color: RED, make: () => swings(2) },
    { id: 'swings-4', group: 'play', prop: true, name: 'Swing set (4)', size: '4 swings, on bark mulch', color: BLUE, make: () => swings(4) },
    { id: 'slide', group: 'play', prop: true, name: 'Slide', size: '1.8 m high, on bark mulch', color: YELLOW, make: slide },
    { id: 'seesaw', group: 'play', prop: true, name: 'See-saw', size: '3.4 m, on bark mulch', color: RED, make: seesaw },
    { id: 'sandbox', group: 'play', prop: true, name: 'Sandbox', size: '3.6 m square', color: '#dccb9c', make: sandbox },
    { id: 'picnic-table', group: 'play', prop: true, name: 'Picnic table', size: '1.8 m, seats 6', color: WOOD, make: picnic },
    { id: 'bench', group: 'play', prop: true, name: 'Bench', size: '1.7 m; the seat faces the side away from its back', color: WOOD_D, make: bench },
    { id: 'dog-gate', group: 'dog', prop: true, name: 'Double-gate entry', size: '2.4 m pen with a gate at each end; set it in a gap in the fence', color: MESH, make: dogGate },
    { id: 'dog-hurdle', group: 'dog', prop: true, name: 'Jump', size: '1.4 m wide bar jump', color: DYEL, make: hurdle },
    { id: 'dog-tire', group: 'dog', prop: true, name: 'Tire jump', size: 'hoop in a 1.6 m frame', color: DYEL, make: tire },
    { id: 'dog-aframe', group: 'dog', prop: true, name: 'A-frame ramp', size: '2.7 m long, 1.45 m high', color: DBLUE, make: aframe },
    { id: 'dog-walk', group: 'dog', prop: true, name: 'Dog walk', size: '6.6 m balance plank, 1 m high', color: DBLUE, make: dogwalk },
    { id: 'dog-tunnel', group: 'dog', prop: true, name: 'Tunnel', size: '3 m long', color: DBLUE, make: tunnel },
    { id: 'dog-weave', group: 'dog', prop: true, name: 'Weave poles', size: '6 poles, 3 m', color: DBLUE, make: weave },
    { id: 'dog-table', group: 'dog', prop: true, name: 'Pause table', size: '0.9 m square', color: DYEL, make: pauseTable },
    { id: 'dog-water', group: 'dog', prop: true, name: 'Water station', size: 'drinking post and dog bowl', color: STEEL, make: dogWater },
    { id: 'dog-waste', group: 'dog', prop: true, name: 'Waste station', size: 'bag post and bin', color: GREEN, make: dogWaste },
    { id: 'bike-rack', group: 'street', prop: true, name: 'Bike rack (hoops)', size: '4 hoops, 8 bikes', color: STEEL, make: () => bikeHoops(4) },
    { id: 'bike-rack-wave', group: 'street', prop: true, name: 'Bike rack (wave)', size: '2.4 m serpentine tube', color: STEEL, make: bikeWave },
    { id: 'hydrant', group: 'street', prop: true, name: 'Fire hydrant', size: '0.75 m; the big outlet faces along its length', color: RED, make: hydrant },
    { id: 'mailbox', group: 'street', prop: true, name: 'Mailbox (street)', size: 'collection box, 1.25 m', color: BLUE, make: mailbox },
    { id: 'mailbox-house', group: 'street', prop: true, name: 'Mailbox (kerbside)', size: 'box on a timber post', color: IRON, make: houseMailbox },
  ];
  Sp.type = (f) => Sp.TYPES.find((t) => t.id === (f && f.kind)) || Sp.TYPES[0];

  // The field laid out in the world: {outline, fills: [{polygon, holes, color, pat}], lines, solids, box}.
  const shapeCache = new Map(); // kind -> local layout, made once
  const built = new WeakMap(); // field object -> {key, value}
  // How big a field is laid out: 1 = regulation. Playground pieces and street furniture are always full size.
  Sp.SCALE_MIN = 0.3;
  Sp.SCALE_MAX = 1.2;
  Sp.scaleOf = (f) => (Sp.type(f).prop ? 1 : U.clamp(+f.scale || 1, Sp.SCALE_MIN, Sp.SCALE_MAX));
  // length and width on the ground, metres
  Sp.extent = function (f) {
    const b = Sp.build(f), a = ((f.angle || 0) * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of b.outline) {
      const u = (p[0] - f.x) * cs + (p[1] - f.y) * sn, v = (p[1] - f.y) * cs - (p[0] - f.x) * sn;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    return [u1 - u0, v1 - v0];
  };
  Sp.build = function (f) {
    const key = f.kind + '|' + f.x + '|' + f.y + '|' + (f.angle || 0) + '|' + (f.frame || '') + '|' + (f.boards || '') + '|' + (f.accent || '') + '|' + (f.ground || '') + '|' + (f.scale || 1);
    const had = built.get(f);
    if (had && had.key === key) return had.value;
    const t = Sp.type(f);
    let local = shapeCache.get(t.id);
    if (!local) {
      local = t.make();
      // fills are cut so that none lies under another
      const flat = [];
      for (const fl of local.fills) {
        if (fl.none) continue; // an outline only
        const top = [{ polygon: fl.polygon, holes: [] }];
        for (const prev of flat) prev.shapes = P.diff(prev.shapes, top, 0.01);
        flat.push({ color: fl.color, pat: fl.pat, shapes: P.union(top, 0.01) });
      }
      local.flat = flat;
      local.outline = P.union([{ polygon: local.fills[0].polygon }], 0.01)[0].polygon;
      shapeCache.set(t.id, local);
    }
    const a = ((f.angle || 0) * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
    // a field can be laid out smaller than regulation: the plan shrinks by k, what stands on it by less
    const k = Sp.scaleOf(f), kz = Math.sqrt(k), big = (v) => (v > 0.5 ? v * k : v);
    const w = (p) => [U.r2(f.x + (p[0] * cs - p[1] * sn) * k), U.r2(f.y + (p[0] * sn + p[1] * cs) * k)];
    // parts are not rounded: a panel a few centimetres across would be swung round by it
    const wx = (p) => [f.x + (p[0] * cs - p[1] * sn) * k, f.y + (p[0] * sn + p[1] * cs) * k];
    const pc = t.prop ? paintOf(f) : (c) => c, gr = t.prop && f.ground ? GROUND[f.ground] || 'none' : null;
    const value = {
      outline: local.outline.map(w),
      fills: [].concat(...local.flat.filter((fl) => !(gr === 'none' && fl.pat === 'mulch')).map((fl) => fl.shapes.map((s) => ({ polygon: s.polygon.map(w), holes: (s.holes || []).map((hh) => hh.map(w)), color: gr && fl.pat === 'mulch' ? gr[0] : pc(fl.color), pat: gr && fl.pat === 'mulch' ? gr[1] : fl.pat })))),
      lines: local.lines.map((l) => ({ pts: l.pts.map(w), w: l.w, color: pc(l.color), closed: l.closed })),
      solids: local.solids.map((s) => Object.assign({}, s, { x: wx([s.x, s.y])[0], y: wx([s.x, s.y])[1], ang: a + (s.turn || 0), color: pc(s.color) }, k !== 1 ? { z0: s.z0 * kz, z1: s.z1 * kz } : null, k !== 1 && !s.bar ? { hx: big(s.hx), hy: big(s.hy) } : null, s.bar ? { x1: wx([s.x1, s.y1])[0], y1: wx([s.x1, s.y1])[1], ux: wx([s.y - s.y1, s.x1 - s.x])[0] - f.x, uy: wx([s.y - s.y1, s.x1 - s.x])[1] - f.y } : null)),
      prop: !!t.prop,
    };
    value.box = G.bbox(value.outline);
    built.set(f, { key, value });
    return value;
  };
  // For the 3D view: each fill as a surface it can lay on the ground like any painted one.
  Sp.surfaces = function () {
    const out = [];
    for (const f of D.list(PATH)) for (const fl of Sp.build(f).fills) out.push({ polygon: fl.polygon, holes: fl.holes, angle: f.angle || 0, _type: { pat: fl.pat, color: fl.color } });
    return out;
  };

  function paint(ctx, f, z, pass) {
    const b = Sp.build(f);
    for (const fl of pass === 2 ? [] : b.fills) {
      ctx.beginPath();
      P.trace(ctx, fl);
      ctx.fillStyle = fl.color;
      ctx.fill('evenodd');
    }
    if (pass === 1 || z < (b.prop ? 1.5 : 0.6)) return;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    for (const l of b.lines) {
      ctx.beginPath();
      l.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      if (l.closed) ctx.closePath();
      ctx.strokeStyle = l.color;
      ctx.lineWidth = l.w > 0.3 || b.prop ? Math.max(l.w, 0.6 / z) : Math.max(l.w, 0.9 / z);
      ctx.stroke();
    }
  }
  V.addLayer({
    id: 'sports', name: 'Sports & playgrounds', order: 26,
    draw(ctx) {
      const bounds = V.bounds(), z = V.cam.zoom;
      V.worldSpace(ctx);
      const seen = D.list(PATH).filter((f) => G.boxOverlap(Sp.build(f).box, bounds));
      for (const f of seen) paint(ctx, f, z, 1);
      for (const f of seen) paint(ctx, f, z, 2);
      V.screenSpace(ctx);
    },
  });
  const tip = (f) => {
    // the turning handle: off the end of the field, along its length
    const b = Sp.build(f), a = ((f.angle || 0) * Math.PI) / 180;
    let reach = 0;
    for (const p of b.outline) reach = Math.max(reach, (p[0] - f.x) * Math.cos(a) + (p[1] - f.y) * Math.sin(a));
    const d = Math.max(reach + 3, 34 / V.cam.zoom); // a small piece keeps its handle clear of itself
    return [f.x + Math.cos(a) * d, f.y + Math.sin(a) * d];
  };
  // the finish choices that mean something for every selected piece
  function finishFields(objs, all) {
    const ui = MB.ui, out = [];
    for (const [key, role, label, list, undo] of [['frame', 'frame', 'Frame', Sp.FRAMES, 'Change frame'], ['boards', 'boards', 'Boards', Sp.BOARDS, 'Change boards'], ['accent', 'accent', 'Colour', Sp.ACCENTS, 'Change colour'], ['ground', 'ground', 'Ground under it', Sp.GROUNDS, 'Change ground']]) {
      if (!objs.every((f) => Sp.parts(Sp.type(f))[role])) continue;
      const vals = new Set(objs.map((f) => f[key] || ''));
      out.push(ui.field(label, ui.select(vals.size === 1 ? [...vals][0] : 'mixed', vals.size === 1 ? list : [['mixed', 'Mixed']].concat(list), (v) => v !== 'mixed' && all(undo, { [key]: v || undefined }))));
    }
    return out;
  }
  MB.kinds.add({
    path: PATH, layer: 'sports', order: 44,
    pick(ev) {
      const list = D.list(PATH);
      let best = null, size = Infinity;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = Sp.build(list[i]);
        if (!(ev.x >= b.box[0] && ev.x <= b.box[2] && ev.y >= b.box[1] && ev.y <= b.box[3] && G.pointInPoly(b.outline, ev.x, ev.y))) continue;
        const ar = Math.abs(P.area(b.outline)); // a bench on a swing set's mulch is the one meant
        if (ar < size) (best = list[i]), (size = ar);
      }
      if (best) return best;
      // a mailbox is a pixel or two across from far out: near enough is a hit
      let near = 7 / V.cam.zoom;
      for (const f of list) {
        if (!Sp.type(f).prop) continue;
        const d = Math.hypot(f.x - ev.x, f.y - ev.y);
        if (d < near) (best = f), (near = d);
      }
      return best;
    },
    highlight: (ctx, f, color) => T.strokePoly(ctx, Sp.build(f).outline, color, 0, 3, true),
    inBox: (bx) => D.list(PATH).filter((f) => { const b = Sp.build(f).box; return b[0] >= bx[0] && b[2] <= bx[2] && b[1] >= bx[1] && b[3] <= bx[3]; }),
    mover(items) {
      const orig = items.map((it) => ({ id: it.id, x: it.obj.x, y: it.obj.y }));
      return { apply: (dx, dy) => orig.forEach((o) => D.update(PATH, o.id, { x: U.r2(o.x + dx), y: U.r2(o.y + dy) })) };
    },
    handles(f) {
      const p = tip(f);
      const snap = (ev) => (ev && ev.shift ? 1 : 5);
      return [{ x: p[0], y: p[1], anchor: [f.x, f.y], set: (x, y, ev) => D.update(PATH, f.id, { angle: Math.round((Math.atan2(y - f.y, x - f.x) * 180) / Math.PI / snap(ev)) * snap(ev) }) }];
    },
    // [ and ] with pieces selected
    turn(objs, step) {
      D.transact('Turn', () => objs.forEach((f) => D.update(PATH, f.id, { angle: ((((f.angle || 0) + step + 180) % 360) + 360) % 360 - 180 })));
    },
    remove: (f) => D.remove(PATH, f.id),
    inspect(objs) {
      const ui = MB.ui;
      const kinds = new Set(objs.map((f) => Sp.type(f).id)), one = kinds.size === 1 ? [...kinds][0] : '';
      const all = (label, patch) => {
        D.transact(label, () => objs.forEach((f) => D.update(PATH, f.id, patch)));
        const fin = Object.assign({}, T.opts.sportFinish || {});
        let any = false;
        for (const k of ['frame', 'boards', 'accent', 'ground']) if (k in patch) (fin[k] = patch[k] || ''), (any = true);
        if (any) (T.opts.sportFinish = fin), T.saveOpts();
      };
      const scalable = objs.every((f) => !Sp.type(f).prop);
      return [
        ui.title(objs.length === 1 ? Sp.type(objs[0]).name : objs.length + ' fields and play pieces'),
        ui.field('Kind', ui.select(one, [...(one ? [] : [['', 'Mixed']]), ...Sp.TYPES.map((t) => [t.id, t.name])], (v) => v && all('Change field', { kind: v }))),
        ui.field('Turn (°)', ui.num(objs[0].angle || 0, { min: -180, max: 180, step: 1 }, (v) => v != null && all('Turn field', { angle: U.clamp(Math.round(v), -180, 180) }))),
        scalable ? ui.field('Scale', (() => {
          const cur = Math.round(Sp.scaleOf(objs[0]) * 100), out = U.h('span', { class: 'dim', style: { marginLeft: '8px', minWidth: '40px' } }, cur + '%');
          const inp = U.h('input', { type: 'range', min: Sp.SCALE_MIN * 100, max: Sp.SCALE_MAX * 100, step: 5, value: cur, style: { flex: '1', minWidth: '0' }, title: '100% is regulation size' });
          inp.addEventListener('input', () => (out.textContent = inp.value + '%'));
          inp.addEventListener('change', () => { const v = +inp.value / 100; T.opts.sportScale = v; T.saveOpts(); all('Resize field', { scale: v === 1 ? undefined : v }); });
          return U.h('span', { style: { display: 'flex', alignItems: 'center', flex: '1' } }, inp, out);
        })()) : null,
        one ? ui.readout('Size', scalable && Sp.scaleOf(objs[0]) !== 1 ? (() => { const e = Sp.extent(objs[0]); return Math.round(e[0]) + ' × ' + Math.round(e[1]) + ' m (regulation: ' + Sp.type(objs[0]).size + ')'; })() : Sp.type(objs[0]).size) : null,
        ...finishFields(objs, all),
        ui.actions([ui.deleteBtn()]),
        ui.note(objs.every((f) => Sp.type(f).prop) ? 'Drag to move it. To turn it: drag the handle off its end (Shift for 1° steps), press [ or ] (15°, Shift 5°), or type the angle. It stands level at the height of the ground under its middle. Fill trees keep off it.' : 'Drag to move it. To turn it: drag the handle off its end (Shift for 1° steps), press [ or ] (15°, Shift 5°), or type the angle. Scale shrinks it from regulation size to fit the space you have. A field is laid on the ground as it is: on a slope it slopes too, so level the ground first with the Terrain tool if it matters. Fill trees keep off it.'),
      ];
    },
  });

  T.defOpts({ sportKind: 'baseball', sportAngle: 0, sportScale: 1 });
  T.register({
    id: 'sports', name: 'Sports fields, playgrounds, dog parks and street furniture', short: 'Sports', key: 'a', cursor: 'crosshair', group: 'land',
    icon: '<rect x="3" y="6" width="18" height="12" rx="1"/><path d="M12 6v12"/><circle cx="12" cy="12" r="2.5"/>',
    hint: 'Click to place · [ and ] turn it 15° (Shift: 5°) · Esc back to Select',
    cur: null,
    ghost(ev) {
      // a new piece takes the finish last chosen for that kind of part
      const g = { id: '', kind: T.opts.sportKind, x: U.r2(ev.x), y: U.r2(ev.y), angle: T.opts.sportAngle || 0 }, parts = Sp.parts(Sp.type(g)), last = T.opts.sportFinish || {};
      for (const k of ['frame', 'boards', 'accent', 'ground']) if (parts[k] && last[k]) g[k] = last[k];
      if (!Sp.type(g).prop && T.opts.sportScale && T.opts.sportScale !== 1) g.scale = T.opts.sportScale;
      return g;
    },
    onDown(ev) {
      if (!V.editable('sports')) return MB.ui.toast('The Sports & playgrounds layer is hidden or locked.');
      const g = this.ghost(ev);
      D.transact('Place ' + Sp.type(g).name.toLowerCase(), () => D.add(PATH, Object.assign(g, { id: D.uid('sp', PATH) })));
    },
    onMove(ev) {
      this.cur = [ev.x, ev.y];
    },
    onKey(e) {
      if (e.key === '[' || e.key === ']' || e.key === '{' || e.key === '}') {
        const step = (e.shiftKey ? 5 : 15) * (e.key === ']' || e.key === '}' ? -1 : 1);
        T.opts.sportAngle = ((((T.opts.sportAngle || 0) + step + 180) % 360) + 360) % 360 - 180;
        T.saveOpts();
        return true;
      }
    },
    subbar() {
      const ui = MB.ui, fam = T.opts.sportGroup != null ? T.opts.sportGroup : Sp.type({ kind: T.opts.sportKind }).group || '';
      return [
        // one family of pieces at a time, so the bar stays a row or two tall
        ui.group([['', 'Sports'], ['play', 'Playground'], ['dog', 'Dog park'], ['street', 'Street']].map(([g, label]) => ui.chip(label, fam === g, label + ' pieces', () => {
          T.opts.sportGroup = g;
          if ((Sp.type({ kind: T.opts.sportKind }).group || '') !== g) T.opts.sportKind = Sp.TYPES.find((t) => (t.group || '') === g).id;
          T.saveOpts();
        }))),
        ui.group(Sp.TYPES.filter((t) => (t.group || '') === fam).map((t) => ui.optChip([ui.swatch(t.color), t.name], 'sportKind', t.id, t.name + ' · ' + t.size))),
        ui.optSlider('Turn', 'sportAngle', -180, 180, 5, (v) => v + '°'),
        fam === '' ? ui.optSlider('Scale', 'sportScale', Sp.SCALE_MIN, Sp.SCALE_MAX, 0.05, (v) => Math.round(v * 100) + '%') : null,
      ];
    },
    draw(ctx) {
      if (!this.cur || !V.mouse.inside) return;
      const g = this.ghost({ x: this.cur[0], y: this.cur[1] });
      ctx.globalAlpha = 0.6;
      V.worldSpace(ctx);
      paint(ctx, g, V.cam.zoom);
      V.screenSpace(ctx);
      ctx.globalAlpha = 1;
      T.strokePoly(ctx, Sp.build(g).outline, '#ffffff', 0, 1.5, true);
    },
  });
})();
