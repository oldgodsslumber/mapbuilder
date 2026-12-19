// Venue kinds (js/interiors.js I.VENUES, I.venueOf; RECIPE_REWORK.md "Venue kinds"): a vm test, no
// browser. Over many seeds:
// - the odds by regional look: no sports bar in jp-old, okinawa, jp-snow or onsen; each kind's share
//   near the odds table's (its area allowing it);
// - each kind laid out over sizes and seeds has no layout problems and has what its kind needs
//   (I.venueLacks: its bar and back bar, a sports bar's screens, games, its seating);
// - the kinds differ in layout: a lounge's sofa groups, a beer hall's long tables, a tachinomi with
//   no stools at its standing counter, a snack bar's box seats;
// - a named kind is honored (room.venue, an alias, the old barStyle, a building's trade 'bar/kind');
// - the same seed gives the same kind and the same pieces.
//   node venues.mjs [--verbose] [--n 3 (seeds a size)]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const verbose = process.argv.includes('--verbose');
const NSEED = process.argv.includes('--n') ? +process.argv[process.argv.indexOf('--n') + 1] : 3;
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors, KINDS = I.VENUES.bar;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };
const JP_LOOKS = ['jp-urban', 'jp-old', 'okinawa', 'jp-snow', 'onsen'];
const jpOnly = (k) => ['snack', 'counter', 'tachinomi'].includes(k);

// ---- the odds -------------------------------------------------------------------------------------
// (a US room of 10 x 12, every kind fits; a Japanese one of 6 x 9: no beer hall, its small bars fit)
{
  const N = 2000, off = [], sportsJP = [], usJP = [];
  for (const look of I.LOOKS) {
    const jp = JP_LOOKS.includes(look), [W, D] = jp ? [6, 9] : [10, 12], area = W * D;
    const cnt = {};
    for (let seed = 1; seed <= N; seed++) { const k = I.venueOf({ recipe: 'bar', region: jp ? 'jp' : 'us', look, W, D, seed }); cnt[k] = (cnt[k] || 0) + 1; }
    const fits = (k) => (KINDS[k].minArea == null || area >= KINDS[k].minArea) && (KINDS[k].maxArea == null || area <= KINDS[k].maxArea);
    const tot = Object.keys(KINDS).reduce((a, k) => a + (fits(k) ? KINDS[k].odds[look] : 0), 0);
    for (const k of Object.keys(KINDS)) {
      const want = fits(k) ? KINDS[k].odds[look] / tot : 0, got = (cnt[k] || 0) / N;
      if (Math.abs(got - want) > 0.04 || (want === 0 && got > 0)) off.push([look, k, +want.toFixed(3), +got.toFixed(3)]);
    }
    if (['jp-old', 'okinawa', 'jp-snow', 'onsen'].includes(look) && cnt.sports) sportsJP.push([look, cnt.sports]);
    if (!jp && Object.keys(cnt).some(jpOnly)) usJP.push([look, cnt]);
    if (verbose) console.log(look.padEnd(10), JSON.stringify(cnt));
  }
  check('no sports bar in jp-old, okinawa, jp-snow or onsen (2000 seeds each)', !sportsJP.length, sportsJP);
  check("no Japanese snack bar, counter bar or tachinomi in an American look", !usJP.length, usJP.slice(0, 3));
  check("each look's kinds come up near the odds table's shares (within 4 points)", !off.length, off.slice(0, 8));
  // (a big room: no small Japanese counter bar or tachinomi; a small one: no beer hall)
  const big = {}, small = {};
  for (let seed = 1; seed <= 400; seed++) {
    const a = I.venueOf({ recipe: 'bar', region: 'jp', look: 'jp-urban', W: 12, D: 14, seed }), b = I.venueOf({ recipe: 'bar', region: 'us', look: 'suburban', W: 6, D: 7, seed });
    big[a] = (big[a] || 0) + 1; small[b] = (small[b] || 0) + 1;
  }
  check('the area rules the kind out: no tachinomi, counter or snack bar in 168 sq m, no beer hall or taproom in 42', !big.tachinomi && !big.counter && !big.snack && !small.beerhall && !small.taproom, { big, small });
}

