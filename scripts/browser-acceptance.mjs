import { chromium as playwrightChromium } from 'playwright-core';
import fs from 'node:fs/promises';

const executableCandidates = [
  process.env.CHROMIUM_PATH,
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter(Boolean);
let chromiumExecutable;
for (const candidate of executableCandidates) {
  try {
    await fs.access(candidate);
    chromiumExecutable = candidate;
    break;
  } catch {
    // Try the next explicit local browser path.
  }
}
if (!chromiumExecutable) throw new Error('Set CHROMIUM_PATH to a local Chromium or Chrome executable.');

const baseURL = process.env.DEVICESTAGE_URL ?? 'http://127.0.0.1:4173/';
const artifactDir = new URL('../artifacts/browser/', import.meta.url);
await fs.mkdir(artifactDir, { recursive: true });

const results = [];
const failures = [];
const record = (name, passed, detail = '') => {
  results.push({ name, passed, detail });
  if (!passed) failures.push(`${name}${detail ? `: ${detail}` : ''}`);
};
const ensure = (condition, name, detail = '') => {
  record(name, Boolean(condition), detail);
  if (!condition) throw new Error(`${name}${detail ? `: ${detail}` : ''}`);
};

const browser = await playwrightChromium.launch({
  executablePath: chromiumExecutable,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--no-zygote',
    '--single-process',
  ],
});

const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => consoleErrors.push(error.message));

const nav = async (section) => {
  const desktopLink = page.locator(`.ds-sidebar a[href="#/${section}"]`);
  if (await desktopLink.isVisible().catch(() => false)) await desktopLink.click();
  else await page.locator(`.mobile-bottom-nav a[href="#/${section}"]`).click();
  await page.waitForFunction((value) => location.hash.startsWith(`#/${value}`), section);
};

