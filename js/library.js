// Style Library: the world's own road types, biomes, building types and auto-zone presets.
// Everything here edits world.styleLibrary through the document, so it saves, exports and undoes
// like any other edit, and the map restyles itself as values change.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, R = MB.roads, Z = MB.zones, B = MB.buildings, Tr = MB.trees, ui = MB.ui;
  const h = U.h;
  const L = (MB.library = {});
  const vocab = MB.defaults.vocab;

  const TABS = [
    { id: 'roadTypes', name: 'Road types', one: 'road type', prefix: 'road-' },
    { id: 'biomes', name: 'Regional packs', one: 'regional pack', prefix: 'biome-' },
    { id: 'buildingTypes', name: 'Building types', one: 'building type', prefix: 'type-' },
    { id: 'autoZonePresets', name: 'Auto-zone presets', one: 'preset', prefix: 'preset-' },
  ];
  const pathOf = (tab) => 'styleLibrary.' + tab;
  const state = { tab: 'roadTypes', id: null, modal: null, root: null, folded: {}, shown: {} };

  // ---- what uses an entry (so deleting can't leave the map pointing at nothing) --------------

  function usage(tab, id) {
    const w = D.world, out = [];
    const n = (count, what) => count && out.push(count + ' ' + what + (count > 1 ? 's' : ''));
    if (tab === 'roadTypes') n(w.roads.segments.filter((s) => s.roadType === id).length, 'road segment');
    if (tab === 'biomes') {
      if (w.meta.baseBiome === id) out.push('the base regional pack');
      n(w.biomeRegions.filter((r) => r.biome === id).length, 'painted region');
      n(w.zones.filter((z) => z.biome === id).length, 'zone');
      n(w.buildings.filter((b) => b.overrides && b.overrides.biome === id).length, 'pinned building');
      n(D.list(pathOf('autoZonePresets')).filter((p) => p.biome === id).length, 'auto-zone preset');
    }
    if (tab === 'buildingTypes') {
      n(w.buildings.filter((b) => b.buildingType === id).length, 'building');
      n(D.list('designs').filter((d) => d.buildingType === id).length, 'building design');
    }
    return out;
  }

  // ---- edits ---------------------------------------------------------------------------------

  function update(tab, id, patch, label) {
    D.transact(label || 'Edit ' + TABS.find((t) => t.id === tab).one, () => {
      D.update(pathOf(tab), id, patch); // a road type's new width re-lays its lots in zones.js precommit
    });
    render();
  }
  function fresh(tab) {
    const first = D.list(pathOf(tab))[0];
    const base = first ? U.clone(first) : {};
    if (tab === 'autoZonePresets') return { name: 'New preset', biome: null, use: 'residential', density: 'low' };
    return Object.assign(base, { name: 'New ' + TABS.find((t) => t.id === tab).one });
  }
  function add(tab, source) {
    const def = TABS.find((t) => t.id === tab);
    const item = source ? Object.assign(U.clone(source), { name: source.name + ' copy' }) : fresh(tab);
    if (tab === 'biomes' && source && !item.place) item.place = MB.defaults.packPlace(source); // a copy files where its source does
    item.id = D.uid(def.prefix, pathOf(tab));
    D.transact('Add ' + def.one, () => D.add(pathOf(tab), item));
    state.id = item.id;
    render();
  }
  function remove(tab, item) {
    const def = TABS.find((t) => t.id === tab);
    const used = usage(tab, item.id);
    if (used.length) return ui.toast(`"${item.name}" is in use by ${used.join(', ')}. Change those first.`, 'warn');
    if (tab !== 'autoZonePresets' && D.list(pathOf(tab)).length < 2) return ui.toast('The map needs at least one ' + def.one + '.', 'warn');
    D.transact('Delete ' + def.one, () => D.remove(pathOf(tab), item.id));
    state.id = null;
    render();
  }

  // ---- form pieces ---------------------------------------------------------------------------

  const row = ui.row, section = ui.section, check = ui.check, pretty = ui.pretty;
  const num = (item, tab, key, opts, hint, label) => row(label, ui.num(item[key], opts, (v) => v != null && update(tab, item.id, { [key]: U.clamp(v, opts.min, opts.max) })), hint);
  const optionsFor = (kind) => (kind === 'treeSpecies' ? Tr.SPECIES.map((s) => [s.id, s.name]) : vocab[kind].map((v) => [v, pretty(v)]));

  // A weighted pick list: [{v, w}]. kind 'color' edits colours, anything else picks from a vocabulary.
  function weighted(tab, item, key, kind, title, hint) {
    const list = item[key] || [];
    const set = (next) => update(tab, item.id, { [key]: next });
    const total = list.reduce((s, e) => s + e.w, 0) || 1;
    const rows = list.map((e, i) => {
      let control;
      if (kind === 'color' && typeof e.v === 'string' && e.v[0] === '@') {
        // a shared material (MB.defaults.palettes): pick which, and see its colours
        const pals = Object.keys(MB.defaults.palettes || {}).sort().map((k) => ['@' + k, pretty(k)]);
        const sel = ui.select(e.v, pals, (v) => set(list.map((x, j) => (j === i ? { v, w: x.w } : x))));
        const strip = h('span', { class: 'palstrip', title: 'Shared material: improving it improves every pack that uses it' },
          (B.expand([{ v: e.v, w: 1 }]) || []).map((c) => h('span', { style: 'display:inline-block;width:10px;height:14px;background:' + c.v })));
        control = h('span', {}, sel, strip);
      } else if (kind === 'color') {
        control = h('input', { type: 'color', value: e.v });
        control.addEventListener('change', () => set(list.map((x, j) => (j === i ? { v: control.value, w: x.w } : x))));
      } else control = ui.select(e.v, optionsFor(kind), (v) => set(list.map((x, j) => (j === i ? { v, w: x.w } : x))));
      return h('div', { class: 'wrow' },
        control,
        ui.num(e.w, { min: 1, max: 20, step: 1, title: 'Weight: how often this is picked' }, (v) => set(list.map((x, j) => (j === i ? { v: x.v, w: U.clamp(Math.round(v || 1), 1, 20) } : x)))),
        h('span', { class: 'dim' }, Math.round((e.w / total) * 100) + '%'),
        h('button', { class: 'mini', title: 'Remove', disabled: list.length < 2, onclick: () => set(list.filter((x, j) => j !== i)) }, '×'));
    });
    const addOne = () => {
      const opts = kind === 'color' ? null : optionsFor(kind).map((o) => o[0]);
      const v = kind === 'color' ? '#888888' : opts.find((o) => !list.some((e) => e.v === o)) || opts[0];
      set([...list, { v, w: 1 }]);
    };
    const addShared = () => set([...list, { v: '@' + Object.keys(MB.defaults.palettes || { 'red-brick': 1 })[0], w: 1 }]);
    return section(title, hint ? h('div', { class: 'note' }, hint) : null, h('div', { class: 'wlist' }, rows), h('button', { class: 'btn small', onclick: addOne }, '+ Add'),
      kind === 'color' && MB.defaults.palettes ? h('button', { class: 'btn small', title: 'A shared material (red brick, slate, white trim…): improving it improves every pack that uses it', onclick: addShared }, '+ Shared material') : null);
  }

  // An "allowed" list on a building type: null = whatever the biome offers.
  function allowed(tab, item, key, kind, title) {
    const cur = item[key];
    return section(title,
      check('Anything the regional pack offers', !cur, (on) => update(tab, item.id, { [key]: on ? null : optionsFor(kind).map((o) => o[0]) })),
      cur ? h('div', { class: 'checks wrap' }, optionsFor(kind).map(([v, label]) => check(label, cur.includes(v), (on) => {
        const next = on ? [...cur, v] : cur.filter((x) => x !== v);
        if (next.length) update(tab, item.id, { [key]: next });
        else render();
      }))) : null);
  }

  // ---- editors -------------------------------------------------------------------------------

  function roadPreview(t) {
    const cv = h('canvas', { width: 560, height: 96, class: 'lib-preview' });
    const ctx = cv.getContext('2d');
    const d = R.dims(null, t);
    const parts = [];
    const push = (w, color, label) => w > 0 && parts.push({ w, color, label });
    const SURF = { asphalt: '#4a4d55', dirt: '#8a7350', concrete: '#8d9096', cobblestone: '#6f6a66' };
    const road = SURF[t.surface] || SURF.asphalt;
    const sideParking = t.parking === 'both' ? 2 : t.parking === 'one' ? 1 : 0;
    push(t.sidewalk, '#a9adb3', 'walk');
    push(t.shoulder, '#5d5f66', 'shoulder');
    if (sideParking === 2) push(d.parkW, '#3d4047', 'park');
    const perSide = t.oneWay || t.lanes < 2 ? t.lanes : Math.floor(t.lanes / 2);
    for (let i = 0; i < perSide; i++) push(t.laneWidth, road, t.oneWay ? '↑' : '↓');
    if (!t.oneWay && t.lanes >= 2) {
      push(t.median, '#56704a', 'median');
      for (let i = 0; i < perSide; i++) push(t.laneWidth, road, '↑');
    }
    if (sideParking >= 1) push(d.parkW, '#3d4047', 'park');
    push(t.shoulder, '#5d5f66', 'shoulder');
    push(t.sidewalk, '#a9adb3', 'walk');
    const total = parts.reduce((s, p) => s + p.w, 0) || 1;
    const scale = Math.min(22, (cv.width - 20) / total);
    let x = (cv.width - total * scale) / 2;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    parts.forEach((p, i) => {
      ctx.fillStyle = p.color;
      ctx.fillRect(x, 22, p.w * scale, 44);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x, 22, 1, 44);
      if (p.w * scale > 20) {
        ctx.fillStyle = '#fff';
        ctx.fillText(p.label, x + (p.w * scale) / 2, 48);
      }
      // centre line between opposing lanes when there is no median
      const next = parts[i + 1];
      if (p.label === '↓' && next && next.label === '↑' && t.centerLine !== 'none') {
        ctx.fillStyle = '#e8c547';
        const lx = x + p.w * scale;
        if (t.centerLine === 'double') {
          ctx.fillRect(lx - 2.5, 22, 1.5, 44);
          ctx.fillRect(lx + 1, 22, 1.5, 44);
        } else if (t.centerLine === 'solid') ctx.fillRect(lx - 1, 22, 2, 44);
        else for (let y = 22; y < 66; y += 12) ctx.fillRect(lx - 1, y, 2, 7);
      }
      x += p.w * scale;
    });
    ctx.fillStyle = '#9aa3b2';
    ctx.fillText(`${U.r2(d.total)} m wide · ${U.r2(d.roadway)} m curb to curb`, cv.width / 2, 86);
    ctx.fillText('Cross-section', cv.width / 2, 14);
    return cv;
  }

  const EDITORS = {
    roadTypes(t) {
      const tab = 'roadTypes';
      const set = (patch) => update(tab, t.id, patch);
      return [
        roadPreview(t),
        section('Lanes',
          row('Lanes', ui.num(t.lanes, { min: 1, max: 12, step: 1 }, (v) => v && set({ lanes: U.clamp(Math.round(v), 1, 12), lanesMin: Math.min(t.lanesMin, Math.round(v)), lanesMax: Math.max(t.lanesMax, Math.round(v)) })), 'default for new roads'),
          row('Fewest / most', h('span', { class: 'pair' },
            ui.num(t.lanesMin, { min: 1, max: 12, step: 1 }, (v) => v && set({ lanesMin: U.clamp(Math.round(v), 1, t.lanes) })),
            ui.num(t.lanesMax, { min: 1, max: 12, step: 1 }, (v) => v && set({ lanesMax: U.clamp(Math.round(v), t.lanes, 12) }))), 'a segment may override within this range'),
          num(t, tab, 'laneWidth', { min: 2.4, max: 5, step: 0.1 }, 'm', 'Lane width'),
          row('Direction', ui.select(t.oneWay ? 'one' : 'two', [['two', 'Two-way'], ['one', 'One-way']], (v) => set({ oneWay: v === 'one' }))),
          row('Centre line', ui.select(t.centerLine, [['none', 'None'], ['dashed', 'Dashed'], ['solid', 'Solid'], ['double', 'Double']], (v) => set({ centerLine: v }))),
          row('Turn lanes', check('Add turn lanes at intersections', t.turnLanes, (on) => set({ turnLanes: on })))),
        section('Edges',
          num(t, tab, 'sidewalk', { min: 0, max: 8, step: 0.1 }, 'm each side · 0 for none', 'Sidewalk'),
          row('Street parking', ui.select(t.parking, [['none', 'None'], ['one', 'One side'], ['both', 'Both sides']], (v) => set({ parking: v }))),
          row('Parking layout', ui.select(t.parkingStyle || 'parallel', R.PARK_STYLES, (v) => set({ parkingStyle: v })), 'parallel takes 2.4 m a side; slanted about 6 m and perpendicular about 6.2 m, with room to back out'),
          num(t, tab, 'median', { min: 0, max: 24, step: 0.5 }, 'm · 0 for none', 'Median'),
          (t.median || 0) >= 6 ? row('Median trees', check('Rows of trees down the median (a neutral ground)', !!t.medianTrees, (on) => set({ medianTrees: on ? 11 : null }))) : null,
          num(t, tab, 'shoulder', { min: 0, max: 5, step: 0.5 }, 'm each side', 'Shoulder'),
          row('Divided', check('Barrier between directions (highway)', t.divided, (on) => set({ divided: on })))),
        section('Character',
          row('Surface', ui.select(t.surface, vocab.surfaces.map((s) => [s, pretty(s)]), (v) => set({ surface: v }))),
          num(t, tab, 'speedLimitMph', { min: 5, max: 85, step: 5 }, 'mph · segments may override', 'Speed limit'),
          row('Alley', check('Service road: no street lights or crosswalks, and Auto-zone skips it (zone it by hand for alley housing)', !!t.service, (on) => set({ service: on }))),
          row('Street trees', check('Line the street with trees', t.streetTreeSpacing != null, (on) => set({ streetTreeSpacing: on ? 12 : null }))),
          t.streetTreeSpacing != null ? num(t, tab, 'streetTreeSpacing', { min: 4, max: 60, step: 1 }, 'm between trees', 'Tree spacing') : null,
          row('Levee', check('Runs on a grassed earth bank, the ground graded up to it about 1 in 3', !!t.levee, (on) => set({ levee: on ? { height: 6, slope: 3 } : null }))),
          t.levee ? row('Levee height', ui.select(String(t.levee.height), [['3', '3 m'], ['4.5', '4.5 m'], ['6', '6 m'], ['8', '8 m']], (v) => set({ levee: Object.assign({}, t.levee, { height: +v }) }))) : null),
      ];
    },

    biomes(b) {
      const tab = 'biomes';
      const color = h('input', { type: 'color', value: b.color });
      color.addEventListener('change', () => update(tab, b.id, { color: color.value }));
      return [
        section('Map', row('Region tint', color, 'colour of this pack\'s regions on the map')),
        (() => {
          // where the pack is filed in every pack picker: country > region > city
          const pl = MB.defaults.packPlace(b);
          const setPlace = (k, v) => update(tab, b.id, { place: Object.assign({}, pl, { [k]: v }) }, 'Change where the pack is filed');
          const regions = [...new Set([...Object.values(MB.defaults.PACK_REGIONS).flat(), ...D.list(pathOf('biomes')).map((x) => MB.defaults.packPlace(x).region)])];
          const list = h('datalist', { id: 'pack-regions' }, regions.map((r) => h('option', { value: r })));
          return section('Filed under',
            h('div', { class: 'note' }, 'Where this pack sits in the pack menus and lists, grouped by region.'),
            row('Country', ui.text(pl.country, (v) => setPlace('country', v), { placeholder: 'United States' })),
            row('Region', (() => { const t = ui.text(pl.region, (v) => v && setPlace('region', v)); t.setAttribute('list', 'pack-regions'); return t; })()), list,
            row('City', ui.text(pl.city, (v) => setPlace('city', v), { placeholder: 'none: a region-wide pack' })));
        })(),
        h('div', { class: 'lib-cols' },
          weighted(tab, b, 'wallColors', 'color', 'Wall colours'),
          weighted(tab, b, 'roofColors', 'color', 'Roof colours'),
          weighted(tab, b, 'trimColors', 'color', 'Trim colours'),
          weighted(tab, b, 'wallMaterials', 'wallMaterials', 'Wall materials'),
          weighted(tab, b, 'roofTypes', 'roofTypes', 'Roof types'),
          weighted(tab, b, 'roofMaterials', 'roofMaterials', 'Roof materials', 'Flat roofs always get a membrane.'),
          weighted(tab, b, 'brickColors', 'color', 'Brick colours', 'Used for brick and brick veneer walls instead of the wall colours.'),
          weighted(tab, b, 'shutterColors', 'color', 'Shutter colours', 'Used where a building type has shutters.'),
          weighted(tab, b, 'windowStyles', 'windowStyles', 'Window styles'),
          weighted(tab, b, 'treeSpecies', 'treeSpecies', 'Tree species')),
        h('div', { class: 'note' }, 'The number is a weight: a 4 is picked four times as often as a 1. Names are what gets exported; the engine maps them to real materials and models.'),
      ];
    },

    buildingTypes(t) {
      const tab = 'buildingTypes';
      const set = (patch) => update(tab, t.id, patch);
      const pair = (key, opts, hint, label) => row(label, h('span', { class: 'pair' },
        ui.num(t[key][0], opts, (v) => v != null && set({ [key]: [U.clamp(v, opts.min, t[key][1]), t[key][1]] })),
        ui.num(t[key][1], opts, (v) => v != null && set({ [key]: [t[key][0], U.clamp(v, t[key][0], opts.max)] }))), hint);
      const sb = (k, label) => row(label, ui.num(t.setbacks[k], { min: 0, max: 60, step: 0.5 }, (v) => v != null && set({ setbacks: Object.assign({}, t.setbacks, { [k]: U.clamp(v, 0, 60) }) })), 'm');
      const fills = t.fills || [];
      const setFill = (i, patch) => set({ fills: fills.map((f, j) => (j === i ? Object.assign({}, f, patch) : f)) });
      return [
        h('div', { class: 'lib-cols two' },
          section('Size',
            pair('floors', { min: 1, max: 80, step: 1 }, 'fewest / most', 'Floors'),
            num(t, tab, 'floorHeight', { min: 2.4, max: 14, step: 0.1 }, 'm per floor', 'Floor height'),
            num(t, tab, 'maxWidth', { min: 4, max: 200, step: 1 }, 'm along the street', 'Widest'),
            num(t, tab, 'minWidth', { min: 0, max: 200, step: 1 }, 'm; 0 = always the widest that fits', 'Narrowest'),
            num(t, tab, 'maxDepth', { min: 4, max: 200, step: 1 }, 'm back from the street', 'Deepest'),
            num(t, tab, 'minDepth', { min: 0, max: 200, step: 1 }, 'm; 0 = always the deepest that fits', 'Shallowest')),
          section('Setbacks', sb('front', 'Front'), sb('side', 'Each side'), sb('rear', 'Rear')),
          section('Shape',
            row('Double lot', check('Takes two lots as one', !!t.bigLot, (on) => set({ bigLot: on })), 'in heavy industry, where the street pairs lots up'),
            row('L-shaped', ui.num(Math.round((t.notch || 0) * 100), { min: 0, max: 100, step: 5 }, (v) => set({ notch: U.clamp(v || 0, 0, 100) / 100 })), '% of buildings get a corner notch'),
            row('Built as', ui.select(MB.buildings.character(t), MB.defaults.vocab.characters, (v) => set({ character: v }))),
            row('Tower', check('Step the upper floors back', t.stepBack, (on) => set({ stepBack: on }))),
            t.stepBack ? row('Setbacks', ui.num(Array.isArray(t.tiers) && t.tiers.length ? t.tiers.length : 1, { min: 1, max: 5, step: 1 }, (v) => {
              // n setbacks, spread evenly up the top two thirds of the tower
              const n = U.clamp(Math.round(v || 1), 1, 5);
              set({ tiers: n === 1 ? null : Array.from({ length: n }, (_, i) => [Math.round((0.3 + (0.58 * i) / (n - 1)) * 100) / 100, 3]) });
            }), 'steps in a tower of ten floors or more') : null,
            row('Cast-iron front', check('Columns and tall glass up the street front', !!t.castIron, (on) => set({ castIron: on }))),
            pair('yardTrees', { min: 0, max: 12, step: 1 }, 'fewest / most per lot', 'Yard trees'))),
        section('Auto-fill', h('div', { class: 'note' }, 'Zones that fill with this type. A zone picks among every type listed for its use and density, by weight. A fill tied to one regional pack takes over there: where a pack has fills of its own, only those are used.'),
          h('div', { class: 'wlist' }, fills.map((f, i) => h('div', { class: 'wrow' },
            ui.select(f.use, Z.pickUses(f.use), (v) => setFill(i, { use: v })),
            ui.select(f.density, Z.DENSITIES.map((d) => [d, d + ' density']), (v) => setFill(i, { density: v })),
            ui.select(f.biome || '', [['', 'any regional pack'], ...ui.packOptions(D.list('styleLibrary.biomes'), (b) => 'only ' + b.name)], (v) => setFill(i, { biome: v || undefined })),
            ui.num(f.w, { min: 1, max: 20, step: 1, title: 'Weight' }, (v) => setFill(i, { w: U.clamp(Math.round(v || 1), 1, 20) })),
            h('button', { class: 'mini', title: 'Remove', onclick: () => set({ fills: fills.filter((x, j) => j !== i) }) }, '×')))),
          h('button', { class: 'btn small', onclick: () => set({ fills: [...fills, { use: 'residential', density: 'low', w: 1 }] }) }, '+ Add')),
        h('div', { class: 'lib-cols' },
          allowed(tab, t, 'roofTypes', 'roofTypes', 'Roof types'),
          allowed(tab, t, 'wallMaterials', 'wallMaterials', 'Wall materials'),
          allowed(tab, t, 'windowStyles', 'windowStyles', 'Window styles')),
      ];
    },

    autoZonePresets(p) {
      const tab = 'autoZonePresets';
      const set = (patch) => update(tab, p.id, patch);
      return [
        section('What new roads get',
          row('Regional pack', ui.select(p.biome || '', [['', 'Whatever regional pack is under the road'], ...ui.packOptions(D.list(pathOf('biomes')))], (v) => set({ biome: v || null }))),
          row('Zone use', ui.select(p.use, Z.pickUses(p.use), (v) => set({ use: v }))),
          row('Density', ui.select(p.density, Z.DENSITIES.map((d) => [d, d[0].toUpperCase() + d.slice(1)]), (v) => set({ density: v })))),
        h('div', { class: 'note' }, 'Take up Roads, turn on Fill with buildings and pick a preset: each road you draw zones both sides and fills with buildings in one step.'),
      ];
    },
  };

  // ---- the window ----------------------------------------------------------------------------

  // The list beside the editor. Regional packs and auto-zone presets come grouped by region under
  // headers that fold; a tab opens with only the group holding the selected entry unfolded.
  function listOf(tab, items, cur, swatchOf) {
    const item = (i) => h('button', { class: 'lib-item' + (cur && i.id === cur.id ? ' on' : ''), onclick: () => ((state.id = i.id), render()) }, swatchOf(i), i.name);
    const groups = tab === 'biomes' ? MB.defaults.packGroups(items).map((g) => ({ label: g.label, items: g.packs.map((p) => p.biome) }))
      : tab === 'autoZonePresets' ? ui.groupByPack(items, (p) => p.biome) : null;
    if (!groups || groups.length < 2) return items.map(item);
    const folded = (state.folded[tab] = state.folded[tab] || new Set(groups.filter((g) => !g.items.includes(cur)).map((g) => g.label)));
    // a newly selected entry (picked elsewhere, added, duplicated) unfolds its group
    if (cur && state.shown[tab] !== cur.id) groups.forEach((g) => g.items.includes(cur) && folded.delete(g.label));
    state.shown[tab] = cur && cur.id;
    return groups.map((g) => {
      const shut = folded.has(g.label);
      return h('div', { class: 'lib-group' + (shut ? ' shut' : '') },
        h('button', { class: 'lib-group-h', title: shut ? 'Show' : 'Hide', onclick: () => (shut ? folded.delete(g.label) : folded.add(g.label), render()) }, h('span', { class: 'lib-fold' }, shut ? '▸' : '▾'), h('span', { class: 'lib-group-name' }, g.label), h('em', null, String(g.items.length))),
        shut ? null : g.items.map(item));
    });
  }

  function render() {
    if (!state.root || !state.root.isConnected) return;
    const tab = state.tab, def = TABS.find((t) => t.id === tab);
    const items = D.list(pathOf(tab));
    let cur = items.find((i) => i.id === state.id) || items[0];
    state.id = cur ? cur.id : null;
    const keepScroll = state.root.querySelector('.lib-edit');
    const top = keepScroll ? keepScroll.scrollTop : 0;
    const swatchOf = (i) => (tab === 'biomes' ? ui.swatch(i.color) : null);
    state.root.replaceChildren(
      h('div', { class: 'lib-tabs' }, TABS.map((t) => h('button', { class: 'chip' + (t.id === tab ? ' on' : ''), onclick: () => ((state.tab = t.id), (state.id = null), render()) }, t.name))),
      h('div', { class: 'lib-main' },
        h('div', { class: 'lib-list' },
          listOf(tab, items, cur, swatchOf),
          h('button', { class: 'btn small', onclick: () => add(tab) }, '+ New ' + def.one)),
        cur ? h('div', { class: 'lib-edit' },
          h('div', { class: 'lib-head' },
            ui.text(cur.name, (v) => v && update(tab, cur.id, { name: v }, 'Rename'), { class: 'lib-name', spellcheck: false }),
            h('button', { class: 'btn small', onclick: () => add(tab, cur) }, 'Duplicate'),
            h('button', { class: 'btn small danger', onclick: () => remove(tab, cur) }, 'Delete')),
          (() => {
            const used = usage(tab, cur.id);
            return used.length ? h('div', { class: 'note' }, 'In use: ' + used.join(', ') + '. Changes show on the map straight away.') : null;
          })(),
          EDITORS[tab](cur)) : h('div', { class: 'lib-edit' }, h('div', { class: 'note' }, 'Nothing here yet.'))));
    const edit = state.root.querySelector('.lib-edit');
    if (edit) edit.scrollTop = top;
  }

  L.open = function (tab, id) {
    if (tab) state.tab = tab;
    if (id) state.id = id;
    state.root = h('div', { class: 'library' });
    const m = (state.modal = ui.modal({
      title: 'Style Library',
      body: state.root,
      wide: true,
      buttons: [
        h('span', { class: 'dim grow' }, 'Saved with the map. Undo works after you close this window.'),
        h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done'),
      ],
    }));
    render();
  };
  L.usage = usage;

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'library-btn', title: 'Road types, regional packs, building types and auto-zone presets', onclick: () => L.open() }, 'Style Library'));
})();
