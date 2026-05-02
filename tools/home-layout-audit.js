const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, '..');
const OUTPUT_ROOT = path.resolve(WORKSPACE_ROOT, 'output', 'home-layout-audit');
const PREVIEW_URL = 'http://127.0.0.1:7456';

function projectModuleUrl(relativePath) {
  return pathToFileURL(path.resolve(PROJECT_ROOT, relativePath)).href;
}

const MODULE_URLS = {
  progressionState: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionState.ts'),
  progressionSystems: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionSystems.ts'),
  sceneFlow: projectModuleUrl('assets/scripts/app/SceneFlow.ts'),
  homeSceneRoot: projectModuleUrl('assets/scripts/presentation/home/HomeSceneRoot.ts'),
};

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function rectBottom(rect) {
  return rect.y + rect.height;
}

function rectRight(rect) {
  return rect.x + rect.width;
}

function overlaps(a, b, gap = 0) {
  if (!a || !b) {
    return false;
  }
  return !(rectRight(a) <= b.x + gap || rectRight(b) <= a.x + gap || rectBottom(a) <= b.y + gap || rectBottom(b) <= a.y + gap);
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

async function loadHome(page, patch) {
  await setProgressionState(page, {
    currentPage: 'home',
    tutorialProgress: { completed: true, skipped: true, level2Seen: true },
    ...patch,
  });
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
    { scene: 'Home', urls: MODULE_URLS },
  );
  await page.waitForFunction(() => window.cc?.director?.getScene?.()?.name === 'Home' && typeof window.__huahuaHomeDebug !== 'undefined', null, { timeout: 10000 });
  await sleep(300);
}

async function getSnapshot(page) {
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
    const component = homeRoot.getComponent(homeModule.HomeSceneRoot);
    const canvasNode = component.canvasNode ?? findDescendant(homeRoot, 'Canvas');
    const canvasTransform = getUiTransform(canvasNode);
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
        levelRail: toCanvasRect(component.levelRailRoot),
        reward: toCanvasRect(component.rewardPreviewRoot),
        hint: toCanvasRect(component.lockedHintRoot),
        primary: toCanvasRect(component.primaryActionRoot),
      },
      headerActions: component.headerActionRects || [],
      heroShortcuts: component.homeHeroShortcutRects || [],
    };
  }, MODULE_URLS);
}

function computeIssues(snapshot) {
  const { rects, canvasSize, headerActions, heroShortcuts } = snapshot;
  const issues = [];

  const ordered = [
    ['header', rects.header],
    ['currency', rects.currency],
    ['hero', rects.hero],
    ['levelRail', rects.levelRail],
    ['reward', rects.reward],
    ['hint', rects.hint],
    ['primary', rects.primary],
  ];

  ordered.forEach(([name, rect]) => {
    if (!rect) {
      issues.push(`${name} missing`);
      return;
    }
    if (rect.x < 0 || rect.y < 0 || rectRight(rect) > canvasSize.width || rectBottom(rect) > canvasSize.height) {
      issues.push(`${name} overflow`);
    }
  });

  if (rects.header && rects.currency && rectBottom(rects.header) > rects.currency.y) {
    issues.push('header overlaps currency');
  }
  const currencyContentBottom = rects.currency ? rects.currency.y + Math.round(rects.currency.height * 0.56) : 0;
  const heroContentTop = rects.hero ? rects.hero.y + Math.round(rects.hero.height * 0.06) : 0;
  if (rects.currency && rects.hero && currencyContentBottom > heroContentTop) {
    issues.push('currency content overlaps hero content');
  }
  if (rects.hero && rects.levelRail && rectBottom(rects.hero) > rects.levelRail.y) {
    issues.push('hero overlaps footer cards');
  }
  if (rects.levelRail && rects.reward && overlaps(rects.levelRail, rects.reward, 2)) {
    issues.push('footer cards overlap each other');
  }
  if (rects.levelRail && rects.hint && rectBottom(rects.levelRail) > rects.hint.y) {
    issues.push('footer cards overlap hint');
  }
  if (rects.reward && rects.hint && rectBottom(rects.reward) > rects.hint.y) {
    issues.push('task card overlaps hint');
  }
  if (rects.hint && rects.primary && rectBottom(rects.hint) > rects.primary.y) {
    issues.push('hint overlaps primary');
  }
  if (rects.levelRail && rects.primary && rectBottom(rects.levelRail) > rects.primary.y) {
    issues.push('footer cards overlap primary');
  }
  if (rects.reward && rects.primary && rectBottom(rects.reward) > rects.primary.y) {
    issues.push('task card overlaps primary');
  }

  (headerActions || []).forEach((action) => {
    if (action.rect.x < 0 || action.rect.y < 0) {
      issues.push(`header action ${action.key} overflow`);
    }
  });
  (heroShortcuts || []).forEach((action) => {
    if (action.rect.x < -canvasSize.width / 2 || action.rect.y < 0) {
      issues.push(`hero shortcut ${action.key} invalid`);
    }
  });

  return issues;
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } });

  try {
    await page.goto(PREVIEW_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2500);

    await loadHome(page, {
      stamina: 24,
      coins: 12,
      totalSunshine: 18,
      lifetimeSunshine: 18,
      levelIndex: 4,
      unlockedLevelCount: 5,
    });

    const snapshot = await getSnapshot(page);
    const issues = computeIssues(snapshot);
    const screenshotPath = path.resolve(OUTPUT_ROOT, 'home-layout-audit.png');
    await page.locator('canvas').screenshot({ path: screenshotPath });

    const report = {
      screenshotPath,
      issues,
      snapshot,
    };
    const reportPath = path.resolve(OUTPUT_ROOT, 'home-layout-audit.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log(JSON.stringify(report, null, 2));

    if (issues.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
