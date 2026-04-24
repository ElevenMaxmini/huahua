import { openHomeScene, openLevelScene } from '../../app/SceneFlow';
import {
    AppPage,
    createDefaultProgressionState,
    ProgressionState,
    resetProgressionState,
    setProgressionState,
} from '../domain/progression/ProgressionState';

type DebugProfileId = 'chapter01-complete' | 'growth-linked';

interface DebugProgressionGlobal {
    __huahuaDebugTools?: {
        listProfiles: () => Array<{ id: DebugProfileId; label: string; description: string }>;
        applyProfile: (profileId: DebugProfileId, pageOverride?: AppPage) => DebugProfileId;
        reset: () => void;
        getState: () => ProgressionState;
    };
}

const DEBUG_PROFILES: Array<{ id: DebugProfileId; label: string; description: string }> = [
    {
        id: 'chapter01-complete',
        label: 'Chapter01 Complete',
        description: 'Main chapter one completed and challenge entry unlocked.',
    },
    {
        id: 'growth-linked',
        label: 'Growth Linked',
        description: 'Challenge rewards, codex progress, garden lighting, and flower placement are prelinked.',
    },
];

export function ensureDebugProgressionTools(): void {
    const globalState = globalThis as DebugProgressionGlobal;
    if (globalState.__huahuaDebugTools) {
        return;
    }

    globalState.__huahuaDebugTools = {
        listProfiles: () => DEBUG_PROFILES.map((entry) => ({ ...entry })),
        applyProfile: (profileId: DebugProfileId, pageOverride?: AppPage) => {
            const nextState = buildDebugProfile(profileId, pageOverride);
            setProgressionState(nextState);
            if (isHomeShellPage(nextState.currentPage)) {
                openHomeScene();
            } else {
                openLevelScene();
            }
            return profileId;
        },
        reset: () => {
            resetProgressionState();
            openLevelScene();
        },
        getState: () => buildDebugProfile('chapter01-complete'),
    };
}

function buildDebugProfile(profileId: DebugProfileId, pageOverride?: AppPage): ProgressionState {
    const base = createDefaultProgressionState();
    const now = Date.now();
    const completedChallengeLevels = {
        'challenge-ch01-01': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-02': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-03': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-04': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-05': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-06': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-07': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-08': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
        'challenge-ch01-09': { stars: 3, usedLamp: false, usedReveal: false, completedAt: now },
    };

    const chapterCompleteState: ProgressionState = {
        ...base,
        currentPage: pageOverride ?? 'challenge',
        levelIndex: 14,
        unlockedLevelCount: 16,
        coins: 88,
        stamina: base.maxStamina,
        totalSunshine: 42,
        lifetimeSunshine: 42,
        gardenLevel: 2,
        dailyTasks: {
            ...base.dailyTasks,
            progress: {
                clear_levels: 3,
                collect_sun: 18,
                perfect_clear: 1,
            },
        },
        tutorialProgress: {
            completed: true,
            skipped: true,
            level2Seen: true,
        },
        gardenGuideLevel5Shown: true,
    };

    if (profileId === 'chapter01-complete') {
        return chapterCompleteState;
    }

    return {
        ...chapterCompleteState,
        currentPage: pageOverride ?? 'garden',
        coins: 118,
        totalSunshine: 36,
        lifetimeSunshine: 78,
        gardenLevel: 2,
        flowerhouseState: {
            selectedIndex: 0,
            progress: {
                'dawn-yard': 4,
            },
            slotPlacements: {
                'dawn-yard': {
                    'chapter-01-slot-01': {
                        speciesId: 'sunbloom-mini',
                        variantId: 'variant-dawn-sunbloom',
                        placedAt: now,
                    },
                },
            },
        },
        flowerInventory: {
            slotId: 'chapter-01-slot-01',
            entryPage: 'garden',
        },
        collectionState: {
            ...base.collectionState,
            ownedFlowers: {
                'daisy-morning': 1,
                'sunbloom-mini': 1,
                'rose-sunrise': 1,
            },
            flowerExp: {
                'sunbloom-mini': 2,
            },
            fertilizerStock: {},
            codexMilestoneClaims: {
                'codex-garden-04': true,
                'codex-flower-02': true,
            },
            claimedChests: {
                'seed-common-01': true,
                'fertilizer-box-01': true,
                'seed-rare-01': true,
            },
            challengeProgress: {
                ...base.collectionState.challengeProgress,
                'challenge-ch01': {
                    stars: 27,
                    claimedChestIds: {
                        'seed-common-01': true,
                        'fertilizer-box-01': true,
                        'seed-rare-01': true,
                    },
                    levelResults: completedChallengeLevels,
                },
            },
            seedPouches: {},
        },
    };
}

function isHomeShellPage(page: AppPage): boolean {
    return page !== 'tutorial' && page !== 'level';
}
