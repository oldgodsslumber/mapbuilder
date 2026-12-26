// A type of place from venues/ for the tests: read, with what it takes from another ("like"), and the
// sizes each is tried at. typeOf(R, 'bar') -> its definition.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'venues');
export const typeOf = (R, id) => { const all = Object.fromEntries(fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => { const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); return [d.id, d]; })); if (!all[id]) throw new Error(`no venues/${id}.json`); return R.resolve(all[id], all); };
const OWN = { 'tattoo-parlor': { us: [[5, 7.5], [6, 9], [9, 7], [8, 12], [13, 10], [13, 14]], jp: [] }, laundromat: { us: [[6, 8.5], [8, 10], [12, 8], [10, 14], [16, 12], [18, 17]], jp: [] }, 'pet-shop': { us: [[7, 9], [8, 12], [12, 9], [11, 15], [16, 13], [17, 15]], jp: [] }, 'bike-shop': { us: [[6, 9], [8, 11], [12, 9], [10, 15], [16, 13], [18, 14]], jp: [] }, 'ice-cream-deli': { us: [[6, 8], [8, 9], [10, 8], [9, 13], [14, 11], [16, 14]], jp: [] }, 'fudge-shop': { us: [[5, 7.5], [6, 9], [9, 7], [8, 13], [13, 10], [15, 14]], jp: [] }, 'dance-studio': { us: [[9, 12], [12, 10], [11, 15], [16, 13], [15, 20], [20, 17]], jp: [] }, 'martial-arts': { us: [[8, 11], [11, 9], [10, 15], [15, 13], [14, 18], [18, 16]], jp: [] }, drugstore: { us: [[12, 11], [10, 14], [15, 12], [14, 16], [18, 14], [20, 18]], jp: [] },
  'karaoke-rooms': { us: [[9, 10], [10, 12], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[5, 9], [6, 8], [7, 9], [10, 10], [10, 15], [15, 17]] },
  'karaoke-bar': { us: [[6, 8], [6, 10], [9, 7], [10, 10], [8, 14], [13, 13], [18, 14]], jp: [[3.2, 7], [4, 5], [5, 7], [7, 9], [10, 10]] },
  nightclub: { us: [[7, 10], [8, 12], [10, 10], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[5, 8], [6, 9], [7, 9], [10, 10], [10, 15], [15, 16]] },
  'upscale-bar': { us: [[6, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 14]] },
};
// the sit-down restaurants: of these, the sizes each type comes in
const DINE = { us: [[7, 9], [7, 12], [9, 10], [10, 12], [14, 10], [13, 14], [18, 14], [20, 18]], jp: [[4.5, 8], [5, 9], [7, 9], [10, 10], [10, 14], [15, 13]] };
for (const id of ['family-restaurant', 'steakhouse', 'italian', 'bistro', 'seafood', 'mexican']) { const s = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')).size; OWN[id] = Object.fromEntries(['us', 'jp'].map((r) => [r, DINE[r].filter(([w, d]) => w * d >= s[r][0] - 1 && w * d <= s[r][1] + 1)])); }
// the ones ordered at a counter: of these, the same way (a region a type is not found in: none)
const COUNTER = { us: [[5.5, 8.5], [6, 11], [10, 8], [8, 12], [13, 9], [12, 13], [18, 13], [20, 16], [20, 18]], jp: [[5, 5.5], [5, 7], [5, 10], [7, 9], [10, 10], [10, 13], [13, 13], [18, 14]] };
for (const id of ['fast-food', 'pizzeria', 'takeout', 'plate-lunch', 'barbecue', 'buffet']) { const s = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')).size; OWN[id] = Object.fromEntries(['us', 'jp'].map((r) => [r, s[r] ? COUNTER[r].filter(([w, d]) => w * d >= s[r][0] - 1 && w * d <= s[r][1] + 1) : []])); }
// the Japanese counters: of these, the same way
const JCOUNTER = { us: [[7, 11], [10, 8], [8, 14], [12, 10], [14, 10], [13, 14], [18, 14], [18, 18]], jp: [[4, 6], [5, 5.5], [4, 9], [5, 8], [6, 8], [7, 9], [8, 10], [10, 10], [10, 13], [13, 13], [18, 14], [18, 18]] };
for (const id of ['ramen', 'soba', 'gyudon', 'sushi', 'conveyor-sushi']) { const s = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')).size; OWN[id] = Object.fromEntries(['us', 'jp'].map((r) => [r, s[r] ? JCOUNTER[r].filter(([w, d]) => w * d >= s[r][0] && w * d <= s[r][1]) : []])); }
// the shops (their sizes for US rooms; Japan's come with its own shops)
const SHOP = { us: [[4.5, 7], [5, 9], [6.5, 9], [9, 7], [6.5, 14], [10, 10], [13, 10], [14, 14], [18, 17]], jp: [] };
for (const id of ['bookstore', 'real-estate', 'antiques', 'gift-shop', 'gallery', 'boutique', 'marine-supply', 'jeweler', 'candy-shop', 'florist', 'toy-store', 'cheese-shop', 'barber-shop', 'yarn-shop', 'tea-shop', 'bakery', 'hardware-store', 'pharmacy', 'bait-shop', 'bank']) { const s = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8')).size; OWN[id] = Object.fromEntries(['us', 'jp'].map((r) => [r, s[r] ? SHOP[r].filter(([w, d]) => w * d >= s[r][0] && w * d <= s[r][1]) : []])); }
export const ownSizes = (id) => !!OWN[id];
export const sizesOf = (id) => OWN[id] || { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 15]] };
