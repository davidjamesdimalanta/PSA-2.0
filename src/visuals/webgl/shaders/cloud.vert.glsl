  precision highp float;

  attribute float aPhase;
  uniform float uTime;
  uniform float uBreathing;
  uniform float uBreathingSpeed;
  uniform float uPointSize;

  void main() {
    float radius = max(length(position), 0.0001);
    float breath = sin(uTime * uBreathingSpeed + aPhase) * uBreathing;
    vec3 transformed = position + position / radius * breath;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    gl_PointSize = uPointSize;
    applyAnchoredCursor(gl_Position, gl_PointSize, 1.0);
}
