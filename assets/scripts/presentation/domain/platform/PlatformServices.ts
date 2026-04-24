import { LIVEOPS_CONFIG } from '../progression/CommercialConfig';

const IDENTITY_STORAGE_KEY = 'huahua.platform.identity.v1';
const LOCAL_LEADERBOARD_STORAGE_KEY = 'huahua.platform.leaderboard.v1';

type WechatRuntime = {
    login?: (options: { success?: (result: { code?: string }) => void; fail?: (error?: unknown) => void }) => void;
    createRewardedVideoAd?: (options: { adUnitId: string }) => {
        load?: () => Promise<void>;
        show?: () => Promise<void>;
        onClose?: (handler: (result?: { isEnded?: boolean }) => void) => void;
        offClose?: (handler: (result?: { isEnded?: boolean }) => void) => void;
        onError?: (handler: (error?: unknown) => void) => void;
        offError?: (handler: (error?: unknown) => void) => void;
    };
    shareAppMessage?: (options: { title: string; query?: string }) => void;
    showShareMenu?: (options?: Record<string, unknown>) => void;
    reportEvent?: (name: string, params?: Record<string, string | number>) => void;
    setUserCloudStorage?: (options: {
        KVDataList: Array<{ key: string; value: string }>;
        success?: () => void;
        fail?: (error?: unknown) => void;
    }) => void;
    getStorageSync?: (key: string) => unknown;
    setStorageSync?: (key: string, value: string) => void;
};

type LocalStorageLike = {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
};

export interface PlatformIdentity {
    loginState: 'guest' | 'mock' | 'wechat';
    openId: string;
    nickName: string;
}

export interface CommercialActionResult {
    success: boolean;
    source: 'wechat' | 'mock' | 'unsupported';
    message: string;
}

export interface LeaderboardSyncPayload {
    score: number;
    level: number;
    stars: number;
    gardenLit: number;
    flowers: number;
}

function getWechatRuntime(): WechatRuntime | null {
    const wx = (globalThis as { wx?: WechatRuntime }).wx;
    return wx ?? null;
}

function getLocalStorage(): LocalStorageLike | null {
    const storage = (globalThis as { localStorage?: LocalStorageLike }).localStorage;
    return storage ?? null;
}

function loadStoredIdentity(): PlatformIdentity | null {
    const wx = getWechatRuntime();
    const raw =
        typeof wx?.getStorageSync === 'function'
            ? wx.getStorageSync(IDENTITY_STORAGE_KEY)
            : getLocalStorage()?.getItem(IDENTITY_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') {
        return null;
    }

    try {
        const parsed = JSON.parse(raw) as Partial<PlatformIdentity>;
        if (!parsed.openId) {
            return null;
        }
        return {
            loginState: parsed.loginState === 'wechat' ? 'wechat' : parsed.loginState === 'mock' ? 'mock' : 'guest',
            openId: parsed.openId,
            nickName: parsed.nickName || '花花玩家',
        };
    } catch {
        return null;
    }
}

function persistIdentity(identity: PlatformIdentity): void {
    const serialized = JSON.stringify(identity);
    const wx = getWechatRuntime();
    if (typeof wx?.setStorageSync === 'function') {
        wx.setStorageSync(IDENTITY_STORAGE_KEY, serialized);
        return;
    }
    getLocalStorage()?.setItem(IDENTITY_STORAGE_KEY, serialized);
}

function createMockIdentity(): PlatformIdentity {
    return {
        loginState: 'mock',
        openId: 'mock-player',
        nickName: '本机玩家',
    };
}

export function getCachedPlatformIdentity(): PlatformIdentity {
    return loadStoredIdentity() ?? createMockIdentity();
}

export async function ensurePlatformIdentity(source = 'manual'): Promise<PlatformIdentity> {
    const cached = loadStoredIdentity();
    if (cached && cached.loginState !== 'guest') {
        return cached;
    }

    const wx = getWechatRuntime();
    if (!wx || typeof wx.login !== 'function') {
        const mockIdentity = createMockIdentity();
        persistIdentity(mockIdentity);
        return mockIdentity;
    }

    return await new Promise<PlatformIdentity>((resolve) => {
        wx.login?.({
            success: (result) => {
                const code = result?.code || `wechat-${Date.now()}`;
                const identity: PlatformIdentity = {
                    loginState: 'wechat',
                    openId: code,
                    nickName: '微信玩家',
                };
                persistIdentity(identity);
                trackPlatformEvent('login_success', { source, loginState: identity.loginState });
                resolve(identity);
            },
            fail: () => {
                const mockIdentity = createMockIdentity();
                persistIdentity(mockIdentity);
                trackPlatformEvent('login_fallback', { source, loginState: mockIdentity.loginState });
                resolve(mockIdentity);
            },
        });
    });
}

