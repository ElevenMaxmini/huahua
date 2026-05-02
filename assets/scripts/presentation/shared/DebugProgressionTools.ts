import { openHomeScene, openLevelScene } from '../../app/SceneFlow';
import {
    AppPage,
    createDefaultProgressionState,
    getProgressionState,
    ProgressionState,
    resetProgressionState,
    setProgressionState,
} from '../domain/progression/ProgressionState';
import { clearMainlineTelemetryStore } from '../domain/level/MainlineLevelTelemetry';

export type DebugProfileId =
    | 'chapter01-complete'
    | 'growth-linked'
    | 'codex-empty'
    | 'codex-drawable'
    | 'codex-activating'
    | 'codex-complete';
const DEBUG_AUTO_PROFILE_STORAGE_KEY = 'huahua-debug-auto-profile';
const DEBUG_PAGE_OVERRIDES: AppPage[] = ['codex', 'themeDraw', 'garden', 'home', 'level', 'challenge'];

export interface DebugAutoProfileState {
    profileId: DebugProfileId;
    pageOverride?: AppPage;
}

type LocalStorageLike = {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
};

export interface DebugProgressionToolsApi {
    listProfiles: () => Array<{ id: DebugProfileId; label: string; description: string }>;
    applyProfile: (profileId: DebugProfileId, pageOverride?: AppPage) => DebugProfileId;
    reset: () => void;
    getState: () => ProgressionState;
    enableAutoProfile: (profileId: DebugProfileId, pageOverride?: AppPage) => DebugAutoProfileState;
    disableAutoProfile: () => void;
    getAutoProfile: () => DebugAutoProfileState | null;
}

interface DebugProgressionGlobal {
    __huahuaDebugTools?: DebugProgressionToolsApi;
    __huahuaDebugAutoProfileApplied?: boolean;
}

const DEBUG_PROFILES: Array<{ id: DebugProfileId; label: string; description: string }> = [
    {
        id: 'chapter01-complete',
        label: '章节一通关',
        description: '16关进度，资源与试炼入口已开。',
    },
    {
        id: 'growth-linked',
        label: '花房联动档',
        description: '花房拼图、装饰位与奖励联动。',
    },
    {
        id: 'codex-empty',
        label: '图鉴-未抽卡',
        description: '仅默认主题，金币不足，无激活队列。',
    },
    {
        id: 'codex-drawable',
        label: '图鉴-可抽卡',
        description: '金币足够，新主题已入池未抽。',
    },
    {
        id: 'codex-activating',
        label: '图鉴-激活中',
        description: '第二主题倒计时中，可查广告加速。',
    },
    {
        id: 'codex-complete',
        label: '图鉴-满图鉴',
        description: '三个主题均已拥有，检查满状态。',
    },
];

export function ensureDebugProgressionTools(): void {
    const globalState = globalThis as DebugProgressionGlobal;
    if (globalState.__huahuaDebugTools) {
        applyStoredAutoProfileOnce(globalState);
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
            clearMainlineTelemetryStore();
            openLevelScene();
        },
        getState: () => getProgressionState(),
        enableAutoProfile: (profileId: DebugProfileId, pageOverride?: AppPage) => {
            const value: DebugAutoProfileState = { profileId, pageOverride };
            writeStoredAutoProfile(value);
            return value;
        },
        disableAutoProfile: () => {
            clearStoredAutoProfile();
        },
        getAutoProfile: () => readStoredAutoProfile(),
    };

    applyStoredAutoProfileOnce(globalState);
}

