// One of a rest area's rooms built at given sizes, and what is wrong with it (node only, seconds):
//   node tests/rest-rooms-try.mjs road-women 7x6.5 9.4x7 [--seeds 3] [--mood mesa] [--list]
// With no sizes: those of the buildings' plans (SIZES).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { load } from '../tools/catalog-version.mjs';
import { rules, venues } from '../tools/venue.mjs';

export const SIZES = {
  'road-women': ['4.2x6.7', '7.4x6.3', '9.2x6.7', '7.6x9.7', '6.4x3.8', '9.5x5', '10x7.7'], 'road-men': ['3.3x6.7', '7x6.3', '8.2x6.7', '6.4x9.7', '5.6x3.8', '8.5x5', '9.3x7.7'], 'road-family': ['2.4x3.9', '2.4x6.2'],
  'road-vending': ['2.9x6.7', '7x5.2'], 'road-lobby': ['23.6x5.2', '29.6x8.6', '7.8x11.7'], 'road-quiet': ['4.4x6.7'], 'road-office': ['5.8x4.4', '4.8x5', '4.3x7.7'], 'road-cleaning': ['2.6x3.2', '2.9x6.2', '4.6x6.7'], 'road-stock': ['3.2x9.7', '4.6x3.8', '4.3x5', '5.8x4.2'],
  'road-linen': ['4x7.7', '5.6x3.4'], 'drivers-lounge': ['4.1x7.7', '6.8x5', '5.6x6'], 'drivers-shower': ['2.2x3.7', '2.9x2.8', '3.1x2.8'], 'drivers-laundry': ['3.3x3.7', '4.8x5', '3.6x6'], 'drivers-games': ['3.7x6'], 'truck-shop': ['17.2x11.1'], 'truck-store': ['9.5x8.1', '15.8x12.7', '17.8x13.8', '12.8x11.8'], 'truck-diner': ['8.2x13.8', '14.8x23.7'], 'truck-fast': ['9.8x19.7'],
};
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv[1] && process.argv[1].endsWith('rest-rooms-try.mjs')) {
  const argv = process.argv.slice(2), flag = (n, d) => (argv.includes('--' + n) ? argv[argv.indexOf('--' + n) + 1] : d), id = argv[0], seeds = +flag('seeds', 2), R0 = rules(), { all } = venues(), def = R0.resolve(all[id], all), sizes = argv.slice(1).filter((a) => /^[\d.]+x[\d.]+$/.test(a));
  const MB = load((f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n')), V = MB.venueFurnish; let bad = 0;
  for (const s of sizes.length ? sizes : SIZES[id]) for (let k = 0; k < seeds; k++) {
    const [W, D] = s.split('x').map(Number), t0 = Date.now(), w = Math.min(1.6, W - 1.2, id === 'truck-shop' ? 9 : 1.1), doors = id === 'truck-shop' ? { door: { x: 1.2, w: 1, leaves: 1 }, bays: [1, 2, 3].map((i) => ({ x: (W * (2 * i - 1)) / 6, w: 4 })) } : { door: { x: +(W * [0.5, 0.3, 0.7][k % 3]).toFixed(2), w: +w.toFixed(2), leaves: 1 } };
    const p = V.build(def, Object.assign({ region: 'us', W, D, H: 3.3, windows: [] }, doors), { seed: 11 + k * 97, H: 3.3, look: 'urban', mood: flag('mood', null) }), at = `${id} ${s} #${k} ${((Date.now() - t0) / 1000).toFixed(1)} s`;
    if (!p) { bad++; console.log('NONE ', at); continue; } const wrong = (p.wrong || []).map((e) => (e.rule || '') + ' ' + (e.what || JSON.stringify(e))); if (wrong.length) bad++;
    const n = {}; for (const q of p.pieces) if (q.role) n[q.role] = (n[q.role] || 0) + 1; console.log(wrong.length ? 'WRONG' : 'ok   ', at, wrong.slice(0, 5).join(' | '), argv.includes('--list') ? '\n        ' + Object.entries(n).map(([a, b]) => (b > 1 ? b + ' ' : '') + a).join(', ') : '');
  }
  process.exit(bad ? 1 : 0);
}
