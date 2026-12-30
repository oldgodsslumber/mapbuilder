/* The toolbar's Fence button: four kinds (fence, wall, hedge, barrier), and a small picture of each style a kind has. Only the
 * styles found where the map is are shown, by its regional pack, until "Show all" is pressed.
 *
 *   MB.fences.here(t, pack)   does the style t belong in the pack
 *   MB.fences.picture(t)      its picture, as SVG: a length of it seen from the front
 *   MB.fences.label(t)        its name without the region
 */
(function () {
  const MB = window.MB, Fe = MB.fences, T = MB.tools, U = MB.util, h = U.h, B = () => MB.buildings;
  const JP = /^(tky|rj|oki)-/, MAIN = /^(tky|rj)-/, OKI = /^oki-/, US = { test: (p) => !JP.test(p) };
  // where a style belongs; one not named here is found everywhere
  const WHERE = {
    picket: US, privacy: US, 'split-rail': US, ranch: US, 'stone-wall': US, 'hedge-wild': US, 'farm-wire': US, 'buck-and-rail': /^(jh-|rural-farmland)/,
    'base-fence': OKI, 'aluminium-fence': JP, 'aluminium-fence-bronze': JP, 'bamboo-fence': JP,
    'block-wall': /^(la|sd|lv|hnl|oki)-|^desert/, 'oven-wall': /^nola-/, floodwall: /^(nola-|southern-gulf)/,
    'block-wall-low': JP, 'stone-terrace': /^rj-/, 'kuroita-bei': /^rj-/, 'temple-wall': MAIN,
    'hana-block-wall': OKI, 'coral-wall': OKI, hinpun: OKI, 'hedge-ikegaki': MAIN, 'hedge-hibiscus': /^(oki|hnl)-/,
  };
  // a style the pack's own houses put up belongs there too
  const own = (pack, id) => { const b = B().biome(pack); return !!b && b.id === pack && JSON.stringify(b.frontFence || '').includes('"' + id + '"'); };
  Fe.here = (t, pack) => !WHERE[t.id] || WHERE[t.id].test(pack) || own(pack, t.id);
  Fe.label = (t) => t.name.replace(/ \([^)]*(Okinawa|Japan)\)$/, '');
  const packHere = () => B().biomeAt(MB.view.cam.x, MB.view.cam.y);

  // ---- the pictures -----------------------------------------------------------------------------
  // each is 96 by 52, the ground at 46, drawn to the style's own colors and roughly its height
  const PW = 96, PH = 52, GY = 46;
  const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const R = (x, y, w, d, c, r = 0) => `<rect x="${U.r2(x)}" y="${U.r2(y)}" width="${U.r2(w)}" height="${U.r2(d)}" fill="${c}"${r ? ` rx="${r}"` : ''}/>`;
  const P = (d, c, w = 0) => (w ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` : `<path d="${d}" fill="${c}"/>`);
  Fe.picture = function (t) {
    const H = Math.min(38, 8 + t.height * 14), top = GY - H, c = t.color, dk = mix(c, -0.28), lt = mix(c, 0.22); let s = '', seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const each = (step, fn, from = 0) => { for (let x = from, i = 0; x < PW; x += step, i++) fn(x, i); };
    const stones = (rough) => { s += R(0, top + 3, PW, H - 3, dk); for (let y = GY, row = 0; y > top + 2; row++) { const hh = Math.min(7, y - top); let x = -rand() * 8; while (x < PW) { const w = 8 + rand() * 8, up = y - hh <= top + 2 ? rand() * rough : 0; s += R(x + 0.6, y - hh + 0.6 - up, w - 1.2, hh - 1.2 + up, mix(c, rand() * 0.4 - 0.18), 2.2); x += w; } y -= hh; } };
    const courses = (rowH, len, gap) => { s += R(0, top, PW, H, dk); for (let y = GY - rowH, i = 0; y > top - rowH; y -= rowH, i++) for (let x = i % 2 ? -len / 2 : 0; x < PW; x += len) s += R(x + gap / 2, Math.max(top, y) + gap / 2, len - gap, Math.min(rowH, y + rowH - top) - gap, mix(c, rand() * 0.16 - 0.08)); };
    if (t.kind === 'picket') { s += R(0, GY - H * 0.75, PW, 3, dk) + R(0, GY - H * 0.32, PW, 3, dk); each(8, (x) => (s += P(`M${x + 1.5} ${GY}V${top + 4}l2.500-4 2.500 4V${GY}z`, c))); }
    else if (t.kind === 'board') { s += R(0, top, PW, H, dk); each(8, (x, i) => (s += R(x + 0.4, top, 7.2, H, i % 2 ? c : lt))); s += R(0, top - 2, PW, 3, dk); }
    else if (t.kind === 'rail') { for (let i = 0; i < t.rails; i++) s += R(0, top + 4 + (i * (H - 8)) / t.rails, PW, 3.6, i % 2 ? lt : c, 1.5); each(40, (x) => (s += R(x, top, 6, H, dk, 1)), 5); }
    else if (t.kind === 'buck') { for (const k of [0.15, 0.42, 0.7]) s += R(0, top + H * k, PW, 3.2, c, 1.5); each(42, (x) => (s += P(`M${x} ${GY}L${x + 15} ${top}M${x + 15} ${GY}L${x} ${top}`, dk, 3.6)), 12); }
    else if (t.kind === 'mesh') { const y0 = t.outrigger ? top + 9 : top; let d = ''; for (let x = -40; x < PW; x += 6) d += `M${x} ${GY}l${GY - y0} ${y0 - GY}M${x} ${y0}l${GY - y0} ${GY - y0}`; s += P(d, c, 0.8); s += R(0, y0, PW, 1.8, lt); each(40, (x) => { s += R(x, y0, 2.6, GY - y0, lt); if (t.outrigger) s += P(`M${x + 1} ${y0}l7-8`, lt, 2); }, 7); if (t.outrigger) for (const k of [2, 5, 8]) s += P(`M0 ${y0 - k}H${PW}`, c, 0.9) + P(Array.from({ length: 9 }, (_, i) => `M${i * 11 + k} ${y0 - k - 1.4}l2 2.800m0-2.800l-2 2.800`).join(''), c, 0.7); }
    else if (t.kind === 'bars') { const k = '#8d949c'; s += R(0, top + 5, PW, 2, k) + R(0, GY - 6, PW, 2, k); each(7, (x) => (s += R(x + 2.8, top + 3, 1.6, H - 3, k) + P(`M${x + 1.8} ${top + 4}l1.800-4 1.800 4z`, k))); }
    else if (t.kind === 'alu') { s += R(0, top, PW, 4, c) + R(0, GY - 6, PW, 3, c); each(4.5, (x) => (s += R(x, top + 4, 2.6, H - 9, lt))); each(44, (x) => (s += R(x, top, 4.5, H, dk)), 4); }
    else if (t.kind === 'bamboo') { each(4, (x, i) => (s += R(x + 0.2, top, 3.6, H, i % 3 ? c : lt))); for (const k of [0.12, 0.48, 0.84]) s += R(0, top + H * k, PW, 3, mix(c, -0.42), 1.4); }
    else if (t.kind === 'barrier') { s += P(`M0 ${GY}V${GY - 6}L0 ${top}H${PW}V${GY}z`, c) + R(0, GY - 8, PW, 8, dk) + R(0, top, PW, 3, lt); each(32, (x) => (s += R(x, top, 1.2, H, dk)), 31); }
    else if (t.kind === 'hedge') {
      const rough = t.rough || 0; let d = `M0 ${GY}V${top + 3}`; if (rough > 0.3) each(12, () => (d += `q6-${4 + rand() * 10} 12 0`)); else d += `Q0 ${top} 4 ${top}H${PW - 4}Q${PW} ${top} ${PW} ${top + 3}`; s += P(d + `V${GY}z`, c);
      for (let i = 0; i < 90; i++) { const x = rand() * PW, y = top + 3 + rand() * (H - 5); s += `<circle cx="${U.r2(x)}" cy="${U.r2(y)}" r="${U.r2(1 + rand() * 1.4)}" fill="${mix(c, rand() * 0.5 - 0.28)}"/>`; }
      if (t.bloom) for (let i = 0; i < 20; i++) s += `<circle cx="${U.r2(3 + rand() * (PW - 6))}" cy="${U.r2(top + 4 + rand() * (H - 8))}" r="2" fill="${t.bloom}"/>`;
    } else if (t.id === 'oven-wall') { s += R(0, top, PW, H, c); for (const y of [top + 5, top + 21]) each(19, (x) => (s += P(`M${x} ${y + 12}v-7a6 6 0 0 1 12 0v7z`, dk)), 4); }
    else if (t.id === 'kuroita-bei') { s += R(0, top, PW, H, c); each(8, (x) => (s += R(x, top, 0.8, H, '#50545a'))); }
    else if (t.id === 'temple-wall') { s += R(0, top, PW, H, c) + R(0, GY - 6, PW, 6, '#8d8a83'); for (const k of [0.3, 0.42, 0.54]) s += R(0, top + H * k, PW, 1, dk); }
    else if (t.rough) stones(t.rough * 22);
    else if (t.id === 'brick-wall') courses(4.6, 11, 1);
    else if (/^block-wall/.test(t.id)) courses(7.4, 18, 1);
    else if (t.hana) { const hh = H * t.hana; s += R(0, top, PW, H, c); each(11, (x) => (s += `<circle cx="${x + 5.5}" cy="${U.r2(top + hh / 2 + 2)}" r="4" fill="#4a4e54"/>` + P(`M${x + 5.5} ${top + hh / 2 - 2}v8m-4-4h8`, c, 1.6))); }
    else { s += R(0, top, PW, H, c); if (t.id === 'floodwall') each(32, (x) => (s += R(x, top, 1.2, H, dk)), 31); }
    if (t.capRoof) { s += P(`M-4 ${top + 3}L3 ${top - 5}H${PW - 3}L${PW + 4} ${top + 3}z`, mix(t.cap, 0.3)) + R(0, top + 2, PW, 1.6, mix(t.cap, -0.2)); each(6, (x) => (s += P(`M${x + 3} ${top - 5}V${top + 3}`, mix(t.cap, -0.2), 0.9))); }
    else if (t.cap) s += R(0, top - 2, PW, 3.6, t.cap);
    return `<svg viewBox="0 0 ${PW} ${PH}" width="${PW}" height="${PH}"><rect width="${PW}" height="${PH}" fill="#39424c"/><rect y="${GY}" width="${PW}" height="${PH - GY}" fill="#4d5a45"/>${s}</svg>`;
  };

  // ---- the menu ---------------------------------------------------------------------------------
  const KINDS = [['Fences', 'Fence', 'picket'], ['Walls', 'Wall', 'brick-wall'], ['Hedges', 'Hedge', 'hedge-low'], ['Barriers', 'Barrier', 'concrete-barrier']];
  const JPFACE = { Fences: 'bamboo-fence', Walls: 'block-wall-low' }; // (what stands for the kind in Japan)
  const shelf = (t) => t.shelf || t.group; // (the kind it is listed under)
  const byId = (id) => Fe.TYPES.find((t) => t.id === id);
  let shown = null;
  const now = () => Fe.type({ style: T.opts.fenceStyle });
  const stylesOf = (g) => Fe.TYPES.filter((t) => shelf(t) === g && (T.opts.fenceAll || Fe.here(t, packHere())));
  const recent = () => (T.opts.fenceRecent || []).map(byId).filter(Boolean);
  // the last used first, the rest as they are listed
  const ordered = (g) => { const all = stylesOf(g), r = recent().filter((t) => all.includes(t)); return [...r, ...all.filter((t) => !r.includes(t))]; };
  const menu = MB.pickMenu('fence-menu', () => {
    const armed = (T.opts.fenceRecent || []).length > 0, jp = JP.test(packHere());
    const styles = shown ? ordered(shown) : [], hidden = shown ? Fe.TYPES.filter((t) => shelf(t) === shown).length - styles.length : 0;
    return [
      shown ? h('div', { class: 'pick-styles' }, styles.map((t) => h('button', { class: 'pick-style' + (armed && now() === t ? ' on' : ''), dataset: { style: t.id }, title: `${t.name} · ${t.height} m high`, onclick: () => Fe.pick(t.id) },
        h('span', { html: Fe.picture(t) }), h('b', null, T.opts.fenceAll ? t.name : Fe.label(t))))) : h('div', { class: 'civic-tip' }, 'Click a kind to see its styles'),
      shown && (hidden || T.opts.fenceAll) ? h('button', { class: 'link pick-all', onclick: () => { T.opts.fenceAll = !T.opts.fenceAll; T.saveOpts(); menu.refill(); } }, T.opts.fenceAll ? 'Only styles from this region' : `Show all (${hidden} from other regions)`) : null,
      h('div', { class: 'civic-kinds' }, KINDS.map(([g, name, face]) => h('button', { class: 'civic-kind pick-kind' + (g === shown ? ' on' : ''), dataset: { kind: g }, onclick: () => { shown = g; menu.refill(); } },
        h('span', { html: Fe.picture(byId((jp && JPFACE[g]) || face)) }), h('span', null, name)))),
    ];
  });
  Fe.menu = menu;
  Fe.openMenu = () => { shown = T.current && T.current.id === 'fence' ? shelf(now()) : shown; menu.open(); };
  Fe.pick = function (id) {
    T.opts.fenceStyle = id; T.opts.fenceRecent = [id, ...(T.opts.fenceRecent || []).filter((q) => q !== id)].slice(0, 5); T.saveOpts(); menu.close();
    if (!T.current || T.current.id !== 'fence') T.set('fence');
  };
  const tool = T.byId.fence;
  tool.menu = { isOpen: menu.isOpen, close: menu.close, open: () => Fe.openMenu() };
  const off = tool.deactivate; tool.deactivate = function () { menu.close(); return off && off.apply(this, arguments); };
  tool.subbar = () => {
    const ui = MB.ui, t = now(), others = recent().filter((q) => q !== t).slice(0, 4);
    return [ui.group(ui.chip([ui.swatch(t.map), Fe.label(t) + ' ▴'], true, 'Choose another style', () => (menu.isOpen() ? menu.close() : Fe.openMenu()), 'menu-chip')),
      ...(others.length ? [ui.group(...others.map((q) => ui.chip([ui.swatch(q.map), Fe.label(q)], false, 'Used lately: ' + q.name, () => Fe.pick(q.id))))] : [])];
  };
  // a fence's Design list: the region's styles by kind, the rest after them
  Fe.designOptions = (style) => {
    const p = packHere(), near = (t) => Fe.here(t, p) || t.id === style;
    return [...KINDS.map(([g]) => ({ group: g, options: Fe.TYPES.filter((t) => shelf(t) === g && near(t)).map((t) => [t.id, Fe.label(t)]) })), { group: 'Other regions', options: Fe.TYPES.filter((t) => !near(t)).map((t) => [t.id, t.name]) }].filter((q) => q.options.length);
  };
})();
