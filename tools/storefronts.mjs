// Checks a pack's storefronts against the rules in js/storefront-rules.js (the same check the tests run):
//   node tools/storefronts.mjs              every pack
//   node tools/storefronts.mjs nola nyc     packs with that in the name        --seeds 8   more of each type
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tests');
process.exit(spawnSync(process.execPath, [path.join(dir, 'storefronts.mjs'), ...process.argv.slice(2)], { cwd: dir, stdio: 'inherit' }).status ?? 1);
