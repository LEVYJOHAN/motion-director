# 04 - Colour

Colour in motion has three jobs: tell the eye where to look, tell the viewer what belongs together, and
set the temperature of the piece. Five tokens do all three. More colours make each one mean less.

## Contents

1. The five roles
2. Deriving a palette (procedure)
3. OKLCH in two minutes
4. Value structures
5. Checking contrast
6. Colour over time: the colour script
7. Gradients
8. Video-specific traps
9. Images and footage
10. Banned defaults, and what to do instead

## 1. The five roles

| Token | Job | Share of a frame |
|---|---|---|
| **ground** | the field everything sits on | 55–75% |
| **surface** | one tone step from the ground: cards, panels, inactive things | 10–30% |
| **text** | primary type and key shapes | as needed |
| **text-2** | secondary type, captions, inactive labels | small |
| **accent** | the ONE colour that means "look here" or "this is the thing" | ≤ 10% |

Rules:

- One accent. A second accent hue is allowed only when the content has two real categories to compare
  (before/after, us/them), and then both sit at the same lightness and chroma.
- The accent is saved for what matters: the subject, the key word, the moving thing, the call to action.
  If the accent is on screen all the time everywhere, it is no longer an accent.
- Surfaces separate from the ground by a **tone step** (lightness ± 0.04–0.08), not by an outline or a
  drop shadow.
- Neutrals are tinted: give greys, near-whites and near-blacks a trace of the main hue (chroma
  0.005–0.03). Pure grey next to colour looks dead.

## 2. Deriving a palette (procedure)

Never begin with "a nice palette". Begin with the subject.

1. **Brand supplied?** Use its colours exactly as given. Assign roles: usually the brand's main colour
   is either the ground (bold) or the accent (restrained). Build ground/surface/text as tinted neutrals
   of the brand hue. Stop here.
2. **No brand: find the hue in the subject.** List three physical or cultural things from the subject's
   world (for a courier: road signs, parcel tape, dawn sky). Pick the one that also serves the idea.
   Its colour is your one strong hue.
3. **Choose the value structure** (section 4): light ground, dark ground, or a full-colour field.
4. **Place the accent.** If the strong hue is the ground, the accent is its opposite in *lightness*
   (a light warm on a deep cool field, or the reverse) and often 120–180° away in hue. If the ground is
   neutral, the strong hue is the accent.
5. **Build the neutrals** by holding the strong hue and dropping chroma to 0.005–0.03.
6. **Check contrast** for every text/ground pair (section 5). Adjust lightness, not hue, to pass.
7. **Write the five tokens with their source** in the Direction Card ("accent #FFD23F - the signal").

```js
// building a palette from one hue with the kit (L 0–1, C 0–0.37, H degrees)
const H = 264;                                   // the hue found in the subject
const ground  = M.oklch(0.97, 0.012, H);         // tinted near-white
const surface = M.oklch(0.92, 0.018, H);         // one tone step down
const text    = M.oklch(0.22, 0.03,  H);         // tinted near-black
const text2   = M.oklch(0.48, 0.03,  H);
const accent  = M.oklch(0.68, 0.19,  H - 150);   // far side of the wheel, clearly lighter or darker than text
M.contrast(text, ground);                        // must be ≥ 4.5
```

## 3. OKLCH in two minutes

`oklch(L C H)`: **L** lightness 0–1 as the eye sees it · **C** chroma, 0 (grey) to about 0.37 · **H** hue angle.

Why it matters: in OKLCH, two colours with the same L look equally light. That makes palettes
predictable and lets you change hue without wrecking contrast. HSL cannot do this.

| Token | L | C |
|---|---|---|
| Light ground | 0.95–0.985 | 0.005–0.02 |
| Dark ground | 0.14–0.22 | 0.01–0.04 |
| Full-colour ground | 0.42–0.72 | 0.12–0.26 |
| Surface | ground L ± 0.04–0.08 | same or slightly more |
| Text on light | 0.15–0.28 | 0.01–0.04 |
| Text on dark | 0.93–0.97 | 0–0.02 |
| Accent | 0.6–0.85 (on dark) · 0.45–0.65 (on light) | ≥ 0.15 |

Hue positions, roughly: red 25 · orange 55 · yellow 95 · green 145 · teal 190 · blue 255 · violet 300 · pink 350.

**Always interpolate colour perceptually.** A straight RGB blend between two saturated colours passes
through mud. `M.mix(a, b, p)` blends in OKLab (safe default); `M.mix(a, b, p, 'oklch')` keeps chroma and
travels round the hue wheel (use for hue shifts between similar chromas). In CSS:
`linear-gradient(in oklch, …)` and `color-mix(in oklab, …)`.

## 4. Value structures

Pick one and hold it for the piece (a single flip at the payoff or the end card is a strong move).

