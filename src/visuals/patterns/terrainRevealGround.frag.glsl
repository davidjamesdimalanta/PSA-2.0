uniform vec3 lineColor;
uniform float lineOpacity;
uniform vec4 terrainRevealBounds;
uniform float groundSpacing;
varying vec2 vGround;
void main() {
  vec2 node = (vGround - terrainRevealBounds.xy) / groundSpacing;
  vec3 axes = vec3(node.x, node.y, node.x - node.y);
  vec3 distanceToLine = abs(fract(axes + 0.5) - 0.5) / max(fwidth(axes), vec3(0.0001));
  float line = 1.0 - smoothstep(0.0, 1.0, min(min(distanceToLine.x, distanceToLine.y), distanceToLine.z));
  // Complete the existing finite grid's edge fade without covering its raised relief.
  float core = (1.0-smoothstep(8.1,9.0,abs(vGround.x))) * (1.0-smoothstep(5.2,6.0,abs(vGround.y)));
  float alpha = line * lineOpacity * 0.6 * (1.0 - core);
  if (alpha < 0.001) discard;
  gl_FragColor = vec4(lineColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
