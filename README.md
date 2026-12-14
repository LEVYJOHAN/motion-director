<p align="center">
  <img src=".claude-plugin/icon.png" width="128" height="128" alt="Motion Director, AI motion graphics skill icon">
</p>

# Motion Director: AI motion graphics skill for Claude Code

**Make motion graphics videos with Claude Code, Codex, Cursor and other AI coding agents.** Describe a video in one sentence. The agent directs it, builds it, renders it to MP4 and checks its own frames before it hands the file over. Free, open source, renders on your own machine, no API keys.

Promo and launch videos, Instagram Reels, TikTok and YouTube Shorts, explainers, product demos, logo animations, title sequences, kinetic typography, lower thirds, animated charts, looping backgrounds and animated website sections (hero intros, scroll, hover and page transitions).

**Without the skill**

![AI motion graphics made by Claude Haiku without the skill: neon panels, tiny labels, busy particle field](demo/without-skill.gif)

**With Motion Director**

![AI motion graphics made by Claude Haiku with the Motion Director skill: big kinetic type, a camera moving through layered 3D planes, one amber accent](demo/with-skill.gif)

Same prompt, same model (Claude Haiku 5.5): a 10 second teaser for this tool, "fast paced and dynamic, constant motion, quick cuts, a camera that travels through layered, multi-dimensional 3D space". Two runs each, the better run of each shown. Without the skill: a busy field of floating cards, particles and small labels, the stock look of generated motion. With it: every step gets its own 3D composition (a timeline floor, a wave of keyframes, a tunnel of frames, a grid of checks), one accent colour, and type big enough to read at speed. The skill run got one hand fix after it finished: a larger end card and closing line. Full videos: [without](demo/without-skill.mp4) and [with](demo/with-skill.mp4).

## Why generated motion usually looks cheap

Not because the code is wrong. Because nobody directed it. The build starts before a single decision is made, every element gets the same fade-and-slide, nothing holds still long enough to read, the type is web-sized, the palette is the default one, and nobody looks at a frame before calling it done.

Motion Director fixes that with a fixed process, rules that come with numbers, and tools that let the agent see its own work:

| Step | What the agent does |
|---|---|
| 1. Intake | Asks four quick questions (type, pace, feel, format) or takes sensible defaults |
| 2. Direction card | Commits to one idea, a palette with roles, type sizes, easing curves, one transition family, camera and sound |
| 3. Shot plan | A timed table of shots where the seconds add up exactly |
| 4. Style frames | Renders real stills and reviews them before animating anything |
| 5. Build | Writes the film as code, where every frame is a pure function of time |
| 6. Review loop | Contact sheet, preflight audit, frame bursts around cuts, and a motion energy graph, then fixes |
| 7. Deliver | Final MP4 plus a short report of what was checked and what was not |

The rules cover easing and timing, holds and reading time, type sizes for video, safe areas for 9:16, 16:9, 1:1 and 4:5, colour roles and contrast, camera moves, transitions, effects and sound sync. There is also a list of the tells that make motion look AI-made, so the agent avoids them.

## Works with small models

The rules are written as numbers and checklists, not taste, so smaller and cheaper models can follow them. The demo above and our own tests were made with **Claude Haiku 5.5**.

Tip: the skill keeps things clean by default. If you want a busier, richer piece, say so in the prompt, for example "more elements on screen, depth and 3D".

## Install

**Claude Code plugin**

```
/plugin marketplace add LEVYJOHAN/motion-director
/plugin install motion-director@motion-director
```

**Skills CLI** (Claude Code, Codex, Cursor, OpenCode and other agents it supports)

```bash
npx skills add LEVYJOHAN/motion-director
```

**Install script** (macOS and Linux)

```bash
git clone https://github.com/LEVYJOHAN/motion-director.git
cd motion-director && ./install.sh
```

**Claude apps (claude.ai, desktop):** download `motion-director.zip` from [Releases](https://github.com/LEVYJOHAN/motion-director/releases) and upload it as a custom skill in the app's skill settings.

**Any other agent:** copy `skills/motion-director/` somewhere the model can read and tell it to read `SKILL.md` first.

## Requirements

Planning and writing a film needs nothing. Rendering on your machine needs:

- Node.js 22 or newer
- ffmpeg (with ffprobe)
- Any Chromium-family browser: Chrome, Chromium, Edge, Brave, or `npx playwright install chromium`

No `npm install`. Check a machine with:

```bash
node skills/motion-director/scripts/doctor.mjs
```

## Try it

Ask your agent things like:

- "Make a 15 second vertical reel announcing our new booking feature."
- "Animate our logo into a 5 second sting."
- "A 30 second explainer of how our app works, wide format."
- "Add a scroll animation to the hero section of this page."
- "This animation feels stiff and cheap. Fix it."

Or render the bundled example yourself:

```bash
cd skills/motion-director
node scripts/render.mjs stills assets/example-film.html            # contact sheet + preflight report
node scripts/render.mjs video  assets/example-film.html --out example.mp4
```

## Four build paths

| Path | Use it when |
|---|---|
| **Stage** (default) | Any video. One HTML file plus the bundled `motion-kit.js`, rendered frame by frame to MP4 |
| **Remotion** | Your project already uses Remotion, or you need data-driven or batch renders in React |
| **Web** | The motion lives on a web page: load, scroll, hover and page transitions, with reduced-motion support |
| **Spec** | Someone else builds it in After Effects, Blender, Rive, Lottie or an AI video model |

## What is inside

```
skills/motion-director/
  SKILL.md        the process and the laws (the agent reads this first)
  references/     15 chapters: direction, pacing, motion craft, colour, typography,
                  composition, camera, transitions, effects, sound, the build paths,
                  specs for other tools, review and delivery
  assets/         motion-kit.js (deterministic easing, springs, camera, OKLab colour,
                  text splitting, preflight), stage.html, example-film.html
  scripts/        doctor.mjs (environment check)
                  render.mjs (stills, burst, video, energy graph, web screenshots)
                  audio.mjs (synthesised SFX, mixing, beat detection, loudness)
```

The agent only reads the chapters a job needs, so a typical video costs far less context than the whole folder.

## FAQ

**How do I make motion graphics with Claude Code?**
Install the skill, then ask for a video in plain words, for example "make a 10 second launch video for my app". Claude Code picks the skill up on its own, plans the piece, writes it as HTML and renders it to MP4 with the bundled scripts.

**Is this text to video?**
Yes, but not a diffusion model. The video is written as code (HTML, CSS, canvas or WebGL, or Remotion) and rendered frame by frame, so text stays sharp, timing is exact and every change is an edit, not a reroll.

**Do I need After Effects?**
No. Everything renders with Chrome and ffmpeg. If you do want to build it in After Effects, Blender, Rive or Lottie, the skill can write a full spec for that instead.

**Does it work with Codex, Cursor, Gemini CLI or other agents?**
Yes. Install it with `npx skills add LEVYJOHAN/motion-director`, or point any agent at `SKILL.md`. The scripts are plain Node.js.

**Which model do I need?**
Any capable model. The demo was made with Claude Haiku 5.5, the smallest current Claude model.

**How is this different from the Remotion skill?**
Remotion is one way to build. Motion Director covers the direction around the build: the idea, the shot plan, pacing, easing, colour, type sizes for video and a review loop. It can build with Remotion when your project uses it.

**Is it free?**
Yes. MIT licensed, and nothing calls a paid service.

## License

MIT
