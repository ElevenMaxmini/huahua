import { getMainLevelBucketId, getMainlineRouteId } from './LevelDefinition';
import { findChapterPhaseAcceptance } from './MainlineExperienceCurveAcceptance';

type LocalStorageLike = {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
};

export type MainlineTelemetryOutcome = 'clear' | 'retry' | 'abandon';

export interface MainlineTelemetryAttemptLog {
    levelId: string;
    levelIndex: number;
    chapterId: string;
    levelIndexInChapter: number;
    routeId: string;
    bucketId: string | null;
    phaseId: string | null;
    startedAt: number;
    endedAt: number;
    durationMs: number;
    hintUses: number;
    revealUses: number;
    outcome: MainlineTelemetryOutcome;
    attemptNumber: number;
}

export interface MainlineTelemetryLevelRecord {
    levelId: string;
    levelIndex: number;
    chapterId: string;
    levelIndexInChapter: number;
    routeId: string;
    bucketId: string | null;
    phaseId: string | null;
    attempts: number;
    clears: number;
    retries: number;
    abandons: number;
    hintUses: number;
    revealUses: number;
    firstClearDurationMs: number | null;
    bestClearDurationMs: number | null;
    lastClearDurationMs: number | null;
    lastOutcome: MainlineTelemetryOutcome | null;
    lastAttemptStartedAt: number | null;
    lastAttemptEndedAt: number | null;
}

interface ActiveMainlineTelemetryAttempt {
    levelId: string;
    levelIndex: number;
    chapterId: string;
    levelIndexInChapter: number;
    routeId: string;
    bucketId: string | null;
    phaseId: string | null;
    startedAt: number;
    hintUses: number;
    revealUses: number;
    attemptNumber: number;
}

interface MainlineTelemetryStore {
    version: 1;
    levels: Record<string, MainlineTelemetryLevelRecord>;
    history: MainlineTelemetryAttemptLog[];
    activeAttempt: ActiveMainlineTelemetryAttempt | null;
}

export interface MainlineTelemetryContext {
    levelId: string;
    levelIndex: number;
    chapterId: string;
    levelIndexInChapter: number;
}

const MAINLINE_TELEMETRY_STORAGE_KEY = 'huahua-mainline-telemetry-v1';
const MAX_HISTORY_LENGTH = 80;

function getLocalStorageSafe(): LocalStorageLike | null {
    try {
        const candidate = (globalThis as { localStorage?: LocalStorageLike }).localStorage;
        if (!candidate || typeof candidate.getItem !== 'function' || typeof candidate.setItem !== 'function') {
            return null;
        }
        return candidate;
    } catch {
        return null;
    }
}

function createEmptyStore(): MainlineTelemetryStore {
    return {
        version: 1,
        levels: {},
        history: [],
        activeAttempt: null,
    };
}

function readStore(): MainlineTelemetryStore {
    const storage = getLocalStorageSafe();
    if (!storage || !storage.getItem) {
        return createEmptyStore();
    }
    try {
        const raw = storage.getItem(MAINLINE_TELEMETRY_STORAGE_KEY);
        if (!raw) {
            return createEmptyStore();
        }
        const parsed = JSON.parse(raw) as Partial<MainlineTelemetryStore>;
        const history = Array.isArray(parsed.history) ? parsed.history.slice(-MAX_HISTORY_LENGTH) : [];
        return {
            version: 1,
            levels: parsed.levels ? parsed.levels : {},
            history,
            activeAttempt: parsed.activeAttempt ? parsed.activeAttempt : null,
        };
    } catch {
        return createEmptyStore();
    }
}

function writeStore(store: MainlineTelemetryStore): MainlineTelemetryStore {
    const storage = getLocalStorageSafe();
    if (!storage || !storage.setItem) {
        return store;
    }
    try {
        storage.setItem(MAINLINE_TELEMETRY_STORAGE_KEY, JSON.stringify(store));
    } catch {
        return store;
    }
    return store;
}

function ensureLevelRecord(store: MainlineTelemetryStore, context: MainlineTelemetryContext): MainlineTelemetryLevelRecord {
    const bucketId = getMainLevelBucketId(context.levelIndex);
    const phaseAcceptance = findChapterPhaseAcceptance(context.chapterId, context.levelIndexInChapter);
    const phaseId = phaseAcceptance ? phaseAcceptance.phaseId : null;
    const routeId = getMainlineRouteId(context.chapterId);
    const existing = store.levels[context.levelId];
    if (existing) {
        existing.levelIndex = context.levelIndex;
        existing.chapterId = context.chapterId;
        existing.levelIndexInChapter = context.levelIndexInChapter;
        existing.bucketId = bucketId;
        existing.phaseId = phaseId;
        existing.routeId = routeId;
        return existing;
    }
    const created: MainlineTelemetryLevelRecord = {
        levelId: context.levelId,
        levelIndex: context.levelIndex,
        chapterId: context.chapterId,
        levelIndexInChapter: context.levelIndexInChapter,
        routeId,
        bucketId,
        phaseId,
        attempts: 0,
        clears: 0,
        retries: 0,
        abandons: 0,
        hintUses: 0,
        revealUses: 0,
        firstClearDurationMs: null,
        bestClearDurationMs: null,
        lastClearDurationMs: null,
        lastOutcome: null,
        lastAttemptStartedAt: null,
        lastAttemptEndedAt: null,
    };
    store.levels[context.levelId] = created;
    return created;
}

