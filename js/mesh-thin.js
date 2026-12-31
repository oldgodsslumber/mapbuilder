/* The middle version of a piece of furniture: every part of it still there, with fewer triangles. The graphics levels Low
 * and Medium draw rooms and yards with it (js/graphics.js); the furniture's workers make it (js/furnish-worker.js).
 *
 *   MB.thin(G, off)   G as F.grouped gives it (js/furnish.js) -> the same, no surface moved further than about `off` meters
 *
 * Each separate part is taken by itself. Its corners are drawn into their neighbors one at a time, the one that changes the
 * shape least first (the usual squared distance to the planes round it), until the next would move the surface too far: a
 * rounded box edge turns sharp, a tube of twelve sides gets six. Only corners the part already had are used, so it never
 * reaches past itself, and every triangle's corners keep their own shading, color and place on the picture, so the part is
 * still lit as round. A part that would lose its shape (a wire, a thin leg) is done again more carefully. Parts that are
 * the same but for where they stand (a shelf of jars) are worked out once and remembered.
 */
(function () {
  const MB = typeof window === 'undefined' ? self.MB : window.MB;
  const KEEP = 0.7, FEW = 12; // the share of its surface a part must keep; parts of so few triangles are left alone
  // one part: xyz its corners, tri its triangles; -> which corner each corner became
  function gather(xyz, tri, off) {
    const nV = xyz.length / 3, nT = tri.length / 3, T = Int32Array.from(tri), to = new Int32Array(nV), Q = new Float64Array(nV * 11), dead = new Uint8Array(nT), gone = new Uint8Array(nV), mark = new Int32Array(nV), moved = new Float64Array(nV), of = Array.from({ length: nV }, () => []);
    for (let i = 0; i < nV; i++) to[i] = i;
    const plane = (i, a, b, c, d, w) => { const q = i * 11; Q[q] += w * a * a; Q[q + 1] += w * a * b; Q[q + 2] += w * a * c; Q[q + 3] += w * a * d; Q[q + 4] += w * b * b; Q[q + 5] += w * b * c; Q[q + 6] += w * b * d; Q[q + 7] += w * c * c; Q[q + 8] += w * c * d; Q[q + 9] += w * d * d; Q[q + 10] += w; };
    const N = [0, 0, 0, 0];
    const normal = (a, b, c) => {
      const ux = xyz[b * 3] - xyz[a * 3], uy = xyz[b * 3 + 1] - xyz[a * 3 + 1], uz = xyz[b * 3 + 2] - xyz[a * 3 + 2], wx = xyz[c * 3] - xyz[a * 3], wy = xyz[c * 3 + 1] - xyz[a * 3 + 1], wz = xyz[c * 3 + 2] - xyz[a * 3 + 2];
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.sqrt(x * x + y * y + z * z);
      N[3] = l;
      if (l > 0) (N[0] = x / l), (N[1] = y / l), (N[2] = z / l);
      return l > 1e-14;
    };
    const edge = new Map(), ek = (a, b) => (a < b ? a * nV + b : b * nV + a);
    for (let t = 0; t < nT; t++) {
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2];
      if (a === b || b === c || a === c) { dead[t] = 1; continue; } // (a sliver with two corners in one place: nothing to see, and a corner is not its own neighbor)
      of[a].push(t); of[b].push(t); of[c].push(t);
      for (const [p, q] of [[a, b], [b, c], [c, a]]) edge.set(ek(p, q), (edge.get(ek(p, q)) || 0) + 1);
      if (!normal(a, b, c)) continue;
      const d = -(N[0] * xyz[a * 3] + N[1] * xyz[a * 3 + 1] + N[2] * xyz[a * 3 + 2]);
      for (const i of [a, b, c]) plane(i, N[0], N[1], N[2], d, N[3]);
    }
    // an open edge (a sheet's rim) holds its line: a plane standing on it
    for (let t = 0; t < nT; t++) for (let e = 0; e < 3 && !dead[t]; e++) {
      const a = T[t * 3 + e], b = T[t * 3 + ((e + 1) % 3)];
      if (edge.get(ek(a, b)) !== 1 || !normal(T[t * 3], T[t * 3 + 1], T[t * 3 + 2])) continue;
      const ex = xyz[b * 3] - xyz[a * 3], ey = xyz[b * 3 + 1] - xyz[a * 3 + 1], ez = xyz[b * 3 + 2] - xyz[a * 3 + 2], x = ey * N[2] - ez * N[1], y = ez * N[0] - ex * N[2], z = ex * N[1] - ey * N[0], l = Math.hypot(x, y, z);
      if (l < 1e-9) continue;
      const d = -(x * xyz[a * 3] + y * xyz[a * 3 + 1] + z * xyz[a * 3 + 2]) / l, w = l * l;
      plane(a, x / l, y / l, z / l, d, w); plane(b, x / l, y / l, z / l, d, w);
    }
    // what it costs to draw v into u: how far u lies from the planes round both, squared
    const cost = (v, u) => {
      const a = v * 11, b = u * 11, x = xyz[u * 3], y = xyz[u * 3 + 1], z = xyz[u * 3 + 2], w = Q[a + 10] + Q[b + 10];
      if (!w) return 0;
      const e = (Q[a] + Q[b]) * x * x + (Q[a + 4] + Q[b + 4]) * y * y + (Q[a + 7] + Q[b + 7]) * z * z + 2 * ((Q[a + 1] + Q[b + 1]) * x * y + (Q[a + 2] + Q[b + 2]) * x * z + (Q[a + 5] + Q[b + 5]) * y * z + (Q[a + 3] + Q[b + 3]) * x + (Q[a + 6] + Q[b + 6]) * y + (Q[a + 8] + Q[b + 8]) * z) + Q[a + 9] + Q[b + 9];
      return e > 0 ? e / w : 0;
    };
    // the cheapest first (a heap: cost, from, into; what has changed since is weighed again as it comes up)
    const H = [], less = (p, q) => p[0] < q[0] || (p[0] === q[0] && (p[1] < q[1] || (p[1] === q[1] && p[2] < q[2])));
    const push = (e) => { let i = H.length; H.push(e); while (i) { const p = (i - 1) >> 1; if (!less(e, H[p])) break; H[i] = H[p]; i = p; } H[i] = e; };
    const pop = () => { const top = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && less(H[c + 1], H[c])) c++; if (!less(H[c], e)) break; H[i] = H[c]; i = c; } H[i] = e; } return top; };
    const max = off * off;
    const offer = (v, u) => { const c = cost(v, u); if (c <= max) push([c, v, u]); };
    for (const k of edge.keys()) { const a = Math.floor(k / nV), b = k % nV; offer(a, b); offer(b, a); }
    let step = 0;
    while (H.length) {
      const [c, v, u] = pop();
      if (gone[v] || gone[u]) continue;
      const now = cost(v, u);
      if (now > c * 1.0001 + 1e-16) { if (now <= max) push([now, v, u]); continue; }
      // still neighbors, and no triangle turned over or made a sliver by it
      // (the cost is a mean over all that was gathered, so the far tip of a big part would weigh little: how far the
      // surface moves here is measured by itself too, added up over the corners drawn in one after the other)
      let near = false, ok = true, far = 0;
      for (const t of of[v]) { if (dead[t]) continue; if (T[t * 3] === u || T[t * 3 + 1] === u || T[t * 3 + 2] === u) { near = true; break; } }
      if (!near) continue;
      for (const t of of[v]) {
        if (dead[t]) continue;
        const a = T[t * 3], b = T[t * 3 + 1], d = T[t * 3 + 2];
        if (a === u || b === u || d === u) continue;
        if (!normal(a, b, d)) continue;
        const x = N[0], y = N[1], z = N[2];
        far = Math.max(far, Math.abs(x * (xyz[u * 3] - xyz[v * 3]) + y * (xyz[u * 3 + 1] - xyz[v * 3 + 1]) + z * (xyz[u * 3 + 2] - xyz[v * 3 + 2])));
        if (!normal(a === v ? u : a, b === v ? u : b, d === v ? u : d) || x * N[0] + y * N[1] + z * N[2] < 0.3) { ok = false; break; }
      }
      if (!ok || far + moved[v] > off * 2) continue;
      for (const t of of[v]) {
        if (dead[t]) continue;
        for (let e = 0; e < 3; e++) if (T[t * 3 + e] === v) T[t * 3 + e] = u;
        if (T[t * 3] === T[t * 3 + 1] || T[t * 3 + 1] === T[t * 3 + 2] || T[t * 3] === T[t * 3 + 2]) dead[t] = 1;
        else of[u].push(t);
      }
      gone[v] = 1; to[v] = u; moved[u] = Math.max(moved[u], far + moved[v]);
      for (let k = 0; k < 11; k++) Q[u * 11 + k] += Q[v * 11 + k];
      step++;
      of[u] = of[u].filter((t) => !dead[t]);
      for (const t of of[u]) for (let e = 0; e < 3; e++) { const i = T[t * 3 + e]; if (i !== u && mark[i] !== step) { mark[i] = step; offer(i, u); offer(u, i); } }
    }
    const end = (i) => { while (to[i] !== i) i = to[i] = to[to[i]]; return i; };
    for (let i = 0; i < nV; i++) to[i] = end(i);
    return to;
  }
  const known = new Map(); // (kept from piece to piece: the next bay's shelf has the same jars)
  MB.thin = function (G, off) {
    // corners at the same place (to a fifth of a millimeter) are one: a table of its own, quicker than a Map over numbers this big
    const P = G.pos, nT = P.length / 9, nV = nT * 3, id = new Int32Array(nV);
    let bits = 10;
    while (1 << bits < nV * 1.5) bits++;
    const mask = (1 << bits) - 1, slot = new Int32Array(1 << bits).fill(-1), IX = new Int32Array(nV * 3), X = new Float64Array(nV * 3);
    let n = 0;
    for (let v = 0; v < nV; v++) {
      const q = v * 3, x = (P[q] * 5000 + 500000.5) | 0, y = (P[q + 1] * 5000 + 500000.5) | 0, z = (P[q + 2] * 5000 + 500000.5) | 0; // (whole numbers from the start: rounding is the slow part)
      let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
      h = (h ^ (h >>> 15)) & mask;
      let i;
      while ((i = slot[h]) >= 0 && (IX[i * 3] !== x || IX[i * 3 + 1] !== y || IX[i * 3 + 2] !== z)) h = (h + 1) & mask;
      if (i < 0) { i = slot[h] = n++; const o = i * 3; IX[o] = x; IX[o + 1] = y; IX[o + 2] = z; X[o] = P[q]; X[o + 1] = P[q + 1]; X[o + 2] = P[q + 2]; }
      id[v] = i;
    }
    // the separate parts: triangles that share corners
    const up = new Int32Array(n), to = new Int32Array(n);
    for (let i = 0; i < n; i++) up[i] = to[i] = i;
    const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < nT; t++) { const a = root(id[t * 3]); up[root(id[t * 3 + 1])] = a; up[root(id[t * 3 + 2])] = a; }
    const parts = new Map(), local = new Int32Array(n).fill(-1);
    for (let t = 0; t < nT; t++) {
      const r = root(id[t * 3]); let p = parts.get(r);
      if (!p) parts.set(r, (p = { v: [], tri: [] }));
      for (let c = 0; c < 3; c++) { const i = id[t * 3 + c]; if (local[i] < 0) { local[i] = p.v.length; p.v.push(i); } p.tri.push(local[i]); }
    }
    const area = (xyz, tri, m) => {
      let s = 0;
      for (let t = 0; t < tri.length; t += 3) {
        const a = m ? m[tri[t]] : tri[t], b = m ? m[tri[t + 1]] : tri[t + 1], c = m ? m[tri[t + 2]] : tri[t + 2];
        if (a === b || b === c || a === c) continue;
        const ux = xyz[b * 3] - xyz[a * 3], uy = xyz[b * 3 + 1] - xyz[a * 3 + 1], uz = xyz[b * 3 + 2] - xyz[a * 3 + 2], wx = xyz[c * 3] - xyz[a * 3], wy = xyz[c * 3 + 1] - xyz[a * 3 + 1], wz = xyz[c * 3 + 2] - xyz[a * 3 + 2];
        const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
        s += Math.sqrt(x * x + y * y + z * z);
      }
      return s;
    };
    if (known.size > 30000) known.clear();
    for (const p of parts.values()) {
      if (p.tri.length / 3 <= FEW) continue;
      // (measured from its first corner: the same part standing elsewhere is known already)
      const o = p.v[0] * 3, xyz = new Float64Array(p.v.length * 3);
      let k = off + ':' + p.v.length + ':' + p.tri.length, h = 7, g = 11;
      p.v.forEach((i, j) => { for (let c = 0; c < 3; c++) { const q = X[i * 3 + c] - X[o + c]; xyz[j * 3 + c] = q; const r = Math.round(q * 2000); h = (Math.imul(h, 31) + r) | 0; g = (Math.imul(g ^ r, 16777619) + j) | 0; } });
      for (let j = 0; j < p.tri.length; j++) (h = (Math.imul(h, 31) + p.tri[j]) | 0), (g = Math.imul(g ^ p.tri[j], 16777619));
      k += ':' + h + ':' + g;
      let m = known.get(k);
      if (!m) {
        const all = area(xyz, p.tri, null);
        for (const d of [off, off * 0.6, off * 0.3, 0]) { m = d ? gather(xyz, p.tri, d) : null; if (!m || area(xyz, p.tri, m) >= all * KEEP) break; }
        known.set(k, (m = m || xyz.length && Int32Array.from(p.v, (_, j) => j)));
      }
      p.v.forEach((i, j) => (to[i] = p.v[m[j]]));
    }
    let kept = 0;
    const stay = new Uint8Array(nT);
    for (let t = 0; t < nT; t++) { const a = to[id[t * 3]], b = to[id[t * 3 + 1]], c = to[id[t * 3 + 2]]; if (a !== b && b !== c && a !== c) (stay[t] = 1), kept++; }
    // (a material that would be gone altogether, a rack's thin edging, stays as it is)
    const raw = new Uint8Array(nT);
    for (const [from, count] of G.groups) { let some = false; for (let t = from; t < from + count && !some; t++) some = !!stay[t]; if (!some) for (let t = from; t < from + count; t++) (stay[t] = raw[t] = 1), kept++; }
    const out = Object.assign({}, G, { pos: new Float32Array(kept * 9), nrm: new Float32Array(kept * 9), col: new Float32Array(kept * 9), uv: new Float32Array(kept * 6), groups: [], tris: kept });
    let o = 0;
    for (const [from, count, mat] of G.groups) {
      const start = o;
      for (let t = from; t < from + count; t++) {
        if (!stay[t]) continue;
        for (let c = 0; c < 3; c++) { const j = id[t * 3 + c], i = (raw[t] ? j : to[j]) * 3, q = o * 9 + c * 3; out.pos[q] = X[i]; out.pos[q + 1] = X[i + 1]; out.pos[q + 2] = X[i + 2]; }
        for (let k = 0, a = t * 9, b = o * 9; k < 9; k++) { out.nrm[b + k] = G.nrm[a + k]; out.col[b + k] = G.col[a + k]; }
        for (let k = 0, a = t * 6, b = o * 6; k < 6; k++) out.uv[b + k] = G.uv[a + k];
        o++;
      }
      if (o > start) out.groups.push([start, o - start, mat]);
    }
    return out;
  };
})();
