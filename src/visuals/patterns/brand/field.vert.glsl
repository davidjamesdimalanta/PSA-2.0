uniform float uTime;
uniform float uIntensity;
uniform float uSpread;
uniform float uPointSize;
uniform float uDpr;
uniform vec2 uPointer;
attribute float aBand;
varying float vBand;
varying float vDepth;
void main() {
  vec3 p = position;
  p.y *= uIntensity;
  float wave = sin(p.x * .64 + p.z * .7 + uTime * .45);
  p.y += wave * .15 * uIntensity;
  p += normalize(position + vec3(.01)) * uSpread * (1. + .18 * sin(aBand * 30. + uTime));
  vec4 view = modelViewMatrix * vec4(p, 1.);
  vec4 projected = projectionMatrix * view;
  vec2 delta = projected.xy / projected.w - uPointer;
  float influence = exp(-dot(delta, delta) * 13.);
  projected.xy += delta * influence * .16 * uIntensity * projected.w;
  gl_Position = projected;
  gl_PointSize = uPointSize * uDpr * (1. + .28 * sin(aBand * 14.));
  vBand = aBand;
  vDepth = clamp((view.z + 30.) / 12., .35, 1.);
}
