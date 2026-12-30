// The 2D map view: camera, render loop, grid, road drawing, and pointer plumbing for tools.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, R = MB.roads;
  const V = (MB.view = { cam: { x: 0, y: 0, zoom: 1 }, w: 0, h: 0, mouse: { x: 0, y: 0, sx: 0, sy: 0, inside: false } });
  const MIN_ZOOM = 0.01, MAX_ZOOM = 60;

  const COLORS = {
    land: '#252a27', gridMinor: 'rgba(255,255,255,0.035)', gridMajor: 'rgba(255,255,255,0.08)', axis: 'rgba(255,255,255,0.16)',
    casing: '#15171a', asphalt: '#565b63', highway: '#646a76', dirt: '#7d6a4e', coralSand: '#cfc8b2', sidewalk: '#8e918c',
    median: '#45543f', kerb: '#a9adb3', verge: '#4f6a45', barrier: '#8e918c', yellow: '#d8b548', white: '#dfe2e6', accent: '#4cc2ff', danger: '#ff5d5d',
  };
  V.COLORS = COLORS;

  // Editor-only layer state (not part of the world file). Modules add their own layers with
  // V.addLayer({id, name, order, draw(ctx), locked: false | null (not lockable)}); lower order
  // draws first (underneath).
  V.layers = [];
  V.addLayer = function (l) {
    V.layers.push(Object.assign({ visible: true, locked: false }, l));
    V.layers.sort((a, b) => a.order - b.order);
  };
  V.layer = (id) => V.layers.find((l) => l.id === id);
  V.editable = (id) => {
    const l = V.layer(id);
    return l.visible && !l.locked;
  };

  let canvas, ctx, dpr = 1, dirty = true;

  V.w2s = (x, y) => [V.w / 2 + (x - V.cam.x) * V.cam.zoom, V.h / 2 - (y - V.cam.y) * V.cam.zoom];
  V.s2w = (sx, sy) => [V.cam.x + (sx - V.w / 2) / V.cam.zoom, V.cam.y - (sy - V.h / 2) / V.cam.zoom];
  V.bounds = function () {
    const hw = V.w / 2 / V.cam.zoom, hh = V.h / 2 / V.cam.zoom;
    return [V.cam.x - hw, V.cam.y - hh, V.cam.x + hw, V.cam.y + hh];
  };
  V.request = () => {
    dirty = true;
  };
  // Draw in world meters (Y up) or in CSS pixels.
  V.worldSpace = function (c) {
    const z = V.cam.zoom * dpr;
    c.setTransform(z, 0, 0, -z, (V.w / 2) * dpr - V.cam.x * z, (V.h / 2) * dpr + V.cam.y * z);
  };
  V.screenSpace = (c) => c.setTransform(dpr, 0, 0, dpr, 0, 0);

  V.zoomAt = function (sx, sy, factor) {
    const [wx, wy] = V.s2w(sx, sy);
    V.cam.zoom = U.clamp(V.cam.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    V.cam.x = wx - (sx - V.w / 2) / V.cam.zoom;
    V.cam.y = wy + (sy - V.h / 2) / V.cam.zoom;
    viewChanged();
  };

  // looks at a box [x0, y0, x1, y1], clear of the bars
  V.fitBox = function (box) {
    const w = Math.max(box[2] - box[0], 50), h = Math.max(box[3] - box[1], 50);
    V.cam.x = (box[0] + box[2]) / 2;
    V.cam.y = (box[1] + box[3]) / 2;
    V.cam.zoom = U.clamp(Math.min((V.w - 120) / w, (V.h - 220) / h), MIN_ZOOM, 8);
    viewChanged();
  };
  V.fit = function () {
    let box = null;
    const grow = (x, y) => {
      if (!box) box = [x, y, x, y];
      else box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    };
    for (const n of D.list(R.NODES)) grow(n.x, n.y);
    for (const c of D.list('referenceCards')) {
      for (const p of MB.ref.corners(c)) grow(p[0], p[1]);
    }
    if (!box) {
      V.cam = { x: 0, y: 0, zoom: 1 };
    } else {
      V.fitBox(box);
    }
    viewChanged();
  };

  const persistView = U.debounce(() => {
    try {
      localStorage.setItem('mb.view', JSON.stringify(V.cam));
    } catch (e) {}
  }, 400);
  function viewChanged() {
    dirty = true;
    persistView();
    MB.bus.emit('view');
  }

  // ---- drawing -----------------------------------------------------------------------------

  function drawGrid() {
    const z = V.cam.zoom;
    const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
    let step = steps[steps.length - 1];
    for (const s of steps) {
      if (s * z >= 14) {
        step = s;
        break;
      }
    }
    const major = step * 5;
    const b = V.bounds();
    ctx.lineWidth = 1;
    for (const pass of [0, 1]) {
      ctx.beginPath();
      for (let x = Math.floor(b[0] / step) * step; x <= b[2]; x += step) {
        const isMajor = Math.abs(Math.round(x / major) * major - x) < step / 10;
        if (isMajor !== !!pass) continue;
        const sx = Math.round(V.w2s(x, 0)[0]) + 0.5;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, V.h);
      }
      for (let y = Math.floor(b[1] / step) * step; y <= b[3]; y += step) {
        const isMajor = Math.abs(Math.round(y / major) * major - y) < step / 10;
        if (isMajor !== !!pass) continue;
        const sy = Math.round(V.w2s(0, y)[1]) + 0.5;
        ctx.moveTo(0, sy);
        ctx.lineTo(V.w, sy);
      }
      ctx.strokeStyle = pass ? COLORS.gridMajor : COLORS.gridMinor;
      ctx.stroke();
    }
    const [ox, oy] = V.w2s(0, 0);
    ctx.beginPath();
    ctx.moveTo(Math.round(ox) + 0.5, 0);
    ctx.lineTo(Math.round(ox) + 0.5, V.h);
    ctx.moveTo(0, Math.round(oy) + 0.5);
    ctx.lineTo(V.w, Math.round(oy) + 0.5);
    ctx.strokeStyle = COLORS.axis;
    ctx.stroke();
    V.gridStep = step;
  }

  function tracePoly(c, poly) {
    c.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]);
  }
  V.tracePoly = tracePoly;

  const surfaceColor = (t) => (t.surface === 'dirt' ? COLORS.dirt : t.surface === 'coral-sand' ? COLORS.coralSand : t.divided || t.ramp ? COLORS.highway : COLORS.asphalt);

  // Draw a list of road items [{geo, type, dims, trim0, trim1, oneWay}] the way the map shows
  // them. Used for real roads and for the road tool's ghost preview.
  V.paintRoads = function (c, items, alpha) {
    const z = V.cam.zoom;
    const minW = 1.6 / z;
    V.worldSpace(c);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.globalAlpha = alpha == null ? 1 : alpha;
    const strokeAll = (list, widthOf, color) => {
      // One path per distinct width keeps thousands of segments cheap.
      const byW = new Map();
      for (const it of list) {
        const w = Math.round(widthOf(it) * 100) / 100;
        if (!byW.has(w)) byW.set(w, []);
        byW.get(w).push(it);
      }
      c.strokeStyle = color;
      for (const [w, group] of byW) {
        c.lineWidth = Math.max(w, minW);
        c.beginPath();
        for (const it of group) tracePoly(c, it.geo.poly);
        c.stroke();
      }
    };
    const detail = z >= 0.35;
    // a road widening over its last few metres into a wider one it carries on into (roads.js R.taper):
    // filled shapes painted over its strokes, each after the pass it belongs to
    for (const it of items) it.tp = it.seg && R.seg(it.seg.id) === it.seg ? R.taper(it.seg) : null;
    const tapered = items.filter((it) => it.tp);
    const band = (it, half, color) => {
      const g = it.geo, tp = it.tp;
      c.fillStyle = color;
      for (const e of tp.ends) {
        const s0 = e.end ? g.len - tp.L : 0, s1 = e.end ? g.len : tp.L, n = Math.max(2, Math.ceil((s1 - s0) / 0.5)), L = [], Rr = [];
        for (let i = 0; i <= n; i++) {
          const sv = s0 + ((s1 - s0) * i) / n, p = G.polyAt(g.poly, g.cum, sv), o = half(tp.at(sv));
          L.push([p.x - p.ty * o, p.y + p.tx * o]);
          Rr.push([p.x + p.ty * o, p.y - p.tx * o]);
        }
        c.beginPath();
        tracePoly(c, [...L, ...Rr.reverse()]);
        c.closePath();
        c.fill();
      }
    };
    const walkTaper = () => {
      for (const it of tapered) {
        if (!(it.dims.sidewalk > 0) && !it.tp.ends.some((e) => e.dt - e.dr > 0.05)) continue;
        band(it, (w) => it.dims.total / 2 + w.dt + 0.4 / z, COLORS.casing);
        band(it, (w) => it.dims.total / 2 + w.dt, COLORS.sidewalk);
      }
    };
    if (detail) {
      strokeAll(items.filter((it) => it.dims.sidewalk > 0), (it) => it.dims.total + 0.8 / z, COLORS.casing);
      // roads with a grass strip first, so a plain road's sidewalk carries on across their grass at a junction
      strokeAll(items.filter((it) => it.dims.sidewalk > 0 && it.dims.verge > 0), (it) => it.dims.total, COLORS.sidewalk);
      strokeAll(items.filter((it) => it.dims.verge > 0), (it) => it.dims.roadway + 2 * it.dims.verge, COLORS.verge);
      strokeAll(items.filter((it) => it.dims.sidewalk > 0 && !it.dims.verge), (it) => it.dims.total, COLORS.sidewalk);
      walkTaper();
    }
    strokeAll(items, (it) => it.dims.roadway + 2.4 / z, COLORS.casing);
    for (const it of tapered) band(it, (w) => it.dims.roadway / 2 + w.dr + 1.2 / z, COLORS.casing);
    for (const color of [COLORS.dirt, COLORS.asphalt, COLORS.highway]) {
      strokeAll(items.filter((it) => surfaceColor(it.type) === color), (it) => it.dims.roadway, color);
    }
    for (const it of tapered) band(it, (w) => it.dims.roadway / 2 + w.dr, surfaceColor(it.type));
    if (z >= 1.4) for (const it of items) paintMarkings(c, it);
    if (z >= 0.7) for (const it of items) if (it.type.oneWay) paintArrows(c, it);
    c.globalAlpha = 1;
    c.setLineDash([]);
  };

  function paintMarkings(c, it) {
    const t = it.type, d = it.dims, g = it.geo;
    const sh = d.shift || 0; // the travel lanes sit off-centre when only one side is parked on
    // each line stops where it would run onto another street (a road being drawn has no junctions yet)
    const real = it.seg && R.seg(it.seg.id) === it.seg;
    const ends = (off, div) => (real ? [R.lineTrim(it.seg, 0, off, div), g.len - R.lineTrim(it.seg, 1, off, div)] : [it.trim0 || 0, g.len - (it.trim1 || 0)]);
    // Where the road carries on into the next segment at an angle (a plain joint of two), a line
    // off the centre would overshoot the other segment's on the inside of the bend and stop short
    // on the outside: cut or stretch its end to the line halving the bend, so the two meet.
    const mitres = real ? [0, 1].map((end) => {
      const nodeId = end ? it.seg.to : it.seg.from, at = R.segsAt(nodeId);
      if (at.length !== 2 || it.seg.from === it.seg.to) return null;
      const o = at.find((x) => x.id !== it.seg.id);
      if (!o || o.from === o.to) return null;
      const og = R.geo(o), q = G.polyAt(og.poly, og.cum, o.from === nodeId ? 0 : og.len), p = G.polyAt(g.poly, g.cum, end ? g.len : 0);
      const ux = end ? p.tx : -p.tx, uy = end ? p.ty : -p.ty; // ours, into the node
      const wx = o.from === nodeId ? q.tx : -q.tx, wy = o.from === nodeId ? q.ty : -q.ty; // theirs, away from it
      let nx = ux + wx, ny = uy + wy;
      const nl = Math.hypot(nx, ny);
      if (nl < 0.3 || ux * wx + uy * wy > 0.99995) return null; // a hairpin, or dead straight
      nx /= nl; ny /= nl;
      return { x: p.x, y: p.y, ux, uy, nx, ny };
    }) : [null, null];
    const mitre = (pts, e) => {
      for (const end of [0, 1]) {
        const m = mitres[end];
        if (!m || (end ? e[1] < g.len - 0.01 : e[0] > 0.01) || pts.length < 2) continue;
        if (!end) pts.reverse();
        const f = (P) => (P[0] - m.x) * m.nx + (P[1] - m.y) * m.ny;
        let cut = 0;
        while (pts.length > 2 && f(pts[pts.length - 2]) >= 0 && cut < 40) pts.pop(), cut++;
        const A = pts[pts.length - 2], B = pts[pts.length - 1], fa = f(A), fb = f(B);
        if (fb > 0 && fa < 0) {
          const k = fa / (fa - fb);
          pts[pts.length - 1] = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
        } else if (fb < 0) {
          const dn = m.ux * m.nx + m.uy * m.ny, t = dn > 0.2 ? -fb / dn : 0;
          if (t > 0 && t < 6) pts.push([B[0] + m.ux * t, B[1] + m.uy * t]);
        }
        if (!end) pts.reverse();
      }
      return pts;
    };
    // kerb: a line kept a fixed distance from the kerb, which moves out where the road widens (R.taper)
    const line = (off, color, width, dash, raw, div, kerb) => {
      if (!raw) off += sh;
      const e = ends(off, div), base = G.subPoly(g.poly, g.cum, e[0], e[1]);
      if (!base) return;
      c.beginPath();
      if (kerb && it.tp) {
        const n = Math.max(2, Math.ceil((e[1] - e[0]) / 0.5)), pts = [];
        for (let i = 0; i <= n; i++) {
          const sv = e[0] + ((e[1] - e[0]) * i) / n, p = G.polyAt(g.poly, g.cum, sv), o = off + Math.sign(off) * it.tp.at(sv).dr;
          pts.push([p.x - p.ty * o, p.y + p.tx * o]);
        }
        tracePoly(c, mitre(pts, e));
      } else tracePoly(c, mitre((off ? G.offsetPoly(base, off) : base).map((P) => [P[0], P[1]]), e));
      c.strokeStyle = color;
      c.lineWidth = width;
      c.setLineDash(dash || []);
      c.lineCap = 'butt';
      c.stroke();
    };
    const lw = t.laneWidth, DASH = [3, 6];
    if (t.median > 0) {
      const me = ends(sh, true), mbase = G.subPoly(g.poly, g.cum, me[0], me[1]);
      const mline = (off, color, width) => {
        if (!mbase) return;
        c.beginPath();
        tracePoly(c, mitre((off + sh ? G.offsetPoly(mbase, off + sh) : mbase).map((P) => [P[0], P[1]]), me));
        c.strokeStyle = color;
        c.lineWidth = width;
        c.setLineDash([]);
        c.lineCap = 'butt';
        c.stroke();
      };
      mline(0, t.divided ? COLORS.barrier : COLORS.median, t.divided ? t.median * 0.35 : t.median);
      if (!t.divided) {
        // the kerb round a raised grass island
        mline(t.median / 2 - 0.08, COLORS.kerb, 0.16);
        mline(-t.median / 2 + 0.08, COLORS.kerb, 0.16);
      }
      mline(t.median / 2 + 0.15, COLORS.yellow, 0.15);
      mline(-t.median / 2 - 0.15, COLORS.yellow, 0.15);
    }
    if (t.oneWay) {
      for (let i = 1; i < d.lanes; i++) line((-d.lanes / 2 + i) * lw, COLORS.white, 0.15, DASH, false, true);
    } else {
      const perSide = Math.max(1, Math.floor(d.lanes / 2));
      if (!t.median && d.lanes >= 2) {
        const cl = t.centerColor === 'white' ? COLORS.white : COLORS.yellow;
        if (t.centerLine === 'double') {
          line(0.15, cl, 0.12, null, false, true);
          line(-0.15, cl, 0.12, null, false, true);
        } else if (t.centerLine === 'solid') line(0, cl, 0.15, null, false, true);
        else if (t.centerLine === 'dashed') line(0, cl, 0.15, DASH, false, true);
      }
      for (let i = 1; i < perSide; i++) {
        line(t.median / 2 + i * lw, COLORS.white, 0.15, DASH, false, true);
        line(-(t.median / 2 + i * lw), COLORS.white, 0.15, DASH, false, true);
      }
    }
    if (t.shoulder > 0) {
      line(d.travel / 2, COLORS.white, 0.12, null, false, false, true);
      line(-d.travel / 2, COLORS.white, 0.12, null, false, false, true);
    }
    if (d.parkSides && d.parkStyle === 'parallel') {
      // parallel parking: one line between the lane and the parked cars
      if (!t.shoulder) for (const sgn of d.parkSides === 2 ? [1, -1] : [-R.keep()]) line(sgn * (d.roadway / 2 - d.parkW), COLORS.white, 0.12, null, true, false, true);
    } else if (d.parkSides) {
      // slanted and perpendicular parking: a line between every two spaces
      const t0 = it.trim0 || 0, t1 = it.trim1 || 0;
      const at = (s, o) => { const p = G.polyAt(g.poly, g.cum, U.clamp(s, 0, g.len)); return [p.x - p.ty * o, p.y + p.tx * o]; };
      c.beginPath();
      const own = real && ((sgn) => { const e = ends(sgn * (d.roadway / 2 - d.parkW / 2), false); return [e[0] + (e[0] ? 2 : 0), e[1] - (e[1] < g.len ? 2 : 0)]; });
      for (const l of R.parkStalls(d, t, t0 + (t0 ? 2 : 0), g.len - t1 - (t1 ? 2 : 0), own || undefined).lines) {
        const a = at(l.s, l.o), b = at(l.s2, l.o2);
        c.moveTo(a[0], a[1]);
        c.lineTo(b[0], b[1]);
      }
      c.strokeStyle = COLORS.white;
      c.lineWidth = 0.12;
      c.setLineDash([]);
      c.lineCap = 'butt';
      c.stroke();
    }
    c.lineCap = 'round';
  }

  function paintArrows(c, it) {
    const g = it.geo;
    const usable = g.len - (it.trim0 || 0) - (it.trim1 || 0);
    if (usable < 8) return;
    const z = V.cam.zoom;
    const size = Math.max(1.6, 7 / z); // meters; stays readable when zoomed out
    const gap = Math.max(28, 90 / z);
    const n = Math.max(1, Math.floor(usable / gap));
    c.fillStyle = COLORS.white;
    c.setLineDash([]);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const p = G.polyAt(g.poly, g.cum, (it.trim0 || 0) + (usable * (i + 0.5)) / n);
      const nx = -p.ty, ny = p.tx;
      const tipX = p.x + p.tx * size * 0.6, tipY = p.y + p.ty * size * 0.6;
      const bx = p.x - p.tx * size * 0.5, by = p.y - p.ty * size * 0.5;
      c.moveTo(tipX, tipY);
      c.lineTo(bx + nx * size * 0.42, by + ny * size * 0.42);
      c.lineTo(p.x - p.tx * size * 0.15, p.y - p.ty * size * 0.15);
      c.lineTo(bx - nx * size * 0.42, by - ny * size * 0.42);
      c.closePath();
    }
    c.fill();
  }

  // How far lane markings stop short of each end, so they don't run through intersections.
  function trimAt(seg, nodeId, own) {
    const at = R.segsAt(nodeId);
    if (at.length < 3) return 0;
    let w = 0;
    for (const s of at) if (s !== seg) w = Math.max(w, R.dims(s).roadway / 2);
    return Math.min(w + 1, own / 2.2);
  }

  function drawRoads() {
    const b = V.bounds();
    const items = [];
    for (const s of D.list(R.SEGS)) {
      const g = R.geo(s);
      if (g.bbox[2] + 60 < b[0] || g.bbox[0] - 60 > b[2] || g.bbox[3] + 60 < b[1] || g.bbox[1] - 60 > b[3]) continue; // far off: skip before the type lookups
      const type = R.type(s), dims = R.dims(s, type);
      const pad = dims.total / 2;
      if (g.bbox[2] + pad < b[0] || g.bbox[0] - pad > b[2] || g.bbox[3] + pad < b[1] || g.bbox[1] - pad > b[3]) continue;
      const it = { seg: s, geo: g, type, dims };
      if (V.cam.zoom >= 0.7) {
        it.trim0 = trimAt(s, s.from, g.len);
        it.trim1 = trimAt(s, s.to, g.len);
      }
      items.push(it);
    }
    // Raised and sunk roads (levels.js): the parts in a tunnel are a dashed outline, and roads up on
    // bridges are painted after the rest, so an overpass lies over the road it crosses.
    const Lv = MB.levels, Tn = MB.terrain;
    if (!Lv || !Tn || !items.some((it) => Lv.leveled(it.seg))) {
      V.paintRoads(ctx, items);
      V.screenSpace(ctx);
      return;
    }
    const ground = [], upper = [], tunnels = [];
    for (const it of items) {
      if (!Lv.leveled(it.seg)) {
        ground.push(it);
        continue;
      }
      const prof = Tn.roadProfile(it.seg);
      const up = prof.some((p) => p.bridge && p.lev > 1);
      if (!prof.some((p) => p.tunnel)) {
        (up ? upper : ground).push(it);
        continue;
      }
      // cut the centre line into open-air pieces and tunnel pieces, by distance along
      const g = it.geo, len = prof[prof.length - 1].s || 1;
      let from = 0, inT = prof[0].tunnel;
      const piece = (s0, s1, tun) => {
        const a = s0 * (g.len / len), b = s1 * (g.len / len), pts = [];
        const n = Math.max(2, Math.ceil((b - a) / 2) + 1);
        for (let i = 0; i < n; i++) {
          const q = G.polyAt(g.poly, g.cum, a + ((b - a) * i) / (n - 1));
          pts.push([q.x, q.y]);
        }
        if (tun) tunnels.push({ pts, w: it.dims.roadway, item: { geo: { poly: pts, cum: G.cum(pts), len: b - a }, type: it.type, dims: it.dims } });
        else (up ? upper : ground).push({ geo: { poly: pts, cum: G.cum(pts), len: b - a }, type: it.type, dims: it.dims });
      };
      for (let i = 1; i < prof.length; i++) {
        if (!!prof[i].tunnel === !!inT) continue;
        const sx = (prof[i - 1].s + prof[i].s) / 2;
        piece(from, sx, inT);
        from = sx;
        inT = prof[i].tunnel;
      }
      piece(from, len, inT);
    }
    // a tunnel's road shows through, faint, under its dashed outline
    if (tunnels.length) V.paintRoads(ctx, tunnels.map((tn) => tn.item), 0.35);
    V.paintRoads(ctx, ground);
    if (upper.length) V.paintRoads(ctx, upper);
    if (tunnels.length) {
      const z = V.cam.zoom;
      V.worldSpace(ctx);
      ctx.setLineDash([6 / z, 5 / z]);
      ctx.lineWidth = 1.5 / z;
      ctx.strokeStyle = 'rgba(200,205,214,0.75)';
      for (const tn of tunnels) {
        const L = [], Rr = [];
        const c = G.cum(tn.pts);
        for (let i = 0; i < tn.pts.length; i++) {
          const q = G.polyAt(tn.pts, c, c[i]);
          L.push([q.x - q.ty * tn.w / 2, q.y + q.tx * tn.w / 2]);
          Rr.push([q.x + q.ty * tn.w / 2, q.y - q.tx * tn.w / 2]);
        }
        for (const side of [L, Rr]) {
          ctx.beginPath();
          tracePoly(ctx, side);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }
    V.screenSpace(ctx);
  }

  function drawScaleBar() {
    const z = V.cam.zoom;
    const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
    let m = nice[0];
    for (const n of nice) if (n * z <= 150) m = n;
    const px = m * z, x = V.w - 30 - px, y = V.h - 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x, y);
    ctx.lineTo(x + px, y);
    ctx.lineTo(x + px, y - 5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', x + px / 2, y - 7);
  }

  // Text with a dark backing plate, in screen pixels.
  V.label = function (c, text, sx, sy, color) {
    c.font = '12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const w = c.measureText(text).width + 10;
    c.fillStyle = 'rgba(16,18,20,0.85)';
    c.beginPath();
    c.roundRect(sx - w / 2, sy - 10, w, 20, 5);
    c.fill();
    c.fillStyle = color || '#fff';
    c.fillText(text, sx, sy + 0.5);
    c.textBaseline = 'alphabetic';
  };

  function render() {
    dirty = false;
    if (!D.world) return;
    // Map view replaces the editing layers with a street-map picture (see mapview.js).
    if (MB.mapview && MB.mapview.on) {
      MB.mapview.draw(ctx, dpr);
      V.screenSpace(ctx);
      return;
    }
    V.screenSpace(ctx);
    ctx.fillStyle = COLORS.land;
    ctx.fillRect(0, 0, V.w, V.h);
    for (const l of V.layers) {
      if (!l.visible || !l.draw) continue;
      V.screenSpace(ctx);
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      l.draw(ctx);
    }
    V.screenSpace(ctx);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    const tool = MB.tools.current;
    if (tool && tool.draw) tool.draw(ctx);
    V.screenSpace(ctx);
    drawScaleBar();
  }

  // Draw the map into another canvas with its own camera (snapshots). w and h are CSS pixels,
  // ratio is device pixels per CSS pixel, show(layer) picks the layers. Nothing on screen changes.
  V.renderTo = function (target, cam, w, h, ratio, show) {
    const save = { cam: V.cam, w: V.w, h: V.h, dpr, ctx };
    target.width = Math.round(w * ratio);
    target.height = Math.round(h * ratio);
    V.cam = cam;
    V.w = w;
    V.h = h;
    dpr = ratio;
    ctx = target.getContext('2d');
    try {
      V.screenSpace(ctx);
      ctx.fillStyle = COLORS.land;
      ctx.fillRect(0, 0, w, h);
      for (const l of V.layers) {
        if (!l.draw || !show(l)) continue;
        V.screenSpace(ctx);
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
        l.draw(ctx);
      }
      V.screenSpace(ctx);
      ctx.globalAlpha = 1;
    } finally {
      V.cam = save.cam;
      V.w = save.w;
      V.h = save.h;
      dpr = save.dpr;
      ctx = save.ctx;
    }
    return ctx;
  };

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    V.w = Math.max(1, Math.round(r.width));
    V.h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(V.w * dpr);
    canvas.height = Math.round(V.h * dpr);
    canvas.style.width = V.w + 'px';
    canvas.style.height = V.h + 'px';
    dirty = true;
  }

  // ---- input -------------------------------------------------------------------------------

  let pan = null; // {sx, sy, moved, button}
  let rightDown = false; // the right button is down and went to the tool (tool.takesRight)
  let spaceDown = false;
  V.isSpaceDown = () => spaceDown;
  // the next left click on the map goes to fn({x, y, ...}) instead of the tool; a right click cancels
  V.pickHook = null;
  let swallowUp = false;
  V.pickOnce = (fn) => (V.pickHook = fn);

  function evt(e) {
    const r = canvas.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    const [x, y] = V.s2w(sx, sy);
    return { x, y, sx, sy, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey, button: e.button };
  }

  function bind() {
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      const ev = evt(e);
      // a tool that uses the right button itself (zoning: right-drag dezones) gets it; middle and Space still pan
      const rt = MB.tools.current;
      if (e.button === 2 && rt && rt.takesRight && !spaceDown && !V.pickHook) {
        rightDown = true;
        e.preventDefault();
        if (rt.onDown) rt.onDown(ev);
        dirty = true;
        return;
      }
      if (e.button === 1 || e.button === 2 || (e.button === 0 && spaceDown)) {
        pan = { sx: ev.sx, sy: ev.sy, moved: false, button: e.button };
        e.preventDefault();
        return;
      }
      if (e.button === 0) {
        // a panel waiting for one click on the map (V.pickOnce) takes it instead of the tool
        if (V.pickHook) {
          const f = V.pickHook;
          V.pickHook = null;
          swallowUp = true;
          f(ev);
          dirty = true;
          return;
        }
        const t = MB.tools.current;
        if (t && t.onDown) t.onDown(ev);
        dirty = true;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      const ev = evt(e);
      Object.assign(V.mouse, { x: ev.x, y: ev.y, sx: ev.sx, sy: ev.sy, inside: true });
      if (pan) {
        const dx = ev.sx - pan.sx, dy = ev.sy - pan.sy;
        if (!pan.moved && Math.hypot(dx, dy) < 4) return;
        pan.moved = true;
        V.cam.x -= dx / V.cam.zoom;
        V.cam.y += dy / V.cam.zoom;
        pan.sx = ev.sx;
        pan.sy = ev.sy;
        viewChanged();
        return;
      }
      const t = MB.tools.current;
      if (t && t.onMove) t.onMove(ev);
      MB.bus.emit('mouse');
      dirty = true;
    });
    canvas.addEventListener('pointerup', (e) => {
      const ev = evt(e);
      if (pan) {
        const p = pan;
        pan = null;
        // A right-click that didn't drag cancels the current action, city-builder style.
        if (p.button === 2 && !p.moved && V.pickHook) {
          V.pickHook = null;
          MB.bus.emit('pick-cancel');
        } else if (p.button === 2 && !p.moved) {
          const t = MB.tools.current;
          if (t && t.onCancel) t.onCancel(ev);
        }
        dirty = true;
        return;
      }
      if (e.button === 2 && rightDown) {
        rightDown = false;
        const t = MB.tools.current;
        if (t && t.onUp) t.onUp(ev);
        dirty = true;
        return;
      }
      if (e.button === 0 && swallowUp) {
        swallowUp = false;
        dirty = true;
        return;
      }
      if (e.button === 0) {
        const t = MB.tools.current;
        if (t && t.onUp) t.onUp(ev);
        dirty = true;
      }
    });
    canvas.addEventListener('dblclick', (e) => {
      const t = MB.tools.current;
      if (t && t.onDbl) t.onDbl(evt(e));
      dirty = true;
    });
    canvas.addEventListener('pointerleave', () => {
      V.mouse.inside = false;
      MB.bus.emit('mouse');
      dirty = true;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const ev = evt(e);
        const delta = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
        V.zoomAt(ev.sx, ev.sy, Math.exp(-delta * 0.0016));
      },
      { passive: false }
    );
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !isTyping(e)) {
        spaceDown = true;
        canvas.classList.add('panning');
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        spaceDown = false;
        canvas.classList.remove('panning');
      }
    });
    window.addEventListener('resize', resize);
    new ResizeObserver(resize).observe(canvas.parentElement);
  }
  function isTyping(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  }
  V.isTyping = isTyping;

  V.panBy = function (dxPx, dyPx) {
    V.cam.x += dxPx / V.cam.zoom;
    V.cam.y -= dyPx / V.cam.zoom;
    viewChanged();
  };

  V.addLayer({ id: 'reference', name: 'Real maps', order: 10, draw: (c) => MB.ref.draw(c) });
  V.addLayer({ id: 'grid', name: 'Grid', order: 30, locked: null, draw: drawGrid });
  V.addLayer({ id: 'roads', name: 'Roads', order: 60, draw: drawRoads });
  V.roadTrim = trimAt;

  V.init = function () {
    canvas = document.getElementById('map');
    ctx = canvas.getContext('2d');
    V.canvas = canvas;
    resize();
    bind();
    try {
      const saved = JSON.parse(localStorage.getItem('mb.view') || 'null');
      if (saved && isFinite(saved.x) && isFinite(saved.zoom)) V.cam = { x: saved.x, y: saved.y, zoom: U.clamp(saved.zoom, MIN_ZOOM, MAX_ZOOM) };
    } catch (e) {}
    D.on('change', V.request);
    MB.bus.on('sel', V.request);
    MB.bus.on('tool', V.request);
    MB.bus.on('layers', V.request);
    const loop = () => {
      if (dirty) render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
})();
