# 11 - Build path A: the stage

The stage is one HTML file plus `motion-kit.js`. Every frame is drawn by pure functions of time, so the
film scrubs in a browser and renders frame-exact to MP4 with `scripts/render.mjs`. No npm install.

## Contents

1. Project layout
2. Anatomy of a film
3. The golden rule: pure functions of time
4. motion-kit API
5. Patterns
6. Assets: fonts, images, SVG, video
7. Preview and render commands
8. Troubleshooting

## 1. Project layout

```
my-film/
  film.html            ← copied from <skill>/assets/stage.html
  motion-kit.js        ← copied from <skill>/assets/motion-kit.js (keep beside film.html)
  fonts/               ← bundled font files (woff2)
  img/                 ← images, SVGs
  cues.json  mix.wav   ← sound, if any
  review/              ← stills and contact sheets (generated)
  out/                 ← renders (generated)
```

Paste the approved Direction Card and shot plan into the comment at the top of `film.html`. The code
below it must match them; when the plan changes, change the comment too.

## 2. Anatomy of a film

```html
<div id="stage">
  <section class="scene" id="s1"> … </section>      <!-- one section per shot -->
  <section class="scene" id="s2"> … </section>
  <div id="wipe"></div>                              <!-- things that span shots sit after the scenes -->
</div>
<script src="motion-kit.js"></script>
<script>
M.film({
  width: 1920, height: 1080, fps: 30, duration: 12,
  stage: '#stage',
  setup(ctx) { /* once, after fonts load: split text, build cameras, measure */ },
  scenes: [
    { el: '#s1', start: 0,   dur: 3.1, update(lt, ctx) { /* lt = seconds since this scene began */ } },
    { el: '#s2', start: 3.1, dur: 5.6, update(lt, ctx) { } }
  ],
  update(t, ctx) { /* optional: every frame, global time - transitions, persistent layers */ }
});
</script>
```

- A scene's element is visible only while `start ≤ t < start + dur`. Scenes may overlap in time; DOM
  order decides which is on top. The last scene stays visible on the final frame.
- `ctx` carries `width, height, fps, duration, view {width,height}, t, frame`, and inside a scene `dur`
  and `p` (0–1 progress of the scene).
- Layout is ordinary HTML/CSS in **frame pixels** (`#stage` is exactly `width × height`). Position with
  absolute coordinates on the grid; animate with transforms.

## 3. The golden rule: pure functions of time

The renderer asks for frame 217, then 218, and for motion blur it asks for times between frames. The
preview lets you scrub backwards. So:

| Never | Instead |
|---|---|
| `Math.random()` | `M.rand(seed)`, `M.randRange(seed, a, b)`, `M.noise(x, seed)` |
| `Date.now()`, `performance.now()`, `setTimeout`, `setInterval`, own `requestAnimationFrame` | the `t` / `lt` you are given |
| CSS `transition`, `animation`, `@keyframes` | compute the value and set it with `M.set` / `style` |
| `value += step` each frame; `if (!started) {…}` flags; counters | `value = f(t)` |
| Smoothing toward a target frame by frame | closed form (`M.spring`, `M.tween`) or simulate once in `setup()` (`M.camera.follow`) |
| Creating/removing DOM nodes during `update` | create everything in `setup()`, show/hide with opacity or visibility |
| `<video autoplay>`, GIFs, Lottie players running on their own clock | seek them from `t` (section 6) |

Test: jump straight to any time (`film.html?t=7.3`) and it must look identical to arriving there by
playing. If it does not, something is carrying state.

## 4. motion-kit API

**Math**

| Call | Returns |
|---|---|
| `M.clamp(v, a=0, b=1)` · `M.lerp(a, b, p)` · `M.invLerp(a, b, v)` | the usual |
| `M.remap(v, a, b, c, d, ease?)` | v mapped from [a,b] to [c,d], clamped, optionally eased |
| `M.frames(seconds, fps)` · `M.seconds(frames, fps)` | conversions (frames rounded) |

**Time → value**

| Call | Use |
|---|---|
| `M.tween(t, start, dur, from, to, ease?)` | The workhorse: value of a move, clamped before and after |
| `M.prog(t, start, dur, ease?)` | 0→1 progress of a window (opacity, mix amounts, anything) |
| `M.envelope(t, start, inDur, end, outDur, easeIn?, easeOut?)` | 0→1→0: appear, hold, disappear |
| `M.keys(t, [[time, value, easeIntoKey?], …])` | Keyframe track; value is a number or a flat object |
| `M.stagger(i, each, count?, maxTotal?)` | Delay for item i, capped so the group fits `maxTotal` |
| `M.spring(elapsed, preset)` | 0→1 damped spring, closed form. Presets in `M.springs`: `soft standard snappy punchy bouncy heavy` |
| `M.springDuration(preset)` | Seconds until that spring has settled |

