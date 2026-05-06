const assert = require('node:assert/strict');
const path = require('node:path');

require('../node_modules/typescript/lib/typescript.js');

const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'temp', 'growth-slimming-smoke-check');

function buildWithTsc() {
  const cp = require('node:child_process');
  const tscCli = path.join(projectRoot, 'node_modules', 'typescript', 'bin', 'tsc');
  cp.execFileSync(
    process.execPath,
    [
      tscCli,
      '--module', 'commonjs',
      '--target', 'es2020',
      '--esModuleInterop',
      '--skipLibCheck',
      '--moduleResolution', 'node',
      '--outDir', outDir,
      'assets/scripts/presentation/domain/chapter/ChapterDefinition.ts',
      'assets/scripts/presentation/domain/level/LevelDefinition.ts',
      'assets/scripts/presentation/domain/progression/ChallengeConfig.ts',
      'assets/scripts/presentation/domain/platform/ProgressionStorage.ts',
      'assets/scripts/presentation/domain/progression/ProgressionState.ts',
      'assets/scripts/presentation/domain/progression/ProgressionSystems.ts',
    ],
    { cwd: projectRoot, stdio: 'pipe' },
  );
}

function loadCompiled(modulePath) {
  return require(path.join(outDir, modulePath));
}

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

function run() {
  global.localStorage = makeLocalStorage();
  buildWithTsc();

  const progressionState = loadCompiled('progression/ProgressionState.js');
  const progressionSystems = loadCompiled('progression/ProgressionSystems.js');

  const {
    createDefaultProgressionState,
    createFlowerhouseState,
  } = progressionState;

  const {
    normalizeProgressionState,
    buildCodexPageSummary,
    buildGardenPageSummary,
    claimThemeSeriesReward,
  } = progressionSystems;

  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, ok: true });
    } catch (error) {
      results.push({ name, ok: false, error });
    }
  }

  test('章节进度开放节奏正确', () => {
    const progress = normalizeProgressionState({
      ...createDefaultProgressionState(),
      unlockedLevelCount: 30,
      currentPage: 'codex',
    });
    const codex = buildCodexPageSummary(progress);
    const states = Object.fromEntries(codex.themeCardEntries.map((entry) => [entry.cardId, entry.openState]));
    assert.equal(states['dawn-yard-classic'], 'lighting');
    assert.equal(states['dawn-yard-gilded'], 'lighting');
    assert.equal(states['dawn-yard-sunlit'], 'locked');
    assert.equal(states['terrace-house-classic'], 'open');
    assert.equal(states['terrace-house-tea'], 'open');
    assert.equal(states['terrace-house-glow'], 'locked');
    assert.equal(states['glass-garden-classic'], 'open');
    assert.equal(states['glass-garden-silver'], 'locked');
    assert.equal(states['glass-garden-aurora'], 'locked');
  });

  test('花房下一张优先指向已开放未完成卡', () => {
    const progress = normalizeProgressionState({
      ...createDefaultProgressionState(),
      currentPage: 'garden',
      unlockedLevelCount: 30,
      flowerhouseState: {
        ...createFlowerhouseState(),
        selectedIndex: 0,
        selectedThemeCardId: 'dawn-yard-classic',
        currentLightingThemeCardIds: {
          'dawn-yard': 'dawn-yard-classic',
        },
        themeCardProgress: {
          'dawn-yard-classic': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
        },
      },
    });
    const garden = buildGardenPageSummary(progress);
    assert.equal(garden.currentLightingThemeCardId, 'dawn-yard-classic');
    assert.equal(garden.unlockedBatchCount, 15);

    const codex = buildCodexPageSummary(progress);
    const nextOpen = codex.themeCardEntries
      .filter((entry) => entry.openState === 'open' || entry.openState === 'lighting')
      .find((entry) => entry.cardId !== 'dawn-yard-classic');
    assert.ok(nextOpen);
    assert.equal(nextOpen.cardId, 'dawn-yard-gilded');
  });

  test('系列完成奖励可领且数值正确', () => {
    const base = createDefaultProgressionState();
    const progress = normalizeProgressionState({
      ...base,
      currentPage: 'codex',
      unlockedLevelCount: 35,
      stamina: 40,
      maxStamina: 60,
      coins: 100,
      flowerhouseState: {
        ...base.flowerhouseState,
        themeCardProgress: {
          'dawn-yard-classic': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
          'dawn-yard-gilded': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
          'dawn-yard-sunlit': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
        },
      },
    });
    const codex = buildCodexPageSummary(progress);
    const series = codex.themeSeriesEntries.find((entry) => entry.seriesId === 'series-morning-courtyard');
    assert.ok(series);
    assert.equal(series.completed, true);
    assert.equal(series.rewardClaimable, true);
    const claim = claimThemeSeriesReward(progress, 'series-morning-courtyard');
    assert.ok(claim);
    assert.equal(claim.rewardStamina, 6);
    assert.equal(claim.rewardCoins, 60);
    assert.equal(claim.nextProgress.stamina, 46);
    assert.equal(claim.nextProgress.coins, 160);
    assert.equal(
      claim.nextProgress.collectionState.codexMilestoneClaims['theme-series:series-morning-courtyard'],
      true,
    );
  });

  test('旧存档字段不会回写且未开放选中卡不会抢占当前花房', () => {
    const legacyLike = {
      ...createDefaultProgressionState(),
      currentPage: 'codex',
      unlockedLevelCount: 10,
      flowerhouseState: {
        ...createFlowerhouseState(),
        selectedThemeCardId: 'glass-garden-aurora',
        themeUnlockQueue: [
          {
            themeId: 'glass-garden',
            themeCardId: 'glass-garden-aurora',
            queuedAt: 1,
            unlockStartedAt: 1,
            unlockReadyAt: 9999999999999,
          },
        ],
        lastDrawnThemeId: 'glass-garden',
        lastDrawnThemeCardId: 'glass-garden-aurora',
        themeFragments: 12,
      },
    };
    const normalized = normalizeProgressionState(legacyLike);
    assert.equal(normalized.flowerhouseState.selectedThemeCardId, 'glass-garden-aurora');
    assert.equal('themeUnlockQueue' in normalized.flowerhouseState, false);
    assert.equal('lastDrawnThemeId' in normalized.flowerhouseState, false);
    assert.equal('lastDrawnThemeCardId' in normalized.flowerhouseState, false);
    assert.equal('themeFragments' in normalized.flowerhouseState, false);

    const garden = buildGardenPageSummary({
      ...normalized,
      currentPage: 'garden',
      flowerhouseState: {
        ...normalized.flowerhouseState,
        selectedIndex: 0,
      },
    });
    assert.notEqual(garden.themeCardId, 'glass-garden-aurora');
    assert.equal(garden.discoverLevel, 1);
  });

  test('旧页面名会迁移到当前页面模型', () => {
    const fromInventory = normalizeProgressionState({
      ...createDefaultProgressionState(),
      currentPage: 'inventory',
    });
    const fromThemeDraw = normalizeProgressionState({
      ...createDefaultProgressionState(),
      currentPage: 'themeDraw',
    });
    assert.equal(fromInventory.currentPage, 'garden');
    assert.equal(fromThemeDraw.currentPage, 'codex');
  });

  test('主题卡状态覆盖 locked/open/lighting/completed 四态', () => {
    const base = createDefaultProgressionState();

    const lockedProgress = normalizeProgressionState({
      ...base,
      currentPage: 'codex',
      unlockedLevelCount: 1,
    });
    const lockedCodex = buildCodexPageSummary(lockedProgress);
    const locked = lockedCodex.themeCardEntries.find((entry) => entry.cardId === 'terrace-house-classic');
    assert.ok(locked);
    assert.equal(locked.openState, 'locked');
    assert.equal(locked.discoverLevel, 10);
    assert.match(locked.statusLabel, /10/);

    const openProgress = normalizeProgressionState({
      ...base,
      currentPage: 'codex',
      unlockedLevelCount: 10,
    });
    const openCodex = buildCodexPageSummary(openProgress);
    const open = openCodex.themeCardEntries.find((entry) => entry.cardId === 'terrace-house-classic');
    assert.ok(open);
    assert.equal(open.openState, 'open');

    const lightingProgress = normalizeProgressionState({
      ...base,
      currentPage: 'garden',
      unlockedLevelCount: 10,
      flowerhouseState: {
        ...base.flowerhouseState,
        selectedIndex: 1,
        selectedThemeCardId: 'terrace-house-classic',
        currentLightingThemeCardIds: {
          'terrace-house': 'terrace-house-classic',
        },
        themeCardProgress: {
          'terrace-house-classic': {
            unlockedBatchCount: 5,
            lastUnlockedBatchId: 'terrace-house-batch-05',
          },
        },
      },
    });
    const lighting = buildGardenPageSummary(lightingProgress);
    assert.equal(lighting.themeOpenState, 'lighting');
    assert.match(lighting.themeStateLabel, /5\/15/);

    const completedProgress = normalizeProgressionState({
      ...base,
      currentPage: 'garden',
      unlockedLevelCount: 10,
      flowerhouseState: {
        ...base.flowerhouseState,
        selectedIndex: 1,
        selectedThemeCardId: 'terrace-house-classic',
        currentLightingThemeCardIds: {
          'terrace-house': 'terrace-house-classic',
        },
        themeCardProgress: {
          'terrace-house-classic': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'terrace-house-batch-15',
          },
        },
      },
    });
    const completed = buildGardenPageSummary(completedProgress);
    assert.equal(completed.themeOpenState, 'completed');
    assert.equal(completed.themeActionLabel, '进入花房');
  });

  test('系列奖励领取后不可重复领取且体力受上限约束', () => {
    const base = createDefaultProgressionState();
    const ready = normalizeProgressionState({
      ...base,
      currentPage: 'codex',
      unlockedLevelCount: 35,
      stamina: 58,
      maxStamina: 60,
      coins: 20,
      flowerhouseState: {
        ...base.flowerhouseState,
        themeCardProgress: {
          'dawn-yard-classic': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
          'dawn-yard-gilded': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
          'dawn-yard-sunlit': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
        },
      },
    });
    const first = claimThemeSeriesReward(ready, 'series-morning-courtyard');
    assert.ok(first);
    assert.equal(first.nextProgress.stamina, 60);
    assert.equal(first.nextProgress.coins, 80);
    const second = claimThemeSeriesReward(first.nextProgress, 'series-morning-courtyard');
    assert.equal(second, null);
  });

  test('系列进度会给出下一张未开放卡的明确关卡门槛', () => {
    const progress = normalizeProgressionState({
      ...createDefaultProgressionState(),
      currentPage: 'codex',
      unlockedLevelCount: 21,
    });
    const codex = buildCodexPageSummary(progress);
    const series = codex.themeSeriesEntries.find((entry) => entry.seriesId === 'series-glass-garden');
    assert.ok(series);
    assert.equal(series.nextCardOpenState, 'locked');
    assert.equal(series.nextCardDiscoverLevel, 25);
    assert.match(series.nextCardStatusLabel ?? '', /25/);
  });

  test('系列奖励领取后状态会切回已完成而不是继续可领奖', () => {
    const base = createDefaultProgressionState();
    const ready = normalizeProgressionState({
      ...base,
      currentPage: 'codex',
      unlockedLevelCount: 35,
      flowerhouseState: {
        ...base.flowerhouseState,
        themeCardProgress: {
          'dawn-yard-classic': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
          'dawn-yard-gilded': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
          'dawn-yard-sunlit': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
        },
      },
    });
    const claimed = claimThemeSeriesReward(ready, 'series-morning-courtyard');
    assert.ok(claimed);
    const codexAfter = buildCodexPageSummary(claimed.nextProgress);
    const seriesAfter = codexAfter.themeSeriesEntries.find((entry) => entry.seriesId === 'series-morning-courtyard');
    assert.ok(seriesAfter);
    assert.equal(seriesAfter.rewardClaimable, false);
    assert.equal(seriesAfter.rewardClaimed, true);
    assert.equal(seriesAfter.completed, true);
  });

  test('当前卡完成后仍有其他开放卡时 花房会继续落在可推进状态', () => {
    const base = createDefaultProgressionState();
    const progress = normalizeProgressionState({
      ...base,
      currentPage: 'garden',
      unlockedLevelCount: 30,
      flowerhouseState: {
        ...base.flowerhouseState,
        selectedIndex: 0,
        selectedThemeCardId: 'dawn-yard-classic',
        currentLightingThemeCardIds: {
          'dawn-yard': 'dawn-yard-classic',
        },
        themeCardProgress: {
          'dawn-yard-classic': {
            unlockedBatchCount: 15,
            lastUnlockedBatchId: 'dawn-yard-batch-15',
          },
        },
      },
    });
    const garden = buildGardenPageSummary(progress);
    assert.equal(garden.themeOpenState, 'completed');

    const codex = buildCodexPageSummary(progress);
    const nextCard = codex.themeCardEntries.find((entry) => entry.cardId === 'dawn-yard-gilded');
    assert.ok(nextCard);
    assert.equal(nextCard.openState, 'lighting');
  });

  const failed = results.filter((item) => !item.ok);
  for (const item of results) {
    if (item.ok) {
      console.log(`PASS ${item.name}`);
    } else {
      console.log(`FAIL ${item.name}`);
      console.log(item.error && item.error.stack ? item.error.stack : String(item.error));
    }
  }

  if (failed.length > 0) {
    process.exitCode = 1;
  } else {
    console.log(`OK ${results.length} checks passed`);
  }
}

run();
