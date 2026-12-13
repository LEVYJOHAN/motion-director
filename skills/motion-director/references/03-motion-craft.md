# 03 - Motion craft: how things move

This file is the animator's bench: curves, durations, the vocabulary of entrances and exits, and how to
make several things move together without becoming noise. Numbers are for 30fps video; code uses
`assets/motion-kit.js` (`M`), but every curve is given as a cubic-bezier any tool accepts.

## Contents

1. Three questions before any move
2. Easing: which curve, when
3. Duration: how long
4. Stagger and sequencing
5. The entrance vocabulary
6. Exits
7. Choreography: many things at once
8. Secondary motion and living holds
9. Anticipation, overshoot, squash, arcs, weight
10. Springs
11. Diagnosis table

## 1. Three questions before any move

1. **What does this move tell the viewer?** Valid: where something came from · what it belongs to · that
   it is the important thing · that a state changed · how the product works · it is the signature move.
   "It looks nice" is valid once per film.
2. **Where does it come from?** Every element has a source: a frame edge, a parent element, a mask, the
   shape before it. Nothing materialises from scale 0 in the middle of nowhere.
3. **What does it cause?** Good motion is causal: A lands and B reacts. If nothing responds to a move,
   it is probably decoration.

If a move fails question 1, delete it. Stillness is always a legal choice.

## 2. Easing - which curve, when

| Situation | Curve | Kit | cubic-bezier |
|---|---|---|---|
| Something arrives | ease-out: fast start, long landing | `M.ease.enter` | 0.16, 1, 0.3, 1 |
| Something arrives, premium/quiet | softer ease-out | `M.ease.soft` | 0.22, 1, 0.36, 1 |
| Something leaves | ease-in: slow start, fast finish | `M.ease.exit` | 0.7, 0, 0.84, 0 |
| Moves from A to B and stays visible; camera moves | ease-in-out | `M.ease.move` | 0.65, 0, 0.35, 1 |
| Decisive UI-like reposition | emphasised decelerate | `M.ease.snap` | 0.2, 0, 0, 1 |
| Playful landing | overshoot ~10% | `M.ease.pop` | 0.34, 1.56, 0.64, 1 |
| Bold landing | overshoot ~18% | `M.ease.punch` | 0.2, 1.8, 0.4, 1 |
| Whip pan, hard acceleration both ends | steep in-out | `M.ease.whip` | 0.9, 0, 0.1, 1 |
| Continuous motion: spinner, marquee, conveyor, slow drift | linear | `M.ease.linear` | 0, 0, 1, 1 |
| Stop-motion / stepped look | steps | `M.ease.steps(n)` | - |

Rules:

- `linear` is only for motion with no start and no end. The CSS keywords `ease`, `ease-in`, `ease-out`
  are too weak to read on video; never ship them.
- The eye forgives a slow ending, never a slow beginning. If unsure, use an ease-out.
- Opacity fades use a plain ease-out and finish in the first 50–60% of the move, so the element is
  solid while it is still travelling. A fade that lasts as long as the move looks like fog.
- One enter, one exit, one move curve per film. Write them in the Direction Card and reuse them.

## 3. Duration - how long

Base durations come from the mood profile (`01-direction.md`). Then scale by how far and how big:

| Travel or size change | Multiply base by |
|---|---|
| Under 5% of the frame's short side | 0.7 |
| 5–20% | 1.0 |
| 20–50% | 1.3 |
| More than half the frame, or a full-frame element | 1.6–2.0 |

| Kind of move | Typical range |
|---|---|
| Micro feedback (tick, highlight, cursor press) | 100–200ms |
| Small element enters | 300–450ms |
| Headline or hero element enters | 450–700ms |
| Full-frame element or panel | 600–900ms |
| Exit | 70% of that element's entrance |
| Camera move | 800–3000ms |
| Ambient drift cycle | 4–10s |

Frame conversions. Always think in frames for cut points:

| Seconds | 24fps | 30fps | 60fps |
|---|---|---|---|
| 0.1 | 2 | 3 | 6 |
| 0.2 | 5 | 6 | 12 |
| 0.3 | 7 | 9 | 18 |
| 0.5 | 12 | 15 | 30 |
| 0.8 | 19 | 24 | 48 |
| 1.0 | 24 | 30 | 60 |

Anything under 3 frames reads as a cut, not a move. Anything over ~1.2s for a single element entrance
feels sluggish unless the piece is calm and the element is large.

## 4. Stagger and sequencing

Groups never arrive at once and never arrive as a slow drip.

