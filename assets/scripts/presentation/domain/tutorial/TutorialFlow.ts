import { BoardPosition } from '../board/BoardCell';
import { BoardModel } from '../board/BoardModel';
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

export interface TutorialBubbleConfig {
    text: string;
    anchor: 'top' | 'bottom';
    primaryLabel?: string;
}

export interface TutorialStepConfig {
    mode: TutorialStepMode;
    allowedCells?: BoardPosition[];
    focusCells?: BoardPosition[];
    pulseCells?: BoardPosition[];
    bubbles: TutorialBubbleConfig[];
    primaryLabel?: string;
}

const ENTRY_STEPS: TutorialStepId[] = ['place-first', 'swipe-intro'];
const STEP_MODE_MAP: Record<TutorialStepId, TutorialStepMode> = {
    'place-first': 'place',
    'same-color-tip': 'confirm',
    'block-adjacent': 'block',
    'block-line': 'block',
    'place-second': 'place',
    'free-solve-tip': 'confirm',
    'swipe-intro': 'block',
    'line-after-swipe': 'block',
    'place-after-swipe': 'place',
    'free-play': 'free',
};

const LEVEL_ONE_TARGETS: Record<string, BoardPosition[]> = {
    first: [{ row: 0, col: 1 }],
    firstRegion: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 1 },
    ],
    adjacent: [
        { row: 0, col: 0 },
        { row: 0, col: 2 },
        { row: 1, col: 0 },
        { row: 1, col: 1 },
        { row: 1, col: 2 },
    ],
    line: [
        { row: 0, col: 3 },
        { row: 2, col: 1 },
        { row: 3, col: 1 },
    ],
    second: [{ row: 2, col: 0 }],
};

