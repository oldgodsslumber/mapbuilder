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
    #endif
    void vert (inout appdata_full v, out Input o) { mbVert(v, o); o.sp = v.texcoord.xy; }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      vSW = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb; mbEmit = 0; surfN = float3(0, 0, 1); surfK = 0; surfH = 0;
      vSP = float3(IN.sp, round(IN.color.a * 255));
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        {
          float2 q = vSP.xy;
          float pat = floor(vSP.z + 0.02), edge = frac(vSP.z + 0.02) * 2.2, sd = length(mbCam - vSW);
          float px = length(fwidth(q)) + sd * 0.00002;
          float fine = clamp(1.5 - px / 0.05, 0.0, 1.0), mid = clamp(1.5 - px / 0.16, 0.0, 1.0), far = clamp(1.5 - px / 0.5, 0.0, 1.0);
          float beach = step(13.5, pat) * step(pat, 14.5);
          if (beach > 0.5) pat = 8.0;
          if (beach > 0.5 && vSW.y < uSea - 1.0 - sno(vSW.xz * 0.4) * 0.5) discard;
          if (pat > 1.5 && beach < 0.5 && vSW.y < uSea - 0.3) discard;
          float3 c = mbAlb;
          float big = sno(q * 0.09) * 0.6 + sno(q * 0.31 + 7.0) * 0.4, grit = sno(q * 9.0), speck = sno(q * 31.0);
          float wide = sno(q * 0.023 + 3.0), patch1 = sno(q * 0.11 + 21.0) * 0.65 + sno(q * 0.47 + 5.0) * 0.35, patch2 = sno(q * 0.16 + 57.0) * 0.6 + sno(q * 0.62 + 31.0) * 0.4;
          c *= (0.84 + big * 0.32) * (0.93 + wide * 0.14);
          if (pat < 1.5) {
            float row = floor(q.x / 0.15), fx = frac(q.x / 0.15);
            float along = (q.y + sh1(float2(row, 3.0)) * 3.4) / 3.4, fy = frac(along);
            float tone = sh1(float2(row, floor(along)));
            c *= lerp(1.0, 0.74 + tone * 0.5, mid);
            c *= 1.0 + (sno(float2(q.x * 46.0, q.y * 1.7)) - 0.5) * 0.26 * fine;
            float gap = smoothstep(0.0, 0.07, fx) * smoothstep(1.0, 0.93, fx) * smoothstep(0.0, 0.006, fy) * smoothstep(1.0, 0.994, fy);
            c *= lerp(0.86, 0.3 + 0.7 * gap, fine);
            surfH = gap * 0.008 * fine;
            c = lerp(c, ((float3)(dot(c, ((float3)(0.4))))) * float3(0.88, 0.86, 0.8), smoothstep(0.5, 0.85, patch1) * 0.16);
            c *= 1.0 + (sh1(float2(floor(q.x / 0.6), floor(q.y / 3.4))) - 0.5) * 0.14 * far;
          } else if (pat < 2.5) {
            float thin = smoothstep(0.62, 0.8, patch1);
            float3 k = c * (0.36 + 0.2 * grit);
            float h = 0.0;
            if (fine > 0.0) for (int n = 0; n < 4; n++) {
              float fn = float(n);
              float3 st = sstone(srot(q, fn * 1.3) * (25.0 - fn * 5.2) + fn * 7.0, 0.04 + fn * 0.12);
              st.z *= clamp(1.6 - px * (25.0 - fn * 5.2) * 1.1, 0.0, 1.0);
              float t = frac(st.y * 7.37);
              float3 hue = t < 0.25 ? float3(1.1, 1.0, 0.84) : t < 0.5 ? float3(0.92, 0.97, 1.05) : t < 0.57 ? float3(1.12, 0.84, 0.7) : ((float3)(1.0));
              k = lerp(k, c * hue * (0.62 + st.y * 0.95) * (0.42 + 0.72 * st.x), st.z);
              h = lerp(h, st.x * (0.008 + fn * 0.004), st.z);
            }
            c = lerp(c, k, fine);
            c = lerp(c, float3(0.24, 0.185, 0.125) * (0.8 + 0.4 * grit), thin * 0.55 * (1.0 - fine * step(0.007, h)));
            c *= 1.0 + (grit - 0.5) * 0.2 * mid + (patch2 - 0.5) * 0.3;
            surfH = h * fine;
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
            float moss = smoothstep(0.58, 0.8, patch1);
            c = lerp(c, float3(0.1, 0.12, 0.05), moss * (0.75 - 0.6 * smoothstep(0.03, 0.2, v.y)) * (0.4 + 0.6 * mid));
            c *= 1.0 + (patch2 - 0.5) * 0.34;
          } else if (pat < 6.5) {
            float row = floor(q.y / 0.105), bx = q.x / 0.215 + 0.5 * glmod(row, 2.0);
            float tone = sh1(float2(floor(bx), row)), fx = frac(bx), fy = frac(q.y / 0.105);
            c *= lerp(1.0, 0.7 + tone * 0.55, mid);
            c = lerp(c, c * float3(0.8, 0.9, 1.05), step(0.82, tone) * 0.5 * mid);
            float mortar = smoothstep(0.0, 0.045, fx) * smoothstep(1.0, 0.955, fx) * smoothstep(0.0, 0.09, fy) * smoothstep(1.0, 0.91, fy);
            c = lerp(c, lerp(float3(0.5, 0.47, 0.42), c, 0.25 + 0.75 * mortar), fine);
            surfH = mortar * 0.01 * fine;
            c = lerp(c, c * float3(1.16, 1.14, 1.12), smoothstep(0.55, 0.8, patch1) * 0.7);
            c = lerp(c, lerp(c, float3(0.11, 0.1, 0.06), 0.5 - 0.35 * mortar), smoothstep(0.55, 0.78, patch2) * 0.8);
            c *= 1.0 + (sh1(floor(q / float2(3.44, 2.52)) + 9.0) - 0.5) * 0.12 * far;
            c *= 1.0 + (speck - 0.5) * 0.14 * fine;
          } else if (pat < 7.5) {
            float3 v = svor(q * 1.5);
            c *= lerp(1.0, 0.74 + v.z * 0.48, far);
            c *= 1.0 + (grit - 0.5) * 0.14 * mid;
            c = lerp(c, lerp(float3(0.2, 0.19, 0.15), c, smoothstep(0.015, 0.06, v.y)), far * (0.35 + 0.65 * mid));
            surfH = smoothstep(0.01, 0.07, v.y) * 0.015 * mid;
            c = lerp(c, c * (v.z < 0.35 ? float3(1.1, 0.98, 0.86) : v.z < 0.6 ? float3(0.9, 0.97, 1.06) : ((float3)(1.0))), 0.8 * far);
            float3 FC = surfLook(uConc, q / 1.7);
            c *= lerp(1.0, FC.z, mid * 0.8) * (1.0 + (patch2 - 0.5) * 0.26);
            surfN = float3(FC.xy, 1.0); surfK = mid * 0.6;
          } else if (pat < 8.5) {
            float rip = sripple(q);
            float3 hol = svor(q * 1.15 + 5.0), sh = sstone(q * 12.0, 0.965), G = surfLook(uConc, q / 0.8);
            float hollow = step(0.45, hol.z) * (1.0 - smoothstep(0.05, 0.34, hol.x));
            c *= 1.0 + (patch1 - 0.5) * 0.24;
            c = lerp(c, c * float3(0.8, 0.75, 0.68), smoothstep(0.58, 0.82, patch2) * 0.75);
            c *= 1.0 + (rip - 0.3) * 0.2 * mid - hollow * 0.09 * mid;
            c *= lerp(1.0, G.z, mid * 0.8) * (1.0 + (speck - 0.5) * 0.16 * fine);
            c = lerp(c, float3(0.2, 0.17, 0.13), step(0.93, sh1(floor(q * 60.0))) * 0.3 * fine);
            c = lerp(c, (sh.y < 0.6 ? float3(0.78, 0.7, 0.6) : sh.y < 0.8 ? float3(0.56, 0.38, 0.3) : float3(0.22, 0.2, 0.18)) * (0.6 + 0.4 * sh.x), sh.z * fine);
            surfN = float3(G.xy, 1.0); surfK = mid * 0.5;
            surfH = (rip * 0.013 - hollow * 0.02 + sno(q * 1.9) * 0.016 + sh.x * 0.01) * mid;
          } else if (pat < 9.5) {
            float3 A = surfLook(uAsph, q / 1.7), st = sstone(q * 5.0, 0.9), st2 = sstone(q * 15.0 + 7.0, 0.8);
            float lump = sno(q * 1.7) * 0.6 + sno(q * 5.3) * 0.4, dried = smoothstep(0.55, 0.72, patch1), damp = smoothstep(0.58, 0.78, patch2) * (1.0 - dried);
            c = lerp(c, c * float3(1.28, 1.24, 1.16), dried * 0.7);
            c = lerp(c, c * float3(0.56, 0.52, 0.48), damp * 0.8);
            c *= 1.0 + (lump - 0.5) * 0.42 * mid;
            c *= lerp(1.0, 0.45 + 0.55 * A.z, mid);
            float cr = scrack(q * 2.4, 0.07) * dried * mid;
            c *= 1.0 - cr * 0.6;
            c = lerp(c, lerp(stoneK(st.y), c, 0.4) * (0.5 + 0.6 * st.x), st.z * fine);
            c = lerp(c, lerp(stoneK(st2.y), c, 0.5) * (0.5 + 0.6 * st2.x), st2.z * fine * 0.9);
            float weed = smoothstep(0.66, 0.82, sno(q * 0.8 + 77.0)) * smoothstep(0.5, 0.75, sno(q * 9.0) * 0.5 + sno(q * 34.0) * 0.5);
            c = lerp(c, float3(0.1, 0.135, 0.045), weed * 0.7 * mid);
            surfN = float3(A.xy, 1.0); surfK = mid * 0.8;
            surfH = (lump * 0.02 - cr * 0.012 + st.x * 0.035 + st2.x * 0.012) * mid;
          } else if (pat < 10.5) {
            float low = sno(q * 0.45 + 3.0) * 0.62 + sno(q * 1.3) * 0.26 + sno(q * 4.1 + 8.0) * 0.12, churn = sno(q * 2.6 + sno(q * 1.1) * 2.0) * 0.6 + sno(q * 7.0 + 2.0) * 0.4;
            float3 hol = svor(q * 2.1), A = surfLook(uAsph, q / 1.5), st = sstone(q * 9.0 + 2.0, 0.95);
            float dent = step(0.3, hol.z) * (1.0 - smoothstep(0.08, 0.36, hol.x)), wet = smoothstep(0.5, 0.63, low), pud = smoothstep(0.635, 0.65, low + dent * 0.03), rim = smoothstep(0.6, 0.635, low) * (1.0 - pud);
            c = lerp(c * float3(0.92, 0.9, 0.9), c * 0.5, wet);
            c *= (1.0 + (churn - 0.5) * 0.55 * mid - dent * 0.2 * mid) * lerp(1.0, 0.6 + 0.4 * A.z, mid * (1.0 - wet));
            c = lerp(c, stoneK(st.y) * 0.6 * (0.5 + 0.6 * st.x), st.z * fine * (1.0 - pud));
            float3 look = normalize(mbCam - vSW);
            float slant = pow(1.0 - clamp(look.y, 0.0, 1.0), 3.0);
            c += float3(0.1, 0.11, 0.12) * wet * (1.0 - pud) * (0.15 + slant) * (0.4 + 0.6 * churn);
            c = lerp(c, c * 0.6, rim * 0.6);
            c = lerp(c, lerp(float3(0.062, 0.046, 0.03) * (0.8 + 0.5 * churn), float3(0.34, 0.39, 0.45), 0.07 + 0.75 * slant), pud);
            surfN = float3(A.xy, 1.0); surfK = mid * 0.7 * (1.0 - wet);
            surfH = (churn * 0.05 - dent * 0.04 - low * 0.05) * (1.0 - pud) * mid;
          } else if (pat < 11.5) {
            c = lerp(c, c * float3(1.1, 1.16, 1.24), smoothstep(0.5, 0.75, patch1) * 0.8);
            float3 k = c * (0.4 + 0.25 * grit);
            float h = 0.0;
            if (fine > 0.0) for (int n = 0; n < 4; n++) {
              float fn = float(n);
              float4 v = slay(srot(q, fn * 0.9 + 0.3) * (16.0 - fn * 2.4) + fn * 5.0, 3.4);
              float on = 1.0 - smoothstep(0.5, 0.56, v.w + 0.1 * sno(v.xy * 9.0 + v.z * 40.0)), t = frac(v.z * 17.37), grain = sno(float2(v.x * 5.0, v.y * 60.0) + v.z * 90.0);
              k = lerp(k, c * (0.5 + 1.25 * t) * (t > 0.85 ? float3(1.3, 1.2, 1.0) : t < 0.3 ? float3(0.9, 0.8, 0.76) : ((float3)(1.0))) * (0.8 + 0.4 * grain) * (1.1 - v.w * 0.5), on);
              h = lerp(h, 0.006 + fn * 0.003 - v.w * 0.007, on);
            }
            c = lerp(c, k, fine) * (1.0 + (grit - 0.5) * 0.25 * mid + (patch2 - 0.5) * 0.3);
            surfH = h * fine;
          } else if (pat < 12.5) {
            float3 cl = sstone(q * 11.0, 0.35), soil = float3(0.075, 0.05, 0.033) * (0.7 + 0.5 * grit + 0.4 * cl.x);
            float4 lf = slay(q * 9.0, 1.8);
            float leaf = smoothstep(0.42, 0.58, sno(q * 1.5 + 3.0)) * (1.0 - smoothstep(0.42, 0.46, lf.w));
            c = lerp(soil, c * (0.4 + 0.5 * lf.z), leaf * 0.85 * mid + 0.55 * (1.0 - mid));
            c *= 1.0 + (patch2 - 0.5) * 0.3 + (patch1 - 0.5) * 0.4 * (1.0 - mid);
            surfH = (cl.x * 0.012 + leaf * (0.5 - lf.w) * 0.03) * fine;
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
          } else if (pat < 18.5) {
            float stripe = glmod(floor(q.y / 1.5), 2.0);
            c *= lerp(1.0, 0.94 + 0.12 * stripe, far);
            c *= 1.0 + (speck - 0.5) * 0.06 * fine;
          } else if (pat < 20.5) {
            float3 G1 = surfLook(uGrass, q / 2.0), G2 = surfLook(uGrass, q / 0.77 + 0.31);
            float clump = sno(q * 1.3) * 0.55 + sno(q * 3.7 + 4.0) * 0.45, clover = smoothstep(0.64, 0.72, sno(q * 0.34 + 11.0) * 0.8 + sno(q * 2.2) * 0.2), straw = smoothstep(0.55, 0.85, patch1);
            c *= 1.0 + (clump - 0.5) * 0.36 * mid;
            c = lerp(c, c * float3(1.34, 1.12, 0.78), straw * 0.55);
            c = lerp(c, c * float3(0.7, 0.92, 0.72), clover * 0.65);
            c *= lerp(1.0, G1.z * 0.6 + G2.z * 0.4, mid);
            float gone = pat < 19.5 ? 0.0 : smoothstep(0.42, 0.62, patch2 * 0.6 + sno(q * 1.9) * 0.28 + G1.z * 0.06);
            c = lerp(c, float3(0.2, 0.15, 0.098) * (0.7 + 0.35 * grit + 0.25 * lump1(q)), gone * 0.92);
            surfN = float3(G1.xy * 0.6 + G2.xy * 0.4, 1.0); surfK = mid * 1.2 * (1.0 - 0.6 * gone);
            surfH = (clump * 0.03 - gone * 0.03) * mid;
          } else if (pat < 21.5) {
            float2 w = q + 0.9 * float2(sno(q * 0.55), sno(q * 0.55 + 13.0));
            float hill = sno(w * float2(0.28, 0.5)) * 0.62 + sno(w * float2(0.9, 1.5) + 7.0) * 0.2 + sno(w * 3.3) * 0.05, t = hill * 8.0, ledge = floor(t), up = frac(t), rough = sno(q * 2.3) * 0.45 + sno(q * 6.1) * 0.3 + sno(q * 17.0) * 0.25;
            float j1 = abs(frac(srot(w, 0.5).x * 0.4 + sno(q * 0.7) * 0.4) - 0.5), j2 = abs(frac(srot(w, 1.85).x * 0.27 + sno(q * 0.5 + 5.0) * 0.5) - 0.5);
            float crack = max((1.0 - smoothstep(0.004, 0.016, j1)) * smoothstep(0.42, 0.56, sno(q * 0.45 + 8.0)), (1.0 - smoothstep(0.003, 0.011, j2)) * smoothstep(0.38, 0.52, sno(q * 0.4 + 30.0)));
            float lip = smoothstep(0.0, 0.1, up) * (1.0 - smoothstep(0.93, 1.0, up)), face = 1.0 - smoothstep(0.0, 0.16, up);
            float3 C = surfLook(uConc, q / 1.3);
            c *= (0.76 + sh1(float2(ledge, 4.0)) * 0.36) * (sh1(float2(ledge, 9.0)) < 0.45 ? float3(1.08, 1.0, 0.9) : float3(0.96, 1.0, 1.03));
            c *= (1.0 + (rough - 0.5) * 0.7 * mid) * lerp(1.0, C.z, mid) * (1.0 + (patch2 - 0.5) * 0.35);
            c = lerp(c, c * 0.45, face * 0.75 * far);
            float lich = smoothstep(0.56, 0.74, sno(q * 1.6 + 40.0) * 0.55 + sno(q * 6.5 + 3.0) * 0.3 + sno(q * 21.0) * 0.15);
            c = lerp(c, sno(q * 0.5 + 90.0) < 0.62 ? float3(0.3, 0.32, 0.23) : float3(0.36, 0.27, 0.12), lich * 0.42 * mid);
            c = lerp(c, float3(0.06, 0.053, 0.042), crack * 0.85 * mid);
            c = lerp(c, float3(0.1, 0.13, 0.05) * (0.7 + 0.6 * grit), face * smoothstep(0.5, 0.68, patch1) * 0.8 * far);
            surfN = float3(C.xy, 1.0); surfK = mid;
            surfH = ((ledge + smoothstep(0.0, 0.16, up)) * 0.06 + rough * 0.05 - crack * 0.03) * mid;
          } else if (pat < 22.5) {
            float3 k = c * (0.5 + 0.3 * grit);
            float h = 0.0;
            if (mid > 0.0) for (int n = 0; n < 4; n++) {
              float fn = float(n);
              float3 st = sstone(srot(q, fn * 1.1) * (n == 0 ? 19.0 : n == 1 ? 11.0 : n == 2 ? 6.5 : 3.6) + fn * 9.0, n == 3 ? 0.55 : 0.06);
              float show = clamp(1.6 - px * (n == 0 ? 19.0 : n == 1 ? 11.0 : n == 2 ? 6.5 : 3.6) * 1.1, 0.0, 1.0);
              k = lerp(k, stoneK(st.y) * 1.35 * (0.42 + 0.78 * st.x) * (0.88 + 0.24 * speck), st.z * show);
              h = lerp(h, st.x * (n == 0 ? 0.01 : n == 1 ? 0.018 : n == 2 ? 0.03 : 0.055), st.z * show);
            }
            c = lerp(c * 0.82, k, mid) * (1.0 + (patch1 - 0.5) * 0.36);
            surfH = h * mid;
          } else if (pat < 23.5) {
            float moss = smoothstep(0.6, 0.74, patch1), h = 0.0;
            float3 k = c * (0.3 + 0.35 * grit);
            if (fine > 0.0) for (int n = 0; n < 4; n++) {
              float fn = float(n);
              float4 v = slay(srot(q, fn * 1.4 + 0.5) * (13.0 - fn * 1.5) + fn * 6.0, 1.0);
              float L = 0.4 + 0.16 * frac(v.z * 31.37), a = v.x / L, on = (frac(v.z * 53.37) < 0.12 + fn * 0.12 ? 0.0 : 1.0) * step(abs(a), 1.0) * step(abs(v.y), L * 0.46 * (1.0 - a * a)), t = frac(v.z * 23.37);
              float3 leaf = t < 0.42 ? float3(0.17, 0.1, 0.055) : t < 0.68 ? float3(0.23, 0.125, 0.05) : t < 0.88 ? float3(0.115, 0.08, 0.052) : float3(0.28, 0.18, 0.075);
              k = lerp(k, leaf * (0.6 + 0.7 * frac(v.z * 71.37)) * (1.0 + 0.3 * (1.0 - smoothstep(0.0, 0.03, abs(v.y)))) * (0.8 + 0.35 * smoothstep(-0.25, 0.25, v.y)), on);
              h = lerp(h, 0.002 + fn * 0.0015 + abs(v.y) * 0.012, on);
            }
            float4 tw = slay(q * 2.3 + 3.0, 26.0);
            float twig = step(0.55, frac(tw.z * 13.37)) * (1.0 - smoothstep(0.4, 0.46, tw.w));
            k = lerp(k, float3(0.13, 0.1, 0.07), twig * 0.85);
            c = lerp(c * float3(0.66, 0.62, 0.6) * (0.75 + 0.5 * sno(q * 2.7)), k, fine);
            c = lerp(c, float3(0.075, 0.105, 0.028) * (0.6 + 0.7 * grit), moss * (0.8 - 0.4 * step(0.003, h) * fine));
            c *= 1.0 + (patch2 - 0.5) * 0.4;
            surfH = (h + twig * 0.012) * fine + moss * sno(q * 3.0) * 0.03 * mid;
          } else if (pat < 24.5) {
            float2 w = q + 0.12 * float2(sno(q * 3.1), sno(q * 3.1 + 5.0));
            float3 v = svor(w * 1.9), f = svor(w * 6.0 + 2.0), C = surfLook(uConc, q / 1.1);
            float gap = 1.0 - smoothstep(0.03, 0.09, v.y), hair = (1.0 - smoothstep(0.01, 0.05, f.y)) * step(0.45, frac(v.z * 5.37));
            c *= 0.84 + 0.3 * v.z * far;
            c *= (1.0 + (patch1 - 0.5) * 0.3) * lerp(1.0, C.z, mid);
            c *= 1.0 + smoothstep(0.24, 0.1, v.y) * 0.13 * mid - hair * 0.28 * fine;
            c = lerp(c, c * 0.24, gap * mid);
            c *= 1.0 - (1.0 - mid) * 0.12;
            surfN = float3(C.xy, 1.0); surfK = mid * 0.6;
            surfH = (smoothstep(0.03, 0.12, v.y) * 0.03 + smoothstep(0.3, 0.1, v.y) * 0.012 - hair * 0.004) * mid;
          } else if (pat > 25.5) {
            float wob = (sno(q * float2(1.1, 0.35)) - 0.5) * 0.12; if (pat < 32.5) edge = max(0.0, edge - 0.6) * 2.5;
            if (pat < 26.5) {
              float row = (q.x + wob) / 0.75, ridge = 0.5 + 0.5 * cos(row * 6.2832), clod = sno(q * 7.0) * 0.55 + sno(q * 16.0) * 0.45;
              c *= lerp(1.0, 0.66 + 0.5 * ridge, mid) * (1.0 + (clod - 0.5) * 0.7 * fine);
              c = lerp(c, c * float3(0.72, 0.68, 0.66), smoothstep(0.55, 0.8, patch1) * 0.7);
              c = lerp(c, float3(0.1, 0.13, 0.035) * (0.6 + grit), step(0.79, sno(q * 3.1 + 40.0)) * mid * 0.75);
              surfH = (ridge * 0.05 + clod * 0.03) * mid;
            } else if (pat < 27.5) {
              float swath = sh1(float2(floor((q.x + wob * 2.0) / 3.5), 6.0)), blade = sno(q * float2(34.0, 7.0));
              c *= (0.88 + swath * 0.24) * (1.0 + (blade - 0.5) * 0.55 * fine);
              c = lerp(c, float3(0.13, 0.19, 0.045) * (0.7 + 0.6 * grit), smoothstep(0.42, 0.75, patch2) * 0.55);
              float4 v = slay(q * 6.0, 14.0);
              c = lerp(c, float3(0.5, 0.41, 0.2) * (0.7 + 0.5 * frac(v.z * 9.37)), step(0.45, frac(v.z * 13.37)) * (1.0 - smoothstep(0.38, 0.48, v.w)) * fine * 0.8);
              surfH = blade * 0.012 * fine;
            } else if (pat < 28.5) {
              float lf = 0.0, lh = 0.0; float3 k = float3(0.05, 0.05, 0.02);
              for (int n = 0; n < 3; n++) {
                float fn = float(n);
                float3 st = sstone(srot(q + (float2(sno(q * 21.0), sno(q * 21.0 + 9.0)) - 0.5) * 0.07, fn * 1.1) * (9.5 - fn * 1.6) + fn * 9.0, 0.18);
                k = lerp(k, c * (0.42 + 0.6 * frac(st.y * 7.37)) * (0.55 + 0.55 * st.x), st.z); lh = lerp(lh, 0.02 + st.x * 0.04, st.z);
              }
              c = lerp(c * (0.7 + 0.5 * patch2), k, mid); surfH = lh * mid;
            } else if (pat < 29.5) {
              float deep = sno(q * 0.35 + 4.0), ripple = sno(q * float2(2.2, 3.1)), weed = smoothstep(0.66, 0.8, patch2);
              c = lerp(c * float3(0.62, 0.86, 0.9), float3(0.07, 0.07, 0.045), 0.25 + 0.4 * deep);
              c = lerp(c, float3(0.3, 0.42, 0.5), 0.12 + 0.2 * smoothstep(0.35, 0.75, ripple));
              c = lerp(c, float3(0.16, 0.24, 0.05) * (0.7 + 0.6 * grit), weed * 0.7);
              surfH = ripple * 0.004 * mid;
            } else if (pat < 30.5) {
              float2 cl = float2(q.x / 0.3, q.y / 0.2), id = floor(cl), f2 = (frac(cl) - 0.5 + (sh2(id) - 0.5) * 0.35) * float2(0.3, 0.2);
              float spike = sno(f2 * float2(150.0, 95.0) + sh2(id) * 61.0), rad = length(f2);
              float tuft = (1.0 - smoothstep(0.012 + spike * 0.062, 0.026 + spike * 0.066, rad)) * step(0.08, sh1(id + 3.0)), shade = 1.0 - smoothstep(0.05, 0.13, rad);
              c *= float3(0.62, 0.58, 0.52) * (0.75 + 0.35 * patch1 + (sno(q * 6.0) - 0.5) * 0.35 * mid);
              c = lerp(c, c * 0.72, scrack(q * 2.6 + sno(q * 3.0), 0.05) * fine);
              c *= 1.0 - shade * 0.4 * mid;
              c = lerp(c, float3(0.36, 0.28, 0.12) * (0.3 + 1.1 * spike) * (0.75 + 0.5 * sh1(id + 8.0)), tuft * mid);
              float litter = 0.0;
              if (fine > 0.0) for (int n = 0; n < 2; n++) { float fn = float(n); float4 v = slay(srot(q, fn * 1.3 + 0.4) * (4.5 + fn * 2.0) + fn * 5.0, 16.0); float on = step(0.4, frac(v.z * 13.37)) * (1.0 - smoothstep(0.38, 0.48, v.w)) * fine; c = lerp(c, float3(0.44, 0.36, 0.17) * (0.7 + 0.5 * frac(v.z * 9.37)), on * 0.85); litter = max(litter, on); }
              c = lerp(c, float3(0.33, 0.26, 0.13), (1.0 - mid) * 0.45);
              c = lerp(c, float3(0.13, 0.18, 0.045), smoothstep(0.62, 0.85, patch2) * 0.35);
              surfH = (tuft * (0.02 + spike * 0.03) + litter * 0.006) * mid;
            } else if (pat < 31.5) {
              c *= float3(1.45, 1.36, 1.2); float3 k = c * 0.5; float h = 0.0;
              if (mid > 0.0) for (int n = 0; n < 4; n++) {
                float fn = float(n); float4 v = slay(srot(q, fn * 0.8 - 1.2) * (4.0 + fn * 1.7) + fn * 5.0, 12.0);
                float on = step(0.2, frac(v.z * 13.37)) * (1.0 - smoothstep(0.4, 0.48, v.w));
                k = lerp(k, c * (0.75 + 0.75 * frac(v.z * 9.37)), on); h = lerp(h, 0.01 + fn * 0.008, on);
              }
              c = lerp(c, k, mid); surfH = h * mid;
            } else if (pat < 32.5) {
              float side = abs(abs(q.x + wob) - 0.8), rut = 1.0 - smoothstep(0.22, 0.42, side), crown = 1.0 - smoothstep(0.25, 0.5, abs(q.x + wob * 1.6)), pud = rut * smoothstep(0.78, 0.84, sno(q * float2(0.7, 0.55) + 12.0));
              float3 st = sstone(q * 6.5, 0.72);
              c *= 1.0 + (grit - 0.5) * 0.35 * mid;
              c = lerp(c, c * (0.7 + 0.8 * st.y) * 1.25, st.z * (1.0 - rut) * fine);
              c = lerp(c, c * float3(0.78, 0.75, 0.72), rut * 0.8);
              c = lerp(c, float3(0.11, 0.15, 0.04) * (0.6 + 0.8 * grit), max(crown, smoothstep(0.0, 0.8, edge)) * smoothstep(0.25, 0.6, sno(q * 1.9) + crown * 0.25) * 0.9);
              c = lerp(c, float3(0.3, 0.34, 0.37), pud * 0.75);
              surfH = (crown * 0.03 - rut * 0.05 + st.z * st.x * 0.01) * mid * (1.0 - pud);
            } else if (pat > 34.5) {
              float rr = length(q), coil = frac(rr * 9.0 + sno(q * 7.0) * 0.35 + sno(q * 2.0) * 0.3), fib = sno(q * float2(31.0, 47.0));
              c *= 1.35 * (0.62 + 0.42 * smoothstep(0.0, 0.35, coil) - 0.2 * smoothstep(0.8, 1.0, coil)) * (0.75 + 0.5 * lerp(0.5, fib, fine)); surfH = coil * 0.02 * mid;
            } else if (pat > 33.5) {
              float cell = q.x / 0.24, near1 = clamp(1.6 - px / 0.05, 0.0, 1.0), got = 0.0, up = q.y; float3 k = c;
              for (int n = -2; n <= 2; n++) {
                float id = floor(cell) + float(n), r1 = sh1(float2(id, 5.0)), r2 = sh1(float2(id, 11.0)), x = q.x - (id + 0.5 + (r1 - 0.5) * 0.5) * 0.24, tall = 0.84 + r2 * 0.16;
                if (abs(x + (r2 - 0.5) * 0.08 * up) < 0.014 && up < tall) { got = 1.0; k = c * (0.55 + 0.5 * up); }
                for (int m = 0; m < 5; m++) {
                  float fm = float(m), h0 = 0.12 + fm * 0.155 + r1 * 0.09, sd1 = (sh1(float2(id * 3.0 + fm, 2.0)) < 0.5 ? -1.0 : 1.0), t = x * sd1 / (0.3 + 0.14 * sh1(float2(id, fm))), mid2 = h0 + t * 0.2 - t * t * 0.24;
                  if (t > 0.0 && t < 1.0 && abs(up - mid2) < 0.021 * (1.0 - t * t) + 0.004) { got = 1.0; k = c * (0.62 + 0.55 * h0 + 0.35 * sh1(float2(id + fm, 9.0))) * (1.0 + 0.35 * (1.0 - smoothstep(0.0, 0.006, abs(up - mid2)))); if (up < 0.22) k = lerp(k, float3(0.3, 0.24, 0.1), 0.6); }
                }
                float tz = up - tall + 0.1; if (tz > 0.0 && tz < 0.13 && abs(abs(x) - tz * (0.25 + 0.35 * frac(r1 * 7.37))) < 0.008) { got = 1.0; k = float3(0.5, 0.38, 0.14) * (0.8 + 0.4 * r1); }
              }
              c *= 1.25; float hazy = sno(float2(q.x * 7.0, up * 6.0)) * 0.6 + sno(float2(q.x * 19.0, up * 13.0)) * 0.4;
              float3 farK = lerp(c * (0.55 + 0.75 * up) * (0.75 + 0.5 * hazy), float3(0.42, 0.33, 0.13), smoothstep(0.86, 0.96, up + (hazy - 0.5) * 0.14) * 0.8);
              if (near1 > 0.5 ? got < 0.5 : up > 0.9 + (hazy - 0.5) * 0.24) discard;
              c = lerp(farK, k, near1);
            } else {
              float2 P0 = srot(q, 0.21) / float2(64.0, 92.0); P0.x += floor(P0.y) * 0.37;
              float2 id = floor(P0), f2 = (frac(P0) - 0.5) * float2(64.0, 92.0);
              float rim = min(32.0 - abs(f2.x), 46.0 - abs(f2.y)) + (sno(q * 0.8) - 0.5) * 1.2, sort = sh1(id + 7.0), tn = sh1(id + 19.0);
              float2 r = tn < 0.6 ? f2 : f2.yx;
              float wb = (sno(r * float2(0.9, 0.3)) - 0.5) * 0.14, ridge = 0.5 + 0.5 * cos((r.x + wb) / 0.75 * 6.2832), clod = sno(r * 8.0);
              float3 earth = c * lerp(0.86, 0.66 + 0.5 * ridge, mid) * (1.0 + (clod - 0.5) * 0.5 * fine) * (0.85 + tn * 0.3), k = earth;
              float leafy = smoothstep(0.35, 0.75, ridge + (sno(r * float2(5.0, 6.5)) - 0.5) * 0.7), h = ridge * 0.04 + clod * 0.02;
              if (sort > 0.3 && sort < 0.68) { k = lerp(earth, float3(0.1, 0.19, 0.035) * (0.65 + 0.7 * sno(r * 11.0)) * (0.85 + tn * 0.4), lerp(0.62, leafy, mid)); h += leafy * 0.06; }
              else if (sort >= 0.68 && sort < 0.86) { float bl = sno(r * float2(9.0, 7.0)) * 0.4 + sno(r * float2(37.0, 29.0)) * 0.6; k = float3(0.42, 0.32, 0.12) * (0.8 + 0.4 * tn) * (0.6 + 0.8 * lerp(0.5, bl, fine)) * (1.0 - 0.25 * smoothstep(0.75, 0.95, abs(frac(r.x / 0.2) * 2.0 - 1.0)) * fine) * (0.93 + 0.14 * sh1(float2(floor(r.x / 6.0), 2.0))); h = bl * 0.03; }
              else if (sort >= 0.86) { float bl = sno(r * float2(30.0, 7.0)); k = lerp(float3(0.32, 0.29, 0.1), float3(0.14, 0.2, 0.05), smoothstep(0.35, 0.7, patch2)) * (0.8 + 0.4 * lerp(0.5, bl, fine)) * (0.9 + 0.2 * sh1(float2(floor(r.x / 3.5), 2.0))); h = bl * 0.012; }
              k *= 0.9 + 0.2 * patch1;
              c = lerp(float3(0.12, 0.16, 0.045) * (0.7 + 0.3 * grit + 0.3 * patch2), k, smoothstep(0.7, 1.5, rim));
              surfH = h * mid * smoothstep(0.7, 1.5, rim);
            }
          } else {
            float drift1 = sno(q * float2(0.35, 0.9) + sno(q * 0.2) * 2.0), crust = sno(q * float2(1.6, 4.4) + drift1 * 3.0);
            c *= 0.92 + drift1 * 0.1;
            c = lerp(c, c * float3(0.8, 0.88, 1.0), (1.0 - drift1) * 0.5 + smoothstep(0.55, 0.8, patch1) * 0.2);
            c *= 1.0 + (crust - 0.5) * 0.09 * mid;
            c += step(0.985, sh1(floor(q * 90.0) + floor(mbCam.xz * 4.0))) * 0.35 * fine;
            surfH = (drift1 * 0.09 + crust * 0.02 + speck * 0.001) * mid;
          }
          if (beach > 0.5) {
            float hgt = vSW.y - uSea + (sno(vSW.xz * 0.35) - 0.5) * 0.18;
            c = lerp(c, c * float3(0.60, 0.56, 0.50), 1.0 - smoothstep(0.05, 0.55, hgt));
            float wrack = smoothstep(0.55, 0.68, hgt) * (1.0 - smoothstep(0.72, 0.9, hgt)) * smoothstep(0.35, 0.7, sno(vSW.xz * 1.7));
            c = lerp(c, c * float3(0.66, 0.62, 0.52), wrack * 0.7 * mid);
            c *= 1.0 + smoothstep(1.2, 3.0, hgt) * 0.07;
          }
          if (edge > 0.07) {
            float loose = pat < 1.5 ? 0.0 : pat < 2.5 ? 1.0 : pat < 7.5 ? 0.0 : pat < 10.5 ? 1.0 : pat < 18.5 ? 0.0 : 1.0, rag = 0.5 + 1.5 * (sno(q * 0.42 + 3.0) * 0.38 + sno(q * 1.3 + 8.0) * 0.27 + sno(q * 4.2) * 0.2 + sno(q * 13.0) * 0.15 - 0.5);
            if (loose > 0.5) {
              float cutAt = 1.0 - edge * 0.8;
              if (rag > cutAt + 0.05) discard;
              c *= 1.0 - 0.25 * smoothstep(cutAt - 0.1, cutAt + 0.05, rag);
            } else if (pat > 1.5 && pat < 7.5) c = lerp(c, float3(0.1, 0.105, 0.05) * (0.7 + 0.6 * grit), smoothstep(0.98, 1.2, edge * 0.75 + rag * 0.72) * 0.8);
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
