attribute float reveal;
varying float a;
void main() {
  a = reveal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
