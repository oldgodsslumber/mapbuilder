// No English on a sign in Japan. Every family of the catalog is built as it stands there (spec.jp), many rolls of each,
// and what its letters say is listened to (js/furnish-prints.js F.sayHere, F.heard). It fails where
//   - a word had no line in the dictionary there (it was spelled out by its sound: give it its own Japanese),
//   - English is still said, or a letter of a sign has no strokes to be drawn with,
//   - a family draws letters of its own (F.letter) without asking what is said there,
//   - a room, a flat, a civic building's rooms or a yard in Japan would stand without being told so.
//   node tests/japan-signs.mjs [--rolls N] [--shard k/n] [family ...]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.resolve(HERE, '..'), args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), ROLLS = +(opt('--rolls') || 24), [k, n] = (opt('--shard') || '0/1').split('/').map(Number);
const want = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
const ctx = { console, Math, JSON, Object, Array, Set, Map, Float32Array, Int16Array, Uint16Array, Uint8Array, Uint32Array, Int32Array };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of JSON.parse(fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8').match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'))) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const F = ctx.MB.furnish, bad = new Map(), fail = (what, fam) => { if (!bad.has(what)) bad.set(what, new Set()); bad.get(what).add(fam); };
// (the few things written in Latin letters there too)
const LATIN = /^(PS|KG|MM|CM|ML|PSI|PH|ATM|CD|DVD|TV|LED|OK|AM|PM)$/;
let cur = '', heard = 0;
F.heard = (t, q, gone) => {
  heard++;
  for (const w of gone || []) fail(`no Japanese for ${w} (in "${t}")`, cur);
  for (const w of q.match(/[A-Za-z]{2,}/g) || []) if (!LATIN.test(w)) fail(`still English: "${q}"`, cur);
  for (const c of q) if (c !== ' ' && !F.letter(c) && !t.includes(c)) fail(`no letter for ${c} (in "${q}", from "${t}")`, cur);
};
const fams = (want.length ? want : F.list).filter((f, i) => i % n === k), t0 = Date.now();
for (const f of fams) { cur = f; for (let i = 0; i < ROLLS; i++) { try { F.build(Object.assign(F.roll(f, 5000 + i * 37), { jp: 1 }), 0); } catch (e) { fail('would not build: ' + e.message.slice(0, 90), f); break; } } }

// every text in the code, whether a roll came upon it or not: a string all in capitals is taken for a sign's, a list of them
// by its commas and bars; asked as a piece would ask it. (NOT: strings that are no sign's)
if (!k && !want.length) {
  const NOT = /^(AIUEO|AEIOU|KS|KW|II|UU|KM|[A-Z]*[0-9][A-Z0-9]*[A-Z0-9]{3,}|TRLFSMNHBCYX|TRLFSMX|NHBCY|TRFM|TXH|LRFYB|FSY|BT)$/;
  vm.runInContext('MB.furnish.JP = true', ctx);
  for (const f of fs.readdirSync(path.join(APP, 'js')).filter((q) => /^furnish.*\.js$/.test(q) && !/worker|furnish-signs/.test(q))) {
    cur = f; for (const l of fs.readFileSync(path.join(APP, 'js', f), 'utf8').split('\n')) if (!/^\s*\/\//.test(l) && !/=[ァ-ヶ]/.test(l)) for (const m of l.matchAll(/(['`"])([A-Z0-9][A-Z0-9 &.,?!:|-]*[A-Z?.0-9])\1/g)) if (!/^, ?['"`][^'"`]*[\u3041-\u30ff\u4e00-\u9fff]/.test(l.slice(m.index + m[0].length))) /* (its own Japanese stands beside it) */ for (const t of m[2].split(/[|,]/)) if (/[A-Z]{2}/.test(t) && !NOT.test(t)) F.sayHere(t);
  }
  vm.runInContext('MB.furnish.JP = false', ctx);
}

// what is printed on packages, bottles and toiletries: every name has its Japanese, and a shelf in Japan takes that sheet
if (!k && !want.length) {
  const pairs = (l) => (typeof l[0] === 'string' ? [l] : l.flatMap(pairs)); // (every list there is, however deep: a new one is looked at by itself)
  cur = 'packages';
  for (const [t, j] of Object.values(F.screens.NAMES).flat(2).length ? Object.values(F.screens.NAMES).flatMap(pairs) : [['no names at all', '']]) if (!j || /[A-Za-z]{2,}/.test(j)) fail(`no Japanese for the package name ${t}`, cur);
  for (const f of ['shelving', 'cooler', 'counter', 'vending', 'bookcase', 'gameshelf', 'gamecase', 'gamefix', 'cardfix', 'comicfix', 'magicfix', 'shopwall']) for (let i = 0; i < 12; i++) { const m = F.build(Object.assign(F.roll(f, 100 + i * 37), { jp: 1 }), 0).mesh; if ([...m.mats].some((q) => /^print\.(care|drinks|home|games|shop)$/.test(q)) || (f !== 'vending' && [...m.mats].includes('print.panels'))) fail('packages with English names in Japan', f); }
}

// the code itself: letters taken one at a time must be those of what is said there; every way a piece reaches the map tells it
if (!k && !want.length) {
  for (const f of fs.readdirSync(path.join(APP, 'js')).filter((q) => /^furnish.*\.js$/.test(q) && q !== 'furnish-prints.js')) fs.readFileSync(path.join(APP, 'js', f), 'utf8').split('\n').forEach((l, i) => { if (/F\.letter\(/.test(l) && !/sayHere\(/.test(l)) fail('letters drawn without F.sayHere', `${f}:${i + 1}`); });
  const has = (f, re, what) => { if (!re.test(fs.readFileSync(path.join(APP, 'js', f), 'utf8'))) fail(what, f); };
  // (and a flag there is Japan's)
  has('furnish-school.js', /!own && F\.JP\) sun\(\)/, 'a classroom flag no longer follows its country'); has('furnish-police.js', /!i && F\.JP && hi/, 'the pair of flags no longer follows its country');
  has('interiors.js', /isJP\(room\)[^\n]*jp = 1|jp = 1[^\n]*isJP/, 'a room no longer tells its pieces they are in Japan');
  has('interiors-live.js', /saidIn\(/, 'flats no longer tell their pieces they are in Japan'); has('inside-live.js', /saidIn\(/, 'civic buildings no longer tell their pieces they are in Japan'); has('works-live.js', /saidIn\(/, 'yards no longer tell their pieces they are in Japan');
}
console.log(`${fams.length} families, ${ROLLS} rolls of each, ${heard} words heard, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
for (const [w, l] of [...bad].sort()) console.log(`  ${w}  [${[...l].slice(0, 4).join(', ')}]`);
console.log(bad.size ? `japan-signs: ${bad.size} FAILED` : 'japan-signs: ALL PASSED'); process.exitCode = bad.size ? 1 : 0;
