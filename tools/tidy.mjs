// Work folders (git worktrees) of this project: which are finished, and taking one away safely.
//   node tools/tidy.mjs                 the list
//   node tools/tidy.mjs sweep           this folder's old test pictures and browser profiles
//   node tools/tidy.mjs remove <folder> one that is finished (its commits stay in git)
// The rules: one work folder a chat and one for the shared batch; when its work is live (in origin/main) the folder goes.
// Finished = all its commits are live, nothing uncommitted, nothing of its own that git does not have, not used for a day.
// A full test run does not start while one is there (tests/run.mjs). Take away your own; ask the owner about any other.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sweep, freeGB } from '../tests/lib-room.mjs';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DAY = 864e5;
const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const THROWAWAY = /^tests\/(out|node_modules)\/?$|^tests\/package-lock\.json$/;

export function folders(app = APP) {
  const all = git(app, 'worktree', 'list', '--porcelain').split(/\r?\n\r?\n/).map((s) => ({ dir: (/^worktree (.*)$/m.exec(s) || [])[1], branch: ((/^branch refs\/heads\/(.*)$/m.exec(s) || [])[1]) || '(none)' })).filter((w) => w.dir);
  return all.map((w, i) => {
    if (i === 0) return { ...w, why: 'the main folder' };
    if (!fs.existsSync(w.dir)) return { ...w, why: 'already gone (git worktree prune)' };
    try {
      const ahead = +git(w.dir, 'rev-list', '--count', 'origin/main..HEAD'); if (ahead) return { ...w, why: `${ahead} commits not live yet` };
      const own = git(w.dir, 'status', '--porcelain', '--ignored').split(/\r?\n/).filter(Boolean).map((l) => [l.slice(0, 2), l.replace(/^\S+\s+/, '')]).filter(([k, f]) => !(k === '!!' && THROWAWAY.test(f)));
      if (own.length) return { ...w, why: `${own.length} files git does not have, such as ${own[0][1]}` };
      const used = fs.statSync(path.join(git(w.dir, 'rev-parse', '--absolute-git-dir'), 'logs', 'HEAD')).mtimeMs; if (Date.now() - used < DAY) return { ...w, why: 'used in the last day' };
      return { ...w, finished: true, why: 'finished: all of it is live' };
    } catch (e) { return { ...w, why: 'could not be read' }; }
  });
}

function remove(name) {
  const w = folders().find((q) => path.basename(q.dir) === path.basename(name));
  if (!w) throw new Error('no work folder ' + name);
  if (!w.finished) throw new Error(`${w.dir} stays: ${w.why}`);
  // (tests/node_modules may be a link to a shared copy: the link goes, never what it points to)
  const nm = path.join(w.dir, 'tests', 'node_modules'); let st = null; try { st = fs.lstatSync(nm); } catch (e) { /* none */ }
  if (st && st.isSymbolicLink()) { try { fs.rmdirSync(nm); } catch (e) { fs.unlinkSync(nm); } if (fs.existsSync(nm)) throw new Error('the link ' + nm + ' would not go: nothing removed'); }
  git(APP, 'worktree', 'remove', '--force', w.dir); // (--force: for the ignored test output looked at above)
  console.log('removed', w.dir, '- its commits stay on branch', w.branch);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, name] = process.argv.slice(2);
  try {
    if (cmd === 'remove') remove(name || '');
    else if (cmd === 'sweep') { const n = sweep(path.join(APP, 'tests', 'out')); console.log(`${n.profiles} browser profiles and ${n.pictures} old pictures gone, ${freeGB(APP).toFixed(0)} GB free`); }
    else { for (const w of folders()) console.log((w.finished ? 'REMOVE ' : 'keep   ') + w.dir + ' [' + w.branch + '] ' + w.why); console.log(freeGB(APP).toFixed(0) + ' GB free'); }
  } catch (e) { console.error(e.message); process.exit(1); }
}
