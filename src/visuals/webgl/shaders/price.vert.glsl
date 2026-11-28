attribute vec3 aPrice;
attribute float aSeed;
uniform float uMorph;
uniform float uTime;
uniform float uPointSize;
uniform vec3 uGalaxyColor;
uniform vec3 uPriceColor;
varying vec3 vColor;
varying float vOpacity;

void main() {
  vec3 galaxy = position;
  float angle = uTime * 0.012;
  galaxy.xz = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * galaxy.xz;
  galaxy.y += sin(uTime * 0.22 + aSeed * 6.283) * 0.18;
  vec3 point = mix(galaxy, aPrice, uMorph);
  // A small curved path opens up the middle of the transformation.
  point.y += sin(uMorph * 3.141593) * sin(aSeed * 6.283) * 1.6;
  vec4 view = modelViewMatrix * vec4(point, 1.0);
  gl_Position = projectionMatrix * view;
  float size = mix(0.48 + aSeed * 0.75, 1.0, uMorph);
  gl_PointSize = max(1.0, uPointSize * size * 30.0 / -view.z);
  float depthFade = clamp(30.0 / -view.z, 0.35, 1.0);
  vOpacity = mix((0.32 + aSeed * 0.58) * depthFade, 0.95, uMorph);
  vColor = mix(uGalaxyColor, uPriceColor, uMorph);
}