export function getDebugProgressionTools(): DebugProgressionToolsApi | null {
    return (globalThis as DebugProgressionGlobal).__huahuaDebugTools ?? null;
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

    if (profileId.startsWith('codex-')) {
        return buildCodexDebugProfile(base, profileId, now, pageOverride);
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
            progressVersion: 6,
            progress: {
                'dawn-yard': 4,
            },
            themeProgress: {
                'dawn-yard': {
                    unlockedBatchCount: 10,
                    lastUnlockedBatchId: 'dawn-yard-batch-10',
                },
            },
            themeCardProgress: {
                'dawn-yard-classic': {
                    unlockedBatchCount: 10,
                    lastUnlockedBatchId: 'dawn-yard-batch-10',
                },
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
            currentLightingThemeCardIds: {
                'dawn-yard': 'dawn-yard-classic',
            },
            discoveredThemeIds: {
                'dawn-yard': true,
            },
            purchasedThemeIds: {
                'dawn-yard': true,
            },
            discoveredThemeCardIds: {
                'dawn-yard-classic': true,
            },
            purchasedThemeCardIds: {
                'dawn-yard-classic': true,
            },
            themeUnlockQueue: [],
            lastDrawnThemeId: null,
            lastDrawnThemeCardId: null,
            selectedThemeCardId: 'dawn-yard-classic',
            themeFragments: 0,
            claimedCompleteStaminaThemeCardIds: {},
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
            unlockedAtmosphereEffectIds: {
                'effect-pollen-soft': true,
                'effect-sun-motes': true,
                'effect-sparkle-gold': true,
                'effect-window-dust': true,
                'effect-butterfly-drift': true,
                'effect-dew-glimmer': true,
            },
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

function buildCodexDebugProfile(
    base: ProgressionState,
    profileId: DebugProfileId,
    now: number,
    pageOverride?: AppPage,
): ProgressionState {
    const common: ProgressionState = {
        ...base,
        currentPage: pageOverride ?? 'codex',
        codexTab: 'garden',
        activeChallenge: null,
        stamina: base.maxStamina,
        totalSunshine: 80,
        lifetimeSunshine: 120,
        gardenLevel: 2,
        tutorialProgress: {
            completed: true,
            skipped: true,
            level2Seen: true,
        },
        gardenGuideLevel5Shown: true,
        collectionState: {
            ...base.collectionState,
            unlockedAtmosphereEffectIds: {
                'effect-pollen-soft': true,
                'effect-sun-motes': true,
            },
        },
        flowerhouseState: {
            ...base.flowerhouseState,
            progress: {
                'dawn-yard': 3,
            },
            themeProgress: {
                'dawn-yard': {
                    unlockedBatchCount: 10,
                    lastUnlockedBatchId: 'dawn-yard-batch-10',
                },
            },
            themeCardProgress: {
                'dawn-yard-classic': {
                    unlockedBatchCount: 10,
                    lastUnlockedBatchId: 'dawn-yard-batch-10',
                },
            },
            slotPlacements: {},
            discoveredThemeIds: {
                'dawn-yard': true,
            },
            purchasedThemeIds: {
                'dawn-yard': true,
            },
            discoveredThemeCardIds: {
                'dawn-yard-classic': true,
            },
            purchasedThemeCardIds: {
                'dawn-yard-classic': true,
            },
            themeUnlockQueue: [],
            lastDrawnThemeId: null,
            lastDrawnThemeCardId: null,
            selectedThemeCardId: 'dawn-yard-classic',
            themeFragments: 0,
        },
    };

    if (profileId === 'codex-empty') {
        return {
            ...common,
            levelIndex: 0,
            unlockedLevelCount: 1,
            coins: 40,
            flowerhouseState: {
                ...common.flowerhouseState,
                selectedIndex: 0,
                selectedThemeCardId: 'dawn-yard-classic',
            },
        };
    }

    if (profileId === 'codex-drawable') {
        return {
            ...common,
            levelIndex: 5,
            unlockedLevelCount: 6,
            coins: 260,
            flowerhouseState: {
                ...common.flowerhouseState,
                selectedIndex: 1,
                selectedThemeCardId: 'dawn-yard-gilded',
            },
        };
    }

    if (profileId === 'codex-activating') {
        return {
            ...common,
            levelIndex: 5,
            unlockedLevelCount: 6,
            coins: 120,
            flowerhouseState: {
                ...common.flowerhouseState,
                selectedIndex: 1,
                discoveredThemeIds: {
                    'dawn-yard': true,
                    'terrace-house': true,
                },
                purchasedThemeIds: {
                    'dawn-yard': true,
                },
                discoveredThemeCardIds: {
                    'dawn-yard-classic': true,
                    'terrace-house-classic': true,
                    'terrace-house-tea': true,
                },
                purchasedThemeCardIds: {
                    'dawn-yard-classic': true,
                },
                themeUnlockQueue: [
                    {
                        themeId: 'terrace-house',
                        themeCardId: 'terrace-house-classic',
                        queuedAt: now - 5 * 60 * 1000,
                        unlockStartedAt: now - 5 * 60 * 1000,
                        unlockReadyAt: now + 20 * 60 * 1000,
                    },
                ],
                lastDrawnThemeId: 'terrace-house',
                lastDrawnThemeCardId: 'terrace-house-tea',
                selectedThemeCardId: 'terrace-house-tea',
            },
            collectionState: {
                ...common.collectionState,
                unlockedAtmosphereEffectIds: {
                    'effect-pollen-soft': true,
                    'effect-sun-motes': true,
                    'effect-sparkle-gold': true,
                    'effect-window-dust': true,
                },
            },
        };
    }

    return {
        ...common,
        levelIndex: 14,
        unlockedLevelCount: 16,
        coins: 480,
        totalSunshine: 220,
        lifetimeSunshine: 360,
        gardenLevel: 5,
        collectionState: {
            ...common.collectionState,
            unlockedAtmosphereEffectIds: {
                'effect-pollen-soft': true,
                'effect-sun-motes': true,
                'effect-sparkle-gold': true,
                'effect-window-dust': true,
                'effect-butterfly-drift': true,
                'effect-dew-glimmer': true,
            },
        },
        flowerhouseState: {
            ...common.flowerhouseState,
            selectedIndex: 0,
            progress: {
                'dawn-yard': 6,
                'terrace-house': 6,
                'glass-garden': 6,
            },
            themeProgress: {
                'dawn-yard': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'dawn-yard-batch-15',
                },
                'terrace-house': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'terrace-house-batch-15',
                },
                'glass-garden': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'glass-garden-batch-15',
                },
            },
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
                'terrace-house-classic': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'terrace-house-batch-15',
                },
                'terrace-house-tea': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'terrace-house-batch-15',
                },
                'terrace-house-glow': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'terrace-house-batch-15',
                },
                'glass-garden-classic': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'glass-garden-batch-15',
                },
                'glass-garden-silver': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'glass-garden-batch-15',
                },
                'glass-garden-aurora': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'glass-garden-batch-15',
                },
            },
            discoveredThemeIds: {
                'dawn-yard': true,
                'terrace-house': true,
                'glass-garden': true,
            },
            purchasedThemeIds: {
                'dawn-yard': true,
                'terrace-house': true,
                'glass-garden': true,
            },
            discoveredThemeCardIds: {
                'dawn-yard-classic': true,
                'dawn-yard-gilded': true,
                'dawn-yard-sunlit': true,
                'terrace-house-classic': true,
                'terrace-house-tea': true,
                'terrace-house-glow': true,
                'glass-garden-classic': true,
                'glass-garden-silver': true,
                'glass-garden-aurora': true,
            },
            purchasedThemeCardIds: {
                'dawn-yard-classic': true,
                'dawn-yard-gilded': true,
                'dawn-yard-sunlit': true,
                'terrace-house-classic': true,
                'terrace-house-tea': true,
                'terrace-house-glow': true,
                'glass-garden-classic': true,
                'glass-garden-silver': true,
                'glass-garden-aurora': true,
            },
            themeUnlockQueue: [],
            lastDrawnThemeId: 'glass-garden',
            lastDrawnThemeCardId: 'glass-garden-aurora',
            selectedThemeCardId: 'glass-garden-aurora',
            themeFragments: 12,
        },
    };
}

