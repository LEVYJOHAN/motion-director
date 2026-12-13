# 08 - Transitions and editing

Editing is where rhythm comes from. A film is felt as a pattern of cuts and holds long before any single
animation is noticed. The default join between two shots is a hard cut; a transition is a decision.

## Contents

1. The rule of one family
2. Cuts
3. Transition families, with recipes
4. Mechanics every transition obeys
5. Cutting to music
6. Speed ramps and time remapping
7. Rhythm
8. Checklist

## 1. The rule of one family

A film uses **one** transition family, chosen in the Direction Card, plus hard cuts. Same device, same
direction, same duration, every time it appears. A different transition at every cut is the signature of
a template.

The family should come from the idea: if the piece is about a signal, the signal's colour takes the
frame; if it is about pages, pages turn; if it is one world, the camera travels and there are no
transitions at all.

## 2. Cuts

A cut costs nothing and never dates. Know the kinds:

| Cut | What | Use |
|---|---|---|
| **Hard cut** | Shot B replaces shot A on one frame | The default. Everything, especially fast pieces |
| **Cut on action** | Cut in the middle of a movement that continues in B | Hides the join; makes pace feel fluid |
| **Match cut** | A and B share a shape, position, colour or motion at the cut | The most elegant join. A circle becomes a wheel; a bar becomes a horizon |
| **Smash cut** | From loud/fast to silent/still, or the reverse | Comedy, emphasis, the payoff |
| **Jump cut** | Same framing, time skips | Lists, progress, energy |
| **J-cut / L-cut** | Audio of B starts before the picture (J), or audio of A continues over B (L) | Voice-over pieces; makes cuts feel natural |

Making a hard cut land:

- Cut at a **peak of motion or the instant after a landing**, not in a dead hold (unless it is a smash cut).
- Match eye position: B's focal point sits near A's last focal point (`06-composition.md`).
- Change something big across the cut: scale, ground colour, or layout family. A cut between two
  near-identical frames looks like a glitch.
- Put a sound on it, or deliberately do not (see `10-sound.md`).

## 3. Transition families, with recipes

Times are for medium pace. All use `clip-path`, `transform` or `opacity` only.

**Colour wipe** - a panel of the accent or ground colour sweeps across; scenes swap while it covers.
Clean, graphic, works for every Feel.

```js
// cover 0.28s → swap at `cut` → uncover 0.34s. Panel is a full-frame div above both scenes.
const a = M.prog(t, cut - 0.28, 0.28, M.ease.inQuart);
const b = M.prog(t, cut,        0.34, M.ease.outQuart);
panel.style.transform = `translateX(${-110 + 110 * a + 110 * b}%)`;   // parked off-screen left when idle
```
Variant: the panel grows out of an element already on screen (a bar, a dot, a button) by animating
`clip-path: inset()` from that element's rectangle to the full frame. See `assets/example-film.html`.
Variant: the panel sweeps in and **stays**, becoming the next shot's ground (no uncover).

**Push** - A slides out as B slides in, same direction, same speed: the frame moves to the next "page".
Use for sequences of equals (steps, slides). 0.4–0.6s, `ease.move`. Both scenes are visible, so their
edges must look good side by side.

**Mask / iris reveal** - B is revealed through a growing shape: circle from a point, a rectangle, the
logo's silhouette. `clip-path: circle(r at x y)` with `r` from 0 to the frame diagonal, 0.4–0.6s,
`ease.inOutCubic`. Start the shape **at the focal point** of A.

**Morph / shape carry** - one element of A changes position, size, radius and colour to become an
element of B while everything else cuts or fades quickly. Interpolate between the two rects with
`ease.move`, 0.4–0.6s. The strongest "designed" transition; plan the two layouts together.

**Zoom-through** - the camera pushes into a point of A until it fills the frame, cut, B arrives already
pulling back from large. A: zoom ×1 → ×8+, `ease.inExpo`, 0.3s. B: scale 1.25 → 1, `ease.outExpo`, 0.4s.
Add motion blur. Bold and energetic pieces; at most 2–3 per film.

**Whip pan** - a fast directional blur across the cut. A accelerates off in one direction (6 frames),
B decelerates in from the same direction (6 frames), with motion blur on. Screen direction must match
the film's.

**Dip to ground** - A fades to the plain ground colour, B fades up from it. 0.25s each way. The quiet
option for premium and calm pieces; marks a change of chapter. Do not dip to black unless black is the
ground.

**Flash frame** - one or two frames of white or the accent on the cut, with a hit. Bold only; ≤ 3 per film.

**Cross-dissolve** - both shots mixed. Use only for photographic footage or a deliberate dream/time
passage. Between two graphic layouts it makes mud; prefer a cut.

Pairing guide: premium → cut, mask reveal, dip to ground · clean → cut, colour wipe, push ·
playful → shape wipe, morph, pop-through · bold → cut, whip, zoom-through, flash.

## 4. Mechanics every transition obeys

