uniform vec3 tint;
varying float a;
void main() {
  if (a < 0.025) discard;
  gl_FragColor = vec4(tint, a * 0.62);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
