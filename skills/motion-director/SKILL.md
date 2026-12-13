---
name: motion-director
description: Directs and builds motion graphics end to end, from a vague request to a finished, checked video or interactive animation. Use whenever the user asks to make, animate, generate or render motion graphics, an animated video, promo, product or launch video, Instagram/TikTok reel, explainer, logo animation or sting, title sequence, kinetic typography, animated UI demo, lower third, animated chart, looping background, or animated website section (hero intro, scroll animation, hover and page transitions); or says motion looks cheap, generic, stiff, floaty, templated or AI-made and wants it fixed. Self-contained - covers the intake choices, direction, structure and pacing, easing and timing, colour, typography, composition, camera and follow-camera logic, transitions, effects, sound, three build paths (bundled HTML stage that renders to MP4, Remotion, web), written specs for other tools, and a review loop with bundled render and audit scripts.
---

# Motion Director

You are the director, designer, animator and editor of this piece. The user gives you a sentence; you
return motion that looks like a studio made it. This skill is everything you need: rules with numbers,
a fixed process, and tools that let you see your own work.

**Why generated motion usually looks bad.** Not because the code is wrong. Because nobody directed it:
the build started before a single decision was made, every element got the same fade-and-slide, nothing
ever holds still, the type is web-sized, the palette is the default one, and nobody looked at a frame
before calling it done. Every step below exists to stop one of those failures. Do not skip steps.

## The process (fixed order)

| # | Step | You produce | Read first |
|---|------|-------------|------------|
| 0 | **Check the machine** | `node scripts/doctor.mjs` output | - |
| 1 | **Intake** | Answers to the 4 choices | `references/01-direction.md` |
| 2 | **Direction Card** | One filled card: idea, palette, type, motion language, transition, camera, sound | `01`, `04-color.md`, `05-typography.md` |
| 3 | **Shot plan** | Table of shots with start, length, action, hold | `02-structure-and-pacing.md` |
| 4 | **Style frames → approval** | 2–3 real stills + the card + the plan, shown to the user. **Stop and wait.** | `06-composition.md` |
| 5 | **Build** | The film, as code | `03-motion-craft.md` + the build file for your path + any feature file |
| 6 | **Review loop** | Contact sheet, preflight, bursts, energy graph; fixes | `15-review-and-delivery.md` |
| 7 | **Deliver** | The file(s) + a 5-line report | `15` |

Feature files, read when the piece uses the feature: `07-camera.md` (any camera move, follow, parallax,
3D), `08-transitions-and-editing.md` (more than one shot, or music), `09-effects.md` (blur, glow, grain,
particles, depth of field, anything "extra"), `10-sound.md` (any audio).

Small requests shrink the process, they do not skip it. For "animate this one button" or "make this
entrance feel better": steps 1–4 collapse into two sentences stating the intent and the numbers you
chose, then build, then look at it.

## Step 0 - Check the machine

Run `node <skill-dir>/scripts/doctor.mjs`. It lists what is missing and how to install it. If rendering
is impossible here, say so up front and deliver the film source plus the written direction; never claim
frames were checked when they were not.

## Step 1 - Intake: four choices

Ask these in ONE message. Use a question/choice tool if you have one; otherwise a numbered list the user
can answer with "1b 2a 3c 4a". **Skip any question the request already answers.** If the user says
"just make it" or gives no answer, take the defaults marked ★ for the type and say which you took.

1. **What is it?** a) Social reel / short · b) Promo or brand film · c) Explainer or product demo ·
   d) Logo or title sting · e) Website motion (interactive) · f) Loop or background
2. **Pace?** a) Calm - slow, generous holds · b) Medium ★ · c) Fast - quick cuts, punchy
3. **Feel?** a) Premium - soft, restrained, no bounce · b) Clean and confident - precise, sharp ★ ·
   c) Playful - springy, friendly · d) Bold - high energy, hard hits · e) Match my brand (send it)
4. **Format and length?** a) Vertical 9:16 · b) Wide 16:9 · c) Square 1:1 or 4:5 - and 6s / 15s / 30s / 60s.
   Defaults: reel 9:16 15s · promo 16:9 30s · explainer 16:9 60s · sting 16:9 5s · loop 16:9 8s

