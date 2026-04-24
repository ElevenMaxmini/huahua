const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_ROOT = path.resolve(PROJECT_ROOT, 'output', 'codex-captures');
const PREVIEW_URL = 'http://127.0.0.1:7456';

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function projectModuleUrl(relativePath) {
  return pathToFileURL(path.resolve(PROJECT_ROOT, relativePath)).href;
}

const MODULE_URLS = {
  progressionState: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionState.ts'),
  progressionSystems: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionSystems.ts'),
  sceneFlow: projectModuleUrl('assets/scripts/app/SceneFlow.ts'),
};

async function switchToGardenAndSnapshot(page) {
  return page.evaluate(async ({ urls }) => {
    const progressionState = await System.import(urls.progressionState);
    const progressionSystems = await System.import(urls.progressionSystems);
    const original = progressionState.getProgressionState();
    const next = progressionSystems.normalizeProgressionState({
      ...original,
      currentPage: 'garden',
      tutorialProgress: {
        ...original.tutorialProgress,
        completed: true,
        skipped: true,
        level2Seen: true,
      },
    });
    progressionState.setProgressionState(next);
    return original;
  }, { urls: MODULE_URLS });
}

async function waitForEngine(page) {
  await page.waitForFunction(
    () =>
      typeof window.System !== 'undefined' &&
      typeof window.cc !== 'undefined' &&
      !!window.cc?.director,
    null,
    { timeout: 15000 },
  );
  await sleep(800);
}

async function restoreProgressionState(page, originalState) {
  await page.evaluate(
    async ({ urls, state }) => {
      const progressionState = await System.import(urls.progressionState);
      progressionState.setProgressionState(state);
    },
    { urls: MODULE_URLS, state: originalState },
  );
}

async function loadHomeScene(page) {
  await page.evaluate(
    async ({ urls }) => {
      await Promise.all([System.import(urls.sceneFlow), System.import(urls.progressionState)]);
      const sceneFlow = await System.import(urls.sceneFlow);
      sceneFlow.openHomeScene();
    },
    { urls: MODULE_URLS },
  );

  await page.waitForFunction(
    () =>
      !!document.querySelector('canvas') &&
      typeof window.__huahuaHomeDebug !== 'undefined' &&
      !!window.__huahuaHomeDebug?.runtime &&
      window.__huahuaHomeDebug.runtime.currentPage === 'garden',
    null,
    { timeout: 15000 },
  );
  await sleep(1400);
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });

  await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
  await waitForEngine(page);

  const originalState = await switchToGardenAndSnapshot(page);
  try {
    await loadHomeScene(page);
    const outputPath = path.resolve(OUTPUT_ROOT, 'garden-current-preview.png');
    await page.locator('canvas').screenshot({ path: outputPath });
    console.log(outputPath);
  } finally {
    await restoreProgressionState(page, originalState);
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
