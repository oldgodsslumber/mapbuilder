// The furniture catalog read once for all its workers (js/furnish-worker.js). It is some 190 files; each of the six workers
// of a walk loaded them all for itself, and read them all again to know whether what it had kept was still good: on a busy
// computer twenty seconds and more before the first room's first piece. Here the page reads them once, joined as one
// script, with its print (js/shape-store.js), and hands both to every worker.
//
//   MB.furnishHand() -> a Worker of js/furnish-worker.js: jobs can be sent at once, they wait in it for the catalog
//
// The list is the worker's own (its CATALOG). Anything missing: the worker loads the files itself, as it does without this.
(function () {
  const MB = (window.MB = window.MB || {}), WORKER = 'js/furnish-worker.js?v=546';
  let kit = null;
  const text = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.text(); };
  const hex = (b) => [...new Uint8Array(b)].slice(0, 9).map((v) => v.toString(16).padStart(2, '0')).join('');
  async function read() {
    const src = await text(WORKER), v = WORKER.slice(WORKER.indexOf('?')), names = (re) => [...src.match(re)[1].matchAll(/'([\w-]+)(?:\.js)?(?:\?[^']*)?'/g)].map((m) => m[1]);
    const all = [...names(/^else importScripts\(([^)]*)\)/m), ...names(/^const CATALOG = \[([^\]]*)\]/m), 'mesh-thin'];
    const parts = await Promise.all(all.map((n) => text('js/' + n + '.js' + v))), blob = new Blob(parts.map((t) => t + '\n;\n'), { type: 'text/javascript' });
    // (no print, a page not over https: nothing is kept)
    const print = window.crypto && crypto.subtle ? hex(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())) : null;
    return { url: URL.createObjectURL(blob), print };
  }
  MB.furnishHand = function () {
    const w = new Worker(WORKER + '#kit');
    if (!kit) { kit = read(); kit.catch((e) => { console.warn('the furniture files, read once', e); kit = null; }); }
    kit.then((k) => w.postMessage({ kit: k }), () => w.postMessage({ kit: null }));
    return w;
  };
})();
