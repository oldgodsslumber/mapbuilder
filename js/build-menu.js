/* The toolbar's Build button: the kinds of building along the bottom (homes, shops, offices, industry, landmarks, your own
 * designs), and over them a picture of each building of that kind in the region the map is in. The region can be changed, and
 * the search box looks through every region. Homes, shops, offices and industry are divided again (js/build-groups.js) by a second
 * row of buttons; until one is picked they are all shown, group by group. Civic and Roadside go on to those buttons' own menus.
 *
 *   MB.buildMenu.of(kind, pack)   the kind's buildings there: [{ type } | { design }]
 *   MB.buildMenu.find(words)      every building the words fit, the map's own region first
 */
(function () {
  const MB = window.MB, D = MB.doc, T = MB.tools, V = MB.view, B = MB.buildings, G = MB.buildGroups, U = MB.util, S = MB.stills, h = U.h, M = (MB.buildMenu = {});
  const TYPES = 'styleLibrary.buildingTypes', BIOMES = 'styleLibrary.biomes', MANY = 60;
  const svg = (inner, size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const KINDS = [
    { id: 'residential', name: 'Homes', icon: '<path d="M4 21V11l8-7 8 7v10zM10 21v-6h4v6"/>' },
    { id: 'commercial', name: 'Shops', icon: '<path d="M4 10v11h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM9 21v-6h6v6"/>' },
    { id: 'office', name: 'Offices', icon: '<path d="M6 21V3h12v18M3 21h18M9.500 7h1M13.500 7h1M9.500 11h1M13.500 11h1M10 21v-5h4v5"/>' },
    { id: 'industrial', name: 'Industry', icon: '<path d="M3 21V11l6 4v-4l6 4V4h5v17zM7 18h2M12 18h2"/>' },
    { id: 'landmark', name: 'Landmarks', icon: '<path d="M12 2v4M9 10a3 4 0 0 1 6 0M8 10h8v11H8zM4 21h16M11 21v-4h2v4"/>' },
    { id: 'civic', name: 'Civic ▸', icon: '<path d="M3 21h18M5 21V12h14v9M8.500 12c0-4 1.500-5.500 3.500-5.500s3.500 1.500 3.500 5.500M12 6.500V2.500h3.500"/>' },
    { id: 'roadside', name: 'Roadside ▸', icon: '<path d="M7 21L10 3M17 21L14 3M12 5v2M12 10v2.5M12 16v3"/>' },
    { id: 'mine', name: 'My designs', icon: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>' },
  ];
  // which regions a landmark is at home in, by the start of its id
  const HOME = { jackson: /^jh-/, bos: /^bos-/, dc: /^dc-/, nyc: /^nyc-/, chi: /^chi-/, nola: /^nola-/, la: /^la-/, sf: /^sf-/, sd: /^sd-/, lv: /^lv-/, hnl: /^hnl-/, tky: /^tky-/, oki: /^oki-/, rj: /^rj-/, pnw: /^pacific/, dsw: /^desert/, rfl: /^(rural-farmland|suburban-midwest)/, cnu: /^(classic|coastal|bos)/, nec: /^(northeast-colonial|coastal|bos)/, town: /^(?!tky|oki|rj)/, courthouse: /^(suburban|southern|rural|classic|northeast|coastal|desert|pacific)/ };
  const packHere = () => B.biomeAt(V.cam.x, V.cam.y), packs = () => D.list(BIOMES), here = () => (packs().some((b) => b.id === region) ? region : packHere());
  let region = null, kind = 'residential', sub = null, words = '';
  const stock = () => { const ids = new Set(); for (const f of [MB.defaults.civicDesigns, MB.defaults.landmarkDesigns]) for (const d of f ? f() : []) ids.add(d.id); return ids; };
  let ready = null; const isReady = (id) => (ready || (ready = stock())).has(id);
  const landmark = (d) => isReady(d.id) && !MB.defaults.civicDesigns().some((c) => c.id === d.id);
  const ALSO = { 'd-lv-jazz-casino': /^(lv|nola)-/ }; // (at home in more than one place)
  const homeOf = (d) => ALSO[d.id] || HOME[d.id.split('-')[1]] || /./;
  const SIZE = ['low', 'medium', 'high', 'estate'];
  const useOf = (t) => { const f = (t.fills || [])[0]; return f && KINDS.some((k) => k.id === f.use) ? f.use : null; };
  M.of = function (k, pack) {
    if (k === 'landmark') return D.list('designs').filter((d) => landmark(d) && homeOf(d).test(pack)).map((d) => ({ design: d.id }));
    if (k === 'mine') return D.list('designs').filter((d) => !isReady(d.id)).map((d) => ({ design: d.id }));
    const own = [], any = [];
    for (const t of D.list(TYPES)) for (const [out, F] of [[own, (t.fills || []).filter((f) => f.use === k && f.biome === pack)], [any, (t.fills || []).filter((f) => f.use === k && !f.biome)]]) if (F.length) out.push([Math.min(...F.map((f) => SIZE.indexOf(f.density))), t.floors[1], t.name, t.id]);
    // (a region with buildings of its own shows those; the general ones stand in where it has none, as zoning has it)
    return (own.length ? own : any).sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1)).map((a) => ({ type: a[3] }));
  };
  // the kind's groups that have buildings there: [{ id, name, icon, list }]
  M.groups = function (k, pack) {
    const list = M.of(k, pack), gs = G.of(k).map((g) => Object.assign(g, { list: list.filter((i) => G.sub(k, B.type(i.type)) === g.id) })).filter((g) => g.list.length);
    return gs.length > 1 ? gs : [];
  };
  // "(Boston)" and the like at the end of a name says the region, which the menu already does
  let tails = null; const tail = (n) => (n.match(/ \(([^)]*)\)$/) || [])[0];
  M.name = function (item, full) {
    const o = item.design ? D.get('designs', item.design) : B.type(item.type); if (!o) return ''; if (full || item.design) return o.name;
    if (!tails) { tails = new Map(); for (const t of D.list(TYPES)) { const q = tail(t.name); if (q) tails.set(q, (tails.get(q) || 0) + 1); } }
    const q = tail(o.name); return q && tails.get(q) > 3 ? o.name.slice(0, -q.length) : o.name;
  };
  D.on('change', () => { tails = null; }); D.on('load', () => { tails = null; ready = null; region = null; });
  const packOf = (item) => { if (item.design) { const re = homeOf({ id: item.design }), p = here(); return re.test(p) ? p : (packs().find((b) => re.test(b.id)) || { id: p }).id; } const F = (B.type(item.type).fills || []).filter((f) => f.biome); return !F.length || F.some((f) => f.biome === here()) ? here() : F[0].biome; };
  M.find = function (q) {
    const W = q.toLowerCase().split(/\s+/).filter(Boolean), out = [], p = here(), names = new Map(packs().map((b) => [b.id, b.name])); if (!W.length) return out;
    const fit = (text) => { const s = ' ' + text.toLowerCase(); return W.every((w) => s.includes(w)) ? (W.every((w) => s.includes(' ' + w)) ? 0 : 1) : -1; };
    for (const t of D.list(TYPES)) { const F = t.fills || []; if (!useOf(t)) continue; const n = fit(t.name + ' ' + [...new Set(F.map((f) => f.biome))].map((b) => names.get(b) || '').join(' ')); if (n >= 0) out.push([F.some((f) => f.biome === p) ? 0 : F.some((f) => !f.biome) ? 1 : 2, n, t.name, { type: t.id }]); }
    for (const d of D.list('designs')) { const n = fit(d.name); if (n >= 0) out.push([homeOf(d).test(p) || !isReady(d.id) ? 0 : 2, n, d.name, { design: d.id }]); }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1)).map((a) => a[3]);
  };

  // ---- the menu ---------------------------------------------------------------------------------
  const chosen = () => { const d = B.design(T.opts.buildDesign); return d ? { design: d.id } : { type: B.type(T.opts.buildType).id }; };
  const same = (a, b) => a.type === b.type && a.design === b.design;
  const floorsOf = (item) => { if (item.design) return ''; const [a, b] = B.type(item.type).floors; return (a === b ? a : a + '–' + b) + (b === 1 ? ' floor' : ' floors'); };
  function cards() {
    const found = words.trim(), groups = found ? [] : M.groups(kind, here()), one = groups.find((g) => g.id === sub), list = found ? M.find(found) : one ? one.list : M.of(kind, here()), now = T.current && T.current.id === 'building' ? chosen() : {};
    if (!list.length) return [h('div', { class: 'civic-tip' }, found ? 'Nothing is called that.' : kind === 'mine' ? 'Buildings you design show up here.' : kind === 'landmark' ? 'No landmarks from this region. Pick another region above.' : 'Nothing of this kind here.')];
    const gridOf = (l) => h('div', { class: 'build-grid' }, l.map((item) => h('button', { class: 'build-card' + (same(item, now) ? ' on' : ''), dataset: { item: item.design ? 'design:' + item.design : item.type }, title: M.name(item, true), onclick: () => M.pick(item) },
      S.image(item, packOf(item)), h('b', null, M.name(item, !!found)), h('span', { class: 'dim' }, floorsOf(item)))));
    if (groups.length && !one) return [h('div', { class: 'build-groups' }, groups.map((g) => h('div', { class: 'build-group' }, h('div', { class: 'build-head', html: svg(g.icon, 16) + `<span>${g.name}</span>` }), gridOf(g.list))))];
    return [gridOf(list.slice(0, MANY)),
      list.length > MANY ? h('div', { class: 'civic-tip' }, `${list.length - MANY} more: add a word to narrow it down`) : null];
  }
  const grid = h('div', { class: 'build-list' }), subs = h('div', { class: 'build-subs' });
  const ALL = '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>';
  function drawSubs() {
    const groups = words.trim() ? [] : M.groups(kind, here()); subs.hidden = !groups.length; if (!groups.some((g) => g.id === sub)) sub = null;
    const b = (id, name, icon, n) => h('button', { class: 'build-sub' + (sub === id ? ' on' : ''), dataset: { sub: id || 'all' }, html: svg(icon, 20) + `<span>${name}</span><i>${n}</i>`, onclick: () => { sub = id; redraw(); } });
    subs.replaceChildren(...(groups.length ? [b(null, 'All', ALL, M.of(kind, here()).length), ...groups.map((g) => b(g.id, g.name, g.icon, g.list.length))] : []));
  }
  const search = h('input', { type: 'text', class: 'grow', id: 'build-search', placeholder: 'Search all buildings, e.g. bakery' });
  const redraw = () => { drawSubs(); grid.replaceChildren(...cards().filter(Boolean)); grid.scrollTop = 0; };
  search.addEventListener('input', () => { words = search.value; redraw(); mark(); });
  search.addEventListener('keydown', (e) => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key === 'Enter') { const f = M.find(words)[0]; if (f) M.pick(f); } });
  let row = null; const mark = () => { for (const b of row ? row.children : []) b.classList.toggle('on', !words.trim() && b.dataset.kind === kind); };
  const menu = MB.pickMenu('build-menu', () => {
    redraw(); const own = packHere();
    row = h('div', { class: 'civic-kinds' }, KINDS.map((k) => h('button', { class: 'civic-kind', dataset: { kind: k.id }, html: svg(k.icon) + `<span>${k.name}</span>`, onclick: () => {
      const on = MB[k.id + 'Tool']; if (on) { T.set(k.id); return on.open(); }
      kind = k.id; sub = null; words = search.value = ''; redraw(); mark(); } })));
    mark();
    return [h('div', { class: 'build-top' }, h('label', { class: 'dim' }, 'Region'), MB.ui.select(here(), MB.ui.packOptions(packs(), (b) => b.name + (b.id === own ? ' (this map)' : '')), (v) => { region = v === own ? null : v; menu.refill(); }, { id: 'build-region' }), search,
      h('button', { class: 'chip', title: 'Design your own building: outline, floors, roof and facades', onclick: () => { menu.close(); MB.designer.open(T.current && T.current.id === 'building' ? T.opts.buildDesign : null); } }, 'Design your own…')), h('div', { class: 'build-body' }, grid, subs), row];
  });
  M.menu = menu;
  M.open = function () {
    if (T.current && T.current.id === 'building') { const c = chosen(), d = c.design && D.get('designs', c.design); kind = c.design ? (landmark(d) ? 'landmark' : isReady(c.design) ? kind : 'mine') : useOf(B.type(c.type)) || kind; }
    sub = null; words = search.value = ''; menu.open();
  };
  M.pick = function (item) {
    T.opts.buildDesign = item.design || null; if (item.type) T.opts.buildType = item.type; if (T.opts.buildMode === 'trace') T.opts.buildMode = 'place'; T.saveOpts(); menu.close();
    if (!T.current || T.current.id !== 'building') T.set('building'); V.request();
  };
  M.close = menu.close;
  T.byId.building.menu = { isOpen: menu.isOpen, close: menu.close, open: () => M.open() };
})();
