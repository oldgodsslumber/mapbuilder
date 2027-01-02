// The maker: creates a new TYPE of place, one enforced step at a time (VENUE_ENGINE_PLAN.md, part 1).
// The rules are js/venue-rules.js; this script only applies them. A type is venues/<id>.json, and the
// app is never given one that this script has not passed (js/venue-defs.js, written by `add` only).
//   node tools/venue.mjs new <id> [--like <other>] [--label "Name"]   start one: a form full of "?"
//   node tools/venue.mjs next <id>      the one thing to do next
//   node tools/venue.mjs check [id]     every rule it breaks (all of them, with no id); exit 1: some
//   node tools/venue.mjs show <id>      its areas at small, middle and large, US and Japan
//   node tools/venue.mjs needs [id]     what has to be built for it (for all of them), in order
//   node tools/venue.mjs list           every type, and how far along it is
//   node tools/venue.mjs test <id>      build it as the app does, at every size, US and Japan (a minute or so)
//   node tools/venue.mjs chunk [n] [--test]  the chunks types are tested in (the first 23, then every ten); --test: that whole one
//   node tools/venue.mjs add <id>       give it to the app: refused unless every step is done
import fs from 'fs';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { load as loadCatalog } from './catalog-version.mjs';
import { LOTS, worksRoom } from '../tests/venue-types.mjs';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// An object's or an area's name given twice in js/venue-rules.js: the later one silently takes the older one's place in
// every room that had it (an airport's "ticket counter" stood in the theaters). One line each there, so read by line.
// (the four that were there before this was looked for, each the same piece both times or settled long ago)
const KNOWN = new Set(['drink machine', 'film projector', 'treadmill', 'hose rack']);
export function twice(src = fs.readFileSync(path.join(APP, 'js/venue-rules.js'), 'utf8')) {
  const seen = new Map(), out = [];
  src.split(/\r?\n/).forEach((l, i) => { const m = /^    "([^"]+)": \{ ?"?label"?:/.exec(l); if (!m) return; const k = (/"?anchor"?:/.test(l) ? 'object' : 'area') + ' "' + m[1] + '"'; if (seen.has(k) && !KNOWN.has(m[1])) out.push(`the ${k} is there twice (lines ${seen.get(k)} and ${i + 1}): the second needs a name of its own`); seen.set(k, i + 1); });
  return out;
}
const DIR = process.env.VENUES || path.join(APP, 'venues'), DEFS = process.env.VENUE_DEFS || path.join(APP, 'js/venue-defs.js');
const read = (f) => fs.readFileSync(path.join(APP, f), 'utf8');

// the rules, in a window of their own
export function rules() {
  const win = {};
  new Function('window', read('js/venue-rules.js'))(win);
  return win.MB.venueRules;
}
export function venues(dir = DIR) {
  const all = {}, broken = {};
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.json')).sort() : []) {
    const id = f.slice(0, -5);
    try { const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (d.id !== id) throw new Error(`its id is "${d.id}"`); all[id] = d; } catch (e) { broken[id] = e.message; }
  }
  return { all, broken };
}

