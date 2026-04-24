"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadPersistedProgressionState = loadPersistedProgressionState;
exports.persistProgressionState = persistProgressionState;
exports.clearPersistedProgressionState = clearPersistedProgressionState;
const PROGRESSION_STORAGE_KEY = 'huahua.progression.v2';
function getWechatStorage() {
    const wx = globalThis.wx;
    if (!wx || typeof wx.getStorageSync !== 'function' || typeof wx.setStorageSync !== 'function') {
        return null;
    }
    return wx;
}
function getLocalStorage() {
    const storage = globalThis.localStorage;
    return storage ?? null;
}
function loadPersistedProgressionState(fallback) {
    const wxStorage = getWechatStorage();
    const raw = typeof wxStorage?.getStorageSync === 'function'
        ? wxStorage.getStorageSync(PROGRESSION_STORAGE_KEY)
        : getLocalStorage()?.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') {
        return fallback;
    }
    try {
        return { ...fallback, ...JSON.parse(raw) };
    }
    catch {
        return fallback;
    }
}
function persistProgressionState(state) {
    const serialized = JSON.stringify(state);
    const wxStorage = getWechatStorage();
    if (typeof wxStorage?.setStorageSync === 'function') {
        wxStorage.setStorageSync(PROGRESSION_STORAGE_KEY, serialized);
        return;
    }
    getLocalStorage()?.setItem(PROGRESSION_STORAGE_KEY, serialized);
}
function clearPersistedProgressionState() {
    const wxStorage = getWechatStorage();
    if (typeof wxStorage?.removeStorageSync === 'function') {
        wxStorage.removeStorageSync(PROGRESSION_STORAGE_KEY);
        return;
    }
    getLocalStorage()?.removeItem(PROGRESSION_STORAGE_KEY);
}
