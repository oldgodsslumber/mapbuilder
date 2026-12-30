// The painted rooms behind windows are compiled a family at a time (js/view3d.js WIN_FAMILIES), so the 3D view is ready
// sooner. Every room number drawn by its family must match the whole shader pixel for pixel, by day and by night.
import { boot } from './harness.mjs';
const t = await boot('window-rooms'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a);
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && /shader|program/i.test(m.text()) && errs.push(m.text().slice(0, 300)));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { const D = MB.doc, w = D.newWorld('w'); D.load(w); MB.view3d.setMode('full'); }); await page.waitForFunction(() => MB.view3d.ready, { timeout: 60000 });
const r = await W(async () => {
  const H = MB.view3d.closeHost(), { THREE, renderer: R, scene } = H, S = 96, cols = 8, out = { off: [], blank: [], same: 0, mixed: 0 }, V = MB.view3d;
  const rt = new THREE.WebGLRenderTarget(cols * S, 5 * S), cam = new THREE.PerspectiveCamera(50, cols / 5, 0.1, 500), sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.5));
  // eight windows of each size: small panes, upstairs, tall doors, a shop front, a curtain wall's tint
  const wins = (use) => { const l = []; for (let i = 0; i < cols * 5; i++) { const row = Math.floor(i / cols); l.push({ x: (i % cols) * 4 - 14, y: 0, z: row * 4 + 2, nx: 0, ny: -1, w: row === 0 ? 1 : row === 1 ? 1.2 : 3.2, h: row === 1 ? 1.5 : row === 0 ? 1.4 : 2.8, frame: [0.8, 0.8, 0.8], k: row === 4 ? [0.1, 0.12, 0.14] : [0.05, 0.06, 0.07], up: row === 1, role: row === 3 ? 1.5 : undefined, use: use + ((i * 7) % 10) / 100, pn: [2, 2, 0] }); } return l; };
  const draw = (m) => { sc.add(m); m.frustumCulled = false; R.setRenderTarget(rt); R.setClearColor(0xff00ff, 1); R.clear(); R.render(sc, cam); const px = new Uint8Array(cols * S * 5 * S * 4); R.readRenderTargetPixels(rt, 0, 0, cols * S, 5 * S, px); R.setRenderTarget(null); sc.remove(m); return px; };
  const far = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 2) n++; return n; };
  cam.position.set(3, 12, 17); cam.lookAt(0, 10, 0); cam.updateMatrixWorld();
  for (const hour of [13, 22]) {
    V.setHour(hour); await new Promise((q) => setTimeout(q, 300));
    for (let use = 0; use <= 51; use++) { const l = wins(use), a = draw(V.windowsBy(l, true)), b = draw(V.windowsBy(l)), n = far(a, b); if (n) out.off.push([hour, use, n]); else out.same++; let lit = 0; for (let i = 0; i < b.length; i += 4) if (!(b[i] > 250 && b[i + 1] < 5)) lit++; if (lit < b.length / 40) out.blank.push(use); }
    // one mesh holding all of them, as a street has
    const all = []; for (let u = 0; u < 40; u++) all.push(Object.assign(wins([0, 1, 6, 18, 30, 45, 2, 16][u % 8])[u], {})); all.push(Object.assign({}, all[0], { x: 16, solid: true, use: 0 })); out.mixed += far(draw(V.windowsBy(all, true)), draw(V.windowsBy(all)));
  }
  return out;
});
console.log(JSON.stringify(r).slice(0, 600));
check('every room looks as the whole shader draws it, day and night', r.same === 104 && !r.off.length, r.off.slice(0, 12)); check('and none is blank', !r.blank.length, r.blank);
check('a street of every sort of room too', r.mixed === 0, r.mixed); check('nothing broke', !errs.length, errs.slice(0, 2));
await t.done();
