import { CHAPTER_DEFINITIONS, ChapterDefinition } from '../chapter/ChapterDefinition';
import { getMainLevelCount, LevelDefinition } from '../level/LevelDefinition';
import { ChallengeGroupDefinition } from './ChallengeConfig';
import {
    ChallengeGroupProgressState,
    CollectionState,
    createCollectionState,
    createDailyTaskState,
    createFlowerhouseState,
    DailyTaskId,
    DailyTaskState,
    FlowerhouseState,
    getCurrentDateKey,
    ProgressionState,
    PROTOTYPE_DEFAULT_HINT_STOCK,
    PROTOTYPE_DEFAULT_REVEAL_STOCK,
    PROTOTYPE_INITIAL_STAMINA,
    PROTOTYPE_MAX_LIVES,
    PROTOTYPE_STAMINA_RULE_VERSION,
} from './ProgressionState';
import { CHALLENGE_GROUPS } from './ChallengeConfig';

export const LIFE_RECOVER_MS = 15 * 60 * 1000;
export const MAIN_LEVEL_STAMINA_COST = 3;
export const REVEAL_TOOL_UNLOCK_LEVEL = 4;

export interface GardenLevelConfig {
    level: number;
    cost: number;
    name: string;
    hintBonus: number;
    revealBonus: number;
    coinBonus: number;
    taskSunBonus: number;
}

export interface GardenBonuses {
    hintBonus: number;
    revealBonus: number;
    coinBonus: number;
    taskSunBonus: number;
}

export interface DailyTaskDefinition {
    id: DailyTaskId;
    title: string;
    target: number;
    rewardSun: number;
    rewardCoin: number;
    rewardStamina: number;
}

export interface ClaimableDailyReward {
    rewardSun: number;
    rewardCoin: number;
    rewardStamina: number;
    count: number;
}

export interface DailyTaskSummary {
    completedCount: number;
    totalCount: number;
    headline: string;
    detail: string;
    claimableReward: ClaimableDailyReward;
}

export interface MainLevelToolState {
    hintStock: number;
    revealStock: number;
    revealLocked: boolean;
}

export interface MainLevelSettlement {
    baseCoin: number;
    bonusCoin: number;
    coins: number;
    sunshine: number;
    perfectClear: boolean;
    unlockedLevelCount: number;
}

export interface GardenUpgradeSummary {
    currentLevel: number;
    currentName: string;
    nextLevel: number | null;
    nextName: string | null;
    cost: number;
    affordable: boolean;
    progress: number;
    remainingSunshine: number;
}

export interface ChallengeHomeSummary {
    groupId: string;
    name: string;
    unlocked: boolean;
    stars: number;
    totalStars: number;
    completedCount: number;
    totalCount: number;
    remainingStarsToNextChest: number;
    nextChestId: string | null;
    hint: string;
}

export interface FlowerhouseSlotSummary {
    slotId: string;
    title: string;
    unlocked: boolean;
    placedFlowerId: string | null;
    placedFlowerName: string | null;
}

export interface GardenPageSummary {
    themeId: string;
    themeName: string;
    themeSubtitle: string;
    selectedIndex: number;
    unlockedThemeCount: number;
    totalThemeCount: number;
    litNodeCount: number;
    totalNodeCount: number;
    litProgress: number;
    nextNodeTitle: string | null;
    nextNodeCost: number;
    unlockedSlotCount: number;
    totalSlotCount: number;
    placedSlotCount: number;
    ownedFlowerCount: number;
    ownedFlowerPreview: string[];
    slotSummaries: FlowerhouseSlotSummary[];
}

interface FlowerCatalogEntry {
    id: string;
    name: string;
    rarity: 'common' | 'rare';
}

interface FlowerhouseNodeDefinition {
    id: string;
    title: string;
    costSunshine: number;
}

interface FlowerhouseSlotDefinition {
    slotId: string;
    title: string;
    unlockAfterNodeId?: string;
}

interface FlowerhouseThemeDefinition {
    id: string;
    name: string;
    subtitle: string;
    unlockGardenLevel: number;
    unlockPlayerLevel: number;
    initialLitNodeCount: number;
    nodes: FlowerhouseNodeDefinition[];
    slots: FlowerhouseSlotDefinition[];
}

