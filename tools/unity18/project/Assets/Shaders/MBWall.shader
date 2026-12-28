// Made by tools/unity18/port-shaders.mjs from the editor's buildingDetail (js/view3d.js): not to be edited.
// (color: the wall's own; uv: across, and up its row; texcoord1.x: the ground's height there)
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
    [NoScaleOffset] uAsph ("Asphalt", 2D) = "gray" {}
    [NoScaleOffset] uConc ("Concrete", 2D) = "gray" {}
    [NoScaleOffset] uGrass ("Grass", 2D) = "gray" {}
    uSea ("Sea level", Float) = -100000
    _Mid ("The asset's middle on the map", Vector) = (0,0,0,0)
    _Turn ("Its turn (cos, sin)", Vector) = (1,0,0,0)
    _HazeColor ("Haze", Vector) = (0,0,0,1)
    _HazeFrom ("Haze from", Float) = 0
    _HazeTo ("Haze to (0: none)", Float) = 0
    [NoScaleOffset] _LightTex ("Baked light", 2D) = "black" {}
    [NoScaleOffset] _SunTex ("Baked sun", 2D) = "black" {}
    _SunE ("The sun baked in (w: there is baked light)", Vector) = (0,0,0,0)
    _SunAt ("To it", Vector) = (0,1,0,0)
    [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 0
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
    float3 surfLook (sampler2D t, float2 uv) { float4 s = tex2D(t, uv); return float3(s.rg * 2 - 1, s.b * 2); }
    static float3 vBW, vBN, vColor; static float2 vMapUv, vRowUv; static float vGnd;
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
float bhash(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
        float bnoise(float2 p) {
          float2 i = floor(p), f = frac(p);
          f = f * f * (3.0 - 2.0 * f);
          return lerp(lerp(bhash(i), bhash(i + float2(1.0, 0.0)), f.x), lerp(bhash(i + float2(0.0, 1.0)), bhash(i + float2(1.0, 1.0)), f.x), f.y);
        }
        float rhash(int x, int y, int seed) {
          uint h = uint(x) * 1597334677u ^ uint(y) * 3812015801u ^ uint(seed) * 2654435769u;
          h = (h ^ (h >> 16u)) * 2246822519u;
          h = (h ^ (h >> 13u)) * 3266489917u;
          return float(h ^ (h >> 16u)) / 4294967295.0;
        }
        float4 bvor(float2 p, int N) {
          int M = N / 2;
          float2 i = floor(p), f = p - i;
          float d1 = 9.0, d2 = 9.0, id = 0.0, sy = 0.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            int cx = int(i.x) + x, cy = int(i.y) + y;
            cx = ((cx % N) + N) % N; cy = ((cy % M) + M) % M;
            float2 o = float2(float(x), float(y)) + 0.15 + 0.7 * float2(rhash(cx, cy, N), rhash(cx, cy, N + 101));
            float d = length((o - f) * float2(1.0, 1.35));
            if (d < d1) { d2 = d1; d1 = d; id = rhash(cx, cy, N + 202); sy = (f.y - o.y) * 1.35; } else if (d < d2) d2 = d;
          }
          return float4(d1, d2 - d1, id, sy);
        }
        float bwood(float al, float ac) {
          float w1 = bnoise(float2(al * 0.9, ac * 55.0 + bnoise(float2(al * 1.7, ac * 3.0)) * 3.0));
          float w2 = bnoise(float2(al * 2.5 + 7.0, ac * 140.0 + 3.0));
          return w1 * 0.65 + w2 * 0.35;
        }
    #endif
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
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        {
          float3 c = mbAlb, n = normalize(vBN);
          float ny = abs(n.y), bd = length(mbCam - vBW), k = 1.0 / (1.0 + bd * 0.006);
            float grainK = uGrain;
            float rowW = (1.0 - vMapUv.y) * (uRows * 144.0);
            int rowWI = int(uRow);
            float3 wd = uWood.xyz;
            float woodK = wd.x, woodV = wd.y;
            if (wd.z > 0.5) woodK *= 1.0 - smoothstep(0.12, 0.35, dot(tex2D(_MainTex, vRowUv).rgb, ((float3)(0.3333))));
            if (woodV > 1.5) woodV = (rowW - float(rowWI) * 144.0 - 8.0) < 86.0 ? 1.0 : 0.0;
          float nearWood = smoothstep(45.0, 3.0, bd) * woodK;
          float woodAmp = lerp(0.05, 0.7, smoothstep(0.42, 0.1, dot(c, ((float3)(0.3333)))));
          if (ny < 0.3) {
            float u = abs(n.x) > abs(n.z) ? vBW.z : vBW.x;
            float blot = bnoise(float2(u, vBW.y) * 0.22) * 0.6 + bnoise(float2(u, vBW.y) * 0.7 + 3.0) * 0.4;
            c *= 1.0 + (blot - 0.5) * 0.14;
            float ua = dot(vBW.xz, normalize(float2(-n.z, n.x))), nearW = smoothstep(40.0, 4.0, bd) * grainK;
            float3 WG = surfLook(uConc, float2(ua, vBW.y) / 1.1);
            c *= lerp(1.0, WG.z, 0.55 * nearW * (1.0 - woodK));
            surfH = (WG.z - 1.0) * 0.004 * nearW * (1.0 - woodK);
            if (nearWood > 0.001) {
              float fib = woodV > 0.5 ? bwood(vBW.y, ua) : bwood(ua, vBW.y);
              c *= lerp(1.0, 1.0 - 0.6 * woodAmp + woodAmp * fib, nearWood);
              surfH += (fib - 0.5) * 0.0025 * nearWood;
            }
              float rowF = (1.0 - vMapUv.y) * (uRows * 144.0);
              int rowI = int(uRow);
              float rubN = uRubble;
              float rubK = rubN > 0.0 ? smoothstep(14.0, 6.0, bd) : 0.0;
              if (rubK > 0.001) {
                float4 v = bvor(float2(vMapUv.x * rubN, (rowF - float(rowI) * 144.0 - 8.0) / 128.0 * rubN * 0.5), int(rubN));
                float aa = min(fwidth(v.y), 0.3), aaR = min(fwidth(v.x), 0.3);
                float rad = 0.56 + 0.14 * frac(v.z * 7.31), q = v.x / rad;
                float stone = smoothstep(0.02 - aa * 0.5, 0.08 + aa, v.y) * (1.0 - smoothstep(rad - 0.06 - aaR, rad + aaR * 0.5, v.x));
                float dome = sqrt(max(0.0, 1.0 - q * q)), lit_ = 1.0 - 0.26 * clamp(v.w / rad, -1.0, 1.0);
                float ao = 0.7 + 0.3 * smoothstep(0.0, 0.12, v.x - rad + 0.04);
                float tone = 0.5 * ao + ((0.56 + 0.42 * v.z) * (0.78 + 0.22 * dome) * lit_ * (0.94 + 0.12 * WG.z) - 0.5 * ao) * stone;
                c = lerp(c, vColor.rgb * tone, rubK);
                surfH = lerp(surfH, stone * dome * dome * 0.01 + (WG.z - 1.0) * 0.002, rubK);
              }
            if (vGnd > -90000.0) {
              float above = vBW.y - vGnd;
              float grime = smoothstep(1.4, 0.05, above) * (0.75 + 0.5 * bnoise(float2(u * 1.3, 0.0)));
              c = lerp(c, c * float3(0.62, 0.58, 0.52), clamp(grime, 0.0, 1.0) * 0.85);
            }
          } else if (ny < 0.985) {
            float2 dn = normalize(n.xz), p = vBW.xz;
            float across = dot(p, float2(-dn.y, dn.x)), along = dot(p, dn);
            float streak = bnoise(float2(across * 2.2, along * 0.12)) * 0.7 + bnoise(float2(across * 6.0, along * 0.3) + 9.0) * 0.3;
            float blot = bnoise(p * 0.18 + 21.0);
            c *= 1.0 - smoothstep(0.45, 0.85, streak) * 0.18 * (0.4 + 0.6 * k) + (blot - 0.5) * 0.16;
            c = lerp(c, c * float3(1.02, 1.0, 0.9), smoothstep(0.6, 0.85, bnoise(p * 0.35 + 4.0)) * 0.5);
            float nearR = smoothstep(45.0, 4.0, bd) * grainK;
            float3 RG = surfLook(uConc, float2(across, along) / 0.9);
            c *= lerp(1.0, RG.z, 0.6 * nearR * (1.0 - woodK));
            surfH = (RG.z - 1.0) * 0.005 * nearR * (1.0 - woodK);
            if (nearWood > 0.001) {
              float fib = bwood(along, across);
              c *= lerp(1.0, 1.0 - 0.6 * woodAmp + woodAmp * fib, nearWood);
              surfH += (fib - 0.5) * 0.0025 * nearWood;
            }
          } else {
            float st = bnoise(vBW.xz * 0.15) * 0.6 + bnoise(vBW.xz * 0.5 + 2.0) * 0.4;
            c *= 1.0 + (st - 0.5) * 0.26;
            float nearR = smoothstep(45.0, 4.0, bd) * grainK;
            float3 RG = surfLook(uAsph, vBW.xz / 2.2);
            c *= lerp(1.0, RG.z, 0.45 * nearR);
            surfN = float3(RG.xy, 1.0); surfK = 0.7 * nearR;
          }
          mbAlb = c;
        }
    #else
      mbAlb *= vBW.x * mbCam.x * vGnd * vBN.x * vMapUv.y; surfK = tex2D(uAsph, vBW.xz).r + tex2D(uConc, vBW.xz).r;
    #endif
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