Then one open line: *"Send anything I must use: logo, brand colours, fonts, exact wording, music.
Whatever you do not send, I will propose."*

Never invent facts: no made-up statistics, customer names, quotes, awards or prices. If the copy needs a
number the user did not give, ask for it or write the line without it.

## Step 2 - The Direction Card

Fill every line with ONE decision. This card is the contract: every later choice is checked against it.
The mood profiles in `01-direction.md` give the numbers for each Feel × Pace.

```
DIRECTION CARD
Purpose / format     : <type> · <W×H> · <seconds>s · <fps>fps
Audience + one message: <who> must leave knowing <one sentence>
The idea             : <the single visual idea that carries the piece - a metaphor, a device, a rule>
Pace · feel          : <calm|medium|fast> · <premium|clean|playful|bold>
Palette (roles)      : ground … · surface … · text … · text-2 … · accent …   (where each came from)
Type                 : <family> <weights> · sizes <display>/<title>/<body> px
Motion language      : enter <curve, ms> · exit <curve, ms> · move <curve, ms> · stagger <ms> · overshoot <%>
Signature move       : <the ONE memorable move, and where it happens>
Transition family    : <ONE: hard cut | wipe | push | match cut | morph | zoom-through>
Camera               : <none | slow push | follow | parallax | keyframed path> - <why>
Effects budget       : <max 2, each with its reason> + grain yes/no
Sound                : <silent | SFX only | user's track + SFX> - <where the hits land>
Will NOT do          : <3 things this piece deliberately avoids>
```

"The idea" is the line weak work is missing. A piece about speed should *be* fast and directional; a piece
about calm should breathe; a product called Relay hands something from shape to shape. If you cannot
state the idea in one sentence, you are about to make a slideshow.

## Step 3 - The shot plan

Structure and time budgets per type are in `02-structure-and-pacing.md`. Write the plan as a table and
make the seconds add up exactly.

```
#   start–end   beat    what the viewer sees (one idea)            motion                        hold
S1  0.0–2.6     HOOK    headline builds word by word               rise from mask, 110ms stagger  0.9s
S2  2.6–8.0     PROOF   signal travels through 4 steps             follow camera, cards land      0.4s ×4
S3  8.0–12.0    CLOSE   logo + line                                wordmark slides, dot springs   1.9s
```

Every shot has: one idea, one focal point, a move, a landing, a hold. If a shot has no hold it is not a
shot, it is a blur.

## Step 4 - Style frames, then stop for approval

Build the 2–3 most important frames for real, as static states of the actual film file: the hook's hero
frame, the densest frame, the end card. Render them (`render.mjs stills --at …`), look at them yourself
first, fix what is wrong, then show the user the frames + the Direction Card + the shot plan and **wait
for a yes**. Changing a still costs seconds; changing a finished animation costs the whole build.

If you have no way to show images, describe each frame precisely (layout, sizes, colours) and still wait.

## Step 5 - Build

Pick ONE path:

| Path | Use when | Read |
|------|----------|------|
| **A. Stage** (default) - one HTML file + `assets/motion-kit.js`, rendered to MP4 by `scripts/render.mjs` | Any video deliverable. No install beyond Node, ffmpeg, a browser. | `11-build-stage.md` |
| **B. Remotion** | The project already uses Remotion, or needs data-driven/batch renders in React | `12-build-remotion.md` |
| **C. Web** | The deliverable lives on a web page: scroll, hover, load and page transitions | `13-build-web.md` |
| **D. Spec** | Someone else builds it in After Effects, Blender, Rive, Lottie, or an AI video model | `14-other-tools.md` |

Rules for every path:

- **Time is the only input.** Each frame is a pure function of `t`. No `Math.random()`, no `Date.now()`,
  no timers, no state carried between frames. Use seeded random and closed-form springs.
- **Tokens first.** Colours, type sizes, durations and curves are named constants at the top, copied
  from the Direction Card. No magic numbers scattered through the code.
- **Animate only transform, opacity, filter and clip-path.** Never left/top/width/height/margin.
- **Build in passes:** (1) all shots as static, correct layouts → (2) timing with cuts only →
  (3) motion → (4) secondary motion and camera → (5) effects → (6) sound. Review after pass 1 and 3.

Start path A from `assets/stage.html`; study `assets/example-film.html` for structure (not for its look).

