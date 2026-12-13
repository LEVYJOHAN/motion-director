# 07 - Camera

A camera is a way of directing attention through a space larger than the frame. It is the strongest
tool in the kit and the easiest to abuse. A camera that never stops moving, or moves without a reason,
is a tell. A camera that makes one clear move per shot looks like cinema.

## Contents

1. When to use a camera at all
2. The model: world, camera, overlay
3. Move vocabulary, with numbers
4. Keyframed camera paths
5. Follow camera logic
6. Parallax
7. Shake and drift
8. Cut or move?
9. 3D cameras
10. Camera rules
11. Troubleshooting

## 1. When to use a camera at all

Use one when at least one is true:

- The content is a **journey**: a process, a timeline, a map, a pipeline, a long interface.
- Attention must move to a **detail** inside something bigger (push in on a button, a number, a face).
- A **reveal** depends on scale: pull back to show the whole, push in to show the part.
- The piece is **one continuous world** by design (no cuts).

Do not use one when the shot is a statement, a title, a logo, or an end card. Text that must be read is
shot with a locked camera (a 1–3% slow push is the only exception).

## 2. The model: world, camera, overlay

```
#stage (the frame, fixed size)
 ├─ background layers   ← each gets its own, slower camera (parallax)
 ├─ #world              ← everything the camera sees, laid out in WORLD pixels, as big as needed
 └─ overlay             ← titles, captions, progress, logo bug: never moves with the camera
```

A camera is plain data: `{ x, y, zoom, rot }`.

- `x, y` - the world point at the centre of the frame.
- `zoom` - 1 = world pixels 1:1; 2 = twice as close. Lay the world out at the size it appears at zoom 1.
- `rot` - degrees. Keep 0 unless the shot needs a tilt.

```js
M.camera.apply(worldEl, cam, VIEW);        // writes the CSS transform; transform-origin is set to 0 0
M.camera.fit(rect, VIEW, 0.12)             // → camera that frames a world rect {x,y,w,h} with 12% padding
```

Mark the world `data-audit="world"` so the preflight does not flag content the camera legitimately crops.

## 3. Move vocabulary, with numbers

| Move | What it does | Says | Amount | Duration | Curve |
|---|---|---|---|---|---|
| **Slow push** | zoom in gently across a whole shot | "look closer", rising importance | zoom +2–6% | the full shot | linear or very soft in-out |
| **Push in** | zoom in on a detail | focus, intimacy, emphasis | zoom ×1.3–2.5 | 0.8–1.6s | `ease.move` |
| **Pull back** | zoom out to reveal context | scale, payoff, "and all of this" | zoom ÷1.5–4 | 1.0–2.5s | `ease.move` |
| **Pan / tilt** | translate across the world | "next", "meanwhile", following a line | ≤ 1.5 frame-widths per move | 0.8–2.0s | `ease.move` |
| **Follow** | keep a moving subject framed | the subject's journey | - | as long as it moves | simulated (section 5) |
| **Snap zoom** | very fast push to a detail | impact, comedy, bold emphasis | zoom ×1.5–3 | 5–9 frames | `ease.outExpo` |
| **Whip pan** | very fast pan, blurred | energy, a hard change of subject | 1–3 frame-widths | 6–10 frames | `ease.whip` + motion blur |
| **Zoom-through** | push through an object into the next scene | transition, "going inside" | zoom ×4–20 | 0.4–0.8s | `ease.inExpo` then `ease.outExpo` |
| **Orbit** (3D) | rotate around the subject | showing form, product hero | ≤ 30–45° | 2–5s | soft in-out |
| **Rack focus** | blur one plane, sharpen another | shifting attention without moving | blur 0 ↔ 6–14px | 0.4–0.8s | `ease.move` |
| **Dutch tilt** | rotate the frame | unease, energy | 2–6° | hold, or 0.4s in | `ease.enter` |

Speed sanity check: `M.camera.speed(camFn, t)` returns screen pixels per second. Above roughly one frame
width per second, details smear: either add motion blur (`--blur 8`) or slow the move.

## 4. Keyframed camera paths

For choreographed shots, list where the camera is and when. Zoom is interpolated in log space, so a push
looks constant in speed.

```js
const A = M.camera.fit({ x: 200, y: 180, w: 900, h: 520 }, VIEW);     // establish
const B = M.camera.fit({ x: 620, y: 420, w: 260, h: 120 }, VIEW, 0.2); // the detail
const path = [
  [0.0, A],
  [1.0, A],                         // HOLD: two keys with the same value
  [2.1, B, M.ease.move],            // push in over 1.1s
  [3.6, B],                         // hold on the detail
  [4.6, A, M.ease.move]             // pull back
];
// per frame:
M.camera.apply(world, M.camera.path(lt, path), VIEW);
```

