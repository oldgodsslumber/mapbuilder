// Saving and loading. The project file on disk is the save: a .mappy (mappy.js), which carries the
// whole map so it can be handed to someone as one file. After the first Save every change is
// written to that file automatically. Older .json world files still open; they are never written
// to: the next Save makes a .mappy beside them. A copy of the current world is also kept in IndexedDB as a
// draft, so nothing is lost before the first Save or while the browser is waiting for permission.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc;
  const S = (MB.store = {});
  const FILE_DEBOUNCE = 2000, DRAFT_DEBOUNCE = 600;
  const HAS_FS = 'showSaveFilePicker' in window;

  // ---- IndexedDB -----------------------------------------------------------------------------

  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        // v2 adds `media`: images and other blobs by content hash (media.js)
        const rq = indexedDB.open('mapbuilder', 2);
        rq.onupgradeneeded = () => {
          for (const name of ['kv', 'refcache', 'media']) if (!rq.result.objectStoreNames.contains(name)) rq.result.createObjectStore(name);
        };
        rq.onsuccess = () => res(rq.result);
        rq.onerror = () => rej(rq.error);
      });
    }
    return dbp;
  }
  function idb(store, mode, fn) {
    return db().then(
      (d) =>
        new Promise((res, rej) => {
          const t = d.transaction(store, mode);
          const rq = fn(t.objectStore(store));
          t.oncomplete = () => res(rq && rq.result);
          t.onerror = () => rej(t.error);
          t.onabort = () => rej(t.error);
        })
    );
  }
  S.kvGet = (k) => idb('kv', 'readonly', (s) => s.get(k));
  S.kvSet = (k, v) => idb('kv', 'readwrite', (s) => s.put(v, k));
  S.kvDel = (k) => idb('kv', 'readwrite', (s) => s.delete(k));
  S.cacheGet = (k) => idb('refcache', 'readonly', (s) => s.get(k));
  S.cacheKeys = () => idb('refcache', 'readonly', (s) => s.getAllKeys());
  // A reference card's imagery, street lines or building pieces are packed into the .mappy
  // (mappy.js): when one arrives or changes, the file is written again so it carries them.
  const cardData = (k) => typeof k === 'string' && !k.startsWith('dem:');
  S.cacheSet = (k, v) => idb('refcache', 'readwrite', (s) => s.put(v, k)).then((r) => {
    if (MB.mappy) MB.mappy.forget(k);
    if (cardData(k)) refsChanged();
    return r;
  });
  S.cacheDel = (k) => idb('refcache', 'readwrite', (s) => s.delete(k)).then((r) => {
    if (MB.mappy) MB.mappy.forget(k);
    return r;
  });
  S.cachePutQuiet = (k, v) => idb('refcache', 'readwrite', (s) => s.put(v, k)); // unpacking a file: no save
  S.mediaGet = (k) => idb('media', 'readonly', (s) => s.get(k));
  S.mediaSet = (k, v) => idb('media', 'readwrite', (s) => s.put(v, k));
  S.mediaKeys = () => idb('media', 'readonly', (s) => s.getAllKeys());
  S.mediaDel = (k) => idb('media', 'readwrite', (s) => s.delete(k));
  const prune = () => MB.media && MB.media.prune(D.world);

  // ---- state ---------------------------------------------------------------------------------

  // status: draft | saved | pending | saving | needs-permission | legacy (an old .json is open:
  // Save makes a .mappy) | error
  // summary: what the last write put in the file (mappy.js pack), for the status bar
  S.state = { handle: null, fileName: null, status: 'draft', savedAt: null, error: null, summary: null };
  function setStatus(status, extra) {
    Object.assign(S.state, { status }, extra || {});
    MB.bus.emit('store');
  }

  let ready = false; // ignore the change events fired while the first world loads
  let writing = false, writeAgain = false;

  const saveDraft = U.debounce(() => {
    S.kvSet('draft', D.world).catch((e) => console.warn('Draft save failed', e));
  }, DRAFT_DEBOUNCE);
  const saveFile = U.debounce(() => writeFile(), FILE_DEBOUNCE);

  let freshThumb = false; // the next write draws the thumbnail again (Save as)
  async function writeFile() {
    const h = S.state.handle;
    if (!h || S.state.status === 'needs-permission') return;
    if (MB.mappy.isLegacyName(h.name)) return setStatus('legacy'); // never write a .mappy into an old .json
    if (writing) {
      writeAgain = true;
      return;
    }
    writing = true;
    setStatus('saving');
    try {
      const blob = await MB.mappy.pack(D.world, freshThumb ? { thumbnail: 'fresh' } : null);
      freshThumb = false;
      const w = await h.createWritable();
      await w.write(blob);
      await w.close();
      // another file (or a new map) may have been opened while this one was writing: its status is not ours
      if (S.state.handle === h) setStatus(writeAgain ? 'pending' : 'saved', { savedAt: new Date(), error: null, summary: blob.summary });
    } catch (e) {
      console.warn('File save failed', e);
      if (S.state.handle === h) {
        if (e && e.name === 'NotAllowedError') setStatus('needs-permission');
        else setStatus('error', { error: String((e && e.message) || e) });
      }
    }
    writing = false;
    if (writeAgain) {
      writeAgain = false;
      writeFile();
    }
  }

  D.on('change', (c) => {
    if (!ready || c.kind === 'load') return;
    saveDraft();
    if (S.state.handle && S.state.status !== 'needs-permission' && !MB.mappy.isLegacyName(S.state.handle.name)) {
      setStatus('pending');
      saveFile();
    }
  });

  function refsChanged() {
    const h = S.state.handle;
    if (!ready || !h || S.state.status === 'needs-permission' || MB.mappy.isLegacyName(h.name)) return;
    setStatus('pending');
    saveFile();
  }

  function flush() {
    saveDraft.flush();
    saveFile.flush();
  }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });

  // ---- startup -------------------------------------------------------------------------------

  S.init = async function () {
    let draft = null, handle = null;
    try {
      draft = await S.kvGet('draft');
      handle = await S.kvGet('handle');
    } catch (e) {
      console.warn('IndexedDB unavailable', e);
    }
    let world = null;
    if (draft) {
      try {
        world = D.migrate(draft);
      } catch (e) {
        console.warn('Stored draft could not be opened', e);
      }
    }
    if (world) await MB.lotBake.open(world), await MB.shapeBake.open(world);
    D.load(world || D.newWorld());
    if (handle && world) {
      S.state.handle = handle;
      S.state.fileName = handle.name;
      let perm = 'prompt';
      try {
        perm = await handle.queryPermission({ mode: 'readwrite' });
      } catch (e) {}
      // The draft is always at least as new as the file, so bring the file up to date if allowed.
      // (An old .json is left alone: the next Save makes a .mappy.)
      if (MB.mappy.isLegacyName(handle.name)) setStatus('legacy');
      else if (perm === 'granted') {
        setStatus('pending');
        saveFile();
      } else setStatus('needs-permission');
    } else setStatus('draft');
    ready = true;
    setTimeout(prune, 5000); // once the map is up: pictures a deleted snapshot left behind
  };

  // ---- commands ------------------------------------------------------------------------------

  const SAVE_TYPES = [{ description: 'Map Builder map', accept: { [MB.mappy.MIME]: [MB.mappy.EXT] } }];
  const OPEN_TYPES = [{ description: 'Map Builder map (.mappy, or an older .json)', accept: { [MB.mappy.MIME]: [MB.mappy.EXT], 'application/json': ['.json'] } }];
  const safeName = () => (D.world.meta.name || 'world').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'world';
  // Save as from an old .json: offer its name, as a .mappy beside it
  const suggested = () => (S.state.status === 'legacy' && S.state.fileName ? S.state.fileName.replace(/\.json$/i, '') : safeName()) + MB.mappy.EXT;

  S.regrant = async function () {
    const h = S.state.handle;
    if (!h) return;
    const perm = await h.requestPermission({ mode: 'readwrite' });
    if (perm === 'granted') {
      setStatus('pending');
      await writeFile();
    }
  };

  S.saveAs = async function () {
    if (!HAS_FS) return S.download();
    let h;
    try {
      const opts = { suggestedName: suggested(), types: SAVE_TYPES };
      if (S.state.handle) opts.startIn = S.state.handle; // beside the file that is open
      try {
        h = await window.showSaveFilePicker(opts);
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        delete opts.startIn;
        h = await window.showSaveFilePicker(opts);
      }
    } catch (e) {
      return; // picker dismissed
    }
    await S.attach(h);
  };
  // Make `handle` the project file and write the current world to it.
  S.attach = async function (h) {
    S.state.handle = h;
    S.state.fileName = h.name;
    await S.kvSet('handle', h).catch(() => {});
    setStatus('pending', { summary: null });
    freshThumb = true;
    await writeFile();
  };

  // Share copy: a standalone .mappy to hand to someone. It is not the working file: saving goes
  // on to the open file as before. opts as mappy.js pack. Resolves to the summary, or null.
  S.shareCopy = async function (opts) {
    const o = Object.assign({ thumbnail: 'fresh' }, opts || {});
    const name = safeName() + ' (share)' + MB.mappy.EXT;
    if (!HAS_FS) {
      const blob = await MB.mappy.pack(D.world, o);
      const a = U.h('a', { href: URL.createObjectURL(blob), download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return blob.summary;
    }
    let h;
    const pick = { suggestedName: name, types: SAVE_TYPES };
    if (S.state.handle) pick.startIn = S.state.handle;
    try {
      try {
        h = await window.showSaveFilePicker(pick);
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        delete pick.startIn;
        h = await window.showSaveFilePicker(pick);
      }
    } catch (e) {
      return null; // picker dismissed
    }
    if (S.state.handle && (await S.state.handle.isSameEntry(h).catch(() => false))) {
      MB.ui.toast('That is the open map file. Pick another name for the share copy.', 'warn');
      return null;
    }
    const blob = await MB.mappy.pack(D.world, o);
    const w = await h.createWritable();
    await w.write(blob);
    await w.close();
    return Object.assign({ fileName: h.name }, blob.summary);
  };

  S.open = async function () {
    let file, h = null;
    if (HAS_FS) {
      try {
        [h] = await window.showOpenFilePicker({ types: OPEN_TYPES });
      } catch (e) {
        return;
      }
      file = await h.getFile();
    } else {
      file = await pickViaInput();
      if (file == null) return;
    }
    return S.openFile(file, h);
  };
  // Open a picked file (a .mappy or an older .json); h, its handle when the browser gives one.
  S.openFile = async function (file, h) {
    let world, kind;
    try {
      const got = await MB.mappy.read(file);
      kind = got.kind;
      world = D.migrate(got.world);
      // its images and reference-card data go where the app looks for them, before the map loads
      if (got.files) await MB.mappy.restore(got.files);
    } catch (e) {
      MB.ui.toast('Could not open that file: ' + e.message, 'error');
      return;
    }
    saveDraft.cancel();
    await saveFile.flush(); // the last edits to the file that was open still go to it
    await MB.lotBake.open(world);
    await MB.shapeBake.open(world);
    D.load(world);
    await S.kvSet('draft', world).catch(() => {});
    S.state.handle = h;
    S.state.fileName = h ? h.name : file.name || null;
    if (kind === 'json') {
      // an older world file: read, never written; Save makes a .mappy beside it
      if (h) await S.kvSet('handle', h).catch(() => {});
      else await S.kvDel('handle').catch(() => {});
      setStatus('legacy', { savedAt: null });
      MB.ui.toast('Opened an older .json map. Save to keep it as a .mappy (the .json is left as it is).');
    } else if (h) {
      await S.kvSet('handle', h).catch(() => {});
      let perm = 'prompt';
      try {
        perm = await h.requestPermission({ mode: 'readwrite' });
      } catch (e) {}
      const summary = { bytes: file.size, cards: (world.referenceCards || []).length, snapshots: (world.snapshots || []).length };
      setStatus(perm === 'granted' ? 'saved' : 'needs-permission', { savedAt: null, summary });
    } else {
      await S.kvDel('handle').catch(() => {});
      setStatus('draft');
    }
    MB.bus.emit('opened');
  };

  S.newMap = async function (name) {
    saveDraft.cancel();
    await saveFile.flush();
    const world = D.newWorld(name);
    D.load(world);
    S.state.handle = null;
    S.state.fileName = null;
    await S.kvSet('draft', world).catch(() => {});
    await S.kvDel('handle').catch(() => {});
    setStatus('draft', { summary: null });
    MB.bus.emit('opened');
  };

  // Fallbacks for browsers without the File System Access API.
  S.download = async function () {
    const blob = await MB.mappy.pack(D.world);
    const a = U.h('a', { href: URL.createObjectURL(blob), download: suggested() });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  function pickViaInput() {
    return new Promise((res) => {
      const inp = U.h('input', { type: 'file', accept: MB.mappy.EXT + ',.json,application/json' });
      inp.onchange = () => res(inp.files[0] || null);
      inp.click();
    });
  }

  S.hasFileAccess = HAS_FS;
})();