export const GARDEN_LEVELS: GardenLevelConfig[] = [
    { level: 1, cost: 0, name: '\u82b1\u623f\u82bd\u82bd', hintBonus: 0, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 2, cost: 20, name: '\u82b1\u67b6\u5c0f\u5c4b', hintBonus: 1, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 3, cost: 45, name: '\u9633\u5149\u6e29\u5ba4', hintBonus: 1, revealBonus: 0, coinBonus: 2, taskSunBonus: 0 },
    { level: 4, cost: 80, name: '\u7e41\u82b1\u6e29\u5ba4', hintBonus: 1, revealBonus: 1, coinBonus: 2, taskSunBonus: 0 },
    { level: 5, cost: 130, name: '\u68a6\u5e7b\u82b1\u623f', hintBonus: 1, revealBonus: 1, coinBonus: 3, taskSunBonus: 6 },
];

const FLOWER_CATALOG: FlowerCatalogEntry[] = [
    { id: 'daisy-morning', name: '\u6668\u9732\u96cf\u83ca', rarity: 'common' },
    { id: 'sunbloom-mini', name: '\u5c0f\u592a\u9633\u82b1', rarity: 'common' },
    { id: 'pink-bellbud', name: '\u7c89\u94c3\u82b1\u82de', rarity: 'common' },
    { id: 'rose-sunrise', name: '\u6668\u66e6\u73ab\u7470', rarity: 'rare' },
    { id: 'starlight-iris', name: '\u661f\u5149\u9e22\u5c3e', rarity: 'rare' },
];

const FLOWERHOUSE_THEME_DEFINITIONS: FlowerhouseThemeDefinition[] = [
    {
        id: 'dawn-yard',
        name: '\u6668\u5149\u5c0f\u9662',
        subtitle: '\u4ece\u5976\u6cb9\u5c0f\u5c4b\u548c\u82b1\u5f84\u6162\u6162\u70b9\u4eae\u7684\u7b2c\u4e00\u5ea7\u6cbb\u6108\u5c0f\u9662',
        unlockGardenLevel: 1,
        unlockPlayerLevel: 1,
        initialLitNodeCount: 1,
        nodes: [
            { id: 'grass', title: '\u5ead\u524d\u8349\u4e1b', costSunshine: 0 },
            { id: 'arch', title: '\u5976\u6cb9\u5c0f\u5c4b', costSunshine: 10 },
            { id: 'bench', title: '\u6668\u5149\u753b\u67b6', costSunshine: 12 },
            { id: 'path', title: '\u77f3\u677f\u82b1\u5f84', costSunshine: 14 },
            { id: 'flowerbed', title: '\u53f3\u4fa7\u82b1\u5883', costSunshine: 17 },
            { id: 'bloom', title: '\u5de6\u4fa7\u82b1\u5883', costSunshine: 20 },
        ],
        slots: [
            { slotId: 'chapter-01-slot-01', title: '\u524d\u666f\u82b1\u4f4d', unlockAfterNodeId: 'path' },
            { slotId: 'chapter-01-slot-02', title: '\u4e3b\u666f\u82b1\u4f4d', unlockAfterNodeId: 'flowerbed' },
        ],
    },
    {
        id: 'terrace-house',
        name: '\u9732\u53f0\u82b1\u9986',
        subtitle: '\u7a7a\u4e2d\u9732\u53f0\u4e0a\u4e00\u70b9\u70b9\u70b9\u4eae\u7684\u7b2c\u4e8c\u5ea7\u82b1\u623f',
        unlockGardenLevel: 3,
        unlockPlayerLevel: 6,
        initialLitNodeCount: 0,
        nodes: [
            { id: 'grass', title: '\u9732\u53f0\u7eff\u690d', costSunshine: 0 },
            { id: 'pots', title: '\u82b1\u7bad\u82b1\u76c6', costSunshine: 10 },
            { id: 'tree', title: '\u653e\u98ce\u82b1\u6811', costSunshine: 14 },
            { id: 'house', title: '\u9732\u53f0\u5c0f\u697c', costSunshine: 18 },
            { id: 'fountain', title: '\u5c0f\u55b7\u6cc9', costSunshine: 16 },
            { id: 'lights', title: '\u4e32\u706f\u88c5\u9970', costSunshine: 20 },
        ],
        slots: [
            { slotId: 'chapter-02-slot-01', title: '\u9732\u53f0\u82b1\u4f4d', unlockAfterNodeId: 'tree' },
            { slotId: 'chapter-02-slot-02', title: '\u6cc9\u773c\u82b1\u4f4d', unlockAfterNodeId: 'fountain' },
            { slotId: 'chapter-02-slot-03', title: '\u706f\u4e32\u82b1\u4f4d', unlockAfterNodeId: 'lights' },
        ],
    },
    {
        id: 'glass-garden',
        name: '\u661f\u9732\u73bb\u7483\u9662',
        subtitle: '\u70b9\u4eae\u591c\u665a\u7684\u5149\uff0c\u628a\u6574\u5ea7\u82b1\u56ed\u53d8\u6210\u63d2\u753b',
        unlockGardenLevel: 5,
        unlockPlayerLevel: 12,
        initialLitNodeCount: 0,
        nodes: [
            { id: 'grass', title: '\u6668\u9732\u8349\u5761', costSunshine: 0 },
            { id: 'path', title: '\u6c34\u5149\u5c0f\u5f84', costSunshine: 12 },
            { id: 'arch', title: '\u900f\u660e\u62f1\u5eca', costSunshine: 16 },
            { id: 'greenhouse', title: '\u6c34\u6676\u82b1\u5c4b', costSunshine: 24 },
            { id: 'fountain', title: '\u661f\u5149\u6cc9\u773c', costSunshine: 18 },
            { id: 'lights', title: '\u6696\u661f\u4e32\u706f', costSunshine: 22 },
        ],
        slots: [
            { slotId: 'chapter-03-slot-01', title: '\u6668\u9732\u82b1\u4f4d', unlockAfterNodeId: 'path' },
            { slotId: 'chapter-03-slot-02', title: '\u73bb\u7483\u82b1\u4f4d', unlockAfterNodeId: 'greenhouse' },
            { slotId: 'chapter-03-slot-03', title: '\u661f\u5149\u82b1\u4f4d', unlockAfterNodeId: 'lights' },
        ],
    },
];

