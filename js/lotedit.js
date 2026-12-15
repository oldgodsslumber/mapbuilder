// Shaping lots and buildings by hand.
//   * any lot can be reshaped after it is made: drag a corner, drag the faint handle in the middle
//     of a side to add a corner, double-click a corner to remove it. A zoned lot that is reshaped
//     leaves its zone's automatic layout and the zone's other lots are laid out around it.
//   * a building can carry an outline drawn by hand (building.footprint, world metres) in place of
//     the generated one: traced over a reference card corner by corner, or taken straight from the
//     real building's outline in OpenStreetMap, along with whatever the map knows about it
//     (floors, roof shape, colours, materials, name).
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads, V = MB.view, P = MB.poly, T = MB.tools, Z = MB.zones, B = MB.buildings, K = MB.kinds;
  const h = U.h;
  const BUILD = 'buildings', LOTS = 'lots';
  const LE = (MB.lotedit = {});

  // ---- outlines ----------------------------------------------------------------------------

  const ringBox = (ring, pad) => G.bbox(ring, pad || 0);
  // Corners in anticlockwise order, no repeated points, no closing duplicate.
  LE.clean = function (ring) {
    const out = [];
    for (const p of ring) {
      const q = out[out.length - 1];
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) out.push([p[0], p[1]]);
    }
    if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 0.05) out.pop();
    if (P.area(out) < 0) out.reverse();
    return out;
  };
  // Drop corners that barely leave the line between their neighbours (Douglas-Peucker on a ring).
  LE.simplify = function (ring, tol) {
    if (ring.length <= 4) return ring;
    // start from the two corners furthest apart, so the result does not depend on where the ring starts
    let ia = 0, ib = 0, far = -1;
    for (let i = 0; i < ring.length; i++) {
      const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]);
      if (d > far) {
        far = d;
        ib = i;
      }
    }
    far = -1;
    for (let i = 0; i < ring.length; i++) {
      const d = Math.hypot(ring[i][0] - ring[ib][0], ring[i][1] - ring[ib][1]);
      if (d > far) {
        far = d;
        ia = i;
      }
    }
    const dp = (pts) => {
      if (pts.length < 3) return pts;
      const a = pts[0], b = pts[pts.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let worst = 0, at = -1;
      for (let i = 1; i < pts.length - 1; i++) {
        const d = Math.abs((b[0] - a[0]) * (pts[i][1] - a[1]) - (b[1] - a[1]) * (pts[i][0] - a[0])) / l;
        if (d > worst) {
          worst = d;
          at = i;
        }
      }
      if (worst <= tol) return [a, b];
      return [...dp(pts.slice(0, at + 1)).slice(0, -1), ...dp(pts.slice(at))];
    };
    const n = ring.length, lo = Math.min(ia, ib), hi = Math.max(ia, ib);
    const one = ring.slice(lo, hi + 1), two = [...ring.slice(hi), ...ring.slice(0, lo + 1)];
    const out = [...dp(one).slice(0, -1), ...dp(two).slice(0, -1)];
    return out.length >= 3 ? out : ring;
  };
  // Square a hand-drawn or surveyed outline: when every wall is within `tolDeg` of the main
  // direction or of its right angle, the walls are made exactly parallel and square. An outline
  // with a wall at some other angle is returned unchanged (null).
  LE.squareUp = function (ring, tolDeg) {
    const n = ring.length;
    if (n < 4) return null;
    const tol = ((tolDeg || 14) * Math.PI) / 180;
    // main direction: the length-weighted average of the wall angles, folded into a quarter turn
    let sx = 0, sy = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 4;
      sx += Math.cos(t) * l;
      sy += Math.sin(t) * l;
    }
    const main = Math.atan2(sy, sx) / 4, cs = Math.cos(main), sn = Math.sin(main);
    const loc = ring.map((p) => [p[0] * cs + p[1] * sn, -p[0] * sn + p[1] * cs]);
    // each wall is either along (0) or across (1)
    const kinds = [];
    for (let i = 0; i < n; i++) {
      const a = loc[i], b = loc[(i + 1) % n];
      let t = Math.atan2(b[1] - a[1], b[0] - a[0]);
      t = ((t % Math.PI) + Math.PI) % Math.PI; // 0..pi
      if (t < tol || t > Math.PI - tol) kinds.push(0);
      else if (Math.abs(t - Math.PI / 2) < tol) kinds.push(1);
      else return null;
    }
    // join neighbouring walls of the same kind into one run
    const runs = [];
    let start = 0;
    while (start < n && kinds[start] === kinds[(start - 1 + n) % n]) start++;
    if (start === n) return null;
    for (let s = 0; s < n; s++) {
      const i = (start + s) % n;
      const last = runs[runs.length - 1];
      if (last && last.kind === kinds[i]) last.idx.push(i);
      else runs.push({ kind: kinds[i], idx: [i] });
    }
    if (runs.length < 4 || runs.length % 2) return null;
    // an "along" run sits at one height, an "across" run at one position: the length-weighted mean
    for (const r of runs) {
      let acc = 0, w = 0;
      for (const i of r.idx) {
        const a = loc[i], b = loc[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.001;
        acc += ((a[1 - r.kind] + b[1 - r.kind]) / 2) * l;
        w += l;
      }
      r.at = acc / w;
    }
    const out = [];
    for (let k = 0; k < runs.length; k++) {
      const a = runs[(k - 1 + runs.length) % runs.length], b = runs[k];
      const x = a.kind === 1 ? a.at : b.at, y = a.kind === 0 ? a.at : b.at;
      out.push([U.r2(x * cs - y * sn), U.r2(x * sn + y * cs)]);
    }
    // squaring must not have turned the outline inside out or shrunk it away
    const a0 = Math.abs(P.area(ring)), a1 = Math.abs(P.area(out));
    if (a1 < a0 * 0.7 || a1 > a0 * 1.3) return null;
    return LE.clean(out);
  };

  // The side of an outline that faces the street: the one nearest the old front if there was
  // one, otherwise the one nearest a road (or the longest, far from any road).
  function frontOf(ring, oldFront) {
    let front = null, best = Infinity, seg = null;
    const om = oldFront && oldFront.length === 2 ? [(oldFront[0][0] + oldFront[1][0]) / 2, (oldFront[0][1] + oldFront[1][1]) / 2] : null;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      let d;
      if (om) d = Math.hypot(mx - om[0], my - om[1]);
      else {
        const hit = R.hitSegment(mx, my, 60, true);
        d = hit ? hit.d : 1e9 - G.dist(a[0], a[1], b[0], b[1]);
      }
      if (d < best) {
        best = d;
        front = [a, b];
      }
    }
    if (front) {
      const hit = R.hitSegment((front[0][0] + front[1][0]) / 2, (front[0][1] + front[1][1]) / 2, 60, true);
      seg = hit ? hit.seg.id : null;
    }
    return { front, seg };
  }
  LE.frontOf = frontOf;

  // Handles for a closed outline: one per corner, and a faint one in the middle of each side
  // long enough to grab, which becomes a new corner when dragged.
  function ringHandles(ring, write, what) {
    const n = ring.length, out = [];
    if (n > 60) return out;
    ring.forEach((p, i) => out.push({
      x: p[0], y: p[1],
      set(x, y) {
        const r = U.clone(ring);
        r[i] = [U.r2(x), U.r2(y)];
        write(r);
      },
      dbl() {
        if (n > 3) D.transact('Remove corner', () => write(ring.filter((_, j) => j !== i)));
        else MB.ui.toast('A ' + what + ' needs at least three corners.');
      },
    }));
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % n];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) * V.cam.zoom < 30) return;
      out.push({
        x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, virtual: true,
        set(x, y) {
          const r = U.clone(ring);
          r.splice(i + 1, 0, [U.r2(x), U.r2(y)]);
          write(r);
        },
      });
    });
    return out;
  }

  // ---- lots: reshape, move ---------------------------------------------------------------------

  function writeLot(l, ring) {
    const f = frontOf(ring, l.front);
    const patch = { polygon: ring, front: f.front, frontageSegment: f.seg };
    if (l.zone) {
      // out of the zone's automatic layout from here on; the zone lays its other lots out around it
      patch.zone = null;
      patch.shaped = true;
    }
    if (l.orphaned) patch.orphaned = undefined;
    D.update(LOTS, l.id, patch);
  }
  const lotKind = K.byPath[LOTS], buildKind = K.byPath[BUILD];
  lotKind.handles = (l) => ringHandles(l.polygon, (r) => writeLot(l, r), 'lot');
  lotKind.mover = function (items) {
    const orig = items.filter((it) => !it.obj.zone).map((it) => {
      const b = B.onLot(it.id);
      return { id: it.id, polygon: U.clone(it.obj.polygon), front: U.clone(it.obj.front), b: b && (b.footprint || b.pin) ? { id: b.id, footprint: b.footprint ? U.clone(b.footprint) : null, pin: b.pin ? U.clone(b.pin) : null } : null };
    });
    if (!orig.length) {
      MB.ui.toast('A zoned lot stays on its street. Drag its corners to reshape it.');
      return null;
    }
    const sh = (ring, dx, dy) => ring.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]);
    return {
      apply(dx, dy) {
        for (const o of orig) {
          D.update(LOTS, o.id, { polygon: sh(o.polygon, dx, dy), front: o.front ? sh(o.front, dx, dy) : o.front });
          if (o.b && D.get(BUILD, o.b.id)) D.update(BUILD, o.b.id, Object.assign({}, o.b.footprint ? { footprint: sh(o.b.footprint, dx, dy) } : null, o.b.pin ? { pin: Object.assign({}, o.b.pin, { x: U.r2(o.b.pin.x + dx), y: U.r2(o.b.pin.y + dy) }) } : null));
        }
      },
    };
  };
  const lotInspect = lotKind.inspect;
  lotKind.inspect = function (list) {
    const out = lotInspect.call(this, list);
    if (list.length !== 1) return out;
    const ui = MB.ui, l = list[0];
    const sides = l.polygon.length;
    out.push(ui.actions([h('button', {
      class: 'btn', title: 'Which side of the lot faces the street. A generated building turns its front to it.',
      onclick: () => D.transact('Change lot front', () => {
        let at = 0;
        if (l.front) {
          const m = [(l.front[0][0] + l.front[1][0]) / 2, (l.front[0][1] + l.front[1][1]) / 2];
          let best = Infinity;
          for (let i = 0; i < sides; i++) {
            const a = l.polygon[i], b = l.polygon[(i + 1) % sides], d = Math.hypot((a[0] + b[0]) / 2 - m[0], (a[1] + b[1]) / 2 - m[1]);
            if (d < best) {
              best = d;
              at = i;
            }
          }
        }
        const i = (at + 1) % sides, a = l.polygon[i], b = l.polygon[(i + 1) % sides];
        const hit = R.hitSegment((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 60, true);
        const patch = { front: [a, b], frontageSegment: hit ? hit.seg.id : null };
        if (l.zone) Object.assign(patch, { zone: null, shaped: true });
        D.update(LOTS, l.id, patch);
      }),
    }, 'Front: next side')]));
    out.push(ui.note(l.zone
      ? 'Drag a corner to reshape this lot; drag the faint square on a side to add a corner; double-click a corner to remove it. A reshaped lot leaves its zone\'s automatic layout, and the lots beside it are laid out around it.'
      : 'Drag a corner to reshape; drag the faint square on a side to add a corner; double-click a corner to remove it. Drag the lot itself to move it.' + (l.shaped ? ' Delete this lot to let its zone lay the ground out again.' : '')));
    return out;
  };
  // the street-facing side of the selected lot, so "front" is something you can see
  const lotHighlight = lotKind.highlight;
  lotKind.highlight = function (ctx, l, color) {
    lotHighlight.call(this, ctx, l, color);
    if (color === T.COLOR.sel && l.front && l.front.length === 2) T.strokePoly(ctx, l.front, V.COLORS.accent, 0, 4, false);
  };

  // A hand-shaped lot takes or frees ground: the zones around it lay their lots out again.
  Z.dirtyBoxFns.push((op) => {
    if (op.path !== LOTS) return null;
    if (op.t === 'upd') {
      const cur = D.get(LOTS, op.id);
      if (!cur || cur.zone || !(op.before && ('polygon' in op.before || 'zone' in op.before))) return null;
      const pts = [...cur.polygon, ...(Array.isArray(op.before.polygon) ? op.before.polygon : [])];
      return ringBox(pts, 2);
    }
    const l = op.obj;
    return l && !l.zone && l.polygon && l.polygon.length > 2 ? ringBox(l.polygon, 2) : null;
  });

  // ---- buildings: an outline of their own --------------------------------------------------------

  const writeOutline = (b, ring) => D.update(BUILD, b.id, { footprint: ring });
  buildKind.handles = (b) => (b.footprint && b.footprint.length >= 3 ? ringHandles(b.footprint, (r) => writeOutline(b, r), 'building') : []);
  const placedMover = buildKind.mover; // the rest move about their lot (an offset from where the lot puts them)
  buildKind.mover = function (items) {
    // a hand outline moves by its corners; a design pinned in place (one brought in from the map) by its pin
    const own = (it) => (it.obj.footprint && it.obj.footprint.length >= 3) || (it.obj.pin && it.obj.designId);
    const orig = items.filter(own).map((it) => ({ id: it.id, footprint: it.obj.footprint ? U.clone(it.obj.footprint) : null, pin: it.obj.pin ? U.clone(it.obj.pin) : null }));
    const rest = items.filter((it) => !own(it));
    const other = rest.length && placedMover ? placedMover.call(this, rest) : null;
    if (!orig.length) return other;
    return {
      apply: (dx, dy, ev) => {
        orig.forEach((o) => D.update(BUILD, o.id, o.footprint ? { footprint: o.footprint.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]) } : { pin: Object.assign({}, o.pin, { x: U.r2(o.pin.x + dx), y: U.r2(o.pin.y + dy) }) }));
        if (other) other.apply(dx, dy, ev);
      },
    };
  };
  // Turn a generated building into one with a hand outline (the shape it has now), and back.
  LE.freeze = function (list) {
    D.transact('Edit outline by hand', () => {
      for (const b of list) {
        if (b.footprint || !b.resolved || b.resolved.footprint.length < 3) continue;
        D.update(BUILD, b.id, { footprint: LE.clean(b.resolved.footprint), designId: null, manual: true });
      }
    });
  };
  LE.release = function (list) {
    D.transact('Generated shape', () => list.forEach((b) => b.footprint && D.update(BUILD, b.id, { footprint: undefined, source: undefined })));
  };
  // Grow a building's lot until the whole outline is inside it.
  LE.fitLot = function (b) {
    const lot = D.get(LOTS, b.lot);
    if (!lot || !b.footprint) return;
    const grown = P.offset([{ polygon: b.footprint }], 1.5);
    const merged = P.union([{ polygon: lot.polygon }, ...grown.map((s) => ({ polygon: s.polygon }))], 1).sort((x, y) => P.shapeArea(y) - P.shapeArea(x))[0];
    if (!merged) return;
    D.transact('Fit lot to building', () => writeLot(lot, LE.clean(P.round(LE.simplify(merged.polygon, 0.15)))));
  };
  const buildInspect = buildKind.inspect;
  buildKind.inspect = function (list) {
    const out = buildInspect.call(this, list);
    const ui = MB.ui;
    const hand = list.filter((b) => b.footprint && b.footprint.length >= 3);
    const extra = [];
    if (hand.length === list.length) {
      const one = list.length === 1 ? list[0] : null;
      if (one && one.source) {
        const s = one.source;
        extra.push(ui.readout('Traced from', (s.name ? s.name + ' · ' : '') + 'OpenStreetMap'));
        if (s.known && s.known.length) extra.push(ui.note('Taken from the real building: ' + s.known.join(', ') + '. Everything else was filled in from the building type and regional pack, and can be changed below.'));
        else extra.push(ui.note('The map only records this building\'s outline, so its floors, roof and colours were filled in from the building type and regional pack. Set them below to match the real one.'));
      }
      const btns = [];
      if (one) btns.push(h('button', { class: 'btn', title: 'Make every wall parallel or square to the main direction (only when the outline is already close to that)', onclick: () => {
        const sq = LE.squareUp(one.footprint, 20);
        if (!sq) return ui.toast('This outline has walls at other angles, so it was left as it is.');
        D.transact('Square corners', () => writeOutline(one, sq));
      } }, 'Square corners'));
      if (one && one.flag === 'outline-outside-lot') btns.push(h('button', { class: 'btn', title: 'Grow the lot until the whole building is inside it', onclick: () => LE.fitLot(one) }, 'Fit lot to building'));
      btns.push(h('button', { class: 'btn', title: 'Throw the hand-drawn outline away and let the building type shape it to the lot again', onclick: () => LE.release(list) }, 'Generated shape'));
      extra.push(ui.actions(btns));
      extra.push(ui.note('Drawn by hand: drag a corner to reshape, drag the faint square on a wall to add a corner, double-click a corner to remove it, drag the building to move it.'));
    } else if (!hand.length && list.every((b) => !b.designId)) {
      extra.push(ui.actions([h('button', { class: 'btn', title: 'Keep the shape this building has now and edit it corner by corner', onclick: () => LE.freeze(list) }, 'Edit outline by hand')]));
    }
    // straight after the title and any warnings, where it is seen
    let at = 1;
    while (at < out.length && out[at] && out[at].classList && out[at].classList.contains('warn')) at++;
    out.splice(at, 0, ...extra);
    return out;
  };

  // Put an outline on the map as a building: on the lot it stands in, or on a lot of its own.
  // info: {type, overrides:{...}, name, source}
  LE.placeOutline = function (ring, info) {
    info = info || {};
    ring = LE.clean(P.round(ring));
    if (ring.length < 3 || Math.abs(P.area(ring)) < 4) {
      MB.ui.toast('That outline is too small to be a building.');
      return null;
    }
    const c = P.centroid(ring);
    let lot = lotKind.pick({ x: c[0], y: c[1] });
    const type = info.type || T.opts.buildType;
    const ov = info.overrides || {};
    let made = null;
    D.transact(info.source ? 'Trace real building' : 'Draw building', () => {
      if (!lot) {
        // open ground: a lot of its own, the outline plus a small yard
        const grown = P.offset([{ polygon: ring }], 3).sort((x, y) => P.shapeArea(y) - P.shapeArea(x))[0];
        const poly = LE.clean(P.round(LE.simplify(grown ? grown.polygon : ring, 0.2)));
        const f = frontOf(poly, null);
        lot = { id: D.uid('lot', LOTS), polygon: poly, frontageSegment: f.seg, zone: null, front: f.front };
        D.add(LOTS, lot);
      } else if (lot.keepEmpty) D.update(LOTS, lot.id, { keepEmpty: undefined });
      if (info.name && !lot.name) D.update(LOTS, lot.id, { name: info.name });
      const cur = B.onLot(lot.id);
      const locked = Object.keys(ov);
      if (cur) {
        D.update(BUILD, cur.id, {
          footprint: ring, buildingType: type, designId: null, manual: true, source: info.source || undefined,
          overrides: Object.assign({}, cur.overrides, ov), locked: [...new Set([...(cur.locked || []), ...locked])],
        });
        made = cur.id;
      } else {
        const b = B.create(D.get(LOTS, lot.id), type, true, null, { footprint: ring, overrides: Object.assign({}, ov), locked, source: info.source || undefined });
        made = b && b.id;
      }
    });
    const b = made && D.get(BUILD, made);
    if (b) MB.sel.only(MB.sel.key(BUILD, b.id));
    return b;
  };

  // ---- real building outlines for a reference card -------------------------------------------------

  const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  const EARTH = 156543.03392804097;
  const lon2x = (lon) => ((lon + 180) / 360) * 256;
  const lat2y = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 256;
  const KEEP = ['building', 'name', 'building:levels', 'height', 'roof:shape', 'roof:colour', 'roof:material', 'roof:levels', 'building:colour', 'building:material', 'amenity', 'shop', 'tourism', 'office', 'addr:housenumber', 'addr:street', 'start_date'];
  // Outlines are fetched a piece of the card at a time (the part being looked at), so a card
  // covering a whole town works as well as one around a single block.
  const TILE = 1200; // metres of real ground per piece
  const x2lon = (x) => (x / 256) * 360 - 180;
  const y2lat = (y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 256))) * 180) / Math.PI;
  const real = (LE.real = new Map()); // card id -> {state, list:[{id, t, p}], tiles: Map, ids: Set, error, world, sig}
  const realOf = (id) => real.get(id) || (real.set(id, { state: 'idle', list: [], tiles: new Map(), ids: new Set() }), real.get(id));
  function cardGeo(card) {
    const [w, s, e, n] = card.bbox;
    return { cx: (lon2x(w) + lon2x(e)) / 2, cy: (lat2y(n) + lat2y(s)) / 2, k: EARTH * Math.cos((((s + n) / 2) * Math.PI) / 180) };
  }
  async function fetchPiece(card, i, j) {
    const g = cardGeo(card);
    const lx0 = Math.max(-card.wMeters / 2, i * TILE), lx1 = Math.min(card.wMeters / 2, (i + 1) * TILE), ly0 = Math.max(-card.hMeters / 2, j * TILE), ly1 = Math.min(card.hMeters / 2, (j + 1) * TILE);
    const w = x2lon(g.cx + lx0 / g.k), e = x2lon(g.cx + lx1 / g.k), s = y2lat(g.cy - ly0 / g.k), n = y2lat(g.cy - ly1 / g.k);
    const box = '(' + [s, w, n, e].map((v) => v.toFixed(6)).join(',') + ')';
    const q = '[out:json][timeout:50];(way["building"]' + box + ';relation["building"]["type"="multipolygon"]' + box + ';);out geom;';
    // The public query servers are free and often busy: go round them, wait, go round again.
    let data = null, busy = false;
    for (let round = 0; round < 3 && !data; round++) {
      if (round) await new Promise((res) => setTimeout(res, 2500 * round));
      for (const url of OVERPASS) {
        try {
          const resp = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
          if (!resp.ok) {
            busy = true;
            continue;
          }
          const txt = await resp.text();
          if (txt[0] !== '{') continue; // an error page
          data = JSON.parse(txt);
          break;
        } catch (err) {
          /* next server */
        }
      }
    }
    if (!data) throw new Error('The OpenStreetMap building servers are ' + (busy ? 'busy' : 'not answering') + ' right now. Press "Real outlines · retry" in a minute; you can still trace outlines by hand.');
    const list = [];
    const add = (id, tags, geom) => {
      if (!geom || geom.length < 4) return;
      const p = [];
      for (const pt of geom) p.push(Math.round((lon2x(pt.lon) - g.cx) * g.k * 100) / 100, Math.round((g.cy - lat2y(pt.lat)) * g.k * 100) / 100);
      const t = {};
      for (const key of KEEP) if (tags && tags[key] != null) t[key] = String(tags[key]);
      list.push({ id, t, p });
    };
    for (const el of data.elements || []) {
      if (el.type === 'way') add('way/' + el.id, el.tags, el.geometry);
      else if (el.type === 'relation') {
        let n2 = 0;
        for (const m of el.members || []) if (m.type === 'way' && m.role !== 'inner' && m.geometry && m.geometry.length > 3 && m.geometry[0].lat === m.geometry[m.geometry.length - 1].lat && m.geometry[0].lon === m.geometry[m.geometry.length - 1].lon) add('relation/' + el.id + (n2++ ? '.' + n2 : ''), el.tags, m.geometry);
      }
    }
    return { list };
  }
  // The pieces of a card the view is over right now.
  function piecesInView(card) {
    const b = V.bounds();
    const pts = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map((p) => MB.ref.toLocal(card, p[0], p[1]));
    const x0 = Math.max(-card.wMeters / 2, Math.min(...pts.map((p) => p[0]))), x1 = Math.min(card.wMeters / 2, Math.max(...pts.map((p) => p[0])));
    const y0 = Math.max(-card.hMeters / 2, Math.min(...pts.map((p) => p[1]))), y1 = Math.min(card.hMeters / 2, Math.max(...pts.map((p) => p[1])));
    const out = [];
    if (x0 >= x1 || y0 >= y1) return out;
    for (let i = Math.floor(x0 / TILE); i <= Math.floor((x1 - 0.01) / TILE); i++) for (let j = Math.floor(y0 / TILE); j <= Math.floor((y1 - 0.01) / TILE); j++) out.push([i, j]);
    return out;
  }
  const MAX_PIECES = 9;
  let chain = Promise.resolve();
  function loadPiece(card, i, j) {
    const r = realOf(card.id), key = i + ',' + j;
    if (r.tiles.has(key)) return null;
    r.tiles.set(key, 'loading');
    r.state = 'loading';
    MB.bus.emit('tool');
    // one request at a time: the map server is a shared, free service
    chain = chain.then(async () => {
      try {
        const ck = card.id + ':b2:' + card.bbox.join() + ':' + key;
        let rec = await MB.store.cacheGet(ck).catch(() => null);
        if (!rec) {
          rec = await fetchPiece(card, i, j);
          await MB.store.cacheSet(ck, rec).catch(() => {});
        }
        for (const o of rec.list) {
          if (r.ids.has(o.id)) continue; // a building across two pieces
          r.ids.add(o.id);
          r.list.push(o);
        }
        r.world = null;
        r.tiles.set(key, 'ready');
      } catch (err) {
        console.warn('Real building outlines failed', err);
        r.tiles.set(key, 'error');
        r.error = String((err && err.message) || err);
        MB.ui.toast(r.error, 'warn');
      }
      const st = [...r.tiles.values()];
      r.state = st.includes('loading') ? 'loading' : st.includes('error') ? 'error' : 'ready';
      V.request();
      MB.bus.emit('tool');
    });
    return chain;
  }
  // Load what the view is over. Returns false when the view takes in too much to load at once.
  LE.loadView = function (card) {
    const need = piecesInView(card);
    if (need.length > MAX_PIECES) return false;
    for (const [i, j] of need) loadPiece(card, i, j);
    return chain;
  };
  LE.retryReal = function () {
    for (const r of real.values()) {
      for (const [k, v] of [...r.tiles]) if (v === 'error') r.tiles.delete(k);
      if (r.state === 'error') r.state = r.list.length ? 'ready' : 'idle';
    }
  };
  // Outlines in world metres, following the card wherever it has been moved, scaled or turned.
  function worldOutlines(card) {
    const r = realOf(card.id);
    if (!r.list.length) return [];
    const sig = [card.x, card.y, card.scale, card.rotation].join();
    if (!r.world || r.sig !== sig) {
      r.sig = sig;
      r.world = r.list.map((o) => {
        const ring = [];
        for (let i = 0; i + 1 < o.p.length; i += 2) ring.push(MB.ref.toWorld(card, o.p[i], o.p[i + 1]));
        const poly = LE.clean(ring);
        return { src: o, card, poly, box: ringBox(poly), area: Math.abs(P.area(poly)) };
      }).filter((o) => {
        if (o.poly.length < 3 || o.area / (card.scale * card.scale) <= 6) return false;
        const c0 = P.centroid(o.poly), l = MB.ref.toLocal(card, c0[0], c0[1]);
        return MB.ref.inside(card, l[0], l[1]);
      });
    }
    return r.world;
  }
  const cards = () => D.list(MB.ref.CARDS).filter((c) => !c.hidden && c.source === 'osm');
  LE.realAt = function (x, y) {
    let best = null;
    for (const c of cards()) for (const o of worldOutlines(c)) {
      if (x < o.box[0] || x > o.box[2] || y < o.box[1] || y > o.box[3]) continue;
      if (G.pointInPoly(o.poly, x, y) && (!best || o.area < best.area)) best = o;
    }
    return best;
  };

  // What the map knows about a real building, turned into this app's vocabulary.
  const ROOFS = { gabled: 'gable', hipped: 'hip', flat: 'flat', pyramidal: 'pyramid', gambrel: 'gambrel', mansard: 'mansard', skillion: 'shed', saltbox: 'saltbox', 'half-hipped': 'jerkinhead', 'hipped-and-gabled': 'irimoya', 'cross_gabled': 'cross-gable', lean_to: 'shed' };
  const WALLS = { brick: ['brick', 'brick-veneer', 'painted-brick'], wood: ['clapboard', 'wood-siding', 'board-and-batten'], timber_framing: ['wood-siding', 'clapboard'], stone: ['stone', 'fieldstone'], concrete: ['concrete'], glass: ['glass'], metal: ['metal-panel', 'corrugated-metal'], steel: ['metal-panel', 'corrugated-metal'], plaster: ['stucco'], stucco: ['stucco'], vinyl: ['vinyl-siding'], adobe: ['adobe'], cement_block: ['concrete'], sandstone: ['stone'], limestone: ['stone'], masonry: ['brick', 'stone'] };
  const ROOFMATS = { roof_tiles: ['clay-tile'], tile: ['clay-tile'], slate: ['slate'], metal: ['standing-seam-metal'], metal_sheet: ['standing-seam-metal'], copper: ['standing-seam-metal'], asphalt_shingle: ['asphalt-shingle'], asphalt: ['asphalt-shingle'], tar_paper: ['membrane'], concrete: ['membrane'], gravel: ['membrane'], wood: ['wood-shake'], thatch: ['wood-shake'] };
  const vocabHas = (list, id) => (MB.defaults.vocab[list] || []).some((v) => (Array.isArray(v) ? v[0] : v) === id);
  let probe = null;
  function cssHex(str) {
    if (!str) return null;
    probe = probe || document.createElement('canvas').getContext('2d');
    probe.fillStyle = '#010203';
    probe.fillStyle = String(str).trim();
    const v = probe.fillStyle;
    return /^#[0-9a-f]{6}$/i.test(v) && v !== '#010203' ? v : null;
  }
  LE.describe = function (t, areaM2) {
    const ov = {}, known = [];
    const levels = parseFloat(t['building:levels']), height = parseFloat(t.height);
    let floors = null;
    if (levels > 0) floors = Math.round(levels);
    else if (height > 0) floors = Math.round(height / 3.2);
    if (floors) {
      ov.floors = U.clamp(floors, 1, 80);
      known.push(ov.floors + (ov.floors === 1 ? ' floor' : ' floors'));
    }
    const roof = ROOFS[(t['roof:shape'] || '').toLowerCase()];
    if (roof && vocabHas('roofTypes', roof)) {
      ov.roof = roof;
      known.push(roof + ' roof');
    }
    const wc = cssHex(t['building:colour']);
    if (wc) {
      ov.wallColor = wc;
      known.push('wall colour');
    }
    const rc = cssHex(t['roof:colour']);
    if (rc) {
      ov.roofColor = rc;
      known.push('roof colour');
    }
    const wm = (WALLS[(t['building:material'] || '').toLowerCase()] || []).find((m) => vocabHas('wallMaterials', m));
    if (wm) {
      ov.wallMaterial = wm;
      known.push(wm.replace(/-/g, ' ') + ' walls');
    }
    const rm = (ROOFMATS[(t['roof:material'] || '').toLowerCase()] || []).find((m) => vocabHas('roofMaterials', m));
    if (rm && !(ov.roof && B.flatRoof(ov.roof) && rm !== 'membrane')) {
      ov.roofMaterial = rm;
      known.push(rm.replace(/-/g, ' ') + ' roof');
    }
    // the kind of building, when the map says more than "a building"
    const kind = (t.building || '').toLowerCase(), am = (t.amenity || '').toLowerCase();
    const f = ov.floors || 0;
    let type = null;
    if (am === 'place_of_worship' || ['church', 'chapel', 'cathedral', 'mosque', 'synagogue', 'temple', 'religious'].includes(kind)) type = 'civic-church';
    else if (am === 'fire_station' || kind === 'fire_station') type = 'civic-fire-station';
    else if (['school', 'kindergarten', 'college', 'university'].includes(am) || ['school', 'kindergarten', 'college', 'university'].includes(kind)) type = 'civic-school';
    else if (am === 'townhall' || ['civic', 'public', 'government', 'townhall'].includes(kind)) type = 'civic-town-hall';
    else if (am === 'fuel') type = 'gas-station';
    else if (['house', 'detached', 'semidetached_house', 'bungalow', 'cabin', 'farm', 'residential', 'hut'].includes(kind)) type = 'single-family';
    else if (kind === 'terrace') type = 'townhouse';
    else if (['apartments', 'dormitory', 'hotel'].includes(kind)) type = f > 5 ? 'mid-rise-apartment' : 'small-apartment';
    else if (['retail', 'commercial', 'supermarket', 'kiosk'].includes(kind) || t.shop) type = f >= 2 ? 'corner-shop' : 'strip-retail';
    else if (kind === 'office' || t.office) type = f > 8 ? 'office-tower' : 'office-low-rise';
    else if (['industrial', 'warehouse', 'garage', 'garages', 'shed', 'hangar', 'barn', 'boathouse', 'service'].includes(kind)) type = 'warehouse';
    if (type && !D.get(B.TYPES, type)) type = null;
    if (type) known.push('kind of building');
    const addr = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
    const name = t.name || null;
    if (name) known.push('name');
    return { type, overrides: ov, known, name, address: addr || null };
  };
  // Take a real outline as a building.
  LE.adopt = function (o) {
    const sc = o.card.scale || 1;
    let ring = o.poly;
    // A card shrunk to fit a compressed map shrinks its buildings with it. Streets can be
    // shortened; a house a quarter of its size is a doll's house. So the outline is brought back
    // to its real size about its own middle, unless asked to stay at the card's scale.
    const trueSize = T.opts.traceTrueSize !== false && Math.abs(sc - 1) > 0.02;
    if (trueSize) {
      const c = P.centroid(ring);
      ring = ring.map((p) => [c[0] + (p[0] - c[0]) / sc, c[1] + (p[1] - c[1]) / sc]);
    }
    ring = LE.simplify(ring, trueSize ? 0.25 : 0.25 * Math.max(0.5, sc));
    if (T.opts.traceSquare !== false) ring = LE.squareUp(ring, 12) || ring;
    const d = LE.describe(o.src.t, o.area);
    const b = LE.placeOutline(ring, {
      type: d.type || T.opts.buildType, overrides: d.overrides, name: d.name || d.address,
      source: { osm: o.src.id, name: d.name || d.address || null, known: d.known },
    });
    if (b) MB.ui.toast(d.known.length ? 'Real building traced: ' + d.known.join(', ') + ' taken from the map.' : 'Real outline traced. The map records nothing else about this building, so set its floors and roof in the panel.');
    return b;
  };

  // ---- Build tool: a third way to work, "Trace building" ------------------------------------------

  T.defOpts({ lotWithBuilding: true, traceSquare: true, traceReal: false, traceTrueSize: true });
  const tool = T.byId.building;
  const base = { onDown: tool.onDown, onMove: tool.onMove, onDbl: tool.onDbl, onKey: tool.onKey, subbar: tool.subbar, draw: tool.draw, deactivate: tool.deactivate };
  const baseHint = Object.getOwnPropertyDescriptor(tool, 'hint');
  const tracing = () => T.opts.buildMode === 'trace';
  const wantReal = () => tracing() && T.opts.traceReal;
  function ensureReal() {
    if (!wantReal()) return;
    tool.realTooWide = false;
    for (const c of cards()) if (LE.loadView(c) === false) tool.realTooWide = true;
  }
  Object.defineProperty(tool, 'hint', {
    configurable: true,
    get() {
      if (!tracing()) return baseHint.get.call(this);
      if (T.opts.traceReal) return 'Click a real building\'s outline to copy it · or click the corners of a building yourself · click the first corner, double-click or press Enter to close';
      return 'Click the corners of the building, following the reference card · click the first corner, double-click or press Enter to close · Backspace takes the last corner back';
    },
  });
  tool.realHover = null;
  tool.closeTrace = function () {
    const pts = this.pts;
    this.pts = [];
    if (pts.length < 3) return;
    let ring = LE.clean(pts);
    if (T.opts.traceSquare !== false) ring = LE.squareUp(ring, 14) || ring;
    LE.placeOutline(ring, {});
  };
  tool.onMove = function (ev) {
    base.onMove.call(this, ev);
    this.realHover = wantReal() && !this.pts.length ? LE.realAt(ev.x, ev.y) : null;
    if (tracing()) V.canvas.style.cursor = this.realHover ? 'pointer' : 'crosshair';
  };
  tool.onDown = function (ev) {
    if (!tracing()) return base.onDown.call(this, ev);
    if (!V.editable('buildings') || !V.editable('lots')) return MB.ui.toast('The Buildings or Lots layer is hidden or locked.');
    if (!this.pts.length && wantReal()) {
      const o = LE.realAt(ev.x, ev.y);
      if (o) {
        this.realHover = null;
        return LE.adopt(o);
      }
    }
    if (this.pts.length >= 3) {
      const [sx, sy] = V.w2s(this.pts[0][0], this.pts[0][1]);
      if (Math.hypot(sx - ev.sx, sy - ev.sy) < 10) return this.closeTrace();
    }
    this.pts.push([U.r2(ev.x), U.r2(ev.y)]);
  };
  tool.onDbl = function (ev) {
    if (!tracing()) return base.onDbl.call(this, ev);
    this.pts.pop(); // the second click of the double-click
    this.closeTrace();
  };
  tool.onKey = function (e) {
    if (T.opts.buildMode !== 'place' && this.pts.length && (e.key === 'Backspace' || e.key === 'Delete')) {
      this.pts.pop();
      return true;
    }
    if (tracing() && e.key === 'Enter' && this.pts.length >= 3) {
      this.closeTrace();
      return true;
    }
    return base.onKey.call(this, e);
  };
  tool.deactivate = function () {
    this.realHover = null;
    return base.deactivate.call(this);
  };
  tool.subbar = function () {
    const ui = MB.ui;
    const out = base.subbar.call(this);
    out.push(ui.group(ui.optChip('Trace building', 'buildMode', 'trace', 'Draw a building\'s outline by hand over a reference card, or copy a real building\'s outline')));
    if (tracing()) {
      const states = cards().map((c) => realOf(c.id).state);
      const label = !T.opts.traceReal ? 'Real outlines' : states.includes('loading') ? 'Real outlines · loading…' : states.includes('error') ? 'Real outlines · retry' : 'Real outlines';
      out.push(ui.group(
        ui.chip('Square corners', T.opts.traceSquare !== false, 'Straighten an outline whose walls are nearly parallel and square, so it can carry a proper pitched roof', () => ((T.opts.traceSquare = T.opts.traceSquare === false), T.saveOpts())),
        ui.chip(label, !!T.opts.traceReal, 'Show the real buildings\' outlines from OpenStreetMap on your reference cards. Click one to copy its shape and whatever the map knows about it.', () => {
          const errored = cards().some((c) => realOf(c.id).state === 'error');
          if (T.opts.traceReal && errored) LE.retryReal();
          else T.opts.traceReal = !T.opts.traceReal;
          T.saveOpts();
          if (T.opts.traceReal && !cards().length) ui.toast('Real outlines come through a reference card. Clip one over the area first (Reference tool).');
          ensureReal();
          V.request();
        }),
        T.opts.traceReal && cards().some((c) => Math.abs(c.scale - 1) > 0.02) ? ui.chip('True size', T.opts.traceTrueSize !== false, 'Your reference card is scaled to fit a compressed map. On: a copied building comes in at its real size, centred where the card shows it. Off: it is shrunk with the card.', () => ((T.opts.traceTrueSize = T.opts.traceTrueSize === false), T.saveOpts())) : null));
    }
    return out;
  };
  tool.draw = function (ctx) {
    if (wantReal()) {
      ensureReal();
      const b = V.bounds(), z = V.cam.zoom;
      if (z >= 0.35) {
        const used = new Set();
        for (const x of D.list(BUILD)) if (x.source && x.source.osm) used.add(x.source.osm);
        V.screenSpace(ctx);
        ctx.beginPath();
        let n = 0;
        for (const c of cards()) for (const o of worldOutlines(c)) {
          if (!G.boxOverlap(o.box, b) || used.has(o.src.id)) continue;
          if (++n > 4000) break;
          o.poly.forEach((p, i) => {
            const [sx, sy] = V.w2s(p[0], p[1]);
            if (i) ctx.lineTo(sx, sy);
            else ctx.moveTo(sx, sy);
          });
          ctx.closePath();
        }
        ctx.fillStyle = 'rgba(255,196,84,0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,196,84,0.95)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        const hv = this.realHover;
        if (hv && V.mouse.inside) {
          ctx.beginPath();
          hv.poly.forEach((p, i) => {
            const [sx, sy] = V.w2s(p[0], p[1]);
            if (i) ctx.lineTo(sx, sy);
            else ctx.moveTo(sx, sy);
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(255,196,84,0.4)';
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
          const d = LE.describe(hv.src.t, hv.area);
          const c0 = P.centroid(hv.poly), [lx, ly] = V.w2s(c0[0], c0[1]);
          V.label(ctx, (d.name || d.address || 'Building') + (d.known.filter((k) => k !== 'name').length ? ' · ' + d.known.filter((k) => k !== 'name').join(', ') : ' · outline only'), lx, ly - 14);
        }
      }
    }
    if (wantReal() && (this.realTooWide || V.cam.zoom < 0.35)) {
      V.screenSpace(ctx);
      V.label(ctx, 'Zoom in to see real building outlines', V.canvas.clientWidth / 2, 70);
    }
    base.draw.call(this, ctx);
    // corners of the outline being drawn, and the one that closes it
    if (T.opts.buildMode !== 'place' && this.pts.length) {
      V.screenSpace(ctx);
      this.pts.forEach((p, i) => {
        const [sx, sy] = V.w2s(p[0], p[1]);
        ctx.beginPath();
        ctx.arc(sx, sy, i === 0 && this.pts.length >= 3 ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? V.COLORS.accent : '#fff';
        ctx.fill();
      });
    }
  };
})();
