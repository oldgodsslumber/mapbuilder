// The furniture catalog still makes what its version says (js/catalog/versions.js): a placed chair must
// not change because its code did (ROOMS_AND_FOUNDRY_PREP_PLAN.md step 0). Changed on purpose: run
//   node tools/catalog-version.mjs --freeze
// which keeps the old version's files for the rooms made with it. The kept versions are all there and
// still make the sample rooms.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { load, prints, rooms, changed } from '../tools/catalog-version.mjs';
const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
let failed = 0;
const check = (label, ok, d) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + label + (d !== undefined ? '  -> ' + JSON.stringify(d) : '')); };
const V = JSON.parse(read('js/catalog/versions.js').match(/catalogVersions = (.*);/)[1]), rm = rooms();
const diff = changed(prints(load(read), rm));
check('version ' + V.now + ' makes the same shapes, materials and rooms (else: node tools/catalog-version.mjs --freeze)', !diff.length, diff.slice(0, 20));
const lost = Object.entries(V.old).flatMap(([v, fs2]) => fs2.filter((f) => !fs.existsSync(path.join(APP, 'js/catalog/files', f))).map((f) => v + ':' + f));
check('every older version\'s files are kept', !lost.length, lost);
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exit(failed ? 1 : 0);
