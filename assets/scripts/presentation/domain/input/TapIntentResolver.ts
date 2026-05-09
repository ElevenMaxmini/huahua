export type TutorialStepMode = 'place' | 'block' | 'confirm' | 'free';

export interface TapResolverContext {
    tutorialStepMode?: TutorialStepMode | null;
    isSolutionCell?: boolean;
}

export interface TapTiming {
    doubleTapWindowMs: number;
    singleTapDelayMs: number;
}

function isWechatRuntime(): boolean {
    const wx = (globalThis as { wx?: { getSystemInfoSync?: () => unknown } }).wx;
    return Boolean(wx);
}

export class TapIntentResolver {
    public static readonly NORMAL_DOUBLE_TAP_MS = 360;
    public static readonly NORMAL_SINGLE_TAP_DELAY_MS = 420;
    public static readonly TUTORIAL_DOUBLE_TAP_MS = 480;
    public static readonly TUTORIAL_SINGLE_TAP_DELAY_MS = 560;
    public static readonly NON_SOLUTION_SINGLE_TAP_DELAY_MS = 60;
    public static readonly WECHAT_NORMAL_DOUBLE_TAP_MS = 360;
    public static readonly WECHAT_NORMAL_SINGLE_TAP_DELAY_MS = 96;
    public static readonly WECHAT_TUTORIAL_DOUBLE_TAP_MS = 650;
    public static readonly WECHAT_TUTORIAL_SINGLE_TAP_DELAY_MS = 220;
    public static readonly WECHAT_NON_SOLUTION_SINGLE_TAP_DELAY_MS = 32;

    public static getDoubleTapWindowMs(context: TapResolverContext): number {
        if (isWechatRuntime()) {
            if (context.tutorialStepMode === 'place') {
                return TapIntentResolver.WECHAT_TUTORIAL_DOUBLE_TAP_MS;
            }
            return TapIntentResolver.WECHAT_NORMAL_DOUBLE_TAP_MS;
        }
        if (context.tutorialStepMode === 'place') {
            return TapIntentResolver.TUTORIAL_DOUBLE_TAP_MS;
        }
        return TapIntentResolver.NORMAL_DOUBLE_TAP_MS;
    }

    public static getSingleTapDelayMs(context: TapResolverContext): number {
        if (isWechatRuntime()) {
            if (context.tutorialStepMode === 'place') {
                return TapIntentResolver.WECHAT_TUTORIAL_SINGLE_TAP_DELAY_MS;
            }
            if (context.isSolutionCell === false) {
                return TapIntentResolver.WECHAT_NON_SOLUTION_SINGLE_TAP_DELAY_MS;
            }
            return TapIntentResolver.WECHAT_NORMAL_SINGLE_TAP_DELAY_MS;
        }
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