**Easing** - `M.ease.*`: `enter soft exit move smooth snap pop punch whip linear`, the classics
(`inQuad … outExpo`, `inOutCubic` …), factories `outBack(s)`, `inBack(s)`, `steps(n)`, and
`M.bezier(x1, y1, x2, y2)` for any CSS curve.

**Random and noise** - `M.rand(seed)` · `M.randRange(seed, a, b)` · `M.noise(x, seed)` 0–1 smooth ·
`M.snoise(x, seed)` −1–1. Seeds may be numbers or strings; use distinct seeds per property
(`i`, `i + 0.5`, `'rot' + i`).

**Colour** - `M.mix(hexA, hexB, p, 'oklab'|'oklch')` · `M.oklch(L, C, H)` → hex · `M.toOklch(hex)` ·
`M.contrast(hexA, hexB)` · `M.luminance(hex)`.

**Camera** (see `07-camera.md`) - `M.camera.fit(rect, view, pad)` · `path(t, keys)` ·
`follow(targetFn, opts)` → sampler · `layer(cam, factor, origin)` · `shake(t, t0, opts)` ·
`drift(t, opts)` · `add(cam, …offsets)` · `apply(el, cam, view)` · `transform(cam, view)` · `speed(camFn, t)`.

**DOM**

| Call | Use |
|---|---|
| `M.$(sel, scope?)` · `M.$$(sel, scope?)` | querySelector / querySelectorAll as an array |
| `M.set(el, { x, y, scale, scaleX, scaleY, rotate, skewX, opacity, blur, clip, origin })` | Write transform, opacity, filter blur, clip-path in one call. It **replaces** the element's transform each time |
| `M.split(el, 'words'|'chars')` | Wrap text units in spans; returns them in reading order. Call once in `setup()` |
| `M.lines(units)` | Group split units into visual lines (after fonts load) |
| `M.safeArea(w, h)` | Safe-area insets as fractions |

**Hooks for the renderer** (set up by `M.film`): `window.__seek(t)`, `__meta`, `__audit()`, `__label(on)`,
`__guides(on)`. URL parameters: `?t=2.5` freeze · `?guides=1` · `?capture=1`.

## 5. Patterns

**Entrance with a held end state**
```js
M.set(card, { y: M.tween(lt, 0.4, 0.5, 60, 0, M.ease.enter), opacity: M.prog(lt, 0.4, 0.25) });
```

**Enter, hold, exit in one expression**
```js
const vis = M.envelope(lt, 0.3, 0.45, 2.6, 0.3);                 // in at 0.3, gone by 2.6
M.set(label, { y: (1 - vis) * 30, opacity: vis });
```

**Staggered group**
```js
items.forEach((el, i) => {
  const at = 0.5 + M.stagger(i, 0.07, items.length, 0.7);
  M.set(el, { y: M.tween(lt, at, 0.5, 48, 0), opacity: M.prog(lt, at, 0.25) });
});
```

**Reaction to a landing (causality)**
```js
const since = lt - LAND;                                          // LAND = the moment something arrives
M.set(dot,   { scale: M.spring(since, M.springs.punchy) });
M.set(label, { opacity: M.prog(since, 0.08, 0.25), y: M.tween(since, 0.08, 0.4, 16, 0) });
```

**Line mask reveal** (wrapper has `overflow:hidden`)
```js
M.set(inner, { y: M.tween(lt, at, 0.6, lineHeight * 1.05, 0, M.ease.enter) });
```

**Draw a line** (SVG; set `stroke-dasharray` to the length once in `setup()`)
```js
path.setAttribute('stroke-dashoffset', len * (1 - M.prog(lt, at, 0.8, M.ease.move)));
```

**Image opens from a mask**
```js
const p = M.prog(lt, at, 0.7, M.ease.inOutCubic);
M.set(frame, { clip: `inset(0 ${50 - 50 * p}% 0 ${50 - 50 * p}% round 24px)` });   // opens from the centre line
M.set(img,   { scale: M.lerp(1.12, 1, p) });                                       // settles underneath
```

