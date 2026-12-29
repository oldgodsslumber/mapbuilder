// Map view: the world drawn as a clean street map, the way a phone map app shows a city.
// It is a picture of the world, not an editor: the picture is painted once into an off-screen
// image a little bigger than the window and reused while panning; it is repainted when the zoom
// settles, when the view leaves the painted area, or when the world has changed.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools;
  const h = U.h;
  const MV = (MB.mapview = { on: false, theme: 'light', picked: null });
  try {
    if (localStorage.getItem('mb.maptheme') === 'dark') MV.theme = 'dark';
  } catch (e) {}

  // road colours are [fill, edge]
  MV.THEMES = {
    light: {
      name: 'Light', land: '#f2efe9', water: '#aad3df', park: '#c8e6b4', forest: '#aed6a0', lawn: '#d8eec8', farmland: '#eef0d5',
      golf: { rough: '#c2e2ac', fairway: '#b4dc98', tee: '#a9d68b', green: '#9fd27f', bunker: '#f1e6c4' },
      building: '#dedbd3', buildingLine: '#c8c4ba', doorTick: '#8f877a', parking: '#e6e3dc', pitch: '#b7dba0', pitchLine: '#9cc884',
      lot: { commercial: '#fbeedd', office: '#e6eef8', industrial: '#e9e6ea', civic: '#f1e4f3' },
      road: { highway: ['#f8b25c', '#d98d2e'], primary: ['#fde293', '#e3bf58'], secondary: ['#ffffff', '#c4c0b6'], local: ['#ffffff', '#d0ccc3'], service: ['#f8f6f2', '#d6d2c9'], dirt: ['#e6d9bb', '#c4b388'] },
      island: '#c8e6b4', trail: '#a58f6c', walk: '#ffffff', walkLine: '#cbc6bb', rail: '#80848b', railDash: '#ffffff',
      text: '#3c4043', textMajor: '#4a3c12', textPoi: '#7a4a2b', textWater: '#3b7a9c', textPark: '#3a7537', halo: '#ffffff', arrow: '#a3a8ae',
      ui: '#3c4043', uiBg: 'rgba(255,255,255,0.88)', station: '#2f5fb3',
    },
    dark: {
      name: 'Dark', land: '#242f3e', water: '#17263c', park: '#263c3f', forest: '#1f3a37', lawn: '#2a4144', farmland: '#2d3640',
      golf: { rough: '#283f3c', fairway: '#2e4a40', tee: '#325044', green: '#365648', bunker: '#4a4a40' },
      building: '#2f3b4c', buildingLine: '#3a475a', doorTick: '#6f7f96', parking: '#2b3545', pitch: '#2c4a44', pitchLine: '#37594f',
      lot: { commercial: '#30323f', office: '#28364a', industrial: '#2c3340', civic: '#322f45' },
      road: { highway: ['#746855', '#1f2835'], primary: ['#5d5a4c', '#1f2835'], secondary: ['#3d4c5f', '#212a37'], local: ['#38414e', '#212a37'], service: ['#313a46', '#232c39'], dirt: ['#3b3a35', '#232c39'] },
      island: '#263c3f', trail: '#6b6250', walk: '#45505f', walkLine: '#2a3340', rail: '#5f6b7c', railDash: '#242f3e',
      text: '#9ca5b3', textMajor: '#f3d19c', textPoi: '#d59563', textWater: '#515c6d', textPark: '#6b9a76', halo: '#17212e', arrow: '#5a6676',
      ui: '#d0d6de', uiBg: 'rgba(23,33,46,0.88)', station: '#7fa6e8',
    },
  };

  // ---- what kind of road is this, as a map would show it ---------------------------------------

  const RANK = { dirt: 0, service: 1, local: 2, secondary: 3, primary: 4, highway: 5 };
  const MIN_PX = { dirt: 1.2, service: 1.2, local: 2, secondary: 3, primary: 4, highway: 5 };
  const SHOW_AT = { dirt: 0.22, service: 0.22, local: 0.07, secondary: 0, primary: 0, highway: 0 }; // pixels per metre
  const LABEL_AT = { dirt: 0.5, service: 0.5, local: 0.45, secondary: 0.3, primary: 0.18, highway: 0.1 };
  MV.roadClass = function (seg) {
    const t = R.type(seg);
    if (t.surface === 'dirt' || t.surface === 'coral-sand') return 'dirt';
    if (t.ring) return 'local';
    if (t.ramp) return 'highway';
    if (t.service) return 'service';
    const sp = R.speedLimit(seg), lanes = R.dims(seg, t).lanes;
    if (t.divided || sp >= 50) return 'highway';
    if (lanes >= 4 || sp >= 35) return 'primary';
    if (sp >= 30 || t.median > 0) return 'secondary';
    return 'local';
  };

  // ---- painting ------------------------------------------------------------------------------------

  // Paint the map for the world box [x0, y0, x1, y1] at k pixels per metre onto c (a 2D context
  // of a canvas W x H pixels). s scales text and icons (2 on a high-density screen).
  function paint(c, box, k, W, H, th, s) {
    const X = (x) => (x - box[0]) * k, Y = (y) => (box[3] - y) * k;
    const pad = 40 / k, vb = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad];
    const seen = (b) => G.boxOverlap(b, vb);
    const ring = (poly) => {
      c.moveTo(X(poly[0][0]), Y(poly[0][1]));
      for (let i = 1; i < poly.length; i++) c.lineTo(X(poly[i][0]), Y(poly[i][1]));
      c.closePath();
    };
    const fillShapes = (list, color) => {
      c.beginPath();
      let any = false;
      for (const g of list) {
        if (!g.polygon || g.polygon.length < 3 || !seen(G.bbox(g.polygon))) continue;
        any = true;
        ring(g.polygon);
        for (const hole of g.holes || []) if (hole.length >= 3) ring(hole);
      }
      if (any) {
        c.fillStyle = color;
        c.fill('evenodd');
      }
    };
    const line = (poly) => {
      c.moveTo(X(poly[0][0]), Y(poly[0][1]));
      for (let i = 1; i < poly.length; i++) c.lineTo(X(poly[i][0]), Y(poly[i][1]));
    };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.setLineDash([]);
    c.fillStyle = th.land;
    c.fillRect(0, 0, W, H);

    // sea: ground below sea level, from the terrain
    const Tn = MB.terrain;
    if (Tn && Tn.exists()) {
      const m = Tn.meta(), sea = Tn.seaLevel(), step = 4;
      const tx0 = m.originX, ty0 = m.originY, tx1 = m.originX + (m.size - 1) * m.sampleMeters, ty1 = m.originY + (m.size - 1) * m.sampleMeters;
      if (m.minHeight < sea && G.boxOverlap([tx0, ty0, tx1, ty1], box)) {
        const w = Math.ceil(W / step), hh = Math.ceil(H / step);
        const off = document.createElement('canvas');
        off.width = w;
        off.height = hh;
        const oc = off.getContext('2d'), img = oc.createImageData(w, hh), d = img.data;
        const col = [parseInt(th.water.slice(1, 3), 16), parseInt(th.water.slice(3, 5), 16), parseInt(th.water.slice(5, 7), 16)];
        let any = false;
        for (let j = 0; j < hh; j++) {
          const wy = box[3] - ((j + 0.5) * step) / k;
          if (wy < ty0 || wy > ty1) continue;
          for (let i = 0; i < w; i++) {
            const wx = box[0] + ((i + 0.5) * step) / k;
            if (wx < tx0 || wx > tx1 || Tn.heightAt(wx, wy) >= sea) continue;
            const o = (j * w + i) * 4;
            d[o] = col[0];
            d[o + 1] = col[1];
            d[o + 2] = col[2];
            d[o + 3] = 255;
            any = true;
          }
        }
        if (any) {
          oc.putImageData(img, 0, 0);
          c.imageSmoothingEnabled = true;
          c.drawImage(off, 0, 0, w * step, hh * step);
        }
      }
    }

    // green space, then water
    const green = D.list('greenery');
    for (const kind of ['farmland', 'lawn', 'park', 'forest']) fillShapes(green.filter((g) => g.kind === kind || (kind === 'forest' && g.kind === 'pine-belt') || (kind === 'farmland' && g.kind === 'meadow')), th[kind]);
    fillShapes(green.filter((g) => !['farmland', 'lawn', 'park', 'forest', 'pine-belt', 'meadow'].includes(g.kind)), th.park);
    if (MB.golf) for (const kd of ['rough', 'fairway', 'tee', 'green', 'bunker']) fillShapes(D.list('golf').filter((a) => a.kind === kd), th.golf[kd]);
    fillShapes(D.list('water'), th.water);

    // a faint tint under shops, offices, industry and civic lots
    if (k >= 0.3) {
      const zones = new Map(D.list('zones').map((z) => [z.id, z]));
      const by = {};
      for (const l of D.list('lots')) {
        const z = zones.get(l.zone);
        if (!z || !th.lot[z.use]) continue;
        (by[z.use] = by[z.use] || []).push(l);
      }
      for (const use in by) fillShapes(by[use], th.lot[use]);
    }

    // parking lots and playing fields, as plain shapes. Fences, play pieces and street furniture
    // are left off: a street map does not show them.
    if (k >= 0.3 && MB.surfaces) fillShapes(D.list('surfaces').filter((sf) => MB.surfaces.type(sf).parking), th.parking);
    if (k >= 0.2 && MB.sports) {
      const pitches = D.list('sports').filter((f) => !MB.sports.type(f).prop).map((f) => ({ polygon: MB.sports.build(f).outline }));
      fillShapes(pitches, th.pitch);
      if (k >= 0.6) {
        c.beginPath();
        for (const g of pitches) if (seen(G.bbox(g.polygon))) ring(g.polygon);
        c.strokeStyle = th.pitchLine;
        c.lineWidth = Math.max(0.6, 0.8 * s);
        c.stroke();
      }
    }

    // footpaths
    if (k >= 0.35 && MB.paths) {
      for (const f of D.list('footpaths')) {
        if (!f.points || f.points.length < 2 || !seen(G.bbox(f.points))) continue;
        const pt = MB.paths.type(f), w = Math.max(1.2 * s, MB.paths.width(f) * k);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        if (pt.id === 'trail') {
          c.beginPath();
          line(f.points);
          c.strokeStyle = th.trail;
          c.lineWidth = Math.max(1.2 * s, Math.min(w, 2.5 * s));
          c.setLineDash([4 * s, 4 * s]);
          c.stroke();
          c.setLineDash([]);
        } else {
          c.beginPath();
          line(f.points);
          c.strokeStyle = th.walkLine;
          c.lineWidth = w + 1.5 * s;
          c.stroke();
          c.strokeStyle = th.walk;
          c.lineWidth = w;
          c.stroke();
        }
      }
    }

    // buildings
    if (k >= 0.6) {
      c.beginPath();
      let any = false;
      for (const b of D.list('buildings')) {
        const fp = b.resolved && b.resolved.footprint;
        if (!fp || fp.length < 3 || !seen(G.bbox(fp))) continue;
        ring(fp);
        any = true;
      }
      if (any) {
        c.fillStyle = th.building;
        c.fill();
        c.strokeStyle = th.buildingLine;
        c.lineWidth = Math.max(0.6, 0.8 * s);
        c.stroke();
      }
      // a place you can walk into (its roll, b.interior): its doors marked close in, a short dark tick
      // on the wall for the front door and one for the back door (js/yard.js frontDoor, storeDoor)
      const YD = MB.yard;
      if (any && k >= 1.6 && YD && YD.frontDoor) {
        c.beginPath();
        for (const b of D.list('buildings')) {
          const r = b.resolved, fp0 = r && r.footprint;
          if (!b.interior || !fp0 || fp0.length < 3 || (r.shops && r.shops.length > 1) || !seen(G.bbox(fp0))) continue;
          const fp = YD.ccw(fp0);
          for (const [dr, w] of [[YD.frontDoor(b, fp), 1.6], ...YD.storeDoor(b, fp).map((q) => [q, 0.9])]) {
            if (!dr) continue;
            const p = fp[dr.i], q = fp[(dr.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len;
            const a0 = Math.max(0, dr.d - w / 2), a1 = Math.min(len, dr.d + w / 2);
            c.moveTo(X(p[0] + tx * a0), Y(p[1] + ty * a0));
            c.lineTo(X(p[0] + tx * a1), Y(p[1] + ty * a1));
          }
        }
        c.strokeStyle = th.doorTick;
        c.lineWidth = Math.max(1.5 * s, 0.3 * k);
        c.lineCap = 'butt';
        c.stroke();
      }
    }

    // roads: every edge first, then every surface, minor roads underneath major ones
    const roads = [];
    for (const seg of D.list(R.SEGS)) {
      const g = R.geo(seg), cls = MV.roadClass(seg);
      if (k < SHOW_AT[cls]) continue;
      const true_ = R.dims(seg).roadway;
      if (!seen([g.bbox[0] - true_, g.bbox[1] - true_, g.bbox[2] + true_, g.bbox[3] + true_])) continue;
      roads.push({ seg, g, cls, w: Math.max(true_ * k, MIN_PX[cls] * s) });
    }
    roads.sort((a, b) => RANK[a.cls] - RANK[b.cls]);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const edge = k >= 0.25 ? 2 * s : s;
    for (const r of roads) {
      if (r.cls === 'dirt') continue;
      c.beginPath();
      line(r.g.poly);
      c.strokeStyle = th.road[r.cls][1];
      c.lineWidth = r.w + edge;
      c.stroke();
    }
    for (const r of roads) {
      c.beginPath();
      line(r.g.poly);
      c.strokeStyle = th.road[r.cls][0];
      c.lineWidth = r.w;
      if (r.cls === 'dirt') c.setLineDash([6 * s, 5 * s]), (c.lineCap = 'butt');
      c.stroke();
      if (r.cls === 'dirt') c.setLineDash([]), (c.lineCap = 'round');
    }
    // roundabout islands
    const RB = MB.roundabouts;
    for (const rb of RB ? D.list(RB.RBS) : []) {
      const sh = RB.shape(rb);
      if (!seen([rb.x - sh.outer, rb.y - sh.outer, rb.x + sh.outer, rb.y + sh.outer]) || sh.island * k < 1.5) continue;
      c.beginPath();
      c.arc(X(rb.x), Y(rb.y), sh.island * k, 0, Math.PI * 2);
      c.fillStyle = th.island;
      c.fill();
    }
    // one-way arrows
    if (k >= 1.2) {
      c.fillStyle = th.arrow;
      for (const r of roads) {
        if (!R.type(r.seg).oneWay || r.seg.roundabout || r.w < 7 * s) continue;
        const lenPx = r.g.len * k, n = Math.floor(lenPx / (110 * s));
        for (let i = 0; i < n; i++) {
          const p = G.polyAt(r.g.poly, r.g.cum, (r.g.len * (i + 0.5)) / n);
          const a = Math.atan2(-p.ty, p.tx), q = 4 * s;
          c.save();
          c.translate(X(p.x), Y(p.y));
          c.rotate(a);
          c.beginPath();
          c.moveTo(q, 0);
          c.lineTo(-q * 0.6, -q * 0.75);
          c.lineTo(-q * 0.2, 0);
          c.lineTo(-q * 0.6, q * 0.75);
          c.closePath();
          c.fill();
          c.restore();
        }
      }
    }

    // rail: the classic dashed line
    const Rail = MB.rail;
    if (Rail) {
      c.lineJoin = 'round';
      for (const pass of [0, 1]) {
        c.beginPath();
        let any = false;
        for (const seg of D.list(Rail.SEGS)) {
          const g = Rail.geo(seg);
          if (!seen(g.bbox)) continue;
          line(g.poly);
          any = true;
        }
        if (!any) break;
        c.lineCap = 'butt';
        if (pass === 0) {
          c.strokeStyle = th.rail;
          c.lineWidth = 3 * s;
          c.stroke();
        } else {
          c.strokeStyle = th.railDash;
          c.lineWidth = 1.4 * s;
          c.setLineDash([7 * s, 7 * s]);
          c.stroke();
          c.setLineDash([]);
        }
      }
    }

    labels(c, box, k, th, s, X, Y, seen, roads);
  }

  // ---- labels ----------------------------------------------------------------------------------------

  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function labels(c, box, k, th, s, X, Y, seen, roads) {
    const placed = [];
    const free = (b) => !placed.some((p) => b[0] < p[2] && b[2] > p[0] && b[1] < p[3] && b[3] > p[1]);
    const take = (b) => placed.push(b);
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    // text beside or under a point, with a halo; returns false when there is no room
    const pointLabel = (text, px, py, font, color, mode, gap) => {
      c.font = font;
      const w = c.measureText(text).width, hgt = 13 * s;
      const tries = mode === 'centre' ? [[px - w / 2, py]] : [[px + gap, py], [px - gap - w, py], [px - w / 2, py + gap + hgt * 0.5], [px - w / 2, py - gap - hgt * 0.5]];
      for (const [tx, ty] of tries) {
        const b = [tx - 2 * s, ty - hgt / 2, tx + w + 2 * s, ty + hgt / 2];
        if (!free(b)) continue;
        take(b);
        c.textAlign = 'left';
        c.strokeStyle = th.halo;
        c.lineWidth = 3 * s;
        c.strokeText(text, tx, ty);
        c.fillStyle = color;
        c.fillText(text, tx, ty);
        return true;
      }
      return false;
    };

    // points of interest and stations come first: they are what people look for
    if (k >= 0.12 && MB.pois) {
      for (const p of D.list('pois')) {
        if (!seen([p.x, p.y, p.x, p.y])) continue;
        const px = X(p.x), py = Y(p.y), r = 5.5 * s;
        c.beginPath();
        c.arc(px, py, r, 0, Math.PI * 2);
        c.fillStyle = MB.pois.type(p.type).color;
        c.fill();
        c.strokeStyle = th.halo;
        c.lineWidth = 1.6 * s;
        c.stroke();
        take([px - r, py - r, px + r, py + r]);
        if (p.name && k >= 0.2) pointLabel(p.name, px, py, '600 ' + 11.5 * s + 'px ' + FONT, th.textPoi, 'side', r + 4 * s);
      }
    }
    const Rail = MB.rail;
    if (Rail && k >= 0.08) {
      for (const st of D.list(Rail.STATIONS)) {
        const p = Rail.stationPos(st);
        if (!p || !seen([p.x, p.y, p.x, p.y])) continue;
        const px = X(p.x), py = Y(p.y), r = 5 * s;
        c.beginPath();
        c.roundRect(px - r, py - r, r * 2, r * 2, 2 * s);
        c.fillStyle = th.station;
        c.fill();
        c.strokeStyle = th.halo;
        c.lineWidth = 1.5 * s;
        c.stroke();
        c.fillStyle = th.halo;
        c.fillRect(px - r * 0.55, py - r * 0.5, r * 1.1, r * 0.28);
        c.fillRect(px - r * 0.14, py - r * 0.5, r * 0.28, r * 1.05);
        take([px - r, py - r, px + r, py + r]);
        if (st.name && k >= 0.15) pointLabel(st.name, px, py, '600 ' + 11.5 * s + 'px ' + FONT, th.station, 'side', r + 4 * s);
      }
    }

    // street names, written along the street. Pieces of one street are joined end to end first.
    const named = roads.filter((r) => r.seg.name && !r.seg.roundabout);
    const byName = new Map();
    for (const r of named) {
      if (!byName.has(r.seg.name)) byName.set(r.seg.name, []);
      byName.get(r.seg.name).push(r);
    }
    const chains = [];
    for (const [name, list] of byName) {
      const left = new Set(list);
      while (left.size) {
        const first = left.values().next().value;
        left.delete(first);
        let pts = first.g.poly.slice(), head = first.seg.from, tail = first.seg.to, cls = first.cls;
        for (let grew = true; grew; ) {
          grew = false;
          for (const r of left) {
            let add = null, front = false;
            if (r.seg.from === tail) add = r.g.poly, (tail = r.seg.to);
            else if (r.seg.to === tail) add = r.g.poly.slice().reverse(), (tail = r.seg.from);
            else if (r.seg.to === head) add = r.g.poly, (head = r.seg.from), (front = true);
            else if (r.seg.from === head) add = r.g.poly.slice().reverse(), (head = r.seg.to), (front = true);
            if (!add) continue;
            pts = front ? add.concat(pts.slice(1)) : pts.concat(add.slice(1));
            if (RANK[r.cls] > RANK[cls]) cls = r.cls;
            left.delete(r);
            grew = true;
            break;
          }
        }
        chains.push({ name, cls, pts: pts.map((p) => [X(p[0]), Y(p[1])]) });
      }
    }
    chains.sort((a, b) => RANK[b.cls] - RANK[a.cls]);
    for (const ch of chains) {
      if (k < LABEL_AT[ch.cls]) continue;
      const major = RANK[ch.cls] >= RANK.primary, size = (major ? 12 : 11) * s;
      c.font = (major ? '600 ' : '500 ') + size + 'px ' + FONT;
      const tw = c.measureText(ch.name).width + ch.name.length * 0.6 * s;
      const cum = G.cum(ch.pts), len = cum[cum.length - 1];
      if (len < tw + 14 * s) continue;
      const n = Math.max(1, Math.min(8, Math.floor(len / (tw + 380 * s))));
      for (let i = 0; i < n; i++) {
        const mid = (len * (i + 0.5)) / n, s0 = mid - tw / 2;
        const pm = G.polyAt(ch.pts, cum, mid);
        if (pm.x < -tw || pm.y < -tw || pm.x > c.canvas.width + tw || pm.y > c.canvas.height + tw) continue;
        const flip = pm.tx < 0; // keep the text reading left to right
        // where each letter goes
        const glyphs = [];
        let at = 0, minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity, bent = false, a0 = null;
        for (const chr of ch.name) {
          const cw = c.measureText(chr).width + 0.6 * s;
          const d = flip ? s0 + tw - at - cw / 2 : s0 + at + cw / 2;
          const p = G.polyAt(ch.pts, cum, d);
          let ang = Math.atan2(p.ty, p.tx);
          if (flip) ang += Math.PI;
          if (a0 == null) a0 = ang;
          let turn = Math.abs(ang - a0) % (Math.PI * 2);
          if (turn > Math.PI) turn = Math.PI * 2 - turn;
          if (turn > 1.3) bent = true; // a hairpin: unreadable
          glyphs.push({ chr, x: p.x, y: p.y, ang });
          minx = Math.min(minx, p.x);
          miny = Math.min(miny, p.y);
          maxx = Math.max(maxx, p.x);
          maxy = Math.max(maxy, p.y);
          at += cw;
        }
        if (bent) continue;
        const b = [minx - size * 0.7, miny - size * 0.7, maxx + size * 0.7, maxy + size * 0.7];
        if (!free(b)) continue;
        take(b);
        c.textAlign = 'center';
        for (const pass of [0, 1]) {
          for (const gl of glyphs) {
            c.save();
            c.translate(gl.x, gl.y);
            c.rotate(gl.ang);
            if (pass === 0) {
              c.strokeStyle = th.halo;
              c.lineWidth = 3 * s;
              c.strokeText(gl.chr, 0, 0);
            } else {
              c.fillStyle = major ? th.textMajor : th.text;
              c.fillText(gl.chr, 0, 0);
            }
            c.restore();
          }
        }
      }
    }

    // roundabouts, parks and water, then named lots
    const RB = MB.roundabouts;
    if (k >= 0.4) {
      for (const rb of RB ? D.list(RB.RBS) : []) {
        if (rb.name && seen([rb.x, rb.y, rb.x, rb.y])) pointLabel(rb.name, X(rb.x), Y(rb.y), 'italic 500 ' + 11 * s + 'px ' + FONT, th.text, 'centre');
      }
    }
    for (const [path, color] of [['greenery', th.textPark], ['water', th.textWater]]) {
      for (const g of D.list(path)) {
        if (!g.name || !g.polygon || g.polygon.length < 3) continue;
        const b = G.bbox(g.polygon);
        if (!seen(b) || (b[2] - b[0]) * k < 60 * s) continue;
        const ct = P.centroid(g.polygon);
        pointLabel(g.name, X(ct[0]), Y(ct[1]), 'italic 500 ' + 12 * s + 'px ' + FONT, color, 'centre');
      }
    }
    if (k >= 0.55) {
      for (const l of D.list('lots')) {
        if (!l.name || !l.polygon || l.polygon.length < 3) continue;
        const ct = P.centroid(l.polygon);
        if (!seen([ct[0], ct[1], ct[0], ct[1]])) continue;
        const px = X(ct[0]), py = Y(ct[1]), r = 3 * s;
        if (!free([px - r, py - r, px + r, py + r])) continue;
        c.beginPath();
        c.arc(px, py, r, 0, Math.PI * 2);
        c.fillStyle = th.textPoi;
        c.fill();
        take([px - r, py - r, px + r, py + r]);
        pointLabel(l.name, px, py, '500 ' + 11 * s + 'px ' + FONT, th.textPoi, 'side', r + 3 * s);
      }
    }
  }

  // Scale bar and north arrow, drawn at (x, y) = top-left corner in pixels of c.
  function furniture(c, k, W, th, s, x, y) {
    const target = 110 * s, metres = target / k;
    const pow = Math.pow(10, Math.floor(Math.log10(metres)));
    const nice = [1, 2, 5, 10].map((m) => m * pow).filter((m) => m <= metres).pop() || pow;
    const w = nice * k, label = nice >= 1000 ? nice / 1000 + ' km' : nice + ' m';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.font = '600 ' + 11 * s + 'px ' + FONT;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    const tw = c.measureText(label).width;
    c.fillStyle = th.uiBg;
    c.beginPath();
    c.roundRect(x, y, w + tw + 26 * s, 24 * s, 6 * s);
    c.fill();
    c.strokeStyle = th.ui;
    c.lineWidth = 1.5 * s;
    c.beginPath();
    c.moveTo(x + 9 * s, y + 8 * s);
    c.lineTo(x + 9 * s, y + 15 * s);
    c.lineTo(x + 9 * s + w, y + 15 * s);
    c.lineTo(x + 9 * s + w, y + 8 * s);
    c.stroke();
    c.fillStyle = th.ui;
    c.fillText(label, x + 16 * s + w, y + 12.5 * s);
    // north arrow, top right
    const nx = W - 30 * s, ny = y + 22 * s, r = 16 * s;
    c.beginPath();
    c.arc(nx, ny, r, 0, Math.PI * 2);
    c.fillStyle = th.uiBg;
    c.fill();
    c.beginPath();
    c.moveTo(nx, ny - r * 0.72);
    c.lineTo(nx + r * 0.36, ny + r * 0.42);
    c.lineTo(nx, ny + r * 0.18);
    c.lineTo(nx - r * 0.36, ny + r * 0.42);
    c.closePath();
    c.fillStyle = '#d9483b';
    c.fill();
    c.fillStyle = th.ui;
    c.font = '700 ' + 8.5 * s + 'px ' + FONT;
    c.textAlign = 'center';
    c.fillText('N', nx, ny + r * 0.68);
  }

  // ---- on screen: a cached picture, reused while panning ---------------------------------------------

  let cache = null, version = 0, seenK = 0, zoomT = 0, timer = 0;
  D.on('change', () => version++);
  D.on('load', () => {
    version++;
    MV.picked = null;
  });
  MV.stats = { paints: 0, ms: 0 };
  MV.draw = function (ctx, dpr) {
    const th = MV.THEMES[MV.theme], k = V.cam.zoom * dpr, b = V.bounds(), now = performance.now();
    const W = Math.round(V.w * dpr), H = Math.round(V.h * dpr);
    if (k !== seenK) {
      seenK = k;
      zoomT = now;
    }
    const covers = cache && cache.box[0] <= b[0] && cache.box[1] <= b[1] && cache.box[2] >= b[2] && cache.box[3] >= b[3];
    const fresh = cache && cache.version === version && cache.theme === MV.theme && cache.k === k && covers;
    // while the wheel is still turning, stretch the old picture and repaint once it settles
    const settling = cache && cache.k !== k && now - zoomT < 110;
    if (settling) {
      clearTimeout(timer);
      timer = setTimeout(V.request, 130);
    } else if (!fresh) {
      const mx = (b[2] - b[0]) * 0.25, my = (b[3] - b[1]) * 0.25;
      const box = [b[0] - mx, b[1] - my, b[2] + mx, b[3] + my];
      const cw = Math.round((box[2] - box[0]) * k), chh = Math.round((box[3] - box[1]) * k);
      if (!cache || !cache.canvas) cache = { canvas: document.createElement('canvas') };
      if (cache.canvas.width !== cw || cache.canvas.height !== chh) {
        cache.canvas.width = cw;
        cache.canvas.height = chh;
      }
      const t0 = performance.now();
      paint(cache.canvas.getContext('2d'), box, k, cw, chh, th, dpr);
      MV.stats.paints++;
      MV.stats.ms = Math.round(performance.now() - t0);
      Object.assign(cache, { box, k, version, theme: MV.theme });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = th.land;
    ctx.fillRect(0, 0, W, H);
    const f = k / cache.k;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cache.canvas, (cache.box[0] - b[0]) * k, (b[3] - cache.box[3]) * k, cache.canvas.width * f, cache.canvas.height * f);
    furniture(ctx, k, W, th, dpr, 16 * dpr, 16 * dpr);
    // the place that was clicked
    if (MV.picked && MV.picked.x != null) {
      const px = (MV.picked.x - b[0]) * k, py = (b[3] - MV.picked.y) * k;
      ctx.beginPath();
      ctx.arc(px, py, 7 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#d9483b';
      ctx.fill();
      ctx.lineWidth = 2.5 * dpr;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
  };

  // ---- saving a picture --------------------------------------------------------------------------------

  // Everything on the map, with a margin; or the map's stated size; or what the window shows.
  MV.extent = function () {
    let box = null;
    const grow = (x, y) => (box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y]);
    for (const n of D.list(R.NODES)) grow(n.x, n.y);
    if (MB.rail) for (const n of D.list(MB.rail.NODES)) grow(n.x, n.y);
    for (const path of ['greenery', 'water', 'lots']) for (const g of D.list(path)) for (const p of g.polygon || []) grow(p[0], p[1]);
    for (const p of D.list('pois')) grow(p.x, p.y);
    for (const f of D.list('footpaths')) for (const p of f.points || []) grow(p[0], p[1]);
    if (!box) {
      const sz = D.world.meta.sizeMeters;
      return sz ? [-sz / 2, -sz / 2, sz / 2, sz / 2] : V.bounds();
    }
    const m = Math.max(30, Math.max(box[2] - box[0], box[3] - box[1]) * 0.05);
    return [box[0] - m, box[1] - m, box[2] + m, box[3] + m];
  };
  // which: 'view' (what the window shows) or 'all' (the whole map). longSide: pixels.
  MV.render = function (which, longSide, theme) {
    const box = which === 'all' ? MV.extent() : V.bounds();
    const bw = box[2] - box[0], bh = box[3] - box[1];
    longSide = U.clamp(Math.round(longSide || 4096), 256, 8192);
    const k = longSide / Math.max(bw, bh);
    const W = Math.max(1, Math.round(bw * k)), H = Math.max(1, Math.round(bh * k));
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d'), th = MV.THEMES[theme] || MV.THEMES[MV.theme];
    // text is sized for the picture, not for the window it was taken from
    const s = U.clamp(longSide / 1600, 1, 3);
    paint(c, box, k, W, H, th, s);
    furniture(c, k, W, th, s, 16 * s, 16 * s);
    const name = D.world.meta.name;
    if (name) {
      c.font = '600 ' + 12 * s + 'px ' + FONT;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      const tw = c.measureText(name).width;
      c.fillStyle = th.uiBg;
      c.beginPath();
      c.roundRect(16 * s, H - 40 * s, tw + 18 * s, 24 * s, 6 * s);
      c.fill();
      c.fillStyle = th.ui;
      c.fillText(name, 25 * s, H - 27.5 * s);
    }
    return { canvas, box, k, W, H };
  };
  MV.save = function (which, longSide, theme) {
    const r = MV.render(which, longSide, theme);
    const safe = (D.world.meta.name || 'map').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'map';
    return new Promise((resolve) => {
      r.canvas.toBlob((blob) => {
        if (!blob) {
          MB.ui.toast('That picture is too big for this browser. Try a smaller size.', 'warn');
          return resolve(null);
        }
        const a = h('a', { href: URL.createObjectURL(blob), download: safe + (which === 'all' ? ' map' : ' map view') + '.png' });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        MB.ui.toast('Saved a ' + r.W + ' × ' + r.H + ' picture to your downloads.');
        resolve({ W: r.W, H: r.H, bytes: blob.size });
      }, 'image/png');
    });
  };

  // ---- looking around ------------------------------------------------------------------------------------

  // What is at this spot, in a map reader's words.
  MV.identify = function (x, y) {
    const z = V.cam.zoom, out = { x, y, lines: [] };
    for (const p of D.list('pois')) {
      if (Math.hypot(p.x - x, p.y - y) < 9 / z) return Object.assign(out, { x: p.x, y: p.y, title: p.name || 'Unnamed place', lines: [MB.pois.type(p.type).name] });
    }
    const Rail = MB.rail;
    for (const st of Rail ? D.list(Rail.STATIONS) : []) {
      const p = Rail.stationPos(st);
      if (p && Math.hypot(p.x - x, p.y - y) < 9 / z) return Object.assign(out, { x: p.x, y: p.y, title: st.name || 'Unnamed station', lines: ['Rail station'] });
    }
    const RB = MB.roundabouts;
    for (const rb of RB ? D.list(RB.RBS) : []) {
      const sh = RB.shape(rb);
      if (Math.hypot(rb.x - x, rb.y - y) <= sh.outer) return Object.assign(out, { x: rb.x, y: rb.y, title: rb.name || 'Roundabout', lines: [sh.size.name + ' roundabout · ' + sh.size.d + ' m across', RB.arms(rb).length + ' roads meet here'] });
    }
    const hit = R.hitSegment(x, y, 4 / z, true);
    if (hit) {
      const t = R.type(hit.seg), d = R.dims(hit.seg, t);
      const whole = MB.names ? MB.names.street(hit.seg) : [hit.seg];
      return Object.assign(out, { x: hit.x, y: hit.y, title: hit.seg.name || 'Unnamed road', lines: [t.name + ' · ' + d.lanes + (d.lanes > 1 ? ' lanes' : ' lane') + (t.oneWay ? ', one-way' : ''), R.speedLimit(hit.seg) + ' mph', 'About ' + U.fmtLen(whole.reduce((a, sg) => a + R.geo(sg).len, 0)) + ' long'] });
    }
    for (const l of D.list('lots')) {
      if (!l.polygon || !G.pointInPoly(l.polygon, x, y)) continue;
      const zone = D.get('zones', l.zone), b = MB.buildings && MB.buildings.onLot(l.id);
      const lines = [];
      if (zone) lines.push(MB.zones.use(zone.use).name + ' · ' + zone.density + ' density');
      if (b) lines.push((D.get('styleLibrary.buildingTypes', b.buildingType) || {}).name || 'Building');
      const seg = l.frontageSegment && R.seg(l.frontageSegment);
      if (seg && seg.name) lines.push('On ' + seg.name);
      return Object.assign(out, { title: l.name || 'Unnamed lot', lines });
    }
    for (const [path, word] of [['water', 'Water'], ['greenery', null]]) {
      for (const g of D.list(path)) {
        if (!g.polygon || !P.inShape({ polygon: g.polygon, holes: g.holes || [] }, x, y)) continue;
        const kind = word || g.kind.charAt(0).toUpperCase() + g.kind.slice(1);
        return Object.assign(out, { title: g.name || kind, lines: g.name ? [kind] : [] });
      }
    }
    return null;
  };

  const look = {
    id: 'maplook', name: 'Map view', cursor: 'grab',
    hint: 'Map view · drag to move around · wheel zooms · click a place to see what it is · pick any tool (or 2D) to go back to editing',
    down: null,
    onDown(ev) {
      this.down = { sx: ev.sx, sy: ev.sy, moved: false };
    },
    onMove(ev) {
      const d = this.down;
      if (!d) return;
      const dx = ev.sx - d.sx, dy = ev.sy - d.sy;
      if (!d.moved && Math.hypot(dx, dy) < 4) return;
      d.moved = true;
      V.cam.x -= dx / V.cam.zoom;
      V.cam.y += dy / V.cam.zoom;
      d.sx = ev.sx;
      d.sy = ev.sy;
      V.request();
    },
    onUp(ev) {
      const d = this.down;
      this.down = null;
      if (d && d.moved) return;
      MV.picked = MV.identify(ev.x, ev.y);
      MB.ui.refreshInspector();
      V.request();
    },
    deactivate() {
      this.down = null;
    },
    inspector() {
      const ui = MB.ui, p = MV.picked;
      const size = () => +document.getElementById('mv-size').value;
      return [
        ui.title('Map view'),
        ui.note('A street-map picture of this world. Nothing can be changed here: pick a tool or press 2D to go back to editing.'),
        ui.field('Look', ui.select(MV.theme, Object.keys(MV.THEMES).map((id) => [id, MV.THEMES[id].name]), (v) => MV.setTheme(v))),
        p ? h('div', { class: 'mv-card', id: 'mv-card' }, h('b', null, p.title), ...p.lines.map((l) => h('div', null, l))) : ui.note('Click a road, a place or a lot to see what it is.'),
        ui.title('Save as a picture'),
        ui.field('Size', h('select', { id: 'mv-size' }, [[2048, 'Small · 2,048 px'], [4096, 'Medium · 4,096 px'], [8192, 'Large · 8,192 px']].map(([v, l]) => h('option', { value: v, selected: v === 4096 }, l)))),
        ui.actions([
          h('button', { class: 'btn', id: 'mv-save-view', title: 'A PNG of what this window is showing', onclick: () => MV.save('view', size()) }, 'This view'),
          h('button', { class: 'btn', id: 'mv-save-all', title: 'A PNG of the whole map', onclick: () => MV.save('all', size()) }, 'Whole map'),
        ]),
        ui.note('Only streets and places you have named carry a label. Fences, play pieces and street furniture are left off. The same picture can be saved from Export.'),
      ];
    },
  };
  T.byId.maplook = look; // not in the toolbar: it is the Map view itself

  // ---- switching ---------------------------------------------------------------------------------------------

  let button = null, prevTool = 'select';
  function refreshButtons() {
    if (button) button.classList.toggle('on', MV.on);
    const modes = document.getElementById('v3-modes');
    if (modes) for (const b of modes.children) if (b !== button) b.classList.toggle('on', !MV.on && MB.view3d && b.dataset.mode === MB.view3d.mode);
  }
  MV.setTheme = function (id) {
    if (!MV.THEMES[id]) return;
    MV.theme = id;
    try {
      localStorage.setItem('mb.maptheme', id);
    } catch (e) {}
    V.request();
    MB.ui.refreshInspector();
  };
  MV.set = async function (on) {
    on = !!on;
    if (on === MV.on) return;
    if (on) {
      if (MB.view3d && MB.view3d.mode !== 'off') await MB.view3d.setMode('off');
      prevTool = T.current && T.current !== look ? T.current.id : 'select';
      MV.on = true;
      MV.picked = null;
      document.getElementById('app').classList.add('mapview');
      T.set('maplook');
    } else {
      MV.on = false;
      document.getElementById('app').classList.remove('mapview');
      if (T.current === look) T.set(prevTool);
    }
    refreshButtons();
    MB.ui.refreshInspector();
    V.request();
  };
  // picking any tool leaves the Map view
  MB.bus.on('tool', () => {
    if (MV.on && T.current !== look) MV.set(false);
  });
  // so does pressing 2D, Split or 3D
  document.addEventListener('click', (e) => {
    if (MV.on && e.target.closest && e.target.closest('#v3-modes') && !e.target.closest('#mapview-btn')) MV.set(false);
  }, true);
  window.addEventListener('keydown', (e) => {
    if (MV.on && e.key === 'Tab') MV.set(false);
  }, true);
  // The button sits with 2D / Split / 3D as a fourth choice.
  MB.ui.topbarExtras.push(() => {
    button = h('button', { class: 'btn' + (MV.on ? ' on' : ''), id: 'mapview-btn', title: 'Map view: a clean street map of this world, like a map app (look only)', onclick: (e) => { e.stopPropagation(); MV.set(!MV.on); } }, 'Map');
    setTimeout(() => {
      const modes = document.getElementById('v3-modes');
      if (modes && button.parentNode !== modes) modes.append(button);
    }, 0);
    return button;
  });
})();