| Structure | Feels | Watch for |
|---|---|---|
| **Dark type on a light ground** | open, editorial, calm, daytime | greyish washed-out look after encoding: keep text L ≤ 0.28 |
| **Light type on a dark ground** | focused, cinematic, night | banding in dark gradients; halation from pure white on pure black: use L 0.95 on L 0.15 |
| **Type on a full-colour field** | bold, graphic, confident | needs strict contrast checks; only one more colour can live on it |

Squint test: blur the frame or view it at thumbnail size in greyscale. The focal point must still be the
most contrasting thing. If the whole frame is one mid-grey, the values are too close.

## 5. Checking contrast

- Body text ≥ 4.5:1. Type larger than 5% of the frame's short side ≥ 3:1. Decorative shapes are exempt.
- `M.contrast('#fff', '#2238E8')` returns the WCAG ratio. Check every text/ground pair, including text
  on surfaces, text on the accent, and text over images.
- The stills preflight reports `low-contrast` for text on flat backgrounds. It cannot see text over
  gradients or images: check those by eye and put a solid plate or a scrim under the text if in doubt.
- Colour is never the only carrier of meaning: pair it with position, shape or a label.

## 6. Colour over time - the colour script

Plan colour per shot the way you plan energy.

- Write one line per shot: ground colour, how much accent, what changes. Example:
  `S1 blue field, accent 3% (bar) · S2 blue, accent travels · S3 accent becomes the ground`.
- Change the ground colour rarely: at most at each act boundary. A ground change is an event and works
  best as the transition itself.
- Introduce the accent late or small, and let it grow toward the payoff. The frame where the accent
  takes over is a natural peak.
- State changes animate colour over 150–300ms (ease-out), blended with `M.mix`. Whole-frame colour
  changes take 400–800ms, or happen under a wipe.
- Keep at least one constant across every shot (the text colour, or the ground) so the film is one object.

## 7. Gradients

Flat colour is the default. A gradient must represent something: light, depth, sky, a material, heat.

- Two or three stops, close in hue (≤ 40° apart) and lightness (≤ 0.25 apart). Interpolate `in oklch`.
- Never on text. Never rainbow. Never the violet-to-blue or pink-to-orange defaults.
- Large soft gradients band after video compression: add grain (see `09-effects.md`) or keep the
  lightness range small.
- A moving gradient drifts slowly: one cycle in 8–20s. Faster reads as a screensaver.
- Light glows and vignettes are gradients too: same rules, and at most one of them per frame.

## 8. Video-specific traps

- **Chroma subsampling** (4:2:0) halves colour resolution. Thin saturated lines and small saturated
  text smear, especially red on blue or blue on black. Keep saturated strokes ≥ 3px at 1080 and put
  small text in a near-neutral.
- **Pure red (#FF0000) and neon values** bleed and clip. Pull chroma down slightly or lighten.
- **Pure black full frames** crush and show compression blocks in motion; L 0.12–0.16 with a trace of
  hue looks blacker in practice.
- **Vibrating pairs:** saturated complementary colours at equal lightness (red/green, blue/orange)
  shimmer at edges. Separate them in lightness by ≥ 0.3 or put a neutral between.
- **Platform re-encoding** flattens subtle tone steps. A surface that differs from the ground by 0.02
  lightness will vanish; use ≥ 0.04.
- `render.mjs video` tags the output Rec.709 so players agree on the colours. Judge final colour in a
  browser or a normal video player, not in an image viewer showing a different profile.

## 9. Images and footage

- Real pictures of the real subject beat any illustration of it. Never invent a fake product shot,
  fake interface, or fake customer photo. If no real asset exists, use type, shape and diagram.
- Unify mixed images: one treatment for all (same crop ratio, same grade). The cheap unifier is a
  duotone or a tint toward the ground hue at 10–20%.
- Grade in this order: exposure and white balance → contrast → saturation → shadow/highlight tint → a
  final unifying tint. Reordering changes the result.
- Text over an image needs a guaranteed backdrop: a solid plate, a scrim ≥ 55% opaque, or a part of
  the image that is genuinely flat.

## 10. Banned defaults, and what to do instead

These are the palettes models produce when nobody decided anything. Each is banned as a default; each
is fine when it is truly the client's brand.

| Default | Do instead |
|---|---|
| Violet/indigo to blue gradients; violet glows | Find the hue in the subject (step 2); use it flat |
| Near-black ground + one neon accent + glow | A dark ground tinted to the subject's hue, accent without glow, real tone steps |
| Cream ground + terracotta/rust accent ("warm editorial") | Warmth from a single deliberate hue, a photograph, or a full warm field |
| Teal + orange on everything | One of them as accent only, on a neutral |
| Grey text on a coloured surface | Tint the secondary text from that surface's hue |
| A different bright colour for each list item or card | One accent; distinguish items by position and label |
| Pure #000 and pure #FFF | Tinted near-black and near-white |
| Gradient-filled headline text | Solid colour; emphasis by weight, size or the accent on one word |

This list will age. The lasting rule is the procedure: a palette that comes from the subject can be
explained in one sentence; a default cannot.
