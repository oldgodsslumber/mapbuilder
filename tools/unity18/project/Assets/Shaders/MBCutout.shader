// Leaves: cut out of their picture, both sides lit alike.
Shader "MapBuilder/Cutout" {
  Properties {
    _MainTex ("Color", 2D) = "white" {}
    _Rough ("Roughness", Range(0,1)) = 0.9
    _Cutoff ("Cutoff", Range(0,1)) = 0.5
    _Glow ("Glow", Float) = 0
    [NoScaleOffset] _LightTex ("Baked light", 2D) = "black" {}
    [NoScaleOffset] _SunTex ("Baked sun", 2D) = "black" {}
    _SunE ("The sun baked in (w: there is baked light)", Vector) = (0,0,0,0)
    _SunAt ("To it", Vector) = (0,1,0,0)
  }
  SubShader {
    Tags { "RenderType"="TransparentCutout" "Queue"="AlphaTest" }
    Cull Off
    CGPROGRAM
    #pragma surface surf Standard fullforwardshadows addshadow alphatest:_Cutoff vertex:vert
    #pragma target 3.0
    #include "MBLight.cginc"
    sampler2D _MainTex; half _Rough, _Glow;
    struct Input { float2 uv_MainTex; float4 color : COLOR; float4 lit; float3 on; };
    void vert (inout appdata_full v, out Input o) { UNITY_INITIALIZE_OUTPUT(Input, o); o.lit = v.texcoord2; o.on = v.normal; }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      fixed4 t = tex2D(_MainTex, IN.uv_MainTex);
      o.Albedo = t.rgb * IN.color.rgb * IN.color.rgb; o.Metallic = 0; o.Smoothness = 1 - _Rough; o.Alpha = t.a; float3 G = normalize(IN.on); o.Emission = o.Albedo * (_Glow + mbLight(IN.lit, G, G, _SunAt.xyz));
    }
    ENDCG
  }
  FallBack "Legacy Shaders/Transparent/Cutout/VertexLit"
}
