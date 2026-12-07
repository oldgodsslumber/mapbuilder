// Surfaces: ground coverings painted with a brush or clicked out as a polygon: wooden docks,
// gravel, concrete, mud and the like. Decoration only: lots and roads take no notice of them,
// though fill trees keep off them. Stored in world.surfaces as {id, polygon, holes?, kind, angle?}.
// pat: the pattern the 3D view draws. raised: metres the top stands above the water (docks).
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc;
  const S = (MB.surfaces = { PATH: 'surfaces' });

  S.TYPES = [
    { id: 'dock', group: 'Wood', name: 'Wooden dock', pat: 'plank', color: '#8a6d4b', raised: 0.6 },
    { id: 'boardwalk', group: 'Wood', name: 'Boardwalk', pat: 'plank', color: '#a39c8e' },
    { id: 'decking', group: 'Wood', name: 'Wood decking', pat: 'plank', color: '#9c6b43' },
    { id: 'concrete', group: 'Paved', name: 'Concrete', pat: 'concrete', color: '#b3b0a8' },
    { id: 'asphalt', group: 'Paved', name: 'Asphalt', pat: 'asphalt', color: '#55585e' },
    { id: 'cobblestone', group: 'Paved', name: 'Cobblestone', pat: 'cobble', color: '#827c74' },
    { id: 'brick', group: 'Paved', name: 'Brick paving', pat: 'brick', color: '#9c5a46' },
    { id: 'flagstone', group: 'Paved', name: 'Flagstone', pat: 'flag', color: '#96928a' },
    { id: 'gravel', group: 'Loose', name: 'Gravel', pat: 'gravel', color: '#aaa499' },
    { id: 'sand', group: 'Loose', name: 'Sand', pat: 'sand', color: '#d9c99c' },
    { id: 'dirt', group: 'Loose', name: 'Bare dirt', pat: 'dirt', color: '#8b7150' },
    { id: 'mud', group: 'Loose', name: 'Mud', pat: 'mud', color: '#5e4c39' },
    { id: 'mulch', group: 'Loose', name: 'Bark mulch', pat: 'mulch', color: '#6b4a33' },
  ];
  S.PATS = ['plank', 'gravel', 'concrete', 'asphalt', 'cobble', 'brick', 'flag', 'sand', 'dirt', 'mud', 'mulch'];
  S.type = (s) => S.TYPES.find((t) => t.id === (s && s.kind)) || S.TYPES[3];
  // The direction the pattern runs, radians: the one set by hand, or along the longest side.
  S.angle = function (s) {
    if (s.angle != null) return (s.angle * Math.PI) / 180;
    let best = 0, ang = 0;
    const p = s.polygon;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best) {
        best = l;
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      }
    }
    return ang;
  };

  MB.areas.define({
    id: 'surfaces', name: 'Surfaces', order: 24, pickOrder: 43, path: S.PATH, field: 'kind', idPrefix: 'sf', optKey: 'surf', alpha: 0.95, fieldLabel: 'Surface',
    kinds: () => S.TYPES.map((t) => ({ id: t.id, name: t.name, group: t.group, color: t.color, edge: 'rgba(0,0,0,0.45)' })),
    make: (kind) => ({ kind }),
    inspectExtra(objs) {
      const ui = MB.ui;
      const angs = new Set(objs.map((o) => (o.angle == null ? null : o.angle)));
      const shown = angs.size === 1 && [...angs][0] != null ? [...angs][0] : Math.round((((S.angle(objs[0]) * 180) / Math.PI) % 180 + 180) % 180);
      return [
        ui.field('Pattern angle (°)', ui.num(shown, { min: 0, max: 179, step: 5 }, (v) => v != null && !isNaN(v) && D.transact('Turn pattern', () => objs.forEach((o) => D.update(S.PATH, o.id, { angle: U.clamp(Math.round(v), 0, 179) }))))),
        ui.note('Surfaces show their texture in the 3D view: boards, joints and stones run along the longest side unless you set an angle. A wooden dock stands on piles just above the water; every other surface lies on the ground. Roads, sidewalks and driveways are drawn over them.'),
      ];
    },
    tool: {
      id: 'surface', name: 'Surfaces', short: 'Surface', key: 'j', group: 'land', mode: 'polygon', brushMin: 1,
      icon: '<path d="M3 6h18M3 10h18M3 14h18M3 18h18M8 6v4M15 10v4M10 14v4M17 6v4M6 10v4M18 14v4"/>',
    },
  });
})();
