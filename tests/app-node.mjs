// The app's rules without a browser: every script of index.html that runs with the page stubbed out, in Node (zoning,
// lots, buildings, yards; nothing is drawn).   const { MB, fail } = await app();
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function app(more = []) {
  const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'style' || k === 'dataset' || k === 'classList' ? el() : k === 'children' || k === 'childNodes' ? [] : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : k in t ? t[k] : el()), set: () => true, apply: () => el(), construct: () => el() });
  const g = globalThis, store = {}; g.window = g; g.self = g; g.location = g.location || { search: '', hash: '', href: 'http://x/', pathname: '/' }; g.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] };
  Object.assign(g, { document: el(), addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, IntersectionObserver: function () { this.observe = this.unobserve = this.disconnect = () => {}; }, matchMedia: () => ({ matches: false, addEventListener() {} }), innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1, Image: function () {}, indexedDB: el() });
  const list = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]).filter((f) => f.startsWith('js/') && !/three|view3d\.js|app\.js|main\.js|ui-/.test(f)), fail = [];
  for (const f of list.concat(more)) { try { vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }); } catch (e) { fail.push(f + ': ' + String(e.message).slice(0, 120)); } }
  return { MB: g.MB, fail };
}
// a street of one zone, its first lots given this type: [building, lot]
export function street(MB, id, f, n = 12) {
  const D = MB.doc, B = MB.buildings, w = D.newWorld('w'), T0 = w.styleLibrary.buildingTypes.find((q) => q.id === id), side = T0.roadside; if (f.biome) w.meta.baseBiome = f.biome; D.load(w); const gap = side ? 900 : 420;
  D.transact('m', () => { for (let i = 0; i < 2; i++) for (let k = 0; k < (side ? 5 : 1); k++) MB.roads.addRoad({ kind: 'free', x: -(side ? 36 : 260) + k * 400, y: -i * gap }, { kind: 'free', x: (side ? 36 : 260) + k * 400, y: -i * gap }, null, 'residential-street'); });
  D.transact('z', () => { for (const s of D.list('roads.segments')) for (const e of [1, -1]) MB.zones.setZone(s.id, e, f.use, f.density, { biome: null }); });
  const T = B.type(id), on = (least) => D.list('buildings').filter((b) => { const q = D.get('lots', b.lot), a = B.frontFrame(q); return !!q.big === !!T.bigLot && q.land !== 'farm' && q.land !== 'coast' && !(least && T.minLot && a.len < T.minLot[0]); }).slice(0, n), l = on(true).length ? on(true) : on(false); // (no lot of its own size on the street: put there by hand)
  if (!l.length && !f.again) return street(MB, id, { biome: f.biome, use: 'commercial', density: 'high', again: true }, n); // (nothing but farm lots there)
  D.transact('k', () => l.forEach((b) => b.buildingType !== id && D.update('buildings', b.id, B.retype(b, id)))); return l.map((b) => [D.get('buildings', b.id), D.get('lots', b.lot)]);
}