**Colour change**
```js
el.style.background = M.mix(OFF, ON, M.prog(since, 0, 0.2));
```

**Living hold**
```js
M.set(composition, { scale: M.tween(lt, landed, dur - landed, 1, 1.015, M.ease.linear) });
```

**Seamless loop value** (period = film duration, `n` whole cycles)
```js
const a = (t / DURATION) * Math.PI * 2 * n;
M.set(shape, { x: Math.cos(a) * 40, y: Math.sin(a) * 24 });
```

**Tokens shared by CSS and JS**
```js
const C = { ground: '#2238E8', text: '#FFFFFF', accent: '#FFD23F' };
Object.entries(C).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, v));
const T = { enter: 0.55, stagger: 0.11 };                          // seconds, from the Direction Card
```

Remember `M.set` overwrites `transform`. To combine a base position with animation, put the base
position in CSS `left/top` (static) and animate the offset, or nest two elements.

## 6. Assets: fonts, images, SVG, video

- **Fonts:** bundle files and declare `@font-face` (see `05-typography.md`). `setup()` runs after
  `document.fonts.ready`, so measuring text there is safe.
- **Images:** local files with relative paths. Size them at or above display size × the largest zoom.
  Add `decoding="sync"` so a frame is never captured mid-decode. Check a still.
- **SVG:** inline it in the HTML to animate its parts (`stroke-dashoffset`, transforms, fills). Give
  parts ids. For draw-on, `getTotalLength()` in `setup()`.
- **Video inside the film:** do not play a `<video>` element; its seeks are asynchronous, so a frame can
  be captured before the picture has updated. Extract the frames you need into an image sequence
  (`ffmpeg -i clip.mp4 -vf fps=30 img/clip-%04d.jpg`), preload them in `setup()`, and show the one for
  the current frame by index.
- **Canvas / WebGL:** fine, as long as the drawing is a function of `t`. Draw inside `update`.
- **Remote assets** (CDN fonts, images): avoid. A render must not depend on the network.

## 7. Preview and render commands

Preview: open `film.html` in a browser. Space plays/pauses, ←/→ steps one frame, shift+←/→ one second,
`g` toggles safe-area guides, `0` restarts, click the bar to scrub. `film.html?t=4.2` opens frozen.

```bash
S=<path-to-skill>/scripts

node $S/render.mjs stills film.html                       # 9 stills + review/sheet.png + PREFLIGHT
node $S/render.mjs stills film.html --at 0.5,2.6,11.9 --guides
node $S/render.mjs burst  film.html --at 3.1 --frames 9 --step 2     # every 2nd frame around 3.1s
node $S/render.mjs video  film.html --out out/draft.mp4 --scale 0.5  # quick draft
node $S/render.mjs video  film.html --out out/draft.mp4 --from 2 --to 5   # one section
node $S/render.mjs energy out/draft.mp4
node $S/render.mjs video  film.html --out out/film.mp4 --blur 8 --audio mix.wav   # final
node $S/render.mjs video  film.html --out out/film.mp4 --gif                      # plus a GIF
```

`--scale 2` renders 1080p layouts at 4K. Output is H.264, yuv420p, Rec.709-tagged, faststart; frame count
and duration are printed at the end, check they match the plan (`duration × fps`).

Render time is roughly 0.1s per 1080p frame for simple scenes, more with heavy filters, multiplied by the
blur sample count. Draft at half scale without blur; render final once.

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "not a motion-director film" | page did not call `M.film`, or a script error stopped it | check the PAGE ERRORS list; open the file in a browser console |
| Stills differ from the preview | state carried between frames; CSS animation; late font | apply section 3; bundle fonts |
| Text reflows between runs | font not loaded or missing on this machine | bundle the font; look at letterforms in a still |
| Blank or half-drawn images | image not decoded when captured | `decoding="sync"`; preload in `setup()` |
| Elements flicker at scene boundaries | two scenes overlap without cover | align `start`/`dur` with the transition's cover instant; run a `burst` |
| Preflight flags world content as clipped | camera world not marked | `data-audit="world"` on the world element |
| Browser fails to start in a container | sandbox restrictions | the script retries with `--no-sandbox`; or set `MOTION_NO_SANDBOX=1` |
| No browser found | none installed | `npx playwright install chromium`, or set `CHROME_PATH` |
| Odd output size error | H.264 needs even dimensions | use even `width`/`height`, or a different `--scale` |
| Render is very slow | heavy filters on big layers; blur samples | see `09-effects.md` §12; draft without `--blur` |
