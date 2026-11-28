uniform float uSize;
uniform float uDpr;
attribute float aLand;
varying float vLand;
varying vec3 vSurface;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vSurface = normalize(position);
  vLand = aLand;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uDpr * mix(0.55, 1.0, aLand) * (5.4 / -mv.z);
}
