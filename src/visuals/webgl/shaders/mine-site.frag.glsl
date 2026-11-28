uniform vec3 uColor;
uniform float uOpacity;
void main() {
  float distanceToCenter = length(gl_PointCoord - vec2(0.5));
  if (distanceToCenter > 0.5) discard;
  float alpha = 1.0 - smoothstep(0.32, 0.5, distanceToCenter);
  gl_FragColor = vec4(uColor, alpha * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
