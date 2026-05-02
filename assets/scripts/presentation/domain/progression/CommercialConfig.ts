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
    rewardedThemeUnlockAccelerateMinutes: number;
    shareRewardCoins: number;
    shareRewardSunshine: number;
    featureFlags: FeatureFlags;
}

export interface CommercialPlacementDefinition {
    id: 'win-rewarded-coins' | 'fail-revive-life' | 'stamina-recover' | 'theme-unlock-accelerate' | 'share-entry';
    label: string;
    rewardLabel: string;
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
    rewardedVideoAdUnitId: 'adunit-b64bdbd248e25813',
    fallbackToMockReward: true,
    remoteConfigDefaults: {
        lifeRecoverMinutes: 15,
        rewardedCoinMultiplier: 3,
        rewardedReviveLife: 1,
        rewardedStaminaRecover: 6,
        rewardedThemeUnlockAccelerateMinutes: 5,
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
            rewardLabel: '3\u500d\u91d1\u5e01',
            enabled: true,
        },
        {
            id: 'fail-revive-life',
            label: '\u6311\u6218\u5931\u8d25',
            rewardLabel: '\u5e7f\u544a\u8865\u5fc3',
            enabled: true,
        },
        {
            id: 'stamina-recover',
            label: '\u4f53\u529b\u6062\u590d',
            rewardLabel: '\u5e7f\u544a\u8865\u4f53\u529b',
            enabled: true,
        },
        {
            id: 'theme-unlock-accelerate',
            label: '\u4e3b\u9898\u6fc0\u6d3b',
            rewardLabel: '\u5e7f\u544a\u52a0\u901f',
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

export function getRewardedThemeUnlockAccelerateMs(): number {
    const minutes = Math.max(1, Math.floor(LIVEOPS_CONFIG.remoteConfigDefaults.rewardedThemeUnlockAccelerateMinutes || 1));
    return minutes * 60 * 1000;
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
