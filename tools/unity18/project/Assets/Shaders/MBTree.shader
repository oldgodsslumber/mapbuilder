// Made by tools/unity18/port-shaders.mjs from the editor's treeShade (js/view3d.js): not to be edited.
Shader "MapBuilder/Tree" {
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
    _Fill ("The sky's own light", Vector) = (0,0,0,1)
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
    CGPROGRAM
    #pragma surface surf Leaf fullforwardshadows vertex:vert finalcolor:haze exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 4.0
    #include "MBEdit.cginc"
    #include "MBLeaf.cginc"
    static float3 vTW;
float thash(float3 p) { p = frac(p * 0.3183099 + 0.1); p *= 17.0; return frac(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float tnoise(float3 x) {
          float3 i = floor(x), f = frac(x);
          f = f * f * (3.0 - 2.0 * f);
          return lerp(lerp(lerp(thash(i), thash(i + float3(1, 0, 0)), f.x), lerp(thash(i + float3(0, 1, 0)), thash(i + float3(1, 1, 0)), f.x), f.y),
                     lerp(lerp(thash(i + float3(0, 0, 1)), thash(i + float3(1, 0, 1)), f.x), lerp(thash(i + float3(0, 1, 1)), thash(i + float3(1, 1, 1)), f.x), f.y), f.z);
        }
    void vert (inout appdata_full v, out Input o) { mbVert(v, o); }
    void haze (Input IN, SurfaceOutput o, inout fixed4 c) { mbHaze(IN.ed, c); }
    void surf (Input IN, inout SurfaceOutput o) {
      vTW = IN.ed; mbCam = mbEye(); mbAlb = IN.color.rgb * IN.color.rgb;
        {
          float td = length(mbCam - vTW), k = 1.0 / (1.0 + td * 0.01);
          float clump = tnoise(vTW * 0.9) * 0.65 + tnoise(vTW * 2.3 + 7.0) * 0.35;
          mbAlb *= 1.0 + (clump - 0.5) * 0.5 * k;
        }
      o.Albedo = max(mbAlb, 0); o.Emission = o.Albedo * leafFill(normalize(IN.en).y, IN.lit); o.Alpha = 1;
    }
    ENDCG
  }
  FallBack "Diffuse"
}
