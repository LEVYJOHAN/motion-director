# 13 - Build path C: interactive web motion

Motion on a web page is not a film. The viewer controls the clock: they scroll, hover, click and leave.
So the rules shift: motion is shorter, it responds instead of performing, and the page must be fully
usable if no animation ever runs. The Direction Card, the motion language and the tells still apply.

## Contents

1. What changes compared with video
2. The motion budget for a page
3. Tokens
4. Load: the first second
5. Scroll: reveals and scroll-linked motion
6. Feedback: hover, press, focus
7. State changes and page transitions
8. Pointer-driven motion
9. Reduced motion (required)
10. Performance
11. Libraries
12. Verifying
13. Checklist

## 1. What changes compared with video

| Video | Web |
|---|---|
| You control time | The user controls time; motion must be interruptible |
| Everything animates in | Content is visible by default; motion is an enhancement |
| Long choreographies | Short moves: most are 150–450ms |
| Seen once | Seen on every visit, every hover: repetition makes anything long annoying |
| Fixed frame | Every viewport from 360px to 2560px, touch and mouse |
| Deterministic frames | Real time is fine: CSS transitions, WAAPI, springs with state are all allowed here |

Durations for interfaces:

| Interaction | Duration | Curve |
|---|---|---|
| Press feedback | 100–160ms | ease-out |
| Hover | 150–200ms | ease-out |
| Menus, tooltips, popovers | 150–250ms | ease-out |
| Dialogs, drawers, accordions | 250–450ms | ease-out (open) · ease-in, ~70% (close) |
| Section reveal on scroll | 500–800ms | ease-out |
| Hero load sequence | ≤ 1200ms total | ease-out, staggered |
| Page transition | 250–500ms | ease-in-out |

Ask how often it will be seen. Once per visit: it may take its time. Dozens of times: fast and small.
Hundreds of times (typing, keyboard navigation): no animation.

## 2. The motion budget for a page

- **One signature moment**, usually in the hero: the thing a visitor would describe later. It is the
  only loud move on the page.
- **Section entrances**, choreographed per section in reading order, each section in the manner its
  content suggests (see the entrance vocabulary in `03-motion-craft.md`). Not one preset on every block.
- **Feedback under the hand**: every interactive element answers hover, press and focus.
- **At most one continuously moving thing** in view at a time (a loop, a marquee, an ambient background),
  and it pauses when off-screen.

A page with no motion reads as a mock-up; a page where everything fades up identically reads as
generated. The target is between: few moves, each chosen.

## 3. Tokens

```css
:root {
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);       /* arrivals, reveals */
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);        /* departures */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);   /* things that travel while visible */
  --t-press: 140ms;
  --t-hover: 180ms;
  --t-ui: 260ms;
  --t-reveal: 700ms;
  --stagger: 70ms;
  --rise: 24px;                                    /* travel of a reveal */
}
```

Name the properties you animate: `transition: transform var(--t-hover) var(--ease-out)`. Never
`transition: all` (it animates things you did not intend, including layout).

## 4. Load: the first second

- Content must be readable and usable at once. Never hold the page hostage to an intro, a preloader
  animation, or a logo sting.
- The hero's parts arrive in reading order: headline, supporting line, action, picture. Stagger 60–90ms,
  whole sequence ≤ 1.2s, headline moving within 100ms of first paint.
- Use CSS animations for load (they start before scripts finish):

```css
@media (prefers-reduced-motion: no-preference) {
  .hero > * { animation: rise var(--t-reveal) var(--ease-out) both; }
  .hero > :nth-child(2) { animation-delay: calc(var(--stagger) * 1); }
  .hero > :nth-child(3) { animation-delay: calc(var(--stagger) * 2); }
  @keyframes rise { from { opacity: 0; transform: translateY(var(--rise)); } }
}
```

- The signature moment can be richer: a headline rising line by line from a mask, a picture opening
  like a shutter, a shape that draws itself. Build it once, well.
- Do not animate the largest text block in a way that delays its paint; it is the page's largest
  contentful element and slow paint hurts both users and ranking.

## 5. Scroll: reveals and scroll-linked motion

