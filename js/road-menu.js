/* The Road button's menu: a small picture of every road found in the region the map is in (seen end on, with the road from
 * above under it), and under those what goes along its sides: sidewalks, parking and trees, each drawn on the chosen road.
 *
 *   MB.roads.picture(type, side, o)   the road as SVG; side { walk, park, trees } as a road keeps them, o { w, h }
 *   MB.roads.here(type, pack)         is it a road of that region
 */
(function () {
  const MB = window.MB, D = MB.doc, T = MB.tools, V = MB.view, R = MB.roads, U = MB.util, h = U.h, B = MB.buildings;
  const JP = /^(tky|rj|oki)-/;
  // where a road type belongs; one not named here is found everywhere
  const WHERE = {
    'jp-roji': JP, 'jp-lane': JP, 'jp-street': JP, 'jp-shotengai': JP, 'jp-arterial': JP, 'jp-snowshed': /^rj-/, 'sand-lane': /^oki-/,
    'neutral-ground': /^(nola-|southern-gulf)/, levee: /^(nola-|southern-gulf|rural-farmland)/, 'residential-street': /^(?!tky|rj|oki)/, avenue: /^(?!tky|rj|oki)/,
  };
  const packHere = () => B.biomeAt(V.cam.x, V.cam.y);
  R.here = (t, pack) => !WHERE[t.id] || WHERE[t.id].test(pack);
  const short = (n) => n.replace(/ \([^)]*\)$/, '');

  // ---- the picture ------------------------------------------------------------------------------
  R.picture = function (t, side, o) {
    const W = (o && o.w) || 148, H = (o && o.h) || 84, d = R.dims(side || null, t), k = Math.min((W - 14) / d.total, W / 17), n = (v) => U.r2(v), GY = Math.round(H * 0.6), PY = GY + 5, mid = W / 2;
    const X = (m) => mid + m * k, q = (x, y, w, hh, c, r) => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(hh)}" fill="${c}"${r ? ` rx="${n(r)}"` : ''}/>`, l = (x1, y1, x2, y2, c, w, dash) => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    const road = t.surface === 'dirt' ? '#8f7350' : t.surface === 'coral-sand' ? '#d9cdae' : t.surface === 'concrete' ? '#a09f99' : '#50545c', line = t.surface === 'dirt' || t.surface === 'coral-sand' ? 'none' : '#e9ebee', rw = d.roadway / 2;
    const lift = t.levee ? Math.min(16, H * 0.18) : 0, gy = GY - lift; // (a levee's crest stands over the fields)
    let s = q(0, 0, W, H, '#39424c') + q(0, GY, W, H - GY, '#4f6b45');
    if (lift) s += `<path d="M${n(X(-rw) - lift * 2.4)} ${GY}L${n(X(-rw))} ${gy}H${n(X(rw))}L${n(X(rw) + lift * 2.4)} ${GY}z" fill="#5c7d4f"/>`;
    const tree = (x, big) => { const r = big * k, y = gy - r * 2.3; s += q(x - Math.max(0.6, 0.14 * k), y, Math.max(1.2, 0.28 * k), gy - y, '#7a5d42') + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#5f9a55"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.25)}" r="${n(r * 0.6)}" fill="#76b069"/>`; };
    // a car seen from its end, or from the side (nose in at the kerb)
    const car = (x, c, long) => { const w = (long ? 4.4 : 1.8) * k, hh = 1.45 * k, wh = 0.34 * k; s += q(x - w * (long ? 0.3 : 0.38), gy - hh, w * (long ? 0.55 : 0.76), hh * 0.6, '#aebdca', 0.25 * k) + q(x - w / 2, gy - hh * 0.62, w, hh * 0.5, c, 0.2 * k) + (long ? [-0.3, 0.3] : [-0.36, 0.36]).map((f) => `<circle cx="${n(x + w * f)}" cy="${n(gy - wh)}" r="${n(wh)}" fill="#17191c"/>`).join(''); };
    const person = (x, c) => { s += q(x - 0.22 * k, gy - 1.45 * k, 0.44 * k, 1.45 * k, c, 0.18 * k) + `<circle cx="${n(x)}" cy="${n(gy - 1.62 * k)}" r="${n(0.17 * k)}" fill="#e6c7a5"/>`; };
    // the sides: grass strip, sidewalk
    for (const g of [-1, 1]) {
      const a = rw, b = rw + d.verge, c = b + d.sidewalk, L = (u, v) => [Math.min(X(g * u), X(g * v)), Math.abs(v - u) * k];
      if (d.verge) { const [x, w] = L(a, b); s += q(x, gy - 1.5, w, 3, '#6fa05e') + q(x, PY, w, H - PY, '#6fa05e'); }
      if (d.sidewalk) { const [x, w] = L(b, c); s += q(x, gy - 1.5, w, 5, '#c3c1ba') + q(x, PY, w, H - PY, '#c3c1ba') + l(X(g * b), PY, X(g * b), H, '#93918b', 1); }
    }
    s += q(X(-rw), gy, 2 * rw * k, 4, road) + q(X(-rw), PY, 2 * rw * k, H - PY, road);
    if (!lift) s += q(0, GY + 4, W, 1, '#2b3138');
    // the travel lanes from left to right, a planted middle between the two ways
    const keep = R.keep(), med = t.median || 0, tw = d.travel, x0 = -tw / 2 - d.shift, lw = t.laneWidth, half = t.oneWay ? 0 : d.lanes / 2, lanes = [];
    for (let i = 0; i < d.lanes; i++) lanes.push(x0 + lw * (i + 0.5) + (med && i >= half ? med : 0));
    if (med) { const m0 = X(x0 + half * lw); s += q(m0, gy - 2, med * k, 4, t.divided ? '#7f8a6c' : '#6fa05e') + q(m0, PY, med * k, H - PY, t.divided ? '#7f8a6c' : '#6fa05e'); if (t.divided) s += q(m0 + (med * k) / 2 - 1.5, gy - 0.85 * k, 3, 0.85 * k, '#c9c6bd'); }
    if (d.lanes > 1) for (let i = 1; i < d.lanes; i++) { const x = X(x0 + i * lw + (med && i > half ? med : 0)); if (i === half) { if (med) continue; const c = t.centerColor === 'white' ? line : '#e8c24a'; if (t.centerLine === 'double') s += l(x - 1.2, PY, x - 1.2, H, c, 1) + l(x + 1.2, PY, x + 1.2, H, c, 1); else if (t.centerLine !== 'none') s += l(x, PY, x, H, c, 1.3, t.centerLine === 'dashed' ? '5 4' : ''); } else s += l(x, PY, x, H, line, 1.1, '5 5'); }
    if (t.shoulder && line !== 'none') for (const g of [-1, 1]) s += l(X(g * (rw - t.shoulder)), PY, X(g * (rw - t.shoulder)), H, line, 1);
    // which way each lane goes: traffic keeping right runs away from you on the right
    if (!t.noCars) lanes.forEach((m, i) => { const up = t.oneWay || d.lanes === 1 ? true : i >= half === keep > 0, x = X(m), ay = PY + (H - PY) / 2, a = Math.min(7, lw * k * 0.3), f = (g) => `M${n(x)} ${n(ay + g * a)}V${n(ay - g * a)}M${n(x - a * 0.5)} ${n(ay - g * a * 0.35)}L${n(x)} ${n(ay - g * a)}L${n(x + a * 0.5)} ${n(ay - g * a * 0.35)}`; s += `<path d="${f(up ? 1 : -1)}${d.lanes === 1 && !t.oneWay ? `M${n(x - a * 0.5)} ${n(ay + a * 0.35)}L${n(x)} ${n(ay + a)}L${n(x + a * 0.5)} ${n(ay + a * 0.35)}` : ''}" fill="none" stroke="${line === 'none' ? '#6b5538' : '#fff'}" stroke-width="1.4" opacity="0.8"/>`; });
    // cars at the kerb, and their spaces
    if (d.parkSides) for (const g of d.parkSides === 2 ? [-1, 1] : [keep]) { const c = rw - (t.shoulder || 0) - d.parkW / 2, e = X(g * (rw - d.parkW)), out = X(g * rw), step = d.parkStyle === 'parallel' ? 16 : 7; car(X(g * c), g < 0 ? '#b4503f' : '#4a78a8', d.parkStyle !== 'parallel'); s += l(e, PY, e, H, line, 0.9, d.parkStyle === 'parallel' ? '' : '1 2'); const lean = d.parkStyle === 'angled' ? d.parkW * k * 0.8 : 0; for (let y = PY + 5; y < H + lean; y += step) { const f = lean && y - lean < PY ? (y - PY) / lean : 1, g2 = y > H ? (y - H) / lean : 0; s += l(e + (out - e) * g2, y - lean * g2, e + (out - e) * f, y - lean * f, line, 0.9); } }
    if (!t.noCars && d.lanes > 1 && !d.parkSides) car(X(lanes[lanes.length - 1]), '#c9a043');
    if (t.noCars) { person(X(-0.25 * rw), '#a8574a'); if (rw > 2) person(X(0.35 * rw), '#4f6f94'); }
    if (d.sidewalk) { person(X(-(rw + d.verge + d.sidewalk * 0.6)), '#a8574a'); person(X(rw + d.verge + d.sidewalk * 0.65), '#4f6f94'); }
    if (d.treeSpacing) for (const g of [-1, 1]) tree(X(g * (rw + (d.verge ? d.verge / 2 : d.sidewalk ? 0.5 : 1.6))), 1.5);
    if (med && (d.treeSpacing || t.medianTrees)) tree(X(x0 + half * lw + med / 2), Math.min(2.6, 0.9 + med / 6));
    if (t.arcade) s += `<path d="M${n(X(-rw))} ${gy}V${n(gy - 5 * k)}Q${mid} ${n(gy - 7.4 * k)} ${n(X(rw))} ${n(gy - 5 * k)}V${gy}" fill="rgba(190,215,235,0.22)" stroke="#c7ccd1" stroke-width="2"/>`;
    if (t.snowShed) s += q(X(-rw) - 3, gy - 5 * k, 2 * rw * k + 6, 3.5, '#a9adb2') + q(X(-rw) - 3, gy - 5 * k, 3, 5 * k, '#a9adb2') + q(X(rw), gy - 5 * k, 3, 5 * k, '#a9adb2');
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${s}</svg>`;
  };

  // ---- the menu ---------------------------------------------------------------------------------
  const cur = () => T.roadType(), now = () => ({ walk: T.opts.roadWalk || null, park: T.opts.roadPark || null, trees: T.opts.roadTrees === 'on' ? true : T.opts.roadTrees === 'off' ? false : null });
  const all = () => D.list(R.TYPES).filter((t) => !t.ring), wide = (t) => (t.divided ? 100 : t.ramp ? 99 : 0) + R.dims(null, t).total;
  T.roadTypesHere = () => { const p = packHere(), c = cur(); return all().filter((t) => T.opts.roadAll || R.here(t, p) || t === c).sort((a, b) => wide(a) - wide(b)); };
  const say = (t) => { const d = R.dims(null, t); return `${t.noCars ? 'on foot' : t.lanes + (t.lanes > 1 ? ' lanes' : ' lane')}${t.oneWay ? ', one-way' : ''} · ${Math.round(d.total)} m wide`; };
  const SIDES = [
    ['roadWalk', 'Sidewalks', [['', 'Usual'], ['wide', 'Wide'], ['verge', 'Grass strip'], ['none', 'None']], (v) => ({ walk: v || null })],
    ['roadPark', 'Parking', [['', 'Usual'], ['parallel', 'Parallel'], ['angled', 'Slanted'], ['perp', 'Nose in'], ['none', 'None']], (v) => ({ park: v || null })],
    ['roadTrees', 'Trees', [['', 'Usual'], ['on', 'Trees'], ['off', 'None']], (v) => ({ trees: v === 'on' ? true : v === 'off' ? false : null })],
  ];
  const set = (key, v) => { T.opts[key] = v; T.saveOpts(); menu.refill(); };
  const menu = MB.pickMenu('road-menu', () => {
    const t = cur(), side = now(), list = T.roadTypesHere(), hidden = all().length - list.length;
    return [
      h('div', { class: 'road-grid' }, list.map((q) => h('button', { class: 'build-card road-card' + (q === t ? ' on' : ''), dataset: { road: q.id }, title: q.name, onclick: () => set('roadType', q.id) },
        h('span', { html: R.picture(q) }), h('b', null, T.opts.roadAll ? q.name : short(q.name)), h('span', { class: 'dim' }, say(q))))),
      hidden || T.opts.roadAll ? h('button', { class: 'link pick-all', onclick: () => set('roadAll', !T.opts.roadAll) }, T.opts.roadAll ? 'Only roads from this region' : `Show all (${hidden} from other regions)`) : null,
      h('div', { class: 'road-sides' }, SIDES.map(([key, name, opts, as]) => h('div', { class: 'road-side', dataset: { side: key } }, h('div', { class: 'dim' }, name), h('div', { class: 'road-opts' }, opts.map(([v, label]) =>
        h('button', { class: 'road-opt' + ((T.opts[key] || '') === v ? ' on' : ''), dataset: { v }, title: v ? label : 'As this road usually has it', onclick: () => set(key, v) }, h('span', { html: R.picture(t, Object.assign({}, side, as(v)), { w: 66, h: 46 }) }), h('span', null, label))))))),
      h('div', { class: 'civic-tip road-tip' }, 'Then click on the map to start drawing'),
    ];
  });
  R.menu = menu;
  const tool = T.byId.road, off = tool.deactivate;
  tool.deactivate = function () { menu.close(); return off && off.apply(this, arguments); };
  // (the button in the bar holds the road tools together: a press takes the tool up and shows the menu over it)
  tool.onTab = (again) => (again ? menu.toggle() : menu.open());
  tool.typeChip = () => MB.ui.group(MB.ui.chip([h('i', { class: 'road-pic', html: R.picture(cur(), now(), { w: 60, h: 34 }) }), short(cur().name) + ' ▴'], true, 'Choose the road, its sidewalks, parking and trees', () => menu.toggle()));
  menu.button(() => document.getElementById('subbar'));
})();