// ---- how many looks the catalog has for an object ------------------------------------------------
// Counted, not guessed: the object is rolled many times, and a roll is another look only when it differs
// from every look so far in two parts at least (in the one part, for a family with one). Colors, wood
// stains and what it holds are not parts. (A slot named `look` is a whole design: another one is another look.)
const MINOR = new Set(['species', 'colorway', 'piping', 'feet', 'glow', 'temp', 'goods', 'mix', 'content', 'load', 'fill', 'show', 'lit', 'gear', 'taps', 'well', 'under', 'light', 'clerk', 'header', 'strip']);
// (the trades' families, js/furnish-works.js, -signworks, -buildstone, -yardtrades: their look is a whole design)
const TRADEFAMS = ['jobbench', 'bayshelf', 'hosereel', 'oiltank', 'heatshow', 'dispatchdesk', 'planboard', 'signsamples', 'carvedsigns', 'signrack', 'bigprinter', 'vinyltable', 'vinylrolls', 'cncrouter', 'spraybooth', 'dryingrack', 'sheetrack', 'ladderrack', 'planrack', 'jobphotos', 'housemodel', 'cribcounter', 'jobbox', 'stonesamples', 'pavertable', 'masonboard', 'bridgesaw', 'settletank', 'slabrack', 'palletload', 'palletrack'];
let cat = null;
const catalog = () => (cat = cat || loadCatalog((f) => read(f).replace(/\r\n/g, '\n')).furnish);
const memo = new Map();
export function looks(from, styles = from.styles) {
  const key = JSON.stringify([from.family, from.fix, styles]);
  if (memo.has(key)) return memo.get(key);
  const F = catalog(), def = F.families[from.family], out = { n: 0, bad: null };
  memo.set(key, out);
  if (!def) { out.bad = `the catalog has no "${from.family}"`; return out; }
  for (const [k, v] of Object.entries(from.fix || {})) for (const o of v) if (!def.slots[k] || !def.slots[k].includes(o)) { out.bad = `${from.family} has no ${k} "${o}"`; return out; }
  for (const s of styles) if (!def.styles || !def.styles[s]) { out.bad = `${from.family} has no style "${s}"`; return out; }
  const parts = Object.keys(def.slots).filter((k) => !MINOR.has(k)), found = [];
  for (const s of styles) for (let i = 1; i <= 80; i++) {
    const q = F.roll(from.family, i * 7919 + 13, Object.assign({}, def.styles[s], from.fix || {}));
    if (Object.entries(from.fix || {}).some(([k, v]) => !v.includes(q[k]))) continue;
    const far = (p) => parts.filter((k) => p[k] !== q[k]).length + (['bargame', 'phonefix', 'rehabfix', 'boxfix', 'comicfix', 'surplusfix', 'magicfix', 'costumefix', 'jokefix', 'gamefix', 'sportfix', 'sportgear', 'clubfix', 'yachtfix', 'sailfix', 'schoolfix', 'gymfix', 'policefix', 'townfix', 'firefix', 'crewfix', 'wardfix', 'navyfix', 'bunkerfix', 'berthfix', 'dockfix', 'hospfix', 'scanfix', 'surgfix', 'oldward', 'cafefix', 'squadfix', 'cellfix', 'plantfix', 'rangefix', 'lowerfix', 'makerfix', 'serverfix', 'museumfix', 'whalefix', 'jazzfix', 'photofix', 'artfix', 'lockfix', 'banquet', 'golffix', 'arcade', 'station', 'bookcase', 'booktable', 'reception', 'meeting', 'homedesk', 'casegoods', 'relic', 'showpiece', 'printrack', 'display', 'shopwall', 'shoptable', 'cardrack', 'accessory', 'makeupwall', 'photodesk', 'examtable', 'craftbench', 'hangrack', 'hangwall', 'fittingstall', 'artpanel', 'sculpture', 'easel', 'frameboard', 'spools', 'partsdrawers', 'outboards', 'boat', 'rodrack', 'xmastree', 'hangboard', 'nailbins', 'lumber', 'stoves', 'baittank', 'traps', 'rxcounter', 'tellerline', 'checkstand', 'cashpoint', 'boxwall', 'showcase', 'wallcase', 'ringdesk', 'jewelsafe', 'dipping', 'candybins', 'goodsbin', 'candykettle', 'taffypuller', 'sodafountain', 'flowerstand', 'flowerwall', 'flowercooler', 'plantstand', 'pottingbench', 'driedrack', 'traintable', 'dollhouse', 'playtable', 'bigtoy', 'bulkbins', 'herbrack', 'winerack', 'winebarrel', 'tastingbar', 'shoeshine', 'quiltrack', 'spinningwheel', 'barberchair', 'barberstation', 'shampoobowl', 'delicase', 'inkchair', 'inkstation', 'flashboard', 'drawdesk', 'cleanbench', 'inkscreen', 'coinwash', 'foldtable', 'boilertank', 'pettank', 'birdcage', 'cattree', 'petcrates', 'groomtable', 'dogtub', 'petdryer', 'bikerow', 'bikewall', 'bikestand', 'repairstand', 'fitbike', 'popcornstand', 'picklebarrel', 'mirrorwall', 'barre', 'cubbywall', 'sitbench', 'matfloor', 'heavybag', 'standbag', 'speedbag', 'dojowall', 'dojobanner', 'dumbbells', 'weightbench', 'kettlebells', 'fightring', ...TRADEFAMS, 'gamecase', 'gameshelf', 'gametable', 'artgear', 'artshelf', 'potshelf', 'pottable', 'potgear', 'bandstage', 'showfront', 'showbills', 'cardfix', 'nailfix', 'spafix', 'popfix', 'yogafix', 'artstock'].includes(from.family) && (p.look !== q.look || p.kind !== q.kind) ? 2 : 0);
    if (found.every((p) => far(p) >= Math.min(2, parts.length))) found.push(q);
  }
  out.n = found.length;
  if (!out.n) out.bad = `${from.family}: nothing can be rolled for it`;
  return out;
}

