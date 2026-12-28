// The local server's part of "Unity 18 export" (js/unity-export.js): takes a packed section, runs Unity on it
// out of sight, and puts the bundle in the folder set for them.
//   GET  /unity18/status         {ready, why, out, job: {name, state: 'building'|'done'|'failed'|'stopped', lines, file, ...} or null}
//   POST /unity18/build?name=x   the pack as the body
//   POST /unity18/cancel
// Only the app's own page may ask: the Host must be this server's own, the Origin (sent with every
// POST) the same, and a header no other site can add is needed. Nothing sent is ever run or used as a path.
import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { write as portShaders } from './port-shaders.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.join(here, 'project'), CONFIG = process.env.MB_UNITY18_CONFIG || path.join(here, 'unity18.local.json'), WORK = path.join(path.dirname(CONFIG), 'work'); // (beside the settings: a test's own never touches a build going on)
const MAX = 1.5e9, LIMIT = 45 * 60000; // bytes a pack may be; ms Unity may take
export const VERSION = '2018.1.9f1'; // a bundle loads only in an app that runs on the same Unity

// {unity, out}: unity18.local.json's (unity: by default where Unity installs itself; out: the folder bundles go in)
export function config() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(CONFIG, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { /* not set up */ }
  const unity = c.unity || 'C:/Program Files/Unity/Editor/Unity.exe', out = c.out || '';
  const why = !fs.existsSync(unity) ? `Unity ${VERSION} was not found (${unity}).` : !out ? 'The folder for finished bundles is not set: put it in tools/unity18/unity18.local.json as "out".' : !fs.existsSync(path.dirname(out)) ? `There is no folder ${path.dirname(out)}.` : null;
  return { unity, out, args: Array.isArray(c.args) ? c.args : [], why };
}
// a file name out of whatever was typed
export const safe = (s) => String(s || '').normalize('NFKD').replace(/[^A-Za-z0-9 _-]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim() || 'section';

let job = null;
const view = (j) => j && { name: j.name, state: j.state, lines: j.lines, error: j.error, file: j.file, bytes: j.bytes, note: j.note, seconds: Math.round(((j.end || Date.now()) - j.start) / 1000) };
const readLines = (f) => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean); } catch (e) { return []; } };

function put(from, to) { // (in one move, so nothing ever loads half a file)
  const part = to + '.part';
  fs.copyFileSync(from, part);
  try { fs.rmSync(to, { force: true }); fs.renameSync(part, to); } catch (e) { fs.rmSync(part, { force: true }); throw e; }
}
function deliver(j, dir) {
  const out = path.join(j.dir, 'out');
  fs.mkdirSync(dir, { recursive: true });
  for (let k = 1; k < 100; k++) {
    const name = k === 1 ? j.name : j.name + '-' + k, dst = path.join(dir, name + '.assetbundle');
    if (k > 1 && fs.existsSync(dst)) continue; // (another export's, or an earlier spare)
    try { put(path.join(out, j.name + '.assetbundle'), dst); } catch (e) { if (['EBUSY', 'EPERM', 'EACCES'].includes(e.code)) { j.note = 'Another program has the old one open, so this one was saved under a new name.'; continue; } throw e; }
    const jpg = path.join(out, j.name + '.jpg');
    if (fs.existsSync(jpg)) fs.copyFileSync(jpg, path.join(dir, name + '.jpg'));
    fs.copyFileSync(path.join(here, '..', '..', 'CREDITS.md'), path.join(dir, 'credits.txt'));
    j.file = path.join(path.basename(dir), path.basename(dst)); j.bytes = fs.statSync(dst).size;
    return;
  }
  throw new Error('no free name for ' + j.name);
}
function run(j, cfg) {
  const out = path.join(j.dir, 'out'), prog = path.join(j.dir, 'progress.txt'), log = path.join(WORK, 'unity.log');
  fs.mkdirSync(out, { recursive: true });
  const p = (j.proc = spawn(cfg.unity, [...cfg.args, '-batchmode', '-quit', '-projectPath', PROJECT, '-executeMethod', 'BuildSection.Run', '-logFile', log, '-mbPack', path.join(j.dir, 'pack.mbup'), '-mbOut', out, '-mbName', j.name, '-mbProgress', prog], { stdio: 'ignore', windowsHide: true }));
  const tick = setInterval(() => { j.lines = readLines(prog); }, 500), late = setTimeout(() => stop(j, 'Unity took too long.'), LIMIT);
  let over = false;
  const end = (err) => {
    if (over) return;
    over = true;
    clearInterval(tick); clearTimeout(late);
    j.lines = readLines(prog); j.proc = null;
    try {
      const bad = j.lines.find((l) => l.startsWith('ERROR '));
      if (j.stopped) { j.state = 'stopped'; j.error = j.stopped === true ? null : j.stopped; } else {
        if (err) throw new Error(err);
        if (bad) throw new Error(bad.slice(6));
        if (!j.lines.includes('DONE')) throw new Error('Unity stopped early. Its log: ' + log);
        deliver(j, cfg.out);
        j.state = 'done';
      }
    } catch (e) { j.state = 'failed'; j.error = e.message; }
    j.end = Date.now();
    try { fs.rmSync(j.dir, { recursive: true, force: true }); } catch (e) { /* left for the next build */ }
  };
  p.on('error', (e) => end('Unity could not be started: ' + e.message));
  p.on('close', () => end());
}
// (Unity and the helpers it starts: this job's own, by its process id)
function stop(j, why) {
  j.stopped = why || true;
  if (!j.proc) return;
  if (process.platform === 'win32') execFile('taskkill', ['/PID', String(j.proc.pid), '/T', '/F'], () => {}); else j.proc.kill();
}

