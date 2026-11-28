uniform float uTime, uStatic, uPixelRatio, uAspect, uMaxPointSize;
uniform float uHorizonPosition, uBaseWidth, uFlareSpan, uFlareCurve;
uniform float uRailCount, uStrokeWidth, uOuterEdge;
uniform float uPointSize, uSizeVariation, uPointTaper;
uniform float uAmplitude, uFrequencyX, uFrequencyZ, uSecondaryNoise, uSpeed;
uniform float uCurrentSpeed, uCurrentMeander, uSway;
uniform float uTwistX, uTwistY, uTwistZ;
uniform float uCursorForceStrength, uCursorForceRadius, uCursorInfluence, uCursorMode;
uniform vec2 uCursor;
attribute vec3 aColor, aStyle;
varying vec3 vColor;
varying float vTexture, vSeed, vRail, vAlong, vAcross;

mat2 turn(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

void main() {
  float rail = position.x;
  float t = fract(position.y + uTime * uCurrentSpeed);
  float remaining = 1.0 - t;
  // Horizon's power-curve fan, directed from the top into a bottom focus.
  float halfWidth = uBaseWidth + uFlareSpan * pow(remaining, uFlareCurve);
  float strand = position.z * uStrokeWidth / uRailCount;
  float crossRail = rail * uOuterEdge + strand;
  vec3 p = vec3((uHorizonPosition - 0.5 + crossRail * halfWidth) * 2.0 * uAspect, 1.0 - t * 2.0, 0.0);
  float wave = sin(t * uFrequencyZ * 6.283185 + rail * uFrequencyX * 3.141593 + uTime * uSpeed);
  p.z += uAmplitude * wave * remaining;
  p.x += (uCurrentMeander * wave + uSway * sin(uTime * 0.7 + t * 4.0)) * remaining * uAspect;
  p.x += (aStyle.z - 0.5) * uSecondaryNoise * remaining;
  p.xy = turn(uTwistZ * t) * p.xy;
  p.xz = turn(uTwistY * t) * p.xz;
  p.yz = turn(uTwistX * t) * p.yz;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vec2 delta = clip.xy / clip.w - uCursor;
  delta.x *= uAspect;
  float d = length(delta);
  float radius = max(uCursorForceRadius * 2.0, 0.001);
  float influence = exp(-d * d / (radius * radius)) * uCursorInfluence * (1.0 - uStatic);
  float force = uCursorForceStrength * influence;
  if (uCursorMode > 0.5) force *= sin(d * 36.0 - uTime * 7.0);
  vec2 push = delta / max(d, 0.001) * force;
  push.x /= uAspect;
  clip.xy += push * clip.w;
  gl_Position = clip;
  float variation = 1.0 + (aStyle.z * 2.0 - 1.0) * uSizeVariation * 0.6;
  gl_PointSize = clamp(uPointSize * aStyle.x * variation * mix(1.0, 1.0 - uPointTaper, t)
    * sqrt(uStrokeWidth / 0.22) * uPixelRatio * 2.0, 1.0, uMaxPointSize);
  vColor = aColor;
  vTexture = aStyle.y;
  vSeed = aStyle.z;
  vRail = rail;
  vAlong = t;
  vAcross = position.z;
  applyAnchoredCursor(gl_Position, gl_PointSize, 1.0);
}
