// Golf courses: tee boxes, fairways, greens, rough and bunkers, painted with a brush or clicked out
// as polygons on a layer of their own (Landscape tab). Like greenery, each spot is one kind: paint
// a green inside a fairway and it is cut out of the fairway. The 3D view draws each kind's grass
// (fairway mown in wide stripes, a green fine and close, rough long and tufty, bunkers of pale sand)
// and a flagstick on every green. Stored in world.golf as {id, polygon, holes?, kind}.
(function () {
  const MB = window.MB;
  const D = MB.doc, P = MB.poly, G = MB.geom, V = MB.view;
  const Gf = (MB.golf = { PATH: 'golf' });

  // pat: the 3D view's pattern (surfaces.js S.PATS); trees: fill trees may stand in it
  Gf.KINDS = [
    { id: 'fairway', name: 'Fairway', color: '#6fae4f', pat: 'fairway' },
    { id: 'green', name: 'Green', color: '#86c95e', pat: 'green' },
    { id: 'tee', name: 'Tee box', color: '#78b856', pat: 'tee' },
    { id: 'rough', name: 'Rough', color: '#4e7f38', pat: 'rough', trees: true },
    { id: 'bunker', name: 'Bunker', color: '#e9dcb3', pat: 'sand' },
  ];
  Gf.kind = (a) => Gf.KINDS.find((k) => k.id === (a && a.kind)) || Gf.KINDS[0];

  // The golf ground as surfaces for the 3D view (like sports.js Sp.surfaces): each area drawn in
  // its kind's pattern and colour. Stripes run along the longest side (surfaces.js S.angle).
  Gf.surfaces = () => D.list(Gf.PATH).filter((a) => a.polygon && a.polygon.length > 2).map((a) => {
    const k = Gf.kind(a);
    return { polygon: a.polygon, holes: a.holes, _type: { pat: k.pat, color: k.color, lift: { fairway: 0.008, tee: 0.016, green: 0.016, bunker: 0.024 }[k.id] || 0 } }; // (one laid over another shows the finer cut)
  });
  // Where a green's flag stands: in its middle (pulled inside a bent green), one per green.
  Gf.pin = function (a) {
    const shape = { polygon: a.polygon, holes: a.holes || [] };
    const c = P.centroid(a.polygon);
    if (P.inShape(shape, c[0], c[1])) return c;
    // a crescent green: the inside point nearest its middle, on a coarse grid
    const b = G.bbox(a.polygon);
    let best = null, bd = Infinity;
    for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
      const x = b[0] + ((b[2] - b[0]) * i) / 12, y = b[1] + ((b[3] - b[1]) * j) / 12;
      const d = Math.hypot(x - c[0], y - c[1]);
      if (d < bd && P.inShape(shape, x, y)) (bd = d), (best = [x, y]);
    }
    return best;
  };
  // Areas fill trees keep out of (all but the rough): [{shape, box}]
  Gf.treeBlocks = () => D.list(Gf.PATH).filter((a) => !Gf.kind(a).trees && a.polygon && a.polygon.length > 2).map((a) => ({ shape: { polygon: a.polygon, holes: a.holes || [] }, box: MB.areas.box(a) }));

  MB.areas.define({
    id: 'golf', name: 'Golf course', order: 21, path: Gf.PATH, field: 'kind', idPrefix: 'gc', optKey: 'golf', alpha: 0.85,
    kinds: () => Gf.KINDS,
    make: (kind) => ({ kind }),
    // a small flag on each green, once it is big enough on screen to tell
    drawExtra(ctx) {
      if (V.cam.zoom < 0.6) return;
      const b = V.bounds();
      for (const a of D.list(Gf.PATH)) {
        if (a.kind !== 'green' || !G.boxOverlap(MB.areas.box(a), b)) continue;
        const p = Gf.pin(a);
        if (!p) continue;
        const [x, y] = V.w2s(p[0], p[1]);
        ctx.strokeStyle = '#f4f4f0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 14);
        ctx.stroke();
        ctx.fillStyle = '#d23a2e';
        ctx.beginPath();
        ctx.moveTo(x, y - 14);
        ctx.lineTo(x + 9, y - 11);
        ctx.lineTo(x, y - 8);
        ctx.fill();
        ctx.fillStyle = '#1d1f1c';
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    tool: {
      id: 'golf', name: 'Golf course', short: 'Golf', key: 'x', group: 'nature',
      icon: '<path d="M7 21V3l10 4-10 4"/><path d="M3 21h10"/>',
      inspector() {
        const ui = MB.ui;
        return [
          ui.title('Golf course'),
          ui.note('Paint or click out the fairway first, then the green, tee box and bunkers on top: each is cut out of what it covers. Rough frames the holes; trees may grow in it but not on the fairways, greens, tees or bunkers.'),
          ui.note('Each green gets a flagstick in its middle. Water hazards are drawn with the Water tool, cart paths with Footpaths.'),
        ];
      },
    },
  });
})();
