import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';

const candidates = [
  process.env.CHROMIUM_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter(Boolean);
let executablePath;
for (const candidate of candidates) {
  try {
    await fs.access(candidate);
    executablePath = candidate;
    break;
  } catch {
    // Continue through explicit local paths.
  }
}
if (!executablePath) throw new Error('Set CHROMIUM_PATH to a local Chromium or Chrome executable.');

const baseURL = process.env.DEVICESTAGE_URL ?? 'http://127.0.0.1:4174/';
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote', '--single-process'],
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
const page = await context.newPage();

try {
  await page.goto(`${baseURL}#/projects`, { waitUntil: 'networkidle' });
  await page.locator('#projects-title').waitFor({ state: 'visible' });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle' });
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#projects-title').waitFor({ state: 'visible', timeout: 10_000 });
  const cacheNames = await page.evaluate(() => caches.keys());
  console.log(JSON.stringify({ passed: true, offlineReload: true, cacheNames }, null, 2));
} finally {
  await context.setOffline(false).catch(() => undefined);
  await context.close();
  await browser.close();
}