- Per-item delay: 40–110ms (see the mood profile). Dense grids: 20–40ms.
- Cap the whole group at about 700ms: `M.stagger(i, each, count, 0.7)` shrinks the gap for long lists.
- Order follows meaning: reading order for text, source-outward for things radiating from a point,
  cause-to-effect for diagrams. Random order only for textures.
- Give items in a stagger *the same* duration and curve; only the start time differs.
- Vary stagger shape by content, not by whim:

| Pattern | Use for | Delay for item `i` |
|---|---|---|
| Linear | lists, words, lines | `i * each` |
| From centre | symmetric groups, logos | `abs(i - (n-1)/2) * each` |
| By distance | grids, maps, particles | `dist(item, origin) / speed` |
| Accelerating | energetic lists | `each * (1 - pow(1 - i/n, 2)) * n` |
| Seeded random | texture, confetti | `M.rand(i) * window` |

## 5. The entrance vocabulary

The single biggest tell of generated motion is one entrance stamped on everything. Choose the entrance
by what the element **is**. At most ~40% of the elements in a film may share one type.

| Element | Entrance | How (stage path) |
|---|---|---|
| Headline, line of text | **Rise from a mask**: each line slides up from behind an invisible edge | wrap the line in `overflow:hidden`; `M.set(inner, { y: M.tween(t, at, d, lineHeight, 0) })` |
| Words in a line | **Cascade**: words rise or fade in reading order | `M.split(el,'words')` + stagger 60–110ms |
| A short word (≤ 12 chars) | **Letter cascade** | `M.split(el,'chars')` + stagger 20–35ms |
| A line, border, underline, path | **Draw on** along its length | SVG `stroke-dasharray = len`, `stroke-dashoffset = len * (1 - p)`; or `scaleX` from its start |
| Bar, rule, progress, chart bar | **Grow from its anchor** | `scaleX`/`scaleY` 0 → 1 with `transform-origin` on the baseline |
| Image, video, screenshot | **Open**: a mask widens, or the picture settles from a slight scale | `clip-path: inset()` animating to 0; or `scale 1.08 → 1` under a fixed mask |
| Card, panel, UI block | **Lift in**: short travel + fade, from the side it logically comes from | `y: 4–7% of short side → 0`, opacity over the first half |
| Icon, badge, dot, small shape | **Land**: scale with a spring | `scale: M.spring(t - at, M.springs.snappy)`, starting from a visible source shape, not from 0 opacity |
| Number, statistic | **Count up** to the real value | `Math.round(M.tween(t, at, 0.9, 0, value, M.ease.outCubic))` with tabular figures |
| Something that replaces something | **Morph / carry**: the old shape becomes the new one | interpolate position, size and radius between the two rects |
| Large background field | **Wipe**: colour takes the frame from an edge or a shape | `clip-path: inset()` or a translated panel |
| Out-of-focus to in-focus | **Rack in** (premium only) | `blur: 12 → 0` with a small scale settle, once per film |
| 3D card or page | **Unfold** | `rotateX(-90° → 0)` around its top or bottom edge with perspective |

The plain slide-and-fade ("lift in") is allowed. It is banned only as the answer to everything.

## 6. Exits

- The best exit is usually a cut or the transition itself. Do not animate everything out and then also
  run a transition: that is two exits.
- When an element must leave while the shot continues: reverse its entrance at 70% of the time with the
  exit curve, toward where the eye is *not* going next.
- Exits never overshoot and never bounce.
- Leave in the opposite order of importance: supporting elements first, the hero last (or it stays for
  the cut).
- Things that left do not come back from a different side later; keep spatial logic consistent.

## 7. Choreography - many things at once

- **One lead per moment.** At any instant one element is the primary motion; others either wait, finish
  settling, or move as quiet ambient. Count moving elements in a burst: if more than a third of what is
  on screen is in active motion, cut it down.
- **Overlap, do not queue.** The next move starts when the previous one is 60–80% done. Fully sequential
  moves feel like a slideshow; fully simultaneous moves feel like a template sliding in.
- **Shared direction.** Things that belong together travel the same way. Opposing directions create
  tension: use them on purpose (two halves of a split) or not at all.
- **Causality chain.** Time reactions from their cause: the card lifts 2 frames after the dot lands, the
  label follows 3 frames after the card. Offsets of 40–100ms read as physical connection.
- **Frame the landing.** The moment something lands is the moment to place the sound and, if any, the
  one-frame camera reaction.
