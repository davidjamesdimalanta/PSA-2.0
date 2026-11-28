const common = /* glsl */ `
uniform float uReveal;
uniform float uOpacity;
uniform vec3 uColor;
varying float vAlpha;
varying vec3 vColor;
`

export const icebergShaders = {
  lineVertex: common + /* glsl */ `
attribute vec3 aAdjacent;
attribute float aTrace;
void main() {
  float facing = (normalMatrix * normal).z;
  float adjacent = (normalMatrix * aAdjacent).z;
  float silhouette = step(facing * adjacent, 0.0);
  float start = 0.04 + aTrace * 0.39;
  vAlpha = smoothstep(start, start + 0.035, uReveal) * uOpacity;
  vAlpha *= silhouette * mix(0.85, 0.18, smoothstep(0.55, 1.0, uReveal));
  vColor = uColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,
  lineFragment: common + /* glsl */ `
void main() {
  if (vAlpha < 0.001) discard;
  gl_FragColor = vec4(vColor, vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
  dotVertex: common + /* glsl */ `
uniform float uPointSize;
uniform float uPixelRatio;
attribute float aTrace;
void main() {
  float start = 0.5 + aTrace * 0.3;
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float depth = clamp(0.5 + (viewPosition.z - center.z) / (10.0 * length(modelMatrix[0].xyz)), 0.0, 1.0);
  vAlpha = smoothstep(start, start + 0.2, uReveal) * uOpacity * mix(0.16, 0.9, depth);
  vColor = uColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uPointSize * uPixelRatio;
}
`,
  dotFragment: common + /* glsl */ `
void main() {
  float radius = length(gl_PointCoord - 0.5);
  float alpha = (1.0 - smoothstep(0.32, 0.5, radius)) * vAlpha;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
}
