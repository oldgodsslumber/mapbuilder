// Shared test harness: serves the app, opens it in a hidden Chrome, collects console errors.
// Screenshots, browser profiles and other output go to tests/out/ (not kept in git).
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ownPort } from './lib-port.mjs';
import { NEED, needRoom, sweep, drop, profileOf } from './lib-room.mjs';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const APP = path.resolve(here, '..');
export const OUT = path.join(here, 'out');
export const PORT = await ownPort();
export const URL_ = `http://127.0.0.1:${PORT}/`;
fs.mkdirSync(OUT, { recursive: true });

// Chrome: $CHROME, else the usual install places
export function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  const tries = {
    win32: [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe'),
    ],
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  }[process.platform] || [];
  const p = tries.find((f) => f && fs.existsSync(f));
  if (!p) throw new Error('Chrome not found: set CHROME to its path');
  return p;
}

async function serverUp(ms, server) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms && server.exitCode === null) { // (ours has stopped: whatever answers there is not it)
    try { if ((await fetch(URL_)).ok) { await new Promise((r) => setTimeout(r, 150)); return server.exitCode === null; } } catch (e) { /* not yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

export async function boot(name) {
  needRoom(OUT, NEED.test);
  sweep(OUT); // (lib-room.mjs: nothing old is left lying about)
  const server = spawn(process.execPath, [path.join(APP, 'serve.mjs')], { cwd: APP, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  if (!(await serverUp(10000, server))) { server.kill(); throw new Error('the app server did not start on port ' + PORT); }
  const profile = profileOf(OUT, name); // (this test's own, gone when it ends)
  drop(profile);
  const browser = await puppeteer.launch({
    protocolTimeout: 600000, // (a map-wide audit in one call takes minutes on a busy machine)
    executablePath: chromePath(),
    headless: process.env.MB_HEADED ? false : 'new', // (MB_HEADED=1: a real, visible Chrome window on the real GPU)
    userDataDir: profile,
    args: ['--window-size=1500,900', '--hide-scrollbars', ...(process.env.MB_CHROME_ARGS ? process.env.MB_CHROME_ARGS.split(' ') : [])], // (MB_CHROME_ARGS: extra switches, e.g. a real GPU for perf probes)
    defaultViewport: { width: 1500, height: 900 },
  });
  const page = await browser.newPage();
  // Never take the real mouse: on Windows, pointer lock in the test browser (Walk Around asks
  // for it) clips the user's own cursor to the hidden window's rectangle.
  // (the 3D view's loading card holds the picture up to a minute in a fresh browser: only tests/idle-draw.mjs, which checks it, has it. MB_WARM=1: on)
  if (name !== 'idle-draw' && !process.env.MB_WARM) await page.evaluateOnNewDocument(() => { window.MB_NO_WARM = true; });
  await page.evaluateOnNewDocument(() => {
    Element.prototype.requestPointerLock = function () { return Promise.reject(new Error('pointer lock is off in tests')); };
  });
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text() + (/^Failed to load resource/.test(m.text()) && m.location().url ? " " + m.location().url : ""));
  });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 5).join(' | ')));
  const results = [];
  const check = (label, ok, detail) => {
    results.push(ok);
    console.log((ok ? 'PASS ' : 'FAIL ') + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''));
  };
  // (the start screen a new map opens with is put away; open({ start: true }) leaves it)
  const open = async (o) => {
    await page.goto(URL_, { waitUntil: 'load' });
    await page.waitForFunction(() => !document.getElementById('loading'), { timeout: 10000 });
    if (!(o && o.start)) await page.evaluate(() => { if (MB.startScreen) MB.startScreen.close(); });
  };
  const shot = (file) => page.screenshot({ path: path.join(OUT, file) });
  // World coordinates -> page pixel position on the map canvas.
  const at = (x, y) =>
    page.evaluate(([x, y]) => {
      const r = MB.view.canvas.getBoundingClientRect();
      const [sx, sy] = MB.view.w2s(x, y);
      return [r.left + sx, r.top + sy];
    }, [x, y]);
  const click = async (x, y, opts) => {
    const [px, py] = await at(x, y);
    await page.mouse.move(px, py);
    await page.mouse.click(px, py, opts);
  };
  const drag = async (x0, y0, x1, y1) => {
    const [ax, ay] = await at(x0, y0), [bx, by] = await at(x1, y1);
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    await page.mouse.move((ax + bx) / 2, (ay + by) / 2, { steps: 4 });
    await page.mouse.move(bx, by, { steps: 4 });
    await page.mouse.up();
  };
  const done = async () => {
    check('no console errors', errors.length === 0, errors.slice(0, 5));
    await browser.close();
    server.kill();
    drop(profile);
    const failed = results.filter((r) => !r).length;
    console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
    process.exit(failed ? 1 : 0);
  };
  return { page, check, open, shot, at, click, drag, done, errors };
}
