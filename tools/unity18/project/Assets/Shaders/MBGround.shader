// Made by tools/unity18/port-shaders.mjs from the editor's groundDetail (js/view3d.js): not to be edited.
Shader "MapBuilder/Ground" {
  Properties {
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
    [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 2
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
    Cull [_Cull]
    
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #include "MBEdit.cginc"
    sampler2D uAsph, uConc, uGrass; float uSea;
    static float3 surfN; static float surfK; static float surfH;
    float3 surfLook (sampler2D t, float2 uv) { float4 s = tex2D(t, uv); return float3(s.rg * 2 - 1, s.b * 2); }
    static float3 vGW;
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
float sh1(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
        float2 sh2(float2 p) { return float2(sh1(p), sh1(p + 17.31)); }
        float sno(float2 p) {
          float2 i = floor(p), f = frac(p);
          f = f * f * (3.0 - 2.0 * f);
          return lerp(lerp(sh1(i), sh1(i + float2(1.0, 0.0)), f.x), lerp(sh1(i + float2(0.0, 1.0)), sh1(i + float2(1.0, 1.0)), f.x), f.y);
        }
        float3 svor(float2 p) {
          float2 i = floor(p), f = frac(p);
          float d1 = 9.0, d2 = 9.0, id = 0.0;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            float2 g = float2(float(x), float(y));
            float d = length(g + 0.15 + 0.7 * sh2(i + g) - f);
            if (d < d1) { d2 = d1; d1 = d; id = sh1(i + g + 3.7); } else if (d < d2) d2 = d;
          }
          return float3(d1, d2 - d1, id);
        }
        float2 srot(float2 p, float a) { float k = cos(a), m = sin(a); return float2(p.x * k - p.y * m, p.x * m + p.y * k); }
        float4 slay(float2 p, float asp) {
          float2 i = floor(p), f = frac(p);
          float4 o = ((float4)(9.0));
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            float2 g = float2(float(x), float(y)), at = i + g;
            float2 d = f - g - 0.15 - 0.7 * sh2(at);
            float id = sh1(at + 3.7);
            d = srot(d, id * 6.283);
            float e = length(float2(d.x, d.y * asp));
            if (e < o.w) o = float4(d, id, e);
          }
          return o;
        }
        float3 sstone(float2 p, float few) {
          float4 v = slay(p, 1.35);
          float size = 0.3 + 0.24 * frac(v.z * 37.37), on = (frac(v.z * 11.37) < few ? 0.0 : 1.0) * (1.0 - smoothstep(size * 0.92, size, v.w));
          return float3(on * sqrt(max(0.0, 1.0 - v.w * v.w / (size * size))), frac(v.z * 91.7), on);
        }
        float3 stoneK(float n) { return n < 0.4 ? float3(0.27, 0.26, 0.24) : n < 0.68 ? float3(0.34, 0.28, 0.2) : n < 0.8 ? float3(0.25, 0.15, 0.1) : n < 0.93 ? float3(0.5, 0.47, 0.41) : float3(0.1, 0.1, 0.105); }
        float scrack(float2 p, float wide) { float2 w = p + 0.35 * float2(sno(p * 2.3), sno(p * 2.3 + 9.0)); return 1.0 - smoothstep(wide * 0.3, wide, svor(w).y); }
        float sripple(float2 p) {
          float wander = sno(p * 0.33) * 9.0 + sno(p * 1.05 + 4.0) * 3.4, r = 0.5 + 0.5 * sin(p.y * 31.0 + wander);
          return r * r * smoothstep(0.25, 0.62, sno(p * 0.21 + 17.0));
        }
        float lump1(float2 p) { return sno(p * 5.3) + sno(p * 17.0); }
        float ghash(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
        float gnoise(float2 p) {
          float2 i = floor(p), f = frac(p);
          f = f * f * (3.0 - 2.0 * f);
          return lerp(lerp(ghash(i), ghash(i + float2(1.0, 0.0)), f.x), lerp(ghash(i + float2(0.0, 1.0)), ghash(i + float2(1.0, 1.0)), f.x), f.y);
        }
    #endif
    void vert (inout appdata_full v, out Input o) { mbVert(v, o);  }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      vGW = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb; mbEmit = 0; surfN = float3(0, 0, 1); surfK = 0; surfH = 0;
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        {
          float2 gp = vGW.xz;
          float gh = vGW.y - uSea, gd = length(mbCam - vGW);
          float3 gn = normalize(cross(ddx(vGW), ddy(vGW)));
          float nHuge = gnoise(gp * 0.0055 + 31.0);
          float nBig = gnoise(gp * 0.018) * 0.65 + gnoise(gp * 0.051 + 11.0) * 0.35;
          float nMid = gnoise(gp * 0.13 + 7.3), nMid2 = gnoise(gp * 0.09 + 23.7), nFine = gnoise(gp * 1.1 + 3.1);
          float fineK = 1.0 / (1.0 + gd * 0.012);
          float3 c = mbAlb;
          float grass = smoothstep(0.004, 0.02, c.g - max(c.r, c.b)) * step(0.0, gh);
          float dry = clamp(smoothstep(0.5, 0.85, nHuge) * 0.5 + smoothstep(0.6, 0.88, nBig) * 0.55, 0.0, 1.0);
          float lush = clamp(smoothstep(0.55, 0.2, nHuge) * 0.5 + smoothstep(0.42, 0.12, nBig) * 0.55, 0.0, 1.0);
          c = lerp(c, c * float3(1.4, 1.18, 0.8), grass * dry * 0.6);
          c = lerp(c, c * float3(0.7, 0.9, 0.66), grass * lush * 0.6);
          c *= float3(1.0 + (nMid2 - 0.5) * 0.22 * grass, 1.0 + (nMid - 0.5) * 0.10 * grass, 1.0);
          float straw = (1.0 - grass) * smoothstep(0.38, 0.31, c.b / max(c.r, 0.001)) * step(0.0, gh), turf = max(grass, straw);
          float near1 = smoothstep(26.0, 9.0, gd), near2 = smoothstep(75.0, 24.0, gd), near3 = smoothstep(420.0, 110.0, gd);
          float p1 = sno(gp * 0.12 + 21.0) * 0.65 + sno(gp * 0.5 + 5.0) * 0.35, p2 = sno(gp * 0.17 + 57.0) * 0.6 + sno(gp * 0.66 + 31.0) * 0.4;
          float bare = turf * smoothstep(0.74, 0.9, gnoise(gp * 0.07 + 41.0) * 0.6 + nMid * 0.4) * (0.4 + 0.6 * dry);
          c = lerp(c, float3(0.15, 0.115, 0.075) * (0.85 + 0.3 * nFine), bare * 0.65);
          c *= 1.0 + (nMid - 0.5) * 0.22 + (nFine - 0.5) * 0.2 * fineK;
          float clover = smoothstep(0.62, 0.7, p1) * near3, coarse = smoothstep(0.62, 0.72, p2) * near3, clump = sno(gp * 1.3) * 0.55 + sno(gp * 3.7 + 4.0) * 0.45;
          c = lerp(c, c * float3(0.72, 0.9, 0.72), clover * grass * 0.6);
          c = lerp(c, c * float3(1.22, 1.08, 0.86), coarse * turf * 0.5);
          c *= 1.0 + (clump - 0.5) * 0.34 * turf * near2;
          c = lerp(c, float3(0.19, 0.145, 0.09) * (0.7 + 0.6 * nFine), smoothstep(0.62, 0.8, sno(gp * 2.6 + 50.0) * 0.6 + sno(gp * 8.0) * 0.4) * (0.22 * grass + 0.55 * straw) * near2);
          float rock = smoothstep(0.82, 0.64, abs(gn.y)) * step(0.3, gh);
          if (rock > 0.0) {
            float alongR = gp.x * 0.7 + gp.y * 0.7, bed = vGW.y * 0.62 + vGW.y * alongR * 0.0016 + sno(gp * 0.035) * 5.0 + sno(gp * 0.21) * 1.3 + sno(gp * 0.9) * 0.3, lay = floor(bed), inBed = frac(bed);
            float3 k = float3(0.20, 0.19, 0.18) * (0.66 + 0.5 * nMid + sh1(float2(lay, 3.0)) * 0.36) * (sh1(float2(lay, 8.0)) < 0.4 ? float3(1.1, 1.0, 0.88) : ((float3)(1.0)));
            float jr = abs(frac(alongR * 0.16 + sh1(float2(lay, 5.0)) + sno(float2(alongR, vGW.y) * 0.5) * 0.25) - 0.5), sight = smoothstep(75.0, 12.0, gd), split = smoothstep(0.3, 0.62, sno(float2(alongR * 0.22, vGW.y * 0.3) + 9.0)), rough = sno(float2(alongR, vGW.y) * 1.7) * 0.6 + sno(float2(alongR, vGW.y) * 5.3) * 0.4;
            k *= 0.78 + 0.44 * sno(float2(alongR * 0.16, vGW.y * 0.07) + 31.0);
            k *= 1.0 + (rough - 0.5) * 0.6 * near2;
            k *= 1.0 - 0.55 * (1.0 - smoothstep(0.0, 0.12, inBed)) * sight * split - 0.5 * (1.0 - smoothstep(0.006, 0.02, jr)) * near2;
            c = lerp(c, k, rock);
            surfH = (smoothstep(0.0, 0.14, inBed) * 0.08 * split + rough * 0.1) * rock * near2 * sight;
          }
          c *= lerp(1.0, 0.74, smoothstep(0.3, 0.0, gh));
          float gNear = turf * (1.0 - rock) * smoothstep(70.0, 3.0, gd);
          if (gNear > 0.001) {
            float3 G1 = surfLook(uGrass, gp / 2.0), G2 = surfLook(uGrass, gp / 0.77 + 0.31);
            c *= lerp(1.0, G1.z * 0.6 + G2.z * 0.4, gNear * 0.9);
            surfN = float3(G1.xy * 0.6 + G2.xy * 0.4, 1.0);
            surfK = gNear * 1.3;
            surfH += clump * 0.03 * gNear;
          }
          float soil = (1.0 - turf) * step(0.3, gh) * (1.0 - rock);
          if (soil > 0.001) {
            float land = step(2.2, gh), pave = smoothstep(0.5, 0.8, p2) * land, playa = smoothstep(0.6, 0.82, p1) * land * (1.0 - pave), sandy = (1.0 - pave) * (1.0 - playa);
            c = lerp(c, c * float3(1.1, 0.95, 0.8), smoothstep(0.45, 0.8, nHuge) * 0.6 * soil * land);
            c = lerp(c, c * float3(0.76, 0.72, 0.69), pave * 0.6 * soil * lerp(0.6, 1.0, near3));
            c = lerp(c, c * float3(1.17, 1.16, 1.14), playa * 0.7 * soil);
            c *= 1.0 + (p1 - 0.5) * 0.2 * soil;
            float s1 = smoothstep(60.0, 3.0, gd) * soil;
            float3 S1 = surfLook(uAsph, gp / 1.6 + 0.13), S2 = surfLook(uConc, gp / 0.9 + 0.71);
            c *= lerp(1.0, (0.82 + 0.18 * S1.z) * (0.9 + 0.1 * S2.z), s1 * 0.85);
            surfN = lerp(surfN, float3(S1.xy * 0.7 + S2.xy * 0.3, 1.0), s1);
            surfK = max(surfK, s1);
            if (near2 > 0.0) {
              float rip = sripple(gp) * sandy;
              c *= 1.0 + (rip - 0.25) * 0.2 * soil * near2;
              surfH += rip * 0.013 * soil * near2;
              float cr = playa > 0.05 ? scrack(gp * 1.7, 0.06) * playa : 0.0;
              c *= 1.0 - cr * 0.55 * soil * near2;
              surfH -= cr * 0.012 * soil * near2;
            }
            if (near1 > 0.0) {
              float3 t1 = sstone(gp * 13.0, lerp(0.965, 0.25, pave)), t2 = sstone(gp * 5.0 + 4.0, lerp(0.985, 0.72, pave));
              c = lerp(c, lerp(stoneK(t1.y), c, 0.45) * (0.5 + 0.7 * t1.x), t1.z * near1 * soil);
              c = lerp(c, lerp(stoneK(t2.y), c, 0.3) * (0.5 + 0.7 * t2.x), t2.z * near1 * soil);
              surfH += max(t1.x * 0.012, t2.x * 0.03) * near1 * soil;
            }
          }
          mbAlb = c;
        }
    #else
      mbAlb *= IN.ed.x * mbCam.x; surfK = tex2D(uAsph, IN.ed.xz).r + tex2D(uConc, IN.ed.xz).r + tex2D(uGrass, IN.ed.xz).r;
    #endif
      o.Albedo = max(mbAlb, 0); o.Metallic = 0; o.Smoothness = 0.08;
      o.Normal = mbTilt(IN, surfN, surfK, surfH);
      o.Emission = o.Albedo * mbBaked(IN.lit, mbN, normalize(IN.en));
    }
    ENDCG
  }
  FallBack "Diffuse"
}
