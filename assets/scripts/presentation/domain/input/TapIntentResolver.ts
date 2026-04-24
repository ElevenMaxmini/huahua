export type TutorialStepMode = 'place' | 'block' | 'confirm' | 'free';

export interface TapResolverContext {
    tutorialStepMode?: TutorialStepMode | null;
    isSolutionCell?: boolean;
}

export interface TapTiming {
    doubleTapWindowMs: number;
    singleTapDelayMs: number;
}

export class TapIntentResolver {
    public static readonly NORMAL_DOUBLE_TAP_MS = 360;
    public static readonly NORMAL_SINGLE_TAP_DELAY_MS = 420;
    public static readonly TUTORIAL_DOUBLE_TAP_MS = 480;
    public static readonly TUTORIAL_SINGLE_TAP_DELAY_MS = 560;
    public static readonly NON_SOLUTION_SINGLE_TAP_DELAY_MS = 60;

    public static getDoubleTapWindowMs(context: TapResolverContext): number {
        if (context.tutorialStepMode === 'place') {
            return TapIntentResolver.TUTORIAL_DOUBLE_TAP_MS;
        }
        return TapIntentResolver.NORMAL_DOUBLE_TAP_MS;
    }

    public static getSingleTapDelayMs(context: TapResolverContext): number {
        if (context.tutorialStepMode === 'place') {
            return TapIntentResolver.TUTORIAL_SINGLE_TAP_DELAY_MS;
        }
        if (context.isSolutionCell === false) {
            return TapIntentResolver.NON_SOLUTION_SINGLE_TAP_DELAY_MS;
        }
        return TapIntentResolver.NORMAL_SINGLE_TAP_DELAY_MS;
    }

    public static getTapTiming(context: TapResolverContext): TapTiming {
        return {
            doubleTapWindowMs: TapIntentResolver.getDoubleTapWindowMs(context),
            singleTapDelayMs: TapIntentResolver.getSingleTapDelayMs(context),
        };
    }
}
