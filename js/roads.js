// The road graph plus what is specific to roads: road types, cross-sections and lanes.
(function () {
  const MB = window.MB;
  const D = MB.doc;
  const TYPES = 'styleLibrary.roadTypes';
  const PARKING_W = 2.4;
  const FALLBACK_TYPE = { id: '?', name: 'Unknown', surface: 'asphalt', lanes: 2, lanesMin: 1, lanesMax: 8, oneWay: false, laneWidth: 3, sidewalk: 0, parking: 'none', median: 0, shoulder: 0, centerLine: 'none', speedLimitMph: 25 };

  const R = (MB.roads = MB.makeGraph({
    name: 'roads', NODES: 'roads.nodes', SEGS: 'roads.segments', nodePrefix: 'n', segPrefix: 's',
    halfWidth: (s) => R.dims(s).roadway / 2,
  }));
  R.TYPES = TYPES;

  R.type = (seg) => D.get(TYPES, seg.roadType) || FALLBACK_TYPE;

  // Cross-section of a segment in meters.
  R.dims = function (seg, type) {
    const t = type || R.type(seg);
    const lanes = seg && seg.lanes != null ? seg.lanes : t.lanes;
    const parking = t.parking === 'both' ? 2 * PARKING_W : t.parking === 'one' ? PARKING_W : 0;
    const travel = lanes * t.laneWidth + (t.median || 0);
    const roadway = travel + parking + 2 * (t.shoulder || 0);
    return { lanes, travel, parking, roadway, total: roadway + 2 * (t.sidewalk || 0) };
  };

  R.speedLimit = (seg) => (seg.speedLimitMph != null ? seg.speedLimitMph : R.type(seg).speedLimitMph);

  // Traffic lanes of a segment: [{dir: 1 (from->to) | -1, index, offset}] where offset is meters
  // to the left of the centerline (negative = right). Index counts outward from the center.
  R.lanes = function (seg) {
    const t = R.type(seg), d = R.dims(seg, t);
    const out = [];
    if (t.oneWay) {
      for (let i = 0; i < d.lanes; i++) out.push({ dir: 1, index: i, offset: (d.lanes / 2 - i - 0.5) * t.laneWidth });
    } else if (d.lanes < 2) {
      out.push({ dir: 1, index: 0, offset: 0 }, { dir: -1, index: 0, offset: 0 }); // one shared lane
    } else {
      const per = Math.floor(d.lanes / 2);
      for (let i = 0; i < per; i++) {
        const off = (t.median || 0) / 2 + (i + 0.5) * t.laneWidth;
        out.push({ dir: 1, index: i, offset: -off }, { dir: -1, index: i, offset: off });
      }
    }
    return out;
  };

  R.addRoad = function (startSnap, endSnap, ctrl, roadType, props) {
    return R.addPath(startSnap, endSnap, ctrl, Object.assign({ roadType, lanes: null, speedLimitMph: null }, props || {}));
  };
})();
