/* The start screen: what a new map opens with. Three big buttons in the middle of the screen: a blank map, random land (its
 * shapes as pictures, shuffled until one looks right), or a real place. The first two then ask where it is (js/where.js); a real
 * place knows. Shown when the app opens on an empty map and by New.
 *
 *   MB.startScreen.open({ fresh })  fresh: the choice makes a new map in place of the one open (the New button)
 *   MB.startScreen.boot()           at startup: opens on an empty map unless it was answered before
 */
(function () {
  const MB = window.MB, D = MB.doc, T = MB.tools, V = MB.view, U = MB.util, h = U.h, $ = (id) => document.getElementById(id), M = (MB.startScreen = {});
  const LG = () => MB.landgen, svg = (inner) => `<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const ICONS = {
    blank: '<rect x="25" y="8" width="64" height="68" rx="5" fill="#f2f4f6"/><path d="M41 8v68M57 8v68M73 8v68M25 25h64M25 42h64M25 59h64" stroke="#c9d3da" stroke-width="1.2"/><path d="M68 62l3-11 25-25 8 8-25 25z" fill="#4cc2ff" stroke="#1d2024" stroke-width="2"/><path d="M68 62l3-11 8 8z" fill="#f6d9a8" stroke="#1d2024" stroke-width="2"/><path d="M34 34h22v17h14" stroke="#5b6670" stroke-width="4"/>',
    random: '<path d="M4 68c14-3 18-9 28-9s16 5 26 5 18-6 30-6 16 5 28 7v13H4z" fill="#4b8fb5"/><path d="M12 62l20-27 11 12 15-31 27 44c-9 0-15 6-27 6s-16-5-26-5-12 3-20 1z" fill="#6f9f5c" stroke="#4d7a41" stroke-width="1.5"/><path d="M50 32l8-16 10 16-5 4-5-4-4 4z" fill="#f2f4f6"/><g transform="rotate(12 92 34)"><rect x="76" y="18" width="32" height="32" rx="7" fill="#f2f4f6" stroke="#1d2024" stroke-width="2"/><g fill="#1d2024"><circle cx="84.5" cy="26.5" r="2.9"/><circle cx="99.5" cy="26.5" r="2.9"/><circle cx="92" cy="34" r="2.9"/><circle cx="84.5" cy="41.5" r="2.9"/><circle cx="99.5" cy="41.5" r="2.9"/></g></g>',
    real: '<path d="M16 20l28-9 30 9 28-9v54l-28 9-30-9-28 9z" fill="#dfe7d8" stroke="#8b979f" stroke-width="1.5"/><path d="M44 11v54M74 20v54" stroke="#aab6ae" stroke-width="1.5"/><path d="M16 52c12-8 18 4 28 0s18-14 30-8 18 2 28-6v27l-28 9-30-9-28 9z" fill="#8cc0dc" opacity=".8"/><path d="M20 34l24-4 30 12 26-14M55 15l4 54" stroke="#f0a64a" stroke-width="3.5"/><path d="M78 36c-9-12-14-17-14-24a14 14 0 0 1 28 0c0 7-5 12-14 24z" fill="#e5484d" stroke="#1d2024" stroke-width="2"/><circle cx="78" cy="12" r="5" fill="#fff"/>',
  };
  const empty = () => { const w = D.world; return !!w && !w.roads.segments.length && !D.list('referenceCards').length && !D.list('buildings').length && !D.list('water').length && !(MB.terrain && MB.terrain.exists()); };
  let el = null, fresh = false, name = null, land = null, where = null;
  M.isOpen = () => !!el && el.isConnected;
  M.close = () => { if (el) el.remove(); el = null; window.removeEventListener('keydown', key, true); };
  // (Esc goes a step back; on the first page to the map behind it, or, on the first empty one, on to the blank map)
  function key(e) { if (!M.isOpen() || $('modal-root').lastElementChild !== el) return; if (e.key === 'Escape') { if (where || land) back(); else if (fresh) M.close(); else M.blank(); } if (e.key !== 'Tab') e.stopPropagation(); }

  // ---- the ways to start -------------------------------------------------------------------------
  async function ready() {
    const n = (name.value || '').trim() || 'Untitled map';
    M.close();
    if (fresh) await MB.store.newMap(n); else if (n !== D.world.meta.name) D.transact('Rename map', () => D.update('meta', null, { name: n }));
    MB.ui.startAnswer(); T.set('select');
  }
  // (the last question: where it is, and then `then` with the neighborhood)
  const askWhere = (then) => { where = { then }; draw(); };
  const back = () => { if (where && where.group) where.group = where.pack = null; else if (where) where = null; else land = null; draw(); };
  M.blank = () => askWhere(async (pack) => { await ready(); MB.where.set(pack); V.fit(); });
  M.real = async function () { await ready(); MB.ref.openPicker(() => { if (empty()) M.open({ again: true }); }); };
  M.random = (o) => askWhere((pack) => makeLand(o, pack));
  async function makeLand(o, pack) {
    const btn = el && el.querySelector('.where-go'); if (btn) { btn.disabled = true; btn.textContent = 'Making the land…'; await new Promise((r) => setTimeout(r, 40)); }
    await ready(); MB.where.set(pack);
    try { LG().generate(o); } catch (e) { MB.ui.toast(e.message, 'warn'); return; }
    V.fitBox(MB.terrain.extent()); MB.ui.toast('Your land is ready. Rivers and lakes can be moved or deleted like anything else.');
  }

  // ---- random land: its shapes, and the one chosen drawn big ----------------------------------------
  const optsOf = (l) => Object.assign({}, LG().fresh(l.preset), { seed: l.seed }, l.own);
  const roll = () => 1 + Math.floor(Math.random() * 999998); // (which land to offer: the land itself comes from its number)
  function landPage() {
    const big = h('canvas', { class: 'land-big' }), redraw = U.debounce(() => LG().sketch(big, optsOf(land), 256), 30), o = optsOf(land);
    const pick = (id) => { land = { preset: id, seed: land.seed, own: {} }; draw(); };
    const slide = (label, k, min, max, step, fmt) => { const out = h('span', { class: 'dim' }, fmt(o[k])), i = h('input', { type: 'range', min, max, step, value: o[k], dataset: { land: k } }); i.addEventListener('input', () => { land.own[k] = +i.value; out.textContent = fmt(+i.value); redraw(); }); return h('label', { class: 'land-slide' }, h('span', null, label), i, out); };
    const pct = (v) => Math.round(v * 100) + '%', sea = LG().PRESETS.find((p) => p.id === land.preset).sea;
    LG().sketch(big, o, 256);
    return [h('h1', null, 'Pick a kind of land'), h('div', { class: 'land-page' },
      h('div', { class: 'land-cards' }, LG().PRESETS.map((p) => h('button', { class: 'land-card' + (p.id === land.preset ? ' on' : ''), title: p.tip, dataset: { preset: p.id }, onclick: () => pick(p.id) }, LG().thumb(p.id), h('b', null, p.name)))),
      h('div', null, big, h('div', { class: 'dim land-size' }, 'About 2 km across'), h('div', { class: 'land-slides' }, slide('Hills', 'hills', 0, 1, 0.05, pct), sea ? slide('Sea', 'water', 0.05, 0.85, 0.05, pct) : null, slide('Rivers', 'rivers', 0, 5, 1, String), slide('Lakes', 'lakes', 0, 8, 1, String)))),
      h('div', { class: 'start-foot' }, h('button', { class: 'btn', onclick: back }, '‹ Back'), h('button', { class: 'btn land-shuffle', onclick: () => { land.seed = roll(); draw(); } }, 'Shuffle'), h('button', { class: 'btn primary land-go', onclick: () => M.random(optsOf(land)) }, 'Use this land'))];
  }
  const big = (id, title, text, fn) => h('button', { class: 'start-big', dataset: { start: id }, onclick: fn }, h('span', { html: svg(ICONS[id]) }), h('b', null, title), h('span', { class: 'words' }, text));
  function firstPage() {
    const lost = fresh && !empty() && !MB.store.state.handle;
    return [h('h1', null, 'Start a new map'),
      h('div', { class: 'start-three' },
        big('blank', 'Blank map', 'Start designing on flat, empty ground.', M.blank),
        big('random', 'Random land', 'Coasts, islands, hills and rivers, made for you.', () => { land = { preset: 'coastal', seed: roll(), own: {} }; draw(); }),
        big('real', 'Real place', 'Bring in the streets and hills of any town from open maps.', M.real)),
      h('label', { class: 'start-name' }, 'Name', name),
      lost ? h('p', { class: 'warn' }, 'The map you have open was never saved to a file. A new one replaces it.') : null,
      h('div', { class: 'start-foot' }, fresh ? h('button', { class: 'btn', onclick: M.close }, 'Back to my map') : null, h('button', { class: 'btn', onclick: () => MB.store.open() }, 'Open a saved map…'))];
  }
  const wherePage = () => [...MB.where.chooser(where, draw), h('div', { class: 'start-foot' }, h('button', { class: 'btn where-back', onclick: back }, '‹ Back'), where.pack ? h('button', { class: 'btn primary where-go', onclick: () => where.then(where.pack) }, 'Start here') : null)];
  function draw() { el.firstElementChild.replaceChildren(...(where ? wherePage() : land ? landPage() : firstPage()).filter(Boolean)); el.scrollTop = 0; }
  M.open = function (o) {
    M.close(); fresh = !!(o && o.fresh); land = where = null;
    name = h('input', { type: 'text', id: 'start-name', value: fresh ? 'Untitled map' : D.world.meta.name, onkeydown: (e) => { if (e.key === 'Enter') M.blank(); } });
    el = h('div', { class: 'start-screen' }, h('div', { class: 'start-inner' })); draw(); $('modal-root').append(el); window.addEventListener('keydown', key, true);
  };
  M.boot = () => { if (empty() && !MB.ui.startAnswered()) M.open(); };
  MB.bus.on('opened', () => { if (M.isOpen()) M.close(); }); // (a saved map opened from here)
})();
