import { LIVEOPS_CONFIG, getRewardedVideoAdUnitId } from '../progression/CommercialConfig';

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
    getFriendCloudStorage?: (options: {
        keyList: string[];
        success?: (result: {
            data?: Array<{
                avatarUrl?: string;
                nickname?: string;
                openid?: string;
                openId?: string;
                KVDataList?: Array<{ key: string; value: string }>;
            }>;
        }) => void;
        fail?: (error?: unknown) => void;
    }) => void;
    getOpenDataContext?: () => {
        postMessage?: (message: Record<string, unknown>) => void;
        canvas?: { width: number; height: number };
    };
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
    errorCode?: number;
    errorMessage?: string;
}

interface RewardedVideoAdLike {
    load?: () => Promise<void>;
    show?: () => Promise<void>;
    onClose?: (handler: (result?: { isEnded?: boolean }) => void) => void;
    offClose?: (handler: (result?: { isEnded?: boolean }) => void) => void;
    onError?: (handler: (error?: unknown) => void) => void;
    offError?: (handler: (error?: unknown) => void) => void;
}

interface RewardedAdPendingRequest {
    resolve: (result: CommercialActionResult) => void;
    closeHandler: (result?: { isEnded?: boolean }) => void;
}

interface RewardedAdSlot {
    ad: RewardedVideoAdLike;
    pending: RewardedAdPendingRequest | null;
    permanentErrorHandler: (error?: unknown) => void;
}

export interface LeaderboardSyncPayload {
    score: number;
    level: number;
    stars: number;
    gardenLit: number;
    flowers: number;
}

export interface LeaderboardCloudRecord extends LeaderboardSyncPayload {
    nickName: string;
    openId: string;
    updatedAt: number;
}

export interface LeaderboardCloudFriendRecord extends LeaderboardCloudRecord {
    avatarUrl?: string;
}

const rewardedAdSlots = new Map<string, RewardedAdSlot>();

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
            const slot = getRewardedAdSlot(wx, placementId);
            if (!slot) {
                return getWechatAdFailureResult();
            }
            if (slot.pending) {
                return getWechatAdFailureResult();
            }
            const ad = slot.ad;
            return await new Promise<CommercialActionResult>((resolve) => {
                const handleClose = (result?: { isEnded?: boolean }) => {
                    slot.pending = null;
                    ad.offClose?.(handleClose);
                    resolve({
                        success: result?.isEnded !== false,
                        source: 'wechat',
                        message: result?.isEnded === false ? '广告未完整观看' : '广告奖励已发放',
                    });
                };
                slot.pending = {
                    resolve,
                    closeHandler: handleClose,
                };
                ad.onClose?.(handleClose);
                showRewardedVideoAd(ad).catch(() => {
                    if (slot.pending?.closeHandler === handleClose) {
                        slot.pending = null;
                    }
                    ad.offClose?.(handleClose);
                    resolve(getWechatAdFailureResult());
                });
            });
        } catch {
            return getWechatAdFailureResult();
        }
    }

    return getMockCommercialResult(placementId, '当前环境未接入微信广告，使用本地奖励回退');
}

function getRewardedAdSlot(wx: WechatRuntime, placementId: string): RewardedAdSlot | null {
    const adUnitId = getRewardedVideoAdUnitId(placementId);
    const cached = rewardedAdSlots.get(adUnitId);
    if (cached) {
        return cached;
    }

    try {
        const ad = wx.createRewardedVideoAd?.({ adUnitId });
        if (!ad) {
            return null;
        }
        const slot: RewardedAdSlot = {
            ad,
            pending: null,
            permanentErrorHandler: (error?: unknown) => {
                const pending = slot.pending;
                if (!pending) {
                    return;
                }
                slot.pending = null;
                ad.offClose?.(pending.closeHandler);
                pending.resolve(getWechatAdFailureResult(error));
            },
        };
        ad.onError?.(slot.permanentErrorHandler);
        rewardedAdSlots.set(adUnitId, slot);
        return slot;
    } catch {
        return null;
    }
}

