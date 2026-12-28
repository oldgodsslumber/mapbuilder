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
          float bare = grass * smoothstep(0.74, 0.9, gnoise(gp * 0.07 + 41.0) * 0.6 + nMid * 0.4) * (0.4 + 0.6 * dry);
          c = lerp(c, float3(0.15, 0.115, 0.075) * (0.85 + 0.3 * nFine), bare * 0.65);
          c *= 1.0 + (nMid - 0.5) * 0.22 + (nFine - 0.5) * 0.2 * fineK;
          float rock = smoothstep(0.82, 0.64, abs(gn.y)) * step(0.3, gh);
          c = lerp(c, float3(0.20, 0.19, 0.18) * (0.75 + 0.5 * nMid), rock);
          c *= lerp(1.0, 0.74, smoothstep(0.3, 0.0, gh));
          float gNear = grass * (1.0 - rock) * smoothstep(70.0, 3.0, gd);
          if (gNear > 0.001) {
            float3 G1 = surfLook(uGrass, gp / 2.0), G2 = surfLook(uGrass, gp / 0.77 + 0.31);
            c *= lerp(1.0, G1.z * 0.6 + G2.z * 0.4, gNear * 0.9);
            surfN = float3(G1.xy * 0.6 + G2.xy * 0.4, 1.0);
            surfK = gNear * 1.3;
          }
          float soil = (1.0 - grass) * step(0.3, gh) * smoothstep(60.0, 3.0, gd);
          if (soil > 0.001) {
            float3 S1 = surfLook(uAsph, gp / 1.6 + 0.13), S2 = surfLook(uConc, gp / 0.9 + 0.71);
            c *= lerp(1.0, (0.82 + 0.18 * S1.z) * (0.9 + 0.1 * S2.z), soil * 0.85);
            surfN = lerp(surfN, float3(S1.xy * 0.7 + S2.xy * 0.3, 1.0), soil);
            surfK = max(surfK, soil);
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
