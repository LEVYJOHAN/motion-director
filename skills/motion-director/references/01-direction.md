# 01 - Direction: from a sentence to a Direction Card

Direction is deciding before building. This file turns the four intake answers into every number the
build needs, and shows how to find the one idea that makes a piece feel authored.

## Contents

1. Reading the request before asking anything
2. Defaults per type
3. Mood profiles: the numbers for each Feel
4. Pace: the multiplier on top
5. Finding the idea
6. Deriving the palette and type (pointers)
7. Translating a brand into motion
8. "Will not do"
9. A filled card

## 1. Reading the request before asking anything

Most requests already answer some of the four choices. Extract first, ask only for what is missing.

| The user said | It means |
|---|---|
| reel, TikTok, short, story, "for Instagram" | Type a · 9:16 · 15s unless stated |
| launch, promo, ad, teaser, brand film, showreel | Type b · 16:9 (9:16 if "for social") |
| explain, how it works, walkthrough, demo, tutorial, onboarding | Type c |
| logo, intro, outro, sting, title, opener | Type d · 3–6s |
| website, landing page, hero, scroll, hover, page transition | Type e → build path C |
| background, loop, wallpaper, ambient, "behind the text" | Type f · seamless |
| calm, elegant, minimal, luxury, soft, slow | Feel premium · pace calm |
| clean, modern, professional, SaaS, fintech, corporate | Feel clean |
| fun, friendly, cute, bouncy, kids, playful | Feel playful |
| hype, energetic, bold, punchy, sports, gaming, fast | Feel bold · pace fast |
| a brand name, a logo file, hex colours | Feel "match my brand": section 7 |

If two answers conflict ("calm but punchy"), ask one question: *which matters more at the peak moment?*

## 2. Defaults per type

| Type | Format | Length | fps | Pace | Sound default | Typical structure (see 02) |
|---|---|---|---|---|---|---|
| a. Reel / short | 1080×1920 | 15s | 30 | fast | SFX + user's track if given | hook → 3 beats → payoff → end |
| b. Promo / brand | 1920×1080 | 30s | 30 | medium | SFX + user's track if given | cold open → reveal → benefits → end |
| c. Explainer / demo | 1920×1080 | 60s | 30 (60 for UI capture) | medium | voice-over if given, light SFX | question → steps → result → CTA |
| d. Logo / title sting | 1920×1080 | 5s | 30 | by feel | one hit + tail | anticipation → build → resolve → hold |
| e. Website motion | responsive | ≤ 1.2s per moment | browser | by feel | none | load, scroll, hover, navigate |
| f. Loop / background | 1920×1080 | 8s | 30 | calm | none | one continuous seamless cycle |

Use 24fps only for calm, cinematic pieces where every move is slow. Use 60fps only when the destination
plays 60 (web, UI demos) and motion is fast and small. Otherwise 30.

## 3. Mood profiles - the numbers for each Feel

Copy the column for the chosen Feel into the Direction Card. Values are for **medium** pace; section 4
scales them. Curve names are from `assets/motion-kit.js`; the bezier is given so any tool can use it.

| | **Premium** | **Clean** | **Playful** | **Bold** |
|---|---|---|---|---|
| Reads as | quiet confidence, expensive | precise, trustworthy, modern | friendly, alive, human | loud, fast, physical |
| Enter curve | `ease.soft` (0.22, 1, 0.36, 1) | `ease.enter` (0.16, 1, 0.3, 1) | `ease.pop` (0.34, 1.56, 0.64, 1) or `springs.bouncy` | `ease.punch` (0.2, 1.8, 0.4, 1) or `ease.outExpo` |
| Exit curve | `ease.exit` (0.7, 0, 0.84, 0) | `ease.exit` | `ease.inBack()` | `ease.inExpo`, or just cut |
| Move curve | `ease.move` (0.65, 0, 0.35, 1) | `ease.snap` (0.2, 0, 0, 1) | `springs.bouncy` | `ease.whip` (0.9, 0, 0.1, 1) |
| Enter duration | 700–900ms | 450–600ms | 350–500ms | 200–350ms |
| Exit duration | 450–550ms | 300–400ms | 220–300ms | 120–220ms |
| Move duration | 900–1400ms | 600–800ms | 450–600ms | 300–450ms |
| Stagger per item | 90–120ms | 60–80ms | 50–70ms | 25–45ms |
| Overshoot | 0% | 0–2% | 6–10% | 12–20% |
| Travel on entrance (% of short side) | 2–4% | 4–7% | 6–10% | 10–30% |
| Scale on entrance | 0.97 → 1 | 0.94 → 1 | 0.8 → 1 with overshoot | 0.6 → 1, or 1.4 → 1 slam |
| Spring preset | `soft` | `standard` / `snappy` | `bouncy` | `punchy` |
| Hold after a landing | 0.9–1.5s | 0.5–0.8s | 0.4–0.6s | 0.2–0.35s |
| Transition family | hard cut · mask reveal · dip to ground | hard cut · wipe · push | shape wipe · morph · pop-through | hard cut · whip · flash frame · zoom-through |
| Camera | slow push 2–4% across a shot | measured push or follow | bouncy follow, small | snap zooms, whip pans, shake on hits |
| Effects that fit | fine grain, shallow depth of field | none; blur only on fast moves | squash and stretch, trails | motion blur, shake, flash, one glitch at most |
| Colour structure | 1 hue + tinted neutrals, low chroma, wide tonal range | 1 strong hue + neutrals, flat fills | 2–3 hues at equal lightness, high chroma | 1–2 saturated hues + black/white, maximum contrast |
| Type direction | large size contrast, calm weights, generous space | bold grotesk, tight tracking, strict alignment | rounded or heavy, slight tilt allowed (≤ 4°) | condensed or heavy, caps allowed, fills the frame |
| Sound character | swell, shimmer, soft tick | tick, short whoosh, one hit | pop, boing, light whoosh | hit, boom, riser, whoosh on cuts |

