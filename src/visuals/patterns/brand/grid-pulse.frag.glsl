uniform vec2 uResolution;
uniform vec3 uSurface;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform float uGridOpacity;
uniform float uGridSpacing;
uniform float uGridWidth;
uniform float uIntensity;
uniform float uTime;
uniform int uGridPulseMode;
varying vec2 vUv;

const float TAU = 6.28318530718;

// Fixed lattice with unit normals for vertical and ±30° strokes.
vec3 gridAxes(vec2 point) {
  return vec3(point.x, dot(point, vec2(-.5, .8660254)), dot(point, vec2(.5, .8660254)));
}

void main() {
  vec2 point = (vUv - .5) * uResolution;
  vec3 axes = gridAxes(point);
  vec3 lines = floor(axes / uGridSpacing + .5);
  vec3 distanceToStroke = abs(axes - lines * uGridSpacing);
  vec3 antialias = max(.5 * fwidth(axes), vec3(.001));
  vec3 halfWidth = vec3(.5 * uGridWidth);
  vec3 stroke = 1. - smoothstep(halfWidth - antialias, halfWidth + antialias, distanceToStroke);
  float coverage = max(stroke.x, max(stroke.y, stroke.z));
  float axis = dot(vUv - .5, vec2(.82, -.57)) + .5;
  float gradient = smoothstep(.08, .92, axis);
  float pulse;

  if (uGridPulseMode == 0) {
    // Move the two-stop gradient through the stationary stroke mask.
    float sweep = .5 + .5 * cos(TAU * (axis - uTime / 9. - .64));
    gradient = 1. - smoothstep(.04, .96, sweep);
    pulse = coverage * (.28 + .72 * sweep);
  } else if (uGridPulseMode == 1) {
    // Send an expanding envelope across a fixed two-stop gradient.
    float radius = length((vUv - vec2(.73, .36)) * uResolution);
    float reach = length(uResolution * vec2(.73, .64));
    float front = mix(-.14, 1.15, fract(uTime / 8. + .46));
    float wave = 1. - smoothstep(.02, .15, abs(radius / reach - front));
    pulse = coverage * wave;
  } else if (uGridPulseMode == 2) {
    // Advance short strokes along each of the three line families.
    // Phase is constant along a line's normal and offsets adjacent tracks.
    vec3 along = gridAxes(vec2(-point.y, point.x));
    vec3 phase = fract((along - uTime * 72.) / (uGridSpacing * 7.)
      + lines * .381966 + vec3(.1, .45, .8));
    vec3 streak = 1. - smoothstep(vec3(.025), vec3(.14), abs(phase - .5));
    vec3 lit = stroke * streak;
    pulse = max(lit.x, max(lit.y, lit.z));
  } else if (uGridPulseMode == 3) {
    // Two diagonal wavefronts travel in opposite directions at the same speed.
    vec2 position = vUv - .5;
    float phase = TAU * uTime / 10.;
    vec2 bands = vec2(dot(position, vec2(.95, .65)), dot(position, vec2(.75, -.85)));
    vec2 waves = .5 + .5 * cos(TAU * (bands + vec2(.26, -.33)) + vec2(-phase, phase));
    waves = pow(waves, vec2(5.));
    float crossing = waves.x * waves.y;
    pulse = coverage * min(1., .76 * max(waves.x, waves.y) + .24 * crossing);
    gradient = mix(gradient, waves.y / max(.001, waves.x + waves.y), .78 * max(waves.x, waves.y));
  } else if (uGridPulseMode == 4) {
    // Each line family lights in sequence, shading through the same fixed gradient.
    vec3 light = .5 + .5 * cos(TAU * (uTime / 9. + axis * .28 + vec3(0., .333333, .666667)));
    vec3 lit = stroke * pow(light, vec3(3.));
    pulse = max(lit.x, max(lit.y, lit.z));
  } else {
    // The first two rounded line indices identify a vertex of all three families.
    vec2 vertex = vec2(lines.x, (lines.y + .5 * lines.x) / .8660254) * uGridSpacing;
    float beat = .5 + .5 * cos(TAU * (uTime / 6. + dot(lines.xy, vec2(.173, .379))));
    float bloom = pow(beat, 5.);
    // Stay within half a line spacing so the nearest-vertex lookup never clips a bloom.
    float reach = mix(.17, .48, beat);
    float halo = 1. - smoothstep(0., reach, length(point - vertex) / uGridSpacing);
    pulse = coverage * bloom * halo;
  }

  vec3 ink = mix(uPrimary, uSecondary, gradient);
  float opacity = uGridOpacity * clamp(.24 * coverage + uIntensity * .76 * pulse, 0., 1.);
  gl_FragColor = vec4(mix(uSurface, ink, opacity), 1.);
  #include <colorspace_fragment>
}
