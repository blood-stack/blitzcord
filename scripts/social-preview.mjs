#!/usr/bin/env node
/**
 * Compose assets/social-preview.png: a typographic 1280 x 640 card for
 * blitzcord. The bot has no visible product surface, so this draws an original
 * card around the brand mark in assets/logo.png and the palette in
 * brand/palette.json instead of inventing a Discord screenshot.
 *
 * Usage:
 *   node scripts/social-preview.mjs                 # write assets/social-preview.png
 *   node scripts/social-preview.mjs --out PATH      # write somewhere else
 *   node scripts/social-preview.mjs --help          # show this help
 *
 * Playwright resolves through PLAYWRIGHT_FROM like the rest of the repo's
 * browser tooling:
 *   PLAYWRIGHT_FROM=<package.json that resolves playwright> node scripts/social-preview.mjs
 *
 * Relative --out paths resolve from the repository root. The script refuses a
 * card that is not exactly 1280 x 640 or that reaches 1 MB.
 */

import { createRequire } from 'node:module';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(REPO, 'assets', 'social-preview.png');
const WIDTH = 1280;
const HEIGHT = 640;
const MAX_BYTES = 1024 * 1024;

const USAGE = `Usage: node scripts/social-preview.mjs [--out PATH] [--help]

Writes a 1280 x 640 PNG social card, under 1 MB, to assets/social-preview.png.

Options:
  --out PATH   Write the card to PATH (relative paths start at the repo root).
  -h, --help   Show this help and exit.

Environment:
  PLAYWRIGHT_FROM  Path to a package.json that resolves playwright.`;

function loadPlaywright() {
  const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
  try {
    return require('playwright');
  } catch (error) {
    throw new Error(
      'Playwright did not resolve. Set PLAYWRIGHT_FROM to a package.json that resolves playwright '
      + `(${error.message.split('\n')[0]}).`,
    );
  }
}

function parseArgs(argv) {
  const options = { out: DEFAULT_OUT };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--out') {
      const value = argv[(index += 1)];
      if (!value) {
        console.error(`--out needs a value.\n\n${USAGE}`);
        process.exit(2);
      }
      options.out = path.resolve(REPO, value);
    } else if (arg === '-h' || arg === '--help') {
      console.log(USAGE);
      process.exit(0);
    } else {
      console.error(`Unknown argument "${arg}".\n\n${USAGE}`);
      process.exit(2);
    }
  }

  return options;
}

function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function markHtml(logoUri) {
  return `<div class="mark" aria-hidden="true"><img src="${logoUri}" alt=""></div>`;
}

