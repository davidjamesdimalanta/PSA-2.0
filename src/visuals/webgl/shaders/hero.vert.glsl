  precision highp float;

  attribute float aPointIndex;

  uniform float uTime;
  uniform float uFieldWidth;
  uniform float uFieldHeight;
  uniform float uAmplitude;
  uniform float uFrequencyZ;
  uniform float uCurrentDirection;
  uniform float uCurrentSpeed;
  uniform float uCurrentMeander;
  uniform float uCurrentSurfaceScale;
  uniform float uTwistX;
  uniform float uTwistY;
  uniform float uTwistZ;
  uniform float uTwistPowerX;
  uniform float uTwistPowerY;
  uniform float uTwistPowerZ;
  uniform float uPointSize;
  uniform vec3 uSourceScale;
  uniform vec3 uSourceRotation;
  uniform vec2 uCursor;
  uniform float uCursorInfluence;
  uniform float uCursorForceStrength;
  uniform float uCursorForceRadius;
  uniform float uViewportAspect;
  uniform sampler2D uWaterField;
  uniform float uWaterEnabled;

  float wrapValue(float value, float size) {
    return mod(value + size * 0.5, size) - size * 0.5;
  }

  vec3 rotateAxis(vec3 point, vec3 axis, float angle) {
    axis = normalize(axis);
    float sine = sin(angle);
    float cosine = cos(angle);
    return point * cosine
      + cross(axis, point) * sine
      + axis * dot(axis, point) * (1.0 - cosine);
  }

  vec3 rotateEuler(vec3 point, vec3 rotation) {
    point = rotateAxis(point, vec3(0.0, 0.0, 1.0), rotation.z);
    point = rotateAxis(point, vec3(0.0, 1.0, 0.0), rotation.y);
    return rotateAxis(point, vec3(1.0, 0.0, 0.0), rotation.x);
  }

  void main() {
    float angle = radians(uCurrentDirection);
    vec2 direction = vec2(cos(angle), sin(angle));
    vec2 perpendicular = vec2(-direction.y, direction.x);
    float phase = fract(sin(aPointIndex * 12.9898) * 43758.5453) * 6.28318531;
    float meander = sin(uTime * 0.65 + phase) * uCurrentMeander;

    float sourceX = position.x;
    float sourceZ = position.z;
    float flowX = wrapValue(
      sourceX + direction.x * uTime * uCurrentSpeed + perpendicular.x * meander,
      uFieldWidth
    );
    float flowZ = wrapValue(
      sourceZ + direction.y * uTime * uCurrentSpeed + perpendicular.y * meander,
      uFieldHeight
    );
    float u = flowX / uFieldWidth + 0.5;
    float v = flowZ / uFieldHeight + 0.5;

    float curve = pow(max(4.0 * u * (1.0 - u), 0.0), 9.5);
    float foldRadius = uFieldHeight * (0.01 - 0.005 * curve);
    float foldLimit = uFieldHeight * 0.04;
    float foldAxis = flowZ;
    float foldHeight = 0.0;

    if (foldAxis < -foldLimit) {
      foldHeight += foldRadius;
    } else if (foldAxis < foldLimit) {
      float foldProgress = (foldAxis + foldLimit) / (foldLimit * 2.0);
      foldHeight = cos(foldProgress * 3.14159265) * foldRadius;
      foldAxis = cos(-1.57079633 + foldProgress * 3.14159265)
        * foldRadius - foldLimit;
    } else {
      foldHeight -= foldRadius;
      foldAxis = -foldAxis;
    }

    foldAxis += uFieldHeight * 0.25;
    float wave = (
      sin(flowX * uCurrentSurfaceScale)
      + cos(foldAxis * uFrequencyZ) * 0.65
    ) * uAmplitude * 0.52;

    vec3 transformed = vec3(flowX, foldHeight + wave, foldAxis);
    float twistA = exp2(-exp2(uTwistPowerY) * pow(v, uTwistPowerY));
    float twistB = exp2(-exp2(uTwistPowerX) * pow(u, uTwistPowerX));
    float twistC = exp2(-exp2(uTwistPowerZ) * pow(u, uTwistPowerZ));
    transformed = rotateAxis(
      transformed,
      vec3(0.5, 0.0, 0.5),
      uTwistY * twistA
    );
    transformed = rotateAxis(
      transformed,
      vec3(0.0, 0.5, 0.5),
      uTwistX * twistB
    );
    transformed = rotateAxis(
      transformed,
      vec3(0.5, 0.0, 0.5),
      uTwistZ * twistC
    );
    transformed = rotateEuler(transformed * uSourceScale, uSourceRotation);

    vec4 viewPosition = modelViewMatrix * vec4(transformed, 1.0);
    vec4 clipPosition = projectionMatrix * viewPosition;
    vec2 screenPosition = clipPosition.xy / max(abs(clipPosition.w), 0.0001);
    vec2 delta = screenPosition - uCursor;
    vec2 measured = vec2(delta.x * uViewportAspect, delta.y);
    float cursorDistance = length(measured);
    float falloff = 1.0 - smoothstep(
      0.0,
      max(uCursorForceRadius, 0.0001),
      cursorDistance
    );
    measured /= max(cursorDistance, 0.0001);
    measured.x /= max(uViewportAspect, 0.0001);
    vec2 repelOffset = measured
      * falloff
      * falloff
      * uCursorForceStrength
      * uCursorInfluence;
    vec2 waterUv = clamp(screenPosition * 0.5 + 0.5, 0.001, 0.999);
    vec2 waterOffset = texture2D(uWaterField, waterUv).xy;
    float waterSpeed = length(waterOffset);
    if (waterSpeed > 0.11) waterOffset *= 0.11 / waterSpeed;
    waterOffset *= 0.82 * uWaterEnabled;
    clipPosition.xy += (repelOffset + waterOffset) * clipPosition.w;

    gl_Position = clipPosition;
    gl_PointSize = uPointSize;
    applyAnchoredCursor(gl_Position, gl_PointSize, 1.0);
}
