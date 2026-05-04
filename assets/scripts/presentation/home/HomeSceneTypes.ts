import type { Color, Node, SpriteFrame } from 'cc';
import type {
    ChallengeChestSummary,
    ChallengeHomeSummary,
    CodexPageSummary,
    DailyTaskSummary,
    FlowerInventorySummary,
    GardenPageSummary,
    GardenUpgradeSummary,
} from '../domain/progression/ProgressionSystems';
import type { CodexTabKey, HomeSunflowerAccessoriesState } from '../domain/progression/ProgressionState';
import type {
    GardenThemeArtKey,
    GardenThemeLayerLayout,
    GardenThemeManifest,
    GardenThemeNodeBounds,
    GardenThemeShowcaseElementKey,
    GardenThemeSlotLayoutConfig,
} from './GardenThemeAssetRegistry';
import type { RectLayout } from './HomeUiTheme';

export type OverlayKind =
    | 'none'
    | 'garden'
    | 'gardenToast'
    | 'gardenGuideToast'
    | 'gardenQueuePicker'
    | 'codexGardenExpanded'
    | 'challenge'
    | 'codex'
    | 'commercial'
    | 'currency'
    | 'reward'
    | 'status'
    | 'staminaRecover';
export type HeaderActionKey = 'codex' | 'leaderboard' | 'home' | 'garden' | 'back' | 'replay' | 'system';
export type HomeTabKey = 'codex' | 'challenge' | 'garden';
export type HomePageMode = 'home' | 'garden' | 'challenge' | 'codex' | 'themeDraw' | 'showcase' | 'leaderboard' | 'inventory';
export type CodexHeroTabKey = CodexTabKey;
export type GardenHeroActionKey = 'replay' | 'codex' | 'home';
export type CodexGardenHeroActionKey = 'continueLevel' | 'drawTheme' | 'queueTheme' | 'openGarden' | 'showcase' | 'accelerateTheme';
export type CodexFlowerActionKey = 'seedPouch' | 'challenge' | 'drawTheme' | 'queueTheme' | 'expandOwned' | 'expandTarget';
export type CodexGardenDrawMode = 'new-card' | 'complete' | 'locked';
export type ThemeDrawActionKey = 'drawOnce' | 'drawAgain' | 'returnCodex' | 'goLevel' | 'openGarden' | 'queueTheme' | 'accelerateTheme' | 'drawDisabled' | 'queueDisabled';
export type ShowcaseActionKey = 'complete' | 'replay' | 'return';
export type LeaderboardActionKey = 'refresh' | 'invite';
export type ShowcaseViewMode = 'current' | 'complete' | 'replay';
export type ShowcaseReplayTargetMode = 'current' | 'complete';
export type DawnYardArtKey = GardenThemeArtKey;
export type DawnYardShowcaseElementKey = GardenThemeShowcaseElementKey;
export type DawnYardLayerLayout = GardenThemeLayerLayout;
export type DawnYardThemeManifest = GardenThemeManifest;
export type DawnYardNodeBounds = GardenThemeNodeBounds;
export type DawnYardSlotLayoutConfig = GardenThemeSlotLayoutConfig;
export type GardenHeroAnimMode = 'garden' | 'showcase' | 'codex';
export type HomeStatActionKey = 'stamina' | 'coins' | 'sunshine' | 'life';

export interface DawnYardSlotAnchorLayout {
    anchorX: number;
    anchorY: number;
    slotSize: number;
    faceScale: number;
    faceSmile: number;
    markerY: number;
    ringWidth: number;
    ringHeight: number;
    haloRadius: number;
    labelRect: RectLayout;
    ctaRect: RectLayout;
    unlocked: boolean;
    empty: boolean;
    titleColor: Color;
    ctaFill: Color;
    ctaStroke: Color;
    ctaTextColor: Color;
}

export interface DawnYardResolvedSlotLayout {
    anchorXPercent: number;
    anchorYPercentTop: number;
    slotSizePercent: number;
}

export interface GardenHeroAnimationState {
    key: string;
    mode: GardenHeroAnimMode;
    fromNodeCount: number;
    toNodeCount: number;
    startedAt: number;
    durationMs: number;
}

