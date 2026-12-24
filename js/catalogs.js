// The furniture catalog by version (ROOMS_AND_FOUNDRY_PREP_PLAN.md step 0). A room baked when it was
// placed (js/room-bake.js) records the version of the catalog that made it (its `cv`). The catalog's
// code may change afterwards; the room goes on being built by its own version's, kept in js/catalog/.
// tools/catalog-version.mjs keeps an old version's files when the shapes change, and
// tests/catalog-version.mjs fails when they changed and nobody did.
//
// MB.catalogs.get(cv) -> {cv, F, FM, I, files}: that version's MB.furnish, MB.furnishMaterials and
// MB.interiors, each version apart from the others with its own materials. The files come from the
// app itself, never from a map.
(function () {
  const MB = window.MB;
  const C = (MB.catalogs = {});
  const V = MB.catalogVersions;
  // what a catalog version is made of, in loading order (js/interiors-live.js SRC, with what the page has already)
  C.OWN = ['meshkit', 'furnish', 'furnishMaterials', 'interiors', 'interiorKinds', 'venueRules', 'venueCarve', 'venueFurnish', 'venueCheck'];
  C.now = V.now;
  const sets = new Map();
  const live = async () => ((await MB.interiorsLive.load()) ? { cv: V.now, F: MB.furnish, FM: MB.furnishMaterials, I: MB.interiors, files: null } : null);
  async function old(cv) {
    const files = V.old[cv].map((f) => 'js/catalog/files/' + f);
    const src = await Promise.all(files.map(async (f) => { const r = await fetch(f); if (!r.ok) throw new Error('could not load ' + f); return r.text(); }));
    // (everything else of the app, the map, the buildings, read through; the catalog's own parts its own)
    const mb = Object.create(MB), G = { MB: mb };
    for (const k of C.OWN) mb[k] = undefined;
    src.forEach((s, i) => new Function('window', 'self', 'globalThis', s + '\n//# sourceURL=' + files[i])(G, G, G));
    return { cv, F: mb.furnish, FM: mb.furnishMaterials, I: mb.interiors, files };
  }
  // (a version this app doesn't know, a map from a newer one, or files that won't load: today's, said so)
  C.get = function (cv) {
    if (cv == null || cv === V.now) return live();
    if (!sets.has(cv)) {
      sets.set(cv, (V.old[cv] ? old(cv) : Promise.reject(new Error('unknown'))).catch((e) => {
        console.warn('furniture catalog version ' + cv + ' could not be loaded: drawn with version ' + V.now, e);
        sets.delete(cv);
        return live();
      }));
    }
    return sets.get(cv);
  };
})();
