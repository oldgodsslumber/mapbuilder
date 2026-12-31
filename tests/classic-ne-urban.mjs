// Classic Northeast urban given its own types (CLASSIC_NE_URBAN_PLAN.md): every zone builds them or
// the Boston types it recycles; heights inside the plan (houses 2-3, three-deckers and sixes 3,
// apartment blocks 6, Main Street 4, hotels 9, insurance towers 18, a modern tower 26); textile mills
// long and narrow; migration. Shots `cnu-*`.
import { rebuiltPackTest } from './lib-rebuilt-pack.mjs';
await rebuiltPackTest({
  name: 'classic-ne-urban', pack: 'classic-northeast-urban', prefix: 'cnu-', from: 57, tallest: 105,
  caps: { 'residential/estate': 3, 'residential/low': 3, 'residential/medium': 3, 'residential/high': 6, 'commercial/low': 4, 'commercial/medium': 4, 'commercial/high': 9, 'office/low': 3, 'office/medium': 18, 'office/high': 26, 'industrial/low': 2, 'industrial/medium': 4, 'industrial/high': 5 },
  need: { 'residential/medium': 3, 'office/high': 12, 'industrial/high': 4 },
  extra: async (page) => {
    const o = await page.evaluate(() => {
      let mills = 0, narrow = 0;
      for (const b of MB.doc.list('buildings')) if (b.buildingType === 'cnu-textile-mill' && b.resolved) {
        mills++;
        const f = b.resolved.footprint, xs = f.map((p) => p[0]), ys = f.map((p) => p[1]), w = Math.max(...xs) - Math.min(...xs), d = Math.max(...ys) - Math.min(...ys);
        if (Math.max(w, d) / Math.min(w, d) > 1.45 && Math.min(w, d) < 30.5) narrow++;
      }
      return { mills, narrow };
    });
    return [['the textile mills are longer than wide and no more than 30 m through (daylight to the middle)', o.mills >= 2 && o.narrow / o.mills > 0.6, o]];
  },
  shots: [['cnu-perfect-six', 'perfect-six'], ['cnu-italianate-row', 'row'], ['cnu-mill-duplex', 'mill-duplex'], ['cnu-main-street-block', 'main-street'], ['cnu-insurance-tower', 'insurance'], ['cnu-textile-mill', 'mill'], ['cnu-savings-bank', 'bank']],
});
