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
