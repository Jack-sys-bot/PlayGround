#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const url = process.env.CAPTURE_URL;
const output = resolve(process.env.CAPTURE_DIR);
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
const { chromium } = require('playwright');
const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
mkdirSync(output, { recursive: true });

const transient = (message, cause) => Object.assign(new Error(message, cause ? { cause } : undefined), { exitCode: 75 });
let browser;
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    throw transient(`Browser launch failed: ${error.message}`, error);
  }

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page;
    try {
      page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    } catch (error) {
      throw transient(`Could not create ${name} browser page: ${error.message}`, error);
    }
    page.setDefaultTimeout(30000);
    let response;
    try {
      response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    } catch (error) {
      if (error.name === 'TimeoutError' || /net::|navigation|target closed|browser has been closed/i.test(error.message)) {
        throw transient(`Temporary navigation failure for ${url}: ${error.message}`, error);
      }
      throw error;
    }
    if (!response) throw transient(`No HTTP response navigating to ${url}`);
    if (!response.ok()) {
      const status = response.status();
      throw Object.assign(new Error(`Preview returned HTTP ${status}: ${url}`), { exitCode: [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1 });
    }

    // Wait for real, visible app content rather than relying on body visibility (which can be
    // reported as hidden by headless browsers for full-screen canvas pages).
    try {
      await page.waitForFunction(() => {
        const title = document.querySelector('.logo, h1, title');
        const canvas = document.querySelector('canvas');
        const text = (document.body?.innerText || '').trim();
        const visible = el => !!el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
        return (visible(title) && (title.textContent || '').trim().length > 0) || (visible(canvas) && canvas.width > 0 && canvas.height > 0) || text.length > 24;
      }, { timeout: 30000 });
    } catch (error) {
      throw new Error(`Page loaded but rendered app content was not found at ${url}: ${error.message}`, { cause: error });
    }
    await page.waitForTimeout(600);
    const screenshot = join(output, `final-${name}.png`);
    try {
      await page.screenshot({ path: screenshot, timeout: 30000 });
    } catch (error) {
      if (error.name === 'TimeoutError' || !browser.isConnected()) throw transient(`Temporary screenshot failure: ${error.message}`, error);
      throw error;
    }
    console.log(`Saved ${name} capture: ${screenshot}`);
    await page.close();
  }
} catch (error) {
  console.error(error);
  process.exitCode = error.exitCode || 1;
} finally {
  try { await browser?.close(); }
  catch (error) { console.error(`Browser cleanup failed: ${error.message}`); process.exitCode ||= 75; }
}
NODE
