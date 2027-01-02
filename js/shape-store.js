// What the furniture workers made, kept on this computer (js/furnish-worker.js): a piece's shape, a material's maps, a
// room's worked-out light, so that a place seen before, today or last week, is read back in place of made again.
//
//   const S = MB.shapeStore.open(urls)     urls: every file the making depends on, or their print (js/furnish-kit.js; null: nothing kept)
//   await S.get(key) -> what was kept, or null     S.put(key, value, bytes)     (awaited before its buffers are handed on)
//
// A kept thing is good for exactly the files it was made by: its key starts with a print of their text, never with the
// build's stamp alone (a file changed while working on the app keeps its stamp). Nothing of a map is in it, and it can be
// thrown away at any time: whatever is missing is made again. No storage (a private window, a full disk): made, as ever.
(function () {
  const MB = self.MB = self.MB || {};
  const DB = 'mapbuilder-shapes', CAP = 600e6, LEAVE = 450e6, DAY = 864e5; // bytes: past CAP the longest unused go, down to LEAVE
  const done = (rq) => new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
  async function printOf(urls) {
    const texts = await Promise.all(urls.map(async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.arrayBuffer(); }));
    const one = await Promise.all(texts.map((t) => crypto.subtle.digest('SHA-256', t))), all = new Uint8Array(one.length * 32);
    one.forEach((h, i) => all.set(new Uint8Array(h), i * 32));
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', all))].slice(0, 9).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function opened() {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => { rq.result.createObjectStore('made'); rq.result.createObjectStore('used').createIndex('at', 'at'); };
    const db = await done(rq);
    db.onversionchange = () => db.close();
    return db;
  }
  // (the longest unused let go: read from the small records, never the things themselves)
  async function tidy(db) {
    const used = db.transaction('used').objectStore('used'), [keys, recs] = await Promise.all([done(used.getAllKeys()), done(used.getAll())]);
    let sum = recs.reduce((a, r) => a + r.n, 0);
    if (sum < CAP) return;
    const old = keys.map((k, i) => [k, recs[i]]).sort((a, b) => a[1].at - b[1].at), t = db.transaction(['made', 'used'], 'readwrite');
    for (const [k, r] of old) { if (sum < LEAVE) break; t.objectStore('made').delete(k); t.objectStore('used').delete(k); sum -= r.n; }
  }
  // (a long key, a whole room's lamps and furniture: its print)
  const short = async (k) => (k.length < 300 ? k : k[0] + '#' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)))].map((b) => b.toString(16).padStart(2, '0')).join(''));
  const SS = (MB.shapeStore = {});
  // Making never waits for the disk: what is kept is known by its keys, read once (a thing not among them is not looked
  // for), and what was made is written a moment after the last of the work, or once FULL bytes are waiting. The other
  // workers hear of it then.
  const QUIET = 1200, FULL = 48e6;
  SS.open = function (urls) {
    let dead = false, wait = [], size = 0, timer = 0, busy = false;
    const have = new Set(), line = typeof BroadcastChannel === 'function' ? new BroadcastChannel(DB) : null;
    if (line) line.onmessage = (e) => { for (const k of e.data) have.add(k); };
    const ready = (async () => {
      if (!urls) throw new Error('no print');
      const [db, print] = await Promise.all([opened(), typeof urls === 'string' ? urls : printOf(urls)]);
      for (const k of await done(db.transaction('used').objectStore('used').getAllKeys(IDBKeyRange.bound(print, print + '\uffff')))) have.add(k);
      setTimeout(() => tidy(db).catch(() => {}), 30000);
      return { db, print };
    })().catch(() => { dead = true; return null; });
    async function write(r) {
      if (busy || dead || !wait.length) return;
      const l = wait; wait = []; size = 0; busy = true;
      try {
        const t = r.db.transaction(['made', 'used'], 'readwrite', { durability: 'relaxed' }), at = Date.now();
        for (const [k, v, n] of l) { t.objectStore('made').put(v, k); t.objectStore('used').put({ n, at }, k); }
        await new Promise((res, rej) => { t.oncomplete = res; t.onabort = () => rej(t.error); });
        for (const q of l) have.add(q[0]);
        if (line) line.postMessage(l.map((q) => q[0]));
      } catch (e) { dead = true; } // (no room left: nothing more is kept)
      busy = false;
      if (wait.length) later(r);
    }
    const later = (r) => { clearTimeout(timer); timer = setTimeout(() => write(r), size > FULL ? 0 : QUIET); };
    const S = {};
    S.get = async (key) => {
      const r = dead ? null : await ready;
      if (!r) return null;
      if (wait.length) later(r); // (still at work)
      try {
        const k = r.print + (await short(key)), own = wait.find((q) => q[0] === k);
        if (own) return structuredClone(own[1]);
        if (!have.has(k)) return null;
        const t = r.db.transaction(['made', 'used']), [v, u] = await Promise.all([done(t.objectStore('made').get(k)), done(t.objectStore('used').get(k))]);
        if (!v || !u) { have.delete(k); return null; }
        if (Date.now() - u.at > DAY) r.db.transaction('used', 'readwrite').objectStore('used').put({ n: u.n, at: Date.now() }, k);
        return v;
      } catch (e) { dead = true; return null; }
    };
    // (await it: then it is copied, and what was given may be handed on)
    S.put = async (key, value, bytes) => {
      const r = dead ? null : await ready;
      if (!r) return;
      wait.push([r.print + (await short(key)), structuredClone(value), bytes]); size += bytes;
      later(r);
    };
    return S;
  };
  // (everything kept thrown away)
  SS.clear = () => done(indexedDB.deleteDatabase(DB));
})();
