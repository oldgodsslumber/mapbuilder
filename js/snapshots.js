// Snapshots: frame part of the map, render it to a flat image, mark the image up (building tints,
// shapes, arrows, text) and export a PNG. The image and its markup are saved in the map file so a
// snapshot can be reopened, edited, recaptured and exported again. Markup sits on the image, in
// image pixels; it never touches the map, and snapshots are left out of engine exports.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, T = MB.tools, ui = MB.ui;
  const h = U.h;
  const SNAPS = 'snapshots';
  const Sn = (MB.snapshots = {});
  const MAX_SIDE = 8192;
  const DEFAULT_HIDDEN = ['grid', 'reference', 'zones', 'lots', 'biomes'];

  // ---- capture -------------------------------------------------------------------------------

  // Output size in pixels for a snapshot's frame and settings.
  Sn.size = function (s) {
    if (s.mode === '3d') return { w: s.widthPx, h: Math.round(s.widthPx / (s.aspect || 16 / 9)), clamped: false, pxPerMeter: 0 };
    const fw = s.frame[2] - s.frame[0], fh = s.frame[3] - s.frame[1];
    let w = s.vtt && s.vtt.enabled ? (fw / s.vtt.squareMeters) * s.vtt.pxPerSquare : s.widthPx;
    let hgt = (w * fh) / fw;
    const k = Math.min(1, MAX_SIDE / Math.max(w, hgt));
    return { w: Math.max(16, Math.round(w * k)), h: Math.max(16, Math.round(hgt * k)), clamped: k < 1, pxPerMeter: (w * k) / fw };
  };

  // Render the frame: returns {image, mask, maskIds} as canvases; the mask paints each building
  // footprint in a colour that encodes its index, so a click on the image finds the building.
  Sn.render = function (s) {
    if (s.mode === '3d') return MB.view3d.capture(Sn.size(s).w, s.camera, s.aspect); // a promise
    const size = Sn.size(s), f = s.frame;
    const cam = { x: (f[0] + f[2]) / 2, y: (f[1] + f[3]) / 2, zoom: size.pxPerMeter };
    const hidden = new Set(s.hiddenLayers || []);
    const image = document.createElement('canvas');
    V.exporting = true;
    try {
      V.renderTo(image, cam, size.w, size.h, 1, (l) => !hidden.has(l.id));
    } finally {
      V.exporting = false;
    }
    const mask = document.createElement('canvas');
    mask.width = size.w;
    mask.height = size.h;
    const maskIds = [];
    if (!hidden.has('buildings')) {
      const mc = mask.getContext('2d');
      const px = (p) => [(p[0] - f[0]) * size.pxPerMeter, (f[3] - p[1]) * size.pxPerMeter];
      for (const b of MB.buildings.visible(f)) {
        maskIds.push(b.id);
        const n = maskIds.length;
        mc.fillStyle = `rgb(${n & 255},${(n >> 8) & 255},${(n >> 16) & 255})`;
        mc.beginPath();
        b.resolved.footprint.forEach((p, i) => {
          const [x, y] = px(p);
          if (i) mc.lineTo(x, y);
          else mc.moveTo(x, y);
        });
        mc.closePath();
        mc.fill();
      }
    }
    return { image, mask, maskIds, size };
  };

  // The picture and its building mask go to the media store (media.js); the snapshot keeps their references.
  const pictures = async (r) => ({ imagePng: await MB.media.putCanvas(r.image), buildingMaskPng: await MB.media.putCanvas(r.mask) });
  Sn.create = async function (frame) {
    const fw = frame[2] - frame[0];
    const s = {
      id: D.uid('sn', SNAPS), name: 'Snapshot ' + (D.list(SNAPS).length + 1), mode: '2d', frame: frame.map(U.r2), camera: null,
      widthPx: U.clamp(Math.round((fw * 8) / 100) * 100, 1500, 3000),
      vtt: { enabled: false, pxPerSquare: 100, squareMeters: 1.5, grid: true },
      hiddenLayers: DEFAULT_HIDDEN.slice(), imagePng: null, buildingMaskPng: null, maskIds: [], markup: [],
    };
    const r = Sn.render(s);
    Object.assign(s, await pictures(r), { maskIds: r.maskIds, widthPx: r.size.w, heightPx: r.size.h });
    D.transact('Take snapshot', () => D.add(SNAPS, s));
    return D.get(SNAPS, s.id);
  };

  // Refresh the image from the map as it is now. Markup stays put (scaled if the size changed).
  Sn.recapture = async function (s, patch) {
    const next = Object.assign({}, s, patch || {});
    const r = await Sn.render(next);
    const k = r.size.w / (s.widthPx || r.size.w);
    const scaled = k === 1 ? s.markup : s.markup.map((m) => scaleItem(m, k));
    const pics = await pictures(r);
    D.transact('Recapture snapshot', () => D.update(SNAPS, s.id, Object.assign({}, patch || {}, pics, {
      maskIds: r.maskIds, widthPx: r.size.w, heightPx: r.size.h,
      markup: scaled.filter((m) => m.kind !== 'tint' || r.maskIds.includes(m.building)),
    })));
    return r;
  };
  // A picture from the 3D camera as it is now. Same editor, same markup; no grid options.
  Sn.create3d = async function () {
    const r = await MB.view3d.capture(2400);
    const pics = await pictures(r);
    const s = {
      id: D.uid('sn', SNAPS), name: 'Snapshot ' + (D.list(SNAPS).length + 1), mode: '3d', frame: null, camera: r.camera, aspect: U.r2(r.aspect),
      widthPx: r.size.w, heightPx: r.size.h, vtt: { enabled: false, pxPerSquare: 100, squareMeters: 1.5, grid: false }, hiddenLayers: [],
      ...pics, maskIds: r.maskIds, markup: [],
    };
    D.transact('Take snapshot', () => D.add(SNAPS, s));
    await Sn.open(s.id);
    return D.get(SNAPS, s.id);
  };
  const PX_KEYS = ['xPx', 'yPx', 'wPx', 'hPx', 'rPx', 'x2Px', 'y2Px', 'sizePx', 'widthPx'];
  function scaleItem(m, k) {
    const out = Object.assign({}, m);
    for (const key of PX_KEYS) if (typeof out[key] === 'number') out[key] = U.r2(out[key] * k);
    if (out.pts) out.pts = out.pts.map((p) => [U.r2(p[0] * k), U.r2(p[1] * k)]);
    return out;
  }

  // ---- decoded images (per snapshot, kept while the PNG strings are unchanged) ---------------

  const decoded = new Map(); // id -> {src, maskSrc, img, maskData, tints: Map}
  D.on('load', () => decoded.clear()); // another map: none of these pictures are its own
  D.on('op', (op) => {
    if (op.path === SNAPS && op.t === 'rem' && op.obj) decoded.delete(op.obj.id); // undo decodes it again
  });
  async function loadImg(src) {
    const url = await MB.media.url(src); // a media reference, or an older data: URL
    if (!url) throw new Error('This snapshot\'s picture is not in this file or browser.');
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = url;
    });
  }
  async function decode(s) {
    let d = decoded.get(s.id);
    if (d && d.src === s.imagePng && d.maskSrc === s.buildingMaskPng) return d;
    const [img, maskImg] = await Promise.all([loadImg(s.imagePng), loadImg(s.buildingMaskPng)]);
    const c = document.createElement('canvas');
    c.width = maskImg.width;
    c.height = maskImg.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(maskImg, 0, 0);
    d = { src: s.imagePng, maskSrc: s.buildingMaskPng, img, maskData: cx.getImageData(0, 0, c.width, c.height), tints: new Map() };
    decoded.set(s.id, d);
    return d;
  }
  // Index (1-based) of the building under an image pixel, or 0.
  function maskAt(d, x, y) {
    const m = d.maskData;
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= m.width || y >= m.height) return 0;
    const i = (y * m.width + x) * 4;
    return m.data[i + 3] > 200 ? m.data[i] | (m.data[i + 1] << 8) | (m.data[i + 2] << 16) : 0;
  }
  // A canvas holding one building's exact outline filled with a colour (cropped to its box).
  function tintLayer(d, index, color) {
    const key = index + color;
    let t = d.tints.get(key);
    if (t) return t;
    const m = d.maskData, data = m.data, W = m.width, H = m.height;
    const r = index & 255, g = (index >> 8) & 255, b = (index >> 16) & 255;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < H; y++) {
      for (let x = 0; x < W; x++, i += 4) {
        if (data[i + 3] > 127 && data[i] === r && data[i + 1] === g && data[i + 2] === b) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return null;
    const c = document.createElement('canvas');
    c.width = x1 - x0 + 1;
    c.height = y1 - y0 + 1;
    const cx = c.getContext('2d');
    const out = cx.createImageData(c.width, c.height);
    const cr = parseInt(color.slice(1, 3), 16), cg = parseInt(color.slice(3, 5), 16), cb = parseInt(color.slice(5, 7), 16);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * W + x) * 4;
        if (data[i + 3] > 127 && data[i] === r && data[i + 1] === g && data[i + 2] === b) {
          const o = ((y - y0) * c.width + (x - x0)) * 4;
          out.data[o] = cr;
          out.data[o + 1] = cg;
          out.data[o + 2] = cb;
          out.data[o + 3] = 255;
        }
      }
    }
    cx.putImageData(out, 0, 0);
    t = { canvas: c, x: x0, y: y0 };
    d.tints.set(key, t);
    return t;
  }

  // ---- drawing markup (shared by the editor and the exported PNG) ----------------------------

  const FONT = '600 {s}px system-ui, "Segoe UI", sans-serif';
  const font = (px) => FONT.replace('{s}', px);
  function textBox(ctx, m) {
    ctx.font = font(m.sizePx);
    const lines = String(m.text || '').split('\n');
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width), m.sizePx);
    return { lines, w, h: lines.length * m.sizePx * 1.25 };
  }
  function drawItem(ctx, s, d, m) {
    ctx.save();
    ctx.globalAlpha = m.opacity == null ? 1 : m.opacity;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = m.widthPx || 6;
    ctx.strokeStyle = m.stroke || '#e4572e';
    const paint = () => {
      if (m.fill) {
        ctx.fillStyle = m.fill;
        ctx.save();
        ctx.globalAlpha *= 0.35;
        ctx.fill();
        ctx.restore();
      }
      if (m.stroke) ctx.stroke();
    };
    if (m.kind === 'tint') {
      const idx = s.maskIds.indexOf(m.building) + 1;
      const t = idx && tintLayer(d, idx, m.color);
      if (t) ctx.drawImage(t.canvas, t.x, t.y);
    } else if (m.kind === 'rect') {
      ctx.beginPath();
      ctx.rect(m.xPx, m.yPx, m.wPx, m.hPx);
      paint();
    } else if (m.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(m.xPx, m.yPx, m.rPx, 0, Math.PI * 2);
      paint();
    } else if (m.kind === 'line') {
      ctx.beginPath();
      m.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    } else if (m.kind === 'arrow') {
      const a = Math.atan2(m.y2Px - m.yPx, m.x2Px - m.xPx), head = Math.max(18, ctx.lineWidth * 4);
      ctx.beginPath();
      ctx.moveTo(m.xPx, m.yPx);
      ctx.lineTo(m.x2Px - Math.cos(a) * head * 0.6, m.y2Px - Math.sin(a) * head * 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(m.x2Px, m.y2Px);
      ctx.lineTo(m.x2Px - Math.cos(a - 0.45) * head, m.y2Px - Math.sin(a - 0.45) * head);
      ctx.lineTo(m.x2Px - Math.cos(a + 0.45) * head, m.y2Px - Math.sin(a + 0.45) * head);
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fill();
    } else if (m.kind === 'pin') {
      const r = (m.sizePx || 40) * 0.5;
      ctx.beginPath();
      ctx.moveTo(m.xPx, m.yPx);
      ctx.bezierCurveTo(m.xPx - r * 1.6, m.yPx - r * 1.6, m.xPx - r, m.yPx - r * 3.2, m.xPx, m.yPx - r * 3.2);
      ctx.bezierCurveTo(m.xPx + r, m.yPx - r * 3.2, m.xPx + r * 1.6, m.yPx - r * 1.6, m.xPx, m.yPx);
      ctx.fillStyle = m.stroke || '#e4572e';
      ctx.fill();
      ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(m.xPx, m.yPx - r * 2.2, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
    } else if (m.kind === 'text' || m.kind === 'callout') {
      const tb = textBox(ctx, m), pad = m.sizePx * 0.4;
      if (m.kind === 'callout') {
        // pointer from the box to the spot it talks about
        const bx = m.xPx - pad, by = m.yPx - pad, bw = tb.w + pad * 2, bh = tb.h + pad * 2;
        ctx.beginPath();
        ctx.moveTo(m.x2Px, m.y2Px);
        ctx.lineTo(bx + bw / 2, by + bh / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(m.x2Px, m.y2Px, ctx.lineWidth * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, pad * 0.6);
        ctx.fillStyle = m.fill || '#14171c';
        ctx.fill();
        ctx.stroke();
      }
      ctx.font = font(m.sizePx);
      ctx.textBaseline = 'top';
      ctx.lineWidth = Math.max(3, m.sizePx * 0.16);
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.fillStyle = m.kind === 'callout' ? '#ffffff' : m.stroke || '#ffffff';
      tb.lines.forEach((line, i) => {
        const y = m.yPx + i * m.sizePx * 1.25;
        if (m.kind === 'text') ctx.strokeText(line, m.xPx, y);
        ctx.fillText(line, m.xPx, y);
      });
    }
    ctx.restore();
  }
  function drawGridOverlay(ctx, s) {
    const step = s.vtt.pxPerSquare, w = s.widthPx, hgt = s.heightPx;
    ctx.save();
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, hgt);
    }
    for (let y = step; y < hgt; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = Math.max(1, step / 50);
    ctx.stroke();
    ctx.restore();
  }
  // Paint the whole snapshot in image pixels. opts.markup false leaves a clean map (player copy).
  function drawAll(ctx, s, d, opts) {
    ctx.drawImage(d.img, 0, 0);
    if (s.vtt && s.vtt.enabled && s.vtt.grid) drawGridOverlay(ctx, s);
    if (opts && opts.markup === false) return;
    for (const m of s.markup) if (m.kind === 'tint') drawItem(ctx, s, d, m);
    for (const m of s.markup) if (m.kind !== 'tint') drawItem(ctx, s, d, m);
  }

  Sn.toCanvas = async function (s, opts) {
    const d = await decode(s);
    const c = document.createElement('canvas');
    c.width = d.img.width;
    c.height = d.img.height;
    drawAll(c.getContext('2d'), s, d, opts);
    return c;
  };
  Sn.exportPng = async function (s, opts) {
    const c = await Sn.toCanvas(s, opts);
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const name = (s.name || 'snapshot').replace(/[\\/:*?"<>|]+/g, ' ').trim() + (opts && opts.markup === false ? ' (clean)' : '') + '.png';
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return { name, width: c.width, height: c.height, bytes: blob.size };
  };

  // ---- hit testing and moving markup ---------------------------------------------------------

  function bounds(ctx, m) {
    if (m.kind === 'rect') return [Math.min(m.xPx, m.xPx + m.wPx), Math.min(m.yPx, m.yPx + m.hPx), Math.max(m.xPx, m.xPx + m.wPx), Math.max(m.yPx, m.yPx + m.hPx)];
    if (m.kind === 'circle') return [m.xPx - m.rPx, m.yPx - m.rPx, m.xPx + m.rPx, m.yPx + m.rPx];
    if (m.kind === 'line') return G.bbox(m.pts);
    if (m.kind === 'arrow') return [Math.min(m.xPx, m.x2Px), Math.min(m.yPx, m.y2Px), Math.max(m.xPx, m.x2Px), Math.max(m.yPx, m.y2Px)];
    if (m.kind === 'pin') {
      const r = (m.sizePx || 40) * 0.5;
      return [m.xPx - r, m.yPx - r * 3.2, m.xPx + r, m.yPx];
    }
    if (m.kind === 'text' || m.kind === 'callout') {
      const tb = textBox(ctx, m), pad = m.kind === 'callout' ? m.sizePx * 0.4 : 0;
      return [m.xPx - pad, m.yPx - pad, m.xPx + tb.w + pad, m.yPx + tb.h + pad];
    }
    return null;
  }
  function hits(ctx, m, x, y, tol) {
    if (m.kind === 'tint') return false;
    if (m.kind === 'line') return G.nearestOnPoly(m.pts, x, y).d <= tol + (m.widthPx || 6) / 2;
    if (m.kind === 'arrow') return G.nearestOnPoly([[m.xPx, m.yPx], [m.x2Px, m.y2Px]], x, y).d <= tol + (m.widthPx || 6);
    if (m.kind === 'circle' && !m.fill) return Math.abs(Math.hypot(x - m.xPx, y - m.yPx) - m.rPx) <= tol + (m.widthPx || 6) / 2;
    const b = bounds(ctx, m);
    if (!b) return false;
    const inside = x >= b[0] - tol && x <= b[2] + tol && y >= b[1] - tol && y <= b[3] + tol;
    if (m.kind === 'rect' && !m.fill) return inside && !(x > b[0] + tol * 2 && x < b[2] - tol * 2 && y > b[1] + tol * 2 && y < b[3] - tol * 2);
    return inside;
  }
  function moved(m, dx, dy) {
    const out = Object.assign({}, m, { xPx: U.r2(m.xPx + dx), yPx: U.r2(m.yPx + dy) });
    if (m.kind === 'arrow') Object.assign(out, { x2Px: U.r2(m.x2Px + dx), y2Px: U.r2(m.y2Px + dy) });
    if (m.kind === 'line') {
      delete out.xPx;
      delete out.yPx;
      out.pts = m.pts.map((p) => [U.r2(p[0] + dx), U.r2(p[1] + dy)]);
    }
    return out; // a callout's pointer target stays where it is
  }

  // ---- the editor ----------------------------------------------------------------------------

  const TOOLS = [
    ['select', 'Select', 'Click to select, drag to move, Delete to remove'],
    ['tint', 'Highlight', 'Click a building to tint it; click again to clear'],
    ['rect', 'Box', 'Drag out a rectangle or frame'],
    ['circle', 'Circle', 'Drag from the centre'],
    ['arrow', 'Arrow', 'Drag from tail to tip'],
    ['line', 'Draw', 'Freehand line'],
    ['pin', 'Pin', 'Click to drop a pin'],
    ['text', 'Text', 'Click to place a label'],
    ['callout', 'Callout', 'Drag from the spot to where the note should sit'],
  ];
  const style = { stroke: '#e4572e', fill: null, opacity: 1, widthPx: 0, sizePx: 0 }; // 0 = sized to the image
  let ed = null; // the open editor

  Sn.open = async function (id) {
    if (ed) ed.close();
    let s = D.get(SNAPS, id);
    if (!s) return;
    const canvas = h('canvas', { class: 'snap-canvas' });
    const side = h('div', { class: 'snap-side' }), bar = h('div', { class: 'snap-tools' });
    const stage = h('div', { class: 'snap-stage' }, canvas);
    const root = h('div', { class: 'snap-editor' }, h('div', { class: 'snap-left' }, bar, stage), side);
    document.getElementById('modal-root').append(root);
    const ctx = canvas.getContext('2d');
    const st = { tool: 'select', sel: -1, view: { k: 1, x: 0, y: 0 }, drag: null, draft: null, d: null, busy: false };
    const base = () => Math.max(3, Math.round(s.widthPx / 400)); // default stroke width for this image
    const textSize = () => Math.max(14, Math.round(s.widthPx / 55));
    const cur = () => (s = D.get(SNAPS, id));
    const setMarkup = (markup, label) => D.transact(label || 'Edit markup', () => D.update(SNAPS, id, { markup }));

    function fit() {
      const r = stage.getBoundingClientRect();
      const k = Math.min((r.width - 24) / s.widthPx, (r.height - 24) / s.heightPx);
      st.view = { k, x: (r.width - s.widthPx * k) / 2, y: (r.height - s.heightPx * k) / 2 };
    }
    function paint() {
      if (!st.d) return;
      const r = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
        canvas.width = Math.round(r.width * dpr);
        canvas.height = Math.round(r.height * dpr);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0d0f12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const v = st.view;
      ctx.setTransform(v.k * dpr, 0, 0, v.k * dpr, v.x * dpr, v.y * dpr);
      ctx.imageSmoothingQuality = 'high';
      const shown = st.draft ? Object.assign({}, s, { markup: st.draft }) : s;
      drawAll(ctx, shown, st.d);
      if (st.pending) drawItem(ctx, s, st.d, st.pending);
      const m = shown.markup[st.sel];
      const b = m && bounds(ctx, m);
      if (b) {
        ctx.setLineDash([8 / v.k, 6 / v.k]);
        ctx.lineWidth = 1.5 / v.k;
        ctx.strokeStyle = '#4cc2ff';
        ctx.strokeRect(b[0] - 6 / v.k, b[1] - 6 / v.k, b[2] - b[0] + 12 / v.k, b[3] - b[1] + 12 / v.k);
        ctx.setLineDash([]);
      }
    }
    const toImg = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left - st.view.x) / st.view.k, (e.clientY - r.top - st.view.y) / st.view.k];
    };
    const newItem = (kind, extra) => Object.assign({ kind, stroke: style.stroke, fill: style.fill, opacity: style.opacity, widthPx: style.widthPx || base() }, extra);

    function down(e) {
      if (e.button === 1 || e.button === 2) {
        st.drag = { pan: true, sx: e.clientX, sy: e.clientY, vx: st.view.x, vy: st.view.y };
        return;
      }
      const [x, y] = toImg(e), tol = 6 / st.view.k;
      const tool = st.tool;
      if (tool === 'select') {
        st.sel = -1;
        for (let i = s.markup.length - 1; i >= 0; i--) {
          if (hits(ctx, s.markup[i], x, y, tol)) {
            st.sel = i;
            break;
          }
        }
        if (st.sel >= 0) st.drag = { move: true, x, y, from: s.markup[st.sel] };
        buildSide();
      } else if (tool === 'tint') {
        const idx = maskAt(st.d, x, y);
        if (!idx) return ui.toast('Click a building in the picture.');
        const b = s.maskIds[idx - 1];
        const has = s.markup.findIndex((m) => m.kind === 'tint' && m.building === b);
        if (has >= 0 && s.markup[has].color === style.stroke) setMarkup(s.markup.filter((m, i) => i !== has), 'Clear highlight');
        else setMarkup([...s.markup.filter((m, i) => i !== has), { kind: 'tint', building: b, color: style.stroke, opacity: 0.6 }], 'Highlight building');
      } else if (tool === 'pin') {
        setMarkup([...s.markup, newItem('pin', { xPx: U.r2(x), yPx: U.r2(y), sizePx: style.sizePx || textSize() * 1.4, fill: null })], 'Add pin');
      } else if (tool === 'text') {
        setMarkup([...s.markup, newItem('text', { xPx: U.r2(x), yPx: U.r2(y), text: 'Label', sizePx: style.sizePx || textSize(), stroke: '#ffffff', fill: null })], 'Add text');
        selectLast();
      } else {
        st.drag = { make: tool, x, y };
        st.pending = null;
      }
      paint();
    }
    function selectLast() {
      cur();
      st.sel = s.markup.length - 1;
      st.tool = 'select';
      buildBar();
      buildSide(true);
    }
    function move(e) {
      const g = st.drag;
      if (!g) return;
      if (g.pan) {
        st.view.x = g.vx + e.clientX - g.sx;
        st.view.y = g.vy + e.clientY - g.sy;
        return paint();
      }
      const [x, y] = toImg(e);
      if (g.move) {
        if (!g.did && Math.hypot(x - g.x, y - g.y) * st.view.k < 3) return;
        g.did = true;
        st.draft = s.markup.map((m, i) => (i === st.sel ? moved(g.from, x - g.x, y - g.y) : m));
      } else if (g.make) {
        const k = g.make, r2 = U.r2;
        if (k === 'rect') st.pending = newItem('rect', { xPx: r2(Math.min(g.x, x)), yPx: r2(Math.min(g.y, y)), wPx: r2(Math.abs(x - g.x)), hPx: r2(Math.abs(y - g.y)) });
        else if (k === 'circle') st.pending = newItem('circle', { xPx: r2(g.x), yPx: r2(g.y), rPx: r2(Math.hypot(x - g.x, y - g.y)) });
        else if (k === 'arrow') st.pending = newItem('arrow', { xPx: r2(g.x), yPx: r2(g.y), x2Px: r2(x), y2Px: r2(y), fill: null });
        else if (k === 'callout') st.pending = newItem('callout', { x2Px: r2(g.x), y2Px: r2(g.y), xPx: r2(x), yPx: r2(y), text: 'Note', sizePx: style.sizePx || textSize(), fill: '#14171c', widthPx: Math.max(2, base() * 0.6) });
        else if (k === 'line') {
          g.pts = g.pts || [[r2(g.x), r2(g.y)]];
          const last = g.pts[g.pts.length - 1];
          if (Math.hypot(x - last[0], y - last[1]) * st.view.k > 3) g.pts.push([r2(x), r2(y)]);
          st.pending = newItem('line', { pts: g.pts, fill: null });
        }
      }
      paint();
    }
    function up() {
      const g = st.drag;
      st.drag = null;
      if (!g || g.pan) return;
      if (g.move && st.draft) {
        const next = st.draft;
        st.draft = null;
        setMarkup(next, 'Move markup');
      } else if (g.make && st.pending) {
        const m = st.pending;
        st.pending = null;
        const tiny = (m.kind === 'rect' && (m.wPx < 4 || m.hPx < 4)) || (m.kind === 'circle' && m.rPx < 4) || (m.kind === 'line' && m.pts.length < 2) || ((m.kind === 'arrow' || m.kind === 'callout') && Math.hypot(m.x2Px - m.xPx, m.y2Px - m.yPx) < 6);
        if (!tiny) {
          setMarkup([...s.markup, m], 'Add ' + m.kind);
          if (m.kind === 'callout') selectLast();
        }
      }
      paint();
    }
    function wheel(e) {
      e.preventDefault();
      const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const k = U.clamp(st.view.k * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 0.02, 16);
      st.view.x = mx - ((mx - st.view.x) / st.view.k) * k;
      st.view.y = my - ((my - st.view.y) / st.view.k) * k;
      st.view.k = k;
      paint();
    }
    function onKey(e) {
      e.stopPropagation();
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
      const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
      if (e.key === 'Escape') {
        if (typing) return e.target.blur();
        if (st.sel >= 0 || st.tool !== 'select') {
          st.sel = -1;
          st.tool = 'select';
          buildBar();
          buildSide();
          return paint();
        }
        return api.close();
      }
      if (typing) return;
      if (mod && key === 'z') {
        e.preventDefault();
        // only step back through this snapshot's own edits
        if (D.canUndo() && (e.shiftKey || /markup|highlight|^Add (pin|text|rect|circle|arrow|line|callout)$|Recapture|snapshot|Edit text/i.test(D.undoLabel() || ''))) {
          if (e.shiftKey) D.redo();
          else D.undo();
        }
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        return D.redo();
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel >= 0) {
        e.preventDefault();
        const i = st.sel;
        st.sel = -1;
        setMarkup(s.markup.filter((m, j) => j !== i), 'Delete markup');
      }
    }

    // -- side panel and tool strip
    function buildBar() {
      const color = h('input', { type: 'color', value: style.stroke, title: 'Colour for new markup and highlights' });
      color.addEventListener('input', () => (style.stroke = color.value));
      bar.replaceChildren(
        ...TOOLS.map(([tid, name, tip]) => h('button', { class: 'chip' + (st.tool === tid ? ' on' : ''), title: tip, dataset: { snaptool: tid }, onclick: () => ((st.tool = tid), (st.sel = -1), buildBar(), buildSide(), paint()) }, name)),
        h('span', { class: 'tsep' }),
        h('label', { class: 'group' }, 'Colour', color),
        ui.chip('Filled', !!style.fill, 'Fill new boxes and circles', () => ((style.fill = style.fill ? null : style.stroke), buildBar())),
        h('span', { class: 'grow' }),
        h('button', { class: 'btn small', onclick: () => (fit(), paint()) }, 'Fit'),
        h('span', { class: 'dim' }, (TOOLS.find((t) => t[0] === st.tool) || [])[2] + ' · wheel zooms · right-drag pans'));
    }
    function itemPanel(focusText) {
      const m = s.markup[st.sel];
      if (!m) return [];
      const set = (patch, label) => setMarkup(s.markup.map((x, i) => (i === st.sel ? Object.assign({}, x, patch) : x)), label || 'Edit markup');
      const out = [ui.title({ rect: 'Box', circle: 'Circle', arrow: 'Arrow', line: 'Line', pin: 'Pin', text: 'Text', callout: 'Callout' }[m.kind] || m.kind)];
      if (m.kind === 'text' || m.kind === 'callout') {
        const ta = h('textarea', { rows: 3, class: 'snap-text', spellcheck: false });
        ta.value = m.text;
        ta.addEventListener('change', () => set({ text: ta.value }, 'Edit text'));
        out.push(ta);
        if (focusText) setTimeout(() => (ta.focus(), ta.select()), 0);
        out.push(ui.field('Text size', ui.num(Math.round(m.sizePx), { min: 8, max: 600, step: 2 }, (v) => v && set({ sizePx: U.clamp(v, 8, 600) }))));
      }
      if (m.kind === 'pin') out.push(ui.field('Size', ui.num(Math.round(m.sizePx), { min: 10, max: 600, step: 2 }, (v) => v && set({ sizePx: U.clamp(v, 10, 600) }))));
      const col = h('input', { type: 'color', value: m.stroke || '#ffffff' });
      col.addEventListener('change', () => set({ stroke: col.value, fill: m.fill && m.kind !== 'callout' ? col.value : m.fill }));
      out.push(ui.field('Colour', col));
      if (m.kind === 'rect' || m.kind === 'circle') out.push(h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!m.fill, onchange: (e) => set({ fill: e.target.checked ? m.stroke : null }) }), 'Filled'));
      if (m.kind !== 'text' && m.kind !== 'pin') out.push(ui.field('Line width', ui.num(Math.round(m.widthPx), { min: 1, max: 200, step: 1 }, (v) => v && set({ widthPx: U.clamp(v, 1, 200) }))));
      const op = h('input', { type: 'range', min: 0.1, max: 1, step: 0.05, value: m.opacity == null ? 1 : m.opacity });
      op.addEventListener('change', () => set({ opacity: +op.value }));
      out.push(ui.field('Opacity', op));
      out.push(ui.actions([h('button', { class: 'btn danger', onclick: () => { const i = st.sel; st.sel = -1; setMarkup(s.markup.filter((x, j) => j !== i), 'Delete markup'); } }, 'Delete')]));
      return out;
    }
    function buildSide(focusText) {
      const size = Sn.size(s);
      const is3d = s.mode === '3d';
      const fw = is3d ? 0 : s.frame[2] - s.frame[0], fh = is3d ? 0 : s.frame[3] - s.frame[1];
      const tints = s.markup.filter((m) => m.kind === 'tint').length;
      const recapture = async (patch) => {
        if (st.busy) return;
        st.busy = true;
        try {
          await Sn.recapture(cur(), patch);
          await reload(true);
        } finally {
          st.busy = false;
        }
      };
      const vtt = s.vtt;
      const layerRow = (l) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !(s.hiddenLayers || []).includes(l.id), onchange: (e) => recapture({ hiddenLayers: e.target.checked ? s.hiddenLayers.filter((x) => x !== l.id) : [...s.hiddenLayers, l.id] }) }), l.name);
      side.replaceChildren(...[
        h('div', { class: 'snap-head' }, ui.text(s.name, (v) => v && D.transact('Rename snapshot', () => D.update(SNAPS, id, { name: v })), { class: 'lib-name', spellcheck: false }), h('button', { class: 'btn', onclick: () => api.close() }, 'Close')),
        ...itemPanel(focusText),
        ui.title('Picture'),
        is3d ? ui.readout('View', '3D camera') : ui.readout('Area', `${U.fmtLen(fw)} × ${U.fmtLen(fh)}`),
        ui.readout('Image', `${s.widthPx} × ${s.heightPx} px`),
        vtt.enabled ? null : ui.field('Width', ui.select(String(s.widthPx), [...new Set([1500, 2000, 3000, 4000, 6000, s.widthPx])].sort((a, b) => a - b).map((w) => [String(w), w + ' px']), (v) => recapture({ widthPx: +v }))),
        ...(is3d ? [ui.note('Recapture redraws the picture from the same camera position.')] : [ui.title('Battle map (VTT)'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: vtt.enabled, onchange: (e) => recapture({ vtt: Object.assign({}, vtt, { enabled: e.target.checked }) }) }), 'Size the image to a grid'),
        vtt.enabled ? ui.field('Pixels per square', ui.num(vtt.pxPerSquare, { min: 20, max: 400, step: 5 }, (v) => v && recapture({ vtt: Object.assign({}, vtt, { pxPerSquare: U.clamp(Math.round(v), 20, 400) }) }))) : null,
        vtt.enabled ? ui.field('Square size (m)', ui.num(vtt.squareMeters, { min: 0.5, max: 100, step: 0.5 }, (v) => v && recapture({ vtt: Object.assign({}, vtt, { squareMeters: U.clamp(v, 0.5, 100) }) }))) : null,
        vtt.enabled ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: vtt.grid, onchange: (e) => D.transact('Snapshot grid', () => D.update(SNAPS, id, { vtt: Object.assign({}, vtt, { grid: e.target.checked }) })) }), 'Draw the grid on the image') : null,
        vtt.enabled ? ui.note(`${Math.round(s.widthPx / vtt.pxPerSquare)} × ${Math.round(s.heightPx / vtt.pxPerSquare)} squares. 1.5 m is the usual 5 ft square.` + (size.clamped ? ' The area is too large for this scale, so the image was capped at ' + MAX_SIDE + ' px and the grid will not line up: capture a smaller area or use a larger square.' : '')) : ui.note('Top-down, no perspective. Turn this on to export at an exact pixels-per-square for Foundry, Roll20 or Owlbear Rodeo.'),
        ui.title('Layers in the picture'),
        h('div', { class: 'checks wrap' }, V.layers.filter((l) => l.draw).slice().reverse().map(layerRow))]),
        ui.title('Export'),
        ui.actions([
          h('button', { class: 'btn primary', id: 'snap-export', onclick: () => Sn.exportPng(cur()).then((r) => ui.toast('Saved ' + r.name)) }, 'Export PNG'),
          h('button', { class: 'btn', title: 'The map without highlights, shapes or text: a player copy', onclick: () => Sn.exportPng(cur(), { markup: false }).then((r) => ui.toast('Saved ' + r.name)) }, 'Export clean')]),
        ui.actions([
          h('button', { class: 'btn', id: 'snap-recapture', title: 'Redraw the picture from the map as it is now; markup stays in place', onclick: () => recapture().then(() => ui.toast('Picture refreshed from the map')) }, 'Recapture'),
          h('button', { class: 'btn danger', onclick: async () => { if (await ui.confirm('Delete snapshot', `Delete "${s.name}" and its markup?`, [{ label: 'Cancel', value: null }, { label: 'Delete', value: 1, class: 'danger' }])) { D.transact('Delete snapshot', () => D.remove(SNAPS, id)); api.close(); } } }, 'Delete')]),
        ui.note(`${s.markup.length - tints} shapes and labels, ${tints} highlighted buildings. Saved with the map; left out of engine exports.`),
      ].filter(Boolean));
    }

    async function reload(refit) {
      cur();
      if (!s) return api.close();
      st.d = await decode(s);
      if (st.sel >= s.markup.length) st.sel = -1;
      if (refit) fit();
      buildSide();
      paint();
    }
    const onChange = () => ed === api && reload(false);
    const api = {
      id, state: st,
      close() {
        if (ed !== api) return;
        ed = null;
        root.remove();
        window.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', onResize);
        D.off('change', onChange); // the very function added below, so it really comes off
        MB.bus.emit('inspector-live');
      },
      toImage: (x, y) => [st.view.x + x * st.view.k, st.view.y + y * st.view.k],
    };
    const onResize = () => (fit(), paint());
    ed = api;
    Sn.editor = api;
    canvas.addEventListener('pointerdown', (e) => (canvas.setPointerCapture(e.pointerId), down(e)));
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    D.on('change', onChange);
    buildBar();
    await reload(true);
    return api;
  };
  Sn.close = () => ed && ed.close();

  // ---- capture tool --------------------------------------------------------------------------

  T.register({
    id: 'snapshot', name: 'Snapshot', short: 'Snapshot', key: 'c', cursor: 'crosshair', group: 'present',
    icon: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.5"/>',
    hint: 'Drag a rectangle over the area to capture · then mark up the picture and export a PNG',
    start: null, cur: null,
    onDown(ev) {
      this.start = [ev.x, ev.y];
      this.cur = [ev.x, ev.y];
    },
    onMove(ev) {
      this.cur = [ev.x, ev.y];
    },
    onUp() {
      const a = this.start, b = this.cur;
      this.start = null;
      if (!a || !b) return;
      const frame = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      if ((frame[2] - frame[0]) * V.cam.zoom < 20 || (frame[3] - frame[1]) * V.cam.zoom < 20) return;
      Sn.create(frame).then((s) => Sn.open(s.id));
    },
    onCancel() {
      this.start = null;
    },
    deactivate() {
      this.start = null;
    },
    draw(ctx) {
      const frames = D.list(SNAPS);
      ctx.font = '12px system-ui, sans-serif';
      for (const s of frames) {
        if (!s.frame) continue;
        const [x0, y0] = V.w2s(s.frame[0], s.frame[3]), [x1, y1] = V.w2s(s.frame[2], s.frame[1]);
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillText(s.name, x0 + 6, y0 + 16);
      }
      if (!this.start) return;
      const [ax, ay] = V.w2s(this.start[0], this.start[1]), [bx, by] = V.w2s(this.cur[0], this.cur[1]);
      ctx.fillStyle = 'rgba(76,194,255,0.12)';
      ctx.fillRect(ax, ay, bx - ax, by - ay);
      ctx.strokeStyle = V.COLORS.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(ax, ay, bx - ax, by - ay);
      V.label(ctx, `${U.fmtLen(Math.abs(this.cur[0] - this.start[0]))} × ${U.fmtLen(Math.abs(this.cur[1] - this.start[1]))}`, (ax + bx) / 2, Math.min(ay, by) - 14);
    },
    inspector() {
      const list = D.list(SNAPS);
      return [
        ui.title('Snapshots'),
        list.length ? null : ui.note('Drag a rectangle on the map to take a picture of that area. Then highlight buildings, add shapes and text, and export a PNG for a meeting or as a battle map.'),
        ...list.map((s) => h('div', { class: 'layer' },
          h('button', { class: 'link grow', onclick: () => Sn.open(s.id) }, s.name),
          h('span', { class: 'dim' }, `${s.widthPx}×${s.heightPx}`),
          s.frame ? h('button', { class: 'mini', title: 'Show on the map', onclick: () => { V.cam.x = (s.frame[0] + s.frame[2]) / 2; V.cam.y = (s.frame[1] + s.frame[3]) / 2; V.request(); } }, '⌖') : h('span', { class: 'dim' }, '3D'))),
        list.length ? ui.note('Click a name to reopen it. Each picture is stored inside the map file, so many large snapshots make the file bigger.') : null,
      ];
    },
  });
})();
