// Map Builder surfaces. A corner's color is the square root of its linear color, times the picture.
Shader "MapBuilder/Opaque" {
  Properties {
    _MainTex ("Color", 2D) = "white" {}
    [Normal] _BumpMap ("Normal", 2D) = "bump" {}
    _Bump ("Relief", Float) = 1
    _Rough ("Roughness", Range(0,1)) = 0.9
    _Metal ("Metal", Range(0,1)) = 0
    _Glow ("Glow", Float) = 0
    _Sharp ("Crisp texels close up", Float) = 0
    [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 2
  }
  SubShader {
    Tags { "RenderType"="Opaque" "Queue"="Geometry" }
    Cull [_Cull]
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows addshadow
    #pragma target 3.0
    #pragma multi_compile __ MB_NORMAL
    sampler2D _MainTex; sampler2D _BumpMap; half _Rough, _Metal, _Glow, _Sharp, _Bump; float4 _MainTex_TexelSize;
    struct Input { float2 uv_MainTex; float4 color : COLOR; float facing : VFACE; };
    // the editor's (js/view3d.js buildingDetail sharpUv): magnified, texels blend only across the last
    // pixel at their edges, so a brick stays crisp at arm's length; far off, plain filtering
    float2 sharp (float2 uv) {
      float2 t = uv * _MainTex_TexelSize.zw - 0.5, i = floor(t), f = t - i, w = clamp(fwidth(t), 1e-3, 1.0);
      return (i + 0.5 + saturate((f - 0.5) / w + 0.5)) * _MainTex_TexelSize.xy;
    }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      float2 dx = ddx(IN.uv_MainTex), dy = ddy(IN.uv_MainTex), uv = _Sharp > 0.5 ? sharp(IN.uv_MainTex) : IN.uv_MainTex;
      fixed3 c = tex2Dgrad(_MainTex, uv, dx, dy).rgb * IN.color.rgb * IN.color.rgb;
      o.Albedo = c; o.Metallic = _Metal; o.Smoothness = 1 - _Rough; o.Emission = c * _Glow;
      #ifdef MB_NORMAL
      float3 n = UnpackNormal(tex2Dgrad(_BumpMap, uv, dx, dy));
      n = normalize(float3(n.xy * _Bump, n.z));
      #else
      float3 n = float3(0, 0, 1);
      #endif
      o.Normal = IN.facing < 0 ? -n : n;
    }
    ENDCG
  }
  FallBack "Diffuse"
}
