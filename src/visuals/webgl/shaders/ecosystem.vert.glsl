attribute vec3 aColor;
uniform float uPointSize;
varying vec3 vColor;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uPointSize;
  vColor = aColor;
}
