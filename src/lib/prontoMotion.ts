import type { SurfaceShape } from '../types'

export function isProntoSurface(shape: SurfaceShape) {
  return shape === 'insight' || shape === 'assetOrbit'
    || shape === 'supplyFlow' || shape === 'inventory'
}

// Shared by the Studio and standalone shader. Only the clock changes per frame;
// the grid UV and particle identity stay fixed through interrupted morphs.
export const prontoMotionShader = /* glsl */ `
  uniform float uMotifLanes;
  uniform float uMotifSpread;
  uniform float uMotifThickness;
  uniform float uMotifPulse;

  float insightHeight(float q) {
    float samplePosition = clamp(q, 0.0, 1.0) * max(uChartBarCount - 1.0, 1.0);
    float left = floor(samplePosition);
    float blend = smoothstep(0.0, 1.0, fract(samplePosition));
    float height = 0.0;
    for (int i = 0; i < 12; i++) {
      float enabled = 1.0 - step(uChartBarCount - 0.5, float(i));
      float weight = (1.0 - step(0.5, abs(float(i) - left))) * (1.0 - blend)
        + (1.0 - step(0.5, abs(float(i) - left - 1.0))) * blend;
      height += uChartBarHeights[i] * 0.01 * weight * enabled;
    }
    return height;
  }

  vec3 prontoPosition(vec2 uv, float pointIndex, out float highlight, out float visibility) {
    float lanes = max(2.0, uMotifLanes);
    float lane = min(floor(uv.y * lanes), lanes - 1.0);
    float across = (uv.y * lanes - lane) * 2.0 - 1.0;
    float laneCenter = lane - (lanes - 1.0) * 0.5;
    float travel = uTime * uCurrentSpeed * 0.16;
    float q = fract(uv.x * 0.9999 + travel);
    float spread = uMotifSpread;
    float thickness = uMotifThickness;
    highlight = 0.0;
    visibility = 1.0;

    if (uSurfaceMode < 7.5) {
      float seriesQ = clamp(q + sin(lane * 2.1) * 0.055, 0.0, 1.0);
      float h = insightHeight(seriesQ);
      float x = (q - 0.5) * uFieldWidth;
      float y = (h - 0.5) * uAmplitude + sin(lane * 1.9) * 0.4
        + across * across * thickness * 0.18;
      float z = laneCenter * uFieldHeight / lanes * spread + across * thickness;
      float pulse = pow(max(0.0, cos((q - travel * 1.7 + lane * 0.17) * 6.2831853)), 18.0);
      highlight = pulse * uMotifPulse;
      return vec3(x, y, z);
    }

    if (uSurfaceMode < 8.5) {
      float angle = (uv.x * 0.9999 + travel + lane * 0.06) * 6.2831853;
      float radiusX = uFieldWidth * 0.42 + across * thickness * 0.5;
      float radiusZ = uFieldHeight * 0.37 + across * thickness * 0.5;
      float tilt = laneCenter / max(lanes - 1.0, 1.0) * spread;
      vec3 ring = vec3(radiusX * cos(angle), laneCenter * 0.65 * spread,
        radiusZ * sin(angle));
      ring.yz = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * ring.yz;
      highlight = pow(max(0.0, cos(angle - lane * 1.4 - travel * 2.5)), 26.0)
        * uMotifPulse;
      return ring;
    }

    if (uSurfaceMode < 9.5) {
      float join = smoothstep(0.22, 0.8, q);
      float inlet = laneCenter * uFieldHeight / lanes * spread;
      float outlet = laneCenter * thickness * 2.25;
      float z = mix(inlet, outlet, join) + across * thickness;
      float y = (1.0 - join) * sin(lane * 2.4) * uAmplitude
        + sin(q * 3.14159265) * 0.45 + across * across * 0.12;
      highlight = pow(max(0.0, cos((q - travel * 1.5 + lane * 0.16) * 6.2831853)), 22.0)
        * uMotifPulse;
      return vec3((q - 0.5) * uFieldWidth, y, z);
    }

    // Hollow cuboid modules: six sampled faces, with no volume fill or meshes.
    float moduleIndex = mod(pointIndex, 16.0);
    float face = mod(floor(pointIndex / 16.0), 6.0);
    float sampleIndex = floor(pointIndex / 96.0);
    vec2 sampleUv = vec2(fract(sampleIndex * 0.61803398875),
      fract(sampleIndex * 0.75487766625)) * 2.0 - 1.0;
    // Reserve regular samples for crisp cuboid outlines instead of volume noise.
    if (mod(sampleIndex, 3.0) < 0.5) {
      float edgeIndex = floor(sampleIndex / 3.0);
      float edge = mod(edgeIndex, 4.0);
      float along = fract(floor(edgeIndex / 4.0) * 0.61803398875) * 2.0 - 1.0;
      sampleUv = edge < 2.0 ? vec2(edge < 0.5 ? -1.0 : 1.0, along)
        : vec2(along, edge < 2.5 ? -1.0 : 1.0);
    }
    vec3 local;
    vec3 faceNormal;
    if (face < 2.0) {
      local = vec3(face < 0.5 ? -1.0 : 1.0, sampleUv.x, sampleUv.y);
      faceNormal = vec3(local.x, 0.0, 0.0);
    } else if (face < 4.0) {
      local = vec3(sampleUv.x, face < 2.5 ? -1.0 : 1.0, sampleUv.y);
      faceNormal = vec3(0.0, local.y, 0.0);
    } else {
      local = vec3(sampleUv.x, sampleUv.y, face < 4.5 ? -1.0 : 1.0);
      faceNormal = vec3(0.0, 0.0, local.z);
    }
    vec3 viewNormal = normalize(mat3(modelViewMatrix) * rotateEulerXYZ(faceNormal, uSourceRotation));
    visibility = mix(0.035, 1.0, smoothstep(-0.05, 0.15, viewNormal.z));
    vec3 cell = vec3(mod(moduleIndex, 4.0) - 1.5,
      mod(floor(moduleIndex / 4.0), 2.0) - 0.5,
      floor(moduleIndex / 8.0) - 0.5);
    vec3 spacing = vec3(uFieldWidth / 4.3, 3.8, uFieldHeight / 2.4);
    vec3 centre = cell * spacing * spread;
    centre.y += sin(uTime * uCurrentSpeed * 2.0 - cell.x * 0.8) * uAmplitude * 0.15;
    highlight = pow(max(0.0, cos(cell.x * 0.95 - uTime * uCurrentSpeed * 2.0)), 16.0)
      * uMotifPulse;
    return centre + local * spacing * 0.36 * thickness;
  }
`;
