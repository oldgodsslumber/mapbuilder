// Southern / Gulf rebuilt (SOUTHERN_GULF_PLAN.md): its own types in every zone (the New Orleans
// shotguns and corner stores and the strip pads recycled), inside the plan's heights (houses 1-2,
// apartments 3, hotels 5, campus 6, an energy-corridor tower 16); brick ranches with garages;
// houses on stilts; cobra lamps; migration. Shots `sgf-*`.
import { rebuiltPackTest } from './lib-rebuilt-pack.mjs';
await rebuiltPackTest({
  name: 'southern-gulf', pack: 'southern-gulf', prefix: 'sgf-', from: 56, lamp: 'cobra', tallest: 68,
  caps: { 'residential/estate': 2, 'residential/low': 2, 'residential/medium': 2, 'residential/high': 3, 'commercial/low': 2, 'commercial/medium': 5, 'commercial/high': 5, 'office/low': 2, 'office/medium': 4, 'office/high': 16, 'industrial/low': 1, 'industrial/medium': 2, 'industrial/high': 3 },
  need: { 'residential/low': 2, 'office/high': 8 },
  houses: /^sgf-(brick-ranch|two-storey-brick|acadian-cottage|acadian-estate)$/, garageShare: 0.6,
  extra: async (page) => {
    const o = await page.evaluate(() => {
      let stilts = 0, up = 0;
      for (const b of MB.doc.list('buildings')) if (b.buildingType === 'sgf-stilt-house' && b.resolved) { stilts++; if (b.resolved.piers && b.resolved.foundation >= 2.3) up++; }
      return { stilts, up };
    });
    return [['the coastal houses stand on stilts above the flood line', o.stilts >= 3 && o.up === o.stilts, o]];
  },
  shots: [['sgf-brick-ranch', 'brick-ranch'], ['sgf-acadian-cottage', 'acadian'], ['sgf-stilt-house', 'stilts'], ['sgf-greek-revival', 'greek-revival'], ['sgf-raised-cottage', 'raised-cottage'], ['sgf-seafood-shack', 'seafood'], ['sgf-corridor-tower', 'tower'], ['sgf-chemical-plant', 'chemical']],
});