export interface GardenPuzzleReplayPieceState {
    presence: number;
    opacity: number;
    coverOpacity: number;
    pauseStrength: number;
    softenStrength: number;
    releaseStrength: number;
    dissolveStrength: number;
    sunWashStrength: number;
    edgeGlowStrength: number;
    offsetX: number;
    offsetY: number;
    scale: number;
    shadowOffsetX: number;
    shadowOffsetY: number;
    shadowAlpha: number;
    lockFlash: number;
    crackAlpha: number;
    dustStrength: number;
}

export interface GardenSunReleaseParticle {
    startX: number;
    startY: number;
    controlX: number;
    controlY: number;
    endX: number;
    endY: number;
    startedAt: number;
    durationMs: number;
    size: number;
    seed: number;
}

export interface GardenThemeRenderCache {
    themeId: string;
    framesRequested: boolean;
    framesReady: boolean;
    spriteFrames: Partial<Record<DawnYardArtKey, SpriteFrame | null>>;
    spriteNodes: Partial<Record<DawnYardArtKey, Node>>;
    thumbnailNodes: Partial<Record<DawnYardShowcaseElementKey, Node>>;
    puzzleRoot: Node | null;
    puzzlePieceNodes: Node[];
}

export interface GardenThemeRect {
    index: number;
    queueSlotIndex?: number | null;
    rect: RectLayout;
    unlocked: boolean;
    cardId: string | null;
    active: boolean;
    state: 'locked' | 'empty' | 'queued' | 'active' | 'lighting';
}

export interface GardenSupportActionRect {
    kind: 'slot' | 'challenge';
    rect: RectLayout;
    slotId?: string;
}

export interface GardenArtworkSlotRect {
    slotId: string;
    unlocked: boolean;
    rect: RectLayout;
    anchorRect: RectLayout;
}

export interface InventoryItemRect {
    root: 'levelRail' | 'reward' | 'hint';
    rect: RectLayout;
    flowerId: string;
}

export interface GardenQueuePickerCardRect {
    cardId: string;
    rect: RectLayout;
}

export interface CodexGardenExpandedCardRect {
    index: number;
    cardId: string;
    rect: RectLayout;
}

export interface RuntimeInteractiveNode extends Node {
    __huahuaHeaderActionKey?: HeaderActionKey;
    __huahuaGardenHeroActionKey?: GardenHeroActionKey;
    __huahuaGardenSunBottleTap?: boolean;
    __huahuaHomeTabKey?: HomeTabKey;
    __huahuaHomeTabLocked?: boolean;
    __huahuaCodexTabKey?: CodexHeroTabKey;
}

export interface HomeRuntimeData {
    currentPage: HomePageMode;
    chapterName: string;
    chapterLevelIndex: number;
    chapterProgress: number;
    currentLevelNumber: number;
    unlockedLevelCount: number;
    totalLevelCount: number;
    currentStamina: number;
    maxStamina: number;
    coins: number;
    totalSunshine: number;
    maxLives: number;
    dailyTask: DailyTaskSummary;
    gardenUpgrade: GardenUpgradeSummary;
    gardenPage: GardenPageSummary;
    challenge: ChallengeHomeSummary;
    challengeChest: ChallengeChestSummary | null;
    codex: CodexPageSummary;
    inventory: FlowerInventorySummary | null;
    homeSunflowerAccessories: HomeSunflowerAccessoriesState;
    leaderboard: LeaderboardSummary | null;
    titleText: string;
    subTitleText: string;
    rewardPreviewText: string;
    hintText: string;
    levelRailText: string;
    heroDesc: string;
    heroTitleText: string;
    heroProgressText: string;
    ctaText: string;
    progressValue: number;
}

export interface HomeHeaderActionRect {
    key: HeaderActionKey;
    rect: RectLayout;
}

export interface HomeStatActionRect {
    key: HomeStatActionKey;
    rect: RectLayout;
}

export interface HomeDebugGlobal {
    __huahuaHomeDebug?: unknown;
}

export interface LeaderboardEntrySummary {
    rank: number;
    name: string;
    level: number;
    stars: number;
    gardenLit: number;
    gardenTotal: number;
    flowers: number;
    isPlayer: boolean;
    score: number;
    chapterName: string;
    statusLabel: string;
    streakLabel: string;
}

export interface LeaderboardSummary {
    entries: LeaderboardEntrySummary[];
    playerRank: number;
    refreshCount: number;
    refreshedAtText: string;
    nextRivalName: string | null;
    nextRivalGap: number;
    friendCount: number;
    weeklyRewardLabel: string;
    playerBeatCount: number;
}