// ---- each kind laid out ---------------------------------------------------------------------------
const SIZES = [[6, 8], [7, 10], [8, 12], [10, 14], [12, 16], [14, 20]];
const plan = (o) => I.plan(Object.assign({ recipe: 'bar', H: 3.3, door: { x: o.W * (o.seed % 2 ? 0.3 : 0.7), w: 1.0 } }, o));
const layout = { n: 0, probs: [], lacks: [], throws: [] }, feat = {};
for (const k of Object.keys(KINDS)) for (const region of jpOnly(k) ? ['jp'] : ['us', 'jp']) {
  if (region === 'jp' && !['lounge', 'beerhall', 'dive'].includes(k) && !jpOnly(k)) continue;
  for (const [W, D] of SIZES) for (let seed = 1; seed <= NSEED; seed++) {
    let p;
    try { p = plan({ venue: k, region, W, D, seed }); } catch (e) { layout.throws.push([k, region, W, D, seed, e.message]); continue; }
    layout.n++;
    const tag = [k, region, W, D, seed, p.scheme];
    if (p.room.venue !== k) layout.lacks.push([...tag, 'kind ' + p.room.venue]);
    const pr = I.problems(p);
    if (pr.length) layout.probs.push([...tag, pr.slice(0, 2)]);
    const lk = I.venueLacks(p);
    // (a small room with no wall left for a game: the same before the kinds, noted, not failed)
    if (lk.length && !(lk.join() === 'games' && W * D < 75)) layout.lacks.push([...tag, lk.join(',')]);
    else if (lk.length) layout.smallNoGame = (layout.smallNoGame || 0) + 1;
    const roles = p.pieces.filter((q) => !q.zone).map((q) => q.role || '');
    const f = feat[k] || (feat[k] = { n: 0, lounge: 0, communal: 0, stools: 0, standing: 0, box: 0, karaoke: 0, booth: 0, games: 0, chairs: 0, food: 0, butted: 0 });
    f.n++;
    if (roles.includes('lounge seat') || roles.includes('armchair')) f.lounge++;
    if (roles.includes('lounge table')) f.group = (f.group || 0) + 1;
    if (roles.includes('communal table')) f.communal++;
    if (roles.includes('bar stool')) f.stools++;
    if ((p.targets || []).some((t) => t.what === 'a standing place')) f.standing++;
    if (roles.includes('box seat')) f.box++;
    if (roles.includes('karaoke')) f.karaoke++;
    if (roles.includes('booth')) f.booth++;
    if (roles.some((q) => /jukebox|dart|pinball|arcade|pool/.test(q))) f.games++;
    if (roles.includes('chair')) f.chairs++;
    if (p.room.food) f.food++;
    // (a beer hall's run of tables: two or more butted in one group)
    const g = {};
    for (const q of p.pieces) if (q.role === 'communal table') g[q.group] = (g[q.group] || 0) + 1;
    if (Object.values(g).some((v) => v >= 2)) f.butted++;
  }
}
if (verbose) for (const [k, f] of Object.entries(feat)) console.log(k.padEnd(10), JSON.stringify(f));
check('every kind lays out without throwing', !layout.throws.length, layout.throws.slice(0, 4));
check(`every kind laid out has no layout problems (${layout.n} rooms)`, !layout.probs.length, layout.probs.slice(0, 6));
check('every kind laid out has what its kind needs (I.venueLacks)', !layout.lacks.length, layout.lacks.slice(0, 6));
if (layout.smallNoGame) console.log(`  (note: ${layout.smallNoGame} small rooms under 75 sq m with no wall left for a game, as before the kinds)`);
const share = (k, key) => feat[k][key] / feat[k].n;
check('a cocktail lounge has lounge seating (club chairs at least, sofa groups from 70 sq m), no games', share('lounge', 'lounge') === 1 && share('lounge', 'group') >= 0.6 && feat.lounge.games === 0, feat.lounge);
check('a beer hall has long tables and benches, runs of butted tables in most', share('beerhall', 'communal') >= 0.95 && share('beerhall', 'butted') >= 0.6, feat.beerhall);
check('a taproom has communal tables in most', share('taproom', 'communal') >= 0.6, feat.taproom);
check('a tachinomi stands: no bar stools, standing places at its counter', feat.tachinomi.stools === 0 && share('tachinomi', 'standing') === 1, feat.tachinomi);
check("a snack bar has box seats in most and its karaoke set", share('snack', 'box') >= 0.6 && share('snack', 'karaoke') >= 0.6, feat.snack);
check('a counter bar has no booths, no box seats, no games', feat.counter.booth === 0 && feat.counter.box === 0 && feat.counter.games === 0, feat.counter);
check("a pub's floor has dining chairs in most", share('pub', 'chairs') >= 0.5, feat.pub);
check('a dive serves no food; a beer hall and a sports bar do in the US', feat.dive.food === 0 && feat.beerhall.food > 0 && feat.sports.food > 0, [feat.dive.food, feat.beerhall.food, feat.sports.food]);
check('none of the small Japanese kinds has an izakaya cook line or zashiki', (() => {
  for (const k of ['snack', 'counter', 'tachinomi']) for (const [W, D] of SIZES) { const p = plan({ venue: k, region: 'jp', W, D, seed: 1 }); if (p.pieces.some((q) => /cook line|zashiki/.test(q.role || ''))) return false; }
  return true;
})());

