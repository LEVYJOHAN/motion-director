#!/usr/bin/env node
/**
 * render.mjs - look at and render a motion-director film. Zero npm dependencies.
 *
 * Needs: Node 22+, ffmpeg on PATH, and any Chromium-family browser
 * (Chrome, Chromium, Edge, Brave, or a Playwright/Puppeteer download).
 * Run `node doctor.mjs` if anything is missing.
 *
 *   node render.mjs stills <film.html> [--count 9 | --at 0,1.5,3] [--out review] [--guides]
 *       Full-size stills + a labelled contact sheet (sheet.png) + a preflight report.
 *
 *   node render.mjs burst  <film.html> --at 2.4 [--frames 8] [--step 1] [--out review]
 *       Consecutive frames around one moment, tiled. Use it to inspect a transition or an entrance.
 *
 *   node render.mjs video  <film.html> [--out out.mp4] [--from 0 --to 5] [--scale 1]
 *                          [--blur 8 --shutter 180] [--audio mix.wav] [--crf 16] [--gif]
 *       Frame-exact MP4 (H.264, yuv420p, Rec.709 tagged, faststart).
 *
 *   node render.mjs energy <video.mp4> [--bucket 0.5]
 *       Motion-over-time graph of a rendered video: finds missing holds and dead stretches.
 *
 *   node render.mjs shots  <url-or-file> [--viewport 1440x900] [--scroll 0,800,1600]
 *                          [--wait 800] [--mobile] [--reduced-motion] [--out review]
 *       Screenshots of an ordinary web page at scroll positions (for website motion work).
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/* ───────────────────────────── args ───────────────────────────── */

const argv = process.argv.slice(2);
const mode = argv[0];
const input = argv[1];
const opt = {};
for (let i = 2; i < argv.length; i++) {
  if (!argv[i].startsWith('--')) continue;
  const key = argv[i].slice(2);
  const next = argv[i + 1];
  if (next === undefined || next.startsWith('--')) opt[key] = true;
  else { opt[key] = next; i++; }
}
const num = (v, d) => (v === undefined || v === true ? d : Number(v));
const list = (v) => String(v).split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n));

function die(msg) { console.error('\n✖ ' + msg + '\n'); process.exit(1); }
function usage() {
  console.log(`Usage:
  node render.mjs stills <film.html> [--count 9 | --at 0,1.5,3] [--out dir] [--guides]
  node render.mjs burst  <film.html> --at 2.4 [--frames 8] [--step 1] [--out dir]
  node render.mjs video  <film.html> [--out out.mp4] [--from s] [--to s] [--scale 1] [--blur 8] [--shutter 180] [--audio file] [--crf 16] [--gif]
  node render.mjs energy <video.mp4> [--bucket 0.5]
  node render.mjs shots  <url-or-file> [--viewport 1440x900] [--scroll 0,800] [--wait 800] [--mobile] [--reduced-motion] [--out dir]`);
  process.exit(mode ? 1 : 0);
}
if (!mode || !input || !['stills', 'burst', 'video', 'energy', 'shots'].includes(mode)) usage();

/* ─────────────────────────── ffmpeg ─────────────────────────── */

function needFfmpeg() {
  const r = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) {
    die('ffmpeg was not found on PATH.\n  Linux:   sudo apt install ffmpeg   (or your distro equivalent)\n  macOS:   brew install ffmpeg\n  Windows: winget install Gyan.FFmpeg');
  }
}

/* ─────────────────────── find a browser ─────────────────────── */

