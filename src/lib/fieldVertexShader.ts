import { prontoMotionShader } from './prontoMotion'

export const vertexShader = /* glsl */ `
  precision highp float;

  attribute vec2 aGridUv;
  attribute float aPointIndex;
  attribute vec2 aGeoCoordinate;
  attribute vec3 aMorphTarget;
  attribute vec3 aTargetNormal;
  attribute float aSourceHighlight;
  attribute float aTargetHighlight;

  uniform float uTime;
  uniform float uSpeed;
  uniform float uSurfaceMode;
  uniform float uMotionMode;
  uniform float uStripeFold;
  uniform float uPointCount;
  uniform float uGlobeRadius;
  uniform float uFieldWidth;
  uniform float uFieldHeight;
  uniform float uAmplitude;
  uniform float uFrequencyX;
  uniform float uFrequencyZ;
  uniform float uSecondaryNoise;
  uniform float uCurrentDirection;
  uniform float uCurrentSpeed;
  uniform float uCurrentMeander;
  uniform float uCurrentSurfaceScale;
  uniform float uCloudBreathing;
  uniform float uCloudBreathingSpeed;
  uniform vec4 uTerrainPeaks[12];
  uniform float uTerrainPeakCount;
  uniform float uTerrainBlend;
  uniform float uTerrainPulseAmount;
  uniform float uTerrainPulseSpeed;
  uniform float uTerrainVerticalSpan;
  uniform float uChartBarHeights[12];
  uniform float uChartBarCount;
  uniform float uChartWidth;
  uniform float uChartDepth;
  uniform float uTwistX;
  uniform float uTwistY;
  uniform float uTwistZ;
  uniform float uTwistPowerX;
  uniform float uTwistPowerY;
  uniform float uTwistPowerZ;
  uniform float uPointSize;
  uniform float uPixelRatio;
  uniform float uMorphProgress;
  uniform float uTruckTarget;
  uniform sampler2D uTruckDepth;
  uniform float uTruckOcclusionEnabled;
  uniform float uTruckDepthBias;
  uniform vec3 uSourceScale;
  uniform vec3 uSourceRotation;
  uniform vec3 uMorphRotation;
  uniform vec3 uMorphOffset;
  uniform vec4 uMorphBezier;
  uniform vec2 uCursor;
  uniform float uCursorInfluence;
  uniform float uCursorForceStrength;
  uniform float uCursorForceRadius;
  uniform sampler2D uWaterField;
  uniform float uWaterEnabled;
  uniform float uWaterFieldMix;
  uniform float uWaterSnapshotActive;
  uniform mat4 uWaterSnapshotModelViewProjection;
  uniform mat3 uWaterSnapshotViewToLocal;
  uniform vec2 uWaterSnapshotProjectionScale;
  uniform float uCursorWaterStrength;
  uniform float uCursorWaterRadius;
  uniform float uCursorWaterDecay;
  uniform float uCursorWaterTrailCurl;
  uniform float uCursorWaterTrailCount;
  uniform vec4 uCursorWaterTrail[12];
  uniform vec2 uCursorWaterTrailVelocity[12];
  uniform float uViewportAspect;

  varying float vLight;
  varying float vEdge;
  varying float vFacing;
  varying vec2 vMapUv;
  varying float vHighlight;
  varying float vTerrainVisibility;
  varying float vTerrainSource;
  varying float vTargetVisibility;

  vec2 hash(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float simplexNoise(vec2 p) {
    const float K1 = 0.366025404;
    const float K2 = 0.211324865;
    vec2 i = floor(p + (p.x + p.y) * K1);
    vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x);
    vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0 * K2;
    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * vec3(
      dot(a, hash(i)),
      dot(b, hash(i + o)),
      dot(c, hash(i + 1.0))
    );
    return dot(n, vec3(70.0));
  }

  mat3 rotationMatrix(vec3 axis, float angle) {
    axis = normalize(axis);
    float s = sin(angle);
    float c = cos(angle);
    float oc = 1.0 - c;
    return mat3(
      oc * axis.x * axis.x + c,
      oc * axis.x * axis.y - axis.z * s,
      oc * axis.z * axis.x + axis.y * s,
      oc * axis.x * axis.y + axis.z * s,
      oc * axis.y * axis.y + c,
      oc * axis.y * axis.z - axis.x * s,
      oc * axis.z * axis.x - axis.y * s,
      oc * axis.y * axis.z + axis.x * s,
      oc * axis.z * axis.z + c
    );
  }

  vec3 rotateEulerXYZ(vec3 point, vec3 rotationDegrees) {
    vec3 rotation = rotationDegrees * 0.01745329252;
    // Match THREE.Euler's default XYZ matrix. rotationMatrix is transposed
    // relative to Three's positive axis-angle convention, hence the signs.
    point = rotationMatrix(vec3(0.0, 0.0, 1.0), -rotation.z) * point;
    point = rotationMatrix(vec3(0.0, 1.0, 0.0), -rotation.y) * point;
    point = rotationMatrix(vec3(1.0, 0.0, 0.0), -rotation.x) * point;
    return point;
  }

  float shaped(float value, float power) {
    return pow(max(value, 0.0001), max(power, 0.05));
  }

  float cubicBezierCoordinate(float parameter, float first, float second) {
    float inverse = 1.0 - parameter;
    return 3.0 * inverse * inverse * parameter * first
      + 3.0 * inverse * parameter * parameter * second
      + parameter * parameter * parameter;
  }

  float cubicBezierSlope(float parameter, float first, float second) {
    float inverse = 1.0 - parameter;
    return 3.0 * inverse * inverse * first
      + 6.0 * inverse * parameter * (second - first)
      + 3.0 * parameter * parameter * (1.0 - second);
  }

  float easeMorph(float value) {
    float progress = clamp(value, 0.0, 1.0);
    float parameter = progress;

    for (int iteration = 0; iteration < 5; iteration++) {
      float error = cubicBezierCoordinate(
        parameter,
        uMorphBezier.x,
        uMorphBezier.z
      ) - progress;
      float slope = cubicBezierSlope(
        parameter,
        uMorphBezier.x,
        uMorphBezier.z
      );
      if (abs(slope) > 0.0001) {
        parameter = clamp(parameter - error / slope, 0.0, 1.0);
      }
    }

    return cubicBezierCoordinate(parameter, uMorphBezier.y, uMorphBezier.w);
  }

  vec3 fibonacciSphere(float pointIndex, float pointCount, float rotation) {
    float normalizedIndex = (pointIndex + 0.5) / pointCount;
    float y = 1.0 - normalizedIndex * 2.0;
    float radiusAtY = sqrt(max(0.0, 1.0 - y * y));
    float longitude = pointIndex * 2.39996323 + rotation;
    return vec3(cos(longitude) * radiusAtY, y, sin(longitude) * radiusAtY);
  }

  vec3 gridSphere(vec2 uv, float rotation) {
    float longitude = (uv.x - 0.5) * 6.28318531 + rotation;
    float latitude = (uv.y - 0.5) * 2.95309709;
    float latitudeRadius = cos(latitude);
    return vec3(
      cos(longitude) * latitudeRadius,
      sin(latitude),
      sin(longitude) * latitudeRadius
    );
  }

  vec3 geographicSphere(vec2 coordinate) {
    float longitude = coordinate.x * 0.01745329252;
    float latitude = coordinate.y * 0.01745329252;
    float latitudeRadius = cos(latitude);
    return vec3(
      cos(longitude) * latitudeRadius,
      sin(latitude),
      -sin(longitude) * latitudeRadius
    );
  }

  float chartBlanketHeight(vec2 point) {
    float maximumHeight = min(uChartWidth, uChartDepth) * 0.78;
    float baseline = -maximumHeight * 0.08;
    float chartSpan = uChartWidth * 0.76;
    float stride = chartSpan / max(uChartBarCount, 1.0);
    float halfDepth = uChartDepth * 0.25;
    float drapeDistance = stride * 0.5;
    float weightedHeight = 0.0;
    float totalWeight = 0.0;

    for (int barIndex = 0; barIndex < 12; barIndex++) {
      float enabled = 1.0 - step(uChartBarCount - 0.5, float(barIndex));
      float centreX = -chartSpan * 0.5 + (float(barIndex) + 0.5) * stride;
      float weight = max(1.0 - abs(point.x - centreX) / stride, 0.0)
        * enabled;
      float barTop = uChartBarHeights[barIndex] * 0.01 * maximumHeight;
      weightedHeight += barTop * weight;
      totalWeight += weight;
    }

    float top = weightedHeight / max(totalWeight, 0.0001)
      + maximumHeight * 0.035;
    vec2 footprintOffset = abs(point)
      - vec2(chartSpan * 0.5, halfDepth);
    float footprintDistance = length(max(footprintOffset, 0.0))
      + min(max(footprintOffset.x, footprintOffset.y), 0.0);
    float support = 1.0 - smoothstep(0.0, drapeDistance, footprintDistance);

    return mix(baseline, top, support);
  }

  ${prontoMotionShader}

  void main() {
    float time = uTime * uSpeed;
    vec3 transformed = position;
    float motifVisibility = 1.0;
    float displacement = 0.0;
    vec2 sourceUv = aGridUv;
    vFacing = 1.0;
    vMapUv = aGridUv;
    vTerrainVisibility = 1.0;
    vTerrainSource = 0.0;

    if (uSurfaceMode < 0.5) {
      float primary;
      float detail;

      if (uMotionMode > 0.5) {
        float angle = uCurrentDirection * 0.01745329252;
        vec2 direction = vec2(cos(angle), sin(angle));
        vec2 perpendicular = vec2(-direction.y, direction.x);
        float phase = fract(sin(aPointIndex * 12.9898) * 43758.5453) * 6.28318531;
        vec2 span = vec2(uFieldWidth, uFieldHeight);
        vec2 flowPosition = position.xz
          + direction * (uTime * uCurrentSpeed)
          + perpendicular * sin(uTime * 0.65 + phase) * uCurrentMeander;
        flowPosition = mod(flowPosition + span * 0.5, span) - span * 0.5;
        transformed.xz = flowPosition;
        sourceUv = flowPosition / span + 0.5;

        vec2 reliefPosition = flowPosition;
        if (uStripeFold > 0.5) {
          float stripeCurve = pow(
            max(4.0 * sourceUv.x * (1.0 - sourceUv.x), 0.0),
            9.5
          );
          float foldRadius = uFieldHeight * (0.01 - 0.005 * stripeCurve);
          float foldLimit = uFieldHeight * 0.04;
          float foldAxis = flowPosition.y;
          float foldHeight = 0.0;

          if (foldAxis < -foldLimit) {
            foldHeight += foldRadius;
          } else if (foldAxis < foldLimit) {
            float foldProgress = (foldAxis + foldLimit) / (foldLimit * 2.0);
            foldHeight = cos(foldProgress * 3.14159265) * foldRadius;
            foldAxis = cos(-1.57079633 + foldProgress * 3.14159265)
              * foldRadius - foldLimit;
          } else {
            foldHeight -= foldRadius;
            foldAxis = -foldAxis;
          }

          foldAxis += uFieldHeight * 0.25;
          transformed = vec3(flowPosition.x, foldHeight, foldAxis);
          reliefPosition = transformed.xz;
        }

        primary = simplexNoise(vec2(
          reliefPosition.x * uCurrentSurfaceScale,
          reliefPosition.y * uFrequencyZ
        ));
        detail = simplexNoise(
          vec2(
            reliefPosition.x * uCurrentSurfaceScale * 2.35,
            reliefPosition.y * uFrequencyZ * 1.72
          ) + vec2(4.7, -2.1)
        );
      } else {
        primary = simplexNoise(vec2(
          position.x * uFrequencyX + time,
          position.z * uFrequencyZ + time * 0.78
        ));
        detail = simplexNoise(vec2(
          position.x * uFrequencyX * 2.35 - time * 0.42,
          position.z * uFrequencyZ * 1.72 + time * 0.31
        ));
      }

      displacement = mix(primary, primary + detail * 0.38, uSecondaryNoise);
      transformed.y += displacement * uAmplitude;

      float motion = uMotionMode > 0.5
        ? 0.0
        : simplexNoise(vec2(sourceUv.y * 2.0, time * 0.28));
      float shapeA = uStripeFold > 0.5
        ? exp2(-exp2(uTwistPowerY) * pow(sourceUv.y, uTwistPowerY))
        : shaped(sourceUv.x, uTwistPowerY);
      float shapeB = uStripeFold > 0.5
        ? exp2(-exp2(uTwistPowerX) * pow(sourceUv.x, uTwistPowerX))
        : shaped(sourceUv.y, uTwistPowerX);
      float shapeC = uStripeFold > 0.5
        ? exp2(-exp2(uTwistPowerZ) * pow(sourceUv.x, uTwistPowerZ))
        : shaped(sourceUv.y, uTwistPowerZ);
      float twistA = uTwistY * shapeA;
      float twistB = (uTwistX - motion * 0.08) * shapeB;
      float twistC = uTwistZ * shapeC;
      float twistDirection = uStripeFold > 0.5 ? -1.0 : 1.0;

      transformed = rotationMatrix(
        vec3(0.5, 0.0, 0.5),
        twistA * twistDirection
      ) * transformed;
      transformed = rotationMatrix(
        vec3(0.0, 0.5, 0.5),
        twistB * twistDirection
      ) * transformed;
      transformed = rotationMatrix(
        vec3(0.5, 0.0, 0.5),
        twistC * twistDirection
      ) * transformed;
    } else if (uSurfaceMode < 3.5) {
      float globeRotation = time * 0.72;
      vec3 baseNormal = uSurfaceMode < 1.5
        ? fibonacciSphere(aPointIndex, uPointCount, 0.0)
        : uSurfaceMode < 2.5
          ? gridSphere(aGridUv, 0.0)
          : geographicSphere(aGeoCoordinate);
      vec3 sphereNormal = rotationMatrix(vec3(0.0, 1.0, 0.0), globeRotation)
        * baseNormal;

      float primary = simplexNoise(vec2(
        sphereNormal.x * 6.0 * uFrequencyX + time * 0.6,
        sphereNormal.y * 6.0 * uFrequencyZ - time * 0.45
      ));
      float detail = simplexNoise(vec2(
        sphereNormal.z * 13.0 * uFrequencyX - time * 0.2,
        sphereNormal.y * 11.0 * uFrequencyZ + time * 0.24
      ));
      displacement = mix(primary, primary + detail * 0.34, uSecondaryNoise);
      transformed = sphereNormal * (uGlobeRadius + displacement * uAmplitude);

      vec3 sourceNormal = rotateEulerXYZ(sphereNormal, uSourceRotation);
      vec3 viewNormal = normalize(mat3(modelViewMatrix) * sourceNormal);
      vFacing = viewNormal.z;
      if (uSurfaceMode > 2.5) {
        vMapUv = vec2(
          fract(aGeoCoordinate.x / 360.0 + 0.5),
          aGeoCoordinate.y / 180.0 + 0.5
        );
      } else {
        float longitude = atan(baseNormal.z, baseNormal.x) / 6.28318531 + 0.5;
        float latitude = asin(clamp(baseNormal.y, -1.0, 1.0)) / 3.14159265 + 0.5;
        vMapUv = vec2(fract(longitude), latitude);
      }
    } else if (uSurfaceMode < 4.5) {
      float particlePhase = fract(sin(aPointIndex * 91.173) * 43758.5453) * 6.28318531;
      float breathe = sin(uTime * uCloudBreathingSpeed + particlePhase)
        * uCloudBreathing;
      transformed += normalize(transformed + vec3(0.0001)) * breathe;
      displacement = breathe;
    } else if (uSurfaceMode < 5.5) {
      // The 2D circle union becomes a volumetric sphere union. Each centre is
      // constrained to the X-Z editing plane while the lattice supplies Y.
      float terrainInfluence = 0.0;

      for (int peakIndex = 0; peakIndex < 12; peakIndex++) {
        float enabled = 1.0 - step(uTerrainPeakCount - 0.5, float(peakIndex));
        vec4 peak = uTerrainPeaks[peakIndex];
        float radius = max(
          peak.z * 0.01 * min(uFieldWidth, uFieldHeight),
          0.001
        );
        vec3 centre = vec3(
          (peak.x * 0.01 - 0.5) * uFieldWidth,
          0.0,
          (peak.y * 0.01 - 0.5) * uFieldHeight
        );
        float pulseWave = 0.5 + 0.5 * sin(
          uTime * uTerrainPulseSpeed * 6.28318531 + peak.w
        );
        float pulse = pow(pulseWave, 8.0) * uTerrainPulseAmount * 0.01;
        float currentRadius = radius * (1.0 + pulse);
        float distanceToPeak = distance(position, centre);
        float blendDistance = max(
          currentRadius * uTerrainBlend * 0.01,
          0.0001
        );
        float contribution = 1.0 - smoothstep(
          currentRadius - blendDistance,
          currentRadius,
          distanceToPeak
        );
        terrainInfluence = max(terrainInfluence, contribution * enabled);
      }

      transformed = position;
      vTerrainVisibility = terrainInfluence;
      vTerrainSource = 1.0;
      displacement = mix(
        0.45,
        1.45,
        clamp(position.y / max(uTerrainVerticalSpan, 0.0001) + 0.5, 0.0, 1.0)
      );
    } else if (uSurfaceMode < 6.5) {
      float phase = fract(sin(aPointIndex * 12.9898) * 43758.5453) * 6.28318531;
      vec2 span = vec2(uFieldWidth, uFieldHeight);
      vec2 flowPosition = position.xz + vec2(
        uTime * uCurrentSpeed,
        sin(uTime * 0.65 + phase) * uCurrentMeander
      );
      flowPosition = mod(flowPosition + span * 0.5, span) - span * 0.5;
      sourceUv = flowPosition / span + 0.5;

      float primary = simplexNoise(vec2(
        flowPosition.x * uFrequencyX,
        flowPosition.y * uFrequencyZ
      ));
      float detail = simplexNoise(vec2(
        flowPosition.x * uFrequencyX * 2.35 + 4.7,
        flowPosition.y * uFrequencyZ * 1.72 - 2.1
      ));
      displacement = mix(primary, primary + detail * 0.38, uSecondaryNoise);
      transformed = vec3(
        flowPosition.x,
        chartBlanketHeight(flowPosition) + displacement * uAmplitude,
        flowPosition.y
      );
    } else {
      float sourceHighlight;
      transformed = prontoPosition(aGridUv, aPointIndex, sourceHighlight, motifVisibility);
      vHighlight = sourceHighlight;
      displacement = 0.7 + transformed.y * 0.08;
    }

    // Anisotropic shaping belongs to the source sheet. Applying it to the
    // Points object would also squash authored morph targets such as the mine.
    transformed *= uSourceScale;
    transformed = rotateEulerXYZ(transformed, uSourceRotation);

    vec3 sourcePosition = transformed;
    vec4 sourceViewPosition = modelViewMatrix * vec4(sourcePosition, 1.0);
    vec4 sourceClipPosition = projectionMatrix * sourceViewPosition;
    vec3 morphTarget = aMorphTarget - uMorphOffset;
    morphTarget = rotateEulerXYZ(morphTarget, uMorphRotation) + uMorphOffset;
    vec4 targetViewPosition = modelViewMatrix * vec4(morphTarget, 1.0);
    vec4 targetClipPosition = projectionMatrix * targetViewPosition;

    float morphProgress = easeMorph(uMorphProgress);
    vTerrainVisibility = mix(
      vTerrainVisibility,
      1.0,
      clamp(morphProgress, 0.0, 1.0)
    );
    vTerrainSource *= 1.0 - clamp(morphProgress, 0.0, 1.0);
    vHighlight = mix(
      uSurfaceMode > 6.5 ? vHighlight : aSourceHighlight,
      aTargetHighlight,
      clamp(morphProgress, 0.0, 1.0)
    );
    vec4 clipPosition = mix(
      sourceClipPosition,
      targetClipPosition,
      morphProgress
    );
    vec2 screenPosition = clipPosition.xy / max(abs(clipPosition.w), 0.0001);
    vec2 cursorDelta = screenPosition - uCursor;
    vec2 measuredDelta = vec2(cursorDelta.x * uViewportAspect, cursorDelta.y);
    float cursorDistance = length(measuredDelta);
    float cursorRadius = max(uCursorForceRadius, 0.0001);
    float cursorFalloff = 1.0 - smoothstep(0.0, cursorRadius, cursorDistance);
    cursorFalloff *= cursorFalloff;
    float seedAngle = fract(sin(aPointIndex * 12.9898) * 43758.5453) * 6.28318531;
    vec2 repelDirection = cursorDistance > 0.0001
      ? measuredDelta / cursorDistance
      : vec2(cos(seedAngle), sin(seedAngle));
    repelDirection.x /= max(uViewportAspect, 0.0001);
    float sourceForce = 1.0 - smoothstep(0.0, 0.12, morphProgress);
    vec2 repelOffset = repelDirection
      * cursorFalloff
      * uCursorForceStrength
      * uCursorInfluence
      * (1.0 - uWaterEnabled)
      * sourceForce;

    vec2 waterOffset = vec2(0.0);
    if (uWaterEnabled > 0.5 && morphProgress < 0.9999) {
      vec2 waterScreenPosition = screenPosition;
      if (uWaterSnapshotActive > 0.5) {
        vec4 snapshotClipPosition = uWaterSnapshotModelViewProjection
          * vec4(sourcePosition, 1.0);
        waterScreenPosition = snapshotClipPosition.xy
          / max(abs(snapshotClipPosition.w), 0.0001);
      }

      if (uWaterFieldMix > 0.5) {
        vec2 waterUv = clamp(
          waterScreenPosition * 0.5 + 0.5,
          0.001,
          0.999
        );
        vec2 fieldVelocity = texture2D(uWaterField, waterUv).xy;
        float fieldSpeed = length(fieldVelocity);
        if (fieldSpeed > 0.11) fieldVelocity *= 0.11 / fieldSpeed;
        waterOffset = fieldVelocity * 0.82;
      } else if (uCursorWaterTrailCount > 0.5) {
        vec2 trailOffset = vec2(0.0);
        for (int trailIndex = 0; trailIndex < 12; trailIndex++) {
          vec4 trailSample = uCursorWaterTrail[trailIndex];
          float sampleEnabled = trailSample.w
            * (1.0 - step(uCursorWaterTrailCount - 0.5, float(trailIndex)));
          vec2 trailDelta = waterScreenPosition - trailSample.xy;
          vec2 measuredTrailDelta = vec2(
            trailDelta.x * uViewportAspect,
            trailDelta.y
          );
          float trailRadius = max(
            uCursorWaterRadius * (1.0 + trailSample.z * 0.28),
            0.0001
          );
          float distanceSquared = dot(measuredTrailDelta, measuredTrailDelta);
          float falloff = exp(-distanceSquared / (trailRadius * trailRadius));
          falloff *= exp(-trailSample.z * uCursorWaterDecay);

          vec2 trailVelocity = uCursorWaterTrailVelocity[trailIndex];
          float speed = length(trailVelocity);
          vec2 direction = speed > 0.0001
            ? trailVelocity / speed
            : vec2(0.0);
          vec2 perpendicular = vec2(-direction.y, direction.x);
          float lateral = dot(measuredTrailDelta, perpendicular) / trailRadius;
          float behind = smoothstep(
            trailRadius,
            -trailRadius,
            dot(measuredTrailDelta, direction)
          );
          vec2 curl = perpendicular
            * lateral
            * speed
            * uCursorWaterTrailCurl;
          trailOffset += (trailVelocity + curl)
            * falloff
            * mix(0.32, 1.0, behind)
            * sampleEnabled;
        }
        waterOffset = trailOffset * uCursorWaterStrength * 0.085;
      }
    }

    if (uWaterSnapshotActive > 0.5 && morphProgress < 0.9999) {
      vec2 snapshotViewOffset = waterOffset / max(
        abs(uWaterSnapshotProjectionScale),
        vec2(0.0001)
      );
      vec3 snapshotLocalOffset = uWaterSnapshotViewToLocal
        * vec3(snapshotViewOffset, 0.0);
      sourcePosition += snapshotLocalOffset;
      sourceViewPosition = modelViewMatrix * vec4(sourcePosition, 1.0);
      sourceClipPosition = projectionMatrix * sourceViewPosition;
      clipPosition = mix(
        sourceClipPosition,
        targetClipPosition,
        morphProgress
      );
    } else {
      waterOffset *= sourceForce;
      clipPosition.xy += waterOffset * clipPosition.w;
    }
    clipPosition.xy += repelOffset * clipPosition.w;
    gl_Position = clipPosition;

    vLight = clamp(displacement * 0.22 + 0.68, 0.26, 1.0);
    vTargetVisibility = mix(motifVisibility, 1.0, clamp(morphProgress, 0.0, 1.0));
    if (uTruckTarget > 0.5 && dot(aTargetNormal, aTargetNormal) > 0.1) {
      bool twoSidedPanel = length(aTargetNormal) > 1.5;
      vec3 targetNormal = normalize(rotateEulerXYZ(aTargetNormal, uMorphRotation));
      vec3 viewNormal = normalize(mat3(modelViewMatrix) * targetNormal);
      float targetPresence = clamp(morphProgress, 0.0, 1.0);
      vTargetVisibility *= mix(1.0, mix(0.08, 1.0,
        smoothstep(-0.15, 0.35, twoSidedPanel ? abs(viewNormal.z) : viewNormal.z)), targetPresence);
      float lambert = max(dot(targetNormal, normalize(vec3(0.6, 1.0, -0.8))), 0.0);
      vLight = mix(vLight, 0.35 + lambert * 0.65, targetPresence);
    }
    if (uTruckOcclusionEnabled > 0.5) {
      vec3 targetNdc = targetClipPosition.xyz / max(abs(targetClipPosition.w), 0.0001);
      vec2 targetUv = targetNdc.xy * 0.5 + 0.5;
      float surfaceDepth = texture2D(uTruckDepth, clamp(targetUv, 0.0, 1.0)).r;
      float targetDepth = targetNdc.z * 0.5 + 0.5;
      float visibleSurface = 1.0 - smoothstep(
        surfaceDepth + uTruckDepthBias,
        surfaceDepth + uTruckDepthBias * 2.0,
        targetDepth
      );
      // Visibility develops continuously while each particle follows its
      // original trajectory; no endpoint replacement or position jump.
      vTargetVisibility *= mix(1.0, visibleSurface, smoothstep(0.55, 1.0, morphProgress));
    }
    float sheetEdge = smoothstep(0.0, 0.16, sourceUv.x)
        * smoothstep(0.0, 0.16, sourceUv.y)
        * smoothstep(0.0, 0.16, 1.0 - sourceUv.x)
        * smoothstep(0.0, 0.16, 1.0 - sourceUv.y);
    float isSheet = clamp(
      (1.0 - step(0.5, uSurfaceMode))
        + step(5.5, uSurfaceMode) * (1.0 - step(6.5, uSurfaceMode)),
      0.0,
      1.0
    );
    float sourceEdge = mix(1.0, sheetEdge, clamp(isSheet, 0.0, 1.0));
    vEdge = mix(sourceEdge, 1.0, clamp(morphProgress, 0.0, 1.0));
    gl_PointSize = uPointSize * uPixelRatio;
  }
`

