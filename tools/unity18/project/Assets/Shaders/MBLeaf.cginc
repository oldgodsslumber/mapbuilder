// Leaves let light through: a crown's far side is lit too, dimmer, and its shade is never black. The sky's
// light (_Fill, its horizon's color) is the editor's (js/view3d.js treeShade): more from under a crown.
#ifndef MB_LEAF
#define MB_LEAF
#include "MBLight.cginc"
float4 _Fill;
half4 LightingLeaf (SurfaceOutput s, half3 dir, half3 view, half atten) {
  half d = dot(s.Normal, dir), k = saturate((d + 0.5) / 1.5) + saturate(-d) * 0.3;
  #ifndef UNITY_PASS_FORWARDADD
  atten = lerp(0.35, 1, atten); // (a sun: what shades a leaf is mostly other leaves)
  #endif
  return half4(s.Albedo * _LightColor0.rgb * (k * atten), s.Alpha);
}
// (a leaf's baked light is what lands on both its sides, sun and all)
float3 leafFill (float up, float4 lit) { if (_SunE.w > 0.5) return lit.rgb + _SunE.rgb * lit.a; return _Fill.rgb * (0.12 * (0.5 + 0.5 * up) + 0.2 * saturate(-up) + 0.06); }
#endif
