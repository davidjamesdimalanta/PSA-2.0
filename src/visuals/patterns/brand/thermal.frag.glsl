uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uZoom;
uniform float uRotation;
uniform vec2 uOffset;
uniform float uIntensity;
uniform float uSpread;
uniform float uDensity;
uniform vec3 uSurface;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453); }
void main() {
  vec2 q = (vUv - .5 - uOffset) / uZoom;
  q.x *= uResolution.x / uResolution.y;
  q = mat2(cos(uRotation), -sin(uRotation), sin(uRotation), cos(uRotation)) * q;
  q += length(uPointer) < 2. ? .025 * uPointer : vec2(0.);
  // Two warped, nested folds, rather than a generic radial gradient.
  vec2 p = q * 2.7;
  p.x += .21 * sin(p.y * 2.3 + uTime * .18);
  p.y += .17 * sin(p.x * 2. + uTime * .14);
  float a = length((p - vec2(.42, .21)) * vec2(.84, 1.15));
  float b = length((p + vec2(.85, .62)) * vec2(1.1, .88));
  float blend = clamp(.5 + .5 * (b - a) / .5, 0., 1.);
  float field = mix(b, a, blend) - .5 * blend * (1. - blend)
    + .08 * sin(p.x * 2.1 + p.y * 1.4 + uTime * .1);
  float fold = .5 + .5 * sin(field * (6.8 + uSpread * 4.) - uTime * .15);
  vec3 colour = mix(uSecondary, uPrimary, smoothstep(.08, .48, fold));
  colour = mix(colour, uAccent, smoothstep(.45, .72, fold));
  colour = mix(colour, uWarm, smoothstep(.72, .95, fold));
  float contour = pow(.5 + .5 * sin(field * uDensity * 2.2), 18.);
  colour *= 1. - contour * .09;
  float grain = hash(gl_FragCoord.xy) - .5;
  colour += grain * .035;
  colour = mix(uSurface, colour, clamp(uIntensity, 0., 1.));
  gl_FragColor = vec4(colour, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
