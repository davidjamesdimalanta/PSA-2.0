/*!
 * PSA Grid Bridge + Tessellated Aperture — Production Webflow Embed (v2)
 * - Container-aligned 40px isometric grid anchored to (center, top) of .visual-rail
 *   so vertical lines align identically with the 1440px rail borders, 1200px content edges,
 *   and center axis, matching the page's instant first-paint CSS SVG grid to 0px.
 * - Transparent WebGL2 canvas (alpha: true): leaves the native CSS isometric grid
 *   completely untouched in page/unrevealed cells and paints the mine photo strictly
 *   inside existing grid triangles.
 * - Plays once on page load, then stops rendering (0% idle CPU/GPU, no shimmer, no hover).
 * - Respects prefers-reduced-motion: reduce and falls back cleanly to the native <img>.
 */
(function (global) {
  'use strict';

  var VERT = [
    '#version 300 es',
    'in vec2 aPos;',
    'out vec2 vUv;',
    'void main() {',
    '  vUv = aPos * 0.5 + 0.5;',
    '  gl_Position = vec4(aPos, 0.0, 1.0);',
    '}',
  ].join('\n');

  var FRAG = [
    '#version 300 es',
    'precision highp float;',
    'uniform sampler2D uPhoto;',
    'uniform vec2 uPhotoSize;',
    'uniform vec2 uResolution;',
    'uniform vec3 uSurface;',
    'uniform vec3 uPrimary;',
    'uniform vec3 uAccent;',
    'uniform float uGridSpacing;',
    'uniform float uGridWidth;',
    'uniform float uGridOpacity;',
    'uniform float uProgress;',
    'uniform float uReduced;',
    'uniform float uHeaderSplit;',
    'uniform float uPhotoReady;',
    'uniform float uZoom;',
    'uniform vec2 uOffset;',
    'in vec2 vUv;',
    'out vec4 fragColor;',
    '',
    'const float SQRT3_2 = 0.86602540378;',
    'const float PI = 3.14159265359;',
    '',
    'vec3 toLinear(vec3 c) {',
    '  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));',
    '}',
    'vec3 toSrgb(vec3 c) {',
    '  c = max(c, vec3(0.0));',
    '  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));',
    '}',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    'float hash31(vec3 p) { return hash21(p.xy + p.z * 37.17); }',
    '',
    'vec3 isoAxes(vec2 point) {',
    '  return vec3(point.x, dot(point, vec2(-0.5, SQRT3_2)), dot(point, vec2(0.5, SQRT3_2)));',
    '}',
    '',
    'vec3 isoStrokeAxes(vec2 point, float spacing, float width) {',
    '  vec3 axes = isoAxes(point);',
    '  vec3 lines = floor(axes / spacing + 0.5);',
    '  vec3 dist = abs(axes - lines * spacing);',
    '  vec3 aa = max(0.55 * fwidth(axes), vec3(0.45));',
    '  vec3 hw = vec3(0.5 * width);',
    '  return 1.0 - smoothstep(hw - aa, hw + aa, dist);',
    '}',
    '',
    'void isoTriangleCell(vec2 point, float spacing, out vec3 triId, out vec2 triCenter) {',
    '  vec3 u = isoAxes(point) / spacing;',
    '  triId = floor(u);',
    '  float orient = step(0.5, triId.z - (triId.x + triId.y));',
    '  float third = mix(0.3333333, 0.6666667, orient);',
    '  float cxU = triId.x + third;',
    '  float cyU = triId.y + third;',
    '  triCenter = vec2(cxU, (cyU + 0.5 * cxU) / SQRT3_2) * spacing;',
    '}',
    '',
    'vec2 coverUv(vec2 uv, vec2 photoSize, vec2 viewSize, float zoom, vec2 offset) {',
    '  float photoAspect = photoSize.x / max(1.0, photoSize.y);',
    '  float viewAspect = viewSize.x / max(1.0, viewSize.y);',
    '  vec2 scale = photoAspect > viewAspect',
    '    ? vec2(viewAspect / photoAspect, 1.0)',
    '    : vec2(1.0, photoAspect / viewAspect);',
    '  vec2 p = (uv - 0.5) * scale / zoom + 0.5 - offset;',
    '  return clamp(p, vec2(0.001), vec2(0.999));',
    '}',
    '',
    'float lumaOf(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }',
    '',
    'vec3 adaptiveGridInk(vec3 photo, vec3 primary) {',
    '  float lum = lumaOf(photo);',
    '  vec3 lightInk = vec3(0.86, 0.95, 1.0);',
    '  vec3 darkInk = mix(vec3(0.04, 0.12, 0.22), primary, 0.22);',
    '  return mix(lightInk, darkInk, smoothstep(0.36, 0.72, lum));',
    '}',
    '',
    'float easeOutCubic(float x) {',
    '  float t = clamp(x, 0.0, 1.0);',
    '  return 1.0 - pow(1.0 - t, 3.0);',
    '}',
    '',
    'void main() {',
    '  // Top-down, horizontally centered coordinates locked to CSS background-position: center top.',
    '  vec2 point = vec2((vUv.x - 0.5) * uResolution.x, (1.0 - vUv.y) * uResolution.y);',
    '  float splitY = 1.0 - clamp(uHeaderSplit, 0.0, 0.78);',
    '',
    '  vec3 triId;',
    '  vec2 triCenter;',
    '  isoTriangleCell(point, uGridSpacing, triId, triCenter);',
    '  vec2 triUv = vec2(triCenter.x / uResolution.x + 0.5, 1.0 - (triCenter.y / uResolution.y));',
    '  float triRand = hash31(triId);',
    '  float triRand2 = hash31(triId + vec3(19.3, 7.1, 11.7));',
    '',
    '  float edgeMask = smoothstep(0.0, 0.16, triUv.x) * smoothstep(0.0, 0.16, 1.0 - triUv.x);',
    '  float horizonY = splitY - mix(0.055, 0.012, edgeMask) - triRand * 0.085;',
    '  float isPageCell = step(horizonY, triUv.y);',
    '  float isFringeCell = (1.0 - isPageCell) * step(horizonY - 0.068, triUv.y) * step(0.42, triRand2);',
    '',
    '  if (uPhotoReady < 0.5 || isPageCell > 0.5) {',
    '    fragColor = vec4(0.0);',
    '    return;',
    '  }',
    '',
    '  float bandTriY = clamp(triUv.y / max(0.05, splitY), 0.0, 1.0);',
    '  float wavePos = triUv.x * 0.68 + bandTriY * 0.32;',
    '  float cellDelay = 0.08 + wavePos * 0.50 + triRand * 0.20;',
    '  float cellReveal = uReduced > 0.5 ? 1.0 : easeOutCubic((uProgress - cellDelay) / 0.22);',
    '  if (cellReveal <= 0.001) {',
    '    fragColor = vec4(0.0);',
    '    return;',
    '  }',
    '',
    '  float flipFlash = uReduced > 0.5 ? 0.0 : sin(clamp(cellReveal, 0.0, 1.0) * PI);',
    '',
    '  vec2 bandUv = vec2(vUv.x, clamp(vUv.y / max(0.05, splitY), 0.0, 1.0));',
    '  vec2 bandRes = vec2(uResolution.x, max(1.0, uResolution.y * splitY));',
    '  vec2 photoUv = coverUv(bandUv, uPhotoSize, bandRes, uZoom, uOffset);',
    '  vec3 photo = toLinear(texture(uPhoto, vec2(photoUv.x, 1.0 - photoUv.y)).rgb);',
    '',
    '  vec3 openPhoto = mix(photo, mix(photo, uSurface, 0.36), isFringeCell);',
    '  vec3 cellTint = mix(uPrimary, uAccent, 0.25 + 0.65 * triRand2);',
    '  vec3 colour = mix(openPhoto, cellTint, flipFlash * 0.58);',
    '',
    '  vec3 strokeAxes = isoStrokeAxes(point, uGridSpacing, uGridWidth);',
    '  float stroke = max(strokeAxes.x, max(strokeAxes.y, strokeAxes.z));',
    '  vec3 photoInk = adaptiveGridInk(photo, uPrimary);',
    '  vec3 litInk = mix(photoInk, uAccent, clamp(flipFlash * 0.92, 0.0, 1.0));',
    '  float lineAlpha = clamp(uGridOpacity * 0.58 + flipFlash * 0.62, 0.0, 1.0);',
    '  colour = mix(colour, litInk, stroke * lineAlpha);',
    '',
    '  fragColor = vec4(toSrgb(colour), cellReveal);',
    '}',
  ].join('\n');

  var instances = new WeakMap();

  function hexToLinearRgb(hex, fallback) {
    var m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
    if (!m) return fallback;
    var n = parseInt(m[1], 16);
    var r = ((n >> 16) & 255) / 255;
    var g = ((n >> 8) & 255) / 255;
    var b = (n & 255) / 255;
    var lin = function (v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return [lin(r), lin(g), lin(b)];
  }

  function numAttr(el, name, fallback) {
    var raw = el.getAttribute(name);
    if (raw === null || raw === '') return fallback;
    var v = Number(raw);
    return Number.isFinite(v) ? v : fallback;
  }

  function compileShader(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function mountHost(host) {
    if (!host || instances.has(host)) return instances.get(host) || null;

    var imgEl = host.querySelector('[data-psa-grid-bridge-photo]') || host.querySelector('img');
    var introEl = host.querySelector('[data-psa-grid-bridge-intro]');
    var photoUrl = (host.getAttribute('data-photo') || (imgEl && (imgEl.currentSrc || imgEl.getAttribute('src'))) || '').trim();
    if (!photoUrl) {
      host.setAttribute('data-psa-grid-bridge-fallback', 'true');
      return null;
    }

    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:0;';

    var gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      host.setAttribute('data-psa-grid-bridge-fallback', 'true');
      return null;
    }

    var program = createProgram(gl, VERT, FRAG);
    if (!program) {
      host.setAttribute('data-psa-grid-bridge-fallback', 'true');
      return null;
    }

    var vao = gl.createVertexArray();
    var vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var posLoc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    var texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([244, 246, 248, 0]));

    var u = {
      photo: gl.getUniformLocation(program, 'uPhoto'),
      photoSize: gl.getUniformLocation(program, 'uPhotoSize'),
      resolution: gl.getUniformLocation(program, 'uResolution'),
      surface: gl.getUniformLocation(program, 'uSurface'),
      primary: gl.getUniformLocation(program, 'uPrimary'),
      accent: gl.getUniformLocation(program, 'uAccent'),
      gridSpacing: gl.getUniformLocation(program, 'uGridSpacing'),
      gridWidth: gl.getUniformLocation(program, 'uGridWidth'),
      gridOpacity: gl.getUniformLocation(program, 'uGridOpacity'),
      progress: gl.getUniformLocation(program, 'uProgress'),
      reduced: gl.getUniformLocation(program, 'uReduced'),
      headerSplit: gl.getUniformLocation(program, 'uHeaderSplit'),
      photoReady: gl.getUniformLocation(program, 'uPhotoReady'),
      zoom: gl.getUniformLocation(program, 'uZoom'),
      offset: gl.getUniformLocation(program, 'uOffset'),
    };

    var config = {
      surface: hexToLinearRgb(host.getAttribute('data-surface'), hexToLinearRgb('#F4F6F8', [0.91, 0.92, 0.94])),
      primary: hexToLinearRgb(host.getAttribute('data-primary'), hexToLinearRgb('#0094F8', [0.0, 0.3, 0.94])),
      accent: hexToLinearRgb(host.getAttribute('data-accent'), hexToLinearRgb('#40D4FF', [0.05, 0.66, 1.0])),
      gridSpacing: Math.max(20, Math.min(96, numAttr(host, 'data-grid-spacing', 40))),
      gridWidth: Math.max(0.6, Math.min(3, numAttr(host, 'data-grid-width', 1.0))),
      gridOpacity: Math.max(0, Math.min(1, numAttr(host, 'data-grid-opacity', 0.44))),
      speed: Math.max(0.25, Math.min(2.5, numAttr(host, 'data-speed', 1.0))),
      zoom: Math.max(0.8, Math.min(2.2, numAttr(host, 'data-zoom', 1.0))),
      offsetX: numAttr(host, 'data-offset-x', 0) / 100,
      offsetY: numAttr(host, 'data-offset-y', 0) / 100,
    };

    var DURATION = 1.9;
    var reduced = global.matchMedia('(prefers-reduced-motion: reduce)');
    var elapsed = reduced.matches ? DURATION : 0;
    var photoReady = false;
    var completed = reduced.matches;
    var disposed = false;
    var raf = 0;
    var last = 0;
    var cssW = 1, cssH = 1, photoW = 800, photoH = 600, headerSplit = 0.36;

    function measure() {
      // Measure canvas padding-box so CSS background-position: center top and WebGL coordinates match to 0px.
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      cssW = rect.width;
      cssH = rect.height;
      var dpr = Math.min(global.devicePixelRatio || 1, 2);
      var pxW = Math.max(1, Math.round(cssW * dpr));
      var pxH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      if (introEl) {
        var introRect = introEl.getBoundingClientRect();
        var splitPx = Math.max(0, introRect.bottom - rect.top);
        headerSplit = Math.max(0.08, Math.min(0.76, splitPx / cssH));
      } else {
        headerSplit = numAttr(host, 'data-header-split', 0.34);
      }
    }

    function draw() {
      if (disposed || gl.isContextLost()) return;
      var progress = (reduced.matches || completed) ? 1.0 : Math.min(1.0, elapsed / DURATION);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(u.photo, 0);
      gl.uniform2f(u.photoSize, photoW, photoH);
      gl.uniform2f(u.resolution, cssW, cssH);
      gl.uniform3fv(u.surface, config.surface);
      gl.uniform3fv(u.primary, config.primary);
      gl.uniform3fv(u.accent, config.accent);
      gl.uniform1f(u.gridSpacing, config.gridSpacing);
      gl.uniform1f(u.gridWidth, config.gridWidth);
      gl.uniform1f(u.gridOpacity, config.gridOpacity);
      gl.uniform1f(u.progress, progress);
      gl.uniform1f(u.reduced, reduced.matches ? 1.0 : 0.0);
      gl.uniform1f(u.headerSplit, headerSplit);
      gl.uniform1f(u.photoReady, photoReady ? 1.0 : 0.0);
      gl.uniform1f(u.zoom, config.zoom);
      gl.uniform2f(u.offset, config.offsetX, config.offsetY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (photoReady) {
        host.dataset.psaGridBridgeReady = 'true';
        host.dataset.psaGridBridgeProgress = progress.toFixed(4);
      }
    }

    function canPlay() {
      return !disposed && photoReady && !completed && !document.hidden && !reduced.matches && elapsed < DURATION;
    }

    function tick(now) {
      raf = 0;
      if (!canPlay()) { last = 0; return; }
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      elapsed = Math.min(DURATION, elapsed + dt * config.speed);
      if (elapsed >= DURATION) {
        completed = true;
      }
      draw();
      if (canPlay()) {
        raf = requestAnimationFrame(tick);
      } else {
        last = 0;
      }
    }

    function schedule() { if (canPlay() && !raf) raf = requestAnimationFrame(tick); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

    function onVisibility() {
      if (document.hidden) {
        stop();
      } else if (photoReady) {
        draw();
        schedule();
      }
    }

    function onReducedChange() {
      if (reduced.matches) {
        completed = true;
        elapsed = DURATION;
        stop();
        draw();
      }
    }

    var ro = new ResizeObserver(function () { measure(); draw(); });
    ro.observe(host);
    if (introEl) ro.observe(introEl);

    document.addEventListener('visibilitychange', onVisibility);
    if (reduced.addEventListener) reduced.addEventListener('change', onReducedChange);

    host.insertBefore(canvas, host.firstChild);
    measure();
    draw();

    var loader = new Image();
    loader.crossOrigin = 'anonymous';
    loader.decoding = 'async';
    loader.onload = function () {
      if (disposed) return;
      photoW = loader.naturalWidth || 800;
      photoH = loader.naturalHeight || 600;
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, loader);
      } catch (e) {
        api.destroy(true);
        return;
      }
      photoReady = true;
      if (imgEl) {
        imgEl.style.opacity = '0';
        imgEl.style.pointerEvents = 'none';
      }
      measure();
      draw();
      schedule();
    };
    loader.onerror = function () { api.destroy(true); };
    loader.src = photoUrl;

    var api = {
      destroy: function (fallbackToImg) {
        if (disposed) return;
        disposed = true;
        stop();
        ro.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        if (reduced.removeEventListener) reduced.removeEventListener('change', onReducedChange);
        if (fallbackToImg) {
          host.setAttribute('data-psa-grid-bridge-fallback', 'true');
        }
        if (imgEl) imgEl.style.opacity = '';
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        if (!gl.isContextLost()) {
          gl.deleteTexture(texture);
          gl.deleteBuffer(vbo);
          gl.deleteVertexArray(vao);
          gl.deleteProgram(program);
        }
        delete host.dataset.psaGridBridgeReady;
        delete host.dataset.psaGridBridgeProgress;
        instances.delete(host);
      },
    };

    instances.set(host, api);
    return api;
  }

  function init(root) {
    var nodes = (root || document).querySelectorAll('[data-psa-grid-bridge]');
    var created = [];
    for (var i = 0; i < nodes.length; i++) {
      var inst = mountHost(nodes[i]);
      if (inst) created.push(inst);
    }
    return created;
  }

  global.PSAGridBridge = { init: init, mount: mountHost };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); }, { once: true });
  } else {
    init(document);
  }
})(window);
