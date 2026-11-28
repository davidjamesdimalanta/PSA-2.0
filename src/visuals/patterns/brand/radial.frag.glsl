uniform vec2 uResolution;
uniform float uCornerEnabled;
uniform vec2 uCorner;
uniform vec3 uSurface;
uniform vec2 uOffset;
uniform float uZoom;
uniform float uRotation;
uniform float uRadius;
uniform float uSoftness;
uniform float uGrain;
uniform float uGrainScale;
uniform float uDpr;
uniform float uSpectrum;
uniform float uWhiteSpectrum;
uniform float uPaired;
uniform float uTime;
uniform float uGridEnabled;
uniform float uGridOpacity;
uniform float uGridSpacing;
uniform float uGridWidth;
uniform vec3 uGridColor;
uniform vec2 uGridCursor;
uniform float uGridActivity;
uniform float uGridCursorRadius;
uniform float uGridCursorStrength;
uniform vec3 uGridCursorColor;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vUv - .5;
  p.x *= uResolution.x / uResolution.y;
  float c = cos(uRotation), s = sin(uRotation);
  p = mat2(c, -s, s, c) * p;
  vec2 drift = vec2(0.);
  float radius = uRadius;
  if (uPaired > .5) {
    float phase = uTime * 6.28318530718 / 32.;
    // The landing-page field crosses the copy slowly enough for its blend to read.
    // Other paired gradients retain their original travel and all share the same pace.
    float travel = uGridEnabled > .5 ? 4. : 1.;
    drift = vec2(sin(phase) * .055, (1. - cos(phase)) * .026) * travel;
    radius *= 1. + sin(phase) * .02;
  }
  p = (p - uOffset - drift) / uZoom;
  float d = length(p * vec2(.88, 1.));
  float glow = pow(max(0., 1. - d / uRadius), mix(3.5, .65, uSoftness));
  vec3 colour;
  float cornerField = 1.;
  if (uCornerEnabled > .5) {
    // Anchor to the viewport corner, independent of aspect ratio. Crop controls
    // move the origin in units of the shorter edge; the grid never moves.
    vec2 q = (vUv - uCorner) * uResolution / min(uResolution.x, uResolution.y);
    q = (q - uOffset) / uZoom;
    float reach = uRadius * (1. + sin(uTime * 6.28318530718 / 32.) * .02);
    cornerField = 1. - smoothstep(reach * (1. - uSoftness), reach, length(q));
    vec3 ink = mix(uPrimary, uSecondary, smoothstep(.5, 1., cornerField));
    colour = mix(uSurface, ink, pow(cornerField, 1.6));
  } else if (uWhiteSpectrum > .5) {
    // Four soft colour pools leave the white surface visible between them.
    vec2 q = p;
    float phase = uTime * .18;
    float scale = max(.25, uRadius * mix(.25, .55, uSoftness));
    float blue = exp(-dot(q - vec2(-.48 + sin(phase)*.08, .25), q - vec2(-.48 + sin(phase)*.08, .25)) / (scale*scale));
    float indigo = exp(-dot(q - vec2(.42, .3 + cos(phase)*.06), q - vec2(.42, .3 + cos(phase)*.06)) / (scale*scale));
    float turquoise = exp(-dot(q - vec2(-.32, -.36), q - vec2(-.32, -.36)) / (scale*scale));
    float orange = exp(-dot(q - vec2(.58, -.3), q - vec2(.58, -.3)) / (scale*scale));
    float total = blue + indigo + turquoise + orange;
    vec3 spectrum = (uPrimary*blue + uSecondary*indigo + uAccent*turquoise + uWarm*orange) / max(total, .001);
    colour = mix(vec3(1.), spectrum, clamp(total * .48, 0., .72));
  } else if (uPaired > .5) {
    float blend = 1. - smoothstep(radius * (1. - uSoftness), radius, d);
    colour = mix(uPrimary, uSecondary, blend);
  } else if (uSpectrum > .5) {
    // One broad warm radial field: no periodic bands, contours or distortion.
    vec3 cool = mix(uSecondary, uPrimary, smoothstep(.05, .46, glow));
    float warmth = smoothstep(.38, .95, glow);
    colour = mix(cool, uWarm, warmth);
    float sideLight = exp(-dot(p - vec2(-.7, .4), p - vec2(-.7, .4)) * 3.);
    colour = mix(colour, uAccent, sideLight * .16 * (1. - warmth));
  } else {
    colour = mix(uSecondary * .3, uPrimary, smoothstep(.0, .82, glow));
    colour = mix(colour, uAccent, pow(glow, 2.6) * .5);
  }
  gl_FragColor = vec4(colour, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Stationary, monochrome grain in display space keeps shadows and highlights consistent.
  vec2 pixel = floor(gl_FragCoord.xy / (uDpr * uGrainScale));
  float noise = hash(pixel) + hash(pixel + 47.13) - 1.;
  gl_FragColor.rgb = clamp(gl_FragColor.rgb + noise * uGrain * (uCornerEnabled > .5 ? cornerField : 1.), 0., 1.);
  if (uGridEnabled > .5) {
    // Unit normals give equal stroke widths at vertical and exact +/-30 degrees.
    // Their shared period matches the canonical grid's 1 : 2/sqrt(3) spacing.
    vec2 q = (vUv - .5) * uResolution;
    vec2 delta = q - uGridCursor * uResolution * .5;
    float reach = max(1., uGridCursorRadius);
    float influence = 1. - smoothstep(0., reach, length(delta));
    vec3 axes = vec3(q.x, dot(q, vec2(-.5, .86602540378)), dot(q, vec2(.5, .86602540378)));
    vec3 distances = abs(fract(axes / uGridSpacing + .5) - .5) * uGridSpacing;
    float distanceToGrid = min(distances.x, min(distances.y, distances.z));
    float aa = max(fwidth(distanceToGrid), .5);
    // The same damped radial response brightens and widens each centred stroke.
    // Clamp the response so hover never exceeds three times the authored line width.
    float highlight = clamp(influence * uGridActivity * uGridCursorStrength, 0., 1.);
    float width = uGridWidth * (1. + 2. * highlight);
    float line = 1. - smoothstep(width * .5 - aa, width * .5 + aa, distanceToGrid);
    vec3 ink = linearToOutputTexel(vec4(uGridColor, 1.)).rgb;
    vec3 highlightInk = linearToOutputTexel(vec4(uGridCursorColor, 1.)).rgb;
    vec3 strokeFill = mix(ink, highlightInk, highlight);
    float restingOpacity = uGridOpacity * (uCornerEnabled > .5 ? mix(.18, 1., cornerField) : 1.);
    float strokeOpacity = mix(restingOpacity, 1., highlight);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, strokeFill, line * strokeOpacity);
  }
}
