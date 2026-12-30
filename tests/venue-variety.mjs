// Venue variety: rolls many rooms of a venue and measures what INTERIORS_GUIDE §1.7d–f asks for.
//   models   — a fixture role placed more than once in one room comes out as one model (1.7d)
//   contents — copies of one model don't all carry the same stock (1.7d)
//   woods    — distinct wood colors among the room's millwork (1.7h: groupings are sets)
//   layouts  — rooms of one size and look differ between seeds (1.7e)
//   cover    — share of the floor under furniture (rooms full)
// Venues listed in GATED must pass their limits; the rest are reported (baseline) only.
// Run: node tests/venue-variety.mjs [recipe[:venue] ...]   (none: the gated venues; --all: every venue)
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
vm.createContext(ctx);
for (const f of [...files, 'js/interior-kinds.js', 'js/interiors.js']) if (fs.existsSync(path.join(APP, f))) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors;

// roles that may differ piece to piece (loose decor, plants, people's own things)
const LOOSE = /plant|frame|art|picture|poster|decor|rug|lamp|light|sign|clock|head|neon|bin|trash|mat|vignette|stock|curio|signature|pendant|sconce|candle|book|dart|game|cushion|toilet|sink|restroom|locker|appliance|duct|pinball|glass|partition|^drink$|^cup of|^plate|^packed orders$/i; // (what is set down on a table is each its own: a pint, a tumbler, a full plate, a cleared one)
// roles whose copies hold goods (their contents should differ copy to copy)
const STOCKED = /brochure|(?<!check )desk(?! chair)|back ?bar|shel|case|cooler|display|rack|crate|taps|keep|liquor|hutch|dresser|cabinet/i;
// families counted as the room's millwork (one species per room)
const MILL = new Set(['bank', 'bar', 'backbar', 'booth', 'counter', 'display', 'shelving', 'table', 'casegoods']);

const VENUES = {
  'bank': { sizes: [[14, 12, 5], [18, 14, 9], [10, 10, 3], [9, 13, 2]], looks: ['suburban', 'urban', 'colonial', 'lodge'], room: (W, D, dx) => ({ recipe: 'bank', hasBack: true, backD: 5, door: { x: dx, w: 1.8, leaves: 2, open: 'swing', top: 2.2 } }) },
  'bar:pub': { sizes: [[9, 14, 2], [12, 16, 3]], looks: ['suburban', 'urban'], room: () => ({ recipe: 'bar', venue: 'pub', H: 3.2, door: { x: 2, w: 1.0 } }) },
  'bar:tavern': { sizes: [[9, 14, 2], [12, 16, 3]], looks: ['suburban', 'urban'], room: () => ({ recipe: 'bar', venue: 'tavern', H: 3.2, door: { x: 2, w: 1.0 } }) },
  'bar:dive': { sizes: [[9, 14, 2], [12, 16, 3]], looks: ['suburban', 'urban'], room: () => ({ recipe: 'bar', venue: 'dive', H: 3.2, door: { x: 2, w: 1.0 } }) },
  'bar:lounge': { sizes: [[9, 14, 2], [12, 16, 3]], looks: ['suburban', 'urban'], room: () => ({ recipe: 'bar', venue: 'lounge', H: 3.2, door: { x: 2, w: 1.0 } }) },
  'bar:taproom': { sizes: [[9, 14, 2], [12, 16, 3]], looks: ['suburban', 'urban'], room: () => ({ recipe: 'bar', venue: 'taproom', H: 3.4, door: { x: 2, w: 1.0 } }) },
  'bar:sports': { sizes: [[10, 14, 2], [12, 16, 3]], looks: ['suburban', 'urban'], room: () => ({ recipe: 'bar', venue: 'sports', H: 3.2, door: { x: 2, w: 1.0 } }) },
  'shop:antiques': { sizes: [[6, 10, 2], [8, 12, 2], [10, 14, 3]], looks: ['colonial', 'vintage', 'farm'], room: () => ({ recipe: 'shop', venue: 'antiques', H: 3.3, door: { x: 2, w: 0.95 } }) },
  'shop:books': { sizes: [[6, 10, 2], [8, 12, 2], [10, 14, 3]], looks: ['colonial', 'vintage', 'urban'], room: () => ({ recipe: 'shop', venue: 'books', H: 3.3, door: { x: 2, w: 0.95 } }) },
};
// limits for venues already fixed (VENUE_FIXTURES_PLAN.md build order)
const GATED = {
  'bank': { models: 0, contents: 0.1, woods: 1, layouts: 0.45, cover: 0 },
  'bar:pub': { models: 0.1, contents: 0.1, woods: 1, layouts: 0.3, cover: 0.15 },
  'bar:tavern': { models: 0.1, contents: 0.1, woods: 1, layouts: 0.25, cover: 0.15 },
  'bar:dive': { models: 0.1, contents: 0.1, woods: 1, layouts: 0.25, cover: 0.15 },
  'bar:lounge': { models: 0.1, contents: 0.1, woods: 1, layouts: 0.25, cover: 0.15 },
  'bar:taproom': { models: 0.1, contents: 0.1, woods: 1, layouts: 0.3, cover: 0.15 },
  'bar:sports': { models: 0.1, contents: 0.1, woods: 1, layouts: 0.3, cover: 0.15 },
  // (an antiques shop's woods mixed by nature, each kind of piece its own: the limit is one wall case
  // model and per-copy stock, VENUE_FIXTURES_PLAN.md 3)
  'shop:antiques': { models: 0, contents: 0.1, woods: 5, layouts: 0.3, cover: 0.14 },
  'shop:books': { models: 0, contents: 0.1, woods: 3, layouts: 0.4, cover: 0.14 },
};
// (offices: a storefront's rows, walls, stations or bullpen, VENUE_FIXTURES_PLAN.md 6; the stations'
// screens are under the layout signature's 0.5 m2, so rows and stations count as one)
for (const v of ['open', 'realtor', 'tax', 'jp']) {
  VENUES['office:' + v] = { sizes: [[7, 11, 2], [10, 14, 3]], looks: ['suburban', 'urban'], room: (W, D, dx) => ({ recipe: 'office', venue: v, H: 3.3, door: { x: dx, w: 1.0 } }) };
  GATED['office:' + v] = { models: 0, contents: 0.1, woods: 1.5, layouts: 0.3, cover: 0.09 };
}
// (every restaurant kind: its own layout per place, one model per role; woods still mixed, a
// table's, a booth's and a counter's each their own: VENUE_FIXTURES_PLAN.md §6)
for (const v of ['family', 'pizzeria', 'steakhouse', 'seafood', 'mexican', 'bistro', 'shokudo', 'sushi', 'italian', 'buffet', 'bbq', 'platelunch', 'takeout', 'fastfood', 'soba', 'yakiniku', 'ramen', 'gyudon', 'kaiten']) {
  VENUES['restaurant:' + v] = { sizes: [[7, 11, 2], [10, 14, 3]], looks: ['suburban', 'urban'], room: (W, D, dx) => ({ recipe: 'restaurant', venue: v, H: 3.3, door: { x: dx, w: 1.0 } }) };
  GATED['restaurant:' + v] = { models: 0.1, contents: 0.1, woods: 3.6, layouts: v === 'takeout' ? 0.4 : 0.45, cover: v === 'takeout' ? 0.06 : 0.12 };
}

