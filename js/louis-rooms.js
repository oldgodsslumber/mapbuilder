/* The rooms of Louis' (js/louis-design.js, LOUIS_CASINO_PLAN.md, "The smaller Louis'"): cellar, two palace floors, the guest
 * floors over them, the stairs and elevators through all of it. So far walls, doors, floors and lamps (js/inside.js
 * N.askBare); what stands in them comes later, room by room.
 *   MB.louis.rooms(P)   design.inside, in the design's meters. P: MB.louis.PLAN. Everything below is in the plan's own.
 * who: 'public', 'guest' (behind a room key), 'staff', or 'secure' (the money: cage, vault, count room and the way into it).
 * A door is drawn once, D(from, to, ..), and given to both rooms it joins; its leaf hangs in `to`.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Lo = MB.louis, r2 = (v) => Math.round(v * 100) / 100;
  // the plain finishes: walls, floor, ceiling, lamps (the staff's: one cool white, close enough together to be even)
  const CREAM = 0xefe6d2, WHITE = 0xf4efe4, GOLD = 0xc2a058, OAK = 0x6e4a2c, STEEL = 0x848c8a, STONE = 0xe2d8c2;
  const batten = { kind: 'batten', form: 'tubes', w: [1.45, 1.6], temp: 'cool', every: 3, z: 3.6 }, panel = { kind: 'troffer', form: 'opal', temp: 'cool', every: 2.4 }, soft = { kind: 'troffer', form: 'opal', temp: 'soft', every: 2.9 }, can = { kind: 'downlight', form: 'baffle', temp: 'warm', every: 2.2 }, lantern = { kind: 'lantern', form: 'gaslamp', finish: 'black', temp: 'warm', glow: 'cream', every: 3.4 }, school = (every) => ({ kind: 'pendant', form: 'schoolhouse', finish: 'brass', temp: 'warm', glow: 'cream', every });
  const chand = (every, z) => ({ kind: 'chandelier', form: 'arms', temp: 'warm', finish: 'brass', glow: 'cream', every, ...(z ? { z } : {}) });
  const DADO = { color: 0xf1e9d8, top: 0.9 }, GILT = { wood: 0xc6a24e, base: 0xf1e9d8, cornice: 0xf7f1e4, rail: 0xf4eddf, line: 0xc6a24e, panels: 1.05 };
  const F = {
    palace: { finish: { wall: CREAM, ceiling: WHITE, floorMat: 'floor.marble-slab.0', light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    parquet: { finish: { wall: 0xe9dfca, ceiling: WHITE, floorMat: 'floor.wood-herringbone.0', floor: 0xb48554, light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    royal: { finish: { wall: 0x9fb0c2, ceiling: WHITE, floorMat: 'floor.parquet.0', floor: 0xa9784a, light: { gain: 1.6 } }, lamp: chand(5, 3.9) },
    great: { finish: { wall: CREAM, ceiling: WHITE, floorMat: 'floor.marble-cabochon.0', light: { gain: 3.2 } }, lamp: chand(7, 6.6) },
    wash: { finish: { wall: 0xf0ede4, ceiling: WHITE, floorMat: 'floor.marble-cabochon.0', light: { gain: 2.1 } }, lamp: Object.assign({}, soft, { every: 2.4 }) },
    office: { finish: { wall: 0xe6e6e0, ceiling: 0xf2f2ee, floorMat: 'floor.vct.2', light: { gain: 2.4 } }, lamp: Object.assign({}, batten, { every: 2.7 }) },
    staff: { finish: { wall: 0xe2e3de, ceiling: 0xeeeeea, floorMat: 'floor.vct.2', light: { gain: 2.3 } }, lamp: batten },
    kitchen: { finish: { wall: 0xf6f8f8, ceiling: 0xf8f8f6, floorMat: 'floor.quarry.0', low: { color: 0xf4f6f6, top: 2.6, mat: 'floor:floor.tile.0#f6f8f8' }, light: { gain: 3.4 } }, lamp: panel },
    store: { finish: { wall: 0xdcdcd6, ceiling: 0xe6e6e0, floorMat: 'floor.sealed-concrete.0', light: { gain: 2.4 } }, lamp: batten },
    secure: { finish: { wall: 0xd0d5d7, ceiling: 0xeaeae6, floorMat: 'floor.polished-concrete.0', light: { gain: 2.4 } }, lamp: Object.assign({}, batten, { every: 2.7 }) },
    vault: { finish: { wall: 0xb09a7c, wallMat: 'floor:floor.wall-rubble.0', ceiling: 0xb8a68a, floorMat: 'floor.flagstone.0', light: { gain: 3.2 } }, lamp: lantern },
    guest: { finish: { wall: 0xe7dcc6, ceiling: WHITE, floorMat: 'floor.wood-strip.0', light: { gain: 1.7 } }, lamp: school(4) },
    // (the hotel's own: paper over a cream dado with gilt panels, drawn with the walls; blue, and crimson at the top)
    blueroom: { finish: { wall: 0xa9bdd4, wallMat: 'floor:floor.wall-royal.0', low: DADO, trim: GILT, ceiling: WHITE, floorMat: 'floor.wood-strip.0', light: { gain: 1.8 } }, lamp: school(4) },
    redroom: { finish: { wall: 0x9c3745, wallMat: 'floor:floor.wall-royal.1', low: DADO, trim: GILT, ceiling: WHITE, floorMat: 'floor.wood-strip.0', light: { gain: 1.5 } }, lamp: school(4) },
    bluehall: { finish: { wall: 0xa9bdd4, wallMat: 'floor:floor.wall-royal.0', low: DADO, trim: GILT, ceiling: WHITE, floorMat: 'floor.wood-herringbone.0', floor: 0xb48554, light: { gain: 1.7 } }, lamp: can },
    redhall: { finish: { wall: 0x9c3745, wallMat: 'floor:floor.wall-royal.1', low: DADO, trim: GILT, ceiling: WHITE, floorMat: 'floor.wood-herringbone.0', floor: 0xb48554, light: { gain: 1.45 } }, lamp: can },
    bath: { finish: { wall: 0xeeeae0, ceiling: WHITE, floorMat: 'floor.marble-slab.0', light: { gain: 1.4 } }, lamp: { kind: 'pendant', form: 'globe', finish: 'brass', temp: 'warm', glow: 'white', every: 3 } },
  };

  // the furnished rooms, each with its color of js/furnish-royal.js; those that keep the lamps above
  const FIT = { casino: 'blue', mirrors: 'blue', arcade: 'white', kings: 'crimson', salon: 'blue', salon2: 'blue', desk: 'white', lounge: 'green', pass: 'white', pass2: 'white', lobby: 'blue', lobby2: 'blue', balcony: 'white', foyer: 'blue', cloak: 'white', women: 'white', men: 'white', women2: 'white', men2: 'white', women0: 'white', men0: 'white',
    cafe: 'green', rien: 'white', banquet: 'crimson', theater: 'blue', pantry: 'white', closet: 'white', store: 'white', rpantry: 'white', bkitchen: 'white', dishes: 'white', cold: 'white', bar: 'white', landing: 'white', kitchen: 'white', stage: 'blue',
    cage: 'white', vault: 'white', trap: 'white', carts: 'white', count: 'white', security: 'white', dining: 'white', dock: 'white', exit1: 'white', exit2: 'white', hall: 'white', strip: 'white', land: 'white', clean: 'white', luggage: 'white', office: 'crimson', hall2: 'white', strip2: 'white', land2: 'white', clean2: 'white', linen: 'white', laundry: 'white', cameras: 'white', wardrobe: 'white',
    drop: 'white', vaults: 'white', lobby0: 'blue', ride: 'green', boarding: 'blue', gifts: 'white', 'c-hall': 'white', 'c-side': 'white', 'c-front': 'white', kegs: 'white', machines: 'white', clean0: 'white', power: 'white', plant: 'white', shop: 'white',
    'g-hall2': 'blue', 'g-hall': 'blue', 'p-hall': 'crimson', 'g-front': 'blue', 'g-back': 'blue', 'g-suite': 'blue', 'g-dress': 'blue', 'g-bed': 'blue', 'g-maid': 'white', 'g-linen': 'white', 'g-carts': 'white', 'p-maid': 'white', 'p-linen': 'white', 'p-carts': 'white', 'p-front': 'crimson', 'p-back': 'crimson', 'p-club': 'crimson', 'p-butler': 'white', 'p-plates': 'white', 'p-wine': 'white', roof1: 'white', roof2: 'white' };
  const OWN = new Set(['women', 'men', 'women2', 'men2', 'women0', 'men0', 'pantry', 'closet', 'store', 'rpantry', 'bkitchen', 'dishes', 'cold', 'bar', 'landing', 'kitchen', 'stage', 'cage', 'vault', 'trap', 'carts', 'count', 'security', 'dining', 'dock', 'exit1', 'exit2', 'hall', 'strip', 'land', 'clean', 'luggage', 'office', 'hall2', 'strip2', 'land2', 'clean2', 'linen', 'laundry', 'cameras', 'wardrobe', 'drop', 'vaults', 'ride', 'c-hall', 'c-side', 'c-front', 'kegs', 'machines', 'clean0', 'power', 'plant', 'shop', 'g-hall2', 'g-hall', 'p-hall', 'g-maid', 'g-linen', 'g-carts', 'p-maid', 'p-linen', 'p-carts', 'p-butler', 'p-plates', 'p-wine', 'roof1', 'roof2']);
  Lo.rooms = (P) => {
    const X = -P.W / 2, Y = -P.D / 2, to = (r) => [r2(r[0] + X), r2(r[1] + Y), r2(r[2] + X), r2(r[3] + Y)], out = [], by = new Map(), FH = P.FH;
    const Z = (id, floor, name, rect, look, who, more = {}) => { const { tall, repeat, ...rest } = more, L = F[look], lamp = Object.assign({}, rest.lamp || L.lamp), z = { id, floor, hall: true, name, who, rect, seed: out.length + 1, ...(tall ? { tall } : {}), ...(repeat ? { repeat } : {}), bare: { finish: L.finish, doors: [], views: [], walls: [], blocks: [], ...rest, lamp } }; if (floor > 1 && !tall) delete lamp.z; out.push(z); by.set(id, z); return z; }; // (z: the tower’s ceilings are lower than that)
    // kind: 'open' (nothing in it), 'wood' (painted in a room for guests), 'steel'
    const HANG = { wood: { steel: true, color: OAK }, palace: { steel: true, fine: true, color: 0xe9dfc8 }, steel: { steel: true, color: STEEL } }, fine9 = (id) => { const z = by.get(id); return (z.who === 'public' || z.who === 'guest' || id === 'office') && z.floor >= 0; };
    const D = (a, b, x, y, w = 1.1, kind = 'wood', top) => { const d = { x, y, w, ...(top ? { top } : kind === 'open' ? {} : { top: 2.1 }) }; /* (a door's head at its leaf's: a front wall's opening would be 2.2) */ by.get(a).bare.doors.push(d); by.get(b).bare.doors.push(kind === 'open' ? d : Object.assign({}, d, { hang: HANG[kind === 'wood' && (fine9(a) || fine9(b)) ? 'palace' : kind] })); };
    const S = (id, floor, top, shaft, name, rect, face, more = {}) => out.push({ id, floor, to: top, shaft, name, rect, face, seed: out.length + 1, ...(shaft === 'stairwell' ? { long: P.STAIR } : {}), ...more });
    const block = (z, rect, z0, z1, color, more = {}) => by.get(z).bare.blocks.push({ rect, z0, z1, color, ...more });
    // (a rail along x, or y, from a to b, on the line c, toward the side s of it: js/inside-plan.js KITS)
    const rail = (z, alongX, a, b, c, s, z0 = 0) => { const l = [Math.min(c, c + s * 0.09), Math.max(c, c + s * 0.09)]; block(z, alongX ? [a, l[0], b, l[1]] : [l[0], a, l[1], b], z0, z0 + 1.07, GOLD, { kit: 'rail' }); };
    // an upper room (up, on the floor over) open to a tall one beside it (low) along x at y = c; s: the side of c the upper
    // one is on. Its slab's edge, the piers at its ends and the beam over it on both; over a rail, or a way through (pass)
    const overlook = (up, low, c, s, mids, w, head, pass) => {
      for (const x of mids) {
        const a = x - w / 2, b = x + w / 2; by.get(low).bare.views.push({ x, y: c, w, sill: FH, head: FH + head, ...(pass ? { pass } : {}) }); if (pass) by.get(up).bare.doors.push({ x, y: c, w, top: head }); else { by.get(up).bare.views.push({ x, y: c, w, sill: 0, head }); rail(up, true, a, b, c + s * 0.07, s); }
        for (const [z, t, z0] of [[up, s, 0], [low, -s, FH]]) { const R = (p, q, d) => [p, Math.min(c, c + t * d), q, Math.max(c, c + t * d)]; block(z, R(a, b, 0.07), z0 - 0.3, z0 + 0.012, WHITE, { soft: true }); block(z, R(a, b, 0.07), z0 + head - 0.02, z0 + head + 0.16, WHITE, { soft: true }); for (const [p, q] of [[a - 0.1, a + 0.03], [b - 0.03, b + 0.1]]) block(z, R(p, q, 0.1), z0, z0 + head + 0.16, WHITE, { soft: true }); }
      }
    };
    const small = (lamp, every) => ({ lamp: Object.assign({}, lamp, { every }) }), rooms = (floor, list) => { for (const q of list) Z(q[0], floor, ...q.slice(1)); };
    const [C1, C2] = P.CORES, right = C1.stairs, left = C2.stairs, REAR = [53.2, 8, 56, 13.8];

    // ---- the ground floor ------------------------------------------------------------------------------------------
    rooms(0, [
      ['mirrors', 'Hall of Mirrors', [16, -1.5, 40, 7.7], 'great', 'public', { tall: 2 }], ['arcade', 'Arcade', [16, 7.7, 40, 10.5], 'palace', 'public', { lamp: chand(5.6, 4.4) }],
      ['casino', 'Casino', [12, 10.5, 40, 26], 'great', 'public', { tall: 2, finish: Object.assign({}, F.great.finish, { floorMat: 'floor.marble-cabochon.1' }), lamp: chand(7, 6.8) }],
      ['cafe', 'The Little Peasant', [0, 0, 16, 10.5], 'parquet', 'public'], ['kings', 'King’s Chamber', [2, 21.8, 12, 26], 'royal', 'public', small(chand(5, 3.9), 4)],
      ['lounge', 'Hotel lounge', [40, 0, 46, 5.8], 'palace', 'public'], ['rien', 'Rien', [46, 0, 56, 5.8], 'royal', 'public'], ['desk', 'Hotel desk', [40, 5.8, 49, 13.8], 'palace', 'public', small(chand(5, 3.9), 4.4)], ['pass', 'Way to the elevators', [40, 13.8, 42.57, 19.6], 'palace', 'public', { lamp: can }], ['lobby', 'Elevator hall', [40, 19.6, 56, 21.8], 'palace', 'public', small(chand(5, 3.9), 4)],
      ['women', 'Women’s restroom', [51.1, 13.8, 53.55, 19.6], 'wash', 'public'], ['men', 'Men’s restroom', [53.55, 13.8, 56, 19.6], 'wash', 'public'],
      ['pantry', 'Café pantry', [2, 10.5, 12, 13.8], 'kitchen', 'staff'], ['strip', 'Side hall', [0, 10.5, 2, 28], 'staff', 'staff'], ['land', 'Staff landing', [2, 19.6, 12, 21.8], 'staff', 'staff'], ['hall', 'Staff hall', [2, 26, 42, 28], 'staff', 'staff'],
      ['store', 'Food store', [2, 13.8, 5.1, 19.6], 'store', 'staff'], ['closet', 'Glass and silver', [5.1, 13.8, 7.7, 16.55], 'store', 'staff', small(batten, 2.6)], ['clean', 'Cleaning', [10.5, 13.8, 12, 19.6], 'store', 'staff', small(panel, 1.9)],
      ['kitchen', 'Kitchen', [0, 28, 12, 34], 'kitchen', 'staff'], ['dock', 'Loading dock', [12, 28, 18.6, 34], 'store', 'staff', { lamp: Object.assign({}, batten, { z: 4.9 }) }], ['exit1', 'Staff way out', [18.6, 28, 21, 34], 'staff', 'staff'], ['dining', 'Staff dining and lockers', [21, 28, 33, 34], 'staff', 'staff'], ['security', 'Security', [33, 28, 39.6, 34], 'office', 'staff'], ['exit2', 'Way out by security', [39.6, 28, 42, 34], 'staff', 'staff'],
      ['rpantry', 'Rien’s pantry', [49, 5.8, 56, 8], 'kitchen', 'staff'], ['office', 'Office', [49, 8, 53.2, 13.8], 'office', 'staff'], ['luggage', 'Luggage', [45.37, 13.8, 51.1, 17.52], 'store', 'staff'],
      ['trap', 'Count room entry', [42, 26, 45.4, 28.8], 'secure', 'secure'], ['carts', 'Cash carts', [42, 28.8, 45.4, 34], 'secure', 'secure'], ['count', 'Count room', [45.4, 26, 56, 34], 'secure', 'secure'], ['cage', 'Cashiers’ cage', [40, 21.8, 47, 26], 'secure', 'secure'], ['vault', 'Vault', [47, 21.8, 56, 26], 'secure', 'secure'],
    ]);
    D('mirrors', 'arcade', 28, 7.7, 21, 'open', 4.6); for (const x of [20.6, 28, 35.4]) D('arcade', 'casino', x, 10.5, 5, 'open', 4.2);
    D('mirrors', 'cafe', 16, 3.2, 1.8, 'open', 2.8); D('mirrors', 'lounge', 40, 3.2, 1.8, 'open', 2.8); D('arcade', 'desk', 40, 9.2, 1.8, 'open', 2.8); D('lounge', 'desk', 43, 5.8, 3, 'open', 3.2); D('lounge', 'rien', 46, 3.2, 1.6, 'open', 2.8); D('desk', 'pass', 41.4, 13.8, 2, 'open', 2.8); D('pass', 'lobby', 41.4, 19.6, 2, 'open', 2.8); D('casino', 'lobby', 40, 20.7, 1.8, 'open', 2.8); D('casino', 'kings', 12, 24.6, 1.6);
    D('lobby', 'women', 52.3, 19.6, 1); D('lobby', 'men', 54.8, 19.6, 1);
    D('desk', 'luggage', 46.8, 13.8, 1.4); D('desk', 'office', 49, 10.8, 1); D('rpantry', 'office', 51, 8, 1); D('office', 'luggage', 50.2, 13.8); D('rien', 'rpantry', 51, 5.8);
    D('cafe', 'pantry', 6, 10.5); D('strip', 'pantry', 2, 12.1, 1.1, 'steel'); D('pantry', 'closet', 6.4, 13.8, 1, 'steel'); D('strip', 'land', 2, 20.7, 1.8, 'open', 2.4); D('land', 'store', 3.5, 19.6, 1, 'steel'); D('land', 'clean', 11.25, 19.6, 0.9, 'steel'); D('land', 'kings', 8, 21.8, 1); D('strip', 'hall', 2, 27, 1.8, 'open', 2.4); D('hall', 'casino', 30.6, 26);
    for (const [z, x, w, k] of [['kitchen', 5, 1.4, 'steel'], ['dock', 15.3, 1.8, 'steel'], ['exit1', 19.8, 1.8, 'open'], ['dining', 24, 1.2, 'steel'], ['security', 36, 1.1, 'steel'], ['exit2', 40.8, 1.8, 'open']]) D('hall', z, x, 28, w, k, k === 'open' ? 2.4 : 0);
    D('hall', 'cage', 41.2, 26, 1, 'steel'); D('cage', 'vault', 47, 24.6, 1.1, 'steel'); D('hall', 'trap', 42, 27, 1.1, 'steel'); D('trap', 'count', 45.4, 27.6, 1.1, 'steel'); D('count', 'carts', 45.4, 31, 1.2, 'steel');
    // (the cashiers' windows: over a counter, onto the casino)
    for (const y of [22.6, 23.75, 24.9]) { for (const z of ['cage', 'casino']) by.get(z).bare.views.push({ x: 40, y, w: 0.95, sill: 1.1, head: 2.3 }); block('cage', [40, y - 0.57, 40.55, y + 0.57], 1.02, 1.1, 0xd8d0c0); block('casino', [39.65, y - 0.57, 40, y + 0.57], 1.02, 1.1, 0xd8d0c0); }
    // (the casino's columns: three down each side, at the ends of the slot rows and 1.9 m or more from the tables, under
    // beams that part the ceiling in fields)
    const MARBLE = 'floor:floor.marble-slab.0#f6efe2';
    { const COL = [16.95, 35.05], ROWS = [12.5, 17.3, 21.9], [x0, y0, x1, y1] = by.get('casino').rect, beam = (r) => block('casino', r, 9.8, 10.7, WHITE, { soft: true });
      for (const x of COL) for (const y of ROWS) { block('casino', [x - 0.35, y - 0.35, x + 0.35, y + 0.35], 0, 10.7, WHITE); block('casino', [x - 0.46, y - 0.46, x + 0.46, y + 0.46], 0, 0.3, STONE); block('casino', [x - 0.5, y - 0.5, x + 0.5, y + 0.5], 9.2, 9.8, STONE, { soft: true }); }
      for (const y of ROWS) beam([x0, y - 0.32, x1, y + 0.32]); for (const x of COL) { let a = y0; for (const y of [...ROWS, y1 + 0.32]) { beam([x - 0.32, a, x + 0.32, y - 0.32]); a = y + 0.32; } } }
    // (the hall's grand stair: a flight up from each side to one landing over the way to the casino, 31 steps with a landing
    // half way; one walks between them, and under where they are high)
    for (const [r, up] of [[[17.1, 5.9, 26.88, 7.6], 1], [[29.12, 5.9, 38.9, 7.6], -1]]) block('mirrors', r, 0, FH, 0xe8e0cc, { kit: 'flight', n: 31, up, rail: GOLD, bars: GOLD, mat: MARBLE, carpet: ['floor:floor.carpet.0#b8903c', 'floor:floor.carpet.0#24427c'] });
    block('mirrors', [26.88, 5.9, 29.12, 7.7], FH - 0.32, FH, 0xe8e0cc, { mat: MARBLE }); for (const x of [26.6, 29.12]) block('mirrors', [x, 7.6, x + 0.28, 7.7], FH - 0.32, FH, 0xe8e0cc); rail('mirrors', true, 26.88, 29.12, 5.91, 1, FH);
    for (const x of [27.05, 28.95]) { block('mirrors', [x - 0.15, 6, x + 0.15, 6.3], 0, FH - 0.32, WHITE); block('mirrors', [x - 0.21, 5.94, x + 0.21, 6.36], 0, 0.24, STONE); }

    // ---- the second floor --------------------------------------------------------------------------------------------
    rooms(1, [
      ['balcony', 'Balcony', [16, 7.7, 40, 10.5], 'palace', 'public', { lamp: chand(5.6, 3.9) }], ['banquet', 'Let Them Eat', [0, 0, 16, 10.5], 'parquet', 'public'],
      ['salon', 'Salon', [40, 0, 56, 5.8], 'royal', 'public'], ['salon2', 'Salon, by the bar', [40, 5.8, 49, 8], 'royal', 'public', small(chand(5, 3.9), 4)], ['foyer', 'Theater foyer', [40, 8, 48, 13.8], 'palace', 'public'], ['pass2', 'Way to the elevators', [40, 13.8, 42.57, 19.6], 'palace', 'public', { lamp: can }], ['cloak', 'Cloakroom', [45.37, 13.8, 51.1, 17.52], 'parquet', 'public', small(chand(5, 3.9), 4)],
      ['lobby2', 'Elevator hall', [40, 19.6, 56, 21.8], 'palace', 'public', small(chand(5, 3.9), 4)], ['women2', 'Women’s restroom', [51.1, 13.8, 53.55, 19.6], 'wash', 'public'], ['men2', 'Men’s restroom', [53.55, 13.8, 56, 19.6], 'wash', 'public'], ['theater', 'Après Moi', [40, 21.8, 56, 34], 'royal', 'public'],
      ['bkitchen', 'Banquet kitchen', [2, 10.5, 12, 13.8], 'kitchen', 'staff'], ['strip2', 'Side hall', [0, 10.5, 2, 28], 'staff', 'staff'], ['land2', 'Staff landing', [2, 19.6, 12, 21.8], 'staff', 'staff'], ['hall2', 'Upper staff hall', [2, 26, 40, 28], 'staff', 'staff'],
      ['dishes', 'Dishwashing', [2, 13.8, 5.1, 19.6], 'kitchen', 'staff'], ['cold', 'Cold store', [5.1, 13.8, 7.7, 16.55], 'kitchen', 'staff', small(panel, 2.6)], ['clean2', 'Cleaning', [10.5, 13.8, 12, 19.6], 'store', 'staff', small(panel, 1.9)], ['linen', 'Linen and uniforms', [2, 21.8, 12, 26], 'store', 'staff'],
      ['laundry', 'Laundry', [0, 28, 10, 34], 'kitchen', 'staff'], ['cameras', 'Camera room', [10, 28, 18.6, 34], 'office', 'staff'], ['wardrobe', 'Wardrobe and dressing', [18.6, 28, 28.4, 34], 'staff', 'staff'], ['stage', 'Backstage', [28.4, 28, 40, 34], 'staff', 'staff'],
      ['landing', 'Pantry landing', [49, 5.8, 56, 8], 'staff', 'staff'], ['bar', 'Bar pantry', [48, 8, 53.2, 13.8], 'kitchen', 'staff'],
    ]);
    D('balcony', 'banquet', 16, 9.1, 2, 'open', 2.8); D('balcony', 'foyer', 40, 9.3, 1.8, 'open', 2.8); D('foyer', 'salon2', 43.5, 8, 1.8, 'open', 2.8); D('salon', 'salon2', 44.5, 5.8, 8.4, 'open', 4.2); D('foyer', 'pass2', 41.4, 13.8, 2, 'open', 2.8); D('pass2', 'lobby2', 41.4, 19.6, 2, 'open', 2.8); D('foyer', 'cloak', 46.8, 13.8, 2, 'open', 2.8);
    D('lobby2', 'theater', 43.5, 21.8, 1.8); D('lobby2', 'theater', 52.5, 21.8, 1.8); D('lobby2', 'women2', 52.3, 19.6, 1); D('lobby2', 'men2', 54.8, 19.6, 1); D('theater', 'stage', 40, 30.8, 1.4);
    D('salon', 'landing', 51, 5.8); D('landing', 'bar', 51, 8, 1.4, 'open', 2.4);
    D('banquet', 'bkitchen', 4, 10.5); D('banquet', 'bkitchen', 10.6, 10.5); D('strip2', 'bkitchen', 2, 12.1, 1.1, 'steel'); D('bkitchen', 'dishes', 3.4, 13.8, 1, 'steel'); D('bkitchen', 'cold', 6.4, 13.8, 1, 'steel'); D('strip2', 'land2', 2, 20.7, 1.8, 'open', 2.4); D('land2', 'clean2', 11.25, 19.6, 0.9, 'steel'); D('land2', 'linen', 7, 21.8, 1.1, 'steel'); D('strip2', 'hall2', 2, 27, 1.8, 'open', 2.4);
    for (const [z, x, w] of [['laundry', 5, 1.4], ['cameras', 12, 1], ['wardrobe', 22, 1.1], ['stage', 31, 1.4]]) D('hall2', z, x, 28, w, 'steel');
    // (over the hall, with the stair's landing in the middle; over the casino; a window onto the banquet, where the staff may watch)
    overlook('balcony', 'mirrors', 7.7, 1, [21.7, 34.3], 9.6, 3.9); overlook('balcony', 'mirrors', 7.7, 1, [28], 2.6, 3.9, true); overlook('balcony', 'casino', 10.5, -1, [20.6, 28, 35.4], 6.4, 3.4);
    for (const z of ['bkitchen', 'banquet']) by.get(z).bare.views.push({ x: 7.3, y: 10.5, w: 1.6, sill: 1.1, head: 2.2 });

    // (the theater: five rows, a step of 18 cm to each, up from the way before the stage; the way in is level, along the wall
    // behind the last of them and down both sides, a parapet between. The stage 90 cm up, steps to it from the house and from
    // the door behind it)
    { const BLUE = 0x2c4470, DECK = 0x6a4a30, RUG = { mat: 'floor:floor.carpet.0#2c4470' }, BOARDS = { mat: 'floor:floor.wood-strip.0#8a6440' }, up = 0.18, x0 = 41.6, x1 = 54.4, yb = 23.15, edge = (i) => r2(27.65 - 0.9 * i), b = (r, z0, z1, c, m) => block('theater', r, z0, z1, c, m);
      for (let i = 1; i < 5; i++) { b([x0, yb, x1, edge(i)], up * (i - 1), up * i, BLUE, RUG); b([x0, edge(i), x1, edge(i) + 0.012], up * i - 0.035, up * i - 0.004, GOLD, { soft: true }); const a = i < 4 ? edge(i + 1) : yb, z1 = up * i + 0.85; for (const [p, q] of [[x0 - 0.12, x0], [x1, x1 + 0.12]]) { b([p, a, q, edge(i)], 0, z1, WHITE); b([p - 0.03, a, q + 0.03, edge(i)], z1, z1 + 0.05, GOLD, { soft: true }); } }
      b([x0 - 0.12, yb - 0.12, x1 + 0.12, yb], 0, up * 4 + 0.85, WHITE); b([x0 - 0.15, yb - 0.15, x1 + 0.15, yb + 0.03], up * 4 + 0.85, up * 4 + 0.9, GOLD, { soft: true });
      for (const q of [[42.02, 29.3, 56, 34], [40, 31.6, 42.02, 34], [54.22, 28.65, 56, 29.3]]) b(q, 0, 5 * up, DECK, BOARDS); for (let k = 1; k <= 4; k++) { b([r2(53.1 + 0.28 * (k - 1)), 28.65, r2(53.1 + 0.28 * k), 29.3], 0, up * k, BLUE, RUG); b([r2(40.9 + 0.28 * (k - 1)), 30.45, r2(40.9 + 0.28 * k), 31.6], 0, up * k, DECK, BOARDS); } b([42.02, 29.27, 54.22, 29.3], 0.84, 0.9, GOLD, { soft: true }); }

    // (walled off inside: the staff's lockers and showers, and where security asks its questions)
    const inner = (z, x, y, wide, swing) => by.get(z).bare.doors.push({ x, y, w: wide, swing, hang: HANG.steel });
    Object.assign(by.get('dining').bare, { rooms: [{ rect: [21, 28, 29.2, 34] }, { rect: [29.32, 28, 33, 34] }], walls: [[29.2, 28, 29.32, 34]] }); inner('dining', 29.26, 30.2, 0.9, 1);
    Object.assign(by.get('security').bare, { rooms: [{ rect: [33, 28, 37.6, 31.15] }, { rect: [33, 31.15, 39.6, 34] }, { rect: [37.72, 28, 39.6, 31.03], lamp: { every: 2 } }], walls: [[37.6, 28, 37.72, 31.15], [37.72, 31.03, 39.6, 31.15]] }); inner('security', 37.66, 28.7, 0.86, 1);

    // (what is seen from one of the big rooms, however far off: js/interiors-live.js keeps those standing)
    for (const [id, l] of Object.entries({ casino: 'arcade mirrors balcony lobby cage kings', mirrors: 'arcade casino balcony lounge cafe', arcade: 'mirrors casino balcony desk', balcony: 'mirrors casino arcade foyer banquet', desk: 'arcade lounge pass', lounge: 'desk mirrors rien', rien: 'lounge', cafe: 'mirrors', pass: 'desk lobby', lobby: 'pass casino', foyer: 'balcony salon2 pass2 cloak', salon: 'salon2', salon2: 'salon foyer', pass2: 'foyer lobby2', lobby2: 'pass2', banquet: 'balcony', hall: 'strip exit1 exit2', strip: 'hall land', strip2: 'hall2 land2', hall2: 'strip2' })) by.get(id).sees = l.split(' ');

    // ---- the cellar (its rooms fill out what eight boxes cover: the ground is dug out by those, js/inside.js N.joined) ---------------------------------------------------------
    rooms(-1, [
      ['drop', 'The Last Drop', [24, 8, 40, 19.6], 'vault', 'public', small(lantern, 5)], ['vaults', 'Vaulted passage', [24, 19.6, 40, 21.8], 'vault', 'public'], ['lobby0', 'Elevator hall', [40, 19.6, 56, 21.8], 'palace', 'public'], ['women0', 'Women’s restroom', [51.1, 13.8, 53.55, 19.6], 'wash', 'public'], ['men0', 'Men’s restroom', [53.55, 13.8, 56, 19.6], 'wash', 'public'],
      ['ride', 'The Royal Getaway', [22, 21.8, 33.5, 30.6], 'royal', 'public', { lamp: lantern }], ['boarding', 'Boarding', [33.5, 21.8, 40, 26.4], 'royal', 'public', small(lantern, 3)], ['gifts', 'Gift shop', [33.5, 26.4, 40, 30.6], 'royal', 'public'],
      ['c-front', 'Servants’ passage', [22, 6, 56, 8], 'staff', 'staff'], ['c-side', 'Servants’ side passage', [22, 8, 24, 19.6], 'staff', 'staff'], ['c-hall', 'Cellar hall', [2, 19.6, 24, 21.8], 'staff', 'staff'],
      ['kegs', 'Kegs, wine and ice', [12, 13.8, 22, 19.6], 'store', 'staff'], ['machines', 'Lift machines', [5.1, 13.8, 7.7, 16.55], 'store', 'staff', small(batten, 2.6)], ['clean0', 'Cleaning', [10.5, 13.8, 12, 19.6], 'store', 'staff', small(panel, 2.8)], ['power', 'Electrical room', [2, 13.8, 5.1, 19.6], 'store', 'staff'], ['plant', 'Heating, cooling and water', [2, 21.8, 12, 28], 'store', 'staff'], ['shop', 'Workshop and store', [12, 21.8, 22, 28], 'store', 'staff'],
    ]);
    D('vaults', 'drop', 32, 19.6, 2.4, 'open', 2.6); D('vaults', 'lobby0', 40, 20.7, 2, 'open', 2.8); D('vaults', 'boarding', 36.8, 21.8, 2, 'open', 2.6); D('boarding', 'ride', 33.5, 24.1, 2.6, 'open', 2.8); D('ride', 'gifts', 33.5, 28.4, 1.4, 'open', 2.6); D('gifts', 'boarding', 39, 26.4, 1.4, 'open', 2.6); D('lobby0', 'women0', 52.3, 19.6, 1); D('lobby0', 'men0', 54.8, 19.6, 1);
    D('c-hall', 'vaults', 24, 20.7, 1.1, 'steel'); D('c-hall', 'ride', 23, 21.8); D('c-hall', 'c-side', 23, 19.6, 1.8, 'open', 2.4); D('c-side', 'c-front', 23, 8, 1.8, 'open', 2.4); D('c-side', 'drop', 24, 14); D('c-side', 'kegs', 22, 16.6, 1.2, 'steel');
    D('c-hall', 'kegs', 14, 19.6, 1.4, 'steel'); D('power', 'machines', 5.1, 15.2, 1, 'steel'); D('c-hall', 'clean0', 11.25, 19.6, 0.9, 'steel'); D('c-hall', 'power', 3.5, 19.6, 1, 'steel'); D('c-hall', 'plant', 7, 21.8, 1.4, 'steel'); D('c-hall', 'shop', 16, 21.8, 1.4, 'steel');
    for (const [id, l] of Object.entries({ 'c-hall': 'c-side', 'c-side': 'c-hall c-front', 'c-front': 'c-side', vaults: 'lobby0 drop boarding', lobby0: 'vaults', drop: 'vaults', ride: 'boarding gifts', boarding: 'ride gifts vaults', gifts: 'boarding' })) by.get(id).sees = l.split(' ');

    // ---- the hotel: one floor of rooms, on seven; the penthouses; the heads of the stairs ------------------------------
    // A row of rooms is one place, its rooms parted by walls: a bay each (js/louis-design.js), in pairs, bath by bath
    const T = P.TOWER, B9 = T.W / Math.round(T.W / T.SPACING), H0 = P.HALL[0], H1 = P.HALL[1], w = 0.06, edge = (i) => r2(T.x + i * B9), top = 1 + T.floors, many = T.floors - 1, y0 = T.y, y1 = T.y + T.D;
    for (const [id, k, rep] of [['g-hall2', 2, 0], ['g-hall', 3, many - 1], ['p-hall', top, 0]]) Z(id, k, k === top ? 'Penthouse hall' : 'Guest hall', [T.x, H0, T.x + T.W, H1], k === top ? 'redhall' : 'bluehall', 'guest', { lamp: can, ...(rep ? { repeat: rep } : {}) });
    // deep(d): d in from the corridor; R: a box of such depths
    const facing = (front) => { const hall = front ? H0 : H1, deep = (d) => (front ? hall - d : hall + d); return { hall, deep, R: (x0, x1, d0, d1) => [r2(x0), r2(Math.min(deep(d0), deep(d1))), r2(x1), r2(Math.max(deep(d0), deep(d1)))], full: front ? H0 - y0 : y1 - H1 }; };
    const row = (id, name, i0, cnt, front) => {
      const { hall, deep, R, full } = facing(front), a = edge(i0), b = edge(i0 + cnt), ya = front ? y0 : H1, yb = front ? H0 : y1, q = Z(id, 2, name, [a, ya, b, yb], 'blueroom', 'guest', { rooms: [], repeat: many }).bare, bw = 2.35, bd = 2.4;
      for (let i = 0; i < cnt; i++) {
        const x0 = i ? edge(i0 + i) + w : a, x1 = i < cnt - 1 ? edge(i0 + i + 1) - w : b, flip = i % 2 === 0, bx = flip ? [x0, x0 + bw] : [x1 - bw, x1], ex = flip ? [x0 + bw + 2 * w, x1] : [x0, x1 - bw - 2 * w];
        // (the room; the way in; the bath)
        q.rooms.push({ rect: R(x0, x1, bd + 2 * w, full) }, { rect: R(ex[0], ex[1], 0, bd + 2 * w), lamp: { ...can, every: 2 } }, { rect: R(bx[0], bx[1], 0, bd), finish: F.bath.finish, lamp: F.bath.lamp });
        if (i) q.walls.push([edge(i0 + i) - w, ya, edge(i0 + i) + w, yb]); q.walls.push(R(bx[0], bx[1], bd, bd + 2 * w)); q.walls.push(flip ? R(bx[1], bx[1] + 2 * w, 0, bd + 2 * w) : R(bx[0] - 2 * w, bx[0], 0, bd + 2 * w));
        q.doors.push({ x: r2(flip ? bx[1] + w : bx[0] - w), y: r2(deep(1.5)), w: 0.8, swing: flip ? -1 : 1, hang: HANG.palace }); D('g-hall2', id, r2((ex[0] + ex[1]) / 2), hall, 0.92, 'wood');
      }
    };
    row('g-front', 'Guest rooms, front', 2, 6, true); row('g-back', 'Guest rooms, back', 0, 11, false);
    // (the suite round the elevators: its sitting room with the bath by the door, a dressing room along the front, the bedroom behind that)
    const REP = { repeat: many }, S0 = edge(8), S1 = right[0], S2 = right[2], S3 = r2(T.x + T.W), LT = C1.lifts[1], N0 = 13.8;
    Z('g-suite', 2, 'Suite sitting room', [S0, y0, S1, H0], 'blueroom', 'guest', { ...REP, rooms: [{ rect: [S0, y0, S1, 16.9] }, { rect: [S0, 16.9, 40.4, H0], lamp: { ...can, every: 2 } }, { rect: [40.52, 17.02, S1, H0], finish: F.bath.finish, lamp: F.bath.lamp }], walls: [[40.4, 16.9, S1, 17.02], [40.4, 17.02, 40.52, H0]] }); by.get('g-suite').bare.doors.push({ x: 40.46, y: 18.2, w: 0.8, swing: 1, hang: HANG.palace });
    Z('g-dress', 2, 'Suite dressing room', [S1, y0, S3, N0], 'blueroom', 'guest', REP); Z('g-bed', 2, 'Suite bedroom', [S2, N0, S3, LT], 'blueroom', 'guest', REP); D('g-hall2', 'g-suite', 39.4, H0, 0.95); D('g-suite', 'g-dress', S1, 12.7, 1.6, 'open', 2.4); D('g-dress', 'g-bed', 48.2, N0, 5, 'open', 2.6);
    // (housekeeping round the staff's own core, on every floor of the tower)
    const keep = (p, k, hall, more) => { Z(p + '-maid', k, 'Housekeeping', [left[2], N0, edge(2), H0], 'store', 'staff', more); Z(p + '-linen', k, 'Linen', [T.x, y0, edge(2), N0], 'store', 'staff', more); Z(p + '-carts', k, 'Linen carts', [T.x, N0, left[0], C2.lifts[1]], 'store', 'staff', { ...more, ...small(batten, 2.8) }); D(hall, p + '-maid', 11.9, H0, 1, 'steel'); D(p + '-maid', p + '-linen', 11.9, N0, 1.4, 'open', 2.2); D(p + '-linen', p + '-carts', 6.3, N0, 1.4, 'open', 2.2); };
    keep('g', 2, 'g-hall2', REP); by.get('g-hall').bare.doors.push(...by.get('g-hall2').bare.doors.map((d) => Object.assign({}, d)));

    // (three bays to a penthouse: a bedroom with its bath, the salon one comes into, a dining room)
    keep('p', top, 'p-hall', {}); const pent = (id, name, i0, cnt, front) => {
      const { hall, deep, R, full } = facing(front), a = edge(i0), b = edge(i0 + cnt * 3), ya = front ? y0 : H1, yb = front ? H0 : y1, q = Z(id, top, name, [a, ya, b, yb], 'redroom', 'guest', { rooms: [] }).bare, bd = 2.4, wall = (k) => q.walls.push([edge(k) - w, ya, edge(k) + w, yb]);
      for (let i = 0; i < cnt; i++) {
        const k = i0 + i * 3, E = (j) => [j === i0 ? a : edge(j) + w, j + 1 === i0 + cnt * 3 ? b : edge(j + 1) - w], [e0, e1] = E(k), [s0, s1] = E(k + 1), [d0, d1] = E(k + 2);
        q.rooms.push({ rect: R(s0, s1, 0, full) }, { rect: R(d0, d1, 0, full) }, { rect: R(e0, e1, bd + 2 * w, full) }, { rect: R(e0, e1, 0, bd), finish: F.bath.finish, lamp: F.bath.lamp });
        if (i) wall(k); wall(k + 1); wall(k + 2); q.walls.push(R(e0, e1, bd, bd + 2 * w));
        q.doors.push({ x: edge(k + 2), y: r2(deep(3.6)), w: 1.6, top: 2.4 }, { x: edge(k + 1), y: r2(deep(3.6)), w: 0.9, swing: -1, hang: HANG.palace }, { x: r2((e0 + e1) / 2), y: r2(deep(bd + w)), w: 0.9, swing: front ? -1 : 1, hang: HANG.palace }); D('p-hall', id, r2((s0 + s1) / 2), hall, 1.2);
      }
    };
    pent('p-front', 'Penthouses, front', 2, 2, true); pent('p-back', 'Penthouses, back', 0, 3, false);
    Z('p-club', top, 'Penthouse salon', [edge(9), H1, S3, y1], 'guest', 'guest'); D('p-hall', 'p-club', 46.9, H1, 1.6);
    Z('p-butler', top, 'Butlers’ pantry', [S0, y0, S1, H0], 'kitchen', 'staff'); Z('p-plates', top, 'Plates and trays', [S1, y0, S3, N0], 'kitchen', 'staff'); Z('p-wine', top, 'Silver and wine', [S2, N0, S3, LT], 'store', 'staff'); D('p-hall', 'p-butler', 39.4, H0, 1); D('p-butler', 'p-plates', S1, 12.7, 1.6, 'open', 2.2); D('p-plates', 'p-wine', 48.2, N0, 1.4, 'open', 2.2);
    for (const [id, name, r] of [['roof1', 'Stair head', right], ['roof2', 'Staff stair head', left]]) Z(id, top + 1, name, [r[0] - 0.17, r[3], r[2] + 0.17, r[3] + 2], 'store', 'staff', small(batten, 2));

    // ---- the stairs and elevators: a way through the wall before each door of them, on every floor they stop at ---------
    const mid = (r) => r2((r[0] + r[2]) / 2), way = (z, x, y, wide, tall) => by.get(z).bare.doors.push({ x, y, w: wide, ...(tall ? { top: tall } : {}) }), L1 = C1.lifts, tower = ['g-hall2', 'g-hall', 'p-hall'];
    for (const z of ['lobby0', 'lobby', 'lobby2', ...tower]) { way(z, mid(right), right[3], 1.1); for (const x of [L1[0] + 1.42, L1[0] + 4.11]) way(z, r2(x), right[3], 1.3, 2.3); } way('roof1', mid(right), right[3], 1.1);
    for (const z of ['c-hall', 'land', 'land2', ...tower]) { way(z, mid(left), left[3], 1.1); way(z, mid(C2.lifts), left[3], 1.4, 2.3); } way('roof2', mid(left), left[3], 1.1);
    for (const z of ['c-front', 'rpantry', 'landing']) way(z, mid(REAR), REAR[1], 1.1);
    S('s-right', -1, top + 1, 'stairwell', 'Stairs', right, 'n'); S('l-right', -1, top, 'lift', 'Elevators', L1, 'n', { cars: 2 }); S('s-left', -1, top + 1, 'stairwell', 'Staff stairs', left, 'n'); S('l-left', -1, top, 'service', 'Service elevator', C2.lifts, 'n'); S('s-pantry', -1, 1, 'stairwell', 'Pantry stairs', REAR, 's');

    // (the rooms with something in them: js/louis-fit.js; the lamps are its own there, but for those in OWN)
    for (const [id, tone] of Object.entries(FIT)) { const z = by.get(id); z.bare.fit = { id, at: z.rect.slice(0, 2), tone }; if (!OWN.has(id)) z.bare.lamp = { kind: null }; }

    // (into the design's meters)
    const pt = (d) => Object.assign({}, d, { x: r2(d.x + X), y: r2(d.y + Y) }), fine = (r) => [r[0] + X, r[1] + Y, r[2] + X, r[3] + Y].map((v) => Math.round(v * 1000) / 1000), mm = (v) => Math.round(v * 1000) / 1000;
    return out.map((z) => { const o = Object.assign({}, z, { rect: to(z.rect) }); if (!z.bare) return o; const b = Object.assign({}, z.bare); for (const k of ['doors', 'views', 'walls', 'blocks']) if (!b[k].length) delete b[k]; if (b.doors) b.doors = b.doors.map(pt); if (b.views) b.views = b.views.map(pt); if (b.walls) b.walls = b.walls.map(fine); if (b.blocks) b.blocks = b.blocks.map((q) => Object.assign({}, q, { rect: fine(q.rect), z0: mm(q.z0), z1: mm(q.z1) })); if (b.rooms) b.rooms = b.rooms.map((q) => Object.assign({}, q, { rect: fine(q.rect) })); return Object.assign(o, { bare: b }); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