export const DAILY_TASK_DEFINITIONS: DailyTaskDefinition[] = [
    {
        id: 'clear_levels',
        title: '\u901a\u5173 3 \u5173',
        target: 3,
        rewardSun: 18,
        rewardCoin: 12,
        rewardStamina: 6,
    },
    {
        id: 'collect_sun',
        title: '\u6536\u96c6 12 \u70b9\u9633\u5149',
        target: 12,
        rewardSun: 22,
        rewardCoin: 0,
        rewardStamina: 6,
    },
    {
        id: 'perfect_clear',
        title: '\u65e0\u5931\u8bef\u901a\u5173 1 \u6b21',
        target: 1,
        rewardSun: 14,
        rewardCoin: 18,
        rewardStamina: 9,
    },
];

export function normalizeProgressionState(progress: ProgressionState, todayKey = getCurrentDateKey()): ProgressionState {
    const gardenLevel = Math.max(1, Math.min(GARDEN_LEVELS.length, Number(progress.gardenLevel) || 1));
    const normalized: ProgressionState = {
        ...progress,
        currentPage: progress.currentPage ?? 'level',
        levelIndex: Math.max(0, Number(progress.levelIndex) || 0),
        challengeMenuGroupId: progress.challengeMenuGroupId || CHALLENGE_GROUPS[0]?.id || '',
        unlockedLevelCount: Math.max(1, Number(progress.unlockedLevelCount) || 1),
        coins: Math.max(0, Number(progress.coins) || 0),
        stamina: Number(progress.stamina),
        staminaDateKey: progress.staminaDateKey || todayKey,
        staminaRuleVersion: Number(progress.staminaRuleVersion) || PROTOTYPE_STAMINA_RULE_VERSION,
        maxStamina: Math.max(1, Number(progress.maxStamina) || PROTOTYPE_INITIAL_STAMINA),
        totalSunshine: Math.max(0, Number(progress.totalSunshine) || 0),
        lifetimeSunshine: Math.max(0, Number(progress.lifetimeSunshine) || 0),
        gardenLevel,
        maxLives: Math.max(1, Number(progress.maxLives) || PROTOTYPE_MAX_LIVES),
        nextLifeRecoverAt: Math.max(0, Number(progress.nextLifeRecoverAt) || 0),
        hintStock: Math.max(0, Number(progress.hintStock) || 0),
        revealStock: Math.max(0, Number(progress.revealStock) || 0),
        levelMistakes: Math.max(0, Number(progress.levelMistakes) || 0),
        dailyTasks: normalizeDailyTaskState(progress.dailyTasks, todayKey),
        flowerhouseState: normalizeFlowerhouseState(progress.flowerhouseState),
        collectionState: normalizeCollectionState(progress.collectionState),
        tutorialProgress: {
            completed: !!progress.tutorialProgress?.completed,
            skipped: !!progress.tutorialProgress?.skipped,
            level2Seen: !!progress.tutorialProgress?.level2Seen,
        },
        gardenGuideLevel5Shown: !!progress.gardenGuideLevel5Shown,
    };

    if (normalized.staminaRuleVersion !== PROTOTYPE_STAMINA_RULE_VERSION || normalized.staminaDateKey !== todayKey) {
        normalized.staminaRuleVersion = PROTOTYPE_STAMINA_RULE_VERSION;
        normalized.staminaDateKey = todayKey;
        normalized.stamina = normalized.maxStamina;
    } else if (!Number.isFinite(normalized.stamina)) {
        normalized.stamina = normalized.maxStamina;
    }

    normalized.stamina = clamp(Math.floor(normalized.stamina), 0, normalized.maxStamina);
    return normalized;
}

