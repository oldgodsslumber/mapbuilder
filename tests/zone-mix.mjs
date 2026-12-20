// What you can walk into, per regional pack and commercial zone (an audit tool, not part of the
// suite): every type a pack fills a zone with, weighted by its fill, each trade by its weight, run
// through the real room rule (MB.buildings.roomUser + MB.interiorKinds.recipeOf) to the room's
// recipe. Prints one line per pack and zone: "recipe/trade share%" sorted by share; "closed" is
// what you can't walk into (houses, apartments, offices without a walk-in, works).
//   MB_TEST_PORT=9540 node tests/zone-mix.mjs [pack ...] [--use commercial] [--json out.json]
import fs from 'node:fs';
import { boot } from './harness.mjs';
const args = process.argv.slice(2), flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
const use = flag('--use') || 'commercial', json = flag('--json'), only = args;
const t = await boot('zone-mix');
await t.open();
const got = await t.page.evaluate(({ use, only }) => {
  const d = MB.defaults.styleLibrary(), B = MB.buildings, K = MB.interiorKinds, out = {};
  const packs = d.biomes.map((b) => b.id).filter((id) => (!only.length || only.includes(id)) && d.buildingTypes.some((t) => (t.fills || []).some((f) => f.biome === id)));
  for (const p of packs) {
    for (const dens of ['low', 'medium', 'high']) {
      const mix = {};
      let tot = 0;
      for (const type of d.buildingTypes) for (const f of type.fills || []) {
        if (f.biome !== p || f.use !== use || f.density !== dens) continue;
        const w = f.weight != null ? f.weight : f.w != null ? f.w : 1;
        const tr = Array.isArray(type.trades) && type.trades.length ? type.trades : [{ v: null, w: 1 }];
        const tw = tr.reduce((a, o) => a + (o.w != null ? o.w : 1), 0);
        for (const o of tr) {
          const t0 = o && typeof o === 'object' ? o.v : o, trade = typeof t0 === 'string' && t0.includes('/') ? t0.slice(0, t0.indexOf('/')) : t0, ww = (w * (o && o.w != null ? o.w : 1)) / tw;
          let key;
          try {
            const r = { biome: p, trade }, ru = B.roomUser({ seed: 1 }, r, type, type.floorHeight || 3.6, 5);
            const u = Math.floor(ru.ground()), rec = B.WALKIN.includes(u) ? K.recipeOf(u, trade, ru.chr, false) : null;
            key = (rec || 'closed') + '/' + (t0 || type.character || type.id);
          } catch (e) { key = 'error/' + type.id; }
          mix[key] = (mix[key] || 0) + ww;
          tot += ww;
        }
      }
      out[p + ' ' + use + '/' + dens] = Object.entries(mix).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round((100 * v) / (tot || 1)) + '%');
    }
  }
  return out;
}, { use, only });
for (const [k, v] of Object.entries(got)) console.log(k.padEnd(42), v.join(', '));
if (json) fs.writeFileSync(json, JSON.stringify(got, null, 1));
await t.done?.();
process.exit(0);