export async function runRewardedPlacement(placementId: string): Promise<CommercialActionResult> {
    const wx = getWechatRuntime();
    if (wx && typeof wx.createRewardedVideoAd === 'function') {
        try {
            const ad = wx.createRewardedVideoAd({
                adUnitId: LIVEOPS_CONFIG.rewardedVideoAdUnitId,
            });
            await ad.load?.();
            return await new Promise<CommercialActionResult>((resolve) => {
                const handleClose = (result?: { isEnded?: boolean }) => {
                    ad.offClose?.(handleClose);
                    ad.offError?.(handleError);
                    resolve({
                        success: result?.isEnded !== false,
                        source: 'wechat',
                        message: result?.isEnded === false ? '广告未完整观看' : '广告奖励已发放',
                    });
                };
                const handleError = () => {
                    ad.offClose?.(handleClose);
                    ad.offError?.(handleError);
                    resolve(getMockCommercialResult(placementId, '广告拉起失败，已走本地回退'));
                };
                ad.onClose?.(handleClose);
                ad.onError?.(handleError);
                const showPromise = ad.show?.();
                if (showPromise) {
                    showPromise.catch(() => {
                        handleError();
                    });
                }
            });
        } catch {
            return getMockCommercialResult(placementId, '广告拉起失败，已走本地回退');
        }
    }

    return getMockCommercialResult(placementId, '当前环境未接入微信广告，使用本地奖励回退');
}

export async function runSharePlacement(title: string, query = ''): Promise<CommercialActionResult> {
    const wx = getWechatRuntime();
    if (wx && typeof wx.shareAppMessage === 'function') {
        wx.shareAppMessage({
            title,
            query,
        });
        return {
            success: true,
            source: 'wechat',
            message: '已拉起微信分享',
        };
    }

    if (wx && typeof wx.showShareMenu === 'function') {
        wx.showShareMenu();
        return {
            success: true,
            source: 'wechat',
            message: '已打开分享菜单',
        };
    }

    return {
        success: true,
        source: LIVEOPS_CONFIG.fallbackToMockReward ? 'mock' : 'unsupported',
        message: LIVEOPS_CONFIG.fallbackToMockReward ? '当前环境无分享能力，保留本地邀请回退' : '当前环境无分享能力',
    };
}

export async function syncLeaderboardScore(payload: LeaderboardSyncPayload): Promise<void> {
    const identity = await ensurePlatformIdentity('leaderboard');
    const record = {
        ...payload,
        nickName: identity.nickName,
        openId: identity.openId,
        updatedAt: Date.now(),
    };

    const wx = getWechatRuntime();
    if (wx && typeof wx.setUserCloudStorage === 'function') {
        await new Promise<void>((resolve) => {
            wx.setUserCloudStorage?.({
                KVDataList: [
                    {
                        key: 'huahua_score',
                        value: JSON.stringify(record),
                    },
                ],
                success: () => resolve(),
                fail: () => resolve(),
            });
        });
    }

    const localLeaderboard = loadLocalLeaderboard();
    localLeaderboard[identity.openId] = record;
    getLocalStorage()?.setItem(LOCAL_LEADERBOARD_STORAGE_KEY, JSON.stringify(localLeaderboard));
}

export function trackPlatformEvent(name: string, params: Record<string, string | number> = {}): void {
    const wx = getWechatRuntime();
    if (typeof wx?.reportEvent === 'function') {
        wx.reportEvent(name, params);
    }
}

function loadLocalLeaderboard(): Record<string, LeaderboardSyncPayload & { nickName: string; openId: string; updatedAt: number }> {
    const raw = getLocalStorage()?.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
    if (!raw) {
        return {};
    }
    try {
        return JSON.parse(raw) as Record<string, LeaderboardSyncPayload & { nickName: string; openId: string; updatedAt: number }>;
    } catch {
        return {};
    }
}

function getMockCommercialResult(placementId: string, message: string): CommercialActionResult {
    if (!LIVEOPS_CONFIG.fallbackToMockReward) {
        return {
            success: false,
            source: 'unsupported',
            message: `${placementId} 不可用`,
        };
    }
    return {
        success: true,
        source: 'mock',
        message,
    };
}
