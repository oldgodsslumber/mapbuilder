// A room's light worked out once, from its own lamps and what stands in it (js/interiors-live.js asks the workers for
// it; furniture.html's rooms work it out on the spot), and read in the shader with one or two looks at a texture
// (js/furnish.js F.roomLightShader, F.setRoomShade):
//   vol    a coarse block of the room's air, four numbers a cell: how much of the lamps' own light gets there past the
//          furniture (a), and the light that comes off the floor, the walls and the ceiling, in their colors (r, g, b),
//          about 1 on the average, so the room stays as bright as its level says (I.roomLevel)
//   floor  the floor finer, two numbers a spot: the lamps' own light (r) and how open it is to the room (g)
// RL.solve(q) is plain numbers in and out (no three.js). q: {W, D, H, zones: [[x0, y0, x1, y1]], lamps: I.roomLights',
// pieces: [{spec, x, y, z, a}], colors: {floor, wall, ceiling} (0..1 each, as light), shape: (spec) => F.grouped(spec, 1)}.
// Its frame is three's in the room's group: x along the front, y up, z = -(plan y).
// And RL.shadePiece(G): a piece's own corners and undersides darker, kept in its colors (F.grouped's, lod 0).
(function () {
  const G0 = typeof window !== 'undefined' ? window : globalThis, MB = G0.MB || (G0.MB = {}), RL = (MB.roomLight = {});
  RL.MOST = 3; // (r, g, b are kept as shares of this)
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const rgb = (h) => [lin(((h >> 16) & 255) / 255), lin(((h >> 8) & 255) / 255), lin((h & 255) / 255)];
  const clear = (id) => { const M = MB.furnishMaterials && MB.furnishMaterials.lib[id], f = M && M.finish; return !!(f && (f.glass || f.lit)); };
  // evenly over the half of a ball round +y, more of them toward its top (a flat floor's share of the light)
  const DOME = Array.from({ length: 18 }, (_, i) => { const u = (i + 0.5) / 18, r = Math.sqrt(u), a = i * 2.39996; return [r * Math.cos(a), Math.sqrt(1 - u), r * Math.sin(a)]; });

  // the triangles of G ({pos, groups}) marked in the blocks of a grid; put: (x, y, z) => its place there
  const fill = (G, C, put) => {
    const P = G.pos, q = [0, 0, 0];
    for (const [s, c, id] of G.groups) {
      if (clear(id)) continue;
      for (let t = s; t < s + c; t++) {
        const o = t * 9, e = Math.max(Math.hypot(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]), Math.hypot(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]), Math.hypot(P[o + 6] - P[o + 3], P[o + 7] - P[o + 4], P[o + 8] - P[o + 5])), k = Math.min(400, Math.max(1, Math.ceil(e / (C * 0.8))));
        for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) { const u = a / k, v = b / k, w = 1 - u - v; for (let i = 0; i < 3; i++) q[i] = P[o + i] * w + P[o + 3 + i] * u + P[o + 6 + i] * v; put(q[0], q[1], q[2]); }
      }
    }
  };

  RL.solve = (q) => {
    const { W, D, H } = q, zones = q.zones && q.zones.length ? q.zones : [[0, 0, W, D]];
    // ---- what stands in the way ----
    const C = Math.max(0.05, Math.cbrt((W * D * H) / 3.2e6)), nx = Math.ceil(W / C), ny = Math.ceil(H / C), nz = Math.ceil(D / C), solid = new Uint8Array(nx * ny * nz);
    const at = (x, y, z) => { const i = (x / C) | 0, j = (y / C) | 0, k = (-z / C) | 0; return x < 0 || y < 0 || z > 0 || i >= nx || j >= ny || k >= nz ? -1 : (k * ny + j) * nx + i; };
    const shapes = new Map();
    for (const p of q.pieces) {
      const key = typeof p.spec === 'string' ? p.spec : JSON.stringify(p.spec); let G = shapes.get(key);
      if (G === undefined) { try { G = q.shape(typeof p.spec === 'string' ? JSON.parse(p.spec) : p.spec); } catch (e) { G = null; } shapes.set(key, G); }
      if (!G) continue;
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      fill(G, C, (X, Y, Z) => { const i = at(p.x + ca * X + sa * Z, (p.z || 0) + Y, -p.y - sa * X + ca * Z); if (i >= 0) solid[i] = 1; });
    }
    // does the light of a lamp at (lx, ly, lz) get to (x, y, z): nothing between, but by the lamp itself (its shade)
    const sees = (x, y, z, lx, ly, lz, off, near) => {
      const dx = lx - x, dy = ly - y, dz = lz - z, L = Math.hypot(dx, dy, dz), n = L / (C * 0.95), end = L - near;
      for (let i = 0; i < n; i++) { const s = off + i * C * 0.95; if (s >= end) return 1; const f = s / L, k = at(x + dx * f, y + dy * f, z + dz * f); if (k >= 0 && solid[k]) return 0; }
      return 1;
    };
    // the lamp's light at a spot, as the shader has it (a cone, its soft edge, its spill; the inverse square to its range)
    const lamps = q.lamps.map((l) => { const d = l.dir || [0, -1, 0], n = Math.hypot(...d) || 1, c = rgb(l.color != null ? l.color : 0xffe6c0); return { at: l.at, c: c.map((v) => v * l.power), y: lum(c) * l.power, range: l.range || 6, dir: l.dir ? d.map((v) => v / n) : null, cos: Math.cos(l.angle || 0.8), pen: l.pen != null ? l.pen : 0.45, spill: Math.min(0.99, l.spill || 0), box: l.box }; });
    const reach = (l, x, y, z) => {
      const b = l.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return 0;
      const dx = l.at[0] - x, dy = l.at[1] - y, dz = l.at[2] - z, d = Math.hypot(dx, dy, dz); if (d >= l.range) return 0;
      const e = Math.max(d, 0.3), w = Math.max(0, 1 - Math.pow(e / l.range, 4)); let k = (w * w) / (e * e);
      if (l.dir) { const cd = -(dx * l.dir[0] + dy * l.dir[1] + dz * l.dir[2]) / (d || 1), t = Math.max(0, Math.min(1, (cd - l.cos) / Math.max(1e-4, l.pen * (1 - l.cos)))); k *= l.spill + (1 - l.spill) * t * t * (3 - 2 * t); }
      return k;
    };
    const R = 0.14, SPOTS = [[0, 0], [R, 0.4 * R], [-0.6 * R, R], [-0.5 * R, -0.9 * R]]; // (a lamp is as big as this: its shadows' edges are soft)
    const zoneAt = (x, z) => { for (let i = zones.length - 1; i >= 0; i--) { const r = zones[i]; if (x >= r[0] && x <= r[2] && -z >= r[1] && -z <= r[3]) return i; } return -1; };

    // ---- the floor ----
    const T = Math.max(0.055, Math.sqrt((W * D) / 30000)), fw = Math.max(2, Math.ceil(W / T)), fh = Math.max(2, Math.ceil(D / T)), raw = new Float32Array(fw * fh * 2), own = new Int16Array(fw * fh);
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
      const x = ((i + 0.5) / fw) * W, z = -((j + 0.5) / fh) * D, y = C * 1.6, o = (j * fw + i) * 2, zi = (own[j * fw + i] = zoneAt(x, z)); let all = 0, got = 0;
      for (const l of lamps) { const k = reach(l, x, 0, z); if (k <= 0) continue; const dy = l.at[1], w = (l.y * k * dy) / (Math.hypot(l.at[0] - x, dy, l.at[2] - z) || 1); if (w <= 0) continue; all += w; const s = SPOTS[(i * 7 + j * 3) & 3], s2 = SPOTS[(i * 7 + j * 3 + 2) & 3]; got += 0.5 * w * (sees(x, y, z, l.at[0] + s[0], l.at[1], l.at[2] + s[1], 0, 0.4) + sees(x, y, z, l.at[0] + s2[0], l.at[1], l.at[2] + s2[1], 0, 0.4)); }
      raw[o] = all > 1e-6 ? got / all : 1;
      const r = zones[zi] || [0, 0, W, D], far = 0.8; let shut = 0;
      for (const d of DOME) for (let s = C * 0.5; s < far; s += C * 1.2) { const X = x + d[0] * s, Y = y + d[1] * s, Z = z + d[2] * s, k = at(X, Y, Z); if ((k >= 0 && solid[k]) || X < r[0] || X > r[2] || -Z < r[1] || -Z > r[3]) { shut += 1 - s / far; break; } }
      raw[o + 1] = 1 - shut / DOME.length;
    }
    const floor = new Uint8Array(fw * fh * 4);
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { // (evened out over its neighbors, those of the same room)
      const o = j * fw + i; let a = 0, b = 0, n = 0;
      for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = i + u, Y = j + v; if (X < 0 || Y < 0 || X >= fw || Y >= fh) continue; const k = Y * fw + X; if (own[k] !== own[o]) continue; const w = 1 / (1 + u * u + v * v); a += w * raw[k * 2]; b += w * raw[k * 2 + 1]; n += w; }
      floor[o * 4] = 255 * (0.12 + 0.88 * (a / n)) + 0.5; floor[o * 4 + 1] = 255 * (0.25 + 0.75 * (b / n)) + 0.5; floor[o * 4 + 3] = 255;
    }

    // ---- the light off the floor, the walls and the ceiling: their patches, what light each has and sends on ----
    const patches = [], area = zones.reduce((s, r) => s + (r[2] - r[0]) * (r[3] - r[1]) * 2 + 2 * H * (r[2] - r[0] + r[3] - r[1]), 0), S = Math.max(0.6, Math.sqrt(area / 420));
    const lit = (x, y, z, n) => { const e = [0, 0, 0]; for (const l of lamps) { const k = reach(l, x, y, z); if (k <= 0) continue; const dx = l.at[0] - x, dy = l.at[1] - y, dz = l.at[2] - z, c = (dx * n[0] + dy * n[1] + dz * n[2]) / (Math.hypot(dx, dy, dz) || 1); if (c <= 0) continue; const v = sees(x + n[0] * C * 1.5, y + n[1] * C * 1.5, z + n[2] * C * 1.5, l.at[0], l.at[1], l.at[2], 0, 0.4); if (v) for (let i = 0; i < 3; i++) e[i] += l.c[i] * k * c; } return e; };
    zones.forEach((r, zi) => {
      const w = r[2] - r[0], d = r[3] - r[1]; if (w < 0.3 || d < 0.3) return;
      const face = (o, u, v, lu, lv, n, col) => { const a = Math.max(1, Math.round(lu / S)), b = Math.max(1, Math.round(lv / S)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const s = ((i + 0.5) / a) * lu, t = ((j + 0.5) / b) * lv, p = [0, 1, 2].map((k) => o[k] + u[k] * s + v[k] * t + n[k] * 0.02), e = lit(p[0], p[1], p[2], n); patches.push({ p, n, zi, e: e.map((q2, k) => q2 * col[k]), A: (lu * lv) / (a * b) }); } };
      const c = q.colors || {}, fl = c.floor || [0.3, 0.25, 0.2], wa = c.wall || [0.5, 0.5, 0.5], ce = c.ceiling || [0.8, 0.8, 0.78], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
      face([r[0], 0, -r[3]], X, Z, w, d, [0, 1, 0], fl); face([r[0], H, -r[3]], X, Z, w, d, [0, -1, 0], ce);
      face([r[0], 0, -r[1]], X, Y, w, H, [0, 0, -1], wa); face([r[0], 0, -r[3]], X, Y, w, H, [0, 0, 1], wa); face([r[0], 0, -r[3]], Z, Y, d, H, [1, 0, 0], wa); face([r[2], 0, -r[3]], Z, Y, d, H, [-1, 0, 0], wa);
    });
    // ---- the air: what reaches each spot of it ----
    const V = Math.max(0.24, Math.cbrt((W * D * H) / 26000)), vx = Math.max(2, Math.ceil(W / V)), vy = Math.max(2, Math.ceil(H / V)), vz = Math.max(2, Math.ceil(D / V)), N = vx * vy * vz, val = new Float32Array(N * 4), room = new Int16Array(N), good = new Uint8Array(N);
    const mid = (i, j, k) => [((i + 0.5) / vx) * W, ((j + 0.5) / vy) * H, -((k + 0.5) / vz) * D];
    const E = 2, ex = Math.ceil(vx / E), ey = Math.ceil(vy / E), ez = Math.ceil(vz / E), far = new Float32Array(ex * ey * ez * 3), sum = zones.map(() => [0, 0]);
    // (the light off the walls every other cell, the lamps' own in each)
    for (let k = 0; k < ez; k++) for (let j = 0; j < ey; j++) for (let i = 0; i < ex; i++) {
      const [x, y, z] = [(Math.min(vx, i * E + 1) / vx) * W, (Math.min(vy, j * E + 1) / vy) * H, -(Math.min(vz, k * E + 1) / vz) * D], zi = Math.max(0, zoneAt(x, z)), o = ((k * ey + j) * ex + i) * 3; let r = 0, g = 0, b = 0;
      for (const p of patches) {
        if (p.zi !== zi) continue; const dx = p.p[0] - x, dy = p.p[1] - y, dz = p.p[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1, c = -(dx * p.n[0] + dy * p.n[1] + dz * p.n[2]) / d; if (c <= 0.02) continue;
        const w = (p.A * c) / (Math.PI * d2 + p.A); if (w * (p.e[0] + p.e[1] + p.e[2]) < 1e-4) continue; let open = 1; for (let s = 0.22; s < d - 0.15; s += 0.16) { const f = s / d, q2 = at(x + dx * f, y + dy * f, z + dz * f); if (q2 >= 0 && solid[q2]) { open = 0.12; break; } }
        r += p.e[0] * w * open; g += p.e[1] * w * open; b += p.e[2] * w * open;
      }
      far[o] = r; far[o + 1] = g; far[o + 2] = b;
    }
    const soft = (x, i) => { const u = Math.max(0, Math.min(x - 1, i)); return u; };
    for (let k = 0; k < vz; k++) for (let j = 0; j < vy; j++) for (let i = 0; i < vx; i++) {
      const o = (k * vy + j) * vx + i, [x, y, z] = mid(i, j, k), zi = Math.max(0, zoneAt(x, z)); room[o] = zi;
      const in1 = at(x, y, z), hole = in1 >= 0 && solid[in1]; good[o] = hole ? 0 : 1; let all = 0, got = 0;
      if (!hole) { for (const l of lamps) { const w = l.y * reach(l, x, y, z); if (w <= 0) continue; all += w; const s = SPOTS[(i + j * 2 + k * 3) & 3]; got += w * sees(x, y, z, l.at[0] + s[0], l.at[1], l.at[2] + s[1], C * 1.2, 0.4); } }
      val[o * 4 + 3] = all > 1e-6 ? got / all : 1;
      const fx = (i + 0.5 - 1) / E, fy = (j + 0.5 - 1) / E, fz = (k + 0.5 - 1) / E, x0 = Math.floor(fx), y0 = Math.floor(fy), z0 = Math.floor(fz);
      for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, d = c >> 2, w = (a ? fx - x0 : 1 - fx + x0) * (b ? fy - y0 : 1 - fy + y0) * (d ? fz - z0 : 1 - fz + z0), e = ((soft(ez, z0 + d) * ey + soft(ey, y0 + b)) * ex + soft(ex, x0 + a)) * 3; for (let m = 0; m < 3; m++) val[o * 4 + m] += w * far[e + m]; }
      if (!hole) { sum[zi][0] += lum(val.subarray(o * 4, o * 4 + 3)); sum[zi][1]++; }
    }
    // (what the furniture stops is not lost: it goes round the room once more, on all of it)
    const kept = zones.map(() => [0, 0]); for (let i = 0; i < N; i++) if (good[i]) { kept[room[i]][0] += val[i * 4 + 3]; kept[room[i]][1]++; }
    const fill2 = kept.map(([a, b]) => 1.15 + 1.6 * (1 - (b ? a / b : 1)));
    const vol = new Uint8Array(N * 4);
    for (let k = 0; k < vz; k++) for (let j = 0; j < vy; j++) for (let i = 0; i < vx; i++) {
      const o = (k * vy + j) * vx + i, s = sum[room[o]], m = s[1] ? s[0] / s[1] : 0, q2 = [0, 0, 0, 0]; let n = 0;
      for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = i + a, Y = j + b, Z = k + c; if (X < 0 || Y < 0 || Z < 0 || X >= vx || Y >= vy || Z >= vz) continue; const e = (Z * vy + Y) * vx + X; if (!good[e] || room[e] !== room[o]) continue; const w = good[o] ? 1 / (1 + 3 * (a * a + b * b + c * c)) : 1; for (let t = 0; t < 4; t++) q2[t] += w * val[e * 4 + t]; n += w; }
      if (!n) { for (let t = 0; t < 4; t++) q2[t] = val[o * 4 + t]; q2[3] = 0.15; n = 1; }
      // (its color held back: a red floor warms a room, it does not dye it)
      { const g = lum(q2); for (let t = 0; t < 3; t++) q2[t] = g + (q2[t] - g) * 0.55; }
      for (let t = 0; t < 3; t++) vol[o * 4 + t] = Math.max(0, Math.min(255, ((m > 1e-6 ? Math.max(0.12, q2[t] / n / m) * fill2[room[o]] : 1) / RL.MOST) * 255 + 0.5));
      vol[o * 4 + 3] = 255 * Math.max(0, Math.min(1, q2[3] / n)) + 0.5;
    }
    return { W, D, H, floor, fw, fh, vol, vx, vy, vz };
  };

  // what RL.solve is asked for a room laid out: its plan, its lamps (I.roomLights); everything but shape, so it can be sent
  // to a worker. (A lamp's own shade is no shadow; what lies on a table is too small for one)
  RL.ask = (plan, lamps, pieces) => {
    const lib = (MB.furnishMaterials && MB.furnishMaterials.lib) || {}, { W, D, H } = plan.room, of = (c, d) => (c ? c.slice(0, 3).map((v) => Math.max(0, Math.min(1, v))) : d), hex = (s) => rgb(parseInt(s.slice(1), 16));
    const fc = plan.floorMat && lib[plan.floorMat] && lib[plan.floorMat].tint && plan.floor && plan.floor.colors && plan.floor.colors.floor, wall = plan.wall != null ? (typeof plan.wall === 'string' ? hex(plan.wall) : rgb(plan.wall)) : null;
    return {
      W, D, H, zones: (plan.rooms && plan.rooms.length ? plan.rooms : [{ rect: [0, 0, W, D] }]).map((r) => r.rect), lamps: lamps.map((l) => ({ at: l.at, color: l.color, power: l.power, range: l.range, dir: l.dir, angle: l.angle, pen: l.pen, spill: l.spill, box: l.box })),
      pieces: (pieces || plan.pieces).filter((p) => !p.on && !/light|lamp|pendant|chandelier|sconce/.test(p.family) && (p.z || 0) < H - 0.4).map((p) => ({ spec: JSON.stringify(p.spec), x: p.x, y: p.y, z: p.z || 0, a: p.a || 0 })),
      colors: { floor: of(fc != null && rgb(fc), [0.34, 0.28, 0.22]), wall: of(wall, [0.6, 0.58, 0.55]), ceiling: [0.86, 0.85, 0.82] },
    };
  };

  // ---- a piece's own shade ------------------------------------------------------------------------
  // Its inside corners, the undersides of its shelves, the floor under it: each corner of its triangles darker by how
  // much of the half ball over it the piece itself shuts off within 30 cm. In the colors it has: nothing more to draw.
  const BALL = Array.from({ length: 34 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 34, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; }), DARK = 0.3;
  RL.shadePiece = (G) => {
    const P = G.pos, N = G.nrm, n = P.length / 9; if (!n) return G;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
    const C = Math.max(0.022, Math.cbrt(((hi[0] - lo[0] + 0.1) * (hi[1] - lo[1] + 0.1) * (hi[2] - lo[2] + 0.1)) / 1.2e6)), nx = Math.ceil((hi[0] - lo[0]) / C) + 3, ny = Math.ceil((hi[1] - lo[1]) / C) + 3, nz = Math.ceil((hi[2] - lo[2]) / C) + 3, g = new Uint8Array(nx * ny * nz);
    const at = (x, y, z) => { const i = Math.floor((x - lo[0]) / C) + 1, j = Math.floor((y - lo[1]) / C) + 1, k = Math.floor((z - lo[2]) / C) + 1; return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (k * ny + j) * nx + i; };
    fill(G, C, (x, y, z) => { const i = at(x, y, z); if (i >= 0) g[i] = 1; });
    const floor = Math.abs(lo[1]) < 0.02, few = n > 6000 ? 2 : 1, facing = new Map(), S0 = C * 1.9, S1 = C * (few > 1 ? 1.5 : 1);
    // (which way a corner faces, to a fifth: the ways out from it, looked along)
    const ways = (a, b, c) => { const k = Math.round(a * 5 + 5) * 121 + Math.round(b * 5 + 5) * 11 + Math.round(c * 5 + 5); let w = facing.get(k); if (!w) { w = []; BALL.forEach((d, i) => { if (few > 1 && i % 2) return; const dn = d[0] * a + d[1] * b + d[2] * c; if (dn >= 0.2) w.push(d[0], d[1], d[2], dn); }); facing.set(k, w); } return w; };
    const open = (x, y, z, a, b, c) => {
      const w = ways(a, b, c), X0 = x + a * C * 0.8, Y0 = y + b * C * 0.8, Z0 = z + c * C * 0.8; let hit = 0, all = 0;
      for (let i = 0; i < w.length; i += 4) { const dn = w[i + 3]; all += dn; for (let s = S0; s < 0.3; s += S1) { const Y = Y0 + w[i + 1] * s; if (floor && Y < 0) { hit += dn * 0.7 * (1 - s / 0.33); break; } const q = at(X0 + w[i] * s, Y, Z0 + w[i + 2] * s); if (q >= 0 && g[q]) { hit += dn * (1 - s / 0.33); break; } } }
      return all ? 1 - hit / all : 1;
    };
    // (a corner stands for all the triangles that meet there facing one way: looked at once, a little way in from it)
    const sum = new Map(), key = new Float64Array(n * 3).fill(-1), q = (v, k) => Math.round((v - lo[k]) * 500) + 2;
    for (const [s, c, id] of G.groups) {
      if (clear(id)) continue;
      for (let t = s; t < s + c; t++) {
        const o = t * 9, m0 = (P[o] + P[o + 3] + P[o + 6]) / 3, m1 = (P[o + 1] + P[o + 4] + P[o + 7]) / 3, m2 = (P[o + 2] + P[o + 5] + P[o + 8]) / 3;
        for (let k = 0; k < 3; k++) {
          const i = o + k * 3, e = ((q(P[i], 0) * 4096 + q(P[i + 1], 1)) * 4096 + q(P[i + 2], 2)) * 729 + (Math.round(N[i] * 4 + 4) * 9 + Math.round(N[i + 1] * 4 + 4)) * 9 + Math.round(N[i + 2] * 4 + 4); key[t * 3 + k] = e;
          const was = sum.get(e); if (was && was[1] > 1) continue; // (two looks are enough)
          const dx = m0 - P[i], dy = m1 - P[i + 1], dz = m2 - P[i + 2], L = Math.hypot(dx, dy, dz) || 1, f = Math.min(0.05, L * 0.4) / L, r = open(P[i] + dx * f, P[i + 1] + dy * f, P[i + 2] + dz * f, N[i], N[i + 1], N[i + 2]);
          if (was) { was[0] += r; was[1]++; } else sum.set(e, [r, 1]);
        }
      }
    }
    const K = G.col; for (let i = 0; i < n * 3; i++) { if (key[i] < 0) continue; const e = sum.get(key[i]), m = DARK + (1 - DARK) * Math.pow(Math.min(1, (e[0] / e[1]) * 1.15), 1.25); for (let c = 0; c < 3; c++) K[i * 3 + c] *= m; }
    return G;
  };
})();
