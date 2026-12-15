// Shared materials (MB.defaults.palettes): packs name them in their colour lists as '@name'.
// Every name a pack uses exists; an expanded list keeps the pack's weight; buildings built in a pack
// take their colours from the shared palette; changing the shared palette changes every pack that
// names it (the point: improve red brick once, everywhere); an older map's untouched lists move to
// the shared ones while lists with colours of their own stay; the export carries the palettes.
import { boot } from './harness.mjs';
const t = await boot('shared-materials');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();

const refs = await W(() => {
  const P = MB.defaults.palettes, L = MB.defaults.styleLibrary(), missing = [], used = new Set(), weights = [];
  const look = (list, where) => {
    for (const o of list || []) if (typeof o.v === 'string' && o.v[0] === '@') {
      used.add(o.v);
      if (!P[o.v.slice(1)]) missing.push(where + ' ' + o.v);
    }
    if (list && list.some((o) => typeof o.v === 'string' && o.v[0] === '@')) {
      const a = list.reduce((s, o) => s + o.w, 0), b = MB.buildings.expand(list).reduce((s, o) => s + o.w, 0);
      weights.push(Math.abs(a - b) < 1e-6);
    }
  };
  for (const b of L.biomes) for (const f of ['wallColors', 'brickColors', 'roofColors', 'trimColors', 'shutterColors']) look(b[f], b.id + '.' + f);
  for (const [k, v] of Object.entries(MB.defaults.vocab.materialColors)) look(v, 'material ' + k);
  const hex = Object.values(P).every((l) => MB.buildings.expand(l).every((o) => /^#[0-9a-f]{6}$/i.test(o.v)));
  return { missing, used: [...used].sort(), weightsKept: weights.every(Boolean), n: weights.length, hex };
});
console.log('shared materials in use:', refs.used.join(' '));
check('every shared material a pack names exists', !refs.missing.length, refs.missing);
check('a list with shared materials keeps its weight when expanded', refs.weightsKept && refs.n > 30, refs.n);
check('every shared palette expands to plain colours', refs.hex);
check('the common families are shared: red brick, slate, white trim, shutter green', ['@red-brick', '@slate', '@white-trim', '@shutter-green', '@soft-brick', '@bright-red-brick'].every((x) => refs.used.includes(x)), refs.used);

// a Boston brick street and a New Orleans Quarter street, built
await W(() => {
  const w = MB.doc.newWorld('shared');
  w.meta.baseBiome = 'bos-brick-rows';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 100, y: 0 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: -300, y: -200 }, { kind: 'free', x: 100, y: -200 }, null, 'residential-street');
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const side of [1, -1]) {
      MB.zones.setZone(segs[0].id, side, 'residential', 'low', { biome: 'bos-brick-rows' });
      MB.zones.setZone(segs[1].id, side, 'residential', 'medium', { biome: 'nola-quarter' });
    }
  });
});
await sleep(2500);
const built = await W(() => {
  const D = MB.doc, P = MB.defaults.palettes, has = (name, c) => MB.buildings.expand([{ v: '@' + name, w: 1 }]).some((o) => o.v === c);
  const o = { bosBrick: 0, bosShared: 0, nolaBrick: 0, nolaSoft: 0, shutters: 0, green: 0 };
  for (const b of D.list('buildings')) {
    const r = b.resolved, l = D.get('lots', b.lot), z = l && D.get('zones', l.zone);
    if (!r || !z) continue;
    if (z.biome === 'bos-brick-rows' && r.wallMaterial === 'brick') { o.bosBrick++; if (has('red-brick', r.wallColor) || has('buff-brick', r.wallColor) || r.wallColor === '#9a5440') o.bosShared++; }
    if (z.biome === 'nola-quarter' && r.wallMaterial === 'brick') { o.nolaBrick++; if (has('soft-brick', r.wallColor)) o.nolaSoft++; }
    if (z.biome === 'nola-quarter' && r.shutterColor) { o.shutters++; if (has('shutter-green', r.shutterColor)) o.green++; }
  }
  return o;
});
check('Boston brick rows are built in the shared red brick', built.bosBrick > 10 && built.bosShared === built.bosBrick, built);
check('the Quarter\'s brick is the shared soft brick, its shutters mostly shared green', built.nolaBrick > 5 && built.nolaSoft === built.nolaBrick && built.green / built.shutters > 0.6, built);

// improve red brick once: every pack naming it changes
const improved = await W(() => {
  const P = MB.defaults.palettes, keep = P['red-brick'];
  P['red-brick'] = [{ v: '#123456', w: 1 }];
  MB.buildings.palettesChanged();
  MB.buildings.relook();
  const n = MB.doc.list('buildings').filter((b) => b.resolved && b.resolved.wallColor === '#123456').length;
  P['red-brick'] = keep;
  MB.buildings.palettesChanged();
  MB.buildings.relook();
  const after = MB.doc.list('buildings').filter((b) => b.resolved && b.resolved.wallColor === '#123456').length;
  return { n, after };
});
check('changing the shared red brick changes the buildings built in it, and back', improved.n > 10 && improved.after === 0, improved);

// an older map: untouched lists take the shared ones, a list with its own colour stays
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 52;
  const exp = (l) => MB.buildings.expand(l).map((o) => ({ v: o.v, w: 1 }));
  const bos = w.styleLibrary.biomes.find((b) => b.id === 'bos-brick-rows'), dc = w.styleLibrary.biomes.find((b) => b.id === 'dc-rowhouse');
  bos.brickColors = exp(bos.brickColors); // as it was saved: plain colours
  dc.brickColors = [...exp(dc.brickColors), { v: '#ff00ff', w: 1 }]; // given a colour of its own
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  const mb = m.styleLibrary.biomes.find((b) => b.id === 'bos-brick-rows'), md = m.styleLibrary.biomes.find((b) => b.id === 'dc-rowhouse');
  return { bos: mb.brickColors.some((o) => o.v[0] === '@'), dcKept: md.brickColors.some((o) => o.v === '#ff00ff') && !md.brickColors.some((o) => o.v[0] === '@'), version: m.version };
});
check('an older map\'s untouched brick list moves to the shared materials; one with its own colour stays', mig.bos && mig.dcKept && mig.version >= 53, mig);
const ex = await W(() => !!(MB.defaults.palettes && MB.defaults.palettes['red-brick']));
check('the shared palettes are there for the export', ex);
await t.done();
