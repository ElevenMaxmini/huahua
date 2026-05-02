const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(PROJECT_ROOT, '..');
const OUTPUT_ROOT = path.resolve(WORKSPACE_ROOT, 'output', 'new-player-flow-audit');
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
};

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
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

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
          themeProgress: {
            ...base.flowerhouseState.themeProgress,
            ...(patchState.flowerhouseState?.themeProgress ?? {}),
          },
          themeCardProgress: {
            ...base.flowerhouseState.themeCardProgress,
            ...(patchState.flowerhouseState?.themeCardProgress ?? {}),
          },
          slotPlacements: {
            ...base.flowerhouseState.slotPlacements,
            ...(patchState.flowerhouseState?.slotPlacements ?? {}),
          },
        },
        collectionState: {
          ...base.collectionState,
          ...(patchState.collectionState ?? {}),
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
        },
      };
      progressionState.setProgressionState(progressionSystems.normalizeProgressionState(next));
      return progressionState.getProgressionState();
    },
    { urls: MODULE_URLS, patchState: patch },
  );
}

async function readProgressionState(page) {
  return page.evaluate(async (urls) => {
    const progressionState = await System.import(urls.progressionState);
    return progressionState.getProgressionState();
  }, MODULE_URLS);
}

async function loadHome(page) {
  await page.evaluate(async (urls) => {
    await Promise.all([System.import(urls.sceneFlow), System.import(urls.progressionState)]);
    await new Promise((resolve) => {
      let finished = false;
      const done = () => {
        if (!finished) {
          finished = true;
          resolve();
        }
      };
      window.cc.director.loadScene('Home', done);
      setTimeout(done, 1600);
    });
  }, MODULE_URLS);
  await page.waitForFunction(() => {
    return window.cc?.director?.getScene?.()?.name === 'Home' && typeof window.__huahuaHomeDebug !== 'undefined';
  }, null, {
    timeout: 10000,
  });
  await sleep(250);
}

async function getHomeSnapshot(page) {
  return page.evaluate(async (urls) => {
    const homeModule = await System.import(urls.homeSceneRoot);
    const scene = window.cc.director.getScene();
    const getUiTransform = (node) => node?.getComponent?.('cc.UITransform') ?? node?._uiProps?._uiTransformComp ?? null;
    const findDescendant = (root, name) => {
      if (!root) return null;
      if (root.name === name) return root;
      for (const child of root.children) {
        const found = findDescendant(child, name);
        if (found) return found;
      }
      return null;
    };
    const homeRoot = findDescendant(scene, 'HomeRoot');
    const component = homeRoot?.getComponent(homeModule.HomeSceneRoot);
    const canvasNode = component?.canvasNode ?? findDescendant(homeRoot, 'Canvas');
    const canvasTransform = getUiTransform(canvasNode);
    const domCanvas = document.querySelector('canvas');
    const domRect = domCanvas.getBoundingClientRect();
    const toCanvasRect = (node) => {
      const transform = getUiTransform(node);
      if (!transform || !canvasTransform) return null;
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
        hero: toCanvasRect(component.gardenHeroRoot),
        reward: toCanvasRect(component.rewardPreviewRoot),
        primary: toCanvasRect(component.primaryActionRoot),
        overlay: toCanvasRect(component.overlayRoot),
      },
      tabs: component.tabRects,
      headerActions: component.headerActionRects || [],
    };
  }, MODULE_URLS);
}

