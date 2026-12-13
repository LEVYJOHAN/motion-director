#!/usr/bin/env node
/**
 * doctor.mjs - check that this machine can build and render motion-director films.
 * Run it first on any new machine or sandbox:   node doctor.mjs
 * It only looks; it installs nothing.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir, platform } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const os = platform();
const here = dirname(fileURLToPath(import.meta.url));
const rows = [];
let blocking = 0;
const add = (ok, name, detail, fix, required = true) => {
  rows.push({ ok, name, detail, fix, required });
  if (!ok && required) blocking++;
};
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' });
const hint = (linux, mac, win) => (os === 'darwin' ? mac : os === 'win32' ? win : linux);

/* Node */
const major = Number(process.versions.node.split('.')[0]);
add(major >= 22, 'Node.js 22+', process.version,
  'Install Node 22 or newer from https://nodejs.org (the renderer uses the built-in WebSocket).');

/* ffmpeg + ffprobe */
for (const bin of ['ffmpeg', 'ffprobe']) {
  const r = run(bin, ['-version']);
  const ok = !r.error && r.status === 0;
  add(ok, bin, ok ? r.stdout.split('\n')[0].replace(/ Copyright.*/, '') : 'not found',
    hint('sudo apt install ffmpeg   (Fedora: sudo dnf install ffmpeg · Arch: sudo pacman -S ffmpeg)', 'brew install ffmpeg', 'winget install Gyan.FFmpeg'));
}
const enc = run('ffmpeg', ['-hide_banner', '-encoders']);
if (!enc.error) {
  add(/libx264/.test(enc.stdout), 'H.264 encoder (libx264)', /libx264/.test(enc.stdout) ? 'available' : 'missing from this ffmpeg build',
    'Install a full ffmpeg build (the distro/brew/winget builds above include libx264).');
}

/* browser */
function findBrowser() {
  for (const e of [process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH, process.env.MOTION_BROWSER]) if (e && existsSync(e)) return e;
  const home = homedir(), found = [];
  const put = (p) => { if (p && existsSync(p)) found.push(p); };
  const newest = (dir, subs) => { if (existsSync(dir)) for (const d of readdirSync(dir).sort().reverse()) for (const s of subs) put(join(dir, d, s)); };
  if (os === 'linux') {
    for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']) {
      const r = run('which', [n]);
      if (r.status === 0 && r.stdout.trim()) put(r.stdout.trim());
    }
    newest(process.env.PLAYWRIGHT_BROWSERS_PATH || join(home, '.cache', 'ms-playwright'),
      ['chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-linux/headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell']);
    newest(join(home, '.cache', 'puppeteer', 'chrome'), ['chrome-linux64/chrome', 'chrome-linux/chrome']);
  } else if (os === 'darwin') {
    for (const a of ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser']) {
      put(`/Applications/${a}.app/Contents/MacOS/${a}`);
      put(join(home, `Applications/${a}.app/Contents/MacOS/${a}`));
    }
    newest(process.env.PLAYWRIGHT_BROWSERS_PATH || join(home, 'Library', 'Caches', 'ms-playwright'), [
      'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
      'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
      'chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
    ]);
  } else if (os === 'win32') {
    for (const r of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean)) {
      put(join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      put(join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
      put(join(r, 'Chromium', 'Application', 'chrome.exe'));
      put(join(r, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'));
    }
    newest(process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.LOCALAPPDATA || home, 'ms-playwright'), ['chrome-win/chrome.exe', 'chrome-win64/chrome.exe']);
  }
  return found[0] || null;
}
const browser = findBrowser();
add(!!browser, 'Chromium-family browser', browser || 'not found',
  'Any one of: install Chrome / Chromium / Edge · or run  npx playwright install chromium  · or set CHROME_PATH=/path/to/browser');

/* skill files */
for (const f of ['../assets/motion-kit.js', '../assets/stage.html', 'render.mjs', 'audio.mjs']) {
  add(existsSync(join(here, f)), 'skill file ' + f.replace('../', ''), existsSync(join(here, f)) ? 'present' : 'missing',
    'Re-copy the whole motion-director folder; the skill is incomplete.');
}

/* optional */
const fc = run('fc-list', [':', 'family']);
if (!fc.error && fc.status === 0) {
  const fams = [...new Set(fc.stdout.split('\n').map((l) => l.split(',')[0].trim()).filter(Boolean))];
  add(true, 'installed font families', fams.length + ' found (fc-list : family  lists them)', '', false);
} else {
  add(true, 'installed fonts', 'could not list (no fc-list) - bundle font files with the project to be safe', '', false);
}
const rem = run(os === 'win32' ? 'npx.cmd' : 'npx', ['--no-install', 'remotion', '--version']);
add(!rem.error && rem.status === 0, 'Remotion (optional path)', !rem.error && rem.status === 0 ? rem.stdout.trim().split('\n').pop() : 'not installed in this folder',
  'Only needed if you choose the Remotion build path: npx create-video@latest', false);
const root = typeof process.getuid === 'function' && process.getuid() === 0;
if (root) add(true, 'running as root', 'the renderer will start the browser with --no-sandbox automatically', '', false);

/* report */
console.log('\nmotion-director environment check\n');
for (const r of rows) {
  const mark = r.ok ? '✓' : r.required ? '✖' : '–';
  console.log(`  ${mark} ${r.name.padEnd(30)} ${r.detail}`);
  if (!r.ok && r.fix) console.log(`      fix: ${r.fix}`);
}
console.log('');
if (blocking) {
  console.log(`${blocking} required item(s) missing. Until they are fixed you can still plan, storyboard and write the film,`);
  console.log('but you cannot render stills or video - say so to the user instead of claiming the film was checked.\n');
  process.exit(1);
}
console.log('Ready: the stage build path (HTML → stills → MP4) works on this machine.\n');
