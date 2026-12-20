// a room's plan, piece by piece (role, rect): node tests/probe-room.mjs <recipe> <venue> W D [seed] [doorX]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const [recipe, venue, W, D, seed = 1, dx, back] = process.argv.slice(2);
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors; if (process.env.DBG) ctx.MB[process.env.DBG] = true;
const room = { recipe, venue: venue === '-' ? undefined : venue, seed: +seed, W: +W, D: +D, H: +(process.env.H || 3.2), door: { x: dx ? +dx : 1.6, w: +(process.env.DW || 1.0) }, ...(back ? { backAt: +back, hasBack: true } : {}), ...(process.env.FREE ? { freestanding: true } : {}), ...(process.env.FOOD ? { food: true } : {}), ...(process.env.LOOK ? { look: process.env.LOOK } : {}), ...(process.env.REGION ? { region: process.env.REGION } : {}) };
// (DRIVE=left|right: the drive-through window where the game puts it, js/interior-kinds.js drivePlan)
if (process.env.DRIVE) { const at = ctx.MB.interiorKinds.drivePlan(venue, +D + 0.3, +W + 0.3).at - 0.15; room.windows = [{ wall: process.env.DRIVE, a: at - 0.6, b: at + 0.6, sill: 1.0, head: 2.2, drive: venue }]; }
if (process.env.WIN) room.windows = process.env.WIN.split(',').map((s) => { const [wall, a, b, drive] = s.split(':'); return Object.assign({ wall, a: +a, b: +b, sill: drive ? 1.0 : 0.9, head: drive ? 2.2 : 2.4 }, drive ? { drive } : {}); });
const plan = I.plan(room);
for (const p of plan.pieces) if ((!p.flat || process.env.FLAT) && (p.role || process.env.ALL)) console.log((p.role || p.spec.family + '.' + (p.spec.kind || '')).padEnd(16), 'z' + (p.zone || 0), p.rect.map((v) => v.toFixed(2)).join(' '));
if (process.env.UNITS) console.log('units', JSON.stringify(plan.services && plan.services.units), plan.pieces.filter((p) => (p.family === 'services' && p.spec.kind === 'cassette') || (p.family === 'wallkit' && p.spec.kind === 'ac')).map((p) => p.rect.map((v) => +v.toFixed(2))));
if (process.env.SCH) console.log('schemes', JSON.stringify(plan.schemes), plan.room.scheme);
console.log('rooms', plan.rooms.length, 'backPin', plan.room.backPin, 'backAt', plan.room.backAt);
console.log('problems', I.problems(plan));
