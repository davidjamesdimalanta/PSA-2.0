uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
uniform float uPoints;
varying float vBand;
varying float vDepth;
void main() {
  float alpha = .78;
  if (uPoints > .5) {
    float d = length(gl_PointCoord - .5);
    alpha = 1. - smoothstep(.34, .5, d);
    if (alpha < .01) discard;
  }
  vec3 colour = mix(uSecondary, uPrimary, smoothstep(.0, .48, vBand));
  colour = mix(colour, uAccent, smoothstep(.48, .85, vBand));
  colour = mix(colour, uWarm, smoothstep(.93, 1., vBand) * .75);
  gl_FragColor = vec4(colour, alpha * vDepth);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