- Every move is bracketed by holds: arrive, **stop**, then go again. Two keys with the same value make a hold.
- Hold on a detail for at least the reading time of whatever is there.
- Do not chain more than two moves without a hold of ≥ 0.4s.
- When panning and zooming together, the eye reads it as one move only if both use the same curve and
  the same start and end time (which `path` does). Avoid adding rotation on top.

## 5. Follow camera logic

A follow camera chases a subject with lag and settles after it stops. Smoothing depends on history, and
a renderer may ask for frames in any order, so **never smooth frame-to-frame in the update function**.
`M.camera.follow` simulates the whole path once from `t = 0` and returns a function you sample.

```js
// 1. The subject's position MUST be a pure function of time.
const subject = (t) => ({ x: pathX(t), y: pathY(t) });

// 2. Build once (in setup(), or inside useMemo in React):
const cam = M.camera.follow(subject, {
  fps: 30, duration: shotSeconds, view: VIEW,
  smoothTime: 0.35,              // seconds to close most of the gap
  lookAhead: 0.2,                // seconds of velocity to lead by
  maxLead: 260,                  // cap on that lead, world px
  deadZone: { x: 0, y: 0 },      // px the subject may wander before the camera reacts
  offset: { x: -150, y: 120 },   // where the subject sits on SCREEN relative to centre (px)
  zoom: 1.2,                     // base zoom
  speedZoom: 0.1,                // pull back up to 10% at full speed
  speedRef: 1600,                // px/s regarded as full speed
  bounds: { x: 0, y: 0, w: 5600, h: 1080 }   // never show beyond the world
});

// 3. Per frame:
M.camera.apply(world, cam(lt), VIEW);
```

What each control does, and how to set it:

| Control | Low | High | Guide |
|---|---|---|---|
| `smoothTime` | 0.12–0.2: tight, robotic, UI-like | 0.6–0.9: floaty, dreamy, can lose the subject | 0.3–0.45 for most pieces; shorter for fast/bold, longer for calm |
| `lookAhead` | 0: subject centred while moving | 0.4: lots of room ahead, camera swings on direction changes | 0.15–0.25. This is true lead at cruising speed: the lag is compensated |
| `maxLead` | small: subtle | large: subject near the trailing edge | ≤ 15% of the frame width |
| `deadZone` | 0: camera reacts to every wobble | large: camera only moves when the subject nears the edge | Use for subjects that jitter or idle (a cursor, a character): 5–10% of the frame |
| `offset` | - | - | Put the subject on a third and leave room for what appears next to it (a label, a card) |
| `speedZoom` | 0: constant size | 0.3: dramatic pull-back at speed | 0.05–0.15. Pulling back while fast keeps the surroundings readable |
| `bounds` | - | - | Always set it, so the camera never shows empty space past the world |

How it behaves, so you can plan around it:

- When the subject **starts**, the camera lags for about one `smoothTime`: the subject pulls ahead in
  the frame, then the camera catches up and settles `lookAhead × speed` in front of it.
- When the subject **stops**, the camera glides slightly past, then settles back onto it over about
  `2 × smoothTime`. That settle is the natural moment for the subject's landing reaction and its sound.
- Give the subject **rests** (0.3–0.6s at each station) so the camera can settle and the viewer can read.
- Design the subject's path with eased moves between stations (`M.ease.move`). A subject moving
  linearly makes the camera move linearly.
- If the subject **teleports** (a cut, a jump of more than ~1.5 frame-widths), do not let the camera
  chase it: end the shot and start a new follow from the new position.
- At world edges the camera stops dead and the subject keeps going: place the first and last stations
  at least half a frame from the world's ends, or widen the world.

Following several subjects: follow their midpoint and set zoom from their spread -
`zoom = clamp(viewWidth * 0.6 / spread, minZoom, maxZoom)`; feed that as a keyframed or computed zoom.

Layering a director's move on top of a follow: `M.camera.add(cam(lt), { zoom: slowPush })`.

## 6. Parallax

Each depth layer gets the same camera, scaled by a factor: far things move less.

```js
const shot = cam(lt);
M.camera.apply(world,      shot, VIEW);                                        // subject plane, factor 1
M.camera.apply(midLayer,   M.camera.layer(shot, 0.7, ORIGIN), VIEW);
M.camera.apply(bgLayer,    M.camera.layer(shot, 0.35, ORIGIN), VIEW);
M.camera.apply(foreground, M.camera.layer(shot, 1.4, ORIGIN), VIEW);
```

