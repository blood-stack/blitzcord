#!/usr/bin/env node
/**
 * Compose blitzcord's brand marks from the heart logo: Discord avatar, server
 * icon, emoji, a 48 px icon, a README banner and a wordmark lockup.
 *
 * The heart in assets/logo.png is the one anchor. Every mark below is that
 * image on the measured palette in brand/palette.json, so regenerating the set
 * never invents a second mascot.
 *
 * Usage:
 *   node scripts/brand.mjs                      # write assets/brand/*.png
 *   node scripts/brand.mjs --out-dir PATH       # write elsewhere
 *   node scripts/brand.mjs --only avatar        # one asset (repeatable)
 *   node scripts/brand.mjs --help
 *
 * Playwright resolves through PLAYWRIGHT_FROM like scripts/social-preview.mjs:
 *   PLAYWRIGHT_FROM=<package.json that resolves playwright> node scripts/brand.mjs
 */

import { createRequire } from 'node:module';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGO = path.join(REPO, 'assets', 'logo.png');
const PALETTE_FILE = path.join(REPO, 'brand', 'palette.json');
const DEFAULT_OUT_DIR = path.join(REPO, 'assets', 'brand');
const MAX_BYTES = 256 * 1024;

const USAGE = `Usage: node scripts/brand.mjs [--out-dir PATH] [--only NAME] [--help]

Writes the heart-mark asset set to assets/brand/:

  avatar-512.png        512x512  Discord bot avatar
  server-icon-512.png   512x512  Discord guild icon
  emoji-256.png         256x256  transparent-corner reaction emoji
  icon-48.png           48x48    smallest surviving mark
  banner-1280x320.png   1280x320 README hero strip
  wordmark-1200x400.png 1200x400 mark + "blitzcord." lockup

Options:
  --out-dir PATH   Write the set to PATH (relative paths start at the repo root).
  --only NAME      Write one asset; NAME is a key above without .png (repeatable).
  -h, --help       Show this help and exit.

Environment:
  PLAYWRIGHT_FROM  Path to a package.json that resolves playwright.`;

function loadPlaywright() {
  const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
  try {
    return require('playwright');
  }
  catch (error) {
    throw new Error(
      'Playwright did not resolve. Set PLAYWRIGHT_FROM to a package.json that resolves playwright '
      + `(${error.message.split('\n')[0]}).`,
    );
  }
}

function parseArgs(argv) {
  const options = { outDir: DEFAULT_OUT_DIR, only: [] };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--out-dir') {
      const value = argv[(index += 1)];
      if (!value) throw new Error('--out-dir needs a path');
      options.outDir = path.resolve(REPO, value);
    }
    else if (arg === '--only') {
      const value = argv[(index += 1)];
      if (!value) throw new Error('--only needs an asset name');
      options.only.push(value.replace(/\.png$/, ''));
    }
    else if (arg === '--help' || arg === '-h') {
      console.log(USAGE);
      process.exit(0);
    }
    else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }

  return options;
}

