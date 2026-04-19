import { ProgressionState, createDefaultProgressionState } from './ProgressionState';

export type EntryScene = 'Level' | 'Home';

export interface PlayerProgressSnapshot {
    preferredScene?: EntryScene;
    tutorialCompleted?: boolean;
    tutorialSkipped?: boolean;
}

export function shouldEnterTutorial(progress: PlayerProgressSnapshot): boolean {
    return !progress.tutorialCompleted && !progress.tutorialSkipped;
}

export function getEntryScene(progress: PlayerProgressSnapshot): EntryScene {
    if (progress.preferredScene === 'Home' && !shouldEnterTutorial(progress)) {
        return 'Home';
    }

    // Prototype entry truth: a fresh player stays in the level stack, not Home.
    return 'Level';
}

export function toPlayerProgressSnapshot(progress: ProgressionState = createDefaultProgressionState()): PlayerProgressSnapshot {
    return {
        preferredScene: progress.currentPage === 'home' ? 'Home' : 'Level',
        tutorialCompleted: progress.tutorialProgress.completed,
        tutorialSkipped: progress.tutorialProgress.skipped,
    };
}
