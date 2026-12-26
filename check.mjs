import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const origin = 'https://websitewithads.com';
const profile = await mkdtemp(join(tmpdir(), 'website-with-ads-'));
const viewport = { width: 1280, height: 900 };
const externalOrigins = new Set();
const runs = [];
let context;

try {
  context = await chromium.launchPersistentContext(profile, {
    viewport,
    serviceWorkers: 'block',
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-mock-keychain', '--password-store=basic'],
  });
  await context.route('**/*', route => {
    const requestOrigin = new URL(route.request().url()).origin;
    if (requestOrigin === origin) return route.continue();
    externalOrigins.add(requestOrigin);
    return route.abort();
  });
  await context.addInitScript(siteOrigin => {
    if (location.origin === siteOrigin) localStorage.setItem('site-analytics-choice', 'no');
  }, origin);
  const page = await context.newPage();
  for (const [mode, expected] of [['sample', 'filled'], ['blocked', 'disabled']]) {
    const url = `${origin}/en/?mode=${mode}`;
    const response = await page.goto(url, { waitUntil: 'load', timeout: 25_000 });
    assert.ok(response?.ok(), `Could not load ${url}`);
    await page.waitForFunction(() => {
      const slots = [...document.querySelectorAll('.display-area[data-state]')];
      return slots.length === 4 && slots.every(slot => slot.dataset.state !== 'pending');
    }, null, { timeout: 5_000 });
    const states = await page.locator('.display-area[data-state]').evaluateAll(
      slots => slots.map(slot => ({ placement: slot.dataset.label, state: slot.dataset.state })),
    );
    assert.deepEqual(states.map(slot => slot.state), Array(4).fill(expected));
    runs.push({ url, mode, states });
  }
  assert.deepEqual([...externalOrigins], [], 'Unexpected external requests during simulation');
  const report = { simulation: true, checkedAt: new Date().toISOString(), viewport, runs };
  console.log(JSON.stringify(report, null, 2));
} finally {
  try { await context?.close(); }
  finally { await rm(profile, { recursive: true, force: true }); }
}
