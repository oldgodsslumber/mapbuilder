// The media store: images and other blobs a map uses (snapshot pictures and building masks now;
// decals, custom textures and models later), kept in IndexedDB by the hash of their bytes. The
// world refers to one as "media:<hash>", so the same picture is stored once however often it is
// used, the world JSON stays small, and the .mappy carries each one as media/<hash>.<ext>.
(function () {
  const MB = window.MB;
  const S = MB.store, D = MB.doc;
  const Md = (MB.media = {});
  Md.PREFIX = 'media:';
  Md.isRef = (v) => typeof v === 'string' && /^media:[0-9a-f]{16,64}$/.test(v);
  Md.hashOf = (ref) => ref.slice(Md.PREFIX.length);
  const EXT = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'application/json': 'json' };
  Md.extOf = (type) => EXT[type] || 'bin';
  Md.typeOfExt = (ext) => Object.keys(EXT).find((t) => EXT[t] === ext) || 'application/octet-stream';

  // In-memory copies. Pictures are big, so a copy the open map no longer refers to is let go
  // (Md.release) and read from the store again if it is ever wanted. Only a copy the store is
  // known to have can go: one whose write failed (private mode, full disk) is the only copy.
  const held = new Map(); // hash -> {type, bytes}
  const urls = new Map(); // hash -> object URL (its Blob is a second copy of the bytes)
  const stored = new Set(); // hashes the store is known to have: written or read this session
  const seen = new Set(); // every hash this session has held, released or not (for prune)
  const hold = (h, rec) => {
    held.set(h, rec);
    seen.add(h);
  };

  // SHA-256 where the page is a secure context (it always is when served); a 64-bit FNV-1a otherwise
  async function hash(bytes) {
    if (window.crypto && crypto.subtle) {
      const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      return Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h1 = 0x811c9dc5, h2 = 0x01000193 ^ bytes.length;
    for (let i = 0; i < bytes.length; i++) {
      h1 = Math.imul(h1 ^ bytes[i], 16777619);
      h2 = Math.imul(h2 ^ bytes[i] ^ (i & 255), 2246822519);
    }
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }
  Md.hash = hash;

  // Store bytes (or a Blob) and get back their "media:<hash>" reference.
  Md.put = async function (data, type) {
    const bytes = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : data;
    type = type || (data instanceof Blob && data.type) || 'application/octet-stream';
    const h = await hash(bytes);
    if (!held.has(h)) {
      hold(h, { type, bytes });
      // released earlier but still stored: nothing to write
      if (!stored.has(h)) await S.mediaSet(h, { type, bytes, at: Date.now() }).then(() => stored.add(h), (e) => console.warn('Could not keep an image in this browser', e));
    }
    return Md.PREFIX + h;
  };
  // A canvas's picture as a PNG in the store.
  Md.putCanvas = async (canvas) => Md.put(await new Promise((res) => canvas.toBlob(res, 'image/png')), 'image/png');
  // A data: URL (how snapshots kept their pictures before) into the store.
  Md.putDataUrl = function (url) {
    const comma = url.indexOf(','), head = url.slice(5, comma), type = head.split(';')[0] || 'application/octet-stream';
    const bytes = /;base64$/.test(head) ? MB.mappy.fromBase64(url.slice(comma + 1)) : new TextEncoder().encode(decodeURIComponent(url.slice(comma + 1)));
    return Md.put(bytes, type);
  };
  // Unpacking a file: bytes said to have this hash. Kept only if they really do.
  Md.putAs = async function (h, type, bytes) {
    if ((await hash(bytes)) !== h) return false;
    hold(h, { type, bytes });
    await S.mediaSet(h, { type, bytes, at: Date.now() });
    stored.add(h);
    return true;
  };
  // Clear out of this browser the pictures the open map no longer uses (a deleted or retaken
  // snapshot's): run as a map loads, when the undo history is new. A picture stored in the last
  // day is kept whatever, and so is anything this session has held (even if since released from
  // memory): another tab may be using it.
  // Nothing is lost for good: every .mappy carries its own pictures.
  Md.prune = async function (world) {
    const used = MB.mappy.refsOf(world), day = Date.now() - 864e5;
    let gone = 0;
    try {
      for (const h of await S.mediaKeys()) {
        if (used.has(Md.PREFIX + h) || seen.has(h)) continue;
        const rec = await S.mediaGet(h).catch(() => null);
        if (rec && rec.at > day) continue;
        await S.mediaDel(h);
        gone++;
      }
    } catch (e) {
      console.warn('Could not tidy the stored pictures', e);
    }
    return gone;
  };
  // ref -> {type, bytes} or null when this browser does not have it
  Md.get = async function (ref) {
    const h = Md.isRef(ref) ? Md.hashOf(ref) : ref;
    if (held.has(h)) return held.get(h);
    const rec = await S.mediaGet(h).catch(() => null);
    if (rec) {
      hold(h, rec);
      stored.add(h);
    }
    return rec || null;
  };
  // Something an <img> can show: a media reference becomes an object URL; anything else (an older
  // data: URL) is returned as it is. null when the picture is missing.
  Md.url = async function (src) {
    if (!Md.isRef(src)) return src;
    const h = Md.hashOf(src);
    if (urls.has(h)) return urls.get(h);
    const rec = await Md.get(src);
    if (!rec) return null;
    const u = URL.createObjectURL(new Blob([rec.bytes], { type: rec.type }));
    urls.set(h, u);
    return u;
  };

  // Let go of the in-memory copies neither the open map nor its undo history refers to. Memory
  // only: the store is never touched (another tab of the app may share it), so anything let go
  // can be read again.
  Md.release = function () {
    const used = MB.mappy.refsOf(D.world);
    // a deleted snapshot comes back on undo: its pictures stay until the history lets it go
    for (const r of MB.mappy.refsOf(D.historyOps().map((op) => [op.obj, op.items, op.before, op.after]))) used.add(r);
    let bytes = 0, copies = 0;
    for (const [h, rec] of held) {
      if (used.has(Md.PREFIX + h) || !stored.has(h)) continue;
      held.delete(h);
      bytes += (rec.bytes && rec.bytes.byteLength) || 0;
      copies++;
    }
    for (const [h, u] of urls) {
      if (used.has(Md.PREFIX + h)) continue;
      URL.revokeObjectURL(u); // its <img> has loaded already; a fresh one gets a new URL
      urls.delete(h);
      copies++;
    }
    return { copies, bytes };
  };
  // What is in memory now, for checks: {held, urls, bytes}.
  Md.memory = () => ({ held: held.size, urls: urls.size, bytes: [...held.values()].reduce((s, r) => s + ((r.bytes && r.bytes.byteLength) || 0), 0) });
  // Another map: none of the last one's pictures need stay. After an edit (a snapshot deleted or
  // retaken) a little later, so a burst of edits scans the world once.
  D.on('load', () => Md.release());
  const later = MB.util.debounce(() => Md.release(), 3000);
  D.on('change', (e) => {
    if (e.kind !== 'load' && (held.size || urls.size)) later();
  });
})();