function findBrowser() {
  const envs = [process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH, process.env.MOTION_BROWSER];
  for (const e of envs) if (e && existsSync(e)) return e;
  const home = homedir();
  const os = platform();
  const found = [];
  const add = (p) => { if (p && existsSync(p)) found.push(p); };
  const newest = (dir, sub) => {
    if (!existsSync(dir)) return;
    for (const d of readdirSync(dir).sort().reverse()) for (const s of sub) add(join(dir, d, s));
  };

  if (os === 'linux') {
    for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']) {
      const r = spawnSync('which', [n], { encoding: 'utf8' });
      if (r.status === 0 && r.stdout.trim()) add(r.stdout.trim());
    }
    const pw = join(process.env.PLAYWRIGHT_BROWSERS_PATH || join(home, '.cache', 'ms-playwright'));
    newest(pw, ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux/headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell']);
    const pp = join(home, '.cache', 'puppeteer', 'chrome');
    newest(pp, ['chrome-linux64/chrome', 'chrome-linux/chrome']);
  } else if (os === 'darwin') {
    for (const a of ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser']) {
      add(`/Applications/${a}.app/Contents/MacOS/${a}`);
      add(join(home, `Applications/${a}.app/Contents/MacOS/${a}`));
    }
    const pw = process.env.PLAYWRIGHT_BROWSERS_PATH || join(home, 'Library', 'Caches', 'ms-playwright');
    newest(pw, [
      'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
      'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      'chrome-mac/headless_shell'
    ]);
  } else if (os === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    for (const r of roots) {
      add(join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      add(join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
      add(join(r, 'Chromium', 'Application', 'chrome.exe'));
      add(join(r, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'));
    }
    const pw = process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.LOCALAPPDATA || home, 'ms-playwright');
    newest(pw, ['chrome-win/chrome.exe', 'chrome-win64/chrome.exe', 'chrome-win/headless_shell.exe']);
  }
  return found[0] || null;
}

/* ───────────────── minimal DevTools-protocol client ───────────────── */

class Browser {
  static async launch() {
    if (typeof WebSocket === 'undefined') {
      die('This script needs Node 22 or newer (built-in WebSocket). You have ' + process.version + '.');
    }
    const exe = findBrowser();
    if (!exe) {
      die('No Chromium-family browser found.\n  Easiest fix (any OS):  npx playwright install chromium\n  Or install Chrome / Chromium / Edge, or set CHROME_PATH=/path/to/browser');
    }
    const isRoot = typeof process.getuid === 'function' && process.getuid() === 0;
    let sandboxOff = isRoot || process.env.MOTION_NO_SANDBOX === '1';
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await Browser.start(exe, sandboxOff);
      } catch (err) {
        if (attempt === 0 && !sandboxOff) {
          console.error('  (browser failed to start, retrying with --no-sandbox - normal inside containers)');
          sandboxOff = true;
          continue;
        }
        die('Could not start the browser at ' + exe + '\n  ' + err.message);
      }
    }
  }

  static start(exe, sandboxOff) {
    return new Promise((ok, fail) => {
      const profile = mkdtempSync(join(tmpdir(), 'motion-director-'));
      const args = [
        /headless[_-]shell/i.test(exe) ? '--headless' : '--headless=new',
        '--remote-debugging-port=0',
        '--user-data-dir=' + profile,
        '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
        '--force-color-profile=srgb', '--force-device-scale-factor=1',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows', '--allow-file-access-from-files',
        '--autoplay-policy=no-user-gesture-required', '--disable-extensions',
        '--font-render-hinting=none', '--window-size=1280,720'
      ];
      if (sandboxOff) args.push('--no-sandbox', '--disable-setuid-sandbox');
      args.push('about:blank');
      const proc = spawn(exe, args, { stdio: ['ignore', 'ignore', 'pipe'] });
      let buf = '';
      let settled = false;
      const timer = setTimeout(() => { if (!settled) { settled = true; proc.kill(); fail(new Error('timed out waiting for DevTools')); } }, 30000);
      proc.stderr.on('data', (d) => {
        buf += d.toString();
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
        if (m && !settled) {
          settled = true;
          clearTimeout(timer);
          const ws = new WebSocket(m[1]);
          const b = new Browser(proc, ws, profile);
          ws.addEventListener('open', () => ok(b));
          ws.addEventListener('error', () => fail(new Error('DevTools socket error')));
        }
      });
      proc.on('error', (e) => { if (!settled) { settled = true; clearTimeout(timer); fail(e); } });
      proc.on('exit', (code) => {
        if (!settled) { settled = true; clearTimeout(timer); fail(new Error('browser exited (code ' + code + '): ' + buf.slice(-400))); }
      });
    });
  }

  constructor(proc, ws, profile) {
    this.proc = proc; this.ws = ws; this.profile = profile;
    this.id = 0; this.pending = new Map(); this.listeners = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) fail(new Error(msg.error.message)); else ok(msg.result);
      } else if (msg.method) {
        for (const l of this.listeners.slice()) l(msg);
      }
    });
  }
  send(method, params = {}, sessionId) {
    return new Promise((ok, fail) => {
      const id = ++this.id;
      this.pending.set(id, { ok, fail });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  waitEvent(method, sessionId, ms = 30000) {
    return new Promise((ok, fail) => {
      const timer = setTimeout(() => { off(); fail(new Error('timeout waiting for ' + method)); }, ms);
      const fn = (msg) => { if (msg.method === method && (!sessionId || msg.sessionId === sessionId)) { off(); ok(msg.params); } };
      const off = () => { clearTimeout(timer); this.listeners = this.listeners.filter((l) => l !== fn); };
      this.listeners.push(fn);
    });
  }
  async page({ width, height, scale = 1, mobile = false, reducedMotion = false }) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => this.send(m, p, sessionId);
    await s('Page.enable');
    await s('Runtime.enable');
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile });
    if (reducedMotion) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const errors = [];
    this.listeners.push((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        errors.push((d.exception && d.exception.description) || d.text);
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        errors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
      }
    });
    return {
      errors,
      goto: async (url) => {
        const loaded = this.waitEvent('Page.loadEventFired', sessionId, 60000);
        const r = await s('Page.navigate', { url });
        if (r.errorText) throw new Error('could not open ' + url + ': ' + r.errorText);
        await loaded;
      },
      eval: async (expression) => {
        const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) {
          throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
        }
        return r.result.value;
      },
      shot: async (format = 'png', quality) => {
        const r = await s('Page.captureScreenshot', { format, quality, optimizeForSpeed: format === 'png', captureBeyondViewport: false });
        return Buffer.from(r.data, 'base64');
      },
      resize: (w, h, sc) => s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: sc, mobile })
    };
  }
  async close() {
    try { await this.send('Browser.close'); } catch { /* already gone */ }
    await new Promise((r) => setTimeout(r, 300));
    try { this.proc.kill(); } catch { /* ignore */ }
    try { rmSync(this.profile, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

/* ───────────────────────── film helpers ───────────────────────── */

function toUrl(target, query) {
  const isUrl = /^https?:\/\//i.test(target);
  if (!isUrl && !existsSync(target)) die('File not found: ' + target);
  const u = new URL(isUrl ? target : pathToFileURL(resolve(target)).href);
  for (const [k, v] of Object.entries(query || {})) u.searchParams.set(k, v);
  return u.href;
}

const SEEK = (t) => `(async () => { await window.__seek(${t}); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()`;

async function openFilm(browser, file, scale) {
  // open once at a throwaway size to read the film's own dimensions
  const page = await browser.page({ width: 1280, height: 720, scale: 1 });
  await page.goto(toUrl(file, { capture: '1' }));
  let meta;
  try {
    meta = await page.eval('(async () => { if (!window.__ready) return null; await window.__ready; return window.__meta; })()');
  } catch (e) {
    die('The film threw an error while loading:\n  ' + e.message);
  }
  if (!meta) {
    die('This page is not a motion-director film (window.__seek is missing).\n  Build it from assets/stage.html and call M.film({...}), or use the "shots" mode for ordinary web pages.' +
      (page.errors.length ? '\n  Page errors:\n   - ' + page.errors.join('\n   - ') : ''));
  }
  await page.resize(meta.width, meta.height, scale);
  await page.eval(SEEK(0));
  return { page, meta };
}

function ffmpegPipe(args, label) {
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'pipe'] });
  let err = '';
  p.stderr.on('data', (d) => { err += d.toString(); });
  const done = new Promise((ok, fail) => {
    p.on('error', fail);
    p.on('close', (code) => (code === 0 ? ok() : fail(new Error((label || 'ffmpeg') + ' failed:\n' + err.slice(-1500)))));
  });
  const write = (buf) => new Promise((ok, fail) => {
    p.stdin.write(buf, (e) => (e ? fail(e) : ok()));
  });
  p.stdin.on('error', () => { /* surfaced through close */ });
  return { write, end: () => { p.stdin.end(); return done; } };
}

