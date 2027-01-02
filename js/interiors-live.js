// Rooms you can walk into (INTERIORS_PLAN.md steps 3 and 4; ROOMS_AND_FOUNDRY_PREP_PLAN.md 1). In Walk
// Around, the nearest shops within 40 m (a diner, a cafe, a konbini: js/interiors.js) have their rooms
// standing, up to MAX of them: the furniture catalog's pieces, as laid out when the building was placed
// (js/room-bake.js), behind the building's own front door and windows. A room down the street is a
// simple one (few triangles, a few lamps for all of its own, no back rooms); the one you come up to is
// built in full before you are at its door, and swapped in once it is ready. A room in full is a busy
// computer's work of ten seconds, a simple one's of one: a missing room is a simple one first, unless
// you are at its door (AT_DOOR), and those in full never take every place. Its back rooms (three tenths of
// that work) are furnished once you come to go in (GO_IN). `cur` is the room you are
// at: the walker collides with it, its doors and the designer are its own. The window shader stops painting those windows and the
// building's walls are cut there (view3d.js V3.setCuts, V3.hideWins), so you look through clear
// glass into the modelled room; the walker collides with the room (walk.js W.setRoom) and passes
// through the front door's gap. Glass front doors open by themselves as you walk up; E opens and
// shuts the nearest door (the kitchen's too). Beyond 40 m the painted room stays.
//
// The catalog (js/furnish*.js, js/interiors.js) is loaded the first time it is needed.
(function () {
  const MB = window.MB;
  const IL = (MB.interiorsLive = {});
  const NEAR = 40, LEAVE = 48, AUTO = 2.2, REACH = 1.8;
  // rooms built at most (and as many as SPARE more kept, just passed); how near a room is built in full, and how far it stays so (m)
  // (the last three by the Graphics menu's level, js/graphics.js)
  const CELL_FAR = 20, SPARE = 5, G = () => MB.gfx.rooms();
  const SRC = ['furnish-materials', 'furnish', 'furnish-floors', 'room-light', 'furnish-garments', 'furnish-softgoods', 'furnish-prints', 'furnish-pictures', 'furnish-foliage', 'furnish-counters', 'furnish-shelving', 'furnish-coolers', 'furnish-equipment', 'furnish-display', 'furnish-booths', 'furnish-bars', 'furnish-alcohol', 'furnish-vending', 'furnish-dressing', 'furnish-decor', 'furnish-lounge', 'furnish-salon', 'furnish-frames', 'furnish-lockers', 'furnish-arcade', 'furnish-games', 'furnish-sets', 'furnish-sets2', 'furnish-backroom', 'furnish-restroom', 'furnish-kitchen', 'furnish-office', 'furnish-utility', 'furnish-services', 'furnish-trades', 'furnish-pharmacy', 'furnish-signs', 'furnish-screens', 'furnish-stations', 'furnish-stairs', 'furnish-fixtures', 'furnish-apparel', 'furnish-beds', 'furnish-home', 'furnish-gearwall', 'furnish-lights', 'furnish-plants', 'furnish-wallkit', 'furnish-floorkit', 'furnish-platform', 'furnish-party', 'furnish-antiques', 'furnish-books', 'furnish-agency', 'furnish-curios', 'furnish-shopfit', 'furnish-boutique', 'furnish-gallery', 'furnish-chandlery', 'furnish-jeweler', 'furnish-candy', 'furnish-florist', 'furnish-toys', 'furnish-provisions', 'furnish-barber', 'furnish-mercantile', 'furnish-townshops', 'furnish-drugstore', 'furnish-studios', 'furnish-sweets', 'furnish-ink', 'furnish-washpets', 'furnish-bikes', 'furnish-workshop', 'furnish-works', 'furnish-signworks', 'furnish-buildstone', 'furnish-machines', 'furnish-boatshop', 'furnish-boatstore', 'furnish-worksyard', 'furnish-arcadebar', 'furnish-tabletop', 'furnish-artclass', 'furnish-pottery', 'furnish-homekit', 'furnish-homebath', 'furnish-homebeds', 'furnish-homebedroom', 'furnish-homesofas', 'furnish-hometables', 'furnish-homemedia', 'furnish-homeliving', 'furnish-homecabinets', 'furnish-homeappliances', 'furnish-homecounter', 'furnish-homedining', 'furnish-homewindows', 'furnish-homeheat', 'furnish-homelamps', 'furnish-homewalls', 'furnish-homestudy', 'furnish-yardtrades', 'furnish-yardwood', 'furnish-yardgear', 'furnish-stagehall', 'furnish-cards', 'furnish-nailbar', 'furnish-artstore', 'furnish-spa', 'furnish-popcorn', 'furnish-yoga', 'furnish-clubhouse', 'furnish-golf', 'furnish-yacht', 'furnish-school', 'furnish-museum', 'furnish-whaling', 'furnish-jazz', 'furnish-photo', 'furnish-phones', 'furnish-rehab', 'furnish-blackbox', 'furnish-cinema', 'furnish-comics', 'furnish-surplus', 'furnish-magic', 'furnish-costume', 'furnish-joke', 'furnish-retro', 'furnish-sports', 'furnish-sportsgear', 'furnish-painter', 'furnish-police', 'furnish-townhall', 'furnish-squad', 'furnish-custody', 'furnish-basement', 'furnish-maker', 'furnish-firehouse', 'furnish-gas', 'furnish-rest', 'furnish-ward', 'furnish-scan', 'furnish-oldward', 'furnish-cafeteria', 'furnish-navy', 'furnish-airport', 'furnish-hangar', 'furnish-airshed', 'furnish-bunker', 'furnish-sailor', 'furnish-dock', 'furnish-ware', 'furnish-tradeshops', 'furnish-barn', 'furnish-stable', 'furnish-dairy', 'furnish-farmshop', 'furnish-ricetea', 'furnish-millkit', 'furnish-foodline', 'furnish-linenline', 'furnish-tankline', 'furnish-printline', 'furnish-handline', 'furnish-assyline', 'furnish-hallgear', 'furnish-bulkline', 'furnish-cleanline', 'furnish-heatline', 'furnish-wireline', 'furnish-wasteline', 'furnish-depotline', 'stair-shape', 'furnish-shafts', 'furnish-casino', 'furnish-royal', 'furnish-feast', 'furnish-backstairs', 'furnish-revolt', 'furnish-getaway', 'furnish-bourbon', 'furnish-jptrades', 'interiors', 'venue-rules', 'venue-carve', 'venue-furnish', 'venue-check', 'flat-furnish', 'furnish-outpower', 'furnish-outwater', 'furnish-outdepot', 'flat-rooms'];
  const standing = new Map(); // building/unit -> its room
  const keyOf = (id, unit) => id + '/' + (unit == null ? '' : unit);
  let loading = null, cur = null, gen = 0, timer = 0, raf = 0, lastT = 0;
  IL.enabled = true;
  // the room codes (view3d roomUse, whole numbers) that have a recipe (js/interiors.js RECIPE_BY_USE)
  IL.CODES = MB.buildings.WALKIN; // (js/buildings.js: the same list draws a shop's back door)
  // (meshkit.js is already loaded by the app for the close level)
  function load() {
    if (!loading && MB.interiors && MB.interiors.three) return Promise.resolve(true); // (while loading: all of them, not only js/interiors.js)
    if (!loading) {
      loading = SRC.reduce((p, n) => p.then(() => new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'js/' + n + '.js?v=546';
        s.onload = res;
        s.onerror = () => rej(new Error('could not load ' + n));
        document.head.append(s);
      })), Promise.resolve()).then(() => true, (e) => { console.warn(e); loading = null; return false; });
    }
    return loading;
  }
  IL.load = load;

  // how far (x, y) is from a footprint's edge
  function edgeDist(fp, x, y) {
    let d = Infinity;
    for (let i = 0; i < fp.length; i++) {
      const P = fp[i], Q = fp[(i + 1) % fp.length], dx = Q[0] - P[0], dy = Q[1] - P[1], l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - P[0]) * dx + (y - P[1]) * dy) / l2));
      d = Math.min(d, Math.hypot(P[0] + dx * t - x, P[1] + dy * t - y));
    }
    return d;
  }
  // the nearest building with a room to walk into, within r of (x, y) (from its walls)
  // a building's front door in map space: the lowest tall opening facing its front (null: none drawn)
  // (a works' own, beside its big doors, js/works-plan.js: null for any other building)
  const worksDoor = (b) => (b.resolved.lot && b.resolved.lot.works && b.resolved.lot.doorAt) || null;
  const doorCache = new WeakMap();
  function frontDoor(b) {
    const r = b.resolved;
    if (worksDoor(b)) return worksDoor(b);
    if (doorCache.has(r)) return doorCache.get(r);
    const wins = (MB.view3d.buildingWins(b.id) || []).filter((w) => w.role !== 2.6 && !w.stair), fd = r.frontDir || [0, -1]; // (not a garage door)
    const zLow = Math.min(...wins.map((w) => w.z - w.h / 2));
    const w = wins.filter((q) => q.h >= 2 && q.z - q.h / 2 < zLow + 0.3 && q.nx * fd[0] + q.ny * fd[1] > 0.9).sort((p, q) => q.h - p.h || q.w - p.w)[0];
    const d = w ? [w.x, w.y] : null;
    if (wins.length) doorCache.set(r, d);
    return d;
  }
  // how near (x, y) is to building b, for choosing which room to build: its front door's distance
  // (the shop whose door you walk up to, in a row of them), else its walls' and a little more
  function nearness(b, x, y) {
    const sd = shopDoors(b), e = edgeDist(b.resolved.footprint, x, y);
    if (sd.length) return Math.min(e + 3, ...sd.map((w) => Math.hypot(w.x - x, w.y - y)));
    const d = frontDoor(b);
    return d ? Math.min(Math.hypot(d[0] - x, d[1] - y), e + 3) : e + 3;
  }
  // a row of shops' doors (js/interiors.js I.shopDoors: each its own room)
  const shopCache = new WeakMap();
  function shopDoors(b) {
    const r = b.resolved;
    // (before the catalog has loaded: by the walls, as one shop)
    if (!r || !r.shops || r.shops.length < 2 || !MB.interiors) return [];
    if (shopCache.has(r)) return shopCache.get(r);
    const wins = MB.view3d.buildingWins(b.id) || [], sd = MB.interiors.shopDoors(b, wins);
    if (wins.length) shopCache.set(r, sd);
    return sd;
  }
  // the street door up to the flats (resolved.stair, js/upstairs.js: its own room, unit 'up')
  const stairDoor = (b) => (b.resolved.stair && MB.upstairs ? (MB.view3d.buildingWins(b.id) || []).find((w) => w.stair === 1) || null : null);
  const doorOf = (b, unit) => (unit === 'up' ? stairDoor(b) : unit != null ? shopDoors(b)[unit] : null);
  const insideFp = (fp, x, y) => { let c = false; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) if ((fp[i][1] > y) !== (fp[j][1] > y) && x < ((fp[j][0] - fp[i][0]) * (y - fp[i][1])) / (fp[j][1] - fp[i][1]) + fp[i][0]) c = !c; return c; };
  // A big box (BIGBOX_PLAN.md): its room, hundreds of pieces, built only once you reach its walls and
  // let go as soon as you step away (BIG_NEAR); its vestibule the airlock: past it, BIG_DEEP into the
  // store and clear of every exit, the world outside hidden (js/view3d.js V3.setWorldHidden)
  const BIG_NEAR = 4, BIG_DEEP = 3, BIG_EXIT = 5;
  const isBig = (b) => { const B = MB.buildings; return !!(B && B.character && B.type && B.character(B.type(b.buildingType) || {}) === 'bigbox'); };
  function airlock(me) {
    const V3 = MB.view3d;
    if (!V3 || !V3.setWorldHidden) return;
    let hide = false;
    if (cur && cur.big && cur.plan.vestibule) {
      const fr = cur.at.frame, rx = (me.x - fr.o[0]) * fr.u[0] + (me.y - fr.o[1]) * fr.u[1], ry = (me.x - fr.o[0]) * fr.n[0] + (me.y - fr.o[1]) * fr.n[1];
      const { W, D } = cur.plan.room, v = cur.plan.vestibule;
      hide = rx > 0.3 && rx < W - 0.3 && ry > v[3] + BIG_DEEP && ry < D - 0.3 && (cur.at.exits || []).every((e) => Math.hypot(e[0] - me.x, e[1] - me.y) > BIG_EXIT);
    }
    V3.setWorldHidden(hide);
  }
  IL.airlock = () => !!(MB.view3d && MB.view3d.worldHidden && MB.view3d.worldHidden());
  // the rooms round the walker, nearest first: [{key, b, unit, d (to the building's walls), s (how near:
  // to its door; nearer when you walk toward it)}]
  let vel = [0, 0], last = null;
  const LL = MB.insideLive, laidOf = (b) => (LL ? LL.of(b) : null), isLaid = (room) => !!(room && room.at.laid);
  // (what a room is of: when it changes, it is built again)
  const madeOf = (b, unit) => (LL && LL.is(unit) ? ((o) => (o && o.wait ? (standing.get(keyOf(b.id, unit)) || {}).ivKey : (o || {}).made) || '')(laidOf(b)) : JSON.stringify(b.interior || null));
  // (a building's outlines: its own, and with rooms drawn in it those of its other parts, the ones in the ground too)
  const partsOf = (b) => { const r = b.resolved, more = LL && r.sections && r.sections.length && LL.has(b) ? r.sections.map((q) => q.footprint).filter((q) => q && q.length > 2) : []; return [r.footprint, ...more]; };
  // (inside one of them: in one in the ground only when you are down there, not on the grass over it)
  const within = (b, me) => { if (insideFp(b.resolved.footprint, me.x, me.y)) return true; const o = laidOf(b); return !!(o && !o.wait) && (b.resolved.sections || []).some((q) => q.footprint && q.footprint.length > 2 && (!q.buried || me.z < o.z0 - 1) && insideFp(q.footprint, me.x, me.y)); };
  function around(me) {
    const V3 = MB.view3d, codes = IL.CODES, out = [], now = performance.now();
    // (where you will be in a second and a half: the rooms ahead come first)
    if (last && now - last.t > 50) { const dt = (now - last.t) / 1000, vx = (me.x - last.x) / dt, vy = (me.y - last.y) / dt; vel = Math.hypot(vx, vy) < 15 ? [vx, vy] : [0, 0]; }
    if (!last || now - last.t > 50) last = { x: me.x, y: me.y, t: now };
    const ax = me.x + vel[0] * 1.5, ay = me.y + vel[1] * 1.5;
    for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || fp.length < 3 || Math.abs(fp[0][0] - me.x) > 400 || Math.abs(fp[0][1] - me.y) > 400) continue;
      const parts = partsOf(b), d = Math.min(...parts.map((p) => edgeDist(p, me.x, me.y))), big = isBig(b), inside = parts.some((p) => insideFp(p, me.x, me.y)); // (however deep in: the middle of a big store is far from its walls)
      if (d > (big ? BIG_NEAR + 2 : LEAVE) && !inside) continue;
      // (its inside drawn in the Building Designer: each hall and place of it a room, js/inside-live.js)
      const laid = laidOf(b);
      // (being read or worked out: the rooms of it standing stay)
      // (seen: from a big room open to others over rails and through wide ways, those, the far ones too: the zone's sees; before any behind a closed door)
      const here = laid && !laid.wait && inside ? laid.rooms.find((r) => r.g.sees && LL.holds(r, me.x, me.y, me.z, r.fh)) : null, seen = here ? here.g.sees : [];
      if (laid) { for (const r of laid.wait ? [...standing.values()].filter((q) => q.id === b.id && isLaid(q)).map((q) => q.at.laid) : laid.rooms) { const a = LL.far(r, me.x, me.y, me.z), c = LL.far(r, ax, ay, me.z) + 3; if (a < LEAVE || seen.includes(r.g.id)) out.push({ key: keyOf(b.id, r.unit), b, unit: r.unit, d: inside ? 0 : d, big: false, s: seen.includes(r.g.id) ? Math.min(a, c, 6) : LL.ahead(r, me.x, me.y, me.z) ? Math.min(a, c, Math.max(G().fullOut + 0.5, a * 0.3)) : Math.min(a, c) }); } if (!laid.part) continue; } // (part: a farm's barn, js/barn-live.js; its other rooms are found as ever)
      const uses = (V3.roomUses(b.id) || []).map(Math.floor);
      if (!uses.some((k) => codes.includes(k)) && !worksDoor(b)) continue;
      const sd = shopDoors(b), add = (unit, at) => out.push({ key: keyOf(b.id, unit), b, unit, d: inside ? 0 : d, big, s: Math.min(at(me.x, me.y), at(ax, ay) + 3) });
      if (sd.length) sd.forEach((w, k) => add(k, (x, y) => Math.hypot(w.x - x, w.y - y)));
      else add(null, (x, y) => (inside ? 0 : nearness(b, x, y)));
      const up = stairDoor(b);
      if (up) add('up', (x, y) => (cur && cur.b === b && cur.unit === 'up' && inside ? 0 : Math.hypot(up.x - x, up.y - y)));
    }
    return out.sort((p, q) => p.s - q.s);
  }
  // the floor of a drawn building's room at (x, y), about level with z, that is still being built or not yet stood on,
  // or the sill of a doorway: the rooms' floors stop at their walls, and someone slow between two of them fell through
  // to the floor below. null: none such (a little below the floor still counts: a slow machine's first step down)
  IL.floorDue = (x, y, z) => {
    if (!LL) return null;
    for (const b of new Set([...standing.values()].filter((q) => isLaid(q)).map((q) => q.b))) {
      const o = LL.of(b); if (!o) continue;
      let by = 0, sill = null;
      for (const r of o.rooms) {
        if (z - r.frame.z > 0.6 || r.frame.z - z > 0.9) continue;
        const d = LL.far(r, x, y, null, true); if (d > 0.3) continue;
        if (d < 0.05 && !(cur && cur.solid && cur.solid.has(keyOf(b.id, r.unit)))) return r.frame.z;
        if (d > 0) { by++; sill = sill == null ? r.frame.z : Math.max(sill, r.frame.z); } else by = -9; // (in a room whose floor is stood on: that floor alone decides, the stairs' opening included)
      }
      if (by > 1) return sill;
    }
    return null;
  };
  // is (x, y) in a standing room
  const inRoom = (room, x, y) => {
    const z = MB.walk.where().z - room.at.frame.z;
    if (isLaid(room)) return LL.holds(room.at.laid, x, y, z + room.at.frame.z, room.at.fh);
    if (room.plan.up) { const c = room.at.core.stair, f = room.at.frame, sx = (x - f.o[0]) * f.u[0] + (y - f.o[1]) * f.u[1], sy = (x - f.o[0]) * f.n[0] + (y - f.o[1]) * f.n[1]; if (z < 2.6 && !(sx > c.x0 && sx < c.x1 && sy > -0.25 && sy < c.yT + 0.3)) return false; } else if (z > 2.6 && room.b.resolved.stair) return false; // (over a shop: the flats' floors)
    const fr = room.at.frame, rx = (x - fr.o[0]) * fr.u[0] + (y - fr.o[1]) * fr.u[1], ry = (x - fr.o[0]) * fr.n[0] + (y - fr.o[1]) * fr.n[1], { W, D } = room.plan.room;
    return rx > -0.3 && rx < W + 0.3 && ry > -0.3 && ry < D + 0.3;
  };

  // ---- the lights -------------------------------------------------------------------------------
  // (indoors the furniture's reflected room lights it this much less as fill)
  const INDOOR_ENV = 0.85;
  // The room's lamps, every one, lit in the catalog's and the shell's shaders (js/furnish.js
  // F.setRoomLights), each standing room by its own set of uniforms and materials (F.roomSet), the sets
  // used again room after room. (No three.js lights: the six-light pool this replaced was kept in the
  // scene at zero, and adding it with the first room changed the scene's light count, so every material
  // in the city was compiled again: a stall of ten seconds and more the first time you walked near a shop.)
  const RB = MB.roomBatch || null; // (the rooms drawn together: js/room-batch.js)
  const takeSet = (C) => { C.sets = C.sets || []; const set = C.sets.pop() || C.F.roomSet(MB.view3d.walkHost().THREE); set.env.value = 1; return set; };
  const giveSet = (C, set) => { if (set) { set.of = null; shadeWith(C, set, null); C.sets.push(set); } };
  // The light worked out for a room past its furniture (js/room-light.js), by a worker, as two textures of its own. The
  // last ones are kept, for a room walked back into. (An older catalog's rooms have none.)
  const solved = new Map(), SOLVED = 40;
  const shadeWith = (C, set, got) => {
    if (!C.F.setRoomShade) return;
    const THREE = MB.view3d.walkHost().THREE, was = set.shade;
    set.shade = got ? C.F.roomShade(THREE, got) : null; set.got = got || null;
    C.F.setRoomShade(THREE, set.shade, set);
    if (was) was.dispose();
    if (RB) RB.lit(set);
  };
  async function shadeRoom(C, plan, lamps, key) {
    const w = startWorker(C);
    if (!w || !C.F.setRoomShade || !MB.roomLight || !lamps || !lamps.length) return null;
    const q = MB.roomLight.ask(plan, lamps), id = 'light:' + JSON.stringify(q), t0 = performance.now();
    if (solved.has(id)) { const r = solved.get(id); solved.delete(id); solved.set(id, r); return r; }
    const d = await w.ask(id, { light: q, id: 'light' }, key);
    if (!d || !d.light) return null;
    IL.lightMs = Math.round(performance.now() - t0);
    solved.set(id, d.light);
    if (solved.size > SOLVED) solved.delete(solved.keys().next().value);
    return d.light;
  }
  // a simple room's lamps: all of the front room's as at most four, their light added up
  function fewLamps(list) {
    const front = list.filter((l) => !l.zone);
    if (front.length < 5) return front;
    const b = front[0].box, long = b[2] - b[0] > b[3] - b[1] ? 0 : 2, lo = long ? b[1] : b[0], len = (long ? b[3] : b[2]) - lo, out = [];
    for (let k = 0; k < 4; k++) {
      const own = front.filter((l) => Math.max(0, Math.min(3, Math.floor(((l.at[long] - lo) / len) * 4))) === k);
      if (!own.length) continue;
      const power = own.reduce((a, l) => a + l.power, 0), at = [0, 1, 2].map((q) => own.reduce((a, l) => a + l.at[q] * l.power, 0) / power);
      const ch = (sh) => Math.round(own.reduce((a, l) => a + ((l.color >> sh) & 255) * l.power, 0) / power);
      const reach = Math.max(...own.map((l) => (l.range || 6) + Math.hypot(l.at[0] - at[0], l.at[2] - at[2])));
      out.push({ at, power, color: (ch(16) << 16) | (ch(8) << 8) | ch(0), range: reach, box: b });
    }
    return out;
  }
  function lightRoom(C, grp, set, lod) {
    grp.updateMatrixWorld(true);
    const L = grp.userData.roomLights || [];
    C.F.setRoomLights(MB.view3d.walkHost().THREE, lod ? fewLamps(L) : L, grp.matrixWorld, grp.userData.roomLevel, set);
    if (RB) RB.lit(set);
  }
  // (over the shops: the stair's lamps, and those of the floor you are on)
  function upLamps(room) {
    const grp = room.grp;
    // (a floor's furniture not built yet: its shell's lamps alone)
    const k = Math.max(1, room.floor || 0), on = room.fitted && room.fitted.get(k), plan = on ? Object.assign({}, room.plan, { pieces: room.plan.furniture[k] }) : room.plan;
    grp.userData.roomLights = room.C.I.roomLights(plan, room.plan.shell.lights.filter((l) => l.fl == null || l.fl === k));
    lightRoom(room.C, grp, room.set, 0);
  }
  // ---- the flats' furniture --------------------------------------------------------------------
  // A floor's furniture (js/upstairs.js plan.furniture) is built once you are at the stair, the floor you
  // are on first and then the next ones, and let go with the stair or two floors away. A flat's pieces
  // are drawn together, one mesh a material (some thirty draws for its hundred and fifty pieces). Only
  // the floor you are on is shown, and the next one while you are on the stair between them: a floor
  // and a ceiling always stand between you and the rest.
  // One flat's pieces as one mesh a material, a step at a time (built: prepare's).
  // (few: far off, all of a mesh's kind in one: metal, shiny, dull. Each draw costs the same however small, and a hall has hundreds)
  const FEW = (id) => (/^(brass|chrome|stainless|mirror|treadplate)$/.test(id) ? 'brass' : /^(gloss|china|marble|plastic|leather)$/.test(id) ? 'gloss' : /^(lamp|glass|print\.|screen)/.test(id) ? id : 'powder');
  function* merged(THREE, C, list, built, set, lod = 0, few = false) {
    const F = C.F, host = MB.view3d.walkHost(), G = list.map((p) => { const b = built.get(JSON.stringify(p.spec)), g = b.groups ? b : (F.shaded || F.grouped)(p.spec, lod, b); return few ? Object.assign({}, g, { groups: g.groups.map(([a, c, id]) => [a, c, FEW(id)]) }) : g; }), n = new Map();
    for (const g of G) for (const [, c, id] of g.groups) n.set(id, (n.get(id) || 0) + c);
    const out = new Map();
    for (const [id, c] of n) out.set(id, { o: 0, pos: new Float32Array(c * 9), nrm: new Int16Array(c * 9), col: new Uint16Array(c * 9), uv: new Float32Array(c * 6) });
    yield 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i], g = G[i], ca = Math.cos(p.a), sa = Math.sin(p.a);
      for (const [start, c, id] of g.groups) {
        const q = out.get(id), { pos, nrm, col, uv } = q, P = g.pos, N = g.nrm, K = g.col;
        for (let v = 0, a = start * 9, b = q.o * 3; v < c * 3; v++, a += 3, b += 3) {
          pos[b] = p.x + ca * P[a] + sa * P[a + 2]; pos[b + 1] = p.z + P[a + 1]; pos[b + 2] = -p.y - sa * P[a] + ca * P[a + 2];
          nrm[b] = 32767 * (ca * N[a] + sa * N[a + 2]); nrm[b + 1] = 32767 * N[a + 1]; nrm[b + 2] = 32767 * (-sa * N[a] + ca * N[a + 2]);
          col[b] = Math.min(1, K[a]) * 65535 + 0.5; col[b + 1] = Math.min(1, K[a + 1]) * 65535 + 0.5; col[b + 2] = Math.min(1, K[a + 2]) * 65535 + 0.5;
        }
        uv.set(g.uv.subarray(start * 6, (start + c) * 6), q.o * 2);
        q.o += c * 3;
      }
      yield i;
    }
    const grp = new THREE.Group();
    for (const [id, q] of out) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(q.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.nrm, 3, true));
      g.setAttribute('color', new THREE.BufferAttribute(q.col, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, F.material(THREE, id, host.renderer, set));
      m.name = id; m.receiveShadow = true; m.castShadow = false; m.userData.interior = true;
      grp.add(m);
      yield id;
    }
    return grp;
  }
  const alive = (room) => standing.get(room.key) === room && MB.walk.state === 'walking';
  async function fitFloor(room, k) {
    const { THREE, renderer, camera, scene } = MB.view3d.walkHost(), C = room.C, list = room.plan.furniture[k], t0 = performance.now();
    const built = await prepare({ pieces: list }, C, 0, room.key, {});
    if (!alive(room)) return;
    const floor = new THREE.Group();
    floor.name = 'furniture:' + k;
    let t = performance.now();
    const pause = async () => { if (performance.now() - t > BUDGET) { await nextFrame(); t = performance.now(); } return alive(room); };
    // (its lamps' own shapes, measured for their light: kept by the catalog)
    for (const p of list) if (/lamp$/.test(p.family)) { C.I.footprint(p.spec); if (!(await pause())) return; }
    for (const f of new Set(list.map((p) => p.flat))) {
      const it = merged(THREE, C, list.filter((p) => p.flat === f), built, room.set);
      let r;
      while (!(r = it.next()).done) if (!(await pause())) { drop(floor); return; }
      floor.add(r.value);
    }
    floor.position.copy(room.grp.position); floor.rotation.copy(room.grp.rotation);
    if (RB) await RB.take({ grp: floor, set: room.set, C, plan: room.plan }, () => alive(room)); // (drawn with all the rooms: js/room-batch.js)
    if (!alive(room)) { drop(floor); return; }
    await ready(MB.view3d.walkHost(), floor);
    if (!alive(room)) { drop(floor); return; }
    floor.position.set(0, 0, 0); floor.rotation.set(0, 0, 0);
    // (sent to the graphics card a few meshes a frame, before you are up there: a floor all at once is a jolt)
    const parts = floor.children.flatMap((g) => g.children);
    parts.forEach((m) => { m.visible = false; });
    room.grp.add(floor);
    for (let i = 0; i < parts.length; i++) { parts[i].visible = true; parts[i].frustumCulled = false; if (i % 6 === 5) { await nextFrame(); if (!alive(room)) { if (RB) RB.free(floor); return; } } }
    await nextFrame(); await nextFrame();
    if (!alive(room)) { if (RB) RB.free(floor); return; }
    parts.forEach((m) => { m.frustumCulled = true; });
    room.fitted.set(k, floor);
    IL.fitMs = Math.round(performance.now() - t0);
    if (room === cur) { showFloors(room); upLamps(room); lightWalker(room); }
  }
  function showFloors(room) {
    const z = (MB.walk.where().z - room.at.frame.z) / room.at.room.fh;
    for (const [k, g] of room.fitted) { g.visible = Math.abs(z - k) < 0.95; if (RB) RB.show(g, g.visible); }
  }
  // the floors you are near built, one at a time; those far off let go
  function fitFloors(room) {
    const all = room.plan.furniture;
    if (!all) return;
    if (!room.fitted) room.fitted = new Map();
    const at = Math.max(1, room.floor || 0);
    for (const [k, g] of room.fitted) if (Math.abs(k - at) > 1) { drop(g); room.fitted.delete(k); }
    if (room.fitting) return;
    const next = [at, at + 1, at - 1].find((k) => all[k] && all[k].length && !room.fitted.has(k));
    if (next == null) return;
    room.fitting = fitFloor(room, next).catch((e) => { console.warn('the furniture of', room.key, e); room.fitted.set(next, new (MB.view3d.walkHost().THREE).Group()); }).finally(() => { room.fitting = null; if (alive(room) && room === cur) fitFloors(room); });
  }
  // (the walker is lit by today's catalog's shared uniforms, js/walk.js: the lamps of the room you are at)
  function lightWalker(room) {
    const THREE = MB.view3d.walkHost().THREE;
    if (room) { MB.furnish.setRoomLights(THREE, room.grp.userData.roomLights || [], room.grp.matrixWorld, room.grp.userData.roomLevel); MB.furnish.setRoomShade(THREE, (room.set && room.set.shade) || null); }
    else { MB.furnish.setRoomLights(THREE, null); MB.furnish.setRoomShade(THREE, null); MB.furnish.envDiffuse.value = 1; }
  }

  // ---- building one ------------------------------------------------------------------------------
  // The pieces built and the materials' maps painted in a worker first (a big shelf takes the main
  // thread 70 ms to build, a big map half a second); without workers (a page opened from a file) the
  // pieces are built here, a frame's share at a time, and the maps painted as they are used.
  // (a worker a catalog version: a room baked by an older one is built by that one's files, js/catalogs.js)
  const workers = new Map();
  // (several of them, sharing one list of jobs: the room nearest you is always served first; a room's light after the
  // pieces of the next few: a room missing shows more than its light coming on a moment late)
  const HANDS = Math.max(1, Math.min(4, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4) >> 1));
  // (a room's light takes seconds to work out. Half the hands at most: a room's pieces never wait for them all)
  const long = (j) => !!j.msg.light, LONG = Math.max(1, HANDS >> 1);
  const rank = (key) => { const i = order.indexOf(key); return i < 0 ? 999 : i; };
  IL.worker = { read: 0, made: 0, painted: 0, other: 0 }; // (answers of the workers: read back from this computer, js/shape-store.js; shapes and lights made; materials painted; layouts)
  const startWorker = (C) => {
    if (workers.has(C.cv)) return workers.get(C.cv);
    const jobs = new Map(), hands = []; // jobs: key -> {msg, room (whose), done: [resolve]}, taken by a hand or waiting for one
    let dead = false;
    const give = () => {
      for (const h of hands) {
        if (h.job) continue;
        let best = null, br = Infinity; const full = hands.filter((q) => q.job && long(q.job)).length >= LONG;
        for (const j of jobs.values()) if (!j.taken && !(full && long(j))) { let r = Math.min(...[...j.rooms].map(rank)) + (j.msg.light ? 4 : 0); if (j.key.startsWith('b1/')) r = Math.min(r, 1.5); // (a simple room's few small shapes: before all but the two rooms nearest you)
          if (r < br) { br = r; best = j; } }
        if (!best) return;
        best.taken = true; h.job = best;
        h.worker.postMessage(best.msg);
      }
    };
    const end = (j, d) => { jobs.delete(j.key); for (const r of j.done) r(d); };
    const w = {
      ask: (key, msg, room) => new Promise((res) => {
        if (dead) { res(null); return; }
        const j = jobs.get(key);
        if (j) { j.done.push(res); j.rooms.add(room); return; }
        jobs.set(key, { key, msg, rooms: new Set([room]), done: [res], taken: false });
        give();
      }),
    };
    try {
      for (let i = 0; i < HANDS; i++) {
        const h = { job: null, worker: C.files || !MB.furnishHand ? new Worker('js/furnish-worker.js?v=546' + (C.files ? '#' + C.files.map((f) => f.split('/').pop()).join(',') : '')) : MB.furnishHand() };
        h.worker.onmessage = (e) => {
          const d = e.data, j = h.job;
          h.job = null; IL.worker[d.kept ? 'read' : d.build != null || d.light ? 'made' : d.px ? 'painted' : 'other']++; if (IL.onMade && !d.kept) IL.onMade(d);
          if (d.build == null && !d.error && !d.light) C.FM.prime(d.id, d);
          if (j) end(j, d.error ? null : d);
          give();
        };
        h.worker.onerror = () => { dead = true; workers.set(C.cv, null); for (const j of [...jobs.values()]) end(j, null); };
        hands.push(h);
      }
    } catch (e) { workers.set(C.cv, null); return null; }
    workers.set(C.cv, w);
    return w;
  };
  // the same hands for what stands in the yards (js/works-live.js), after whatever the rooms are waiting for: specs built at
  // lod, by their JSON, and the maps of their materials painted (paint); what could not be made is left out
  IL.make = async (C, specs, lod, paint, thin = 0) => {
    const out = new Map(), w = startWorker(C); if (!w) return out; const keys = [...new Set(specs.map((s) => JSON.stringify(s)))], ids = new Set();
    const got = await Promise.all(keys.map((k) => w.ask('y' + lod + '/' + thin + ':' + k, { build: k, lod, thin, raw: 1 }, 'yard'))); keys.forEach((k, i) => { if (got[i]) { out.set(k, got[i]); for (const id of got[i].mats) ids.add(id); } });
    const need = paint ? [...ids].filter((id) => C.FM.lib[id] && !C.FM.has(id)) : []; if (need.length && startWorker(C)) await Promise.all(need.map((id) => startWorker(C).ask(id, { id }, 'yard')));
    return out;
  };
  // each spec's build at lod, by its JSON (F.grouped's from the worker, else F.build's), for the room's
  // meshes; the materials they use painted
  async function prepare(plan, C, lod, key, pt) {
    const { FM, F } = C, ids = new Set(), built = new Map();
    if (plan.floorMat) ids.add(plan.floorMat);
    for (const rm of plan.rooms || []) if (rm.floorMat) ids.add(rm.floorMat);
    for (const a of plan.areas || []) if (a.finish && a.finish.floorMat) ids.add(a.finish.floorMat);
    const keys = [...new Set(C.I.piecesFor(plan, (lod > 0 || pt.part) && !pt.whole).map((p) => JSON.stringify(p.spec)))];
    const w = startWorker(C), p0 = performance.now();
    pt.n = keys.length;
    const thin = (pt.thin = lod || pt.whole ? 0 : G().thin); // (the plainer levels: js/mesh-thin.js)
    if (w) {
      const got = await Promise.all(keys.map((k) => w.ask('b' + lod + '/' + thin + ':' + k, { build: k, lod, thin }, key)));
      keys.forEach((k, i) => { if (got[i]) { built.set(k, got[i]); for (const id of got[i].mats) ids.add(id); } });
    }
    // (what the worker could not build, built here)
    let t0 = performance.now();
    for (const k of keys) {
      if (built.has(k)) continue;
      const b = F.build(JSON.parse(k), lod);
      built.set(k, b);
      for (const id of b.mesh.mats) ids.add(id);
      if (performance.now() - t0 > BUDGET) { await nextFrame(); t0 = performance.now(); }
    }
    pt.shapes = Math.round(performance.now() - p0);
    const need = [...ids].filter((id) => FM.lib[id] && !FM.has(id));
    if (need.length && startWorker(C)) await Promise.all(need.map((id) => startWorker(C).ask(id, { id }, key)));
    pt.mats = need.length; pt.paint = Math.round(performance.now() - p0) - pt.shapes;
    return built;
  }
  // a room's shaders ready. Not waited for: the glow round its lamps, which comes on a moment later if it must (a busy
  // computer made its few lines last of all, and finished rooms stood hidden for them twenty seconds)
  let glowing = null;
  const ready = (host, grp) => {
    const glows = []; grp.traverse((o) => { if (o.isPoints && o.visible) glows.push(o); });
    if (glows.length) { for (const o of glows) o.visible = false; glowing = glowing || host.makeReady(glows[0]); glowing.then(() => { for (const o of glows) o.visible = true; }); }
    return host.makeReady({ name: grp.name, children: grp.children, traverse: (f) => grp.traverse((o) => { if (!o.isPoints) f(o); }), traverseVisible: (f) => grp.traverseVisible(f) });
  };
  // (a frame's share of the building, ms)
  const BUDGET = 8;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  // (lod 0: in full; 1: the simple room of a shop down the street. Nothing is shown yet: `show`.)
  let bench = Promise.resolve();
  async function build(b, unit = null, lod = 0, still = false, short = false) { // (still: for an export, nobody walking; short: its back rooms not furnished yet)
    const mine = gen, gone = () => !still && (gen !== mine || MB.walk.state !== 'walking');
    const V3 = MB.view3d, host = V3.walkHost(), I = MB.interiors, B = MB.buildings;
    const wins = V3.buildingWins(b.id);
    if (!wins || !wins.length) return null;
    const type = B.type(b.buildingType) || {};
    const fh = b.resolved.floorHeight || type.floorHeight || 3.6;
    const up = unit === 'up', laid = LL && LL.is(unit), at = laid ? LL.at(b, unit, wins) : up ? MB.upstairs.at(b, wins, fh) : I.fromBuilding(b, wins, fh, unit);
    if (!at) return null;
    const T = [performance.now()], pt = (IL.prep = { plan: 0, shapes: 0, n: 0, paint: 0, mats: 0, whole: still });
    // (the layout saved when the building was placed, js/room-bake.js)
    const plan = laid ? Object.assign(at.plan, { cv: laidOf(b).cv }) : up ? MB.upstairs.plan(b, at, MB.roomBake ? await MB.roomBake.flats(b, at) : MB.flats.plan(MB.upstairs.shell(b, at))) : MB.roomBake ? await MB.roomBake.plan(b, unit, at) : I.plan(at.room);
    if (up && plan.pieces) plan.pieces = MB.interiorKinds.saidIn(plan.pieces, MB.interiorKinds.inJapan(b));
    // (the furniture catalog that made it: the shapes, the materials, the walls)
    const C = await MB.catalogs.get(plan.cv);
    if (!C) return null;
    pt.plan = Math.round(performance.now() - T[0]);
    const part = (pt.part = short && !still && !lod && !laid && !up && C.I.piecesFor(plan, true).length < C.I.piecesFor(plan, false).length), front = (lod > 0 && !still) || part;
    // a back door to the outside: the building's own (drawn on its back wall, js/yard.js storeDoor; the
    // room's back exit put there, room.backAt, I.fromBuilding), that wall cut and carved at the door
    // (you see out through it, and walk out); any other back door (no door outside there: a row's
    // unit, a layout that could not take it), a room short of the back wall (the building runs on
    // past its 18 m) or ground behind too far down for steps: the door stays locked
    if (!laid) { at.carves = [at.carve]; at.exits = []; }
    // the cellar (plan.cellar, js/interiors.js cellarOf): the building's own walls and the ground cut
    // away round it, so it shows down its stairs; the walker stands there on its floors, not the ground
    at.pits = at.pits || [];
    if (plan.cellar) {
      const [x0, y0, x1, y1] = plan.cellar.rect, fr = at.frame, c = I.toMap(fr, (x0 + x1) / 2, (y0 + y1) / 2, 0);
      const bx = { cx: c[0], cy: c[1], ux: fr.u[0], uy: fr.u[1], hu: (x1 - x0) / 2 + 0.05, hd: (y1 - y0) / 2 + 0.05 };
      at.pits.push(Object.assign({}, bx, { z0: fr.z + plan.cellar.z - 1, z1: fr.z + 0.2 }));
      at.cuts.splice(1, 0, Object.assign({}, bx, { z0: fr.z + plan.cellar.z - 1, z1: fr.z - 0.03 }));
    }
    for (const d of plan.doors) {
      if (d.wall !== 'back' || d.fixed || laid) continue; // (a laid one's: LL.at)
      if (d.kind !== 'back' || plan.room.backAt == null || Math.abs(d.x - plan.room.backAt) > 0.05 || !backOut(at, plan.room.D, d, host)) { d.locked = true; continue; }
      d.out = true;
      at.exits.push(I.toMap(at.frame, d.x, at.backY + 0.3, 0));
      // (the facade's own door there, and anything else on the wall over the doorway: hidden, the room's door stands in it)
      for (const w of wins) {
        if (w.nx * at.frame.n[0] + w.ny * at.frame.n[1] < 0.9) continue;
        const u = (w.x - at.frame.o[0]) * at.frame.u[0] + (w.y - at.frame.o[1]) * at.frame.u[1];
        if (Math.abs(u - d.x) < d.w / 2 + w.w / 2 + 0.1 && w.z - w.h / 2 < at.frame.z + 2.3 && w.z + w.h / 2 > at.frame.z && !at.wins.includes(w)) at.wins.push(w);
      }
      const fr = at.frame, c = I.toMap(fr, d.x, at.backY, 0), m = I.toMap(fr, d.x, (plan.room.D + at.backY) / 2, 0), top = 2.14; // (inside the door's frame, 2.1-2.16)
      at.cuts.splice(1, 0, { cx: c[0], cy: c[1], ux: fr.u[0], uy: fr.u[1], hu: d.w / 2 + 0.02, hd: 0.45, z0: fr.z - 0.05, z1: fr.z + top }); // (after the front door's: before the windows, which may run past the shader's 16)
      at.carves.push({ cx: m[0], cy: m[1], ux: fr.u[0], uy: fr.u[1], hu: d.w / 2 - 0.03, hd: (at.backY - plan.room.D) / 2 + 0.6, z0: fr.z - 0.6, z1: fr.z + top });
    }
    const built = await prepare(plan, C, lod, keyOf(b.id, unit), pt);
    // (a great room full of things, js/louis-fit.js: each 11 m of its floor has a simple form too, shown from CELL_FAR on)
    const twice = laid && !lod && !still && plan.venue === 'bare' && plan.pieces.length > 12 ? await prepare(plan, C, 1, keyOf(b.id, unit), { whole: true }) : null; // (every piece of it, those behind its own walls too)
    // (the pieces' reflections: made once, in a frame of its own)
    if (!C.envDone) { C.F.envMap(host.THREE, host.renderer); C.envDone = true; await nextFrame(); }
    if (gone()) return null;
    T.push(performance.now());
    const set = takeSet(C);
    // (a drawn building's rooms: many of them near at once, their pieces drawn together, one mesh a material for every
    // 9 m of floor. Nothing in them is taken out by hand while it is walked)
    const parts = function* () {
      const g = yield* C.I.threeSteps(host.THREE, plan, { renderer: host.renderer, lights: false, built, lod, set, front, bare: true }), by = new Map(), cell = !twice ? 9 : Math.max(plan.room.W, plan.room.D) > 18.5 ? 11 : 99; // (a small one all in one: fewer draws)
      const EL = still ? null : MB.elevators, pieces = EL ? EL.split(C, b, C.I.piecesFor(plan, front), built, lod) : C.I.piecesFor(plan, front); // (the elevators that work: js/elevators.js)
      if (EL && twice) EL.split(C, b, C.I.piecesFor(plan, front), twice, 1); // (their far form without the doors that move, too)
      for (const p of pieces) { const k = Math.floor(p.x / cell) + ',' + Math.floor(p.y / cell) + (twice && p.spec.kind === 'chandelier' ? ' lamps' : ''); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
      for (const [k, l] of by) {
        const full = yield* merged(host.THREE, C, l, built, set, lod); if (!twice) { g.add(full); continue; }
        const far = yield* merged(host.THREE, C, l, twice, set, 1, true), two = new host.THREE.LOD(), at = [l.reduce((s, p) => s + p.x, 0) / l.length, 1.6, -l.reduce((s, p) => s + p.y, 0) / l.length]; two.position.set(...at); for (const q of [full, far]) q.position.set(-at[0], -at[1], -at[2]); two.addLevel(full, 0); two.addLevel(far, CELL_FAR + (/lamps/.test(k) ? 14 : 0), 0.08); g.add(two);
      }
      if (EL) EL.hang(C, host.THREE, g, pieces, set, lod); return g;
    };
    const it = laid ? parts() : C.I.threeSteps(host.THREE, plan, { renderer: host.renderer, lights: false, built, lod, set, front });
    const slow = [];
    let r, work = 0, longest = 0;
    // (rooms are got ready together, but put together one at a time: a frame's share is one room's)
    const before = bench;
    let free;
    bench = new Promise((q) => { free = q; });
    await before;
    try {
    if (gone()) { giveSet(C, set); return null; }
    let t0 = performance.now();
    for (;;) {
      const ts = performance.now();
      r = it.next();
      slow.push([r.value, Math.round(performance.now() - ts)]);
      if (r.done) break;
      if (performance.now() - t0 > BUDGET) { const dt = performance.now() - t0; work += dt; longest = Math.max(longest, dt); await nextFrame(); t0 = performance.now(); if (gone()) { giveSet(C, set); return null; } }
    }
    work += performance.now() - t0;
    longest = Math.max(longest, performance.now() - t0);
    } finally { free(); }
    IL.longest = Math.round(longest);
    IL.slow = slow.filter((q) => typeof q[0] === 'string').sort((a, b) => b[1] - a[1]).slice(0, 5);
    IL.buildWork = Math.round(work);
    const grp = r.value;
    // (what has rolled in, a boat, a car, a truck: the yard's own shapes in the room's light, js/works-plan.js)
    if (plan.stands && plan.stands.length && MB.worksPlan && V3.standIns) {
      const mats = set && set.shell;
      const mat = (kind, make) => { const k = 'stand:' + kind; if (mats && mats.has(k)) return mats.get(k); const m = make(); m.onBeforeCompile = (s) => C.F.roomLightShader(host.THREE, s, { wall: false, set }); if (mats) mats.set(k, m); return m; };
      for (const m of V3.standIns(MB.worksPlan.standIns(b, plan), mat)) grp.add(m);
    }
    T.push(performance.now());
    const fr = at.frame;
    grp.position.set(fr.o[0], fr.z, -fr.o[1]);
    grp.rotation.y = Math.atan2(fr.u[1], fr.u[0]);
    grp.name = 'interior:' + b.id + (unit == null ? '' : '/' + unit);
    // (under the roof: the sun's shadow map need not draw the room's pieces)
    grp.traverse((o) => { if (o.isMesh) { o.userData.interior = true; o.castShadow = false; } });
    backSteps(plan, at, grp, host.THREE);
    const hung = laid ? LL.join({ at, plan, grp }, host.THREE, C, set) : null;
    lightRoom(C, grp, set, lod);
    const light = lod || plan.up ? null : shadeRoom(C, plan, grp.userData.roomLights, keyOf(b.id, unit));
    // (into the batches all the rooms share, hidden there until `show`; not an export's)
    if (RB && !still) { await RB.take({ grp, set, C, plan, hung }, () => !gone()); if (gone()) { drop(grp); giveSet(C, set); return null; } }
    // (its shaders ready before it is shown, the back rooms' too, which else popped in late as a door
    // swung; in the scene's lights and environment)
    if (!still) {
      await ready(host, grp); // (its painted room stays up meanwhile: a room shown before its shaders are ready freezes the picture)
      if (gone()) { drop(grp); giveSet(C, set); return null; }
    }
    // (its light waited for a moment only: a busy machine's comes on when it is worked out, the room there already)
    if (light && set) {
      set.of = grp;
      const LATE = {}, got = await (still ? light : Promise.race([light, new Promise((q) => setTimeout(() => q(LATE), 700))]));
      if (got === LATE) light.then((r) => { if (r && set.of === grp) { shadeWith(C, set, r); if (cur && cur.set === set) lightWalker(cur); } });
      if (gone()) { drop(grp); giveSet(C, set); return null; }
      if (got && got !== LATE) shadeWith(C, set, got);
    }
    T.push(performance.now());
    IL.timing = T.slice(1).map((t, i) => Math.round(t - T[i]));
    return { key: keyOf(b.id, unit), id: b.id, unit, b, lod, set, big: !laid && isBig(b), hung, ivKey: madeOf(b, unit), thin: pt.thin, part, C, at, plan, grp, open: plan.doors.map(() => false), hold: plan.doors.map(() => null) };
  }
  // ---- for an export (js/unitypack.js) ----------------------------------------------------------
  // the rooms building b has: a unit each (null: the whole building; k: a row's shop; 'up': the flats;
  // 'in:<id>': one drawn in the Building Designer)
  IL.units = async (b) => {
    if (!(await load()) || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) return [];
    const some = []; for (let i = 0, l; (l = laidOf(b)); i++) { if (!l.wait) { if (l.part) { some.push(...l.rooms.map((r) => r.unit)); break; } return l.rooms.map((r) => r.unit); } if (i > 600) return []; await new Promise((r) => setTimeout(r, 50)); }
    const uses = (MB.view3d.roomUses(b.id) || []).map(Math.floor);
    if (!uses.some((k) => IL.CODES.includes(k)) && !worksDoor(b)) return some;
    const sd = shopDoors(b), out = [...some, ...(sd.length ? sd.map((w, k) => k) : [null])];
    if (stairDoor(b)) out.push('up');
    return out;
  };
  // how far (x, y) is from it: a shop of a row by its door, a room on its own by its building
  IL.far = (b, unit, x, y) => {
    if (LL && LL.is(unit)) { const r = LL.room(b, unit); return r ? LL.far(r, x, y, null) : Infinity; }
    const d = doorOf(b, unit);
    return d ? Math.hypot(d.x - x, d.y - y) : insideFp(b.resolved.footprint, x, y) ? 0 : edgeDist(b.resolved.footprint, x, y);
  };
  // One room, its saved layout, stood where it belongs: {grp (three.js, in the scene's space),
  // cuts (as V3.setCuts takes them), pits, wins (the painted openings it replaces), tris (what is bumped
  // into, map space)}, or null. open: its doors stand open. Its materials are used again by the next
  // room: read them before asking for another, then call done().
  // lod 1: its pieces' simple shapes.
  IL.forExport = async (b, unit, { open = false, lod = 0 } = {}) => {
    const room = await build(b, unit, lod, true);
    if (!room) return null;
    const { grp, at, plan, C } = room, THREE = MB.view3d.walkHost().THREE;
    let cuts = at.cuts, wins = at.wins;
    if (plan.up) {
      const fl = at.floors.slice(1);
      cuts = [...cuts, ...fl.flatMap((f) => f.cuts)]; wins = [...wins, ...fl.flatMap((f) => f.wins)];
      for (const k of Object.keys(plan.furniture || {})) {
        const list = plan.furniture[k];
        if (!list || !list.length) continue;
        const built = await prepare({ pieces: list }, C, lod, room.key, {}), it = merged(THREE, C, list, built, room.set, lod);
        let r;
        do r = it.next(); while (!r.done);
        grp.add(r.value);
      }
    }
    (grp.userData.doors || []).forEach((rec, i) => { if (rec.fixed) return; const on = !!open && !plan.doors[i].locked; C.I.setDoor(rec, on ? 1 : 0); room.open[i] = on; });
    if (open && MB.barnLive) MB.barnLive.open(room); // (a barn's big doors)
    grp.updateMatrixWorld(true);
    return { grp, cuts, pits: at.pits || [], wins, tris: trisOf(room), recipe: plan.room.recipe, done: () => { drop(grp); giveSet(C, room.set); } };
  };
  // (geometry only: the materials are the set's, used again)
  const drop = (grp) => { if (RB) grp.traverse((o) => { if (RB.has(o)) RB.free(o); }); if (grp.parent) grp.parent.remove(grp); grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); };
  // the walls cut, the cellars dug and the painted windows hidden for every room standing, nearest first
  let order = [];
  function openings() {
    const V3 = MB.view3d, rs = [...standing.values()].sort((p, q) => (q === cur) - (p === cur) || order.indexOf(p.key) - order.indexOf(q.key));
    // (the stair's: the windows of the floor you are on too, at most 16 to a list)
    V3.setCuts(rs.flatMap((q) => { const c = q.plan.up && q === cur && q.floor ? [...q.at.cuts, ...q.at.floors[q.floor].cuts] : q.at.cuts, out = []; for (let i = 0; i < c.length; i += 16) out.push(c.slice(i, i + 16)); return out; }));
    if (V3.setPits) V3.setPits(rs.flatMap((q) => q.at.pits || []));
    hideAll();
  }
  // a room built put up, in place of the one that stood there (a simple one, or before an edit): in one go
  function show(room) {
    const old = standing.get(room.key);
    MB.view3d.walkHost().scene.add(room.grp);
    if (RB) RB.show(room.grp);
    standing.set(room.key, room);
    if (old) {
      room.named = old.named; room.indoor = old.indoor;
      // (its doors as they stood)
      if (old.plan.doors.length === room.plan.doors.length) old.grp.userData.doors.forEach((rec, i) => { if (rec.t > 0 && !rec.fixed) room.C.I.setDoor(room.grp.userData.doors[i], rec.t); room.open[i] = old.open[i]; room.hold[i] = old.hold[i]; });
      drop(old.grp); giveSet(old.C, old.set);
    }
    if (old && old === cur) { cur = null; enter(room); if (DZ.sel && !byKey(DZ.sel)) DZ.sel = null; if (DZ.on) panel(); }
    openings();
  }
  // the room you are at changes: its collision, its lamps on the walker
  function enter(room) {
    if (cur === room) return;
    if (cur) { for (const q of standing.values()) if (!room || q.id !== room.id || !isLaid(q)) q.set.env.value = 1; if (!standing.has(cur.key)) cur.set.env.value = 1; designOff(); }
    const was = cur; if (RB) Promise.resolve().then(RB.sync);
    if (isLaid(was) && isLaid(room) && was.id === room.id) { room.indoor = was.indoor; room.named = was.named ? 0 : 0; }
    cur = room;
    if ((was && was.floor) || (room && room.plan.up)) { if (was) was.floor = 0; if (room && room.plan.up) { room.floor = MB.upstairs.floorAt(room.at, MB.walk.where().z); upLamps(room); fitFloors(room); } openings(); }
    if (room) { solids(room); lightWalker(room); return; }
    lightWalker(null);
    MB.view3d.walkHost().setIndoor(0);
    MB.walk.setRoom(null, []);
    if (MB.view3d.setWorldHidden) MB.view3d.setWorldHidden(false);
  }
  function remove(room) {
    if (room === cur) enter(null);
    standing.delete(room.key);
    openings();
    drop(room.grp);
    giveSet(room.C, room.set);
  }
  // A back door to the outside: the sill across the wall's thickness, and steps down to the ground
  // when the floor stands above it (a riser of at most 0.18 m, treads 0.3 m deep). Drawn in the
  // room's group (room x, height, -room y); their tops kept for the walker (at.stepTops, room frame).
  function backSteps(plan, at, grp, THREE) {
    at.stepTops = [];
    const I = MB.interiors, fr = at.frame;
    const mat = backSteps.mat || (backSteps.mat = new THREE.MeshStandardMaterial({ color: 0x8a8784, roughness: 0.9 })); // (shared: teardown frees geometry only)
    const box = (x0, x1, y0, y1, z0, z1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0), mat);
      m.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
      m.userData.interior = true;
      grp.add(m);
    };
    // (the front door's threshold: across the city's wall to the room's floor, so no ground shows
    // in the doorway)
    const fd = plan.room.door;
    if (fd && at.frontY != null) { const a = fd.x - fd.w / 2 - 0.05, b = fd.x + fd.w / 2 + 0.05; box(a, b, at.frontY - 0.06, 0.02, -0.08, 0.004); at.stepTops.push([a, at.frontY - 0.06, b, 0.02, 0]); }
    for (const d of plan.doors) {
      if (!d.out) continue;
      const a = d.x - d.w / 2 - 0.05, b = d.x + d.w / 2 + 0.05, y0 = plan.room.D - 0.01, y1 = at.backY + 0.04;
      box(a, b, y0, y1, -0.08, 0.004);
      at.stepTops.push([a, y0, b, y1, 0]);
      // (the ground as drawn, where the walker stands: view3d's ground mesh)
      const host = MB.view3d.walkHost(), q = I.toMap(fr, d.x, at.backY + 0.6, 0), g = host && host.meshGroundAt ? host.meshGroundAt(q[0], q[1]) : fr.z;
      const rise = fr.z - g;
      if (!(rise > 0.12) || rise > 1.5 || plan.room.industry) continue; // (a warehouse's steps are drawn with its outside) (a floor over 1.5 m up: no back steps, the door stays a door onto the drop)
      const m = Math.max(2, Math.ceil(rise / 0.18));
      for (let k = 1; k < m; k++) {
        const top = -(rise * k) / m, ya = y1 + (k - 1) * 0.3;
        box(a, b, ya, ya + 0.3, -rise - 0.15, top);
        at.stepTops.push([a, ya, b, ya + 0.3, top]);
      }
    }
  }
  // the walker's collision: the room's own, the city's wall carved at the front door (and a back door
  // to the outside, with its sill and steps)
  function trisOf(room) {
    const I = MB.interiors, fr = room.at.frame, t0 = room.plan.up ? MB.upstairs.solids(room.plan, room.open) : room.C.I.solids(MB.elevators ? MB.elevators.plan(room) : room.plan, room.open, { leaves: true });
    const st = isLaid(room) ? LL.shut(room) : []; if (MB.elevators) MB.elevators.walls(room, st);
    for (const s of room.plan.stands || []) { const [x0, y0, x1, y1] = s.rect, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; if (!(s.z > 0.5)) c.forEach(([x, y], i) => { const [p, q] = c[(i + 1) % 4]; st.push(x, y, 0, p, q, 0, p, q, 2, x, y, 0, p, q, 2, x, y, 2); }); } // (a car, a truck, on a lift let down too: walked round)
    for (const [x0, y0, x1, y1, z] of room.at.stepTops || []) st.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
    const t = st.length ? [...t0, ...st] : t0, out = new Float32Array(t.length);
    for (let i = 0; i < t.length; i += 3) {
      const p = I.toMap(fr, t[i], t[i + 1], t[i + 2]);
      out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2];
    }
    return out;
  }
  // (a laid building's rooms open on one another: all of those standing near at once, each one's kept till a door of it moves)
  const mates = (room) => (isLaid(room) ? [...standing.values()].filter((q) => q.id === room.id && isLaid(q) && (q === room || LL.far(q.at.laid, MB.walk.where().x, MB.walk.where().y, MB.walk.where().z) < 12)) : [room]);
  function solids(room) {
    room.tris = null;
    const all = mates(room), lists = all.map((q) => q.tris || (q.tris = trisOf(q)));
    room.mates = all.map((q) => q.key).join();
    room.solid = new Set(all.map((q) => q.key)); // (whose floors are stood on: IL.floorDue)
    let out = lists[0];
    if (lists.length > 1) { out = new Float32Array(lists.reduce((n, l) => n + l.length, 0)); let o = 0; for (const l of lists) { out.set(l, o); o += l.length; } }
    MB.walk.setRoom(out, all.flatMap((q) => q.at.carves || [q.at.carve]), all.flatMap((q) => q.at.pits || []));
  }
  // a back door that opens to the outside: the room reaches the building's back wall (not a building
  // that runs on past the room's 18 m) and the ground behind is within 1.5 m of the floor (steps down)
  function backOut(at, D, d, host) {
    if (at.backY == null || at.backY - D > 0.45) return false;
    const q = MB.interiors.toMap(at.frame, d.x, at.backY + 0.6, 0), g = host && host.meshGroundAt ? host.meshGroundAt(q[0], q[1]) : at.frame.z;
    return !(at.frame.z - g > 1.5);
  }

  // (the windows the room stands in for: hidden while it stands; again each check, as the city redraws)
  // (a building drawn again since its room was built, its baked room's vents on the roof: the same windows, new ones in the list)
  const winKey = (w) => [w.x, w.y, w.z, w.w, w.h].map((v) => Math.round(v * 50)).join();
  const fresh = (q) => {
    const now = MB.view3d.buildingWins(q.id);
    if (q.drawn === now || !now.length) return;
    q.drawn = now;
    const by = new Map(now.map((w) => [winKey(w), w])), of = (l) => l.forEach((w, i) => { const n = by.get(winKey(w)); if (n) l[i] = n; });
    of(q.at.wins); if (q.at.floors) for (const f of Object.values(q.at.floors)) if (f && f.wins) of(f.wins);
  };
  const hideAll = () => (standing.forEach(fresh), MB.view3d.hideWins)([...standing.values()].flatMap((q) => (q.plan.up && q === cur && q.floor ? [...q.at.wins, ...q.at.floors[q.floor].wins] : q.at.wins)));

  function teardown() {
    gen++;
    if (MB.elevators) MB.elevators.reset();
    if (cur) enter(null);
    if (!standing.size) return;
    const all = [...standing.values()];
    standing.clear();
    openings();
    for (const q of all) { drop(q.grp); giveSet(q.C, q.set); }
  }
  // every room standing, nearest first (for tests and measuring)
  IL.rooms = () => [...standing.values()].sort((p, q) => order.indexOf(p.key) - order.indexOf(q.key)).map((q) => ({ id: q.id, unit: q.unit, lod: q.lod, recipe: q.plan.room.recipe, cur: q === cur, floors: q.fitted ? [...q.fitted.keys()] : undefined }));
  IL.current = () => (cur ? { id: cur.id, unit: cur.unit, recipe: cur.plan.room.recipe, venue: cur.plan.room.venue || null, label: (MB.interiors.venue(cur.plan.room) || {}).label || null, room: cur.plan.room, pieces: cur.plan.pieces.length, doors: cur.grp.userData.doors.map((d) => +d.t.toFixed(2)), open: cur.open.slice() } : null);
  IL.plan = () => (cur ? cur.plan : null);
  // the room's frame in map space ({o, u, n, z}: js/interiors.js I.toMap)
  IL.frame = () => (cur ? cur.at.frame : null);

  // ---- doors -------------------------------------------------------------------------------------
  // each door's middle in map coordinates
  const doorAt = (room, d) => {
    const I = MB.interiors, { W, D } = room.plan.room;
    // (the plan's own d.at: the doors between rooms stand inside it)
    // (d.use: where to stand to work it, off its wall's middle: the vault's door and its day gate
    // share one gap)
    const p = d.at ? (Array.isArray(d.use) ? [d.at[0] + d.use[0], d.at[1] + d.use[1]] : d.use ? [d.at[0], d.at[1] + d.use] : d.at) : d.wall === 'front' ? [d.x, 0] : d.wall === 'back' ? [d.x, D] : d.wall === 'left' ? [0, d.x] : [W, d.x];
    return I.toMap(room.at.frame, p[0], p[1], 1);
  };
  function nearestDoor(room, x, y) {
    let best = -1, bd = REACH;
    const up = room.plan.up ? MB.walk.where().z - room.at.frame.z : 0; // (only the doors of the floor you are on)
    room.plan.doors.forEach((d, i) => { if (d.fixed || d.locked || d.kind === 'opening' || (d.z != null && Math.abs(d.z - up) > 1.5)) return; const p = doorAt(room, d), dd = Math.hypot(p[0] - x, p[1] - y); if (dd < bd) { bd = dd; best = i; } });
    return best;
  }
  // (a laid building's rooms open on one another: the nearest door of any of them on your floor)
  function doorHere(me) {
    let best = null; for (const room of mates(cur)) { if (room !== cur && Math.abs(me.z - room.at.frame.z) > 1.5) continue; const i = nearestDoor(room, me.x, me.y); if (i < 0) continue; const p = doorAt(room, room.plan.doors[i]), d = Math.hypot(p[0] - me.x, p[1] - me.y); if (!best || d < best.d) best = { room, i, d }; } return best;
  }
  // (or the elevator, nearer than any door)
  const liftHere = (me) => { const d = MB.elevators ? MB.elevators.near() : null; if (d == null) return false; const q = d > 0 ? doorHere(me) : null; return !q || d <= q.d; };
  // a door within reach (E is the door's then, not the scooter's)
  IL.doorNear = () => { if (!cur || MB.walk.state !== 'walking') return false; return liftHere(MB.walk.where()) || !!doorHere(MB.walk.where()); };
  // E: open or shut the nearest door (a glass door held as you leave it)
  IL.use = () => {
    if (!cur || MB.walk.state !== 'walking') return false;
    if (liftHere(MB.walk.where())) return MB.elevators.use();
    const q = doorHere(MB.walk.where());
    if (!q) return false;
    const { room, i } = q; room.hold[i] = !(room.hold[i] != null ? room.hold[i] : room.open[i]);
    return true;
  };
  // the room's name: its kind's label (a sports bar, a takeout counter), else its trade's
  const RECIPE_NAME = { diner: 'Diner', cafe: 'Cafe', konbini: 'Convenience store', bank: 'Bank', bar: 'Bar', cleaners: 'Dry cleaners', izakaya: 'Izakaya', restaurant: 'Restaurant', laundromat: 'Laundromat', shop: 'Shop', countershop: 'Counter shop', salon: 'Salon', office: 'Office', flats: 'Apartments', gaming: 'Gaming hall', hall: 'Hall', civic: 'Hall', home: 'Home' };
  IL.nameOf = (room) => (MB.interiorKinds.venue(room) || {}).label || RECIPE_NAME[room.recipe] || room.recipe;
  IL.prompt = () => {
    if (!cur || MB.walk.state !== 'walking') return '';
    if (DZ.on) return designHint();
    if (liftHere(MB.walk.where())) return MB.elevators.prompt();
    const at = doorHere(MB.walk.where());
    // (no door at hand: the place's name for a moment as you step in)
    if (!at) return cur.named && performance.now() - cur.named < 3000 ? (isLaid(cur) ? cur.at.laid.name : IL.nameOf(cur.plan.room)) : '';
    const { room, i } = at, shut = room.hold[i] != null ? !room.hold[i] : !room.open[i];
    const what = { vault: 'the vault door', daygate: 'the day gate' }[room.plan.doors[i].kind] || 'the door';
    return (shut ? 'E: open ' : 'E: shut ') + what;
  };
  // a room's doors, the one you are at (another's, left open, swing shut). Every room behind them stands
  // whole, its back rooms too, doors open or shut: the walls hide what they hide
  function doorsTick(room, me, dt) {
    const I = room.C.I, recs = room.grp.userData.doors;
    let changed = false;
    recs.forEach((rec, i) => {
      const p = doorAt(room, rec.door), near = Math.hypot(p[0] - me.x, p[1] - me.y) < AUTO;
      const want = rec.fixed ? true : room.hold[i] != null ? room.hold[i] : (rec.auto || (isLaid(room) && (rec.door.wall === 'front' || rec.door.out))) && near && Math.abs(me.z - room.at.frame.z) < (isLaid(room) ? 1.5 : 1e9);
      // (an auto door let go of once you are clear of it)
      if (room.hold[i] != null && !near && ((rec.auto && room.hold[i] === true) || (isLaid(room) && (rec.door.wall === 'front' || rec.door.out))) && Math.hypot(p[0] - me.x, p[1] - me.y) > AUTO * 2.5) room.hold[i] = null;
      const t = rec.t + (want ? 1 : -1) * dt * (rec.door.open === 'slide' ? 1.8 : 1.4);
      if (Math.abs(t - rec.t) > 1e-4 && ((want && rec.t < 1) || (!want && rec.t > 0))) I.setDoor(rec, t);
      // collision follows the door: open once it is half open, shut once it is nearly shut
      const open = rec.t > 0.5;
      if (open !== room.open[i]) { room.open[i] = open; changed = true; }
    });
    if (room.hung && LL.swing(room, me, dt)) changed = true;
    if (changed) room.tris = null;
    if (changed && (room === cur || (isLaid(room) && room.id === (cur || {}).id))) solids(cur);
  }
  function animate(now) {
    raf = 0;
    if (!cur) return;
    if (DZ.on) designTick();
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const me = MB.walk.where();
    if (cur.big) airlock(me);
    if (cur.plan.up) { const f = MB.upstairs.floorAt(cur.at, me.z); if (f !== cur.floor) { cur.floor = f; openings(); upLamps(cur); lightWalker(cur); fitFloors(cur); } if (cur.fitted) showFloors(cur); }
    for (const room of standing.values()) if (room === cur || (isLaid(cur) && isLaid(room) && room.id === cur.id) || room.grp.userData.doors.some((rec) => rec.t > 0 && !rec.fixed)) doorsTick(room, me, dt);
    // indoors: the sky's fill light eased down while you stand inside the room's walls, back up as
    // you leave (the room's own lamps then light it)
    {
      const fr = cur.at.frame, rx = (me.x - fr.o[0]) * fr.u[0] + (me.y - fr.o[1]) * fr.u[1], ry = (me.x - fr.o[0]) * fr.n[0] + (me.y - fr.o[1]) * fr.n[1];
      const { W, D } = cur.plan.room, want = (isLaid(cur) ? within(cur.b, me) : rx > 0.15 && rx < W - 0.15 && ry > 0.15 && ry < D - 0.15) ? 1 : 0;
      cur.indoor = (cur.indoor || 0) + (want - (cur.indoor || 0)) * Math.min(1, dt * 2.5);
      if (cur.indoor > 0.5 && !cur.named) cur.named = performance.now();
      else if (cur.indoor < 0.1 && cur.named && performance.now() - cur.named > 3000) cur.named = 0;
      (cur.host || (cur.host = MB.view3d.walkHost())).setIndoor(cur.indoor);
      MB.furnish.envDiffuse.value = 1 - INDOOR_ENV * cur.indoor;
      for (const q of isLaid(cur) ? standing.values() : [cur]) if (q === cur || (isLaid(q) && q.id === cur.id)) q.set.env.value = 1 - INDOOR_ENV * cur.indoor;
    }
    if (RB) RB.sync();
    raf = requestAnimationFrame(animate);
  }

  // ---- the interior designer ---------------------------------------------------------------------
  // G in a room (Walk Around) starts it: the piece under the crosshair outlined, a click picks it.
  // Picked: Delete (or X) takes it out with what stands on it, [ and ] turn it 15 degrees (Shift: 90),
  // M carries it (it follows the crosshair over the floor; a click sets it down, M again leaves it),
  // C gives it another look. Esc frees the mouse for the panel: the piece's options and sizes, and a
  // piece from the catalog added where you look. Each change is one undo step, kept on the building
  // (b.interior.edits: js/buildings.js B.setEdits, js/interiors.js I.editRoom); G again stops.
  const DZ = { on: false, sel: null, aim: null, carry: null, boxes: null, panel: null, catalog: null };
  IL.designing = () => DZ.on && !!cur;
  // the view's ray in the room's frame (x along the front, y in, z up from the floor)
  function viewRay() {
    const host = MB.view3d.walkHost(), T = host.THREE, c = host.camera, fr = cur.at.frame;
    const o = c.getWorldPosition(new T.Vector3()), d = c.getWorldDirection(new T.Vector3());
    const mx = o.x - fr.o[0], my = -o.z - fr.o[1];
    return { o: [mx * fr.u[0] + my * fr.u[1], mx * fr.n[0] + my * fr.n[1], o.y - fr.z], d: [d.x * fr.u[0] - d.z * fr.u[1], d.x * fr.n[0] - d.z * fr.n[1], d.y] };
  }
  // where the ray first enters box b [x0, y0, z0, x1, y1, z1] (a box the eye stands in: none)
  const slab = (r, b) => {
    let t0 = 0, t1 = 14;
    for (let k = 0; k < 3; k++) {
      const lo = b[k], hi = b[k + 3];
      if (Math.abs(r.d[k]) < 1e-9) { if (r.o[k] < lo || r.o[k] > hi) return null; continue; }
      let a = (lo - r.o[k]) / r.d[k], c = (hi - r.o[k]) / r.d[k];
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) return null;
    }
    return t0 > 0 ? t0 : null;
  };
  const vol = (p) => (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]) * (p.z1 - p.z0);
  // the piece the crosshair is on (the nearest; of two at once, the smaller: a glass on the bar)
  function aimed() {
    const r = viewRay(), I = cur.C.I, plan = cur.plan;
    // (no further than the first wall between rooms, or shut door in it; through an open one)
    let best = null, bt = Infinity, stop = Infinity;
    (plan.walls || []).forEach((w, wi) => {
      const t = slab(r, [w.x0, w.y0, w.z0 || 0, w.x1, w.y1, w.top || plan.room.H]);
      if (t == null || t >= stop) return;
      const u = w.x1 - w.x0 >= w.y1 - w.y0 ? r.o[0] + r.d[0] * t : r.o[1] + r.d[1] * t, z = r.o[2] + r.d[2] * t;
      if (!plan.doors.some((d, i) => d.wall === 'inner' && d.wi === wi && (d.fixed || cur.open[i]) && Math.abs(u - d.x) < d.w / 2 && z < (d.top || 2.1))) stop = t;
    });
    for (const p of cur.plan.pieces) {
      for (const q of I.pieceRects(p)) {
        const t = slab(r, [q[0], q[1], p.z0, q[2], q[3], p.z1]);
        if (t != null && t < stop + 0.02 && (t < bt - 0.05 || (t < bt + 0.05 && vol(p) < vol(best)))) { best = p; bt = t; }
      }
    }
    return best;
  }
  // the floor point under the crosshair (room frame), or null looking up
  function floorAim() {
    const r = viewRay();
    if (r.d[2] > -0.05) return null;
    const t = -r.o[2] / r.d[2], { W, D } = cur.plan.room;
    return [Math.max(0.2, Math.min(W - 0.2, r.o[0] + r.d[0] * t)), Math.max(0.2, Math.min(D - 0.2, r.o[1] + r.d[1] * t))];
  }
  // the outlines: yellow what you aim at, cyan what is picked
  function outlines() {
    if (DZ.boxes) return DZ.boxes;
    const host = MB.view3d.walkHost(), T = host.THREE, g = new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1));
    const mk = (color) => { const m = new T.LineSegments(g, new T.LineBasicMaterial({ color, depthTest: false, transparent: true })); m.renderOrder = 999; m.visible = false; host.scene.add(m); return m; };
    return (DZ.boxes = { aim: mk(0xffd24a), sel: mk(0x4ae0ff) });
  }
  function showBox(m, p, at) {
    if (!p) { m.visible = false; return; }
    const fr = cur.at.frame, [x0, y0, x1, y1] = p.rect, dx = at ? at[0] - (x0 + x1) / 2 : 0, dy = at ? at[1] - (y0 + y1) / 2 : 0;
    const c = MB.interiors.toMap(fr, (x0 + x1) / 2 + dx, (y0 + y1) / 2 + dy, (p.z0 + p.z1) / 2);
    m.position.set(c[0], c[2], -c[1]);
    m.rotation.set(0, Math.atan2(fr.u[1], fr.u[0]), 0);
    m.scale.set(Math.max(0.05, x1 - x0) + 0.04, Math.max(0.05, p.z1 - p.z0) + 0.04, Math.max(0.05, y1 - y0) + 0.04);
    m.visible = true;
  }
  const byKey = (key) => (cur && key ? cur.plan.pieces.find((p) => p.key === key) : null);
  function designTick() {
    const B = outlines(), sel = byKey(DZ.sel);
    DZ.aim = DZ.carry ? null : aimed();
    showBox(B.aim, DZ.aim && DZ.aim !== sel ? DZ.aim : null);
    showBox(B.sel, sel, DZ.carry ? floorAim() : null);
  }
  function designOff() {
    DZ.on = false; DZ.sel = null; DZ.carry = null; DZ.aim = null;
    if (DZ.boxes) { DZ.boxes.aim.visible = false; DZ.boxes.sel.visible = false; }
    panel();
  }
  // G: start or stop
  IL.design = () => {
    if (isLaid(cur)) { MB.ui.toast('This inside was drawn in the Building Designer. Change it there, in its Inside view.'); return false; }
    if (!cur || cur.plan.up || MB.walk.state !== 'walking') return false;
    if (DZ.on) designOff();
    else { DZ.on = true; panel(); }
    return true;
  };
  // an edit made: put on the building (one per piece: a later one for the same piece merged into it;
  // in a row of shops each its own shop's, e.unit: js/interiors.js I.fromBuilding takes that shop's)
  const mineE = (q) => (q.unit == null ? null : q.unit) === (cur.unit == null ? null : cur.unit);
  function commit(e) {
    const b = MB.doc.get('buildings', cur.id);
    if (!b || !b.interior) return;
    if (cur.unit != null) e = Object.assign({}, e, { unit: cur.unit });
    const list = (b.interior.edits || []).slice(), i = list.findIndex((q) => q.key === e.key && mineE(q)), old = i >= 0 ? list[i] : null;
    if (i >= 0) list.splice(i, 1);
    // (a piece brought in and then taken out again: no edit at all)
    if (!(e.del && old && old.add)) list.push(e.del ? Object.assign({ key: e.key, del: true }, e.unit != null ? { unit: e.unit } : {}) : Object.assign({}, old || {}, e));
    MB.buildings.setEdits(b, list);
  }
  IL.designCommit = (e) => (cur ? commit(e) : null); // (for tests)
  IL.designAim = () => { const p = IL.designing() ? aimed() : null; return p ? { key: p.key, room: p.zone || 0 } : null; }; // (for tests)
  // turn p by da about its middle
  function turn(p, da) {
    const cx = (p.rect[0] + p.rect[2]) / 2, cy = (p.rect[1] + p.rect[3]) / 2, ox = p.x - cx, oy = p.y - cy, c = Math.cos(da), s = Math.sin(da);
    commit({ key: p.key, x: +(cx + c * ox - s * oy).toFixed(3), y: +(cy + s * ox + c * oy).toFixed(3), a: +(p.a + da).toFixed(4) });
  }
  // another look: a new roll of the same family and style, its sizes kept
  function anotherLook(p) {
    const F = cur.C.F, s = p.spec, def = F.families[s.family];
    for (let k = 1; k < 8; k++) {
      const n = F.roll(s.family, ((s.seed | 0) * 31 + 7919 * k) % 1000000007, s.style || undefined);
      for (const d in def.dims) if (s[d] != null) n[d] = s[d];
      if (!F.problems(n).length && JSON.stringify(n) !== JSON.stringify(s)) return commit({ key: p.key, spec: n });
    }
  }
  // a click: pick what you aim at, or set down what you carry
  IL.designClick = () => {
    if (!IL.designing()) return false;
    if (DZ.carry) {
      const p = byKey(DZ.carry), at = floorAim();
      DZ.carry = null;
      if (p && at) commit({ key: p.key, x: +(at[0] + p.x - (p.rect[0] + p.rect[2]) / 2).toFixed(3), y: +(at[1] + p.y - (p.rect[1] + p.rect[3]) / 2).toFixed(3) });
      return true;
    }
    const p = aimed();
    DZ.sel = p ? p.key : null;
    panel();
    return true;
  };
  // the keys while designing (k: e.key lower-cased); true: taken
  IL.designKey = (k, shift) => {
    if (!IL.designing()) return false;
    if (k === 'g') { designOff(); return true; }
    const p = byKey(DZ.sel);
    if (!p) return false;
    if (k === 'delete' || k === 'backspace' || k === 'x') { DZ.sel = null; DZ.carry = null; commit({ key: p.key, del: true }); panel(); return true; }
    if (k === '[' || k === '{' || k === ']' || k === '}') { turn(p, ((k === '[' || k === '{') ? 1 : -1) * (shift ? Math.PI / 2 : Math.PI / 12)); return true; }
    if (k === 'm') { DZ.carry = DZ.carry ? null : p.key; return true; }
    if (k === 'c') { anotherLook(p); return true; }
    return false;
  };
  function designHint() {
    const p = byKey(DZ.sel);
    if (DZ.carry) return 'Click: set it down · M: leave it';
    if (p) return `${label(p)} · Del: remove · [ ]: turn · M: move · C: another look · Esc: options · G: done`;
    return 'Designing: click a piece · Esc: the panel · G: done';
  }
  const label = (p) => { const def = cur.C.F.families[p.family] || {}; return (p.role && p.role !== 'added' ? p.role : def.name || p.family).replace(/^./, (c) => c.toUpperCase()); };
  // the panel (shown while designing; used with the mouse freed): the picked piece's options, sizes,
  // Remove, Back to how it was; Add from the catalog
  function panel() {
    if (!DZ.on || !cur) { if (DZ.panel) DZ.panel.style.display = 'none'; return; }
    if (!DZ.panel) {
      DZ.panel = document.createElement('div');
      DZ.panel.className = 'interior-designer';
      DZ.panel.style.cssText = 'position:fixed;right:12px;top:80px;width:260px;max-height:70vh;overflow:auto;background:rgb(20,22,26);color:#eee;font:12px sans-serif;padding:10px;border-radius:6px;z-index:50';
      document.body.append(DZ.panel);
    }
    const P = DZ.panel, F = cur.C.F, p = byKey(DZ.sel);
    P.style.display = '';
    P.textContent = '';
    const row = (el) => { const d = document.createElement('div'); d.style.margin = '4px 0'; d.append(el); P.append(d); return el; };
    const text = (t, bold) => { const s = document.createElement('div'); s.textContent = t; if (bold) s.style.fontWeight = 'bold'; return row(s); };
    const button = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; return row(b); };
    text('Interior designer', true);
    if (p) {
      const s = p.spec, def = F.families[s.family];
      text(label(p) + ' (' + (def.name || s.family) + ')');
      for (const k in def.slots) {
        const opts = def.slots[k].filter((o) => !(def.rules ? def.rules(F.refit(Object.assign({}, s, { [k]: o }), k), k) : []).length);
        if (opts.length < 2) continue;
        const sel = document.createElement('select');
        for (const o of opts) { const op = document.createElement('option'); op.value = String(o); op.textContent = k + ': ' + o; op.selected = s[k] === o; sel.append(op); }
        sel.onchange = () => {
          const v = opts.find((o) => String(o) === sel.value), n = F.refit(Object.assign({}, s, { [k]: v }), k);
          if (def.fix) def.fix(n);
          if (def.palette) n.colors = def.palette(n, F.rng((n.seed | 0) + 1));
          if (!F.problems(n).length) commit({ key: p.key, spec: n });
        };
        row(sel);
      }
      for (const d in def.dims) {
        const r = typeof def.dims[d] === 'function' ? def.dims[d](s) : def.dims[d];
        if (!(r[1] - r[0] > 1e-3)) continue;
        const lab = document.createElement('label'), inp = document.createElement('input');
        lab.textContent = d + ' ';
        inp.type = 'range'; inp.min = r[0]; inp.max = r[1]; inp.step = Math.max(0.01, (r[1] - r[0]) / 50); inp.value = s[d];
        inp.onchange = () => { const n = Object.assign({}, s, { [d]: +(+inp.value).toFixed(3) }); if (!F.problems(n).length) commit({ key: p.key, spec: n }); };
        lab.append(inp);
        row(lab);
      }
      button('Another look (C)', () => anotherLook(p));
      button('Turn 90°', () => turn(p, Math.PI / 2));
      button('Move (M)', () => { DZ.carry = p.key; });
      button('Remove (Del)', () => { DZ.sel = null; commit({ key: p.key, del: true }); panel(); });
      if (p.edited && !p.key.startsWith('add#')) button('Back to how it was', () => { const b = MB.doc.get('buildings', cur.id); MB.buildings.setEdits(b, (b.interior.edits || []).filter((q) => !(q.key === p.key && mineE(q)))); });
    } else text('Click a piece to pick it (the crosshair).');
    // the catalog
    text('Add from the catalog', true);
    const cat = document.createElement('select');
    const ids = F.list.slice().sort((a, b) => (F.families[a].name || a).localeCompare(F.families[b].name || b));
    for (const id of ids) { const op = document.createElement('option'); op.value = id; op.textContent = F.families[id].name || id; op.selected = id === DZ.catalog; cat.append(op); }
    cat.onchange = () => { DZ.catalog = cat.value; };
    row(cat);
    button('Add where I look', () => {
      const fid = cat.value || ids[0], b = MB.doc.get('buildings', cur.id), list = (b && b.interior && b.interior.edits) || [];
      DZ.catalog = fid;
      const n = 1 + Math.max(0, ...list.filter((q) => q.add && mineE(q)).map((q) => +q.key.split('#')[1] || 0));
      const me = MB.walk.where(), fr = cur.at.frame, mx = me.x - fr.o[0], my = me.y - fr.o[1];
      const at = floorAim() || [mx * fr.u[0] + my * fr.u[1], mx * fr.n[0] + my * fr.n[1] + 1.2];
      const spec = F.roll(fid, (cur.plan.room.seed | 0) + 101 * n);
      DZ.sel = 'add#' + n;
      commit({ key: 'add#' + n, add: true, spec, x: +at[0].toFixed(3), y: +at[1].toFixed(3), a: 0, z: 0 });
    });
    if (cur.b.interior && cur.b.interior.edits && cur.b.interior.edits.some(mineE)) button('Undo every change here', () => { const b = MB.doc.get('buildings', cur.id), rest = (b.interior.edits || []).filter((q) => !mineE(q)); MB.buildings.setEdits(b, rest.length ? rest : null); DZ.sel = null; });
  }

  // ---- the watch ---------------------------------------------------------------------------------
  // which room you are at: the one you stand in; else the one whose door (or back exit) is nearest, the
  // one before keeping its place until another's is 0.3 m nearer (two shops' doors may stand side by side)
  function atRoom(list, me) {
    for (const q of cur ? [cur, ...standing.values()] : standing.values()) if (inRoom(q, me.x, me.y)) return q;
    if (cur && isLaid(cur) && within(cur.b, me)) { const near = [...standing.values()].filter((q) => q.id === cur.id && isLaid(q)).sort((p, q) => LL.far(p.at.laid, me.x, me.y, me.z) - LL.far(q.at.laid, me.x, me.y, me.z))[0]; if (near) return near; }
    if (cur && standing.has(cur.key) && (isLaid(cur) ? within(cur.b, me) : insideFp(cur.b.resolved.footprint, me.x, me.y))) return cur;
    const dist = (q) => { const e = list.find((w) => w.key === q.key), sd = doorOf(q.b, q.unit), s = isLaid(q) ? LL.far(q.at.laid, me.x, me.y, me.z) : sd ? Math.hypot(sd.x - me.x, sd.y - me.y) : nearness(q.b, me.x, me.y); return e ? Math.min(s, ...(q.at.exits || []).map((x) => Math.hypot(x[0] - me.x, x[1] - me.y))) : Infinity; };
    let best = cur && standing.has(cur.key) ? cur : null, bd = best ? dist(best) - 0.3 : Infinity;
    for (const q of standing.values()) { const d = dist(q); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  const failed = new Map(); // room key -> when to try again (a building not drawn yet, or with no room)
  // the rooms being got ready, up to TOGETHER at once, and NEAR_TOO more for one close by (a far room's
  // floors still being painted never hold up the shop you are walking into)
  const TOGETHER = 3, NEAR_TOO = 2, IN_FULL = 2, AT_DOOR = 5, GO_IN = 2.5, busy = new Map(); // (key -> built how; IN_FULL: how many at most of those not at your door)
  // while you are still choosing where to land: the catalog loaded, the workers started and theirs too
  let warmed = false;
  async function warm() {
    if (warmed) return;
    warmed = true;
    try {
      if (!(await load())) { warmed = false; return; }
      const C = await MB.catalogs.get(MB.catalogs.now), w = startWorker(C);
      if (w) { const k = JSON.stringify(C.F.roll('chair', 1)); for (let i = 0; i < HANDS; i++) w.ask('warm' + i, { build: k, lod: 1 }, ''); }
    } catch (e) { console.warn('interior', e); }
  }
  async function check() {
    const W = MB.walk;
    if (IL.enabled && W && W.state === 'placing' && MB.view3d && MB.view3d.ready) warm();
    if (!IL.enabled || !W || W.state !== 'walking' || !MB.view3d || !MB.view3d.ready) { teardown(); last = null; return; }
    const me = W.where(), list = around(me), now = performance.now();
    order = list.map((q) => q.key);
    // gone, rebuilt, or left well behind: removed
    let kept = 0;
    for (const q of [...standing.values()].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))) {
      const w = list.find((e) => e.key === q.key);
      if (!w || w.b.resolved !== q.b.resolved || (kept >= G().max + SPARE && q !== cur)) remove(q); else { kept++; q.b = w.b; }
    }
    const at = atRoom(list, me);
    if (at !== cur) enter(at);
    if (isLaid(cur) && cur.mates !== mates(cur).map((q) => q.key).join()) solids(cur);
    if (standing.size) hideAll();
    if (cur && !raf) { lastT = 0; raf = requestAnimationFrame(animate); }
    if (busy.size >= TOGETHER + NEAR_TOO || !list.length) return;
    // the next to build: the nearest one missing, too simple for how near it is, or changed
    const want = (e) => (e.unit === 'up' || e.big || e.s < G().fullIn || (e.s < G().fullOut && standing.has(e.key) && standing.get(e.key).lod === 0) || (cur && cur.key === e.key && inRoom(cur, me.x, me.y)) ? 0 : 1);
    const near = list.filter((e) => standing.has(e.key) || e.d <= (e.big ? BIG_NEAR : NEAR)).filter((e) => e.unit !== 'up' || standing.has(e.key) || e.s < G().fullOut).slice(0, G().max).filter((e) => !((failed.get(e.key) || 0) > now));
    const goingIn = (e) => e.big || e.s < GO_IN || !!(cur && cur.key === e.key && inRoom(cur, me.x, me.y));
    const changed = (e) => { const q = standing.get(e.key); return (q.part && goingIn(e)) || q.ivKey !== madeOf(e.b, e.unit) || (q.lod === 0 && (q.thin || 0) !== G().thin); };
    const need = near.filter((e) => !busy.has(e.key) && (!standing.has(e.key) || standing.get(e.key).lod > want(e) || changed(e)));
    const atDoor = (e) => e.s < AT_DOOR || e.big || (cur && cur.key === e.key), first = (e) => !standing.has(e.key) && !atDoor(e) && e.unit !== 'up'; // (simple first)
    const places = busy.size < TOGETHER, inFull = [...busy.values()].filter((l) => !l).length;
    const job = need.find(atDoor) || (places && (need.find((e) => first(e) && e.s < G().fullIn) || (inFull < IN_FULL && need.find((e) => !first(e) && !want(e))) || need.find((e) => first(e) || want(e))))
      // (nothing else to do: the ones passed made simple again)
      || (busy.size ? null : near.find((e) => standing.get(e.key).lod < want(e)));
    if (!job) return;
    const lod = first(job) ? 1 : want(job);
    const short = !goingIn(job);
    busy.set(job.key, lod);
    if (busy.size < TOGETHER + NEAR_TOO) setTimeout(check, 0); // (another alongside)
    const mine = gen;
    try {
      if (!(await load())) return;
      if (W.state !== 'walking') return;
      const t0 = performance.now(), b = MB.doc.get('buildings', job.b.id);
      // (the shops of a row are known only once the catalog is loaded)
      if (!b || (job.unit == null && (shopDoors(b).length || laidOf(b)))) return;
      const room = await build(b, job.unit, lod, false, short);
      if (!room) { failed.set(job.key, performance.now() + 3000); const q = standing.get(job.key); if (q && gen === mine && q.ivKey !== madeOf(b, job.unit)) remove(q); return; }
      // (changed or left while it was being built: not shown)
      const now2 = MB.doc.get('buildings', b.id);
      if (gen !== mine || !now2 || now2.resolved !== b.resolved) { drop(room.grp); giveSet(room.C, room.set); return; }
      show(room);
      const m2 = W.where(), at2 = atRoom(around(m2), m2);
      if (at2 !== cur) enter(at2);
      if (lod === 0) IL.lastBuildMs = Math.round(performance.now() - t0);
      if (IL.onBuilt) IL.onBuilt({ key: room.key, lod, ms: Math.round(performance.now() - t0), s: job.s, timing: IL.timing });
      if (cur && !raf) { lastT = 0; raf = requestAnimationFrame(animate); }
    } catch (e) {
      console.warn('interior', e);
      failed.set(job.key, performance.now() + 3000);
    } finally { busy.delete(job.key); }
    // (and the next one straight away)
    if (gen === mine) setTimeout(check, 0);
  }
  IL.check = check;
  IL.inner = { standing, cur: () => cur, solids, takeSet, giveSet }; // (js/elevators.js)
  IL.stop = () => teardown();
  timer = setInterval(check, 400);
  if (timer && timer.unref) timer.unref(); // (in Node, the cookbook export: never what keeps it running)
  IL.SRC = SRC;
})();