const LEVEL_TWO_TARGETS: Record<string, BoardPosition[]> = {
    preset: [{ row: 2, col: 0 }],
    swipe: [
        { row: 1, col: 0 },
        { row: 1, col: 1 },
        { row: 2, col: 1 },
        { row: 3, col: 0 },
        { row: 3, col: 1 },
    ],
    line: [{ row: 0, col: 0 }],
    place: [{ row: 0, col: 1 }],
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

export function getTutorialTargetSet(levelIndex: number, key: string): BoardPosition[] {
    const targetMap = levelIndex === 0 ? LEVEL_ONE_TARGETS : LEVEL_TWO_TARGETS;
    return targetMap[key] ? targetMap[key].map((cell) => ({ ...cell })) : [];
}

export function isPointInTargets(row: number, col: number, targets: BoardPosition[] | undefined): boolean {
    if (!targets || targets.length === 0) {
        return true;
    }
    return targets.some((target) => target.row === row && target.col === col);
}

export function getTutorialStepConfig(flow: TutorialFlowState | null): TutorialStepConfig | null {
    if (!flow?.active) {
        return null;
    }

    if (flow.levelIndex === 0) {
        if (flow.stepId === 'place-first') {
            return {
                mode: 'place',
                allowedCells: getTutorialTargetSet(0, 'first'),
                focusCells: getTutorialTargetSet(0, 'first'),
                pulseCells: getTutorialTargetSet(0, 'first'),
                bubbles: [
                    { text: '\u53cc\u51fb\u9ad8\u4eae\u683c\u5b50\uff0c\u5148\u627e\u5230\u7b2c1\u6735\u82b1\u3002', anchor: 'top' },
                ],
            };
        }

        if (flow.stepId === 'same-color-tip') {
            return {
                mode: 'confirm',
                focusCells: getTutorialTargetSet(0, 'firstRegion'),
                pulseCells: getTutorialTargetSet(0, 'firstRegion'),
                bubbles: [
                    {
                        text: '\u540c\u4e00\u989c\u8272\u533a\u5757\u53ea\u4f1a\u6709\u4e00\u6735\u82b1\uff0c\u5982\u9ec4\u6846\u6807\u8bb0\u7684\u7d2b\u8272\u533a\u5757',
                        anchor: 'top',
                    },
                ],
                primaryLabel: '\u77e5\u9053\u4e86',
            };
        }

        if (flow.stepId === 'block-adjacent') {
            return {
                mode: 'block',
                allowedCells: getTutorialTargetSet(0, 'adjacent'),
                focusCells: getTutorialTargetSet(0, 'adjacent'),
                bubbles: [{ text: '\u82b1\u82b1\u4e4b\u95f4\u4e0d\u4f1a\u76f8\u90bb\uff0c\u70b9\u51fb\u9ad8\u4eae\u683c\u5b50\u6807\u8bb0', anchor: 'top' }],
            };
        }

        if (flow.stepId === 'block-line') {
            return {
                mode: 'block',
                allowedCells: getTutorialTargetSet(0, 'line'),
                focusCells: getTutorialTargetSet(0, 'line'),
                bubbles: [{ text: '\u6bcf\u884c\uff0c\u6bcf\u5217\u53ea\u4f1a\u6709\u4e00\u6735\u82b1', anchor: 'top' }],
            };
        }

        if (flow.stepId === 'place-second') {
            return {
                mode: 'place',
                allowedCells: getTutorialTargetSet(0, 'second'),
                focusCells: getTutorialTargetSet(0, 'second'),
                pulseCells: getTutorialTargetSet(0, 'second'),
                bubbles: [
                    {
                        text: '\u73b0\u5728\u7eff\u8272\u533a\u57df\u53ea\u5269\u4e00\u4e2a\u4f4d\u7f6e\uff0c\u53cc\u51fb\u627e\u5230\u82b1\u82b1',
                        anchor: 'bottom',
                    },
                ],
            };
        }

        if (flow.stepId === 'free-solve-tip') {
            return {
                mode: 'confirm',
                bubbles: [{ text: '\u7ee7\u7eed\u7528\u540c\u6837\u7684\u65b9\u6cd5\uff0c\u628a\u5269\u4e0b\u7684\u82b1\u90fd\u627e\u51fa\u6765\u3002', anchor: 'top' }],
                primaryLabel: '\u6211\u6765\u8bd5\u8bd5',
            };
        }

        return {
            mode: 'free',
            bubbles: [],
        };
    }

    if (flow.stepId === 'swipe-intro') {
        return {
            mode: 'block',
            allowedCells: getTutorialTargetSet(1, 'swipe'),
            focusCells: getTutorialTargetSet(1, 'swipe'),
            bubbles: [{ text: '\u5212\u8fc7\u9ad8\u4eae\u683c\u5b50\u53ef\u4ee5\u8fde\u7eed\u6807\u8bb0X', anchor: 'top' }],
        };
    }

    if (flow.stepId === 'line-after-swipe') {
        return {
            mode: 'block',
            allowedCells: getTutorialTargetSet(1, 'line'),
            focusCells: getTutorialTargetSet(1, 'line'),
            bubbles: [{ text: '\u8fd9\u683c\u548c\u4e0b\u9762\u7684\u82b1\u5728\u540c\u4e00\u5217\uff0c\u70b9\u51fb\u6807\u8bb0X', anchor: 'bottom' }],
        };
    }

    if (flow.stepId === 'place-after-swipe') {
        return {
            mode: 'place',
            allowedCells: getTutorialTargetSet(1, 'place'),
            focusCells: getTutorialTargetSet(1, 'place'),
            pulseCells: getTutorialTargetSet(1, 'place'),
            bubbles: [
                {
                    text: '\u73b0\u5728\u9ec4\u8272\u533a\u57df\u53ea\u5269\u4e00\u4e2a\u4f4d\u7f6e\uff0c\u53cc\u51fb\u627e\u5230\u82b1\u82b1',
                    anchor: 'bottom',
                },
            ],
        };
    }

    return {
        mode: 'free',
        bubbles: [],
    };
}

export function advanceTutorialFlowIfNeeded(
    flow: TutorialFlowState | null,
    board: BoardModel | null,
    now = Date.now(),
): TutorialFlowState | null {
    if (!flow?.active || !board) {
        return flow;
    }

    const areTargetsBlocked = (targets: BoardPosition[]): boolean =>
        targets.every((target) => board.getCell(target.row, target.col).state === 'blocked');

    if (flow.levelIndex === 0) {
        if (flow.stepId === 'place-first' && board.getCell(0, 1).state === 'flower') {
            return setTutorialStep(flow, 'same-color-tip', now);
        }
        if (flow.stepId === 'block-adjacent' && areTargetsBlocked(getTutorialTargetSet(0, 'adjacent'))) {
            return setTutorialStep(flow, 'block-line', now);
        }
        if (flow.stepId === 'block-line' && areTargetsBlocked(getTutorialTargetSet(0, 'line'))) {
            return setTutorialStep(flow, 'place-second', now);
        }
        if (flow.stepId === 'place-second' && board.getCell(2, 0).state === 'flower') {
            return setTutorialStep(flow, 'free-solve-tip', now);
        }
    }

    if (flow.levelIndex === 1) {
        if (flow.stepId === 'swipe-intro' && areTargetsBlocked(getTutorialTargetSet(1, 'swipe'))) {
            return setTutorialStep(flow, 'line-after-swipe', now);
        }
        if (flow.stepId === 'line-after-swipe' && areTargetsBlocked(getTutorialTargetSet(1, 'line'))) {
            return setTutorialStep(flow, 'place-after-swipe', now);
        }
        if (flow.stepId === 'place-after-swipe' && board.getCell(0, 1).state === 'flower') {
            return setTutorialStep(flow, 'free-play', now);
        }
    }

    return flow;
}
