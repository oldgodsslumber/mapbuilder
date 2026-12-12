// The .mappy map file: one file that carries the whole map, so handing it to someone hands them
// everything. It is a plain zip (rename it .zip to look inside):
//   manifest.json        what the file is: format version, the map's version, name, when saved,
//                        what is inside, credits for any OpenStreetMap data in it
//   map.json             the world (deflated), with big binary parts moved out to files of their own
//   terrain/heights.png  the 16-bit heightmap, as raw PNG bytes (in the world it is base64)
// Later phases add media/ (images by content hash: snapshots, decals) and refs/ (reference cards'
// imagery and street lines). See MAPPY_PLAN.md.
(function () {
  const MB = window.MB;
  const M = (MB.mappy = {});
  M.FORMAT = 1; // bump when a reader of an older format could not open the file
  M.EXT = '.mappy';
  M.MIME = 'application/x-mappy';
  M.MAX_BYTES = 1024 * 1024 * 1024; // refuse anything that would unpack bigger than this
  const enc = new TextEncoder(), dec = new TextDecoder();

  // ---- bytes ---------------------------------------------------------------------------------

  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable[n] = c >>> 0;
      }
    }
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const deflate = (bytes) => through(bytes, new CompressionStream('deflate-raw'));
  const inflate = (bytes) => through(bytes, new DecompressionStream('deflate-raw'));
  M.toBase64 = function (bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  M.fromBase64 = function (str) {
    const s = atob(str), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };

  // ---- zip -----------------------------------------------------------------------------------

  // files: [{path, data: Uint8Array, deflate}] -> Blob. A file asked to be deflated is stored
  // deflated only when that makes it smaller; images and PNGs are stored as they are.
  M.zip = async function (files) {
    const parts = [], central = [];
    let offset = 0;
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const f of files) {
      const name = enc.encode(f.path), crc = crc32(f.data), size = f.data.length;
      let body = f.data, method = 0;
      if (f.deflate && size > 64) {
        const z = await deflate(f.data);
        if (z.length < size) {
          body = z;
          method = 8;
        }
      }
      const head = (sig, n) => {
        const v = new DataView(new ArrayBuffer(n));
        v.setUint32(0, sig, true);
        return v;
      };
      const lh = head(0x04034b50, 30);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true); // names are UTF-8
      lh.setUint16(8, method, true);
      lh.setUint16(10, time, true);
      lh.setUint16(12, date, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, body.length, true);
      lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true);
      parts.push(lh, name, body);
      const ch = head(0x02014b50, 46);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, method, true);
      ch.setUint16(12, time, true);
      ch.setUint16(14, date, true);
      ch.setUint32(16, crc, true);
      ch.setUint32(20, body.length, true);
      ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(ch, name);
      offset += 30 + name.length + body.length;
    }
    let csize = 0;
    for (const c of central) csize += c.byteLength;
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, csize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: M.MIME });
  };

  // bytes (Uint8Array of a whole zip) -> Map(path -> Uint8Array). Reads stored and deflated
  // entries; checks every entry's CRC; skips folders and any name that tries to climb out.
  M.unzip = async function (bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
      if (v.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error('not a .mappy file (no zip directory found)');
    const count = v.getUint16(eocd + 10, true);
    let p = v.getUint32(eocd + 16, true);
    const out = new Map();
    let total = 0;
    for (let k = 0; k < count; k++) {
      if (p + 46 > bytes.length || v.getUint32(p, true) !== 0x02014b50) throw new Error('the file is damaged (bad zip directory)');
      const method = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), csize = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true);
      const nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = dec.decode(bytes.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (name.endsWith('/') || name.startsWith('/') || name.split('/').includes('..')) continue;
      if (csize === 0xffffffff || size === 0xffffffff) throw new Error('the file is too large to open');
      if ((total += size) > M.MAX_BYTES) throw new Error('the file unpacks to more than 1 GB');
      if (v.getUint32(lo, true) !== 0x04034b50) throw new Error('the file is damaged (bad entry for ' + name + ')');
      const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
      const raw = bytes.subarray(start, start + csize);
      const data = method === 0 ? raw.slice() : method === 8 ? await inflate(raw) : null;
      if (!data) throw new Error('unsupported compression in ' + name);
      if (data.length !== size || crc32(data) !== crc) throw new Error('the file is damaged (' + name + ' does not check out)');
      out.set(name, data);
    }
    return out;
  };
  M.isZip = (bytes) => bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

  // ---- pack and unpack -----------------------------------------------------------------------

  const TERRAIN_PNG = 'terrain/heights.png';
  // world -> Blob of a .mappy. The world itself is not changed.
  M.pack = async function (world) {
    const w = Object.assign({}, world), files = [];
    if (w.terrain && w.terrain.heightmapPng16) {
      files.push({ path: TERRAIN_PNG, data: M.fromBase64(w.terrain.heightmapPng16) });
      w.terrain = Object.assign({}, w.terrain, { heightmapPng16: null, heightmapFile: TERRAIN_PNG });
    }
    const map = enc.encode(JSON.stringify(w));
    files.unshift({ path: 'map.json', data: map, deflate: true });
    const credits = [];
    if ((w.referenceCards || []).length) credits.push('Reference map imagery and street data © OpenStreetMap contributors (openstreetmap.org/copyright)');
    if (w.terrain) credits.push('Elevation from the Terrarium tiles (Mapzen / AWS Open Data), where stamped from real terrain');
    const manifest = {
      format: 'mappy', formatVersion: M.FORMAT, app: 'Open World Map Builder', mapVersion: w.version, name: (w.meta && w.meta.name) || '',
      saved: new Date().toISOString(), contents: files.map((f) => ({ path: f.path, bytes: f.data.length })), credits,
    };
    files.unshift({ path: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 1)) });
    return M.zip(files);
  };

  // bytes of a .mappy -> {world, manifest}. Throws an Error with a reason a person can read.
  M.unpack = async function (bytes) {
    const files = await M.unzip(bytes);
    const mf = files.get('manifest.json'), map = files.get('map.json');
    if (!mf || !map) throw new Error('this zip is not a .mappy map (no manifest.json or map.json)');
    let manifest, world;
    try {
      manifest = JSON.parse(dec.decode(mf));
      world = JSON.parse(dec.decode(map));
    } catch (e) {
      throw new Error('the map inside the file is damaged (' + e.message + ')');
    }
    if (manifest.format !== 'mappy') throw new Error('this zip is not a .mappy map');
    if ((manifest.formatVersion | 0) > M.FORMAT) throw new Error('it was saved by a newer version of Map Builder (file format ' + manifest.formatVersion + '); reload or update the app to open it');
    if (world.terrain && world.terrain.heightmapFile) {
      const png = files.get(world.terrain.heightmapFile);
      world.terrain = Object.assign({}, world.terrain, { heightmapPng16: png ? M.toBase64(png) : null });
      delete world.terrain.heightmapFile;
    }
    return { world, manifest, files };
  };

  // A picked file (.mappy, or an older .json world) -> {world, kind: 'mappy' | 'json'}.
  M.read = async function (file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (M.isZip(bytes)) return Object.assign(await M.unpack(bytes), { kind: 'mappy' });
    let world;
    try {
      world = JSON.parse(dec.decode(bytes));
    } catch (e) {
      throw new Error('it is neither a .mappy map nor a world .json');
    }
    return { world, kind: 'json' };
  };
  M.isLegacyName = (name) => /\.json$/i.test(name || '');
})();