export function getGardenConfig(level: number): GardenLevelConfig {
    const safeLevel = Math.max(1, Math.min(GARDEN_LEVELS.length, Math.floor(level || 1)));
    return GARDEN_LEVELS[safeLevel - 1];
}

export function getNextGardenConfig(level: number): GardenLevelConfig | null {
    const safeLevel = Math.max(1, Math.floor(level || 1));
    return GARDEN_LEVELS[safeLevel] ?? null;
}

export function getGardenBonuses(gardenLevel: number): GardenBonuses {
    const config = getGardenConfig(gardenLevel);
    return {
        hintBonus: config.hintBonus || 0,
        revealBonus: config.revealBonus || 0,
        coinBonus: config.coinBonus || 0,
        taskSunBonus: config.taskSunBonus || 0,
    };
}

export function buildMainLevelToolState(progress: ProgressionState, levelIndex: number): MainLevelToolState {
    const revealLocked = !isRevealUnlockedForLevel(levelIndex);
    return {
        hintStock: Math.max(0, Number(progress.hintStock) || 0),
        revealStock: Math.max(0, Number(progress.revealStock) || 0),
        revealLocked,
    };
}

export function applyMainLevelRuntimeInventory(progress: ProgressionState, levelIndex: number): ProgressionState {
    const next = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(next.gardenLevel);
    const revealLocked = !isRevealUnlockedForLevel(levelIndex);
    return {
        ...next,
        hintStock: PROTOTYPE_DEFAULT_HINT_STOCK + bonuses.hintBonus,
        revealStock: (revealLocked ? PROTOTYPE_DEFAULT_REVEAL_STOCK : 1) + bonuses.revealBonus,
        levelMistakes: 0,
    };
}

export function buildMainLevelSettlement(
    progress: ProgressionState,
    level: LevelDefinition,
    levelMistakes: number,
): MainLevelSettlement {
    const normalized = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(normalized.gardenLevel);
    const baseCoin = Math.max(0, level.coinReward ?? 0);
    const sunshine = level.solution.flowers.length;
    return {
        baseCoin,
        bonusCoin: bonuses.coinBonus,
        coins: baseCoin + bonuses.coinBonus,
        sunshine,
        perfectClear: levelMistakes === 0,
        unlockedLevelCount: Math.max(
            normalized.unlockedLevelCount,
            Math.min(getMainLevelCount(), normalized.levelIndex + 2),
        ),
    };
}

