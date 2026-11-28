  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vLight;
  varying float vEdge;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float distanceToCenter = length(centered);
    float circle = 1.0 - smoothstep(0.38, 0.5, distanceToCenter);
    if (circle < 0.01) discard;
    vec3 shaded = mix(uColor * 0.72, min(uColor * 1.1, vec3(1.0)), vLight);
    float alpha = circle * uOpacity * mix(0.55, 1.0, vEdge);
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(shaded, alpha);
  }
