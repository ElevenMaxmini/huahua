import { LIVEOPS_CONFIG } from '../progression/CommercialConfig';
import { trackPlatformEvent } from './PlatformServices';

export type AnalyticsParamValue = string | number | boolean | null | undefined;
export type AnalyticsParams = Record<string, AnalyticsParamValue>;

interface ActivePageView {
    page: string;
    enteredAt: number;
    params: Record<string, string | number>;
}

const MAX_STRING_VALUE_LENGTH = 96;

let sessionId = '';
let sessionStartedAt = 0;
let activePageView: ActivePageView | null = null;

function createSessionId(): string {
    return `${Date.now().toString(36)}-${Math.floor(Math.random() * 1000000).toString(36)}`;
}

function isAnalyticsEnabled(): boolean {
    return LIVEOPS_CONFIG.remoteConfigDefaults.featureFlags.analytics !== false;
}

function normalizeParamValue(value: AnalyticsParamValue): string | number | null {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value === 'boolean') {
        return value ? 1 : 0;
    }
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null;
    }
    const trimmed = value.trim();
    if (!trimmed) {
        return null;
    }
    return trimmed.length > MAX_STRING_VALUE_LENGTH ? trimmed.slice(0, MAX_STRING_VALUE_LENGTH) : trimmed;
}

function normalizeParams(params: AnalyticsParams = {}): Record<string, string | number> {
    const normalized: Record<string, string | number> = {};
    Object.entries(params).forEach(([key, value]) => {
        const normalizedValue = normalizeParamValue(value);
        if (normalizedValue !== null) {
            normalized[key] = normalizedValue;
        }
    });
    return normalized;
}

function ensureAnalyticsSession(): void {
    if (sessionId) {
        return;
    }
    sessionId = createSessionId();
    sessionStartedAt = Date.now();
    trackPlatformEvent('analytics_session_start', {
        session_id: sessionId,
        started_at: sessionStartedAt,
    });
}

export function trackAnalyticsEvent(name: string, params: AnalyticsParams = {}): void {
    if (!isAnalyticsEnabled()) {
        return;
    }
    ensureAnalyticsSession();
    trackPlatformEvent(name, {
        session_id: sessionId,
        session_age_ms: Math.max(0, Date.now() - sessionStartedAt),
        ...normalizeParams(params),
    });
}

export function trackAnalyticsPageView(page: string, params: AnalyticsParams = {}): void {
    if (!isAnalyticsEnabled()) {
        return;
    }
    if (activePageView?.page === page) {
        return;
    }
    flushAnalyticsPageView({ next_page: page });
    const enteredAt = Date.now();
    const normalizedParams = normalizeParams(params);
    activePageView = {
        page,
        enteredAt,
        params: normalizedParams,
    };
    trackAnalyticsEvent('analytics_page_view', {
        page,
        entered_at: enteredAt,
        ...normalizedParams,
    });
}

export function flushAnalyticsPageView(params: AnalyticsParams = {}): void {
    if (!isAnalyticsEnabled() || !activePageView) {
        return;
    }
    const now = Date.now();
    const pageView = activePageView;
    activePageView = null;
    trackAnalyticsEvent('analytics_page_leave', {
        page: pageView.page,
        duration_ms: Math.max(0, now - pageView.enteredAt),
        ...pageView.params,
        ...params,
    });
}
