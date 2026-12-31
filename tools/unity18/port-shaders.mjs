// The editor's ground, paving, painted surfaces, trees and windows (js/view3d.js) as Unity shaders.
//   node tools/unity18/port-shaders.mjs [folder]      (default: project/Assets/Shaders)
// The editor's code is only put into Unity's language, not changed; the server runs this before each
// build, so a section looks as the editor draws it now. What the shaders share: MBEdit.cginc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

// ---- GLSL to HLSL ---------------------------------------------------------------------------------
const NAMES = { vec2: 'float2', vec3: 'float3', vec4: 'float4', mix: 'lerp', fract: 'frac', dFdx: 'ddx', dFdy: 'ddy', texture2D: 'tex2D', mod: 'glmod', cameraPosition: 'mbCam', totalEmissiveRadiance: 'mbEmit' };
const TAKEN = ['point', 'line', 'sample', 'pass', 'texture', 'linear', 'triangle', 'matrix', 'vector', 'string', 'asm', 'half', 'fixed', 'packed', 'lit', 'noise', 'centroid', 'smooth', 'technique'];
export function hlsl(code) {
  let s = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  if (/\$\{/.test(s)) throw new Error('a ${...} is left in the shader code: ' + s.match(/\$\{.{0,60}/)[0]);
  s = s.replace(/diffuseColor\.rgb/g, 'mbAlb');
  for (const w of ['diffuseColor', 'gl_Frag', 'inversesqrt', 'mat2', 'mat3', 'mat4', 'lessThan', 'textureLod']) if (new RegExp('\\b' + w).test(s)) throw new Error(`the editor's shaders use ${w} now: teach port-shaders.mjs about it`);
  s = s.replace(/(?<![.\w])[A-Za-z_]\w*/g, (w) => NAMES[w] || (TAKEN.includes(w) ? w + '_' : w));
  // float3(x) of one thing: a cast
  let out = '', i = 0;
  const re = /\bfloat([234])\s*\(/g;
  for (let m; (m = re.exec(s));) {
    let d = 1, k = re.lastIndex, commas = 0;
    for (; d && k < s.length; k++) { const c = s[k]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 1) commas++; }
    if (!commas) { out += s.slice(i, m.index) + `((float${m[1]})(`; s = s.slice(0, k - 1) + '))' + s.slice(k); i = re.lastIndex; }
  }
  s = out + s.slice(i);
  // (Unity's compiler won't have a variable that might not be set)
  s = s.replace(/\b(float[234]?)((?:\s+|\s*,\s*)\w+(?:\s*,\s*\w+)*)\s*;/g, (a, t, names) => t + ' ' + names.trim().split(/\s*,\s*/).map((n) => n + ' = 0').join(', ') + ';');
  return s.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim()).join('\n');
}

// (Unity first reads a surface shader with a small old compiler, only to see which inputs and outputs it
// uses, and that one gives up on code this long: it is shown a few lines that use the same)
const real = (code, stub = '') => `    #ifndef SHADER_TARGET_SURFACE_ANALYSIS\n${code}\n${stub ? `    #else\n${stub}\n` : ''}    #endif`;

// ---- out of view3d.js -------------------------------------------------------------------------------
export function port(src) {
  // (the shapes loose ground is made of, written once and used by two of them)
  const E0 = src.indexOf('const EARTH = `'), earth = E0 < 0 ? '' : src.slice(E0 + 15, src.indexOf('`;', E0));
  if (!earth) throw new Error('view3d.js has moved on: EARTH was not found');
  src = src.slice(0, E0) + src.slice(src.indexOf('`;', E0) + 2);
  const cut = (t, a, b, keep) => { const i = t.indexOf(a), j = i < 0 ? -1 : t.indexOf(b, i + a.length); if (j < 0) throw new Error(`view3d.js has moved on: "${a.slice(0, 50)}" was not found`); return t.slice(keep ? i : i + a.length, j); };
  const fn = (n) => cut(src, `function ${n}(`, '\n  }\n', true);
  const COLOR = "}`).replace('#include <color_fragment>'", BLOCK = '#include <color_fragment>\n';
  const parts = (n, first) => { const t = fn(n), h = cut(t, first, COLOR, true) + '}', c = t.slice(t.indexOf(BLOCK, t.indexOf(COLOR) + COLOR.length) < 0 ? t.lastIndexOf(BLOCK) + BLOCK.length : t.indexOf(BLOCK, t.indexOf(COLOR) + COLOR.length) + BLOCK.length); return [h, c]; };
  const to = (c, end) => { const i = c.indexOf(end); if (i < 0) throw new Error('view3d.js has moved on: the end of a shader was not found'); return c.slice(0, i); };
  const NORMALS = "`).replace('#include <normal_fragment_maps>'";
  // (the hole left over a basement or a milkers' pit is the editor's own: not taken along, as for the bare ground)
  src = src.replace(".replace('void main() {', 'void main() {\\n  if (pitHere(vSW)) discard;')", '');
  src = src.replace(/\$\{EARTH\}/g, () => earth.trim());
  const [gh, gc] = parts('groundDetail', 'float sh1('), [ph, pc] = parts('pavedDetail', 'float phash('), [sh, sc] = parts('surfaceDetail', 'float sh1('), [th, tc] = parts('treeShade', 'float thash('), [wh, wc] = parts('windowDetail', 'float wh(float x)');
  // (pavedDetail picks its words by "worn")
  const paved = (worn) => to(pc, NORMALS).replace(/\$\{worn \? '([^']*)' : '([^']*)'\}/g, (a, y, n) => (worn ? y : n)).replace(/\$\{worn \? '' : `([\s\S]*?)`\}/g, (a, n) => (worn ? '' : n)).replace(/\$\{worn \? `([\s\S]*?)` : ''\}/g, (a, y) => (worn ? y : ''));
  const SURF = '    float3 surfLook (sampler2D t, float2 uv) { float4 s = tex2D(t, uv); return float3(s.rg * 2 - 1, s.b * 2); }';
  const TEX = '    [NoScaleOffset] uAsph ("Asphalt", 2D) = "gray" {}\n    [NoScaleOffset] uConc ("Concrete", 2D) = "gray" {}\n    [NoScaleOffset] uGrass ("Grass", 2D) = "gray" {}\n    uSea ("Sea level", Float) = -100000\n';
  const HEAD = (from) => `// Made by tools/unity18/port-shaders.mjs from the editor's ${from} (js/view3d.js): not to be edited.\n`;
  const FRAME = `    _Mid ("The asset's middle on the map", Vector) = (0,0,0,0)
    _Turn ("Its turn (cos, sin)", Vector) = (1,0,0,0)
    _HazeColor ("Haze", Vector) = (0,0,0,1)
    _HazeFrom ("Haze from", Float) = 0
    _HazeTo ("Haze to (0: none)", Float) = 0
    [NoScaleOffset] _LightTex ("Baked light", 2D) = "black" {}
    [NoScaleOffset] _SunTex ("Baked sun", 2D) = "black" {}
    _SunE ("The sun baked in (w: there is baked light)", Vector) = (0,0,0,0)
    _SunAt ("To it", Vector) = (0,1,0,0)
`;
  const ground = (name, from, helpers, code, o = {}) => `${HEAD(from)}Shader "MapBuilder/${name}" {
  Properties {
${TEX}${FRAME}    [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 2
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
    Cull [_Cull]
    ${o.offset ? 'Offset -1, -1' : ''}
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #include "MBEdit.cginc"
    sampler2D uAsph, uConc, uGrass; float uSea;
    static float3 surfN; static float surfK; static float surfH;
${SURF}
    static float3 ${o.at};${o.sp ? ' static float3 vSP;' : ''}
${real(hlsl(helpers))}
    void vert (inout appdata_full v, out Input o) { mbVert(v, o); ${o.sp ? 'o.sp = v.texcoord.xy;' : ''} }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      ${o.at} = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb; mbEmit = 0; surfN = float3(0, 0, 1); surfK = 0; surfH = 0;${o.sp ? '\n      vSP = float3(IN.sp, round(IN.color.a * 255));' : ''}
${real(hlsl(code), '      mbAlb *= IN.ed.x * mbCam.x; surfK = tex2D(uAsph, IN.ed.xz).r + tex2D(uConc, IN.ed.xz).r + tex2D(uGrass, IN.ed.xz).r;')}
      o.Albedo = max(mbAlb, 0); o.Metallic = 0; o.Smoothness = 0.08;
      o.Normal = mbTilt(IN, surfN, surfK, surfH);
      o.Emission = o.Albedo * mbBaked(IN.lit, mbN, normalize(IN.en));
    }
    ENDCG
  }
  FallBack "Diffuse"
}
`;
  const files = {};
  files['MBGround.shader'] = ground('Ground', 'groundDetail', gh, to(gc, NORMALS), { at: 'vGW' });
  files['MBPaved.shader'] = ground('Paved', 'pavedDetail', ph, paved(false), { at: 'vPW' });
  files['MBYard.shader'] = ground('Yard', 'pavedDetail, worn', ph, paved(true), { at: 'vPW' });
  files['MBSurface.shader'] = ground('Surface', 'surfaceDetail', sh, to(sc, NORMALS), { at: 'vSW', sp: true, offset: true });
  // trees far enough to be simple shapes: the clumps, lit as leaves are (the close level's hand-over left out)
  const clumps = to(tc, "`).replace('#include <lights_fragment_end>'").replace(/if \(vCloseF[^\n]*\n/, '\n');
  files['MBTree.shader'] = `${HEAD('treeShade')}Shader "MapBuilder/Tree" {
  Properties {
${FRAME}    _Fill ("The sky's own light", Vector) = (0,0,0,1)
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
    CGPROGRAM
    #pragma surface surf Leaf fullforwardshadows vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #include "MBEdit.cginc"
    #include "MBLeaf.cginc"
    static float3 vTW;
${hlsl(th)}
    void vert (inout appdata_full v, out Input o) { mbVert(v, o); }
    void haze (Input IN, SurfaceOutput o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutput o) {
      vTW = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb;
${hlsl(clumps)}
      o.Albedo = max(mbAlb, 0); o.Emission = o.Albedo * leafFill(normalize(IN.en).y, IN.lit); o.Alpha = 1;
    }
    ENDCG
  }
  FallBack "Diffuse"
}
`;
  files['MBWindow.shader'] = `${HEAD('windowDetail')}// A rectangle an opening. uv: across and up from its middle (-0.5 to 0.5), its width and height; uv2: its
// role, seed, use, panes across; uv3: panes down, transom; uv4: its frame's color; color: its own.
Shader "MapBuilder/Window" {
  Properties {
${FRAME}    uSun ("To the sun", Vector) = (0.4,0.8,0.45,0)
    uZenith ("Zenith", Vector) = (0.023,0.138,0.624,0)
    uHorizon ("Horizon", Vector) = (0.456,0.631,0.855,0)
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
    Cull Off
    CGPROGRAM
    #pragma surface surf Lambert vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #pragma skip_variants VERTEXLIGHT_ON POINT_COOKIE DIRECTIONAL_COOKIE
    #define MB_WINDOW
    #include "MBEdit.cginc"
    float3 uSun, uZenith, uHorizon;
    static const float uGlowK = 1;
    static float3 vWi, vWv, vWf, vWp; static float2 vWuv, vWs;
${real(hlsl(wh))}
    void vert (inout appdata_full v, out Input o) {
      mbVert(v, o);
      o.wuv = v.texcoord; o.wi = v.texcoord1; o.wp = v.texcoord2; o.wf = v.texcoord3;
      // (how it is looked at, along it, up it and out of it)
      float3 d = v.vertex.xyz - mul(unity_WorldToObject, float4(_WorldSpaceCameraPos, 1)).xyz;
      o.lit = float4(v.texcoord2.zw, v.texcoord3.w, 0); // (a pane's light: four corners', sun and all)
      o.look = float3(dot(d, v.tangent.xyz), d.y, dot(d, v.normal));
    }
    void haze (Input IN, SurfaceOutput o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutput o) {
      mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb; mbEmit = 0;
      vWuv = IN.wuv.xy; vWs = IN.wuv.zw; vWi = IN.wi.xyz; vWp = float3(IN.wi.w, IN.wp.xy); vWf = IN.wf.rgb; vWv = IN.look;
${real(hlsl(to(wc, '`);\n      if (!family)')), '      mbAlb *= vWi.x + vWuv.x + vWs.x + vWf.x + vWp.x + vWv.x; mbEmit = mbAlb * uSun.x;')}
      o.Albedo = max(mbAlb, 0); o.Emission = max(mbEmit, 0) + o.Albedo * IN.lit.rgb * _SunE.w; o.Alpha = 1;
    }
    ENDCG
  }
  FallBack "Diffuse"
}
`;
  // buildings' walls and roofs: a row of the pattern sheet to a material (js/unitypack.js), so what the editor
  // looks up by row is the material's own; the ground under a wall comes with its corners
  const bd = fn('buildingDetail'), num = (n) => { const m = src.match(new RegExp('\\b' + n + ' = ([^,;]+)')); if (!m) throw new Error('view3d.js has moved on: ' + n); return m[1]; };
  const ROW_H = +num('ROW_H'), GUT = +num('GUT'), PITCH = ROW_H + GUT * 2;
  if (![ROW_H, GUT].every(Number.isFinite) || !/ROW_H \+ GUT \* 2/.test(num('PITCH'))) throw new Error('view3d.js has moved on: the pattern sheet\'s rows');
  const own = (t) => {
    const swap = (from, to) => { const u = t.replace(from, to); if (u === t) throw new Error('view3d.js has moved on: buildingDetail, ' + from); t = u; };
    swap(/uGrain\[.*\];/, 'uGrain;'); swap(/int rowWI = [^;]*;/, 'int rowWI = int(uRow);'); swap(/int rowI = [^;]*;/, 'int rowI = int(uRow);');
    swap('uWood[rowWI]', 'uWood.xyz'); swap('uRubble[rowI]', 'uRubble'); swap(/uHasHeight > 0\.5/, 'vGnd > -90000.0'); swap(/vec2 huv = [^;]*;/, ''); swap(/float above = [^;]*;/, 'float above = vBW.y - vGnd;');
    swap(/texture2D\(map, vMapUv\)/g, 'texture2D(_MainTex, vRowUv)'); swap(/#ifdef USE_MAP|#endif/g, ''); swap(/#else[\s\S]*?float grainK = 0\.5[^\n]*\n/, '\n');
    return t.replace(/\$\{SHEET_H\}\.0/g, `(uRows * ${PITCH}.0)`).replace(/\$\{PITCH\}/g, PITCH).replace(/\$\{GUT\}/g, GUT).replace(/\$\{ROW_H\}/g, ROW_H);
  };
  const bh = cut(bd, 'float bhash(', "`).replace('#include <map_fragment>'", true), bc = own(cut(bd, '#include <map_fragment>\n', "`).replace('#include <normal_fragment_maps>'"));
  files['MBWall.shader'] = `${HEAD('buildingDetail')}// (color: the wall's own; uv: across, and up its row; texcoord1.x: the ground's height there)
Shader "MapBuilder/Wall" {
  Properties {
    _MainTex ("Pattern", 2D) = "white" {}
    [Normal] _BumpMap ("Its relief", 2D) = "bump" {}
    _Bump ("Relief", Float) = 0.4
    _Rough ("Roughness", Range(0,1)) = 0.9
    _Sharp ("How crisp close up", Float) = 0
    uRow ("Its row", Float) = 0
    uRows ("Of", Float) = 1
    uGrain ("Grain", Float) = 0.5
    uRubble ("Rubble", Float) = 0
    uWood ("Wood", Vector) = (0,0,0,0)
${TEX}${FRAME}    [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 0
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
    Cull [_Cull]
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows addshadow vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #define MB_WALL
    #include "MBEdit.cginc"
    sampler2D _MainTex, _BumpMap, uAsph, uConc, uGrass; float4 _MainTex_TexelSize, uWood; float uSea, uRow, uRows, uGrain, uRubble, _Bump, _Rough, _Sharp;
    static float3 surfN; static float surfK; static float surfH;
${SURF}
    static float3 vBW, vBN, vColor; static float2 vMapUv, vRowUv; static float vGnd;
${real(hlsl(bh))}
    void vert (inout appdata_full v, out Input o) {
      mbVert(v, o); o.sp = v.texcoord.xy; o.gnd = v.texcoord1.x + _Mid.y;
      o.et = mbDir(v.tangent.xyz); o.eb = mbDir(cross(v.normal, v.tangent.xyz) * v.tangent.w);
    }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) { mbHaze(IN.ed, c); }
    // (magnified, texels blend only across the last pixel at their edges: buildingDetail sharpUv)
    float2 sharp (float2 uv) {
      float2 t = uv * _MainTex_TexelSize.zw - 0.5, i = floor(t), f = t - i, w = clamp(fwidth(t), 1e-3, 1.0);
      return (i + 0.5 + lerp(f, saturate((f - 0.5) / w + 0.5), _Sharp)) * _MainTex_TexelSize.xy;
    }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      vBW = IN.ed; vBN = IN.en; vGnd = IN.gnd; vRowUv = IN.sp; vMapUv = float2(IN.sp.x, (IN.sp.y + uRows - 1 - uRow) / uRows);
      float2 dx = ddx(IN.sp), dy = ddy(IN.sp), uv = sharp(IN.sp);
      mbCam = mbEye(); vColor = IN.color.rgb * IN.color.rgb; mbEmit = 0; surfN = float3(0, 0, 1); surfK = 0; surfH = 0;
      mbAlb = tex2Dgrad(_MainTex, uv, dx, dy).rgb * vColor;
${real(hlsl(bc), '      mbAlb *= vBW.x * mbCam.x * vGnd * vBN.x * vMapUv.y; surfK = tex2D(uAsph, vBW.xz).r + tex2D(uConc, vBW.xz).r;')}
      // its pattern's relief, then the grain's: a height's slope and a tilt along the map's own ways, both as
      // slopes along this corner's tangents
      float3 n = UnpackNormal(tex2Dgrad(_BumpMap, uv, dx, dy)), N = normalize(IN.en), T = normalize(IN.et), B = normalize(IN.eb), a = ddx(IN.ed), b = ddy(IN.ed);
      float2 A = float2(dot(a, T), dot(a, B)), C = float2(dot(b, T), dot(b, B)), H = float2(ddx(surfH), ddy(surfH));
      float det = A.x * C.y - A.y * C.x;
      float2 g = abs(det) > 1e-12 ? float2(H.x * C.y - H.y * A.y, H.y * A.x - H.x * C.x) / det : 0;
      float3 w = float3(surfN.x, 0, surfN.y) * surfK;
      float3 t = normalize(float3(n.xy * _Bump - clamp(g, -3, 3) + float2(dot(w, T), dot(w, B)), max(n.z, 0.05)));
      o.Normal = IN.facing < 0 ? -t : t;
      float3 light = mbBaked(IN.lit, normalize(T * t.x + B * t.y + N * t.z), N);
      o.Albedo = max(mbAlb, 0); o.Metallic = 0; o.Smoothness = 1 - _Rough; o.Emission = o.Albedo * light; o.Occlusion = mbDark(light);
    }
    ENDCG
  }
  FallBack "Diffuse"
}
`;
  return files;
}
// write them, only where they changed (Unity then has nothing to do over); -> how many
export function write(dir = path.join(here, 'project', 'Assets', 'Shaders'), src = fs.readFileSync(path.join(here, '..', '..', 'js', 'view3d.js'), 'utf8').replace(/\r\n/g, '\n')) {
  let n = 0;
  for (const [f, text] of Object.entries(port(src))) {
    const p = path.join(dir, f);
    if (fs.existsSync(p) && fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') === text) continue;
    fs.writeFileSync(p, text); n++;
  }
  return n;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(write(process.argv[2]) + ' shaders written');
