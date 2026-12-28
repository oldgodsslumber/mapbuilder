// The editor's surfaces as Unity shaders (Node, no browser, no Unity; tools/unity18/port-shaders.mjs):
// js/view3d.js still gives all seven, nothing of the editor's language is left in them, and what is
// checked in for tools/unity18/build.bat is there. A failure here after a change to the editor's
// shaders: teach port-shaders.mjs the new words.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hlsl, port } from '../tools/unity18/port-shaders.mjs';
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DIR = path.join(APP, 'tools/unity18/project/Assets/Shaders');
let failed = 0;
const check = (label, ok, d) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + label + (d !== undefined ? '  -> ' + JSON.stringify(d) : '')); };
const a = hlsl('vec3 c, k; // a note\nc = vec3(mix(p.x, fract(q), 0.5)); float line = mod(a, 2.0); vec2 g = vec2(1.0, line); c.xy = vec2(vec2(1.0));');
check('words, one-number vectors, taken names, nothing unset', a === 'float3 c = 0, k = 0;\nc = ((float3)(lerp(p.x, frac(q), 0.5))); float line_ = glmod(a, 2.0); float2 g = float2(1.0, line_); c.xy = ((float2)(((float2)(1.0))));', a);
let refused = false;
try { hlsl('gl_FragDepth = 1.0;'); } catch (e) { refused = true; }
check('a word it does not know is an error, not a broken shader', refused);
const files = port(fs.readFileSync(path.join(APP, 'js/view3d.js'), 'utf8').replace(/\r\n/g, '\n')), names = Object.keys(files);
check('all seven come out of the editor\'s code', names.length === 7 && names.every((n) => files[n].length > 1500), Object.fromEntries(names.map((n) => [n, files[n].length])));
const left = names.flatMap((n) => { const t = files[n].replace(/\/\/[^\n]*/g, ''), w = t.match(/\b(vec[234]|mix|fract|dFd[xy]|texture2D|gl_\w+|varying|attribute|diffuseColor|totalEmissiveRadiance)\b|\$\{|`/g) || [], count = (c) => t.split(c).length; return [...new Set(w)].map((q) => n + ': ' + q).concat(count('{') !== count('}') || count('(') !== count(')') ? [n + ': brackets'] : []); });
check('none of the editor\'s language left, every bracket shut', !left.length, left);
check('kept beside the Unity project, with their notes', names.concat('MBEdit.cginc', 'MBLight.cginc', 'MBLeaf.cginc', 'MBLeaf.shader').every((n) => fs.existsSync(path.join(DIR, n)) && fs.existsSync(path.join(DIR, n + '.meta'))));
// a wall's row is its material's own: nothing looked up by row, no list of rows, is left
{ const t = files['MBWall.shader'], bad = t.match(/uGrain\[|uWood\[|uRubble\[|uSharp\[|uHeight|USE_MAP/g) || []; check('walls: a material a row, the ground from their corners', !bad.length && /uRows \* \d+\.0/.test(t) && /vBW\.y - vGnd/.test(t), bad); }
// what is baked reaches every surface
{ const all = fs.readdirSync(DIR).filter((f) => f.endsWith('.shader') && f !== 'MBSky.shader'), not = all.filter((f) => { const t = fs.readFileSync(path.join(DIR, f), 'utf8'); return !/_SunE \(/.test(t) || !/mbLight\(|mbBaked\(|leafFill\(|IN\.lit\.rgb/.test(t); }); check('every surface takes the baked light', all.length >= 11 && !not.length, not); }
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