export const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uColor;
  uniform vec3 uHighlightColor;
  uniform float uOpacity;
  uniform vec2 uColorOpacity;
  uniform float uSurfaceMode;
  uniform sampler2D uLandMask;

  varying float vLight;
  varying float vEdge;
  varying float vFacing;
  varying vec2 vMapUv;
  varying float vHighlight;
  varying float vTerrainVisibility;
  varying float vTerrainSource;
  varying float vTargetVisibility;

  float worldMask(vec2 uv) {
    return smoothstep(0.28, 0.72, texture2D(uLandMask, uv).r);
  }

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float distanceToCenter = length(centered);
    float circle = 1.0 - smoothstep(0.38, 0.5, distanceToCenter);
    float pointShape = circle;
    if (pointShape < 0.01) discard;

    float isGlobe = step(0.5, uSurfaceMode) * (1.0 - step(3.5, uSurfaceMode));
    float isMap = step(2.5, uSurfaceMode) * (1.0 - step(3.5, uSurfaceMode));
    float globeFacing = mix(1.0, smoothstep(-0.08, 0.34, vFacing), isGlobe);
    float mapSignal = isMap > 0.5 ? worldMask(vMapUv) : 1.0;
    float mapVisibility = mix(1.0, mix(0.055, 1.0, mapSignal), isMap);
    vec3 pointColor = mix(uColor, uHighlightColor, clamp(vHighlight, 0.0, 1.0));
    vec3 shaded = mix(pointColor * 0.72, min(pointColor * 1.1, vec3(1.0)), vLight);
    shaded = mix(shaded, pointColor, vTerrainSource * 0.2);
    if (isMap > 0.5 && mapSignal < 0.5) shaded *= 0.72;
    float terrainVisibility = mix(
      1.0,
      step(0.001, vTerrainVisibility),
      vTerrainSource
    );
    float alpha = pointShape
      * uOpacity * mix(uColorOpacity.x, uColorOpacity.y, clamp(vHighlight, 0.0, 1.0))
      * mix(0.55, 1.0, vEdge)
      * globeFacing
      * mapVisibility
      * terrainVisibility;
    alpha *= vTargetVisibility;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(shaded, alpha);
  }
`
