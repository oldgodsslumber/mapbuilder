// The Surface tool's menu: every kind of ground there is to paint, by picture, in five groups.
//   MB.surfaceMenu { open(), isOpen(), close() }      the pictures: assets/surfaces/<kind>.jpg
(function () {
  const MB = window.MB, T = MB.tools, V = MB.view, h = MB.util.h, S = MB.surfaces, def = MB.areas.defs.surfaces, tool = T.byId.surface;
  const VER = (((document.currentScript || {}).src || '').match(/\?v=(\w+)/) || [0, '1'])[1];
  const GROUPS = [
    ['Natural ground', [['grass', 'Lush, whatever the region'], ['grass-dry', 'Straw gold, gone to seed'], ['grass-worn', 'Bare where feet go'], ['forest-floor', 'Brown leaves, twigs, moss'], ['dirt', 'Stones, a few weeds'], ['mud', 'With puddles'], ['cracked', 'A dried-up lake bed'], ['sand', 'Ripples and shells'], ['pebbles', 'A river bank, a stony beach'], ['rock', 'Ledges, cracks, lichen'], ['snow', 'Drifts']]],
    ['Garden and yard', [['gravel', 'Drives and yards'], ['mulch', 'Shredded bark'], ['flowers', 'Planted thick']]],
    ['Paving', [['concrete', 'In slabs'], ['asphalt', 'With old patches'], ['brick', 'Laid in rows'], ['cobblestone', 'Moss in the joints'], ['flagstone', 'Uneven slabs']]],
    ['By the water', [['beach', 'Runs on under the water'], ['dock', 'On piles over the water'], ['boardwalk', 'Gray planks on the ground'], ['decking', 'Warm brown planks'], ['quay', 'A stone wall down to the water'], ['quay-concrete', 'A harbor wall']]],
    ['Parking', [['parking', 'Marks its own spaces'], ['parking-concrete', 'Marks its own spaces']]],
  ];
  const listed = new Set(GROUPS.flatMap((g) => g[1].map((q) => q[0]))), rest = S.TYPES.filter((t) => !listed.has(t.id)).map((t) => [t.id, '']);
  if (rest.length) GROUPS.push(['Other', rest]); // (one added to surfaces.js and not placed here yet)
  const pic = (id, cls) => h('img', { class: cls, src: `assets/surfaces/${id}.jpg?v=${VER}`, alt: '', draggable: false }), nameOf = (id) => S.type({ kind: id }).name;
  const menu = MB.pickMenu('surface-menu', () => GROUPS.flatMap(([title, l]) => [h('div', { class: 'wood-title' }, title),
    h('div', { class: 'wood-cards' }, l.map(([id, note]) => h('button', { class: 'wood-card' + (T.current && T.current.id === 'surface' && T.opts.surfKind === id ? ' on' : ''), dataset: { surface: id }, onclick: () => pick(id) }, pic(id, 'region-pic'), h('b', null, nameOf(id)), h('span', null, note))))]));
  function pick(id) {
    Object.assign(T.opts, { surfKind: id, surfErase: false }); T.saveOpts(); menu.close();
    if (!T.current || T.current.id !== 'surface') T.set('surface');
    V.request();
  }
  MB.surfaceMenu = { open: () => menu.open(), isOpen: menu.isOpen, close: () => menu.close(), pick, GROUPS };
  tool.menu = { isOpen: menu.isOpen, close: () => menu.close(), open: () => menu.open() };
  const off = tool.deactivate; tool.deactivate = function () { menu.close(); return off && off.apply(this, arguments); };
  def.tag = () => nameOf(T.opts.surfKind);
  def.chips = function () {
    const ui = MB.ui;
    return [ui.group(ui.chip([pic(S.type({ kind: T.opts.surfKind }).id, 'region-chip'), nameOf(T.opts.surfKind) + ' ▴'], !T.opts.surfErase, 'Choose what to paint', () => (menu.isOpen() ? menu.close() : menu.open()), 'menu-chip'))];
  };
})();