function finalizeAttempt(store: MainlineTelemetryStore, outcome: MainlineTelemetryOutcome, endedAt = Date.now()): MainlineTelemetryStore {
    const active = store.activeAttempt;
    if (!active) {
        return store;
    }
    let record = store.levels[active.levelId];
    if (!record) {
        record = ensureLevelRecord(store, {
            levelId: active.levelId,
            levelIndex: active.levelIndex,
            chapterId: active.chapterId,
            levelIndexInChapter: active.levelIndexInChapter,
        });
    }
    const durationMs = Math.max(0, endedAt - active.startedAt);
    record.lastOutcome = outcome;
    record.lastAttemptEndedAt = endedAt;
    record.hintUses += active.hintUses;
    record.revealUses += active.revealUses;
    if (outcome === 'clear') {
        record.clears += 1;
        record.lastClearDurationMs = durationMs;
        if (record.firstClearDurationMs === null) {
            record.firstClearDurationMs = durationMs;
        }
        if (record.bestClearDurationMs === null) {
            record.bestClearDurationMs = durationMs;
        } else {
            record.bestClearDurationMs = Math.min(record.bestClearDurationMs, durationMs);
        }
    } else if (outcome === 'retry') {
        record.retries += 1;
    } else {
        record.abandons += 1;
    }

    store.history.push({
        levelId: active.levelId,
        levelIndex: active.levelIndex,
        chapterId: active.chapterId,
        levelIndexInChapter: active.levelIndexInChapter,
        routeId: active.routeId,
        bucketId: active.bucketId,
        phaseId: active.phaseId,
        startedAt: active.startedAt,
        endedAt,
        durationMs,
        hintUses: active.hintUses,
        revealUses: active.revealUses,
        outcome,
        attemptNumber: active.attemptNumber,
    });
    if (store.history.length > MAX_HISTORY_LENGTH) {
        store.history.splice(0, store.history.length - MAX_HISTORY_LENGTH);
    }
    store.activeAttempt = null;
    return store;
}

export function beginMainlineTelemetryAttempt(context: MainlineTelemetryContext, startedAt = Date.now()): MainlineTelemetryLevelRecord {
    const store = readStore();
    if (store.activeAttempt) {
        finalizeAttempt(store, 'abandon', startedAt);
    }
    const record = ensureLevelRecord(store, context);
    record.attempts += 1;
    record.lastAttemptStartedAt = startedAt;
    store.activeAttempt = {
        levelId: context.levelId,
        levelIndex: context.levelIndex,
        chapterId: context.chapterId,
        levelIndexInChapter: context.levelIndexInChapter,
        routeId: record.routeId,
        bucketId: record.bucketId,
        phaseId: record.phaseId,
        startedAt,
        hintUses: 0,
        revealUses: 0,
        attemptNumber: record.attempts,
    };
    writeStore(store);
    return { ...record };
}

export function markMainlineTelemetryHintUsed(): MainlineTelemetryLevelRecord | null {
    const store = readStore();
    if (!store.activeAttempt) {
        return null;
    }
    store.activeAttempt.hintUses += 1;
    writeStore(store);
    const record = store.levels[store.activeAttempt.levelId];
    return record ? { ...record } : null;
}

export function markMainlineTelemetryRevealUsed(): MainlineTelemetryLevelRecord | null {
    const store = readStore();
    if (!store.activeAttempt) {
        return null;
    }
    store.activeAttempt.revealUses += 1;
    writeStore(store);
    const record = store.levels[store.activeAttempt.levelId];
    return record ? { ...record } : null;
}

export function completeMainlineTelemetryAttempt(outcome: MainlineTelemetryOutcome, endedAt = Date.now()): MainlineTelemetryLevelRecord | null {
    const store = readStore();
    if (!store.activeAttempt) {
        return null;
    }
    const levelId = store.activeAttempt.levelId;
    finalizeAttempt(store, outcome, endedAt);
    writeStore(store);
    const record = store.levels[levelId];
    return record ? { ...record } : null;
}

export function getMainlineTelemetryRecord(levelId: string): MainlineTelemetryLevelRecord | null {
    const store = readStore();
    const record = store.levels[levelId];
    return record ? { ...record } : null;
}

export function getMainlineTelemetryStore(): MainlineTelemetryStore {
    return readStore();
}

export function clearMainlineTelemetryStore(): void {
    const storage = getLocalStorageSafe();
    if (storage && storage.removeItem) {
        try {
            storage.removeItem(MAINLINE_TELEMETRY_STORAGE_KEY);
        } catch {
            return;
        }
    }
}
