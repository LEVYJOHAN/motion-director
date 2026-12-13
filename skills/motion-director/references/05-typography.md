# 05 - Typography and kinetic text

In most motion graphics the type *is* the picture. Web habits fail here: video type is far larger, far
fewer words, and it has a time limit. Get the static typography right first; then make it move.

## Contents

1. Sizes per format
2. Choosing and loading fonts
3. Setting type for video
4. Reading time
5. Kinetic text recipes
6. Emphasis
7. Numbers
8. Captions and subtitles
9. Checklist

## 1. Sizes per format

Sizes are fractions of the frame's **short side**, so they hold at any resolution. Pixel values are for a
1080 short side (1920×1080, 1080×1920, 1080×1080).

| Role | Fraction | 16:9 px | 9:16 px | Notes |
|---|---|---|---|---|
| Display (hook, payoff, one or two words) | 12–22% | 130–240 | 130–240 | May fill 60–90% of the width |
| Headline | 8–12% | 86–130 | 96–140 | ≤ 2 lines, ≤ 8 words a line |
| Title / label | 4.5–6.5% | 48–70 | 56–76 | Card titles, step names |
| Body | 3–4.4% | 32–48 | 48–56 | ≤ 3 lines. On 9:16 never under 4.4% (48px) |
| Caption / legal | ≥ 2.6% | ≥ 28 | ≥ 40 | Use rarely |

- At most **3 sizes per frame** and a clear jump between them: each step at least 1.5× the one below.
  Timid differences (40px next to 48px) read as mistakes.
- Phone test: a 9:16 video is watched about 7cm wide. View your still at that size. If you squint to
  read body text, it is too small.
- Size is the first tool for hierarchy. Before adding colour, a box or an icon, make the main thing bigger.

## 2. Choosing and loading fonts

**Choose by what the subject is, then check it against the Feel.** Do not pick "the premium font".

| Class | Signals | Fits |
|---|---|---|
| Neo-grotesk / geometric sans | neutral, modern, product | clean, bold |
| Humanist sans | warm, readable, friendly | clean, playful |
| Condensed / compressed sans | urgency, headlines, sport, posters | bold |
| Rounded sans | soft, approachable, young | playful |
| Transitional or modern serif | authority, culture, editorial | premium, when the subject is editorial |
| Slab serif | sturdy, craft, industry | bold, playful |
| Monospace | code, data, terminals: only when the content literally is that | clean |

- One family, two weights (a heavy and a regular) is enough for almost every piece. A second family is
  justified only by a real contrast of roles (a display face for the hook, a plain sans for the rest).
- If the user has a brand font, use it. If you do not have the file, ask; never substitute silently.
- Rotate choices between projects. Whatever face a model reaches for first, every time, becomes a tell.

**Loading - fonts are the most common silent failure in rendered video.**

- List what the machine has: `fc-list : family` (Linux/macOS with fontconfig) or check the OS font folder.
- Best: bundle the font files in the project and declare them, so every machine renders identically:

```css
@font-face { font-family: "Brand"; src: url("fonts/Brand-Bold.woff2") format("woff2"); font-weight: 700; font-display: block; }
@font-face { font-family: "Brand"; src: url("fonts/Brand-Regular.woff2") format("woff2"); font-weight: 400; font-display: block; }
```

- Open-licence families (SIL OFL) may be downloaded and bundled when the network allows; keep the
  licence file next to them. Never bundle a commercial font the user has not supplied.
- The stage waits for `document.fonts.ready` before the first frame. A font that fails to load does
  **not** raise an error: the fallback renders instead. Always look at a still and confirm the letterforms
  are the ones you chose. Layout that changes between two runs usually means a font loaded late.
- Give the fallback stack similar metrics (`"Brand", "Helvetica Neue", Arial, sans-serif`) so a failure
  is at least not a disaster.

## 3. Setting type for video

| Property | Display / headline | Body |
|---|---|---|
| Line height | 0.95–1.1 | 1.25–1.4 |
| Letter spacing | −0.02 to −0.05em (tighter as it gets bigger) | 0 to +0.01em |
| Weight | 600–900 | 400–600 |
| Line length | ≤ 8 words | ≤ 40 characters on 9:16, ≤ 60 on 16:9 |
| Alignment | left (default) or centred for ≤ 2 short lines | left |

- **Break lines by hand, by phrase.** "Work that / runs itself." not "Work that runs / itself."
  Never leave one word alone on a line (an orphan), and never split a name or a number from its unit.
- Thin weights die in compression. Nothing under weight 400 below 60px; no hairline faces at all.
- All caps only for ≤ 3 words, with +0.04–0.1em tracking. Never whole sentences.
- Align text to a shared left edge across shots where possible: the eye learns where to look.
- Keep text level. Rotation is ≤ 4° for playful accents, 0° for everything else. Text on curved paths
  is for logos only.
- No outlines, glows or drop shadows on text for style. For legibility over a busy image use a solid
  plate or a scrim.

## 4. Reading time

Law 4 from SKILL.md: text is **fully readable and still** for at least

```
medium / calm :  0.3s × words + 0.5s        (never under 0.8s)
fast          :  0.22s × words + 0.3s       (never under 0.8s)
```

