  precision highp float;

  attribute float aPointIndex;
  attribute vec2 aGridUv;
  uniform float uTime;
  uniform float uFieldWidth;
  uniform float uFieldHeight;
  uniform float uAmplitude;
  uniform float uFrequencyZ;
  uniform float uSecondaryNoise;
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
  uniform float uPixelRatio;
  uniform vec3 uSourceScale;
  uniform vec3 uSourceRotation;

  varying float vLight;
  varying float vEdge;

  vec2 hash(vec2 point) {
    point = vec2(
      dot(point, vec2(127.1, 311.7)),
      dot(point, vec2(269.5, 183.3))
    );
    return -1.0 + 2.0 * fract(sin(point) * 43758.5453123);
  }

  float simplexNoise(vec2 point) {
    const float K1 = 0.366025404;
    const float K2 = 0.211324865;
    vec2 cell = floor(point + (point.x + point.y) * K1);
    vec2 a = point - cell + (cell.x + cell.y) * K2;
    float selector = step(a.y, a.x);
    vec2 offset = vec2(selector, 1.0 - selector);
    vec2 b = a - offset + K2;
    vec2 c = a - 1.0 + 2.0 * K2;
    vec3 falloff = max(
      0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)),
      0.0
    );
    vec3 contribution = falloff * falloff * falloff * vec3(
      dot(a, hash(cell)),
      dot(b, hash(cell + offset)),
      dot(c, hash(cell + 1.0))
    );
    return dot(contribution, vec3(70.0));
  }

  mat3 rotationMatrix(vec3 axis, float angle) {
    axis = normalize(axis);
    float sine = sin(angle);
    float cosine = cos(angle);
    float oneMinusCosine = 1.0 - cosine;
    return mat3(
      oneMinusCosine * axis.x * axis.x + cosine,
      oneMinusCosine * axis.x * axis.y - axis.z * sine,
      oneMinusCosine * axis.z * axis.x + axis.y * sine,
      oneMinusCosine * axis.x * axis.y + axis.z * sine,
      oneMinusCosine * axis.y * axis.y + cosine,
      oneMinusCosine * axis.y * axis.z - axis.x * sine,
      oneMinusCosine * axis.z * axis.x - axis.y * sine,
      oneMinusCosine * axis.y * axis.z + axis.x * sine,
      oneMinusCosine * axis.z * axis.z + cosine
    );
  }

  vec3 rotateEulerXYZ(vec3 point, vec3 rotationDegrees) {
    vec3 rotation = rotationDegrees * 0.01745329252;
    point = rotationMatrix(vec3(0.0, 0.0, 1.0), -rotation.z) * point;
    point = rotationMatrix(vec3(0.0, 1.0, 0.0), -rotation.y) * point;
    point = rotationMatrix(vec3(1.0, 0.0, 0.0), -rotation.x) * point;
    return point;
  }

  float shaped(float value, float power) {
    return pow(max(value, 0.0001), max(power, 0.05));
  }

  void main() {
    vec3 transformed = position;
    vec2 sourceUv = aGridUv;
    float angle = uCurrentDirection * 0.01745329252;
    vec2 direction = vec2(cos(angle), sin(angle));
    vec2 perpendicular = vec2(-direction.y, direction.x);
    float phase = fract(sin(aPointIndex * 12.9898) * 43758.5453) * 6.28318531;
    vec2 span = vec2(uFieldWidth, uFieldHeight);
    vec2 flowPosition = position.xz
      + direction * (uTime * uCurrentSpeed)
      + perpendicular * sin(uTime * 0.65 + phase) * uCurrentMeander;
    flowPosition = mod(flowPosition + span * 0.5, span) - span * 0.5;
    transformed.xz = flowPosition;
    sourceUv = flowPosition / span + 0.5;

    vec2 reliefPosition = flowPosition;
    float primary = simplexNoise(vec2(
      reliefPosition.x * uCurrentSurfaceScale,
      reliefPosition.y * uFrequencyZ
    ));
    float detail = simplexNoise(
      vec2(
        reliefPosition.x * uCurrentSurfaceScale * 2.35,
        reliefPosition.y * uFrequencyZ * 1.72
      ) + vec2(4.7, -2.1)
    );
    float displacement = mix(primary, primary + detail * 0.38, uSecondaryNoise);
    transformed.y += displacement * uAmplitude;

    float shapeA = shaped(sourceUv.x, uTwistPowerY);
    float shapeB = shaped(sourceUv.y, uTwistPowerX);
    float shapeC = shaped(sourceUv.y, uTwistPowerZ);
    transformed = rotationMatrix(vec3(0.5, 0.0, 0.5), uTwistY * shapeA) * transformed;
    transformed = rotationMatrix(vec3(0.0, 0.5, 0.5), uTwistX * shapeB) * transformed;
    transformed = rotationMatrix(vec3(0.5, 0.0, 0.5), uTwistZ * shapeC) * transformed;

    transformed *= uSourceScale;
    transformed = rotateEulerXYZ(transformed, uSourceRotation);

    vLight = clamp(displacement * 0.22 + 0.68, 0.26, 1.0);
    vEdge = smoothstep(0.0, 0.16, sourceUv.x)
      * smoothstep(0.0, 0.16, sourceUv.y)
      * smoothstep(0.0, 0.16, 1.0 - sourceUv.x)
      * smoothstep(0.0, 0.16, 1.0 - sourceUv.y);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    gl_PointSize = uPointSize * uPixelRatio * mix(0.88, 1.14, vLight);
    applyAnchoredCursor(gl_Position, gl_PointSize, 1.0);
}
