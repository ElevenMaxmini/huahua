const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, '..');
const OUTPUT_ROOT = path.resolve(WORKSPACE_ROOT, 'output', 'front-regression-checklist');
const PREVIEW_URL = 'http://127.0.0.1:7456';

const MODULE_URLS = {
  progressionState: 'file:///E:/GameFactory/Huahua/huahua-cocos/assets/scripts/domain/progression/ProgressionState.ts',
  progressionSystems: 'file:///E:/GameFactory/Huahua/huahua-cocos/assets/scripts/domain/progression/ProgressionSystems.ts',
  sceneFlow: 'file:///E:/GameFactory/Huahua/huahua-cocos/assets/scripts/app/SceneFlow.ts',
  levelDefinition: 'file:///E:/GameFactory/Huahua/huahua-cocos/assets/scripts/domain/level/LevelDefinition.ts',
  homeSceneRoot: 'file:///E:/GameFactory/Huahua/huahua-cocos/assets/scripts/presentation/home/HomeSceneRoot.ts',
  levelSceneRoot: 'file:///E:/GameFactory/Huahua/huahua-cocos/assets/scripts/presentation/level/LevelSceneRoot.ts',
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
  const progress = await readProgressionState(page);
  const level = await readMainLevelDefinition(page, progress.levelIndex);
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
      assertCondition(snapshotAfter.debug.overlayKind === 'status', 'Home low stamina should open status overlay', snapshotAfter.debug);
      assertCondition(snapshotAfter.debug.overlayText.includes('体力不足'), 'Status overlay should mention stamina shortage', snapshotAfter.debug);
      assertCondition(progression.stamina === 2, 'Low stamina flow should not consume stamina', progression);

      return {
        screenshotPath,
        overlayKind: snapshotAfter.debug.overlayKind,
        overlayText: snapshotAfter.debug.overlayText,
        stamina: progression.stamina,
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

    await runScenario(results, 'home_page_mode_navigation', async () => {
      await openHome(page, {
        stamina: 24,
        coins: 18,
        totalSunshine: 36,
        lifetimeSunshine: 60,
        levelIndex: 8,
        unlockedLevelCount: 12,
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
      const gardenTab = findTabRect(homeSnapshot, 'garden');
      const codexTab = findTabRect(homeSnapshot, 'codex');
      assertCondition(gardenTab, 'Garden tab rect should exist', homeSnapshot.tabs);
      assertCondition(codexTab, 'Codex tab rect should exist', homeSnapshot.tabs);

      await clickCanvasPoint(page, homeSnapshot, rectCenter(toCanvasRect(homeSnapshot.rects.tabs, gardenTab.rect)));
      await sleep(350);
      const gardenSnapshot = await getHomeSnapshot(page);
      assertCondition(gardenSnapshot.debug.currentPage === 'garden', 'Garden tab should switch to garden page', gardenSnapshot.debug);
      assertCondition(gardenSnapshot.debug.runtime.titleText === '花房', 'Garden page should update title', gardenSnapshot.debug.runtime);
      assertCondition(gardenSnapshot.debug.runtime.heroTitleText === '晨光小院', 'Garden page should show current theme name', gardenSnapshot.debug.runtime);
      assertCondition(
        gardenSnapshot.debug.runtime.rewardPreviewText.includes('已拥有 2 种花花'),
        'Garden page should show owned flower summary',
        gardenSnapshot.debug.runtime,
      );

      await clickCanvasPoint(page, gardenSnapshot, rectCenter(gardenSnapshot.rects.hint));
      await sleep(300);
      const backHomeSnapshot = await getHomeSnapshot(page);
      assertCondition(backHomeSnapshot.debug.currentPage === 'home', 'Garden hint card should return to home page', backHomeSnapshot.debug);

      await clickCanvasPoint(page, backHomeSnapshot, rectCenter(toCanvasRect(backHomeSnapshot.rects.tabs, codexTab.rect)));
      await sleep(350);
      const codexSnapshot = await getHomeSnapshot(page);
      assertCondition(codexSnapshot.debug.currentPage === 'codex', 'Codex tab should switch to codex page', codexSnapshot.debug);
      assertCondition(codexSnapshot.debug.runtime.titleText === '图鉴', 'Codex page should update title', codexSnapshot.debug.runtime);
      assertCondition(
        codexSnapshot.debug.runtime.heroProgressText.includes('已有花种 2 种'),
        'Codex page should summarize owned flower count',
        codexSnapshot.debug.runtime,
      );

      const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-page-mode-navigation.png');
      await saveCanvasScreenshot(page, screenshotPath);

      return {
        screenshotPath,
        gardenPage: gardenSnapshot.debug.runtime,
        codexPage: codexSnapshot.debug.runtime,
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
      const challengeTabLocked = findTabRect(lockedHome, 'challenge');
      assertCondition(challengeTabLocked, 'Challenge tab rect should exist', lockedHome.tabs);
      await clickCanvasPoint(page, lockedHome, rectCenter(toCanvasRect(lockedHome.rects.tabs, challengeTabLocked.rect)));
      await sleep(300);
      const lockedAfterTap = await getHomeSnapshot(page);
      assertCondition(lockedAfterTap.debug.currentPage === 'home', 'Locked challenge tab should stay on home page', lockedAfterTap.debug);
      assertCondition(lockedAfterTap.debug.overlayKind === 'challenge', 'Locked challenge tab should show challenge overlay', lockedAfterTap.debug);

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
      await clickCanvasPoint(page, unlockedHome, rectCenter(toCanvasRect(unlockedHome.rects.tabs, challengeTab.rect)));
      await sleep(350);
      const challengeSnapshot = await getHomeSnapshot(page);

      assertCondition(challengeSnapshot.debug.currentPage === 'challenge', 'Challenge tab should switch to challenge page', challengeSnapshot.debug);
      assertCondition(challengeSnapshot.debug.runtime.titleText === '试炼', 'Challenge page should update title', challengeSnapshot.debug.runtime);
      assertCondition(
        challengeSnapshot.debug.runtime.heroProgressText.includes('已通过 4/9 关'),
        'Challenge page should show completed challenge count',
        challengeSnapshot.debug.runtime,
      );
      assertCondition(
        challengeSnapshot.debug.runtime.rewardPreviewText.includes('27 星 稀有花种'),
        'Challenge page should show chest reward ladder',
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
