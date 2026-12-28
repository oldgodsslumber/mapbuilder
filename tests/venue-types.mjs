// A type of place from venues/ for the tests: read, with what it takes from another ("like"), and the
// sizes each is tried at. typeOf(R, 'bar') -> its definition.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'venues');
export const typeOf = (R, id) => { const all = Object.fromEntries(fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => { const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); return [d.id, d]; })); if (!all[id]) throw new Error(`no venues/${id}.json`); return R.resolve(all[id], all); };
const OWN = { 'oil-heating': { us: [[12, 13], [14, 14], [16, 13], [15.5, 18], [18, 16], [20, 18]], jp: [] }, 'sign-shop': { us: [[11.5, 12], [12, 16], [15, 13], [15.5, 17], [18, 15], [20, 18]], jp: [] }, 'construction-company': { us: [[12, 13], [14, 14], [17, 13], [15.5, 18], [18, 16], [20, 18]], jp: [] }, 'stone-yard': { us: [[12, 13], [14, 14], [17, 13], [15.5, 18], [18, 16], [20, 18]], jp: [] }, 'boat-repair': { us: [[9.7, 14.7], [9.7, 20], [11.7, 17.7], [13.2, 21], [14.7, 23.7]], jp: [] }, 'boat-builder': { us: [[8.7, 19.7], [9.7, 23], [10.7, 27], [12.7, 21], [12.7, 28]], jp: [] }, 'boat-storage': { us: [[7.7, 8.7], [8.7, 11], [9.7, 9.7], [11.7, 9.5], [11.7, 13.7]], jp: [] }, 'auto-garage': { us: [[11.7, 9.7], [11.7, 13.7], [13.7, 11.7], [15.7, 15.7], [17.7, 11.7], [19.7, 15.7]], jp: [] }, 'arcade-bar': { us: [[7, 10], [9, 12], [12, 10], [11, 15], [16, 13], [20, 17]], jp: [] }, 'board-game-store': { us: [[5.5, 8], [7, 10], [10, 8], [9, 13], [14, 12], [18, 17]], jp: [] }, 'painting-studio': { us: [[6.5, 8.5], [8, 10], [10, 8.5], [9, 13], [14, 11], [16, 14]], jp: [] }, 'pottery-painting': { us: [[5.5, 8.5], [7, 10], [10, 8.5], [9, 13], [14, 12], [16, 15]], jp: [] }, 'tattoo-parlor': { us: [[5, 7.5], [6, 9], [9, 7], [8, 12], [13, 10], [13, 14]], jp: [] }, laundromat: { us: [[6, 8.5], [8, 10], [12, 8], [10, 14], [16, 12], [18, 17]], jp: [] }, 'pet-shop': { us: [[7, 9], [8, 12], [12, 9], [11, 15], [16, 13], [17, 15]], jp: [] }, 'bike-shop': { us: [[6, 9], [8, 11], [12, 9], [10, 15], [16, 13], [18, 14]], jp: [] }, 'ice-cream-deli': { us: [[6, 8], [8, 9], [10, 8], [9, 13], [14, 11], [16, 14]], jp: [] }, 'fudge-shop': { us: [[5, 7.5], [6, 9], [9, 7], [8, 13], [13, 10], [15, 14]], jp: [] }, 'dance-studio': { us: [[9, 12], [12, 10], [11, 15], [16, 13], [15, 20], [20, 17]], jp: [] }, 'martial-arts': { us: [[8, 11], [11, 9], [10, 15], [15, 13], [14, 18], [18, 16]], jp: [] }, drugstore: { us: [[12, 11], [10, 14], [15, 12], [14, 16], [18, 14], [20, 18]], jp: [] },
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
// a workshop's room as its building has it (js/furniture.js boatyard() and yard()'s bays, js/view3d.js dockWall: the
// big doors, the door for people beside them, the office glass), its walls 0.15 m in; k: which one, turned over or not
export const worksSpace = (id, W, D, k = 0) => {
  const bw = W + 0.3, turn = k % 2 === 1, X = (v) => (turn ? bw - v : v) - 0.15, side = [], out = { W, D, region: 'us', windows: side, backAt: k % 4 === 3 ? null : W * [0.6, 0.25, 0.8][k % 4] };
  if (id === 'station-garage') { // (joined to its store on the left: js/fuel-carve.js, tests/fuel-plans.mjs bays())
    const n = Math.max(1, Math.round((bw - 2.6) / 4.6)); out.door = { x: X(1), w: 1 }; out.bays = Array.from({ length: n }, (_, i) => ({ x: X(1.9 + 4.6 * (i + 0.5)), w: 3.3, h: 3.4 }));
    for (let i = 0, m = Math.floor(D / 3.4); i < m; i++) { const c = (D * (i + 0.5)) / m; side.push({ wall: turn ? 'left' : 'right', a: c - 0.45, b: c + 0.45, sill: 1.2, head: 2.5 }); } return out;
  }
  if (id === 'jp-gas-pit') { // (a Japanese stand's: js/fuel-plan.js FP.pits)
    const n = Math.max(1, Math.round((bw - 2.8) / 3.9)); out.region = 'jp'; out.backAt = null; out.door = { x: X(0.8), w: 0.9 }; out.bays = Array.from({ length: n }, (_, i) => ({ x: X(2.4 + 3.9 * (i + 0.5)), w: 3, h: 3.0 })); return out;
  }
  if (id === 'auto-garage') {
    const office = Math.min(10, bw * 0.28), d0 = office + 1, d1 = bw - 1.6, n = Math.max(1, Math.min(4, Math.floor((d1 - d0) / 5))), at = Array.from({ length: n }, (_, i) => d0 + ((d1 - d0) * (i + 0.5)) / n), o1 = at[0] - 3.1, glass = 0.8 + (o1 - 0.8 - 2.6) / 2;
    out.door = { x: X(o1 - 1.2), w: 1 }; out.bays = at.map((u) => ({ x: X(u), w: 3.6, h: 4 })); side.push({ wall: 'front', a: Math.max(0.1, X(glass) - 0.75), b: X(glass) + 0.75 });
  } else {
    const yard = id === 'boat-storage', dw = yard ? Math.min(3.6, bw - 2.4) : Math.min(id === 'boat-repair' ? 5.6 : 4.8, bw - 3), u = bw / 2 - Math.max(0, (bw - dw) / 2 - 2.4) * 0.5;
    out.door = { x: X(u + dw / 2 + 1.1), w: 0.95 }; out.bays = [{ x: X(u), w: dw, h: dw * 1.05 }];
  }
  for (const wall of ['left', 'right']) for (let i = 0, n = Math.floor(D / 3.4); i < n; i++) { const c = (D * (i + 0.5)) / n; side.push({ wall, a: c - 0.45, b: c + 0.45, sill: 1.2, head: 2.5 }); }
  return out;
};
// a works on its lot: [lot across, lot deep, room inside across, deep]; lotOf: the building's own front and the lot to lay out
export const LOTS = {
  'oil-heating': [[30, 46, 12, 13], [32, 52, 15.5, 18], [40, 55, 20, 18]], 'sign-shop': [[25, 40, 11.5, 12], [29, 46, 15.5, 17], [36, 48, 20, 18]],
  'construction-company': [[26, 44, 12, 13], [32, 54, 15.5, 18], [40, 64, 20, 18]], 'stone-yard': [[27, 46, 12, 13], [34, 58, 15.5, 18], [42, 64, 20, 18]],
  'boat-repair': [[26, 50, 9.7, 14.7], [33, 56, 11.7, 17.7], [37, 74, 14.7, 23.7]], 'boat-builder': [[25, 52, 8.7, 19.7], [28, 58, 10.7, 27], [32, 64, 12.7, 28]],
  'boat-storage': [[27, 52, 7.7, 8.7], [30, 60, 9.7, 9.7], [35, 70, 11.7, 13.7]], 'station-garage': [[28, 33, 6.9, 9.5], [38, 37, 11.5, 9.5], [44, 41, 16.1, 11.5]], 'jp-gas-pit': [[21, 23.5, 6.4, 6.4], [31, 29, 10.3, 7.2], [42, 34, 14.2, 8]], 'auto-garage': [[24, 41, 11.7, 13.7], [30, 44, 15.7, 15.7], [36, 46, 19.7, 15.7]],
};
// the same as the room the app gives it (js/interiors.js I.fromBuilding): its glass, its big doors, its ceiling
const WORKS_H = { 'boat-repair': 5.9, 'boat-builder': 5.1, 'boat-storage': 4.1, 'auto-garage': 4.3, 'station-garage': 4.0, 'jp-gas-pit': 4.0, 'oil-heating': 5.1, 'sign-shop': 4.7, 'construction-company': 4.9, 'stone-yard': 4.9 };
export const worksRoom = (R, def, w, d, k) => {
  const { space } = lotOf(R, def, [0, 0, w, d], k), H = WORKS_H[def.id] || 4.9, top = def.works === true && def.id !== 'auto-garage' ? H - 0.45 : Math.min(4.05, H - 0.12);
  return { W: w, D: d, H, door: { x: space.door.x, w: space.door.w, leaves: 1 }, windows: space.windows.map((q) => Object.assign({ sill: q.overhead ? 0 : 0.95, head: q.overhead ? top : 2.25 }, q)), ...(space.bays ? { bays: space.bays.map((b) => Object.assign({}, b, { h: Math.min(b.h, top) })) } : {}), ...(space.backAt != null ? { backAt: space.backAt } : {}) };
};
export const lotOf = (R, def, [W, D, w, d], k = 0) => {
  let space;
  if (def.works === true) space = worksSpace(def.id, w, d, k);
  else { const f = R.worksFront(def, w, ['lo', 'hi'][k % 2]), far = k % 2 ? 'left' : 'right'; space = { W: w, D: d, region: 'us', door: f.door, windows: [...f.windows, ...f.overhead, ...(k > 1 ? [{ wall: far, a: d * 0.42, b: d * 0.42 + 1.4 }] : [])], backAt: k % 4 === 3 ? null : w * [0.72, 0.4, 0.55][k % 3] }; }
  const doors = (space.bays ? space.bays.map((b) => ({ a: b.x - b.w / 2, b: b.x + b.w / 2 })) : space.windows.filter((q) => q.overhead)).map((q) => ({ a: q.a + 0.15, b: q.b + 0.15 })).sort((p, q) => p.a - q.a);
  return { space, o: { W, D, w: w + 0.3, d: d + 0.3, doors, door: space.door.x + 0.15, back: space.backAt == null ? null : space.backAt + 0.15, def } };
};
export const ownSizes = (id) => !!OWN[id];
export const sizesOf = (id) => OWN[id] || { us: [[5, 8], [6, 10], [9, 7], [10, 10], [8, 14], [14, 9], [13, 13], [18, 14], [20, 18]], jp: [[4, 5], [3.2, 7], [5, 7], [7, 9], [10, 10], [10, 15]] };
