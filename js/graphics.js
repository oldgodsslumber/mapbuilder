/* How much the 3D view draws: four levels, or each thing set by itself. Kept on this computer, never in the map.
 *
 *   MB.gfx.s               the settings in force: { res, shadows, trees, rooms, yards, cap }
 *   MB.gfx.level           'low' | 'medium' | 'high' | 'ultra' | 'custom'
 *   MB.gfx.use(level)      a level; MB.gfx.set(key, value) one thing (the level is then 'custom')
 *   MB.gfx.auto()          times the 3D view and picks a level
 *   MB.gfx.ratio()         the pixels drawn for each of the screen's own
 *   MB.gfx.rooms(), .far() how many rooms and how near; how far yards, street pieces and buildings are whole
 */
(function () {
  const MB = window.MB, U = MB.util, h = U.h, KEY = 'mb.gfx';
  const G = (MB.gfx = {});
  const testing = typeof navigator !== 'undefined' && navigator.webdriver;
  const LEVELS = (G.LEVELS = {
    low: { res: 'reduced', shadows: 'off', trees: 0, rooms: 'close', yards: 'simple', cap: 0 },
    medium: { res: 'normal', shadows: 'simple', trees: 50, rooms: 'few', yards: 'near', cap: 0 },
    high: { res: 'normal', shadows: 'full', trees: 80, rooms: 'several', yards: 'far', cap: 0 },
    ultra: { res: 'sharp', shadows: 'ultra', trees: 200, rooms: 'most', yards: 'farthest', cap: 0 },
  });
  const ORDER = Object.keys(LEVELS), NAME = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', custom: 'Custom' };
  // (max: rooms standing at once, at most 18: the building shader has room for 24 with those just passed)
  const ROOMS = { close: { max: 6, fullIn: 4, fullOut: 7, thin: 0.006 }, few: { max: 10, fullIn: 8, fullOut: 12, thin: 0.003 }, several: { max: 18, fullIn: 14, fullOut: 20, thin: 0 }, most: { max: 18, fullIn: 26, fullOut: 34, thin: 0 } };
  // (thin: the furniture's middle version, js/mesh-thin.js: how far its surfaces may move, meters; 0: every triangle)
  // (near: times the usual distances of yards, street pieces, cars; build, tree: meters)
  const YARDS = { simple: { near: 0.25, build: 200, tree: 200, thin: 0.006 }, near: { near: 0.65, build: 320, tree: 320, thin: 0.003 }, far: { near: 1, build: 450, tree: 450, thin: 0 }, farthest: { near: 1.8, build: 800, tree: 800, thin: 0 } };
  const ROWS = (G.ROWS = [
    ['res', 'Resolution', [['reduced', 'Reduced'], ['normal', 'Normal'], ['sharp', 'Sharp']], 'How fine the picture is. Sharp only shows on high-density screens.'],
    ['shadows', 'Shadows', [['off', 'Off'], ['simple', 'Simple'], ['full', 'Full'], ['ultra', 'Sharpest']], 'Full adds soft shading in corners.'],
    ['trees', 'Trees and grass', [[0, 'Simple'], [50, 'Real to 50 m'], [80, 'Real to 80 m'], [120, 'Real to 120 m'], [200, 'Real to 200 m']], 'How far from you trees, bushes and grass have real leaves.'],
    ['rooms', 'Rooms and shop goods', [['close', 'Up close'], ['few', 'A few rooms'], ['several', 'Several rooms'], ['most', 'As many as fit']], 'How near a room is before everything in it is drawn in full.'],
    ['yards', 'Yards and street', [['simple', 'Simple'], ['near', 'Full close by'], ['far', 'Full farther out'], ['farthest', 'Full farthest']], 'How far off yards, street pieces and buildings keep their detail.'],
    ['cap', 'Frame rate limit', [[0, 'None'], [30, '30'], [60, '60'], [120, '120']], 'A limit keeps the computer cooler and quieter.'],
  ]);

  // ---- what is kept ------------------------------------------------------------------------------
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const ok = (k, v) => ROWS.some((r) => r[0] === k && r[2].some((o) => o[0] === v));
  const same = (a, b) => ROWS.every(([k]) => k === 'cap' || a[k] === b[k]); // (a limit on the frame rate goes with any level)
  const levelOf = (s) => ORDER.find((l) => same(LEVELS[l], s)) || 'custom';
  // before a choice is made: what the older buttons (Better GFX, Shadows) were left at
  const look = read('mb.v3.look') || {}, close = read('mb.close') === 1, reach = read('mb.close.radius');
  G.s = { ...LEVELS.high, res: testing ? 'sharp' : 'normal', shadows: look.quality === 'low' ? 'off' : 'full', trees: close ? (ok('trees', reach) && reach ? reach : 80) : 0 };
  const kept = read(KEY);
  G.chosen = false; // a level picked, by hand or by auto()
  G.byAuto = false;
  if (kept && kept.s) {
    for (const [k] of ROWS) if (ok(k, kept.s[k])) G.s[k] = kept.s[k];
    G.chosen = true;
    G.byAuto = !!kept.auto;
  } else if (close || look.quality === 'low') G.chosen = true;
  G.level = levelOf(G.s);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ s: G.s, auto: G.byAuto })); } catch (e) { /* private mode */ } };

  // ---- what the views ask for --------------------------------------------------------------------
  const dpr = () => window.devicePixelRatio || 1;
  G.ratio = () => (G.s.res === 'reduced' ? Math.min(1, dpr()) * 0.7 : Math.min(G.s.res === 'sharp' ? 2 : 1.5, dpr()));
  G.rooms = () => ROOMS[G.s.rooms];
  G.far = () => YARDS[G.s.yards];
  G.shadows = () => G.s.shadows !== 'off';
  G.corners = () => G.s.shadows === 'full' || G.s.shadows === 'ultra';
  G.shadowMap = () => ({ simple: 2048, ultra: 8192 })[G.s.shadows] || 4096;

  function put(s) {
    const was = G.s;
    G.s = { ...s };
    G.level = levelOf(G.s);
    const V3 = MB.view3d, C = MB.closeup;
    if (C && was.trees !== s.trees) {
      if (s.trees) C.setRadius(s.trees);
      if (!!s.trees !== C.on) Promise.resolve(C.toggle(!!s.trees)).catch((e) => console.warn(e));
    }
    if (V3 && V3.gfxChanged) V3.gfxChanged();
    menu.refill();
  }
  G.use = (level) => { G.chosen = true; G.byAuto = false; put({ ...LEVELS[level], cap: G.s.cap }); save(); redraw(); };
  G.set = (k, v) => { G.chosen = true; G.byAuto = false; put({ ...G.s, [k]: v }); save(); redraw(); };
  G.levelNow = () => levelOf(G.s);
  const redraw = () => { menu.refill(); if (MB.view3d && MB.view3d.refreshHud) MB.view3d.refreshHud(); };

  // ---- picking a level by timing -------------------------------------------------------------------
  // The view is drawn a few times at High and the card made to finish each; too slow, then at Medium.
  // Ultra is never picked: it is for pictures. A map with next to nothing in it says little about the
  // card, so the pick is made again the next time a fuller one is open.
  const FULL_MAP = 400000, SLOW = { high: 11, medium: 15 }; // (triangles; milliseconds a picture)
  G.timing = false;
  G.auto = async function (quiet) {
    const V3 = MB.view3d;
    if (G.timing || !V3 || !V3.ready || V3.mode === 'off') return null;
    G.timing = true;
    menu.refill();
    const was = { ...G.s }, ms = {};
    try {
      let level = 'low';
      if (!V3.softwareCard()) for (const l of ['high', 'medium']) {
        put({ ...LEVELS[l], cap: was.cap });
        await V3.settled(12000);
        ms[l] = V3.timeDraw(12);
        if (ms[l] <= SLOW[l]) { level = l; break; }
      }
      put({ ...LEVELS[level], cap: was.cap });
      G.chosen = true;
      G.byAuto = true;
      G.light = V3.stats.tris < FULL_MAP;
      save();
      if (G.light) try { localStorage.setItem(KEY + '.light', '1'); } catch (e) { /* private mode */ }
      else localStorage.removeItem(KEY + '.light');
      G.times = ms;
      if (!quiet) MB.ui.toast(`Graphics set to ${NAME[level]} for this computer. Change it with the Graphics button.`);
      return level;
    } catch (e) {
      console.warn('graphics timing', e);
      put(was);
      return null;
    } finally {
      G.timing = false;
      redraw();
    }
  };
  // each frame of the 3D view, dt in seconds: the first pick, and an offer when it runs slowly for long
  let still = 0, slow = 0, offered = false;
  G.tick = function (dt) {
    const V3 = MB.view3d;
    if (testing && !G.tryAuto) return;
    if (G.timing || !MB.doc.world || (MB.walk && MB.walk.state !== 'off')) { still = 0; }
    else if (!G.chosen || (G.byAuto && !G.again && read(KEY + '.light') && V3.stats.tris > FULL_MAP)) {
      still = V3.pending() ? 0 : still + dt;
      if (still > 1.5) { still = 0; G.again = true; G.auto(); }
      return;
    }
    if (offered || G.timing || !G.chosen || V3.pending() || document.hidden) return;
    const least = G.s.cap === 30 ? 20 : 24;
    slow = V3.busy() && dt > 1 / least ? slow + dt : Math.max(0, slow - dt * 2);
    const at = ORDER.indexOf(G.levelNow());
    if (slow > 6 && at > 0) { offered = true; offer(ORDER[at - 1]); }
  };
  function offer(level) {
    const el = h('div', { class: 'toast gfx-offer' }, `The 3D view is running slowly. Switch graphics to ${NAME[level]}?`,
      h('button', { class: 'btn', onclick: () => { el.remove(); G.use(level); } }, 'Switch'),
      h('button', { class: 'btn', onclick: () => el.remove() }, 'Keep it as it is'));
    document.getElementById('toasts').append(el);
    setTimeout(() => el.remove(), 20000);
  }

  // ---- the menu --------------------------------------------------------------------------------------
  // the same corner of a street at each level: a house, a tree, a lamp, and what each level adds
  G.picture = function (level) {
    const n = ORDER.indexOf(level), W = 168, H = 96, r = (x, y, w, d, c, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${d}" fill="${c}"${e}/>`, p = (d, c, e = '') => `<path d="${d}" fill="${c}"${e}/>`;
    let seed = 11, s = r(0, 0, W, H, ['#a9c3d6', '#9fc4e2', '#8fbde6', '#7db4ea'][n]) + r(0, 62, W, 34, ['#7f9a62', '#7c9c58', '#74984f', '#6b9147'][n]);
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dark = ['', '.16', '.26', '.34'][n];
    if (n > 1) s += p(`M0 62V54q16-9 34-3 20-10 44-1 24-9 46 0 20-8 44-1V62z`, n > 2 ? '#5f8a56' : '#7a9f78');
    if (n) s += p('M22 76h66l22 9H40z', '#000', ` opacity="${dark}"`) + p('M118 78h30l12 6h-32z', '#000', ` opacity="${dark}"`);
    s += r(0, 86, W, 10, '#5a5e63') + r(0, 84, W, 3, '#b4b2aa') + r(22, 44, 62, 33, '#d8cbb0') + p('M16 45L53 21 90 45z', '#7d4a3a');
    if (n) for (let y = 48; y < 77; y += n > 1 ? 4 : 7) s += r(22, y, 62, 0.8, '#b9ab8d');
    if (n > 1) { for (let y = 26, w = 9; y < 45; y += 4, w += 6.2) s += r(53 - w, y + 2.5, w * 2, 0.8, '#5d3428'); s += r(22, 44, 62, 3, '#000', ' opacity=".28"') + r(68, 20, 7, 15, '#96604c'); }
    for (const x of [29, 64]) { s += r(x, 52, 13, 13, n ? '#f4efe2' : '#51606c') + (n ? r(x + 1.5, 53.5, 10, 10, n > 2 ? '#3f5364' : '#51606c') : ''); if (n > 1) s += r(x + 6, 53.5, 1, 10, '#f4efe2') + r(x + 1.5, 58, 10, 1, '#f4efe2'); if (n > 2) s += p(`M${x + 1.5} 53.500h3l-1.500 10h-1.500z`, '#d9b98c'); }
    s += r(47, 55, 12, 22, '#6b3f2e') + (n > 1 ? r(49, 57, 8, 7, '#8a5640') + r(49, 67, 8, 7, '#8a5640') + r(45, 76, 16, 2.4, '#9a958a') : '');
    // the tree: a ball, then leaves
    s += r(125, 50, 5, 29, '#6a5140');
    if (n === 0) s += p('M127 14l19 12 3 17-13 13h-18l-13-13 3-17z', '#5f8a44');
    else { s += `<circle cx="127" cy="36" r="${n > 1 ? 19 : 21}" fill="${n > 1 ? '#3f6b30' : '#568540'}"/>`; for (let i = 0, k = [0, 40, 170, 330][n]; i < k; i++) { const a = rand() * 6.283, q = Math.sqrt(rand()) * 22, x = 127 + Math.cos(a) * q, y = 36 + Math.sin(a) * q * 0.95; s += `<ellipse cx="${U.r2(x)}" cy="${U.r2(y)}" rx="${[0, 4, 2.6, 1.9][n]}" ry="${[0, 3, 1.7, 1.2][n]}" fill="${['#4b7a38', '#5f9145', '#78a856', '#8fbd66'][Math.min(3, Math.floor(rand() * 2 + (36 - y) / 14 + 1)) < 0 ? 0 : Math.max(0, Math.min(3, Math.floor(rand() * 2 + (36 - y) / 14 + 1)))]}"/>`; } }
    if (n > 1) for (let i = 0, k = n > 2 ? 130 : 60; i < k; i++) { const x = rand() * W, y = 66 + rand() * 17; if (x > 20 && x < 86 && y < 79) continue; s += p(`M${U.r2(x)} ${U.r2(y)}l.700-3.500.700 3.500z`, i % 3 ? '#8fb465' : '#557c3a'); }
    if (n > 1) for (let x = 24; x < 84; x += n > 2 ? 5 : 8) if (x < 43 || x > 62) s += `<circle cx="${x}" cy="75" r="3.4" fill="#4c7a3a"/>` + (n > 2 ? `<circle cx="${x + 1}" cy="73.600" r="1.100" fill="#e58aa5"/>` : '');
    s += r(103, 42, 1.8, 43, '#3b4045') + r(100, 39, 8, 4, n > 2 ? '#ffe9ad' : '#e9e5d8');
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"${n ? '' : ' shape-rendering="crispEdges"'}>${s}</svg>`;
  };
  const NOTE = { low: 'Older laptops', medium: 'Most computers', high: 'Gaming PCs', ultra: 'Screenshots, strong cards' };
  let more = false;
  const row = ([k, name, opts, tip]) => h('div', { class: 'gfx-row', dataset: { row: k } }, h('div', {}, h('b', {}, name), h('span', {}, tip)),
    h('div', { class: 'seg' }, opts.map(([v, label]) => h('button', { class: 'btn' + (G.s[k] === v ? ' on' : ''), dataset: { value: String(v) }, disabled: G.timing || null, onclick: () => G.set(k, v) }, label))));
  function fill() {
    const now = G.levelNow();
    return [
      h('div', { class: 'gfx-cards' }, ORDER.map((l) => { const pic = h('span', {}); pic.innerHTML = G.picture(l); return h('button', { class: 'gfx-card' + (now === l ? ' on' : ''), dataset: { level: l }, disabled: G.timing || null, onclick: () => G.use(l) }, pic, h('b', {}, NAME[l]), h('small', {}, NOTE[l])); })),
      h('div', { class: 'gfx-foot' },
        h('button', { class: 'btn', id: 'gfx-auto', disabled: G.timing || null, onclick: () => G.auto() }, G.timing ? 'Timing the 3D view…' : 'Pick for me'),
        h('span', { class: 'gfx-why' }, now === 'custom' ? 'Custom: your own mix of settings' : G.byAuto ? `${NAME[now]} was picked by timing this computer` : ''),
        h('button', { class: 'btn', id: 'gfx-more', 'aria-expanded': String(more), onclick: () => { more = !more; menu.refill(); } }, more ? 'Hide advanced' : 'Advanced')),
      more ? h('div', { class: 'gfx-rows' }, ROWS.map(row)) : null,
    ];
  }
  // (it hangs from its button at the top of the 3D view)
  const hang = (el) => {
    const b = document.getElementById('v3-graphics');
    if (!b) return menu.close();
    const r = b.getBoundingClientRect();
    el.style.top = Math.round(r.bottom + 10) + 'px';
    el.style.maxHeight = Math.max(160, window.innerHeight - r.bottom - 24) + 'px';
    el.style.left = Math.round(U.clamp(r.left - 60, 12, Math.max(12, window.innerWidth - el.offsetWidth - 12))) + 'px';
  };
  const menu = MB.pickMenu('gfx-menu', fill, 'gfx-menu', hang);
  G.menu = menu;
  G.chip = () => h('button', { class: 'chip menu-chip' + (menu.isOpen() ? ' on' : ''), id: 'v3-graphics', title: 'How much detail the 3D view draws', onclick: () => menu.toggle() }, 'Graphics: ' + NAME[G.levelNow()] + ' ▾');
})();
