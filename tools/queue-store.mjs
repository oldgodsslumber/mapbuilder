// The queue of what to build next: one file, queue/queue.json, changed by the page (catalog.bat) and by
// tools/queue.mjs alike. Every change is one small step made on the file as it is that moment, under a lock,
// so the two never write over each other. The folder keeps itself out of git (its own .gitignore: the
// project is public, the notes are not) and keeps the last 40 versions in queue/old.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KINDS } from '../catalog/import.mjs';

export const DIR = process.env.CATALOG_QUEUE || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'queue');
export const PICS = path.join(DIR, 'pics');
export const STATES = ['idea', 'ready', 'working', 'look', 'done'];
const FILE = path.join(DIR, 'queue.json'), OLD = path.join(DIR, 'old'), LOCK = path.join(DIR, 'lock');
const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const ready = () => { for (const d of [DIR, PICS, OLD]) fs.mkdirSync(d, { recursive: true }); const g = path.join(DIR, '.gitignore'); if (!fs.existsSync(g)) fs.writeFileSync(g, '*\n'); };
export const load = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { rev: 0, next: 1, items: [] });
const locked = (fn) => {
  ready();
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(LOCK); break; } catch (e) {
      if (e.code !== 'EEXIST' && e.code !== 'EPERM') throw e;
      try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 10000) { fs.rmdirSync(LOCK); continue; } } catch { continue; } // (left by one that was stopped)
      if (i > 200) throw new Error('the queue is busy'); nap(25);
    }
  }
  try { return fn(); } finally { try { fs.rmdirSync(LOCK); } catch { /* gone already */ } }
};
// a file put in another's place (Windows: tried again while another reads it)
export const swap = (from, to) => { for (let i = 0; ; i++) { try { fs.renameSync(from, to); return; } catch (e) { if (i > 40) throw e; nap(25); } } };
const save = (q) => {
  if (fs.existsSync(FILE)) { fs.copyFileSync(FILE, path.join(OLD, String(q.rev).padStart(7, '0') + '.json')); const l = fs.readdirSync(OLD).sort(); for (const f of l.slice(0, Math.max(0, l.length - 40))) fs.unlinkSync(path.join(OLD, f)); }
  q.rev++; const tmp = FILE + '.new'; fs.writeFileSync(tmp, JSON.stringify(q, null, 1));
  swap(tmp, FILE);
};
const text = (v, most, what) => { if (typeof v !== 'string') throw new Error(`${what} must be text`); return v.trim().slice(0, most); };
const CLEAN = {
  title: (v) => { const t = text(v, 200, 'title'); if (!t) throw new Error('it needs a name'); return t; }, notes: (v) => text(v, 20000, 'notes'),
  kind: (v) => { if (!KINDS.includes(v)) throw new Error('no kind ' + v); return v; }, state: (v) => { if (!STATES.includes(v)) throw new Error('no state ' + v); return v; },
  regions: (v) => { if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || x.length > 60)) throw new Error('regions must be a list'); return [...new Set(v)]; },
  auto: (v) => !!v, about: (v) => (v == null ? null : text(v, 120, 'about')),
};
export const picName = (n) => typeof n === 'string' && /^[\w-]{1,80}\.(png|jpg|webp)$/.test(n);
const OPS = {
  add(q, o) {
    const l = (o.items || [o.item]).map((x) => {
      const it = { id: q.next++, title: '', notes: '', kind: 'Other', regions: [], state: 'idea', auto: false, about: null, talk: [], pics: [], made: new Date().toISOString() };
      for (const k in CLEAN) if (x[k] !== undefined) it[k] = CLEAN[k](x[k]);
      CLEAN.title(it.title); return it;
    });
    if (o.first) q.items.unshift(...l); else q.items.push(...l); return l.map((x) => x.id);
  },
  set(q, o) { const it = find(q, o.id); for (const k in o.to) { if (!CLEAN[k]) throw new Error('cannot change ' + k); it[k] = CLEAN[k](o.to[k]); } it.changed = new Date().toISOString(); return it.id; },
  many(q, o) { for (const id of o.ids) OPS.set(q, { id, to: o.to }); return o.ids; },
  // before: the id it goes in front of, or null for the end
  move(q, o) { const it = find(q, o.id); q.items.splice(q.items.indexOf(it), 1); const at = o.before == null ? q.items.length : q.items.indexOf(find(q, o.before)); q.items.splice(at, 0, it); return it.id; },
  say(q, o) { const it = find(q, o.id), pics = o.pics || []; if (!pics.every(picName)) throw new Error('not a picture'); const t = text(o.text || '', 20000, 'comment'); if (!t && !pics.length) throw new Error('nothing to say'); it.talk.push({ by: o.by === 'claude' ? 'claude' : 'you', text: t, pics, at: new Date().toISOString() }); if (o.state) it.state = CLEAN.state(o.state); it.changed = new Date().toISOString(); return it.id; },
  pic(q, o) { const it = find(q, o.id); if (!picName(o.name)) throw new Error('not a picture'); it.pics.push(o.name); return it.id; },
  remove(q, o) { const ids = o.ids || [o.id]; for (const id of ids) find(q, id); q.items = q.items.filter((x) => !ids.includes(x.id)); return ids; },
  // the next one to work on: the first that is Ready, now Working
  take(q) { const it = q.items.find((x) => x.state === 'ready'); if (it) { it.state = 'working'; it.changed = new Date().toISOString(); } return it ? it.id : null; },
};
const find = (q, id) => { const it = q.items.find((x) => x.id === id); if (!it) throw new Error('no item ' + id); return it; };
export const change = (op) => locked(() => { if (!op || !Object.hasOwn(OPS, op.do)) throw new Error('no such change'); const q = load(), got = OPS[op.do](q, op); if (op.do !== 'take' || got) save(q); return { q, got }; });
export const addPic = (buf, ext) => { ready(); if (!['png', 'jpg', 'webp'].includes(ext)) throw new Error('not a picture'); const n = `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}.${ext}`; fs.writeFileSync(path.join(PICS, n), buf); return n; };
