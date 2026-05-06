const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, '..');
const OUTPUT_ROOT = path.resolve(WORKSPACE_ROOT, 'output', 'front-regression-checklist');
const PREVIEW_URL = 'http://127.0.0.1:7456';

function projectModuleUrl(relativePath) {
  return pathToFileURL(path.resolve(PROJECT_ROOT, relativePath)).href;
}

const MODULE_URLS = {
  progressionState: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionState.ts'),
  progressionSystems: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionSystems.ts'),
  sceneFlow: projectModuleUrl('assets/scripts/app/SceneFlow.ts'),
  levelDefinition: projectModuleUrl('assets/scripts/presentation/domain/level/LevelDefinition.ts'),
  homeSceneRoot: projectModuleUrl('assets/scripts/presentation/home/HomeSceneRoot.ts'),
  levelSceneRoot: projectModuleUrl('assets/scripts/presentation/level/LevelSceneRoot.ts'),
};

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assertCondition(condition, message, details = undefined) {
  if (!condition) {
    const error = new Error(message);
    if (details !== undefined) {
      error.details = details;
    }
    throw error;
  }
}

async function importModuleMap(page) {
  return page.evaluate(async (urls) => {
    const entries = await Promise.all(
      Object.entries(urls).map(async ([key, url]) => [key, await System.import(url)]),
    );
    const modules = Object.fromEntries(entries);
    return {
      progressionStateKeys: Object.keys(modules.progressionState).sort(),
      progressionSystemsKeys: Object.keys(modules.progressionSystems).sort(),
      levelDefinitionKeys: Object.keys(modules.levelDefinition).sort(),
    };
  }, MODULE_URLS);
}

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

async function loadScene(page, sceneName, waitForKind) {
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

  if (waitForKind === 'home') {
    await page.waitForFunction(() => {
      return window.cc?.director?.getScene?.()?.name === 'Home' && typeof window.__huahuaHomeDebug !== 'undefined';
    }, null, { timeout: 10000 });
  } else if (waitForKind === 'level') {
    await page.waitForFunction(() => {
      return window.cc?.director?.getScene?.()?.name === 'Level' && typeof window.__huahuaLevelDebug !== 'undefined';
    }, null, { timeout: 10000 });
  } else {
    await page.waitForFunction(
      (expected) => window.cc?.director?.getScene?.()?.name === expected,
      sceneName,
      { timeout: 10000 },
    );
  }

  await sleep(250);
}

async function openHome(page, patch) {
  await setProgressionState(page, {
    currentPage: 'home',
    tutorialProgress: { completed: true, skipped: true, level2Seen: true },
    ...patch,
  });
  await loadScene(page, 'Home', 'home');
}

async function openLevel(page, patch) {
  await setProgressionState(page, {
    currentPage: 'level',
    tutorialProgress: { completed: true, skipped: true, level2Seen: true },
    ...patch,
  });
  await loadScene(page, 'Level', 'level');
}

async function getHomeSnapshot(page) {
  return page.evaluate(async (urls) => {
    const homeModule = await System.import(urls.homeSceneRoot);
    const scene = window.cc.director.getScene();
    const getUiTransform = (node) => node?.getComponent?.('cc.UITransform') ?? node?._uiProps?._uiTransformComp ?? null;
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
    const homeRoot = findDescendant(scene, 'HomeRoot');
    if (!homeRoot) {
      throw new Error('HomeRoot not found');
    }
    const component = homeRoot.getComponent(homeModule.HomeSceneRoot);
    const canvasNode = component.canvasNode ?? findDescendant(homeRoot, 'Canvas');
    if (!canvasNode) {
      throw new Error('Home canvas not found');
    }
    const canvasTransform = getUiTransform(canvasNode);
    if (!canvasTransform) {
      throw new Error('Home canvas UITransform not found');
    }
    const domCanvas = document.querySelector('canvas');
    const domRect = domCanvas.getBoundingClientRect();
    const toCanvasRect = (node) => {
      if (!node) {
        return null;
      }
      const transform = getUiTransform(node);
      if (!transform) {
        return null;
      }
      const centerWorld = transform.convertToWorldSpaceAR(new window.cc.Vec3(0, 0, 0));
      const centerCanvas = canvasTransform.convertToNodeSpaceAR(centerWorld);
      return {
        x: Math.round(centerCanvas.x + canvasTransform.contentSize.width / 2 - transform.contentSize.width / 2),
        y: Math.round(canvasTransform.contentSize.height / 2 - centerCanvas.y - transform.contentSize.height / 2),
        width: Math.round(transform.contentSize.width),
        height: Math.round(transform.contentSize.height),
      };
    };
    return {
      scene: scene.name,
      debug: window.__huahuaHomeDebug,
      homeStatActionRects: component.homeStatActionRects || [],
      canvasSize: {
        width: canvasTransform.contentSize.width,
        height: canvasTransform.contentSize.height,
      },
      domRect: {
        left: domRect.left,
        top: domRect.top,
        width: domRect.width,
        height: domRect.height,
      },
      rects: {
        header: toCanvasRect(component.headerRoot),
        currency: toCanvasRect(component.currencyRoot),
        hero: toCanvasRect(component.gardenHeroRoot),
        tabs: toCanvasRect(component.chapterTabsRoot),
        levelRail: toCanvasRect(component.levelRailRoot),
        reward: toCanvasRect(component.rewardPreviewRoot),
        hint: toCanvasRect(component.lockedHintRoot),
        primary: toCanvasRect(component.primaryActionRoot),
        overlay: toCanvasRect(component.overlayRoot),
      },
      headerActions: component.headerActionRects || [],
      tabs: component.tabRects,
    };
  }, MODULE_URLS);
}

async function getLevelSnapshot(page) {
  return page.evaluate(async (urls) => {
    const levelModule = await System.import(urls.levelSceneRoot);
    const scene = window.cc.director.getScene();
    const getUiTransform = (node) => node?.getComponent?.('cc.UITransform') ?? node?._uiProps?._uiTransformComp ?? null;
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
    if (!levelRoot) {
      throw new Error('LevelRoot not found');
    }
    const component = levelRoot.getComponent(levelModule.LevelSceneRoot);
    const canvasNode = component.canvasNode ?? findDescendant(levelRoot, 'Canvas');
    if (!canvasNode) {
      throw new Error('Level canvas not found');
    }
    const canvasTransform = getUiTransform(canvasNode);
    if (!canvasTransform) {
      throw new Error('Level canvas UITransform not found');
    }
    const overlayRoot = component.overlayRoot;
    const overlayRect = overlayRoot && getUiTransform(overlayRoot)
      ? (() => {
          const transform = getUiTransform(overlayRoot);
          const centerWorld = transform.convertToWorldSpaceAR(new window.cc.Vec3(0, 0, 0));
          const centerCanvas = canvasTransform.convertToNodeSpaceAR(centerWorld);
          return {
            x: Math.round(centerCanvas.x + canvasTransform.contentSize.width / 2 - transform.contentSize.width / 2),
            y: Math.round(canvasTransform.contentSize.height / 2 - centerCanvas.y - transform.contentSize.height / 2),
            width: Math.round(transform.contentSize.width),
            height: Math.round(transform.contentSize.height),
          };
        })()
      : null;
    const domCanvas = document.querySelector('canvas');
    const domRect = domCanvas.getBoundingClientRect();
    return {
      scene: scene.name,
      debug: window.__huahuaLevelDebug,
      canvasSize: {
        width: canvasTransform.contentSize.width,
        height: canvasTransform.contentSize.height,
      },
      domRect: {
        left: domRect.left,
        top: domRect.top,
        width: domRect.width,
        height: domRect.height,
      },
      overlayRect,
    };
  }, MODULE_URLS);
}

function canvasPointToPagePoint(metrics, point) {
  const scaleX = metrics.domRect.width / metrics.canvasSize.width;
  const scaleY = metrics.domRect.height / metrics.canvasSize.height;
  return {
    x: metrics.domRect.left + point.x * scaleX,
    y: metrics.domRect.top + point.y * scaleY,
  };
}

function rectCenter(rect) {
  return {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  };
}

async function clickCanvasPoint(page, metrics, point, options = {}) {
  const pagePoint = canvasPointToPagePoint(metrics, point);
  await page.mouse.click(pagePoint.x, pagePoint.y, options);
}

