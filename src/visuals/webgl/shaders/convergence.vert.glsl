attribute vec3 aColor;
uniform float uPointSize;
varying vec3 vColor;
varying float vLogoDistance;
#ifdef CONNECTED_NEEDLE
  attribute vec3 aNeedleEndpoint;
  attribute float aNeedleFraction;
#endif
void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = uPointSize * 14.0 / max(5.0, -view.z);
  vColor = aColor;
  #ifdef ENDPOINT_DOT
    applyAnchoredCursorWithTether(gl_Position, gl_PointSize, 1.0, uAnchorStrength / 0.7);
  #endif
  #ifdef CONNECTED_NEEDLE
    vec4 restTip = projectionMatrix * modelViewMatrix * vec4(aNeedleEndpoint, 1.0);
    vec4 bentTip = restTip;
    float unusedPointSize = 1.0;
    applyAnchoredCursorWithTether(bentTip, unusedPointSize, 1.0, uAnchorStrength / 0.7);
    // Homogeneous interpolation keeps a straight needle attached to its moving
    // endpoint in perspective, with zero displacement at the central origin.
    gl_Position.xy += (bentTip.xy - restTip.xy) * aNeedleFraction;
  #endif
  // Fade follows the displaced line's actual view-space footprint.
  vLogoDistance = length(vec2(gl_Position.x / projectionMatrix[0][0], gl_Position.y / projectionMatrix[1][1] * 2.35));
}