export function applyMainLevelSettlement(
    progress: ProgressionState,
    level: LevelDefinition,
    levelMistakes: number,
): ProgressionState {
    const next = normalizeProgressionState(progress);
    const settlement = buildMainLevelSettlement(next, level, levelMistakes);
    let dailyTasks = addDailyTaskProgressToState(next.dailyTasks, 'clear_levels', 1);
    dailyTasks = addDailyTaskProgressToState(dailyTasks, 'collect_sun', settlement.sunshine);
    if (settlement.perfectClear) {
        dailyTasks = addDailyTaskProgressToState(dailyTasks, 'perfect_clear', 1);
    }

    return {
        ...next,
        coins: next.coins + settlement.coins,
        totalSunshine: next.totalSunshine + settlement.sunshine,
        lifetimeSunshine: next.lifetimeSunshine + settlement.sunshine,
        unlockedLevelCount: settlement.unlockedLevelCount,
        dailyTasks,
        levelMistakes,
    };
}

export function getClaimableDailyReward(progress: ProgressionState): ClaimableDailyReward {
    const normalized = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(normalized.gardenLevel);
    return DAILY_TASK_DEFINITIONS.reduce<ClaimableDailyReward>(
        (reward, task) => {
            if (normalized.dailyTasks.claimed[task.id]) {
                return reward;
            }
            if (normalized.dailyTasks.progress[task.id] < task.target) {
                return reward;
            }

            reward.rewardSun += task.rewardSun + bonuses.taskSunBonus;
            reward.rewardCoin += task.rewardCoin;
            reward.rewardStamina += task.rewardStamina;
            reward.count += 1;
            return reward;
        },
        {
            rewardSun: 0,
            rewardCoin: 0,
            rewardStamina: 0,
            count: 0,
        },
    );
}

export function getCompletedDailyTaskCount(progress: ProgressionState): number {
    const normalized = normalizeProgressionState(progress);
    return DAILY_TASK_DEFINITIONS.reduce((count, task) => {
        if (normalized.dailyTasks.progress[task.id] >= task.target) {
            return count + 1;
        }
        return count;
    }, 0);
}

export function buildDailyTaskSummary(progress: ProgressionState): DailyTaskSummary {
    const normalized = normalizeProgressionState(progress);
    const completedCount = getCompletedDailyTaskCount(normalized);
    const claimableReward = getClaimableDailyReward(normalized);
    const nextTask = DAILY_TASK_DEFINITIONS.find(
        (task) => normalized.dailyTasks.progress[task.id] < task.target,
    );

    let detail = '\u4eca\u65e5\u4efb\u52a1\u5df2\u5168\u90e8\u5b8c\u6210';
    if (claimableReward.count > 0) {
        detail = `\u53ef\u9886\u53d6 ${claimableReward.count} \u4efd\u5956\u52b1`;
    } else if (nextTask) {
        detail = `${nextTask.title} ${Math.min(normalized.dailyTasks.progress[nextTask.id], nextTask.target)}/${nextTask.target}`;
    }

    return {
        completedCount,
        totalCount: DAILY_TASK_DEFINITIONS.length,
        headline: `${completedCount}/${DAILY_TASK_DEFINITIONS.length}\u5df2\u5b8c\u6210`,
        detail,
        claimableReward,
    };
}

export function claimDailyTaskRewards(progress: ProgressionState): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const claimableReward = getClaimableDailyReward(normalized);
    if (claimableReward.count <= 0) {
        return normalized;
    }

    const claimed = { ...normalized.dailyTasks.claimed };
    for (const task of DAILY_TASK_DEFINITIONS) {
        if (normalized.dailyTasks.progress[task.id] >= task.target) {
            claimed[task.id] = true;
        }
    }

    return {
        ...normalized,
        coins: normalized.coins + claimableReward.rewardCoin,
        stamina: clamp(normalized.stamina + claimableReward.rewardStamina, 0, normalized.maxStamina),
        totalSunshine: normalized.totalSunshine + claimableReward.rewardSun,
        lifetimeSunshine: normalized.lifetimeSunshine + claimableReward.rewardSun,
        dailyTasks: {
            ...normalized.dailyTasks,
            claimed,
        },
    };
}

