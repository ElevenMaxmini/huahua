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
  levelDefinition: projectModuleUrl('assets/scripts/presentation/domain/level/LevelDefinition.ts'),
  levelSceneRoot: projectModuleUrl('assets/scripts/presentation/level/LevelSceneRoot.ts'),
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
  await sleep(300);
}

async function openLevel(page, patch) {
  await setProgressionState(page, {
    currentPage: 'level',
    tutorialProgress: { completed: true, skipped: true, level2Seen: true },
    ...patch,
  });
  await loadScene(page, 'Level');
  await page.waitForFunction(() => typeof window.__huahuaLevelDebug !== 'undefined', null, { timeout: 10000 });
}

async function readMainLevelDefinition(page, levelIndex) {
  return page.evaluate(
    async ({ urls, index }) => {
      const levelDefinition = await System.import(urls.levelDefinition);
      return levelDefinition.getMainLevelDefinition(index);
    },
    { urls: MODULE_URLS, index: levelIndex },
  );
}

async function mutateLevelComponent(page, methodName, args = []) {
  return page.evaluate(
    async ({ urls, method, callArgs }) => {
      const levelModule = await System.import(urls.levelSceneRoot);
      const scene = window.cc.director.getScene();
      const findDescendant = (root, name) => {
        if (!root) {
          return null;
        }
        if (root.name === name) {
          return root;
        }
        for (const child of root.children) {
          const found = findDescendant(child, name);
          if (found) {
            return found;
          }
        }
        return null;
      };

      const levelRoot = findDescendant(scene, 'LevelRoot');
      const component = levelRoot?.getComponent(levelModule.LevelSceneRoot);
      if (!component || typeof component[method] !== 'function') {
        throw new Error(`Level component method not available: ${method}`);
      }
      const result = component[method](...callArgs);
      return {
        result: result ?? null,
        debug: window.__huahuaLevelDebug ?? null,
      };
    },
    {
      urls: MODULE_URLS,
      method: methodName,
      callArgs: args,
    },
  );
}

async function solveCurrentMainLevel(page) {
  const levelIndex = await page.evaluate(() => {
    const routeIndex = window.__huahuaLevelDebug?.route?.levelIndex;
    if (typeof routeIndex === 'number') {
      return routeIndex;
    }
    return window.__huahuaLevelDebug?.progression?.levelIndex ?? 0;
  });
  const level = await readMainLevelDefinition(page, levelIndex);
  const presetKeys = new Set(level.preset.flowers.map((point) => `${point.row},${point.col}`));
  const targetCells = level.solution.flowers.filter((point) => !presetKeys.has(`${point.row},${point.col}`));

  for (const cell of targetCells) {
    await mutateLevelComponent(page, 'placeFlower', [cell.row, cell.col]);
    await sleep(220);
  }
  await mutateLevelComponent(page, 'checkWin');
  await sleep(300);
}

async function waitForFormalWin(page) {
  await page.waitForFunction(() => {
    return window.__huahuaLevelDebug?.formalWinPending === true || window.__huahuaLevelDebug?.overlay === 'win';
  }, null, { timeout: 10000 });
  await page.waitForFunction(() => window.__huahuaLevelDebug?.overlay === 'win', null, { timeout: 10000 });
  await sleep(240);
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
  await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
  await sleep(1200);

  await openLevel(page, {
    stamina: 6,
    coins: 5,
    totalSunshine: 7,
    lifetimeSunshine: 7,
    levelIndex: 0,
    unlockedLevelCount: 1,
  });
  await solveCurrentMainLevel(page);
  await waitForFormalWin(page);

  const outputPath = path.resolve(OUTPUT_ROOT, 'settlement-overlay-horizontal-resource.png');
  await page.locator('canvas').screenshot({ path: outputPath });
  console.log(outputPath);

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
