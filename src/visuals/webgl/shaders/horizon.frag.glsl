uniform float uTime, uStatic, uMotion;
uniform float uCoreHeat, uCentreSeam, uSeamWidth;
uniform float uRunSpeed, uRunStretch, uRunSpread, uRunJitter, uTrailHold;
uniform float uPeriod, uLifetime, uTopLag, uRise, uFallStart;
uniform float uFlip0, uFlip1, uFlip2, uFlip3, uLeadIn, uTail;
uniform float uDipAt, uDipWidth, uDipDepth;
uniform float uBezierX1, uBezierY1, uBezierX2, uBezierY2;
uniform float uHollow, uGrain, uGain, uBlur, uGlow, uBlowOut, uOpacity, uPaletteMix;
uniform vec3 uGradientStops[6];
uniform int uStopCount;
varying vec3 vColor;
varying float vTexture, vSeed, vRail, vAlong, vAcross;

float noise(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cubic(float t, float a, float b) {
  float m = 1.0 - t;
  return 3.0 * m * m * t * a + 3.0 * m * t * t * b + t * t * t;
}
float ease(float x) {
  float low = 0.0, high = 1.0, t = 0.5;
  for (int i = 0; i < 10; i++) {
    t = (low + high) * 0.5;
    if (cubic(t, uBezierX1, uBezierX2) < x) low = t;
    else high = t;
  }
  return cubic(t, uBezierY1, uBezierY2);
}
vec3 palette(float progress) {
  float p = clamp(progress, 0.0, 1.0) * float(uStopCount - 1);
  vec3 color = uGradientStops[0];
  for (int i = 1; i < 6; i++) {
    if (i < uStopCount) color = mix(color, uGradientStops[i], clamp(p - float(i - 1), 0.0, 1.0));
  }
  return color;
}
float pulsePalette(float t) {
  // Alternate palette direction at the four editable flip times.
  if (t < uFlip0) return ease(clamp((t - uFlip0 + uLeadIn) / uLeadIn, 0.0, 1.0));
  if (t < uFlip1) return 1.0 - ease((t - uFlip0) / max(uFlip1 - uFlip0, 0.001));
  if (t < uFlip2) return ease((t - uFlip1) / max(uFlip2 - uFlip1, 0.001));
  if (t < uFlip3) return 1.0 - ease((t - uFlip2) / max(uFlip3 - uFlip2, 0.001));
  return ease(clamp((t - uFlip3) / uTail, 0.0, 1.0));
}
void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float radius = length(p);
  float distanceToEdge = radius;
  if (vTexture > 2.5 && vTexture < 3.5) distanceToEdge = abs(p.x) + abs(p.y);
  if (vTexture > 3.5 && vTexture < 4.5) distanceToEdge = max(abs(p.x), abs(p.y));
  float softness = max(fwidth(distanceToEdge), uBlur * 0.45);
  float dotAlpha = 1.0 - smoothstep(0.45 - softness, 0.45 + softness, distanceToEdge);
  if (vTexture > 0.5 && vTexture < 1.5) dotAlpha *= smoothstep(0.22 - softness, 0.22 + softness, radius);
  if (vTexture > 1.5 && vTexture < 2.5) dotAlpha *= mix(0.12, 1.0, step(0.38, noise(floor(p * 13.0) + vSeed * 19.0)));
  if (vTexture > 4.5) dotAlpha = exp(-radius * radius * 14.0) * (1.0 - smoothstep(0.65, 0.98, radius));
  dotAlpha *= mix(1.0, smoothstep(0.27, 0.35, distanceToEdge), uHollow);
  float halo = exp(-radius * radius * 5.0) * (1.0 - smoothstep(0.75, 1.0, radius)) * uGlow * 0.24;
  float alpha = dotAlpha + halo;

  float railOrder = (vRail + 1.0) * 0.5;
  float jitter = sin(railOrder * 171.0) * uRunJitter * 0.12;
  float clock = uTime / uPeriod * uRunSpeed;
  float phase = fract(clock - vAlong * uRunStretch - railOrder * uRunSpread + jitter);
  float progress = 0.5 - 0.5 * cos(phase * 6.283185);
  float visibility = 1.0;
  if (uMotion > 0.5 && uStatic < 0.5) {
    float age = fract(clock - vAlong * uTopLag - railOrder * uRunSpread + jitter);
    visibility = smoothstep(0.0, uRise, age) * (1.0 - smoothstep(uFallStart, uLifetime, age));
    if (uMotion < 1.5) visibility = mix(uTrailHold, 1.0, visibility);
    else {
      progress = pulsePalette(age);
      float dip = (age - uDipAt) / uDipWidth;
      visibility *= 1.0 - uDipDepth * exp(-dip * dip);
    }
  }
  float seam = 1.0 - uCentreSeam * (1.0 - smoothstep(0.0, uSeamWidth, abs(vRail)));
  vec3 color = mix(vColor, palette(progress), uPaletteMix);
  color = mix(color, vec3(1.0), uCoreHeat * 0.25 * (1.0 - abs(vAcross) * 0.6));
  color *= uGain * (1.0 + uBlowOut * 2.0);
  color += (noise(gl_FragCoord.xy + vSeed) - 0.5) * uGrain;
  alpha *= uOpacity * visibility * seam;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(max(color, vec3(0.0)), clamp(alpha, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
