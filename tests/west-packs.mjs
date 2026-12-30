// The West Coast, Las Vegas and Honolulu packs (WEST_PACKS_PLAN.md): LA Flats & Boulevards, LA
// Downtown & Wilshire, SF Victorian & Edwardian Rows, SF Downtown & SoMa, San Diego Beach Towns,
// San Diego Downtown & Gaslamp, Las Vegas Strip & Downtown, Las Vegas Valley, Honolulu Waikiki &
// Downtown, Honolulu Neighbourhoods. Every zone of every pack builds, only from the pack's own (or
// recycled) types, two or more of them; each pack keeps under its height cap; the San Francisco rows
// stand wall to wall with bays; Honolulu's plantation houses stand on posts; the new trees and
// landmarks are there; an older map picks the packs up (migration 63 -> 64).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('west-packs');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['la-flats', 'la-downtown', 'sf-rows', 'sf-downtown', 'sd-beach', 'sd-downtown', 'lv-strip', 'lv-valley', 'hnl-waikiki', 'hnl-neighborhoods'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// [the tallest a building may stand (m, walls and a crown), the most storeys]
const CAPS = { 'la-flats': [56, 13], 'la-downtown': [245, 60], 'sf-rows': [21, 5], 'sf-downtown': [245, 58], 'sd-beach': [9.6, 3], 'sd-downtown': [152, 40], 'lv-strip': [130, 38], 'lv-valley': [22, 5], 'hnl-waikiki': [122, 36], 'hnl-neighborhoods': [16, 4] };

// the library: every zone of every West pack has two types or more
const lib = await W((PACKS) => {
  const d = MB.defaults.styleLibrary(), out = {};
  for (const p of PACKS) {
    const z = {};
    for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === p) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
    out[p] = { pack: !!d.biomes.find((b) => b.id === p), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === p).length };
  }
  return out;
}, PACKS);
const ZK = ZONES.map((z) => z.join('/'));
const thin = PACKS.flatMap((p) => ZK.filter((k) => (lib[p].zones[k] || 0) < 2).map((k) => p + ' ' + k));
check('all ten West packs are in the library, with presets', PACKS.every((p) => lib[p].pack && lib[p].presets >= 2), Object.fromEntries(PACKS.map((p) => [p, lib[p].presets])));
check('every zone of every West pack has two or more types to fill it', !thin.length, thin);

const got = [];
for (const half of [PACKS.slice(0, 5), PACKS.slice(5)]) {
  await W(({ PACKS, ZONES }) => {
    const w = MB.doc.newWorld('west');
    w.meta.baseBiome = PACKS[0];
    MB.doc.load(w);
    const R = MB.roads, streets = [];
    MB.doc.transact('map', () => {
      PACKS.forEach((p, pi) => ZONES.forEach((z, zi) => {
        const x0 = -1300 + pi * 560, y = 900 - zi * 150;
        R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 460, y }, null, 'residential-street');
        streets.push({ pack: p, use: z[0], density: z[1], x: x0 + 230, y });
      }));
    });
    const segs = MB.doc.list('roads.segments');
    MB.doc.transact('zones', () => {
      for (const s of streets) {
        const seg = segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - s.y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - s.x) < 1; });
        s.seg = seg.id;
        for (const side of [1, -1]) MB.zones.setZone(seg.id, side, s.use, s.density, { biome: s.pack });
      }
    });
    window.__streets = streets;
  }, { PACKS: half, ZONES });
  await sleep(4000);
  got.push(...(await W(() => {
    const D = MB.doc, B = MB.buildings, out = [];
    for (const s of window.__streets) {
      const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
      const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
      out.push({
        pack: s.pack, zone: s.use + '/' + s.density, n: bs.length,
        types: [...new Set(bs.map((b) => b.buildingType))],
        own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === s.pack)),
        floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
        heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
        bays: bs.filter((b) => b.resolved && b.resolved.massing && b.resolved.massing.wings.some((w) => w.bay)).length,
        piers: bs.filter((b) => b.resolved && b.resolved.piers).length,
        houses: bs.filter((b) => /^hnn-plantation-cottage$/.test(b.buildingType)).length,
      });
    }
    return out;
  })));
}
for (const g of got) console.log(g.pack.padEnd(18), g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone of every West pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in a West zone is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 14, one.map((g) => g.pack + ' ' + g.zone));
const over = PACKS.map((p) => {
  const gs = got.filter((g) => g.pack === p), h = Math.max(0, ...gs.flatMap((g) => g.heights)), f = Math.max(0, ...gs.flatMap((g) => g.floors));
  return { p, h: +h.toFixed(1), f, ok: h <= CAPS[p][0] && f <= CAPS[p][1] };
});
console.log('heights', JSON.stringify(over));
check('every West pack keeps under its height cap', over.every((o) => o.ok), over.filter((o) => !o.ok));
const tall = (p) => over.find((o) => o.p === p).h;
check('the downtowns rise: LA and SF over 120 m, San Diego, Waikiki and the Strip over 60 m', tall('la-downtown') > 120 && tall('sf-downtown') > 120 && tall('sd-downtown') > 60 && tall('hnl-waikiki') > 60 && tall('lv-strip') > 60, over.map((o) => o.p + ' ' + o.h));
const sfLow = got.find((g) => g.pack === 'sf-rows' && g.zone === 'residential/low');
check('the San Francisco rows carry their bays', sfLow.bays / sfLow.n > 0.6, sfLow);
const hnLow = got.find((g) => g.pack === 'hnl-neighborhoods' && g.zone === 'residential/low');
check('Honolulu\'s plantation houses stand on posts', hnLow.houses > 3 && hnLow.piers >= hnLow.houses, hnLow);

