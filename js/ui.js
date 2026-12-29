// Editor chrome: top bar, tool bar, tool options, layer panel, inspector, status bar, dialogs, keys.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, R = MB.roads, V = MB.view, T = MB.tools, S = MB.store, Ref = MB.ref, Sel = MB.sel, K = MB.kinds;
  const h = U.h;
  const UI = (MB.ui = {});
  const $ = (id) => document.getElementById(id);

  const ICONS = {
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 5.2A9.6 9.6 0 0112 5c6 0 10 7 10 7a17 17 0 01-3.2 3.9M6.5 6.6C3.7 8.5 2 12 2 12s4 7 10 7a9.4 9.4 0 004.2-1"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
    undo: '<path d="M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-3"/>',
    redo: '<path d="M15 7l5 5-5 5M20 12H9a5 5 0 000 10h3"/>',
  };
  const svg = (body, size) => `<svg viewBox="0 0 24 24" width="${size || 20}" height="${size || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const icon = (name, size) => svg(ICONS[name], size);
  UI.icon = icon;
  UI.cardExtras = []; // (card) => elements appended to a reference card's inspector
  UI.topbarExtras = []; // later modules add top-bar buttons: () => element

  // ---- small builders shared by tools and kinds --------------------------------------------

  UI.title = (text) => h('div', { class: 'panel-title' }, text);
  UI.field = (label, control) => h('label', { class: 'field' }, h('span', null, label), control);
  UI.readout = (label, value) => h('div', { class: 'field' }, h('span', null, label), h('b', null, value));
  UI.note = (text) => h('div', { class: 'note' }, text);
  UI.actions = (buttons) => h('div', { class: 'actions' }, buttons);
  UI.group = (...kids) => h('div', { class: 'group' }, kids);
  UI.deleteBtn = () => h('button', { class: 'btn danger', onclick: T.deleteSelection }, 'Delete');
  UI.num = function (value, opts, onchange) {
    return h('input', Object.assign({ type: 'number', value: value == null ? '' : value, onchange: (e) => onchange(e.target.value === '' ? null : +e.target.value) }, opts || {}));
  };
  UI.text = (value, onchange, opts) => h('input', Object.assign({ type: 'text', value: value || '', onchange: (e) => onchange(e.target.value.trim()) }, opts || {}));
  // options: [value, label] pairs or bare values; an entry {group, options} becomes an <optgroup>
  UI.select = (value, options, onchange, attrs) => {
    const opt = (o) => {
      if (o && !Array.isArray(o) && typeof o === 'object') return h('optgroup', { label: o.group }, o.options.map(opt));
      const [v, label] = Array.isArray(o) ? o : [o, o];
      return h('option', { value: v, selected: v === value }, label);
    };
    return h('select', Object.assign({ onchange: (e) => onchange(e.target.value) }, attrs || {}), options.map(opt));
  };
  // A list of regional packs as select options, one optgroup per region (MB.defaults.packGroups).
  // label(biome) words each option; the pack's own name by default.
  // Anything tied to a regional pack (auto-zone presets: item.biome), grouped as its pack is:
  // -> [{label, items}], items with no pack first under anyLabel, in the packs' display order.
  UI.groupByPack = (items, biomeOf, anyLabel) => {
    const packs = MB.doc.list('styleLibrary.biomes'), at = new Map();
    MB.defaults.packGroups(packs).forEach((g, gi) => g.packs.forEach((p, pi) => at.set(p.biome.id, [gi, pi, g.label])));
    const out = new Map();
    const key = (it) => { const b = biomeOf(it); return !b ? [-1, 0, anyLabel || 'Any regional pack'] : at.get(b) || [1e6, 0, 'Other']; };
    items.map((it, i) => [key(it), i, it]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[1] - b[1]).forEach(([k, , it]) => {
      if (!out.has(k[2])) out.set(k[2], []);
      out.get(k[2]).push(it);
    });
    return [...out].map(([label, its]) => ({ label, items: its }));
  };
  UI.packOptions = (packs, label) => MB.defaults.packGroups(packs).map((g) => ({ group: g.label, options: g.packs.map((p) => [p.biome.id, label ? label(p.biome) : p.biome.name]) }));
  UI.chip = (label, on, title, fn, extraClass) => h('button', { class: 'chip' + (on ? ' on' : '') + (extraClass ? ' ' + extraClass : ''), title, onclick: fn }, label);
  // A chip bound to a tool option: clicking sets T.opts[key] = value.
  UI.optChip = (label, key, value, title) => UI.chip(label, T.opts[key] === value, title, () => ((T.opts[key] = value), T.saveOpts()));
  // form pieces for the library and designer windows
  UI.row = (label, control, hint) => h('label', { class: 'lib-row' }, h('span', null, label), control, hint ? h('em', null, hint) : null);
  UI.section = (title, ...kids) => h('div', { class: 'lib-section' }, h('div', { class: 'lib-h' }, title), kids);
  UI.check = (label, on, fn, id) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!on, id: id || null, onchange: (e) => fn(e.target.checked) }), label);
  // a vocabulary word as shown: 'six-over-six' → 'six over six', '6over6' → '6 over 6'
  UI.pretty = (s) => s.replace(/-/g, ' ').replace(/(\d)over(\d)/, '$1 over $2');
  UI.swatch = (color) => h('i', { class: 'swatch', style: { background: color } });
  UI.snapChips = () => [
    UI.chip('Snap', T.opts.snap, 'Snap to nodes and paths (S)', () => ((T.opts.snap = !T.opts.snap), T.saveOpts())),
    UI.chip('15°', T.opts.snapAngle, 'Snap new segments to 15° angles', () => ((T.opts.snapAngle = !T.opts.snapAngle), T.saveOpts())),
    UI.chip('Grid', T.opts.snapGrid, 'Snap free points to the grid', () => ((T.opts.snapGrid = !T.opts.snapGrid), T.saveOpts())),
  ];
  UI.glyph = (inner) => h('i', { class: 'glyph', html: svg(inner, 15) });
  UI.modeChips = () => UI.group(UI.optChip([UI.glyph('<path d="M4 20L20 4"/>'), 'Straight'], 'roadMode', 'straight', 'Straight (1)'), UI.optChip([UI.glyph('<path d="M4 20C4 10 10 4 20 4"/>'), 'Curve'], 'roadMode', 'curve', 'Curved: start, direction, end (2)'));
  // A range slider bound to a tool option, with a live value label.
  UI.optSlider = function (label, key, min, max, step, fmt) {
    const out = h('span', { class: 'dim' }, fmt(T.opts[key]));
    const inp = h('input', { type: 'range', min, max, step, value: T.opts[key] });
    inp.addEventListener('input', () => {
      T.opts[key] = +inp.value;
      out.textContent = fmt(T.opts[key]);
      V.request();
    });
    inp.addEventListener('change', () => T.saveOpts());
    return h('label', { class: 'group slider' }, label, inp, out);
  };

  // ---- toasts and dialogs ------------------------------------------------------------------

  UI.toast = function (msg, kind) {
    const el = h('div', { class: 'toast ' + (kind || '') }, msg);
    $('toasts').append(el);
    setTimeout(() => el.classList.add('out'), 3200);
    setTimeout(() => el.remove(), 3700);
  };

  UI.modal = function ({ title, body, buttons, wide, escape }) {
    const box = h('div', { class: 'modal' + (wide ? ' wide' : '') }, h('div', { class: 'modal-title' }, title), h('div', { class: 'modal-body' }, body), h('div', { class: 'modal-buttons' }, buttons || []));
    const back = h('div', { class: 'modal-back' }, box);
    const api = {
      close() {
        back.remove();
        window.removeEventListener('keydown', onKey, true);
      },
    };
    function onKey(e) {
      // Only the topmost dialog closes on Esc: every open dialog hears the key (they all listen on
      // window), so a confirm over a designer must not take the designer down with it.
      // (Esc closes an open colour picker first, not the dialog under it)
      if (e.key === 'Escape' && $('modal-root').lastElementChild === back && !(MB.colourPicker && MB.colourPicker.isOpen()) && !(escape && escape())) api.close();
      e.stopPropagation(); // editor shortcuts stay off while a dialog is open
    }
    window.addEventListener('keydown', onKey, true);
    $('modal-root').append(back);
    const first = box.querySelector('input,button');
    if (first) first.focus();
    return api;
  };
  UI.modalOpen = () => $('modal-root').childElementCount > 0;
  // Is el (anything inside a dialog) in the topmost dialog? Dialog key handlers act only then.
  UI.isTopModal = function (el) {
    const back = el && el.closest ? el.closest('.modal-back') : null;
    return !!back && $('modal-root').lastElementChild === back;
  };
  // Ctrl/Cmd+Z undo, Ctrl+Y / Ctrl+Shift+Z redo, for windows that keep the editor's keys to
  // themselves. Leaves the keys alone while typing in a box (that undoes the typing). Returns true
  // when it handled the key; after() then runs so the window can redraw.
  UI.undoKeys = function (e, after) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
    const t = e.target;
    if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName || '') || t.isContentEditable)) return false;
    const k = (e.key || '').toLowerCase();
    if (k !== 'z' && k !== 'y') return false;
    e.preventDefault();
    if (k === 'y' || e.shiftKey) D.redo();
    else D.undo();
    if (after) after();
    return true;
  };

  // The window the three designers (building, vehicle, person) open in: a wide dialog with Undo,
  // Redo, a note, Place on the map and Done, a 3D preview pane (state.host3d), the keys while it
  // is the top dialog, and the preview rebuilt at most once a frame. Fills state.root, state.host3d,
  // state.modal and (once made) state.preview. o: {title, cls, note, placeId, undoId?, redoId?,
  //   afterHistory() (after Undo/Redo), place(), onKey(e) (else just the undo keys),
  //   canvas? + bindCanvas(canvas) -> unbind + drawCanvas() (a plan canvas, redrawn on resize),
  //   refresh() (rebuild the preview)}.
  // Returns {schedule(), cancel(), start(makePreview)}: start makes the preview with
  // makePreview(host) (a promise of it) once the window has drawn.
  UI.designerShell = function (state, o) {
    state.root = h('div', { class: 'designer ' + o.cls });
    state.host3d = h('div', { class: 'dz-preview' }, h('div', { class: 'dz-preview-hint' }, 'Drag to turn · scroll to zoom'));
    const unbind = o.canvas && o.bindCanvas ? o.bindCanvas(o.canvas) : null;
    const m = (state.modal = UI.modal({
      title: o.title,
      body: state.root,
      wide: true,
      escape: o.escape, // (true: Esc was the window's own, to let go of what is held)
      buttons: [
        h('button', { class: 'btn', id: o.undoId || null, title: 'Undo the last change (Ctrl+Z)', onclick: () => (D.undo(), o.afterHistory()) }, 'Undo'),
        h('button', { class: 'btn', id: o.redoId || null, title: 'Redo (Ctrl+Y)', onclick: () => (D.redo(), o.afterHistory()) }, 'Redo'),
        h('span', { class: 'dim grow' }, o.note),
        h('button', { class: 'btn', id: o.placeId, onclick: o.place }, 'Place on the map'),
        h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done'),
      ],
    }));
    // the dialog keeps the editor's keys off: only while this window is the top dialog
    const onKey = (e) => {
      if (!state.root || !state.root.isConnected || !UI.isTopModal(state.root)) return;
      if (o.onKey) o.onKey(e);
      else UI.undoKeys(e, o.afterHistory);
    };
    window.addEventListener('keydown', onKey, true);
    const ro = o.canvas && window.ResizeObserver ? new ResizeObserver(() => o.drawCanvas()) : null;
    if (ro) ro.observe(o.canvas);
    let frame = 0;
    const cancel = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    const closeModal = m.close;
    m.close = () => {
      closeModal();
      window.removeEventListener('keydown', onKey, true);
      if (unbind) unbind();
      cancel();
      if (ro) ro.disconnect();
      if (o.closed) o.closed(); if (state.preview) state.preview.dispose();
      state.preview = state.host3d = null;
      MB.view.request();
    };
    return {
      cancel,
      // drags, nudges and sliders ask for the 3D view through here
      schedule() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (state.root && state.root.isConnected) o.refresh();
        });
      },
      start(makePreview) {
        const host = state.host3d;
        makePreview(host).then((pv) => {
          if (state.host3d !== host) return pv.dispose(); // closed before it was ready
          state.preview = pv;
          o.refresh();
        }).catch((e) => host.append(h('div', { class: 'note warn' }, '3D view unavailable: ' + e.message)));
      },
    };
  };

  // Resolves to the chosen option's value, or null if dismissed.
  UI.confirm = function (title, message, options) {
    return new Promise((res) => {
      let done = false;
      const m = UI.modal({
        title,
        body: h('p', null, message),
        buttons: options.map((o) => h('button', { class: 'btn ' + (o.class || ''), onclick: () => finish(o.value) }, o.label)),
      });
      const close = m.close;
      function finish(v) {
        if (done) return;
        done = true;
        close();
        res(v);
      }
      m.close = () => finish(null);
    });
  };

  // ---- top bar -----------------------------------------------------------------------------

  // the designers share one button, so the bar fits
  function topbarParts() {
    const parts = UI.topbarExtras.map((fn) => fn()), own = parts.filter((e) => /^(designer|vehicle-designer|person-builder)-btn$/.test(e.id)); if (own.length < 2) return parts;
    const list = h('div', { class: 'drop-list', hidden: true }, own), btn = h('button', { class: 'btn', id: 'design-btn', title: 'Design your own buildings, vehicles and people', onclick: () => (list.hidden = !list.hidden) }, 'Design ▾'), drop = h('div', { class: 'drop' }, btn, list);
    list.addEventListener('click', () => (list.hidden = true));
    window.addEventListener('pointerdown', (e) => { if (!drop.contains(e.target)) list.hidden = true; }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { list.hidden = true; e.stopPropagation(); } }, true);
    parts.splice(parts.indexOf(own[0]), 0, drop); return parts.filter((e) => !own.includes(e));
  }
  function buildTopbar() {
    const name = h('input', {
      id: 'map-name', type: 'text', spellcheck: false, title: 'Map name',
      onchange: (e) => D.transact('Rename map', () => D.update('meta', null, { name: e.target.value.trim() || 'Untitled map' })),
      onkeydown: (e) => e.key === 'Enter' && e.target.blur(),
    });
    $('topbar').append(
      h('div', { class: 'brand' }, 'Map Builder'),
      name,
      h('button', { class: 'btn', onclick: UI.newMap, title: 'New map' }, 'New'),
      h('button', { class: 'btn', onclick: () => S.open(), title: 'Open a map: a .mappy, or an older .json (Ctrl+O)' }, 'Open'),
      h('button', { class: 'btn', id: 'save-btn', onclick: UI.save, title: 'Save (Ctrl+S)' }, 'Save'),
      h('button', { class: 'btn', onclick: () => UI.shareCopy(), title: 'Share copy: save a separate .mappy to give to someone, with everything the map needs in one file' }, 'Share'),
      h('span', { class: 'sep' }),
      h('button', { class: 'btn icon', id: 'undo-btn', html: icon('undo', 18), title: 'Undo (Ctrl+Z)', onclick: () => D.undo() }),
      h('button', { class: 'btn icon', id: 'redo-btn', html: icon('redo', 18), title: 'Redo (Ctrl+Shift+Z)', onclick: () => D.redo() }),
      h('span', { class: 'sep' }),
      ...topbarParts(),
      h('span', { class: 'grow' }),
      h('button', { id: 'save-status', class: 'status-pill', onclick: () => (S.state.status === 'needs-permission' || S.state.status === 'legacy') && UI.save() }),
      h('button', { class: 'btn icon', title: 'Keyboard shortcuts', onclick: UI.help }, '?')
    );
  }

  function refreshTopbar() {
    if (!D.world || !T.current) return;
    const name = $('map-name');
    if (document.activeElement !== name) name.value = D.world.meta.name;
    document.title = D.world.meta.name + ' — Map Builder';
    $('undo-btn').disabled = !D.canUndo();
    $('redo-btn').disabled = !D.canRedo();
    const st = S.state, pill = $('save-status');
    const time = st.savedAt ? ' · ' + st.savedAt.toLocaleTimeString() : '';
    const sum = st.summary, size = sum ? ' · ' + MB.mappy.sizeText(sum.bytes) : '';
    const text = {
      draft: S.hasFileAccess ? 'Not saved to a file yet (kept in this browser)' : 'Draft kept in this browser · Save downloads a copy',
      saved: 'Saved to ' + st.fileName + time + size,
      pending: 'Saving to ' + st.fileName + '…',
      saving: 'Saving to ' + st.fileName + '…',
      'needs-permission': 'Click to keep saving to ' + st.fileName,
      legacy: 'Opened ' + st.fileName + ' (older format) · click to save it as a .mappy',
      error: 'Could not save: ' + st.error,
    }[st.status];
    pill.textContent = text;
    pill.className = 'status-pill ' + st.status;
    pill.title = sum && st.status === 'saved' ? UI.contentsText(sum) : '';
    $('save-btn').textContent = st.handle && st.status !== 'legacy' ? 'Save as' : 'Save';
  }

  // What a .mappy holds, in words (mappy.js pack summary).
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  UI.contentsText = function (sum) {
    const bits = [MB.mappy.sizeText(sum.bytes), count(sum.cards || 0, 'real map'), count(sum.snapshots || 0, 'snapshot')];
    if (sum.pictures) bits.push(count(sum.pictures, 'picture'));
    if (sum.osmPieces) bits.push(count(sum.osmPieces, 'building piece'));
    let t = 'The file holds: ' + bits.join(', ');
    if (sum.left && sum.left.length) t += '. Left out: ' + sum.left.join(', ');
    if (sum.stillLoading) t += '. ' + count(sum.stillLoading, 'real map') + ' still downloading; packed on a later save';
    return t + '.';
  };

  UI.shareCopy = function () {
    const opt = (label, on, note) => {
      const box = h('input', { type: 'checkbox', checked: on });
      return { box, row: h('label', { class: 'check' }, box, h('span', null, label, note ? h('small', { class: 'note' }, ' ' + note) : null)) };
    };
    const cards = D.list(Ref.CARDS).length, snaps = D.list('snapshots').length;
    const imagery = opt('Real map pictures and street lines', true, cards ? '(' + count(cards, 'map') + '; left out, they download again when opened online)' : '(no real maps)');
    const pieces = opt('OpenStreetMap building pieces', true, '(fetched for importing buildings)');
    const shots = opt('Snapshots', false, snaps ? '(' + count(snaps, 'snapshot') + ', with pictures)' : '(none)');
    if (!cards) imagery.box.disabled = pieces.box.disabled = true;
    if (!snaps) shots.box.disabled = true;
    const go = async () => {
      m.close();
      const sum = await S.shareCopy({ refImagery: imagery.box.checked, refBuildings: pieces.box.checked, snapshots: shots.box.checked }).catch((e) => {
        UI.toast('Could not write the share copy: ' + ((e && e.message) || e), 'error');
        return null;
      });
      if (sum) UI.toast('Share copy saved' + (sum.fileName ? ' as ' + sum.fileName : '') + '. ' + UI.contentsText(sum));
    };
    const m = UI.modal({
      title: 'Share copy',
      body: h('div', null,
        h('p', null, 'Saves a separate .mappy with everything this map needs, to hand to someone. Your open file keeps saving as before.'),
        h('p', { class: 'note' }, 'Include:'), imagery.row, pieces.row, shots.row),
      buttons: [h('button', { class: 'btn', onclick: () => m.close() }, 'Cancel'), h('button', { class: 'btn primary', onclick: go }, S.hasFileAccess ? 'Save share copy…' : 'Download share copy')],
    });
  };

  UI.save = function () {
    if (S.state.status === 'needs-permission') return S.regrant();
    return S.saveAs();
  };

  UI.newMap = function () {
    const name = h('input', { type: 'text', value: 'Untitled map', class: 'grow' });
    const hasWork = D.list(R.NODES).length || D.list(Ref.CARDS).length;
    const warn = hasWork && !S.state.handle ? h('p', { class: 'warn' }, 'The current map has never been saved to a file. Starting a new map replaces it.') : null;
    const create = () => {
      m.close();
      S.newMap(name.value.trim() || 'Untitled map');
    };
    name.addEventListener('keydown', (e) => e.key === 'Enter' && create());
    const m = UI.modal({
      title: 'New map',
      body: h('div', null, h('div', { class: 'row' }, h('label', null, 'Name'), name), warn),
      buttons: [h('button', { class: 'btn', onclick: () => m.close() }, 'Cancel'), h('button', { class: 'btn primary', onclick: create }, 'Create')],
    });
    name.select();
  };

  UI.help = function () {
    const rows = [
      ...T.list.map((t) => [t.key.toUpperCase(), t.name]),
      ['1 / 2', 'Road and rail: straight / curve'], ['[ ]', 'Previous / next type, or smaller / larger brush'],
      ['S', 'Snapping on / off (hold Alt to ignore it once)'], ['H', 'Grid on / off'],
      ['Ctrl+Z', 'Undo'], ['Ctrl+Shift+Z', 'Redo'], ['Ctrl+S', 'Save'], ['Ctrl+O', 'Open'],
      ['Delete', 'Delete selection'], ['Enter', 'Finish the path or polygon being drawn'], ['Esc / right-click', 'Cancel the current action'],
      ['Wheel', 'Zoom'], ['Right or middle drag, Space+drag, arrows', 'Pan'], ['Home', 'Fit the whole map'],
    ];
    const m = UI.modal({
      title: 'Keyboard shortcuts',
      body: h('table', { class: 'keys' }, rows.map(([k, d]) => h('tr', null, h('td', null, h('kbd', null, k)), h('td', null, d)))),
      buttons: [h('button', { class: 'btn', onclick: () => { m.close(); UI.showStart(true); } }, 'Show the start panel'), h('button', { class: 'btn primary', onclick: () => m.close() }, 'Close')],
    });
  };

  // ---- tool bar and tool options -----------------------------------------------------------

  // The bar runs in the order a map is made: land first, then streets, lots, dressing; the
  // everyday editing tools and presenting sit at the end. A tool not listed goes last. A tab
  // gathers related tools behind one button: pressing it picks the tool last used in it, and
  // its tools show as a strip of smaller buttons just above the bar.
  const TABS = {
    land: { name: 'Land', tools: ['reference', 'terrain', 'water', 'generate'], icon: 'terrain', tip: 'Import a real place, shape the ground, water, generated land' },
    road: { name: 'Roads', tools: ['road', 'marking', 'footpath', 'rail', 'station'], icon: 'road', tip: 'Roads, markings, footpaths, rail and stations' },
    buildings: { name: 'Buildings', tools: ['building', 'civic', 'roadside'], icon: 'building', tip: 'Homes, shops, offices, civic buildings, rest areas' },
    outdoors: { name: 'Outdoors', tools: ['fence', 'greenery', 'trees', 'surface', 'golf', 'sports'], icon: 'greenery', tip: 'Fences and hedges, plants, trees, ground surfaces, golf, sports and play' },
    objects: { name: 'Objects', tools: ['objects', 'poi'], icon: 'objects', tip: 'Vehicles, people, imported models, points of interest' },
    capture: { name: 'Capture', tools: ['snapshot', 'unity18'], icon: 'snapshot', tip: 'Snapshots and the Unity 18 export' },
  };
  const BAR = [
    ['land', ['tab:land']],
    ['streets', ['tab:road', 'zone', 'tab:buildings']],
    ['detail', ['tab:outdoors', 'tab:objects', 'biome']],
    ['edit', ['select', 'bulldoze', 'measure']],
    ['present', ['tab:capture']],
  ];
  UI.TABS = TABS;
  UI.tabOf = (toolId) => Object.keys(TABS).find((k) => TABS[k].tools.includes(toolId)) || null;
  const lastInTab = {};
  try { Object.assign(lastInTab, JSON.parse(localStorage.getItem('mb.tabs') || '{}')); } catch (e) { /* none yet */ }
  // [section, tool] or [section, {tab}] in bar order
  UI.barOrder = function () {
    const out = [], seen = new Set();
    for (const [sec, ids] of BAR) for (const id of ids) {
      if (id.startsWith('tab:')) {
        const key = id.slice(4), tab = TABS[key];
        const tools = tab.tools.filter((t) => T.byId[t]);
        if (!tools.length) continue;
        tools.forEach((t) => seen.add(t));
        out.push([sec, { tab: key, tools }]);
      } else if (T.byId[id]) {
        seen.add(id);
        out.push([sec, T.byId[id]]);
      }
    }
    for (const t of T.list) if (!seen.has(t.id)) out.push(['other', t]);
    return out;
  };
  const toolLabel = (t) => t.short || t.name.split(' ')[0];
  // A press on a tool's button takes it up; one with a menu of its own (tool.menu, js/pick-menu.js) shows it as well, and
  // pressed again puts it away. The key takes the tool up without the menu.
  function press(id) {
    const t = T.byId[id], again = !!T.current && T.current.id === id;
    if (!again) T.set(id);
    if (t.menu) { if (again && t.menu.isOpen()) t.menu.close(); else t.menu.open(); }
  }
  function buildToolbar() {
    let lastGroup = null;
    for (const [sec, t] of UI.barOrder()) {
      if (lastGroup && sec !== lastGroup) $('toolbar').append(h('span', { class: 'tsep' }));
      lastGroup = sec;
      if (t.tab) {
        const tab = TABS[t.tab];
        const keys = t.tools.map((id) => T.byId[id].key.toUpperCase()).join(', ');
        $('toolbar').append(h('button', { class: 'tool tab', dataset: { tab: t.tab }, title: `${tab.tip} (${keys})`, html: svg(T.byId[tab.icon] ? T.byId[tab.icon].icon : T.byId[t.tools[0]].icon, 22) + `<span>${tab.name}</span><i class="tab-mark"></i>`, onclick: () => press(t.tools.includes(lastInTab[t.tab]) ? lastInTab[t.tab] : t.tools[0]) }));
      } else $('toolbar').append(h('button', { class: 'tool', dataset: { tool: t.id }, title: `${t.name} (${t.key.toUpperCase()})`, html: svg(t.icon, 22) + `<span>${toolLabel(t)}</span>`, onclick: () => press(t.id) }));
    }
  }

  function refreshToolbar() {
    if (!D.world || !T.current) return;
    const cur = T.current, tab = UI.tabOf(cur.id);
    for (const b of $('toolbar').children) b.classList.toggle('on', b.dataset.tool === cur.id || (!!tab && b.dataset.tab === tab));
    // the open tab's tools
    const strip = $('tabstrip');
    if (tab) {
      if (lastInTab[tab] !== cur.id) {
        lastInTab[tab] = cur.id;
        try { localStorage.setItem('mb.tabs', JSON.stringify(lastInTab)); } catch (e) { /* private mode */ }
      }
      strip.replaceChildren(h('span', { class: 'tabstrip-name' }, TABS[tab].name), ...TABS[tab].tools.filter((id) => T.byId[id]).map((id) => {
        const t = T.byId[id];
        return h('button', { class: 'subtool' + (id === cur.id ? ' on' : ''), dataset: { tool: id }, title: `${t.name} (${t.key.toUpperCase()})`, html: svg(t.icon, 18) + `<span>${toolLabel(t)}</span>`, onclick: () => press(id) });
      }));
    } else strip.replaceChildren();
    strip.hidden = !tab;
    const bar = $('subbar');
    bar.replaceChildren(...(cur.subbar ? cur.subbar() : []).filter(Boolean));
    bar.hidden = !bar.childElementCount;
    refreshHint();
  }

  // ---- layers ------------------------------------------------------------------------------

  // The layer list folds away behind its Layers button (closed to start with; remembered).
  let layersOpen = false;
  try { layersOpen = localStorage.getItem('mb.layers.open') === '1'; } catch (e) { /* private mode */ }
  UI.toggleLayers = function (open) {
    layersOpen = open == null ? !layersOpen : !!open;
    try { localStorage.setItem('mb.layers.open', layersOpen ? '1' : '0'); } catch (e) { /* private mode */ }
    refreshLayers();
  };
  function refreshLayers() {
    const el = $('layers');
    const hiddenCount = V.layers.filter((l) => !l.visible).length;
    el.classList.toggle('closed', !layersOpen);
    el.replaceChildren(h('button', { class: 'layers-toggle', title: layersOpen ? 'Hide the layer list' : 'Show the layer list', onclick: () => UI.toggleLayers() },
      h('span', { html: icon('eye', 16) }), h('span', { class: 'grow' }, 'Layers'), hiddenCount ? h('span', { class: 'dim' }, hiddenCount + ' hidden') : null, h('span', { class: 'caret' }, layersOpen ? '▾' : '▸')));
    if (!layersOpen) return;
    for (const l of V.layers.slice().reverse()) {
      el.append(h('div', { class: 'layer' + (l.visible ? '' : ' off') },
        h('button', { class: 'mini', title: l.visible ? 'Hide' : 'Show', html: icon(l.visible ? 'eye' : 'eyeOff', 16), onclick: () => setLayer(l, 'visible', !l.visible) }),
        h('span', { class: 'grow' }, l.name),
        l.locked === null ? null : h('button', { class: 'mini' + (l.locked ? ' on' : ''), title: l.locked ? 'Unlock' : 'Lock', html: icon(l.locked ? 'lock' : 'unlock', 16), onclick: () => setLayer(l, 'locked', !l.locked) })));
    }
  }
  function setLayer(l, key, val) {
    l[key] = val;
    try {
      localStorage.setItem('mb.layers', JSON.stringify(V.layers.map(({ id, visible, locked }) => ({ id, visible, locked }))));
    } catch (e) {}
    // Deselect anything on a layer that can no longer be edited.
    const keep = [...Sel.set].filter((k) => V.editable(K.byPath[k.slice(0, k.indexOf('|'))].layer));
    if (keep.length !== Sel.set.size) Sel.setAll(keep);
    refreshLayers();
    MB.bus.emit('layers');
  }
  UI.setLayer = (id, key, val) => setLayer(V.layer(id), key, val);
  function loadLayers() {
    try {
      for (const s of JSON.parse(localStorage.getItem('mb.layers') || '[]')) {
        const l = V.layer(s.id);
        if (l) {
          l.visible = s.visible;
          if (l.locked !== null) l.locked = !!s.locked;
        }
      }
    } catch (e) {}
  }

  // ---- inspector ---------------------------------------------------------------------------

  UI.inspectCard = function (c) {
    const r = Ref.res.get(c.id) || {};
    const upd = (label, patch) => D.transact(label, () => D.update(Ref.CARDS, c.id, patch));
    const opacity = h('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: c.opacity });
    opacity.addEventListener('input', () => {
      if (!D.inTx()) D.begin('Map opacity');
      D.update(Ref.CARDS, c.id, { opacity: +opacity.value });
      V.request();
    });
    opacity.addEventListener('change', () => D.inTx() && D.commit());
    const show = c.show || {};
    const check = (label, key) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: show[key] !== false, onchange: (e) => upd('Map display', { show: Object.assign({}, show, { [key]: e.target.checked }) }) }), label);
    const state = [
      r.progress || (r.rasterState === 'error' ? 'Tiles: ' + r.rasterError : r.rasterState === 'ready' ? 'Tiles ready' : 'Tiles loading…'),
      r.vectorState === 'error' ? 'Streets: ' + r.vectorError : r.vectorState === 'ready' ? 'Street lines ready' : 'Street lines loading…',
    ];
    return [
      UI.title('Real map'),
      UI.field('Name', UI.text(c.name, (v) => upd('Rename real map', { name: v || c.name }))),
      UI.field('Scale', UI.num(c.scale, { min: 0.02, max: 50, step: 0.05 }, (v) => v && upd('Scale real map', { scale: U.clamp(v, 0.02, 50) }))),
      UI.field('Rotation (°)', UI.num(c.rotation, { step: 1 }, (v) => upd('Rotate real map', { rotation: v || 0 }))),
      UI.field('Opacity', opacity),
      h('div', { class: 'checks' }, check('Map tiles', 'raster'), check('Street lines', 'vector')),
      UI.readout('Real size', `${U.fmtLen(c.wMeters)} × ${U.fmtLen(c.hMeters)}` + (Array.isArray(c.shape) && c.shape.length >= 3 ? ' · custom shape' : '')),
      UI.readout('Size on map', `${U.fmtLen(c.wMeters * c.scale)} × ${U.fmtLen(c.hMeters * c.scale)}`),
      UI.note(state.join(' · ')),
      ...UI.cardExtras.flatMap((fn) => fn(c)),
      ...stackSection(c),
      ...pieceSection(c),
      UI.actions([
        h('button', { class: 'btn', onclick: () => upd('Reset real map', { scale: 1, rotation: 0 }) }, 'Reset scale & rotation'),
        h('button', { class: 'btn', onclick: () => Ref.refetch(c) }, 'Re-fetch'),
        h('button', { class: 'btn danger', onclick: () => Ref.remove(c.id) }, 'Delete')]),
      UI.note('A guide to trace over: draw your streets on it with the Road tool. It is left out of exports.'),
    ];
  };

  // Where the card sits in the stack: the top card draws on top and wins where stamps overlap.
  function stackSection(c) {
    const list = D.list(Ref.CARDS);
    if (list.length < 2) return [];
    const pos = list.indexOf(c), n = list.length;
    const b = (label, where, off, title) => h('button', { class: 'btn', disabled: off, title, onclick: () => Ref.restack(c.id, where) }, label);
    return [
      UI.readout('Stack', pos === n - 1 ? 'Top of ' + n : pos === 0 ? 'Bottom of ' + n : `${n - pos} of ${n} from the top`),
      UI.actions([
        b('To top', 'top', pos === n - 1, 'Bring this map to the top of the stack'),
        b('Up', 'up', pos === n - 1, 'Up one place'),
        b('Down', 'down', pos === 0, 'Down one place'),
        b('To bottom', 'bottom', pos === 0, 'Send this map to the bottom of the stack')]),
      UI.note('Where maps overlap, the top one shows, and its hills win.'),
    ];
  }
  // Cutting a piece out of the card, to move and resize on its own.
  function pieceSection(c) {
    const tool = Ref.tool;
    const cutting = tool && tool.cut && tool.cut.id === c.id;
    const parent = c.pieceOf ? D.get(Ref.CARDS, c.pieceOf) : null;
    const pieces = (c.cutouts || []).map((k) => D.get(Ref.CARDS, k.id)).filter(Boolean);
    const out = [UI.title('Pieces')];
    if (parent) out.push(UI.readout('Cut from', parent.name));
    if (pieces.length) out.push(UI.readout('Holes for', pieces.map((p) => p.name).join(', ')));
    if (cutting) {
      out.push(
        UI.note('Click the corners of the piece on the map. Click the first corner again, double-click or press Enter to finish. Backspace takes the last corner back; Esc or right-click cancels.'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: tool.cutHole, onchange: (e) => (tool.cutHole = e.target.checked) }), 'Leave a hole in this map'),
        UI.actions([h('button', { class: 'btn', onclick: () => tool.endCut() }, 'Cancel cut')]));
    } else {
      out.push(
        UI.actions([h('button', { class: 'btn', disabled: !tool || MB.tools.current !== tool, title: 'Draw an outline over this map; that area becomes a map of its own', onclick: () => tool.startCut(c.id) }, 'Cut out a piece…')]),
        UI.note('The piece becomes a map of its own on top, in the same spot, so you can move it, scale it up or down and add its hills on its own. The hole means the original doesn\'t show through around a piece you shrink; when its hills go in, ground left uncovered in the hole is cleared for you to sculpt. Delete the piece and the map is whole again.'));
    }
    return out;
  }

  UI.inspectCardList = function () {
    const cards = D.list(Ref.CARDS).slice().reverse(); // top of the stack first
    return [
      UI.title('Real maps'),
      cards.length ? null : UI.note('Import a real place, then move, scale and turn it to fit.'),
      cards.length > 1 ? UI.note('Top of the stack first.') : null,
      ...cards.map((c) => h('div', { class: 'layer' + (c.hidden ? ' off' : '') },
        h('button', { class: 'mini', html: icon(c.hidden ? 'eyeOff' : 'eye', 16), onclick: () => D.transact('Show/hide real map', () => D.update(Ref.CARDS, c.id, { hidden: !c.hidden })) }),
        h('button', { class: 'link grow', onclick: () => Ref.select(c.id) }, c.name),
        h('span', { class: 'dim' }, '×' + c.scale))),
      UI.actions([h('button', { class: 'btn primary', onclick: Ref.openPicker }, '+ Import a real place…')]),
    ];
  };

  function inspectMap() {
    const m = D.world.meta, w = D.world, old = MB.shapeBake ? MB.shapeBake.old() : 0;
    const count = (label, n) => (n ? UI.readout(label, String(n)) : null);
    return [
      UI.title('Map'),
      UI.field('Kind', UI.select(m.kind, [['area', 'Single area'], ['region', 'Region of several towns']], (v) => D.transact('Change map kind', () => D.update('meta', null, { kind: v })))),
      UI.field('Traffic keeps', UI.select(R.driveSide(), [['right', 'Right (US, Europe)'], ['left', 'Left (Japan, UK)']], (v) => D.transact('Change driving side', () => D.update('meta', null, { driveSide: v === 'left' ? 'left' : null })))),
      R.driveSide() === 'left' ? UI.note('Lanes, one-side parking, stop lines, turn lanes and roundabouts all run the left-hand way, and cars are right-hand drive.') : null,
      UI.readout('Roads', w.roads.segments.length + ' segments · ' + U.fmtLen(R.totalLength())),
      count('Rail segments', w.rail.segments.length),
      count('Stations', w.rail.stations.length),
      count('Zones', w.zones.length),
      count('Lots', w.lots.length),
      count('Buildings', w.buildings.length),
      old ? UI.actions([h('button', { class: 'btn', id: 'map-redraw', title: 'Placed buildings keep the shape they were drawn with. Draw them all again with this version of the app: the same buildings, with the fixes made to walls, roofs, windows and doors since. Undo takes it back.', onclick: () => { const n = MB.buildings.redraw(); UI.toast(`${n} building${n === 1 ? '' : 's'} redrawn`); } }, "Redraw all buildings with today's version")]) : null,
      count('Greenery areas', w.greenery.length),
      count('Hand-placed trees', w.trees.length),
      count('Footpaths', w.footpaths.length),
      count('Fences & hedges', (w.fences || []).length),
      count('Placed objects', (w.objects || []).length),
      count('Surfaces', (w.surfaces || []).length),
      count('Sports and play pieces', (w.sports || []).length),
      count('Points of interest', w.pois.length),
      count('Real maps', w.referenceCards.length),
      UI.note('Units are meters; X is east, Y is north, and the origin is the map center.'),
    ];
  }

  // ---- start panel: what a new map shows until it has streets ------------------------------

  const startKey = () => 'mb.start.hidden.' + (D.world.meta.created || '') + '.' + D.world.meta.name;
  UI.startHidden = function () {
    try { return localStorage.getItem(startKey()) === '1'; } catch (e) { return false; }
  };
  UI.showStart = function (on) {
    UI.startForced = !!on; // asked for by hand: shown even once the map has streets
    try { if (on) localStorage.removeItem(startKey()); else localStorage.setItem(startKey(), '1'); } catch (e) { /* private mode */ }
    if (on && T.current.id !== 'select') T.set('select');
    refreshInspectorSoon();
  };
  UI.startPanel = function (force) {
    const w = D.world;
    if (!force && (UI.startHidden() || (w.roads.segments.length && !UI.startForced))) return null;
    const Tn = MB.terrain, cards = D.list(Ref.CARDS);
    const stamped = cards.some((c) => c.elevation), land = Tn && Tn.exists();
    const choice = (title, text, onclick, primary) => h('button', { class: 'start-choice' + (primary ? ' primary' : ''), onclick }, h('b', null, title), h('span', null, text));
    const step = (done, text) => h('li', { class: done ? 'done' : '' }, h('span', { class: 'tick' }, done ? '✓' : ''), text);
    return [
      UI.title('Start your map'),
      UI.note('Lay down the land first; streets and lots come after.'),
      h('div', { class: 'start-choices' },
        choice('Import a real place', 'Its streets to trace over, on their own or with the real hills and coastline.', () => { T.set('reference'); Ref.openPicker(); }, !cards.length),
        choice('Generate land', 'Coast, island, valley, lakes, rivers… made from a seed. Fills around imported hills too.', () => T.set('generate'), cards.length && !land),
        choice('Start flat and sculpt', 'Paint the ground yourself with the terrain brushes.', () => T.set('terrain'))),
      h('ol', { class: 'start-steps' },
        step(cards.length > 0, 'Import a real place, or make up the land'),
        step(cards.length > 0 && cards.some((c) => c.scale !== 1 || c.rotation !== 0 || c.x !== 0), 'Move and size it (Import tool)'),
        step(stamped, 'Add the hills'),
        step(land, 'Generate or sculpt the rest of the land'),
        step(false, 'Start the streets (Road tool)')),
      UI.actions([h('button', { class: 'btn', title: 'The ? button at the top brings it back', onclick: () => UI.showStart(false) }, 'Hide this')]),
    ];
  };

  function refreshInspector() {
    if (!D.world || !T.current) return;
    const el = $('inspector');
    const active = document.activeElement;
    if (active && el.contains(active) && (active.type === 'range' || active.type === 'color')) return; // don't rebuild under a drag
    let content = null;
    const items = Sel.items();
    if (items.length) {
      const paths = new Set(items.map((i) => i.path));
      if (paths.size === 1) content = K.byPath[items[0].path].inspect(items.map((i) => i.obj));
      if (!content) content = [UI.title(items.length + ' items selected'), UI.actions([UI.deleteBtn()])];
    } else if (T.current.inspector) content = T.current.inspector();
    if (!content) content = UI.startPanel() || inspectMap();
    el.replaceChildren(...content.filter(Boolean));
  }
  const refreshInspectorSoon = U.debounce(refreshInspector, 30);
  UI.refreshInspector = refreshInspectorSoon;

  // ---- status bar --------------------------------------------------------------------------

  function buildStatusbar() {
    $('statusbar').append(h('span', { id: 'st-pos' }), h('span', { id: 'st-zoom' }), h('span', { id: 'st-hint', class: 'grow' }), h('span', { id: 'st-attr' }));
  }
  function refreshStatus() {
    const m = V.mouse;
    $('st-pos').textContent = m.inside ? `X ${m.x.toFixed(1)} m   Y ${m.y.toFixed(1)} m` : 'X —   Y —';
    const z = V.cam.zoom;
    $('st-zoom').textContent = z >= 1 ? `1 m = ${z.toFixed(z < 10 ? 1 : 0)} px` : `1 px = ${(1 / z).toFixed(1)} m`;
  }
  function refreshHint() {
    if (!D.world || !T.current) return;
    $('st-hint').textContent = T.current.hint || '';
    $('st-attr').textContent = D.list(Ref.CARDS).length ? 'Map: © OpenStreetMap contributors' : '';
  }

  // ---- keyboard ----------------------------------------------------------------------------

  function onKey(e) {
    if (UI.modalOpen()) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === 's') {
      e.preventDefault();
      if (!S.state.handle || S.state.status === 'needs-permission' || S.state.status === 'legacy') UI.save();
      return;
    }
    if (mod && key === 'o') {
      e.preventDefault();
      S.open();
      return;
    }
    if (V.isTyping(e)) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (mod && key === 'z') {
      e.preventDefault();
      if (e.shiftKey) D.redo();
      else D.undo();
      return;
    }
    if (mod && key === 'y') {
      e.preventDefault();
      D.redo();
      return;
    }
    if (mod || e.altKey) return;
    if (MB.view3d && MB.view3d.wantsKeys(e)) return; // the 3D camera is being steered
    if (T.current.onKey && T.current.onKey(e)) {
      e.preventDefault();
      V.request();
      return;
    }
    const tool = T.list.find((t) => t.key === key);
    if (tool) return T.set(tool.id);
    if (key === 's') {
      T.opts.snap = !T.opts.snap;
      T.saveOpts();
      UI.toast('Snapping ' + (T.opts.snap ? 'on' : 'off'));
    } else if (key === 'h') setLayer(V.layer('grid'), 'visible', !V.layer('grid').visible);
    else if (key === 'home' || key === '0') V.fit();
    else if (key === 'arrowleft') V.panBy(-80, 0);
    else if (key === 'arrowright') V.panBy(80, 0);
    else if (key === 'arrowup') V.panBy(0, -80);
    else if (key === 'arrowdown') V.panBy(0, 80);
    else if (key === '=' || key === '+') V.zoomAt(V.w / 2, V.h / 2, 1.25);
    else if (key === '-') V.zoomAt(V.w / 2, V.h / 2, 0.8);
    else return;
    e.preventDefault();
  }

  // ---- wiring ------------------------------------------------------------------------------

  UI.init = function () {
    loadLayers();
    buildTopbar();
    buildToolbar();
    buildStatusbar();
    refreshLayers();
    window.addEventListener('keydown', onKey);
    D.on('change', () => {
      refreshTopbar();
      refreshInspectorSoon();
      refreshHint();
    });
    D.on('load', () => {
      if (T.current) refreshToolbar();
    });
    MB.bus.on('store', refreshTopbar);
    MB.bus.on('sel', refreshInspectorSoon);
    MB.bus.on('ref', refreshInspectorSoon);
    MB.bus.on('inspector-live', refreshInspectorSoon);
    MB.bus.on('tool', () => {
      refreshToolbar();
      refreshInspectorSoon();
    });
    MB.bus.on('hint', refreshHint);
    MB.bus.on('mouse', refreshStatus);
    MB.bus.on('view', refreshStatus);
    MB.bus.on('opened', () => V.fit());
  };
  UI.refresh = function () {
    refreshTopbar();
    refreshToolbar();
    refreshInspector();
    refreshStatus();
  };
})();
