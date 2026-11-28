uniform float uOpacity;
uniform float uFadeInner;
uniform float uFadeRange;
uniform vec4 uBezier;
varying vec3 vColor;
varying float vLogoDistance;
float coordinate(float t, float a, float b) {
  float s = 1.0 - t;
  return 3.0*s*s*t*a + 3.0*s*t*t*b + t*t*t;
}
float fade(float x) {
  if (x <= 0.0) return 0.0;
  if (x >= 1.0) return 1.0;
  float low = 0.0, high = 1.0;
  for (int i = 0; i < 14; i++) {
    float t = (low + high) * 0.5;
    if (coordinate(t, uBezier.x, uBezier.z) < x) low = t; else high = t;
  }
  return coordinate((low + high) * 0.5, uBezier.y, uBezier.w);
}
void main() {
  float alpha = uOpacity * fade(clamp((vLogoDistance - uFadeInner) / uFadeRange, 0.0, 1.0));
  #ifdef ENDPOINT_DOT
    alpha *= 1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5));
  #endif
  if (alpha < 0.001) discard;
  gl_FragColor = vec4(vColor, alpha);
  #include <colorspace_fragment>
}
