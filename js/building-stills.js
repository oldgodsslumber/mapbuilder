/* A small picture of any building type or design, as it would stand in a regional pack: taken by the Building Designer's own 3D
 * view, one at a time while the page has a moment, and kept in the browser so each is taken once.
 *
 *   MB.stills.lotFor(typeId, pack)      [w, d]: the lot this type is made for in the pack, metres
 *   MB.stills.image(item, pack)         an <img> that fills itself in; item { type } or { design }, ids
 *   MB.stills.idle()                    nothing left to take
 */
(function () {
  const MB = window.MB, D = MB.doc, U = MB.util, B = MB.buildings, S = (MB.stills = {});
  const W = 224, H = 140, STAMP = ((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [])[1] || '0';
  const RANK = ['low', 'medium', 'high', 'estate'];
  // the pack's lot for the use and density the type is most often built for there, no smaller than the type needs
  S.fillOf = (t, pack) => { const F = t.fills || [], own = F.filter((f) => f.biome === pack), of = own.length ? own : F.filter((f) => !f.biome).length ? F.filter((f) => !f.biome) : F; return of.slice().sort((a, b) => b.w - a.w || RANK.indexOf(a.density) - RANK.indexOf(b.density))[0] || null; };
  S.lotFor = function (id, pack) {
    const t = B.type(id), f = S.fillOf(t, pack), b = B.biome(pack), at = f && b.lots && b.lots[f.use] && b.lots[f.use][f.density], s = t.setbacks || {}, m = t.minLot || (MB.fuelPlan && MB.fuelPlan.min(id)) || [0, 0];
    const need = [(t.minWidth || 6) + 2 * (s.side || 0) + 0.5, (t.minDepth || 7) + (s.front || 0) + (s.rear || 0) + 0.5];
    return [0, 1].map((i) => Math.ceil(Math.max((at || [20, 32])[i], need[i], (m && m[i]) || 0)));
  };
  // the building on a stand-in lot, resolved as it would be on the map
  S.building = function (item, pack) {
    if (item.design) return MB.designer.resolvePreview(D.get('designs', item.design), pack);
    const [w, d] = S.lotFor(item.type, pack), P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], lot = { id: '_still', polygon: P, front: [P[0], P[1]], zone: null };
    const b = { id: '_still', lot: lot.id, buildingType: item.type, seed: B.hash(item.type) % 1000, designId: null, overrides: { biome: pack }, locked: [] };
    b.resolved = B.resolveWith(b, lot, null); return { building: b, street: -d / 2 };
  };

  // ---- taking them ------------------------------------------------------------------------------
  const kept = new Map(), queue = []; let view = null, busy = false, last = 0;
  const keyOf = (item, pack) => { const o = item.design ? D.get('designs', item.design) : B.type(item.type), b = B.biome(pack); return `still:${STAMP}:${item.design ? 'd' : 't'}:${o && o.id}:${b.id}:${B.hash(JSON.stringify([o, b]))}`; };
  const pause = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 200 }) : setTimeout(r, 16)));
  async function run() {
    if (busy) return; busy = true;
    try {
      while (queue.length) {
        const q = queue.shift(); // (from the top of the menu down; pictures no longer on the screen are passed over)
        if (!q.img.isConnected) continue;
        if (!kept.has(q.key)) {
          let src = await MB.store.cacheGet(q.key).catch(() => null);
          if (!src) {
            await pause(); if (!q.img.isConnected || !D.world) continue;
            if (!view) view = await MB.view3d.preview(document.createElement('div'));
            try { const p = S.building(q.item, q.pack); view.set(p.building, { street: p.street }); src = p.building.resolved && p.building.resolved.footprint.length > 2 ? view.still(W, H) : ''; } catch (e) { console.warn('No picture of ' + (q.item.design || q.item.type), e); src = ''; }
            if (src) MB.store.cachePutQuiet(q.key, src).catch(() => {});
          }
          kept.set(q.key, src);
        }
        const src = kept.get(q.key); if (src) q.img.src = src; else q.img.classList.add('none');
      }
    } finally { busy = false; last = Date.now(); if (view) setTimeout(rest, 20000); }
  }
  // (the 3D view is given back when nobody has asked for a picture for a while)
  function rest() { if (view && !busy && !queue.length && Date.now() - last > 19000) { view.dispose(); view = null; } }
  // asked for once it can be seen
  const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); const q = e.target.still; if (q) { queue.push(q); setTimeout(run, 0); } } });
  S.image = function (item, pack) {
    const img = U.h('img', { class: 'still', alt: '', width: W / 2, height: H / 2, draggable: false }), key = keyOf(item, pack);
    if (kept.get(key)) img.src = kept.get(key); else { img.still = { img, key, item, pack }; seen.observe(img); }
    return img;
  };
  S.idle = () => !busy && !queue.length;
})();
