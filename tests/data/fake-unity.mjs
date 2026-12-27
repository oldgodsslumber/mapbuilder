// A stand-in for Unity (tests/unity-server.mjs): does what the pack's text says.
import fs from 'node:fs';
import path from 'node:path';
const arg = (n) => process.argv[process.argv.indexOf(n) + 1], say = (s) => fs.appendFileSync(arg('-mbProgress'), s + '\n');
const what = fs.readFileSync(arg('-mbPack'), 'utf8');
say('Reading the section');
if (what === 'slow') setTimeout(() => {}, 60000);
else if (what === 'fail') { say('ERROR no such shader'); process.exitCode = 1; } else {
  for (const e of ['.assetbundle', '.jpg']) fs.writeFileSync(path.join(arg('-mbOut'), arg('-mbName') + e), 'bundle');
  say('DONE');
}
