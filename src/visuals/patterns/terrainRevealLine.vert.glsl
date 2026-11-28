attribute float targetHeight;
attribute float footprint;
varying float vReveal;
varying float vFootprint;
varying float vEdge;
void main() {
  vReveal = terrainRevealAt(terrainNodeUv(position.xz));
  vFootprint = footprint;
  vEdge = (1.0-smoothstep(8.1,9.0,abs(position.x))) * (1.0-smoothstep(5.2,6.0,abs(position.z)));
  vec3 p = position;
  p.y = targetHeight * terrainRevealElevation * vReveal + 0.012;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
}
