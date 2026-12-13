# 14 - Build path D: specs for other tools

Sometimes the film is built somewhere you cannot run: After Effects, Blender, Rive, a Lottie pipeline,
or an AI video model. Then your deliverable is a **spec** precise enough that the builder makes no
creative decisions, plus the review of whatever comes back. The Direction Card and the shot plan are
already most of that spec.

## Contents

1. The motion spec
2. After Effects
3. Blender and other 3D tools
4. Lottie and Rive
5. AI video and image models
6. Reviewing what comes back

## 1. The motion spec

Deliver one document with these parts, in this order:

1. **Direction Card** (complete).
2. **Shot plan** table with frame-accurate start and end for every shot.
3. **Tokens**: colours as hex with roles; type family, weights and sizes in px at the frame size; the
   grid (margin, columns, gutter); safe-area insets.
4. **Motion language table**: every curve as a cubic-bezier, every duration in ms and frames.
5. **Per-shot sheets**, one per shot:

```
SHOT S2 · 3.10–8.70s · frames 93–261 · 1920×1080
Layout     : world 5600×1080; four cards at x = 760, 2060, 3360, 4660; overlay progress bar bottom-left (110, 980)
Elements   : card 520×200 r28 fill surface → white when active; title 56/700; note 34/400; signal dot 52px accent
Timeline   : f93  cards fade up 40px→0, 15f, stagger 2f, ease (0.16,1,0.3,1)
             f107 dot arrives card 1: card scale 0.94→1 spring(300,30), fill → white 6f, ripple 18f
             f118–146 dot travels to card 2, 28f, ease (0.65,0,0.35,1); line draws with it
             … (every event with its frame)
Camera     : follows the dot: lag ≈ 0.4s, leads by ≈ 0.18s of velocity, zoom 1.3, subject 150px left and 150px below centre
Holds      : 11f on each card; 20f on the last
Sound      : tick on f107, f147, f187, f226 (−12 dB); whoosh f253–261 under the exit wipe
Exit       : accent wipe from left, covers at f261
```

6. **Style frames**: stills of each shot's key frame (render them with the stage if you can; a rough
   static HTML layout is enough), so layout is not left to interpretation.
7. **Deliverables and export settings** (from `15-review-and-delivery.md`).

Write events as *frame numbers*, not adjectives. "Quickly" and "smoothly" are not specifications.

## 2. After Effects

| Spec term | In After Effects |
|---|---|
| Frame size, fps, duration | Composition settings; one precomp per shot, a master comp for the edit |
| Tokens | A control layer with Colour and Slider controls; link properties with expressions so one change updates all |
| cubic-bezier(x1, y1, x2, y2) | Graph Editor on the speed graph. Rough mapping for a 0→100% move: outgoing influence ≈ x1 × 100%, incoming influence ≈ (1 − x2) × 100%. `(0.16, 1, 0.3, 1)` ≈ out 16% (high velocity), in 70%: fast start, long settle |
| Ease-out / ease-in | Easy Ease is only a start (33%/33%); push the landing influence to 70–90% |
| Spring / overshoot | An overshoot expression on the property, or extra keyframes: +overshoot at ~70% of the time, then settle |
| Stagger | Offset layers in time by N frames (sequence layers), not by copying keyframes by hand |
| Mask reveal | Track matte or a mask path on the layer; text rises behind a matte |
| Draw-on | Trim Paths (shape layers) |
| Follow camera | Null object carrying the camera, position driven with a smoothing/delay expression from the subject's position; or parent and offset keys |
| Parallax | 3D layers at different Z with one camera; or 2D layers with scaled position links |
| Motion blur | Layer + comp motion blur switches; shutter angle 180°, samples 16 |
| Grain | Adjustment layer with noise/grain at 4–10%, changing every 2 frames |
| Text units | Text animators with a range selector (by words / characters), ease high and low set on the selector |
| Sound sync | Markers on the audio layer at each cue frame |

Colour: work in a Rec.709 project, 16 bpc for gradients; export a master (ProRes 422 HQ or 4444) and an
H.264 delivery tagged Rec.709. Judge colour in a browser or a standard player, not QuickTime alone.

## 3. Blender and other 3D tools

- Scene: fps and resolution from the card; frame range = the shot's frames. Colour management set to a
  standard (not filmic-look) view for flat graphic pieces, so hex colours come out as specified.
- **Animation curves:** every keyframe pair uses Bezier interpolation with handles shaped to the
  motion language; default handles are close to ease-in-out and make everything float. For arrivals,
  pull the landing handle long and the departure handle short. Never leave linear or constant
  interpolation on a move.
