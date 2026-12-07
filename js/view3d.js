// Live 3D preview (three.js): the same world as the 2D map, rebuilt piece by piece as it changes.
// Plain flat shading: graded ground, water, road ribbons with bridges, rail, extruded buildings
// with roofs and instanced windows, instanced trees. Map X/Y (east/north) become three X / -Z,
// and height is three Y.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, Rail = MB.rail, V = MB.view, B = MB.buildings, Tn = MB.terrain, Tr = MB.trees, TG = MB.treegen, ui = MB.ui;
  const h = U.h;
  const V3 = (MB.view3d = { mode: 'off', ready: false, flying: false, stats: { fps: 0, tris: 0, buildMs: 0 } });
  const CHUNK = 256; // meters, for buildings and trees
  const TCH = 64; // terrain samples per ground chunk side
  let THREE = null, renderer, scene, camera, host, hud, raf = 0;
  const groups = {};
  const dirty = { ground: true, groundAll: true, water: true, waterDepth: true, roads: true, rail: true, buildings: true, trees: true };
  const cam = { px: 0, py: 60, pz: 0, yaw: 0, pitch: -0.6, dist: 260 }; // pivot (three coords), look angles, distance
  const keys = new Set();
  let hover = false, lastTerrainEdit = 0;

  const hex = (c) => parseInt(c.slice(1), 16);
  const rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  const shadeRgb = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
  // three.js treats vertex colours as linear; convert so they match the 2D map's colours.
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const col = (c) => {
    const a = typeof c === 'number' ? rgb(c) : typeof c === 'string' ? rgb(hex(c)) : c;
    return [lin(a[0]), lin(a[1]), lin(a[2])];
  };

  // ---- geometry builder ----------------------------------------------------------------------
  // Collects triangles with a colour per face (and optionally a building index for picking).
  class Geo {
    constructor(withIds, withUv) {
      this.pos = [];
      this.col = [];
      this.ids = withIds ? [] : null;
      this.uv = withUv ? [] : null;
      this.id = 0;
    }
    // ua, ub, uc: optional [u, v] per corner into the pattern sheet; without them the face is plain.
    tri(a, b, c, k, ua, ub, uc) {
      this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      this.col.push(k[0], k[1], k[2], k[0], k[1], k[2], k[0], k[1], k[2]);
      if (this.ids) this.ids.push(this.id, this.id, this.id);
      if (this.uv) {
        if (ua) this.uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
        else this.uv.push(0.5, PLAIN_V, 0.5, PLAIN_V, 0.5, PLAIN_V);
      }
    }
    quadT(a, b, c, d, k, ua, ub, uc, ud) {
      this.tri(a, b, c, k, ua, ub, uc);
      this.tri(a, c, d, k, ua, uc, ud);
    }
    quad(a, b, c, d, k) {
      this.tri(a, b, c, k);
      this.tri(a, c, d, k);
    }
    // A box from a centre, half sizes and a rotation about the vertical axis.
    box(cx, cy, cz, hx, hy, hz, ang, k) {
      const cs = Math.cos(ang || 0), sn = Math.sin(ang || 0);
      const p = (x, y, z) => [cx + x * cs - z * sn, cy + y, cz + x * sn + z * cs];
      const v = [p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, -hy, hz), p(-hx, -hy, hz), p(-hx, hy, -hz), p(hx, hy, -hz), p(hx, hy, hz), p(-hx, hy, hz)];
      this.quad(v[4], v[7], v[6], v[5], k);
      this.quad(v[0], v[1], v[2], v[3], k);
      this.quad(v[0], v[4], v[5], v[1], k);
      this.quad(v[1], v[5], v[6], v[2], k);
      this.quad(v[2], v[6], v[7], v[3], k);
      this.quad(v[3], v[7], v[4], v[0], k);
    }
    get count() {
      return this.pos.length / 9;
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      if (this.ids) {
        const n = this.ids.length, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const id = this.ids[i];
          a[i * 3] = (id & 255) / 255;
          a[i * 3 + 1] = ((id >> 8) & 255) / 255;
          a[i * 3 + 2] = ((id >> 16) & 255) / 255;
        }
        g.setAttribute('bid', new THREE.BufferAttribute(a, 3));
      }
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return g;
    }
  }
  const w3 = (x, y, z) => [x, z, -y]; // map point + height -> three position
  function clear(group) {
    for (const c of group.children.slice()) {
      group.remove(c);
      if (c.geometry) c.geometry.dispose();
    }
  }

  // ---- ground --------------------------------------------------------------------------------

  const groundChunks = new Map(); // "ci,cj" -> {mesh, sum}
  const tmpCol = [0, 0, 0];
  function groundColor(above, slope, out) {
    if (above < 0) {
      const t = Math.min(1, -above / 10);
      out[0] = 0.62 - 0.3 * t;
      out[1] = 0.58 - 0.26 * t;
      out[2] = 0.44 - 0.14 * t;
    } else {
      Tn.color(above, tmpCol);
      out[0] = tmpCol[0] / 255;
      out[1] = tmpCol[1] / 255;
      out[2] = tmpCol[2] / 255;
      if (slope > 0.55) {
        const t = Math.min(1, (slope - 0.55) / 0.5); // steep ground shows rock
        out[0] += (0.47 - out[0]) * t;
        out[1] += (0.45 - out[1]) * t;
        out[2] += (0.43 - out[2]) * t;
      }
    }
    out[0] = lin(out[0]);
    out[1] = lin(out[1]);
    out[2] = lin(out[2]);
    return out;
  }
  function buildGroundChunk(ci, cj, Gd) {
    const N = Tn.N, m = Tn.meta(), c = m.sampleMeters, st = Tn.MESH_STEP, n = TCH / st + 1, sea = m.seaLevel;
    const pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), out = [0, 0, 0];
    let sum = 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const gi = Math.min(N - 1, ci * TCH + i * st), gj = Math.min(N - 1, cj * TCH + j * st), o = gj * N + gi, z = Gd[o];
        const q = (j * n + i) * 3;
        pos[q] = m.originX + gi * c;
        pos[q + 1] = z;
        pos[q + 2] = -(m.originY + gj * c);
        const zx = Gd[gj * N + Math.min(N - 1, gi + st)], zy = Gd[Math.min(N - 1, gj + st) * N + gi];
        groundColor(z - sea, Math.hypot(zx - z, zy - z) / (c * st), out);
        colr[q] = out[0];
        colr[q + 1] = out[1];
        colr[q + 2] = out[2];
        sum += z;
      }
    }
    return { pos, colr, sum, n };
  }
  let groundIndex = null;
  function rebuildGround(box) {
    if (!Tn.exists()) {
      for (const ch of groundChunks.values()) {
        groups.ground.remove(ch.mesh);
        ch.mesh.geometry.dispose();
      }
      groundChunks.clear();
      if (!groups.flat) {
        const g = new THREE.PlaneGeometry(6000, 6000);
        g.rotateX(-Math.PI / 2);
        groups.flat = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(...col([96 / 255, 128 / 255, 78 / 255])) }));
        groups.flat.position.y = Tn.BASE - 0.05;
        scene.add(groups.flat);
      }
      groups.flat.visible = true;
      return;
    }
    if (groups.flat) groups.flat.visible = false;
    const Gd = Tn.graded(), N = Tn.N, m = Tn.meta(), c = m.sampleMeters, per = (N - 1) / TCH;
    let c0 = 0, r0 = 0, c1 = per - 1, r1 = per - 1;
    if (box) {
      c0 = U.clamp(Math.floor((box[0] - m.originX) / c / TCH), 0, per - 1);
      r0 = U.clamp(Math.floor((box[1] - m.originY) / c / TCH), 0, per - 1);
      c1 = U.clamp(Math.floor((box[2] - m.originX) / c / TCH), 0, per - 1);
      r1 = U.clamp(Math.floor((box[3] - m.originY) / c / TCH), 0, per - 1);
    }
    if (!groundIndex) {
      const n = TCH / Tn.MESH_STEP + 1, idx = [];
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = j * n + i, b = a + 1, d = a + n, e = d + 1;
        idx.push(a, b, e, a, e, d);
      }
      groundIndex = idx;
    }
    for (let cj = r0; cj <= r1; cj++) {
      for (let ci = c0; ci <= c1; ci++) {
        const key = ci + ',' + cj, data = buildGroundChunk(ci, cj, Gd);
        let ch = groundChunks.get(key);
        if (ch && ch.sum === data.sum && ch.cell === c && ch.sea === m.seaLevel) continue;
        if (!ch) {
          const g = new THREE.BufferGeometry();
          g.setIndex(groundIndex);
          ch = { mesh: new THREE.Mesh(g, mats.ground) };
          groups.ground.add(ch.mesh);
          groundChunks.set(key, ch);
        }
        const g = ch.mesh.geometry, pa = g.getAttribute('position');
        if (pa) {
          // reuse the GPU buffers: a brush stroke rebuilds chunks many times a second
          pa.array.set(data.pos);
          pa.needsUpdate = true;
          const ca = g.getAttribute('color');
          ca.array.set(data.colr);
          ca.needsUpdate = true;
        } else {
          g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3));
          g.setAttribute('color', new THREE.BufferAttribute(data.colr, 3));
        }
        g.computeBoundingSphere();
        Object.assign(ch, { sum: data.sum, cell: c, sea: m.seaLevel });
      }
    }
  }

  function rebuildWater() {
    clear(groups.water);
    if (!Tn.exists()) return;
    const e = Tn.extent(), sea = Tn.seaLevel(), size = (e[2] - e[0]) * 3;
    const g = new THREE.PlaneGeometry(size, size);
    g.rotateX(-Math.PI / 2);
    const plane = new THREE.Mesh(g, waterMat(sea));
    plane.position.set((e[0] + e[2]) / 2, sea, -(e[1] + e[3]) / 2);
    groups.water.add(plane);
    for (const w of D.list('water')) {
      const level = Tn.waterLevel(w);
      if (level <= sea + 0.01) continue; // the sea plane already covers it
      const shape = new THREE.Shape(w.polygon.map((p) => new THREE.Vector2(p[0], p[1])));
      for (const hole of w.holes || []) shape.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(p[0], p[1]))));
      const sg = new THREE.ShapeGeometry(shape);
      sg.rotateX(-Math.PI / 2); // (x, y, 0) -> (x, 0, -y)
      const mesh = new THREE.Mesh(sg, waterMat(level));
      mesh.position.y = level;
      groups.water.add(mesh);
    }
  }

  // ---- roads and rail ------------------------------------------------------------------------

  const SURF = { asphalt: 0x4a4d55, dirt: 0x8a7350, concrete: 0x8d9096, cobblestone: 0x6f6a66 };
  // Frames along a profile: position plus the unit vector pointing left of travel.
  function frames(prof) {
    const out = [];
    for (let i = 0; i < prof.length; i++) {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      out.push({ x: prof[i].x, y: prof[i].y, z: prof[i].z, s: prof[i].s, bridge: prof[i].bridge, nx: -(b.y - a.y) / l, ny: (b.x - a.x) / l });
    }
    return out;
  }
  // A ribbon between two sideways offsets (meters left of the centre line), dz above the profile.
  function strip(geo, fr, o0, o1, dz, k, keep) {
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if (keep && !keep(a, b)) continue;
      geo.quad(w3(a.x + a.nx * o0, a.y + a.ny * o0, a.z + dz), w3(b.x + b.nx * o0, b.y + b.ny * o0, b.z + dz), w3(b.x + b.nx * o1, b.y + b.ny * o1, b.z + dz), w3(a.x + a.nx * o1, a.y + a.ny * o1, a.z + dz), k);
    }
  }
  // A vertical face along one side of a ribbon, from dz0 up to dz1.
  function side(geo, fr, o, dz0, dz1, k, keep) {
    for (let i = 0; i < fr.length - 1; i++) {
      const a = fr[i], b = fr[i + 1];
      if (keep && !keep(a, b)) continue;
      geo.quad(w3(a.x + a.nx * o, a.y + a.ny * o, a.z + dz0), w3(b.x + b.nx * o, b.y + b.ny * o, b.z + dz0), w3(b.x + b.nx * o, b.y + b.ny * o, b.z + dz1), w3(a.x + a.nx * o, a.y + a.ny * o, a.z + dz1), k);
    }
  }
  // Deck sides, underside and piers for the stretch of a ribbon that `over(a, b)` picks.
  function deck(geo, fr, half, thick, k, over, groundFn) {
    side(geo, fr, half, -thick, 0.05, k, over);
    side(geo, fr, -half, -thick, 0.05, k, over);
    strip(geo, fr, -half, half, -thick, k, over);
    let next = 0;
    for (let i = 1; i < fr.length - 1; i++) {
      const f = fr[i];
      if (!over(f, fr[i + 1]) || f.s < next) continue;
      next = f.s + 22;
      const ground = groundFn(f.x, f.y), top = f.z - thick;
      if (top - ground < 0.8) continue;
      geo.box(f.x, (top + ground) / 2 - 0.5, -f.y, Math.max(0.6, half * 0.55), (top - ground) / 2 + 0.5, 0.7, Math.atan2(-f.ny, f.nx), k);
    }
  }
  // Where a road simply carries on into one other segment, both ends share one cross-section
  // line, so roadway and sidewalks meet at a bend without a wedge-shaped gap or overlap.
  function joinEnds(fr, seg) {
    for (const [nodeId, i] of [[seg.from, 0], [seg.to, fr.length - 1]]) {
      const at = R.segsAt(nodeId);
      if (at.length !== 2) continue;
      const other = at.find((s) => s.id !== seg.id);
      if (!other) continue;
      const op = R.geo(other).poly, f = fr[i];
      const q = other.from === nodeId ? [op[0], op[1]] : [op[op.length - 1], op[op.length - 2]];
      let ax = q[1][0] - q[0][0], ay = q[1][1] - q[0][1];
      const al = Math.hypot(ax, ay);
      if (al < 1e-6) continue;
      ax /= al; ay /= al;
      // this segment's direction of travel at the end, from the same fine outline the other
      // segment is measured on, so both sides work out the very same line
      const mp = R.geo(seg).poly, m0 = i ? mp[mp.length - 2] : mp[0], m1 = i ? mp[mp.length - 1] : mp[1];
      let tx = m1[0] - m0[0], ty = m1[1] - m0[1];
      const tl = Math.hypot(tx, ty);
      if (tl < 1e-6) continue;
      tx /= tl; ty /= tl;
      let ux = i ? tx + ax : tx - ax, uy = i ? ty + ay : ty - ay;
      const ul = Math.hypot(ux, uy);
      if (ul < 0.6) continue; // a hairpin: leave both ends square
      ux /= ul; uy /= ul;
      const k = 1 / Math.max(0.5, ux * tx + uy * ty);
      f.nx = -uy * k;
      f.ny = ux * k;
    }
  }
  // Frames with extra ones every `step` metres within `near` metres of either end.
  function dense(fr, step, near) {
    const out = [], len = fr[fr.length - 1].s;
    for (let i = 0; i < fr.length; i++) {
      out.push(fr[i]);
      if (i === fr.length - 1) break;
      const a = fr[i], b = fr[i + 1];
      if (a.s > near && len - b.s > near) continue;
      const k = Math.ceil((b.s - a.s) / step);
      for (let j = 1; j < k; j++) out.push(mix(a, b, j / k));
    }
    return out;
  }
  const mix = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, s: a.s + (b.s - a.s) * u, bridge: a.bridge, nx: a.nx + (b.nx - a.nx) * u, ny: a.ny + (b.ny - a.ny) * u });
  function frameAt(fr, s) {
    let i = 0;
    while (i < fr.length - 2 && fr[i + 1].s < s) i++;
    const a = fr[i], b = fr[i + 1], f = mix(a, b, Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))));
    const l = Math.hypot(f.nx, f.ny) || 1;
    f.nx /= l; f.ny /= l;
    return f;
  }
  function rebuildRoads() {
    clear(groups.roads);
    const geo = new Geo();
    const walk = col(0xa9adb3), yellow = col(0xd8b548), deckCol = col(0x8f9298), green = col(0x56704a), barrier = col(0x9a9da3), white = col(0xe6e6e0);
    let n = 0;
    // Every road's roadway, so kerbs stop exactly where they would cross another street.
    const segs = D.list(R.SEGS);
    const ways = segs.map((sg) => {
      const g = R.geo(sg), dm = R.dims(sg);
      return { id: sg.id, poly: g.poly, half: dm.roadway / 2, box: G.bbox(g.poly, dm.total / 2 + 1) };
    });
    const frOf = new Map();
    for (const [si, seg] of segs.entries()) {
      const t = R.type(seg), d = R.dims(seg, t), fr = frames(Tn.roadProfile(seg));
      joinEnds(fr, seg);
      frOf.set(seg.id, fr);
      const lift = 0.03 + (n++ % 7) * 0.004; // overlapping ribbons at a junction never share a plane
      const len = fr[fr.length - 1].s;
      strip(geo, fr, -d.roadway / 2, d.roadway / 2, lift, col(SURF[t.surface] || SURF.asphalt));
      // Paint and medians stop short of real junctions (three or more arms), not of plain joints.
      const trim = (nodeId) => {
        const others = R.segsAt(nodeId).filter((s) => s.id !== seg.id);
        return others.length >= 2 ? Math.max(...others.map((s) => R.dims(s).roadway / 2)) + 1.5 : 0;
      };
      const t0 = trim(seg.from), t1 = trim(seg.to);
      const mid = (a, b) => a.s >= t0 - 0.01 && b.s <= len - t1 + 0.01;
      if (t.sidewalk > 0) {
        // A piece of sidewalk is left out only where it would lie on another street's roadway.
        const me = ways[si], near = ways.filter((o) => o.id !== seg.id && G.boxOverlap(o.box, me.box));
        const fine = near.length ? dense(fr, 1, 22) : fr;
        for (const sgn of [1, -1]) {
          const off = sgn * (d.roadway / 2 + t.sidewalk / 2);
          const clear = (a, b) => {
            const x = (a.x + b.x) / 2 + ((a.nx + b.nx) / 2) * off, y = (a.y + b.y) / 2 + ((a.ny + b.ny) / 2) * off;
            for (const o of near) {
              if (x < o.box[0] || x > o.box[2] || y < o.box[1] || y > o.box[3]) continue;
              if (G.nearestOnPoly(o.poly, x, y).d < o.half + 0.1) return false;
            }
            return true;
          };
          strip(geo, fine, sgn > 0 ? d.roadway / 2 : -d.total / 2, sgn > 0 ? d.total / 2 : -d.roadway / 2, 0.17, walk, clear);
          side(geo, fine, (sgn * d.roadway) / 2, 0, 0.17, walk, clear);
        }
      }
      // Painted lines, the same ones the 2D map shows.
      const dashY = (a) => Math.floor(a.s / 4) % 3 !== 2 && mid(a, a), dashW = (a) => Math.floor(a.s / 4) % 3 === 0 && mid(a, a);
      const lw = t.laneWidth, pz = lift + 0.02;
      if (t.oneWay) {
        for (let i = 1; i < d.lanes; i++) strip(geo, fr, (-d.lanes / 2 + i) * lw - 0.08, (-d.lanes / 2 + i) * lw + 0.08, pz, white, dashW);
      } else {
        if (t.median > 0 && d.lanes >= 2) {
          strip(geo, fr, -t.median / 2, t.median / 2, 0.2, t.divided ? barrier : green, mid);
          side(geo, fr, t.median / 2, 0, 0.2, barrier, mid);
          side(geo, fr, -t.median / 2, 0, 0.2, barrier, mid);
        } else if (d.lanes >= 2 && t.centerLine && t.centerLine !== 'none') {
          if (t.centerLine === 'double') {
            strip(geo, fr, 0.1, 0.24, pz, yellow, mid);
            strip(geo, fr, -0.24, -0.1, pz, yellow, mid);
          } else strip(geo, fr, -0.08, 0.08, pz, yellow, t.centerLine === 'dashed' ? dashY : mid);
        }
        const perSide = Math.max(1, Math.floor(d.lanes / 2));
        for (let i = 1; i < perSide; i++) {
          for (const sgn of [1, -1]) {
            const o = sgn * ((t.median || 0) / 2 + i * lw);
            strip(geo, fr, o - 0.08, o + 0.08, pz, white, dashW);
          }
        }
      }
      if (fr.some((f) => f.bridge)) deck(geo, fr, d.total / 2, 0.9, deckCol, (a, b) => a.bridge || b.bridge, Tn.heightAt);
    }
    // Hand-painted markings: crosswalks, stop lines, turn arrows and parking bays.
    const MK = MB.markings;
    for (const m of MK ? D.list(MK.MARKS) : []) {
      const seg = R.seg(m.segment), fr = seg && frOf.get(seg.id);
      if (!fr) continue;
      const t = R.type(seg), d = R.dims(seg, t), half = d.roadway / 2, len = fr[fr.length - 1].s;
      // A point on the road: s metres along it, off metres left of the centre line.
      const P = (s, off) => {
        const f = frameAt(fr, Math.max(0, Math.min(len, s)));
        return w3(f.x + f.nx * off, f.y + f.ny * off, f.z + 0.085);
      };
      const rect = (s0, s1, o0, o1) => geo.quad(P(s0, o0), P(s1, o0), P(s1, o1), P(s0, o1), white);
      if (m.kind === 'crosswalk') {
        const s = m.at * len;
        for (let o = -half; o < half - 0.2; o += 1.1) rect(s - 1.5, s + 1.5, o, Math.min(half, o + 0.55));
      } else if (m.kind === 'stop-line') {
        const s = m.at * len;
        const a = t.oneWay ? -half : m.dir === 1 ? -half : (t.median || 0) / 2;
        const b = t.oneWay ? half : m.dir === 1 ? -(t.median || 0) / 2 : half;
        rect(s - 0.25, s + 0.25, a, b);
      } else if (m.kind === 'arrow') {
        const lane = R.lanes(seg).find((l) => l.dir === m.dir && l.index === m.lane);
        if (!lane) continue;
        const s = m.at * len, dir = m.dir;
        // local axes as in the 2D drawing: a = metres ahead, b = metres to the driver's left
        const Q = (a, b) => P(s + a * dir, lane.offset + b * dir);
        const bar = (a0, a1, b0, b1) => geo.quad(Q(a0, b0), Q(a1, b0), Q(a1, b1), Q(a0, b1), white);
        for (const part of (m.arrow || 'straight').split('-')) {
          if (part === 'straight') {
            bar(-1.8, 1.2, -0.14, 0.14);
            geo.tri(Q(2, 0), Q(1.1, 0.45), Q(1.1, -0.45), white);
          } else {
            const sd = part === 'left' ? 1 : -1;
            bar(-1.8, 0.6, -0.14, 0.14);
            bar(0.46, 0.74, 0, 0.6 * sd);
            geo.tri(Q(0.6, 1.4 * sd), Q(1.05, 0.5 * sd), Q(0.15, 0.5 * sd), white);
          }
        }
      } else if (m.kind === 'parking') {
        const s0 = Math.min(m.from, m.to) * len, s1 = Math.max(m.from, m.to) * len;
        const k = Math.max(1, Math.round((s1 - s0) / 6)), o0 = m.side * half, o1 = m.side * (half - 2.3);
        for (let i = 0; i <= k; i++) {
          const s = s0 + ((s1 - s0) * i) / k;
          rect(s - 0.07, s + 0.07, o0, o1);
        }
        const steps = Math.max(1, Math.ceil((s1 - s0) / 2));
        for (let i = 0; i < steps; i++) rect(s0 + ((s1 - s0) * i) / steps, s0 + ((s1 - s0) * (i + 1)) / steps, o1 - 0.07, o1 + 0.07);
      }
    }
    // Pedestrian paths: a ribbon at the path's width laid on the ground.
    for (const f of D.list('footpaths')) {
      if (f.points.length < 2) continue;
      const cum = G.cum(f.points), len = cum[cum.length - 1];
      if (len < 0.5) continue;
      // Every corner is kept, with extra samples between so the ribbon follows the ground.
      const stops = [];
      for (let i = 0; i < f.points.length - 1; i++) {
        const k = Math.max(1, Math.ceil((cum[i + 1] - cum[i]) / 3));
        for (let j = 0; j < k; j++) stops.push(cum[i] + ((cum[i + 1] - cum[i]) * j) / k);
      }
      stops.push(len);
      const prof = stops.map((s) => {
        const p = G.polyAt(f.points, cum, s);
        return { x: p.x, y: p.y, z: Tn.groundAt(p.x, p.y), s };
      });
      const half = MB.paths.width(f) / 2;
      strip(geo, frames(prof), -half, half, 0.07 + (n++ % 5) * 0.004, col(SURF[MB.paths.type(f).surface] || SURF.concrete));
    }
    // Roundabouts: a raised grass island with a kerb, and a small kerbed island parting each two-way arm.
    const RB = MB.roundabouts;
    for (const rb of RB ? D.list(RB.RBS) : []) {
      const sh = RB.shape(rb), ring = RB.ringSegs(rb);
      // The island follows the ring round a slope: each point of its rim sits at the height of
      // the ring road beside it.
      const prof = [];
      for (const s of ring) for (const p of Tn.roadProfile(s)) prof.push({ a: Math.atan2(p.y - rb.y, p.x - rb.x), z: p.z });
      prof.sort((p, q) => p.a - q.a);
      const rimZ = (a) => {
        if (!prof.length) return Tn.groundAt(rb.x + Math.cos(a) * sh.island, rb.y + Math.sin(a) * sh.island);
        if (a > Math.PI) a -= Math.PI * 2;
        let i = prof.findIndex((p) => p.a >= a);
        const hi = prof[i < 0 ? 0 : i], lo = prof[(i < 0 ? prof.length : i) - 1] || prof[prof.length - 1];
        let span = hi.a - lo.a, off = a - lo.a;
        if (span <= 0) span += Math.PI * 2;
        if (off < 0) off += Math.PI * 2;
        return lo.z + (hi.z - lo.z) * Math.min(1, off / span);
      };
      const mini = sh.size.id === 'mini', up = mini ? 0.1 : 0.28, N = 40;
      const rim = [];
      let zSum = 0;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2, zz = rimZ(a);
        zSum += zz;
        rim.push({ x: rb.x + Math.cos(a) * sh.island, y: rb.y + Math.sin(a) * sh.island, z: zz });
      }
      const z = zSum / N;
      const c = w3(rb.x, rb.y, z + 0.04 + up + (mini ? 0.08 : 0.5)); // gently domed
      for (let i = 0; i < N; i++) {
        const p0 = rim[i], p1 = rim[(i + 1) % N], t0 = p0.z + 0.04 + up, t1 = p1.z + 0.04 + up;
        geo.tri(c, w3(p0.x, p0.y, t0), w3(p1.x, p1.y, t1), green);
        geo.tri(c, w3(p1.x, p1.y, t1), w3(p0.x, p0.y, t0), green);
        geo.quad(w3(p0.x, p0.y, p0.z - 0.4), w3(p1.x, p1.y, p1.z - 0.4), w3(p1.x, p1.y, t1), w3(p0.x, p0.y, t0), barrier);
        geo.quad(w3(p1.x, p1.y, p1.z - 0.4), w3(p0.x, p0.y, p0.z - 0.4), w3(p0.x, p0.y, t0), w3(p1.x, p1.y, t1), barrier);
      }
      for (const arm of RB.arms(rb)) {
        if (!arm.twoWay) continue;
        const az = rimZ(arm.angle < 0 ? arm.angle + Math.PI * 2 : arm.angle);
        const t = RB.splitter(rb, arm).map((p) => w3(p[0], p[1], az + 0.2));
        geo.tri(t[0], t[1], t[2], barrier);
        geo.tri(t[2], t[1], t[0], barrier);
      }
    }
    if (geo.count) groups.roads.add(new THREE.Mesh(geo.build(), mats.flat));
    V3.stats.roadTris = geo.count;
  }

  function rebuildRail() {
    clear(groups.rail);
    const geo = new Geo();
    const ballast = col(0x6b6257), steel = col(0x2c2f34), concrete = col(0x9a9da3), dark = col(0x15171a);
    for (const seg of D.list(Rail.SEGS)) {
      if (seg.grade === 'underground') continue;
      const type = Rail.type(seg.railType), fr = frames(Tn.railProfile(seg)), half = type.width / 2;
      const street = seg.grade === 'street';
      if (!street) strip(geo, fr, -half, half, 0.1, seg.grade === 'elevated' ? concrete : ballast);
      for (const o of [-0.72, 0.72]) strip(geo, fr, o - 0.07, o + 0.07, street ? 0.06 : 0.28, steel);
      strip(geo, fr, -0.2, 0.2, street ? 0.05 : 0.12, col(Rail.colorOf(seg)));
      if (seg.grade === 'elevated') deck(geo, fr, half + 0.6, 1.1, concrete, () => true, Tn.groundAt);
    }
    // portals where a tunnel surfaces
    for (const node of D.list(Rail.NODES)) {
      const segs = Rail.segsAt(node.id);
      if (!segs.some((s) => s.grade === 'underground') || !segs.some((s) => s.grade !== 'underground')) continue;
      const open = segs.find((s) => s.grade !== 'underground'), g = Rail.geo(open).poly;
      const a = open.from === node.id ? g[0] : g[g.length - 1], b = open.from === node.id ? g[1] : g[g.length - 2];
      const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), z = Tn.groundAt(node.x, node.y);
      geo.box(node.x, z + 2.6, -node.y, 0.8, 3, 4.2, ang, concrete);
      geo.box(node.x + Math.cos(ang) * 0.5, z + 2.2, -node.y + Math.sin(ang) * 0.5, 0.5, 2.2, 3, ang, dark);
    }
    for (const st of D.list('rail.stations')) {
      const p = Rail.stationPos(st), seg = Rail.seg(st.segment);
      if (!p || !seg || seg.grade === 'underground') continue;
      const prof = Tn.railProfile(seg);
      const near = prof.reduce((best, q) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? q : best));
      const ang = Math.atan2(-p.ty, p.tx), nx = -p.ty, ny = p.tx, off = Rail.type(seg.railType).width / 2 + 2.2, lineCol = col(Rail.colorOf(seg));
      for (const sgn of [1, -1]) {
        const cx = p.x + nx * off * sgn, cy = p.y + ny * off * sgn;
        geo.box(cx, near.z + 0.5, -cy, 30, 0.5, 1.8, ang, concrete);
        geo.box(cx, near.z + 3.6, -cy, 22, 0.12, 2, ang, lineCol);
        for (const k of [-18, -6, 6, 18]) geo.box(cx + p.tx * k, near.z + 2.3, -(cy + p.ty * k), 0.12, 1.3, 0.12, ang, steel);
      }
    }
    if (geo.count) groups.rail.add(new THREE.Mesh(geo.build(), mats.flat));
  }

  // ---- buildings -----------------------------------------------------------------------------

  const WINDOWS = {
    'double-hung-6over6': [1.0, 1.5, 3.0], 'double-hung-2over2': [1.0, 1.6, 3.0], 'double-hung-1over1': [1.0, 1.5, 3.0], casement: [0.9, 1.3, 2.8], picture: [1.9, 1.4, 3.6],
    bay: [1.7, 1.6, 4.2], storefront: [2.6, 2.3, 3.4], 'curtain-wall': [2.9, 2.9, 3.0], ribbon: [2.9, 1.2, 3.0], arched: [1.0, 1.9, 3.2], 'industrial-grid': [2.4, 2.0, 4.0], 'small-punched': [0.8, 0.9, 2.6],
  };
  const ccw = (poly) => (P.area(poly) < 0 ? poly.slice().reverse() : poly);

  // ---- siding and roofing patterns ------------------------------------------------------------
  // One tall sheet with a row per wall material and roof material, drawn in greys and multiplied
  // by the wall or roof colour. A row is 6.4 m wide (it repeats sideways) and one storey tall.
  // These are stand-ins that tell materials apart at a glance; the engine maps names to real ones.
  const SHEET_W = 256, ROW_H = 128, GUT = 8, PITCH = ROW_H + GUT * 2, TILE_M = 6.4;
  const SHEET_ROWS = ['plain', ...MB.defaults.vocab.wallMaterials, ...MB.defaults.vocab.roofMaterials];
  const SHEET_H = SHEET_ROWS.length * PITCH;
  const PLAIN_V = 1 - (GUT + ROW_H / 2) / SHEET_H;
  // [v at the bottom of the row, v at the top]
  const rowV = (name) => {
    const i = Math.max(0, SHEET_ROWS.indexOf(name));
    return [1 - (i * PITCH + GUT + ROW_H) / SHEET_H, 1 - (i * PITCH + GUT) / SHEET_H];
  };
  V3.sheetRows = SHEET_ROWS;
  function paintSheet() {
    const cv = document.createElement('canvas');
    cv.width = SHEET_W;
    cv.height = SHEET_H;
    const ctx = cv.getContext('2d');
    const W = SHEET_W, H = ROW_H, y0 = -GUT, y1 = H + GUT;
    const grey = (v) => {
      const n = Math.round(U.clamp(v, 0, 1) * 255);
      return 'rgb(' + n + ',' + n + ',' + n + ')';
    };
    const rect = (x, y, w, h, v) => {
      ctx.fillStyle = grey(v);
      ctx.fillRect(x, y, w, h);
    };
    // horizontal laps: a shadow line under each board
    const laps = (period, dark, soft) => {
      for (let y = Math.floor(y0 / period) * period; y < y1; y += period) {
        rect(0, y, W, 1.2, dark);
        if (soft) rect(0, y + 1.2, W, 1.2, soft);
      }
    };
    const speckle = (rng, count, lo, hi) => {
      for (let i = 0; i < count; i++) rect(Math.floor(rng() * W), y0 + Math.floor(rng() * (y1 - y0)), 1, 1, lo + rng() * (hi - lo));
    };
    // courses of blocks with staggered joints; each block gets its own tone
    const courses = (rng, ch, bw, jitter, lo, hi, joint) => {
      let row = 0;
      for (let y = Math.floor(y0 / ch) * ch; y < y1; y += ch, row++) {
        let x = -bw + ((Math.abs(Math.round(y / ch)) % 2) * bw) / 2;
        while (x < W) {
          const w = bw * (1 + (rng() - 0.5) * jitter);
          const tone = lo + rng() * (hi - lo);
          for (const dx of [0, W, -W]) rect(x + dx, y, w, ch, tone);
          if (joint != null) for (const dx of [0, W, -W]) rect(x + dx, y, 1, ch, joint);
          x += w;
        }
        if (joint != null) rect(0, y, W, 1, joint);
      }
    };
    const paint = {
      plain() {},
      clapboard() { laps(H / 20, 0.66, 0.9); },
      'vinyl-siding'() { laps(H / 26, 0.8, 0.94); },
      'fiber-cement'() { laps(H / 16, 0.72, 0.93); },
      'wood-siding'(rng) {
        for (let i = 0; i < 260; i++) rect(rng() * W, y0 + rng() * (y1 - y0), 6 + rng() * 22, 1, 0.9 + rng() * 0.07);
        laps(H / 12, 0.62, 0.86);
      },
      'board-and-batten'() {
        for (let x = 0; x < W; x += 16) {
          rect(x, y0, 3, y1 - y0, 0.9);
          rect(x - 1, y0, 1, y1 - y0, 0.62);
          rect(x + 3, y0, 1, y1 - y0, 0.7);
        }
      },
      shingle(rng) { courses(rng, H / 16, 9, 0.7, 0.86, 1, 0.66); },
      brick(rng) { courses(rng, H / 32, W / 24, 0, 0.8, 1, 0.7); },
      'brick-veneer'(rng) { courses(rng, H / 32, W / 24, 0, 0.9, 1, 0.74); },
      'painted-brick'(rng) { courses(rng, H / 32, W / 24, 0, 0.97, 1, 0.86); },
      stone(rng) { courses(rng, H / 8, 30, 0.9, 0.82, 1, 0.62); },
      fieldstone(rng) {
        rect(0, y0, W, y1 - y0, 0.62);
        for (let gy = y0; gy < y1; gy += 11) for (let gx = 0; gx < W; gx += 16) {
          const cx = gx + 8 + (rng() - 0.5) * 7, cy = gy + 5.5 + (rng() - 0.5) * 4, rx = 5.5 + rng() * 2.6, ry = 3.6 + rng() * 1.8;
          ctx.fillStyle = grey(0.82 + rng() * 0.18);
          for (const dx of [0, W, -W]) {
            ctx.beginPath();
            ctx.ellipse(cx + dx, cy, rx, ry, (rng() - 0.5) * 0.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      },
      stucco(rng) { speckle(rng, 2600, 0.88, 0.98); },
      adobe(rng) {
        speckle(rng, 2200, 0.86, 0.98);
        for (let y = y0; y < y1; y += H / 4) rect(0, y + rng() * 6, W, 2, 0.93);
      },
      concrete(rng) {
        speckle(rng, 900, 0.92, 0.99);
        rect(0, 0, W, 1.5, 0.74);
        for (let x = 0; x < W; x += W / 2) rect(x, y0, 1.5, y1 - y0, 0.74);
        for (let x = 16; x < W; x += 32) for (const y of [24, H - 24]) rect(x, y, 2, 2, 0.7);
      },
      glass() {
        for (let x = 0; x < W; x += 32) rect(x, y0, 2, y1 - y0, 0.68);
        rect(0, 0, W, 2, 0.68);
        rect(0, H / 2, W, 1, 0.8);
      },
      'metal-panel'() {
        for (let x = 0; x < W; x += 32) {
          rect(x, y0, 1.5, y1 - y0, 0.66);
          rect(x + 1.5, y0, 1.5, y1 - y0, 0.95);
        }
        rect(0, 0, W, 1, 0.78);
      },
      'corrugated-metal'() { for (let x = 0; x < W; x++) rect(x, y0, 1, y1 - y0, 0.84 + 0.16 * Math.sin((x / 4) * Math.PI * 2)); },
      log() {
        const lh = H / 8;
        for (let y = Math.floor(y0 / lh) * lh; y < y1; y += lh) for (let i = 0; i < lh; i++) rect(0, y + i, W, 1, 0.55 + 0.45 * Math.sin(((i + 0.5) / lh) * Math.PI));
      },
      'half-timber'(rng) {
        speckle(rng, 900, 0.93, 0.99);
        const beam = 0.3;
        rect(0, y0, W, GUT + 5, beam);
        rect(0, H - 5, W, GUT + 5, beam);
        for (let x = 0; x < W; x += 64) rect(x, y0, 5, y1 - y0, beam);
        ctx.strokeStyle = grey(beam);
        ctx.lineWidth = 4.5;
        for (let x = 0, i = 0; x < W; x += 64, i++) {
          if (i % 2) continue;
          ctx.beginPath();
          ctx.moveTo(x + 5, H - 5);
          ctx.lineTo(x + 64, 5);
          ctx.stroke();
        }
      },
      'asphalt-shingle'(rng) {
        speckle(rng, 3000, 0.84, 1);
        const ch = H / 16;
        for (let y = Math.floor(y0 / ch) * ch, row = 0; y < y1; y += ch, row++) {
          rect(0, y, W, 1.4, 0.62);
          for (let x = (row % 2) * 8; x < W; x += 16) rect(x, y, 1, ch * 0.6, 0.72);
        }
      },
      'standing-seam-metal'() {
        for (let x = 0; x < W; x += 16) {
          rect(x, y0, 1.5, y1 - y0, 0.6);
          rect(x + 1.5, y0, 1.5, y1 - y0, 0.97);
        }
      },
      slate(rng) { courses(rng, H / 16, W / 24, 0.15, 0.76, 1, 0.6); },
      'clay-tile'() {
        for (let x = 0; x < W; x++) rect(x, y0, 1, y1 - y0, 0.68 + 0.32 * Math.abs(Math.sin((x / 8) * Math.PI)));
        for (let y = Math.floor(y0 / 16) * 16; y < y1; y += 16) {
          ctx.globalAlpha = 0.45;
          rect(0, y, W, 2, 0.45);
          ctx.globalAlpha = 1;
        }
      },
      'wood-shake'(rng) { courses(rng, H / 12, 9, 0.9, 0.72, 1, 0.55); },
      membrane(rng) {
        speckle(rng, 700, 0.93, 0.99);
        for (let x = 0; x < W; x += 64) rect(x, y0, 1, y1 - y0, 0.9);
      },
    };
    SHEET_ROWS.forEach((name, i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, i * PITCH, W, PITCH);
      ctx.clip();
      ctx.translate(0, i * PITCH + GUT);
      rect(0, y0, W, y1 - y0, 1);
      (paint[name] || paint.plain)(U.mulberry32(977 + i * 131));
      ctx.restore();
    });
    return cv;
  }
  let sheetTex = null;
  function sheetTexture() {
    if (sheetTex) return sheetTex;
    sheetTex = new THREE.CanvasTexture(paintSheet());
    sheetTex.colorSpace = THREE.SRGBColorSpace;
    sheetTex.wrapS = THREE.RepeatWrapping;
    sheetTex.wrapT = THREE.ClampToEdgeWrapping;
    sheetTex.anisotropy = 4;
    return sheetTex;
  }
  V3.sheetCanvas = paintSheet;

  // ---- roofs ---------------------------------------------------------------------------------
  // Roof over a four-cornered section whose ridge runs from ridge[0] to ridge[1]. Returns the
  // height of its peak, or false when the shape doesn't suit. `row` is the roofing pattern.
  function quadRoof(geo, kind, fp, ridge, zE, wallCol, roofCol, row) {
    if (fp.length !== 4 || !ridge) return false;
    const [ra, rb] = ridge;
    let dx = rb[0] - ra[0], dy = rb[1] - ra[1];
    const cx = (fp[0][0] + fp[1][0] + fp[2][0] + fp[3][0]) / 4, cy = (fp[0][1] + fp[1][1] + fp[2][1] + fp[3][1]) / 4;
    let dl = Math.hypot(dx, dy);
    if (dl < 0.01) {
      // a hip on a square footprint has a ridge of no length: take the longer side's direction
      const e0 = Math.hypot(fp[1][0] - fp[0][0], fp[1][1] - fp[0][1]), e1 = Math.hypot(fp[2][0] - fp[1][0], fp[2][1] - fp[1][1]);
      const a = e0 >= e1 ? fp[0] : fp[1], b = e0 >= e1 ? fp[1] : fp[2];
      dx = b[0] - a[0];
      dy = b[1] - a[1];
      dl = Math.hypot(dx, dy);
    }
    dx /= dl;
    dy /= dl;
    const along = (p) => (p[0] - cx) * dx + (p[1] - cy) * dy, across = (p) => -(p[0] - cx) * dy + (p[1] - cy) * dx;
    const L = fp.filter((p) => across(p) > 0).sort((p, q) => along(p) - along(q)), Rt = fp.filter((p) => across(p) <= 0).sort((p, q) => along(p) - along(q));
    if (L.length !== 2 || Rt.length !== 2) return false;
    const [L0, L1] = L, [R0, R1] = Rt;
    const span = Math.max(2, Math.hypot(L0[0] - R0[0], L0[1] - R0[1]));
    const e0 = [(L0[0] + R0[0]) / 2, (L0[1] + R0[1]) / 2], e1 = [(L1[0] + R1[0]) / 2, (L1[1] + R1[1]) / 2];
    const len = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
    const P3 = (p, z) => w3(p[0], p[1], z);
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const roof2 = shadeRgb(roofCol, 0.88);
    const [vb, vt] = row;
    const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    // a roof face given as eave, ridge, ridge, eave (the pattern runs along the eave)
    const rq = (a, b, c, d, k) => {
      const u = d3(a, d) / TILE_M;
      geo.quadT(a, b, c, d, k, [0, vb], [0, vt], [u, vt], [u, vb]);
    };
    // a triangular face given as eave, peak, eave
    const rt = (a, b, c, k) => {
      const u = d3(a, c) / TILE_M;
      geo.tri(a, b, c, k, [0, vb], [u / 2, vt], [u, vb]);
    };
    if (kind === 'gable' || kind === 'gambrel' || kind === 'cross-gable' || kind === 'saltbox' || kind === 'jerkinhead') {
      const rise = span * (kind === 'gambrel' ? 0.5 : kind === 'saltbox' ? 0.3 : 0.36), top = zE + rise;
      if (kind === 'gable' || kind === 'cross-gable') {
        rq(P3(L0, zE), P3(e0, top), P3(e1, top), P3(L1, zE), roofCol);
        rq(P3(R1, zE), P3(e1, top), P3(e0, top), P3(R0, zE), roof2);
        geo.tri(P3(R0, zE), P3(e0, top), P3(L0, zE), wallCol);
        geo.tri(P3(L1, zE), P3(e1, top), P3(R1, zE), wallCol);
        if (kind === 'cross-gable' && len > span * 0.9) {
          // a smaller gable across the middle, facing the street side
          const w = Math.min(span * 0.9, len * 0.45), t0 = 0.5 - w / len / 2, t1 = 0.5 + w / len / 2;
          const sub = [lerp2(L0, L1, t0), lerp2(L0, L1, t1), lerp2(R0, R1, t1), lerp2(R0, R1, t0)];
          const m0 = lerp2(sub[0], sub[1], 0.5), m1 = lerp2(sub[3], sub[2], 0.5);
          quadRoof(geo, 'gable', sub, [m0, m1], zE, wallCol, roofCol, row);
        }
      } else if (kind === 'saltbox') {
        // the ridge sits off-centre: a short steep side and a long shallow one
        const s0 = lerp2(e0, L0, 0.4), s1 = lerp2(e1, L1, 0.4);
        rq(P3(L0, zE), P3(s0, top), P3(s1, top), P3(L1, zE), roofCol);
        rq(P3(R1, zE), P3(s1, top), P3(s0, top), P3(R0, zE), roof2);
        geo.tri(P3(R0, zE), P3(s0, top), P3(L0, zE), wallCol);
        geo.tri(P3(L1, zE), P3(s1, top), P3(R1, zE), wallCol);
      } else if (kind === 'jerkinhead') {
        // a gable with its two peaks clipped off into small hips
        const t = 0.6, kz = zE + rise * t, clip = Math.min(len * 0.25, span * 0.3);
        const h0 = lerp2(e0, e1, clip / (len || 1)), h1 = lerp2(e1, e0, clip / (len || 1));
        const kL0 = lerp2(L0, e0, t), kL1 = lerp2(L1, e1, t), kR0 = lerp2(R0, e0, t), kR1 = lerp2(R1, e1, t);
        rq(P3(L0, zE), P3(kL0, kz), P3(kL1, kz), P3(L1, zE), roofCol);
        rq(P3(kL0, kz), P3(h0, top), P3(h1, top), P3(kL1, kz), roofCol);
        rq(P3(R1, zE), P3(kR1, kz), P3(kR0, kz), P3(R0, zE), roof2);
        rq(P3(kR1, kz), P3(h1, top), P3(h0, top), P3(kR0, kz), roof2);
        rt(P3(kR0, kz), P3(h0, top), P3(kL0, kz), shadeRgb(roofCol, 0.8));
        rt(P3(kL1, kz), P3(h1, top), P3(kR1, kz), shadeRgb(roofCol, 0.8));
        geo.quad(P3(R0, zE), P3(kR0, kz), P3(kL0, kz), P3(L0, zE), wallCol);
        geo.quad(P3(L1, zE), P3(kL1, kz), P3(kR1, kz), P3(R1, zE), wallCol);
      } else {
        const kz = zE + rise * 0.68, kL0 = lerp2(L0, e0, 0.42), kL1 = lerp2(L1, e1, 0.42), kR0 = lerp2(R0, e0, 0.42), kR1 = lerp2(R1, e1, 0.42);
        rq(P3(L0, zE), P3(kL0, kz), P3(kL1, kz), P3(L1, zE), roofCol);
        rq(P3(kL0, kz), P3(e0, top), P3(e1, top), P3(kL1, kz), roof2);
        rq(P3(R1, zE), P3(kR1, kz), P3(kR0, kz), P3(R0, zE), roofCol);
        rq(P3(kR1, kz), P3(e1, top), P3(e0, top), P3(kR0, kz), roof2);
        for (const [a, ka, e, kb, b] of [[R0, kR0, e0, kL0, L0], [L1, kL1, e1, kR1, R1]]) {
          geo.quad(P3(a, zE), P3(ka, kz), P3(kb, kz), P3(b, zE), wallCol);
          geo.tri(P3(ka, kz), P3(e, top), P3(kb, kz), wallCol);
        }
      }
      return top;
    }
    if (kind === 'hip' || kind === 'pyramid') {
      const top = zE + span * (kind === 'pyramid' ? 0.36 : 0.3), inset = kind === 'pyramid' ? len / 2 : Math.min(span / 2, len / 2);
      const h0 = lerp2(e0, e1, inset / (len || 1)), h1 = lerp2(e1, e0, inset / (len || 1));
      rq(P3(L0, zE), P3(h0, top), P3(h1, top), P3(L1, zE), roofCol);
      rq(P3(R1, zE), P3(h1, top), P3(h0, top), P3(R0, zE), roofCol);
      rt(P3(R0, zE), P3(h0, top), P3(L0, zE), roof2);
      rt(P3(L1, zE), P3(h1, top), P3(R1, zE), roof2);
      return top;
    }
    if (kind === 'shed') {
      const top = zE + span * 0.26;
      rq(P3(L0, zE), P3(R0, top), P3(R1, top), P3(L1, zE), roofCol);
      geo.quad(P3(R1, zE), P3(R1, top), P3(R0, top), P3(R0, zE), wallCol);
      geo.tri(P3(R0, zE), P3(R0, top), P3(L0, zE), wallCol);
      geo.tri(P3(L1, zE), P3(R1, top), P3(R1, zE), wallCol);
      return top;
    }
    if (kind === 'butterfly') {
      // two slopes falling to a valley down the middle; the walls rise to meet the high edges
      const top = zE + span * 0.2, low = zE + 0.25;
      rq(P3(L0, top), P3(e0, low), P3(e1, low), P3(L1, top), roofCol);
      rq(P3(R1, top), P3(e1, low), P3(e0, low), P3(R0, top), roof2);
      geo.quad(P3(L0, zE), P3(L1, zE), P3(L1, top), P3(L0, top), wallCol);
      geo.quad(P3(R1, zE), P3(R0, zE), P3(R0, top), P3(R1, top), wallCol);
      for (const [a, e, b] of [[R0, e0, L0], [L1, e1, R1]]) {
        geo.tri(P3(a, zE), P3(a, top), P3(e, low), wallCol);
        geo.tri(P3(e, low), P3(b, top), P3(b, zE), wallCol);
        geo.tri(P3(a, zE), P3(e, low), P3(b, zE), wallCol);
      }
      return top;
    }
    if (kind === 'mansard') {
      const top = zE + 2.4, k = Math.min(0.3, 1.3 / (span / 2));
      const c = [cx, cy], q = fp.map((p) => lerp2(p, c, k));
      for (let i = 0; i < 4; i++) rq(P3(fp[i], zE), P3(q[i], top), P3(q[(i + 1) % 4], top), P3(fp[(i + 1) % 4], zE), i % 2 ? roof2 : roofCol);
      geo.quad(P3(q[0], top), P3(q[1], top), P3(q[2], top), P3(q[3], top), shadeRgb(roofCol, 0.75));
      return top;
    }
    return false;
  }
  // The whole roof of a building: one section, one per wing, or a tent over an odd outline.
  function pitchedRoof(geo, r, fp, zE, wallCol, roofCol) {
    const row = rowV(r.roofMaterial || 'asphalt-shingle');
    if (r.roofParts && r.roofParts.length) {
      // simpler shapes stand in on wings; where sections overlap they cut into each other as valleys
      const kind = ['cross-gable', 'saltbox', 'butterfly', 'shed'].includes(r.roof) ? 'gable' : r.roof === 'mansard' || r.roof === 'pyramid' ? 'hip' : r.roof;
      let peak = false;
      for (const part of r.roofParts) {
        const p = quadRoof(geo, kind, ccw(part.quad), part.ridge, zE, wallCol, roofCol, row);
        if (p !== false) peak = Math.max(peak || 0, p);
      }
      return peak;
    }
    if (fp.length === 4 && r.ridge) return quadRoof(geo, r.roof, fp, r.ridge, zE, wallCol, roofCol, row);
    if (fp.length >= 3 && !r.ridge) {
      // tent: every wall carries a slope up to a point over the middle
      const c = P.centroid(fp), top = zE + Math.max(1.5, (r.roofSpan || 8) * 0.3), apex = w3(c[0], c[1], top);
      const [vb, vt] = row;
      for (let i = 0; i < fp.length; i++) {
        const a = fp[i], b = fp[(i + 1) % fp.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) / TILE_M;
        geo.tri(w3(a[0], a[1], zE), w3(b[0], b[1], zE), apex, i % 2 ? shadeRgb(roofCol, 0.88) : roofCol, [0, vb], [u, vb], [u / 2, vt]);
      }
      return top;
    }
    return false;
  }
  function cap(geo, poly, z, k) {
    const tris = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
    for (const t of tris) geo.tri(w3(poly[t[0]][0], poly[t[0]][1], z), w3(poly[t[1]][0], poly[t[1]][1], z), w3(poly[t[2]][0], poly[t[2]][1], z), k);
  }
  // Walls from z0 up to z1. With `siding` ({row, base, floors, fh}) each storey above `base` is its
  // own strip carrying the wall material's pattern; anything below the base is a plain foundation.
  function walls(geo, poly, z0, z1, k, siding) {
    const dark = shadeRgb(k, 0.86);
    let run = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const kk = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? k : dark;
      const q = (za, zb, uv) => {
        const A = w3(a[0], a[1], za), Bq = w3(b[0], b[1], za), C = w3(b[0], b[1], zb), Dq = w3(a[0], a[1], zb);
        if (uv) geo.quadT(A, Bq, C, Dq, kk, [uv[0], uv[2]], [uv[1], uv[2]], [uv[1], uv[3]], [uv[0], uv[3]]);
        else geo.quad(A, Bq, C, Dq, kk);
      };
      if (!siding || !geo.uv) q(z0, z1);
      else {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u0 = run / TILE_M, u1 = (run + len) / TILE_M;
        run += len;
        if (siding.base > z0 + 0.01) q(z0, siding.base);
        for (let f = 0; f < siding.floors; f++) {
          const za = siding.base + f * siding.fh, zb = f === siding.floors - 1 ? z1 : za + siding.fh;
          if (zb > za + 0.01) q(za, zb, [u0, u1, siding.row[0], siding.row[1]]);
        }
      }
    }
  }
  // One building into the chunk's geometry; window and door rectangles go to `wins`.
  function addBuilding(geo, wins, b, zBase) {
    const r = b.resolved, type = B.type(b.buildingType);
    const fp = ccw(r.footprint), z0 = zBase != null ? zBase : Tn.padHeight(b), fh = r.floorHeight || type.floorHeight || 3.2;
    const rules = r.facades && r.facades.length === fp.length && fp === r.footprint ? r.facades : null; // a designed building: one rule per side
    const wallCol = col(r.wallColor), roofCol = col(r.roofColor), trim = col(r.trimColor);
    let top = z0 + r.height, body = [{ poly: fp, a: z0 - 1.6, b: top, floors: r.floors, base: z0 }];
    if (type.stepBack && r.floors >= 10 && !rules) {
      // towers step in for their upper floors
      const cut = Math.round(r.floors * 0.6), inner = P.offset([{ polygon: fp }], -Math.min(4, Math.sqrt(Math.abs(P.area(fp))) * 0.14));
      if (inner.length && inner[0].polygon.length >= 3) {
        const zc = z0 + cut * fh;
        cap(geo, fp, zc, shadeRgb(roofCol, 0.9));
        body = [{ poly: fp, a: z0 - 1.6, b: zc, floors: cut, base: z0 }, { poly: ccw(inner[0].polygon), a: zc, b: top, floors: r.floors - cut, base: zc }];
      }
    }
    const sidingRow = rowV(r.wallMaterial);
    for (const part of body) walls(geo, part.poly, part.a, part.b, wallCol, { row: sidingRow, base: part.base, floors: Math.max(1, part.floors), fh });
    const roofPoly = body[body.length - 1].poly;
    let peak = B.flatRoof(r.roof) || body.length > 1 ? false : pitchedRoof(geo, r, roofPoly, top, wallCol, roofCol);
    if (peak === false) {
      const lip = r.roof === 'parapet' ? 1.1 : 0.45; // a parapet roof hides behind a taller wall
      walls(geo, roofPoly, top, top + lip, shadeRgb(wallCol, 0.92));
      cap(geo, roofPoly, top + 0.12, roofCol);
      peak = top + lip;
      if (r.features.includes('ac-units')) {
        const c = P.centroid(roofPoly);
        geo.box(c[0], top + 0.7, -c[1], 1.1, 0.6, 0.8, 0.3, col(0x9aa0a6));
      }
    } else if (r.features.includes('chimney') && r.ridge) {
      const p = [r.ridge[0][0] * 0.7 + r.ridge[1][0] * 0.3, r.ridge[0][1] * 0.7 + r.ridge[1][1] * 0.3];
      geo.box(p[0], (top + peak) / 2 + 0.6, -p[1], 0.35, (peak - top) / 2 + 0.9, 0.35, 0, col(0x7a4a3c));
    }
    if (r.features.includes('cupola')) {
      // a small lantern with a pointed cap, on the middle of the roof
      const c = r.ridge && peak > top + 0.5 ? [(r.ridge[0][0] + r.ridge[1][0]) / 2, (r.ridge[0][1] + r.ridge[1][1]) / 2] : P.centroid(roofPoly);
      const s = U.clamp(Math.sqrt(Math.abs(P.area(roofPoly))) * 0.09, 0.9, 2.6);
      const ang = r.frontDir ? Math.atan2(-r.frontDir[0], -r.frontDir[1]) : 0;
      const sink = peak > top + 0.5 ? s * 0.9 : 0, hh = s * 1.1 + sink / 2;
      const yTop = peak - sink + hh * 2;
      geo.box(c[0], peak - sink + hh, -c[1], s, hh, s, ang, trim);
      const cs = Math.cos(ang), sn = Math.sin(ang), o = s * 1.18;
      const pc = (x, z) => [c[0] + x * cs - z * sn, yTop, -c[1] + x * sn + z * cs];
      const q = [pc(-o, -o), pc(o, -o), pc(o, o), pc(-o, o)], apex = [c[0], yTop + s * 1.5, -c[1]];
      for (let i = 0; i < 4; i++) geo.tri(q[i], q[(i + 1) % 4], apex, i % 2 ? shadeRgb(roofCol, 0.85) : roofCol);
      peak = yTop + s * 1.5;
    }
    // windows: one per bay per floor on every wall long enough; a door on the wall facing the street
    const spec = WINDOWS[r.windowStyle] || WINDOWS['double-hung-1over1'];
    const glass = col(r.windowStyle === 'curtain-wall' ? 0x5d7f95 : 0x26323e);
    let door = null, bestDot = 0.5;
    for (const part of body) {
      const poly = part.poly;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], bb = poly[(i + 1) % poly.length], len = Math.hypot(bb[0] - a[0], bb[1] - a[1]);
        if (len < 2.2) continue;
        const tx = (bb[0] - a[0]) / len, ty = (bb[1] - a[1]) / len, nx = ty, ny = -tx; // outward for a CCW outline
        const rule = rules && part === body[0] ? rules[i] : null;
        const sideSpec = rule && rule.windowStyle ? WINDOWS[rule.windowStyle] || spec : spec;
        const sideGlass = rule && rule.windowStyle ? col(rule.windowStyle === 'curtain-wall' ? 0x5d7f95 : 0x26323e) : glass;
        const bays = Math.max(1, Math.floor(len / ((rule && rule.spacing) || sideSpec[2]))), gap = len / bays;
        let isFront = !rules && r.frontDir && part === body[0] && nx * r.frontDir[0] + ny * r.frontDir[1] > bestDot;
        let doorBay = Math.floor(bays / 2);
        if (rule && rule.door != null) {
          // a designed side puts its door where the rule says
          doorBay = U.clamp(Math.floor(rule.door * bays), 0, bays - 1);
          isFront = true;
          const wide = len > 14 ? 1.7 : 1.1, dx = a[0] + tx * gap * (doorBay + 0.5), dy = a[1] + ty * gap * (doorBay + 0.5);
          wins.push({ x: dx, y: dy, z: part.base + 1.15, w: wide, h: 2.3, nx, ny, k: shadeRgb(trim, 0.45), frame: trim });
          if (r.features.includes('portico')) {
            // columns and a flat porch roof over the door
            const pw = Math.min(len * 0.5, 9) / 2, pd = 1.5, ph = Math.min(fh * Math.min(part.floors, 2), 7.5) - 0.3;
            const ang = Math.atan2(-ty, tx), mx = dx + nx * pd, my = dy + ny * pd;
            geo.box(mx, part.base + ph + 0.3, -my, pw + 0.3, 0.3, pd + 0.2, ang, trim);
            geo.box(mx, part.base + 0.12, -my, pw + 0.3, 0.12, pd + 0.2, ang, shadeRgb(trim, 0.8));
            const n = Math.max(2, Math.min(6, Math.round(pw)));
            for (let c = 0; c < n; c++) {
              const o = -pw + (2 * pw * c) / (n - 1);
              geo.box(dx + tx * o + nx * (pd * 2 - 0.3), part.base + ph / 2, -(dy + ty * o + ny * (pd * 2 - 0.3)), 0.24, ph / 2, 0.24, ang, trim);
            }
          }
        } else if (isFront) {
          bestDot = nx * r.frontDir[0] + ny * r.frontDir[1];
          door = { x: a[0] + tx * gap * (doorBay + 0.5), y: a[1] + ty * gap * (doorBay + 0.5), z: part.base + 1.05, w: 1.1, h: 2.1, nx, ny, k: shadeRgb(trim, 0.45), frame: trim };
        }
        if (rule && !rule.windows) continue;
        for (let f = 0; f < part.floors; f++) {
          const ground = f === 0 && part === body[0];
          const sp = rule ? sideSpec : ground && r.windowStyle !== 'storefront' && type.setbacks && type.setbacks.front === 0 ? WINDOWS.storefront : spec;
          const wh = Math.min(sp[1], fh - 0.5), ww = Math.min(sp[0], gap - 0.35);
          if (ww < 0.4) continue;
          const zc = part.base + f * fh + (sp === WINDOWS.storefront ? wh / 2 + 0.35 : fh * 0.55);
          for (let k = 0; k < bays; k++) {
            if (ground && isFront && k === doorBay) continue;
            wins.push({ x: a[0] + tx * gap * (k + 0.5), y: a[1] + ty * gap * (k + 0.5), z: zc, w: ww, h: wh, nx, ny, k: sideGlass, frame: trim });
          }
        }
      }
    }
    if (door) wins.push(door);
  }

  const buildingChunks = new Map(); // key -> {sig, mesh, windows, ids, cx, cy}
  const uid = new WeakMap();
  let uidNext = 1;
  const idOf = (o) => uid.get(o) || (uid.set(o, uidNext++), uidNext - 1);
  const chunkKey = (x, y) => Math.floor(x / CHUNK) + ',' + Math.floor(y / CHUNK);
  let winGeo = null;
  function rebuildBuildings() {
    const buckets = new Map();
    for (const b of D.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || fp.length < 3) continue;
      const key = chunkKey(fp[0][0], fp[0][1]);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(b);
    }
    for (const [key, ch] of buildingChunks) {
      if (buckets.has(key)) continue;
      groups.buildings.remove(ch.mesh);
      groups.windows.remove(ch.windows);
      ch.mesh.geometry.dispose();
      ch.windows.dispose();
      buildingChunks.delete(key);
    }
    for (const [key, list] of buckets) {
      const sig = list.map((b) => idOf(b.resolved) + ':' + b.buildingType + ':' + Tn.padHeight(b).toFixed(2)).join('|') + '#' + styleVersion;
      let ch = buildingChunks.get(key);
      if (ch && ch.sig === sig) continue;
      if (ch) {
        groups.buildings.remove(ch.mesh);
        groups.windows.remove(ch.windows);
        ch.mesh.geometry.dispose();
        ch.windows.dispose();
      }
      const geo = new Geo(true, true), wins = [], ids = [];
      for (const b of list) {
        ids.push(b.id);
        geo.id = ids.length;
        addBuilding(geo, wins, b);
      }
      const mesh = new THREE.Mesh(geo.build(), mats.building);
      mesh.userData.ids = ids;
      const inst = windowMesh(wins, mats.window);
      const [kx, ky] = key.split(',').map(Number);
      inst.frustumCulled = false;
      ch = { sig, mesh, windows: inst, cx: (kx + 0.5) * CHUNK, cy: (ky + 0.5) * CHUNK };
      buildingChunks.set(key, ch);
      groups.buildings.add(mesh);
      groups.windows.add(inst);
    }
  }
  // windows: a frame rectangle and a pane in front of it, instanced
  function windowMesh(wins, material) {
    {
      winGeo = winGeo || new THREE.PlaneGeometry(1, 1);
      const inst = new THREE.InstancedMesh(winGeo, material, Math.max(1, wins.length * 2));
      const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), c3 = new THREE.Color(), yAxis = new THREE.Vector3(0, 1, 0);
      let n = 0;
      for (const w of wins) {
        q.setFromAxisAngle(yAxis, Math.atan2(w.nx, -w.ny)); // plane faces +Z by default; outward is (nx, 0, -ny)
        for (const [grow, out, k] of [[0.22, 0.04, w.frame], [0, 0.07, w.k]]) {
          ps.set(w.x + w.nx * out, w.z, -(w.y + w.ny * out));
          sc.set(w.w + grow, w.h + grow, 1);
          inst.setMatrixAt(n, mtx.compose(ps, q, sc));
          inst.setColorAt(n++, c3.setRGB(k[0], k[1], k[2]));
        }
      }
      inst.count = n;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      return inst;
    }
  }
  let styleVersion = 0;

  // ---- trees ---------------------------------------------------------------------------------

  const CONIFER = new Set(['pitch-pine', 'douglas-fir', 'cedar']);
  let treeGeos = null;
  const treeChunks = new Map(); // key -> {sig, meshes: []}
  function dropTreeChunk(key) {
    const ch = treeChunks.get(key);
    if (!ch) return;
    for (const m of ch.meshes) {
      groups.trees.remove(m);
      m.dispose();
    }
    treeChunks.delete(key);
  }
  function rebuildTrees() {
    if (!treeGeos) {
      const trunk = new THREE.CylinderGeometry(0.12, 0.18, 1, 5);
      trunk.translate(0, 0.5, 0);
      const round = new THREE.IcosahedronGeometry(0.5, 0);
      round.translate(0, 0.5, 0);
      const cone = new THREE.ConeGeometry(0.5, 1, 6);
      cone.translate(0, 0.5, 0);
      treeGeos = { trunk, round, cone };
    }
    const e = Tn.extent(), big = [Math.min(e[0], -1e5), Math.min(e[1], -1e5), Math.max(e[2], 1e5), Math.max(e[3], 1e5)];
    TG.forceAll = true;
    let all;
    try {
      all = [...D.list(Tr.TREES), ...TG.inBox(big)];
    } finally {
      TG.forceAll = false;
    }
    const buckets = new Map();
    for (const t of all) {
      const key = chunkKey(t.x, t.y);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(t);
    }
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), c3 = new THREE.Color(), yAxis = new THREE.Vector3(0, 1, 0);
    const bark = col(0x5b4636);
    for (const key of [...treeChunks.keys()]) if (!buckets.has(key)) dropTreeChunk(key);
    for (const [key, list] of buckets) {
      // Skip chunks whose trees (and the ground under them) are the same as last time.
      let acc = 0;
      for (const t of list) acc += t.x * 31 + t.y * 17 + (t.scale || 1) * 7 + (t.z3 = Tn.groundAt(t.x, t.y)) * 13 + (t.species ? t.species.length * 3 + t.species.charCodeAt(0) + t.species.charCodeAt(t.species.length - 1) * 5 : 0);
      const sig = list.length + ':' + acc.toFixed(2);
      const old = treeChunks.get(key);
      if (old && old.sig === sig) continue;
      dropTreeChunk(key);
      const nCone = list.filter((t) => CONIFER.has(t.species)).length;
      const meshes = { trunk: new THREE.InstancedMesh(treeGeos.trunk, mats.tree, list.length), round: new THREE.InstancedMesh(treeGeos.round, mats.tree, Math.max(1, list.length - nCone)), cone: new THREE.InstancedMesh(treeGeos.cone, mats.tree, Math.max(1, nCone)) };
      const n = { trunk: 0, round: 0, cone: 0 };
      let cx = 0, cy = 0, cz = 0;
      for (const t of list) {
        const sp = Tr.species(t.species), s = t.scale || 1, crown = sp.crown * s, z = t.z3;
        const conifer = CONIFER.has(t.species), palm = t.species === 'palm';
        const trunkH = conifer ? crown * 0.35 : palm ? crown * 2.2 : crown * 0.55, crownH = conifer ? crown * 2.1 : palm ? crown * 0.5 : crown * 0.95;
        q.setFromAxisAngle(yAxis, (t.x * 12.9898 + t.y * 78.233) % 6.283);
        ps.set(t.x, z - 0.1, -t.y);
        sc.set(Math.max(1, crown * 0.28), trunkH + 0.3, Math.max(1, crown * 0.28));
        meshes.trunk.setMatrixAt(n.trunk, mtx.compose(ps, q, sc));
        meshes.trunk.setColorAt(n.trunk++, c3.setRGB(bark[0], bark[1], bark[2]));
        const kind = conifer ? 'cone' : 'round', k = col(sp.color);
        ps.set(t.x, z + trunkH, -t.y);
        sc.set(crown, crownH, crown);
        meshes[kind].setMatrixAt(n[kind], mtx.compose(ps, q, sc));
        meshes[kind].setColorAt(n[kind]++, c3.setRGB(k[0], k[1], k[2]));
        cx += t.x;
        cy += z;
        cz -= t.y;
      }
      for (const kind in meshes) {
        const m = meshes[kind];
        m.count = n[kind];
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        // one bounding sphere for the chunk, so whole chunks are culled when off screen
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx / list.length, cy / list.length, cz / list.length), CHUNK * 0.9 + 30);
        groups.trees.add(m);
      }
      treeChunks.set(key, { sig, meshes: Object.values(meshes) });
    }
    V3.stats.trees = all.length;
  }

  // ---- camera --------------------------------------------------------------------------------

  const dirOf = () => [Math.cos(cam.pitch) * Math.sin(cam.yaw), Math.sin(cam.pitch), -Math.cos(cam.pitch) * Math.cos(cam.yaw)]; // yaw 0 looks north
  function applyCamera() {
    const d = dirOf();
    let x = cam.px - d[0] * cam.dist, y = cam.py - d[1] * cam.dist, z = cam.pz - d[2] * cam.dist;
    const floor = Math.max(Tn.groundAt(x, -z), Tn.exists() ? Tn.seaLevel() : -1e9) + 1.6;
    if (y < floor) {
      // keep the eye above the ground by lifting the pivot
      cam.py += floor - y;
      y = floor;
    }
    camera.position.set(x, y, z);
    camera.lookAt(x + d[0], y + d[1], z + d[2]);
    camera.near = cam.dist < 60 ? 0.5 : 2;
    camera.far = 30000;
    camera.updateProjectionMatrix();
  }
  // Put the camera somewhere: looking at map point (x, y) from `dist` meters away.
  V3.lookAt = function (x, y, dist, yawDeg, pitchDeg) {
    cam.px = x;
    cam.pz = -y;
    cam.py = Tn.groundAt(x, y);
    if (dist != null) cam.dist = dist;
    if (yawDeg != null) cam.yaw = (yawDeg * Math.PI) / 180;
    if (pitchDeg != null) cam.pitch = (pitchDeg * Math.PI) / 180;
  };
  V3.camera = () => ({ x: U.r2(cam.px), y: U.r2(-cam.pz), z: U.r2(cam.py), yaw: U.r2((cam.yaw * 180) / Math.PI), pitch: U.r2((cam.pitch * 180) / Math.PI), dist: U.r2(cam.dist), fov: camera ? camera.fov : 55 });
  V3.setCamera = function (c) {
    Object.assign(cam, { px: c.x, pz: -c.y, py: c.z, yaw: (c.yaw * Math.PI) / 180, pitch: (c.pitch * Math.PI) / 180, dist: c.dist });
  };
  function setFly(on) {
    if (on === V3.flying) return;
    const d = dirOf();
    if (on) {
      // the eye becomes the thing you steer
      V3.orbitDist = cam.dist;
      cam.px -= d[0] * (cam.dist - 0.01);
      cam.py -= d[1] * (cam.dist - 0.01);
      cam.pz -= d[2] * (cam.dist - 0.01);
      cam.dist = 0.01;
    } else {
      const dist = V3.orbitDist || 150;
      cam.px += d[0] * dist;
      cam.py += d[1] * dist;
      cam.pz += d[2] * dist;
      cam.dist = dist;
    }
    V3.flying = on;
    refreshHud();
  }
  V3.setFly = setFly;
  function moveKeys(dt) {
    if (!keys.size) return;
    const d = dirOf(), fast = keys.has('shift') ? 3.5 : 1;
    const speed = (V3.flying ? 28 : Math.max(12, cam.dist * 0.9)) * fast * dt;
    // forward: along the view when flying, along the ground when orbiting
    let fx = d[0], fy = V3.flying ? d[1] : 0, fz = d[2];
    if (!V3.flying) {
      const l = Math.hypot(fx, fz) || 1;
      fx /= l;
      fz /= l;
    }
    const rx = -fz / (Math.hypot(fx, fz) || 1), rz = fx / (Math.hypot(fx, fz) || 1);
    let mx = 0, my = 0, mz = 0;
    if (keys.has('w') || keys.has('arrowup')) (mx += fx), (my += fy), (mz += fz);
    if (keys.has('s') || keys.has('arrowdown')) (mx -= fx), (my -= fy), (mz -= fz);
    if (keys.has('d') || keys.has('arrowright')) (mx += rx), (mz += rz);
    if (keys.has('a') || keys.has('arrowleft')) (mx -= rx), (mz -= rz);
    if (keys.has('e')) my += 0.7;
    if (keys.has('q')) my -= 0.7;
    cam.px += mx * speed;
    cam.py += my * speed;
    cam.pz += mz * speed;
    if (!V3.flying && !keys.has('e') && !keys.has('q')) cam.py += (Tn.groundAt(cam.px, -cam.pz) - cam.py) * Math.min(1, dt * 4);
  }
  function bindInput(el) {
    let drag = null;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, button: e.button, moved: 0 };
      el.focus();
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.button === 1 || (drag.button === 0 && e.shiftKey)) {
        // pan across the ground
        const k = Math.max(0.05, cam.dist) * 0.0016, cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw);
        cam.px += (-dx * cs + dy * sn) * k;
        cam.pz += (-dx * sn - dy * cs) * k;
        cam.py = Tn.groundAt(cam.px, -cam.pz);
      } else if (drag.button === 2 && !V3.flying) {
        // look around from where the eye is
        const d0 = dirOf(), ex = cam.px - d0[0] * cam.dist, ey = cam.py - d0[1] * cam.dist, ez = cam.pz - d0[2] * cam.dist;
        cam.yaw += dx * 0.004;
        cam.pitch = U.clamp(cam.pitch - dy * 0.004, -1.5, 1.2);
        const d1 = dirOf();
        cam.px = ex + d1[0] * cam.dist;
        cam.py = ey + d1[1] * cam.dist;
        cam.pz = ez + d1[2] * cam.dist;
      } else {
        // orbit: drag turns the world under the pointer; fly: drag turns your head
        cam.yaw += dx * (V3.flying ? 0.004 : 0.005);
        cam.pitch = U.clamp(cam.pitch - dy * (V3.flying ? 0.004 : 0.005), -1.5, V3.flying ? 1.4 : -0.03);
      }
    });
    el.addEventListener('pointerup', (e) => {
      const d = drag;
      drag = null;
      if (d && d.moved < 4 && d.button === 0) pick(e);
    });
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (V3.flying) {
        const d = dirOf(), step = e.deltaY < 0 ? 12 : -12;
        cam.px += d[0] * step;
        cam.py += d[1] * step;
        cam.pz += d[2] * step;
      } else cam.dist = U.clamp(cam.dist * (e.deltaY < 0 ? 0.87 : 1.15), 4, 12000);
    }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('pointerenter', () => (hover = true));
    el.addEventListener('pointerleave', () => {
      hover = false;
      keys.clear();
    });
    window.addEventListener('keydown', (e) => {
      if (!V3.wantsKeys(e)) return;
      const k = e.key.toLowerCase();
      if (k === 'f') setFly(!V3.flying);
      keys.add(k);
      e.preventDefault();
    }, true);
    window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), true);
    window.addEventListener('blur', () => keys.clear());
  }
  const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'f', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  // While the pointer is over the 3D view its movement keys belong to the camera, not to tools.
  V3.wantsKeys = (e) => V3.mode !== 'off' && (hover || V3.mode === 'full') && !e.ctrlKey && !e.metaKey && !e.altKey && !ui.modalOpen() && !V.isTyping(e) && MOVE_KEYS.has(e.key.toLowerCase());

  // Click a building in 3D to select it on the map.
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(groups.buildings.children, false)[0];
    if (!hit) return;
    const bid = hit.object.geometry.getAttribute('bid'), i = hit.face.a;
    const n = Math.round(bid.getX(i) * 255) | (Math.round(bid.getY(i) * 255) << 8) | (Math.round(bid.getZ(i) * 255) << 16);
    const id = hit.object.userData.ids[n - 1];
    if (!id || !D.get('buildings', id)) return;
    if (MB.tools.current.id !== 'select') MB.tools.set('select');
    MB.sel.only(MB.sel.key('buildings', id));
    V.request();
  }

  // ---- keeping the scene in step with the world ----------------------------------------------

  const OP_DIRTY = [
    [/^roads\.(nodes|segments)$|^styleLibrary\.roadTypes$/, ['roads', 'trees', 'buildings']],
    [/^rail\./, ['rail']],
    [/^footpaths$|^roundabouts$/, ['roads', 'trees']],
    [/^roads\.markings$/, ['trees']],
    [/^buildings$|^lots$|^designs$/, ['buildings', 'trees']],
    [/^styleLibrary\.(buildingTypes|biomes)$/, ['buildings', 'trees', 'style']],
    [/^trees$|^treeAreas$|^treeRemovals$|^greenery$|^biomeRegions$|^meta$/, ['trees']],
    [/^water$/, ['water']],
    [/^terrain/, ['ground', 'water', 'roads', 'rail', 'buildings', 'trees']],
  ];
  function mark(path) {
    for (const [re, list] of OP_DIRTY) {
      if (!re.test(path)) continue;
      for (const k of list) {
        if (k === 'style') styleVersion++;
        else dirty[k] = true;
      }
    }
    if (/^roads\.|^rail\.|^buildings$|^lots$|^styleLibrary\.roadTypes$/.test(path)) dirty.ground = true;
  }
  D.on('op', (op) => mark(op.path));
  D.on('load', () => {
    for (const k in dirty) dirty[k] = true;
    dirty.groundAll = true;
  });
  MB.bus.on('terrain', (box) => {
    dirty.ground = dirty.water = dirty.waterDepth = dirty.roads = dirty.rail = dirty.buildings = dirty.trees = true;
    if (!box) dirty.groundAll = true;
    lastTerrainEdit = performance.now();
  });
  let groundBox = null;
  function sync() {
    const t0 = performance.now();
    // While a brush is moving the ground, only the ground follows every frame; the things
    // standing on it catch up as soon as the brush pauses.
    const painting = t0 - lastTerrainEdit < 220;
    let did = false;
    if (dirty.ground) {
      dirty.ground = false;
      const box = Tn.exists() ? Tn.takeGradeChanges() : null;
      if (dirty.groundAll || !Tn.exists()) rebuildGround(null);
      else if (box) rebuildGround(box);
      dirty.groundAll = false;
      did = true;
    }
    if (dirty.water) {
      dirty.water = false;
      rebuildWater();
      did = true;
    }
    if (!painting) {
      for (const [k, fn] of [['waterDepth', rebuildWaterDepth], ['roads', rebuildRoads], ['rail', rebuildRail], ['buildings', rebuildBuildings], ['trees', rebuildTrees]]) {
        if (!dirty[k]) continue;
        dirty[k] = false;
        fn();
        did = true;
      }
    }
    if (did) V3.stats.buildMs = Math.round(performance.now() - t0);
    return did;
  }
  V3.sync = sync;
  V3.pending = () => Object.values(dirty).some(Boolean);

  // ---- rendering -----------------------------------------------------------------------------

  const mats = {};
  let lastT = 0, frames_ = 0, fpsT = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (V3.mode === 'off' || document.hidden) return;
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016);
    lastT = now;
    const r = host.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), hh = Math.max(1, Math.round(r.height));
    if (renderer.domElement.clientWidth !== w || renderer.domElement.clientHeight !== hh || V3.resized) {
      V3.resized = false;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, hh, true);
      camera.aspect = w / hh;
    }
    sync();
    moveKeys(dt);
    applyCamera();
    // window panes only near the camera; far buildings stay plain boxes
    const cp = camera.position;
    for (const ch of buildingChunks.values()) ch.windows.visible = Math.hypot(ch.cx - cp.x, ch.cy + cp.z) < 700 + cp.y;
    drawScene();
    frames_++;
    if (now - fpsT > 500) {
      V3.stats.fps = Math.round((frames_ * 1000) / (now - fpsT));
      frames_ = 0;
      fpsT = now;
      const el = hud && hud.querySelector('.v3-stats');
      if (el) el.textContent = `${V3.stats.fps} fps · ${(V3.stats.tris / 1000).toFixed(0)}k triangles`;
    }
  }

  let threeLoading = null;
  function loadThree() {
    if (!threeLoading) {
      threeLoading = (async () => {
        try {
          THREE = await import(new URL('js/vendor/three.module.min.js', document.baseURI).href);
        } catch (e) {
          THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
        }
        V3.THREE = THREE;
      })();
    }
    return threeLoading;
  }
  V3.WINDOWS = WINDOWS;

  // A small turntable view of one building (the Building Designer's live preview).
  // set(building, {street}) takes a building with .resolved filled in, standing on flat ground.
  V3.preview = async function (el) {
    await loadThree();
    const rn = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    rn.domElement.className = 'dz-canvas3d';
    el.append(rn.domElement);
    const sc = new THREE.Scene();
    sc.background = new THREE.Color(0x9fc4e8);
    sc.add(new THREE.HemisphereLight(0xdfeeff, 0x6b6253, 1.5));
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
    sun.position.set(-0.5, 1, 0.6);
    sc.add(sun);
    const cm = new THREE.PerspectiveCamera(38, 1, 0.5, 3000);
    const mB = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: sheetTexture() }), mW = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(400, 48), new THREE.MeshLambertMaterial({ color: 0x6f8f5a }));
    lawn.rotation.x = -Math.PI / 2;
    sc.add(lawn);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(800, 8), new THREE.MeshLambertMaterial({ color: 0x4a4d55 }));
    road.rotation.x = -Math.PI / 2;
    road.visible = false;
    sc.add(road);
    let mesh = null, inst = null, dead = false, need = true, yaw = 0.62, pitch = 0.36, zoom = 1, radius = 20, mid = [0, 4, 0];
    const info = { tris: 0, windows: 0 };
    const api = {
      info, canvas: rn.domElement,
      set(b, opts) {
        if (mesh) {
          sc.remove(mesh, inst);
          mesh.geometry.dispose();
          inst.dispose();
          mesh = inst = null;
        }
        road.visible = false;
        info.tris = info.windows = 0;
        need = true;
        if (!b || !b.resolved || b.resolved.footprint.length < 3) return;
        const geo = new Geo(false, true), wins = [];
        addBuilding(geo, wins, b, 0);
        mesh = new THREE.Mesh(geo.build(), mB);
        inst = windowMesh(wins, mW);
        inst.frustumCulled = false;
        sc.add(mesh, inst);
        mesh.geometry.computeBoundingBox();
        const bb = mesh.geometry.boundingBox;
        mid = [(bb.min.x + bb.max.x) / 2, Math.max(2, bb.max.y / 2), (bb.min.z + bb.max.z) / 2];
        radius = Math.max(8, Math.hypot(bb.max.x - bb.min.x, bb.max.y, bb.max.z - bb.min.z) / 2);
        info.tris = geo.count;
        info.windows = wins.length;
        if (opts && opts.street != null) {
          road.visible = true;
          road.position.set(0, 0.03, -(opts.street - 5));
        }
      },
      dispose() {
        dead = true;
        api.set(null);
        rn.dispose();
        rn.domElement.remove();
      },
    };
    let drag = null;
    rn.domElement.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY };
      rn.domElement.setPointerCapture(e.pointerId);
    });
    rn.domElement.addEventListener('pointermove', (e) => {
      if (!drag) return;
      yaw -= (e.clientX - drag.x) * 0.01;
      pitch = U.clamp(pitch + (e.clientY - drag.y) * 0.007, 0.04, 1.45);
      drag = { x: e.clientX, y: e.clientY };
      need = true;
    });
    rn.domElement.addEventListener('pointerup', () => (drag = null));
    rn.domElement.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoom = U.clamp(zoom * (e.deltaY > 0 ? 1.12 : 0.89), 0.35, 4);
      need = true;
    }, { passive: false });
    (function loop() {
      if (dead) return;
      requestAnimationFrame(loop);
      if (!el.isConnected) return; // not on screen right now; the owner calls dispose() when done
      const w = Math.max(1, el.clientWidth), hh = Math.max(1, el.clientHeight);
      if (rn.domElement.width !== Math.round(w * rn.getPixelRatio()) || rn.domElement.height !== Math.round(hh * rn.getPixelRatio())) {
        rn.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        rn.setSize(w, hh, true);
        cm.aspect = w / hh;
        cm.updateProjectionMatrix();
        need = true;
      }
      if (!need) return;
      need = false;
      const d = radius * 3.1 * zoom;
      cm.position.set(mid[0] + Math.sin(yaw) * Math.cos(pitch) * d, mid[1] + Math.sin(pitch) * d, mid[2] + Math.cos(yaw) * Math.cos(pitch) * d);
      cm.lookAt(mid[0], mid[1], mid[2]);
      rn.render(sc, cm);
    })();
    return api;
  };

  // ---- look: sun, shadows, sky, water and soft corner shading -------------------------------

  // What the picture looks like, kept between visits: time of day and whether the costlier
  // effects (shadows, corner shading) are on.
  const look = { hour: 15, quality: 'high' };
  try {
    const saved = JSON.parse(localStorage.getItem('mb.v3.look') || '{}');
    if (typeof saved.hour === 'number' && saved.hour >= 6 && saved.hour <= 19) look.hour = saved.hour;
    if (saved.quality === 'low' || saved.quality === 'high') look.quality = saved.quality;
  } catch (e) { /* first visit */ }
  const saveLook = () => localStorage.setItem('mb.v3.look', JSON.stringify(look));
  V3.look = look;
  let sun = null, hemi = null, skyMesh = null, post = null, heightTex = null;
  const U3 = {}; // uniforms shared by the sky, the water and the lights
  const waterMats = new Map();
  const SHADOW_MAP = 4096;

  const SKY_VS = `varying vec3 vDir;
    void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SKY_FS = `uniform vec3 uSun, uSunCol, uZenith, uHorizon; varying vec3 vDir;
    void main() {
      vec3 d = normalize(vDir);
      vec3 col = mix(uHorizon, uZenith, pow(max(d.y, 0.0), 0.45));
      float s = max(dot(d, uSun), 0.0);
      col += uSunCol * (pow(s, 6.0) * 0.06 + pow(s, 180.0) * 0.3 + smoothstep(0.99955, 0.9998, s) * 6.0);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const WATER_VS = `varying vec3 vW;
    #include <fog_pars_vertex>
    void main() {
      vW = (modelMatrix * vec4(position, 1.0)).xyz;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`;
  const WATER_FS = `uniform vec3 uSun, uSunCol, uZenith, uHorizon; uniform float uTime, uLight, uLevel, uHasHeight;
    uniform sampler2D uHeight; uniform vec4 uExt; varying vec3 vW;
    #include <fog_pars_fragment>
    void main() {
      vec2 p = vW.xz;
      vec3 toEye = cameraPosition - vW;
      float dist = length(toEye);
      vec3 v = toEye / dist;
      // ripples: a few crossing wave trains, flattened with distance so they never shimmer
      float calm = 1.0 / (1.0 + dist * 0.006);
      vec2 g = vec2(0.0);
      vec2 d1 = vec2(0.80, 0.60), d2 = vec2(-0.55, 0.83), d3 = vec2(0.28, -0.96), d4 = vec2(-0.93, -0.36);
      g += d1 * 0.050 * cos(dot(p, d1) * 0.35 + uTime * 0.9);
      g += d2 * 0.060 * cos(dot(p, d2) * 0.80 + uTime * 1.3);
      g += d3 * 0.070 * cos(dot(p, d3) * 1.90 + uTime * 1.9);
      g += d4 * 0.060 * cos(dot(p, d4) * 4.10 + uTime * 2.6);
      vec3 n = normalize(vec3(-g.x * calm, 1.0, -g.y * calm));
      if (v.y < 0.0) n = -n; // seen from below
      float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 refl = reflect(-v, n);
      vec3 skyCol = mix(uHorizon, uZenith, pow(max(refl.y, 0.0), 0.45));
      // how deep the water is here, from the height of the ground under it
      float depth = 8.0;
      if (uHasHeight > 0.5) {
        vec2 uv = (vec2(p.x, -p.y) - uExt.xy) * uExt.zw;
        depth = uLevel - texture2D(uHeight, clamp(uv, 0.0, 1.0)).r;
        float out2 = max(max(-uv.x, uv.x - 1.0), max(-uv.y, uv.y - 1.0));
        depth = mix(depth, 8.0, clamp(out2 * 8.0, 0.0, 1.0));
      }
      vec3 shallow = vec3(0.10, 0.36, 0.42), deep = vec3(0.03, 0.16, 0.30);
      vec3 body = mix(shallow, deep, smoothstep(0.0, 0.9, depth)) * uLight;
      vec3 col = mix(body, skyCol, fres);
      col += uSunCol * pow(max(dot(refl, uSun), 0.0), 260.0) * 1.6 * calm;
      // a soft pale edge where the water meets the shore
      float lap = 0.5 + 0.5 * sin(uTime * 0.8 + dot(p, vec2(0.21, 0.17)));
      float foam = (1.0 - smoothstep(0.0, 0.06 + 0.05 * lap, depth)) * step(0.0, depth);
      col = mix(col, vec3(0.86, 0.90, 0.90) * uLight, foam * 0.5);
      float alpha = max(mix(0.5, 0.95, smoothstep(0.0, 0.6, depth)), fres);
      gl_FragColor = vec4(col, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`;
  const QUAD_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  // Soft shading where surfaces meet, worked out from the depth picture alone.
  const AO_FS = `uniform sampler2D tDepth; uniform mat4 uProj, uProjInv; uniform vec2 uPx; varying vec2 vUv;
    vec3 viewPos(vec2 uv) {
      vec4 c = uProjInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0);
      return c.xyz / c.w;
    }
    void main() {
      if (texture2D(tDepth, vUv).x >= 1.0) { gl_FragColor = vec4(1.0); return; }
      vec3 p = viewPos(vUv);
      vec3 r = viewPos(vUv + vec2(uPx.x, 0.0)), l = viewPos(vUv - vec2(uPx.x, 0.0));
      vec3 u = viewPos(vUv + vec2(0.0, uPx.y)), d = viewPos(vUv - vec2(0.0, uPx.y));
      vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l;
      vec3 dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
      vec3 n = normalize(cross(dx, dy));
      float dist = -p.z;
      float radius = clamp(dist * 0.03, 0.5, 7.0);
      float bias = radius * 0.04 + dist * dist * 0.0000004;
      vec3 t = normalize(abs(n.y) < 0.99 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0)));
      vec3 b = cross(n, t);
      float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
      float occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float a = ang + fi * 2.399963, hgt = (fi + 0.5) / 12.0, rr = sqrt(1.0 - hgt * hgt);
        vec3 dir = t * (cos(a) * rr) + b * (sin(a) * rr) + n * hgt;
        vec3 sp = p + dir * radius * mix(0.3, 1.0, fract(fi * 0.618 + ang));
        vec4 c = uProj * vec4(sp, 1.0);
        vec2 suv = c.xy / c.w * 0.5 + 0.5;
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
        float sz = viewPos(suv).z;
        float inRange = smoothstep(0.0, 1.0, radius / max(abs(p.z - sz), 0.0001));
        occ += (sz > sp.z + bias ? 1.0 : 0.0) * inRange;
      }
      float ao = 1.0 - occ / 12.0;
      ao = mix(ao, 1.0, smoothstep(1200.0, 2600.0, dist)); // too far for the depth picture to be trusted
      gl_FragColor = vec4(ao, ao, ao, 1.0);
    }`;
  // Final picture: the scene, darkened by the smoothed corner shading, then toned for the screen.
  const COMP_FS = `uniform sampler2D tColor, tAO, tDepth; uniform vec2 uAoPx; uniform float uNear, uFar, uStrength; varying vec2 vUv;
    float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
    void main() {
      vec4 c = texture2D(tColor, vUv);
      float d0 = lin(texture2D(tDepth, vUv).x), sum = 0.0, wsum = 0.0;
      for (int x = -2; x < 2; x++) {
        for (int y = -2; y < 2; y++) {
          vec2 uv = vUv + (vec2(float(x), float(y)) + 0.5) * uAoPx;
          float w = max(0.02, 1.0 - min(1.0, abs(lin(texture2D(tDepth, uv).x) - d0) / (0.04 * d0)));
          sum += texture2D(tAO, uv).r * w;
          wsum += w;
        }
      }
      float ao = sum / wsum;
      gl_FragColor = vec4(c.rgb * mix(1.0, ao * ao, uStrength), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

  function setupLook() {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b6253, 1.5);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
    sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    scene.add(sun.target);
    Object.assign(U3, {
      uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
      uTime: { value: 0 }, uLight: { value: 1 }, uHeight: { value: null }, uHasHeight: { value: 0 }, uExt: { value: new THREE.Vector4(0, 0, 1, 1) },
    });
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
      uniforms: { uSun: U3.uSun, uSunCol: U3.uSunCol, uZenith: U3.uZenith, uHorizon: U3.uHorizon },
      vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthTest: false, depthWrite: false,
    }));
    skyMesh.frustumCulled = false;
    skyMesh.renderOrder = -1000;
    skyMesh.scale.setScalar(12000);
    scene.add(skyMesh);
    applySun();
  }
  // One water material per water level (the sea, and each lake that sits above it).
  function waterMat(level) {
    const key = level.toFixed(2);
    let m = waterMats.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: {
          uSun: U3.uSun, uSunCol: U3.uSunCol, uZenith: U3.uZenith, uHorizon: U3.uHorizon, uTime: U3.uTime, uLight: U3.uLight,
          uHeight: U3.uHeight, uHasHeight: U3.uHasHeight, uExt: U3.uExt, uLevel: { value: level },
          fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 }, fogDensity: { value: 0 },
        },
        vertexShader: WATER_VS, fragmentShader: WATER_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
      });
      m.color = new THREE.Color(0x3f7fa6); // what the exporter writes out for water
      m.opacity = 0.8;
      waterMats.set(key, m);
    }
    return m;
  }
  // The height of the ground as a picture, so the water knows where it is shallow.
  function rebuildWaterDepth() {
    if (!U3.uHeight) return;
    if (heightTex) heightTex.dispose();
    heightTex = null;
    U3.uHasHeight.value = 0;
    if (!Tn.exists()) return;
    const e = Tn.extent(), N = 512, data = new Float32Array(N * N);
    const sx = (e[2] - e[0]) / N, sy = (e[3] - e[1]) / N;
    for (let j = 0; j < N; j++) {
      const y = e[1] + (j + 0.5) * sy;
      for (let i = 0; i < N; i++) data[j * N + i] = Tn.groundAt(e[0] + (i + 0.5) * sx, y);
    }
    heightTex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.FloatType);
    heightTex.minFilter = heightTex.magFilter = renderer.extensions.has('OES_texture_float_linear') ? THREE.LinearFilter : THREE.NearestFilter;
    heightTex.needsUpdate = true;
    U3.uHeight.value = heightTex;
    U3.uHasHeight.value = 1;
    U3.uExt.value.set(e[0], e[1], 1 / (e[2] - e[0]), 1 / (e[3] - e[1]));
  }
  // Put the sun where the time of day says, and tint light, sky and haze to match.
  function applySun() {
    if (!sun) return;
    const hr = look.hour;
    const el = Math.max(0.1, 1.08 * Math.sin((Math.PI * (hr - 5.5)) / 13.5)), az = (Math.PI * (hr - 6)) / 13; // east, round by south, to west
    U3.uSun.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    const k = U.clamp((el - 0.1) / 0.5, 0, 1), day = k * k * (3 - 2 * k);
    const mixc = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), day);
    sun.color.copy(mixc(0xff9a50, 0xfff2dd));
    sun.intensity = 2.5 + 0.7 * day;
    hemi.color.copy(mixc(0xc8bfd6, 0xdfeeff));
    hemi.groundColor.copy(mixc(0x5a5048, 0x6b6253));
    hemi.intensity = 2.0 - 0.6 * day;
    U3.uSunCol.value.copy(sun.color);
    U3.uZenith.value.copy(mixc(0x46598a, 0x3b76c6));
    U3.uHorizon.value.copy(mixc(0xf0bc92, 0xc2d9ee));
    U3.uLight.value = 0.6 + 0.4 * day;
    scene.background.copy(U3.uHorizon.value);
    if (scene.fog) scene.fog.color.copy(U3.uHorizon.value);
  }
  V3.setHour = function (hr) {
    look.hour = U.clamp(+hr || 12, 6, 19);
    applySun();
    saveLook();
  };
  V3.setQuality = function (q) {
    look.quality = q === 'low' ? 'low' : 'high';
    saveLook();
    refreshHud();
  };
  // The shadow picture covers the part of the map the camera is looking at, and moves in whole
  // steps of its own grid so shadows stay still while the camera glides.
  function updateShadow() {
    const on = look.quality === 'high';
    if (renderer.shadowMap.enabled !== on) {
      renderer.shadowMap.enabled = on;
      sun.castShadow = on;
      scene.traverse((o) => {
        if (o.material && o !== skyMesh) o.material.needsUpdate = true;
      });
    }
    for (const [k, cast, recv] of [['ground', true, true], ['flat', false, true], ['roads', false, true], ['rail', false, true], ['buildings', true, true], ['trees', true, true]]) {
      const g = groups[k];
      if (!g) continue;
      g.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = cast;
        o.receiveShadow = recv;
      });
    }
    if (!on) return;
    const d = dirOf(), cp = camera.position, L = U3.uSun.value;
    let reach = cam.dist;
    if (V3.flying || reach < 1) reach = d[1] < -0.05 ? Math.min(900, (cp.y - Tn.groundAt(cp.x, -cp.z)) / -d[1]) : 300;
    const raw = U.clamp(reach * 1.3, 70, 2600), S = 70 * Math.pow(1.3, Math.ceil(Math.log(raw / 70) / Math.log(1.3)));
    const texel = (2 * S) / SHADOW_MAP;
    const fx = cp.x + d[0] * reach, fy = cp.y + d[1] * reach, fz = cp.z + d[2] * reach;
    // the light's own sideways and upward directions
    let rx = L.z, rz = -L.x;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    const ux = L.y * rz, uy = L.z * rx - L.x * rz, uz = -L.y * rx;
    const a = Math.round((fx * rx + fz * rz) / texel) * texel, b = Math.round((fx * ux + fy * uy + fz * uz) / texel) * texel, c = fx * L.x + fy * L.y + fz * L.z;
    const tx = rx * a + ux * b + L.x * c, ty = uy * b + L.y * c, tz = rz * a + uz * b + L.z * c;
    const back = S * 2 + 400;
    sun.target.position.set(tx, ty, tz);
    sun.position.set(tx + L.x * back, ty + L.y * back, tz + L.z * back);
    const sc = sun.shadow.camera;
    if (sc.right !== S) {
      sc.left = sc.bottom = -S;
      sc.right = sc.top = S;
      sc.near = 1;
      sc.far = back + S * 2 + 400;
      sc.updateProjectionMatrix();
    }
    sun.shadow.normalBias = texel * 1.6;
  }
  function ensurePost(w, hh) {
    if (!post) {
      const rt = new THREE.WebGLRenderTarget(w, hh, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, hh) });
      const ao = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(hh / 2), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
      const aoMat = new THREE.ShaderMaterial({
        uniforms: { tDepth: { value: rt.depthTexture }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } },
        vertexShader: QUAD_VS, fragmentShader: AO_FS, depthTest: false, depthWrite: false, toneMapped: false,
      });
      const compMat = new THREE.ShaderMaterial({
        uniforms: { tColor: { value: rt.texture }, tAO: { value: ao.texture }, tDepth: { value: rt.depthTexture }, uAoPx: { value: new THREE.Vector2() }, uNear: { value: 1 }, uFar: { value: 100 }, uStrength: { value: 0.85 } },
        vertexShader: QUAD_VS, fragmentShader: COMP_FS, depthTest: false, depthWrite: false,
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
      quad.frustumCulled = false;
      const sc = new THREE.Scene();
      sc.add(quad);
      post = { rt, ao, aoMat, compMat, quad, scene: sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), w, h: hh };
    } else if (post.w !== w || post.h !== hh) {
      post.rt.setSize(w, hh);
      post.ao.setSize(Math.ceil(w / 2), Math.ceil(hh / 2));
      post.w = w;
      post.h = hh;
    }
    post.aoMat.uniforms.uPx.value.set(1 / w, 1 / hh);
    post.compMat.uniforms.uAoPx.value.set(1 / Math.ceil(w / 2), 1 / Math.ceil(hh / 2));
  }
  const bufSize = { v: null };
  // Draw the scene to the screen with everything the current quality asks for.
  function drawScene() {
    U3.uTime.value = (performance.now() / 1000) % 3600;
    skyMesh.position.copy(camera.position);
    updateShadow();
    if (look.quality !== 'high') {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      V3.stats.tris = renderer.info.render.triangles;
      return;
    }
    const sz = renderer.getDrawingBufferSize(bufSize.v || (bufSize.v = new THREE.Vector2()));
    ensurePost(sz.x, sz.y);
    renderer.setRenderTarget(post.rt);
    renderer.render(scene, camera);
    V3.stats.tris = renderer.info.render.triangles;
    post.aoMat.uniforms.uProj.value.copy(camera.projectionMatrix);
    post.aoMat.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
    post.quad.material = post.aoMat;
    renderer.setRenderTarget(post.ao);
    renderer.render(post.scene, post.cam);
    post.compMat.uniforms.uNear.value = camera.near;
    post.compMat.uniforms.uFar.value = camera.far;
    post.quad.material = post.compMat;
    renderer.setRenderTarget(null);
    renderer.render(post.scene, post.cam);
  }

  async function init() {
    if (V3.ready) return;
    if (V3.loading) return V3.loading;
    V3.loading = (async () => {
      await loadThree();
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.domElement.tabIndex = 0;
      renderer.domElement.className = 'v3-canvas';
      host.prepend(renderer.domElement);
      scene = new THREE.Scene();
      const sky = new THREE.Color(0x9fc4e8);
      scene.background = sky;
      scene.fog = new THREE.Fog(sky, 1500, 9000);
      camera = new THREE.PerspectiveCamera(55, 1, 2, 30000);
      setupLook();
      mats.ground = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      mats.flat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      mats.building = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: sheetTexture() });
      mats.window = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
      mats.tree = new THREE.MeshLambertMaterial({ flatShading: true });
      mats.mask = new THREE.ShaderMaterial({
        vertexShader: 'attribute vec3 bid; varying vec3 v; void main(){ v = bid; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 v; void main(){ gl_FragColor = vec4(v, 1.0); }',
        side: THREE.DoubleSide,
      });
      mats.black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
      for (const k of ['ground', 'water', 'roads', 'rail', 'buildings', 'windows', 'trees']) scene.add((groups[k] = new THREE.Group()));
      bindInput(renderer.domElement);
      // start above whatever the 2D view is showing
      V3.lookAt(V.cam.x, V.cam.y, U.clamp(Math.max(V.w, V.h) / V.cam.zoom / 2, 60, 2500), 0, -38);
      V3.ready = true;
      raf = requestAnimationFrame(frame);
    })();
    return V3.loading;
  }

  // ---- snapshots from the 3D camera ----------------------------------------------------------

  // Render the current (or a saved) camera to canvases: {image, mask, maskIds, size}. The mask
  // paints each visible building in a colour that encodes its index, hidden behind whatever
  // stands in front of it.
  V3.capture = async function (widthPx, camState, aspect) {
    await init();
    const saved = V3.camera(), wasFly = V3.flying;
    if (camState) {
      V3.flying = false;
      V3.setCamera(camState);
    }
    for (let i = 0; i < 4 && V3.pending(); i++) {
      lastTerrainEdit = 0;
      sync();
    }
    const el = renderer.domElement, size = new THREE.Vector2();
    renderer.getSize(size);
    const ratio = renderer.getPixelRatio();
    const asp = aspect || (size.x / size.y) || 16 / 9;
    const w = Math.round(widthPx), hh = Math.round(widthPx / asp);
    const image = document.createElement('canvas'), mask = document.createElement('canvas');
    image.width = mask.width = w;
    image.height = mask.height = hh;
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(w, hh, false);
      camera.aspect = w / hh;
      applyCamera();
      for (const ch of buildingChunks.values()) ch.windows.visible = true;
      drawScene();
      image.getContext('2d').drawImage(el, 0, 0);
      renderer.shadowMap.autoUpdate = false; // the mask passes below need no shadows
      // mask pass: off-screen, no anti-aliasing, raw colours
      const target = new THREE.WebGLRenderTarget(w, hh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
      const swapped = [], maskIds = [];
      scene.traverse((o) => {
        if (!o.isMesh) return;
        swapped.push([o, o.material, o.visible]);
        if (o.parent === groups.buildings) return;
        if (o.parent === groups.windows || o.parent === groups.water || o === skyMesh) o.visible = false;
        else o.material = mats.black;
      });
      // one mask per chunk would reuse indices, so render chunk by chunk with an index offset
      const bg = scene.background, fog = scene.fog;
      scene.background = new THREE.Color(0x000000);
      scene.fog = null;
      const px = new Uint8Array(w * hh * 4), out = new Uint8ClampedArray(w * hh * 4), part = new Uint8Array(w * hh * 4);
      const meshes = groups.buildings.children.slice();
      for (const m of meshes) m.visible = false;
      for (const m of meshes) {
        m.visible = true;
        m.material = mats.mask;
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(target, 0, 0, w, hh, part);
        const base = maskIds.length;
        let used = false;
        for (let i = 0; i < part.length; i += 4) {
          const n = part[i] | (part[i + 1] << 8) | (part[i + 2] << 16);
          if (!n) continue;
          const id = n + base;
          px[i] = id & 255;
          px[i + 1] = (id >> 8) & 255;
          px[i + 2] = (id >> 16) & 255;
          px[i + 3] = 255;
          used = true;
        }
        if (used) maskIds.push(...m.userData.ids);
        m.material = mats.black; // it still hides the chunks drawn after it
      }
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      for (const [o, mat, vis] of swapped) {
        o.material = mat;
        o.visible = vis;
      }
      scene.background = bg;
      scene.fog = fog;
      target.dispose();
      for (let y = 0; y < hh; y++) out.set(px.subarray((hh - 1 - y) * w * 4, (hh - y) * w * 4), y * w * 4); // GL rows run bottom-up
      mask.getContext('2d').putImageData(new ImageData(out, w, hh), 0, 0);
      return { image, mask, maskIds, size: { w, h: hh }, camera: camState || saved, aspect: asp };
    } finally {
      renderer.setPixelRatio(ratio);
      renderer.setSize(size.x, size.y, true);
      camera.aspect = size.x / size.y;
      if (camState) {
        V3.setCamera(saved);
        V3.flying = wasFly;
      }
      V3.resized = true;
    }
  };

  // ---- layout and controls -------------------------------------------------------------------

  function refreshHud() {
    if (!hud) return;
    hud.replaceChildren(
      h('div', { class: 'v3-bar' },
        ui.chip('Orbit', !V3.flying, 'Drag to turn around a point · wheel zooms · Shift-drag or middle-drag pans · WASD moves', () => setFly(false)),
        ui.chip('Fly', V3.flying, 'Drag to look · WASD to fly · Q / E down / up · Shift is faster (F)', () => setFly(true)),
        h('button', { class: 'chip', title: 'Move the 3D camera to what the 2D map is showing', onclick: () => { setFly(false); V3.lookAt(V.cam.x, V.cam.y); } }, 'Go to 2D view'),
h('label', { class: 'v3-sun', title: 'Time of day: moves the sun and its shadows' }, 'Sun',
          h('input', { type: 'range', min: '6', max: '19', step: '0.25', value: String(look.hour), oninput: (ev) => V3.setHour(ev.target.value) })),
        ui.chip('Shadows', look.quality === 'high', 'Shadows and soft shading in corners. Turn off if the 3D view feels slow.', () => V3.setQuality(look.quality === 'high' ? 'low' : 'high')),
        h('button', { class: 'chip', id: 'v3-snapshot', title: 'Take a picture from this camera to mark up and export', onclick: () => MB.snapshots.create3d() }, 'Snapshot')),
      h('div', { class: 'v3-stats' }, ''),
      h('div', { class: 'v3-help' }, V3.flying ? 'Drag: look · W A S D: fly · Q / E: down / up · Shift: faster · F: back to orbit' : 'Drag: orbit · right-drag: look · wheel: zoom · Shift-drag: pan · W A S D: move · F: fly · click a building to select it'));
  }
  V3.setMode = async function (mode) {
    if (mode === V3.mode) return;
    V3.mode = mode;
    const app = document.getElementById('app');
    app.classList.toggle('v3-split', mode === 'split');
    app.classList.toggle('v3-full', mode === 'full');
    localStorage.setItem('mb.view3d', mode);
    refreshButtons();
    window.dispatchEvent(new Event('resize'));
    if (mode !== 'off') {
      await init();
      refreshHud();
      V3.resized = true;
    }
    V.request();
  };
  let buttons = null;
  function refreshButtons() {
    if (!buttons) return;
    for (const b of buttons.children) b.classList.toggle('on', b.dataset.mode === V3.mode);
  }
  ui.topbarExtras.push(() => {
    buttons = h('div', { class: 'seg', id: 'v3-modes' }, [['off', '2D', 'Map only'], ['split', 'Split', 'Map and 3D side by side'], ['full', '3D', '3D only']].map(([m, label, tip]) => h('button', { class: 'btn' + (V3.mode === m ? ' on' : ''), dataset: { mode: m }, title: tip + ' (Tab cycles)', onclick: () => V3.setMode(m) }, label)));
    return buttons;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || ui.modalOpen() || V.isTyping(e) || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    V3.setMode({ off: 'split', split: 'full', full: 'off' }[V3.mode]);
  });
  V3.mount = function () {
    host = h('section', { id: 'stage3d' }, (hud = h('div', { class: 'v3-hud' })));
    document.getElementById('stage').after(host);
  };
  V3.mount();
  // Plain triangle data for every mesh in the scene, instanced windows and trees baked out, in
  // the scene's own space (metres, Y up, east = +X, north = -Z). Used by the glTF exporter.
  V3.exportMeshes = async function (include) {
    await init();
    for (let i = 0; i < 6 && V3.pending(); i++) {
      lastTerrainEdit = 0;
      sync();
    }
    const out = [];
    const m4 = new THREE.Matrix4(), inst = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), c3 = new THREE.Color();
    for (const k of Object.keys(groups)) {
      if (include && include[k] === false) continue;
      let serial = 0;
      groups[k].traverse((o) => {
        if (!o.isMesh || (!o.visible && k !== 'windows')) return;
        const g = o.geometry, pos = g.getAttribute('position');
        if (!pos || !pos.count) return;
        const nor = g.getAttribute('normal'), vcol = o.material.vertexColors ? g.getAttribute('color') : null;
        o.updateWorldMatrix(true, false);
        // the part of the buffers actually drawn
        const dr = g.drawRange || { start: 0, count: Infinity };
        let index = null, v0 = 0, vn = pos.count;
        if (g.index) index = g.index.array.slice(dr.start, Math.min(g.index.count, dr.start + dr.count));
        else {
          v0 = dr.start;
          vn = Math.min(pos.count - v0, dr.count);
        }
        if (!vn || (index && !index.length)) return;
        const copies = o.isInstancedMesh ? o.count : 1;
        if (!copies) return;
        const position = new Float32Array(copies * vn * 3), normal = nor ? new Float32Array(copies * vn * 3) : null;
        const hasCol = !!vcol || (o.isInstancedMesh && !!o.instanceColor);
        const color = hasCol ? new Float32Array(copies * vn * 3) : null;
        const outIndex = index ? new Uint32Array(copies * index.length) : null;
        for (let c = 0; c < copies; c++) {
          m4.copy(o.matrixWorld);
          if (o.isInstancedMesh) {
            o.getMatrixAt(c, inst);
            m4.multiply(inst);
            if (o.instanceColor) o.getColorAt(c, c3);
            else c3.setRGB(1, 1, 1);
          }
          n3.getNormalMatrix(m4);
          const base = c * vn * 3;
          for (let i = 0; i < vn; i++) {
            v.fromBufferAttribute(pos, v0 + i).applyMatrix4(m4);
            position[base + i * 3] = v.x;
            position[base + i * 3 + 1] = v.y;
            position[base + i * 3 + 2] = v.z;
            if (normal) {
              v.fromBufferAttribute(nor, v0 + i).applyMatrix3(n3).normalize();
              if (!v.lengthSq()) v.set(0, 1, 0);
              normal[base + i * 3] = v.x;
              normal[base + i * 3 + 1] = v.y;
              normal[base + i * 3 + 2] = v.z;
            }
            if (color) {
              const r = vcol ? vcol.getX(v0 + i) : 1, gg = vcol ? vcol.getY(v0 + i) : 1, b = vcol ? vcol.getZ(v0 + i) : 1;
              color[base + i * 3] = o.isInstancedMesh ? r * c3.r : r;
              color[base + i * 3 + 1] = o.isInstancedMesh ? gg * c3.g : gg;
              color[base + i * 3 + 2] = o.isInstancedMesh ? b * c3.b : b;
            }
          }
          if (outIndex) for (let i = 0; i < index.length; i++) outIndex[c * index.length + i] = index[i] + c * vn;
        }
        let normalOut = normal;
        if (!normalOut) {
          // flat-shaded meshes carry no normals: work smooth ones out from the triangles
          normalOut = new Float32Array(position.length);
          const nt = outIndex ? outIndex.length : position.length / 3;
          for (let i = 0; i < nt; i += 3) {
            const a = (outIndex ? outIndex[i] : i) * 3, b = (outIndex ? outIndex[i + 1] : i + 1) * 3, c = (outIndex ? outIndex[i + 2] : i + 2) * 3;
            const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
            const wx = position[c] - position[a], wy = position[c + 1] - position[a + 1], wz = position[c + 2] - position[a + 2];
            const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
            for (const p of [a, b, c]) {
              normalOut[p] += nx;
              normalOut[p + 1] += ny;
              normalOut[p + 2] += nz;
            }
          }
          for (let i = 0; i < normalOut.length; i += 3) {
            const l = Math.hypot(normalOut[i], normalOut[i + 1], normalOut[i + 2]) || 1;
            normalOut[i] /= l;
            normalOut[i + 1] /= l;
            normalOut[i + 2] /= l;
            if (!(normalOut[i] || normalOut[i + 1] || normalOut[i + 2])) normalOut[i + 1] = 1;
          }
        }
        const mc = o.material.color;
        out.push({
          name: k + '_' + serial++, group: k, position, normal: normalOut, color, index: outIndex,
          material: { name: k, color: color || !mc ? [1, 1, 1] : [mc.r, mc.g, mc.b], opacity: o.material.transparent ? o.material.opacity : 1 },
        });
      });
    }
    return out;
  };
  V3.debug = () => ({ groups, scene, camera, renderer, buildingChunks, groundChunks, dirty });
})();
