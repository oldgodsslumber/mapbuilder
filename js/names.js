// Optional names for streets and lots. A name is just a `name` field on a road segment or a
// lot; nothing requires one. Named things get a label on the map (the Names layer).
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, V = MB.view;
  const N = (MB.names = {});
  const LOTS = 'lots';

  const clean = (v) => {
    const s = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return s || null;
  };
  N.clean = clean;

  // The segments that carry on from `seg` as the same street: through each end, the one segment
  // of the same road type that continues most nearly straight ahead.
  N.street = function (seg) {
    const out = [seg], seen = new Set([seg.id]);
    const dirAway = (s, nodeId) => {
      const g = R.geo(s), a = s.from === nodeId ? g.poly[0] : g.poly[g.poly.length - 1], b = s.from === nodeId ? g.poly[1] : g.poly[g.poly.length - 2];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
    for (const startNode of [seg.from, seg.to]) {
      let cur = seg, node = startNode;
      for (let guard = 0; guard < 500; guard++) {
        const back = dirAway(cur, node);
        let best = null, bestDot = -0.7; // within about 45 degrees of straight on
        for (const o of R.segsAt(node)) {
          if (seen.has(o.id) || o.roadType !== cur.roadType) continue;
          const d = dirAway(o, node), dot = d[0] * back[0] + d[1] * back[1];
          if (dot < bestDot) {
            bestDot = dot;
            best = o;
          }
        }
        // through a roundabout: carry on along the arm most nearly opposite
        const rbId = !best && R.node(node) && R.node(node).roundabout, RBm = MB.roundabouts;
        if (rbId && RBm && RBm.get(rbId) && !cur.roundabout) {
          let bd = -0.7, arm = null;
          for (const a of RBm.arms(RBm.get(rbId))) {
            if (seen.has(a.seg.id) || a.seg.roadType !== cur.roadType) continue;
            const dot = a.dir[0] * back[0] + a.dir[1] * back[1];
            if (dot < bd) {
              bd = dot;
              arm = a;
            }
          }
          if (arm) {
            best = arm.seg;
            node = arm.node.id; // the walk leaves from the far side of the ring
          }
        }
        if (!best) break;
        seen.add(best.id);
        out.push(best);
        node = best.from === node ? best.to : best.from;
        cur = best;
      }
    }
    return out;
  };
  N.nameSegs = function (segs, name) {
    const v = clean(name);
    D.transact(v ? 'Name street' : 'Clear street name', () => segs.forEach((s) => D.update(R.SEGS, s.id, { name: v })));
  };
  N.nameLot = function (lot, name) {
    const v = clean(name);
    D.transact(v ? 'Name lot' : 'Clear lot name', () => D.update(LOTS, lot.id, { name: v }));
  };

  // Inspector rows for a selection of road segments.
  N.roadFields = function (segs) {
    const ui = MB.ui, h = U.h;
    const names = new Set(segs.map((s) => s.name || ''));
    const one = names.size === 1 ? [...names][0] : '';
    const out = [ui.field('Name', ui.text(one, (v) => N.nameSegs(segs, v), { placeholder: names.size > 1 ? 'Mixed' : 'Unnamed (optional)', maxLength: 60, id: 'road-name' }))];
    if (segs.length === 1) {
      const street = N.street(segs[0]);
      if (street.length > 1 && street.some((s) => (s.name || '') !== (segs[0].name || ''))) {
        out.push(ui.actions([h('button', { class: 'btn small', id: 'road-name-street', title: 'Give the same name to every piece of this street: the pieces that carry straight on through its intersections, ' + street.length + ' in all', onclick: () => N.nameSegs(street, segs[0].name) }, segs[0].name ? 'Use this name for the whole street' : 'Clear the name on the whole street')]));
      }
    }
    return out;
  };
  // Inspector row for one lot (also shown on the building that stands on it).
  N.lotField = (lot, label) => MB.ui.field(label || 'Name', MB.ui.text(lot.name || '', (v) => N.nameLot(lot, v), { placeholder: 'Unnamed (optional)', maxLength: 60, id: 'lot-name' }));

  // ---- labels ---------------------------------------------------------------------------------

  const centroidCache = new WeakMap();
  const centre = (lot) => {
    let c = centroidCache.get(lot.polygon);
    if (!c) centroidCache.set(lot.polygon, (c = P.centroid(lot.polygon)));
    return c;
  };
  function draw(ctx) {
    const z = V.cam.zoom, b = V.bounds();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // streets: the name runs along the road, once per stretch
    if (z >= 0.35) {
      ctx.font = '600 12px system-ui, sans-serif';
      const placed = [];
      for (const s of D.list(R.SEGS)) {
        if (!s.name) continue;
        const g = R.geo(s);
        if (!G.boxOverlap(G.bbox(g.poly, 4), b)) continue;
        const w = ctx.measureText(s.name).width;
        if (g.len * z < w + 16) continue; // too short on screen to carry its label
        const m = G.polyAt(g.poly, g.cum, g.len / 2);
        const [sx, sy] = V.w2s(m.x, m.y);
        if (placed.some((p) => p.name === s.name && Math.hypot(p.sx - sx, p.sy - sy) < 260)) continue;
        placed.push({ name: s.name, sx, sy });
        let ang = Math.atan2(-m.ty, m.tx);
        if (Math.cos(ang) < 0) ang += Math.PI; // never upside down
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(20,22,26,0.85)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(s.name, 0, 0);
        ctx.fillStyle = '#f3f4f6';
        ctx.fillText(s.name, 0, 0);
        ctx.restore();
      }
    }
    // lots: a small tag in the middle of the lot
    if (z >= 0.7) {
      ctx.font = '600 11px system-ui, sans-serif';
      for (const l of D.list(LOTS)) {
        if (!l.name) continue;
        const c = centre(l);
        if (c[0] < b[0] || c[0] > b[2] || c[1] < b[1] || c[1] > b[3]) continue;
        const [sx, sy] = V.w2s(c[0], c[1]);
        const w = ctx.measureText(l.name).width + 12;
        ctx.fillStyle = 'rgba(20,22,26,0.82)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(sx - w / 2, sy - 9, w, 18, 5);
        else ctx.rect(sx - w / 2, sy - 9, w, 18);
        ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.fillText(l.name, sx, sy + 0.5);
      }
    }
    ctx.restore();
  }
  V.addLayer({ id: 'names', name: 'Names', order: 88, locked: null, draw });
})();
