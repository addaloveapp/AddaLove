/*!
 * Addy - animated Namaste mascot
 * Plain WebGL, no libraries, no backend. Needs addy-assets.js and addy.css.
 *
 *   <div data-addy></div>                       starts automatically
 *   const addy = Addy.create(element, options)  starts from your own code
 *
 * All coordinates below are pixels of the original 1024 x 1536 artwork.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Settings                                                           */
  /* ------------------------------------------------------------------ */

  var DEFAULTS = {
    speed: 1,              // 0.5 = half speed, 2 = double speed
    greetEvery: 6.5,       // seconds between bows
    particles: 1,          // 0 = none, 1 = normal, 2 = double
    glow: 1,               // strength of the aura behind Addy, 0 to 1
    pendant: 'original',   // 'original' or 'welcome' (clean lettering)
    motion: 'auto',        // 'auto' respects "reduce motion", 'always' ignores it
    followPointer: false,
    label: 'Addy, a smiling heart-shaped character, greeting you with a Namaste'
  };

  // The part of the artwork that is always kept in view.
  var STAGE = { x: 80, y: 115, w: 900, h: 1200 };
  var MAX_DPR = 2;
  var GRID = 40;           // mesh density of each bendable layer

  /* ------------------------------------------------------------------ */
  /* Shaders                                                            */
  /* ------------------------------------------------------------------ */

  // Every layer is a fine mesh, so it bends instead of moving as a flat picture.
  var LAYER_VS = [
    'attribute vec2 a_pos;',
    'uniform vec4 u_rect;',        // layer position in the artwork: x, y, w, h
    'uniform vec4 u_atlas;',       // layer position in the atlas: x, y, w, h (0..1)
    'uniform mat3 u_model;',
    'uniform vec4 u_view;',        // scale x, scale y, offset x, offset y
    'uniform float u_kind;',       // 0 rigid, 1 body, 2 head
    'uniform vec4 u_bend;',        // body: tail phase, breath. head: nod, turn, hair x, hair y
    'varying vec2 v_uv;',
    'varying vec2 v_art;',
    'void main() {',
    '  vec2 p = u_rect.xy + a_pos * u_rect.zw;',
    '  v_art = p;',
    '  v_uv = u_atlas.xy + a_pos * u_atlas.zw;',
    '  if (u_kind > 1.5) {',
    //   Treat the head as a dome: the nearer a point is to the viewer,
    //   the further it travels when the head nods or turns.
    '    vec2 d = (p - vec2(535.0, 590.0)) / vec2(312.0, 222.0);',
    '    float z = sqrt(max(0.0, 1.0 - dot(d, d)));',
    '    z = z * z * (3.0 - 2.0 * z);',
    '    vec2 move = vec2(u_bend.y, u_bend.x) * z;',
    '    float h = clamp((455.0 - p.y) / 280.0, 0.0, 1.0);',
    '    h = h * h * (1.0 - smoothstep(180.0, 330.0, abs(p.x - 560.0)));',
    '    move += u_bend.zw * h;',
    '    p += move;',
    '  } else if (u_kind > 0.5) {',
    '    float w = clamp((p.y - 965.0) / 240.0, 0.0, 1.0);',
    '    float wave = sin(u_bend.x - w * 2.2);',
    '    p.x += wave * 20.0 * w * w;',
    '    p.y += cos(u_bend.x - w * 2.2) * 5.0 * w * w;',
    //   the small fin on the right flicks a little later
    '    float f = smoothstep(650.0, 735.0, p.x) * smoothstep(960.0, 1010.0, p.y);',
    '    p.y += sin(u_bend.x - 1.4) * 9.0 * f;',
    '    float chest = 1.0 - smoothstep(900.0, 1120.0, p.y);',
    '    p.x += (p.x - 528.0) * u_bend.y * chest;',
    '  }',
    '  vec3 q = u_model * vec3(p, 1.0);',
    '  gl_Position = vec4(q.xy * u_view.xy + u_view.zw, 0.0, 1.0);',
    '}'
  ].join('\n');

  var LAYER_FS = [
    'precision highp float;',
    'uniform sampler2D u_tex;',
    'uniform float u_alpha;',
    'uniform float u_kind;',
    'uniform float u_blink;',      // 0 open, 1 closed
    'uniform vec2 u_gaze;',        // eye direction, limited to the unit disk
    'uniform float u_sheen;',      // position of the moving gloss highlight
    'uniform vec4 u_skin;',        // eyelid skin: artwork x, y, atlas x, y
    'varying vec2 v_uv;',
    'varying vec2 v_art;',

    // Move the original glossy irises inside the fixed eye contours, under the lids.
    'void look(inout vec4 c, vec2 socket, vec2 iris) {',
    '  vec2 local = v_art - socket;',
    '  vec2 q = local / vec2(52.0, 54.0);',
    '  float edge = dot(q, q);',
    '  if (edge >= 1.0) return;',
    '  vec2 samplePos = (local - vec2(14.0, 11.0) * u_gaze) / 0.94;',
    '  vec2 uv = v_uv + (iris + samplePos - v_art) / 1024.0;',
    '  vec3 pupil = texture2D(u_tex, uv).rgb;',
    '  float mask = 1.0 - smoothstep(0.95, 1.0, length(samplePos / vec2(47.0, 51.0)));',
    '  vec3 white = mix(vec3(0.43, 0.24, 0.49), vec3(1.0, 0.94, 1.0), smoothstep(-1.0, 0.25, q.y));',
    '  float weight = (1.0 - smoothstep(0.93, 1.0, edge)) * smoothstep(0.0, 0.3, length(u_gaze));',
    '  c.rgb = mix(c.rgb, mix(white, pupil, mask), weight);',
    '}',

    'void eye(inout vec4 c, vec2 center, vec2 radius) {',
    '  vec2 q = (v_art - center) / radius;',
    '  float e = dot(q, q);',
    '  if (e > 1.0) return;',
    '  float arc = sqrt(max(0.0, 1.0 - q.x * q.x));',
    '  float shut = 0.10 + 0.42 * arc;',
    //   the lid stays arched on the way down and only flips into a smile when shut
    '  float curve = mix(-1.0, 0.42, u_blink * u_blink * u_blink);',
    '  float upper = mix(-1.06, 0.52, u_blink) - curve + curve * arc;',
    '  float lower = mix(arc + 0.06, shut, u_blink);',
    '  float lid = 1.0 - smoothstep(-0.02, 0.02, q.y - upper);',
    '  lid = max(lid, smoothstep(-0.02, 0.02, q.y - lower));',
    '  vec3 skin = texture2D(u_tex, (v_art - u_skin.xy) / 1024.0 + u_skin.zw).rgb;',
    //   soft fold, so the lid looks round
    '  skin *= 1.0 - vec3(0.10, 0.20, 0.08) * smoothstep(0.55, 0.0, abs(q.y - upper)) * arc * u_blink;',
    '  c.rgb = mix(c.rgb, skin, lid * smoothstep(1.0, 0.94, e));',
    //   lash line, thick in the middle and tapered at both ends
    '  float thick = 0.085 * smoothstep(0.93, 0.35, abs(q.x)) + 0.012;',
    '  float lash = 1.0 - smoothstep(thick - 0.03, thick + 0.03, abs(q.y - upper));',
    '  lash *= smoothstep(0.90, 0.82, abs(q.x)) * smoothstep(0.03, 0.18, u_blink);',
    '  c.rgb = mix(c.rgb, vec3(0.13, 0.0, 0.17), lash);',
    '}',

    'void main() {',
    '  vec4 c = texture2D(u_tex, v_uv);',      // premultiplied alpha
    '  if (u_kind > 1.5 && dot(u_gaze, u_gaze) > 0.0001) {',
    '    look(c, vec2(419.0, 626.0), vec2(425.0, 625.0));',
    '    look(c, vec2(637.0, 620.0), vec2(632.0, 619.0));',
    '  }',
    '  if (u_kind > 1.5 && u_blink > 0.002) {',
    '    eye(c, vec2(414.0, 617.0), vec2(66.0, 66.0));',
    '    eye(c, vec2(643.0, 611.0), vec2(67.0, 65.0));',
    '  }',
    //   slow band of light over the glossy surface
    '  float s = (v_art.x + v_art.y * 0.45 - u_sheen) / 70.0;',
    '  c.rgb += c.a * vec3(1.0, 0.80, 1.0) * exp(-s * s) * 0.15;',
    '  gl_FragColor = vec4(min(c.rgb, vec3(c.a)), c.a) * u_alpha;',
    '}'
  ].join('\n');

  // Soft shapes drawn without any image: the aura and the floor shadow.
  var SOFT_VS = [
    'attribute vec2 a_pos;',
    'uniform vec4 u_rect;',
    'uniform vec4 u_view;',
    'varying vec2 v_p;',
    'void main() {',
    '  v_p = a_pos * 2.0 - 1.0;',
    '  vec2 p = u_rect.xy + v_p * u_rect.zw;',
    '  gl_Position = vec4(p * u_view.xy + u_view.zw, 0.0, 1.0);',
    '}'
  ].join('\n');

  var SOFT_FS = [
    'precision highp float;',
    'uniform float u_mode;',       // 0 aura, 1 shadow
    'uniform float u_time;',
    'uniform float u_alpha;',
    'varying vec2 v_p;',
    'float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'void main() {',
    '  float r = length(v_p);',
    '  vec3 col; float a;',
    '  if (u_mode > 0.5) {',
    '    a = exp(-r * r * 3.6) * smoothstep(1.0, 0.7, r);',
    '    col = vec3(0.62, 0.0, 0.60);',
    '  } else {',
    '    float turn = atan(v_p.y, v_p.x);',
    '    float edge = 1.0 + 0.07 * sin(turn * 3.0 + u_time * 0.5) + 0.05 * sin(turn * 5.0 - u_time * 0.35);',
    '    a = pow(smoothstep(1.0, 0.0, r * edge), 1.7);',
    '    col = mix(vec3(1.0, 0.18, 0.82), vec3(0.52, 0.16, 1.0), smoothstep(-0.45, 0.45, v_p.x + 0.12 * sin(u_time * 0.4)));',
    '    a += (noise(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.004, a);',   // hides colour banding
    '  }',
    '  a = clamp(a * u_alpha, 0.0, 1.0);',
    '  gl_FragColor = vec4(col * a, a);',
    '}'
  ].join('\n');

  // Particles are computed completely on the GPU from four random numbers each.
  var DOT_VS = [
    'attribute vec4 a_seed;',
    'attribute vec2 a_type;',      // x: 0 glowing orb, 1 four-point sparkle. y: size
    'uniform vec4 u_view;',
    'uniform float u_time;',
    'uniform float u_scale;',      // screen pixels per artwork pixel
    'varying vec4 v_col;',
    'varying float v_type;',
    'void main() {',
    '  float ang = a_seed.x * 6.28318;',
    '  float life = fract(a_seed.z + u_time * mix(0.035, 0.085, a_seed.w));',
    '  vec2 p = vec2(530.0, 760.0);',
    '  p.x += cos(ang) * mix(190.0, 415.0, sqrt(a_seed.y));',
    '  p.y += sin(ang) * mix(200.0, 490.0, sqrt(a_seed.y));',
    '  float twinkle; float size;',
    '  if (a_type.x < 0.5) {',
    '    p.y += 110.0 - 220.0 * life;',
    '    p.x += sin(u_time * mix(0.4, 1.0, a_seed.w) + a_seed.z * 40.0) * 22.0;',
    '    twinkle = sin(life * 3.14159);',
    '    twinkle *= 0.75 + 0.25 * sin(u_time * 2.2 + a_seed.x * 50.0);',
    '    size = a_type.y;',
    '  } else {',
    '    p.y += sin(u_time * 0.6 + a_seed.z * 30.0) * 9.0;',
    '    float b = 0.5 + 0.5 * sin(u_time * mix(0.8, 1.9, a_seed.w) + a_seed.z * 60.0);',
    '    twinkle = 0.12 + 0.88 * b * b * b;',
    '    size = a_type.y * (0.55 + 0.45 * twinkle);',
    '  }',
    //   never cut off at the edge of the stage
    '  vec2 m = abs(p - vec2(530.0, 715.0)) / vec2(450.0, 600.0);',
    '  twinkle *= 1.0 - smoothstep(0.86, 0.98, max(m.x, m.y));',
    '  vec3 pink = vec3(1.0, 0.24, 0.80);',
    '  vec3 purple = vec3(0.62, 0.28, 1.0);',
    '  float side = clamp((p.x - 530.0) / 700.0 + a_seed.w, 0.0, 1.0);',
    '  v_col = vec4(mix(pink, purple, smoothstep(0.3, 0.7, side)), twinkle);',
    '  v_type = a_type.x;',
    '  gl_Position = vec4(p * u_view.xy + u_view.zw, 0.0, 1.0);',
    '  gl_PointSize = max(2.0, size * u_scale);',
    '}'
  ].join('\n');

  var DOT_FS = [
    'precision mediump float;',
    'varying vec4 v_col;',
    'varying float v_type;',
    'void main() {',
    '  vec2 p = gl_PointCoord * 2.0 - 1.0;',
    '  float r = length(p);',
    '  float fade = smoothstep(1.0, 0.6, r);',
    '  float halo, core;',
    '  if (v_type < 0.5) {',
    '    halo = exp(-r * r * 5.0) * 0.75;',
    '    core = smoothstep(0.26, 0.04, r);',
    '  } else {',
    '    vec2 q = abs(p);',
    '    float rays = exp(-q.x * 26.0 - q.y * 3.6) + exp(-q.y * 26.0 - q.x * 3.6);',
    '    halo = exp(-r * r * 9.0) * 0.45 + rays * 0.7;',
    '    core = clamp(rays * 1.3 - 0.15, 0.0, 1.0);',
    '  }',
    '  float a = clamp(halo + core, 0.0, 1.0) * fade * v_col.a;',
    '  vec3 c = mix(v_col.rgb, vec3(1.0, 0.94, 1.0), clamp(core, 0.0, 1.0));',
    '  gl_FragColor = vec4(c * a, a * 0.8);',   // slightly additive, so it glows
    '}'
  ].join('\n');

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); }

  // Column-major 3x3: move, rotate and scale around a pivot.
  function transform(px, py, tx, ty, angle, sx, sy) {
    var c = Math.cos(angle), s = Math.sin(angle);
    var a = c * sx, b = s * sx, d = -s * sy, e = c * sy;
    return [a, b, 0, d, e, 0, px + tx - a * px - d * py, py + ty - b * px - e * py, 1];
  }

  function multiply(m, n) {
    var o = new Array(9);
    for (var c = 0; c < 3; c++) {
      for (var r = 0; r < 3; r++) {
        o[c * 3 + r] = m[r] * n[c * 3] + m[3 + r] * n[c * 3 + 1] + m[6 + r] * n[c * 3 + 2];
      }
    }
    return o;
  }

  // Same particle layout on every load.
  function random(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildProgram(gl, vs, fs) {
    var program = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (part) {
      var shader = gl.createShader(part[0]);
      gl.shaderSource(shader, part[1]);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error('Addy shader: ' + gl.getShaderInfoLog(shader));
      }
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error('Addy program: ' + gl.getProgramInfoLog(program));
    }
    var out = { id: program, u: {}, a: {} };
    var i, info;
    for (i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      info = gl.getActiveUniform(program, i);
      out.u[info.name] = gl.getUniformLocation(program, info.name);
    }
    for (i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES); i++) {
      info = gl.getActiveAttrib(program, i);
      out.a[info.name] = gl.getAttribLocation(program, info.name);
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Choreography: time in, pose out                                    */
  /* ------------------------------------------------------------------ */

  // One bow lasts 3.4 s: tiny lift, bow, hold, soft overshoot on the way up.
  var BOW_LENGTH = 3.4;
  function bowCurve(t) {
    if (t <= 0 || t >= BOW_LENGTH) return 0;
    if (t < 0.35) return -0.12 * ease(t / 0.35);
    if (t < 1.25) return -0.12 + 1.12 * ease((t - 0.35) / 0.9);
    if (t < 1.85) return 1;
    if (t < 2.85) return 1 - 1.07 * ease((t - 1.85) / 1.0);
    return -0.07 * (1 - ease((t - 2.85) / 0.55));
  }

  // Quick to close, slower to open, like a real blink.
  function blinkCurve(t) {
    if (t <= 0 || t >= 0.34) return 0;
    return t < 0.11 ? ease(t / 0.11) : t < 0.15 ? 1 : 1 - ease((t - 0.15) / 0.19);
  }

  // Uneven gaps look natural; one of them is a double blink.
  var BLINKS = [1.1, 4.6, 7.9, 8.25, 12.4, 15.2, 19.7];
  var BLINK_LOOP = 22;

  function poseAt(t, bowTime) {
    var bow = bowCurve(bowTime);
    // Follow-through: loose parts trail behind the head by a few frames.
    var trail = bowCurve(bowTime - 0.13);
    var blink = 0;
    var bt = t % BLINK_LOOP;
    for (var i = 0; i < BLINKS.length; i++) blink = Math.max(blink, blinkCurve(bt - BLINKS[i]));
    // The eyes close gently during the bow.
    var rest = ease((bowTime - 0.6) / 0.5) * (1 - ease((bowTime - 2.0) / 0.45));

    var float = Math.sin(t * 1.5);
    return {
      rise: -float * 13 + Math.max(0, bow) * 5,
      sway: Math.sin(t * 0.75) * 5,
      lean: Math.sin(t * 0.75 + 0.6) * 0.011,
      breath: Math.sin(t * 1.5 + 0.9),
      headDrop: bow * 13 - Math.sin(t * 1.5 - 0.5) * 1.6,
      headTilt: bow * 0.022 + Math.sin(t * 0.75 + 1.2) * 0.010,
      nod: bow * 15,
      turn: Math.sin(t * 0.55) * 5,
      hairX: Math.sin(t * 1.5 - 1.0) * 9 - trail * 13,
      hairY: trail * 17 + Math.sin(t * 1.5 - 0.7) * 3,
      pendant: Math.sin(t * 1.5 - 0.9) * 0.05 + (bow - trail) * 0.5,
      tail: t * 1.9,
      blink: Math.max(blink, rest),
      bow: bow
    };
  }

  /* ------------------------------------------------------------------ */
  /* Player                                                             */
  /* ------------------------------------------------------------------ */

  function Player(host, options) {
    var assets = window.ADDY_ASSETS;
    if (!assets) throw new Error('Addy: load addy-assets.js before addy.js');

    var self = this;
    var opt = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      opt[key] = options && options[key] !== undefined ? options[key] : DEFAULTS[key];
    });
    this.options = opt;
    this.host = host;

    var canvas = document.createElement('canvas');
    canvas.className = 'addy-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', opt.label);
    host.classList.add('addy');
    host.appendChild(canvas);
    this.canvas = canvas;

    var gl = canvas.getContext('webgl', {
      alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false
    });
    var image = new Image();
    var res = null;                       // GPU resources
    var view = { dpr: 1, scale: 1, m: [1, 1, 0, 0] };
    var time = 0, last = 0, frame = 0;
    var bowStart = 0.9;                   // first bow shortly after loading
    var visible = true, paused = false, ready = false, destroyed = false;
    var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    function still() { return opt.motion !== 'always' && !!reduced && reduced.matches; }

    // Work in viewport coordinates so the gaze follows a stationary cursor on scroll.
    var pointer = null;
    var eyesX = 0, eyesY = 0, headX = 0, headY = 0;

    function onPointerMove(event) {
      if (event.pointerType === 'touch' || !event.isPrimary || still()) return;
      pointer = { x: event.clientX, y: event.clientY };
    }

    function resetPointer() { pointer = null; }

    function trackPointer(dt) {
      var x = 0, y = 0;
      if (pointer) {
        var box = canvas.getBoundingClientRect();
        var scale = Math.min(box.width / STAGE.w, box.height / STAGE.h);
        // The eyes sit 101 artwork pixels above the stage centre.
        var dx = pointer.x - (box.left + box.width / 2);
        var dy = pointer.y - (box.top + box.height / 2 - 101 * scale);
        var distance = Math.hypot(dx, dy, 260 * scale) || 1;
        x = dx / distance;
        y = dy / distance;
      }
      // Let the eyes lead the head, independent of the display refresh rate.
      var quick = 1 - Math.exp(-18 * dt), slow = 1 - Math.exp(-7 * dt);
      eyesX += (x - eyesX) * quick;
      eyesY += (y - eyesY) * quick;
      headX += (x - headX) * slow;
      headY += (y - headY) * slow;
    }

    /* ---------- GPU setup ---------- */

    function setup() {
      var r = {
        layer: buildProgram(gl, LAYER_VS, LAYER_FS),
        soft: buildProgram(gl, SOFT_VS, SOFT_FS),
        dot: buildProgram(gl, DOT_VS, DOT_FS)
      };

      var verts = [], index = [], x, y, i;
      for (y = 0; y <= GRID; y++) for (x = 0; x <= GRID; x++) verts.push(x / GRID, y / GRID);
      for (y = 0; y < GRID; y++) {
        for (x = 0; x < GRID; x++) {
          i = y * (GRID + 1) + x;
          index.push(i, i + 1, i + GRID + 1, i + 1, i + GRID + 2, i + GRID + 1);
        }
      }
      r.count = index.length;
      r.grid = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, r.grid);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      r.index = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);

      var rnd = random(11), data = [];
      var orbs = Math.round(84 * opt.particles), sparkles = Math.round(56 * opt.particles);
      r.dots = orbs + sparkles;
      for (i = 0; i < r.dots; i++) {
        var sparkle = i % 5 < 2 ? 1 : 0;
        data.push(rnd(), rnd(), rnd(), rnd(), sparkle,
          sparkle ? 34 + Math.pow(rnd(), 2) * 76 : 20 + Math.pow(rnd(), 2) * 62);
      }
      r.points = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, r.points);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);

      r.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, r.texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      res = r;
    }

    function resize() {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      view.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(w * view.dpr);
      canvas.height = Math.round(h * view.dpr);
      // Fit the whole stage in the box, centred, never stretched.
      var s = Math.min(w / STAGE.w, h / STAGE.h);
      var cx = STAGE.x + STAGE.w / 2, cy = STAGE.y + STAGE.h / 2;
      var sx = 2 * s / w, sy = -2 * s / h;
      view.scale = s;
      view.m = [sx, sy, -cx * sx, -cy * sy];
    }

    /* ---------- drawing ---------- */

    function bindGrid(program) {
      gl.useProgram(program.id);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.grid);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, res.index);
      gl.enableVertexAttribArray(program.a.a_pos);
      gl.vertexAttribPointer(program.a.a_pos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform4fv(program.u.u_view, view.m);
    }

    function soft(mode, x, y, rx, ry, alpha, t) {
      var u = res.soft.u;
      gl.uniform4f(u.u_rect, x, y, rx, ry);
      gl.uniform1f(u.u_mode, mode);
      gl.uniform1f(u.u_time, t);
      gl.uniform1f(u.u_alpha, alpha);
      gl.drawElements(gl.TRIANGLES, res.count, gl.UNSIGNED_SHORT, 0);
    }

    function layer(name, matrix, kind, bend, alpha) {
      var u = res.layer.u, l = assets.layers[name];
      gl.uniform4f(u.u_rect, l[0], l[1], l[2], l[3]);
      gl.uniform4f(u.u_atlas, l[4] / 1024, l[5] / 1024, l[2] / 1024, l[3] / 1024);
      gl.uniformMatrix3fv(u.u_model, false, matrix);
      gl.uniform1f(u.u_kind, kind);
      gl.uniform4fv(u.u_bend, bend || [0, 0, 0, 0]);
      gl.uniform1f(u.u_alpha, alpha === undefined ? 1 : alpha);
      gl.drawElements(gl.TRIANGLES, res.count, gl.UNSIGNED_SHORT, 0);
    }

    // first and count are particle indexes
    function dots(first, count, t) {
      if (count < 1) return;
      var p = res.dot;
      gl.useProgram(p.id);
      gl.bindBuffer(gl.ARRAY_BUFFER, res.points);
      gl.enableVertexAttribArray(p.a.a_seed);
      gl.enableVertexAttribArray(p.a.a_type);
      gl.vertexAttribPointer(p.a.a_seed, 4, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(p.a.a_type, 2, gl.FLOAT, false, 24, 16);
      gl.uniform4fv(p.u.u_view, view.m);
      gl.uniform1f(p.u.u_time, t);
      gl.uniform1f(p.u.u_scale, view.scale * view.dpr);
      gl.drawArrays(gl.POINTS, first, count);
      gl.disableVertexAttribArray(p.a.a_seed);
      gl.disableVertexAttribArray(p.a.a_type);
    }

    function floatingHeart(name, x, y, t, phase, scale, alpha) {
      var l = assets.layers[name];
      var hx = l[0] + l[2] / 2, hy = l[1] + l[3] / 2;
      var turn = 0.86 + 0.14 * Math.cos(t * 0.9 + phase);   // looks like a slow 3D turn
      layer(name, transform(hx, hy, x - hx, y - hy,
        Math.sin(t * 0.8 + phase) * 0.16, scale * turn, scale), 0, null, alpha);
    }

    // Tiny hearts that rise and fade away.
    function risingHearts(t) {
      for (var i = 0; i < 4; i++) {
        var k = (t * 0.075 + i / 4) % 1;
        var side = i % 2 ? 1 : -1;
        var x = 530 + side * (285 + (i * 53) % 90) + Math.sin(t * 0.7 + i * 2) * 20;
        floatingHeart(i % 2 ? 'heartR' : 'heartL', x, 1090 - k * 640, t, i * 1.7,
          0.26 + 0.10 * (i % 3), Math.sin(k * Math.PI) * 0.85);
      }
    }

    function draw(t, bowTime) {
      if (!res || gl.isContextLost()) return;
      var p = poseAt(t, bowTime);
      // Ease back to the original greeting as Addy bows.
      var focus = still() ? 0 : 1 - clamp01(p.bow);
      var yaw = focus * headX, pitch = focus * headY;
      p.turn += yaw * 37;
      p.nod += pitch * 24;
      p.headTilt += yaw * 0.036;
      p.headDrop += pitch * 6;
      p.hairX -= yaw * 12;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // 1. aura and floor shadow (smaller and lighter as Addy rises)
      bindGrid(res.soft);
      var pulse = 0.5 + 0.5 * Math.sin(t * 1.5 + 0.9);
      if (opt.glow > 0) {
        soft(0, 530, 715, 450, 598, (0.62 + 0.12 * pulse) * opt.glow, t);
      }
      var near = clamp01((p.rise + 13) / 31);
      soft(1, 520 + p.sway, 1256, 205 + 25 * near, 24 + 4 * near, 0.42 + 0.22 * near, t);

      // 2. particles behind Addy
      var behind = Math.round(res.dots * 0.72);
      dots(0, behind, t);

      // 3. the character
      bindGrid(res.layer);
      var u = res.layer.u;
      gl.bindTexture(gl.TEXTURE_2D, res.texture);
      var skin = assets.layers.skin;
      gl.uniform4f(u.u_skin, skin[0], skin[1], skin[4] / 1024, skin[5] / 1024);
      gl.uniform1f(u.u_blink, p.blink);
      gl.uniform2f(u.u_gaze, eyesX * focus, eyesY * focus);
      gl.uniform1f(u.u_sheen, 100 + ((t * 0.16 + 0.35) % 1) * 3000);

      risingHearts(t);

      var b = p.breath;
      var root = transform(530, 1000, p.sway, p.rise, p.lean, 1 - b * 0.004, 1 + b * 0.008);
      var body = [p.tail, b * 0.012, 0, 0];
      layer('body', root, 1, body);
      layer(opt.pendant === 'welcome' ? 'pendantWelcome' : 'pendant',
        multiply(root, transform(529, 874, 0, 0, p.pendant, 1, 1)), 0);
      var head = multiply(root, transform(530, 780, yaw * 9, p.headDrop, p.headTilt,
        1 + p.bow * 0.008, 1 - p.bow * 0.022));
      layer('head', head, 2, [p.nod, p.turn, p.hairX, p.hairY]);
      layer('hands', root, 1, body);        // in front of the face, joined to the sleeves

      floatingHeart('heartL', 231 + Math.sin(t * 0.6) * 11, 769 + Math.sin(t * 0.95 + 0.5) * 17, t, 0, 1, 1);
      floatingHeart('heartR', 767 + Math.sin(t * 0.55 + 2) * 11, 819 + Math.sin(t * 0.85 + 2.6) * 17, t, 2.2, 1, 1);

      // 4. particles in front
      dots(behind, res.dots - behind, t);
    }

    /* ---------- loop ---------- */

    function tick(now) {
      frame = 0;
      if (!running()) return;
      // Limit the step, so nothing jumps after the tab was in the background.
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (opt.followPointer) trackPointer(dt);
      time += dt * opt.speed;
      if (time - bowStart > Math.max(BOW_LENGTH, opt.greetEvery)) bowStart = time;
      draw(time, time - bowStart);
      frame = requestAnimationFrame(tick);
    }

    function running() {
      return ready && res && visible && !paused && !destroyed && !document.hidden && !still();
    }

    function update() {
      if (still() || document.hidden) {
        resetPointer();
        eyesX = eyesY = headX = headY = 0;
      }
      if (running()) {
        if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
      } else {
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        if (ready && res && still()) draw(0.4, 0);    // calm still picture
      }
    }

    // No WebGL (very old device): show Addy as a still picture instead.
    function drawFlat() {
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var k = view.scale * view.dpr;
      ctx.setTransform(k, 0, 0, k,
        canvas.width / 2 - (STAGE.x + STAGE.w / 2) * k, canvas.height / 2 - (STAGE.y + STAGE.h / 2) * k);
      ['body', opt.pendant === 'welcome' ? 'pendantWelcome' : 'pendant', 'head', 'hands', 'heartL', 'heartR']
        .forEach(function (name) {
          var l = assets.layers[name];
          ctx.drawImage(image, l[4], l[5], l[2], l[3], l[0], l[1], l[2], l[3]);
        });
    }

    /* ---------- events ---------- */

    function onResize() {
      resize();
      if (!ready) return;
      if (!gl) drawFlat();
      else if (still()) draw(0.4, 0);
      else draw(time, time - bowStart);
    }
    function onLost(e) { e.preventDefault(); res = null; update(); }
    function onRestored() { setup(); onResize(); update(); }

    var sizeWatcher = null, viewWatcher = null;
    if (window.ResizeObserver) {
      sizeWatcher = new ResizeObserver(onResize);
      sizeWatcher.observe(host);
    }
    window.addEventListener('resize', onResize);
    if (opt.followPointer && gl) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', resetPointer);
      window.addEventListener('pointercancel', resetPointer);
      window.addEventListener('blur', resetPointer);
    }
    if (window.IntersectionObserver) {
      viewWatcher = new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        update();
      });
      viewWatcher.observe(host);
    }
    document.addEventListener('visibilitychange', update);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    if (reduced && reduced.addEventListener) reduced.addEventListener('change', update);

    image.onload = function () {
      if (destroyed) return;
      if (gl && !gl.isContextLost()) setup();
      ready = true;
      onResize();
      host.classList.add('addy-ready');
      if (gl) update();
    };
    image.src = assets.atlas;

    /* ---------- public methods ---------- */

    this.play = function () { paused = false; update(); return self; };
    this.pause = function () { paused = true; update(); return self; };
    // Bow now, for example when a visitor clicks a button.
    this.greet = function () {
      if (time - bowStart >= BOW_LENGTH || time < bowStart) bowStart = time;
      return self;
    };
    // Draw one exact moment (useful for exporting frames). Pauses the loop.
    this.renderAt = function (seconds, bowSeconds) {
      paused = true; update();
      draw(seconds, bowSeconds === undefined ? 0 : bowSeconds);
      return self;
    };
    this.destroy = function () {
      destroyed = true;
      update();
      if (sizeWatcher) sizeWatcher.disconnect();
      if (viewWatcher) viewWatcher.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', resetPointer);
      window.removeEventListener('pointercancel', resetPointer);
      window.removeEventListener('blur', resetPointer);
      document.removeEventListener('visibilitychange', update);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (reduced && reduced.removeEventListener) reduced.removeEventListener('change', update);
      var ext = gl && gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      canvas.remove();
      host.classList.remove('addy', 'addy-ready');
      delete host.addy;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Public API and automatic start                                     */
  /* ------------------------------------------------------------------ */

  function create(target, options) {
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) throw new Error('Addy: element not found: ' + target);
    if (!host.addy) host.addy = new Player(host, options);
    return host.addy;
  }

  // data-speed="0.8" becomes { speed: 0.8 }, and so on.
  function readOptions(el) {
    var out = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      var value = el.dataset[key];
      if (value === undefined || value === '') return;
      if (typeof DEFAULTS[key] === 'boolean') {
        out[key] = value === 'true';
      } else if (typeof DEFAULTS[key] === 'number') {
        if (isFinite(value)) out[key] = Number(value);
      } else {
        out[key] = value;
      }
    });
    return out;
  }

  function start() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-addy]'), function (el) {
      create(el, readOptions(el));
    });
  }

  window.Addy = { create: create, start: start };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
