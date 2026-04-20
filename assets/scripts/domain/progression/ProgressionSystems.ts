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

export const GARDEN_LEVELS: GardenLevelConfig[] = [
    { level: 1, cost: 0, name: '\u82b1\u623f\u82bd\u82bd', hintBonus: 0, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 2, cost: 20, name: '\u82b1\u67b6\u5c0f\u5c4b', hintBonus: 1, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 3, cost: 45, name: '\u9633\u5149\u6e29\u5ba4', hintBonus: 1, revealBonus: 0, coinBonus: 2, taskSunBonus: 0 },
    { level: 4, cost: 80, name: '\u7e41\u82b1\u6e29\u5ba4', hintBonus: 1, revealBonus: 1, coinBonus: 2, taskSunBonus: 0 },
    { level: 5, cost: 130, name: '\u68a6\u5e7b\u82b1\u623f', hintBonus: 1, revealBonus: 1, coinBonus: 3, taskSunBonus: 6 },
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
