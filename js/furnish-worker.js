// Off the main thread for js/interiors-live.js:
//   {id}           -> the pixels of material id's colour and normal maps (furnish-materials.js FM.pixels)
//   {build, lod}   -> catalog spec `build` (its JSON) built and grouped by material (furnish.js
//                     F.grouped): {build, pos, nrm, col, uv, groups, meta, tris, mats}, the arrays
//                     transferred. The whole catalog is loaded the first time one is asked for.
//   {plan}         -> a room planned (js/interiors.js): {plan, D, doors: its back doors' {x, w}}
/* global importScripts */
// (the floors' materials are defined with the floor family, which needs the catalog's core)
importScripts('meshkit.js?v=427', 'furnish-materials.js?v=427', 'furnish.js?v=427', 'furnish-floors.js?v=427');
const CATALOG = ['furnish-counters', 'furnish-shelving', 'furnish-coolers', 'furnish-equipment', 'furnish-display', 'furnish-booths', 'furnish-bars', 'furnish-alcohol', 'furnish-vending', 'furnish-dressing', 'furnish-decor', 'furnish-lounge', 'furnish-salon', 'furnish-frames', 'furnish-lockers', 'furnish-arcade', 'furnish-games', 'furnish-sets', 'furnish-sets2', 'furnish-backroom', 'furnish-restroom', 'furnish-kitchen', 'furnish-office', 'furnish-utility', 'furnish-trades', 'furnish-signs', 'furnish-screens', 'furnish-stations', 'furnish-stairs', 'furnish-fixtures', 'furnish-lights', 'furnish-plants', 'furnish-wallkit', 'furnish-floorkit', 'furnish-platform'];
let catalog = false;
let interiors = false;
self.onmessage = (e) => {
  const q = e.data;
  // {plan}: a room spec (its JSON) planned (js/interiors.js I.plan): its back doors and its depth only,
  // for the back doors drawn on a building's outside before its room is built (js/interiors-live.js)
  if (q.plan != null) {
    try {
      if (!catalog) { importScripts(...CATALOG.map((n) => n + '.js?v=427')); catalog = true; }
      if (!interiors) { importScripts('interiors.js?v=427'); interiors = true; }
      const p = self.MB.interiors.plan(JSON.parse(q.plan));
      self.postMessage({ plan: q.plan, D: p.room.D, doors: p.doors.filter((d) => d.wall === 'back' && d.kind === 'back').map((d) => ({ x: d.x, w: d.w })) });
    } catch (err) {
      self.postMessage({ plan: q.plan, error: String(err) });
    }
    return;
  }
  if (q.build != null) {
    try {
      if (!catalog) { importScripts(...CATALOG.map((n) => n + '.js?v=427')); catalog = true; }
      const F = self.MB.furnish, G = F.grouped(JSON.parse(q.build), q.lod || 0);
      const mats = G.groups.map((g) => g[2]);
      self.postMessage({ build: q.build, pos: G.pos, nrm: G.nrm, col: G.col, uv: G.uv, groups: G.groups, meta: JSON.parse(JSON.stringify(G.meta)), tris: G.tris, mats }, [G.pos.buffer, G.nrm.buffer, G.col.buffer, G.uv.buffer]);
    } catch (err) {
      self.postMessage({ build: q.build, error: String(err) });
    }
    return;
  }
  const id = q.id;
  try {
    const p = self.MB.furnishMaterials.pixels(id);
    self.postMessage({ id, px: p.px, color: p.color, normal: p.normal }, [p.color.buffer, p.normal.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
