// The light worked out when the asset was made (Assets/Editor/BakeLight.cs), as if there were a lamp for it:
// what lands on a spot from the sky, the lamps and everything lit (rgb) and how much of the sun it sees.
// A corner's texcoord2: that light itself, or (z below 0) where it is in the two light pictures.
#ifndef MB_LIGHT
#define MB_LIGHT
sampler2D _LightTex, _SunTex; float4 _SunE, _SunAt; // (_SunE: the sun's strength; w 1: there is baked light. _SunAt: to the sun)
// N: the way the spot faces, its relief counted; G: without
float3 mbLight (float4 lit, float3 N, float3 G, float3 sun) {
  float3 e = lit.rgb; float s = lit.a;
  if (lit.z < -0.5) { e = tex2Dlod(_LightTex, float4(lit.xy, 0, 0)).rgb; s = tex2Dlod(_SunTex, float4(lit.xy, 0, 0)).r; }
  return (e * (1 + 0.6 * (N.y - G.y)) + _SunE.rgb * (s * saturate(dot(N, sun)))) * _SunE.w;
}
// (in a dark corner there is little to mirror)
float mbDark (float3 light) { return _SunE.w > 0.5 ? saturate(0.25 + dot(light, float3(0.6, 1.2, 0.4))) : 1; }
#endif
