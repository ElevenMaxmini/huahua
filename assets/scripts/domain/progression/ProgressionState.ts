import { CHALLENGE_GROUPS } from './ChallengeConfig';

export type AppPage = 'tutorial' | 'level' | 'home' | 'garden' | 'challenge' | 'codex';
export type DailyTaskId = 'clear_levels' | 'collect_sun' | 'perfect_clear';

export const PROTOTYPE_INITIAL_STAMINA = 60;
export const PROTOTYPE_STAMINA_RULE_VERSION = 2;
export const PROTOTYPE_DEFAULT_HINT_STOCK = 3;
export const PROTOTYPE_DEFAULT_REVEAL_STOCK = 0;
export const PROTOTYPE_MAX_LIVES = 3;

export interface DailyTaskProgressState {
    clear_levels: number;
    collect_sun: number;
    perfect_clear: number;
}

export interface DailyTaskClaimState {
    clear_levels: boolean;
    collect_sun: boolean;
    perfect_clear: boolean;
}

export interface DailyTaskState {
    dateKey: string;
    progress: DailyTaskProgressState;
    claimed: DailyTaskClaimState;
}

export interface FlowerhouseState {
    selectedIndex: number;
    progress: Record<string, number>;
    slotPlacements: Record<string, Record<string, string>>;
}

export interface ChallengeLevelResultState {
    stars: number;
    usedLamp: boolean;
    usedReveal: boolean;
    completedAt: number;
}

export interface ChallengeGroupProgressState {
    stars: number;
    claimedChestIds: Record<string, boolean>;
    levelResults: Record<string, ChallengeLevelResultState>;
}

export interface CollectionState {
    ownedFlowers: Record<string, number>;
    flowerExp: Record<string, number>;
    fertilizerStock: Record<string, number>;
    claimedChests: Record<string, boolean>;
    challengeProgress: Record<string, ChallengeGroupProgressState>;
    seedPouches: Record<string, { activatedAt: number; unlockAt: number }>;
}

export interface TutorialProgressState {
    completed: boolean;
    skipped: boolean;
    level2Seen: boolean;
}

export interface ProgressionState {
    currentPage: AppPage;
    levelIndex: number;
    challengeMenuGroupId: string;
    unlockedLevelCount: number;
    coins: number;
    stamina: number;
    staminaDateKey: string;
    staminaRuleVersion: number;
    maxStamina: number;
    totalSunshine: number;
    lifetimeSunshine: number;
    gardenLevel: number;
    maxLives: number;
    nextLifeRecoverAt: number;
    hintStock: number;
    revealStock: number;
    levelMistakes: number;
    dailyTasks: DailyTaskState;
    flowerhouseState: FlowerhouseState;
    collectionState: CollectionState;
    tutorialProgress: TutorialProgressState;
    gardenGuideLevel5Shown: boolean;
}

export interface ActiveLevelRoute {
    source: 'tutorial' | 'main';
    levelIndex: number;
    tutorialLevelIndex?: number;
}

export function getCurrentDateKey(now: Date = new Date()): string {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function createDailyTaskState(dateKey = getCurrentDateKey()): DailyTaskState {
    return {
        dateKey,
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
    };
}

export function createFlowerhouseState(): FlowerhouseState {
    return {
        selectedIndex: 0,
        progress: {},
        slotPlacements: {},
    };
}

export function createCollectionState(): CollectionState {
    return {
        ownedFlowers: {},
        flowerExp: {},
        fertilizerStock: {},
        claimedChests: {},
        challengeProgress: Object.fromEntries(
            CHALLENGE_GROUPS.map((group) => [
                group.id,
                {
                    stars: 0,
                    claimedChestIds: {},
                    levelResults: {},
                } satisfies ChallengeGroupProgressState,
            ]),
        ),
        seedPouches: {},
    };
}

export function createDefaultProgressionState(): ProgressionState {
    return {
        currentPage: 'level',
        levelIndex: 0,
        challengeMenuGroupId: CHALLENGE_GROUPS[0]?.id ?? '',
        unlockedLevelCount: 1,
        coins: 0,
        stamina: PROTOTYPE_INITIAL_STAMINA,
        staminaDateKey: getCurrentDateKey(),
        staminaRuleVersion: PROTOTYPE_STAMINA_RULE_VERSION,
        maxStamina: PROTOTYPE_INITIAL_STAMINA,
        totalSunshine: 0,
        lifetimeSunshine: 0,
        gardenLevel: 1,
        maxLives: PROTOTYPE_MAX_LIVES,
        nextLifeRecoverAt: 0,
        hintStock: PROTOTYPE_DEFAULT_HINT_STOCK,
        revealStock: PROTOTYPE_DEFAULT_REVEAL_STOCK,
        levelMistakes: 0,
        dailyTasks: createDailyTaskState(),
        flowerhouseState: createFlowerhouseState(),
        collectionState: createCollectionState(),
        tutorialProgress: {
            completed: false,
            skipped: false,
            level2Seen: false,
        },
        gardenGuideLevel5Shown: false,
    };
}

let sessionProgressionState: ProgressionState = createDefaultProgressionState();

export function getProgressionState(): ProgressionState {
    return sessionProgressionState;
}

export function resetProgressionState(): ProgressionState {
    sessionProgressionState = createDefaultProgressionState();
    return sessionProgressionState;
}

export function setProgressionState(nextState: ProgressionState): ProgressionState {
    sessionProgressionState = nextState;
    return sessionProgressionState;
}

export function patchProgressionState(patch: Partial<ProgressionState>): ProgressionState {
    sessionProgressionState = {
        ...sessionProgressionState,
        ...patch,
        tutorialProgress: {
            ...sessionProgressionState.tutorialProgress,
            ...patch.tutorialProgress,
        },
    };
    return sessionProgressionState;
}

export function markTutorialSkipped(): ProgressionState {
    return patchProgressionState({
        currentPage: 'level',
        tutorialProgress: {
            completed: false,
            skipped: true,
            level2Seen: sessionProgressionState.tutorialProgress.level2Seen,
        },
    });
}

export function markTutorialCompleted(): ProgressionState {
    return patchProgressionState({
        currentPage: 'level',
        tutorialProgress: {
            completed: true,
            skipped: sessionProgressionState.tutorialProgress.skipped,
            level2Seen: true,
        },
    });
}

export function shouldEnterTutorialFlow(progress: ProgressionState): boolean {
    return !progress.tutorialProgress.completed && !progress.tutorialProgress.skipped;
}

export function getActiveLevelRoute(progress: ProgressionState): ActiveLevelRoute {
    if (shouldEnterTutorialFlow(progress)) {
        return {
            source: 'tutorial',
            levelIndex: progress.levelIndex,
            tutorialLevelIndex: progress.tutorialProgress.level2Seen ? 1 : 0,
        };
    }

    return {
        source: 'main',
        levelIndex: progress.levelIndex,
    };
}

export function shouldForceGardenGuide(
    progress: ProgressionState,
    chapterId: string,
    levelIndexInChapter: number,
): boolean {
    return chapterId === 'chapter-01' && levelIndexInChapter === 5 && !progress.gardenGuideLevel5Shown;
}
