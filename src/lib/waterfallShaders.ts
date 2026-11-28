export const waterfallShaders = {
  vertex: `attribute vec3 aTarget;
attribute vec3 aChartColor;
attribute float aChartAlpha;
uniform vec3 uColorOpacity;
attribute float aChartTopEdge;
attribute float aChartMarker;
attribute float aSeriesType;
uniform vec2 uSeriesPointSize;
attribute float aTargetKind;
attribute float aRampDot;
attribute float aRampEdgeDot;
uniform vec3 uHighlightColor;
attribute float aOreGrade;
uniform vec3 uOreOpacity;
attribute vec2 aMultiplicity;
uniform float uMorph;
uniform float uKeepSeriesColor;
uniform float uPointSize;
uniform float uPixelRatio;
uniform vec2 uCursor;
uniform float uCursorInfluence;
uniform float uCursorStrength;
uniform float uCursorRadius;
uniform float uAspect;
uniform vec3 uOreColor;
uniform vec3 uStructureColor;
varying vec3 vColor;
varying float vColorAlpha;
varying float vMultiplicity;
varying float vGradeOpacity;
varying float vEdgeOpacity;

void main() {
  vec3 p = mix(position, aTarget, uMorph);
  p.z += sin(uMorph * 3.14159265) * sin(position.x * 0.7) * 0.65;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vec2 offset = gl_Position.xy / gl_Position.w - uCursor;
  offset.x *= uAspect;
  float distanceToCursor = length(offset);
  float falloff = 1.0 - smoothstep(0.0, uCursorRadius, distanceToCursor);
  vec2 push = offset / max(distanceToCursor, 0.0001) * falloff * falloff * uCursorStrength * uCursorInfluence;
  push.x /= uAspect;
  gl_Position.xy += push * gl_Position.w;
  gl_PointSize = mix(uPointSize, mix(uSeriesPointSize.x, uSeriesPointSize.y, aSeriesType), uKeepSeriesColor) * uPixelRatio
    * (1.0 + aChartMarker * (1.0 - smoothstep(0.0, 0.2, uMorph)));
  vec3 destinationColor = mix(uOreColor, uStructureColor, aTargetKind);
  // "ramp dots" are the only orange points on the stacked-area mine target.
  destinationColor = mix(destinationColor, mix(uOreColor, uHighlightColor, aRampDot), uKeepSeriesColor);
  vColor = mix(aChartColor, destinationColor, uMorph);
  float destinationAlpha = mix(uColorOpacity.x, uColorOpacity.z, aTargetKind);
  destinationAlpha = mix(destinationAlpha, mix(uColorOpacity.x, uColorOpacity.y, aRampDot), uKeepSeriesColor);
  vColorAlpha = mix(aChartAlpha, destinationAlpha, clamp(uMorph, 0.0, 1.0));
  vEdgeOpacity = 1.0 - uKeepSeriesColor * (aChartTopEdge * (1.0 - smoothstep(0.0, 0.2, uMorph))
    + aRampEdgeDot * smoothstep(0.8, 1.0, uMorph));
  float oreAlpha = mix(uOreOpacity.x, uOreOpacity.y, pow(clamp(aOreGrade, 0.0, 1.0), uOreOpacity.z));
  vGradeOpacity = mix(1.0, mix(oreAlpha, 1.0, aTargetKind), clamp(uMorph, 0.0, 1.0));
  // Co-located particles split from complete chart dots and coalesce on return.
  vMultiplicity = 1.0 + (aMultiplicity.x - 1.0) * (1.0 - smoothstep(0.0, 0.12, uMorph))
    + (aMultiplicity.y - 1.0) * smoothstep(0.88, 1.0, uMorph);
}
`,
  fragment: `varying vec3 vColor;
varying float vColorAlpha;
varying float vMultiplicity;
varying float vGradeOpacity;
varying float vEdgeOpacity;
uniform float uOpacity;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float alpha = (1.0 - smoothstep(0.34, 0.5, r)) * uOpacity * vColorAlpha * vGradeOpacity * vEdgeOpacity;
  if (alpha < 0.01) discard;
  // Normalize overlap without changing the appearance of the complete source grid.
  alpha = 1.0 - pow(1.0 - alpha, 1.0 / max(1.0, vMultiplicity));
  gl_FragColor = vec4(vColor, alpha);
  #include <colorspace_fragment>
}
`,
}