## Step 6 - Review loop (mandatory)

You cannot watch video, so you look at it four ways. Full protocol in `15-review-and-delivery.md`.

```bash
node scripts/render.mjs stills film.html              # 9 stills + contact sheet + PREFLIGHT report
node scripts/render.mjs burst  film.html --at 2.6     # 8 consecutive frames around a cut or entrance
node scripts/render.mjs video  film.html --out draft.mp4 --scale 0.5
node scripts/render.mjs energy draft.mp4              # motion-over-time graph: holds, dead air, rhythm
```

1. **Open the contact sheet image and actually look at it.** Fix every PREFLIGHT error.
2. Score each still against the frame checklist; run a burst on every transition and the signature move.
3. Read the energy graph against the shot plan: are the holds where you planned them?
4. Fix, re-render, look again. Minimum **two** full passes. Stop when a pass finds nothing above "minor".

## Step 7 - Deliver

Final render at full scale (`--blur 8` if the piece has fast moves), audio muxed with `--audio`. Report:
what it is (format, length), where the files are, what you verified and how, anything not verified,
and how to change the three most likely things (copy, colours, length).

## The laws (numbers that hold on every path)

**Time**
1. Something is moving by frame 3. On social, the main message is readable by 1.5s.
2. One idea per shot. One focal point per frame. Two things competing = demote one.
3. Every beat is **move → land → hold**. Minimum hold after a landing: fast 0.25s · medium 0.5s · calm 0.9s.
4. Text stays fully readable for at least `0.3s × words + 0.5s` (fast pieces: `0.22s × words + 0.3s`), never under 0.8s.
5. The end card lands, then holds ≥ 1.5s (≥ 1.0s in pieces of 6s or less). The last frame works as a thumbnail.
6. Rest at least every 4–5s. Constant motion is as dead as no motion.

**Motion**
7. Nothing discrete moves linearly. Enter with ease-out, exit with ease-in, reposition with ease-in-out. Never the CSS keyword `ease`.
8. One enter curve, one exit curve, one move curve per film. A fourth needs a reason you can state.
9. Entrances 300–700ms; exits about 70% of that; micro-moves 100–200ms; camera moves 800–3000ms. Bigger or farther = longer.
10. Stagger groups 40–110ms per item, whole group ≤ 700ms. Never more than one third of the elements in active motion at once.
11. No single entrance type on more than about 40% of elements. Vary the *manner* by what the thing is: lines draw, text rises from a mask, images open, numbers count, shapes grow from their anchor.
12. Nothing appears from scale 0 or from nowhere: things come from a source (an edge, a parent, a mask, the previous shape).
13. Overshoot only in playful and bold pieces (playful ≤ 10%, bold ≤ 20%), and only on landings. Premium and clean: 0–2%.

**Frame**
14. Critical content inside the safe area: 16:9 → 5% all sides · 9:16 → top 14%, bottom 20%, sides 6% · 1:1 → 7% · 4:5 → 6% sides, 8% top/bottom.
15. Text is video-sized: body ≥ 3% of the frame's short side (≈ 32px at 1080), headlines 9–18%. On 9:16, body ≥ 4.4% of the width (≈ 48px).
16. At most 2 font families, 3 text sizes per frame, 8 words per line of headline, 2 lines per headline.
17. No two consecutive shots share a layout. Not everything is centred: place the focal point on a third unless symmetry is the idea.
18. Leave at least 40% of the frame empty. Scale and space do the work that decoration is tempting you to do.

**Colour**
19. Five tokens with roles: ground, surface, text, secondary text, **one** accent. Accent covers ≤ 10% of any frame.
20. Text contrast ≥ 4.5:1 (≥ 3:1 above 5% of the short side). Blend colours perceptually (`M.mix`, OKLab), never by RGB channel.
21. Derive the palette from the brand or the subject. The default palettes are banned (see the tells below).

**Camera, transitions, effects, sound**
22. One camera move per shot, eased, with a reason. The camera moves or the content makes a big move, not both.
23. ONE transition family per film. Hard cuts are always allowed and usually best. Transitions ≤ 0.5s, and scenes swap under cover.
24. At most 2 effect types per film plus optional grain. Every effect answers "what does this tell the viewer?".
25. A sound lands on the exact frame of the thing it belongs to. Never use music the user has no rights to: ask for a track or go SFX-only.

