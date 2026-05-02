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

async function setProgressionState(page, patch) {
  return page.evaluate(
    async ({ urls, patchState }) => {
      const progressionState = await System.import(urls.progressionState);
      const progressionSystems = await System.import(urls.progressionSystems);
      const base = progressionState.createDefaultProgressionState();
      const next = {
        ...base,
        ...patchState,
        tutorialProgress: {
          ...base.tutorialProgress,
          completed: true,
          skipped: true,
          level2Seen: true,
          ...(patchState.tutorialProgress ?? {}),
        },
        dailyTasks: {
          ...base.dailyTasks,
          ...(patchState.dailyTasks ?? {}),
          progress: {
            ...base.dailyTasks.progress,
            ...(patchState.dailyTasks?.progress ?? {}),
          },
          claimed: {
            ...base.dailyTasks.claimed,
            ...(patchState.dailyTasks?.claimed ?? {}),
          },
        },
        flowerhouseState: {
          ...base.flowerhouseState,
          ...(patchState.flowerhouseState ?? {}),
          progress: {
            ...base.flowerhouseState.progress,
            ...(patchState.flowerhouseState?.progress ?? {}),
          },
          slotPlacements: {
            ...base.flowerhouseState.slotPlacements,
            ...(patchState.flowerhouseState?.slotPlacements ?? {}),
          },
        },
        collectionState: {
          ...base.collectionState,
          ...(patchState.collectionState ?? {}),
          ownedFlowers: {
            ...base.collectionState.ownedFlowers,
            ...(patchState.collectionState?.ownedFlowers ?? {}),
          },
          flowerExp: {
            ...base.collectionState.flowerExp,
            ...(patchState.collectionState?.flowerExp ?? {}),
          },
          fertilizerStock: {
            ...base.collectionState.fertilizerStock,
            ...(patchState.collectionState?.fertilizerStock ?? {}),
          },
          unlockedAtmosphereEffectIds: {
            ...base.collectionState.unlockedAtmosphereEffectIds,
            ...(patchState.collectionState?.unlockedAtmosphereEffectIds ?? {}),
          },
          claimedChests: {
            ...base.collectionState.claimedChests,
            ...(patchState.collectionState?.claimedChests ?? {}),
          },
          challengeProgress: {
            ...base.collectionState.challengeProgress,
            ...(patchState.collectionState?.challengeProgress ?? {}),
          },
          seedPouches: {
            ...base.collectionState.seedPouches,
            ...(patchState.collectionState?.seedPouches ?? {}),
          },
        },
      };
      progressionState.setProgressionState(progressionSystems.normalizeProgressionState(next));
      return progressionState.getProgressionState();
    },
    { urls: MODULE_URLS, patchState: patch },
  );
}

async function loadScene(page, sceneName) {
  await page.evaluate(
    async ({ scene, urls }) => {
      await Promise.all([System.import(urls.sceneFlow), System.import(urls.progressionState)]);
      const director = window.cc.director;
      await new Promise((resolve) => {
        let finished = false;
        const done = () => {
          if (finished) {
            return;
          }
          finished = true;
          resolve();
        };
        director.loadScene(scene, done);
        setTimeout(done, 1600);
      });
    },
    { scene: sceneName, urls: MODULE_URLS },
  );

  await page.waitForFunction(
    (expected) => window.cc?.director?.getScene?.()?.name === expected,
    sceneName,
    { timeout: 10000 },
  );
  await sleep(350);
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
  await sleep(1200);

  await setProgressionState(page, {
    currentPage: 'garden',
    gardenLevel: 3,
    totalSunshine: 5,
    lifetimeSunshine: 60,
    coins: 18,
    stamina: 24,
    unlockedLevelCount: 16,
    levelIndex: 14,
    flowerhouseState: {
      selectedIndex: 1,
      progress: {
        'dawn-yard': 6,
        'terrace-house': 5,
      },
    },
    collectionState: {
      ownedFlowers: {
        'sunbloom-mini': 1,
        'rose-sunrise': 1,
      },
    },
  });

  await loadScene(page, 'Home');
  await page.waitForFunction(() => typeof window.__huahuaHomeDebug !== 'undefined', null, { timeout: 10000 });
  await sleep(500);

  const outputPath = path.resolve(OUTPUT_ROOT, 'garden-theme2-preview.png');
  await page.locator('canvas').screenshot({ path: outputPath });
  console.log(outputPath);

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