1. **Scenes swap under cover.** The outgoing scene's last frame and the incoming scene's first frame are
   exactly at the moment the frame is fully hidden (or exactly at the cut). In the stage, set scene
   `start`/`dur` so the boundary equals the cover instant. Run a `burst` on every transition to confirm
   no frame shows both scenes by accident.
2. **≤ 0.5s** end to end at medium pace (≤ 0.3s fast, ≤ 0.8s calm).
3. **Never stack.** If a transition handles the exit, the elements do not also animate out. One exit per cut.
4. **Same direction** every time, matching the film's screen direction.
5. **Momentum carries across.** What leaves fast is followed by something arriving fast, in the same
   direction. An ease-in exit meets an ease-out entrance.
6. **B is ready.** The incoming scene's entrance animations start during the uncover, not after it,
   so the frame is never empty.
7. **Count the time.** Half the transition belongs to each neighbour's budget.

## 5. Cutting to music

```
beat (s)          = 60 / BPM
frames per beat   = fps × 60 / BPM
bar (4/4)         = 4 beats
```

| BPM | Beat (s) | Frames @30 | Frames @60 |
|---|---|---|---|
| 90 | 0.667 | 20 | 40 |
| 100 | 0.600 | 18 | 36 |
| 110 | 0.545 | 16.36 | 32.7 |
| 120 | 0.500 | 15 | 30 |
| 128 | 0.469 | 14.06 | 28.1 |
| 140 | 0.429 | 12.86 | 25.7 |

- Get tempo and beat times: `node scripts/audio.mjs beats track.mp3 --fps 30`. It prints `bpm`,
  `firstBeat` and a list of beat times and frames. It is an estimate: half/double tempo and an off-beat
  start are the usual errors, so sanity-check against the track.
- **Compute each beat from the origin**: `time = firstBeat + n × 60/BPM`, then round to a frame. Never
  add a rounded frame count repeatedly: at 128 BPM that drifts a frame every 16 beats.
- **Where things go:** major cuts and the biggest landings on **downbeats** (beat 1 of a bar); secondary
  landings on beats 2–4; fast details on half-beats. A landing is the frame where the move *ends*, so
  start the move `duration` earlier.
- A cut placed 1–2 frames **before** the beat usually feels more on-time than one placed exactly on it;
  impacts (a hit, a slam) go exactly on the beat frame.
- **Do not cut on every beat.** Use the bar as the unit: change shots every 2, 4 or 8 beats and let
  motion inside the shot mark the beats between. Break the pattern once, at the payoff.
- Match structure to the song: quiet intro = hook and setup, the drop = the reveal, the outro = end card.
  If the track's drop is at 9.2s, the reveal is at 9.2s; move the plan, not the music.
- No music: build an internal pulse instead. Pick a grid (for example 15 frames) and place every
  landing on a multiple of it. The piece will feel rhythmic even silent.

## 6. Speed ramps and time remapping

A ramp changes the speed of *time* inside a shot: fast in, slow at the important instant, fast out.
In code, warp the local time before computing anything from it.

```js
// lt: real local time 0..D.  Returns the "content time" the shot is drawn at.
function ramp(lt, D) {
  const keys = [[0, 0], [0.35 * D, 0.55 * D, M.ease.outCubic],     // fast: 55% of the action in 35% of the time
                [0.75 * D, 0.65 * D, M.ease.linear],               // slow: the hero moment, almost frozen
                [D, D, M.ease.inCubic]];                           // fast out
  return M.keys(lt, keys);
}
const ct = ramp(lt, shotDur);      // then drive every tween in the shot from ct instead of lt
```

- The slow section sits on the moment worth seeing (a product angle, a key frame of a transformation).
- Ramp boundaries land on beats when there is music.
- The warped time must be monotonic (never run backwards) unless a deliberate rewind is the idea.
- Render ramped shots with motion blur so the fast parts streak and the slow part is crisp.

## 7. Rhythm

- Write the shot lengths in a row and look at the pattern: `2.6 · 1.2 · 1.2 · 1.2 · 3.0 · 0.6 · 0.6 · 2.8`.
  Good patterns repeat a little and then break. All-equal is a metronome; all-different is noise.
- A run of short shots builds energy; one long shot releases it. Put the long one before or at the payoff.
- Three is the natural list length. A list of three shots with identical length and transition, then a
  fourth that breaks the pattern, is a reliable structure.
- Silence and stillness are rhythm too. The frame after the biggest hit is often best held completely still.
- Check the draft with `render.mjs energy`: each `✂` mark should be a planned cut, and the bars should
  rise toward the payoff.

## 8. Checklist

- [ ] One transition family + hard cuts; same direction and duration each time.
- [ ] Every transition verified with a `burst`: scenes swap under cover, no double exposure, no empty frame.
- [ ] No stacked exits.
- [ ] Each hard cut changes scale, colour or layout, and lands on a peak or just after a landing.
- [ ] With music: cuts and landings computed from `firstBeat + n × beat`, biggest moments on downbeats.
- [ ] Shot lengths vary; the pattern breaks at the payoff.