// ---- a named kind, honored ------------------------------------------------------------------------
{
  const bad = [];
  for (const [name, want] of [['beerhall', 'beerhall'], ['cocktail', 'lounge'], ['brewpub', 'taproom'], ['shot-bar', 'counter'], ['Sports', 'sports']]) {
    for (let seed = 1; seed <= 20; seed++) { const k = I.venueOf({ recipe: 'bar', region: 'jp', look: 'onsen', W: 7, D: 9, seed, venue: name }); if (k !== want) bad.push([name, seed, k]); }
  }
  // (the old barStyle: tests/sports-bar.mjs and furniture.html ?style=)
  for (let seed = 1; seed <= 10; seed++) { const p = plan({ barStyle: 'dive', W: 8, D: 12, seed }); if (p.room.venue !== 'dive' || p.room.barStyle !== 'dive') bad.push(['barStyle', seed, p.room.venue]); }
  check('a named kind is honored (an id, an alias, the old barStyle) whatever the look', !bad.length, bad.slice(0, 6));
  // a building's trade 'bar/beerhall' (js/buildings.js: resolved.trade 'bar', resolved.venue 'beerhall')
  const bld = (resolved) => {
    const fp = [[0, 0], [14, 0], [14, 16], [0, 16]];
    const door = { x: 5, y: 0, z: 1.15, w: 1.8, h: 2.3, nx: 0, ny: -1, use: 43.1 };
    return I.fromBuilding({ id: 'b' + JSON.stringify(resolved).length, resolved: Object.assign({ footprint: fp, frontDir: [0, -1] }, resolved) }, [door, { x: 10, y: 0, z: 1.6, w: 3, h: 2, nx: 0, ny: -1, use: 43.1 }], 4);
  };
  const a = bld({ trade: 'bar', venue: 'beerhall' }), b = bld({ trade: 'pub' }), c = bld({ trade: 'bar', venue: 'nonsense' }), d = bld({ trade: 'bar', shops: [{ trade: 'bar', venue: 'cocktail' }] });
  check("a building's trade names its kind: bar/beerhall, a pub trade, a shop's bar/cocktail; a kind it doesn't know is rolled", a && a.room.venue === 'beerhall' && b && b.room.venue === 'pub' && c && !c.room.venue && d && d.room.venue === 'lounge', [a && a.room.venue, b && b.room.venue, c && c.room.venue, d && d.room.venue]);
  if (a) { const p = I.plan(a.room); check('a pinned beer hall in a building is laid out as one', p.room.venue === 'beerhall' && p.pieces.some((q) => q.role === 'communal table'), p.room.venue); }
}

// ---- the same seed, the same room -----------------------------------------------------------------
{
  const sig = (p) => p.room.venue + '|' + p.pieces.map((q) => `${q.family}:${q.role}:${q.x},${q.y},${q.a}`).join(';');
  const diff = [];
  for (const look of ['suburban', 'vegas', 'jp-urban', 'okinawa']) for (let seed = 1; seed <= 6; seed++) {
    const o = { recipe: 'bar', region: JP_LOOKS.includes(look) ? 'jp' : 'us', look, W: 9, D: 13, H: 3.4, seed, door: { x: 3, w: 1 } };
    if (sig(I.plan(Object.assign({}, o))) !== sig(I.plan(Object.assign({}, o)))) diff.push([look, seed]);
  }
  check('the same seed gives the same kind and the same pieces', !diff.length, diff);
}

console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
