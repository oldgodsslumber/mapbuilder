// The light worked out for a room (js/room-light.js; no browser): the same room twice the same answer, no
// spot of floor black, the room as bright on the whole as its level says, a floor darker under its furniture;
// and every place of js/venue-defs.js lit as its definition says (bright, warm, dim), its lamps near white.
import fs from 'fs';
import { load, rooms } from '../tools/catalog-version.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), MB = load((f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n'));
const { interiors: I, furnish: F, roomLight: RL } = MB;
let bad = 0;
const check = (ok, name, more = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${more ? '  -> ' + more : ''}`); };
const plans = rooms().plans.slice(0, 12).map((j) => MB.roomFlat.plan(JSON.parse(j))), wrong = [], twice = [];
let under = 0;
plans.forEach((plan, i) => {
  const go = () => RL.solve(Object.assign(RL.ask(plan, I.roomLights(plan, I.shell(plan).lights)), { shape: (s) => F.grouped(s, 1) })), r = go();
  if (i < 2) { const q = go(); if (Buffer.compare(Buffer.from(r.vol), Buffer.from(q.vol)) || Buffer.compare(Buffer.from(r.floor), Buffer.from(q.floor))) twice.push(i); }
  let lo = 255, sum = 0, n = 0, dark = 0;
  for (let k = 0; k < r.floor.length; k += 4) { lo = Math.min(lo, r.floor[k], r.floor[k + 1]); if (r.floor[k + 1] < 150) dark++; }
  for (let k = 0; k < r.vol.length; k += 4) { sum += ((0.2126 * r.vol[k] + 0.7152 * r.vol[k + 1] + 0.0722 * r.vol[k + 2]) / 255) * RL.MOST; n++; }
  const mean = sum / n; if (lo < 25 || !(mean > 0.6 && mean < 2.4)) wrong.push(`${i} ${plan.room.recipe} darkest ${lo} mean ${mean.toFixed(2)}`);
  if (dark) under++;
});
check(!twice.length, 'the same room twice: the same light', twice.join(' '));
check(!wrong.length, 'no black floor, as bright on the whole as its level', wrong.join('; '));
check(under >= plans.length * 0.75, 'the floor is darker under the furniture', `${under} of ${plans.length} rooms`);
vmDefs();
function vmDefs() {
  if (!MB.venueDefs) { const g = { MB }; new Function('window', 'self', 'globalThis', fs.readFileSync(path.join(APP, 'js/venue-defs.js'), 'utf8'))(g, g, g); }
  const off = [], own = I.LIGHT_LEVELS; let n = 0;
  for (const [id, d] of Object.entries(MB.venueDefs || {})) {
    const l = (d.style || {}).light, L = I.roomLevel({ room: { place: id, recipe: 'shop' } }); if (own[id] || !l) continue; n++;
    if (l === 'dim' ? L.gain > 1.05 : L.gain < 1.05 || !L.tint) off.push(id);
  }
  check(n > 50 && !off.length, 'every place lit as its definition says', `${n} places ${off.slice(0, 6).join(' ')}`);
}
// (a place only inside a bigger one, a truck stop's, never stands in for the town's own kind)
{ const g = { MB: {}, console }, vm = (f) => new Function('window', 'self', 'globalThis', fs.readFileSync(path.join(APP, f), 'utf8')).call(g, g, g, g); vm('js/venue-defs.js'); globalThis.MB = g.MB; globalThis.window = globalThis; vm('js/interior-kinds.js');
  const I2 = g.MB.interiorKinds.VENUES, off = []; let n = 0; for (const t in I2) for (const v in I2[t]) { const r = I2[t][v].replaced, d = r && MB.venueDefs[r.slice(6)]; if (r) n++; if (d && d.inner) off.push(r); } check(n > 3 && !off.length, "the town's restaurants its own, none a truck stop's", off.join(' ') || n + ' kinds'); }
console.log(bad ? `\n${bad} FAILED` : '\nALL PASSED');
process.exit(bad ? 1 : 0);
