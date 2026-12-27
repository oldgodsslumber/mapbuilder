// People, saved as reusable designs in world.personDesigns and placed with the Objects tool like
// vehicles. A design picks a body frame (man or woman), its sliders, one kit piece per slot (hair,
// facial hair, top, bottom, shoes), a colour per role and a height:
//
//   { id, name,
//     body:   { frame: 'man' | 'woman', height: 1.76,           // top of the head, metres
//               muscle: 0, breasts: 0,                         // sliders, -1..1 (breasts: woman)
//               face: 'reg' },                                 // optional: a face from js/person-faces.js
//     parts:  { hair (or null: bald), facialHair (or null), top, outer, bottom, socks, shoes }, // kit piece ids (null: none)
//     colors: { skin, hair, underwear, top, top2, detail, outer, bottom, socks, shoes, sole },
//     pose:   'stand' }
//
// The pieces come from js/person-kit.js (made by tools/person_kit.py): rigged, flat-coloured
// parts on one skeleton, each in three levels of detail (lod 0 full, 1 for the map, 2 far off),
// with a baked brightness per triangle and morph shapes for the sliders. A person is built by posing the chosen pieces with
// their bone weights (the kit's standing pose), so it costs the 3D view no extra draw calls, and
// written out for engines as a rigged glTF (PD.riggedGlb) with the skeleton, the weights, one
// material per colour role and the standing pose as a one-frame clip.
//
// The building functions (PD.build, PD.palette, PD.riggedGlb, PD.pieces) use only the kit and the
// design record, so another app can load person-kit.js + this file and rebuild the people of a
// map without the rest of the editor.
//
// Local frame matches the vehicles: x across, y up, z forward (the person faces +z), metres,
// feet on y = 0 between them.
(function () {
  const MB = (window.MB = window.MB || {});
  const PD = (MB.personDesigns = {});
  const PATH = 'personDesigns';
  PD.PATH = PATH;
  PD.PREFIX = 'pdesign:';
  // Local transforms for the relaxed Stand only. Keep bind and animated clips intact.
  const relaxedStand = {"man":{"1":[1.0,0.0,0.0,0.0,0.0,0.436949,0.899487,0.0,0.0,-0.899487,0.436949,0.0,0.0,-0.00014580559804152965,0.922999,1.0],"2":[1.0,0.0,0.0,0.0,0.0,0.76515589,0.64384487,0.0,0.0,-0.64384487,0.76515589,0.0,0.0,0.091757,0.00929,1.0],"3":[1.0,0.0,0.0,0.0,0.0,0.9823529,-0.18703906,0.0,0.0,0.18703906,0.9823529,0.0,0.0,0.070082,-0.00688,1.0],"4":[1.0,0.0,0.0,0.0,0.0,0.99680902,-0.07982844,0.0,0.0,0.07982844,0.99680902,0.0,0.0,0.060335,-0.009751,1.0],"5":[-0.148767,-0.988846,-0.007158,0.0,0.98846,-0.148492,-0.029956,0.0,0.028559,-0.011532,0.999526,0.0,0.022854,0.263415,0.070184,1.0],"6":[0.35269844,-0.88904821,-0.29188686,0.0,0.90846439,0.4000945,-0.12089761,0.0,0.22426531,-0.22252919,0.94877972,0.0,0.004408,0.165918,-0.00264,1.0],"7":[0.95814088,-0.18982682,0.21431664,0.0,0.10289775,0.92689044,0.36095283,0.0,-0.26716633,-0.3237909,0.90762419,0.0,0.002759,0.251485,-0.003138,1.0],"24":[-0.148767,0.988846,0.007158,0.0,-0.98846,-0.148492,-0.029956,0.0,-0.028559,-0.011532,0.999526,0.0,-0.022854,0.263415,0.070184,1.0],"25":[0.42505496,0.83325034,-0.35358371,0.0,-0.90441107,0.40692985,-0.12825623,0.0,0.03701539,0.37430189,0.92656694,0.0,-0.004408,0.165918,-0.00264,1.0],"26":[0.94084558,0.33830316,0.01897729,0.0,-0.33353295,0.91479935,0.22780952,0.0,0.05970844,-0.2206638,0.97352074,0.0,-0.002759,0.251485,-0.003138,1.0],"43":[1.0,0.0,0.0,0.0,0.0,0.92553417,0.37866423,0.0,0.0,-0.37866423,0.92553417,0.0,0.0,0.338465,0.063821,1.0],"44":[1.0,0.0,0.0,0.0,0.0,0.915317,-0.402734,0.0,0.0,0.402734,0.915317,0.0,0.0,0.103169,-0.001641,1.0],"45":[0.89618096,0.19112143,-0.40041537,0.0,0.04629588,-0.93782299,-0.34401383,0.0,-0.44126628,0.28976128,-0.84930523,0.0,0.108532,-0.000234,-0.011801,1.0],"46":[0.89559081,0.01492944,-0.44462778,0.0,0.05110621,0.98936774,0.13615983,0.0,0.441934,-0.14466655,0.88530559,0.0,-0.000595,0.417643,0.000276,1.0],"47":[0.99089038,-0.05504651,0.12290884,0.0,0.13464754,0.42265331,-0.89623329,0.0,-0.00261387,0.90461811,0.42621503,0.0,0.005832,0.435053,-0.003792,1.0],"48":[0.998192,0.052454,-0.029339,0.0,-0.060088,0.860794,-0.505395,0.0,-0.001255,0.506244,0.862389,0.0,-0.001673,0.140523,-0.001371,1.0],"49":[0.89435059,-0.21464695,0.39250972,0.0,-0.04647744,-0.91721096,-0.39568255,0.0,0.44494539,0.33563618,-0.8302824,0.0,-0.108532,-0.000234,-0.011801,1.0],"50":[0.89564529,-0.01469144,0.44452596,0.0,-0.05133138,0.98936142,0.13612104,0.0,-0.44179747,-0.14473412,0.88536269,0.0,0.000595,0.417643,0.000276,1.0],"51":[0.99119716,0.04819665,-0.12331147,0.0,-0.1323864,0.37211822,-0.91869579,0.0,0.00160886,0.92693304,0.37522309,0.0,-0.005832,0.435053,-0.003792,1.0],"52":[0.998192,-0.052454,0.029339,0.0,0.060088,0.860794,-0.505395,0.0,0.001255,0.506244,0.862389,0.0,0.001673,0.140523,-0.001371,1.0]},"woman":{"1":[1.0,0.0,0.0,0.0,0.0,0.436949,0.899487,0.0,0.0,-0.899487,0.436949,0.0,0.0,-0.021001762272859423,0.826229,1.0],"2":[1.0,0.0,0.0,0.0,0.0,0.76515589,0.64384487,0.0,0.0,-0.64384487,0.76515589,0.0,0.0,0.084137,-0.009331,1.0],"3":[1.0,0.0,0.0,0.0,0.0,0.9823529,-0.18703906,0.0,0.0,0.18703906,0.9823529,0.0,0.0,0.066131,0.007046,1.0],"4":[1.0,0.0,0.0,0.0,0.0,0.99680902,-0.07982844,0.0,0.0,0.07982844,0.99680902,0.0,0.0,0.090531,0.009912,1.0],"5":[-0.148767,-0.988846,-0.007158,0.0,0.98846,-0.148492,-0.029956,0.0,0.028559,-0.011532,0.999526,0.0,0.022774,0.225996,0.026364,1.0],"6":[0.33522353,-0.90021092,-0.27793281,0.0,0.91007012,0.3857147,-0.15164404,0.0,0.24371472,-0.20210469,0.94855287,0.0,-0.004989,0.131824,0.001652,1.0],"7":[0.98101969,-0.10954649,0.15999936,0.0,0.02131962,0.88106278,0.47251839,0.0,-0.19273216,-0.46013918,0.86667531,0.0,-0.002603,0.232232,0.003082,1.0],"24":[-0.148767,0.988846,0.007158,0.0,-0.98846,-0.148492,-0.029956,0.0,-0.028559,-0.011532,0.999526,0.0,-0.022774,0.225996,0.026364,1.0],"25":[0.40456247,0.83753635,-0.3672364,0.0,-0.91432508,0.37850539,-0.14401909,0.0,0.0183793,0.39404044,0.91890841,0.0,0.004989,0.131824,0.001652,1.0],"26":[0.9621041,0.2586158,0.08644537,0.0,-0.27231104,0.894758,0.35391386,0.0,0.01418007,-0.36404184,0.93127409,0.0,0.002603,0.232232,0.003082,1.0],"43":[1.0,0.0,0.0,0.0,0.0,0.92553417,0.37866423,0.0,0.0,-0.37866423,0.92553417,0.0,0.0,0.295369,0.008375,1.0],"44":[1.0,0.0,0.0,0.0,0.0,0.915317,-0.402734,0.0,0.0,0.402734,0.915317,0.0,0.0,0.113109,0.001046,1.0],"45":[0.89634166,0.18779509,-0.4016277,0.0,0.04276032,-0.93825827,-0.34328379,0.0,-0.44129664,0.29052605,-0.84902814,0.0,0.094582,-0.00776,-0.010221,1.0],"46":[0.89413768,-0.01585609,-0.44751097,0.0,0.07045482,0.99190699,0.10562407,0.0,0.44221528,-0.1259717,0.88801852,0.0,0.000789,0.372281,-5.7e-05,1.0],"47":[0.99211973,-0.03024887,0.12158893,0.0,0.12232855,0.44377281,-0.88775063,0.0,-0.02710504,0.89562862,0.44397619,0.0,-0.005321,0.379089,0.004173,1.0],"48":[0.998192,0.052454,-0.029339,0.0,-0.060088,0.860794,-0.505395,0.0,-0.001255,0.506244,0.862389,0.0,0.001564,0.122746,0.001405,1.0],"49":[0.89446817,-0.21142637,0.393987,0.0,-0.04294545,-0.91769248,-0.39496452,0.0,0.44506394,0.33636335,-0.82992451,0.0,-0.094582,-0.00776,-0.010221,1.0],"50":[0.8938031,0.01598912,0.44817411,0.0,-0.07068213,0.9918961,0.10557447,0.0,-0.44285491,-0.12604062,0.88768992,0.0,-0.000789,0.372281,-5.7e-05,1.0],"51":[0.9921449,0.02341211,-0.12288519,0.0,-0.12213772,0.39365606,-0.9111077,0.0,0.0270441,0.91895952,0.39342342,0.0,0.005321,0.379089,0.004173,1.0],"52":[0.998192,-0.052454,0.029339,0.0,0.060088,0.860794,-0.505395,0.0,0.001255,0.506244,0.862389,0.0,-0.001564,0.122746,0.001405,1.0]}};
  let posedKit;
  const community = MB.personMakeHuman;
  const extraSlots = [
    ['hat', 'Hat'], ['glasses', 'Glasses'], ['mask', 'Mask'], ['earrings', 'Earrings'],
    ['earLeft', 'Left ear'], ['earRight', 'Right ear'], ['piercing', 'Piercing'], ['neckwear', 'Neckwear'],
    ['ring', 'Ring'], ['handwear', 'Gloves'], ['wristwear', 'Wristwear'], ['outfit', 'Outfit'],
    ['underlayer', 'Underwear'], ['equipment', 'Equipment'], ['horns', 'Horns'], ['tail', 'Tail'],
    ['wings', 'Wings'], ['nails', 'Nails'], ['brows', 'Brows'], ['lashes', 'Lashes'],
    ['eyeMesh', 'Eye mesh'], ['teeth', 'Teeth'], ['tongue', 'Tongue'],
    ['bodyProxy', 'Alternate body mesh'], ['fur', 'Fur'],
  ];
  const extraSlotIDs = new Set(extraSlots.map(([slot]) => slot));
  const kit = () => {
    const source = MB.personKit;
    if (source && posedKit !== source) {
      for (const [frame, transforms] of Object.entries(relaxedStand)) {
        const bones = source.frames?.[frame]?.bones;
        if (bones?.length !== 53 || bones[6].name !== 'upperarm_l') continue;
        for (const [i, matrix] of Object.entries(transforms)) bones[i].stand = matrix;
      }
      posedKit = source;
    }
    return source;
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const r2 = (v) => Math.round(v * 100) / 100;

  // a piece's two colour roles (the second where its mask says), by slot
  const ROLE_PAIR = { top: ['top', 'top2'], bottom: ['bottom', 'detail'], shoes: ['shoes', 'sole'], outer: ['outer', 'outer2'], hair: ['hair', 'hair2'] };
  PD.SLOTS = [['hair', 'Hair'], ['facialHair', 'Facial hair'], ['top', 'Top'], ['outer', 'Jacket'], ['bottom', 'Bottom'], ['socks', 'Socks'], ['shoes', 'Shoes'], ...extraSlots];
  // which colour each role uses (hair2 is the hair a shade lighter)
  PD.ROLE_NAMES = { eyes: 'Iris', skin: 'Skin', hair: 'Hair', underwear: 'Underwear', top: 'Top', top2: 'Second colour', detail: 'Detail', bottom: 'Bottom', socks: 'Socks', shoes: 'Shoes', sole: 'Sole', outer: 'Jacket', outer2: 'Jacket trim' };
  // slots that are empty unless a piece is picked (the rest fall back to the frame's first piece)
  const OPTIONAL = new Set(['facialHair', 'outer', ...extraSlotIDs]);
  // a face two pieces share is drawn only for the outer one, in this order
  const PRIORITY = [...extraSlotIDs, 'outer', 'top', 'bottom', 'shoes', 'socks', 'hair', 'facialHair', 'body'];

  // ---- named colours ----------------------------------------------------------------------------
  PD.SKIN = [['Porcelain', '#f1d3bd'], ['Fair', '#e6bc98'], ['Light', '#d9a77e'], ['Medium', '#c08a5e'], ['Olive', '#a8784e'], ['Tan', '#8d5a3a'], ['Brown', '#6b4128'], ['Deep', '#4a2c1c']];
  PD.HAIR = [['Black', '#1b1714'], ['Dark brown', '#3b2618'], ['Brown', '#5d3b22'], ['Auburn', '#7a3018'], ['Red', '#9c3d1c'], ['Strawberry', '#b8763f'], ['Blond', '#c9a25c'], ['Platinum', '#ddd2b0'], ['Grey', '#8f8c88'], ['White', '#d9d7d2']];
  PD.CLOTH = [['White', '#e8e6e0'], ['Cream', '#e2d6b8'], ['Black', '#26262a'], ['Charcoal', '#3c3e44'], ['Grey', '#8b8d90'], ['Navy', '#27365a'], ['Denim', '#3d5a80'], ['Sky blue', '#7aa6c8'], ['Red', '#a5282a'], ['Maroon', '#5e1f26'], ['Forest green', '#2f5236'], ['Olive', '#5f6234'], ['Teal', '#2b6e6e'], ['Mustard', '#c9962e'], ['Orange', '#c8642a'], ['Khaki', '#b5a27a'], ['Tan', '#a07850'], ['Brown', '#5a3d29'], ['Pink', '#d48a9a'], ['Purple', '#5b3b6e']];
  PD.HAIR_DYED = [['Blue', '#2f5d9c'], ['Pink', '#d46a9f'], ['Green', '#3f8a4c'], ['Purple', '#6a3c8f'], ['Fire red', '#c4281c']];
  const BOTTOMS = ['#3d5a80', '#27365a', '#b5a27a', '#26262a', '#3c3e44', '#8b8d90', '#5a3d29', '#5f6234'];
  const SHOES = ['#26262a', '#5a3d29', '#e8e6e0', '#8b8d90', '#a07850', '#6b1f1f'];
  const SOCKS = ['#e8e6e0', '#26262a', '#8b8d90'];
  PD.EYES = [['Espresso', '#56382a'], ['Brown', '#825337'], ['Amber', '#ae8247'], ['Hazel', '#87814e'], ['Green', '#607d65'], ['Blue', '#5984a6'], ['Grey', '#808587']];
  const EYES = '#607565', SCLERA = '#cec5b8';
  const UNDERWEAR = ['#26262a', '#e8e6e0', '#27365a', '#5e1f26', '#8b8d90', '#3c3e44'];
  // the sliders: name -> [label, frames that have it]
  PD.SLIDERS = [['weight', 'Weight', ['man', 'woman']], ['muscle', 'Muscle', ['man', 'woman']], ['breasts', 'Breasts', ['woman']]];
  // cross-correctives: a morph weighted by the product of two sliders ('a*b:pn' = a above 0, b below)
  const CROSS = [['weight', 'muscle']];
  const sliders = (pd) => { const b = pd.body || {}; return PD.SLIDERS.map(([k]) => +b[k] || 0); };

  // ---- the kit ----------------------------------------------------------------------------------
  function fromB64(s, Type) {
    const bin = atob(s), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new Type(u8.buffer);
  }
  const decoded = new Map(); // piece -> arrays
  // Shape the neutral torso and its fitted layers together, before slider deltas.
  // Measurements are in bind-space metres. Keep the rig and head positions intact.
  function fitNeutral(p, pos, zone) {
    if (!['body','bodyProxy','top','outer','bottom'].includes(p.slot)) return;
    const male = p.frame === 'man';
    if (!male && p.frame !== 'woman') return;
    const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);
    const bell = x => Math.exp(-x*x);
    for (let i=0; i<pos.length; i+=3) {
      const x=pos[i], y=pos[i+1], z=pos[i+2], a=Math.abs(x);
      // The original shirt and jacket masks include the underside of the jaw.
      if (p.slot === 'body' && zone && y > (male ? 1.474 : 1.343) && z > .038)
        zone[i/3] &= ~(512 | 4096);
      if (y<.39 || y>1.47 || a>.32) continue;
      const trunk = smooth((.32-a)/.119);
      if (male) {
        const rib = bell((y-1.267)/.125)*smooth((1.47-y)/.104)*trunk;
        const flank = bell((y-.916)/.177)*trunk;
        pos[i] = x*(1-.065*rib-.102*flank);
        pos[i+2] = z-(z-.023)*(.125*rib+.043*flank);
      } else {
        const hip = smooth((y-.39)/.36)*smooth((1.055-y)/.227)*trunk;
        pos[i] = x*(1-.112*hip*smooth(a/.129));
        pos[i+2] = z-(z-.021)*.042*hip;
      }
    }
  }
  function decode(p) {
    let d = decoded.get(p);
    if (d) return d;
    const K = kit(), pos16 = fromB64(p.pos, Int16Array), pos = new Float32Array(pos16.length);
    for (let i = 0; i < pos.length; i++) pos[i] = pos16[i] * K.posUnit;
    // (a piece in one colour role carries just its name: 'role')
    const index = fromB64(p.index, p.index32 ? Uint32Array : Uint16Array), roles = p.roles ? Array.from(fromB64(p.roles, Uint8Array), (r) => K.roles[r]) : new Array(index.length / 3).fill(p.role);
    d = { pos, joints: fromB64(p.joints, Uint8Array), weights: fromB64(p.weights, Uint8Array), index, roles, frame: p.frame, slot: p.slot, lod: p.lod || 0 };
    d.roleSet = [...new Set(d.roles)];
    if (p.over) d.over = fromB64(p.over, Uint16Array);
    // colour per triangle, times the role's colour: 'tint' (rgb, /128, baked from the skin texture),
    // or the older single brightness 'shade'
    const nt = index.length / 3;
    if (p.tint) d.tint = Float32Array.from(fromB64(p.tint, Uint8Array), (v) => v / 128);
    else { d.tint = new Float32Array(nt * 3).fill(1); if (p.shade) fromB64(p.shade, Uint8Array).forEach((v, t) => d.tint.fill(v / 128, t * 3, t * 3 + 3)); }
    if (p.uv) d.uv = Float32Array.from(fromB64(p.uv, Uint16Array), (v) => v / 65535);
    if (p.zone) d.zone = fromB64(p.zone, Uint16Array);
    if (p.proxyCoverage) d.proxyCoverage = fromB64(p.proxyCoverage, Uint16Array);
    if (p.proxyVertices) d.proxyVertices = fromB64(p.proxyVertices, Uint16Array);
    fitNeutral(p, pos, d.zone);
    if (p.flatSkip) d.flatSkip = fromB64(p.flatSkip, Uint8Array);
    d.morphs = {};
    // int16 in posUnits, or {s: scale, d: int8} (kit 3)
    for (const [k, s] of Object.entries(p.morphs || {})) {
      if (typeof s === 'string') d.morphs[k] = Float32Array.from(fromB64(s, Int16Array), (v) => v * K.posUnit);
      else d.morphs[k] = Float32Array.from(fromB64(s.d, Int8Array), (v) => v * s.s);
    }
    // The kit's low-muscle target also adds a belly, flares the pelvis
    // and pulls the jaw backwards. Separate those changes from muscle tone.
    const low = d.morphs.muscle_neg;
    if (low) {
      const male = p.frame === 'man';
      const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);
      const cross = [d.morphs['weight*muscle:pn'], d.morphs['weight*muscle:nn']];
      for (let i=0; i<pos.length; i+=3) {
        const x=pos[i], y=pos[i+1], z=pos[i+2], a=Math.abs(x);
        const trunk = smooth((y-(male ? .59 : .46))/.26)*smooth((.36-a)/.16);
        const neck = smooth((y-(male ? 1.38 : 1.25))/.10)*smooth((.16-a)/.07);
        const factor = (.63 - trunk*(male ? .55 : .48))*(1-neck);
        for (let j=i;j<i+3;j++) {
          low[j]*=factor;
          for (const delta of cross) if (delta) delta[j]*=factor;
        }
        // Reduce pectoral volume gradually, with a softer waist.
        const chest = trunk*Math.exp(-(((y-(male ? 1.27 : 1.19))/.124)**2));
        low[i] -= x*chest*(male ? .051 : .026);
        low[i+2] -= (z-.025)*chest*(male ? .083 : .024);
      }
    }
    if (d.morphs.muscle && ['body','top','outer','bottom'].includes(p.slot)) {
      const male = p.frame === 'man', gain = d.morphs.muscle;
      const smooth = x => x<=0 ? 0 : x>=1 ? 1 : x*x*(3-2*x);
      const bell = x => Math.exp(-x*x);
      const upper = male ? [.186,1.379,.018,.351,1.189,.016] : [.154,1.263,.021,.311,1.092,.024];
      const fore = male ? [.351,1.189,.016,.486,1.061,.207] : [.311,1.092,.024,.420,.972,.159];
      const size = male ? 1 : .81;
      for (let i=0; i<pos.length; i+=3) {
        const x=pos[i], a=Math.abs(x), y=pos[i+1], z=pos[i+2], h=y/(male?1:.915);
        if (h<.53 || h>1.54) continue;
        let arm=0;
        for (let k=4*i/3;k<4*i/3+4;k++) {
          const j=d.joints[k];
          if ((j>=6 && j<=23)||(j>=25 && j<=42)) arm+=d.weights[k]/255;
        }
        const core=1-arm, back=bell((h-1.285)/.142)*core;
        const shoulder=smooth((a-.046)/.147)*smooth((h-1.115)/.195)*smooth((1.53-h)/.095);
        const response=1-.38*core*bell((h-1.105)/.22)-.23*arm*bell((h-1.19)/.185);
        for (let j=i;j<i+3;j++) {
          gain[j]*=response;
          for (const key of ['weight*muscle:pp','weight*muscle:np']) {
            const cross=d.morphs[key];
            if (cross) cross[j]*=response;
          }
        }
        const shift=size*.024*(shoulder*core+arm*(.55+.45*smooth((h-.96)/.31)));
        gain[i]+=Math.sign(x)*shift+x*(.073*back-.022*core*bell((h-1.088)/.092));
        gain[i+1]+=size*.008*shoulder;
        gain[i+2]+=(z-.025)*back*.063;
        if (arm>.001) for (const b of [upper,fore]) {
          const dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2];
          const t=((a-b[0])*dx+(y-b[1])*dy+(z-b[2])*dz)/(dx*dx+dy*dy+dz*dz);
          const u=a-b[0]-dx*t,v=y-b[1]-dy*t,w=z-b[2]-dz*t;
          const bulk=(b===upper ? .225*bell((t-.56)/.40)+.155*bell((t-.1)/.31) : .116*bell((t-.32)/.39)*smooth((.96-t)/.32));
          const f=bulk*arm*size*(1-smooth((Math.hypot(u,v,w)-.088)/.075));
          gain[i]+=Math.sign(x)*u*f; gain[i+1]+=v*f; gain[i+2]+=w*f;
        }
        const leg=core*smooth((a-.018)/.067)*bell((h-.70)/.13)*smooth((h-.53)/.10);
        gain[i]+=(x-Math.sign(x)*.12)*leg*.075;
        gain[i+2]+=(z-.04)*leg*.066;
      }
    }
    decoded.set(p, d);
    return d;
  }
  const assetList = community?.catalog || [];
  const assetByID = new Map(assetList.map(asset => [asset.id, asset]));
  const assetLoads = new Map();
  const targetData = new Map();
  const targetDeltas = new Map();
  PD.makeHumanCatalog = () => assetList;
  PD.loadMakeHumanAsset = function (id) {
    const asset = assetByID.get(id);
    if (!asset || (!asset.mesh && !asset.baseAsset && !asset.target)) return Promise.resolve();
    if (assetLoads.has(id)) return assetLoads.get(id);
    if (asset.target) {
      assetLoads.set(id, fetch(asset.target + verQ()).then(response => {
        if (!response.ok) throw new Error(`${asset.name} could not load (${response.status})`);
        return response.json();
      }).then(data => {
        targetData.set(id, data);
        morphCache.clear();
        buildCache.clear();
        MB.doc?.poke('makehuman-target');
      }).catch(error => {
        assetLoads.delete(id);
        throw error;
      }));
      return assetLoads.get(id);
    }
    const load = asset.baseAsset ? PD.loadMakeHumanAsset(asset.baseAsset).then(() =>
      kit().pieces.filter(piece => piece.id === asset.baseAsset).map(piece => ({
        ...piece, id: asset.id, name: asset.name, defaultColor: asset.defaultColor,
        attribution: asset.attribution, tex: piece.lod ? undefined : { ...piece.tex, ...asset.texture },
        tint: undefined,
      }))) : fetch(asset.mesh + verQ()).then(response => {
      if (!response.ok) throw new Error(`${asset.name} could not load (${response.status})`);
      return response.json();
    });
    assetLoads.set(id, load.then(pieces => {
      if (!Array.isArray(pieces) || !pieces.length || pieces.some(piece => piece.id !== id || piece.slot !== asset.slot))
        throw new Error(`${asset.name} mesh is invalid`);
      kit().pieces.push(...pieces);
      buildCache.clear();
      MB.doc?.poke('makehuman-asset');
    }).catch(error => {
      assetLoads.delete(id);
      throw error;
    }));
    return assetLoads.get(id);
  };
  PD.makeHumanTargets = (pd) => Object.entries(pd.body?.makeHumanTargets || {}).filter(([id, amount]) =>
    assetByID.get(id)?.target && Number.isFinite(amount) && amount > 0).map(([id, amount]) => [id, Math.min(amount, 1)]);
  PD.loadMakeHumanParts = (pd) => Promise.all([
    ...Object.values(pd.parts || {}), ...PD.makeHumanTargets(pd).map(([id]) => id),
  ].map(PD.loadMakeHumanAsset));
  const poseValues = new Map();
  function makeHumanPose(frame, id) {
    const packed = assetByID.get(id)?.poses?.[frame];
    if (!packed) return null;
    const key = frame + '|' + id;
    if (!poseValues.has(key)) {
      const pose = Float32Array.from(fromB64(packed, Int16Array), (value, i) => value / (i % 7 < 4 ? 32767 : 10000));
      for (let i = 0; i < pose.length; i += 7) {
        const length = Math.hypot(pose[i], pose[i + 1], pose[i + 2], pose[i + 3]) || 1;
        for (let q = 0; q < 4; q++) pose[i + q] /= length;
      }
      poseValues.set(key, pose);
    }
    return poseValues.get(key);
  }
  function targetDelta(id, frame, lod) {
    const key = `${id}|${frame}|${lod}`;
    if (!targetDeltas.has(key)) {
      const source = targetData.get(id)?.[frame]?.[lod];
      if (!source) return null;
      targetDeltas.set(key, [fromB64(source.indices, Uint16Array), fromB64(source.delta, Int16Array)]);
    }
    return targetDeltas.get(key);
  }
  const communitySkin = (pd) => {
    const asset = assetByID.get(pd.body?.skinMaterial);
    return asset?.slot === 'skinMaterial' ? asset : null;
  };
  PD.makeHumanCredits = function (pd) {
    const items = PD.chosen(pd, 0).flatMap(({ piece }) => [piece, assetByID.get(assetByID.get(piece.id)?.baseAsset)]);
    items.push(communitySkin(pd), assetByID.get(pd.pose));
    for (const [id] of PD.makeHumanTargets(pd)) items.push(assetByID.get(id));
    return items.filter(item => item?.attribution).map(item => {
      const credit = item.attribution;
      const licenseURL = credit.license === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/'
        : credit.license === 'CC-BY 4.0' ? 'https://creativecommons.org/licenses/by/4.0/'
        : 'https://creativecommons.org/licenses/by/2.5/se/';
      return { title: item.name, ...credit, licenseURL };
    });
  };
  PD.ready = () => !!(kit() && kit().pieces);
  PD.FRAMES = () => (PD.ready() ? Object.keys(kit().frames).map((f) => [f, kit().frames[f].name]) : []);
  PD.frame = (f) => (PD.ready() ? kit().frames[f] || null : null);
  // the pieces a frame can wear in a slot: [{id, name, native}] (their full-detail copies)
  PD.pieces = (frame, slot) => (PD.ready() ? kit().pieces.filter((p) => p.frame === frame && p.slot === slot && !p.lod).sort((a, b) => (b.native ? 1 : 0) - (a.native ? 1 : 0)) : []);
  PD.piece = (frame, slot, id) => (id && PD.ready() ? kit().pieces.find((p) => p.frame === frame && p.slot === slot && p.id === id && !p.lod) || null : null);
  // the same piece at another level of detail (itself if the kit has no such copy)
  const lodCache = new Map();
  function atLod(p, lod) {
    if (!lod || !p) return p;
    const key = p.frame + '|' + p.slot + '|' + p.id + '|' + lod;
    if (!lodCache.has(key)) lodCache.set(key, kit().pieces.find((q) => q.frame === p.frame && q.slot === p.slot && q.id === p.id && q.lod === lod) || p);
    return lodCache.get(key);
  }
  // ---- faces (js/person-faces.js): a shape over one frame's body and the skin map that goes with it
  const faceList = () => (MB.personFaces && MB.personFaces.faces) || [];
  PD.faces = (frame) => faceList().filter((f) => f.frame === frame);
  PD.faceOf = (pd) => {
    const id = pd && pd.body && pd.body.face, frame = (pd && pd.body && pd.body.frame) || 'man';
    return id ? faceList().find((f) => f.id === id && f.frame === frame) || null : null;
  };
  const faceMorphs = new Map();
  function faceMorph(f, lod) {
    const k = f.id + '|' + lod;
    if (!faceMorphs.has(k)) {
      const b = f.morph && (f.morph[String(lod)] || null);
      faceMorphs.set(k, b ? Float32Array.from(fromB64(b, Int16Array), (v) => v * kit().posUnit) : null);
    }
    return faceMorphs.get(k);
  }
  // MakeHuman delete groups follow the body triangle order at each level of detail.
  const communityMasks = new WeakMap();
  function skipFor(chosen, pd) {
    const skip = skipper(chosen), face = PD.faceOf(pd), hide = new Set(face?.hideRoles || []);
    if (chosen.some(({ slot }) => slot === 'brows')) hide.add('brow');
    if (chosen.some(({ slot }) => slot === 'lashes')) hide.add('lash');
    if (chosen.some(({ slot }) => slot === 'bodyProxy')) hide.add('skin');
    if (chosen.some(({ slot }) => slot === 'eyeMesh')) {
      hide.add('eyes');
      hide.add('sclera');
    }
    const masks = chosen.filter(({ piece }) => piece.coverSkin).map(({ piece }) => {
      if (!communityMasks.has(piece)) communityMasks.set(piece, fromB64(piece.coverSkin, Uint8Array));
      return { lod: piece.lod || 0, bits: communityMasks.get(piece) };
    });
    if (!hide.size && !masks.length) return skip;
    return (slot, d, t) => {
      if (slot === 'body' && hide.has(d.roles[t])) return true;
      const triangle = slot === 'body' ? t : d.proxyCoverage?.[t];
      if (triangle != null && masks.some(({ lod, bits }) => lod === d.lod && (bits[triangle >> 3] & (1 << (triangle & 7))))) return true;
      return skip(slot, d, t);
    };
  }

  // bind-pose positions with the design's sliders (the morphs) and face applied
  const morphCache = new Map();
  function posOf(d, pd) {
    const w = sliders(pd), f = d.slot === 'body' || d.proxyVertices ? PD.faceOf(pd) : null;
    const fm = f && f.frame === d.frame ? faceMorph(f, d.lod) : null;
    const targets = d.slot === 'body' || d.proxyVertices ? PD.makeHumanTargets(pd).filter(([id]) => targetData.has(id)) : [];
    if (!targets.length && !(fm && (d.proxyVertices || fm.length === d.pos.length)) && !w.some((v, i) => v && d.morphs[PD.SLIDERS[i][0]])) return d.pos;
    let m = morphCache.get(d);
    if (!m) morphCache.set(d, (m = new Map()));
    const key = w.join(',') + (fm ? '|' + f.id : '') + (targets.length ? '|' + JSON.stringify(targets) : '');
    let out = m.get(key);
    if (!out) {
      out = Float32Array.from(d.pos);
      if (fm && d.proxyVertices) {
        for (let i = 0; i < d.proxyVertices.length; i++) {
          for (let axis = 0; axis < 3; axis++) out[i * 3 + axis] += fm[d.proxyVertices[i] * 3 + axis];
        }
      } else if (fm && fm.length === out.length) for (let j = 0; j < out.length; j++) out[j] += fm[j];
      // below 0 a piece may have its own shape for the slider's low end (k + '_neg': the offset at -1)
      PD.SLIDERS.forEach(([k], i) => {
        const lo = w[i] < 0 && d.morphs[k + '_neg'], dm = lo || d.morphs[k], f = lo ? -w[i] : w[i];
        if (dm && f) for (let j = 0; j < out.length; j++) out[j] += dm[j] * f;
      });
      for (const [a, b] of CROSS) {
        const ia = PD.SLIDERS.findIndex((x) => x[0] === a), ib = PD.SLIDERS.findIndex((x) => x[0] === b), wa = w[ia], wb = w[ib];
        if (!wa || !wb) continue;
        const dm = d.morphs[a + '*' + b + ':' + (wa > 0 ? 'p' : 'n') + (wb > 0 ? 'p' : 'n')], f = Math.abs(wa * wb);
        if (dm) for (let j = 0; j < out.length; j++) out[j] += dm[j] * f;
      }
      for (const [id, amount] of targets) {
        const delta = targetDelta(id, d.frame, d.lod);
        if (!delta) continue;
        const [indices, offsets] = delta, scale = amount * kit().posUnit;
        if (d.proxyVertices) {
          const source = new Map(Array.from(indices, (vertex, i) => [vertex, i]));
          for (let i = 0; i < d.proxyVertices.length; i++) {
            const from = source.get(d.proxyVertices[i]);
            if (from == null) continue;
            for (let axis = 0; axis < 3; axis++) out[i * 3 + axis] += offsets[from * 3 + axis] * scale;
          }
        } else for (let i = 0; i < indices.length; i++) {
          const vertex = indices[i] * 3;
          for (let axis = 0; axis < 3; axis++) out[vertex + axis] += offsets[i * 3 + axis] * scale;
        }
      }
      if (m.size > 6) m.clear();
      m.set(key, out);
    }
    return out;
  }
  // the colour roles a piece is painted with (for the colour boxes beside it)
  PD.pieceRoles = function (frame, slot, id) {
    const p = PD.piece(frame, slot, id);
    return p ? decode(p).roleSet.filter((r) => r !== 'eyes' && r !== 'hair2' && r !== 'skin') : [];
  };

  // ---- 4x4 matrices (column-major, like glTF) ---------------------------------------------------
  function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  // inverse of an affine matrix (rotation/scale + translation)
  function inv(m) {
    const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    const A = e * i - f * h, B = f * g - d * i, Cc = d * h - e * g, det = a * A + b * B + c * Cc || 1e-12;
    const r = [A / det, B / det, Cc / det, 0, (c * h - b * i) / det, (a * i - c * g) / det, (b * g - a * h) / det, 0, (b * f - c * e) / det, (c * d - a * f) / det, (a * e - b * d) / det, 0, 0, 0, 0, 1];
    const tx = m[12], ty = m[13], tz = m[14];
    r[12] = -(r[0] * tx + r[4] * ty + r[8] * tz);
    r[13] = -(r[1] * tx + r[5] * ty + r[9] * tz);
    r[14] = -(r[2] * tx + r[6] * ty + r[10] * tz);
    return r;
  }
  function worlds(frame, which) {
    const bones = kit().frames[frame].bones, out = [];
    for (let i = 0; i < bones.length; i++) out.push(bones[i].parent >= 0 ? mul(out[bones[i].parent], bones[i][which]) : bones[i][which].slice());
    return out;
  }
  const skinCache = new Map();
  // skinning matrices for a pose: world(pose) * inverse(world(bind)), one per bone
  PD.skinMatrices = function (frame, pose) {
    const key = frame + '|' + (pose || 'stand');
    let k = skinCache.get(key);
    if (!k) {
      const imported = makeHumanPose(frame, pose);
      if (imported) {
        const { skin } = PD.poseMatrices(frame, imported);
        k = kit().frames[frame].bones.map((_, i) => skin.subarray(i * 16, i * 16 + 16));
      } else {
        const wb = worlds(frame, 'bind'), wp = pose === 'bind' ? wb : worlds(frame, 'stand');
        k = wb.map((m, i) => mul(wp[i], inv(m)));
      }
      skinCache.set(key, k);
    }
    return k;
  };

  // ---- animation clips (js/person-clips.js, made by tools/person_clips.py, loaded on demand) -----
  // A pose is a Float32Array of 7 numbers per bone: the local rotation (quaternion xyzw) and
  // translation, in the kit's bone order and space.
  const clipData = () => MB.personClips;
  PD.clipsReady = () => !!(clipData() && clipData().frames);
  let clipsLoading = null;
  PD.loadClips = function () {
    if (PD.clipsReady()) return Promise.resolve(true);
    if (clipsLoading) return clipsLoading;
    clipsLoading = new Promise((done) => {
      if (typeof document === 'undefined') return done(false);
      const me = [...document.scripts].find((s) => /person-designs\.js/.test(s.src)), q = me && me.src.indexOf('?') > 0 ? me.src.slice(me.src.indexOf('?')) : '';
      const s = document.createElement('script');
      s.src = 'js/person-clips.js' + q;
      s.onload = () => done(PD.clipsReady());
      s.onerror = () => { clipsLoading = null; done(false); };
      document.head.appendChild(s);
    });
    return clipsLoading;
  };
  PD.clipNames = (frame) => (PD.clipsReady() && clipData().frames[frame] ? Object.keys(clipData().frames[frame].clips) : []);
  const clipCache = new Map();
  function clipOf(frame, name) {
    const key = frame + '|' + name;
    if (clipCache.has(key)) return clipCache.get(key);
    const F = PD.clipsReady() && clipData().frames[frame], src = F && F.clips[name];
    let c = null;
    if (src) {
      const conv = (s, u) => { const a = fromB64(s, Int16Array), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] * u; return o; };
      c = { name, n: src.frames, loop: src.loop, fps: clipData().fps, duration: src.duration, speed: src.speed || 0, dir: src.dir || null, metresPerCycle: src.metresPerCycle || 0, borrowed: !!src.borrowed,
        r: src.r.map((s) => conv(s, clipData().qUnit)), t: src.t.map((s) => conv(s, clipData().posUnit)) };
    }
    clipCache.set(key, c);
    return c;
  }
  // {frames, loop, duration (s), speed (m/s at the kit height), dir [x, z], metresPerCycle, borrowed}
  PD.clipInfo = function (frame, name) {
    const c = clipOf(frame, name);
    return c && { frames: c.n, loop: c.loop, duration: c.duration, speed: c.speed, dir: c.dir, metresPerCycle: c.metresPerCycle, borrowed: c.borrowed };
  };
  function nlerpInto(a, ai, b, bi, w, out, o) {
    let bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
    if (a[ai] * bx + a[ai + 1] * by + a[ai + 2] * bz + a[ai + 3] * bw < 0) (bx = -bx), (by = -by), (bz = -bz), (bw = -bw);
    const x = a[ai] + (bx - a[ai]) * w, y = a[ai + 1] + (by - a[ai + 1]) * w, z = a[ai + 2] + (bz - a[ai + 2]) * w, q = a[ai + 3] + (bw - a[ai + 3]) * w;
    const l = Math.hypot(x, y, z, q) || 1;
    out[o] = x / l; out[o + 1] = y / l; out[o + 2] = z / l; out[o + 3] = q / l;
  }
  PD.newPose = (frame) => new Float32Array(kit().frames[frame].bones.length * 7);
  // A clip's pose at time t seconds (loops wrap, others hold their ends), into out
  PD.samplePose = function (frame, name, t, out) {
    const c = clipOf(frame, name);
    if (!c) return null;
    const nb = c.r.length;
    out = out || new Float32Array(nb * 7);
    let f = (t || 0) * c.fps, i0, i1;
    if (c.loop) { f = ((f % c.n) + c.n) % c.n; i0 = Math.floor(f); i1 = (i0 + 1) % c.n; }
    else { f = Math.max(0, Math.min(c.n - 1, f)); i0 = Math.floor(f); i1 = Math.min(c.n - 1, i0 + 1); }
    const w = f - i0;
    for (let b = 0; b < nb; b++) {
      const R = c.r[b], T = c.t[b], o = b * 7;
      if (R.length === 4) { out[o] = R[0]; out[o + 1] = R[1]; out[o + 2] = R[2]; out[o + 3] = R[3]; }
      else nlerpInto(R, i0 * 4, R, i1 * 4, w, out, o);
      if (T.length === 3) { out[o + 4] = T[0]; out[o + 5] = T[1]; out[o + 6] = T[2]; }
      else for (let k = 0; k < 3; k++) out[o + 4 + k] = T[i0 * 3 + k] + (T[i1 * 3 + k] - T[i0 * 3 + k]) * w;
    }
    return out;
  };
  // a + (b - a) * w, bone by bone, into out (may be a)
  PD.blendPose = function (a, b, w, out) {
    out = out || new Float32Array(a.length);
    for (let o = 0; o < a.length; o += 7) {
      nlerpInto(a, o, b, o, w, out, o);
      for (let k = 4; k < 7; k++) out[o + k] = a[o + k] + (b[o + k] - a[o + k]) * w;
    }
    return out;
  };
  const invBindCache = new Map();
  function invBind(frame) {
    let ib = invBindCache.get(frame);
    if (!ib) invBindCache.set(frame, (ib = worlds(frame, 'bind').map(inv)));
    return ib;
  }
  // Skinning and world matrices (column-major, 16 per bone) for a pose: {skin, world}
  PD.poseMatrices = function (frame, pose, out) {
    const bones = kit().frames[frame].bones, nb = bones.length, ib = invBind(frame);
    out = out || { skin: new Float32Array(nb * 16), world: new Float32Array(nb * 16) };
    const W = out.world, K = out.skin, L = new Array(16);
    for (let b = 0; b < nb; b++) {
      const o = b * 7, x = pose[o], y = pose[o + 1], z = pose[o + 2], w = pose[o + 3];
      L[0] = 1 - 2 * (y * y + z * z); L[1] = 2 * (x * y + z * w); L[2] = 2 * (x * z - y * w); L[3] = 0;
      L[4] = 2 * (x * y - z * w); L[5] = 1 - 2 * (x * x + z * z); L[6] = 2 * (y * z + x * w); L[7] = 0;
      L[8] = 2 * (x * z + y * w); L[9] = 2 * (y * z - x * w); L[10] = 1 - 2 * (x * x + y * y); L[11] = 0;
      L[12] = pose[o + 4]; L[13] = pose[o + 5]; L[14] = pose[o + 6]; L[15] = 1;
      const p = bones[b].parent, wo = b * 16;
      if (p < 0) for (let i = 0; i < 16; i++) W[wo + i] = L[i];
      else {
        const po = p * 16;
        for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) W[wo + c * 4 + r] = W[po + r] * L[c * 4] + W[po + 4 + r] * L[c * 4 + 1] + W[po + 8 + r] * L[c * 4 + 2] + W[po + 12 + r] * L[c * 4 + 3];
      }
      const m = ib[b];
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) K[wo + c * 4 + r] = W[wo + r] * m[c * 4] + W[wo + 4 + r] * m[c * 4 + 1] + W[wo + 8 + r] * m[c * 4 + 2] + W[wo + 12 + r] * m[c * 4 + 3];
    }
    return out;
  };
  // ---- reaching: two-bone IK and turning bones in the model's space ----------------------------
  // Quaternions are [x, y, z, w]; "world" here is the person's model space (kit units, feet at
  // y = 0, facing +z, +x the person's left), as poseMatrices' world matrices.
  const Q = {
    mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
    conj: (q) => [-q[0], -q[1], -q[2], q[3]],
    axis: (ax, ang) => { const l = Math.hypot(ax[0], ax[1], ax[2]) || 1, s = Math.sin(ang / 2) / l; return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; },
    // the shortest turn taking direction u onto v
    fromTo: (u, v) => {
      const lu = Math.hypot(u[0], u[1], u[2]) || 1, lv = Math.hypot(v[0], v[1], v[2]) || 1;
      const a = [u[0] / lu, u[1] / lu, u[2] / lu], b = [v[0] / lv, v[1] / lv, v[2] / lv], d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      if (d < -0.999999) { const p = Math.abs(a[0]) < 0.9 ? [0, -a[2], a[1]] : [-a[1], a[0], 0]; return Q.axis(p, Math.PI); }
      const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d], l = Math.hypot(q[0], q[1], q[2], q[3]);
      return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
    },
    // from a 3x3 rotation, column-major at m[o]..; columns normalised first (a bone may be scaled)
    ofMat: (m, o) => {
      const c = [0, 4, 8].map((k) => { const x = m[o + k], y = m[o + k + 1], z = m[o + k + 2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; });
      const m00 = c[0][0], m11 = c[1][1], m22 = c[2][2], tr = m00 + m11 + m22;
      let q;
      if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(c[1][2] - c[2][1]) / s, (c[2][0] - c[0][2]) / s, (c[0][1] - c[1][0]) / s, 0.25 * s]; }
      else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s, (c[1][0] + c[0][1]) / s, (c[2][0] + c[0][2]) / s, (c[1][2] - c[2][1]) / s]; }
      else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(c[1][0] + c[0][1]) / s, 0.25 * s, (c[2][1] + c[1][2]) / s, (c[2][0] - c[0][2]) / s]; }
      else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(c[2][0] + c[0][2]) / s, (c[2][1] + c[1][2]) / s, 0.25 * s, (c[0][1] - c[1][0]) / s]; }
      return q;
    },
    // [x, y, z] turned by q
    rot: (q, v) => { const p = Q.mul(Q.mul(q, [v[0], v[1], v[2], 0]), Q.conj(q)); return [p[0], p[1], p[2]]; },
    // the turn taking one frame (two directions: a main one and a second, made square to it) onto another
    frames: (f0, s0, f1, s1) => {
      const q1 = Q.fromTo(f0, f1), s0r = Q.rot(q1, s0);
      const sq = (s, f) => { const l = Math.hypot(f[0], f[1], f[2]) || 1, n = [f[0] / l, f[1] / l, f[2] / l], d = s[0] * n[0] + s[1] * n[1] + s[2] * n[2]; return [s[0] - n[0] * d, s[1] - n[1] * d, s[2] - n[2] * d]; };
      const a = sq(s0r, f1), b = sq(s1, f1), la = Math.hypot(a[0], a[1], a[2]), lb = Math.hypot(b[0], b[1], b[2]);
      if (la < 1e-6 || lb < 1e-6) return q1;
      const cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const ang = Math.atan2((cr[0] * f1[0] + cr[1] * f1[1] + cr[2] * f1[2]) / (Math.hypot(f1[0], f1[1], f1[2]) || 1), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
      return Q.mul(Q.axis(f1, ang), q1);
    },
  };
  PD.Q = Q;
  // a bone's place and turn in the model: {p: [x, y, z], q}
  PD.boneAt = (mats, b) => ({ p: [mats.world[b * 16 + 12], mats.world[b * 16 + 13], mats.world[b * 16 + 14]], q: Q.ofMat(mats.world, b * 16) });
  // give bone b the model-space turn q (its children follow), by changing its local rotation in pose
  PD.setTurn = function (frame, pose, mats, b, q) {
    const par = kit().frames[frame].bones[b].parent;
    const loc = par < 0 ? q : Q.mul(Q.conj(Q.ofMat(mats.world, par * 16)), q);
    pose.set(loc, b * 7);
  };
  // turn bone b by dq in model space (about its own joint)
  PD.turnBy = function (frame, pose, mats, b, dq) { PD.setTurn(frame, pose, mats, b, Q.mul(dq, PD.boneAt(mats, b).q)); };
  // Two-bone IK: turn chain [a, b] (e.g. upper arm, forearm) so the end c (the hand) reaches
  // target, bending toward pole (model-space points). Changes pose; returns the fresh matrices.
  // A target out of reach is reached toward as far as the limb goes.
  PD.reach = function (frame, pose, chain, target, pole, mats) {
    const [a, b, c] = chain;
    mats = mats || PD.poseMatrices(frame, pose);
    const A = PD.boneAt(mats, a).p, B = PD.boneAt(mats, b).p, C = PD.boneAt(mats, c).p;
    const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], len = (u) => Math.hypot(u[0], u[1], u[2]);
    const l1 = len(sub(B, A)), l2 = len(sub(C, B)), dir = sub(target, A), dl = len(dir) || 1e-6;
    const d = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(l1 + l2 - 1e-4, dl)), n = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
    let pv = sub(pole, A), k = pv[0] * n[0] + pv[1] * n[1] + pv[2] * n[2];
    pv = [pv[0] - n[0] * k, pv[1] - n[1] * k, pv[2] - n[2] * k];
    let pl = len(pv);
    if (pl < 1e-6) { pv = sub(B, A); k = pv[0] * n[0] + pv[1] * n[1] + pv[2] * n[2]; pv = [pv[0] - n[0] * k, pv[1] - n[1] * k, pv[2] - n[2] * k]; pl = len(pv) || 1; }
    const ca = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), sa = Math.sqrt(1 - ca * ca);
    const B1 = [0, 1, 2].map((i) => A[i] + l1 * (ca * n[i] + (sa * pv[i]) / pl));
    PD.turnBy(frame, pose, mats, a, Q.fromTo(sub(B, A), sub(B1, A)));
    mats = PD.poseMatrices(frame, pose, mats);
    const Bn = PD.boneAt(mats, b).p, Cn = PD.boneAt(mats, c).p;
    PD.turnBy(frame, pose, mats, b, Q.fromTo(sub(Cn, Bn), sub(target, Bn)));
    return PD.poseMatrices(frame, pose, mats);
  };
  // bone indices by name, per frame
  const boneIdx = new Map();
  PD.bones = function (frame) {
    let m = boneIdx.get(frame);
    if (!m) { m = {}; kit().frames[frame].bones.forEach((b, i) => { m[b.name] = i; }); boneIdx.set(frame, m); }
    return m;
  };

  // Where the eyes sit, in the head bone's space (bind pose): for a first-person camera
  const eyeCache = new Map();
  PD.eyeLocal = function (frame) {
    if (eyeCache.has(frame)) return eyeCache.get(frame);
    const F = PD.frame(frame), body = PD.pieces(frame, 'body')[0], d = body && decode(body);
    let sx = 0, sy = 0, sz = 0, n = 0;
    // only eye faces hanging off the head (the men's source paints some shoe faces with the eye
    // material, and those sit at the feet)
    if (d) for (let t = 0; t < d.roles.length; t++) {
      if (d.roles[t] !== 'eyes') continue;
      const ids = [d.index[t * 3], d.index[t * 3 + 1], d.index[t * 3 + 2]];
      if (!ids.every((i) => d.joints[i * 4] === F.head)) continue;
      for (const i of ids) { sx += d.pos[i * 3]; sy += d.pos[i * 3 + 1]; sz += d.pos[i * 3 + 2]; n++; }
    }
    const p = n ? [sx / n, sy / n, sz / n] : [0, F.height - 0.11, 0.08];
    const m = invBind(frame)[F.head];
    const out = [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
    eyeCache.set(frame, out);
    return out;
  };

  // A person to animate every frame: the design's pieces (outer-piece rule as in PD.build) as one
  // flat-shaded triangle list. live.update(skin) re-skins it from PD.poseMatrices(...).skin, in
  // metres at the design's height, feet at y = 0, facing +z. position / normal / color are
  // Float32Arrays of 9 numbers per triangle (colour: linear rgb from PD.palette).
  PD.live = function (pd, lod) {
    if (!PD.ready() || !pd) return null;
    const frame = (pd.body && pd.body.frame) || 'man', F = PD.frame(frame), s = PD.heightOf(pd) / F.height, pal = PD.palette(pd);
    const vp = [], vj = [], vw = [], tri = [], roles = [], shades = [], seen = new Set();
    const ch = PD.chosen(pd, lod), skip = skipFor(ch, pd);
    for (const { slot, piece } of ch) {
      const d = decode(piece), base = vp.length / 3, mp = posOf(d, pd);
      for (let i = 0; i < mp.length; i++) vp.push(mp[i]);
      for (let i = 0; i < d.joints.length; i++) { vj.push(d.joints[i]); vw.push(d.weights[i] / 255); }
      for (let t = 0; t < d.index.length; t += 3) {
        if (skip(slot, d, t / 3)) continue;
        if (thin(d, t / 3)) continue; // see-through hair cards: not drawn flat
        const corner = (i) => Math.round(d.pos[i * 3] * 1e4) + ',' + Math.round(d.pos[i * 3 + 1] * 1e4) + ',' + Math.round(d.pos[i * 3 + 2] * 1e4);
        const key = [corner(d.index[t]), corner(d.index[t + 1]), corner(d.index[t + 2])].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        tri.push(base + d.index[t], base + d.index[t + 1], base + d.index[t + 2]);
        roles.push(d.roles[t / 3]);
        shades.push(d.tint[t], d.tint[t + 1], d.tint[t + 2]);
      }
    }
    const nv = vp.length / 3, nt = roles.length, P = new Float32Array(vp), J = new Uint8Array(vj), Wt = new Float32Array(vw), idx = new Uint32Array(tri);
    const sk = new Float32Array(nv * 3), position = new Float32Array(nt * 9), normal = new Float32Array(nt * 9), color = new Float32Array(nt * 9);
    for (let t = 0; t < nt; t++) {
      const c = pal[roles[t]] || pal.top;
      for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) color[t * 9 + k * 3 + q] = c[q] * shades[t * 3 + q];
    }
    const live = { frame, scale: s, count: nt, position, normal, color };
    live.update = function (K) {
      for (let v = 0; v < nv; v++) {
        const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
        let ox = 0, oy = 0, oz = 0;
        for (let j = 0; j < 4; j++) {
          const w = Wt[v * 4 + j];
          if (!w) continue;
          const m = J[v * 4 + j] * 16;
          ox += w * (K[m] * x + K[m + 4] * y + K[m + 8] * z + K[m + 12]);
          oy += w * (K[m + 1] * x + K[m + 5] * y + K[m + 9] * z + K[m + 13]);
          oz += w * (K[m + 2] * x + K[m + 6] * y + K[m + 10] * z + K[m + 14]);
        }
        sk[v * 3] = ox * s; sk[v * 3 + 1] = oy * s; sk[v * 3 + 2] = oz * s;
      }
      for (let t = 0; t < nt; t++) {
        const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3, o = t * 9;
        for (let k = 0; k < 3; k++) { position[o + k] = sk[a + k]; position[o + 3 + k] = sk[b + k]; position[o + 6 + k] = sk[c + k]; }
        const ux = sk[b] - sk[a], uy = sk[b + 1] - sk[a + 1], uz = sk[b + 2] - sk[a + 2], vx = sk[c] - sk[a], vy = sk[c + 1] - sk[a + 1], vz = sk[c + 2] - sk[a + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        for (let k = 0; k < 9; k += 3) { normal[o + k] = nx; normal[o + k + 1] = ny; normal[o + k + 2] = nz; }
      }
    };
    return live;
  };

  // A textured, smooth-shaded person for close views (the designer, walking around), when the kit
  // has uv and textures (kit 3): {frame, scale, mesh, update(skin), setGhost(on), dispose()}.
  // update(skin) re-skins positions and normals from PD.poseMatrices(...).skin like PD.live; the
  // mesh is one indexed geometry with a material group per colour role. Skin = the skin texture
  // times the chosen skin colour over the texture's mean, so every skin tone keeps the detail.
  // Returns null when the kit has no textures (the caller falls back to PD.live).
  // Both MakeHuman frames share these eye UV islands. Paint in glTF UV space
  // and use the same canvas for the preview and the embedded GLB texture.
  const SOFT_LASH = 'assets/people/lash_soft.png';
  const eyeCanvases = new Map();
  function eyeCanvas(role, color) {
    const key = role === 'eyes' ? color : 'sclera';
    if (eyeCanvases.has(key)) return eyeCanvases.get(key);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.scale(256, 256);
    ctx.fillStyle = SCLERA;
    ctx.fillRect(0, 0, 1, 1);
    const disk = (x, y, radius, fill) => {
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill; ctx.fill();
    };
    for (const [x, y, slope] of [[.705, .298, .13], [.294, .700, -.13]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(slope);
      if (role === 'eyes') {
        disk(0, 0, .102, '#293032');
        disk(0, 0, .088, color);
        const depth = ctx.createLinearGradient(0, -.09, 0, .09);
        depth.addColorStop(0, 'rgba(12,16,22,.56)');
        depth.addColorStop(.58, 'rgba(16,20,23,.04)');
        depth.addColorStop(1, 'rgba(245,225,177,.22)');
        disk(0, 0, .088, depth);
        disk(0, 0, .043, '#121619');
      }
      const lid = ctx.createLinearGradient(0, -.085, 0, .015);
      lid.addColorStop(0, 'rgba(55,37,34,.48)');
      lid.addColorStop(1, 'rgba(55,37,34,0)');
      ctx.fillStyle = lid;
      ctx.fillRect(-.26, -.26, .52, .52);
      ctx.restore();
      if (role === 'eyes') disk(x - .028, y - .029, .014, '#fff9ed');
    }
    if (eyeCanvases.size >= 24) eyeCanvases.delete(eyeCanvases.keys().next().value);
    eyeCanvases.set(key, cv);
    return cv;
  }
  const irisColor = pd => (pd.colors && pd.colors.eyes) || EYES;
  const texCache = new Map();
  PD.textured = function (pd, THREE, opts) {
    opts = opts || {};
    const K = kit();
    if (!PD.ready() || !pd || !K.textures || !THREE) return null;
    const frame = (pd.body && pd.body.frame) || 'man', F = PD.frame(frame), s = PD.heightOf(pd) / F.height, pal = PD.palette(pd);
    const ch = PD.chosen(pd, 0), skip = skipFor(ch, pd);
    // groups: the body's parts by colour role, every other piece (with its own textures) as one
    const vp = [], vj = [], vw = [], vuv = [], vpiece = [], byRole = new Map();
    let pieceNo = 0;
    for (const { slot, piece } of ch) {
      const d = decode(piece);
      if (!d.uv) continue;
      pieceNo++;
      for (let i = 0; i < d.pos.length / 3; i++) vpiece.push(pieceNo);
      const base = vp.length / 3, mp = posOf(d, pd);
      for (let i = 0; i < mp.length; i++) vp.push(mp[i]);
      for (let i = 0; i < d.joints.length; i++) { vj.push(d.joints[i]); vw.push(d.weights[i] / 255); }
      for (let i = 0; i < d.uv.length; i++) vuv.push(d.uv[i]);
      for (let t = 0; t < d.index.length; t += 3) {
        if (skip(slot, d, t / 3)) continue;
        const r = d.roles[t / 3], key = piece.tex ? 'piece:' + slot : r;
        if (!byRole.has(key)) byRole.set(key, { role: r, slot, piece, list: [] });
        byRole.get(key).list.push(base + d.index[t], base + d.index[t + 1], base + d.index[t + 2]);
      }
    }
    if (!vp.length) return null;
    const nv = vp.length / 3, P = new Float32Array(vp), J = new Uint8Array(vj), Wt = new Float32Array(vw);
    // smooth bind-pose normals, welded across uv seams (same position = same normal)
    const N0 = new Float32Array(nv * 3), weld = new Map(), wid = new Int32Array(nv);
    for (let v = 0; v < nv; v++) {
      const k = vpiece[v] + ':' + Math.round(P[v * 3] * 2e4) + ',' + Math.round(P[v * 3 + 1] * 2e4) + ',' + Math.round(P[v * 3 + 2] * 2e4);
      if (!weld.has(k)) weld.set(k, weld.size);
      wid[v] = weld.get(k);
    }
    const acc = new Float32Array(weld.size * 3), idxAll = [];
    for (const gr of byRole.values()) for (const i of gr.list) idxAll.push(i);
    for (let t = 0; t < idxAll.length; t += 3) {
      const a = idxAll[t] * 3, b = idxAll[t + 1] * 3, c = idxAll[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; // area-weighted
      for (const v of [idxAll[t], idxAll[t + 1], idxAll[t + 2]]) { const o = wid[v] * 3; acc[o] += nx; acc[o + 1] += ny; acc[o + 2] += nz; }
    }
    for (let v = 0; v < nv; v++) { const o = wid[v] * 3, l = Math.hypot(acc[o], acc[o + 1], acc[o + 2]) || 1; N0[v * 3] = acc[o] / l; N0[v * 3 + 1] = acc[o + 1] / l; N0[v * 3 + 2] = acc[o + 2] / l; }
    const g = new THREE.BufferGeometry(), position = new Float32Array(nv * 3), normal = new Float32Array(nv * 3);
    g.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vuv), 2));
    const index = [], mats = [];
    // (colour maps are sRGB; masks and normal maps are data)
    const load = (src, srgb) => {
      if (!src) return null;
      if (!texCache.has(src)) {
        const q = [...document.scripts].find((x) => /person-designs\.js/.test(x.src)), v = q && q.src.indexOf('?') > 0 ? q.src.slice(q.src.indexOf('?')) : '';
        const m = new THREE.TextureLoader().load(src + v, () => opts.onLoad && opts.onLoad());
        m.flipY = false;
        if (srgb) m.colorSpace = THREE.SRGBColorSpace;
        m.anisotropy = 4;
        texCache.set(src, m);
      }
      return texCache.get(src);
    };
    const tex = (role) => (K.textures[role] ? load(K.textures[role].src, true) : null);
    const linHex = (c) => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace);
    const over = (c, mean) => linHex([c[0] / mean[0], c[1] / mean[1], c[2] / mean[2]]);
    for (const { role, slot, piece, list } of byRole.values()) {
      const start = index.length;
      for (const i of list) index.push(i);
      g.addGroup(start, list.length, mats.length);
      const c = pal[role] || pal.top, base = { side: THREE.FrontSide, roughness: 0.75, metalness: 0 };
      let m;
      if (piece.tex) {
        // a garment or hair: its own texture times the chosen colour over the texture's mean; the
        // mask (where the second colour goes) is mixed in per pixel
        const T = piece.tex, mean = T.mean || [0.5, 0.5, 0.5], [r1, r2] = ROLE_PAIR[slot] || [role, role];
        const c1 = pal[r1] || c, c2 = pal[r2] || c1;
        m = new THREE.MeshStandardMaterial(Object.assign(base, { map: load(T.map, true), color: over(c1, mean), side: THREE.DoubleSide, roughness: slot === 'hair' ? 0.6 : slot === 'shoes' ? 0.55 : (piece.roughness ?? 0.88) }));
        if (T.normal) { m.normalMap = load(T.normal, false); m.normalScale = new THREE.Vector2(T.normalScale || 1, T.normalScale || 1); }
        if (T.alpha) m.alphaTest = T.alpha;
        if (T.mask) {
          const mask = load(T.mask, false), col2 = over(c2, mean);
          m.onBeforeCompile = (sh) => {
            sh.uniforms.uMask = { value: mask };
            sh.uniforms.uColor2 = { value: col2 };
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask; uniform vec3 uColor2;')
              .replace('#include <map_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, uColor2, step(0.5, texture2D(uMask, vMapUv).r));\n#include <map_fragment>');
          };
          m.customProgramCacheKey = () => 'pd-mask';
        }
      } else if (role === 'skin') {
        // (a face brings its own skin map, in the body's uv layout)
        const fs = communitySkin(pd) || PD.faceOf(pd)?.skin, mean = (fs || K.textures.skin).mean || [0.5, 0.35, 0.3];
        if (fs?.matcap) {
          m = new THREE.MeshMatcapMaterial(Object.assign(base, { matcap: load(fs.matcap, true), color: linHex(c) }));
        } else if (fs?.toon) {
          const bands = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
          bands.minFilter = bands.magFilter = THREE.NearestFilter;
          bands.needsUpdate = true;
          m = new THREE.MeshToonMaterial(Object.assign(base, { gradientMap: bands, color: linHex(c) }));
          m.userData.ownGradient = true;
        } else {
          m = new THREE.MeshStandardMaterial(Object.assign(base, { map: fs ? load(fs.src, true) : tex('skin'), color: linHex([c[0] / mean[0], c[1] / mean[1], c[2] / mean[2]]), roughness: 0.62 }));
        }
      } else if (role === 'sclera' || role === 'eyes') {
        const map = new THREE.CanvasTexture(eyeCanvas(role, irisColor(pd)));
        map.flipY = false;
        map.colorSpace = THREE.SRGBColorSpace;
        m = new THREE.MeshStandardMaterial(Object.assign(base, { map, roughness: 0.63 }));
        m.userData.ownMap = true;
      } else if (role === 'lash') {
        m = new THREE.MeshStandardMaterial({ map: load(SOFT_LASH, true), transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide });
        m.forceSinglePass = true;
      } else if (role === 'brow') m = new THREE.MeshStandardMaterial(Object.assign(base, { map: tex(role), color: linHex(c), alphaTest: 0.35, transparent: false, side: THREE.DoubleSide }));
      else m = new THREE.MeshStandardMaterial(Object.assign(base, { color: linHex(c), roughness: 0.85, side: THREE.DoubleSide }));
      m.userData.role = role;
      mats.push(m);
    }
    g.setIndex(index);
    const mesh = new THREE.Mesh(g, mats);
    mesh.frustumCulled = false;
    const out = { frame, scale: s, mesh, count: index.length / 3, textured: true };
    out.update = function (Km) {
      for (let v = 0; v < nv; v++) {
        const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = N0[v * 3], ny = N0[v * 3 + 1], nz = N0[v * 3 + 2];
        let ox = 0, oy = 0, oz = 0, px = 0, py = 0, pz = 0;
        for (let j = 0; j < 4; j++) {
          const w = Wt[v * 4 + j];
          if (!w) continue;
          const m = J[v * 4 + j] * 16;
          ox += w * (Km[m] * x + Km[m + 4] * y + Km[m + 8] * z + Km[m + 12]);
          oy += w * (Km[m + 1] * x + Km[m + 5] * y + Km[m + 9] * z + Km[m + 13]);
          oz += w * (Km[m + 2] * x + Km[m + 6] * y + Km[m + 10] * z + Km[m + 14]);
          px += w * (Km[m] * nx + Km[m + 4] * ny + Km[m + 8] * nz);
          py += w * (Km[m + 1] * nx + Km[m + 5] * ny + Km[m + 9] * nz);
          pz += w * (Km[m + 2] * nx + Km[m + 6] * ny + Km[m + 10] * nz);
        }
        position[v * 3] = ox * s; position[v * 3 + 1] = oy * s; position[v * 3 + 2] = oz * s;
        const l = Math.hypot(px, py, pz) || 1;
        normal[v * 3] = px / l; normal[v * 3 + 1] = py / l; normal[v * 3 + 2] = pz / l;
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
    };
    out.setGhost = function (on) {
      for (const m of mats) { m.transparent = !!on || m.userData.role === 'lash'; m.opacity = on ? 0.55 : 1; m.depthWrite = !m.transparent; m.needsUpdate = true; }
    };
    out.dispose = function () { g.dispose(); for (const m of mats) { if (m.userData.ownMap) m.map.dispose(); if (m.userData.ownGradient) m.gradientMap.dispose(); m.dispose(); } };
    // standing pose to begin with
    const st = PD.skinMatrices(frame, pd.pose || 'stand'), flat = new Float32Array(st.length * 16);
    st.forEach((m, i) => flat.set(m, i * 16));
    out.update(flat);
    return out;
  };

  // ---- a design's pieces --------------------------------------------------------------------------
  // The body triangles the worn clothes cover (each garment's 'hide' bits, made for the body at the
  // same level of detail), or null; covers(bits, t) asks about triangle t.
  const hideCache = new Map();
  function hiddenBody(chosen) {
    let out = null;
    for (const { slot, piece } of chosen) {
      if (slot === 'body' || !piece.hide) continue;
      let b = hideCache.get(piece);
      if (!b) hideCache.set(piece, (b = fromB64(piece.hide, Uint8Array)));
      if (!out) out = Uint8Array.from(b);
      else for (let i = 0; i < out.length; i++) out[i] |= b[i];
    }
    return out;
  }
  // triangles left out when drawing flat colours (mostly see-through hair cards)
  // A flat lash card would cover the eyelids with a solid polygon.
  const thin = (d, t) => d.roles[t] === 'lash' || (!!d.flatSkip && ((d.flatSkip[t >> 3] >> (t & 7)) & 1) === 1);
  const covers = (bits, t) => !!bits && ((bits[t >> 3] >> (t & 7)) & 1) === 1;
  // Is triangle t of a worn piece hidden? Body triangles under clothes, bottoms above the top's hem
  // (a top's 'coverAbove': bind-pose height), socks inside the shoes (their 'coverBelow').
  const RANK = { outer: 5, top: 4, shoes: 3, bottom: 2, socks: 1 };
  function skipper(chosen) {
    // kit 3: layers and zones. A piece's triangle is not drawn when a worn piece of a higher layer
    // hides a zone that all three of its vertices carry (the skin under a shirt, the shirt's hem
    // under a jacket, the trousers' waist under a sweater).
    if (chosen.some((c) => c.piece.layer != null)) {
      const worn = chosen.filter((c) => c.piece.hides).map((c) => ({ layer: c.piece.layer || 0, hides: c.piece.hides }));
      const athletic = chosen.find(c => c.slot === 'top' && c.piece.athletic);
      const layerOf = new Map(chosen.map((c) => [c.slot, c.piece.layer || 0]));
      return (slot, d, t) => {
        // Sleeveless tops cover the torso but leave shoulders and arms exposed.
        if (athletic && (slot === 'body' || slot === 'bottom')) {
          const a = d.index[t*3]*3, b = d.index[t*3+1]*3, c = d.index[t*3+2]*3;
          const h = (d.pos[a+1]+d.pos[b+1]+d.pos[c+1])*(d.frame==='man'?1:1.099)/3;
          const x = Math.abs(d.pos[a]+d.pos[b]+d.pos[c])/3;
          if (slot === 'bottom') {
            if (!athletic.piece.cropped && h > .961) return true;
          } else if (h > (athletic.piece.cropped ? 1.112 : .957) && h < 1.307 &&
                     x < (d.frame==='man' ? .163 : .145) && h < (d.frame==='man' ? 1.32 - .62*x : 1.337 - .32*x)) return true;
        }
        if (!d.zone || !worn.length) return false;
        const i = d.index, common = d.zone[i[t * 3]] & d.zone[i[t * 3 + 1]] & d.zone[i[t * 3 + 2]];
        if (!common) return false;
        const L = layerOf.get(slot) || 0;
        for (const w of worn) if (w.layer > L && common & w.hides) return true;
        return false;
      };
    }
    // (the lower of the top's and the jacket's hems)
    const bits = hiddenBody(chosen), cov = chosen.filter((c) => (c.slot === 'top' || c.slot === 'outer') && c.piece.coverAbove).map((c) => c.piece.coverAbove);
    const above = cov.length ? Math.min(...cov) : 0;
    const shoes = chosen.find((c) => c.slot === 'shoes'), below = shoes && shoes.piece.coverBelow;
    // Layers: a garment's triangle sits over a body triangle ('over'); when a garment of a higher
    // layer covers that body triangle, the lower one isn't drawn (a jacket hides the shirt, the shirt
    // the trousers' waist, shoes the socks), just as clothes hide the skin.
    const aboveBits = new Map();
    for (const { slot } of chosen) {
      const r = RANK[slot];
      if (!r || aboveBits.has(slot)) continue;
      let b = null;
      for (const c of chosen) {
        if (!(RANK[c.slot] > r) || !c.piece.hide) continue;
        let h = hideCache.get(c.piece);
        if (!h) hideCache.set(c.piece, (h = fromB64(c.piece.hide, Uint8Array)));
        if (!b) b = Uint8Array.from(h); else for (let k = 0; k < b.length; k++) b[k] |= h[k];
      }
      aboveBits.set(slot, b);
    }
    return (slot, d, t) => {
      if (slot === 'body') return covers(bits, t);
      const ab = aboveBits.get(slot);
      if (ab && d.over !== undefined) {
        if (covers(ab, d.over[t])) return true;
      }
      const i = d.index, y = (c) => d.pos[i[t * 3 + c] * 3 + 1];
      if (slot === 'bottom' && above) return y(0) > above && y(1) > above && y(2) > above;
      if (slot === 'socks' && below) return y(0) < below && y(1) < below && y(2) < below;
      return false;
    };
  }
  // [{slot, piece}] in drawing priority (outer first); missing or unknown ids fall back to the
  // frame's first piece for the slot (facial hair to none)
  // Reuse the skinned fingers on a gloved top. Leave bare body data untouched.
  const gloveBodies = new WeakMap();
  function withGloves(piece) {
    if (gloveBodies.has(piece)) return gloveBodies.get(piece);
    const d = decode(piece), copy = {...piece};
    const roles = d.roles.map((role, t) => {
      if (role !== 'skin') return role;
      let count = 0;
      for (let i=0;i<3;i++) {
        const joint = d.joints[4*d.index[t*3+i]];
        if ((joint>=8 && joint<=23) || (joint>=27 && joint<=42) || ((joint===7 || joint===26) && Math.abs(d.pos[3*d.index[t*3+i]]) > (d.frame==='man' ? .431 : .369))) count++;
      }
      return count ? 'gloves' : role;
    });
    // The full sleeves cover the armpit even when the arm swings forward.
    const zone = d.zone && d.zone.slice();
    if (zone) for (let i=0;i<zone.length;i++) {
      const scale = d.frame==='man' ? 1 : 1.099;
      const x=Math.abs(d.pos[i*3])*scale, y=d.pos[i*3+1]*scale;
      if (x>.095 && x<.315 && y>1.17 && y<1.405) zone[i] |= 512;
    }
    decoded.set(copy, {...d,zone,roles,roleSet:[...d.roleSet,'gloves']});
    gloveBodies.set(piece,copy);
    return copy;
  }
  PD.chosen = function (pd, lod) {
    const frame = (pd.body && pd.body.frame) || 'man', parts = pd.parts || {}, out = [];
    for (const slot of PRIORITY) {
      let p;
      if (slot === 'body') p = PD.pieces(frame, 'body')[0];
      else p = PD.piece(frame, slot, parts[slot]) || (OPTIONAL.has(slot) || parts[slot] === null ? null : PD.pieces(frame, slot)[0]);
      if (p) out.push({ slot, piece: atLod(p, lod) });
    }
    // a piece that fills other slots too (a dress: the bottom) takes them; pieces that can't be worn
    // together (a jacket over a hoodie or a dress): the jacket comes off
    const taken = new Set();
    for (const c of out) for (const o of c.piece.occupies || []) taken.add(o);
    const ids = new Set(out.map((c) => c.piece.id));
    const outfit = out.find((c) => c.slot === 'outfit');
    const selected = out.filter((c) => {
      if (outfit?.piece.occupies?.includes(c.slot)) return false;
      if (taken.has(c.slot) && !(c.piece.occupies || []).length) return false;
      if (c.slot === 'outer') for (const o of out) if (o !== c && ((c.piece.conflicts || []).includes(o.piece.id) || (o.piece.conflicts || []).includes(c.piece.id))) return false;
      return ids.size > 0;
    });
    if (selected.some(c => c.slot === 'top' && c.piece.gloves)) {
      const body = selected.find(c => c.slot === 'body');
      if (body) body.piece = withGloves(body.piece);
    }
    return selected;
  };
  PD.heightOf = (pd) => +(pd.body && pd.body.height) || (PD.frame((pd.body && pd.body.frame) || 'man') || { height: 1.7 }).height;

  // The posed triangles: {pos: Float32Array (9 per triangle), roles: [role], count, box}. Cached.
  const buildCache = new Map();
  PD.build = function (pd, pose, lod) {
    if (!PD.ready() || !pd) return null;
    const json = JSON.stringify([pd.body, pd.parts, pose || pd.pose || 'stand', lod || 0]);
    const hit = buildCache.get(json);
    if (hit) return hit;
    const frame = (pd.body && pd.body.frame) || 'man', F = PD.frame(frame);
    if (!F) return null;
    const K = PD.skinMatrices(frame, pose || pd.pose || 'stand'), s = PD.heightOf(pd) / F.height;
    const seen = new Set(), pos = [], roles = [], shade = [];
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const ch = PD.chosen(pd, lod), skip = skipFor(ch, pd);
    for (const { slot, piece } of ch) {
      const d = decode(piece), n = d.pos.length / 3, posed = new Float32Array(n * 3), mp = posOf(d, pd);
      for (let v = 0; v < n; v++) {
        const x = mp[v * 3], y = mp[v * 3 + 1], z = mp[v * 3 + 2];
        let ox = 0, oy = 0, oz = 0;
        for (let j = 0; j < 4; j++) {
          const w = d.weights[v * 4 + j] / 255;
          if (!w) continue;
          const m = K[d.joints[v * 4 + j]];
          ox += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
          oy += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
          oz += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
        }
        posed[v * 3] = ox * s; posed[v * 3 + 1] = oy * s; posed[v * 3 + 2] = oz * s;
      }
      for (let t = 0; t < d.index.length; t += 3) {
        if (skip(slot, d, t / 3)) continue;
        if (thin(d, t / 3)) continue; // see-through hair cards: not drawn flat
        const a = d.index[t], b = d.index[t + 1], c = d.index[t + 2];
        // the same face in two worn pieces (a cuff over the wrist): keep the outer one
        const corner = (i) => Math.round(d.pos[i * 3] * 1e4) + ',' + Math.round(d.pos[i * 3 + 1] * 1e4) + ',' + Math.round(d.pos[i * 3 + 2] * 1e4);
        const key = [corner(a), corner(b), corner(c)].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        for (const i of [a, b, c]) {
          pos.push(posed[i * 3], posed[i * 3 + 1], posed[i * 3 + 2]);
          for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], posed[i * 3 + k]); box[k + 3] = Math.max(box[k + 3], posed[i * 3 + k]); }
        }
        roles.push(d.roles[t / 3]);
        shade.push(d.tint[t], d.tint[t + 1], d.tint[t + 2]);
      }
    }
    const out = { pos: new Float32Array(pos), roles, shade: new Float32Array(shade), count: roles.length, box };
    while (buildCache.size >= 80) buildCache.delete(buildCache.keys().next().value); // oldest first, not all
    buildCache.set(json, out);
    return out;
  };

  // ---- colours ------------------------------------------------------------------------------------
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const hexRgb = (s) => { const n = parseInt(String(s || '#888888').slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  // linear rgb per role (three.js vertex colours and glTF base colours are linear)
  PD.palette = function (pd) {
    const c = Object.assign(PD.defaultColors(), pd.colors || {}), out = {};
    for (const k of Object.keys(c)) out[k] = hexRgb(c[k]).map(lin);
    out.hair2 = hexRgb(c.hair).map((v) => lin(Math.min(1, v * 1.25 + 0.04)));
    out.eyes = hexRgb(irisColor(pd)).map(lin);
    out.gloves = hexRgb('#20314a').map(lin);
    for (const [slot] of extraSlots) {
      const piece = PD.piece(pd.body?.frame || 'man', slot, pd.parts?.[slot]);
      if (piece) out[slot] = hexRgb(c[slot] || piece.defaultColor).map(lin);
    }
    out.sclera = hexRgb(SCLERA).map(lin);
    out.brow = hexRgb(c.hair).map((v) => lin(v * 0.85));
    out.lash = hexRgb('#1a1614').map(lin);
    return out;
  };
  PD.defaultColors = () => ({ eyes: EYES, skin: '#c08a5e', hair: '#3b2618', underwear: '#26262a', top: '#3d5a80', top2: '#e8e6e0', detail: '#a5282a', bottom: '#26262a', socks: '#e8e6e0', shoes: '#26262a', sole: '#e8e6e0', outer: '#3c3e44', outer2: '#26262a' });

  // Put one person into a triangle sink {solid}, each with .tri(a, b, c, colour) like
  // MB.vehicles.emit. id: a design id or a design record. o: {x, y, z, ang, s}.
  PD.emit = function (id, sinks, o) {
    const pd = typeof id === 'object' ? id : PD.get(id);
    // the map draws the lighter copy (lod 1) unless asked otherwise
    const m = pd && PD.build(pd, null, o.lod == null ? 1 : o.lod);
    if (!m || !sinks.solid) return 0;
    const pal = PD.palette(pd), cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1, pos = m.pos;
    const P = (j) => { const x = pos[j] * s, y = pos[j + 1] * s, z = pos[j + 2] * s; return [o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs]; };
    for (let i = 0; i < m.count; i++) {
      const c = pal[m.roles[i]] || pal.top, s0 = m.shade[i * 3], s1 = m.shade[i * 3 + 1], s2 = m.shade[i * 3 + 2];
      sinks.solid.tri(P(i * 9), P(i * 9 + 3), P(i * 9 + 6), s0 === 1 && s1 === 1 && s2 === 1 ? c : [c[0] * s0, c[1] * s1, c[2] * s2]);
    }
    return m.count;
  };

  // ---- design records -----------------------------------------------------------------------------
  const D = () => MB.doc;
  PD.list = () => (D() ? D().list(PATH) : []);
  PD.get = (id) => (D() ? D().get(PATH, id) : null);
  if (D()) D().on('load', () => {
    for (const pd of PD.list()) PD.loadMakeHumanParts(pd).catch(error => console.warn(error.message));
  });
  PD.measure = function (pd) {
    const m = PD.build(pd);
    if (!m || !m.count) return { wid: 0.5, dep: 0.3, hgt: PD.heightOf(pd) };
    return { wid: r2(m.box[3] - m.box[0]), dep: r2(m.box[5] - m.box[2]), hgt: r2(m.box[4]) };
  };
  // the parts a frame can wear: keeps pieces the frame has, swaps the rest for its first ones
  PD.fitParts = function (frame, parts) {
    const out = {};
    for (const [slot] of PD.SLOTS) {
      if (extraSlotIDs.has(slot) && !Object.prototype.hasOwnProperty.call(parts || {}, slot)) continue;
      const want = parts && parts[slot];
      const asset = assetByID.get(want);
      if (want && (PD.piece(frame, slot, want) || (asset?.slot === slot && asset.frames.includes(frame)))) out[slot] = want;
      else if (parts && parts[slot] === null && !OPTIONAL.has(slot)) out[slot] = null; // bald, or no top
      else out[slot] = OPTIONAL.has(slot) ? null : (PD.pieces(frame, slot)[0] || {}).id || null;
    }
    return out;
  };
  // a seeded random person; keep: {slot, 'skin', 'hairColor', 'height' or 'colours': true} leaves
  // those as they are (keeping a top, bottom or shoes keeps their colours too; keeping the hair
  // keeps the hairstyle, its colour is 'hairColor')
  PD.randomize = function (pd, seed, keep) {
    keep = keep || {};
    let st = (seed >>> 0) || 1;
    const rnd = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const frame = (pd.body && pd.body.frame) || 'man', out = clone(pd);
    out.parts = PD.fitParts(frame, out.parts);
    for (const [slot] of PD.SLOTS) {
      if (keep[slot] || extraSlotIDs.has(slot)) continue;
      const all = PD.pieces(frame, slot).filter((p) => !p.community);
      let list = all.filter((p) => p.native || rnd() < 0.35);
      if (slot === 'top' || slot === 'bottom' || slot === 'shoes') {
        // clothes made for the other body: about a third of the time, however many there are
        const fitted = all.filter((p) => !p.native), own = all.filter((p) => p.native);
        list = fitted.length && (rnd() < 1 / 3 || !own.length) ? fitted : own;
      }
      // pieces unusual for this body (a man in a dress) only now and then
      if (list.some((p) => p.rare)) { const usual = list.filter((p) => !p.rare); list = usual.length && rnd() > 0.04 ? usual : list; }
      if (slot === 'facialHair') out.parts[slot] = frame === 'man' && list.length && rnd() < 0.3 ? pick(list).id : null;
      else if (slot === 'outer') out.parts.outer = list.length && rnd() < 0.25 ? pick(list).id : null; // a jacket now and then
      else if (slot === 'hair') out.parts.hair = !list.length || (frame === 'man' && rnd() < 0.1) ? null : pick(list).id; // bald now and then
      else if (list.length) out.parts[slot] = pick(list).id;
    }
    if (!keep.build) {
      const b = Object.assign({}, out.body);
      for (const [k, , fr] of PD.SLIDERS) b[k] = fr.includes(frame) ? r2((rnd() * 2 - 1) * 0.7) : 0;
      out.body = b;
    }
    if (!keep.colours) out.colors = PD.randomColors(out, rnd, keep);
    if (!keep.height) out.body = Object.assign({}, out.body, { height: r2(PD.frame(frame).height * (0.94 + rnd() * 0.12)) });
    return out;
  };
  PD.randomColors = function (pd, rnd, keep) {
    keep = keep || {};
    if (typeof rnd !== 'function') { let st = (rnd >>> 0) || 7; rnd = () => ((st = (st * 1664525 + 1013904223) >>> 0) / 4294967296); }
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const c = Object.assign(PD.defaultColors(), pd.colors || {});
    if (!keep.skin) c.skin = pick(PD.SKIN)[1];
    if (!keep.underwear) c.underwear = pick(UNDERWEAR);
    // grey or white now and then; dyed hair only rarely
    if (!keep.hairColor) { const r = rnd(); c.hair = r < 0.03 ? pick(PD.HAIR_DYED)[1] : r < 0.15 ? pick(PD.HAIR.slice(8))[1] : pick(PD.HAIR.slice(0, 8))[1]; }
    if (!keep.top) {
      c.top = pick(PD.CLOTH)[1];
      do c.top2 = pick(PD.CLOTH)[1]; while (c.top2 === c.top);
      c.detail = pick(PD.CLOTH)[1];
    }
    if (!keep.bottom) c.bottom = pick(BOTTOMS);
    if (!keep.outer) { c.outer = pick(PD.CLOTH)[1]; c.outer2 = rnd() < 0.6 ? '#26262a' : pick(PD.CLOTH)[1]; }
    if (!keep.shoes) (c.shoes = pick(SHOES)), (c.socks = pick(SOCKS)), (c.sole = rnd() < 0.7 ? '#e8e6e0' : pick(SHOES));
    return c;
  };
  // Only new designs and explicit frame changes opt into the fitted heads.
  // Existing designs without a face keep their original geometry.
  const initialFace = (frame) => PD.faces(frame).find(f => f.id === (frame === 'woman' ? 'lillian' : 'jason'));
  PD.fresh = function (frame, seed) {
    frame = frame || 'man';
    const base = { id: D() ? D().uid('pd', PATH) : 'pd' + Date.now().toString(36), name: frame === 'woman' ? 'New woman' : 'New man', body: { frame, height: (PD.frame(frame) || { height: 1.7 }).height }, parts: PD.fitParts(frame, {}), colors: PD.defaultColors(), pose: 'stand' };
    const face = initialFace(frame);
    if (face) { base.body.face = face.id; base.colors.skin = face.color; }
    return seed ? PD.randomize(base, seed) : base;
  };
  // switching frame keeps the parts the new frame has and swaps the rest
  PD.withFrame = function (pd, frame) {
    const F = PD.frame(frame), old = PD.frame((pd.body && pd.body.frame) || 'man');
    const k = old ? PD.heightOf(pd) / old.height : 1;
    const body = Object.assign({}, pd.body, { frame, height: r2(F.height * k) });
    if (frame !== (pd.body?.frame || 'man')) {
      const face = initialFace(frame);
      if (face) body.face = face.id;
      else delete body.face;
    }
    return { body, parts: PD.fitParts(frame, pd.parts) };
  };

  // As a placeable for the Objects tool: {id: 'pdesign:<id>', name, len, w, h, personDesign}
  PD.asset = function (aid) {
    const id = aid.indexOf(PD.PREFIX) === 0 ? aid.slice(PD.PREFIX.length) : aid;
    const pd = PD.get(id);
    if (!pd) return null;
    const m = PD.measure(pd);
    return { id: PD.PREFIX + id, name: pd.name || 'Person', len: Math.max(0.3, m.dep), w: Math.max(0.45, m.wid), h: m.hgt, replaces: [], personDesign: id };
  };
  PD.placeable = () => (PD.ready() ? PD.list().map((pd) => PD.asset(PD.PREFIX + pd.id)) : []);

  // ---- rigged glTF for engines ---------------------------------------------------------------------
  // One skinned mesh in the bind (T-)pose with the frame's skeleton, a primitive and material per
  // colour role (named after the role, so an engine can recolour them), and the standing pose as
  // a one-frame animation 'Stand'. glTF: metres, +Y up, the person faces +Z. Returns an ArrayBuffer.
  function decompose(m) {
    const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
    const r = [m[0] / sx, m[1] / sx, m[2] / sx, m[4] / sy, m[5] / sy, m[6] / sy, m[8] / sz, m[9] / sz, m[10] / sz];
    // rotation matrix (column-major r) -> quaternion
    const m00 = r[0], m11 = r[4], m22 = r[8], tr = m00 + m11 + m22;
    let q;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(r[5] - r[7]) / s, (r[6] - r[2]) / s, (r[1] - r[3]) / s, 0.25 * s]; }
    else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [0.25 * s, (r[3] + r[1]) / s, (r[6] + r[2]) / s, (r[5] - r[7]) / s]; }
    else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(r[3] + r[1]) / s, 0.25 * s, (r[7] + r[5]) / s, (r[6] - r[2]) / s]; }
    else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(r[6] + r[2]) / s, (r[7] + r[5]) / s, 0.25 * s, (r[1] - r[3]) / s]; }
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return { t: [m[12], m[13], m[14]], r: q.map((v) => v / l), s: [sx, sy, sz] };
  }
  // The groups a rigged glTF is made of: flat (one per colour role, unindexed, see-through hair cards
  // left out, as the map draws them) or, with `look` (PD.riggedGlbTextured), textured like the
  // designer: the body by role, every textured piece as one indexed group with uvs and smooth normals.
  function glbGroups(pd, look) {
    const ch = PD.chosen(pd), skip = skipFor(ch, pd), groups = new Map();
    if (!look) {
      const seen = new Set();
      for (const { slot, piece } of ch) {
        const d = decode(piece), mp = posOf(d, pd);
        for (let t = 0; t < d.index.length; t += 3) {
          if (skip(slot, d, t / 3)) continue;
          if (thin(d, t / 3)) continue; // see-through hair cards: not drawn flat
          const ids = [d.index[t], d.index[t + 1], d.index[t + 2]];
          const corner = (i) => Math.round(d.pos[i * 3] * 1e4) + ',' + Math.round(d.pos[i * 3 + 1] * 1e4) + ',' + Math.round(d.pos[i * 3 + 2] * 1e4);
          const key = ids.map(corner).sort().join('|');
          if (seen.has(key)) continue;
          seen.add(key);
          const role = d.roles[t / 3];
          if (!groups.has(role)) groups.set(role, { name: role, role, pos: [], j: [], w: [] });
          const g = groups.get(role);
          for (const i of ids) {
            g.pos.push(mp[i * 3], mp[i * 3 + 1], mp[i * 3 + 2]);
            for (let k = 0; k < 4; k++) { g.j.push(d.joints[i * 4 + k]); g.w.push(d.weights[i * 4 + k] / 255); }
          }
        }
      }
      return [...groups.values()];
    }
    for (const { slot, piece } of ch) {
      const d = decode(piece);
      if (!d.uv) continue;
      const mp = posOf(d, pd), nv = d.pos.length / 3, kept = [];
      for (let t = 0; t < d.index.length; t += 3) if (!skip(slot, d, t / 3)) kept.push(t);
      // smooth normals, welded across uv seams (same position = same normal), as the designer draws
      const weld = new Map(), wid = new Int32Array(nv);
      for (let v = 0; v < nv; v++) {
        const k = Math.round(mp[v * 3] * 2e4) + ',' + Math.round(mp[v * 3 + 1] * 2e4) + ',' + Math.round(mp[v * 3 + 2] * 2e4);
        if (!weld.has(k)) weld.set(k, weld.size);
        wid[v] = weld.get(k);
      }
      const accN = new Float32Array(weld.size * 3);
      for (const t of kept) {
        const a = d.index[t] * 3, b = d.index[t + 1] * 3, c = d.index[t + 2] * 3;
        const ux = mp[b] - mp[a], uy = mp[b + 1] - mp[a + 1], uz = mp[b + 2] - mp[a + 2], wx = mp[c] - mp[a], wy = mp[c + 1] - mp[a + 1], wz = mp[c + 2] - mp[a + 2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        for (let q = 0; q < 3; q++) { const o = wid[d.index[t + q]] * 3; accN[o] += nx; accN[o + 1] += ny; accN[o + 2] += nz; }
      }
      for (const t of kept) {
        const role = d.roles[t / 3], key = piece.tex ? 'piece:' + slot : role;
        if (!groups.has(key)) groups.set(key, { name: piece.tex ? piece.id || slot : role, role, slot, piece, pos: [], nrm: [], uv: [], j: [], w: [], index: [], remap: new Map() });
        const g = groups.get(key);
        for (let q = 0; q < 3; q++) {
          const i = d.index[t + q], rk = piece.id + ':' + slot + ':' + i;
          let ni = g.remap.get(rk);
          if (ni === undefined) {
            ni = g.pos.length / 3;
            g.remap.set(rk, ni);
            const o = wid[i] * 3, l = Math.hypot(accN[o], accN[o + 1], accN[o + 2]) || 1;
            g.pos.push(mp[i * 3], mp[i * 3 + 1], mp[i * 3 + 2]);
            g.nrm.push(accN[o] / l, accN[o + 1] / l, accN[o + 2] / l);
            g.uv.push(d.uv[i * 2], d.uv[i * 2 + 1]);
            for (let k = 0; k < 4; k++) { g.j.push(d.joints[i * 4 + k]); g.w.push(d.weights[i * 4 + k] / 255); }
          }
          g.index.push(ni);
        }
      }
    }
    return [...groups.values()];
  }

  // Textures for a textured glTF, baked to the person's colours. glTF has one base colour factor
  // (at most 1) per material, so the colour over the texture's mean, and the mask's second colour,
  // go into the image itself: linear(pixel) x colour / mean, as the designer's shader does.
  const fileCache = new Map();
  const verQ = () => { const q = typeof document !== 'undefined' && [...document.scripts].find((x) => /person-designs\.js/.test(x.src)); return q && q.src.indexOf('?') > 0 ? q.src.slice(q.src.indexOf('?')) : ''; };
  function fetchBytes(src) {
    if (!fileCache.has(src)) fileCache.set(src, fetch(src + verQ()).then((r) => { if (!r.ok) throw new Error(src + ': ' + r.status); return r.arrayBuffer(); }).then((b) => new Uint8Array(b)));
    return fileCache.get(src);
  }
  const mimeOf = (src) => (/\.png$/i.test(src) ? 'image/png' : 'image/jpeg');
  async function pixelsOf(src, w, h) {
    const bytes = await fetchBytes(src), bmp = await createImageBitmap(new Blob([bytes], { type: mimeOf(src) }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const cv = document.createElement('canvas');
    cv.width = w || bmp.width; cv.height = h || bmp.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    return { data: cx.getImageData(0, 0, cv.width, cv.height), cv, cx };
  }
  const LIN8 = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const toS8 = (x) => { x = Math.max(0, Math.min(1, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); };
  async function bake(src, maskSrc, c1, c2, mean, keepAlpha) {
    const { data, cv, cx } = await pixelsOf(src), px = data.data;
    const mk = maskSrc ? (await pixelsOf(maskSrc, cv.width, cv.height)).data.data : null;
    const f1 = [0, 1, 2].map((k) => c1[k] / mean[k]), f2 = c2 ? [0, 1, 2].map((k) => c2[k] / mean[k]) : f1;
    // a LUT per channel and colour: 256 x 6 entries instead of a pow per pixel
    const lut = [f1, f2].map((f) => [0, 1, 2].map((k) => Uint8Array.from({ length: 256 }, (_, i) => toS8(LIN8[i] * f[k]))));
    for (let i = 0; i < px.length; i += 4) {
      const L = lut[mk && mk[i] >= 128 ? 1 : 0];
      px[i] = L[0][px[i]]; px[i + 1] = L[1][px[i + 1]]; px[i + 2] = L[2][px[i + 2]];
      if (!keepAlpha) px[i + 3] = 255;
    }
    cx.putImageData(data, 0, 0);
    const type = keepAlpha ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((res) => cv.toBlob(res, type, 0.92));
    return { mime: type, bytes: new Uint8Array(await blob.arrayBuffer()) };
  }
  // the materials of the textured groups: [{group, mat (glTF material without textures), images: {baseColor, normal}}]
  async function glbLook(pd, groups) {
    const K = kit(), pal = PD.palette(pd), out = [];
    const raw = async (src) => ({ mime: mimeOf(src), bytes: await fetchBytes(src) });
    for (const g of groups) {
      const c = pal[g.role] || pal.top || [0.5, 0.5, 0.5], piece = g.piece, slot = g.slot;
      const mat = { name: g.name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.85 } }, images = {};
      if (piece && piece.tex) {
        const T = piece.tex, mean = T.mean || [0.5, 0.5, 0.5], [r1, r2] = ROLE_PAIR[slot] || [g.role, g.role];
        const c1 = pal[r1] || c, c2 = pal[r2] || c1;
        images.baseColor = await bake(T.map, T.mask, c1, T.mask ? c2 : null, mean, !!T.alpha);
        if (T.normal) { images.normal = await raw(T.normal); mat.normalScale = T.normalScale || 1; }
        if (T.alpha) { mat.alphaMode = 'MASK'; mat.alphaCutoff = T.alpha; }
        mat.pbrMetallicRoughness.roughnessFactor = slot === 'hair' ? 0.6 : slot === 'shoes' ? 0.55 : (piece.roughness ?? 0.88);
      } else if (g.role === 'skin' && K.textures.skin) {
        const sk = communitySkin(pd) || PD.faceOf(pd)?.skin || K.textures.skin;
        if (sk.toon) mat.pbrMetallicRoughness.baseColorFactor = [c[0], c[1], c[2], 1];
        else images.baseColor = await bake(sk.src, null, c, null, sk.mean || [0.5, 0.35, 0.3], false);
        mat.doubleSided = false;
        mat.pbrMetallicRoughness.roughnessFactor = 0.62;
      } else if (g.role === 'sclera' || g.role === 'eyes') {
        const cv = eyeCanvas(g.role, irisColor(pd));
        const png = await new Promise(resolve => cv.toBlob(resolve, 'image/png'));
        images.baseColor = { mime: 'image/png', bytes: new Uint8Array(await png.arrayBuffer()) };
        mat.doubleSided = false;
        mat.pbrMetallicRoughness.roughnessFactor = 0.63;
      } else if (g.role === 'lash') {
        images.baseColor = await raw(SOFT_LASH);
        mat.alphaMode = 'BLEND';
        mat.pbrMetallicRoughness.roughnessFactor = 1;
      } else if (g.role === 'brow' && K.textures[g.role]) {
        images.baseColor = await raw(K.textures[g.role].src);
        mat.pbrMetallicRoughness.baseColorFactor = [c[0], c[1], c[2], 1];
        mat.alphaMode = 'MASK'; mat.alphaCutoff = 0.35;
      } else mat.pbrMetallicRoughness.baseColorFactor = [c[0], c[1], c[2], 1];
      out.push({ group: g, mat, images });
    }
    return out;
  }

  // A rigged glTF of a person (bind pose T-pose, skeleton, weights, the Stand pose and every loaded
  // clip). Flat colours per role; PD.riggedGlbTextured adds the textures (browser only).
  PD.riggedGlb = function (pd) { return glbOf(pd, null); };
  PD.riggedGlbTextured = async function (pd) {
    if (!PD.ready() || !pd) return null;
    await PD.loadMakeHumanParts(pd);
    const K = kit();
    if (!K.textures || typeof document === 'undefined' || typeof createImageBitmap === 'undefined') return glbOf(pd, null);
    const groups = glbGroups(pd, true);
    if (!groups.length) return glbOf(pd, null);
    return glbOf(pd, { groups, look: await glbLook(pd, groups) });
  };
  function glbOf(pd, look) {
    if (!PD.ready() || !pd) return null;
    const frame = (pd.body && pd.body.frame) || 'man', F = PD.frame(frame), bones = F.bones;
    const pal = PD.palette(pd), s = PD.heightOf(pd) / F.height;
    const groups = look ? look.groups : glbGroups(pd, null);
    const parts = [], views = [], accessors = [];
    let offset = 0;
    const view = (typed, target) => {
      const pad = (4 - (offset % 4)) % 4;
      if (pad) { parts.push(new Uint8Array(pad)); offset += pad; }
      views.push(Object.assign({ buffer: 0, byteOffset: offset, byteLength: typed.byteLength }, target ? { target } : {}));
      parts.push(typed);
      offset += typed.byteLength;
      return views.length - 1;
    };
    const acc = (typed, type, extra) => { accessors.push(Object.assign({ bufferView: view(typed, extra && extra.target), componentType: extra.ct, count: extra.count, type }, extra.more || {})); return accessors.length - 1; };
    const materials = [], prims = [], images = [], textures = [], imageOf = new Map();
    const texOf = (im) => {
      if (!imageOf.has(im)) {
        images.push({ bufferView: view(im.bytes), mimeType: im.mime });
        textures.push({ source: images.length - 1, sampler: 0 });
        imageOf.set(im, textures.length - 1);
      }
      return { index: imageOf.get(im) };
    };
    groups.forEach((g, gi) => {
      const n = g.pos.length / 3, pos = new Float32Array(g.pos);
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], pos[i]); mx[i % 3] = Math.max(mx[i % 3], pos[i]); }
      const attributes = { POSITION: acc(pos, 'VEC3', { ct: 5126, count: n, target: 34962, more: { min: mn, max: mx } }) };
      if (g.nrm) attributes.NORMAL = acc(new Float32Array(g.nrm), 'VEC3', { ct: 5126, count: n, target: 34962 });
      if (g.uv) attributes.TEXCOORD_0 = acc(new Float32Array(g.uv), 'VEC2', { ct: 5126, count: n, target: 34962 });
      attributes.JOINTS_0 = acc(new Uint8Array(g.j), 'VEC4', { ct: 5121, count: n, target: 34962 });
      attributes.WEIGHTS_0 = acc(new Float32Array(g.w), 'VEC4', { ct: 5126, count: n, target: 34962 });
      const prim = { attributes, material: materials.length, mode: 4 };
      if (g.index) prim.indices = acc(n > 65535 ? new Uint32Array(g.index) : new Uint16Array(g.index), 'SCALAR', { ct: n > 65535 ? 5125 : 5123, count: g.index.length, target: 34963 });
      if (look) {
        const L = look.look[gi], m = clone(L.mat), ns = m.normalScale;
        delete m.normalScale;
        if (L.images.baseColor) m.pbrMetallicRoughness.baseColorTexture = texOf(L.images.baseColor);
        if (L.images.normal) m.normalTexture = Object.assign(texOf(L.images.normal), ns && ns !== 1 ? { scale: ns } : {});
        materials.push(m);
      } else {
        const c = pal[g.role] || [0.5, 0.5, 0.5];
        materials.push({ name: g.role, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [c[0], c[1], c[2], 1], metallicFactor: 0, roughnessFactor: 0.9 } });
      }
      prims.push(prim);
    });
    // nodes: 0 = the person (carries the height scale), 1 = the mesh, 2.. = bones
    const wb = worlds(frame, 'bind');
    const ibm = new Float32Array(bones.length * 16);
    wb.forEach((m, i) => ibm.set(inv(m), i * 16));
    const IBM = acc(ibm, 'MAT4', { ct: 5126, count: bones.length });
    const nodes = [{ name: pd.name || 'Person', scale: [s, s, s], children: [1] }, { name: (pd.name || 'Person') + ' mesh', mesh: 0, skin: 0 }];
    bones.forEach((b) => {
      const d = decompose(b.bind);
      nodes.push({ name: b.name, translation: d.t, rotation: d.r, scale: d.s });
    });
    bones.forEach((b, i) => {
      if (b.parent >= 0) (nodes[2 + b.parent].children = nodes[2 + b.parent].children || []).push(2 + i);
      else nodes[0].children.push(2 + i);
    });
    // the standing pose as a one-frame clip (rotation + translation per bone)
    const time = acc(new Float32Array([0]), 'SCALAR', { ct: 5126, count: 1, more: { min: [0], max: [0] } });
    const channels = [], samplers = [], importedPose = makeHumanPose(frame, pd.pose);
    bones.forEach((b, i) => {
      const offset = i * 7;
      const d = importedPose ? { r: importedPose.subarray(offset, offset + 4), t: importedPose.subarray(offset + 4, offset + 7) } : decompose(b.stand);
      samplers.push({ input: time, output: acc(new Float32Array(d.r), 'VEC4', { ct: 5126, count: 1 }), interpolation: 'STEP' });
      channels.push({ sampler: samplers.length - 1, target: { node: 2 + i, path: 'rotation' } });
      samplers.push({ input: time, output: acc(new Float32Array(d.t), 'VEC3', { ct: 5126, count: 1 }), interpolation: 'STEP' });
      channels.push({ sampler: samplers.length - 1, target: { node: 2 + i, path: 'translation' } });
    });
    const animations = [{ name: importedPose ? assetByID.get(pd.pose).name : 'Stand', channels, samplers }];
    // the animation clips (js/person-clips.js, when loaded): loops repeat their first frame at the
    // end so engines wrap them seamlessly
    for (const name of PD.clipNames(frame)) {
      const c = clipOf(frame, name);
      if (!c) continue;
      const n = c.n + (c.loop ? 1 : 0), times = new Float32Array(n);
      for (let i = 0; i < n; i++) times[i] = i / c.fps;
      const tIn = acc(times, 'SCALAR', { ct: 5126, count: n, more: { min: [0], max: [times[n - 1]] } });
      const ch = [], sm = [];
      bones.forEach((b, i) => {
        // a track that never moves is one key (time 0), held for the whole clip
        const R = c.r[i], T = c.t[i], nr = R.length === 4 ? 1 : n, nt = T.length === 3 ? 1 : n;
        const rot = new Float32Array(nr * 4), tr = new Float32Array(nt * 3);
        let prev = null;
        for (let f = 0; f < nr; f++) {
          const src = f % c.n, q = Array.from(R.subarray(src * 4, src * 4 + 4));
          if (prev && prev[0] * q[0] + prev[1] * q[1] + prev[2] * q[2] + prev[3] * q[3] < 0) for (let k = 0; k < 4; k++) q[k] = -q[k];
          const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
          for (let k = 0; k < 4; k++) rot[f * 4 + k] = q[k] / l;
          prev = rot.slice(f * 4, f * 4 + 4);
        }
        for (let f = 0; f < nt; f++) for (let k = 0; k < 3; k++) tr[f * 3 + k] = T[(f % c.n) * 3 + k];
        sm.push({ input: nr === 1 ? time : tIn, output: acc(rot, 'VEC4', { ct: 5126, count: nr }), interpolation: nr === 1 ? 'STEP' : 'LINEAR' });
        ch.push({ sampler: sm.length - 1, target: { node: 2 + i, path: 'rotation' } });
        sm.push({ input: nt === 1 ? time : tIn, output: acc(tr, 'VEC3', { ct: 5126, count: nt }), interpolation: nt === 1 ? 'STEP' : 'LINEAR' });
        ch.push({ sampler: sm.length - 1, target: { node: 2 + i, path: 'translation' } });
      });
      animations.push({ name: name.charAt(0).toUpperCase() + name.slice(1), channels: ch, samplers: sm, extras: { loop: c.loop, borrowed: c.borrowed, speed: c.speed || undefined, metresPerCycle: c.metresPerCycle || undefined } });
    }
    const tail = (4 - (offset % 4)) % 4;
    if (tail) { parts.push(new Uint8Array(tail)); offset += tail; }
    const json = {
      asset: { version: '2.0', generator: 'Open World Map Builder · Person Builder' },
      extras: { personDesign: clone(pd), frame, assetCredits: PD.makeHumanCredits(pd), kit: kit().format + '@' + kit().version, colors: Object.assign(PD.defaultColors(), pd.colors || {}), note: 'Bind pose is a T-pose; the first clip is the pose the map shows; the other clips (Idle, Walk, Run...) are in place, extras.speed is the ground speed in m/s at the kit height (scale it by the root scale). ' + (look ? 'Materials are named after the piece (textured, colours baked into the image) or the body colour role.' : 'Materials are named after colour roles.') },
      scene: 0, scenes: [{ name: pd.name || 'Person', nodes: [0] }], nodes,
      meshes: [{ name: pd.name || 'Person', primitives: prims }],
      skins: [{ name: frame + ' skeleton', joints: bones.map((_, i) => 2 + i), inverseBindMatrices: IBM, skeleton: 2 }],
      animations,
      materials, accessors, bufferViews: views, buffers: [{ byteLength: offset }],
    };
    if (images.length) Object.assign(json, { images, textures, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] });
    const enc = new TextEncoder();
    let jb = enc.encode(JSON.stringify(json));
    const jpad = (4 - (jb.length % 4)) % 4;
    if (jpad) { const p = new Uint8Array(jb.length + jpad).fill(0x20); p.set(jb); jb = p; }
    const total = 12 + 8 + jb.length + 8 + offset, out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, jb.length, true); dv.setUint32(16, 0x4e4f534a, true);
    out.set(jb, 20);
    let o = 20 + jb.length;
    dv.setUint32(o, offset, true); dv.setUint32(o + 4, 0x004e4942, true);
    o += 8;
    for (const p of parts) { out.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), o); o += p.byteLength; }
    return out.buffer;
  };
})();