const hosts = (port) => ['localhost:' + port, '127.0.0.1:' + port];
export async function handle(req, res, url, port) {
  const say = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
  const refuse = (code, error) => { req.resume(); say(code, { error }); };
  if (!hosts(port).includes(req.headers.host)) return refuse(403, 'Not this server\'s address.');
  if (req.headers.origin && !hosts(port).some((h) => req.headers.origin === 'http://' + h)) return refuse(403, 'Only the app may ask.');
  const cfg = config();
  if (req.method === 'GET' && url.pathname === '/unity18/status') return say(200, { ready: !cfg.why, why: cfg.why, out: cfg.out, job: view(job) });
  if (req.method !== 'POST' || !req.headers.origin || req.headers['x-map-builder'] !== '1') return refuse(403, 'Only the app may ask.');
  if (url.pathname === '/unity18/cancel') { req.resume(); if (job && ['taking', 'building'].includes(job.state)) stop(job); return say(200, { job: view(job) }); }
  if (url.pathname !== '/unity18/build') return refuse(404, 'Not found');
  if (cfg.why) return refuse(409, cfg.why);
  if (job && ['taking', 'building'].includes(job.state)) return refuse(409, 'Another section is being built.');
  if (+req.headers['content-length'] > MAX) return refuse(413, 'The section is too big.');
  const name = safe(url.searchParams.get('name')), j = (job = { name, state: 'taking', lines: ['Taking the section'], start: Date.now(), dir: path.join(WORK, 'job') });
  try {
    fs.rmSync(j.dir, { recursive: true, force: true });
    fs.mkdirSync(j.dir, { recursive: true });
    let n = 0;
    const count = new Transform({ transform(c, e, cb) { n += c.length; cb(n > MAX ? new Error('The section is too big.') : null, c); } });
    await pipeline(req, count, fs.createWriteStream(path.join(j.dir, 'pack.mbup')));
    if (j.stopped) { j.state = 'stopped'; j.end = Date.now(); return say(200, { job: view(j) }); }
    // (the editor's surfaces as it draws them now; should its code have moved on, those of last time)
    try { portShaders(); } catch (e) { console.warn('Unity 18 export: the shaders are last time\'s: ' + e.message); }
    j.state = 'building'; j.lines = ['Starting Unity'];
    run(j, cfg);
    return say(200, { job: view(j) });
  } catch (e) { j.state = 'failed'; j.error = e.message; j.end = Date.now(); if (!res.headersSent) say(500, { error: e.message }); }
}
// (the server closing: no Unity left behind)
process.on('exit', () => { if (job && job.proc) try { job.proc.kill(); } catch (e) { /* gone already */ } });
