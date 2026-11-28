uniform float uPointSize;
uniform vec3 uColor;
varying vec3 vColor;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uPointSize;
  vColor = uColor;
}