async function showRewardedVideoAd(ad: RewardedVideoAdLike): Promise<void> {
    try {
        await ad.show?.();
    } catch {
        await ad.load?.();
        await ad.show?.();
    }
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
    const record: LeaderboardCloudRecord = {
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

export async function fetchWechatFriendLeaderboard(): Promise<LeaderboardCloudFriendRecord[] | null> {
    const wx = getWechatRuntime();
    if (!wx || typeof wx.getFriendCloudStorage !== 'function') {
        return null;
    }

    return await new Promise<LeaderboardCloudFriendRecord[] | null>((resolve) => {
        wx.getFriendCloudStorage?.({
            keyList: ['huahua_score'],
            success: (result) => {
                const records: LeaderboardCloudFriendRecord[] = [];
                (result?.data ?? []).forEach((entry) => {
                    const kv = entry.KVDataList?.find((item) => item.key === 'huahua_score') ?? null;
                    if (!kv?.value) {
                        return;
                    }
                    try {
                        const parsed = JSON.parse(kv.value) as Partial<LeaderboardCloudRecord>;
                        if (typeof parsed.score !== 'number') {
                            return;
                        }
                        const openId = parsed.openId || entry.openid || entry.openId || '';
                        if (!openId) {
                            return;
                        }
                        records.push({
                            score: parsed.score,
                            level: typeof parsed.level === 'number' ? parsed.level : 1,
                            stars: typeof parsed.stars === 'number' ? parsed.stars : 0,
                            gardenLit: typeof parsed.gardenLit === 'number' ? parsed.gardenLit : 0,
                            flowers: typeof parsed.flowers === 'number' ? parsed.flowers : 0,
                            nickName: parsed.nickName || entry.nickname || '微信玩家',
                            openId,
                            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
                            avatarUrl: entry.avatarUrl,
                        });
                    } catch {
                        // Ignore malformed cloud records.
                    }
                });
                resolve(records);
            },
            fail: () => resolve(null),
        });
    });
}

export function postWechatLeaderboardMessage(message: Record<string, unknown>): boolean {
    const wx = getWechatRuntime();
    if (!wx || typeof wx.getOpenDataContext !== 'function') {
        return false;
    }

    try {
        const openDataContext = wx.getOpenDataContext();
        if (typeof openDataContext?.postMessage !== 'function') {
            return false;
        }
        openDataContext.postMessage({
            scope: 'huahua-leaderboard',
            ...message,
        });
        return true;
    } catch {
        return false;
    }
}

export function trackPlatformEvent(name: string, params: Record<string, string | number> = {}): void {
    const wx = getWechatRuntime();
    if (typeof wx?.reportEvent === 'function') {
        wx.reportEvent(name, params);
    }
}

function loadLocalLeaderboard(): Record<string, LeaderboardCloudRecord> {
    const raw = getLocalStorage()?.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
    if (!raw) {
        return {};
    }
    try {
        return JSON.parse(raw) as Record<string, LeaderboardCloudRecord>;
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

function getWechatAdFailureResult(error?: unknown): CommercialActionResult {
    const normalized = normalizeWechatAdError(error);
    return {
        success: false,
        source: 'wechat',
        message: normalized.message || '广告暂时不可用，请稍后再试',
        errorCode: normalized.code,
        errorMessage: normalized.rawMessage,
    };
}

function normalizeWechatAdError(error: unknown): { code?: number; message: string; rawMessage?: string } {
    if (!error || typeof error !== 'object') {
        return {
            message: '广告暂时不可用，请稍后再试',
        };
    }
    const value = error as { errCode?: unknown; errno?: unknown; errMsg?: unknown; message?: unknown };
    const codeValue = typeof value.errCode === 'number' ? value.errCode : typeof value.errno === 'number' ? value.errno : undefined;
    const rawMessage =
        typeof value.errMsg === 'string'
            ? value.errMsg
            : typeof value.message === 'string'
              ? value.message
              : undefined;
    return {
        code: codeValue,
        rawMessage,
        message:
            codeValue === 1004 || codeValue === 1005 || codeValue === 1006 || codeValue === 1007 || codeValue === 1008
                ? '广告暂时没有合适内容，请稍后再试'
                : '广告暂时不可用，请稍后再试',
    };
}
