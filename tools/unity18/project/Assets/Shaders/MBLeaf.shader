// A tree's or a garden plant's leaves: cut out of their picture, lit through (MBLeaf.cginc).
Shader "MapBuilder/Leaf" {
  Properties {
    _MainTex ("Color", 2D) = "white" {}
    _Cutoff ("Cutoff", Range(0,1)) = 0.5
    [NoScaleOffset] _LightTex ("Baked light", 2D) = "black" {}
    [NoScaleOffset] _SunTex ("Baked sun", 2D) = "black" {}
    _SunE ("The sun baked in (w: there is baked light)", Vector) = (0,0,0,0)
    _SunAt ("To it", Vector) = (0,1,0,0)
    _Fill ("The sky's own light", Vector) = (0,0,0,1)
  }
  SubShader {
    Tags { "RenderType"="TransparentCutout" "Queue"="AlphaTest" }
    Cull Off
    CGPROGRAM
    #pragma surface surf Leaf fullforwardshadows addshadow alphatest:_Cutoff vertex:vert exclude_path:deferred exclude_path:prepass nolightmap nodynlightmap nodirlightmap nofog nometa
    #pragma target 3.0
    #include "MBLeaf.cginc"
    sampler2D _MainTex;
    struct Input { float2 uv_MainTex; float4 color : COLOR; float up; float4 lit; };
    void vert (inout appdata_full v, out Input o) { UNITY_INITIALIZE_OUTPUT(Input, o); o.up = v.normal.y; o.lit = v.texcoord2; }
    void surf (Input IN, inout SurfaceOutput o) {
      fixed4 t = tex2D(_MainTex, IN.uv_MainTex);
      o.Albedo = t.rgb * IN.color.rgb * IN.color.rgb; o.Alpha = t.a; o.Emission = o.Albedo * leafFill(IN.up, IN.lit);
    }
    ENDCG
  }
  FallBack "Legacy Shaders/Transparent/Cutout/VertexLit"
}
