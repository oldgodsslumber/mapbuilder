// Off the main thread for js/interiors-live.js:
//   {id}           -> the pixels of material id's colour and normal maps (furnish-materials.js FM.pixels)
//   {build, lod}   -> catalog spec `build` (its JSON) built and grouped by material (furnish.js
//                     F.grouped): {build, pos, nrm, col, uv, groups, meta, tris, mats}, the arrays
//                     transferred. The whole catalog is loaded the first time one is asked for.
//   {light, id}    -> a room's light worked out (js/room-light.js RL.solve of `light`): {id, light: its answer}
//   {plan, id}     -> the room `plan` (js/interiors.js I.plan's room) laid out: {id, json}, its layout
//                     as js/room-bake.js keeps it (Bk.flat's list)
//   {inside, id}   -> a place of the Building Designer's Inside view worked out (js/inside-plan.js), or with
//                     inside: 'meta' everything there is to choose from: {id, plan}
//   {industry, id} -> a warehouse, a trucking place or a repair or trade shop, all its floors (js/industry-inside.js IN.place of its `ind`
//                     and the rest): {id, json}
//   {flats, id}    -> the flats over a building's shops (js/flats.js) furnished (js/flat-furnish.js), from
//                     {sh: their shell, have: them as saved without furniture, or null}: {id, json}
/* global importScripts */
// (the floors' materials are defined with the floor family, which needs the catalog's core)
// (an older catalog version, js/catalogs.js: its files, named after the #, all of them at once)
const OLD = self.location.hash.slice(1).split(',').filter((f) => /^[\w-]+\.[0-9a-f]+\.js$/.test(f));
// (#kit: the page sends the whole catalog as one script, read once for all the workers: js/furnish-kit.js)
const KIT = self.location.hash === '#kit';
const core = () => {
if (OLD.length) importScripts(...OLD.map((f) => 'catalog/files/' + f));
else importScripts('meshkit.js?v=546', 'furnish-materials.js?v=546', 'furnish.js?v=546', 'furnish-floors.js?v=546', 'room-light.js?v=546');
};
if (!KIT) core();
const CATALOG = ['furnish-garments', 'furnish-softgoods', 'furnish-prints', 'furnish-pictures', 'furnish-foliage', 'furnish-counters', 'furnish-shelving', 'furnish-coolers', 'furnish-equipment', 'furnish-display', 'furnish-booths', 'furnish-bars', 'furnish-alcohol', 'furnish-vending', 'furnish-dressing', 'furnish-decor', 'furnish-lounge', 'furnish-salon', 'furnish-frames', 'furnish-lockers', 'furnish-arcade', 'furnish-games', 'furnish-sets', 'furnish-sets2', 'furnish-backroom', 'furnish-restroom', 'furnish-kitchen', 'furnish-office', 'furnish-utility', 'furnish-services', 'furnish-trades', 'furnish-pharmacy', 'furnish-signs', 'furnish-screens', 'furnish-stations', 'furnish-stairs', 'furnish-fixtures', 'furnish-apparel', 'furnish-beds', 'furnish-home', 'furnish-gearwall', 'furnish-lights', 'furnish-plants', 'furnish-wallkit', 'furnish-floorkit', 'furnish-platform', 'furnish-party', 'furnish-antiques', 'furnish-books', 'furnish-agency', 'furnish-curios', 'furnish-shopfit', 'furnish-boutique', 'furnish-gallery', 'furnish-chandlery', 'furnish-jeweler', 'furnish-candy', 'furnish-florist', 'furnish-toys', 'furnish-provisions', 'furnish-barber', 'furnish-mercantile', 'furnish-townshops', 'furnish-drugstore', 'furnish-studios', 'furnish-sweets', 'furnish-ink', 'furnish-washpets', 'furnish-bikes', 'furnish-workshop', 'furnish-works', 'furnish-signworks', 'furnish-buildstone', 'furnish-machines', 'furnish-boatshop', 'furnish-boatstore', 'furnish-worksyard', 'furnish-arcadebar', 'furnish-tabletop', 'furnish-artclass', 'furnish-pottery', 'furnish-homekit', 'furnish-homebath', 'furnish-homebeds', 'furnish-homebedroom', 'furnish-homesofas', 'furnish-hometables', 'furnish-homemedia', 'furnish-homeliving', 'furnish-homecabinets', 'furnish-homeappliances', 'furnish-homecounter', 'furnish-homedining', 'furnish-homewindows', 'furnish-homeheat', 'furnish-homelamps', 'furnish-homewalls', 'furnish-homestudy', 'furnish-yardtrades', 'furnish-yardwood', 'furnish-yardgear', 'furnish-stagehall', 'furnish-cards', 'furnish-nailbar', 'furnish-artstore', 'furnish-spa', 'furnish-popcorn', 'furnish-yoga', 'furnish-clubhouse', 'furnish-golf', 'furnish-yacht', 'furnish-school', 'furnish-museum', 'furnish-whaling', 'furnish-jazz', 'furnish-photo', 'furnish-phones', 'furnish-rehab', 'furnish-blackbox', 'furnish-cinema', 'furnish-comics', 'furnish-surplus', 'furnish-magic', 'furnish-costume', 'furnish-joke', 'furnish-retro', 'furnish-sports', 'furnish-sportsgear', 'furnish-painter', 'furnish-police', 'furnish-townhall', 'furnish-squad', 'furnish-custody', 'furnish-basement', 'furnish-maker', 'furnish-firehouse', 'furnish-gas', 'furnish-rest', 'furnish-ward', 'furnish-scan', 'furnish-oldward', 'furnish-cafeteria', 'furnish-navy', 'furnish-airport', 'furnish-hangar', 'furnish-airshed', 'furnish-bunker', 'furnish-sailor', 'furnish-dock', 'furnish-ware', 'furnish-tradeshops', 'furnish-barn', 'furnish-stable', 'furnish-dairy', 'furnish-farmshop', 'furnish-ricetea', 'furnish-millkit', 'furnish-foodline', 'furnish-linenline', 'furnish-tankline', 'furnish-printline', 'furnish-handline', 'furnish-assyline', 'furnish-hallgear', 'furnish-bulkline', 'furnish-cleanline', 'furnish-heatline', 'furnish-wireline', 'furnish-wasteline', 'furnish-depotline', 'stair-shape', 'furnish-shafts', 'furnish-casino', 'furnish-royal', 'furnish-feast', 'furnish-backstairs', 'furnish-revolt', 'furnish-getaway', 'furnish-bourbon', 'furnish-jptrades', 'furnish-outpower', 'furnish-outwater', 'furnish-outdepot'];
let catalog = OLD.length > 0, rooms = false;
const whole = () => { if (!catalog) { importScripts(...CATALOG.map((n) => n + '.js?v=546')); catalog = true; } };
const layouts = () => { if (!rooms) { importScripts('venue-defs.js?v=546', 'catalog-edits.js?v=546', 'interior-kinds.js?v=546', 'interiors.js?v=546', 'venue-rules.js?v=546', 'venue-carve.js?v=546', 'venue-furnish.js?v=546', 'venue-check.js?v=546', 'room-flat.js?v=546'); rooms = true; } };
// Shapes, maps and lights are kept on this computer and read back the next time (js/shape-store.js): {..., kept: true}.
// (a printed sheet is not: drawn with the fonts there are)
importScripts('shape-store.js?v=546');
const openOwn = () => self.MB.shapeStore.open([...(OLD.length ? OLD.map((f) => 'catalog/files/' + f) : ['meshkit', 'furnish-materials', 'furnish', 'furnish-floors', 'room-light', ...CATALOG].map((n) => n + '.js?v=546')), 'mesh-thin.js?v=546']);
let KEEP = KIT ? null : openOwn(), started = !KIT;
const early = []; // (jobs that came before the kit)
function start(kit) {
  try { if (!kit) throw new Error('none'); importScripts(kit.url); catalog = true; KEEP = self.MB.shapeStore.open(kit.print); } catch (err) { core(); KEEP = openOwn(); }
  started = true;
  for (const q of early.splice(0)) take(q);
}
const keyOf = (q) => (q.build != null ? 'b' + (q.lod || 0) + '/' + (q.thin || 0) + '/' + (q.raw ? 1 : 0) + ':' + q.build : q.light ? 'l' + JSON.stringify(q.light) : q.id != null && Object.keys(q).length === 1 && !(self.MB.furnishMaterials.lib[q.id] || { draw: 1 }).draw ? 'm' + q.id : null);
const buffers = (d) => (d.build != null ? [d.pos, d.nrm, d.col, d.uv] : d.light ? [d.light.vol, d.light.floor] : [d.color, d.normal]).map((a) => a.buffer);
self.onmessage = (e) => {
  if ('kit' in e.data) { try { start(e.data.kit); } catch (err) { setTimeout(() => { throw err; }); } } // (nothing loads: the worker's own error, so the page does without it)
  else if (started) take(e.data); else early.push(e.data);
};
async function take(q) {
  const key = keyOf(q);
  if (key == null) { work(q, (d, t) => self.postMessage(d, t || [])); return; }
  const had = await KEEP.get(key);
  if (had) { had.kept = true; self.postMessage(had, buffers(had)); return; }
  let out = null; work(q, (d) => { out = d; });
  if (out.error) { self.postMessage(out); return; }
  const b = buffers(out);
  await KEEP.put(key, out, b.reduce((a, x) => a + x.byteLength, 0) + key.length);
  self.postMessage(out, b);
}
// one thing asked for, made: post(the answer, what of it is handed over)
function work(q, post) {
  if (q.flats) {
    try {
      whole(); layouts();
      if (!self.MB.flatFurnish) importScripts('flats.js?v=546', 'flat-furnish.js?v=546', 'flat-rooms.js?v=546');
      const { sh, have } = q.flats, M = self.MB;
      post({ id: q.id, json: M.roomFlat.json(M.flatFurnish.floors(have || M.flats.plan(sh), sh)) });
    } catch (err) {
      post({ id: q.id, error: String(err) });
    }
    return;
  }
  if (q.light) {
    try {
      whole();
      const F = self.MB.furnish, r = self.MB.roomLight.solve(Object.assign(q.light, { shape: (s) => F.grouped(s, 1) }));
      post({ id: q.id, light: r }, [r.vol.buffer, r.floor.buffer]);
    } catch (err) {
      post({ id: q.id, error: String((err && err.stack) || err) });
    }
    return;
  }
  if (q.inside) {
    try {
      whole(); layouts();
      if (!self.MB.insidePlan) importScripts('venue-colors.js?v=546', 'inside-plan.js?v=546', 'louis-fit.js?v=546', 'jazz-fit.js?v=546');
      post({ id: q.id, plan: self.MB.insidePlan.run(q.inside) });
    } catch (err) {
      post({ id: q.id, error: String((err && err.stack) || err) });
    }
    return;
  }
  if (q.industry) {
    try {
      whole(); layouts();
      if (!self.MB.industryInside) importScripts('factory-rules.js?v=546', 'utility-rules.js?v=546', 'trades-inside.js?v=546', 'utility-inside.js?v=546', 'factory-inside.js?v=546', 'industry-inside.js?v=546');
      post({ id: q.id, json: JSON.stringify(self.MB.industryInside.place(q.industry.ind, q.industry)) });
    } catch (err) {
      post({ id: q.id, error: String((err && err.stack) || err) });
    }
    return;
  }
  if (q.barn) {
    try {
      whole(); layouts();
      if (!self.MB.barnInside) importScripts('farm-rules.js?v=546', 'barn-rules.js?v=546', 'barn-carve.js?v=546', 'barn-shell.js?v=546', 'barn-rooms.js?v=546', 'barn-inside.js?v=546', 'barn-fit.js?v=546');
      post({ id: q.id, json: JSON.stringify(self.MB.barnInside.place(q.barn)) });
    } catch (err) {
      post({ id: q.id, error: String((err && err.stack) || err) });
    }
    return;
  }
  if (q.plan) {
    try {
      whole(); layouts();
      post({ id: q.id, json: self.MB.roomFlat.json(self.MB.interiors.plan(q.plan)) });
    } catch (err) {
      post({ id: q.id, error: String(err) });
    }
    return;
  }
  if (q.build != null) {
    try {
      whole();
      const F = self.MB.furnish; let G;
      // (thin: its middle version, js/mesh-thin.js; raw: as it is, for a yard)
      if (q.thin) { if (!self.MB.thin) importScripts('mesh-thin.js?v=546'); G = self.MB.thin(F.grouped(JSON.parse(q.build), q.lod || 0), q.thin); if (!q.raw && F.shaded && self.MB.roomLight) G = self.MB.roomLight.shadePiece(G); }
      else G = ((!q.raw && F.shaded) || F.grouped)(JSON.parse(q.build), q.lod || 0);
      const mats = G.groups.map((g) => g[2]);
      post({ build: q.build, pos: G.pos, nrm: G.nrm, col: G.col, uv: G.uv, groups: G.groups, meta: JSON.parse(JSON.stringify(G.meta)), tris: G.tris, mats }, [G.pos.buffer, G.nrm.buffer, G.col.buffer, G.uv.buffer]);
    } catch (err) {
      post({ build: q.build, error: String(err) });
    }
    return;
  }
  const id = q.id;
  try {
    const p = self.MB.furnishMaterials.pixels(id);
    post({ id, px: p.px, npx: p.npx, color: p.color, normal: p.normal }, [p.color.buffer, p.normal.buffer]);
  } catch (err) {
    post({ id, error: String(err) });
  }
}
