export type StaminaRecoverSource = 'resource' | 'start-level' | 'next-level';

export interface StaminaRecoverIntent {
    source: StaminaRecoverSource;
    resumeLevelIndex: number | null;
    autoOpen: boolean;
}

let pendingStaminaRecoverIntent: StaminaRecoverIntent | null = null;

export function getPendingStaminaRecoverIntent(): StaminaRecoverIntent | null {
    return pendingStaminaRecoverIntent ? { ...pendingStaminaRecoverIntent } : null;
}

export function setPendingStaminaRecoverIntent(intent: StaminaRecoverIntent | null): void {
    pendingStaminaRecoverIntent = intent ? { ...intent } : null;
}

export function clearPendingStaminaRecoverIntent(): void {
    pendingStaminaRecoverIntent = null;
}
