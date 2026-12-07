// Polygon operations (union, difference, buffer, inset) on top of the vendored Clipper library.
// A "shape" is {polygon: [[x,y],...], holes: [[[x,y],...], ...]} in meters.
(function () {
  const MB = window.MB;
  const C = window.ClipperLib;
  const P = (MB.poly = {});
  const SC = 100; // Clipper works in integers: centimeters

  const toC = (ring) => ring.map((p) => ({ X: Math.round(p[0] * SC), Y: Math.round(p[1] * SC) }));
  const fromC = (path) => path.map((p) => [p.X / SC, p.Y / SC]);

  P.area = function (ring) {
    let a = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    return a / 2; // positive = counter-clockwise
  };
  P.shapeArea = (s) => Math.abs(P.area(s.polygon)) - (s.holes || []).reduce((a, h) => a + Math.abs(P.area(h)), 0);
  P.centroid = function (ring) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
      a += f;
      cx += (ring[j][0] + ring[i][0]) * f;
      cy += (ring[j][1] + ring[i][1]) * f;
    }
    if (Math.abs(a) < 1e-9) return ring[0].slice();
    return [cx / (3 * a), cy / (3 * a)];
  };
  P.inShape = function (s, x, y) {
    if (!MB.geom.pointInPoly(s.polygon, x, y)) return false;
    for (const h of s.holes || []) if (MB.geom.pointInPoly(h, x, y)) return false;
    return true;
  };
  P.circle = function (x, y, r, n) {
    const out = [];
    n = n || 24;
    for (let i = 0; i < n; i++) out.push([x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * r]);
    return out;
  };

  function addShapes(clipper, shapes, type) {
    for (const s of shapes) {
      const outer = toC(s.polygon);
      if (outer.length < 3) continue;
      if (!C.Clipper.Orientation(outer)) outer.reverse();
      clipper.AddPath(outer, type, true);
      for (const h of s.holes || []) {
        const hole = toC(h);
        if (hole.length < 3) continue;
        if (C.Clipper.Orientation(hole)) hole.reverse();
        clipper.AddPath(hole, type, true);
      }
    }
  }
  function treeToShapes(tree, minArea) {
    const out = [];
    for (const ex of C.JS.PolyTreeToExPolygons(tree)) {
      const polygon = fromC(C.Clipper.CleanPolygon(ex.outer, 3));
      if (polygon.length < 3) continue;
      const holes = ex.holes.map((h) => fromC(C.Clipper.CleanPolygon(h, 3))).filter((h) => h.length >= 3 && Math.abs(P.area(h)) >= 1);
      const s = { polygon, holes };
      if (P.shapeArea(s) >= (minArea == null ? 1 : minArea)) out.push(s);
    }
    return out;
  }
  function run(clipType, subj, clip, minArea) {
    const c = new C.Clipper();
    addShapes(c, subj, C.PolyType.ptSubject);
    if (clip) addShapes(c, clip, C.PolyType.ptClip);
    const tree = new C.PolyTree();
    c.Execute(clipType, tree, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    return treeToShapes(tree, minArea);
  }
  P.union = (shapes, minArea) => run(C.ClipType.ctUnion, shapes, null, minArea);
  P.diff = (subj, clip, minArea) => run(C.ClipType.ctDifference, subj, clip, minArea);
  P.intersect = (subj, clip, minArea) => run(C.ClipType.ctIntersection, subj, clip, minArea);

  // Thicken an open polyline into shapes (round ends and joins).
  P.buffer = function (polyline, r) {
    const co = new C.ClipperOffset(2, 0.25 * SC);
    co.AddPath(toC(polyline), C.JoinType.jtRound, polyline.length === 1 ? C.EndType.etOpenRound : C.EndType.etOpenRound);
    const tree = new C.PolyTree();
    co.Execute(tree, r * SC);
    return treeToShapes(tree, 0);
  };
  // Grow (d > 0) or shrink (d < 0) closed shapes. Shrinking can split a shape or make it vanish.
  P.offset = function (shapes, d, round) {
    const co = new C.ClipperOffset(3, 0.25 * SC);
    for (const s of shapes) {
      const outer = toC(s.polygon);
      if (!C.Clipper.Orientation(outer)) outer.reverse();
      co.AddPath(outer, round ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon);
      for (const h of s.holes || []) {
        const hole = toC(h);
        if (C.Clipper.Orientation(hole)) hole.reverse();
        co.AddPath(hole, round ? C.JoinType.jtRound : C.JoinType.jtMiter, C.EndType.etClosedPolygon);
      }
    }
    const tree = new C.PolyTree();
    co.Execute(tree, d * SC);
    return treeToShapes(tree, 0);
  };

  P.bbox = (s) => MB.geom.bbox(s.polygon);
  P.round = (ring) => ring.map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);

  // Trace a shape into a canvas path (use ctx.fill('evenodd') so holes stay open).
  P.trace = function (ctx, s) {
    const ring = (r) => {
      ctx.moveTo(r[0][0], r[0][1]);
      for (let i = 1; i < r.length; i++) ctx.lineTo(r[i][0], r[i][1]);
      ctx.closePath();
    };
    ring(s.polygon);
    for (const h of s.holes || []) ring(h);
  };
})();
