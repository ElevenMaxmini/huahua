import { CHALLENGE_GROUPS } from './ChallengeConfig';
import {
    clearPersistedProgressionState,
    loadPersistedProgressionState,
    persistProgressionState,
} from '../platform/ProgressionStorage';

export type AppPage =
    | 'tutorial'
    | 'level'
    | 'home'
    | 'garden'
    | 'challenge'
    | 'codex'
    | 'showcase'
    | 'leaderboard'
    | 'inventory';
export type CodexTabKey = 'flower' | 'garden';
export type DailyTaskId = 'clear_levels' | 'collect_sun' | 'perfect_clear';

export const PROTOTYPE_INITIAL_STAMINA = 60;
export const PROTOTYPE_STAMINA_RULE_VERSION = 3;
export const PROTOTYPE_DEFAULT_HINT_STOCK = 3;
export const PROTOTYPE_DEFAULT_REVEAL_STOCK = 3;
export const PROTOTYPE_MAX_LIVES = 3;
export const FLOWERHOUSE_PROGRESS_VERSION = 7;
export const FLOWERHOUSE_REWARD_BOOST_FREQUENCY_VERSION = 1;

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
    progressVersion: number;
    progress: Record<string, number>;
    themeProgress: Record<string, FlowerhouseThemeProgressState>;
    themeCardProgress: Record<string, FlowerhouseThemeProgressState>;
    slotPlacements: Record<string, Record<string, FlowerSlotPlacementState | string | null>>;
    currentLightingThemeCardIds: Record<string, string>;
    discoveredThemeIds: Record<string, boolean>;
    purchasedThemeIds: Record<string, boolean>;
    discoveredThemeCardIds: Record<string, boolean>;
    purchasedThemeCardIds: Record<string, boolean>;
    selectedThemeCardId: string | null;
    claimedCompleteStaminaThemeCardIds: Record<string, boolean>;
    dailyAdClaimDateKey: string;
    dailyAdShownDateKey: string;
    sunshineContinueShownNodeKeys: Record<string, boolean>;
    rewardBoostSeenNodeKeys: Record<string, boolean>;
    rewardBoostFrequencyDateKey: string;
    rewardBoostShownCountToday: number;
    rewardBoostLastShownAt: number;
    rewardBoostFrequencyVersion: number;
}

export interface FlowerhouseThemeProgressState {
    unlockedBatchCount: number;
    lastUnlockedBatchId: string | null;
}

export interface FlowerSlotPlacementState {
    speciesId: string;
    variantId: string;
    placedAt: number;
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
    unlockedAtmosphereEffectIds: Record<string, boolean>;
    codexMilestoneClaims: Record<string, boolean>;
    claimedChests: Record<string, boolean>;
    challengeProgress: Record<string, ChallengeGroupProgressState>;
    seedPouches: Record<string, { activatedAt: number; unlockAt: number }>;
}

export interface TutorialProgressState {
    completed: boolean;
    skipped: boolean;
    level2Seen: boolean;
}

export interface ActiveChallengeState {
    groupId: string;
    challengeLevelId: string;
    challengeOrderIndex: number;
    sourceLevelIndex: number;
}

export interface ActiveLevelSessionState {
    version: number;
    route: ActiveLevelRoute;
    levelId: string;
    boardRows: number;
    boardCols: number;
    cellStates: string[][];
    lives: number;
    levelMistakes: number;
    sunshine: number;
    coordinatesEnabled: boolean;
    challengeElapsedMs: number;
    challengeUsedLamp: boolean;
    challengeUsedReveal: boolean;
    savedAt: number;
}

export interface FlowerInventoryState {
    slotId: string;
    entryPage: AppPage;
}

export interface HomeSunflowerAccessoriesState {
    glasses: boolean;
    hat: boolean;
    necklace: boolean;
    ownedItemIds: Record<string, boolean>;
    equippedItemIds: Partial<Record<'glasses' | 'hat' | 'necklace', string>>;
}

export interface ProgressionState {
    currentPage: AppPage;
    codexTab: CodexTabKey;
    levelIndex: number;
    activeChallenge: ActiveChallengeState | null;
    activeLevelSession: ActiveLevelSessionState | null;
    challengeMenuGroupId: string;
    unlockedLevelCount: number;
    coins: number;
    stamina: number;
    staminaDateKey: string;
    staminaRuleVersion: number;
    maxStamina: number;
    nextStaminaRecoverAt: number;
    totalSunshine: number;
    lifetimeSunshine: number;
    gardenLevel: number;
    maxLives: number;
    hintStock: number;
    revealStock: number;
    starterRevealStockGranted: boolean;
    noPresetRevealGuideCompensationClaimed: boolean;
    levelMistakes: number;
    dailyTasks: DailyTaskState;
    flowerhouseState: FlowerhouseState;
    flowerInventory: FlowerInventoryState;
    homeSunflowerAccessories: HomeSunflowerAccessoriesState;
    collectionState: CollectionState;
    tutorialProgress: TutorialProgressState;
    gardenGuideLevel5Shown: boolean;
    gardenSunBottleGuidePending: boolean;
    boardTierIntroSeen: Record<string, boolean>;
}