Rules that hold for all four:

- Exits are about 70% of the entrance time and never overshoot.
- The profile is a *language*, not a preset stamped on every element. Vary the manner of each move by
  what the element is (see `03-motion-craft.md`, the entrance vocabulary).
- Do not mix columns. "Premium with bounce" reads as a bug. The one allowed exception is the signature
  move, which may borrow one property from a neighbouring column if the idea needs it.

## 4. Pace - the multiplier on top

| | **Calm** | **Medium** | **Fast** |
|---|---|---|---|
| All durations | × 1.3 | × 1 | × 0.75 |
| Holds | × 1.5 | × 1 | × 0.6 (never under 0.2s) |
| Average shot length | 3–6s | 1.5–3.5s | 0.5–1.5s |
| Shots per 15s | 3–5 | 5–8 | 10–18 |
| On-screen words per second (budget) | 1.1 | 1.6 | 2.2 |
| Words per screen | ≤ 14 | ≤ 9 | ≤ 5 |
| Peak energy placement | last third | 60–75% through | every 2–3s, biggest at the end |

Fast does not mean no holds. It means short holds and more cuts. A fast piece with zero holds is noise.

## 5. Finding the idea

The idea is one device the whole piece is built on. It is what a viewer would describe afterwards.
Procedure:

1. Write the one message as a plain sentence. ("Relay hands work from step to step without dropping it.")
2. Underline the **verb**. (hands, passes)
3. Make the motion perform that verb, with one persistent element. (A dot is passed from shape to shape.)
4. Derive colour, transition and camera from the same device. (The dot is the accent colour; the
   transition is that colour taking over the frame; the camera follows the dot.)

Six reliable kinds of device, if the verb gives you nothing:

| Device | What it is | Example |
|---|---|---|
| **One persistent shape** | A single form survives every shot and becomes each new thing | a bar becomes an underline, a wipe, a progress meter, the logo's stroke |
| **One rule of motion** | Everything obeys one physical rule | everything arrives from the left on the same diagonal; everything falls and stacks |
| **One continuous world** | No cuts: a camera travels across a single large layout | a map, a timeline, a desk, a machine |
| **Scale shift** | The reveal is a change of size | zoom out from a single pixel to the whole product; a number that fills the frame |
| **Count / measure** | Time or quantity is the spine | a clock, a counter, a progress bar that structures the shots |
| **Before → after** | Two states of the same frame | messy to ordered, slow to fast, grey to colour |

Reject an idea that is only a style ("make it glassy", "use gradients"). A style is not an idea.

## 6. Deriving the palette and type

Full procedure in `04-color.md` and `05-typography.md`. The short form:

- **Brand given** → use its colours exactly; build the neutrals by tinting toward the brand hue.
- **No brand** → take the hue from the subject's real world (the product, its material, its place) or
  from the idea (a signal, a warning, a sky). Then choose a value structure: dark type on a light
  ground, light type on a dark ground, or type on a full-colour field.
- Five tokens, one accent, check contrast with `M.contrast()`.
- One type family, two weights, three sizes. Bundle the font files.

Never start from "what looks premium". Start from "what is this about".

## 7. Translating a brand into motion

If the user gives a brand (logo, site, guidelines), read it for these and fill the card from the answers:

| Look at | Decide |
|---|---|
| Logo geometry: round vs angular | Round → softer curves, springs, arcs. Angular → `ease.snap`, straight paths, hard cuts |
| Logo weight: thin vs heavy | Thin → slow, light, small moves. Heavy → short, weighty, bigger travel |
| Brand colours | Ground / accent roles. Never add a hue the brand does not have |
| Brand type | Use it. If you do not have the file, ask for it; do not substitute silently |
| Brand voice (3 adjectives) | Map to the nearest Feel column; note what it rules out |
| Existing motion (site, app, old videos) | Match its durations and curves before inventing new ones |

If the brand itself uses a banned tell (a violet gradient logo), keep the brand. Tells are banned as
*defaults*, never as a client's identity.

## 8. "Will not do"

Write three things this piece avoids. It is the cheapest way to keep a piece consistent. Examples:
"no rotation · no gradients · nothing enters from the right" or "no bounce · no camera movement · no
second colour before the reveal". Check the finished film against the list.

## 9. A filled card

```
DIRECTION CARD
Purpose / format     : product promo · 1920×1080 · 12s · 30fps
Audience + one message: operations managers must leave knowing Relay passes work between steps by itself
The idea             : a signal is handed from step to step and never dropped
Pace · feel          : medium · clean
Palette (roles)      : ground #2238E8 (signal blue, from the idea) · surface #3A50F2 · text #FFFFFF ·
                       ink #0B1026 (text on light) · accent #FFD23F (the signal itself)
Type                 : one grotesk family, 700/500 · sizes 196 / 56 / 34 px
Motion language      : enter ease.enter 550ms · exit by transition only · move ease.move 950ms ·
                       stagger 110ms · overshoot 0–2% (springs.snappy on landings)
Signature move       : the underline bar grows into the full-frame transition at 2.8s
Transition family    : colour wipe, left → right, always the accent
Camera               : follow the signal in the middle shot (smoothTime 0.4s) - the journey is the proof
Effects budget       : none. No grain (flat colour fields), no blur
Sound                : SFX only - tick on each landing, whoosh under each wipe, soft hit on the logo
Will NOT do          : no gradients · no rotation · nothing enters from the right
```
