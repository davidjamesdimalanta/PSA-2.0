uniform vec3 lineColor;
uniform vec3 accentColor;
uniform float lineOpacity;
uniform float contourLayer;
varying float vReveal;
varying float vFootprint;
varying float vEdge;
void main() {
  float recede = smoothstep(GRID_RECEDE_START, GRID_RECEDE_END, vReveal) * vFootprint;
  float strength = mix(0.6 + vReveal * 1.4 * vFootprint, 0.1, recede);
  if (contourLayer > 0.5) strength *= smoothstep(0.08,0.30,vReveal);
  float alpha = lineOpacity * strength * vEdge;
  if (alpha < 0.001) discard;
  gl_FragColor = vec4(mix(lineColor,accentColor,vReveal*0.4),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