const N = +(process.env.N || 8);
const argv = process.argv.slice(2), all = argv.includes('--all') || argv.includes('--every'), want = argv.filter((a) => !a.startsWith('--'));
// --every: every recipe and every venue kind it rolls (I.VENUES), at a small and a big size, so a
// venue that lays every copy out the same way shows up (VENUE_FIXTURES_PLAN.md §6)
if (argv.includes('--every')) {
  const BIG = { bigbox: [[40, 50, 8], [60, 70, 12]], hall: [[12, 16, 3], [18, 22, 4]], gaming: [[12, 16, 3], [18, 22, 4]], home: [[8, 10, 2], [11, 13, 3]] };
  for (const recipe of Object.keys(I.RECIPES)) {
    const kinds = I.VENUES && I.VENUES[recipe] ? Object.keys(I.VENUES[recipe]) : [null];
    for (const v of kinds) {
      const key = v ? recipe + ':' + v : recipe;
      if (VENUES[key]) continue;
      VENUES[key] = { sizes: BIG[recipe] || [[7, 11, 2], [10, 14, 3]], looks: ['suburban', 'urban'], room: (W, D, dx) => Object.assign({ recipe, H: 3.3, door: { x: dx, w: 1.0 } }, v ? { venue: v } : {}, recipe === 'bank' ? { hasBack: true, backD: 5 } : {}) };
    }
  }
}
let failed = 0;
// (what lies on a desk, its gear, is not its model; nor a run's length: a rail, a counter, a shelf run cut to its wall)
const model = (s) => JSON.stringify(s, (k, v) => (k === 'seed' || k === 'stock' || k === 'gear' || k === 'handles' || k === 'w' || k === 'length' || k === 'bays' || k === 'W' || k === 'D' || k === 'shape' || k === 'leftEnd' || k === 'rightEnd' ? undefined : typeof v === 'number' ? +v.toFixed(2) : v));
const fmt = (x) => (typeof x === 'number' ? +x.toFixed(2) : x);
for (const [key, V] of Object.entries(VENUES)) {
  if (want.length ? !want.some((w) => key === w || key.startsWith(w + ':')) : !all && !GATED[key]) continue;
  let rooms = 0, multiModel = 0, sameStock = 0, stockPairs = 0, woodSum = 0, coverSum = 0, errs = 0;
  const badRoles = {}, sameRoles = {}, sigs = {};
  for (const [W, D, dx] of V.sizes) for (const look of V.looks) for (let k = 0; k < N; k++) {
    const seed = 1000 + k * 7919 + W * 31 + D;
    const room = Object.assign({ region: 'us', look, seed, W, D, H: 3.6, windows: [] }, V.room(W, D, dx));
    let plan;
    try { plan = I.plan(room); } catch (e) { errs++; if (errs < 4) console.log('  THROW', key, W, D, seed, e.message); continue; }
    rooms++;
    const P = plan.pieces.filter((p) => !p.zone);
    // models per role
    const by = {};
    for (const p of P) if (p.role && p.spec && !LOOSE.test(p.role)) { const k = p.role + '/' + (p.spec.kind || p.spec.mount || p.spec.height || ''); (by[k] = by[k] || []).push(p); }
    let mm = false;
    for (const [role, ps] of Object.entries(by)) {
      if (ps.length < 2) continue;
      const ms = new Set(ps.map((p) => model(p.spec)));
      if (ms.size > 1) { mm = true; badRoles[role] = (badRoles[role] || 0) + 1; }
      else {
        if (!STOCKED.test(role)) continue;
        stockPairs++;
        const c = ps[0].spec.colors || {};
        if (c.stock == null && c.seed == null) continue;
        const st = new Set(ps.map((p) => JSON.stringify([p.spec.colors.stock, p.spec.colors.seed])));
        if (st.size === 1) { sameStock++; sameRoles[role] = (sameRoles[role] || 0) + 1; }
      }
    }
    if (mm) multiModel++;
    woodSum += new Set(P.filter((p) => p.spec && MILL.has(p.spec.family) && p.spec.colors && p.spec.colors.wood != null && !/black|lacquer|paint/.test((p.spec.finish || '') + (p.spec.top || ''))).map((p) => p.spec.colors.wood)).size;
    let a = 0;
    for (const p of P) if (!p.flat && p.z0 < 0.5 && p.z1 > 0.3) a += (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]);
    coverSum += a / (W * D);
    // (the layout's shape, not its exact positions: each fixture role's thirds of the room, as a set;
    // 0.5 m2 and up, so a booth or a four-top counts: a restaurant's seating is its layout)
    const sig = [...new Set(P.filter((p) => p.role && !LOOSE.test(p.role) && (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]) >= 0.5).map((p) => `${p.role}@${Math.min(2, Math.floor((3 * p.x) / W))},${Math.min(2, Math.floor((3 * p.y) / D))}`))].sort().join('|');
    const g = `${W}x${D}/${look}`;
    (sigs[g] = sigs[g] || new Set()).add(sig);
  }
  const groups = Object.values(sigs), per = groups.length ? groups.reduce((s, g) => s + g.size, 0) / (groups.length * N) : 0;
  const r = { rooms, models: multiModel / Math.max(1, rooms), contents: sameStock / Math.max(1, stockPairs), woods: woodSum / Math.max(1, rooms), layouts: per, cover: coverSum / Math.max(1, rooms) };
  const lim = GATED[key], bad = [];
  if (lim) {
    if (r.models > lim.models) bad.push('models');
    if (r.contents > lim.contents) bad.push('contents');
    if (r.woods > lim.woods) bad.push('woods');
    if (r.layouts < lim.layouts) bad.push('layouts');
    if (r.cover < lim.cover) bad.push('cover');
  }
  if (errs) bad.push(`${errs} threw`);
  if (bad.length) failed++;
  console.log(`${bad.length ? 'FAIL' : lim ? 'ok  ' : '    '} ${key.padEnd(14)} rooms ${rooms}  multi-model ${fmt(r.models)}  same-contents ${fmt(r.contents)}  woods ${fmt(r.woods)}  layouts ${fmt(r.layouts)}  cover ${fmt(r.cover)}${bad.length ? '  <- ' + bad.join(', ') : ''}`);
  const br = Object.entries(badRoles).sort((p, q) => q[1] - p[1]).slice(0, 6);
  if (br.length) console.log('       mixed models: ' + br.map(([k, v]) => `${k} ${v}`).join(', '));
  const sr = Object.entries(sameRoles).sort((p, q) => q[1] - p[1]).slice(0, 8);
  if (sr.length && process.env.VERBOSE) console.log('       same contents: ' + sr.map(([k, v]) => `${k} ${v}`).join(', '));
}
console.log(failed ? `${failed} FAILED` : 'venue-variety: all passed');
process.exit(failed ? 1 : 0);
