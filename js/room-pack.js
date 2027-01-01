// A shape's corners, each kept once: three corners a triangle hold every corner two or three times over, and a room has
// half a million. MB.roomPack({pos, nrm, col, uv}) -> {pos, nrm, col, uv, idx}, the same triangles exactly (corners are
// one only when every number of them is). Also a worker of its own, for js/room-batch.js: {id, pos, nrm, col, uv} in,
// {id, ...} out.
(function () {
  const root = typeof self !== 'undefined' ? self : window, MB = (root.MB = root.MB || {});
  MB.roomPack = function ({ pos, nrm, col, uv }) {
    const n = pos.length / 3, P = new Uint32Array(pos.buffer, pos.byteOffset, n * 3), N = new Uint32Array(nrm.buffer, nrm.byteOffset, n * 2), C = new Uint32Array(col.buffer, col.byteOffset, n * 2), U = new Uint32Array(uv.buffer, uv.byteOffset, n * 2);
    let size = 16; while (size < n * 2) size *= 2;
    const slots = new Int32Array(size).fill(-1), from = new Uint32Array(n), idx = new Uint32Array(n); let m = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = i * 2;
      let h = Math.imul(P[a], 0x9e3779b1); h = Math.imul(h ^ (h >>> 15) ^ P[a + 1], 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ P[a + 2], 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ N[b], 0x9e3779b1); h = Math.imul(h ^ (h >>> 15) ^ N[b + 1], 0x85ebca6b); h = Math.imul(h ^ (h >>> 13) ^ U[b], 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16) ^ U[b + 1], 0x9e3779b1); h = Math.imul(h ^ (h >>> 15) ^ C[b], 0x85ebca6b); h ^= h >>> 13;
      let s = h & (size - 1);
      for (;;) {
        const v = slots[s];
        if (v < 0) { slots[s] = m; from[m] = i; idx[i] = m++; break; }
        const j = from[v], c = j * 3, d = j * 2;
        if (P[a] === P[c] && P[a + 1] === P[c + 1] && P[a + 2] === P[c + 2] && N[b] === N[d] && N[b + 1] === N[d + 1] && C[b] === C[d] && C[b + 1] === C[d + 1] && U[b] === U[d] && U[b + 1] === U[d + 1]) { idx[i] = v; break; }
        s = (s + 1) & (size - 1);
      }
    }
    const take = (A, k) => { const out = new Uint32Array(m * k); for (let v = 0; v < m; v++) for (let q = 0, i = from[v] * k; q < k; q++) out[v * k + q] = A[i + q]; return out.buffer; };
    return { pos: new Float32Array(take(P, 3)), nrm: new Int16Array(take(N, 2)), col: new Uint16Array(take(C, 2)), uv: new Float32Array(take(U, 2)), idx };
  };
  if (typeof document === 'undefined' && typeof importScripts === 'function') root.onmessage = (e) => { const r = MB.roomPack(e.data); r.id = e.data.id; root.postMessage(r, [r.pos.buffer, r.nrm.buffer, r.col.buffer, r.uv.buffer, r.idx.buffer]); };
})();