async function tile(buffers, outFile, cellW, cellH) {
  const n = buffers.length;
  let best = { cols: 1, score: Infinity };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const ratio = (cols * cellW) / (rows * cellH);
    const score = Math.abs(Math.log(ratio / 1.6)) + (cols * rows - n) * 0.05;
    if (score < best.score) best = { cols, rows, score };
  }
  const ff = ffmpegPipe(['-f', 'image2pipe', '-framerate', '1', '-c:v', 'png', '-i', '-',
    '-vf', `tile=${best.cols}x${best.rows}:padding=10:margin=10:color=0x1a1a1a`, '-frames:v', '1', '-update', '1', outFile], 'contact sheet');
  for (const b of buffers) await ff.write(b);
  await ff.end();
}

function printAudit(reports) {
  const merged = new Map();
  for (const { t, audit } of reports) {
    if (!audit) continue;
    for (const i of audit.issues) {
      const key = i.rule + '|' + i.text;
      if (!merged.has(key)) merged.set(key, { ...i, times: [] });
      merged.get(key).times.push(t);
    }
  }
  const all = [...merged.values()].sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));
  console.log('\nPREFLIGHT');
  const blocks = reports.reduce((n, r) => n + (r.audit ? r.audit.stats.textBlocks : 0), 0);
  if (!blocks) console.log('  ! no visible text found in any sampled frame - if the film has text, it is hidden, transparent or off-frame at these times');
  if (!all.length) { console.log('  ✓ no objective problems found in the sampled frames (taste is still on you - open the sheet)'); return; }
  for (const i of all) {
    const at = i.times.slice(0, 4).map((x) => x.toFixed(2) + 's').join(', ') + (i.times.length > 4 ? ', …' : '');
    console.log(`  ${i.level === 'error' ? '✖' : '!'} ${i.rule.padEnd(18)} "${i.text}" - ${i.detail}  @ ${at}`);
  }
  const e = all.filter((i) => i.level === 'error').length;
  console.log(`  ${e} error(s), ${all.length - e} warning(s). Errors must be fixed before rendering the video.`);
}

