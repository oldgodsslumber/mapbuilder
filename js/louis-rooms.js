/* The rooms of Louis' (js/louis-design.js, LOUIS_CASINO_PLAN.md): cellar, two palace floors, the hotel floors over them, the
 * stairs and elevators through all of it. So far walls, doors, floors and lamps (js/inside.js N.askBare); what stands in
 * them comes later, room by room.
 *   MB.louis.rooms(P)   design.inside, in the design's meters. P: MB.louis.PLAN. Everything below is in the plan's own.
 * who: 'public', 'guest' (behind a room key), 'staff', or 'secure' (the money: cage, vault, count room and the way into it).
 * A door is drawn once, D(floor, from, to, ..), and given to both rooms it joins; its leaf hangs in `to`.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Lo = MB.louis, r2 = (v) => Math.round(v * 100) / 100;
  // the plain finishes: walls, floor, ceiling, lamps
  const CREAM = 0xefe6d2, WHITE = 0xf4efe4, GOLD = 0xc2a058, OAK = 0x6e4a2c, STEEL = 0x848c8a, IRON = 0x2c2a28;
  const batten = { kind: 'batten', form: 'tubes', temp: 'neutral', every: 5 }, panel = { kind: 'troffer', form: 'opal', temp: 'soft', every: 4 }, can = { kind: 'downlight', form: 'baffle', temp: 'warm', every: 2.6 }, chand = (every, z) => ({ kind: 'chandelier', form: 'arms', temp: 'warm', finish: 'brass', glow: 'cream', every, ...(z ? { z } : {}) });
  const F = {
    palace: { finish: { wall: CREAM, ceiling: WHITE, floorMat: 'floor.marble-slab.0', light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    parquet: { finish: { wall: 0xe9dfca, ceiling: WHITE, floorMat: 'floor.wood-herringbone.0', floor: 0xb48554, light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    royal: { finish: { wall: 0x9fb0c2, ceiling: WHITE, floorMat: 'floor.parquet.0', floor: 0xa9784a, light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    great: { finish: { wall: CREAM, ceiling: WHITE, floorMat: 'floor.marble-cabochon.0', light: { gain: 3.2 } }, lamp: chand(7, 6.6) },
    wash: { finish: { wall: 0xf0ede4, ceiling: WHITE, floorMat: 'floor.hex.0', light: { gain: 1.4 } }, lamp: panel },
    office: { finish: { wall: 0xe6e2d6, ceiling: WHITE, floorMat: 'floor.vct.2', light: { gain: 1.4 } }, lamp: panel },
    staff: { finish: { wall: 0xdcdcd2, ceiling: 0xeceae2, floorMat: 'floor.vct.2', light: { gain: 1.3 } }, lamp: batten },
    kitchen: { finish: { wall: 0xf6f8f8, ceiling: 0xf8f8f6, floorMat: 'floor.quarry.0', low: { color: 0xf4f6f6, top: 2.6, mat: 'floor:floor.tile.0#f6f8f8' }, light: { gain: 2.1 } }, lamp: { kind: 'troffer', form: 'opal', temp: 'neutral', every: 3.4 } },
    store: { finish: { wall: 0xcfcdc4, ceiling: 0xdedcd4, floorMat: 'floor.sealed-concrete.0', light: { gain: 1.3 } }, lamp: batten },
    secure: { finish: { wall: 0xc9ced0, ceiling: 0xe6e6e2, floorMat: 'floor.polished-concrete.0', light: { gain: 1.4 } }, lamp: panel },
    cellar: { finish: { wall: 0xb9b2a4, ceiling: 0x9d978b, floorMat: 'floor.sealed-concrete.0', light: { gain: 1.3 } }, lamp: batten },
    vault: { finish: { wall: 0xb09a7c, ceiling: 0x9c8a70, floorMat: 'floor.quarry.0', light: { gain: 1.4 } }, lamp: { kind: 'lantern', form: 'gaslamp', finish: 'black', temp: 'warm', glow: 'cream', every: 4 } },
    guest: { finish: { wall: 0xe7dcc6, ceiling: WHITE, floorMat: 'floor.wood-strip.0', light: { gain: 1.7 } }, lamp: { kind: 'pendant', form: 'schoolhouse', finish: 'brass', temp: 'warm', glow: 'cream', every: 4 } },
    bath: { finish: { wall: 0xeeeae0, ceiling: WHITE, floorMat: 'floor.marble-slab.0', light: { gain: 1.4 } }, lamp: { kind: 'pendant', form: 'globe', finish: 'brass', temp: 'warm', glow: 'white', every: 3 } },
  };

  // rooms furnished so far, and the color each wears
  const FIT = { casino: 'blue', mirrors: 'blue', arcade: 'white', kings: 'crimson', cards: 'green', salon: 'blue', desk: 'white', lounge: 'green', lobby: 'blue', garden: 'green', phones: 'crimson', pass: 'white', lifts: 'white', balcony: 'white', gallery: 'blue', side2: 'white', cafe: 'green', pantry: 'white', rien: 'white', rpantry: 'white', kitchen: 'white', banquet: 'crimson', bkitchen: 'white', theater: 'blue', foyer: 'blue', stage: 'blue' };
  const OWN = ['gallery', 'balcony', 'side2', 'pantry', 'rpantry', 'kitchen', 'bkitchen', 'stage']; // (these keep the lamps they had)

  Lo.rooms = (P) => {
    const X = -P.W / 2, Y = -P.D / 2, to = (r) => [r2(r[0] + X), r2(r[1] + Y), r2(r[2] + X), r2(r[3] + Y)], out = [], by = new Map(), FH = P.FH;
    const Z = (id, floor, name, rect, look, who, more = {}) => { const { tall, repeat, ...rest } = more, L = F[look], z = { id, floor, hall: true, name, who, rect, seed: out.length + 1, ...(tall ? { tall } : {}), ...(repeat ? { repeat } : {}), bare: { finish: L.finish, lamp: L.lamp, doors: [], views: [], walls: [], blocks: [], ...rest } }; out.push(z); by.set(id, z); return z; };
    // kind: 'open' (nothing in it), 'wood', 'steel'
    const HANG = { wood: { steel: true, color: OAK }, palace: { steel: true, color: 0xe9dfc8 }, steel: { steel: true, color: STEEL } };
    const D = (a, b, x, y, w = 1.1, kind = 'wood', top) => { const d = { x, y, w, ...(top ? { top } : {}) }; by.get(a).bare.doors.push(d); by.get(b).bare.doors.push(kind === 'open' ? d : Object.assign({}, d, { hang: HANG[kind === 'wood' && (FIT[a] || FIT[b]) ? 'palace' : kind] })); };
    const S = (id, floor, top, shaft, name, rect, face, more = {}) => out.push({ id, floor, to: top, shaft, name, rect, face, seed: out.length + 1, ...(shaft === 'stairwell' ? { long: P.STAIR } : {}), ...more });
    const block = (z, rect, z0, z1, color, more = {}) => by.get(z).bare.blocks.push({ rect, z0, z1, color, ...more });
    // (a rail along x, or y, from a to b, on the line c, toward the side s of it: js/inside-plan.js KITS)
    const rail = (z, alongX, a, b, c, s) => { const l = [Math.min(c, c + s * 0.09), Math.max(c, c + s * 0.09)]; block(z, alongX ? [a, l[0], b, l[1]] : [l[0], a, l[1], b], 0, 1.07, GOLD, { kit: 'rail' }); };
    // an upper room (up, on floor k's level) open to a tall one beside it (low) over a rail: along x at y = c, or along y
    // at x = c; s: the side of c the upper one is on. Its slab's edge, the piers at its ends and the beam over it on both
    const overlook = (up, low, alongX, c, s, mids, w, head) => {
      for (const m of mids) {
        const [x, y] = alongX ? [m, c] : [c, m]; by.get(up).bare.views.push({ x, y, w, sill: 0, head }); by.get(low).bare.views.push({ x, y, w, sill: FH, head: FH + head });
        for (const [z, t, z0] of [[up, s, 0], [low, -s, FH]]) { const R = (p, q, d) => { const e = c + t * d, l = [Math.min(c, e), Math.max(c, e)]; return alongX ? [p, l[0], q, l[1]] : [l[0], p, l[1], q]; }, a = m - w / 2, b = m + w / 2; block(z, R(a, b, 0.07), z0 - 0.3, z0 + 0.012, WHITE, { soft: true }); block(z, R(a, b, 0.07), z0 + head - 0.02, z0 + head + 0.16, WHITE, { soft: true }); for (const [p, q] of [[a - 0.12, a + 0.03], [b - 0.03, b + 0.12]]) block(z, R(p, q, 0.1), z0, z0 + head + 0.16, WHITE, { soft: true }); }
        rail(up, alongX, m - w / 2, m + w / 2, c + s * 0.07, s);
      }
    };
    const [C1, C2] = P.CORES, right = C1.stairs, left = C2.stairs;

    // ---- the ground floor ------------------------------------------------------------------------------------------
    Z('cafe', 0, 'The Little Peasant', [0, 0, 18, 18], 'parquet', 'public'); Z('salon', 0, 'Salon bar', [18, 0, 32, 9], 'royal', 'public'); Z('pantry', 0, 'Pantry', [18, 9, 24.1, 18], 'kitchen', 'staff', { lamp: Object.assign({}, panel, { every: 3 }) }); Z('cards', 0, 'Card room', [24.1, 9, 32, 18], 'royal', 'public');
    Z('mirrors', 0, 'Hall of Mirrors', [32, -1.5, 60, 14], 'great', 'public', { tall: 2 }); Z('arcade', 0, 'Arcade', [32, 14, 60, 18], 'palace', 'public', { lamp: chand(5.6, 4.4) });
    Z('desk', 0, 'Hotel desk', [60, 11, 78, 18], 'palace', 'public'); Z('lounge', 0, 'Hotel lounge', [60, 0, 67, 11], 'palace', 'public', { lamp: chand(5, 3.9) }); Z('rien', 0, 'Rien', [67, 0, 78, 11], 'royal', 'public'); Z('bell', 0, 'Bell office', [78, 7, 92, 12], 'office', 'staff'); Z('bags', 0, 'Bag room', [82, 12, 92, 18], 'staff', 'staff', { lamp: Object.assign({}, batten, { every: 2.6 }) }); Z('pass', 0, 'Way to the elevators', [78, 12, 82, 18], 'palace', 'public', { lamp: can });
    Z('lobby', 0, 'Elevator lobby', [77.4, 18, 85.9, 22.2], 'palace', 'public', { lamp: chand(4, 3.9) }); Z('garden', 0, 'Garden hall', [85.9, 18, 92, 30.2], 'palace', 'public', { lamp: chand(5, 3.9) }); Z('lifts', 0, 'Elevators', [77.4, 28, 85.9, 30.2], 'palace', 'public', { lamp: can }); Z('phones', 0, 'Quiet room', [80.4, 22.2, 85.9, 25.8], 'parquet', 'public', { lamp: can });
    Z('casino', 0, 'Casino', [14, 18, 77.4, 42], 'great', 'public', { tall: 2, finish: Object.assign({}, F.great.finish, { floorMat: 'floor.marble-cabochon.1' }), lamp: chand(7.95, 6.8) }); Z('kings', 0, 'King’s Chamber', [0, 18, 14, 27.8], 'royal', 'public');
    Z('back', 0, 'Service hall', [0, 27.8, 14, 30.2], 'staff', 'staff'); Z('strip', 0, 'Side hall', [0, 30.2, 2.4, 42], 'staff', 'staff'); Z('store', 0, 'Floor store', [2.4, 30.2, 8.1, 36.2], 'store', 'staff'); Z('women', 0, 'Women’s restroom', [2.4, 36.2, 14, 39.1], 'wash', 'public', { lamp: Object.assign({}, panel, { every: 2.9 }) }); Z('men', 0, 'Men’s restroom', [2.4, 39.1, 14, 42], 'wash', 'public', { lamp: Object.assign({}, panel, { every: 2.9 }) });
    Z('cage', 0, 'Cashiers’ cage', [77.4, 30.2, 84, 42], 'secure', 'secure'); Z('vault', 0, 'Vault', [84, 30.2, 92, 42], 'secure', 'secure');
    Z('hall', 0, 'Staff hall', [0, 42, 92, 44.4], 'staff', 'staff'); Z('kitchen', 0, 'Kitchen', [0, 44.4, 16, 56], 'kitchen', 'staff'); Z('dock', 0, 'Dock', [16, 44.4, 27, 56], 'store', 'staff'); Z('exit1', 0, 'Staff way out', [27, 44.4, 29.4, 56], 'staff', 'staff'); Z('lockers', 0, 'Staff lockers', [29.4, 44.4, 41, 56], 'staff', 'staff'); Z('dining', 0, 'Staff dining room', [41, 44.4, 56, 56], 'office', 'staff'); Z('security', 0, 'Security', [56, 44.4, 67.6, 56], 'office', 'staff'); Z('exit2', 0, 'Way out by security', [67.6, 44.4, 70, 56], 'staff', 'staff');
    Z('trap', 0, 'Count room entry', [70, 44.4, 73.2, 50.2], 'secure', 'secure', { lamp: Object.assign({}, panel, { every: 3 }) }); Z('carts', 0, 'Cash carts', [70, 50.2, 73.2, 56], 'secure', 'secure', { lamp: Object.assign({}, panel, { every: 3 }) }); Z('count', 0, 'Count room', [73.2, 44.4, 92, 56], 'secure', 'secure');
    D('cafe', 'salon', 18, 4.5, 2.4, 'open', 2.8); D('casino', 'cafe', 16, 18, 1.8); D('salon', 'mirrors', 32, 2.2, 1.8, 'open', 2.8); D('salon', 'cards', 28, 9, 1.6, 'open', 2.8); D('cards', 'arcade', 32, 16, 1.8, 'open', 2.8); D('casino', 'cards', 28, 18, 1.8);
    D('pantry', 'cafe', 18, 10.5); D('pantry', 'salon', 20, 9); D('pantry', 'cards', 24.1, 11);
    D('mirrors', 'arcade', 46, 14, 22.6, 'open', 4.6); for (const x of [37, 46, 55]) D('arcade', 'casino', x, 18, 5, 'open', 4.2);
    D('mirrors', 'lounge', 60, 2.2, 1.8, 'open', 2.8); D('lounge', 'desk', 63.5, 11, 4.4, 'open', 3.2); D('lounge', 'rien', 67, 5, 1.6, 'open', 2.8); D('arcade', 'desk', 60, 16, 1.8, 'open', 2.8); D('desk', 'casino', 69, 18, 3, 'open', 3.2); D('desk', 'pass', 78, 15, 2.4, 'open', 2.8); D('pass', 'bell', 80, 12, 1.1); D('pass', 'bags', 82, 15.6, 1.1); D('bell', 'bags', 84, 12, 1.5);
    D('pass', 'lobby', 79.9, 18, 2.8, 'open', 2.8); D('lobby', 'casino', 77.4, 20.1, 2.8, 'open', 3.2); D('lobby', 'garden', 85.9, 20.1, 3.4, 'open', 3.2); D('garden', 'lifts', 85.9, 29.1, 1.9, 'open', 2.8); D('lifts', 'casino', 77.4, 29.1, 1.9, 'open', 2.8); D('lobby', 'phones', 83, 22.2, 1.6, 'open', 2.6);
    D('casino', 'kings', 14, 23, 1.8); D('back', 'kings', 5, 27.8); D('back', 'casino', 14, 29.1); D('back', 'strip', 1.2, 30.2, 2, 'open', 2.4); D('back', 'store', 5, 30.2, 1.5, 'steel'); D('casino', 'women', 14, 37.6, 1.1, 'open'); D('casino', 'men', 14, 40.5, 1.1, 'open');
    D('strip', 'hall', 1.2, 42, 2, 'open', 2.4); for (const x of [30, 61.5]) D('hall', 'casino', x, 42, 1.5); D('hall', 'cage', 80.5, 42, 1.1, 'steel'); D('cage', 'vault', 84, 36, 1.2, 'steel');
    for (const [z, x, w, k] of [['kitchen', 5, 1.5, 'steel'], ['kitchen', 13, 1.5, 'steel'], ['dock', 21.5, 1.8, 'steel'], ['exit1', 28.2, 1.8, 'open'], ['lockers', 35, 1.1, 'steel'], ['dining', 48.5, 1.6, 'open'], ['security', 62, 1.1, 'steel'], ['exit2', 68.8, 1.8, 'open'], ['trap', 71.6, 1.1, 'steel']]) D('hall', z, x, 44.4, w, k, k === 'open' ? 2.4 : 0);
    D('trap', 'count', 73.2, 47.4, 1.1, 'steel'); D('count', 'carts', 73.2, 53, 1.1, 'steel');
    // (the cashiers' windows: over a counter, onto the casino)
    for (const y of [32.4, 34.9, 37.4, 39.9]) { for (const z of ['cage', 'casino']) by.get(z).bare.views.push({ x: 77.4, y, w: 1.5, sill: 1.1, head: 2.3 }); block('cage', [77.4, y - 0.95, 77.95, y + 0.95], 1.02, 1.1, 0xd8d0c0); block('casino', [77.05, y - 0.95, 77.4, y + 0.95], 1.02, 1.1, 0xd8d0c0); }
    // (the casino's columns, 8 m apart; the hall's two stairs up to the balcony, 31 steps with a landing half way)
    const bay = 63.4 / 8; for (let i = 1; i < 8; i++) for (const y of [26, 34]) { const x = 14 + bay * i; block('casino', [x - 0.35, y - 0.35, x + 0.35, y + 0.35], 0, 10.7, WHITE); block('casino', [x - 0.46, y - 0.46, x + 0.46, y + 0.46], 0, 0.3, 0xe2d8c2); block('casino', [x - 0.5, y - 0.5, x + 0.5, y + 0.5], 9.9, 10.7, 0xe2d8c2, { soft: true }); }
    for (const [a, b, open] of [[32.06, 34.3, 1], [57.7, 59.94, -1]]) block('mirrors', [a, 4.68, b, 14], 0, FH, 0xe8e0cc, { kit: 'steps', n: 31, open, rail: GOLD });

    // ---- the second floor --------------------------------------------------------------------------------------------
    Z('banquet', 1, 'Let Them Eat', [0, 0, 32, 18], 'parquet', 'public', { lamp: chand(6, 3.9) }); Z('bkitchen', 1, 'Banquet kitchen', [0, 18, 14, 27.8], 'kitchen', 'staff'); Z('balcony', 1, 'Balcony', [32, 14, 60, 18], 'palace', 'public', { lamp: chand(5.6, 3.9) });
    Z('foyer', 1, 'Theater foyer', [60, 14, 81.2, 18], 'palace', 'public', { lamp: chand(5, 3.9) }); Z('theater', 1, 'Après Moi', [60, 0, 81.2, 14], 'royal', 'public'); Z('stage', 1, 'Backstage', [81.2, 0, 92, 18], 'staff', 'staff');
    Z('lobby2', 1, 'Elevator lobby', [77.4, 18, 85.9, 22.2], 'palace', 'public', { lamp: chand(4, 3.9) }); Z('garden2', 1, 'Garden landing', [85.9, 18, 92, 30.2], 'palace', 'public'); Z('lifts2', 1, 'Elevators', [77.4, 28, 85.9, 30.2], 'palace', 'public', { lamp: can }); Z('phones2', 1, 'Quiet room', [80.4, 22.2, 85.9, 25.8], 'parquet', 'public', { lamp: can });
    Z('side2', 1, 'Side gallery', [77.4, 30.2, 81.4, 45], 'palace', 'public', { lamp: chand(4, 3.9) }); Z('gallery', 1, 'Gallery', [14, 42, 77.4, 45], 'palace', 'public', { lamp: chand(7.95, 3.9) }); Z('women2', 1, 'Women’s restroom', [81.4, 30.2, 92, 33.3], 'wash', 'public', { lamp: Object.assign({}, panel, { every: 3 }) }); Z('men2', 1, 'Men’s restroom', [81.4, 33.3, 92, 36.4], 'wash', 'public', { lamp: Object.assign({}, panel, { every: 3 }) }); Z('execs', 1, 'Executive offices', [81.4, 36.4, 92, 45], 'office', 'staff');
    Z('back2', 1, 'Service hall', [0, 27.8, 14, 30.2], 'staff', 'staff'); Z('strip2', 1, 'Side hall', [0, 30.2, 2.4, 45], 'staff', 'staff'); Z('linen2', 1, 'Linen store', [2.4, 30.2, 8.1, 36.2], 'store', 'staff'); Z('manager', 1, 'Manager’s office', [2.4, 36.2, 14, 41.9], 'office', 'staff'); Z('landing2', 1, 'Staff landing', [2.4, 41.9, 14, 45], 'staff', 'staff');
    Z('hall2', 1, 'Upper staff hall', [0, 45, 92, 47], 'staff', 'staff'); const ROOMS = [['wardrobe', 'Wardrobe', 0, 13.5, 'staff'], ['slots', 'Slot workshop', 13.5, 26.5, 'store'], ['dress1', 'Dressing room 1', 26.5, 33, 'office'], ['dress2', 'Dressing room 2', 33, 40, 'office'], ['cameras', 'Camera room', 40, 58.5, 'office'], ['offices', 'Casino offices', 58.5, 71.5, 'office'], ['meeting', 'Meeting room', 71.5, 84.4, 'office'], ['records', 'Records', 84.4, 92, 'office']]; for (const [id, name, a, b, look] of ROOMS) { Z(id, 1, name, [a, 47, b, 56], look, 'staff'); D('hall2', id, r2((a + b) / 2), 47, id === 'slots' || id === 'wardrobe' ? 1.5 : 1.1, 'steel'); }
    D('balcony', 'banquet', 32, 16, 1.8); D('balcony', 'foyer', 60, 16, 2.8, 'open', 2.8); D('foyer', 'theater', 65, 14, 1.8); D('foyer', 'theater', 71.5, 14, 1.8); D('foyer', 'lobby2', 79.7, 18, 2.8, 'open', 2.8); D('stage', 'theater', 81.2, 4, 1.5); D('stage', 'foyer', 81.2, 16.4);
    D('lobby2', 'garden2', 85.9, 20.1, 3.4, 'open', 3.2); D('garden2', 'lifts2', 85.9, 29.1, 1.9, 'open', 2.8); D('lobby2', 'phones2', 83, 22.2, 1.6, 'open', 2.6); D('lifts2', 'side2', 79.4, 30.2, 2.8, 'open', 2.8); D('side2', 'gallery', 77.4, 43.5, 2.4, 'open', 2.8); D('side2', 'women2', 81.4, 31.8, 1.1, 'open'); D('side2', 'men2', 81.4, 34.8, 1.1, 'open'); D('side2', 'execs', 81.4, 41);
    D('bkitchen', 'banquet', 3.5, 18, 1.1); D('bkitchen', 'banquet', 11, 18, 1.1); D('back2', 'bkitchen', 5, 27.8, 1.5, 'steel'); D('back2', 'strip2', 1.2, 30.2, 2, 'open', 2.4); D('back2', 'linen2', 5, 30.2, 1.1, 'steel'); D('strip2', 'manager', 2.4, 39, 1.1); D('strip2', 'landing2', 2.4, 43.5, 1.8, 'open', 2.4); D('strip2', 'hall2', 1.2, 45, 2, 'open', 2.4); D('landing2', 'hall2', 8, 45, 1.8, 'open', 2.4); D('landing2', 'gallery', 14, 43.5); D('hall2', 'gallery', 45.7, 45); D('hall2', 'execs', 87, 45);
    // (over the hall and over the casino; the heads of the two stairs)
    overlook('balcony', 'mirrors', true, 14, 1, [46], 22.6, 3.9); for (const x of [33.3, 58.7]) { by.get('mirrors').bare.views.push({ x, y: 14, w: 1.9, sill: FH, head: FH + 2.8, pass: true }); by.get('balcony').bare.doors.push({ x, y: 14, w: 1.9, top: 2.8 }); }
    overlook('balcony', 'casino', true, 18, -1, [37, 46, 55], 6.4, 3.4); overlook('gallery', 'casino', true, 42, 1, Array.from({ length: 8 }, (_, i) => 14 + bay * (i + 0.5)), 7, 3.4); overlook('side2', 'casino', false, 77.4, 1, [33.4, 38.6], 4.4, 3.4);

    // (what is seen from one of the big rooms, however far off: js/interiors-live.js keeps those standing)
    for (const [id, l] of Object.entries({ casino: 'gallery balcony side2 arcade mirrors desk pass lobby lifts cage women men women2 men2', mirrors: 'balcony arcade casino gallery side2 lounge salon', arcade: 'mirrors casino balcony gallery side2 desk lounge pass salon', desk: 'arcade mirrors casino lounge pass lobby lifts garden', lounge: 'desk mirrors rien', rien: 'lounge', cafe: 'salon', foyer: 'balcony lobby2 theater', theater: 'foyer', salon: 'mirrors lounge cafe cards', balcony: 'mirrors casino gallery arcade side2 foyer', gallery: 'casino balcony side2 arcade', side2: 'casino gallery balcony', hall: 'strip', back: 'casino strip' })) by.get(id).sees = l.split(' ');

    // ---- the cellar ----------------------------------------------------------------------------------------------------
    const c = -1; Z('c-hall', c, 'Cellar hall', [0, 27.8, 77.4, 30.2], 'cellar', 'staff'); Z('c-west', c, 'West passage', [0, 2.4, 2.4, 27.8], 'cellar', 'staff'); Z('c-front', c, 'Front passage', [0, 0, 92, 2.4], 'cellar', 'staff'); Z('c-east', c, 'East passage', [83.4, 2.4, 86, 18], 'cellar', 'staff');
    Z('drop', c, 'The Last Drop', [32, 2.4, 60, 18], 'vault', 'public'); Z('vaults', c, 'Vaulted passage', [52, 18, 85.9, 22.2], 'vault', 'public'); Z('garden0', c, 'Cellar lobby', [85.9, 18, 92, 30.2], 'vault', 'public'); Z('lifts0', c, 'Elevators', [77.4, 28, 85.9, 30.2], 'vault', 'public', { lamp: Object.assign({}, F.vault.lamp, { every: 3 }) }); Z('phones0', c, 'Quiet room', [80.4, 22.2, 85.9, 25.8], 'vault', 'public'); Z('women0', c, 'Women’s restroom', [60, 10, 65, 18], 'wash', 'public'); Z('men0', c, 'Men’s restroom', [65, 10, 70, 18], 'wash', 'public');
    Z('wine', c, 'Wine cellar', [2.4, 2.4, 16, 12.1], 'vault', 'staff'); Z('c-land', c, 'Service landing', [16, 2.4, 24, 12.1], 'cellar', 'staff'); Z('kegs', c, 'Kegs and bottles', [24, 2.4, 32, 18], 'store', 'staff'); Z('ice', c, 'Ice room', [21, 12.1, 24, 18], 'store', 'staff'); Z('linen', c, 'Clean linen', [2.4, 12.1, 18, 27.8], 'store', 'staff'); Z('barrels', c, 'Barrels and candles', [60, 2.4, 70, 10], 'vault', 'staff'); Z('laundry', c, 'Laundry', [70, 2.4, 83.4, 18], 'kitchen', 'staff'); Z('uniforms', c, 'Uniforms', [86, 2.4, 92, 12], 'store', 'staff'); Z('c-carts', c, 'Linen carts', [86, 15, 92, 18], 'store', 'staff', { lamp: Object.assign({}, batten, { every: 3 }) });
    Z('events', c, 'Event store', [18, 18, 52, 27.8], 'store', 'staff'); Z('machines', c, 'Slot machine store', [52, 22.2, 77.4, 27.8], 'store', 'staff'); Z('shop', c, 'Workshop', [0, 30.2, 8.1, 56], 'store', 'staff'); Z('power', c, 'Electrical room', [8.1, 36.2, 14, 56], 'store', 'staff'); Z('plant', c, 'Boilers and chillers', [14, 30.2, 46, 56], 'store', 'staff'); Z('furniture', c, 'Furniture store', [46, 30.2, 77.4, 56], 'store', 'staff'); Z('tanks', c, 'Water tanks', [77.4, 30.2, 92, 56], 'store', 'staff');
    D('c-hall', 'c-west', 1.2, 27.8, 2, 'open', 2.4); D('c-west', 'c-front', 1.2, 2.4, 2, 'open', 2.4); D('c-front', 'c-east', 84.7, 2.4, 2, 'open', 2.4); D('c-hall', 'lifts0', 77.4, 29.1, 1.5, 'steel'); D('vaults', 'c-east', 84.6, 18, 1.1, 'steel');
    D('drop', 'vaults', 56, 18, 2.4, 'open', 2.6); D('vaults', 'garden0', 85.9, 20.1, 3, 'open', 2.8); D('garden0', 'lifts0', 85.9, 29.1, 1.9, 'open', 2.6); D('vaults', 'phones0', 83, 22.2, 1.6, 'open', 2.6); D('vaults', 'women0', 62.5, 18, 1.1, 'open'); D('vaults', 'men0', 67.5, 18, 1.1, 'open');
    D('kegs', 'drop', 32, 6); D('c-land', 'kegs', 24, 7, 1.5, 'steel'); D('c-land', 'ice', 22.5, 12.1, 1.1, 'steel'); D('c-land', 'wine', 16, 7, 1.5); D('c-front', 'c-land', 20, 2.4, 2, 'open', 2.4); D('c-west', 'wine', 2.4, 7, 1.1); D('c-west', 'linen', 2.4, 20, 1.5, 'steel'); D('c-hall', 'linen', 10, 27.8, 1.5, 'steel'); D('c-front', 'barrels', 65, 2.4, 1.5, 'steel'); D('c-front', 'laundry', 76.7, 2.4, 1.5, 'steel'); D('c-east', 'laundry', 83.4, 10, 1.5, 'steel'); D('c-east', 'uniforms', 86, 7, 1.1, 'steel'); D('c-east', 'c-carts', 86, 16.5, 1.5, 'steel');
    D('c-hall', 'events', 30, 27.8, 1.8, 'steel'); D('c-hall', 'machines', 64, 27.8, 1.8, 'steel'); D('c-hall', 'shop', 4, 30.2, 1.8, 'steel'); D('shop', 'power', 8.1, 46, 1.5, 'steel'); D('c-hall', 'plant', 30, 30.2, 1.8, 'steel'); D('c-hall', 'furniture', 60, 30.2, 1.8, 'steel'); D('furniture', 'tanks', 77.4, 44, 1.5, 'steel');

    for (const [id, l] of Object.entries({ 'c-hall': 'lifts0 c-west garden0', 'c-front': 'c-east c-west', vaults: 'garden0 drop lifts0', drop: 'vaults' })) by.get(id).sees = l.split(' ');

    // ---- the hotel: one floor of rooms, on thirteen; the penthouses; the heads of the stairs ---------------------------
    // A row of rooms is one place, its rooms parted by walls: a bay each (js/louis-design.js), in pairs, bath by bath
    const T = P.TOWER, B9 = T.W / Math.round(T.W / T.SPACING), H0 = P.HALL[0], H1 = P.HALL[1], w = 0.06, edge = (i) => r2(T.x + i * B9);
    const row = (id, floor, name, i0, cnt, front, repeat, end) => {
      const a = edge(i0), b = end || edge(i0 + cnt), ya = front ? T.y : H1, yb = front ? H0 : T.y + T.D, z = Z(id, floor, name, [a, ya, b, yb], 'guest', 'guest', { rooms: [], ...(repeat ? { repeat } : {}) }), q = z.bare, hall = front ? yb : ya, deep = (d) => (front ? hall - d : hall + d), R = (x0, x1, d0, d1) => [r2(x0), r2(Math.min(deep(d0), deep(d1))), r2(x1), r2(Math.max(deep(d0), deep(d1)))];
      for (let i = 0; i < cnt; i++) {
        const x0 = i ? edge(i0 + i) + w : a, x1 = i < cnt - 1 ? edge(i0 + i + 1) - w : b, flip = i % 2, bw = 2.35, bd = 2.5, bx = flip ? [x0, x0 + bw] : [x1 - bw, x1], ex = flip ? [x0 + bw + 2 * w, x1] : [x0, x1 - bw - 2 * w], dx = r2((ex[0] + ex[1]) / 2);
        // (the way in and the room; the bath)
        q.rooms.push({ rect: R(x0, x1, bd + 2 * w, 7.8) }, { rect: R(ex[0], ex[1], 0, bd + 2 * w), lamp: { every: 9 } }, { rect: R(bx[0], bx[1], 0, bd), finish: F.bath.finish, lamp: F.bath.lamp });
        if (i) q.walls.push([edge(i0 + i) - w, ya, edge(i0 + i) + w, yb]); q.walls.push(R(bx[0], bx[1], bd, bd + 2 * w)); q.walls.push(flip ? R(bx[1], bx[1] + 2 * w, 0, bd + 2 * w) : R(bx[0] - 2 * w, bx[0], 0, bd + 2 * w));
        q.doors.push({ x: r2(flip ? bx[1] + w : bx[0] - w), y: r2(deep(1.5)), w: 0.8, swing: flip ? -1 : 1, hang: HANG.wood }); D(floor === 15 ? 'p-hall' : floor === 2 ? 'g-hall2' : 'g-hall', id, dx, hall, 0.92, 'wood');
      }
      return z;
    };
    const top = 15, many = top - 2; for (const [id, k, rep] of [['g-hall2', 2, 0], ['g-hall', 3, many - 1], ['p-hall', top, 0]]) Z(id, k, k === top ? 'Penthouse hall' : 'Guest hall', [T.x, H0, T.x + T.W, H1], 'parquet', 'guest', { lamp: Object.assign({}, F.guest.lamp, { every: 4.5 }), ...(rep ? { repeat: rep } : {}) });
    row('g-front', 2, 'Guest rooms, front', 0, 17, true, many, 77.45); row('g-back', 2, 'Guest rooms, back', 2, 17, false, many); by.get('g-hall').bare.doors.push(...by.get('g-hall2').bare.doors.map((d) => Object.assign({}, d)));
    Z('g-corner', 2, 'Corner suite sitting room', [77.45, T.y, 86, 22.2], 'guest', 'guest', { repeat: many }); Z('g-nook', 2, 'Corner suite dressing room', [80.4, 22.2, 86, 25.8], 'guest', 'guest', { repeat: many }); D('g-front', 'g-corner', 77.45, 21.1, 1.5, 'open'); D('g-corner', 'g-nook', 83, 22.2, 1.6, 'open');
    Z('g-linen', 2, 'Floor linen room', [6, H1, 8.1, 36.1], 'store', 'staff', { repeat: many, lamp: Object.assign({}, batten, { every: 3 }) }); Z('g-maid', 2, 'Housekeeping store', [6, 36.1, 14.42, 38], 'store', 'staff', { repeat: many, lamp: Object.assign({}, batten, { every: 3 }) }); D('g-hall2', 'g-linen', 7.05, H1, 1.1, 'steel'); by.get('g-hall').bare.doors.push({ x: 7.05, y: H1, w: 1.1 }); D('g-linen', 'g-maid', 7.05, 36.1, 1.5, 'open');
    // (four bays to a penthouse, each the mirror of the next: a salon two bays wide, a dining room, a bedroom with its bath)
    const pent = (id, name, i0, front, end) => {
      const a = edge(i0), b = end || edge(i0 + 16), ya = front ? T.y : H1, yb = front ? H0 : T.y + T.D, q = Z(id, top, name, [a, ya, b, yb], 'guest', 'guest', { rooms: [] }).bare, hall = front ? yb : ya, deep = (d) => (front ? hall - d : hall + d), R = (x0, x1, d0, d1) => [r2(x0), r2(Math.min(deep(d0), deep(d1))), r2(x1), r2(Math.max(deep(d0), deep(d1)))];
      for (let i = 0; i < 4; i++) {
        const at = (k) => (i % 2 ? i0 + (i + 1) * 4 - k : i0 + i * 4 + k), E = (k, m) => { const l = [edge(at(k)), edge(at(m))].sort((u, v) => u - v); return [l[0] <= a + 0.01 ? a : l[0] + w, l[1] >= edge(i0 + 16) - 0.01 ? b : l[1] - w]; }, wall = (k) => q.walls.push([edge(at(k)) - w, ya, edge(at(k)) + w, yb]);
        const [s0, s1] = E(0, 2), [d0, d1] = E(2, 3), [e0, e1] = E(3, 4), bd = 2.8; q.rooms.push({ rect: R(s0, s1, 0, 7.8), lamp: { every: 4 } }, { rect: R(d0, d1, 0, 7.8), lamp: { every: 4 } }, { rect: R(e0, e1, bd + 2 * w, 7.8) }, { rect: R(e0, e1, 0, bd), finish: F.bath.finish, lamp: F.bath.lamp });
        if (i) q.walls.push([edge(i0 + i * 4) - w, ya, edge(i0 + i * 4) + w, yb]); wall(2); wall(3); q.walls.push(R(e0, e1, bd, bd + 2 * w));
        q.doors.push({ x: edge(at(2)), y: r2(deep(4)), w: 1.6, top: 2.4 }, { x: edge(at(3)), y: r2(deep(5)), w: 0.9, swing: i % 2 ? -1 : 1, hang: HANG.wood }, { x: r2((e0 + e1) / 2), y: r2(deep(bd + w)), w: 0.9, swing: front ? -1 : 1, hang: HANG.wood }); D('p-hall', id, r2((s0 + s1) / 2), hall, 1.5, 'wood');
      }
    };
    pent('p-front', 'Penthouses, front', 0, true, 77.45); pent('p-back', 'Penthouses, back', 2, false);
    Z('p-corner', top, 'Penthouse sun room', [77.45, T.y, 86, 22.2], 'guest', 'guest'); Z('p-nook', top, 'Penthouse study', [80.4, 22.2, 86, 25.8], 'guest', 'guest'); D('p-front', 'p-corner', 77.45, 21.1, 1.5, 'open'); D('p-corner', 'p-nook', 83, 22.2, 1.6, 'open');
    Z('p-butler', top, 'Butlers’ pantry', [edge(18), H1, 86, 38], 'kitchen', 'staff'); D('p-hall', 'p-butler', 83.9, H1, 1.1); Z('p-linen', top, 'Penthouse linen room', [6, H1, 8.1, 36.1], 'store', 'staff', { lamp: Object.assign({}, batten, { every: 3 }) }); Z('p-maid', top, 'Housekeeping store', [6, 36.1, 14.42, 38], 'store', 'staff', { lamp: Object.assign({}, batten, { every: 3 }) }); D('p-hall', 'p-linen', 7.05, H1, 1.1, 'steel'); D('p-linen', 'p-maid', 7.05, 36.1, 1.5, 'open');
    Z('roof1', top + 1, 'Stair head', [right[0] - 0.17, right[3], right[2] + 0.17, right[3] + 2], 'store', 'staff', { lamp: Object.assign({}, batten, { every: 2 }) }); Z('roof2', top + 1, 'Staff stair head', [left[0] - 0.17, left[1] - 2, left[2] + 0.17, left[1]], 'store', 'staff', { lamp: Object.assign({}, batten, { every: 2 }) });

    // ---- the stairs and elevators: a way through the wall before each door of them, on every floor they stop at ---------
    const mid = (r) => r2((r[0] + r[2]) / 2), way = (z, x, y, wide, tall) => by.get(z).bare.doors.push({ x, y, w: wide, ...(tall ? { top: tall } : {}) }), L1 = C1.lifts, cars = [L1[0] + 1.42, L1[0] + 4.11];
    for (const z of ['lifts0', 'lifts', 'lifts2', 'g-hall2', 'g-hall', 'p-hall']) { way(z, mid(right), right[3], 1.1); for (const x of cars) way(z, r2(x), right[3], 1.3, 2.3); } way('roof1', mid(right), right[3], 1.1);
    for (const z of ['c-hall', 'back', 'back2', 'g-hall2', 'g-hall', 'p-hall']) { way(z, mid(left), left[1], 1.1); way(z, mid(C2.lifts), left[1], 1.4, 2.3); } way('roof2', mid(left), left[1], 1.1);
    way('c-land', 19.5, 12.1, 1.1); way('c-east', 86, 13.5, 1.1);
    S('s-right', -1, top + 1, 'stairwell', 'Stairs', right, 'n'); S('l-right', -1, top, 'lift', 'Elevators', L1, 'n', { cars: 2 }); S('s-left', -1, top + 1, 'stairwell', 'Staff stairs', left, 's'); S('l-left', -1, top, 'service', 'Service elevator', C2.lifts, 's'); S('s-pantry', -1, 0, 'stairwell', 'Pantry stairs', [18.1, 12.1, 20.9, 17.9], 's'); S('s-stage', -1, 1, 'stairwell', 'Backstage stairs', [86, 12.1, 91.8, 14.9], 'w');

    // ---- the kitchens and the theater (stage 6) -------------------------------------------------------------------------
    // (Rien's serving pantry, walled off the bell office; what the bell office keeps beside it)
    Z('rpantry', 0, 'Serving pantry', [78, 0, 84, 7], 'kitchen', 'staff', { lamp: Object.assign({}, panel, { every: 3 }) }); Z('luggage', 0, 'Luggage store', [84, 0, 92, 7], 'store', 'staff'); D('rpantry', 'rien', 78, 5.9, 1.1); D('rpantry', 'bell', 81.5, 7, 1.1); D('bell', 'luggage', 88, 7, 3, 'open', 2.6);
    // (a cold store, and in the big kitchen a dry store beside it, walled off inside each; the room round them in strips)
    const COLD = { finish: { wall: 0xe4e8ea, ceiling: 0xe8ecee, floorMat: 'floor.quarry.0', light: { gain: 1.2 } }, lamp: Object.assign({}, panel, { every: 3 }) }, inner = (z, x, y, wide, swing = 1) => by.get(z).bare.doors.push({ x, y, w: wide, swing, hang: HANG.steel });
    Object.assign(by.get('kitchen').bare, { rooms: [{ rect: [0, 47.46, 16, 56] }, { rect: [0, 44.4, 6.54, 47.46], lamp: { every: 5 } }, { rect: [11.46, 44.4, 16, 47.46], lamp: { every: 5 } }, { rect: [6.66, 44.4, 9.34, 47.34], ...COLD }, { rect: [9.46, 44.4, 11.34, 47.34], finish: F.store.finish, lamp: COLD.lamp }], walls: [[6.54, 44.4, 6.66, 47.34], [11.34, 44.4, 11.46, 47.34], [9.34, 44.4, 9.46, 47.34], [6.54, 47.34, 11.46, 47.46]] }); inner('kitchen', 8, 47.4, 0.9); inner('kitchen', 10.4, 47.4, 0.9);
    Object.assign(by.get('bkitchen').bare, { rooms: [{ rect: [3.26, 18, 14, 27.8] }, { rect: [0, 18, 3.26, 23.14], lamp: { every: 5 } }, { rect: [0, 23.26, 3.14, 27.8], ...COLD }], walls: [[0, 23.14, 3.26, 23.26], [3.14, 23.26, 3.26, 27.8]] }); inner('bkitchen', 3.2, 24.6, 0.9);
    // (a window onto the banquet, where the staff may watch)
    for (const z of ['bkitchen', 'banquet']) by.get(z).bare.views.push({ x: 7.25, y: 18, w: 1.6, sill: 1.1, head: 2.2 });
    // (the theater: nine rows up to a cross aisle, a step of 18 cm to each; the way in level along the back wall, a parapet
    // over it; the stage 90 cm up, steps to it from the house and from the passage behind it)
    const BLUE = 0x2c4470, DECK = 0x6a4a30, RUG = { mat: 'floor:floor.carpet.0#2c4470' }, BOARDS = { mat: 'floor:floor.wood-strip.0#8a6440' }, up = 0.18, RW = 0.95, edge9 = (i) => r2(71.4 - RW * i);
    for (let i = 1; i <= 9; i++) { block('theater', [60, 0, edge9(i), 12.35], up * (i - 1), up * i, BLUE, RUG); block('theater', [edge9(i), 0, edge9(i) + 0.012, 12.35], up * i - 0.035, up * i - 0.004, GOLD, { soft: true }); if (i < 2) continue; const a = i === 9 ? 60 : edge9(i + 1), b = edge9(i), z1 = up * i + 0.85; block('theater', [a, 12.35, b, 12.47], 0, z1, WHITE); block('theater', [a, 12.32, b, 12.5], z1, z1 + 0.05, GOLD, { soft: true }); }
    block('theater', [74.2, 0, 78.28, 14], 0, 5 * up, DECK, BOARDS); block('theater', [78.28, 1.6, 79.4, 14], 0, 5 * up, DECK, BOARDS); for (let k = 1; k <= 4; k++) { block('theater', [r2(73.08 + 0.28 * (k - 1)), 12.55, r2(73.08 + 0.28 * k), 14], 0, up * k, BLUE, RUG); block('theater', [r2(79.4 - 0.28 * k), 0, r2(79.4 - 0.28 * (k - 1)), 1.6], 0, up * k, DECK, BOARDS); }

    // (the rooms with something in them: js/louis-fit.js; the lamps are its own there)
    for (const [id, tone] of Object.entries(FIT)) { const z = by.get(id); z.bare.fit = { id, at: z.rect.slice(0, 2), tone }; if (!OWN.includes(id)) z.bare.lamp = { kind: null }; }

    // (into the design's meters)
    const pt = (d) => Object.assign({}, d, { x: r2(d.x + X), y: r2(d.y + Y) }), fine = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => Math.round(v * 1000) / 1000);
    return out.map((z) => { const o = Object.assign({}, z, { rect: to(z.rect) }); if (!z.bare) return o; const b = Object.assign({}, z.bare); for (const k of ['doors', 'views', 'walls', 'blocks']) if (!b[k].length) delete b[k]; if (b.doors) b.doors = b.doors.map(pt); if (b.views) b.views = b.views.map(pt); if (b.walls) b.walls = b.walls.map(fine); if (b.blocks) b.blocks = b.blocks.map((q) => Object.assign({}, q, { rect: fine(q.rect), z0: Math.round(q.z0 * 1000) / 1000, z1: Math.round(q.z1 * 1000) / 1000 })); if (b.rooms) b.rooms = b.rooms.map((q) => Object.assign({}, q, { rect: fine(q.rect) })); return Object.assign(o, { bare: b }); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