async function mutateHomeComponent(page, methodName, args = []) {
  return page.evaluate(
    async ({ urls, method, callArgs }) => {
      const homeModule = await System.import(urls.homeSceneRoot);
      const scene = window.cc.director.getScene();
      const findDescendant = (root, name) => {
        if (!root) return null;
        if (root.name === name) return root;
        for (const child of root.children) {
          const found = findDescendant(child, name);
          if (found) return found;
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
    { urls: MODULE_URLS, method: methodName, callArgs: args },
  );
}

async function saveCanvasScreenshot(page, filePath) {
  ensureDir(path.dirname(filePath));
  await page.locator('canvas').screenshot({ path: filePath });
}

async function simulateMainlineClears(page, clearCount, options = {}) {
  return page.evaluate(
    async ({ urls, count, adRecoveryAmount }) => {
      const progressionState = await System.import(urls.progressionState);
      const systems = await System.import(urls.progressionSystems);
      const levelDefinition = await System.import(urls.levelDefinition);
      let progress = progressionState.getProgressionState();
      const timeline = [];
      for (let i = 0; i < count; i += 1) {
        const before = systems.normalizeProgressionState(progress);
        const hadStamina = before.stamina >= systems.MAIN_LEVEL_STAMINA_COST;
        if (!hadStamina) {
          progress = systems.normalizeProgressionState({
            ...before,
            stamina: Math.min(before.maxStamina, before.stamina + adRecoveryAmount),
          });
        }
        const afterRecovery = systems.normalizeProgressionState(progress);
        const levelIndex = afterRecovery.levelIndex;
        const start = systems.normalizeProgressionState({
          ...afterRecovery,
          stamina: Math.max(0, afterRecovery.stamina - systems.MAIN_LEVEL_STAMINA_COST),
        });
        const level = levelDefinition.getMainLevelDefinition(levelIndex);
        let settled = systems.applyMainLevelSettlement(start, level, 0);
        const nextLevelIndex = levelIndex + 1 >= levelDefinition.getMainLevelCount() ? 0 : levelIndex + 1;
        settled = systems.normalizeProgressionState({
          ...settled,
          levelIndex: nextLevelIndex,
          unlockedLevelCount: Math.max(settled.unlockedLevelCount, Math.min(levelDefinition.getMainLevelCount(), levelIndex + 2)),
          currentPage: 'home',
        });
        timeline.push({
          clearNumber: i + 1,
          levelNumber: levelIndex + 1,
          sizeTier: level.sizeTier,
          board: `${level.board.rows}x${level.board.cols}`,
          coinReward: level.coinReward,
          solutionCount: level.solution.flowers.length,
          recoveredByAd: !hadStamina,
          staminaAfter: settled.stamina,
          coinsAfter: settled.coins,
          sunshineAfter: settled.totalSunshine,
          unlockedLevelCount: settled.unlockedLevelCount,
        });
        progress = settled;
      }
      progressionState.setProgressionState(progress);
      return {
        progress,
        timeline,
      };
    },
    { urls: MODULE_URLS, count: clearCount, adRecoveryAmount: options.adRecoveryAmount ?? 6 },
  );
}

async function runSystemFlow(page) {
  return page.evaluate(async (urls) => {
    const progressionState = await System.import(urls.progressionState);
    const systems = await System.import(urls.progressionSystems);
    let progress = progressionState.getProgressionState();
    const snapshots = [];
    const push = (label) => {
      const home = systems.buildChallengeHomeSummary(progress);
      const garden = systems.buildGardenPageSummary(progress);
      const codex = systems.buildCodexPageSummary(progress);
      snapshots.push({
        label,
        levelIndex: progress.levelIndex,
        unlockedLevelCount: progress.unlockedLevelCount,
        stamina: progress.stamina,
        coins: progress.coins,
        sunshine: progress.totalSunshine,
        garden: {
          themeId: garden.themeId,
          displayThemeCardId: garden.displayThemeCardId,
          currentLightingThemeCardId: garden.currentLightingThemeCardId,
          card: garden.displayThemeCardName,
          themeUnlockState: garden.themeUnlockState,
          litNodeCount: garden.litNodeCount,
          totalNodeCount: garden.totalNodeCount,
          nextNodeCost: garden.nextNodeCost,
          unlockedSlotCount: garden.unlockedSlotCount,
          slotSummaries: garden.slotSummaries,
        },
        codex: {
          selectedThemeCardId: codex.selectedThemeCardId,
          currentLightingThemeCardId: codex.currentLightingThemeCardId,
          lastDrawnThemeCardId: codex.lastDrawnThemeCardId,
          unlockedThemeCardCount: codex.unlockedThemeCardCount,
          drawableThemeCardCount: codex.drawableThemeCardCount,
          drawAffordable: codex.drawAffordable,
          themeDrawCost: codex.themeDrawCost,
          activeTab: codex.activeTab,
          unlockedQueueSlotCount: codex.unlockedQueueSlotCount,
          unlockQueue: codex.unlockQueue,
          firstDrawableCard: codex.themeCardEntries.find((entry) => entry.drawable)?.cardId ?? null,
        },
        challenge: home,
      });
    };

    push('after-20-mainline');

    let lightCount = 0;
    for (let guard = 0; guard < 20; guard += 1) {
      const before = systems.buildGardenPageSummary(progress);
      if (!before.nextNodeCost || progress.totalSunshine < before.nextNodeCost) {
        break;
      }
      const next = systems.lightNextFlowerhouseNode(progress);
      const after = systems.buildGardenPageSummary(next);
      if (after.litNodeCount === before.litNodeCount) {
        break;
      }
      progress = next;
      lightCount += 1;
    }
    push(`after-lighting-${lightCount}`);

    const draw = systems.drawFlowerhouseTheme(progress, Date.now());
    if (draw?.nextProgress) {
      progress = draw.nextProgress;
    }
    push('after-draw');

    let assignResult = null;
    const drawnCardId = draw?.themeCardId ?? null;
    if (drawnCardId) {
      assignResult = systems.assignFlowerhouseThemeUnlockQueueSlot(progress, drawnCardId, 0, Date.now());
      if (assignResult?.nextProgress) {
        progress = assignResult.nextProgress;
      }
    }
    push('after-assign-activation-slot');

    const trialSettlements = [];
    for (let orderIndex = 0; orderIndex < 3; orderIndex += 1) {
      const challengeRoute = {
        source: 'challenge',
        levelIndex: 0,
        challengeGroupId: 'challenge-ch01',
        challengeOrderIndex: orderIndex,
      };
      const challengeSettlement = systems.applyChallengeSettlement(progress, challengeRoute, 60000, false, false);
      if (challengeSettlement?.nextProgress) {
        progress = challengeSettlement.nextProgress;
        trialSettlements.push(challengeSettlement.settlement);
      }
    }
    const claim = systems.claimChallengeChestReward(progress, 'challenge-ch01', 'seed-common-01');
    if (claim?.nextProgress) {
      progress = claim.nextProgress;
    }
    push('after-trial-9-stars-effect-claim');

    progress = systems.normalizeProgressionState({
      ...progress,
      currentPage: 'garden',
      flowerhouseState: {
        ...progress.flowerhouseState,
        selectedIndex: 0,
        selectedThemeCardId: 'dawn-yard-classic',
        currentLightingThemeCardIds: {
          ...progress.flowerhouseState.currentLightingThemeCardIds,
          'dawn-yard': 'dawn-yard-classic',
        },
        slotPlacements: {
          ...progress.flowerhouseState.slotPlacements,
          'dawn-yard': {
            ...(progress.flowerhouseState.slotPlacements['dawn-yard'] ?? {}),
            'chapter-01-slot-01': 'effect-pollen-soft',
          },
        },
      },
    });
    progressionState.setProgressionState(progress);
    push('after-return-to-completed-card-place-effect');

    return {
      draw,
      assignResult,
      claim,
      trialSettlements,
      lightCount,
      snapshots,
      finalProgress: progress,
    };
  }, MODULE_URLS);
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
  const consoleMessages = [];
  const pageErrors = [];
  page.on('console', (message) => consoleMessages.push({ type: message.type(), text: message.text() }));
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const report = {
    previewUrl: PREVIEW_URL,
    startedAt: new Date().toISOString(),
    steps: [],
    findings: [],
    screenshots: {},
  };

  try {
    await page.goto(PREVIEW_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2500);
    await page.waitForFunction(() => window.System && window.cc?.director, null, { timeout: 15000 });
    await setProgressionState(page, {
      currentPage: 'home',
      tutorialProgress: { completed: true, skipped: true, level2Seen: true },
      stamina: 18,
      maxStamina: 60,
      coins: 0,
      totalSunshine: 0,
      lifetimeSunshine: 0,
      levelIndex: 0,
      unlockedLevelCount: 1,
    });
    await loadHome(page);
    const initialHome = await getHomeSnapshot(page);
    report.steps.push({
      label: 'initial-home',
      currentPage: initialHome.debug.currentPage,
      titleText: initialHome.debug.runtime.titleText,
      level: initialHome.debug.runtime.currentLevelNumber,
      stamina: initialHome.debug.runtime.currentStamina,
      coins: initialHome.debug.runtime.coins,
      sunshine: initialHome.debug.runtime.totalSunshine,
      primary: initialHome.debug.runtime.primaryActionText,
    });
    report.screenshots.initialHome = path.resolve(OUTPUT_ROOT, '01-initial-home.png');
    await saveCanvasScreenshot(page, report.screenshots.initialHome);

    const mainline = await simulateMainlineClears(page, 20, { adRecoveryAmount: 6 });
    report.steps.push({
      label: 'after-20-mainline',
      adRecoveries: mainline.timeline.filter((entry) => entry.recoveredByAd).length,
      finalLevelIndex: mainline.progress.levelIndex,
      unlockedLevelCount: mainline.progress.unlockedLevelCount,
      stamina: mainline.progress.stamina,
      coins: mainline.progress.coins,
      sunshine: mainline.progress.totalSunshine,
      boardRange: Array.from(new Set(mainline.timeline.map((entry) => entry.board))),
      sizeTiers: Array.from(new Set(mainline.timeline.map((entry) => entry.sizeTier))),
      timeline: mainline.timeline,
    });

    await loadHome(page);
    const homeAfter20 = await getHomeSnapshot(page);
    report.screenshots.homeAfter20 = path.resolve(OUTPUT_ROOT, '02-home-after-20.png');
    await saveCanvasScreenshot(page, report.screenshots.homeAfter20);

    const systemFlow = await runSystemFlow(page);
    report.steps.push({
      label: 'system-flow',
      draw: systemFlow.draw,
      assignResult: systemFlow.assignResult,
      trialSettlements: systemFlow.trialSettlements,
      claim: systemFlow.claim,
      lightCount: systemFlow.lightCount,
      snapshots: systemFlow.snapshots,
    });

    await loadHome(page);
    await mutateHomeComponent(page, 'openPage', ['garden']);
    await sleep(300);
    const gardenAfterEffect = await getHomeSnapshot(page);
    report.screenshots.gardenAfterEffect = path.resolve(OUTPUT_ROOT, '03-garden-after-effect.png');
    await saveCanvasScreenshot(page, report.screenshots.gardenAfterEffect);
    report.steps.push({
      label: 'garden-after-effect-page',
      currentPage: gardenAfterEffect.debug.currentPage,
      gardenPage: gardenAfterEffect.debug.runtime.gardenPage,
    });

    await mutateHomeComponent(page, 'openPage', ['codex']);
    await sleep(300);
    const codexSnapshot = await getHomeSnapshot(page);
    report.screenshots.codexAfterDraw = path.resolve(OUTPUT_ROOT, '04-codex-after-draw.png');
    await saveCanvasScreenshot(page, report.screenshots.codexAfterDraw);
    report.steps.push({
      label: 'codex-after-draw-page',
      currentPage: codexSnapshot.debug.currentPage,
      codex: codexSnapshot.debug.runtime.codex,
    });

    await mutateHomeComponent(page, 'openPage', ['challenge']);
    await sleep(300);
    const challengeSnapshot = await getHomeSnapshot(page);
    report.screenshots.challengeAfterClaim = path.resolve(OUTPUT_ROOT, '05-challenge-after-claim.png');
    await saveCanvasScreenshot(page, report.screenshots.challengeAfterClaim);
    report.steps.push({
      label: 'challenge-after-claim-page',
      currentPage: challengeSnapshot.debug.currentPage,
      challenge: challengeSnapshot.debug.runtime.challenge,
      challengeChest: challengeSnapshot.debug.runtime.challengeChest,
      heroProgressText: challengeSnapshot.debug.runtime.heroProgressText,
      rewardPreviewText: challengeSnapshot.debug.runtime.rewardPreviewText,
    });

    const finalProgress = await readProgressionState(page);
    const finalGarden = gardenAfterEffect.debug.runtime.gardenPage;
    const finalCodex = codexSnapshot.debug.runtime.codex;
    const finalChallenge = challengeSnapshot.debug.runtime.challenge;
    const snapshotByLabel = Object.fromEntries((systemFlow.snapshots || []).map((entry) => [entry.label, entry]));
    const afterLightingSnapshot = snapshotByLabel['after-lighting-12'] || null;
    const afterDrawSnapshot = snapshotByLabel['after-draw'] || null;
    const afterAssignSnapshot = snapshotByLabel['after-assign-activation-slot'] || null;
    const afterEffectClaimSnapshot = snapshotByLabel['after-trial-9-stars-effect-claim'] || null;
    const assertions = [
      {
        key: 'mainline_reaches_20',
        passed: mainline.progress.unlockedLevelCount >= 21 || mainline.progress.levelIndex >= 20,
        detail: { levelIndex: mainline.progress.levelIndex, unlockedLevelCount: mainline.progress.unlockedLevelCount },
      },
      {
        key: 'mainline_needs_stamina_support',
        passed: mainline.timeline.some((entry) => entry.recoveredByAd),
        detail: { adRecoveries: mainline.timeline.filter((entry) => entry.recoveredByAd).length },
      },
      {
        key: 'flowerhouse_lighting_progresses',
        passed: systemFlow.lightCount > 0 && (afterLightingSnapshot?.garden?.litNodeCount ?? 0) >= 15,
        detail: { lightCount: systemFlow.lightCount, garden: afterLightingSnapshot?.garden ?? null },
      },
      {
        key: 'draw_does_not_steal_flowerhouse_lighting_target',
        passed:
          !!afterLightingSnapshot?.garden?.card &&
          !!afterDrawSnapshot?.garden?.card &&
          afterLightingSnapshot.garden.card === afterDrawSnapshot.garden.card &&
          afterLightingSnapshot.codex.currentLightingThemeCardId === afterDrawSnapshot.codex.currentLightingThemeCardId,
        detail: {
          beforeDrawGardenCard: afterLightingSnapshot?.garden ?? null,
          afterDrawGardenCard: afterDrawSnapshot?.garden ?? null,
          beforeDrawCodexState: afterLightingSnapshot?.codex ?? null,
          afterDrawCodexState: afterDrawSnapshot?.codex ?? null,
          expected: 'draw changes codex discovery only, not flowerhouse current lighting card',
        },
      },
      {
        key: 'codex_draw_consumes_coins_and_gets_card',
        passed: !!systemFlow.draw?.themeCardId && finalCodex.drawnThemeCardCount + finalCodex.unlockingThemeCardCount + finalCodex.unlockedThemeCardCount >= 2,
        detail: { draw: systemFlow.draw, coins: finalProgress.coins, codexCounts: finalCodex },
      },
      {
        key: 'activation_does_not_steal_flowerhouse_lighting_target',
        passed:
          !!afterLightingSnapshot?.garden?.card &&
          !!afterAssignSnapshot?.garden?.card &&
          afterLightingSnapshot.garden.card === afterAssignSnapshot.garden.card &&
          afterLightingSnapshot.codex.currentLightingThemeCardId === afterAssignSnapshot.codex.currentLightingThemeCardId,
        detail: {
          beforeActivationGardenCard: afterLightingSnapshot?.garden ?? null,
          afterActivationGardenCard: afterAssignSnapshot?.garden ?? null,
          beforeActivationCodexState: afterLightingSnapshot?.codex ?? null,
          afterActivationCodexState: afterAssignSnapshot?.codex ?? null,
          expected: 'activation queue changes codex activation state only, not flowerhouse current lighting card',
        },
      },
      {
        key: 'activation_queue_has_card',
        passed: finalCodex.unlockQueue.length > 0 || finalCodex.unlockingThemeCardCount > 0,
        detail: { unlockQueue: finalCodex.unlockQueue, unlockingThemeCardCount: finalCodex.unlockingThemeCardCount },
      },
      {
        key: 'trial_unlocks_effects',
        passed:
          (afterEffectClaimSnapshot?.challenge?.stars ?? 0) >= 9 &&
          !!finalProgress.collectionState.unlockedAtmosphereEffectIds['effect-pollen-soft'] &&
          !!finalProgress.collectionState.unlockedAtmosphereEffectIds['effect-sun-motes'],
        detail: {
          trialSettlements: systemFlow.trialSettlements,
          claim: systemFlow.claim,
          challenge: afterEffectClaimSnapshot?.challenge ?? null,
          unlockedAtmosphereEffectIds: finalProgress.collectionState.unlockedAtmosphereEffectIds,
        },
      },
      {
        key: 'effect_visible_in_garden_state',
        passed: finalGarden.slotSummaries.some((slot) => slot.placedEffectId === 'effect-pollen-soft' && slot.statusKey === 'equipped'),
        detail: { slotSummaries: finalGarden.slotSummaries },
      },
      {
        key: 'challenge_remains_optional_side_loop',
        passed: finalChallenge.unlocked === true && finalChallenge.stars >= 9,
        detail: finalChallenge,
      },
    ];
    report.assertions = assertions;
    report.findings = assertions.filter((entry) => !entry.passed);
    report.console = {
      total: consoleMessages.length,
      severe: consoleMessages.filter((entry) => ['error', 'warning'].includes(entry.type)),
    };
    report.pageErrors = pageErrors;
    report.finishedAt = new Date().toISOString();
    report.allPassed = report.findings.length === 0 && pageErrors.length === 0;
  } finally {
    await browser.close();
  }

  const reportPath = path.resolve(OUTPUT_ROOT, 'new-player-flow-audit-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.allPassed ? 0 : 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
