/* What the factories and food plants (js/industry-plan.js, family 'factory') have on their floors. js/industry-inside.js
 * lays out their floors as it does a warehouse's, its walls, doors, lamps and ways to walk, and asks here what stands in
 * each room. No browser in it.
 *   FI.READY        the flows whose rooms are done: only those are walked into (js/industry-live.js has the same list)
 *   FI.ask(Q)       the floor's rooms, those with machines as high as the floor
 *   FI.kit(K)       { hall(), room(r, a), mend(l) } the furnishing of one floor, K: the helpers of planOnce
 *   FI.lacking(plan, Q)  the rooms without what they are for
 * A room of kind 'step' has its machines' places from the plan (a.fit): MACH says which piece of the catalog stands there,
 * made to that size, its front to the way before it; SETS has the places taken by several small things side by side.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), FI = (MB.factoryInside = {}), PI = Math.PI;
  const wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], area = (r) => wide(r) * deep(r), over = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], r3 = (v) => Math.round(v * 1000) / 1000;
  FI.READY = new Set(['food', 'laundry', 'tanks', 'print', 'loft', 'machine', 'hall', 'bulk', 'clean', 'power', 'heat', 'coalheat', 'substation', 'exchange', 'waste', 'transfer', 'depot', 'yard', 'dock', 'ferry']);
  const UI = MB.utilityInside, UTIL = (Q) => UI.KINDS.includes(Q.kind); // (the depots, yards, docks and ferry houses: js/utility-inside.js)

  // ---- the machines --------------------------------------------------------------------------------------------------
  const MACH = {}; for (const [fam, l] of Object.entries({ foodline: 'icebins fillet rails grinder prep kettles oven retort freezer canline packline palletizer stall lots icetank iceblocks', linenline: 'sorting washers tunnel dryers ironer',
    tankline: 'mill brewhouse tanks vats press stills steamer koji bottler washerline pasteur jars', printline: 'rolls webpress sheetpress plates binding bundler', handline: 'carding spinning looms reeling basins cutting sewing lasting pianos strings',
    assyline: 'cnc weld assembly inspect stamping', hallgear: 'jig sections plasma forms batcher lathe veneer glue hotpress trim', bulkline: 'bins hammer mixer pellet roller sifter bagger crusher pans centrifuge dryer reactor column drums tearoll', cleanline: 'servers batteries airunits tools pumps testers',
    heatline: 'coalheap coalmill boilers oldboilers turbine ash fans bigpumps softener chillers icetanks heatex hottank', wireline: 'transformer switchgear relays cableracks frame switches operators', wasteline: 'bunker heapwall furnace gasclean sortbelt baler chute', depotline: 'filters dosing retorts winding trucksets bodywork sorttable' })) for (const k of l.split(' ')) MACH[k] = [fam, k];
  MACH.condenser = ['heatline', 'towers'];
  const DEEP = new Set(['boilers', 'oldboilers']); // (their front on the short side)
  // small things that make up one machine's place, in turn along it
  const SETS = { deckoven: ['deckoven', 'panrack'], dough: ['doughmixer', 'worktable'], packbench: ['packtable'], carts: ['cart', 'hamper', 'cart'], folding: ['foldtop'], bench: ['bench'], barstock: ['steel'], barrels: ['barrel'],
    saw: ['shear', 'drill'], lathes: ['turner', 'mill', 'drill', 'mill', 'turner', 'grinder'], plating: ['bath'], paint: ['spray', 'partrack', 'spray'], curing: ['blocks', 'panels', 'blocks'], wood: ['planer', 'sawtable', 'bandsaw', 'jointer'], wheels: ['wheel'], kiln: ['kiln'], pressing: ['presser'], desks: ['desk'] };
  const T = {
    deckoven: ['kitchen', 'bakery', { kind: ['convection'] }], panrack: ['kitchen', 'bakery', { kind: ['panrack'] }], doughmixer: ['kitchen', 'bakery', { kind: ['mixer'] }], worktable: ['kitchen', 'bakery', { kind: ['worktable'] }], labbench: ['schoolfix', 'school', { kind: ['lab'] }, { w: 1.8, d: 0.78 }], fumehood: ['schoolfix', 'school', { kind: ['hood'] }], labcase: ['schoolfix', 'school', { kind: ['labcase'] }], handsink: ['kitchen', 'diner', { kind: ['handsink'] }],
    packtable: ['foldtable', 'coin', { look: ['steel', 'laminate'], finish: ['painted'] }, { w: 1.9, d: 0.85 }], foldtop: ['foldtable', 'coin', { look: ['laminate', 'bins'], finish: ['painted'] }, { w: 2.2, d: 1.1 }], cart: ['utility', 'stockroom', { kind: ['cart'], cart: ['platform'] }], hamper: ['warefix', 'ware', { kind: ['hamper'] }], bench: ['jobbench', 'works', { look: ['steel', 'drawers'] }, { w: 1.86, d: 0.75 }],
    shelf: ['rack', 'stockroom', { kind: ['boltless'], goods: ['boxes', 'mixed', 'crates', 'cans'], finish: ['gray'] }, { w: 1.22, h: 2.13 }], totes: ['stock', 'stockroom', { kind: ['totes'], load: ['full'] }], cartons: ['stock', 'stockroom', { kind: ['cartons'], load: ['full'] }], crates: ['stock', 'stockroom', { kind: ['crates'], load: ['full'] }], bin: ['stock', 'stockroom', { kind: ['bin'] }], pallet: ['stock', 'stockroom', { kind: ['pallet'], load: ['full', 'part'] }, { h: 1.3 }],
    jack: ['utility', 'stockroom', { kind: ['palletjack'] }], brooms: ['utility', 'stockroom', { kind: ['broomrack'] }], panel: ['utility', 'stockroom', { kind: ['panel'] }], trash: ['floorkit', 'floor', { kind: ['trashcan'] }], fan: ['floorkit', 'floor', { kind: ['floorfan'] }], eyewash: ['safetykit', 'shop', { kind: ['eyewash'] }], mopsink: ['restroom', 'staff', { kind: ['mopsink'] }], drums: ['oildrums', 'shop', { look: ['row', 'pallet'] }], soap: ['oildrums', 'shop', { look: ['totes'] }],
    steel: ['yardrack', 'works', { load: ['steel'] }, { w: 3, d: 0.9 }], filer: ['office', 'office', { kind: ['filer'], drawers: ['four', 'lateral3'] }], toolcab: ['toolchest', 'shop', { kind: ['cabinet'] }], toolboard: ['hangboard', 'shop', { goods: ['tools'] }], repair: ['repairbench', 'antiques', {}], lathe: ['metalmachine', 'shop', { kind: ['lathe'] }], drill: ['metalmachine', 'shop', { kind: ['drill'] }], grinder: ['metalmachine', 'shop', { kind: ['grinder'] }], welding: ['tradebench', 'shop', { kind: ['welding'] }],
    boiler: ['plantfix', 'museum', { kind: ['boiler'] }], heater: ['plantfix', 'museum', { kind: ['heater'] }], pumps: ['plantfix', 'museum', { kind: ['pumps'] }], airbox: ['plantfix', 'museum', { kind: ['airbox'] }], switch: ['plantfix', 'museum', { kind: ['switch'] }], pipes: ['plantfix', 'museum', { kind: ['pipes'] }], compressor: ['warefix', 'ware', { kind: ['compressor'] }], bottles: ['safetykit', 'shop', { kind: ['bottles'] }],
    fridge: ['kitchen', 'diner', { kind: ['reachin'] }], sink3: ['kitchen', 'diner', { kind: ['sink3'] }], cot: ['spafix', 'spa', { kind: ['massage'], look: ['heritage'] }], seat: ['sitbench', 'studio', { look: ['pad', 'slat'] }, { w: 1.5 }], kegs: ['cellar', 'bar', { kind: ['kegs'] }],
    shear: ['craftfix', 'trade', { kind: ['brake'] }], mill: ['craftfix', 'trade', { kind: ['mill'] }], turner: ['metalmachine', 'shop', { kind: ['lathe'] }], bath: ['craftfix', 'trade', { kind: ['tanks'] }], spray: ['spraybooth', 'works', {}, { w: 2.5, d: 1.3 }], partrack: ['craftfix', 'trade', { kind: ['panels'] }, { w: 1.6, d: 0.7 }], blocks: ['craftfix', 'trade', { kind: ['blocks'] }], panels: ['craftfix', 'trade', { kind: ['panels'] }],
    planer: ['woodmachine', 'shop', { kind: ['planer'] }], bandsaw: ['woodmachine', 'shop', { kind: ['shipsaw'] }], jointer: ['woodmachine', 'shop', { kind: ['jointer'] }], sawtable: ['tablesaw', 'shop', {}], wheel: ['potgear', 'studio', { kind: ['wheel'] }], kiln: ['potgear', 'studio', { kind: ['kiln'] }], presser: ['pressing', 'shop', { kind: ['press'] }], barrel: ['winebarrel', 'cellar', { look: ['standing'] }], desk: ['office', 'office', { kind: ['desk'], gear: ['monitor', 'papers'] }, { w: 1.5, d: 0.75 }],
  };
  Object.assign(MACH, UI.MACH); Object.assign(SETS, UI.SETS); Object.assign(T, UI.T);
  // what stands along the walls, by the work
  const ALONG = { food: ['handsink', 'totes', 'crates', 'shelf', 'bin', 'brooms', 'pallet', 'mopsink', 'cartons', 'panel', 'jack'], laundry: ['hamper', 'shelf', 'soap', 'cart', 'panel', 'hamper', 'brooms', 'cartons', 'bin', 'fan'],
    tanks: ['shelf', 'totes', 'pallet', 'panel', 'kegs', 'crates', 'mopsink', 'brooms', 'cartons', 'bin', 'jack'], bulk: ['pallet', 'shelf', 'panel', 'brooms', 'toolcab', 'bin', 'jack', 'totes', 'crates'], machine: ['toolcab', 'shelf', 'toolboard', 'bin', 'panel', 'pallet', 'brooms', 'cartons', 'jack', 'totes', 'trash'],
    hall: ['toolcab', 'steel', 'shelf', 'pallet', 'panel', 'bottles', 'toolboard', 'bin', 'brooms', 'jack', 'trash'], loft: ['shelf', 'cartons', 'fan', 'hamper', 'bin', 'brooms', 'crates', 'panel', 'totes', 'trash'], print: ['shelf', 'pallet', 'cartons', 'bin', 'panel', 'brooms', 'jack', 'trash', 'totes'], clean: ['shelf', 'totes', 'cartons', 'panel', 'cart', 'brooms'],
    power: ['toolcab', 'panel', 'shelf', 'pipes', 'toolboard', 'bin', 'drums', 'brooms', 'steel', 'trash', 'eyewash'], heat: ['pipes', 'panel', 'toolcab', 'shelf', 'bin', 'drums', 'brooms', 'toolboard', 'trash'], substation: ['panel', 'toolcab', 'shelf', 'brooms', 'eyewash'], exchange: ['shelf', 'toolcab', 'cartons', 'filer', 'trash', 'brooms'],
    waste: ['toolcab', 'panel', 'drums', 'shelf', 'bin', 'brooms', 'eyewash', 'steel'], transfer: ['brooms', 'bin', 'toolcab', 'panel', 'drums', 'jack', 'pallet', 'shelf'],
    other: ['shelf', 'pallet', 'panel', 'toolcab', 'bin', 'cartons', 'brooms', 'jack'] };
  Object.assign(ALONG, UI.ALONG);
  ALONG.coalheat = ALONG.heat;
  const ONCE = /^(brooms|panel|mopsink|jack|eyewash|fan|trash|fridge|sink3)$/, WET = new Set(['food', 'laundry', 'tanks']);

  FI.ask = (Q) => Object.assign({}, Q, { rooms: (UTIL(Q) ? UI.ask(Q.rooms) : Q.rooms).map((a) => (a.kind === 'step' && !a.open ? Object.assign({}, a, { tall: true }) : a)) });
  // (the floors of its halls: tile or sealed where they are washed down)
  FI.floors = (Q) => (Q.kind === 'ferry' ? ['vct', 'sealed-concrete', 'polished-concrete'] : Q.kind === 'depot' ? ['sealed-concrete', 'sealed-concrete', 'polished-concrete'] : Q.kind === 'yard' ? ['sealed-concrete', 'quarry', 'sealed-concrete'] : Q.kind === 'dock' ? ['sealed-concrete', 'wood-strip', 'sealed-concrete'] : WET.has(Q.kind) ? ['sealed-concrete', 'quarry', 'sealed-concrete'] : Q.kind === 'clean' ? ['vct', 'sheet-vinyl'] : Q.kind === 'loft' ? ['wood-strip', 'wood-strip', 'sealed-concrete'] : Q.kind === 'exchange' ? ['vct', 'sheet-vinyl', 'vct'] : ['power', 'heat', 'coalheat', 'substation', 'waste', 'transfer'].includes(Q.kind) ? ['sealed-concrete', 'polished-concrete', 'quarry'] : null);

  FI.kit = (k) => {
    const { L, R, H, Q, pickH, hall, inside, put, backTo, first, few, one, hung, size, keep, HALLS, ROOMS, edge, run, dress, board, WS } = k, F = MB.furnish;
    const look = pickH(Q.kind === 'clean' ? ['facwhite', 'facsteel', 'facwhite', 'facblue'] : Q.kind === 'food' || Q.kind === 'tanks' ? ['facsteel', 'facwhite', 'facsteel', 'facwhite', 'facblue', 'facgreen'] : ['facsteel', 'facgreen', 'facblue', 'facwhite']);
    // one of a small thing: its model the same all over the place, what is on it not
    const thing = (name) => (UTIL(Q) && name === 'clothes' && k.clothes ? k.clothes() : few(3, 'f.' + name, (i) => { const [fam, style, fix, dims] = T[name], f = F.families[fam], st = f.styles[style] ? style : Object.keys(f.styles)[0], base = one('f0.' + name, () => L.roll(fam, st, fix, dims)); if (!i) return base; const same = {}; for (const s of ['look', 'finish', 'species', 'tone', 'drawers']) if (f.slots[s] && base[s] !== undefined) same[s] = [base[s]]; return L.roll(fam, st, Object.assign({}, fix, same), dims); }));
    // one model of a machine as well
    const model = (m, w, d) => { const [fam, kind] = MACH[m], roll = (h) => L.roll(fam, 'factory', { kind: [kind], look: [look] }, Object.assign({ w: r3(w), d: r3(d) }, h ? { h } : {})); return few(4, 'm.' + m + r3(w) + 'x' + r3(d), () => { const s = roll(); return size(s)[2] < H - 0.05 ? s : roll(r3(H - 0.12)); }); };

    // ---- a room of machines --------------------------------------------------------------------------------------------
    // which way the machine in rect f looks: along its short side, to where there is more floor
    const frontOf = (a, r, f, deepOn) => {
      const w = wide(f), d = deep(f), dirs = Math.abs(w - d) < 0.06 ? [[0, -1], [0, 1], [-1, 0], [1, 0]] : deepOn ? (w > d ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]) : w > d ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]; let best = null, most = -99;
      for (const n of dirs) {
        const v = n[1] !== 0, past = (q) => (v ? (n[1] < 0 ? f[1] - q[3] : q[1] - f[3]) : n[0] < 0 ? f[0] - q[2] : q[0] - f[2]); let free = v ? (n[1] < 0 ? f[1] - r[1] : r[3] - f[3]) : n[0] < 0 ? f[0] - r[0] : r[2] - f[2];
        for (const q of a.fit) if (q !== f && (v ? q[0] < f[2] - 0.05 && q[2] > f[0] + 0.05 : q[1] < f[3] - 0.05 && q[3] > f[1] + 0.05) && past(q) > -0.05) free = Math.min(free, past(q));
        if (free > most + 0.01) { most = free; best = n; }
      }
      return { n: best, free: most, a: best[1] < 0 ? 0 : best[1] > 0 ? PI : best[0] > 0 ? PI / 2 : -PI / 2 };
    };
    const before = (f, n, m) => (n[1] < 0 ? [f[0], f[1] - m, f[2], f[1]] : n[1] > 0 ? [f[0], f[3], f[2], f[3] + m] : n[0] < 0 ? [f[0] - m, f[1], f[0], f[3]] : [f[2], f[1], f[2] + m, f[3]]);
    const machine = (a, f, fr) => {
      const along = fr.n[1] !== 0, w = along ? wide(f) : deep(f), d = along ? deep(f) : wide(f), c = mid(f);
      // (a door or a post in its way: a shorter one, moved off it)
      for (const cut of [0, 0.4, 0.8, 1.4, 2.2, 3.2]) { if (cut && w - cut < Math.max(1.1, w * 0.45)) break; const s = model(a.m, w - cut, d); for (const e of cut ? [-1, 1] : [0]) { const p = put(s, c[0] + (along ? (e * cut) / 2 : 0), c[1] + (along ? 0 : (e * cut) / 2), fr.a, 0, { role: 'machine' }); if (p) { p.main = a.id; return p; } } }
      return null;
    };
    const set = (a, f, fr) => {
      if (UI.DOUBLE.has(a.m)) { const m = mid(f), n = fr.n; return row(a, [n[0] > 0 ? m[0] + 0.01 : f[0], n[1] > 0 ? m[1] + 0.01 : f[1], n[0] < 0 ? m[0] - 0.01 : f[2], n[1] < 0 ? m[1] - 0.01 : f[3]], fr) + row(a, [n[0] < 0 ? m[0] + 0.01 : f[0], n[1] < 0 ? m[1] + 0.01 : f[1], n[0] > 0 ? m[0] - 0.01 : f[2], n[1] > 0 ? m[1] - 0.01 : f[3]], { n: [-n[0], -n[1]], a: fr.a + PI }); }
      return row(a, f, fr);
    };
    const row = (a, f, fr) => {
      const names = (a.m === 'counters' && UI.SHOP[Q.kind]) || SETS[a.m], n = fr.n, along = n[1] !== 0, hi = along ? f[2] : f[3]; let u = along ? f[0] : f[1], i = Math.floor(R() * names.length), miss = 0, got = 0;
      while (miss < names.length && u < hi) {
        const s = thing(names[i++ % names.length]), [sw, sd] = size(s); if (u + sw > hi + (got ? 0.03 : 0.5)) { miss++; continue; }
        const m = u + sw / 2, back = n[1] < 0 ? f[3] - sd / 2 : n[1] > 0 ? f[1] + sd / 2 : n[0] < 0 ? f[2] - sd / 2 : f[0] + sd / 2, p = put(s, along ? m : back, along ? back : m, fr.a, 0, { role: a.m === 'packbench' ? 'packing table' : 'machine' });
        if (p) { p.main = a.id; got++; miss = 0; u += sw + 0.08; } else { miss++; u += 0.15; }
      }
      return got;
    };
    // (their places in the way of a door or of anybody who walks through: along the walls instead, their backs to them)
    const against = (a) => {
      for (let i = keep.length - 1; i >= 0; i--) if (keep[i].of === a.id) keep.splice(i, 1);
      const r0 = inside(a); L.pieces.splice(0, L.pieces.length, ...L.pieces.filter((p) => p.main !== a.id && !(/^(along the wall|extinguisher)$/.test(p.role) && over(p.rect, r0))));
      const r = inside(a), n = (a.fit || []).length, stood = () => new Set(L.pieces.filter((p) => p.main === a.id).map((p) => p.x + ' ' + p.y)).size; if (!n) return; if (!MACH[a.m]) { const u0 = a.m === 'packbench' ? 0.12 : 0.35, l = (a.m === 'counters' && UI.SHOP[Q.kind]) || SETS[a.m], A = wide(r) >= deep(r); for (const w of A ? ['back', 'front'] : ['left', 'right']) { const got = run(r, w, (i) => thing(l[i % l.length]), { space: u0, start: 0.3, role: a.m === 'packbench' ? 'packing table' : 'machine' }); for (const p of got) p.main = a.id; } return; }
      const f = a.fit[0], long = Math.max(wide(f), deep(f)), cross = Math.min(wide(f), deep(f)), [w0, d0] = DEEP.has(a.m) ? [cross, long] : [long, cross], ws = wide(r) >= deep(r) ? ['back', 'front', 'left', 'right'] : ['left', 'right', 'back', 'front'];
      const pass = (ws, cuts = [1, 0.8, 0.62]) => { for (const cut of cuts) for (const w of ws) { if (stood() >= n) return; const s = model(a.m, w0 * cut, d0), [sw, sd] = size(s), A = w === 'front' || w === 'back', lo = A ? r[0] : r[1], hi = A ? r[2] : r[3]; if ((A ? deep(r) : wide(r)) < sd + 1.1) continue; for (let u = lo + sw / 2 + 0.35; u < hi - sw / 2 - 0.3 && stood() < n; u += 0.2) { const way = { front: [u - sw / 2, r[1] + sd + 0.13, u + sw / 2, r[1] + sd + 0.13 + 1], back: [u - sw / 2, r[3] - sd - 0.13 - 1, u + sw / 2, r[3] - sd - 0.13], left: [r[0] + sd + 0.13, u - sw / 2, r[0] + sd + 0.13 + 1, u + sw / 2], right: [r[2] - sd - 0.13 - 1, u - sw / 2, r[2] - sd - 0.13, u + sw / 2] }[w]; if (L.pieces.some((p) => !p.flat && p.z0 < 1.9 && over(p.rect, way))) continue; const p = backTo(s, r, w, u, { gap: 0.12, role: 'machine' }); if (p) { p.main = a.id; keep.push(Object.assign([A ? [r[0], way[1], r[2], way[3]] : [way[0], r[1], way[2], r[3]], 1.95], { of: a.id })); u += sw + 0.5; } } } };
      // (from its long walls first; where that leaves most of them out, from the short ones, then small ones: what holds more stays)
      const P0 = L.pieces.slice(), K0 = keep.slice(), back = (P, K) => { L.pieces.splice(0, L.pieces.length, ...P); keep.splice(0, keep.length, ...K); }; pass(ws); let best = stood();
      for (const [w, c] of [[ws.slice(2).concat(ws.slice(0, 2))], [ws, [0.62]]]) if (best < n / 2) { const P1 = L.pieces.slice(), K1 = keep.slice(); back(P0, K0); pass(w, c); if (stood() <= best) back(P1, K1); else best = stood(); }
      // (a pump room too small for more of those: pumps on one base each, along what wall is left)
      if (UI.SMALL[a.m]) for (const w of ws) if (stood() < n / 2) for (const p of run(r, w, () => thing(UI.SMALL[a.m]), { space: 0.4, start: 0.3, most: Math.ceil(n / 2) - stood(), role: 'machine' })) p.main = a.id;
    };
    const step = (a) => {
      const r = inside(a), row = ((MB.factoryRules || {}).MACHINES || {})[a.m], stock = row && row.stock, was = L.pieces.length;
      if (stock || !(MACH[a.m] || SETS[a.m])) { if (a.cold) ROOMS.cold(r, a); else (HALLS[stock] || HALLS.floorstock)(Object.assign({}, a, { along: wide(r) > deep(r) ? 'u' : 'v' }), r); for (const p of L.pieces.slice(was)) p.main = a.id; return; }
      const l = (a.fit || []).map((f) => [f, frontOf(a, r, f, DEEP.has(a.m))]);
      for (const [f, fr] of l) if (MACH[a.m]) machine(a, f, fr); else set(a, f, fr);
      for (const [f, fr] of l) if (fr.free > 0.1) keep.push(Object.assign([before(f, fr.n, Math.min(0.7, fr.free - 0.02)), 1.95], { of: a.id })); // (floor to work at it from)
    };
    // along its walls: what the work needs, fire extinguishers
    const skirt = (a, list, o = {}) => {
      const r = inside(a), sides = a.open ? edge(a, { sides: true }) : WS, fire = one('fire', () => L.roll('utility', 'stockroom', { kind: ['extinguisher'] })), once = new Set(); let i = Math.floor(R() * list.length);
      for (const w of sides) {
        const A = w === 'front' || w === 'back', lo = A ? r[0] : r[1], hi = A ? r[2] : r[3]; for (let u = lo + 1.6; u < hi - 0.5; u += 16) backTo(fire, r, w, u, { z: L.fp(fire).mount === 'wall' ? Math.max(0, 0.95 - L.fp(fire).mn[2]) : 0, role: 'extinguisher', walled: true });
        const got = run(r, w, () => { for (let j = 0; j < list.length; j++) { const name = list[i++ % list.length]; if (ONCE.test(name)) { if (once.has(name)) continue; once.add(name); } return thing(name); } return null; }, { space: o.space || 0.5, role: 'along the wall', most: o.most || 9, walled: true });
        // (at a depot, a yard, a dock: nothing where it leaves no way past what the room is for)
        if (U && a.kind === 'step') { const n = { front: [0, 1], back: [0, -1], left: [1, 0], right: [-1, 0] }[w], tight = new Set(got.filter((p) => { const q = p.rect, z = [q[0] + Math.min(0, n[0]) * 0.95, q[1] + Math.min(0, n[1]) * 0.95, q[2] + Math.max(0, n[0]) * 0.95, q[3] + Math.max(0, n[1]) * 0.95]; return L.pieces.some((m) => m.main === a.id && over(m.rect, z)); })); if (tight.size) L.pieces.splice(0, L.pieces.length, ...L.pieces.filter((p) => !tight.has(p))); }
      }
    };
    const ALL = ALONG[Q.kind] || ALONG.other, places = []; // (places: where vehicles would stand, none drawn)
    // a dock floor too narrow for lanes: pallets in twos and threes down the side away from the doors
    const waiting = (a, r) => {
      const on = () => L.pieces.reduce((n, p) => n + (!p.flat && p.z0 < 1.5 && p.rect[0] < r[2] && p.rect[2] > r[0] && p.rect[1] < r[3] && p.rect[3] > r[1] ? area(p.rect) : 0), 0); if (on() > area(r) * (area(r) < 40 ? 0.12 : 0.08)) return;
      const V = deep(r) > wide(r), lo = V ? r[1] : r[0], hi = V ? r[3] : r[2], near = L.pieces.find((p) => p.role === 'dock door' && p.rect[0] < r[2] + 1 && p.rect[2] > r[0] - 1 && p.rect[1] < r[3] + 1 && p.rect[3] > r[1] - 1), m = near ? mid(near.rect) : null, far = !m || (V ? m[0] < mid(r)[0] : m[1] < mid(r)[1]) ? 1 : -1, c = V ? (far > 0 ? r[2] - 0.75 : r[0] + 0.75) : far > 0 ? r[3] - 0.75 : r[1] + 0.75;
      let i = Math.floor(R() * 3); for (let u = lo + 1; u < hi - 0.8; u += i % 4 === 3 ? 2.2 : 1.35, i++) if (i % 4 !== 3 || R() < 0.3) put(thing('pallet'), V ? c : u, V ? u : c, V ? PI / 2 : 0, 0, { role: 'pallet', in: r });
      // (no room for those by the way past the doors: cartons and crates along the edge)
      if (on() < area(r) * 0.07) for (let u = lo + 0.6; u < hi - 0.5; u += 1.05) { const s = thing(['cartons', 'totes', 'crates'][i++ % 3]), d = size(s)[1], e = V ? (far > 0 ? r[2] - d / 2 - 0.03 : r[0] + d / 2 + 0.03) : far > 0 ? r[3] - d / 2 - 0.03 : r[1] + d / 2 + 0.03; put(s, V ? e : u, V ? u : e, V ? (far > 0 ? -PI / 2 : PI / 2) : far > 0 ? 0 : PI, 0, { role: 'goods waiting', in: r }); }
    };

    // ---- the other rooms -----------------------------------------------------------------------------------------------
    const line = (r, names, role) => { const ws = wide(r) >= deep(r) ? ['back', 'front', 'right', 'left'] : ['right', 'left', 'back', 'front']; for (const name of names) first(r, ws, thing(name), { role: role || name }); };
    const more = (r, names, most, space) => dress(r, names.map((n) => () => thing(n)), { most, space });
    const OTHER = {
      boiler: (r) => { line(r, area(r) > 26 ? ['boiler', 'boiler', 'heater', 'compressor', 'pumps'] : ['boiler', 'heater', 'compressor', 'pumps']); more(r, ['pipes', 'panel', 'toolcab', 'shelf'], 3, 0.3); },
      cooling: (r) => { line(r, ['compressor', 'compressor', 'pumps', 'airbox']); more(r, ['pipes', 'panel', 'bottles', 'shelf'], 3, 0.4); },
      power: (r) => { line(r, ['switch', 'switch', 'panel']); more(r, ['panel', 'switch', 'shelf'], 3, 0.4); },
      shop: (r) => { line(r, ['repair', 'lathe', 'toolcab', 'drill', 'welding']); more(r, ['toolboard', 'shelf', 'grinder', 'toolcab', 'trash'], 4, 0.3); },
      lab: (r) => { line(r, ['labbench', 'labbench', 'fumehood', 'labcase'], 'lab bench'); more(r, ['fridge', 'labbench', 'filer', 'eyewash', 'shelf'], 4, 0.3); },
      aid: (r) => { line(r, ['cot', 'handsink', 'filer', 'seat']); more(r, ['shelf', 'eyewash', 'trash'], 2, 0.6); },
      tasting: (r, a) => { ROOMS.break(r, a); more(r, ['barrel', 'kegs', 'barrel'], 3, 0.6); },
      battery: (r) => { const s = few(2, 'batt', () => L.roll('cleanline', 'factory', { kind: ['batteries'], look: [look] }, { w: 2.4 })); for (const w of ['back', 'left', 'right', 'front']) run(r, w, () => s, { space: 0.15, role: 'battery', most: 2 }); if (!L.pieces.some((p) => p.role === 'battery' && over(p.rect, r))) line(r, ['switch', 'switch']); more(r, ['eyewash', 'panel', 'shelf'], 2, 0.4); },
      meters: (r) => { line(r, ['switch', 'pipes', 'pumps', 'pipes']); more(r, ['panel', 'shelf', 'toolcab'], 2, 0.3); }, air: (r) => { line(r, ['compressor', 'compressor', 'airbox']); more(r, ['pipes', 'panel', 'shelf'], 2, 0.4); }, crane: (r, a) => ROOMS.guard(r, a), visitors: (r, a) => (ROOMS.training || ROOMS.break)(r, a),
      spares: (r, a) => ROOMS.supplies(r, a), plan: (r, a) => ROOMS.office(r, a),
    };
    const U = UTIL(Q) ? UI.kit(k, { thing, model, skirt, line, more, places, look }) : null; if (U) Object.assign(OTHER, U.OTHER); const along = (a) => (U ? U.along(a) : ALL);
    return {
      stands: [], places,
      hall() {
        if (U) { for (const a of hall) if (UI.LANES.test(a.kind)) U.lane(a); for (const a of hall) if (a.kind === 'step') { if (a.m === 'counters') U.till(inside(a)); step(a); } for (const a of hall) if (!UI.LANES.test(a.kind)) { if (a.kind !== 'step') U.wall(a, inside(a)); skirt(a, a.kind === 'step' ? along(a) : a.kind === 'travel' ? ALL : U.walk, a.kind === 'step' ? {} : a.kind === 'travel' ? { space: 0.6, most: 40 } : { space: Q.kind === 'depot' ? 0.9 : 1.2, most: 24 }); if (a.kind === 'aisle') U.cover(inside(a), U.walkhung, { on: edge(a, { sides: true }), space: 1.6 }); } return; }
        for (const a of hall) if (a.kind === 'step') step(a); else if (/dock floor/.test(a.kind)) { HALLS.staging(a, inside(a)); waiting(a, inside(a)); }
        for (const a of hall) skirt(a, ALL, a.kind === 'step' ? {} : { space: 1.4, most: 7 });
      },
      room(r, a) { if (a.kind === 'step') { if (U && a.m === 'counters') U.till(inside(a)); step(a); if (!a.cold) skirt(a, along(a)); else if (U) U.cold(inside(a)); return true; } const f = OTHER[a.kind] || (U && OTHER.after[a.kind] && ROOMS[a.kind]); if (!f) return false; f(r, a); if (U && OTHER.after && OTHER.after[a.kind]) OTHER.after[a.kind](r); hung(r, board(), 1.05, { role: 'board' }); return true; },
      mend(l) { for (const a of l) { L.zone = k.zoneOf(a); if (U && a.fit && a.fit.length && (MACH[a.m] || SETS[a.m])) { against(a); if (!a.cold) skirt(a, along(a)); else U.cold(inside(a)); } else step(a); } L.zone = 0; },
    };
  };

  FI.lacking = (plan, Q) => Q.rooms.filter((a) => a.kind === 'step' && plan.pieces.reduce((n, p) => n + (p.main === a.id ? 1 : 0), 0) < (UTIL(Q) && (MACH[a.m] || a.m === 'packbench') ? Math.max(1, Math.ceil((a.fit || []).length * 0.5)) : 1));
  FI.short = (plan, Q) => FI.lacking(plan, Q).length;
})(typeof window !== 'undefined' ? window : globalThis);