**Reveal on entering the viewport** - the common case. Progressive enhancement: content is visible
unless script has opted it into a hidden start state.

```html
<script>document.documentElement.classList.add('js');</script>   <!-- in <head> -->
```
```css
@media (prefers-reduced-motion: no-preference) {
  .js [data-reveal] { opacity: 0; transform: translateY(var(--rise)); }
  .js [data-reveal].in { opacity: 1; transform: none;
    transition: opacity var(--t-reveal) var(--ease-out), transform var(--t-reveal) var(--ease-out);
    transition-delay: calc(var(--i, 0) * var(--stagger)); }
}
```
```js
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
document.querySelectorAll('[data-reveal]').forEach((el, i) => io.observe(el));
```

- Reveal **once**. Do not replay when scrolling back up.
- Set `--i` per child inside a group for the stagger; cap groups at about 6 staggered items.
- Travel 16–32px. Bigger travel on scroll reveals looks like the page is assembling itself.
- Never leave content hidden if the script fails: the `.js` class gate above guarantees that.

**Scroll-linked motion** - progress tied to the scroll position (a picture that scales as it passes, a
progress bar, a horizontal track). Use native scroll-driven animations where supported and fall back to
the static layout elsewhere:

```css
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .hero-img { animation: settle linear both; animation-timeline: view(); animation-range: entry 0% cover 45%; }
    @keyframes settle { from { transform: scale(1.12); } to { transform: scale(1); } }
  }
}
```

- Scroll-linked moves are small (a few percent of scale, tens of pixels) and `linear` in the keyframes,
  because the scroll itself supplies the easing.
- **Never hijack scrolling**: no forced smooth-scroll libraries that change scroll speed, no
  scroll-snapping full-screen "slides" unless the brief is explicitly a slide experience, no pinned
  sections longer than about two viewport heights.
- Parallax: at most two layers, differences of 5–15% of scroll speed, images only, never text.

## 6. Feedback: hover, press, focus

Every interactive element answers within 100ms.

```css
.btn { transition: transform var(--t-press) var(--ease-out), background-color var(--t-hover) var(--ease-out); }
@media (hover: hover) { .btn:hover { background-color: var(--accent-hover); } }
.btn:active { transform: scale(0.97); }
.btn:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
```

- Gate hover styles behind `@media (hover: hover)` so they do not stick on touch screens.
- Press: scale 0.96–0.98 or a 1–2px drop. Release returns with the same curve.
- Cards and pictures: a small lift (2–6px), a picture scaling 1.02–1.04 inside a fixed mask, or a tone
  step. One response per element, not lift + glow + border + tilt.
- Links: an underline that draws from the left (`background-size` or `scaleX` on a pseudo-element),
  150–200ms.
- Menus and popovers open **from their trigger** (`transform-origin` at the trigger), scale 0.96 → 1 +
  fade, 150–250ms; close faster.
- Focus must always be visible and never animated away.

## 7. State changes and page transitions

- Elements that change position because of a state change (reorder, expand, filter) should travel to
  the new place, not teleport: measure before and after and animate the difference with a transform
  (the FLIP pattern), or use the View Transitions API.
- Same-document view transitions, with a fallback:

```js
function go(update) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
  document.startViewTransition(update);
}
```
```css
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 320ms; animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1); }
.card.is-active { view-transition-name: hero-card; }       /* this element morphs between states */
```

- Accordions and height changes: animate `grid-template-rows: 0fr → 1fr` on a wrapper, or
  `interpolate-size`/`height: auto` where supported; never animate `max-height` to a guess.
- Numbers changing: cross-fade or roll the digits, tabular figures, ≤ 400ms.
- Loading: skeletons that fade to content, no spinners for waits under ~400ms.

## 8. Pointer-driven motion

For a hero object that tilts or a layer that drifts with the cursor:

```js
let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
function tick() {
  x += (tx - x) * 0.08; y += (ty - y) * 0.08;                    // damped follow
  el.style.transform = `translate3d(${x * 24}px, ${y * 16}px, 0)`;
  raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
}
```

