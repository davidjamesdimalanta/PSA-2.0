uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
varying float vLand;
varying vec3 vSurface;
float pool(vec3 centre, float spread) {
  vec3 delta = vSurface - normalize(centre);
  return exp(-dot(delta, delta) * spread);
}
void main() {
  float circle = 1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5));
  // Broad, globe-attached colour pools echo the existing radial studies.
  // Geography remains a continuous dot field as the palette turns with it.
  vec3 spectrum = mix(uPrimary, uSecondary, smoothstep(0.12, 0.85, pool(vec3(.7, .6, -.2), 2.8)));
  spectrum = mix(spectrum, uAccent, smoothstep(0.12, 0.85, pool(vec3(.45, -.55, .7), 3.4)));
  spectrum = mix(spectrum, uWarm, smoothstep(0.18, 0.85, pool(vec3(.9, .05, -.3), 4.0)));
  vec3 colour = mix(uPrimary * 0.55, spectrum, vLand);
  gl_FragColor = vec4(colour, mix(0.25, 1.0, vLand) * circle);
  #include <colorspace_fragment>
}