// ---- what has to be built, in order ----------------------------------------------------------------
// [{what: 'area' | 'object', id, level 0..4, why, n (places that use it), weight, region?}]
//   0: a new area (most places it makes possible first); 1: a must-have that does not exist;
//   2: a main object with too few looks (not one of a kind, `one`: a thing in an exhibit); 3: an optional object of one of its areas, or an extra more
//   than one place wants; 4: one place's extra
export function needs(R, all, only) {
  const out = new Map(), O = R.OBJECTS;
  const put = (what, id, level, why, weight, venue, region) => {
    const k = what + ':' + id + ':' + (region || ''), e = out.get(k) || { what, id, level, why, weight: 0, venues: new Set(), region };
    if (level < e.level) { e.level = level; e.why = why; }
    if (!e.venues.has(venue)) { e.weight += weight; e.venues.add(venue); }
    out.set(k, e);
  };
  for (const [id, d0] of Object.entries(all)) {
    let d; try { d = R.resolve(d0, all); } catch (e) { continue; }
    const news = Object.assign({ areas: {}, objects: {} }, d0.new || {});
    for (const [n, what] of Object.entries(news.areas)) if (!R.AREAS[n]) put('area', n, 0, what, 1, id);
    for (const r of R.regionsOf(d)) {
      const w = R.LOOKS[r].reduce((s, l) => s + ((d.where || {})[l] || 0), 0);
      // (every object it can hold: how much it is needed, 1 a must, 3 an option)
      const wants = new Map(), want = (o, l) => wants.set(o, Math.min(l, wants.get(o) ?? 9));
      const areas = R.areasFor(d, (R.sizeOf(d, r) || [0, 0])[1], r).filter((a) => R.AREAS[a.type]);
      for (const a of areas) { for (const o of R.AREAS[a.type].needs) want(o, a.must ? 1 : 3); for (const o of R.AREAS[a.type].may) want(o, 3); }
      for (const o of d.must || []) want(o, 1);
      for (const o of Object.keys(d.extras || {})) want(o, 4);
      for (const [o, l] of wants) {
        const D = O[o], from = D && D.from[r];
        if (!from) { put('object', o, l, D ? `not built for ${R.REGIONS[r].label}` : news.objects[o] || 'not built', w, id, r); continue; }
        const st = d.use && d.use[o] && d.use[o].styles ? from.styles.filter((s) => d.use[o].styles.includes(s)) : from.styles, k = looks(from, st);
        if (!st.length) put('object', o, l, `none of its styles is found in ${R.REGIONS[r].label}`, w, id, r);
        else if (k.bad) put('object', o, l, k.bad, w, id, r);
        else if (D.main && !D.one && k.n < R.MIN_LOOKS) put('object', o, 2, `${k.n} of ${R.MIN_LOOKS} looks`, w, id, r);
      }
    }
  }
  const list = [...out.values()].map((e) => Object.assign(e, { venues: [...e.venues] }));
  // (an option two places or more want is worth more than one place's flavor)
  for (const e of list) if (e.level === 4 && e.venues.length > 1) e.level = 3;
  const pick = only ? list.filter((e) => e.venues.includes(only)) : list;
  return pick.sort((a, b) => a.level - b.level || b.venues.length - a.venues.length || b.weight - a.weight || a.id.localeCompare(b.id));
}
export const blocking = (list) => list.filter((e) => e.level <= 2);

