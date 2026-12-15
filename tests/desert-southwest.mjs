// Desert Southwest rebuilt (DESERT_SOUTHWEST_PLAN.md): its own types in every zone, inside the
// plan's heights (houses 1-2, walk-ups 3, resort hotels 4, corridor offices 8, a tower 14); tile
// ranches with two- and three-car garages; block walls round the back yards; cobra lamps;
// migration. Shots `dsw-*`.
import { rebuiltPackTest } from './lib-rebuilt-pack.mjs';
await rebuiltPackTest({
  name: 'desert-southwest', pack: 'desert-southwest', prefix: 'dsw-', from: 55, lamp: 'cobra', tallest: 58,
  caps: { 'residential/estate': 2, 'residential/low': 2, 'residential/medium': 1, 'residential/high': 3, 'commercial/low': 4, 'commercial/medium': 4, 'commercial/high': 4, 'office/low': 1, 'office/medium': 3, 'office/high': 14, 'industrial/low': 2, 'industrial/medium': 2, 'industrial/high': 2 },
  need: { 'residential/low': 2, 'office/high': 6 },
  houses: /^dsw-(tile-ranch|two-storey-tract|hacienda|pueblo-revival|desert-contemporary)$/, garageShare: 0.75,
  extra: async (page) => {
    const o = await page.evaluate(() => {
      let yards = 0, block = 0;
      for (const b of MB.doc.list('buildings')) {
        if (!/^dsw-(tile-ranch|two-storey-tract)$/.test(b.buildingType)) continue;
        const g = MB.garden.of(b);
        if (!g) continue;
        yards++;
        if (g.fenceStyles.includes('block-wall')) block++;
      }
      return { yards, block };
    });
    return [['the tract houses wall their back yards in concrete block', o.yards > 30 && o.block / o.yards > 0.6, o]];
  },
  shots: [['dsw-tile-ranch', 'tile-ranch'], ['dsw-two-storey-tract', 'tract'], ['dsw-hacienda', 'hacienda'], ['dsw-pueblo-revival', 'pueblo'], ['dsw-sonoran-row', 'sonoran-row'], ['dsw-taco-shop', 'taco'], ['dsw-resort-hotel', 'resort'], ['dsw-chip-fab', 'fab']],
});