async function doubleClickCanvasPoint(page, metrics, point) {
  const pagePoint = canvasPointToPagePoint(metrics, point);
  await page.mouse.dblclick(pagePoint.x, pagePoint.y, { delay: 70 });
}

async function saveCanvasScreenshot(page, filePath) {
  ensureDir(path.dirname(filePath));
  await page.locator('canvas').screenshot({ path: filePath });
}

async function readProgressionState(page) {
  return page.evaluate(async (urls) => {
    const progressionState = await System.import(urls.progressionState);
    return progressionState.getProgressionState();
  }, MODULE_URLS);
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

async function mutateHomeComponent(page, methodName, args = []) {
  return page.evaluate(
    async ({ urls, method, callArgs }) => {
      const homeModule = await System.import(urls.homeSceneRoot);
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

      const homeRoot = findDescendant(scene, 'HomeRoot');
      const component = homeRoot?.getComponent(homeModule.HomeSceneRoot);
      if (!component || typeof component[method] !== 'function') {
        throw new Error(`Home component method not available: ${method}`);
      }
      const result = component[method](...callArgs);
      return {
        result: result ?? null,
        debug: window.__huahuaHomeDebug ?? null,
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
  await sleep(220);
}

async function triggerFormalFail(page) {
  const progress = await readProgressionState(page);
  const level = await readMainLevelDefinition(page, progress.levelIndex);
  const solutionKeys = new Set(level.solution.flowers.map((point) => `${point.row},${point.col}`));
  const presetKeys = new Set(level.preset.flowers.map((point) => `${point.row},${point.col}`));
  const wrongCells = [];
  for (let row = 0; row < level.board.rows; row += 1) {
    for (let col = 0; col < level.board.cols; col += 1) {
      if (!solutionKeys.has(`${row},${col}`) && !presetKeys.has(`${row},${col}`)) {
        wrongCells.push({ row, col });
      }
    }
  }

  assertCondition(wrongCells.length >= 3, 'Expected at least 3 wrong cells for fail scenario', { wrongCells, level });

  for (const cell of wrongCells.slice(0, 3)) {
    await mutateLevelComponent(page, 'placeFlower', [cell.row, cell.col]);
    await sleep(260);
  }
}

async function tapLevelOverlay(page) {
  await mutateLevelComponent(page, 'handleOverlayTap');
  await sleep(260);
}

async function clickHeaderStat(page, snapshot, key) {
  const statRect = (snapshot.homeStatActionRects || []).find((entry) => entry.key === key) || null;
  assertCondition(statRect, `Expected header stat rect for ${key}`, snapshot.debug);
  const parentRect = snapshot.rects.currency;
  assertCondition(parentRect, 'Currency rect should exist for header stat interaction', snapshot.rects);
  await clickCanvasPoint(page, snapshot, rectCenter(toCanvasRect(parentRect, statRect.rect)));
  await sleep(260);
}

async function waitForLevelOverlay(page, overlayName) {
  await page.waitForFunction(
    (name) => window.__huahuaLevelDebug?.overlay === name,
    overlayName,
    { timeout: 10000 },
  );
  await sleep(180);
}

async function waitForFormalWin(page) {
  await page.waitForFunction(() => {
    return window.__huahuaLevelDebug?.formalWinPending === true || window.__huahuaLevelDebug?.overlay === 'win';
  }, null, { timeout: 10000 });
  await page.waitForFunction(() => window.__huahuaLevelDebug?.overlay === 'win', null, { timeout: 10000 });
  await sleep(200);
}

async function waitForChallengeWin(page) {
  await page.waitForFunction(() => {
    return window.__huahuaLevelDebug?.formalWinPending === true || window.__huahuaLevelDebug?.overlay === 'challenge-win';
  }, null, { timeout: 10000 });
  await page.waitForFunction(() => window.__huahuaLevelDebug?.overlay === 'challenge-win', null, { timeout: 10000 });
  await sleep(200);
}

function computeHomeLayoutIssues(snapshot) {
  const issues = [];
  const hint = snapshot.rects.hint;
  const primary = snapshot.rects.primary;
  if (hint && primary && hint.y + hint.height > primary.y + 2) {
    issues.push('hint overlaps primary');
  }
  return issues;
}

function findTabRect(snapshot, key) {
  return (snapshot.tabs || []).find((tab) => tab.key === key) || null;
}

function findHeaderActionRect(snapshot, key) {
  return (snapshot.headerActions || []).find((action) => action.key === key) || null;
}

function toCanvasRect(parentRect, localRect) {
  return {
    x: parentRect.x + localRect.x,
    y: parentRect.y + localRect.y,
    width: localRect.width,
    height: localRect.height,
  };
}

async function runScenario(results, name, fn) {
  const startedAt = new Date().toISOString();
  try {
    const details = await fn();
    results.push({
      name,
      status: 'passed',
      startedAt,
      finishedAt: new Date().toISOString(),
      details,
    });
  } catch (error) {
    results.push({
      name,
      status: 'failed',
      startedAt,
      finishedAt: new Date().toISOString(),
      error: {
        message: error.message,
        stack: error.stack,
        details: error.details ?? null,
      },
    });
  }
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
  const consoleMessages = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (message) => {
    consoleMessages.push({
      type: message.type(),
      text: message.text(),
    });
  });
  page.on('pageerror', (error) => {
    pageErrors.push({
      message: error.message,
      stack: error.stack,
    });
  });
  page.on('requestfailed', (request) => {
    failedRequests.push({
      url: request.url(),
      method: request.method(),
      errorText: request.failure()?.errorText ?? 'unknown',
    });
  });

  const results = [];

  try {
    await page.goto(PREVIEW_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2500);
    const moduleInfo = await importModuleMap(page);

    await runScenario(results, 'home_low_stamina_block', async () => {
      await openHome(page, {
        stamina: 2,
        coins: 9,
        totalSunshine: 6,
        lifetimeSunshine: 6,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });
      const snapshotBefore = await getHomeSnapshot(page);
      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await sleep(350);
      const snapshotAfter = await getHomeSnapshot(page);
      const progression = await readProgressionState(page);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-low-stamina-block.png');
      await saveCanvasScreenshot(page, screenshotPath);

      assertCondition(snapshotAfter.scene === 'Home', 'Home low stamina click should stay in Home scene', snapshotAfter);
      assertCondition(snapshotAfter.debug.overlayKind === 'staminaRecover', 'Home low stamina should open stamina recover overlay', snapshotAfter.debug);
      assertCondition(progression.stamina === 2, 'Low stamina flow should not consume stamina', progression);

      return {
        screenshotPath,
        overlayKind: snapshotAfter.debug.overlayKind,
        overlayText: snapshotAfter.debug.overlayText,
        stamina: progression.stamina,
      };
    });

    await runScenario(results, 'home_stamina_pill_opens_recover_overlay', async () => {
      await openHome(page, {
        stamina: 18,
        coins: 16,
        totalSunshine: 12,
        lifetimeSunshine: 12,
        levelIndex: 2,
        unlockedLevelCount: 3,
      });
      const snapshotBefore = await getHomeSnapshot(page);
      await clickHeaderStat(page, snapshotBefore, 'stamina');
      const snapshotAfter = await getHomeSnapshot(page);
      const progression = await readProgressionState(page);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-stamina-pill-overlay.png');
      await saveCanvasScreenshot(page, screenshotPath);

      assertCondition(snapshotAfter.scene === 'Home', 'Stamina pill tap should stay in Home scene', snapshotAfter);
      assertCondition(snapshotAfter.debug.overlayKind === 'staminaRecover', 'Stamina pill tap should open stamina recover overlay', snapshotAfter.debug);
      assertCondition(progression.stamina === 18, 'Opening stamina recover from the pill should not change stamina immediately', progression);

      return {
        screenshotPath,
        overlayKind: snapshotAfter.debug.overlayKind,
        currentPage: snapshotAfter.debug.currentPage,
        stamina: progression.stamina,
      };
    });

    await runScenario(results, 'home_daily_task_claimable_badge', async () => {
      await openHome(page, {
        stamina: 12,
        coins: 5,
        totalSunshine: 12,
        lifetimeSunshine: 12,
        levelIndex: 2,
        unlockedLevelCount: 3,
        dailyTasks: {
          progress: {
            clear_levels: 3,
            collect_sun: 12,
            perfect_clear: 1,
          },
          claimed: {
            clear_levels: false,
            collect_sun: false,
            perfect_clear: false,
          },
        },
      });
      const snapshot = await getHomeSnapshot(page);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-daily-task-claimable-badge.png');
      await saveCanvasScreenshot(page, screenshotPath);

      assertCondition(
        snapshot.debug.guidanceBadges?.dailyTaskClaimable === true,
        'Completed daily tasks should mark the home task card with a claimable badge',
        snapshot.debug.guidanceBadges,
      );

      return {
        screenshotPath,
        guidanceBadges: snapshot.debug.guidanceBadges,
        claimableReward: snapshot.debug.runtime.dailyTask.claimableReward,
      };
    });

    await runScenario(results, 'stamina_recover_garden_completion_badge', async () => {
      await openHome(page, {
        stamina: 2,
        coins: 10,
        totalSunshine: 54,
        lifetimeSunshine: 54,
        levelIndex: 10,
        unlockedLevelCount: 11,
        flowerhouseState: {
          selectedIndex: 0,
          selectedThemeCardId: 'dawn-yard-classic',
          themeCardProgress: {
            'dawn-yard-classic': {
              unlockedBatchCount: 3,
              lastUnlockedBatchId: null,
            },
          },
          currentLightingThemeCardIds: {
            'dawn-yard': 'dawn-yard-classic',
          },
        },
      });
      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await sleep(350);
      const snapshot = await getHomeSnapshot(page);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'stamina-recover-garden-completion-badge.png');
      await saveCanvasScreenshot(page, screenshotPath);

      assertCondition(snapshot.debug.overlayKind === 'staminaRecover', 'Expected stamina recover overlay', snapshot.debug);
      assertCondition(
        snapshot.debug.guidanceBadges?.staminaGardenCompletionAlert === true,
        'Stamina recover overlay should badge the flowerhouse action when current sunshine can complete the illustration',
        snapshot.debug.guidanceBadges,
      );

      return {
        screenshotPath,
        guidanceBadges: snapshot.debug.guidanceBadges,
        gardenPage: {
          litNodeCount: snapshot.debug.runtime.gardenPage.litNodeCount,
          totalNodeCount: snapshot.debug.runtime.gardenPage.totalNodeCount,
          totalSunshine: snapshot.debug.runtime.totalSunshine,
        },
      };
    });

    await runScenario(results, 'home_low_stamina_recover_enters_level', async () => {
      await openHome(page, {
        stamina: 2,
        coins: 20,
        totalSunshine: 8,
        lifetimeSunshine: 8,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });
      const snapshotBefore = await getHomeSnapshot(page);
      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await sleep(350);
      const overlaySnapshot = await getHomeSnapshot(page);
      assertCondition(overlaySnapshot.debug.overlayKind === 'staminaRecover', 'Low stamina start-level flow should show recover overlay before recovery', overlaySnapshot.debug);

      await mutateHomeComponent(page, 'recoverStaminaAndMaybeStartLevel');
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Level' && typeof window.__huahuaLevelDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);
      const levelSnapshot = await getLevelSnapshot(page);
      const progression = await readProgressionState(page);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-low-stamina-recover-enters-level.png');
      await saveCanvasScreenshot(page, screenshotPath);

      assertCondition(levelSnapshot.scene === 'Level', 'Recovering stamina for start-level should enter Level scene', levelSnapshot);
      assertCondition(progression.currentPage === 'level', 'Recovering stamina for start-level should persist level currentPage', progression);
      assertCondition(progression.stamina === 5, 'Recovering 6 stamina then entering level should leave 5 stamina', progression);

      return {
        screenshotPath,
        beforeOverlay: snapshotBefore.debug.overlayKind,
        afterOverlay: overlaySnapshot.debug.overlayKind,
        progression: {
          currentPage: progression.currentPage,
          stamina: progression.stamina,
          levelIndex: progression.levelIndex,
        },
      };
    });

    await runScenario(results, 'home_daily_reward_claim', async () => {
      const initialState = await openHome(page, {
        stamina: 20,
        coins: 7,
        totalSunshine: 5,
        lifetimeSunshine: 5,
        levelIndex: 2,
        unlockedLevelCount: 3,
        dailyTasks: {
          progress: {
            clear_levels: 3,
            collect_sun: 12,
            perfect_clear: 1,
          },
          claimed: {
            clear_levels: false,
            collect_sun: false,
            perfect_clear: false,
          },
        },
      });
      void initialState;

      const summaryBefore = await page.evaluate(async (urls) => {
        const progressionState = await System.import(urls.progressionState);
        const progressionSystems = await System.import(urls.progressionSystems);
        const progress = progressionState.getProgressionState();
        return {
          summary: progressionSystems.buildDailyTaskSummary(progress),
          progress,
        };
      }, MODULE_URLS);

      const snapshotBefore = await getHomeSnapshot(page);
      await mutateHomeComponent(page, 'handleRewardTap');
      await sleep(450);
      const snapshotAfter = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-daily-reward-claim.png');
      await saveCanvasScreenshot(page, screenshotPath);

      const reward = summaryBefore.summary.claimableReward;
      assertCondition(reward.count === 3, 'Expected three claimable daily rewards before claiming', summaryBefore);
      assertCondition(snapshotAfter.debug.overlayKind === 'reward', 'Claiming daily reward should show reward overlay', snapshotAfter.debug);
      assertCondition(
        progressionAfter.coins === summaryBefore.progress.coins + reward.rewardCoin,
        'Coins should increase after claiming reward',
        { before: summaryBefore.progress, after: progressionAfter, reward },
      );
      assertCondition(
        progressionAfter.totalSunshine === summaryBefore.progress.totalSunshine + reward.rewardSun,
        'Sunshine should increase after claiming reward',
        { before: summaryBefore.progress, after: progressionAfter, reward },
      );
      assertCondition(
        progressionAfter.stamina === Math.min(summaryBefore.progress.maxStamina, summaryBefore.progress.stamina + reward.rewardStamina),
        'Stamina should increase after claiming reward',
        { before: summaryBefore.progress, after: progressionAfter, reward },
      );
      assertCondition(
        progressionAfter.dailyTasks.claimed.clear_levels &&
          progressionAfter.dailyTasks.claimed.collect_sun &&
          progressionAfter.dailyTasks.claimed.perfect_clear,
        'Claiming reward should mark all completed tasks as claimed',
        progressionAfter.dailyTasks,
      );

      return {
        screenshotPath,
        reward,
        after: {
          coins: progressionAfter.coins,
          totalSunshine: progressionAfter.totalSunshine,
          stamina: progressionAfter.stamina,
        },
      };
    });

    await runScenario(results, 'formal_win_low_stamina_returns_home', async () => {
      await openLevel(page, {
        stamina: 2,
        coins: 10,
        totalSunshine: 4,
        lifetimeSunshine: 4,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });
      await solveCurrentMainLevel(page);
      await waitForFormalWin(page);
      const winSnapshot = await getLevelSnapshot(page);
      const levelShot = path.resolve(OUTPUT_ROOT, 'formal-win-low-stamina-overlay.png');
      await saveCanvasScreenshot(page, levelShot);

      await tapLevelOverlay(page);
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Home', null, { timeout: 10000 });
      await page.waitForFunction(() => typeof window.__huahuaHomeDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);
      const homeSnapshot = await getHomeSnapshot(page);
      const progression = await readProgressionState(page);
      const homeShot = path.resolve(OUTPUT_ROOT, 'formal-win-low-stamina-home.png');
      await saveCanvasScreenshot(page, homeShot);

      assertCondition(homeSnapshot.scene === 'Home', 'Win next-level fallback should route back to Home', homeSnapshot);
      assertCondition(progression.currentPage === 'home', 'Fallback should update currentPage to home', progression);
      assertCondition(progression.unlockedLevelCount >= 2, 'Winning the level should unlock the next level before returning Home', progression);
      assertCondition(progression.coins > 10, 'Winning the level should still settle coins before returning Home', progression);
      assertCondition(progression.totalSunshine > 4, 'Winning the level should still settle sunshine before returning Home', progression);

      return {
        levelShot,
        homeShot,
        progression: {
          currentPage: progression.currentPage,
          levelIndex: progression.levelIndex,
          stamina: progression.stamina,
          coins: progression.coins,
          totalSunshine: progression.totalSunshine,
        },
      };
    });

    await runScenario(results, 'formal_fail_restart_from_home_entry', async () => {
      await openHome(page, {
        stamina: 9,
        coins: 3,
        totalSunshine: 2,
        lifetimeSunshine: 2,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });
      const homeBefore = await getHomeSnapshot(page);
      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Level', null, { timeout: 10000 });
      await page.waitForFunction(() => typeof window.__huahuaLevelDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);
      const levelStart = await getLevelSnapshot(page);
      assertCondition(levelStart.debug.progression.stamina === 6, 'Entering level from Home should deduct 3 stamina', levelStart.debug);

      await triggerFormalFail(page);
      await waitForLevelOverlay(page, 'fail');
      const failShot = path.resolve(OUTPUT_ROOT, 'formal-fail-overlay.png');
      await saveCanvasScreenshot(page, failShot);

      await tapLevelOverlay(page);
      await page.waitForFunction(() => window.__huahuaLevelDebug?.overlay === 'none', null, { timeout: 10000 });
      await sleep(400);
      const restarted = await getLevelSnapshot(page);
      const restartShot = path.resolve(OUTPUT_ROOT, 'formal-fail-restart.png');
      await saveCanvasScreenshot(page, restartShot);

      const progression = await readProgressionState(page);
      const flatCells = restarted.debug.board.cells.flat();
      const flowerCount = flatCells.filter((value) => value === 'flower').length;
      const blockedCount = flatCells.filter((value) => value === 'blocked').length;

      assertCondition(restarted.scene === 'Level', 'Fail retry should stay in Level scene', restarted);
      assertCondition(restarted.debug.overlay === 'none', 'Retry should clear fail overlay', restarted.debug);
      assertCondition(restarted.debug.progression.levelMistakes === 0, 'Retry should reset mistake count', restarted.debug.progression);
      assertCondition(blockedCount === 0, 'Retry should reset blocked marks', restarted.debug.board);
      assertCondition(flowerCount >= 0, 'Board state should remain readable after retry', restarted.debug.board);
      assertCondition(progression.stamina === 6, 'Retry should not consume extra stamina', progression);

      return {
        failShot,
        restartShot,
        progression: {
          stamina: progression.stamina,
          levelIndex: progression.levelIndex,
          currentPage: progression.currentPage,
        },
        board: {
          flowerCount,
          blockedCount,
        },
      };
    });

    await runScenario(results, 'formal_fail_rewarded_revive_restores_life', async () => {
      await openLevel(page, {
        stamina: 9,
        coins: 3,
        totalSunshine: 2,
        lifetimeSunshine: 2,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });

      await triggerFormalFail(page);
      await waitForLevelOverlay(page, 'fail');
      const failShot = path.resolve(OUTPUT_ROOT, 'formal-fail-revive-overlay.png');
      await saveCanvasScreenshot(page, failShot);

      await mutateLevelComponent(page, 'handleOverlayAction', ['fail-revive']);
      await page.waitForFunction(() => window.__huahuaLevelDebug?.overlay === 'none', null, { timeout: 10000 });
      await sleep(300);

      const revived = await getLevelSnapshot(page);
      const reviveShot = path.resolve(OUTPUT_ROOT, 'formal-fail-revive-state.png');
      await saveCanvasScreenshot(page, reviveShot);
      const blockedCount = revived.debug.board.cells.flat().filter((value) => value === 'blocked').length;

      assertCondition(revived.scene === 'Level', 'Revive should keep the player in Level scene', revived);
      assertCondition(revived.debug.overlay === 'none', 'Revive should dismiss fail overlay', revived.debug);
      assertCondition(revived.debug.progression.lives === 1, 'Revive should restore one life', revived.debug.progression);
      assertCondition(revived.debug.progression.levelMistakes === 3, 'Revive should preserve current mistake count', revived.debug.progression);
      assertCondition(blockedCount === 3, 'Revive should preserve existing blocked marks', revived.debug.board);

      return {
        failShot,
        reviveShot,
        progression: revived.debug.progression,
        board: {
          blockedCount,
        },
      };
    });

    await runScenario(results, 'home_return_after_formal_win_updates_resources', async () => {
      await openHome(page, {
        stamina: 3,
        coins: 5,
        totalSunshine: 7,
        lifetimeSunshine: 7,
        levelIndex: 0,
        unlockedLevelCount: 1,
        dailyTasks: {
          progress: {
            clear_levels: 0,
            collect_sun: 0,
            perfect_clear: 0,
          },
          claimed: {
            clear_levels: false,
            collect_sun: false,
            perfect_clear: false,
          },
        },
      });
      const homeBefore = await getHomeSnapshot(page);
      const beforeProgression = await readProgressionState(page);
      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Level', null, { timeout: 10000 });
      await sleep(350);

      await solveCurrentMainLevel(page);
      await waitForFormalWin(page);
      const winShot = path.resolve(OUTPUT_ROOT, 'home-return-formal-win-overlay.png');
      await saveCanvasScreenshot(page, winShot);

      await tapLevelOverlay(page);
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Home', null, { timeout: 10000 });
      await page.waitForFunction(() => typeof window.__huahuaHomeDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);

      const homeAfter = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);
      const homeShot = path.resolve(OUTPUT_ROOT, 'home-return-after-formal-win.png');
      await saveCanvasScreenshot(page, homeShot);

      assertCondition(homeAfter.scene === 'Home', 'Winning with zero remaining stamina should return to Home', homeAfter);
      assertCondition(progressionAfter.currentPage === 'home', 'Home return should set currentPage home', progressionAfter);
      assertCondition(progressionAfter.coins > beforeProgression.coins, 'Formal settlement should increase coins', {
        before: beforeProgression,
        after: progressionAfter,
      });
      assertCondition(progressionAfter.totalSunshine > beforeProgression.totalSunshine, 'Formal settlement should increase sunshine', {
        before: beforeProgression,
        after: progressionAfter,
      });
      assertCondition(progressionAfter.dailyTasks.progress.clear_levels >= 1, 'Formal win should advance clear_levels task', progressionAfter.dailyTasks);
      assertCondition(progressionAfter.dailyTasks.progress.collect_sun >= 1, 'Formal win should advance collect_sun task', progressionAfter.dailyTasks);
      assertCondition(homeAfter.debug.runtime.coins === progressionAfter.coins, 'Home runtime coins should reflect settled coins', {
        home: homeAfter.debug.runtime,
        progressionAfter,
      });
      assertCondition(
        homeAfter.debug.runtime.totalSunshine === progressionAfter.totalSunshine,
        'Home runtime sunshine should reflect settled sunshine',
        { home: homeAfter.debug.runtime, progressionAfter },
      );

      return {
        winShot,
        homeShot,
        before: {
          coins: beforeProgression.coins,
          totalSunshine: beforeProgression.totalSunshine,
          stamina: beforeProgression.stamina,
        },
        after: {
          coins: progressionAfter.coins,
          totalSunshine: progressionAfter.totalSunshine,
          stamina: progressionAfter.stamina,
          dailyTasks: progressionAfter.dailyTasks,
        },
      };
    });

    await runScenario(results, 'formal_win_rewarded_coins_bonus_applies', async () => {
      await openLevel(page, {
        stamina: 6,
        coins: 5,
        totalSunshine: 7,
        lifetimeSunshine: 7,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });
      const levelDefinition = await readMainLevelDefinition(page, 0);

      await solveCurrentMainLevel(page);
      await waitForFormalWin(page);
      const winShot = path.resolve(OUTPUT_ROOT, 'formal-win-rewarded-overlay.png');
      await saveCanvasScreenshot(page, winShot);

      await mutateLevelComponent(page, 'handleOverlayAction', ['formal-rewarded']);
      await page.waitForFunction(
        () => window.__huahuaLevelDebug?.overlay === 'none' && window.__huahuaLevelDebug?.progression?.levelIndex === 1,
        null,
        { timeout: 10000 },
      );
      await sleep(300);

      const nextLevel = await getLevelSnapshot(page);
      const nextShot = path.resolve(OUTPUT_ROOT, 'formal-win-rewarded-next-level.png');
      await saveCanvasScreenshot(page, nextShot);
      const progressionAfter = await readProgressionState(page);
      const expectedMinimumCoins = 5 + Math.max(0, levelDefinition.coinReward || 0) * 3;

      assertCondition(nextLevel.scene === 'Level', 'Rewarded win flow should continue into the next level', nextLevel);
      assertCondition(nextLevel.debug.progression.levelIndex === 1, 'Rewarded win flow should advance to next level index', nextLevel.debug.progression);
      assertCondition(nextLevel.debug.progression.stamina === 3, 'Rewarded win flow should still consume stamina for the next level', nextLevel.debug.progression);
      assertCondition(progressionAfter.coins >= expectedMinimumCoins, 'Rewarded win flow should grant the extra coin multiplier', {
        progressionAfter,
        expectedMinimumCoins,
        levelDefinition,
      });

      return {
        winShot,
        nextShot,
        progressionAfter: {
          levelIndex: progressionAfter.levelIndex,
          stamina: progressionAfter.stamina,
          coins: progressionAfter.coins,
        },
        expectedMinimumCoins,
      };
    });

    await runScenario(results, 'formal_win_level5_routes_to_garden_guide', async () => {
      await openLevel(page, {
        stamina: 6,
        coins: 8,
        totalSunshine: 18,
        lifetimeSunshine: 18,
        levelIndex: 4,
        unlockedLevelCount: 5,
        gardenGuideLevel5Shown: false,
      });

      await solveCurrentMainLevel(page);
      await waitForFormalWin(page);
      const winSnapshot = await getLevelSnapshot(page);
      const winShot = path.resolve(OUTPUT_ROOT, 'formal-win-level5-garden-guide-overlay.png');
      await saveCanvasScreenshot(page, winShot);

      const nextAction = (winSnapshot.debug.overlayActions || []).find((action) => action.key === 'formal-next');
      assertCondition(nextAction?.label === '去花房', 'Level 5 first-clear win CTA should route to garden guide', {
        overlayActions: winSnapshot.debug.overlayActions,
        progression: winSnapshot.debug.progression,
      });

      await mutateLevelComponent(page, 'handleOverlayAction', ['formal-next']);
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Home', null, { timeout: 10000 });
      await page.waitForFunction(() => typeof window.__huahuaHomeDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);

      const homeSnapshot = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);
      const homeShot = path.resolve(OUTPUT_ROOT, 'formal-win-level5-garden-guide-home.png');
      await saveCanvasScreenshot(page, homeShot);

      assertCondition(homeSnapshot.debug.currentPage === 'garden', 'Garden guide branch should land on garden page', homeSnapshot.debug);
      assertCondition(progressionAfter.currentPage === 'garden', 'Garden guide branch should persist currentPage as garden', progressionAfter);
      assertCondition(progressionAfter.gardenGuideLevel5Shown === true, 'Garden guide branch should mark the guide flag after routing', progressionAfter);

      return {
        winShot,
        homeShot,
        progressionAfter: {
          currentPage: progressionAfter.currentPage,
          levelIndex: progressionAfter.levelIndex,
          unlockedLevelCount: progressionAfter.unlockedLevelCount,
          gardenGuideLevel5Shown: progressionAfter.gardenGuideLevel5Shown,
        },
      };
    });

    await runScenario(results, 'formal_level1_bottle_returns_home', async () => {
      await openLevel(page, {
        currentPage: 'level',
        stamina: 9,
        totalSunshine: 12,
        lifetimeSunshine: 12,
        levelIndex: 0,
        unlockedLevelCount: 1,
      });

      const levelSnapshot = await getLevelSnapshot(page);
      const bottleShortcut = levelSnapshot.debug.touchTargets?.bottleShortcut ?? null;
      assertCondition(levelSnapshot.debug.touchTargets?.bottleShortcutMode === 'home', 'Level 1 bottle shortcut should route to home shell', levelSnapshot.debug.touchTargets);
      assertCondition(bottleShortcut, 'Level 1 bottle shortcut rect should exist', levelSnapshot.debug.touchTargets);

      await clickCanvasPoint(page, levelSnapshot, rectCenter(bottleShortcut));
      await page.waitForFunction(
        () => window.cc?.director?.getScene?.()?.name === 'Home' && window.__huahuaHomeDebug?.currentPage === 'home',
        null,
        { timeout: 10000 },
      );
      await sleep(220);

      const homeSnapshot = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);
      assertCondition(homeSnapshot.debug.currentPage === 'home', 'Level bottle shortcut should land on home page', homeSnapshot.debug);
      assertCondition(progressionAfter.currentPage === 'home', 'Level bottle shortcut should persist home currentPage', progressionAfter);

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'formal-level1-bottle-returns-home.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        levelTouchTargets: levelSnapshot.debug.touchTargets,
        homePage: homeSnapshot.debug.runtime,
      };
    });

    await runScenario(results, 'home_page_mode_navigation', async () => {
      await openHome(page, {
        stamina: 24,
        coins: 18,
        totalSunshine: 36,
        lifetimeSunshine: 60,
        levelIndex: 14,
        unlockedLevelCount: 16,
        gardenLevel: 3,
        flowerhouseState: {
          selectedIndex: 0,
          progress: {
            'dawn-yard': 4,
          },
          slotPlacements: {
            'dawn-yard': {
              'chapter-01-slot-01': 'sunbloom-mini',
            },
          },
        },
        collectionState: {
          ownedFlowers: {
            'sunbloom-mini': 1,
            'rose-sunrise': 1,
          },
        },
      });

      const homeSnapshot = await getHomeSnapshot(page);
      const codexShortcut = findHeaderActionRect(homeSnapshot, 'codex');
      const gardenTab = findTabRect(homeSnapshot, 'garden');
      assertCondition(codexShortcut, 'Codex header shortcut should exist', homeSnapshot.headerActions);
      assertCondition(gardenTab, 'Garden tab rect should exist', homeSnapshot.tabs);

      await mutateHomeComponent(page, 'openPage', ['codex']);
      await sleep(220);
      const codexSnapshot = await getHomeSnapshot(page);
      assertCondition(codexSnapshot.debug.currentPage === 'codex', 'Codex shortcut should switch to codex page', codexSnapshot.debug);
      assertCondition(codexSnapshot.debug.runtime.titleText === '\u56fe\u9274', 'Codex page should update title', codexSnapshot.debug.runtime);
      assertCondition(
        codexSnapshot.debug.runtime.codex?.activeTab === 'garden' &&
          codexSnapshot.debug.runtime.levelRailText.includes('\u4e3b\u9898\u5361\u5217\u8868') &&
          codexSnapshot.debug.runtime.rewardPreviewText.includes('\u5f53\u524d\u70b9\u4eae') &&
          codexSnapshot.debug.runtime.hintText.includes('\u62bd\u53d6\u4e0e\u5361\u5323'),
        'Codex page should expose the current theme-codex structure',
        codexSnapshot.debug.runtime,
      );
      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await sleep(350);
      const gardenSnapshot = await getHomeSnapshot(page);
      assertCondition(gardenSnapshot.debug.currentPage === 'garden', 'Codex primary action should route to the garden page', gardenSnapshot.debug);
      assertCondition(
        gardenSnapshot.debug.runtime.titleText === '\u82b1\u623f',
        'Codex primary action should enter the flowerhouse page',
        gardenSnapshot.debug.runtime,
      );

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-page-mode-navigation.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        codexPage: codexSnapshot.debug.runtime,
        gardenPage: gardenSnapshot.debug.runtime,
      };
    });

    await runScenario(results, 'home_header_leaderboard_entry', async () => {
      await openHome(page, {
        stamina: 30,
        coins: 28,
        totalSunshine: 42,
        lifetimeSunshine: 80,
        levelIndex: 10,
        unlockedLevelCount: 13,
      });

      const homeSnapshot = await getHomeSnapshot(page);
      const leaderboardShortcut = findHeaderActionRect(homeSnapshot, 'leaderboard');
      assertCondition(leaderboardShortcut, 'Leaderboard header shortcut should exist', homeSnapshot.headerActions);

      await mutateHomeComponent(page, 'openPage', ['leaderboard']);
      await sleep(220);
      const leaderboardSnapshot = await getHomeSnapshot(page);
      assertCondition(leaderboardSnapshot.debug.currentPage === 'leaderboard', 'Leaderboard shortcut should open leaderboard shell', leaderboardSnapshot.debug);
      assertCondition(leaderboardSnapshot.debug.runtime.titleText === '\u597d\u53cb\u6392\u884c\u699c', 'Leaderboard page should update title', leaderboardSnapshot.debug.runtime);
      assertCondition(
        leaderboardSnapshot.debug.runtime.ctaText === '\u5237\u65b0\u597d\u53cb\u699c' &&
          leaderboardSnapshot.debug.runtime.levelRailText.includes('1.') &&
          leaderboardSnapshot.debug.runtime.rewardPreviewText.includes('\u6211\u7684\u6392\u4f4d\u5361') &&
          leaderboardSnapshot.debug.runtime.hintText.includes('\u672c\u5468'),
        'Leaderboard page should render a structured ranking page instead of placeholder copy',
        leaderboardSnapshot.debug.runtime,
      );

      const leaderboardRow = (leaderboardSnapshot.debug.leaderboardEntryRects || [])[0] ?? null;
      assertCondition(leaderboardRow, 'Leaderboard page should expose tappable ranking rows', leaderboardSnapshot.debug.leaderboardEntryRects);
      await clickCanvasPoint(page, leaderboardSnapshot, rectCenter(toCanvasRect(leaderboardSnapshot.rects.levelRail, leaderboardRow.rect)));
      await sleep(220);
      const detailOverlaySnapshot = await getHomeSnapshot(page);
      assertCondition(
        detailOverlaySnapshot.debug.overlayKind === 'status' &&
          detailOverlaySnapshot.debug.overlayText.includes('1.'),
        'Tapping a leaderboard row should open a friend detail overlay',
        detailOverlaySnapshot.debug,
      );
      await mutateHomeComponent(page, 'handleOverlayTap');
      await sleep(180);

      const refreshTextBefore = leaderboardSnapshot.debug.runtime.hintText;
      await mutateHomeComponent(page, 'refreshLeaderboardPage');
      await sleep(300);
      const refreshedSnapshot = await getHomeSnapshot(page);
      assertCondition(refreshedSnapshot.debug.currentPage === 'leaderboard', 'Leaderboard primary action should refresh in place', refreshedSnapshot.debug);
      assertCondition(
        refreshedSnapshot.debug.runtime.leaderboard?.refreshCount === 1,
        'Refreshing leaderboard should increment refresh count',
        refreshedSnapshot.debug.runtime.leaderboard,
      );
      assertCondition(
        refreshedSnapshot.debug.runtime.hintText !== refreshTextBefore,
        'Refreshing leaderboard should update the leaderboard state copy',
        refreshedSnapshot.debug.runtime,
      );

      await mutateHomeComponent(page, 'handleLevelRailTap');
      await sleep(220);
      const backHomeSnapshot = await getHomeSnapshot(page);
      assertCondition(backHomeSnapshot.debug.currentPage === 'home', 'Leaderboard should still support returning home', backHomeSnapshot.debug);

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-header-leaderboard-entry.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        leaderboardPage: leaderboardSnapshot.debug.runtime,
        refreshedPage: refreshedSnapshot.debug.runtime,
      };
    });

    await runScenario(results, 'leaderboard_reads_wechat_friend_cloud_storage_when_available', async () => {
      await page.evaluate(() => {
        window.wx = {
          ...(window.wx ?? {}),
          login: ({ success }) => success?.({ code: 'player-openid' }),
          setUserCloudStorage: ({ success }) => success?.(),
          getFriendCloudStorage: ({ success }) =>
            success?.({
              data: [
                {
                  openid: 'friend-a',
                  nickname: '桃桃',
                  KVDataList: [
                    {
                      key: 'huahua_score',
                      value: JSON.stringify({
                        openId: 'friend-a',
                        nickName: '桃桃',
                        score: 1800,
                        level: 15,
                        stars: 27,
                        gardenLit: 6,
                        flowers: 5,
                        updatedAt: 1,
                      }),
                    },
                  ],
                },
                {
                  openid: 'friend-b',
                  nickname: '小满',
                  KVDataList: [
                    {
                      key: 'huahua_score',
                      value: JSON.stringify({
                        openId: 'friend-b',
                        nickName: '小满',
                        score: 900,
                        level: 8,
                        stars: 12,
                        gardenLit: 3,
                        flowers: 2,
                        updatedAt: 1,
                      }),
                    },
                  ],
                },
              ],
            }),
        };
        window.localStorage?.removeItem?.('huahua.platform.identity.v1');
      });
      await openHome(page, {
        stamina: 30,
        levelIndex: 11,
        unlockedLevelCount: 13,
      });

      await page.evaluate(async (urls) => {
        const homeModule = await System.import(urls.homeSceneRoot);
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
        const homeRoot = findDescendant(scene, 'HomeRoot');
        const component = homeRoot?.getComponent(homeModule.HomeSceneRoot);
        if (!component || typeof component.refreshLeaderboardPage !== 'function') {
          throw new Error('Home component method not available: refreshLeaderboardPage');
        }
        await component.refreshLeaderboardPage();
      }, MODULE_URLS);
      await sleep(260);
      const snapshot = await getHomeSnapshot(page);
      const leaderboard = snapshot.debug.runtime.leaderboard;
      const names = leaderboard?.entries.map((entry) => entry.name) ?? [];
      assertCondition(leaderboard?.source === 'wechat', 'Leaderboard should use WeChat friend cloud storage when available', leaderboard);
      assertCondition(names.includes('桃桃') && names.includes('小满') && names.includes('我'), 'Wechat leaderboard should include cloud friends and local player', leaderboard);
      assertCondition(leaderboard?.friendCount === 3, 'Wechat leaderboard should not keep mock friend rows when real friend data is available', leaderboard);

      return {
        leaderboard,
      };
    });

    await runScenario(results, 'garden_reward_card_cycles_atmosphere_slot', async () => {
      await openHome(page, {
        currentPage: 'garden',
        stamina: 24,
        coins: 18,
        totalSunshine: 80,
        lifetimeSunshine: 60,
        levelIndex: 14,
        unlockedLevelCount: 16,
        gardenLevel: 3,
        flowerhouseState: {
          selectedIndex: 0,
          progressVersion: 6,
          progress: {
            'dawn-yard': 15,
          },
          themeProgress: {
            'dawn-yard': {
              unlockedBatchCount: 15,
              lastUnlockedBatchId: 'dawn-yard-batch-15',
            },
          },
          themeCardProgress: {
            'dawn-yard-classic': {
              unlockedBatchCount: 15,
              lastUnlockedBatchId: 'dawn-yard-batch-15',
            },
          },
          currentLightingThemeCardIds: {
            'dawn-yard': 'dawn-yard-classic',
          },
          discoveredThemeIds: {
            'dawn-yard': true,
          },
          purchasedThemeIds: {
            'dawn-yard': true,
          },
          discoveredThemeCardIds: {
            'dawn-yard-classic': true,
          },
          purchasedThemeCardIds: {
            'dawn-yard-classic': true,
          },
          slotPlacements: {
            'dawn-yard': {
              'chapter-01-slot-01': null,
            },
          },
          selectedThemeCardId: 'dawn-yard-classic',
        },
        collectionState: {
          unlockedAtmosphereEffectIds: {
            'effect-pollen-soft': true,
            'effect-sun-motes': true,
          },
        },
      });

      const gardenSnapshot = await getHomeSnapshot(page);
      await clickCanvasPoint(page, gardenSnapshot, rectCenter(gardenSnapshot.rects.reward));
      await sleep(300);
      const gardenAfterCycle = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);
      assertCondition(gardenAfterCycle.debug.currentPage === 'garden', 'Garden reward card should stay on the garden page', gardenAfterCycle.debug);
      assertCondition(
        progressionAfter.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] === 'effect-pollen-soft',
        'Garden reward card should cycle the first owned compatible atmosphere effect into the slot',
        progressionAfter.flowerhouseState,
      );

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'garden-inventory-route-and-slot-placement.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        slotPlacements: progressionAfter.flowerhouseState.slotPlacements,
        overlayKind: gardenAfterCycle.debug.overlayKind,
        overlayText: gardenAfterCycle.debug.overlayText,
      };
    });

    await runScenario(results, 'challenge_page_mode_states', async () => {
      await openHome(page, {
        stamina: 24,
        coins: 18,
        totalSunshine: 16,
        lifetimeSunshine: 22,
        levelIndex: 3,
        unlockedLevelCount: 5,
      });

      const lockedHome = await getHomeSnapshot(page);
      await mutateHomeComponent(page, 'openPage', ['challenge']);
      await sleep(300);
      const lockedAfterTap = await getHomeSnapshot(page);
      assertCondition(lockedAfterTap.debug.currentPage === 'challenge', 'Locked challenge tab should still enter the challenge shell', lockedAfterTap.debug);
      assertCondition(
        lockedAfterTap.debug.runtime.titleText === '\u8bd5\u70bc' &&
          lockedAfterTap.debug.runtime.challenge.unlocked === false,
        'Locked challenge tab should open the locked challenge page state',
        lockedAfterTap.debug.runtime,
      );

      await openHome(page, {
        stamina: 24,
        coins: 18,
        totalSunshine: 28,
        lifetimeSunshine: 44,
        levelIndex: 14,
        unlockedLevelCount: 16,
        collectionState: {
          challengeProgress: {
            'challenge-ch01': {
              stars: 10,
              claimedChestIds: {},
              levelResults: {
                'challenge-ch01-01': { stars: 3, usedLamp: false, usedReveal: false, completedAt: 1 },
                'challenge-ch01-02': { stars: 2, usedLamp: true, usedReveal: false, completedAt: 2 },
                'challenge-ch01-03': { stars: 2, usedLamp: false, usedReveal: false, completedAt: 3 },
                'challenge-ch01-04': { stars: 3, usedLamp: false, usedReveal: false, completedAt: 4 },
              },
            },
          },
        },
      });

      const unlockedHome = await getHomeSnapshot(page);
      const challengeTab = findTabRect(unlockedHome, 'challenge');
      assertCondition(challengeTab, 'Unlocked challenge tab rect should exist', unlockedHome.tabs);
      await mutateHomeComponent(page, 'openPage', ['challenge']);
      await sleep(350);
      const challengeSnapshot = await getHomeSnapshot(page);

      assertCondition(challengeSnapshot.debug.currentPage === 'challenge', 'Challenge tab should switch to challenge page', challengeSnapshot.debug);
      assertCondition(challengeSnapshot.debug.runtime.titleText === '试炼', 'Challenge page should update title', challengeSnapshot.debug.runtime);
      assertCondition(
        challengeSnapshot.debug.runtime.heroProgressText.includes('星') &&
          challengeSnapshot.debug.runtime.rewardPreviewText.includes('解锁特效'),
        'Challenge page should show the star/effect unlock goal',
        challengeSnapshot.debug.runtime,
      );
      assertCondition(
        challengeSnapshot.debug.runtime.challengeChest?.chestId === 'seed-common-01' &&
          challengeSnapshot.debug.runtime.challengeChest?.status === 'claimable' &&
          challengeSnapshot.debug.runtime.challengeChest?.rewardSummary?.itemType === 'atmosphere_effect' &&
          challengeSnapshot.debug.runtime.rewardPreviewText.includes('解锁特效'),
        'Challenge page should show current claimable chest state',
        challengeSnapshot.debug.runtime,
      );

      assertCondition(
        (challengeSnapshot.debug.runtime.heroProgressText.includes('\u6c1b\u56f4') ||
          challengeSnapshot.debug.runtime.heroProgressText.includes('\u7279\u6548')) &&
          !challengeSnapshot.debug.runtime.heroProgressText.includes('\u793c\u76d2'),
        'Challenge page progress copy should use effect wording instead of old gift-box wording',
        challengeSnapshot.debug.runtime,
      );

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'challenge-page-mode-state.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        challengePage: challengeSnapshot.debug.runtime,
        lockedOverlay: lockedAfterTap.debug,
      };
    });

    await runScenario(results, 'challenge_claim_unlocks_atmosphere_effects', async () => {
      await openHome(page, {
        currentPage: 'challenge',
        stamina: 24,
        coins: 18,
        totalSunshine: 28,
        lifetimeSunshine: 44,
        levelIndex: 14,
        unlockedLevelCount: 16,
        collectionState: {
          challengeProgress: {
            'challenge-ch01': {
              stars: 10,
              claimedChestIds: {},
              levelResults: {
                'challenge-ch01-01': { stars: 3, usedLamp: false, usedReveal: false, completedAt: 1 },
              },
            },
          },
        },
      });

      const challengeSnapshot = await getHomeSnapshot(page);
      assertCondition(challengeSnapshot.debug.runtime.challengeChest?.status === 'claimable', 'Challenge chest should be claimable', challengeSnapshot.debug.runtime);

      await clickCanvasPoint(page, challengeSnapshot, rectCenter(challengeSnapshot.rects.reward));
      await sleep(320);
      const progressionAfter = await readProgressionState(page);
      assertCondition(
        progressionAfter.collectionState.unlockedAtmosphereEffectIds['effect-pollen-soft'] === true &&
          progressionAfter.collectionState.unlockedAtmosphereEffectIds['effect-sun-motes'] === true,
        'Claiming challenge reward should unlock the first atmosphere effect pack',
        progressionAfter.collectionState,
      );

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'challenge-claim-unlocks-atmosphere-effects.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        unlockedEffects: progressionAfter.collectionState.unlockedAtmosphereEffectIds,
      };
    });

    await runScenario(results, 'garden_slot_respects_unlocked_atmosphere_effects', async () => {
      await openHome(page, {
        currentPage: 'garden',
        stamina: 24,
        coins: 18,
        totalSunshine: 80,
        lifetimeSunshine: 44,
        levelIndex: 5,
        unlockedLevelCount: 16,
        flowerhouseState: {
          selectedIndex: 0,
          progressVersion: 6,
          progress: {
            'dawn-yard': 15,
          },
          themeProgress: {
            'dawn-yard': {
              unlockedBatchCount: 15,
              lastUnlockedBatchId: 'dawn-yard-batch-15',
            },
          },
          themeCardProgress: {
            'dawn-yard-classic': {
              unlockedBatchCount: 15,
              lastUnlockedBatchId: 'dawn-yard-batch-15',
            },
          },
          slotPlacements: {
            'dawn-yard': {
              'chapter-01-slot-01': null,
              'chapter-01-slot-02': null,
            },
          },
          currentLightingThemeCardIds: {
            'dawn-yard': 'dawn-yard-classic',
          },
          discoveredThemeIds: {
            'dawn-yard': true,
          },
          purchasedThemeIds: {
            'dawn-yard': true,
          },
          discoveredThemeCardIds: {
            'dawn-yard-classic': true,
          },
          purchasedThemeCardIds: {
            'dawn-yard-classic': true,
          },
          themeUnlockQueue: [],
          lastDrawnThemeId: null,
          lastDrawnThemeCardId: null,
          selectedThemeCardId: 'dawn-yard-classic',
          themeFragments: 0,
          claimedCompleteStaminaThemeCardIds: {},
        },
        collectionState: {
          unlockedAtmosphereEffectIds: {
            'effect-pollen-soft': true,
            'effect-sun-motes': true,
          },
        },
      });

      const gardenBefore = await getHomeSnapshot(page);
      assertCondition(
        gardenBefore.debug.runtime.gardenPage.slotSummaries[0]?.statusKey === 'available' &&
          gardenBefore.debug.runtime.gardenPage.slotSummaries[0]?.statusLabel === '可设置',
        'Garden slot should show the effect-capable state',
        gardenBefore.debug.runtime.gardenPage.slotSummaries,
      );

      await mutateHomeComponent(page, 'cycleGardenAtmosphereSlot', ['chapter-01-slot-01']);
      await sleep(250);
      const afterFirstCycle = await readProgressionState(page);
      assertCondition(
        afterFirstCycle.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] === 'effect-pollen-soft',
        'First cycle should equip the first owned compatible effect',
        afterFirstCycle.flowerhouseState.slotPlacements,
      );

      await mutateHomeComponent(page, 'cycleGardenAtmosphereSlot', ['chapter-01-slot-01']);
      await sleep(250);
      const afterSecondCycle = await readProgressionState(page);
      assertCondition(
        afterSecondCycle.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] === null,
        'Second cycle should clear the slot when no further owned compatible effect exists',
        afterSecondCycle.flowerhouseState.slotPlacements,
      );

      return {
        firstPlacement: afterFirstCycle.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] ?? null,
        secondPlacement: afterSecondCycle.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] ?? null,
      };
    });

    await runScenario(results, 'garden_slot_without_owned_effect_shows_trial_hint', async () => {
      await openHome(page, {
        currentPage: 'garden',
        stamina: 24,
        coins: 18,
        totalSunshine: 80,
        lifetimeSunshine: 44,
        levelIndex: 5,
        unlockedLevelCount: 16,
        flowerhouseState: {
          selectedIndex: 0,
          progressVersion: 6,
          progress: {
            'dawn-yard': 15,
          },
          themeProgress: {
            'dawn-yard': {
              unlockedBatchCount: 15,
              lastUnlockedBatchId: 'dawn-yard-batch-15',
            },
          },
          themeCardProgress: {
            'dawn-yard-classic': {
              unlockedBatchCount: 15,
              lastUnlockedBatchId: 'dawn-yard-batch-15',
            },
          },
          slotPlacements: {
            'dawn-yard': {
              'chapter-01-slot-01': null,
              'chapter-01-slot-02': null,
            },
          },
          currentLightingThemeCardIds: {
            'dawn-yard': 'dawn-yard-classic',
          },
          discoveredThemeIds: {
            'dawn-yard': true,
          },
          purchasedThemeIds: {
            'dawn-yard': true,
          },
          discoveredThemeCardIds: {
            'dawn-yard-classic': true,
          },
          purchasedThemeCardIds: {
            'dawn-yard-classic': true,
          },
          themeUnlockQueue: [],
          lastDrawnThemeId: null,
          lastDrawnThemeCardId: null,
          selectedThemeCardId: 'dawn-yard-classic',
          themeFragments: 0,
          claimedCompleteStaminaThemeCardIds: {},
        },
        collectionState: {
          unlockedAtmosphereEffectIds: {},
        },
      });

      const before = await getHomeSnapshot(page);
      assertCondition(before.debug.runtime.gardenPage.slotSummaries[0]?.unlocked === true, 'Garden slot should already be unlocked', before.debug.runtime.gardenPage.slotSummaries);
      assertCondition(
        before.debug.runtime.gardenPage.slotSummaries[0]?.statusKey === 'trial_locked' &&
          before.debug.runtime.gardenPage.slotSummaries[0]?.statusLabel === '待试炼',
        'Unlocked slot without owned effects should expose the trial/effect hint state',
        before.debug.runtime.gardenPage.slotSummaries,
      );

      await mutateHomeComponent(page, 'cycleGardenAtmosphereSlot', ['chapter-01-slot-01']);
      await sleep(260);
      const after = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);

      assertCondition(after.debug.overlayKind === 'gardenToast', 'Tapping an unlocked slot without owned effects should show a garden toast', after.debug);
      assertCondition(
        (after.debug.overlayText || '').includes('先去试炼解锁氛围特效'),
        'Garden toast should point the player to challenge/trial effect unlocks',
        after.debug,
      );
      assertCondition(
        progressionAfter.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] === null,
        'Slot should remain empty when no owned compatible effect exists',
        progressionAfter.flowerhouseState.slotPlacements,
      );

      return {
        overlayKind: after.debug.overlayKind,
        overlayText: after.debug.overlayText,
        placement: progressionAfter.flowerhouseState.slotPlacements['dawn-yard']?.['chapter-01-slot-01'] ?? null,
      };
    });

    await runScenario(results, 'challenge_runtime_flow_updates_progress', async () => {
      await openHome(page, {
        stamina: 24,
        coins: 18,
        totalSunshine: 28,
        lifetimeSunshine: 44,
        levelIndex: 14,
        unlockedLevelCount: 16,
        currentPage: 'challenge',
        challengeMenuGroupId: 'challenge-ch01',
        collectionState: {
          challengeProgress: {
            'challenge-ch01': {
              stars: 10,
              claimedChestIds: {},
              levelResults: {
                'challenge-ch01-01': { stars: 3, usedLamp: false, usedReveal: false, completedAt: 1 },
                'challenge-ch01-02': { stars: 2, usedLamp: true, usedReveal: false, completedAt: 2 },
                'challenge-ch01-03': { stars: 2, usedLamp: false, usedReveal: false, completedAt: 3 },
                'challenge-ch01-04': { stars: 3, usedLamp: false, usedReveal: false, completedAt: 4 },
              },
            },
          },
        },
      });

      const homeSnapshot = await getHomeSnapshot(page);
      assertCondition(homeSnapshot.debug.currentPage === 'challenge', 'Expected challenge page before challenge runtime test', homeSnapshot.debug);

      await mutateHomeComponent(page, 'handlePrimaryActionTap');
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Level', null, { timeout: 10000 });
      await page.waitForFunction(() => typeof window.__huahuaLevelDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);

      const levelStart = await getLevelSnapshot(page);
      assertCondition(levelStart.debug.route?.source === 'challenge', 'Challenge CTA should enter Level scene in challenge route', levelStart.debug);
      assertCondition(levelStart.debug.challenge?.summary?.groupId === 'challenge-ch01', 'Challenge route should keep selected group id', levelStart.debug);

      await solveCurrentMainLevel(page);
      await waitForChallengeWin(page);
      const winSnapshot = await getLevelSnapshot(page);
      const winShot = path.resolve(OUTPUT_ROOT, 'challenge-runtime-win-overlay.png');
      await saveCanvasScreenshot(page, winShot);

      assertCondition(winSnapshot.debug.overlay === 'challenge-win', 'Challenge clear should show challenge win overlay', winSnapshot.debug);
      assertCondition(winSnapshot.debug.challenge?.settlement?.stars >= 1, 'Challenge settlement should compute stars', winSnapshot.debug.challenge);

      await tapLevelOverlay(page);
      await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Home', null, { timeout: 10000 });
      await page.waitForFunction(() => typeof window.__huahuaHomeDebug !== 'undefined', null, { timeout: 10000 });
      await sleep(350);

      const homeAfter = await getHomeSnapshot(page);
      const progressionAfter = await readProgressionState(page);
      const homeShot = path.resolve(OUTPUT_ROOT, 'challenge-runtime-return-home.png');
      await saveCanvasScreenshot(page, homeShot);

      const groupProgress = progressionAfter.collectionState.challengeProgress['challenge-ch01'];
      const newResult = groupProgress?.levelResults?.['challenge-ch01-05'];
      assertCondition(homeAfter.debug.currentPage === 'challenge', 'Challenge win should return to challenge page', homeAfter.debug);
      assertCondition(progressionAfter.currentPage === 'challenge', 'Progression currentPage should stay challenge after challenge win', progressionAfter);
      assertCondition(!!newResult, 'Challenge result should be written back for the cleared challenge level', groupProgress);
      assertCondition(groupProgress.stars >= 11, 'Challenge total stars should increase after new clear', groupProgress);

      return {
        winShot,
        homeShot,
        challenge: winSnapshot.debug.challenge,
        progressionAfter: {
          currentPage: progressionAfter.currentPage,
          challengeStars: groupProgress.stars,
          levelResult: newResult,
        },
      };
    });

    await runScenario(results, 'home_small_screen_layout_audit', async () => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2500);

      await openHome(page, {
        stamina: 24,
        coins: 12,
        totalSunshine: 18,
        lifetimeSunshine: 18,
        levelIndex: 4,
        unlockedLevelCount: 5,
      });
      const snapshot = await getHomeSnapshot(page);
      const issues = computeHomeLayoutIssues(snapshot);
      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-small-screen-audit.png');
      await saveCanvasScreenshot(page, screenshotPath);

      assertCondition(issues.length === 0, 'Home small-screen layout has overlap or overflow issues', {
        issues,
        rects: snapshot.rects,
        canvasSize: snapshot.canvasSize,
      });

      return {
        screenshotPath,
        canvasSize: snapshot.canvasSize,
        rects: snapshot.rects,
      };
    });

    const severeConsoleMessages = consoleMessages.filter((message) => message.type === 'error');
    const summary = {
      previewUrl: PREVIEW_URL,
      moduleInfo,
      results,
      console: {
        total: consoleMessages.length,
        severe: severeConsoleMessages,
      },
      pageErrors,
      failedRequests,
      allPassed: results.every((result) => result.status === 'passed'),
    };

    const reportPath = path.resolve(OUTPUT_ROOT, 'front-regression-checklist-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));

    if (!summary.allPassed) {
      console.error(JSON.stringify(summary, null, 2));
      process.exitCode = 1;
      return;
    }

    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