export function buildGardenUpgradeSummary(progress: ProgressionState): GardenUpgradeSummary {
    const normalized = normalizeProgressionState(progress);
    const current = getGardenConfig(normalized.gardenLevel);
    const next = getNextGardenConfig(normalized.gardenLevel);
    const cost = next?.cost ?? 0;
    const remainingSunshine = next ? Math.max(0, cost - normalized.totalSunshine) : 0;
    return {
        currentLevel: current.level,
        currentName: current.name,
        nextLevel: next?.level ?? null,
        nextName: next?.name ?? null,
        cost,
        affordable: !!next && normalized.totalSunshine >= cost,
        progress: next ? clamp(normalized.totalSunshine / Math.max(1, cost), 0, 1) : 1,
        remainingSunshine,
    };
}

export function canUpgradeGarden(progress: ProgressionState): boolean {
    return buildGardenUpgradeSummary(progress).affordable;
}

export function applyGardenUpgrade(progress: ProgressionState): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const next = getNextGardenConfig(normalized.gardenLevel);
    if (!next || normalized.totalSunshine < next.cost) {
        return normalized;
    }

    return {
        ...normalized,
        gardenLevel: next.level,
        totalSunshine: Math.max(0, normalized.totalSunshine - next.cost),
    };
}

export function isChallengeGroupUnlocked(
    progress: ProgressionState,
    group: ChallengeGroupDefinition = CHALLENGE_GROUPS[0],
): boolean {
    if (!group) {
        return false;
    }

    if (group.unlockRule.type === 'complete_chapter') {
        const chapter = getChapterById(group.unlockRule.chapterId);
        const completedLevelCount = getCompletedMainLevelCount(progress);
        return completedLevelCount >= (chapter?.mainLevelCount ?? Number.MAX_SAFE_INTEGER);
    }

    return false;
}

export function buildChallengeHomeSummary(
    progress: ProgressionState,
    group: ChallengeGroupDefinition = CHALLENGE_GROUPS[0],
): ChallengeHomeSummary {
    const normalized = normalizeProgressionState(progress);
    const challengeProgress = group
        ? normalized.collectionState.challengeProgress[group.id] ?? normalizeChallengeGroupProgress(undefined)
        : normalizeChallengeGroupProgress(undefined);
    const completedCount = group
        ? group.levels.reduce((count, level) => {
              const stars = challengeProgress.levelResults[level.challengeLevelId]?.stars ?? 0;
              return stars > 0 ? count + 1 : count;
          }, 0)
        : 0;
    const nextChest = group?.starChests.find((chest) => chest.stars > challengeProgress.stars) ?? null;
    const unlocked = group ? isChallengeGroupUnlocked(normalized, group) : false;
    const chapter = group ? getChapterById(group.chapterId) : null;

    let hint = '\u5f53\u524d\u6ca1\u6709\u8bd5\u70bc\u7ec4';
    if (group) {
        if (unlocked) {
            hint = nextChest
                ? `\u5df2\u6536\u96c6 ${challengeProgress.stars} \u661f\uff0c\u8ddd\u4e0b\u4e00\u793c\u76d2\u8fd8\u5dee ${Math.max(0, nextChest.stars - challengeProgress.stars)} \u661f`
                : `\u8bd5\u70bc\u661f\u7ea7\u5df2\u62ff\u6ee1 ${challengeProgress.stars}/${group.totalStars}`;
        } else {
            hint = `\u5b8c\u6210${chapter?.name ?? '\u5bf9\u5e94\u7ae0\u8282'} ${chapter?.mainLevelCount ?? group.levelCount} \u5173\u540e\u89e3\u9501`;
        }
    }

    return {
        groupId: group?.id ?? '',
        name: group?.name ?? '\u9650\u65f6\u8bd5\u70bc',
        unlocked,
        stars: challengeProgress.stars,
        totalStars: group?.totalStars ?? 0,
        completedCount,
        totalCount: group?.levels.length ?? 0,
        remainingStarsToNextChest: nextChest ? Math.max(0, nextChest.stars - challengeProgress.stars) : 0,
        nextChestId: nextChest?.chestId ?? null,
        hint,
    };
}

