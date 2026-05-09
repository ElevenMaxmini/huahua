export interface FeatureFlags {
    rewardedAds: boolean;
    shareEntry: boolean;
    loginPanel: boolean;
    analytics: boolean;
    remoteConfig: boolean;
}

export interface RemoteConfigDefaults {
    lifeRecoverMinutes: number;
    rewardedCoinMultiplier: number;
    rewardedReviveLife: number;
    rewardedStaminaRecover: number;
    rewardedFlowerhouseSunshineContinueSunshine: number;
    rewardedFlowerhouseDailyFirstSunshine: number;
    rewardedFlowerhouseDailyFirstStamina: number;
    rewardedFlowerhouseDailyFirstHint: number;
    rewardedFlowerhouseDailyFirstReveal: number;
    shareRewardCoins: number;
    shareRewardSunshine: number;
    featureFlags: FeatureFlags;
}

export interface CommercialPlacementDefinition {
    id:
        | 'win-rewarded-coins'
        | 'fail-revive-life'
        | 'stamina-recover'
        | 'flowerhouse-sunshine-continue'
        | 'flowerhouse-reward-double'
        | 'flowerhouse-daily-first'
        | 'share-entry';
    label: string;
    rewardLabel: string;
    rewardedVideoAdUnitId?: string;
    enabled: boolean;
}

export interface LiveOpsConfig {
    version: number;
    rewardedVideoAdUnitId: string;
    fallbackToMockReward: boolean;
    remoteConfigDefaults: RemoteConfigDefaults;
    placements: CommercialPlacementDefinition[];
}

export const LIVEOPS_CONFIG: LiveOpsConfig = {
    version: 1,
    rewardedVideoAdUnitId: 'adunit-d84ecd191d6ed2b4',
    fallbackToMockReward: true,
    remoteConfigDefaults: {
        lifeRecoverMinutes: 15,
        rewardedCoinMultiplier: 3,
        rewardedReviveLife: 1,
        rewardedStaminaRecover: 6,
        rewardedFlowerhouseSunshineContinueSunshine: 4,
        rewardedFlowerhouseDailyFirstSunshine: 4,
        rewardedFlowerhouseDailyFirstStamina: 6,
        rewardedFlowerhouseDailyFirstHint: 1,
        rewardedFlowerhouseDailyFirstReveal: 0,
        shareRewardCoins: 0,
        shareRewardSunshine: 0,
        featureFlags: {
            rewardedAds: true,
            shareEntry: true,
            loginPanel: true,
            analytics: true,
            remoteConfig: true,
        },
    },
    placements: [
        {
            id: 'win-rewarded-coins',
            label: '\u901a\u5173\u5956\u52b1',
            rewardLabel: '\u89c2\u770b\u89c6\u9891\u98863\u500d\u91d1\u5e01',
            rewardedVideoAdUnitId: 'adunit-d84ecd191d6ed2b4',
            enabled: true,
        },
        {
            id: 'fail-revive-life',
            label: '\u6311\u6218\u5931\u8d25',
            rewardLabel: '\u89c2\u770b\u89c6\u9891\u8865\u5fc3',
            rewardedVideoAdUnitId: 'adunit-e6c21040cae21afd',
            enabled: true,
        },
        {
            id: 'stamina-recover',
            label: '\u4f53\u529b\u6062\u590d',
            rewardLabel: '\u89c2\u770b\u89c6\u9891\u8865\u4f53\u529b',
            rewardedVideoAdUnitId: 'adunit-e6c21040cae21afd',
            enabled: true,
        },
        {
            id: 'flowerhouse-sunshine-continue',
            label: '\u82b1\u623f\u8865\u5149',
            rewardLabel: '\u89c2\u770b\u89c6\u9891\u9886\u9633\u5149',
            rewardedVideoAdUnitId: 'adunit-f688e54fa0a5c3c4',
            enabled: true,
        },
        {
            id: 'flowerhouse-reward-double',
            label: '\u82b1\u623f\u52a0\u8d60',
            rewardLabel: '\u89c2\u770b\u89c6\u9891\u9886\u5956\u52b1',
            rewardedVideoAdUnitId: 'adunit-d84ecd191d6ed2b4',
            enabled: true,
        },
        {
            id: 'flowerhouse-daily-first',
            label: '\u82b1\u623f\u6bcf\u65e5\u8865\u7ed9',
            rewardLabel: '\u89c2\u770b\u89c6\u9891\u9886\u6bcf\u65e5\u8865\u7ed9',
            rewardedVideoAdUnitId: 'adunit-f688e54fa0a5c3c4',
            enabled: true,
        },
        {
            id: 'share-entry',
            label: '\u5206\u4eab\u5165\u53e3',
            rewardLabel: '\u5206\u4eab\u5956\u52b1',
            enabled: true,
        },
    ],
};

export function getRewardedCoinMultiplier(): number {
    return Math.max(1, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedCoinMultiplier || 1));
}

export function getRewardedReviveLife(): number {
    return Math.max(1, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedReviveLife || 1));
}

export function getRewardedStaminaRecover(): number {
    return Math.max(1, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedStaminaRecover || 1));
}

export function getRewardedFlowerhouseSunshineContinueSunshine(): number {
    return Math.max(1, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedFlowerhouseSunshineContinueSunshine || 1));
}

export function getRewardedFlowerhouseDailyFirstSunshine(): number {
    return Math.max(0, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedFlowerhouseDailyFirstSunshine || 0));
}

export function getRewardedFlowerhouseDailyFirstStamina(): number {
    return Math.max(0, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedFlowerhouseDailyFirstStamina || 0));
}

export function getRewardedFlowerhouseDailyFirstHint(): number {
    return Math.max(0, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedFlowerhouseDailyFirstHint || 0));
}

export function getRewardedFlowerhouseDailyFirstReveal(): number {
    return Math.max(0, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedFlowerhouseDailyFirstReveal || 0));
}

export function getShareRewardCoins(): number {
    return Math.max(0, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.shareRewardCoins || 0));
}

export function getShareRewardSunshine(): number {
    return Math.max(0, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.shareRewardSunshine || 0));
}

export function isPlacementEnabled(placementId: CommercialPlacementDefinition['id']): boolean {
    return LIVEOPS_CONFIG.placements.some((placement) => placement.id === placementId && placement.enabled);
}

export function getRewardedVideoAdUnitId(placementId: string): string {
    const placement = LIVEOPS_CONFIG.placements.find((item) => item.id === placementId);
    return placement?.rewardedVideoAdUnitId || LIVEOPS_CONFIG.rewardedVideoAdUnitId;
}
