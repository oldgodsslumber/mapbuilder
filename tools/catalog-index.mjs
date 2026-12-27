// Counts everything Map Builder has, straight from its own code: the furniture, the areas (inside and on
// the lot), the places, the odds of each by region and the shop names. Nothing is kept by hand, so it is
// always what the app has today. Used by tools/catalog-server.mjs; or  node tools/catalog-index.mjs  prints the counts.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { load } from './catalog-version.mjs';
import { FILE as EDITS } from './edits-store.mjs';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n');
export const ROLLS = 24; // (how many are rolled of a piece to see how many different ones come out)

// a file run by itself, for what it puts on MB
const alone = (files) => {
  const ctx = { console, Math, JSON, Object, Array, Map, Set }; ctx.window = ctx; ctx.globalThis = ctx; ctx.MB = {}; vm.createContext(ctx);
  for (const f of files) vm.runInContext(read(f), ctx, { filename: f });
  return ctx.MB;
};
// a list written in a file as `const NAME = {...};` or `[...]`
const literal = (src, name) => {
  const at = src.indexOf(`const ${name} = `); if (at < 0) throw new Error(`no ${name} in js/buildings.js`);
  const from = at + `const ${name} = `.length, open = src[from], shut = open === '{' ? '}' : ']';
  for (let end = src.indexOf(shut, from); end > 0; end = src.indexOf(shut, end + 1)) { try { return vm.runInNewContext('(' + src.slice(from, end + 1) + ')'); } catch (e) { if (!(e instanceof Error) && e.name !== 'SyntaxError') throw e; } }
  throw new Error(`${name} could not be read`);
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function build() {
  const M = load((f) => (f === 'js/interior-kinds.js' ? read('js/venue-defs.js') + fs.readFileSync(EDITS, 'utf8') : '') + read(f)), R = M.venueRules, F = M.furnish, I = M.interiors, K = M.interiorKinds;
  const defs = {}; for (const id in M.venueDefs) defs[id] = R.resolve(M.venueDefs[id], M.venueDefs);

  // ---- the furniture: each named piece, how many different ones come out, and where it is used
  const pieces = [], usedFam = new Set();
  const looks = (family, styles, fix) => {
    const fam = F.families[family], seen = new Set(), names = styles && styles.length ? styles : [null];
    for (let i = 0; i < ROLLS; i++) {
      const st = names[i % names.length], s = F.roll(family, i + 1, Object.assign({}, st ? (fam.styles || {})[st] : {}, fix || {}));
      seen.add(Object.keys(fam.slots).map((k) => s[k]).join('|'));
    }
    return seen.size;
  };
  for (const [id, o] of Object.entries(R.OBJECTS)) {
    const from = {}; let most = 0;
    for (const [region, f] of Object.entries(o.from || {})) {
      if (!F.families[f.family]) continue;
      usedFam.add(f.family); const n = looks(f.family, f.styles, f.fix); most = Math.max(most, n);
      from[region] = { family: f.family, styles: f.styles || [], fix: f.fix || null, looks: n };
    }
    pieces.push({ id, label: o.label || cap(id), group: Object.values(from).length ? cap(F.families[Object.values(from)[0].family].kind || 'other') : 'Not built', family: (Object.values(from)[0] || {}).family || null, from, looks: most, areas: [], places: [] });
  }
  const homeOf = {}; for (const f of fs.readdirSync(path.join(APP, 'js')).filter((x) => /^furnish.*\.js$/.test(x))) for (const m of read('js/' + f).matchAll(/F\.family\(\{\s*id: '([^']+)'/g)) homeOf[m[1]] = f;
  for (const id of F.list) if (!usedFam.has(id)) {
    const fam = F.families[id];
    pieces.push({ id: 'family:' + id, label: fam.name || id, group: /furnish-home/.test(homeOf[id] || '') ? 'Home' : cap(fam.kind || 'other'), family: id, from: { us: { family: id, styles: [], fix: null, looks: looks(id, Object.keys(fam.styles || {})) } }, looks: looks(id, Object.keys(fam.styles || {})), areas: [], places: [], alone: true });
  }
  const piece = Object.fromEntries(pieces.map((p) => [p.id, p]));

  // ---- the areas
  const areas = [], add = (where, group) => (list) => { for (const [id, a] of Object.entries(list)) areas.push({ id: where + ':' + id, type: id, where, group, label: a.label || cap(id), layouts: a.layouts || (a.ways && a.ways.length > 1 ? a.ways.map((_, i) => 'way ' + (i + 1)) : []), needs: a.needs || [], may: a.may || [], m2: (a.m2 && (a.m2.us || a.m2.jp)) || null, rule: a.must || '', places: [] }); };
  add('inside', 'Inside')(R.AREAS);
  const lot = alone(['js/lot-rules.js']).lotRules, home = alone(['js/home-rules.js']).homeRules, works = alone(['js/works-rules.js']).worksRules;
  add('lot', 'Around a building')(lot.AREAS); add('home', 'Home yards')(home.AREAS); add('works', 'Work yards')(works.KINDS);
  const area = Object.fromEntries(areas.map((a) => [a.id, a]));
  for (const a of areas) if (a.where === 'inside') for (const o of [...a.needs, ...a.may]) if (piece[o]) piece[o].areas.push(a.id);

  // ---- the places
  const places = [];
  for (const [id, d] of Object.entries(defs)) {
    const [trade, was] = String(d.replaces || 'bar').split('/'), types = [...new Set(d.areas.map((a) => a.type))], may = d.areas.filter((a) => !a.must).length;
    places.push({ id, label: d.label, trade: d.inner ? 'inner' : trade, key: d.replaces ? 'place:' + id : id, was: was || null, inner: !!d.inner, works: !!d.works, size: d.size, areas: d.areas.map((a) => ({ type: a.type, must: !!a.must, odds: a.odds == null ? null : a.odds })), may, signs: d.signs || [], where: d.where || {} });
    for (const t of types) if (area['inside:' + t]) area['inside:' + t].places.push(id);
    const objs = new Set([...(d.must || []), ...Object.keys(d.extras || {})]); for (const t of types) { const a = area['inside:' + t]; if (a) for (const o of [...a.needs, ...a.may]) objs.add(o); }
    for (const o of objs) if (piece[o]) piece[o].places.push(id);
  }

  // ---- the odds: of each trade's spaces, the kinds that come up, by the look of the region
  const LOOKS = {}, odds = {};
  const D = alone(['js/util.js', 'js/defaults.js']).defaults, lib = D.styleLibrary();
  const packs = lib.biomes.map((b) => ({ id: b.id, name: b.name, look: K.lookOf(b.id), region: /^(tky|oki|rj)-/.test(b.id) ? 'jp' : 'us', color: b.color }));
  for (const l of K.LOOKS) LOOKS[l] = { packs: packs.filter((p) => p.look === l).map((p) => p.id), region: /^(jp|okinawa|onsen)/.test(l) ? 'jp' : 'us' };
  for (const trade in I.VENUES) {
    const kinds = Object.entries(I.VENUES[trade]).filter(([, v]) => v.odds); if (!kinds.length) continue;
    odds[trade] = kinds.map(([k, v]) => ({ kind: k, label: v.label || cap(k), place: v.place || (v.replaced ? I.VENUES[trade][v.replaced].place : null), w: Object.fromEntries(K.LOOKS.map((l) => [l, v.odds[l] == null ? 0 : v.odds[l]])), was: null }));
    // (as changed on the page: `was` the code's own, where they differ)
    if (K.oddsOf) for (const l of K.LOOKS) { const now = K.oddsOf(trade, l, M.catalogEdits.now); odds[trade].forEach((q, i) => { if (now && now[i] !== undefined && now[i] !== q.w[l]) { (q.was = q.was || {})[l] = q.w[l]; q.w[l] = now[i]; } }); }
  }
  // the buildings a pack's streets fill with, and the shops in them (js/buildings.js B.typeFor: a pack's own
  // for a zone are the whole choice there, else the everyday ones)
  const fills = {}, types = {};
  for (const t of lib.buildingTypes) types[t.id] = { name: t.name, character: t.character || '', trades: (() => { const n = {}; for (const x of t.trades || []) { const v = typeof x === 'string' ? x : x.v; n[v] = (n[v] || 0) + ((typeof x === 'string' ? 1 : x.w) || 1); } return n; })() };
  const zones = new Set(); for (const t of lib.buildingTypes) for (const f of t.fills || []) zones.add(f.use + '/' + f.density);
  for (const p of packs) for (const z of zones) {
    const of = (own) => lib.buildingTypes.flatMap((t) => (t.fills || []).filter((f) => f.use + '/' + f.density === z && (own ? f.biome === p.id : !f.biome)).map((f) => ({ type: t.id, w: f.w })));
    const own = of(true), l = own.length ? own : of(false), sum = {}; for (const q of l) sum[q.type] = (sum[q.type] || 0) + q.w;
    if (l.length) (fills[p.id] = fills[p.id] || {})[z] = { own: own.length > 0, types: sum };
  }

  // ---- the names over the doors
  const src = read('js/buildings.js'), names = { owners: literal(src, 'OWNERS'), plain: literal(src, 'PLAIN'), words: literal(src, 'TRADE_WORDS') }, edits = (M.catalogEdits.now && M.catalogEdits.books[M.catalogEdits.now]) || {};

  const n = (l, f) => l.filter(f).length;
  const counts = {
    places: places.length, open: n(places, (p) => !p.inner), inner: n(places, (p) => p.inner), areas: areas.length, areasInside: n(areas, (a) => a.where === 'inside'), areasOutside: n(areas, (a) => a.where !== 'inside'),
    layouts: areas.reduce((s, a) => s + Math.max(1, a.layouts.length), 0), pieces: pieces.length, families: F.list.length, packs: packs.length, looks: K.LOOKS.length, types: lib.buildingTypes.length,
    thinPieces: n(pieces, (p) => p.family && p.looks <= 2), thinAreas: n(areas, (a) => a.where === 'inside' && a.layouts.length < 2),
  };
  return { made: new Date().toISOString(), rolls: ROLLS, counts, pieces, areas, places, looks: LOOKS, odds, packs, types, fills, names, edits, book: M.catalogEdits.now };
}

// what there is, by name, for a pasted list to be held against (catalog/import.mjs match): the places with
// their boards' words, then the buildings that have a shape of their own but no rooms yet
export const have = (x) => [...x.places.map((p) => ({ id: 'place:' + p.id, label: p.label, also: p.signs })), ...Object.entries(x.types).map(([id, t]) => ({ id: 'type:' + id, label: t.name, also: [], outside: true }))];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const t = Date.now(), x = build(); console.log(x.counts, `${Date.now() - t} ms, ${Math.round(JSON.stringify(x).length / 1024)} KB`); }