function pngSize(buffer) {
  if (buffer.toString('ascii', 1, 4) !== 'PNG') throw new Error('not a PNG');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

const ASSETS = [
  { name: 'avatar', file: 'avatar-512.png', width: 512, height: 512, kind: 'mark' },
  { name: 'server-icon', file: 'server-icon-512.png', width: 512, height: 512, kind: 'tile' },
  { name: 'emoji', file: 'emoji-256.png', width: 256, height: 256, kind: 'circle' },
  { name: 'icon', file: 'icon-48.png', width: 48, height: 48, kind: 'mark' },
  { name: 'banner', file: 'banner-1280x320.png', width: 1280, height: 320, kind: 'banner' },
  { name: 'wordmark', file: 'wordmark-1200x400.png', width: 1200, height: 400, kind: 'lockup' },
];

function markHtml(palette, logoUri) {
  return `<div class="canvas">
  <div class="bloom"></div>
  <img class="heart" src="${logoUri}" alt="">
</div>`;
}

function tileHtml(palette, logoUri) {
  return `<div class="canvas">
  <div class="bloom"></div>
  <div class="tile">
    <img class="heart" src="${logoUri}" alt="">
  </div>
</div>`;
}

function circleHtml(palette, logoUri) {
  return `<div class="canvas">
  <div class="disc">
    <div class="bloom"></div>
    <img class="heart" src="${logoUri}" alt="">
  </div>
</div>`;
}

function bannerHtml(palette, logoUri) {
  return `<div class="canvas">
  <div class="bloom wide"></div>
  <div class="row">
    <div class="badge"><img class="heart" src="${logoUri}" alt=""></div>
    <div class="stack">
      <span class="label">Discord bot &middot; pure Blood</span>
      <h1 class="wordmark">blitzcord<span class="dot">.</span></h1>
      <span class="tag">Voice-note transcripts, reminders and short slash commands in one file.</span>
    </div>
  </div>
</div>`;
}

function lockupHtml(palette, logoUri) {
  return `<div class="canvas">
  <div class="bloom wide"></div>
  <div class="row">
    <div class="badge"><img class="heart" src="${logoUri}" alt=""></div>
    <div class="stack">
      <h1 class="wordmark">blitzcord<span class="dot">.</span></h1>
      <span class="tag">Pure Blood discord bot</span>
      <span class="label">Inter ExtraBold &middot; heart #fe3957</span>
    </div>
  </div>
</div>`;
}

function pageHtml(asset, palette, logoUri) {
  const [width, height] = [asset.width, asset.height];
  const body = {
    mark: markHtml(palette, logoUri),
    tile: tileHtml(palette, logoUri),
    circle: circleHtml(palette, logoUri),
    banner: bannerHtml(palette, logoUri),
    lockup: lockupHtml(palette, logoUri),
  }[asset.kind];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>blitzcord ${asset.name}</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
  body { background: ${palette.canvas}; color: ${palette.text.bright};
    font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif; }
  body.cutout { background: transparent; }
  .canvas { position: relative; width: 100%; height: 100%; display: grid; place-items: center; overflow: hidden; }
  .bloom { position: absolute; inset: -12%; border-radius: 50%;
    background: radial-gradient(circle at 50% 55%, ${palette.surface.glow}, ${palette.surface.bloom} 42%, transparent 68%); }
  .bloom.wide { inset: -30% -10%; background: radial-gradient(720px 380px at 26% 46%, ${palette.surface.glow}, transparent 70%),
    radial-gradient(520px 300px at 92% 104%, ${palette.surface.bloom}, transparent 76%); }
  .heart { position: relative; display: block; width: 100%; height: 100%; object-fit: contain; }
  .canvas > .heart { width: 96%; height: 96%; }
  .tile { position: relative; width: 88%; height: 88%; border-radius: 22%;
    background: ${palette.surface.card};
    outline: max(2px, 2.2%) solid ${palette.surface.line};
    display: grid; place-items: center; overflow: hidden; }
  .tile .heart { width: 94%; height: 94%; }
  .disc { position: relative; width: 100%; height: 100%; border-radius: 50%;
    background: ${palette.canvas}; display: grid; place-items: center; overflow: hidden; }
  .disc .heart { width: 92%; height: 92%; }
  .row { position: relative; display: flex; align-items: center; gap: ${Math.round(height * 0.09)}px;
    padding: 0 ${Math.round(width * 0.055)}px; width: 100%; }
  .badge { flex: 0 0 auto; width: ${Math.round(height * 0.62)}px; height: ${Math.round(height * 0.62)}px;
    display: grid; place-items: center; border-radius: 20%; overflow: hidden;
    background: ${palette.canvas}; outline: max(2px, ${Math.round(height * 0.012)}px) solid ${palette.surface.line}; }
  .badge .heart { width: 100%; height: 100%; }
  .stack { display: flex; flex-direction: column; gap: ${Math.round(height * 0.022)}px; }
  .label { font-family: 'DejaVu Sans Mono', 'Liberation Mono', monospace;
    font-size: ${Math.round(height * 0.055)}px; letter-spacing: 0.13em; text-transform: uppercase;
    color: ${palette.text.muted}; }
  .wordmark { margin: 0; font-size: ${Math.round(height * 0.3)}px; line-height: 0.92;
    letter-spacing: -0.055em; font-weight: 800; color: ${palette.text.bright}; }
  .wordmark .dot { color: ${palette.heart.primary}; }
  .tag { font-size: ${Math.round(height * 0.068)}px; line-height: 1.25; font-weight: 500;
    color: ${palette.text.pitch}; }
</style>
</head>
<body${asset.kind === 'circle' ? ' class="cutout"' : ''}>
  ${body}
</body>
</html>`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const palette = JSON.parse(await readFile(PALETTE_FILE, 'utf8'));
  const logo = await readFile(LOGO);
  const logoUri = `data:image/png;base64,${logo.toString('base64')}`;

  const chosen = options.only.length
    ? ASSETS.filter((asset) => options.only.includes(asset.name))
    : ASSETS;
  if (options.only.length && chosen.length !== options.only.length) {
    const known = ASSETS.map((asset) => asset.name).join(', ');
    throw new Error(`unknown --only name; known names: ${known}`);
  }

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--force-color-profile=srgb', '--hide-scrollbars', '--disable-dev-shm-usage'],
  });

  await mkdir(options.outDir, { recursive: true });
  const rows = [];

  try {
    for (const asset of chosen) {
      const page = await browser.newPage({
        viewport: { width: asset.width, height: asset.height },
        deviceScaleFactor: 1,
      });
      await page.setContent(pageHtml(asset, palette, logoUri), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(120);

      const layout = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }));
      if (layout.width !== asset.width || layout.height !== asset.height) {
        throw new Error(`${asset.name} layout is ${layout.width}x${layout.height}, expected ${asset.width}x${asset.height}`);
      }

      const out = path.join(options.outDir, asset.file);
      await page.screenshot({ path: out, type: 'png', omitBackground: asset.kind === 'circle' });
      await page.close();

      const png = await readFile(out);
      const size = pngSize(png);
      const bytes = (await stat(out)).size;
      if (size.width !== asset.width || size.height !== asset.height) {
        throw new Error(`${asset.name} is ${size.width}x${size.height}, expected ${asset.width}x${asset.height}`);
      }
      if (bytes >= MAX_BYTES) {
        throw new Error(`${asset.name} is ${bytes} bytes, must stay under ${MAX_BYTES}`);
      }
      rows.push({ asset, size, bytes });
    }
  }
  finally {
    await browser.close();
  }

  const relative = path.relative(REPO, options.outDir);
  const shown = relative.startsWith('..') ? options.outDir : relative;
  for (const { asset, size, bytes } of rows) {
    console.log(`wrote ${path.join(shown, asset.file)} ${size.width}x${size.height} ${bytes} bytes`);
  }
}

main().catch((error) => {
  console.error(`error: ${error.message}`);
  process.exit(1);
});
