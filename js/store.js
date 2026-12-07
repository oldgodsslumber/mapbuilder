// Saving and loading. The project file on disk is the save: after the first Save every change is
// written to that file automatically. A copy of the current world is also kept in IndexedDB as a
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
        const rq = indexedDB.open('mapbuilder', 1);
        rq.onupgradeneeded = () => {
          rq.result.createObjectStore('kv');
          rq.result.createObjectStore('refcache');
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
  S.cacheSet = (k, v) => idb('refcache', 'readwrite', (s) => s.put(v, k));
  S.cacheDel = (k) => idb('refcache', 'readwrite', (s) => s.delete(k));

  // ---- state ---------------------------------------------------------------------------------

  // status: draft | saved | pending | saving | needs-permission | error
  S.state = { handle: null, fileName: null, status: 'draft', savedAt: null, error: null };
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

  async function writeFile() {
    const h = S.state.handle;
    if (!h || S.state.status === 'needs-permission') return;
    if (writing) {
      writeAgain = true;
      return;
    }
    writing = true;
    setStatus('saving');
    try {
      const w = await h.createWritable();
      await w.write(JSON.stringify(D.world));
      await w.close();
      setStatus(writeAgain ? 'pending' : 'saved', { savedAt: new Date(), error: null });
    } catch (e) {
      console.warn('File save failed', e);
      if (e && e.name === 'NotAllowedError') setStatus('needs-permission');
      else setStatus('error', { error: String((e && e.message) || e) });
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
    if (S.state.handle && S.state.status !== 'needs-permission') {
      setStatus('pending');
      saveFile();
    }
  });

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
    D.load(world || D.newWorld());
    if (handle && world) {
      S.state.handle = handle;
      S.state.fileName = handle.name;
      let perm = 'prompt';
      try {
        perm = await handle.queryPermission({ mode: 'readwrite' });
      } catch (e) {}
      // The draft is always at least as new as the file, so bring the file up to date if allowed.
      if (perm === 'granted') {
        setStatus('pending');
        saveFile();
      } else setStatus('needs-permission');
    } else setStatus('draft');
    ready = true;
  };

  // ---- commands ------------------------------------------------------------------------------

  const FILE_TYPES = [{ description: 'World file', accept: { 'application/json': ['.json'] } }];
  const safeName = () => (D.world.meta.name || 'world').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'world';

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
      h = await window.showSaveFilePicker({ suggestedName: safeName() + '.json', types: FILE_TYPES });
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
    setStatus('pending');
    await writeFile();
  };

  S.open = async function () {
    let text, h = null;
    if (HAS_FS) {
      try {
        [h] = await window.showOpenFilePicker({ types: FILE_TYPES });
      } catch (e) {
        return;
      }
      text = await (await h.getFile()).text();
    } else {
      text = await pickViaInput();
      if (text == null) return;
    }
    let world;
    try {
      world = D.migrate(JSON.parse(text));
    } catch (e) {
      MB.ui.toast('Could not open that file: ' + e.message, 'error');
      return;
    }
    saveDraft.cancel();
    saveFile.cancel();
    D.load(world);
    await S.kvSet('draft', world).catch(() => {});
    S.state.handle = h;
    S.state.fileName = h ? h.name : null;
    if (h) {
      await S.kvSet('handle', h).catch(() => {});
      let perm = 'prompt';
      try {
        perm = await h.requestPermission({ mode: 'readwrite' });
      } catch (e) {}
      setStatus(perm === 'granted' ? 'saved' : 'needs-permission', { savedAt: null });
    } else {
      await S.kvDel('handle').catch(() => {});
      setStatus('draft');
    }
    MB.bus.emit('opened');
  };

  S.newMap = async function (name) {
    saveDraft.cancel();
    saveFile.flush();
    const world = D.newWorld(name);
    D.load(world);
    S.state.handle = null;
    S.state.fileName = null;
    await S.kvSet('draft', world).catch(() => {});
    await S.kvDel('handle').catch(() => {});
    setStatus('draft');
    MB.bus.emit('opened');
  };

  // Fallbacks for browsers without the File System Access API.
  S.download = function () {
    const a = U.h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(D.world)], { type: 'application/json' })), download: safeName() + '.json' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  function pickViaInput() {
    return new Promise((res) => {
      const inp = U.h('input', { type: 'file', accept: '.json,application/json' });
      inp.onchange = () => (inp.files[0] ? inp.files[0].text().then(res) : res(null));
      inp.click();
    });
  }

  S.hasFileAccess = HAS_FS;
})();
