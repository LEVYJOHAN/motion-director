# 09 - Effects

An effect is anything beyond shape, colour, type and movement: blur, glow, grain, shadows, particles,
light, distortion. Effects are seasoning. A piece with none can be excellent; a piece with eight is a
demo reel of a plugin folder.

## Contents

1. The effects budget
2. Motion blur
3. Grain and texture
4. Depth of field and focus
5. Glow and light
6. Shadows
7. Trails, echoes and smears
8. Particles
9. Backgrounds that move
10. Distortion: glitch, RGB split, displacement
11. Masks and mattes
12. Performance and render cost
13. Checklist

## 1. The effects budget

- At most **2 effect types** per film, plus optional grain. Name them in the Direction Card with the
  reason for each.
- Every effect answers: *what does this tell the viewer?* Speed (motion blur), depth (focus, shadow),
  material (grain, light), impact (shake, flash), connection (trail). "Polish" is not an answer.
- An effect applied to everything is a filter, not a decision. Apply it where the meaning is.
- Build the film with zero effects first. Add them in the last pass, one at a time, and compare stills
  before and after. If the frame is not clearly better, remove it.

| Feel | Effects that belong | Keep away from |
|---|---|---|
| Premium | fine grain, shallow depth of field, one slow light sweep | shake, glitch, trails, heavy glow |
| Clean | none; motion blur on fast moves only | grain on flat UI, glow, particles |
| Playful | squash and stretch, smear frames, short trails, confetti once | depth of field, glitch |
| Bold | motion blur, shake, flash frames, one glitch/RGB split, speed lines | soft glows, slow drifts |

## 2. Motion blur

**Says:** this is moving fast. It also hides the strobing of fast moves at 30fps.

**When:** something crosses more than about 4% of the frame width per frame (≈ 75px at 1920, 30fps):
whip pans, snap zooms, slams, zoom-throughs, fast wipes. Not needed for slow or small moves.

**How (stage path):** real, sub-frame blur at render time. The film code does not change.

```bash
node scripts/render.mjs video film.html --out film.mp4 --blur 8 --shutter 180
```

`--blur N` renders N sub-frames per frame and averages them (render time × N). 6–8 samples are enough
for most moves; 12–16 for whip pans and very fast text. `--shutter` is the angle: 180° is the film
standard; 90° is crisper and choppier (action); 270–360° is smeary and dreamlike.

**Cheaper fakes** when a full blurred render is too slow: a directional `filter: blur()` cannot be done
in CSS, so use a stretch instead: scale the element 1.1–1.4× along its direction of travel and fade it
slightly during the fastest 3–4 frames; or draw 3–4 trailing copies (section 7).

**Do not:** blur text while it must be read; leave blur on slow moves (it reads as soft focus); use a
plain gaussian blur as "motion blur" (it has no direction).

## 3. Grain and texture

**Says:** this is a material, not a screen. Also breaks up banding in gradients and dark areas.

**When:** premium and cinematic pieces; any frame with large soft gradients or deep dark fields. Not on
flat, graphic, brightly coloured pieces (it just looks dirty) and not on UI demos.

**How:** an SVG turbulence layer over everything, low opacity, blend mode overlay or soft-light.

```html
<svg class="grain" width="100%" height="100%" style="position:absolute;inset:0;z-index:90;pointer-events:none;mix-blend-mode:overlay;opacity:.08">
  <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="1"/></filter>
  <rect width="100%" height="100%" filter="url(#g)"/>
</svg>
```
```js
// animate it: change the seed on whole frames, 12–15 times a second (every 2nd frame at 30fps)
turbulence.setAttribute('seed', Math.floor(ctx.frame / 2) % 60);
```

Opacity 4–10%. Static grain (never changing) looks like a dirty lens; grain changing every frame at full
strength shimmers after compression: change it at 12–15Hz. Grain raises the bitrate needed: render with
`--crf 14` when grain is on.

## 4. Depth of field and focus

**Says:** look at this plane, not that one.

**When:** layered scenes with a clear subject; product and premium shots; racking attention from one
thing to another without a cut.

**How:** `filter: blur()` on whole layers, never on the subject while it is the subject.

| Plane | Blur |
|---|---|
| Subject | 0 |
| Midground behind | 2–5px |
| Background | 6–14px |
| Foreground element passing | 8–20px, and darker |

Rack focus: animate two layers' blur in opposite directions over 0.4–0.8s (`ease.move`). One rack per
shot. Rack-in entrance (blur 12 → 0 with a 3% scale settle): once per film, premium only.

**Do not:** blur text and call it depth; blur backgrounds that are already flat colour (nothing changes);
animate large blurs on many layers at once (very slow to render).

## 5. Glow and light

**Says:** this emits light, or light is passing over this.

Glow is the most abused effect in generated work. Default: **no glow.**

**When allowed:** the subject is literally luminous (a screen in a dark scene, a neon sign, a star, a
laser line), or one light sweep reveals a logo or a product once.

**How:**

- Emissive glow: two stacked shadows of the object's own colour, tight and wide:
  `filter: drop-shadow(0 0 6px C) drop-shadow(0 0 28px C)` at 40–70% alpha, on a dark ground only.