// what is drawn stays where it belongs (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.trees > 20 && clashOk(clash), clashBad(clash));

// a hotel at the sidewalk keeps its porte-cochere's canopy out of the street (only its roof sign)
const pc = await W(() => {
  const o = { wall: 0, wallCanopy: 0, yard: 0, yardCanopy: 0 };
  for (const b of MB.doc.list('buildings')) {
    const t = MB.buildings.type(b.buildingType), r = b.resolved;
    if (!r || t.character !== 'hotel') continue;
    const wall = t.streetWall || t.flush, can = r.features.includes('porte-cochere');
    if (wall) { o.wall++; if (can) o.wallCanopy++; } else { o.yard++; if (can) o.yardCanopy++; }
  }
  return o;
});
check('no hotel built to the sidewalk stands its porte-cochere in the street; set-back hotels keep theirs', pc.wall > 5 && !pc.wallCanopy && pc.yardCanopy > 0, pc);

// the trees, the cable car, the landmarks
const extra = await W(() => {
  const want = ['fan-palm', 'queen-palm', 'coconut-palm', 'jacaranda', 'monkeypod', 'eucalyptus', 'monterey-cypress', 'ficus', 'plumeria'];
  return {
    missing: want.filter((s) => !MB.trees.SPECIES.some((x) => x.id === s)),
    landmarks: MB.doc.world.designs.filter((d) => ['d-la-observatory', 'd-sf-ferry-terminal', 'd-sd-bell-tower', 'd-lv-resort-casino', 'd-hnl-harbor-tower'].includes(d.id)).length,
    cable: MB.defaults.styleLibrary().biomes.filter((b) => b.transit && b.transit.streetcar === 'cable').map((b) => b.id),
  };
});
check('the West trees are all there', !extra.missing.length, extra.missing);
check('a new map has the five West landmark designs', extra.landmarks === 5, extra.landmarks);
check('San Francisco\'s packs run cable cars', extra.cable.length === 2, extra.cable);

// an older map opened now picks the packs up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  const d = MB.defaults.styleLibrary(), west = MB.defaults.westPacks;
  w.version = 63;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !west.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !(t.fills || []).some((f) => west.includes(f.biome)) || ['gas-station', 'warehouse', 'us-office-park'].includes(t.id))
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !west.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !west.includes(p.biome));
  w.designs = (w.designs || []).filter((x) => !/^d-(la|sf|sd|lv|hnl)-/.test(x.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: west.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => west.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => west.includes(f.biome))).length,
    gas: (lib.buildingTypes.find((t) => t.id === 'gas-station').fills || []).filter((f) => west.includes(f.biome)).length,
    landmarks: m.designs.filter((x) => /^d-(la|sf|sd|lv|hnl)-/.test(x.id)).length,
  };
});
check('an older map gets the ten packs, their types (recycled ones too) and the landmarks', mig.version >= 64 && mig.packs === 10 && mig.types === mig.want && mig.gas >= 4 && mig.landmarks === 7, mig); // the five, plus the two Las Vegas casinos added later

await t.done();
