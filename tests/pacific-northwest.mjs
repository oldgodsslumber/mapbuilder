// Pacific Northwest rebuilt (PACIFIC_NORTHWEST_PLAN.md): its own types in every zone, inside the
// plan's heights (houses 1-2 storeys, skinny infill 3, five-over-ones 6, campus 6, a glass mid-rise
// 10); ramblers and split-entries with garages; cobra lamps; migration. Shots `pnw-*`.
import { rebuiltPackTest } from './lib-rebuilt-pack.mjs';
await rebuiltPackTest({
  name: 'pacific-northwest', pack: 'pacific-northwest', prefix: 'pnw-', from: 54, lamp: 'cobra', tallest: 52, // (the shared kit's interchange tower: up to 12 floors)
  caps: { 'residential/estate': 2, 'residential/low': 2, 'residential/medium': 3, 'residential/high': 6, 'commercial/low': 2, 'commercial/medium': 5, 'commercial/high': 6, 'office/low': 2, 'office/medium': 4, 'office/high': 12, 'industrial/low': 1, 'industrial/medium': 2, 'industrial/high': 2 },
  need: { 'residential/low': 2, 'residential/medium': 3, 'office/high': 5 },
  houses: /^pnw-(rambler|split-entry|craftsman-two-storey|contemporary|lodge-house)$/, garageShare: 0.55, split: 'pnw-split-entry',
  shots: [['pnw-craftsman-bungalow', 'bungalow'], ['pnw-split-entry', 'split-entry'], ['pnw-skinny-house', 'skinny'], ['pnw-contemporary', 'contemporary'], ['pnw-espresso-stand', 'espresso'], ['pnw-mixed-use', 'mixed-use'], ['us-corporate-campus', 'campus'], ['pnw-plywood-mill', 'mill']],
});
