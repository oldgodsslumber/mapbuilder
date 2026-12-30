// Made by tools/unity18/port-shaders.mjs from the editor's windowDetail (js/view3d.js): not to be edited.
// A rectangle an opening. uv: across and up from its middle (-0.5 to 0.5), its width and height; uv2: its
// role, seed, use, panes across; uv3: panes down, transom; uv4: its frame's color; color: its own.
Shader "MapBuilder/Window" {
  Properties {
    _Mid ("The asset's middle on the map", Vector) = (0,0,0,0)
    _Turn ("Its turn (cos, sin)", Vector) = (1,0,0,0)
    _HazeColor ("Haze", Vector) = (0,0,0,1)
    _HazeFrom ("Haze from", Float) = 0
    _HazeTo ("Haze to (0: none)", Float) = 0
    [NoScaleOffset] _LightTex ("Baked light", 2D) = "black" {}
    [NoScaleOffset] _SunTex ("Baked sun", 2D) = "black" {}
    _SunE ("The sun baked in (w: there is baked light)", Vector) = (0,0,0,0)
    _SunAt ("To it", Vector) = (0,1,0,0)
    uSun ("To the sun", Vector) = (0.4,0.8,0.45,0)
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
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
float wh(float x) { return frac(sin(x * 91.345 + 3.17) * 47453.5453); }
        float3 wbright(float x) { return 0.5 + 0.4 * cos(6.2832 * (x + float3(0.0, 0.33, 0.67))); }
        float wseg(float2 p, float2 a, float2 b) { float2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
        float4 jnoren(float x, float y, float3 k) {
          if (abs(x) > 0.5 || y > 2.0) return ((float4)(0.0));
          if (y < 1.25) return float4(0.12, 0.10, 0.08, 1.0);
          float3 c = k;
          if (abs(frac((x + 0.5) / 0.3333) - 0.5) > 0.465) c = ((float3)(0.06));
          float r = length(float2(x, y - 1.66));
          if (r < 0.12 && r > 0.08) c = ((float3)(0.92));
          return float4(c, 1.0);
        }
        float jink(float x, float y, float s) {
          float f = frac(x / 0.16) - 0.5;
          return step(abs(f), 0.1) * step(0.42, wh(floor(y / 0.045) * 1.3 + floor(x / 0.16) * 2.7 + s));
        }
        float3 jveg(float h) {
          return h < 0.2 ? float3(0.80, 0.14, 0.10) : h < 0.4 ? float3(0.95, 0.55, 0.12) : h < 0.6 ? float3(0.30, 0.58, 0.16) : h < 0.8 ? float3(0.93, 0.83, 0.22) : float3(0.42, 0.16, 0.36);
        }
        float3 wpal(float x) {
          x *= 9.0;
          return x < 1.0 ? float3(0.74, 0.66, 0.52) : x < 2.0 ? float3(0.52, 0.62, 0.68) : x < 3.0 ? float3(0.62, 0.68, 0.55) : x < 4.0 ? float3(0.76, 0.73, 0.70)
            : x < 5.0 ? float3(0.78, 0.62, 0.58) : x < 6.0 ? float3(0.80, 0.70, 0.42) : x < 7.0 ? float3(0.68, 0.46, 0.38) : x < 8.0 ? float3(0.32, 0.47, 0.49) : float3(0.84, 0.82, 0.76);
        }
    #endif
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
    #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        if (vWi.x > 0.5 && vWi.x < 1.9) {
          float gdoor = step(1.4, vWi.x), gpair = step(1.65, vWi.x);
          float3 gk = mbAlb;
          float sd = floor(vWi.y * 4096.0 + 0.5) * 0.0131;
          float h1 = wh(sd), h2 = wh(sd + 1.7), h3 = wh(sd + 3.1), h4 = wh(sd + 5.3), h5 = wh(sd + 7.9), h6 = wh(sd + 11.3);
          float2 S = vWs, p = vWuv * S;
          float3 d = normalize(vWv);
          d.z = -max(abs(d.z), 0.04);
          float dxs = abs(d.x) < 1e-4 ? 1e-4 : d.x, dys = abs(d.y) < 1e-4 ? 1e-4 : d.y;
          float tint = step(0.08, gk.b);
          float big = max(step(2.3, max(S.x, S.y)), tint);
          float night = smoothstep(0.34, 0.05, uSun.y);
          float use = floor(vWi.z + 0.0005), bv = frac(vWi.z) * 10.0;
          float pal = step(59.5, use), hall = step(60.5, use) * big;
          if (pal > 0.5) { use = hall > 0.5 ? 7.0 : use > 60.5 ? 2.0 : 8.0; if (hall < 0.5) big = 0.0; tint = 0.0; }
          float jpT = use > 17.5 && use < 29.5 ? use - 17.0 : 0.0, jpo = step(10.5, jpT);
          if (jpT > 0.5) use = jpo > 0.5 ? 2.0 : 1.0;
          float usT = use > 29.5 && use < 50.5 ? use - 29.0 : 0.0;
          if (usT > 0.5) use = 1.0;
          float realtor = step(15.5, use) * step(use, 16.5);
          float forceTrade = use > 16.5 ? 10.0 : use > 15.5 ? -1.0 : use > 14.5 ? 9.0 : use > 13.5 ? 1.0 : use > 12.5 ? 8.0 :
            use > 11.5 ? 7.0 : use > 10.5 ? 6.0 : use > 9.5 ? 5.0 : use > 8.5 ? 0.0 : use > 6.5 && use < 7.5 ? 4.0 : use > 5.5 && use < 6.5 ? 3.0 : -1.0;
          if (forceTrade > -0.5) use = 1.0;
          if (realtor > 0.5) use = 2.0;
          float ku = use > 7.5 ? 0.0 : use > 0.5 ? use : big * 2.0;
          float com = step(0.5, ku), gb = max(big, com);
          float hr = wh(sd + 17.3), hb = wh(sd + 19.1), hv = wh(floor(bv * 97.0 + 0.5) * 0.37 + 23.7);
          float hv2 = wh(hv * 13.7 + 5.3), hv3 = wh(hv * 7.1 + 2.9);
          float bedroom = step(1.12, vWi.x) * (1.0 - gdoor) * step(wh(sd + 13.7), 0.9375);
          float rm = bedroom > 0.5 ? (hb < 0.52 ? 5.0 : hb < 0.66 ? 6.0 : hb < 0.84 ? 7.0 : 8.0) : (hr < 0.30 ? 0.0 : hr < 0.43 ? 1.0 : hr < 0.66 ? 2.0 : hr < 0.86 ? 3.0 : 4.0);
          float trade = hv < 0.4 ? 0.0 : hv < 0.65 ? 1.0 : 2.0;
          if (forceTrade > -0.5) trade = forceTrade;
          if (jpT > 0.5 && jpo < 0.5) trade = 20.0 + jpT;
          if (usT > 0.5) trade = usT > 20.5 ? 2.0 : 30.0 + usT;
          float ut = trade - 30.0;
          float meet = step(0.84, hr);
          float yF = -S.y * 0.5 - lerp(0.85, 0.12, gb), yC = S.y * 0.5 + lerp(0.32, 0.55, gb);
          if (ku > 2.5 && ku < 3.5) { yF -= 3.0 * step(S.y, 1.7); yC += 0.5; }
          if (ku > 4.5) yC += 1.2;
          float hw = S.x * 0.5 + lerp(0.6 + h1 * 1.3, 2.6, gb), D = lerp(3.2 + h2 * 1.8, 7.5, gb);
          big = com;
          float tx = ((d.x > 0.0 ? hw : -hw) - p.x) / dxs, ty = ((d.y > 0.0 ? yC : yF) - p.y) / dys, tz = -D / d.z;
          float t = min(tz, min(tx, ty));
          float3 hp = float3(p, 0.0) + d * t;
          float3 wallC = wpal(h3);
          wallC = lerp(wallC, wallC * 0.55 + 0.42, step(0.5, h1) * 0.6);
          if (ku > 0.5) wallC = ku < 1.5 ? lerp(float3(0.84, 0.83, 0.80), wbright(hv), 0.18) : ku < 2.5 ? float3(0.74, 0.75, 0.74) : ku < 3.5 ? float3(0.50, 0.50, 0.49) : ku < 4.5 ? lerp(float3(0.84, 0.80, 0.62), float3(0.66, 0.78, 0.82), step(0.5, hv)) : float3(0.80, 0.74, 0.64);
          float3 dinerK = hv2 < 0.5 ? float3(0.78, 0.18, 0.16) : float3(0.20, 0.55, 0.55);
          float3 brandK = hv < 0.33 ? float3(0.95, 0.48, 0.16) : hv < 0.66 ? float3(0.84, 0.30, 0.55) : float3(0.50, 0.30, 0.20);
          if (jpo > 0.5) wallC = float3(0.86, 0.86, 0.84);
          float jt = trade - 20.0;
          float3 konK = hv < 0.33 ? (frac(hv * 9.0) < 0.5 ? float3(0.95, 0.50, 0.12) : float3(0.12, 0.55, 0.32)) : hv < 0.66 ? float3(0.12, 0.30, 0.66) : float3(0.16, 0.60, 0.30);
          float3 jIndigo = hv2 < 0.6 ? float3(0.12, 0.17, 0.32) : hv2 < 0.8 ? float3(0.55, 0.14, 0.12) : float3(0.82, 0.78, 0.66);
          if (ku > 0.5 && ku < 1.5 && trade > 2.5) {
            if (trade > 30.5) wallC = ut < 1.5 ? float3(0.90, 0.88, 0.86) : ut < 2.5 ? float3(0.93, 0.85, 0.87) : ut < 3.5 ? float3(0.85, 0.86, 0.84) : ut < 4.5 ? float3(0.80, 0.78, 0.74)
              : ut < 5.5 ? float3(0.95, 0.95, 0.95) : ut < 6.5 ? float3(0.52, 0.38, 0.26) : ut < 7.5 ? float3(0.92, 0.90, 0.86) : ut < 8.5 ? float3(0.84, 0.84, 0.80) : ut < 9.5 ? float3(0.92, 0.86, 0.80)
              : ut < 10.5 ? float3(0.82, 0.84, 0.88) : ut < 11.5 ? float3(0.96, 0.96, 0.95) : ut < 12.5 ? float3(0.88, 0.92, 0.93) : ut < 13.5 ? float3(0.96, 0.88, 0.90) : ut < 14.5 ? float3(0.28, 0.20, 0.14)
              : ut < 15.5 ? (hv < 0.33 ? float3(0.92, 0.55, 0.20) : hv < 0.66 ? float3(0.20, 0.62, 0.60) : float3(0.95, 0.80, 0.30)) : ut < 16.5 ? float3(0.62, 0.12, 0.10) : ut < 17.5 ? float3(0.86, 0.84, 0.78)
              : ut < 18.5 ? float3(0.36, 0.10, 0.16) : ut < 19.5 ? float3(0.50, 0.12, 0.14) : float3(0.82, 0.76, 0.62);
            else if (trade > 20.5) wallC = jt < 1.5 ? float3(0.93, 0.93, 0.91) : jt < 2.5 ? float3(0.88, 0.84, 0.74) : jt < 3.5 ? float3(0.80, 0.72, 0.56) : jt < 4.5 ? float3(0.86, 0.82, 0.72) : jt < 5.5 ? float3(0.84, 0.78, 0.64)
              : jt < 6.5 ? float3(0.36, 0.25, 0.15) : jt < 7.5 ? float3(0.78, 0.76, 0.70) : jt < 8.5 ? float3(0.90, 0.88, 0.84) : jt < 9.5 ? float3(0.32, 0.10, 0.12) : float3(0.18, 0.12, 0.28);
            else if (trade > 9.5) wallC = float3(0.82, 0.79, 0.72);
            else if (trade > 8.5) wallC = hv < 0.5 ? float3(0.22, 0.32, 0.46) : float3(0.86, 0.87, 0.86);
            else if (trade > 7.5) wallC = hv < 0.33 ? float3(0.30, 0.36, 0.30) : hv < 0.66 ? float3(0.46, 0.24, 0.20) : float3(0.62, 0.55, 0.42);
            else if (trade > 6.5) wallC = hv < 0.5 ? float3(0.86, 0.78, 0.62) : float3(0.72, 0.42, 0.30);
            else if (trade > 5.5) wallC = hv < 0.25 ? float3(0.62, 0.82, 0.74) : hv < 0.5 ? float3(0.93, 0.86, 0.58) : hv < 0.75 ? float3(0.66, 0.78, 0.88) : float3(0.92, 0.89, 0.82);
            else if (trade > 4.5) wallC = lerp(float3(0.93, 0.89, 0.82), brandK, 0.3);
            else if (trade > 3.5) wallC = hv < 0.25 ? float3(0.46, 0.20, 0.17) : hv < 0.5 ? float3(0.26, 0.34, 0.28) : hv < 0.75 ? float3(0.20, 0.24, 0.34) : float3(0.62, 0.52, 0.38);
            else wallC = hv < 0.25 ? float3(0.82, 0.24, 0.17) : hv < 0.5 ? float3(0.93, 0.72, 0.24) : hv < 0.75 ? float3(0.30, 0.52, 0.32) : float3(0.86, 0.88, 0.90);
          }
          float fx = (h5 - 0.5) * hw * 0.9, lx = fx + (h3 > 0.5 ? 1.25 : -1.25);
          float dado = (1.0 - com) * step(h5, 0.3);
          float3 c = 0;
          float glow = 0.0;
          if (tz <= tx && tz <= ty) {
            c = wallC;
            float by = hp.y - yF;
            if (ku < 0.5) {
              if (dado > 0.5 && by < 0.95) c = by > 0.90 ? ((float3)(0.93)) : float3(0.86, 0.85, 0.82);
              float dx0 = (h4 - 0.5) * hw * 1.2;
              if (abs(hp.x - dx0) < 0.46 && by < 2.05) c = wallC * 0.22;
              float px0 = dx0 + (h2 > 0.5 ? 1.5 : -1.5);
              float2 pq = abs(float2(hp.x - px0, by - 1.55));
              if (rm < 0.5 && h6 > 0.45) {
                if (pq.x < 0.62 && pq.y < 0.36) c = (pq.x > 0.58 || pq.y > 0.32) ? ((float3)(0.05)) : float3(0.09, 0.11, 0.15);
              } else if (rm > 6.5 && rm < 7.5) {
                float pi = floor((hp.x - px0) / 0.62 + 1.5);
                float2 pp = abs(float2(frac((hp.x - px0) / 0.62 + 0.5) - 0.5, (by - 1.6) / 0.72));
                if (pi > -0.5 && pi < 2.5 && pp.x < 0.38 && pp.y < 0.5) c = wbright(wh(pi * 3.3 + sd));
              } else if (pq.x < 0.42 && pq.y < 0.3) c = (pq.x > 0.36 || pq.y > 0.24) ? float3(0.16, 0.12, 0.09) : lerp(float3(0.55, 0.42, 0.30), float3(0.30, 0.42, 0.50), h6);
            } else if (ku < 1.5) {
              if (trade > 30.5) {
                float bay = frac(hp.x / 1.0) - 0.5, bi = floor(hp.x / 1.0);
                if (ut < 1.5) {
                  if (abs(bay) < 0.38 && by > 1.0 && by < 1.9) c = abs(bay) > 0.35 || by < 1.03 || by > 1.87 ? ((float3)(0.15)) : lerp(float3(0.62, 0.68, 0.74), float3(0.85, 0.88, 0.90), (by - 1.0) / 0.9);
                  else if (abs(bay) < 0.4 && by > 0.92 && by < 1.0) c = by > 0.97 ? ((float3)(0.9)) : wbright(wh(floor(hp.x / 0.06) * 1.7)) * 0.7;
                } else if (ut < 2.5) {
                  if (by > 0.95 && by < 2.05) { float r = frac((by - 0.95) / 0.14), bq = frac(hp.x / 0.045) - 0.5; c = r < 0.12 ? ((float3)(0.95)) : abs(bq) < 0.3 && r < 0.7 ? wbright(wh(floor(hp.x / 0.045) * 2.3 + floor(by / 0.14) * 1.1)) * 0.95 : c; }
                } else if (ut < 3.5) {
                  if (by > 1.95 && by < 2.0) c = ((float3)(0.6));
                  else if (by > 0.95 && by < 1.95) { float gq = frac(hp.x / 0.14) - 0.5; if (abs(gq) < 0.44 && by > 1.05 + 0.25 * wh(floor(hp.x / 0.14))) c = lerp(wbright(wh(floor(hp.x / 0.14) * 3.1)) * 0.6, float3(0.88, 0.90, 0.94), 0.6); }
                  if (by < 1.0) c = by > 0.95 ? float3(0.78, 0.74, 0.66) : float3(0.40, 0.42, 0.46);
                } else if (ut < 4.5) {
                  if (abs(hp.x - (hv - 0.5) * hw) < 1.3 && by < 2.0) { float cd = frac(hp.x / 0.66) - 0.5; c = abs(cd) > 0.46 || by < 0.12 ? ((float3)(0.2)) : lerp(wbright(wh(floor(hp.x / 0.08) + floor(by / 0.33) * 3.1)), ((float3)(0.9)), 0.3); glow = 0.7; }
                  else if (by < 2.1) {
                    float sl = frac(by / 0.42), bk = wh(floor(hp.x / 0.09) * 1.3 + floor(by / 0.42) * 7.0), bq = frac(hp.x / 0.09) - 0.5;
                    c = sl < 0.07 ? ((float3)(0.6)) : abs(bq) < (sl > 0.7 ? 0.12 : 0.34) && sl < 0.92 ? (bk < 0.4 ? float3(0.45, 0.22, 0.06) : bk < 0.7 ? float3(0.12, 0.25, 0.12) : float3(0.82, 0.84, 0.80)) : ((float3)(0.55));
                    if (sl > 0.3 && sl < 0.5 && abs(bq) < 0.3) c = lerp(float3(0.92, 0.90, 0.84), ((float3)(0.15)), step(0.6, bk));
                  }
                } else if (ut < 5.5) {
                  if (by > 2.0 && by < 2.25) { c = ((float3)(0.96)); glow = 0.8; }
                  else if (by > 0.9 && by < 1.95) { float2 pq = abs(float2(frac(hp.x / 0.16) - 0.5, frac(by / 0.2) - 0.5)); if (pq.x < 0.32 && pq.y < 0.38) c = wbright(wh(floor(hp.x / 0.16) * 1.9 + floor(by / 0.2) * 2.3)) * 0.8 + 0.1; }
                } else if (ut < 6.5) {
                  float sl = frac(by / 0.36), sp = floor(hp.x / 0.035);
                  c = sl < 0.08 ? float3(0.36, 0.25, 0.16) : sl < 0.72 + 0.2 * wh(sp * 1.3) ? lerp(wbright(wh(sp * 2.1 + floor(by / 0.36) * 5.0)), float3(0.3, 0.25, 0.2), 0.45) * (0.8 + 0.2 * step(0.15, frac(hp.x / 0.035))) : float3(0.22, 0.16, 0.10);
                  if (frac(hp.x / 1.0) < 0.04) c = float3(0.36, 0.25, 0.16);
                } else if (ut < 7.5 || (ut > 12.5 && ut < 13.5)) {
                  if (by < 1.0) c = by > 0.95 ? ((float3)(0.86)) : (ut > 12.5 ? float3(0.92, 0.70, 0.76) : float3(0.70, 0.18, 0.14));
                  else if (by > 1.75 && by < 2.35) {
                    float2 mq = abs(float2(frac(hp.x / 1.3 + hv) - 0.5, (by - 2.05) / 0.6));
                    if (mq.x < 0.46 && mq.y < 0.46) { c = ut > 12.5 ? lerp(float3(0.98, 0.94, 0.96), float3(0.55, 0.35, 0.42), step(0.6, frac(by * 9.0)) * step(0.3, wh(floor(by * 9.0) + floor(hp.x / 1.3)))) : lerp(((float3)(0.08)), float3(0.98, 0.92, 0.7), step(0.62, frac(by * 9.0)) * step(0.35, wh(floor(by * 9.0) * 1.7 + floor(hp.x * 3.0)))); glow = 1.0; }
                  } else if (abs(hp.x - (hv - 0.5) * hw) < 0.4 && by < 1.9) { c = abs(frac(hp.x / 0.8 + 0.5) - 0.5) > 0.46 ? ((float3)(0.2)) : lerp(wbright(wh(floor(by / 0.3) * 3.0 + hv)), ((float3)(0.9)), 0.3); glow = 0.6; }
                } else if (ut < 8.5) {
                  if (by < 1.3 && abs(bay) < 0.4) c = abs(by - 0.65) < 0.01 || abs(bay) > 0.39 ? ((float3)(0.4)) : float3(0.58, 0.60, 0.60);
                  float2 fq = abs(float2(hp.x - (hv - 0.5) * hw * 0.6, by - 1.65));
                  if (fq.x < 0.25 && fq.y < 0.19) c = fq.x > 0.22 || fq.y > 0.16 ? float3(0.25, 0.2, 0.12) : float3(0.95, 0.93, 0.86);
                } else if (ut < 9.5) {
                  if (by > 0.5 && by < 1.8) { float2 cq = abs(float2(frac(hp.x / 0.14) - 0.5, frac(by / 0.18) - 0.5)); c = cq.x < 0.4 && cq.y < 0.42 ? lerp(wbright(wh(floor(hp.x / 0.14) * 1.3 + floor(by / 0.18) * 2.9)), ((float3)(0.95)), 0.45) : ((float3)(0.8)); }
                  float bl = length(float2(frac(hp.x / 0.3) - 0.5, (by - 2.1) / 0.3) * float2(0.3, 0.3));
                  if (by > 1.95 && bl < 0.11) c = wbright(wh(floor(hp.x / 0.3) * 4.1)) * 1.1;
                } else if (ut < 10.5) {
                  if (by > 1.7 && by < 2.2) c = lerp(float3(0.15, 0.30, 0.65), ((float3)(0.98)), step(0.6, frac(by * 6.0)) * step(abs(frac(hp.x / 3.0) - 0.5), 0.3));
                } else if (ut < 11.5) {
                  float pq = frac(hp.x / 2.2 + hv) - 0.5, pw = 0.3 + 0.25 * wh(floor(hp.x / 2.2 + hv)), ph = 0.35 + 0.25 * wh(floor(hp.x / 2.2 + hv) + 3.0);
                  if (abs(pq) * 2.2 < pw && abs(by - 1.55) < ph) c = abs(pq) * 2.2 > pw - 0.04 || abs(by - 1.55) > ph - 0.04 ? ((float3)(0.12)) : lerp(wbright(wh(floor(hp.x / 0.2) + floor(by / 0.2) * 3.0 + floor(hp.x / 2.2))), ((float3)(0.6)), 0.25);
                  float spot = smoothstep(0.7, 0.0, length(float2(pq * 2.2, (by - 1.7) * 0.6)));
                  c *= 1.0 + 0.35 * spot;
                } else if (ut < 12.5 || (ut > 16.5 && ut < 17.5)) {
                  c = float3(0.92, 0.94, 0.94) * (0.9 + 0.1 * step(0.06, frac(by / 0.15)) * step(0.06, frac(hp.x / 0.15)));
                  float2 bq = abs(float2(hp.x - (hv - 0.5) * hw * 0.5, by - 1.9));
                  if (bq.x < 0.8 && bq.y < 0.35) c = bq.x > 0.76 || bq.y > 0.31 ? float3(0.4, 0.3, 0.18) : float3(0.12, 0.14, 0.13) + 0.6 * step(0.65, frac(by * 10.0)) * step(0.4, wh(floor(by * 10.0) + floor(hp.x * 4.0)));
                  if (by < 1.0) c = ut > 16.5 ? (by > 0.95 ? float3(0.90, 0.90, 0.88) : float3(0.30, 0.22, 0.14)) : float3(0.75, 0.77, 0.78);
                } else if (ut < 14.5) {
                  if (by < 1.0) c = by > 0.95 ? float3(0.45, 0.30, 0.15) : float3(0.22, 0.15, 0.09);
                  else if (by < 2.0) {
                    float sl = frac((by - 1.0) / 0.33), bq = frac(hp.x / 0.1) - 0.5, bk = wh(floor(hp.x / 0.1) * 1.7 + floor(by / 0.33) * 2.0);
                    c = sl < 0.08 ? float3(0.55, 0.45, 0.3) : abs(bq) < (sl > 0.72 ? 0.12 : 0.32) && sl < 0.9 ? (bk < 0.4 ? float3(0.55, 0.30, 0.08) : bk < 0.7 ? float3(0.15, 0.32, 0.18) : float3(0.85, 0.85, 0.82)) : float3(0.30, 0.32, 0.34);
                    glow = 0.3;
                  }
                  float2 nq = float2(hp.x - (hv - 0.5) * hw, by - 2.2);
                  float nr = abs(length(nq * float2(1.0, 1.6)) - 0.2);
                  if (nr < 0.025) { c = hv2 < 0.5 ? float3(1.0, 0.3, 0.25) : float3(0.3, 0.7, 1.0); glow = 1.0; }
                } else if (ut < 15.5) {
                  if (by < 1.0) c = by > 0.95 ? ((float3)(0.9)) : float3(0.85, 0.75, 0.55) * (0.85 + 0.15 * step(0.5, frac(hp.x / 0.15) + frac(by / 0.15)));
                  else if (by > 1.6 && by < 2.25) {
                    float2 mq = abs(float2(frac(hp.x / 0.9 + hv) - 0.5, (by - 1.93) / 0.65));
                    if (mq.x < 0.45 && mq.y < 0.46) { float dr = length(float2((frac(hp.x / 0.9 + hv) - 0.5) * 0.9, by - 2.0)); c = dr < 0.16 ? lerp(float3(0.85, 0.6, 0.25), float3(0.4, 0.55, 0.2), wh(floor(hp.x / 0.04) + floor(by / 0.04))) : by < 1.75 ? ((float3)(0.1)) : float3(0.98, 0.96, 0.9); glow = 1.0; }
                  }
                  if (by > 2.35 && by < 2.5) { float fl = frac(hp.x / 0.22); if (fl < 0.8 && by > 2.5 - 0.15 * (1.0 - abs(fl - 0.4) / 0.4)) c = wbright(wh(floor(hp.x / 0.22) * 2.7)); }
                } else if (ut < 16.5) {
                  float2 gq = abs(float2(frac(hp.x / 1.6) - 0.5, (by - 1.5) / 0.9));
                  if (gq.x < 0.32 && gq.y < 0.5) c = gq.x > 0.29 || gq.y > 0.46 ? float3(0.85, 0.65, 0.2) : float3(0.70, 0.18, 0.12) + 0.2 * step(0.75, wh(floor(hp.x / 0.1) + floor(by / 0.1) * 3.0)) * float3(1.0, 0.7, 0.2);
                  float lx = (frac(hp.x / 2.0 + hv) - 0.5) * 2.0, ly = by - 2.25;
                  if (lx * lx + ly * ly < 0.03) { c = float3(0.95, 0.25, 0.12); if (abs(ly) > 0.15) c = float3(0.85, 0.65, 0.2); glow = 1.0; }
                } else if (ut < 18.5) {
                  float mc = frac(hp.x / 0.62) - 0.5;
                  if (by > 0.6 && by < 2.0) {
                    if (abs(mc) > 0.44) c = float3(0.72, 0.62, 0.40);
                    else { c = by > 1.45 ? pow(wbright(wh(floor(hp.x / 0.62) * 3.3)), ((float3)(2.0))) * 1.3 : by > 1.0 ? float3(0.08, 0.10, 0.20) + 0.6 * step(0.5, frac(by * 6.0 + hp.x * 3.0)) * wbright(hv + by) : float3(0.75, 0.70, 0.55); glow = step(1.0, by); }
                  } else if (by > 2.1 && by < 2.3) { c = float3(1.0, 0.82, 0.4); glow = step(0.5, frac(hp.x / 0.25)); }
                } else if (ut < 19.5) {
                  float cs = abs(hp.x - (hv - 0.5) * hw * 0.4);
                  if (cs < 1.8 && by < 1.05) { c = by > 0.98 ? float3(0.85, 0.75, 0.5) : float3(0.75, 0.15, 0.12); if (by > 0.2 && by < 0.9 && cs < 1.7) { c = float3(0.95, 0.85, 0.55); glow = 0.8; } }
                  else if (cs < 1.8 && by > 1.75 && by < 2.25) { c = ((float3)(0.1)) + 0.8 * step(0.6, frac(by * 8.0)) * step(0.4, wh(floor(by * 8.0) + floor(hp.x * 3.0))); glow = 1.0; }
                  else if (cs > 2.2) { float2 pq = abs(float2(frac(hp.x / 1.3) - 0.5, (by - 1.5) / 1.1)); if (pq.x < 0.32 && pq.y < 0.5) { c = pq.x > 0.29 || pq.y > 0.47 ? float3(0.8, 0.65, 0.3) : wbright(wh(floor(hp.x / 1.3) * 2.3)) * 0.7; glow = 0.4; } }
                } else {
                  float dk = abs(hp.x - (hv - 0.5) * hw * 0.5);
                  if (dk < 2.0 && by < 1.1) c = by > 1.05 ? float3(0.85, 0.82, 0.76) : float3(0.30, 0.20, 0.12) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.6)));
                  else if (dk < 1.6 && by > 1.4 && by < 2.3) { c = float3(0.42, 0.30, 0.18) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.4))); if (dk < 0.5 && abs(by - 1.95) < 0.12) c = float3(0.85, 0.7, 0.35); }
                  if (by > 0.0 && by < 0.12) c = float3(0.3, 0.25, 0.2);
                }
              } else if (trade > 20.5) {
                float tgx = frac(hp.x / 0.16) - 0.5, ink = jink(hp.x, by, sd);
                if (jt < 1.5) {
                  float cd = frac(hp.x / 0.66) - 0.5;
                  if (by < 2.0) {
                    if (abs(cd) > 0.46 || by < 0.12 || by > 1.94) c = float3(0.20, 0.21, 0.22);
                    else {
                      float sl = frac((by - 0.12) / 0.33);
                      c = sl < 0.08 ? ((float3)(0.78)) : lerp(wbright(wh(floor(hp.x / 0.08) * 1.7 + floor((by - 0.12) / 0.33) * 3.1)), ((float3)(0.92)), 0.2 + 0.35 * step(0.62, sl));
                      glow = 0.8;
                    }
                  } else if (by < 2.36) c = by < 2.12 ? konK : by < 2.24 ? ((float3)(0.95)) : (hv < 0.33 ? float3(0.85, 0.15, 0.14) : konK);
                } else if (jt < 2.5) {
                  if (by < 0.92) c = float3(0.62, 0.63, 0.64) * (0.88 + 0.12 * step(0.5, frac(hp.x / 0.6)));
                  else if (by < 0.96) c = ((float3)(0.80));
                  else if (by < 1.75) {
                    c = float3(0.86, 0.86, 0.84) * (0.9 + 0.1 * step(0.08, frac(by / 0.15)) * step(0.06, frac(hp.x / 0.15)));
                    float pc = frac(hp.x / 0.7 + hv) - 0.5;
                    if (abs(pc) < 0.2 && by < 1.36) c = float3(0.50, 0.51, 0.53) * (0.75 + 0.35 * (1.0 - abs(pc) / 0.2));
                    if (abs(pc) < 0.26 && by > 1.36) c = lerp(c, ((float3)(0.97)), 0.45 * (1.0 - (by - 1.36) / 0.39));
                  } else if (by < 1.86) c = float3(0.72, 0.12, 0.10);
                  else if (by < 2.32) c = abs(tgx) > 0.44 ? float3(0.30, 0.20, 0.12) : ink > 0.5 && by > 1.93 && by < 2.26 ? ((float3)(0.08)) : float3(0.74, 0.58, 0.36);
                } else if (jt < 3.5) {
                  c = by < 1.0 ? float3(0.30, 0.20, 0.12) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.2))) : wallC;
                  if (by > 1.22 && by < 1.25) c = float3(0.28, 0.18, 0.10);
                  else if (by > 1.25 && by < 1.62) {
                    float bq = frac(hp.x / 0.14) - 0.5, bi = floor(hp.x / 0.14), bh = 1.52 + 0.08 * wh(bi);
                    if (abs(bq) < (by > bh - 0.1 ? 0.12 : 0.32) && by < bh) {
                      c = wh(bi * 1.9) < 0.6 ? float3(0.10, 0.22, 0.12) : float3(0.24, 0.13, 0.06);
                      if (by > 1.31 && by < 1.42 && abs(bq) < 0.3) c = lerp(float3(0.94, 0.92, 0.86), float3(0.85, 0.20, 0.12), step(0.75, wh(bi * 2.3)));
                    }
                  }
                  if (by > 1.72 && by < 2.12 && abs(tgx) < 0.44) c = ink > 0.5 && by > 1.78 && by < 2.06 ? ((float3)(0.08)) : float3(0.95, 0.93, 0.87);
                  float lx = (frac(hp.x / 2.4 + hv) - 0.5) * 2.4, ly = by - 2.3;
                  if (lx * lx / 0.0256 + ly * ly / 0.0441 < 1.0) { c = float3(0.92, 0.22, 0.12) * (0.85 + 0.15 * step(0.3, frac(by / 0.06))); if (abs(ly) > 0.17) c = ((float3)(0.1)); glow = 1.0; }
                } else if (jt < 4.5) {
                  c = by < 0.9 ? float3(0.42, 0.30, 0.18) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.12))) : wallC;
                  float4 nr = jnoren(hp.x - (hv - 0.5) * hw, by, jIndigo);
                  if (nr.a > 0.5) c = nr.rgb;
                  else if (by > 1.72 && by < 2.18 && abs(tgx) < 0.42) c = ink > 0.5 && by > 1.78 && by < 2.12 ? ((float3)(0.08)) : float3(0.70, 0.55, 0.34);
                } else if (jt < 5.5) {
                  if (by > 0.5 && by < 2.1) {
                    float sl = frac((by - 0.5) / 0.4), bx = frac(hp.x / 0.3) - 0.5;
                    c = sl < 0.1 ? float3(0.45, 0.32, 0.20) : lerp(float3(0.82, 0.74, 0.58) * 0.7, wbright(wh(floor(hp.x / 0.3) * 2.1 + floor((by - 0.5) / 0.4) * 1.3 + sd)) * 0.8 + 0.15, step(sl, 0.8) * step(abs(bx), 0.4));
                  }
                  float4 nr = jnoren(hp.x - (hv - 0.5) * hw, by, jIndigo);
                  if (nr.a > 0.5) c = nr.rgb;
                } else if (jt < 6.5) {
                  if (by < 2.25) {
                    float sl = frac(by / 0.45), bi = floor(hp.x / 0.11) + floor(by / 0.45) * 7.0, bq = frac(hp.x / 0.11) - 0.5;
                    if (sl < 0.06) c = float3(0.30, 0.20, 0.12);
                    else if (abs(bq) < (sl > 0.72 ? 0.12 : 0.34) && sl < 0.9 + 0.08 * wh(bi)) {
                      float bk = wh(bi * 1.3);
                      c = bk < 0.5 ? float3(0.08, 0.20, 0.10) : bk < 0.8 ? float3(0.25, 0.12, 0.05) : float3(0.82, 0.84, 0.82);
                      if (sl > 0.25 && sl < 0.52 && abs(bq) < 0.3) c = lerp(float3(0.95, 0.93, 0.86), float3(0.80, 0.15, 0.10), step(0.7, wh(bi * 2.1)));
                    }
                  }
                } else if (jt < 7.5) {
                  if (by < 1.8) {
                    float sl = frac(by / 0.45), bi = floor(hp.x / 0.4) + floor(by / 0.45) * 5.0;
                    c = sl < 0.08 ? ((float3)(0.5)) : sl < 0.5 ? float3(0.66, 0.52, 0.34) : jveg(wh(bi * 1.7 + sd)) * (0.75 + 0.25 * wh(floor(hp.x / 0.05) + floor(by / 0.05) * 3.0));
                  }
                } else if (jt < 8.5) {
                  if (by < 1.0) c = by > 0.95 ? ((float3)(0.86)) : float3(0.56, 0.57, 0.59);
                  else if (by < 1.75) c = float3(0.68, 0.69, 0.70) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.9)));
                  else if (by < 2.32) {
                    float2 mq = abs(float2(frac(hp.x / 0.55) - 0.5, (by - 2.03) / 0.5));
                    if (mq.x < 0.45 && mq.y < 0.45) {
                      float mi = floor(hp.x / 0.55), dr = length(float2((frac(hp.x / 0.55) - 0.5) * 0.55, by - 2.08));
                      float3 food = wh(mi * 1.3 + sd) < 0.5 ? float3(0.85, 0.55, 0.22) : wh(mi * 1.3 + sd) < 0.8 ? float3(0.70, 0.32, 0.15) : float3(0.92, 0.85, 0.55);
                      c = mq.x > 0.41 || mq.y > 0.41 || by < 1.88 ? ((float3)(0.96)) : dr < 0.1 ? food * (0.85 + 0.15 * wh(floor(hp.x / 0.03) + floor(by / 0.03) * 2.0)) : dr < 0.13 ? ((float3)(0.95)) : float3(0.30, 0.22, 0.16);
                      glow = 1.0;
                    } else c = float3(0.80, 0.15, 0.12);
                  }
                } else if (jt < 9.5) {
                  float mc = frac(hp.x / 0.56) - 0.5;
                  if (by > 0.55 && by < 2.15) {
                    if (abs(mc) > 0.45) c = float3(0.76, 0.70, 0.58);
                    else {
                      c = pow(wbright(wh(floor(hp.x / 0.56) * 3.7 + floor(by / 0.12) * 0.7)), ((float3)(2.2))) * 1.25;
                      if (length(float2(mc * 0.56, by - 1.45)) < 0.2) c = float3(0.95, 0.92, 0.70);
                      if (by < 0.95) c = float3(0.82, 0.80, 0.72);
                      glow = 1.0;
                    }
                  } else if (by > 2.15 && by < 2.32) { c = float3(1.0, 0.85, 0.3); glow = step(0.5, frac(hp.x / 0.2)); }
                } else {
                  c = wallC + 0.55 * step(0.7, wh(floor(hp.x / 0.2) * 1.7 + floor(by / 0.2) * 2.3)) * step(length(float2(frac(hp.x / 0.2), frac(by / 0.2)) - 0.5), 0.12) * wbright(hv);
                  float2 sq = abs(float2(hp.x - (hv - 0.5) * hw * 0.5, by - 1.55));
                  if (sq.x < 0.78 && sq.y < 0.46) {
                    c = sq.x > 0.74 || sq.y > 0.42 ? ((float3)(0.04)) : lerp(float3(0.18, 0.36, 0.85), float3(0.90, 0.45, 0.75), smoothstep(-0.4, 0.4, by - 1.55 + 0.3 * sin(hp.x * 3.0)));
                    if (sq.y < 0.42 && by < 1.28 && by > 1.2 && sq.x < 0.6) c = float3(1.0, 0.95, 0.55) * step(0.3, frac(hp.x * 6.0));
                    glow = 1.0;
                  }
                }
              } else if (trade > 9.5) {
                float tw = abs(frac(hp.x / 1.7 + hv) - 0.5);
                if (by < 1.1) c = by > 1.03 ? float3(0.84, 0.82, 0.77) : float3(0.34, 0.22, 0.13) * (0.88 + 0.12 * step(0.5, frac(hp.x / 0.85)));
                else if (by < 1.95) {
                  c = tw < 0.16 && by < 1.75 ? wallC * 0.55 : float3(0.36, 0.24, 0.15);
                  if (tw >= 0.16 || by > 1.75) { if (abs(frac(hp.x / 0.11) - 0.5) < 0.16) c = float3(0.72, 0.58, 0.30); }
                  if (by > 1.88) c = float3(0.66, 0.53, 0.27);
                } else if (by < 2.05) c = float3(0.30, 0.20, 0.12);
              } else if (trade > 8.5) {
                float3 mpal = float3(0.15, 0.22, 0.40);
                if (by < 1.3) {
                  float k = wh(floor(by / 0.42) * 7.3 + floor(hp.x / 0.3) * 1.7 + floor(bv * 31.0));
                  mpal = k < 0.3 ? float3(0.15, 0.22, 0.40) : k < 0.5 ? float3(0.92, 0.75, 0.15) : k < 0.7 ? float3(0.92, 0.42, 0.12) : k < 0.85 ? ((float3)(0.90)) : float3(0.75, 0.15, 0.12);
                  c = frac(by / 0.42) < 0.12 ? ((float3)(0.80)) : mpal;
                } else {
                  float ri = floor(hp.x / 0.8 + hv);
                  float2 rc = float2((frac(hp.x / 0.8 + hv) - 0.5) * 0.8, by - (glmod(ri, 2.0) < 0.5 ? 1.7 : 2.25));
                  float rr = length(rc);
                  if (glmod(ri, 2.0) < 0.5) {
                    if (rr > 0.13 && rr < 0.24) c = lerp(float3(0.95, 0.40, 0.12), ((float3)(0.95)), step(0.0, rc.x * rc.y));
                  } else if (rr < 0.22) c = float3(0.80, 0.70, 0.50) * (0.75 + 0.25 * step(0.5, frac(rr / 0.035)));
                }
              } else if (trade > 7.5) {
                float ci = floor(hp.x / 0.9 + hv), cj = floor((by - 1.05) / 0.62);
                float2 cq = float2((frac(hp.x / 0.9 + hv) - 0.5) * 0.9, (frac((by - 1.05) / 0.62) - 0.5) * 0.62);
                float k = wh(ci * 1.7 + cj * 3.1 + sd), sw = 0.16 + 0.2 * wh(k * 5.3), sht = 0.12 + 0.13 * wh(k * 9.1);
                if (by < 0.95) c = by > 0.9 ? float3(0.40, 0.26, 0.15) : float3(0.32, 0.20, 0.12) * (frac(by / 0.3) < 0.07 ? 0.6 : 1.0);
                else if (by > 1.05 && by < 2.9 && k > 0.18) {
                  if (k > 0.86) { float rr = length(cq); if (rr < 0.15) c = rr > 0.125 ? float3(0.55, 0.42, 0.22) : float3(0.92, 0.89, 0.80); }
                  else if (abs(cq.x) < sw && abs(cq.y) < sht) c = (abs(cq.x) > sw - 0.045 || abs(cq.y) > sht - 0.045) ? float3(0.68, 0.53, 0.24) : lerp(float3(0.28, 0.34, 0.28), float3(0.52, 0.40, 0.26), wh(k * 7.0)) * (0.8 + 0.3 * wh(floor(cq.y * 20.0) + k));
                }
              } else if (trade > 6.5) {
                float oa = abs(hp.x - (hv - 0.5) * 1.5);
                if (oa < 1.3 && by < 2.2) {
                  c = float3(0.55, 0.26, 0.18) * (0.85 + 0.15 * step(0.12, frac(by / 0.16)) * step(0.06, frac(hp.x / 0.5 + 0.5 * step(0.5, frac(by / 0.32)))));
                  if (oa < 0.55 && by > 1.05 && by < 1.45 + sqrt(max(0.0, 0.3025 - oa * oa)) * 0.6) { c = lerp(float3(1.0, 0.78, 0.38), float3(0.95, 0.42, 0.12), smoothstep(1.05, 1.5, by)); glow = 1.0; }
                } else {
                  if (by < 1.0) c = by > 0.95 ? float3(0.85, 0.84, 0.80) : float3(0.30, 0.20, 0.13);
                  float2 mq = abs(float2(frac(hp.x / 3.0 + hv) - 0.5, (by - 2.15) / 0.6));
                  if (mq.x < 0.4 && mq.y < 0.5) c = mq.y > 0.42 ? ((float3)(0.1)) : float3(0.12, 0.10, 0.09) + 0.55 * step(0.6, frac(by * 8.0)) * step(0.4, wh(floor(by * 8.0) + floor(hp.x / 3.0 + hv) * 2.1));
                }
              } else if (trade > 5.5) {
                if (by < 1.05) c = by > 0.98 ? dinerK : float3(0.78, 0.79, 0.80) * (0.88 + 0.12 * step(0.5, frac(by / 0.12)));
                else if (by < 1.5) {
                  c = float3(0.72, 0.73, 0.75) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.7)));
                  if (abs(hp.x - (hv - 0.5) * 2.5) < 0.8 && by > 1.1) {
                    c = float3(0.80, 0.86, 0.88);
                    if (abs(frac(by / 0.18) - 0.5) < 0.3 && by < 1.45) c = lerp(float3(0.85, 0.62, 0.34), float3(0.92, 0.85, 0.70), step(0.5, wh(floor(hp.x / 0.3) + floor(by / 0.18) * 1.7)));
                  }
                } else if (by > 1.9 && by < 2.5) c = ((float3)(0.10)) + 0.75 * step(0.55, frac(by * 7.0)) * step(0.35, wh(floor(hp.x / 0.35) * 1.3 + floor(by * 7.0) * 2.7));
                if (by > 2.58 && by < 2.66) c = dinerK;
              } else if (trade > 4.5) {
                if (by < 1.05) c = by > 0.98 ? float3(0.88, 0.87, 0.84) : brandK * (0.85 + 0.15 * step(0.5, frac(hp.x / 1.2)));
                else if (by < 1.9) {
                  float rk = frac((by - 1.05) / 0.28), di = floor(hp.x / 0.17), dl = floor((by - 1.05) / 0.28);
                  float2 dq = float2(frac(hp.x / 0.17) - 0.5, rk - 0.55);
                  c = rk < 0.1 ? ((float3)(0.80)) : float3(0.92, 0.90, 0.86);
                  if (length(dq * float2(1.0, 1.6)) < 0.36) {
                    float k = wh(di * 1.7 + dl * 3.1 + sd);
                    c = k < 0.3 ? float3(0.72, 0.48, 0.24) : k < 0.5 ? float3(0.95, 0.62, 0.72) : k < 0.7 ? float3(0.32, 0.18, 0.10) : k < 0.85 ? float3(0.95, 0.92, 0.85) : float3(0.85, 0.66, 0.36);
                  }
                } else if (by < 2.7) {
                  float mi = floor(hp.x / 1.4 + hv);
                  float2 mq = abs(float2(frac(hp.x / 1.4 + hv) - 0.5, (by - 2.3) / 0.75));
                  if (mq.x < 0.45 && mq.y < 0.5) {
                    c = mq.y > 0.42 || mq.x > 0.42 ? brandK * 0.5 : lerp(float3(0.97, 0.95, 0.90), wbright(wh(mi * 2.3 + floor(by / 0.2) + sd)), step(0.4, frac(by / 0.2)) * 0.6);
                    glow = 1.0;
                  }
                }
              } else if (trade > 3.5 && hv2 < 0.35) {
                if (by < 0.95) c = by > 0.9 ? float3(0.30, 0.20, 0.12) : float3(0.36, 0.23, 0.14);
                else {
                  float2 pq = abs(float2(frac(hp.x / 1.8 + hv) - 0.5, (by - 1.6) / 1.8));
                  if (pq.x < 0.22 && pq.y < 0.16) c = (pq.x > 0.19 || pq.y > 0.14) ? float3(0.62, 0.50, 0.25) : lerp(float3(0.50, 0.42, 0.30), float3(0.30, 0.40, 0.45), wh(floor(hp.x / 1.8 + hv) + sd));
                }
              } else if (trade > 3.5) {
                if (by < 1.1) c = by > 1.04 ? float3(0.30, 0.20, 0.12) : float3(0.36, 0.23, 0.14) * (0.9 + 0.1 * step(0.5, frac(hp.x / 0.5)));
                else if (by > 1.4 && by < 2.3 && abs(hp.x - (hv - 0.5) * 2.0) < 2.2) {
                  float sv = frac((by - 1.4) / 0.3), bi = floor(hp.x / 0.11);
                  c = sv < 0.12 ? float3(0.32, 0.22, 0.14) : abs(frac(hp.x / 0.11) - 0.5) < 0.3 && sv < 0.8 ? lerp(float3(0.20, 0.42, 0.22), float3(0.62, 0.38, 0.14), step(0.5, wh(bi * 1.3 + floor(by / 0.3)))) : wallC * 0.6;
                }
              } else if (trade > 2.5) {
                float mi = floor(hp.x / 1.6 + hv);
                float2 mq = abs(float2(frac(hp.x / 1.6 + hv) - 0.5, (by - 2.2) / 0.7));
                if (mq.x < 0.44 && mq.y < 0.5) {
                  c = mq.y > 0.42 || mq.x > 0.41 ? ((float3)(0.12)) : lerp(float3(0.95, 0.93, 0.86), wbright(wh(mi * 2.3 + floor(by / 0.23) * 1.1 + sd)), step(0.35, frac(by / 0.23)) * 0.75);
                  glow = 1.0;
                } else if (by > 1.15 && by < 1.8) c = float3(0.70, 0.72, 0.74) * (0.85 + 0.15 * step(0.5, frac(hp.x / 0.9)));
                if (by < 1.05) c = by > 0.98 ? float3(0.86, 0.85, 0.80) : wallC * 0.72;
              } else if (trade > 1.5) {
                float2 mq = abs(float2(frac(hp.x / 3.2 + hv) - 0.5, (by - 2.05) / 0.85));
                if (mq.x < 0.36 && mq.y < 0.5) c = float3(0.09, 0.10, 0.09) + 0.5 * step(0.55, frac(by * 9.0)) * step(mq.x, 0.28) * step(0.45, wh(floor(by * 9.0) * 1.7 + floor(hp.x / 3.2 + hv) * 3.1));
                if (by < 1.05) c = by > 1.0 ? float3(0.78, 0.75, 0.68) : float3(0.36, 0.24, 0.16);
              } else if (by < 2.1) {
                c = frac(by / 0.42) < 0.12 ? ((float3)(0.80)) : lerp(wbright(wh(floor(by / 0.42) * 7.3 + floor(hp.x / 0.24) * 1.7 + floor(bv * 31.0))), ((float3)(0.75)), 0.3);
              } else if (by < 2.5) c = wbright(hv) * 0.9;
            } else if (ku < 2.5 && jpo > 0.5) {
              float wb = hp.x - (hv - 0.5) * hw, cb = frac(hp.x / 0.9) - 0.5;
              if (abs(wb) < 1.0 && by > 0.9 && by < 2.0) c = abs(wb) > 0.96 || by < 0.94 || by > 1.96 ? ((float3)(0.62)) : ((float3)(0.97)) - 0.5 * step(0.8, wh(floor(hp.x / 0.07) * 1.1 + floor(by / 0.06) * 2.3)) * step(by, 1.8) * step(abs(wb), 0.85);
              else if (by < 1.8 && abs(wb) > 1.2) {
                c = float3(0.70, 0.72, 0.72);
                if (by > 0.95 && by < 1.72 && abs(cb) < 0.46) c = lerp(float3(0.55, 0.60, 0.62), wbright(wh(floor(hp.x / 0.06) * 1.3)) * 0.75, step(0.15, frac(hp.x / 0.06)) * step(by, 1.34));
                if (abs(cb) > 0.485 || abs(by - 0.92) < 0.02) c = ((float3)(0.45));
                if (abs(cb - 0.4) < 0.015 && abs(by - 0.6) < 0.08) c = ((float3)(0.3));
              }
            } else if (ku < 2.5 && realtor > 0.5) {
              float2 pc = float2(frac(hp.x / 0.62 + hv) - 0.5, frac((by - 1.0) / 0.5) - 0.5);
              float pk = wh(floor(hp.x / 0.62 + hv) * 2.3 + floor((by - 1.0) / 0.5) * 1.7 + sd);
              if (by > 1.0 && by < 2.5 && abs(pc.x) < 0.42 && abs(pc.y) < 0.42) {
                c = ((float3)(0.93));
                if (abs(pc.x) < 0.34 && abs(pc.y) < 0.32) c = pc.y < -0.12 ? float3(0.36, 0.52, 0.30) : abs(pc.x - (pk - 0.5) * 0.2) < 0.18 && pc.y < 0.12 + 0.2 * (0.18 - abs(pc.x - (pk - 0.5) * 0.2)) ? wpal(pk) : float3(0.58, 0.72, 0.86);
              }
            } else if (ku < 2.5) {
              c *= 0.86 + 0.14 * step(0.06, abs(frac(hp.x / 2.4 + h1) - 0.5));
              float2 wq = abs(float2(hp.x, by - 1.5));
              if (meet > 0.5 && wq.x < 1.3 && wq.y < 0.6) c = (wq.x > 1.25 || wq.y > 0.55) ? ((float3)(0.5)) : ((float3)(0.93));
            } else if (ku < 3.5) {
              float ux = abs(frac(hp.x / 2.7 + hv) - 0.5) * 2.7, lev = frac(by / 1.5);
              if (by < 6.0) {
                if (ux > 1.29) c = float3(0.18, 0.28, 0.52);
                else if (lev < 0.07) c = float3(0.85, 0.45, 0.12);
                else if (lev < 0.62 && wh(floor(by / 1.5) * 3.1 + floor(hp.x / 0.9 + hv * 7.0) * 1.3) > 0.25) c = lerp(float3(0.62, 0.48, 0.32), float3(0.48, 0.37, 0.26), wh(floor(hp.x / 0.9 + hv * 7.0) + floor(by / 1.5) * 1.3 + sd));
              }
            } else if (ku < 4.5) {
              float2 cq = abs(float2(hp.x - (hv - 0.5), by - 1.55));
              if (cq.x < 1.9 && cq.y < 0.62) c = (cq.x > 1.84 || cq.y > 0.56) ? float3(0.55, 0.42, 0.28) : lerp(float3(0.12, 0.25, 0.19), ((float3)(0.90)), step(0.5, hv) * 0.9);
              else if (by > 0.95 && by < 2.0 && cq.x > 2.1) {
                float2 g = frac(float2(hp.x, by) / 0.42);
                if (g.x > 0.2 && g.y > 0.2) c = lerp(wbright(wh(floor(hp.x / 0.42) * 1.7 + floor(by / 0.42) * 5.1 + sd)), ((float3)(0.9)), 0.3);
              }
            } else {
              float ax = abs(hp.x);
              if (ax < 0.9 && by < 2.6 + sqrt(max(0.0, 0.81 - ax * ax))) c = wallC * 1.14;
              if (ax < 0.75 && by < 0.95) c = float3(0.90, 0.88, 0.82);
            }
            if (com > 0.5) {
              float ex0 = (wh(sd + 29.3) - 0.5) * hw * 1.1, ez = min(yC - yF - 0.3, 2.4);
              float2 eq = float2(hp.x - ex0, by - ez);
              if (abs(eq.x) < 0.2 && abs(eq.y) < 0.1) {
                if (jpT > 0.5) {
                  bool rim = abs(eq.x) > 0.188 || abs(eq.y) > 0.088;
                  c = rim ? ((float3)(0.86)) : float3(0.10, 0.62, 0.32);
                  if (!rim) {
                    float2 f = eq + float2(0.06, 0.0);
                    float fig = min(min(length(f - float2(0.012, 0.052)) - 0.016, wseg(f, float2(-0.01, -0.018), float2(0.008, 0.032)) - 0.009),
                      min(min(wseg(f, float2(-0.01, -0.018), float2(0.02, -0.07)), wseg(f, float2(-0.01, -0.018), float2(-0.045, -0.06))) - 0.008,
                          min(wseg(f, float2(0.006, 0.026), float2(0.04, 0.004)), wseg(f, float2(0.004, 0.024), float2(-0.035, 0.01))) - 0.007));
                    float2 dq = abs(eq - float2(0.105, 0.0));
                    float door = max(dq.x, dq.y * 0.62) < 0.052 && max(dq.x, dq.y * 0.62) > 0.04 ? 1.0 : 0.0;
                    if (fig < 0.0 || door > 0.5) c = ((float3)(0.96));
                  }
                  glow = 1.0;
                } else {
                  bool rim = abs(eq.x) > 0.185 || abs(eq.y) > 0.085;
                  c = rim ? float3(0.90, 0.90, 0.88) : float3(0.95, 0.94, 0.92);
                  float2 q = eq - float2(0.02, 0.0);
                  float L = min(min(min(wseg(q, float2(-0.125, -0.045), float2(-0.125, 0.045)), wseg(q, float2(-0.125, 0.045), float2(-0.085, 0.045))),
                                    min(wseg(q, float2(-0.125, 0.0), float2(-0.092, 0.0)), wseg(q, float2(-0.125, -0.045), float2(-0.085, -0.045)))),
                                min(min(wseg(q, float2(-0.065, -0.045), float2(-0.02, 0.045)), wseg(q, float2(-0.065, 0.045), float2(-0.02, -0.045))),
                                    min(wseg(q, float2(0.005, -0.045), float2(0.005, 0.045)), min(wseg(q, float2(0.03, 0.045), float2(0.085, 0.045)), wseg(q, float2(0.0575, -0.045), float2(0.0575, 0.045))))));
                  if (!rim && L < 0.008) c = wh(sd + 31.7) < 0.75 ? float3(0.95, 0.12, 0.08) : float3(0.10, 0.70, 0.30);
                  glow = max(glow, 0.8);
                }
              }
            }
          } else if (tx <= ty) {
            c = wallC * 0.80;
            if (dado > 0.5 && hp.y - yF < 0.95) c = float3(0.86, 0.85, 0.82) * 0.82;
          } else if (d.y > 0.0) {
            c = float3(0.80, 0.80, 0.77);
            float strip = big * step(abs(frac(hp.z / 2.2 + 0.25) - 0.5), 0.09) * step(abs(frac(hp.x / 1.8 + h3) - 0.5), 0.36);
            strip = max(strip, (1.0 - big) * step(length(float2(hp.x - fx * 0.4, hp.z + D * 0.5)), 0.2));
            c = lerp(c, float3(1.0, 0.98, 0.92), strip);
            glow = strip;
          } else {
            c = lerp(lerp(float3(0.33, 0.21, 0.12), float3(0.28, 0.29, 0.33), step(0.6, h2)), float3(0.34, 0.34, 0.36), big);
            if (big < 0.5 && h2 < 0.6) c *= 0.88 + 0.12 * step(0.5, frac(hp.x / 0.28));
            if (ku < 0.5) {
              if (rm > 1.5 && rm < 2.5) c = lerp(float3(0.70, 0.68, 0.62), float3(0.42, 0.42, 0.42), step(0.5, frac(floor(hp.x / 0.4) * 0.5 + floor(hp.z / 0.4) * 0.5 + 0.25)) * step(0.5, h6));
              else if (h1 > 0.5) {
                float2 rq = abs(float2(hp.x - fx, hp.z + D * 0.5));
                if (rq.x < 1.15 && rq.y < 0.85) c = (rq.x > 1.03 || rq.y > 0.73) ? wbright(h6) * 0.55 : lerp(wbright(h6), float3(0.72, 0.66, 0.56), 0.55);
              }
            } else if (ku < 1.5 && trade > 30.5) {
              float chk = step(0.5, frac(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25));
              float brd = 0.86 + 0.14 * step(0.5, frac(hp.x / 0.16 + 0.37 * floor(hp.z / 1.8)));
              if (ut < 1.5) c = lerp(float3(0.88, 0.87, 0.85), float3(0.76, 0.75, 0.73), chk);
              else if (ut < 2.5 || (ut > 11.5 && ut < 12.5)) c = lerp(float3(0.86, 0.86, 0.84), float3(0.80, 0.80, 0.78), chk);
              else if (ut < 5.5 && ut > 4.5) c = float3(0.70, 0.56, 0.40) * brd;
              else if ((ut > 5.5 && ut < 6.5) || (ut > 13.5 && ut < 14.5)) c = float3(0.34, 0.22, 0.13) * brd;
              else if (ut > 6.5 && ut < 7.5) c = float3(0.58, 0.26, 0.20) * (0.9 + 0.1 * chk);
              else if ((ut > 7.5 && ut < 8.5) || (ut > 9.5 && ut < 10.5)) c = float3(0.42, 0.44, 0.48) * (0.95 + 0.05 * chk);
              else if (ut > 10.5 && ut < 11.5) c = float3(0.72, 0.71, 0.68);
              else if (ut > 12.5 && ut < 13.5) c = lerp(float3(0.95, 0.88, 0.90), float3(0.62, 0.82, 0.78), chk);
              else if (ut > 14.5 && ut < 15.5) c = float3(0.68, 0.36, 0.22) * (0.88 + 0.12 * chk);
              else if (ut > 15.5 && ut < 16.5) c = float3(0.55, 0.10, 0.10) * (0.85 + 0.15 * step(0.85, wh(floor(hp.x * 6.0) + floor(hp.z * 6.0) * 2.1)));
              else if (ut > 16.5 && ut < 17.5) c = lerp(((float3)(0.92)), ((float3)(0.15)), step(0.82, abs(frac(hp.x / 0.12) - 0.5) + abs(frac(hp.z / 0.12) - 0.5)));
              else if (ut > 17.5 && ut < 18.5) { float dm = abs(frac((hp.x + hp.z) / 0.5) - 0.5) + abs(frac((hp.x - hp.z) / 0.5) - 0.5); c = dm < 0.3 ? float3(0.75, 0.55, 0.15) : dm < 0.45 ? float3(0.15, 0.35, 0.55) : float3(0.45, 0.08, 0.14); }
              else if (ut > 18.5 && ut < 19.5) c = float3(0.55, 0.10, 0.12) * (0.9 + 0.1 * step(0.5, frac((hp.x + hp.z) / 0.3)));
              else if (ut > 19.5) c = lerp(float3(0.86, 0.84, 0.80), float3(0.76, 0.73, 0.68), step(0.5, frac(floor(hp.x / 0.6) * 0.5 + floor(hp.z / 0.6) * 0.5 + 0.25)));
              else c = float3(0.72, 0.72, 0.70) * (0.92 + 0.08 * chk);
            } else if (ku < 1.5 && trade > 20.5) {
              float chk = step(0.5, frac(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25));
              if (jt < 1.5) c = lerp(float3(0.90, 0.90, 0.88), float3(0.82, 0.83, 0.82), chk);
              else if (jt > 2.5 && jt < 3.5) c = float3(0.30, 0.21, 0.13) * (0.86 + 0.14 * step(0.5, frac(hp.x / 0.2 + 0.3 * floor(hp.z / 1.8))));
              else if (jt > 3.5 && jt < 4.5) c = lerp(float3(0.62, 0.58, 0.52), float3(0.55, 0.52, 0.47), chk);
              else if (jt > 8.5 && jt < 9.5) { float dm = abs(frac((hp.x + hp.z) / 0.7) - 0.5) + abs(frac((hp.x - hp.z) / 0.7) - 0.5); c = dm < 0.35 ? float3(0.62, 0.48, 0.16) : dm < 0.5 ? float3(0.50, 0.08, 0.12) : float3(0.18, 0.14, 0.38); }
              else if (jt > 9.5) c = float3(0.16, 0.12, 0.22) + 0.10 * step(abs(frac((hp.x + hp.z) / 0.5) - 0.5), 0.06) + 0.10 * step(abs(frac((hp.x - hp.z) / 0.5) - 0.5), 0.06);
              else c = float3(0.54, 0.53, 0.50) * (0.9 + 0.1 * wh(floor(hp.x * 3.0) + floor(hp.z * 3.0) * 1.7));
            } else if (ku < 1.5 && trade > 9.5) c = lerp(float3(0.84, 0.82, 0.77), float3(0.73, 0.71, 0.67), step(0.5, frac(floor(hp.x / 0.5) * 0.5 + floor(hp.z / 0.5) * 0.5 + 0.25)));
            else if (ku < 1.5 && trade > 7.5) c = float3(0.44, 0.30, 0.19) * (0.84 + 0.16 * step(0.5, frac(hp.x / 0.16 + 0.37 * floor(hp.z / 1.8))));
            else if (ku < 1.5 && trade > 6.5) c = lerp(float3(0.62, 0.32, 0.22), float3(0.55, 0.28, 0.20), step(0.5, frac(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25))) * (0.9 + 0.1 * step(0.05, frac(hp.x / 0.3)) * step(0.05, frac(hp.z / 0.3)));
            else if (ku < 1.5 && trade > 5.5) c = lerp(float3(0.88, 0.87, 0.84), float3(0.52, 0.50, 0.49), step(0.5, frac(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25)));
            else if (ku < 1.5 && trade > 4.5) c = float3(0.78, 0.77, 0.74) * (0.9 + 0.1 * step(0.5, frac(floor(hp.x / 0.45) * 0.5 + floor(hp.z / 0.45) * 0.5 + 0.25)));
            else if (ku < 1.5 && trade > 3.5 && hv3 < 0.35) c = lerp(float3(0.38, 0.16, 0.14), float3(0.20, 0.24, 0.30), step(0.5, hv)) * (0.92 + 0.08 * wh(floor(hp.x * 8.0) + floor(hp.z * 8.0) * 3.1));
            else if (ku < 1.5 && trade > 2.5 && trade < 3.5 && hv3 < 0.5) c = float3(0.58, 0.26, 0.20) * (0.9 + 0.1 * step(0.5, frac(floor(hp.x / 0.3) * 0.5 + floor(hp.z / 0.3) * 0.5 + 0.25)));
            else if (ku < 1.5 && trade > 3.5) c = float3(0.40, 0.27, 0.17) * (0.86 + 0.14 * step(0.5, frac(hp.x / 0.18 + 0.3 * floor(hp.z / 2.4))));
            else if (ku < 1.5) c = float3(0.70, 0.69, 0.66) * (0.9 + 0.1 * step(0.5, frac(floor(hp.x / 0.6) * 0.5 + floor(hp.z / 0.6) * 0.5 + 0.25)));
            else if (ku > 2.5 && ku < 3.5) c = lerp(float3(0.44, 0.44, 0.42), float3(0.85, 0.72, 0.15), step(abs(frac(hp.z / 3.0 + 0.3) - 0.5), 0.02));
            else if (ku > 3.5 && ku < 4.5) c = float3(0.60, 0.54, 0.42);
            else if (ku > 4.5) c = abs(hp.x) < 0.6 ? float3(0.48, 0.12, 0.12) : float3(0.30, 0.20, 0.13);
          }
          c *= lerp(1.0, 0.42, clamp(-hp.z / D, 0.0, 1.0));
          c *= 0.78 + 0.22 * smoothstep(0.0, 0.5, min(min(hw - abs(hp.x), hp.y - yF), yC - hp.y));
          if (realtor > 0.5) {
            float td = (-D * 0.5) / d.z;
            if (td < t) {
              float2 q = p + d.xy * td;
              float fy = q.y - yF, sh = 0.72, cell = frac(q.x / 2.2 + h2) - 0.5;
              if (abs(cell) < 0.32 && fy < 0.76) c = (fy > 0.71 ? float3(0.46, 0.33, 0.21) : abs(cell) > 0.29 || fy < 0.06 ? float3(0.24, 0.17, 0.11) : float3(0.32, 0.23, 0.15)) * sh;
              else if (abs(cell + 0.06) < 0.11 && fy > 0.80 && fy < 1.16) c = (fy < 0.84 ? ((float3)(0.2)) : float3(0.07, 0.08, 0.10)) * sh;
              else if (abs(cell - 0.22) < 0.012 && fy > 0.76 && fy < 1.12) c = ((float3)(0.15)) * sh;
              else if (abs(cell - 0.22) < 0.06 && fy > 1.08 && fy < 1.16) { c = float3(0.95, 0.85, 0.6); glow = 1.0; }
              else if (abs(cell + 0.42) < 0.07 && fy > 0.42 && fy < 1.18) c = float3(0.12, 0.12, 0.14) * sh;
            }
          }
          float zf = realtor > 0.5 && gdoor < 0.5 ? -0.3 : -D * (0.42 + 0.22 * h4), tf = zf / d.z;
          if (tf < t) {
            float2 q = p + d.xy * tf;
            float fy = q.y - yF, sh = lerp(1.0, 0.42, -zf / D);
            if (ku > 4.5) {
              if (abs(q.x) > 0.7 && fy < 0.95) c = float3(0.30, 0.19, 0.11) * sh * (0.8 + 0.2 * step(fy, 0.82));
              if (abs(abs(q.x) - 1.7) < 0.11 && abs(fy - (yC - yF - 1.3)) < 0.17) { c = float3(0.95, 0.82, 0.55); glow = 1.0; }
              else if (abs(abs(q.x) - 1.7) < 0.008 && fy > yC - yF - 1.13) c = ((float3)(0.1)) * sh;
            } else if (ku > 3.5) {
              float cell = frac(q.x / 1.15 + h2) - 0.5;
              if (abs(cell) < 0.33 && fy > 0.60 && fy < 0.66) c = float3(0.72, 0.60, 0.42) * sh;
              else if (abs(abs(cell) - 0.30) < 0.014 && fy < 0.60) c = ((float3)(0.35)) * sh;
              else if (abs(cell) < 0.16 && fy > 0.68 && fy < 0.94) c = lerp(wbright(hv + 0.2), ((float3)(0.3)), 0.25) * sh;
            } else if (ku > 2.5) {
              float cx = frac(q.x / 1.3 + hv), id = floor(q.x / 1.3 + hv);
              float sth = floor(wh(id * 1.9 + sd) * 4.0) * 0.62;
              if (cx > 0.06 && cx < 0.94 && fy < sth) {
                c = lerp(float3(0.62, 0.48, 0.32), float3(0.55, 0.66, 0.74), step(0.7, wh(id * 2.3 + floor(fy / 0.62) + sd))) * sh;
                if (frac(fy / 0.62) < 0.1) c = float3(0.42, 0.32, 0.20) * sh;
              }
            } else if (ku > 1.5 && realtor > 0.5 && gdoor > 0.5) {
            } else if (ku > 1.5 && realtor > 0.5) {
              float nc = max(1.0, floor((S.x - 0.16) / 0.5)), off = glmod(nc, 2.0) > 0.5 ? 0.5 : 0.0;
              float rows = clamp(floor((yC - yF - 1.15) / 0.42), 1.0, 3.0);
              float2 lc = float2(frac(q.x / 0.5 + off) - 0.5, frac((fy - 0.95) / 0.42) - 0.5);
              float lk = wh(floor(q.x / 0.5 + off) * 1.9 + floor((fy - 0.95) / 0.42) * 2.9 + sd);
              if (abs(q.x) > nc * 0.25) lc.x = 1.0;
              if (fy > 0.95 && fy < 0.95 + rows * 0.42 - 0.05 && abs(lc.x) < 0.36 && abs(lc.y) < 0.4) {
                c = float3(0.95, 0.95, 0.93);
                if (lc.y > -0.02 && abs(lc.x) < 0.3 && lc.y < 0.34) c = lc.y < 0.1 ? wpal(lk) * (abs(lc.x - 0.05) < 0.07 && lc.y < 0.07 ? 0.4 : 1.0) : float3(0.58, 0.72, 0.86);
                else if (lc.y < -0.08 && abs(lc.x) < 0.28 && frac(lc.y / 0.07) < 0.4) c = ((float3)(0.35));
                if (lc.y > 0.36) c = lerp(float3(0.12, 0.19, 0.31), float3(0.62, 0.15, 0.13), step(0.5, hv));
              } else if (abs(lc.x) < 0.006 && fy > 0.95) c = ((float3)(0.6));
            } else if (ku > 1.5) {
              float cell = frac(q.x / 2.3 + h2) - 0.5;
              if (jpo > 0.5 && meet < 0.5) {
                if (abs(cell) < 0.47 && fy > 0.69 && fy < 0.74) c = float3(0.80, 0.80, 0.78) * sh;
                else if (abs(abs(cell) - 0.45) < 0.015 && fy < 0.69) c = ((float3)(0.5)) * sh;
                if (abs(abs(cell) - 0.36) < 0.06 && fy > 0.42 && fy < 0.95 && (fy < 0.69 || fy > 0.74)) c = float3(0.16, 0.18, 0.24) * sh;
                if (abs(abs(cell) - 0.2) < 0.09 && fy > 0.76 && fy < 1.08) c = (fy < 0.8 ? ((float3)(0.25)) : float3(0.06, 0.07, 0.09)) * sh;
                if (abs(cell) < 0.05 && fy > 0.74 && fy < 0.98) c = wbright(wh(floor(q.x / 0.03) * 1.7)) * 0.75 * sh;
              } else if (meet > 0.5) {
                if (abs(q.x) < 1.4 && fy > 0.70 && fy < 0.77) c = float3(0.26, 0.20, 0.15) * sh;
                else if (abs(q.x) < 1.5 && abs(frac(q.x / 0.7) - 0.5) < 0.2 && fy > 0.45 && fy < 1.05) c = float3(0.13, 0.13, 0.15) * sh;
              } else {
                if (hv > 0.5 && abs(cell) < 0.47 && fy < 1.38) c = (fy > 1.34 ? float3(0.40, 0.42, 0.45) : lerp(float3(0.56, 0.59, 0.63), float3(0.62, 0.58, 0.50), step(0.75, hv))) * sh;
                if (abs(cell) < 0.30 && fy < 0.76) c = float3(0.30, 0.25, 0.20) * sh;
                else if (abs(cell + 0.08) < 0.10 && fy > 0.82 && fy < 1.22) c = float3(0.07, 0.08, 0.10) * sh;
                else if (abs(cell - 0.40) < 0.05 && fy < 1.25 && hv <= 0.5) c = float3(0.13, 0.13, 0.15) * sh;
              }
            } else if (ku > 0.5) {
              float cell = frac(q.x / 2.6 + hv) - 0.5;
              if (trade > 30.5) {
                float uw = hw * 0.85, uc = frac(q.x / 1.0 + h2) - 0.5, tc = frac(q.x / 1.8 + h2) - 0.5;
                if (ut < 1.5) {
                  if (abs(uc) < 0.03 && fy < 0.45) c = ((float3)(0.6)) * sh;
                  if (abs(uc) < 0.18 && fy > 0.0 && fy < 0.03) c = ((float3)(0.5)) * sh;
                  if (abs(uc) < 0.22 && fy > 0.45 && fy < 0.58) c = ((float3)(0.10)) * sh;
                  if (abs(uc) < 0.2 && fy > 0.58 && fy < 1.15) c = ((float3)(0.12)) * sh;
                  if (abs(abs(uc) - 0.24) < 0.03 && fy > 0.5 && fy < 0.72) c = ((float3)(0.15)) * sh;
                } else if (ut < 2.5) {
                  if (abs(tc) < 0.3 && fy > 0.72 && fy < 0.76) c = ((float3)(0.92)) * sh;
                  else if (abs(abs(tc) - 0.27) < 0.02 && fy < 0.72) c = ((float3)(0.85)) * sh;
                  if (abs(tc - 0.2) < 0.012 && fy > 0.76 && fy < 1.15) c = ((float3)(0.3)) * sh;
                  if (abs(tc - 0.12) < 0.08 && fy > 1.12 && fy < 1.17) { c = float3(1.0, 0.97, 0.88); glow = 1.0; }
                  if (abs(abs(tc) - 0.42) < 0.06 && fy < 0.9 && (fy < 0.42 || fy > 0.47)) c = float3(0.2, 0.2, 0.22) * sh;
                } else if (ut < 3.5) {
                  if (abs(q.x) < uw * 0.7 && fy < 1.0) c = (fy > 0.96 ? float3(0.80, 0.76, 0.68) : float3(0.35, 0.37, 0.42)) * sh;
                  if (abs(q.x - 0.3) < 0.15 && fy > 1.0 && fy < 1.2) c = ((float3)(0.15)) * sh;
                } else if (ut < 4.5) {
                  if (abs(cell) < 0.32 && fy < 1.5) { float bq = frac(q.x / 0.09) - 0.5, bk = wh(floor(q.x / 0.09) + floor(fy / 0.5) * 5.0); c = (frac(fy / 0.5) < 0.08 ? ((float3)(0.6)) : abs(bq) < 0.3 ? (bk < 0.4 ? float3(0.45, 0.22, 0.06) : bk < 0.7 ? float3(0.12, 0.25, 0.12) : ((float3)(0.85))) : ((float3)(0.5))) * sh; }
                  else if (abs(cell - 0.4) < 0.07 && fy < 0.75) c = lerp(float3(0.65, 0.5, 0.32), float3(0.4, 0.3, 0.2), step(0.9, frac(fy / 0.25))) * sh;
                } else if (ut < 5.5) {
                  if (abs(tc) < 0.36 && fy > 0.86 && fy < 0.92) c = float3(0.92, 0.90, 0.86) * sh;
                  else if (abs(tc) < 0.33 && fy < 0.86) c = float3(0.80, 0.74, 0.64) * sh;
                  if (abs(tc) < 0.33 && fy > 0.92 && fy < 0.97 && abs(frac(q.x / 0.12) - 0.5) < 0.25) { c = float3(0.05, 0.06, 0.08); glow = 0.3; }
                } else if (ut < 6.5) {
                  if (abs(tc) < 0.35 && fy < 0.75) { float sp = floor(q.x / 0.03); c = (frac(fy / 0.37) < 0.1 || fy > 0.72 ? float3(0.36, 0.25, 0.16) : lerp(wbright(wh(sp * 1.9 + floor(fy / 0.37))), float3(0.3, 0.25, 0.2), 0.45)) * sh; }
                  if (abs(tc) < 0.3 && fy > 0.75 && fy < 0.75 + 0.12 * wh(floor(q.x / 0.25))) c = wbright(wh(floor(q.x / 0.25) * 3.0 + floor(fy / 0.03))) * 0.7 * sh;
                } else if (ut < 7.5 || (ut > 14.5 && ut < 15.5)) {
                  float3 tk = ut > 14.5 ? wbright(wh(floor(q.x / 1.8 + h2) * 2.1)) * 0.9 : float3(0.7, 0.68, 0.64);
                  if (abs(tc) < 0.2 && fy > 0.71 && fy < 0.76) c = tk * sh;
                  else if (abs(tc) < 0.02 && fy < 0.71) c = ((float3)(0.2)) * sh;
                  else if (abs(abs(tc) - 0.3) < 0.06 && fy > 0.42 && fy < 0.47) c = (ut > 14.5 ? wbright(wh(floor(q.x / 0.6) * 1.7)) : ((float3)(0.25))) * sh;
                  else if (abs(abs(tc) - 0.35) < 0.015 && fy < 0.9) c = ((float3)(0.25)) * sh;
                } else if (ut < 8.5) {
                  if (abs(tc) < 0.3 && fy > 0.71 && fy < 0.76) c = float3(0.35, 0.28, 0.2) * sh;
                  else if (abs(abs(tc) - 0.28) < 0.02 && fy < 0.71) c = ((float3)(0.3)) * sh;
                  if (abs(tc + 0.1) < 0.1 && fy > 0.78 && fy < 1.1) c = ((float3)(0.06)) * sh;
                  if (abs(tc - 0.4) < 0.07 && fy > 0.42 && fy < 1.0) c = ((float3)(0.15)) * sh;
                } else if (ut < 9.5) {
                  if (abs(tc) < 0.2 && fy < 1.6) c = (fy < 0.1 ? ((float3)(0.3)) : lerp(wbright(wh(floor(q.x / 0.1) + floor(fy / 0.16) * 3.0)), ((float3)(0.95)), 0.5)) * sh;
                } else if (ut < 10.5) {
                  float bc = frac(q.x / 2.4 + h2) - 0.5;
                  if (abs(bc) < 0.4 && fy < 0.28) c = float3(0.3, 0.32, 0.38) * sh;
                  else if (abs(bc) < 0.4 && fy < 0.55) c = lerp(((float3)(0.95)), wbright(hv2), 0.15 + 0.2 * step(0.5, frac(q.x / 0.25))) * sh;
                  if (abs(bc) < 0.32 && fy > 0.55 && fy < 0.66 && abs(frac(bc * 2.0 + 0.5) - 0.5) < 0.42) c = ((float3)(0.98)) * sh;
                } else if (ut < 11.5) {
                  if (abs(cell) < 0.12 && fy < 0.95) c = ((float3)(0.96)) * sh;
                  if (abs(cell) < 0.06 + 0.04 * sin(fy * 20.0) && fy > 0.95 && fy < 1.35) c = float3(0.35, 0.3, 0.25) * sh;
                } else if (ut < 12.5) {
                  if (abs(q.x) < uw && fy < 0.95) { c = fy < 0.45 ? float3(0.75, 0.77, 0.78) * sh : float3(0.92, 0.95, 0.97) * sh; float fq = frac(q.x / 0.3) - 0.5; if (fy > 0.55 && fy < 0.85 && length(float2(fq * 0.3, (fy - 0.7) * 0.6)) < 0.08) c = (wh(floor(q.x / 0.3)) < 0.5 ? float3(0.85, 0.45, 0.40) : float3(0.70, 0.74, 0.78)) * sh; if (fy > 0.92) c = float3(0.8, 0.86, 0.88) * sh; }
                } else if (ut < 13.5) {
                  if (abs(q.x) < uw * 0.8 && fy < 1.2) { c = fy < 0.8 ? float3(0.92, 0.90, 0.88) * sh : float3(0.85, 0.92, 0.95); if (fy > 0.82 && fy < 1.0 && abs(frac(q.x / 0.22) - 0.5) < 0.42) c = lerp(float3(0.95, 0.85, 0.75), wbright(wh(floor(q.x / 0.22) * 1.3)), 0.45) * sh; }
                } else if (ut < 14.5) {
                  if (hv3 < 0.6) {
                    float sc = frac(q.x / 0.6 + h2) - 0.5;
                    if (abs(q.x) < uw && fy < 1.07) c = (fy > 1.02 ? float3(0.42, 0.26, 0.12) : float3(0.22, 0.14, 0.08) * (0.9 + 0.1 * step(0.5, frac(q.x / 0.4)))) * sh;
                    if (abs(q.x) < uw && abs(fy - 0.2) < 0.015) c = float3(0.8, 0.65, 0.3) * sh;
                    if (abs(q.x) < uw && abs(sc) < 0.15 && fy > 0.7 && fy < 0.76) c = ((float3)(0.15)) * sh;
                    else if (abs(q.x) < uw && abs(sc) < 0.015 && fy < 0.7) c = ((float3)(0.3)) * sh;
                  } else {
                    if (abs(q.x) < 1.2 && fy > 0.72 && fy < 0.82) c = (fy > 0.8 ? float3(0.1, 0.45, 0.22) : float3(0.30, 0.18, 0.10)) * sh;
                    else if (abs(abs(q.x) - 1.1) < 0.06 && fy < 0.72) c = float3(0.30, 0.18, 0.10) * sh;
                    if (abs(q.x) < 0.5 && fy > 1.55 && fy < 1.65) { c = float3(0.2, 0.5, 0.3); glow = 0.6; }
                  }
                } else if (ut < 16.5) {
                  float rc = frac(q.x / 2.2 + h2) - 0.5;
                  if (abs(rc) < 0.32 && fy > 0.45 && fy < 0.77) c = float3(0.95, 0.94, 0.90) * sh * (fy > 0.74 ? 1.0 : 0.9);
                  else if (abs(abs(rc) - 0.38) < 0.05 && fy < 0.95 && (fy < 0.44 || fy > 0.48)) c = float3(0.65, 0.12, 0.10) * sh;
                  if (abs(rc) < 0.12 && fy > 0.77 && fy < 0.8) c = float3(0.8, 0.62, 0.2) * sh;
                } else if (ut < 17.5) {
                  float sc = frac(q.x / 0.6 + h2) - 0.5;
                  if (abs(q.x) < uw && fy < 1.02) c = (fy > 0.97 ? float3(0.90, 0.90, 0.88) : float3(0.30, 0.22, 0.14)) * sh;
                  if (abs(q.x) < uw && abs(sc) < 0.15 && fy > 0.68 && fy < 0.74) c = ((float3)(0.2)) * sh;
                  else if (abs(q.x) < uw && abs(sc) < 0.015 && fy < 0.68) c = ((float3)(0.6)) * sh;
                  if (abs(q.x) < uw && fy > 1.02 && fy < 1.07 && abs(frac(q.x / 0.08) - 0.5) < 0.35) c = lerp(((float3)(0.95)), float3(0.6, 0.58, 0.55), step(1.05, fy)) * sh;
                } else if (ut < 18.5) {
                  float mc = frac(q.x / 0.62) - 0.5;
                  if (hv3 < 0.6) {
                    if (abs(q.x) < uw && fy > 0.6 && fy < 1.8) { if (abs(mc) > 0.44) c = float3(0.72, 0.62, 0.40) * sh; else { c = fy > 1.35 ? pow(wbright(wh(floor(q.x / 0.62) * 2.3)), ((float3)(2.0))) * 1.3 : fy > 0.95 ? float3(0.08, 0.10, 0.2) + 0.5 * step(0.5, frac(fy * 6.0 + q.x * 3.0)) : float3(0.75, 0.7, 0.55) * sh; glow = step(0.95, fy); } }
                    else if (abs(q.x) < uw && abs(mc) < 0.16 && fy > 0.55 && fy < 0.62) c = float3(0.55, 0.1, 0.15) * sh;
                  } else {
                    if (abs(q.x) < 1.3 && fy > 0.74 && fy < 0.82) c = (fy > 0.79 ? float3(0.08, 0.40, 0.22) : float3(0.32, 0.2, 0.1)) * sh;
                    else if (abs(q.x) < 1.2 && fy < 0.74 && abs(frac(q.x / 0.6) - 0.5) < 0.1) c = float3(0.45, 0.1, 0.12) * sh;
                  }
                } else if (ut < 19.5) {
                  float pc2 = frac(q.x / 1.2 + h2) - 0.5;
                  if (abs(pc2) < 0.02 && fy < 0.95) c = float3(0.85, 0.68, 0.3) * sh;
                  if (abs(fy - (0.82 - 0.12 * (1.0 - pow(abs(pc2) * 2.0, 2.0)))) < 0.02) c = float3(0.6, 0.08, 0.1) * sh;
                } else {
                  if (abs(tc) < 0.2 && fy > 0.38 && fy < 0.44) c = float3(0.3, 0.2, 0.12) * sh;
                  else if (abs(abs(tc) - 0.34) < 0.1 && fy < 0.85) c = (fy < 0.45 ? float3(0.62, 0.50, 0.32) : float3(0.55, 0.42, 0.26)) * sh;
                  if (abs(cell - 0.42) < 0.06 && fy < 0.35) c = float3(0.55, 0.42, 0.3) * sh;
                  if (abs(cell - 0.42) < 0.2 * smoothstep(1.7, 0.6, fy) && fy > 0.35 && fy < 1.7 && step(0.4, frac((cell - 0.42) * 30.0 + fy * 6.0)) > 0.5) c = float3(0.2, 0.42, 0.2) * sh;
                }
              } else if (trade > 20.5) {
                float jw = hw * 0.85;
                if (jt < 1.5) {
                  float gc = frac(q.x / 1.8 + hv) - 0.5;
                  if (abs(gc) < 0.42 && fy < 1.35) {
                    float sl = frac(fy / 0.3);
                    c = (sl < 0.1 || abs(gc) > 0.41 ? ((float3)(0.86)) : lerp(wbright(wh(floor(fy / 0.3) * 5.1 + floor(q.x / 0.12) * 1.3 + floor(bv * 31.0))), ((float3)(0.85)), 0.2)) * sh;
                    if (sl > 0.1 && sl < 0.17) c = float3(0.96, 0.88, 0.25) * sh;
                  }
                } else if (jt < 2.5 || (jt < 3.5 && hv3 < 0.55)) {
                  float sc = frac(q.x / 0.6 + h2) - 0.5, rmn = step(jt, 2.5);
                  if (abs(q.x) < jw && fy < 1.02) c = (fy > 0.97 ? lerp(float3(0.42, 0.28, 0.16), float3(0.74, 0.58, 0.38), rmn) : float3(0.30, 0.19, 0.11) * (0.9 + 0.1 * step(0.5, frac(q.x / 0.3)))) * sh;
                  if (abs(q.x) < jw && abs(sc) < 0.16 && fy > 0.6 && fy < 0.67) c = lerp(float3(0.40, 0.26, 0.15), float3(0.75, 0.14, 0.12), rmn) * sh;
                  else if (abs(q.x) < jw && abs(sc) < 0.02 && fy < 0.6) c = lerp(float3(0.30, 0.20, 0.12), ((float3)(0.70)), rmn) * sh;
                  if (abs(q.x) < jw && abs(sc) < 0.08 && fy > 1.02 && fy < 1.09) c = lerp(((float3)(0.12)), float3(0.82, 0.20, 0.14), step(1.07, fy)) * sh;
                  if (rmn > 0.5 && abs(q.x) < jw && abs(sc) < 0.07 && fy > 1.09 && fy < 1.32) c = lerp(c, ((float3)(0.96)), 0.3 * (1.32 - fy) / 0.23);
                } else if (jt < 3.5) {
                  float tc = frac(q.x / 1.8 + h2) - 0.5;
                  if (abs(q.x) < jw && fy < 0.40) c = (fy > 0.36 ? float3(0.70, 0.68, 0.46) : float3(0.32, 0.22, 0.13)) * sh;
                  if (abs(q.x) < jw && abs(tc) < 0.26 && fy > 0.40 && fy < 0.75) { if (fy > 0.71) c = float3(0.30, 0.18, 0.10) * sh; else if (abs(abs(tc) - 0.23) < 0.03) c = float3(0.22, 0.13, 0.08) * sh; }
                  if (abs(q.x) < jw && abs(abs(tc) - 0.4) < 0.08 && fy > 0.40 && fy < 0.47) c = wbright(hv2 + 0.4) * 0.6 * sh;
                } else if (jt < 4.5) {
                  float tc = frac(q.x / 1.7 + h2) - 0.5;
                  if (abs(tc) < 0.22 && fy > 0.68 && fy < 0.74) c = float3(0.55, 0.38, 0.22) * sh;
                  else if (abs(abs(tc) - 0.19) < 0.02 && fy < 0.68) c = float3(0.30, 0.20, 0.12) * sh;
                  else if (abs(abs(tc) - 0.35) < 0.08 && fy > 0.42 && fy < 0.47) c = float3(0.62, 0.14, 0.10) * sh;
                  else if (abs(abs(tc) - 0.35) < 0.015 && fy < 0.42) c = ((float3)(0.6)) * sh;
                  if (abs(tc - 0.08) < 0.04 && fy > 0.74 && fy < 0.84) c = lerp(float3(0.85, 0.20, 0.12), ((float3)(0.20)), step(0.5, frac(q.x / 0.02))) * sh;
                } else if (jt < 5.5 || (jt > 7.5 && jt < 8.5)) {
                  if (abs(q.x) < jw && fy < 0.95) {
                    c = fy < 0.35 ? float3(0.42, 0.30, 0.18) * sh : lerp(c, float3(0.75, 0.85, 0.88), 0.25);
                    float tr = frac((fy - 0.35) / 0.3);
                    if (fy > 0.35 && fy < 0.92 && tr < 0.38) {
                      float ix = frac(q.x / 0.14) - 0.5;
                      float3 ik = jt > 7.5 ? float3(0.80, 0.52, 0.22) : hv2 < 0.33 ? float3(0.78, 0.58, 0.32) : hv2 < 0.66 ? float3(0.95, 0.94, 0.90) : float3(0.90, 0.58, 0.62);
                      c = length(float2(ix * 0.14, (tr - 0.19) * 0.3)) < 0.05 ? ik * sh : float3(0.84, 0.82, 0.78) * sh;
                      if (jt > 7.5) glow = 0.6;
                    }
                    if (fy > 0.92) c = float3(0.80, 0.85, 0.85) * sh;
                  }
                } else if (jt < 6.5) {
                  float kc = frac(q.x / 0.45) - 0.5;
                  if (abs(q.x) < jw && fy < 0.62) c = (abs(kc) > 0.46 || frac(fy / 0.31) < 0.08 ? ((float3)(0.2)) : step(0.5, wh(floor(q.x / 0.45) * 1.7 + floor(fy / 0.31))) > 0.5 ? float3(0.90, 0.72, 0.12) : float3(0.75, 0.14, 0.12)) * sh;
                  else if (abs(cell) < 0.3 && fy < 1.5) { float bq = frac(q.x / 0.11) - 0.5; c = (frac(fy / 0.5) < 0.08 ? float3(0.32, 0.22, 0.12) : abs(bq) < 0.3 ? (wh(floor(q.x / 0.11) + floor(fy / 0.5) * 5.0) < 0.6 ? float3(0.10, 0.22, 0.12) : ((float3)(0.85))) : float3(0.18, 0.12, 0.08)) * sh; }
                } else if (jt < 7.5) {
                  if (abs(q.x) < jw && fy < 1.05) {
                    float st = floor(fy / 0.35), bx = floor(q.x / 0.42) + st * 7.0, sf = frac(fy / 0.35), bxf = frac(q.x / 0.42) - 0.5;
                    c = (sf < 0.25 ? float3(0.62, 0.48, 0.30) : jveg(wh(bx * 1.7 + sd)) * (0.75 + 0.25 * wh(floor(q.x / 0.05) + floor(fy / 0.05) * 3.0))) * sh;
                    if (abs(bxf) > 0.47) c = float3(0.40, 0.30, 0.20) * sh;
                    if (sf > 0.78 && abs(bxf - 0.2) < 0.09) c = lerp(((float3)(0.97)), float3(0.85, 0.10, 0.10), step(0.6, wh(floor(fy * 60.0) + bx))) * sh;
                  }
                } else if (jt < 9.5) {
                  float mc = frac(q.x / 0.56) - 0.5;
                  if (abs(q.x) < jw && fy > 0.72 && fy < 1.95) {
                    if (abs(mc) > 0.45) c = float3(0.80, 0.74, 0.60) * sh;
                    else {
                      c = pow(wbright(wh(floor(q.x / 0.56) * 2.9 + floor(fy / 0.1) * 0.6)), ((float3)(2.2))) * 1.25;
                      if (length(float2(mc * 0.56, fy - 1.4)) < 0.17) c = float3(0.95, 0.90, 0.62);
                      if (fy < 0.9) c = float3(0.82, 0.80, 0.72) * sh;
                      glow = 1.0;
                    }
                  } else if (abs(q.x) < jw && abs(mc) < 0.17 && fy > 0.55 && fy < 0.62) c = float3(0.70, 0.10, 0.15) * sh;
                  else if (abs(q.x) < jw && abs(mc) < 0.02 && fy < 0.55) c = ((float3)(0.6)) * sh;
                } else {
                  float3 sk = hv2 < 0.5 ? float3(0.50, 0.10, 0.16) : float3(0.26, 0.16, 0.42);
                  if (abs(q.x) < min(jw, 1.6) && fy < 0.85) c = (fy < 0.45 ? sk : sk * 0.75) * sh;
                  if (abs(q.x) < min(jw, 1.6) * 0.6 && fy > 0.38 && fy < 0.44) c = float3(0.30, 0.34, 0.38) * sh;
                }
              } else if (trade < 0.5) {
                if (abs(cell) < 0.36 && fy < 1.55) c = (frac(fy / 0.38) < 0.13 || abs(cell) > 0.345 ? ((float3)(0.82)) : lerp(wbright(wh(floor(fy / 0.38) * 5.1 + floor(q.x / 0.2) * 1.3 + floor(bv * 31.0))), ((float3)(0.7)), 0.25)) * sh;
              } else if (trade < 1.5) {
                if (abs(cell) < 0.36) {
                  if (fy > 1.46 && fy < 1.5) c = ((float3)(0.75)) * sh;
                  else if (abs(abs(cell) - 0.35) < 0.012 && fy < 1.5) c = ((float3)(0.6)) * sh;
                  else if (fy > 0.50 + 0.3 * wh(floor(q.x / 0.12) * 1.9) && fy < 1.44) c = lerp(wbright(wh(floor(q.x / 0.12) * 2.7 + floor(bv * 31.0))), ((float3)(0.35)), 0.35) * sh;
                }
              } else if (trade > 9.5) {
                float tc = frac(q.x / 2.4 + h2) - 0.5;
                if (abs(tc) < 0.32 && fy > 1.0 && fy < 1.06) c = float3(0.40, 0.26, 0.15) * sh;
                else if (abs(tc) < 0.08 && fy < 1.0) c = float3(0.34, 0.22, 0.13) * sh;
                else if (abs(abs(tc) - 0.45) < 0.025 && fy < 0.95) c = float3(0.78, 0.62, 0.30) * sh;
                else if (abs(tc) > 0.45 && abs(fy - 0.86 + 0.08 * cos((abs(tc) - 0.45) * 60.0)) < 0.025) c = float3(0.55, 0.12, 0.12) * sh;
              } else if (trade > 8.5) {
                if (abs(cell) < 0.36 && fy < 1.55) {
                  float k = wh(floor(fy / 0.38) * 5.1 + floor(q.x / 0.22) * 1.3 + floor(bv * 31.0));
                  c = (frac(fy / 0.38) < 0.13 || abs(cell) > 0.345 ? ((float3)(0.78)) : k < 0.3 ? float3(0.15, 0.22, 0.40) : k < 0.5 ? float3(0.92, 0.75, 0.15) : k < 0.7 ? float3(0.92, 0.42, 0.12) : k < 0.85 ? ((float3)(0.90)) : float3(0.75, 0.15, 0.12)) * sh;
                } else if (abs(abs(cell) - 0.42) < 0.02 && fy < 2.2) c = float3(0.70, 0.55, 0.34) * sh;
              } else if (trade > 7.5) {
                float pc = frac(q.x / 1.5 + h2) - 0.5, pi2 = floor(q.x / 1.5 + h2), pk = wh(pi2 * 3.7 + sd);
                float ph = pk < 0.4 ? 0.85 : pk < 0.7 ? 1.7 : 0.48;
                float3 wood = lerp(float3(0.24, 0.14, 0.08), float3(0.36, 0.22, 0.11), wh(pk * 4.1));
                if (abs(pc) < 0.34 && fy < ph) c = wood * (frac(fy / (ph > 1.0 ? 0.42 : 0.24)) < 0.07 ? 0.6 : 1.0) * sh;
                else if (pk < 0.4 && abs(pc + 0.08) < 0.11 && fy > ph + 0.32 && fy < ph + 0.52) { c = float3(0.98, 0.84, 0.56); glow = 1.0; }
                else if (pk < 0.4 && abs(pc + 0.08) < 0.012 && fy > ph && fy < ph + 0.32) c = float3(0.55, 0.45, 0.25) * sh;
                else if (pk >= 0.7 && abs(abs(pc) - 0.40) < 0.06 && fy < 0.95 && (fy < 0.42 || fy > 0.48)) c = wood * 0.8 * sh;
              } else if (trade > 6.5) {
                float tc = frac(q.x / 1.9 + h2) - 0.5;
                if (abs(tc) < 0.28 && fy > 0.62 && fy < 0.77) c = (fy > 0.73 ? lerp(float3(0.85, 0.15, 0.12), ((float3)(0.95)), step(0.5, frac(floor(q.x / 0.12) * 0.5 + floor(fy / 0.04) * 0.5))) : float3(0.80, 0.14, 0.11)) * sh;
                else if (abs(abs(tc) - 0.39) < 0.05 && fy < 0.95 && (fy < 0.44 || fy > 0.50)) c = float3(0.22, 0.14, 0.09) * sh;
                else if (abs(abs(tc) - 0.39) < 0.08 && fy > 0.42 && fy < 0.48) c = float3(0.28, 0.18, 0.11) * sh;
              } else if (trade > 5.5) {
                if (hv3 < 0.5) {
                  float sc = frac(q.x / 0.62 + h2) - 0.5;
                  if (abs(sc) < 0.17 && fy > 0.68 && fy < 0.78) c = dinerK * sh;
                  else if (abs(sc) < 0.025 && fy < 0.68) c = float3(0.80, 0.81, 0.83) * sh;
                  else if (abs(sc) < 0.12 && fy < 0.04) c = ((float3)(0.75)) * sh;
                } else {
                  float tc = frac(q.x / 2.2 + h2) - 0.5;
                  if (abs(tc) < 0.22 && fy > 0.72 && fy < 0.77) c = (fy < 0.735 ? float3(0.82, 0.83, 0.85) : float3(0.93, 0.90, 0.80)) * sh;
                  else if (abs(tc) < 0.03 && fy < 0.72) c = ((float3)(0.78)) * sh;
                  else if (abs(abs(tc) - 0.44) < 0.06 && fy < 1.15) c = lerp(dinerK, ((float3)(0.94)), step(0.5, frac(fy / 0.22))) * sh;
                  else if (abs(abs(tc) - 0.34) < 0.10 && fy > 0.40 && fy < 0.48) c = dinerK * 0.85 * sh;
                }
              } else if (trade > 4.5) {
                float tc = frac(q.x / 1.7 + h2) - 0.5;
                if (hv3 < 0.55) {
                  if (abs(tc) < 0.16 && fy > 0.72 && fy < 0.76) c = float3(0.86, 0.85, 0.82) * sh;
                  else if (abs(tc) < 0.016 && fy < 0.72) c = ((float3)(0.25)) * sh;
                  else if (abs(abs(tc) - 0.30) < 0.08 && fy > 0.44 && fy < 0.49) c = brandK * 0.8 * sh;
                  else if (abs(abs(tc) - 0.30) < 0.012 && fy < 0.44) c = ((float3)(0.30)) * sh;
                }
              } else if (trade > 3.5) {
                float tc = frac(q.x / 2.0 + h2) - 0.5;
                if (abs(tc) < 0.30 && fy > 0.48 && fy < 0.77) c = lerp(float3(0.92, 0.91, 0.88), float3(0.34, 0.22, 0.14), step(0.6, hv3)) * sh * (fy > 0.73 ? 1.0 : 0.88);
                else if (abs(abs(tc) - 0.41) < 0.05 && fy < 0.98 && (fy < 0.47 || fy > 0.52)) c = float3(0.24, 0.15, 0.09) * sh;
                else if (abs(abs(tc) - 0.41) < 0.09 && fy > 0.44 && fy < 0.50) c = float3(0.30, 0.19, 0.11) * sh;
                if (abs(tc) < 0.11 && fy > 1.62 && fy < 1.78) { c = float3(0.98, 0.78, 0.48); glow = 1.0; }
                else if (abs(tc) < 0.005 && fy > 1.78) c = ((float3)(0.1));
              } else if (trade > 2.5) {
                float tc = frac(q.x / 2.2 + h2) - 0.5;
                float3 vinyl = hv < 0.25 ? float3(0.88, 0.66, 0.18) : hv < 0.5 ? float3(0.72, 0.16, 0.13) : hv < 0.75 ? float3(0.55, 0.36, 0.22) : float3(0.22, 0.36, 0.62);
                if (abs(tc) < 0.22 && fy > 0.71 && fy < 0.77) c = float3(0.82, 0.80, 0.76) * sh;
                else if (abs(tc) < 0.03 && fy < 0.71) c = ((float3)(0.25)) * sh;
                else if (abs(abs(tc) - 0.44) < 0.06 && fy < 1.15) c = vinyl * sh * (fy > 1.1 ? 0.8 : 1.0);
                else if (abs(abs(tc) - 0.34) < 0.10 && fy > 0.40 && fy < 0.48) c = vinyl * 0.85 * sh;
              } else {
                float tc = frac(q.x / 1.9 + h2) - 0.5;
                if (abs(tc) < 0.17 && fy > 0.71 && fy < 0.76) c = float3(0.45, 0.32, 0.22) * sh;
                else if (abs(tc) < 0.016 && fy < 0.71) c = ((float3)(0.15)) * sh;
                else if (abs(abs(tc) - 0.27) < 0.06 && fy > 0.42 && fy < 0.48) c = float3(0.20, 0.16, 0.13) * sh;
                else if (abs(abs(tc) - 0.32) < 0.016 && fy < 0.92) c = float3(0.20, 0.16, 0.13) * sh;
                if (abs(tc) < 0.10 && fy > 1.85 && fy < 2.02) { c = float3(0.98, 0.84, 0.58); glow = 1.0; }
                else if (abs(tc) < 0.005 && fy > 2.02) c = ((float3)(0.1));
              }
            } else {
              float3 furn = lerp(lerp(float3(0.34, 0.20, 0.16), float3(0.20, 0.26, 0.34), step(0.5, h6)), float3(0.36, 0.34, 0.28), step(0.72, h1));
              float ax = abs(q.x - fx);
              float lampOn = (rm < 1.5 || (rm > 3.5 && rm < 6.5) || rm > 7.5) ? 1.0 : 0.0;
              if (rm > 7.5) {
                if (ax < 0.6 && fy < 0.86) c = float3(0.34, 0.24, 0.16) * (frac(fy / 0.27) < 0.08 ? 0.6 : 1.0) * sh;
                else if (ax < 0.36 && fy > 1.0 && fy < 1.75) c = (ax > 0.32 || fy < 1.04 || fy > 1.71) ? float3(0.62, 0.52, 0.30) : float3(0.60, 0.68, 0.74) * sh;
              } else if (rm > 6.5) {
                if (ax < 0.65 && fy > 0.69 && fy < 0.74) c = float3(0.80, 0.78, 0.72) * sh;
                else if (abs(ax - 0.6) < 0.02 && fy < 0.69) c = ((float3)(0.75)) * sh;
                else if (abs(q.x - fx - 0.15) < 0.24 && fy > 0.80 && fy < 1.12) c = float3(0.06, 0.07, 0.09) * sh;
                else if (abs(q.x - fx + 0.3) < 0.19 && fy > 0.40 && fy < 0.95) c = wbright(h6) * 0.8 * sh;
                if (ax < 0.7 && fy > 1.55 && fy < 1.59) c = float3(0.80, 0.78, 0.72) * sh;
                else if (ax < 0.65 && fy > 1.59 && fy < 1.59 + 0.25 * wh(floor(q.x / 0.16) + sd) && wh(floor(q.x / 0.16) * 1.7 + sd) > 0.3) c = wbright(wh(floor(q.x / 0.16) * 3.1 + sd)) * sh;
              } else if (rm > 5.5) {
                if (ax < 0.62 && fy < 1.95) c = float3(0.30, 0.21, 0.14) * sh;
                if (ax < 0.015 && fy < 1.9) c = float3(0.14, 0.10, 0.07) * sh;
                if (abs(ax - 0.08) < 0.02 && abs(fy - 1.0) < 0.09) c = float3(0.62, 0.56, 0.42) * sh;
              } else if (rm > 4.5) {
                float hx = fx + (h6 > 0.5 ? 0.92 : -0.92);
                if (ax < 0.98 && fy < 0.30) c = float3(0.26, 0.18, 0.12) * sh;
                else if (ax < 0.95 && fy < 0.56) c = lerp(lerp(furn, wbright(h4), 0.3), float3(0.84, 0.82, 0.78), 0.45) * sh;
                if (abs(q.x - (hx + fx) * 0.5 - (hx - fx) * 0.22) < 0.24 && fy > 0.56 && fy < 0.70) c = float3(0.90, 0.89, 0.86) * sh;
                if (abs(q.x - hx) < 0.07 && fy < 1.05) c = float3(0.22, 0.15, 0.10) * sh;
              } else if (rm > 3.5) {
                if (ax < 0.45 && fy < 0.45) c = furn * sh;
                else if (ax < 0.36 && fy < 0.98) c = furn * 0.8 * sh;
                else if (abs(ax - 0.45) < 0.09 && fy < 0.62) c = furn * 0.9 * sh;
              } else if (rm > 2.5) {
                if (ax < 0.95 && fy > 0.70 && fy < 0.76) c = float3(0.42, 0.28, 0.17) * sh;
                else if (abs(ax - 0.86) < 0.03 && fy < 0.70) c = float3(0.32, 0.21, 0.13) * sh;
                else if (abs(ax - 0.45) < 0.19 && fy > 0.46 && fy < 1.02 && abs(abs(ax - 0.45) - 0.09) > 0.03) c = furn * 0.8 * sh;
                if (ax < 0.24 - (fy - 1.72) * 0.6 && fy > 1.72 && fy < 1.96) { c = lerp(float3(0.95, 0.84, 0.60), wbright(h6), 0.25); glow = 1.0; }
                else if (ax < 0.006 && fy > 1.96) c = ((float3)(0.1));
              } else if (rm > 1.5) {
                float3 cab = lerp(lerp(float3(0.86, 0.85, 0.80), float3(0.48, 0.56, 0.48), step(0.5, h6)), lerp(float3(0.22, 0.28, 0.38), float3(0.50, 0.36, 0.22), step(0.5, h4)), step(0.6, h1));
                float door = step(0.47, abs(frac(q.x / 0.6) - 0.5));
                float fr = q.x - (fx + (h3 > 0.5 ? 1.75 : -1.75));
                if (abs(fr) < 0.4 && fy < 1.85) c = float3(0.80, 0.81, 0.82) * (abs(fy - 1.2) < 0.012 ? 0.6 : 1.0) * sh;
                else if (fy < 0.88) c = cab * (1.0 - 0.3 * door) * sh;
                else if (fy < 0.93) c = lerp(float3(0.20, 0.20, 0.21), float3(0.78, 0.74, 0.66), step(0.5, h2)) * sh;
                else if (fy > 1.45 && fy < 2.15) c = (ax < 0.45 ? (fy > 1.62 ? float3(0.62, 0.63, 0.64) : c) : cab * (1.0 - 0.3 * door)) * (ax < 0.45 ? 1.0 : sh);
              } else if (rm > 0.5) {
                if (ax < 0.6 && fy < 1.95) c = float3(0.24, 0.16, 0.10) * sh;
                if (ax < 0.54 && fy < 1.9 && frac(fy / 0.38) > 0.16) c = lerp(float3(0.40, 0.22, 0.18), float3(0.22, 0.30, 0.36), wh(floor(fy / 0.38) + floor(q.x * 9.0) * 0.37 + sd)) * sh;
              } else {
                if (ax < 0.95 && fy < 0.48) c = furn * sh;
                else if (ax < 0.95 && fy < 0.88) c = furn * 0.78 * sh;
                if (abs(ax - 0.95) < 0.11 && fy < 0.66) c = furn * 0.9 * sh;
                if (h4 > 0.5 && abs(ax - 0.5) < 0.2 && fy > 0.5 && fy < 0.8) c = lerp(wbright(h2), ((float3)(0.8)), 0.4) * sh;
              }
              if (rm > 3.5 && rm < 4.5) {
                if (abs(q.x - lx) < 0.17 && fy < 0.36) c = float3(0.62, 0.36, 0.26) * sh;
                else if (length(float2(q.x - lx, (fy - 1.02) * 0.75)) < 0.44 + 0.07 * sin(fy * 23.0 + q.x * 19.0)) c = lerp(float3(0.16, 0.36, 0.17), float3(0.26, 0.48, 0.22), wh(floor(q.x * 11.0) + floor(fy * 11.0) * 1.7)) * sh;
              } else if (lampOn > 0.5) {
                if (abs(q.x - lx) < 0.022 && fy < 1.3) c = ((float3)(0.08)) * sh;
                if (abs(q.x - lx) < 0.14 + (1.62 - fy) * 0.22 && fy > 1.3 && fy < 1.62) { c = float3(0.86, 0.78, 0.60) * max(sh, 0.8); glow = 1.0; }
              }
            }
          }
          if (ku < 0.5 && h4 > 0.84 && gdoor < 0.5) {
            float2 sp = float2(p.x - (h2 - 0.5) * S.x * 0.55, p.y + S.y * 0.5);
            if (abs(sp.x) < 0.085 && sp.y < 0.15) c = float3(0.60, 0.34, 0.24);
            else if (length(float2(sp.x, sp.y - 0.31)) < 0.17 + 0.03 * sin(sp.x * 60.0 + sp.y * 47.0)) c = float3(0.20, 0.42, 0.19);
          }
          float lit_ = step(1.0 - lerp(0.05 + night * 0.62, 0.45 + night * 0.25, big), h6);
          lit_ = max(lit_, com * step(2.5, trade) * step(ku, 1.5));
          float cov = 0.0;
          float3 covC = lerp(lerp(float3(0.86, 0.84, 0.78), float3(0.74, 0.66, 0.52), step(0.5, h4)), lerp(float3(0.46, 0.55, 0.64), float3(0.50, 0.24, 0.22), step(0.8, h3)), step(0.66, h1));
          float px = length(fwidth(p));
          if (big < 0.5) {
            if (h5 > 0.36) {
              float cw = h5 > 0.94 ? 0.5 : 0.09 + 0.2 * h3;
              cov = step(0.5 - cw, abs(vWuv.x));
              covC *= 0.86 + 0.14 * sin(p.x * 42.0) * (1.0 - smoothstep(0.04, 0.12, px));
            } else if (h5 > 0.10) {
              cov = step(0.5 - (0.16 + 0.55 * h2), vWuv.y);
              covC = float3(0.84, 0.83, 0.79) * (0.9 + 0.1 * sin(p.y * 70.0) * (1.0 - smoothstep(0.03, 0.09, px)));
            }
          } else if (h5 < 0.22 && ku > 1.5 && ku < 4.5) {
            cov = step(0.5 - (0.12 + 0.4 * h2), vWuv.y);
            covC = float3(0.80, 0.80, 0.78) * (0.9 + 0.1 * sin(p.y * 70.0) * (1.0 - smoothstep(0.03, 0.09, px)));
          }
          if (ku > 4.5 && gdoor < 0.5) {
            float2 sg = float2(p.x / 0.2 + 0.5, p.y / 0.27);
            covC = lerp(wbright(wh(floor(sg.x) * 3.7 + floor(sg.y) * 1.3 + sd)), float3(0.75, 0.70, 0.55), 0.25);
            cov = 0.62;
            if (frac(sg.x) < 0.09 || frac(sg.y) < 0.07) { covC = ((float3)(0.05)); cov = 0.92; }
          }
          float rail = (1.0 - gb) * step(1.05, S.y) * step(abs(p.y), 0.028);
          if (vWp.z > 1.5 && vWp.z < 2.5 && gdoor < 0.5) {
            float sx = S.x * 0.28;
            rail = max(rail * step(sx, abs(p.x)), step(abs(abs(p.x) - sx), max(0.035, px * 0.6)));
          }
          if (vWp.z > 3.5 && gdoor < 0.5) rail = step(abs(p.x), max(0.035, px * 0.6));
          if (vWp.z < 0.5 && (vWp.x > 1.5 || vWp.y > 1.5) && gdoor < 0.5) {
            float sy = S.y * 0.5, ly = p.y < 0.0 ? p.y + sy : p.y;
            float bx = abs(frac((p.x / S.x + 0.5) * max(vWp.x, 1.0) + 0.5) - 0.5) * S.x / max(vWp.x, 1.0);
            float by2 = abs(frac(ly / sy * max(vWp.y, 1.0) + 0.5) - 0.5) * sy / max(vWp.y, 1.0);
            float mb = max(0.016, px * 0.55);
            rail = max(rail, max(step(bx, mb), step(by2, mb)));
          }
          if (vWp.z > 2.5 && vWp.z < 3.5 && gdoor < 0.5) {
            float tf = S.y * 0.5 - min(0.45, S.y * 0.18), pb = -S.y * 0.5 + min(0.5, S.y * 0.2), mb = max(0.018, px * 0.55);
            float bx = abs(frac((p.x / S.x + 0.5) * max(vWp.x, 1.0) + 0.5) - 0.5) * S.x / max(vWp.x, 1.0);
            float by = abs(frac((p.y - pb) / (tf - pb) * max(vWp.y, 1.0) + 0.5) - 0.5) * (tf - pb) / max(vWp.y, 1.0);
            float mid = step(pb, p.y) * step(p.y, tf);
            float thin = pal > 0.5 ? clamp(0.036 / max(px, 1e-4), 0.12, 1.0) : 1.0;
            rail = max(max(step(abs(p.x), max(0.045, px * 0.6)), step(abs(p.y - tf), max(0.04, px * 0.6))) * thin, max(step(p.y, pb) * (pal > 0.5 ? smoothstep(0.16, 0.05, px) : 1.0), mid * max(step(bx, mb), step(by, mb)) * thin));
          }
          if (vWp.z > 0.5 && vWp.z < 1.5 && gdoor < 0.5) {
            float ty0 = S.y * 0.5 - min(0.6, S.y * 0.24), above = step(ty0, p.y);
            float nT = max(2.0, floor(S.x / 0.42));
            float bT = abs(frac((p.x / S.x + 0.5) * nT + 0.5) - 0.5) * S.x / nT;
            float bL = abs(frac((p.x / S.x + 0.5) * max(vWp.x, 1.0) + 0.5) - 0.5) * S.x / max(vWp.x, 1.0);
            rail = max(rail, max(step(abs(p.y - ty0), max(0.045, px * 0.6)), max(above * step(bT, max(0.02, px * 0.55)), (1.0 - above) * step(1.5, vWp.x) * step(bL, max(0.035, px * 0.6)))));
          }
          cov *= 1.0 - gdoor;
          float stile = max(max(step(S.x * 0.5 - 0.08, abs(p.x)), step(S.y * 0.5 - 0.08, p.y)), max(step(p.y, -S.y * 0.5 + 0.2), gpair * step(abs(p.x), 0.05)));
          float pullX = lerp(S.x * 0.5 - 0.17, 0.13, gpair);
          float pull = step(abs(abs(p.x) - pullX), 0.018) * step(abs(p.y + S.y * 0.5 - 1.05), 0.2) * lerp(step(0.0, p.x), 1.0, gpair);
          rail = lerp(rail, max(stile, pull), gdoor);
          float3 gt = lerp(((float3)(1.0)), gk / max(max(gk.r, gk.g), max(gk.b, 1e-3)), 0.28 + 0.3 * tint);
          float fres = 0.07 + 0.93 * pow(1.0 - clamp(-d.z, 0.0, 1.0), 5.0);
          float refl = clamp(fres + 0.10 + 0.16 * tint + tint * (h6 - 0.5) * 0.14, 0.0, 1.0);
          float3 dr = d;
          dr.y += tint * (h4 - 0.5) * 0.16;
          gt *= 1.0 + tint * (h3 - 0.5) * float3(-0.06, 0.03, 0.07);
          float3 sky = dr.y > 0.0 ? lerp(uHorizon, uZenith, pow(dr.y, 0.55)) : lerp(uHorizon * 0.55, float3(0.10, 0.12, 0.11), clamp(-dr.y * 3.0, 0.0, 1.0));
          float3 inside = lerp(c, covC, cov) * gt;
          float3 warm = lerp(float3(1.0, 0.76, 0.48), float3(0.95, 0.95, 0.90), big * (1.0 - step(3.5, trade) * step(ku, 1.5)));
          float lamp = lit_ * lerp(0.55, 1.0, night) * lerp(1.0, 0.62, cov) + glow * (1.0 - cov) * max(lit_, big * 0.5) * 0.6;
          mbAlb = lerp(inside * lerp(0.62, 0.30, night) * (1.0 - refl), vWf, rail);
          float roomK = lerp(1.0, 0.4 + 0.6 * h5, night) * uGlowK;
          warm = lerp(warm, warm * float3(1.0, 0.84, 0.64), 0.6 * night);
          if (pal > 0.5) { inside = lerp(inside, hall > 0.5 ? float3(1.0, 0.74, 0.32) * (1.6 + 0.35 * smoothstep(-0.5, 0.5, vWuv.y)) : float3(0.80, 0.74, 0.64), (hall > 0.5 ? 0.7 : 0.55) * night); roomK = lerp(roomK, max(roomK, 0.8 * uGlowK), night); }
          mbEmit += (inside * warm * lamp * roomK * (1.0 - refl * 0.6) + sky * refl * 0.72) * (1.0 - rail);
        } else if (vWi.x > 2.95) {
          float dusk = smoothstep(0.34, 0.05, uSun.y);
          float2 sq = abs(vWuv);
          float bigK = clamp(4.0 / max(vWs.x * vWs.y, 1e-3), 0.3, 1.0) * (1.0 - 0.35 * smoothstep(0.25, 0.5, max(sq.x, sq.y)));
          float bulb = dusk * (1.0 - smoothstep(0.18, 0.3, min(vWs.x, vWs.y)));
          mbEmit += mbAlb * lerp(0.12, 0.8 * bigK * uGlowK, dusk) * (1.0 + 0.8 * bulb);
        } else if (vWi.x > 2.1) {
          float2 S = vWs, p = vWuv * S;
          float3 c = mbAlb;
          float fy = p.y + S.y * 0.5;
          if (vWi.x > 2.85) {
            float lx = abs(p.x), lw = S.x * 0.5, bx = lx / lw;
            c *= 0.9 + 0.1 * smoothstep(0.0, 0.25, abs(frac(p.x / 0.16) - 0.5) * 2.0);
            float bat = step(abs(fy - 0.25), 0.1) + step(abs(fy - S.y * 0.5), 0.1) + step(abs(fy - S.y + 0.25), 0.1);
            float diag = step(abs((fy - 0.25) / (S.y - 0.5) - (1.0 - bx)), 0.05 * S.y / max(S.y, 1.0)) * step(0.25, fy) * step(fy, S.y - 0.25);
            c *= 1.0 + 0.1 * min(1.0, bat + diag);
            c *= 1.0 - 0.15 * (1.0 - step(0.02, abs(abs(fy - S.y * 0.5) - 0.1)));
            c *= 1.0 - 0.6 * step(lx, 0.025);
            c *= 1.0 - 0.25 * step(fy, 0.08);
          } else if (vWi.x > 2.7) {
            c *= 0.84 + 0.16 * smoothstep(0.15, 0.5, abs(frac(fy / 0.11) - 0.5) * 2.0);
            c *= 1.0 - 0.3 * step(fy, 0.14);
          } else if (vWi.x > 2.5) {
            float rows = max(3.0, floor(S.y / 0.53 + 0.5)), cols = max(2.0, floor(S.x / 1.15 + 0.5));
            float2 cell = float2(frac((p.x / S.x + 0.5) * cols), frac(fy / S.y * rows));
            float2 cs = float2(S.x / cols, S.y / rows), e = min(cell, 1.0 - cell) * cs;
            c *= 1.0 - 0.38 * step(e.y, 0.012);
            float inPanel = step(0.07, e.x) * step(0.07, e.y), edge = inPanel * (1.0 - step(0.09, e.x) * step(0.09, e.y));
            c *= 1.0 - 0.07 * inPanel - 0.16 * edge;
          } else {
            float pair = step(2.3, vWi.x), lw = S.x / (1.0 + pair);
            float lx = pair > 0.5 ? abs(p.x) : p.x + S.x * 0.5;
            float ex = min(lx, lw - lx);
            float inX = step(0.13, ex);
            float lo = inX * step(0.14, fy) * step(fy, S.y * 0.42), hi = inX * step(S.y * 0.50, fy) * step(fy, S.y - 0.14);
            float ey = min(min(abs(fy - 0.14), abs(fy - S.y * 0.42)), min(abs(fy - S.y * 0.50), abs(fy - S.y + 0.14)));
            float edge = max(lo, hi) * (1.0 - step(0.035, min(ex - 0.13, ey)));
            c *= 1.0 - 0.08 * max(lo, hi) - 0.2 * edge;
            c *= 1.0 - 0.5 * pair * step(abs(p.x), 0.012);
            float hx = pair > 0.5 ? abs(p.x) - 0.09 : p.x - (S.x * 0.5 - 0.1);
            if (length(float2(hx, fy - 1.02)) < 0.045) c = float3(0.72, 0.63, 0.36);
          }
          mbAlb = c;
        } else if (vWi.x > 1.95) {
          float2 S = vWs, p = vWuv * S;
          float fy = p.y + S.y * 0.5;
          float3 c = mbAlb;
          float3 frost = float3(0.78, 0.8, 0.8) * (0.85 + 0.15 * smoothstep(0.0, 1.0, fy / S.y));
          if (vWp.z > 5.5) {
            float lx = abs(p.x), lw = S.x * 0.5, ex = min(lx, lw - lx), ey = min(fy, S.y - fy);
            float fr = step(0.06, ex) * step(0.07, ey);
            c = lerp(c, frost, fr);
            c *= 1.0 - 0.35 * fr * step(abs(frac(fy / 0.3) - 0.5), 0.05);
            c *= 1.0 - 0.5 * step(lx, 0.01);
          } else if (vWp.z > 4.5) {
            float hx = p.x + S.x * 0.5;
            float lt = step(0.08, hx) * step(hx, 0.24) * step(0.15, fy) * step(fy, S.y - 0.15);
            c *= 1.0 - 0.18 * step(abs(frac(fy / 0.15) - 0.5), 0.03) * step(0.3, hx);
            c = lerp(c, frost, lt);
            if (abs(p.x - (S.x * 0.5 - 0.12)) < 0.018 && abs(fy - 1.1) < 0.42) c = float3(0.7, 0.71, 0.72);
          } else {
            c *= 1.0 + 0.12 * step(fy, 0.22);
            if (abs(p.x - (S.x * 0.5 - 0.11)) < 0.05 && abs(fy - 1.02) < 0.022) c = ((float3)(0.2));
          }
          mbAlb = c;
        }
    #else
      mbAlb *= vWi.x + vWuv.x + vWs.x + vWf.x + vWp.x + vWv.x; mbEmit = mbAlb * uSun.x;
    #endif
      o.Albedo = max(mbAlb, 0); o.Emission = max(mbEmit, 0) + o.Albedo * IN.lit.rgb * _SunE.w; o.Alpha = 1;
    }
    ENDCG
  }
  FallBack "Diffuse"
}
