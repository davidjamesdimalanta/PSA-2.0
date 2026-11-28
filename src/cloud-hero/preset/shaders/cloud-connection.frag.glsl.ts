export default `
  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vConnectionAlpha;

  void main() {
    float alpha = vConnectionAlpha * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`
