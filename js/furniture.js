// What dresses a lot and a street: driveways, front walks and utility poles. Nothing here is
// stored in the world file; it is all worked out from lots, buildings and roads, the same way
// every time, so the 2D map, the 3D view and the export agree.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, R = MB.roads, B = MB.buildings;
  const F = (MB.furniture = {});

  // version: anything that can change what is dressed. base: the same, leaving out edits to
  // buildings themselves, which a building's own resolved shape already tells apart.
  let version = 0, base = 0;
  D.on('load', () => (version++, base++));
  D.on('op', (op) => {
    if (/^roads\.|^lots$|^styleLibrary\./.test(op.path)) (version++, base++);
    else if (op.path === 'buildings') version++;
  });
  F.version = () => version;

  // ---- driveways and front walks ---------------------------------------------------------

  const cache = new Map(); // building id -> {version, resolved, value}
  // For a building: null, or {world(u, v), drive, walk, apron, seg, s} where drive and walk are
  // {u0, u1, v0, v1} in the lot's own frame (u along the street side, v into the lot, metres),
  // apron is how far the paving runs on from the lot line to the kerb, and s is where along the
  // frontage road the driveway meets it.
  F.dress = function (b) {
    if (b.designId) return null; // a custom design is laid out by hand: no driveway or front walk is added
    const c = cache.get(b.id);
    if (c && c.version === base && c.resolved === b.resolved && c.yard === b.yard) return c.value;
    const value = dress(b);
    cache.set(b.id, { version: base, resolved: b.resolved, yard: b.yard, value });
    if (cache.size > 20000) cache.clear();
    return value;
  };
  function dress(b) {
    const fp = b.resolved && b.resolved.footprint, lot = D.get('lots', b.lot);
    if (!fp || fp.length < 3 || !lot || !lot.front || lot.front.length < 2) return null;
    const type = B.type(b.buildingType) || {};
    const a = lot.front[0], e = lot.front[1], len = Math.hypot(e[0] - a[0], e[1] - a[1]);
    if (len < 2) return null;
    const u = [(e[0] - a[0]) / len, (e[1] - a[1]) / len];
    let v = [-u[1], u[0]];
    const cen = MB.poly.centroid(lot.polygon);
    if ((cen[0] - a[0]) * v[0] + (cen[1] - a[1]) * v[1] < 0) v = [-v[0], -v[1]];
    const local = (p) => [(p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1], (p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]];
    const world = (pu, pv) => [a[0] + u[0] * pu + v[0] * pv, a[1] + u[1] * pu + v[1] * pv];
    const ext = (ring) => {
      const o = { u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity };
      for (const p of ring) {
        const q = local(p);
        o.u0 = Math.min(o.u0, q[0]);
        o.u1 = Math.max(o.u1, q[0]);
        o.v0 = Math.min(o.v0, q[1]);
        o.v1 = Math.max(o.v1, q[1]);
      }
      return o;
    };
    const be = ext(fp), le = ext(lot.polygon);
    const inLot = (r) => [[r.u0 + 0.15, r.v0 + 0.4], [r.u1 - 0.15, r.v0 + 0.4], [r.u1 - 0.15, r.v1 - 0.1], [r.u0 + 0.15, r.v1 - 0.1]].every((q) => {
      const p = world(q[0], q[1]);
      return G.pointInPoly(lot.polygon, p[0], p[1]);
    });
    const out = { world, drive: null, walk: null, apron: 0, seg: null, s: 0, side: 1 };
    const seg = lot.frontageSegment ? R.seg(lot.frontageSegment) : null;
    let geo = null;
    if (seg) {
      geo = R.geo(seg);
      const mid = world(len / 2, 0), n = G.nearestOnPoly(geo.poly, mid[0], mid[1]);
      out.apron = U.clamp(n.d - R.dims(seg).roadway / 2, 0, 6);
      out.seg = seg;
    }
    // A driveway runs down whichever side of the house has the room for one.
    // the yard's own choices (yard.js): a side for the driveway, its width, or none at all
    const yard = b.yard || {}, forced = yard.drive === 'left' || yard.drive === 'right';
    const lowIsLeft = u[0] * v[1] - u[1] * v[0] > 0; // seen from the street, is the start of the frontage on the left?
    const want = yard.drive === 'none' ? 0 : type.driveway || (forced || yard.driveWidth ? 3.5 : 0);
    if (want > 0 && be.v0 > -0.5) {
      const gapL = be.u0 - le.u0, gapR = le.u1 - be.u1, left = forced ? (yard.drive === 'left') === lowIsLeft : gapL >= gapR;
      const w = Math.min(yard.driveWidth || want - 0.5, (left ? gapL : gapR) - 0.6);
      if (w >= 2.3) {
        const u1 = left ? be.u0 - 0.35 : be.u1 + 0.35 + w;
        const r = { u0: u1 - w, u1, v0: 0, v1: be.v0 + Math.min(want >= 4.5 ? 16 : 9, (be.v1 - be.v0) * 0.6) };
        if (inLot(r)) out.drive = r;
      }
    }
    // A front walk from the street to the door: the door the 3D view draws, whichever of the
    // building's doors most nearly faces the street.
    const doors = MB.view3d && MB.view3d.doors ? MB.view3d.doors(b) : [];
    let door = null, facing = 0.3;
    for (const dr of doors) {
      const dot = -(dr.nx * v[0] + dr.ny * v[1]);
      if (dot > facing) {
        facing = dot;
        door = dr;
      }
    }
    if (door && yard.walk !== 'none') {
      const q = local([door.x, door.y]);
      if (q[1] >= 0.8 && q[1] < 45) {
        const r = { u0: q[0] - 0.6, u1: q[0] + 0.6, v0: 0, v1: q[1] };
        // keep it off the driveway: where they would overlap, the driveway already reaches the street
        const clash = out.drive && r.u1 > out.drive.u0 && r.u0 < out.drive.u1;
        if (!clash && inLot(r)) out.walk = r;
      }
    }
    if (!out.drive && !out.walk) return null;
    if (out.drive && geo) {
      const p = world((out.drive.u0 + out.drive.u1) / 2, 0), n = G.nearestOnPoly(geo.poly, p[0], p[1]);
      out.s = geo.cum[n.i] + (geo.cum[n.i + 1] - geo.cum[n.i]) * n.f;
      // which side of the road the lot is on: 1 = left of the way the road was drawn
      const q0 = geo.poly[n.i], q1 = geo.poly[Math.min(geo.poly.length - 1, n.i + 1)];
      out.side = (q1[0] - q0[0]) * (p[1] - n.y) - (q1[1] - q0[1]) * (p[0] - n.x) >= 0 ? 1 : -1;
    }
    return out;
  }
  // The same, as plain outlines on the map: [{kind: 'drive' | 'walk', polygon}], paving
  // carried on across the sidewalk to the kerb.
  F.shapes = function (b) {
    const d = F.dress(b);
    if (!d) return [];
    const out = [];
    for (const kind of ['drive', 'walk']) {
      const r = d[kind];
      if (!r) continue;
      const v0 = kind === 'drive' ? -d.apron : 0;
      out.push({ kind, polygon: [d.world(r.u0, v0), d.world(r.u1, v0), d.world(r.u1, r.v1), d.world(r.u0, r.v1)] });
    }
    return out;
  };
  // Where driveways meet a road: [{s, side}], distance along it and which side. Street trees
  // keep clear of these.
  let cuts = null, cutsVersion = -1;
  F.cutsOn = function (segId) {
    if (cutsVersion !== version) {
      cuts = new Map();
      cutsVersion = version;
      for (const b of D.list('buildings')) {
        const d = F.dress(b);
        if (!d || !d.drive || !d.seg) continue;
        if (!cuts.has(d.seg.id)) cuts.set(d.seg.id, []);
        cuts.get(d.seg.id).push({ s: d.s, side: d.side });
      }
    }
    return cuts.get(segId) || [];
  };

  V.addLayer({
    id: 'driveways', name: 'Driveways', order: 55,
    draw(ctx) {
      const z = V.cam.zoom;
      if (z < 1.2) return;
      const b = V.bounds(), pad = 60;
      V.worldSpace(ctx);
      for (const bl of D.list('buildings')) {
        const fp = bl.resolved && bl.resolved.footprint;
        if (!fp || fp[0][0] < b[0] - pad || fp[0][0] > b[2] + pad || fp[0][1] < b[1] - pad || fp[0][1] > b[3] + pad) continue;
        for (const sh of F.shapes(bl)) {
          ctx.beginPath();
          V.tracePoly(ctx, sh.polygon);
          ctx.closePath();
          ctx.fillStyle = sh.kind === 'drive' ? '#63666c' : '#b3b0a8';
          ctx.fill();
        }
        // porches, carports and garages from the yard options
        const ex = bl.yard && MB.yard ? MB.yard.extras(bl) : null;
        for (const o of ex ? ex.outlines : []) {
          ctx.beginPath();
          V.tracePoly(ctx, o.polygon);
          ctx.closePath();
          ctx.fillStyle = o.kind === 'porch' ? '#d2ccbd' : o.kind === 'garage' ? bl.resolved.roofColor || '#777' : 'rgba(215,215,210,0.75)';
          ctx.fill();
          ctx.strokeStyle = '#3a3936';
          ctx.lineWidth = 0.9 / z;
          ctx.stroke();
        }
      }
      V.screenSpace(ctx);
    },
  });

  // ---- utility poles ---------------------------------------------------------------------

  // Poles along a road: [{x, y, nx, ny, s, lamp, wires}] where (nx, ny) points from the pole
  // across the road. Ordinary streets get wooden poles down one side carrying wires and a
  // street light on every other one; wide roads get light poles down both sides.
  F.polesOn = function (seg) {
    const t = R.type(seg);
    if (t.service || t.ring || t.surface === 'dirt') return [];
    const g = R.geo(seg), d = R.dims(seg, t);
    const t0 = V.roadTrim(seg, seg.from, g.len) + 5, t1 = V.roadTrim(seg, seg.to, g.len) + 5;
    const usable = g.len - t0 - t1;
    if (usable < 4) return [];
    const wide = d.lanes >= 4 || (t.median || 0) > 0 || !!t.divided;
    const spacing = wide ? 48 : 42;
    const n = Math.max(1, Math.round(usable / spacing)), off = d.roadway / 2 + (d.verge > 0 || seg.walk === 'wide' ? 0.55 : d.sidewalk > 0 ? Math.max(0.3, d.sidewalk - 0.4) : 1.3);
    const cuts = F.cutsOn(seg.id);
    const out = [];
    for (let i = 0; i < n; i++) {
      const s0 = t0 + (usable * (i + 0.5)) / n, p0 = G.polyAt(g.poly, g.cum, s0);
      // a pole never stands in a driveway: it steps along the street to the nearest clear spot
      const side0 = -p0.ty * 0.34 + p0.tx * 0.94 >= 0 ? 1 : -1;
      const blocked = (q) => cuts.some((c) => (wide || c.side === side0) && Math.abs(c.s - q) < 2.6);
      let s = s0;
      for (let k = 1; k <= 8 && blocked(s); k++) s = U.clamp(s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5, t0, g.len - t1);
      if (blocked(s)) continue;
      const p = G.polyAt(g.poly, g.cum, s);
      // one side of the street for the whole neighbourhood, whichever way a segment was drawn
      const pick = -p.ty * 0.34 + p.tx * 0.94 >= 0 ? 1 : -1;
      for (const side of wide ? [1, -1] : [pick]) {
        if (wide && side < 0 && n > 1 && i % 2 === 0) continue; // staggered down a wide road
        if (wide && side > 0 && n > 1 && i % 2 === 1) continue;
        const nx = -p.ty * side, ny = p.tx * side;
        out.push({ x: p.x + nx * off, y: p.y + ny * off, nx: -nx, ny: -ny, s, lamp: wide || i % 2 === 0, wires: !wide, wide });
      }
    }
    return out;
  };
})();