/* ───────────────────────────── modes ───────────────────────────── */

async function stills() {
  needFfmpeg();
  const outDir = resolve(opt.out === undefined || opt.out === true ? 'review' : opt.out);
  mkdirSync(outDir, { recursive: true });
  const browser = await Browser.launch();
  try {
    const { page, meta } = await openFilm(browser, input, 1);
    let times;
    if (mode === 'burst') {
      if (opt.at === undefined) die('burst needs --at <seconds>');
      const n = num(opt.frames, 8), step = num(opt.step, 1), t0 = list(opt.at)[0];
      times = Array.from({ length: n }, (_, i) => Math.max(0, Math.min(meta.duration, t0 + ((i - Math.floor(n / 3)) * step) / meta.fps)));
    } else if (opt.at !== undefined) {
      times = list(opt.at);
    } else {
      const n = num(opt.count, 9);
      // sample inside each segment, never exactly on a boundary, and always include the final frame
      times = Array.from({ length: n - 1 }, (_, i) => ((i + 0.5) / (n - 1)) * meta.duration);
      times.push(meta.duration - 1 / meta.fps);
    }
    times = times.map((t) => Math.round(t * meta.fps) / meta.fps);
    const sheetW = Math.min(640, meta.width);
    const sheetScale = sheetW / meta.width;
    const cellW = Math.round(meta.width * sheetScale), cellH = Math.round(meta.height * sheetScale);
    const cells = [], reports = [];
    if (opt.guides) await page.eval('window.__guides(true)');
    for (const t of times) {
      await page.resize(meta.width, meta.height, 1);
      await page.eval('window.__label(false)');
      await page.eval(SEEK(t));
      if (mode === 'stills') {
        writeFileSync(join(outDir, `still-${t.toFixed(2).replace('.', '_')}s.png`), await page.shot('png'));
        reports.push({ t, audit: await page.eval('window.__audit ? window.__audit() : null') });
      }
      await page.resize(meta.width, meta.height, sheetScale);
      await page.eval('window.__label(true)');
      await page.eval(SEEK(t));
      cells.push(await page.shot('png'));
    }
    const sheet = join(outDir, mode === 'burst' ? `burst-${String(list(opt.at)[0]).replace('.', '_')}s.png` : 'sheet.png');
    await tile(cells, sheet, cellW, cellH);
    console.log(`${mode === 'burst' ? 'Burst' : 'Contact sheet'}: ${sheet}`);
    console.log(`  ${times.length} frames at ${times.map((t) => t.toFixed(2)).join(', ')} s  ·  film ${meta.width}×${meta.height} @ ${meta.fps}fps, ${meta.duration}s`);
    if (mode === 'stills') { console.log(`  full-size stills in ${outDir}`); printAudit(reports); }
    if (page.errors.length) console.log('\nPAGE ERRORS (fix these first)\n  - ' + [...new Set(page.errors)].join('\n  - '));
  } finally {
    await browser.close();
  }
}

