const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const outDir = path.join(projectRoot, 'temp', 'growth-slimming-smoke-check');

global.localStorage = {
  getItem() { return null; },
  setItem() {},
  removeItem() {},
};

const progressionState = require(path.join(outDir, 'progression/ProgressionState.js'));
const progressionSystems = require(path.join(outDir, 'progression/ProgressionSystems.js'));

const { createDefaultProgressionState } = progressionState;
const { normalizeProgressionState, buildCodexPageSummary, buildGardenPageSummary } = progressionSystems;

function buildScenario(name, progress) {
  const codex = buildCodexPageSummary(progress);
  const garden = buildGardenPageSummary({ ...progress, currentPage: 'garden' });
  return {
    scenario: name,
    currentPage: progress.currentPage,
    homeSummary: {
      nextLoopState: garden.themeOpenState,
      nextLoopLabel: garden.themeStateLabel,
      nextLoopAction: garden.themeActionLabel,
    },
    gardenSummary: {
      themeId: garden.themeId,
      currentCardId: garden.currentLightingThemeCardId,
      displayCardId: garden.themeCardId,
      state: garden.themeOpenState,
      label: garden.themeStateLabel,
      action: garden.themeActionLabel,
      nextNodeCost: garden.nextNodeCost,
      progress: `${garden.litNodeCount}/${garden.totalNodeCount}`,
    },
    codexSummary: {
      openThemeCardCount: codex.openThemeCardCount,
      lightingThemeCardCount: codex.lightingThemeCardCount,
      completedThemeCardCount: codex.completedThemeCardCount,
      series: codex.themeSeriesEntries.map((entry) => ({
        seriesId: entry.seriesId,
        progress: `${entry.completedCardCount}/${entry.totalCardCount}`,
        completed: entry.completed,
        rewardClaimable: entry.rewardClaimable,
        nextCardId: entry.nextCardId,
        nextCardOpenState: entry.nextCardOpenState,
        nextCardDiscoverLevel: entry.nextCardDiscoverLevel,
      })),
    },
  };
}

const base = createDefaultProgressionState();

const scenarios = [
  buildScenario(
    '首页默认开局',
    normalizeProgressionState({
      ...base,
      currentPage: 'home',
      unlockedLevelCount: 1,
    }),
  ),
  buildScenario(
    '花房点亮中',
    normalizeProgressionState({
      ...base,
      currentPage: 'garden',
      unlockedLevelCount: 30,
      totalSunshine: 20,
      flowerhouseState: {
        ...base.flowerhouseState,
        selectedIndex: 0,
        selectedThemeCardId: 'dawn-yard-classic',
        currentLightingThemeCardIds: {
          'dawn-yard': 'dawn-yard-classic',
        },
        themeCardProgress: {
          'dawn-yard-classic': {
            unlockedBatchCount: 5,
            lastUnlockedBatchId: 'dawn-yard-batch-05',
          },
        },
      },
    }),
  ),
  buildScenario(
    '图鉴进度开放',
    normalizeProgressionState({
      ...base,
      currentPage: 'codex',
      unlockedLevelCount: 30,
    }),
  ),
];

console.log(JSON.stringify({ generatedAt: new Date().toISOString(), scenarios }, null, 2));
