# 10 - Sound

Sound is half of how motion feels. The same animation with a well-placed tick and whoosh looks more
expensive, faster and more physical. Most generated motion ships silent because nobody planned for
sound; plan it in the Direction Card, even if the plan is "silent".

## Contents

1. Decide the sound plan first
2. Music: rights, choosing, cutting
3. The SFX vocabulary
4. Sync rules
5. The cue sheet and the mix
6. Levels and loudness
7. Designing for sound-off
8. Voice-over
9. Checklist

## 1. Decide the sound plan first

| Plan | When | What you deliver |
|---|---|---|
| **Silent** | loops, backgrounds, website motion, GIFs, or the user said so | video without an audio track |
| **SFX only** | no licensed music is available (the usual case) | a designed SFX bed, mixed and muxed |
| **User's track + SFX** | the user supplied music they have rights to | picture cut to the track + SFX, mixed |
| **Voice-over + light SFX** | explainers with narration | VO on top, SFX quiet, music (if any) ducked under |

Say the plan in the Direction Card, and say in the delivery report what was synthesised.

## 2. Music: rights, choosing, cutting

- **Never add music the user has not supplied or licensed.** No "placeholder" commercial tracks, no
  downloading songs. If the piece needs music and there is none, ask for a track, and meanwhile build
  to an internal pulse (a frame grid) and deliver SFX-only. The user can lay music under it later.
- When a track is supplied: analyse it first (`audio.mjs beats track.mp3`), find its sections (intro,
  build, drop, outro) by listening notes from the user or by its loudness changes (`audio.mjs info` on
  slices), and fit the shot plan to it. The reveal goes on the drop.
- Use the part of the track that fits the runtime: `music.start` in the cue sheet picks the offset.
  Start on a downbeat; end with a fade of 1–2s or, better, on a natural ending.
- Music under voice sits 12–18 dB below the voice.

## 3. The SFX vocabulary

`audio.mjs sfx <type> out.wav` synthesises these with ffmpeg. They are plain and functional: good enough
to make motion feel physical, and easy for the user to replace with library sounds later.

| Type | Sounds like | Use on | Default length |
|---|---|---|---|
| `whoosh` | air rising in pitch, peaks at the **end** | things entering, fast moves, wipes | 0.45s |
| `whoosh-down` | air falling in pitch | things leaving | 0.45s |
| `tick` | tiny click | words/items landing, counters, UI taps | 0.06s |
| `pop` | rounded upward blip | playful appearances | 0.12s |
| `hit` | punchy thud with a click | logo lands, hard cuts, key numbers | 0.7s |
| `boom` | deep sub drop | the single biggest moment | 1.4s |
| `riser` | building noise + rising tone, ends abruptly | the 1–2s before a reveal | 1.5s |
| `shimmer` | bright sparkle tail | premium reveals, glints, light sweeps | 1.2s |
| `swell` | soft low chord breathing in and out | calm openings, under an end card | 2.5s |

How much, by Feel:

| Feel | Palette of sounds | Density |
|---|---|---|
| Premium | swell, shimmer, soft tick | sparse: 3–6 cues in 15s |
| Clean | tick, short whoosh, one hit | moderate: on landings and transitions |
| Playful | pop, light whoosh, tick | frequent: most landings |
| Bold | hit, boom, riser, whoosh | dense: every cut and every hit |

Rules of taste:

- One sound per visual event. Do not stack three sounds on one landing (a riser *into* a hit is one
  designed event, not three).
- Repeated events get the same sound, quieter each time or slightly varied in gain (±2 dB), never a
  different sound each time.
- The biggest sound happens once, at the payoff. Everything else is smaller.
- Not everything needs a sound. Ambient motion, secondary motion and slow camera moves are silent.

## 4. Sync rules

Sound placed two frames late makes the picture look sluggish. Be exact.

| Sound | What aligns with the visual |
|---|---|
| `hit`, `boom`, `tick`, `pop` | Their **start** = the landing frame (the frame the move ends) |
| `whoosh`, `whoosh-down` | Their **peak** (near the end) = the fastest moment of the move. Start = move start |
| `riser` | Its **end** = the reveal frame. `at = reveal − dur` |
| `shimmer` | Start = the landing or the start of the light sweep |
| `swell` | Centre it on the hold it supports |