function cardHtml(logoUri) {
  const chips = [
    'voice-note transcripts',
    'local hex, no cloud',
    'short slash commands',
    'persistent reminders',
    'cogs in config.json',
  ];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>blitzcord social card</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
  body {
    position: relative;
    background: #080203;
    color: #fff6f7;
    font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
    padding: 56px 80px 46px;
  }
  .glow {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(760px 520px at 88% 8%, rgba(254, 57, 87, 0.32), transparent 69%),
      radial-gradient(620px 420px at 100% 100%, rgba(243, 139, 135, 0.14), transparent 72%);
  }
  .grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 120, 140, 0.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 120, 140, 0.05) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: linear-gradient(105deg, rgba(0, 0, 0, 0.7), transparent 76%);
  }
  .content { position: relative; height: 100%; display: flex; flex-direction: column; }
  .top { display: flex; align-items: center; gap: 18px; }
  .mark { width: 64px; height: 64px; border-radius: 14px; overflow: hidden; background: #000000; outline: 1px solid rgba(255, 120, 140, 0.22); }
  .mark img { width: 100%; height: 100%; display: block; object-fit: contain; }
  .kicker {
    font-family: 'DejaVu Sans Mono', 'Liberation Mono', monospace;
    font-size: 18px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #f6b8bb;
  }
  .version {
    margin-left: auto;
    font-family: 'DejaVu Sans Mono', 'Liberation Mono', monospace;
    font-size: 18px;
    color: #f38b87;
    border: 1px solid rgba(243, 139, 135, 0.4);
    background: rgba(243, 139, 135, 0.09);
    border-radius: 999px;
    padding: 7px 14px;
  }
  .wordmark {
    margin: 36px 0 0;
    font-size: 158px;
    line-height: 0.88;
    letter-spacing: -0.055em;
    font-weight: 800;
    color: #fff6f7;
  }
  .wordmark .dot { color: #fe3957; }
  .pitch {
    margin: 24px 0 0;
    font-size: 44px;
    line-height: 1.17;
    letter-spacing: -0.025em;
    font-weight: 600;
    color: #ffe2e5;
  }
  .pitch strong { color: #ff8fa2; font-weight: 700; }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 11px 12px;
    margin-top: 24px;
    max-width: 1080px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    white-space: nowrap;
    border-radius: 999px;
    border: 1px solid rgba(255, 120, 140, 0.26);
    background: rgba(40, 8, 14, 0.82);
    padding: 9px 16px 9px 14px;
    font-family: 'DejaVu Sans Mono', 'Liberation Mono', monospace;
    font-size: 19px;
    color: #ffd9dc;
  }
  .chip::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #fe3957;
  }
  .footer {
    margin-top: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 14px;
    border-top: 1px solid rgba(255, 120, 140, 0.2);
    font-family: 'DejaVu Sans Mono', 'Liberation Mono', monospace;
    font-size: 16px;
    color: #d99a9c;
  }
</style>
</head>
<body>
  <div class="glow"></div>
  <div class="grid"></div>
  <main class="content">
    <div class="top">
      ${markHtml(logoUri)}
      <span class="kicker">Discord bot &middot; pure Blood</span>
      <span class="version">v1.0.0</span>
    </div>
    <h1 class="wordmark">blitzcord<span class="dot">.</span></h1>
    <p class="pitch">A Discord bot in pure Blood.<br><strong>It transcribes voice notes.</strong></p>
    <div class="chips">
      ${chips.map((chip) => `<span class="chip">${chip}</span>`).join('\n      ')}
    </div>
    <footer class="footer">
      <span>github.com/blood-stack/blitzcord</span>
      <span>Blood 0.0.25</span>
    </footer>
  </main>
</body>
</html>`;
}

async function readLayout(page) {
  return page.evaluate(() => {
    const rect = (selector) => {
      const box = document.querySelector(selector).getBoundingClientRect();
      return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    };
    return {
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      wordmark: rect('.wordmark'),
      pitch: rect('.pitch'),
      chips: rect('.chips'),
      footer: rect('.footer'),
      chipCount: document.querySelectorAll('.chip').length,
      text: document.body.innerText,
    };
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const logo = await readFile(path.join(REPO, 'assets', 'logo.png'));
  const logoUri = `data:image/png;base64,${logo.toString('base64')}`;
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--force-color-profile=srgb', '--hide-scrollbars', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    await page.setContent(cardHtml(logoUri), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);

    const layout = await readLayout(page);
    if (layout.scrollWidth !== WIDTH || layout.scrollHeight !== HEIGHT) {
      throw new Error(`Card layout is ${layout.scrollWidth}x${layout.scrollHeight}, expected ${WIDTH}x${HEIGHT}.`);
    }
    for (const [name, box] of Object.entries(layout)) {
      if (typeof box !== 'object') continue;
      if (box.left < 0 || box.top < 0 || box.right > WIDTH || box.bottom > HEIGHT) {
        throw new Error(`${name} is outside the card: ${JSON.stringify(box)}.`);
      }
    }
    if (layout.wordmark.bottom > layout.pitch.top || layout.pitch.bottom > layout.chips.top
        || layout.chips.bottom > layout.footer.top) {
      throw new Error('Card blocks overlap; adjust the vertical spacing.');
    }
    if (layout.chipCount !== 5 || !layout.text.includes('A Discord bot in pure Blood.')) {
      throw new Error('Card copy is incomplete.');
    }

    await mkdir(path.dirname(options.out), { recursive: true });
    await page.screenshot({ path: options.out, type: 'png' });
    await page.close();
  } finally {
    await browser.close();
  }

  const png = await readFile(options.out);
  const { width, height } = pngSize(png);
  const bytes = (await stat(options.out)).size;
  if (width !== WIDTH || height !== HEIGHT) {
    throw new Error(`Card is ${width}x${height}, expected ${WIDTH}x${HEIGHT}.`);
  }
  if (bytes >= MAX_BYTES) {
    throw new Error(`Card is ${bytes} bytes, must stay under ${MAX_BYTES}.`);
  }

  const relative = path.relative(REPO, options.out);
  const shown = relative.startsWith('..') ? options.out : relative;
  console.log(`wrote ${shown} ${width}x${height} ${bytes} bytes`);
}

main().catch((error) => {
  console.error(`error: ${error.message}`);
  process.exit(1);
});
