// The media store: images and other blobs a map uses (snapshot pictures and building masks now;
// decals, custom textures and models later), kept in IndexedDB by the hash of their bytes. The
// world refers to one as "media:<hash>", so the same picture is stored once however often it is
// used, the world JSON stays small, and the .mappy carries each one as media/<hash>.<ext>.
(function () {
  const MB = window.MB;
  const S = MB.store;
  const Md = (MB.media = {});
  Md.PREFIX = 'media:';
  Md.isRef = (v) => typeof v === 'string' && /^media:[0-9a-f]{16,64}$/.test(v);
  Md.hashOf = (ref) => ref.slice(Md.PREFIX.length);
  const EXT = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'application/json': 'json' };
  Md.extOf = (type) => EXT[type] || 'bin';
  Md.typeOfExt = (ext) => Object.keys(EXT).find((t) => EXT[t] === ext) || 'application/octet-stream';

  const held = new Map(); // hash -> {type, bytes}: what this session has put or read
  const urls = new Map(); // hash -> object URL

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
      held.set(h, { type, bytes });
      await S.mediaSet(h, { type, bytes, at: Date.now() }).catch((e) => console.warn('Could not keep an image in this browser', e));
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
    held.set(h, { type, bytes });
    await S.mediaSet(h, { type, bytes, at: Date.now() });
    return true;
  };
  // Clear out of this browser the pictures the open map no longer uses (a deleted or retaken
  // snapshot's): run as a map loads, when the undo history is new. A picture stored in the last
  // day is kept whatever, and so is anything this session holds: another tab may be using it.
  // Nothing is lost for good: every .mappy carries its own pictures.
  Md.prune = async function (world) {
    const used = MB.mappy.refsOf(world), day = Date.now() - 864e5;
    let gone = 0;
    try {
      for (const h of await S.mediaKeys()) {
        if (used.has(Md.PREFIX + h) || held.has(h)) continue;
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
    if (rec) held.set(h, rec);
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
})();
