export type AppPage = 'tutorial' | 'level' | 'home' | 'garden' | 'challenge' | 'codex';

export interface TutorialProgressState {
    completed: boolean;
    skipped: boolean;
    level2Seen: boolean;
}

export interface ProgressionState {
    currentPage: AppPage;
    levelIndex: number;
    unlockedLevelCount: number;
    tutorialProgress: TutorialProgressState;
    gardenGuideLevel5Shown: boolean;
}

export interface ActiveLevelRoute {
    source: 'tutorial' | 'main';
    levelIndex: number;
    tutorialLevelIndex?: number;
}

export function createDefaultProgressionState(): ProgressionState {
    return {
        currentPage: 'level',
        levelIndex: 0,
        unlockedLevelCount: 1,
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
