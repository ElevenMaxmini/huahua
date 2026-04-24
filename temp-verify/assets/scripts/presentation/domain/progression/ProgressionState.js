"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROTOTYPE_MAX_LIVES = exports.PROTOTYPE_DEFAULT_REVEAL_STOCK = exports.PROTOTYPE_DEFAULT_HINT_STOCK = exports.PROTOTYPE_STAMINA_RULE_VERSION = exports.PROTOTYPE_INITIAL_STAMINA = void 0;
exports.isHomeShellPage = isHomeShellPage;
exports.getCurrentDateKey = getCurrentDateKey;
exports.createDailyTaskState = createDailyTaskState;
exports.createFlowerhouseState = createFlowerhouseState;
exports.createFlowerInventoryState = createFlowerInventoryState;
exports.createCollectionState = createCollectionState;
exports.createDefaultProgressionState = createDefaultProgressionState;
exports.getProgressionState = getProgressionState;
exports.resetProgressionState = resetProgressionState;
exports.setProgressionState = setProgressionState;
exports.patchProgressionState = patchProgressionState;
exports.markTutorialSkipped = markTutorialSkipped;
exports.markTutorialCompleted = markTutorialCompleted;
exports.shouldEnterTutorialFlow = shouldEnterTutorialFlow;
exports.getActiveLevelRoute = getActiveLevelRoute;
exports.shouldForceGardenGuide = shouldForceGardenGuide;
const ChallengeConfig_1 = require("./ChallengeConfig");
const ProgressionStorage_1 = require("../platform/ProgressionStorage");
exports.PROTOTYPE_INITIAL_STAMINA = 60;
exports.PROTOTYPE_STAMINA_RULE_VERSION = 2;
exports.PROTOTYPE_DEFAULT_HINT_STOCK = 3;
exports.PROTOTYPE_DEFAULT_REVEAL_STOCK = 0;
exports.PROTOTYPE_MAX_LIVES = 3;
function isHomeShellPage(page) {
    return page !== 'tutorial' && page !== 'level';
}
function getCurrentDateKey(now = new Date()) {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
function createDailyTaskState(dateKey = getCurrentDateKey()) {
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
function createFlowerhouseState() {
    return {
        selectedIndex: 0,
        progress: {},
        slotPlacements: {},
    };
}
function createFlowerInventoryState() {
    return {
        slotId: '',
        entryPage: 'garden',
    };
}
function createCollectionState() {
    return {
        ownedFlowers: {},
        flowerExp: {},
        fertilizerStock: {},
        codexMilestoneClaims: {},
        claimedChests: {},
        challengeProgress: Object.fromEntries(ChallengeConfig_1.CHALLENGE_GROUPS.map((group) => [
            group.id,
            {
                stars: 0,
                claimedChestIds: {},
                levelResults: {},
            },
        ])),
        seedPouches: {},
    };
}
function createDefaultProgressionState() {
    return {
        currentPage: 'level',
        codexTab: 'flower',
        levelIndex: 0,
        activeChallenge: null,
        challengeMenuGroupId: ChallengeConfig_1.CHALLENGE_GROUPS[0]?.id ?? '',
        unlockedLevelCount: 1,
        coins: 0,
        stamina: exports.PROTOTYPE_INITIAL_STAMINA,
        staminaDateKey: getCurrentDateKey(),
        staminaRuleVersion: exports.PROTOTYPE_STAMINA_RULE_VERSION,
        maxStamina: exports.PROTOTYPE_INITIAL_STAMINA,
        totalSunshine: 0,
        lifetimeSunshine: 0,
        gardenLevel: 1,
        maxLives: exports.PROTOTYPE_MAX_LIVES,
        nextLifeRecoverAt: 0,
        hintStock: exports.PROTOTYPE_DEFAULT_HINT_STOCK,
        revealStock: exports.PROTOTYPE_DEFAULT_REVEAL_STOCK,
        levelMistakes: 0,
        dailyTasks: createDailyTaskState(),
        flowerhouseState: createFlowerhouseState(),
        flowerInventory: createFlowerInventoryState(),
        collectionState: createCollectionState(),
        tutorialProgress: {
            completed: false,
            skipped: false,
            level2Seen: false,
        },
        gardenGuideLevel5Shown: false,
    };
}
let sessionProgressionState = (0, ProgressionStorage_1.loadPersistedProgressionState)(createDefaultProgressionState());
function getProgressionState() {
    return sessionProgressionState;
}
function resetProgressionState() {
    sessionProgressionState = createDefaultProgressionState();
    (0, ProgressionStorage_1.clearPersistedProgressionState)();
    (0, ProgressionStorage_1.persistProgressionState)(sessionProgressionState);
    return sessionProgressionState;
}
function setProgressionState(nextState) {
    sessionProgressionState = nextState;
    (0, ProgressionStorage_1.persistProgressionState)(sessionProgressionState);
    return sessionProgressionState;
}
function patchProgressionState(patch) {
    sessionProgressionState = {
        ...sessionProgressionState,
        ...patch,
        tutorialProgress: {
            ...sessionProgressionState.tutorialProgress,
            ...patch.tutorialProgress,
        },
    };
    (0, ProgressionStorage_1.persistProgressionState)(sessionProgressionState);
    return sessionProgressionState;
}
function markTutorialSkipped() {
    return patchProgressionState({
        currentPage: 'level',
        tutorialProgress: {
            completed: false,
            skipped: true,
            level2Seen: sessionProgressionState.tutorialProgress.level2Seen,
        },
    });
}
function markTutorialCompleted() {
    return patchProgressionState({
        currentPage: 'level',
        tutorialProgress: {
            completed: true,
            skipped: sessionProgressionState.tutorialProgress.skipped,
            level2Seen: true,
        },
    });
}
function shouldEnterTutorialFlow(progress) {
    return !progress.tutorialProgress.completed && !progress.tutorialProgress.skipped;
}
function getActiveLevelRoute(progress) {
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
            challengeGroupId: progress.activeChallenge.groupId || ChallengeConfig_1.CHALLENGE_GROUPS[0]?.id || '',
            challengeLevelId: progress.activeChallenge.challengeLevelId,
            challengeOrderIndex: progress.activeChallenge.challengeOrderIndex,
        };
    }
    return {
        source: 'main',
        levelIndex: progress.levelIndex,
    };
}
function shouldForceGardenGuide(progress, chapterId, levelIndexInChapter) {
    return chapterId === 'chapter-01' && levelIndexInChapter === 5 && !progress.gardenGuideLevel5Shown;
}
