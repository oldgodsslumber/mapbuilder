// Made by tools/unity18/port-shaders.mjs from the editor's pavedDetail (js/view3d.js): not to be edited.
Shader "MapBuilder/Paved" {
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
    static float3 vPW;
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
float phash(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
        float pnoise(float2 p) {
          float2 i = floor(p), f = frac(p);
          f = f * f * (3.0 - 2.0 * f);
          return lerp(lerp(phash(i), phash(i + float2(1.0, 0.0)), f.x), lerp(phash(i + float2(0.0, 1.0)), phash(i + float2(1.0, 1.0)), f.x), f.y);
        }
    #endif
    void vert (inout appdata_full v, out Input o) { mbVert(v, o);  }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      vPW = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb; mbEmit = 0; surfN = float3(0, 0, 1); surfK = 0; surfH = 0;
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        {
          float2 pp = vPW.xz;
          float pd = length(mbCam - vPW), fineK = 1.0 / (1.0 + pd * 0.02);
          float3 c = mbAlb;
          float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), lum = (c.r + c.g + c.b) / 3.0;
          float grey = 1.0 - smoothstep(0.06, 0.12, mx - mn);
          float asph = grey * (1.0 - smoothstep(0.15, 0.21, lum));
          float conc = grey * smoothstep(0.21, 0.28, lum) * (1.0 - smoothstep(0.62, 0.72, lum));
          float nBig = pnoise(pp * 0.07) * 0.6 + pnoise(pp * 0.23 + 5.0) * 0.4;
          float nMid = pnoise(pp * 0.9 + 2.0), nFine = pnoise(pp * 7.0);
          c *= 1.0 + asph * ((nBig - 0.5) * 0.60 + (nMid - 0.5) * 0.24 * fineK + (nFine - 0.5) * 0.34 * fineK);
          c *= 1.0 - asph * smoothstep(0.70, 0.78, pnoise(pp * 0.16 + 31.0)) * 0.30;
          c *= 1.0 + conc * ((nBig - 0.5) * 0.62 + (nMid - 0.5) * 0.34 * fineK + (nFine - 0.5) * 0.22 * fineK);
          c *= 1.0 - conc * smoothstep(0.62, 0.76, pnoise(pp * 0.45 + 17.0)) * 0.22;
          c = lerp(c, c * float3(0.92, 0.88, 0.80), conc * smoothstep(0.50, 0.78, pnoise(pp * 0.31 + 9.0)) * 0.95);
          {
            float3 gw = normalize(cross(ddx(vPW), ddy(vPW)));
            float flatK = smoothstep(0.75, 0.92, abs(gw.y)), nearK = smoothstep(90.0, 6.0, pd);
            float white = grey * smoothstep(0.62, 0.74, lum);
            float yellow = step(c.b, c.r * 0.3) * step(c.r * 0.5, c.g) * step(c.g, c.r * 1.05) * smoothstep(0.3, 0.45, c.r);
            float paint = clamp(white + yellow, 0.0, 1.0) * (1.0 - asph) * (1.0 - conc);
            float3 A = surfLook(uAsph, pp / 3.0), C = surfLook(uConc, pp / 2.0);
            float aK = max(asph, paint * 0.75), cK = conc;
            c *= lerp(1.0, A.z, asph * flatK) * lerp(1.0, C.z, cK * flatK) * lerp(1.0, 0.82 + 0.18 * A.z, paint * flatK);
            float wear = smoothstep(0.58, 0.82, pnoise(pp * 0.55 + 71.0) * 0.7 + pnoise(pp * 3.1 + 5.0) * 0.3) * (0.6 + 0.4 * smoothstep(1.05, 1.3, A.z));
            c = lerp(c, float3(0.085, 0.085, 0.09) * A.z, paint * flatK * wear * 0.75);
            surfN = float3(A.xy * aK + C.xy * cK, 1.0);
            surfK = flatK * nearK * (aK + cK) * 1.0;
            float rG = c.r / max(c.g, 0.001), rB = c.r / max(c.b, 0.001);
            float dg = step(1.25, rG) * step(rG, 1.9) * smoothstep(1.6, 1.9, rB) * step(rB, 3.2) * step(0.2, c.r) * step(c.r, 0.65) * (1.0 - grey) * flatK;
            if (dg > 0.001) {
              float3 DG = surfLook(uAsph, pp / 1.4 + 0.37);
              c *= lerp(1.0, 0.75 + 0.25 * DG.z, dg * nearK);
              surfN = lerp(surfN, float3(DG.xy, 1.0), dg);
              surfK = max(surfK, dg * nearK * 1.1);
            }
            float upK = (1.0 - flatK) * nearK * max(conc, asph);
            if (upK > 0.001) {
              float2 tH = normalize(float2(-gw.z, gw.x) + float2(1e-5, 0.0));
              float3 V = surfLook(uConc, float2(dot(vPW.xz, tH), vPW.y) / 1.4);
              c *= lerp(1.0, V.z, upK);
              surfH = (V.z - 1.0) * 0.004 * upK;
            }
          }
          {
            float rg = c.r / max(c.g, 0.001), gb = c.g / max(c.b, 0.001);
            float brickK = step(2.2, rg) * step(rg, 4.2) * step(1.1, gb) * step(gb, 2.0) * step(0.12, c.r) * step(c.r, 0.5) * smoothstep(45.0, 15.0, pd) * smoothstep(0.75, 0.92, abs(normalize(cross(ddx(vPW), ddy(vPW))).y));
            if (brickK > 0.0) {
              float2 bq = pp / 0.1, bg = floor(bq), bf = frac(bq);
              int di = int(glmod(bg.x - bg.y, 4.0) + 0.5);
              float be = 1.0;
              float2 bdir = ((float2)(0.0));
              if (di != 1 && bf.x < be) { be = bf.x; bdir = float2(-1.0, 0.0); }
              if (di != 0 && 1.0 - bf.x < be) { be = 1.0 - bf.x; bdir = float2(1.0, 0.0); }
              if (di != 3 && 1.0 - bf.y < be) { be = 1.0 - bf.y; bdir = float2(0.0, 1.0); }
              if (di != 2 && bf.y < be) { be = bf.y; bdir = float2(0.0, -1.0); }
              float2 bs = bg - (di == 1 ? float2(1.0, 0.0) : di == 2 ? float2(0.0, 1.0) : ((float2)(0.0)));
              float tone = phash(bs * 0.37 + 3.1);
              c *= lerp(1.0, 0.82 + tone * 0.34, brickK);
              c = lerp(c, float3(0.22, 0.21, 0.19), brickK * (1.0 - smoothstep(0.04, 0.1 + pd * 0.004, be)) * 0.85 * smoothstep(26.0, 9.0, pd));
              float3 BC = surfLook(uConc, pp / 1.3);
              surfN = float3(bdir * (1.0 - smoothstep(0.03, 0.16, be)) * 2.2 + BC.xy * 0.5, 1.0);
              surfK = brickK * smoothstep(30.0, 6.0, pd);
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
