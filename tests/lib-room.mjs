// Keeps the disk from filling up; every test and every run goes through here (harness.mjs, run.mjs).
//   1 a test's browser profile goes when the test ends (one left by a test that was stopped, at the next test)
//   2 pictures in tests/out go when they are a week old; what is to be kept goes in tests/out/keep
//   3 no test starts with less than 3 GB free, and no full run with less than 20 GB
//   4 no full run starts while a finished work folder is still there (tools/tidy.mjs)
import fs from 'node:fs';
import path from 'node:path';

export const NEED = { test: 3, run: 20 }, WEEK = 7 * 864e5, PIC = /\.(png|jpe?g|webp|gif)$/i;
export const freeGB = (dir) => { const s = fs.statfsSync(dir); return (s.bavail * s.bsize) / 1e9; };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
export const profileOf = (out, name) => path.join(out, `profile-${name}-p${process.pid}`);
export const drop = (dir) => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); return true; } catch (e) { return false; } }; // (still held: the next test has it)

// profiles nobody is using, and pictures older than `age`; how many of each went
export function sweep(out, age = WEEK, now = Date.now()) {
  const n = { profiles: 0, pictures: 0 };
  const walk = (dir, top) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isSymbolicLink()) continue;
      if (e.isDirectory()) {
        if (top && e.name === 'keep') continue;
        if (top && e.name.startsWith('profile-')) {
          const pid = /-p(\d+)$/.exec(e.name); let old = false; try { old = now - fs.statSync(f).mtimeMs > 6 * 36e5; } catch (x) { continue; }
          if ((pid ? !alive(+pid[1]) : old) && drop(f)) n.profiles++; // (no number: from before this rule, and not touched for hours)
        } else walk(f, false);
      } else if (PIC.test(e.name)) try { if (now - fs.statSync(f).mtimeMs > age) { fs.unlinkSync(f); n.pictures++; } } catch (x) { /* another run had it */ }
    }
  };
  if (fs.existsSync(out)) walk(out, true);
  return n;
}

// room for what is about to start, or an error that says what to do
export function needRoom(out, gb, free = freeGB) {
  if (free(out) >= gb) return;
  sweep(out);
  const f = free(out);
  if (f < gb) throw new Error(`only ${f.toFixed(1)} GB free on this drive, ${gb} needed: make room first (node tools/tidy.mjs lists what can go)`);
}