function isHomeShellPage(page: AppPage): boolean {
    return page !== 'tutorial' && page !== 'level';
}

function readStoredAutoProfile(): DebugAutoProfileState | null {
    const storage = getLocalStorageRef();
    const raw = storage?.getItem(DEBUG_AUTO_PROFILE_STORAGE_KEY);
    if (!raw) {
        return null;
    }
    try {
        const parsed = JSON.parse(raw) as DebugAutoProfileState | null;
        if (!parsed || !DEBUG_PROFILES.some((entry) => entry.id === parsed.profileId)) {
            return null;
        }
        const pageOverride = DEBUG_PAGE_OVERRIDES.some((page) => page === parsed.pageOverride)
            ? parsed.pageOverride
            : undefined;
        return {
            profileId: parsed.profileId,
            pageOverride,
        };
    } catch {
        return null;
    }
}

function writeStoredAutoProfile(value: DebugAutoProfileState): void {
    const storage = getLocalStorageRef();
    storage?.setItem(DEBUG_AUTO_PROFILE_STORAGE_KEY, JSON.stringify(value));
}

function clearStoredAutoProfile(): void {
    const storage = getLocalStorageRef();
    storage?.removeItem(DEBUG_AUTO_PROFILE_STORAGE_KEY);
}

function applyStoredAutoProfileOnce(globalState: DebugProgressionGlobal): void {
    if (globalState.__huahuaDebugAutoProfileApplied) {
        return;
    }
    globalState.__huahuaDebugAutoProfileApplied = true;
    const preset = readStoredAutoProfile();
    if (!preset) {
        return;
    }
    setProgressionState(buildDebugProfile(preset.profileId, preset.pageOverride));
}

function getLocalStorageRef(): LocalStorageLike | null {
    const storage = (globalThis as { localStorage?: LocalStorageLike }).localStorage;
    return storage ?? null;
}