// ---- the steps -------------------------------------------------------------------------------------
const LEVEL = ['new area', 'must-have, missing', 'too few looks', 'optional, missing', 'flavor, missing'];
const line = (e) => `${LEVEL[e.level].padEnd(23)} ${e.what} "${e.id}"${e.region ? ' (' + e.region + ')' : ''}: ${e.why}  [${e.venues.join(', ')}]`;
// A type is tested as it stands: change it, or the builder, and it is tested again (venues/tests/passed.json).
const PASSED = path.join(DIR, 'tests', 'passed.json');
// Types are tested in chunks, in the order they went into the app: the first 23, then every ten. A new type
// is tested by itself to be added; its chunk is tested as one when it is full. A closed chunk is left alone.
const FIRST = 23, EACH = 10;
const inApp = () => (fs.existsSync(DEFS) ? Object.keys(JSON.parse(fs.readFileSync(DEFS, 'utf8').match(/venueDefs = (.*);\r?\n/)[1])) : []);
export const chunksOf = (ids) => { const out = [ids.slice(0, FIRST)]; for (let i = FIRST; i < ids.length; i += EACH) out.push(ids.slice(i, i + EACH)); return out; };
const tested = () => (fs.existsSync(PASSED) ? JSON.parse(fs.readFileSync(PASSED, 'utf8')) : {});
const stamp = (R, all, id) => createHash('sha256').update(JSON.stringify(R.resolve(all[id], all)) + ['rules', 'carve', 'furnish', 'check'].map((f) => read(`js/venue-${f}.js`).replace(/\r\n/g, '\n')).join('')).digest('hex').slice(0, 12);
// Built the way the app builds it (js/interiors.js I.plan: services and all) from its smallest to its
// largest, in shapes, ceilings, doors and windows as buildings have them: [what is wrong], and how many fell back
// to another kind (the app does that rather than break a rule; here 1 in 10 may).
export function build(R, all, id, n = 2, part = [0, 1]) {
  const def = R.resolve(all[id], all), tall = def.areas.some((a) => ['gym floor', 'auditorium seating'].includes(a.type)), most = def.inner ? [32, 24] : [20, 18], defs = `;(globalThis.window || globalThis).MB = (globalThis.window || globalThis).MB || {}; MB.venueDefs = ${JSON.stringify({ [id]: def })};\n`;
  const I = loadCatalog((f) => (f === 'js/interior-kinds.js' ? defs : '') + read(f).replace(/\r\n/g, '\n')).interiors, wrong = [], back = [];
  const dark = def.areas.some((a) => ['singing room', 'dance floor', 'black box', 'movie auditorium', 'stage auditorium'].includes(a.type)); // (as js/interior-kinds.js: no side windows)
  const recipe = String(def.replaces || 'bar').split('/')[0], key = def.replaces ? 'place:' + id : id;
  let count = 0, slow = 0, job = 0;
  // one place laid out, and what is wrong with it
  const tryOne = (at, room, dx) => {
    const t0 = Date.now(), p = I.plan(Object.assign({ recipe, venue: key }, room));
    slow = Math.max(slow, Date.now() - t0); count++;
    if (p.room.venue !== key) { back.push(at); return; }
    for (const e of I.problems(p)) wrong.push(`${at}: ${e}`);
    // (checkers only where the type lists them: vinyl tile is laid in one plain color)
    for (const a of p.areas) { const m = (a.finish || {}).floorMat || ''; if (/^floor\.vct\.[012]$/.test(m) || (/^floor\.checker\./.test(m) && !((def.style || {}).floor || []).includes('checker'))) wrong.push(`${at}: a checkered floor (${m}) in the ${a.kind}`); }
    const v = p.services, sv = p.room.services;
    if (!def.inner && (!v || !v.panel)) wrong.push(`${at}: no electrical panel`);
    if (p.areas.some((a) => a.kind === 'kitchen') && !sv.hoods.length) wrong.push(`${at}: a kitchen with no hood`);
    for (const m of new Set((v || { missed: [] }).missed)) if (['return', 'cassette', 'split'].includes(m)) wrong.push(`${at}: no place for ${m === 'return' ? 'a return grille' : 'an air conditioner'}`);
    if (!p.doors.some((d) => d.wall === 'front' && Math.abs(d.x - dx) < 0.3)) wrong.push(`${at}: its front door is not the building's`);
  };
  // (a works, js/works-plan.js: the sizes of its building, its big doors in the front wall)
  const works = recipe === 'works' && LOTS[id];
  if (works) {
    const l = works.map((q) => q.slice(2)), mid = (a, b) => a.map((v, i) => (/^(station-garage|jp-gas-pit)$/.test(id) && !i ? b[0] : +((v + b[i]) / 2).toFixed(2))); // (a station's garage is so many bays wide, never between)
    for (const [i, [w, d]] of [l[0], mid(l[0], l[1]), l[1], mid(l[1], l[2]), l[2]].entries()) for (let s = 0; s < n; s++) {
      if (job++ % part[1] !== part[0]) continue;
      const k = i * 7 + s, room = worksRoom(R, def, w, d, k); const jp = R.regionsOf(def)[0] === 'jp'; tryOne(`${jp ? 'jp' : 'us'} ${w} x ${d} x ${room.H} m`, Object.assign({ region: jp ? 'jp' : 'us', look: jp ? 'jp-urban' : 'colonial', seed: 311 + k * 97 }, room), room.door.x);
    }
  }
  for (const region of R.regionsOf(def)) {
    const [lo, hi] = R.sizeOf(def, region);
    for (const [i, m2] of [lo * 1.02, lo * 1.4, (lo + hi) / 3, (lo + hi) / 1.7, hi * 0.98].entries()) for (let s = 0; s < n; s++) {
      if (works) break; // (its building's own sizes and doors, below)
      const k = i * 7 + s, long = [0.72, 1.1, 1.5, 0.9][k % 4], small = def.inner && hi < 40, D = +Math.min(most[1], Math.max(small ? 2.2 : region === 'jp' ? 3.4 : 5.2, Math.sqrt(m2 * long))).toFixed(2), W = +Math.min(most[0], m2 / D).toFixed(2), H = (tall ? [6.4, 7.0, 7.6] : [3.0, 3.3, def.inner ? 3.6 : 4.2])[k % 3], dx = +(W * [0.3, 0.68, 0.5][k % 3]).toFixed(2), w = [0.95, 1.8][k % 2], at = `${region} ${W} x ${D} x ${H} m`;
      if (W < (small ? 1.9 : 4) || W * D > hi + 1 || job++ % part[1] !== part[0]) continue;
      const wins = [[0.3, dx - w / 2 - 0.2], [dx + w / 2 + 0.2, W - 0.3]].filter(([a, b]) => b - a > 0.6).map(([a, b]) => ({ wall: 'front', a, b, sill: 0.6, head: 2.5 }));
      if (/^under/.test(def.moods || '')) wins.length = 0; // (a room under the ground floor has none)
      else if (k % 4 === 1 && !dark) wins.push({ wall: 'left', a: 1, b: Math.min(3, D - 1), sill: 0.9, head: 2.4 });
      tryOne(at, { region, look: region === 'jp' ? 'jp-urban' : 'urban', seed: 311 + k * 97, W, D, H, door: { x: dx, w, leaves: w > 1.5 ? 2 : 1 }, windows: wins, ...(k % 3 !== 2 && !def.inner ? { backAt: +(W * [0.7, 0.3][k % 2]).toFixed(2) } : {}) }, dx);
    }
  }
  return { wrong, count, back, slow };
}
export function steps(R, all, id) {
  const errs = R.check(all[id], all), done = R.STEPS.map(([k, name]) => { const e = errs.filter((x) => x.step === k).map((x) => x.msg); if (k === 'fit' && !e.length && errs.length) e.push('waits for the steps before it'); return { k, name, errs: e }; });
  const lack = done.some((s) => s.errs.length) ? null : blocking(needs(R, all, id));
  done.push({ k: 'objects', name: 'Areas and objects built', errs: lack ? lack.map(line) : ['waits for the steps before it'] });
  done.push({ k: 'build', name: 'Built and tested at every size', errs: lack && !lack.length && tested()[id] === stamp(R, all, id) ? [] : [`run: node tools/venue.mjs test ${id}`] });
  return done;
}