- `ORIGIN` is the world point where all layers line up (usually the starting camera position).
- Factors: background 0.1–0.4 · midground 0.5–0.8 · subject 1 · foreground 1.2–1.6.
- Background layers must be larger than the frame by the distance they will travel.
- Two or three layers are enough. More than four is rarely visible and costs render time.
- Without a moving camera there is no parallax: a slow push or drift is what makes the layers separate.
- Foreground elements are dark or blurred, few, and never cross the text.

## 7. Shake and drift

```js
const hit   = M.camera.shake(lt, landTime, { amp: 12, dur: 0.3, freq: 30, seed: 4 });   // decaying impact
const float = M.camera.drift(lt, { amp: 5, speed: 0.18 });                              // slow handheld float
M.camera.apply(world, M.camera.add(cam(lt), hit, float), VIEW);
```

| | Amplitude | Duration | Use |
|---|---|---|---|
| Impact shake | 6–16px (bold up to 24) | 0.2–0.4s, decaying | The one or two biggest hits of a bold piece. Starts on the landing frame |
| Handheld drift | 2–8px | continuous | Calm or cinematic pieces, to stop long holds looking frozen |

Never shake under text that must be read. Never use drift and a follow camera's settle and a slow push
all at once: pick one source of small motion.

## 8. Cut or move?

| Situation | Choose |
|---|---|
| Next subject is in the same space and the journey matters | Move |
| Next subject is more than ~1.5 frame-widths away | Cut, or whip pan |
| The move would take longer than 2.5s to do gracefully | Cut |
| A change of idea, time, or place | Cut (or the film's transition) |
| The reveal *is* the distance (pull back to show everything) | Move |
| The piece is fast | Mostly cuts; moves are snap zooms and whips |
| You have already moved the camera twice in a row | Cut |

A cut costs zero frames and never looks cheap. When in doubt, cut.

## 9. 3D cameras

For CSS 3D, Three.js or Blender shots.

- **Field of view:** 30–40° (≈ 50–70mm) for products and UI, flattering and calm. 50–60° for spaces.
  Above 70° distorts; use only for deliberate energy.
- **CSS:** `perspective: 1200–2000px` on the stage for subtle depth; smaller values exaggerate.
- **Orbit** ≤ 30–45° per shot, around the subject's centre, eased, 2–5s. A full 360° spin is a tell.
- **Dolly vs zoom:** moving the camera changes perspective (parallax between planes); changing focal
  length does not. Dolly feels physical; prefer it.
- **Depth of field:** focus on the subject, blur background 4–12px equivalent; rack focus to shift
  attention. One rack per shot at most.
- **Tilt-up/tilt-down** cards ≤ 12°; text on a plane tilted more than ~20° is hard to read.
- Light from one direction, consistent across shots. The same camera rules (one move, eased, holds) apply.

## 10. Camera rules

1. One move per shot. Push **or** pan **or** orbit. (Follow + a slow push is the one allowed pair.)
2. Every move has a start, an ease, an end, and a hold after it.
3. The camera moves **or** the content makes a big move. Both at once is chaos.
4. Text is read under a locked or nearly locked camera (≤ 3% push).
5. Moves follow the screen direction of the piece.
6. The move ends *on* the beat or the landing, not after it.
7. A camera never moves just to "add energy". Energy comes from the edit.
8. If you cannot say what the move tells the viewer, lock the camera.

## 11. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Camera jumps or stutters in the render | smoothing done frame-to-frame with stored state | build the path once with `M.camera.follow`; sample it |
| Subject leaves the frame | `smoothTime` too long, or subject too fast | lower `smoothTime`; raise `speedZoom`; slow the subject |
| Camera feels seasick | `lookAhead` too high with direction changes; drift + follow combined | lower `lookAhead`; add a `deadZone`; remove drift |
| Camera shows empty space | no `bounds`, or world too small | set `bounds`; extend the world and background layers |
| Blurry text during moves | zoom between whole values on small text | lay the world out at final size (zoom ≈ 1 at rest); avoid resting zoom below 0.8 |
| Detail smears on fast pans | speed above ~1 frame-width/s without blur | `render.mjs video --blur 8`, or slow the move, or cut |
| Parallax looks wrong | layers share one origin incorrectly, or factors too similar | set a common `ORIGIN`; spread factors (0.35 / 0.7 / 1) |
| World elements flagged by preflight | world not marked | add `data-audit="world"` to the world element |
