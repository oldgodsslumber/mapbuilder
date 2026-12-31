/* What stands outdoors at a factory, a utility, a depot or a dock as furniture (js/furnish-*.js), as the yards of the
 * trades have it (js/trade-yard.js): whole near the camera, plain far off, drawn by js/works-live.js.
 *   outPieces.REAL[t]       js/factory-3d.js props of kind t that are furniture: (o, b) => ({ family, fix, w?, d?, h? }) or null (drawn the
 *                           old way); o: the prop, { t, h, look, color, fill, w (across), len (back to front), seed }. Name a
 *                           family here only once its file is in the catalog: nothing else has to change
 *                           (or a list of them, each with x, y: its middle from the room's, across and to the back; z up; turn: a quarter)
 *   outPieces.takes(o)      is this prop one of them?
 *   outPieces.pieces(b)     [{ spec, u, v, a, kind }], as tradeYard.pieces
 *   outPieces.has(b), outPieces.reach(b)   has it any; from how far they are seen (a gas holder further than a rack)
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), OP = (MB.outPieces = {}), r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, F = () => MB.furnish;
  const FAM = (p) => !!p && p.family === 'factory', at = (l, i) => l[(((i | 0) % l.length) + l.length) % l.length];
  // one make to a kind at a place: the same for all of its pieces (n: how many there are to pick from)
  OP.same = (b, key, n) => MB.buildings.hash(`${b.seed}|out|${key}`) % n;
  const BIN = { coal: 'coal', coke: 'coke', sand: 'sand', gravel: 'gravel' };
  OP.REAL = {
    heapbin: (o, b) => ({ family: 'tradebin', fix: { look: [at(['lego', 'poured', 'timber', 'jersey'], OP.same(b, 'heapbin', 4))], fill: [BIN[o.fill] || 'coal'], side: ['both'] } }),
    // (a skip where the room is short, a roll-off container where it is long; ash goes out in closed ones, standing empty)
    skip: (o, b) => { const long = o.len >= 3.9 && o.w >= 2, f = ['scrap', 'wood', 'paper', 'chips', 'trash', 'foam'].includes(o.fill) ? o.fill : 'empty'; return { family: 'skipbin', fix: { look: [long ? 'rolloff' : 'skip'], fill: [f], hue: [at(['yellow', 'green', 'blue', 'red', 'gray'], OP.same(b, 'skip', 5) + (o.seed % 4 ? 0 : 2))] } }; },
    silo: (o, b) => { const w = Math.min(o.w, o.len); return { family: 'cementsilo', w, d: w, fix: { look: [at(['legs', 'ground', 'square', 'ribbed'], o.look)], hue: [at(['white', 'cream', 'gray', 'blue', 'green'], OP.same(b, 'silo', 5))], band: [at(['blue', 'red', 'green', 'orange'], OP.same(b, 'band', 4))] } }; },
    firewood: (o, b) => ({ family: 'woodstack', fix: { look: [at(['posts', 'crates', 'round', 'heap'], o.look)], tree: [at(F() ? F().families.woodstack.slots.tree : ['pine'], OP.same(b, 'wood', 12))] } }),
    emptypallets: (o, b) => ({ family: 'palletstack', fix: { look: [at(['neat', 'skewed', 'neat', 'leaning', 'painted'], o.seed)], wear: [at(['fair', 'worn', 'gray'], OP.same(b, 'pallets', 3))] } }),
    // (js/furnish-outpower.js; a place buys its tanks, its coolers in one color)
    'f-tank': (o, b) => ({ family: 'outtank', fix: { look: [at(['process', 'storage', 'bullet', 'poly', 'cryo'], o.look)], hue: [at(['white', 'cream', 'gray', 'blue', 'green'], OP.same(b, 'tank', 5))], band: [at(['blue', 'red', 'green', 'orange'], OP.same(b, 'band', 4))] } }),
    'f-cooler': (o, b) => ({ family: 'outcooler', fix: { look: [at(['tower', 'coil', 'round', 'vbank'], o.look)], hue: [at(['white', 'cream', 'gray', 'blue', 'green'], OP.same(b, 'cooler', 5))] } }),
    'f-steel': (o, b) => ({ family: 'outsteel', fix: { look: [at(['beams', 'plate', 'tube', 'coils'], o.look)], rust: [at(['fresh', 'brown', 'primed'], OP.same(b, 'steel', 3) + (o.seed % 3 ? 0 : 1))] } }),
    'f-cast': (o, b) => ({ family: 'outcast', fix: { look: [at(['castings', 'crates', 'trays', 'drums'], o.look)], hue: [at(['gray', 'rust', 'blue', 'green'], OP.same(b, 'cast', 4))] } }),
    'f-piece': (o, b) => ({ family: 'outpiece', fix: { look: [at(['panels', 'box', 'rib', 'roll'], o.look)], hue: [at(['primer', 'gray', 'green', 'blue'], OP.same(b, 'piece', 4))] } }),
    // (as high as the catwalk over it, the hopper's rail; a generator's stack, a line's beam stand above the old shape)
    'f-bin': (o, b) => { const w = Math.min(o.w, o.len); return { family: 'outbin', w, d: w, h: o.look === 1 ? o.h + 1.36 : o.h + w * 0.27 + 0.35, fix: { look: [at(['ribbed', 'concrete', 'bolted', 'hopper'], o.look)], hue: [at(F() ? F().families.outbin.slots.hue : ['gray'], OP.same(b, 'bin', 60))], band: [at(F() ? F().families.outbin.slots.band : ['blue'], OP.same(b, 'binband', 60))] } }; },
    'f-pond': (o, b) => ({ family: 'outpond', fix: { look: [at(['round', 'cells', 'tank', 'plant'], o.look)], hue: [at(['green', 'blue', 'gray', 'white'], OP.same(b, 'pond', 4))] } }),
    'f-gen': (o, b) => ({ family: 'outgen', h: o.h + 0.9, fix: { look: [at(['shed', 'hood', 'open', 'container'], o.look)], hue: [at(F() ? F().families.outgen.slots.hue : ['gray'], OP.same(b, 'gen', 60))] } }),
    'u-trans': (o, b) => ({ family: 'outtrans', fix: { look: [at(['tank', 'radiators', 'three', 'dry'], o.look)], hue: [at(['gray', 'green', 'pale', 'cream'], OP.same(b, 'power', 4))], por: [at(['brown', 'cream'], OP.same(b, 'por', 2))] } }),
    'u-poles': (o, b) => ({ family: 'outpoles', h: o.h + 0.25, fix: { look: [at(['lattice', 'round', 'timber', 'taper'], o.look)], por: [at(['brown', 'cream'], OP.same(b, 'por', 2))] } }),
    'u-break': (o, b) => ({ family: 'outbreak', fix: { look: [at(['oil', 'live', 'dead', 'clad'], o.look)], hue: [at(['gray', 'green', 'pale', 'cream'], OP.same(b, 'power', 4))], por: [at(['brown', 'cream'], OP.same(b, 'por', 2))] } }),
    'u-scale': (o, b) => ({ family: 'outscale', fix: { look: [at(['steel', 'concrete', 'rail', 'pit'], o.look)] } }),
    'f-kiln': (o, b) => ({ family: 'outkiln', h: o.h + 1, fix: { look: [at(['tile', 'sheet', 'thatch', 'tunnel'], o.look)], clay: [at(['red', 'tan', 'gray'], OP.same(b, 'kiln', 3))] } }),
    // (js/furnish-outdepot.js and pieces the trades have) containers lie across, one or two rows, stacked as high as the plan says;
    // a tank or an open one only ever on top
    'u-boxes': (o, b) => {
      const R = (i) => MB.buildings.hash(`${o.seed}|box|${i}`) / 4294967296, cool = o.look === 3, nr = cool ? 1 : Math.max(1, Math.floor((o.len + 0.3) / 2.7)), rp = o.len / nr, ns = Math.max(1, Math.floor((o.w + 0.1) / 6.06)), H = 2.59, l = [];
      for (let r = 0; r < nr; r++) {
        const long = ns === 2 && R(r + 60) < 0.45, n = long ? 1 : ns; let row = []; for (let i = 0; i < n; i++) row.push(i);
        for (let t = 0; t < (o.tiers || 1) && row.length; t++) {
          const next = t + 1 < (o.tiers || 1) ? row.filter((i) => R(r * 13 + t * 5 + i + 100) > 0.28) : [];
          for (const i of row) { const id = r * 17 + t * 7 + i, q = R(id + 200), top = !next.includes(i); l.push({ family: 'shipbox', w: 2.44, d: long ? 12.19 : 6.06, h: H, x: n === 1 ? 0 : (i - 0.5) * (o.w / 2), y: rp * (r + 0.5) - o.len / 2, z: t * H, turn: R(id + 300) < 0.5 ? 1 : 3, fix: { look: [cool ? 'cooled' : top && !long && q < 0.08 ? 'tank' : top && q < 0.2 ? 'opentop' : 'dry'], hue: [at(['rust', 'blue', 'green', 'orange', 'gray', 'teal', 'wine', 'cream', 'navy'], Math.floor(R(id + 400) * 9))] } }); }
          row = next;
        }
      }
      return l;
    },
    'u-fuel': (o, b) => ({ family: 'fueltank', h: o.h + 1.3, fix: { look: [at(['cone', 'floating', 'dome', 'wrapped'], o.look)], hue: [at(['white', 'gray', 'cream', 'green'], o.look)], band: [at(['red', 'blue', 'green', 'orange'], OP.same(b, 'band', 4))] } }),
    'u-meter': (o, b) => ({ family: 'meterhut', h: o.look ? o.h + 0.4 : o.h + 1.2, fix: { look: [at(['brick', 'block', 'ribbed', 'cast'], o.look)] } }),
    'u-wash': (o, b) => ({ family: 'truckwash', h: at([2.5, 2.5, 4.6, 5.1], o.look), fix: { look: [at(['low', 'walls', 'arches', 'roof'], o.look)] } }),
    'u-booth': (o, b) => ({ family: 'gatebooth', fix: { look: [at(['flat', 'slant', 'gable', 'deep'], o.look)] } }),
    // (their arm, their front edge stand over the water; a ramp's piles start on its bed)
    'u-hoist': (o, b) => ({ family: 'quayhoist', fix: { look: [at(['davit', 'mast', 'knuckle', 'basket'], o.look)] } }),
    'u-ramp': (o, b) => [{ family: 'ferryramp', z: -0.9, h: o.h + 0.9, fix: { look: [at(['girder', 'portal', 'weights', 'float'], o.look)] } }],
    // (js/furnish-outwater.js; h: up to the top of the rail, the vent on the roof)
    'u-clar': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'clarifier', w: q, d: q, h: [2.6, 3.1, 5, 2.6][o.look] || 2.6, fix: { look: [at(['half', 'truss', 'dome', 'dry'], o.look)], hue: [at(['gray', 'blue', 'green', 'white', 'cream'], OP.same(b, 'clar', 5))], water: [at(['clear', 'murky'], OP.same(b, 'clarwater', 2))] } }; },
    'u-dig': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'digester', w: q, d: q, h: o.h + 0.9, fix: { look: [at(['brick', 'floating', 'egg', 'clad'], o.look)], hue: [at(['cream', 'green', 'gray', 'white', 'tan', 'blue'], OP.same(b, 'dig', 6))] } }; },
    'u-water': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'watertank', w: q, d: q, h: o.h + [2.2, 0.8, 2.4, 1.6][o.look % 4], fix: { look: [at(['welded', 'hoops', 'bolted', 'brick'], o.look)], hue: [at(['white', 'cream', 'green', 'blue', 'gray', 'tan'], OP.same(b, 'water', 6))] } }; },
    'u-holder': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'gasholder', w: q, d: q, h: o.h + [0.4, 0.4, 0.6, 1.2][o.look % 4], fix: { look: [at(['lattice', 'columns', 'spiral', 'waterless'], o.look)], hue: [at(['green', 'gray', 'red', 'cream', 'blue'], OP.same(b, 'holder', 5))], fill: [o.look % 4 === 1 ? 'low' : 'high'] } }; },
    'u-basin': (o, b) => ({ family: 'settlebasin', h: [2.2, 2.5, 2.75, 2.15][o.look % 4], fix: { look: [at(['launders', 'baffles', 'scraper', 'covers'], o.look)], hue: [at(['blue', 'green', 'gray', 'cream'], OP.same(b, 'clar', 4))] } }),
    'u-aer': (o, b) => ({ family: 'aeration', h: [2.5, 2.5, 2.85, 2.85][o.look % 4], fix: { look: [at(['bubbles', 'ditch', 'wheels', 'mixers'], o.look)], hue: [at(['blue', 'green', 'gray', 'cream'], OP.same(b, 'clar', 4))] } }),
    'u-dry': (o, b) => ({ family: 'drybed', h: o.look === 3 ? 2.95 : 1.8, fix: { look: [at(['wet', 'cracked', 'emptied', 'glasshouse'], o.look)], hue: [at(['blue', 'green', 'gray'], OP.same(b, 'clar', 3))] } }),
    'u-screen': (o, b) => ({ family: 'headworks', h: o.look === 3 ? 2.6 : 3.3, fix: { look: [at(['bars', 'steps', 'drum', 'oilpit'], o.look)], hue: [at(['blue', 'green', 'gray', 'cream'], OP.same(b, 'clar', 4))] } }),
    'u-scrub': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'gasscrub', w: q, d: q, h: o.h + 0.6, fix: { look: [at(['tower', 'gallery', 'square', 'twin'], o.look)], hue: [at(['tar', 'oxide', 'green', 'gray'], OP.same(b, 'gasworks', 4))] } }; },
    'u-well': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'gaswell', w: q, d: q, h: o.h + 0.7, fix: { look: [at(['dome', 'stave', 'drum', 'box'], o.look)], hue: [at(['gray', 'green', 'cream', 'rust'], OP.same(b, 'well', 4))] } }; },
    'u-pur': (o, b) => ({ family: 'gaspurifier', h: 4.2, fix: { look: [at(['cast', 'split', 'seal', 'brick'], o.look)], hue: [at(['black', 'oxide', 'green', 'gray'], OP.same(b, 'gasworks', 4))] } }),
    'u-tar': (o, b) => { const q = Math.min(o.w, o.len); return { family: 'tartank', w: q, d: q, h: o.h + 0.6, fix: { look: [at(['riveted', 'lagged', 'raised', 'lying'], o.look)], hue: [at(['black', 'brown', 'gray', 'green'], OP.same(b, 'tar', 4))] } }; },
    'u-bunker': (o, b) => ({ family: 'cokebunker', fix: { look: [at(['riveted', 'ribbed', 'concrete', 'timber'], o.look)], hue: [at(['gray', 'oxide', 'green', 'black'], OP.same(b, 'bunker', 4))], fill: [o.fill === 'coke' ? 'coke' : 'coal'] } }),
    'u-hot': (o, b) => ({ family: 'outtank', fix: { look: [at(['storage', 'process', 'poly', 'storage'], o.look)], hue: [at(['gray', 'white', 'green', 'cream'], o.look)], band: ['red'] } }),
    'u-fire': (o, b) => ({ family: 'outtank', w: 4, d: 4.05, fix: { look: ['storage'], hue: [at(['white', 'cream', 'gray', 'blue'], o.look)], band: ['red'] } }),
    // (a truck stands beside each island, under its roof)
    'u-rack': (o, b) => { const n = Math.max(1, Math.floor((o.w + 0.05) / 6.5)), f = { look: [at(['platform', 'steel', 'platform', 'skid'], o.look)], tone: [at(['yellow', 'red', 'blue', 'gray'], OP.same(b, 'rack', 4))] }; return Array.from({ length: n }, (_, i) => ({ family: 'loadrack', turn: 1, w: Math.min(5.4, o.len), d: Math.min(6.5, o.w / n), x: (i - (n - 1) / 2) * Math.min(6.5, o.w / n), fix: f })); },
    'u-traps': (o, b) => { const nx = Math.max(1, Math.round(o.w / 1.35)), ny = Math.max(1, Math.floor((o.len + 0.02) / 0.64)), l = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (nx * ny > 2 && MB.buildings.hash(`${o.seed}|trap|${i}|${j}`) % 9 === 0) continue; l.push({ family: 'traps', w: Math.min(1.5, o.w / nx - 0.04), d: 0.6, h: Math.min(1.6, o.h), x: (i - (nx - 1) / 2) * (o.w / nx), y: (j - (ny - 1) / 2) * 0.64, fix: { look: [j === 0 && MB.buildings.hash(`${o.seed}|buoy|${i}`) % 7 === 0 ? 'buoys' : at(['crab', 'lobster', 'eel', 'crab'], o.look)] } }); } return l; },
  };
  OP.takes = (o) => !!OP.REAL[o.t];
  const raw = (b) => { const p = MB.industryPlan && MB.industryPlan.of(b); return FAM(p) && MB.factory3d ? MB.factory3d.all(b, p) : []; };
  // cut to the room it has; a family that cannot be made that small is told in OP.lost
  const cut = (spec, want) => { const def = F().families[spec.family], s = Object.assign({}, spec); for (const k in want) { const d = def.dims[k], r = typeof d === 'function' ? d(s) : d; s[k] = r3(Math.max(r[0], Math.min(r[1], want[k]))); } return s; };
  OP.pieces = (b) => {
    if (!F()) return []; const p = MB.industryPlan.of(b), out = [];
    raw(b).forEach((o, i) => {
      if (!OP.takes(o)) return; const l = OP.REAL[o.t](o, b), a = Math.atan2(o.nose[0], -o.nose[1]), many = Array.isArray(l), c = Math.cos(a), e = Math.sin(a);
      (many ? l : l ? [l] : []).forEach((q, j) => {
        const s = cut(F().roll(q.family, MB.buildings.hash(`${b.seed}|out|${i}|${o.t}` + (many ? '|' + j : '')), q.fix), { w: q.w || (q.turn ? o.len : o.w), d: q.d || (q.turn ? o.w : o.len), h: q.h || o.h }), x = q.x || 0, y = q.y || 0, w = q.turn ? s.d : s.w, d = q.turn ? s.w : s.d;
        if (Math.abs(x) + w / 2 > o.w / 2 + 0.03 || Math.abs(y) + d / 2 > o.len / 2 + 0.03) { (OP.lost = OP.lost || []).push([o.t, q.family, o.w, o.len, w, d]); return; }
        out.push(Object.assign({ spec: s, u: r2(o.u + x * c - y * e), v: r2(o.v + x * e + y * c), a: a + (q.turn ? (q.turn * Math.PI) / 2 : 0), kind: (p.lot[o.plot] || {}).label || o.t }, q.z ? { z: r2(q.z) } : {}));
      });
    });
    return out;
  };
  OP.has = (b) => raw(b).some(OP.takes);
  OP.reach = (b) => { const h = Math.max(0, ...raw(b).filter(OP.takes).map((o) => o.h)); return r2(Math.max(380, Math.min(1600, h * 130))); };
})(typeof window !== 'undefined' ? window : globalThis);
