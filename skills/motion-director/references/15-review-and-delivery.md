# 15 - Review and delivery

A film is not finished when the code runs. It is finished when you have looked at it, found what is
wrong, fixed it, and looked again. This file is the protocol for doing that without being able to play
video, plus the full registry of tells and the delivery settings.

## Contents

1. The four views
2. The review protocol
3. Frame checklist (stills)
4. Motion checklist (bursts)
5. Rhythm checklist (energy graph)
6. The scorecard
7. The tells registry
8. Fix table
9. Export settings
10. The delivery report

## 1. The four views

You cannot watch the film, so you examine it four ways. Each catches what the others miss.

| View | Command | Catches |
|---|---|---|
| **Contact sheet** | `render.mjs stills film.html` | layout, hierarchy, type size, colour, empty or crowded frames, sameness between shots |
| **Preflight** | printed by `stills` | objective errors: small text, clipped text, safe-area breaches, weak contrast, too many fonts/sizes |
| **Burst** | `render.mjs burst film.html --at T` | what a move or a transition actually does frame by frame: easing, overlap, double exposure, pops |
| **Energy graph** | `render.mjs energy draft.mp4` | rhythm over time: missing holds, dead stretches, where the cuts fall, whether the end settles |

Stills default to 9 evenly spaced frames. Add `--at` with your own times to see each shot's key frame
(the moment everything has landed) and the final frame. Use `--guides` to draw the safe area.

**You must open the image files and look at them.** Running the command is not reviewing. Describe to
yourself, in a sentence per still, what the eye sees first and whether that is what the shot plan says.

## 2. The review protocol

**Pass 1 - after static layout (before any motion).**
Stills at each shot's key frame. Fix every preflight error. Apply the frame checklist. This is also the
style-frame approval moment with the user.

**Pass 2 - after motion.**
1. `stills` with 9–16 frames: frame checklist again (motion often breaks layouts mid-way).
2. `burst` on every transition, on the signature move, and on the first entrance of each shot: motion checklist.
3. Draft render at half scale; `energy`: rhythm checklist.
4. List every problem with its time. Rank: **blocker** (unreadable, broken, off-brand, a tell),
   **major** (weak hierarchy, wrong rhythm, a stiff move), **minor** (a few pixels, a few frames).
5. Fix blockers and majors. Re-run the views that showed them.

**Pass 3 - final.**
Full-scale render with blur and audio. Stills of the final file's key frames (the stage stills are the
same pixels, so re-running `stills` is enough), `energy` on the final MP4, `audio.mjs info` for loudness.
Fill the scorecard. Stop when a full pass finds nothing above minor.

Minimum two complete passes after motion exists. If the third pass still finds majors, the problem is in
the plan (too much content, no idea, wrong structure): go back to the shot plan rather than polishing.

## 3. Frame checklist (stills)

For each still:

- [ ] **First read:** the first thing the eye lands on is the shot's subject.
- [ ] **One focal point**, on a third or centred on purpose.
- [ ] **Space:** ≥ 40% of the frame empty; nothing decorative filling gaps.
- [ ] **Type:** video-sized; ≤ 3 sizes with clear jumps; lines broken by phrase; no orphans.
- [ ] **Fonts:** the letterforms are the chosen typeface, not a fallback.
- [ ] **Colour:** five roles respected; accent ≤ 10% and on the thing that matters; contrast passes.
- [ ] **Safe area:** all content inside (check with `--guides`).
- [ ] **Alignment:** shared edges; consistent margin with the other shots.
- [ ] **Variety:** this layout differs from the previous shot's family.
- [ ] **Stillness test:** it would be a decent poster with no motion to excuse it.
- [ ] **Tells:** none from the registry in section 7.

Across the whole sheet:

- [ ] The shots look like one film (same palette, type, margins) and not like one template repeated.
- [ ] The accent's use grows or moves with the story.
- [ ] The final frame is complete and would work as a thumbnail.

## 4. Motion checklist (bursts)

For each burst (use `--step 1` for fast moves, `--step 2` or `3` for slower ones):

- [ ] **Easing visible:** spacing between frames changes. Arrivals: big gaps first, tiny gaps last.
      Equal gaps = linear = wrong.
- [ ] **Source:** the element comes from somewhere (edge, mask, parent), not from a point or thin air.
- [ ] **Opacity** is solid before the travel ends.
- [ ] **Overlap:** in a group, the next item starts before the previous has finished; not all at once.
- [ ] **One lead:** at most a third of the elements are in active motion in any frame.
- [ ] **Landing:** the move ends cleanly; overshoot within the mood budget; nothing still drifting.
- [ ] **Transitions:** no frame shows both scenes by accident; no empty frame; the swap is under cover;
      the incoming shot is already animating as it is revealed.
- [ ] **Text:** fully still within a few frames of landing.
- [ ] **Camera:** starts and stops eased; subject stays framed; no jump.

## 5. Rhythm checklist (energy graph)

Read the graph against the shot plan, line by line:

- [ ] Motion starts in the first bucket (the hook moves immediately).
- [ ] Every planned hold shows as `·` or `░`. If a hold is missing, something is still moving.
- [ ] No `█` run longer than about 5–6s without a rest.
- [ ] No `·` run longer than about 3s in the middle of the piece (dead air), unless planned.
- [ ] Each `✂` matches a planned cut or wipe, at the planned time.
- [ ] Bars are tallest around the payoff, not at random.
- [ ] The final 1–1.5s is `·`: the end card has landed and holds.

The tool prints warnings for the mechanical failures. It cannot tell whether the peaks are in the right
place: that is your reading.

## 6. The scorecard

Score each line 0 (fails), 1 (acceptable), 2 (strong). **Ship at 16 or more with no zeros.**

| # | Criterion | 0 | 2 |
|---|---|---|---|
| 1 | **Idea** | a slideshow of facts | one device carries the whole piece |
| 2 | **Hook** | slow start, logo first, fade from black | moving at frame 0, message readable by 1.5s |
| 3 | **Hierarchy** | competing elements, eye wanders | one clear subject in every frame |
| 4 | **Typography** | web-sized, orphans, fallback font | video-sized, set by hand, readable in time |
| 5 | **Colour** | a default palette, accent everywhere | derived from the subject, accent saved for what matters |
| 6 | **Motion language** | one entrance on everything, or random variety | consistent curves and durations, manner varied by element |
| 7 | **Rhythm** | constant motion or constant stillness; equal shots | move → land → hold; varied lengths; one peak |
| 8 | **Transitions and camera** | a different transition each cut; restless camera | one family; every camera move has a reason |
| 9 | **Restraint** | effects and ornaments filling space | nothing present that does not carry meaning |
| 10 | **Finish** | text clipped, cut-off ending, unverified | preflight clean, end card holds, checked twice |

## 7. The tells registry

A tell is a device that makes work read as generated or templated. Most began as good ideas; they
became tells by being produced by default, everywhere, without a reason. Each is banned **as a default**
and allowed when the brief or the brand genuinely calls for it. The registry is dated because tells
change: the "fix" for one wave becomes the next wave. That is why the remedies below are procedures,
not replacement styles.

**Motion**

| Tell | Why it reads as generated | Do instead |
|---|---|---|
| Fade + slide up 20px on every element, same duration | the first animation any generator writes | choose the entrance by what the element is (`03`, entrance vocabulary) |
| Linear interpolation everywhere | the default of every animation API | named curves from the Direction Card |
| Everything arrives at once, or in one endless even stagger | no choreography was decided | one lead, overlap 60–80%, groups ≤ 700ms |
| No holds; the piece never rests | motion was added, not directed | move → land → hold; check the energy graph |
| Spring bounce on everything | "make it lively" by default | overshoot only on landings, within the mood budget |
| Scale from 0, pop from nowhere | no source was considered | masks, edges, parents, previous shapes |
| Constant slow zoom/drift on every shot | "add movement" by default | lock the camera unless a move says something |
| A different transition at every cut | a template pack mentality | one family + hard cuts |
| Spinning, flipping, 3D-rotating text | effect before meaning | text stays level and readable |
| Typewriter effect on ordinary headlines | borrowed from terminals | only for literally typed content |
| Floating particles, orbiting dots, drifting blobs | filler for empty space | empty space, or scale |
| Looping pulse/glow "live" dots | decoration posing as status | remove |
| Ending that cuts off mid-move, or no end card | duration ran out | plan the close first; hold ≥ 1.5s |

**Look**

| Tell | Do instead |
|---|---|
| Violet/indigo gradients, gradient text, glowing buttons (first wave, 2023–24) | a flat hue found in the subject |
| Near-black ground with one neon accent and glow (2024–25) | a tinted dark ground, accent without glow, tone steps |
| Glass cards with backdrop blur | opaque surfaces one tone step from the ground |
| Cream ground + terracotta/rust accent + serif as "premium" (2025–26, the "fix" that became the look) | warmth from one deliberate hue or a real photograph; type chosen from the subject |
| Soft grey drop shadow under every card | tone step; shadow only for real elevation |
| Three identical cards with an icon in a rounded square | one composed frame per point; vary the layout family |
| Emoji as icons or bullets | words, shapes from the piece's own vocabulary, or real pictures |
| Tiny tracked uppercase label above every heading | fold it into the heading or delete it |
| "01 / 02 / 03" and "Step 02" as decoration; monospace as a "technical" voice | order shown by position and motion; mono only for literal code/data |
| Thin hairline rules, crosshairs, crop marks, grid lines as ornament | structure from space and tone; a thick bar if a bar is the idea |
| Fake dashboards made of grey bars and donut charts | the real interface, or no interface |
| Everything centred: title, subtitle, button, repeated per shot | layout families (`06`), a consistent off-centre spine |
| Stock "tech" backgrounds: node networks, circuit lines, hex grids, particles | the ground colour, or something from the subject's real world |

**Content**

