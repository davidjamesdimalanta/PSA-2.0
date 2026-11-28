varying vec3 vColor;
varying float vOpacity;
void main() {
  float radius = length(gl_PointCoord - 0.5);
  float alpha = (1.0 - smoothstep(0.3, 0.5, radius)) * vOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor, alpha);
  #include <colorspace_fragment>
}
