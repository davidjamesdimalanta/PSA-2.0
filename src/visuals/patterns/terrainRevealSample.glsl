uniform sampler2D terrainRevealMap;
uniform vec2 terrainRevealSize;
uniform float terrainRevealLinear;
uniform vec4 terrainRevealBounds;
uniform vec3 terrainRevealSurface;
uniform float terrainRevealElevation;
const float PIGMENT_START = 0.35;
const float PIGMENT_END = 0.90;
const float GRID_RECEDE_START = 0.55;
const float GRID_RECEDE_END = 0.95;
vec2 terrainNodeUv(vec2 worldXZ) {
  return (worldXZ - terrainRevealBounds.xy) / terrainRevealBounds.zw;
}
// Four nearest taps retain full float precision without requiring float-linear extensions.
float terrainRevealAt(vec2 uv) {
  if (terrainRevealLinear > 0.5) return texture2D(terrainRevealMap, (clamp(uv,0.0,1.0)*(terrainRevealSize-1.0)+0.5)/terrainRevealSize).r;
  vec2 node = clamp(uv, 0.0, 1.0) * (terrainRevealSize - 1.0);
  vec2 lo = floor(node), hi = min(lo + 1.0, terrainRevealSize - 1.0), f = fract(node);
  float a = texture2D(terrainRevealMap, (lo + 0.5) / terrainRevealSize).r;
  float b = texture2D(terrainRevealMap, (vec2(hi.x, lo.y) + 0.5) / terrainRevealSize).r;
  float c = texture2D(terrainRevealMap, (vec2(lo.x, hi.y) + 0.5) / terrainRevealSize).r;
  float d = texture2D(terrainRevealMap, (hi + 0.5) / terrainRevealSize).r;
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float terrainPigment(float r) { return smoothstep(PIGMENT_START, PIGMENT_END, r); }
