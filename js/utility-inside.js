/* What the depots, yards, docks and ferry houses (js/utility-rules.js) have inside, for js/factory-inside.js: the lanes where
 * buses, streetcars, cable cars and train cars stand, the lane over a pit, the wash, the fuel; the shops and crew rooms by
 * them; a waiting hall, a bait shop, the ice and the scales. Only places for vehicles are marked, no vehicle is drawn.
 *   UI.KINDS          the kinds of place it knows
 *   UI.ask(rooms)     its rooms named as the other plants' are: 'step' for one with machines
 *   UI.kit(K, A)      { lane(a), room } K: the helpers of planOnce, A: those of js/factory-inside.js
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), UI = (MB.utilityInside = {}), PI = Math.PI;
  const wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], area = (r) => wide(r) * deep(r), over = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], r3 = (v) => Math.round(v * 1000) / 1000;
  UI.KINDS = ['depot', 'yard', 'dock', 'ferry'];
  UI.LANES = /^(lane|washlane|repair|service)$/;
  UI.ask = (rooms) => rooms.map((a) => (UI.LANES.test(a.kind) || a.kind === 'aisle' ? a : a.kind === 'cross' ? Object.assign({}, a, { kind: 'travel' }) : /^(air|boiler)$/.test(a.kind) ? Object.assign({}, a, { m: null, fit: [] }) : a.m ? Object.assign({}, a, { kind: 'step', was: a.kind }) : a));

  // small things: [family, style, what of it, size]
  UI.T = {
    bay: ['depotline', 'factory', { kind: ['bay'] }], medkit: ['firefix', 'museum', { kind: ['medkits'] }], hooks: ['hangboard', 'shop', { goods: ['helmets', 'keys'] }], linen: ['wardfix', 'hospital', { kind: ['linen'] }], supply: ['wardfix', 'hospital', { kind: ['supply'] }], stretcher: ['wardfix', 'hospital', { kind: ['stretcher'] }], cooler5: ['floorkit', 'floor', { kind: ['watercooler'] }], coats: ['floorkit', 'floor', { kind: ['coatrack'] }],
    study: ['berthfix', 'sailors', { kind: ['studydesk'] }], dryers: ['restroom', 'staff', { kind: ['dispensers'], dry: ['dryer'] }], weather: ['restfix', 'museum', { kind: ['weather'] }], lamps: ['firefix', 'museum', { kind: ['running'] }],
    pumpset: ['plantfix', 'museum', { kind: ['pumps'] }],
    pump: ['forecourt', 'museum', { kind: ['pump'] }], wiper: ['forecourt', 'museum', { kind: ['wiper'] }], airpost: ['forecourt', 'museum', { kind: ['air'] }], partswasher: ['garagemachine', 'shop', { kind: ['partswasher'] }], oildrain: ['garagemachine', 'shop', { kind: ['oildrain'] }], wastetank: ['garagemachine', 'shop', { kind: ['wastetank'] }], reels: ['garagemachine', 'shop', { kind: ['reels'] }], tirechanger: ['garagemachine', 'shop', { kind: ['tirechanger'] }],
    crane: ['shopcrane', 'shop', { look: ['folding', 'aframe'] }], tirepile: ['tirestack', 'works', { look: ['stacks', 'row', 'rack'] }], bigtires: ['restfix', 'museum', { kind: ['bigtires'] }], tirerack: ['storerack', 'shop', { kind: ['tires'] }], hose: ['hosereel', 'works', {}], oils: ['oildrums', 'shop', { look: ['row', 'rack', 'pallet'] }], rollcab: ['toolchest', 'shop', { kind: ['cart', 'cabinet'] }], benches: ['jobbench', 'works', { look: ['steel', 'drawers'] }, { w: 1.86, d: 0.75 }],
    chains: ['storerack', 'shop', { kind: ['chain'] }], route: ['planboard', 'works', { kind: ['route'], look: ['map', 'clips'] }, { w: 1.6 }], sander: ['depotline', 'factory', { kind: ['sander'] }, { w: 1.3, d: 1.2 }], bunks: ['berthfix', 'sailors', { kind: ['bunkpair'] }], firecot: ['firefix', 'museum', { kind: ['cot'] }], safe: ['office', 'store', { kind: ['safe'] }], coinsort: ['cribcounter', 'works', { look: ['steel', 'cabinet'] }], clothes: ['lockers', 'gym', {}], sofa: ['lounge', 'lounge', { kind: ['sofa', 'loveseat'], cover: ['vinyl', 'leather'] }],
    drinks: ['vending', 'street', { kind: ['drinks'] }], snacks: ['vending', 'office', { kind: ['snacks'] }], coffeebox: ['vending', 'street', { kind: ['coffee'] }], ticketbox: ['vending', 'street', { kind: ['ticket'] }], ticketdesk: ['reception', 'plain', { look: ['slab', 'panelled'] }, { length: 1.8 }], brochures: ['fixture', 'lobby', { kind: ['brochure'] }], news: ['merch', 'store', { kind: ['magazine', 'news'] }], map: ['restfix', 'museum', { kind: ['roadmap'] }], coinlockers: ['lockers', 'station', { kind: ['coin'] }], seats: ['wardfix', 'hospital', { kind: ['waitseats'] }, { w: 2.3 }],
    bagrack: ['backfix', 'blue', { kind: ['bagrack'] }], coffeebar: ['gasfix', 'museum', { kind: ['coffee'] }], doughnuts: ['gasfix', 'museum', { kind: ['doughnuts'] }], cooler: ['gasfix', 'museum', { kind: ['beer', 'coolrack'] }], gifts: ['shopwall', 'shop', { goods: ['gifts', 'local'] }], toys: ['shopwall', 'shop', { goods: ['toys', 'candles', 'sweets'] }], tee: ['showfront', 'stagehall', { kind: ['shirts'] }], potplant: ['fixture', 'lobby', { kind: ['plant'] }],
    lobsters: ['livetank', 'seafood', { kind: ['lobster', 'stack'] }], bait: ['baittank', 'tackle', {}], ices: ['icechest', 'tackle', {}], rods: ['rodrack', 'marine', { look: ['wall', 'slant'] }], rodring: ['rodrack', 'marine', { look: ['round', 'barrel'] }], tackle: ['shopwall', 'cottage', { goods: ['tackle'] }], lures: ['hangboard', 'cottage', { goods: ['lures'] }], landing: ['hangboard', 'cottage', { goods: ['nets'] }], pots: ['traps', 'tackle', {}], nets: ['craftfix', 'trade', { kind: ['nets'] }], ropes: ['dockfix', 'dock', { kind: ['ropedrums'] }], floats: ['dockfix', 'dock', { kind: ['buoys'] }], boots: ['dockfix', 'dock', { kind: ['kitcubby'] }], fishcase: ['market', 'fishmonger', { kind: ['fish'] }],
    icemaker: ['kitchen', 'diner', { kind: ['icemaker'] }], shopdesk: ['reception', 'plain', { look: ['slab', 'panelled'] }, { length: 1.4 }],
  };
  UI.MACH = { rails: ['depotline', 'rails'], roofdeck: ['depotline', 'roofdeck'], columns: ['depotline', 'columns'], saltbins: ['foodline', 'icebins'] };
  // small things in turn along the place of a machine; two rows of them back to back
  UI.SETS = { tires: ['tirepile', 'bigtires', 'tirerack'], livetanks: ['lobsters'], seats: ['seats'], counters: ['tackle', 'lures', 'rods', 'tackle', 'landing'] }; UI.SHOP = { ferry: ['gifts', 'news', 'toys', 'gifts'] };
  UI.SMALL = { heatex: 'pumpset', bigpumps: 'pumpset' };
  UI.DOUBLE = new Set(['livetanks', 'seats', 'counters']);
  UI.ALONG = {
    depot: ['toolcab', 'rollcab', 'shelf', 'trash', 'panel', 'hose', 'brooms', 'drums', 'chains', 'eyewash', 'bin'], repair: ['benches', 'toolcab', 'oildrain', 'partswasher', 'toolboard', 'reels', 'benches', 'wastetank', 'rollcab', 'trash'], wash: ['hose', 'drums', 'sander', 'bin', 'mopsink', 'brooms', 'hose', 'eyewash'], service: ['wastetank', 'reels', 'airpost', 'oils', 'trash', 'hose', 'wiper'], walk: ['trash', 'route', 'clothes', 'shelf', 'brooms', 'panel', 'drinks', 'bin'],
    walks: [['clothes', 'seat', 'clothes', 'clothes', 'trash'], ['seat', 'potplant', 'drinks', 'cooler5', 'seat', 'trash', 'potplant'], ['pipes', 'panel', 'toolcab', 'eyewash', 'pipes', 'brooms'], ['shelf', 'cartons', 'cart', 'totes', 'shelf', 'bin'], ['toolcab', 'toolboard', 'drums', 'brooms', 'rollcab', 'panel']], walkhung: [['route', 'hooks'], ['map', 'route'], ['toolboard', 'route'], ['route'], ['hooks', 'toolboard']],
    tires: ['tirechanger', 'tirerack', 'chains', 'rollcab'], shelves: ['shelf', 'cartons', 'rollcab', 'totes', 'shelf', 'bin'], lathes: ['benches', 'toolcab', 'toolboard', 'steel', 'trash', 'shelf'], trucksets: ['toolcab', 'chains', 'benches', 'steel', 'crane', 'toolboard', 'rollcab'], winding: ['toolcab', 'drums', 'benches', 'panel', 'toolboard', 'shelf', 'steel', 'eyewash', 'rollcab'], wood: ['shelf', 'toolcab', 'toolboard', 'steel', 'bin', 'trash'],
    yard: ['toolcab', 'panel', 'pipes', 'shelf', 'eyewash', 'drums', 'hose', 'brooms', 'bin', 'trash'], dock: ['hose', 'crates', 'boots', 'bin', 'totes', 'brooms', 'floats', 'mopsink', 'ropes', 'handsink'], ferry: ['trash', 'brochures', 'drinks', 'potplant', 'map', 'ticketbox', 'snacks', 'coinlockers', 'coffeebox', 'potplant'],
    bait: ['ices', 'rods', 'bait', 'tackle', 'floats', 'lures', 'rodring', 'boots', 'cooler', 'pots', 'landing', 'nets'], snack: ['coffeebar', 'cooler', 'doughnuts', 'news', 'drinks', 'gifts', 'trash', 'snacks', 'tee'],
  };

  UI.kit = (k, A) => {
    const { L, R, H, Q, pickH, inside, put, first, one, few, hung, size, keep, ROOMS, run, chairAt, desk, board, WS, shuffled, places, backTo, edge } = Object.assign({}, k, A), { thing, model, skirt, line, more } = A, rail = Q.rooms.find((a) => a.rail), T = UI.ALONG;
    // (how far apart the rails are, and what they lie in: one way for the whole place)
    const bed = pickH(/^cable/i.test((Q.rooms.find((a) => a.kind === 'lane') || {}).label || '') ? ['facwhite'] : Q.jp ? ['facsteel', 'facsteel', 'facgreen'] : ['facsteel', 'facblue', 'facgreen', 'facblue']), wide3 = Q.jp || bed === 'facwhite' ? 1.46 : 1.825;
    // a piece that lies on the floor, whatever else is there
    const lay = (s, c, a, z, role) => { L.zone = 0; const p = L.put(s, r3(c[0]), r3(c[1]), a, z || 0, { role }); if (p) p.flat = true; return p; };
    const mark = (a, places) => {
      const r = inside(a), q0 = places[0] || r, V = deep(q0) >= wide(q0), c = mid(q0), lo = V ? r[1] : r[0], hi = V ? r[3] : r[2], turn = V ? 0 : PI / 2;
      if (rail) { const len = hi - lo - 0.1, n = Math.max(1, Math.ceil(len / 24)), l = r3(len / n), s = one('rails' + l, () => L.roll('depotline', 'factory', { kind: ['rails'], look: [bed] }, { w: wide3, d: l })); for (let i = 0; i < n; i++) { const u = lo + 0.05 + (i + 0.5) * l; lay(s, V ? [c[0], u] : [u, c[1]], turn, 0, 'track'); } }
      else for (const q of places) { const w = Math.min(3.1, (V ? wide(r) : deep(r)) - 0.2), d = r3((V ? deep(q) : wide(q)) + 0.1), s = one('stand' + r3(w) + 'x' + d, () => L.roll('warefix', 'ware', { kind: ['lane'] }, { w: r3(w), d })); lay(s, mid(q), turn, 0, 'vehicle place'); }
      return { r, V, c, lo, hi, turn };
    };
    const { W, D } = k, stand = (a, q0) => { const q = [Math.max(q0[0], 1.05), Math.max(q0[1], 1.05), Math.min(q0[2], W - 1.05), Math.min(q0[3], D - 1.05)] /* (room to walk round it by the big doors) */; const s = { rect: q.map(r3), of: a.id }; places.push(s); keep.push([[q[0] - 0.1, q[1] - 0.1, q[2] + 0.1, q[3] + 0.1], 9]); };
    // what is worked with beside the vehicle over the pit: a row down its side, turned to it
    const beside = (o, q, side, names) => {
      const { r, V } = o, e = side < 0 ? (V ? r[0] : r[1]) : V ? r[2] : r[3], room = Math.abs(e - (V ? (side < 0 ? q[0] : q[2]) : side < 0 ? q[1] : q[3])) - 0.12, a = V ? (side < 0 ? PI / 2 : -PI / 2) : side < 0 ? PI : 0; let u = (V ? q[1] : q[0]) + 0.3, miss = 0, got = 0; const hi = (V ? q[3] : q[2]) - 0.2; let i = Math.floor(R() * names.length);
      while (u < hi && miss < names.length) { const name = names[i++ % names.length], s = name === 'roofdeck' ? (H > 4.6 && room >= 1.2 ? one('deck', () => L.roll('depotline', 'factory', { kind: ['roofdeck'], look: [A.look] }, { w: 5, d: 1.2, h: 3.3 })) : null) : name === 'columns' ? one('cols', () => L.roll('depotline', 'factory', { kind: ['columns'], look: [A.look] }, { w: 2.2, d: 1.15 })) : thing(name); if (!s) { miss++; continue; } const [w, d] = size(s); if (d > room || u + w > hi) { miss++; continue; } const c = e - side * (d / 2 + 0.02), p = put(s, V ? c : u + w / 2, V ? u + w / 2 : c, a, 0, { role: name === 'roofdeck' ? 'roof platform' : name === 'columns' ? 'lifting posts' : 'beside the pit' }); if (p) { got++; miss = 0; u += w + 0.6 + R() * 0.9; } else { miss++; u += 0.2; } }
      return got;
    };
    const washer = (o, q) => { const room = (o.V ? wide(o.r) : deep(o.r)) - 0.35, s = one('wash', () => L.roll('depotline', 'factory', { kind: ['washer'], look: [A.look] }, { w: Math.min(4.8, Math.max(3.8, r3(room))), d: 5.2, h: r3(Math.min(4.8, H - 0.2)) })), [w, d] = size(s), len = o.V ? deep(q) : wide(q); if (w > (o.V ? wide(o.r) : deep(o.r)) - 0.3 || d > len) return false; return !!put(s, ...mid(q), o.turn, 0, { role: 'washer' }); };
    // between every other pair of lanes: what is wanted beside a vehicle that stands there, a few steps apart, turned to it
    const gear = (a, o, places) => {
      const lanes = Q.rooms.filter((q) => q.kind === 'lane'), { V, lo, hi } = o, e = V ? a.rect[2] : a.rect[3], next = lanes.some((q) => q !== a && Math.abs((V ? q.rect[0] : q.rect[1]) - e) < 0.01); if (!next || !places.length) return;
      const gap = e - places.reduce((m, q) => Math.max(m, V ? q[2] : q[3]), 0) - 0.12, names = rail ? ['rollcab', 'drums', 'toolcab', 'bin', 'rollcab', 'trash'] : ['airpost', 'rollcab', 'airpost', 'drums', 'airpost', 'trash']; let k = Math.floor(R() * names.length);
      for (let u = lo + 3 + R() * 2; u < hi - 2.5; u += 6.5 + R() * 3) { const s = thing(names[k++ % names.length]); if (!s) continue; const [w, d] = size(s); if (d > gap) continue; const x = e - d / 2 - 0.03; put(s, ...(V ? [x, u] : [u, x]), V ? -PI / 2 : 0, 0, { role: 'lane gear' }); }
    };
    // desks down the middle of a room that is wide enough to walk round them
    const middle = (r, n, role) => { const V = deep(r) > wide(r), a = V ? PI / 2 : 0, s = desk(), [w, d] = size(s), m = mid(r), len = V ? deep(r) : wide(r); if (Math.min(wide(r), deep(r)) < d + 3) return; const k = Math.min(n, Math.floor((len - 1.8) / (w + 0.9))); for (let i = 0; i < k; i++) { const t = (i - (k - 1) / 2) * (w + 0.9); sit(put(s, ...(V ? [m[0], m[1] + t] : [m[0] + t, m[1]]), a, 0, { role })); } };
    // round the plant of a big depot: a workbench, spare pipe, drums
    // things hung along every wall that is left bare, some way apart
    const cover = (r, names, o = {}) => { let i = Math.floor(R() * names.length); for (const w of shuffled(o.on || WS)) { const A = w === 'front' || w === 'back', lo = (A ? r[0] : r[1]) + 0.15, hi = (A ? r[2] : r[3]) - 0.15; let u = lo + R() * 0.5; for (let k = 0; k < 400 && u < hi; k++) { const s = thing(names[i % names.length]), [sw] = size(s), z = L.fp(s).mount === 'wall' || o.high ? Math.max(0, (o.z || 1.15) - L.fp(s).mn[2]) : 0; if (u + sw > hi) { i++; if (k % names.length === names.length - 1) break; continue; } if (backTo(s, r, w, u + sw / 2, { z, role: 'on the wall', walled: true })) { u += sw + (o.space || 1.1); i++; } else u += 0.15; } } };
    // the long walls of a depot: posts with a colored plate every few steps, what they hold differs; tool boards and boards between them
    const pitch = 3.6 + 0.4 * pickH([0, 1, 2, 3, 4]), between = pickH([['toolboard', 'route'], ['route', 'toolboard', 'toolboard'], ['toolboard', 'chains'], ['route', 'weather', 'toolboard']]);
    const along = (a, r) => { if (Q.kind !== 'depot') return; const sides = edge(a, { sides: true }); for (const w of sides) { const A = w === 'front' || w === 'back', lo = A ? r[0] : r[1], hi = A ? r[2] : r[3]; if (hi - lo < 6) continue; for (let u = lo + pitch * 0.5, i = Math.floor(R() * 4); u < hi - 0.8; u += pitch / 2, i++) for (const e of [0, 0.5, -0.5]) if (backTo(thing(i % 2 ? between[(i >> 1) % between.length] : 'bay'), r, w, u + e, { role: i % 2 ? 'on the wall' : 'bay post', walled: true, z: i % 2 ? hangs(between[(i >> 1) % between.length]) : 0 })) break; } };
    // a cold store: a cooling unit high on its longest free wall with its pipes beside it, a rail round the walls that keeps the carts off
    const cold = (r, top = 4.3) => {
      if (L.pieces.some((p) => p.role === 'cold room fans' && over(p.rect, r))) return; const len = (w) => (w === 'front' || w === 'back' ? wide(r) : deep(r)), at = (w) => (w === 'front' || w === 'back' ? r[0] : r[1]), big = (n, kd, o) => one(n, () => L.roll('depotline', 'factory', { kind: [kd], look: [railLook] }, o));
      const fan = (w) => one('fan' + w, () => L.roll('warefix', 'ware', { kind: ['evaporator'], look: [fanLook] }, { w })); let units = 0; const most = Math.max(1, Math.min(3, Math.round(area(r) / 45)));
      for (const w of shuffled(WS).sort((p, q) => len(q) - len(p))) { const l = len(w), s = fan(l > 4.4 ? 2.6 : 1.7), [sw] = size(s), z = Math.min(H, top) - 0.86 - 0.1 * pick3, side = { front: -1, back: 1, left: 1, right: -1 }[w]; if (units >= most || l < sw + 0.3) continue; const n = Math.min(most - units, Math.max(1, Math.floor(l / 8)));
        for (let i = 0; i < n; i++) for (const e of [-0.8 * side, 0, -1.6 * side, 0.8 * side, 1.6 * side]) { const u = at(w) + ((i + 0.5) * l) / n + e; if (u - sw / 2 < at(w) + 0.05 || u + sw / 2 > at(w) + l - 0.05 || !backTo(s, r, w, u, { z, role: 'cold room fans' })) continue; units++; { const room = side > 0 ? at(w) + l - (u + sw / 2) : u - sw / 2 - at(w), pw = Math.min(n > 1 ? (l / n - sw) * 0.9 : 4, 4, Math.floor((room - 0.08) * 5) / 5); if (pw >= 1.2) backTo(big('pipes' + r3(pw), 'coldpipes', { w: r3(pw), d: 0.34, h: 0.52 }), r, w, u + side * (sw / 2 + pw / 2 + 0.01), { z: z + 0.08, role: 'cold room pipes' }); } break; } }
      for (const w of WS) for (let u = at(w) + 0.06; u < at(w) + len(w) - 1.25; ) { let ok = 0; for (const rw of [3, 2.4, 1.8, 1.2]) if (u + rw < at(w) + len(w) - 0.04 && backTo(big('bump' + rw, 'bumprail', { w: rw, d: 0.1, h: 0.52 + 0.06 * pick3 }), r, w, u + rw / 2, { z: 0.24, role: 'bumper rail', walled: true })) { ok = rw; break; } u += ok ? ok + 0.02 : 0.2; }
    };
    const pick3 = pickH([0, 1, 2, 3]), railLook = pickH(['facsteel', 'facgreen', 'facblue', 'facwhite']), fanLook = pickH(['depotblue', 'safetyorange', 'millgreen', 'bargered']);
    const hangs = (n) => { const f = L.fp(thing(n)); return f.mount === 'wall' ? Math.max(0, 1.1 - f.mn[2]) : 0; };
    // a washroom: stalls on every wall that has the room for them, a bench down the middle, lockers, dryers
    const washroom = (r) => {
      ROOMS.restrooms(r); const st = L.pieces.filter((p) => p.role === 'stall' && over(p.rect, r)), wc = L.pieces.find((p) => p.role === 'toilet' && over(p.rect, r)), most = Math.round(area(r) / 2.6); let n = st.length;
      if (st.length && wc) for (const w of shuffled(WS)) { const [sw, sd] = size(st[0].spec), A = w === 'front' || w === 'back', lo = A ? r[0] : r[1], hi = A ? r[2] : r[3]; for (let u = lo + sw / 2 + 0.05; u < hi - sw / 2 && n < most; ) { const c = { front: [u - sw / 2, r[1] + sd, u + sw / 2, r[1] + sd + 1.15], back: [u - sw / 2, r[3] - sd - 1.15, u + sw / 2, r[3] - sd], left: [r[0] + sd, u - sw / 2, r[0] + sd + 1.15, u + sw / 2], right: [r[2] - sd - 1.15, u - sw / 2, r[2] - sd, u + sw / 2] }[w], g = 'stall+' + a0++; if (c[0] < r[0] || c[1] < r[1] || c[2] > r[2] || c[3] > r[3] || L.pieces.some((p) => !p.flat && p.z0 < 1.9 && over(p.rect, c)) || !backTo(st[0].spec, r, w, u, { role: 'stall', group: g, gap: 0.004 })) { u += 0.15; continue; } backTo(wc.spec, r, w, u, { role: 'toilet', group: g }); n++; u += sw + 0.01; } }
      if (Math.min(wide(r), deep(r)) > 3) { const V = deep(r) > wide(r), s = thing('seat'), len = V ? deep(r) : wide(r), m = mid(r), [w] = size(s), k = Math.floor((len - 2) / (w + 0.8)); for (let i = 0; i < k; i++) { const t = (i - (k - 1) / 2) * (w + 0.8); put(s, ...(V ? [m[0], m[1] + t] : [m[0] + t, m[1]]), V ? PI / 2 : 0, 0, { role: 'bench', in: r, pad: 0.55 }); } }
      more(r, ['clothes', 'trash', 'clothes'], 5, 0.3); cover(r, ['dryers', 'dryers'], { space: 1.2 });
    }; let a0 = 0;
    const island = (r, name, n) => { const V = deep(r) > wide(r), s = thing(name), [w, d] = size(s), m = mid(r), len = V ? deep(r) : wide(r); if (Math.min(wide(r), deep(r)) < d + 2.6) return; const k = Math.min(n, Math.floor((len - 2.2) / (w + 0.7))); for (let i = 0; i < k; i++) { const t = (i - (k - 1) / 2) * (w + 0.7); put(s, ...(V ? [m[0], m[1] + t] : [m[0] + t, m[1]]), V ? PI / 2 : 0, 0, { role: 'machine', in: r, pad: 0.35 }); } };
    const plant = (r, what) => { island(r, what, 3); more(r, ['benches', 'pipes', 'drums', 'toolcab', 'shelf', 'panel', 'eyewash', 'hose', 'bin'], Math.min(9, 2 + Math.floor(area(r) / 7)), 0.35); };
    const lane = (a) => {
      let places = a.places || [];
      if (a.kind === 'service') { const r = inside(a), V = deep(r) > wide(r), f = a.fit || [], edge = (n) => f.reduce((m, q) => ((V ? mid(q)[0] < mid(r)[0] : mid(q)[1] < mid(r)[1]) === n ? (n ? Math.max(m, V ? q[2] : q[3]) : Math.min(m, V ? q[0] : q[1])) : m), n ? (V ? r[0] : r[1]) : V ? r[2] : r[3]), c = (edge(true) + edge(false)) / 2, len = Math.min(Q.jp ? 10.6 : 12.2, (V ? deep(r) : wide(r)) - 1), m = V ? mid(r)[1] : mid(r)[0]; places = [V ? [c - 1.3, m - len / 2, c + 1.3, m + len / 2] : [m - len / 2, c - 1.3, m + len / 2, c + 1.3]];
        const o = mark(a, places); if (/wash/i.test(a.label)) { washer(o, places[0]) || stand(a, places[0]); skirt(a, T.wash, { space: 0.8, most: 5 }); return; }
        stand(a, places[0]); for (const q of f) { const s = one('pump', () => thing('pump')); const t = V ? (mid(q)[0] < c ? PI / 2 : -PI / 2) : mid(q)[1] < c ? PI : 0; put(s, ...mid(q), t, 0, { role: 'fuel pump' }); } skirt(a, T.service, { space: 0.7, most: 6 }); return; }
      const o = mark(a, places), n = Math.floor(R() * 2);
      if (a.kind === 'washlane') { let did = false; places.forEach((q, i) => { if (!did && (i === n || i === places.length - 1) && washer(o, q)) did = true; else stand(a, q); }); along(a, inside(a)); skirt(a, T.wash, { space: 0.6, most: 24 }); return; }
      for (const q of places) stand(a, q);
      if (a.kind === 'repair') {
        for (const q of a.pits || []) { const d = r3(o.V ? deep(q) : wide(q)); lay(one('pit' + d, () => L.roll('restfix', 'museum', { kind: ['pit'], look: ['interstate'] }, { w: 1.12, d })), mid(q), o.turn, rail ? 0.0202 : 0, 'pit'); }
        const tools = rail ? ['roofdeck', 'toolcab', 'rollcab', 'crane', 'benches', 'partswasher'] : ['columns', 'toolcab', 'oildrain', 'roofdeck', 'crane', 'rollcab', 'reels', 'benches']; for (const q of places) { const s = R() < 0.5 ? -1 : 1; beside(o, q, s, tools) || beside(o, q, -s, tools); }
        along(a, inside(a)); skirt(a, T.repair, { space: 0.4, most: 40 }); return;
      }
      gear(a, o, places); along(a, inside(a)); skirt(a, T.depot, { space: 0.7, most: 40 });
    };

    // ---- rooms -----------------------------------------------------------------------------------------------------
    const table = (r, role = 'table') => ROOMS.break(r, {}) || role;
    const sit = (p) => { if (!p) return; const c = mid(p.rect), o = [Math.sin(p.a), -Math.cos(p.a)], e = Math.min(wide(p.rect), deep(p.rect)) / 2 + 0.33; chairAt(c[0] + o[0] * e, c[1] + o[1] * e, p.a + PI); };
    const OTHER = {
      crew: (r) => { table(r); first(r, shuffled(WS), thing('sofa'), { role: 'sofa' }); more(r, ['clothes', 'route', 'coffeebox', 'clothes'], 3, 0.3); },
      dispatch: (r, a) => { ROOMS.dispatch(r, a); middle(r, 4, 'desk'); },
      restrooms: (r) => washroom(r),
      after: {
        canteen: (r) => { more(r, ['drinks', 'snacks', 'seat', 'cooler5', 'trash'], 5, 0.8); cover(r, ['route', 'map'], { space: 2 }); }, training: (r) => { more(r, ['filer', 'coats', 'shelf', 'cooler5', 'seat'], 6, 0.6); cover(r, ['route', 'toolboard', 'map'], { space: 1.4 }); }, lockers: (r) => cover(r, ['route', 'dryers'], { space: 1.2 }), records: (r) => cover(r, ['route', 'map'], { space: 1.4 }), dispatch: (r) => { more(r, ['filer', 'shelf', 'coats', 'cooler5', 'filer'], 5, 0.5); cover(r, ['route', 'map'], { space: 1.2 }); },
        air: (r) => { plant(r, 'compressor'); cover(r, ['toolboard', 'route'], { space: 1.4 }); }, boiler: (r) => { plant(r, 'heater'); cover(r, ['toolboard', 'route'], { space: 1.4 }); },
        first: (r) => cover(r, ['medkit', 'hooks', 'dryers'], { space: 0.8 }), sleep: (r) => cover(r, ['hooks', 'route'], { space: 0.8 }), office: (r) => { more(r, ['filer', 'potplant', 'coats', 'shelf', 'filer', 'cooler5'], 4, 0.25); cover(r, ['route', 'map'], { space: 0.9 }); }, lab: (r) => { more(r, ['labbench', 'filer', 'shelf', 'eyewash', 'handsink', 'bottles', 'totes'], 6, 0.2); cover(r, ['hooks', 'toolboard'], { space: 0.8 }); },
        foreman: (r) => cover(r, ['route', 'hooks', 'map'], { space: 0.9 }), cash: (r) => cover(r, ['route', 'hooks'], { space: 1 }), broom: (r) => cover(r, ['hooks', 'toolboard'], { space: 0.8 }), counter: (r) => { more(r, ['filer', 'potplant', 'shelf'], 3, 0.3); cover(r, ['route', 'map'], { space: 0.9 }); }, stores: (r) => cover(r, ['hooks', 'route'], { space: 1.2 }), crew: (r) => cover(r, ['route', 'hooks'], { space: 1.4 }),
      },
      cash: (r) => { middle(r, 3, 'counting desk'); sit(first(r, shuffled(WS), desk(), { role: 'desk' })); line(r, ['coinsort', 'safe', 'filer'], 'counting'); more(r, ['filer', 'shelf', 'safe'], 3, 0.2); },
      foreman: (r, a) => { ROOMS.office(r, a); more(r, ['route', 'toolcab', 'filer'], 2, 0.4); },
      first: (r) => { line(r, area(r) > 14 ? ['cot', 'handsink', 'cot', 'filer', 'seat'] : ['cot', 'handsink', 'filer', 'seat']); more(r, ['supply', 'clothes', 'stretcher', 'linen', 'seat', 'trash', 'filer', 'cooler5'], 7, 0.3); },
      sleep: (r) => { const s = 'bunks'; for (const w of wide(r) >= deep(r) ? ['back', 'front'] : ['left', 'right']) run(r, w, () => thing(s), { space: 0.5, start: 0.1, role: 'bed', most: 5 }); more(r, ['clothes', 'study', 'seat', 'clothes', 'linen', 'potplant', 'cooler5'], 8, 0.25); },
      broom: (r) => { line(r, ['mopsink', 'brooms']); more(r, ['shelf', 'cartons', 'cart', 'bin', 'shelf', 'totes'], 5, 0.1); },
      stores: (r, a) => ROOMS.supplies(r, a),
      tickets: (r) => { const w = wide(r) >= deep(r) ? ['front', 'back'] : ['left', 'right']; const got = run(r, w[0], () => thing('ticketdesk'), { space: 0.5, start: 0.4, role: 'ticket desk', most: 3 }); if (!got.length) got.push(first(r, WS, desk(), { role: 'ticket desk' })); got.forEach(sit); line(r, ['safe', 'filer']); more(r, ['brochures', 'filer', 'shelf', 'clothes'], 4, 0.3); hung(r, board(), 1.1, { role: 'board' }); },
      bags: (r) => { more(r, ['bagrack', 'shelf', 'bagrack', 'coinlockers', 'cartons', 'bagrack'], 7, 0.12); if (area(r) > 9) sit(first(r, WS, desk(), { role: 'desk' })); },
      ice: (r) => { line(r, ['icemaker', 'icemaker', 'ices']); more(r, ['icemaker', 'crates', 'totes', 'bin', 'hose'], 4, 0.25); cold(r, 2.9); },
      scales: (r) => { sit(first(r, shuffled(WS), desk(), { role: 'desk' })); first(r, shuffled(WS), one('fscale', () => L.roll('depotline', 'factory', { kind: ['sorttable'], look: [A.look] }, { w: 2.2, d: 1.2 })), { role: 'scale' }); more(r, ['filer', 'crates', 'boots', 'shelf', 'crates'], 4, 0.3); hung(r, board(), 1.1, { role: 'board' }); },
    };
    // (the front of a shop: its counter with a stool behind it, near the way in)
    const till = (r) => { const p = first(r, shuffled(WS), one('shopdesk', () => thing('shopdesk')), { role: 'shop counter', gap: 0.95 }); return p; };
    const theme = pickH([0, 1, 2, 3, 4]);
    return { lane, OTHER, till, cover, cold, wall: along, walk: T.walks[theme], walkhung: T.walkhung[theme], along: (a) => (a.m && a.m === 'counters' ? (Q.kind === 'ferry' ? T.snack : T.bait) : (Q.kind === 'depot' && T[a.m]) || T[Q.kind]) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
