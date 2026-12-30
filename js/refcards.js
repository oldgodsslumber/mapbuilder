// Reference cards: clipped pieces of OpenStreetMap shown under the map for tracing.
// A card is saved in the world file as a bounding box plus its own move / scale / rotate; the
// tiles and street lines themselves are fetched once per card and cached in IndexedDB.
// Trace-only: nothing snaps to a card and cards are stripped on engine export.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, S = MB.store;
  const CARDS = 'referenceCards';
  const Ref = (MB.ref = { CARDS, res: new Map(), selectedId: null });

  const TILE_URL = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
  const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
  // 250 tiles is the most the OpenStreetMap tile servers allow one download to take.
  const MAX_TILES = 250, MAX_VECTOR_KM2 = 400, PATHS_KM2 = 150, EARTH = 156543.03392804097;

  // ---- Web Mercator ------------------------------------------------------------------------
  const lon2x = (lon, z) => ((lon + 180) / 360) * 256 * 2 ** z;
  const lat2y = (lat, z) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 256 * 2 ** z;
  const x2lon = (x, z) => (x / (256 * 2 ** z)) * 360 - 180;
  const y2lat = (y, z) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / (256 * 2 ** z)))) * 180) / Math.PI;

  function sizeMeters(bbox) {
    const [w, s, e, n] = bbox;
    const k = EARTH * Math.cos((((s + n) / 2) * Math.PI) / 180);
    return [(lon2x(e, 0) - lon2x(w, 0)) * k, (lat2y(s, 0) - lat2y(n, 0)) * k];
  }
  function tileCount(bbox, z) {
    const [w, s, e, n] = bbox;
    return (Math.floor(lon2x(e, z) / 256) - Math.floor(lon2x(w, z) / 256) + 1) * (Math.floor(lat2y(s, z) / 256) - Math.floor(lat2y(n, z) / 256) + 1);
  }
  function chooseZoom(bbox) {
    for (let z = 18; z > 5; z--) if (tileCount(bbox, z) <= MAX_TILES) return z;
    return 5;
  }

  // ---- card geometry -----------------------------------------------------------------------
  // Card-local space: meters from the card center, x east, y north, before scale and rotation.

  Ref.toLocal = function (c, x, y) {
    const a = (c.rotation * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    const dx = x - c.x, dy = y - c.y;
    return [(dx * cos + dy * sin) / c.scale, (-dx * sin + dy * cos) / c.scale];
  };
  Ref.toWorld = function (c, lx, ly) {
    const a = (c.rotation * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    return [c.x + (lx * cos - ly * sin) * c.scale, c.y + (lx * sin + ly * cos) * c.scale];
  };
  Ref.corners = (c) => [
    Ref.toWorld(c, -c.wMeters / 2, c.hMeters / 2),
    Ref.toWorld(c, c.wMeters / 2, c.hMeters / 2),
    Ref.toWorld(c, c.wMeters / 2, -c.hMeters / 2),
    Ref.toWorld(c, -c.wMeters / 2, -c.hMeters / 2),
  ];
  // A card is a rectangle of map unless it was clipped to a shape: card.shape is that outline in
  // card-local metres (x east, y north, from the card's centre). The rectangle is then only its
  // bounding box, and the card ends at the outline.
  const hasShape = (c) => Array.isArray(c.shape) && c.shape.length >= 3;
  function inRing(ring, x, y) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }
  function ringDist(ring, lx, ly) {
    let best = Infinity;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
      const t = l2 ? U.clamp(((lx - a[0]) * dx + (ly - a[1]) * dy) / l2, 0, 1) : 0;
      const d = Math.hypot(lx - a[0] - dx * t, ly - a[1] - dy * t);
      if (d < best) best = d;
    }
    return best;
  }
  // Shared with terrain (painted water banks) and the land generator (its drawn area): works on
  // any closed ring in any space, not just card-local.
  Ref.ringDist = ringDist;
  // Holes where a piece was cut out of the card (card.cutouts: [{id, ring}] in card-local
  // metres). A hole only counts while its piece is still on the map: delete the piece and the
  // card is whole again.
  Ref.holes = (c) => (Array.isArray(c.cutouts) ? c.cutouts.filter((h) => h.ring && h.ring.length >= 3 && D.get(CARDS, h.id)).map((h) => h.ring) : []);
  // outer: how far inside the card's outline (0 or less: outside). hole: how far from the
  // nearest hole (0: inside one; Infinity: the card has none). holes: Ref.holes(c) worked out
  // once by a caller that samples the card many times (it is rebuilt per call otherwise).
  Ref.edgeParts = function (c, lx, ly, holes) {
    let outer = Math.min(c.wMeters / 2 - Math.abs(lx), c.hMeters / 2 - Math.abs(ly));
    if (hasShape(c) && outer > 0) outer = inRing(c.shape, lx, ly) ? ringDist(c.shape, lx, ly) : 0;
    let hole = Infinity;
    if (outer > 0 && c.cutouts) for (const ring of holes || Ref.holes(c)) {
      if (inRing(ring, lx, ly)) return { outer, hole: 0 };
      hole = Math.min(hole, ringDist(ring, lx, ly));
    }
    return { outer, hole };
  };
  // How far inside the card a card-local point is, in real metres (0 or less: outside).
  Ref.edgeDist = function (c, lx, ly, holes) {
    const e = Ref.edgeParts(c, lx, ly, holes);
    return e.outer <= 0 ? e.outer : Math.min(e.outer, e.hole);
  };
  Ref.inside = (c, lx, ly) => Ref.edgeDist(c, lx, ly) > 0;

  // ---- stamped ground ----------------------------------------------------------------------
  // A stamped card's ground stays where the card sat when it was stamped (elevation.at), even if
  // the card has moved since: this is the card as it was then.
  Ref.stampedAt = (c) => Object.assign({}, c, (c.elevation && c.elevation.at) || {});
  // How far in from a card's edge its stamp fades in: 12% of its half-size, in card metres.
  Ref.feather = (c) => (Math.min(c.wMeters, c.hMeters) / 2) * 0.12;
  // Ground the given stamped cards claim, as cover(x, y) -> 0..1 (1: a card's own ground, fading
  // over its soft edge; 0: outside every card or in a hole). Boxes and holes are worked out once
  // here because the terrain and the land generator sample this for every cell.
  Ref.cover = function (cards) {
    const list = cards.map((a) => {
      const c = Ref.stampedAt(a);
      return { c, box: G.bbox(Ref.corners(c)), fe: Ref.feather(a), holes: Ref.holes(c) };
    });
    return (x, y) => {
      let k = 0;
      for (const a of list) {
        if (x < a.box[0] || x > a.box[2] || y < a.box[1] || y > a.box[3]) continue;
        const l = Ref.toLocal(a.c, x, y), e = Ref.edgeDist(a.c, l[0], l[1], a.holes);
        if (e > 0) k = Math.max(k, U.smoothstep(e / a.fe));
        if (k >= 1) break;
      }
      return k;
    };
  };
  // The card's outline in card-local metres: its shape, or the rectangle.
  Ref.outline = (c) => (hasShape(c) ? c.shape : [[-c.wMeters / 2, c.hMeters / 2], [c.wMeters / 2, c.hMeters / 2], [c.wMeters / 2, -c.hMeters / 2], [-c.wMeters / 2, -c.hMeters / 2]]);
  // n points just inside the card's edge, all the way round.
  Ref.rim = function (c, n) {
    const ring = Ref.outline(c), out = [];
    let total = 0;
    const lens = ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      total += l;
      return l;
    });
    let cx = 0, cy = 0;
    for (const p of ring) {
      cx += p[0] / ring.length;
      cy += p[1] / ring.length;
    }
    for (let k = 0; k < n; k++) {
      let d = ((k + 0.5) / n) * total, i = 0;
      while (i < ring.length - 1 && d > lens[i]) d -= lens[i++];
      const p = ring[i], q = ring[(i + 1) % ring.length], t = lens[i] ? d / lens[i] : 0;
      const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      const pt = [x + (cx - x) * 0.03, y + (cy - y) * 0.03];
      if (Ref.inside(c, pt[0], pt[1])) out.push(pt);
    }
    return out;
  };
  const shapePaths = new WeakMap();
  function shapePath(c) {
    let p = shapePaths.get(c.shape);
    if (!p) {
      p = new Path2D();
      c.shape.forEach((pt, i) => (i ? p.lineTo(pt[0], -pt[1]) : p.moveTo(pt[0], -pt[1])));
      p.closePath();
      shapePaths.set(c.shape, p);
    }
    return p;
  }
  // The card's outline with its holes punched out (draw with the even-odd rule).
  const clipPaths = new WeakMap();
  function clipPath(c, holes) {
    const sig = holes.map((r) => r.length + ':' + r[0]).join('|');
    let e = clipPaths.get(c);
    if (!e || e.shape !== c.shape || e.w !== c.wMeters || e.sig !== sig) {
      const p = new Path2D();
      if (hasShape(c)) p.addPath(shapePath(c));
      else p.rect(-c.wMeters / 2, -c.hMeters / 2, c.wMeters, c.hMeters);
      for (const ring of holes) {
        ring.forEach((pt, i) => (i ? p.lineTo(pt[0], -pt[1]) : p.moveTo(pt[0], -pt[1])));
        p.closePath();
      }
      clipPaths.set(c, (e = { shape: c.shape, w: c.wMeters, sig, path: p }));
    }
    return e.path;
  }
  Ref.hit = function (x, y) {
    const list = D.list(CARDS);
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (c.hidden) continue;
      const [lx, ly] = Ref.toLocal(c, x, y);
      if (Ref.inside(c, lx, ly)) return c;
    }
    return null;
  };
  Ref.selected = () => (Ref.selectedId ? D.get(CARDS, Ref.selectedId) : null);
  Ref.select = function (id) {
    Ref.selectedId = id;
    MB.bus.emit('sel');
  };

  // ---- data: cache first, network once -----------------------------------------------------

  function resOf(id) {
    let r = Ref.res.get(id);
    if (!r) Ref.res.set(id, (r = { raster: null, rasterState: 'idle', vector: null, vectorState: 'idle', progress: '' }));
    return r;
  }

  Ref.ensure = async function (card, force) {
    const r = resOf(card.id);
    if (r.rasterState === 'idle' || (force && r.rasterState !== 'loading')) loadRaster(card, r, force);
    if (r.vectorState === 'idle' || (force && r.vectorState !== 'loading')) loadVector(card, r, force);
  };

  async function loadRaster(card, r, force) {
    r.rasterState = 'loading';
    try {
      let rec = force ? null : await S.cacheGet(card.id + ':raster').catch(() => null);
      if (!rec) {
        rec = await fetchRaster(card, r);
        await S.cacheSet(card.id + ':raster', rec).catch(() => {});
      }
      const bmp = await createImageBitmap(rec.blob);
      if (Ref.res.get(card.id) !== r) return bmp.close(); // another map was opened meanwhile
      if (r.raster) r.raster.close(); // a refetch: let the old picture's memory go
      r.raster = bmp;
      r.rasterState = 'ready';
    } catch (e) {
      console.warn('Reference tiles failed', e);
      r.rasterState = 'error';
      r.rasterError = String((e && e.message) || e);
    }
    r.progress = '';
    MB.view.request();
    MB.bus.emit('ref');
  }

  async function fetchRaster(card, r) {
    const [w, s, e, n] = card.bbox;
    const z = chooseZoom(card.bbox);
    const x0 = lon2x(w, z), x1 = lon2x(e, z), y0 = lat2y(n, z), y1 = lat2y(s, z);
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(x1 - x0));
    cv.height = Math.max(1, Math.round(y1 - y0));
    const c = cv.getContext('2d');
    c.fillStyle = '#ddd';
    c.fillRect(0, 0, cv.width, cv.height);
    const jobs = [];
    for (let tx = Math.floor(x0 / 256); tx <= Math.floor(x1 / 256); tx++) {
      for (let ty = Math.floor(y0 / 256); ty <= Math.floor(y1 / 256); ty++) jobs.push([tx, ty]);
    }
    if (hasShape(card)) {
      // keep a tile when any of a grid of points across it (and a little beyond) is inside the outline
      const mpp = card.wMeters / Math.max(1, x1 - x0);
      const keep = jobs.filter(([tx, ty]) => {
        for (let a = -0.1; a <= 1.1; a += 0.1) for (let b = -0.1; b <= 1.1; b += 0.1) {
          const lx = ((tx + a) * 256 - x0) * mpp - card.wMeters / 2, ly = card.hMeters / 2 - ((ty + b) * 256 - y0) * mpp;
          if (inRing(card.shape, lx, ly)) return true;
        }
        return false;
      });
      jobs.length = 0;
      jobs.push(...keep);
    }
    let done = 0, ok = 0;
    const total = jobs.length;
    const worker = async () => {
      while (jobs.length) {
        const [tx, ty] = jobs.shift();
        try {
          const resp = await fetch(TILE_URL(z, tx, ty));
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          const bmp = await createImageBitmap(await resp.blob());
          c.drawImage(bmp, tx * 256 - x0, ty * 256 - y0);
          bmp.close(); // drawn into the mosaic; not needed again
          ok++;
        } catch (err) {
          /* leave the tile blank */
        }
        r.progress = `Loading tiles ${++done}/${total}`;
        MB.view.request();
      }
    };
    await Promise.all([worker(), worker()]); // two at a time, per the OSM tile usage policy
    if (!ok) throw new Error('No map tiles could be loaded (offline, or the tile server refused).');
    const blob = await new Promise((res) => cv.toBlob(res, 'image/webp', 0.9));
    return { blob, z };
  }

  async function loadVector(card, r, force) {
    r.vectorState = 'loading';
    try {
      let rec = force ? null : await S.cacheGet(card.id + ':vector').catch(() => null);
      if (!rec) {
        if ((card.wMeters * card.hMeters) / 1e6 > MAX_VECTOR_KM2) throw new Error('Area too large for street lines; tiles only.');
        rec = await fetchVector(card);
        await S.cacheSet(card.id + ':vector', rec).catch(() => {});
      }
      r.vector = buildPaths(rec.lines);
      r.vectorState = 'ready';
    } catch (e) {
      console.warn('Reference streets failed', e);
      r.vectorState = 'error';
      r.vectorError = String((e && e.message) || e);
    }
    MB.view.request();
    MB.bus.emit('ref');
  }

  const HIGHWAY_CLASS = {
    motorway: 'major', trunk: 'major', primary: 'major', motorway_link: 'major', trunk_link: 'major', primary_link: 'major',
    secondary: 'mid', tertiary: 'mid', secondary_link: 'mid', tertiary_link: 'mid',
    residential: 'minor', unclassified: 'minor', living_street: 'minor', service: 'minor', road: 'minor',
    footway: 'path', path: 'path', cycleway: 'path', pedestrian: 'path', steps: 'path', track: 'path', bridleway: 'path',
  };

  async function fetchVector(card) {
    const [w, s, e, n] = card.bbox;
    const box = `(${s},${w},${n},${e})`;
    // a very large area leaves footpaths out, to keep the answer a size the servers will give
    const hw = (card.wMeters * card.hMeters) / 1e6 > PATHS_KM2 ? 'way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|road)(_link)?$"]' : 'way["highway"]';
    const q = `[out:json][timeout:90];(${hw}${box};way["railway"~"^(rail|subway|light_rail|tram)$"]${box};way["natural"="coastline"]${box};);out geom;`;
    // the public query servers are often busy: try the next one before giving up
    let data = null, lastErr = null;
    for (const url of [OVERPASS_URL, 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
      try {
        const resp = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const txt = await resp.text();
        if (txt[0] !== '{') throw new Error('error page'); // the server answered with an error page
        data = JSON.parse(txt);
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!data) throw new Error('the street-line servers are busy or not answering; press Re-fetch in a minute');
    // Same projection as the tiles, so lines sit exactly on the raster.
    const cx = (lon2x(w, 0) + lon2x(e, 0)) / 2, cy = (lat2y(n, 0) + lat2y(s, 0)) / 2;
    const k = EARTH * Math.cos((((s + n) / 2) * Math.PI) / 180);
    const lines = [];
    for (const el of data.elements || []) {
      if (el.type !== 'way' || !el.geometry) continue;
      const t = el.tags || {};
      const cls = t.natural === 'coastline' ? 'coast' : t.railway ? 'rail' : HIGHWAY_CLASS[t.highway];
      if (!cls) continue;
      const p = [];
      for (const g of el.geometry) p.push(Math.round((lon2x(g.lon, 0) - cx) * k * 10) / 10, Math.round((cy - lat2y(g.lat, 0)) * k * 10) / 10);
      lines.push({ c: cls, p });
    }
    return { lines };
  }

  // One Path2D per line class, in card-local canvas space (x east, y down = south).
  function buildPaths(lines) {
    const paths = {};
    for (const l of lines) {
      const path = paths[l.c] || (paths[l.c] = new Path2D());
      path.moveTo(l.p[0], -l.p[1]);
      for (let i = 2; i < l.p.length; i += 2) path.lineTo(l.p[i], -l.p[i + 1]);
    }
    return paths;
  }

  const VECTOR_STYLE = [
    ['coast', '#63b6ee', 1.6, null],
    ['path', '#8fc79a', 0.9, [4, 4]],
    ['minor', '#f1e8d6', 1.2, null],
    ['mid', '#ffd391', 1.9, null],
    ['major', '#ffae57', 2.6, null],
    ['rail', '#c7a2ff', 1.4, [7, 5]],
  ];

  // ---- drawing -----------------------------------------------------------------------------

  Ref.draw = function (ctx) {
    const V = MB.view;
    const z = V.cam.zoom, dpr = window.devicePixelRatio || 1;
    const active = MB.tools.current && MB.tools.current.id === 'reference';
    for (const c of D.list(CARDS)) {
      if (c.hidden) continue;
      const r = resOf(c.id);
      if (r.rasterState === 'idle' || r.vectorState === 'idle') Ref.ensure(c);
      const [sx, sy] = V.w2s(c.x, c.y);
      const k = z * c.scale;
      const a = (-c.rotation * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
      ctx.setTransform(dpr * k * cos, dpr * k * sin, -dpr * k * sin, dpr * k * cos, dpr * sx, dpr * sy);
      const w = c.wMeters, h = c.hMeters;
      ctx.globalAlpha = c.opacity;
      const show = c.show || {};
      const shaped = hasShape(c), holes = Ref.holes(c), clipped = shaped || holes.length;
      if (clipped) {
        ctx.save();
        ctx.clip(clipPath(c, holes), 'evenodd');
      }
      if (show.raster !== false && r.raster) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(r.raster, -w / 2, -h / 2, w, h);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(-w / 2, -h / 2, w, h);
      }
      if (show.vector !== false && r.vector) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-w / 2, -h / 2, w, h);
        ctx.clip();
        ctx.globalAlpha = Math.min(1, c.opacity + 0.35);
        ctx.lineJoin = 'round';
        for (const [cls, color, px, dash] of VECTOR_STYLE) {
          if (!r.vector[cls] || (cls === 'path' && k < 0.5)) continue;
          ctx.strokeStyle = color;
          ctx.lineWidth = px / k;
          ctx.setLineDash(dash ? dash.map((d) => d / k) : []);
          ctx.stroke(r.vector[cls]);
        }
        ctx.restore();
      }
      if (clipped) ctx.restore();
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      if (active || c.id === Ref.selectedId) {
        ctx.strokeStyle = c.id === Ref.selectedId ? V.COLORS.accent : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = (c.id === Ref.selectedId ? 2 : 1) / k;
        if (holes.length) {
          // where pieces were cut out
          ctx.save();
          ctx.setLineDash([4 / k, 4 / k]);
          for (const ring of holes) {
            ctx.beginPath();
            ring.forEach((pt, i) => (i ? ctx.lineTo(pt[0], -pt[1]) : ctx.moveTo(pt[0], -pt[1])));
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
        }
        if (shaped) {
          ctx.stroke(shapePath(c));
          // the box the handles sit on, faintly
          ctx.setLineDash([6 / k, 6 / k]);
          ctx.lineWidth = 1 / k;
          ctx.strokeStyle = 'rgba(255,255,255,0.25)';
          ctx.strokeRect(-w / 2, -h / 2, w, h);
          ctx.setLineDash([]);
        } else ctx.strokeRect(-w / 2, -h / 2, w, h);
      }
      V.screenSpace(ctx);
      const msg = r.progress || (r.rasterState === 'error' && !r.raster ? 'Tiles unavailable: ' + r.rasterError : '');
      if (msg) V.label(ctx, msg, sx, sy);
    }
    V.screenSpace(ctx);
  };

  // ---- creating and removing ---------------------------------------------------------------

  // shapeLL: optional outline as [lon, lat] corners; the card is then clipped to it and bbox is
  // taken from it.
  Ref.create = function (bbox, name, shapeLL) {
    const card = makeCard(bbox, name, shapeLL);
    D.transact('Import a real map', () => D.add(CARDS, card));
    Ref.ensure(card);
    return card;
  };
  function makeCard(bbox, name, shapeLL) {
    let shape = null;
    if (shapeLL && shapeLL.length >= 3) {
      bbox = [Math.min(...shapeLL.map((p) => p[0])), Math.min(...shapeLL.map((p) => p[1])), Math.max(...shapeLL.map((p) => p[0])), Math.max(...shapeLL.map((p) => p[1]))];
      bbox = bbox.map((v) => Math.round(v * 1e6) / 1e6);
      const [bw, bs, be, bn] = bbox;
      const cx = (lon2x(bw, 0) + lon2x(be, 0)) / 2, cy = (lat2y(bn, 0) + lat2y(bs, 0)) / 2;
      const k = EARTH * Math.cos((((bs + bn) / 2) * Math.PI) / 180);
      shape = shapeLL.map((p) => [U.r2((lon2x(p[0], 0) - cx) * k), U.r2((cy - lat2y(p[1], 0)) * k)]);
    }
    const [w, h] = sizeMeters(bbox);
    const V = MB.view;
    const card = {
      id: D.uid('r', CARDS), name: name || 'Real map ' + (D.list(CARDS).length + 1), source: 'osm',
      bbox: bbox.map((v) => Math.round(v * 1e6) / 1e6),
      x: U.r2(V.cam.x), y: U.r2(V.cam.y), scale: 1, rotation: 0, opacity: 0.6,
      wMeters: U.r2(w), hMeters: U.r2(h), show: { raster: true, vector: true }, hidden: false,
    };
    if (shape) card.shape = shape;
    return card;
  }

  // Cut a piece out of a card: pts is an outline in world metres drawn over the card. The piece
  // becomes a card of its own (fresh tiles for just that area), placed exactly where it was and
  // put on top, so it can be moved and scaled on its own. With hole, the original card leaves
  // that area empty, so a piece made smaller doesn't show the old copy around it.
  Ref.cutPiece = function (card, pts, opts) {
    const o = Object.assign({ hole: true }, opts || {});
    const local = pts.map((p) => Ref.toLocal(card, p[0], p[1]).map(U.r2));
    const [w, s, e, n] = card.bbox;
    const cx = (lon2x(w, 0) + lon2x(e, 0)) / 2, cy = (lat2y(n, 0) + lat2y(s, 0)) / 2;
    const k = EARTH * Math.cos((((s + n) / 2) * Math.PI) / 180);
    const shapeLL = local.map(([lx, ly]) => [x2lon(cx + lx / k, 0), y2lat(cy - ly / k, 0)]);
    const count = D.list(CARDS).filter((c) => c.pieceOf === card.id).length;
    const piece = makeCard(null, card.name + ' piece ' + (count + 1), shapeLL);
    // the piece's middle, back in the parent card's own metres, then onto the map
    const [bw, bs, be, bn] = piece.bbox;
    const mx = (lon2x(bw, 0) + lon2x(be, 0)) / 2, my = (lat2y(bn, 0) + lat2y(bs, 0)) / 2;
    const at = Ref.toWorld(card, (mx - cx) * k, (cy - my) * k);
    Object.assign(piece, { x: U.r2(at[0]), y: U.r2(at[1]), scale: card.scale, rotation: card.rotation, opacity: card.opacity, show: U.clone(card.show || {}), pieceOf: card.id });
    D.transact('Cut piece from real map', () => {
      D.add(CARDS, piece);
      if (o.hole) D.update(CARDS, card.id, { cutouts: [...(card.cutouts || []), { id: piece.id, ring: local }] });
    });
    // the piece starts with the parent's elevation settings (water level, depth...)
    try {
      const prefs = localStorage.getItem('mb.stamp.' + card.id);
      if (prefs) localStorage.setItem('mb.stamp.' + piece.id, prefs);
    } catch (err) { /* private mode */ }
    Ref.ensure(piece);
    return piece;
  };

  // Stacking: later in the list is higher. The top card is drawn on top, is picked first, and
  // wins where stamped ground overlaps. where: 'top' | 'up' | 'down' | 'bottom'.
  Ref.stackPos = (c) => D.list(CARDS).indexOf(c);
  Ref.restack = function (id, where) {
    const list = D.list(CARDS), c = D.get(CARDS, id);
    const i = list.indexOf(c), last = list.length - 1;
    if (i < 0) return;
    const to = where === 'top' ? last : where === 'bottom' ? 0 : where === 'up' ? Math.min(last, i + 1) : Math.max(0, i - 1);
    if (to === i) return;
    D.transact(where === 'top' || where === 'up' ? 'Bring map forward' : 'Send map back', () => {
      D.remove(CARDS, id);
      D.add(CARDS, c, to);
    });
  };

  Ref.remove = function (id) {
    D.transact('Delete real map', () => D.remove(CARDS, id));
    if (Ref.selectedId === id) Ref.select(null);
    // The cache is left in place so undo brings the card back instantly.
  };

  Ref.refetch = function (card) {
    Ref.ensure(card, true);
  };

  D.on('load', () => {
    for (const r of Ref.res.values()) if (r.raster) r.raster.close();
    Ref.res.clear();
    Ref.selectedId = null;
  });

  // ---- area picker (a small slippy map in a dialog) ----------------------------------------

  // The two ways to bring a place in: its streets to trace, or those and the real ground under them.
  const STREET = '<path d="M14 45L21 14M38 45L31 14" stroke="#e8ecf0" stroke-width="2.4"/><path d="M26 17v5M26 28v6M26 40v6" stroke="#ffd391" stroke-width="2.4"/>';
  const WAYS = {
    streets: { name: 'Streets only', text: 'The street map to trace over. The ground stays flat.', icon: STREET },
    terrain: { name: 'Streets + terrain', text: 'The street map, with its real hills and coastline.', icon: '<path d="M1 30L14 9l7 11 8-14 21 24z" fill="#5f8f5a" stroke="#8fc79a" stroke-width="1.4"/><path d="M24.500 14L29 6l6 8-3 2-3-2.500-2.500 2z" fill="#f2f4f6"/><path d="M16 47L22 29M36 47L30 29" stroke="#e8ecf0" stroke-width="2.4"/><path d="M26 31v3M26 38v3M26 45v2" stroke="#ffd391" stroke-width="2.4"/>' },
  };
  Ref.wayButton = (way, onclick, words) => { const w = Object.assign({}, WAYS[way], words); return U.h('button', { class: 'way', dataset: { way }, onclick, html: `<svg viewBox="0 0 52 52" fill="none" stroke-linecap="round" stroke-linejoin="round">${w.icon}</svg><span><b>${w.name}</b><span>${w.text}</span></span>` }); };
  // Brings a place in, in view; with hills, the land made big enough for it and its ground laid down as well.
  Ref.bringIn = async function (bbox, name, shape, hills) {
    const ui = MB.ui, V = MB.view;
    // the first thing on a map goes in its middle, where the land is
    if (!D.list(CARDS).length && !D.list('roads.nodes').length) { V.cam.x = 0; V.cam.y = 0; }
    const card = Ref.create(bbox, name, shape);
    MB.tools.set('reference'); Ref.select(card.id); V.fitBox(MB.geom.bbox(Ref.corners(card)));
    if (hills) await MB.terrain.addHills(card);
    return card;
  };
  // (cancelled: called when the picker is left without bringing anything in)
  Ref.openPicker = function (cancelled) {
    const h = U.h;
    let st = { lon: -70.86, lat: 42.5, z: 12 };
    try {
      const saved = JSON.parse(localStorage.getItem('mb.picker') || 'null');
      if (saved && isFinite(saved.lon)) st = saved;
    } catch (e) {}
    let sel = null; // [w, s, e, n]
    let shape = null; // [[lon, lat], ...] when the area is a custom outline
    let pts = null, hover = null; // an outline being drawn
    let drawMode = false, drag = null;
    const tiles = new Map();
    // the map fills the window: the dialog is as wide as the screen allows
    const W = Math.max(600, Math.min(1900, window.innerWidth - 24) - 38), ask = D.world && !D.list(CARDS).length && !D.list('roads.nodes').length && !D.list('buildings').length, H = Math.max(240, window.innerHeight - (ask ? 424 : 362));
    const cv = h('canvas', { width: W, height: H, class: 'picker-map' });
    const c = cv.getContext('2d');
    const info = h('div', { class: 'picker-info' }, 'Press Draw rectangle and drag (or Shift+drag), or press Draw shape and click the corners of any outline.');
    const nameInput = h('input', { type: 'text', placeholder: 'A name for it, e.g. Downtown Lynn', class: 'grow' });
    const searchInput = h('input', { type: 'text', placeholder: 'Find a place, e.g. Marblehead Harbor', class: 'grow' });
    const drawBtn = h('button', { class: 'btn', title: 'Drag out a rectangle', onclick: () => { setShape(false); setDraw(!drawMode); } }, 'Draw rectangle');
    const shapeBtn = h('button', { class: 'btn', title: 'Click the corners of any outline: follow a coast, a town line, a neighbourhood', onclick: () => { setDraw(false); setShape(!pts); } }, 'Draw shape');
    function setShape(on) {
      pts = on ? [] : null;
      hover = null;
      shapeBtn.classList.toggle('on', !!on);
      cv.style.cursor = on ? 'crosshair' : 'grab';
      if (on) info.textContent = 'Click each corner of the area. Click the first corner again, double-click or press Enter to finish. Backspace takes the last corner back. Drag to move the map.';
    }
    function closeShape() {
      const ring = pts || [];
      if (ring.length < 3) return;
      const box = [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[1]))];
      const [w, hh] = sizeMeters(box);
      if (w < 20 || hh < 20) return;
      sel = box;
      shape = ring;
      setShape(false);
      describe();
      paint();
    }
    const ways = [Ref.wayButton('streets', () => create(false)), Ref.wayButton('terrain', () => create(true))];
    for (const b of ways) b.disabled = true;

    function setDraw(on) {
      drawMode = on;
      drawBtn.classList.toggle('on', on);
      cv.style.cursor = on ? 'crosshair' : 'grab';
    }
    function tile(z, x, y) {
      const key = z + '/' + x + '/' + y;
      let img = tiles.get(key);
      if (!img) {
        img = new Image();
        img.onload = paint;
        img.src = TILE_URL(z, x, y);
        tiles.set(key, img);
      }
      return img;
    }
    const toPx = (lon, lat) => [lon2x(lon, st.z) - lon2x(st.lon, st.z) + W / 2, lat2y(lat, st.z) - lat2y(st.lat, st.z) + H / 2];
    const toLL = (px, py) => [x2lon(px - W / 2 + lon2x(st.lon, st.z), st.z), y2lat(py - H / 2 + lat2y(st.lat, st.z), st.z)];
    function paint() {
      c.fillStyle = '#2a2d31';
      c.fillRect(0, 0, W, H);
      const cx = lon2x(st.lon, st.z), cy = lat2y(st.lat, st.z);
      const max = 2 ** st.z;
      for (let tx = Math.floor((cx - W / 2) / 256); tx <= Math.floor((cx + W / 2) / 256); tx++) {
        for (let ty = Math.floor((cy - H / 2) / 256); ty <= Math.floor((cy + H / 2) / 256); ty++) {
          if (ty < 0 || ty >= max) continue;
          const img = tile(st.z, ((tx % max) + max) % max, ty);
          if (img.complete && img.naturalWidth) c.drawImage(img, Math.round(tx * 256 - cx + W / 2), Math.round(ty * 256 - cy + H / 2));
        }
      }
      const box = drag && drag.kind === 'rect' ? drag.box : sel;
      const ring = pts ? (hover && pts.length ? [...pts, hover] : pts) : shape && !(drag && drag.kind === 'rect') ? shape : null;
      if (ring && ring.length) {
        c.beginPath();
        ring.forEach((p, i) => {
          const [x, y] = toPx(p[0], p[1]);
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        });
        if (!pts || ring.length > 2) c.closePath();
        c.fillStyle = 'rgba(76,194,255,0.18)';
        if (ring.length > 2) c.fill();
        c.strokeStyle = '#4cc2ff';
        c.lineWidth = 2;
        c.stroke();
        if (pts) pts.forEach((p, i) => {
          const [x, y] = toPx(p[0], p[1]);
          c.beginPath();
          c.arc(x, y, i === 0 && pts.length >= 3 ? 7 : 4, 0, Math.PI * 2);
          c.fillStyle = i === 0 ? '#4cc2ff' : '#fff';
          c.fill();
        });
      } else if (box) {
        const [x0, y0] = toPx(box[0], box[3]), [x1, y1] = toPx(box[2], box[1]);
        c.fillStyle = 'rgba(76,194,255,0.18)';
        c.fillRect(x0, y0, x1 - x0, y1 - y0);
        c.strokeStyle = '#4cc2ff';
        c.lineWidth = 2;
        c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      }
      c.fillStyle = 'rgba(255,255,255,0.8)';
      c.fillRect(W - 190, H - 18, 190, 18);
      c.fillStyle = '#222';
      c.font = '11px system-ui, sans-serif';
      c.textAlign = 'right';
      c.fillText('© OpenStreetMap contributors', W - 6, H - 5);
    }
    function describe() {
      if (!sel) return;
      const [w, hh] = sizeMeters(sel);
      const z = chooseZoom(sel);
      const big = (w * hh) / 1e6 > MAX_VECTOR_KM2;
      info.textContent = (shape ? 'Custom shape, ' + shape.length + ' corners · ' : '') + `${(w / 1000).toFixed(2)} × ${(hh / 1000).toFixed(2)} km · ${shape ? 'up to ' : ''}${tileCount(sel, z)} tiles at zoom ${z}` + (big ? ' · too large for street lines: only the map picture comes in' : (w * hh) / 1e6 > PATHS_KM2 ? ' · plus street lines (no footpaths at this size)' : ' · plus street lines') + (z < 15 ? ' · for a sharper picture, make several smaller cards' : '');
      for (const b of ways) b.disabled = false;
      findRegion();
    }
    // on an empty map the place says what region the map is in; the choice can be changed before it comes in
    let region = null, picked = false; const whereLine = h('div', { class: 'picker-where', hidden: true });
    function findRegion() {
      if (!ask) return;
      const f = MB.where.at((sel[1] + sel[3]) / 2, (sel[0] + sel[2]) / 2); if (!picked) region = f.pack;
      const few = !picked && !f.sure ? [f.pack, ...f.others] : [region];
      whereLine.hidden = false;
      whereLine.replaceChildren(h('span', null, picked ? 'It will look like' : f.sure ? 'This looks like' : 'We have nothing from this part of the world yet. Closest:'),
        ...few.map((p) => h('button', { class: 'chip where-pick' + (p === region ? ' on' : ''), dataset: { pack: p }, onclick: () => { if (few.length > 1) { region = p; for (const b of whereLine.querySelectorAll('.where-pick')) b.classList.toggle('on', b.dataset.pack === p); } else change(); } }, MB.where.picture(p, 'region-chip'), MB.where.nameOf(p))),
        h('button', { class: 'btn where-change', onclick: change }, few.length > 1 ? 'Something else…' : 'Change…'));
    }
    const change = () => MB.where.ask({ pack: region, done: (p) => { region = p; picked = true; findRegion(); } });
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
    };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      const [px, py] = pos(e);
      if (pts) drag = { kind: 'pan', px, py, sx: px, sy: py, click: true }; // a click adds a corner, a drag moves the map
      else if (drawMode || e.shiftKey) {
        const ll = toLL(px, py);
        drag = { kind: 'rect', a: ll, box: [ll[0], ll[1], ll[0], ll[1]] };
      } else drag = { kind: 'pan', px, py };
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) {
        if (pts) {
          const [hx, hy] = pos(e);
          hover = toLL(hx, hy);
          paint();
        }
        return;
      }
      const [px, py] = pos(e);
      if (drag.click && Math.hypot(px - drag.sx, py - drag.sy) > 5) drag.click = false;
      if (drag.kind === 'pan') {
        const cx = lon2x(st.lon, st.z) - (px - drag.px), cy = lat2y(st.lat, st.z) - (py - drag.py);
        st.lon = x2lon(cx, st.z);
        st.lat = U.clamp(y2lat(cy, st.z), -85, 85);
        drag.px = px;
        drag.py = py;
      } else {
        const b = toLL(px, py), a = drag.a;
        drag.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      }
      paint();
    });
    cv.addEventListener('pointerup', (e) => {
      if (drag && drag.click && pts) {
        const [px, py] = pos(e);
        if (pts.length >= 3) {
          const [fx, fy] = toPx(pts[0][0], pts[0][1]);
          if (Math.hypot(fx - px, fy - py) < 10) {
            drag = null;
            return closeShape();
          }
        }
        const last = pts[pts.length - 1], ll = toLL(px, py);
        // the second click of a double-click lands on the corner just made
        if (!last || Math.hypot(...toPx(last[0], last[1]).map((v, i) => v - [px, py][i])) > 3) pts.push(ll);
      }
      if (drag && drag.kind === 'rect') {
        const [w, hh] = sizeMeters(drag.box);
        if (w > 20 && hh > 20) {
          shape = null;
          sel = drag.box;
          describe();
          setDraw(false);
        }
      }
      drag = null;
      paint();
    });
    cv.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const [px, py] = pos(e);
        const before = toLL(px, py);
        st.z = U.clamp(st.z + (e.deltaY < 0 ? 1 : -1), 3, 18);
        // keep the point under the cursor fixed
        st.lon = x2lon(lon2x(before[0], st.z) - (px - W / 2), st.z);
        st.lat = y2lat(lat2y(before[1], st.z) - (py - H / 2), st.z);
        paint();
      },
      { passive: false }
    );
    async function search() {
      const q = searchInput.value.trim();
      if (!q) return;
      info.textContent = 'Searching…';
      try {
        const resp = await fetch(NOMINATIM_URL + '?format=json&limit=1&q=' + encodeURIComponent(q));
        const hit = (await resp.json())[0];
        if (!hit) {
          info.textContent = 'No place found for "' + q + '".';
          return;
        }
        st.lon = +hit.lon;
        st.lat = +hit.lat;
        const bb = hit.boundingbox.map(Number); // [south, north, west, east]
        let z = 17;
        while (z > 4 && (lon2x(bb[3], z) - lon2x(bb[2], z) > W * 0.8 || lat2y(bb[0], z) - lat2y(bb[1], z) > H * 0.8)) z--;
        st.z = z;
        if (!nameInput.value) nameInput.value = hit.display_name.split(',')[0];
        info.textContent = hit.display_name;
        paint();
      } catch (e) {
        info.textContent = 'Search failed (offline?).';
      }
    }
    cv.addEventListener('dblclick', () => pts && closeShape());
    const onKey = (e) => {
      if (!pts || !document.body.contains(cv)) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'Enter') closeShape();
      else if (e.key === 'Backspace') {
        pts.pop();
        paint();
      } else if (e.key === 'Escape' && pts.length) {
        pts = [];
        paint();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') search();
      e.stopPropagation();
    });
    const body = h('div', { class: 'picker' },
      h('div', { class: 'row' }, searchInput, h('button', { class: 'btn', onclick: search }, 'Search'), drawBtn, shapeBtn),
      cv,
      info, whereLine,
      h('div', { class: 'row' }, h('label', null, 'Name'), nameInput),
      h('div', { class: 'ways' }, ways)
    );
    const modal = MB.ui.modal({
      title: 'Import a real place',
      body,
      wide: true,
      buttons: [h('button', { class: 'btn', onclick: () => modal.close() }, 'Cancel')],
    });
    // Every way out (Create, Cancel, Esc: the dialog's own Esc handler calls this same close)
    // takes the picker's key listener with it.
    const closeModal = modal.close; let made = false;
    modal.close = () => {
      window.removeEventListener('keydown', onKey, true);
      closeModal();
      if (!made && cancelled) cancelled();
    };
    const create = (hills) => {
      try {
        localStorage.setItem('mb.picker', JSON.stringify(st));
      } catch (e) {}
      made = true; modal.close();
      if (region) MB.where.set(region);
      Ref.bringIn(sel, nameInput.value.trim(), shape, hills);
    };
    setDraw(false);
    paint();
  };
})();
