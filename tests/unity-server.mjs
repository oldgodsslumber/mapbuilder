// The local server's Unity builds (tools/unity-vam/server.mjs), with a stand-in for Unity (tests/data/fake-unity.mjs): only
// the app's own page may ask, names stay file names inside VaM's folder, one build at a time, a build
// can be stopped, a failure is told, and a bundle VaM has open is saved beside it.
import { ownPort } from './lib-port.mjs';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), APP = path.resolve(here, '..'), PORT = await ownPort();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mb-vam-')), vam = path.join(dir, 'VaM'), cfg = path.join(dir, 'cfg.json');
fs.mkdirSync(vam);
fs.writeFileSync(cfg, JSON.stringify({ unity: process.execPath, args: [path.join(here, 'data', 'fake-unity.mjs')], vam, anyFolder: true }));
const server = spawn(process.execPath, [path.join(APP, 'serve.mjs')], { cwd: APP, env: { ...process.env, PORT: String(PORT), MB_VAM_CONFIG: cfg }, stdio: 'ignore' });
let bad = 0;
const check = (label, ok, d) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + label + (d !== undefined ? '  -> ' + JSON.stringify(d) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// (plain http: a browser page can't choose its Host and Origin, this test must)
const ask = (method, p, { headers = {}, body = null } = {}) => new Promise((ok, no) => {
  const q = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers }, (r) => { let t = ''; r.on('data', (c) => (t += c)); r.on('end', () => { let j = null; try { j = JSON.parse(t); } catch (e) { /* not json */ } ok({ code: r.statusCode, j }); }); });
  q.on('error', no); q.end(body);
});
const own = { Origin: `http://localhost:${PORT}`, 'X-Map-Builder': '1' }, job = async () => (await ask('GET', '/vam/status')).j.job;
const wait = async (f) => { for (let i = 0; i < 100; i++) { const j = await job(); if (f(j)) return j; await sleep(100); } return job(); };
const build = (name, body) => ask('POST', '/vam/build?name=' + encodeURIComponent(name), { headers: own, body });
const assets = path.join(vam, 'Custom', 'Assets', 'MapBuilder');
try {
  for (let i = 0; i < 100; i++) { try { await ask('GET', '/index.html'); break; } catch (e) { await sleep(100); } }
  const s = await ask('GET', '/vam/status');
  check('ready, nothing building', s.code === 200 && s.j.ready && s.j.job === null, s.j);
  const no = [
    await ask('POST', '/vam/build?name=x', { headers: { ...own, Origin: 'http://evil.example' }, body: 'x' }),
    await ask('POST', '/vam/build?name=x', { headers: { 'X-Map-Builder': '1' }, body: 'x' }),
    await ask('POST', '/vam/build?name=x', { headers: { Origin: own.Origin }, body: 'x' }),
    await ask('GET', '/vam/status', { headers: { Host: 'evil.example' } }),
    await ask('GET', '/vam/build?name=x'),
  ].map((r) => r.code);
  check('another site, no origin, no header, another host, a plain link: refused', no.every((c) => c === 403) && !(await job()), no);

  await build('../../..\\Windows/evil: "name"', 'ok');
  const a = await wait((j) => j.state !== 'building' && j.state !== 'taking'), files = fs.existsSync(assets) ? fs.readdirSync(assets).sort() : [];
  check('a wicked name is a plain file in VaM\'s folder', a.state === 'done' && files.includes('Windowsevil name.assetbundle') && fs.readdirSync(vam).join() === 'Custom', { a, files });
  check('its picture and the credits beside it, the work folder tidied', files.includes('Windowsevil name.jpg') && files.includes('credits.txt') && !fs.existsSync(path.join(APP, 'tools', 'unity-vam', 'work', 'job')), files);

  await build('slow', 'slow');
  const second = await build('other', 'ok');
  check('a second build while one runs: refused', second.code === 409, second);
  await ask('POST', '/vam/cancel', { headers: own });
  const c = await wait((j) => j.state === 'stopped');
  check('stopped, and nothing written', c.state === 'stopped' && !fs.existsSync(path.join(assets, 'slow.assetbundle')), c);

  await build('broken', 'fail');
  const f = await wait((j) => j.state === 'failed');
  check('a failure is told in Unity\'s words', f.state === 'failed' && f.error === 'no such shader', f);

  await build('again', 'ok'); await wait((j) => j.name === 'again' && j.state === 'done');
  if (process.platform === 'win32') {
    // (held open the way VaM holds a bundle: others may read it, not replace it)
    const lock = spawn('powershell', ['-NoProfile', '-Command', `$f=[IO.File]::Open('${path.join(assets, 'again.assetbundle')}','Open','Read','Read'); 'held'; Start-Sleep 60`]);
    await new Promise((r) => lock.stdout.once('data', r));
    await build('again', 'ok'); const g = await wait((j) => j.state === 'done' || j.state === 'failed');
    lock.kill();
    check('the old one open in VaM: saved as again-2, and said so', g.state === 'done' && /again-2/.test(g.file) && !!g.note, g);
  }
} finally { server.kill(); await sleep(300); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(bad ? `\n${bad} FAILED` : '\nALL PASSED');
process.exit(bad ? 1 : 0);
