// The world document: one plain JSON object (world.json) plus the only way to change it.
// Every edit goes through add / remove / update so it can be undone, saved, and (later) used to
// rebuild just the parts of the map an edit touched.
(function () {
  const MB = window.MB;
  const U = MB.util;
  const VERSION = 132;
  const KEPT_FROM = 119; // (js/doc.js D.migrate: maps from this file version on open exactly as they were saved)
  // landmark designs (landmark-designs.js) every map has, as the civic ones
  const everyMapLandmarks = () => (MB.defaults.landmarkDesigns ? MB.defaults.landmarkDesigns().filter((d) => (MB.defaults.everyMapLandmarks || []).includes(d.id)) : []);
  const HISTORY_LIMIT = 300;

  const D = (MB.doc = { world: null, VERSION });
  const em = U.emitter();
  D.on = em.on;
  D.off = em.off;

  // ---- world shape -------------------------------------------------------------------------

  D.newWorld = function (name) {
    return normalize({
      version: VERSION,
      meta: { name: name || 'Untitled map', kind: 'area', sizeMeters: null, created: new Date().toISOString().slice(0, 10) },
      styleLibrary: MB.defaults.styleLibrary(),
      designs: (MB.defaults.civicDesigns ? MB.defaults.civicDesigns() : []).concat(everyMapLandmarks()),
    });
  };

  // Fill in any section a file is missing, so older or hand-edited files still open.
  function normalize(w) {
    const def = (obj, key, val) => {
      if (obj[key] === undefined) obj[key] = val;
    };
    def(w, 'meta', {});
    def(w.meta, 'name', 'Untitled map');
    def(w.meta, 'kind', 'area');
    def(w.meta, 'sizeMeters', null);
    def(w.meta, 'baseBiome', MB.defaults.baseBiome);
    def(w, 'styleLibrary', {});
    const seed = MB.defaults.styleLibrary();
    for (const k in seed) def(w.styleLibrary, k, seed[k]);
    def(w, 'terrain', null);
    def(w, 'water', []);
    def(w, 'biomeRegions', []);
    def(w, 'roads', {});
    def(w.roads, 'nodes', []);
    def(w.roads, 'segments', []);
    def(w.roads, 'laneConnections', []);
    def(w.roads, 'markings', []);
    def(w, 'footpaths', []);
    def(w, 'fences', []);
    def(w, 'surfaces', []);
    def(w, 'sports', []);
    def(w, 'objects', []);
    def(w, 'roundabouts', []);
    def(w, 'rail', {});
    def(w.rail, 'nodes', []);
    def(w.rail, 'segments', []);
    def(w.rail, 'lines', []);
    def(w.rail, 'stations', []);
    def(w, 'greenery', []);
    def(w, 'golf', []);
    def(w, 'trees', []);
    def(w, 'treeAreas', []);
    def(w, 'treeRemovals', []);
    def(w, 'zones', []);
    def(w, 'lots', []);
    def(w, 'buildings', []);
    def(w, 'designs', []);
    def(w, 'vehicleDesigns', []);
    def(w, 'personDesigns', []);
    def(w, 'pois', []);
    def(w, 'referenceCards', []);
    def(w, 'snapshots', []);
    return w;
  }

  // One function per version bump: MIGRATIONS[1] turns a version-1 world into version 2, and so on.
  // The default style library as migrations before world version 31 knew it: the pack now called
  // Northeast Colonial under its old ids (Old Town Marblehead). Migration 30 -> 31 renames them.
  const legacyLibrary = () => {
    let j = JSON.stringify(MB.defaults.styleLibrary());
    for (const [o, n] of Object.entries(MB.defaults.renamed)) j = j.split('"' + n + '"').join('"' + o + '"');
    return JSON.parse(j);
  };
  // A city's regional packs, as the defaults have them, added to a saved map's style library: the
  // packs, every building type that fills one of them, their auto-zone presets. Nothing already
  // there is touched (the map's own edits stay).
  function addPacks(w, packs) {
    const lib = w.styleLibrary;
    if (!lib || !Array.isArray(lib.biomes) || !Array.isArray(lib.buildingTypes)) return;
    const d = MB.defaults.styleLibrary();
    for (const b of d.biomes) if (packs.includes(b.id) && !lib.biomes.some((x) => x.id === b.id)) lib.biomes.push(b);
    for (const t of d.buildingTypes) if ((t.fills || []).some((f) => packs.includes(f.biome)) && !lib.buildingTypes.some((x) => x.id === t.id)) lib.buildingTypes.push(t);
    if (Array.isArray(lib.autoZonePresets)) for (const p of d.autoZonePresets) if (packs.includes(p.biome) && !lib.autoZonePresets.some((x) => x.id === p.id)) lib.autoZonePresets.push(p);
  }
  // Whether a saved map builds in any of these packs (its base pack, a zone's, a painted region's).
  function usesPacks(w, packs) {
    if (w.meta && packs.includes(w.meta.baseBiome)) return true;
    for (const k of Object.keys(w)) {
      if (k === 'styleLibrary' || k === 'meta') continue;
      const s = JSON.stringify(w[k]);
      if (s && packs.some((p) => s.includes('"' + p + '"'))) return true;
    }
    return false;
  }
  // A rebuilt pack (one of the older ones given its own types in every zone): the pack's new
  // fields (lots, palettes, lamps, fences) replace the old ones, its new types are added, the
  // shared types it recycles take its fills, and buildings in it pick their type again on lots laid
  // out again (pendingRetypeBiomes keeps the other packs' buildings as they were).
  function rebuildPack(w, id) {
    const lib = w.styleLibrary;
    if (!lib || !Array.isArray(lib.biomes) || !Array.isArray(lib.buildingTypes)) return;
    const d = MB.defaults.styleLibrary(), db = d.biomes.find((x) => x.id === id), b = lib.biomes.find((x) => x.id === id);
    if (!db) return;
    if (!b) lib.biomes.push(db);
    else for (const k of ['lots', 'wallColors', 'wallMaterials', 'brickColors', 'roofTypes', 'roofColors', 'roofMaterials', 'windowStyles', 'trimColors', 'shutterColors', 'treeSpecies', 'frontFence', 'backFence', 'streetLamps', 'sidewalks', 'centerShare', 'transit']) if (db[k] !== undefined) b[k] = db[k];
    for (const t of d.buildingTypes) {
      const mine = (t.fills || []).filter((f) => f.biome === id);
      if (!mine.length) continue;
      const have = lib.buildingTypes.find((x) => x.id === t.id);
      if (!have) lib.buildingTypes.push(t);
      else if (!(have.fills || []).some((f) => f.biome === id)) have.fills = (have.fills || []).concat(mine);
    }
    if (Array.isArray(lib.autoZonePresets)) for (const p of d.autoZonePresets) if (p.biome === id && !lib.autoZonePresets.some((x) => x.id === p.id)) lib.autoZonePresets.push(p);
    if ((w.buildings || []).length && usesPacks(w, [id])) {
      // (an older migration already retyping every pack's buildings keeps doing so)
      if (!w.pendingRetype || w.pendingRetypeBiomes) w.pendingRetypeBiomes = [...new Set([...(w.pendingRetypeBiomes || []), id])];
      w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'residential', 'commercial', 'office', 'industrial'])];
      w.pendingRelook = true;
      w.pendingRelot = true;
    }
  }
  // A pack's thin zones filled: the defaults' new types for it are added and the types it already
  // has take any zone fills they gained (the defaults' entry for that pack, use and density). Built
  // buildings keep their types; new lots pick from the fuller lists.
  function fillZones(w, ids) {
    const lib = w.styleLibrary;
    if (!lib || !Array.isArray(lib.biomes) || !Array.isArray(lib.buildingTypes)) return;
    const d = MB.defaults.styleLibrary();
    const key = (f) => f.biome + '|' + f.use + '/' + f.density;
    for (const t of d.buildingTypes) {
      const mine = (t.fills || []).filter((f) => ids.includes(f.biome) && lib.biomes.some((b) => b.id === f.biome));
      if (!mine.length) continue;
      const have = lib.buildingTypes.find((x) => x.id === t.id);
      if (!have) { lib.buildingTypes.push(Object.assign({}, t, { fills: (t.fills || []).filter((f) => !f.biome || lib.biomes.some((b) => b.id === f.biome)) })); continue; }
      const got = new Set((have.fills || []).map(key));
      const add = mine.filter((f) => !got.has(key(f)));
      if (add.length) have.fills = (have.fills || []).concat(add.map((f) => Object.assign({}, f)));
    }
  }
  const MIGRATIONS = {
    // 63 -> 64: the West Coast, Las Vegas and Honolulu packs (LA Flats & Boulevards, LA Downtown &
    // Wilshire, SF Victorian & Edwardian Rows, SF Downtown & SoMa, San Diego Beach Towns, San Diego
    // Downtown & Gaslamp, Las Vegas Strip & Downtown, Las Vegas Valley, Honolulu Waikiki & Downtown,
    // Honolulu Neighbourhoods), their types and presets, and their landmark designs (an observatory,
    // a ferry terminal, a bell tower, a resort casino, a harbour clock tower). Nothing in the map uses them yet.
    // 64 -> 65: the Japan foundation (JAPAN_FOUNDATION_PLAN.md): driving on the left as a map
    // setting (meta.driveSide; absent = the right, so nothing changes here), the Japanese road
    // types (roji, lane, street, arterial) before the residential street, white centre lines
    // (roadType.centerColor), Japanese concrete poles (biome.poles) and the 'jp-tall' lamp.
    // 65 -> 66: the first Tokyo pack (TOKYO_PACKS_PLAN.md): Tokyo Residential Wards, its types and
    // presets, and the shared warehouse taking its fills. Nothing in the map uses it yet.
    // 66 -> 67 (and the traditional house kit: the jp- walls and windows, type.trimColors, the
    // traditional wooden house, added by addPacks): Tokyo Residential Wards' yards turn Japanese (biome.garden, type.jpGarden, no back
    // decks: type.backPorches 'none'), its
    // front fences take the bronze aluminium fence and the holly hedge, the laundry works loses its smokestack, and the
    // skinny house over a car bay stands at grade (foundation 0) on a lot wide enough for door and
    // bay. Keys the map already has are left alone.
    // 67 -> 68: Tokyo Residential Wards' private railway (TOKYO_PACKS_PLAN.md phase 1b): the pack
    // takes biome.transit (six-car commuter trains on two narrow-gauge tracks, overhead portals, a
    // line fence, Japanese level crossings, a small station building type). Lines, crossings and
    // stations' platforms are derived, so nothing else moves.
    // 73 -> 74: Tokyo phase 6 transport: the Tokyo packs' subway entrances (transit.entrance
    // 'tokyo') and cars ('tokyo-metro'), the concourse over the tracks at their stations
    // (transit.concourse), stainless 'jp-commuter' trains on all but the residential wards' private
    // line, and the bay's guideway cars on its light rail ('agt'). A key the map already has is
    // left alone, but for the commuter car the packs all shared before ('jp-private'). And the six
    // Tokyo landmark designs.
    // 74 -> 75: Japanese trucks at the yards' docks (biome.trucks 'jp' | 'jp-port' on the Tokyo
    // packs; furniture.js yard): the packs pick the key up from the defaults
    // 76 -> 77: the second Okinawa pack (OKINAWA_PACKS_PLAN.md phase 2): Naha City & Arcades, its
    // types (main-street canopies as odds.sidewalkCanopy, type.sunScreen fins or breeze-block
    // skins, Shuri houses behind coral walls with a hinpun), presets, and the shared types it
    // recycles taking its fills. Nothing in the map uses them yet.
    // 78 -> 79: the fourth Okinawa pack (OKINAWA_PACKS_PLAN.md phase 5): Okinawa Base Towns &
    // Resort Coast, its types (foreign houses on lawns, A-sign bars with neon as odds.neon, resort
    // villas and condos with pools as odds.pool, the used-car lot as character 'carlot', a fuel
    // depot's tanks as odds.storageTanks), presets, and the shared types it recycles taking its
    // fills. The base-fence is a fence style. Nothing in the map uses them yet.
    // 79 -> 80: the five Okinawa landmark designs (OKINAWA_PACKS_PLAN.md phase 6: gusuku walls and
    // a red hall, a stone arched gate, a cape lighthouse, a market hall, a seaside Ferris wheel)
    // 80 -> 81: New York's lamps (US_PACK_DETAIL_AUDIT.md): bishop's crooks down the brownstone
    // streets, the city's steel cobra-head poles in Manhattan, where both had wooden poles and wires
    // 81 -> 82: the brownstone streets' sidewalks are bluestone slate flags
    // 85 -> 86: the Desert Southwest's and the Las Vegas Valley's yards are desert yards (biome.garden
    // 'desert', garden.js desertYard): decomposed granite, river rock, boulders and desert plants
    85(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      for (const id of ['desert-southwest', 'lv-valley']) { const b = lib.biomes.find((x) => x.id === id); if (b && b.garden == null) b.garden = 'desert'; }
    },
    // 86 -> 87: the Strip and downtown's houses get desert yards too (and their business lots the
    // shade canopies over the stalls), like the valley's; the casino halls stand on parking lots of
    // their own (type.parking: furniture.js F.pad, the pylon by the street), and so do the chapels (the
    // heart sign at the corner)
    // 87 -> 88: the shared commercial and office kit (COMMERCIAL_KIT_PLAN.md): the per-pack copies of
    // the big box, the office park, the medical office, the interchange tower, the corporate campus
    // and the interstate hotel become one shared type each (type.kit: it reads its regional pack's walls
    // and flora); the Valley's strip center becomes the small strip, and the Valley gets plazas and a
    // mall. Buildings keep their lots and sizes, under the shared type's id.
    87(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const rep = MB.defaults.kitReplaces, d = MB.defaults.styleLibrary();
      const olds = lib.buildingTypes.filter((t) => rep[t.id]);
      const known = (f) => !f.biome || !Array.isArray(lib.biomes) || lib.biomes.some((b) => b.id === f.biome);
      for (const o of olds) {
        const nid = rep[o.id];
        let t = lib.buildingTypes.find((x) => x.id === nid);
        if (!t) {
          const dt = d.buildingTypes.find((x) => x.id === nid);
          if (!dt) continue;
          t = Object.assign({}, dt, { fills: (dt.fills || []).filter(known) });
          lib.buildingTypes.push(t);
        }
        t.kit = true;
        lib.buildingTypes.splice(lib.buildingTypes.indexOf(o), 1);
      }
      for (const id of ['sub-small-strip', 'sub-plaza', 'sub-mall']) { const t = lib.buildingTypes.find((x) => x.id === id); if (t) t.kit = true; }
      // the buildings (and anything else naming an old type) take the shared type's id
      for (const k of Object.keys(w)) {
        if (k === 'styleLibrary' || k === 'meta' || w[k] == null || typeof w[k] !== 'object') continue;
        let j = JSON.stringify(w[k]);
        const was = j;
        for (const [o, n] of Object.entries(rep)) j = j.split('"' + o + '"').join('"' + n + '"');
        if (j !== was) w[k] = JSON.parse(j);
      }
      if (Array.isArray(lib.biomes) && lib.biomes.some((b) => b.id === 'lv-valley')) fillZones(w, ['lv-valley']);
    },
    // 109 -> 110: the roadside pads (fast food, donuts, convenience, bank, pharmacy, sit-down
    // restaurant) stand a row of stalls back from the street, not three, and fit a village's
    // commercial lots (Coastal New England's 22 x 34 m): each type's front setback and least lot
    // only ever come down to the new ones (a hand edit already smaller stays). What stands keeps
    // its footprint (rolled once); what is placed from now on takes them.
    109(w) {
      const types = (w.styleLibrary && w.styleLibrary.buildingTypes) || [], d = legacyLibrary().buildingTypes;
      for (const id of Object.keys(MB.defaults.padBefore)) {
        const t = types.find((x) => x.id === id), n = d.find((x) => x.id === id);
        if (!t || !n) continue;
        if (t.setbacks && t.setbacks.front > n.setbacks.front) t.setbacks = Object.assign({}, t.setbacks, { front: n.setbacks.front });
        if (Array.isArray(t.minLot)) t.minLot = [Math.min(t.minLot[0], n.minLot[0]), Math.min(t.minLot[1], n.minLot[1])];
      }
    },
    // 119 -> 120: a Yacht club type and a design of one (placed by hand, never by zoning)
    119(w) {
      const club = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-yacht-club');
      w.designs = w.designs || [];
      if (club && !w.designs.some((x) => x.id === club.id)) w.designs.push(club);
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'yacht-club');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    // 121 -> 122: a Museum type and a design of one (placed by hand, never by zoning)
    121(w) {
      const m = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-museum');
      w.designs = w.designs || [];
      if (m && !w.designs.some((x) => x.id === m.id)) w.designs.push(m);
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'civic-museum');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    // 123 -> 124: the large fire station has rooms: a design of its own in place of the empty one, as the police station's was
    123(w) {
      // (its roof lies lower too)
      const ty = w.styleLibrary && (w.styleLibrary.buildingTypes || []).find((x) => x.id === 'civic-fire-station'); if (ty && ty.roofPitch == null) ty.roofPitch = 0.6;
      const m = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-fire-station');
      w.designs = w.designs || [];
      if (!m || w.designs.some((x) => x.id === m.id)) return;
      const k = w.designs.findIndex((x) => x.id === 'd-fire-large'), old = w.designs[k];
      if (old) {
        const b = w.buildings || [], used = (Array.isArray(b) ? b : Object.values(b)).some((q) => q && q.designId === old.id), xs = (old.footprint || []).map((p) => p[0]), same = !old.inside && old.name === m.name && old.floors === 1 && (old.footprint || []).length === 4 && Math.max(...xs) - Math.min(...xs) === 24 && (old.sections || []).length === 1 && old.wallMaterial === 'brick';
        if (same && !used) { w.designs.splice(k, 1, m); return; }
        if (old.name === m.name) old.name = 'Fire station (large, no rooms)';
      }
      w.designs.push(m);
    },
    // 124 -> 125: the large hospital has rooms: a design of its own in place of the empty one, as the fire station's was
    124(w) {
      const m = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-hospital');
      w.designs = w.designs || [];
      if (!m || w.designs.some((x) => x.id === m.id)) return;
      const k = w.designs.findIndex((x) => x.id === 'd-hospital-large'), old = w.designs[k];
      if (old) {
        const b = w.buildings || [], used = (Array.isArray(b) ? b : Object.values(b)).some((q) => q && q.designId === old.id), xs = (old.footprint || []).map((p) => p[0]), same = !old.inside && old.name === m.name && old.floors === 3 && (old.footprint || []).length === 4 && Math.max(...xs) - Math.min(...xs) === 64 && (old.sections || []).length === 2 && old.wallMaterial === 'concrete';
        if (same && !used) { w.designs.splice(k, 1, m); return; }
        if (old.name === m.name) old.name = 'Hospital (large, no rooms)';
      }
      w.designs.push(m);
    },
    // 130 -> 131: the town's utilities and the container yard: seven types, for the packs a map has. Nothing else of its
    // library changes, and what stands on it stays
    130(w) {
      const lib = w.styleLibrary; if (!lib || !Array.isArray(lib.buildingTypes) || !Array.isArray(lib.biomes)) return;
      for (const t of MB.defaults.styleLibrary().buildingTypes) {
        if (!/^utl-/.test(t.id) || lib.buildingTypes.some((x) => x.id === t.id)) continue;
        const fills = (t.fills || []).filter((f) => lib.biomes.some((b) => b.id === f.biome)); if (fills.length) lib.buildingTypes.push(Object.assign({}, t, { fills }));
      }
    },
    // 129 -> 130: Jazz Age, an old downtown casino: its type and its design (placed by hand, never by zoning)
    129(w) {
      const m = everyMapLandmarks().find((x) => x.id === 'd-lv-jazz-casino'), lib = w.styleLibrary;
      w.designs = w.designs || [];
      if (m && !w.designs.some((x) => x.id === m.id)) w.designs.push(m);
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'landmark-old-casino');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    // 128 -> 129: Louis', a palace casino: its type and its design (placed by hand, never by zoning)
    128(w) {
      const m = everyMapLandmarks().find((x) => x.id === 'd-lv-louis-casino'), lib = w.styleLibrary;
      w.designs = w.designs || [];
      if (m && !w.designs.some((x) => x.id === m.id)) w.designs.push(m);
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'landmark-casino');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    // 126 -> 127: town halls with rooms in three sizes, designs of their own (placed by hand, never by zoning)
    126(w) {
      w.designs = w.designs || [];
      for (const m of MB.defaults.civicDesigns ? MB.defaults.civicDesigns() : []) if (/^d-town-hall-/.test(m.id) && !w.designs.some((x) => x.id === m.id)) w.designs.push(m);
    },
    // 131 -> 132: a rural airport type and a design of one (placed by hand, never by zoning)
    131(w) {
      const m = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-rural-airport');
      w.designs = w.designs || [];
      if (m && !w.designs.some((x) => x.id === m.id)) w.designs.push(m);
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = MB.defaults.styleLibrary().buildingTypes.find((x) => x.id === 'civic-airport');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    // 125 -> 126: a Navy base type and a design of one (placed by hand, never by zoning)
    125(w) {
      const m = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-navy-base');
      w.designs = w.designs || [];
      if (m && !w.designs.some((x) => x.id === m.id)) w.designs.push(m);
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'civic-navy-base');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    // 127 -> 128: the small fire station, police station and hospital have rooms (they were furnished as a warehouse and as
    // offices): each design as it came gets them, and with it the ones standing from it; one changed by hand stays as it is
    127(w) {
      const now = MB.defaults.civicDesigns ? MB.defaults.civicDesigns() : [], shape = (q) => JSON.stringify([q.footprint, q.floors, q.floorHeight, q.sections, q.facadeRules], (k, v) => (k === 'id' ? undefined : v));
      for (const id of ['d-fire-small', 'd-police-small', 'd-hospital-small']) { const m = now.find((x) => x.id === id), d = (w.designs || []).find((x) => x.id === id); if (m && d && !(d.inside || []).length && shape(d) === shape(m)) { d.inside = m.inside; d.insideStyle = m.insideStyle; } }
    },
    // 122 -> 123: the large police station has rooms: a design of its own. The empty one it replaces goes, unless a
    // building stands made from it or it was changed. The museum and the high school get their basements, if they are still as they came
    122(w) {
      const now = MB.defaults.civicDesigns ? MB.defaults.civicDesigns() : [], mark = (t) => { let x = 2166136261; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619) >>> 0; return x; };
      // (a mark of the rooms each had as it came: one that was changed by hand keeps its own)
      for (const [id, was] of [['d-museum', 3125911860], ['d-high-school-small', 3980674495]]) { const d = (w.designs || []).find((x) => x.id === id), fresh = now.find((x) => x.id === id); if (d && fresh && Array.isArray(d.inside) && mark(JSON.stringify(d.inside)) === was) d.inside = JSON.parse(JSON.stringify(fresh.inside)); }
      const m = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-police-station');
      w.designs = w.designs || [];
      if (!m || w.designs.some((x) => x.id === m.id)) return;
      const k = w.designs.findIndex((x) => x.id === 'd-police-large'), old = w.designs[k];
      if (old) {
        const b = w.buildings || [], used = (Array.isArray(b) ? b : Object.values(b)).some((q) => q && q.designId === old.id), xs = (old.footprint || []).map((p) => p[0]), same = !old.inside && old.name === 'Police station (large)' && old.floors === 2 && (old.footprint || []).length === 4 && Math.max(...xs) - Math.min(...xs) === 40 && (old.sections || []).length === 1 && old.wallMaterial === 'brick';
        if (same && !used) { w.designs.splice(k, 1, m); return; }
        if (old.name === m.name) old.name = 'Police station (large, no rooms)';
      }
      w.designs.push(m);
    },
    // 120 -> 121: a design of a small high school with its grounds (placed by hand, never by zoning)
    120(w) {
      const school = MB.defaults.civicDesigns && MB.defaults.civicDesigns().find((x) => x.id === 'd-high-school-small');
      w.designs = w.designs || [];
      if (school && !w.designs.some((x) => x.id === school.id)) w.designs.push(school);
    },
    // 118 -> 119: Northeast Colonial's shops: fewer antiques, clothes and realtors, with cafes, bakeries
    // and gifts among them (the map's own copy of the type, unless its trades were changed by hand;
    // shops already standing keep what they are)
    // And Tokyo's station fronts get the alley pubs, three in a row on a double lot (what stands stays)
    118(w) {
      const lb = w.styleLibrary;
      if (lb && Array.isArray(lb.buildingTypes) && Array.isArray(lb.biomes) && lb.biomes.some((q) => q.id === 'tky-ekimae') && !lb.buildingTypes.some((t) => t.id === 'tke-alley-row')) lb.buildingTypes.push(JSON.parse(JSON.stringify(MB.defaults.styleLibrary().buildingTypes.find((t) => t.id === 'tke-alley-row'))));
      const lib = w.styleLibrary, id = 'northeast-colonial-shop', mine = lib && Array.isArray(lib.buildingTypes) && lib.buildingTypes.find((t) => t.id === id);
      if (!mine || !Array.isArray(mine.trades) || mine.trades.map((x) => x.v + ':' + (x.w == null ? 1 : x.w)).join() !== 'antique:3,boutique:3,marine:1.6,realtor:1.6') return;
      mine.trades = JSON.parse(JSON.stringify(MB.defaults.styleLibrary().buildingTypes.find((t) => t.id === id).trades));
    },
    // 117 -> 118: bookshops in more packs (VENUE_FIXTURES_PLAN.md 3b): the suburban strips, Chicago's
    // shop rows, River North and its loft stores, Teton Village, Portland's mixed-use row, LA's
    // Broadway, SF Chinatown, San Diego, Honolulu. The map's own copies of those types get the books
    // trade (unless they have it); shops already standing keep what they rolled
    117(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = MB.defaults.styleLibrary();
      for (const id of ['sub-plaza', 'sub-small-strip', 'jtv-village-shops', 'chf-store-and-flats', 'chf-taxpayer-row', 'chf-streetcar-block', 'chf-terra-cotta-block', 'chb-taxpayer-row', 'chb-shops-and-offices', 'chb-commercial-block', 'chl-river-north-shops', 'chl-loft-store', 'pnw-mixed-use', 'lad-broadway-shop', 'sfd-chinatown-shop', 'sdb-surf-town-block', 'sdd-gaslamp-block', 'hnw-shopping-arcade', 'hnn-shop-block']) {
        const mine = lib.buildingTypes.find((t) => t.id === id), def = d.buildingTypes.find((t) => t.id === id);
        const bk = def && (def.trades || []).find((x) => x.v === 'books');
        if (!mine || !bk || !Array.isArray(mine.trades) || mine.trades.some((x) => x.v === 'books')) continue;
        mine.trades.push(Object.assign({}, bk));
      }
    },
    // 116 -> 117: coastal New England's roadside pads (DRIVE_THRU_PLAN.md step 4): banks with
    // drive-ups, fast food, coffee-and-donut drive-throughs and a pharmacy in commercial low
    116(w) {
      fillZones(w, ['coastal-new-england']);
    },
    // 115 -> 116: the business mix audit, batch 5: Tokyo's kissaten and station-street bakeries
    115(w) {
      fillZones(w, ['tky-residential', 'tky-shitamachi']);
    },
    // 114 -> 115: the business mix audit, batch 4: the West Coast's taquerias, bars and bakeries,
    // Honolulu's coffee, the suburbs' neighborhood strips, the farm town's tavern and cafe
    114(w) {
      fillZones(w, ['la-flats', 'sf-rows', 'hnl-waikiki', 'hnl-neighborhoods', 'suburban-midwest', 'desert-southwest', 'pacific-northwest', 'southern-gulf', 'rural-farmland']);
    },
    // 113 -> 114: the business mix audit, batch 3: New Orleans' restaurants, oyster bars and cafes,
    // DC's coffee, bars and lunch places, Jackson's saloons, steakhouses and apres-ski bars
    113(w) {
      fillZones(w, ['nola-quarter', 'nola-garden', 'dc-rowhouse', 'dc-downtown', 'jh-town', 'jh-village']);
    },
    // 112 -> 113: the business mix audit, batch 2 (BUSINESS_MIX_AUDIT.md): New York's and Chicago's
    // coffee, bakeries, taquerias, bars, barbers and lunch places. New zoning picks them; what stands
    // keeps its shops.
    112(w) {
      fillZones(w, ['nyc-brownstone', 'nyc-outer-boroughs', 'nyc-manhattan-towers', 'chi-flats', 'chi-bungalow', 'chi-loop']);
    },
    // 111 -> 112: houses are not walk-in (HOUSES_PLAN.md), but a map saved while they were kept each
    // house's roll (b.interior {recipe: 'home'}), and the room was built from it: those rolls go.
    111(w) {
      for (const b of w.buildings || []) if (b.interior && b.interior.recipe === 'home') b.interior = null;
    },
    // 110 -> 111: the types cut to the size the place really is (MB.defaults.shrunk: a branch bank,
    // a pawn shop, a corner shop; their widths and depths only ever come down) and the wide
    // commercial blocks that were one shop made a row of storefronts (MB.defaults.split: their
    // unitWidth, when the map's copy has none). What stands keeps its footprint (rolled once).
    110(w) {
      const types = (w.styleLibrary && w.styleLibrary.buildingTypes) || [], d = legacyLibrary().buildingTypes;
      for (const id of MB.defaults.shrunk) {
        const t = types.find((x) => x.id === id), n = d.find((x) => x.id === id);
        if (!t || !n) continue;
        for (const k of ['minWidth', 'maxWidth', 'minDepth', 'maxDepth']) if (typeof t[k] === 'number' && typeof n[k] === 'number' && t[k] > n[k]) t[k] = n[k];
      }
      for (const [id, uw] of Object.entries(MB.defaults.split)) {
        const t = types.find((x) => x.id === id);
        if (t && !(t.unitWidth > 0)) t.unitWidth = uw;
      }
    },
    // 108 -> 109: the business mix audit (BUSINESS_MIX_AUDIT.md), New England: Main Street rows of
    // coffee, bakeries, grocers, restaurants, pubs and taverns, barbers and salons, and a harbor
    // tavern, a coffee cottage, an old tavern, the North End's Italian places; the coastal general
    // store recycled into the colonial villages. New zoning picks them; what stands keeps its shops.
    108(w) {
      fillZones(w, ['coastal-new-england', 'northeast-colonial', 'classic-northeast-urban', 'bos-brick-rows', 'bos-three-deckers', 'bos-downtown']);
    },
    // 107 -> 108: Satoyama's hillside tea farm (rjs-tea-farm: tea hedge rows along the contour,
    // frost fans) and tea factory (rjs-tea-factory: a ridge ventilator); the town petrol station
    // (jp-town-gas, on a double lot) in Satoyama's and the ports' shops
    107(w) {
      fillZones(w, ['rj-satoyama', 'rj-port']);
    },
    // 106 -> 107: the shared konbini recycled into the old town's modern streets (commercial
    // medium) and the onsen towns' (commercial low)
    106(w) {
      fillZones(w, ['rj-oldtown', 'rj-onsen']);
    },
    // 105 -> 106: the rice terraces viewpoint (a rural Japan landmark design, d-rj-terrace-view)
    105(w) {
      if (Array.isArray(w.designs) && !w.designs.some((y) => y.id === 'd-rj-terrace-view')) { const x = everyMapLandmarks().find((y) => y.id === 'd-rj-terrace-view'); if (x) w.designs.push(x); }
    },
    // 104 -> 105: the Regional Roadside Town's batting centre (rjr-batting: a hall on its car park,
    // a tall net cage behind)
    104(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes) || lib.buildingTypes.some((x) => x.id === 'rjr-batting')) return;
      if (!(lib.biomes || []).some((b) => b.id === 'rj-roadside')) return;
      const t = d.buildingTypes.find((x) => x.id === 'rjr-batting'), at = lib.buildingTypes.findIndex((x) => x.id === 'rjr-home-center');
      if (t) lib.buildingTypes.splice(at >= 0 ? at : lib.buildingTypes.length, 0, JSON.parse(JSON.stringify(t)));
    },
    // 103 -> 104: the Ryukyu village's community hall also builds in the medium office zone (the
    // village office stood alone there)
    103(w) {
      const lib = w.styleLibrary, t = lib && (lib.buildingTypes || []).find((x) => x.id === 'okv-community-hall');
      if (t && Array.isArray(t.fills) && !t.fills.some((f) => f.biome === 'oki-village' && f.use === 'office' && f.density === 'medium')) t.fills.push({ use: 'office', density: 'medium', w: 1, biome: 'oki-village' });
    },
    // 102 -> 103: the rural Japan local line's stations have one platform (a single track, no
    // passing loop yet: RURAL_JAPAN_PACKS_PLAN.md phase 6)
    102(w) {
      const lib = w.styleLibrary;
      if (!lib) return;
      for (const b of lib.biomes || []) if (/^rj-/.test(b.id) && b.transit && b.transit.commuter === 'jp-dmu' && b.transit.platforms === undefined) b.transit.platforms = 1;
    },
    // 101 -> 102: the snow shed road type (rural Japan, Snow Country: a mountain road under a
    // concrete roof, a wall on the hill side)
    101(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary(), rts = lib && lib.roadTypes;
      if (!Array.isArray(rts) || rts.some((x) => x.id === 'jp-snowshed')) return;
      const rt = d.roadTypes.find((x) => x.id === 'jp-snowshed'), at = rts.findIndex((x) => x.id === 'jp-arterial');
      if (rt) rts.splice(at >= 0 ? at : rts.length, 0, JSON.parse(JSON.stringify(rt)));
    },
    // 100 -> 101: the rural Japan local line's platform canopies in painted grey-green steel, not the
    // line's colour (RURAL_JAPAN_PACKS_PLAN.md phase 8)
    100(w) {
      const lib = w.styleLibrary;
      if (!lib) return;
      for (const b of lib.biomes || []) if (/^rj-/.test(b.id) && b.transit && b.transit.commuter === 'jp-dmu' && b.transit.canopy === undefined) b.transit.canopy = '#5e6b62';
    },
    // 99 -> 100: the rural Japan landmark designs (RURAL_JAPAN_PACKS_PLAN.md phase 7): castle keep,
    // village shrine, gassho house, hot-water field, fire-watch ladder, wooden station, breakwater
    // lighthouse (every map has them).
    99(w) {
      if (Array.isArray(w.designs)) for (const x of everyMapLandmarks()) if ((MB.defaults.ruralJapanLandmarks || []).includes(x.id) && !w.designs.some((y) => y.id === x.id)) w.designs.push(x);
    },
    // 98 -> 99: the rural Japan local line (RURAL_JAPAN_PACKS_PLAN.md phase 6): every rural pack's
    // railway (one unfenced track, no wire, two-car diesel railcars, short platforms) and the
    // wooden country station the railway puts at a platform's end.
    98(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      let rural = false;
      for (const b of lib.biomes || []) {
        if (!/^rj-/.test(b.id)) continue;
        rural = true;
        const db = d.biomes.find((x) => x.id === b.id);
        if (db && db.transit && b.transit === undefined) b.transit = JSON.parse(JSON.stringify(db.transit));
      }
      if (rural && Array.isArray(lib.buildingTypes) && !lib.buildingTypes.some((x) => x.id === 'rj-station-wood')) {
        const dt = d.buildingTypes.find((x) => x.id === 'rj-station-wood');
        if (dt) lib.buildingTypes.push(JSON.parse(JSON.stringify(dt)));
      }
    },
    // 97 -> 98: the sixth rural Japan pack (RURAL_JAPAN_PACKS_PLAN.md phase 5b): Regional Roadside
    // Town, its types (siding houses with carports, the drug store, home centre and funeral hall on
    // their car parks, the machinery dealer and industrial park), presets, the shared types it
    // recycles taking its fills.
    97(w) {
      addPacks(w, MB.defaults.ruralJapanPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'rj-roadside' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 96 -> 97: the fifth rural Japan pack (RURAL_JAPAN_PACKS_PLAN.md phase 5): Onsen Towns, its
    // types (wooden ryokan with timber balconies, public bathhouses under a curved gable, souvenir
    // shops, concrete ryokan with a tiled crown, the tourist office's foot bath), presets, the shared
    // types it recycles taking its fills.
    96(w) {
      addPacks(w, MB.defaults.ruralJapanPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'rj-onsen' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 95 -> 96: the fourth rural Japan pack (RURAL_JAPAN_PACKS_PLAN.md phase 4): Fishing Port
    // Towns, its types (shore houses, funaya boathouses at the water with their boats, the fish
    // market's breakwater with tetrapods and a lighthouse, net sheds and boatyards, seafood shops),
    // presets, the shared types it recycles taking its fills.
    95(w) {
      addPacks(w, MB.defaults.ruralJapanPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'rj-port' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 94 -> 95: the third rural Japan pack (RURAL_JAPAN_PACKS_PLAN.md phase 3): Snow Country, its
    // types (houses on a raised concrete base, gangi snow arcades, gassho houses under steep thatch,
    // Hokkaido no-fall roofs, resort condos), presets, the shared types it recycles taking its fills.
    94(w) {
      addPacks(w, MB.defaults.ruralJapanPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'rj-snow' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 93 -> 94: the second rural Japan pack (RURAL_JAPAN_PACKS_PLAN.md phase 2): Castle & Post
    // Towns, its types (machiya with mushiko and a pent roof, kura-zukuri in black plaster under a
    // heavy ridge, udatsu firewalls, the brewer's cedar ball, samurai houses behind black board
    // fences), presets, the shared types it recycles taking its fills, the black board fence.
    93(w) {
      addPacks(w, MB.defaults.ruralJapanPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'rj-oldtown' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 92 -> 93: the first rural Japan pack (RURAL_JAPAN_PACKS_PLAN.md phase 1): Satoyama Farm
    // Villages, its types (minka under thatch or tile, the headman's gatehouse, paddy farms, the rice
    // silo), presets, the shared types it recycles taking its fills, and the stone terrace wall.
    // Nothing in the map uses them yet.
    92(w) {
      addPacks(w, MB.defaults.ruralJapanPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'rj-satoyama' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 91 -> 92: Northeast Colonial's gas lamps and brick sidewalks, and the dense downtown's steel
    // cobra-head poles (US_PACK_DETAIL_AUDIT.md). A pack given lamps by hand keeps them.
    91(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      const d = MB.defaults.styleLibrary();
      for (const id of ['northeast-colonial', 'dense-downtown']) {
        const b = lib.biomes.find((x) => x.id === id), db = d.biomes.find((x) => x.id === id);
        if (!b || !db || b.streetLamps != null) continue;
        b.streetLamps = db.streetLamps;
        if (db.sidewalks && b.sidewalks == null) b.sidewalks = db.sidewalks;
      }
    },
    // 90 -> 91: San Francisco plants its own street trees (REGION_PACK_GUIDE.md 8a): the Brisbane box,
    // Victorian box, New Zealand Christmas tree and red flowering gum with the plane, ficus and ginkgo,
    // in place of the park trees (Monterey cypress, eucalyptus) and the queen palm. A pack whose
    // trees were changed by hand keeps them.
    90(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      const d = MB.defaults.styleLibrary();
      for (const id of ['sf-rows', 'sf-downtown']) {
        const b = lib.biomes.find((x) => x.id === id), db = d.biomes.find((x) => x.id === id);
        if (!b || !db) continue;
        const j = JSON.stringify(b.treeSpecies || '');
        if (j.includes('monterey-cypress') && !j.includes('brisbane-box')) b.treeSpecies = JSON.parse(JSON.stringify(db.treeSpecies));
        // (sf-rows' front gardens: the fog belt's plants behind an iron railing)
        if (db.garden && b.garden == null) b.garden = db.garden;
        if (db.frontFence && b.frontFence == null) b.frontFence = JSON.parse(JSON.stringify(db.frontFence));
      }
    },
    // 89 -> 90: Jackson's hitching rails along the town square's kerbs (biome.hitchRails, furniture.js
    // streetProps) and the log ranch gates over the valley lots' driveways (biome.ranchGate, garden.js)
    89(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      const t = lib.biomes.find((x) => x.id === 'jh-town'), v = lib.biomes.find((x) => x.id === 'jh-valley');
      if (t && t.hitchRails == null) t.hitchRails = true;
      if (v && v.ranchGate == null) v.ranchGate = true;
    },
    // 88 -> 89: Jackson's yards are mountain yards (biome.garden 'mountain', garden.js): buck-and-rail
    // and split-rail fences, no hedges or pickets, sagebrush, juniper, wildflowers and boulders
    88(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      for (const id of ['jh-town', 'jh-valley', 'jh-village']) { const b = lib.biomes.find((x) => x.id === id); if (b && b.garden == null) b.garden = 'mountain'; }
    },
    86(w) {
      const lib = w.styleLibrary;
      if (!lib) return;
      const b = Array.isArray(lib.biomes) && lib.biomes.find((x) => x.id === 'lv-strip');
      if (b && b.garden == null) b.garden = 'desert';
      for (const id of ['lvs-casino-podium', 'lvv-locals-casino', 'lvs-wedding-chapel']) { const t = Array.isArray(lib.buildingTypes) && lib.buildingTypes.find((x) => x.id === id); if (t && t.parking == null) t.parking = true; }
    },
    // 84 -> 85: LA's dingbats park their cars in a row of bays tucked under the front (type.tuckUnder),
    // on the ground (no foundation), a narrow stoop at the door beside them, no front balconies; the
    // Craftsman bungalows' porches (type.craftsmanPorch) get knee walls and tapered columns on piers
    84(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const t = lib.buildingTypes.find((x) => x.id === 'laf-dingbat');
      if (t && t.tuckUnder == null) {
        t.tuckUnder = true;
        if (t.foundation === 0.3) t.foundation = 0;
        // (a narrow stoop at its door, beside the bays, no balconies over the name and the starburst)
        if (JSON.stringify(t.porchKinds) === '[["door",1]]') t.porchKinds = [['stoop', 1]];
        if (t.odds && t.odds.balconies === 0.4) t.odds.balconies = 0;
      }
      // the Craftsman bungalows' front porches: knee walls, tapered columns on brick or stone piers
      for (const id of ['laf-craftsman-bungalow', 'sdb-craftsman', 'pnw-craftsman-bungalow', 'smw-craftsman-bungalow', 'ngd-craftsman-bungalow']) { const c = lib.buildingTypes.find((x) => x.id === id); if (c && c.craftsmanPorch == null) c.craftsmanPorch = true; }
    },
    // 83 -> 84: the French Quarter's banquettes are brick
    83(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.biomes)) return;
      const b = lib.biomes.find((x) => x.id === 'nola-quarter'), db = d.biomes.find((x) => x.id === 'nola-quarter');
      if (b && db && b.sidewalks == null) b.sidewalks = db.sidewalks;
    },
    82(w) {
      // Boston's deckers got Chicago's stacked back porches (and the clotheslines off them)
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const id of ['btd-three-decker', 'btd-queen-anne-decker', 'btd-two-decker']) {
        const t = lib.buildingTypes.find((x) => x.id === id), dt = d.buildingTypes.find((x) => x.id === id);
        if (t && dt && t.backPorches == null) t.backPorches = dt.backPorches;
      }
    },
    81(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.biomes)) return;
      const b = lib.biomes.find((x) => x.id === 'nyc-brownstone'), db = d.biomes.find((x) => x.id === 'nyc-brownstone');
      if (b && db && b.sidewalks == null) b.sidewalks = db.sidewalks;
    },
    80(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.biomes)) return;
      for (const id of ['nyc-brownstone', 'nyc-manhattan-towers']) {
        const b = lib.biomes.find((x) => x.id === id), db = d.biomes.find((x) => x.id === id);
        if (b && db && b.streetLamps == null) b.streetLamps = db.streetLamps;
      }
    },
    79(w) {
      if (Array.isArray(w.designs)) for (const x of everyMapLandmarks()) if ((MB.defaults.okinawaLandmarks || []).includes(x.id) && !w.designs.some((y) => y.id === x.id)) w.designs.push(x);
    },
    78(w) {
      addPacks(w, MB.defaults.okinawaPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'oki-coast' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 77 -> 78: the third Okinawa pack (OKINAWA_PACKS_PLAN.md phase 4): Ryukyu Villages, its types
    // (kitchen houses, the amahaji eave, fukugi windbreaks, a pottery's climbing kiln), presets,
    // the shared types it recycles taking its fills, and the coral-sand lane road type.
    77(w) {
      addPacks(w, MB.defaults.okinawaPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      if (Array.isArray(lib.buildingTypes)) for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'oki-village' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
      const rts = lib.roadTypes;
      if (Array.isArray(rts) && !rts.some((x) => x.id === 'sand-lane')) {
        const rt = d.roadTypes.find((x) => x.id === 'sand-lane'), at = rts.findIndex((x) => x.id === 'jp-lane');
        if (rt) rts.splice(at >= 0 ? at : rts.length, 0, JSON.parse(JSON.stringify(rt)));
      }
    },
    76(w) {
      addPacks(w, MB.defaults.okinawaPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'oki-naha' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 75 -> 76: the first Okinawa pack (OKINAWA_PACKS_PLAN.md phase 1): Okinawa Concrete Towns,
    // its types (water tanks, shisa, breeze-block screens, roof terraces, rebar stubs and outside
    // stairs as odds; rolling shutters; jalousie windows), presets, and the shared types it
    // recycles taking its fills. Nothing in the map uses them yet.
    75(w) {
      addPacks(w, MB.defaults.okinawaPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'oki-town' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    74(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      for (const b of lib.biomes || []) {
        const db = d.biomes.find((x) => x.id === b.id);
        if (db && db.trucks && b.trucks === undefined && (MB.defaults.tokyoPacks || []).includes(b.id)) b.trucks = db.trucks;
      }
    },
    73(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      for (const b of lib.biomes || []) {
        const db = d.biomes.find((x) => x.id === b.id);
        if (!db || !db.transit || !b.transit || !(MB.defaults.tokyoPacks || []).includes(b.id)) continue;
        for (const k of ['entrance', 'car', 'concourse', 'streetcar']) if (db.transit[k] !== undefined && b.transit[k] === undefined) b.transit[k] = db.transit[k];
        if (b.transit.commuter === 'jp-private' && db.transit.commuter) b.transit.commuter = db.transit.commuter;
      }
      // and the Tokyo landmark designs (every map has them)
      if (Array.isArray(w.designs)) for (const x of everyMapLandmarks()) if ((MB.defaults.tokyoLandmarks || []).includes(x.id) && !w.designs.some((y) => y.id === x.id)) w.designs.push(x);
    },
    // 72 -> 73: the fifth Tokyo pack (TOKYO_PACKS_PLAN.md phase 5): Tokyo Bayside & Works, its types
    // (the logistics centre carries odds.truckRamp), presets, and the shared types it recycles
    // taking its fills. Nothing in the map uses them yet.
    72(w) {
      addPacks(w, MB.defaults.tokyoPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'tky-bayside' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 71 -> 72: the fourth Tokyo pack (TOKYO_PACKS_PLAN.md phase 4): Tokyo Business Core, its types
    // (the podium towers carry type.podium) and presets, and the shared types it recycles taking
    // its fills. Nothing in the map uses them yet.
    71(w) {
      addPacks(w, MB.defaults.tokyoPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'tky-marunouchi' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 70 -> 71: Tokyo phase 3b: the Tokyo packs' elevated lines are concrete rigid-frame viaducts
    // (biome.transit.viaduct 'jp-rc', with shops under them), and the station fronts' department
    // stores, fashion towers, electronics stores and some zakkyo carry a video screen (odds.screen).
    // A key the map already has is left alone.
    70(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      for (const b of lib.biomes || []) {
        const db = d.biomes.find((x) => x.id === b.id);
        if (db && db.transit && db.transit.viaduct && b.transit && b.transit.viaduct === undefined) b.transit.viaduct = db.transit.viaduct;
      }
      for (const t of lib.buildingTypes || []) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (dt && dt.odds && dt.odds.screen != null && !(t.odds && t.odds.screen != null)) t.odds = Object.assign({}, t.odds, { screen: dt.odds.screen });
      }
    },
    // 69 -> 70: the third Tokyo pack (TOKYO_PACKS_PLAN.md phase 3a): Tokyo Station Fronts, its
    // types and presets, and the shared types it recycles taking its fills. Nothing in the map uses
    // them yet.
    69(w) {
      addPacks(w, MB.defaults.tokyoPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'tky-ekimae' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    // 68 -> 69: the second Tokyo pack (TOKYO_PACKS_PLAN.md phase 2): Tokyo Shitamachi Lanes, its
    // types and presets, the shared types it recycles taking its fills, and the covered shopping
    // street road type (jp-shotengai). Nothing in the map uses them yet.
    68(w) {
      addPacks(w, MB.defaults.tokyoPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      if (Array.isArray(lib.buildingTypes)) for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (f.biome === 'tky-shitamachi' && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
      const rts = lib.roadTypes;
      if (Array.isArray(rts) && !rts.some((x) => x.id === 'jp-shotengai')) {
        const rt = d.roadTypes.find((x) => x.id === 'jp-shotengai'), at = rts.findIndex((x) => x.id === 'jp-arterial');
        if (rt) rts.splice(at >= 0 ? at : rts.length, 0, JSON.parse(JSON.stringify(rt)));
      }
    },
    67(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      for (const b of lib.biomes || []) {
        const db = d.biomes.find((x) => x.id === b.id);
        if (db && b.id === 'tky-residential' && b.transit === undefined && db.transit) b.transit = JSON.parse(JSON.stringify(db.transit));
      }
      // and the small station building the railway puts at a platform's end
      if (Array.isArray(lib.buildingTypes) && (lib.biomes || []).some((b) => b.id === 'tky-residential') && !lib.buildingTypes.some((x) => x.id === 'jp-station-small')) {
        const dt = d.buildingTypes.find((x) => x.id === 'jp-station-small');
        if (dt) lib.buildingTypes.push(JSON.parse(JSON.stringify(dt)));
      }
    },
    66(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib) return;
      if (lib.biomes && lib.biomes.some((b) => b.id === 'tky-residential')) addPacks(w, MB.defaults.tokyoPacks);
      const fill = (have, want, keys) => { for (const k of keys) if (want[k] !== undefined && have[k] === undefined) have[k] = JSON.parse(JSON.stringify(want[k])); };
      for (const b of lib.biomes || []) {
        const db = d.biomes.find((x) => x.id === b.id);
        if (!db || b.id !== 'tky-residential') continue;
        fill(b, db, ['garden']);
        // the traditional house kit: its walls and windows on the pack's lists, no white trim
        for (const k of ['wallMaterials', 'windowStyles']) if (Array.isArray(b[k]) && db[k] && !JSON.stringify(b[k]).includes('"jp-')) b[k] = JSON.parse(JSON.stringify(db[k]));
        if (Array.isArray(b.trimColors) && JSON.stringify(b.trimColors).includes('white-trim')) b.trimColors = JSON.parse(JSON.stringify(db.trimColors));
        if (Array.isArray(b.treeSpecies) && JSON.stringify(b.treeSpecies).includes('japanese-black-pine')) b.treeSpecies = JSON.parse(JSON.stringify(db.treeSpecies)); // (the black pine read as a fir: the clipped niwaki stand in for it)
        if (b.frontFence && db.frontFence && !b.frontFence.styles.some((x) => x[0] === 'hedge-ikegaki')) b.frontFence = JSON.parse(JSON.stringify(db.frontFence));
      }
      for (const t of lib.buildingTypes || []) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !/^tkr-/.test(t.id)) continue;
        fill(t, dt, ['jpGarden', 'foundation', 'backPorches']);
        if (t.id === 'tkr-laundry-works' && dt.odds) t.odds = Object.assign({}, t.odds || {}, { smokestack: 0 });
        if ((t.id === 'tkr-prewar-villa' || t.id === 'tkr-modern-house') && t.odds && t.odds.porch > 0) t.odds = Object.assign({}, t.odds, { porch: 0 }); // (no American front porch)
        if ((t.id === 'tkr-showa-house' || t.id === 'tkr-prewar-villa') && !(t.wallMaterials || []).includes('jp-plaster-timber')) {
          // dressed as traditional houses: plaster and timber or cedar boards, lattice and shoji windows, dark trim
          Object.assign(t, { wallMaterials: dt.wallMaterials.slice(), windowStyles: dt.windowStyles.slice(), trimColors: JSON.parse(JSON.stringify(dt.trimColors)) });
          if (t.id === 'tkr-showa-house') delete t.wallColors;
        }
        if (t.id === 'tkr-kyosho' && t.minWidth === 4.5) Object.assign(t, { minWidth: dt.minWidth, maxWidth: dt.maxWidth });
      }
    },
    65(w) {
      addPacks(w, MB.defaults.tokyoPacks);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary(), packs = MB.defaults.tokyoPacks;
      if (lib && Array.isArray(lib.buildingTypes)) for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (packs.includes(f.biome) && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
    },
    64(w) {
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary(), rts = lib && lib.roadTypes;
      if (!Array.isArray(rts)) return;
      const at = rts.findIndex((t) => t.id === 'residential-street');
      const add = d.roadTypes.filter((t) => ['jp-roji', 'jp-lane', 'jp-street', 'jp-arterial'].includes(t.id) && !rts.some((x) => x.id === t.id)) // (the four of 64; the covered shopping street came in 68).map((t) => JSON.parse(JSON.stringify(t)));
      rts.splice(at >= 0 ? at : rts.length, 0, ...add);
    },
    63(w) {
      addPacks(w, MB.defaults.westPacks);
      // the generic and Southwest types the packs recycle (gas station, warehouse, office park...) take their fills
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary(), packs = MB.defaults.westPacks;
      if (lib && Array.isArray(lib.buildingTypes)) for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt || !Array.isArray(t.fills)) continue;
        for (const f of dt.fills || []) if (packs.includes(f.biome) && !t.fills.some((g) => g.biome === f.biome && g.use === f.use && g.density === f.density)) t.fills.push(f);
      }
      w.designs = w.designs || [];
      for (const x of everyMapLandmarks()) if (!w.designs.some((y) => y.id === x.id)) w.designs.push(x);
    },
    // 62 -> 63: garages on the alley behind the Chicago houses (type.alleyGarage) and stacked back
    // porches on the flats (type.backPorches); penthouses on Washington's downtown boxes
    // (odds.penthouse); abat-vents (odds.abatVent), French doors and scored stucco on the Creole types; Chicago's
    // park fieldhouse among the landmark designs; ground of their own for the Southwest and farmland;
    // New Orleans galleries carried round the corner (type.cornerGallery); Washington's downtown
    // corners cut on the diagonal (type.cornerChamfer); Creole courtyard houses (type.rearCourt) and parapet gable ends (odds.parapetGables); the hacienda's court opening more often (type.courtMin); trolleys for Classic Northeast urban, light rail for the Northwest and grain trains for farm country (biome.transit); quoins and bracketed front overhangs on the shotguns (odds.quoins, odds.frontOverhang); the side-hall shotgun's side gallery (type.sideGallery); Eastlake spindle friezes (type.porchFrieze); the boulevard with a neutral ground (road type 'neutral-ground', type.medianTrees) and the levee (road type 'levee', type.levee); the Northwest's ferry terminal and the Gulf's ferry landing (type.ferry).
    62(w) {
      w.designs = w.designs || [];
      for (const x of everyMapLandmarks()) if (!w.designs.some((y) => y.id === x.id)) w.designs.push(x);
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const OLD = { 'nfq-creole-cottage': 'double-hung-6over6', 'nfq-two-bay-cottage': 'double-hung-6over6', 'nfq-creole-townhouse': 'double-hung-6over6,arched', 'nfq-courtyard-mansion': 'double-hung-6over6,arched', 'nsg-creole-cottage': 'double-hung-6over6', 'nfq-creole-bar': 'double-hung-6over6', 'nfq-townhouse-offices': 'double-hung-6over6' };
      const OLD_WALLS = { 'nfq-courtyard-mansion': 'stucco,stucco,brick', 'nfq-creole-townhouse': 'stucco', 'nfq-greek-bank': 'granite,stone,stucco', 'nfq-store-house': 'stucco,brick' };
      for (const t of lib.buildingTypes) {
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (!dt) continue;
        if (dt.alleyGarage != null && t.alleyGarage == null) t.alleyGarage = dt.alleyGarage;
        if (dt.backPorches != null && t.backPorches == null) t.backPorches = dt.backPorches;
        if (dt.cornerGallery != null && t.cornerGallery == null) t.cornerGallery = dt.cornerGallery; // (New Orleans galleries round a corner)
        if (dt.cornerChamfer != null && t.cornerChamfer == null) t.cornerChamfer = dt.cornerChamfer; // (Washington's cut corners)
        if (dt.rearCourt != null && t.rearCourt == null) t.rearCourt = dt.rearCourt; // (a courtyard behind a carriageway)
        if (dt.sideGallery != null && t.sideGallery == null) t.sideGallery = dt.sideGallery; // (a side-hall shotgun's gallery)
        if (dt.porchFrieze != null && t.porchFrieze == null) t.porchFrieze = dt.porchFrieze; // (an Eastlake porch's spindle frieze)
        if (dt.courtMin != null && t.courtMin == null) t.courtMin = dt.courtMin; // (the hacienda's court on a narrower house)
        if (t.id === 'dsw-hacienda' && t.garages && t.garages.attached === 0.9 && t.garages.detached === 0.05) t.garages = Object.assign({}, dt.garages); // (and its garage stands apart more often)
        for (const k of ['penthouse', 'abatVent', 'parapetGables', 'quoins', 'frontOverhang']) if (dt.odds && dt.odds[k] != null && !(t.odds && t.odds[k] != null)) t.odds = Object.assign({}, t.odds, { [k]: dt.odds[k] });
        // (French doors and scored stucco only where the type still has its old lists)
        if (OLD[t.id] && (t.windowStyles || []).join(',') === OLD[t.id]) t.windowStyles = dt.windowStyles.slice();
        if (OLD_WALLS[t.id] && (t.wallMaterials || []).join(',') === OLD_WALLS[t.id]) t.wallMaterials = dt.wallMaterials.slice();
      }
      // new types for packs the map already has (the Northwest's ferry terminal, the Gulf's ferry
      // landing and shrimp dock, New Orleans' streetcar barn)
      for (const id of ['pnw-ferry-terminal', 'sgf-ferry-landing', 'sgf-shrimp-dock', 'nsg-streetcar-barn']) {
        const dt = d.buildingTypes.find((t) => t.id === id);
        if (!dt || lib.buildingTypes.some((t) => t.id === id) || !(dt.fills || []).some((f) => (lib.biomes || []).some((bm) => bm.id === f.biome))) continue;
        lib.buildingTypes.push(JSON.parse(JSON.stringify(dt)));
      }
      // the boulevard with a neutral ground (a streetcar's grass median), after the avenue
      const rts = lib.roadTypes;
      if (Array.isArray(rts) && !rts.some((t) => t.id === 'neutral-ground')) {
        const ng = d.roadTypes.find((t) => t.id === 'neutral-ground'), ai = rts.findIndex((t) => t.id === 'avenue');
        if (ng) rts.splice(ai >= 0 ? ai + 1 : rts.length, 0, JSON.parse(JSON.stringify(ng)));
      }
      // and the levee after it
      if (Array.isArray(rts) && !rts.some((t) => t.id === 'levee')) {
        const lv = d.roadTypes.find((t) => t.id === 'levee'), ai = rts.findIndex((t) => t.id === 'neutral-ground');
        if (lv) rts.splice(ai >= 0 ? ai + 1 : rts.length, 0, JSON.parse(JSON.stringify(lv)));
      }
      // the packs with ground of their own (biome.ground: the Southwest's sand, farm country's stubble)
      for (const bm of lib.biomes || []) {
        const db = d.biomes.find((x) => x.id === bm.id);
        if (db && db.ground && bm.ground == null) bm.ground = db.ground;
        if (db && db.transit && bm.transit == null) bm.transit = JSON.parse(JSON.stringify(db.transit)); // (the Northeast's trolleys, the Northwest's light rail, farm country's grain trains)
      }
      // (and on the Quarter's and the shotguns' lists, which a type's are narrowed from)
      for (const [id, key, v] of [['nola-quarter', 'windowStyles', 'french-door'], ['nola-shotgun', 'windowStyles', 'french-door'], ['nola-quarter', 'wallMaterials', 'scored-stucco']]) {
        const bm = (lib.biomes || []).find((x) => x.id === id), db = d.biomes.find((x) => x.id === id);
        const add = db && (db[key] || []).find((o) => o.v === v);
        if (bm && add && Array.isArray(bm[key]) && !bm[key].some((o) => o.v === v)) bm[key].push(Object.assign({}, add));
      }
    },
    // 61 -> 62: thin zones filled (PACK_AUDIT step 4). New York and Jackson: a carriage house, a
    // savings bank, self-storage, white-brick apartments, a mountain duplex, a county road shop,
    // condo cabins, a ski shop, and types recycled between each city's three packs. Colonial,
    // Boston Brick Rows, Chicago and New Orleans: a type of the same place recycled. The Chicago
    // window on the Chicago School types.
    61(w) {
      fillZones(w, ['nyc-brownstone', 'nyc-outer-boroughs', 'nyc-manhattan-towers', 'jh-town', 'jh-valley', 'jh-village', 'northeast-colonial', 'bos-brick-rows', 'chi-flats', 'chi-bungalow', 'chi-loop', 'nola-quarter', 'nola-shotgun', 'nola-garden']);
      // and the Chicago window (a fixed pane between two narrow sashes) on the Chicago School types
      // still at their old window styles
      const lib = w.styleLibrary, d = MB.defaults.styleLibrary();
      const OLD = { 'chl-chicago-school-office': 'double-hung-1over1,bay', 'chl-state-street-store': 'double-hung-1over1', 'chl-loft-store': 'double-hung-1over1,arched', 'chf-terra-cotta-block': 'storefront,double-hung-1over1' };
      if (lib && Array.isArray(lib.buildingTypes)) for (const t of lib.buildingTypes) {
        if (!OLD[t.id] || (t.windowStyles || []).join(',') !== OLD[t.id]) continue;
        const dt = d.buildingTypes.find((x) => x.id === t.id);
        if (dt) t.windowStyles = dt.windowStyles.slice();
      }
    },
    // 60 -> 61: landmark designs for New York (a Deco spire tower, a Gothic cathedral, a terminal),
    // Chicago (a castellated water tower, a black bundled-tube tower, an art museum), New Orleans (a
    // triple-spired cathedral, a colonial hall) and old New England (a meeting house, a town hall),
    // designs every map has.
    60(w) {
      MIGRATIONS[42](w);
    },
    // 59 -> 60: the city packs' signature transport (biome.transit): New York, Boston, Washington
    // and Chicago subway entrances and cars, New Orleans' streetcars. Packs saved before take the
    // defaults'.
    59(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      const d = MB.defaults.styleLibrary();
      for (const db of d.biomes) {
        if (!db.transit) continue;
        const b = lib.biomes.find((x) => x.id === db.id);
        if (b && b.transit == null) b.transit = JSON.parse(JSON.stringify(db.transit));
      }
    },
    // 58 -> 59: Rural farmland given its own types (RURAL_FARMLAND_PLAN.md): farmhouses, I-houses,
    // manufactured homes, Main Street blocks and opera houses, grain farms and elevators, ethanol
    // plants; the northeast packs' hay barns, orchards and country stores recycled.
    58(w) {
      rebuildPack(w, 'rural-farmland');
    },
    // 57 -> 58: Classic Northeast urban given its own types (CLASSIC_NE_URBAN_PLAN.md): perfect
    // sixes, Italianate rows and villas, Main Street blocks, insurance towers, textile mills; the
    // Boston three-deckers, corner stores and works recycled.
    57(w) {
      rebuildPack(w, 'classic-northeast-urban');
    },
    // 56 -> 57: Southern / Gulf rebuilt (SOUTHERN_GULF_PLAN.md): Greek Revival and Acadian houses,
    // houses on stilts, brick ranches, raised cottages, seafood and barbecue joints, energy-corridor
    // towers, boat works and chemical plants; the New Orleans shotguns and corner stores and the
    // strip pads recycled.
    56(w) {
      rebuildPack(w, 'southern-gulf');
    },
    // 55 -> 56: Desert Southwest rebuilt (DESERT_SOUTHWEST_PLAN.md): haciendas, Pueblo Revival,
    // tile ranches, Sonoran rows, taco shops, resort hotels, corridor offices, data centres and
    // fabs; block walls round the back yards (biome.backFence); the strip pads recycled.
    55(w) {
      rebuildPack(w, 'desert-southwest');
    },
    // 54 -> 55: Pacific Northwest rebuilt (PACIFIC_NORTHWEST_PLAN.md): Craftsman bungalows and
    // Portland boxes, ramblers and split-entries, skinny infill, five-over-ones, espresso stands,
    // brewpubs, tech campuses, valley tilt-ups and mills; the strip pads recycled.
    54(w) {
      rebuildPack(w, 'pacific-northwest');
    },
    // 53 -> 54: Suburban Midwest rebuilt (SUBURBAN_MIDWEST_PLAN.md): its own types in every zone
    // (ranches, split-levels, foursquares, office parks, tilt-ups...), real lot sizes, shared
    // palettes, cobra-head lamps; the generic strip pads (gas, fast food, drug store) recycled.
    53(w) {
      rebuildPack(w, 'suburban-midwest');
    },
    // 33 -> 34: housing complexes in the suburban packs. High density housing takes runs of lots
    // as garden-apartment complexes or townhome communities, and a run too short for either
    // becomes a walk-up with its own parking lot. Lots are laid out again and housing picks its
    // types again.
    // 52 -> 53: shared materials. The packs' brick, roof, trim and shutter colours now name shared
    // palettes ('@red-brick', MB.defaults.palettes) where they can, so improving one improves every
    // pack. A saved pack's list takes the defaults' new one when every colour in it is one the new
    // one already has (it was never given a colour of its own); a list with its own colours stays.
    52(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes) || !MB.buildings || !MB.buildings.expand) return;
      const d = MB.defaults.styleLibrary();
      for (const db of d.biomes) {
        const b = lib.biomes.find((x) => x.id === db.id);
        if (!b) continue;
        for (const f of ['brickColors', 'roofColors', 'trimColors', 'shutterColors']) {
          const nw = db[f], old = b[f];
          if (!Array.isArray(nw) || !nw.some((o) => typeof o.v === 'string' && o.v[0] === '@')) continue;
          if (!Array.isArray(old) || old.some((o) => typeof o.v === 'string' && o.v[0] === '@')) continue;
          const has = new Set(MB.buildings.expand(nw).map((o) => o.v));
          if (old.every((o) => has.has(o.v))) b[f] = nw;
        }
      }
    },
    // 51 -> 52: how a pack fences its front yards moved from code into the pack (biome.frontFence):
    // the New York, Boston, Washington and Garden District packs saved before take the defaults'.
    51(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes)) return;
      const d = MB.defaults.styleLibrary();
      for (const db of d.biomes) {
        if (!db.frontFence) continue;
        const b = lib.biomes.find((x) => x.id === db.id);
        if (b && b.frontFence == null) b.frontFence = db.frontFence;
      }
    },
    // 50 -> 51: the New Orleans packs (French Quarter, Shotgun Neighbourhoods, Garden District &
    // Uptown), their building types and auto-zone presets. Nothing in the map uses them yet.
    50(w) {
      addPacks(w, MB.defaults.nolaPacks);
    },
    // 49 -> 50: the Chicago packs (Chicago Flats, Chicago Bungalow Belt, Chicago Loop & Lakefront),
    // their building types and auto-zone presets. Nothing in the map uses them yet.
    49(w) {
      addPacks(w, MB.defaults.chicagoPacks);
    },
    // 48 -> 49: the DC packs (DC Rowhouse, DC Downtown, DC Federal City), their building types
    // and auto-zone presets, as the Boston packs. Nothing in the map uses them yet.
    48(w) {
      addPacks(w, MB.defaults.dcPacks);
      MIGRATIONS[42](w); // and the DC landmark designs (a great domed hall, a temple memorial, an obelisk)
    },
    // 47 -> 48: the Boston landmark designs (a gold-domed statehouse, a granite obelisk, a brick
    // meeting house, a domed market hall), every map's, as the antler arch.
    47(w) {
      MIGRATIONS[42](w);
    },
    // 46 -> 47: Boston's three-deckers get their bay beside the porch stack, and the Brick Rows and
    // Downtown packs their gas and acorn lamps on cast-iron posts and brick sidewalks.
    46(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes) || !Array.isArray(lib.buildingTypes)) return;
      const d = MB.defaults.styleLibrary();
      for (const id of ['btd-three-decker', 'btd-queen-anne-decker', 'btd-two-decker']) {
        const t = lib.buildingTypes.find((x) => x.id === id), dt = d.buildingTypes.find((x) => x.id === id);
        if (t && dt && t.bow == null) Object.assign(t, { bow: dt.bow, bowShare: dt.bowShare });
      }
      for (const id of ['bos-brick-rows', 'bos-downtown']) {
        const b = lib.biomes.find((x) => x.id === id), db = d.biomes.find((x) => x.id === id);
        if (b && db && b.streetLamps == null) Object.assign(b, { streetLamps: db.streetLamps, sidewalks: db.sidewalks });
      }
    },
    // 45 -> 46: the Boston packs (Brick Rows, Three-Deckers, Downtown & Waterfront), their building
    // types and auto-zone presets, the same way as the Jackson packs. Nothing in the map uses them yet.
    45(w) {
      addPacks(w, MB.defaults.bostonPacks);
    },
    // 44 -> 45: Jackson grows taller. Types still at the floor counts they were built in take the
    // new ones (Town hotels, housing and offices to 4, Teton Village hotels to 8, condos to 7), and
    // the new Town types (workforce apartment block, resort hotel, office block) are added for zones
    // laid out from now on. Buildings of the changed types are resolved again.
    44(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const was = { 'jht-employee-housing': [3, 3], 'jht-western-block': [2, 2], 'jht-lodge-hotel': [3, 3], 'jht-timber-office': [2, 2], 'jhv-wilson-apartments': [2, 2], 'jhv-guest-lodge': [2, 2], 'jtv-condo-lodge': [4, 6], 'jtv-slopeside-hotel': [5, 6], 'jtv-village-shops': [2, 3], 'jtv-timber-office': [2, 3], 'jtv-operations': [2, 2] };
      const touched = new Set(), d = MB.defaults.styleLibrary().buildingTypes;
      for (const nt of d) {
        const t = lib.buildingTypes.find((x) => x.id === nt.id);
        if (!t) {
          if (['jht-workforce-block', 'jht-resort-hotel', 'jht-office-block'].includes(nt.id) && lib.buildingTypes.some((x) => x.id === 'jht-log-cabin')) lib.buildingTypes.push(nt);
          continue;
        }
        const old = was[nt.id];
        if (!old || !Array.isArray(t.floors) || t.floors[0] !== old[0] || t.floors[1] !== old[1]) continue;
        t.floors = nt.floors.slice();
        if (nt.tallShare != null) t.tallShare = nt.tallShare;
        if (nt.id === 'jht-timber-office') t.fills = JSON.parse(JSON.stringify(nt.fills));
        touched.add(t.id);
      }
      if ((w.buildings || []).some((b) => touched.has(b.buildingType))) w.pendingRelook = true;
    },
    // 43 -> 44: open-world scale. Marblehead High School was traced at true size, too big beside
    // true-size houses; its design shrinks to 60% (outline, gym wing, setback). Only a design still
    // at the traced size is changed, so a hand-edited one is left alone. Placed copies follow it.
    43(w) {
      const d = (w.designs || []).find((x) => x.id === 'd-marblehead-high-school');
      const fresh = (MB.defaults.landmarkDesigns ? MB.defaults.landmarkDesigns() : []).find((x) => x.id === d?.id);
      if (!d || !fresh || !Array.isArray(d.footprint) || !d.footprint[0] || d.footprint[0][0] !== -9.99 || d.footprint[0][1] !== -27.54) return;
      d.footprint = fresh.footprint;
      if (d.setback === 20) d.setback = fresh.setback;
      const gym = (d.sections || []).find((x) => x.id === 'ds-mhs-gym'), fg = fresh.sections.find((x) => x.id === 'ds-mhs-gym');
      if (gym && fg && Array.isArray(gym.footprint) && gym.footprint[0] && gym.footprint[0][0] === -10.92) gym.footprint = fg.footprint;
    },
    // 42 -> 43: the Town Square antler arch (a design part built as 'antler-arch'), a landmark
    // design every map has. A map without the Landmark building type gets it too.
    42(w) {
      w.designs = w.designs || [];
      const lib = w.styleLibrary, types = lib && Array.isArray(lib.buildingTypes) ? lib.buildingTypes : null;
      if (types && !types.some((x) => x.id === 'landmark')) {
        const t = MB.defaults.styleLibrary().buildingTypes.find((x) => x.id === 'landmark');
        if (t) types.push(t);
      }
      for (const d of everyMapLandmarks()) if (!w.designs.some((x) => x.id === d.id)) w.designs.push(d);
    },
    // 41 -> 42: the Teton Village pack (chalets, condo lodges, slopeside hotels), the same way.
    41(w) {
      MIGRATIONS[39](w);
    },
    // 40 -> 41: the Valley Ranch & Homestead pack (ranches, dude ranches, homesteads), the same way.
    40(w) {
      MIGRATIONS[39](w);
    },
    // 39 -> 40: the Jackson Hole packs (Jackson Town first), their building types and auto-zone
    // presets. Nothing in the map uses them yet, so nothing is laid out again.
    39(w) {
      addPacks(w, MB.defaults.jacksonPacks);
    },
    // 38 -> 39: Manhattan's stepped towers, Art Deco crowns and cast-iron fronts. The New York types
    // as they were built in take the new fields (tiers, castIron, odds.decoCrown) where they have
    // none of their own, and buildings of those types are resolved again.
    38(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const touched = new Set();
      for (const d of MB.defaults.styleLibrary().buildingTypes) {
        if (!/^ny[cot]-/.test(d.id)) continue;
        const t = lib.buildingTypes.find((x) => x.id === d.id);
        if (!t) continue;
        for (const k of ['tiers', 'castIron']) if (d[k] != null && t[k] == null) {
          t[k] = JSON.parse(JSON.stringify(d[k]));
          touched.add(t.id);
        }
        if (d.odds && d.odds.decoCrown != null && !(t.odds && t.odds.decoCrown != null)) {
          t.odds = Object.assign({}, t.odds || {}, { decoCrown: d.odds.decoCrown });
          touched.add(t.id);
        }
      }
      if ((w.buildings || []).some((b) => touched.has(b.buildingType))) w.pendingRelook = true;
    },
    // 37 -> 38: the Outer Boroughs' garage-under rows and semi-detached houses (types nyo-garage-row
    // and nyo-semi-detached), for zones laid out from now on; the buildings already there stay.
    37(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of MB.defaults.styleLibrary().buildingTypes) if (['nyo-garage-row', 'nyo-semi-detached'].includes(t.id) && !lib.buildingTypes.some((x) => x.id === t.id)) lib.buildingTypes.push(t);
    },
    // 36 -> 37: New York's street wall, high stoops and courts. The New York types take the new
    // fields (streetWall: fill the lot side to side; foundation: the high stoop's height; areaway;
    // court: how often a prewar apartment house is a U round a court), unless they already set them.
    // Buildings of those types are resolved again, so their footprints fill their lots.
    36(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const touched = new Set();
      for (const d of MB.defaults.styleLibrary().buildingTypes) {
        if (!/^ny[cot]-/.test(d.id)) continue;
        const t = lib.buildingTypes.find((x) => x.id === d.id);
        if (!t) continue;
        for (const k of ['streetWall', 'foundation', 'areaway', 'court']) if (d[k] != null && t[k] == null) {
          t[k] = d[k];
          touched.add(t.id);
        }
        // tenements and walk-ups now have only stoops (front steps at any height), if not changed by hand
        if (JSON.stringify(t.porchKinds) === '[["stoop",2],["door",1]]' && JSON.stringify(d.porchKinds) === '[["stoop",1]]') {
          t.porchKinds = d.porchKinds.map((k) => k.slice());
          touched.add(t.id);
        }
      }
      if ((w.buildings || []).some((b) => touched.has(b.buildingType))) w.pendingRelook = true;
    },
    // 35 -> 36: fire escapes and rooftop water towers. The New York types still as they were built
    // in take the new odds (odds.fireEscape, odds.waterTower), unless they already set their own.
    // Buildings of those types are resolved again so they get them.
    35(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const touched = new Set();
      for (const d of MB.defaults.styleLibrary().buildingTypes) {
        const o = d.odds || {};
        if (o.fireEscape == null && o.waterTower == null) continue;
        const t = lib.buildingTypes.find((x) => x.id === d.id);
        if (!t) continue;
        t.odds = Object.assign({}, t.odds || {});
        if (o.fireEscape != null && t.odds.fireEscape == null) t.odds.fireEscape = o.fireEscape;
        if (o.waterTower != null && t.odds.waterTower == null) t.odds.waterTower = o.waterTower;
        touched.add(t.id);
      }
      if ((w.buildings || []).some((b) => touched.has(b.buildingType))) w.pendingRelook = true;
    },
    // 34 -> 35: the New York City packs (NYC Brownstone & Prewar, NYC Outer Boroughs, NYC Manhattan
    // Towers) and their building types, street trees and auto-zone presets. Nothing in the map uses
    // them yet, so nothing is laid out again.
    34(w) {
      addPacks(w, MB.defaults.nycPacks);
    },
    33(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const e of MB.defaults.styleLibrary().buildingTypes) if ((e.spread || e.roadside) && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
      if ((w.buildings || []).length && (w.zones || []).some((z) => z.use === 'residential' && z.density === 'high')) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'residential'])];
        w.pendingRelook = true;
        w.pendingRelot = true;
      }
    },
    // 32 -> 33: shopping centres in the suburban packs (Suburban Midwest, Desert Southwest, Pacific
    // Northwest, Southern / Gulf). Medium density commerce takes runs of lots as grocery-anchored
    // strip plazas, high density as enclosed malls, and a run too short for either becomes a small
    // strip of shops. Lots are laid out again and commerce picks its types again.
    32(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const e of MB.defaults.styleLibrary().buildingTypes) if ((e.spread || e.roadside) && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
      if ((w.buildings || []).length && (w.zones || []).some((z) => z.use === 'commercial' && (z.density === 'medium' || z.density === 'high'))) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'commercial'])];
        w.pendingRelook = true;
        w.pendingRelot = true; // shopping centres take runs of lots: the zones lay their lots out again
      }
    },
    // 31 -> 32: farms in the northeast packs. A low industrial lot near water stays a boatyard or
    // fishery (those types are marked coast); inland, runs of lots join into farms (apple orchard,
    // pumpkin patch, Christmas tree farm, berry farm, plant nursery, hay barn) and a run too short
    // for one becomes a roadside place (country store, delivery depot, last-stop gas). Lots are
    // laid out again and industry picks its types again.
    31(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = MB.defaults.styleLibrary().buildingTypes; // (the current ids: 30 -> 31 has run)
      for (const e of d) {
        if ((e.inland || e.roadside) && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
        if (e.coast) for (const x of lib.buildingTypes) if (x.id === e.id && x.coast == null) x.coast = true;
      }
      if ((w.buildings || []).length && (w.zones || []).some((z) => z.use === 'industrial' && z.density === 'low')) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'industrial'])];
        w.pendingRelook = true;
        w.pendingRelot = true; // farms take runs of lots: the zones lay their lots out again
      }
    },
    // 30 -> 31: the regional pack called Old Town Marblehead is now Northeast Colonial (it stands
    // for colonial districts across the Northeast, not one town). Every id in the map that names
    // the pack, its building types or its preset takes the new id; names still at their old
    // defaults take the new names (names the map's owner changed are kept).
    30(w) {
      const R = MB.defaults.renamed, N = MB.defaults.renamedNames;
      const walk = (o) => {
        for (const k in o) {
          const v = o[k];
          if (typeof v === 'string') { if (R[v]) o[k] = R[v]; }
          else if (v && typeof v === 'object') walk(v);
        }
      };
      walk(w);
      const lib = w.styleLibrary;
      if (!lib) return;
      for (const key of ['biomes', 'buildingTypes', 'autoZonePresets']) {
        if (!Array.isArray(lib[key])) continue;
        const seen = new Set();
        lib[key] = lib[key].filter((e) => {
          if (e && N[e.name]) e.name = N[e.name];
          if (!e || !e.id) return true;
          if (seen.has(e.id)) return false; // (an entry under the new id was already there)
          seen.add(e.id);
          return true;
        });
      }
    },
    // 29 -> 30: the Devereux Beach design is split in three. Its restrooms and bench shelter were
    // sections of the café, so they moved and stood with it (on the café's ground, their pads
    // hanging over the beach). The café keeps its own outline; the restrooms and a smaller picnic
    // shelter (two benches and a picnic table) become designs of their own, to place as buildings.
    29(w) {
      const cafe = (w.designs || []).find((d) => d.id === 'd-devereux-beach-cafe');
      if (!cafe) return;
      if (Array.isArray(cafe.sections)) cafe.sections = cafe.sections.filter((s) => s.id !== 'ds-devereux-wc' && s.id !== 'ds-devereux-shelter');
      if (cafe.name === 'Devereux Beach café and shelter') cafe.name = 'Devereux Beach café';
      const lib = w.styleLibrary, types = lib && Array.isArray(lib.buildingTypes) ? lib.buildingTypes : [];
      for (const d of MB.defaults.landmarkDesigns ? MB.defaults.landmarkDesigns() : []) {
        if ((d.id !== 'd-devereux-restrooms' && d.id !== 'd-devereux-shelter') || w.designs.some((x) => x.id === d.id)) continue;
        if (!types.some((x) => x.id === d.buildingType)) d.buildingType = cafe.buildingType;
        w.designs.push(d);
      }
    },
    // 28 -> 29: a Landmark building type (hand-placed designs that are nothing else), and in maps
    // that use the Coastal New England or Old Town Marblehead packs, the Marblehead landmark designs
    // (landmark-designs.js: Marblehead Light, the Devereux Beach café and shelter, the high school).
    28(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const t = legacyLibrary().buildingTypes.find((x) => x.id === 'landmark');
      if (t && !lib.buildingTypes.some((x) => x.id === t.id)) lib.buildingTypes.push(t);
      const packs = new Set([w.meta && w.meta.baseBiome, ...(w.biomeRegions || []).map((r) => r.biome)]);
      if (!packs.has('coastal-new-england') && !packs.has('old-town-marblehead')) return;
      w.designs = w.designs || [];
      for (const d of MB.defaults.landmarkDesigns ? MB.defaults.landmarkDesigns() : []) {
        if (w.designs.some((x) => x.id === d.id)) continue;
        if (!lib.buildingTypes.some((x) => x.id === d.buildingType)) d.buildingType = 'landmark'; // (an older map without the type)
        w.designs.push(d);
      }
    },
    // 27 -> 28: rail moves onto heights on points (BRIDGES_PLAN.md phase 3). The old fixed grades
    // become node levels: elevated +8 m, trench -6 m, underground -12 m (underground track is
    // also built as a tunnel throughout). A node between two grades takes the one furthest from
    // the ground, so the track beyond ramps instead of stepping. Track keeps grade 'street' or
    // 'surface' only; the unused node `z` goes.
    27(w) {
      const rail = w.rail;
      if (!rail || !Array.isArray(rail.segments) || !Array.isArray(rail.nodes)) return;
      const Z = { underground: -12, trench: -6, elevated: 8 }, lv = new Map();
      for (const s of rail.segments) {
        const z = Z[s.grade];
        if (z == null) continue;
        for (const id of [s.from, s.to]) if (!lv.has(id) || Math.abs(z) > Math.abs(lv.get(id))) lv.set(id, z);
        if (s.grade === 'underground') s.structure = 'tunnel';
        s.grade = 'surface';
      }
      for (const n of rail.nodes) {
        delete n.z;
        if (lv.has(n.id)) n.level = lv.get(n.id);
      }
    },
    // 25 -> 26: Coastal New England's fish pier (a fish house with a wooden pier out over the
    // water, on industrial lots that run down to it). Works pick their type again.
    // 26 -> 27: a Golf clubhouse type (placed by hand or from a design, never by zoning).
    26(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'golf-clubhouse');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
    },
    25(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'cne-fish-pier');
      if (e && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
      if ((w.buildings || []).length && (w.zones || []).some((z) => z.use === 'industrial')) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'industrial'])];
        w.pendingRelook = true;
      }
    },
    // 24 -> 25: Coastal New England's offices (captain's-house offices, shingled professional
    // buildings, brick bank blocks, converted mills) and fisheries (lobster pounds, bait shops,
    // fish processors, cold storage, a cannery); their lot sizes. Offices and works pick again.
    24(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary(), id = 'coastal-new-england';
      for (const e of d.buildingTypes) {
        if (e.id.startsWith('cne-') && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
      }
      const nb = d.biomes.find((x) => x.id === id), ob = (lib.biomes || []).find((x) => x.id === id);
      if (nb && ob) {
        ob.lots = ob.lots || {};
        for (const use of ['office', 'industrial']) ob.lots[use] = Object.assign({}, nb.lots[use], ob.lots[use] || {});
      }
      if ((w.zones || []).some((z) => z.use === 'office' || z.use === 'industrial')) w.pendingRelot = true;
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'office', 'industrial'])];
        w.pendingRelook = true;
      }
    },
    // 23 -> 24: Coastal New England's commerce: general stores, seafood shacks, ice cream stands and
    // village shops (low), Main Street shop rows, inns and seafood restaurants (medium), brick
    // blocks and a harbour hotel (high); its commercial lot sizes. Shops pick their type again.
    23(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary(), id = 'coastal-new-england';
      for (const e of d.buildingTypes) {
        if (e.id.startsWith('cne-') && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
      }
      const nb = d.biomes.find((x) => x.id === id), ob = (lib.biomes || []).find((x) => x.id === id);
      if (nb && ob) {
        ob.lots = ob.lots || {};
        ob.lots.commercial = Object.assign({}, nb.lots.commercial, ob.lots.commercial || {});
      }
      if ((w.zones || []).some((z) => z.use === 'commercial')) w.pendingRelot = true;
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'commercial'])];
        w.pendingRelook = true;
      }
    },
    // 22 -> 23: Coastal New England's houses: Shingle Style cottages and sea captains' mansions
    // (estate), Capes, shingle cottages and farmhouses (low), captains' houses and Victorians
    // (medium), two- and three-families and old inns (high); its village lot sizes, and more
    // weathered shingle in its look. Homes pick their type again (only the pack's change).
    22(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary(), id = 'coastal-new-england';
      for (const e of d.buildingTypes) {
        if (e.id.startsWith('cne-') && !lib.buildingTypes.some((x) => x.id === e.id)) lib.buildingTypes.push(e);
      }
      const nb = d.biomes.find((x) => x.id === id), ob = (lib.biomes || []).find((x) => x.id === id);
      if (nb && ob) {
        ob.lots = ob.lots || {};
        ob.lots.residential = Object.assign({}, nb.lots.residential, ob.lots.residential || {});
        // the look: only where the map still has the old lists' values
        const sh = (ob.wallMaterials || []).find((x) => x.v === 'shingle');
        if (sh && sh.w === 4) sh.w = 5;
        if (Array.isArray(ob.wallColors) && ob.wallColors.some((x) => x.v === '#f2efe6')) {
          for (const e of nb.wallColors) if (!ob.wallColors.some((x) => x.v === e.v)) ob.wallColors.push(e);
        }
      }
      if ((w.zones || []).some((z) => z.use === 'residential')) w.pendingRelot = true;
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'residential'])];
        w.pendingRelook = true;
      }
    },
    // 21 -> 22: the rest of Old Town's zones: merchant mansions (estate), Federal rows and double
    // houses (high-density homes), offices in Federal houses and brick office blocks; with Old Town
    // lot sizes for them. Homes and offices pick their type again (only Old Town's change).
    21(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary(), id = 'old-town-marblehead';
      for (const tid of ['old-town-mansion', 'old-town-federal-row', 'old-town-double-house', 'old-town-office', 'old-town-brick-block']) {
        const e = d.buildingTypes.find((x) => x.id === tid);
        if (e && !lib.buildingTypes.some((x) => x.id === tid)) lib.buildingTypes.push(e);
      }
      const nb = d.biomes.find((x) => x.id === id), ob = (lib.biomes || []).find((x) => x.id === id);
      if (nb && ob) {
        ob.lots = ob.lots || {};
        for (const use of ['residential', 'office']) {
          ob.lots[use] = Object.assign({}, nb.lots[use], ob.lots[use] || {});
        }
      }
      const touched = (w.zones || []).some((z) => (z.use === 'residential' && (z.density === 'estate' || z.density === 'high')) || z.use === 'office');
      if (touched) w.pendingRelot = true;
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'residential', 'office'])];
        w.pendingRelook = true;
      }
    },
    // 20 -> 21: Old Town's shops and banks stand at the sidewalk (type.flush): no random extra
    // setback, the side setback no longer pulls the front back, paving across a shop row's front.
    20(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const t of lib.buildingTypes) if ((t.id === 'old-town-shop' || t.id === 'old-town-bank') && t.flush == null) t.flush = true;
    },
    // 19 -> 20: Old Town's commerce: its commercial zones fill with old shops (antiques, boutiques,
    // marine supplies, realtors) and walk-in banks on narrow lots, not the highway strip. Where Old
    // Town commercial is zoned its lots are laid out again; commercial buildings pick their type again.
    19(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary(), id = 'old-town-marblehead';
      for (const tid of ['old-town-shop', 'old-town-bank']) {
        const e = d.buildingTypes.find((x) => x.id === tid);
        if (e && !lib.buildingTypes.some((x) => x.id === tid)) lib.buildingTypes.push(e);
      }
      const nb = d.biomes.find((x) => x.id === id), ob = (lib.biomes || []).find((x) => x.id === id);
      if (nb && ob && ob.lots && !ob.lots.commercial) ob.lots = Object.assign({}, ob.lots, { commercial: nb.lots.commercial });
      if (nb && ob && !ob.lots) ob.lots = nb.lots;
      const was = { low: [60, 46], medium: [28], high: [36] };
      let relot = false;
      for (const z of w.zones || []) {
        if (z.biome !== id || z.use !== 'commercial' || !nb.lots.commercial[z.density]) continue;
        if ((was[z.density] || []).includes(z.depth)) z.depth = nb.lots.commercial[z.density][1];
        relot = true;
      }
      if (relot) w.pendingRelot = true;
      // (and civic again: 18 -> 19 asked for it without the look-over that carries it out, so a map
      // opened since then never got its police stations)
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'commercial', 'civic'])];
        w.pendingRelook = true;
      }
    },
    // 18 -> 19: police stations and hospitals (building types), fire stations further back for a
    // parking lot, and the premade police, fire and hospital designs in the Building Designer.
    18(w) {
      const lib = w.styleLibrary;
      if (lib && Array.isArray(lib.buildingTypes)) {
        for (const id of ['civic-police-station', 'civic-hospital']) {
          const e = legacyLibrary().buildingTypes.find((x) => x.id === id);
          if (e && !lib.buildingTypes.some((x) => x.id === id)) lib.buildingTypes.push(e);
        }
        const fire = lib.buildingTypes.find((x) => x.id === 'civic-fire-station');
        if (fire && fire.setbacks && fire.setbacks.front === 6) fire.setbacks = Object.assign({}, fire.setbacks, { front: 12 });
      }
      w.designs = w.designs || [];
      for (const d of MB.defaults.civicDesigns ? MB.defaults.civicDesigns() : []) if (!w.designs.some((x) => x.id === d.id)) w.designs.push(d);
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'civic'])];
        w.pendingRelook = true;
      }
    },
    // 17 -> 18: Old Town's working waterfront: boat repair shops, wooden boat builders, boat storage
    // yards and shingled garages fill its industrial zones; industrial buildings pick their type again.
    17(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      for (const id of ['boat-shop', 'boatbuilder', 'boat-storage', 'old-town-garage']) {
        const e = legacyLibrary().buildingTypes.find((x) => x.id === id);
        if (e && !lib.buildingTypes.some((x) => x.id === id)) lib.buildingTypes.push(e);
      }
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'industrial'])];
        w.pendingRelook = true;
      }
    },
    // 16 -> 17: coffee and donut shops (drive-through) join commercial; commercial buildings the
    // map filled in itself pick their type again.
    16(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const e = legacyLibrary().buildingTypes.find((x) => x.id === 'donut-shop');
      if (e && !lib.buildingTypes.some((x) => x.id === 'donut-shop')) lib.buildingTypes.push(e);
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'commercial'])];
        w.pendingRelook = true;
      }
    },
    // 15 -> 16: highway ramps, which join a highway along one side.
    15(w) {
      const types = w.styleLibrary && w.styleLibrary.roadTypes;
      const ramp = legacyLibrary().roadTypes.find((t) => t.id === 'highway-ramp');
      if (types && ramp && !types.some((t) => t.id === 'highway-ramp')) {
        const at = types.findIndex((t) => t.id === 'highway');
        types.splice(at < 0 ? types.length : at + 1, 0, ramp);
      }
    },
    // 14 -> 15: hotels have a guest drop-off loop in front, so they stand further back (unless
    // their setback was changed by hand), and roadside hotels join low-density commercial.
    14(w) {
      const types = (w.styleLibrary && w.styleLibrary.buildingTypes) || [];
      const h = types.find((x) => x.id === 'hotel'), nh = legacyLibrary().buildingTypes.find((x) => x.id === 'hotel');
      if (h && h.setbacks && h.setbacks.front === MB.defaults.hotelBefore.front) Object.assign(h, { setbacks: Object.assign({}, h.setbacks, { front: nh.setbacks.front }), minLot: nh.minLot });
      const rh = legacyLibrary().buildingTypes.find((x) => x.id === 'roadside-hotel');
      if (rh && types.length && !types.some((x) => x.id === 'roadside-hotel')) types.push(rh);
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'commercial'])];
        w.pendingRelook = true;
      }
    },
    // 13 -> 14: heavy industry pairs some lots up into double lots for distribution centers,
    // and strip retail stays off narrow main-street lots. Lots are laid out again and the
    // industrial and commercial buildings the map filled in itself pick their type again.
    13(w) {
      const types = (w.styleLibrary && w.styleLibrary.buildingTypes) || [];
      const dc = types.find((x) => x.id === 'distribution-center'), st = types.find((x) => x.id === 'strip-retail');
      if (dc && dc.bigLot == null) dc.bigLot = true;
      if (st && !st.minLot) st.minLot = [24, 26];
      if ((w.zones || []).some((z) => z.use === 'industrial' && z.density === 'high')) w.pendingRelot = true;
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'industrial', 'commercial'])];
        w.pendingRelook = true;
      }
    },
    // 12 -> 13: commerce by kind: fast food, convenience stores, banks and pharmacies with
    // drive-throughs, sit-down restaurants, hotels and parking garages, each on a paved lot of its
    // own. Low-density commercial lots become highway lots (32 m by 46 m) with room to park, so
    // lots are laid out again; built-in fills changed by hand are kept; commercial buildings the
    // map filled in itself pick their type again.
    12(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary();
      for (const id of ['fast-food', 'convenience-store', 'bank', 'pharmacy', 'restaurant', 'hotel', 'parking-garage']) {
        const e = d.buildingTypes.find((x) => x.id === id);
        if (e && !lib.buildingTypes.some((x) => x.id === id)) lib.buildingTypes.push(e);
      }
      const str = (f) => (f || []).map((x) => x.use + '/' + x.density + ':' + x.w).join(',');
      for (const [id, was] of Object.entries(MB.defaults.commerceBefore)) {
        const t = lib.buildingTypes.find((x) => x.id === id), nt = d.buildingTypes.find((x) => x.id === id);
        if (t && nt && str(t.fills) === was) t.fills = nt.fills;
      }
      for (const z of w.zones || []) if (z.use === 'commercial' && z.density === 'low' && z.depth === 30) z.depth = 46;
      if ((w.zones || []).some((z) => z.use === 'commercial')) w.pendingRelot = true;
      if ((w.buildings || []).length) {
        w.pendingRetype = [...new Set([...(w.pendingRetype || []), 'commercial'])];
        w.pendingRelook = true;
      }
    },
    // 11 -> 12: industry comes in three kinds by density: workshops (low), warehouses (medium),
    // factories and distribution centers (high). A map made earlier is given the new types, the
    // warehouse's fills move to medium (unless changed by hand), and the industrial buildings the
    // map filled in itself pick their type again. Biomes are now called regional packs.
    11(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary();
      for (const id of ['workshop', 'factory', 'distribution-center']) {
        const e = d.buildingTypes.find((x) => x.id === id);
        if (e && !lib.buildingTypes.some((x) => x.id === id)) lib.buildingTypes.push(e);
      }
      const wh = lib.buildingTypes.find((x) => x.id === 'warehouse'), nw = d.buildingTypes.find((x) => x.id === 'warehouse');
      const str = (f) => (f || []).map((x) => x.use + '/' + x.density + ':' + x.w).join(',');
      if (wh && nw && str(wh.fills) === MB.defaults.industryBefore.warehouseFills) wh.fills = nw.fills;
      const pr = (lib.autoZonePresets || []).find((x) => x.id === 'region-res-low');
      if (pr && pr.name === 'Biome under the road · residential · low') pr.name = 'Regional pack under the road · residential · low';
      if ((w.buildings || []).length) {
        w.pendingRetype = ['industrial'];
        w.pendingRelook = true;
      }
    },
    // 10 -> 11: Old Town Marblehead is laid out as it is built: narrow lots, smaller houses
    // (mostly two floors), a lighter palette, and runs of row houses. Entries the map's owner
    // changed are kept; where Old Town is in use, lots are laid out and buildings looked over again.
    10(w) {
      const lib = w.styleLibrary;
      if (!lib || !Array.isArray(lib.biomes) || !Array.isArray(lib.buildingTypes)) return;
      const d = legacyLibrary(), id = 'old-town-marblehead';
      const nb = d.biomes.find((x) => x.id === id), ob = lib.biomes.find((x) => x.id === id);
      if (!nb || !ob) return;
      if (!ob.lots) ob.lots = nb.lots;
      if ((ob.wallColors || []).map((c) => c.v).join() === MB.defaults.colonialBefore.wallColors) ob.wallColors = nb.wallColors;
      const nt = d.buildingTypes.find((x) => x.id === 'colonial-house'), ot = lib.buildingTypes.find((x) => x.id === 'colonial-house');
      if (nt && ot && ot.tallShare == null && ot.maxDepth === 10 && ot.setbacks && ot.setbacks.side === 1.5) Object.assign(ot, { tallShare: nt.tallShare, maxDepth: nt.maxDepth, setbacks: nt.setbacks });
      const row = d.buildingTypes.find((x) => x.id === 'colonial-row');
      if (row && !lib.buildingTypes.some((x) => x.id === 'colonial-row')) lib.buildingTypes.push(row);
      const used = w.meta && w.meta.baseBiome === id || (w.zones || []).some((z) => z.biome === id) || (w.biomeRegions || []).some((r) => r.biome === id);
      if (used && (w.zones || []).length) {
        for (const z of w.zones) if (z.biome === id && z.use === 'residential' && nb.lots.residential[z.density] && (z.depth === 34 || z.depth === 40)) z.depth = nb.lots.residential[z.density][1];
        w.pendingRelot = true;
        w.pendingRelook = true;
      }
    },
    // 9 -> 10: shops, offices, warehouses and civic buildings stop looking like houses. The built-in
    // types take walls, roofs and windows of their own (lists the map's owner changed are kept),
    // and buildings are looked over again; locked values stay.
    9(w) {
      if (w.styleLibrary) MB.defaults.applyLooks(w.styleLibrary.buildingTypes);
      if ((w.buildings || []).length) w.pendingRelook = true;
    },
    // 8 -> 9: the collector road was narrower than a residential street (6.6 m against 10.8 m).
    // A collector nobody has edited takes the new, wider measurements; lots along one are laid out again.
    8(w) {
      const t = ((w.styleLibrary && w.styleLibrary.roadTypes) || []).find((x) => x.id === 'collector-road');
      if (!t || t.laneWidth !== 3.3 || t.parking !== 'none' || t.sidewalk !== 2 || t.lanes !== 2 || t.median || t.shoulder) return;
      Object.assign(t, { laneWidth: 3.5, sidewalk: 2.4, parking: 'both' });
      if ((w.zones || []).length && ((w.roads && w.roads.segments) || []).some((s) => s.roadType === 'collector-road')) w.pendingRelot = true;
    },
    // 1 -> 2 (M3): worlds made before biomes and building types existed get the default library.
    1(w) {
      const seed = legacyLibrary();
      w.styleLibrary = w.styleLibrary || {};
      for (const k of ['biomes', 'buildingTypes', 'autoZonePresets']) {
        if (!w.styleLibrary[k] || !w.styleLibrary[k].length) w.styleLibrary[k] = seed[k];
      }
    },
    // 2 -> 3: roomier residential lots (with room for a driveway), row houses only at high
    // density, and tree fill without clearings unless asked for. Lots are rebuilt after loading.
    2(w) {
      const types = (w.styleLibrary && w.styleLibrary.buildingTypes) || [];
      const sf = types.find((t) => t.id === 'single-family');
      if (sf) {
        const s = sf.setbacks || {};
        if (s.front === 6 && s.side === 2.5 && s.rear === 8) sf.setbacks = { front: 7, side: 2.5, rear: 9 };
        if (sf.maxWidth === 14) sf.maxWidth = 15;
        if (sf.driveway == null) sf.driveway = 3.5;
      }
      // Medium density is detached houses; row houses and apartments belong to high density.
      for (const id of ['townhouse', 'small-apartment']) {
        const ty = types.find((t) => t.id === id);
        if (ty && Array.isArray(ty.fills)) ty.fills = ty.fills.filter((f) => !(f.use === 'residential' && f.density === 'medium'));
      }
      const depth = { low: [34, 40], medium: [30, 34] };
      for (const z of w.zones || []) {
        const d = z.use === 'residential' && depth[z.density];
        if (d && z.depth === d[0]) z.depth = d[1];
      }
      if ((w.zones || []).length) w.pendingRelot = true;
      for (const a of w.treeAreas || []) if (a.clearings === 0.25 || a.clearings === 0.5) a.clearings = 0;
    },
    // 3 -> 4: the Alley road type joins maps made before it existed. (Footpaths without a type
    // read as dirt trails, which is what they were.)
    // 4 -> 5: more siding, roof types, roof materials and colours. The built-in biomes and
    // building types gain the new options; buildings are then looked over again (locked values stay).
    4(w) {
      if (w.styleLibrary) MB.defaults.applyAdded(w.styleLibrary.biomes, w.styleLibrary.buildingTypes);
      if ((w.buildings || []).length) w.pendingRelook = true;
    },
    // 7 -> 8: the Old Town Marblehead biome, the Mansion and Colonial house building types and
    // the estate density. A map made earlier is given the new entries; nothing it has is changed.
    7(w) {
      const lib = w.styleLibrary;
      if (!lib) return;
      const d = legacyLibrary();
      const top = (key, ids) => {
        if (!Array.isArray(lib[key])) return;
        for (const id of ids) {
          const e = d[key].find((x) => x.id === id);
          if (e && !lib[key].some((x) => x.id === id)) lib[key].push(e);
        }
      };
      top('biomes', ['old-town-marblehead']);
      top('buildingTypes', ['mansion', 'colonial-house']);
      top('autoZonePresets', ['coastal-res-estate', 'old-town-res-medium']);
    },
    // 6 -> 7: streets that back onto each other share the ground between them down the middle,
    // so lots are laid out again (each keeps its name and building where it still fits).
    6(w) {
      if ((w.zones || []).length) w.pendingRelot = true;
    },
    // 5 -> 6: roundabouts. Older maps gain the ring road type.
    5(w) {
      const types = w.styleLibrary && w.styleLibrary.roadTypes;
      if (types && !types.some((t) => t.id === 'roundabout-ring')) {
        const ring = legacyLibrary().roadTypes.find((t) => t.id === 'roundabout-ring');
        if (ring) types.push(ring);
      }
    },
    3(w) {
      const types = w.styleLibrary && w.styleLibrary.roadTypes;
      if (types && !types.some((t) => t.id === 'alley' || (t.service && !t.ring))) {
        const alley = legacyLibrary().roadTypes.find((t) => t.id === 'alley');
        if (alley) types.splice(Math.min(1, types.length), 0, alley);
      }
    },
  };

  D.migrate = function (w) {
    if (!w || typeof w !== 'object' || typeof w.version !== 'number') throw new Error('Not a world file (no version).');
    if (w.version > VERSION) throw new Error('This world was saved by a newer version of the app (file version ' + w.version + ').');
    const from = w.version;
    while (w.version < VERSION) {
      const fn = MIGRATIONS[w.version];
      if (!fn) throw new Error('No migration from world version ' + w.version + '.');
      fn(w);
      w.version++;
    }
    // (what stands on the map stays as it was placed: from file version 119 on, opening a map never
    // lays its lots out again or rolls its buildings over, whatever a migration asks for)
    if (from >= KEPT_FROM) for (const k of ['pendingRelot', 'pendingRelook', 'pendingRetype', 'pendingRetypeBiomes']) delete w[k];
    return normalize(w);
  };

  // ---- lookup ------------------------------------------------------------------------------

  const index = new Map(); // path -> Map(id -> object)

  function resolve(path) {
    let o = D.world;
    for (const k of path.split('.')) o = o[k];
    return o;
  }
  function idx(path) {
    let m = index.get(path);
    if (!m) {
      m = new Map();
      for (const o of resolve(path)) m.set(o.id, o);
      index.set(path, m);
    }
    return m;
  }

  D.list = (path) => (D.world ? resolve(path) : []);
  D.get = (path, id) => (D.world ? idx(path).get(id) : undefined);
  // (ids come from a count kept with the map, meta.idSeq, not from Math.random: lots, buildings and
  // street props are seeded from ids, so the same edits make the same city every time, and a map
  // opened again goes on counting where it left off. An older map's random ids are kept.)
  D.uid = function (prefix, path) {
    const m = idx(path), meta = D.world.meta;
    let id;
    do {
      meta.idSeq = (meta.idSeq | 0) + 1;
      let h = 2166136261;
      const s = prefix + '|' + meta.idSeq;
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
      h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
      id = prefix + (((h ^ (h >>> 15)) >>> 0) % 2176782336).toString(36).padStart(6, '0');
    } while (m.has(id));
    return id;
  };

  // ---- applying operations -----------------------------------------------------------------
  // op = {t:'add', path, obj, index?} | {t:'rem', path, obj, index} | {t:'upd', path, id, before, after}
  // An 'upd' with id null targets a plain object section such as 'meta'.

  function setVals(o, vals) {
    for (const k in vals) {
      if (vals[k] === undefined) delete o[k];
      else o[k] = U.clone(vals[k]);
    }
  }
  function apply(op) {
    if (op.t === 'add') {
      const arr = resolve(op.path);
      if (op.index != null && op.index <= arr.length) arr.splice(op.index, 0, op.obj);
      else arr.push(op.obj);
      idx(op.path).set(op.obj.id, op.obj);
    } else if (op.t === 'rem') {
      const arr = resolve(op.path);
      const i = arr.indexOf(op.obj);
      if (i >= 0) arr.splice(i, 1);
      idx(op.path).delete(op.obj.id);
    } else if (op.t === 'addm') {
      const arr = resolve(op.path);
      for (const it of op.items) arr.push(it);
    } else if (op.t === 'remm') {
      const gone = new Set(op.items);
      const arr = resolve(op.path);
      let w = 0;
      for (let i = 0; i < arr.length; i++) if (!gone.has(arr[i])) arr[w++] = arr[i];
      arr.length = w;
    } else if (op.t === 'fn') {
      op.redo();
    } else {
      setVals(op.id == null ? resolve(op.path) : D.get(op.path, op.id), op.after);
    }
    em.emit('op', op);
  }
  function invert(op) {
    if (op.t === 'add') return { t: 'rem', path: op.path, obj: op.obj, index: resolve(op.path).indexOf(op.obj) };
    if (op.t === 'rem') return { t: 'add', path: op.path, obj: op.obj, index: op.index };
    if (op.t === 'addm') return { t: 'remm', path: op.path, items: op.items };
    if (op.t === 'remm') return { t: 'addm', path: op.path, items: op.items };
    if (op.t === 'fn') return { t: 'fn', path: op.path, box: op.box, redo: op.undo, undo: op.redo };
    return { t: 'upd', path: op.path, id: op.id, before: op.after, after: op.before };
  }

  // ---- transactions and history ------------------------------------------------------------

  let tx = null;
  const undoStack = [];
  const redoStack = [];

  D.inTx = () => !!tx;
  D.begin = function (label) {
    if (tx) throw new Error('Transaction already open: ' + tx.label);
    tx = { label, ops: [], upd: new Map() };
  };
  D.commit = function () {
    // Derived data (lots, crossings...) is brought up to date inside the same transaction, so
    // one undo step reverts the edit together with everything that followed from it.
    if (tx && tx.ops.length && !tx.deriving) {
      tx.deriving = true;
      try {
        em.emit('precommit', tx.ops);
      } catch (e) {
        console.error('Derive step failed', e, e && e.stack);
      }
    }
    const t = tx;
    tx = null;
    if (!t || !t.ops.length) return false;
    undoStack.push({ label: t.label, ops: t.ops });
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    em.emit('change', { kind: 'commit', label: t.label });
    return true;
  };
  D.cancel = function () {
    const t = tx;
    tx = null;
    if (!t) return;
    for (let i = t.ops.length - 1; i >= 0; i--) apply(invert(t.ops[i]));
    if (t.ops.length) em.emit('change', { kind: 'cancel' });
  };
  // Run fn inside the open transaction, or in a one-off transaction of its own.
  function auto(label, fn) {
    if (tx) return fn();
    D.begin(label);
    try {
      const r = fn();
      D.commit();
      return r;
    } catch (e) {
      D.cancel();
      throw e;
    }
  }
  D.transact = auto;

  function same(a, b) {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }

  // index: where in the list it goes (the end when left out)
  D.add = function (path, obj, index) {
    return auto('Add', () => {
      const op = { t: 'add', path, obj };
      if (index != null) op.index = index;
      apply(op);
      tx.ops.push(op);
      tx.upd.delete(path + '|' + obj.id);
      return obj;
    });
  };
  D.remove = function (path, id) {
    return auto('Delete', () => {
      const obj = D.get(path, id);
      if (!obj) return;
      const op = { t: 'rem', path, obj, index: resolve(path).indexOf(obj) };
      apply(op);
      tx.ops.push(op);
      tx.upd.delete(path + '|' + id);
    });
  };
  D.update = function (path, id, patch) {
    return auto('Edit', () => {
      const o = id == null ? resolve(path) : D.get(path, id);
      if (!o) return;
      const before = {}, after = {};
      let changed = false;
      for (const k in patch) {
        if (same(o[k], patch[k])) continue;
        before[k] = U.clone(o[k]);
        after[k] = U.clone(patch[k]);
        changed = true;
      }
      if (!changed) return;
      const op = { t: 'upd', path, id, before, after };
      apply(op);
      // A drag updates the same object hundreds of times; keep one op per object per transaction.
      const key = path + '|' + id;
      const prev = tx.upd.get(key);
      if (prev) {
        for (const k in after) {
          if (!(k in prev.before)) prev.before[k] = before[k];
          prev.after[k] = after[k];
        }
      } else {
        tx.ops.push(op);
        tx.upd.set(key, op);
      }
    });
  };

  // Bulk add / remove for collections of plain items without ids (hand-placed trees).
  D.addItems = function (path, items) {
    if (!items.length) return;
    auto('Add', () => {
      const op = { t: 'addm', path, items };
      apply(op);
      tx.ops.push(op);
    });
  };
  D.removeItems = function (path, items) {
    if (!items.length) return;
    auto('Delete', () => {
      const op = { t: 'remm', path, items };
      apply(op);
      tx.ops.push(op);
    });
  };

  // An edit to data kept outside the plain JSON tree (terrain heights): `redo` applies it and
  // `undo` reverts it. It has not been applied yet when this is called.
  D.custom = function (path, redo, undo, box) {
    auto('Edit', () => {
      const op = { t: 'fn', path, redo, undo, box };
      apply(op);
      tx.ops.push(op);
    });
  };
  // Run fn on the map as it was before the open transaction (every edit so far taken back, then made
  // again): what a thing would have been without the edit (js/buildings.js, a placed building's look).
  D.before = function (fn) {
    const ops = (tx ? tx.ops : []).filter((op) => op.t !== 'fn');
    for (let i = ops.length - 1; i >= 0; i--) apply(invert(ops[i]));
    try {
      return fn();
    } finally {
      for (const op of ops) apply(op);
    }
  };
  // Tell listeners (autosave) that world data changed outside a transaction.
  D.poke = (kind) => em.emit('change', { kind: kind || 'poke' });

  D.canUndo = () => undoStack.length > 0;
  // Forget undo history (after work that is part of opening a file, not an edit).
  D.clearHistory = function () {
    undoStack.length = 0;
    redoStack.length = 0;
    em.emit('change', { kind: 'history' });
  };
  D.undoLabel = () => (undoStack.length ? undoStack[undoStack.length - 1].label : null);
  // Every op undo or redo could still apply (read only): data they would bring back, such as a
  // deleted snapshot's pictures, has to stay within reach (media.js).
  D.historyOps = () => [...undoStack, ...redoStack].flatMap((e) => e.ops);
  D.canRedo = () => redoStack.length > 0;
  D.undo = function () {
    if (tx || !undoStack.length) return;
    const e = undoStack.pop();
    for (let i = e.ops.length - 1; i >= 0; i--) apply(invert(e.ops[i]));
    redoStack.push(e);
    em.emit('change', { kind: 'undo', label: e.label });
  };
  D.redo = function () {
    if (tx || !redoStack.length) return;
    const e = redoStack.pop();
    for (const op of e.ops) apply(op);
    undoStack.push(e);
    em.emit('change', { kind: 'redo', label: e.label });
  };

  D.load = function (world) {
    tx = null;
    undoStack.length = 0;
    redoStack.length = 0;
    index.clear();
    D.world = world;
    em.emit('load');
    em.emit('change', { kind: 'load' });
  };
})();