export function buildGardenPageSummary(progress: ProgressionState): GardenPageSummary {
    const normalized = normalizeProgressionState(progress);
    const selectedTheme = getSelectedFlowerhouseTheme(normalized);
    const themeProgress = Math.max(
        0,
        Math.min(selectedTheme.nodes.length, Number(normalized.flowerhouseState.progress[selectedTheme.id]) || 0),
    );
    const nextNode = selectedTheme.nodes[themeProgress] ?? null;
    const slotPlacements = normalized.flowerhouseState.slotPlacements[selectedTheme.id] ?? {};
    const slotSummaries = selectedTheme.slots.map((slot) => {
        const unlocked = isFlowerhouseSlotUnlocked(selectedTheme, themeProgress, slot);
        const placedFlowerId = slotPlacements[slot.slotId] || '';
        const placedFlower = placedFlowerId ? getFlowerCatalogEntry(placedFlowerId) : null;
        return {
            slotId: slot.slotId,
            title: slot.title,
            unlocked,
            placedFlowerId: placedFlowerId || null,
            placedFlowerName: placedFlower?.name ?? null,
        };
    });
    const ownedFlowerPreview = FLOWER_CATALOG.filter(
        (flower) => (normalized.collectionState.ownedFlowers[flower.id] ?? 0) > 0,
    )
        .sort((a, b) => {
            const rarityGap = getFlowerRarityWeight(b.rarity) - getFlowerRarityWeight(a.rarity);
            if (rarityGap !== 0) {
                return rarityGap;
            }
            return a.name.localeCompare(b.name);
        })
        .slice(0, 3)
        .map((flower) => flower.name);

    const unlockedThemeCount = FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) =>
        isFlowerhouseThemeUnlocked(normalized, theme),
    ).length;

    return {
        themeId: selectedTheme.id,
        themeName: selectedTheme.name,
        themeSubtitle: selectedTheme.subtitle,
        selectedIndex: normalized.flowerhouseState.selectedIndex,
        unlockedThemeCount: Math.max(1, unlockedThemeCount),
        totalThemeCount: FLOWERHOUSE_THEME_DEFINITIONS.length,
        litNodeCount: themeProgress,
        totalNodeCount: selectedTheme.nodes.length,
        litProgress: selectedTheme.nodes.length > 0 ? clamp(themeProgress / selectedTheme.nodes.length, 0, 1) : 0,
        nextNodeTitle: nextNode?.title ?? null,
        nextNodeCost: nextNode?.costSunshine ?? 0,
        unlockedSlotCount: slotSummaries.filter((slot) => slot.unlocked).length,
        totalSlotCount: slotSummaries.length,
        placedSlotCount: slotSummaries.filter((slot) => !!slot.placedFlowerId).length,
        ownedFlowerCount: Object.values(normalized.collectionState.ownedFlowers).filter((count) => count > 0).length,
        ownedFlowerPreview,
        slotSummaries,
    };
}

export function isRevealUnlockedForLevel(levelIndex: number): boolean {
    return levelIndex + 1 >= REVEAL_TOOL_UNLOCK_LEVEL;
}

function normalizeDailyTaskState(taskState: DailyTaskState | undefined, todayKey: string): DailyTaskState {
    if (!taskState || taskState.dateKey !== todayKey) {
        return createDailyTaskState(todayKey);
    }

    return {
        dateKey: taskState.dateKey,
        progress: {
            clear_levels: Math.max(0, Number(taskState.progress?.clear_levels) || 0),
            collect_sun: Math.max(0, Number(taskState.progress?.collect_sun) || 0),
            perfect_clear: Math.max(0, Number(taskState.progress?.perfect_clear) || 0),
        },
        claimed: {
            clear_levels: !!taskState.claimed?.clear_levels,
            collect_sun: !!taskState.claimed?.collect_sun,
            perfect_clear: !!taskState.claimed?.perfect_clear,
        },
    };
}

