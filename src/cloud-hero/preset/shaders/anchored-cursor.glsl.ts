export default `
// Each dot has a hidden vertical tether below its unperturbed screen position.
// Only its bend is stored; ambient motion continues to carry the hidden anchor.
attribute float aAnchorIndex;
uniform sampler2D uAnchorState;
uniform vec2 uAnchorSize, uAnchorPointer;
uniform float uAnchorPass, uAnchorEnabled, uAnchorActive;
uniform float uAnchorAspect, uAnchorRadius, uAnchorStrength;
uniform float uAnchorDelta, uAnchorReturn, uAnchorVelocity;
varying float vAnchorBend;

vec2 anchorUv() {
  return (vec2(mod(aAnchorIndex, uAnchorSize.x), floor(aAnchorIndex / uAnchorSize.x)) + 0.5) / uAnchorSize;
}

float readAnchorBend(vec2 uv) {
  vec2 packed = texture2D(uAnchorState, uv).rg;
  float bend = (packed.r + packed.g / 255.0) * 2.2 - 1.1;
  return abs(bend) < 0.0003 ? 0.0 : bend;
}

void applyAnchoredCursorWithTether(inout vec4 clip, inout float pointSize, float sourceForce, float tetherLength) {
  if (uAnchorEnabled < 0.5) return;
  vec2 uv = anchorUv();
  float bend = readAnchorBend(uv);
  if (uAnchorPass > 0.5) {
    vec2 rest = clip.xy / max(abs(clip.w), 0.0001);
    vec2 delta = vec2((rest.x - uAnchorPointer.x) * uAnchorAspect, rest.y - uAnchorPointer.y);
    float reach = max(uAnchorRadius, 0.0001);
    float falloff = pow(max(0.0, 1.0 - length(delta) / reach), 2.0);
    float side = delta.x < 0.0 ? -1.0 : 1.0;
    float target = clamp((side * 1.5 + uAnchorVelocity * 0.3) * falloff, -1.1, 1.1);
    target *= uAnchorActive * sourceForce;
    vAnchorBend = mix(bend, target, 1.0 - exp(-uAnchorReturn * uAnchorDelta));
    clip = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
    pointSize = 1.0;
    return;
  }
  // The tip moves sideways and drops as its hidden stem bends, like the flowers.
  vec2 rest = clip.xy / max(abs(clip.w), 0.0001);
  vec2 hiddenAnchor = rest - vec2(0.0, tetherLength);
  vec2 tip = hiddenAnchor + vec2(bend * tetherLength * 0.7 / max(uAnchorAspect, 0.0001), tetherLength * (1.0 - abs(bend) * 0.25));
  clip.xy += (tip - rest) * sourceForce * clip.w;
}

void applyAnchoredCursor(inout vec4 clip, inout float pointSize, float sourceForce) {
  float seed = fract(sin(aAnchorIndex * 91.173 + 1.0) * 43758.5453);
  applyAnchoredCursorWithTether(clip, pointSize, sourceForce, uAnchorStrength * mix(0.85, 1.15, seed) / 0.7);
}
`
