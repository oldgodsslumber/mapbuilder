// Made by tools/unity18/port-shaders.mjs from the editor's surfaceDetail (js/view3d.js): not to be edited.
Shader "MapBuilder/Surface" {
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
    Offset -1, -1
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #include "MBEdit.cginc"
    sampler2D uAsph, uConc, uGrass; float uSea;
    static float3 surfN; static float surfK; static float surfH;
    float3 surfLook (sampler2D t, float2 uv) { float4 s = tex2D(t, uv); return float3(s.rg * 2 - 1, s.b * 2); }
    static float3 vSW; static float3 vSP;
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
    #endif
    void vert (inout appdata_full v, out Input o) { mbVert(v, o); o.sp = v.texcoord.xy; }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      vSW = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb; mbEmit = 0; surfN = float3(0, 0, 1); surfK = 0; surfH = 0;
      vSP = float3(IN.sp, round(IN.color.a * 255));
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        {
          float2 q = vSP.xy;
          float pat = vSP.z, sd = length(mbCam - vSW);
          float px = length(fwidth(q)) + sd * 0.00002;
          float fine = clamp(1.5 - px / 0.05, 0.0, 1.0), mid = clamp(1.5 - px / 0.16, 0.0, 1.0), far = clamp(1.5 - px / 0.5, 0.0, 1.0);
          float beach = step(13.5, pat);
          if (beach > 0.5) pat = 8.0;
          if (beach > 0.5 && vSW.y < uSea - 1.0 - sno(vSW.xz * 0.4) * 0.5) discard;
          if (pat > 1.5 && beach < 0.5 && vSW.y < uSea - 0.3) discard;
          float3 c = mbAlb;
          float big = sno(q * 0.09) * 0.6 + sno(q * 0.31 + 7.0) * 0.4, grit = sno(q * 9.0), speck = sno(q * 31.0);
          c *= 0.84 + big * 0.32;
          if (pat < 1.5) {
            float row = floor(q.x / 0.15), fx = frac(q.x / 0.15);
            float along = (q.y + sh1(float2(row, 3.0)) * 3.4) / 3.4, fy = frac(along);
            float tone = sh1(float2(row, floor(along)));
            c *= lerp(1.0, 0.74 + tone * 0.5, mid);
            c *= 1.0 + (sno(float2(q.x * 46.0, q.y * 1.7)) - 0.5) * 0.26 * fine;
            float gap = smoothstep(0.0, 0.07, fx) * smoothstep(1.0, 0.93, fx) * smoothstep(0.0, 0.006, fy) * smoothstep(1.0, 0.994, fy);
            c *= lerp(0.86, 0.3 + 0.7 * gap, fine);
            surfH = gap * 0.008 * fine;
          } else if (pat < 2.5) {
            float3 v = svor(q * 11.0);
            c *= lerp(1.0, (0.62 + v.z * 0.7) * (0.8 + 0.3 * smoothstep(0.0, 0.25, v.y)), fine);
            surfH = smoothstep(0.0, 0.3, v.y) * 0.012 * fine;
            c *= 1.0 + (grit - 0.5) * 0.3 * mid;
          } else if (pat < 3.5) {
            float2 sl = q / 1.6, fr = abs(frac(sl) - 0.5);
            float joint = (0.5 - max(fr.x, fr.y)) * 1.6;
            c *= 1.0 + (sh1(floor(sl)) - 0.5) * 0.14 * far + (grit - 0.5) * 0.1 * mid + (speck - 0.5) * 0.12 * fine;
            c = lerp(c, c * float3(0.92, 0.88, 0.8), smoothstep(0.55, 0.8, sno(q * 0.4 + 9.0)) * 0.7);
            c *= lerp(1.0, 0.55 + 0.45 * smoothstep(0.004, 0.022, joint), far * mid);
            c *= 1.0 - (1.0 - mid) * far * 0.25 * (1.0 - smoothstep(0.0, 0.06, joint));
            float3 C = surfLook(uConc, q / 2.0);
            c *= lerp(1.0, C.z, mid);
            surfN = float3(C.xy, 1.0); surfK = mid * smoothstep(0.0, 0.03, joint);
            surfH = smoothstep(0.004, 0.022, joint) * 0.006 * mid;
          } else if (pat < 4.5) {
            float3 A = surfLook(uAsph, q / 3.0);
            c *= lerp(1.0, A.z, mid);
            surfN = float3(A.xy, 1.0); surfK = mid;
            c *= 1.0 + (grit - 0.5) * 0.1 * mid;
            c *= 1.0 - smoothstep(0.68, 0.78, sno(q * 0.2 + 31.0)) * 0.28;
          } else if (pat < 5.5) {
            float3 v = svor(q * 6.5);
            c *= lerp(1.0, 0.66 + v.z * 0.62, mid);
            c *= lerp(0.9, (0.42 + 0.58 * smoothstep(0.02, 0.16, v.y)) * (1.12 - v.x * 0.3), fine);
            surfH = smoothstep(0.02, 0.2, v.y) * (1.0 - v.x * 0.4) * 0.03 * mid;
          } else if (pat < 6.5) {
            float row = floor(q.y / 0.105), bx = q.x / 0.215 + 0.5 * glmod(row, 2.0);
            float tone = sh1(float2(floor(bx), row)), fx = frac(bx), fy = frac(q.y / 0.105);
            c *= lerp(1.0, 0.7 + tone * 0.55, mid);
            c = lerp(c, c * float3(0.8, 0.9, 1.05), step(0.82, tone) * 0.5 * mid);
            float mortar = smoothstep(0.0, 0.045, fx) * smoothstep(1.0, 0.955, fx) * smoothstep(0.0, 0.09, fy) * smoothstep(1.0, 0.91, fy);
            c = lerp(c, lerp(float3(0.5, 0.47, 0.42), c, 0.25 + 0.75 * mortar), fine);
            surfH = mortar * 0.01 * fine;
            c *= 1.0 + (speck - 0.5) * 0.14 * fine;
          } else if (pat < 7.5) {
            float3 v = svor(q * 1.5);
            c *= lerp(1.0, 0.74 + v.z * 0.48, far);
            c *= 1.0 + (grit - 0.5) * 0.14 * mid;
            c = lerp(c, lerp(float3(0.2, 0.19, 0.15), c, smoothstep(0.015, 0.06, v.y)), far * (0.35 + 0.65 * mid));
            surfH = smoothstep(0.01, 0.07, v.y) * 0.015 * mid;
          } else if (pat < 8.5) {
            float rip = sno(float2(q.x * 0.5 + sno(q * 0.3) * 2.0, q.y * 4.5));
            c *= 1.0 + (rip - 0.5) * 0.12 * mid + (speck - 0.5) * 0.1 * fine;
            surfH = rip * 0.012 * mid + speck * 0.0015 * fine;
          } else if (pat < 9.5) {
            float3 v = svor(q * 3.2);
            c *= 1.0 + (sno(q * 1.7) - 0.5) * 0.34 * mid + (speck - 0.5) * 0.22 * fine;
            float stone = step(0.86, v.z) * (1.0 - smoothstep(0.1, 0.16, v.x));
            c = lerp(c, float3(0.42, 0.4, 0.36), stone * fine);
            surfH = (sno(q * 1.7) * 0.012 + stone * (0.16 - v.x) * 0.08 + speck * 0.002) * mid;
          } else if (pat < 10.5) {
            float churn = sno(q * 2.6 + sno(q * 1.1) * 2.0);
            c *= 1.0 + (churn - 0.5) * 0.5 * mid + (speck - 0.5) * 0.16 * fine;
            float wet = smoothstep(0.52, 0.66, sno(q * 0.45 + 3.0) * 0.7 + sno(q * 1.3) * 0.3);
            c = lerp(c, c * 0.55, wet * 0.8);
            float pud = smoothstep(0.66, 0.7, sno(q * 0.45 + 3.0) * 0.7 + sno(q * 1.3) * 0.3);
            c = lerp(c, float3(0.2, 0.235, 0.27), pud * 0.75);
          } else if (pat < 11.5) {
            float3 v = svor(float2(q.x * 16.0, q.y * 7.0));
            c *= lerp(1.0, 0.5 + v.z * 0.95, fine);
            surfH = v.z * 0.01 * fine;
            c = lerp(c, c * float3(1.15, 0.92, 0.8), step(0.6, v.z) * 0.5 * fine);
            c *= 1.0 + (grit - 0.5) * 0.3 * mid;
          } else if (pat < 12.5) {
            float3 lf = svor(q * 6.0), bl = svor(q * 8.5 + 3.0);
            c *= lerp(1.0, 0.62 + lf.z * 0.6, mid);
            float3 bloom = bl.z < 0.5 ? float3(0.86, 0.22, 0.42) : bl.z < 0.7 ? float3(0.93, 0.74, 0.12) : bl.z < 0.86 ? float3(0.9, 0.9, 0.84) : float3(0.5, 0.3, 0.78);
            float on = (1.0 - smoothstep(0.2, 0.3, bl.x)) * step(0.22, bl.z);
            c = lerp(c, bloom, on * mid);
            c = lerp(c, float3(0.5, 0.36, 0.34), 0.3 * (1.0 - mid));
          } else if (pat < 13.5) {
            float stripe = glmod(floor(q.x / 4.572), 2.0);
            c *= lerp(1.0, 0.92 + 0.16 * stripe, far);
            c *= 1.0 + (grit - 0.5) * 0.14 * mid + (speck - 0.5) * 0.14 * fine;
          } else if (pat < 14.5) {
            float rip = sno(float2(q.x * 0.5 + sno(q * 0.3) * 2.0, q.y * 4.5));
            c *= 1.0 + (rip - 0.5) * 0.1 * mid + (speck - 0.5) * 0.1 * fine;
            surfH = rip * 0.01 * mid + speck * 0.0015 * fine;
          } else if (pat < 15.5) {
            float stripe = glmod(floor(q.y / 6.0), 2.0);
            c *= lerp(1.0, 0.84 + 0.32 * stripe, far);
            c *= 1.0 + (sno(q * 0.25) - 0.5) * 0.06 * mid + (speck - 0.5) * 0.08 * fine;
          } else if (pat < 16.5) {
            float chk = glmod(floor(q.x / 1.6) + floor(q.y / 1.6), 2.0);
            c *= lerp(1.0, 0.96 + 0.08 * chk, far);
            c *= 1.0 + (speck - 0.5) * 0.04 * fine;
          } else if (pat < 17.5) {
            c *= 1.0 + (sno(q * 0.6) - 0.5) * 0.26 * mid + (sno(q * 3.1) - 0.5) * 0.2 * fine + (speck - 0.5) * 0.24 * fine;
            c = lerp(c, c * float3(1.08, 1.05, 0.8), smoothstep(0.62, 0.8, sno(q * 0.35 + 7.0)) * 0.5 * mid);
          } else {
            float stripe = glmod(floor(q.y / 1.5), 2.0);
            c *= lerp(1.0, 0.94 + 0.12 * stripe, far);
            c *= 1.0 + (speck - 0.5) * 0.06 * fine;
          }
          if (beach > 0.5) {
            float hgt = vSW.y - uSea + (sno(vSW.xz * 0.35) - 0.5) * 0.18;
            c = lerp(c, c * float3(0.60, 0.56, 0.50), 1.0 - smoothstep(0.05, 0.55, hgt));
            float wrack = smoothstep(0.55, 0.68, hgt) * (1.0 - smoothstep(0.72, 0.9, hgt)) * smoothstep(0.35, 0.7, sno(vSW.xz * 1.7));
            c = lerp(c, c * float3(0.66, 0.62, 0.52), wrack * 0.7 * mid);
            c *= 1.0 + smoothstep(1.2, 3.0, hgt) * 0.07;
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
