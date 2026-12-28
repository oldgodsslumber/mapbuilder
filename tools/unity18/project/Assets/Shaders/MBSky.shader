// The sky of a section: the editor's own (js/view3d.js SKY_FS), kept round the eye and behind everything.
Shader "MapBuilder/Sky" {
  Properties {
    _Zenith ("Zenith (linear)", Vector) = (0.02,0.14,0.62,1)
    _Horizon ("Horizon (linear)", Vector) = (0.46,0.63,0.85,1)
    _SunCol ("Sun", Vector) = (1,0.9,0.7,1)
    _Sun ("To the sun", Vector) = (0,1,0,1)
    _Night ("Night", Float) = 0
  }
  SubShader {
    Tags { "RenderType"="Background" "Queue"="Background" "DisableBatching"="True" "IgnoreProjector"="True" }
    Cull Off ZWrite Off
    Pass {
      CGPROGRAM
      #pragma vertex vert
      #pragma fragment frag
      #pragma target 3.0
      #include "UnityCG.cginc"
      float4 _Zenith, _Horizon, _SunCol, _Sun; float _Night;
      struct a2v { float4 vertex : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID };
      struct v2f { float4 pos : SV_POSITION; float3 dir : TEXCOORD0; UNITY_VERTEX_OUTPUT_STEREO };
      v2f vert (a2v v) {
        v2f o;
        UNITY_SETUP_INSTANCE_ID(v);
        UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
        o.dir = v.vertex.xyz;
        float3 w = normalize(mul((float3x3)unity_ObjectToWorld, v.vertex.xyz)) * 50 + _WorldSpaceCameraPos;
        o.pos = mul(UNITY_MATRIX_VP, float4(w, 1));
        // (as far as anything can be, whatever the camera's far end)
        #if defined(UNITY_REVERSED_Z)
        o.pos.z = o.pos.w * 1e-7;
        #else
        o.pos.z = o.pos.w * 0.999999;
        #endif
        return o;
      }
      float4 frag (v2f i) : SV_Target {
        float3 d = normalize(i.dir);
        float3 col = lerp(_Horizon.rgb, _Zenith.rgb, pow(max(d.y, 0), 0.45));
        float s = max(dot(d, _Sun.xyz), 0);
        col += _SunCol.rgb * (pow(s, 6) * 0.06 + pow(s, 400) * 0.25);
        if (_Night > 0) {
          float3 q = d * 260, c = floor(q);
          float h = frac(sin(dot(c, float3(12.9898, 78.233, 37.719))) * 43758.5453);
          float3 at = c + 0.5 + (float3(frac(h * 7.13), frac(h * 3.71), frac(h * 5.37)) - 0.5) * 0.6;
          float star = step(0.985, h) * smoothstep(0.22, 0.05, length(q - at)) * smoothstep(0.02, 0.25, d.y);
          col += float3(0.75, 0.8, 1) * star * (0.02 + 0.06 * frac(h * 91.7)) * 4 * _Night;
        }
        return float4(col, 1);
      }
      ENDCG
    }
  }
}