async function video() {
  needFfmpeg();
  const scale = num(opt.scale, 1);
  const blur = Math.max(1, Math.round(num(opt.blur, 1)));
  const shutter = Math.min(360, Math.max(1, num(opt.shutter, 180)));
  const crf = num(opt.crf, 16);
  const out = resolve(opt.out === undefined || opt.out === true ? 'out.mp4' : opt.out);
  const browser = await Browser.launch();
  const started = Date.now();
  try {
    const { page, meta } = await openFilm(browser, input, scale);
    const from = Math.max(0, num(opt.from, 0)), to = Math.min(meta.duration, num(opt.to, meta.duration));
    const f0 = Math.round(from * meta.fps), f1 = Math.round(to * meta.fps);
    const total = f1 - f0;
    if (total <= 0) die('Nothing to render: --from must be less than --to.');
    const w = Math.round(meta.width * scale), h = Math.round(meta.height * scale);
    if (w % 2 || h % 2) die(`Output size ${w}×${h} must be even for H.264. Change width/height or --scale.`);

    const vf = [];
    if (blur > 1) vf.push(`tmix=frames=${blur}`, `select='not(mod(n+1\\,${blur}))'`, `setpts=N/(${meta.fps}*TB)`);
    vf.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=lanczos', 'format=yuv420p');
    const args = ['-f', 'image2pipe', '-framerate', String(meta.fps * blur), '-c:v', 'png', '-i', '-'];
    const audio = opt.audio && opt.audio !== true ? resolve(opt.audio) : null;
    if (audio) {
      if (!existsSync(audio)) die('Audio file not found: ' + audio);
      args.push('-ss', String(from), '-i', audio);
    }
    args.push('-vf', vf.join(','), '-r', String(meta.fps), '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf),
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart');
    if (audio) args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total / meta.fps));
    args.push(out);
    const ff = ffmpegPipe(args, 'encode');

    console.log(`Rendering ${total} frames (${(total / meta.fps).toFixed(2)}s) at ${w}×${h}, ${meta.fps}fps` +
      (blur > 1 ? `, motion blur ${blur} samples @ ${shutter}° shutter` : '') + ' …');
    let lastPct = -1;
    for (let f = 0; f < total; f++) {
      const t = (f0 + f) / meta.fps;
      for (let s = 0; s < blur; s++) {
        // sub-frame samples are spread across the open-shutter part of the frame, centred on the frame time
        const sub = blur === 1 ? 0 : ((s + 0.5) / blur - 0.5) * (shutter / 360) / meta.fps;
        await page.eval(SEEK(Math.max(0, t + sub)));
        await ff.write(await page.shot('png'));
      }
      const pct = Math.floor(((f + 1) / total) * 10);
      if (pct !== lastPct) { lastPct = pct; process.stdout.write(`  ${pct * 10}%`); }
    }
    process.stdout.write('\n');
    await ff.end();
    if (page.errors.length) console.log('PAGE ERRORS during render\n  - ' + [...new Set(page.errors)].join('\n  - '));
  } finally {
    await browser.close();
  }
  const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries',
    'stream=width,height,r_frame_rate,nb_read_frames,pix_fmt,color_space:format=duration,size', '-of', 'default=nw=1', out], { encoding: 'utf8' });
  console.log(`Done in ${((Date.now() - started) / 1000).toFixed(1)}s → ${out}`);
  if (probe.status === 0) console.log(probe.stdout.trim().split('\n').map((l) => '  ' + l).join('\n'));

  if (opt.gif) {
    const gif = out.replace(/\.[^.]+$/, '') + '.gif';
    const gw = Math.min(640, num(opt['gif-width'], 480));
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', out, '-vf',
      `fps=15,scale=${gw}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, gif], { stdio: 'inherit' });
    if (r.status === 0) console.log('GIF → ' + gif);
  }
}

function energy() {
  needFfmpeg();
  if (!existsSync(input)) die('File not found: ' + input);
  const bucket = num(opt.bucket, 0.5);
  // mean absolute luma difference between consecutive frames, 0–255
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', input, '-vf',
    'scale=320:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:file=-', '-an', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) die('ffmpeg could not read ' + input);
  const pts = [], sc = [];
  for (const line of r.stdout.split('\n')) {
    let m = /pts_time:([\d.]+)/.exec(line);
    if (m) pts.push(parseFloat(m[1]));
    m = /lavfi\.signalstats\.YAVG=([-+\d.eE]+)/.exec(line);
    if (m) sc.push(parseFloat(m[1]));
  }
  if (!sc.length) die('No frames analysed.');
  const dur = pts[pts.length - 1] || 0;
  const n = Math.max(1, Math.ceil(dur / bucket));
  const sums = new Array(n).fill(0), cnt = new Array(n).fill(0), peak = new Array(n).fill(0);
  sc.forEach((v, i) => {
    const b = Math.min(n - 1, Math.floor(pts[i] / bucket));
    sums[b] += v; cnt[b]++; peak[b] = Math.max(peak[b], v);
  });
  const avg = sums.map((s, i) => (cnt[i] ? s / cnt[i] : 0));
  const HOLD = 0.05, CALM = 0.6, CUT = 40;   // hold = nothing moves · calm = ambient motion only · cut = whole frame changes
  const kind = (v) => (v < HOLD ? 'hold' : v < CALM ? 'calm' : 'active');
  console.log(`MOTION ENERGY  (${dur.toFixed(2)}s, ${bucket}s buckets, log scale)`);
  console.log('  · hold = nothing moves   ░ calm = ambient motion only   █ active   ✂ = whole frame changed (cut or wipe)');
  avg.forEach((v, i) => {
    const len = Math.min(40, Math.round(8 * Math.log2(1 + v)));
    const k = kind(v);
    const bar = k === 'hold' ? '·' : (k === 'calm' ? '░' : '█').repeat(Math.max(1, len));
    console.log(`  ${(i * bucket).toFixed(1).padStart(5)}s ${bar}${peak[i] > CUT ? ' ✂' : ''}`);
  });
  // findings
  const notes = [];
  let rest = 0, longestRest = 0, busy = 0, longestBusy = 0, rests = 0, dead = 0, longestDead = 0;
  avg.forEach((v) => {
    const k = kind(v);
    if (k === 'active') { if (rest > 0) rests++; rest = 0; busy++; longestBusy = Math.max(longestBusy, busy); }
    else { rest++; busy = 0; longestRest = Math.max(longestRest, rest); }
    if (k === 'hold') { dead++; longestDead = Math.max(longestDead, dead); } else dead = 0;
  });
  if (rest > 0) rests++;
  const cuts = peak.filter((p) => p > CUT).length;
  const tailStart = Math.max(0, n - Math.round(1 / bucket));
  const tail = avg.slice(tailStart);
  if (rests === 0) notes.push('No rests at all: the piece never settles. Add a hold after each key beat.');
  if (longestBusy * bucket > 6) notes.push(`Continuous active motion for ${(longestBusy * bucket).toFixed(1)}s. Give the eye a rest at least every ~4–5s.`);
  if (longestDead * bucket > 3.5 && longestDead < n) notes.push(`${(longestDead * bucket).toFixed(1)}s with absolutely nothing moving. Fine for an end card up to ~3s; otherwise add ambient life or shorten.`);
  if (Math.max(...tail) > CALM) notes.push('Still actively moving in the final second: the end card must land and hold (≥ 1.5s).');
  const first = avg.slice(0, Math.max(1, Math.round(1 / bucket)));
  if (Math.max(...first) < HOLD) notes.push('Nothing moves in the first second. The hook must start inside the first 0.5s.');
  console.log(`\n  rests: ${rests} · longest active run: ${(longestBusy * bucket).toFixed(1)}s · longest total stillness: ${(longestDead * bucket).toFixed(1)}s · full-frame changes: ${cuts}`);
  console.log(notes.length ? notes.map((s) => '  ! ' + s).join('\n') : '  ✓ rhythm has both motion and rest. Now check the beats land where the shot plan says.');
}

async function shots() {
  const vp = String(opt.viewport === undefined || opt.viewport === true ? (opt.mobile ? '390x844' : '1440x900') : opt.viewport).split('x').map(Number);
  const scrolls = opt.scroll === undefined || opt.scroll === true ? [0] : list(opt.scroll);
  const wait = num(opt.wait, 800);
  const outDir = resolve(opt.out === undefined || opt.out === true ? 'review' : opt.out);
  mkdirSync(outDir, { recursive: true });
  const browser = await Browser.launch();
  try {
    const page = await browser.page({ width: vp[0], height: vp[1], scale: opt.mobile ? 2 : 1, mobile: !!opt.mobile, reducedMotion: !!opt['reduced-motion'] });
    await page.goto(toUrl(input));
    await page.eval('document.fonts ? document.fonts.ready.then(() => true) : true');
    for (const y of scrolls) {
      await page.eval(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
      await new Promise((r) => setTimeout(r, wait));
      const file = join(outDir, `shot-${vp[0]}x${vp[1]}${opt['reduced-motion'] ? '-reduced' : ''}-y${y}.png`);
      writeFileSync(file, await page.shot('png'));
      console.log('Shot: ' + file);
    }
    const info = await page.eval('({ height: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth > window.innerWidth })');
    console.log(`  page height ${info.height}px${info.overflowX ? '  ! horizontal overflow detected' : ''}`);
    if (page.errors.length) console.log('PAGE ERRORS\n  - ' + [...new Set(page.errors)].join('\n  - '));
  } finally {
    await browser.close();
  }
}

const run = { stills, burst: stills, video, energy: async () => energy(), shots }[mode];
run().catch((e) => die(e.message || String(e)));