- **Protect reading.** While text must be read, nothing else of high contrast enters within a third of
  the frame of it.

## 8. Secondary motion and living holds

Three layers make motion feel deep instead of flat:

| Layer | What | How much |
|---|---|---|
| **Primary** | the move the eye follows | full profile values |
| **Secondary** | reactions to the primary: a shadow shifts, a label settles late, a ripple expands, a stem grows | 30–50% of the primary's size, starting 40–100ms later |
| **Ambient** | background life that never asks for attention | ≤ 0.5% of the frame in travel, 4–10s cycles, low contrast |

Living hold: during any hold longer than ~1.2s, keep one thing alive, chosen from: a 1–2% scale drift on
the whole composition (`M.tween(t, a, hold, 1, 1.015, M.ease.linear)`), a slow parallax drift on the
background, a blinking cursor, a breathing accent (opacity 0.85 ↔ 1 over 2s). One, not all.

## 9. Anticipation, overshoot, squash, arcs, weight

- **Anticipation:** a 60–120ms counter-move of 3–6% before a big action (a button dips before it pops, a
  word pulls back before it flies). Use it on the signature move and on bold/playful hits. Not on every
  element.
- **Overshoot:** past the target and back, on landings only, within the mood budget (premium 0, clean
  ≤ 2%, playful ≤ 10%, bold ≤ 20%). Text blocks do not overshoot in position; they may in scale by 2–4%.
- **Squash and stretch (playful only):** preserve volume: `scaleX = 1 / scaleY`. Stretch along the
  direction of travel while fast (up to 15%), squash on impact for 2–3 frames (up to 20%), settle.
- **Arcs:** organic things travel on curves. Offset `y` by `-h * sin(π * p)` during an `x` move, with
  `h` at 5–15% of the distance. UI panels and text travel straight.
- **Weight:** big or important elements start slower (more ease-in), move longer, overshoot less, and
  make other things react. Small light things are quick and may bounce. Never give a full-frame panel
  the same 300ms as an icon.
- **Follow-through:** attached parts stop later than the body: 40–80ms and with slightly more overshoot.

## 10. Springs

Use a spring for a landing or a reaction (physical, slightly alive). Use a curve + duration when timing
must be exact (text, cuts, anything on a beat). `M.spring(elapsedSeconds, preset)` is closed-form, so it
is safe frame by frame.

| Preset | stiffness / damping / mass | Peak | Settles in | Use |
|---|---|---|---|---|
| `soft` | 100 / 20 / 1 | no overshoot | 0.75s | premium arrivals |
| `standard` | 170 / 26 / 1 | no overshoot | 0.57s | neutral UI |
| `snappy` | 300 / 30 / 1 | +0.4% | 0.28s | clean landings, micro reactions |
| `punchy` | 420 / 22 / 1 | +13% | 0.46s | bold hits, logo dots |
| `bouncy` | 180 / 12 / 1 | +21% | 0.88s | playful only |
| `heavy` | 120 / 30 / 2 | no overshoot | 0.88s | large, weighty objects |

Budget the settle time in the shot plan (`M.springDuration(preset)` returns it). A spring that has not
settled when the cut arrives looks like a mistake.

## 11. Diagnosis table

| It looks… | Because | Fix |
|---|---|---|
| Robotic, mechanical | linear or symmetric easing on arrivals | ease-out; put 70%+ of the travel in the first 40% of the time |
| Floaty, sluggish, underwater | durations too long; ease-out too gentle; fade as long as the move | cut durations 30%; sharpen the curve; finish opacity by 50% |
| Cheap, templated | everything shares one entrance and one duration | apply the entrance vocabulary; scale duration by size |
| Chaotic, tiring | too much moving at once; no holds; mixed directions | one lead per moment; add holds; unify direction |
| Like a slideshow | moves fully sequential; shots all the same length and layout | overlap moves; vary shot length and composition |
| Weightless | big things move as fast as small ones; no reaction | longer + more ease-in for big elements; add secondary reactions |
| Jittery | sub-pixel text movement, unrounded positions, values recomputed from state | round text translate to whole pixels at rest; derive from `t` only |
| Nervous | overshoot or bounce on text and on everything else | overshoot only on landings of small shapes, within the mood budget |
| Frozen between moves | long dead holds mid-piece | living hold: 1–2% drift or one ambient layer |
| Abrupt | elements start or stop at full speed; no settle | check curves reach zero velocity; add follow-through |
| Unreadable | text moving while it must be read, or on screen too briefly | reading-time law; freeze text position during its hold |
