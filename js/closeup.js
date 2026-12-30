// Close-up detail (CLOSE_DETAIL_PLAN.md): a third level of detail, drawn only near the camera.
// Step 1, the look test: trees and bushes within the close radius are drawn with the Stylized
// Nature MegaKit models (js/nature-kit.js, made by tools/nature_kit.py), fitted to the same crown
// the middle level draws, and lawns near the camera get grass tufts. The middle level's trees
// fold away inside the radius (view3d.js CLOSE_CUT). The kit loads the first time this is on.
(function () {
  const MB = window.MB;
  const C = (MB.closeup = { on: false, radius: 80, grassR: 24, test: { twisted: true, dead: false } });
  try {
    C.on = localStorage.getItem('mb.close') === '1';
    C.radius = +localStorage.getItem('mb.close.radius') || 80;
  } catch (e) { /* private mode */ }
  const MARGIN = 6; // trees are gathered this much past the radius, so the camera can move a little between rebuilds
  const VER = ((document.currentScript && document.currentScript.src.match(/\?v=(\w+)/)) || [])[1] || '1';

  let H = null, THREE = null, kit = null, loading = null;
  const geos = new Map(), mats = new Map(), depthMats = new Map();
  let treeGroup = null, grassGroup = null, lastTree = null, lastGrass = null, lastVer = '';
  let mask = null;
  const BAND = (MB.view3d && MB.view3d.CLOSE_BAND) || 10;

  // ---- the kit ---------------------------------------------------------------------------------
  function loadKit() {
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      if (MB.natureKit) return res();
      const el = document.createElement('script');
      el.src = 'js/nature-kit.js?v=' + VER;
      el.onload = () => res();
      el.onerror = () => rej(new Error('nature kit did not load'));
      document.head.append(el);
    }).then(() => (kit = MB.natureKit));
    return loading;
  }
  const dec = (s, T) => {
    const bin = atob(s), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new T(u8.buffer);
  };
  // a model's size and crown: the kit's, or one of ours (js/shrubgen.js, made on first use)
  const genModels = new Map();
  function gen(id) {
    let m = genModels.get(id);
    if (!m) genModels.set(id, (m = MB.shrubgen.model(id, THREE)));
    return m;
  }
  const isGen = (id) => !!(MB.shrubgen && MB.shrubgen.has(id));
  const meta = (id) => (isGen(id) ? gen(id) : kit.models[id]);
  // one model's parts as geometries (made once)
  function partsOf(id) {
    let g = geos.get(id);
    if (g) return g;
    if (isGen(id)) {
      geos.set(id, (g = gen(id).built));
      return g;
    }
    const m = kit.models[id];
    const low = m.h < 0.9; // grass, clover, flowers, small plants (bushes are lit like crowns)
    g = m.parts.map((p) => {
      const geo = new THREE.BufferGeometry(), pos = Float32Array.from(dec(p.pos, Int16Array), (v) => v * p.ps);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      // Foliage light: small plants take the ground's light (normals straight up), so a tuft is
      // never darker than the lawn it stands on; leaves on trees and bushes lean their normals out
      // from the middle of the crown, so the crown is lit as one soft mass (like the middle level).
      let nrm = new Float32Array(dec(p.nrm, Int8Array)).map((v) => v / 127);
      if (p.foliage) {
        const cr = m.crown || [0, m.h, m.w / 2], cy = (cr[0] + cr[1]) / 2;
        for (let i = 0; i < nrm.length; i += 3) {
          let x, y, z;
          if (low) (x = 0), (y = 1), (z = 0);
          else {
            const ox = pos[i], oy = (pos[i + 1] - cy) * 0.8 + (cr[1] - cr[0]) * 0.15, oz = pos[i + 2], ol = Math.hypot(ox, oy, oz) || 1;
            x = nrm[i] * 0.35 + (ox / ol) * 0.65;
            y = nrm[i + 1] * 0.35 + (oy / ol) * 0.65;
            z = nrm[i + 2] * 0.35 + (oz / ol) * 0.65;
          }
          const l = Math.hypot(x, y, z) || 1;
          nrm[i] = x / l; nrm[i + 1] = y / l; nrm[i + 2] = z / l;
        }
      }
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      const uq = dec(p.uv, Uint16Array), uv = new Float32Array(uq.length);
      for (let i = 0; i < uq.length; i++) uv[i] = p.uv0[i & 1] + (uq[i] / 65535) * p.uvs[i & 1];
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(dec(p.index, p.big ? Uint32Array : Uint16Array), 1));
      geo.computeBoundingSphere();
      return { geo, tex: p.tex, ntex: p.ntex, foliage: p.foliage, mat: p.mat };
    });
    geos.set(id, g);
    return g;
  }
  // The pack's textures are painted colour; tinted parts keep only their light and dark (luminance
  // over the texture's average), times the instance colour, so a tree takes its species colour.
  const texCache = new Map();
  function texture(name) {
    let t = texCache.get(name);
    if (t) return t;
    const tex = new THREE.TextureLoader().load('assets/nature/' + name + '?v=' + VER, (tx) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 32;
      const cx = cv.getContext('2d');
      cx.drawImage(tx.image, 0, 0, 32, 32);
      const d = cx.getImageData(0, 0, 32, 32).data, lin = (v) => Math.pow(v / 255, 2.2);
      let sum = 0, n = 0;
      // the average over the painted pixels: not the see-through ones, nor the blank white margin
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128 || Math.min(d[i], d[i + 1], d[i + 2]) > 235) continue;
        sum += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
        n++;
      }
      t.mean.value = n ? Math.max(0.02, sum / n) : 0.2;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    t = { tex, mean: { value: 0.2 } };
    texCache.set(name, t);
    return t;
  }
  // kind: 'tint' (foliage, recoloured), 'cut' (foliage, own colours), 'solid' (bark, rock),
  // 'plain' (no picture: the leafy core inside one of our shrubs, in its instance colour)
  function material(part, kind, extra) {
    const key = (kind === 'plain' ? '' : part.tex) + '|' + kind + '|' + (extra || '');
    let m = mats.get(key);
    if (m) return m;
    const t = kind === 'plain' ? { tex: null, mean: { value: 1 } } : texture(part.tex);
    const foliage = kind === 'tint' || kind === 'cut';
    m = new THREE.MeshLambertMaterial({ map: t.tex, alphaTest: foliage ? 0.5 : 0, side: foliage ? THREE.DoubleSide : THREE.FrontSide });
    if (part.ntex && !foliage) m.normalMap = texture(part.ntex).tex, m.normalMap.colorSpace = THREE.NoColorSpace;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uMean = t.mean;
      let frag = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMean;');
      if (kind === 'tint' || kind === 'bark') frag = frag.replace('#include <map_fragment>', `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D(map, vMapUv);
          diffuseColor.a *= sampledDiffuseColor.a;
          float tl = dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb *= tl / uMean;
        #endif`);
      // both faces of a leaf or blade take the same light (three flips the back face's normal,
      // which turns an upward normal down and the blade black): undo the flip
      if (foliage) frag = frag.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif');
      // (at night leaves pass on a little of the sky's light, as the middle level's crowns do: without
      // it a tree under the dark ground half of the sky light goes pitch black)
      if (foliage && H.U3.uNight) {
        sh.uniforms.uNight = H.U3.uNight;
        frag = frag.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.03 * uNight * vec3(0.8, 0.9, 1.0);');
      }
      if (extra === 'tree') {
        // the other half of the middle level's cross-fade (view3d CLOSE_CUT): drawn where it isn't
        sh.uniforms.uClose = H.U3.uClose;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uClose; varying float vCloseF;').replace('#include <begin_vertex>', `#include <begin_vertex>
          vCloseF = 0.0;
          #ifdef USE_INSTANCING
            vCloseF = uClose.z > 0.0 ? smoothstep(uClose.z - ${BAND.toFixed(1)}, uClose.z, distance(instanceMatrix[3].xz, uClose.xy)) : 1.0;
            if (vCloseF >= 1.0) transformed = vec3(0.0);
          #endif`);
        frag = frag.replace('#include <common>', '#include <common>\nvarying float vCloseF;\nfloat closeDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }')
          .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCloseF > 0.0 && closeDither() < vCloseF) discard;');
      }
      sh.fragmentShader = frag;
      if (extra === 'grass') {
        sh.uniforms.uMask = mask.uMask;
        sh.uniforms.uMaskC = mask.uMaskC;
        sh.uniforms.uFade = mask.uFade;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask; uniform vec4 uMaskC; uniform vec3 uFade;').replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
          {
            // nothing grows where something stands on the ground (a road, a walk, a porch, a building)
            vec3 io = instanceMatrix[3].xyz;
            vec2 muv = vec2((io.x - uMaskC.x) / (2.0 * uMaskC.z) + 0.5, (uMaskC.y - io.z) / (2.0 * uMaskC.z) + 0.5);
            // (and not right at the edge of one either: a tuft is wider than its root)
            float e = 0.22 / (2.0 * uMaskC.z);
            for (int k = 0; k < 5; k++) {
              vec2 o = k == 0 ? vec2(0.0) : k == 1 ? vec2(e, 0.0) : k == 2 ? vec2(-e, 0.0) : k == 3 ? vec2(0.0, e) : vec2(0.0, -e);
              vec4 mk = texture2D(uMask, muv + o);
              if (mk.g > 0.5 && (mk.b > 0.5 || mk.r + uMaskC.w > io.y + 0.012)) transformed = vec3(0.0);
            }
            // and the tufts shrink away towards the edge of the patch
            transformed *= 1.0 - smoothstep(uFade.z * 0.7, uFade.z, distance(io.xz, uFade.xy));
          }
          #endif`);
      }
    };
    m.customProgramCacheKey = () => 'close:' + key; // the hook's code is the same for every kind: keep their programs apart
    if (H.lampPools) H.lampPools(m); // (the street lamps' light at night, js/view3d.js)
    mats.set(key, m);
    return m;
  }
  function depthMat(part) {
    let m = depthMats.get(part.tex);
    if (!m) depthMats.set(part.tex, (m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texture(part.tex).tex, alphaTest: 0.5 })));
    return m;
  }

  // ---- which model for which tree ----------------------------------------------------------------
  const MODELS = {
    maple: ['CommonTree_1', 'CommonTree_2', 'CommonTree_5'],
    oak: ['CommonTree_1', 'CommonTree_2'],
    birch: ['CommonTree_3', 'CommonTree_4'],
    pine: ['Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5'],
    fir: ['Pine_1', 'Pine_2', 'Pine_3'],
    shrub: ['Bush_Common'],
  };
  // species with a model of their own: ours (js/shrubgen.js) where the pack has nothing like them
  const TWISTED = ['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3', 'TwistedTree_4', 'TwistedTree_5'];
  const SPECIES = {
    boxwood: ['Gen_Boxwood'], rhododendron: ['Gen_Rhododendron'], 'mountain-laurel': ['Gen_Laurel'],
    hydrangea: ['Gen_Hydrangea'], rose: ['Gen_Rose'], forsythia: ['Gen_Forsythia'],
    sagebrush: ['Gen_Sage'], creosote: ['Gen_Creosote'], palmetto: ['Gen_Palmetto'], palm: ['Gen_Palm'], 'fan-palm': ['Gen_Palm'], 'queen-palm': ['Gen_Palm'], 'coconut-palm': ['Gen_Palm'], cycad: ['Gen_Palm'], pandanus: ['Gen_Pandanus'], gajumaru: ['Gen_Gajumaru'],
    hibiscus: ['Gen_Rhododendron'], bougainvillea: ['Gen_Bougainvillea'], willow: ['Gen_Willow'],
    fern: ['Fern_1'], huckleberry: ['Gen_Huckleberry'], blueberry: ['Gen_Huckleberry'], bramble: ['Gen_Bramble'],
    mesquite: TWISTED, 'live-oak': TWISTED, 'palo-verde': ['CommonTree_3', 'CommonTree_4'],
    // San Francisco's street trees, each its own (REGION_PACK_GUIDE.md 8a): the pohutukawa's low
    // gnarled spread, the Brisbane box upright, the ficus a dense dome, the plane the broad common
    // tree, the Victorian box and the flowering gum round heads of their own
    'nz-christmas-tree': ['TwistedTree_2', 'TwistedTree_4', 'TwistedTree_5'], 'brisbane-box': ['CommonTree_4'], ficus: ['CommonTree_5'],
    'london-plane': ['CommonTree_1', 'CommonTree_2'], 'victorian-box': ['CommonTree_5', 'CommonTree_2'], 'red-flowering-gum': ['CommonTree_2', 'CommonTree_1'],
    // every pack's street and yard trees by the shape of the real tree (REGION_PACK_GUIDE.md 8a,
    // audit 2026-12-16): the kit's slender open trees (3, 4) for the fine-leaved and upright ones,
    // its dense round head (5) for the clipped-looking ones, its broad trees (1, 2) for the big
    // spreading shade trees, its gnarled low spreads for the flowering and umbrella trees, its
    // conifers for the conifers; the banana its own (shrubgen Gen_Banana)
    'honey-locust': ['CommonTree_3', 'CommonTree_4'], ginkgo: ['CommonTree_3', 'CommonTree_4'], eucalyptus: ['CommonTree_3', 'CommonTree_4'],
    'quaking-aspen': ['CommonTree_3', 'CommonTree_4'], 'narrowleaf-cottonwood': ['CommonTree_3', 'CommonTree_4'], 'green-ash': ['CommonTree_4', 'CommonTree_2'],
    linden: ['CommonTree_5'], 'callery-pear': ['CommonTree_5'], magnolia: ['CommonTree_5'], fukugi: ['CommonTree_5'], hanamizuki: ['CommonTree_5', 'TwistedTree_3'],
    'norway-maple': ['CommonTree_5', 'CommonTree_1'], 'silver-maple': ['CommonTree_1', 'CommonTree_2'], elm: ['CommonTree_1', 'CommonTree_2'], zelkova: ['CommonTree_1', 'CommonTree_2'],
    hackberry: ['CommonTree_2', 'CommonTree_5'], 'willow-oak': ['CommonTree_1', 'CommonTree_2'], 'pin-oak': ['CommonTree_1', 'CommonTree_2'], 'bur-oak': ['TwistedTree_1', 'TwistedTree_3'],
    cottonwood: ['CommonTree_1', 'CommonTree_2'], camphor: ['CommonTree_1', 'CommonTree_2', 'CommonTree_5'], 'tropical-almond': ['TwistedTree_3', 'TwistedTree_1'],
    'yoshino-cherry': ['TwistedTree_1', 'TwistedTree_3', 'TwistedTree_5'], 'saucer-magnolia': ['TwistedTree_2', 'TwistedTree_4'], 'crape-myrtle': ['TwistedTree_2', 'TwistedTree_4'],
    jacaranda: ['TwistedTree_1', 'TwistedTree_3'], monkeypod: ['TwistedTree_1', 'TwistedTree_3'], deigo: ['TwistedTree_2', 'TwistedTree_5'], plumeria: ['TwistedTree_2', 'TwistedTree_4'],
    'japanese-maple': ['TwistedTree_2', 'TwistedTree_4', 'TwistedTree_5'], 'trident-maple': ['CommonTree_5', 'TwistedTree_3'],
    'ryukyu-pine': ['TwistedTree_1', 'Pine_4'], 'douglas-fir': ['Pine_1', 'Pine_2'], cedar: ['Pine_2', 'Pine_3'], 'blue-spruce': ['Pine_1', 'Pine_3'],
    'engelmann-spruce': ['Pine_1', 'Pine_2'], 'subalpine-fir': ['Pine_3'], 'lodgepole-pine': ['Pine_4', 'Pine_5'], 'bald-cypress': ['Pine_2', 'Pine_3'],
    banana: ['Gen_Banana'],
    // rural Japan: the sugi and hinoki the kit's tall conifers, the red pine its gnarled spread over
    // a pine, the persimmon and oak its broad trees, the bamboo and the tea bush ours
    sugi: ['Pine_1', 'Pine_2'], hinoki: ['Pine_2', 'Pine_3'], 'japanese-red-pine': ['TwistedTree_1', 'Pine_4'],
    persimmon: ['TwistedTree_3', 'CommonTree_5'], 'konara-oak': ['CommonTree_1', 'CommonTree_2'],
    bamboo: ['Gen_Bamboo'], 'tea-bush': ['Gen_Boxwood'], 'weeping-cherry': ['TwistedTree_2', 'TwistedTree_5'], 'weeping-willow': ['TwistedTree_4', 'CommonTree_3'],
    'japanese-larch': ['Pine_4', 'Pine_5'], 'sakhalin-fir': ['Pine_3', 'Pine_1'], beech: ['CommonTree_1', 'CommonTree_4'],
  };
  // the flowers of a flowering bush: its own colour (from the species), or set here where the
  // species colour is its leaves
  const BLOOM = { forsythia: [0.95, 0.62, 0.03], rhododendron: [0.75, 0.16, 0.36], 'mountain-laurel': [0.95, 0.62, 0.72], hibiscus: [0.78, 0.1, 0.12] };
  const GREEN_SPECIES = new Set(['rhododendron', 'mountain-laurel', 'hibiscus']); // species whose own colour is their leaves
  const FLOWERING = new Set(['hydrangea', 'rose', 'forsythia', 'rhododendron', 'mountain-laurel', 'hibiscus', 'bougainvillea']);
  // (wild grass and wildflowers, and the flowers of a garden: js/meadow.js)
  if (MB.meadow) { for (const s in MB.meadow.models) SPECIES[s] = MB.meadow.models[s]; for (const s in MB.meadow.color) { BLOOM[s] = MB.meadow.color[s]; FLOWERING.add(s); } }
  const pick = (list, t) => list[Math.floor(t.hv * 997) % list.length];
  function modelFor(t) {
    if (C.test.dead && t.kind !== 'shrub') return 'DeadTree_' + (1 + (Math.floor(t.hv * 991) % 5));
    if (MB.treeClose.has(t.species)) { const k = MB.treeForms.pick(t.species, t.hv); return 'Tree_' + t.species + (k >= 0 ? '_' + 'abc'[k] : t.hv < 0.5 ? '_a' : '_b'); } // (grown on the middle level's own crown: tree-close.js)
    if (SPECIES[t.species]) return pick(SPECIES[t.species], t);
    if (C.test.twisted && t.kind === 'oak' && t.crown > 6.4) return pick(TWISTED, t);
    if (t.kind === 'shrub') return 'Bush_Common';
    const list = MODELS[t.kind];
    return list ? pick(list, t) : null;
  }
  const LEAF_GREEN = [0.06, 0.16, 0.04];
  // Does the close level draw this tree itself? (view3d marks the middle copy to give way, aClose)
  C.has = (species, kind) => MB.treeClose.has(species) || !!SPECIES[species] || kind === 'shrub' || !!MODELS[kind];

  // ---- building the close set --------------------------------------------------------------------
  function clearGroup(g) {
    if (!g) return;
    for (const m of [...g.children]) {
      g.remove(m);
      m.dispose();
    }
  }
  // where the close level is centred, and how far it reaches across the ground
  function centre() {
    const cp = H.camera.position, x = cp.x, y = -cp.z, gz = H.meshGroundAt(x, y), h = Math.max(0, cp.y - gz);
    return { x, y, gz, r: Math.sqrt(Math.max(0, C.radius * C.radius - h * h)), h };
  }
  // Everything the close level draws in place of a middle-level plant, as items:
  // {id: kit model, x, y, z, rot, sx, sy, colour(part) -> [r, g, b]}
  // A kit tree's trunk at its foot: the widest its bark reaches out from the axis in the lowest
  // 4% of its height (the root flare), in the model's own units
  const footR = new Map();
  function trunkFoot(id) {
    if (footR.has(id)) return footR.get(id);
    const m = meta(id);
    let r = 0;
    if (m && isGen(id)) r = m.foot || 0;
    else if (m) for (const p of m.parts) {
      if (p.foliage) continue;
      const pos = dec(p.pos, Int16Array), lim = m.h * 0.04;
      for (let i = 0; i < pos.length; i += 3) if (pos[i + 1] * p.ps < lim) r = Math.max(r, Math.hypot(pos[i] * p.ps, pos[i + 2] * p.ps));
    }
    footR.set(id, r);
    return r;
  }
  // A kit tree's crown skin: foliage vertices out at the edge of the leaf cloud (beyond 78% of
  // the way out from its middle, scaled to its own spread), in the model's units: where blossom
  // shows among the leaves (blossomFor)
  const skinV = new Map();
  function crownSkin(id) {
    if (skinV.has(id)) return skinV.get(id);
    const m = meta(id), pts = [];
    if (m && isGen(id)) for (const p of m.built) { if (!p.foliage || p.mat === 'core') continue; const a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) pts.push([a.getX(i), a.getY(i), a.getZ(i)]); }
    else if (m) for (const p of m.parts) {
      if (!p.foliage) continue;
      const pos = dec(p.pos, Int16Array);
      for (let i = 0; i < pos.length; i += 3) pts.push([pos[i] * p.ps, pos[i + 1] * p.ps, pos[i + 2] * p.ps]);
    }
    let out = [];
    if (pts.length) {
      const c = [0, 1, 2].map((a) => pts.reduce((s, q) => s + q[a], 0) / pts.length);
      const sp = [0, 1, 2].map((a) => Math.max(...pts.map((q) => Math.abs(q[a] - c[a]))) || 1);
      const d = pts.map((q) => Math.hypot((q[0] - c[0]) / sp[0], (q[1] - c[1]) / sp[1], (q[2] - c[2]) / sp[2]));
      const lim = [...d].sort((a, b) => a - b)[Math.floor(d.length * 0.78)];
      out = pts.filter((q, i) => d[i] >= lim && q[1] > c[1] - sp[1] * 0.35);
    }
    skinV.set(id, out);
    return out;
  }
  // San Francisco's flowering street trees close up (REGION_PACK_GUIDE.md 8a): the New Zealand
  // Christmas tree's crimson bottlebrush tufts, the red flowering gum's coral-red clusters, set on
  // leaf vertices of the drawn crown's skin, so they sit among the leaves and never float off them
  // (and every other pack's flowering trees the same way: jacaranda's violet, the cherries' and
  // saucer magnolia's pink, the crape myrtle's magenta, the deigo's coral red, plumeria's cream,
  // the dogwood's white bracts, the Callery pear's white, the southern magnolia's few big cups)
  const BLOSSOM = { 'nz-christmas-tree': [[0.48, 0.01, 0.025], [0.62, 0.02, 0.04], [0.33, 0.008, 0.016]], 'red-flowering-gum': [[0.75, 0.08, 0.04], [0.7, 0.04, 0.04], [0.87, 0.2, 0.1]],
    jacaranda: [[0.3, 0.2, 0.62], [0.36, 0.25, 0.7], [0.26, 0.16, 0.55]], 'yoshino-cherry': [[0.92, 0.72, 0.78], [0.96, 0.82, 0.86], [0.86, 0.6, 0.68]],
    'saucer-magnolia': [[0.86, 0.5, 0.62], [0.95, 0.78, 0.82], [0.7, 0.3, 0.45]], 'crape-myrtle': [[0.75, 0.15, 0.42], [0.85, 0.3, 0.55], [0.62, 0.1, 0.32]],
    deigo: [[0.8, 0.1, 0.05], [0.9, 0.2, 0.08], [0.68, 0.06, 0.04]], plumeria: [[0.95, 0.92, 0.8], [0.96, 0.85, 0.5], [0.95, 0.75, 0.75]],
    hanamizuki: [[0.95, 0.93, 0.9], [0.92, 0.75, 0.8], [0.97, 0.96, 0.94]], 'callery-pear': [[0.94, 0.94, 0.9], [0.97, 0.97, 0.94]], magnolia: [[0.95, 0.93, 0.85]] };
  const BLOSSOM_N = { magnolia: 1.2, plumeria: 2.5, 'callery-pear': 4, hanamizuki: 4 }; // (how thick per crown area; the rest take 5)
  function blossomFor(t, it, out) {
    const ks = BLOSSOM[t.species];
    if (!ks) return;
    const skin = crownSkin(it.id);
    if (!skin.length) return;
    const n = Math.min(skin.length, Math.round(t.crownW * t.crownW * (BLOSSOM_N[t.species] || 5))), cr = Math.cos(it.rot), sr = Math.sin(it.rot);
    for (let i = 0; i < n; i++) {
      const v = skin[Math.floor(hpick(t.x + i * 0.37, t.y - i * 0.61, 11) * skin.length)];
      const lx = v[0] * it.sx, ly = v[1] * it.sy, lz = v[2] * it.sx;
      // (three's rotation about +y, then into map axes: three x = map x, three z = -map y)
      const X = lx * cr + lz * sr, Z = -lx * sr + lz * cr;
      // (a tuft is a little cluster of small soft blossoms, set a little way into the crown, among the leaves: one
      // faceted ball of 10-20 cm read as a pale rock stuck on the tree up close)
      const hl = Math.hypot(X, Z) || 1, inX = (X / hl) * 0.28, inZ = (Z / hl) * 0.28, r0 = 0.06 + hpick(t.x, t.y, i + 40) * 0.05;
      for (let j = 0; j < 6; j++) {
        const a = hpick(t.x, t.y, i * 7 + j + 120) * Math.PI * 2, dr = r0 * 1.6 * hpick(t.y, t.x, i * 7 + j + 160), dz = (hpick(t.x, t.y, i * 7 + j + 200) - 0.5) * r0 * 1.2;
        out.push({ x: it.x + X - inX + Math.cos(a) * dr, y: it.y - Z + inZ + Math.sin(a) * dr, z: it.z + ly + dz, r: r0 * (0.22 + 0.14 * hpick(t.y, t.x, i * 7 + j + 240)), k: ks[Math.floor(hpick(t.x, t.y, i * 7 + j + 80) * ks.length)] });
      }
    }
  }
  function treeItem(t) {
    const id = modelFor(t);
    const m = id && meta(id);
    if (!m) return null;
    const cr = m.crown || [0, m.h, m.w / 2];
    let sy = (t.trunkH + t.crownH) / cr[1], sink = 0;
    const tree = MB.treeClose.has(t.species), spire = t.kind !== 'shrub' && MB.treeForms.of(t.species) === 'spire' && !isGen(id);
    // (a fir's boughs start where they should: the pack's bare lower trunk goes into the ground)
    if (spire && cr[0] * sy > t.trunkH) (sy = t.crownH / (cr[1] - cr[0])), (sink = cr[0] * sy - t.trunkH);
    let sx = tree ? t.crownW / m.w : t.kind === 'shrub' ? Math.min(sy * 1.8, Math.max(sy * 0.6, t.crownW / 2 / cr[2])) : spire ? t.crownW / 2 / cr[2] : Math.min(sy * 1.4, Math.max(sy * 0.7, t.crownW / 2 / cr[2]));
    // a street tree in its pit (t.pit, the pit's side): the trunk's flare stays inside the earth,
    // a hand's width clear of the paving round it (narrowing the whole tree if it must)
    if (t.pit > 0) { const fr = trunkFoot(id); if (fr > 0) sx = Math.min(sx, (t.pit / 2 - 0.08) / fr); }
    const flowering = t.kind === 'shrub' && FLOWERING.has(t.species), bloom = BLOOM[t.species];
    const leaves = flowering && !GREEN_SPECIES.has(t.species) ? LEAF_GREEN : t.leaf;
    return { id, x: t.x, y: t.y, z: t.z - 0.05 - sink, rot: t.rot, sx, sy,
      colour: (part) => (part.mat === 'heads' ? MB.meadow.heads[t.species] || leaves : part.mat === 'core' ? leaves.map((v) => v * (tree ? 0.5 : 0.95)) : part.mat === 'dead' ? [0.3, 0.2, 0.1] : part.mat === 'cactus' ? leaves.map((v) => v * 1.15) : part.mat === 'spines' ? [0.75, 0.68, 0.5]
        : !part.foliage ? (t.bark ? t.bark.map((v) => v * 1.25) : [1, 1, 1])
        : part.mat === 'Flowers' && flowering ? bloom || t.leaf.map((v) => v * 1.6) : leaves) };
  }
  // a garden's shrub (view3d buildGardens ball). Round: the pack bush or, for about a third, a
  // clipped boxwood ball, at the shrub's size and colour. Cone: the middle level's cone stays (as
  // the core) and a skin of needle sprigs is laid over it.
  // New Orleans' garden shrubs: azaleas in bloom (pink, magenta, white, coral), sago palms, elephant
  // ears, saw palmetto and ferns, picked by where each stands
  const AZALEA = [[0.85, 0.2, 0.5], [0.7, 0.08, 0.35], [0.95, 0.9, 0.92], [0.95, 0.4, 0.4], [0.9, 0.45, 0.7]];
  const NOLA_SHRUB = [['Gen_Rhododendron', 4], ['Gen_Sago', 2], ['Gen_ElephantEar', 3], ['Gen_Palmetto', 1], ['Fern_1', 2]];
  const hpick = (x, y, s) => Math.abs(Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453) % 1;
  function nolaPlant(x, y, z, h, w, rot, leaf, list, s) {
    const tot = list.reduce((a, e) => a + e[1], 0);
    let r = hpick(x, y, s) * tot, id = list[0][0];
    for (const [i, wt] of list) { if (r < wt) { id = i; break; } r -= wt; }
    const m = meta(id);
    if (!m) return null;
    const cr = m.crown || [0, m.h, m.w / 2], sy = h / cr[1], sx = Math.min(sy * 1.4, Math.max(sy * 0.7, w / 2 / cr[2]));
    const bloom = AZALEA[Math.floor(hpick(x, y, s + 5) * AZALEA.length)], lk = id === 'Gen_ElephantEar' ? [0.05, 0.16, 0.035] : id === 'Gen_Sago' ? [0.06, 0.2, 0.05] : leaf;
    return { id, x, y, z, rot, sx, sy, colour: (part) => (part.mat === 'Flowers' ? bloom : !part.foliage ? [0.55, 0.42, 0.3] : part.mat === 'core' ? lk.map((v) => v * 0.9) : lk) };
  }
  function bushItem(b) {
    const k = b.color.map((v) => v * 0.95), rot = (b.x * 3.7 + b.y * 1.3) % 6.283;
    if (b.nola && !b.cone) { const it = nolaPlant(b.x, b.y, b.z + 0.02, Math.max(0.8, b.h * 1.1), b.r * 2.2, rot, k, NOLA_SHRUB, 1); if (it) return it; }
    if (b.sage && meta('Gen_Sage')) { const cr = meta('Gen_Sage').crown || [0, 1, 0.5]; return { id: 'Gen_Sage', x: b.x, y: b.y, z: b.z + 0.02, rot, sx: (b.r * 1.1) / cr[2], sy: (b.h * 1.1) / cr[1], colour: (part) => (!part.foliage ? [0.45, 0.4, 0.34] : k) }; }
    if (b.cone) return { id: 'Gen_ConeShell', x: b.x, y: b.y, z: b.z + 0.05, rot, sx: b.r, sy: b.h, colour: () => k };
    const box = Math.abs(Math.sin(b.x * 7.31 + b.y * 3.17) * 437.5) % 1 < 0.35, id = box ? 'Gen_Boxwood' : 'Bush_Common', cr = meta(id).crown;
    return { id, x: b.x, y: b.y, z: b.z + 0.02, rot, sx: (b.r * (box ? 1.02 : 1.1)) / cr[2], sy: (b.h * (box ? 1 : 1.05)) / cr[1],
      colour: (part) => (part.mat === 'core' ? k.map((v) => v * 0.95) : k) };
  }
  // a bay of hedge (view3d rebuildFences): a skin of leaf clusters over the middle level's box
  function hedgeItem(e) {
    const k = e.color.map((v) => v * 0.92), bl = e.bloom && e.bloom.map((v) => v * 1.2);
    return { id: bl ? 'Gen_HedgeBloom' : 'Gen_HedgeShell', x: e.x, y: e.y, z: e.z, rot: e.ang, sx: e.len, sy: e.h, sz: e.w * 0.86, colour: (part) => (part.mat === 'Flowers' ? bl : k) };
  }
  // a flower in a bed: a single flower on its stem, in the bed's colour
  const STEM = [0.05, 0.12, 0.03];
  // in New Orleans a bed is mostly greenery: ferns and elephant ears, with flowers between
  function flowerItem(f) {
    if (f.nola) {
      const r = hpick(f.x, f.y, 9);
      if (r < 0.43) return nolaPlant(f.x, f.y, f.z - 0.06, 0.55 + hpick(f.x, f.y, 3) * 0.25, 0.7, f.rot, [0.06, 0.18, 0.04], [['Fern_1', 1]], 2);
      if (r < 0.72) return nolaPlant(f.x, f.y, f.z - 0.06, 0.8 + hpick(f.x, f.y, 4) * 0.4, 0.9, f.rot, [0.05, 0.16, 0.035], [['Gen_ElephantEar', 1]], 2);
    }
    // (which of the two by where it stands, so an edit elsewhere never swaps it)
    const kd = MB.meadow.flower(f.color, f.x, f.y), id = 'Gen_Bed_' + kd, s = ((f.h + 0.1) * MB.meadow.GARDEN[kd][0]) / meta(id).h;
    return { id, x: f.x, y: f.y, z: f.z - 0.02, rot: f.rot, sx: s, sy: s, colour: (part) => (part.mat === 'Flowers' ? f.color.map((v) => v * 1.25) : part.mat === 'eye' ? (kd === 'sunflower' ? [0.06, 0.025, 0.01] : [0.75, 0.42, 0.02]) : STEM) };
  }
  // every plant the close level draws within R of a point
  function gather(x, y, R) {
    const items = [], bloom = [];
    for (const t of H.treesNear(x, y, R)) { const it = treeItem(t); if (it) { items.push(it); blossomFor(t, it, bloom); } }
    items.bloom = bloom;
    if (R < 1000 && MB.meadow) { const wild = MB.meadow.near(H, x, y, R); for (const t of wild.plants) { const it = treeItem(t); if (it) items.push(it); } for (const f of wild.floor) items.push({ id: f.id, x: f.x, y: f.y, z: f.z, rot: f.rot, sx: f.s, sy: f.s, colour: () => f.k }); }
    const gd = H.gardenNear(x, y, R);
    gd.bushes.forEach((b) => items.push(bushItem(b)));
    if (H.hedgesNear) H.hedgesNear(x, y, R).forEach((e) => items.push(hedgeItem(e)));
    gd.flowers.forEach((f) => items.push(flowerItem(f)));
    return items;
  }
  // how a part is drawn: 'plain' (a shrub's leafy core), 'tint' (foliage) or 'bark'
  const kindOf = (part) => (part.mat === 'core' ? 'plain' : part.foliage ? 'tint' : 'bark');
  function buildTrees(c) {
    clearGroup(treeGroup);
    if (c.r <= 4) return;
    const R = c.r + MARGIN, items = gather(c.x, c.y, R);
    const byModel = new Map();
    for (const it of items) {
      if (!byModel.has(it.id)) byModel.set(it.id, []);
      byModel.get(it.id).push(it);
    }
    C.drawn = Object.fromEntries([...byModel].map(([id, its]) => [id, its.length])); // (which models the last build drew, how many: for tests)
    // the blossom tufts: one instanced cluster shape, each in its own red
    C.blossom = items.bloom.length;
    if (items.bloom.length) {
      const geo = new THREE.IcosahedronGeometry(1, 1), im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), items.bloom.length);
      const m4 = new THREE.Matrix4(), cc = new THREE.Color();
      items.bloom.forEach((b, i) => { m4.makeScale(b.r, b.r * 0.8, b.r).setPosition(b.x, b.z, -b.y); im.setMatrixAt(i, m4); im.setColorAt(i, cc.setRGB(b.k[0], b.k[1], b.k[2])); });
      im.castShadow = true;
      im.computeBoundingSphere();
      treeGroup.add(im);
    }
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (const [id, its] of byModel) {
      for (const part of partsOf(id)) {
        // bark is recoloured too (to the species' bark, as the middle level paints it); kept opaque
        const kind = kindOf(part);
        const im = new THREE.InstancedMesh(part.geo, material(part, kind, 'tree'), its.length);
        if (kind === 'tint') im.customDepthMaterial = depthMat(part);
        its.forEach((it, i) => {
          q.setFromAxisAngle(up, it.rot);
          ps.set(it.x, it.z, -it.y);
          sc.set(it.sx, it.sy, it.sz || it.sx);
          im.setMatrixAt(i, mtx.compose(ps, q, sc));
          const k = it.colour(part);
          im.setColorAt(i, col.setRGB(k[0], k[1], k[2]));
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere();
        treeGroup.add(im);
      }
    }
  }


  // A height picture of everything standing on the ground near the camera (roads, walks, porches,
  // buildings, fences, furniture), seen straight down: grass is left out wherever it is covered.
  function makeMask() {
    const S = 512;
    const rt = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, depthBuffer: true });
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
    const uBase = { value: 0 };
    const mat = new THREE.ShaderMaterial({
      uniforms: { uBase },
      vertexShader: `varying float vH; attribute vec3 sp; varying float vPat;
        void main() {
          vPat = sp.z;
          vec4 wp = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          wp = modelMatrix * wp;
          vH = wp.y;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: 'uniform float uBase; uniform float uPaved; varying float vH; varying float vPat; void main(){ if (uPaved > 0.5 && vPat > 18.9 && vPat < 20.99) discard; gl_FragColor = vec4(vH - uBase, 1.0, uPaved, 1.0); }',
      side: THREE.DoubleSide,
    });
    // (painted grass, patterns 19 and 20, grows its tufts like any other)
    // paving (roads, drives, walks, lot surfaces) lies right on the ground, so it is marked as
    // covered whatever its height (blue); everything else by how far it stands up (red)
    const paved = mat.clone();
    paved.uniforms = { uBase, uPaved: { value: 1 } };
    mat.uniforms.uPaved = { value: 0 };
    return { rt, cam, mat, paved, uBase, uMask: { value: rt.texture }, uMaskC: { value: new THREE.Vector4(0, 0, 1, 0) }, uFade: { value: new THREE.Vector3(0, 0, 0) } };
  }
  function drawMask(c, G) {
    const { rt, cam, mat } = mask;
    cam.left = -G; cam.right = G; cam.top = G; cam.bottom = -G;
    cam.position.set(c.x, c.gz + 1000, -c.y);
    cam.up.set(0, 0, -1);
    cam.lookAt(c.x, c.gz, -c.y);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    mask.uBase.value = c.gz;
    const keep = new Set(['roads', 'rail', 'furniture', 'fences', 'buildings'].map((k) => H.groups[k]).filter(Boolean));
    const vis = H.scene.children.map((o) => o.visible);
    H.scene.children.forEach((o) => (o.visible = keep.has(o)));
    const r = H.renderer, prevT = r.getRenderTarget(), prevC = r.getClearColor(new THREE.Color()), prevA = r.getClearAlpha(), prevS = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    // each mesh drawn with the mask's material for the moment (paving or standing), then put back
    const swapped = [];
    for (const gr of keep) gr.traverse((o) => {
      if (!o.isMesh || !o.visible || o.parent === openGroup) return;
      const pv = gr === H.groups.roads || gr === H.groups.rail || !!o.userData.flat;
      swapped.push([o, o.material]);
      o.material = pv ? mask.paved : mat;
    });
    // (no sky behind it: the scene's background would fill every empty pixel as "covered")
    const prevBg = H.scene.background, prevFog = H.scene.fog;
    H.scene.background = null;
    H.scene.fog = null;
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(H.scene, cam);
    r.setRenderTarget(prevT);
    r.setClearColor(prevC, prevA);
    for (const [o, m] of swapped) o.material = m;
    H.scene.background = prevBg;
    H.scene.fog = prevFog;
    r.shadowMap.autoUpdate = prevS;
    H.scene.children.forEach((o, i) => (o.visible = vis[i]));
    mask.uMaskC.value.set(c.x, -c.y, G, c.gz);
  }

  // Grass tufts on open ground: one try per square metre, steady from frame to frame (a hash of
  // the square), thinning out with distance; clover and wispy grass only close in.
  const hash = (i, j, s) => {
    const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453;
    return h - Math.floor(h);
  };
  // Every tuft a square of ground could grow, kept until the ground or the map changes (only the squares newly come upon are
  // worked out as the camera moves)
  const LAWN_SQ = 8, lawn = new Map();
  let lawnVer = null, grassSeen = null, grassAt = 0;
  function lawnSquare(si, sj) {
    const out = [], sea = H.sea(), land = MB.terrain.exists();
    for (let i = si * LAWN_SQ; i < (si + 1) * LAWN_SQ; i++) for (let j = sj * LAWN_SQ; j < (sj + 1) * LAWN_SQ; j++) {
      const x0 = i + hash(i, j, 1), y0 = j + hash(i, j, 2);
      for (let k = 0; k < 5; k++) {
        const keep = hash(i, j, 20 + k) + k;
        if (keep > 4.2) continue;
        const x = k ? i + hash(i, j, 30 + k) : x0, y = k ? j + hash(i, j, 40 + k) : y0, g = H.meshGroundAt(x, y), above = g - sea;
        if (land && (above < 1.7 || above > 140)) continue; // (a flat map has no sea to be above)
        const tint = MB.meadow.lawnAt(x, y);
        if (!tint || Math.hypot(H.meshGroundAt(x + 1, y) - g, H.meshGroundAt(x, y + 1) - g) > 0.5) continue;
        const r = hash(i, j, 50 + k);
        // clover in patches (a slow wave over the lawn), a little taller grass here and there
        const patch = Math.sin(x * 0.31 + Math.sin(y * 0.23) * 2) * Math.sin(y * 0.27 + Math.sin(x * 0.19) * 2);
        out.push({ x0, y0, x, y, g, r, keep, clover: patch > 0.55 && r < 0.5, s: 0.8 + 0.4 * hash(x, y, 7), high: hash(y, x, 8), b: 0.85 + 0.35 * hash(x, y, 11), k: tint });
      }
    }
    return out;
  }
  function buildGrass(c) {
    clearGroup(grassGroup);
    const R = Math.min(C.grassR, c.r);
    if (R < 4) return;
    drawMask(c, R + 2);
    mask.uFade.value.set(c.x, -c.y, R);
    const picks = tufts(c, R);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    for (const [id, pts] of picks) {
      for (const part of partsOf(id)) {
        const im = new THREE.InstancedMesh(part.geo, material(part, 'tint', 'grass'), pts.length);
        pts.forEach((t, n) => {
          const o = tuft(id, t);
          q.setFromAxisAngle(up, t.r * 40);
          ps.set(t.x, o.z, -t.y);
          sc.set(o.s, o.h, o.s);
          im.setMatrixAt(n, mtx.compose(ps, q, sc));
          im.setColorAt(n, col.setRGB(...o.col));
        });
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.frustumCulled = false;
        im.receiveShadow = true;
        grassGroup.add(im);
      }
    }
  }
  // one tuft: how wide and high, its foot and its color
  const tuft = (id, t) => ({ s: t.s * (id === 'Clover_1' ? 1.0 : 1.1), h: t.s * (id === 'Grass_Common_Short' ? 0.28 + 0.14 * t.high : 0.45 + 0.2 * t.high), z: t.g - 0.02 + (t.k.up || 0), col: [t.k[0] * t.b, t.k[1] * t.b, t.k[2] * t.b] });
  // where they stand: model id -> the lawn squares' tufts
  function tufts(c, R) {
    const picks = new Map(), ver = MB.meadow.version(H), S = LAWN_SQ;
    if (ver !== lawnVer || lawn.size > 900) (lawnVer = ver), lawn.clear();
    for (let i = Math.floor((c.x - R) / S); i <= Math.floor((c.x + R) / S); i++) for (let j = Math.floor((c.y - R) / S); j <= Math.floor((c.y + R) / S); j++) {
      const key = i + ',' + j;
      let l = lawn.get(key);
      if (!l) lawn.set(key, (l = lawnSquare(i, j)));
      for (const t of l) {
        const d = Math.hypot(t.x0 - c.x, t.y0 - c.y);
        // tries per square metre: four near the camera, thinning to under one at the edge
        // (smaller tufts, so more of them)
        if (d > R || t.keep > (d < 10 ? 4.2 : 4.2 - ((d - 10) / (R - 10)) * 3.4)) continue;
        const id = d < 14 && t.clover ? 'Clover_1' : t.r < 0.03 ? 'Grass_Common_Tall' : 'Grass_Common_Short';
        if (!picks.has(id)) picks.set(id, []);
        picks.get(id).push(t);
      }
    }
    return picks;
  }

  // ---- doors and windows (js/openings.js) ---------------------------------------------------------
  // Parts added over the painted openings: drawn inside the radius only, dithering in across the
  // edge band (the other way round from the middle trees' fade, as nothing gives way to them).
  let openMats = null, openGroup = null;
  function fadeInside(m) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uClose = H.U3.uClose;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOpenW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpenW = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uClose; varying vec2 vOpenW;\nfloat closeDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          {
            float f = uClose.z > 0.0 ? smoothstep(uClose.z - ${BAND.toFixed(1)}, uClose.z, distance(vOpenW, uClose.xy)) : 1.0;
            if (f > 0.0 && closeDither() < f) discard;
          }`);
    };
    return m;
  }
  // Wood fibre on the close props (close-props.js wood(): a `grain` attribute, the way the fibre runs
  // times how strongly it shows; zero, or absent, on everything else). Fine streaks a centimetre or
  // two across and a metre or so long, wandering, stronger on dark stained wood (as the buildings'
  // view3d.js bwood), fading out with distance before they could shimmer.
  function woodFibre(m) {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 grain; varying vec3 vGrain; varying vec3 vGrainW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain; vGrainW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vGrain; varying vec3 vGrainW;
        float gh3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float gn3(vec3 x) {
          vec3 i = floor(x), f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(gh3(i), gh3(i + vec3(1, 0, 0)), f.x), mix(gh3(i + vec3(0, 1, 0)), gh3(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(gh3(i + vec3(0, 0, 1)), gh3(i + vec3(1, 0, 1)), f.x), mix(gh3(i + vec3(0, 1, 1)), gh3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`).replace('#include <color_fragment>', `#include <color_fragment>
        {
          float gs = length(vGrain);
          if (gs > 0.01) {
            vec3 ax = vGrain / gs;
            float al = dot(vGrainW, ax), dist = distance(cameraPosition, vGrainW);
            vec3 pp = vGrainW - ax * al; // (across the fibre: squeezed fine; along it: long)
            float wan = gn3(pp * 3.0 + ax * al * 0.4) * 2.0;
            float w1 = gn3(pp * 48.0 + ax * (al * 0.9 + wan));
            float w2 = gn3(pp * 130.0 + ax * (al * 2.4 + 5.0));
            float fade = smoothstep(16.0, 3.0, dist), fine = smoothstep(7.0, 1.5, dist);
            float ring = smoothstep(0.62, 0.78, gn3(pp * 22.0 + ax * (al * 0.35 + wan * 0.5))); // (darker late-wood lines)
            float fib = mix(0.5, smoothstep(0.2, 0.8, w1) - ring * 0.45, fade) * 0.65 + mix(0.5, w2, fine) * 0.35;
            float amp = mix(0.36, 0.7, smoothstep(0.3, 0.06, dot(diffuseColor.rgb, vec3(0.3333)))) * min(gs, 1.0);
            diffuseColor.rgb *= 1.0 - 0.6 * amp + amp * fib;
          }
        }`);
    };
    m.customProgramCacheKey = () => 'close-wood';
    return m;
  }
  // The doors and windows and the city pieces are built a square of the map at a time (CELL metres
  // a side) and kept while the camera stays near: moving on builds only the squares coming into
  // reach, nearest first, a few milliseconds' worth a frame (gathering the whole circle again every
  // few metres took half a second and more on a busy street, so walking, flying or turning round
  // at street level ran at a few frames a second). The squares overshoot the circle; the close
  // level's edge (fadeInside) cuts them the same as before. What follows the camera itself (the
  // rails' sleepers, platforms, rice rows: close-props.js part.live) is still built round it.
  const CELL = 32, CELL_MS = 5;
  const cells = new Map(); // 'i,j' -> {meshes, cp, cc, names}
  let lastRest = null, liveMeshes = [], cellsPending = 0, cellsAt = null, cellsBuilt = 0, cellsSettled = false;
  function openMesh(g, list) {
    if (!openMats) {
      openMats = { m: woodFibre(fadeInside(new THREE.MeshLambertMaterial({ vertexColors: true }))), d: fadeInside(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })) };
      openMats.m.customProgramCacheKey = () => 'closeOpen';
      if (H.lampPools) H.lampPools(openMats.m);
    }
    const mesh = new THREE.Mesh(g, openMats.m);
    mesh.customDepthMaterial = openMats.d;
    mesh.castShadow = mesh.receiveShadow = true;
    openGroup.add(mesh);
    list.push(mesh);
  }
  function dropMeshes(list) {
    for (const m of list) {
      openGroup.remove(m);
      m.geometry.dispose();
    }
    list.length = 0;
  }
  function dropCells() {
    for (const rec of cells.values()) (dropMeshes(rec.meshes), dropMeshes(rec.fine.meshes));
    cells.clear();
    cellsAt = null;
  }
  // the squares buildings were drawn again in (their trim stands out from the walls a little)
  function dropCellsIn(boxes) {
    const T = 4;
    for (const [k, rec] of cells) {
      const x = rec.i * CELL, y = rec.j * CELL;
      if (!boxes.some((b) => b[0] - T < x + CELL && b[2] + T > x && b[1] - T < y + CELL && b[3] + T > y)) continue;
      dropMeshes(rec.meshes);
      dropMeshes(rec.fine.meshes);
      cells.delete(k);
    }
    cellsAt = null;
  }
  function buildCell(i, j) {
    const box = [i * CELL, j * CELL, (i + 1) * CELL, (j + 1) * CELL], cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL, R = CELL * 0.71;
    const rec = { i, j, meshes: [], cp: null, cc: null, names: [], fine: { meshes: [], at: null, cc: null } };
    const gs = [
      MB.openings && H.openingsNear ? MB.openings.build(THREE, H.openingsNear(cx, cy, R), cx, cy, R, box) : null,
      MB.closeCity ? MB.closeCity.build(THREE, H, cx, cy, R, box) : null,
      MB.closeProps ? MB.closeProps.build(THREE, H, cx, cy, R, { cell: box }) : null,
    ];
    if (MB.closeCity) rec.cc = MB.closeCity.stats;
    if (MB.closeProps) (rec.cp = MB.closeProps.stats), (rec.names = MB.closeProps.nameTiles || []);
    for (const g of gs) if (g) openMesh(g, rec.meshes);
    cells.set(i + ',' + j, rec);
    cellsBuilt++;
    return rec;
  }
  // A cell's fine city pieces (close-city.js FINE: lace, railings, shutters, ... each drawn only
  // within its own reach of the camera): built apart from the rest and again once the camera has
  // moved FINE_STEP metres, for the cells within the furthest reach only.
  const FINE_STEP = 6;
  function buildFine(rec, c) {
    dropMeshes(rec.fine.meshes);
    rec.fine.at = { x: c.x, y: c.y };
    const box = [rec.i * CELL, rec.j * CELL, (rec.i + 1) * CELL, (rec.j + 1) * CELL], R = CELL * 0.71;
    const g = MB.closeCity.build(THREE, H, (rec.i + 0.5) * CELL, (rec.j + 0.5) * CELL, R, box, [c.x, c.y]);
    rec.fine.cc = MB.closeCity.stats;
    if (g) openMesh(g, rec.fine.meshes);
  }
  // (the distance from a point to a cell's square)
  const cellDist = (i, j, x, y) => Math.hypot(Math.max(i * CELL - x, 0, x - (i + 1) * CELL), Math.max(j * CELL - y, 0, y - (j + 1) * CELL));
  // the squares within the radius built and their fine pieces kept up (a few milliseconds' worth
  // a frame, nearest first), those well out of reach let go
  function updateCells(c) {
    const R = c.r > 4 ? c.r + MARGIN : 0;
    // (once the camera has come to rest, a settling pass: the squares kept past the radius let go
    // and every fine piece built again round the very spot, so what is drawn at a view is the same
    // whatever way the camera came there)
    const still = cellsAt && Math.hypot(c.x - cellsAt.x, c.y - cellsAt.y) < 1 && Math.abs(R - cellsAt.R) < 1;
    if (!cellsPending && still && cellsSettled) return;
    const settle = !cellsPending && still;
    cellsSettled = settle;
    if (!still) cellsAt = { x: c.x, y: c.y, R };
    const fineStep = settle ? 0.05 : FINE_STEP, keepPast = settle ? 0 : CELL / 2;
    const fineMax = MB.closeCity && MB.closeCity.build && MB.closeCity.FINE_MAX ? Math.min(R, MB.closeCity.FINE_MAX) : 0;
    let changed = false;
    const jobs = [];
    for (const [k, rec] of cells) {
      const d = cellDist(rec.i, rec.j, c.x, c.y);
      if (!R || d > R + keepPast) {
        dropMeshes(rec.meshes);
        dropMeshes(rec.fine.meshes);
        cells.delete(k);
        changed = true;
      } else if (d > fineMax) {
        if (rec.fine.at) (dropMeshes(rec.fine.meshes), (rec.fine.at = rec.fine.cc = null), (changed = true));
      } else if (!rec.fine.at || Math.hypot(c.x - rec.fine.at.x, c.y - rec.fine.at.y) > fineStep) jobs.push([d, rec]);
    }
    if (R) for (let i = Math.floor((c.x - R) / CELL); i <= Math.floor((c.x + R) / CELL); i++) for (let j = Math.floor((c.y - R) / CELL); j <= Math.floor((c.y + R) / CELL); j++) {
      if (cells.has(i + ',' + j)) continue;
      const d = cellDist(i, j, c.x, c.y);
      if (d <= R) jobs.push([d, null, i, j]);
    }
    jobs.sort((p, q) => p[0] - q[0]);
    const t0 = performance.now();
    let done = 0;
    for (const [d, rec, i, j] of jobs) {
      if (done && performance.now() - t0 > CELL_MS) break;
      const r = rec || buildCell(i, j);
      if (d <= fineMax) buildFine(r, c);
      done++;
    }
    cellsPending = jobs.length - done;
    if (done || changed) {
      cellStats();
      if (MB.view3d.wake) MB.view3d.wake();
    }
  }
  // what the squares in reach drew, added up (the builders' stats, for tests and the console)
  function cellStats() {
    const add = (to, st) => { if (st) for (const k in st) to[k] = (to[k] || 0) + st[k]; return to; };
    let cp = {}, cc = {};
    const names = [];
    for (const rec of cells.values()) {
      add(cp, rec.cp);
      add(cc, rec.cc);
      add(cc, rec.fine.cc);
      names.push(...rec.names);
    }
    if (MB.closeProps) {
      add(cp, liveStats);
      MB.closeProps.stats = cp;
      MB.closeProps.nameTiles = names;
    }
    if (MB.closeCity) MB.closeCity.stats = cc;
  }
  let liveStats = null;
  function buildLive(c) {
    dropMeshes(liveMeshes);
    liveStats = null;
    if (c.r <= 4 || !MB.closeProps) return;
    const g = MB.closeProps.build(THREE, H, c.x, c.y, c.r + MARGIN, { live: true });
    liveStats = MB.closeProps.stats;
    if (g) openMesh(g, liveMeshes);
    cellStats();
  }

  // ---- high city pieces (Art Deco crowns: js/close-city.js buildHigh) -------------------------------
  // by distance from the camera itself (the rest of the close level is centred on the ground under
  // it), rebuilt when the camera has moved a few metres; no fade at the edge (they are small at R)
  let highGroup = null, highMat = null, lastHigh = null;
  function buildHigh(p) {
    for (const m of [...highGroup.children]) { highGroup.remove(m); m.geometry.dispose(); }
    lastHigh = p;
    if (!p || !MB.closeCity || !MB.closeCity.buildHigh) return;
    const g = MB.closeCity.buildHigh(THREE, H, p.x, p.y, p.z, C.radius + MARGIN);
    if (!g) return;
    if (!highMat) highMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(g, highMat);
    mesh.castShadow = mesh.receiveShadow = true;
    highGroup.add(mesh);
  }

  // ---- aerial lines and antler arches (js/close-structures.js) ---------------------------------------
  let structGroup = null;
  function buildStructures(c) {
    for (const m of [...structGroup.children]) {
      structGroup.remove(m);
      m.geometry.dispose(); // (the antler shapes are kept: they are made once)
      if (m.isInstancedMesh) m.dispose();
    }
    if (c.r <= 4 || !MB.closeStructures) return;
    for (const m of MB.closeStructures.build(THREE, H, c.x, c.y, c.r + MARGIN)) structGroup.add(m);
  }

  // ---- each frame --------------------------------------------------------------------------------
  function ensure() {
    if (treeGroup) return true;
    if (!MB.view3d.ready || !MB.view3d.closeHost) return false;
    H = MB.view3d.closeHost();
    THREE = H.THREE;
    treeGroup = new THREE.Group();
    treeGroup.name = 'close-trees';
    H.groups.trees.add(treeGroup);
    grassGroup = new THREE.Group();
    grassGroup.name = 'close-grass'; C.test.grass = grassGroup;
    H.scene.add(grassGroup);
    openGroup = new THREE.Group();
    openGroup.name = 'close-openings';
    H.groups.buildings.add(openGroup);
    highGroup = new THREE.Group();
    highGroup.name = 'close-high';
    H.groups.buildings.add(highGroup);
    structGroup = new THREE.Group();
    structGroup.name = 'close-structures';
    H.scene.add(structGroup);
    if (!mask) mask = makeMask();
    return true;
  }
  function tick() {
    if (!C.on || !kit || !ensure()) return;
    const c = centre(), ver = H.treeVersion();
    const stale = !lastTree || ver !== lastVer || Math.hypot(c.x - lastTree.x, c.y - lastTree.y) > MARGIN - 1 || c.r > lastTree.r + 1 || c.r < lastTree.r - 8;
    // the swap follows the camera every frame; the set of close trees only needs rebuilding when
    // the camera has gone further than the margin they were gathered with
    H.U3.uClose.value.set(c.x, -c.y, c.r > 4 ? c.r : 0);
    const cp = H.camera.position, hp = { x: cp.x, y: -cp.z, z: cp.y };
    if (stale || !lastHigh || Math.hypot(hp.x - lastHigh.x, hp.y - lastHigh.y, hp.z - lastHigh.z) > MARGIN - 1) buildHigh(hp);
    if (ver !== lastVer) {
      // (the map changed: every square built again, or those its buildings were drawn again in)
      const rest = H.restVersion(), boxes = H.takeRedrawn();
      if (rest !== lastRest || !boxes) dropCells();
      else dropCellsIn(boxes);
      lastRest = rest;
    }
    if (stale) {
      lastTree = c;
      lastVer = ver;
      buildTrees(c);
      buildLive(c);
      buildStructures(c);
      H.U3.uClose.value.set(c.x, -c.y, c.r > 4 ? c.r : 0);
    } else if (MB.meadow && c.r > 4) MB.meadow.ahead(H, c.x, c.y, c.r + MARGIN * 2 + 2);
    updateCells(c);
    // (painted, built on or moved to another region while standing still: laid again once that has settled)
    const now = MB.meadow.version(H); if (now !== grassSeen) (grassSeen = now), (grassAt = performance.now());
    if ((now !== lawnVer && performance.now() - grassAt > 250) || !lastGrass || Math.hypot(c.x - lastGrass.x, c.y - lastGrass.y) > 4 || Math.abs(Math.min(C.grassR, c.r) - Math.min(C.grassR, lastGrass.r)) > 3) {
      lastGrass = c;
      buildGrass(c);
    }
  }
  C.refresh = () => {
    lastTree = lastGrass = lastHigh = null;
    if (H) dropCells();
  };
  C.setRadius = (r) => {
    C.radius = r;
    try { localStorage.setItem('mb.close.radius', String(r)); } catch (e) { /* private mode */ }
    C.refresh();
  };
  C.toggle = async function (on) {
    C.on = on == null ? !C.on : !!on;
    try { localStorage.setItem('mb.close', C.on ? '1' : '0'); } catch (e) { /* private mode */ }
    if (C.on) {
      await loadKit();
      C.refresh();
    } else if (treeGroup) {
      clearGroup(treeGroup);
      clearGroup(grassGroup);
      dropCells();
      dropMeshes(liveMeshes);
      buildStructures({ r: 0 });
      buildHigh(null);
      H.U3.uClose.value.set(0, 0, 0);
    }
    if (H) H.refreshHud();
    else if (MB.view3d.closeHost && MB.view3d.ready) MB.view3d.closeHost().refreshHud();
  };
  C._debug = () => ({ mask }); // for tests
  C._cells = () => ({ size: cells.size, built: cellsBuilt, pending: cellsPending });
  // For engines (the Godot cookbook): every plant the close level would draw, anywhere on the map,
  // and the models they use. host: MB.view3d's closeHost() (from cookbookScene). Each item:
  // {id, x, y, z (map), rot, sx, sy, sz, colours: one linear colour per part}; each model: its
  // parts {geo (three BufferGeometry), tex, ntex, kind: plain|tint|bark}. Grass is not included
  // (it follows the camera; see C.grassRule).
  C.cookbook = async function (host) {
    H = host;
    THREE = host.THREE;
    await loadKit();
    const items = gather(0, 0, 1e9), models = {};
    for (const it of items) if (!models[it.id]) models[it.id] = partsOf(it.id).map((p) => ({ geo: p.geo, tex: p.tex || null, ntex: p.ntex || null, kind: kindOf(p), mat: p.mat || null }));
    return {
      items: items.map((it) => ({ id: it.id, x: it.x, y: it.y, z: it.z, rot: it.rot, sx: it.sx, sy: it.sy, sz: it.sz || it.sx, colours: partsOf(it.id).map((p) => it.colour(p)) })),
      models,
      radius: C.radius,
      band: BAND,
    };
  };
  // the model a tree becomes up close, its size and its materials (tests/tree-check.mjs)
  C.treeItem = (rec) => { const it = treeItem(rec); return it && { ...it, parts: partsOf(it.id).map((p) => ({ geo: p.geo, kind: kindOf(p), mat: p.mat, material: material(p, kindOf(p)) })) }; };
  // The lawn's tufts round a spot {x, y, gz (its ground)}, R metres of them, for an export: the cookbook's
  // items and models (what stands on the ground looked up in the same picture the tufts' shader has)
  C.lawn = async function (host, c, R) {
    H = host;
    THREE = host.THREE;
    await loadKit();
    if (!mask) mask = makeMask();
    drawMask(c, R + 2);
    const S = mask.rt.width, px = new Uint16Array(S * S * 4), half = THREE.DataUtils.fromHalfFloat, G = R + 2, items = [];
    H.renderer.readRenderTargetPixels(mask.rt, 0, 0, S, S, px);
    const covered = (x, y, z) => { const i = (Math.max(0, Math.min(S - 1, Math.floor(((y - c.y) / (2 * G) + 0.5) * S))) * S + Math.max(0, Math.min(S - 1, Math.floor(((x - c.x) / (2 * G) + 0.5) * S)))) * 4; return half(px[i + 1]) > 0.5 && (half(px[i + 2]) > 0.5 || half(px[i]) + c.gz > z + 0.012); };
    for (const [id, pts] of tufts(c, R)) for (const t of pts) {
        const { x, y } = t, o = tuft(id, t);
      if ([[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].some(([a, b]) => covered(x + a, y + b, o.z))) continue;
      const t1 = Math.max(0, Math.min(1, (Math.hypot(x - c.x, y - c.y) / R - 0.7) / 0.3)), k = 1 - t1 * t1 * (3 - 2 * t1);
      if (k > 0.15) items.push({ id, x, y, z: o.z, rot: t.r * 40, sx: o.s * k, sy: o.h * k, sz: o.s * k, colours: partsOf(id).map(() => o.col) });
    }
    return { items, models: Object.fromEntries([...new Set(items.map((i) => i.id))].map((id) => [id, C.cookbookModel(id)])) };
  };
  C.cookbookModel = (id) => partsOf(id).map((p) => ({ geo: p.geo, tex: p.tex || null, ntex: p.ntex || null, kind: kindOf(p), mat: p.mat || null }));
  C.ready = () => !C.on || (!!kit && !!lastTree && !!lastGrass && !cellsPending && !!cellsAt && cellsSettled);
  if (MB.view3d && MB.view3d.frameHooks) MB.view3d.frameHooks.push(tick);
  if (C.on) loadKit();
})();
