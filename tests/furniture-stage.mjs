// The home furniture (HOME_FURNITURE_LIST.md) set out in a room, one picture per taste:
// furniture.html?stage=1, window.__stage. Writes tests/out/stage-<set>.png, the tastes side by side.
//   node furniture-stage.mjs [bath|bedroom|living]
// Run by hand: pictures for looking at, not a check of the rooms' layouts (js/interiors.js makes those).
import path from 'node:path';
import fs from 'node:fs';
import { boot, URL_, OUT } from './harness.mjs';

const bath = (style, o, items) => ({ name: style, W: 2.5, D: 2.5, H: 2.6, eye: [-0.95, -3.7, 1.75], at: [0.15, -0.5, 0.95], fov: 52, ...o, items: items.map((i) => ({ style, ...i })) });
const tub = (slots, seed, w, more = {}) => ({ family: 'hometub', slots: { side: 'right', ...slots }, seed, side: 'right', y: -(w / 2) - 0.002, dims: { w }, ...more });
const bed = (style, o, items) => ({ name: style, W: 4.3, D: 4.0, H: 2.6, eye: [-0.75, -5.3, 1.85], at: [0.05, -1.0, 0.8], fov: 57, floor: 'floor.wood-strip.0', ...o, items: items.map((i) => ({ style, ...(o.wood && i.slots.finish === 'wood' ? { colors: { wood: o.wood } } : {}), ...i })) });
// a nightstand h high at x, with things on it: [kind, dx, slots]
const stand = (x, h, slots, seed, on = []) => [{ family: 'nightstand', slots, seed, side: 'back', x, dims: { h } }, ...on.map(([kind, dx, more]) => ({ family: 'bedgoods', slots: { kind, ...more }, seed: seed + 3, x: x + dx, y: -0.2, z: h }))];
const lounge = (style, o, items) => bed(style, { W: 4.6, D: 4.1, eye: [0.35, -5.7, 1.9], at: [0, -1.0, 0.75], fov: 57, ...o }, items);
// a table h high at x, y (or against a wall), with things on it: [kind, dx, dy]
const table = (family, slots, seed, x, y, h, on = [], turn = 0, side) => [{ family, slots, seed, ...(side ? { side } : { x }), y, turn, dims: { h } }, ...on.map(([kind, dx, dy], i) => ({ family: 'livinggoods', slots: { kind }, seed: seed + i, x: x + dx, y: y + dy, z: h }))];
const SETS = {
  living: [
    lounge('colonial', { wall: 0xc8cfc4, wood: 0x7a4428, floorTint: 0xb07a4a }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'medallion' }, seed: 4, x: 0, y: -2.2, dims: { w: 3.0, d: 2.1 } }, { family: 'homehearth', slots: { kind: 'painted', fire: 'logs', finish: 'painted' }, colors: { wood: 0xf0eee8, slip: 0x2e3a34 }, seed: 3, side: 'back', x: 0, dims: { h: 1.2, w: 1.5 } },
      { family: 'homebookcase', slots: { kind: 'crown', height: 'tall', width: 'standard', finish: 'wood', fill: 'books' }, seed: 3, side: 'back', x: -1.6 }, { family: 'homebookcase', slots: { kind: 'crown', height: 'tall', width: 'standard', finish: 'wood', fill: 'mixed' }, seed: 9, side: 'back', x: 1.6 },
      { family: 'homesofa', slots: { kind: 'rolled', size: 'sofa', cover: 'stripe', dressed: 'pillows' }, seed: 3, side: 'left', y: -2.2 }, { family: 'homechair', slots: { kind: 'wing', cover: 'leather' }, seed: 5, side: 'right', y: -1.75 }, ...table('coffeetable', { kind: 'turned', size: 'standard', finish: 'wood' }, 3, 0, -2.2, 0.44, [['bowl', -0.2, 0], ['magazines', 0.25, 0]], 1), ...table('sidetable', { kind: 'tilt', finish: 'wood' }, 3, 1.85, -2.6, 0.68, [['flowers', 0, 0]]), { family: 'livinggoods', slots: { kind: 'candletray', finish: 'wood' }, seed: 4, x: 0.4, y: -0.14, z: 1.2 }]),
    lounge('farmhouse', { wall: 0xe6e2d6, floorTint: 0xd8b078 }, [
      { family: 'homerug', slots: { kind: 'braided' }, seed: 2, x: 0, y: -2.1, dims: { w: 2.3, d: 1.6 } }, { family: 'homesofa', slots: { kind: 'slip', size: 'sofa', cover: 'fabric', dressed: 'both' }, seed: 4, side: 'back', x: 0.1 }, { family: 'homechair', slots: { kind: 'rocker' }, seed: 4, side: 'right', y: -2.1 },
      ...table('mediaconsole', { kind: 'barn', finish: 'painted', face: 'plank' }, 5, 0, -2.0, 0.68, [], 0, 'left'), { family: 'hometv', slots: { size: 'medium', mount: 'feet', show: 'hills' }, seed: 3, x: -2.04, y: -2.0, z: 0.68, turn: 1 }, ...table('coffeetable', { kind: 'plank', size: 'standard', finish: 'wood' }, 5, 0.1, -1.95, 0.43, [['mugs', -0.2, 0], ['flowers', 0.25, 0]]),
      ...table('sidetable', { kind: 'drawer', finish: 'painted' }, 5, 1.55, -0.32, 0.6, [['houseplant', 0, 0]]), { family: 'homebookcase', slots: { kind: 'ladder', height: 'tall', width: 'standard', finish: 'wood', fill: 'mixed' }, seed: 5, side: 'back', x: -1.7 }, { family: 'livinggoods', slots: { kind: 'throws' }, seed: 5, x: 1.9, y: -1.2 }]),
    lounge('midcentury', { wall: 0xd8d4c0, wood: 0x8a5a34, floorTint: 0xc08a54 }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'blocks' }, seed: 4, x: 0, y: -2.0, dims: { w: 2.9, d: 2.0 } }, { family: 'homesofa', slots: { kind: 'taper', size: 'sofa', cover: 'fabric', dressed: 'pillows' }, seed: 6, side: 'back', x: 0 }, { family: 'homechair', slots: { kind: 'lounge', cover: 'leather' }, seed: 4, side: 'right', y: -2.1 },
      ...table('mediaconsole', { kind: 'slide', finish: 'wood', face: 'flat' }, 3, 0, -2.0, 0.62, [], 0, 'left'), { family: 'hometv', slots: { size: 'medium', mount: 'feet', show: 'off' }, seed: 3, x: -2.04, y: -1.8, z: 0.62, turn: 1 }, { family: 'livinggoods', slots: { kind: 'record', finish: 'wood' }, seed: 3, x: -2.04, y: -2.62, z: 0.62, turn: 1 }, ...table('coffeetable', { kind: 'shelf', size: 'standard', finish: 'wood' }, 3, 0, -1.8, 0.42, [['coasters', 0.2, 0], ['bowl', -0.2, 0]]),
      { family: 'homebookcase', slots: { kind: 'taper', height: 'middle', width: 'wide', finish: 'wood', fill: 'mixed' }, seed: 4, side: 'right', y: -0.75 }, ...table('sidetable', { kind: 'taper', finish: 'wood' }, 3, -1.45, -0.4, 0.55, [['houseplant', 0, 0]])]),
    lounge('modern', { wall: 0xdad9d5, wood: 0xc4a47c, floorTint: 0xe0c8a4 }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'lattice' }, seed: 9, x: 0.1, y: -2.0, dims: { w: 3.0, d: 2.1 } }, { family: 'homesofa', slots: { kind: 'sectional', size: 'sofa', cover: 'fabric', dressed: 'both', side: 'right' }, seed: 3, side: 'back', x: 0.55 }, { family: 'mediaconsole', slots: { kind: 'floating', finish: 'wood', face: 'flat' }, seed: 3, side: 'left', y: -2.0 }, { family: 'hometv', slots: { size: 'large', mount: 'wall', show: 'hills' }, seed: 3, side: 'left', y: -2.0 },
      ...table('coffeetable', { kind: 'nesting', size: 'small', finish: 'wood' }, 3, -0.1, -1.9, 0.42, [['remotes', 0, 0]]), { family: 'homebookcase', slots: { kind: 'cube', height: 'middle', width: 'standard', finish: 'painted', fill: 'color' }, seed: 3, side: 'back', x: -1.75 }, { family: 'livinggoods', slots: { kind: 'barcart', finish: 'wood' }, seed: 4, side: 'right', y: -2.35 }, { family: 'livinggoods', slots: { kind: 'floorpillow' }, seed: 6, x: -0.9, y: -2.95 }]),
    lounge('dated', { wall: 0xe4d2bc, wood: 0xa8703c, floorTint: 0xb88850 }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'shag' }, seed: 6, x: 0.1, y: -2.1, dims: { w: 3.0, d: 2.1 } }, { family: 'mediaconsole', slots: { kind: 'wallunit', finish: 'wood', face: 'lip' }, seed: 3, side: 'back', x: 0, dims: { h: 1.95 } }, { family: 'hometv', slots: { size: 'small', mount: 'foot', show: 'game' }, seed: 3, x: 0, y: -0.24, z: 0.55 },
      { family: 'homesofa', slots: { kind: 'woodarm', size: 'sofa', cover: 'plaid', dressed: 'throw' }, seed: 3, side: 'left', y: -2.3 }, { family: 'homechair', slots: { kind: 'recliner', cover: 'cord' }, seed: 4, side: 'right', y: -1.9 }, ...table('coffeetable', { kind: 'oval', size: 'standard', finish: 'wood' }, 3, 0.1, -2.2, 0.42, [['remotes', 0, -0.25], ['mugs', 0, 0.25]], 1), ...table('sidetable', { kind: 'step', finish: 'wood' }, 3, 1.85, -2.8, 0.56, [])]),
    lounge('modern', { name: 'studio', wall: 0xc8d0d4, wood: 0x6a4630, floorTint: 0xd0b088 }, [
      { family: 'homesofa', slots: { kind: 'futon', size: 'sofa', cover: 'cord', dressed: 'pillows' }, seed: 5, side: 'back', x: 0.3 }, { family: 'homebookcase', slots: { kind: 'ledges', height: 'tall', width: 'wide', finish: 'black', fill: 'mixed' }, seed: 5, side: 'left', y: -0.75 }, { family: 'livinggoods', slots: { kind: 'fishtank', finish: 'black' }, seed: 5, side: 'right', y: -1.0 }, ...table('coffeetable', { kind: 'cross', size: 'standard', finish: 'wood' }, 5, 0.3, -1.9, 0.43, [['laptop', 0.15, 0], ['mugs', -0.3, 0]]),
      { family: 'mediaconsole', slots: { kind: 'metal', finish: 'wood', face: 'flat' }, seed: 5, side: 'left', y: -2.3, dims: { h: 0.55 } }, { family: 'hometv', slots: { size: 'small', mount: 'feet', show: 'news' }, seed: 5, x: -2.06, y: -2.3, z: 0.55, turn: 1 }, { family: 'homechair', slots: { kind: 'papasan' }, seed: 5, side: 'right', y: -2.3 }]),
  ],
  bedroom: [
    bed('colonial', { wall: 0xc4ccc2, wood: 0x7a4428, floorTint: 0xb07a4a }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'medallion' }, seed: 4, x: 0, y: -1.75, dims: { w: 2.9, d: 2.0 } }, { family: 'homebed', slots: { kind: 'post', size: 'queen', finish: 'wood', bedding: 'quilt', cover: 'patch', pillows: 'shams' }, seed: 3, side: 'back', x: 0 },
      ...stand(-1.15, 0.64, { kind: 'drawer', finish: 'wood', face: 'lip', pull: 'bail' }, 3, [['clock', 0.1]]), ...stand(1.15, 0.64, { kind: 'round', finish: 'wood', face: 'flat', pull: 'none' }, 5, [['water', 0]]),
      { family: 'homedresser', slots: { kind: 'double', finish: 'wood', face: 'lip', pull: 'bail' }, seed: 3, side: 'right', y: -1.9 }, { family: 'homewardrobe', slots: { kind: 'crown', finish: 'wood', face: 'lip', pull: 'knob' }, seed: 3, side: 'left', y: -1.35 }, { family: 'bedgoods', slots: { kind: 'cedar', finish: 'wood' }, seed: 3, x: 0, y: -2.65 }]),
    bed('farmhouse', { wall: 0xe6e2d6, floorTint: 0xd8b078 }, [
      { family: 'homerug', slots: { kind: 'braided' }, seed: 2, x: 0.1, y: -2.2, dims: { w: 2.3, d: 1.6 } }, { family: 'homebed', slots: { kind: 'iron', size: 'full', bedding: 'duvet', cover: 'check', pillows: 'stacked' }, seed: 5, side: 'back', x: 0.1 },
      ...stand(-0.95, 0.6, { kind: 'crate', finish: 'wood', face: 'flat', pull: 'none' }, 3, [['frames', 0]]), ...stand(1.15, 0.5, { kind: 'stool', finish: 'wood', face: 'flat', pull: 'none' }, 5, [['books', 0]]),
      { family: 'homewardrobe', slots: { kind: 'plank', finish: 'painted', face: 'plank', pull: 'knob' }, seed: 4, side: 'left', y: -1.2 }, { family: 'homedresser', slots: { kind: 'tall', finish: 'painted', face: 'shaker', pull: 'mixed' }, seed: 6, side: 'right', y: -1.3 }, { family: 'bedgoods', slots: { kind: 'blanketrack', finish: 'wood' }, seed: 3, side: 'right', y: -2.5 }]),
    bed('midcentury', { wall: 0xd8d4c0, wood: 0x8a5a34, floorTint: 0xc08a54 }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'blocks' }, seed: 4, x: 0, y: -1.9, dims: { w: 2.9, d: 2.0 } }, { family: 'homebed', slots: { kind: 'platform', finish: 'wood', size: 'queen', bedding: 'blanket', cover: 'plain' }, seed: 3, side: 'back', x: 0 },
      ...stand(-1.15, 0.56, { kind: 'taper', finish: 'wood', face: 'flat', pull: 'wood' }, 3, [['radio', 0]]), ...stand(1.15, 0.56, { kind: 'taper', finish: 'wood', face: 'flat', pull: 'wood' }, 3, [['books', 0]]),
      { family: 'homedresser', slots: { kind: 'low', finish: 'wood', face: 'flat', pull: 'wood' }, seed: 3, side: 'right', y: -1.75, dims: { h: 0.76 } }, { family: 'bedgoods', slots: { kind: 'roundmirror', finish: 'wood' }, seed: 3, side: 'right', y: -1.75 }, { family: 'homewardrobe', slots: { kind: 'rail', finish: 'wood' }, seed: 4, side: 'left', y: -1.5 }]),
    bed('modern', { wall: 0xdad9d5, wood: 0xc4a47c, floorTint: 0xe0c8a4 }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'lattice' }, seed: 9, x: 0, y: -1.9, dims: { w: 2.9, d: 2.0 } }, { family: 'homebed', slots: { kind: 'tufted', size: 'king', bedding: 'duvet', cover: 'plain', pillows: 'stacked' }, seed: 4, side: 'back', x: 0 },
      ...stand(-1.32, 0.56, { kind: 'float', finish: 'wood', pull: 'none' }, 3, [['phone', 0]]), ...stand(1.32, 0.56, { kind: 'float', finish: 'wood', pull: 'none' }, 3, [['water', 0]]),
      { family: 'homewardrobe', slots: { kind: 'sliding', finish: 'wood' }, seed: 3, side: 'left', y: -1.75 }, { family: 'bedgoods', slots: { kind: 'leanmirror', finish: 'black' }, seed: 4, side: 'right', y: -1.4 }, { family: 'bedgoods', slots: { kind: 'bench', finish: 'black' }, seed: 4, x: 0, y: -2.55 }]),
    bed('dated', { wall: 0xe4d2bc, wood: 0xa8703c, floor: 'floor.wood-strip.0', floorTint: 0xb88850 }, [
      { family: 'homerug', slots: { kind: 'large', pattern: 'shag' }, seed: 6, x: 0, y: -1.9, dims: { w: 3.0, d: 2.1 } }, { family: 'homebed', slots: { kind: 'sleigh', size: 'queen', finish: 'wood', bedding: 'spread', cover: 'stripe', pillows: 'flat' }, seed: 8, side: 'back', x: 0 },
      ...stand(-1.2, 0.62, { kind: 'drawers', finish: 'wood', face: 'lip', pull: 'bail' }, 7, [['radio', 0]]), ...stand(1.2, 0.62, { kind: 'drawers', finish: 'wood', face: 'lip', pull: 'bail' }, 7, [['frames', 0]]),
      { family: 'homedresser', slots: { kind: 'mirror', finish: 'wood', face: 'lip', pull: 'bail' }, seed: 7, side: 'right', y: -1.6 }, { family: 'bedgoods', slots: { kind: 'jewelry', finish: 'wood' }, seed: 7, x: 1.9, y: -2.0, z: 0.84, turn: 3 }, { family: 'homewardrobe', slots: { kind: 'mirrored', finish: 'wood', face: 'flat', pull: 'knob' }, seed: 7, side: 'left', y: -1.4 }]),
    bed('farmhouse', { name: "children's", wall: 0xc8d6dc, floorTint: 0xd8b078 }, [
      { family: 'homerug', slots: { kind: 'round', pattern: 'border' }, seed: 5, x: 0.2, y: -2.2, dims: { w: 1.8, d: 1.8 } }, { family: 'kidbed', slots: { kind: 'bunk', finish: 'painted', cover: 'stripe' }, seed: 3, side: 'back', x: -0.9 }, { family: 'kidbed', slots: { kind: 'crib', finish: 'wood' }, seed: 3, side: 'right', y: -1.0 },
      { family: 'homedresser', slots: { kind: 'small', finish: 'painted', face: 'flat', pull: 'mixed' }, seed: 5, side: 'back', x: 0.45 }, { family: 'kidbed', slots: { kind: 'toddler', finish: 'painted', cover: 'check' }, seed: 5, side: 'right', y: -2.6 }]),
  ],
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
