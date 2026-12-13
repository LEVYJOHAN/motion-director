# motion-director

A skill that makes an AI model direct and build motion graphics properly: it asks four quick questions,
writes a direction, plans the shots, shows stills for approval, builds the piece, and checks its own
frames before delivering. It is self-contained: the rules, a small animation toolkit, and the render and
audio scripts are all in this folder.

## Install

Copy the whole `motion-director` folder into the skills folder of the tool you use:

| Tool | Put the folder in |
|---|---|
| Claude Code, all projects | `~/.claude/skills/motion-director/` |
| Claude Code, one project | `<project>/.claude/skills/motion-director/` |
| Claude apps (claude.ai, desktop) | Zip the folder and upload it as a custom skill in the app's skill settings |
| Any other agent or sandbox | Anywhere the model can read; tell it to read `SKILL.md` first |

## Requirements

To plan and write a film: nothing.

To render stills and video on the machine:

- Node.js 22 or newer
- ffmpeg (with ffprobe)
- Any Chromium-family browser: Chrome, Chromium, Edge, Brave, or `npx playwright install chromium`

No `npm install` is needed. Check a machine with:

```bash
node scripts/doctor.mjs
```

## Try it

```bash
node scripts/render.mjs stills assets/example-film.html      # contact sheet + preflight report in ./review
node scripts/render.mjs video  assets/example-film.html --out example.mp4
```

Then ask the model for something like *"make a 15 second reel announcing our new booking feature"*.

## What is inside

```
SKILL.md            the process and the laws (the model reads this first)
references/         15 chapters: direction, pacing, motion, colour, type, composition, camera,
                    transitions, effects, sound, three build paths, specs for other tools, review
assets/             motion-kit.js (animation toolkit), stage.html (blank film), example-film.html
scripts/            doctor.mjs, render.mjs (stills, burst, video, energy, shots), audio.mjs (sfx, mix, beats)
```
