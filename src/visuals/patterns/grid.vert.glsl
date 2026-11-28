attribute vec3 color;
attribute float alpha;
varying vec3 c;
varying float a;
void main() {
  c = color;
  a = alpha;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
