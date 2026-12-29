// Export (M6). Two things leave the editor:
//   1. a glTF binary (.glb) of the 3D view, a quick block-out that opens in any engine;
//   2. an engine package: world.json (gameplay data, resolved buildings, graded roads), the
//      heightmap as its own 16-bit PNG, a style-name manifest, forest density areas and tiling
//      metadata for streaming. Reference cards and snapshots are left out.
// Everything is read from the world; nothing here changes it.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, B = MB.buildings, ui = MB.ui;
  const h = U.h;
  const Ex = (MB.exporter = { TILE: 256 });
  const enc = new TextEncoder();
  const r2 = (v) => Math.round(v * 100) / 100;
  const safeName = () => (D.world.meta.name || 'world').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'world';

  // ---- glTF binary ---------------------------------------------------------------------------

  // meshes: [{name, group, position, normal, color (rgb floats, linear), index, material}]
  // Returns a Blob. glTF is metres, Y up, right-handed; the scene is already in that space.
  Ex.glbFromMeshes = function (meshes, extras) {
    const parts = [], views = [], accessors = [], gMeshes = [], nodes = [], materials = [], matIndex = new Map();
    let offset = 0;
    const view = (typed, target) => {
      const pad = (4 - (offset % 4)) % 4;
      if (pad) {
        parts.push(new Uint8Array(pad));
        offset += pad;
      }
      views.push(Object.assign({ buffer: 0, byteOffset: offset, byteLength: typed.byteLength }, target ? { target } : {}));
      parts.push(typed);
      offset += typed.byteLength;
      return views.length - 1;
    };
    const groupNodes = new Map();
    const root = { name: (extras && extras.name) || 'Map', children: [] };
    nodes.push(root);
    for (const m of meshes) {
      const count = m.position.length / 3;
      if (!count) continue;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < m.position.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const val = m.position[i + k];
          if (val < min[k]) min[k] = val;
          if (val > max[k]) max[k] = val;
        }
      }
      const attributes = {};
      accessors.push({ bufferView: view(m.position, 34962), componentType: 5126, count, type: 'VEC3', min, max });
      attributes.POSITION = accessors.length - 1;
      if (m.normal) {
        accessors.push({ bufferView: view(m.normal, 34962), componentType: 5126, count, type: 'VEC3' });
        attributes.NORMAL = accessors.length - 1;
      }
      if (m.color) {
        // vertex colours as normalised 16-bit RGBA
        const c = new Uint16Array(count * 4);
        for (let i = 0; i < count; i++) {
          c[i * 4] = Math.round(U.clamp(m.color[i * 3], 0, 1) * 65535);
          c[i * 4 + 1] = Math.round(U.clamp(m.color[i * 3 + 1], 0, 1) * 65535);
          c[i * 4 + 2] = Math.round(U.clamp(m.color[i * 3 + 2], 0, 1) * 65535);
          c[i * 4 + 3] = 65535;
        }
        accessors.push({ bufferView: view(c, 34962), componentType: 5123, normalized: true, count, type: 'VEC4' });
        attributes.COLOR_0 = accessors.length - 1;
      }
      const prim = { attributes, mode: 4 };
      if (m.index) {
        accessors.push({ bufferView: view(m.index, 34963), componentType: 5125, count: m.index.length, type: 'SCALAR' });
        prim.indices = accessors.length - 1;
      }
      const mat = m.material || { name: 'default', color: [1, 1, 1], opacity: 1 };
      const key = JSON.stringify(mat);
      if (!matIndex.has(key)) {
        matIndex.set(key, materials.length);
        materials.push(Object.assign({ name: mat.name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [mat.color[0], mat.color[1], mat.color[2], mat.opacity], metallicFactor: 0, roughnessFactor: 1 } }, mat.opacity < 1 ? { alphaMode: 'BLEND' } : {}));
      }
      prim.material = matIndex.get(key);
      gMeshes.push({ name: m.name, primitives: [prim] });
      nodes.push({ name: m.name, mesh: gMeshes.length - 1 });
      const meshNode = nodes.length - 1;
      const gname = m.group || 'map';
      if (!groupNodes.has(gname)) {
        nodes.push({ name: gname, children: [] });
        groupNodes.set(gname, nodes.length - 1);
        root.children.push(nodes.length - 1);
      }
      // the mesh node was pushed just before any new group node
      nodes[groupNodes.get(gname)].children.push(meshNode);
    }
    const tail = (4 - (offset % 4)) % 4;
    if (tail) {
      parts.push(new Uint8Array(tail));
      offset += tail;
    }
    const json = {
      asset: { version: '2.0', generator: 'Open World Map Builder' },
      extras: Object.assign({ units: 'meters', up: '+Y', east: '+X', north: '-Z' }, extras || {}),
      scene: 0, scenes: [{ name: root.name, nodes: [0] }], nodes, meshes: gMeshes, materials, accessors, bufferViews: views, buffers: [{ byteLength: offset }],
    };
    if (!gMeshes.length) {
      delete root.children; // glTF does not allow empty lists
      delete json.meshes;
      delete json.materials;
      delete json.accessors;
      delete json.bufferViews;
      delete json.buffers;
    }
    let jb = enc.encode(JSON.stringify(json));
    const jpad = (4 - (jb.length % 4)) % 4;
    if (jpad) {
      const padded = new Uint8Array(jb.length + jpad).fill(0x20);
      padded.set(jb);
      jb = padded;
    }
    const head = new DataView(new ArrayBuffer(20));
    head.setUint32(0, 0x46546c67, true); // 'glTF'
    head.setUint32(4, 2, true);
    head.setUint32(8, 12 + 8 + jb.length + (offset ? 8 + offset : 0), true);
    head.setUint32(12, jb.length, true);
    head.setUint32(16, 0x4e4f534a, true); // 'JSON'
    const out = [head, jb];
    if (offset) {
      const bh = new DataView(new ArrayBuffer(8));
      bh.setUint32(0, offset, true);
      bh.setUint32(4, 0x004e4942, true); // 'BIN'
      out.push(bh, ...parts);
    }
    return new Blob(out, { type: 'model/gltf-binary' });
  };
  // How a rail segment is built, from its pack (Rail.spec): {} for a plain one-track line, else
  // {tracks: {count, gauge, offsets}, sleepers, overhead: {style, portals: [{at, z, normal, mastOffset}]}}
  Ex.railBuild = function (s) {
    const Rail = MB.rail, sp = Rail.spec(s), r2 = U.r2;
    // a straddle-beam monorail: its beams (one per track, top = the centreline's height) and piers
    if (Rail.monorail(s)) return { tracks: { count: sp.tracks, offsets: Rail.trackOffsets(sp).map(r2) }, monorail: { beam: { width: Rail.BEAM.wide, depth: Rail.BEAM.deep }, piers: Rail.monorailPiers(s).map((p) => ({ at: [p.x, p.y], s: p.s, tangent: [r2(p.tx), r2(p.ty)] })) } };
    if (sp.tracks === 1 && !sp.overhead && !sp.sleepers && sp.gauge === 1.435) return {};
    const o = { tracks: { count: sp.tracks, gauge: sp.gauge, offsets: Rail.trackOffsets(sp).map(r2) }, bedHalfWidth: r2(Rail.bedHalf(s, sp)), sleepers: sp.sleepers };
    if (sp.overhead) o.overhead = { style: sp.overhead, contactHeight: 5.1, portals: Rail.portals(s, sp).map((p) => ({ at: [r2(p.x), r2(p.y)], z: r2(p.z), normal: [r2(p.nx), r2(p.ny)], mastOffset: r2(p.mast) })) };
    // the pack's train (a car style the 3D view draws: Tokyo's commuter cars, the rural diesel
    // railcar 'jp-dmu') and its platform canopies' colour when the pack sets one (save v101)
    if (s.railType === 'commuter' && s.grade !== 'street') {
      const g = Rail.geo(s), mid = G.polyAt(g.poly, g.cum, g.len / 2), tr = Rail.transitAt(mid.x, mid.y);
      if (tr && tr.commuter) o.car = tr.commuter;
    }
    if (sp.canopy) o.platformCanopy = sp.canopy;
    return o;
  };
  // The 3D view as a .glb. include: {ground, water, roads, rail, buildings, windows, trees} (false leaves one out)
  Ex.glb = async function (include) {
    const meshes = await MB.view3d.exportMeshes(include);
    // (a works' yard is only drawn near the camera: every one goes in here, its plain shapes)
    if (MB.worksLive && MB.worksLive.plain && !(include && include.buildings === false)) for (const b of D.world.buildings) {
      if (MB.worksLive.has(b)) meshes.push(...(await MB.worksLive.plain(b)));
    }
    let tris = 0;
    for (const m of meshes) tris += (m.index ? m.index.length : m.position.length / 3) / 3;
    const blob = Ex.glbFromMeshes(meshes, { name: D.world.meta.name || 'Map', triangles: Math.round(tris) });
    blob.triangles = Math.round(tris);
    blob.meshCount = meshes.length;
    return blob;
  };

  // ---- the engine's world.json ---------------------------------------------------------------

  const tileKey = (x, y) => Math.floor(x / Ex.TILE) + '_' + Math.floor(y / Ex.TILE);
  const count = (map, k) => k != null && map.set(k, (map.get(k) || 0) + 1);
  const named = (map) => [...map].sort((a, b) => b[1] - a[1]).map(([name, uses]) => ({ name, uses }));

  // opts.forestTrees: also list every forest/park tree individually (default: density areas only)
  Ex.build = async function (opts) {
    opts = opts || {};
    const w = D.world, Tn = MB.terrain, TG = MB.treegen, M = MB.markings, Rail = MB.rail;
    if (Tn.exists()) await Tn.flush();
    if (MB.view3d && MB.view3d.loadThree) await MB.view3d.loadThree(); // buildings' openings are laid out by the 3D view's code
    const zAt = (x, y) => r2(Tn.groundAt(x, y));
    const out = {
      format: 'open-world-map-builder/engine-package', formatVersion: 1, formatRevision: Ex.FORMAT_REVISION, worldVersion: w.version,
      generator: { app: 'open-world-map-builder', build: Ex.build_id() },
      meta: Object.assign({}, w.meta, { exported: new Date().toISOString() }),
      coordinates: { units: 'meters', x: 'east', y: 'north', z: 'up', origin: 'map centre', angles: 'degrees, anticlockwise from east' },
      styleLibrary: U.clone(w.styleLibrary),
      // the shared materials the packs' colour lists name as '@name' (resolved buildings carry plain colours)
      sharedPalettes: U.clone(MB.defaults.palettes || {}),
    };

    // terrain: the heightmap goes out as its own file
    const tm = Tn.exists() ? Tn.meta() : null;
    let heightPng = null;
    if (tm && tm.heightmapPng16) {
      heightPng = MB.mappy.fromBase64(tm.heightmapPng16);
      out.terrain = {
        heightmapFile: 'heightmap.png', bitDepth: 16, samples: tm.size, sampleMeters: tm.sampleMeters, originX: tm.originX, originY: tm.originY, sizeMeters: (tm.size - 1) * tm.sampleMeters,
        minHeight: tm.minHeight, maxHeight: tm.maxHeight, seaLevel: tm.seaLevel, realSeaLevel: tm.realSeaLevel || 0, firstRow: 'north',
        decode: 'height in metres = minHeight + (pixel / 65535) * (maxHeight - minHeight); column 0 is the west edge, row 0 the north edge',
        note: 'This is the painted ground. Roads, rail and building pads are graded on top of it in the editor; their heights are given per road point and per building (groundHeight).',
      };
    } else out.terrain = { heightmapFile: null, flatHeight: Tn.BASE, seaLevel: 0, realSeaLevel: 0 };
    // a map over 2 km: 2 m detail tiles where the ground was shaped, each its own PNG
    const detailPngs = [];
    if (tm && tm.detail && tm.detail.tiles && Object.keys(tm.detail.tiles).length) {
      const list = [];
      for (const [name, v] of Object.entries(tm.detail.tiles)) {
        const [ix, iy] = name.split(',').map(Number), file = 'terrain/detail/' + ix + '_' + iy + '.png';
        detailPngs.push({ path: file, data: MB.mappy.fromBase64(v.png16) });
        list.push({ ix, iy, file, minHeight: v.min, maxHeight: v.max });
      }
      out.terrain.detail = {
        sampleMeters: Tn.FINE, tileSamples: Tn.TILE / Tn.FINE, tileMeters: Tn.TILE, bitDepth: 16, firstRow: 'north', tiles: list,
        decode: 'Inside a listed tile its heights replace the heightmap. Pixel (column i, row r) of tile (ix, iy) is the height at x = (ix * tileSamples + i) * sampleMeters, y = (iy * tileSamples + tileSamples - 1 - r) * sampleMeters: minHeight + (pixel / 65535) * (maxHeight - minHeight). The sample at the tile\'s east and north edges belongs to the next tile (or the heightmap).',
      };
    }
    out.water = U.clone(w.water);
    out.biomeRegions = U.clone(w.biomeRegions);

    // roads: stored data plus everything resolved (limits, lanes, widths, graded centre line)
    const laneIds = new Map(); // seg id -> [{id, dir, index, offset}]
    for (const s of w.roads.segments) laneIds.set(s.id, R.lanes(s).map((l) => ({ id: s.id + ':' + l.dir + ':' + l.index, dir: l.dir, index: l.index, offset: r2(l.offset) })));
    const connections = [];
    for (const n of w.roads.nodes) {
      if (R.segsAt(n.id).length < 2) continue;
      const custom = new Set(w.roads.laneConnections.filter((c) => c.node === n.id).map((c) => c.from));
      for (const [from, to] of M.connections(n.id)) connections.push({ node: n.id, from, to: [...to], edited: custom.has(from) });
    }
    out.roads = {
      // which side traffic keeps to: lane offsets, one-side parking, ring circulation and ramp
      // merges already follow it; an engine reads a lane's side from its offset
      driveSide: R.driveSide(),
      nodes: w.roads.nodes.map((n) => {
        const o = Object.assign({}, n, { z: zAt(n.x, n.y), segments: R.segsAt(n.id).map((s) => s.id) });
        // a scramble crossing's walks (a -> b is the way across, w the zebra's width) and stop lines
        const sc = n.scramble && M.scramble ? M.scramble(n.id) : null, pt = (p) => [r2(p[0]), r2(p[1])];
        if (sc) o.scrambleLayout = { walks: sc.walks.map((k) => ({ a: pt(k.a), b: pt(k.b), width: k.w, diagonal: !!k.diagonal })), stopLines: sc.stops.map((k) => ({ a: pt(k.a), b: pt(k.b) })) };
        return o;
      }),
      segments: w.roads.segments.map((s) => {
        const t = R.type(s), d = R.dims(s, t), prof = Tn.roadProfile(s);
        return Object.assign(U.clone(s), {
          resolved: {
            speedLimitMph: R.speedLimit(s), oneWay: !!t.oneWay, service: !!t.service, surface: t.surface, laneCount: d.lanes, laneWidth: t.laneWidth,
            roadwayWidth: r2(d.roadway), totalWidth: r2(d.total), sidewalkWidth: r2(d.sidewalk), vergeWidth: r2(d.verge), streetTreeSpacing: d.treeSpacing, medianWidth: t.median || 0, parking: d.parkSides === 2 ? 'both' : d.parkSides === 1 ? 'one' : 'none', parkingStyle: d.parkSides ? d.parkStyle : null, parkingWidth: r2(d.parkW), parkingSpaces: R.parkCount(s), laneShift: r2(d.shift),
            length: r2(R.geo(s).len), lanes: laneIds.get(s.id),
            centerline: prof.map((p) => [r2(p.x), r2(p.y), r2(p.z)]), bridge: prof.some((p) => p.bridge),
          },
        });
      }),
      laneConnections: connections,
      markings: U.clone(w.roads.markings),
    };
    // Roundabouts: the ring is ordinary one-way road segments (above); this lists what belongs together.
    const RBm = MB.roundabouts;
    out.roundabouts = (w.roundabouts || []).map((rb) => {
      const sh = RBm.shape(rb);
      return {
        id: rb.id, name: rb.name || null, size: sh.size.id, center: [rb.x, rb.y, zAt(rb.x, rb.y)],
        outerDiameter: sh.size.d, ringRadius: r2(sh.radius), ringWidth: r2(sh.width), ringLanes: sh.lanes, islandRadius: r2(sh.island), island: 'grass',
        circulation: RBm.CIRCULATION, trafficSide: R.driveSide(),
        ringSegments: RBm.ringSegs(rb).map((s) => s.id), ringNodes: RBm.ringNodes(rb).map((n) => n.id),
        arms: RBm.arms(rb).map((a) => ({ segment: a.seg.id, node: a.node.id, bearing: r2((Math.atan2(a.dir[1], a.dir[0]) * 180) / Math.PI), twoWay: a.twoWay, entersHere: a.twoWay || a.seg.to === a.node.id, exitsHere: a.twoWay || a.seg.from === a.node.id, yield: true, splitterIsland: a.twoWay })),
      };
    });
    out.footpaths = U.clone(w.footpaths).map((f) => {
      const pts = f.points || f.path || f.polyline;
      const pt = MB.paths.type(f);
      return pts ? Object.assign(f, { pathType: pt.id, heights: pts.map((p) => zAt(p[0], p[1])), resolved: { type: pt.id, name: pt.name, width: MB.paths.width(f), surface: pt.surface, length: r2(G.polyLen(pts)) } }) : f;
    });
    out.objects = U.clone(w.objects || []).map((o) => {
      const a = MB.objects.asset(o), sz = MB.objects.size(o), b = MB.objects.build(o);
      const isVeh = a && (a.vehicle || a.vehicleDesign);
      const paints = isVeh ? { paint: MB.objects.paintOf(o), interior: MB.objects.interiorOf(o), paint2: a.twoTone ? MB.objects.paint2Of(o) : undefined } : null;
      return Object.assign(o, { z: zAt(o.x, o.y), resolved: {
        name: a ? a.name : o.asset,
        model: a && a.personDesign ? 'people/' + a.personDesign + '.glb' : a && !isVeh ? 'assets/props/' + a.id + '.glb' : null,
        person: a && a.personDesign ? { design: a.personDesign, pose: o.pose || 'stand', facingDeg: o.angle || 0 } : undefined,
        vehicle: a && a.vehicle ? Object.assign({ shape: a.vehicle }, paints) : undefined,
        vehicleDesign: a && a.vehicleDesign ? Object.assign({ design: a.vehicleDesign }, paints) : undefined,
        // a rideable model (SCOOTER_PLAN.md): its ride settings (the model's extras.ride), the
        // body paint and whether it stands folded
        ride: a && a.rideable ? U.clone(a.ride) : undefined,
        paint: a && a.paintable && !isVeh ? MB.objects.paintOf(o) : undefined,
        folded: a && a.rideable ? !!o.folded : undefined,
        scale: MB.objects.scaleOf(o), length: sz[0], width: sz[1], height: sz[2], outline: b.outline } });
    });
    out.sports = U.clone(w.sports || []).map((f) => {
      const st = MB.sports.type(f), b = MB.sports.build(f);
      return Object.assign(f, { z: zAt(f.x, f.y), resolved: { kind: st.id, name: st.name, size: st.size, scale: MB.sports.scaleOf(f), outline: b.outline, lines: b.lines.map((l) => ({ points: l.pts, width: l.w, closed: l.closed })) } });
    });
    out.surfaces = U.clone(w.surfaces || []).map((s) => {
      const st = MB.surfaces.type(s);
      return Object.assign(s, { kind: st.id, resolved: { kind: st.id, name: st.name, group: st.group, pattern: st.pat, color: st.color, raisedAboveWater: st.raised || 0, patternAngleDeg: Math.round((MB.surfaces.angle(s) * 180) / Math.PI), parking: st.parking ? (() => { const pk = MB.surfaces.parking(s); return { spaces: pk.count, stallAngleDeg: s.stallAngle || 90, stalls: pk.spaces, lines: pk.lines }; })() : undefined } });
    });
    out.fences = U.clone(w.fences || []).map((f) => {
      const ft = MB.fences.type(f);
      return Object.assign(f, { style: ft.id, heights: f.points.map((p) => zAt(p[0], p[1])), resolved: { style: ft.id, name: ft.name, group: ft.group, kind: ft.kind, height: MB.fences.height(f), width: ft.width, length: r2(G.polyLen(f.points)), ...(ft.id === 'floodwall' && MB.fences.floodgates ? { floodgates: MB.fences.floodgates(f).gates } : {}) } });
    });
    out.rail = {
      nodes: w.rail.nodes.map((n) => Object.assign({}, n)),
      // an aerial line's centerline runs along the ground under it; its cable is given by its supports
      segments: w.rail.segments.map((s) => Object.assign(U.clone(s), { resolved: Object.assign({ centerline: Tn.railProfile(s).map((p) => [r2(p.x), r2(p.y), r2(p.z)]), length: r2(Rail.geo(s).len) }, Ex.railBuild(s), Rail.aerial(s) ? { aerial: { cableSpacing: Rail.type(s.railType).width, supports: Rail.aerialSupports(s).map((p) => Object.assign({ kind: p.kind, at: [r2(p.x), r2(p.y)], ground: r2(p.ground), cableZ: r2(p.z) }, p.base ? { base: true } : {})) } } : {}) })),
      lines: U.clone(w.rail.lines),
      // (since save v68) a surface station's platforms, and its building and ticket gates where its pack builds one
      stations: U.clone(w.rail.stations).map((st) => { const L = Rail.stationLayout(st); return L ? Object.assign(st, { resolved: Object.assign({ platformHalfLength: r2(L.half), platforms: L.platforms }, L.building ? { building: { type: L.building.type, center: [r2(L.building.x), r2(L.building.y)], footprint: L.building.footprint, face: L.building.face, floorHeight: 1.0, forecourt: L.building.forecourt }, gates: L.gates.map((g) => [g.x, g.y]) } : {}, L.halt ? { halt: true, shelters: L.shelters.map((q) => ({ footprint: q.footprint, face: q.face })) } : {}, L.loop ? { passingLoop: { side: L.loop.side, trackSpacing: L.loop.d, from: r2(L.loop.s0), to: r2(L.loop.s1), turnout: L.loop.T } } : {}, L.walkway ? { walkway: { ramps: L.walkway.ramps.map((r) => r.poly), deck: L.walkway.deck } } : {}, L.footbridge ? { footbridge: { deck: L.footbridge.deck, floorAboveRail: r2(L.footbridge.under + 0.3), stairs: L.footbridge.stairs.map((q) => ({ top: q.top, bottom: q.bottom, width: q.width })) } } : {}, L.concourse ? { concourse: { footprint: L.concourse.footprint, floorAbovePlatform: L.concourse.z, columns: L.concourse.columns, stairs: L.concourse.stairs.map((q) => ({ top: q.top, bottom: q.bottom, width: q.width })) } } : {}) }) : st; }),
      // (since save v68) every level crossing laid out, and the mesh fence a pack runs along its lines
      crossings: Rail.crossings().filter((c) => c.kind === 'level').map((c) => Rail.crossingLayout(c)).filter(Boolean).map((L) => ({ rail: L.rail, road: L.road, at: [r2(L.x), r2(L.y)], style: L.style, reach: L.reach, panel: L.panel, stopLines: L.stopLines, posts: L.posts.map((p) => ({ at: [p.x, p.y], face: p.face })), arms: L.arms.map((a) => ({ at: [a.x, a.y], dir: a.dir, length: a.length, raised: true })), signs: L.signs.map((g) => ({ at: [g.x, g.y], face: g.face, kind: g.kind })) })),
      lineFences: Rail.lineFences().map((f) => ({ rail: f.segment, points: f.points, style: f.style, height: f.height })),
    };
    out.zones = U.clone(w.zones);
    out.lots = U.clone(w.lots);
    const keys = new Map();
    const rooms = await Ex.roomsReady(w), yards = await Ex.yardsReady(w);
    out.buildings = w.buildings.filter((b) => b.resolved && b.resolved.footprint.length >= 3).map((b) => {
      const c = P.centroid(b.resolved.footprint);
      const gh = r2(MB.surfaces && MB.surfaces.liftPad ? MB.surfaces.liftPad(b, Tn.padHeight(b)) : Tn.padHeight(b));
      const o = Object.assign(U.clone(b), { key: Ex.buildingKey(b, keys), groundHeight: gh, center: [r2(c[0]), r2(c[1])], tile: tileKey(c[0], c[1]) });
      Object.assign(o.resolved, Ex.openingsOf(b, gh)); // openings, entrances, floorsDetail (ENGINE_BUILDINGS_PLAN.md phase 1)
      if (rooms.has(b.id)) o.resolved.interior = rooms.get(b.id); // (revision 3)
      if (yards.has(b.id)) o.resolved.yard = yards.get(b.id); // (revision 5)
      return o;
    });
    // the parks' fieldhouses (parks.js 'fieldhouse' layout): worked out, not stored, but buildings all
    // the same, so written with the others; `park` names the greenery, `designId` the design
    if (MB.parks) for (const { g, L } of MB.parks.all()) {
      const b = L.building;
      if (!b || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) continue;
      const c = P.centroid(b.resolved.footprint), gh = r2(Tn.padHeight(b));
      const o = Object.assign(U.clone({ id: b.id, seed: b.seed, buildingType: b.buildingType, resolved: b.resolved }), { designId: 'd-chi-fieldhouse', park: g.id, key: Ex.buildingKey(b, keys), groundHeight: gh, center: [r2(c[0]), r2(c[1])], tile: tileKey(c[0], c[1]) });
      Object.assign(o.resolved, Ex.openingsOf(b, gh));
      out.buildings.push(o);
    }
    // stations' buildings (rail.js Rail.stationLayout, where the pack builds one): worked out, not
    // stored, written with the others; `station` names the station, the design is inline
    if (MB.view3d && MB.view3d.stationBuildingFor) for (const st of w.rail.stations) {
      const b = MB.view3d.stationBuildingFor(st);
      if (!b || !b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) continue;
      const c = P.centroid(b.resolved.footprint), gh = r2(b._ground);
      const o = Object.assign(U.clone({ id: b.id, seed: b.seed, buildingType: b.buildingType, resolved: b.resolved }), { station: st.id, key: Ex.buildingKey(b, keys), groundHeight: gh, center: [r2(c[0]), r2(c[1])], tile: tileKey(c[0], c[1]) });
      Object.assign(o.resolved, Ex.openingsOf(b, gh));
      out.buildings.push(o);
    }
    out.designs = U.clone(w.designs);
    out.vehicleDesigns = U.clone(w.vehicleDesigns || []);
    out.personDesigns = U.clone(w.personDesigns || []).map((pd) => Object.assign(pd, { model: 'people/' + pd.id + '.glb' }));
    out.pois = w.pois.map((p) => Object.assign(U.clone(p), { z: zAt(p.x, p.y), tile: tileKey(p.x, p.y) }));
    out.greenery = U.clone(w.greenery);
    // (a park's layout as laid out: its pack's when none was chosen, none when Open was: parks.js kindOf)
    if (MB.parks) for (const g of out.greenery) if (g.kind === 'park') { const k = MB.parks.kindOf(g); if (k) g.layout = k; else delete g.layout; }
    out.golf = U.clone(w.golf || []); // tee boxes, fairways, greens, rough, bunkers (kind), with each green's pin
    for (const a of out.golf) if (a.kind === 'green' && MB.golf) a.pin = MB.golf.pin(a);
    // where cars leave the roads to park: every lot, business lot, works yard, driveway and parking
    // garage, with its entries (road segment, distance along it, side), its driving lanes and spaces
    out.access = MB.access ? MB.access.list() : [];

    // trees: single trees (hand-placed, street, yard) listed one by one; forests, parks and
    // lawns as density areas the engine fills with its own foliage tools
    const prevForce = TG.forceAll;
    TG.forceAll = true;
    const trees = [];
    const push = (t, source, ref) => trees.push({ x: t.x, y: t.y, z: zAt(t.x, t.y), species: t.species, scale: t.scale || 1, ...(t.tall ? { tall: t.tall } : {}), source, ref: ref || null });
    try {
      for (const t of w.trees) push(t, 'placed', t.id);
      for (const s of w.roads.segments) for (const t of TG.forSeg(s)) push(t, 'street', s.id);
      for (const b of w.buildings) if (b.resolved && b.resolved.footprint.length >= 3) for (const t of TG.forBuilding(b)) push(t, 'yard', b.id);
      out.forestAreas = [];
      for (const g of w.greenery) {
        const ta = TG.areaOf(g.id);
        if (!ta) continue;
        const all = TG.forArea(g), list = all.filter((t) => t.src.source !== 'under'), c = P.centroid(g.polygon);
        const biome = B.biome(B.biomeAt(c[0], c[1])), meadow = g.kind === 'meadow' ? MB.meadow.at(g, biome.id) : null, wood = g.kind === 'forest' && g.wood ? MB.woods.at(g, biome.id) : null, dens = wood ? Math.min(1, (wood.density * ta.density) / MB.woods.USUAL) : ta.density, low = TG.undergrowth(g, ta) * (wood ? wood.shrubs / 0.5 : 1);
        // (a forest's trees stand taller and further apart than the same ones on a street: each kind's size, height and share)
        let mix = ta.species ? [{ v: ta.species, w: 1 }] : U.clone(wood ? wood.trees : biome.treeSpecies || [{ v: 'maple', w: 1 }]), keep = 1;
        if (g.kind === 'forest') {
          const grow = wood ? wood.grow : 1, w0 = mix.reduce((a, m) => a + m.w, 0);
          mix = mix.map((m) => { const s = TG.stand(m.v, grow); return { v: m.v, w: r2(m.w * s.keep), scale: r2(grow * s.scale), tall: r2(s.tall) }; });
          keep = mix.reduce((a, m) => a + m.w, 0) / w0;
        }
        const area = Math.abs(P.area(g.polygon)) - (g.holes || []).reduce((a, hole) => a + Math.abs(P.area(hole)), 0);
        out.forestAreas.push({
          id: ta.id, greenery: g.id, kind: g.kind, polygon: U.clone(g.polygon), holes: U.clone(g.holes || []), areaM2: Math.round(area),
          density: wood ? r2(dens) : ta.density, treesPer100m2: r2(dens * 2.5 * keep), clearings: ta.clearings, seed: ta.seed,
          species: mix, biome: biome.id,
          editorTreeCount: list.length, treesListed: !!opts.forestTrees,
          // bushes and ferns under the trees: how thick (0..1) and which
          undergrowth: r2(low), shrubsPer100m2: r2(meadow ? (Math.min(1, low * 2 * meadow.thick) * 100) / MB.meadow.CELL ** 2 : low * TG.UNDER_PER_100), shrubSpecies: U.clone(meadow ? meadow.under : wood ? wood.under : TG.shrubMix(biome)), editorShrubCount: all.length - list.length,
        });
        if (opts.forestTrees) for (const t of all) push(t, t.src.source === 'under' ? 'undergrowth' : 'area', ta.id);
      }
    } finally {
      TG.forceAll = prevForce;
    }
    // sort trees by tile so each tile owns one run of the list
    trees.forEach((t) => (t.tile = tileKey(t.x, t.y)));
    trees.sort((a, b) => (a.tile < b.tile ? -1 : a.tile > b.tile ? 1 : 0));
    out.trees = trees;

    // ---- style-name manifest: every name an engine has to map to a real asset
    const m = { wallMaterials: new Map(), windowStyles: new Map(), roofTypes: new Map(), roofMaterials: new Map(), buildingFeatures: new Map(), buildingTypes: new Map(), biomes: new Map(), treeSpecies: new Map(), roadSurfaces: new Map(), roadTypes: new Map(), railTypes: new Map(), railGrades: new Map(), waterKinds: new Map(), greeneryKinds: new Map(), golfKinds: new Map(), poiTypes: new Map(), designs: new Map() };
    for (const b of out.buildings) {
      const r = b.resolved;
      count(m.wallMaterials, r.wallMaterial);
      count(m.windowStyles, r.windowStyle);
      for (const f of r.facades || []) if (f.windowStyle !== r.windowStyle) count(m.windowStyles, f.windowStyle);
      count(m.roofTypes, r.roof);
      if (r.roofMaterial) count(m.roofMaterials, r.roofMaterial);
      for (const f of r.features || []) count(m.buildingFeatures, f);
      count(m.buildingTypes, b.buildingType);
      count(m.biomes, r.biome);
      if (b.designId) count(m.designs, b.designId);
    }
    for (const t of trees) count(m.treeSpecies, t.species);
    for (const a of out.forestAreas) for (const s of a.species.concat(a.undergrowth > 0 ? a.shrubSpecies : [])) if (!m.treeSpecies.has(s.v)) m.treeSpecies.set(s.v, 0);
    for (const s of out.roads.segments) {
      count(m.roadSurfaces, s.resolved.surface);
      count(m.roadTypes, s.roadType);
    }
    for (const s of w.rail.segments) {
      count(m.railTypes, s.railType);
      count(m.railGrades, s.grade);
    }
    for (const x of w.water) count(m.waterKinds, x.kind);
    for (const x of w.greenery) count(m.greeneryKinds, x.kind);
    for (const x of w.golf || []) count(m.golfKinds, x.kind);
    for (const x of w.pois) count(m.poiTypes, x.type);
    for (const r of w.biomeRegions) count(m.biomes, r.biome);
    count(m.biomes, w.meta.baseBiome);
    const manifest = { format: 'open-world-map-builder/style-manifest', formatVersion: 1, map: w.meta.name, note: 'Every style name used by this map. Map each one to a real mesh, material or prefab in the engine. "uses" counts how many objects carry the name (0 = only inside a forest density mix).' };
    for (const k in m) manifest[k] = named(m[k]);
    const windowSpec = MB.view3d.WINDOWS || {};
    manifest.windowSizes = Object.fromEntries(manifest.windowStyles.map((x) => [x.name, windowSpec[x.name] ? { width: windowSpec[x.name][0], height: windowSpec[x.name][1], spacing: windowSpec[x.name][2] } : null]));

    // ---- tiles for streaming
    const tiles = new Map();
    const tile = (key) => {
      if (!tiles.has(key)) {
        const [ix, iy] = key.split('_').map(Number);
        tiles.set(key, { key, ix, iy, bbox: [ix * Ex.TILE, iy * Ex.TILE, (ix + 1) * Ex.TILE, (iy + 1) * Ex.TILE], buildings: [], lots: [], roadSegments: [], railSegments: [], pois: [], water: [], forestAreas: [], treeStart: 0, treeCount: 0 });
      }
      return tiles.get(key);
    };
    const span = (box, fn) => {
      for (let ix = Math.floor(box[0] / Ex.TILE); ix <= Math.floor(box[2] / Ex.TILE); ix++) for (let iy = Math.floor(box[1] / Ex.TILE); iy <= Math.floor(box[3] / Ex.TILE); iy++) fn(tile(ix + '_' + iy));
    };
    for (const b of out.buildings) tile(b.tile).buildings.push(b.id);
    for (const l of w.lots) {
      const c = P.centroid(l.polygon);
      tile(tileKey(c[0], c[1])).lots.push(l.id);
    }
    for (const p of out.pois) tile(p.tile).pois.push(p.id);
    // linear and area things are listed in every tile they touch
    for (const s of out.roads.segments) {
      const seen = new Set();
      for (const p of s.resolved.centerline) seen.add(tileKey(p[0], p[1]));
      for (const k of seen) tile(k).roadSegments.push(s.id);
    }
    for (const s of out.rail.segments) {
      const seen = new Set();
      for (const p of s.resolved.centerline) seen.add(tileKey(p[0], p[1]));
      for (const k of seen) tile(k).railSegments.push(s.id);
    }
    for (const x of w.water) span(G.bbox(x.polygon), (t) => t.water.push(x.id));
    for (const a of out.forestAreas) span(G.bbox(a.polygon), (t) => t.forestAreas.push(a.id));
    trees.forEach((t, i) => {
      const tl = tile(t.tile);
      if (!tl.treeCount) tl.treeStart = i;
      tl.treeCount++;
    });
    for (const d of (out.terrain.detail && out.terrain.detail.tiles) || []) tile(d.ix + '_' + d.iy).terrainDetail = d.file;
    const list = [...tiles.values()].sort((a, b) => a.iy - b.iy || a.ix - b.ix);
    let bounds = null;
    for (const t of list) bounds = bounds ? [Math.min(bounds[0], t.bbox[0]), Math.min(bounds[1], t.bbox[1]), Math.max(bounds[2], t.bbox[2]), Math.max(bounds[3], t.bbox[3])] : t.bbox.slice();
    const tiling = {
      format: 'open-world-map-builder/tiles', formatVersion: 1, tileSizeMeters: Ex.TILE, key: 'ix_iy, where ix = floor(x / tileSize) and iy = floor(y / tileSize)', bounds: bounds || [0, 0, 0, 0],
      terrain: tm ? { samplesPerTile: Ex.TILE / tm.sampleMeters, note: 'heightmap column = (x - originX) / sampleMeters, row = (originY + sizeMeters - y) / sampleMeters' } : null,
      note: 'Buildings, lots and points of interest belong to the tile holding their centre. Roads, rail, water and forest areas are listed in every tile they touch. Trees in world.json are sorted by tile: each tile owns trees[treeStart .. treeStart + treeCount).',
      tiles: list,
    };
    out.bounds = tiling.bounds;
    return { world: out, manifest, tiling, heightPng, detailPngs };
  };

  const README = (name, hasGlb) => `${name} - engine package from Open World Map Builder
=====================================================================

world.json      The map. Roads, lanes, speed limits, rail, lots, buildings (with their resolved
                look, so nothing has to be re-rolled), designs, points of interest, single trees,
                forest density areas, water and the style library. access: every place cars
                park, with its ways in from the road (segment, distance along it, side), its
                driving lanes as a node graph and its spaces, for traffic.
heightmap.png   16-bit greyscale heightmap. See world.json > terrain for size and decoding.
terrain/detail/ Maps over 2 km only: 2 m heights for each 256 m tile where the ground was
                shaped (ix_iy.png, 128 x 128, 16-bit). They replace the heightmap inside their
                tile; world.json > terrain.detail says how to read them.
manifest.json   Every style name the map uses (wall materials, window styles, roof types, tree
                species, road surfaces...). Map each name to a real asset in the engine.
tiles.json      256 m streaming tiles and what each one holds.
${hasGlb ? 'blockout.glb    The 3D view as a glTF model, for a quick look at scale and layout.\n' : ''}people/         One rigged glTF per person design (people/<design id>.glb): skeleton, skin
                weights, textures with the person's colours baked in (a material per garment
                or hairstyle, the body's by colour role: skin, eyes...), a "Stand" clip (the
                pose the map shows) and the animations (Idle, Walk, Run...). The bind pose is
                a T-pose. Placed people
                are world.json > objects with resolved.person and resolved.model.
assets/props/   The imported models placed on the map (resolved.model names them). A rideable
                one (a scooter) has a node per moving part (body, steer, fold, wheel_f,
                wheel_r, stand), each on its pivot; its extras.ride, copied to
                resolved.ride, gives the axes and limits, the rider's places (deck, grips),
                the parked pose and the handling. resolved.paint is the body colour (the
                model's mask image, extras.maskTexture: red = paint), resolved.folded
                whether it stands folded.

Coordinates in the JSON files
  metres; X = east, Y = north, Z = up; origin at the map centre.
  Unreal:        X = y * 100, Y = x * 100, Z = z * 100   (centimetres, Z up, left-handed)
  Unity:         X = x, Y = z, Z = y                      (metres, Y up, left-handed)
  Godot:         X = x, Y = z, Z = -y                     (metres, Y up, right-handed)

Coordinates in blockout.glb
  standard glTF: metres, Y up, east = +X, north = -Z. Engine importers convert this themselves.

Heights
  world.json > terrain describes the painted ground. Road and rail centre lines carry their own
  graded heights; each building has groundHeight, the level of its flattened pad.

Zones
  world.json > zones: each is a stretch of one side of a road segment (segment, side: 1 left
  of its direction, -1 right) from 'from' to 'to', fractions of the segment's length (both
  missing: the whole side), with a use, density and depth. single: true is one lot placed on
  its own. polygon is the band it covers; its lots are world.json > lots with zone = its id.

Trees
  world.json > trees lists single trees (hand-placed, street and yard trees).
  world.json > forestAreas gives forests, parks and lawns as outlines with a density
  (trees per 100 square metres), a clearing amount, a seed and a weighted species mix,
  ready for the engine's own foliage tools.
`;

  // ---- doors, windows, entrances and storeys (ENGINE_BUILDINGS_PLAN.md phase 1) ------------------
  // The 3D view works every opening out (view3d.js addBuilding); the package writes them down, so an
  // engine can cut real holes, hang real doors and know where the ways in are.
  Ex.FORMAT_REVISION = 5; // 1: buildings gain key, resolved.openings / entrances / floorsDetail; generator. 2: terrain.detail (2 m tiles), tiles' terrainDetail. 3: resolved.interior. 4: interior rooms, walls, door kind/at, piece room. 5: resolved.yard
  // The rooms you can walk into (INTERIORS_PLAN.md step 5): buildings whose ground floor has a recipe
  // (js/interiors.js; its catalog loaded only when the map has one) -> their I.record, by id.
  Ex.roomsReady = async function (w) {
    const out = new Map(), V3 = MB.view3d, IL = MB.interiorsLive;
    if (!V3 || !V3.openingsOf || !IL) return out;
    const want = [];
    for (const b of w.buildings) {
      if (!b.resolved || !b.resolved.footprint || b.resolved.footprint.length < 3) continue;
      const got = V3.openingsOf(b);
      if (got && got.wins.some((x) => IL.CODES.includes(Math.floor(x.use || 0)))) want.push([b, got.wins]);
    }
    if (!want.length || !(await IL.load())) return out;
    for (const [b, wins] of want) {
      try {
        const t = MB.buildings.type(b.buildingType) || {};
        const fh = b.resolved.floorHeight || t.floorHeight || 3.6, at = MB.interiors.fromBuilding(b, wins, fh);
        const plan = at && MB.roomBake ? await MB.roomBake.plan(b, null, at) : null, C = plan && (await MB.catalogs.get(plan.cv));
        const r = at && (C ? C.I : MB.interiors).record(b, wins, fh, plan);
        if (r) out.set(b.id, r);
      } catch (e) { console.warn('interior of', b.id, e); }
    }
    return out;
  };
  // The furniture standing in the works' yards (js/works-live.js) -> its list on the map, by building id.
  Ex.yardsReady = async function (w) {
    const out = new Map(), WL = MB.worksLive; if (!WL || !WL.placed) return out;
    for (const b of w.buildings) {
      if (!WL.has(b)) continue;
      try { const y = await WL.placed(b); if (y) out.set(b.id, y); } catch (e) { console.warn('yard of', b.id, e); }
    }
    return out;
  };
  Ex.build_id = () => {
    const el = document.querySelector('script[src*="js/export.js"]');
    const m = el && /[?&]v=([^&]+)/.exec(el.getAttribute('src'));
    return m ? m[1] : 'dev';
  };
  // the view3d role numbers (see its window shader): < 1.45 glass, 1.45..2.45 people's doors,
  // 2.55..2.7 garage doors, 2.7..2.9 roll-up doors, 3 signs (not openings)
  const DOOR_TYPES = [[1.6, 'glass'], [1.85, 'glass-pair'], [2.1, 'plain'], [2.3, 'panelled'], [2.45, 'panelled-pair'], [2.7, 'garage'], [2.9, 'roll-up']];
  // what the editor paints behind a window (view3d roomUse), by its whole number
  const USES = ['none', 'shop', 'office', 'workshop', 'school', 'church', 'fast-food', 'dining', 'home', 'store', 'cafe', 'seafood', 'pizzeria', 'books-antiques', 'boutique', 'marine', 'realtor', 'banking-hall'];
  const ccwOf = (poly) => {
    let a = 0;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
    return a > 0;
  };
  // A key that stays put while the building stands on the same lot (WORLD_FORMAT_V1.md 12.8): from
  // the lot's street-front midpoint (how the editor itself matches lots after a re-layout), else the
  // building's own centre; to the metre.
  Ex.buildingKey = function (b, seen) {
    const lot = b.lot && D.get('lots', b.lot);
    let p;
    if (lot && lot.front && lot.front.length === 2) p = [(lot.front[0][0] + lot.front[1][0]) / 2, (lot.front[0][1] + lot.front[1][1]) / 2];
    else p = P.centroid(b.resolved.footprint);
    let k = 'b' + Math.round(p[0]) + '_' + Math.round(p[1]);
    const n = seen.get(k) || 0;
    seen.set(k, n + 1);
    if (n) k += '_' + (n + 1);
    return k;
  };
  Ex.openingsOf = function (b, groundHeight) {
    const V3 = MB.view3d, r = b.resolved;
    const got = V3 && V3.openingsOf ? V3.openingsOf(b) : null;
    if (!got) return { openings: [], entrances: [], floorsDetail: [] };
    // the pieces: the main part (or the massing main and its wings), then resolved.sections in order
    // (a design's parts, a farm's farmhouse and barn, a complex's apartment blocks and townhome rows)
    const mass = r.massing && r.massing.main ? [r.massing.main].concat(r.massing.wings || []) : [r];
    const secs = (r.sections || []).filter((s) => s.footprint && s.footprint.length >= 3);
    const pieces = mass.concat(secs);
    const fd = r.frontDir || [0, 1];
    // a piece's foot above groundHeight, as view3d addBuilding builds it: a massing piece as before;
    // a section on the main part's floor (lifted with it onto the foundation) and up its own z, or,
    // standing apart (detached), on its own ground
    const baseOf = (pc, pi) => {
      if (pi < mass.length) return (pc.z || 0) + ((pc.z || 0) ? 0 : got.lift);
      if (!pc.detached) return got.lift + (pc.z || 0);
      return Math.min(...pc.footprint.map((q) => MB.terrain.groundAt(q[0], q[1]))) + 0.08 + (pc.z || 0) - groundHeight;
    };
    const bases = pieces.map(baseOf);
    // storeys: the ground floor of a house is lifted onto its foundation
    const floorsDetail = [];
    pieces.forEach((pc, pi) => {
      const fh = pc.floorHeight || r.floorHeight || 3;
      for (let f = 0; f < (pc.floors || 1); f++) floorsDetail.push(Object.assign({ piece: pi, floor: f, base: r2(bases[pi] + f * fh), height: r2(fh) }, pi >= mass.length ? { section: pc.id } : null));
    });
    const walls = [];
    pieces.forEach((pc, pi) => {
      const fp = pc.footprint || [];
      const sg = ccwOf(fp) ? 1 : -1;
      for (let i = 0; i < fp.length; i++) {
        const a = fp[i], c = fp[(i + 1) % fp.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if (len < 0.05) continue;
        const tx = (c[0] - a[0]) / len, ty = (c[1] - a[1]) / len;
        walls.push({ pi, i, a, tx, ty, len, nx: ty * sg, ny: -tx * sg, base: bases[pi], fh: pc.floorHeight || r.floorHeight || 3 });
      }
    });
    const openings = [], entrances = [];
    for (const wn of got.wins) {
      const role = wn.role != null ? wn.role : wn.solid ? 2.2 : 1;
      if (role > 2.95 || !(wn.w > 0) || !(wn.h > 0)) continue; // signs
      const door = role >= 1.45;
      // the wall it sits in: facing the same way, within a hand of its plane, along its length
      let best = null, bd = 0.7;
      for (const wl of walls) {
        if (wl.nx * wn.nx + wl.ny * wn.ny < 0.95) continue;
        const dx = wn.x - wl.a[0], dy = wn.y - wl.a[1], along = dx * wl.tx + dy * wl.ty, off = Math.abs(dx * wl.nx + dy * wl.ny);
        if (along < -0.2 || along > wl.len + 0.2 || off >= bd) continue;
        bd = off;
        best = { wl, along };
      }
      const z = wn.z - groundHeight;
      const wl = best && best.wl, base = wl ? wl.base : got.lift, fh = wl ? wl.fh : r.floorHeight || 3;
      // front / back against the piece's own front when it has one (a townhome row), else the building's
      const pfd = (wl && pieces[wl.pi].frontDir) || fd, dot = wn.nx * pfd[0] + wn.ny * pfd[1];
      const side = dot > 0.7 ? 'front' : dot < -0.7 ? 'back' : 'side';
      const floor = Math.max(0, Math.floor((z - wn.h / 2 - base + 0.3) / fh));
      const u = Math.floor(wn.use || 0);
      const o = {
        kind: door ? 'door' : 'window', side, piece: wl ? wl.pi : null, wall: wl ? wl.i : null, x: wl ? r2(best.along) : null,
        z: r2(z), w: r2(wn.w), h: r2(wn.h), at: [r2(wn.x), r2(wn.y)], facingDeg: r2((Math.atan2(wn.ny, wn.nx) * 180) / Math.PI), floor,
      };
      if (wl && wl.pi >= mass.length) o.section = pieces[wl.pi].id;
      if (door) o.doorType = (DOOR_TYPES.find(([lim]) => role < lim) || [0, 'plain'])[1];
      else {
        o.use = u === 8 && wn.up ? 'bedroom' : USES[u] || 'none'; // a house's upstairs windows are bedrooms
        if (wn.pn) o.panes = wn.pn.slice();
      }
      openings.push(o);
      // a door at the bottom of its storey on the ground floor is a way in
      const wayIn = door && (o.doorType === 'roll-up' ? z - wn.h / 2 < base + 0.6 : floor === 0);
      if (wayIn) {
        const out = 0.9, ax = wn.x + wn.nx * out, ay = wn.y + wn.ny * out;
        const kind = o.doorType === 'garage' ? 'garage' : o.doorType === 'roll-up' ? 'service' : r.shops || (r.trade && side === 'front') || /glass/.test(o.doorType) && side === 'front' ? 'shop' : side === 'front' ? 'front' : side === 'back' ? 'back' : 'side';
        entrances.push({ id: kind, kind, door: openings.length - 1, at: [r2(ax), r2(ay)], z: r2(MB.terrain.groundAt(ax, ay) - groundHeight), facingDeg: o.facingDeg, floor: 0 });
      }
    }
    // ids: front, front-2, back ... (stable for the same building, because the layout is seeded)
    const count = {};
    for (const e of entrances) {
      count[e.kind] = (count[e.kind] || 0) + 1;
      if (count[e.kind] > 1) e.id = e.kind + '-' + count[e.kind];
    }
    return { openings, entrances, floorsDetail };
  };

  // The package as a list of files: [{path, data: Uint8Array}]
  Ex.package = async function (opts) {
    opts = opts || {};
    const built = await Ex.build(opts);
    const files = [
      { path: 'world.json', data: enc.encode(JSON.stringify(built.world)) },
      { path: 'manifest.json', data: enc.encode(JSON.stringify(built.manifest, null, 1)) },
      { path: 'tiles.json', data: enc.encode(JSON.stringify(built.tiling)) },
    ];
    if (built.heightPng) files.push({ path: 'heightmap.png', data: built.heightPng });
    for (const f of built.detailPngs || []) files.push(f);
    if (opts.glb) files.push({ path: 'blockout.glb', data: new Uint8Array(await (await Ex.glb(opts.include)).arrayBuffer()) });
    // the imported models placed on the map (assets/props/<id>.glb, as resolved.model names them)
    const used = new Map();
    for (const o of D.world.objects || []) {
      const a = MB.objects.asset(o);
      if (a && a.file && !a.vehicle && !a.vehicleDesign && !a.personDesign) used.set(a.id, a);
    }
    for (const a of used.values()) {
      try {
        const r = await fetch(a.file + (a.stamp ? '?v=' + a.stamp : ''));
        if (r.ok) files.push({ path: 'assets/props/' + a.id + '.glb', data: new Uint8Array(await r.arrayBuffer()) });
      } catch (e) { /* the package still names it; the engine can take it from the app's assets */ }
    }
    const PDm = MB.personDesigns;
    if (PDm && PDm.ready() && (D.world.personDesigns || []).length && PDm.loadClips) await PDm.loadClips(); // walk, run... go into each model
    if (PDm && PDm.ready()) for (const pd of D.world.personDesigns || []) {
      const buf = PDm.riggedGlbTextured ? await PDm.riggedGlbTextured(pd) : PDm.riggedGlb(pd);
      if (buf) files.push({ path: 'people/' + pd.id + '.glb', data: new Uint8Array(buf) });
    }
    const communityCredits = new Map();
    if (PDm?.makeHumanCredits) for (const design of D.world.personDesigns || []) {
      for (const credit of PDm.makeHumanCredits(design)) communityCredits.set(credit.source + '|' + credit.title, credit);
    }
    if (communityCredits.size) {
      const credits = [...communityCredits.values()].map(credit => [
        credit.title + ' by ' + credit.author,
        `${credit.license}: ${credit.licenseURL}`,
        `Source: ${credit.source}`,
        credit.originalAuthor && `Original creator: ${credit.originalAuthor}`,
        credit.originalSource && `Original source: ${credit.originalSource}`,
        `Changes: ${credit.changes}`,
      ].filter(Boolean).join('\n')).join('\n\n');
      files.push({ path: 'people/MAKEHUMAN-CREDITS.txt', data: enc.encode(credits + '\n') });
    }
    files.push({ path: 'README.txt', data: enc.encode(README(D.world.meta.name || 'Map', !!opts.glb)) });
    return { files, built };
  };

  // ---- zip (stored, no compression: the big parts are already compressed or binary) -----------

  // The zip writer is mappy.js's; no file here asks to be deflated, so every entry is stored.
  Ex.zip = (files, folder) => MB.mappy.zip(files.map((f) => ({ path: f.path, data: f.data })), { folder, type: 'application/zip' });

  // ---- saving ---------------------------------------------------------------------------------

  function download(blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const mb = (bytes) => (bytes / 1048576 < 10 ? (bytes / 1048576).toFixed(1) : Math.round(bytes / 1048576)) + ' MB';

  Ex.open = function () {
    const layers = [['ground', 'Terrain'], ['water', 'Water'], ['roads', 'Roads'], ['rail', 'Rail'], ['buildings', 'Buildings'], ['windows', 'Windows and doors'], ['trees', 'Trees']];
    const include = Object.fromEntries(layers.map(([k]) => [k, true]));
    const o = { glb: true, forestTrees: false };
    const MV = MB.mapview, pic = { theme: MV ? MV.theme : 'light', which: 'all', size: 4096 };
    const pick = (id, key, list) => h('select', { id, onchange: (e) => (pic[key] = key === 'size' ? +e.target.value : e.target.value) }, list.map(([v, l]) => h('option', { value: v, selected: v === pic[key] }, l)));
    const status = h('div', { class: 'note', id: 'export-status' }, '');
    const check = (label, obj, key, id) => h('label', { class: 'check' }, h('input', { type: 'checkbox', id: id || null, checked: !!obj[key], onchange: (e) => (obj[key] = e.target.checked) }), label);
    let busy = false;
    const run = async (label, fn) => {
      if (busy) return;
      busy = true;
      status.className = 'note';
      status.textContent = label + '…';
      await new Promise((r) => setTimeout(r, 30)); // let the message paint before the heavy work
      try {
        status.textContent = await fn();
      } catch (e) {
        console.error(e);
        status.className = 'note warn';
        status.textContent = e && e.name === 'AbortError' ? 'Cancelled.' : 'Export failed: ' + (e && e.message ? e.message : e) + (/allocation|memory|length/i.test(String(e && e.message)) ? '. The model may be too big: try leaving out trees.' : '');
      }
      busy = false;
    };
    const w = D.world;
    const body = h('div', { class: 'export' },
      MV ? h('div', { class: 'lib-section' },
        h('div', { class: 'lib-h' }, 'Street map picture (PNG)'),
        h('div', { class: 'note' }, 'A clean street map like a phone map app shows: land and sea, roads with their names, rail, buildings, parks, water, parking lots, playing fields and named places. Fences, mailboxes, benches, play pieces, trees and road markings are left off. It is the picture the Map button shows.'),
        h('div', { class: 'checks wrap', style: { gap: '8px', alignItems: 'center' } },
          pick('export-map-theme', 'theme', Object.keys(MV.THEMES).map((id) => [id, MV.THEMES[id].name + ' look'])),
          pick('export-map-which', 'which', [['all', 'Whole map'], ['view', 'What the 2D window shows']]),
          pick('export-map-size', 'size', [[2048, 'Small · 2,048 px'], [4096, 'Medium · 4,096 px'], [8192, 'Large · 8,192 px']])),
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', id: 'export-map', onclick: () => run('Drawing the map', async () => {
          const r = await MV.save(pic.which, pic.size, pic.theme);
          return r ? `Saved a ${r.W} × ${r.H} street map picture · ${mb(r.bytes)}` : 'That picture is too big for this browser. Try a smaller size.';
        }) }, 'Download .png'))) : null,
      h('div', { class: 'lib-section' },
        h('div', { class: 'lib-h' }, 'Block-out model (glTF)'),
        h('div', { class: 'note' }, 'The 3D view as one .glb file: plain coloured shapes at true size, for checking scale and layout in any engine. Metres, Y up, north is −Z.'),
        h('div', { class: 'checks wrap' }, layers.map(([k, label]) => check(label, include, k, 'export-inc-' + k))),
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', id: 'export-glb', onclick: () => run('Building the model', async () => {
          const blob = await Ex.glb(include);
          download(blob, safeName() + '.glb');
          return `Saved ${safeName()}.glb · ${blob.triangles.toLocaleString()} triangles · ${mb(blob.size)}`;
        }) }, 'Download .glb'))),
      h('div', { class: 'lib-section' },
        h('div', { class: 'lib-h' }, 'Engine package'),
        h('div', { class: 'note' }, 'world.json with roads, lanes, speed limits, buildings and their resolved look, plus the heightmap, a manifest of every style name to map to real assets, forest density areas and 256 m streaming tiles. Reference cards and snapshots are left out.'),
        h('div', { class: 'checks wrap' },
          check('Include the block-out model', o, 'glb', 'export-opt-glb'),
          check('List every forest tree one by one (bigger file)', o, 'forestTrees', 'export-opt-forest')),
        h('div', { class: 'actions' },
          h('button', { class: 'btn primary', id: 'export-zip', onclick: () => run('Building the package', async () => {
            const pk = await Ex.package({ glb: o.glb, forestTrees: o.forestTrees, include });
            const blob = await Ex.zip(pk.files, safeName() + ' export');
            download(blob, safeName() + ' export.zip');
            return `Saved ${safeName()} export.zip · ${pk.files.length} files · ${mb(blob.size)}`;
          }) }, 'Download package (.zip)'),
          window.showDirectoryPicker ? h('button', { class: 'btn', id: 'export-folder', title: 'Write the files straight into a folder you pick', onclick: () => run('Building the package', async () => {
            const dir = await window.showDirectoryPicker({ mode: 'readwrite' });
            const pk = await Ex.package({ glb: o.glb, forestTrees: o.forestTrees, include });
            for (const f of pk.files) {
              // paths such as people/<id>.glb: walk (and make) the sub-folders first
              const names = f.path.split('/');
              let at = dir;
              for (const part of names.slice(0, -1)) at = await at.getDirectoryHandle(part, { create: true });
              const fh = await at.getFileHandle(names[names.length - 1], { create: true });
              const ws = await fh.createWritable();
              await ws.write(f.data);
              await ws.close();
            }
            return `Wrote ${pk.files.length} files into "${dir.name}".`;
          }) }, 'Save into a folder…') : null)),
      MB.unityExport ? h('div', { class: 'lib-section' },
        h('div', { class: 'lib-h' }, 'Unity 18 export'),
        h('div', { class: 'note' }, 'Part of the map as a Unity 2018.1 asset bundle, its rooms furnished. It has a panel of its own beside the map, where you draw the box.'),
        h('div', { class: 'actions' }, h('button', { class: 'btn primary', id: 'export-unity18', onclick: () => { m.close(); MB.tools.set('unity18'); } }, 'Choose the part…'))) : null,
      h('div', { class: 'note' }, `This map: ${w.roads.segments.length} road segments · ${w.buildings.length} buildings · ${w.designs.length} designs · ${w.pois.length} points of interest${MB.terrain.exists() ? ' · terrain' : ' · no terrain yet'}.`),
      status);
    const m = ui.modal({ title: 'Export', body, wide: true, buttons: [h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done')] });
  };

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'export-btn', title: 'Export a street map picture, a glTF block-out or an engine package', onclick: () => Ex.open() }, 'Export'));
})();
