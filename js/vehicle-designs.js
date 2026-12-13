// Custom vehicles, saved as reusable designs in world.vehicleDesigns and placed with the Objects
// tool like the built-in cars. A design has two layers:
//   body:  a full vehicles.js shape spec (a copy of a built-in type's measurements, then edited),
//          so it gets the same lofted, rounded body, glass, lamps, seats and wheels the built-in
//          cars have. Its numbers are changed through BODY_CONTROLS, which keep the pillars, doors
//          and seats in step when the windscreen, roof or overhangs move. null = no body.
//   parts: on top of the body, two sorts in one list:
//          fitted parts (kind 'fit', vehicle-fits.js): roof racks, bull bars, spoilers, side
//          steps… that measure the body and fit themselves to it, so they follow every body edit;
//          pos is then an offset from where the part fits and size a scale;
//          free shapes (box, wedge, cylinder, dome, wheel) with a position, half size, rotation
//          and colour ROLE, for anything the catalogue lacks.
//          Either can be mirrored across the middle (pairs of fitted parts are by default).
//
// Local frame matches vehicles.js: x across (+x = driver's side), y up, z forward (+z = front),
// metres, the middle at x = z = 0 and the ground at y = 0. Everything is built into triangles
// tagged with the built-in colour roles, so paint/interior repainting, the 3D materials and the
// glTF export all work unchanged.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc;
  const VD = (MB.vehicleDesigns = {});
  const PATH = 'vehicleDesigns';
  VD.PATH = PATH;
  VD.PREFIX = 'vdesign:';
  VD.DEFAULT_PAINT = '#b8322a';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const r3 = (v) => Math.round(v * 1000) / 1000;

  // which triangle sink each role goes to (the rest fall through to 'solid'); matches vehicles.js
  const SINK = { glass: 'glass', paint: 'paint', paint2: 'paint', paintDark: 'paint', chrome: 'chrome', rim: 'chrome', grilleBar: 'chrome', light: 'chrome', glassDark: 'chrome', tank: 'chrome', tankBand: 'chrome' };

  VD.ROLES = [
    ['paint', 'Body paint'], ['paint2', 'Second paint'], ['trim', 'Black trim'], ['interior', 'Interior'],
    ['glass', 'Glass'], ['glassDark', 'Dark glass'], ['chrome', 'Chrome'], ['grilleBar', 'Grille grey'],
    ['tyre', 'Tyre'], ['light', 'Headlight'], ['tail', 'Tail light'], ['indicator', 'Indicator'], ['plate', 'Number plate'],
  ];
  VD.KINDS = [['box', 'Box'], ['wedge', 'Wedge'], ['cyl', 'Cylinder'], ['dome', 'Dome'], ['wheel', 'Wheel']];
  // flat colours for the 2D drawing (the 3D view uses the real palette)
  VD.ROLE_HEX = {
    paint2: '#ecebe4', interior: '#3a3a3e', interiorDark: '#26262a', trim: '#2a2b2e', tyre: '#1d1d1f', hub: '#c4c6c8', rim: '#9a9da2',
    light: '#f4f2ea', indicator: '#e0871c', tail: '#c0242a', plate: '#ececE6', glass: '#5d7a8c', glassDark: '#26303a', chrome: '#dadde0',
    grilleBar: '#5a5d62', tank: '#cfd2d6', tankBand: '#8e9297', stop: '#b3141a',
  };

  const DEG = Math.PI / 180;

  // ---- primitive parts --------------------------------------------------------------------------
  // Each builds into a flat local list [a, b, c, role, …]; materials are double-sided so winding
  // does not matter. Sizes are half-extents (box, wedge, dome, cylinder radii) or [radius, width].
  function boxTris(hx, hy, hz, role, out) {
    const v = [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], [-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz]];
    const q = (a, b, c, d) => out.push(v[a], v[b], v[c], role, v[a], v[c], v[d], role);
    q(4, 5, 6, 7); q(3, 2, 1, 0); q(0, 1, 5, 4); q(1, 2, 6, 5); q(2, 3, 7, 6); q(3, 0, 4, 7);
  }
  // full height at the back (-z), sloping down to the bottom edge at the front (+z)
  function wedgeTris(hx, hy, hz, role, out) {
    const v = [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], [-hx, hy, -hz], [hx, hy, -hz]];
    out.push(v[3], v[2], v[1], role, v[3], v[1], v[0], role); // bottom
    out.push(v[0], v[1], v[5], role, v[0], v[5], v[4], role); // back
    out.push(v[4], v[5], v[2], role, v[4], v[2], v[3], role); // slope
    out.push(v[0], v[4], v[3], role, v[1], v[2], v[5], role); // sides
  }
  // along y, radii rx by rz, half-height hy
  function cylTris(rx, hy, rz, role, out) {
    const seg = 16, ring = (y) => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * 2 * Math.PI; return [rx * Math.cos(a), y, rz * Math.sin(a)]; });
    const bot = ring(-hy), top = ring(hy);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      out.push(bot[i], top[i], top[j], role, bot[i], top[j], bot[j], role, [0, hy, 0], top[j], top[i], role, [0, -hy, 0], bot[i], bot[j], role);
    }
  }
  // the top half of an ellipsoid, flat base at its centre
  function domeTris(rx, ry, rz, role, out) {
    const seg = 16, rings = 5, P = (lat, lon) => [rx * Math.cos(lat) * Math.cos(lon), ry * Math.sin(lat), rz * Math.cos(lat) * Math.sin(lon)];
    for (let r = 0; r < rings; r++) {
      const l0 = (r / rings) * (Math.PI / 2), l1 = ((r + 1) / rings) * (Math.PI / 2);
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * 2 * Math.PI, a1 = ((i + 1) / seg) * 2 * Math.PI;
        if (r === rings - 1) out.push(P(l0, a0), P(l0, a1), [0, ry, 0], role);
        else out.push(P(l0, a0), P(l0, a1), P(l1, a1), role, P(l0, a0), P(l1, a1), P(l1, a0), role);
      }
    }
    for (let i = 0; i < seg; i++) out.push([0, 0, 0], P(0, ((i + 1) / seg) * 2 * Math.PI), P(0, (i / seg) * 2 * Math.PI), role);
  }
  // the shared low-poly wheel (vehicle-wheel.js), axle across x, outer face on +x
  function wheelTris(R, W, out) {
    const WT = MB.vehicleWheel, hw = W / 2;
    const P = (t, ang, rad) => [-hw + t * W, rad * Math.sin(ang), rad * Math.cos(ang)];
    if (WT) {
      const at = (t, u, v) => P(t, Math.atan2(u, v), R * Math.hypot(u, v));
      for (const [list, role] of [[WT.tyre, 'tyre'], [WT.rim, 'rim'], [WT.hub, 'trim']])
        for (let i = 0; i < list.length; i += 9) out.push(at(list[i], list[i + 1], list[i + 2]), at(list[i + 3], list[i + 4], list[i + 5]), at(list[i + 6], list[i + 7], list[i + 8]), role);
      return;
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI, b = ((i + 1) / 12) * 2 * Math.PI;
      out.push(P(0, a, R), P(1, a, R), P(1, b, R), 'tyre', P(0, a, R), P(1, b, R), P(0, b, R), 'tyre', P(1, 0, 0), P(1, a, R), P(1, b, R), 'rim');
    }
  }
  // a fitted part (vehicle-fits.js) measures the body: its triangles about the point it fits at,
  // scaled by its size; it moves with the body, and its pos is an offset from that point
  function fitLocal(part, body) {
    const hit = MB.vehicleFits && MB.vehicleFits.local(part, body);
    if (!hit) return null;
    const k = part.size || [1, 1, 1];
    return { at: hit.at, tris: hit.tris.map((v) => (typeof v === 'string' ? v : [v[0] * k[0], v[1] * k[1], v[2] * k[2]])) };
  }
  function localTris(part) {
    const out = [], s = part.size || [0.5, 0.5, 0.5], role = part.role || 'paint';
    if (part.kind === 'box') boxTris(s[0], s[1], s[2], role, out);
    else if (part.kind === 'wedge') wedgeTris(s[0], s[1], s[2], role, out);
    else if (part.kind === 'cyl') cylTris(s[0], s[1], s[2] != null ? s[2] : s[0], role, out);
    else if (part.kind === 'dome') domeTris(s[0], s[1], s[2] != null ? s[2] : s[0], role, out);
    else if (part.kind === 'wheel') wheelTris(s[0] || 0.31, s[1] || 0.19, out);
    return out;
  }
  // a part's triangles in the vehicle frame: rotate X, then Y, then Z (degrees), then move; the
  // mirrored copy (x -> -x) follows unless opts.single. opts.body: the body a fitted part fits to.
  VD.partTris = function (part, opts) {
    let local, p = part.pos || [0, 0, 0];
    const r = part.rot || [0, 0, 0];
    if (part.kind === 'fit') {
      const f = fitLocal(part, opts && opts.body);
      if (!f) return [];
      local = f.tris;
      p = [f.at[0] + p[0], f.at[1] + p[1], f.at[2] + p[2]];
    } else local = localTris(part);
    const cx = Math.cos(r[0] * DEG), sx = Math.sin(r[0] * DEG), cy = Math.cos(r[1] * DEG), sy = Math.sin(r[1] * DEG), cz = Math.cos(r[2] * DEG), sz = Math.sin(r[2] * DEG);
    const xf = (v) => {
      let x = v[0], y = v[1], z = v[2], t;
      t = y * cx - z * sx; z = y * sx + z * cx; y = t;
      t = x * cy + z * sy; z = -x * sy + z * cy; x = t;
      t = x * cz - y * sz; y = x * sz + y * cz; x = t;
      return [x + p[0], y + p[1], z + p[2]];
    };
    const out = [];
    for (let i = 0; i < local.length; i += 4) out.push(xf(local[i]), xf(local[i + 1]), xf(local[i + 2]), local[i + 3]);
    if (part.mirror && !(opts && opts.single)) {
      const n = out.length;
      for (let i = 0; i < n; i += 4) out.push([-out[i][0], out[i][1], out[i][2]], [-out[i + 2][0], out[i + 2][1], out[i + 2][2]], [-out[i + 1][0], out[i + 1][1], out[i + 1][2]], out[i + 3]);
    }
    return out;
  };
  // Bounds are asked for per part on every pointer move in the designer, so they are kept per part
  // object and rebuilt only when the part (or, for a fitted part, the body it fits) changed. The
  // part's own fields are compared by value (drags move a draft part in place); the body by identity
  // (body edits always make a new body object).
  const boundsMemo = new WeakMap(), bodyIds = new WeakMap();
  let nextBodyId = 1;
  const bodyId = (body) => {
    if (!body || typeof body !== 'object') return 0;
    let id = bodyIds.get(body);
    if (!id) bodyIds.set(body, (id = nextBodyId++));
    return id;
  };
  VD.partBounds = function (part, opts) {
    const sig = (opts && opts.single ? 's' : 'm') + (part.kind === 'fit' ? bodyId(opts && opts.body) : '') + JSON.stringify(part);
    const hit = boundsMemo.get(part);
    if (hit && hit.sig === sig) return Object.assign({}, hit.b);
    const b = partBoundsOf(part, opts);
    boundsMemo.set(part, { sig, b });
    return Object.assign({}, b);
  };
  function partBoundsOf(part, opts) {
    const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
    const t = VD.partTris(part, opts);
    for (let i = 0; i < t.length; i += 4) for (let k = 0; k < 3; k++) {
      const v = t[i + k];
      if (v[0] < b.x0) b.x0 = v[0]; if (v[0] > b.x1) b.x1 = v[0];
      if (v[1] < b.y0) b.y0 = v[1]; if (v[1] > b.y1) b.y1 = v[1];
      if (v[2] < b.z0) b.z0 = v[2]; if (v[2] > b.z1) b.z1 = v[2];
    }
    return b;
  }

  // ---- building a whole design (cached) -----------------------------------------------------------
  function pack(list) {
    const n = list.length / 4, pos = new Float32Array(n * 9), roles = new Array(n);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) { const q = list[i * 4 + k]; pos[i * 9 + k * 3] = q[0]; pos[i * 9 + k * 3 + 1] = q[1]; pos[i * 9 + k * 3 + 2] = q[2]; }
      roles[i] = list[i * 4 + 3];
    }
    return { pos, roles, count: n };
  }
  function buildParts(parts, body) {
    const lists = { solid: [], glass: [], paint: [], chrome: [] };
    for (const part of parts || []) {
      if (part.hidden) continue;
      const t = VD.partTris(part, { body });
      for (let i = 0; i < t.length; i += 4) lists[SINK[t[i + 3]] || 'solid'].push(t[i], t[i + 1], t[i + 2], t[i + 3]);
    }
    const out = { count: 0 };
    for (const k in lists) (out[k] = pack(lists[k])), (out.count += out[k].count);
    return out;
  }
  // The body through vehicles.js. A spec the builder cannot make (a slider pushed somewhere
  // impossible) keeps the last body that worked, so the view never goes blank mid-drag.
  const bodyCache = new Map(), lastGood = new Map();
  VD.bodyShape = function (body, key, lite) {
    if (!body || !MB.vehicles || !MB.vehicles.make) return null;
    const json = JSON.stringify(body) + (lite ? ':lite' : '');
    let m = bodyCache.get(json);
    if (m) return m;
    try {
      m = MB.vehicles.make(VD.buildSpec(body), lite);
      if (!m || !(m.count >= 0)) throw new Error('no shape');
      for (const k of ['solid', 'glass', 'paint', 'chrome']) { const p = m[k] && m[k].pos; if (p) for (let i = 0; i < p.length; i += 97) if (!isFinite(p[i])) throw new Error('bad numbers'); }
    } catch (e) {
      return lastGood.get(key) || null;
    }
    // over the cap the oldest shapes go (a Map keeps insertion order), not the whole cache, so a
    // slider drag does not throw away the shapes the map is drawing with
    while (bodyCache.size >= 60) bodyCache.delete(bodyCache.keys().next().value);
    bodyCache.set(json, m);
    lastGood.set(key, m);
    return m;
  };
  const partCache = new Map();
  VD.partsShape = function (vd) {
    const fits = (vd.parts || []).some((p) => p.kind === 'fit');
    const json = JSON.stringify(vd.parts || []) + (fits ? JSON.stringify(vd.body) : ''), hit = partCache.get(vd.id);
    if (hit && hit.json === json) return hit.m;
    const m = buildParts(vd.parts, vd.body);
    partCache.set(vd.id, { json, m });
    return m;
  };

  // Put one design into triangle sinks {solid, glass, paint, chrome}, each with .tri(a, b, c,
  // colour): the same contract as MB.vehicles.emit. id: a design id or a design record (the
  // designer's preview passes its unsaved draft). o: {x, y, z, ang, s, lite}.
  VD.emit = function (id, sinks, pal, o) {
    const vd = typeof id === 'object' ? id : VD.get(id);
    if (!vd) return 0;
    const cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1;
    const P = (pos, j) => { const x = pos[j] * s, y = pos[j + 1] * s, z = pos[j + 2] * s; return [o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs]; };
    let n = 0;
    for (const m of [VD.bodyShape(vd.body, vd.id, o.lite), VD.partsShape(vd)]) {
      if (!m) continue;
      for (const k of ['solid', 'glass', 'paint', 'chrome']) {
        const sink = sinks[k] || (k === 'glass' ? null : sinks.solid);
        if (!sink || !m[k]) continue;
        const { pos, roles, count } = m[k];
        for (let i = 0; i < count; i++) sink.tri(P(pos, i * 9), P(pos, i * 9 + 3), P(pos, i * 9 + 6), pal[roles[i]] || pal.paint);
        n += count;
      }
    }
    return n;
  };
  // every triangle of a design in the vehicle frame, for the designer's 2D views:
  // calls fn(a, b, c, role, partId) — partId is 'body' for the body
  VD.eachTri = function (vd, fn) {
    const body = VD.bodyShape(vd.body, vd.id);
    if (body) for (const k of ['solid', 'glass', 'paint', 'chrome']) {
      const { pos, roles, count } = body[k];
      for (let i = 0; i < count; i++) { const j = i * 9; fn([pos[j], pos[j + 1], pos[j + 2]], [pos[j + 3], pos[j + 4], pos[j + 5]], [pos[j + 6], pos[j + 7], pos[j + 8]], roles[i], 'body'); }
    }
    for (const part of vd.parts || []) {
      if (part.hidden) continue;
      const t = VD.partTris(part, { body: vd.body });
      for (let i = 0; i < t.length; i += 4) fn(t[i], t[i + 1], t[i + 2], t[i + 3], part.id);
    }
  };

  // ---- the body: a vehicles.js spec, edited through controls --------------------------------------
  // z values that ride with the greenhouse. Pillars are [at belt, at roof] pairs; doors (seams,
  // handles) sit on the belt line; seats under the roof.
  const rearAxles = (b) => (Array.isArray(b.axleR) ? b.axleR : [b.axleR]);
  const setRear = (b, list) => (b.axleR = Array.isArray(b.axleR) ? list : list[0]);
  // apply f(z, line) to every z the body carries; line is 'belt' or 'roof' for greenhouse values,
  // 'body' for the rest (axles, ends)
  function eachZ(b, f, which) {
    const want = (line) => !which || which === line;
    const pair = (p) => (Array.isArray(p) ? [want('belt') ? f(p[0], 'belt') : p[0], want('roof') ? f(p[1], 'roof') : p[1]] : p);
    if (b.b) b.b = pair(b.b);
    if (b.c) b.c = pair(b.c);
    if (b.windows) b.windows = b.windows.map((w) => [w[0] ? pair(w[0]) : null, pair(w[1])]);
    if (want('belt')) {
      if (b.seams) b.seams = b.seams.map((z) => f(z, 'belt'));
      if (b.handles) b.handles = b.handles.map((z) => f(z, 'belt'));
      if (b.rearSeam != null) b.rearSeam = f(b.rearSeam, 'belt');
    }
    // seats: the front pair and the rear bench ride with the windscreen ('seat'); a bus's rows of
    // benches spread with the roof
    if (want('seat') && b.seats) {
      if (b.seats.front != null) b.seats.front = f(b.seats.front, 'seat');
      if (b.seats.rear != null) b.seats.rear = f(b.seats.rear, 'seat');
    }
    if (want('roof') && b.seats && b.seats.rows) b.seats.rows = b.seats.rows.map((z) => f(z, 'roof'));
    if (!which) {
      for (const k of ['shield', 'shieldTop', 'roofBack', 'hatchBase', 'axleF', 'cabBack']) if (b[k] != null) b[k] = f(b[k], 'body');
      setRear(b, rearAxles(b).map((z) => f(z, 'body')));
      if (b.bed) for (const k of ['z0', 'z1']) if (typeof b.bed[k] === 'number') b.bed[k] = f(b.bed[k], 'body');
    }
  }
  // the two greenhouse frames: at the belt from the back glass to the windscreen, at the roof
  const frames = (b) => ({ belt: [b.hatchBase, b.shield], roof: [b.roofBack, b.shieldTop] });
  // move the pillar / door / seat lines from one greenhouse to another, keeping each where it was
  // proportionally (a longer roof spreads the windows out, a shorter one squeezes them)
  function remap(b, from, to) {
    const F = frames(from), T = frames(to);
    const map = (z, line) => {
      const [a0, a1] = F[line], [b0, b1] = T[line];
      if (Math.abs(a1 - a0) < 1e-6) return z + (b0 - a0);
      return b0 + ((z - a0) * (b1 - b0)) / (a1 - a0);
    };
    eachZ(b, (z, line) => r3(map(z, line)), 'belt');
    eachZ(b, (z, line) => r3(map(z, line)), 'roof');
    // the seats keep their place behind the windscreen (a longer roof makes a boot, not a gap)
    const d = to.shieldTop - from.shieldTop;
    eachZ(b, (z) => r3(z + d), 'seat');
  }
  // the spec as built: a cabin too short for two rows loses its back seat (kept in the design, so
  // it comes back when the cabin grows)
  VD.buildSpec = function (b) {
    const S = b.seats;
    if (!S || S.rows || S.rear == null || S.rear >= Math.max(b.roofBack - 0.4, b.hatchBase + 0.3) - 0.005) return b;
    const c = clone(b);
    c.seats.rear = null;
    return c;
  };
  // the seats stay inside the cabin: the rear bench under the roof (or just behind it, under the
  // back glass) and at least a leg's length behind the front pair
  function seatsIn(b) {
    const S = b.seats;
    if (!S || S.front == null || b.seats.rows) return;
    S.front = r3(U.clamp(S.front, b.roofBack + 0.3, b.shield - 0.55));
    if (S.rear == null) return;
    const lo = Math.max(b.roofBack - 0.4, b.hatchBase + 0.3), hi = S.front - 0.5;
    S.rear = r3(lo > hi ? hi : U.clamp(S.rear, lo, hi));
  }
  // keep the body buildable: the windscreen leans back from its foot, the roof ends behind it, the
  // back glass starts at or behind the roof's end, everything inside the length; heights in order
  // the least room, in metres, between a wheel opening and the nose, the tail, and the other axle's
  // opening (the bumper returns need the first two, a door the last)
  VD.ROOM_F = 0.14;
  VD.ROOM_R = 0.12;
  VD.ROOM_WB = 0.3;
  // the shortest the body can be round its wheels
  VD.minLen = (b) => {
    const ah = Math.max(b.archHalf || 0, (b.wheelR || 0.3) + 0.03), ra = rearAxles(b);
    return r2(4 * ah + VD.ROOM_F + VD.ROOM_R + VD.ROOM_WB + (Math.max(...ra) - Math.min(...ra)) + 0.02);
  };
  function constrain(b) {
    b.len = Math.max(b.len, VD.minLen(b));
    const L = b.len / 2;
    b.wid = U.clamp(b.wid, 1.1, 2.8);
    b.sill = U.clamp(b.sill, 0.1, 1.2);
    b.belt = U.clamp(b.belt, b.sill + 0.15, 3.2);
    b.hgt = U.clamp(b.hgt, b.belt + 0.18, 4.2);
    if (b.nose != null) b.nose = U.clamp(b.nose, b.sill + 0.1, b.hgt);
    b.shield = U.clamp(b.shield, -L + 0.6, L - 0.03);
    // vehicles.js divides by (L - 0.06 - shield) for the bonnet line: never sit exactly there
    if (!b.noCreases && Math.abs(L - 0.06 - b.shield) < 0.005) b.shield = L - 0.066;
    b.shieldTop = U.clamp(b.shieldTop, -L + 0.5, b.shield);
    b.roofBack = U.clamp(b.roofBack, -L + 0.02, b.shieldTop - 0.3);
    b.hatchBase = U.clamp(b.hatchBase, -L + 0.02, b.roofBack);
    // the wheels drive the body: each opening is a ring round its tyre, and the overhangs and the
    // wheelbase always leave room for the openings plus the bumper returns
    b.wheelR = U.clamp(b.wheelR, 0.18, 0.7);
    b.wheelW = U.clamp(b.wheelW, 0.1, 0.45);
    b.archHalf = U.clamp(b.archHalf != null ? b.archHalf : b.wheelR + 0.1, b.wheelR + 0.03, b.wheelR + 0.3);
    const ah = b.archHalf;
    b.axleF = Math.min(b.axleF, L - ah - VD.ROOM_F);
    const lim = -L + ah + VD.ROOM_R;
    if (Math.min(...rearAxles(b)) < lim) { const d = lim - Math.min(...rearAxles(b)); setRear(b, rearAxles(b).map((z) => z + d)); }
    // the front and back openings never meet: if they would, the rear wheels go back as far as
    // the tail allows, then the front ones forward
    const gap = 2 * ah + VD.ROOM_WB;
    if (b.axleF - frontRear(b) < gap) {
      const want = b.axleF - gap, d = Math.max(lim - Math.min(...rearAxles(b)), want - frontRear(b));
      setRear(b, rearAxles(b).map((z) => z + d));
      if (b.axleF - frontRear(b) < gap) b.axleF = frontRear(b) + gap;
    }
    // the opening's round top stays on or above the wheel's centre, and below the windows
    // (wheels too big for the sides make the sides taller: window line, bonnet and roof go up)
    const archMin = b.wheelR + ah - 0.02, over = archMin - (b.belt - 0.04);
    if (over > 0) for (const k of ['belt', 'hgt', 'nose']) if (typeof b[k] === 'number') b[k] = r3(b[k] + over);
    b.arch = U.clamp(b.arch, archMin, b.belt - 0.04);
    seatsIn(b);
    // the front face, top down: bonnet edge, lamps, bumper, sill
    if (b.nose != null && b.bumper[1] > b.nose - 0.13) { const d = b.nose - 0.13 - b.bumper[1]; b.bumper = [Math.max(b.sill - 0.05, b.bumper[0] + d), b.bumper[1] + d]; }
    if (b.nose != null && b.lightY != null) b.lightY = U.clamp(b.lightY, b.bumper[1] + 0.07, b.nose - 0.06);
    if (b.lightX != null) b.lightX = U.clamp(b.lightX, 0.1, b.wid / 2 - 0.05 - (b.lights === 'rect' ? 0.1 : 0.06) - (b.cornerF || 0) * 0.3);
    for (const k of Object.keys(b)) if (typeof b[k] === 'number') b[k] = r3(b[k]);
    return b;
  }
  const L = (b) => b.len / 2;
  const r2 = (v) => Math.round(v * 100) / 100;
  // every height of the body that rides on the suspension, moved up by d (the wheels stay put)
  function liftBody(b, d) {
    if (!b.tail) b.tail = [0.555, 0.76]; // vehicles.js's default tail lamps, which would stay behind
    for (const k of ['sill', 'arch', 'nose', 'belt', 'hgt', 'lightY']) if (typeof b[k] === 'number') b[k] = r3(b[k] + d);
    for (const k of ['bumper', 'rearBumper', 'grilleY', 'tail']) if (Array.isArray(b[k])) b[k] = b[k].map((y) => r3(y + d));
  }
  const frontRear = (b) => Math.max(...rearAxles(b)); // the rear axle nearest the middle
  const backRear = (b) => Math.min(...rearAxles(b));
  // shift every z by d; scale every z by k
  const shiftZ = (b, d) => eachZ(b, (z) => r3(z + d));
  const scaleZ = (b, k) => eachZ(b, (z) => r3(z * k));

  // The body's controls, by group. get(b) reads the value shown; set(b, v) changes b in place.
  // remap: the control moves an edge of the greenhouse, and the pillars should follow it.
  // range(b): [min, max, step]. kind: 'num' (slider), 'bool', or 'pick' with opts.
  const num = (key, label, min, max, step, extra) => Object.assign({ key, label, kind: 'num', get: (b) => b[key], set: (b, v) => (b[key] = v), range: () => [min, max, step] }, extra || {});
  VD.BODY_CONTROLS = [
    { group: 'Proportions', items: [
      num('len', 'Length (stretch all)', 2.4, 14, 0.05, { range: (b) => [Math.max(2.4, VD.minLen(b)), 14, 0.05],  set: (b, v) => { scaleZ(b, v / b.len); b.len = v; }, note: 'Everything stretches along the length.' }),
      { key: 'fo', label: 'Front overhang', kind: 'num', get: (b) => L(b) - b.axleF, set: (b, v) => { const d = v - (L(b) - b.axleF); b.len += d; shiftZ(b, -d / 2); }, range: (b) => [r2(b.archHalf + VD.ROOM_F), 3, 0.01], note: 'Nose ahead of the front wheels; the rest stays put. It stops where the bumper would meet the wheel opening.' },
      { key: 'ro', label: 'Rear overhang', kind: 'num', get: (b) => L(b) + backRear(b), set: (b, v) => { const d = v - (L(b) + backRear(b)); b.len += d; shiftZ(b, d / 2); }, range: (b) => [r2(b.archHalf + VD.ROOM_R), 4, 0.01], note: 'Tail behind the rear wheels: a longer boot.' },
      // stretches the middle, like a stretch limo: the front half moves forward, the back half
      // back, so the overhangs stay and the doors and windows in between grow
      { key: 'wb', label: 'Wheelbase (stretch the middle)', kind: 'num', get: (b) => b.axleF - frontRear(b), set: (b, v) => { const d = v - (b.axleF - frontRear(b)); b.len += d; eachZ(b, (z) => r3(z >= 0 ? z + d / 2 : z - d / 2)); }, range: (b) => [r2(2 * b.archHalf + VD.ROOM_WB), 9, 0.01], note: 'A longer car with the same nose and tail.' },
      num('wid', 'Width', 1.2, 2.7, 0.01, { set: (b, v) => { const d = (v - b.wid) / 2; for (const k of ['lightX', 'tailX', 'grilleX']) if (b[k] != null) b[k] += d; if (b.hoodW) b.hoodW += d * 2; b.wid = v; } }),
      num('hgt', 'Roof height', 0.9, 4, 0.01),
    ] },
    { group: 'Front', items: [
      { key: 'bonnet', label: 'Bonnet length', kind: 'num', remap: true, get: (b) => L(b) - b.shield, set: (b, v) => { const d = v - (L(b) - b.shield); b.shield -= d; b.shieldTop -= d; }, range: (b) => [0.03, b.len * 0.6, 0.01], note: 'Moves the whole windscreen; the windows follow.' },
      { key: 'lean', label: 'Windscreen lean', kind: 'num', remap: true, get: (b) => b.shield - b.shieldTop, set: (b, v) => (b.shieldTop = b.shield - v), range: () => [0, 1.6, 0.01] },
      num('nose', 'Bonnet height', 0.4, 2, 0.01),
      num('rake', 'Nose slope', 0, 0.35, 0.005),
      num('cornerF', 'Front corners (from above)', 0, 0.6, 0.005),
      num('crown', 'Bonnet crown', 0, 0.08, 0.002),
      { key: 'grille', label: 'Grille', kind: 'pick', opts: [['bars', 'Bars'], ['slots', 'Slots'], ['tall', 'Tall'], ['none', 'None']], get: (b) => b.grille || 'bars', set: (b, v) => { b.grille = v; if (v === 'tall' && !b.grilleY) b.grilleY = [r3(b.bumper[1] + 0.04), r3(Math.max(b.bumper[1] + 0.25, (b.nose || b.belt) - 0.06))]; } },
      { key: 'lights', label: 'Headlamps', kind: 'pick', opts: [['round', 'Round'], ['rect', 'Rectangular']], get: (b) => b.lights || 'round', set: (b, v) => (b.lights = v) },
      num('lightX', 'Headlamps apart', 0.2, 1.3, 0.005),
      num('lightY', 'Headlamp height', 0.3, 1.8, 0.005),
      { key: 'bumpY', label: 'Bumper height', kind: 'num', get: (b) => b.bumper[0], set: (b, v) => { const d = v - b.bumper[0]; b.bumper = [b.bumper[0] + d, b.bumper[1] + d]; }, range: () => [0.15, 1.2, 0.005] },
    ] },
    { group: 'Rear', items: [
      { key: 'trunk', label: 'Separate boot lid', kind: 'bool', get: (b) => !!b.trunk, set: (b, v) => (v ? (b.trunk = true) : delete b.trunk) },
      { key: 'deck', label: 'Boot length (glass to tail)', kind: 'num', remap: true, get: (b) => b.hatchBase + L(b), set: (b, v) => { const lean = b.roofBack - b.hatchBase; b.hatchBase = v - L(b); b.roofBack = b.hatchBase + lean; }, range: (b) => [0.02, b.len * 0.5, 0.01] },
      { key: 'rlean', label: 'Back window lean', kind: 'num', remap: true, get: (b) => b.roofBack - b.hatchBase, set: (b, v) => (b.roofBack = b.hatchBase + v), range: () => [0, 1.8, 0.01] },
      num('cornerR', 'Rear corners (from above)', 0, 0.6, 0.005),
    ] },
    { group: 'Cabin', items: [
      num('belt', 'Window line', 0.5, 3, 0.01),
      num('glassTop', 'Glass height (part of cabin)', 0.5, 1, 0.01, { get: (b) => (b.glassTop != null ? b.glassTop : 0.95) }),
      num('tumble', 'Roof tuck-in', 0, 0.35, 0.005),
      num('roofBevel', 'Roof edge bevel', 0, 0.2, 0.005, { get: (b) => (b.roofBevel != null ? b.roofBevel : 0.06) }),
      num('round', 'Shoulder roundness', 0, 0.2, 0.005, { get: (b) => (b.round != null ? b.round : 0.08) }),
      { key: 'doors', label: 'Doors', kind: 'pick', opts: [['2', 'Two'], ['4', 'Four']], when: (b) => !b.seams, get: (b) => String(b.doors === 4 ? 4 : 2), set: (b, v) => { if (v === '4') { b.doors = 4; if (b.rearSeam == null) b.rearSeam = r3(b.c ? b.c[0] + 0.06 : frontRear(b) + 0.4); } else delete b.doors; } },
      { key: 'quarter', label: 'Side window behind the back doors', kind: 'bool', when: (b) => !b.windows, get: (b) => !!b.quarter, set: (b, v) => (v ? (b.quarter = true) : delete b.quarter), note: 'For a long roof: an estate, a people carrier.' },
      { key: 'twoTone', label: 'Two-tone (roof in second paint)', kind: 'bool', get: (b) => !!b.twoTone, set: (b, v) => (v ? (b.twoTone = true) : delete b.twoTone) },
    ] },
    { group: 'Wheels & stance', items: [
      // the openings are rings round the tyres: a bigger wheel opens them out by as much, a lift
      // raises the whole body (openings, lamps, bumpers and all) off wheels that stay on the ground
      num('wheelR', 'Wheel size (radius)', 0.2, 0.65, 0.005, { set: (b, v) => { const d = v - b.wheelR; b.wheelR = v; b.archHalf += d; b.arch += d * 2; }, note: 'The wheel openings grow with the wheels; the axles move in if the ends get too short.' }),
      num('wheelW', 'Tyre width', 0.1, 0.45, 0.005),
      { key: 'lift', label: 'Ride height (lift)', kind: 'num', get: (b) => b.sill, set: (b, v) => liftBody(b, v - b.sill), range: () => [0.1, 1.1, 0.005], note: 'Raises the whole body off the wheels, like a lift kit.' },
      { key: 'archGap', label: 'Room round the tyres', kind: 'num', get: (b) => b.archHalf - b.wheelR, set: (b, v) => { const d = v - (b.archHalf - b.wheelR); b.archHalf += d; b.arch += d; }, range: () => [0.03, 0.3, 0.005], note: 'Tight openings for a road car, big ones for an off-roader.' },
      num('sill', 'Sill (bottom of the sides)', 0.1, 1, 0.005, { note: 'Only the lower edge of the body; Ride height lifts the lot.' }),
    ] },
    { group: 'Extras', items: [
      { key: 'cladding', label: 'Black cladding', kind: 'bool', get: (b) => !!b.cladding, set: (b, v) => (v ? (b.cladding = true) : delete b.cladding) },
      { key: 'roofRails', label: 'Roof rails', kind: 'bool', get: (b) => !!b.roofRails, set: (b, v) => (v ? (b.roofRails = true) : delete b.roofRails) },
      { key: 'spare', label: 'Spare wheel on the back', kind: 'bool', get: (b) => !!b.spare, set: (b, v) => (v ? (b.spare = true) : delete b.spare) },
    ] },
  ];
  VD.control = (key) => { for (const g of VD.BODY_CONTROLS) for (const c of g.items) if (c.key === key) return c; return null; };

  // Change one body control; returns the new body (the old one is left alone).
  VD.editBody = function (body, key, value) {
    const c = VD.control(key);
    if (!c || !body) return body;
    const before = clone(body), mid = clone(body);
    c.set(mid, value);
    const fin = constrain(clone(mid));
    // pillars in mid still belong to the greenhouse they came from: the old one when this control
    // only moved an edge, mid's own otherwise (clamps can still move an edge)
    remap(fin, c.remap ? before : mid, fin);
    seatsIn(fin); // the remap moves the seats with the windscreen: keep them in the cabin
    return fin;
  };
  // Body styles: one click sets the nose or the tail to a familiar shape, scaled to the car.
  const sc = (b) => b.len / 4.3;
  VD.FRONT_STYLES = [
    ['compact', 'Short nose', (b) => ({ bonnet: 1.3 * sc(b), lean: 0.78 * sc(b) })],
    ['sedan', 'Saloon', (b) => ({ bonnet: 1.5 * sc(b), lean: 0.76 * sc(b) })],
    ['long', 'Long bonnet', (b) => ({ bonnet: 1.95 * sc(b), lean: 0.7 * sc(b) })],
    ['upright', 'Upright', (b) => ({ bonnet: 1.4 * sc(b), lean: 0.12 })],
    ['mpv', 'Cab forward', (b) => ({ bonnet: 0.85 * sc(b), lean: 0.6 * sc(b) })],
    ['flat', 'Flat front', () => ({ bonnet: 0.06, lean: 0.17 })],
  ];
  VD.REAR_STYLES = [
    ['hatch', 'Hatchback', (b) => ({ trunk: false, quarter: false, deck: 0.13 * sc(b), rlean: 0.32 * sc(b) })],
    ['notch', 'Saloon boot', (b) => ({ trunk: true, quarter: false, deck: 0.95 * sc(b), rlean: 0.58 * sc(b) })],
    ['fast', 'Fastback', (b) => ({ trunk: true, quarter: false, deck: 0.5 * sc(b), rlean: 0.75 * sc(b) })],
    ['wagon', 'Estate', (b) => ({ trunk: false, quarter: true, deck: 0.12 * sc(b), rlean: 0.1 })],
    ['box', 'Square back', () => ({ trunk: false, quarter: true, deck: 0.04, rlean: 0 })],
    // an upright cab back and a long low deck, with the Pickup bed fitted part on it
    ['pickup', 'Pickup', (b) => ({ trunk: true, quarter: false, deck: 1.6 * sc(b), rlean: 0.04 }), 'bed'],
  ];
  // apply a style: its values in order (the deck before the lean, the bonnet before the lean)
  VD.applyStyle = function (body, list, id) {
    const st = list.find((s) => s[0] === id);
    if (!st || !body) return body;
    let b = body;
    const vals = st[2](body);
    for (const k in vals) b = VD.editBody(b, k, vals[k]);
    return b;
  };
  // apply a style to a whole design: a style that comes with a fitted part (the pickup's bed) adds
  // it, and the other tail styles take it away again. Returns {body, parts}.
  VD.applyStyleToDesign = function (vd, list, id) {
    const st = list.find((s) => s[0] === id), body = VD.applyStyle(vd.body, list, id);
    let parts = vd.parts || [];
    const owned = list.map((s) => s[3]).filter(Boolean);
    if (st && owned.length) {
      parts = parts.filter((p) => !(p.kind === 'fit' && owned.includes(p.fit) && p.fit !== st[3]));
      if (st[3] && !parts.some((p) => p.kind === 'fit' && p.fit === st[3])) parts = [...parts, VD.newFit(vd, st[3])];
    }
    return { body, parts };
  };
  // a fresh copy of a built-in type's measurements, ready to edit
  VD.bodyFromType = function (typeId) {
    const S = MB.vehicles && MB.vehicles.get(typeId);
    if (!S) return null;
    const b = clone(S);
    delete b.id; delete b.name;
    b.from = typeId;
    return b;
  };

  // ---- the design records -------------------------------------------------------------------------
  VD.list = () => D.list(PATH);
  VD.get = (id) => D.get(PATH, id);
  // overall size: {len (z), wid (x), hgt (y)} over the body and every part
  VD.measure = function (vd) {
    let x1 = 0.3, y1 = 0.3, z0 = -0.3, z1 = 0.3;
    if (vd.body) { x1 = vd.body.wid / 2; y1 = vd.body.hgt; z0 = -vd.body.len / 2; z1 = vd.body.len / 2; }
    for (const part of vd.parts || []) {
      if (part.hidden) continue;
      const b = VD.partBounds(part, { body: vd.body });
      if (!isFinite(b.x0)) continue;
      x1 = Math.max(x1, b.x1, -b.x0); y1 = Math.max(y1, b.y1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1);
    }
    return { len: r3(z1 - z0), wid: r3(x1 * 2), hgt: r3(y1), z0: r3(z0), z1: r3(z1) };
  };
  VD.newPartId = (vd) => { let id; do id = 'p' + Math.random().toString(36).slice(2, 7); while ((vd.parts || []).some((p) => p.id === id)); return id; };
  // a new design: from a built-in type's body, or blank (parts only, a plain block to start)
  VD.fresh = function (typeId) {
    const body = typeId ? VD.bodyFromType(typeId) : null;
    const S = typeId && MB.vehicles.get(typeId);
    return {
      id: D.uid('vd', PATH), name: S ? 'My ' + S.name.toLowerCase() : 'New vehicle', base: typeId || null,
      paint: (S && S.paint) || VD.DEFAULT_PAINT, body,
      parts: body ? [] : [
        { id: 'p_body', kind: 'box', role: 'paint', pos: [0, 0.6, 0], size: [0.85, 0.35, 2], rot: [0, 0, 0], mirror: false },
        { id: 'p_wf', kind: 'wheel', role: 'tyre', pos: [0.84, 0.32, 1.3], size: [0.32, 0.2], rot: [0, 0, 0], mirror: true },
        { id: 'p_wr', kind: 'wheel', role: 'tyre', pos: [0.84, 0.32, -1.3], size: [0.32, 0.2], rot: [0, 0, 0], mirror: true },
      ],
    };
  };
  // a new fitted part (vehicle-fits.js) of a type
  VD.newFit = (vd, fitId) => MB.vehicleFits.part(VD.newPartId(vd), fitId);
  // a new free part of a kind, sized to suit and set on top of the body near the middle
  VD.newPart = function (vd, kind, role) {
    const top = vd.body ? vd.body.hgt : 1;
    const base = { id: VD.newPartId(vd), kind, role: role || (kind === 'wheel' ? 'tyre' : 'trim'), rot: [0, 0, 0], mirror: false };
    if (kind === 'wheel') return Object.assign(base, { pos: [vd.body ? vd.body.wid / 2 - 0.02 : 0.85, 0.32, 0], size: [0.32, 0.2], mirror: true });
    if (kind === 'cyl') return Object.assign(base, { pos: [0, top + 0.15, 0], size: [0.05, 0.4, 0.05], rot: [0, 0, 90] });
    if (kind === 'dome') return Object.assign(base, { pos: [0, top, 0], size: [0.3, 0.12, 0.4] });
    if (kind === 'wedge') return Object.assign(base, { pos: [0, top + 0.08, 0.3], size: [0.3, 0.08, 0.3] });
    return Object.assign(base, { pos: [0, top + 0.05, 0], size: [0.5, 0.05, 0.6] });
  };

  // As a placeable for the Objects tool: {id: 'vdesign:<id>', name, len, w, h, vehicleDesign: <id>}
  VD.asset = function (aid) {
    const id = aid.indexOf(VD.PREFIX) === 0 ? aid.slice(VD.PREFIX.length) : aid;
    const vd = VD.get(id);
    if (!vd) return null;
    const m = VD.measure(vd);
    return { id: VD.PREFIX + id, name: vd.name || 'Vehicle', len: m.len, w: m.wid + 0.3, h: m.hgt, replaces: [], vehicleDesign: id, paint: vd.paint || VD.DEFAULT_PAINT, twoTone: !!(vd.body && vd.body.twoTone) };
  };
  VD.placeable = () => VD.list().map((vd) => VD.asset(VD.PREFIX + vd.id));
})();
