#!/usr/bin/env node
/**
 * audio.mjs - sound for a motion-director film. Needs only Node 18+ and ffmpeg.
 *
 *   node audio.mjs sfx <type> <out.wav> [--dur seconds] [--gain dB]
 *       Synthesise a placeholder sound effect. Types:
 *       whoosh · whoosh-down · hit · boom · tick · pop · riser · shimmer · swell
 *
 *   node audio.mjs mix <cues.json> <out.wav>
 *       Lay music + sound effects on a timeline and master the result.
 *       cues.json:
 *       {
 *         "duration": 12,
 *         "music": { "file": "track.mp3", "gain": -16, "start": 0, "fadeIn": 0.2, "fadeOut": 1.5 },
 *         "cues": [
 *           { "sfx": "whoosh", "at": 2.95, "gain": -10, "dur": 0.45 },
 *           { "file": "my-click.wav", "at": 4.10, "gain": -12 }
 *         ],
 *         "lufs": -14
 *       }
 *       "at" is where the sound STARTS. For a hit that must land on a frame, the peak is at the
 *       start. For a whoosh or riser, the peak is at the END - start it (dur) seconds early.
 *
 *   node audio.mjs beats <track> [--fps 30] [--max 90]
 *       Estimate tempo and beat times of a music track (prints JSON). An estimate: check it by ear.
 *
 *   node audio.mjs info <file>
 *       Duration, loudness (LUFS) and true peak of an audio or video file.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const cmd = argv[0];
const pos = [], opt = {};
for (let i = 1; i < argv.length; i++) {
  if (argv[i].startsWith('--')) {
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) opt[argv[i].slice(2)] = true;
    else { opt[argv[i].slice(2)] = next; i++; }
  } else pos.push(argv[i]);
}
const num = (v, d) => (v === undefined || v === true ? d : Number(v));
function die(msg) { console.error('\n✖ ' + msg + '\n'); process.exit(1); }
function ff(args, label) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.error) die('ffmpeg was not found on PATH. Install it (apt install ffmpeg · brew install ffmpeg · winget install Gyan.FFmpeg).');
  if (r.status !== 0) die((label || 'ffmpeg') + ' failed:\n' + r.stderr.slice(-1500));
  return r;
}

/* ───────────────────────── sound effects ───────────────────────── */
// Each recipe returns ffmpeg args that produce the raw sound; D = duration in seconds.
const SFX = {
  // air movement that RISES in pitch and peaks near the end - for things entering or fast moves
  whoosh: (D = 0.45) => ['-f', 'lavfi', '-i', `anoisesrc=color=pink:duration=${D}:amplitude=1:seed=7:sample_rate=48000`,
    '-filter_complex',
    `[0:a]asplit=2[lo][hi];` +
    `[lo]lowpass=f=900,volume='1-t/${D}':eval=frame[l];` +
    `[hi]highpass=f=1800,lowpass=f=9000,volume='t/${D}':eval=frame[h];` +
    `[l][h]amix=inputs=2:normalize=0,volume='1.6*pow(sin(PI*pow(t/${D},1.6)),2)':eval=frame`],
  // air movement that FALLS in pitch - for things leaving
  'whoosh-down': (D = 0.45) => ['-f', 'lavfi', '-i', `anoisesrc=color=pink:duration=${D}:amplitude=1:seed=11:sample_rate=48000`,
    '-filter_complex',
    `[0:a]asplit=2[lo][hi];` +
    `[lo]lowpass=f=900,volume='t/${D}':eval=frame[l];` +
    `[hi]highpass=f=1800,lowpass=f=9000,volume='1-t/${D}':eval=frame[h];` +
    `[l][h]amix=inputs=2:normalize=0,volume='1.6*pow(sin(PI*pow(t/${D},0.7)),2)':eval=frame`],
  // punchy impact with a click transient - logo lands, hard cuts, key numbers
  hit: (D = 0.7) => ['-f', 'lavfi', '-i',
    `aevalsrc='0.9*sin(2*PI*(52*t+5*(1-exp(-22*t))))*exp(-6*t)+0.45*(random(0)*2-1)*exp(-70*t)':d=${D}:s=48000`,
    '-af', 'lowpass=f=5000'],
  // deep sub drop - the single biggest moment of a piece
  boom: (D = 1.4) => ['-f', 'lavfi', '-i',
    `aevalsrc='0.95*sin(2*PI*(38*t+6.5*(1-exp(-9*t))))*exp(-2.6*t)+0.25*(random(0)*2-1)*exp(-40*t)':d=${D}:s=48000`,
    '-af', 'lowpass=f=2500'],
  // tiny UI click - text units landing, counters, toggles
  tick: (D = 0.06) => ['-f', 'lavfi', '-i', `aevalsrc='0.7*sin(2*PI*2200*t)*exp(-180*t)':d=${D}:s=48000`],
  // rounded upward blip - playful pops, items appearing
  pop: (D = 0.12) => ['-f', 'lavfi', '-i', `aevalsrc='0.8*sin(2*PI*(420*t+2700*t*t))*exp(-38*t)':d=${D}:s=48000`],
  // tension build that ends abruptly - put its END on the reveal
  riser: (D = 1.5) => ['-f', 'lavfi', '-i',
    `aevalsrc='0.35*sin(2*PI*(200*t+${(500 / D).toFixed(3)}*t*t))*pow(t/${D},2)+0.5*(random(0)*2-1)*pow(t/${D},3)':d=${D}:s=48000`,
    '-af', `highpass=f=180,afade=t=out:st=${Math.max(0, D - 0.03).toFixed(3)}:d=0.03`],
  // bright sparkle tail - premium reveals, glints
  shimmer: (D = 1.2) => ['-f', 'lavfi', '-i',
    `aevalsrc='0.22*(sin(2*PI*1760*t)+sin(2*PI*2217*t)+sin(2*PI*2637*t))*exp(-3.5*t)*(0.75+0.25*sin(2*PI*9*t))':d=${D}:s=48000`,
    '-af', 'aecho=0.8:0.7:60:0.3'],
  // soft low chord that breathes in and out - calm pieces, under an end card
  swell: (D = 2.5) => ['-f', 'lavfi', '-i',
    `aevalsrc='0.3*(sin(2*PI*110*t)+0.6*sin(2*PI*165*t)+0.4*sin(2*PI*220*t))*pow(sin(PI*t/${D}),2)':d=${D}:s=48000`,
    '-af', 'lowpass=f=1800']
};