- Small ranges: ≤ 24px of travel, ≤ 6° of tilt. It is a response, not a ride.
- Mouse only (`@media (hover: hover) and (pointer: fine)`); on touch, leave the element still.
- Stop the loop when it has settled, and when the element is off-screen.
- Custom cursors, magnetic buttons and cursor trails are tells unless the brief asks for them.

## 9. Reduced motion (required)

Some people get ill from motion. Honour `prefers-reduced-motion: reduce` on every page:

- Wrap decorative and large motion in `@media (prefers-reduced-motion: no-preference)` (as above), so
  the reduced experience is the default static page.
- Keep what helps understanding, as a fade: opacity changes ≤ 200ms, colour feedback, focus rings.
- Remove: parallax, scroll-linked transforms, large travel, zooms, auto-playing loops, background video.
- In script: `const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;` and skip the setup.
- Any loop longer than 5 seconds that starts automatically needs a visible pause control.

## 10. Performance

- Animate only `transform` and `opacity` (and `clip-path`/`filter` sparingly). Animating `width`,
  `height`, `top`, `left`, `margin`, or `box-shadow` forces layout or paint every frame.
- Budget 60fps: nothing in an animation frame takes more than a few milliseconds. No layout reads
  (`getBoundingClientRect`, `offsetHeight`) inside scroll or pointer handlers; measure once.
- `will-change: transform` only on elements about to animate, removed afterwards. Not on everything.
- Scroll and pointer listeners are `passive`; prefer IntersectionObserver and CSS scroll timelines to
  scroll events.
- Pause off-screen work: `IntersectionObserver` to stop loops and canvases; `visibilitychange` to stop
  when the tab is hidden.
- Large blurs, backdrop filters and many simultaneous animated elements are the usual causes of jank on
  phones. Test at a mobile viewport.
- Ship no animation library the page does not need. CSS and the Web Animations API cover most cases.

## 11. Libraries

Use what the project already has. Do not add a dependency for a fade.

| Need | Reach for |
|---|---|
| Hover, press, simple reveals, load sequences | CSS transitions and animations |
| Scripted sequences, dynamic values, interruptible moves | Web Animations API: `el.animate(keyframes, { duration, easing, fill: 'both' })` |
| Scroll-linked | CSS `animation-timeline` with `@supports`; IntersectionObserver for reveals |
| Layout changes, shared elements | View Transitions API; FLIP by hand |
| Complex timelines, SVG morphing, pinned scroll scenes | A timeline library (for example GSAP with ScrollTrigger) if the project uses one or the piece truly needs it |
| React component state animation | The project's existing motion library, with the same tokens |
| Canvas / WebGL scenes | Only when the signature moment is genuinely 3D or generative |

Whatever the tool, feed it the same tokens (curves, durations, stagger) from the Direction Card.

## 12. Verifying

```bash
S=<path-to-skill>/scripts
node $S/render.mjs shots http://localhost:3000 --viewport 1440x900 --scroll 0,700,1400,2100 --wait 900
node $S/render.mjs shots http://localhost:3000 --mobile --scroll 0,600,1200
node $S/render.mjs shots http://localhost:3000 --reduced-motion --scroll 0,700,1400
```

`shots` screenshots the page at scroll positions (after `--wait` ms so reveals finish), reports
horizontal overflow and page errors, and can emulate a phone and reduced motion. Look at every shot:

- Is every section's content visible after its reveal? (Hidden content = a broken reveal.)
- With `--reduced-motion`, is the page complete and static?
- On mobile, does anything overflow, overlap, or sit under the fold oddly?

If you have a browser tool that can interact, also hover and tab through the page, and scroll quickly up
and down to catch reveals that break when interrupted. State in the report what was and was not exercised.

## 13. Checklist

- [ ] The page is complete and usable with JavaScript off and with reduced motion on.
- [ ] One signature moment; section entrances vary in manner; nothing replays on scroll-up.
- [ ] Hero sequence ≤ 1.2s; headline moves within 100ms; nothing blocks reading.
- [ ] Every interactive element has hover (mouse only), press and visible focus states.
- [ ] No scroll hijacking; parallax ≤ 2 layers and never on text.
- [ ] Only transform/opacity animated; no `transition: all`; loops pause off-screen.
- [ ] Verified at desktop and mobile viewports and with reduced motion.
