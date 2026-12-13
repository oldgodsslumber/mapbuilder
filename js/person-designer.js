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
  const state = { id: null, root: null, modal: null, host3d: null, preview: null, draft: null, picking: false, keep: {} };
  const cur = () => (state.id ? PD.get(state.id) : null);
  const shown = () => state.draft || cur();
  const frameOf = (pd) => (pd.body && pd.body.frame) || 'man';

  // ---- edits ------------------------------------------------------------------------------------
  function upd(patch, label) {
    if (!cur()) return;
    D.transact(label || 'Edit person', () => D.update(PATH, state.id, patch));
    render();
  }
  const setPart = (pd, slot, id, label) => upd({ parts: Object.assign({}, PD.fitParts(frameOf(pd), pd.parts), { [slot]: id }) }, label);
  const seed = () => (Math.random() * 4294967296) >>> 0;

  function newDesign(frame, random) {
    const pd = PD.fresh(frame, random ? seed() : 0);
    if (random) pd.name = 'Person ' + (PD.list().length + 1);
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
  let previewFrame = 0;
  function schedulePreview() {
    if (previewFrame) return;
    previewFrame = requestAnimationFrame(() => {
      previewFrame = 0;
      if (state.root && state.root.isConnected) refreshPreview();
    });
  }
  // rebuilt only when the person shown changed
  let previewKey = null, previewOn = null;
  function refreshPreview() {
    if (previewFrame) (cancelAnimationFrame(previewFrame), (previewFrame = 0));
    if (!state.preview) return;
    const pd = shown(), show = pd && !state.picking ? pd : null;
    const key = show ? JSON.stringify(show) : '';
    if (previewOn === state.preview && previewKey === key) return;
    previewOn = state.preview;
    previewKey = key;
    state.preview.set(show ? (sinks) => PD.emit(show, sinks, { x: 0, y: 0, z: 0, ang: 0, s: 1, lod: 0 }) : null);
  }

  // ---- the panel on the right -------------------------------------------------------------------
  // a colour chip that opens the shared picker (colour-picker.js): the person recolours live while
  // it's open, and closing it is one undo step
  const KIND = { skin: ['skin'], hair: ['hair'] };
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
  const groupsFor = (role) => role === 'skin' ? [['Skin', PD.SKIN]] : role === 'hair' ? [['Natural', PD.HAIR], ['Dyed', PD.HAIR_DYED]] : [['Colours', PD.CLOTH]];
  const lockBox = (key, tip) => h('label', { class: 'pd-lock', title: tip || 'Keep this when you press Randomise' },
    h('input', { type: 'checkbox', checked: !!state.keep[key], onchange: (e) => { state.keep[key] = e.target.checked; } }), 'keep');

  // < name > arrows plus a dropdown for one slot
  function slotRow(pd, slot, label) {
    const frame = frameOf(pd), list = PD.pieces(frame, slot), parts = PD.fitParts(frame, pd.parts);
    const none = true; // every slot can be left empty (bald, no top...)
    const ids = [...(none ? [null] : []), ...list.map((p) => p.id)];
    const now = (pd.parts && pd.parts[slot] === null) ? null : parts[slot] || null, at = Math.max(0, ids.indexOf(now));
    const step = (d) => setPart(pd, slot, ids[(at + d + ids.length) % ids.length], label);
    const opts = [...(none ? [['', slot === 'hair' ? 'None (bald)' : slot === 'facialHair' ? 'None' : 'None (underwear)']] : []), ...list.map((p) => [p.id, p.name + (p.native ? '' : ' (fitted)')])];
    const piece = PD.piece(frame, slot, now);
    const roles = now ? PD.pieceRoles(frame, slot, now) : [];
    // (the hair colour has its own row under Body, beside the skin; facial hair uses it too)
    const colours = (slot === 'facialHair' ? [] : roles.filter((r) => r !== 'hair')).map((r) =>
      h('div', { class: 'vd-row pd-sub' }, h('span', null, PD.ROLE_NAMES[r] || r), colourPick(r, Object.assign(PD.defaultColors(), pd.colors || {})[r], groupsFor(r))));
    return h('div', { class: 'pd-slot' },
      h('div', { class: 'vd-row' }, h('span', null, label),
        h('span', { class: 'pd-pick' },
          h('button', { class: 'btn small', title: 'Previous', disabled: ids.length < 2, onclick: () => step(-1) }, '‹'),
          ui.select(now || '', opts, (v) => setPart(pd, slot, v || null, label)),
          h('button', { class: 'btn small', title: 'Next', disabled: ids.length < 2, onclick: () => step(1) }, '›')),
        lockBox(slot)),
      (slot === 'facialHair' || slot === 'hair') && now ? h('div', { class: 'note pd-sub' }, 'Uses the hair colour (under Body).') : null,
      piece && !piece.native ? h('div', { class: 'note pd-sub' }, slot === 'hair' || slot === 'facialHair' ? 'Made for the other body and fitted to this head; check it from the side.' : 'Made for the other body and refitted to this one.') : null,
      ...colours);
  }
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
    const tips = { muscle: 'Slim (left) to muscular (right). Double-click to reset.', breasts: 'Smaller (left) to larger (right). Double-click to reset.' };
    return h('label', { class: 'vd-row', title: tips[key] || '' }, h('span', null, label), h('span', { class: 'vd-slide' }, range, show));
  }
  function panel(pd) {
    const frame = frameOf(pd), c = Object.assign(PD.defaultColors(), pd.colors || {});
    const m = PD.build(pd);
    return [
      h('div', { class: 'vd-sec' }, 'Body'),
      h('div', { class: 'vd-styles' }, PD.FRAMES().map(([f, name]) => ui.chip(name, frame === f, 'Use the ' + name.toLowerCase() + '’s body. Pieces the other body has are swapped for this one’s.', () => frame !== f && upd(PD.withFrame(pd, f), 'Body: ' + name.toLowerCase())))),
      heightRow(pd),
      ...PD.SLIDERS.filter(([, , fr]) => fr.includes(frame)).map(([k, label]) => sliderRow(pd, k, label)),
      h('div', { class: 'vd-row' }, h('span', null, ''), lockBox('build', 'Keep the sliders when you press Randomise')),
      h('div', { class: 'vd-row' }, h('span', null, 'Skin'), colourPick('skin', c.skin, groupsFor('skin')), lockBox('skin')),
      h('div', { class: 'vd-row' }, h('span', null, 'Hair colour'), colourPick('hair', c.hair, groupsFor('hair')), lockBox('hairColor', 'Keep this hair colour when you press Randomise')),
      h('div', { class: 'vd-row' }, h('span', null, 'Underwear'), colourPick('underwear', c.underwear, groupsFor('underwear')), lockBox('underwear')),
      h('div', { class: 'vd-sec' }, PD.SLOTS.some(([slot]) => slot !== 'hair' && slot !== 'facialHair' && PD.pieces(frame, slot).length) ? 'Hair and clothes' : 'Hair'),
      ...PD.SLOTS.filter(([slot]) => PD.pieces(frame, slot).length || slot === 'hair').map(([slot, label]) => slotRow(pd, slot, label)),
      PD.SLOTS.some(([slot]) => !PD.pieces(frame, slot).length && slot !== 'hair' && slot !== 'facialHair') ? ui.note('More clothes are on the way: layers fitted to this body, whatever its sliders.') : null,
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
    state.root = h('div', { class: 'designer person-designer' });
    state.host3d = h('div', { class: 'dz-preview' }, h('div', { class: 'dz-preview-hint' }, 'Drag to turn · scroll to zoom'));
    const m = (state.modal = ui.modal({
      title: 'Person Builder',
      body: state.root,
      wide: true,
      buttons: [
        h('button', { class: 'btn', title: 'Undo the last change (Ctrl+Z)', onclick: () => (D.undo(), afterHistory()) }, 'Undo'),
        h('button', { class: 'btn', title: 'Redo (Ctrl+Y)', onclick: () => (D.redo(), afterHistory()) }, 'Redo'),
        h('span', { class: 'dim grow' }, 'People are saved with the map. Changes show on every placed copy and go into the export.'),
        h('button', { class: 'btn', id: 'pd-place', onclick: () => cur() && place(cur()) }, 'Place on the map'),
        h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done'),
      ],
    }));
    // Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z) while the window is open: the dialog keeps keys from the map,
    // so undo and redo are handled here (not while typing in a box: that undoes the typing), and
    // not while another dialog sits over this one
    const onKey = (e) => {
      if (!state.root || !ui.isTopModal(state.root)) return;
      ui.undoKeys(e, afterHistory);
    };
    window.addEventListener('keydown', onKey, true);
    const closeModal = m.close;
    m.close = () => {
      window.removeEventListener('keydown', onKey, true);
      closeModal();
      if (previewFrame) (cancelAnimationFrame(previewFrame), (previewFrame = 0));
      if (state.preview) state.preview.dispose();
      state.preview = state.host3d = null;
      MB.view.request();
    };
    render();
    const host = state.host3d;
    MB.view3d.vehiclePreview(host, { minRadius: 0.55, pitch: 0.12, yaw: 0.5 }).then((pv) => {
      if (state.host3d !== host) return pv.dispose();
      state.preview = pv;
      refreshPreview();
    }).catch((e) => host.append(h('div', { class: 'note warn' }, '3D view unavailable: ' + e.message)));
  };
  Pz.state = state;

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'person-builder-btn', title: 'Make people for the map: body, build, hair and colours', onclick: () => Pz.open() }, 'Person Builder'));
})();
