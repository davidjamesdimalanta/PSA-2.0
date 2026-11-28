export default `
  precision highp float;

  attribute float aPhase;
  attribute vec3 aBallPosition;
  uniform float uExpansion;
  uniform float uTime;
  uniform float uBreathing;
  uniform float uBreathingSpeed;
  uniform float uPointSize;

  void main() {
    float radius = max(length(position), 0.0001);
    float breath = sin(uTime * uBreathingSpeed + aPhase) * uBreathing;
    vec3 transformed = position + position / radius * breath;
    transformed = mix(aBallPosition, transformed, uExpansion);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    gl_PointSize = uPointSize * mix(0.5, 1.0, uExpansion);
    applyAnchoredCursor(gl_Position, gl_PointSize, 1.0);
}
`
