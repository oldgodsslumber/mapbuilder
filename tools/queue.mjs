// The queue from the command line (Claude's side of catalog.bat).
//   node tools/queue.mjs list [idea|ready|working|look|done]    what is on it, in order
//   node tools/queue.mjs show 12                     one item: its notes, pictures and everything said
//   node tools/queue.mjs take                        the first Ready one, now Working
//   node tools/queue.mjs say 12 "text" [pic.png ..] [--state look]    a plan or pictures for the user to see
//   node tools/queue.mjs state 12 done
//   node tools/queue.mjs add "Title" [--kind Civic] [--notes "…"] [--regions id,id] [--state ready] [--first]
//   node tools/queue.mjs import list.txt [--add]     a pasted list: what it reads as; --add puts it on
// An item whose `auto` is on may be finished without the user's look. Nothing is pushed without their word.
import fs from 'node:fs';
import path from 'node:path';
import { load, change, addPic, PICS } from './queue-store.mjs';
import { parse } from '../catalog/import.mjs';
const a = process.argv.slice(2), cmd = a.shift(), opt = {}, rest = [];
while (a.length) { const x = a.shift(); if (x === '--add' || x === '--first') opt[x.slice(2)] = true; else if (x.startsWith('--')) opt[x.slice(2)] = a.shift(); else rest.push(x); }
const line = (it) => `${String(it.id).padStart(4)}  ${it.state.padEnd(8)}${it.auto ? 'auto ' : '     '}${it.kind.padEnd(15)} ${it.title}${it.regions.length ? '  [' + it.regions.join(', ') + ']' : ''}${it.talk.length ? `  (${it.talk.length} said, last by ${it.talk[it.talk.length - 1].by})` : ''}`;
const show = (q, id) => { const it = q.items.find((x) => x.id === +id); if (!it) throw new Error('no item ' + id); console.log(line(it)); if (it.about) console.log('about: ' + it.about); if (it.notes) console.log('\n' + it.notes); for (const p of it.pics) console.log('picture: ' + path.join(PICS, p)); for (const t of it.talk) { console.log(`\n${t.by}, ${t.at.slice(0, 16)}: ${t.text}`); for (const p of t.pics) console.log('  picture: ' + path.join(PICS, p)); } };
try {
  if (cmd === 'list') for (const it of load().items) { if (!rest[0] || it.state === rest[0]) console.log(line(it)); }
  else if (cmd === 'show') show(load(), rest[0]);
  else if (cmd === 'take') { const r = change({ do: 'take' }); if (r.got) show(r.q, r.got); else console.log('Nothing is Ready.'); }
  else if (cmd === 'say') { const pics = rest.slice(2).map((f) => addPic(fs.readFileSync(f), path.extname(f).slice(1).toLowerCase().replace('jpeg', 'jpg'))); change({ do: 'say', id: +rest[0], by: 'claude', text: rest[1], pics, state: opt.state }); show(load(), rest[0]); }
  else if (cmd === 'state') { change({ do: 'set', id: +rest[0], to: { state: rest[1] } }); show(load(), rest[0]); }
  else if (cmd === 'add') { const r = change({ do: 'add', first: opt.first, item: { title: rest[0], notes: opt.notes || '', kind: opt.kind || 'Other', regions: opt.regions ? opt.regions.split(',') : [], state: opt.state || 'idea' } }); show(r.q, r.got[0]); }
  else if (cmd === 'import') {
    const { build, have } = await import('./catalog-index.mjs'), q = load(), l = parse(fs.readFileSync(rest[0], 'utf8'), have(build()), q.items.map((x) => x.title));
    for (const x of l) console.log(`${x.done ? 'x' : x.twice ? '=' : x.match && x.match.sure && !x.match.outside ? '!' : ' '} ${x.kind.padEnd(15)} ${x.title}${x.notes ? '  -- ' + x.notes.replace(/\n/g, ' / ') : ''}${x.match ? `   <- ${x.match.outside ? 'outside only' : 'have'}: ${x.match.label}${x.match.sure ? '' : ' (maybe)'}` : ''}${x.twice ? '   <- twice' : ''}`);
    if (opt.add) { const put = l.filter((x) => !x.done && !x.twice && !(x.match && x.match.sure && !x.match.outside)); change({ do: 'add', items: put.map((x) => ({ title: x.title, notes: x.notes, kind: x.kind })) }); console.log(`${put.length} of ${l.length} added.`); }
  } else console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n'));
} catch (e) { console.error(e.message); process.exitCode = 1; }
