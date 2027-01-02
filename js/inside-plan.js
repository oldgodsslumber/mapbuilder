// The builder's side of the Building Designer's Inside view, in js/furnish-worker.js: what there is to choose from
// (meta) and one place worked out (plan), as js/inside.js N.ask puts it.
(function (g) {
  const MB = (g.MB = g.MB || {}), P = (MB.insidePlan = {}), R = MB.venueRules, C = MB.venueCarve, V = MB.venueFurnish, K = MB.venueCheck;
  const defs = () => MB.venueDefs || {}, name = (o) => (R.OBJECTS[o] || {}).label || o;
  // furniture not built yet: a place of it is divided up, not furnished
  const built = (o) => Object.keys((R.OBJECTS[o] || { from: { a: 1 } }).from || {}).length > 0;
  const ready = (def) => def.areas.every((a) => !a.must || (R.AREAS[a.type].needs || []).every(built));
  P.meta = () => ({
    names: Object.fromEntries(Object.keys(R.OBJECTS).map((o) => [o, name(o)])), things: Object.fromEntries(Object.keys(R.OBJECTS).filter((o) => built(o) && R.OBJECTS[o].from).map((o) => [o, name(o)])),
    areas: Object.fromEntries(Object.keys(R.AREAS).map((k) => { const A = R.AREAS[k]; return [k, { label: A.label || k, walled: !!A.walled, building: A.building || null, short: (A.short || {}).us || 1, color: (MB.venueColors || {})[k] || '#d8d4cb', things: [...(A.needs || []), ...(A.may || [])].map((o) => ({ id: o, label: name(o), built: built(o) })) }]; })),
    places: Object.fromEntries(Object.values(defs()).map((d) => [d.id, { label: d.label, areas: [...new Set(d.areas.map((a) => a.type))], restroom: true, size: (d.size || {}).us || null, jp: !(d.size || {}).us, within: d.within || null, works: !!d.works, kind: d.works ? 'works' : /^restaurant/.test(d.replaces || '') ? 'eat' : !d.replaces ? 'bar' : /^cafe/.test(d.replaces) ? 'eat' : d.shop && !/^(salon|laundromat)|studio|martial|tattoo|painting/.test(d.replaces + ' ' + d.id) ? 'shop' : 'service', ready: ready(d) }])),
  });
  // (the whole layout, for the 3D view: js/inside-3d.js)
  // (glass in its door, but for the rooms nobody should see into)
  const PRIVATE = /^(restroom|utility|hall|locker bays|shower room|locker lounge|massage room|facial room|sauna|spa changing room|storage|women’s toilets|men’s toilets|family toilet|cleaning room|goods stock|towel store|private shower|truck bays)$/;
  // (and a steel door on what a base keeps locked; sea green on the old battery's)
  const STEEL = /^(armory issue|brig floor|intelligence desks|base security desks|radio benches|command floor|backup power floor|pump floor|emergency store floor|secure file rows|base stores floor|tunnel landing|weapons magazine floor|gate guard floor|airfield radio desks|airport stores floor|lamp and sign racks|runway light floor|lost luggage floor|bombsight vault floor|hangar repair floor|airplane engine floor|instrument shop floor|sheet metal floor|club hangar floor|club workshop floor|rented hangar floor|hangout hangar floor|project hangar floor|airport truck floor|spray shed floor|dive locker floor|galley floor)$/, OLD = /^(old (bunk|galley|wash|shell|powder|engine|plotting|exchange|hangar|ready|radio|store) floor|parachute loft floor|old guard post|(battery officer|gun battery) floor)$/;
  const whole = (out) => {
    const kinds = out.areas.filter((a) => !a.inset && a.kind !== 'entry').map((a) => a.kind), quiet = kinds.some((k) => /^(locker bays|massage room|facial room|sauna)$/.test(k)) || kinds.every((k) => PRIVATE.test(k));
    Object.assign(out.doors[0], { leaves: out.doors[0].w >= 1.5 ? 2 : 1, open: 'swing', glass: !quiet, top: 2.2 }); if (quiet) out.room.leaf = [0.17, 0.078, 0.036]; const old = kinds.some((k) => OLD.test(k)); if (old || kinds.some((k) => STEEL.test(k))) { out.doors[0].glass = false; out.room.leaf = old ? [0.09, 0.15, 0.12] : [0.24, 0.27, 0.3]; } if (kinds.every((k) => /^(restroom|utility|hall)$/.test(k))) { out.room.light = 'restroom'; out.pieces = out.pieces.filter((p) => p.role !== 'exit sign'); } out.transom = out.transom || null; out.accent = null; out.scheme = null; MB.interiors.layIn(out); MB.interiors.pieceKeys(out.pieces); try { return MB.roomFlat.json(out); } catch (e) { return null; }
  };
  // the type whose areas these are most like: its furniture and finish
  const like = (types) => Object.values(defs()).filter((d) => !d.works && (d.size || {}).us).map((d) => { const s = new Set([...d.areas.map((a) => a.type), 'restroom', 'utility', 'hall']); return { d, v: types.filter((t) => s.has(t)).length * 10 - d.areas.length * 0.1 - d.areas.filter((a) => a.must && !types.includes(a.type)).length * 2 - (/night|club|karaoke|music|arcade/.test(d.id) ? 6 : 0) }; }) // (a night out only where its own areas are painted)
   .sort((a, b) => b.v - a.v)[0].d;
  const thin = (p, more) => Object.assign({ over: (p.pieces || []).filter((q) => q.rect && (q.hung || q.role === 'light')).map((q) => ({ key: q.key, rect: q.rect })), W: p.room && p.room.W, D: p.room && p.room.D, H: p.room && p.room.H, areas: p.areas.filter((a) => a.kind !== 'entry').map((a) => ({ id: a.id, kind: a.kind, rect: a.rect, inset: !!a.inset })), walls: p.walls.map((w) => [w.x0, w.y0, w.x1, w.y1]), doors: p.doors.map((d) => ({ wall: d.wall, x: d.x, w: d.w, at: d.at, up: d.wi != null && p.walls[d.wi] ? p.walls[d.wi].x1 - p.walls[d.wi].x0 < p.walls[d.wi].y1 - p.walls[d.wi].y0 : false })), pieces: (p.pieces || []).filter((q) => q.rect && (q.role === 'added' || q.edited || (!q.hung && q.role !== 'light' && q.role !== 'decor'))).map((q) => ({ key: q.key, role: q.role, rect: q.rect, x: q.x, y: q.y, a: q.a, at: q.z || 0, z: q.z0 || 0, top: q.z1 || 0, flat: !!q.flat, on: !!q.on, edited: !!q.edited, spec: q.spec, tops: (q.surfaces || []).map((s) => [...s.rect, s.z]) })) }, more);
  // the door along the hall outside it: where it was asked for, then other places along there
  // (kept to some of its areas and none of them can fill it: the rest too, though another floor has them)
  P.plan = (q) => {
    const p = plan1(q); if (!p.fail || !q.only || q.areas) return p; const all = plan1(Object.assign({}, q, { only: undefined })); if (all.fail) return p;
    all.notes = [...(all.notes || []), 'It has areas here that are elsewhere in the building too: the ones left over would not fill it']; return all;
  };
  const plan1 = (q) => {
    const at = [q.door.x], w = q.door.w / 2 + 0.6; if (q.span) for (const t of [0.28, 0.72, 0.14, 0.86, 0.4, 0.6]) { const x = +(q.span[0] + (q.span[1] - q.span[0]) * t).toFixed(2); if (x > w && x < q.W - w && at.every((v) => Math.abs(v - x) > 0.8)) at.push(x); }
    // (rooms whose walls can only meet the building's windows: laid out as if there were none, and said so)
    let first = null, best = null, near = 0; const tries = at.map((x) => ({ x })); if ((q.windows || []).length) for (const x of at.slice(0, 3)) tries.push({ x, blind: true });
    for (const { x, blind } of tries) {
      const r = one(Object.assign({}, q, { door: { x, w: q.door.w } }, blind ? { windows: [], backAt: null, seen: q.windows } : {})); if (!first) first = r; if (r.fail) continue;
      if (blind) r.notes = [...(r.notes || []), 'One of its inside walls meets a window of the building, which is walled up inside: move that window in the Wall view']; r.door = x;
      if (!r.bare || r.unbuilt) { if (!(r.notes || []).length || blind) return r; if (!best || r.notes.length < best.notes.length) best = r; if (++near >= 2) return best; } if (first.fail) first = r;
    }
    return best || first;
  };
  // a type kept to some of its areas (and to the things those can have), the sure ones past their odds
  const cut = (type, only, sure) => {
    const areas = type.areas.filter((a) => !only || only.includes(a.type)).map((a) => (sure.includes(a.type) ? Object.assign({}, a, { odds: 1, from: 0, sure: 0 }) : a)), can = new Set(areas.flatMap((a) => [...(R.AREAS[a.type].needs || []), ...(R.AREAS[a.type].may || [])]));
    if (!areas.some((a) => a.must) && areas.length) areas[0] = Object.assign({}, areas[0], { must: true });
    return Object.assign({}, type, { areas }, type.must ? { must: type.must.filter((o) => can.has(o)) } : {});
  };
  // Its ways on into the halls beside it (q.thru, js/inside.js N.ask): each cut where a room the public walks meets
  // that wall and the least stands in the way, which goes. Given back: { to, wall, x, w }.
  const through = (out, q) => {
    const { W, D } = out.room, side = (t) => t.wall === 'left' || t.wall === 'right', at = (t, x, a, b) => { const lim = side(t) ? W : D, v = t.wall === 'back' || t.wall === 'right' ? [lim - b, lim - a] : [a, b]; return side(t) ? [v[0], x[0], v[1], x[1]] : [x[0], v[0], x[1], v[1]]; };
    const meets = (a, b, by = 0.03) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > by && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > by, // (a framed print stands 28 mm off its wall: things are met by less than walls)
      openTo = (staff) => out.areas.filter((a) => { const A = R.AREAS[a.kind] || {}; return !A.walled && (staff || A.who !== 'staff') && a.kind !== 'entry' && !a.inset; }), made = [], gone = new Set();
    for (const t of q.thru) { // (staff: a room between two halls of the staff's own)
      const open = openTo(t.staff || t.to === 'outside'); // (a door of the building itself: into a staff room too, the engines' bays)
      let best = null;
      for (const w of t.at != null ? [t.w] : [2.4, 1.6, 1.1]) for (let x = t.at != null ? t.at : t.lo + w / 2 + 0.3; x <= (t.at != null ? t.at : t.hi - w / 2 - 0.3) + 1e-6; x += 0.2) {
        const clear = at(t, [x - w / 2 - 0.08, x + w / 2 + 0.08], 0, 1.1); if (!open.some((a) => a.rect[0] < clear[0] + 0.12 && a.rect[1] < clear[1] + 0.12 && a.rect[2] > clear[2] - 0.12 && a.rect[3] > clear[3] - 0.12) || out.walls.some((k) => meets([k.x0, k.y0, k.x1, k.y1], clear))) continue;
        const hit = out.pieces.filter((p) => p.rect && !/^(light|airplane bay|roof truss|timber truss)$/.test(p.role) && !(p.z0 > (t.top || 2.2)) && !(p.z1 < 0.05) && meets(p.rect, clear, 0.004)), v = hit.reduce((n, p) => n + ((R.OBJECTS[p.role] || {}).main ? 12 : p.hung ? 0.03 : 1), 0) + Math.abs(x - (t.lo + t.hi) / 2) * 0.12 + (2.4 - w) * 3; if (!best || v < best.v) best = { v, x, w, hit };
      }
      if (!best && t.to === 'outside') (out.shut = out.shut || []).push(t.wall);
      if (best) { made.push({ to: t.to, wall: t.wall, x: +best.x.toFixed(2), w: best.w, ...(t.top ? { top: Math.min(t.top, out.room.H - 0.1) } : {}) }); for (const p of best.hit) gone.add(p.key); }
    }
    if (!made.length) return { out, made };
    const shut = out.shut, p = MB.interiors.withEdits(MB.roomFlat.plan(JSON.parse(MB.roomFlat.json(out))), [...gone].map((key) => ({ key, del: true }))); for (const m of made) if (m.top) p.doors = p.doors.filter((d) => d.kind !== 'back' || d.wall !== m.wall || Math.abs(d.x - m.x) > (d.w + m.w) / 2); /* (the room's own back door gives way to a bay's door in its place) */ for (const m of made) p.doors.push({ wall: m.wall, x: m.x, w: m.w, leaves: 1, open: 'none', kind: 'opening', glass: false, ...(m.top ? { top: m.top } : {}) }); /* (top: an engine's door, as high as it is outside) */ p.shut = shut; return { out: p, made };
  };
  // (furnished: its ways on cut, and the whole of it for the 3D view)
  // (laid out as if it had no windows: those no inside wall ends in and nothing tall stands before are there after all)
  const glazed = (out, q) => { const { W, D } = out.room, side = { front: (r) => [r[1], r[0], r[2]], back: (r) => [D - r[3], r[0], r[2]], left: (r) => [r[0], r[1], r[3]], right: (r) => [W - r[2], r[1], r[3]] }; for (const w of q.seen || []) { const on = (r, by) => { const [gap, lo, hi] = side[w.wall](r); return gap < by && hi > w.a - 0.06 && lo < w.b + 0.06; }; if (out.walls.some((k) => on([k.x0, k.y0, k.x1, k.y1], 0.1)) || (out.pieces || []).some((p) => p.rect && p.role !== 'light' && !p.flat && (p.z1 || 0) > (w.sill || 0) + 0.15 && on(p.rect, 0.35))) continue; (out.windows = out.windows || []).push(Object.assign({}, w)); } };
  // (its floor run out to the building's bent wall: what the window along there was asked for gives way to it, and seats
  // stand under that wall's own windows, facing in)
  const bowed = (out, q) => {
    if (!q.bows || !q.bows.length) return; out.windows = (out.windows || []).filter((w) => !q.bows.some((b) => { const k = b.wall === 'front' || b.wall === 'back' ? 0 : 1; return w.wall === b.wall && w.a < b.pts[b.pts.length - 1][k] && w.b > b.pts[0][k]; })); out.bows = q.bows; const r = [0, 0, out.room.W, out.room.D];
    for (const b of q.bows) for (const p of b.pts) { r[0] = Math.min(r[0], p[0]); r[1] = Math.min(r[1], p[1]); r[2] = Math.max(r[2], p[0]); r[3] = Math.max(r[3], p[1]); } (out.rooms || []).forEach((m) => { if (q.bows.some((b) => ({ front: m.rect[1] < 0.05, back: m.rect[3] > out.room.D - 0.05, left: m.rect[0] < 0.05, right: m.rect[2] > out.room.W - 0.05 }[b.wall]))) m.lit = [Math.min(r[0], m.rect[0]) - 0.08, r[1] < 0 && m.rect[1] < 0.05 ? r[1] - 0.08 : m.rect[1] - 0.08, Math.max(r[2], m.rect[2]) + 0.08, r[3] > out.room.D && m.rect[3] > out.room.D - 0.05 ? r[3] + 0.08 : m.rect[3] + 0.08]; });
    const like = (role) => out.pieces.find((p) => p.role === role), seat = like('school bench') || like('hall bench'), fam = seat ? seat.spec : /^school/.test((defs()[q.place] || {}).moods || '') ? F.roll('schoolfix', (q.seed || 1) + 77, 'school', { kind: ['bench'], look: [q.mood || 'maple'] }) : null; if (!fam) return;
    for (const b of q.bows) b.pts.slice(1).forEach((B, i) => { const A = b.pts[i], len = Math.hypot(B[0] - A[0], B[1] - A[1]), lie = b.wall === 'front' || b.wall === 'back', base = { front: 0, back: out.room.D, left: 0, right: out.room.W }[b.wall], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], deep = Math.abs(m[lie ? 1 : 0] - base); if (len < 1.9 || deep < 0.75) return; const w = Math.min(2.4, len - 0.7), sp = Object.assign({}, fam, { w: +w.toFixed(3) }), f = MB.interiors.Layout({ W: 10, D: 10, H: 3 }).fp(sp); if (!good(sp)) return; let n = [-(B[1] - A[1]) / len, (B[0] - A[0]) / len]; const inn = lie ? (base ? n[1] > 0 : n[1] < 0) : base ? n[0] > 0 : n[0] < 0; if (inn) n = [-n[0], -n[1]]; const a = Math.atan2(n[0], -n[1]), by = f.mx[1] + 0.06, mx = (f.mn[0] + f.mx[0]) / 2; const L = MB.interiors.Layout(out.room); L.pieces = out.pieces; const p = L.put(sp, +(m[0] + n[0] * by - Math.cos(a) * mx).toFixed(3), +(m[1] + n[1] * by - Math.sin(a) * mx).toFixed(3), +a.toFixed(4), 0, { role: 'school bench', group: 'bow ' + i }); if (p) p.zone = 0; });
  };
  // (a front desk is a police station's as well: in a hospital its seed says to wear a cross for the shield, js/furnish-police.js)
  const crossed = (out, q) => { if (!(((MB.venueDefs || {})[q.place] || {}).within || []).includes('civic-hospital')) return; for (const p of out.pieces) if (p.role === 'station front desk' && p.spec && p.spec.colors) p.spec = Object.assign({}, p.spec, { colors: Object.assign({}, p.spec.colors, { seed: 3000 + (p.spec.colors.seed >>> 0) % 1000 }) }); };
  const finish = (out, q, said = []) => { crossed(out, q); glazed(out, q); bowed(out, q); out.room.slim = true; const json = whole(out); if (!json || !(q.thru || []).length) return { out, json, more: {} }; const r = through(out, q); if (r.out.shut) said.push('The building has a door on its ' + r.out.shut.join(' and ') + ' side, where a closed-off room or an inside wall stands: from inside it is walled up. Move the door in the Wall view, or turn the place round'); delete r.out.shut; return { out: r.out, json: r.made.length ? MB.roomFlat.json(r.out) : json, more: { thru: r.made } }; };
  // the building's own look, for the places that come in it
  const moodOf = (def, q) => (q.mood && R.moodsFor(def, 'us')[q.mood] ? q.mood : undefined);
  const one = (q) => {
    const type = defs()[q.place], def = type && (q.only || q.sure) ? cut(type, q.only, q.sure || []) : type || like((q.areas || []).map((a) => a.type)), space = { W: q.W, D: q.D, region: 'us', door: q.door, windows: q.windows || [], backAt: q.backAt != null ? q.backAt : null }, H = q.H || 3.2, say = { like: def.id };
    if (q.areas) {
      const p = C.drawn(def, space, q.areas, { seed: q.seed || 1 }); if (p.fail) return { fail: p.fail, like: def.id };
      const known = q.areas.every((a) => (R.AREAS[a.type].needs || []).every(built)), notes = p.notes.slice(); let out = null;
      if (known) { try { out = V.furnish(p, def, { seed: q.seed || 1, H, look: q.look, mood: moodOf(def, q), of: q.of }); } catch (e) { out = null; } }
      const e = out ? finish(out, q, notes) : null; return thin(e ? e.out : p, Object.assign(say, { notes, bare: !out, unbuilt: !known, json: e ? e.json : null }, e ? e.more : {}));
    }
    if (ready(def)) {
      // (fewer goes at it than a place on the map gets, and the best of them kept: what is wrong with it is said, not refused)
      const was = V.TRIES; let out = null; V.TRIES = 5; /* (the building's big doors into it, so a hangar's bays lie before them) */ V.OUTS = (q.thru || []).filter((t) => t.to === 'outside' && t.w > 3.4).map((t) => ({ wall: t.wall, x: t.at, w: t.w })); try { out = V.build(def, space, { seed: q.seed || 1, look: q.look, mood: moodOf(def, q), H, near: [], of: q.of }); } finally { V.TRIES = was; V.OUTS = null; }
      if (out) { const said = [], e = finish(out, q, said); return thin(e.out, Object.assign(say, { notes: [...new Set(out.wrong.map((w) => w.what)), ...said], sig: out.sig, json: e.json }, e.more)); }
    }
    for (let s = 0; s < 8; s++) { const p = C.carve(def, space, { seed: (q.seed || 1) + s * 101 }); if (p && p.areas) return thin(p, Object.assign(say, { notes: [], bare: true, unbuilt: !ready(def) })); }
    return { fail: `${/^[aeiou]/i.test(def.label || def.id) ? 'an' : 'a'} ${(def.label || def.id).toLowerCase()} won't go in this space`, like: def.id };
  };

  // ---- single pieces ------------------------------------------------------------------------
  // a plan with the pieces moved, turned, changed, taken out and brought in by hand over it (js/interiors.js I.editRoom)
  P.edit = ({ json, edits }) => { const p = MB.interiors.withEdits(MB.roomFlat.plan(JSON.parse(json)), edits); return thin(p, { json: MB.roomFlat.json(p) }); };
  const F = MB.furnish, good = (s) => !F.problems(s).length;
  const about = (spec) => {
    const f = MB.interiors.Layout({ W: 10, D: 10, H: 3 }).fp(spec), def = F.families[spec.family], slots = [], dims = [];
    for (const k in def.slots) { const opts = def.slots[k].filter((o) => o === spec[k] || good(F.refit(Object.assign({}, spec, { [k]: o }), k))); if (opts.length > 1) slots.push({ k, v: spec[k], opts }); }
    for (const d in def.dims) { const r = typeof def.dims[d] === 'function' ? def.dims[d](spec) : def.dims[d]; if (r[1] - r[0] > 1e-3) dims.push({ k: d, v: spec[d], lo: r[0], hi: r[1] }); }
    return { spec, name: def.name || spec.family, box: [f.mn[0], f.mn[1], f.mx[0], f.mx[1]], low: f.mn[2] || 0, high: f.mx[2], slots, dims };
  };
  // one of an object of the lineup: as `like`, where the place has one already, else a roll of its own
  P.piece = ({ obj, like: spec, seed }) => {
    if (!spec) {
      const O = R.OBJECTS[obj], f = O && O.from && (O.from.us || Object.values(O.from)[0]); if (!f) return { fail: 'that one is still being made' };
      const def = F.families[f.family], styles = [...(f.styles || []), null]; let any = null;
      for (let i = 0; i < 80 && !spec; i++) { let s; try { s = F.roll(f.family, (seed || 1) + i * 7919, styles[Math.min(styles.length - 1, Math.floor(i / 12))] || undefined); } catch (e) { continue; } if (!s) continue; any = any || s; for (const k in f.fix || {}) if (!f.fix[k].includes(s[k])) for (const o of f.fix[k]) { const n = F.refit(Object.assign({}, s, { [k]: o }), k); if (def.fix) def.fix(n); if (good(n)) { s = n; break; } } if (good(s) && Object.keys(f.fix || {}).every((k) => f.fix[k].includes(s[k]))) spec = s; }
      spec = spec || any; if (!spec) return { fail: 'that one could not be made' };
    }
    return Object.assign(about(spec), { anchor: (R.OBJECTS[obj] || {}).anchor || 'middle' });
  };
  P.about = ({ spec }) => about(spec);
  // the same kind of piece again, its sizes kept
  P.look = ({ spec }) => { const def = F.families[spec.family]; for (let k = 1; k < 12; k++) { let n; try { n = F.roll(spec.family, ((spec.seed | 0) * 31 + 7919 * k) % 1000000007, spec.style || undefined); } catch (e) { continue; } for (const d in def.dims) if (spec[d] != null) n[d] = spec[d]; for (const s of ['kind', 'height', 'form']) if (spec[s] != null && def.slots[s] && n[s] !== spec[s]) { n = F.refit(Object.assign({}, n, { [s]: spec[s] }), s); if (def.fix) def.fix(n); } if (good(n) && JSON.stringify(n) !== JSON.stringify(spec)) return { spec: n }; } return { fail: 'it comes one way only' }; };
  P.change = ({ spec, k, v }) => { const def = F.families[spec.family], n = def.slots[k] ? F.refit(Object.assign({}, spec, { [k]: v }), k) : Object.assign({}, spec, { [k]: +(+v).toFixed(3) }); if (def.slots[k]) { if (def.fix) def.fix(n); if (def.palette) n.colors = def.palette(n, F.rng((n.seed | 0) + 1)); } return good(n) ? { spec: n } : { fail: 'it isn’t made that way' }; };
  P.hall = (q) => {
    let out = null; try { out = V.hall({ W: q.W, D: q.D, doors: q.doors, windows: q.windows, seed: q.seed || 1, H: q.H || 3.2, look: q.look, mood: q.mood, of: q.of, keep: q.keep }); } catch (e) { out = null; } if (!out) return { fail: 'a hall won’t go in this space' };
    MB.interiors.pieceKeys(out.pieces); let json = null; try { json = MB.roomFlat.json(out); } catch (e) { json = null; }
    return thin(out, { notes: [], json });
  };
  // What is built in, in one line of the design's: a rail over its rect (kit 'rail': two bars on balusters), a stair up its
  // rect toward the back in n risers of one height, a landing half way, a rail down its open side (kit 'steps': open 1 the
  // right, -1 the left), or along it, open to walk under from its landing up, a rail down both sides (kit 'flight', of `mat`, a runner on it: carpet [its edge, itself]; up 1
  // to the right, -1 to the left)
  const DOTS = Object.fromEntries('A:14,17,17,31,17,17,17 B:30,17,17,30,17,17,30 C:14,17,16,16,16,17,14 D:30,17,17,17,17,17,30 E:31,16,16,30,16,16,31 F:31,16,16,30,16,16,16 G:14,17,16,23,17,17,14 H:17,17,17,31,17,17,17 I:14,4,4,4,4,4,14 J:7,2,2,2,2,18,12 K:17,18,20,24,20,18,17 L:16,16,16,16,16,16,31 M:17,27,21,21,17,17,17 N:17,25,21,19,17,17,17 O:14,17,17,17,17,17,14 P:30,17,17,30,16,16,16 R:30,17,17,30,20,18,17 S:15,16,16,14,1,1,30 T:31,4,4,4,4,4,4 U:17,17,17,17,17,17,14 V:17,17,17,17,17,10,4 W:17,17,17,21,21,27,17 Y:17,17,10,4,4,4,4 Z:31,1,2,4,8,16,31'.split(' ').map((q) => { const [c, l] = q.split(':'); return [c, l.split(',').map(Number)]; }));
  const IRON = 0x2c2a28, KITS = {
    rail: ({ rect: [x0, y0, x1, y1], z0, z1, color }) => {
      const flat = x1 - x0 > y1 - y0, [a, b] = flat ? [x0, x1] : [y0, y1], m = flat ? (y0 + y1) / 2 : (x0 + x1) / 2, R = (p, q, h) => (flat ? [p, m - h, q, m + h] : [m - h, p, m + h, q]), n = Math.max(1, Math.round((b - a) / 0.16));
      return [{ rect: [x0, y0, x1, y1], z0, z1: z1 + 0.03, ghost: true }, { rect: [x0, y0, x1, y1], z0: z1 - 0.08, z1, color, soft: true }, { rect: R(a, b, 0.018), z0: z0 + 0.08, z1: z0 + 0.12, color: IRON, soft: true }, ...Array.from({ length: n + 1 }, (_, i) => a + ((b - a - 0.02) * i) / n + 0.01).map((u) => ({ rect: R(u - 0.01, u + 0.01, 0.01), z0, z1: z1 - 0.075, color: IRON, soft: true }))];
    },
    steps: ({ rect: [x0, y0, x1, y1], z0, z1, color, n, open, rail }) => {
      const T = 0.28, half = (n - 1) / 2, flat = y1 - y0 - 2 * half * T, h = (z1 - z0) / n, out = [], e = open > 0 ? x1 - 0.05 : x0 + 0.05;
      // (the handrail runs with the flight, level along the landing)
      const a = y0 + half * T, b = a + flat, mid = z0 + (half + 1) * h, hand = (y) => 0.93 + (y < a ? mid - ((a - y) / T) * h : y > b ? mid + ((y - b) / T) * h : mid);
      for (const [u, v] of [[y0, a], [a, b], [b, y1]]) out.push({ rect: [e - 0.03, u, e + 0.03, v], z0: hand(u), z1: hand(u) + 0.06, rise: hand(v) - hand(u), color: rail, soft: true });
      const step = (u, v, k) => { const z = z0 + k * h; out.push({ rect: [x0, u, x1, v], z0, z1: z, color }, { rect: [e - 0.04, u, e + 0.04, v], z0: z, z1: z + 0.95, ghost: true }); for (let q = u + T / 4; q < v; q += T / 2) out.push({ rect: [e - 0.01, q - 0.01, e + 0.01, q + 0.01], z0: z, z1: hand(q) + 0.02, color: IRON, soft: true }); };
      for (let i = 0; i < half; i++) step(y0 + i * T, y0 + (i + 1) * T, i + 1); step(y0 + half * T, y0 + half * T + flat, half + 1); for (let i = 0; i < half; i++) step(y1 - (half - i) * T, y1 - (half - i - 1) * T, half + 2 + i); return out;
    },
    // (a sign of bulbs on a wall: its board over the rect, the words along it as read by one who looks 's' | 'n' | 'e' | 'w')
    bulbs: ({ rect: [x0, y0, x1, y1], z0, z1, color, text, look }) => {
      const flat = look === 'n' || look === 's', L = flat ? x1 - x0 : y1 - y0, n = [...text].length * 6 - 1, p = Math.min((L - 0.24) / n, (z1 - z0 - 0.2) / 7), a = (L - n * p) / 2, zt = (z0 + z1) / 2 + p * 3.5, r = p * 0.36, out = [{ rect: [x0, y0, x1, y1], z0, z1, color, soft: true }];
      const at = (u0, u1, d) => { const [u, v] = look === 'n' ? [x0 + u0, x0 + u1] : look === 's' ? [x1 - u1, x1 - u0] : look === 'w' ? [y0 + u0, y0 + u1] : [y1 - u1, y1 - u0]; return flat ? (look === 'n' ? [u, y0 - d, v, y0] : [u, y1, v, y1 + d]) : look === 'w' ? [x1, u, x1 + d, v] : [x0 - d, u, x0, v]; };
      for (const z of [z0, z1 - 0.03]) out.push({ rect: at(0, L, 0.03), z0: z, z1: z + 0.03, color: 0xc99a3c, soft: true }); for (const u of [0, L - 0.03]) out.push({ rect: at(u, u + 0.03, 0.03), z0, z1, color: 0xc99a3c, soft: true });
      [...text].forEach((c, i) => (DOTS[c] || []).forEach((bits, row) => { for (let k = 0; k < 5; k++) if (bits & (16 >> k)) { const u = a + (i * 6 + k + 0.5) * p, z = zt - (row + 0.5) * p; out.push({ rect: at(u - r, u + r, 0.02), z0: z - r, z1: z + r, mat: 'bulb', soft: true }); } })); return out;
    },
    flight: ({ rect: [x0, y0, x1, y1], z0, z1, color, mat, carpet, bars = IRON, n, up, rail }) => {
      const T = 0.28, half = (n - 1) / 2, L = x1 - x0, h = (z1 - z0) / n, a = half * T, b = L - half * T, mid = z0 + (half + 1) * h, out = [], X = (u, v) => (up > 0 ? [x0 + u, x0 + v] : [x1 - v, x1 - u]);
      const hand = (s) => 0.93 + (s < a ? mid - ((a - s) / T) * h : s > b ? mid + ((s - b) / T) * h : mid), lean = (u, v, zu, zv) => (up > 0 ? { z: zu, riseX: zv - zu } : { z: zv, riseX: zu - zv }), sides = [y0 + 0.05, y1 - 0.05];
      for (const e of sides) for (const [u, v] of [[0, a], [a, b], [b, L]]) { const q = X(u, v), l = lean(u, v, hand(u), hand(v)); out.push({ rect: [q[0], e - 0.03, q[1], e + 0.03], z0: l.z, z1: l.z + 0.06, riseX: l.riseX, color: rail, soft: true }); }
      const step = (u, v, k, low) => { const z = z0 + k * h, q = X(u, v); out.push({ rect: [q[0], y0, q[1], y1], z0: low, z1: z, color, mat }); if (carpet) for (const [mt, w, d] of [[carpet[0], 0.42, 0.006], [carpet[1], 0.36, 0.01]]) { const m = (y0 + y1) / 2, o = up > 0 ? [-d, 0] : [0, d]; out.push({ rect: [q[0] + o[0], m - w, q[1] + o[1], m + w], z0: z - h, z1: z + d, color, mat: mt, soft: true }); } for (const e of sides) { out.push({ rect: [q[0], e - 0.04, q[1], e + 0.04], z0: z, z1: z + 0.95, ghost: true }); for (let s = u + T / 4; s < v; s += T / 2) { const c = X(s, s)[0]; out.push({ rect: [c - 0.01, e - 0.01, c + 0.01, e + 0.01], z0: z, z1: hand(s) + 0.02, color: bars, soft: true }); } } };
      for (let i = 0; i < half; i++) step(i * T, (i + 1) * T, i + 1, z0); step(a, b, half + 1, mid - 0.26); for (let i = 0; i < half; i++) step(b + i * T, b + (i + 1) * T, half + 2 + i, mid + i * h - 0.02);
      { const q = X(b, L), l = lean(b, L, mid - 0.26, z1 - h - 0.02); out.push({ rect: [q[0], y0, q[1], y1], z0: l.z, z1: l.z + 0.26, riseX: l.riseX, color, mat, soft: true }); } return out; // (its underside, one slope)
    },
  };
  // A room of walls, doors and lamps alone (js/inside.js N.askBare)
  P.bare = (q) => {
    const { W, D, H } = q, r2 = (v) => Math.round(v * 100) / 100, I = MB.interiors, paint = (f) => (typeof f.wall === 'number' ? '#' + f.wall.toString(16).padStart(6, '0') : f.wall || '#e6e0d4');
    const fin = (r) => Object.assign({ wall: 0xe6e0d4, ceiling: 0xf2efe8, floorMat: 'floor.sealed-concrete.0' }, q.finish, r.finish), walls = q.walls.map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1 }));
    const plan = { type: 'bare', venue: 'bare', seed: q.seed || 1, room: { W, D, H, region: 'us', recipe: 'shop', place: 'bare-room', seed: q.seed || 1, look: 'urban', slim: true }, doors: [], windows: q.windows, walls, ways: [], keep: [], targets: [], pieces: [], staff: false, wall: paint(fin(q.rooms[0])), accent: null, sets: [], lacks: [], problems: [], seats: 0, wrong: [], blocks: q.blocks.flatMap((b) => (b.kit ? KITS[b.kit](b) : [b])),
      rooms: q.rooms.map((r) => ({ kind: 'bare', rect: r.rect, floorMat: fin(r).floorMat })), areas: q.rooms.map((r, i) => ({ id: 'a' + i, kind: 'bare', rect: r.rect, room: i, finish: fin(r) })) };
    for (const d of q.doors) {
      if (d.wall !== 'inner') { plan.doors.push({ wall: d.wall, x: d.x, w: d.w, leaves: 1, open: 'none', kind: 'opening', glass: false, ...(d.top ? { top: Math.min(d.top, H) } : {}) }); continue; }
      const [x, y] = d.at, wi = walls.findIndex((w) => x > w.x0 - 0.1 && x < w.x1 + 0.1 && y > w.y0 - 0.1 && y < w.y1 + 0.1); if (wi < 0) { plan.wrong.push('a door in no wall'); continue; } const w = walls[wi], up = w.x1 - w.x0 < w.y1 - w.y0;
      plan.doors.push({ wall: 'inner', wi, kind: d.hang ? 'staff' : 'opening', x: up ? y : x, w: d.w, swing: d.swing || 1, ...(d.hang && d.hang.fine ? { look: 'gilt' } : {}), at: up ? [r2((w.x0 + w.x1) / 2), y] : [x, r2((w.y0 + w.y1) / 2)], ...(d.top ? { top: d.top } : {}) });
    }
    // (lamps in rows, one for every `every` meters each way; a tall room's hung down on rods)
    q.rooms.forEach((r, i) => {
      const L = Object.assign({ kind: 'batten', form: 'tubes', every: 5 }, q.lamp, r.lamp); if (!L.kind) return; const [x0, y0, x1, y1] = r.rect, w = x1 - x0, d = y1 - y0, nx = Math.max(1, Math.round(w / L.every)), ny = Math.max(1, Math.round(d / L.every));
      let spec = null; for (let k = 0; k < 12 && !spec; k++) { const s = F.roll('light', (q.seed || 1) * 31 + k, { kind: [L.kind], form: [L.form], finish: [L.finish || 'white'], temp: [L.temp || 'soft'], glow: [L.glow || 'white'], ...(L.kind === 'chandelier' ? { w: [0.95, 1], h: [0.9, 1] } : L.w ? { w: L.w } : {}) }); if (s && good(s)) spec = s; } if (!spec) { plan.wrong.push('no lamp: ' + L.kind); return; }
      const f = I.Layout({ W: 10, D: 10, H: 3 }).fp(spec), h = f.mx[2] - (f.mn[2] || 0), top = L.z || H, a = L.turn || (L.w && spec.w > w - 0.4 && d > w) ? Math.PI / 2 : 0; // (one of a set length, `w`, lies along a narrow room)
      for (let u = 0; u < nx; u++) for (let v = 0; v < ny; v++) { const x = r2(x0 + (w * (u + 0.5)) / nx), y = r2(y0 + (d * (v + 0.5)) / ny), z = r2(top - f.mx[2]), e = Math.max(f.mx[0], f.mx[1]); if ((q.stood || []).some((s) => x > s[0] - e && x < s[2] + e && y > s[1] - e && y < s[3] + e)) continue; plan.pieces.push({ zone: i, family: 'light', spec, x, y, z, a, rect: [x - e, y - e, x + e, y + e].map(r2), z0: r2(top - h), z1: top, role: 'light', on: null, seats: [], surfaces: [], hung: true }); if (L.z) plan.blocks.push({ rect: [x - 0.012, y - 0.012, x + 0.012, y + 0.012], z0: top - 0.02, z1: H, color: 0x8a7a50, soft: true }); }
    });
    if (q.fit) (q.fit.set === 'jazz' ? MB.jazzFit : MB.louisFit).place(q.fit, plan); // (furnished by hand)
    I.pieceKeys(plan.pieces); let json = null; try { json = MB.roomFlat.json(plan); } catch (e) { json = null; } return thin(plan, { notes: plan.wrong.slice(), json });
  };
  P.run = (q) => (q === 'meta' ? P.meta() : q.op ? P[q.op](q) : q.hall ? P.hall(q) : P.plan(q));
})(typeof self !== 'undefined' ? self : globalThis);
