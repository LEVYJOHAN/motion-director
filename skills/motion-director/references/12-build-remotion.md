# 12 - Build path B: Remotion

Remotion renders React components to video; every frame is a function of `useCurrentFrame()`. Choose it
when the project already uses it, or when the film is data-driven (one template, many renders) or needs
React components. Everything in this skill still applies: the Direction Card, the laws, the review loop.
Only the syntax changes.

Remotion's API moves between versions. The names below are the long-standing core; if something does
not resolve, check the installed version's docs rather than guessing (`npx remotion versions`).

## Contents

1. Setup and project shape
2. Mapping the laws to Remotion
3. Tokens and timing helpers
4. Using motion-kit inside Remotion
5. Shots and transitions
6. Camera
7. Text
8. Fonts, assets, audio
9. Motion blur and effects
10. The review loop
11. Gotchas

## 1. Setup and project shape

```bash
npx create-video@latest          # new project (pick the blank template)
npx remotion studio              # preview with a timeline
```

```
src/
  Root.tsx          registers <Composition id width height fps durationInFrames />
  Film.tsx          the shot list (Series / TransitionSeries)
  tokens.ts         colours, sizes, durations, curves - copied from the Direction Card
  shots/S1Hook.tsx  one component per shot
  motion-kit.js     copied from <skill>/assets (optional but recommended, section 4)
public/             fonts, images, mix.wav
```

Put the Direction Card and shot plan in a comment at the top of `Film.tsx`.

## 2. Mapping the laws to Remotion

| Law | In Remotion |
|---|---|
| Pure function of time | Derive everything from `useCurrentFrame()`. No `useState` for animation, no `useEffect` timers, no CSS transitions or keyframes |
| No `Math.random()` | `random(seed)` from `remotion`, or `M.rand(seed)` |
| Eased, never linear | `interpolate(…, { easing: Easing.bezier(0.16, 1, 0.3, 1) })`. Bare `interpolate` is **linear**: the most common Remotion tell |
| Clamp | Always pass `extrapolateLeft: 'clamp', extrapolateRight: 'clamp'` |
| Springs on landings only | `spring({ frame: frame - delay, fps, config })`. `damping: 200` = no overshoot. Lower damping = bounce: within the mood budget only |
| Holds | Leave frames in each `<Sequence>` after the last landing; count them in the shot plan |
| One transition family | One `presentation` used for every `TransitionSeries.Transition` |
| Transform/opacity only | Animate `transform`, `opacity`, `filter`, `clipPath` in the `style` prop |

## 3. Tokens and timing helpers

```ts
// tokens.ts
import { Easing, interpolate } from 'remotion';

export const C = { ground: '#2238E8', surface: '#3A50F2', text: '#FFFFFF', ink: '#0B1026', accent: '#FFD23F' };
export const SIZE = { display: 196, title: 56, body: 34 };
export const EASE = {
  enter: Easing.bezier(0.16, 1, 0.3, 1),
  exit: Easing.bezier(0.7, 0, 0.84, 0),
  move: Easing.bezier(0.65, 0, 0.35, 1),
};
export const DUR = { enter: 0.55, exit: 0.38, move: 0.95, stagger: 0.11 };   // seconds

/** Seconds-based tween, clamped and eased: the Remotion twin of M.tween. */
export const tween = (frame: number, fps: number, start: number, dur: number, from: number, to: number, easing = EASE.enter) =>
  interpolate(frame, [start * fps, (start + dur) * fps], [from, to], {
    easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
```

Write the shot plan in seconds and convert once with `Math.round(seconds * fps)` for `durationInFrames`
and `from`. Never scatter raw frame numbers through components.

## 4. Using motion-kit inside Remotion

