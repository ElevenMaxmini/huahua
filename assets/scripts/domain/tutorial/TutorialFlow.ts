import { TutorialStepMode } from '../input/TapIntentResolver';

export type TutorialStepId =
    | 'place-first'
    | 'same-color-tip'
    | 'block-adjacent'
    | 'block-line'
    | 'place-second'
    | 'free-solve-tip'
    | 'swipe-intro'
    | 'line-after-swipe'
    | 'place-after-swipe'
    | 'free-play';

export interface TutorialFlowState {
    active: boolean;
    levelIndex: number;
    stepId: TutorialStepId;
    enteredAt: number;
}

const ENTRY_STEPS: TutorialStepId[] = ['place-first', 'swipe-intro'];
const STEP_MODE_MAP: Record<TutorialStepId, TutorialStepMode> = {
    'place-first': 'place',
    'same-color-tip': 'confirm',
    'block-adjacent': 'block',
    'block-line': 'block',
    'place-second': 'place',
    'free-solve-tip': 'confirm',
    'swipe-intro': 'confirm',
    'line-after-swipe': 'block',
    'place-after-swipe': 'place',
    'free-play': 'free',
};

export function getTutorialEntryStep(levelIndex: number): TutorialStepId {
    return ENTRY_STEPS[Math.max(0, Math.min(ENTRY_STEPS.length - 1, levelIndex))];
}

export function createTutorialFlow(levelIndex = 0, now = Date.now()): TutorialFlowState {
    return {
        active: true,
        levelIndex,
        stepId: getTutorialEntryStep(levelIndex),
        enteredAt: now,
    };
}

export function setTutorialStep(flow: TutorialFlowState, stepId: TutorialStepId, now = Date.now()): TutorialFlowState {
    return {
        ...flow,
        stepId,
        enteredAt: now,
    };
}

export function getTutorialStepMode(stepId: TutorialStepId): TutorialStepMode {
    return STEP_MODE_MAP[stepId];
}
