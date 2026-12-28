// A port of its own for every test: one the system says is free, so suites in other worktrees never meet.
// MB_TEST_PORT names one instead; if it is taken the test stops, it never uses another program's server.
import net from 'node:net';

const ask = (port) => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.once('error', reject);
  s.listen(port, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
});
export async function ownPort() {
  const want = +(process.env.MB_TEST_PORT || 0);
  try { return await ask(want); } catch (e) { throw new Error(`port ${want} is taken by another program (${e.code}): leave MB_TEST_PORT out to get a free one`); }
}
