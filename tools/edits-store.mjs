// The changes made on the catalog's page to the odds and the shop names: js/catalog-edits.js, which the game
// loads. A save never changes a book that is there (buildings stand that were built with it): it adds the next.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { swap } from './queue-store.mjs';
export const FILE = process.env.CATALOG_EDITS || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'catalog-edits.js');
const LINE = /catalogEdits = (.*);(\r?\n)/;
export const load = () => JSON.parse(fs.readFileSync(FILE, 'utf8').match(LINE)[1]);
// a sign's words: capitals, short, one of each
const words = (l, what, least) => {
  if (!Array.isArray(l)) throw new Error(`${what}: not a list`);
  const out = [...new Set(l.map((w) => { if (typeof w !== 'string') throw new Error(`${what}: not a word`); return w.trim().replace(/\s+/g, ' ').replace(/’/g, "'").toUpperCase(); }).filter(Boolean))];
  for (const w of out) if (w.length > 28 || !/^[\p{L}\p{N} &'.,!-]+$/u.test(w)) throw new Error(`"${w}" will not fit on a sign`);
  if (out.length < least) throw new Error(`${what}: at least ${least === 1 ? 'one is' : least + ' are'} needed`); return out;
};
// e: {odds: {trade: {look: {kind: weight}}}, names: {owners, plain, words: {trade or place:id: [..]}, never: [..]}}, the whole
// of what differs from the code; x: the counts (tools/catalog-index.mjs), to hold it against. Back: the book's number.
export function save(e, x) {
  const odds = {}, names = {};
  for (const [t, looks] of Object.entries(e.odds || {})) for (const [l, kinds] of Object.entries(looks)) for (const [k, w] of Object.entries(kinds)) {
    if (!Object.hasOwn(x.odds, t) || !Object.hasOwn(x.looks, l) || !x.odds[t].some((q) => q.kind === k)) throw new Error(`no such odds: ${t}, ${l}, ${k}`);
    if (typeof w !== 'number' || !(w >= 0 && w <= 1e6)) throw new Error('a chance must be a number, 0 or more'); ((odds[t] = odds[t] || {})[l] = odds[t][l] || {})[k] = +w.toFixed(4);
  }
  for (const t in odds) for (const l in odds[t]) { const had = x.odds[t].reduce((s, q) => s + q.w[l], 0), sum = x.odds[t].reduce((s, q) => s + (odds[t][l][q.kind] != null ? odds[t][l][q.kind] : q.was && q.was[l] != null ? q.was[l] : q.w[l]), 0); if (had > 0 && !(sum > 0)) throw new Error('something must be able to come up in every region'); }
  const n = e.names || {}; if (n.owners) names.owners = words(n.owners, 'Owners', 4); if (n.plain) names.plain = words(n.plain, 'First words', 4); if (n.never && n.never.length) names.never = words(n.never, 'Never used', 0);
  for (const [k, l] of Object.entries(n.words || {})) { if (!(k.startsWith('place:') ? x.places.some((p) => 'place:' + p.id === k) : Object.hasOwn(x.names.words, k))) throw new Error('no such trade: ' + k); (names.words = names.words || {})[k] = words(l, k.replace('place:', ''), 1); }
  const all = load(), book = {}; if (Object.keys(odds).length) book.odds = odds; if (Object.keys(names).length) book.names = names;
  if (JSON.stringify(all.books[all.now] || {}) === JSON.stringify(book)) return all.now;
  // (the same as one there was, as after an undo: that one again)
  const same = all.books.findIndex((b) => JSON.stringify(b || {}) === JSON.stringify(book)); all.now = same >= 0 ? same : all.books.push(book) - 1;
  const text = fs.readFileSync(FILE, 'utf8').replace(LINE, (_, __, nl) => `catalogEdits = ${JSON.stringify(all)};${nl}`), tmp = FILE + '.new'; fs.writeFileSync(tmp, text); swap(tmp, FILE); return all.now;
}
