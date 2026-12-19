// Helpers to drive the already-open VideoExpress window over CDP.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
export const SHOTS = path.join(DIR, 'shots');
export const PORT = process.env.VX_PORT || 9333;

export async function attach() {
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
  const pages = browser.contexts().flatMap((c) => c.pages());
  const page = pages.find((p) => /videoexpress\.ai/.test(p.url())) ?? pages[0];
  if (!page) throw new Error('sin pestañas');
  await page.bringToFront();
  return { browser, page };
}

export async function shot(page, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const p = path.join(SHOTS, `${name}.png`);
  await page.screenshot({ path: p });
  console.log('shot:', p);
  return p;
}

export async function text(page) {
  return page.evaluate(() => document.body.innerText);
}

export function done() {
  // Exit without closing the user's browser.
  process.exit(0);
}
