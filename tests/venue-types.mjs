// A type of place from venues/ for the tests: read, with what it takes from another ("like"), and the
// sizes each is tried at. typeOf(R, 'bar') -> its definition.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'venues');
export const typeOf = (R, id) => { const all = Object.fromEntries(fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => { const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); return [d.id, d]; })); if (!all[id]) throw new Error(`no venues/${id}.json`); return R.resolve(all[id], all); };
const OWN = {
  'karaoke-rooms': { us: [[9, 10], [10, 12], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[5, 9], [6, 8], [7, 9], [10, 10], [10, 15], [15, 17]] },
  'karaoke-bar': { us: [[6, 8], [6, 10], [9, 7], [10, 10], [8, 14], [13, 13], [18, 14]], jp: [[3.2, 7], [4, 5], [5, 7], [7, 9], [10, 10]] },
  nightclub: { us: [[7, 10], [8, 12], [10, 10], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[5, 8], [6, 9], [7, 9], [10, 10], [10, 15], [15, 16]] },
  'upscale-bar': { us: [[6, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 14]] },
};
// the sit-down restaurants: of these, the sizes each type comes in
const DINE = { us: [[7, 9], [7, 12], [9, 10], [10, 12], [14, 10], [13, 14], [18, 14], [20, 18]], jp: [[4.5, 8], [5, 9], [7, 9], [10, 10], [10, 14], [15, 13]] };
for (const id of ['family-restaurant', 'steakhouse', 'italian', 'bistro', 'seafood', 'mexican']) { const s = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')).size; OWN[id] = Object.fromEntries(['us', 'jp'].map((r) => [r, DINE[r].filter(([w, d]) => w * d >= s[r][0] - 1 && w * d <= s[r][1] + 1)])); }
export const sizesOf = (id) => OWN[id] || { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 15]] };