function normalizeFlowerhouseState(state: FlowerhouseState | undefined): FlowerhouseState {
    if (!state) {
        return createFlowerhouseState();
    }

    return {
        selectedIndex: Math.max(0, Number(state.selectedIndex) || 0),
        progress: { ...(state.progress ?? {}) },
        slotPlacements: Object.fromEntries(
            Object.entries(state.slotPlacements ?? {}).map(([key, value]) => [key, { ...value }]),
        ),
    };
}

function normalizeCollectionState(state: CollectionState | undefined): CollectionState {
    const defaults = createCollectionState();
    if (!state) {
        return defaults;
    }

    return {
        ownedFlowers: { ...state.ownedFlowers },
        flowerExp: { ...state.flowerExp },
        fertilizerStock: { ...state.fertilizerStock },
        claimedChests: { ...state.claimedChests },
        challengeProgress: Object.fromEntries(
            Object.keys(defaults.challengeProgress).map((groupId) => [
                groupId,
                normalizeChallengeGroupProgress(state.challengeProgress?.[groupId]),
            ]),
        ),
        seedPouches: Object.fromEntries(
            Object.entries(state.seedPouches ?? {}).map(([key, value]) => [
                key,
                {
                    activatedAt: Math.max(0, Number(value?.activatedAt) || 0),
                    unlockAt: Math.max(0, Number(value?.unlockAt) || 0),
                },
            ]),
        ),
    };
}

function normalizeChallengeGroupProgress(state: ChallengeGroupProgressState | undefined): ChallengeGroupProgressState {
    return {
        stars: Math.max(0, Number(state?.stars) || 0),
        claimedChestIds: { ...(state?.claimedChestIds ?? {}) },
        levelResults: { ...(state?.levelResults ?? {}) },
    };
}

function addDailyTaskProgressToState(taskState: DailyTaskState, taskId: DailyTaskId, amount: number): DailyTaskState {
    return {
        ...taskState,
        progress: {
            ...taskState.progress,
            [taskId]: Math.max(0, taskState.progress[taskId] + amount),
        },
    };
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function getCompletedMainLevelCount(progress: ProgressionState): number {
    const normalized = normalizeProgressionState(progress);
    return Math.max(0, normalized.unlockedLevelCount - 1);
}

function getChapterById(chapterId: string): ChapterDefinition | null {
    return CHAPTER_DEFINITIONS.find((chapter) => chapter.id === chapterId) ?? null;
}

function getFlowerCatalogEntry(flowerId: string): FlowerCatalogEntry | null {
    return FLOWER_CATALOG.find((entry) => entry.id === flowerId) ?? null;
}

function getFlowerRarityWeight(rarity: FlowerCatalogEntry['rarity']): number {
    return rarity === 'rare' ? 2 : 1;
}

function getSelectedFlowerhouseTheme(progress: ProgressionState): FlowerhouseThemeDefinition {
    const selectedIndex = Math.max(
        0,
        Math.min(FLOWERHOUSE_THEME_DEFINITIONS.length - 1, Math.floor(progress.flowerhouseState.selectedIndex || 0)),
    );
    const selected = FLOWERHOUSE_THEME_DEFINITIONS[selectedIndex];
    if (isFlowerhouseThemeUnlocked(progress, selected)) {
        return selected;
    }

    const fallback =
        FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) => isFlowerhouseThemeUnlocked(progress, theme)).slice(-1)[0] ??
        FLOWERHOUSE_THEME_DEFINITIONS[0];
    return fallback;
}

function isFlowerhouseThemeUnlocked(progress: ProgressionState, theme: FlowerhouseThemeDefinition): boolean {
    return progress.gardenLevel >= theme.unlockGardenLevel || progress.unlockedLevelCount >= theme.unlockPlayerLevel;
}

function isFlowerhouseSlotUnlocked(
    theme: FlowerhouseThemeDefinition,
    litNodeCount: number,
    slot: FlowerhouseSlotDefinition,
): boolean {
    if (!slot.unlockAfterNodeId) {
        return true;
    }
    const nodeIndex = theme.nodes.findIndex((node) => node.id === slot.unlockAfterNodeId);
    if (nodeIndex < 0) {
        return true;
    }
    return litNodeCount > nodeIndex;
}