`motion-kit.js` is plain JavaScript with no DOM requirement for its maths, colour and camera functions.
Copy it into `src/` and load it like this (a default `import M from` comes back `undefined` when the
project's `package.json` has `"type": "module"`):

```ts
import './motion-kit.js';                 // plain script: it registers itself as globalThis.M
const M = (globalThis as any).M;          // works whether the bundler treats the file as ESM or CommonJS

const y = M.tween(t, 0.4, 0.5, 60, 0, M.ease.enter);          // t = frame / fps
const colour = M.mix(C.surface, C.text, M.prog(t, 1.2, 0.2));  // perceptual blend
const s = M.spring(t - 2.0, M.springs.punchy);                 // closed-form spring
```

Use it for what Remotion lacks: OKLab colour mixing (Remotion's `interpolateColors` blends in RGB), the
follow camera, seeded noise, and `M.keys`. Do not call the DOM parts (`M.film`, `M.set`, `M.split`,
`M.audit`) in Remotion.

## 5. Shots and transitions

```tsx
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { wipe } from '@remotion/transitions/wipe';

const f = (s: number, fps: number) => Math.round(s * fps);

export const Film: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: C.ground }}>
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={f(3.3, fps)}><S1Hook /></TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: 'from-left' })} timing={linearTiming({ durationInFrames: f(0.4, fps) })} />
        <TransitionSeries.Sequence durationInFrames={f(5.8, fps)}><S2Proof /></TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: 'from-left' })} timing={linearTiming({ durationInFrames: f(0.4, fps) })} />
        <TransitionSeries.Sequence durationInFrames={f(3.7, fps)}><S3Close /></TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
```

- A transition **overlaps** its two neighbours, so the total length is the sum of the sequences minus
  the transitions. Set the composition's `durationInFrames` to that number exactly.
- Hard cuts only: use `<Series>` with `<Series.Sequence durationInFrames>`.
- Inside a sequence, `useCurrentFrame()` starts at 0. That is your `lt × fps`.
- Built-in presentations are generic (fade, slide, wipe, flip). For a transition that comes from the
  idea (a bar growing into a panel, a morph), build it yourself as a full-frame layer above the series,
  driven by the global frame, and swap shots with `<Sequence from>` at the cover instant.

## 6. Camera

Wrap the world in one transformed div. For keyframed moves use `M.camera.path`; for a follow camera,
simulate once with `useMemo` and sample.

```tsx
const { fps, width, height, durationInFrames } = useVideoConfig();
const frame = useCurrentFrame();
const t = frame / fps;
const view = { width, height };

const cam = useMemo(
  () => M.camera.follow((s: number) => subjectAt(s), {       // subjectAt must be pure
    fps, duration: durationInFrames / fps, view,
    smoothTime: 0.4, lookAhead: 0.18, zoom: 1.3, offset: { x: -150, y: 150 },
    bounds: { x: 0, y: 0, w: 5600, h: 1080 },
  }),
  [fps, width, height, durationInFrames],
);
const shot = cam(t);

return (
  <AbsoluteFill>
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0',
                  transform: M.camera.transform(M.camera.layer(shot, 0.4, { x: 960, y: 540 }), view) }}>
      <Background />
    </div>
    <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0',
                  transform: M.camera.transform(shot, view) }}>
      <World t={t} />
    </div>
    <Overlay />   {/* titles and HUD stay outside the camera */}
  </AbsoluteFill>
);
```

Never smooth a camera with `useRef` state updated per frame: frames render in parallel and out of order.
All the rules in `07-camera.md` apply unchanged.

## 7. Text

```tsx
const words = 'Work that runs itself.'.split(' ');
return (
  <h1 style={{ fontSize: SIZE.display, lineHeight: 1, letterSpacing: '-0.04em', margin: 0 }}>
    {words.map((w, i) => {
      const at = 0.25 + i * DUR.stagger;
      return (
        <span key={i} style={{ display: 'inline-block', marginRight: '0.25em',
          transform: `translateY(${tween(frame, fps, at, DUR.enter, 70, 0)}px)`,
          opacity: tween(frame, fps, at, 0.3, 0, 1) }}>{w}</span>
      );
    })}
  </h1>
);
```

Break lines by hand (one `<div>` per line), size type by the video scale in `05-typography.md`, and use
`@remotion/layout-utils` (`measureText`, `fitText`) when text must fit a box with dynamic content.

## 8. Fonts, assets, audio

- **Fonts:** `@remotion/google-fonts/<Family>` (`loadFont()`) or a local file in `public/` loaded with
  `@remotion/fonts` (`loadFont({ family, url: staticFile('fonts/Brand-Bold.woff2'), weight: '700' })`).
  Remotion waits for these before rendering. Confirm the letterforms in a still anyway.
- **Images / video:** `<Img src={staticFile('img/x.png')} />` and `<OffthreadVideo>` so frames are
  decoded exactly. Not plain `<img>`/`<video>`.
- **Audio:** build the bed with `scripts/audio.mjs mix`, put `mix.wav` in `public/`, add
  `<Audio src={staticFile('mix.wav')} />` once at the top level. Beat times from `audio.mjs beats` go
  into props or a constants file, never computed at render time.

## 9. Motion blur and effects

```tsx
import { CameraMotionBlur } from '@remotion/motion-blur';
<CameraMotionBlur shutterAngle={180} samples={8}><FastShot /></CameraMotionBlur>
```

Wrap only the shots with fast moves (it multiplies render time by `samples`). `<Trail>` from the same
package gives echo trails. Grain: the SVG turbulence layer from `09-effects.md`, with `seed` derived
from `Math.floor(frame / 2)`. The effects budget is the same on every path.

## 10. The review loop

The preflight audit is stage-only, so apply the frame checklist by eye, and still use the scripts that
work on any video.

```bash
npx remotion compositions                                    # ids, sizes, durations
npx remotion still Film review/f-0015.png --frame=15          # stills at chosen frames
npx remotion still Film review/f-0090.png --frame=90
npx remotion still Film review/f-0359.png --frame=359         # last frame = durationInFrames − 1
ffmpeg -y -pattern_type glob -i 'review/f-*.png' -vf "scale=640:-2,tile=3x3:padding=10:margin=10" review/sheet.png

npx remotion render Film out/draft.mp4 --scale=0.5
node <skill>/scripts/render.mjs energy out/draft.mp4          # motion/hold graph works on any MP4
npx remotion render Film out/film.mp4                         # final
node <skill>/scripts/audio.mjs info out/film.mp4              # loudness and peak
```

For a burst around a transition, render consecutive `--frame` values (or `npx remotion render … --frames=88-96
--sequence` for an image sequence) and tile them. Look at every sheet. Two full passes minimum, as in
`15-review-and-delivery.md`.

## 11. Gotchas

- Bare `interpolate` extrapolates past its range and is linear: always clamp, always pass `easing`.
- `spring()` with default config overshoots slightly and takes about a second: set `config` and budget
  its length (`measureSpring({ fps, config })`).
- `useCurrentFrame()` is local inside `<Sequence>`; for global time use the frame from the parent.
- Anything asynchronous (fetching data, loading fonts by hand) needs `delayRender`/`continueRender`.
- Data-driven duration: compute `durationInFrames` in `calculateMetadata`, not by hand.
- Check the licence: Remotion is free for individuals and small teams and needs a company licence above
  a size threshold. Tell the user if the piece is for a company.