- In the cue sheet, `at` is always where the sound **starts**. For a 0.3s whoosh under a wipe that
  covers the frame at 3.10s: `at = 2.82, dur = 0.3`.
- Convert landings to seconds from frames: `at = frame / fps`. Keep three decimals.
- Sound may lead the picture by up to 1 frame; it must never trail it.
- A hard cut usually wants either a `hit`/`tick` exactly on the cut frame or nothing at all.
- Leave the last 0.3s of the film silent or fading: no sound is cut off by the end.

## 5. The cue sheet and the mix

Write a `cues.json` next to the film. Derive every `at` from the shot plan's landing times.

```json
{
  "duration": 12,
  "music": { "file": "track.mp3", "gain": -16, "start": 0, "fadeIn": 0.2, "fadeOut": 1.5 },
  "cues": [
    { "sfx": "tick",   "at": 0.80, "gain": -14 },
    { "sfx": "whoosh", "at": 2.76, "gain": -10, "dur": 0.34 },
    { "sfx": "tick",   "at": 3.55, "gain": -12 },
    { "sfx": "hit",    "at": 8.90, "gain": -8 },
    { "file": "sounds/my-logo-chime.wav", "at": 9.10, "gain": -12 }
  ],
  "lufs": -14
}
```

```bash
node scripts/audio.mjs mix cues.json mix.wav          # builds and masters the bed; prints loudness and peak
node scripts/render.mjs video film.html --out film.mp4 --audio mix.wav
```

- Omit `"music"` for an SFX-only bed. Then no loudness normalisation is applied (sparse SFX would be
  pumped up); set levels with the gains.
- `"sfx"` synthesises on the fly; `"file"` uses your own sound (paths are relative to `cues.json`).
- In the stage, set `audio: 'mix.wav'` in `M.film({...})` to hear it in the browser preview.
- Keep cue times in one place. If the shot plan moves, regenerate the mix.

## 6. Levels and loudness

Starting gains (dB) inside the mix, then adjust by ear or by the meter:

| Layer | Gain |
|---|---|
| Voice-over | −6 to −3 |
| Music alone | −16 to −12 |
| Music under voice | −24 to −20 |
| Main hit / boom | −8 to −6 |
| Whooshes | −12 to −9 |
| Ticks, pops | −16 to −12 |
| Swells, shimmer | −18 to −14 |

Targets for the finished file (`audio.mjs info film.mp4` prints them):

| Destination | Integrated loudness | True peak |
|---|---|---|
| Social, web, YouTube | about −14 LUFS | ≤ −1 dBFS |
| Broadcast (EU / US) | −23 / −24 LUFS | ≤ −2 dBFS |
| SFX-only bed | not normalised; hits peak around −6 to −3 dBFS | ≤ −1 dBFS |

If `info` warns that the peak is above −1 dBFS, lower the loudest gains by 2–3 dB and remix.

You cannot hear the result. Say so in the delivery report: the mix is built to measured levels and
frame-accurate cue times, and should be listened to once by a person.

## 7. Designing for sound-off

Most social video starts muted. The piece must work silent:

- Every key message is on screen as text; nothing is carried by sound alone.
- Rhythm is visible: cuts and landings fall on a regular grid even without the track.
- Impacts read visually (a scale punch, a flash, a shake), not only as a boom.
- With voice-over, add captions (`05-typography.md`).

## 8. Voice-over

- The recording is the master clock: time the picture to it, not the other way round (see
  `02-structure-and-pacing.md`).
- Visuals land 2–4 frames before the word they illustrate.
- Keep SFX out of the 1–4 kHz range's way by keeping them quiet under speech (−16 dB or lower) and
  placing the louder ones in pauses.
- Do not generate a synthetic voice unless the user asks for it and has a tool for it. Without a
  recording, deliver with captions/on-screen text and note that the timing is to script.

## 9. Checklist

- [ ] The sound plan is stated in the Direction Card.
- [ ] No unlicensed music. Synthesised SFX are disclosed in the report.
- [ ] Every cue's `at` derives from a landing or transition time in the shot plan.
- [ ] Hits start on the landing frame; whooshes and risers end on it.
- [ ] One sound per event; one biggest sound in the film.
- [ ] Loudness and true peak measured and within target.
- [ ] The film works with the sound off.
- [ ] The report says the mix was not auditioned by ear.
