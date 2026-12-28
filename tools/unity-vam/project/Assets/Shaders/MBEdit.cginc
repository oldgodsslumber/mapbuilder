// What the shaders made from the editor's (tools/unity-vam/port-shaders.mjs) stand on: a point of the
// asset as the editor has it (three's space: x east, y up, z south, metres), the haze, the tilt.
#ifndef MB_EDIT
#define MB_EDIT
#define glmod(a, b) ((a) - (b) * floor((a) / (b)))
float4 _Mid, _Turn, _HazeColor; float _HazeFrom, _HazeTo;
static float3 mbCam, mbAlb, mbEmit;
struct Input {
  float4 color : COLOR; float facing : VFACE; float3 ed; float3 en; float2 sp;
  #ifdef MB_WINDOW
  float4 wuv, wi, wp, wf; float3 look;
  #endif
};
float3 mbDir (float3 d) { return float3(d.x * _Turn.x + d.z * _Turn.y, d.y, d.x * _Turn.y - d.z * _Turn.x); }
float3 mbEye () { return _Mid.xyz + mbDir(mul(unity_WorldToObject, float4(_WorldSpaceCameraPos, 1)).xyz); }
void mbVert (inout appdata_full v, out Input o) { UNITY_INITIALIZE_OUTPUT(Input, o); o.ed = _Mid.xyz + mbDir(v.vertex.xyz); o.en = mbDir(v.normal); }
void mbHaze (float3 ed, inout fixed4 c) {
  float k = _HazeTo > 0 ? saturate((length(ed.xz - _Mid.xz) - _HazeFrom) / (_HazeTo - _HazeFrom)) : 0;
  k = 1 - (1 - k) * (1 - k * 0.5);
  #ifdef UNITY_PASS_FORWARDADD
  c.rgb *= 1 - k;
  #else
  c.rgb = lerp(c.rgb, _HazeColor.rgb, k);
  #endif
}
// The editor's SURF_NORMAL (js/view3d.js): n's slope along the world's x and z, k how much of it, h a
// pattern's height in metres. The mesh's tangents are the same two ways (BuildVam.cs).
float3 mbTilt (Input IN, float3 n, float k, float h) {
  float3 N = normalize(IN.en), T = float3(1, 0, 0) - N * N.x;
  if (dot(T, T) < 1e-4) T = float3(0, 0, 1) - N * N.z;
  T = normalize(T);
  float3 B = cross(T, N), a = ddx(IN.ed), b = ddy(IN.ed);
  float2 A = float2(dot(a, T), dot(a, B)), C = float2(dot(b, T), dot(b, B)), H = float2(ddx(h), ddy(h));
  float det = A.x * C.y - A.y * C.x;
  float2 g = abs(det) > 1e-12 ? float2(H.x * C.y - H.y * A.y, H.y * A.x - H.x * C.x) / det : 0;
  float3 t = normalize(float3(n.xy * k - clamp(g, -3, 3), 1));
  return IN.facing < 0 ? -t : t;
}
#endif
