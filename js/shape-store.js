// What the furniture workers made, kept on this computer (js/furnish-worker.js): a piece's shape, a material's maps, a
// room's worked-out light, so that a place seen before, today or last week, is read back in place of made again.
//
//   const S = MB.shapeStore.open(urls)     urls: every file the making depends on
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
  SS.open = function (urls) {
    let dead = false, puts = 0;
    const ready = (async () => { const [db, print] = await Promise.all([opened(), printOf(urls)]); return { db, print }; })().catch(() => { dead = true; return null; });
    const S = { hits: 0, misses: 0 };
    S.get = async (key) => {
      const r = dead ? null : await ready;
      if (!r) return null;
      try {
        const k = r.print + (await short(key)), t = r.db.transaction(['made', 'used']), [v, u] = await Promise.all([done(t.objectStore('made').get(k)), done(t.objectStore('used').get(k))]);
        if (!v || !u) { S.misses++; return null; }
        S.hits++;
        if (Date.now() - u.at > DAY) r.db.transaction('used', 'readwrite').objectStore('used').put({ n: u.n, at: Date.now() }, k);
        return v;
      } catch (e) { dead = true; return null; }
    };
    // (await it: then it is copied, and what was given may be handed on. The writing itself goes on by itself)
    S.put = async (key, value, bytes) => {
      const r = dead ? null : await ready; // (ready by now: `get` was asked first)
      if (!r) return;
      try {
        const k = r.print + (await short(key)), t = r.db.transaction(['made', 'used'], 'readwrite', { durability: 'relaxed' });
        t.onabort = () => { dead = true; }; // (no room left: nothing more is kept)
        t.objectStore('made').put(value, k); t.objectStore('used').put({ n: bytes, at: Date.now() }, k);
        if (++puts % 400 === 1) setTimeout(() => tidy(r.db).catch(() => {}), 5000);
      } catch (e) { dead = true; }
    };
    return S;
  };
  // (everything kept thrown away)
  SS.clear = () => done(indexedDB.deleteDatabase(DB));
})();
