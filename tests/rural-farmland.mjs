// Rural farmland given its own types (RURAL_FARMLAND_PLAN.md): every zone builds them or the
// northeast farms and country stores it recycles; heights inside the plan (houses 1-2, Main Street
// 2-3, county buildings 3, a grain elevator the one tall thing, < 32 m); low industry laid out as
// farms with farmsteads; migration. Shots `rfl-*`.
import { rebuiltPackTest } from './lib-rebuilt-pack.mjs';
await rebuiltPackTest({
  name: 'rural-farmland', pack: 'rural-farmland', prefix: 'rfl-', from: 58, tallest: 32,
  caps: { 'residential/estate': 2, 'residential/low': 2, 'residential/medium': 2, 'residential/high': 2, 'commercial/low': 2, 'commercial/medium': 3, 'commercial/high': 3, 'office/low': 1, 'office/medium': 3, 'office/high': 3, 'industrial/low': 2, 'industrial/medium': 3, 'industrial/high': 3 },
  need: { 'residential/medium': 2, 'commercial/medium': 2 },
  extra: async (page) => {
    const o = await page.evaluate(() => {
      let farms = 0, steads = 0, elevators = 0, tallElev = 0;
      for (const b of MB.doc.list('buildings')) {
        const r = b.resolved;
        if (!r) continue;
        const l = MB.doc.get('lots', b.lot);
        if (l && l.land === 'farm') { farms++; if (r.farmstead) steads++; }
        if (b.buildingType === 'rfl-grain-elevator') { elevators++; if (Math.max(r.height, ...(r.sections || []).map((s) => (s.z || 0) + s.height)) >= 20 && r.elevator && r.elevator.bins.length >= 2) tallElev++; }
      }
      return { farms, steads, elevators, tallElev };
    });
    return [['low industry is laid out as farms with farmsteads', o.farms >= 4 && o.steads / o.farms > 0.6, o], ['grain elevators stand 20 m and more (75% of a real one): a row of bins, a headhouse on top', o.elevators >= 1 && o.tallElev === o.elevators, o]];
  },
  shots: [['rfl-victorian-farmhouse', 'farmhouse'], ['rfl-i-house', 'i-house'], ['rfl-manufactured-home', 'manufactured'], ['rfl-gable-front', 'gable-front'], ['rfl-main-street-block', 'main-street'], ['rfl-opera-house', 'opera-house'], ['rfl-grain-farm', 'grain-farm'], ['rfl-grain-elevator', 'elevator']],
});
