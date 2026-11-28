attribute vec3 aChartColor;
uniform float uPointSize;
varying vec3 vColor;
varying float vVisibility;
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = clamp(uPointSize * 5.0 / max(1.0, -view.z), 1.0, uPointSize * 1.1);
  vColor = aChartColor;
  vVisibility = 1.0 - smoothstep(18.0, 45.0, -view.z);
}