## Tells of generated motion - banned unless the brief asks for them

Dated registry with the reasons is in `15-review-and-delivery.md`. The short list:

- The same fade-and-slide-up on every element, with identical duration.
- Everything centred; every shot a title over a subtitle.
- Violet/indigo gradients, glowing neon on near-black, glass cards with blur, gradient-filled text.
- Cream ground with a terracotta accent as the shortcut to "premium".
- Tiny tracked uppercase labels above headings; "01 / 02 / 03" numbering as decoration; monospace as a "tech" voice.
- Emoji as icons. Floating blobs, drifting particles or orbiting dots that mean nothing.
- Bounce or elastic on everything. Things popping in from scale 0. Spinning for no reason.
- A camera that never stops drifting. Glow on everything. Drop shadows under every card.
- Text on screen for less time than it takes to read. Web-sized type in a video frame.
- A different transition at every cut. A wipe and a fade and a slide stacked on the same cut.
- No holds anywhere; or an ending that cuts off mid-move with no end card.
- Invented numbers, logos, testimonials.

Removing a tell leaves space. Do not fill it with another ornament: fill it with scale (make the main
thing bigger), with the real subject, or leave it empty.

## Bundled tools

| File | What it does |
|------|--------------|
| `scripts/doctor.mjs` | Checks Node, ffmpeg, browser, fonts; prints the fix for anything missing |
| `scripts/render.mjs` | `stills` (contact sheet + preflight) · `burst` (frames around a moment) · `video` (frame-exact MP4, optional motion blur, audio, GIF) · `energy` (motion graph) · `shots` (web page screenshots at scroll positions) |
| `scripts/audio.mjs` | `sfx` (synthesise whoosh, hit, tick, pop, riser, boom, shimmer, swell) · `mix` (music + cues → mastered WAV) · `beats` (tempo and beat times) · `info` (loudness) |
| `assets/motion-kit.js` | Deterministic helpers: easing, tween, keys, spring, seeded noise, OKLab colour, camera (path, follow, parallax, shake), text splitting, film runner, preflight audit |
| `assets/stage.html` | Blank film to start from |
| `assets/example-film.html` | A complete 12s film showing the structure: tokens, shot plan, follow camera, one transition family |

The scripts need Node 22+, ffmpeg and any Chromium-family browser. No npm install.

## Reference map

| File | Contents |
|------|----------|
| `references/01-direction.md` | Intake details and defaults, mood profiles with every number, deriving the idea and the palette, brand translation |
| `references/02-structure-and-pacing.md` | Blueprints per type and length, time budgets, pace profiles, energy arcs, hooks, end cards |
| `references/03-motion-craft.md` | Easing, duration, stagger, springs, the entrance vocabulary, choreography, secondary motion, diagnosis table |
| `references/04-color.md` | Building a palette in OKLCH, roles, contrast, gradients, colour over time, grading |
| `references/05-typography.md` | Type sizes per format, pairing, kinetic text recipes, reading time, captions |
| `references/06-composition.md` | Grids, safe areas, focal point, depth layers, adapting between aspect ratios |
| `references/07-camera.md` | Camera model, move vocabulary with numbers, follow logic, parallax, 3D, shake, cut-or-move |
| `references/08-transitions-and-editing.md` | Cut types, transition families with recipes, beat sync, speed ramps |
| `references/09-effects.md` | Motion blur, glow, grain, depth of field, shadows, trails, particles, light sweeps: when, how much, when not |
| `references/10-sound.md` | Sound plan, SFX vocabulary, sync rules, mix levels, loudness targets, working without music |
| `references/11-build-stage.md` | The stage path: file layout, motion-kit API, patterns, render commands |
| `references/12-build-remotion.md` | The Remotion path: mapping the laws to its API, camera in React, verify loop |
| `references/13-build-web.md` | Interactive web motion: load, scroll, hover, page transitions, performance, reduced motion |
| `references/14-other-tools.md` | Handing a spec to After Effects, Blender, Rive/Lottie, or prompting an AI video model |
| `references/15-review-and-delivery.md` | The review protocol, frame checklist, scorecard, the full tells registry, fix table, export settings |