- Light sweep: a narrow diagonal gradient band (white at 15–35% alpha, 15–25% of the object's width)
  travelling once across the object in 0.6–0.9s, `ease.inOutCubic`, masked to the object's shape.
- Vignette: a radial darkening of the corners, 8–18%, to hold the eye in the middle. Barely visible.

**Do not:** glow text for style; glow buttons; glow on a light ground; add lens flares; put a glow
behind every card.

## 6. Shadows

**Says:** this is above that.

- A shadow appears only where there is real elevation, and changes when the elevation changes (a card
  lifting gets a larger, softer, lighter shadow).
- One light direction for the whole film (usually from the top or top-left): every shadow falls the same way.
- Shape: `0 Y B −S rgba(ground-dark, A)`: offset Y ≈ elevation, blur B ≈ 2–3× Y, negative spread to keep
  it under the object, alpha 15–35%. Tint the shadow with the ground hue; never pure grey or black.
- On flat graphic pieces use **no shadows**: separate surfaces by tone step.

**Do not:** the soft grey shadow under every card; hard offset block shadows unless the whole piece is
in that style; shadows on text.

## 7. Trails, echoes and smears

**Says:** this came from there, fast.

- **Echo trail:** 3–5 copies of the element drawn at earlier times (`t − 0.03`, `t − 0.06`, …) with
  falling opacity (40%, 25%, 12%). Because the film is a function of time, a copy is just the same
  function sampled earlier. Fade the trail out as the element lands.
- **Smear frame (playful):** for the 2–3 fastest frames, stretch the element along its path up to 2×
  and drop the copies. Cartoon vocabulary.
- **Path trail:** a line drawn behind a moving dot (`stroke-dashoffset`), which then fades or stays as a
  route. Good for journeys and connections.
- **Speed lines (bold):** a few thin streaks in the direction of travel during a whip or slam, 3–6
  frames only.

Do not combine trails with full motion blur on the same element.

## 8. Particles

**Says:** something burst, scattered, gathered, or is made of many.

**When allowed:** an event with a cause (an impact scatters fragments, a logo assembles from pieces,
confetti at the single payoff of a playful piece, data points gathering into a chart). **Not** as
drifting ambient dots, floating orbs, or a "tech" constellation behind the text: those are tells.

**How:** deterministic. Each particle's whole life is a function of its index and time.

```js
// burst at time T0 from (ox, oy): N particles, gravity, drag, seeded
for (let i = 0; i < N; i++) {
  const age = t - T0 - M.rand(i + 0.1) * 0.08;            // slight spread in start time
  if (age < 0 || age > life) { hide(i); continue; }
  const ang = M.rand(i) * Math.PI * 2, spd = M.randRange(i + 0.5, 300, 900);
  const drag = 1 - Math.exp(-3 * age);                    // decelerating travel
  const x = ox + Math.cos(ang) * spd * drag / 3;
  const y = oy + Math.sin(ang) * spd * drag / 3 + 600 * age * age;   // gravity
  M.set(p[i], { x, y, rotate: age * M.randRange(i + 0.9, -400, 400), opacity: 1 - M.prog(age, life * 0.6, life * 0.4) });
}
```

10–40 particles read as a burst; hundreds read as noise and cost render time. Particles share the
palette (accent + text), vary in size across two or three steps, and are gone within 0.6–1.2s.

## 9. Backgrounds that move

A moving background is ambient: it must never win attention from the content.

- Contrast within the background ≤ 10% lightness; speed ≤ one cycle per 8–20s; no hard edges crossing text.
- Good ambient sources: a slow two-stop gradient drift, a large soft shape breathing, a parallax grid
  that only moves with the camera, slow noise-driven lines, real footage blurred and graded.
- Loop seamlessly (see `02-structure-and-pacing.md`, loops) when the piece loops.
- Under a dense text frame, the best background is flat.

## 10. Distortion: glitch, RGB split, displacement

**Says:** signal error, digital energy, disruption.

Bold pieces only, and for **2–5 frames at a time**, on a hit or a cut, at most three times per film.

- RGB split: three copies of the element tinted red, green, blue (blend mode screen on dark), offset
  ±4–12px horizontally, snapping back to zero.
- Slice glitch: 3–6 horizontal bands of the frame shifted sideways by seeded random amounts, changing
  every frame for 3–4 frames.
- Displacement/wobble (SVG `feDisplacementMap`): for liquid, heat or playful wobble; keep it slow and small.

A piece that glitches continuously is unreadable and dated. Never glitch a logo's final lock-up.

## 11. Masks and mattes

Not an effect so much as a core tool: `clip-path` and `overflow: hidden` are how things appear with a
source instead of fading from nowhere.

- Text rises from a line mask; images open from a shape; panels wipe from an edge.
- `clip-path: inset(t r b l round R)` animates cleanly; `circle(r at x y)` and `polygon()` too, as long
  as the number of points stays the same.
- A mask edge should usually coincide with something visible (a line, an edge of a card) or be the
  frame edge, so the reveal has a physical logic.

## 12. Performance and render cost

- Each frame is a browser screenshot: heavy filters slow every frame. Large `blur()` radii on large
  layers, many stacked `drop-shadow`s, and SVG filters over the full frame are the expensive ones.
- Budget: a 1080p frame should render in well under a second. If stills take seconds, remove filters
  from big layers or pre-render that layer to an image.
- Motion blur multiplies total render time by its sample count: use it for the final render, not drafts.
- Draft with `--scale 0.5` and without `--blur`.

## 13. Checklist

- [ ] ≤ 2 effect types + optional grain, each named with its reason in the Direction Card.
- [ ] The film was complete and good before any effect was added.
- [ ] No effect touches text while it is being read.
- [ ] No glow, particles, or glitch without a literal cause.
- [ ] One light direction; shadows only for real elevation.
- [ ] Before/after stills compared for every effect; anything that did not clearly help was removed.