- **Camera:** focal length 50–85mm for products and UI, 24–35mm for spaces. One move per shot. Animate
  the camera through an empty (a parent object) for clean orbits and pushes. Depth of field on the
  subject, f-stop chosen so the background is soft but shapes remain.
- **Follow camera:** a track-to constraint to the subject plus damped following of position; bake it,
  then smooth the baked curve so there is no jitter.
- **Light:** one key direction for the film, a soft fill, a rim to separate the subject from the ground.
  Flat, even light kills form.
- **Materials:** two or three, matching the palette roles. A full-colour or neutral backdrop sweep.
- **Render:** preview with a fast engine and low samples; check stills at the shot's key frames before
  committing to a full render. Motion blur on for fast moves. Output an image sequence, then encode.
- 3D text and logos: bevel sparingly; keep the final lock-up frontal and undistorted.

## 4. Lottie and Rive

For animations that ship inside apps and sites as vector files.

- **Lottie** (exported from After Effects or built in a Lottie editor): supports shapes, paths, trims,
  masks, transforms, opacity, basic text. Avoid: effects, layer styles, expressions (limited),
  3D layers, large images, track mattes on many layers (slow). Keep it under ~100KB and ~60 layers.
  Loop points must match exactly (first frame = last + 1).
- **Rive:** state machines for interactive pieces (hover, press, toggles, progress). Specify the
  states, the inputs, and each transition's duration and curve. Good for icons, buttons, mascots,
  loaders.
- In both: durations follow the web table in `13-build-web.md` when the animation is UI feedback, and
  the video rules when it is a hero illustration.
- Deliver the motion language as numbers (curves, ms) so the animator can enter them directly.

## 5. AI video and image models

Generative video is good at texture, light, organic movement and photographic footage. It is bad at
exact text, exact layout, brand colours, logos, and precise timing. Plan around that:

- **Never ask a video model to render the text, the logo, or the UI.** Generate clean plates
  (backgrounds, product-like footage, abstract movement) and composite type, logo and graphics on top
  with a deterministic path (stage or Remotion). That is the only way to get correct words and brand marks.
- One shot per generation. One camera move per shot. Short shots (3–6s) cut together beat a long one.
- Write the prompt like a shot description, in this order:

```
SUBJECT   : what is in frame, material, colour (name colours plainly; give the hex in notes for grading)
ACTION    : the single thing that happens, start state → end state
CAMERA    : shot size (wide / medium / close / macro), lens feel, ONE move (slow push in / locked off / orbit left), speed
LIGHT     : direction, quality (soft window light, hard top light), time of day
STYLE     : medium (studio product photography, flat 2D animation, macro footage), 2–3 concrete references of kind, not artists
FRAME     : aspect ratio, where the empty space must be for text (e.g. "left third empty and dark")
DURATION  : seconds; "movement begins immediately and settles by the end"
AVOID     : text, letters, logos, watermarks, extra objects, fast cuts, camera shake
```

- Ask for **negative space** where the type will go, and for a ground that matches the palette, so the
  composite is clean.
- Keep continuity across generated shots with a fixed style paragraph reused verbatim, the same seed or
  reference image where the tool allows, and one grade applied to all plates afterwards.
- Generated footage rarely loops and rarely ends on a hold: cut on motion, and take holds from your
  graphic layers.
- Tell the user plainly which parts are generated, and check usage rights for the model's output if the
  piece is commercial. Do not spend paid generation credits without the user's go-ahead.

Image models (for stills, textures, backgrounds) follow the same split: generate pictures, never the
typography; unify with one grade; never present a generated product or customer photo as real.

## 6. Reviewing what comes back

Whatever tool built it, the review is the same (`15-review-and-delivery.md`):

- Extract stills at each shot's key frame and at every transition:
  `ffmpeg -i film.mp4 -vf "fps=1/1.2,scale=640:-2,tile=3x3:padding=10:margin=10" -frames:v 1 sheet.png`
- A burst around a moment: `ffmpeg -ss 3.0 -i film.mp4 -frames:v 9 -vf "scale=640:-2,tile=3x3" burst.png`
- `node scripts/render.mjs energy film.mp4` for holds and rhythm; `node scripts/audio.mjs info film.mp4`
  for loudness.
- Compare against the spec line by line: sizes, colours (sample pixels), timings (frame numbers), holds.
- Return fixes as a numbered list of *frame number → what is wrong → what it should be*.
