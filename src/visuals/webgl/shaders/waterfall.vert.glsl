attribute vec3 aOre;
attribute vec3 aChartColor;
attribute float aChartVisibility;
uniform float uMorph;
uniform float uPointSize;
attribute vec3 aTargetColor;
varying vec3 vColor;
varying float vVisibility;

void main() {
  vec3 p = mix(position, aOre, uMorph);
  // Lift through depth during the transformation; both endpoints stay exact.
  p.z += sin(uMorph * 3.14159265) * sin(position.x * 0.7) * 0.65;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uPointSize * mix(0.7, 1.0, uMorph);
  vColor = mix(aChartColor, aTargetColor, uMorph);
  vVisibility = mix(aChartVisibility, 1.0, smoothstep(0.02, 0.35, uMorph));
}
