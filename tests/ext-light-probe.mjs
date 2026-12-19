// Probe: the lights in the city scene at 14:00, and what a plain white and a mid-grey card read as
// on screen facing up, toward the sun and away from it (the renderer's whole chain: lights, tone
// mapping, exposure, output). Prints numbers only.
import { boot } from './harness.mjs';
const t = await boot('ext-light-probe');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { const w = MB.doc.newWorld('probe'); MB.doc.load(w); });
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 40; i++) { await sleep(300); if (await W(() => MB.view3d.ready)) break; }
await W((h) => MB.view3d.setHour(h), +(process.env.HR || 14));
const out = await W(() => {
  const { scene, renderer } = MB.view3d.debug();
  const lights = [];
  scene.traverse((o) => { if (o.isLight) lights.push({ type: o.type, intensity: +o.intensity.toFixed(3), color: o.color.getHexString(), ground: o.groundColor ? o.groundColor.getHexString() : undefined, visible: o.visible }); });
  return { lights, tone: renderer.toneMapping, exposure: renderer.toneMappingExposure, out: renderer.outputColorSpace };
});
console.log(JSON.stringify(out, null, 1));
// cards: render a few Lambert boxes in the real scene to a small target and read back pixels
const cards = await W(async () => {
  const { scene, renderer, camera } = MB.view3d.debug();
  const THREE = MB.view3d.walkHost().THREE;
  const sunDir = new THREE.Vector3();
  scene.traverse((o) => { if (o.isDirectionalLight) sunDir.copy(o.position).sub(o.target.position).normalize(); });
  const res = {};
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
  for (const [name, hex] of [['white', 0xffffff], ['grey50', 0x777777], ['brick', 0x8a4a38], ['asphalt', 0x3a3a3c]]) {
    for (const [face, n] of [['up', new THREE.Vector3(0, 1, 0)], ['sun', sunDir.clone()], ['away', new THREE.Vector3(-sunDir.x, 0, -sunDir.z).normalize()]]) {
      const sc = new THREE.Scene();
      scene.traverse((o) => { if (o.isLight) { const c = o.clone(); if (o.isDirectionalLight) { c.castShadow = false; c.position.copy(sunDir).multiplyScalar(10); c.target.position.set(0, 0, 0); sc.add(c.target); } sc.add(c); } });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshLambertMaterial({ color: hex }));
      m.lookAt(n);
      sc.add(m);
      cam.position.copy(n).multiplyScalar(5);
      cam.lookAt(0, 0, 0);
      const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.FloatType });
      renderer.setRenderTarget(rt);
      renderer.render(sc, cam);
      const px = new Float32Array(4);
      renderer.readRenderTargetPixels(rt, 4, 4, 1, 1, px);
      renderer.setRenderTarget(null);
      res[name + '-' + face] = +(0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2]).toFixed(3);
      rt.dispose();
    }
  }
  return res;
});
console.log(JSON.stringify(cards));
check('probed', true);
await t.done();
