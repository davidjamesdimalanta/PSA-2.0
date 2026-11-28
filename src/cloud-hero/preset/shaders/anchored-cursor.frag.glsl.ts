export default `
precision highp float;
varying float vAnchorBend;
void main() {
  // Two 8-bit channels keep smooth bend state without float render targets.
  float encoded = (clamp(vAnchorBend, -1.1, 1.1) + 1.1) / 2.2 * 255.0;
  gl_FragColor = vec4(floor(encoded) / 255.0, fract(encoded), 0.0, 1.0);
}
`
