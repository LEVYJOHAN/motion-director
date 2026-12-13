# 06 - Composition: staging the frame

Every frame of a film is a poster that lasts a moment. If the stills are weak, no amount of motion will
save them. Compose each shot as a static layout first, check it, then animate.

## Contents

1. Frame sizes and safe areas
2. The grid
3. One focal point
4. Empty space
5. Layout families (vary them)
6. Depth layers
7. Continuity between shots
8. Adapting between aspect ratios
9. Frame checklist

## 1. Frame sizes and safe areas

| Format | Pixels | Where |
|---|---|---|
| 16:9 | 1920×1080 (3840×2160 for 4K) | YouTube, web, presentations |
| 9:16 | 1080×1920 | Reels, TikTok, Shorts, Stories |
| 1:1 | 1080×1080 | feed posts |
| 4:5 | 1080×1350 | feed posts, tallest allowed in most feeds |

Keep all text, logos, faces and anything that must be seen inside the safe area:

| Format | Top | Bottom | Sides |
|---|---|---|---|
| 16:9 | 5% | 5% | 5% |
| 9:16 | 14% | 20% | 6% (keep the lower right third clear too: platform buttons sit there) |
| 1:1 | 7% | 7% | 7% |
| 4:5 | 8% | 8% | 6% |

`M.safeArea(w, h)` returns these; press `g` in the stage preview or pass `--guides` to `render.mjs stills`
to draw them. Backgrounds and decorative shapes run to the edge (full bleed); only *content* is fenced in.

## 2. The grid

A grid gives every element an address, so alignment is not guessed.

```
margin  = safe-area inset or more        1920 wide → 96–160px side margins
columns = 12 (16:9) · 6 (9:16, 1:1)
gutter  = 24–32px
unit    = 8px: every size and gap is a multiple of 8 (16, 24, 32, 48, 64, 96, 128)

column_width = (frame_width − 2·margin − (columns − 1)·gutter) / columns
```

- Pick **one left margin** (the spine) and keep the main text block on it across shots.
- Align things to each other: shared left edges, shared baselines, shared centres. A near-miss of a
  few pixels is worse than an obvious offset.
- Spacing has rhythm: related things close (8–24px), unrelated things far (64px+). Equal gaps
  everywhere destroy grouping.
- Round all resting positions to whole pixels; half-pixel text is soft.

## 3. One focal point

- Exactly one thing per frame is the subject. The eye goes to, in order: **the largest · the most
  contrasting · the most saturated · the moving thing · faces · the centre.** Use those levers to make
  the subject win, and turn them down on everything else.
- Place the focal point on a **third** (33% or 67% of the width or height), or dead centre only when
  symmetry is the idea (logos, a single huge word, formal calm).
- A moving subject gets **lead room**: more empty space in front of it than behind.
- Everything else supports: smaller, lower contrast, quieter, further from the focal point.
- Thumbnail test: shrink the still to 160px wide. If you can still tell what the frame is about, the
  hierarchy works.

## 4. Empty space

- Leave at least 40% of the frame empty. Emptiness is what makes the subject look important and gives
  motion somewhere to go.
- Never fill a gap with an ornament (a blob, a grid of dots, a floating icon, a second caption). Fill
  it with scale, or leave it.
- Margins are not negotiable when the content grows: cut content.
- Crowding is the commonest reason generated frames look cheap. When unsure, remove one element and
  enlarge the main one by 20%.

## 5. Layout families - vary them

No two consecutive shots share a family. A film of five shots uses at least three.

| Family | Structure | Good for |
|---|---|---|
| **Left stack** | text block on the left spine, right side empty or image | hooks, statements, end cards |
| **Right stack** | mirror of the above | variety, pairing with left-entering motion |
| **Split** | two halves, hard division | before/after, text + picture |
| **Full-bleed type** | one or two words filling 70–95% of the width | hooks, payoffs, numbers |
| **Centred symmetric** | one object dead centre, lots of air | logos, single hero object |
| **Corner anchor** | content in one corner, the diagonal opposite empty or holding a small counterweight | premium, titles over footage |
| **Band** | a horizontal or vertical strip across the frame | lists, timelines, tickers |
| **Grid** | 2×2, 3×2 strict cells | comparisons, feature sets (use once) |
| **Object + caption** | large picture/diagram, small label attached | explainers, UI demos |
| **World** | a layout larger than the frame, seen through a camera | journeys, processes, maps |

Varying the family does not mean abandoning consistency: the margin, the type sizes, the palette and the
motion language stay constant. The *arrangement* changes.

## 6. Depth layers

Flat frames become spaces when elements are assigned to planes.

| Plane | Holds | Contrast and detail | Parallax factor | Motion layer |
|---|---|---|---|---|
| Background | ground, texture, large soft shapes | lowest, may be blurred | 0.1–0.4 | ambient |
| Midground | the environment of the subject | medium | 0.5–0.8 | secondary |
| Subject plane | the subject, the text | highest, sharp | 1.0 | primary |
| Foreground | one or two passing elements | dark or blurred, never over the text | 1.2–1.6 | ambient |

- Overlap creates depth for free: let the subject overlap a background shape.
- Scale creates depth: bigger reads as nearer.
- Shadows are for real elevation changes only (something lifting off a surface), not for decoration.
  One light direction for the whole film.
- Parallax needs a camera: see `07-camera.md` (`M.camera.layer`).

## 7. Continuity between shots

- **Eye trace:** at a cut, the next shot's focal point should sit within about a quarter of the frame
  from where the eye was. Put the last landing of shot A and the first action of shot B near each other.
- **Screen direction:** if things travel left→right, they keep travelling left→right. Reverse only to
  mean "back", "undo" or "against".
- **Entrance logic:** new content arrives from the direction of travel; things that leave go the same way.
- **Carry one element across the cut** when possible (a shape, a colour, a line): it turns a cut into a
  match cut and makes the film feel like one object.
- **Stable anchors:** persistent elements (a logo bug, a progress bar, a caption line) never change
  position between shots.

## 8. Adapting between aspect ratios

Never crop a 16:9 film to make a 9:16 one. **Restack.**

| From 16:9 → 9:16 | Do |
|---|---|
| Side-by-side text and picture | Stack: text above, picture below (or the reverse), both larger |
| Wide headline on one line | Break into 2–3 lines; raise the size by ~20% |
| Horizontal travel across the frame | Convert to vertical travel, or shorten it |
| A wide "world" with a camera pan | Rotate the journey to run top→bottom, or zoom in further |
| Content at the bottom edge | Lift it above the bottom 20% |
| Small labels | Enlarge to ≥ 4.4% of the width or remove |

Build the film with layout values derived from `VIEW.width`/`VIEW.height` and the grid, not hard-coded
pixels, when more than one format is requested. Deliver each format as its own render, each reviewed
with its own contact sheet.

## 9. Frame checklist

Run it on every style frame and on every still of the contact sheet.

- [ ] One focal point; it wins the thumbnail test.
- [ ] Focal point on a third, or centred on purpose.
- [ ] ≥ 40% of the frame empty; nothing decorative filling gaps.
- [ ] Everything on the grid; shared edges; whole-pixel positions.
- [ ] All content inside the safe area (guides on).
- [ ] ≤ 3 text sizes, clear jumps between them.
- [ ] Layout family differs from the previous shot's.
- [ ] Accent ≤ 10% of the frame and on the thing that matters.
- [ ] Looks deliberate as a still image, with no motion to excuse it.
