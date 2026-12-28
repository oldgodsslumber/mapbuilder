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
    // (linear; the metres from the asset's middle between which it fades into the sky's horizon)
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
    #pragma surface surf Standard fullforwardshadows addshadow vertex:vert finalcolor:haze
    #pragma target 4.0
    #pragma multi_compile __ MB_NORMAL
    #include "MBLight.cginc"
    sampler2D _MainTex; sampler2D _BumpMap; half _Rough, _Metal, _Glow, _Sharp, _Bump; float4 _MainTex_TexelSize, _HazeColor; float _HazeFrom, _HazeTo;
    struct Input { float2 uv_MainTex; float4 color : COLOR; float facing : VFACE; float2 mid; float4 lit; float3 on; float4 ot; };
    void vert (inout appdata_full v, out Input o) { UNITY_INITIALIZE_OUTPUT(Input, o); o.mid = v.vertex.xz; o.lit = v.texcoord2; o.on = v.normal; o.ot = v.tangent; }
    void haze (Input IN, SurfaceOutputStandard o, inout fixed4 c) {
      float k = _HazeTo > 0 ? saturate((length(IN.mid) - _HazeFrom) / (_HazeTo - _HazeFrom)) : 0;
      k = 1 - (1 - k) * (1 - k * 0.5);
      #ifdef UNITY_PASS_FORWARDADD
      c.rgb *= 1 - k;
      #else
      c.rgb = lerp(c.rgb, _HazeColor.rgb, k);
      #endif
    }
    // the editor's (js/view3d.js buildingDetail sharpUv): magnified, texels blend only across the last
    // pixel at their edges, so a brick stays crisp at arm's length; far off, plain filtering
    float2 sharp (float2 uv) {
      float2 t = uv * _MainTex_TexelSize.zw - 0.5, i = floor(t), f = t - i, w = clamp(fwidth(t), 1e-3, 1.0);
      return (i + 0.5 + saturate((f - 0.5) / w + 0.5)) * _MainTex_TexelSize.xy;
    }
    void surf (Input IN, inout SurfaceOutputStandard o) {
      float2 dx = ddx(IN.uv_MainTex), dy = ddy(IN.uv_MainTex), uv = _Sharp > 0.5 ? sharp(IN.uv_MainTex) : IN.uv_MainTex;
      fixed3 c = tex2Dgrad(_MainTex, uv, dx, dy).rgb * IN.color.rgb * IN.color.rgb;
      o.Albedo = c; o.Metallic = _Metal; o.Smoothness = 1 - _Rough; 
      #ifdef MB_NORMAL
      float3 n = UnpackNormal(tex2Dgrad(_BumpMap, uv, dx, dy));
      n = normalize(float3(n.xy * _Bump, n.z));
      #else
      float3 n = float3(0, 0, 1);
      #endif
      float3 G = normalize(IN.on), N = G;
      #ifdef MB_NORMAL
      N = normalize(normalize(IN.ot.xyz) * n.x + cross(G, normalize(IN.ot.xyz)) * (IN.ot.w * n.y) + G * n.z);
      #endif
      float3 light = mbLight(IN.lit, N, G, _SunAt.xyz);
      o.Emission = c * (_Glow + light * (1 - 0.7 * _Metal)); o.Occlusion = mbDark(light);
      o.Normal = IN.facing < 0 ? -n : n;
    }
    ENDCG
  }
  FallBack "Diffuse"
}
