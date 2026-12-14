// The .mappy map file: one file that carries the whole map, so handing it to someone hands them
// everything. It is a plain zip (rename it .zip to look inside):
//   manifest.json        what the file is: format version, the map's version, name, when saved,
//                        what is inside, credits for any OpenStreetMap data in it
//   thumbnail.png        a small picture of the whole map, for a file browser or a start panel
//   map.json             the world (deflated), with big binary parts moved out to files of their own
//   terrain/heights.png  the 16-bit heightmap, as raw PNG bytes (in the world it is base64)
//   media/<hash>.<ext>   every picture the map refers to as "media:<hash>" (media.js): snapshot
//                        pictures and masks now, decals and textures later
//   refs/<card>/         each reference card's downloads, so it opens offline with no requests:
//                        raster.<ext> + raster.json (the tile mosaic), vector.json (street lines),
//                        osm/<piece>.json (OpenStreetMap buildings fetched for importing)
// See MAPPY_PLAN.md.
(function () {
  const MB = window.MB;
  const M = (MB.mappy = {});
  M.FORMAT = 1; // bump when a reader of an older format could not open the file
  M.EXT = '.mappy';
  M.MIME = 'application/x-mappy';
  M.MAX_BYTES = 1024 * 1024 * 1024; // refuse anything that would unpack bigger than this
  const enc = new TextEncoder(), dec = new TextDecoder();

  // ---- bytes ---------------------------------------------------------------------------------

  // These byte helpers are shared: terrain.js (heightmap PNG) and export.js (engine package zip)
  // use them too, so there is one copy of each.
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
  M.crc32 = crc32;
  // bytes (Uint8Array or Blob part) through a CompressionStream / DecompressionStream -> Uint8Array
  const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  M.through = through;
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
  // opts: {folder: put every path under this folder, type: the Blob's MIME type}.
  M.zip = async function (files, opts) {
    opts = opts || {};
    const folder = opts.folder ? opts.folder + '/' : '';
    const parts = [], central = [];
    let offset = 0;
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const f of files) {
      const name = enc.encode(folder + f.path), crc = crc32(f.data), size = f.data.length;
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
    return new Blob([...parts, ...central, end], { type: opts.type || M.MIME });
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

  // Zip entries are worked out once and re-used by every later save: a reference card's mosaic
  // is read from IndexedDB and turned into bytes only when it changes (M.forget, from store.js).
  const parts = new Map(); // refcache key -> [{path, data, deflate}] (empty: nothing cached yet)
  M.forget = (key) => parts.delete(key);
  const dataRefs = new Map(); // an older data: URL -> its media reference
  const name = (k) => encodeURIComponent(k);

  // Every picture the world refers to, and the older data: URLs to move into the media store.
  M.refsOf = (world) => {
    const refs = new Set();
    scan(world, refs, new Set());
    return refs;
  };
  function scan(v, refs, urls) {
    if (typeof v === 'string') {
      if (MB.media.isRef(v)) refs.add(v);
      else if (v.length > 512 && v.startsWith('data:image/')) urls.add(v);
    } else if (Array.isArray(v)) for (const x of v) scan(x, refs, urls);
    else if (v && typeof v === 'object') for (const k in v) scan(v[k], refs, urls);
  }
  // A small picture of the map for thumbnail.png: made again at most every couple of minutes, or
  // whenever asked fresh (Save as, Share copy).
  let thumb = null; // {bytes, at}
  const THUMB_EVERY = 120000;
  MB.doc.on('load', () => (thumb = null)); // another map: its own picture, never the last one's
  async function thumbnail(fresh) {
    if (!fresh && thumb && performance.now() - thumb.at < THUMB_EVERY) return thumb.bytes;
    try {
      if (!MB.mapview || !MB.mapview.render) return thumb ? thumb.bytes : null;
      const r = MB.mapview.render('all', 512);
      const blob = await new Promise((res) => r.canvas.toBlob(res, 'image/png'));
      if (blob) thumb = { bytes: new Uint8Array(await blob.arrayBuffer()), at: performance.now() };
    } catch (e) {
      console.warn('Map thumbnail failed', e);
    }
    return thumb ? thumb.bytes : null;
  }

  async function cardParts(card, keys, opts) {
    const id = card.id, out = [];
    const one = async (key, make) => {
      if (!parts.has(key)) {
        const rec = await MB.store.cacheGet(key).catch(() => null);
        parts.set(key, rec ? await make(rec) : []);
      }
      out.push(...parts.get(key));
      return parts.get(key).length > 0;
    };
    const base = 'refs/' + name(id) + '/';
    const imagery = opts.refImagery !== false;
    const raster = !imagery || await one(id + ':raster', async (rec) => {
      const ext = MB.media.extOf(rec.blob.type);
      return [{ path: base + 'raster.' + ext, data: new Uint8Array(await rec.blob.arrayBuffer()) }, { path: base + 'raster.json', data: enc.encode(JSON.stringify({ z: rec.z, type: rec.blob.type, file: 'raster.' + ext })) }];
    });
    const vector = !imagery || await one(id + ':vector', async (rec) => [{ path: base + 'vector.json', data: enc.encode(JSON.stringify(rec)), deflate: true }]);
    // only the pieces of the card's present clip (lotedit.js keys them by its bbox): an earlier
    // clip's pieces stay in the browser's cache but are no use to anyone opening the file
    const b2 = id + ':b2:' + (card.bbox || []).join() + ':';
    if (opts.refBuildings !== false) for (const k of keys) if (k.startsWith(b2)) await one(k, async (rec) => [{ path: base + 'osm/' + name(k.slice(id.length + 1)) + '.json', data: enc.encode(JSON.stringify(rec)), deflate: true }]);
    return { out, complete: raster && (vector || card.wMeters * card.hMeters > 400e6) };
  }

  // world -> Blob of a .mappy. The world itself is not changed. opts (Share copy leaves parts out):
  //   refImagery: false   leave out reference cards' imagery and street lines (they download
  //                       again wherever the file is opened, when online)
  //   refBuildings: false leave out the OpenStreetMap building pieces fetched for importing
  //   snapshots: false    leave out the snapshots (and their pictures)
  //   thumbnail: false    no thumbnail.png; 'fresh' draws it again now
  // The blob carries .summary: {bytes, cards, snapshots, pictures, osmPieces, left: [...]}.
  M.pack = async function (world, opts) {
    opts = opts || {};
    const w = Object.assign({}, world), files = [], missing = [], pending = [], left = [];
    if (opts.snapshots === false && (w.snapshots || []).length) {
      w.snapshots = [];
      left.push('snapshots');
    }
    if (opts.refImagery === false && (w.referenceCards || []).length) left.push('reference imagery');
    if (opts.refBuildings === false && (w.referenceCards || []).length) left.push('building pieces');
    // pictures: older data: URLs move into the media store; each picture is packed once
    const refs = new Set(), urls = new Set();
    scan(w, refs, urls);
    const swap = new Map();
    for (const u of urls) {
      if (!dataRefs.has(u)) dataRefs.set(u, await MB.media.putDataUrl(u));
      swap.set(u, dataRefs.get(u));
      refs.add(dataRefs.get(u));
    }
    for (const ref of refs) {
      const rec = await MB.media.get(ref);
      if (rec) files.push({ path: 'media/' + MB.media.hashOf(ref) + '.' + MB.media.extOf(rec.type), data: rec.bytes });
      else missing.push(ref);
    }
    // reference cards' downloads
    const cards = w.referenceCards || [];
    if (cards.length) {
      const keys = await MB.store.cacheKeys().catch(() => []);
      for (const c of cards) {
        const got = await cardParts(c, keys, opts);
        files.push(...got.out);
        if (!got.complete) pending.push(c.id);
      }
    }
    if (w.terrain && w.terrain.heightmapPng16) {
      files.push({ path: TERRAIN_PNG, data: M.fromBase64(w.terrain.heightmapPng16) });
      w.terrain = Object.assign({}, w.terrain, { heightmapPng16: null, heightmapFile: TERRAIN_PNG });
    }
    // 2 m detail tiles (maps over 2 km): one PNG each beside the heightmap
    if (w.terrain && w.terrain.detail && w.terrain.detail.tiles) {
      const tl = {};
      for (const [name, v] of Object.entries(w.terrain.detail.tiles)) {
        if (!v || !v.png16) continue;
        const path = 'terrain/detail/' + name.replace(',', '_') + '.png';
        files.push({ path, data: M.fromBase64(v.png16) });
        tl[name] = { file: path, min: v.min, max: v.max };
      }
      w.terrain = Object.assign({}, w.terrain, { detail: Object.assign({}, w.terrain.detail, { tiles: tl }) });
    }
    const thumbBytes = opts.thumbnail === false ? null : await thumbnail(opts.thumbnail === 'fresh');
    if (thumbBytes) files.push({ path: 'thumbnail.png', data: thumbBytes });
    const map = enc.encode(swap.size ? JSON.stringify(w, (k, v) => (typeof v === 'string' && swap.has(v) ? swap.get(v) : v)) : JSON.stringify(w));
    files.unshift({ path: 'map.json', data: map, deflate: true });
    const credits = [];
    if ((w.referenceCards || []).length) credits.push('Reference map imagery and street data © OpenStreetMap contributors (openstreetmap.org/copyright)');
    if (w.terrain) credits.push('Elevation from the Terrarium tiles (Mapzen / AWS Open Data), where stamped from real terrain');
    const manifest = {
      format: 'mappy', formatVersion: M.FORMAT, app: 'Open World Map Builder', mapVersion: w.version, name: (w.meta && w.meta.name) || '',
      saved: new Date().toISOString(), contents: files.map((f) => ({ path: f.path, bytes: f.data.length })), credits,
    };
    if (missing.length) manifest.missingMedia = missing; // pictures this browser did not have
    if (pending.length && opts.refImagery !== false) manifest.cardsStillLoading = pending; // packed on a later save
    if (left.length) manifest.leftOut = left; // a Share copy made lighter on purpose
    files.unshift({ path: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 1)) });
    const blob = await M.zip(files);
    blob.summary = {
      bytes: blob.size, cards: cards.length, snapshots: (w.snapshots || []).length, pictures: refs.size - missing.length,
      osmPieces: files.filter((f) => /^refs\/[^/]+\/osm\//.test(f.path)).length, left, stillLoading: opts.refImagery === false ? 0 : pending.length,
    };
    return blob;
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
    if (world.terrain && world.terrain.detail && world.terrain.detail.tiles) {
      const tl = {};
      for (const [name, v] of Object.entries(world.terrain.detail.tiles)) {
        const png = v && v.file ? files.get(v.file) : null;
        if (png) tl[name] = { png16: M.toBase64(png), min: v.min, max: v.max };
        else if (v && v.png16) tl[name] = v;
      }
      world.terrain.detail = Object.assign({}, world.terrain.detail, { tiles: tl });
    }
    return { world, manifest, files };
  };

  // Put a file's pictures and reference-card downloads where the app looks for them (IndexedDB),
  // before its map is loaded. Pictures whose bytes do not match their name are left out.
  M.restore = async function (files) {
    const S = MB.store;
    const cards = new Map(); // card id -> {path: bytes}
    for (const [path, data] of files) {
      let m = /^media\/([0-9a-f]{16,64})\.([a-z0-9]+)$/.exec(path);
      if (m) {
        await MB.media.putAs(m[1], MB.media.typeOfExt(m[2]), data);
        continue;
      }
      m = /^refs\/([^/]+)\/(.+)$/.exec(path);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (!cards.has(id)) cards.set(id, new Map());
        cards.get(id).set(m[2], data);
      }
    }
    const json = (b) => JSON.parse(dec.decode(b));
    for (const [id, f] of cards) {
      const put = (k, v) => {
        parts.delete(k);
        return S.cachePutQuiet(k, v);
      };
      try {
        if (f.has('raster.json')) {
          const r = json(f.get('raster.json')), bytes = f.get(r.file);
          if (bytes) await put(id + ':raster', { blob: new Blob([bytes], { type: r.type || 'image/webp' }), z: r.z });
        }
        if (f.has('vector.json')) await put(id + ':vector', json(f.get('vector.json')));
        for (const [p, b] of f) if (p.startsWith('osm/') && p.endsWith('.json')) await put(id + ':' + decodeURIComponent(p.slice(4, -5)), json(b));
      } catch (e) {
        console.warn('A reference card in this file could not be unpacked', id, e);
      }
    }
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
  M.sizeText = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB');
})();
