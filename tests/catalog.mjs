// The catalog and the queue (catalog.bat, tools/catalog-server.mjs, catalog/): the counts read from the code, a
// pasted list, the queue's steps from the page and from tools/queue.mjs at once, and who may write to it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { chromePath, APP, PORT } from './harness.mjs';
import { parse, match, kindOf } from '../catalog/import.mjs';

let bad = 0; const ok = (what, good, more = '') => { if (!good) bad++; console.log(`${good ? 'PASS' : 'FAIL'}  ${what}${good || !more ? '' : '  -- ' + more}`); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mb-queue-')), edits = path.join(dir, 'catalog-edits.js'), env = { ...process.env, CATALOG_QUEUE: dir, CATALOG_EDITS: edits, PORT: String(PORT) }, U = `http://localhost:${PORT}`;
const tool = (...a) => execFileSync(process.execPath, [path.join(APP, 'tools/queue.mjs'), ...a], { env }).toString();

fs.writeFileSync(edits, fs.readFileSync(path.join(APP, 'js/catalog-edits.js'), 'utf8').replace(/catalogEdits = .*;/, 'catalogEdits = {"now":0,"books":[null]};'));
// ---- the list reader
const have = [{ id: 'a', label: 'Bookstore', also: ['USED BOOKS'] }, { id: 'b', label: 'Tattoo parlor', also: [] }, { id: 'c', label: 'Hospital', also: [], outside: true }];
const l = parse('Commercial\n- tattoo parlor\n- Guitar store - practice rooms\n   a wall of guitars\n- [x] Bookshop\n\nIndustrial:\nBottling plant\nWidgets\n\nAuto: tires, body shop, muffler shop\nlaser tag, escape room, go karts\n1. Hospital\n2) Guitar store', have);
const by = (t) => l.find((x) => x.title === t);
ok('each line, and each of a row of commas, is an item', l.length === 13, String(l.length)); ok('what we have is named', by('Tattoo parlor').match.sure && by('Bookshop').match.id === 'a');
ok('a ticked one is done', by('Bookshop').done); ok('a note after a dash and under a bullet is kept', /practice rooms\na wall of guitars/.test(by('Guitar store').notes), by('Guitar store').notes);
ok('its heading gives a kind where its words do not', by('Widgets').kind === 'Industrial', by('Widgets').kind); ok('an outside with no rooms is not one we have', by('Hospital').match.outside); ok('the second of two is marked', l[l.length - 1].twice && !by('Guitar store').twice);
ok('kinds', kindOf('Escape room') === 'Fun' && kindOf('Pet store') === 'Shop' && kindOf('Dentist') === 'Health' && kindOf('Courthouse') === 'Civic'); ok('a different thing is not matched', !match('Motorbike shop', have));

// ---- the server
const server = spawn(process.execPath, [path.join(APP, 'tools/catalog-server.mjs')], { cwd: APP, env, stdio: 'ignore' });
let browser;
try {
  for (let i = 0; i < 100; i++) { if (await fetch(U + '/api/hello').then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 100)); }
  const raw = (o, body) => new Promise((done) => { const q = http.request({ host: '127.0.0.1', port: PORT, ...o }, (r) => { r.resume(); done(r.statusCode); }); q.end(body); });
  const op = JSON.stringify({ do: 'add', item: { title: 'x' } });
  ok('another site cannot write', (await raw({ method: 'POST', path: '/api/queue', headers: { Host: `localhost:${PORT}`, Origin: 'http://evil.example' } }, op)) === 403 && (await raw({ method: 'POST', path: '/api/queue', headers: { Host: `localhost:${PORT}` } }, op)) === 403);
  ok('nor read, under another name', (await raw({ path: '/api/queue', headers: { Host: 'evil.example' } })) === 403); ok('no way out of the folder', [403, 404].includes(await raw({ path: '/..%2f..%2f..%2fWindows%2fwin.ini', headers: { Host: `localhost:${PORT}` } })) && (await raw({ path: '/.git/config', headers: { Host: `localhost:${PORT}` } })) === 403 && (await raw({ path: '/pics/..%2fqueue.json', headers: { Host: `localhost:${PORT}` } })) === 404);

  // ---- the counts are the code's
  const x = await (await fetch(U + '/api/index')).json(), defs = JSON.parse(fs.readFileSync(path.join(APP, 'js/venue-defs.js'), 'utf8').match(/venueDefs = (.*);\r?\n/)[1]);
  ok('every place, area and piece is counted', x.places.length === Object.keys(defs).length && x.areas.length > 600 && x.pieces.length > 900, JSON.stringify(x.counts));
  ok('every place with a street door has odds, or is one a building names', x.places.filter((p) => !p.inner && !p.works).every((p) => p.was || x.odds[p.trade] && x.odds[p.trade].some((q) => q.place === p.id)), x.places.filter((p) => !p.inner && !p.works && !p.was && !(x.odds[p.trade] || []).some((q) => q.place === p.id)).map((p) => p.id).join(' '));
  ok('every pack fills its shopping streets', x.packs.every((p) => Object.keys(x.fills[p.id] || {}).some((z) => /^commercial/.test(z)))); ok('nothing used is missing', x.places.every((p) => p.areas.every((a) => x.areas.some((q) => q.id === 'inside:' + a.type))));

  // ---- the page
  browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: (process.env.MB_CHROME_ARGS || '--enable-unsafe-swiftshader').split(' '), defaultViewport: { width: 1500, height: 900 } });
  const p = await browser.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  await p.goto(U + '/catalog/'); await p.waitForFunction('window.catalogReady', { timeout: 30000 }).catch(async (e) => { throw new Error('the page did not start: ' + errs.join(' | ') + (await p.evaluate(() => document.querySelector('#main').textContent.slice(0, 300)))); });
  const click = (sel, t) => p.evaluate((s, q) => { const e = [...document.querySelectorAll(s)].find((b) => b.textContent.trim().startsWith(q)); if (!e) throw new Error('no ' + q); e.click(); }, sel, t), items = () => JSON.parse(fs.readFileSync(path.join(dir, 'queue.json'), 'utf8')).items, until = async (f) => { /* (long enough for a busy machine: each save has the server count the whole code again) */ for (let i = 0; i < 600; i++) { try { if (await f()) return true; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); } return false; };
  const shot = async (n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
  await click('button', 'Paste a list'); await p.type('dialog textarea', 'Shops\n- Bookstore\n- Guitar store - practice rooms\n- Vape shop\n- Comic book shop'); await click('dialog button', 'Read it'); await shot('paste');
  await click('dialog button', 'Add the ticked'); ok('a pasted list goes on, without what we have', await until(() => items().length === 3), JSON.stringify(items().map((i) => i.title)));
  await until(() => p.$('.item'));
  await click('.item', '⠿Vape shop'); await click('.side button', 'Move to the top'); ok('it moves to the top', await until(() => items()[0].title === 'Vape shop'));
  await p.select('.side select[aria-label=State]', 'ready'); ok('it is Ready', await until(() => items()[0].state === 'ready'));
  // half a comment typed while Claude writes: neither is lost
  await p.type('.side textarea[aria-label=Comment]', 'Needs a neon'); const id = items()[0].id; ok('Claude takes the first Ready one', /Vape shop/.test(tool('take')) && items()[0].state === 'working');
  const png = path.join(dir, 't.png'); fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); tool('say', String(id), 'Here is the plan.', png, '--state', 'look');
  ok('the plan comes up on the open page', await until(() => p.evaluate(() => /Here is the plan/.test(document.querySelector('.side').textContent) && document.querySelector('.side .pics img').naturalWidth === 1))); await shot('look');
  ok('what was being typed is still there, and the cursor in it', await p.evaluate(() => document.activeElement.value === 'Needs a neon')); await p.keyboard.type(' sign'); await click('.side button', 'Looks good');
  ok('an approval sends it back Ready with the words', await until(() => { const i = items()[0]; return i.state === 'ready' && i.talk.length === 2 && i.talk[1].text === 'Approved, go ahead. Needs a neon sign'; }), JSON.stringify(items()[0].talk));
  // both write at once
  const n = items().length; await Promise.all([...Array(6)].map((_, i) => new Promise((done) => spawn(process.execPath, [path.join(APP, 'tools/queue.mjs'), 'add', 'Tool ' + i], { env, stdio: 'ignore' }).on('close', done))).concat([...Array(6)].map((_, i) => p.evaluate((i) => fetch('/api/queue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'add', item: { title: 'Page ' + i } }) }).then((r) => r.status), i))));
  ok('nothing is lost when both write at once', items().length === n + 12 && new Set(items().map((i) => i.id)).size === n + 12, String(items().length)); ok('the notes stay out of git', fs.readFileSync(path.join(dir, '.gitignore'), 'utf8').trim() === '*');
  // ---- in 3D: a place, an area, a piece
  await p.evaluate(() => (location.hash = 'have')); await until(() => p.$('.card')); const told = async () => { const good = await until(() => p.evaluate(() => { const t = document.getElementById('told'); return t && t.textContent && !/Building|Loading|could not/.test(document.querySelector('#three .msg').textContent); })); return good ? p.evaluate(() => document.getElementById('told').textContent) : p.evaluate(() => 'FAILED ' + (document.querySelector('#three .msg') || {}).textContent); };
  await click('.card', 'Bookstore'); let t = await told(); if (/FAILED (Load|Build)/.test(t)) t = await told(); ok('a place is built and shown', /areas, \d+ pieces/.test(t), t); ok('and how often it comes up', await p.evaluate(() => /How often/.test(document.querySelector('.side').textContent)));
  await click('.side .chip', 'Checkout'); await until(() => p.evaluate(() => /^Checkout/.test(document.querySelector('.side h2').textContent))); t = await told(); ok('an area is shown in a place that has it', / in a .* ft$/.test(t), t);
  await p.evaluate(() => [...document.querySelectorAll('.states button')].find((b) => /^Furniture/.test(b.textContent)).click()); await click('.card', 'Bar stool'); t = await told(); ok('a piece is shown', /^Look 1 of/.test(t), t); await click('.side button', 'Roll another'); ok('and its next look', await until(() => p.evaluate(() => /^Look 2 of/.test(document.getElementById('told').textContent))));
  await click('.side button', 'Add to queue'); ok('it goes on the queue from there', await until(() => items().some((i) => i.about === 'pieces|bar stool')));
  for (const h of ['regions', 'names']) { await p.evaluate((q) => (location.hash = q), h); ok(`${h} are shown`, await until(() => p.evaluate(() => document.querySelectorAll('tbody tr').length > 15))); }
  // ---- a chance and a name changed: saved as a new book, the one before kept
  const E = () => JSON.parse(fs.readFileSync(edits, 'utf8').match(/catalogEdits = (.*);\r?\n/)[1]), cell = '[aria-label^="Art supply store, Coastal New England"]';
  const setCell = async (v) => { await p.evaluate(() => (location.hash = 'regions')); await until(() => p.$(cell)); await p.click('button' + cell); await p.keyboard.type(v); await p.keyboard.press('Enter'); await click('button', 'Save changes'); };
  await setCell('20'); ok('a chance is saved', await until(() => E().now === 1 && E().books[1].odds.shop.nautical['place:art-supply'] > 0), JSON.stringify(E())); ok('and comes out as typed', await until(() => p.evaluate((c) => document.querySelector('button' + c).textContent === '20', cell)));
  await p.evaluate(() => (location.hash = 'names')); await until(() => p.$('#nfind')); await p.type('#nfind', 'BAIT'); await p.click('button[aria-label="Edit the words of Bait and tackle shop"]'); await p.keyboard.type(', worm world'); await p.keyboard.press('Enter'); await click('button', 'Save changes');
  ok('a word is saved, the first book as it was', await until(() => E().now === 2 && E().books[2].names.words['place:bait-shop'].includes('WORM WORLD') && !E().books[1].names && E().books[2].odds.shop), JSON.stringify(E()));
  await setCell(' '); ok('emptied, it is the usual chance again', await until(() => E().now === 3 && !E().books[3].odds && E().books[1].odds.shop), JSON.stringify(E()));
  ok('a bad word is refused', await p.evaluate(() => fetch('/api/edits', { method: 'POST', body: JSON.stringify({ names: { owners: ['<b>'] } }) }).then((r) => r.status)) === 400);
  ok('no error on the page', !errs.length, errs.join(' | '));
} catch (e) { ok('it runs to the end', false, e.stack); } finally { if (browser) await browser.close(); server.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
