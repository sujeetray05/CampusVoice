/**
 * CampusVoice — Vanilla JS WebGL Galaxy Background
 * Adapted from React Bits Galaxy effect (OGL-style fullscreen shader)
 * Dark black & deep-purple palette with glowing stars, twinkling & mouse interaction.
 */
(function () {
  'use strict';

  function initGalaxy() {
    if (document.getElementById('galaxy-bg')) return;

    var container = document.createElement('div');
    container.id = 'galaxy-bg';
    container.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(container, document.body.firstChild);

    var canvas = document.createElement('canvas');
    container.appendChild(canvas);

    var gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    }) || canvas.getContext('experimental-webgl');

    // Graceful fallback to CSS static nebula if WebGL is unavailable
    if (!gl) {
      canvas.remove();
      return;
    }

    var vertexShaderSource = [
      'attribute vec2 aPosition;',
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = aPosition * 0.5 + 0.5;',
      '  gl_Position = vec4(aPosition, 0.0, 1.0);',
      '}'
    ].join('\n');

    var fragmentShaderSource = [
      'precision highp float;',
      'uniform float uTime;',
      'uniform vec2 uResolution;',
      'uniform vec2 uMouse;',
      'varying vec2 vUv;',
      '',
      '#define NUM_LAYERS 4.0',
      '',
      'float hash21(vec2 p) {',
      '  p = fract(p * vec2(123.34, 456.21));',
      '  p += dot(p, p + 45.32);',
      '  return fract(p.x * p.y);',
      '}',
      '',
      'mat2 rot(float a) {',
      '  float s = sin(a), c = cos(a);',
      '  return mat2(c, -s, s, c);',
      '}',
      '',
      'float starLayer(vec2 uv, float time, float layerIdx) {',
      '  vec2 gv = fract(uv) - 0.5;',
      '  vec2 id = floor(uv);',
      '  float col = 0.0;',
      '  for (int y = -1; y <= 1; y++) {',
      '    for (int x = -1; x <= 1; x++) {',
      '      vec2 offs = vec2(float(x), float(y));',
      '      float n = hash21(id + offs + layerIdx * 17.3);',
      '      if (n > 0.72) {',
      '        vec2 starPos = offs + vec2(n, fract(n * 34.0)) - 0.5;',
      '        float d = length(gv - starPos);',
      '        float size = mix(0.012, 0.045, fract(n * 113.7));',
      '        float twinkle = 0.65 + 0.35 * sin(time * (1.5 + fract(n * 19.3) * 2.5) + n * 6.2831);',
      '        float star = smoothstep(size, 0.0, d) * twinkle;',
      '        float glow = exp(-d * 18.0) * 0.25 * twinkle;',
      '        col += star + glow;',
      '      }',
      '    }',
      '  }',
      '  return col;',
      '}',
      '',
      'void main() {',
      '  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);',
      '  vec2 mouseOffset = (uMouse - 0.5) * 0.35;',
      '',
      '  // Deep black & deep-purple nebula base',
      '  vec3 bg = vec3(0.018, 0.015, 0.038);',
      '  float neb1 = exp(-length(uv - vec2(-0.3, 0.25) - mouseOffset * 0.3) * 1.6);',
      '  float neb2 = exp(-length(uv - vec2(0.35, -0.25) - mouseOffset * 0.2) * 1.5);',
      '  bg += vec3(0.18, 0.05, 0.34) * neb1 * 0.55;',
      '  bg += vec3(0.12, 0.04, 0.26) * neb2 * 0.45;',
      '',
      '  float t = uTime * 0.045;',
      '  vec3 starsCol = vec3(0.0);',
      '',
      '  for (float i = 0.0; i < 1.0; i += 1.0 / NUM_LAYERS) {',
      '    float depth = fract(i + t);',
      '    float scale = mix(14.0, 2.2, depth);',
      '    float fade = depth * smoothstep(1.0, 0.85, depth);',
      '    vec2 layerUv = uv * scale + mouseOffset * (1.0 - depth) * 1.8;',
      '    layerUv *= rot(t * 0.25 + i * 1.5);',
      '    float s = starLayer(layerUv + i * 23.1, uTime, i * 10.0);',
      '    vec3 tint = mix(vec3(0.55, 0.36, 0.96), vec3(0.92, 0.85, 1.0), fract(i * 7.3));',
      '    starsCol += tint * s * fade;',
      '  }',
      '',
      '  gl_FragColor = vec4(bg + starsCol, 1.0);',
      '}'
    ].join('\n');

    function compileShader(type, source) {
      var shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    var vs = compileShader(gl.VERTEX_SHADER, vertexShaderSource);
    var fs = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
    if (!vs || !fs) return;

    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    var aPosition = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    var uTime = gl.getUniformLocation(program, 'uTime');
    var uResolution = gl.getUniformLocation(program, 'uResolution');
    var uMouse = gl.getUniformLocation(program, 'uMouse');

    var targetMouse = { x: 0.5, y: 0.5 };
    var currentMouse = { x: 0.5, y: 0.5 };
    var isMobile = window.innerWidth < 768;

    function resize() {
      isMobile = window.innerWidth < 768;
      var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();

    window.addEventListener('mousemove', function (e) {
      targetMouse.x = e.clientX / window.innerWidth;
      targetMouse.y = 1.0 - e.clientY / window.innerHeight;
    }, { passive: true });

    var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var rafId = null;
    var startTime = performance.now();

    function renderFrame(now) {
      var elapsed = (now - startTime) * 0.001;
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.05;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.05;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uMouse, currentMouse.x, currentMouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    function loop(now) {
      if (document.hidden || reducedMotionQuery.matches || document.body.classList.contains('animations-paused')) {
        rafId = null;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    }

    function startLoop() {
      if (reducedMotionQuery.matches || document.body.classList.contains('animations-paused')) {
        renderFrame(performance.now());
        return;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(loop);
      }
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startLoop();
    });

    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', startLoop);
    }

    // Sync with existing motion-toggle button if present
    var motionToggle = document.getElementById('motion-toggle');
    if (motionToggle) {
      motionToggle.addEventListener('click', function () {
        setTimeout(startLoop, 20);
      });
    }

    startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGalaxy);
  } else {
    initGalaxy();
  }
})();
