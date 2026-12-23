// The home furniture (HOME_FURNITURE_LIST.md) set out in a room, one picture per taste:
// furniture.html?stage=1, window.__stage. Writes tests/out/stage-<set>.png, the tastes side by side.
//   node furniture-stage.mjs [bath]
// Run by hand: pictures for looking at, not a check of the rooms' layouts (js/interiors.js makes those).
import path from 'node:path';
import fs from 'node:fs';
import { boot, URL_, OUT } from './harness.mjs';

const bath = (style, o, items) => ({ name: style, W: 2.5, D: 2.5, H: 2.6, eye: [-0.95, -3.7, 1.75], at: [0.15, -0.5, 0.95], fov: 52, ...o, items: items.map((i) => ({ style, ...i })) });
const tub = (slots, seed, w, more = {}) => ({ family: 'hometub', slots: { side: 'right', ...slots }, seed, side: 'right', y: -(w / 2) - 0.002, dims: { w }, ...more });
const SETS = {
  bath: [
    bath('colonial', { wall: 0xc9d3cf, half: 'walltile.subway', floor: 'floor.hex.0' }, [
      { family: 'hometub', slots: { kind: 'claw', metal: 'brass', curtain: 'plain', drawn: 'open' }, seed: 3, side: 'right', y: -1.0 },
      { family: 'homesink', slots: { kind: 'pedestal', metal: 'brass', tap: 'cross' }, seed: 2, side: 'back', x: -0.85 }, { family: 'homewc', slots: { kind: 'long', seat: 'wood', metal: 'brass' }, seed: 2, side: 'back', x: -0.12 },
      { family: 'bathgoods', slots: { kind: 'medicine', finish: 'wood', metal: 'brass' }, seed: 2, side: 'back', x: -0.85 }, { family: 'bathgoods', slots: { kind: 'towelring', metal: 'brass' }, seed: 5, side: 'left', y: -0.75 },
      { family: 'bathgoods', slots: { kind: 'wicker' }, seed: 1, side: 'left', y: -1.5 }, { family: 'bathgoods', slots: { kind: 'matplain' }, seed: 4, x: -0.05, y: -1.45, turn: 1 }, { family: 'bathgoods', slots: { kind: 'basket' }, seed: 4, x: -0.47, y: -0.15 }]),
    bath('farmhouse', { wall: 0xe8e4d8, floor: 'floor.hex.0' }, [
      tub({ kind: 'alcove', metal: 'black', curtain: 'stripe', drawn: 'half' }, 6, 1.6),
      { family: 'homesink', slots: { kind: 'doors', metal: 'black', top: 'marble' }, seed: 9, side: 'back', x: -0.85, dims: { w: 0.75 } }, { family: 'homewc', slots: { kind: 'round' }, seed: 2, side: 'back', x: -0.12 },
      { family: 'bathgoods', slots: { kind: 'medicine', finish: 'painted' }, seed: 2, side: 'back', x: -0.85 }, { family: 'bathgoods', slots: { kind: 'overtoilet', finish: 'wood', metal: 'black' }, seed: 3, side: 'back', x: -0.12 },
      { family: 'bathgoods', slots: { kind: 'towelhooks', finish: 'wood', metal: 'black' }, seed: 5, side: 'left', y: -1.1 }, { family: 'bathgoods', slots: { kind: 'baskets', metal: 'chrome' }, seed: 5, side: 'left', y: -1.9 }, { family: 'bathgoods', slots: { kind: 'matround', metal: 'chrome' }, seed: 8, x: -0.1, y: -1.5 }]),
    bath('midcentury', { wall: 0xe6dfc8, half: 'walltile.square', halfTint: 0x9cb8cc, floor: 'floor.tile.0' }, [
      tub({ kind: 'glass', china: 'white', tile: 'square' }, 4, 1.6, { colors: { tile: 0x9cb8cc } }),
      { family: 'homesink', slots: { kind: 'drawers', china: 'white', tap: 'low' }, seed: 4, side: 'back', x: -0.8, dims: { w: 0.85 } }, { family: 'homewc', slots: { kind: 'round', china: 'white' }, seed: 2, side: 'back', x: -0.06 },
      { family: 'bathgoods', slots: { kind: 'medicine', finish: 'wood' }, seed: 5, side: 'back', x: -0.8 }, { family: 'bathgoods', slots: { kind: 'towelbar' }, seed: 5, side: 'left', y: -1.1 }, { family: 'bathgoods', slots: { kind: 'clothbin' }, seed: 5, side: 'left', y: -1.75 },
      { family: 'bathgoods', slots: { kind: 'matslat' }, seed: 8, x: 0.0, y: -1.4, turn: 1 }]),
    bath('modern', { wall: 0xd8d8d4, floor: 'floor.tile.0' }, [
      tub({ kind: 'walkin', metal: 'black', tile: 'large' }, 8, 1.5),
      { family: 'homesink', slots: { kind: 'vessel', face: 'shaker', metal: 'black', top: 'wood', tap: 'goose' }, seed: 5, side: 'back', x: -0.8, dims: { w: 0.85 } }, { family: 'homewc', slots: { kind: 'skirted', metal: 'black' }, seed: 2, side: 'back', x: -0.06 },
      { family: 'bathgoods', slots: { kind: 'towelrack', metal: 'black' }, seed: 5, side: 'left', y: -1.1 }, { family: 'bathgoods', slots: { kind: 'paperstand', metal: 'black' }, seed: 5, x: -0.34, y: -0.12 }, { family: 'bathgoods', slots: { kind: 'scale' }, seed: 5, x: -0.9, y: -1.75 },
      { family: 'bathgoods', slots: { kind: 'matplain' }, seed: 9, x: 0.05, y: -1.35, turn: 1 }]),
    bath('dated', { wall: 0xe8d8c4, half: 'walltile.square', halfTint: 0xe4b4aa, floor: 'floor.tile.0' }, [
      tub({ kind: 'alcove', china: 'pink', metal: 'chrome', tile: 'square', curtain: 'check', drawn: 'half' }, 6, 1.6),
      { family: 'homesink', slots: { kind: 'doors', china: 'pink', metal: 'chrome', top: 'laminate', finish: 'wood', tap: 'cross' }, seed: 4, side: 'back', x: -0.8, dims: { w: 0.8 } }, { family: 'homewc', slots: { kind: 'round', china: 'pink', seat: 'cover', lid: 'down' }, seed: 2, side: 'back', x: -0.06 },
      { family: 'bathgoods', slots: { kind: 'medlights', finish: 'wood', metal: 'chrome' }, seed: 5, side: 'back', x: -0.8 }, { family: 'bathgoods', slots: { kind: 'wallcab', finish: 'wood' }, seed: 7, side: 'back', x: -0.06 },
      { family: 'bathgoods', slots: { kind: 'towelbar', metal: 'chrome', weave: 'bands' }, seed: 5, side: 'left', y: -1.1 }, { family: 'bathgoods', slots: { kind: 'matcontour' }, seed: 5, x: -0.06, y: -0.85 }, { family: 'bathgoods', slots: { kind: 'plasticbin' }, seed: 5, side: 'left', y: -1.75 }]),
    bath('modern', { name: 'stall', wall: 0xdfe3e0, half: 'walltile.subway', floor: 'floor.hex.0' }, [
      { family: 'hometub', slots: { kind: 'stall', side: 'right', metal: 'chrome', tile: 'subway' }, seed: 3, side: 'back', x: 0.8, dims: { w: 0.9, d: 0.9 } },
      { family: 'homesink', style: 'colonial', slots: { kind: 'console', metal: 'nickel' }, seed: 5, side: 'back', x: -0.8 }, { family: 'homewc', style: 'colonial', slots: { kind: 'hightank', metal: 'nickel' }, seed: 2, side: 'back', x: 0.0 },
      { family: 'bathgoods', slots: { kind: 'ladder', finish: 'wood' }, seed: 5, side: 'left', y: -1.3 }]),
  ],
};
const name = process.argv[2] || 'bath', set = SETS[name];
const { page, check, done } = await boot('furniture-stage');
await page.goto(URL_ + 'furniture.html?stage=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.__stageReady, { timeout: 60000 });
const out = await page.evaluate(async (set) => {
  const [w, h] = [860, 760], c = document.createElement('canvas'), n = Math.min(3, set.length), bad = {};
  c.width = w * n; c.height = h * Math.ceil(set.length / n);
  const g = c.getContext('2d');
  set.forEach((o, i) => {
    const b = window.__stage(Object.assign({ px: [w, h] }, o)); if (b.length) bad[o.name] = b;
    g.drawImage(document.querySelector('#view canvas'), (i % n) * w, Math.floor(i / n) * h);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect((i % n) * w, Math.floor(i / n) * h, 120, 24); g.fillStyle = '#fff'; g.font = '15px system-ui'; g.fillText(o.name, (i % n) * w + 8, Math.floor(i / n) * h + 17);
  });
  return { bad, url: c.toDataURL('image/png') };
}, set);
fs.writeFileSync(path.join(OUT, `stage-${name}.png`), Buffer.from(out.url.split(',')[1], 'base64'));
check('every piece set out keeps its family\'s rules', !Object.keys(out.bad).length, out.bad);
await done();