export interface ActiveLevelRoute {
    source: 'tutorial' | 'main' | 'challenge';
    levelIndex: number;
    tutorialLevelIndex?: number;
    challengeGroupId?: string;
    challengeLevelId?: string;
    challengeOrderIndex?: number;
}

export function isHomeShellPage(page: AppPage): boolean {
    return page !== 'tutorial' && page !== 'level';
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
        progressVersion: FLOWERHOUSE_PROGRESS_VERSION,
        progress: {},
        themeProgress: {},
        themeCardProgress: {},
        slotPlacements: {},
        currentLightingThemeCardIds: {},
        discoveredThemeIds: {},
        purchasedThemeIds: {},
        discoveredThemeCardIds: {},
        purchasedThemeCardIds: {},
        selectedThemeCardId: null,
        claimedCompleteStaminaThemeCardIds: {},
        dailyAdClaimDateKey: '',
        dailyAdShownDateKey: '',
        sunshineContinueShownNodeKeys: {},
        rewardBoostSeenNodeKeys: {},
        rewardBoostFrequencyDateKey: '',
        rewardBoostShownCountToday: 0,
        rewardBoostLastShownAt: 0,
        rewardBoostFrequencyVersion: FLOWERHOUSE_REWARD_BOOST_FREQUENCY_VERSION,
    };
}

export function createFlowerInventoryState(): FlowerInventoryState {
    return {
        slotId: '',
        entryPage: 'garden',
    };
}

export function createHomeSunflowerAccessoriesState(): HomeSunflowerAccessoriesState {
    return {
        glasses: false,
        hat: false,
        necklace: false,
        ownedItemIds: {},
        equippedItemIds: {},
    };
}

export function createCollectionState(): CollectionState {
    return {
        ownedFlowers: {},
        flowerExp: {},
        fertilizerStock: {},
        unlockedAtmosphereEffectIds: {},
        codexMilestoneClaims: {},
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
        codexTab: 'garden',
        levelIndex: 0,
        activeChallenge: null,
        activeLevelSession: null,
        challengeMenuGroupId: CHALLENGE_GROUPS[0]?.id ?? '',
        unlockedLevelCount: 1,
        coins: 0,
        stamina: PROTOTYPE_INITIAL_STAMINA,
        staminaDateKey: getCurrentDateKey(),
        staminaRuleVersion: PROTOTYPE_STAMINA_RULE_VERSION,
        maxStamina: PROTOTYPE_INITIAL_STAMINA,
        nextStaminaRecoverAt: 0,
        totalSunshine: 0,
        lifetimeSunshine: 0,
        gardenLevel: 1,
        maxLives: PROTOTYPE_MAX_LIVES,
        hintStock: PROTOTYPE_DEFAULT_HINT_STOCK,
        revealStock: PROTOTYPE_DEFAULT_REVEAL_STOCK,
        starterRevealStockGranted: false,
        noPresetRevealGuideCompensationClaimed: false,
        levelMistakes: 0,
        dailyTasks: createDailyTaskState(),
        flowerhouseState: createFlowerhouseState(),
        flowerInventory: createFlowerInventoryState(),
        homeSunflowerAccessories: createHomeSunflowerAccessoriesState(),
        collectionState: createCollectionState(),
        tutorialProgress: {
            completed: false,
            skipped: false,
            level2Seen: false,
        },
        gardenGuideLevel5Shown: false,
        gardenSunBottleGuidePending: false,
        boardTierIntroSeen: {},
    };
}

let sessionProgressionState: ProgressionState = loadPersistedProgressionState(createDefaultProgressionState());

export function getProgressionState(): ProgressionState {
    return sessionProgressionState;
}

export function resetProgressionState(): ProgressionState {
    sessionProgressionState = createDefaultProgressionState();
    clearPersistedProgressionState();
    persistProgressionState(sessionProgressionState);
    return sessionProgressionState;
}

export function setProgressionState(nextState: ProgressionState): ProgressionState {
    sessionProgressionState = nextState;
    persistProgressionState(sessionProgressionState);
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
        homeSunflowerAccessories: {
            ...(sessionProgressionState.homeSunflowerAccessories ?? createHomeSunflowerAccessoriesState()),
            ...(patch.homeSunflowerAccessories ?? {}),
            ownedItemIds: {
                ...(sessionProgressionState.homeSunflowerAccessories?.ownedItemIds ?? {}),
                ...(patch.homeSunflowerAccessories?.ownedItemIds ?? {}),
            },
            equippedItemIds: {
                ...(sessionProgressionState.homeSunflowerAccessories?.equippedItemIds ?? {}),
                ...(patch.homeSunflowerAccessories?.equippedItemIds ?? {}),
            },
        },
        boardTierIntroSeen: {
            ...(sessionProgressionState.boardTierIntroSeen ?? {}),
            ...(patch.boardTierIntroSeen ?? {}),
        },
    };
    persistProgressionState(sessionProgressionState);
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

    if (progress.activeChallenge) {
        return {
            source: 'challenge',
            levelIndex: progress.activeChallenge.sourceLevelIndex,
            challengeGroupId: progress.activeChallenge.groupId || CHALLENGE_GROUPS[0]?.id || '',
            challengeLevelId: progress.activeChallenge.challengeLevelId,
            challengeOrderIndex: progress.activeChallenge.challengeOrderIndex,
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