function makeSfx(type, out, dur, gainDb) {
  const recipe = SFX[type];
  if (!recipe) die(`Unknown sfx type "${type}". Available: ${Object.keys(SFX).join(' · ')}`);
  const args = recipe(dur);
  // append stereo + gain to whichever filter flag the recipe used
  const tail = `aformat=sample_fmts=s16:sample_rates=48000:channel_layouts=stereo,volume=${gainDb}dB,alimiter=limit=0.95:level=false`;
  const fi = args.indexOf('-filter_complex'), ai = args.indexOf('-af');
  if (fi !== -1) args[fi + 1] += ',' + tail;
  else if (ai !== -1) args[ai + 1] += ',' + tail;
  else args.push('-af', tail);
  ff([...args, '-ac', '2', '-ar', '48000', out], 'sfx ' + type);
}

/* ───────────────────────────── mix ───────────────────────────── */
function mix(cueFile, out) {
  if (!cueFile || !out) die('Usage: node audio.mjs mix <cues.json> <out.wav>');
  if (!existsSync(cueFile)) die('Cue file not found: ' + cueFile);
  let spec;
  try { spec = JSON.parse(readFileSync(cueFile, 'utf8')); } catch (e) { die('cues.json is not valid JSON: ' + e.message); }
  const D = Number(spec.duration);
  if (!D) die('cues.json needs "duration" (seconds), equal to the film duration.');
  const base = dirname(resolve(cueFile));
  const tmp = mkdtempSync(join(tmpdir(), 'motion-audio-'));
  try {
    const inputs = ['-f', 'lavfi', '-t', String(D), '-i', 'anullsrc=r=48000:cl=stereo'];
    const chains = ['[0:a]aformat=sample_rates=48000:channel_layouts=stereo[a0]'];
    const labels = ['[a0]'];
    let idx = 1;
    if (spec.music && spec.music.file) {
      const m = spec.music, file = resolve(base, m.file);
      if (!existsSync(file)) die('Music file not found: ' + file);
      inputs.push('-ss', String(m.start || 0), '-t', String(D), '-i', file);
      const fi = m.fadeIn === undefined ? 0.2 : m.fadeIn, fo = m.fadeOut === undefined ? 1.5 : m.fadeOut;
      chains.push(`[${idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${m.gain === undefined ? -16 : m.gain}dB,` +
        `afade=t=in:st=0:d=${fi},afade=t=out:st=${Math.max(0, D - fo)}:d=${fo}[a${idx}]`);
      labels.push(`[a${idx}]`); idx++;
    }
    (spec.cues || []).forEach((c, i) => {
      let file;
      if (c.sfx) {
        file = join(tmp, `cue-${i}.wav`);
        makeSfx(c.sfx, file, c.dur, 0);
      } else if (c.file) {
        file = resolve(base, c.file);
        if (!existsSync(file)) die('Cue file not found: ' + file);
      } else die(`Cue ${i} needs "sfx" or "file".`);
      if (c.at === undefined || c.at < 0 || c.at > D) die(`Cue ${i} has "at" outside 0–${D}s.`);
      inputs.push('-i', file);
      const ms = Math.round(c.at * 1000);
      chains.push(`[${idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${c.gain === undefined ? -10 : c.gain}dB,adelay=${ms}:all=1[a${idx}]`);
      labels.push(`[a${idx}]`); idx++;
    });
    const lufs = spec.lufs === undefined ? (spec.music ? -14 : null) : spec.lufs;
    let master = `${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=first,atrim=0:${D}`;
    if (lufs !== null && lufs !== false) master += `,loudnorm=I=${lufs}:TP=-1.5:LRA=11`;
    master += ',alimiter=limit=0.84:level=false,aresample=48000[out]';
    ff([...inputs, '-filter_complex', chains.join(';') + ';' + master, '-map', '[out]', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', out], 'mix');
    console.log(`Mixed ${labels.length - 1} layer(s), ${D}s → ${out}`);
    info(out);
  } finally {
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

/* ──────────────────────────── info ──────────────────────────── */
function info(file) {
  if (!existsSync(file)) die('File not found: ' + file);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 27 });
  if (r.error) die('ffmpeg was not found on PATH.');
  const s = r.stderr;
  const dur = /Duration: ([\d:.]+)/.exec(s);
  const tail = s.slice(s.lastIndexOf('Summary:'));
  const I = /I:\s+(-?[\d.]+) LUFS/.exec(tail), P = /Peak:\s+(-?[\d.]+) dBFS/.exec(tail);
  console.log(`  duration ${dur ? dur[1] : '?'} · integrated loudness ${I ? I[1] : '?'} LUFS · true peak ${P ? P[1] : '?'} dBFS`);
  if (P && parseFloat(P[1]) > -1) console.log('  ! true peak is above -1 dBFS: lower the gains, it may clip after encoding');
}

/* ──────────────────────────── beats ──────────────────────────── */
function beats(track) {
  if (!track || !existsSync(track)) die('Track not found: ' + track);
  const fps = num(opt.fps, 30), maxSec = num(opt.max, 90), SR = 22050, HOP = 256, WIN = 512;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-t', String(maxSec), '-i', track, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'],
    { maxBuffer: 1 << 29 });
  if (r.error) die('ffmpeg was not found on PATH.');
  if (r.status !== 0 || !r.stdout.length) die('ffmpeg could not decode ' + track);
  const pcm = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 2));
  const frames = Math.floor((pcm.length - WIN) / HOP);
  if (frames < 200) die('Track is too short to analyse.');
  const hopSec = HOP / SR;
  // onset strength = positive change in log energy
  const env = new Float64Array(frames);
  let prev = 0;
  for (let f = 0; f < frames; f++) {
    let e = 0;
    const o = f * HOP;
    for (let i = 0; i < WIN; i++) { const v = pcm[o + i] / 32768; e += v * v; }
    const le = Math.log(1 + 1000 * e);
    env[f] = Math.max(0, le - prev);
    prev = le;
  }
  let mean = 0;
  for (let f = 0; f < frames; f++) mean += env[f];
  mean /= frames;
  for (let f = 0; f < frames; f++) env[f] = Math.max(0, env[f] - mean);   // keep only clear onsets
  const at = (x) => { const i = Math.floor(x); if (i < 0 || i + 1 >= frames) return 0; const p = x - i; return env[i] * (1 - p) + env[i + 1] * p; };

  let best = { score: -1, bpm: 120, phase: 0 };
  const scoreOf = (bpm, phase) => {
    const period = 60 / bpm / hopSec;
    let s = 0, n = 0;
    for (let x = phase; x < frames; x += period) { s += Math.max(at(x), at(x - 1), at(x + 1)); n++; }
    return n ? s / n : 0;
  };
  for (let bpm = 60; bpm <= 200; bpm += 0.25) {
    const period = 60 / bpm / hopSec;
    const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.55, 2));
    for (let phase = 0; phase < period; phase += 1) {
      const s = scoreOf(bpm, phase) * (0.35 + 0.65 * prior);
      if (s > best.score) best = { score: s, bpm, phase };
    }
  }
  // refine tempo around the winner
  for (let bpm = best.bpm - 0.3; bpm <= best.bpm + 0.3; bpm += 0.01) {
    const period = 60 / bpm / hopSec;
    for (let phase = Math.max(0, best.phase - 2); phase <= best.phase + 2 && phase < period; phase += 0.25) {
      const prior = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.55, 2));
      const s = scoreOf(bpm, phase) * (0.35 + 0.65 * prior);
      if (s > best.score) best = { score: s, bpm, phase };
    }
  }
  const bpm = Math.round(best.bpm * 100) / 100;
  const beat = 60 / bpm;
  const first = best.phase * hopSec + WIN / SR;   // an onset shows up when it ENTERS the analysis window
  const total = pcm.length / SR;
  const times = [];
  for (let t = first % beat; t < total; t += beat) times.push(Math.round(t * 1000) / 1000);
  console.log(JSON.stringify({
    bpm,
    beatSeconds: Math.round(beat * 10000) / 10000,
    framesPerBeat: Math.round(beat * fps * 100) / 100,
    firstBeat: times[0],
    fps,
    analysedSeconds: Math.round(total * 10) / 10,
    beats: times,
    beatFrames: times.map((t) => Math.round(t * fps)),
    note: 'Estimate from energy onsets. Verify by ear: half/double tempo and off-beat phase are the usual mistakes. Compute each beat as firstBeat + n*beatSeconds, then round to a frame - never add a rounded frame count repeatedly.'
  }, null, 2));
}

/* ──────────────────────────── main ──────────────────────────── */
if (cmd === 'sfx') {
  if (pos.length < 2) die('Usage: node audio.mjs sfx <type> <out.wav> [--dur s] [--gain dB]\nTypes: ' + Object.keys(SFX).join(' · '));
  makeSfx(pos[0], pos[1], opt.dur === undefined ? undefined : Number(opt.dur), num(opt.gain, -3));
  console.log(`sfx ${pos[0]} → ${pos[1]}`);
  info(pos[1]);
} else if (cmd === 'mix') mix(pos[0], pos[1]);
else if (cmd === 'beats') beats(pos[0]);
else if (cmd === 'info') { if (!pos[0]) die('Usage: node audio.mjs info <file>'); info(pos[0]); }
else {
  console.log(`Usage:
  node audio.mjs sfx <type> <out.wav> [--dur s] [--gain dB]     types: ${Object.keys(SFX).join(' · ')}
  node audio.mjs mix <cues.json> <out.wav>
  node audio.mjs beats <track> [--fps 30] [--max 90]
  node audio.mjs info <file>`);
  process.exit(cmd ? 1 : 0);
}
