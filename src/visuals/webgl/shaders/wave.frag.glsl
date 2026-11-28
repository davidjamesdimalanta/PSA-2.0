  precision highp float;

  uniform vec3 uColor;
  uniform vec3 uHighlightColor;
  uniform float uOpacity;
  uniform float uSurfaceMode;

  varying float vLight;
  varying float vEdge;
  varying float vFacing;
  varying vec2 vMapUv;
  varying float vHighlight;

  float wrappedDistance(float left, float right) {
    return mod(left - right + 0.5, 1.0) - 0.5;
  }

  float ellipse(vec2 point, vec2 center, vec2 radius, float angle) {
    vec2 delta = vec2(wrappedDistance(point.x, center.x), point.y - center.y);
    float sine = sin(angle);
    float cosine = cos(angle);
    vec2 rotated = mat2(cosine, -sine, sine, cosine) * delta;
    float distanceField = length(rotated / radius);
    return 1.0 - smoothstep(0.84, 1.08, distanceField);
  }

  float worldMask(vec2 uv) {
    float northAmerica = max(
      ellipse(uv, vec2(0.20, 0.69), vec2(0.115, 0.145), -0.45),
      ellipse(uv, vec2(0.255, 0.61), vec2(0.08, 0.095), -0.1)
    );
    northAmerica = max(northAmerica, ellipse(uv, vec2(0.285, 0.53), vec2(0.052, 0.038), -0.5));
    float southAmerica = max(
      ellipse(uv, vec2(0.35, 0.39), vec2(0.07, 0.14), 0.34),
      ellipse(uv, vec2(0.38, 0.25), vec2(0.047, 0.11), 0.18)
    );
    float greenland = ellipse(uv, vec2(0.42, 0.82), vec2(0.038, 0.062), -0.15);
    float europe = ellipse(uv, vec2(0.52, 0.67), vec2(0.067, 0.06), -0.1);
    float asia = max(
      ellipse(uv, vec2(0.64, 0.68), vec2(0.145, 0.10), 0.03),
      ellipse(uv, vec2(0.76, 0.62), vec2(0.13, 0.095), -0.2)
    );
    asia = max(asia, ellipse(uv, vec2(0.72, 0.54), vec2(0.085, 0.06), 0.22));
    float africa = max(
      ellipse(uv, vec2(0.535, 0.50), vec2(0.082, 0.125), -0.18),
      ellipse(uv, vec2(0.57, 0.38), vec2(0.055, 0.105), 0.16)
    );
    float australia = ellipse(uv, vec2(0.82, 0.31), vec2(0.077, 0.057), -0.15);
    float japan = ellipse(uv, vec2(0.88, 0.57), vec2(0.014, 0.038), -0.35);
    float antarctica = (1.0 - smoothstep(0.075, 0.105, uv.y))
      * (0.62 + 0.38 * sin(uv.x * 31.0));

    float land = max(max(northAmerica, southAmerica), max(greenland, europe));
    land = max(land, max(asia, africa));
    land = max(land, max(australia, japan));
    return clamp(max(land, antarctica), 0.0, 1.0);
  }

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float distanceToCenter = length(centered);
    float circle = 1.0 - smoothstep(0.38, 0.5, distanceToCenter);
    if (circle < 0.01) discard;

    float isGlobe = step(0.5, uSurfaceMode) * (1.0 - step(3.5, uSurfaceMode));
    float isMap = step(2.5, uSurfaceMode) * (1.0 - step(3.5, uSurfaceMode));
    float globeFacing = mix(1.0, smoothstep(-0.08, 0.34, vFacing), isGlobe);
    float mapSignal = mix(1.0, worldMask(vMapUv), isMap);
    float mapVisibility = mix(1.0, mix(0.055, 1.0, mapSignal), isMap);
    vec3 pointColor = mix(uColor, uHighlightColor, clamp(vHighlight, 0.0, 1.0));
    vec3 shaded = mix(pointColor * 0.72, min(pointColor * 1.1, vec3(1.0)), vLight);
    if (isMap > 0.5 && mapSignal < 0.5) shaded *= 0.72;
    float alpha = circle * uOpacity * mix(0.55, 1.0, vEdge) * globeFacing * mapVisibility;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(shaded, alpha);
  }
