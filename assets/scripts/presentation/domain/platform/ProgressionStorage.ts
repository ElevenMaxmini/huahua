const PROGRESSION_STORAGE_KEY = 'huahua.progression.v2';

type WechatStorageLike = {
    getStorageSync?: (key: string) => unknown;
    setStorageSync?: (key: string, value: string) => void;
    removeStorageSync?: (key: string) => void;
};

type LocalStorageLike = {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
};

function getWechatStorage(): WechatStorageLike | null {
    const wx = (globalThis as { wx?: WechatStorageLike }).wx;
    if (!wx || typeof wx.getStorageSync !== 'function' || typeof wx.setStorageSync !== 'function') {
        return null;
    }
    return wx;
}

function getLocalStorage(): LocalStorageLike | null {
    const storage = (globalThis as { localStorage?: LocalStorageLike }).localStorage;
    return storage ?? null;
}

export function loadPersistedProgressionState<T>(fallback: T): T {
    const wxStorage = getWechatStorage();
    const raw =
        typeof wxStorage?.getStorageSync === 'function'
            ? wxStorage.getStorageSync(PROGRESSION_STORAGE_KEY)
            : getLocalStorage()?.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') {
        return fallback;
    }

    try {
        return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
    } catch {
        return fallback;
    }
}

export function persistProgressionState<T>(state: T): void {
    const serialized = JSON.stringify(state);
    const wxStorage = getWechatStorage();
    if (typeof wxStorage?.setStorageSync === 'function') {
        wxStorage.setStorageSync(PROGRESSION_STORAGE_KEY, serialized);
        return;
    }
    getLocalStorage()?.setItem(PROGRESSION_STORAGE_KEY, serialized);
}

export function clearPersistedProgressionState(): void {
    const wxStorage = getWechatStorage();
    if (typeof wxStorage?.removeStorageSync === 'function') {
        wxStorage.removeStorageSync(PROGRESSION_STORAGE_KEY);
        return;
    }
    getLocalStorage()?.removeItem(PROGRESSION_STORAGE_KEY);
}
