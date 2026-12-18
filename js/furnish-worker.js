// Paints the furniture materials' maps off the main thread (js/interiors-live.js): {id} in, the
// pixels of its colour and normal maps out (furnish-materials.js FM.pixels).
/* global importScripts */
// (the floors' materials are defined with the floor family, which needs the catalog's core)
importScripts('meshkit.js?v=403', 'furnish-materials.js?v=403', 'furnish.js?v=403', 'furnish-floors.js?v=403');
self.onmessage = (e) => {
  const id = e.data.id;
  try {
    const p = self.MB.furnishMaterials.pixels(id);
    self.postMessage({ id, px: p.px, color: p.color, normal: p.normal }, [p.color.buffer, p.normal.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
