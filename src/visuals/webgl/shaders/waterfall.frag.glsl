varying vec3 vColor;
varying float vVisibility;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float alpha = (1.0 - smoothstep(0.34, 0.5, r)) * vVisibility;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor, alpha);
  #include <colorspace_fragment>
}
