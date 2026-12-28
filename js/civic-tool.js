/* The toolbar's Civic button: a police station, a school, a museum and the rest, each on a lot of its own; and its
 * Roadside button (js/roadside-lots.js): rest areas and truck stops, the ramps to and from the highway with them.
 *
 * Pointing at the button (or pressing it) opens a menu of the buildings; pointing at a building shows the lots it comes
 * with, drawn to one scale, and what each has room for (js/civic-lots.js). Picking a lot arms the tool: the lot follows
 * the pointer with its front edge along the nearest street, slid clear of cross streets, rails and what stands on a lot
 * by hand. Lots zoned along the street give way to it. Away from any street, R turns it.
 *
 *   civicTool.spot(x, y, w, d)   { polygon, front, seg, ok, why }: where a w by d lot goes for a pointer at (x, y)
 */
(function () {
  const MB = window.MB;
  // One button of the kind. X: { api: its name in MB, id, name, short, key, icon, tip, hint, lots: what it offers, as js/civic-lots.js,
  // choice(k): what follows for the lot after this one (its look), where(k, hit): null or why it cannot stand on that road,
  // reach, only(k): roads it stands by, also(k, at): what else goes down with it or { why }, build(k, s, lot, at) }
  const make = (X) => {
  const D = MB.doc, T = MB.tools, V = MB.view, R = MB.roads, Z = MB.zones, B = MB.buildings, G = MB.geom, U = MB.util, h = U.h, C = X.lots, LOTS = 'lots';
  const M = (MB[X.api] = {}), REACH = X.reach || 60, OPT = X.id, TURN = X.id + 'Turn', STEP = 2;

  // ---- the choice -------------------------------------------------------------------------------
  const packHere = () => B.biomeAt(V.cam.x, V.cam.y);
  const fits = (k) => { if (X.own) return true; const t = B.type(k.type); return !!t && t.id === k.type && k.sizes.some((s) => !C.designOf(k, s) || D.get('designs', C.designOf(k, s))); };
  // the buildings for where the map is looked at, those this map has
  M.kinds = () => { const p = packHere(), seen = new Set(); return C.LIST.filter((k) => (!k.when || k.when.test(p)) && (!k.not || !k.not.test(p)) && fits(k) && !seen.has(k.id) && seen.add(k.id)); };
  const sizesOf = (k) => k.sizes.filter((s) => !C.designOf(k, s) || D.get('designs', C.designOf(k, s)));
  const chosen = () => {
    const [id, dim] = String(T.opts[OPT] || '').split('/'), k = M.kinds().find((q) => q.id === id); if (!k) return null;
    const s = sizesOf(k).find((q) => q.w + 'x' + q.d === dim); return s ? { k, s } : null;
  };

  // ---- where the lot goes -----------------------------------------------------------------------
  const near = (P, x, y, r) => { for (const p of P) if (Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r) return true; return false; };
  // points every couple of metres along what the lot must stay off, [x, y, reach, what]; a shape's inside too
  function obstacles(x, y, r) {
    const out = [], box = [x - r, y - r, x + r, y + r];
    const walk = (P, closed, half, what) => {
      for (let i = 0; i < P.length - (closed ? 0 : 1); i++) {
        const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
        for (let j = 0; j <= n; j++) { const q = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, half, what]; if (Math.abs(q[0] - x) < r + half && Math.abs(q[1] - y) < r + half) out.push(q); }
      }
    };
    const area = (P, what) => {
      if (!P || P.length < 3) return; const b = G.bbox(P); if (!G.boxOverlap(b, box)) return; walk(P, true, 0, what);
      for (let u = Math.max(b[0], box[0]) + 1.5; u < Math.min(b[2], box[2]); u += 4) for (let v = Math.max(b[1], box[1]) + 1.5; v < Math.min(b[3], box[3]); v += 4) if (G.pointInPoly(P, u, v)) out.push([u, v, 0, what]);
    };
    for (const s of D.list(R.SEGS)) { const g = R.geo(s), half = R.dims(s).total / 2 + 0.2; if (G.boxOverlap([g.bbox[0] - half, g.bbox[1] - half, g.bbox[2] + half, g.bbox[3] + half], box)) walk(g.poly, false, half, 'a road'); }
    for (const fn of Z.blockers) for (const p of fn(box)) area(p.polygon, 'a road or the railway');
    for (const l of D.list(LOTS)) { if (!l.polygon || !near([l.polygon[0]], x, y, r + 200)) continue; const b = B.onLot(l.id); if (!l.zone || (b && b.manual)) area(l.polygon, b ? 'a building you placed' : 'a lot you drew'); }
    return out;
  }
  // the first obstacle in a w by d lot whose front's middle is (x, y), facing f; null: clear
  const hits = (obs, x, y, f, w, d) => {
    for (const o of obs) {
      const dx = o[0] - x, dy = o[1] - y, u = Math.max(0, Math.abs(-dx * f[1] + dy * f[0]) - w / 2), q = -(dx * f[0] + dy * f[1]), v = q < 0 ? -q : Math.max(0, q - d);
      if (o[2] ? u * u + v * v < o[2] * o[2] - 1e-6 : !u && !v && q > 0.4 && q < d - 0.4 && Math.abs(-dx * f[1] + dy * f[0]) < w / 2 - 0.4) return o;
    }
    return null;
  };
  M.spot = function (x, y, w, d, k = null) {
    const hit = R.hitSegment(x, y, REACH, true, k && X.not ? X.not(k) : undefined);
    let f, fx, fy, seg = null, tries = [[0, 0]];
    if (hit) {
      // square to the street where the pointer is, on the pointer's side
      const g = R.geo(hit.seg), n = G.nearestOnPoly(g.poly, x, y), a = g.poly[n.i], b = g.poly[n.i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, half = R.dims(hit.seg).total / 2 + 0.3;
      let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if ((x - n.x) * nx + (y - n.y) * ny < 0) { nx = -nx; ny = -ny; }
      f = [-nx, -ny]; fx = n.x + nx * half; fy = n.y + ny * half; seg = hit.seg.id;
      tries = []; for (const push of [0, 1, 2, 3, 5, 7, 10]) for (let s = 0; s <= w * 0.75; s += STEP) for (const e of s ? [1, -1] : [1]) tries.push([s * e, push]);
      tries.sort((p, q) => Math.abs(p[0]) + p[1] * 4 - Math.abs(q[0]) - q[1] * 4);
    } else { const a = ((T.opts[TURN] || 0) * Math.PI) / 180; f = [Math.sin(a), -Math.cos(a)]; fx = x + (f[0] * d) / 2; fy = y + (f[1] * d) / 2; }
    const obs = obstacles(x, y, Math.hypot(w, d) + w), at = (t) => [fx - f[1] * t[0] - f[0] * t[1], fy + f[0] * t[0] - f[1] * t[1]];
    const why = hits(obs, ...at([0, 0]), f, w, d), place = (t) => { const [cx, cy] = at(t), pt = (u, v) => [U.r2(cx - f[1] * u - f[0] * v), U.r2(cy + f[0] * u - f[1] * v)], polygon = [pt(-w / 2, 0), pt(w / 2, 0), pt(w / 2, d), pt(-w / 2, d)]; return { polygon, front: [polygon[0], polygon[1]], seg }; };
    // (what goes down with it has to have room as well: the nearest few places are tried)
    let first = '', left = 14; if (!why || tries.length > 1) for (const t of why ? tries : [[0, 0], ...(k && X.also ? tries.slice(1) : [])]) {
      if (hits(obs, ...at(t), f, w, d)) continue; const p = place(t), more = k && X.also ? X.also(k, p, hit, obstacles) : {}; if (!more.why) return Object.assign(p, more, { ok: true, why: '' }); first = first || more.why; if (!--left) break;
    }
    return Object.assign(place([0, 0]), { ok: false, why: first || (why ? 'It would cover ' + why[3] : '') });
  };

  // ---- the menu ---------------------------------------------------------------------------------
  const svg = (inner, size) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  let btn = null, menu = null, shown = null, pinned = false, closing = 0, swapping = 0;
  const cancel = () => { clearTimeout(closing); closing = 0; };
  M.close = () => { cancel(); clearTimeout(swapping); pinned = false; if (menu) menu.hidden = true; };
  const leave = () => { cancel(); if (!pinned) closing = setTimeout(M.close, 350); };
  function place() {
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth; menu.style.bottom = Math.round(window.innerHeight - r.top + 8) + 'px';
    menu.style.left = Math.round(U.clamp(r.left + r.width / 2 - w / 2, 12, Math.max(12, window.innerWidth - w - 12))) + 'px';
  }
  function sizeCards(k) {
    // one scale for all of a building's lots, so the bigger lot looks bigger
    const all = sizesOf(k), px = Math.min(154 / Math.max(...all.map((s) => s.w)), 150 / Math.max(...all.map((s) => s.d))), now = chosen();
    return all.map((s) => h('button', { class: 'civic-size' + (now && now.k.id === k.id && now.s === s ? ' on' : ''), dataset: { size: s.w + 'x' + s.d }, onclick: () => M.pick(k, s) },
      h('span', { class: 'lot', style: { width: Math.round(s.w * px) + 'px', height: Math.round(s.d * px) + 'px' } }, h('img', { src: C.picOf(k, s), alt: '' })),
      h('b', null, s.name), h('span', null, C.feet(s)), h('span', { class: 'words' }, C.words(s).map((q) => h('div', null, q)))));
  }
  function fill() {
    const kinds = M.kinds(), k = kinds.find((q) => q.id === shown);
    menu.replaceChildren(
      ...(k ? [h('div', { class: 'civic-sizes' }, sizeCards(k))] : [h('div', { class: 'civic-tip' }, 'Point at a building to see its lot sizes')]),
      h('div', { class: 'civic-kinds' }, kinds.map((q) => h('button', { class: 'civic-kind' + (q.id === shown ? ' on' : ''), dataset: { kind: q.id }, html: svg(q.icon, 24) + `<span>${q.name}</span>`, onclick: () => show(q.id), onpointerenter: (e) => {
        // (the way up to the lots crosses the next building's button: it must be pointed at for a moment)
        clearTimeout(swapping); if (e.pointerType !== 'touch' && q.id !== shown) swapping = setTimeout(() => show(q.id), shown ? 130 : 0);
      }, onpointerleave: () => clearTimeout(swapping) }))));
    place();
  }
  const show = (id) => { clearTimeout(swapping); if (shown === id) return; shown = id; fill(); };
  M.open = function (pin) {
    cancel(); if (!D.world || !btn) return; if (pin) pinned = true;
    if (!menu) { menu = h('div', { id: X.id + '-menu', class: 'civic-menu', hidden: true, onpointerenter: cancel, onpointerleave: leave }); document.getElementById('app').append(menu); }
    if (!menu.hidden) return;
    const now = T.current && T.current.id === X.id && chosen(); shown = now ? now.k.id : null; menu.hidden = false; fill();
  };
  M.pick = function (k, s) { T.opts[OPT] = `${k.id}/${s.w}x${s.d}`; T.saveOpts(); M.close(); if (T.current && T.current.id === X.id) { memo = null; V.request(); } else T.set(X.id); };
  window.addEventListener('pointerdown', (e) => { if (menu && !menu.hidden && !menu.contains(e.target) && !(btn && btn.contains(e.target))) M.close(); }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) { M.close(); e.stopPropagation(); } }, true);
  window.addEventListener('resize', () => { if (menu && !menu.hidden) place(); });

  // ---- the tool ---------------------------------------------------------------------------------
  let memo = null; const pics = new Map();
  D.on('change', () => { memo = null; });
  const spotAt = (c, x, y) => { const key = [x, y, c.k.id, c.s.w, c.s.d, T.opts[TURN] || 0].join(); if (!memo || memo.key !== key) memo = { key, at: M.spot(x, y, c.s.w, c.s.d, c.k) }; return memo.at; };
  const picture = (src) => { let im = pics.get(src); if (!im) { im = new Image(); im.onload = () => V.request(); im.src = src; pics.set(src, im); } return im.complete && im.naturalWidth ? im : null; };
  T.register({
    id: X.id, name: X.name, short: X.short, key: X.key, cursor: 'crosshair', group: 'build',
    icon: X.icon,
    get hint() { return chosen() ? X.hint(chosen().k) : `Pick a building and a lot size from the ${X.short} button`; },
    cur: null,
    onButton(el) { btn = el; el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') M.open(); }); el.addEventListener('pointerleave', leave); },
    press() { if (menu && !menu.hidden && pinned) M.close(); else M.open(true); },
    onMove(ev) { this.cur = [ev.x, ev.y]; },
    onDown(ev) {
      const c = chosen(); if (!c) return M.open(true);
      if (!V.editable('buildings') || !V.editable('lots')) return MB.ui.toast('The Buildings or Lots layer is hidden or locked.');
      const at = spotAt(c, ev.x, ev.y); if (!at.ok) return MB.ui.toast(X.also ? at.why + '.' : `No room for this lot here: ${at.why[0].toLowerCase() + at.why.slice(1)}. Try a smaller lot or another spot.`);
      const lot = { id: D.uid('lot', LOTS), polygon: at.polygon, front: at.front, frontageSegment: at.seg, zone: null };
      D.transact('Place ' + c.k.name.toLowerCase(), () => { D.add(LOTS, lot); if (X.build) X.build(c.k, c.s, lot, at); else B.create(lot, c.k.type, true, C.designOf(c.k, c.s)); });
      this.cur = null; // (the next lot shows when the pointer moves on)
      const b = B.onLot(lot.id); if (b) MB.sel.only(MB.sel.key(B.BUILD, b.id));
    },
    onKey(e) {
      if (e.key === 'r' || e.key === 'R') { T.opts[TURN] = ((T.opts[TURN] || 0) + (e.shiftKey ? -15 : 15) + 360) % 360; T.saveOpts(); return true; }
    },
    deactivate() { this.cur = null; M.close(); },
    subbar() {
      const ui = MB.ui, c = chosen(), out = [ui.group(ui.chip(c ? c.k.name + ' ▴' : 'Choose a building ▴', false, 'Choose the building', () => M.open(true)))];
      if (c) out.push(ui.group(...sizesOf(c.k).map((s) => ui.chip(`${s.name} · ${C.feet(s)}`, s === c.s, C.words(s).join(' · '), () => M.pick(c.k, s)))));
      return out;
    },
    draw(ctx) {
      for (const it of MB.sel.items()) MB.kinds.byPath[it.path].highlight(ctx, it.obj, T.COLOR.sel);
      const c = chosen(); if (!c || !this.cur || !V.mouse.inside) return;
      const at = spotAt(c, ...this.cur), im = picture(C.picOf(c.k, c.s)), q = at.polygon.map((p) => V.w2s(p[0], p[1]));
      V.screenSpace(ctx);
      if (im) { // the overhead picture laid on the lot: its top edge is the back, its bottom the street
        ctx.save(); ctx.globalAlpha *= at.ok ? 0.8 : 0.35; const w = im.naturalWidth, d = im.naturalHeight;
        ctx.transform((q[2][0] - q[3][0]) / w, (q[2][1] - q[3][1]) / w, (q[0][0] - q[3][0]) / d, (q[0][1] - q[3][1]) / d, q[3][0], q[3][1]); ctx.drawImage(im, 0, 0); ctx.restore();
      }
      for (const l of at.lines || []) T.strokePoly(ctx, l, V.COLORS.accent, 0, 2, false);
      T.strokePoly(ctx, at.polygon, at.ok ? '#fff' : V.COLORS.danger, 0, -1.2, true); if (at.ok) T.strokePoly(ctx, at.front, V.COLORS.accent, 0, 1.5, false);
      const m = [(q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2]; V.label(ctx, at.ok ? `${c.k.name} · ${C.feet(c.s)}` : at.why, m[0], m[1] - 14, at.ok ? '#fff' : V.COLORS.danger);
    },
  });
  return M;
  };
  make({
    api: 'civicTool', id: 'civic', name: 'Civic building', short: 'Civic', key: 'r', lots: MB.civicLots, hint: () => 'Click beside a street: the lot lines up with it and zoned lots give way · R turns it where there is no street',
    icon: '<path d="M3 21h18M5 21V12h14v9M8.500 12c0-4 1.500-5.500 3.500-5.500s3.500 1.500 3.500 5.500M12 6.500V2.500h3.500M8.500 15v3M12 15v3M15.500 15v3"/>',
  });
  if (MB.roadsideLots) make(MB.roadsideLots.TOOL);
})();
