// Docks and ferry landings with a planned lot keep what they have out over the water: a pier or slip from the quay's edge,
// clear of the hoists, with bollards; none of it where the quay has no water behind it.   node tests/utility-water.mjs
import { app, street } from './app-node.mjs';
const { MB } = await app(), D = MB.doc, B = MB.buildings, T0 = D.newWorld('w').styleLibrary.buildingTypes; let bad = 0;
const real = { b: B.waterBehind, n: B.nearWater, w: B.wetAt, d: MB.surfaces.deckLevel };
for (const wet of [true, false]) {
  Object.assign(B, wet ? { waterBehind: () => ({ start: 60 }), nearWater: () => true, wetAt: () => true } : { waterBehind: real.b, nearWater: real.n, wetAt: real.w }); MB.surfaces.deckLevel = wet ? () => 1.2 : real.d;
  for (const id of ['cne-fish-pier', 'sgf-shrimp-dock', 'pnw-ferry-terminal', 'sgf-ferry-landing']) for (const [b] of street(MB, id, T0.find((q) => q.id === id).fills[0], 4)) {
    const y = MB.furniture.yard(b), q = y.industry && y.industry.lot.find((a) => a.kind === 'quay'), P = y.pier, why = []; if (!q) why.push('no quay');
    else if (!wet) { if (P) why.push('a pier over dry land'); } else if (!P) why.push('no pier'); else {
      if (P.u0 < q.rect[0] - 0.01 || P.u1 > q.rect[2] + 0.01) why.push('off the quay'); if (Math.abs(P.v0 - q.rect[3]) > 0.5) why.push('not from its edge');
      if (y.industry.kind === 'dock') for (const r of q.fit || []) { const u = (r[0] + r[2]) / 2; if (u > P.u0 && u < P.u1) why.push('a hoist where the pier starts'); } else { const r = q.fit[0]; if (r[0] < P.u0 - 0.6 || r[2] > P.u1 + 0.6) why.push('the ramp does not lead on to it'); }
      if (!y.props.some((o) => o.t === 'bollard')) why.push('no bollards'); }
    if (why.length) bad++, console.log('FAIL', id, wet ? 'by water' : 'dry', why.join('; '));
  }
}
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