| Tell | Do instead |
|---|---|
| Invented statistics, customers, quotes, logos, awards | ask for real ones or write without them |
| "Introducing…", "Welcome to the future of…", "Revolutionize your…" | say the plain thing the product does |
| A full sentence at display size over three or four lines | a title of about five words; the rest smaller or spoken |
| On-screen text that repeats the voice-over word for word | 2–5 key words, or a proper caption track |

**Why removal is not enough.** Deleting a tell leaves a hole, and the reflex is to fill it with the next
ornament. Fill it with one of three things: **scale** (make the main thing bigger), **the real subject**
(a real picture, the real interface, the real number), or **nothing**. If a frame looks empty after
removing decoration, the frame did not have enough of an idea; go back to the Direction Card.

## 8. Fix table

| Finding | Likely cause | Fix |
|---|---|---|
| Preflight `text-too-small` / `text-small` | web-sized type; camera zoomed out too far | raise sizes to the video scale; rest the camera at zoom ≥ 0.9; cut words |
| Preflight `text-clipped` / `outside-safe-area` | layout ignores the insets; text grew | move inside the safe area; shorten copy; mark camera worlds `data-audit="world"` |
| Preflight `low-contrast` | secondary text too close to the ground | change lightness until `M.contrast` ≥ 4.5 |
| Preflight `too-many-fonts` / `too-many-sizes` | a fallback font crept in; ad-hoc sizes | bundle fonts; return to the three sizes in the card |
| Stills all look the same | one layout family | re-stage alternate shots from `06` §5 |
| Stills look empty and weak | elements too small; no focal point | enlarge the subject 20–50%; remove secondary elements |
| Stills look crowded | too much content per shot | split the shot or cut content; one idea per shot |
| A still caught mid-transition looks broken | scenes overlap without cover | align scene boundaries with the cover instant |
| Burst shows equal spacing | linear easing | apply the card's curves |
| Burst shows everything moving together | no stagger or overlap | sequence with a lead; stagger within the cap |
| Burst shows a pop on one frame | opacity or visibility jumps; element created late | start state defined from `t = 0`; fade within the first frames of the move |
| Energy: no holds | secondary/ambient motion never stops; moves chained | end moves; add holds; reduce ambient to one living layer |
| Energy: dead stretch | hold too long without life | shorten, or add a living hold |
| Energy: still moving at the end | end card lands too late | bring the last landing forward; extend the film by 0.5–1s |
| Peak is not at the payoff | energy spent too early | calm the middle; save the biggest move, sound and accent for the payoff |
| It is correct but dull | no idea; no signature move; no contrast in rhythm | return to the Direction Card: state the idea, choose one bold move, vary shot lengths |

Two quick, reliable improvements when a piece is nearly there: **remove one effect**, and **lengthen
the holds by 10–15%**.

## 9. Export settings

`render.mjs video` writes H.264, yuv420p, Rec.709-tagged, with faststart: the safe choice for social,
web and messaging. Choose the size and options per destination:

| Destination | Frame | fps | Options | Notes |
|---|---|---|---|---|
| Reels / TikTok / Shorts / Stories | 1080×1920 | 30 | `--crf 16` | Keep content out of the top 14% and bottom 20%. Audio about −14 LUFS |
| Feed post | 1080×1350 or 1080×1080 | 30 | `--crf 16` | 4:5 takes the most feed space |
| YouTube / presentation / web embed | 1920×1080 | 30 (60 for UI) | `--crf 16` | `--scale 2` for 4K from a 1080 layout |
| Website background loop | 1920×1080 or smaller | 30 | `--crf 22`, no audio | Keep under a few MB; provide a poster frame (the first still) |
| Master / archive | as built | as built | `--crf 12` | Near-lossless H.264. Keep the project folder: it is the true master |
| GIF (chat, README) | ≤ 640 wide | 15 | `--gif` | Short loops only; GIFs are large and limited to 256 colours |

Limits of the bundled renderer, to state when relevant: it produces opaque video only (no alpha
channel), H.264 only, and SDR Rec.709. For transparency (overlays, lower thirds for editors), ProRes, or
HDR, deliver the film source and note that a different export route (After Effects, Remotion with a
transparent codec, or an image sequence workflow) is needed.

Before handing over, confirm from the render's printed summary: frame count = `duration × fps`,
dimensions, `yuv420p`, `bt709`. With audio: `audio.mjs info film.mp4`.

Name files so they explain themselves: `relay-promo_16x9_12s_v03.mp4`. Keep the film source, the
`cues.json`, the fonts and the review sheets together in the project folder.

## 10. The delivery report

Five short parts, in the reply that delivers the file:

1. **What it is:** type, format, length, the idea in one sentence.
2. **Files:** the video(s), the project folder, the review sheet.
3. **Verified:** what you checked and how (preflight clean, N stills and M bursts inspected, energy
   graph read, loudness measured). Give the scorecard total.
4. **Not verified:** be exact. Typically: the audio has not been heard by a person; playback on the
   target platform was not tested; brand font not supplied so a stand-in was used; timing is to script,
   not to a recording.
5. **How to change it:** where the copy, colours and timings live (the tokens and the shot plan at the
   top of the film file), and the command to re-render.

Never write "looks great" about frames you did not open, and never report a check you did not run.