Counted from the moment the *last* word has landed to the moment the first thing starts leaving.

| Words | Medium hold | Fast hold |
|---|---|---|
| 2 | 1.1s | 0.8s |
| 4 | 1.7s | 1.2s |
| 6 | 2.3s | 1.6s |
| 8 | 2.9s | 2.1s |
| 12 | 4.1s | 2.9s |

If the plan cannot afford the hold, cut words. Do not shrink the hold. A test that works: read the line
aloud at an unhurried pace, twice; the text should be on screen that long.

## 5. Kinetic text recipes

All recipes: split once in `setup()`, animate with pure functions of time, keep the text still once it
has landed. `d` is the enter duration from the mood profile.

**Line rise from a mask** - the workhorse for headlines; reads as "printed onto the frame".

```html
<h1 class="line"><span class="in">Runs itself.</span></h1>
<style>.line{overflow:hidden} .in{display:block}</style>
```
```js
M.set(M.$('.in'), { y: M.tween(t, at, d, lineHeightPx * 1.05, 0, M.ease.enter) });   // no opacity needed
```

**Word cascade** - pace of speech; good under voice-over.

```js
words = M.split(M.$('.headline'), 'words');          // setup()
words.forEach((w, i) => {
  const a = at + M.stagger(i, 0.09, words.length, 0.7);
  M.set(w, { y: M.tween(t, a, d, 40, 0), opacity: M.prog(t, a, d * 0.5) });
});
```

**Letter cascade** - only for one short word (≤ 12 characters); longer text becomes a shimmer.
Stagger 20–35ms, travel ≤ 0.5em.

**Highlight sweep** - a bar grows behind a key word, then the word changes colour.

```js
M.set(bar,  { scaleX: M.tween(t, at, 0.35, 0, 1, M.ease.snap), origin: '0 50%' });
word.style.color = M.mix(TEXT, ON_ACCENT, M.prog(t, at + 0.1, 0.2));
```

**Word swap (rolodex)** - one slot, changing words: "Built for [teams | founders | you]". The outgoing
word leaves upward with the exit curve while the next rises from below, 300–400ms, in a fixed-height
mask. Hold each word by the reading-time law. The final word is the one that matters.

**Scale punch** - one keyword slams in from 1.3–1.6× to 1 with `ease.punch` in 6–10 frames, with a hit
sound on the landing frame. Once or twice per film, bold pieces only.

**Type-on** - characters appear one by one with a cursor. Only when the content is literally typed
(a prompt, a search, code, a chat). 25–45ms per character; pause at punctuation; cursor blinks at 2Hz.

**Count-up** - see section 7.

**Tracking breathe (premium)** - letter-spacing eases from +0.08em to the resting value over 1.2–1.8s
while opacity rises. Use on one short title per film.

Avoid: text rotating in 3D, text bouncing, text on a path, every word a different colour, text that
flies in from four directions, per-letter random jitter, blur-in on body text.

## 6. Emphasis

One emphasised word per line at most, by **one** method: weight, or the accent colour, or size, or the
highlight bar. Stacking methods (bold + colour + underline + bigger) shouts and looks amateur.
If everything is emphasised, nothing is.

## 7. Numbers

- Use tabular figures so digits do not jiggle as they change: `font-variant-numeric: tabular-nums`.
- Count-ups use an ease-out, last 0.6–1.2s, and end exactly on the real value:

```js
const v = M.tween(t, at, 0.9, 0, 4820, M.ease.outCubic);
el.textContent = Math.round(v).toLocaleString('en-US');
```

- Keep the unit (`%`, `×`, `k`, currency) fixed in place while the digits run.
- The number must be the user's real number. Never animate an invented statistic.
- Big numbers are display type: let one figure fill the frame, with its label small beneath.

## 8. Captions and subtitles

For voice-over or talking-head pieces.

- Position: bottom of the safe area on 16:9; on 9:16 keep them above the bottom 20% (platform UI),
  typically centred around 62–70% of the height.
- ≤ 2 lines, ≤ 32–42 characters per line, size = body size or one step larger on 9:16.
- Guaranteed contrast: a solid plate, or heavy weight with a dark stroke/scrim. Never bare thin text
  over footage.
- Break at phrase boundaries; a caption stays at least 1s and at most ~6s.
- Word-by-word highlight ("karaoke") for reels: show 2–5 words at a time, the spoken word in the accent
  colour or at full opacity while the rest sit at 60%. Each word's highlight lands on its audio.
- Captions are content, not decoration: they do not bounce, rotate or change style mid-piece.

## 9. Checklist

- [ ] ≤ 2 families, ≤ 3 sizes per frame, each size step ≥ 1.5×.
- [ ] Body ≥ 3% of the short side (≥ 4.4% on 9:16); nothing under 2.6%.
- [ ] The fonts in the still are the fonts you chose (look at the letterforms).
- [ ] Line breaks set by hand; no orphans.
- [ ] Every text block meets the reading-time law and is motionless while read.
- [ ] One emphasis method, one emphasised word per line.
- [ ] Numbers are real, tabular, and end on the exact value.
- [ ] All text inside the safe area; contrast ≥ 4.5:1.
