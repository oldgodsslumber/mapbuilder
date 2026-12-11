// The yard: what you can change by hand about one building's lot. Kept on the building as
// building.yard = {drive: 'left' | 'right' | 'none', driveWidth, walk: 'none',
// door: {side: 'front' | 'left' | 'right' | 'rear', t: 0..1}, blank: [side, ...]}; anything
// left out is worked out as usual. Sides are named as seen from the street. Fences made here
// are ordinary fences (world.fences) that remember their lot.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, P = MB.poly, T = MB.tools;
  const h = U.h;
  const Y = (MB.yard = {});
  const SIDES = [['front', 'Front'], ['left', 'Left side'], ['right', 'Right side'], ['rear', 'Back']];

  // Which side of the building each wall of an anticlockwise outline is, seen from the street.
  Y.sides = function (fp, fd) {
    return fp.map((p, i) => {
      const q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const nx = (q[1] - p[1]) / len, ny = -(q[0] - p[0]) / len;
      if (!fd) return 'side';
      const dot = nx * fd[0] + ny * fd[1];
      if (dot > 0.7) return 'front';
      if (dot < -0.7) return 'rear';
      return nx * -fd[1] + ny * fd[0] > 0 ? 'right' : 'left';
    });
  };
  // The wall a hand-placed door is on and how far along it: {i, d}, or null to leave it be.
  Y.door = function (b, fp) {
    const dr = b.yard && b.yard.door, r = b.resolved;
    if (!dr || !r || !r.frontDir) return null;
    const sides = Y.sides(fp, r.frontDir);
    let best = -1, bl = 2.2;
    for (let i = 0; i < fp.length; i++) {
      const q = fp[(i + 1) % fp.length], len = Math.hypot(q[0] - fp[i][0], q[1] - fp[i][1]);
      if (sides[i] === dr.side && len > bl) {
        best = i;
        bl = len;
      }
    }
    if (best < 0) return null;
    return { i: best, d: U.clamp((dr.t == null ? 0.5 : dr.t) * bl, 0.9, bl - 0.9) };
  };
  const set = (b, patch, label) => D.transact(label, () => {
    const yard = Object.assign({}, b.yard || {}, patch);
    for (const k of Object.keys(yard)) if (yard[k] == null || (Array.isArray(yard[k]) && !yard[k].length)) delete yard[k];
    D.update('buildings', b.id, { yard: Object.keys(yard).length ? yard : null });
  });

  // ---- fencing a lot -----------------------------------------------------------------------

  // The lot line as a fence run. 'sides': every side but the street front. 'back': from the
  // front of the house round the back, closed against the house's front corners.
  Y.fenceLine = function (b, mode) {
    const lot = D.get('lots', b.lot), r = b.resolved;
    if (!lot || !lot.polygon || lot.polygon.length < 3) return null;
    const ring = lot.polygon, n = ring.length;
    if (mode === 'back' && r && r.frontDir && r.footprint && r.footprint.length > 2) {
      const fd = r.frontDir, face = Math.max(...r.footprint.map((p) => p[0] * fd[0] + p[1] * fd[1])) - 0.4;
      const depth = (p) => p[0] * fd[0] + p[1] * fd[1] - face; // > 0: in front of the house
      // start from a corner in front of the house, so the kept run is one piece
      let s = ring.findIndex((p) => depth(p) > 0);
      if (s < 0) return [...ring.map((p) => p.slice()), ring[0].slice()];
      const pts = [];
      for (let k = 0; k < n; k++) {
        const a = ring[(s + k) % n], c = ring[(s + k + 1) % n], da = depth(a), dc = depth(c);
        if (da <= 0) pts.push(a.slice());
        if ((da > 0) !== (dc > 0)) {
          const t = da / (da - dc);
          pts.push([U.r2(a[0] + (c[0] - a[0]) * t), U.r2(a[1] + (c[1] - a[1]) * t)]);
        }
      }
      if (pts.length < 2) return null;
      // close each end against the nearest front corner of the house
      const fronts = r.footprint.filter((p) => depth(p) > -0.9);
      const near = (q) => fronts.slice().sort((u, v) => Math.hypot(u[0] - q[0], u[1] - q[1]) - Math.hypot(v[0] - q[0], v[1] - q[1]))[0];
      const a0 = near(pts[0]), a1 = near(pts[pts.length - 1]);
      return [...(a0 ? [[U.r2(a0[0]), U.r2(a0[1])]] : []), ...pts, ...(a1 ? [[U.r2(a1[0]), U.r2(a1[1])]] : [])];
    }
    // every side but the front: find the lot edge that is the street front and leave it out
    const f = lot.front;
    if (f && f.length > 1) {
      const mid = [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2];
      let bi = -1, bd = 1.5;
      for (let i = 0; i < n; i++) {
        const a = ring[i], c = ring[(i + 1) % n], l2 = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 || 1;
        const t = U.clamp(((mid[0] - a[0]) * (c[0] - a[0]) + (mid[1] - a[1]) * (c[1] - a[1])) / l2, 0, 1);
        const d = Math.hypot(a[0] + (c[0] - a[0]) * t - mid[0], a[1] + (c[1] - a[1]) * t - mid[1]);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      if (bi >= 0) {
        const pts = [];
        for (let k = 1; k <= n; k++) pts.push(ring[(bi + k) % n].slice());
        return pts;
      }
    }
    return [...ring.map((p) => p.slice()), ring[0].slice()];
  };
  Y.fences = (b) => D.list('fences').filter((f) => f.lot && f.lot === b.lot);
  Y.fence = function (b, mode) {
    const pts = mode === 'none' ? null : Y.fenceLine(b, mode);
    if (mode !== 'none' && !pts) return MB.ui.toast('This lot has no outline to fence.');
    D.transact(mode === 'none' ? 'Remove lot fence' : 'Fence lot', () => {
      for (const f of Y.fences(b)) D.remove('fences', f.id);
      if (pts) D.add('fences', { id: D.uid('fe', 'fences'), points: pts, style: MB.fences.type({ style: T.opts.fenceStyle }).id, lot: b.lot });
    });
  };

  // ---- porches, awnings and car parks ------------------------------------------------------

  Y.AWNINGS = [['#8a2f2a', 'Red'], ['#2f5d3f', 'Green'], ['#27405f', 'Navy'], ['#26282b', 'Black'], ['#c9b48a', 'Tan'], ['#e9e6dc', 'White']];
  // What the yard adds to a building, for the map and the 3D view alike:
  //   boxes:   [{x, y, z0, z1, hx, hy, ang, color, ground}] z above the building's floor, or above
  //            the ground where it stands when `ground` is set; hx runs along `ang`;
  //            color is 'trim', 'roof', 'wall', 'deck' or a hex colour
  //   awnings: [{a, b, nx, ny, depth, top, low, color}] a sloping sheet out from the wall a-b
  //   doors:   [{x, y, z, w, h, nx, ny, ground}] a garage door
  //   outlines: [{kind, polygon}] for the map
  Y.extras = function (b) {
    const y = b.yard, r = b.resolved;
    if (!y || !r || !r.footprint || !(y.porch || y.awning || y.carport)) return null;
    const out = { boxes: [], awnings: [], doors: [], outlines: [] };
    const fh = r.floorHeight || 3;
    const door = (y.porch || y.awning) && MB.view3d && MB.view3d.doors ? MB.view3d.doors(b)[0] : null;
    if (door) {
      // the wall the door is on, and where along it
      const fp = P.area(r.footprint) < 0 ? r.footprint.slice().reverse() : r.footprint;
      let wall = null;
      for (let i = 0; i < fp.length; i++) {
        const a = fp[i], c = fp[(i + 1) % fp.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (len < 1) continue;
        const tx = (c[0] - a[0]) / len, ty = (c[1] - a[1]) / len, d = (door.x - a[0]) * tx + (door.y - a[1]) * ty;
        const off = Math.abs((door.x - a[0]) * ty - (door.y - a[1]) * tx);
        if (off < 0.08 && d > -0.05 && d < len + 0.05 && (!wall || off < wall.off)) wall = { a, len, tx, ty, d, off };
      }
      if (wall) {
        const { a, len, tx, ty, d } = wall, nx = door.nx, ny = door.ny, ang = Math.atan2(ty, tx);
        const at = (s, o) => [a[0] + tx * s + nx * o, a[1] + ty * s + ny * o];
        const box = (s, o, hx, hy, z0, z1, color) => {
          const p = at(s, o);
          out.boxes.push({ x: p[0], y: p[1], z0, z1, hx, hy, ang, color });
        };
        let roofed = false;
        if (y.porch) {
          const stoop = y.porch === 'stoop', full = y.porch === 'full';
          const W = stoop ? 1.9 : full ? len - 0.3 : Math.min(len - 0.4, Math.max(3.2, Math.min(6.5, len * 0.6)));
          const dp = stoop ? 1.2 : full ? 2.4 : 2.2, c = full || W >= len - 0.5 ? len / 2 : U.clamp(d, W / 2 + 0.2, len - W / 2 - 0.2);
          if (W > 1.2) {
            box(c, dp / 2, W / 2, dp / 2, 0, 0.32, 'deck');
            box(d, dp + 0.32, 0.8, 0.32, 0, 0.16, 'deck');
            out.outlines.push({ kind: 'porch', polygon: [at(c - W / 2, 0), at(c + W / 2, 0), at(c + W / 2, dp), at(c - W / 2, dp)] });
            if (!stoop) {
              roofed = true;
              const top = Math.min(2.7, fh - 0.3), n = Math.max(2, Math.round(W / 2.6) + 1), posts = [];
              for (let i = 0; i < n; i++) posts.push(c - W / 2 + 0.1 + ((W - 0.2) * i) / (n - 1));
              for (const s of posts) box(s, dp - 0.1, 0.07, 0.07, 0.32, top, 'trim');
              box(c, dp / 2 + 0.1, W / 2 + 0.25, dp / 2 + 0.3, top, top + 0.18, 'roof');
              for (let i = 0; i < n - 1; i++) {
                if (d > posts[i] - 0.3 && d < posts[i + 1] + 0.3) continue; // the way in
                box((posts[i] + posts[i + 1]) / 2, dp - 0.1, (posts[i + 1] - posts[i]) / 2, 0.03, 0.98, 1.06, 'trim');
              }
              for (const s of [c - W / 2 + 0.1, c + W / 2 - 0.1]) box(s, dp / 2 - 0.05, 0.03, dp / 2 - 0.05, 0.98, 1.06, 'trim');
            }
          }
        }
        if (y.awning && !roofed) {
          const all = y.awning === 'front', W = all ? len - 0.8 : 2.1, c = all ? len / 2 : U.clamp(d, W / 2 + 0.1, len - W / 2 - 0.1);
          const top = all ? Math.min(fh - 0.1, 3.1) : Math.min(fh - 0.2, 2.6);
          if (W > 1) out.awnings.push({ a: at(c - W / 2, 0), b: at(c + W / 2, 0), nx, ny, depth: all ? 1.3 : 1.0, top, low: top - (all ? 0.45 : 0.35), color: y.awningColor || Y.AWNINGS[0][0] });
        }
      }
    }
    if (y.carport && MB.furniture) {
      const dr = MB.furniture.dress(b), rc = dr && dr.drive;
      if (rc && rc.v1 > 3.5) {
        const L = Math.min(5.8, rc.v1 - 0.6), uc = (rc.u0 + rc.u1) / 2, vc = rc.v1 - L / 2, hw = (rc.u1 - rc.u0) / 2 + 0.2;
        const c = dr.world(uc, vc), f = dr.world(uc, vc + 1), ang = Math.atan2(f[1] - c[1], f[0] - c[0]);
        const cs = Math.cos(ang), sn = Math.sin(ang), at = (l, w) => [c[0] + cs * l - sn * w, c[1] + sn * l + cs * w];
        const put = (l, w, hx, hy, z0, z1, color) => {
          const p = at(l, w);
          out.boxes.push({ x: p[0], y: p[1], z0, z1, hx, hy, ang, color, ground: true });
        };
        if (y.carport === 'garage') {
          put(0, 0, L / 2, hw, 0, 2.6, 'wall');
          put(0, 0, L / 2 + 0.25, hw + 0.25, 2.6, 2.8, 'roof');
          const p = at(-L / 2, 0);
          out.doors.push({ x: p[0], y: p[1], z: 1.08, w: Math.max(1.8, hw * 2 - 0.7), h: 2.1, nx: -cs, ny: -sn, ground: true });
        } else {
          for (const l of [-L / 2 + 0.1, L / 2 - 0.1]) for (const w of [-hw + 0.08, hw - 0.08]) put(l, w, 0.06, 0.06, 0, 2.3, 'trim');
          put(0, 0, L / 2 + 0.2, hw + 0.2, 2.3, 2.44, 'roof');
        }
        out.outlines.push({ kind: y.carport, polygon: [at(-L / 2, -hw), at(L / 2, -hw), at(L / 2, hw), at(-L / 2, hw)] });
      }
    }
    return out;
  };

  // ---- the inspector's yard section --------------------------------------------------------

  Y.inspect = function (b) {
    const ui = MB.ui, r = b.resolved, y = b.yard || {};
    if (!r || !r.footprint) return [];
    const out = [h('div', { class: 'panel-title', style: { marginTop: '14px' } }, 'Lot & yard')];
    const custom = !!b.designId;
    if (!custom) {
      out.push(ui.field('Driveway', ui.select(y.drive || '', [['', 'Automatic'], ['left', 'Left of the house'], ['right', 'Right of the house'], ['none', 'None']], (v) => set(b, { drive: v || null }, 'Change driveway'))));
      if (y.drive !== 'none') out.push(ui.field('Driveway width (m)', ui.num(y.driveWidth || null, { min: 2.3, max: 9, step: 0.1, placeholder: 'auto' }, (v) => set(b, { driveWidth: v ? U.clamp(v, 2.3, 9) : null }, 'Change driveway'))));
      out.push(ui.field('Front walk', ui.select(y.walk || '', [['', 'Automatic'], ['none', 'None']], (v) => set(b, { walk: v || null }, 'Change front walk'))));
      out.push(ui.actions([h('button', { class: 'btn', title: 'Turn the automatic driveway off and draw your own, any shape, with the Surfaces tool', onclick: () => {
        set(b, { drive: 'none' }, 'Draw driveway');
        Object.assign(T.opts, { surfKind: 'asphalt', surfMode: 'polygon', surfErase: false });
        T.saveOpts();
        T.set('surface');
      } }, 'Draw my own driveway…')]));
      if (r.frontDir) {
        const dr = y.door || null;
        out.push(ui.field('Front door on', ui.select(dr ? dr.side : '', [['', 'Automatic (middle of the front)'], ...SIDES.map(([id, name]) => [id, name])], (v) => set(b, { door: v ? { side: v, t: dr ? dr.t : 0.5 } : null }, 'Move door'))));
        if (dr) {
          const slider = h('input', { type: 'range', min: 0, max: 100, step: 1, value: Math.round((dr.t == null ? 0.5 : dr.t) * 100), onchange: (e) => set(b, { door: { side: dr.side, t: +e.target.value / 100 } }, 'Move door') });
          out.push(ui.field('Along the wall', slider));
        }
        const blank = new Set(y.blank || []), have = new Set(Y.sides(r.footprint, r.frontDir));
        out.push(h('div', { class: 'field' }, h('span', null, 'Windows on'), h('span', { class: 'group', style: { flexWrap: 'wrap', justifyContent: 'flex-end', gap: '4px' } }, SIDES.filter(([id]) => have.has(id)).map(([id, name]) => ui.chip(name.replace(' side', ''), !blank.has(id), (blank.has(id) ? 'Put the windows back on the ' : 'Take every window off the ') + name.toLowerCase(), () => {
          const next = new Set(blank);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          set(b, { blank: [...next] }, 'Change windows');
        })))));
      }
    }
    out.push(ui.field('Porch', ui.select(y.porch || '', [['', 'None'], ['stoop', 'Steps and a landing'], ['door', 'Porch at the door'], ['full', 'Porch across the front']], (v) => set(b, { porch: v || null }, 'Change porch'))));
    out.push(ui.field('Awning', ui.select(y.awning || '', [['', 'None'], ['door', 'Over the door'], ['front', 'Across the front']], (v) => set(b, { awning: v || null }, 'Change awning'))));
    if (y.awning) out.push(ui.field('Awning colour', ui.select(y.awningColor || Y.AWNINGS[0][0], Y.AWNINGS, (v) => set(b, { awningColor: v }, 'Change awning'))));
    if (!custom) out.push(ui.field('Car park', ui.select(y.carport || '', [['', 'None'], ['carport', 'Carport over the driveway'], ['garage', 'Garage at the end of the driveway']], (v) => set(b, { carport: v || null }, 'Change car park'))));
    if (MB.garden && !custom && (MB.garden.applies(Object.assign({}, b, { yard: Object.assign({}, y, { garden: null }) })))) {
      // planted and furnished automatically; another roll gives a different garden, or none at all
      const g = y.garden;
      out.push(h('div', { class: 'field' }, h('span', null, 'Garden'), h('span', { class: 'group', style: { gap: '4px' } },
        ui.chip('Automatic', g == null, 'Fences, a patio with furniture, shrubs and flowers, chosen for the house', () => set(b, { garden: null }, 'Change garden')),
        ui.chip(typeof g === 'number' ? 'Another (' + (g + 1) + ')' : 'Another', typeof g === 'number', 'Roll a different garden for this house', () => set(b, { garden: (typeof g === 'number' ? g : 0) + 1 }, 'Change garden')),
        ui.chip('None', g === 'none', 'No automatic fences, patio or planting', () => set(b, { garden: 'none' }, 'Change garden')))));
    }
    const mine = Y.fences(b), Fe = MB.fences;
    out.push(ui.field('Fence design', ui.select(mine.length ? Fe.type(mine[0]).id : Fe.type({ style: T.opts.fenceStyle }).id, Fe.TYPES.map((t) => [t.id, t.group + ' · ' + t.name]), (v) => {
      T.opts.fenceStyle = v;
      T.saveOpts();
      if (mine.length) D.transact('Change lot fence', () => mine.forEach((f) => D.update('fences', f.id, { style: v, height: null })));
      else MB.ui.refreshInspector();
    })));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'A fence from the front of the house round the back yard', onclick: () => Y.fence(b, 'back') }, 'Fence back yard'),
      h('button', { class: 'btn', title: 'A fence along every side of the lot but the street front', onclick: () => Y.fence(b, 'sides') }, 'Fence sides & back'),
      mine.length ? h('button', { class: 'btn', onclick: () => Y.fence(b, 'none') }, 'Remove') : null,
    ]));
    out.push(ui.actions([
      h('button', { class: 'btn', title: 'Place trees and bushes: pick a species in the bar, then click or drag in the yard', onclick: () => T.set('trees') }, 'Plant trees & bushes…'),
      h('button', { class: 'btn', title: 'Draw a flower bed with the Surfaces tool', onclick: () => {
        Object.assign(T.opts, { surfKind: 'flowers', surfMode: 'polygon', surfErase: false });
        T.saveOpts();
        T.set('surface');
      } }, 'Flower bed…'),
    ]));
    out.push(ui.note(custom ? 'A custom design keeps its own doors and windows (edit them in the Building Designer) and gets no automatic driveway. Fences made here are ordinary fences: select one to reshape or delete it.' : 'Sides are named as you see the house from the street. A porch or awning goes on the wall with the front door; a roofed porch takes the place of a door awning. A carport or garage needs a driveway to stand on. A driveway moves only where there is room for it beside the house. Fences made here are ordinary fences: select one to reshape or delete it. They do not follow the lot if you reshape it later; fence it again.'));
    return out;
  };
})();
