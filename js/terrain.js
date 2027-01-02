// Terrain: a square heightfield over the map, painted with brushes, with a sea level and painted
// water bodies. Heights live in a Float32Array beside the document (too big for plain JSON
// edits) and are written into world.terrain as a 16-bit PNG whenever they change. On top of the
// painted terrain sits the *graded* surface: roads cut and fill their corridor, buildings get a
// level pad. The 3D view and export use the graded surface; brushes always edit the painted one.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools, Rail = MB.rail;
  const h = U.h;
  const Tn = (MB.terrain = {});
  const N = 1025; // samples per side
  const BASE = 4; // height of fresh, unpainted land above sea level 0
  Tn.N = N;
  Tn.SIZES = [1024, 2048, 4096, 8192, 16384];

  let H = null; // painted heights, row 0 = south
  let meta = null; // D.world.terrain
  Tn.version = 0; // bumps on every height change
  const smooth = U.smoothstep;

  Tn.exists = () => !!(meta && H);
  Tn.meta = () => meta;
  Tn.heights = () => H;
  Tn.seaLevel = () => (meta ? meta.seaLevel : 0);
  Tn.cell = () => (meta ? meta.sampleMeters : 2);
  Tn.extent = () => (meta ? [meta.originX, meta.originY, meta.originX + (N - 1) * meta.sampleMeters, meta.originY + (N - 1) * meta.sampleMeters] : [-1024, -1024, 1024, 1024]);

  function sample(A, x, y) {
    if (!A) return BASE;
    const c = meta.sampleMeters;
    let fx = (x - meta.originX) / c, fy = (y - meta.originY) / c;
    fx = fx < 0 ? 0 : fx > N - 1 ? N - 1 : fx;
    fy = fy < 0 ? 0 : fy > N - 1 ? N - 1 : fy;
    const i = Math.min(N - 2, Math.floor(fx)), j = Math.min(N - 2, Math.floor(fy));
    const tx = fx - i, ty = fy - j, o = j * N + i;
    return (A[o] * (1 - tx) + A[o + 1] * tx) * (1 - ty) + (A[o + N] * (1 - tx) + A[o + N + 1] * tx) * ty;
  }
  // ---- detail tiles --------------------------------------------------------------------------
  // The base grid is always N×N samples, so a map wider than 2 km keeps one height every 4, 8 or
  // 16 m. Where the ground is shaped there it also keeps 2 m detail, in 256 m tiles (the map's
  // tile grid) on a lattice fixed to the world: detail sample (fi, fj) sits at (2 fi, 2 fj). A tile
  // starts as the base under it. The base always holds the detail's own heights at its samples,
  // so whatever reads only the base sees the same ground, coarser. On a map of 2 m or finer there
  // are never any tiles and the base is the whole story.
  const FINE = 2, TS = 128; // detail spacing (m); samples per tile side: TS * FINE = 256 m
  Tn.FINE = FINE;
  Tn.TILE = TS * FINE;
  let tiles = new Map(); // tileKey(ix, iy) -> Float32Array(TS * TS), row 0 = south
  const tileDirty = new Set(); // tiles changed since they were last encoded for saving
  const tilePicDirty = new Set(); // tiles whose 2D picture is out of date
  const tilePics = new Map(); // tileKey -> canvas: a detail tile's 2D picture
  const tileSaved = new Map(); // tileKey -> {png16, min, max} as last encoded
  const tileKey = (ix, iy) => (ix + 32768) * 65536 + (iy + 32768);
  const keyTile = (k) => [Math.floor(k / 65536) - 32768, (k % 65536) - 32768];
  // detail is kept when the base is coarser than it (and lines up with its lattice)
  const detail = () => !!meta && meta.sampleMeters > FINE && Number.isInteger(meta.sampleMeters / FINE) && Number.isInteger(meta.originX / FINE) && Number.isInteger(meta.originY / FINE);
  Tn.detail = detail;
  // the terrain's extent on the detail lattice: [fi0, fj0, fi1, fj1]
  const fineExt = () => [meta.originX / FINE, meta.originY / FINE, (meta.originX + (N - 1) * meta.sampleMeters) / FINE, (meta.originY + (N - 1) * meta.sampleMeters) / FINE];
  // painted height at detail sample (fi, fj): its tile's, else the base's
  function hget(fi, fj) {
    const t = tiles.get(tileKey(fi >> 7, fj >> 7));
    return t ? t[((fj & 127) << 7) | (fi & 127)] : sample(H, fi * FINE, fj * FINE);
  }
  // bilinear height at (x, y) over the detail lattice, each sample from get(fi, fj)
  function fineAt(get, x, y) {
    const e = fineExt();
    let fx = x / FINE, fy = y / FINE;
    fx = fx < e[0] ? e[0] : fx > e[2] ? e[2] : fx;
    fy = fy < e[1] ? e[1] : fy > e[3] ? e[3] : fy;
    const i = Math.min(e[2] - 1, Math.floor(fx)), j = Math.min(e[3] - 1, Math.floor(fy)), tx = fx - i, ty = fy - j;
    return (get(i, j) * (1 - tx) + get(i + 1, j) * tx) * (1 - ty) + (get(i, j + 1) * (1 - tx) + get(i + 1, j + 1) * tx) * ty;
  }
  // Painted terrain height at a world point.
  Tn.heightAt = (x, y) => {
    if (!tiles.size) return sample(H, x, y);
    // away from any tile the detail lattice is the base's own bilinear surface
    const fi = Math.floor(x / FINE), fj = Math.floor(y / FINE), k = tileKey(fi >> 7, fj >> 7);
    if (k === tileKey((fi + 1) >> 7, (fj + 1) >> 7) && !tiles.has(k)) return sample(H, x, y);
    return fineAt(hget, x, y);
  };
  Tn.tileCount = () => tiles.size;
  Tn.tileKeys = () => [...tiles.keys()].map(keyTile);

  // An editing window: the painted heights over a world box as one dense grid, indexed like the
  // base (A[j * s + i], sample (i, j) at (ox + i c, oy + j c)). On a 2 m (or finer) map it is the
  // base itself. On a coarser one it is a 2 m copy read from the tiles (or the base where there
  // are none), and put() writes back what changed. r is the box's index range (with `pad`
  // samples round it); a detail window also copies `ring` samples round r for neighbour reads.
  function win(box, pad, ring) {
    if (!detail()) {
      const r = range(box, pad);
      return r && { A: H, s: N, W: N, Hn: N, ox: meta.originX, oy: meta.originY, c: meta.sampleMeters, r, br: r, base: true, range, toBase: (q) => q };
    }
    const e = fineExt(), p = (pad || 0) + (ring || 0);
    const fi0 = Math.max(e[0], Math.floor(box[0] / FINE) - p), fj0 = Math.max(e[1], Math.floor(box[1] / FINE) - p);
    const fi1 = Math.min(e[2], Math.ceil(box[2] / FINE) + p), fj1 = Math.min(e[3], Math.ceil(box[3] / FINE) + p);
    if (fi0 > fi1 || fj0 > fj1) return null;
    const W = fi1 - fi0 + 1, Hn = fj1 - fj0 + 1, A = new Float32Array(W * Hn);
    readFine(tiles, A, fi0, fj0, W, Hn);
    const w = { A, orig: A.slice(), s: W, W, Hn, ox: fi0 * FINE, oy: fj0 * FINE, c: FINE, fi0, fj0, base: false };
    // index range of a world box inside the window
    w.range = (b, pd) => {
      const q = pd || 0;
      const i0 = Math.max(0, Math.floor((b[0] - w.ox) / FINE) - q), j0 = Math.max(0, Math.floor((b[1] - w.oy) / FINE) - q);
      const i1 = Math.min(W - 1, Math.ceil((b[2] - w.ox) / FINE) + q), j1 = Math.min(Hn - 1, Math.ceil((b[3] - w.oy) / FINE) + q);
      return i0 > i1 || j0 > j1 ? null : [i0, j0, i1, j1];
    };
    const q = pad || 0;
    w.r = [Math.max(fi0, Math.floor(box[0] / FINE) - q) - fi0, Math.max(fj0, Math.floor(box[1] / FINE) - q) - fj0, Math.min(fi1, Math.ceil(box[2] / FINE) + q) - fi0, Math.min(fj1, Math.ceil(box[3] / FINE) + q) - fj0];
    if (w.r[0] > w.r[2] || w.r[1] > w.r[3]) return null;
    // a local index range -> the base range covering it (what changed() and record() take)
    w.toBase = (q) => range([w.ox + q[0] * FINE, w.oy + q[1] * FINE, w.ox + q[2] * FINE, w.oy + q[3] * FINE]);
    w.br = w.toBase([0, 0, W - 1, Hn - 1]);
    return w;
  }
  // Fill A (W×Hn, from detail sample (fi0, fj0)) from a tile store, the base where it has none.
  function readFine(store, A, fi0, fj0, W, Hn) {
    for (let ty = fj0 >> 7; ty <= (fj0 + Hn - 1) >> 7; ty++) {
      for (let tx = fi0 >> 7; tx <= (fi0 + W - 1) >> 7; tx++) {
        const t = store.get(tileKey(tx, ty));
        const a0 = Math.max(fi0, tx * TS), a1 = Math.min(fi0 + W - 1, tx * TS + TS - 1);
        const b0 = Math.max(fj0, ty * TS), b1 = Math.min(fj0 + Hn - 1, ty * TS + TS - 1);
        for (let fj = b0; fj <= b1; fj++) {
          const o = (fj - fj0) * W - fi0;
          if (t) A.set(t.subarray((fj - ty * TS) * TS + a0 - tx * TS, (fj - ty * TS) * TS + a1 - tx * TS + 1), o + a0);
          else for (let fi = a0; fi <= a1; fi++) A[o + fi] = sample(H, fi * FINE, fj * FINE);
        }
      }
    }
  }
  // Write a detail window back: every tile where something changed (made from the base when it
  // is new), then the base samples under the window. Base windows are written in place already.
  // only: a set of tile keys to write (and the base under them alone); others are left as they are.
  function put(w, only) {
    if (w.base) return;
    const { A, orig, W, Hn, fi0, fj0 } = w;
    for (let ty = fj0 >> 7; ty <= (fj0 + Hn - 1) >> 7; ty++) {
      for (let tx = fi0 >> 7; tx <= (fi0 + W - 1) >> 7; tx++) {
        if (only && !only.has(tileKey(tx, ty))) continue;
        const a0 = Math.max(fi0, tx * TS), a1 = Math.min(fi0 + W - 1, tx * TS + TS - 1);
        const b0 = Math.max(fj0, ty * TS), b1 = Math.min(fj0 + Hn - 1, ty * TS + TS - 1);
        let diff = false;
        for (let fj = b0; fj <= b1 && !diff; fj++) {
          const o = (fj - fj0) * W - fi0;
          for (let fi = a0; fi <= a1; fi++) if (A[o + fi] !== orig[o + fi]) { diff = true; break; }
        }
        if (!diff) continue;
        const k = tileKey(tx, ty);
        let t = tiles.get(k);
        keepTile(k, t);
        if (!t) {
          t = new Float32Array(TS * TS);
          for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) t[j * TS + i] = sample(H, (tx * TS + i) * FINE, (ty * TS + j) * FINE);
          tiles.set(k, t);
        }
        for (let fj = b0; fj <= b1; fj++) t.set(A.subarray((fj - fj0) * W + a0 - fi0, (fj - fj0) * W + a1 - fi0 + 1), (fj - ty * TS) * TS + a0 - tx * TS);
        tileDirty.add(k);
        tilePicDirty.add(k);
      }
    }
    // the base samples the window covers take its heights
    const e = fineExt(), k = meta.sampleMeters / FINE;
    const bi0 = Math.ceil((fi0 - e[0]) / k), bi1 = Math.floor((fi0 + W - 1 - e[0]) / k);
    const bj0 = Math.ceil((fj0 - e[1]) / k), bj1 = Math.floor((fj0 + Hn - 1 - e[1]) / k);
    for (let j = bj0; j <= bj1; j++) {
      const row = (e[1] + j * k - fj0) * W - fi0 + e[0];
      for (let i = bi0; i <= bi1; i++) {
        if (only && !only.has(tileKey((e[0] + i * k) >> 7, (e[1] + j * k) >> 7))) continue;
        H[j * N + i] = A[row + i * k];
      }
    }
  }
  // Undo for detail tiles: a snapshot (Tn.snapshot) also keeps each tile as it was the first time
  // an edit after it touches that tile (null: the tile did not exist yet).
  const captures = new Map(); // snapshot array -> Map(tileKey -> Float32Array | null)
  function keepTile(k, t) {
    for (const cap of captures.values()) if (!cap.has(k)) cap.set(k, t ? t.slice() : null);
  }

  // World box -> clamped index range [i0, j0, i1, j1] (inclusive), or null when outside.
  function range(box, pad) {
    const c = meta.sampleMeters, p = pad || 0;
    const i0 = Math.max(0, Math.floor((box[0] - meta.originX) / c) - p), j0 = Math.max(0, Math.floor((box[1] - meta.originY) / c) - p);
    const i1 = Math.min(N - 1, Math.ceil((box[2] - meta.originX) / c) + p), j1 = Math.min(N - 1, Math.ceil((box[3] - meta.originY) / c) + p);
    return i0 > i1 || j0 > j1 ? null : [i0, j0, i1, j1];
  }
  const boxOf = (r) => [meta.originX + r[0] * meta.sampleMeters, meta.originY + r[1] * meta.sampleMeters, meta.originX + r[2] * meta.sampleMeters, meta.originY + r[3] * meta.sampleMeters];

  // ---- change tracking, undo and saving ------------------------------------------------------

  function changed(r) {
    Tn.version++;
    paintDirty(r);
    gradeDirty(r ? boxOf(r) : null);
    scheduleEncode();
    MB.bus.emit('terrain', r ? boxOf(r) : null);
    V.request();
  }

  // Record the difference between `before` (a full copy taken earlier) and the heights now, over
  // index range r, as one undoable step. Heights already hold the new values.
  function record(before, r, label) {
    // detail tiles the edit touched: as they were and as they are now
    const cap = captures.get(before);
    captures.delete(before);
    const tl = [];
    if (cap) {
      for (const [k, was] of cap) {
        const now = tiles.get(k);
        if (!now && !was) continue;
        if (now && was && now.every((v, q) => v === was[q])) continue;
        tl.push([k, was, now ? now.slice() : null]);
      }
    }
    const w = r[2] - r[0] + 1, hh = r[3] - r[1] + 1;
    const delta = new Float32Array(w * hh);
    let any = tl.length > 0;
    for (let j = 0; j < hh; j++) {
      const o = (r[1] + j) * N + r[0];
      for (let i = 0; i < w; i++) {
        const d = H[o + i] - before[o + i];
        delta[j * w + i] = d;
        if (d !== 0) any = true;
      }
    }
    if (!any) return false;
    let first = true; // the new heights are already in place the first time
    const applyDelta = (sign) => {
      if (!first) {
        for (let j = 0; j < hh; j++) {
          const o = (r[1] + j) * N + r[0];
          for (let i = 0; i < w; i++) H[o + i] += sign * delta[j * w + i];
        }
        for (const [k, was, now] of tl) {
          const v = sign > 0 ? now : was;
          if (v) tiles.set(k, v.slice());
          else tiles.delete(k);
          tileDirty.add(k);
          tilePicDirty.add(k);
        }
      }
      first = false;
      changed(r);
    };
    D.transact(label, () => D.custom('terrain.heights', () => applyDelta(1), () => applyDelta(-1), boxOf(r)));
    return true;
  }
  // A copy of the base heights to record an edit against (or put back); detail tiles the edit
  // touches are kept as they go (keepTile). Every snapshot ends in record(), restore() or release().
  Tn.snapshot = () => {
    const s = H.slice();
    if (detail()) captures.set(s, new Map());
    return s;
  };
  // Put the heights back as they were at a snapshot, without an undo step.
  function restore(before) {
    H.set(before);
    const cap = captures.get(before);
    captures.delete(before);
    if (cap) for (const [k, was] of cap) {
      if (was) tiles.set(k, was);
      else tiles.delete(k);
      tileDirty.add(k);
      tilePicDirty.add(k);
    }
  }
  Tn.release = (before) => captures.delete(before);
  // Replace the base heights with Z (N×N, as land generation makes them). Detail tiles keep
  // their own shape on top: each moves by however much the base under it moved. Record the
  // change against a snapshot taken before.
  Tn.setBase = function (Z) {
    if (tiles.size) {
      const old = H.slice();
      for (const [k, t] of tiles) {
        keepTile(k, t);
        const [tx, ty] = keyTile(k);
        for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
          const x = (tx * TS + i) * FINE, y = (ty * TS + j) * FINE;
          t[j * TS + i] += sample(Z, x, y) - sample(old, x, y);
        }
        tileDirty.add(k);
        tilePicDirty.add(k);
      }
    }
    H.set(Z);
  };
  // The painted height at (x, y) as it was at a snapshot.
  function beforeAt(before, x, y) {
    const cap = captures.get(before);
    if (!cap || !cap.size) return sample(before, x, y);
    return fineAt((fi, fj) => {
      const k = tileKey(fi >> 7, fj >> 7);
      const t = cap.has(k) ? cap.get(k) : tiles.get(k);
      return t ? t[((fj & 127) << 7) | (fi & 127)] : sample(before, fi * FINE, fj * FINE);
    }, x, y);
  }
  Tn.record = record;

  // -- 16-bit greyscale PNG, so the map stays one file and every engine can read the heightmap.
  // CRC32, base64 and the (de)compression pipe are mappy.js's: one shared copy.
  const CRC = (bytes, start, end) => MB.mappy.crc32(bytes.subarray(start, end));
  const pipe = (bytes, stream) => MB.mappy.through(bytes, stream);
  const toBase64 = (bytes) => MB.mappy.toBase64(bytes);
  const fromBase64 = (str) => MB.mappy.fromBase64(str);
  // values: Uint16Array, row 0 = top of the image.
  Tn.encodePng16 = async function (values, w, hgt) {
    const raw = new Uint8Array(hgt * (1 + w * 2));
    for (let y = 0, o = 0; y < hgt; y++) {
      raw[o++] = 1; // Sub filter: smooth terrain becomes long runs of small numbers
      let pa = 0, pb = 0;
      for (let x = 0; x < w; x++) {
        const v = values[y * w + x], a = v >> 8, b = v & 255;
        raw[o++] = (a - pa) & 255;
        raw[o++] = (b - pb) & 255;
        pa = a;
        pb = b;
      }
    }
    const z = await pipe(raw, new CompressionStream('deflate'));
    const out = new Uint8Array(8 + 25 + 12 + z.length + 12);
    const dv = new DataView(out.buffer);
    out.set([137, 80, 78, 71, 13, 10, 26, 10]);
    let p = 8;
    const chunk = (type, data) => {
      dv.setUint32(p, data.length);
      for (let i = 0; i < 4; i++) out[p + 4 + i] = type.charCodeAt(i);
      out.set(data, p + 8);
      dv.setUint32(p + 8 + data.length, CRC(out, p + 4, p + 8 + data.length));
      p += 12 + data.length;
    };
    const ihdr = new Uint8Array(13), idv = new DataView(ihdr.buffer);
    idv.setUint32(0, w);
    idv.setUint32(4, hgt);
    ihdr[8] = 16; // bit depth; colour type 0 (grey), default compression, filter, no interlace
    chunk('IHDR', ihdr);
    chunk('IDAT', z);
    chunk('IEND', new Uint8Array(0));
    return out;
  };
  Tn.decodePng16 = async function (bytes) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let p = 8, w = 0, hgt = 0;
    const parts = [];
    while (p < bytes.length) {
      const len = dv.getUint32(p), type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
      if (type === 'IHDR') {
        w = dv.getUint32(p + 8);
        hgt = dv.getUint32(p + 12);
        if (bytes[p + 16] !== 16 || bytes[p + 17] !== 0 || bytes[p + 20] !== 0) throw new Error('Heightmap must be a 16-bit greyscale PNG without interlacing');
      } else if (type === 'IDAT') parts.push(bytes.subarray(p + 8, p + 8 + len));
      p += 12 + len;
    }
    const raw = await pipe(new Blob(parts), new DecompressionStream('deflate'));
    const stride = w * 2, out = new Uint16Array(w * hgt), line = new Uint8Array(stride), prev = new Uint8Array(stride);
    for (let y = 0, o = 0; y < hgt; y++) {
      const f = raw[o++];
      for (let x = 0; x < stride; x++) {
        const a = x >= 2 ? line[x - 2] : 0, b = prev[x], c = x >= 2 ? prev[x - 2] : 0;
        let pred = 0;
        if (f === 1) pred = a;
        else if (f === 2) pred = b;
        else if (f === 3) pred = (a + b) >> 1;
        else if (f === 4) {
          const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
          pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        }
        line[x] = (raw[o++] + pred) & 255;
      }
      for (let x = 0; x < w; x++) out[y * w + x] = (line[x * 2] << 8) | line[x * 2 + 1];
      prev.set(line);
    }
    return { values: out, w, h: hgt };
  };

  // Heights -> world.terrain.heightmapPng16 (north at the top), with the range needed to read it back.
  let encodeTimer = null, encoding = null, loading = false;
  function scheduleEncode() {
    clearTimeout(encodeTimer);
    encodeTimer = setTimeout(() => Tn.flush(), 500);
  }
  Tn.flush = async function () {
    clearTimeout(encodeTimer);
    encodeTimer = null;
    if (loading || !Tn.exists()) return; // mid-load, H is not this map's heights yet
    if (encoding) await encoding;
    const m = meta;
    encoding = (async () => {
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < H.length; i++) {
        if (H[i] < lo) lo = H[i];
        if (H[i] > hi) hi = H[i];
      }
      lo = Math.floor(lo * 10) / 10;
      hi = Math.max(lo + 1, Math.ceil(hi * 10) / 10);
      const vals = new Uint16Array(N * N), k = 65535 / (hi - lo);
      for (let j = 0; j < N; j++) {
        const src = (N - 1 - j) * N, dst = j * N;
        for (let i = 0; i < N; i++) vals[dst + i] = Math.round((H[src + i] - lo) * k);
      }
      const png = toBase64(await Tn.encodePng16(vals, N, N));
      if (meta !== m) return; // another map was opened meanwhile
      const det = await encodeTiles();
      if (meta !== m) return;
      m.heightmapPng16 = png;
      m.minHeight = lo;
      m.maxHeight = hi;
      if (det) m.detail = det;
      else delete m.detail;
      D.poke('terrain');
    })();
    try {
      await encoding;
    } finally {
      encoding = null;
    }
  };
  Tn.saved = () => !encodeTimer && !encoding;
  // The detail tiles for world.terrain.detail: {tiles: {"ix,iy": {png16, min, max}}}, each a
  // 128×128 16-bit PNG (north at the top) over its own height range. Only changed tiles are
  // encoded again. null when there are none.
  async function encodeTiles() {
    if (!tiles.size) {
      tileSaved.clear();
      tileDirty.clear();
      return null;
    }
    for (const k of [...tileSaved.keys()]) if (!tiles.has(k)) tileSaved.delete(k);
    const work = [...tiles.keys()].filter((k) => tileDirty.has(k) || !tileSaved.has(k));
    for (const k of work) tileDirty.delete(k);
    await Promise.all(work.map(async (k) => {
      const t = tiles.get(k).slice(); // as it is now: an edit during the await marks it dirty again
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < t.length; i++) {
        if (t[i] < lo) lo = t[i];
        if (t[i] > hi) hi = t[i];
      }
      lo = Math.floor(lo * 100) / 100;
      hi = Math.max(lo + 0.5, Math.ceil(hi * 100) / 100);
      const vals = new Uint16Array(TS * TS), q = 65535 / (hi - lo);
      for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) vals[j * TS + i] = Math.round((t[(TS - 1 - j) * TS + i] - lo) * q);
      tileSaved.set(k, { png16: toBase64(await Tn.encodePng16(vals, TS, TS)), min: lo, max: hi });
    }));
    const out = {};
    for (const k of [...tiles.keys()].sort((a, b) => a - b)) {
      const v = tileSaved.get(k);
      if (v) out[keyTile(k).join()] = v;
    }
    return { tiles: out };
  }
  // Read world.terrain.detail back into tiles, then give the base samples under them the tiles'
  // heights (each was rounded to its own range; the tile is the truth).
  async function decodeTiles(det) {
    const list = Object.entries((det && det.tiles) || {});
    const out = new Map(), saved = new Map();
    await Promise.all(list.map(async ([name, v]) => {
      const [ix, iy] = name.split(',').map(Number);
      if (!Number.isInteger(ix) || !Number.isInteger(iy) || !v || !v.png16) return;
      const img = await Tn.decodePng16(fromBase64(v.png16));
      if (img.w !== TS || img.h !== TS) throw new Error(`Detail tile ${name} is ${img.w}×${img.h}, expected ${TS}×${TS}`);
      const t = new Float32Array(TS * TS), q = (v.max - v.min) / 65535;
      for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) t[j * TS + i] = v.min + img.values[(TS - 1 - j) * TS + i] * q;
      const k = tileKey(ix, iy);
      out.set(k, t);
      saved.set(k, v);
    }));
    return { out, saved };
  }
  function baseFromTiles() {
    const e = fineExt(), k = meta.sampleMeters / FINE;
    for (const [key, t] of tiles) {
      const [tx, ty] = keyTile(key);
      const bi0 = Math.max(0, Math.ceil((tx * TS - e[0]) / k)), bi1 = Math.min(N - 1, Math.floor((tx * TS + TS - 1 - e[0]) / k));
      const bj0 = Math.max(0, Math.ceil((ty * TS - e[1]) / k)), bj1 = Math.min(N - 1, Math.floor((ty * TS + TS - 1 - e[1]) / k));
      for (let j = bj0; j <= bj1; j++) for (let i = bi0; i <= bi1; i++) H[j * N + i] = t[(e[1] + j * k - ty * TS) * TS + e[0] + i * k - tx * TS];
    }
  }

  async function load() {
    // a save still pending from the previous map must not fire into this one
    clearTimeout(encodeTimer);
    encodeTimer = null;
    loading = false;
    meta = D.world && D.world.terrain;
    H = null;
    tiles = new Map();
    gtiles = new Map();
    captures.clear();
    tileDirty.clear();
    tileSaved.clear();
    grade.G = null;
    grade.pads.clear();
    dems.clear();
    blueCache.clear();
    if (!meta) return changedAll();
    const m = meta;
    H = new Float32Array(N * N).fill(BASE);
    if (m.heightmapPng16) {
      // the range the PNG was written with, read before the await so nothing can change it meanwhile
      const lo = m.minHeight, hi = m.maxHeight, png = m.heightmapPng16;
      loading = true;
      try {
        const img = await Tn.decodePng16(fromBase64(png));
        if (meta !== m) return;
        if (img.w !== N || img.h !== N) throw new Error(`Heightmap is ${img.w}×${img.h}, expected ${N}×${N}`);
        const k = (hi - lo) / 65535;
        for (let j = 0; j < N; j++) {
          const src = (N - 1 - j) * N, dst = j * N;
          for (let i = 0; i < N; i++) H[dst + i] = lo + img.values[src + i] * k;
        }
        if (m.detail && detail()) {
          const { out, saved } = await decodeTiles(m.detail);
          if (meta !== m) return;
          tiles = out;
          tileDirty.clear();
          tileSaved.clear();
          for (const [k, v] of saved) tileSaved.set(k, v);
          baseFromTiles();
        }
      } catch (e) {
        console.error('Could not read the terrain heightmap', e);
        MB.ui && MB.ui.toast('Could not read the terrain in this file: ' + e.message, 'warn');
      } finally {
        if (meta === m) loading = false; // otherwise a newer load owns the flag
      }
    }
    changedAll();
  }
  function changedAll() {
    Tn.version++;
    paintDirty(null);
    tilePics.clear();
    gradeDirty(null);
    MB.bus.emit('terrain', null);
    V.request();
  }
  D.on('load', load);
  Tn.ready = () => !D.world.terrain || Tn.exists();

  // Create the terrain the first time a terrain tool is used.
  Tn.ensure = function () {
    if (Tn.exists()) return;
    const m = { sampleMeters: 2, size: N, originX: -1024, originY: -1024, seaLevel: 0, heightmapPng16: null, minHeight: BASE, maxHeight: BASE + 1 };
    const arr = new Float32Array(N * N).fill(BASE);
    D.transact('Add terrain', () => {
      D.custom('terrain', () => {
        D.world.terrain = m;
        meta = m;
        H = arr;
        tiles = new Map();
        changedAll();
        scheduleEncode();
      }, () => {
        D.world.terrain = null;
        meta = null;
        H = null;
        tiles = new Map();
        changedAll();
      });
    });
  };

  // Change how much ground the terrain covers (always N×N samples, so bigger maps are coarser).
  Tn.resize = function (sizeMeters) {
    Tn.ensure();
    const old = { H, sampleMeters: meta.sampleMeters, originX: meta.originX, originY: meta.originY };
    const next = { sampleMeters: sizeMeters / (N - 1), originX: -sizeMeters / 2, originY: -sizeMeters / 2 };
    if (next.sampleMeters === old.sampleMeters) return;
    const arr = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) arr[j * N + i] = Tn.heightAt(next.originX + i * next.sampleMeters, next.originY + j * next.sampleMeters);
    const oldTiles = tiles, oldExt = Tn.extent();
    const newTiles = resizedTiles(arr, next, oldExt);
    const set = (a, o, t) => {
      H = a;
      tiles = t;
      for (const k of t.keys()) tileDirty.add(k);
      Object.assign(meta, { sampleMeters: o.sampleMeters, originX: o.originX, originY: o.originY });
      changedAll();
      scheduleEncode();
    };
    D.transact('Resize terrain', () => D.custom('terrain', () => set(arr, next, newTiles), () => set(old.H, old, oldTiles)));
  };
  // The detail tiles for the terrain resized to `next` (whose new base is `arr`), worked out while
  // the old terrain is still in place. Tiles already kept carry over; when the base gets coarser,
  // ground the new base would blur (all of an old 2 m map that is not flat) becomes tiles too.
  function resizedTiles(arr, next, oldExt) {
    const out = new Map();
    const c = next.sampleMeters, x0 = next.originX, y0 = next.originY, x1 = x0 + (N - 1) * c, y1 = y0 + (N - 1) * c;
    if (!(c > FINE && Number.isInteger(c / FINE) && Number.isInteger(x0 / FINE) && Number.isInteger(y0 / FINE))) return out;
    const inside = (ix, iy) => ix * Tn.TILE < x1 && (ix + 1) * Tn.TILE > x0 && iy * Tn.TILE < y1 && (iy + 1) * Tn.TILE > y0;
    for (const [k, t] of tiles) if (inside(...keyTile(k))) out.set(k, t.slice());
    if (c <= meta.sampleMeters) return out; // the new base is as fine as the old: nothing is lost
    // the new base's bilinear height
    const newAt = (x, y) => {
      const fx = U.clamp((x - x0) / c, 0, N - 1), fy = U.clamp((y - y0) / c, 0, N - 1);
      const i = Math.min(N - 2, Math.floor(fx)), j = Math.min(N - 2, Math.floor(fy)), tx = fx - i, ty = fy - j, o = j * N + i;
      return (arr[o] * (1 - tx) + arr[o + 1] * tx) * (1 - ty) + (arr[o + N] * (1 - tx) + arr[o + N + 1] * tx) * ty;
    };
    const TW = Tn.TILE;
    for (let iy = Math.floor(Math.max(y0, oldExt[1]) / TW); iy * TW < Math.min(y1, oldExt[3]); iy++) {
      for (let ix = Math.floor(Math.max(x0, oldExt[0]) / TW); ix * TW < Math.min(x1, oldExt[2]); ix++) {
        const k = tileKey(ix, iy);
        if (out.has(k)) continue;
        const t = new Float32Array(TS * TS);
        let differs = false;
        for (let j = 0; j < TS; j++) {
          for (let i = 0; i < TS; i++) {
            const x = (ix * TS + i) * FINE, y = (iy * TS + j) * FINE, z = Tn.heightAt(x, y);
            t[j * TS + i] = z;
            if (!differs && Math.abs(z - newAt(x, y)) > 0.01) differs = true;
          }
        }
        if (differs) out.set(k, t);
      }
    }
    return out;
  }

  // ---- 2D picture of the terrain -------------------------------------------------------------

  const pic = document.createElement('canvas');
  pic.width = pic.height = N - 1;
  const pctx = pic.getContext('2d');
  let picDirty = [0, 0, N - 1, N - 1], picImage = null;
  function paintDirty(r) {
    if (!r) picDirty = [0, 0, N - 1, N - 1];
    else picDirty = picDirty ? [Math.min(picDirty[0], r[0]), Math.min(picDirty[1], r[1]), Math.max(picDirty[2], r[2]), Math.max(picDirty[3], r[3])] : r.slice();
  }
  const LAND = [[0, 196, 184, 140], [1.5, 96, 128, 78], [25, 122, 138, 84], [70, 150, 138, 98], [140, 136, 122, 104], [260, 168, 164, 160], [420, 236, 238, 240]];
  // Colour for a height (meters above sea level) -> [r,g,b]; used by the 2D map and the 3D ground.
  Tn.color = function (above, out) {
    if (above < 0) {
      const t = Math.min(1, -above / 14);
      out[0] = 78 - 46 * t;
      out[1] = 132 - 62 * t;
      out[2] = 168 - 56 * t;
      return out;
    }
    let k = 1;
    while (k < LAND.length - 1 && LAND[k][0] < above) k++;
    const a = LAND[k - 1], b = LAND[k], t = U.clamp((above - a[0]) / (b[0] - a[0]), 0, 1);
    out[0] = a[1] + (b[1] - a[1]) * t;
    out[1] = a[2] + (b[2] - a[2]) * t;
    out[2] = a[3] + (b[3] - a[3]) * t;
    return out;
  };
  function repaint() {
    if (!picDirty || !Tn.exists()) return;
    const r = picDirty;
    picDirty = null;
    const i0 = Math.max(0, r[0] - 1), j0 = Math.max(0, r[1] - 1), i1 = Math.min(N - 2, r[2] + 1), j1 = Math.min(N - 2, r[3] + 1);
    const w = i1 - i0 + 1, hh = j1 - j0 + 1;
    if (w <= 0 || hh <= 0) return;
    const img = pctx.createImageData(w, hh), d = img.data, sea = meta.seaLevel, c = meta.sampleMeters, col = [0, 0, 0];
    for (let j = j0; j <= j1; j++) {
      const py = j1 - j; // image rows run north to south
      for (let i = i0; i <= i1; i++) {
        const o = j * N + i, z = H[o];
        Tn.color(z - sea, col);
        // light from the north-west
        const dzx = (H[o + 1] - z) / c, dzy = (H[o + N] - z) / c;
        const shade = z < sea ? 1 + U.clamp((-dzx + dzy) * 0.25, -0.12, 0.12) : 1 + U.clamp((-dzx + dzy) * 1.4, -0.42, 0.34);
        const q = (py * w + (i - i0)) * 4;
        d[q] = col[0] * shade;
        d[q + 1] = col[1] * shade;
        d[q + 2] = col[2] * shade;
        d[q + 3] = 255;
      }
    }
    pctx.putImageData(img, i0, N - 2 - j1);
    picImage = null;
  }
  // A detail tile's own picture, a pixel per 2 m sample, coloured and lit as the base picture.
  function tilePic(k) {
    let cv = tilePics.get(k);
    if (cv && !tilePicDirty.has(k)) return cv;
    tilePicDirty.delete(k);
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = cv.height = TS;
      tilePics.set(k, cv);
    }
    const [tx, ty] = keyTile(k), cx = cv.getContext('2d'), img = cx.createImageData(TS, TS), d = img.data, sea = meta.seaLevel, col = [0, 0, 0];
    const t = tiles.get(k), at = (i, j) => (i < TS && j < TS ? t[j * TS + i] : hget(tx * TS + i, ty * TS + j));
    for (let j = 0; j < TS; j++) {
      for (let i = 0; i < TS; i++) {
        const z = t[j * TS + i];
        Tn.color(z - sea, col);
        const dzx = (at(i + 1, j) - z) / FINE, dzy = (at(i, j + 1) - z) / FINE;
        const shade = z < sea ? 1 + U.clamp((-dzx + dzy) * 0.25, -0.12, 0.12) : 1 + U.clamp((-dzx + dzy) * 1.4, -0.42, 0.34);
        const q = ((TS - 1 - j) * TS + i) * 4;
        d[q] = col[0] * shade;
        d[q + 1] = col[1] * shade;
        d[q + 2] = col[2] * shade;
        d[q + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
    return cv;
  }
  V.addLayer({
    id: 'terrain', name: 'Terrain', order: 5,
    draw(ctx) {
      if (!Tn.exists()) return;
      repaint();
      const e = Tn.extent();
      const [sx0, sy0] = V.w2s(e[0], e[3]), [sx1, sy1] = V.w2s(e[2], e[1]);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'low';
      ctx.drawImage(pic, sx0, sy0, sx1 - sx0, sy1 - sy0);
      if (tiles.size) {
        // detail tiles over the base, those on screen
        for (const k of tilePics.keys()) if (!tiles.has(k)) tilePics.delete(k);
        const b = V.bounds(), TW = TS * FINE;
        for (const k of tiles.keys()) {
          const [tx, ty] = keyTile(k), x0 = tx * TW, y0 = ty * TW;
          if (x0 > b[2] || y0 > b[3] || x0 + TW < b[0] || y0 + TW < b[1]) continue;
          const [ax, ay] = V.w2s(x0, y0 + TW), [bx, by] = V.w2s(x0 + TW, y0);
          ctx.drawImage(tilePic(k), ax, ay, bx - ax, by - ay);
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
      ctx.setLineDash([]);
    },
  });

  // ---- brushes -------------------------------------------------------------------------------

  // Apply fn(A, o, weight, i, j) to every sample of window w within `radius` of (x, y); weight
  // eases from 1 at the center to 0 at the rim.
  function stampOn(w, x, y, radius, fn) {
    const { A, s, c, ox, oy, r } = w;
    for (let j = r[1]; j <= r[3]; j++) {
      const wy = oy + j * c - y;
      for (let i = r[0]; i <= r[2]; i++) {
        const wx = ox + i * c - x, d = Math.hypot(wx, wy) / radius;
        if (d < 1) fn(A, j * s + i, 0.5 + 0.5 * Math.cos(Math.PI * d), i, j);
      }
    }
  }
  let smoothScratch = null; // the smooth brush's copy of the heights it reads
  const union = (a, b) => (!a ? b && b.slice() : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);

  // One brush step. amount is meters (raise/lower) or a 0..1 blend (smooth/level). Returns the
  // base index range it touched.
  Tn.brush = function (mode, x, y, radius, amount, target) {
    const box = [x - radius, y - radius, x + radius, y + radius];
    const w = win(box, 0, mode === 'smooth' ? 1 : 0);
    if (!w) return null;
    if (mode === 'raise' || mode === 'lower') {
      const s = mode === 'raise' ? amount : -amount;
      stampOn(w, x, y, radius, (A, o, wt) => (A[o] += s * wt));
    } else if (mode === 'level') {
      stampOn(w, x, y, radius, (A, o, wt) => (A[o] += (target - A[o]) * Math.min(1, amount * wt * 1.6)));
    } else if (mode === 'set') {
      // flat across the middle of the brush, easing out to the ground around it
      stampOn(w, x, y, radius, (A, o, wt) => (A[o] += (target - A[o]) * Math.min(1, amount * 4) * smooth(Math.min(1, wt / 0.345))));
    } else if (mode === 'smooth') {
      // the heights before this step, over the brushed rectangle plus the one-sample ring its
      // neighbour averages read, copied into a reused scratch buffer
      const br = w.r, W = w.W, Hn = w.Hn, sA = w.s;
      const i0 = Math.max(0, br[0] - 1), j0 = Math.max(0, br[1] - 1), i1 = Math.min(W - 1, br[2] + 1), j1 = Math.min(Hn - 1, br[3] + 1);
      const sw = i1 - i0 + 1, sh = j1 - j0 + 1;
      if (!smoothScratch || smoothScratch.length < sw * sh) smoothScratch = new Float32Array(sw * sh);
      const src = smoothScratch;
      for (let j = 0; j < sh; j++) src.set(w.A.subarray((j0 + j) * sA + i0, (j0 + j) * sA + i0 + sw), j * sw);
      stampOn(w, x, y, radius, (A, o, wt, i, j) => {
        if (i < 1 || j < 1 || i > W - 2 || j > Hn - 2) return;
        const q = (j - j0) * sw + (i - i0);
        const avg = (src[q - 1] + src[q + 1] + src[q - sw] + src[q + sw] + src[q - sw - 1] + src[q - sw + 1] + src[q + sw - 1] + src[q + sw + 1]) / 8;
        A[o] += (avg - A[o]) * Math.min(1, amount * wt * 2);
      });
    } else return null;
    put(w);
    const r = w.toBase(w.r);
    if (r) changed(r);
    return r;
  };
  // A straight ramp from (ax, ay) to (bx, by), `radius` wide, between the heights at each end.
  Tn.ramp = function (ax, ay, bx, by, radius, za, zb) {
    const w = win([Math.min(ax, bx) - radius, Math.min(ay, by) - radius, Math.max(ax, bx) + radius, Math.max(ay, by) + radius]);
    if (!w) return null;
    const { A, s, c, ox, oy, r } = w, dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    for (let j = r[1]; j <= r[3]; j++) {
      for (let i = r[0]; i <= r[2]; i++) {
        const wx = ox + i * c, wy = oy + j * c;
        const t = U.clamp(((wx - ax) * dx + (wy - ay) * dy) / len2, 0, 1);
        const d = Math.hypot(wx - (ax + dx * t), wy - (ay + dy * t)) / radius;
        if (d >= 1) continue;
        const wt = d < 0.6 ? 1 : smooth((1 - d) / 0.4), o = j * s + i;
        A[o] += (za + (zb - za) * t - A[o]) * wt;
      }
    }
    put(w);
    const br = w.toBase(r);
    changed(br);
    return br;
  };

  T.defOpts({ terrainMode: 'raise', terrainRadius: 30, terrainStrength: 0.5, terrainHeight: 10, terrainContours: true });
  const MAX_RADIUS = 100; // 200 m across: shrunk real hills want small brushes
  // Raise and lower work at a steady speed whatever the brush size: metres a second at the middle
  // of the brush, from a crawl at the bottom of the slider to 20 m/s at the top.
  const rateOf = (k) => 0.25 * Math.pow(80, k);
  const fmtRate = (r) => (r < 1 ? r.toFixed(2) : r < 10 ? r.toFixed(1) : Math.round(r)) + ' m/s';
  const ICONS = {
    raise: '<path d="M2 20h20M5 20c3 0 4-8 7-8s4 8 7 8M12 9V2M9 5l3-3 3 3"/>',
    lower: '<path d="M2 13h4c3 0 3 8 6 8s3-8 6-8h4M12 2v9M9 8l3 3 3-3"/>',
    smooth: '<path d="M2 17c5 0 5-7 10-7s5 7 10 7"/><path stroke-dasharray="2 3" d="M3 9l4-4 3 4 4-6 3 5 4-3"/>',
    level: '<path d="M2 14h20M6 14V9M18 14V9M3 9h6M15 9h6"/>',
    set: '<path d="M2 20h20M7 20V8h10v12M12 8V3M9 3h6"/>',
    slope: '<path d="M2 20h20V6z"/>',
  };
  const MODES = [
    ['raise', 'Raise', 'Hold to pile up ground'],
    ['lower', 'Lower', 'Hold to dig down'],
    ['smooth', 'Smooth', 'Soften bumps and cliffs'],
    ['level', 'Level', 'Flatten to the height where the stroke starts'],
    ['set', 'Set height', 'Paint the ground to an exact height: flat in the middle of the brush, sloping away at its edge. Alt-click picks up the height under the pointer'],
    ['slope', 'Slope', 'Drag from one height to another to make an even ramp'],
  ];
  const terrainTool = {
    id: 'terrain', name: 'Terrain', short: 'Terrain', key: 'u', cursor: 'crosshair', group: 'land',
    icon: '<path d="M2 19l6-10 4 6 3-4 7 8z"/><path d="M8 9l1.5 2.5"/>',
    get hint() {
      if (T.opts.terrainMode === 'set') return 'Hold and drag to bring the ground to ' + T.opts.terrainHeight + ' m · Alt-click picks up a height · [ ] brush size';
      return T.opts.terrainMode === 'slope' ? 'Drag from the top of the ramp to the bottom · [ ] brush size' : 'Hold and drag to ' + T.opts.terrainMode + ' · [ ] brush size · Shift does the opposite (raise ↔ lower)';
    },
    cur: null, stroke: null, raf: 0,
    activate() {
      Tn.ensure();
      if (T.opts.terrainRadius > MAX_RADIUS) T.opts.terrainRadius = MAX_RADIUS;
    },
    onDown(ev) {
      if (!V.editable('terrain')) return MB.ui.toast('The Terrain layer is hidden or locked.');
      Tn.ensure();
      let mode = T.opts.terrainMode;
      if (ev.shift && mode === 'raise') mode = 'lower';
      else if (ev.shift && mode === 'lower') mode = 'raise';
      if (mode === 'set' && ev.alt) {
        T.opts.terrainHeight = Math.round((Tn.heightAt(ev.x, ev.y) - meta.seaLevel) * 10) / 10;
        T.saveOpts();
        return;
      }
      this.stroke = { mode, before: Tn.snapshot(), box: null, x: ev.x, y: ev.y, sx: ev.x, sy: ev.y, target: mode === 'set' ? meta.seaLevel + (+T.opts.terrainHeight || 0) : Tn.heightAt(ev.x, ev.y), last: performance.now() };
      if (mode !== 'slope') this.tick();
    },
    tick() {
      const s = this.stroke;
      if (!s) return;
      const now = performance.now(), dt = Math.min(0.1, (now - s.last) / 1000);
      s.last = now;
      const k = T.opts.terrainStrength, radius = T.opts.terrainRadius;
      const amount = s.mode === 'raise' || s.mode === 'lower' ? dt * rateOf(k) : Math.min(1, dt * k * 8);
      s.box = union(s.box, Tn.brush(s.mode, s.x, s.y, radius, amount, s.target));
      this.raf = requestAnimationFrame(() => this.tick());
    },
    onMove(ev) {
      this.cur = [ev.x, ev.y];
      if (this.stroke) {
        this.stroke.x = ev.x;
        this.stroke.y = ev.y;
      }
      MB.bus.emit('inspector-live');
    },
    finish(commit) {
      const s = this.stroke;
      this.stroke = null;
      cancelAnimationFrame(this.raf);
      if (!s) return;
      if (commit && s.mode === 'slope' && Math.hypot(s.x - s.sx, s.y - s.sy) > 1) s.box = Tn.ramp(s.sx, s.sy, s.x, s.y, T.opts.terrainRadius, s.target, Tn.heightAt(s.x, s.y));
      if (!s.box) return void Tn.release(s.before);
      if (commit) record(s.before, s.box, { raise: 'Raise terrain', lower: 'Lower terrain', smooth: 'Smooth terrain', level: 'Level terrain', slope: 'Slope terrain', set: 'Set terrain height' }[s.mode]);
      else {
        restore(s.before);
        changed(s.box);
      }
    },
    onUp() {
      this.finish(true);
    },
    onCancel() {
      this.finish(false);
    },
    deactivate() {
      this.finish(true);
    },
    onKey(e) {
      if (e.key === '[' || e.key === ']') {
        T.opts.terrainRadius = U.clamp(Math.round(T.opts.terrainRadius * (e.key === "]" ? 1.25 : 0.8)), 2, MAX_RADIUS);
        T.saveOpts();
        return true;
      }
    },
    subbar() {
      const ui = MB.ui;
      return [
        ui.group(MODES.map(([id, name, tip]) => ui.optChip([ui.glyph(ICONS[id]), name], 'terrainMode', id, tip))),
        ui.optSlider("Size", "terrainRadius", 2, MAX_RADIUS, 1, (v) => v * 2 + ' m'),
        T.opts.terrainMode === 'set' ? h('label', { class: 'group', title: 'Metres above sea level' }, 'Height (m)', ui.num(T.opts.terrainHeight, { step: 0.5, min: -200, max: 2000, style: { width: '70px' } }, (v) => { if (v != null && !isNaN(v)) { T.opts.terrainHeight = v; T.saveOpts(); } })) : null,
        ui.chip(T.opts.terrainMore ? 'Less' : 'More…', T.opts.terrainMore, 'How fast the brush works, and height lines on the map', () => ((T.opts.terrainMore = !T.opts.terrainMore), T.saveOpts())),
        !T.opts.terrainMore || T.opts.terrainMode === 'slope' ? null : T.opts.terrainMode === 'raise' || T.opts.terrainMode === 'lower' ? ui.optSlider('Speed', 'terrainStrength', 0.05, 1, 0.05, (v) => fmtRate(rateOf(v))) : ui.optSlider('Strength', 'terrainStrength', 0.05, 1, 0.05, (v) => Math.round(v * 100) + '%'),
        !T.opts.terrainMore ? null : ui.chip('Height lines', T.opts.terrainContours, 'Draw height lines over the map while this tool is open', () => ((T.opts.terrainContours = !T.opts.terrainContours), T.saveOpts())),
      ];
    },
    inspector() {
      return Tn.panel();
    },
    draw(ctx) {
      if (T.opts.terrainContours) drawContours(ctx);
      if (!this.cur || !V.mouse.inside) return;
      const s = this.stroke, [sx, sy] = V.w2s(this.cur[0], this.cur[1]);
      ctx.beginPath();
      ctx.arc(sx, sy, T.opts.terrainRadius * V.cam.zoom, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // inner ring: where the brush works at half strength (or the flat middle of Set height)
      ctx.beginPath();
      ctx.arc(sx, sy, T.opts.terrainRadius * (T.opts.terrainMode === 'set' || T.opts.terrainMode === 'slope' ? 0.6 : 0.5) * V.cam.zoom, 0, Math.PI * 2);
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      if (s && s.mode === 'slope') {
        const [ax, ay] = V.w2s(s.sx, s.sy);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(sx, sy);
        ctx.strokeStyle = V.COLORS.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        V.label(ctx, `${s.target.toFixed(1)} m → ${Tn.heightAt(this.cur[0], this.cur[1]).toFixed(1)} m`, (ax + sx) / 2, (ay + sy) / 2 - 14);
      } else if (Tn.exists()) {
        const z = Tn.heightAt(this.cur[0], this.cur[1]);
        let text = (z - meta.seaLevel).toFixed(1) + ' m';
        if (s) {
          const dz = z - beforeAt(s.before, this.cur[0], this.cur[1]);
          if (Math.abs(dz) >= 0.05) text += '  (' + (dz > 0 ? '+' : '−') + Math.abs(dz).toFixed(1) + ' m)';
        }
        V.label(ctx, text, sx, Math.max(60, sy - T.opts.terrainRadius * V.cam.zoom - 14));
      }
    },
  };
  // Height lines over the part of the map on screen: every so many metres above the sea (the
  // gap follows the zoom), each fifth one heavier and numbered, the shoreline in white.
  // The lines are worked out again only when the heights, the sea or the view change.
  let contourCache = null; // {key, minor, major, shore, labels}
  function drawContours(ctx) {
    if (!Tn.exists()) return;
    const key = [Tn.version, meta.seaLevel, meta.sampleMeters, meta.originX, meta.originY, V.cam.x, V.cam.y, V.cam.zoom, V.w, V.h].join();
    if (!contourCache || contourCache.key !== key) contourCache = Object.assign(contourPaths(), { key });
    strokeContours(ctx, contourCache);
  }
  function contourPaths() {
    if (tiles.size && V.cam.zoom * meta.sampleMeters > 4) return contourPathsFine();
    const z = V.cam.zoom, b = V.bounds(), c = meta.sampleMeters, sea = meta.seaLevel;
    const iv = z >= 5 ? 0.5 : z >= 2.2 ? 1 : z >= 0.9 ? 2 : z >= 0.4 ? 5 : z >= 0.15 ? 10 : 20;
    const st = Math.max(1, Math.ceil(4 / (z * c)));
    const i0 = Math.max(0, Math.floor((b[0] - meta.originX) / c / st) * st), i1 = Math.min(N - 1, Math.ceil((b[2] - meta.originX) / c));
    const j0 = Math.max(0, Math.floor((b[1] - meta.originY) / c / st) * st), j1 = Math.min(N - 1, Math.ceil((b[3] - meta.originY) / c));
    const ax = V.w / 2 - V.cam.x * z, ay = V.h / 2 + V.cam.y * z;
    const minor = new Path2D(), major = new Path2D(), shore = new Path2D(), labels = [];
    const px = [0, 0, 0, 0], py = [0, 0, 0, 0];
    for (let j = j0; j + st <= j1; j += st) {
      const y0 = meta.originY + j * c, y1 = y0 + st * c;
      for (let i = i0; i + st <= i1; i += st) {
        const za = H[j * N + i] - sea, zb = H[j * N + i + st] - sea, zc = H[(j + st) * N + i + st] - sea, zd = H[(j + st) * N + i] - sea;
        const lo = Math.min(za, zb, zc, zd), hi = Math.max(za, zb, zc, zd);
        let L = Math.ceil(lo / iv) * iv;
        if (L >= hi) continue;
        const x0 = meta.originX + i * c, x1 = x0 + st * c;
        for (let n = 0; L < hi && n < 10; L += iv, n++) {
          let k = 0;
          if (za < L !== zb < L) (px[k] = x0 + ((L - za) / (zb - za)) * (x1 - x0)), (py[k++] = y0);
          if (zb < L !== zc < L) (px[k] = x1), (py[k++] = y0 + ((L - zb) / (zc - zb)) * (y1 - y0));
          if (zd < L !== zc < L) (px[k] = x0 + ((L - zd) / (zc - zd)) * (x1 - x0)), (py[k++] = y1);
          if (za < L !== zd < L) (px[k] = x0), (py[k++] = y0 + ((L - za) / (zd - za)) * (y1 - y0));
          if (k < 2) continue;
          const idx = Math.round(L / iv), big = idx % 5 === 0, path = idx === 0 ? shore : big ? major : minor;
          for (let q = 0; q + 1 < k; q += 2) {
            path.moveTo(ax + px[q] * z, ay - py[q] * z);
            path.lineTo(ax + px[q + 1] * z, ay - py[q + 1] * z);
          }
          if (big && idx !== 0) {
            const lx = ax + px[0] * z, ly = ay - py[0] * z;
            if (!labels.some((l) => Math.abs(l[0] - lx) < 150 && Math.abs(l[1] - ly) < 70 && (l[2] === L || Math.abs(l[0] - lx) + Math.abs(l[1] - ly) < 60))) labels.push([lx, ly, L]);
          }
        }
      }
    }
    return { minor, major, shore, labels };
  }
  // Contours of a detail map zoomed in past its base: traced on the 2 m lattice (every so many
  // samples, about 4 px apart on screen), the same way as contourPaths.
  function contourPathsFine() {
    const z = V.cam.zoom, b = V.bounds(), sea = meta.seaLevel, e = fineExt();
    const iv = z >= 5 ? 0.5 : z >= 2.2 ? 1 : z >= 0.9 ? 2 : z >= 0.4 ? 5 : z >= 0.15 ? 10 : 20;
    const st = Math.max(1, Math.ceil(4 / (z * FINE))), cs = st * FINE;
    const i0 = Math.max(e[0], Math.floor(b[0] / cs) * st), i1 = Math.min(e[2], Math.ceil(b[2] / FINE));
    const j0 = Math.max(e[1], Math.floor(b[1] / cs) * st), j1 = Math.min(e[3], Math.ceil(b[3] / FINE));
    const ax = V.w / 2 - V.cam.x * z, ay = V.h / 2 + V.cam.y * z;
    const minor = new Path2D(), major = new Path2D(), shore = new Path2D(), labels = [];
    const nI = Math.floor((i1 - i0) / st) + 1, nJ = Math.floor((j1 - j0) / st) + 1;
    if (nI < 2 || nJ < 2) return { minor, major, shore, labels };
    const Z = new Float32Array(nI * nJ);
    for (let J = 0; J < nJ; J++) for (let I = 0; I < nI; I++) Z[J * nI + I] = hget(i0 + I * st, j0 + J * st) - sea;
    const px = [0, 0, 0, 0], py = [0, 0, 0, 0];
    for (let J = 0; J + 1 < nJ; J++) {
      const y0 = (j0 + J * st) * FINE, y1 = y0 + cs;
      for (let I = 0; I + 1 < nI; I++) {
        const za = Z[J * nI + I], zb = Z[J * nI + I + 1], zc = Z[(J + 1) * nI + I + 1], zd = Z[(J + 1) * nI + I];
        const lo = Math.min(za, zb, zc, zd), hi = Math.max(za, zb, zc, zd);
        let L = Math.ceil(lo / iv) * iv;
        if (L >= hi) continue;
        const x0 = (i0 + I * st) * FINE, x1 = x0 + cs;
        for (let n = 0; L < hi && n < 10; L += iv, n++) {
          let k = 0;
          if (za < L !== zb < L) (px[k] = x0 + ((L - za) / (zb - za)) * (x1 - x0)), (py[k++] = y0);
          if (zb < L !== zc < L) (px[k] = x1), (py[k++] = y0 + ((L - zb) / (zc - zb)) * (y1 - y0));
          if (zd < L !== zc < L) (px[k] = x0 + ((L - zd) / (zc - zd)) * (x1 - x0)), (py[k++] = y1);
          if (za < L !== zd < L) (px[k] = x0), (py[k++] = y0 + ((L - za) / (zd - za)) * (y1 - y0));
          if (k < 2) continue;
          const idx = Math.round(L / iv), big = idx % 5 === 0, path = idx === 0 ? shore : big ? major : minor;
          for (let q = 0; q + 1 < k; q += 2) {
            path.moveTo(ax + px[q] * z, ay - py[q] * z);
            path.lineTo(ax + px[q + 1] * z, ay - py[q + 1] * z);
          }
          if (big && idx !== 0) {
            const lx = ax + px[0] * z, ly = ay - py[0] * z;
            if (!labels.some((l) => Math.abs(l[0] - lx) < 150 && Math.abs(l[1] - ly) < 70 && (l[2] === L || Math.abs(l[0] - lx) + Math.abs(l[1] - ly) < 60))) labels.push([lx, ly, L]);
          }
        }
      }
    }
    return { minor, major, shore, labels };
  }
  function strokeContours(ctx, { minor, major, shore, labels }) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(20,24,16,0.34)';
    ctx.stroke(minor);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(20,24,16,0.62)';
    ctx.stroke(major);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.stroke(shore);
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of labels) {
      const text = (Number.isInteger(l[2]) ? l[2] : l[2].toFixed(1)) + ' m';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(240,240,225,0.85)';
      ctx.strokeText(text, l[0], l[1]);
      ctx.fillStyle = '#1c2016';
      ctx.fillText(text, l[0], l[1]);
    }
  }
  T.register(terrainTool);

  // The Terrain panel (shared by the terrain and water tools).
  Tn.panel = function () {
    const ui = MB.ui;
    if (!Tn.exists()) return [ui.title('Terrain'), ui.note('The map is flat. Pick a brush and paint to add terrain.')];
    const size = Math.round((N - 1) * meta.sampleMeters);
    const m = V.mouse;
    return [
      ui.title('Terrain'),
      ui.field('Covers', ui.select(String(size), [...new Set([...Tn.SIZES, size])].sort((a, b) => a - b).map((s) => [String(s), `${U.fmtLen(s)} × ${U.fmtLen(s)}`]), (v) => Tn.resize(+v))),
      ui.readout('Detail', `one height every ${U.r2(meta.sampleMeters)} m`),
      ui.field('Sea level (m)', ui.num(meta.seaLevel, { step: 0.5, min: -500, max: 4000 }, (v) => v != null && Tn.setSeaLevel(v))),
      meta.realSeaLevel ? ui.readout('Stands for', `${(+meta.realSeaLevel).toFixed(1)} m above the real sea`) : null,
      m.inside ? ui.readout('Under the pointer', `${(Tn.heightAt(m.x, m.y) - meta.seaLevel).toFixed(1)} m ${Tn.heightAt(m.x, m.y) < meta.seaLevel ? 'deep' : 'above the sea'}`) : null,
      ui.actions([h('button', { class: 'btn', onclick: () => Tn.openImport() }, 'Import real elevation…')]),
      ui.note('Ground below sea level is water, so the coastline is wherever the land crosses it. Raising or lowering the sea moves every coastline on the map, imported ones included. Roads cut and fill their own path and buildings get a level pad; you see that in 3D.'),
    ];
  };
  Tn.setSeaLevel = function (v) {
    Tn.ensure();
    D.transact('Set sea level', () => D.update('terrain', null, { seaLevel: v }));
  };
  D.on('op', (op) => {
    if (op.path === 'terrain' && op.t === 'upd' && meta) changedAll();
  });

  // ---- water bodies --------------------------------------------------------------------------

  const WATER = [
    { id: 'harbor', name: 'Harbor / sea', color: '#3f7fa6', sea: true },
    { id: 'river', name: 'River', color: '#4b8fb5' },
    { id: 'pond', name: 'Pond / lake', color: '#5a9ac0' },
  ];
  Tn.WATER = WATER;
  T.defOpts({ waterDepth: 4 });
  // Water surface height of a painted water body.
  Tn.waterLevel = (w) => ((WATER.find((k) => k.id === w.kind) || {}).sea || w.level == null ? Tn.seaLevel() : w.level);
  // Dig the bed of a painted water body into the terrain: banks slope down to its depth.
  function carve(w) {
    const box = G.bbox(w.polygon), wn = win(box, 1);
    if (!wn) return null;
    const r = wn.r;
    const kind = WATER.find((k) => k.id === w.kind) || WATER[0];
    let level = meta.seaLevel;
    if (!kind.sea) {
      if (w.level == null) {
        // a pond or river sits just below its lowest bank
        let lo = Infinity;
        for (const p of w.polygon) lo = Math.min(lo, Tn.heightAt(p[0], p[1]));
        level = Math.max(meta.seaLevel, lo - 0.4);
        D.update('water', w.id, { level: U.r2(level) });
      } else level = w.level;
    }
    const depth = Math.max(0.5, w.approxDepth || 3), bank = Math.max(wn.c * 2, depth * 2.5);
    const shape = { polygon: w.polygon, holes: w.holes || [] }, { A, s, c, ox, oy } = wn;
    let touched = null;
    for (let j = r[1]; j <= r[3]; j++) {
      for (let i = r[0]; i <= r[2]; i++) {
        const x = ox + i * c, y = oy + j * c;
        if (!P.inShape(shape, x, y)) continue;
        let d = MB.ref.ringDist(w.polygon, x, y);
        for (const hole of w.holes || []) d = Math.min(d, MB.ref.ringDist(hole, x, y));
        const bed = level - 0.15 - depth * smooth(d / bank), o = j * s + i;
        if (A[o] > bed) {
          A[o] = bed;
          touched = union(touched, [i, j, i, j]);
        }
      }
    }
    if (!touched) return null;
    put(wn);
    return wn.toBase(touched);
  }
  D.on('precommit', (live) => {
    const ops = live.slice().filter((op) => op.path === 'water' && (op.t === 'add' || (op.t === 'upd' && ('polygon' in op.after || 'approxDepth' in op.after || 'kind' in op.after))));
    if (!ops.length) return;
    Tn.ensure();
    const before = Tn.snapshot();
    let box = null;
    const seen = new Set();
    for (const op of ops) {
      const w = op.t === 'add' ? op.obj : D.get('water', op.id);
      if (!w || seen.has(w.id) || !D.get('water', w.id)) continue;
      seen.add(w.id);
      box = union(box, carve(w));
    }
    if (box) record(before, box, 'Dig water');
    else Tn.release(before);
  });
  MB.areas.define({
    id: 'water', name: 'Water', order: 22, path: 'water', field: 'kind', idPrefix: 'w', optKey: 'water', alpha: 0.55, fieldLabel: 'Kind',
    kinds: () => WATER.map((k) => ({ id: k.id, name: k.name, color: k.color, edge: '#9fd0ea' })),
    make: (kind) => ({ kind, approxDepth: T.opts.waterDepth, level: null }),
    inspectExtra(objs) {
      const ui = MB.ui;
      const depths = new Set(objs.map((o) => o.approxDepth));
      return [
        ui.field('Depth (m)', ui.num(depths.size === 1 ? [...depths][0] : null, { min: 0.5, max: 200, step: 0.5 }, (v) => v && D.transact('Change depth', () => objs.forEach((o) => D.update('water', o.id, { approxDepth: U.clamp(v, 0.5, 200) }))))),
        objs.length === 1 ? ui.readout('Surface', (Tn.waterLevel(objs[0]) - Tn.seaLevel()).toFixed(1) + ' m above the sea') : null,
        ui.note('Depth is approximate. Painting water digs its bed into the terrain; erasing the water leaves the hollow, so use Undo or the Raise brush to fill it back in.'),
      ];
    },
    tool: {
      id: 'water', name: 'Water', short: 'Water', key: 'w', group: 'land',
      icon: '<path d="M2 9c2.5-2 4.5-2 7 0s4.500 2 7 0 3.500-2 6 0M2 15c2.500-2 4.500-2 7 0s4.500 2 7 0 3.500-2 6 0"/>',
      inspector() {
        const ui = MB.ui;
        return [
          ui.title('Water'),
          ui.field('Depth of new water (m)', ui.num(T.opts.waterDepth, { min: 0.5, max: 200, step: 0.5 }, (v) => v && ((T.opts.waterDepth = U.clamp(v, 0.5, 200)), T.saveOpts()))),
          ui.note('Harbor / sea water sits at sea level. Rivers and ponds find their own level just below their lowest bank.'),
          ...Tn.panel().slice(1),
        ];
      },
    },
  });

  // ---- real elevation ------------------------------------------------------------------------
  // Heights come from the open Terrarium elevation tiles (in the US these are built from USGS 3DEP
  // 10 m data, with rough sea-floor depths offshore). They load straight into the browser, so no
  // server or GeoTIFF download is needed. Elevation is stamped through a reference card: line the
  // card up on the map first (move, scale, rotate), then stamp.

  const DEM_URL = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  const lon2x = (lon, z) => ((lon + 180) / 360) * 256 * 2 ** z;
  const lat2y = (lat, z) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 256 * 2 ** z;
  const dems = new Map(); // card id -> {z, x0, y0, w, h, data}
  Tn.fetchTile = async function (z, x, y) {
    const key = `dem:${z}/${x}/${y}`;
    let blob = await MB.store.cacheGet(key).catch(() => null);
    if (!blob) {
      const resp = await fetch(DEM_URL(z, x, y));
      if (!resp.ok) throw new Error('Elevation tile HTTP ' + resp.status);
      blob = await resp.blob();
      MB.store.cacheSet(key, blob).catch(() => {});
    }
    const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0);
    bmp.close(); // drawn: its pixels are read off the canvas below
    return cx.getImageData(0, 0, 256, 256).data;
  };
  Tn.loadDem = async function (card, onProgress) {
    const have = dems.get(card.id);
    if (have && have.bbox === card.bbox.join()) return have;
    const [w, s, e, n] = card.bbox;
    let z = 14;
    const count = (zz) => (Math.floor(lon2x(e, zz) / 256) - Math.floor(lon2x(w, zz) / 256) + 1) * (Math.floor(lat2y(s, zz) / 256) - Math.floor(lat2y(n, zz) / 256) + 1);
    while (z > 5 && count(z) > 48) z--;
    const tx0 = Math.floor(lon2x(w, z) / 256), tx1 = Math.floor(lon2x(e, z) / 256), ty0 = Math.floor(lat2y(n, z) / 256), ty1 = Math.floor(lat2y(s, z) / 256);
    const cols = tx1 - tx0 + 1, rows = ty1 - ty0 + 1;
    const dem = { bbox: card.bbox.join(), z, x0: tx0 * 256, y0: ty0 * 256, w: cols * 256, h: rows * 256, data: new Float32Array(cols * 256 * rows * 256) };
    let done = 0;
    const jobs = [];
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        jobs.push(Tn.fetchTile(z, tx, ty).then((px) => {
          const ox = (tx - tx0) * 256, oy = (ty - ty0) * 256;
          for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
            const q = (y * 256 + x) * 4;
            dem.data[(oy + y) * dem.w + ox + x] = px[q] * 256 + px[q + 1] + px[q + 2] / 256 - 32768;
          }
          onProgress && onProgress(++done, cols * rows);
        }));
      }
    }
    await Promise.all(jobs);
    dems.set(card.id, dem);
    return dem;
  };
  function demAt(dem, px, py) {
    const fx = U.clamp(px - dem.x0 - 0.5, 0, dem.w - 1.001), fy = U.clamp(py - dem.y0 - 0.5, 0, dem.h - 1.001);
    const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, o = j * dem.w + i, d = dem.data;
    return (d[o] * (1 - tx) + d[o + 1] * tx) * (1 - ty) + (d[o + dem.w] * (1 - tx) + d[o + dem.w + 1] * tx) * ty;
  }
  // The coastline, read off the card's own map picture. Offshore the elevation data is a rough
  // sea-floor guess that reads above zero in patches, which stamps islands that do not exist; the
  // map knows where the water is. Returns a function (lx, ly) -> 0 land .. 1 sea, or null when
  // the picture cannot be used (then the heights alone decide).
  // Where the card's map picture is blue (water, and the blue lettering and ferry lines drawn
  // over it), as {blue, W, Hh}; null when the picture cannot be read.
  async function cardBlue(card) {
    if (card.source !== 'osm') return null;
    MB.ref.ensure(card);
    const res = MB.ref.res.get(card.id);
    for (let t = 0; t < 100 && res && res.rasterState === 'loading'; t++) await new Promise((r) => setTimeout(r, 100));
    if (!res || res.rasterState !== 'ready' || !res.raster) return null;
    const bmp = res.raster, bkey = (card.bbox || []).join();
    // decoded once per card picture; callers mark cells as they flood, so each gets its own copy
    const had = blueCache.get(card.id);
    if (had && had.bmp === bmp && had.bbox === bkey) return { blue: had.blue.slice(), W: had.W, Hh: had.Hh };
    const sc = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    const W = Math.max(2, Math.round(bmp.width * sc)), Hh = Math.max(2, Math.round(bmp.height * sc));
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = Hh;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0, W, Hh);
    let px;
    try { px = cx.getImageData(0, 0, W, Hh).data; } catch (e) { return null; }
    const blue = new Uint8Array(W * Hh);
    for (let i = 0, q = 0; i < blue.length; i++, q += 4) {
      const r = px[q], g = px[q + 1], b = px[q + 2];
      if (b - r > 30 && g - r > 8 && b >= g - 6) blue[i] = 1;
    }
    blueCache.set(card.id, { bmp, bbox: bkey, blue, W, Hh });
    return { blue: blue.slice(), W, Hh };
  }
  const blueCache = new Map(); // card id -> {bmp, bbox, blue, W, Hh}: the card picture's blue, decoded
  // 4-neighbour flood fill over a W x Hh grid from `start`, through cells where open(i) holds.
  // mark(i) is called as a cell is queued (so it is never queued twice), visit(i, x, y) as it is
  // taken off the stack.
  function flood(W, Hh, stack, start, open, mark, visit) {
    let top = 0;
    stack[top++] = start;
    mark(start);
    while (top) {
      const i = stack[--top], x = i % W, y = (i - x) / W;
      visit(i, x, y);
      if (x > 0 && open(i - 1)) { mark(i - 1); stack[top++] = i - 1; }
      if (x < W - 1 && open(i + 1)) { mark(i + 1); stack[top++] = i + 1; }
      if (y > 0 && open(i - W)) { mark(i - W); stack[top++] = i - W; }
      if (y < Hh - 1 && open(i + W)) { mark(i + W); stack[top++] = i + W; }
    }
  }
  // The real-world height of the water this card should be measured from. By the ocean that is
  // zero, but Chicago's lake is 175 m up and Denver has no sea at all: stamped as they are, the
  // whole city would stand that far above the map's sea with no water in sight. So heights are
  // stamped relative to a water level: the sea, else the big lake on the card, else just under
  // the card's lowest ground. Returns {level, kind: 'sea' | 'lake' | 'low', share}.
  Tn.detectWater = async function (card, onProgress) {
    const dem = await Tn.loadDem(card, onProgress);
    const [w, s, e, n] = card.bbox;
    const cx = (lon2x(w, 0) + lon2x(e, 0)) / 2, cy = (lat2y(n, 0) + lat2y(s, 0)) / 2;
    const k = 156543.03392804097 * Math.cos((((s + n) / 2) * Math.PI) / 180), zf = 2 ** dem.z;
    const elAt = (lx, ly) => demAt(dem, (cx + lx / k) * zf, (cy - ly / k) * zf);
    // every height on the card, coarsely
    const GN = 160, all = new Float32Array(GN * GN);
    let lowest = Infinity;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
      const v = elAt(((i + 0.5) / GN - 0.5) * card.wMeters, (0.5 - (j + 0.5) / GN) * card.hMeters);
      all[j * GN + i] = v;
      if (v < lowest) lowest = v;
    }
    const median = (a) => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
    const found = []; // bodies of water: {level, share}
    const pic = await cardBlue(card);
    if (pic) {
      const { blue, W, Hh } = pic, stack = new Int32Array(W * Hh), mw = card.wMeters / W, mh = card.hMeters / Hh;
      const open = (i) => blue[i] === 1, mark = (i) => (blue[i] = 2);
      for (let start = 0; start < blue.length; start++) {
        if (blue[start] !== 1) continue;
        let count = 0;
        const els = [];
        flood(W, Hh, stack, start, open, mark, (i, x, y) => {
          if ((count++ & 7) === 0) els.push(elAt((x + 0.5) * mw - card.wMeters / 2, card.hMeters / 2 - (y + 0.5) * mh));
        });
        if (count / blue.length >= 0.01) found.push({ level: median(els), share: count / blue.length });
      }
    } else {
      // no picture: still water is the one height a great many samples share exactly
      const bins = new Map();
      for (let i = 0; i < all.length; i++) { const b = Math.round(all[i] * 5); bins.set(b, (bins.get(b) || 0) + 1); }
      let best = null;
      for (const [b, c] of bins) if (!best || c > best[1]) best = [b, c];
      if (best && best[1] / all.length >= 0.08) found.push({ level: best[0] / 5, share: best[1] / all.length });
    }
    // the ocean wins; so does any card whose ground comes down to it
    const sea = found.find((f) => f.level <= 3);
    if (sea || lowest <= 3) return { level: 0, kind: 'sea', share: sea ? sea.share : 0 };
    // a lake counts only when it is the bottom of the card: a pond up a hill would drown, and
    // flatten, everything below it
    const lakes = found.filter((f) => f.level - lowest <= 3).sort((a, b) => b.share - a.share);
    if (lakes.length) return { level: Math.round(lakes[0].level * 10) / 10, kind: 'lake', share: lakes[0].share };
    return { level: Math.floor(lowest) - 2, kind: 'low', share: 0 };
  };
  async function coastMask(card, elAt, waterBelow) {
    const pic = await cardBlue(card);
    if (!pic) return null;
    const { blue, W, Hh } = pic;
    // Patches of blue: one that reaches real sea level is sea. A pond up a hill, a pool or a
    // blue sign has no ground that low under it and stays land at its real height.
    const seaM = new Uint8Array(W * Hh), stack = new Int32Array(W * Hh), mw = card.wMeters / W, mh = card.hMeters / Hh;
    const openBlue = (i) => blue[i] === 1, markBlue = (i) => (blue[i] = 2);
    for (let start = 0; start < blue.length; start++) {
      if (blue[start] !== 1) continue;
      let n = 0, low = Infinity;
      const members = [];
      flood(W, Hh, stack, start, openBlue, markBlue, (i, x, y) => {
        members.push(i);
        n++;
        if (low > waterBelow && (n & 3) === 1) low = Math.min(low, elAt((x + 0.5) * mw - card.wMeters / 2, card.hMeters / 2 - (y + 0.5) * mh));
      });
      if (n >= 30 && low <= waterBelow) for (let m = 0; m < members.length; m++) seaM[members[m]] = 1;
    }
    // Specks of "land" out in the water are the map's lettering (rock and ledge names), not
    // ground: anything smaller than a house lot that the sea surrounds goes under.
    const seen = new Uint8Array(W * Hh), speck = Math.max(40, Math.round(600 / (mw * mh)));
    const openLand = (i) => !seaM[i] && !seen[i], markSeen = (i) => (seen[i] = 1);
    for (let start = 0; start < seaM.length; start++) {
      if (seaM[start] || seen[start]) continue;
      let edge = false;
      const members = [];
      flood(W, Hh, stack, start, openLand, markSeen, (i, x, y) => {
        members.push(i);
        if (x === 0 || y === 0 || x === W - 1 || y === Hh - 1) edge = true;
      });
      if (!edge && members.length < speck) for (let m = 0; m < members.length; m++) seaM[members[m]] = 1;
    }
    // soften by a pixel so the shore is not a staircase
    const soft = new Float32Array(W * Hh);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      let a = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= Hh) continue;
        a += seaM[yy * W + xx];
        c++;
      }
      soft[y * W + x] = a / c;
    }
    return (lx, ly) => {
      const fx = U.clamp((lx / card.wMeters + 0.5) * W - 0.5, 0, W - 1.001), fy = U.clamp((0.5 - ly / card.hMeters) * Hh - 0.5, 0, Hh - 1.001);
      const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, o = j * W + i;
      const v = (soft[o] * (1 - tx) + soft[o + 1] * tx) * (1 - ty) + (soft[o + W] * (1 - tx) + soft[o + W + 1] * tx) * ty;
      return U.clamp((v - 0.35) / 0.3, 0, 1);
    };
  }
  // Stamp a card's real elevation onto the terrain under it, wherever the card now sits.
  // opts: heightScale (vertical squash), seaDepth (how deep to make open water the data has as 0).
  Tn.stampElevation = async function (card, opts, onProgress) {
    Tn.ensure();
    const dem = await Tn.loadDem(card, onProgress);
    card = D.get(MB.ref.CARDS, card.id) || card;
    const o = Object.assign({ heightScale: card.scale, seaDepth: 3, waterBelow: 1 }, opts || {});
    // The real height that becomes the map's sea level: what was asked for, else the one this
    // map already uses (so neighbouring cards meet), else found from the card.
    let found = null;
    if (o.waterLevel == null || isNaN(o.waterLevel)) {
      if (meta.realSeaLevel != null) o.waterLevel = meta.realSeaLevel;
      else { found = await Tn.detectWater(card, onProgress); o.waterLevel = found.level; }
    }
    const datum = +o.waterLevel;
    const corners = MB.ref.corners(card);
    const r = range(G.bbox(corners), 1);
    if (!r) throw new Error('the map lies outside the land');
    const [w, s, e, n] = card.bbox;
    const cx = (lon2x(w, 0) + lon2x(e, 0)) / 2, cy = (lat2y(n, 0) + lat2y(s, 0)) / 2;
    const k = 156543.03392804097 * Math.cos((((s + n) / 2) * Math.PI) / 180), zf = 2 ** dem.z;
    const feather = MB.ref.feather(card), c = meta.sampleMeters, sea = meta.seaLevel;
    const elAt = (lx, ly) => demAt(dem, (cx + lx / k) * zf, (cy - ly / k) * zf) - datum;
    const mask = o.coast === 'heights' ? null : await coastMask(card, elAt, o.waterBelow);
    const before = Tn.snapshot();
    // real height at a point of the card, in metres above the water level; open water comes back deep
    const real = (lx, ly) => {
      const el = elAt(lx, ly);
      if (mask) {
        // the map says what is land: land never dips under the sea, sea never pokes above it
        const f = mask(lx, ly);
        return { el: Math.max(el, 0.5) * (1 - f) + Math.min(el, -o.seaDepth) * f, wet: f > 0.5 };
      }
      // Open water: the data is flat zero near shore and a very rough depth further out (which
      // can even read a metre or two above zero), so anything this low becomes sea.
      return el <= o.waterBelow ? { el: Math.min(el - o.waterBelow, -o.seaDepth), wet: true } : { el, wet: false };
    };
    // What lies around the card. Fresh terrain is flat land a little above the sea, so a coast or
    // an island stamped into it would sit in a field: when the card's own edges are mostly water,
    // the untouched ground around it becomes open sea instead.
    let outside = o.outside || 'auto';
    if (outside === 'auto') {
      let edgeWet = 0, edgeAll = 0;
      for (const p of MB.ref.rim(card, 200)) {
        edgeAll++;
        if (real(p[0], p[1]).wet) edgeWet++;
      }
      outside = edgeWet / Math.max(1, edgeAll) > 0.5 ? 'sea' : 'keep';
    }
    const floor = sea - o.seaDepth * o.heightScale;
    let lo = Infinity, hi = -Infinity, wet = 0, count = 0, flooded = 0;
    // Cards higher in the stack that are already stamped keep their ground: this stamp goes in
    // underneath them (their soft edges included), so the top card wins wherever cards overlap.
    // A hole never clears another card's stamped ground, whatever its place in the stack.
    const list = D.list(MB.ref.CARDS), mine = list.indexOf(D.get(MB.ref.CARDS, card.id));
    const others = list.filter((a, q) => q !== mine && a.elevation), above = list.filter((a, q) => q > mine && a.elevation);
    const coverAll = MB.ref.cover(others), coverAbove = MB.ref.cover(above);
    const coverAt = (x, y, all) => (all ? coverAll : coverAbove)(x, y);
    const cardBox = G.bbox(corners), prev = card.elevation ? MB.ref.stampedAt(card) : null, prevBox = prev ? G.bbox(MB.ref.corners(prev)) : null;
    const prevHoles = prev ? MB.ref.holes(prev) : null, cardHoles = MB.ref.holes(card);
    // where a piece was cut out of this card, the card's ground is cleared, not left as it was:
    // back to plain ground (or sea floor when the card sits in open sea)
    const cleared = outside === 'sea' ? floor : BASE;
    const smoothM = Math.max(0, +o.smooth || 0);
    // The stamp onto one grid w (as win() gives: the base, or a 2 m window round a detail tile).
    // isBase: the base grid, whose numbers go into the result.
    const stampOn = (w, isBase) => {
      const { A, s: S, ox, oy, c } = w;
      // ground nobody had shaped before this stamp: the card's edge may fade it to the sea floor
      const fresh = outside === 'sea' ? new Uint8Array(A.length) : null;
      // Stamping a card again first takes away what its last stamp left (where it sat then),
      // except where another card's stamp lies: with open sea around, that ground goes back under
      // the sea; otherwise ground the card has moved off goes back to plain land.
      const pr = prev ? w.range(prevBox, 1) : null;
      if (pr) for (let j = pr[1]; j <= pr[3]; j++) {
        for (let i = pr[0]; i <= pr[2]; i++) {
          const wx = ox + i * c, wy = oy + j * c;
          const pl = MB.ref.toLocal(prev, wx, wy);
          if (MB.ref.edgeParts(prev, pl[0], pl[1], prevHoles).outer <= 0) continue;
          if (outside !== 'sea') {
            const cl = MB.ref.toLocal(card, wx, wy);
            if (MB.ref.edgeParts(card, cl[0], cl[1], cardHoles).outer > 0) continue;
          }
          const cv = others.length ? coverAt(wx, wy, true) : 0;
          if (cv >= 1) continue;
          const idx = j * S + i, target = outside === 'sea' ? floor : BASE;
          A[idx] += (target - A[idx]) * (1 - cv);
          if (cv === 0 && fresh) fresh[idx] = 1;
        }
      }
      if (outside === 'sea') {
        // only ground nobody has shaped: anything painted, dug or stamped earlier stays
        for (let idx = 0; idx < A.length; idx++) {
          if (A[idx] !== BASE) continue;
          A[idx] = floor;
          fresh[idx] = 1;
          if (isBase) flooded++;
        }
      }
      const r = w.range(cardBox, 1);
      if (!r) return;
      // The card's real heights, read once for every cell it covers. A card shrunk to fit a
      // compressed map squeezes real hills into little bumps, so they can be smoothed away first:
      // hills narrower than o.smooth metres (on the map) are blurred out. Land stays land and sea
      // stays sea, so the coastline does not move.
      const bw = r[2] - r[0] + 1, bh = r[3] - r[1] + 1;
      const OUT = new Float32Array(bw * bh), HOLE = new Float32Array(bw * bh), ZR = new Float32Array(bw * bh), WET = new Uint8Array(bw * bh);
      for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
        const [lx, ly] = MB.ref.toLocal(card, ox + (r[0] + i) * c, oy + (r[1] + j) * c);
        const e = MB.ref.edgeParts(card, lx, ly, cardHoles), b = j * bw + i;
        OUT[b] = e.outer;
        HOLE[b] = e.hole;
        if (e.outer <= 0) continue;
        const rl = real(lx, ly);
        ZR[b] = sea + rl.el * o.heightScale;
        WET[b] = rl.wet ? 1 : 0;
      }
      if (smoothM > 0) {
        const rad = Math.max(1, Math.round(smoothM / (4 * c)));
        const M = new Float32Array(bw * bh);
        for (let b = 0; b < M.length; b++) if (OUT[b] > 0) M[b] = 1;
        const VS = new Float32Array(bw * bh);
        for (let b = 0; b < VS.length; b++) VS[b] = ZR[b] * M[b];
        // three box blurs come close to a gaussian; values and weights blur together, so ground
        // outside the card never drags the edge down
        const box = (B) => {
          const tmp = new Float32Array(B.length);
          for (let j = 0; j < bh; j++) {
            let acc = 0;
            const o0 = j * bw;
            for (let i = -rad; i < bw; i++) {
              if (i + rad < bw) acc += B[o0 + i + rad];
              if (i - rad - 1 >= 0) acc -= B[o0 + i - rad - 1];
              if (i >= 0) tmp[o0 + i] = acc;
            }
          }
          for (let i = 0; i < bw; i++) {
            let acc = 0;
            for (let j = -rad; j < bh; j++) {
              if (j + rad < bh) acc += tmp[(j + rad) * bw + i];
              if (j - rad - 1 >= 0) acc -= tmp[(j - rad - 1) * bw + i];
              if (j >= 0) B[j * bw + i] = acc;
            }
          }
        };
        for (let k = 0; k < 3; k++) {
          box(VS);
          box(M);
        }
        const landMin = sea + 0.5 * o.heightScale, seaMax = sea - o.seaDepth * o.heightScale;
        for (let b = 0; b < ZR.length; b++) {
          if (OUT[b] <= 0 || M[b] <= 0) continue;
          const z = VS[b] / M[b];
          ZR[b] = WET[b] ? Math.min(z, seaMax) : Math.max(z, landMin);
        }
      }
      for (let j = r[1]; j <= r[3]; j++) {
        for (let i = r[0]; i <= r[2]; i++) {
          const wx = ox + i * c, wy = oy + j * c;
          const bi = (j - r[1]) * bw + (i - r[0]);
          const e = { outer: OUT[bi], hole: HOLE[bi] }; // a card clipped to a shape ends at its outline
          if (e.outer <= 0) continue;
          const wHole = e.hole === Infinity ? 1 : smooth(e.hole / feather);
          const free = 1 - (wHole < 1 ? (others.length ? coverAt(wx, wy, true) : 0) : above.length ? coverAt(wx, wy, false) : 0);
          if (free <= 0) continue;
          const idx = j * S + i, wOut = smooth(e.outer / feather);
          let z = cleared;
          if (wHole > 0) {
            const zr = ZR[bi];
            z = cleared + (zr - cleared) * wHole;
            if (isBase) {
              if (WET[bi]) wet++;
              if (zr < lo) lo = zr;
              if (zr > hi) hi = zr;
              count++;
            }
          }
          // with open sea around the card its edge fades to the sea floor where nobody had shaped
          // the ground; otherwise (and over a neighbour's land) it fades into what was there
          const wgt = wOut * free;
          if (fresh && fresh[idx]) A[idx] = z * wgt + Math.min(floor, z) * (1 - wgt);
          else A[idx] += (z - A[idx]) * wgt;
        }
      }
    };
    // the base first; on a detail map then each detail tile the stamp reaches, at 2 m, in a window
    // wide enough round it that the smoothing sees the same ground
    const tilesHit = [];
    if (detail()) {
      const TW = TS * FINE, reach = outside === 'sea' ? Tn.extent() : prevBox ? union(cardBox, prevBox) : cardBox;
      for (const k of tiles.keys()) {
        const [tx, ty] = keyTile(k);
        if (tx * TW > reach[2] || ty * TW > reach[3] || (tx + 1) * TW < reach[0] || (ty + 1) * TW < reach[1]) continue;
        tilesHit.push(k);
      }
    }
    stampOn({ A: H, s: N, W: N, Hn: N, ox: meta.originX, oy: meta.originY, c, range }, true);
    const blurPad = smoothM > 0 ? 3 * Math.max(1, Math.round(smoothM / (4 * FINE))) + 2 : 2;
    for (const k of tilesHit) {
      const [tx, ty] = keyTile(k), TW = TS * FINE;
      const w = win([tx * TW, ty * TW, tx * TW + TW - FINE, ty * TW + TW - FINE], blurPad);
      if (!w) continue;
      stampOn(w, false);
      put(w, new Set([k]));
    }
    let prevR = prevBox ? range(prevBox, 1) : null;
    const rec = outside === 'sea' ? [0, 0, N - 1, N - 1] : prevR ? [Math.min(r[0], prevR[0]), Math.min(r[1], prevR[1]), Math.max(r[2], prevR[2]), Math.max(r[3], prevR[3])] : r;
    const at = { x: card.x, y: card.y, scale: card.scale, rotation: card.rotation };
    D.transact('Import elevation', () => {
      D.update(MB.ref.CARDS, card.id, { elevation: { heightScale: o.heightScale, seaDepth: o.seaDepth, waterBelow: o.waterBelow, outside: o.outside || 'auto', waterLevel: datum, smooth: smoothM, at } });
      if (meta.realSeaLevel !== datum) D.update('terrain', null, { realSeaLevel: datum });
      record(before, rec, 'Import elevation');
    });
    return { samples: count, min: lo, max: hi, water: wet / Math.max(1, count), zoom: dem.z, outside, flooded, coast: mask ? 'map' : 'heights', waterLevel: datum, waterKind: found ? found.kind : 'given' };
  };
  // The land made big enough to lie under the card, if it is not; false when no size is.
  Tn.reach = function (card) {
    const far = Math.max(...MB.ref.corners(card).flat().map(Math.abs)) * 2; Tn.ensure();
    const e = Tn.extent(), now = e[2] - e[0]; if (Math.max(...MB.ref.corners(card).flat().map(Math.abs)) <= Math.min(-e[0], e[2])) return true;
    const size = Tn.SIZES.find((s) => s >= far) || Tn.SIZES[Tn.SIZES.length - 1]; if (size > now) Tn.resize(size);
    return size >= far;
  };
  // Real hills and coastline under a real map where it sits now: the land grows to fit first. o: stampElevation's
  // settings, those last used on the card where left out. Says how it went; the stamp's result, or null.
  const busy = new Set(); // cards whose hills are on their way
  Tn.hillsBusy = (id) => busy.has(id);
  Tn.addHills = async function (card, o, onProgress) {
    const ui = MB.ui, id = card.id; if (busy.has(id)) return null; busy.add(id); ui.refreshInspector();
    const world = D.world, gone = () => D.world !== world || !D.get(MB.ref.CARDS, id);
    try {
      // the coast is read off the map's picture: wait for it, a big one takes a while
      const say = onProgress || (() => {}); ui.toast('Fetching the hills…'); await Tn.loadDem(card, say);
      for (let t = 0; t < 600 && !gone() && (MB.ref.res.get(id) || {}).rasterState === 'loading'; t++) await new Promise((r) => setTimeout(r, 100));
      if (gone()) return null;
      card = D.get(MB.ref.CARDS, id); const all = Tn.reach(card), was = stampPrefs(id);
      const r = await Tn.stampElevation(card, Object.assign({ heightScale: card.scale, smooth: hillSmooth(card) }, card.elevation, was, o));
      saveStampPrefs(id, Object.assign(stampPrefs(id), { waterLevel: r.waterLevel }));
      const hi = Math.round(r.max - Tn.seaLevel());
      ui.toast(`Hills added, up to ${hi} m high` + (r.water > 0.005 ? `, ${Math.round(r.water * 100)}% water` : '') + '.' + (r.waterLevel ? ' ' + levelText(r.waterLevel, r.waterKind) : '') + (r.coast === 'map' ? '' : ' The map picture did not load, so the coastline is a guess from heights.') + (all ? '' : ` This place is bigger than the largest land, ${U.fmtLen(Tn.SIZES[Tn.SIZES.length - 1])}: its edges are left flat.`));
      return r;
    } catch (e) {
      console.warn('Hills failed', e); ui.toast('The hills did not arrive (' + e.message + '). Press Add the hills to try again.');
      return null;
    } finally { busy.delete(id); ui.refreshInspector(); }
  };
  // a card shrunk to a quarter turns real hills into bumps a quarter the size: by default,
  // smooth away hills narrower than about what the shrinking made of a 50 m-wide real feature
  const hillSmooth = (card) => (card.scale < 0.95 ? Math.min(150, Math.round(20 * (1 / card.scale - 1))) : 0);
  Tn.openImport = function () {
    const ui = MB.ui;
    const cards = D.list(MB.ref.CARDS);
    const m = ui.modal({
      title: 'Import real elevation',
      body: h('div', null,
        h('p', null, 'Real hills come in with a real map, so they land exactly where the streets you are tracing do.'),
        h('ol', { class: 'steps' },
          h('li', null, 'Import the place, and pick Streets + terrain.'),
          h('li', null, 'Or select a real map you already have, and move, scale and turn it until it fits.'),
          h('li', null, 'Then press Add the hills. A shrunken map gets lower hills, so they don\'t become cliffs.')),
        cards.length ? h('div', { class: 'note' }, 'Real maps here: ' + cards.map((c) => c.name).join(', ') + '. Select one with the Import tool to add its hills.') : null,
        h('p', { class: 'dim' }, 'Elevation: Terrarium tiles (USGS 3DEP in the US, rough sea-floor depths offshore), courtesy of Mapzen / AWS Open Data.')),
      buttons: [
        h('button', { class: 'btn', onclick: () => m.close() }, 'Close'),
        h('button', { class: 'btn primary', onclick: () => { m.close(); T.set('reference'); MB.ref.openPicker(); } }, 'Import a real place…'),
      ],
    });
  };
  function levelText(v, kind) {
    const m = (+v).toFixed(1).replace(/\.0$/, '') + ' m';
    if (kind === 'sea') return 'This place is by the sea: heights are measured from the real sea.';
    if (kind === 'lake') return `The water here is ${m} above the real sea; that becomes the map's sea level.`;
    if (kind === 'low') return `No sea or lake here: the lowest ground is just over ${m}, which becomes the map's sea level.`;
    return `Real height ${m} becomes the map's sea level.`;
  }
  function stampPrefs(id) {
    try { return JSON.parse(localStorage.getItem('mb.stamp.' + id) || 'null') || {}; } catch (e) { return {}; }
  }
  function saveStampPrefs(id, v) {
    try { localStorage.setItem('mb.stamp.' + id, JSON.stringify(v)); } catch (e) { /* private mode */ }
  }
  let advancedOpen = false; // (the settings under Advanced, as they were left)
  // Extra controls in a reference card's inspector.
  MB.ui.cardExtras.push((card) => {
    const ui = MB.ui;
    // What was last typed here wins over what the last stamp recorded: Undo takes the stamp's
    // record away, and the fields must not snap back to their defaults when it does.
    const el = Object.assign({}, card.elevation || {}, stampPrefs(card.id));
    const scale = ui.num(el.heightScale != null ? el.heightScale : card.scale, { min: 0.01, max: 10, step: 0.05 }, () => {});
    const depth = ui.num(el.seaDepth != null ? el.seaDepth : 3, { min: 0.5, max: 100, step: 0.5 }, () => {});
    const below = ui.num(el.waterBelow != null ? el.waterBelow : 1, { min: 0, max: 20, step: 0.25, title: 'The coastline comes from the real map: blue on the map is sea. Water on the map whose real ground is higher than this (a pond up a hill) stays as land. Only if the map picture is missing does this height alone decide what is sea.' }, () => {});
    const autoSmooth = hillSmooth(card);
    const smoothF = ui.num(el.smooth != null ? el.smooth : autoSmooth, { min: 0, max: 300, step: 5, title: 'Blur away hills narrower than this many metres on the map. A map shrunk to fit squeezes real hills into small bumps; this smooths them out. The coastline is kept. 0: every bump as it is.' }, () => {});
    const around = ui.select(el.outside || 'auto', [['auto', 'Automatic'], ['sea', 'Open sea'], ['keep', 'Leave as it is']], () => {});
    // the real height that lands on the map's sea level; empty = work it out
    const mapLevel = Tn.exists() && meta.realSeaLevel != null ? meta.realSeaLevel : null;
    const level = ui.num(el.waterLevel != null ? el.waterLevel : mapLevel, { min: -500, max: 9000, step: 0.1, placeholder: 'Auto', style: { width: '84px', minWidth: '0' }, title: 'The real-world height, in metres above the true sea, that becomes this map\'s sea level. Zero by the ocean; about 175 for Chicago, whose lake sits that high. Leave it empty and it is found from the card: the sea, else the big lake on it, else just under its lowest ground. Every card on one map should use the same number so their edges meet.' }, () => {});
    level.id = 'stamp-level';
    const readLevel = () => (level.value === '' || isNaN(+level.value) ? null : +level.value);
    const find = h('button', { class: 'btn', id: 'stamp-detect', title: 'Read the water level off this map', onclick: async () => {
      find.disabled = true;
      try {
        const f = await Tn.detectWater(card, (a, b) => (status.textContent = `Fetching elevation… ${a} / ${b}`));
        level.value = f.level;
        keep();
        status.textContent = levelText(f.level, f.kind);
      } catch (e) {
        console.error(e);
        status.textContent = 'Could not read the elevation: ' + e.message;
      }
      find.disabled = false;
    } }, 'Find');
    around.id = 'stamp-outside';
    below.id = 'stamp-below';
    depth.id = 'stamp-depth';
    scale.id = 'stamp-scale';
    const keep = () => saveStampPrefs(card.id, { heightScale: +scale.value || card.scale, seaDepth: +depth.value || 3, waterBelow: below.value === '' ? 1 : +below.value, outside: around.value, waterLevel: readLevel(), smooth: +smoothF.value || 0 });
    for (const f of [scale, depth, below, around, level, smoothF]) { f.addEventListener('input', keep); f.addEventListener('change', keep); }
    around.title = 'What the untouched ground around the map becomes. Automatic: open sea when its edges are mostly water (an island, a peninsula, a harbour), otherwise the ground is left alone. Ground you have already painted, dug or imported is never changed.';
    const waiting = Tn.hillsBusy(card.id), has = !!card.elevation;
    const status = h('div', { class: 'note' }, waiting ? 'Fetching the hills…' : has ? 'The real hills are in. Moved or resized the map? Press it again to lay them down where it is now.' : 'The ground under this map is flat. This lays down its real hills and coastline, where the map sits now.');
    const btn = MB.ref.wayButton('terrain', async () => {
      btn.disabled = true; keep();
      await Tn.addHills(card, { heightScale: +scale.value || card.scale, seaDepth: +depth.value || 3, waterBelow: below.value === '' ? 1 : +below.value, outside: around.value, waterLevel: readLevel(), smooth: +smoothF.value || 0 }, (a, b) => (status.textContent = `Fetching the hills… ${a} / ${b}`));
    }, { name: has ? 'Lay the hills again' : 'Add the hills', text: has ? 'Where the map sits now' : 'Real hills and coastline' });
    btn.id = 'stamp-elevation'; btn.disabled = waiting;
    const more = h('details', { class: 'advanced', id: 'hill-settings', open: advancedOpen, ontoggle: (e) => (advancedOpen = e.target.open) }, h('summary', null, 'Advanced'),
      ui.field('Height scale', scale), ui.field('Water level (m)', h('span', { style: { display: 'flex', gap: '6px', alignItems: 'center', justifyContent: 'flex-end' } }, level, find)), ui.field('Smoothing (m)', smoothF), ui.field('Depth of open water (m)', depth), ui.field('Counts as water below (m)', below), ui.field('Land around the map', around));
    return [ui.title('Terrain'), status, h('div', { class: 'ways' }, btn), more];
  });

  // ---- grading: roads and buildings shape the ground -----------------------------------------

  const grade = { G: null, W: null, dirty: null, all: true, pads: new Map(), profiles: new Map(), version: 0 };
  let gtiles = new Map(); // detail maps: tileKey -> 2 m graded heights, where they differ from the painted
  const BRIDGE_CLEAR = 2.5; // deck height above the water
  Tn.MESH_STEP = 2; // the 3D ground uses every other sample; corridors are widened to match
  function gradeDirty(box) {
    if (!box) grade.all = true;
    else if (!grade.all) grade.dirty = grade.dirty ? [Math.min(grade.dirty[0], box[0]), Math.min(grade.dirty[1], box[1]), Math.max(grade.dirty[2], box[2]), Math.max(grade.dirty[3], box[3])] : box.slice();
    grade.stale = true;
  }
  // Which part of the ground an edit can reshape: the box around the road, track or building
  // that changed. Anything unclear regrades the whole map.
  function gradeBoxFor(op) {
    const p = op.path, pad = 90;
    const join = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
    try {
      if (p === 'buildings') {
        const now = op.t === 'upd' ? D.get(p, op.id) : op.obj;
        let box = null;
        for (const r of [now && now.resolved, op.t === 'upd' && op.before && op.before.resolved, op.t === 'upd' && op.after && op.after.resolved]) if (r && r.footprint && r.footprint.length) box = join(box, r.shore || r.home ? padBox(r, 14) : G.bbox(r.footprint, 14)); // (and all the ground made level with it: an airfield's runs far past its walls)
        return box || 'none';
      }
      const graph = p.startsWith('roads.') ? R : p.startsWith('rail.') ? Rail : null;
      if (!graph) return null;
      if (p.endsWith('.segments')) {
        const seg = op.t === 'upd' ? graph.seg(op.id) : op.obj;
        if (!seg || !graph.node(seg.from) || !graph.node(seg.to)) return null;
        return G.bbox(graph.geo(seg).poly, pad);
      }
      if (p.endsWith('.nodes')) {
        if (op.t !== 'upd') return 'none'; // a node alone shapes nothing; its segments have their own edits
        const n = graph.node(op.id);
        let box = [n.x - pad, n.y - pad, n.x + pad, n.y + pad];
        if (op.before && op.before.x != null) box = join(box, [op.before.x - pad, (op.before.y != null ? op.before.y : n.y) - pad, op.before.x + pad, (op.before.y != null ? op.before.y : n.y) + pad]);
        if (op.after && op.after.x != null) box = join(box, [op.after.x - pad, (op.after.y != null ? op.after.y : n.y) - pad, op.after.x + pad, (op.after.y != null ? op.after.y : n.y) + pad]);
        for (const s of graph.segsAt(op.id)) box = join(box, G.bbox(graph.geo(s).poly, pad));
        return box;
      }
    } catch (e) {
      return null;
    }
    return null;
  }
  const GRADE_PATHS = new Set(['roads.nodes', 'roads.segments', 'rail.nodes', 'rail.segments', 'buildings', 'styleLibrary.roadTypes']);
  D.on('op', (op) => {
    if (!GRADE_PATHS.has(op.path)) return;
    if (op.path === 'buildings' && op.t === 'rem' && op.obj) grade.pads.delete(op.obj.id); // a removed building's pad
    const box = gradeBoxFor(op);
    if (box !== 'none') gradeDirty(box);
  });

  // Height profile along a path: the painted ground, smoothed, lifted over water, pinned to the
  // node heights at each end so everything meeting at a junction agrees.
  const nodeHeight = (x, y) => {
    if (!H) return BASE;
    let s = 0;
    for (const [dx, dy] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]]) s += Tn.heightAt(x + dx, y + dy);
    s /= 5;
    return s < meta.seaLevel + 0.4 ? meta.seaLevel + BRIDGE_CLEAR : s;
  };
  // A causeway: a road on a strip of land no wider than itself with water close on both sides
  // (the stamp keeps the land the map draws under the road and little more). Its ground is left as
  // stamped, not graded out into a bank of shoulders, and the 3D view walls its sides down into the
  // water; its road stands at least CAUSEWAY_CLEAR above the sea.
  const CAUSEWAY_CLEAR = 1.2;
  // ends (raised and sunk roads, levels.js): {za, zb} the end heights (each node's height plus its
  // level), lev: true where the road leaves the ground's line, force: the segment's `structure`.
  function profileOf(poly, offset, holds, half, ends) {
    if (ends && ends.lev) return leveledProfile(poly, offset, holds, ends);
    const step = 4, cum = G.cum(poly), len = cum[cum.length - 1], n = Math.max(2, Math.ceil(len / step) + 1);
    const pts = [], zs = new Float32Array(n), wet = new Uint8Array(n), cw = new Uint8Array(n), sea = Tn.seaLevel();
    for (let i = 0; i < n; i++) {
      const p = G.polyAt(poly, cum, (len * i) / (n - 1));
      pts.push([p.x, p.y]);
      const z = Tn.heightAt(p.x, p.y);
      zs[i] = z;
      wet[i] = z < sea + 0.4 ? 1 : 0;
      if (!wet[i] && half) {
        const q = G.polyAt(poly, cum, Math.min(len, (len * i) / (n - 1) + 1)), r = G.polyAt(poly, cum, Math.max(0, (len * i) / (n - 1) - 1));
        const dl = Math.hypot(q.x - r.x, q.y - r.y) || 1, nx = -(q.y - r.y) / dl, ny = (q.x - r.x) / dl, o = half + 4;
        cw[i] = Tn.heightAt(p.x + nx * o, p.y + ny * o) < sea && Tn.heightAt(p.x - nx * o, p.y - ny * o) < sea ? 1 : 0;
      }
    }
    // the land under a bridge's last span, or a single sample on a wider bit of land, is causeway
    // too: no gaps of one sample, and a stretch of fewer than three is only a bit of shore
    for (let i = 1; i < n - 1; i++) if (!cw[i] && !wet[i] && (cw[i - 1] || wet[i - 1]) && (cw[i + 1] || wet[i + 1]) && (cw[i - 1] || cw[i + 1])) cw[i] = 2;
    for (let i = 0; i < n;) {
      let j = i;
      while (j < n && cw[j]) j++;
      if (j - i > 0 && j - i < 3) for (let k = i; k < j; k++) cw[k] = 0;
      i = Math.max(j, i + 1);
    }
    for (let i = 0; i < n; i++) zs[i] = wet[i] ? sea + BRIDGE_CLEAR : cw[i] ? Math.max(zs[i], sea + CAUSEWAY_CLEAR) : zs[i];
    const win = 6;
    for (let pass = 0; pass < 2; pass++) {
      const src = zs.slice();
      for (let i = 0; i < n; i++) {
        let s = 0, c = 0;
        for (let k = Math.max(0, i - win); k <= Math.min(n - 1, i + win); k++) {
          s += src[k];
          c++;
        }
        zs[i] = Math.max(s / c, wet[i] ? sea + BRIDGE_CLEAR : cw[i] ? sea + CAUSEWAY_CLEAR : -Infinity);
      }
    }
    const a = poly[0], b = poly[poly.length - 1], HOLD = Math.min(6, len / 4);
    // level across the junction itself (the hold, longer where streets merge at a sharp angle and
    // share ground a long way back), then ease onto the road's own grade
    const h0 = Math.min(Math.max(HOLD, (holds && holds[0]) || 0), len * 0.4), h1 = Math.min(Math.max(HOLD, (holds && holds[1]) || 0), len * 0.4);
    const za = ends ? ends.za : nodeHeight(a[0], a[1]), zb = ends ? ends.zb : nodeHeight(b[0], b[1]);
    const out = [];
    for (let i = 0; i < n; i++) {
      const s = (len * i) / (n - 1);
      // the pinned line: each end's node height across its hold, a straight ramp between; a short
      // road never leaves it, so it still meets both of its junctions at their own heights
      const pin = za + (zb - za) * U.clamp((s - h0) / (len - h0 - h1 || 1), 0, 1);
      const z = pin + (zs[i] - pin) * smooth((s - h0) / 28) * smooth((len - s - h1) / 28);
      out.push({ x: pts[i][0], y: pts[i][1], z: z + (offset || 0), s, bridge: !!wet[i], causeway: !!cw[i] });
    }
    return out;
  }
  // A raised or sunk road: level across each junction (the holds), then a straight climb between
  // the two end heights, its corners rounded; it never follows the ground. Each sample says what
  // is built there from how far the road is above or below the ground (levels.js thresholds):
  // bridge (over water, or well above the ground), cut (well below: walls each side), tunnel (deep
  // below: hidden), otherwise on an embankment or in a cutting the ground is graded to.
  function leveledProfile(poly, offset, holds, ends) {
    const Lv = MB.levels, step = 4, cum = G.cum(poly), len = cum[cum.length - 1], n = Math.max(2, Math.ceil(len / step) + 1);
    const sea = Tn.seaLevel(), HOLD = Math.min(6, len / 4);
    const h0 = Math.min(Math.max(HOLD, (holds && holds[0]) || 0), len * 0.4), h1 = Math.min(Math.max(HOLD, (holds && holds[1]) || 0), len * 0.4);
    const { za, zb } = ends, force = ends.force || '';
    const run = len - h0 - h1 || 1, round = Math.min(20, run / 3); // vertical curves at each end of the climb
    const zs = new Float32Array(n), pts = [], ground = new Float32Array(n), wet = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const s = (len * i) / (n - 1), p = G.polyAt(poly, cum, s);
      pts.push([p.x, p.y]);
      ground[i] = Tn.heightAt(p.x, p.y);
      wet[i] = ground[i] < sea + 0.4 ? 1 : 0;
      // a straight line between the holds, eased into and out of over `round` metres
      const u = s - h0;
      let f;
      if (u <= 0) f = 0;
      else if (u >= run) f = 1;
      else {
        const r = Math.min(round, run / 2), slope = 1 / (run - r);
        f = u < r ? (slope * u * u) / (2 * r) : u > run - r ? 1 - (slope * (run - u) * (run - u)) / (2 * r) : slope * (u - r / 2);
      }
      zs[i] = za + (zb - za) * f;
      if (wet[i] && force !== 'tunnel') zs[i] = Math.max(zs[i], sea + BRIDGE_CLEAR);
    }
    const kind = new Array(n);
    for (let i = 0; i < n; i++) {
      const d = zs[i] - ground[i];
      let k = 'ground';
      if (force === 'bridge') k = d > 0.3 || wet[i] ? 'bridge' : 'ground';
      else if (force === 'embankment') k = wet[i] ? 'bridge' : 'ground';
      else if (force === 'cut') k = d < -0.3 ? 'cut' : 'ground';
      else if (force === 'tunnel') k = d < -0.5 ? 'tunnel' : 'ground';
      else k = wet[i] || d > Lv.BRIDGE ? 'bridge' : d < -Lv.TUNNEL ? 'tunnel' : d < -Lv.CUT ? 'cut' : 'ground';
      kind[i] = k;
    }
    // no slivers: a tunnel shorter than three samples is an open cut, a lone bridge sample over
    // dry ground is an embankment
    for (let i = 0; i < n;) {
      let j = i;
      while (j < n && kind[j] === kind[i]) j++;
      if (kind[i] === 'tunnel' && j - i < 3) for (let k = i; k < j; k++) kind[k] = 'cut';
      if (kind[i] === 'bridge' && j - i < 2 && !wet[i]) kind[i] = 'ground';
      i = j;
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push({ x: pts[i][0], y: pts[i][1], z: zs[i] + (offset || 0), s: (len * i) / (n - 1), bridge: kind[i] === 'bridge', causeway: false, cut: kind[i] === 'cut', tunnel: kind[i] === 'tunnel', lev: zs[i] - ground[i] });
    }
    return out;
  }
  // How far back from each end a road shares ground with another street at its junction.
  function sharedGround(seg) {
    const d = R.dims(seg), edge = d.total / 2 + 1;
    return [0, 1].map((end) => {
      const far = Math.max(R.lineTrim(seg, end, edge, false), R.lineTrim(seg, end, -edge, false));
      return far > 8 ? far + 3 : 0; // a right-angle crossing is covered by the usual hold
    });
  }
  // Profile of a road segment: [{x, y, z, s, bridge}] every ~4 m.
  Tn.roadProfile = function (seg) {
    Tn.regrade();
    let p = grade.profiles.get(seg.id);
    if (!p) {
      p = profileOf(R.geo(seg).poly, 0, sharedGround(seg), R.dims(seg).total / 2, roadEnds(seg));
      const lv = R.type(seg).levee;
      if (lv && lv.height > 0) p = leveeOf(seg, p, lv.height);
      p = sunk(seg, p);
      grade.profiles.set(seg.id, p);
    }
    return p;
  };
  // A street with sidewalks runs ROAD_SINK below the ground beside it, so the curb stands up from
  // the road and the sidewalk's top (0.17 over the road) lies level with the lawns, drives and front
  // walks behind it, as on a real street. Each sample keeps how far it sank (`sink`: the grading
  // lays the ground that much above the road, view3d cuts the ground away over the street). Near a
  // junction with a road that has no sidewalk it comes back up to the ground over SINK_EASE metres,
  // so the two meet at one height. A street with no sidewalk stays on the ground.
  const ROAD_SINK = 0.15, SINK_EASE = 10;
  Tn.ROAD_SINK = ROAD_SINK;
  Tn.curbed = (seg) => R.dims(seg).sidewalk > 0;
  function sunk(seg, p) {
    if (!Tn.curbed(seg)) return p;
    const flush = (nodeId) => R.segsAt(nodeId).some((o) => o.id !== seg.id && !Tn.curbed(o));
    const fa = flush(seg.from), fb = flush(seg.to), len = p[p.length - 1].s || 1;
    return p.map((q) => {
      const k = ROAD_SINK * (fa ? smooth(q.s / SINK_EASE) : 1) * (fb ? smooth((len - q.s) / SINK_EASE) : 1);
      return Object.assign({}, q, { z: q.z - k, sink: k });
    });
  }
  // A levee (road type `levee: {height, slope}`, New Orleans): its crest rides `height` above the
  // ground all along, and where it meets a road that is not levee it ramps down to it (1 in 8).
  // The banks are the corridor's shoulder (regrade: height x slope wide).
  function leveeOf(seg, p, H) {
    const len = p[p.length - 1].s || 1, ramp = Math.min(H * 8, len / 2.2);
    const meets = (nodeId) => R.segsAt(nodeId).some((o) => o.id !== seg.id && !R.type(o).levee);
    const ta = meets(seg.from), tb = meets(seg.to);
    return p.map((q) => Object.assign({}, q, { z: q.z + H * (ta ? smooth(q.s / ramp) : 1) * (tb ? smooth((len - q.s) / ramp) : 1), levee: true }));
  }
  // how wide a road's graded shoulder is: a levee's banks, else a few mesh steps
  const shoulderOf = (s, step) => {
    const lv = R.type(s).levee;
    return lv && lv.height > 0 ? Math.max(2.5 * step, lv.height * (lv.slope || 3)) : 2.5 * step;
  };
  // A road's end heights, and whether it is raised or sunk anywhere (levels.js).
  function roadEnds(seg) {
    const Lv = MB.levels, a = R.node(seg.from), b = R.node(seg.to);
    if (!Lv || !a || !b || !Lv.leveled(seg)) return null;
    return { za: Tn.nodeHeight(a), zb: Tn.nodeHeight(b), lev: true, force: seg.structure || '' };
  }
  Tn.railProfile = function (seg) {
    Tn.regrade();
    const key = 'rail:' + seg.id;
    let p = grade.profiles.get(key);
    if (!p) grade.profiles.set(key, (p = profileOf(Rail.geo(seg).poly, 0, null, 0, railEnds(seg))));
    return p;
  };
  // Track's end heights, as roadEnds (levels.js: rail nodes carry `level` too since phase 3).
  function railEnds(seg) {
    const Lv = MB.levels, a = Rail.node(seg.from), b = Rail.node(seg.to);
    if (!Lv || !a || !b || !Lv.leveled(seg, Rail)) return null;
    return { za: Tn.nodeHeight(a), zb: Tn.nodeHeight(b), lev: true, force: seg.structure || '' };
  }
  // a node's road height: the ground there (lifted over water) plus its level (levels.js)
  Tn.nodeHeight = (n) => nodeHeight(n.x, n.y) + ((MB.levels && MB.levels.of(n)) || 0);

  // Press a corridor into the graded surface: flat across `half`, easing back to the painted
  // ground over `shoulder`. Bridge spans leave the ground alone.
  // X: the grid it works on, {G, W, D, A (painted heights), s (stride), ox, oy, c, range}: the base
  // (baseCtx) or a 2 m window round one detail tile.
  function corridor(prof, half, shoulder, drop, limit, X) {
    const Gd = X.G, Wt = X.W, Dn = X.D, Hh = X.A, S = X.s, c = X.c, reach0 = half + shoulder;
    for (let k = 0; k < prof.length - 1; k++) {
      const a = prof[k], b = prof[k + 1];
      // an open cut (levels.js) has walls: the ground drops to it over a short shoulder
      const cut = a.cut || b.cut, sh = cut ? Math.min(shoulder, c * 1.5) : shoulder, reach = cut ? half + sh : reach0;
      if ((a.bridge || a.causeway) && (b.bridge || b.causeway)) continue; // (a causeway's ground stays as stamped)
      if (a.tunnel || b.tunnel) continue; // the ground over a tunnel is left alone
      if ((a.bridge && b.tunnel) || (a.tunnel && b.bridge)) continue;
      const r = X.range([Math.min(a.x, b.x) - reach, Math.min(a.y, b.y) - reach, Math.max(a.x, b.x) + reach, Math.max(a.y, b.y) + reach]);
      if (!r) continue;
      const i0 = Math.max(r[0], limit[0]), j0 = Math.max(r[1], limit[1]), i1 = Math.min(r[2], limit[2]), j1 = Math.min(r[3], limit[3]);
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
      for (let j = j0; j <= j1; j++) {
        const wy = X.oy + j * c;
        for (let i = i0; i <= i1; i++) {
          const wx = X.ox + i * c;
          // Height follows the piece's own slope a little past its ends, so a cell beside a
          // joint gets the height of the road next to it, not of the joint.
          const tu = ((wx - a.x) * dx + (wy - a.y) * dy) / l2;
          if ((tu < -0.6 && k > 0) || (tu > 1.6 && k < prof.length - 2)) continue;
          const tc = U.clamp(tu, 0, 1), t = U.clamp(tu, -0.6, 1.6);
          const d = Math.hypot(wx - a.x - dx * tc, wy - a.y - dy * tc);
          if (d >= reach) continue;
          const w = d <= half ? 1 : 1 - smooth((d - half) / sh), o = j * S + i;
          // Where two corridors both claim a cell outright (roads side by side on a slope, or
          // closing on a junction), it goes to the road whose middle is nearer, so neither road
          // is buried under the other's bed.
          if (w < Wt[o] || (w === Wt[o] && d >= Dn[o])) continue;
          Wt[o] = w;
          Dn[o] = d;
          // (a sunk street, roadProfile: the ground lies level with its sidewalk's top, `sink` above
          // the road; the 3D view cuts it away over the street itself)
          const sk = (a.sink || 0) + ((b.sink || 0) - (a.sink || 0)) * t, lift = sk > 0 ? sk - drop * (1 - sk / ROAD_SINK) : -drop;
          Gd[o] = Hh[o] + (a.z + (b.z - a.z) * t + lift - Hh[o]) * w;
        }
      }
    }
  }
  // The outlines a building's pad lies level under: its own, and on a waterfront lot (js/shore-plan.js) its wings' too,
  // the ground falling away from them to the shore. padW: how much of the pad's height a point takes.
  // (a school's grounds, js/campus-plan.js: r.shore.levels lie level with it at r.shore.base; r.shore.flats, each
  // { poly, z, z1, m }, are graded after it to their own z, or from z at their first side to z1 at the one across; over: also
  // where the banks of the road beside it reach)
  Tn.padPolys = (r) => (r.shore && r.shore.campus ? [r.footprint, ...r.shore.levels] : r.shore && r.sections ? [r.footprint, ...r.sections.filter((s) => !(s.z > 0) && !s.structure && !s.detached).map((s) => s.footprint), ...(r.shore.level ? [r.shore.level] : [])] : r.home && r.home.level ? [r.footprint, r.home.level] : [r.footprint]); // (a home's dining by its back door, on a slope: js/home-plan.js)
  const padW = (ps, x, y, margin) => { let w = 0; for (const fp of ps) { if (G.pointInPoly(fp, x, y)) return 1; w = Math.max(w, 1 - smooth(MB.ref.ringDist(fp, x, y) / margin)); } return w; };
  const padBox = (r, m) => G.bbox(r.home && (r.home.level || r.home.flats) ? [...r.footprint, ...(r.home.level || []), ...(r.home.flats || []).flatMap((f) => f.poly)] : r.shore ? [...Tn.padPolys(r), ...(r.shore.flats || []).map((f) => f.poly)].flat() : r.footprint, m);
  const flatten = (r, Gd, Wt, N, ox, oy, c, lim) => {
    for (const f of (r.shore && r.shore.flats) || (r.home && r.home.flats) || []) {
      const bb = G.bbox(f.poly, f.m), [A, , B2, D2] = f.poly, vx = D2[0] - A[0], vy = D2[1] - A[1], l2 = vx * vx + vy * vy || 1; void B2;
      for (let j = Math.max(lim[1], Math.floor((bb[1] - oy) / c)); j <= Math.min(lim[3], Math.ceil((bb[3] - oy) / c)); j++) for (let i = Math.max(lim[0], Math.floor((bb[0] - ox) / c)); i <= Math.min(lim[2], Math.ceil((bb[2] - ox) / c)); i++) {
        const o = j * N + i; if (Wt[o] >= 1) continue; const x = ox + i * c, y = oy + j * c, w0 = padW([f.poly], x, y, f.m), w = f.over ? w0 : w0 * (1 - Wt[o]); if (w <= 0) continue;
        const t = f.z1 == null ? 0 : Math.max(0, Math.min(1, ((x - A[0]) * vx + (y - A[1]) * vy) / l2)); Gd[o] += (f.z + (f.z1 == null ? 0 : (f.z1 - f.z) * t) - 0.05 - Gd[o]) * w;
      }
    }
  };
  // Bring the graded surface up to date. Returns the world box that changed (null = nothing).
  // Terraced paddies (furniture.js farmyard, out.terraced: {poly, z}): the ground inside each
  // paddy levelled to its z, then lowered to at most z within `dil` of it (the ground's mesh
  // spacing and a half), so no triangle of the 3D ground pokes up through a terrace's water;
  // view3d draws each terrace flat with a riser round it down to the ground. Writes the window
  // X (G, W, s, ox, oy, c) within index range lim.
  function terraceFarms() {
    const F = MB.furniture, out = [];
    if (!F || !F.yard) return out;
    for (const b of D.list('buildings')) {
      if (MB.buildings.character(MB.buildings.type(b.buildingType)) !== 'paddy') continue;
      const y = F.yard(b);
      if (y && y.terraced && y.terraced.length) out.push(y.terraced);
    }
    return out;
  }
  const terraceBox = (ts) => { let bb = null; for (const t of ts) { const q = G.bbox(t.poly, 0); bb = bb ? [Math.min(bb[0], q[0]), Math.min(bb[1], q[1]), Math.max(bb[2], q[2]), Math.max(bb[3], q[3])] : q; } return bb; };
  function gradeTerraces(farms, X, lim, dil) {
    const Gd = X.G, Wt = X.W;
    const cells = (poly, pad, fn) => {
      const bb = G.bbox(poly, pad);
      const i0 = Math.max(lim[0], Math.ceil((bb[0] - X.ox) / X.c)), i1 = Math.min(lim[2], Math.floor((bb[2] - X.ox) / X.c));
      const j0 = Math.max(lim[1], Math.ceil((bb[1] - X.oy) / X.c)), j1 = Math.min(lim[3], Math.floor((bb[3] - X.oy) / X.c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const o = j * X.s + i;
        if (Wt[o] >= 0.5) continue; // (a road or track's own ground)
        fn(o, X.ox + i * X.c, X.oy + j * X.c);
      }
    };
    for (const ts of farms) for (const t of ts) cells(t.poly, 0, (o, x, y) => { if (G.pointInPoly(t.poly, x, y)) Gd[o] = t.z - 0.12; });
    for (const ts of farms) for (const t of ts) cells(t.poly, dil, (o, x, y) => { if (Gd[o] > t.z - 0.12 && (G.pointInPoly(t.poly, x, y) || MB.ref.ringDist(t.poly, x, y) < dil)) Gd[o] = t.z - 0.12; });
  }
  Tn.regrade = function () {
    if (!Tn.exists()) {
      // (no ground to grade, but the profiles still follow the roads: where they run, how wide)
      if (grade.stale) grade.profiles.clear();
      grade.stale = false;
      return null;
    }
    if (!grade.G) {
      grade.G = new Float32Array(N * N);
      grade.W = new Float32Array(N * N);
      grade.D = new Float32Array(N * N);
      grade.all = true;
      grade.stale = true;
    }
    if (!grade.stale) return null;
    grade.stale = false;
    let box = grade.all ? null : grade.dirty;
    grade.all = false;
    grade.dirty = null;
    grade.profiles.clear(); // profiles() below re-enter regrade(), which is now a no-op
    const c = meta.sampleMeters, step = c * Tn.MESH_STEP;
    // (a terraced farm reached at all is regraded whole: its terraces' levels read all of it)
    const farms = terraceFarms();
    if (box) for (const ts of farms) { const tb = terraceBox(ts); if (G.boxOverlap(tb, box)) box = [Math.min(box[0], tb[0]), Math.min(box[1], tb[1]), Math.max(box[2], tb[2]), Math.max(box[3], tb[3])]; }
    // regrade a padded region so corridors crossing its edge stay continuous
    const lim = box ? range(box, Math.ceil(60 / c)) : [0, 0, N - 1, N - 1];
    if (!lim) return null;
    for (let j = lim[1]; j <= lim[3]; j++) {
      const o = j * N + lim[0], e = j * N + lim[2] + 1;
      grade.G.set(H.subarray(o, e), o);
      grade.W.fill(0, o, e);
      grade.D.fill(1e9, o, e);
    }
    const limBox = boxOf(lim);
    const X = { G: grade.G, W: grade.W, D: grade.D, A: H, s: N, ox: meta.originX, oy: meta.originY, c, range };
    for (const s of D.list(R.SEGS)) {
      const g = R.geo(s), half = R.dims(s).total / 2, sh = shoulderOf(s, step);
      if (!G.boxOverlap(G.bbox(g.poly, half + 1.5 * step + sh), limBox)) continue;
      corridor(Tn.roadProfile(s), half + step, sh, 0.12, lim, X);
    }
    for (const s of D.list(Rail.SEGS)) {
      // (levels.js) raised and sunk track: corridor() leaves its bridges and tunnels alone and
      // gives its cuts a short shoulder, as for roads
      if (Rail.aerial(s)) continue; // a cable on towers leaves the ground as it is
      const g = Rail.geo(s), half = Rail.type(s.railType).width / 2 + 1;
      if (!G.boxOverlap(G.bbox(g.poly, half + 4 * step), limBox)) continue;
      corridor(Tn.railProfile(s), half + step, 2.5 * step, 0.3, lim, X);
    }
    // building pads: level ground under each footprint, at the height the lot meets the street
    const Gd = grade.G, Wt = grade.W;
    for (const b of D.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || fp.length < 3) continue;
      const bb = padBox(b.resolved, 2 * step), ps = Tn.padPolys(b.resolved);
      if (!G.boxOverlap(bb, limBox)) continue;
      let z = 0;
      for (const p of fp) z += sample(Gd, p[0], p[1]);
      z /= fp.length;
      const lot = D.get('lots', b.lot);
      if (lot && lot.front) z = Math.max(z, sample(Gd, (lot.front[0][0] + lot.front[1][0]) / 2, (lot.front[0][1] + lot.front[1][1]) / 2) + 0.1);
      z = Math.max(z, meta.seaLevel + 0.6); if (b.resolved.shore && b.resolved.shore.base != null) z = b.resolved.shore.base;
      // (a pad only partly in the part regraded: read again it would be measured on its own leveled ground, 5 cm under
      // itself, and sink at every regrade near by; what changed is at least 46 m off, so it stays where it is)
      if (box && grade.pads.has(b.id) && fp.some((p) => p[0] < limBox[0] || p[1] < limBox[1] || p[0] > limBox[2] || p[1] > limBox[3])) z = grade.pads.get(b.id);
      grade.pads.set(b.id, z);
      const r = range(bb);
      if (!r) continue;
      const margin = 2 * step;
      for (let j = Math.max(r[1], lim[1]); j <= Math.min(r[3], lim[3]); j++) {
        for (let i = Math.max(r[0], lim[0]); i <= Math.min(r[2], lim[2]); i++) {
          const o = j * N + i;
          if (Wt[o] >= 1) continue;
          const x = meta.originX + i * c, y = meta.originY + j * c;
          const w0 = padW(ps, x, y, margin), w = w0 >= 1 ? 1 : w0 * (1 - Wt[o]);
          if (w <= 0) continue;
          Gd[o] += (z - 0.05 - Gd[o]) * w;
        }
      }
      flatten(b.resolved, Gd, Wt, N, meta.originX, meta.originY, c, lim);
    }
    if (farms.length) gradeTerraces(farms, X, lim, 1.5 * step);
    if (detail()) regradeFine(limBox, farms);
    else if (gtiles.size) gtiles.clear();
    grade.version++;
    const out = box ? limBox : Tn.extent();
    grade.out = grade.out ? [Math.min(grade.out[0], out[0]), Math.min(grade.out[1], out[1]), Math.max(grade.out[2], out[2]), Math.max(grade.out[3], out[3])] : out;
    return out;
  };
  // The 2 m pass on a map with detail tiles: every tile in `limBox` that a road, track or
  // building reaches is graded again at 2 m in a window round it (wide enough for the footprints
  // and lot fronts it holds), and kept in gtiles where it differs from the painted ground.
  // Each pad's height comes from the ground with only the roads pressed in, so a building over a
  // tile edge gets the same pad in both tiles.
  function regradeFine(limBox, farms) {
    const step = FINE * Tn.MESH_STEP, TW = Tn.TILE, e = Tn.extent();
    const clip = [Math.max(limBox[0], e[0]), Math.max(limBox[1], e[1]), Math.min(limBox[2], e[2]), Math.min(limBox[3], e[3])];
    if (clip[0] > clip[2] || clip[1] > clip[3]) return;
    const kx0 = Math.floor(clip[0] / TW), ky0 = Math.floor(clip[1] / TW), kx1 = Math.floor(clip[2] / TW), ky1 = Math.floor(clip[3] / TW);
    // which tiles a corridor or pad reaches, by their boxes
    const want = new Map(); // tileKey -> buildings whose pads reach it
    const add = (bb, b) => {
      for (let ky = Math.max(ky0, Math.floor(bb[1] / TW)); ky <= Math.min(ky1, Math.floor(bb[3] / TW)); ky++) {
        for (let kx = Math.max(kx0, Math.floor(bb[0] / TW)); kx <= Math.min(kx1, Math.floor(bb[2] / TW)); kx++) {
          const k = tileKey(kx, ky);
          let wv = want.get(k);
          if (!wv) want.set(k, (wv = []));
          if (b) wv.push(b);
        }
      }
    };
    const roads = [], rails = [];
    for (const s of D.list(R.SEGS)) {
      const half = R.dims(s).total / 2, sh = shoulderOf(s, step), bb = G.bbox(R.geo(s).poly, half + 1.5 * step + sh);
      roads.push([s, half, bb, sh]);
      add(bb, null);
    }
    for (const s of D.list(Rail.SEGS)) {
      if (Rail.aerial(s)) continue;
      const half = Rail.type(s.railType).width / 2 + 1, bb = G.bbox(Rail.geo(s).poly, half + 4 * step);
      rails.push([s, half, bb]);
      add(bb, null);
    }
    for (const b of D.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (fp && fp.length >= 3) add(padBox(b.resolved, 2 * step), b);
    }
    const tfarms = (farms || []).map((ts) => [ts, G.bbox(terraceBox(ts), 2 * step)]);
    for (const [, bb] of tfarms) add(bb, null);
    // tiles nothing reaches any more go back to the painted ground
    for (const k of [...gtiles.keys()]) {
      const [kx, ky] = keyTile(k);
      if (kx >= kx0 && kx <= kx1 && ky >= ky0 && ky <= ky1 && !want.has(k)) gtiles.delete(k);
    }
    const padZ = new Map(); // building id -> pad height, this pass
    for (const [k, blds] of want) {
      const [kx, ky] = keyTile(k);
      let wb = [kx * TW, ky * TW, kx * TW + TW - FINE, ky * TW + TW - FINE];
      for (const b of blds) {
        wb = union(wb, padBox(b.resolved, 2 * step));
        const lot = D.get('lots', b.lot);
        if (lot && lot.front) wb = union(wb, G.bbox(lot.front, FINE));
      }
      const hw = win(wb, 1);
      if (!hw) continue;
      const n = hw.A.length, X = { G: hw.A.slice(), W: new Float32Array(n), D: new Float32Array(n).fill(1e9), A: hw.A, s: hw.s, ox: hw.ox, oy: hw.oy, c: FINE, range: hw.range };
      const lim = [0, 0, hw.W - 1, hw.Hn - 1];
      // every corridor reaching the window, so the pads' heights read the whole of the roads
      for (const [s, half, bb, sh] of roads) if (G.boxOverlap(bb, wb)) corridor(Tn.roadProfile(s), half + step, sh, 0.12, lim, X);
      for (const [s, half, bb] of rails) if (G.boxOverlap(bb, wb)) corridor(Tn.railProfile(s), half + step, 2.5 * step, 0.3, lim, X);
      const Gd = X.G, Wt = X.W;
      const at = (x, y) => {
        const fx = U.clamp((x - X.ox) / FINE, 0, hw.W - 1), fy = U.clamp((y - X.oy) / FINE, 0, hw.Hn - 1);
        const i = Math.min(hw.W - 2, Math.floor(fx)), j = Math.min(hw.Hn - 2, Math.floor(fy)), tx = fx - i, ty = fy - j, o = j * X.s + i;
        return (Gd[o] * (1 - tx) + Gd[o + 1] * tx) * (1 - ty) + (Gd[o + X.s] * (1 - tx) + Gd[o + X.s + 1] * tx) * ty;
      };
      for (const b of blds) {
        if (padZ.has(b.id)) continue;
        const fp = b.resolved.footprint;
        let z = 0;
        for (const p of fp) z += at(p[0], p[1]);
        z /= fp.length;
        const lot = D.get('lots', b.lot);
        if (lot && lot.front) z = Math.max(z, at((lot.front[0][0] + lot.front[1][0]) / 2, (lot.front[0][1] + lot.front[1][1]) / 2) + 0.1);
        padZ.set(b.id, b.resolved.shore && b.resolved.shore.base != null ? b.resolved.shore.base : Math.max(z, meta.seaLevel + 0.6));
      }
      const margin = 2 * step;
      for (const b of blds) {
        const ps = Tn.padPolys(b.resolved), z = padZ.get(b.id), r = hw.range(padBox(b.resolved, margin));
        if (!r) continue;
        for (let j = r[1]; j <= r[3]; j++) {
          for (let i = r[0]; i <= r[2]; i++) {
            const o = j * X.s + i;
            if (Wt[o] >= 1) continue;
            const x = X.ox + i * FINE, y = X.oy + j * FINE;
            const w0 = padW(ps, x, y, margin), w = w0 >= 1 ? 1 : w0 * (1 - Wt[o]);
            if (w <= 0) continue;
            Gd[o] += (z - 0.05 - Gd[o]) * w;
          }
        }
        flatten(b.resolved, Gd, Wt, X.s, X.ox, X.oy, FINE, r);
      }
      { const near = tfarms.filter(([, bb]) => G.boxOverlap(bb, wb)).map(([ts]) => ts); if (near.length) gradeTerraces(near, X, lim, 1.5 * step); }
      // keep the tile's own cells where they differ from the painted ground
      const t = new Float32Array(TS * TS);
      let differs = false;
      for (let j = 0; j < TS; j++) {
        const fj = ky * TS + j - hw.fj0;
        for (let i = 0; i < TS; i++) {
          const fi = kx * TS + i - hw.fi0;
          if (fi < 0 || fj < 0 || fi >= hw.W || fj >= hw.Hn) t[j * TS + i] = hget(kx * TS + i, ky * TS + j);
          else {
            const o = fj * X.s + fi;
            t[j * TS + i] = Gd[o];
            if (Gd[o] !== hw.A[o]) differs = true;
          }
        }
      }
      if (differs) gtiles.set(k, t);
      else gtiles.delete(k);
    }
    for (const [id, z] of padZ) grade.pads.set(id, z);
  }
  // graded height at detail sample (fi, fj): its graded tile's, else the painted ground's
  function gget(fi, fj) {
    const t = gtiles.get(tileKey(fi >> 7, fj >> 7));
    return t ? t[((fj & 127) << 7) | (fi & 127)] : hget(fi, fj);
  }
  Tn.gradeTileCount = () => gtiles.size;
  // For the 3D ground on a detail map: graded height at detail sample (fi, fj) (call Tn.regrade()
  // first), and the tiles that have 2 m ground of their own (painted or graded), as "ix,iy".
  Tn.groundFine = gget;
  Tn.fineTiles = () => {
    const out = new Set();
    for (const k of tiles.keys()) out.add(keyTile(k).join());
    for (const k of gtiles.keys()) out.add(keyTile(k).join());
    return out;
  };
  Tn.gradeVersion = () => grade.version;
  // The world box whose graded ground changed since this was last asked (null = nothing).
  Tn.takeGradeChanges = function () {
    Tn.regrade();
    const b = grade.out;
    grade.out = null;
    return b;
  };
  Tn.graded = () => (Tn.regrade(), grade.G);
  // Ground height with roads and building pads pressed in.
  Tn.groundAt = function (x, y) {
    if (!Tn.exists()) return BASE;
    Tn.regrade();
    if (!detail()) return sample(grade.G, x, y);
    const fi = Math.floor(x / FINE), fj = Math.floor(y / FINE), k = tileKey(fi >> 7, fj >> 7);
    if (k === tileKey((fi + 1) >> 7, (fj + 1) >> 7) && !gtiles.has(k)) return Tn.heightAt(x, y);
    return fineAt(gget, x, y);
  };
  Tn.padHeight = function (b) {
    if (!Tn.exists()) return BASE;
    Tn.regrade();
    const z = grade.pads.get(b.id);
    return z != null ? z : Tn.groundAt(b.resolved.footprint[0][0], b.resolved.footprint[0][1]);
  };
  Tn.BASE = BASE;
})();