async function main(argv) {
  const R = rules(), [cmd, id] = argv, flag = (n) => (argv.includes('--' + n) ? argv[argv.indexOf('--' + n) + 1] : null);
  const own = R.selfCheck();
  if (own.length) { console.error('the rules contradict themselves:\n  ' + own.join('\n  ')); return 1; }
  const { all, broken } = venues();
  const must = () => { if (broken[id]) throw new Error(`venues/${id}.json can't be read: ${broken[id]}`); if (!all[id]) throw new Error(`there is no place called "${id}" (venues/${id}.json)`); };

  if (cmd === 'new') {
    if (!/^[a-z][a-z0-9-]*$/.test(id || '')) throw new Error('a name in lower-case letters, digits and dashes: tattoo-parlor');
    if (all[id] || broken[id]) throw new Error(`"${id}" exists already`);
    const like = flag('like');
    if (like && !all[like]) throw new Error(`--like: there is no place called "${like}"`);
    const facts = [{ fact: '?', source: '?' }, { fact: '?', source: '?' }];
    const form = like ? { id, label: flag('label') || '?', like, research: facts, must: ['?'], where: Object.fromEntries([...R.LOOKS.us, ...R.LOOKS.jp].map((l) => [l, '?'])) }
      : { id, label: flag('label') || '?', research: facts, size: ['?', '?'], areas: ['?'], must: ['?'], style: { light: '?', floor: ['?'], wood: ['?'] }, extras: {}, where: Object.fromEntries([...R.LOOKS.us, ...R.LOOKS.jp].map((l) => [l, '?'])) };
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, id + '.json'), JSON.stringify(form, null, 2) + '\n');
    console.log(`venues/${id}.json started. Then: node tools/venue.mjs next ${id}`);
    return 0;
  }
  if (cmd === 'check') {
    if (id) must();
    let n = 0;
    for (const e of twice()) { n++; console.log('FAIL  js/venue-rules.js: ' + e); }
    for (const [k, e] of Object.entries(broken)) if (!id || k === id) { n++; console.log(`FAIL  ${k}: can't be read: ${e}`); }
    for (const k of id ? [id] : Object.keys(all)) { const e = R.check(all[k], all); n += e.length; console.log(`${e.length ? 'FAIL' : 'PASS'}  ${k}`); for (const x of e) console.log('  ' + x.msg); }
    return n ? 1 : 0;
  }
  if (cmd === 'next') {
    must();
    const st = steps(R, all, id), at = st.findIndex((s) => s.errs.length);
    st.forEach((s, i) => console.log(`${s.errs.length ? (i === at ? '>' : ' ') : 'x'} ${i + 1}. ${s.name}`));
    if (at < 0) console.log(`\nEvery step is done: node tools/venue.mjs add ${id}`);
    else console.log(`\nNext, ${st[at].name.toLowerCase()}:\n  ` + st[at].errs.join('\n  '));
    return 0;
  }
  if (cmd === 'show') {
    must();
    const e = R.check(all[id], all);
    if (e.length) { console.log('It breaks rules:\n  ' + e.map((x) => x.msg).join('\n  ')); return 1; }
    const d = R.resolve(all[id], all);
    for (const r of R.regionsOf(d)) for (const m of [R.sizeOf(d, r)[0], Math.round((R.sizeOf(d, r)[0] + R.sizeOf(d, r)[1]) / 2), R.sizeOf(d, r)[1]]) {
      const l = R.areasFor(d, m, r), f = (q) => q.map((a) => R.AREAS[a.type].label.toLowerCase() + (a.n > 1 ? ' x' + a.n : '')).join(', ') || 'none';
      console.log(`${R.REGIONS[r].label} ${m} m²  always: ${f(l.filter((a) => a.must))}  |  perhaps: ${f(l.filter((a) => !a.must))}`);
    }
    return 0;
  }
  if (cmd === 'needs') {
    if (id) must();
    const l = needs(R, all, id);
    console.log(l.length ? l.map((e, i) => `${String(i + 1).padStart(2)}. ${line(e)}`).join('\n') : 'Nothing: every area and object it uses is built.');
    return 0;
  }
  if (cmd === 'list') {
    for (const k in all) { const st = steps(R, all, k), at = st.findIndex((s) => s.errs.length); console.log(`${k.padEnd(20)} ${at < 0 ? 'ready' : `step ${at + 1} of ${st.length}: ${st[at].name}`}`); }
    for (const k in broken) console.log(`${k.padEnd(20)} can't be read: ${broken[k]}`);
    return 0;
  }
  if (cmd === 'test') {
    must();
    const lack = steps(R, all, id).filter((s) => s.k !== 'build' && s.errs.length);
    if (lack.length) { console.error(`"${id}" is not ready to test:\n` + lack.map((s) => `  ${s.name}: ${s.errs[0]}`).join('\n')); return 1; }
    // (in parts, side by side: each its own process)
    if (flag('part')) { console.log(JSON.stringify(build(R, all, id, +(flag('n') || 2), flag('part').split('/').map(Number)))); return 0; }
    const N = Math.max(1, Math.min(6, os.cpus().length >> 1)), run = promisify(execFile);
    const got = await Promise.all(Array.from({ length: N }, (_, i) => run(process.execPath, [fileURLToPath(import.meta.url), 'test', id, '--n', String(+(flag('n') || 2)), '--part', `${i}/${N}`], { maxBuffer: 1 << 26 }).then((o) => JSON.parse(o.stdout))));
    const r = { wrong: got.flatMap((g) => g.wrong), back: got.flatMap((g) => g.back), count: got.reduce((s, g) => s + g.count, 0), slow: Math.max(...got.map((g) => g.slow)) }, had = tested();
    if (!r.count) r.wrong.push('nothing was built: none of its sizes could be tried');
    if (r.back.length > r.count * 0.1) r.wrong.push(`${r.back.length} of ${r.count} could not be built`);
    console.log(`${r.count} built, the slowest ${(r.slow / 1000).toFixed(1)} s; ${r.back.length} became another kind${r.back.length ? ': ' + r.back.join(', ') : ''}`);
    if (r.wrong.length) { delete had[id]; console.log('FAIL\n  ' + r.wrong.slice(0, 20).join('\n  ')); } else { had[id] = stamp(R, all, id); console.log(`PASS  ${id}`); }
    fs.mkdirSync(path.dirname(PASSED), { recursive: true });
    fs.writeFileSync(PASSED, JSON.stringify(had, null, 1) + '\n');
    return r.wrong.length ? 1 : 0;
  }
  if (cmd === 'chunk') {
    const l = chunksOf(inApp()), n = +(argv.find((a) => /^\d+$/.test(a)) || 0);
    if (n > l.length) { console.error(`there are ${l.length} chunks`); return 1; }
    if (!argv.includes('--test')) { l.forEach((c, i) => { const size = i ? EACH : FIRST; if (!n || n === i + 1) console.log(`${i + 1}: ${c.length} of ${size}${c.length < size ? `, ${size - c.length} to go before it is tested as one` : ', full'}\n   ${c.join(', ')}`); }); return 0; }
    // (two types at a time, each in its own parts)
    const c = l[(n || l.length) - 1].slice(), run = promisify(execFile); let bad = 0;
    await Promise.all([0, 1].map(async () => { while (c.length) { const k = c.shift(); try { await run(process.execPath, [fileURLToPath(import.meta.url), 'test', k], { maxBuffer: 1 << 26 }); console.log(`PASS  ${k}`); } catch (e) { bad++; console.log(`FAIL  ${k}\n${e.stdout || e.message}`); } } }));
    return bad ? 1 : 0;
  }
  if (cmd === 'add') {
    must();
    const st = steps(R, all, id), left = st.filter((s) => s.errs.length);
    if (left.length) { console.error(`Refused: "${id}" is not finished.\n` + left.map((s) => `  ${s.name}: ${s.errs[0]}${s.errs.length > 1 ? ` (and ${s.errs.length - 1} more)` : ''}`).join('\n')); return 1; }
    const had = fs.existsSync(DEFS) ? JSON.parse(fs.readFileSync(DEFS, 'utf8').match(/venueDefs = (.*);\r?\n/)[1]) : {};
    had[id] = R.resolve(all[id], all);
    fs.writeFileSync(DEFS, `// Written by tools/venue.mjs add. Never edit it by hand: change venues/<id>.json and add it again.\n(function (g) { (g.MB = g.MB || {}).venueDefs = ${JSON.stringify(had)};\n})(typeof window !== 'undefined' ? window : globalThis);\n`);
    console.log(`"${id}" is in the app.`);
    return 0;
  }
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//   node')).map((l) => l.slice(5)).join('\n'));
  return cmd ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(process.argv.slice(2)); } catch (e) { console.error(process.env.STACK ? e.stack : e.message); process.exitCode = 1; }
}
