// Leaves: cut out of their picture, both sides lit alike.
Shader "MapBuilder/Cutout" {
  Properties {
    _MainTex ("Color", 2D) = "white" {}
    _Rough ("Roughness", Range(0,1)) = 0.9
    _Cutoff ("Cutoff", Range(0,1)) = 0.5
    _Glow ("Glow", Float) = 0
  }
  SubShader {
    Tags { "RenderType"="TransparentCutout" "Queue"="AlphaTest" }
    Cull Off
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows addshadow alphatest:_Cutoff
    #pragma target 3.0
    sampler2D _MainTex; half _Rough, _Glow;
    struct Input { float2 uv_MainTex; float4 color : COLOR; };
    void surf (Input IN, inout SurfaceOutputStandard o) {
      fixed4 t = tex2D(_MainTex, IN.uv_MainTex);
      o.Albedo = t.rgb * IN.color.rgb * IN.color.rgb; o.Metallic = 0; o.Smoothness = 1 - _Rough; o.Alpha = t.a; o.Emission = o.Albedo * _Glow;
    }
    ENDCG
  }
  FallBack "Legacy Shaders/Transparent/Cutout/VertexLit"
}
