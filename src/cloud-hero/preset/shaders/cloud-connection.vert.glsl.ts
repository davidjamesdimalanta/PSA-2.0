export default `
  precision highp float;

  attribute vec3 aConnectionEnd;
  attribute float aConnectionAlong;
  attribute float aConnectionSide;
  attribute float aConnectionAlpha;
  uniform vec2 uResolution;
  uniform float uDiameter;
  varying float vConnectionAlpha;

  void main() {
    vConnectionAlpha = aConnectionAlpha;
    vec4 startClip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 endClip = projectionMatrix * modelViewMatrix * vec4(aConnectionEnd, 1.0);
    vec2 startNdc = startClip.xy / max(abs(startClip.w), 0.0001);
    vec2 endNdc = endClip.xy / max(abs(endClip.w), 0.0001);
    vec2 delta = (endNdc - startNdc) * uResolution;
    float segmentLength = max(length(delta), 0.0001);
    vec2 normal = vec2(-delta.y, delta.x) / segmentLength;
    vec4 clip = mix(startClip, endClip, aConnectionAlong);
    clip.xy += normal * aConnectionSide * uDiameter / uResolution * clip.w;
    gl_Position = clip;
  }
`