try {
  await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
  await page.locator('#projects-title').waitFor({ state: 'visible', timeout: 15_000 });
  record('Application shell visible immediately', await page.locator('.ds-shell').isVisible());
  await page.getByRole('button', { name: 'Create workspace', exact: true }).first().click();
  const createDialog = page.getByRole('dialog', { name: 'Create prototype workspace' });
  await createDialog.getByLabel('Workspace name').fill('Acceptance workspace');
  await createDialog.getByLabel('Product label').fill('Local manifest test');
  await createDialog.getByRole('button', { name: 'Create workspace', exact: true }).click();
  await page.getByText('Acceptance workspace', { exact: true }).first().waitFor({ state: 'visible' });
  record('A local prototype workspace can be created', true);
  await nav('screens');
  await page.locator('input[accept*=".json"]').setInputFiles({
    name: 'acceptance-screen-manifest.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      title: 'Manifest Acceptance Screen',
      stableName: 'ManifestAcceptanceScreen',
      routePath: '/prototype/manifest-acceptance',
      contentBounds: { x: 0, y: 59, width: 390, height: 751 },
      includesDeviceFrame: false,
      includesSystemChrome: false,
    })),
  });
  await page.getByText('Manifest Acceptance Screen', { exact: true }).first().waitFor({ state: 'visible' });
  record('A JSON screen manifest imports through FileReader', true);
  await page.waitForTimeout(700);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByText('Manifest Acceptance Screen', { exact: true }).first().waitFor({ state: 'visible' });
  record('Created workspace and imported ScreenDefinition survive refresh', true);
  await nav('exports');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Reset DeviceStage demo' }).click();
  await page.waitForTimeout(250);
  await nav('projects');
  await page.locator('.workspace-card').waitFor({ state: 'visible' });
  record('Demo baseline resets to deterministic fictional seed data', await page.getByText('Travel Editor Prototype Showcase').first().isVisible());
  await page.screenshot({ path: new URL('desktop-projects.png', artifactDir).pathname, fullPage: true });
  const seededWorkspaceCard = page.locator('.workspace-card').filter({ hasText: 'Travel Editor Prototype Showcase' }).first();
  await seededWorkspaceCard.getByLabel('Device profile').selectOption('device-iphone-style-430');
  await nav('stage');
  await page.locator('.device-shell[data-internal-width="430"]').waitFor({ state: 'visible' });
  record('Large 430×932 device profile updates the shared shell', true);
  await nav('projects');
  await seededWorkspaceCard.getByLabel('Device profile').selectOption('device-iphone-style-390');
  await nav('stage');
  await page.locator('.device-shell[data-internal-width="390"]').waitFor({ state: 'visible' });
  record('390×844 review profile restores without mutating screen bounds', true);

  const sections = ['projects', 'screens', 'flows', 'stage', 'qa', 'exports'];
  const reached = [];
  for (const section of sections) {
    await nav(section);
    reached.push(locationHash(await page.evaluate(() => location.hash)));
  }
  record('All six workspace routes reachable', reached.length === 6 && sections.every((section) => reached.includes(section)), reached.join(', '));
  const [reviewDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export review package' }).click(),
  ]);
  record('Portable review manifest exports as a local Blob download', reviewDownload.suggestedFilename().endsWith('.json'), reviewDownload.suggestedFilename());

  await nav('stage');
  await page.locator('.device-shell').waitFor({ state: 'visible' });
  const shellInstance = await page.locator('.device-shell').getAttribute('data-shell-instance');
  ensure((await page.locator('.device-shell').count()) === 1, 'One active DeviceShell on presentation board');
  ensure((await page.locator('.system-chrome').count()) === 1, 'One shared SystemChrome before route traversal');
  record('Four flat side sheets and one active runtime', (await page.locator('.ds-screen-sheet').count()) === 4, `sheets=${await page.locator('.ds-screen-sheet').count()}`);

  const primarySteps = [
    ['Create as guest', 'screen-guest-import'],
    ['Choose local media', 'screen-media-picker'],
    ['Add to journey', 'screen-journey-classification'],
    ['Analyze journey', 'screen-ai-analysis'],
    ['Review 4 highlights', 'screen-highlight-folder'],
    ['Build storyline', 'screen-storyline-builder'],
    ['Choose the rhythm', 'screen-music-and-beat'],
    ['Open timeline', 'screen-timeline-editor'],
    ['Ask AI', 'screen-ai-assistant'],
    ['Continue to export', 'screen-export-settings'],
  ];
  const visited = ['screen-launch'];
  for (const [label, screenId] of primarySteps) {
    await page.locator('.device-shell').getByRole('button', { name: label }).click();
    await page.locator(`.device-shell[data-screen-id="${screenId}"]`).waitFor({ state: 'visible' });
    visited.push(screenId);
    ensure((await page.locator('.system-chrome').count()) === 1, `SystemChrome remains single at ${screenId}`);
    ensure((await page.locator('.device-shell').getAttribute('data-shell-instance')) === shellInstance, `DeviceShell instance preserved at ${screenId}`);
  }
  record('Ten application transitions traversed in shared runtime', visited.length === 11, visited.join(' → '));

  await page.locator('.device-shell').getByRole('button', { name: 'Export locally' }).click();
  await page.locator('.ds-stage-live-status').filter({ hasText: /Export is blocked|Navigation blocked/ }).waitFor({ state: 'visible' });
  record('Broken Export destination blocks runtime navigation', (await page.locator('.device-shell').getAttribute('data-screen-id')) === 'screen-export-settings');

  await nav('flows');
  const repairRouteButton = page.getByRole('button', { name: 'Repair route' });
  ensure((await repairRouteButton.count()) === 1, 'Broken Export transition exposed in Flow builder');
  await repairRouteButton.click();
  await page.waitForTimeout(120);
  record('Flow repair removes broken transition state', (await page.getByRole('button', { name: 'Repair route' }).count()) === 0);

  await nav('stage');
  await page.locator('.device-shell[data-screen-id="screen-export-settings"]').waitFor({ state: 'visible' });
  await page.locator('.device-shell').getByRole('button', { name: 'Export locally' }).click();
  await page.locator('.device-shell[data-screen-id="screen-export-receipt"]').waitFor({ state: 'visible' });
  visited.push('screen-export-receipt');
  record('Repaired Export reaches Export Receipt', true);
  record('All twelve seeded screens reached', new Set(visited).size === 12, `unique=${new Set(visited).size}`);

  await nav('screens');
  const timelineRow = page.locator('tbody tr').filter({ hasText: 'Timeline Editor' }).first();
  await timelineRow.click();
  const maskButton = page.getByRole('button', { name: /Mask supplied chrome|Chrome masked/ });
  await maskButton.click();
  await page.getByRole('button', { name: 'Preview in device' }).click();
  await page.locator('.device-shell[data-screen-id="screen-timeline-editor"]').waitFor({ state: 'visible' });
  record('Timeline supplied status chrome masked', (await page.locator('.supplied-status-chrome').count()) === 0);
  record('Shared status bar still present after mask', (await page.locator('.system-chrome').count()) === 1);

  const sideSheetButton = page.getByRole('button', { name: /Load AI Analysis into the active device/ });
  await sideSheetButton.click();
  await page.locator('.device-shell[data-screen-id="screen-ai-analysis"]').waitFor({ state: 'visible' });
  record('Flat side sheet loads definition into center runtime', true);

  const preImmersiveShell = await page.locator('.device-shell').getAttribute('data-shell-instance');
  const preImmersiveScreen = await page.locator('.device-shell').getAttribute('data-screen-id');
  await page.getByRole('button', { name: 'Immersive' }).click();
  await page.locator('.ds-presentation-canvas.is-immersive').waitFor({ state: 'visible' });
  record('Immersive mode uses same DeviceShell instance', (await page.locator('.device-shell').getAttribute('data-shell-instance')) === preImmersiveShell);
  record('Immersive entry preserves current screen', (await page.locator('.device-shell').getAttribute('data-screen-id')) === preImmersiveScreen);
  await page.getByRole('button', { name: 'Exit immersive' }).click();
  await page.locator('.ds-presentation-canvas:not(.is-immersive)').waitFor({ state: 'visible' });
  record('Immersive exit restores presentation board', (await page.locator('.device-shell').getAttribute('data-screen-id')) === preImmersiveScreen);
  await page.screenshot({ path: new URL('desktop-stage.png', artifactDir).pathname, fullPage: true });

  await nav('qa');
  const topFinding = page.locator('.ds-qa-finding-card').filter({ hasText: 'AI action enters the top safe area' }).first();
  const inspectTopFinding = topFinding.getByRole('button', { name: 'Inspect', exact: true });
  if (await inspectTopFinding.isVisible().catch(() => false)) await inspectTopFinding.click();
  const topApprove = topFinding.getByRole('button', { name: 'Approve checkpoint' });
  record('QA blocks approval before passing retest', !(await topApprove.isEnabled()));
  await page.getByRole('button', { name: 'Fix top inset' }).click();
  await topFinding.getByRole('button', { name: 'Repair note' }).click();
  await topFinding.getByLabel('Repair note').fill('Move the AI action below DeviceProfile.topInset; preserve the shared SystemChrome.');
  await topFinding.getByRole('button', { name: 'Add repair note' }).click();
  record('Repair note does not pass finding', (await topFinding.getAttribute('data-state')) === 'repair_planned');
  await topFinding.getByRole('button', { name: 'Ready for retest' }).click();
  await topFinding.getByRole('button', { name: 'Retest', exact: true }).click();
  await page.waitForTimeout(700);
  record('Safe-area finding passes only after current retest', (await topFinding.getAttribute('data-state')) === 'passed');

  const exportFinding = page.locator('.ds-qa-finding-card').filter({ hasText: 'Export destination is broken' }).first();
  if ((await exportFinding.getAttribute('data-state')) !== 'ready_for_retest') {
    await exportFinding.getByRole('button', { name: 'Repair note' }).click();
    await exportFinding.getByLabel('Repair note').fill('Route transition now targets registered Export Receipt screen.');
    await exportFinding.getByRole('button', { name: 'Add repair note' }).click();
    await exportFinding.getByRole('button', { name: 'Ready for retest' }).click();
  }
  await exportFinding.getByRole('button', { name: 'Retest', exact: true }).click();
  await page.waitForTimeout(700);
  record('Repaired Export transition passes deterministic retest', (await exportFinding.getAttribute('data-state')) === 'passed');

  const touchFinding = page.locator('.ds-qa-finding-card').filter({ hasText: 'AI approval target is 30 × 30' }).first();
  await page.getByRole('button', { name: 'Set target 44×44' }).click();
  if ((await touchFinding.getAttribute('data-state')) !== 'ready_for_retest') {
    await touchFinding.getByRole('button', { name: 'Ready for retest' }).click();
  }
  await touchFinding.getByRole('button', { name: 'Retest', exact: true }).click();
  await page.waitForTimeout(700);
  record('44×44 touch-target repair passes retest', (await touchFinding.getAttribute('data-state')) === 'passed');

  const parityFinding = page.locator('.ds-qa-finding-card').filter({ hasText: 'Presentation state diverges from immersive state' }).first();
  await page.getByRole('button', { name: 'Align runtime state' }).click();
  await parityFinding.getByRole('button', { name: 'Repair note' }).click();
  await parityFinding.getByLabel('Repair note').fill('Align presentation and immersive snapshots to the active shared runtime object.');
  await parityFinding.getByRole('button', { name: 'Add repair note' }).click();
  await parityFinding.getByRole('button', { name: 'Ready for retest' }).click();
  await parityFinding.getByRole('button', { name: 'Retest', exact: true }).click();
  await page.waitForTimeout(700);
  record('Presentation/runtime parity repair passes retest', (await parityFinding.getAttribute('data-state')) === 'passed');

  await page.getByRole('button', { name: 'Enable Reduced Motion' }).click();
  const motionFinding = page.locator('.ds-qa-finding-card').filter({ hasText: 'Flow traversal still depends on motion' }).first();
  if ((await motionFinding.getAttribute('data-state')) !== 'ready_for_retest') {
    await motionFinding.getByRole('button', { name: 'Repair note' }).click();
    await motionFinding.getByLabel('Repair note').fill('Use immediate selection, opacity-only inspectors, and non-animated deterministic playback when Reduced Motion is enabled.');
    await motionFinding.getByRole('button', { name: 'Add repair note' }).click();
    await motionFinding.getByRole('button', { name: 'Ready for retest' }).click();
  }
  await motionFinding.getByRole('button', { name: 'Retest', exact: true }).click();
  await page.waitForTimeout(700);
  record('Reduced Motion finding passes with tasks preserved', (await motionFinding.getAttribute('data-state')) === 'passed');
  await page.screenshot({ path: new URL('desktop-qa.png', artifactDir).pathname, fullPage: true });

  await nav('flows');
  await page.getByRole('button', { name: 'Run flow' }).click();
  await page.waitForFunction(() => document.querySelector('.playback-bar .badge')?.textContent?.includes('passed'), null, { timeout: 8_000 });
  record('Complete deterministic travel-editor flow passes after route repair', true);

  await nav('stage');
  if ((await page.locator('.device-shell').getAttribute('data-screen-id')) !== 'screen-launch') {
    const returnButton = page.locator('.device-shell').getByRole('button', { name: 'Return to launch' });
    if (await returnButton.isVisible().catch(() => false)) await returnButton.press('Enter');
    else await page.getByRole('button', { name: /Load Launch into the active device/ }).press('Enter');
  }
  await page.locator('.device-shell[data-screen-id="screen-launch"]').waitFor({ state: 'visible' });
  const keyboardSteps = [...primarySteps, ['Export locally', 'screen-export-receipt']];
  for (const [label, screenId] of keyboardSteps) {
    await page.locator('.device-shell').getByRole('button', { name: label }).press('Enter');
    await page.locator(`.device-shell[data-screen-id="${screenId}"]`).waitFor({ state: 'visible' });
  }
  record('Primary twelve-screen workflow completes with keyboard activation', true);

  await page.waitForTimeout(800);
  const refreshScreen = await page.locator('.device-shell').getAttribute('data-screen-id');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.device-shell').waitFor({ state: 'visible' });
  record('Refresh restores workspace route and current screen', (await page.locator('.device-shell').getAttribute('data-screen-id')) === refreshScreen, `screen=${refreshScreen}`);

  await context.setOffline(true);
  await page.waitForTimeout(120);
  record('Offline banner appears', await page.getByText('Working offline').isVisible());
  await nav('flows');
  record('Routes remain usable offline', locationHash(await page.evaluate(() => location.hash)) === 'flows');
  await nav('qa');
  record('QA evidence remains usable offline', await page.locator('.ds-qa-lab').isVisible());
  await context.setOffline(false);
  await page.waitForTimeout(120);

  const responsive = [
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1440, height: 900 },
  ];
  let mobileNavigationVisible = false;
  for (const viewport of responsive) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await nav('stage');
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, inner: window.innerWidth }));
    record(`${viewport.name} has no page-level horizontal overflow`, overflow.width <= overflow.inner + 1, `${overflow.width}/${overflow.inner}`);
    record(`${viewport.name} preserves internal device coordinates`, (await page.locator('.device-shell').getAttribute('data-internal-width')) === '390');
    if (viewport.name === 'mobile') mobileNavigationVisible = await page.locator('.mobile-bottom-nav').isVisible();
    await page.screenshot({ path: new URL(`${viewport.name}-stage.png`, artifactDir).pathname, fullPage: false });
  }
  record('Mobile bottom navigation visible', mobileNavigationVisible);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${baseURL}#/stage`, { waitUntil: 'domcontentloaded' });
  await page.locator('.device-shell').waitFor({ state: 'visible' });
  const duration = await page.locator('.ds-screen-sheet').first().evaluate((element) => getComputedStyle(element).transitionDuration);
  record('prefers-reduced-motion removes spatial transition duration', ['0.00001s', '1e-05s', '0s', '0.01ms'].includes(duration), duration);
  const reducedSide = page.getByRole('button', { name: /Load .* into the active device/ }).first();
  await reducedSide.press('Enter');
  record('Screen selection remains operable with Reduced Motion', true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  record('No blocking console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
} catch (error) {
  failures.push(error instanceof Error ? error.stack ?? error.message : String(error));
} finally {
  await fs.writeFile(
    new URL('acceptance-results.json', artifactDir),
    JSON.stringify({ testedAt: new Date().toISOString(), baseURL, results, consoleErrors, failures }, null, 2),
  );
  await context.close();
  await browser.close();
}

console.log(JSON.stringify({ passed: failures.length === 0, checks: results.length, failures, consoleErrors }, null, 2));
if (failures.length) process.exitCode = 1;

function locationHash(hash) {
  return hash.replace(/^#\//, '').split(/[/?]/)[0];
}
