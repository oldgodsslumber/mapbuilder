// See-through glass: faint in itself, its reflections at full strength.
Shader "MapBuilder/Glass" {
  Properties {
    _MainTex ("Color", 2D) = "white" {}
    _Rough ("Roughness", Range(0,1)) = 0.05
    _Metal ("Metal", Range(0,1)) = 0
    _Opacity ("Opacity", Range(0,1)) = 0.25
    _Glow ("Glow", Float) = 0
    [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 0
  }
  SubShader {
    Tags { "RenderType"="Transparent" "Queue"="Transparent" }
    Cull [_Cull] ZWrite Off
    CGPROGRAM
    #pragma surface surf Standard alpha:premul
    #pragma target 3.0
    sampler2D _MainTex; half _Rough, _Metal, _Opacity, _Glow;
    struct Input { float2 uv_MainTex; float4 color : COLOR; float facing : VFACE; };
    void surf (Input IN, inout SurfaceOutputStandard o) {
      fixed3 c = tex2D(_MainTex, IN.uv_MainTex).rgb * IN.color.rgb * IN.color.rgb;
      o.Albedo = c; o.Metallic = _Metal; o.Smoothness = 1 - _Rough; o.Alpha = _Opacity; o.Emission = c * _Glow;
      o.Normal = IN.facing < 0 ? float3(0, 0, -1) : float3(0, 0, 1);
    }
    ENDCG
  }
}
