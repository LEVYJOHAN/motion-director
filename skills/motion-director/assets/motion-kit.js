/*!
 * motion-kit.js - deterministic motion helpers for the motion-director skill.
 *
 * Everything here is a PURE FUNCTION OF TIME. Nothing reads the clock, nothing
 * keeps hidden state between frames, nothing uses Math.random(). That is what
 * makes a film scrubbable, renderable frame by frame, and identical every run.
 *
 * Works three ways:
 *   1. Browser, classic script:   <script src="motion-kit.js"></script>  -> global `M`
 *   2. Bundlers / Remotion:       import M from './motion-kit.js'
 *   3. Node (tests, precompute):  const M = require('./motion-kit.js')
 *
 * Sections: math · easing · tween/keys · spring · random/noise · color ·
 *           camera · DOM helpers · film runner · preflight audit
 */
(function (root) {
  'use strict';
  var M = {};

  /* ───────────────────────────── math ───────────────────────────── */

  M.clamp = function (v, a, b) {
    if (a === undefined) a = 0;
    if (b === undefined) b = 1;
    return Math.min(b, Math.max(a, v));
  };
  M.lerp = function (a, b, p) { return a + (b - a) * p; };
  M.invLerp = function (a, b, v) { return a === b ? 0 : (v - a) / (b - a); };
  /** Map v from [a,b] to [c,d], clamped, optionally eased. */
  M.remap = function (v, a, b, c, d, ease) {
    var p = M.clamp(M.invLerp(a, b, v));
    return M.lerp(c, d, ease ? ease(p) : p);
  };
  /** Seconds <-> frames. Always round to whole frames for cut points. */
  M.frames = function (seconds, fps) { return Math.round(seconds * fps); };
  M.seconds = function (frames, fps) { return frames / fps; };

  /* ──────────────────────────── easing ──────────────────────────── */

  /** CSS-compatible cubic-bezier(x1,y1,x2,y2) -> function p => eased p. */
  M.bezier = function (x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    function dx(t) { return (3 * ax * t + 2 * bx) * t + cx; }
    return function (p) {
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      var t = p, i, e, d;
      for (i = 0; i < 8; i++) {
        e = sx(t) - p;
        if (Math.abs(e) < 1e-6) return sy(t);
        d = dx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      var lo = 0, hi = 1;
      t = p;
      for (i = 0; i < 32; i++) {
        e = sx(t);
        if (Math.abs(e - p) < 1e-6) break;
        if (e < p) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return sy(t);
    };
  };

  var E = (M.ease = {});
  E.linear = function (p) { return p; };

  // Role-based curves - reach for these first. One "in" + one "out" per film.
  E.enter = M.bezier(0.16, 1, 0.3, 1);        // arrive: fast start, long soft landing
  E.exit = M.bezier(0.7, 0, 0.84, 0);         // leave: slow start, accelerate away
  E.move = M.bezier(0.65, 0, 0.35, 1);        // reposition on screen / camera moves
  E.soft = M.bezier(0.22, 1, 0.36, 1);        // premium arrivals: gentler start than `enter`, long settle
  E.smooth = M.bezier(0.4, 0, 0.2, 1);        // restrained in-out for small on-screen changes
  E.snap = M.bezier(0.2, 0, 0, 1);            // corporate/tech, decisive
  E.pop = M.bezier(0.34, 1.56, 0.64, 1);      // playful overshoot (~10%)
  E.punch = M.bezier(0.2, 1.8, 0.4, 1);       // energetic overshoot (~20%)
  E.whip = M.bezier(0.9, 0, 0.1, 1);          // whip pans / hard accelerations

  // Classic math curves.
  E.inQuad = function (p) { return p * p; };
  E.outQuad = function (p) { return 1 - (1 - p) * (1 - p); };
  E.inOutQuad = function (p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; };
  E.inCubic = function (p) { return p * p * p; };
  E.outCubic = function (p) { return 1 - Math.pow(1 - p, 3); };
  E.inOutCubic = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  E.inQuart = function (p) { return p * p * p * p; };
  E.outQuart = function (p) { return 1 - Math.pow(1 - p, 4); };
  E.inOutQuart = function (p) { return p < 0.5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2; };
  E.inExpo = function (p) { return p <= 0 ? 0 : Math.pow(2, 10 * p - 10); };
  E.outExpo = function (p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); };
  E.inOutExpo = function (p) {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2;
  };
  /** Overshoot with a chosen amount: s=1.70158 ≈ 10% overshoot. */
  E.outBack = function (s) {
    if (s === undefined) s = 1.70158;
    return function (p) { var q = p - 1; return 1 + (s + 1) * q * q * q + s * q * q; };
  };
  /** Anticipation: pulls back before going. */
  E.inBack = function (s) {
    if (s === undefined) s = 1.70158;
    return function (p) { return (s + 1) * p * p * p - s * p * p; };
  };
  /** Hold-then-jump for stepped/stop-motion looks. */
  E.steps = function (n) { return function (p) { return Math.min(1, Math.floor(p * n) / n); }; };

  /* ───────────────────────── tween / keys ───────────────────────── */

  /**
   * The workhorse. Value at time t for a move that starts at `start`,
   * lasts `dur`, and goes `from` -> `to`. Clamped on both sides.
   *   const y = M.tween(t, 0.4, 0.5, 40, 0, M.ease.enter);
   */
  M.tween = function (t, start, dur, from, to, ease) {
    if (dur <= 0) return t >= start ? to : from;
    var p = M.clamp((t - start) / dur);
    return from + (to - from) * (ease || E.enter)(p);
  };

  /** 0→1 progress of a window, clamped. Handy for driving several props at once. */
  M.prog = function (t, start, dur, ease) {
    var p = dur <= 0 ? (t >= start ? 1 : 0) : M.clamp((t - start) / dur);
    return ease ? ease(p) : p;
  };

  /** In, hold, out envelope: 0→1 over `inDur`, hold, 1→0 over `outDur` ending at `end`. */
  M.envelope = function (t, start, inDur, end, outDur, easeIn, easeOut) {
    var a = M.prog(t, start, inDur, easeIn || E.enter);
    var b = 1 - M.prog(t, end - outDur, outDur, easeOut || E.exit);
    return Math.min(a, b);
  };

  /**
   * Keyframe track. keys = [[time, value, easeIntoThisKey?], ...] sorted by time.
   * `value` is a number or a flat object of numbers ({x, y, zoom}).
   */
  M.keys = function (t, keys) {
    var n = keys.length;
    if (!n) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    for (var i = 1; i < n; i++) {
      if (t <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i];
        var p = (b[2] || E.move)(M.invLerp(a[0], b[0], t));
        if (typeof a[1] === 'number') return M.lerp(a[1], b[1], p);
        var out = {};
        for (var k in b[1]) {
          var av = a[1][k] === undefined ? b[1][k] : a[1][k];
          out[k] = M.lerp(av, b[1][k], p);
        }
        return out;
      }
    }
    return keys[n - 1][1];
  };

  /** Delay for item i of a staggered group, capped so the tail never drags. */
  M.stagger = function (i, each, count, maxTotal) {
    if (count && maxTotal && each * (count - 1) > maxTotal) each = maxTotal / (count - 1);
    return i * each;
  };

  /* ──────────────────────────── spring ──────────────────────────── */

  /**
   * Closed-form damped spring, 0 → 1, as a pure function of elapsed seconds.
   * No per-frame state, so it is safe for out-of-order frame rendering.
   *   const s = M.spring(t - 0.3, M.springs.snappy);
   */
  M.spring = function (t, cfg) {
    if (t <= 0) return 0;
    cfg = cfg || M.springs.standard;
    var k = cfg.stiffness === undefined ? 170 : cfg.stiffness;
    var c = cfg.damping === undefined ? 26 : cfg.damping;
    var m = cfg.mass === undefined ? 1 : cfg.mass;
    var v0 = cfg.velocity || 0;
    var w0 = Math.sqrt(k / m);
    var z = c / (2 * Math.sqrt(k * m));
    var A = -1;
    if (z < 0.9999) {
      var wd = w0 * Math.sqrt(1 - z * z);
      var B = (v0 + z * w0 * A) / wd;
      return 1 + Math.exp(-z * w0 * t) * (A * Math.cos(wd * t) + B * Math.sin(wd * t));
    }
    if (z < 1.0001) return 1 + (A + (v0 + w0 * A) * t) * Math.exp(-w0 * t);
    var s = Math.sqrt(z * z - 1);
    var r1 = -w0 * (z - s), r2 = -w0 * (z + s);
    var c2 = (v0 - r1 * A) / (r2 - r1), c1 = A - c2;
    return 1 + c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t);
  };

  /** Seconds until a spring stays within `eps` of 1 - use it to budget time. */
  M.springDuration = function (cfg, eps) {
    eps = eps || 0.005;
    var last = 0;
    for (var t = 0; t < 6; t += 1 / 120) if (Math.abs(M.spring(t, cfg) - 1) > eps) last = t;
    return last + 1 / 120;
  };

  M.springs = {
    soft: { stiffness: 100, damping: 20, mass: 1 },      // premium, no overshoot
    standard: { stiffness: 170, damping: 26, mass: 1 },  // neutral, no overshoot
    snappy: { stiffness: 300, damping: 30, mass: 1 },    // fast UI, trace of overshoot
    bouncy: { stiffness: 180, damping: 12, mass: 1 },    // playful, visible bounce
    punchy: { stiffness: 420, damping: 22, mass: 1 },    // energetic hit
    heavy: { stiffness: 120, damping: 30, mass: 2 }      // big, weighty objects
  };

  /* ───────────────────────── random / noise ─────────────────────── */

  function hash(n) {
    n = (n ^ 61) ^ (n >>> 16);
    n = n + (n << 3);
    n = n ^ (n >>> 4);
    n = Math.imul(n, 0x27d4eb2d);
    n = n ^ (n >>> 15);
    return (n >>> 0) / 4294967296;
  }
  function seedOf(seed) {
    if (typeof seed === 'number') return Math.floor(seed * 1000003) | 0;
    var h = 2166136261;
    var s = String(seed);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }
  /** Deterministic random in [0,1). Same seed -> same number, forever. */
  M.rand = function (seed) { return hash(seedOf(seed)); };
  /** Deterministic random in [a,b). */
  M.randRange = function (seed, a, b) { return a + (b - a) * M.rand(seed); };
  /** Smooth 1-D value noise in [0,1]. Use for drift, shake, organic wobble. */
  M.noise = function (x, seed) {
    var s = seedOf(seed === undefined ? 1 : seed);
    var i = Math.floor(x), f = x - i;
    var u = f * f * f * (f * (f * 6 - 15) + 10);
    return M.lerp(hash(i + s), hash(i + 1 + s), u);
  };
  /** Signed noise in [-1,1]. */
  M.snoise = function (x, seed) { return M.noise(x, seed) * 2 - 1; };

  /* ───────────────────────────── color ──────────────────────────── */

  function hexToRgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  function toLin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function toGam(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function rgbToOklab(rgb) {
    var r = toLin(rgb[0]), g = toLin(rgb[1]), b = toLin(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  }
  function oklabToLinRgb(lab) {
    var l = Math.pow(lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2], 3);
    var m = Math.pow(lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2], 3);
    var s = Math.pow(lab[0] - 0.0894841775 * lab[1] - 1.291485548 * lab[2], 3);
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
    ];
  }
  function inGamut(rgb) {
    return rgb[0] >= -1e-4 && rgb[0] <= 1.0001 && rgb[1] >= -1e-4 && rgb[1] <= 1.0001 && rgb[2] >= -1e-4 && rgb[2] <= 1.0001;
  }
  function linRgbToHex(rgb) {
    var out = '#';
    for (var i = 0; i < 3; i++) {
      var v = Math.round(M.clamp(toGam(M.clamp(rgb[i]))) * 255);
      out += (v < 16 ? '0' : '') + v.toString(16);
    }
    return out;
  }

  /** Build a color from OKLCH (L 0–1, C 0–~0.37, H degrees). Chroma is reduced until it fits sRGB. */
  M.oklch = function (L, C, H) {
    var h = (H * Math.PI) / 180, c = C, rgb;
    for (var i = 0; i < 40; i++) {
      rgb = oklabToLinRgb([L, c * Math.cos(h), c * Math.sin(h)]);
      if (inGamut(rgb)) break;
      c *= 0.94;
    }
    return linRgbToHex(rgb);
  };
  /** Hex -> {l, c, h}. */
  M.toOklch = function (hex) {
    var lab = rgbToOklab(hexToRgb(hex));
    var h = (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;
    return { l: lab[0], c: Math.sqrt(lab[1] * lab[1] + lab[2] * lab[2]), h: (h + 360) % 360 };
  };
  /**
   * Perceptual color mix. NEVER lerp hex/RGB channels directly - the midpoint goes grey.
   * space 'oklab' (default, safest) or 'oklch' (keeps chroma, travels round the hue wheel).
   */
  M.mix = function (hexA, hexB, p, space) {
    p = M.clamp(p);
    var a = rgbToOklab(hexToRgb(hexA)), b = rgbToOklab(hexToRgb(hexB));
    if (space === 'oklch') {
      var ca = Math.sqrt(a[1] * a[1] + a[2] * a[2]), cb = Math.sqrt(b[1] * b[1] + b[2] * b[2]);
      var ha = Math.atan2(a[2], a[1]), hb = Math.atan2(b[2], b[1]);
      if (ca < 0.01) ha = hb;
      if (cb < 0.01) hb = ha;
      var dh = hb - ha;
      if (dh > Math.PI) dh -= 2 * Math.PI;
      if (dh < -Math.PI) dh += 2 * Math.PI;
      var L = M.lerp(a[0], b[0], p), C = M.lerp(ca, cb, p), H = ha + dh * p;
      return M.oklch(L, C, (H * 180) / Math.PI);
    }
    return linRgbToHex(oklabToLinRgb([M.lerp(a[0], b[0], p), M.lerp(a[1], b[1], p), M.lerp(a[2], b[2], p)]));
  };
  /** Relative luminance (WCAG). */
  M.luminance = function (hex) {
    var c = hexToRgb(hex);
    return 0.2126 * toLin(c[0]) + 0.7152 * toLin(c[1]) + 0.0722 * toLin(c[2]);
  };
  /** WCAG contrast ratio, 1–21. Text needs ≥ 4.5 (≥ 3 for very large type). */
  M.contrast = function (hexA, hexB) {
    var a = M.luminance(hexA), b = M.luminance(hexB);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };

  /* ───────────────────────────── camera ─────────────────────────── */
  /*
   * A camera is plain data: { x, y, zoom, rot }.
   *   x, y  - the WORLD point that sits at the centre of the frame
   *   zoom  - 1 = world pixels map 1:1, 2 = twice as close
   *   rot   - degrees (keep at 0 unless the shot needs a dutch tilt)
   * Put everything the camera should see inside one "world" element and call
   * M.camera.apply(world, cam, view) each frame. HUD / titles that must not
   * move with the camera live OUTSIDE the world element.
   */
  var Cam = (M.camera = {});

  /** Camera state that frames a world rect {x,y,w,h} with padding (fraction of the frame). */
  Cam.fit = function (rect, view, pad) {
    if (pad === undefined) pad = 0.12;
    var zoom = Math.min((view.width * (1 - 2 * pad)) / rect.w, (view.height * (1 - 2 * pad)) / rect.h);
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, zoom: zoom, rot: 0 };
  };

  /**
   * Keyframed camera (choreographed moves). keys = [[time, {x,y,zoom,rot}, ease?], ...].
   * Zoom is interpolated in log space so the push speed looks constant.
   */
  Cam.path = function (t, keys) {
    var n = keys.length;
    function norm(c) { return { x: c.x || 0, y: c.y || 0, zoom: c.zoom === undefined ? 1 : c.zoom, rot: c.rot || 0 }; }
    if (t <= keys[0][0]) return norm(keys[0][1]);
    if (t >= keys[n - 1][0]) return norm(keys[n - 1][1]);
    for (var i = 1; i < n; i++) {
      if (t <= keys[i][0]) {
        var a = norm(keys[i - 1][1]), b = norm(keys[i][1]);
        var p = (keys[i][2] || E.move)(M.invLerp(keys[i - 1][0], keys[i][0], t));
        return {
          x: M.lerp(a.x, b.x, p),
          y: M.lerp(a.y, b.y, p),
          zoom: Math.exp(M.lerp(Math.log(a.zoom), Math.log(b.zoom), p)),
          rot: M.lerp(a.rot, b.rot, p)
        };
      }
    }
    return norm(keys[n - 1][1]);
  };

  /** Critically damped smoothing step (the classic "smooth damp"). Returns [value, velocity]. */
  M.smoothDamp = function (current, target, velocity, smoothTime, dt) {
    smoothTime = Math.max(0.0001, smoothTime);
    var omega = 2 / smoothTime;
    var x = omega * dt;
    var exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    var change = current - target;
    var temp = (velocity + omega * change) * dt;
    var newVel = (velocity - omega * temp) * exp;
    return [target + (change + temp) * exp, newVel];
  };

  /**
   * FOLLOW CAMERA. Tracks a moving subject with lag, look-ahead, a dead zone,
   * speed-based zoom and world bounds.
   *
   * Smoothing needs history, and frames may be rendered in any order - so the
   * whole path is simulated ONCE up front from t=0 and then sampled. Call this
   * once (outside the per-frame function / inside useMemo), keep the result.
   *
   *   target(t) -> {x, y}     world position of the subject. MUST be a pure function of t.
   *   returns   -> (t) => {x, y, zoom, rot}
   */
  Cam.follow = function (target, opts) {
    var o = {
      fps: 30,
      duration: 10,
      view: { width: 1920, height: 1080 },
      smoothTime: 0.35,        // seconds to close most of the gap. 0.15 tight · 0.35 natural · 0.7 floaty
      lookAhead: 0.2,          // seconds of subject velocity to lead by (room in front of the subject)
      maxLead: 260,            // px cap on that lead (in world px)
      compensateLag: true,     // cancel the steady-state lag so lookAhead is the real lead at cruise speed
      deadZone: { x: 0, y: 0 },// px the subject may wander before the camera reacts
      offset: { x: 0, y: 0 },  // constant framing offset in SCREEN px (e.g. keep subject on a thirds line)
      zoom: 1,                 // base zoom
      speedZoom: 0,            // 0–0.3: fraction to pull back at full speed
      speedRef: 1600,          // px/s considered "full speed"
      zoomSmoothTime: 0.6,
      bounds: null,            // {x,y,w,h} world rect the frame must stay inside
      start: null,             // {x,y,zoom} to begin from; default = already framed on the subject
      substeps: 4
    };
    var k;
    for (k in opts || {}) o[k] = opts[k];
    var steps = Math.ceil(o.duration * o.fps) + 2;
    var dt = 1 / (o.fps * o.substeps);
    var h = 1 / 240;
    var xs = new Float64Array(steps), ys = new Float64Array(steps), zs = new Float64Array(steps);

    function desiredAt(tt, zoomNow) {
      var p = target(tt), a = target(Math.max(0, tt - h)), b = target(tt + h);
      var span = tt - h < 0 ? h + tt : 2 * h;
      var vx = (b.x - a.x) / span, vy = (b.y - a.y) / span;
      var lx = vx * o.lookAhead, ly = vy * o.lookAhead;
      var ll = Math.sqrt(lx * lx + ly * ly);
      if (ll > o.maxLead) { lx *= o.maxLead / ll; ly *= o.maxLead / ll; }
      if (o.compensateLag) { lx += vx * o.smoothTime; ly += vy * o.smoothTime; }
      return {
        x: p.x + lx - o.offset.x / zoomNow,
        y: p.y + ly - o.offset.y / zoomNow,
        speed: Math.sqrt(vx * vx + vy * vy)
      };
    }
    function clampToBounds(c, z) {
      if (!o.bounds) return c;
      var hw = o.view.width / (2 * z), hh = o.view.height / (2 * z), b = o.bounds;
      var x = b.w <= 2 * hw ? b.x + b.w / 2 : M.clamp(c.x, b.x + hw, b.x + b.w - hw);
      var y = b.h <= 2 * hh ? b.y + b.h / 2 : M.clamp(c.y, b.y + hh, b.y + b.h - hh);
      return { x: x, y: y };
    }

    var z = o.start && o.start.zoom ? o.start.zoom : o.zoom;
    var d0 = desiredAt(0, z);
    var cx = o.start ? o.start.x : d0.x, cy = o.start ? o.start.y : d0.y;
    var vx = 0, vy = 0, vz = 0, r;
    for (var f = 0; f < steps; f++) {
      var c0 = clampToBounds({ x: cx, y: cy }, z);
      xs[f] = c0.x; ys[f] = c0.y; zs[f] = z;
      for (var s = 0; s < o.substeps; s++) {
        var tt = f / o.fps + s * dt;
        var d = desiredAt(tt, z);
        var gx = cx, gy = cy;
        var ex = d.x - cx, ey = d.y - cy;
        if (Math.abs(ex) > o.deadZone.x) gx = d.x - Math.sign(ex) * o.deadZone.x;
        if (Math.abs(ey) > o.deadZone.y) gy = d.y - Math.sign(ey) * o.deadZone.y;
        r = M.smoothDamp(cx, gx, vx, o.smoothTime, dt); cx = r[0]; vx = r[1];
        r = M.smoothDamp(cy, gy, vy, o.smoothTime, dt); cy = r[0]; vy = r[1];
        var cl = clampToBounds({ x: cx, y: cy }, z);   // stop dead at the world edge, do not wind up
        if (cl.x !== cx) { cx = cl.x; vx = 0; }
        if (cl.y !== cy) { cy = cl.y; vy = 0; }
        var zGoal = o.zoom * (1 - o.speedZoom * M.clamp(d.speed / o.speedRef));
        r = M.smoothDamp(z, zGoal, vz, o.zoomSmoothTime, dt); z = r[0]; vz = r[1];
      }
    }
    return function (t) {
      var ft = M.clamp(t * o.fps, 0, steps - 1.001);
      var i = Math.floor(ft), p = ft - i;
      return { x: M.lerp(xs[i], xs[i + 1], p), y: M.lerp(ys[i], ys[i + 1], p), zoom: M.lerp(zs[i], zs[i + 1], p), rot: 0 };
    };
  };

  /** Camera for a parallax layer. factor: 0.2 far background · 0.6 midground · 1 subject plane · 1.3 foreground. */
  Cam.layer = function (cam, factor, origin) {
    origin = origin || { x: 0, y: 0 };
    return {
      x: origin.x + (cam.x - origin.x) * factor,
      y: origin.y + (cam.y - origin.y) * factor,
      zoom: Math.pow(cam.zoom, factor),
      rot: (cam.rot || 0) * factor
    };
  };

  /** Impact shake: decaying noise. Add the result to a camera. amp in px, dur in s. */
  Cam.shake = function (t, t0, cfg) {
    cfg = cfg || {};
    var amp = cfg.amp === undefined ? 10 : cfg.amp, dur = cfg.dur === undefined ? 0.35 : cfg.dur;
    var freq = cfg.freq === undefined ? 28 : cfg.freq, seed = cfg.seed === undefined ? 7 : cfg.seed;
    var p = (t - t0) / dur;
    if (p < 0 || p >= 1) return { x: 0, y: 0, rot: 0 };
    var env = (1 - p) * (1 - p);
    return {
      x: M.snoise((t - t0) * freq, seed) * amp * env,
      y: M.snoise((t - t0) * freq, seed + 17) * amp * env,
      rot: M.snoise((t - t0) * freq, seed + 31) * (cfg.rot || 0) * env
    };
  };

  /** Slow handheld float. amp in px. Keep tiny (2–8px) or it reads as a bug. */
  Cam.drift = function (t, cfg) {
    cfg = cfg || {};
    var amp = cfg.amp === undefined ? 5 : cfg.amp, speed = cfg.speed === undefined ? 0.18 : cfg.speed;
    var seed = cfg.seed === undefined ? 3 : cfg.seed;
    return { x: M.snoise(t * speed, seed) * amp, y: M.snoise(t * speed, seed + 11) * amp, rot: 0 };
  };

  /** Add camera offsets: M.camera.add(cam, shake, drift). */
  Cam.add = function (cam) {
    var out = { x: cam.x, y: cam.y, zoom: cam.zoom === undefined ? 1 : cam.zoom, rot: cam.rot || 0 };
    for (var i = 1; i < arguments.length; i++) {
      var d = arguments[i];
      if (!d) continue;
      out.x += (d.x || 0) / out.zoom;
      out.y += (d.y || 0) / out.zoom;
      out.rot += d.rot || 0;
      if (d.zoom) out.zoom *= d.zoom;
    }
    return out;
  };

  /** CSS transform string that renders the world through the camera. transform-origin must be 0 0. */
  Cam.transform = function (cam, view) {
    var z = cam.zoom === undefined ? 1 : cam.zoom;
    return (
      'translate(' + view.width / 2 + 'px,' + view.height / 2 + 'px) ' +
      'scale(' + z + ') ' +
      (cam.rot ? 'rotate(' + cam.rot + 'deg) ' : '') +
      'translate(' + -cam.x + 'px,' + -cam.y + 'px)'
    );
  };
  Cam.apply = function (el, cam, view) {
    el.style.transformOrigin = '0 0';
    el.style.transform = Cam.transform(cam, view);
  };

  /** How many world px the camera travels per second at time t - use it to decide motion blur / cut vs move. */
  Cam.speed = function (camFn, t) {
    var h = 1 / 120, a = camFn(Math.max(0, t - h)), b = camFn(t + h);
    var dx = b.x - a.x, dy = b.y - a.y;
    return (Math.sqrt(dx * dx + dy * dy) / (2 * h)) * (b.zoom || 1);
  };

  /* ─────────────────────────── DOM helpers ───────────────────────── */

  var hasDOM = typeof document !== 'undefined';

  M.$ = function (sel, scope) { return (scope || document).querySelector(sel); };
  M.$$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };

  /**
   * Write transform + opacity in one call. Only touches compositor-friendly
   * properties - never animate left/top/width/height/margin.
   *   M.set(el, { y: 24, scale: 0.96, opacity: 0.5, blur: 6 })
   */
  M.set = function (el, p) {
    if (!el) return;
    var tr = '';
    if (p.x || p.y) tr += 'translate(' + (p.x || 0) + 'px,' + (p.y || 0) + 'px) ';
    if (p.rotate) tr += 'rotate(' + p.rotate + 'deg) ';
    if (p.scale !== undefined && p.scale !== 1) tr += 'scale(' + p.scale + ') ';
    if (p.scaleX !== undefined || p.scaleY !== undefined) {
      tr += 'scale(' + (p.scaleX === undefined ? 1 : p.scaleX) + ',' + (p.scaleY === undefined ? 1 : p.scaleY) + ') ';
    }
    if (p.skewX) tr += 'skewX(' + p.skewX + 'deg) ';
    el.style.transform = tr || 'none';
    if (p.origin) el.style.transformOrigin = p.origin;
    if (p.opacity !== undefined) el.style.opacity = M.clamp(p.opacity);
    if (p.blur !== undefined) el.style.filter = p.blur > 0.05 ? 'blur(' + p.blur + 'px)' : 'none';
    if (p.clip !== undefined) el.style.clipPath = p.clip;
  };

  /**
   * Split text into animatable units. by: 'words' | 'chars'.
   * Returns the array of <span>s in reading order. Call ONCE at setup, never per frame.
   */
  M.split = function (el, by) {
    var text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-label', text);
    var units = [];
    var words = text.split(/(\s+)/);
    words.forEach(function (w) {
      if (!w) return;
      if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(' ')); return; }
      var ws = document.createElement('span');
      ws.style.display = 'inline-block';
      ws.style.whiteSpace = 'nowrap';
      if (by === 'chars') {
        Array.from(w).forEach(function (ch) {
          var cs = document.createElement('span');
          cs.style.display = 'inline-block';
          cs.textContent = ch;
          ws.appendChild(cs);
          units.push(cs);
        });
      } else {
        ws.textContent = w;
        units.push(ws);
      }
      el.appendChild(ws);
    });
    return units;
  };

  /** Group split units into visual lines (by vertical position). Call after fonts have loaded. */
  M.lines = function (units) {
    var lines = [], lastTop = null;
    units.forEach(function (u) {
      var top = Math.round(u.getBoundingClientRect().top);
      if (lastTop === null || Math.abs(top - lastTop) > 4) { lines.push([]); lastTop = top; }
      lines[lines.length - 1].push(u);
    });
    return lines;
  };

  /** Default title/action-safe insets as fractions of the frame, by aspect ratio. */
  M.safeArea = function (width, height) {
    var r = width / height;
    if (r < 0.7) return { top: 0.14, right: 0.06, bottom: 0.2, left: 0.06 };   // 9:16 - platform UI eats top + bottom
    if (r < 0.9) return { top: 0.08, right: 0.06, bottom: 0.08, left: 0.06 };  // 4:5
    if (r < 1.2) return { top: 0.07, right: 0.07, bottom: 0.07, left: 0.07 };  // 1:1
    return { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 };               // 16:9 and wider
  };

  /* ─────────────────────────── film runner ───────────────────────── */
  /*
   * M.film({
   *   width, height, fps, duration,         // required
   *   stage: '#stage',                      // element sized width×height
   *   setup(ctx) {},                        // once, after fonts load. Split text, precompute cameras.
   *   scenes: [{ el, start, dur, update(lt, ctx) }],   // el is shown only inside [start, start+dur)
   *   update(t, ctx) {},                    // optional global per-frame hook (camera, persistent layers)
   *   audio: 'mix.wav'                      // optional, preview only (the renderer muxes audio itself)
   * })
   * Exposes window.__seek(t), window.__meta and window.__audit() for the render script.
   * URL params: ?t=1.5 freeze · ?capture=1 render mode · ?guides=1 safe-area overlay
   * Preview keys: space play/pause · ←/→ one frame · shift+←/→ one second · g guides · 0 restart
   */
  M.film = function (cfg) {
    if (!hasDOM) throw new Error('M.film needs a browser');
    var W = cfg.width, H = cfg.height, FPS = cfg.fps || 30, D = cfg.duration;
    var stage = typeof cfg.stage === 'string' ? M.$(cfg.stage) : cfg.stage || M.$('#stage');
    var params = new URLSearchParams(location.search);
    var capture = params.has('capture');
    var frozen = params.has('t') ? parseFloat(params.get('t')) : null;
    var scenes = (cfg.scenes || []).map(function (s) {
      return {
        el: typeof s.el === 'string' ? M.$(s.el) : s.el,
        start: s.start, dur: s.dur, update: s.update, id: s.id || ''
      };
    });
    var ctx = { width: W, height: H, fps: FPS, duration: D, view: { width: W, height: H }, t: 0, frame: 0 };
    var safe = cfg.safe || M.safeArea(W, H);

    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    stage.style.position = 'absolute';
    stage.style.overflow = 'hidden';
    stage.style.transformOrigin = '0 0';

    var label = document.createElement('div');
    label.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;padding:6px 12px;font:600 ' +
      Math.round(Math.min(W, H) * 0.028) + 'px/1.2 monospace;background:#000;color:#fff;display:none;pointer-events:none';
    stage.appendChild(label);

    var guides = document.createElement('div');
    guides.style.cssText = 'position:absolute;z-index:99998;pointer-events:none;display:none;border:2px dashed #ff3b6b;' +
      'box-shadow:0 0 0 9999px rgba(255,59,107,.14);' +
      'left:' + safe.left * W + 'px;top:' + safe.top * H + 'px;width:' + (1 - safe.left - safe.right) * W +
      'px;height:' + (1 - safe.top - safe.bottom) * H + 'px';
    stage.appendChild(guides);
    if (params.has('guides')) guides.style.display = 'block';

    function render(t) {
      t = M.clamp(t, 0, D);
      ctx.t = t;
      ctx.frame = Math.round(t * FPS);
      for (var i = 0; i < scenes.length; i++) {
        var s = scenes[i];
        var on = t >= s.start && t < s.start + s.dur;
        // the final scene stays visible on the very last frame
        if (!on && i === scenes.length - 1 && t >= s.start + s.dur) on = true;
        if (s.el) s.el.style.visibility = on ? 'visible' : 'hidden';
        if (on && s.update) {
          ctx.dur = s.dur;
          ctx.p = M.clamp((t - s.start) / s.dur);
          s.update(Math.min(t - s.start, s.dur), ctx);
        }
      }
      if (cfg.update) cfg.update(t, ctx);
      if (label.style.display !== 'none') label.textContent = t.toFixed(2) + 's  f' + ctx.frame;
    }

    var ready = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
      if (cfg.setup) cfg.setup(ctx);
      render(frozen !== null ? frozen : 0);
    });

    window.__meta = { width: W, height: H, fps: FPS, duration: D, frames: Math.round(D * FPS), safe: safe };
    window.__ready = ready;
    window.__seek = function (t) { return ready.then(function () { render(t); }); };
    window.__label = function (on) { label.style.display = on ? 'block' : 'none'; };
    window.__guides = function (on) { guides.style.display = on ? 'block' : 'none'; };
    window.__audit = function () { return M.audit({ stage: stage, width: W, height: H, safe: safe }); };

    if (capture) {
      document.documentElement.style.background = '#000';
      stage.style.left = '0'; stage.style.top = '0'; stage.style.transform = 'none';
      return { render: render, ctx: ctx };
    }

    /* preview mode */
    document.documentElement.style.background = '#111';
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
    function fit() {
      var s = Math.min(window.innerWidth / W, (window.innerHeight - 28) / H);
      stage.style.transform = 'scale(' + s + ')';
      stage.style.left = (window.innerWidth - W * s) / 2 + 'px';
      stage.style.top = (window.innerHeight - 28 - H * s) / 2 + 'px';
    }
    window.addEventListener('resize', fit);
    fit();

    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:28px;background:#1b1b1b;color:#bbb;' +
      'font:12px/28px monospace;cursor:pointer;user-select:none;z-index:99999';
    var fill = document.createElement('div');
    fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;background:#3a3a3a;pointer-events:none';
    var txt = document.createElement('div');
    txt.style.cssText = 'position:absolute;left:10px;right:10px;top:0;pointer-events:none;white-space:nowrap;overflow:hidden';
    bar.appendChild(fill); bar.appendChild(txt);
    document.body.appendChild(bar);

    var audio = null;
    if (cfg.audio) { audio = new Audio(cfg.audio); audio.preload = 'auto'; }

    var playing = frozen === null, cur = frozen || 0, last = null;
    function show() {
      var q = Math.floor(cur * FPS + 1e-6) / FPS;
      render(q);
      fill.style.width = (cur / D) * 100 + '%';
      txt.textContent = (playing ? '▶ ' : '❚❚ ') + q.toFixed(2) + 's / ' + D + 's   frame ' + Math.round(q * FPS) +
        '   [space] play  [←/→] frame  [shift+←/→] 1s  [g] guides  [0] restart';
    }
    function syncAudio() {
      if (!audio) return;
      if (playing) { audio.currentTime = cur; audio.play().catch(function () {}); } else audio.pause();
    }
    function tick(now) {
      if (playing) {
        if (last !== null) cur += (now - last) / 1000;
        if (cur >= D) { cur = 0; syncAudio(); }
        show();
      }
      last = now;
      requestAnimationFrame(tick);
    }
    bar.addEventListener('click', function (e) { cur = (e.clientX / window.innerWidth) * D; show(); syncAudio(); });
    window.addEventListener('keydown', function (e) {
      if (e.key === ' ') { playing = !playing; e.preventDefault(); }
      else if (e.key === 'ArrowRight') { playing = false; cur = Math.min(D, cur + (e.shiftKey ? 1 : 1 / FPS)); }
      else if (e.key === 'ArrowLeft') { playing = false; cur = Math.max(0, cur - (e.shiftKey ? 1 : 1 / FPS)); }
      else if (e.key === 'g') guides.style.display = guides.style.display === 'none' ? 'block' : 'none';
      else if (e.key === '0') cur = 0;
      else return;
      show(); syncAudio();
    });
    ready.then(function () { show(); requestAnimationFrame(tick); });
    return { render: render, ctx: ctx };
  };

  /* ─────────────────────────── preflight audit ───────────────────── */
  /*
   * Objective checks on the CURRENT frame. Returns { issues: [...], stats: {...} }.
   * Rules checked: text too small, text outside the safe area or cut off by the
   * frame edge, weak text contrast, too many font families, too many text sizes.
   * Opt-outs: data-audit="off" skips an element; data-audit="world" on a camera
   * world skips only the position checks for everything inside it.
   * It cannot judge taste - you still have to LOOK at the contact sheet.
   */
  M.audit = function (o) {
    var stage = o.stage, W = o.width, H = o.height, safe = o.safe || M.safeArea(W, H);
    var sr = stage.getBoundingClientRect();
    var k = sr.width / W || 1;
    var short = Math.min(W, H);
    // law 15: body ≥ 3% of the short side (≥ 4.4% of the width on 9:16); nothing under 2.6% (3.7% on 9:16).
    // A 4% tolerance keeps text at exactly the minimum from tripping the warning through rounding.
    var portrait = W / H < 0.7;
    var minBody = short * (portrait ? 0.044 : 0.03) * 0.96, minAny = short * (portrait ? 0.037 : 0.026) * 0.96;
    var issues = [], fams = {}, sizes = {}, count = 0;

    function parseColor(c) {
      var m = /rgba?\(([^)]+)\)/.exec(c);
      if (!m) return null;
      var p = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    function hex(c) {
      function h2(v) { v = Math.round(M.clamp(v, 0, 255)); return (v < 16 ? '0' : '') + v.toString(16); }
      return '#' + h2(c.r) + h2(c.g) + h2(c.b);
    }
    function effective(el) {
      var op = 1, n = el;
      while (n && n.nodeType === 1) {
        var cs = getComputedStyle(n);
        if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
        op *= parseFloat(cs.opacity);
        if (n === stage) break;
        n = n.parentElement;
      }
      return op;
    }
    function backdrop(el) {
      var n = el;
      while (n && n.nodeType === 1) {
        var cs = getComputedStyle(n);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
        var c = parseColor(cs.backgroundColor);
        if (c && c.a > 0.9) return c;
        if (c && c.a > 0.05) return null;
        if (n === stage) break;
        n = n.parentElement;
      }
      return null;
    }

    var walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
    var seen = [], node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue.trim()) continue;
      var el = node.parentElement;
      // text split by M.split(): audit the whole block, not each word/char
      var block = el && el.closest ? el.closest('[aria-label]') : null;
      if (block && block !== stage && stage.contains(block)) el = block;
      if (!el || seen.indexOf(el) !== -1) continue;
      seen.push(el);
      if (el.closest && el.closest('[data-audit="off"]')) continue;
      var op = effective(el);
      if (op < 0.85) continue;                       // mid-transition or hidden: skip
      var r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      var cs = getComputedStyle(el);
      var x0 = (r.left - sr.left) / k, y0 = (r.top - sr.top) / k, x1 = (r.right - sr.left) / k, y1 = (r.bottom - sr.top) / k;
      if (x1 < 0 || y1 < 0 || x0 > W || y0 > H) continue;   // fully off-frame
      var scale = el.offsetHeight ? r.height / k / el.offsetHeight : 1;
      var px = parseFloat(cs.fontSize) * scale;
      var name = (el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 32);
      count++;
      fams[cs.fontFamily.split(',')[0].replace(/["']/g, '').trim()] = 1;
      sizes[Math.round(px / 2) * 2] = 1;

      if (px < minAny) issues.push({ level: 'error', rule: 'text-too-small', text: name, detail: px.toFixed(0) + 'px, minimum ' + minAny.toFixed(0) + 'px' });
      else if (px < minBody) issues.push({ level: 'warn', rule: 'text-small', text: name, detail: px.toFixed(0) + 'px, body minimum ' + minBody.toFixed(0) + 'px' });

      // content inside a camera world legitimately crosses the frame edge: mark the world data-audit="world"
      var inWorld = el.closest && el.closest('[data-audit="world"]');
      if (inWorld) { /* position checks do not apply */ }
      else if (x0 < -1 || y0 < -1 || x1 > W + 1 || y1 > H + 1) {
        issues.push({ level: 'error', rule: 'text-clipped', text: name, detail: 'crosses the frame edge' });
      } else if (x0 < safe.left * W - 1 || y0 < safe.top * H - 1 || x1 > W * (1 - safe.right) + 1 || y1 > H * (1 - safe.bottom) + 1) {
        issues.push({ level: 'warn', rule: 'outside-safe-area', text: name, detail: 'box ' + [x0, y0, x1, y1].map(Math.round).join(',') });
      }

      var fg = parseColor(cs.color), bg = backdrop(el);
      if (fg && bg) {
        var ratio = M.contrast(hex(fg), hex(bg));
        var need = px >= short * 0.045 ? 3 : 4.5;
        if (ratio < need) issues.push({ level: 'error', rule: 'low-contrast', text: name, detail: ratio.toFixed(2) + ':1, needs ' + need + ':1' });
      }
    }
    var nf = Object.keys(fams).length, ns = Object.keys(sizes).length;
    if (nf > 2) issues.push({ level: 'warn', rule: 'too-many-fonts', text: Object.keys(fams).join(', '), detail: nf + ' families on screen, maximum 2' });
    if (ns > 4) issues.push({ level: 'warn', rule: 'too-many-sizes', text: Object.keys(sizes).join(', '), detail: ns + ' text sizes on screen, maximum 4' });
    return { issues: issues, stats: { textBlocks: count, fonts: Object.keys(fams), sizes: Object.keys(sizes).map(Number) } };
  };

  /* ─────────────────────────── export ─────────────────────────── */
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  root.M = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
