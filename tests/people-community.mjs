// The few community clothes on the site: each loads, is worn by the man and the woman, and builds at every level of detail.
import fs from 'node:fs'; import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-community');
const { page, check } = t, wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await t.open();
  await page.evaluate(() => MB.doc.load(MB.doc.newWorld('Community clothes test')));
  await page.click('#design-btn'); await page.click('#person-builder-btn'); await wait(500);
  await page.evaluate(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Man')).click());
  await wait(1400);
  const ids = await page.evaluate(() => MB.personDesigns.makeHumanCatalog().map((a) => a.id));
  check('there are community clothes to choose', ids.length >= 10, ids.length);
  const r = await page.evaluate(async () => {
    const P = MB.personDesigns, T = MB.personDesigner.state.preview.THREE, list = P.makeHumanCatalog().slice(0, 40), out = { bad: [], uncredited: [], pic: null };
    await P.loadClips();
    const rn = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 0.6, 0.1, 20);
    rn.setSize(200, 340); sc.background = new T.Color(0xd7d7d4); sc.add(new T.HemisphereLight(0xffffff, 0x888992, 1.95));
    const sun = new T.DirectionalLight(0xfff8ef, 1.85); sun.position.set(-3, 4, 4); sc.add(sun);
    const cv = document.createElement('canvas'); cv.width = 10 * 200; cv.height = 1360; const g = cv.getContext('2d');
    for (const [col, a] of list.entries()) {
      await P.loadMakeHumanAsset(a.id);
      for (const [row, frame] of ['man', 'woman'].entries()) {
        const pd = JSON.parse(JSON.stringify(P.list()[0])); pd.frame = frame; if (pd.body) pd.body.frame = frame;
        pd.parts = { ...pd.parts, top: 'tshirt', bottom: 'jeans', outfit: null, outer: null, [a.slot]: a.id };
        if (!P.piece(frame, a.slot, a.id)) { out.bad.push([a.name, frame, 'no piece']); continue; }
        for (const lod of [0, 1, 2]) { const on = P.chosen(pd, lod).some((c) => c.piece.id === a.id); if (!on || !(P.build(pd, 'stand', lod).count > 0)) out.bad.push([a.name, frame, lod]); }
        if (!P.makeHumanCredits(pd).some((c) => c.author && c.source && c.licenseURL)) out.uncredited.push(a.name);
        const m = P.textured(pd, T); sc.add(m.mesh); await new Promise((f) => setTimeout(f, 500)); cam.position.set(1.5, 1.2, 3); cam.lookAt(0, 0.87, 0); rn.render(sc, cam); g.drawImage(rn.domElement, (col % 10) * 200, (Math.floor(col / 10) * 2 + row) * 340); sc.remove(m.mesh); m.dispose();
        if (P.riggedGlbTextured) { const b = await P.riggedGlbTextured(pd); if (!b || !b.byteLength) out.bad.push([a.name, frame, 'export']); }
      }
    }
    out.pic = cv.toDataURL('image/png'); rn.dispose();
    return out;
  });
  fs.writeFileSync(path.join(OUT, 'community-worn.png'), Buffer.from(r.pic.split(',')[1], 'base64'));
  check('every piece loads and is worn by the man and the woman, near and far', !r.bad.length, r.bad);
  check('every piece names its maker, license and source', !r.uncredited.length, r.uncredited);
  // worn from the panel, one look each for a man and a woman
  for (const [who, looks] of [['Man', [['top', 'Fisherman sweater'], ['pants', 'Cargo pants'], ['shoes', 'Oxford shoes'], ['hat', 'Newsboy cap'], ['glasses', 'Glasses']]], ['Woman', [['dresses', 'Winter coat'], ['hat', 'Fishing hat']]]]) {
    await page.evaluate((w) => [...document.querySelectorAll('.vd-styles .chip')].find((b) => b.textContent === w).click(), who); await wait(900);
    for (const [cat, name] of looks) {
      const ok = await page.evaluate(([cat, name]) => { const s = document.querySelector(`[data-category="${cat}"] select`), o = s && [...s.options].find((q) => q.textContent.startsWith(name)); if (!o) return false; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [cat, name]);
      await wait(900); check(`${who}: ${name} from the list`, ok);
    }
    await wait(800); await t.shot(`community-${who.toLowerCase()}.png`);
  }
} finally { await t.done(); }
