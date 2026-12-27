// Person Builder: make people for the map, saved as reusable designs in world.personDesigns
// (data, posing and export in person-designs.js; the parts in person-kit.js). The window shows
// a live 3D turntable of the person; on the right you pick the body (man or woman), height and
// skin, then a piece for each slot (hair, facial hair, top, bottom, shoes) with the colours that
// piece is painted in. A design is placed with the Objects tool and goes into the export as a
// rigged model.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, PD = MB.personDesigns, T = MB.tools, ui = MB.ui;
  const h = U.h;
  const PATH = PD.PATH;
  const Pz = (MB.personDesigner = {});
  const r2 = U.r2, clone = U.clone;

  // draft: an unsaved copy while a slider is held
  const state = { id: null, root: null, modal: null, host3d: null, preview: null, draft: null, picking: false, keep: {}, openCategory: null, categoryPages: new Map() };
  const cur = () => (state.id ? PD.get(state.id) : null);
  const shown = () => state.draft || cur();
  const frameOf = (pd) => (pd.body && pd.body.frame) || 'man';

  // ---- edits ------------------------------------------------------------------------------------
  function upd(patch, label) {
    if (!cur()) return;
    D.transact(label || 'Edit person', () => D.update(PATH, state.id, patch));
    render();
  }
  function setPart(pd, slot, id, label) {
    const frame = frameOf(pd), piece = PD.piece(frame, slot, id);
    const patch = { parts: Object.assign({}, PD.fitParts(frame, pd.parts), { [slot]: id }) };
    if (piece && piece.defaultColor && pd.parts?.[slot] !== id) {
      patch.colors = Object.assign({}, pd.colors, { [slot]: piece.defaultColor });
      if (piece.defaultTrim) patch.colors[{top:'top2',outer:'outer2',bottom:'detail',shoes:'sole'}[slot]]=piece.defaultTrim;
    }
    upd(patch, label);
  }
  const seed = () => (Math.random() * 4294967296) >>> 0;

  function newDesign(frame, random) {
    const pd = PD.fresh(frame, random ? seed() : 0);
    const people = PD.list(), names = new Set(people.map(person => person.name));
    let number = people.length + 1;
    while (names.has('Person ' + number)) number++;
    pd.name = 'Person ' + number;
    D.transact('New person', () => D.add(PATH, pd));
    state.id = pd.id;
    state.picking = false;
    render();
  }
  function duplicateDesign(pd) {
    const c = Object.assign(clone(pd), { id: D.uid('pd', PATH), name: pd.name + ' copy' });
    D.transact('Duplicate person', () => D.add(PATH, c));
    state.id = c.id;
    render();
  }
  const usage = (id) => D.list(MB.objects.PATH).filter((o) => o.asset === PD.PREFIX + id);
  async function removeDesign(pd) {
    const used = usage(pd.id);
    if (used.length) {
      const ok = await ui.confirm('Delete person', `"${pd.name}" is placed ${used.length} time${used.length > 1 ? 's' : ''} on the map. Deleting it removes those too.`, [{ label: 'Cancel', value: null }, { label: 'Delete', value: true, class: 'danger' }]);
      if (!ok) return;
    }
    D.transact('Delete person', () => {
      for (const o of used) D.remove(MB.objects.PATH, o.id);
      D.remove(PATH, pd.id);
    });
    state.id = (PD.list()[0] || {}).id || null;
    render();
  }
  function randomize(pd, coloursOnly) {
    const keep = Object.assign({}, state.keep);
    if (coloursOnly) {
      upd({ colors: PD.randomColors(pd, seed(), keep) }, 'Random colours');
      return;
    }
    const next = PD.randomize(pd, seed(), keep);
    upd({ parts: next.parts, colors: next.colors, body: next.body }, 'Random person');
  }
  function place(pd) {
    T.opts.objectAsset = PD.PREFIX + pd.id;
    T.saveOpts();
    state.modal.close();
    T.set('objects');
    ui.toast(`Click the map to place "${pd.name}". [ and ] turn them.`);
  }
  function afterHistory() {
    if (!cur()) state.id = (PD.list()[0] || {}).id || null;
    render();
  }

  // ---- live 3D view -----------------------------------------------------------------------------
  // Sliders and the colour picker ask for the 3D view through here: at most one rebuild per frame.
  let shell = null; // the open window (MB.ui.designerShell)
  const schedulePreview = () => shell && shell.schedule();
  // rebuilt only when the person shown changed
  let previewKey = null, previewOn = null;
  function refreshPreview() {
    if (shell) shell.cancel();
    if (!state.preview) return;
    const pd = shown(), show = pd && !state.picking ? pd : null;
    const key = show ? JSON.stringify(show) : '';
    if (previewOn === state.preview && previewKey === key) return;
    previewOn = state.preview;
    previewKey = key;
    // the textured person when the kit has textures, else flat-coloured triangles
    const pv = state.preview, tm = show && pv.setObject && PD.textured ? PD.textured(show, pv.THREE, { onLoad: () => pv.redraw() }) : null;
    if (tm) pv.setObject(tm.mesh, tm);
    else pv.set(show ? (sinks) => PD.emit(show, sinks, { x: 0, y: 0, z: 0, ang: 0, s: 1, lod: 0 }) : null);
  }

  // ---- the panel on the right -------------------------------------------------------------------
  // a colour chip that opens the shared picker (colour-picker.js): the person recolours live while
  // it's open, and closing it is one undo step
  const KIND = { eyes: ['eyes'], skin: ['skin'], hair: ['hair'] };
  function colourPick(role, val, groups) {
    // colours other people on the map already wear for this kind of role (clothes match clothes)
    const kinds = KIND[role] || ['underwear', 'top', 'top2', 'detail', 'outer', 'bottom', 'socks', 'shoes', 'sole'];
    const onMap = () => PD.list().flatMap((d) => kinds.map((k) => (d.colors || {})[k]).filter(Boolean));
    const id = state.id;
    const preview = (hex) => {
      const base = cur();
      if (!base) return;
      state.draft = Object.assign(clone(base), { colors: Object.assign(PD.defaultColors(), base.colors || {}, { [role]: hex }) });
      schedulePreview();
    };
    return MB.colourPicker.chip({
      value: val, groups, onMap, title: (PD.ROLE_NAMES[role] || role) + ' colour',
      onInput: preview,
      // (the colour can arrive just after a click elsewhere: it goes to the person it was picked
      // for, even if that click chose another one)
      onChange: (hex) => {
        state.draft = null;
        const pd = PD.get(id);
        if (!pd) return render();
        D.transact(PD.ROLE_NAMES[role] + ' colour', () => D.update(PATH, id, { colors: Object.assign(PD.defaultColors(), pd.colors || {}, { [role]: hex }) }));
        render();
      },
      onCancel: () => { if (state.draft) { state.draft = null; refreshPreview(); } },
    });
  }
  const groupsFor = (role) => role === 'eyes' ? [['Iris', PD.EYES]] : role === 'skin' ? [['Skin', PD.SKIN]] : role === 'hair' ? [['Natural', PD.HAIR], ['Dyed', PD.HAIR_DYED]] : [['Colours', PD.CLOTH]];
  const lockBox = (key, tip) => h('label', { class: 'pd-lock', title: tip || 'Keep this when you press Randomise' },
    h('input', { type: 'checkbox', checked: !!state.keep[key], onchange: (e) => { state.keep[key] = e.target.checked; } }), 'keep');

  function heightRow(pd) {
    const F = PD.frame(frameOf(pd)), val = PD.heightOf(pd);
    const mn = r2(F.height * 0.8), mx = r2(F.height * 1.18);
    const box = h('input', { type: 'number', class: 'vd-num', min: mn, max: mx, step: 0.01, value: r2(val) });
    const range = h('input', { type: 'range', min: mn, max: mx, step: 0.01, value: val });
    range.addEventListener('input', () => {
      state.draft = Object.assign(clone(cur()), { body: Object.assign({}, cur().body, { height: +range.value }) });
      box.value = r2(+range.value);
      schedulePreview();
    });
    range.addEventListener('change', () => {
      const draft = state.draft;
      state.draft = null;
      if (draft) upd({ body: draft.body }, 'Height');
    });
    box.addEventListener('change', () => box.value !== '' && upd({ body: Object.assign({}, cur().body, { height: U.clamp(+box.value, mn, mx) }) }, 'Height'));
    return h('label', { class: 'vd-row', title: 'Top of the head, without hair' }, h('span', null, 'Height (m)'), h('span', { class: 'vd-slide' }, range, box));
  }
  // a -1..1 body slider (muscle, breasts): live preview while dragging, one undo step on release
  function sliderRow(pd, key, label) {
    const val = +(pd.body && pd.body[key]) || 0;
    const range = h('input', { type: 'range', min: -1, max: 1, step: 0.05, value: val });
    const show = h('span', { class: 'dim pd-val' }, (val > 0 ? '+' : '') + Math.round(val * 100) + '%');
    const set = (v) => Object.assign({}, cur().body, { [key]: r2(v) });
    range.addEventListener('input', () => {
      state.draft = Object.assign(clone(cur()), { body: set(+range.value) });
      show.textContent = (+range.value > 0 ? '+' : '') + Math.round(+range.value * 100) + '%';
      schedulePreview();
    });
    range.addEventListener('change', () => { state.draft = null; upd({ body: set(+range.value) }, label); });
    range.addEventListener('dblclick', () => { state.draft = null; upd({ body: set(0) }, label); });
    const tips = { weight: 'Thinner (left) to heavier (right). Double-click to reset.', muscle: 'Slim (left) to muscular (right). Double-click to reset.', breasts: 'Smaller (left) to larger (right). Double-click to reset.' };
    return h('label', { class: 'vd-row', title: tips[key] || '' }, h('span', null, label), h('span', { class: 'vd-slide' }, range, show));
  }
  // a face (js/person-faces.js) for this body: its shape and its own skin; choosing one also sets the
  // skin colour that shows its skin as it is (the colour can still be changed after)
  function faceRow(pd) {
    const faces = PD.faces(frameOf(pd));
    if (!faces.length) return null;
    const now = PD.faceOf(pd);
    const pick = (f) => {
      const body = Object.assign({}, cur().body);
      if (f) body.face = f.id; else delete body.face;
      const patch = { body };
      if (f && f.color) patch.colors = Object.assign({}, cur().colors || {}, { skin: f.color });
      upd(patch, f ? 'Face: ' + f.name : 'Face: original');
    };
    return h('div', { class: 'vd-row' }, h('span', null, 'Face'), h('span', { class: 'vd-styles' },
      ui.chip('Original', !now, 'The body’s own face', () => now && pick(null)),
      ...faces.map((f) => ui.chip(f.name, !!now && now.id === f.id, 'Use the ' + f.name + ' face and its skin', () => (!now || now.id !== f.id) && pick(f)))));
  }
  function setMakeHumanTarget(pd, asset, amount) {
    const makeHumanTargets = { ...pd.body.makeHumanTargets };
    if (amount) {
      if (asset.slot === 'viseme') for (const existing of PD.makeHumanCatalog()) {
        if (existing.slot === 'viseme') delete makeHumanTargets[existing.id];
      }
      makeHumanTargets[asset.id] = amount;
    } else delete makeHumanTargets[asset.id];
    upd({ body: { ...pd.body, makeHumanTargets } }, asset.name);
  }

  const assetCatalog = PD.makeHumanCatalog();
  const assetById = new Map(assetCatalog.map(asset => [asset.id, asset]));
  const categoryLabels = new Map([...PD.SLOTS,
    ['top', 'Tops'], ['outer', 'Jackets'], ['pants', 'Pants'], ['skirts', 'Skirts'], ['dresses', 'Dresses'],
    ['outfit', 'Outfits'], ['hat', 'Hats'], ['mask', 'Masks'], ['ring', 'Rings'], ['skinMaterial', 'Skin materials'],
    ['pose', 'Pose'], ['target', 'Body and face shapes'], ['faceunit', 'Facial expressions'], ['viseme', 'Visemes'],
  ]);

  function categoryOf(item) {
    const asset = assetById.get(item.baseAsset) || item;
    const pack = asset.attribution?.pack || '';
    if (asset.slot === 'bottom') return /^skirts\d/.test(pack) || /\bskirt\b/i.test(asset.name) ? 'skirts' : 'pants';
    if ((asset.slot === 'top' || asset.slot === 'outfit') &&
        (/^dress\d/.test(pack) || /\b(dress|gown)\b/i.test(asset.name))) return 'dresses';
    return asset.slot;
  }

  function personCategories(frame) {
    const groups = new Map();
    const add = item => {
      const category = categoryOf(item);
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(item);
    };
    for (const [slot] of PD.SLOTS) {
      for (const piece of PD.pieces(frame, slot)) if (!piece.community) add(piece);
    }
    for (const asset of assetCatalog) if (asset.frames.includes(frame)) add(asset);
    return groups;
  }

  function setSkin(pd, asset) {
    const body = { ...pd.body };
    if (asset) body.skinMaterial = asset.id;
    else delete body.skinMaterial;
    upd(asset ? { body, colors: { ...pd.colors, skin: asset.defaultColor } } : { body }, 'Skin material');
  }

  const pendingSelections = new Map();
  async function chooseInCategory(pd, category, item, worn, control) {
    if (category === 'pose') return upd({ pose: !item || worn ? 'stand' : item.id }, 'Pose');
    if (category === 'skinMaterial') return setSkin(pd, worn ? null : item);
    const key = item?.target ? (item.slot === 'viseme' ? 'viseme' : item.id) : item?.slot || worn.slot;
    pendingSelections.delete(key);
    if (!item || worn) {
      if (item?.target) return setMakeHumanTarget(pd, item, 0);
      return setPart(pd, key, null, categoryLabels.get(category));
    }
    if (!item.target && PD.piece(frameOf(pd), item.slot, item.id)) {
      return setPart(pd, item.slot, item.id, categoryLabels.get(category));
    }
    const request = {};
    pendingSelections.set(key, request);
    control.disabled = true;
    control.setAttribute('aria-busy', 'true');
    try {
      await PD.loadMakeHumanAsset(item.id);
      const current = cur();
      if (pendingSelections.get(key) !== request || current?.id !== pd.id || frameOf(current) !== frameOf(pd)) return;
      if (item.target) setMakeHumanTarget(current, item, 1);
      else setPart(current, item.slot, item.id, categoryLabels.get(category));
    } catch (error) {
      if (pendingSelections.get(key) === request) {
        ui.toast(error.message);
        render();
      }
    } finally {
      if (pendingSelections.get(key) === request) pendingSelections.delete(key);
      control.disabled = false;
      control.removeAttribute('aria-busy');
    }
  }

  function categoryBrowser(pd, category, label, entries, active) {
    const stateForCategory = state.categoryPages.get(category) || { query: '', limit: 24 };
    state.categoryPages.set(category, stateForCategory);
    const results = h('div', { class: 'pd-mh-grid' });
    const more = h('button', { class: 'btn small pd-mh-more', onclick: () => { stateForCategory.limit += 24; show(); } }, 'Show more');
    function show() {
      const query = stateForCategory.query.trim().toLowerCase();
      const shown = entries.filter(item => [item.name, item.attribution?.author, item.attribution?.pack]
        .some(value => value?.toLowerCase().includes(query)));
      more.hidden = shown.length <= stateForCategory.limit;
      results.replaceChildren(...shown.slice(0, stateForCategory.limit).map(item => {
        const worn = active(item), credit = item.attribution;
        return h('div', { class: 'pd-mh-card' }, h('button', {
          class: 'btn' + (worn ? ' on' : ''), 'aria-pressed': String(worn), 'data-asset-id': item.id,
          'data-mh-id': credit ? item.id : null,
          onclick: event => chooseInCategory(pd, category, item, worn, event.currentTarget),
        }, item.thumbnail ? h('img', { src: item.thumbnail, alt: '', loading: 'lazy', width: 68, height: 68 }) : null,
        h('span', null, item.name)),
        item.target && worn ? h('input', { type: 'range', min: 0, max: 1, step: .05, value: pd.body.makeHumanTargets[item.id],
          'aria-label': item.name + ' intensity', onchange: event => setMakeHumanTarget(pd, item, +event.target.value) }) : null,
        credit?.source ? h('a', { href: credit.source, target: '_blank', rel: 'noopener noreferrer' }, credit.author + ' · ' + credit.license) : null);
      }));
      if (!shown.length) results.append(ui.note(`No matches in ${label.toLowerCase()}.`));
    }
    const search = h('input', { type: 'search', value: stateForCategory.query, placeholder: `Search ${label.toLowerCase()}`,
      'aria-label': `Search ${label.toLowerCase()}`, oninput: event => {
        stateForCategory.query = event.target.value;
        stateForCategory.limit = 24;
        show();
      } });
    show();
    return h('div', { class: 'pd-category-browser' }, search, results, more,
      category === 'hair' && assetCatalog.some(asset => asset.slot === 'hair') ? h('div', { class: 'note' }, h('a', {
        href: 'assets/people/makehuman/haireditor-source.zip', download: 'haireditor.zip',
      }, 'Download editable Hair Editor templates')) : null);
  }

  function categoryRow({ pd, categories, parts, worn }, category, presets) {
    const entries = categories.get(category) || [];
    if (!entries.length && !presets) return null;
    const label = categoryLabels.get(category);
    const active = item => item.target ? (pd.body?.makeHumanTargets?.[item.id] || 0) > 0
      : (category === 'pose' ? pd.pose : category === 'skinMaterial' ? pd.body?.skinMaterial : parts[item.slot]) === item.id;
    const selected = entries.filter(active), current = selected[0];
    const shape = entries.some(item => item.target);
    const lock = entries.some(item => item.slot === category && ['hair', 'facialHair', 'top', 'outer', 'socks', 'shoes'].includes(category))
      ? category : category === 'pants' || category === 'skirts' ? 'bottom' : null;
    const open = state.openCategory === category;
    const browse = h('button', { class: 'btn small pd-category-toggle', 'aria-label': `Browse ${label.toLowerCase()}`,
      'aria-controls': `pd-category-${category}`, 'aria-expanded': String(open), onclick: () => {
        state.openCategory = open ? null : category;
        render();
        state.root.querySelector(`[data-category="${category}"] .pd-category-toggle`)?.focus({ preventScroll: true });
      } }, open ? 'Close' : 'Browse');
    const change = (item, control) => {
      if (!item && !current && category !== 'pose' && category !== 'skinMaterial') return;
      chooseInCategory(pd, category, item, item ? false : current, control);
    };
    const none = category === 'pose' ? 'Stand' : category === 'skinMaterial' ? 'Default' : category === 'hair' ? 'None (bald)' : 'None';
    const options = [null, ...entries];
    const at = current ? options.indexOf(current) : 0;
    const step = direction => event => change(options[(at + direction + options.length) % options.length], event.currentTarget);
    const select = shape ? null : ui.select(current?.id || '',
      [['', none], ...entries.map(item => [item.id, item.name + (item.native === false ? ' (fitted)' : '')])],
      value => change(entries.find(item => item.id === value), select), { 'aria-label': label });
    const picker = shape ? h('span', { class: 'dim' }, selected.length ? `${selected.length} selected` : 'None')
      : h('span', { class: 'pd-pick' },
        h('button', { class: 'btn small', title: `Previous ${label.toLowerCase()}`, onclick: step(-1) }, '‹'),
        select,
        h('button', { class: 'btn small', title: `Next ${label.toLowerCase()}`, onclick: step(1) }, '›'));
    const piece = current && PD.piece(frameOf(pd), current.slot, current.id);
    const roles = piece ? PD.pieceRoles(frameOf(pd), piece.slot, piece.id).filter(role => role !== 'hair') : [];
    const colors = Object.assign(PD.defaultColors(), pd.colors || {});
    const covered = piece && !worn.some(({ slot, piece: activePiece }) => slot === piece.slot && activePiece.id === piece.id);
    return h('div', { class: 'pd-slot pd-category', 'data-category': category },
      h('div', { class: 'vd-row pd-category-heading' }, h('span', null, label), picker, browse, lock ? lockBox(lock) : null),
      presets,
      covered ? h('div', { class: 'note' }, 'Covered by another piece.') : null,
      ...roles.map(role => h('div', { class: 'vd-row pd-sub' }, h('span', null, PD.ROLE_NAMES[role] || label),
        colourPick(role, colors[role] || piece.defaultColor, groupsFor(role)))),
      open ? h('div', { id: `pd-category-${category}` }, categoryBrowser(pd, category, label, entries, active)) : null);
  }

  function categoryRows(wardrobe, categories) {
    return categories.map(category => categoryRow(wardrobe, category));
  }

  function outfitPresets(pd) {
    const frame = frameOf(pd);
    return h('div', { class: 'vd-actions' },
        frame === 'man' ? h('button', { class: 'btn pd-outfit', onclick: () => {
          upd({parts: {...pd.parts, outfit:null, top:'harbourtee', outer:null, bottom:'chinoshorts'}, colors: {...pd.colors, top:'#eee9df', bottom:'#be9664'}}, 'Wear Harbour outfit');
        } }, 'Harbour outfit') : null,
        h('button', { class: 'btn pd-outfit pd-city', onclick: () => {
          const woman = frame === 'woman', fabric = woman ? '#69676c' : '#263c58';
          const parts = {top:woman ? 'oxfordblouse' : 'oxfordshirt', outer:'cityblazer', bottom:'citytrousers'};
          const colors = {top:woman ? '#f2f1ef' : '#f1f3f6', top2:'#e6e5ea', outer:fabric, outer2:'#49474c', bottom:fabric};
          upd({parts: {...pd.parts, outfit:null, ...parts}, colors: {...pd.colors, ...colors}}, 'Wear City suit');
        } }, 'City suit'),
        h('button', { class: 'btn pd-captain', onclick: () => {
          upd({parts: {...pd.parts, outfit:null, top:'captainarmor', outer:null, bottom:'captainpants', shoes:'boots'},
            colors: {...pd.colors, top:'#808080', bottom:'#808080', shoes:'#233249', sole:'#171b22'}}, 'Wear Captain outfit');
        } }, 'Captain'),
        h('button', { class: 'btn pd-tracksuit', onclick: () => {
          upd({parts: {...pd.parts, outfit:null, top:'trackzip', outer:null, bottom:'trackpants', shoes:'shoes'},
            colors: {...pd.colors, top:'#214374', top2:'#f6f4ee', bottom:'#214374', detail:'#f6f4ee', shoes:'#e7e7e3', sole:'#393b40'}}, 'Wear tracksuit');
        } }, 'Tracksuit'),
        h('button', { class: 'btn pd-police', onclick: () => {
          upd({parts: {...pd.parts, outfit:null, top:'dutyshirt', outer:null, bottom:'dutypants', shoes:'wheatboot', socks:null},
            colors: {...pd.colors, top:'#314665', top2:'#e4bb65', bottom:'#22344e', detail:'#be9956', shoes:'#2b2c30', sole:'#19191c'}}, 'Wear police uniform');
        } }, 'Police'),
        h('button', { class: 'btn pd-chef', onclick: () => {
          upd({parts: {...pd.parts, outfit:null, top:'cheftunic', outer:'cookapron', bottom:'citytrousers', shoes:'shoes', socks:null},
            colors: {...pd.colors, top:'#edece4', top2:'#262c33', outer:'#354869', outer2:'#d6bb8a', bottom:'#292831', shoes:'#29272a', sole:'#1d1c20'}}, 'Wear chef uniform');
        } }, 'Chef'));
  }

  function panel(pd) {
    const frame = frameOf(pd), c = Object.assign(PD.defaultColors(), pd.colors || {});
    const m = PD.build(pd), categories = personCategories(frame);
    const wardrobe = { pd, categories, parts: PD.fitParts(frame, pd.parts), worn: PD.chosen(pd, 0) };
    return [
      h('div', { class: 'vd-sec' }, 'Body'),
      h('div', { class: 'vd-styles' }, PD.FRAMES().map(([f, name]) => ui.chip(name, frame === f, 'Use the ' + name.toLowerCase() + '’s body. Pieces the other body has are swapped for this one’s.', () => frame !== f && upd(PD.withFrame(pd, f), 'Body: ' + name.toLowerCase())))),
      heightRow(pd),
      ...PD.SLIDERS.filter(([, , fr]) => fr.includes(frame)).map(([k, label]) => sliderRow(pd, k, label)),
      faceRow(pd),
      h('div', { class: 'vd-row' }, h('span', null, ''), lockBox('build', 'Keep the sliders when you press Randomise')),
      h('div', { class: 'vd-row' }, h('span', null, 'Skin'), colourPick('skin', c.skin, groupsFor('skin')), lockBox('skin')),
      h('div', { class: 'vd-row' }, h('span', null, 'Eye colour'), colourPick('eyes', c.eyes, groupsFor('eyes'))),
      h('div', { class: 'vd-row' }, h('span', null, 'Hair colour'), colourPick('hair', c.hair, groupsFor('hair')), lockBox('hairColor', 'Keep this hair colour when you press Randomise')),
      h('div', { class: 'vd-row' }, h('span', null, 'Underwear'), colourPick('underwear', c.underwear, groupsFor('underwear')), lockBox('underwear')),
      categoryRow(wardrobe, 'skinMaterial'),
      categoryRow(wardrobe, 'bodyProxy'),
      h('div', { class: 'vd-sec' }, 'Hair'),
      ...categoryRows(wardrobe, ['hair', 'facialHair', 'fur']),
      h('div', { class: 'vd-sec' }, 'Clothes'),
      ...categoryRows(wardrobe, ['top', 'outer', 'pants', 'skirts', 'dresses', 'underlayer', 'socks', 'shoes']),
      categoryRow(wardrobe, 'outfit', outfitPresets(pd)),
      h('div', { class: 'vd-sec' }, 'Accessories'),
      ...categoryRows(wardrobe, ['hat', 'glasses', 'mask', 'handwear', 'equipment', 'horns', 'wings', 'tail']),
      h('div', { class: 'vd-sec' }, 'Jewelry'),
      ...categoryRows(wardrobe, ['earrings', 'earLeft', 'earRight', 'piercing', 'neckwear', 'ring', 'wristwear']),
      h('div', { class: 'vd-sec' }, 'Face and body details'),
      ...categoryRows(wardrobe, ['brows', 'lashes', 'eyeMesh', 'teeth', 'tongue', 'nails']),
      h('div', { class: 'vd-sec' }, 'Pose and shape'),
      ...categoryRows(wardrobe, ['pose', 'target', 'faceunit', 'viseme']),
      h('div', { class: 'vd-sec' }, 'Randomise'),
      h('div', { class: 'vd-actions' },
        h('button', { class: 'btn', title: 'A new random build, hair and colours (ticked “keep” boxes stay)', onclick: () => randomize(cur()) }, 'Random person'),
        h('button', { class: 'btn', title: 'New colours only', onclick: () => randomize(cur(), true) }, 'Random colours')),
      m ? ui.note(m.count.toLocaleString() + ' triangles · ' + r2(m.box[4]) + ' m tall with hair. Placed people stand in this pose; they are exported as rigged models.') : null,
    ];
  }

  function picker() {
    return h('div', { class: 'dz-work' },
      h('div', { class: 'vd-sec' }, 'Start a person'),
      ui.note('Pick a body, then change the hair, clothes and colours on the right. Random gives you a whole person to start from.'),
      h('div', { class: 'vd-pick' },
        PD.FRAMES().map(([f, name]) => [
          h('button', { class: 'vd-card', onclick: () => newDesign(f, false) }, h('b', null, name), h('span', { class: 'dim' }, 'In underwear')),
          h('button', { class: 'vd-card', onclick: () => newDesign(f, true) }, h('b', null, 'Random ' + name.toLowerCase()), h('span', { class: 'dim' }, 'Random build, hair and colours'))])),
      PD.list().length ? h('div', null, h('button', { class: 'btn', onclick: () => ((state.picking = false), render()) }, 'Cancel')) : null);
  }
  function render() {
    if (!state.root || !state.root.isConnected) return;
    const items = PD.list();
    const pd = items.find((i) => i.id === state.id) || items[0] || null;
    state.id = pd ? pd.id : null;
    if (!pd) state.picking = true;
    const top = (state.root.querySelector('.dz-settings') || {}).scrollTop || 0;
    const work = state.picking ? picker() : h('div', { class: 'dz-work' },
      h('div', { class: 'lib-head' },
        ui.text(pd.name, (v) => v && upd({ name: v }, 'Rename person'), { class: 'lib-name', spellcheck: false }),
        h('button', { class: 'btn small', onclick: () => duplicateDesign(pd) }, 'Duplicate'),
        h('button', { class: 'btn small danger', onclick: () => removeDesign(pd) }, 'Delete')),
      h('div', { class: 'dz-split' }, h('div', { class: 'dz-pane' }, state.host3d)));
    state.root.replaceChildren(h('div', { class: 'lib-main' },
      h('div', { class: 'lib-list' },
        items.map((i) => h('button', { class: 'lib-item' + (pd && i.id === pd.id && !state.picking ? ' on' : ''), onclick: () => { state.id = i.id; state.picking = false; render(); } }, i.name)),
        h('button', { class: 'btn small', onclick: () => ((state.picking = true), render()) }, '+ New person')),
      work,
      pd && !state.picking ? h('div', { class: 'dz-settings' }, panel(pd)) : null));
    const st = state.root.querySelector('.dz-settings');
    if (st) st.scrollTop = top;
    const placeBtn = document.getElementById('pd-place');
    if (placeBtn) placeBtn.disabled = !pd || state.picking;
    refreshPreview();
  }

  Pz.open = function (id) {
    if (!PD.ready()) return ui.toast('The person kit (js/person-kit.js) did not load.');
    if (state.root && state.root.isConnected) { if (id) { state.id = id; state.picking = false; render(); } return; }
    if (id && PD.get(id)) state.id = id;
    const first = cur() || PD.list()[0];
    state.id = first ? first.id : null;
    state.picking = !first;
    state.draft = state.preview = null;
    previewKey = previewOn = null;
    // (Ctrl+Z / Ctrl+Y undo and redo while it is the top dialog, not while typing in a box)
    shell = ui.designerShell(state, {
      title: 'Person Builder', cls: 'person-designer', placeId: 'pd-place',
      note: 'People are saved with the map. Changes show on every placed copy and go into the export.',
      afterHistory, place: () => cur() && place(cur()), refresh: refreshPreview,
    });
    render();
    shell.start((host) => MB.view3d.vehiclePreview(host, { minRadius: 0.55, pitch: 0.12, yaw: 0.5 }));
  };
  Pz.state = state;

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'person-builder-btn', title: 'Make people for the map: body, build, hair and colours', onclick: () => Pz.open() }, 'Person Builder'));
})();
