import {
    _decorator,
    Color,
    Component,
    director,
    EventTouch,
    Graphics,
    Label,
    Mask,
    Node,
    resources,
    Sprite,
    SpriteFrame,
    UIOpacity,
    UITransform,
} from 'cc';
import { openLevelScene } from '../../app/SceneFlow';
import { CHAPTER_DEFINITIONS, getLevelIndexInChapter, resolveChapterForLevelIndex } from '../domain/chapter/ChapterDefinition';
import { getMainLevelCount, getMainLevelDefinition } from '../domain/level/LevelDefinition';
import { LIVEOPS_CONFIG } from '../domain/progression/CommercialConfig';
import { AppPage, CodexTabKey, getProgressionState, setProgressionState, shouldEnterTutorialFlow } from '../domain/progression/ProgressionState';
import { ensurePlatformIdentity, runRewardedPlacement, runSharePlacement, syncLeaderboardScore, trackPlatformEvent } from '../domain/platform/PlatformServices';
import {
    ChallengeHomeSummary,
    ChallengeChestSummary,
    CodexMilestoneRewardSummary,
    CodexPageSummary,
    DailyTaskSummary,
    FlowerInventorySummary,
    GardenPageSummary,
    GardenUpgradeSummary,
    MAIN_LEVEL_STAMINA_COST,
    activateSeedPouch,
    assignFlowerToInventorySlot,
    applyGardenUpgrade,
    buildChallengeHomeSummary,
    buildCodexPageSummary,
    buildDailyTaskSummary,
    buildFlowerInventorySummary,
    buildGardenPageSummary,
    buildGardenUpgradeSummary,
    canUpgradeGarden,
    claimCodexMilestoneReward,
    clearFlowerInventorySlot,
    claimChallengeChestReward,
    claimDailyTaskRewards,
    cycleFlowerhouseSlotAtmosphere,
    getChallengeCurrentGroup,
    getClaimableChallengeChest,
    getChallengeRoute,
    getGardenBonuses,
    getPreferredFlowerInventorySlotId,
    getClaimableCodexMilestone,
    getNextCodexMilestone,
    lightNextFlowerhouseNode,
    normalizeProgressionState,
    resolveFlowerArtAssetId,
    useFertilizerOnFlower,
} from '../domain/progression/ProgressionSystems';
import { drawSunflowerFaceArt } from '../board/SunflowerArt';
import { findHitInNodeRects, isTouchInsideNodeRect, RectLike } from '../shared/TouchHitTest';
import { ensureDebugProgressionTools } from '../shared/DebugProgressionTools';
import { getFlowerArtPresentationConfig } from './FlowerArtResourceRegistry';
import {
    GardenThemeArtKey,
    GardenThemeAssetBundle,
    GardenThemeLayerLayout,
    GardenThemeManifest,
    GardenThemeNodeBounds,
    GardenThemeShowcaseElementKey,
    GardenThemeSlotLayoutConfig,
    getGardenThemeAssetBundle as resolveGardenThemeAssetBundle,
    isRegisteredGardenTheme as hasRegisteredGardenThemeAssetBundle,
} from './GardenThemeAssetRegistry';

const { ccclass } = _decorator;

const COLORS = {
    bg: new Color(250, 245, 238, 255),
    card: new Color(255, 252, 247, 250),
    cardSoft: new Color(255, 247, 240, 240),
    border: new Color(231, 219, 203, 218),
    text: new Color(67, 63, 58, 255),
    subText: new Color(124, 119, 113, 255),
    primary: new Color(255, 214, 110, 255),
    primaryStroke: new Color(236, 188, 72, 220),
    success: new Color(136, 194, 128, 255),
    warning: new Color(255, 236, 194, 255),
    accentPink: new Color(252, 232, 238, 255),
    accentBlue: new Color(229, 241, 248, 255),
    accentGreen: new Color(234, 245, 229, 255),
    overlay: new Color(46, 33, 24, 126),
};

const CARD_TEXT_ACCENT = new Color(102, 96, 89, 255);
const CARD_TEXT_MUTED = new Color(136, 130, 123, 255);

const HOME_UI = {
    prototypeViewportWidth: 393,
    prototypeViewportHeight: 852,
    shellSideInset: 18,
    shellTopInset: 18,
    shellBottomInset: 18,
    sectionGap: 12,
    compactGap: 10,
    cardRadius: 28,
    cardRadiusLarge: 32,
    chipRadius: 12,
    headerButtonRadius: 18,
    primaryCtaHeight: 44,
    softShadow: new Color(131, 97, 67, 22),
    softGhost: new Color(255, 255, 255, 206),
    warmChip: new Color(255, 248, 231, 255),
    blushChip: new Color(255, 236, 235, 255),
    mintChip: new Color(239, 248, 235, 255),
};

const SHOWCASE_GROW_MS = 1360;
const DEFAULT_GARDEN_THEME_ID = 'dawn-yard';

type OverlayKind = 'none' | 'garden' | 'gardenToast' | 'challenge' | 'codex' | 'commercial' | 'currency' | 'reward' | 'status';
type HeaderActionKey = 'codex' | 'leaderboard' | 'home' | 'back' | 'system';
type HomeTabKey = 'codex' | 'challenge' | 'garden';
type HomePageMode = 'home' | 'garden' | 'challenge' | 'codex' | 'showcase' | 'leaderboard' | 'inventory';
type CodexHeroTabKey = CodexTabKey;
type GardenHeroActionKey = 'replay' | 'showcase';
type CodexGardenHeroActionKey = 'inventory' | 'showcase';
type CodexFlowerActionKey = 'seedPouch' | 'challenge';
type ShowcaseActionKey = 'complete' | 'replay' | 'return';
type LeaderboardActionKey = 'refresh' | 'invite';
type ShowcaseViewMode = 'current' | 'complete' | 'replay';
type ShowcaseReplayTargetMode = 'current' | 'complete';
type TextAlign = 0 | 1 | 2;
type DawnYardArtKey = GardenThemeArtKey;
type DawnYardShowcaseElementKey = GardenThemeShowcaseElementKey;
type DawnYardLayerLayout = GardenThemeLayerLayout;
type DawnYardThemeManifest = GardenThemeManifest;
type DawnYardNodeBounds = GardenThemeNodeBounds;
type DawnYardSlotLayoutConfig = GardenThemeSlotLayoutConfig;

interface RectLayout {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface DawnYardSlotAnchorLayout {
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

interface DawnYardResolvedSlotLayout {
    anchorXPercent: number;
    anchorYPercentTop: number;
    slotSizePercent: number;
}

type GardenHeroAnimMode = 'garden' | 'showcase' | 'codex';

interface GardenHeroAnimationState {
    key: string;
    mode: GardenHeroAnimMode;
    fromNodeCount: number;
    toNodeCount: number;
    startedAt: number;
    durationMs: number;
}

interface GardenSunReleaseParticle {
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

interface GardenThemeRenderCache {
    themeId: string;
    framesRequested: boolean;
    framesReady: boolean;
    spriteFrames: Partial<Record<DawnYardArtKey, SpriteFrame | null>>;
    spriteNodes: Partial<Record<DawnYardArtKey, Node>>;
    thumbnailNodes: Partial<Record<DawnYardShowcaseElementKey, Node>>;
}

interface GardenThemeRect {
    index: number;
    rect: RectLayout;
    unlocked: boolean;
}

interface GardenSupportActionRect {
    kind: 'slot' | 'challenge';
    rect: RectLayout;
    slotId?: string;
}

interface GardenArtworkSlotRect {
    slotId: string;
    unlocked: boolean;
    rect: RectLayout;
    anchorRect: RectLayout;
}

interface InventoryItemRect {
    root: 'levelRail' | 'reward' | 'hint';
    rect: RectLayout;
    flowerId: string;
}

interface RuntimeInteractiveNode extends Node {
    __huahuaHeaderActionKey?: HeaderActionKey;
    __huahuaHomeTabKey?: HomeTabKey;
    __huahuaHomeTabLocked?: boolean;
    __huahuaCodexTabKey?: CodexHeroTabKey;
}

interface HomeRuntimeData {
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

interface HomeHeaderActionRect {
    key: HeaderActionKey;
    rect: RectLayout;
}

interface HomeDebugGlobal {
    __huahuaHomeDebug?: unknown;
}

interface LeaderboardEntrySummary {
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

interface LeaderboardSummary {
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

@ccclass('HomeSceneRoot')
export class HomeSceneRoot extends Component {
    private canvasNode: Node | null = null;
    private bgRoot: Node | null = null;

    private headerRoot: Node | null = null;
    private currencyRoot: Node | null = null;
    private gardenHeroRoot: Node | null = null;
    private gardenHeroArtworkRoot: Node | null = null;
    private gardenHeroArtworkContentRoot: Node | null = null;
    private gardenHeroArtworkOverlayRoot: Node | null = null;
    private gardenHeroFxRoot: Node | null = null;
    private chapterTabsRoot: Node | null = null;
    private levelRailRoot: Node | null = null;
    private rewardPreviewRoot: Node | null = null;
    private lockedHintRoot: Node | null = null;
    private primaryActionRoot: Node | null = null;
    private overlayRoot: Node | null = null;

    private titleLabel: Label | null = null;
    private subTitleLabel: Label | null = null;
    private backdropLabel: Label | null = null;
    private gardenNameLabel: Label | null = null;
    private gardenDescLabel: Label | null = null;
    private gardenProgressLabel: Label | null = null;
    private currencyLabel: Label | null = null;
    private tabsLabel: Label | null = null;
    private levelRailLabel: Label | null = null;
    private rewardLabel: Label | null = null;
    private lockedHintLabel: Label | null = null;
    private actionLabel: Label | null = null;
    private statusLabel: Label | null = null;

    private overlayKind: OverlayKind = 'none';
    private overlayText = '';
    private overlayTimer: ReturnType<typeof setTimeout> | null = null;
    private runtime: HomeRuntimeData | null = null;
    private headerActionRects: HomeHeaderActionRect[] = [];
    private homeResourceActionRects: HomeHeaderActionRect[] = [];
    private homeHeroShortcutRects: HomeHeaderActionRect[] = [];
    private gardenHeroActionRects: Array<{ key: GardenHeroActionKey; rect: RectLayout }> = [];
    private gardenHeroActionLabelRects: RectLayout[] = [];
    private codexGardenHeroActionRects: Array<{ key: CodexGardenHeroActionKey; rect: RectLayout }> = [];
    private gardenSupportRects: GardenSupportActionRect[] = [];
    private gardenArtworkSlotRects: GardenArtworkSlotRect[] = [];
    private showcaseActionRects: Array<{ key: ShowcaseActionKey; rect: RectLayout }> = [];
    private codexFlowerActionRects: Array<{ key: CodexFlowerActionKey; root: 'reward' | 'hint'; rect: RectLayout }> = [];
    private tabRects: Array<{ key: HomeTabKey; rect: RectLayout; locked: boolean }> = [];
    private gardenThemeRects: GardenThemeRect[] = [];
    private codexGardenThemeRects: GardenThemeRect[] = [];
    private codexTabRects: Array<{ key: CodexHeroTabKey; rect: RectLayout }> = [];
    private leaderboardEntryRects: Array<{ rank: number; rect: RectLayout }> = [];
    private leaderboardActionRects: Array<{ key: LeaderboardActionKey; rect: RectLayout }> = [];
    private inventoryItemRects: InventoryItemRect[] = [];
    private inventoryClearRect: RectLayout | null = null;
    private showcaseReturnPage: HomePageMode = 'garden';
    private showcaseViewMode: ShowcaseViewMode = 'complete';
    private showcaseReplayTarget: ShowcaseReplayTargetMode = 'complete';
    private showcaseReplayStartedAt = 0;
    private inventorySelectionIndex = 0;
    private leaderboardRefreshCount = 0;
    private leaderboardLastRefreshAt = Date.now();
    private lastDecorRenderAt = 0;
    private gardenHeroAnimation: GardenHeroAnimationState | null = null;
    private gardenSunBottleRect: RectLayout | null = null;
    private gardenSunReleaseParticles: GardenSunReleaseParticle[] = [];
    private gardenSunReleaseValue = 0;
    private gardenSunReleaseStartedAt = 0;
    private gardenSunReleaseDurationMs = 0;
    private gardenToastAnchorNode: Node | null = null;
    private gardenToastAnchorRect: RectLayout | null = null;
    private gardenThemeRenderCaches: Record<string, GardenThemeRenderCache> = {};
    private gardenThemePreviewNodes: Record<string, Node | null> = {};
    private flowerSpriteFrames: Record<string, SpriteFrame | null> = {};
    private flowerSpriteFrameRequests: Record<string, boolean> = {};
    private flowerSpriteNodes: Record<string, Node | null> = {};
    private isTornDown = false;

    onLoad(): void {
        this.isTornDown = false;
        ensureDebugProgressionTools();
        const progress = normalizeProgressionState(getProgressionState());
        if (shouldEnterTutorialFlow(progress)) {
            openLevelScene();
            return;
        }

        this.cacheSceneRefs();
        this.bindInput();
        this.refreshHome(true);
    }

    onDestroy(): void {
        this.isTornDown = true;
        this.clearOverlayTimer();
        this.unbindInput();
    }

    update(): void {
        if (!this.isComponentAlive() || !this.runtime) {
            return;
        }

        this.syncShowcaseReplayState();

        const now = Date.now();
        if (now - this.lastDecorRenderAt < 48) {
            return;
        }

        this.lastDecorRenderAt = now;
        this.renderDecorations();
    }

    private cacheSceneRefs(): void {
        const scene = director.getScene();
        this.canvasNode = this.node.getChildByName('Canvas') ?? this.findDescendant(scene, 'Canvas');
        this.bgRoot = this.node.getChildByName('BgRoot') ?? this.findDescendant(this.node, 'BgRoot');

        const uiRoot = this.node.getChildByName('UIRoot') ?? this.findDescendant(this.node, 'UIRoot');
        this.headerRoot = uiRoot?.getChildByName('HeaderRoot') ?? null;
        this.currencyRoot = uiRoot?.getChildByName('CurrencyRoot') ?? null;
        this.gardenHeroRoot = uiRoot?.getChildByName('GardenHeroRoot') ?? null;
        this.chapterTabsRoot = uiRoot?.getChildByName('ChapterTabsRoot') ?? null;
        this.levelRailRoot = uiRoot?.getChildByName('LevelRailRoot') ?? null;
        this.rewardPreviewRoot = uiRoot?.getChildByName('RewardPreviewRoot') ?? null;
        this.lockedHintRoot = uiRoot?.getChildByName('LockedHintRoot') ?? null;
        this.primaryActionRoot = uiRoot?.getChildByName('PrimaryActionRoot') ?? null;
        this.overlayRoot = uiRoot?.getChildByName('OverlayRoot') ?? null;

        this.titleLabel = this.headerRoot?.getChildByName('TitleLabel')?.getComponent(Label) ?? null;
        this.subTitleLabel = this.headerRoot?.getChildByName('SubTitleLabel')?.getComponent(Label) ?? null;
        this.backdropLabel = this.bgRoot?.getChildByName('BackdropLabel')?.getComponent(Label) ?? null;
        this.gardenNameLabel = this.gardenHeroRoot?.getChildByName('GardenNameLabel')?.getComponent(Label) ?? null;
        this.gardenDescLabel = this.gardenHeroRoot?.getChildByName('GardenDescLabel')?.getComponent(Label) ?? null;
        this.gardenProgressLabel = this.gardenHeroRoot?.getChildByName('GardenProgressLabel')?.getComponent(Label) ?? null;
        this.currencyLabel = this.currencyRoot?.getChildByName('CurrencyLabel')?.getComponent(Label) ?? null;
        this.tabsLabel = this.chapterTabsRoot?.getChildByName('TabsLabel')?.getComponent(Label) ?? null;
        this.levelRailLabel = this.levelRailRoot?.getChildByName('LevelRailLabel')?.getComponent(Label) ?? null;
        this.rewardLabel = this.rewardPreviewRoot?.getChildByName('RewardLabel')?.getComponent(Label) ?? null;
        this.lockedHintLabel = this.lockedHintRoot?.getChildByName('LockedHintLabel')?.getComponent(Label) ?? null;
        this.actionLabel = this.primaryActionRoot?.getChildByName('ActionLabel')?.getComponent(Label) ?? null;
        this.statusLabel = this.overlayRoot?.getChildByName('StatusLabel')?.getComponent(Label) ?? null;
    }

    private bindInput(): void {
        this.headerRoot?.on(Node.EventType.TOUCH_END, this.handleHeaderTap, this);
        this.currencyRoot?.on(Node.EventType.TOUCH_END, this.handleCurrencyTap, this);
        this.gardenHeroRoot?.on(Node.EventType.TOUCH_END, this.handleGardenHeroTap, this);
        this.chapterTabsRoot?.on(Node.EventType.TOUCH_END, this.handleTabsTap, this);
        this.levelRailRoot?.on(Node.EventType.TOUCH_END, this.handleLevelRailTap, this);
        this.rewardPreviewRoot?.on(Node.EventType.TOUCH_END, this.handleRewardTap, this);
        this.lockedHintRoot?.on(Node.EventType.TOUCH_END, this.handleHintTap, this);
        this.primaryActionRoot?.on(Node.EventType.TOUCH_END, this.handlePrimaryActionTap, this);
        this.overlayRoot?.on(Node.EventType.TOUCH_END, this.handleOverlayTap, this);
    }

    private unbindInput(): void {
        this.safeOff(this.headerRoot, this.handleHeaderTap);
        this.safeOff(this.currencyRoot, this.handleCurrencyTap);
        this.safeOff(this.gardenHeroRoot, this.handleGardenHeroTap);
        this.safeOff(this.chapterTabsRoot, this.handleTabsTap);
        this.safeOff(this.levelRailRoot, this.handleLevelRailTap);
        this.safeOff(this.rewardPreviewRoot, this.handleRewardTap);
        this.safeOff(this.lockedHintRoot, this.handleHintTap);
        this.safeOff(this.primaryActionRoot, this.handlePrimaryActionTap);
        this.safeOff(this.overlayRoot, this.handleOverlayTap);
    }

    private refreshHome(resetOverlay = false): void {
        const previousRuntime = this.runtime;
        this.runtime = this.buildRuntimeData();
        this.syncGardenHeroAnimation(previousRuntime, this.runtime);
        if (resetOverlay) {
            this.clearOverlayTimer();
            this.overlayKind = 'none';
            this.overlayText = '';
        }

        this.applyLayout();
        this.renderDecorations();
        this.renderLabels();
        this.syncOverlay();
        this.syncDebugState();
    }

    private buildRuntimeData(): HomeRuntimeData {
        const progress = normalizeProgressionState(getProgressionState());
        const currentPage = this.resolveHomePageMode(progress.currentPage);
        const chapter = resolveChapterForLevelIndex(progress.levelIndex) ?? CHAPTER_DEFINITIONS[0] ?? null;
        const chapterLevelIndex = getLevelIndexInChapter(progress.levelIndex);
        const chapterProgress = chapter ? Math.min(1, chapterLevelIndex / Math.max(1, chapter.mainLevelCount)) : 0;
        const dailyTask = buildDailyTaskSummary(progress);
        const gardenUpgrade = buildGardenUpgradeSummary(progress);
        const gardenPage = buildGardenPageSummary(progress);
        const challenge = buildChallengeHomeSummary(progress);
        const challengeGroup = getChallengeCurrentGroup(progress);
        const challengeChest = challengeGroup ? getClaimableChallengeChest(progress, challengeGroup) : null;
        const codex = buildCodexPageSummary(progress);
        const inventory = buildFlowerInventorySummary(progress);
        const leaderboard = this.buildLeaderboardSummary(progress, challenge, gardenPage, codex);
        const liveOps = LIVEOPS_CONFIG.placements.filter((placement) => placement.enabled);
        const bonuses = getGardenBonuses(progress.gardenLevel);

        let titleText = '\u9996\u9875';
        let subTitleText = '';
        let rewardPreviewText = dailyTask.headline;
        let heroTitleText = gardenPage.themeName;
        let heroDesc = `\u70b9\u4eae ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}`;
        let heroProgressText = `${Math.round(gardenPage.litProgress * 100)}%`;
        let hintText = '';
        let levelRailText = '\u53bb\u82b1\u623f';
        let ctaText = '\u53bb\u627e\u82b1\u82b1';
        let progressValue = gardenPage.litProgress;

        if (currentPage === 'garden') {
            const slotPreview =
                gardenPage.slotSummaries.length > 0
                    ? gardenPage.slotSummaries
                          .slice(0, 2)
                          .map((slot) => `${slot.title}\uff1a${slot.unlocked ? slot.placedEffectName ?? '\u672a\u542f\u7528' : '\u672a\u89e3\u9501'}`)
                          .join(' / ')
                    : '\u5f53\u524d\u4e3b\u9898\u8fd8\u6ca1\u6709\u6c1b\u56f4\u4f4d';
            titleText = '\u82b1\u56ed';
            subTitleText = '';
            heroTitleText = gardenPage.themeName;
            heroDesc = '\u5148\u70b9\u4eae\uff0c\u518d\u5e03\u7f6e\u6c1b\u56f4';
            heroProgressText = '';
            levelRailText = `\u7b2c ${progress.levelIndex + 1} \u5173`;
            rewardPreviewText = slotPreview;
            hintText = this.buildGardenSideLoopText(challenge, challengeChest);
            ctaText = gardenUpgrade.affordable ? '\u70b9\u4eae\u8fd9\u4e00\u5904' : '\u53bb\u6536\u9633\u5149';
            progressValue = gardenPage.litProgress;
        } else if (currentPage === 'challenge') {
            titleText = '\u8bd5\u70bc';
            subTitleText = `${challenge.name}  \u661f\u7ea7 ${challenge.stars}/${challenge.totalStars}`;
            heroTitleText = challenge.name;
            heroDesc = challenge.unlocked ? '\u8ba1\u65f6\u6311\u6218\uff0c\u6839\u636e\u901a\u5173\u8017\u65f6\u548c\u9053\u5177\u4f7f\u7528\u7ed3\u7b97\u661f\u7ea7' : '\u8bd5\u70bc\u8fd8\u672a\u5f00\u542f';
            heroProgressText = challenge.unlocked
                ? `\u5df2\u901a\u8fc7 ${challenge.completedCount}/${challenge.totalCount} \u5173\n\u8ddd\u4e0b\u4e00\u4e2a\u793c\u76d2\u8fd8\u5dee ${challenge.remainingStarsToNextChest} \u661f`
                : challenge.hint;
            levelRailText = `\u8bd5\u70bc\u8282\u594f\n\u5f53\u524d\u8bd5\u70bc ${challenge.completedCount}/${challenge.totalCount}\n\u661f\u7ea7 ${challenge.stars}/${challenge.totalStars}`;
            rewardPreviewText = this.buildChallengeRewardPreviewText(challengeChest);
            hintText = this.buildChallengeHintText(challenge, challengeChest);
            ctaText = this.buildChallengeCtaText(challenge, challengeChest);
            progressValue = challenge.totalStars > 0 ? challenge.stars / challenge.totalStars : 0;
        } else if (currentPage === 'codex') {
            if (codex.activeTab === 'garden') {
                titleText = '\u82b1\u56ed\u56fe\u9274';
                subTitleText = '\u82b1\u56ed\u56fe\u9274';
                heroTitleText = `${gardenPage.themeName}  \u82b1\u56ed\u56fe\u9274`;
                heroDesc = '\u4e3b\u7ebf\u70b9\u4eae\u63d2\u753b\uff0c\u518d\u628a\u5df2\u62e5\u6709\u82b1\u79cd\u653e\u8fdb\u82b1\u4f4d\u3002';
                heroProgressText = `\u4e3b\u9898 ${codex.unlockedThemeCount}/${codex.totalThemeCount}  \u5df2\u70b9\u4eae ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}\n\u82b1\u4f4d ${gardenPage.placedSlotCount}/${gardenPage.unlockedSlotCount}  \u80a5\u6599 ${codex.fertilizerCount}`;
                levelRailText = this.buildCodexGardenLevelRailText(codex, gardenPage);
                rewardPreviewText = this.buildCodexGardenRewardPreviewText(codex, gardenPage);
                hintText = this.buildCodexGardenHintText(codex, gardenPage);
                ctaText = this.buildCodexGardenCtaText(codex, gardenPage);
                progressValue = Math.max(gardenPage.litProgress, codex.unlockedThemeCount / Math.max(1, codex.totalThemeCount));
            } else {
                titleText = '\u82b1\u79cd\u56fe\u9274';
                subTitleText = '\u82b1\u79cd\u56fe\u9274';
                heroTitleText = codex.featuredSeedPouch?.title ?? '\u82b1\u79cd\u793c\u76d2';
                heroDesc = '\u82b1\u79cd\u6765\u81ea\u8bd5\u70bc\u793c\u76d2\uff0c\u5728\u8fd9\u91cc\u67e5\u770b\u6bcf\u6735\u82b1\u7684\u6536\u85cf\u8fdb\u5ea6\u3002';
                heroProgressText = `\u5df2\u6536\u85cf ${codex.ownedFlowerCount}/${codex.totalFlowerCount}  \u82b1\u79cd\n${codex.highlightedFlowers.length > 0 ? codex.highlightedFlowers.join(' / ') : '\u8fd8\u6ca1\u6709\u82b1\u79cd'}`;
                levelRailText = this.buildCodexFlowerLevelRailText(codex);
                rewardPreviewText = this.buildCodexFlowerRewardPreviewText(codex);
                hintText = this.buildCodexFlowerHintText(codex);
                ctaText = this.buildCodexFlowerCtaText(codex);
                progressValue = codex.totalFlowerCount > 0 ? codex.ownedFlowerCount / codex.totalFlowerCount : 0;
            }
        } else if (currentPage === 'showcase') {
            const showcaseLitCount = this.getShowcaseLitCount(gardenPage);
            const showcaseProgress = this.getShowcaseVisualProgress(gardenPage);
            const showcaseFocusNode = this.getShowcaseFocusNode(gardenPage);
            titleText = gardenPage.themeName;
            subTitleText = '';
            heroTitleText = `${gardenPage.themeName}  ${this.getShowcaseStageChipLabel()}`;
            heroDesc = this.getShowcasePanelTitle(gardenPage);
            heroProgressText = `\u63d2\u753b\u5143\u7d20 ${showcaseLitCount}/${gardenPage.totalNodeCount}\n\u6c1b\u56f4 ${gardenPage.placedSlotCount}/${gardenPage.unlockedSlotCount}  \u5df2\u542f\u7528`;
            levelRailText = `${this.getShowcasePanelTitle(gardenPage)}\n${showcaseFocusNode ? `${showcaseFocusNode.title}  ${showcaseFocusNode.cost}\u9633\u5149` : '\u82b1\u56ed\u5df2\u7ecf\u5b8c\u6574\u70b9\u4eae'}`;
            rewardPreviewText = `\u5f53\u524d\u6c1b\u56f4\u4f4d\n${gardenPage.slotSummaries.length > 0 ? gardenPage.slotSummaries.map((slot) => `${slot.title}\uff1a${slot.placedEffectName ?? (slot.unlocked ? '\u672a\u542f\u7528' : '\u672a\u89e3\u9501')}`).join('\n') : '\u6682\u65e0\u6c1b\u56f4\u4f4d'}`;
            hintText = `\u6536\u85cf\u6982\u89c8\n\u82b1\u79cd ${codex.ownedFlowerCount}/${codex.totalFlowerCount}  \u80a5\u6599 ${codex.fertilizerCount}\n${codex.highlightedFlowers.length > 0 ? codex.highlightedFlowers.join(' / ') : '\u8fd8\u6ca1\u6709\u65b0\u82b1\u79cd'}`;
            ctaText = '\u8fd4\u56de\u82b1\u623f';
            progressValue = Math.max(showcaseProgress, gardenPage.placedSlotCount > 0 ? 1 : 0);
        } else if (currentPage === 'leaderboard') {
            const leader = leaderboard?.entries[0] ?? null;
            titleText = '\u597d\u53cb\u6392\u884c\u699c';
            subTitleText = '\u597d\u53cb\u699c';
            heroTitleText = `\u4f60\u73b0\u5728\u6392\u7b2c ${leaderboard?.playerRank ?? 1}`;
            heroDesc = leader
                ? `\u699c\u9996 ${leader.name}  ${leader.chapterName}\n${leader.statusLabel}`
                : '\u548c\u597d\u53cb\u6bd4\u4e00\u6bd4\u4e3b\u7ebf\u3001\u8bd5\u70bc\u548c\u82b1\u56ed\u8fdb\u5ea6';
            heroProgressText = `\u4f60\u5df2\u8d85\u8fc7 ${leaderboard?.playerBeatCount ?? 0} \u4f4d\u597d\u53cb\n\u4e3b\u7ebf ${progress.levelIndex + 1}  \u8bd5\u70bc ${challenge.stars}/${challenge.totalStars}  \u82b1\u56ed ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}`;
            levelRailText = this.buildLeaderboardLevelRailText(leaderboard);
            rewardPreviewText = this.buildLeaderboardRewardPreviewText(leaderboard);
            hintText = this.buildLeaderboardHintText(leaderboard);
            ctaText = '\u5237\u65b0\u597d\u53cb\u699c';
            progressValue = chapterProgress;
        } else if (currentPage === 'inventory') {
            titleText = '\u79cd\u82b1';
            subTitleText = inventory ? `${inventory.themeName}  ${inventory.slotTitle}` : '\u82b1\u4f4d\u7f16\u8f91';
            heroTitleText = inventory?.slotTitle ?? '\u82b1\u4f4d';
            heroDesc = inventory
                ? inventory.currentFlowerName
                    ? `\u5f53\u524d\uff1a${inventory.currentFlowerName}`
                    : '\u5f53\u524d\uff1a\u7a7a\u82b1\u4f4d'
                : '\u6682\u65f6\u6ca1\u6709\u53ef\u7f16\u8f91\u7684\u82b1\u4f4d';
            heroProgressText = inventory
                ? `\u6240\u5c5e\u82b1\u56ed ${inventory.themeName}\n${inventory.ownedFlowerCount > 0 ? `\u5df2\u6709\u82b1\u79cd ${inventory.ownedFlowerCount} \u6735` : '\u8fd8\u6ca1\u6709\u82b1\u79cd'}` 
                : '\u8fd4\u56de\u82b1\u623f\u540e\u518d\u91cd\u8bd5';
            levelRailText = this.buildInventoryLevelRailText(inventory);
            rewardPreviewText = this.buildInventoryRewardPreviewText(inventory);
            hintText = this.buildInventoryHintText(inventory);
            ctaText = this.buildInventoryCtaText(inventory);
            progressValue = inventory ? Math.min(1, Math.max(0.16, inventory.ownedFlowerCount / Math.max(1, inventory.items.length || 1))) : 0;
        }

        return {
            currentPage,
            chapterName: chapter?.name ?? '\u6668\u5149\u5c0f\u9662',
            chapterLevelIndex,
            chapterProgress,
            currentLevelNumber: progress.levelIndex + 1,
            unlockedLevelCount: progress.unlockedLevelCount,
            totalLevelCount: getMainLevelCount(),
            currentStamina: progress.stamina,
            maxStamina: progress.maxStamina,
            coins: progress.coins,
            totalSunshine: progress.totalSunshine,
            maxLives: progress.maxLives,
            dailyTask,
            gardenUpgrade,
            gardenPage,
            challenge,
            challengeChest,
            codex,
            inventory,
            leaderboard,
            titleText,
            subTitleText,
            rewardPreviewText,
            hintText,
            levelRailText,
            heroDesc,
            heroTitleText,
            heroProgressText,
            ctaText,
            progressValue,
        };
    }

    private isGardenPageLayout(): boolean {
        return this.runtime?.currentPage === 'garden';
    }

    private isShowcasePageLayout(): boolean {
        return this.runtime?.currentPage === 'showcase';
    }

    private isInventoryPageLayout(): boolean {
        return this.runtime?.currentPage === 'inventory';
    }

    private isCodexPageLayout(): boolean {
        return this.runtime?.currentPage === 'codex';
    }

    private isLeaderboardPageLayout(): boolean {
        return this.runtime?.currentPage === 'leaderboard';
    }

    private isCodexGardenLayout(): boolean {
        return this.runtime?.currentPage === 'codex' && this.runtime?.codex.activeTab === 'garden';
    }

    private buildGardenMainProgressText(): string {
        if (!this.runtime) {
            return '';
        }
        return `\u7b2c ${this.runtime.currentLevelNumber} \u5173`;
    }

    private getShowcasePlaybackState(gardenPage: GardenPageSummary) {
        const total = Math.max(1, gardenPage.totalNodeCount);
        const targetNodeCount = this.showcaseReplayTarget === 'complete' ? gardenPage.totalNodeCount : gardenPage.litNodeCount;
        const targetHead = Math.max(0, Math.min(total, targetNodeCount));
        if (this.showcaseViewMode !== 'replay') {
            return {
                targetHead,
                currentHead: targetHead,
                progress: targetHead / total,
                activeIndex: -1,
                duration: targetHead * SHOWCASE_GROW_MS,
            };
        }

        let elapsed = Math.max(0, Date.now() - this.showcaseReplayStartedAt);
        let remaining = targetHead;
        let currentHead = 0;
        let duration = 0;

        for (let index = 0; index < targetHead; index += 1) {
            duration += SHOWCASE_GROW_MS;
        }

        for (let index = 0; index < total && remaining > 0.0001; index += 1) {
            const segmentDuration = SHOWCASE_GROW_MS;
            if (elapsed >= segmentDuration) {
                currentHead += 1;
                elapsed -= segmentDuration;
                remaining -= 1;
                continue;
            }
            const holdDuration = segmentDuration * 0.28;
            const growProgress =
                elapsed <= holdDuration
                    ? 0
                    : this.clamp01(this.easeOutBack(this.clamp01((elapsed - holdDuration) / Math.max(1, segmentDuration - holdDuration))));
            currentHead += growProgress;
            return {
                targetHead,
                currentHead,
                progress: currentHead / total,
                activeIndex: index,
                duration,
            };
        }

        return {
            targetHead,
            currentHead: targetHead,
            progress: targetHead / total,
            activeIndex: -1,
            duration,
        };
    }

    private getShowcaseVisualProgress(gardenPage: GardenPageSummary): number {
        if (this.showcaseViewMode === 'complete') {
            return 1;
        }
        if (this.showcaseViewMode === 'replay') {
            return this.getShowcasePlaybackState(gardenPage).progress;
        }
        return gardenPage.litProgress;
    }

    private getShowcaseLitCount(gardenPage: GardenPageSummary): number {
        if (this.showcaseViewMode === 'complete') {
            return gardenPage.totalNodeCount;
        }
        if (this.showcaseViewMode === 'replay') {
            return Math.min(gardenPage.totalNodeCount, Math.floor(this.getShowcasePlaybackState(gardenPage).currentHead + 0.0001));
        }
        return gardenPage.litNodeCount;
    }

    private getShowcaseFocusNode(gardenPage: GardenPageSummary) {
        const themeBundle = this.getResolvedGardenThemeAssetBundle(gardenPage.themeId);
        const mapNodeCopy = (index: number) => {
            const sourceNode = gardenPage.nodeSummaries[index] ?? null;
            if (!sourceNode) {
                return null;
            }
            const copy = themeBundle.showcaseNodeCopy[index] ?? null;
            return copy ? { ...sourceNode, title: copy.title, cost: copy.cost } : sourceNode;
        };
        if (this.showcaseViewMode === 'complete') {
            return null;
        }
        if (this.showcaseViewMode === 'replay') {
            const playback = this.getShowcasePlaybackState(gardenPage);
            if (playback.activeIndex >= 0 && playback.activeIndex < gardenPage.nodeSummaries.length) {
                return mapNodeCopy(playback.activeIndex);
            }
            const litCount = Math.min(gardenPage.nodeSummaries.length, Math.floor(playback.currentHead + 0.0001));
            return mapNodeCopy(litCount);
        }
        return mapNodeCopy(gardenPage.litNodeCount);
    }

    private getShowcasePanelTitle(gardenPage: GardenPageSummary): string {
        const focusNode = this.getShowcaseFocusNode(gardenPage);
        if (this.showcaseViewMode === 'replay') {
            return focusNode ? `\u6b63\u5728\u751f\u957f\u00b7${focusNode.title}` : '\u82b1\u56ed\u6210\u957f\u5b8c\u6210';
        }
        if (this.showcaseViewMode === 'complete') {
            return '\u5b8c\u6210\u540e\u7684\u82b1\u56ed\u6548\u679c';
        }
        return focusNode ? '\u5f53\u524d\u82b1\u56ed\u8fdb\u5ea6' : '\u82b1\u56ed\u5df2\u5168\u90e8\u70b9\u4eae';
    }

    private getShowcaseBadgeLabel(): string {
        if (this.showcaseViewMode === 'replay') {
            return '\u56de\u653e\u4e2d';
        }
        if (this.showcaseViewMode === 'complete') {
            return '\u89c2\u8d4f\u6001';
        }
        return '\u5f53\u524d';
    }

    private getShowcaseStageChipLabel(): string {
        if (this.showcaseViewMode === 'replay') {
            return '\u751f\u957f\u56de\u653e';
        }
        if (this.showcaseViewMode === 'complete') {
            return '\u5b8c\u6574\u89c2\u8d4f';
        }
        return '\u5f53\u524d\u82b1\u56ed';
    }

    private getShowcaseActionLabel(key: ShowcaseActionKey): string {
        if (key === 'complete') {
            return this.showcaseViewMode === 'current' ? '\u770b\u5b8c\u6210' : '\u770b\u5f53\u524d';
        }
        if (key === 'replay') {
            return '\u751f\u957f\u56de\u653e';
        }
        return '\u56de\u82b1\u623f';
    }

    private syncShowcaseReplayState(): void {
        if (!this.runtime || this.runtime.currentPage !== 'showcase' || this.showcaseViewMode !== 'replay') {
            return;
        }
        const playback = this.getShowcasePlaybackState(this.runtime.gardenPage);
        if (Date.now() - this.showcaseReplayStartedAt < playback.duration) {
            return;
        }
        this.showcaseViewMode = this.showcaseReplayTarget === 'complete' ? 'complete' : 'current';
        this.showcaseReplayStartedAt = 0;
    }

    private applyLayout(): void {
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const canvasWidth = canvasTransform?.contentSize.width ?? 720;
        const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
        const scale = Math.min(canvasWidth / 720, canvasHeight / 1280);
        const top = canvasHeight / 2;
        const bottom = -canvasHeight / 2;
        const panelWidth = Math.min(canvasWidth - HOME_UI.shellSideInset * 2 * scale, 648 * scale);
        const prototypeViewportWidth = HOME_UI.prototypeViewportWidth;
        const prototypeViewportHeight = HOME_UI.prototypeViewportHeight;
        const prototypeScale = Math.min(canvasWidth / prototypeViewportWidth, canvasHeight / prototypeViewportHeight);
        const isGardenPage = this.isGardenPageLayout();
        const isShowcasePage = this.isShowcasePageLayout();
        const isInventoryPage = this.isInventoryPageLayout();
        const isCodexPage = this.isCodexPageLayout();
        const isLeaderboardPage = this.isLeaderboardPageLayout();
        const isHomePage = this.runtime?.currentPage === 'home';
        const codexGardenActive = this.runtime?.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden';

        this.currencyRoot && (this.currencyRoot.active = !isGardenPage && !isShowcasePage && !isInventoryPage && !isCodexPage && !isLeaderboardPage);
        this.chapterTabsRoot && (this.chapterTabsRoot.active = !isHomePage && !isShowcasePage && !isInventoryPage && !isLeaderboardPage);
        this.rewardPreviewRoot && (this.rewardPreviewRoot.active = !isShowcasePage);
        this.lockedHintRoot && (this.lockedHintRoot.active = !isGardenPage && !isShowcasePage && !isLeaderboardPage && !codexGardenActive);
        this.primaryActionRoot && (this.primaryActionRoot.active = !isGardenPage && !isCodexPage && !isLeaderboardPage);

        if (isHomePage) {
            const prototypeUnit = prototypeScale;
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeUnit);
            const contentWidth = 357 * prototypeUnit;
            const topY = 18 * prototypeUnit + safeTopOffset;
            const bottomInset = 54 * prototypeUnit;
            const titleBandHeight = 40 * prototypeUnit;
            const resourceBandHeight = 92 * prototypeUnit;
            const titleGap = -5 * prototypeUnit;
            const heroTopGap = 24 * prototypeUnit;
            const heroBottomGap = 2 * prototypeUnit;
            const heroWidth = 322 * prototypeUnit;
            const nextCardWidth = 154 * prototypeUnit;
            const nextCardHeight = 52 * prototypeUnit;
            const taskCardWidth = 96 * prototypeUnit;
            const taskCardHeight = 52 * prototypeUnit;
            const actionGap = 11 * prototypeUnit;
            const ctaWidth = 224 * prototypeUnit;
            const ctaHeight = 48 * prototypeUnit;
            const dotsHeight = 16 * prototypeUnit;
            const footerGap = 8 * prototypeUnit;
            const footerTop = canvasHeight - bottomInset - ctaHeight - footerGap - dotsHeight - footerGap - nextCardHeight;
            const heroTop = topY + titleBandHeight + titleGap + resourceBandHeight + heroTopGap;
            const heroHeight = Math.min(520 * prototypeUnit, footerTop - heroBottomGap - heroTop);
            const headerHeight = titleBandHeight;
            const statsWidth = contentWidth;
            const statsHeight = resourceBandHeight;
            const statsTop = topY + titleBandHeight + titleGap + statsHeight / 2;
            const headerCenterY = top - topY - headerHeight / 2;
            const heroCenterY = top - heroTop - heroHeight / 2;
            const actionCardTop = footerTop;
            const dotsTop = footerTop + nextCardHeight + footerGap;
            const ctaTop = dotsTop + dotsHeight + footerGap;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, headerCenterY, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top - statsTop - statsHeight / 2, statsWidth, statsHeight);
            this.setNodeRect(this.gardenHeroRoot, 0, heroCenterY, heroWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 120 * prototypeUnit, 1, 1);
            this.setNodeRect(this.levelRailRoot, -(taskCardWidth + actionGap) / 2, top - actionCardTop - nextCardHeight / 2, nextCardWidth, nextCardHeight);
            this.setNodeRect(this.rewardPreviewRoot, (nextCardWidth + actionGap) / 2, top - actionCardTop - taskCardHeight / 2, taskCardWidth, taskCardHeight);
            this.setNodeRect(this.lockedHintRoot, 0, top - dotsTop - dotsHeight / 2, 80 * prototypeUnit, dotsHeight);
            this.setNodeRect(this.primaryActionRoot, 0, top - ctaTop - ctaHeight / 2, ctaWidth, ctaHeight);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeHeroLabels(contentWidth, heroHeight, prototypeUnit);
            this.placeSimpleLabel(this.actionLabel, ctaWidth, ctaHeight, { x: 0, y: 0, width: ctaWidth, height: ctaHeight }, 24 * scale, 32 * scale, true, 1, COLORS.text);
            this.applyPageLayerOrder();
            return;
        }

        if (isShowcasePage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const headerHeight = 56 * prototypeScale;
            const pageWidth = (prototypeViewportWidth - 20) * prototypeScale;
            const topY = 18 * prototypeScale + safeTopOffset;
            const artY = topY + 42 * prototypeScale;
            const panelHeight = 140 * prototypeScale;
            const panelGap = 10 * prototypeScale;
            const bottomInset = 18 * prototypeScale;
            const heroMinHeight = 328 * prototypeScale;
            const heroHeight = Math.max(heroMinHeight, canvasHeight - artY - panelHeight - panelGap - bottomInset);
            const headerCenterY = top - topY - headerHeight / 2;
            const heroCenterY = top - artY - heroHeight / 2;
            const panelTop = artY + heroHeight + panelGap;
            const panelCenterY = top - panelTop - panelHeight / 2;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, headerCenterY, pageWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
            this.setNodeRect(this.gardenHeroRoot, 0, heroCenterY, pageWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.rewardPreviewRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.lockedHintRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.levelRailRoot, 0, panelCenterY, (prototypeViewportWidth - 36) * prototypeScale, panelHeight);
            this.setNodeRect(this.primaryActionRoot, 194 * scale, bottom + 109 * scale, 188 * scale, 42 * scale);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

            this.placeHeaderLabels(pageWidth, headerHeight);
            this.placeHeroLabels(pageWidth, heroHeight, prototypeScale);
            this.placeSimpleLabel(
                this.levelRailLabel,
                (prototypeViewportWidth - 36) * prototypeScale,
                panelHeight,
                {
                    x: 16 * prototypeScale,
                    y: 34 * prototypeScale,
                    width: 220 * prototypeScale,
                    height: 24 * prototypeScale,
                },
                17 * prototypeScale,
                22 * prototypeScale,
                true,
                0,
                COLORS.text,
            );
            this.applyPageLayerOrder();
            return;
        }

        if (isInventoryPage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const pageWidth = (prototypeViewportWidth - 20) * prototypeScale;
            const headerHeight = 56 * prototypeScale;
            const rowHeight = 108 * prototypeScale;
            const panelGap = 10 * prototypeScale;
            const actionHeight = 44 * prototypeScale;
            const bottomInset = 18 * prototypeScale;
            const topY = 18 * prototypeScale + safeTopOffset;
            const heroTop = topY + headerHeight + panelGap;
            const availableHeroHeight = canvasHeight - heroTop - rowHeight * 3 - panelGap * 4 - actionHeight - bottomInset;
            const heroHeight = Math.max(252 * prototypeScale, Math.min(360 * prototypeScale, availableHeroHeight));
            const headerCenterY = top - topY - headerHeight / 2;
            const heroCenterY = top - heroTop - heroHeight / 2;
            const row1Top = heroTop + heroHeight + panelGap;
            const row2Top = row1Top + rowHeight + panelGap;
            const row3Top = row2Top + rowHeight + panelGap;
            const actionTop = row3Top + rowHeight + panelGap;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, headerCenterY, pageWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
            this.setNodeRect(this.gardenHeroRoot, 0, heroCenterY, pageWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.levelRailRoot, 0, top - row1Top - rowHeight / 2, pageWidth, rowHeight);
            this.setNodeRect(this.rewardPreviewRoot, 0, top - row2Top - rowHeight / 2, pageWidth, rowHeight);
            this.setNodeRect(this.lockedHintRoot, 0, top - row3Top - rowHeight / 2, pageWidth, rowHeight);
            this.setNodeRect(this.primaryActionRoot, 0, top - actionTop - actionHeight / 2, pageWidth, actionHeight);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

            this.placeHeaderLabels(pageWidth, headerHeight);
            this.placeHeroLabels(pageWidth, heroHeight, prototypeScale);
            this.placeSimpleLabel(this.levelRailLabel, pageWidth, rowHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.rewardLabel, pageWidth, rowHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.lockedHintLabel, pageWidth, rowHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.actionLabel, pageWidth, actionHeight, { x: 0, y: 0, width: pageWidth, height: actionHeight }, 16 * prototypeScale, 20 * prototypeScale, true, 1, COLORS.text);
            this.applyPageLayerOrder();
            return;
        }

        if (isCodexPage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const contentWidth = (prototypeViewportWidth - HOME_UI.shellSideInset * 2) * prototypeScale;
            const headerHeight = 56 * prototypeScale;
            const summaryHeight = 108 * prototypeScale;
            const tabHeight = 38 * prototypeScale;
            const gap = HOME_UI.sectionGap * prototypeScale;
            const headerTop = HOME_UI.shellTopInset * prototypeScale + safeTopOffset;
            const summaryTop = headerTop + 50 * prototypeScale;
            const tabTop = summaryTop + summaryHeight + gap;
            const contentTop = tabTop + tabHeight + gap;
            const bottomInset = HOME_UI.shellBottomInset * prototypeScale;
            const heroHeight = codexGardenActive ? 326 * prototypeScale : 136 * prototypeScale;
            const supportHeight = 82 * prototypeScale;
            const levelHeight = codexGardenActive
                ? 124 * prototypeScale
                : Math.max(92 * prototypeScale, canvasHeight - contentTop - heroHeight - gap - supportHeight - bottomInset);
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, top - headerTop - headerHeight / 2, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
            this.setNodeRect(this.gardenHeroRoot, 0, top - summaryTop - summaryHeight / 2, contentWidth, summaryHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, top - tabTop - tabHeight / 2, contentWidth, tabHeight);
            this.setNodeRect(this.rewardPreviewRoot, 0, top - contentTop - heroHeight / 2, contentWidth, heroHeight);
            this.setNodeRect(this.lockedHintRoot, 0, top - (contentTop + heroHeight + gap) - supportHeight / 2, contentWidth, supportHeight);
            this.setNodeRect(this.levelRailRoot, 0, top - (contentTop + heroHeight + gap + supportHeight + gap) - levelHeight / 2, contentWidth, levelHeight);
            const codexCtaHeight = 42 * prototypeScale;
            const codexCtaBottom = HOME_UI.shellBottomInset * prototypeScale;
            this.setNodeRect(this.primaryActionRoot, 0, bottom + codexCtaBottom + codexCtaHeight / 2, contentWidth, codexCtaHeight);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);
            this.lockedHintRoot && (this.lockedHintRoot.active = true);
            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeHeroLabels(contentWidth, summaryHeight, prototypeScale);
            this.placeSimpleLabel(this.levelRailLabel, contentWidth, levelHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.rewardLabel, contentWidth, heroHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.lockedHintLabel, contentWidth, supportHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.applyPageLayerOrder();
            return;
        }

        if (isLeaderboardPage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const contentWidth = (prototypeViewportWidth - HOME_UI.shellSideInset * 2) * prototypeScale;
            const headerHeight = 56 * prototypeScale;
            const summaryHeight = 118 * prototypeScale;
            const gap = HOME_UI.sectionGap * prototypeScale;
            const headerTop = HOME_UI.shellTopInset * prototypeScale + safeTopOffset;
            const summaryTop = headerTop + 66 * prototypeScale;
            const panelTop = summaryTop + summaryHeight + gap;
            const ctaHeight = HOME_UI.primaryCtaHeight * prototypeScale;
            const ctaBottom = HOME_UI.shellBottomInset * prototypeScale;
            const bottomInset = ctaBottom + ctaHeight + gap;
            const panelHeight = Math.max(240 * prototypeScale, canvasHeight - panelTop - bottomInset);
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, top - headerTop - headerHeight / 2, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
            this.setNodeRect(this.gardenHeroRoot, 0, top - summaryTop - summaryHeight / 2, contentWidth, summaryHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.levelRailRoot, 0, top - panelTop - panelHeight / 2, contentWidth, panelHeight);
            this.setNodeRect(this.rewardPreviewRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.lockedHintRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.primaryActionRoot, 0, bottom + ctaBottom + ctaHeight / 2, contentWidth, ctaHeight);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeHeroLabels(contentWidth, summaryHeight, prototypeScale);
            this.placeSimpleLabel(this.levelRailLabel, contentWidth, panelHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.actionLabel, contentWidth, ctaHeight, { x: 0, y: 0, width: contentWidth, height: ctaHeight }, 18 * prototypeScale, 24 * prototypeScale, true, 1, COLORS.text);
            this.applyPageLayerOrder();
            return;
        }

        if (isGardenPage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const contentWidth = (prototypeViewportWidth - HOME_UI.shellSideInset * 2) * prototypeScale;
            const headerHeight = 72 * prototypeScale;
            const bottomInset = HOME_UI.shellBottomInset * prototypeScale + 6 * prototypeScale;
            const headerTop = HOME_UI.shellTopInset * prototypeScale + safeTopOffset;
            const heroTop = headerTop + headerHeight + 4 * prototypeScale;
            const availableHeight = Math.max(430 * prototypeScale, canvasHeight - heroTop - bottomInset);
            const sectionGap = Math.min(7 * prototypeScale, availableHeight * 0.01);
            const themesHeight = 74 * prototypeScale;
            const supportHeight = 82 * prototypeScale;
            const progressHeight = 82 * prototypeScale;
            const rowHeight = Math.max(supportHeight, progressHeight);
            const rowTop = canvasHeight - bottomInset - rowHeight;
            const tabsTop = rowTop - sectionGap - themesHeight;
            const heroHeight = Math.max(458 * prototypeScale, tabsTop - sectionGap - heroTop);
            const headerCenterY = top - headerTop - headerHeight / 2;
            const heroCenterY = top - heroTop - heroHeight / 2;
            const tabsCenterY = top - tabsTop - themesHeight / 2;
            const supportGap = 8 * prototypeScale;
            const supportWidth = contentWidth * 0.68;
            const progressWidth = contentWidth - supportWidth - supportGap;
            const supportCenterY = top - rowTop - supportHeight / 2;
            const progressCenterY = top - rowTop - progressHeight / 2;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, headerCenterY, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
            this.setNodeRect(this.gardenHeroRoot, 0, heroCenterY, contentWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, tabsCenterY, contentWidth, themesHeight);
            this.setNodeRect(this.rewardPreviewRoot, -(progressWidth + supportGap) / 2, supportCenterY, supportWidth, supportHeight);
            this.setNodeRect(this.lockedHintRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.levelRailRoot, supportWidth / 2 + supportGap / 2, progressCenterY, progressWidth, progressHeight);
            this.setNodeRect(this.primaryActionRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeHeroLabels(contentWidth, heroHeight, prototypeScale);
            this.placeSimpleLabel(
                this.levelRailLabel,
                contentWidth,
                progressHeight,
                { x: 18 * prototypeScale, y: 36 * prototypeScale, width: 132 * prototypeScale, height: 22 * prototypeScale },
                17 * prototypeScale,
                22 * prototypeScale,
                true,
                0,
                COLORS.text,
            );
            this.placeSimpleLabel(
                this.rewardLabel,
                contentWidth,
                supportHeight,
                { x: 0, y: 0, width: 0, height: 0 },
                12 * prototypeScale,
                18 * prototypeScale,
                true,
                0,
                COLORS.text,
            );
            this.applyPageLayerOrder();
            return;
        }

        this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
        this.setNodeRect(this.headerRoot, 0, top - 86 * scale, panelWidth, 96 * scale);
        this.setNodeRect(this.currencyRoot, 0, top - 182 * scale, panelWidth, 82 * scale);
        this.setNodeRect(this.gardenHeroRoot, 0, top - 398 * scale, panelWidth, 304 * scale);
        this.setNodeRect(this.chapterTabsRoot, 0, top - (isGardenPage ? 672 : 592) * scale, panelWidth, (isGardenPage ? 80 : 62) * scale);
        this.setNodeRect(this.levelRailRoot, 0, isGardenPage ? top - 972 * scale : bottom + 354 * scale, panelWidth, (isGardenPage ? 84 : 122) * scale);
        this.setNodeRect(this.rewardPreviewRoot, 0, isGardenPage ? top - 768 * scale : bottom + 228 * scale, panelWidth, 92 * scale);
        this.setNodeRect(this.lockedHintRoot, 0, isGardenPage ? top - 872 * scale : bottom + 136 * scale, panelWidth, (isGardenPage ? 96 : 82) * scale);
        this.setNodeRect(this.primaryActionRoot, 0, isGardenPage ? bottom - 220 * scale : bottom + 34 * scale, panelWidth, isGardenPage ? 1 : 84 * scale);
        this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

        this.lockedHintRoot && (this.lockedHintRoot.active = true);
        this.primaryActionRoot && (this.primaryActionRoot.active = !isGardenPage && !isCodexPage && !isLeaderboardPage);

        this.placeHeaderLabels(panelWidth, 96 * scale);
        this.placeHeroLabels(panelWidth, (isGardenPage ? 376 : 304) * scale, scale);
        this.placeSimpleLabel(
            this.levelRailLabel,
            panelWidth,
            (isGardenPage ? 84 : 122) * scale,
            isGardenPage
                ? { x: 20 * scale, y: 14 * scale, width: panelWidth - 184 * scale, height: 56 * scale }
                : { x: 22 * scale, y: 18 * scale, width: panelWidth - 44 * scale, height: 84 * scale },
            isGardenPage ? 15 * scale : 19 * scale,
            isGardenPage ? 22 * scale : 28 * scale,
            true,
            0,
            COLORS.text,
        );
        this.placeSimpleLabel(
            this.rewardLabel,
            panelWidth,
            (isGardenPage ? 96 : 92) * scale,
            isGardenPage
                ? { x: 22 * scale, y: 18 * scale, width: panelWidth - 44 * scale, height: 60 * scale }
                : { x: 24 * scale, y: 18 * scale, width: panelWidth - 48 * scale, height: 56 * scale },
            isGardenPage ? 14 * scale : 17 * scale,
            isGardenPage ? 20 * scale : 26 * scale,
            true,
            0,
            COLORS.text,
        );
        this.placeSimpleLabel(
            this.lockedHintLabel,
            panelWidth,
            (isGardenPage ? 96 : 82) * scale,
            isGardenPage
                ? { x: 22 * scale, y: 18 * scale, width: panelWidth - 44 * scale, height: 60 * scale }
                : { x: 24 * scale, y: 16 * scale, width: panelWidth - 48 * scale, height: 50 * scale },
            isGardenPage ? 14 * scale : 15 * scale,
            isGardenPage ? 20 * scale : 24 * scale,
            true,
            0,
            COLORS.subText,
        );
        this.placeSimpleLabel(this.actionLabel, panelWidth, 84 * scale, { x: 0, y: 0, width: panelWidth, height: 84 * scale }, 24 * scale, 32 * scale, true, 1, COLORS.text);
        this.placeSimpleLabel(this.statusLabel, canvasWidth, canvasHeight, { x: canvasWidth * 0.18, y: canvasHeight * 0.29, width: canvasWidth * 0.64, height: canvasHeight * 0.32 }, 22 * scale, 32 * scale, true, 1, COLORS.text);
        this.applyPageLayerOrder();
    }

    private applyPageLayerOrder(): void {
        const nodes = [
            this.bgRoot,
            this.gardenHeroRoot,
            this.chapterTabsRoot,
            this.rewardPreviewRoot,
            this.levelRailRoot,
            this.primaryActionRoot,
            this.currencyRoot,
            this.headerRoot,
            this.lockedHintRoot,
            this.overlayRoot,
        ];
        nodes.forEach((node, index) => {
            if (node?.parent) {
                node.setSiblingIndex(index);
            }
        });
    }

    private renderLabels(): void {
        if (!this.runtime) {
            return;
        }

        this.titleLabel && (this.titleLabel.string = this.runtime.titleText);
        this.subTitleLabel && (this.subTitleLabel.string = this.runtime.subTitleText);
        if (this.backdropLabel) {
            this.backdropLabel.string = '';
            this.backdropLabel.node.active = false;
        }
        this.gardenNameLabel && (this.gardenNameLabel.string = this.runtime.heroTitleText);
        this.gardenDescLabel && (this.gardenDescLabel.string = this.runtime.heroDesc);
        this.gardenProgressLabel && (this.gardenProgressLabel.string = this.runtime.heroProgressText);
        if (this.currencyLabel) {
            this.currencyLabel.string = '';
            this.currencyLabel.node.active = false;
        }
        if (this.tabsLabel) {
            this.tabsLabel.string = '';
            this.tabsLabel.node.active = false;
        }
        this.levelRailLabel && (this.levelRailLabel.string = this.runtime.levelRailText);
        this.rewardLabel && (this.rewardLabel.string = this.runtime.rewardPreviewText);
        this.lockedHintLabel && (this.lockedHintLabel.string = this.runtime.hintText);
        this.actionLabel && (this.actionLabel.string = this.runtime.ctaText);
        this.statusLabel && (this.statusLabel.string = this.overlayText);
        if (this.runtime.currentPage === 'home') {
            this.subTitleLabel && (this.subTitleLabel.node.active = false);
            this.titleLabel && (this.titleLabel.node.active = true);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = true);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = true);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = true);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = true);
        } else if (this.runtime.currentPage === 'garden') {
            this.subTitleLabel && (this.subTitleLabel.node.active = false);
            this.titleLabel && (this.titleLabel.node.active = true);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = true);
            if (this.gardenDescLabel) {
                this.gardenDescLabel.string = '';
                this.gardenDescLabel.node.active = false;
            }
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.string = this.buildGardenMainProgressText());
            this.rewardLabel && (this.rewardLabel.node.active = false);
            if (this.lockedHintLabel) {
                this.lockedHintLabel.string = this.runtime.hintText;
                this.lockedHintLabel.node.active = false;
            }
            if (this.actionLabel) {
                this.actionLabel.string = '';
                this.actionLabel.node.active = false;
            }
        } else if (this.runtime.currentPage === 'showcase') {
            this.subTitleLabel && (this.subTitleLabel.node.active = false);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.string = this.getShowcasePanelTitle(this.runtime.gardenPage));
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = false);
        } else if (this.runtime.currentPage === 'inventory') {
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
        } else if (this.runtime.currentPage === 'codex') {
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = false);
        } else if (this.runtime.currentPage === 'leaderboard') {
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = true);
        } else if (this.isCodexGardenLayout()) {
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
        } else {
            this.lockedHintLabel && (this.lockedHintLabel.node.active = true);
            this.actionLabel && (this.actionLabel.node.active = true);
        }
        if (this.levelRailLabel) {
            const compact =
                this.runtime.currentPage === 'leaderboard' ||
                this.runtime.currentPage === 'codex' ||
                this.runtime.currentPage === 'inventory';
            this.levelRailLabel.fontSize = compact ? 13 : 19;
            this.levelRailLabel.lineHeight = compact ? 18 : 28;
            if (this.runtime.currentPage === 'garden') {
                this.levelRailLabel.fontSize = 15;
                this.levelRailLabel.lineHeight = 22;
            } else if (this.runtime.currentPage === 'showcase') {
                this.levelRailLabel.fontSize = 17;
                this.levelRailLabel.lineHeight = 22;
            }
        }
        if (this.rewardLabel) {
            const compact =
                this.runtime.currentPage === 'codex' ||
                this.runtime.currentPage === 'leaderboard' ||
                this.runtime.currentPage === 'inventory';
            this.rewardLabel.fontSize = compact ? 14 : 17;
            this.rewardLabel.lineHeight = compact ? 20 : 26;
            if (this.runtime.currentPage === 'garden') {
                this.rewardLabel.fontSize = 14;
                this.rewardLabel.lineHeight = 20;
            }
        }
        if (this.lockedHintLabel) {
            const compact =
                this.runtime.currentPage === 'codex' ||
                this.runtime.currentPage === 'leaderboard' ||
                this.runtime.currentPage === 'inventory';
            this.lockedHintLabel.fontSize = compact ? 13 : 15;
            this.lockedHintLabel.lineHeight = compact ? 18 : 24;
            if (this.runtime.currentPage === 'garden') {
                this.lockedHintLabel.fontSize = 14;
                this.lockedHintLabel.lineHeight = 20;
            }
        }
        this.renderStatLabels();
        this.renderHeaderActionLabels();
        this.renderGardenHeroActionLabels();
        this.renderTabLabels();
        this.renderGardenThemeLabels();
        this.renderCodexTabLabels();
        this.renderCodexGardenLabels();
        this.renderHomeCardLabels();
        this.renderGardenSupportLabels();
        this.renderShowcaseActionLabels();
        this.renderInventoryLabels();
        this.renderCodexPageLabels();
        this.renderLeaderboardLabels();
    }

    private renderHomeCardLabels(): void {
        const isHomePage = !!this.runtime && this.runtime.currentPage === 'home';
        const names: Array<{ parent: Node | null; name: string }> = [
            { parent: this.levelRailRoot, name: 'HomeNextCardTitle' },
            { parent: this.levelRailRoot, name: 'HomeNextCardAction' },
            { parent: this.rewardPreviewRoot, name: 'HomeTaskCardTitle' },
            { parent: this.rewardPreviewRoot, name: 'HomeTaskCardProgress' },
            { parent: this.rewardPreviewRoot, name: 'HomeTaskCardStatus' },
        ];
        names.forEach(({ parent, name }) => {
            const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
            if (existing) {
                existing.node.active = isHomePage;
            }
        });
        if (!isHomePage || !this.runtime || !this.levelRailRoot || !this.rewardPreviewRoot) {
            return;
        }

        const levelSize = this.getNodeSize(this.levelRailRoot);
        const levelUnit = levelSize.width / 154;
        const nextTitle = this.ensureRuntimeLabel(this.levelRailRoot, 'HomeNextCardTitle');
        this.placeSimpleLabel(
            nextTitle,
            levelSize.width,
            levelSize.height,
            { x: 18 * levelUnit, y: 16 * levelUnit, width: 88 * levelUnit, height: 20 * levelUnit },
            14 * levelUnit,
            18 * levelUnit,
            true,
            0,
            new Color(113, 85, 42, 255),
        );
        nextTitle.string = '\u53bb\u82b1\u623f';
        const nextAction = this.ensureRuntimeLabel(this.levelRailRoot, 'HomeNextCardAction');
        nextAction.node.active = false;
        nextAction.string = '';

        const taskSize = this.getNodeSize(this.rewardPreviewRoot);
        const taskUnit = taskSize.width / 96;
        const claimable = this.runtime.dailyTask.claimableReward.count > 0;
        const taskTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'HomeTaskCardTitle');
        this.placeSimpleLabel(
            taskTitle,
            taskSize.width,
            taskSize.height,
            { x: 14 * taskUnit, y: 16 * taskUnit, width: 34 * taskUnit, height: 18 * taskUnit },
            12 * taskUnit,
            16 * taskUnit,
            true,
            0,
            COLORS.text,
        );
        taskTitle.string = '\u4efb\u52a1';
        const taskProgress = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'HomeTaskCardProgress');
        this.placeSimpleLabel(
            taskProgress,
            taskSize.width,
            taskSize.height,
            { x: taskSize.width - 28 * taskUnit, y: 13 * taskUnit, width: 14 * taskUnit, height: 22 * taskUnit },
            18 * taskUnit,
            18 * taskUnit,
            true,
            1,
            claimable ? new Color(236, 176, 46, 255) : new Color(158, 203, 127, 255),
        );
        taskProgress.string = claimable ? '\u25cf' : '\u2022';
        const taskStatus = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'HomeTaskCardStatus');
        taskStatus.node.active = false;
        taskStatus.string = '';
    }

    private renderDecorations(): void {
        if (!this.isComponentAlive() || !this.runtime) {
            return;
        }

        this.hideAllFlowerSprites();
        this.drawBackdrop();
        this.drawHeaderCard();
        this.drawStatsCard();
        this.drawHeroCard();
        this.drawTabsCard();
        this.drawLevelRailCard();
        this.drawRewardCard();
        this.drawHintCard();
        this.drawPrimaryActionCard();
        this.drawOverlay();
        this.drawGardenSunReleaseFx();
    }

    private drawBackdrop(): void {
        if (!this.bgRoot) {
            return;
        }
        const transform = this.bgRoot.getComponent(UITransform) ?? this.bgRoot.addComponent(UITransform);
        const graphics = this.bgRoot.getComponent(Graphics) ?? this.bgRoot.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = COLORS.bg;
        graphics.rect(-transform.contentSize.width / 2, -transform.contentSize.height / 2, transform.contentSize.width, transform.contentSize.height);
        graphics.fill();
    }

    private drawHeaderCard(): void {
        if (!this.headerRoot || !this.runtime) {
            return;
        }
        const graphics = this.headerRoot.getComponent(Graphics) ?? this.headerRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.headerRoot);
        graphics.clear();

        if (this.runtime.currentPage === 'home') {
            const unit = size.width / 357;
            const systemSize = 32 * unit;
            const systemX = -size.width / 2 + 2 * unit;
            const systemY = size.height / 2 - 18 * unit - systemSize;
            this.fillRoundRect(
                graphics,
                systemX,
                systemY,
                systemSize,
                systemSize,
                systemSize / 2,
                new Color(255, 255, 255, 228),
                new Color(231, 219, 203, 210),
            );
            this.drawHomeSettingsIcon(graphics, systemX + systemSize / 2, systemY + systemSize / 2, unit);
            this.headerActionRects = [
                {
                    key: 'system',
                    rect: {
                        x: systemX + size.width / 2,
                        y: size.height / 2 - systemY - systemSize,
                        width: systemSize,
                        height: systemSize,
                    },
                },
            ];
            this.homeResourceActionRects.forEach((action) => {
                this.headerActionRects.push(action);
            });
            return;
        }

        if (
            this.runtime.currentPage === 'garden' ||
            this.runtime.currentPage === 'showcase' ||
            this.runtime.currentPage === 'inventory' ||
            this.runtime.currentPage === 'codex' ||
            this.runtime.currentPage === 'leaderboard'
        ) {
            const headerScale =
                this.runtime.currentPage === 'showcase'
                    ? Math.min(size.width / 373, size.height / 58)
                    : this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard'
                      ? Math.min(size.width / 357, size.height / 56)
                    : this.runtime.currentPage === 'garden'
                      ? Math.min(size.width / 357, size.height / 108)
                      : Math.min(size.width / 648, size.height / 96);
            const leftKey: HeaderActionKey = this.runtime.currentPage === 'garden' || this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 'home' : 'back';
            const leftRect = {
                x: this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 0 : 6 * headerScale,
                y: this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 0 : 18 * headerScale,
                width: this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 46 * headerScale : 56 * headerScale,
                height: this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 46 * headerScale : 56 * headerScale,
            };
            const systemRect = {
                x: size.width - 124 * headerScale,
                y: this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 6 * headerScale : 18 * headerScale,
                width: 110 * headerScale,
                height: 34 * headerScale,
            };
            if (this.runtime.currentPage === 'showcase') {
                const titleWidth = 220 * headerScale;
                const titleX = (size.width - titleWidth) / 2;
                this.fillRoundRect(
                    graphics,
                    titleX - size.width / 2,
                    size.height / 2 - 2 * headerScale - 30 * headerScale,
                    titleWidth,
                    30 * headerScale,
                    15 * headerScale,
                    HOME_UI.softGhost,
                    new Color(233, 222, 206, 180),
                );
                this.headerActionRects = [];
                return;
            }
            const isCollectionHeader = this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard';
            const pillWidth = isCollectionHeader ? 116 * headerScale : this.runtime.currentPage === 'garden' ? 110 * headerScale : this.runtime.currentPage === 'inventory' ? 92 * headerScale : 0;
            if (pillWidth > 0) {
                this.fillRoundRect(
                    graphics,
                    -pillWidth / 2,
                    size.height / 2 - (isCollectionHeader ? 30 : 52) * headerScale,
                    pillWidth,
                    22 * headerScale,
                    11 * headerScale,
                    isCollectionHeader ? HOME_UI.blushChip : new Color(242, 236, 226, 228),
                    new Color(223, 212, 194, 188),
                );
            }
            this.fillRoundRect(
                graphics,
                -size.width / 2 + leftRect.x,
                size.height / 2 - leftRect.y - leftRect.height,
                leftRect.width,
                leftRect.height,
                28 * headerScale,
                COLORS.card,
                COLORS.border,
            );
            this.fillRoundRect(
                graphics,
                -size.width / 2 + systemRect.x,
                size.height / 2 - systemRect.y - systemRect.height,
                systemRect.width,
                systemRect.height,
                17 * headerScale,
                new Color(244, 240, 233, 255),
                new Color(227, 216, 198, 218),
            );
            const bubbleX = -size.width / 2 + systemRect.x;
            const bubbleY = size.height / 2 - systemRect.y - systemRect.height;
            graphics.fillColor = new Color(255, 255, 255, 210);
            graphics.circle(bubbleX + 24 * headerScale, bubbleY + 17 * headerScale, 3 * headerScale);
            graphics.circle(bubbleX + 36 * headerScale, bubbleY + 17 * headerScale, 3 * headerScale);
            graphics.circle(bubbleX + 48 * headerScale, bubbleY + 17 * headerScale, 3 * headerScale);
            graphics.fill();
            graphics.strokeColor = new Color(255, 255, 255, 220);
            graphics.lineWidth = Math.max(1.2, 2 * headerScale);
            graphics.circle(bubbleX + 86 * headerScale, bubbleY + 17 * headerScale, 10 * headerScale);
            graphics.stroke();
            this.drawHeaderCircleGlyph(
                graphics,
                leftKey,
                -size.width / 2 + leftRect.x + leftRect.width / 2,
                size.height / 2 - leftRect.y - leftRect.height / 2,
                headerScale,
            );

            this.headerActionRects = [
                { key: leftKey, rect: leftRect },
                { key: 'system', rect: systemRect },
            ];
            return;
        }
        this.fillRoundRect(graphics, -78, size.height / 2 - 40, 156, 30, 15, new Color(255, 250, 242, 214), COLORS.border);

        const actionWidth = 76;
        const actionHeight = 26;
        const gap = 8;
        const startX = size.width / 2 - 26 - actionWidth * 2 - gap;
        const y = size.height / 2 - 38;
        const actions: Array<{ key: HeaderActionKey; label: string; fill: Color; stroke: Color }> = [
            {
                key: 'codex',
                label: '\u56fe\u9274',
                fill: new Color(255, 247, 241, 255),
                stroke: COLORS.border,
            },
            {
                key: 'leaderboard',
                label: '\u6392\u884c\u699c',
                fill: new Color(247, 243, 234, 255),
                stroke: COLORS.border,
            },
        ];

        this.headerActionRects = [];
        actions.forEach((action, index) => {
            const x = startX + index * (actionWidth + gap);
            this.fillRoundRect(graphics, x, y, actionWidth, actionHeight, 13, action.fill, action.stroke);
            this.headerActionRects.push({
                key: action.key,
                rect: {
                    x: x + size.width / 2,
                    y: size.height / 2 - y,
                    width: actionWidth,
                    height: actionHeight,
                },
            });
        });
    }

    private drawStatsCard(): void {
        if (!this.currencyRoot || !this.runtime) {
            return;
        }

        const graphics = this.currencyRoot.getComponent(Graphics) ?? this.currencyRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.currencyRoot);
        graphics.clear();

        if (this.runtime.currentPage === 'home') {
            const unit = size.width / 357;
            const sideInset = 16 * unit;
            const gap = 8 * unit;
            const pillHeight = 24 * unit;
            const staminaWidth = 84 * unit;
            const pillWidth = (size.width - sideInset * 2 - gap * 3 - staminaWidth) / 3;
            const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
            let cursor = -size.width / 2 + sideInset;
            const pillsCenterY = size.height / 2 - 4 * unit - pillHeight / 2;
            const shortcutWidth = 112 * unit;
            const shortcutHeight = 34 * unit;
            const shortcutTop = 38 * unit;
            const shortcutGap = 16 * unit;
            const shortcutStartX = -(shortcutWidth * 2 + shortcutGap) / 2;
            const shortcutY = size.height / 2 - shortcutTop - shortcutHeight;

            widths.forEach((width, index) => {
                this.fillRoundRect(
                    graphics,
                    cursor,
                    pillsCenterY - pillHeight / 2,
                    width,
                    pillHeight,
                    pillHeight / 2,
                    new Color(255, 255, 255, 235),
                    new Color(225, 219, 207, 230),
                );
                const centerX = cursor + 13 * unit;
                this.drawHomeStatIcon(graphics, index, centerX, pillsCenterY, unit);
                cursor += width + gap;
            });
            this.homeResourceActionRects = [];
            [
                { key: 'codex' as HeaderActionKey, x: shortcutStartX },
                { key: 'leaderboard' as HeaderActionKey, x: shortcutStartX + shortcutWidth + shortcutGap },
            ].forEach((action) => {
                const fill = action.key === 'codex' ? new Color(255, 246, 232, 236) : new Color(246, 249, 239, 236);
                const stroke = action.key === 'codex' ? new Color(232, 210, 178, 226) : new Color(208, 223, 198, 226);
                this.fillRoundRect(
                    graphics,
                    action.x,
                    shortcutY,
                    shortcutWidth,
                    shortcutHeight,
                    16 * unit,
                    fill,
                    stroke,
                );
                this.drawHomeHeaderShortcutIcon(
                    graphics,
                    action.key === 'codex' ? 'codex' : 'leaderboard',
                    action.x + 22 * unit,
                    shortcutY + shortcutHeight / 2,
                    unit * 1.06,
                );
                this.homeResourceActionRects.push({
                    key: action.key,
                    rect: {
                        x: action.x + size.width / 2,
                        y: shortcutTop,
                        width: shortcutWidth,
                        height: shortcutHeight,
                    },
                });
            });
            const systemAction = this.headerActionRects.find((action) => action.key === 'system') ?? null;
            this.headerActionRects = systemAction ? [systemAction, ...this.homeResourceActionRects] : [...this.homeResourceActionRects];
            return;
        }

        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30, COLORS.card, COLORS.border);

        const gap = 10;
        const pillHeight = size.height - 20;
        const staminaWidth = (size.width - 44 - gap * 3) * 0.29;
        const pillWidth = (size.width - 44 - staminaWidth - gap * 3) / 3;
        const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
        const fills = [COLORS.warning, HOME_UI.blushChip, HOME_UI.warmChip, HOME_UI.mintChip];
        let cursor = -size.width / 2 + 22;

        widths.forEach((width, index) => {
            this.fillRoundRect(graphics, cursor, -pillHeight / 2, width, pillHeight, pillHeight / 2, fills[index], COLORS.border);
            const centerX = cursor + 18;
            const centerY = 0;
            this.drawStatIcon(graphics, index, centerX, centerY);
            cursor += width + gap;
        });
    }

    private drawHeroCard(): void {
        if (!this.gardenHeroRoot || !this.runtime) {
            return;
        }

        const graphics = this.gardenHeroRoot.getComponent(Graphics) ?? this.gardenHeroRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.gardenHeroRoot);
        graphics.clear();
        if (this.runtime.currentPage !== 'garden') {
            this.hideGardenElementThumbnails();
        }
        this.codexTabRects = [];
        this.gardenHeroActionRects = [];
        this.gardenHeroActionLabelRects = [];
        this.homeResourceActionRects = [];
        this.homeHeroShortcutRects = [];
        this.codexGardenHeroActionRects = [];
        this.showcaseActionRects = [];
        this.gardenArtworkSlotRects = [];
        this.gardenSunBottleRect = null;
        this.inventoryClearRect = null;

        if (this.runtime.currentPage === 'home') {
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30, new Color(252, 247, 240, 255), new Color(236, 228, 213, 255));
            this.fillRoundRect(
                graphics,
                -size.width / 2 + 6 * (size.width / 281),
                -size.height / 2 + 6 * (size.width / 281),
                size.width - 12 * (size.width / 281),
                size.height - 12 * (size.width / 281),
                26,
                new Color(255, 250, 244, 182),
                new Color(246, 239, 226, 210),
            );
            this.drawGardenHeroScene(graphics, size, COLORS.cardSoft);
            const unit = size.width / 309;
            this.fillRoundRect(
                graphics,
                -size.width / 2 + 10 * unit,
                size.height / 2 - 10 * unit - 22 * unit,
                82 * unit,
                22 * unit,
                11 * unit,
                new Color(255, 255, 255, 184),
                new Color(0, 0, 0, 0),
            );
            this.fillRoundRect(
                graphics,
                size.width / 2 - 66 * unit,
                size.height / 2 - 10 * unit - 22 * unit,
                56 * unit,
                22 * unit,
                11 * unit,
                new Color(255, 255, 255, 184),
                new Color(0, 0, 0, 0),
            );
            this.fillRoundRect(
                graphics,
                -size.width / 2 + 14 * unit,
                -size.height / 2 + 16 * unit,
                108 * unit,
                26 * unit,
                13 * unit,
                new Color(255, 255, 255, 198),
                new Color(0, 0, 0, 0),
            );
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        if (this.runtime.currentPage === 'garden') {
            const layout = this.getGardenHeroPrototypeLayout(size);
            const { unit, replayY, bottleX, bottleY, bottleWidth, bottleHeight } = layout;
            const smallButton = this.getGardenSmallButtonSpec(size.width);
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 32, COLORS.card, COLORS.border);
            const topButtonWidth = 62 * unit;
            const topButtonHeight = smallButton.height;
            const topButtonX = size.width / 2 - 18 * unit - topButtonWidth;
            this.fillRoundRect(
                graphics,
                topButtonX,
                replayY + 2 * unit,
                topButtonWidth,
                topButtonHeight,
                smallButton.radius,
                new Color(181, 140, 84, 24),
                new Color(0, 0, 0, 0),
            );
            this.drawSecondaryActionButton(
                graphics,
                topButtonX,
                replayY,
                topButtonWidth,
                topButtonHeight,
                smallButton.radius,
                new Color(255, 250, 243, 255),
                new Color(232, 203, 150, 228),
                true,
            );
            this.fillRoundRect(
                graphics,
                topButtonX + 3 * unit,
                replayY + 3 * unit,
                topButtonWidth - 6 * unit,
                topButtonHeight * 0.38,
                Math.max(8 * unit, smallButton.radius - 3 * unit),
                new Color(255, 255, 255, 74),
                new Color(0, 0, 0, 0),
            );
            this.gardenHeroActionRects = [
                {
                    key: 'replay',
                    rect: {
                        x: topButtonX + size.width / 2,
                        y: size.height / 2 - replayY - topButtonHeight,
                        width: topButtonWidth,
                        height: topButtonHeight,
                    },
                },
            ];
            this.gardenHeroActionLabelRects = [
                {
                    x: topButtonX + size.width / 2,
                    y: size.height / 2 - replayY - topButtonHeight + 5 * (size.width / 357),
                    width: topButtonWidth,
                    height: 15 * (size.width / 357),
                },
            ];
            this.drawGardenHeroScene(graphics, size, COLORS.accentGreen);
            this.drawGardenPrototypeElementStrip(graphics, layout);
            this.drawGardenPrototypeSunshineBottle(graphics, layout);
            this.drawGardenPrototypeProgressBar(graphics, layout);
            this.gardenSunBottleRect = {
                x: bottleX + size.width / 2,
                // Hit rects use top-left coordinates in the node space.
                // Keep the sunshine bottle aligned with its rendered card so tapping the bottle
                // triggers "release sunshine to light the next node" instead of falling through
                // to the garden artwork's default showcase navigation.
                y: size.height / 2 - bottleY - bottleHeight,
                width: bottleWidth,
                height: bottleHeight,
            };
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        if (this.runtime.currentPage === 'inventory') {
            const unit = size.width / 373;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 32 * unit, COLORS.card, COLORS.border);
            this.drawGardenHeroScene(graphics, size, COLORS.accentBlue);
            this.fillRoundRect(
                graphics,
                -size.width / 2 + 14 * unit,
                size.height / 2 - 14 * unit - 22 * unit,
                68 * unit,
                22 * unit,
                11 * unit,
                new Color(255, 255, 255, 228),
                new Color(237, 226, 204, 218),
            );
            this.fillRoundRect(
                graphics,
                -size.width / 2 + 14 * unit,
                size.height / 2 - 42 * unit - 44 * unit,
                174 * unit,
                44 * unit,
                16 * unit,
                new Color(255, 255, 255, 220),
                new Color(237, 226, 204, 188),
            );
            if (this.runtime.inventory?.currentFlowerId) {
                const clearX = size.width / 2 - 78 * unit;
                const clearY = size.height / 2 - 14 * unit - 24 * unit;
                this.fillRoundRect(graphics, clearX, clearY, 64 * unit, 24 * unit, 12 * unit, new Color(255, 255, 255, 228), new Color(237, 226, 204, 218));
                this.inventoryClearRect = {
                    x: clearX + size.width / 2,
                    y: size.height / 2 - clearY - 24 * unit,
                    width: 64 * unit,
                    height: 24 * unit,
                };
            }
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        if (this.runtime.currentPage === 'codex') {
            const unit = Math.min(size.width / 357, size.height / 108);
            const flowerRareCount = this.runtime.codex.flowerEntries.filter((entry) => entry.rarity === 'rare' && entry.owned).length;
            this.hideGardenHeroArtwork();
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 26 * unit, COLORS.card, COLORS.border);
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 18 * unit, 52 * unit, 18 * unit, 9 * unit, COLORS.warning, new Color(236, 205, 135, 228));
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, -size.height / 2 + 12 * unit, 106 * unit, 18 * unit, 9 * unit, new Color(255, 230, 222, 255), new Color(229, 180, 162, 220));
            this.fillRoundRect(graphics, -size.width / 2 + 130 * unit, -size.height / 2 + 12 * unit, 116 * unit, 18 * unit, 9 * unit, new Color(255, 240, 201, 255), new Color(236, 205, 135, 228));
            this.fillRoundRect(graphics, size.width / 2 - 76 * unit, size.height / 2 - 76 * unit, 42 * unit, 42 * unit, 18 * unit, this.runtime.codex.activeTab === 'flower' ? new Color(255, 245, 248, 255) : new Color(255, 249, 237, 255), new Color(234, 219, 198, 210));
            if (this.runtime.codex.activeTab === 'flower') {
                drawSunflowerFaceArt(graphics, size.width / 2 - 55 * unit, size.height / 2 - 54 * unit, 28 * unit, flowerRareCount > 0, 0.08);
            } else {
                this.drawGardenThemePreview(graphics, this.runtime.gardenPage.themeId, size.width / 2 - 69 * unit, size.height / 2 - 69 * unit, 28 * unit, 28 * unit, 12 * unit, true);
            }
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        if (this.runtime.currentPage === 'leaderboard') {
            const unit = Math.min(size.width / 357, size.height / 118);
            const statGap = 8 * unit;
            const statWidth = (size.width - 32 * unit - statGap * 2) / 3;
            const statY = -size.height / 2 + 12 * unit;
            let statX = -size.width / 2 + 16 * unit;
            this.leaderboardActionRects = [];
            this.hideGardenHeroArtwork();
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 28 * unit, COLORS.card, COLORS.border);
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 20 * unit, 62 * unit, 20 * unit, 10 * unit, COLORS.warning, new Color(236, 205, 135, 228));
            const refreshRect = { x: size.width - 148 * unit, y: 16 * unit, width: 60 * unit, height: 28 * unit };
            const inviteRect = { x: size.width - 80 * unit, y: 16 * unit, width: 64 * unit, height: 28 * unit };
            this.fillRoundRect(graphics, refreshRect.x - size.width / 2, size.height / 2 - refreshRect.y - refreshRect.height, refreshRect.width, refreshRect.height, 14 * unit, new Color(244, 240, 232, 255), COLORS.border);
            this.fillRoundRect(graphics, inviteRect.x - size.width / 2, size.height / 2 - inviteRect.y - inviteRect.height, inviteRect.width, inviteRect.height, 14 * unit, COLORS.primary, COLORS.primaryStroke);
            this.leaderboardActionRects.push({ key: 'refresh', rect: refreshRect }, { key: 'invite', rect: inviteRect });
            [
                { fill: new Color(255, 249, 232, 255), stroke: new Color(238, 211, 148, 220) },
                { fill: new Color(245, 250, 255, 255), stroke: new Color(190, 215, 235, 220) },
                { fill: new Color(243, 251, 241, 255), stroke: new Color(195, 224, 176, 220) },
            ].forEach((style) => {
                this.fillRoundRect(graphics, statX, statY, statWidth, 28 * unit, 14 * unit, style.fill, style.stroke);
                statX += statWidth + statGap;
            });
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        if (this.runtime.currentPage === 'showcase') {
            const unit = size.width / 373;
            const showcaseProgress = this.getShowcaseVisualProgress(this.runtime.gardenPage);
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 34, COLORS.card, COLORS.border);
            const artRect: RectLayout = {
                x: -size.width / 2,
                y: -size.height / 2,
                width: size.width,
                height: size.height,
            };
            this.fillRoundRect(graphics, artRect.x, artRect.y, artRect.width, artRect.height, 34 * unit, new Color(255, 249, 241, 255), new Color(225, 216, 198, 216));
            this.drawGardenHeroScene(graphics, size, COLORS.accentBlue);
            const chipTop = 14 * unit;
            const chipHeight = 24 * unit;
            this.fillRoundRect(
                graphics,
                artRect.x + 14 * unit,
                artRect.y + artRect.height - chipTop - chipHeight,
                78 * unit,
                chipHeight,
                12 * unit,
                new Color(255, 255, 255, 228),
                new Color(237, 226, 204, 218),
            );
            this.fillRoundRect(
                graphics,
                artRect.x + artRect.width - 112 * unit,
                artRect.y + artRect.height - chipTop - chipHeight,
                98 * unit,
                chipHeight,
                12 * unit,
                new Color(255, 255, 255, 228),
                new Color(237, 226, 204, 218),
            );
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 32, COLORS.card, COLORS.border);
        const pageFill = this.runtime.currentPage === 'challenge' ? COLORS.warning : COLORS.cardSoft;
        this.fillRoundRect(graphics, -size.width / 2 + 20, -size.height / 2 + 110, size.width - 40, 146, 28, pageFill, COLORS.border);
        const chipLabel = this.runtime.currentPage === 'challenge' ? '\u8bd5\u70bc' : '\u4e3b\u9875';
        this.fillRoundRect(graphics, -size.width / 2 + 24, size.height / 2 - 38, 96, 22, 11, COLORS.warning, new Color(236, 205, 135, 228));
        const drewGardenScene = this.drawGardenHeroScene(graphics, size, pageFill);
        if (!drewGardenScene) {
            graphics.fillColor = new Color(193, 170, 135, 36);
            graphics.ellipse(size.width / 2 - 126, -12, 88, 18);
            graphics.fill();
            drawSunflowerFaceArt(graphics, size.width / 2 - 126, 8, 120, false, 0.4);
            drawSunflowerFaceArt(graphics, size.width / 2 - 168, -14, 84, true, 0.9);
        }
        const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
        this.placeSimpleLabel(chip, size.width, size.height, { x: 32, y: 18, width: 84, height: 22 }, 13, 18, true, 1, COLORS.text);
        chip.string = chipLabel;

        const progressX = -size.width / 2 + 28;
        const progressY = -size.height / 2 + 44;
        const progressWidth = size.width - 56;
        graphics.fillColor = new Color(236, 227, 211, 255);
        graphics.roundRect(progressX, progressY, progressWidth, 10, 5);
        graphics.fill();
        graphics.fillColor = COLORS.success;
        graphics.roundRect(progressX, progressY, Math.max(18, progressWidth * this.runtime.progressValue), 10, 5);
        graphics.fill();
    }

    private drawGardenHeroScene(graphics: Graphics, size: { width: number; height: number }, pageFill: Color): boolean {
        if (!this.runtime) {
            this.hideGardenHeroArtwork();
            return false;
        }

        const mode = this.resolveGardenHeroAnimMode(this.runtime);
        if (!mode || !this.isDawnYardTheme(this.runtime.gardenPage.themeId)) {
            this.hideGardenHeroArtwork();
            return false;
        }

        const isHomePage = this.runtime.currentPage === 'home';
        const isInventoryPage = this.runtime.currentPage === 'inventory';
        const isCodexGardenPage = this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden';
        const gardenLayout = this.runtime.currentPage === 'garden' ? this.getGardenHeroPrototypeLayout(size) : null;
        const previewRect: RectLayout =
            isHomePage
                ? {
                      x: -size.width / 2,
                      y: -size.height / 2,
                      width: size.width,
                      height: size.height,
                  }
                : gardenLayout
                ? gardenLayout.artRect
                : isCodexGardenPage
                  ? {
                        x: -size.width / 2 + 16,
                        y: -size.height / 2 + 76,
                        width: size.width - 32,
                        height: Math.max(132, size.height - 150),
                    }
                : isInventoryPage
                  ? {
                        x: -size.width / 2,
                        y: -size.height / 2,
                        width: size.width,
                        height: size.height,
                    }
                : this.runtime.currentPage === 'showcase'
                  ? {
                        x: -size.width / 2,
                        y: -size.height / 2,
                        width: size.width,
                        height: size.height,
                    }
                  : {
                        x: size.width / 2 - Math.min(224, size.width * 0.37) - 24,
                        y: -size.height / 2 + 118,
                        width: Math.min(224, size.width * 0.37),
                        height: 132,
                  }
                ;
        const frameFill = new Color(pageFill.r, pageFill.g, pageFill.b, 166);
        const frameStroke = new Color(255, 255, 255, 156);
        const sceneRect: RectLayout =
            isHomePage
                ? previewRect
                : this.runtime.currentPage === 'garden'
                ? previewRect
                : isCodexGardenPage
                  ? previewRect
                : isInventoryPage
                  ? previewRect
                : this.runtime.currentPage === 'showcase'
                  ? previewRect
                  : {
                      x: previewRect.x + 10,
                      y: previewRect.y + 10,
                      width: previewRect.width - 20,
                      height: previewRect.height - 20,
                  };

        if (this.runtime.currentPage !== 'showcase' && this.runtime.currentPage !== 'inventory' && !isHomePage) {
            this.fillRoundRect(graphics, previewRect.x, previewRect.y, previewRect.width, previewRect.height, 26, frameFill, frameStroke);
            graphics.fillColor = new Color(255, 255, 255, 38);
            graphics.ellipse(previewRect.x + previewRect.width * 0.58, previewRect.y + previewRect.height * 0.82, previewRect.width * 0.28, previewRect.height * 0.08);
            graphics.fill();
        }
        this.ensureDawnYardFramesLoaded(this.runtime.gardenPage.themeId);
        if (!this.getGardenThemeRenderCache(this.runtime.gardenPage.themeId).framesReady) {
            this.hideGardenHeroArtwork();
            return false;
        }

        if (this.runtime.currentPage === 'showcase' || this.runtime.currentPage === 'inventory') {
            this.syncDawnYardShowcaseArtwork(sceneRect, this.resolveGardenRevealProgress(mode), this.runtime.gardenPage.slotSummaries);
            return true;
        }

        this.syncDawnYardArtwork(sceneRect, this.resolveGardenRevealProgress(mode), this.runtime.gardenPage.slotSummaries);
        return true;
    }

    private drawGardenPrototypeElementStrip(
        graphics: Graphics,
        layout: ReturnType<HomeSceneRoot['getGardenHeroPrototypeLayout']>,
    ): void {
        if (!this.runtime) {
            return;
        }

        const { unit, artRect, progressRowY, progressRowHeight, progressBarWidth } = layout;
        const stripX = artRect.x;
        const stripY = progressRowY;
        const stripWidth = progressBarWidth;
        const stripHeight = progressRowHeight;
        const entries = this.getGardenPrototypeElementEntries();
        const total = Math.max(1, entries.length);
        const gap = 6 * unit;
        const chipSize = Math.min(30 * unit, (stripWidth - gap * (total - 1)) / total);
        const rowWidth = chipSize * total + gap * (total - 1);
        const startX = stripX + (stripWidth - rowWidth) / 2;

        this.fillRoundRect(
            graphics,
            stripX,
            stripY,
            stripWidth,
            stripHeight,
            16 * unit,
            new Color(255, 250, 244, 255),
            new Color(232, 221, 203, 216),
        );
        for (let index = 0; index < total; index += 1) {
            const entry = entries[index];
            const state = entry?.lit ? 'done' : entry?.next ? 'next' : 'locked';
            const fill =
                state === 'done'
                    ? new Color(255, 250, 224, 255)
                    : state === 'next'
                      ? new Color(255, 253, 242, 255)
                      : new Color(248, 244, 238, 255);
            const stroke =
                state === 'done'
                    ? new Color(223, 188, 84, 228)
                    : state === 'next'
                      ? new Color(223, 188, 84, 200)
                      : new Color(228, 220, 209, 220);
            const chipX = startX + index * (chipSize + gap);
            const chipY = stripY + (stripHeight - chipSize) / 2;
            this.fillRoundRect(graphics, chipX, chipY, chipSize, chipSize, 12 * unit, fill, stroke);
            const drewSprite = entry ? this.syncGardenElementThumbnailSprite(entry.key, chipX, chipY, chipSize, state) : false;
            if (!drewSprite) {
                this.drawPrototypeNodeThumbnail(graphics, chipX + chipSize / 2, chipY + chipSize / 2, chipSize - 11 * unit, entry?.key ?? 'grass', state);
            }
            if (state === 'done') {
                this.fillRoundRect(graphics, chipX + chipSize - 11 * unit, chipY + chipSize - 10 * unit, 12 * unit, 10 * unit, 5 * unit, new Color(139, 207, 103, 255), new Color(0, 0, 0, 0));
                this.drawPrototypeCheckGlyph(graphics, chipX + chipSize - 5 * unit, chipY + chipSize - 5 * unit, unit * 0.84);
            }
        }
    }

    private getGardenPrototypeElementEntries(): Array<{ key: DawnYardShowcaseElementKey; lit: boolean; next: boolean }> {
        if (!this.runtime || !this.isDawnYardTheme(this.runtime.gardenPage.themeId)) {
            return [];
        }

        const themeBundle = this.getResolvedGardenThemeAssetBundle(this.runtime.gardenPage.themeId);
        return themeBundle.manifest.showcaseElementOrder.map((key, index) => {
            const summary = this.runtime!.gardenPage.nodeSummaries[index] ?? null;
            return {
                key,
                lit: summary?.lit ?? index < this.runtime!.gardenPage.litNodeCount,
                next: summary?.next ?? index === this.runtime!.gardenPage.litNodeCount,
            };
        });
    }

    private syncGardenElementThumbnailSprite(
        key: DawnYardShowcaseElementKey,
        chipX: number,
        chipY: number,
        chipSize: number,
        state: 'done' | 'next' | 'locked',
    ): boolean {
        const renderCache = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null);
        if (!this.gardenHeroRoot || !renderCache.framesReady) {
            return false;
        }

        const frameKey: DawnYardArtKey = key;
        const frame = renderCache.spriteFrames[frameKey];
        if (!frame) {
            return false;
        }

        let node = renderCache.thumbnailNodes[key] ?? null;
        if (!this.isNodeAvailable(node)) {
            node = new Node(`GardenElementThumb${key}`);
            node.layer = this.gardenHeroRoot.layer;
            node.parent = this.gardenHeroRoot;
            node.addComponent(UITransform);
            node.addComponent(UIOpacity);
            const sprite = node.addComponent(Sprite);
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;
            renderCache.thumbnailNodes[key] = node;
        }

        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const opacity = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const runtimeRect = frame.rect as unknown as { width: number; height: number };
        const aspect = Math.max(0.2, runtimeRect.width / Math.max(1, runtimeRect.height));
        const inner = chipSize * (state === 'next' ? 0.84 : 0.78);
        let drawWidth = inner;
        let drawHeight = inner / aspect;
        if (drawHeight > inner) {
            drawHeight = inner;
            drawWidth = inner * aspect;
        }

        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        transform.setContentSize(drawWidth, drawHeight);
        node.setPosition(chipX + chipSize / 2, chipY + chipSize / 2, 0);
        node.setScale(1, 1, 1);
        node.setSiblingIndex(300);
        node.active = true;
        opacity.opacity = state === 'done' ? 255 : state === 'next' ? 240 : 168;
        return true;
    }

    private hideGardenElementThumbnails(): void {
        Object.values(this.gardenThemeRenderCaches).forEach((cache) => {
            (Object.values(cache.thumbnailNodes) as Array<Node | undefined>).forEach((node) => {
                this.isNodeAvailable(node ?? null) && (node!.active = false);
            });
        });
    }

    private drawPrototypeNodeThumbnail(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        key: DawnYardShowcaseElementKey,
        state: 'done' | 'next' | 'locked',
    ): void {
        const color =
            state === 'locked'
                ? new Color(224, 216, 205, 212)
                : state === 'next'
                  ? new Color(174, 135, 72, 255)
                  : new Color(118, 145, 84, 255);
        graphics.strokeColor = color;
        graphics.fillColor = this.withAlpha(color, state === 'locked' ? 0.3 : 0.14);
        graphics.lineWidth = 2;

        if (key === 'grass') {
            graphics.circle(centerX - 8, centerY + 2, size * 0.12);
            graphics.fill();
            graphics.circle(centerX + 10, centerY - 4, size * 0.08);
            graphics.fill();
            graphics.moveTo(centerX - 4, centerY - 12);
            graphics.bezierCurveTo(centerX - 12, centerY + 6, centerX + 8, centerY + 12, centerX + 18, centerY + 20);
            graphics.stroke();
            return;
        }
        if (key === 'arch') {
            graphics.arc(centerX, centerY + size * 0.14, size * 0.28, Math.PI, 0, false);
            graphics.stroke();
            graphics.moveTo(centerX - size * 0.28, centerY + size * 0.14);
            graphics.lineTo(centerX - size * 0.28, centerY - size * 0.18);
            graphics.moveTo(centerX + size * 0.28, centerY + size * 0.14);
            graphics.lineTo(centerX + size * 0.28, centerY - size * 0.18);
            graphics.stroke();
            return;
        }
        if (key === 'bench') {
            graphics.rect(centerX - size * 0.18, centerY - size * 0.18, size * 0.28, size * 0.34);
            graphics.stroke();
            graphics.moveTo(centerX - size * 0.02, centerY - size * 0.18);
            graphics.lineTo(centerX - size * 0.02, centerY + size * 0.16);
            graphics.moveTo(centerX - size * 0.18, centerY - size * 0.02);
            graphics.lineTo(centerX + size * 0.1, centerY - size * 0.02);
            graphics.stroke();
            return;
        }
        if (key === 'path') {
            graphics.moveTo(centerX, centerY + size * 0.2);
            graphics.lineTo(centerX - size * 0.14, centerY - size * 0.18);
            graphics.lineTo(centerX + size * 0.14, centerY - size * 0.18);
            graphics.close();
            graphics.stroke();
            graphics.moveTo(centerX - size * 0.09, centerY - size * 0.05);
            graphics.lineTo(centerX + size * 0.09, centerY - size * 0.05);
            graphics.stroke();
            return;
        }
        if (key === 'flowerbed') {
            graphics.rect(centerX - size * 0.16, centerY - size * 0.14, size * 0.32, size * 0.26);
            graphics.stroke();
            graphics.moveTo(centerX - size * 0.16, centerY - size * 0.02);
            graphics.lineTo(centerX + size * 0.16, centerY - size * 0.02);
            graphics.stroke();
            return;
        }

        graphics.moveTo(centerX - size * 0.22, centerY);
        graphics.lineTo(centerX - size * 0.06, centerY + size * 0.18);
        graphics.lineTo(centerX + size * 0.08, centerY + size * 0.02);
        graphics.lineTo(centerX + size * 0.22, centerY + size * 0.18);
        graphics.stroke();
    }

    private drawPrototypeCheckGlyph(graphics: Graphics, centerX: number, centerY: number, unit: number): void {
        graphics.strokeColor = new Color(255, 255, 255, 255);
        graphics.lineWidth = Math.max(1.1, 1.5 * unit);
        graphics.moveTo(centerX - 4 * unit, centerY);
        graphics.lineTo(centerX - 1 * unit, centerY - 3 * unit);
        graphics.lineTo(centerX + 5 * unit, centerY + 4 * unit);
        graphics.stroke();
    }

    private drawPrototypeNextGlyph(graphics: Graphics, centerX: number, centerY: number, unit: number): void {
        graphics.strokeColor = new Color(140, 97, 18, 255);
        graphics.lineWidth = Math.max(1, 1.2 * unit);
        graphics.moveTo(centerX - 4 * unit, centerY - 3 * unit);
        graphics.lineTo(centerX + 2 * unit, centerY);
        graphics.lineTo(centerX - 4 * unit, centerY + 3 * unit);
        graphics.stroke();
    }

    private drawMiniSunshineGlyph(graphics: Graphics, centerX: number, centerY: number, radius: number, rotation: number): void {
        graphics.fillColor = new Color(255, 223, 120, 38);
        graphics.circle(centerX, centerY, radius * 2.26);
        graphics.fill();
        graphics.fillColor = new Color(255, 232, 132, 48);
        graphics.circle(centerX, centerY, radius * 1.82);
        graphics.fill();
        graphics.fillColor = new Color(255, 238, 143, 56);
        graphics.circle(centerX, centerY, radius * 1.64);
        graphics.fill();
        for (let index = 0; index < 10; index += 1) {
            const angle = (Math.PI * 2 * index) / 10 + rotation;
            const px = centerX + Math.cos(angle) * radius;
            const py = centerY + Math.sin(angle) * radius;
            this.drawMiniSunRayGlyph(
                graphics,
                px,
                py,
                radius * 0.58,
                radius * 0.24,
                angle,
                index % 2 ? new Color(255, 197, 61, 255) : new Color(255, 224, 107, 255),
                new Color(234, 165, 42, 76),
                Math.max(0.7, radius * 0.08),
            );
        }
        graphics.fillColor = new Color(255, 213, 83, 255);
        graphics.circle(centerX, centerY, radius * 0.94);
        graphics.fill();
        graphics.fillColor = new Color(255, 231, 122, 210);
        graphics.circle(centerX, centerY, radius * 0.68);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 88);
        graphics.circle(centerX - radius * 0.22, centerY + radius * 0.22, radius * 0.17);
        graphics.fill();
    }

    private drawAtmosphereEffectCluster(
        graphics: Graphics,
        kind: GardenPageSummary['slotSummaries'][number]['placedEffectKind'],
        centerX: number,
        centerY: number,
        width: number,
        height: number,
        alphaScale: number,
        seed: number,
    ): void {
        // Keep the effect language lightweight so the illustration reads first and the atmosphere reads second.
        if (!kind) {
            return;
        }

        const now = Date.now() / 1000;
        const phase = now + seed * 0.73;
        const spanX = width * 0.56;
        const spanY = height * 0.46;
        if (kind === 'sun') {
            this.drawMiniSunshineGlyph(
                graphics,
                centerX + Math.sin(phase * 0.52) * spanX * 0.1,
                centerY + Math.cos(phase * 0.68) * spanY * 0.12,
                Math.max(4.2, Math.min(width, height) * 0.17),
                phase * 0.78,
            );
            this.drawMiniSunshineGlyph(
                graphics,
                centerX - spanX * 0.48 + Math.sin(phase * 0.92) * spanX * 0.12,
                centerY + spanY * 0.12 + Math.cos(phase * 0.84) * spanY * 0.18,
                Math.max(3.2, Math.min(width, height) * 0.12),
                phase * 0.52,
            );
            this.drawMiniSunshineGlyph(
                graphics,
                centerX + spanX * 0.44 + Math.cos(phase * 0.66) * spanX * 0.1,
                centerY - spanY * 0.16 + Math.sin(phase * 0.76) * spanY * 0.16,
                Math.max(2.8, Math.min(width, height) * 0.1),
                phase * 0.46,
            );
            graphics.fillColor = this.withAlpha(new Color(255, 230, 139, 255), alphaScale);
            for (let index = 0; index < 6; index += 1) {
                const angle = phase * 0.88 + (index * Math.PI) / 3;
                graphics.circle(
                    centerX + Math.cos(angle) * spanX * (0.42 + (index % 2) * 0.08),
                    centerY + Math.sin(angle * 1.08) * spanY * (0.4 + ((index + 1) % 2) * 0.08),
                    Math.max(1.8, width * (0.024 + (index % 3) * 0.006)),
                );
                graphics.fill();
            }
            return;
        }

        if (kind === 'sparkle') {
            this.drawSparkleGlyph(
                graphics,
                centerX - spanX * 0.34,
                centerY + Math.sin(phase * 1.18) * spanY * 0.28,
                Math.max(5.4, width * 0.16),
                this.withAlpha(new Color(255, 228, 172, 255), alphaScale),
                1,
            );
            this.drawSparkleGlyph(
                graphics,
                centerX + spanX * 0.28,
                centerY - spanY * 0.24 + Math.cos(phase * 0.94) * spanY * 0.14,
                Math.max(4.4, width * 0.124),
                this.withAlpha(new Color(255, 244, 214, 255), alphaScale * 0.96),
                0.92,
            );
            this.drawSparkleGlyph(
                graphics,
                centerX + spanX * 0.04,
                centerY + spanY * 0.22 + Math.sin(phase * 1.36) * spanY * 0.1,
                Math.max(3.3, width * 0.09),
                this.withAlpha(new Color(255, 242, 203, 255), alphaScale * 0.88),
                0.82,
            );
            graphics.fillColor = this.withAlpha(new Color(255, 233, 188, 255), alphaScale * 0.92);
            for (let index = 0; index < 4; index += 1) {
                graphics.circle(
                    centerX - spanX * 0.24 + index * spanX * 0.2,
                    centerY + Math.sin(phase * 1.16 + index * 0.74) * spanY * 0.24,
                    Math.max(1.9, width * 0.03),
                );
                graphics.fill();
            }
            return;
        }

        if (kind === 'butterfly') {
            this.drawButterflyGlyph(
                graphics,
                centerX - spanX * 0.34 + Math.sin(phase * 0.72) * spanX * 0.08,
                centerY + Math.sin(phase * 1.3) * spanY * 0.3,
                Math.max(6.8, Math.min(width, height) * 0.21),
                Math.sin(phase * 4.2) * 0.42,
                alphaScale,
            );
            this.drawButterflyGlyph(
                graphics,
                centerX + spanX * 0.32 + Math.cos(phase * 0.62) * spanX * 0.06,
                centerY - spanY * 0.18 + Math.cos(phase * 1.1) * spanY * 0.2,
                Math.max(5.4, Math.min(width, height) * 0.17),
                Math.sin(phase * 4.2 + 1.8) * 0.38,
                alphaScale * 0.9,
            );
            this.drawButterflyGlyph(
                graphics,
                centerX - spanX * 0.04,
                centerY + spanY * 0.06 + Math.sin(phase * 0.94 + 0.8) * spanY * 0.14,
                Math.max(3.8, Math.min(width, height) * 0.12),
                Math.sin(phase * 3.8 + 0.6) * 0.28,
                alphaScale * 0.68,
            );
            return;
        }

        if (kind === 'dust') {
            for (let index = 0; index < 10; index += 1) {
                const wave = phase * 0.44 + index * 0.74;
                graphics.fillColor = this.withAlpha(new Color(255, 241, 211, 255), alphaScale * (0.26 + (index % 3) * 0.07));
                graphics.circle(
                    centerX - spanX * 0.54 + index * (spanX * 0.12) + Math.sin(wave) * spanX * 0.08,
                    centerY + Math.cos(wave * 1.28) * spanY * 0.58,
                    Math.max(1.6, width * (0.02 + (index % 2) * 0.007)),
                );
                graphics.fill();
            }
            return;
        }

        for (let index = 0; index < 9; index += 1) {
            const wave = phase * 0.78 + index * 0.62;
            graphics.fillColor = this.withAlpha(new Color(255, 226, 158, 255), alphaScale * (0.34 + (index % 2) * 0.1));
            graphics.circle(
                centerX - spanX * 0.52 + index * (spanX * 0.13) + Math.sin(wave) * spanX * 0.11,
                centerY + Math.cos(wave * 1.08) * spanY * 0.6,
                Math.max(1.9, width * (0.024 + (index % 3) * 0.007)),
            );
            graphics.fill();
        }
    }

    private drawSparkleGlyph(graphics: Graphics, centerX: number, centerY: number, size: number, color: Color, alphaScale: number): void {
        graphics.strokeColor = this.withAlpha(color, alphaScale);
        graphics.lineWidth = Math.max(1, size * 0.14);
        graphics.moveTo(centerX, centerY - size);
        graphics.lineTo(centerX, centerY + size);
        graphics.moveTo(centerX - size, centerY);
        graphics.lineTo(centerX + size, centerY);
        graphics.moveTo(centerX - size * 0.62, centerY - size * 0.62);
        graphics.lineTo(centerX + size * 0.62, centerY + size * 0.62);
        graphics.moveTo(centerX - size * 0.62, centerY + size * 0.62);
        graphics.lineTo(centerX + size * 0.62, centerY - size * 0.62);
        graphics.stroke();
        graphics.fillColor = this.withAlpha(new Color(255, 248, 223, 255), alphaScale * 0.9);
        graphics.circle(centerX, centerY, Math.max(1.2, size * 0.18));
        graphics.fill();
    }

    private drawButterflyGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        wingTilt: number,
        alphaScale: number,
    ): void {
        const wingWidth = size * (0.58 + Math.abs(wingTilt) * 0.28);
        const wingHeight = size * 0.46;
        graphics.fillColor = this.withAlpha(new Color(255, 214, 126, 255), alphaScale * 0.72);
        graphics.ellipse(centerX - size * 0.28, centerY + wingTilt * size * 0.16, wingWidth * 0.46, wingHeight * 0.82);
        graphics.fill();
        graphics.ellipse(centerX + size * 0.28, centerY - wingTilt * size * 0.16, wingWidth * 0.46, wingHeight * 0.82);
        graphics.fill();
        graphics.fillColor = this.withAlpha(new Color(255, 244, 217, 255), alphaScale * 0.64);
        graphics.ellipse(centerX - size * 0.22, centerY + wingTilt * size * 0.1, wingWidth * 0.28, wingHeight * 0.42);
        graphics.fill();
        graphics.ellipse(centerX + size * 0.22, centerY - wingTilt * size * 0.1, wingWidth * 0.28, wingHeight * 0.42);
        graphics.fill();
        graphics.strokeColor = this.withAlpha(new Color(143, 108, 68, 255), alphaScale * 0.84);
        graphics.lineWidth = Math.max(1, size * 0.1);
        graphics.moveTo(centerX, centerY - size * 0.46);
        graphics.lineTo(centerX, centerY + size * 0.42);
        graphics.moveTo(centerX, centerY - size * 0.38);
        graphics.lineTo(centerX - size * 0.18, centerY - size * 0.62);
        graphics.moveTo(centerX, centerY - size * 0.38);
        graphics.lineTo(centerX + size * 0.18, centerY - size * 0.62);
        graphics.stroke();
    }

    private drawMiniSunRayGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        length: number,
        width: number,
        angle: number,
        fillColor: Color,
        strokeColor: Color,
        lineWidth: number,
    ): void {
        const dirX = Math.cos(angle + Math.PI / 2);
        const dirY = Math.sin(angle + Math.PI / 2);
        const perpX = -dirY;
        const perpY = dirX;
        const point = (along: number, across: number): { x: number; y: number } => ({
            x: centerX + dirX * along + perpX * across,
            y: centerY + dirY * along + perpY * across,
        });
        const start = point(length * 0.2, 0);
        const leftCp1 = point(-length * 0.08, -width * 1.18);
        const leftCp2 = point(-length * 0.62, -width);
        const tip = point(-length * 0.86, 0);
        const rightCp1 = point(-length * 0.62, width);
        const rightCp2 = point(-length * 0.08, width * 1.18);
        graphics.fillColor = fillColor;
        graphics.moveTo(start.x, start.y);
        graphics.bezierCurveTo(leftCp1.x, leftCp1.y, leftCp2.x, leftCp2.y, tip.x, tip.y);
        graphics.bezierCurveTo(rightCp1.x, rightCp1.y, rightCp2.x, rightCp2.y, start.x, start.y);
        graphics.close();
        graphics.fill();
        graphics.lineWidth = lineWidth;
        graphics.strokeColor = strokeColor;
        graphics.moveTo(start.x, start.y);
        graphics.bezierCurveTo(leftCp1.x, leftCp1.y, leftCp2.x, leftCp2.y, tip.x, tip.y);
        graphics.bezierCurveTo(rightCp1.x, rightCp1.y, rightCp2.x, rightCp2.y, start.x, start.y);
        graphics.close();
        graphics.stroke();
    }

    private drawGardenPrototypeSunshineBottle(
        graphics: Graphics,
        layout: ReturnType<HomeSceneRoot['getGardenHeroPrototypeLayout']>,
    ): void {
        if (!this.runtime) {
            return;
        }

        const { unit, bottleX: cardX, bottleY: cardY, bottleWidth, bottleHeight } = layout;
        this.fillRoundRect(graphics, cardX, cardY, bottleWidth, bottleHeight, 16 * unit, new Color(255, 249, 239, 255), new Color(226, 212, 185, 220));
        const bottleX = cardX + 2 * unit;
        const bottleY = cardY + bottleHeight - 5 * unit - 46 * unit;
        const bottleWidthInner = 34 * unit;
        const bottleHeightInner = 46 * unit;
        const capHeight = bottleHeightInner * 0.18;
        const neckWidth = bottleWidthInner * 0.5;
        const mouthWidth = bottleWidthInner * 0.72;
        const bodyX = bottleX + bottleWidthInner * 0.08;
        const bodyY = bottleY;
        const bodyWidth = bottleWidthInner * 0.84;
        const bodyHeight = bottleHeightInner * 0.73;
        const innerX = bodyX + bodyWidth * 0.1;
        const innerY = bodyY + bodyHeight * 0.08;
        const innerWidth = bodyWidth * 0.8;
        const innerHeight = bodyHeight * 0.84;
        const sunSpots = this.getGardenBottleSunSpots(this.getGardenBottleVisibleSunCount());

        graphics.fillColor = new Color(0, 0, 0, 16);
        graphics.ellipse(bodyX + bodyWidth / 2, bodyY - bodyHeight * 0.08, bodyWidth * 0.34, bodyHeight * 0.07);
        graphics.fill();

        graphics.fillColor = new Color(153, 198, 162, 224);
        graphics.roundRect(
            bottleX + (bottleWidthInner - neckWidth) / 2,
            bottleY + bottleHeightInner - capHeight * 0.45,
            neckWidth,
            capHeight * 0.45,
            capHeight * 0.22,
        );
        graphics.fill();
        graphics.fillColor = new Color(236, 247, 239, 230);
        graphics.roundRect(
            bottleX + (bottleWidthInner - mouthWidth) / 2,
            bottleY + bottleHeightInner - capHeight * 0.38 - capHeight * 0.5,
            mouthWidth,
            capHeight * 0.5,
            capHeight * 0.24,
        );
        graphics.fill();
        graphics.strokeColor = new Color(117, 170, 140, 184);
        graphics.lineWidth = 1.2 * unit;
        graphics.roundRect(
            bottleX + (bottleWidthInner - neckWidth) / 2,
            bottleY + bottleHeightInner - capHeight * 0.45,
            neckWidth,
            capHeight * 0.45,
            capHeight * 0.22,
        );
        graphics.stroke();
        graphics.strokeColor = new Color(181, 214, 189, 190);
        graphics.roundRect(
            bottleX + (bottleWidthInner - mouthWidth) / 2,
            bottleY + bottleHeightInner - capHeight * 0.38 - capHeight * 0.5,
            mouthWidth,
            capHeight * 0.5,
            capHeight * 0.24,
        );
        graphics.stroke();

        const connectorWidth = bottleWidthInner * 0.58;
        const connectorX = bottleX + (bottleWidthInner - connectorWidth) / 2;
        const connectorY = bodyY + bodyHeight * 0.86;
        const connectorHeight = Math.max(3 * unit, bottleY + bottleHeightInner - capHeight * 0.72 - connectorY);
        graphics.fillColor = new Color(240, 251, 245, 26);
        graphics.roundRect(connectorX, connectorY, connectorWidth, connectorHeight, capHeight * 0.24);
        graphics.fill();
        graphics.strokeColor = new Color(152, 199, 170, 144);
        graphics.lineWidth = 1.1 * unit;
        graphics.roundRect(connectorX, connectorY, connectorWidth, connectorHeight, capHeight * 0.24);
        graphics.stroke();

        graphics.fillColor = new Color(248, 255, 252, 26);
        graphics.roundRect(bodyX, bodyY, bodyWidth, bodyHeight, Math.min(14 * unit, bodyWidth * 0.42));
        graphics.fill();
        graphics.fillColor = new Color(216, 244, 229, 18);
        graphics.roundRect(bodyX + bodyWidth * 0.06, bodyY + bodyHeight * 0.06, bodyWidth * 0.88, bodyHeight * 0.88, Math.min(12 * unit, bodyWidth * 0.36));
        graphics.fill();
        graphics.strokeColor = new Color(124, 178, 147, 190);
        graphics.lineWidth = 2.1 * unit;
        graphics.roundRect(bodyX, bodyY, bodyWidth, bodyHeight, Math.min(14 * unit, bodyWidth * 0.42));
        graphics.stroke();
        graphics.strokeColor = new Color(255, 255, 255, 70);
        graphics.lineWidth = 1 * unit;
        graphics.roundRect(bodyX + 1.5 * unit, bodyY + 1.5 * unit, bodyWidth - 3 * unit, bodyHeight - 3 * unit, Math.min(13 * unit, bodyWidth * 0.4));
        graphics.stroke();

        graphics.fillColor = new Color(255, 255, 255, 72);
        graphics.roundRect(bodyX + bodyWidth * 0.1, bodyY + bodyHeight * 0.1, Math.max(2 * unit, bodyWidth * 0.12), bodyHeight * 0.7, 2 * unit);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 24);
        graphics.roundRect(bodyX + bodyWidth * 0.3, bodyY + bodyHeight * 0.16, Math.max(1.2 * unit, bodyWidth * 0.055), bodyHeight * 0.56, 1 * unit);
        graphics.fill();

        sunSpots.forEach((spot, index) => {
            const pulse = 0.97 + Math.sin(Date.now() / 640 + index * 1.27) * 0.05;
            const driftAngle = Date.now() / 2200 + index * 0.84;
            this.drawMiniSunshineGlyph(
                graphics,
                innerX + innerWidth * spot.x + Math.cos(driftAngle) * 1.2 * unit,
                innerY + innerHeight * spot.y + Math.sin(driftAngle * 1.08) * 0.9 * unit,
                Math.max(3.2 * unit, bottleWidthInner * 0.098) * pulse,
                Date.now() / 1800 + index * 0.72,
            );
        });

        graphics.strokeColor = new Color(255, 255, 255, 32);
        graphics.lineWidth = 1 * unit;
        graphics.roundRect(innerX + 1 * unit, innerY + 1 * unit, innerWidth - 2 * unit, innerHeight - 2 * unit, Math.min(12 * unit, innerWidth * 0.38));
        graphics.stroke();
    }

    private drawGardenPrototypeProgressBar(
        graphics: Graphics,
        layout: ReturnType<HomeSceneRoot['getGardenHeroPrototypeLayout']>,
    ): void {
        if (!this.runtime) {
            return;
        }

        const { unit, artRect, progressBarWidth, progressBarY } = layout;
        const barX = artRect.x;
        const barWidth = progressBarWidth;
        const barY = progressBarY;
        this.fillRoundRect(graphics, barX, barY, barWidth, 8 * unit, 4 * unit, new Color(239, 228, 201, 255), new Color(0, 0, 0, 0));
        graphics.fillColor = COLORS.success;
        graphics.roundRect(barX, barY, Math.max(16 * unit, barWidth * this.runtime.gardenPage.litProgress), 8 * unit, 4 * unit);
        graphics.fill();
    }

    private ensureFlowerArtFrameLoaded(themeId: string | null | undefined, flowerId: string | null | undefined): string | null {
        if (!flowerId) {
            return null;
        }

        const artAssetId = resolveFlowerArtAssetId(themeId, flowerId);
        const presentation = getFlowerArtPresentationConfig(artAssetId);
        if (!artAssetId || !presentation) {
            return null;
        }
        if (this.flowerSpriteFrameRequests[artAssetId]) {
            return artAssetId;
        }

        this.flowerSpriteFrameRequests[artAssetId] = true;
        resources.load(`${presentation.resourcePath}/spriteFrame`, SpriteFrame, (error, frame) => {
            if (!this.isComponentAlive()) {
                return;
            }
            this.flowerSpriteFrames[artAssetId] = error ? null : frame;
            if (this.runtime) {
                this.renderDecorations();
            }
        });
        return artAssetId;
    }

    private ensureFlowerSpriteNode(nodeKey: string, parent: Node, frame: SpriteFrame): Node | null {
        if (!this.isComponentAlive()) {
            return null;
        }

        const existingNode = this.flowerSpriteNodes[nodeKey] ?? null;
        if (this.isNodeAvailable(existingNode)) {
            const sprite = existingNode.getComponent(Sprite) ?? null;
            sprite && (sprite.spriteFrame = frame);
            return existingNode;
        }

        this.flowerSpriteNodes[nodeKey] = undefined;
        if (!this.isNodeAvailable(parent)) {
            return null;
        }

        const node = new Node(`FlowerSprite${nodeKey}`);
        node.layer = parent.layer;
        node.parent = parent;
        node.addComponent(UITransform);
        node.addComponent(UIOpacity);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        this.flowerSpriteNodes[nodeKey] = node;
        return node;
    }

    private syncFlowerSprite(
        nodeKey: string,
        parent: Node | null,
        themeId: string | null | undefined,
        flowerId: string | null | undefined,
        centerX: number,
        centerY: number,
        maxWidth: number,
        maxHeight: number,
        mode: 'slot' | 'card',
        opacity = 255,
        siblingIndex = 320,
    ): boolean {
        if (!parent || !flowerId) {
            return false;
        }

        const artAssetId = this.ensureFlowerArtFrameLoaded(themeId, flowerId);
        const presentation = getFlowerArtPresentationConfig(artAssetId);
        const frame = artAssetId ? this.flowerSpriteFrames[artAssetId] ?? null : null;
        if (!artAssetId || !presentation || !frame) {
            return false;
        }

        const node = this.ensureFlowerSpriteNode(nodeKey, parent, frame);
        if (!node) {
            return false;
        }

        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const opacityComponent = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const runtimeFrame = frame as SpriteFrame & { originalSize?: { width: number; height: number } };
        const runtimeRect = frame.rect as unknown as { width: number; height: number };
        const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
        const rawWidth = Math.max(1, rawSize.width);
        const rawHeight = Math.max(1, rawSize.height);
        const fit = Math.min(maxWidth / rawWidth, maxHeight / rawHeight);
        const scale = mode === 'slot' ? presentation.slotScale : presentation.cardScale;
        const offsetYFactor = mode === 'slot' ? presentation.slotOffsetY ?? 0 : presentation.cardOffsetY ?? 0;

        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        transform.setContentSize(rawWidth * fit * scale, rawHeight * fit * scale);
        node.setPosition(centerX, centerY + maxHeight * offsetYFactor, 0);
        node.setScale(1, 1, 1);
        node.setSiblingIndex(siblingIndex);
        node.active = true;
        opacityComponent.opacity = opacity;
        return true;
    }

    private hideAllFlowerSprites(): void {
        Object.values(this.flowerSpriteNodes).forEach((node) => {
            this.isNodeAvailable(node ?? null) && (node!.active = false);
        });
    }

    private ensureDawnYardFramesLoaded(themeId = DEFAULT_GARDEN_THEME_ID): void {
        const themeBundle = this.getResolvedGardenThemeAssetBundle(themeId);
        const renderCache = this.getGardenThemeRenderCache(themeId);
        if (renderCache.framesRequested) {
            return;
        }

        renderCache.framesRequested = true;
        const entries = Object.entries(themeBundle.artResources).filter((entry): entry is [DawnYardArtKey, string] => typeof entry[1] === 'string');
        let remaining = entries.length;

        entries.forEach(([key, path]) => {
            resources.load(`${path}/spriteFrame`, SpriteFrame, (error, frame) => {
                if (!this.isComponentAlive()) {
                    return;
                }
                renderCache.spriteFrames[key] = error ? null : frame;
                remaining -= 1;
                if (remaining > 0) {
                    return;
                }
                renderCache.framesReady = entries.every(([entryKey]) => !!renderCache.spriteFrames[entryKey]);
                if (this.runtime) {
                    this.renderDecorations();
                }
            });
        });
    }

    private syncDawnYardArtwork(
        rect: RectLayout,
        revealProgress: number,
        slotSummaries: GardenPageSummary['slotSummaries'],
    ): void {
        const roots = this.ensureGardenHeroArtworkRoots();
        if (!roots) {
            return;
        }

        const localRect: RectLayout = {
            x: -rect.width / 2,
            y: -rect.height / 2,
            width: rect.width,
            height: rect.height,
        };
        const artworkRect: RectLayout =
            this.runtime?.currentPage === 'home'
                ? {
                      x: localRect.x - rect.width * 0.03,
                      y: localRect.y - rect.height * 0.015,
                      width: rect.width * 1.06,
                      height: rect.height * 1.06,
                  }
                : localRect;
        this.setNodeRect(roots.root, rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height);
        this.setNodeRect(roots.content, 0, 0, rect.width, rect.height);
        this.setNodeRect(roots.overlay, 0, 0, rect.width, rect.height);
        roots.root.active = true;
        roots.content.active = true;
        roots.overlay.active = true;

        const themeBundle = this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null);
        const gardenPage = this.runtime?.gardenPage ?? null;
        const showCompleteArtwork =
            (this.runtime?.currentPage === 'garden' || this.runtime?.currentPage === 'home') &&
            !!gardenPage &&
            gardenPage.totalNodeCount > 0 &&
            gardenPage.litNodeCount >= gardenPage.totalNodeCount;
        const latestNodeIndex =
            revealProgress > 0
                ? Math.max(0, Math.min(themeBundle.manifest.showcaseElementOrder.length - 1, Math.ceil(revealProgress) - 1))
                : -1;
        this.hideAllGardenThemeArtworkSprites();

        if (showCompleteArtwork) {
            this.applyDawnYardCoverAlignedLayerStyle('houseComplete', artworkRect, 1, false);
            this.drawDawnYardArtworkOverlay(artworkRect, revealProgress, slotSummaries, -1, true);
            return;
        }

        this.applyDawnYardCoverAlignedLayerStyle('portraitLine', artworkRect, 0.96, latestNodeIndex >= 0);
        themeBundle.manifest.showcaseElementOrder.forEach((key, index) => {
            this.applyDawnYardCoverAlignedLayerStyle(
                this.getDawnYardShowcaseLayerKey(key),
                artworkRect,
                this.resolveNodePresence(revealProgress, index),
                latestNodeIndex === index,
            );
        });

        this.drawDawnYardArtworkOverlay(artworkRect, revealProgress, slotSummaries, latestNodeIndex, true);
    }

    private syncDawnYardShowcaseArtwork(
        rect: RectLayout,
        revealProgress: number,
        slotSummaries: GardenPageSummary['slotSummaries'],
    ): void {
        const roots = this.ensureGardenHeroArtworkRoots();
        if (!roots) {
            return;
        }

        const localRect: RectLayout = {
            x: -rect.width / 2,
            y: -rect.height / 2,
            width: rect.width,
            height: rect.height,
        };
        const portraitRect = this.getDawnYardPortraitRect(localRect);
        this.setNodeRect(roots.root, rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height);
        this.setNodeRect(roots.content, 0, 0, rect.width, rect.height);
        this.setNodeRect(roots.overlay, 0, 0, rect.width, rect.height);
        roots.root.active = true;
        roots.content.active = true;
        roots.overlay.active = true;

        const themeBundle = this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null);
        const includeSlots = this.runtime?.currentPage === 'inventory';
        const latestNodeIndex =
            revealProgress > 0
                ? Math.max(0, Math.min(themeBundle.manifest.showcaseElementOrder.length - 1, Math.ceil(revealProgress) - 1))
                : -1;
        this.hideAllGardenThemeArtworkSprites();

        if (this.showcaseViewMode === 'complete') {
            this.applyDawnYardShowcaseAlignedLayerStyle('portraitComplete', portraitRect, 1, false);
            this.drawDawnYardArtworkOverlay(portraitRect, revealProgress, slotSummaries, latestNodeIndex, includeSlots);
            return;
        }

        this.applyDawnYardShowcaseAlignedLayerStyle('portraitLine', portraitRect, 0.92, latestNodeIndex >= 0);
        themeBundle.manifest.showcaseElementOrder.forEach((key, index) => {
            this.applyDawnYardShowcaseAlignedLayerStyle(
                this.getDawnYardShowcaseLayerKey(key),
                portraitRect,
                this.resolveNodePresence(revealProgress, index),
                latestNodeIndex === index,
            );
        });
        this.drawDawnYardArtworkOverlay(portraitRect, revealProgress, slotSummaries, latestNodeIndex, includeSlots);
    }

    private applyDawnYardLayerStyle(
        key: DawnYardArtKey,
        rect: RectLayout,
        presence: number,
        highlight: boolean,
        variant: 'card' | 'portrait' = 'card',
    ): void {
        const frame = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null).spriteFrames[key];
        if (!frame) {
            return;
        }

        const node = this.ensureDawnYardSpriteNode(key, frame);
        if (!node) {
            return;
        }
        const layoutRect = variant === 'portrait' ? this.getDawnYardPortraitRect(rect) : rect;
        const layout = this.getDawnYardLayerLayout(key, variant);
        const point = this.getGardenPoint(layoutRect, layout.xPercent, layout.yPercent);
        const aspect = Math.max(0.1, frame.rect.width / Math.max(1, frame.rect.height));
        const eased = key === 'houseLine' ? this.clamp01(presence) : this.easeOutBack(this.clamp01(presence));
        const pulse = highlight ? this.getGardenPulse(0, layout.pulseAmount ?? 0.06) : 0;
        const width = layoutRect.width * layout.widthPercent * (0.76 + eased * 0.24 + pulse * 0.08);
        const height = width / aspect;
        const opacityComponent = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const visibleOpacity =
            key === 'houseLine'
                ? 32 + Math.round(188 * this.clamp01(presence))
                : Math.round(255 * this.clamp01((layout.hiddenOpacity ?? 0) + presence * (1 - (layout.hiddenOpacity ?? 0))));

        node.active = visibleOpacity > 4;
        node.setPosition(point.x, point.y, 0);
        node.setScale(0.9 + eased * 0.1 + pulse * 0.05, 0.9 + eased * 0.1 + pulse * 0.05, 1);
        node.setSiblingIndex(this.getDawnYardLayerOrder(key));
        opacityComponent.opacity = visibleOpacity;
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(width, height);
    }

    private getDawnYardPortraitRect(rect: RectLayout): RectLayout {
        const portraitAspect = 640 / 1138;
        const widthByHeight = rect.height * portraitAspect;
        const useHeightFit = widthByHeight >= rect.width;
        const width = useHeightFit ? widthByHeight : rect.width;
        const height = useHeightFit ? rect.height : rect.width / portraitAspect;
        return {
            x: rect.x + (rect.width - width) / 2,
            y: rect.y + (rect.height - height) / 2,
            width,
            height,
        };
    }

    private applyDawnYardShowcaseAlignedLayerStyle(
        key: DawnYardArtKey,
        rect: RectLayout,
        presence: number,
        highlight: boolean,
    ): void {
        const frame = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null).spriteFrames[key];
        if (!frame) {
            return;
        }

        const node = this.ensureDawnYardSpriteNode(key, frame);
        if (!node) {
            return;
        }
        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        const opacity = this.clamp01(presence);
        node.active = opacity > 0.01;
        if (!node.active) {
            return;
        }

        const eased = this.easeOutBack(opacity);
        const pulse = highlight ? this.getGardenPulse(0.01, 0.03) : 0;
        const scale = 0.985 + eased * 0.015 + pulse * 0.01;
        const opacityComponent = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const runtimeFrame = frame as SpriteFrame & { originalSize?: { width: number; height: number } };
        const runtimeRect = frame.rect as unknown as { x: number; y: number; width: number; height: number };
        const runtimeSprite = sprite as Sprite & { sizeMode: number };
        const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
        const originalWidth = Math.max(1, rawSize.width);
        const originalHeight = Math.max(1, rawSize.height);
        const drawWidth = rect.width * (runtimeRect.width / originalWidth);
        const drawHeight = rect.height * (runtimeRect.height / originalHeight);
        const centerX = rect.x + rect.width * ((runtimeRect.x + runtimeRect.width / 2) / originalWidth);
        const centerY = rect.y + rect.height * (1 - (runtimeRect.y + runtimeRect.height / 2) / originalHeight);
        runtimeSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        opacityComponent.opacity = Math.round(255 * opacity);
        transform.setContentSize(drawWidth, drawHeight);
        node.setPosition(centerX, centerY, 0);
        node.setScale(scale, scale, 1);
        node.setSiblingIndex(this.getDawnYardLayerOrder(key));
    }

    private applyDawnYardCoverAlignedLayerStyle(
        key: DawnYardArtKey,
        rect: RectLayout,
        presence: number,
        highlight: boolean,
    ): void {
        const frame = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null).spriteFrames[key];
        if (!frame) {
            return;
        }

        const node = this.ensureDawnYardSpriteNode(key, frame);
        if (!node) {
            return;
        }
        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        const opacity = this.clamp01(presence);
        node.active = opacity > 0.01;
        if (!node.active) {
            return;
        }

        const eased = this.easeOutBack(opacity);
        const pulse = highlight ? this.getGardenPulse(0.01, 0.028) : 0;
        const scale = 0.988 + eased * 0.012 + pulse * 0.012;
        const opacityComponent = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const runtimeFrame = frame as SpriteFrame & { originalSize?: { width: number; height: number } };
        const runtimeRect = frame.rect as unknown as { x: number; y: number; width: number; height: number };
        const runtimeSprite = sprite as Sprite & { sizeMode: number };
        const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
        const originalWidth = Math.max(1, rawSize.width);
        const originalHeight = Math.max(1, rawSize.height);
        const cover = this.getImageCoverMetrics(rect, originalWidth, originalHeight);
        const drawWidth = cover.drawWidth * (runtimeRect.width / originalWidth);
        const drawHeight = cover.drawHeight * (runtimeRect.height / originalHeight);
        const centerX = cover.drawX + cover.drawWidth * ((runtimeRect.x + runtimeRect.width / 2) / originalWidth);
        const centerY = cover.drawY + cover.drawHeight * (1 - (runtimeRect.y + runtimeRect.height / 2) / originalHeight);
        runtimeSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        opacityComponent.opacity = Math.round(255 * opacity);
        transform.setContentSize(drawWidth, drawHeight);
        node.setPosition(centerX, centerY, 0);
        node.setScale(scale, scale, 1);
        node.setSiblingIndex(this.getDawnYardLayerOrder(key));
    }

    private getImageCoverMetrics(
        rect: RectLayout,
        sourceWidth: number,
        sourceHeight: number,
    ): { drawX: number; drawY: number; drawWidth: number; drawHeight: number } {
        const ratio = Math.max(rect.width / Math.max(1, sourceWidth), rect.height / Math.max(1, sourceHeight));
        const drawWidth = sourceWidth * ratio;
        const drawHeight = sourceHeight * ratio;
        return {
            drawX: rect.x + (rect.width - drawWidth) / 2,
            drawY: rect.y + (rect.height - drawHeight) / 2,
            drawWidth,
            drawHeight,
        };
    }

    private getDawnYardShowcaseLayerKey(key: DawnYardShowcaseElementKey): DawnYardArtKey {
        const themeBundle = this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null);
        const keyIndex = themeBundle.manifest.showcaseElementOrder.indexOf(key);
        const layerKey = keyIndex >= 0 ? themeBundle.showcaseLayerKeys[keyIndex] : null;
        if (layerKey) {
            return layerKey;
        }

        const fallbackMap: Partial<Record<DawnYardShowcaseElementKey, DawnYardArtKey>> = {
            grass: 'portraitGrassLayer',
            arch: 'portraitArchLayer',
            bench: 'portraitBenchLayer',
            path: 'portraitPathLayer',
            flowerbed: 'portraitFlowerbedLayer',
            bloom: 'portraitBloomLayer',
        };
        return fallbackMap[key] ?? themeBundle.showcaseLayerKeys[0] ?? 'portraitGrassLayer';
    }

    private getRegisteredGardenThemeAssetBundle(themeId: string | null | undefined): GardenThemeAssetBundle | null {
        if (!themeId) {
            return null;
        }
        return resolveGardenThemeAssetBundle(themeId);
    }

    private getResolvedGardenThemeAssetBundle(themeId: string | null | undefined): GardenThemeAssetBundle {
        return this.getRegisteredGardenThemeAssetBundle(themeId) ?? this.getDefaultGardenThemeAssetBundle();
    }

    private getDefaultGardenThemeAssetBundle(): GardenThemeAssetBundle {
        const bundle = resolveGardenThemeAssetBundle(DEFAULT_GARDEN_THEME_ID);
        if (!bundle) {
            throw new Error(`Missing default garden theme asset bundle: ${DEFAULT_GARDEN_THEME_ID}`);
        }
        return bundle;
    }

    private getResolvedGardenThemeId(themeId: string | null | undefined): string {
        return this.getResolvedGardenThemeAssetBundle(themeId).manifest.themeId;
    }

    private getGardenThemeRenderCache(themeId: string | null | undefined): GardenThemeRenderCache {
        const resolvedThemeId = this.getResolvedGardenThemeId(themeId);
        const existing = this.gardenThemeRenderCaches[resolvedThemeId];
        if (existing) {
            return existing;
        }

        const created: GardenThemeRenderCache = {
            themeId: resolvedThemeId,
            framesRequested: false,
            framesReady: false,
            spriteFrames: {},
            spriteNodes: {},
            thumbnailNodes: {},
        };
        this.gardenThemeRenderCaches[resolvedThemeId] = created;
        return created;
    }

    private hideAllGardenThemeArtworkSprites(): void {
        Object.values(this.gardenThemeRenderCaches).forEach((cache) => {
            (Object.values(cache.spriteNodes) as Array<Node | undefined>).forEach((node) => {
                this.isNodeAvailable(node ?? null) && (node!.active = false);
            });
        });
    }

    private getDawnYardSourceArtSize(): { width: number; height: number } {
        return this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null).manifest.sourceArt;
    }

    private isDawnYardTheme(themeId: string): boolean {
        return hasRegisteredGardenThemeAssetBundle(themeId);
    }

    private getDawnYardPortraitCrop(): {
        leftPercent: number;
        bottomPercent: number;
        widthScale: number;
        heightScale: number;
    } {
        return this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null).manifest.portraitCrop;
    }

    private getDawnYardNodeBounds(key: DawnYardShowcaseElementKey): DawnYardNodeBounds {
        const bundle = this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null);
        const bounds = bundle.nodeBounds[key];
        if (bounds) {
            return bounds;
        }
        return (
            this.getDefaultGardenThemeAssetBundle().nodeBounds[key] ?? {
                left: 0.3,
                top: 0.3,
                right: 0.7,
                bottom: 0.7,
            }
        );
    }

    private getDawnYardSlotLayout(slotId: string, index: number): DawnYardSlotLayoutConfig {
        const bundle = this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null);
        const fromConfig = bundle.slotLayout[slotId];
        if (fromConfig) {
            return fromConfig;
        }
        const fallbackSlotId = bundle.manifest.slotIds[index] ?? slotId;
        const indexedConfig = bundle.slotLayout[fallbackSlotId];
        if (indexedConfig) {
            return { ...indexedConfig, slotId };
        }
        if (slotId === 'chapter-01-slot-01') {
            return {
                slotId,
                xPercent: 52,
                yPercent: 78,
                slotSizePercent: 0.17,
                faceScale: 0.36,
                faceSmile: 0.28,
                unlockNodeCount: 3,
            };
        }
        if (slotId === 'chapter-01-slot-02') {
            return {
                slotId,
                xPercent: 74,
                yPercent: 62,
                slotSizePercent: 0.16,
                faceScale: 0.32,
                faceSmile: 0.62,
                unlockNodeCount: 5,
            };
        }
        return {
            slotId,
            xPercent: 78,
            yPercent: 76,
            slotSizePercent: 0.16,
            faceScale: 0.32,
            faceSmile: 0.4,
            unlockNodeCount: Math.max(1, index + 3),
        };
    }

    private drawDawnYardArtworkOverlay(
        rect: RectLayout,
        revealProgress: number,
        slotSummaries: GardenPageSummary['slotSummaries'],
        latestNodeIndex: number,
        includeSlots = true,
    ): void {
        if (!this.gardenHeroArtworkOverlayRoot) {
            return;
        }

        const graphics =
            this.gardenHeroArtworkOverlayRoot.getComponent(Graphics) ?? this.gardenHeroArtworkOverlayRoot.addComponent(Graphics);
        graphics.clear();

        const themeBundle = this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null);
        const sourceArt = this.getDawnYardSourceArtSize();
        const cover = this.getImageCoverMetrics(rect, sourceArt.width, sourceArt.height);
        const highlightAnchors = themeBundle.manifest.showcaseElementOrder.map((key) => {
            const bounds = this.getDawnYardNodeBounds(key);
            return {
                x: cover.drawX + cover.drawWidth * ((bounds.left + bounds.right) / 2),
                y: cover.drawY + cover.drawHeight * (1 - (bounds.top + bounds.bottom) / 2),
            };
        });
        const highlightSizes = themeBundle.manifest.showcaseElementOrder.map((key, index) => {
            const bounds = this.getDawnYardNodeBounds(key);
            const width = cover.drawWidth * (bounds.right - bounds.left);
            const height = cover.drawHeight * (bounds.bottom - bounds.top);
            return {
                x: width * 0.34,
                y: height * 0.34,
                color: index === 4 ? new Color(199, 228, 255, 126) : new Color(255, 228, 164, 122),
            };
        });
        if (latestNodeIndex >= 0 && highlightAnchors[latestNodeIndex]) {
            const pulse = this.getGardenPulse(0.08, 0.12);
            const anchor = highlightAnchors[latestNodeIndex];
            const size = highlightSizes[latestNodeIndex];
            this.drawGardenGlow(graphics, anchor.x, anchor.y, size.x, size.y, size.color, pulse);
        }

        if (includeSlots) {
            const visibleSlots =
                this.runtime?.currentPage === 'inventory' && this.runtime.inventory?.slotId
                    ? slotSummaries.filter((slot) => slot.slotId === this.runtime?.inventory?.slotId)
                    : slotSummaries;
            visibleSlots.forEach((slot) => {
                const index = slotSummaries.findIndex((entry) => entry.slotId === slot.slotId);
                if (index < 0) {
                    return;
                }
                const previewLockedSlot = this.runtime?.currentPage === 'inventory' && !slot.unlocked;
                if (!slot.unlocked && !slot.placedEffectId && !previewLockedSlot) {
                    return;
                }
                const unlockNodeCount = this.getDawnYardSlotLayout(slot.slotId, index).unlockNodeCount;
                const slotReveal = slot.unlocked ? this.clamp01(revealProgress - unlockNodeCount + 1) : previewLockedSlot ? 0.92 : 0;
                this.drawDawnFlowerSlot(graphics, rect, slot, index, slotReveal);
            });
        }
    }

    private getInventorySlotAnchorRect(slotId: string | null | undefined): RectLayout | null {
        if (!slotId) {
            return null;
        }
        return this.gardenArtworkSlotRects.find((entry) => entry.slotId === slotId)?.anchorRect ?? null;
    }

    private getDawnFlowerSlotAnchorLayout(
        rect: RectLayout,
        slot: GardenPageSummary['slotSummaries'][number],
        index: number,
    ): DawnYardSlotAnchorLayout {
        const slotConfig = this.getDawnYardSlotLayout(slot.slotId, index);
        const resolvedLayout = this.resolveDawnYardSlotLayoutForCurrentView(slotConfig);
        const slotSize = rect.width * resolvedLayout.slotSizePercent;
        const anchor = this.getGardenTopLeftPoint(rect, resolvedLayout.anchorXPercent, resolvedLayout.anchorYPercentTop);
        const empty = !slot.placedEffectId;
        const pulse = slot.unlocked && empty ? 0.5 + 0.5 * Math.sin(Date.now() / 430 + index * 0.85) : 0;
        const markerY = anchor.y + slotSize * 0.1;
        const ringWidth = slotSize * (empty ? 0.38 + pulse * 0.04 : 0.3);
        const ringHeight = slotSize * (empty ? 0.14 : 0.12);
        const haloRadius = slotSize * (empty ? 0.28 + pulse * 0.05 : 0.22);
        const labelWidth = Math.max(slotSize * 0.54, 48);
        const ctaWidth = Math.max(slotSize * 0.78, 64);
        return {
            anchorX: anchor.x,
            anchorY: anchor.y,
            slotSize,
            faceScale: slotConfig.faceScale,
            faceSmile: slotConfig.faceSmile,
            markerY,
            ringWidth,
            ringHeight,
            haloRadius,
            labelRect: {
                x: anchor.x - labelWidth / 2,
                y: markerY - slotSize * 0.48,
                width: labelWidth,
                height: 18,
            },
            ctaRect: {
                x: anchor.x - ctaWidth / 2,
                y: markerY + slotSize * 0.18,
                width: ctaWidth,
                height: 20,
            },
            unlocked: slot.unlocked,
            empty,
            titleColor: slot.unlocked ? CARD_TEXT_ACCENT : COLORS.subText,
            ctaFill: !slot.unlocked
                ? new Color(244, 240, 233, 245)
                : slot.placedEffectId
                  ? new Color(255, 244, 227, 245)
                  : new Color(255, 250, 233, 250),
            ctaStroke: !slot.unlocked
                ? new Color(192, 184, 172, 208)
                : slot.placedEffectId
                  ? new Color(230, 183, 85, 219)
                  : new Color(229, 180, 55, 235),
            ctaTextColor: !slot.unlocked ? COLORS.subText : CARD_TEXT_ACCENT,
        };
    }

    private resolveDawnYardSlotLayoutForCurrentView(slotConfig: DawnYardSlotLayoutConfig): DawnYardResolvedSlotLayout {
        const isPortraitView = this.runtime?.currentPage === 'showcase' || this.runtime?.currentPage === 'inventory';
        if (!isPortraitView) {
            return {
                anchorXPercent: slotConfig.xPercent,
                anchorYPercentTop: slotConfig.yPercent,
                slotSizePercent: slotConfig.slotSizePercent,
            };
        }

        const crop = this.getDawnYardPortraitCrop();
        const topPercent = 100 - crop.bottomPercent - crop.heightScale * 100;
        return {
            anchorXPercent: crop.leftPercent + slotConfig.xPercent * crop.widthScale,
            anchorYPercentTop: topPercent + slotConfig.yPercent * crop.heightScale,
            slotSizePercent: slotConfig.slotSizePercent * crop.widthScale,
        };
    }

    private drawDawnFlowerSlot(
        graphics: Graphics,
        rect: RectLayout,
        slot: GardenPageSummary['slotSummaries'][number],
        index: number,
        reveal: number,
    ): void {
        if (reveal <= 0.02) {
            return;
        }

        const slotUi = this.getDawnFlowerSlotAnchorLayout(rect, slot, index);
        const isInventoryPreview = this.runtime?.currentPage === 'inventory';
        const hideGardenSlotMarkers = this.runtime?.currentPage === 'garden' || this.runtime?.currentPage === 'home';
        const showGardenSlotCapsules = this.runtime?.currentPage !== 'garden' && this.runtime?.currentPage !== 'home' && !isInventoryPreview;
        const eased = this.easeOutBack(reveal);
        const baseWidth = slotUi.ringWidth * (0.9 + eased * 0.1);
        const baseHeight = slotUi.ringHeight * (0.92 + eased * 0.08);
        if (slot.unlocked && slot.placedEffectId && slot.placedEffectKind) {
            this.drawAtmosphereEffectCluster(
                graphics,
                slot.placedEffectKind,
                slotUi.anchorX,
                slotUi.anchorY + slotUi.slotSize * 0.02,
                slotUi.slotSize * 1.34,
                slotUi.slotSize * 1.02,
                0.74 + reveal * 0.62,
                index,
            );
        }

        if (!hideGardenSlotMarkers) {
            graphics.fillColor = this.withAlpha(slot.unlocked ? new Color(255, 223, 112, 255) : new Color(222, 216, 208, 255), slot.unlocked ? (slotUi.empty ? 0.24 + slotUi.haloRadius / Math.max(1, slotUi.slotSize) * 0.14 : 0.2) : 0.24);
            graphics.circle(slotUi.anchorX, slotUi.markerY, slotUi.haloRadius);
            graphics.fill();
            graphics.fillColor = this.withAlpha(slot.unlocked ? new Color(255, 241, 204, 255) : new Color(235, 231, 224, 255), 0.72);
            graphics.ellipse(slotUi.anchorX, slotUi.markerY + slotUi.slotSize * 0.13, baseWidth, baseHeight);
            graphics.fill();
            graphics.strokeColor = this.withAlpha(slot.unlocked ? new Color(214, 174, 76, 255) : new Color(183, 174, 163, 255), slot.unlocked ? 0.58 : 0.42);
            graphics.lineWidth = 1.4;
            graphics.ellipse(slotUi.anchorX, slotUi.markerY + slotUi.slotSize * 0.13, baseWidth, baseHeight);
            graphics.stroke();

            if (slotUi.empty) {
                if (slot.unlocked) {
                    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 430 + index * 0.85);
                    graphics.strokeColor = this.withAlpha(new Color(226, 175, 59, 255), 0.72);
                    graphics.lineWidth = 2.1;
                    graphics.circle(slotUi.anchorX, slotUi.markerY - slotUi.slotSize * 0.02, slotUi.slotSize * (0.19 + pulse * 0.02));
                    graphics.stroke();
                    this.fillRoundRect(
                        graphics,
                        slotUi.anchorX - slotUi.slotSize * 0.022,
                        slotUi.markerY - slotUi.slotSize * 0.08,
                        slotUi.slotSize * 0.044,
                        slotUi.slotSize * 0.16,
                        4,
                        new Color(229, 180, 55, 242),
                        new Color(0, 0, 0, 0),
                    );
                    this.fillRoundRect(
                        graphics,
                        slotUi.anchorX - slotUi.slotSize * 0.08,
                        slotUi.markerY - slotUi.slotSize * 0.02,
                        slotUi.slotSize * 0.16,
                        slotUi.slotSize * 0.044,
                        4,
                        new Color(229, 180, 55, 242),
                        new Color(0, 0, 0, 0),
                    );
                    graphics.fillColor = new Color(143, 200, 109, 217);
                    graphics.ellipse(slotUi.anchorX - slotUi.slotSize * 0.06, slotUi.markerY + slotUi.slotSize * 0.02, slotUi.slotSize * 0.04, slotUi.slotSize * 0.07);
                    graphics.fill();
                    graphics.ellipse(slotUi.anchorX + slotUi.slotSize * 0.06, slotUi.markerY + slotUi.slotSize * 0.02, slotUi.slotSize * 0.04, slotUi.slotSize * 0.07);
                    graphics.fill();
                    this.fillRoundRect(
                        graphics,
                        slotUi.anchorX - slotUi.slotSize * 0.016,
                        slotUi.markerY + slotUi.slotSize * 0.01,
                        slotUi.slotSize * 0.032,
                        slotUi.slotSize * 0.08,
                        4,
                        new Color(108, 165, 77, 209),
                        new Color(0, 0, 0, 0),
                    );
                } else {
                    graphics.strokeColor = this.withAlpha(new Color(173, 165, 152, 255), 0.48);
                    graphics.lineWidth = 1.6;
                    for (let segment = 0; segment < 16; segment += 1) {
                        if (segment % 2 === 1) {
                            continue;
                        }
                        const start = (Math.PI * 2 * segment) / 16;
                        const end = start + Math.PI / 12;
                        graphics.arc(
                            slotUi.anchorX,
                            slotUi.markerY - slotUi.slotSize * 0.01,
                            slotUi.slotSize * 0.18,
                            start,
                            end,
                            false,
                        );
                        graphics.stroke();
                    }
                    this.fillRoundRect(
                        graphics,
                        slotUi.anchorX - slotUi.slotSize * 0.036,
                        slotUi.markerY - slotUi.slotSize * 0.015,
                        slotUi.slotSize * 0.072,
                        slotUi.slotSize * 0.082,
                        4,
                        new Color(202, 198, 191, 235),
                        new Color(0, 0, 0, 0),
                    );
                    graphics.strokeColor = new Color(171, 164, 154, 229);
                    graphics.lineWidth = 1.4;
                    graphics.roundRect(
                        slotUi.anchorX - slotUi.slotSize * 0.058,
                        slotUi.markerY - slotUi.slotSize * 0.065,
                        slotUi.slotSize * 0.116,
                        slotUi.slotSize * 0.09,
                        8,
                    );
                    graphics.stroke();
                    graphics.fillColor = new Color(255, 249, 238, 236);
                    graphics.circle(slotUi.anchorX, slotUi.markerY - slotUi.slotSize * 0.005, slotUi.slotSize * 0.1);
                    graphics.fill();
                    graphics.strokeColor = new Color(177, 166, 151, 224);
                    graphics.lineWidth = 1.2;
                    graphics.circle(slotUi.anchorX, slotUi.markerY - slotUi.slotSize * 0.005, slotUi.slotSize * 0.1);
                    graphics.stroke();
                }
            } else {
                this.drawGardenGlow(
                    graphics,
                    slotUi.anchorX,
                    slotUi.anchorY + slotUi.slotSize * 0.04,
                    baseWidth * 0.82,
                    baseHeight * 0.92,
                    new Color(255, 238, 192, 86),
                    this.getGardenPulse(0.04, 0.05),
                );
            }
        }

        if (showGardenSlotCapsules) {
            const connectorTop = slotUi.labelRect.y + slotUi.labelRect.height;
            this.fillRoundRect(
                graphics,
                slotUi.labelRect.x,
                slotUi.labelRect.y,
                slotUi.labelRect.width,
                slotUi.labelRect.height,
                9,
                slot.unlocked ? new Color(255, 250, 233, 245) : new Color(246, 243, 238, 245),
                slot.unlocked ? new Color(227, 188, 79, 179) : new Color(198, 191, 181, 179),
            );
            graphics.strokeColor = slot.unlocked ? new Color(227, 188, 79, 158) : new Color(198, 191, 181, 148);
            graphics.lineWidth = 1;
            graphics.moveTo(slotUi.anchorX, connectorTop);
            graphics.lineTo(slotUi.anchorX, slotUi.markerY - slotUi.slotSize * 0.14);
            graphics.stroke();

            this.fillRoundRect(
                graphics,
                slotUi.ctaRect.x,
                slotUi.ctaRect.y,
                slotUi.ctaRect.width,
                slotUi.ctaRect.height,
                10,
                slotUi.ctaFill,
                slotUi.ctaStroke,
            );
            graphics.fillColor = slotUi.ctaFill;
            graphics.moveTo(slotUi.anchorX - 6, slotUi.ctaRect.y);
            graphics.lineTo(slotUi.anchorX - 1, slotUi.ctaRect.y - 7);
            graphics.lineTo(slotUi.anchorX + 5, slotUi.ctaRect.y);
            graphics.close();
            graphics.fill();
            graphics.strokeColor = slotUi.ctaStroke;
            graphics.lineWidth = 1.2;
            graphics.moveTo(slotUi.anchorX - 6, slotUi.ctaRect.y);
            graphics.lineTo(slotUi.anchorX - 1, slotUi.ctaRect.y - 7);
            graphics.lineTo(slotUi.anchorX + 5, slotUi.ctaRect.y);
            graphics.close();
            graphics.stroke();
            if (!slot.unlocked) {
                const hintWidth = Math.max(slotUi.slotSize * 0.82, 72);
                const hintHeight = Math.max(slotUi.slotSize * 0.18, 18);
                this.fillRoundRect(
                    graphics,
                    slotUi.anchorX - hintWidth / 2,
                    slotUi.ctaRect.y + slotUi.ctaRect.height + 6,
                    hintWidth,
                    hintHeight,
                    9,
                    new Color(255, 250, 243, 230),
                    new Color(206, 198, 185, 180),
                );
            }
        }
        this.registerGardenArtworkSlotRect(rect, slot, slotUi);

        if (!hideGardenSlotMarkers && slotUi.empty && slot.unlocked) {
            this.drawGardenGlow(
                graphics,
                slotUi.anchorX,
                slotUi.anchorY - rect.height * 0.01,
                baseWidth * 0.78,
                baseHeight * 0.72,
                new Color(255, 239, 181, 110),
                this.getGardenPulse(0.06, 0.08),
            );
            return;
        }
    }

    private registerGardenArtworkSlotRect(
        rect: RectLayout,
        slot: GardenPageSummary['slotSummaries'][number],
        slotUi: DawnYardSlotAnchorLayout,
    ): void {
        if (!this.gardenHeroRoot) {
            return;
        }

        const heroSize = this.getNodeSize(this.gardenHeroRoot);
        const arrowTop = slotUi.ctaRect.y - 7;
        const localLeft = Math.min(slotUi.labelRect.x, slotUi.ctaRect.x, slotUi.anchorX - slotUi.haloRadius) - 8;
        const localTop = Math.min(slotUi.labelRect.y, arrowTop, slotUi.anchorY - slotUi.haloRadius) - 6;
        const localRight = Math.max(
            slotUi.labelRect.x + slotUi.labelRect.width,
            slotUi.ctaRect.x + slotUi.ctaRect.width,
            slotUi.anchorX + slotUi.haloRadius,
        ) + 8;
        const localBottom = Math.max(slotUi.ctaRect.y + slotUi.ctaRect.height, slotUi.markerY + slotUi.slotSize * 0.28) + 6;
        const hitRect = {
            x: localLeft + heroSize.width / 2,
            y: heroSize.height / 2 - localTop - (localBottom - localTop),
            width: localRight - localLeft,
            height: localBottom - localTop,
        };
        const anchorRect = {
            x: slotUi.anchorX - 18 + heroSize.width / 2,
            y: heroSize.height / 2 - (slotUi.markerY + slotUi.slotSize * 0.13) - 36,
            width: 36,
            height: 36,
        };
        const existingIndex = this.gardenArtworkSlotRects.findIndex((entry) => entry.slotId === slot.slotId);
        const nextEntry: GardenArtworkSlotRect = {
            slotId: slot.slotId,
            unlocked: slot.unlocked,
            rect: hitRect,
            anchorRect,
        };
        if (existingIndex >= 0) {
            this.gardenArtworkSlotRects[existingIndex] = nextEntry;
            return;
        }
        this.gardenArtworkSlotRects.push(nextEntry);
    }

    private getGardenHeroArtworkHost(): Node | null {
        if (this.runtime?.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden' && this.isNodeAvailable(this.rewardPreviewRoot)) {
            return this.rewardPreviewRoot;
        }
        return this.isNodeAvailable(this.gardenHeroRoot) ? this.gardenHeroRoot : null;
    }

    private ensureGardenHeroArtworkRoots(): { root: Node; content: Node; overlay: Node } | null {
        const host = this.getGardenHeroArtworkHost();
        if (!this.isComponentAlive() || !this.isNodeAvailable(host)) {
            return null;
        }

        if (!this.isNodeAvailable(this.gardenHeroArtworkRoot)) {
            this.gardenHeroArtworkRoot = null;
        }
        if (!this.isNodeAvailable(this.gardenHeroArtworkContentRoot)) {
            this.gardenHeroArtworkContentRoot = null;
        }
        if (!this.isNodeAvailable(this.gardenHeroArtworkOverlayRoot)) {
            this.gardenHeroArtworkOverlayRoot = null;
        }

        if (!this.gardenHeroArtworkRoot) {
            const root = new Node('GardenHeroArtworkRoot');
            root.layer = host.layer;
            root.parent = host;
            root.setSiblingIndex(0);
            root.addComponent(UITransform);
            const mask = root.addComponent(Mask);
            mask.type = Mask.Type.GRAPHICS_RECT;
            this.gardenHeroArtworkRoot = root;

            const content = new Node('GardenHeroArtworkContentRoot');
            content.layer = root.layer;
            content.parent = root;
            content.addComponent(UITransform);
            this.gardenHeroArtworkContentRoot = content;

            const overlay = new Node('GardenHeroArtworkOverlayRoot');
            overlay.layer = root.layer;
            overlay.parent = root;
            overlay.addComponent(UITransform);
            overlay.addComponent(Graphics);
            this.gardenHeroArtworkOverlayRoot = overlay;
        }

        if (this.gardenHeroArtworkRoot.parent !== host) {
            this.gardenHeroArtworkRoot.layer = host.layer;
            this.gardenHeroArtworkRoot.parent = host;
            this.gardenHeroArtworkRoot.setSiblingIndex(0);
        }
        this.gardenHeroArtworkContentRoot && (this.gardenHeroArtworkContentRoot.layer = host.layer);
        this.gardenHeroArtworkOverlayRoot && (this.gardenHeroArtworkOverlayRoot.layer = host.layer);

        return this.gardenHeroArtworkRoot && this.gardenHeroArtworkContentRoot && this.gardenHeroArtworkOverlayRoot
            ? {
                  root: this.gardenHeroArtworkRoot,
                  content: this.gardenHeroArtworkContentRoot,
                  overlay: this.gardenHeroArtworkOverlayRoot,
              }
            : null;
    }

    private ensureGardenHeroFxRoot(): Node | null {
        const host = this.getGardenHeroArtworkHost();
        if (!this.isComponentAlive() || !this.isNodeAvailable(host)) {
            return null;
        }
        if (!this.isNodeAvailable(this.gardenHeroFxRoot)) {
            this.gardenHeroFxRoot = null;
        }
        if (!this.gardenHeroFxRoot) {
            const fxRoot = new Node('GardenHeroFxRoot');
            fxRoot.layer = host.layer;
            fxRoot.parent = host;
            fxRoot.addComponent(UITransform);
            fxRoot.addComponent(Graphics);
            this.gardenHeroFxRoot = fxRoot;
        }
        if (this.gardenHeroFxRoot.parent !== host) {
            this.gardenHeroFxRoot.layer = host.layer;
            this.gardenHeroFxRoot.parent = host;
        }
        this.gardenHeroFxRoot.setSiblingIndex(Math.max(0, host.children.length - 1));
        return this.gardenHeroFxRoot;
    }

    private ensureDawnYardSpriteNode(key: DawnYardArtKey, frame: SpriteFrame): Node | null {
        if (!this.isComponentAlive()) {
            return null;
        }

        const renderCache = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null);
        const existingNode = renderCache.spriteNodes[key] ?? null;
        if (this.isNodeAvailable(existingNode)) {
            const sprite = existingNode.getComponent(Sprite) ?? null;
            sprite && (sprite.spriteFrame = frame);
            return existingNode;
        }
        renderCache.spriteNodes[key] = undefined;

        const roots = this.ensureGardenHeroArtworkRoots();
        const parent = roots?.content ?? this.getGardenHeroArtworkHost();
        if (!this.isNodeAvailable(parent)) {
            return null;
        }
        const node = new Node(`DawnYardSprite${key}`);
        node.layer = parent.layer;
        node.parent = parent;
        node.addComponent(UITransform);
        node.addComponent(UIOpacity);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        renderCache.spriteNodes[key] = node;
        return node;
    }

    private hideGardenHeroArtwork(): void {
        this.isNodeAvailable(this.gardenHeroArtworkRoot) && (this.gardenHeroArtworkRoot.active = false);
        const fxGraphics = this.gardenHeroFxRoot?.getComponent(Graphics) ?? null;
        fxGraphics?.clear();
    }

    private getDawnYardLayerLayout(key: DawnYardArtKey, variant: 'card' | 'portrait' = 'card'): DawnYardLayerLayout {
        const layout =
            this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null).layerLayout[key] ??
            this.getDefaultGardenThemeAssetBundle().layerLayout[key] ?? {
                xPercent: 50,
                yPercent: 50,
                widthPercent: 1,
                pulseAmount: 0.01,
                hiddenOpacity: 0,
            };
        if (variant === 'card') {
            return layout;
        }
        if (key === 'portraitLine') {
            return { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.015, hiddenOpacity: 0 };
        }
        if (key === 'portraitComplete') {
            return { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.015, hiddenOpacity: 0 };
        }
        const crop = this.getDawnYardPortraitCrop();
        return {
            xPercent: crop.leftPercent + layout.xPercent * crop.widthScale,
            yPercent: crop.bottomPercent + layout.yPercent * crop.heightScale,
            widthPercent: layout.widthPercent * crop.widthScale,
            pulseAmount: layout.pulseAmount,
            hiddenOpacity: key === 'houseComplete' ? 0 : layout.hiddenOpacity,
        };
    }

    private getDawnYardLayerOrder(key: DawnYardArtKey): number {
        return this.getResolvedGardenThemeAssetBundle(this.runtime?.gardenPage.themeId ?? null).layerOrder.indexOf(key);
    }

    private syncGardenHeroAnimation(previousRuntime: HomeRuntimeData | null, nextRuntime: HomeRuntimeData | null): void {
        if (!nextRuntime) {
            this.gardenHeroAnimation = null;
            return;
        }

        const mode = this.resolveGardenHeroAnimMode(nextRuntime);
        if (!mode || !this.isDawnYardTheme(nextRuntime.gardenPage.themeId)) {
            this.gardenHeroAnimation = null;
            return;
        }

        const previousMode = previousRuntime ? this.resolveGardenHeroAnimMode(previousRuntime) : null;
        const sameTheme = previousRuntime?.gardenPage.themeId === nextRuntime.gardenPage.themeId;
        const toNodeCount = nextRuntime.gardenPage.litNodeCount;
        let fromNodeCount = toNodeCount;
        let durationMs = 0;

        if (mode === 'showcase') {
            fromNodeCount = 0;
            durationMs = 1680;
        } else if (mode === 'garden') {
            fromNodeCount =
                previousMode === 'garden' && sameTheme
                    ? Math.min(toNodeCount, previousRuntime?.gardenPage.litNodeCount ?? toNodeCount)
                    : Math.max(0, toNodeCount - 1);
            durationMs = fromNodeCount < toNodeCount ? 760 : 0;
        }

        const key = `${mode}:${nextRuntime.currentPage}:${nextRuntime.codex.activeTab}:${nextRuntime.gardenPage.themeId}:${fromNodeCount}:${toNodeCount}:${nextRuntime.gardenPage.placedSlotCount}`;
        if (this.gardenHeroAnimation?.key === key) {
            return;
        }

        this.gardenHeroAnimation = {
            key,
            mode,
            fromNodeCount,
            toNodeCount,
            startedAt: Date.now(),
            durationMs,
        };
    }

    private resolveGardenHeroAnimMode(runtime: HomeRuntimeData): GardenHeroAnimMode | null {
        if (runtime.currentPage === 'home') {
            return 'garden';
        }
        if (runtime.currentPage === 'garden') {
            return 'garden';
        }
        if (runtime.currentPage === 'inventory') {
            return 'garden';
        }
        if (runtime.currentPage === 'showcase') {
            return 'showcase';
        }
        if (runtime.currentPage === 'codex' && runtime.codex.activeTab === 'garden' && this.rewardPreviewRoot?.active) {
            return 'codex';
        }
        return null;
    }

    private resolveGardenRevealProgress(mode: GardenHeroAnimMode): number {
        if (!this.runtime) {
            return 0;
        }

        if (mode === 'showcase') {
            if (this.showcaseViewMode === 'complete') {
                return this.runtime.gardenPage.totalNodeCount;
            }
            if (this.showcaseViewMode === 'replay') {
                return this.getShowcasePlaybackState(this.runtime.gardenPage).currentHead;
            }
            return this.runtime.gardenPage.litNodeCount;
        }

        const fallback = this.runtime.gardenPage.litNodeCount;
        const animation = this.gardenHeroAnimation;
        if (!animation || animation.mode !== mode || animation.toNodeCount !== fallback || animation.durationMs <= 0) {
            return fallback;
        }

        const elapsed = Date.now() - animation.startedAt;
        const t = this.clamp01(elapsed / animation.durationMs);
        return animation.fromNodeCount + (animation.toNodeCount - animation.fromNodeCount) * this.easeOutCubic(t);
    }

    private resolveNodePresence(revealProgress: number, index: number): number {
        return this.clamp01(revealProgress - index);
    }

    private getGardenPoint(rect: RectLayout, xPercent: number, yPercent: number): { x: number; y: number } {
        return {
            x: rect.x + rect.width * (xPercent / 100),
            y: rect.y + rect.height * (1 - yPercent / 100),
        };
    }

    private getGardenTopLeftPoint(rect: RectLayout, xPercent: number, yPercentTop: number): { x: number; y: number } {
        return {
            x: rect.x + rect.width * (xPercent / 100),
            y: rect.y + rect.height * (1 - yPercentTop / 100),
        };
    }

    private drawGardenGlow(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        radiusX: number,
        radiusY: number,
        color: Color,
        strength: number,
    ): void {
        graphics.fillColor = this.withAlpha(color, strength);
        graphics.ellipse(centerX, centerY, radiusX, radiusY);
        graphics.fill();
    }

    private withAlpha(color: Color, alphaScale: number): Color {
        return new Color(color.r, color.g, color.b, Math.round(color.a * this.clamp01(alphaScale)));
    }

    private clamp01(value: number): number {
        return Math.max(0, Math.min(1, value));
    }

    private easeOutCubic(value: number): number {
        const t = this.clamp01(value);
        return 1 - Math.pow(1 - t, 3);
    }

    private easeOutBack(value: number): number {
        const t = this.clamp01(value);
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }

    private getGardenPulse(base: number, amplitude: number): number {
        return this.clamp01(base + (0.5 + Math.sin(Date.now() / 320) * 0.5) * amplitude);
    }

    private getPrototypeSafeTopOffset(canvasWidth: number, canvasHeight: number, prototypeScale: number): number {
        const aspectRatio = canvasHeight / Math.max(1, canvasWidth);
        if (aspectRatio >= 2.08) {
            return 52 * prototypeScale;
        }
        if (aspectRatio >= 1.95) {
            return 30 * prototypeScale;
        }
        return 0;
    }

    private getGardenHeroPrototypeLayout(size: { width: number; height: number }): {
        unit: number;
        artRect: RectLayout;
        actionX: number;
        replayY: number;
        showcaseY: number;
        progressRowY: number;
        progressRowHeight: number;
        progressBarY: number;
        bottleX: number;
        bottleY: number;
        bottleWidth: number;
        bottleHeight: number;
        progressBarWidth: number;
    } {
        const unit = Math.min(size.width / 357, size.height / 392);
        const isGardenPage = this.runtime?.currentPage === 'garden';
        const actionTopInset = isGardenPage ? 14 * unit : 14 * unit;
        const actionHeight = isGardenPage ? 24 * unit : 28 * unit;
        const artTop = isGardenPage ? 56 * unit : 104 * unit;
        const progressRowHeight = isGardenPage ? 40 * unit : 46 * unit;
        const progressGap = isGardenPage ? 10 * unit : 14 * unit;
        const progressLabelGap = isGardenPage ? 28 * unit : 16 * unit;
        const progressBarHeight = isGardenPage ? 8 * unit : 9 * unit;
        const heroBottomInset = isGardenPage ? 8 * unit : 22 * unit;
        const fixedBottomUsage =
            progressGap + progressRowHeight + progressLabelGap + progressBarHeight + heroBottomInset;
        const artHeight = isGardenPage
            ? Math.max(336 * unit, size.height - artTop - fixedBottomUsage)
            : 196 * unit;
        const artRect: RectLayout = {
            x: -size.width / 2 + 14 * unit,
            y: size.height / 2 - artTop - artHeight,
            width: size.width - 28 * unit,
            height: artHeight,
        };
        const progressBarWidth = artRect.width - (isGardenPage ? 78 * unit : 86 * unit) - 8 * unit;
        const progressRowY = artRect.y - progressGap - progressRowHeight;
        const progressBarY = progressRowY - progressLabelGap;
        return {
            unit,
            artRect,
            actionX: size.width / 2 - (isGardenPage ? 80 * unit : 84 * unit),
            replayY: size.height / 2 - actionTopInset - actionHeight,
            showcaseY: size.height / 2 - (actionTopInset + (isGardenPage ? 28 * unit : 30 * unit)) - actionHeight,
            progressRowY,
            progressRowHeight,
            progressBarY,
            bottleX: artRect.x + progressBarWidth + 8 * unit,
            bottleY: progressRowY + progressRowHeight - (isGardenPage ? 62 * unit : 68 * unit),
            bottleWidth: isGardenPage ? 78 * unit : 86 * unit,
            bottleHeight: isGardenPage ? 62 * unit : 68 * unit,
            progressBarWidth,
        };
    }

    private getGardenBottleSunSpots(count: number): Array<{ x: number; y: number }> {
        const clampedCount = Math.max(0, Math.min(6, count));
        const rows: Array<Array<{ x: number; y: number }>> = [
            [
                { x: 0.35, y: 0.28 },
                { x: 0.65, y: 0.28 },
            ],
            [
                { x: 0.26, y: 0.48 },
                { x: 0.5, y: 0.5 },
                { x: 0.74, y: 0.48 },
            ],
            [{ x: 0.5, y: 0.7 }],
        ];
        const result: Array<{ x: number; y: number }> = [];
        for (const row of rows) {
            for (const spot of row) {
                if (result.length >= clampedCount) {
                    return result;
                }
                result.push(spot);
            }
        }
        return result;
    }

    private getGardenBottleVisibleSunCount(): number {
        if (!this.runtime) {
            return 0;
        }
        const releaseCost = this.isGardenSunReleaseActive() ? this.gardenSunReleaseValue : 0;
        return Math.max(0, Math.min(6, this.runtime.totalSunshine - releaseCost));
    }

    private isGardenSunReleaseActive(): boolean {
        return this.gardenSunReleaseParticles.length > 0 && Date.now() - this.gardenSunReleaseStartedAt <= this.gardenSunReleaseDurationMs + 120;
    }

    private getGardenSunReleaseTargetRect(): RectLayout | null {
        if (!this.runtime) {
            return null;
        }
        const nextNodeIndex = this.runtime.gardenPage.nodeSummaries.findIndex((entry) => entry.next);
        if (nextNodeIndex < 0) {
            return null;
        }
        const key = this.getResolvedGardenThemeAssetBundle(this.runtime.gardenPage.themeId).manifest.showcaseElementOrder[nextNodeIndex] ?? null;
        if (!key) {
            return null;
        }
        const artRect = this.getGardenHeroPrototypeLayout(this.getNodeSize(this.gardenHeroRoot!)).artRect;
        const bounds = this.getDawnYardNodeBounds(key);
        return {
            x: artRect.x + artRect.width * bounds.left,
            y: artRect.y + artRect.height * bounds.top,
            width: artRect.width * (bounds.right - bounds.left),
            height: artRect.height * (bounds.bottom - bounds.top),
        };
    }

    private triggerGardenSunReleaseAnimation(cost: number): void {
        if (!this.gardenHeroRoot || !this.runtime || cost <= 0) {
            return;
        }
        const size = this.getNodeSize(this.gardenHeroRoot);
        const layout = this.getGardenHeroPrototypeLayout(size);
        const targetRect = this.getGardenSunReleaseTargetRect();
        if (!targetRect) {
            return;
        }

        const bottleCardX = layout.bottleX + 2 * layout.unit;
        const bottleCardY = layout.bottleY + layout.bottleHeight - 5 * layout.unit - 50 * layout.unit;
        const bottleWidthInner = 38 * layout.unit;
        const bottleHeightInner = 50 * layout.unit;
        const bodyX = bottleCardX + bottleWidthInner * 0.08;
        const bodyY = bottleCardY;
        const bodyWidth = bottleWidthInner * 0.84;
        const bodyHeight = bottleHeightInner * 0.73;
        const mouthX = bottleCardX + bottleWidthInner * 0.5;
        const mouthY = bottleCardY + bottleHeightInner * 0.84;
        const releaseCount = Math.max(1, Math.min(3, cost));
        const durationMs = 720;
        const particles: GardenSunReleaseParticle[] = [];
        for (let index = 0; index < releaseCount; index += 1) {
            const spread = releaseCount === 1 ? 0 : (index - (releaseCount - 1) / 2) / Math.max(1, releaseCount - 1);
            const startX = mouthX + spread * bodyWidth * 0.12;
            const startY = mouthY - Math.abs(spread) * 2 * layout.unit;
            const endX = targetRect.x + targetRect.width * (0.5 + spread * 0.12);
            const endY = targetRect.y + targetRect.height * (0.42 - Math.abs(spread) * 0.06);
            particles.push({
                startX,
                startY,
                controlX: (startX + endX) / 2 + spread * 18 * layout.unit,
                controlY: Math.max(targetRect.y - 18 * layout.unit, startY - 40 * layout.unit - Math.abs(spread) * 10 * layout.unit),
                endX,
                endY,
                startedAt: Date.now() + index * 70,
                durationMs: durationMs - index * 40,
                size: Math.max(4.8 * layout.unit, 6.8 * layout.unit - index * 0.5 * layout.unit),
                seed: index * 0.91 + cost * 0.27,
            });
        }
        this.gardenSunReleaseParticles = particles;
        this.gardenSunReleaseValue = cost;
        this.gardenSunReleaseStartedAt = Date.now();
        this.gardenSunReleaseDurationMs = durationMs;
    }

    private drawGardenSunReleaseFx(): void {
        const fxRoot = this.ensureGardenHeroFxRoot();
        const graphics = fxRoot?.getComponent(Graphics) ?? null;
        if (!graphics || !this.gardenHeroRoot) {
            return;
        }
        graphics.clear();
        if (!this.runtime || this.gardenSunReleaseParticles.length === 0) {
            return;
        }

        const now = Date.now();
        let activeCount = 0;
        this.gardenSunReleaseParticles.forEach((particle) => {
            const rawT = (now - particle.startedAt) / particle.durationMs;
            if (rawT < 0) {
                activeCount += 1;
                return;
            }
            if (rawT > 1.08) {
                return;
            }
            activeCount += 1;
            const t = this.clamp01(rawT);
            const inv = 1 - t;
            const x = inv * inv * particle.startX + 2 * inv * t * particle.controlX + t * t * particle.endX;
            const y = inv * inv * particle.startY + 2 * inv * t * particle.controlY + t * t * particle.endY;
            const alpha = 1 - Math.max(0, t - 0.78) / 0.22;
            for (let step = 3; step >= 1; step -= 1) {
                const trailT = Math.max(0, t - step * 0.09);
                const trailInv = 1 - trailT;
                const trailX = trailInv * trailInv * particle.startX + 2 * trailInv * trailT * particle.controlX + trailT * trailT * particle.endX;
                const trailY = trailInv * trailInv * particle.startY + 2 * trailInv * trailT * particle.controlY + trailT * trailT * particle.endY;
                graphics.fillColor = new Color(255, 220, 114, Math.round((62 - step * 12) * alpha));
                graphics.circle(trailX, trailY, particle.size * (0.34 + step * 0.09));
                graphics.fill();
            }
            this.drawMiniSunshineGlyph(
                graphics,
                x,
                y,
                particle.size * (0.92 + Math.sin(now / 240 + particle.seed) * 0.08),
                now / 900 + particle.seed,
            );
            if (t >= 0.88) {
                graphics.fillColor = new Color(255, 242, 174, Math.round(96 * alpha));
                graphics.circle(particle.endX, particle.endY, particle.size * (0.95 + (t - 0.88) * 1.9));
                graphics.fill();
            }
        });

        if (activeCount === 0) {
            this.gardenSunReleaseParticles = [];
            this.gardenSunReleaseValue = 0;
            this.gardenSunReleaseDurationMs = 0;
            graphics.clear();
        }
    }

    private drawTabsCard(): void {
        if (!this.chapterTabsRoot || !this.runtime) {
            return;
        }

        const graphics = this.chapterTabsRoot.getComponent(Graphics) ?? this.chapterTabsRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.chapterTabsRoot);
        graphics.clear();
        this.hideGardenThemePreviewSprites();
        this.gardenThemeRects = [];

        if (this.runtime.currentPage === 'garden') {
            const unit = Math.min(size.width / 357, size.height / 82);
            const metric = this.getGardenCardMetric(size.width);
            const entries = this.runtime.codex.gardenEntries;
            const gap = 8 * unit;
            const inset = 0;
            const cardWidth = (size.width - gap * 2) / 3;
            const cardHeight = size.height;
            const previewInsetX = metric.inset;
            const previewTop = 7 * unit;
            const previewHeight = Math.min(metric.previewHeight, 35 * unit);
            const previewY = cardHeight / 2 - previewTop - previewHeight;
            let cursor = -size.width / 2 + inset;
            entries.slice(0, 3).forEach((entry, index) => {
                const isSelected = index === this.runtime?.gardenPage.selectedIndex;
                const fill = isSelected ? new Color(255, 250, 243, 255) : entry.unlocked ? new Color(255, 252, 248, 255) : new Color(246, 242, 234, 255);
                const stroke = isSelected ? new Color(224, 178, 63, 228) : new Color(229, 221, 206, 220);
                this.fillRoundRect(graphics, cursor, -cardHeight / 2, cardWidth, cardHeight, 20 * unit, fill, stroke);
                this.drawGardenThemePreview(
                    graphics,
                    entry.themeId,
                    cursor + previewInsetX,
                    previewY,
                    cardWidth - previewInsetX * 2,
                    previewHeight,
                    12 * unit,
                    entry.unlocked,
                    entry.litNodeCount,
                    entry.totalNodeCount,
                );
                if (isSelected) {
                    this.fillRoundRect(
                        graphics,
                        cursor + cardWidth - 17 * unit,
                        cardHeight / 2 - 17 * unit,
                        9 * unit,
                        9 * unit,
                        4.5 * unit,
                        COLORS.warning,
                        new Color(0, 0, 0, 0),
                    );
                }
                this.gardenThemeRects.push({
                    index,
                    rect: {
                        x: cursor + size.width / 2,
                        y: 0,
                        width: cardWidth,
                        height: cardHeight,
                    },
                    unlocked: entry.unlocked,
                });
                cursor += cardWidth + gap;
            });
            this.tabRects = [];
            return;
        }

        if (this.runtime.currentPage === 'codex') {
            const unit = Math.min(size.width / 357, size.height / 38);
            const tabGap = 10 * unit;
            const tabWidth = (size.width - tabGap) / 2;
            const tabHeight = 38 * unit;
            this.codexTabRects = [];
            (['flower', 'garden'] as CodexHeroTabKey[]).forEach((key, index) => {
                const x = -size.width / 2 + index * (tabWidth + tabGap);
                const active = this.runtime?.codex.activeTab === key;
                this.fillRoundRect(
                    graphics,
                    x,
                    -tabHeight / 2,
                    tabWidth,
                    tabHeight,
                    19 * unit,
                    active ? (key === 'flower' ? new Color(255, 232, 217, 255) : new Color(255, 241, 204, 255)) : new Color(244, 240, 232, 255),
                    active ? (key === 'flower' ? new Color(227, 176, 156, 228) : new Color(223, 197, 116, 228)) : COLORS.border,
                );
                this.codexTabRects.push({
                    key,
                    rect: {
                        x: x + size.width / 2,
                        y: size.height / 2 - tabHeight / 2,
                        width: tabWidth,
                        height: tabHeight,
                    },
                });
            });
            this.tabRects = [];
            return;
        }

        if (this.runtime.currentPage === 'home') {
            const hitWidth = 176;
            const hitHeight = 44;
            const gap = 12;
            const chipWidth = (hitWidth - gap) / 2;
            const chipTop = 10;
            this.tabRects = [];
            ([
                { key: 'challenge' as HomeTabKey, locked: !this.runtime.challenge.unlocked },
                { key: 'garden' as HomeTabKey, locked: false },
            ]).forEach((tab, index) => {
                const x = index * (chipWidth + gap);
                this.tabRects.push({
                    key: tab.key,
                    rect: {
                        x,
                        y: chipTop,
                        width: chipWidth,
                        height: hitHeight,
                    },
                    locked: tab.locked,
                });
            });
            return;
        }

        graphics.fillColor = new Color(255, 252, 246, 192);
        graphics.roundRect(-size.width / 2, -size.height / 2, size.width, size.height, 28);
        graphics.fill();

        const gap = 12;
        const chipWidth = (size.width - 36 - gap) / 2;
        const chipHeight = size.height - 18;
        const tabs: Array<{ key: HomeTabKey; locked: boolean; fill: Color }> = [
            { key: 'challenge', locked: !this.runtime.challenge.unlocked, fill: this.runtime.challenge.unlocked ? COLORS.warning : new Color(235, 231, 223, 255) },
            { key: 'garden', locked: false, fill: COLORS.accentGreen },
        ];

        this.tabRects = [];
        let cursor = -size.width / 2 + 18;
        tabs.forEach((tab) => {
            this.fillRoundRect(graphics, cursor, -chipHeight / 2, chipWidth, chipHeight, chipHeight / 2, tab.fill, COLORS.border);
            this.tabRects.push({
                key: tab.key,
                rect: {
                    x: cursor + size.width / 2,
                    y: size.height / 2 - chipHeight / 2,
                    width: chipWidth,
                    height: chipHeight,
                },
                locked: tab.locked,
            });
            cursor += chipWidth + gap;
        });
    }

    private drawGardenThemePreview(
        graphics: Graphics,
        themeId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        unlocked: boolean,
        litNodeCount = 0,
        totalNodeCount = 0,
    ): void {
        const alpha = unlocked ? 1 : 0.58;
        const tint = (color: Color): Color => this.withAlpha(color, alpha);
        const hasSpritePreview =
            this.isDawnYardTheme(themeId)
                ? this.syncCurrentGardenThemePreviewSprite(themeId, x, y, width, height, radius, unlocked)
                : this.syncGardenThemePreviewSprite(themeId, x, y, width, height, radius, unlocked, litNodeCount, totalNodeCount);
        this.fillRoundRect(graphics, x, y, width, height, radius, tint(new Color(250, 246, 236, 255)), new Color(0, 0, 0, 0));

        if (hasSpritePreview) {
            return;
        }

        if (this.isDawnYardTheme(themeId)) {
            graphics.fillColor = tint(new Color(244, 241, 232, 255));
            graphics.roundRect(x, y, width, height, radius);
            graphics.fill();
            graphics.fillColor = tint(new Color(222, 235, 204, 255));
            graphics.ellipse(x + width * 0.54, y + height * 0.82, width * 0.38, height * 0.16);
            graphics.fill();

            graphics.fillColor = tint(new Color(251, 248, 241, 255));
            graphics.roundRect(x + width * 0.06, y + height * 0.18, width * 0.24, height * 0.46, 4);
            graphics.fill();
            graphics.strokeColor = tint(new Color(193, 185, 171, 220));
            graphics.lineWidth = 1.1;
            graphics.moveTo(x + width * 0.06, y + height * 0.32);
            graphics.lineTo(x + width * 0.30, y + height * 0.18);
            graphics.lineTo(x + width * 0.32, y + height * 0.32);
            graphics.stroke();
            graphics.roundRect(x + width * 0.11, y + height * 0.34, width * 0.12, height * 0.16, 3);
            graphics.stroke();

            graphics.strokeColor = tint(new Color(137, 158, 95, 220));
            graphics.moveTo(x + width * 0.29, y + height * 0.2);
            graphics.bezierCurveTo(x + width * 0.34, y + height * 0.35, x + width * 0.36, y + height * 0.54, x + width * 0.38, y + height * 0.82);
            graphics.stroke();
            graphics.fillColor = tint(new Color(176, 202, 118, 255));
            [
                [0.33, 0.34],
                [0.35, 0.48],
                [0.37, 0.6],
            ].forEach(([fx, fy]) => {
                graphics.ellipse(x + width * fx, y + height * fy, width * 0.03, height * 0.05);
                graphics.fill();
            });

            graphics.strokeColor = tint(new Color(163, 120, 72, 220));
            graphics.moveTo(x + width * 0.48, y + height * 0.82);
            graphics.lineTo(x + width * 0.52, y + height * 0.44);
            graphics.lineTo(x + width * 0.58, y + height * 0.82);
            graphics.moveTo(x + width * 0.50, y + height * 0.54);
            graphics.lineTo(x + width * 0.56, y + height * 0.54);
            graphics.stroke();
            graphics.fillColor = tint(new Color(247, 244, 237, 255));
            graphics.roundRect(x + width * 0.505, y + height * 0.44, width * 0.06, height * 0.16, 2);
            graphics.fill();

            graphics.strokeColor = tint(new Color(206, 201, 189, 220));
            graphics.moveTo(x + width * 0.50, y + height * 0.82);
            graphics.bezierCurveTo(x + width * 0.58, y + height * 0.72, x + width * 0.64, y + height * 0.62, x + width * 0.76, y + height * 0.82);
            graphics.stroke();
            return;
        }

        if (themeId === 'terrace-house') {
            graphics.fillColor = tint(new Color(255, 239, 225, 255));
            graphics.roundRect(x, y, width, height, radius);
            graphics.fill();
            graphics.fillColor = tint(new Color(241, 208, 170, 255));
            graphics.ellipse(x + width * 0.52, y + height * 0.18, width * 0.42, height * 0.2);
            graphics.fill();
            graphics.fillColor = tint(new Color(192, 147, 113, 255));
            graphics.roundRect(x + width * 0.14, y + height * 0.5, width * 0.72, height * 0.16, 4);
            graphics.fill();
            graphics.fillColor = tint(new Color(255, 216, 96, 255));
            [0.3, 0.39, 0.48, 0.57, 0.66].forEach((ratio) => {
                graphics.circle(x + width * ratio, y + height * 0.22, 2.2);
                graphics.fill();
            });
            graphics.fillColor = tint(new Color(157, 201, 116, 255));
            graphics.roundRect(x + width * 0.16, y + height * 0.4, width * 0.16, height * 0.12, 4);
            graphics.fill();
            graphics.roundRect(x + width * 0.56, y + height * 0.38, width * 0.18, height * 0.12, 4);
            graphics.fill();
            graphics.fillColor = tint(new Color(187, 215, 237, 255));
            graphics.ellipse(x + width * 0.78, y + height * 0.58, width * 0.1, height * 0.12);
            graphics.fill();
            return;
        }

        graphics.fillColor = tint(new Color(220, 239, 252, 255));
        graphics.roundRect(x, y, width, height, radius);
        graphics.fill();
        graphics.fillColor = tint(new Color(181, 215, 236, 255));
        graphics.ellipse(x + width * 0.5, y + height * 0.78, width * 0.42, height * 0.16);
        graphics.fill();
        graphics.strokeColor = tint(new Color(150, 187, 212, 220));
        graphics.lineWidth = 1.1;
        graphics.arc(x + width * 0.44, y + height * 0.6, width * 0.1, Math.PI, 0, false);
        graphics.arc(x + width * 0.58, y + height * 0.6, width * 0.12, Math.PI, 0, false);
        graphics.stroke();
        graphics.fillColor = tint(new Color(255, 235, 155, 255));
        [0.34, 0.43, 0.52, 0.61, 0.7].forEach((ratio) => {
            graphics.circle(x + width * ratio, y + height * 0.2, 2.1);
            graphics.fill();
        });
        graphics.strokeColor = tint(new Color(183, 214, 234, 220));
        graphics.moveTo(x + width * 0.2, y + height * 0.76);
        graphics.lineTo(x + width * 0.3, y + height * 0.56);
        graphics.lineTo(x + width * 0.42, y + height * 0.76);
        graphics.moveTo(x + width * 0.62, y + height * 0.76);
        graphics.lineTo(x + width * 0.74, y + height * 0.52);
        graphics.lineTo(x + width * 0.84, y + height * 0.76);
        graphics.stroke();
    }

    private syncCurrentGardenThemePreviewSprite(
        themeId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        unlocked: boolean,
    ): boolean {
        if (!this.chapterTabsRoot || !this.isDawnYardTheme(themeId)) {
            return false;
        }

        this.ensureDawnYardFramesLoaded(themeId);
        const renderCache = this.getGardenThemeRenderCache(themeId);
        if (!renderCache.framesReady) {
            return false;
        }

        const frame = renderCache.spriteFrames.houseComplete ?? renderCache.spriteFrames.portraitComplete ?? null;
        if (!frame) {
            return false;
        }

        const clipNode = this.ensureGardenThemePreviewClipNode(themeId, x, y, width, height, radius);
        if (!clipNode) {
            return false;
        }

        const spriteNode = this.ensureGardenThemePreviewSpriteNode(`${themeId}-current`, clipNode, frame);
        if (!spriteNode) {
            return false;
        }

        this.layoutGardenThemePreviewSprite(spriteNode, frame, width, height, unlocked ? 255 : 148);
        return true;
    }

    private syncGardenThemePreviewSprite(
        themeId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        unlocked: boolean,
        litNodeCount: number,
        totalNodeCount: number,
    ): boolean {
        void themeId;
        void x;
        void y;
        void width;
        void height;
        void radius;
        void unlocked;
        void litNodeCount;
        void totalNodeCount;
        // Theme previews should stay procedural here so the cards read as native UI,
        // not as pasted screenshots mixed with labels.
        return false;
    }

    private ensureGardenThemePreviewClipNode(
        themeId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
    ): Node | null {
        if (!this.chapterTabsRoot) {
            return null;
        }

        let node = this.gardenThemePreviewNodes[themeId] ?? null;
        if (!this.isNodeAvailable(node)) {
            node = new Node(`GardenThemePreview${themeId}`);
            node.layer = this.chapterTabsRoot.layer;
            node.parent = this.chapterTabsRoot;
            node.addComponent(UITransform);
            const mask = node.addComponent(Mask);
            mask.type = Mask.Type.GRAPHICS_RECT;
            this.gardenThemePreviewNodes[themeId] = node;
        }

        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(width, height);
        node.setPosition(x + width / 2, y + height / 2, 0);
        node.setSiblingIndex(40);
        node.active = true;
        const mask = node.getComponent(Mask);
        if (mask) {
            mask.type = Mask.Type.GRAPHICS_RECT;
            const graphics = node.getComponent(Graphics) ?? node.addComponent(Graphics);
            graphics.clear();
            graphics.fillColor = new Color(255, 255, 255, 255);
            graphics.roundRect(-width / 2, -height / 2, width, height, radius);
            graphics.fill();
        }
        return node;
    }

    private ensureGardenThemePreviewSpriteNode(key: string, parent: Node, frame: SpriteFrame): Node | null {
        let node = this.gardenThemePreviewNodes[key] ?? null;
        if (!this.isNodeAvailable(node)) {
            node = new Node(`GardenThemePreviewSprite${key}`);
            node.layer = parent.layer;
            node.parent = parent;
            node.addComponent(UITransform);
            node.addComponent(UIOpacity);
            const sprite = node.addComponent(Sprite);
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;
            this.gardenThemePreviewNodes[key] = node;
        }

        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        node.active = true;
        return node;
    }

    private layoutGardenThemePreviewSprite(node: Node, frame: SpriteFrame, width: number, height: number, opacity: number): void {
        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const opacityComponent = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const runtimeFrame = frame as SpriteFrame & { originalSize?: { width: number; height: number } };
        const runtimeRect = frame.rect as unknown as { width: number; height: number };
        const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
        const sourceWidth = Math.max(1, rawSize.width);
        const sourceHeight = Math.max(1, rawSize.height);
        const cropRect = this.getDawnYardGardenThumbnailViewport(sourceWidth, sourceHeight);
        const scale = Math.min(width / cropRect.width, height / cropRect.height);
        const drawWidth = sourceWidth * scale;
        const drawHeight = sourceHeight * scale;
        const cropCenterX = cropRect.x + cropRect.width / 2;
        const cropCenterY = cropRect.y + cropRect.height / 2;
        const nodeX = (sourceWidth / 2 - cropCenterX) * scale;
        const nodeY = (cropCenterY - sourceHeight / 2) * scale;
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        transform.setContentSize(drawWidth, drawHeight);
        node.setPosition(nodeX, nodeY, 0);
        node.setScale(1, 1, 1);
        opacityComponent.opacity = opacity;
    }

    private getDawnYardGardenThumbnailViewport(sourceWidth: number, sourceHeight: number): RectLayout {
        const targetAspect = 325 / 172;
        const sourceAspect = sourceWidth / Math.max(1, sourceHeight);
        if (sourceAspect >= targetAspect) {
            const cropWidth = sourceHeight * targetAspect * 0.86;
            return {
                x: (sourceWidth - cropWidth) / 2,
                y: sourceHeight * 0.02,
                width: cropWidth,
                height: sourceHeight * 0.92,
            };
        }
        const cropHeight = (sourceWidth / targetAspect) * 0.86;
        const topAlignedY = Math.max(0, (sourceHeight - cropHeight) * 0.16);
        return {
            x: 0,
            y: topAlignedY,
            width: sourceWidth,
            height: cropHeight,
        };
    }

    private hideGardenThemePreviewSprites(): void {
        Object.values(this.gardenThemePreviewNodes).forEach((node) => {
            this.isNodeAvailable(node) && (node!.active = false);
        });
    }

    private drawLevelRailCard(): void {
        if (!this.levelRailRoot || !this.runtime) {
            return;
        }

        const graphics = this.levelRailRoot.getComponent(Graphics) ?? this.levelRailRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.levelRailRoot);
        graphics.clear();
        this.leaderboardEntryRects = [];
        this.codexGardenThemeRects = [];
        this.inventoryItemRects = this.inventoryItemRects.filter((entry) => entry.root !== 'levelRail');

        if (this.runtime.currentPage === 'home') {
            const unit = size.width / 154;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, new Color(255, 252, 247, 255), COLORS.border);
            graphics.strokeColor = new Color(187, 154, 96, 255);
            graphics.lineWidth = Math.max(1.5, 2 * unit);
            graphics.moveTo(size.width / 2 - 28 * unit, -6 * unit);
            graphics.lineTo(size.width / 2 - 14 * unit, 0);
            graphics.lineTo(size.width / 2 - 28 * unit, 6 * unit);
            graphics.stroke();
            return;
        }

        if (this.runtime.currentPage === 'garden') {
            const layout = this.getGardenLevelCardLayout(size);
            const unit = layout.unit;
            const dividerY = size.height / 2 - layout.dividerY;
            const sunX = layout.sunCenterX - size.width / 2;
            const sunY = size.height / 2 - layout.sunCenterY;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 22 * unit, new Color(255, 250, 243, 255), COLORS.border);
            this.fillLayoutRect(graphics, size.width, size.height, layout.contentRect, 14 * unit, new Color(255, 249, 241, 255), new Color(0, 0, 0, 0));
            graphics.strokeColor = new Color(241, 230, 210, 210);
            graphics.lineWidth = Math.max(0.9, 1.1 * unit);
            graphics.moveTo(layout.contentRect.x + 12 * unit - size.width / 2, dividerY);
            graphics.lineTo(layout.contentRect.x + layout.contentRect.width - 12 * unit - size.width / 2, dividerY);
            graphics.stroke();
            graphics.fillColor = new Color(255, 196, 68, 255);
            graphics.circle(sunX, sunY, 4.8 * unit);
            graphics.fill();
            graphics.fillColor = new Color(255, 232, 126, 255);
            graphics.circle(sunX, sunY, 2.8 * unit);
            graphics.fill();
            graphics.strokeColor = new Color(222, 164, 43, 255);
            graphics.lineWidth = Math.max(1.1, 1.2 * unit);
            for (let index = 0; index < 8; index += 1) {
                const angle = (Math.PI * 2 * index) / 8;
                const inner = 6.1 * unit;
                const outer = 8.5 * unit;
                graphics.moveTo(sunX + Math.cos(angle) * inner, sunY + Math.sin(angle) * inner);
                graphics.lineTo(sunX + Math.cos(angle) * outer, sunY + Math.sin(angle) * outer);
            }
            graphics.stroke();
            this.drawSecondaryActionButton(
                graphics,
                layout.buttonRect.x - size.width / 2,
                size.height / 2 - layout.buttonRect.y - layout.buttonRect.height,
                layout.buttonRect.width,
                layout.buttonRect.height,
                14 * unit,
                new Color(255, 227, 167, 255),
                new Color(228, 178, 72, 236),
                true,
            );
            return;
        }

        if (this.runtime.currentPage === 'showcase') {
            const progress = this.getShowcaseVisualProgress(this.runtime.gardenPage);
            const unit = Math.min(size.width / 357, size.height / 126);
            const innerInset = 18 * unit;
            const chipWidth = 76 * unit;
            const chipHeight = 24 * unit;
            const chipTop = 12 * unit;
            const topSectionY = 12 * unit;
            const topSectionHeight = 34 * unit;
            const middleSectionY = 52 * unit;
            const middleSectionHeight = 30 * unit;
            const bottomSectionY = 90 * unit;
            const bottomSectionHeight = 36 * unit;
            const barTop = 76 * unit;
            const barHeight = 8 * unit;
            const actionGap = 10 * unit;
            const actionHeight = 30 * unit;
            const actionTop = size.height - 14 * unit - actionHeight;
            const buttonWidth = (size.width - innerInset * 2 - actionGap * 2) / 3;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 28, new Color(255, 251, 246, 255), COLORS.border);
            this.fillRoundRect(
                graphics,
                -size.width / 2 + innerInset,
                size.height / 2 - barTop - barHeight,
                size.width - innerInset * 2,
                barHeight,
                4 * unit,
                new Color(241, 233, 211, 255),
                new Color(0, 0, 0, 0),
            );
            graphics.fillColor = COLORS.success;
            graphics.roundRect(
                -size.width / 2 + innerInset,
                size.height / 2 - barTop - barHeight,
                Math.max(18 * unit, (size.width - innerInset * 2) * progress),
                barHeight,
                4 * unit,
            );
            graphics.fill();
            const buttons: Array<{ key: ShowcaseActionKey; fill: Color; stroke: Color }> = [
                {
                    key: 'complete',
                    fill: this.showcaseViewMode === 'current' ? new Color(255, 231, 176, 255) : new Color(255, 240, 207, 255),
                    stroke: new Color(236, 205, 135, 228),
                },
                { key: 'replay', fill: new Color(233, 251, 226, 255), stroke: new Color(189, 221, 160, 220) },
                { key: 'return', fill: new Color(244, 240, 232, 255), stroke: COLORS.border },
            ];
            this.showcaseActionRects = [];
            buttons.forEach((button, index) => {
                const x = -size.width / 2 + innerInset + index * (buttonWidth + actionGap);
                const buttonY = size.height / 2 - actionTop - actionHeight;
                this.fillRoundRect(
                    graphics,
                    x - 2 * unit,
                    size.height / 2 - bottomSectionY - bottomSectionHeight,
                    buttonWidth + 4 * unit,
                    bottomSectionHeight,
                    18 * unit,
                    new Color(255, 252, 246, 255),
                    new Color(239, 231, 220, 160),
                );
                this.drawSecondaryActionButton(graphics, x, buttonY, buttonWidth, actionHeight, 16 * unit, button.fill, button.stroke, index === 0);
                this.showcaseActionRects.push({
                    key: button.key,
                    rect: {
                        x: x + size.width / 2,
                        y: actionTop,
                        width: buttonWidth,
                        height: actionHeight,
                    },
                });
            });
            return;
        }

        if (this.runtime.currentPage === 'inventory') {
            this.drawInventoryItemGrid(graphics, size, 'levelRail', 0);
            return;
        }

        if (this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'flower') {
            this.drawCodexFlowerCollectionCard(graphics, size);
            return;
        }

        if (this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden') {
            const unit = size.width / 648;
            const entries = this.runtime.codex.gardenEntries;
            const inset = 14 * unit;
            const gap = 10 * unit;
            const cardWidth = (size.width - inset * 2 - gap * 2) / 3;
            const cardHeight = 64 * unit;
            let cursor = -size.width / 2 + inset;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, new Color(255, 250, 245, 255), COLORS.border);
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 18 * unit, 84 * unit, 18 * unit, 9 * unit, COLORS.warning, new Color(236, 205, 135, 228));
            entries.slice(0, 3).forEach((entry, index) => {
                const isSelected = index === this.runtime?.gardenPage.selectedIndex;
                const fill = entry.unlocked ? new Color(255, 252, 248, 255) : new Color(246, 242, 234, 255);
                const stroke = isSelected ? new Color(224, 178, 63, 228) : COLORS.border;
                this.fillRoundRect(graphics, cursor, -size.height / 2 + 44 * unit, cardWidth, cardHeight, 20 * unit, fill, stroke);
                graphics.fillColor = entry.unlocked
                    ? index === 0
                        ? new Color(246, 244, 229, 255)
                        : index === 1
                          ? new Color(255, 240, 226, 255)
                          : new Color(223, 240, 252, 255)
                    : new Color(236, 231, 223, 255);
                graphics.roundRect(cursor + 8 * unit, -size.height / 2 + 52 * unit, cardWidth - 16 * unit, 24 * unit, 12 * unit);
                graphics.fill();
                if (index === 0) {
                    drawSunflowerFaceArt(graphics, cursor + cardWidth * 0.28, -size.height / 2 + 66 * unit, 16 * unit, false, 0.2);
                } else if (index === 1) {
                    graphics.strokeColor = new Color(231, 193, 94, 220);
                    graphics.lineWidth = 1.6;
                    graphics.arc(cursor + cardWidth * 0.52, -size.height / 2 + 66 * unit, 8 * unit, Math.PI, 0, false);
                    graphics.stroke();
                } else {
                    graphics.fillColor = new Color(255, 255, 255, 96);
                    graphics.ellipse(cursor + cardWidth * 0.5, -size.height / 2 + 66 * unit, cardWidth * 0.15, 6 * unit);
                    graphics.fill();
                }
                this.codexGardenThemeRects.push({
                    index,
                    rect: {
                        x: cursor + size.width / 2,
                        y: size.height / 2 - (-size.height / 2 + 44 * unit) - cardHeight,
                        width: cardWidth,
                        height: cardHeight,
                    },
                    unlocked: entry.unlocked,
                });
                cursor += cardWidth + gap;
            });
            return;
        }

        if (this.runtime.currentPage === 'leaderboard' && this.runtime.leaderboard) {
            const unit = Math.min(size.width / 357, size.height / 420);
            const titleTop = 14 * unit;
            const listX = -size.width / 2 + 10 * unit;
            const listY = -size.height / 2 + 10 * unit;
            const listWidth = size.width - 20 * unit;
            const listHeight = size.height - 48 * unit;
            const rowX = listX + 12 * unit;
            const rowWidth = listWidth - 24 * unit;
            const rowHeight = Math.min(58 * unit, (listHeight - 24 * unit) / Math.max(4, this.runtime.leaderboard.entries.length));
            const rowGap = 8 * unit;
            const firstRowY = listY + listHeight - 16 * unit - rowHeight;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 28 * unit, new Color(255, 251, 246, 255), COLORS.border);
            this.fillRoundRect(graphics, listX, listY, listWidth, listHeight, 22 * unit, new Color(255, 249, 244, 255), new Color(226, 219, 206, 230));
            this.runtime.leaderboard.entries.slice(0, 5).forEach((entry, index) => {
                const y = firstRowY - index * (rowHeight + rowGap);
                const fill =
                    entry.rank === 1
                        ? new Color(255, 247, 223, 255)
                        : entry.isPlayer
                          ? new Color(237, 246, 255, 255)
                          : new Color(250, 246, 240, 255);
                const stroke =
                    entry.rank === 1
                        ? new Color(225, 193, 108, 228)
                        : entry.isPlayer
                          ? new Color(164, 198, 224, 228)
                          : new Color(232, 223, 207, 220);
                this.fillRoundRect(graphics, rowX, y, rowWidth, rowHeight, 18 * unit, fill, stroke);
                this.fillRoundRect(graphics, rowX + 10 * unit, y + 12 * unit, 28 * unit, 28 * unit, 14 * unit, entry.rank === 1 ? COLORS.primary : new Color(244, 240, 232, 255), entry.rank === 1 ? COLORS.primaryStroke : COLORS.border);
                this.leaderboardEntryRects.push({
                    rank: entry.rank,
                    rect: {
                        x: rowX + size.width / 2,
                        y: size.height / 2 - y - rowHeight,
                        width: rowWidth,
                        height: rowHeight,
                    },
                });
            });
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - titleTop - 18 * unit, 74 * unit, 18 * unit, 9 * unit, COLORS.warning, new Color(236, 205, 135, 228));
            return;
        }

        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30, COLORS.card, COLORS.border);
        this.fillRoundRect(graphics, -size.width / 2 + 20, size.height / 2 - 34, 68, 20, 10, COLORS.warning, new Color(236, 205, 135, 228));
        this.fillRoundRect(graphics, -size.width / 2 + 22, -size.height / 2 + 22, size.width - 44, 10, 5, new Color(234, 227, 214, 255), new Color(0, 0, 0, 0));
        graphics.fillColor = COLORS.primary;
        graphics.roundRect(-size.width / 2 + 22, -size.height / 2 + 22, Math.max(18, (size.width - 44) * this.runtime.chapterProgress), 10, 5);
        graphics.fill();
    }

    private drawRewardCard(): void {
        if (!this.rewardPreviewRoot || !this.runtime) {
            return;
        }

        const graphics = this.rewardPreviewRoot.getComponent(Graphics) ?? this.rewardPreviewRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.rewardPreviewRoot);
        graphics.clear();
        this.gardenSupportRects = [];
        this.codexFlowerActionRects = this.codexFlowerActionRects.filter((entry) => entry.root !== 'reward');
        this.inventoryItemRects = this.inventoryItemRects.filter((entry) => entry.root !== 'reward');

        if (this.runtime.currentPage === 'home') {
            const unit = size.width / 96;
            const claimable = this.runtime.dailyTask.claimableReward.count > 0;
            this.fillRoundRect(
                graphics,
                -size.width / 2,
                -size.height / 2,
                size.width,
                size.height,
                24 * unit,
                claimable ? new Color(255, 249, 236, 255) : new Color(255, 252, 247, 255),
                claimable ? new Color(231, 193, 94, 226) : COLORS.border,
            );
            return;
        }

        if (this.runtime.currentPage === 'codex') {
            if (this.runtime.codex.activeTab === 'flower') {
                this.drawCodexSeedPouchCard(graphics, size);
            } else {
                this.drawCodexGardenHeroCard(graphics, size);
            }
            return;
        }

        if (this.runtime.currentPage === 'garden') {
            const layout = this.getGardenSupportCardLayout(size, this.runtime.gardenPage.slotSummaries.length);
            const unit = layout.unit;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 22 * unit, new Color(255, 251, 246, 255), COLORS.border);
            this.gardenSupportRects = [];
            this.runtime.gardenPage.slotSummaries.forEach((slot, index) => {
                const slotLayout = layout.slotLayouts[index];
                if (!slotLayout) {
                    return;
                }
                this.fillLayoutRect(graphics, size.width, size.height, slotLayout.slotRect, 14 * unit, new Color(255, 251, 245, 255), new Color(233, 222, 205, 228));
                this.fillLayoutRect(
                    graphics,
                    size.width,
                    size.height,
                    slotLayout.iconRect,
                    slotLayout.iconRect.height / 2,
                    new Color(248, 242, 232, 255),
                    new Color(232, 220, 201, 220),
                );
                this.fillLayoutRect(
                    graphics,
                    size.width,
                    size.height,
                    {
                        x: slotLayout.iconRect.x + 2 * unit,
                        y: slotLayout.iconRect.y + 2 * unit,
                        width: slotLayout.iconRect.width - 4 * unit,
                        height: slotLayout.iconRect.height * 0.42,
                    },
                    8 * unit,
                    new Color(255, 255, 255, 54),
                    new Color(0, 0, 0, 0),
                );
                const iconCenterX = slotLayout.iconRect.x + slotLayout.iconRect.width / 2 - size.width / 2;
                const iconCenterY = size.height / 2 - slotLayout.iconRect.y - slotLayout.iconRect.height / 2;
                if (slot.unlocked && slot.placedEffectId && slot.placedEffectKind) {
                    this.drawAtmosphereEffectCluster(
                        graphics,
                        slot.placedEffectKind,
                        iconCenterX,
                        iconCenterY,
                        slotLayout.iconRect.width * 1.06,
                        slotLayout.iconRect.height * 0.86,
                        1,
                        index,
                    );
                } else if (!slot.unlocked) {
                    graphics.fillColor = new Color(226, 220, 210, 180);
                    graphics.circle(iconCenterX, iconCenterY, slotLayout.iconRect.width * 0.27);
                    graphics.fill();
                }
                this.drawGardenSupportSlotStateIcon(
                    graphics,
                    slot.unlocked ? (slot.placedEffectId ? 'planted' : 'empty') : 'locked',
                    slotLayout.stateCenterX - size.width / 2,
                    size.height / 2 - slotLayout.stateCenterY,
                    5.2 * unit,
                );
                this.gardenSupportRects.push({
                    kind: 'slot',
                    slotId: slot.slotId,
                    rect: {
                        x: slotLayout.slotRect.x,
                        y: slotLayout.slotRect.y,
                        width: slotLayout.slotRect.width,
                        height: slotLayout.slotRect.height,
                    },
                });
            });
            return;
        }

        if (this.runtime.currentPage === 'inventory') {
            this.drawInventoryItemGrid(graphics, size, 'reward', 2);
            return;
        }

        const claimable = this.runtime.dailyTask.claimableReward.count > 0;
        this.fillRoundRect(
            graphics,
            -size.width / 2,
            -size.height / 2,
            size.width,
            size.height,
            28,
            claimable ? new Color(255, 248, 229, 252) : new Color(255, 252, 247, 250),
            claimable ? new Color(231, 193, 94, 226) : COLORS.border,
        );
        drawSunflowerFaceArt(graphics, -size.width / 2 + 42, 0, 48, claimable, 0.2);
        if (claimable) {
            this.fillRoundRect(graphics, size.width / 2 - 120, -17, 96, 34, 17, COLORS.primary, COLORS.primaryStroke);
        }
    }

    private drawHintCard(): void {
        if (!this.lockedHintRoot || !this.runtime) {
            return;
        }

        const graphics = this.lockedHintRoot.getComponent(Graphics) ?? this.lockedHintRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.lockedHintRoot);
        graphics.clear();
        this.codexFlowerActionRects = this.codexFlowerActionRects.filter((entry) => entry.root !== 'hint');
        if (this.runtime.currentPage === 'home') {
            const total = Math.max(1, Math.min(5, this.runtime.gardenPage.totalThemeCount));
            const gap = 16 * (size.width / 80);
            const activeIndex = Math.max(0, Math.min(total - 1, this.runtime.gardenPage.selectedIndex));
            for (let index = 0; index < total; index += 1) {
                const centerX = -((total - 1) * gap) / 2 + index * gap;
                graphics.fillColor = index === activeIndex ? COLORS.primary : new Color(230, 224, 214, 255);
                graphics.circle(centerX, 0, index === activeIndex ? 4.5 : 3.5);
                graphics.fill();
            }
            return;
        }
        if (this.runtime.currentPage === 'garden') {
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24, new Color(255, 251, 246, 255), COLORS.border);
            this.fillRoundRect(graphics, -size.width / 2 + 16, size.height / 2 - 30, 56, 18, 9, new Color(255, 240, 194, 255), new Color(236, 205, 135, 228));
            return;
        }
        if (this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'flower') {
            this.drawCodexChallengeEntryCard(graphics, size);
            return;
        }
        if (this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden') {
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24, new Color(255, 251, 246, 255), COLORS.border);
            this.fillRoundRect(graphics, -size.width / 2 + 16, size.height / 2 - 30, 64, 18, 9, new Color(255, 240, 194, 255), new Color(236, 205, 135, 228));
            return;
        }
        if (this.runtime.currentPage === 'inventory') {
            this.inventoryItemRects = this.inventoryItemRects.filter((entry) => entry.root !== 'hint');
            this.drawInventoryItemGrid(graphics, size, 'hint', 4);
            return;
        }
        const canUpgrade = this.runtime.gardenUpgrade.nextLevel && this.runtime.gardenUpgrade.affordable;
        this.fillRoundRect(
            graphics,
            -size.width / 2,
            -size.height / 2,
            size.width,
            size.height,
            26,
            canUpgrade ? new Color(240, 248, 226, 252) : new Color(255, 252, 247, 250),
            canUpgrade ? new Color(168, 202, 120, 220) : COLORS.border,
        );
    }

    private drawPrimaryActionCard(): void {
        if (!this.primaryActionRoot) {
            return;
        }

        const graphics = this.primaryActionRoot.getComponent(Graphics) ?? this.primaryActionRoot.addComponent(Graphics);
        graphics.clear();
        if (this.runtime?.currentPage === 'showcase') {
            return;
        }
        const size = this.getNodeSize(this.primaryActionRoot);
        if (this.runtime?.currentPage === 'home') {
            this.drawHomeActionButton(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 25, COLORS.primary, COLORS.primaryStroke);
            return;
        }
        this.drawHomeActionButton(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 22, COLORS.primary, COLORS.primaryStroke);
    }

    private drawOverlay(): void {
        if (!this.overlayRoot) {
            return;
        }

        const graphics = this.overlayRoot.getComponent(Graphics) ?? this.overlayRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.overlayRoot);
        graphics.clear();
        if (this.overlayKind === 'none') {
            return;
        }

        if (this.overlayKind === 'gardenToast') {
            const bubbleFill = new Color(71, 57, 42, 224);
            const bubbleWidth = size.width;
            const bubbleHeight = size.height - 6;
            const bubbleBottom = -size.height / 2 + 6;
            this.fillRoundRect(
                graphics,
                -bubbleWidth / 2,
                bubbleBottom,
                bubbleWidth,
                bubbleHeight,
                Math.min(15, bubbleHeight / 2),
                bubbleFill,
                new Color(0, 0, 0, 0),
            );
            graphics.fillColor = bubbleFill;
            graphics.moveTo(-5, bubbleBottom + 1.5);
            graphics.lineTo(5, bubbleBottom + 1.5);
            graphics.lineTo(0, -size.height / 2);
            graphics.close();
            graphics.fill();
            this.fillRoundRect(
                graphics,
                -bubbleWidth / 2 + 9,
                bubbleBottom + bubbleHeight - 22,
                12,
                12,
                6,
                new Color(255, 214, 91, 242),
                new Color(0, 0, 0, 0),
            );
            this.drawMiniSunshineGlyph(
                graphics,
                -bubbleWidth / 2 + 15,
                bubbleBottom + bubbleHeight - 16,
                3.2,
                Date.now() / 900,
            );
            return;
        }

        graphics.fillColor = COLORS.overlay;
        graphics.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        graphics.fill();

        this.fillRoundRect(
            graphics,
            -size.width * 0.32,
            -size.height * 0.12,
            size.width * 0.64,
            size.height * 0.30,
            34,
            COLORS.card,
            COLORS.border,
        );
        this.fillRoundRect(
            graphics,
            -98,
            size.height * 0.03,
            196,
            26,
            13,
            COLORS.warning,
            new Color(236, 205, 135, 228),
        );
    }

    private drawInventoryItemGrid(
        graphics: Graphics,
        size: { width: number; height: number },
        root: 'levelRail' | 'reward' | 'hint',
        startIndex: number,
    ): void {
        if (!this.runtime?.inventory) {
            return;
        }

        const inventory = this.runtime.inventory;
        const items = inventory.items.slice(startIndex, startIndex + 2);
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 22, new Color(255, 252, 248, 255), COLORS.border);

        if (items.length === 0) {
            graphics.fillColor = new Color(248, 244, 237, 255);
            graphics.roundRect(-size.width / 2 + 12, -size.height / 2 + 12, size.width - 24, size.height - 24, 18);
            graphics.fill();
            return;
        }

        const gap = 12;
        const cardWidth = (size.width - 24 - gap) / 2;
        const cardHeight = Math.min(116, size.height - 12);
        items.forEach((item, localIndex) => {
            const cardX = -size.width / 2 + localIndex * (cardWidth + gap);
            const cardY = -cardHeight / 2;
            const selected = inventory.currentFlowerId === item.flowerId;
            const chipFill = item.recommended ? COLORS.warning : item.rarity === 'rare' ? new Color(251, 232, 241, 255) : new Color(238, 244, 234, 255);
            const chipStroke = item.recommended ? new Color(236, 205, 135, 228) : COLORS.border;
            this.fillRoundRect(
                graphics,
                cardX,
                cardY,
                cardWidth,
                cardHeight,
                22,
                selected ? new Color(255, 249, 236, 255) : new Color(255, 252, 248, 255),
                selected ? new Color(224, 178, 63, 228) : COLORS.border,
            );
            this.fillRoundRect(graphics, cardX + 12, cardY + 12, 54, 16, 8, chipFill, chipStroke);
            const drewFlowerSprite = this.syncFlowerSprite(
                `inventory-${root}-${item.flowerId}`,
                root === 'levelRail' ? this.levelRailRoot : root === 'reward' ? this.rewardPreviewRoot : this.lockedHintRoot,
                inventory.themeId,
                item.flowerId,
                cardX + 36,
                cardY + 76,
                58,
                58,
                'card',
                255,
                260 + localIndex,
            );
            if (!drewFlowerSprite) {
                drawSunflowerFaceArt(graphics, cardX + 36, cardY + 78, 42, item.rarity === 'rare', 0.2);
            }
            this.inventoryItemRects.push({
                root,
                flowerId: item.flowerId,
                rect: {
                    x: cardX + size.width / 2,
                    y: size.height / 2 - cardY - cardHeight,
                    width: cardWidth,
                    height: cardHeight,
                },
            });
        });
    }

    private drawCodexSeedPouchCard(graphics: Graphics, size: { width: number; height: number }): void {
        if (!this.runtime) {
            return;
        }
        const unit = Math.min(size.width / 357, size.height / 136);
        const pouch = this.runtime.codex.featuredSeedPouch;
        const iconX = -size.width / 2 + 18 * unit;
        const iconY = -size.height / 2 + 28 * unit;
        const actionWidth = 84 * unit;
        const actionHeight = 30 * unit;
        const actionX = size.width / 2 - 16 * unit - actionWidth;
        const actionY = -size.height / 2 + 26 * unit;
        const progressX = -size.width / 2 + 106 * unit;
        const progressY = -size.height / 2 + 24 * unit;
        const progressWidth = Math.max(48 * unit, size.width - 226 * unit);
        const progressRatio = pouch && pouch.targetStars > 0 ? Math.max(0, Math.min(1, pouch.currentStars / pouch.targetStars)) : 1;
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 28 * unit, new Color(255, 248, 251, 255), new Color(232, 215, 224, 220));
        this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 18 * unit, 64 * unit, 18 * unit, 9 * unit, new Color(251, 225, 240, 255), new Color(229, 183, 208, 220));
        this.drawSeedPouchIcon(graphics, iconX, iconY, 74 * unit, 58 * unit, pouch?.status ?? 'claimed');
        this.fillRoundRect(graphics, progressX, progressY, progressWidth, 8 * unit, 4 * unit, new Color(240, 225, 213, 255), new Color(0, 0, 0, 0));
        graphics.fillColor = COLORS.primary;
        graphics.roundRect(progressX, progressY, Math.max(12 * unit, progressWidth * progressRatio), 8 * unit, 4 * unit);
        graphics.fill();
        this.drawSecondaryActionButton(
            graphics,
            actionX,
            actionY,
            actionWidth,
            actionHeight,
            16 * unit,
            pouch?.status === 'ready' ? new Color(255, 223, 162, 255) : pouch?.status === 'activatable' ? new Color(255, 231, 176, 255) : new Color(244, 240, 232, 255),
            pouch?.status === 'ready' || pouch?.status === 'activatable' ? COLORS.primaryStroke : COLORS.border,
            pouch?.status === 'ready' || pouch?.status === 'activatable',
        );
        this.codexFlowerActionRects = this.codexFlowerActionRects.filter((entry) => entry.root !== 'reward');
        this.codexFlowerActionRects.push({
            key: 'seedPouch',
            root: 'reward',
            rect: {
                x: actionX + size.width / 2,
                y: size.height / 2 - actionY - actionHeight,
                width: actionWidth,
                height: actionHeight,
            },
        });
    }

    private drawCodexChallengeEntryCard(graphics: Graphics, size: { width: number; height: number }): void {
        if (!this.runtime) {
            return;
        }
        const unit = Math.min(size.width / 357, size.height / 82);
        const actionWidth = 84 * unit;
        const actionHeight = 30 * unit;
        const actionX = size.width / 2 - 16 * unit - actionWidth;
        const actionY = -size.height / 2 + 18 * unit;
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, new Color(255, 251, 246, 255), COLORS.border);
        this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 12 * unit - 18 * unit, 56 * unit, 18 * unit, 9 * unit, COLORS.warning, new Color(236, 205, 135, 228));
        this.drawStarCluster(graphics, size.width / 2 - 132 * unit, -2 * unit, Math.max(0, Math.min(3, Math.round(this.runtime.challenge.stars / Math.max(1, this.runtime.challenge.totalStars / 3)))), unit);
        this.drawSecondaryActionButton(
            graphics,
            actionX,
            actionY,
            actionWidth,
            actionHeight,
            15 * unit,
            this.runtime.challenge.unlocked ? new Color(255, 231, 176, 255) : new Color(240, 236, 228, 255),
            this.runtime.challenge.unlocked ? COLORS.primaryStroke : COLORS.border,
            this.runtime.challenge.unlocked,
        );
        this.codexFlowerActionRects = this.codexFlowerActionRects.filter((entry) => entry.root !== 'hint');
        this.codexFlowerActionRects.push({
            key: 'challenge',
            root: 'hint',
            rect: {
                x: actionX + size.width / 2,
                y: size.height / 2 - actionY - actionHeight,
                width: actionWidth,
                height: actionHeight,
            },
        });
    }

    private drawCodexFlowerCollectionCard(graphics: Graphics, size: { width: number; height: number }): void {
        if (!this.runtime) {
            return;
        }
        const unit = Math.min(size.width / 357, Math.max(0.75, size.height / 248));
        const entries = this.runtime.codex.flowerEntries;
        const gap = 10 * unit;
        const inset = 12 * unit;
        const cardWidth = (size.width - inset * 2 - gap) / 2;
        const cardHeight = 82 * unit;
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 26 * unit, new Color(255, 248, 245, 255), new Color(232, 215, 204, 220));
        this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 18 * unit, 72 * unit, 18 * unit, 9 * unit, new Color(255, 230, 222, 255), new Color(229, 180, 162, 220));
        entries.slice(0, 6).forEach((entry, index) => {
            const column = index % 2;
            const row = Math.floor(index / 2);
            const x = -size.width / 2 + inset + column * (cardWidth + gap);
            const y = size.height / 2 - 42 * unit - cardHeight - row * (cardHeight + gap);
            const owned = entry.owned;
            const rare = entry.rarity === 'rare';
            this.fillRoundRect(graphics, x, y, cardWidth, cardHeight, 20 * unit, owned ? (rare ? new Color(255, 247, 251, 255) : COLORS.card) : new Color(255, 252, 248, 255), owned ? (rare ? new Color(226, 182, 205, 220) : new Color(207, 224, 185, 220)) : new Color(232, 222, 209, 220));
            this.fillRoundRect(graphics, x + 62 * unit, y + cardHeight - 26 * unit, 44 * unit, 16 * unit, 8 * unit, rare ? new Color(251, 232, 241, 255) : new Color(238, 244, 234, 255), COLORS.border);
            if (owned) {
                const drewFlowerSprite = this.syncFlowerSprite(
                    `codex-flower-${entry.flowerId}`,
                    this.levelRailRoot,
                    this.runtime?.gardenPage.themeId ?? null,
                    entry.flowerId,
                    x + 31 * unit,
                    y + 40 * unit,
                    50 * unit,
                    50 * unit,
                    'card',
                    255,
                    260 + index,
                );
                if (!drewFlowerSprite) {
                    drawSunflowerFaceArt(graphics, x + 31 * unit, y + 41 * unit, 34 * unit, rare, index * 0.16);
                }
            } else {
                graphics.fillColor = new Color(225, 219, 208, 220);
                graphics.circle(x + 31 * unit, y + 41 * unit, 17 * unit);
                graphics.fill();
            }
        });
    }

    private drawCodexGardenHeroCard(graphics: Graphics, size: { width: number; height: number }): void {
        if (!this.runtime) {
            return;
        }
        const unit = Math.min(size.width / 357, size.height / 326);
        const artX = -size.width / 2 + 16 * unit;
        const artY = size.height / 2 - 56 * unit - 154 * unit;
        const artWidth = size.width - 32 * unit;
        const artHeight = 154 * unit;
        const actionWidth = 92 * unit;
        const actionX = size.width / 2 - 16 * unit - actionWidth;
        const progressWidth = actionX - artX - 16 * unit;
        const progressY = artY - 24 * unit;
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 28 * unit, new Color(255, 251, 246, 255), COLORS.border);
        this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 18 * unit, 56 * unit, 18 * unit, 9 * unit, COLORS.warning, new Color(236, 205, 135, 228));
        this.drawGardenHeroScene(graphics, size, COLORS.accentPink);
        this.fillRoundRect(graphics, artX + 10 * unit, artY + artHeight - 32 * unit, 92 * unit, 22 * unit, 11 * unit, new Color(255, 255, 255, 188), new Color(237, 226, 204, 180));
        this.fillRoundRect(graphics, artX + artWidth - 110 * unit, artY + artHeight - 32 * unit, 100 * unit, 22 * unit, 11 * unit, new Color(255, 255, 255, 188), new Color(237, 226, 204, 180));
        this.fillRoundRect(graphics, artX, progressY, progressWidth, 10 * unit, 5 * unit, new Color(239, 228, 201, 255), new Color(0, 0, 0, 0));
        graphics.fillColor = COLORS.success;
        graphics.roundRect(artX, progressY, Math.max(18 * unit, progressWidth * this.runtime.gardenPage.litProgress), 10 * unit, 5 * unit);
        graphics.fill();
        const primaryY = progressY - 10 * unit;
        const secondaryY = progressY - 48 * unit;
        this.drawSecondaryActionButton(graphics, actionX, primaryY, actionWidth, 30 * unit, 15 * unit, COLORS.primary, COLORS.primaryStroke, true);
        this.drawSecondaryActionButton(graphics, actionX, secondaryY, actionWidth, 24 * unit, 12 * unit, new Color(244, 240, 232, 255), COLORS.border, false);
        this.codexGardenHeroActionRects = [
            { key: 'inventory', rect: { x: actionX + size.width / 2, y: size.height / 2 - primaryY - 30 * unit, width: actionWidth, height: 30 * unit } },
            { key: 'showcase', rect: { x: actionX + size.width / 2, y: size.height / 2 - secondaryY - 24 * unit, width: actionWidth, height: 24 * unit } },
        ];
    }

    private drawSeedPouchIcon(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        status: NonNullable<CodexPageSummary['featuredSeedPouch']>['status'] | 'claimed',
    ): void {
        const ready = status === 'ready' || status === 'activatable';
        const locked = status === 'locked';
        this.fillRoundRect(graphics, x, y, width, height, 18, ready ? new Color(255, 224, 164, 255) : locked ? new Color(234, 229, 220, 255) : new Color(255, 238, 213, 255), ready ? COLORS.primaryStroke : COLORS.border);
        this.fillRoundRect(graphics, x + width * 0.12, y + height * 0.16, width * 0.76, height * 0.42, 12, new Color(255, 252, 246, 165), new Color(0, 0, 0, 0));
        graphics.strokeColor = ready ? new Color(178, 119, 25, 220) : new Color(154, 138, 112, 190);
        graphics.lineWidth = 2;
        graphics.moveTo(x + width * 0.2, y + height * 0.52);
        graphics.quadraticCurveTo(x + width * 0.5, y + height * 0.78, x + width * 0.8, y + height * 0.52);
        graphics.stroke();
    }

    private drawStarCluster(graphics: Graphics, x: number, y: number, active: number, unit: number): void {
        for (let index = 0; index < 3; index += 1) {
            const centerX = x + index * 20 * unit;
            const centerY = y;
            graphics.fillColor = index < active ? COLORS.primary : new Color(230, 224, 214, 255);
            const radius = 7 * unit;
            graphics.moveTo(centerX, centerY + radius);
            for (let point = 1; point < 10; point += 1) {
                const angle = Math.PI / 2 + (point * Math.PI) / 5;
                const r = point % 2 === 0 ? radius : radius * 0.45;
                graphics.lineTo(centerX + Math.cos(angle) * r, centerY + Math.sin(angle) * r);
            }
            graphics.close();
            graphics.fill();
        }
    }

    private renderStatLabels(): void {
        if (!this.currencyRoot || !this.runtime) {
            return;
        }

        const size = this.getNodeSize(this.currencyRoot);
        if (this.runtime.currentPage === 'home') {
            const unit = size.width / 357;
            const sideInset = 16 * unit;
            const gap = 8 * unit;
            const pillHeight = 24 * unit;
            const staminaWidth = 84 * unit;
            const pillWidth = (size.width - sideInset * 2 - gap * 3 - staminaWidth) / 3;
            const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
            const texts = [`${this.runtime.currentStamina}/${this.runtime.maxStamina}`, `${this.runtime.coins}`, `${this.runtime.totalSunshine}`, `${this.runtime.maxLives}/${this.runtime.maxLives}`];
            const pillsTop = 4 * unit;

            let cursor = sideInset;
            widths.forEach((width, index) => {
                const label = this.ensureRuntimeLabel(this.currencyRoot, `CurrencyStatRuntimeLabel${index}`);
                this.placeSimpleLabel(
                    label,
                    size.width,
                    size.height,
                    { x: cursor + 20 * unit, y: pillsTop + 1 * unit, width: width - 24 * unit, height: pillHeight - 2 * unit },
                    10 * unit,
                    14 * unit,
                    true,
                    0,
                    COLORS.text,
                );
                label.string = texts[index];
                cursor += width + gap;
            });
            const shortcutWidth = 112 * unit;
            const shortcutGap = 16 * unit;
            const shortcutTop = 38 * unit;
            const shortcutStartX = (size.width - (shortcutWidth * 2 + shortcutGap)) / 2;
            const codexLabel = this.ensureRuntimeLabel(this.currencyRoot, 'HomeShortcutCodexLabel');
            this.placeSimpleLabel(
                codexLabel,
                size.width,
                size.height,
                { x: shortcutStartX + 42 * unit, y: shortcutTop + 9 * unit, width: shortcutWidth - 52 * unit, height: 18 * unit },
                11.5 * unit,
                15 * unit,
                true,
                0,
                COLORS.text,
            );
            codexLabel.string = '\u82b1\u623f';
            const leaderboardLabel = this.ensureRuntimeLabel(this.currencyRoot, 'HomeShortcutLeaderboardLabel');
            this.placeSimpleLabel(
                leaderboardLabel,
                size.width,
                size.height,
                { x: shortcutStartX + shortcutWidth + shortcutGap + 42 * unit, y: shortcutTop + 9 * unit, width: shortcutWidth - 52 * unit, height: 18 * unit },
                11.5 * unit,
                15 * unit,
                true,
                0,
                COLORS.text,
            );
            leaderboardLabel.string = '\u6392\u884c';
            return;
        }

        const gap = 10;
        const pillHeight = size.height - 20;
        const staminaWidth = (size.width - 44 - gap * 3) * 0.29;
        const pillWidth = (size.width - 44 - staminaWidth - gap * 3) / 3;
        const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
        const texts = [
            `\u4f53\u529b\n${this.runtime.currentStamina}/${this.runtime.maxStamina}`,
            `\u91d1\u5e01\n${this.runtime.coins}`,
            `\u9633\u5149\n${this.runtime.totalSunshine}`,
            `\u7231\u5fc3\n${this.runtime.maxLives}/${this.runtime.maxLives}`,
        ];

        let cursor = 22;
        widths.forEach((width, index) => {
            const label = this.ensureRuntimeLabel(this.currencyRoot, `CurrencyStatRuntimeLabel${index}`);
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                { x: cursor + 28, y: 10, width: width - 34, height: pillHeight },
                14,
                20,
                true,
                1,
                COLORS.text,
            );
            label.string = texts[index];
            cursor += width + gap;
        });
    }

    private renderHeaderActionLabels(): void {
        if (!this.headerRoot || !this.runtime) {
            return;
        }

        for (let index = 0; index < 4; index += 1) {
            const existing = this.headerRoot.getChildByName(`HeaderActionRuntimeLabel${index}`)?.getComponent(Label) ?? null;
            if (existing && index >= this.headerActionRects.length) {
                existing.node.active = false;
            }
        }

        if (this.headerActionRects.length === 0) {
            return;
        }

        const size = this.getNodeSize(this.headerRoot);
        const labels: Record<HeaderActionKey, string> = {
            codex: '',
            leaderboard: '',
            home: '',
            back: '',
            system: '',
        };

        this.headerActionRects.forEach((action, index) => {
            const label = this.ensureRuntimeLabel(this.headerRoot!, `HeaderActionRuntimeLabel${index}`);
            const isGlyphOnly = action.key === 'home' || action.key === 'back' || (action.key === 'system' && this.runtime?.currentPage !== 'home');
            label.node.active = !isGlyphOnly;
            if (isGlyphOnly) {
                return;
            }
            if (this.runtime.currentPage === 'home') {
                label.node.active = false;
                label.string = labels[action.key];
                const runtimeNode = label.node as RuntimeInteractiveNode;
                runtimeNode.__huahuaHeaderActionKey = action.key;
                runtimeNode.off(Node.EventType.TOUCH_END, this.handleHeaderActionLabelTap, this);
                runtimeNode.on(Node.EventType.TOUCH_END, this.handleHeaderActionLabelTap, this);
                return;
            }
            const isActive =
                action.key === 'codex'
                    ? this.runtime?.currentPage === 'codex'
                    : action.key === 'leaderboard'
                      ? this.runtime?.currentPage === 'leaderboard'
                      : false;
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                action.rect,
                action.key === 'home' || action.key === 'back' ? 24 : 12,
                action.key === 'home' || action.key === 'back' ? 28 : 18,
                true,
                1,
                action.key === 'system' ? new Color(0, 0, 0, 0) : isActive ? COLORS.text : new Color(109, 95, 79, 255),
            );
            label.string = labels[action.key];
            const runtimeNode = label.node as RuntimeInteractiveNode;
            runtimeNode.__huahuaHeaderActionKey = action.key;
            runtimeNode.off(Node.EventType.TOUCH_END, this.handleHeaderActionLabelTap, this);
            runtimeNode.on(Node.EventType.TOUCH_END, this.handleHeaderActionLabelTap, this);
        });

        const tapParent = this.runtime.currentPage === 'home' ? this.currencyRoot : this.headerRoot;
        for (let index = 0; index < 2; index += 1) {
            const tapArea = tapParent?.getChildByName(`HomeHeaderActionTapArea${index}`) ?? null;
            if (tapArea) {
                tapArea.active = false;
            }
        }

        if (this.runtime.currentPage !== 'home' || !this.currencyRoot) {
            return;
        }

        const currencySize = this.getNodeSize(this.currencyRoot);
        this.headerActionRects
            .filter((action) => action.key === 'codex' || action.key === 'leaderboard')
            .forEach((action, index) => {
                const tapArea = this.ensureRuntimeTapNode(this.currencyRoot!, `HomeHeaderActionTapArea${index}`);
                tapArea.active = true;
                this.placeTapNode(tapArea, currencySize.width, currencySize.height, action.rect);
                const tapNode = tapArea as RuntimeInteractiveNode;
                tapNode.__huahuaHeaderActionKey = action.key;
                tapNode.off(Node.EventType.TOUCH_END, this.handleHeaderActionLabelTap, this);
                tapNode.on(Node.EventType.TOUCH_END, this.handleHeaderActionLabelTap, this);
            });
    }

    private renderGardenHeroActionLabels(): void {
        if (!this.gardenHeroRoot) {
            return;
        }

        for (let index = 0; index < 2; index += 1) {
            const existing = this.gardenHeroRoot.getChildByName(`GardenHeroActionLabel${index}`)?.getComponent(Label) ?? null;
            if (existing) {
                existing.node.active = !!this.runtime && this.runtime.currentPage === 'garden' && !!this.gardenHeroActionRects[index];
            }
        }

        if (!this.runtime || this.runtime.currentPage !== 'garden' || this.gardenHeroActionRects.length === 0) {
            return;
        }

        const size = this.getNodeSize(this.gardenHeroRoot);
        const type = this.getGardenTypography(size.width);
        this.gardenHeroActionRects.forEach((action, index) => {
            const label = this.ensureRuntimeLabel(this.gardenHeroRoot!, `GardenHeroActionLabel${index}`);
            label.node.active = true;
            label.node.setSiblingIndex(999 - index);
            const labelRect = this.gardenHeroActionLabelRects[index] ?? action.rect;
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                labelRect,
                Math.max(type.buttonSm.fontSize, 11),
                Math.max(type.buttonSm.lineHeight, 15),
                true,
                1,
                new Color(154, 113, 48, 255),
            );
            label.string = '\u56de\u770b';
        });
    }

    private renderCodexTabLabels(): void {
        const parents = [this.chapterTabsRoot, this.gardenHeroRoot].filter((parent): parent is Node => !!parent);
        if (parents.length === 0) {
            return;
        }

        for (let index = 0; index < 2; index += 1) {
            parents.forEach((parent) => {
                const existing = parent.getChildByName(`CodexTabRuntimeLabel${index}`)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = !!this.runtime && this.runtime.currentPage === 'codex' && !!this.codexTabRects[index];
                }
                const tapArea = parent.getChildByName(`CodexTabTapArea${index}`) ?? null;
                if (tapArea) {
                    tapArea.active = !!this.runtime && this.runtime.currentPage === 'codex' && !!this.codexTabRects[index];
                }
            });
        }

        if (!this.runtime || this.runtime.currentPage !== 'codex' || this.codexTabRects.length === 0 || !this.chapterTabsRoot) {
            return;
        }

        const parent = this.chapterTabsRoot;
        const size = this.getNodeSize(parent);
        this.codexTabRects.forEach((tab, index) => {
            const label = this.ensureRuntimeLabel(parent, `CodexTabRuntimeLabel${index}`);
            label.node.active = true;
            const isActive = this.runtime?.codex.activeTab === tab.key;
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                tab.rect,
                12,
                18,
                true,
                1,
                isActive ? COLORS.text : COLORS.subText,
            );
            label.string = tab.key === 'flower' ? '\u82b1\u79cd\u56fe\u9274' : '\u82b1\u56ed\u56fe\u9274';
            const runtimeNode = label.node as RuntimeInteractiveNode;
            runtimeNode.__huahuaCodexTabKey = tab.key;
            runtimeNode.off(Node.EventType.TOUCH_END, this.handleCodexTabLabelTap, this);
            runtimeNode.on(Node.EventType.TOUCH_END, this.handleCodexTabLabelTap, this);

            const tapArea = this.ensureRuntimeTapNode(parent, `CodexTabTapArea${index}`);
            tapArea.active = true;
            const hitRect: RectLayout =
                tab.key === 'garden'
                    ? {
                          x: Math.max(0, tab.rect.x - 64),
                          y: Math.max(8, tab.rect.y - 4),
                          width: tab.rect.width + 72,
                          height: tab.rect.height + 8,
                      }
                    : {
                          x: Math.max(0, tab.rect.x - 8),
                          y: Math.max(8, tab.rect.y - 4),
                          width: tab.rect.width + 16,
                          height: tab.rect.height + 8,
                      };
            this.placeTapNode(tapArea, size.width, size.height, hitRect);
            const tapNode = tapArea as RuntimeInteractiveNode;
            tapNode.__huahuaCodexTabKey = tab.key;
            tapNode.off(Node.EventType.TOUCH_END, this.handleCodexTabLabelTap, this);
            tapNode.on(Node.EventType.TOUCH_END, this.handleCodexTabLabelTap, this);
        });
    }

    private renderTabLabels(): void {
        if (!this.chapterTabsRoot || !this.runtime || this.tabRects.length === 0) {
            if (this.chapterTabsRoot) {
                for (let index = 0; index < 3; index += 1) {
                    const existing = this.chapterTabsRoot.getChildByName(`HomeTabRuntimeLabel${index}`)?.getComponent(Label) ?? null;
                    if (existing) {
                        existing.node.active = false;
                    }
                }
            }
            return;
        }

        if (this.runtime.currentPage === 'home') {
            for (let index = 0; index < 3; index += 1) {
                const existing = this.chapterTabsRoot.getChildByName(`HomeTabRuntimeLabel${index}`)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = false;
                }
            }
            return;
        }

        const size = this.getNodeSize(this.chapterTabsRoot);
        const labels: Record<HomeTabKey, string> = {
            codex: '\u56fe\u9274',
            challenge: this.runtime.challenge.unlocked ? '\u8bd5\u70bc' : '\u8bd5\u70bc\u5f85\u5f00',
            garden: '\u82b1\u623f',
        };

        this.tabRects.forEach((tab, index) => {
            const label = this.ensureRuntimeLabel(this.chapterTabsRoot!, `HomeTabRuntimeLabel${index}`);
            const isActive = tab.key === this.runtime?.currentPage;
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                tab.rect,
                15,
                20,
                true,
                1,
                tab.locked ? COLORS.subText : isActive ? COLORS.text : new Color(109, 95, 79, 255),
            );
            label.string = isActive ? `${labels[tab.key]} \u2022` : labels[tab.key];
            const runtimeNode = label.node as RuntimeInteractiveNode;
            runtimeNode.__huahuaHomeTabKey = tab.key;
            runtimeNode.__huahuaHomeTabLocked = tab.locked;
            runtimeNode.off(Node.EventType.TOUCH_END, this.handleHomeTabLabelTap, this);
            runtimeNode.on(Node.EventType.TOUCH_END, this.handleHomeTabLabelTap, this);
        });
    }

    private renderGardenThemeLabels(): void {
        if (!this.chapterTabsRoot) {
            return;
        }

        for (let index = 0; index < 3; index += 1) {
            const title = this.chapterTabsRoot.getChildByName(`GardenThemeTitle${index}`)?.getComponent(Label) ?? null;
            const status = this.chapterTabsRoot.getChildByName(`GardenThemeStatus${index}`)?.getComponent(Label) ?? null;
            if (title) {
                title.node.active = !!this.runtime && this.runtime.currentPage === 'garden' && !!this.gardenThemeRects[index];
            }
            if (status) {
                status.node.active = !!this.runtime && this.runtime.currentPage === 'garden' && !!this.gardenThemeRects[index];
            }
        }

        if (!this.runtime || this.runtime.currentPage !== 'garden' || this.gardenThemeRects.length === 0) {
            return;
        }

        const size = this.getNodeSize(this.chapterTabsRoot);
        const type = this.getGardenTypography(size.width);
        const metric = this.getGardenCardMetric(size.width);
        const unit = Math.min(size.width / 357, size.height / 82);
        this.runtime.codex.gardenEntries.slice(0, 3).forEach((entry, index) => {
            const rect = this.gardenThemeRects[index];
            if (!rect) {
                return;
            }

            const title = this.ensureRuntimeLabel(this.chapterTabsRoot!, `GardenThemeTitle${index}`);
            title.node.active = true;
            this.placeSimpleLabel(
                title,
                size.width,
                size.height,
                { x: rect.rect.x + metric.inset, y: rect.rect.y + 49 * unit, width: rect.rect.width - metric.inset * 2, height: metric.titleHeight },
                Math.max(type.cardMeta.fontSize, 8.8 * unit),
                metric.titleHeight,
                true,
                1,
                entry.unlocked ? COLORS.text : CARD_TEXT_ACCENT,
            );
            title.string = entry.unlocked ? entry.themeName : '待解锁';

            const status = this.ensureRuntimeLabel(this.chapterTabsRoot!, `GardenThemeStatus${index}`);
            status.node.active = true;
            this.placeSimpleLabel(
                status,
                size.width,
                size.height,
                { x: rect.rect.x + metric.inset, y: rect.rect.y + 64 * unit, width: rect.rect.width - metric.inset * 2, height: metric.statusHeight },
                Math.max(6.9 * unit, type.cardMetaMuted.fontSize - 0.4 * unit),
                metric.statusHeight,
                false,
                1,
                CARD_TEXT_MUTED,
            );
            status.string = entry.unlocked ? `${entry.litNodeCount}/${entry.totalNodeCount} 已点亮` : `Lv.${index === 1 ? 3 : 5} 解锁`;
        });
    }

    private renderGardenSupportLabels(): void {
        if (!this.rewardPreviewRoot) {
            return;
        }

        const labelNames = [
            'GardenSupportChip',
            'GardenSupportTitle',
            'GardenSupportChallenge',
            'GardenSupportChallengeStatus',
            'GardenSupportSlot0',
            'GardenSupportSlot0Status',
            'GardenSupportSlot1',
            'GardenSupportSlot1Status',
        ];
        labelNames.forEach((name) => {
            const existing = this.rewardPreviewRoot?.getChildByName(name)?.getComponent(Label) ?? null;
            if (existing) {
                existing.node.active = !!this.runtime && this.runtime.currentPage === 'garden' && !name.startsWith('GardenSupportChallenge');
            }
        });

        if (!this.runtime || this.runtime.currentPage !== 'garden') {
            return;
        }

        const size = this.getNodeSize(this.rewardPreviewRoot);
        const layout = this.getGardenSupportCardLayout(size, this.runtime.gardenPage.slotSummaries.length);
        const unit = layout.unit;
        const chip = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'GardenSupportChip');
        this.placeSimpleLabel(chip, size.width, size.height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 0, new Color(0, 0, 0, 0));
        chip.string = '';
        chip.node.active = false;
        const title = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'GardenSupportTitle');
        this.placeSimpleLabel(title, size.width, size.height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
        title.string = '';
        title.node.active = false;

        for (let index = 0; index < 2; index += 1) {
            const slotTitle = this.rewardPreviewRoot.getChildByName(`GardenSupportSlot${index}`)?.getComponent(Label) ?? null;
            const slotStatus = this.rewardPreviewRoot.getChildByName(`GardenSupportSlot${index}Status`)?.getComponent(Label) ?? null;
            slotTitle && (slotTitle.node.active = index < this.runtime.gardenPage.slotSummaries.length);
            slotStatus && (slotStatus.node.active = index < this.runtime.gardenPage.slotSummaries.length);
        }

        this.runtime.gardenPage.slotSummaries.forEach((slot, index) => {
            const slotLayout = layout.slotLayouts[index];
            if (!slotLayout) {
                return;
            }
            const statusText = slot.unlocked ? slot.placedEffectName ?? '未启用' : '未解锁';
            const statusColor = slot.unlocked
                ? slot.placedEffectId
                    ? new Color(86, 154, 72, 255)
                    : CARD_TEXT_ACCENT
                : COLORS.subText;
            const slotTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot!, `GardenSupportSlot${index}`);
            this.placeSimpleLabel(
                slotTitle,
                size.width,
                size.height,
                slotLayout.titleRect,
                9 * unit,
                14 * unit,
                true,
                0,
                slot.unlocked ? CARD_TEXT_ACCENT : COLORS.subText,
            );
            slotTitle.string = slot.title;

            const slotStatus = this.ensureRuntimeLabel(this.rewardPreviewRoot!, `GardenSupportSlot${index}Status`);
            this.placeSimpleLabel(
                slotStatus,
                size.width,
                size.height,
                slotLayout.statusRect,
                8.6 * unit,
                14 * unit,
                false,
                0,
                statusColor,
            );
            slotStatus.string = statusText;
        });

        const challengeTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'GardenSupportChallenge');
        challengeTitle.node.active = false;

        const challengeStatus = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'GardenSupportChallengeStatus');
        challengeStatus.node.active = false;
    }

    private renderShowcaseActionLabels(): void {
        if (!this.levelRailRoot) {
            return;
        }

        const names = [
            'ShowcaseStageChipLabel',
            'ShowcaseBadgeLabel',
            'ShowcaseProgressLabel',
            'ShowcaseValueLabel',
            'ShowcaseActionLabel0',
            'ShowcaseActionLabel1',
            'ShowcaseActionLabel2',
            'GardenLevelChipLabel',
            'GardenLevelSubtitleLabel',
            'GardenLevelButtonLabel',
            'GardenHeroLitChipLabel',
            'GardenHeroElementLabel',
            'GardenHeroProgressLabel',
            'GardenHeroNextLabel',
            'GardenHeroSunLabel',
            'GardenHeroSunValue',
            'GardenArtSlotLabel0',
            'GardenArtSlotStatus0',
            'GardenArtSlotLabel1',
            'GardenArtSlotStatus1',
            'ShowcaseLitPercentLabel',
            'ShowcaseLitCountLabel',
        ];
        const showcaseHiddenLabels = new Set(['ShowcaseStageChipLabel', 'ShowcaseLitPercentLabel', 'ShowcaseLitCountLabel']);
        names.forEach((name) => {
            const parent =
                name.startsWith('GardenHero') || name.startsWith('GardenArt') || name.startsWith('ShowcaseLit')
                    ? this.gardenHeroRoot
                    : this.levelRailRoot;
            const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
            if (existing) {
                if (showcaseHiddenLabels.has(name)) {
                    existing.node.active = false;
                    return;
                }
                const isGardenOnly =
                    name.startsWith('GardenHero') ||
                    name.startsWith('GardenArt') ||
                    name === 'GardenLevelButtonLabel' ||
                    name === 'GardenLevelChipLabel' ||
                    name === 'GardenLevelSubtitleLabel';
                const isShowcaseOnly = name.startsWith('Showcase');
                existing.node.active = !!this.runtime && (isGardenOnly ? this.runtime.currentPage === 'garden' : isShowcaseOnly ? this.runtime.currentPage === 'showcase' : false);
            }
        });

        if (!this.runtime) {
            return;
        }

        if (this.runtime.currentPage === 'garden' && this.gardenHeroRoot) {
            const size = this.getNodeSize(this.gardenHeroRoot);
            const layout = this.getGardenHeroPrototypeLayout(size);
            const type = this.getGardenTypography(size.width);
            const { unit, progressBarWidth, progressBarY, bottleX, bottleY, bottleHeight } = layout;
            const bottleTop = size.height / 2 - bottleY - bottleHeight;
            const progressBarTop = size.height / 2 - progressBarY - 8 * unit;
            const litChip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'GardenHeroLitChipLabel');
            litChip.string = '';
            litChip.node.active = false;

            const elementLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'GardenHeroElementLabel');
            this.placeSimpleLabel(elementLabel, size.width, size.height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 0, COLORS.subText);
            elementLabel.string = '';
            elementLabel.node.active = false;

            const progressLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'GardenHeroProgressLabel');
            this.placeSimpleLabel(
                progressLabel,
                size.width,
                size.height,
                { x: 16 * unit, y: progressBarTop - 12 * unit, width: progressBarWidth, height: 12 * unit },
                Math.max(type.buttonSm.fontSize, 9.5 * unit),
                12 * unit,
                true,
                0,
                new Color(211, 154, 39, 255),
            );
            progressLabel.string = `${this.runtime.gardenPage.litNodeCount}/${this.runtime.gardenPage.totalNodeCount}`;

            const nextLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'GardenHeroNextLabel');
            this.placeSimpleLabel(
                nextLabel,
                size.width,
                size.height,
                { x: 0, y: 0, width: 0, height: 0 },
                1,
                1,
                false,
                0,
                COLORS.text,
            );
            nextLabel.string = this.runtime.gardenPage.nextNodeTitle
                ? `下一处 ${this.runtime.gardenPage.nextNodeTitle} · ${this.runtime.gardenPage.nextNodeCost} 阳光`
                : '已全部点亮';
            nextLabel.node.active = false;

            const sunLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'GardenHeroSunLabel');
            this.placeSimpleLabel(
                sunLabel,
                size.width,
                size.height,
                { x: bottleX + size.width / 2 + 32 * unit, y: bottleTop + 10 * unit, width: 42 * unit, height: 12 * unit },
                9.2 * unit,
                11.5 * unit,
                true,
                0,
                COLORS.text,
            );
            sunLabel.string = '阳光';

            const sunValue = this.ensureRuntimeLabel(this.gardenHeroRoot, 'GardenHeroSunValue');
            this.placeSimpleLabel(
                sunValue,
                size.width,
                size.height,
                { x: bottleX + size.width / 2 + 32 * unit, y: bottleTop + 22 * unit, width: 48 * unit, height: 16 * unit },
                12.5 * unit,
                14 * unit,
                true,
                0,
                new Color(211, 154, 39, 255),
            );
            sunValue.string = `${this.runtime.totalSunshine}`;

            for (let index = 0; index < 2; index += 1) {
                const slotLabel = this.gardenHeroRoot.getChildByName(`GardenArtSlotLabel${index}`)?.getComponent(Label) ?? null;
                const slotStatus = this.gardenHeroRoot.getChildByName(`GardenArtSlotStatus${index}`)?.getComponent(Label) ?? null;
                slotLabel && (slotLabel.node.active = false);
                slotStatus && (slotStatus.node.active = false);
            }

            if (this.levelRailRoot) {
                const levelSize = this.getNodeSize(this.levelRailRoot);
                const layout = this.getGardenLevelCardLayout(levelSize);
                const levelUnit = layout.unit;
                const nextLevel = getMainLevelDefinition(Math.max(0, this.runtime.currentLevelNumber));
                const levelChip = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenLevelChipLabel');
                this.placeSimpleLabel(levelChip, levelSize.width, levelSize.height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 0, new Color(0, 0, 0, 0));
                levelChip.string = '';
                levelChip.node.active = false;
                this.levelRailLabel &&
                    this.placeSimpleLabel(
                        this.levelRailLabel,
                        levelSize.width,
                        levelSize.height,
                        layout.levelRect,
                        12.5 * levelUnit,
                        18 * levelUnit,
                        true,
                        2,
                        new Color(124, 92, 42, 255),
                    );
                this.levelRailLabel && (this.levelRailLabel.string = `${this.runtime.currentLevelNumber}关`);
                const levelSubtitle = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenLevelSubtitleLabel');
                this.placeSimpleLabel(
                    levelSubtitle,
                    levelSize.width,
                    levelSize.height,
                    layout.costRect,
                    11.4 * levelUnit,
                    18 * levelUnit,
                    true,
                    0,
                    new Color(165, 118, 30, 255),
                );
                levelSubtitle.string = `× ${Math.max(1, nextLevel.solution.flowers.length)}`;
                levelSubtitle.node.active = true;
                const levelButton = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenLevelButtonLabel');
                this.placeSimpleLabel(
                    levelButton,
                    levelSize.width,
                    levelSize.height,
                    layout.buttonRect,
                    15.2 * levelUnit,
                    22 * levelUnit,
                    true,
                    1,
                    new Color(126, 86, 22, 255),
                );
                levelButton.string = '进入';
            }
        }

        if (this.runtime.currentPage === 'showcase' && this.levelRailRoot && this.gardenHeroRoot) {
            const showcaseLitCount = this.getShowcaseLitCount(this.runtime.gardenPage);
            const railSize = this.getNodeSize(this.levelRailRoot);
            const railUnit = Math.min(railSize.width / 357, railSize.height / 126);
            const innerInset = 18 * railUnit;
            const chipWidth = 76 * railUnit;
            const titleWidth = Math.min(railSize.width - innerInset * 2 - chipWidth - 18 * railUnit, 196 * railUnit);
            if (this.headerRoot) {
                const stageChip = this.ensureRuntimeLabel(this.headerRoot, 'ShowcaseStageChipLabel');
                stageChip.node.active = false;
            }
            const percent = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ShowcaseLitPercentLabel');
            percent.node.active = false;
            const count = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ShowcaseLitCountLabel');
            count.node.active = false;

            const badge = this.ensureRuntimeLabel(this.levelRailRoot, 'ShowcaseBadgeLabel');
            this.placeSimpleLabel(
                badge,
                railSize.width,
                railSize.height,
                { x: railSize.width - innerInset - chipWidth + 10 * railUnit, y: 9 * railUnit, width: chipWidth - 10 * railUnit, height: 24 * railUnit },
                11 * railUnit,
                16 * railUnit,
                true,
                1,
                new Color(140, 125, 104, 255),
            );
            badge.string = this.getShowcaseBadgeLabel();
            if (this.levelRailLabel) {
                this.placeSimpleLabel(
                    this.levelRailLabel,
                    railSize.width,
                    railSize.height,
                    { x: (railSize.width - titleWidth) / 2, y: 20 * railUnit, width: titleWidth, height: 24 * railUnit },
                    15 * railUnit,
                    20 * railUnit,
                    true,
                    1,
                    COLORS.text,
                );
                this.levelRailLabel.string = this.getShowcasePanelTitle(this.runtime.gardenPage);
                this.levelRailLabel.node.active = true;
            }
            const progressLabel = this.ensureRuntimeLabel(this.levelRailRoot, 'ShowcaseProgressLabel');
            this.placeSimpleLabel(
                progressLabel,
                railSize.width,
                railSize.height,
                { x: railSize.width * 0.5 - 82 * railUnit, y: 54 * railUnit, width: 72 * railUnit, height: 16 * railUnit },
                10.5 * railUnit,
                14 * railUnit,
                true,
                0,
                COLORS.subText,
            );
            progressLabel.string =
                this.showcaseViewMode === 'replay' ? '\u56de\u653e\u8fdb\u5ea6' : this.showcaseViewMode === 'complete' ? '\u89c2\u8d4f\u8fdb\u5ea6' : '\u82b1\u56ed\u8fdb\u5ea6';
            const value = this.ensureRuntimeLabel(this.levelRailRoot, 'ShowcaseValueLabel');
            this.placeSimpleLabel(
                value,
                railSize.width,
                railSize.height,
                { x: railSize.width * 0.5 + 8 * railUnit, y: 54 * railUnit, width: 44 * railUnit, height: 16 * railUnit },
                10.5 * railUnit,
                14 * railUnit,
                true,
                0,
                COLORS.success,
            );
            value.string = `${showcaseLitCount}/${this.runtime.gardenPage.totalNodeCount}`;

            this.showcaseActionRects.forEach((button, index) => {
                const label = this.ensureRuntimeLabel(this.levelRailRoot!, `ShowcaseActionLabel${index}`);
                this.placeSimpleLabel(label, railSize.width, railSize.height, button.rect, 14 * railUnit, 18 * railUnit, true, 1, COLORS.text);
                label.string = this.getShowcaseActionLabel(button.key);
            });
        }
    }

    private renderInventoryLabels(): void {
        const inventoryVisible = !!this.runtime && this.runtime.currentPage === 'inventory';
        const parents = [this.gardenHeroRoot, this.levelRailRoot, this.rewardPreviewRoot, this.lockedHintRoot];
        const names = [
            'InventoryHeroTitle',
            'InventoryHeroCurrent',
            'InventoryHeroRecommend',
            'InventoryClearLabel',
            'InventoryLevelChip0',
            'InventoryLevelTitle0',
            'InventoryLevelDetail0',
            'InventoryLevelHint0',
            'InventoryLevelChip1',
            'InventoryLevelTitle1',
            'InventoryLevelDetail1',
            'InventoryLevelHint1',
            'InventoryRewardChip0',
            'InventoryRewardTitle0',
            'InventoryRewardDetail0',
            'InventoryRewardHint0',
            'InventoryRewardChip1',
            'InventoryRewardTitle1',
            'InventoryRewardDetail1',
            'InventoryRewardHint1',
            'InventoryHintChip0',
            'InventoryHintTitle0',
            'InventoryHintDetail0',
            'InventoryHint0',
            'InventoryHintChip1',
            'InventoryHintTitle1',
            'InventoryHintDetail1',
            'InventoryHint1',
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = inventoryVisible;
                }
            });
        });

        if (!this.runtime || !inventoryVisible || !this.runtime.inventory || !this.gardenHeroRoot) {
            return;
        }

        const inventory = this.runtime.inventory;
        if (this.runtime.currentPage === 'inventory') {
            const clear = this.ensureRuntimeLabel(this.gardenHeroRoot, 'InventoryClearLabel');
            clear.node.active = !!this.inventoryClearRect;
            if (this.inventoryClearRect) {
                const heroSize = this.getNodeSize(this.gardenHeroRoot);
                this.placeSimpleLabel(clear, heroSize.width, heroSize.height, this.inventoryClearRect, 12, 16, true, 1, COLORS.text);
                clear.string = '\u5378\u4e0b';
            }
            ['InventoryHeroTitle', 'InventoryHeroCurrent', 'InventoryHeroRecommend'].forEach((name) => {
                const label = this.gardenHeroRoot?.getChildByName(name)?.getComponent(Label) ?? null;
                if (label) {
                    label.node.active = false;
                }
            });
        } else {
            ['InventoryHeroTitle', 'InventoryHeroCurrent', 'InventoryHeroRecommend', 'InventoryClearLabel'].forEach((name) => {
                const label = this.gardenHeroRoot?.getChildByName(name)?.getComponent(Label) ?? null;
                if (label) {
                    label.node.active = false;
                }
            });
        }

        this.renderInventoryGridLabels(this.levelRailRoot, 'levelRail', 0);
        this.renderInventoryGridLabels(this.rewardPreviewRoot, 'reward', 2);
        this.renderInventoryGridLabels(this.lockedHintRoot, 'hint', 4);
    }

    private renderInventoryGridLabels(
        parent: Node | null,
        root: 'levelRail' | 'reward' | 'hint',
        startIndex: number,
    ): void {
        if (!parent || !this.runtime?.inventory) {
            return;
        }
        const inventory = this.runtime.inventory;
        const items = inventory.items.slice(startIndex, startIndex + 2);
        const parentSize = this.getNodeSize(parent);
        const prefix = root === 'levelRail' ? 'InventoryLevel' : root === 'reward' ? 'InventoryReward' : 'InventoryHint';
        for (let localIndex = 0; localIndex < 2; localIndex += 1) {
            const chip = this.ensureRuntimeLabel(parent, `${prefix}Chip${localIndex}`);
            const title = this.ensureRuntimeLabel(parent, `${prefix}Title${localIndex}`);
            const detail = this.ensureRuntimeLabel(parent, `${prefix}Detail${localIndex}`);
            const hint = this.ensureRuntimeLabel(parent, `${prefix}${localIndex}`);
            const item = items[localIndex] ?? null;
            const rect = this.inventoryItemRects.find((entry) => entry.root === root && entry.flowerId === item?.flowerId)?.rect ?? null;
            chip.node.active = !!item && !!rect;
            title.node.active = !!item && !!rect;
            detail.node.active = !!item && !!rect;
            hint.node.active = !!item && !!rect;
            if (!item || !rect) {
                continue;
            }
            this.placeSimpleLabel(chip, parentSize.width, parentSize.height, { x: rect.x + 12, y: rect.y + 12, width: 54, height: 16 }, 9, 12, true, 1, item.recommended ? CARD_TEXT_ACCENT : item.rarity === 'rare' ? new Color(185, 99, 138, 255) : new Color(94, 156, 62, 255));
            chip.string = item.recommended ? '\u63a8\u8350' : item.rarity === 'rare' ? 'SR' : 'R';
            this.placeSimpleLabel(title, parentSize.width, parentSize.height, { x: rect.x + 70, y: rect.y + 34, width: rect.width - 78, height: 18 }, 11, 15, true, 0, COLORS.text);
            title.string = item.flowerName;
            this.placeSimpleLabel(detail, parentSize.width, parentSize.height, { x: rect.x + 70, y: rect.y + 54, width: rect.width - 78, height: 14 }, 9, 12, false, 0, COLORS.subText);
            detail.string = `${item.rarity === 'rare' ? '\u7a00\u6709' : '\u5e38\u89c1'}  x${item.count}`;
            this.placeSimpleLabel(hint, parentSize.width, parentSize.height, { x: rect.x + 70, y: rect.y + 88, width: rect.width - 78, height: 14 }, 9, 12, false, 0, inventory.currentFlowerId === item.flowerId ? CARD_TEXT_ACCENT : COLORS.subText);
            hint.string = inventory.currentFlowerId === item.flowerId ? '\u5df2\u653e\u5165' : '\u70b9\u51fb\u653e\u5165';
        }
    }

    private renderCodexPageLabels(): void {
        const parents = [this.gardenHeroRoot, this.rewardPreviewRoot, this.lockedHintRoot, this.levelRailRoot];
        const names = [
            'CodexSummaryChip',
            'CodexSummaryTitle',
            'CodexSummaryCopy',
            'CodexSummaryFlowerStat',
            'CodexSummaryGardenStat',
            'CodexSeedChip',
            'CodexSeedTitle',
            'CodexSeedFlowers',
            'CodexSeedStatus',
            'CodexSeedProgress',
            'CodexSeedAction',
            'CodexChallengeChip',
            'CodexChallengeTitle',
            'CodexChallengeStatus',
            'CodexChallengeAction',
            'CodexFlowerChip',
            'CodexFlowerSource',
            'CodexFlowerCount',
            ...Array.from({ length: 6 }, (_, index) => [`CodexFlowerRarity${index}`, `CodexFlowerName${index}`, `CodexFlowerStatus${index}`]).flat(),
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = !!this.runtime && this.runtime.currentPage === 'codex';
                }
            });
        });

        if (!this.runtime || this.runtime.currentPage !== 'codex' || !this.gardenHeroRoot) {
            return;
        }

        const summarySize = this.getNodeSize(this.gardenHeroRoot);
        const unit = Math.min(summarySize.width / 357, summarySize.height / 108);
        const summaryChip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'CodexSummaryChip');
        this.placeSimpleLabel(summaryChip, summarySize.width, summarySize.height, { x: 16 * unit, y: 14 * unit, width: 52 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        summaryChip.string = '\u6536\u85cf';
        const summaryTitle = this.ensureRuntimeLabel(this.gardenHeroRoot, 'CodexSummaryTitle');
        this.placeSimpleLabel(summaryTitle, summarySize.width, summarySize.height, { x: 16 * unit, y: 40 * unit, width: 170 * unit, height: 22 * unit }, 17 * unit, 21 * unit, true, 0, COLORS.text);
        summaryTitle.string = '\u82b1\u79cd\u56fe\u9274';
        const summaryCopy = this.ensureRuntimeLabel(this.gardenHeroRoot, 'CodexSummaryCopy');
        this.placeSimpleLabel(summaryCopy, summarySize.width, summarySize.height, { x: 16 * unit, y: 63 * unit, width: 180 * unit, height: 14 * unit }, 10 * unit, 14 * unit, false, 0, COLORS.subText);
        summaryCopy.string = '\u5148\u6536\u96c6\u82b1\u79cd';
        const flowerStat = this.ensureRuntimeLabel(this.gardenHeroRoot, 'CodexSummaryFlowerStat');
        this.placeSimpleLabel(flowerStat, summarySize.width, summarySize.height, { x: 16 * unit, y: 78 * unit, width: 106 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        flowerStat.string = `\u82b1\u79cd ${this.runtime.codex.ownedFlowerCount}/${this.runtime.codex.totalFlowerCount}`;
        const gardenStat = this.ensureRuntimeLabel(this.gardenHeroRoot, 'CodexSummaryGardenStat');
        this.placeSimpleLabel(gardenStat, summarySize.width, summarySize.height, { x: 130 * unit, y: 78 * unit, width: 116 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        gardenStat.string = `\u82b1\u623f ${this.runtime.codex.unlockedThemeCount}/${this.runtime.codex.totalThemeCount}`;

        if (this.runtime.codex.activeTab === 'flower') {
            this.renderCodexFlowerPageLabels(unit);
        }
    }

    private renderCodexFlowerPageLabels(unit: number): void {
        if (!this.runtime || !this.rewardPreviewRoot || !this.lockedHintRoot || !this.levelRailRoot) {
            return;
        }
        const pouch = this.runtime.codex.featuredSeedPouch;
        const seedSize = this.getNodeSize(this.rewardPreviewRoot);
        const seedChip = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'CodexSeedChip');
        this.placeSimpleLabel(seedChip, seedSize.width, seedSize.height, { x: 16 * unit, y: 14 * unit, width: 58 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        seedChip.string = '\u793c\u76d2';
        const seedTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'CodexSeedTitle');
        this.placeSimpleLabel(seedTitle, seedSize.width, seedSize.height, { x: 106 * unit, y: 32 * unit, width: seedSize.width - 212 * unit, height: 22 * unit }, 17 * unit, 22 * unit, true, 0, COLORS.text);
        seedTitle.string = pouch?.title ?? '\u672c\u671f\u793c\u76d2';
        const seedFlowers = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'CodexSeedFlowers');
        this.placeSimpleLabel(seedFlowers, seedSize.width, seedSize.height, { x: 106 * unit, y: 54 * unit, width: seedSize.width - 212 * unit, height: 16 * unit }, 10 * unit, 14 * unit, false, 0, COLORS.subText);
        seedFlowers.string = pouch?.flowerNames.slice(0, 2).join(' / ') || '\u53ef\u5f00\u51fa\u65b0\u82b1';
        const seedStatus = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'CodexSeedStatus');
        this.placeSimpleLabel(seedStatus, seedSize.width, seedSize.height, { x: 106 * unit, y: 75 * unit, width: 70 * unit, height: 16 * unit }, 10 * unit, 14 * unit, false, 0, pouch?.status === 'ready' ? new Color(46, 158, 88, 255) : new Color(201, 124, 105, 255));
        seedStatus.string = pouch ? `\u8fd8\u5dee ${Math.max(0, pouch.targetStars - pouch.currentStars)} \u661f` : '\u5f85\u5f00\u542f';
        const seedProgress = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'CodexSeedProgress');
        this.placeSimpleLabel(seedProgress, seedSize.width, seedSize.height, { x: seedSize.width - 126 * unit, y: 92 * unit, width: 36 * unit, height: 14 * unit }, 9 * unit, 12 * unit, false, 2, CARD_TEXT_ACCENT);
        seedProgress.string = pouch ? `${pouch.currentStars}/${pouch.targetStars}\u661f` : '';
        const seedAction = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'CodexSeedAction');
        this.placeSimpleLabel(seedAction, seedSize.width, seedSize.height, { x: seedSize.width - 100 * unit, y: 50 * unit, width: 84 * unit, height: 30 * unit }, 12 * unit, 16 * unit, true, 1, COLORS.text);
        seedAction.string = this.buildCodexFlowerCtaText(this.runtime.codex);

        const challengeSize = this.getNodeSize(this.lockedHintRoot);
        const challengeChip = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexChallengeChip');
        this.placeSimpleLabel(challengeChip, challengeSize.width, challengeSize.height, { x: 16 * unit, y: 12 * unit, width: 56 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        challengeChip.string = '\u8bd5\u70bc';
        const challengeTitle = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexChallengeTitle');
        this.placeSimpleLabel(challengeTitle, challengeSize.width, challengeSize.height, { x: 16 * unit, y: 34 * unit, width: 120 * unit, height: 20 * unit }, 16 * unit, 20 * unit, true, 0, COLORS.text);
        challengeTitle.string = this.runtime.challenge.name;
        const challengeStatus = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexChallengeStatus');
        this.placeSimpleLabel(challengeStatus, challengeSize.width, challengeSize.height, { x: 16 * unit, y: 56 * unit, width: 132 * unit, height: 14 * unit }, 10 * unit, 14 * unit, false, 0, COLORS.subText);
        challengeStatus.string = this.runtime.challenge.unlocked ? `\u8fd8\u5dee ${this.runtime.challenge.remainingStarsToNextChest} \u661f\u5f00\u793c\u76d2` : '\u5f85\u5f00\u542f';
        const challengeAction = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexChallengeAction');
        this.placeSimpleLabel(challengeAction, challengeSize.width, challengeSize.height, { x: challengeSize.width - 100 * unit, y: 38 * unit, width: 84 * unit, height: 30 * unit }, 12 * unit, 16 * unit, true, 1, COLORS.text);
        challengeAction.string = this.runtime.challenge.unlocked ? '\u53bb\u8bd5\u70bc' : '\u5f85\u5f00\u542f';

        const listSize = this.getNodeSize(this.levelRailRoot);
        const listChip = this.ensureRuntimeLabel(this.levelRailRoot, 'CodexFlowerChip');
        this.placeSimpleLabel(listChip, listSize.width, listSize.height, { x: 16 * unit, y: 14 * unit, width: 72 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        listChip.string = '\u82b1\u79cd';
        const source = this.ensureRuntimeLabel(this.levelRailRoot, 'CodexFlowerSource');
        this.placeSimpleLabel(source, listSize.width, listSize.height, { x: 110 * unit, y: 16 * unit, width: 120 * unit, height: 14 * unit }, 10 * unit, 14 * unit, false, 0, CARD_TEXT_MUTED);
        source.string = '\u8bd5\u70bc\u89e3\u9501';
        const count = this.ensureRuntimeLabel(this.levelRailRoot, 'CodexFlowerCount');
        this.placeSimpleLabel(count, listSize.width, listSize.height, { x: listSize.width - 72 * unit, y: 16 * unit, width: 56 * unit, height: 14 * unit }, 12 * unit, 14 * unit, true, 2, CARD_TEXT_ACCENT);
        count.string = `${this.runtime.codex.ownedFlowerCount}/${this.runtime.codex.totalFlowerCount}`;
        this.runtime.codex.flowerEntries.slice(0, 6).forEach((entry, index) => {
            const column = index % 2;
            const row = Math.floor(index / 2);
            const cardWidth = (listSize.width - 24 * unit - 10 * unit) / 2;
            const x = 12 * unit + column * (cardWidth + 10 * unit);
            const y = 42 * unit + row * (82 * unit + 10 * unit);
            const rarity = this.ensureRuntimeLabel(this.levelRailRoot!, `CodexFlowerRarity${index}`);
            this.placeSimpleLabel(rarity, listSize.width, listSize.height, { x: x + 62 * unit, y: y + 12 * unit, width: 44 * unit, height: 16 * unit }, 9 * unit, 12 * unit, true, 1, entry.rarity === 'rare' ? new Color(185, 99, 138, 255) : new Color(94, 156, 62, 255));
            rarity.string = entry.rarity === 'rare' ? 'SR' : 'R';
            const name = this.ensureRuntimeLabel(this.levelRailRoot!, `CodexFlowerName${index}`);
            this.placeSimpleLabel(name, listSize.width, listSize.height, { x: x + 62 * unit, y: y + 34 * unit, width: cardWidth - 68 * unit, height: 18 * unit }, 13 * unit, 17 * unit, true, 0, entry.owned ? COLORS.text : new Color(138, 129, 116, 255));
            name.string = entry.owned ? entry.flowerName : '\u672a\u77e5\u82b1\u79cd';
            const status = this.ensureRuntimeLabel(this.levelRailRoot!, `CodexFlowerStatus${index}`);
            this.placeSimpleLabel(status, listSize.width, listSize.height, { x: x + 62 * unit, y: y + 56 * unit, width: cardWidth - 68 * unit, height: 12 * unit }, 9 * unit, 12 * unit, false, 0, entry.owned ? CARD_TEXT_ACCENT : COLORS.subText);
            status.string = entry.owned ? '\u5df2\u6536\u85cf' : '\u5f85\u89e3\u9501';
        });
    }

    private renderCodexGardenLabels(): void {
        const heroParent = this.runtime?.currentPage === 'codex' ? this.rewardPreviewRoot : this.gardenHeroRoot;
        const parents = [this.gardenHeroRoot, this.rewardPreviewRoot, this.levelRailRoot];
        const names = [
            'CodexGardenChip',
            'CodexGardenTitle',
            'CodexGardenLitChip',
            'CodexGardenSlotChip',
            'CodexGardenNextLabel',
            'CodexGardenSlotLabel',
            'CodexGardenHeroAction0',
            'CodexGardenHeroAction1',
            'CodexGardenThemeTitle0',
            'CodexGardenThemeStatus0',
            'CodexGardenThemeTitle1',
            'CodexGardenThemeStatus1',
            'CodexGardenThemeTitle2',
            'CodexGardenThemeStatus2',
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = !!this.runtime && this.isCodexGardenLayout();
                }
            });
        });

        if (!this.runtime || !this.isCodexGardenLayout() || !heroParent || !this.levelRailRoot) {
            return;
        }

        const heroSize = this.getNodeSize(heroParent);
        const unit = Math.min(heroSize.width / 357, heroSize.height / 326);
        const chip = this.ensureRuntimeLabel(heroParent, 'CodexGardenChip');
        this.placeSimpleLabel(chip, heroSize.width, heroSize.height, { x: 16 * unit, y: 14 * unit, width: 56 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        chip.string = '\u82b1\u623f';
        const title = this.ensureRuntimeLabel(heroParent, 'CodexGardenTitle');
        this.placeSimpleLabel(title, heroSize.width, heroSize.height, { x: heroSize.width - 220 * unit, y: 16 * unit, width: 204 * unit, height: 20 * unit }, 18 * unit, 22 * unit, true, 1, COLORS.text);
        title.string = this.runtime.gardenPage.themeName;
        const litChip = this.ensureRuntimeLabel(heroParent, 'CodexGardenLitChip');
        this.placeSimpleLabel(litChip, heroSize.width, heroSize.height, { x: 26 * unit, y: 80 * unit, width: 92 * unit, height: 22 * unit }, 10 * unit, 12 * unit, true, 1, COLORS.text);
        litChip.string = `\u5df2\u70b9\u4eae ${this.runtime.gardenPage.litNodeCount}/${this.runtime.gardenPage.totalNodeCount}`;
        const slotChip = this.ensureRuntimeLabel(heroParent, 'CodexGardenSlotChip');
        this.placeSimpleLabel(slotChip, heroSize.width, heroSize.height, { x: heroSize.width - 120 * unit, y: 80 * unit, width: 100 * unit, height: 22 * unit }, 10 * unit, 12 * unit, true, 1, COLORS.text);
        slotChip.string = `\u82b1\u4f4d ${this.runtime.gardenPage.unlockedSlotCount}/${this.runtime.gardenPage.totalSlotCount}`;
        const nextLabel = this.ensureRuntimeLabel(heroParent, 'CodexGardenNextLabel');
        this.placeSimpleLabel(nextLabel, heroSize.width, heroSize.height, { x: 16 * unit, y: 226 * unit, width: 280 * unit, height: 18 * unit }, 10 * unit, 14 * unit, false, 0, COLORS.subText);
        nextLabel.string = this.runtime.gardenPage.nextNodeTitle ? `\u4e0b\u4e00\u5904\uff1a${this.runtime.gardenPage.nextNodeTitle}  ${this.runtime.gardenPage.nextNodeCost}\u9633\u5149` : '\u8fd9\u5ea7\u82b1\u623f\u5df2\u5168\u90e8\u70b9\u4eae';
        const slotLabel = this.ensureRuntimeLabel(heroParent, 'CodexGardenSlotLabel');
        this.placeSimpleLabel(slotLabel, heroSize.width, heroSize.height, { x: 16 * unit, y: 244 * unit, width: 200 * unit, height: 18 * unit }, 10 * unit, 14 * unit, false, 0, COLORS.subText);
        slotLabel.string = `\u82b1\u4f4d\u89e3\u9501 ${this.runtime.gardenPage.unlockedSlotCount}/${this.runtime.gardenPage.totalSlotCount}`;
        this.codexGardenHeroActionRects.forEach((entry, index) => {
            const label = this.ensureRuntimeLabel(heroParent, `CodexGardenHeroAction${index}`);
            this.placeSimpleLabel(label, heroSize.width, heroSize.height, entry.rect, 12 * unit, 16 * unit, true, 1, entry.key === 'inventory' ? COLORS.text : COLORS.subText);
            label.string = entry.key === 'inventory' ? '\u53bb\u79cd\u82b1' : '\u770b\u5168\u666f';
        });

        const railSize = this.getNodeSize(this.levelRailRoot);
        this.runtime.codex.gardenEntries.slice(0, 3).forEach((entry, index) => {
            const rect = this.codexGardenThemeRects[index];
            if (!rect) {
                return;
            }
            const titleLabel = this.ensureRuntimeLabel(this.levelRailRoot!, `CodexGardenThemeTitle${index}`);
            this.placeSimpleLabel(titleLabel, railSize.width, railSize.height, { x: rect.rect.x + 8, y: rect.rect.y + 42, width: rect.rect.width - 16, height: 12 }, 9, 12, true, 1, entry.unlocked ? COLORS.text : CARD_TEXT_ACCENT);
            titleLabel.string = entry.unlocked ? entry.themeName : '\u5f85\u89e3\u9501';
            const statusLabel = this.ensureRuntimeLabel(this.levelRailRoot!, `CodexGardenThemeStatus${index}`);
            this.placeSimpleLabel(statusLabel, railSize.width, railSize.height, { x: rect.rect.x + 8, y: rect.rect.y + 54, width: rect.rect.width - 16, height: 10 }, 8, 10, false, 1, CARD_TEXT_MUTED);
            statusLabel.string = entry.unlocked ? `${entry.litNodeCount}/${entry.totalNodeCount}` : `Lv.${index === 1 ? 3 : 5}`;
        });
    }

    private renderLeaderboardLabels(): void {
        const parents = [this.gardenHeroRoot, this.levelRailRoot];
        const names = [
            'LeaderboardSummaryChip',
            'LeaderboardSummaryTitle',
            'LeaderboardSummaryCopy',
            'LeaderboardStatLevel',
            'LeaderboardStatStars',
            'LeaderboardStatGarden',
            'LeaderboardRefresh',
            'LeaderboardInvite',
            'LeaderboardPanelTitle',
            'LeaderboardPanelHint',
            ...Array.from({ length: 5 }, (_, index) => [`LeaderboardRank${index}`, `LeaderboardName${index}`, `LeaderboardStatus${index}`, `LeaderboardScore${index}`]).flat(),
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = !!this.runtime && this.runtime.currentPage === 'leaderboard';
                }
            });
        });
        if (!this.runtime || this.runtime.currentPage !== 'leaderboard' || !this.gardenHeroRoot || !this.levelRailRoot) {
            return;
        }

        const summarySize = this.getNodeSize(this.gardenHeroRoot);
        const unit = Math.min(summarySize.width / 357, summarySize.height / 118);
        const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'LeaderboardSummaryChip');
        this.placeSimpleLabel(chip, summarySize.width, summarySize.height, { x: 16 * unit, y: 14 * unit, width: 62 * unit, height: 20 * unit }, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        chip.string = '\u597d\u53cb\u699c';
        const title = this.ensureRuntimeLabel(this.gardenHeroRoot, 'LeaderboardSummaryTitle');
        this.placeSimpleLabel(title, summarySize.width, summarySize.height, { x: 16 * unit, y: 40 * unit, width: 228 * unit, height: 22 * unit }, 17 * unit, 21 * unit, true, 0, COLORS.text);
        title.string = '\u548c\u597d\u53cb\u6bd4\u4e00\u6bd4\u82b1\u56ed\u8fdb\u5ea6';
        const copy = this.ensureRuntimeLabel(this.gardenHeroRoot, 'LeaderboardSummaryCopy');
        this.placeSimpleLabel(copy, summarySize.width, summarySize.height, { x: 16 * unit, y: 64 * unit, width: 236 * unit, height: 14 * unit }, 10 * unit, 14 * unit, false, 0, COLORS.subText);
        copy.string = '\u4e3b\u7ebf\u3001\u661f\u7ea7\u548c\u82b1\u56ed\u8fdb\u5ea6\u4f1a\u540c\u6b65';
        const stats = [
            { name: 'LeaderboardStatLevel', text: `\u4e3b\u7ebf ${this.runtime.currentLevelNumber}`, color: CARD_TEXT_ACCENT },
            { name: 'LeaderboardStatStars', text: `\u661f\u7ea7 ${this.runtime.challenge.stars}`, color: new Color(68, 134, 201, 255) },
            { name: 'LeaderboardStatGarden', text: `\u82b1\u56ed ${this.runtime.gardenPage.litNodeCount}/${this.runtime.gardenPage.totalNodeCount}`, color: new Color(87, 160, 91, 255) },
        ];
        const statGap = 8 * unit;
        const statWidth = (summarySize.width - 32 * unit - statGap * 2) / 3;
        stats.forEach((stat, index) => {
            const label = this.ensureRuntimeLabel(this.gardenHeroRoot!, stat.name);
            this.placeSimpleLabel(label, summarySize.width, summarySize.height, { x: 16 * unit + index * (statWidth + statGap), y: 78 * unit, width: statWidth, height: 28 * unit }, 11 * unit, 14 * unit, true, 1, stat.color);
            label.string = stat.text;
        });
        this.leaderboardActionRects.forEach((action) => {
            const label = this.ensureRuntimeLabel(this.gardenHeroRoot!, action.key === 'refresh' ? 'LeaderboardRefresh' : 'LeaderboardInvite');
            this.placeSimpleLabel(label, summarySize.width, summarySize.height, action.rect, 12 * unit, 16 * unit, true, 1, action.key === 'refresh' ? COLORS.subText : COLORS.text);
            label.string = action.key === 'refresh' ? '\u5237\u65b0' : '\u9080\u8bf7';
        });

        const panelSize = this.getNodeSize(this.levelRailRoot);
        const panelUnit = Math.min(panelSize.width / 357, panelSize.height / 420);
        const panelTitle = this.ensureRuntimeLabel(this.levelRailRoot, 'LeaderboardPanelTitle');
        this.placeSimpleLabel(panelTitle, panelSize.width, panelSize.height, { x: 16 * panelUnit, y: 14 * panelUnit, width: 90 * panelUnit, height: 20 * panelUnit }, 15 * panelUnit, 18 * panelUnit, true, 0, COLORS.text);
        panelTitle.string = '\u597d\u53cb\u6392\u884c';
        const panelHint = this.ensureRuntimeLabel(this.levelRailRoot, 'LeaderboardPanelHint');
        this.placeSimpleLabel(panelHint, panelSize.width, panelSize.height, { x: panelSize.width - 170 * panelUnit, y: 17 * panelUnit, width: 154 * panelUnit, height: 14 * panelUnit }, 10 * panelUnit, 13 * panelUnit, false, 2, COLORS.subText);
        panelHint.string = '\u5fae\u4fe1\u597d\u53cb\u6700\u65b0\u8fdb\u5ea6';

        this.runtime.leaderboard?.entries.slice(0, 5).forEach((entry, index) => {
            const rect = this.leaderboardEntryRects[index]?.rect;
            if (!rect) {
                return;
            }
            const rank = this.ensureRuntimeLabel(this.levelRailRoot!, `LeaderboardRank${index}`);
            this.placeSimpleLabel(rank, panelSize.width, panelSize.height, { x: rect.x + 10 * panelUnit, y: rect.y + 12 * panelUnit, width: 28 * panelUnit, height: 28 * panelUnit }, 13 * panelUnit, 16 * panelUnit, true, 1, entry.rank === 1 ? COLORS.text : COLORS.subText);
            rank.string = `#${entry.rank}`;
            const name = this.ensureRuntimeLabel(this.levelRailRoot!, `LeaderboardName${index}`);
            this.placeSimpleLabel(name, panelSize.width, panelSize.height, { x: rect.x + 48 * panelUnit, y: rect.y + 10 * panelUnit, width: 86 * panelUnit, height: 18 * panelUnit }, 14 * panelUnit, 18 * panelUnit, true, 0, entry.isPlayer ? new Color(68, 134, 201, 255) : COLORS.text);
            name.string = entry.name;
            const status = this.ensureRuntimeLabel(this.levelRailRoot!, `LeaderboardStatus${index}`);
            this.placeSimpleLabel(status, panelSize.width, panelSize.height, { x: rect.x + 48 * panelUnit, y: rect.y + 31 * panelUnit, width: rect.width - 142 * panelUnit, height: 14 * panelUnit }, 10 * panelUnit, 13 * panelUnit, false, 0, COLORS.subText);
            status.string = entry.statusLabel;
            const score = this.ensureRuntimeLabel(this.levelRailRoot!, `LeaderboardScore${index}`);
            this.placeSimpleLabel(score, panelSize.width, panelSize.height, { x: rect.x + rect.width - 78 * panelUnit, y: rect.y + 18 * panelUnit, width: 64 * panelUnit, height: 18 * panelUnit }, 12 * panelUnit, 16 * panelUnit, true, 2, CARD_TEXT_ACCENT);
            score.string = `${entry.score}`;
        });
    }

    private placeHeaderLabels(width: number, height: number): void {
        if (this.runtime?.currentPage === 'home') {
            const unit = width / 357;
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 96 * unit) / 2, y: 9 * unit, width: 96 * unit, height: 20 * unit }, 15 * unit, 18 * unit, true, 1, COLORS.text);
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 1, COLORS.subText);
            return;
        }
        if (this.isGardenPageLayout()) {
            const unit = Math.min(width / 357, height / 88);
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 1, COLORS.subText);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 110 * unit) / 2, y: 28 * unit, width: 110 * unit, height: 22 * unit }, 16 * unit, 20 * unit, true, 1, COLORS.text);
            return;
        }
        if (this.isShowcasePageLayout()) {
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 1, COLORS.subText);
            const unit = Math.min(width / 373, height / 58);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 220 * unit) / 2, y: 2 * unit, width: 220 * unit, height: 30 * unit }, 14 * unit, 18 * unit, true, 1, COLORS.text);
            return;
        }
        if (this.isCodexPageLayout() || this.isLeaderboardPageLayout()) {
            const unit = Math.min(width / 357, height / 56);
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: (width - 116 * unit) / 2, y: 8 * unit, width: 116 * unit, height: 22 * unit }, 13 * unit, 16 * unit, true, 1, CARD_TEXT_MUTED);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 180 * unit) / 2, y: 30 * unit, width: 180 * unit, height: 26 * unit }, 18 * unit, 24 * unit, true, 1, COLORS.text);
            return;
        }
        if (this.isInventoryPageLayout()) {
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: width * 0.3, y: 14, width: width * 0.4, height: 18 }, 13, 18, true, 1, COLORS.subText);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: width * 0.24, y: 34, width: width * 0.52, height: 34 }, 24, 30, true, 1, COLORS.text);
            return;
        }
        this.placeSimpleLabel(this.titleLabel, width, height, { x: 26, y: 10, width: width - 214, height: 42 }, 30, 38, true, 0, COLORS.text);
        this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 28, y: 56, width: width - 220, height: 24 }, 14, 20, true, 0, COLORS.subText);
    }

    private placeHeroLabels(width: number, height: number, scale: number): void {
        if (this.runtime?.currentPage === 'home') {
            const unit = width / 309;
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 12 * unit, y: 14 * unit, width: 74 * unit, height: 18 * unit }, 9 * unit, 12 * unit, true, 1, new Color(122, 106, 81, 255));
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: width - 70 * unit, y: 14 * unit, width: 58 * unit, height: 18 * unit }, 9 * unit, 12 * unit, true, 1, new Color(94, 156, 62, 255));
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 18 * unit, y: height - 32 * unit, width: 124 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, new Color(154, 112, 37, 255));
            const codexLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HomeHeroCodexLabel');
            codexLabel.node.active = false;
            codexLabel.string = '';
            const leaderboardLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HomeHeroLeaderboardLabel');
            leaderboardLabel.node.active = false;
            leaderboardLabel.string = '';
            return;
        }
        if (this.isGardenPageLayout()) {
            const unit = Math.min(width / 357, height / 392);
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: (width - 136 * unit) / 2, y: 14 * unit, width: 136 * unit, height: 24 * unit }, 16 * unit, 20 * unit, true, 1, COLORS.text);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 0, COLORS.subText);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            return;
        }
        if (this.isShowcasePageLayout()) {
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.subText);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            return;
        }
        if (this.isCodexGardenLayout()) {
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.subText);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            return;
        }
        if (this.isCodexPageLayout() || this.isLeaderboardPageLayout()) {
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.subText);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            return;
        }
        if (this.isInventoryPageLayout()) {
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.subText);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            return;
        }

        this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 28 * scale, y: 18 * scale, width: width - 180 * scale, height: 34 * scale }, 28 * scale, 34 * scale, true, 0, COLORS.text);
        this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 28 * scale, y: 60 * scale, width: width - 192 * scale, height: 34 * scale }, 15 * scale, 22 * scale, true, 0, COLORS.subText);
        this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 28 * scale, y: height - 88 * scale, width: width - 56 * scale, height: 48 * scale }, 15 * scale, 22 * scale, true, 0, COLORS.text);
    }

    private placeSimpleLabel(
        label: Label | null,
        parentWidth: number,
        parentHeight: number,
        rect: RectLayout,
        fontSize: number,
        lineHeight: number,
        bold: boolean,
        align: TextAlign,
        color: Color,
    ): void {
        if (!label) {
            return;
        }

        const snappedWidth = Math.max(0, Math.round(rect.width));
        const snappedHeight = Math.max(0, Math.round(rect.height));
        const snappedX = Math.round(rect.x + snappedWidth / 2 - parentWidth / 2);
        const snappedY = Math.round(parentHeight / 2 - rect.y - snappedHeight / 2);
        const transform = label.node.getComponent(UITransform) ?? label.node.addComponent(UITransform);
        transform.setContentSize(snappedWidth, snappedHeight);
        label.node.setPosition(snappedX, snappedY, 0);
        label.fontSize = Math.max(8, Math.round(fontSize));
        label.lineHeight = Math.max(label.fontSize + 4, Math.round(lineHeight));
        label.isBold = bold;
        label.color = color;
        const alignLabel = label as Label & { _horizontalAlign: number; _verticalAlign: number };
        alignLabel._horizontalAlign = align;
        alignLabel._verticalAlign = 1;
    }

    private fillLayoutRect(
        graphics: Graphics,
        parentWidth: number,
        parentHeight: number,
        rect: RectLayout,
        radius: number,
        fill: Color,
        stroke: Color,
    ): void {
        this.fillRoundRect(
            graphics,
            rect.x - parentWidth / 2,
            parentHeight / 2 - rect.y - rect.height,
            rect.width,
            rect.height,
            radius,
            fill,
            stroke,
        );
    }

    private getGardenLevelCardLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        contentRect: RectLayout;
        infoRect: RectLayout;
        levelRect: RectLayout;
        costRect: RectLayout;
        buttonRect: RectLayout;
        dividerY: number;
        sunCenterX: number;
        sunCenterY: number;
    } {
        const unit = Math.min(size.width / 136, size.height / 86);
        const contentRect = {
            x: 10 * unit,
            y: 10 * unit,
            width: size.width - 20 * unit,
            height: size.height - 20 * unit,
        };
        const infoRect = {
            x: contentRect.x + 12 * unit,
            y: contentRect.y + 11 * unit,
            width: contentRect.width - 24 * unit,
            height: 20 * unit,
        };
        const dividerY = infoRect.y + infoRect.height + 7 * unit;
        const buttonRect = {
            x: contentRect.x + 12 * unit,
            y: dividerY + 9 * unit,
            width: contentRect.width - 24 * unit,
            height: 31 * unit,
        };
        const levelRect = {
            x: infoRect.x + 4 * unit,
            y: infoRect.y,
            width: infoRect.width * 0.42,
            height: infoRect.height,
        };
        const sunCenterX = infoRect.x + infoRect.width * 0.58;
        const sunCenterY = infoRect.y + infoRect.height / 2;
        const costRect = {
            x: sunCenterX + 8 * unit,
            y: infoRect.y,
            width: Math.max(16 * unit, infoRect.x + infoRect.width - (sunCenterX + 8 * unit) - 2 * unit),
            height: infoRect.height,
        };
        return {
            unit,
            contentRect,
            infoRect,
            levelRect,
            costRect,
            buttonRect,
            dividerY,
            sunCenterX,
            sunCenterY,
        };
    }

    private getGardenSupportCardLayout(
        size: Readonly<{ width: number; height: number }>,
        slotCount: number,
    ): {
        unit: number;
        slotLayouts: Array<{
            slotRect: RectLayout;
            iconRect: RectLayout;
            titleRect: RectLayout;
            statusRect: RectLayout;
            stateCenterX: number;
            stateCenterY: number;
        }>;
    } {
        const unit = Math.min(size.width / 248, size.height / 86);
        const contentRect = {
            x: 12 * unit,
            y: 12 * unit,
            width: size.width - 24 * unit,
            height: size.height - 24 * unit,
        };
        const gap = 7 * unit;
        const normalizedCount = Math.max(1, slotCount);
        const slotWidth = (contentRect.width - gap * Math.max(0, normalizedCount - 1)) / normalizedCount;
        const slotHeight = contentRect.height;
        const slotLayouts = Array.from({ length: normalizedCount }, (_, index) => {
            const slotRect = {
                x: contentRect.x + index * (slotWidth + gap),
                y: contentRect.y,
                width: slotWidth,
                height: slotHeight,
            };
            const iconSize = Math.min(26 * unit, slotHeight - 18 * unit);
            const iconRect = {
                x: slotRect.x + 6 * unit,
                y: slotRect.y + (slotHeight - iconSize) / 2,
                width: iconSize,
                height: iconSize,
            };
            const textY = slotRect.y + (slotHeight - 14 * unit) / 2;
            const titleRect = {
                x: iconRect.x + iconRect.width + 8 * unit,
                y: textY,
                width: 24 * unit,
                height: 14 * unit,
            };
            const statusRect = {
                x: titleRect.x + titleRect.width + 4 * unit,
                y: textY,
                width: Math.max(14 * unit, slotRect.x + slotRect.width - 14 * unit - (titleRect.x + titleRect.width + 4 * unit)),
                height: 14 * unit,
            };
            return {
                slotRect,
                iconRect,
                titleRect,
                statusRect,
                stateCenterX: slotRect.x + slotRect.width - 8 * unit,
                stateCenterY: slotRect.y + slotRect.height / 2,
            };
        });
        return {
            unit,
            slotLayouts,
        };
    }

    private getGardenSectionChipRect(): RectLayout {
        return {
            x: 14,
            y: 12,
            width: 60,
            height: 20,
        };
    }

    private getGardenUiScale(parentWidth: number): number {
        return parentWidth / 357;
    }

    private getGardenTypography(parentWidth: number): {
        chip: { fontSize: number; lineHeight: number };
        buttonSm: { fontSize: number; lineHeight: number };
        buttonMd: { fontSize: number; lineHeight: number };
        cardTitle: { fontSize: number; lineHeight: number };
        cardMeta: { fontSize: number; lineHeight: number };
        cardMetaMuted: { fontSize: number; lineHeight: number };
    } {
        const ui = this.getGardenUiScale(parentWidth);
        return {
            chip: { fontSize: 10.5 * ui, lineHeight: 15 * ui },
            buttonSm: { fontSize: 11.5 * ui, lineHeight: 16 * ui },
            buttonMd: { fontSize: 16 * ui, lineHeight: 20 * ui },
            cardTitle: { fontSize: 13.5 * ui, lineHeight: 18 * ui },
            cardMeta: { fontSize: 11.5 * ui, lineHeight: 16 * ui },
            cardMetaMuted: { fontSize: 10 * ui, lineHeight: 14 * ui },
        };
    }

    private getGardenCardMetric(parentWidth: number): {
        inset: number;
        chipHeight: number;
        previewHeight: number;
        titleHeight: number;
        statusHeight: number;
        buttonHeight: number;
    } {
        const ui = this.getGardenUiScale(parentWidth);
        return {
            inset: 10 * ui,
            chipHeight: 20 * ui,
            previewHeight: 34 * ui,
            titleHeight: 14 * ui,
            statusHeight: 11 * ui,
            buttonHeight: 24 * ui,
        };
    }

    private placeGardenSectionChip(label: Label | null, parentWidth: number, parentHeight: number, text: string): void {
        const chipRect = this.getGardenSectionChipRect();
        const type = this.getGardenTypography(parentWidth);
        const ui = this.getGardenUiScale(parentWidth);
        this.placeSimpleLabel(
            label,
            parentWidth,
            parentHeight,
            {
                x: chipRect.x * ui,
                y: chipRect.y * ui,
                width: chipRect.width * ui,
                height: chipRect.height * ui,
            },
            type.chip.fontSize,
            type.chip.lineHeight,
            true,
            1,
            CARD_TEXT_ACCENT,
        );
        if (label) {
            label.string = text;
        }
    }

    private getGardenSecondaryButtonSpec(parentWidth: number): { width: number; height: number; radius: number; fontSize: number; lineHeight: number } {
        const ui = this.getGardenUiScale(parentWidth);
        const type = this.getGardenTypography(parentWidth);
        return {
            width: 84 * ui,
            height: 32 * ui,
            radius: 16 * ui,
            fontSize: type.buttonMd.fontSize,
            lineHeight: type.buttonMd.lineHeight,
        };
    }

    private getGardenSmallButtonSpec(parentWidth: number): { width: number; height: number; radius: number; fontSize: number; lineHeight: number } {
        const ui = this.getGardenUiScale(parentWidth);
        const type = this.getGardenTypography(parentWidth);
        return {
            width: 74 * ui,
            height: 28 * ui,
            radius: 14 * ui,
            fontSize: type.buttonSm.fontSize,
            lineHeight: type.buttonSm.lineHeight,
        };
    }

    private placeTapNode(node: Node, parentWidth: number, parentHeight: number, rect: RectLayout): void {
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(rect.width, rect.height);
        node.setPosition(rect.x + rect.width / 2 - parentWidth / 2, parentHeight / 2 - rect.y - rect.height / 2, 0);
    }

    private setNodeRect(node: Node | null, x: number, y: number, width: number, height: number): void {
        if (!node) {
            return;
        }
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(width, height);
        node.setPosition(x, y, 0);
    }

    private getNodeSize(node: Node): { width: number; height: number } {
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        return {
            width: transform.contentSize.width,
            height: transform.contentSize.height,
        };
    }

    private fillRoundRect(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fill: Color,
        stroke: Color,
    ): void {
        graphics.fillColor = fill;
        graphics.roundRect(x, y, width, height, radius);
        graphics.fill();
        if (stroke.a > 0) {
            graphics.lineWidth = 1.2;
            graphics.strokeColor = stroke;
            graphics.roundRect(x, y, width, height, radius);
            graphics.stroke();
        }
    }

    private drawGardenSupportSlotStateIcon(
        graphics: Graphics,
        state: 'locked' | 'empty' | 'planted',
        centerX: number,
        centerY: number,
        size: number,
    ): void {
        const radius = size / 2;
        if (state === 'planted') {
            graphics.fillColor = new Color(126, 199, 102, 255);
            graphics.circle(centerX, centerY, radius);
            graphics.fill();
            graphics.strokeColor = new Color(104, 171, 84, 220);
            graphics.lineWidth = 1.2;
            graphics.circle(centerX, centerY, radius - 1);
            graphics.stroke();
            return;
        }

        if (state === 'empty') {
            graphics.fillColor = new Color(255, 249, 239, 255);
            graphics.circle(centerX, centerY, radius);
            graphics.fill();
            graphics.strokeColor = new Color(211, 190, 152, 220);
            graphics.lineWidth = 1.2;
            graphics.circle(centerX, centerY, radius - 1);
            graphics.stroke();
            graphics.strokeColor = new Color(202, 168, 110, 220);
            graphics.lineWidth = 1.6;
            graphics.moveTo(centerX - radius * 0.4, centerY);
            graphics.lineTo(centerX + radius * 0.4, centerY);
            graphics.moveTo(centerX, centerY - radius * 0.4);
            graphics.lineTo(centerX, centerY + radius * 0.4);
            graphics.stroke();
            return;
        }

        graphics.fillColor = new Color(236, 232, 224, 255);
        graphics.circle(centerX, centerY, radius);
        graphics.fill();
        graphics.strokeColor = new Color(192, 182, 168, 220);
        graphics.lineWidth = 1.2;
        graphics.circle(centerX, centerY, radius - 1);
        graphics.stroke();
        graphics.strokeColor = new Color(138, 123, 101, 220);
        graphics.lineWidth = 1.4;
        graphics.moveTo(centerX - radius * 0.34, centerY - radius * 0.08);
        graphics.lineTo(centerX + radius * 0.34, centerY - radius * 0.08);
        graphics.moveTo(centerX - radius * 0.2, centerY + radius * 0.22);
        graphics.lineTo(centerX + radius * 0.2, centerY + radius * 0.22);
        graphics.stroke();
    }

    private drawHeaderCircleGlyph(
        graphics: Graphics,
        key: 'home' | 'back',
        centerX: number,
        centerY: number,
        scale: number,
    ): void {
        graphics.strokeColor = new Color(121, 99, 74, 255);
        graphics.lineWidth = Math.max(1.6, 2 * scale);

        if (key === 'back') {
            graphics.moveTo(centerX + 6 * scale, centerY + 10 * scale);
            graphics.lineTo(centerX - 5 * scale, centerY);
            graphics.lineTo(centerX + 6 * scale, centerY - 10 * scale);
            graphics.stroke();
            return;
        }

        graphics.moveTo(centerX - 10 * scale, centerY - 1 * scale);
        graphics.lineTo(centerX, centerY + 10 * scale);
        graphics.lineTo(centerX + 10 * scale, centerY - 1 * scale);
        graphics.stroke();
        graphics.moveTo(centerX - 7 * scale, centerY - 1 * scale);
        graphics.lineTo(centerX - 7 * scale, centerY - 10 * scale);
        graphics.lineTo(centerX + 7 * scale, centerY - 10 * scale);
        graphics.lineTo(centerX + 7 * scale, centerY - 1 * scale);
        graphics.stroke();
        graphics.moveTo(centerX - 2.5 * scale, centerY - 10 * scale);
        graphics.lineTo(centerX - 2.5 * scale, centerY - 4 * scale);
        graphics.lineTo(centerX + 2.5 * scale, centerY - 4 * scale);
        graphics.lineTo(centerX + 2.5 * scale, centerY - 10 * scale);
        graphics.stroke();
    }

    private drawStatIcon(graphics: Graphics, index: number, centerX: number, centerY: number): void {
        if (index === 0) {
            graphics.fillColor = new Color(244, 182, 77, 255);
            graphics.moveTo(centerX, centerY + 10);
            graphics.lineTo(centerX - 6, centerY - 2);
            graphics.lineTo(centerX + 2, centerY - 2);
            graphics.lineTo(centerX - 2, centerY - 14);
            graphics.lineTo(centerX + 8, centerY + 0);
            graphics.lineTo(centerX + 1, centerY + 0);
            graphics.close();
            graphics.fill();
            return;
        }

        if (index === 1) {
            graphics.fillColor = new Color(247, 186, 53, 255);
            graphics.circle(centerX, centerY, 9);
            graphics.fill();
            graphics.strokeColor = new Color(217, 141, 48, 220);
            graphics.lineWidth = 1;
            graphics.circle(centerX, centerY, 8.4);
            graphics.stroke();
            return;
        }

        if (index === 2) {
            graphics.fillColor = new Color(255, 223, 104, 255);
            graphics.circle(centerX, centerY + 1, 9);
            graphics.fill();
            graphics.fillColor = new Color(165, 104, 47, 255);
            graphics.circle(centerX, centerY + 1, 5);
            graphics.fill();
            return;
        }

        graphics.fillColor = new Color(250, 141, 163, 255);
        graphics.moveTo(centerX, centerY - 7);
        graphics.bezierCurveTo(centerX - 10, centerY - 16, centerX - 18, centerY - 2, centerX, centerY + 11);
        graphics.bezierCurveTo(centerX + 18, centerY - 2, centerX + 10, centerY - 16, centerX, centerY - 7);
        graphics.close();
        graphics.fill();
    }

    private drawHomeHeaderShortcutIcon(
        graphics: Graphics,
        key: 'codex' | 'leaderboard',
        centerX: number,
        centerY: number,
        scale: number,
    ): void {
        if (key === 'codex') {
            graphics.fillColor = new Color(255, 242, 198, 255);
            graphics.moveTo(centerX, centerY + 10 * scale);
            graphics.lineTo(centerX - 11 * scale, centerY + 1 * scale);
            graphics.lineTo(centerX, centerY - 8 * scale);
            graphics.lineTo(centerX + 11 * scale, centerY + 1 * scale);
            graphics.close();
            graphics.fill();
            graphics.fillColor = new Color(255, 249, 234, 255);
            graphics.roundRect(centerX - 8 * scale, centerY - 9 * scale, 16 * scale, 14 * scale, 4 * scale);
            graphics.fill();
            graphics.strokeColor = new Color(197, 150, 58, 255);
            graphics.lineWidth = Math.max(1, 1.4 * scale);
            graphics.moveTo(centerX, centerY + 10 * scale);
            graphics.lineTo(centerX - 11 * scale, centerY + 1 * scale);
            graphics.lineTo(centerX, centerY - 8 * scale);
            graphics.lineTo(centerX + 11 * scale, centerY + 1 * scale);
            graphics.close();
            graphics.stroke();
            graphics.roundRect(centerX - 8 * scale, centerY - 9 * scale, 16 * scale, 14 * scale, 4 * scale);
            graphics.stroke();
            graphics.moveTo(centerX, centerY - 9 * scale);
            graphics.lineTo(centerX, centerY - 1 * scale);
            graphics.stroke();
            graphics.fillColor = new Color(138, 198, 112, 255);
            graphics.ellipse(centerX - 2.4 * scale, centerY + 1 * scale, 2.2 * scale, 3.6 * scale);
            graphics.fill();
            graphics.ellipse(centerX + 2.4 * scale, centerY + 1 * scale, 2.2 * scale, 3.6 * scale);
            graphics.fill();
            return;
        }

        this.fillRoundRect(
            graphics,
            centerX - 11 * scale,
            centerY - 11 * scale,
            22 * scale,
            22 * scale,
            11 * scale,
            new Color(255, 240, 194, 255),
            new Color(0, 0, 0, 0),
        );
        this.fillRoundRect(graphics, centerX - 7 * scale, centerY - 9 * scale, 4 * scale, 7 * scale, 2 * scale, new Color(224, 180, 66, 255), new Color(0, 0, 0, 0));
        this.fillRoundRect(graphics, centerX - 1 * scale, centerY - 9 * scale, 4 * scale, 13 * scale, 2 * scale, new Color(242, 202, 85, 255), new Color(0, 0, 0, 0));
        this.fillRoundRect(graphics, centerX + 5 * scale, centerY - 9 * scale, 4 * scale, 17 * scale, 2 * scale, new Color(125, 189, 106, 255), new Color(0, 0, 0, 0));
        graphics.strokeColor = new Color(154, 119, 80, 90);
        graphics.lineWidth = Math.max(1, 1.2 * scale);
        graphics.moveTo(centerX - 9 * scale, centerY - 9 * scale);
        graphics.lineTo(centerX + 11 * scale, centerY - 9 * scale);
        graphics.stroke();
    }

    private drawHomeSettingsIcon(graphics: Graphics, centerX: number, centerY: number, scale: number): void {
        graphics.strokeColor = new Color(136, 116, 96, 255);
        graphics.lineWidth = Math.max(1, 1.4 * scale);
        for (let index = 0; index < 8; index += 1) {
            const angle = (Math.PI * 2 * index) / 8;
            const inner = 5.5 * scale;
            const outer = 8.4 * scale;
            graphics.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
            graphics.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
        }
        graphics.stroke();
        graphics.fillColor = new Color(244, 240, 232, 255);
        graphics.circle(centerX, centerY, 6.2 * scale);
        graphics.fill();
        graphics.strokeColor = new Color(136, 116, 96, 255);
        graphics.lineWidth = Math.max(1, 1.2 * scale);
        graphics.circle(centerX, centerY, 6.2 * scale);
        graphics.stroke();
        graphics.fillColor = new Color(136, 116, 96, 255);
        graphics.circle(centerX, centerY, 2.2 * scale);
        graphics.fill();
    }

    private drawHomeStatIcon(graphics: Graphics, index: number, centerX: number, centerY: number, scale: number): void {
        if (index === 0) {
            graphics.fillColor = new Color(255, 216, 78, 255);
            graphics.strokeColor = new Color(223, 165, 42, 255);
            graphics.lineWidth = Math.max(1, 1.2 * scale);
            graphics.moveTo(centerX + 2 * scale, centerY + 10 * scale);
            graphics.lineTo(centerX - 7 * scale, centerY - 1 * scale);
            graphics.lineTo(centerX - 1 * scale, centerY - 1 * scale);
            graphics.lineTo(centerX - 4 * scale, centerY - 10 * scale);
            graphics.lineTo(centerX + 7 * scale, centerY + 2 * scale);
            graphics.lineTo(centerX + 1 * scale, centerY + 2 * scale);
            graphics.close();
            graphics.fill();
            graphics.stroke();
            graphics.fillColor = new Color(255, 255, 255, 166);
            graphics.moveTo(centerX, centerY + 7 * scale);
            graphics.lineTo(centerX - 4 * scale, centerY + 1 * scale);
            graphics.lineTo(centerX - 1 * scale, centerY + 1 * scale);
            graphics.close();
            graphics.fill();
            return;
        }

        if (index === 1) {
            graphics.fillColor = new Color(255, 201, 58, 255);
            graphics.circle(centerX, centerY, 6 * scale);
            graphics.fill();
            graphics.strokeColor = new Color(221, 161, 20, 255);
            graphics.lineWidth = Math.max(1, 1.2 * scale);
            graphics.circle(centerX, centerY, 6 * scale);
            graphics.stroke();
            return;
        }

        if (index === 2) {
            graphics.fillColor = new Color(255, 223, 104, 255);
            graphics.circle(centerX, centerY, 6 * scale);
            graphics.fill();
            graphics.fillColor = new Color(165, 104, 47, 255);
            graphics.circle(centerX, centerY, 3 * scale);
            graphics.fill();
            return;
        }

        graphics.fillColor = new Color(232, 102, 102, 255);
        graphics.moveTo(centerX, centerY + 7 * scale);
        graphics.bezierCurveTo(centerX - 10 * scale, centerY + 16 * scale, centerX - 18 * scale, centerY + 2 * scale, centerX, centerY - 11 * scale);
        graphics.bezierCurveTo(centerX + 18 * scale, centerY + 2 * scale, centerX + 10 * scale, centerY + 16 * scale, centerX, centerY + 7 * scale);
        graphics.close();
        graphics.fill();
    }

    private drawHomeActionButton(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fill: Color,
        stroke: Color,
    ): void {
        this.fillRoundRect(
            graphics,
            x,
            y + Math.max(1, height * 0.08),
            width,
            height,
            radius,
            new Color(193, 159, 87, 26),
            new Color(0, 0, 0, 0),
        );
        this.fillRoundRect(graphics, x, y, width, height, radius, fill, stroke);
    }

    private drawSecondaryActionButton(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fill: Color,
        stroke: Color,
        highlighted: boolean,
    ): void {
        this.fillRoundRect(graphics, x, y, width, height, radius, fill, stroke);
        if (highlighted) {
            this.fillRoundRect(graphics, x + 1, y + 1, width - 2, height - 2, Math.max(7, radius - 2), new Color(255, 255, 255, 32), new Color(0, 0, 0, 0));
        }
    }

    private ensureRuntimeLabel(parent: Node, name: string): Label {
        let node = parent.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = parent.layer;
            node.parent = parent;
            node.addComponent(UITransform);
            node.addComponent(Label);
        }

        return node.getComponent(Label) ?? node.addComponent(Label);
    }

    private ensureRuntimeTapNode(parent: Node, name: string): Node {
        let node = parent.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = parent.layer;
            node.parent = parent;
            node.addComponent(UITransform);
        }

        return node;
    }

    private safeOff(node: Node | null, handler: (...args: unknown[]) => void): void {
        const maybeNode = node as (Node & { isValid?: boolean }) | null;
        if (!maybeNode || maybeNode.isValid === false) {
            return;
        }
        maybeNode.off(Node.EventType.TOUCH_END, handler, this);
    }

    private handleHeaderTap(event: EventTouch): void {
        if (!this.headerRoot || this.headerActionRects.length === 0) {
            return;
        }

        const target = this.findNodeRectHit(this.headerRoot, event, this.headerActionRects);
        if (!target) {
            return;
        }

        this.handleHeaderAction(target.key);
    }

    private handleHeaderActionLabelTap(event: EventTouch): void {
        const currentTarget = (event as EventTouch & { currentTarget?: RuntimeInteractiveNode | null }).currentTarget ?? null;
        const actionKey = currentTarget?.__huahuaHeaderActionKey;
        if (!actionKey) {
            return;
        }

        this.stopEventBubble(event);
        this.handleHeaderAction(actionKey);
    }

    private handleHeaderAction(actionKey: HeaderActionKey): void {
        if (actionKey === 'codex') {
            this.openPage('garden');
            return;
        }
        if (actionKey === 'leaderboard') {
            void this.refreshLeaderboardPage();
            return;
        }
        if (actionKey === 'home') {
            this.openPage('home');
            return;
        }
        if (actionKey === 'back') {
            if (this.runtime?.currentPage === 'inventory') {
                this.openPage(this.resolveInventoryEntryPage());
                return;
            }
            if (this.runtime?.currentPage === 'showcase') {
                this.openPage('garden');
                return;
            }
            this.openPage('home');
            return;
        }
        if (actionKey === 'system') {
            this.showOverlay('status', '璁剧疆\n闊虫晥 / 鎸姩 / 甯姪');
            return;
        }

        if (this.runtime?.currentPage === 'garden') {
            this.showOverlay('garden', `\u82b1\u623f\u684c\u9762\n\u4e3b\u9898 ${this.runtime.gardenPage.selectedIndex + 1}/${this.runtime.gardenPage.totalThemeCount}\n\u5df2\u70b9\u4eae ${this.runtime.gardenPage.litNodeCount}/${this.runtime.gardenPage.totalNodeCount}`);
            return;
        }
        if (this.runtime?.currentPage === 'inventory') {
            this.showOverlay('garden', `\u82b1\u4f4d\u7f16\u8f91\n${this.runtime.inventory?.slotTitle ?? '\u82b1\u4f4d'}\n${this.runtime.inventory?.currentFlowerName ?? '\u6682\u672a\u79cd\u690d'}`);
            return;
        }
        if (this.runtime?.currentPage === 'codex') {
            this.showOverlay('codex', this.buildCodexOverlayText());
            return;
        }
        if (this.runtime?.currentPage === 'leaderboard') {
            this.showOverlay('status', this.runtime.leaderboard ? `\u597d\u53cb\u699c\n\u5f53\u524d\u6392\u540d ${this.runtime.leaderboard.playerRank}\n${this.runtime.leaderboard.refreshedAtText}` : '\u597d\u53cb\u699c');
            return;
        }
        this.showOverlay('status', `\u6676\u82b1\u8d4f\u89c8\n${this.runtime?.gardenPage.themeName ?? '\u82b1\u56ed\u5168\u666f'}`);
    }

    private handleCurrencyTap(event?: EventTouch): void {
        if (this.runtime?.currentPage === 'home' && this.currencyRoot && this.homeResourceActionRects.length > 0 && event) {
            const target =
                this.findNodeRectHit(this.currencyRoot, event, this.homeResourceActionRects) ??
                this.findNodeRectHit(
                    this.currencyRoot,
                    event,
                    this.homeResourceActionRects.map((action) => ({
                        ...action,
                        rect: {
                            x: Math.max(0, action.rect.x - 18),
                            y: Math.max(0, action.rect.y - 10),
                            width: action.rect.width + 36,
                            height: action.rect.height + 20,
                        },
                    })),
                );
            if (target) {
                this.handleHeaderAction(target.key);
                return;
            }
        }
        const progress = normalizeProgressionState(getProgressionState());
        this.showOverlay(
            'currency',
            `\u8d44\u6e90\u6982\u89c8\n\u4f53\u529b ${progress.stamina}/${progress.maxStamina}\n\u91d1\u5e01 ${progress.coins}  \u9633\u5149 ${progress.totalSunshine}\n\u7231\u5fc3 ${progress.maxLives}/${progress.maxLives}`,
        );
    }

    private handleGardenHeroTap(event: EventTouch): void {
        if (this.runtime?.currentPage === 'home') {
            this.openPage('garden');
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            if (this.gardenHeroRoot && this.gardenHeroActionRects.length > 0) {
                const target = this.findNodeRectHit(this.gardenHeroRoot, event, this.gardenHeroActionRects);
                if (target?.key === 'replay') {
                    this.openShowcasePage('garden', 'replay');
                    return;
                }
                if (this.gardenSunBottleRect && this.isNodeRectHit(this.gardenHeroRoot, event, this.gardenSunBottleRect)) {
                    this.handleGardenSunBottleTap();
                    return;
                }
            }
            this.openShowcasePage('garden', 'complete');
            return;
        }
        if (this.runtime?.currentPage === 'codex') {
            if (this.chapterTabsRoot && this.codexTabRects.length > 0) {
                const targetTab = this.findNodeRectHit(this.chapterTabsRoot, event, this.codexTabRects);
                if (targetTab) {
                    this.setCodexTab(targetTab.key);
                    return;
                }
            }
            if (this.runtime.codex.activeTab === 'garden' && this.rewardPreviewRoot && this.codexGardenHeroActionRects.length > 0) {
                const targetAction = this.findNodeRectHit(this.rewardPreviewRoot, event, this.codexGardenHeroActionRects);
                if (targetAction?.key === 'inventory') {
                    this.openPreferredFlowerInventory('codex');
                    return;
                }
                if (targetAction?.key === 'showcase') {
                    this.openShowcasePage('codex', 'complete');
                    return;
                }
            }
            this.showOverlay('codex', this.buildCodexOverlayText());
            return;
        }
        if (this.runtime?.currentPage === 'showcase') {
            if (event && this.levelRailRoot && this.showcaseActionRects.length > 0) {
                const target = this.findNodeRectHit(this.levelRailRoot, event, this.showcaseActionRects);
                if (target?.key === 'replay') {
                    this.startShowcaseReplay();
                    return;
                }
                if (target?.key === 'return') {
                    this.openPage('garden');
                    return;
                }
                if (target?.key === 'complete') {
                    this.showcaseViewMode = this.showcaseViewMode === 'current' ? 'complete' : 'current';
                    this.refreshHome();
                    return;
                }
            }
            this.openPage('garden');
            return;
        }
        if (this.runtime?.currentPage === 'inventory') {
            if (this.gardenHeroRoot && this.inventoryClearRect) {
                if (this.isNodeRectHit(this.gardenHeroRoot, event, this.inventoryClearRect)) {
                    const inventory = this.getInventoryRuntime();
                    if (inventory?.currentFlowerId) {
                        const next = clearFlowerInventorySlot(normalizeProgressionState(getProgressionState()), inventory.slotId);
                        setProgressionState({
                            ...next,
                            currentPage: 'inventory',
                        });
                        this.refreshHome();
                        this.showOverlay('reward', `\u5df2\u5378\u4e0b\n${inventory.slotTitle}`);
                        return;
                    }
                }
            }
            if (this.gardenHeroRoot && this.gardenArtworkSlotRects.length > 0) {
                const targetSlot = this.findNodeRectHit(this.gardenHeroRoot, event, this.gardenArtworkSlotRects);
                if (targetSlot) {
                    const slotSummary = this.runtime.gardenPage.slotSummaries.find((entry) => entry.slotId === targetSlot.slotId) ?? null;
                    if (!slotSummary?.unlocked) {
                        this.setGardenToastAnchor(this.gardenHeroRoot, targetSlot.anchorRect);
                        this.showOverlay('gardenToast', `\u672a\u89e3\u9501\n${slotSummary?.title ?? targetSlot.slotId}`);
                        return;
                    }
                    this.openFlowerInventory(targetSlot.slotId, this.resolveInventoryEntryPage());
                    return;
                }
            }
            return;
        }

        this.openPage('garden');
    }

    private handleTabsTap(event: EventTouch): void {
        if (!this.chapterTabsRoot) {
            return;
        }

        if (this.runtime?.currentPage === 'garden' && this.gardenThemeRects.length > 0) {
            const targetTheme = this.findNodeRectHit(this.chapterTabsRoot, event, this.gardenThemeRects);
            if (!targetTheme) {
                return;
            }
            if (!targetTheme.unlocked) {
                const entry = this.runtime.codex.gardenEntries[targetTheme.index];
                this.showOverlay('garden', `${entry?.themeName ?? '\u5f85\u89e3\u9501'}\n${entry?.statusLabel ?? '\u8bf7\u5148\u63a8\u8fdb\u4e3b\u7ebf\u548c\u82b1\u623f\u7b49\u7ea7'}`);
                return;
            }
            this.selectGardenTheme(targetTheme.index, 'garden');
            return;
        }

        if (this.tabRects.length === 0) {
            return;
        }

        const target = this.findNodeRectHit(this.chapterTabsRoot, event, this.tabRects);
        if (!target) {
            return;
        }

        if (target.key === 'codex') {
            this.openPage('garden');
            return;
        }
        if (target.key === 'challenge') {
            if (!target.locked) {
                this.openPage('challenge');
            } else {
                this.showOverlay('challenge', this.buildChallengeOverlayText());
            }
            return;
        }
        this.openPage('garden');
    }

    private handleInventoryGridTap(root: 'levelRail' | 'reward' | 'hint', event: EventTouch | undefined): boolean {
        if (!event || this.runtime?.currentPage !== 'inventory') {
            return false;
        }
        const inventory = this.getInventoryRuntime();
        if (!inventory) {
            return false;
        }
        const node = root === 'levelRail' ? this.levelRailRoot : root === 'reward' ? this.rewardPreviewRoot : this.lockedHintRoot;
        if (!node) {
            return false;
        }
        const target = this.findNodeRectHit(
            node,
            event,
            this.inventoryItemRects.filter((entry) => entry.root === root),
        );
        if (!target) {
            return false;
        }
        if (!inventory.unlocked) {
            this.setGardenToastAnchor(this.gardenHeroRoot, this.getInventorySlotAnchorRect(inventory.slotId) ?? target.rect);
            this.showOverlay('gardenToast', `\u672a\u89e3\u9501\n${inventory.slotTitle}`);
            return true;
        }
        const entryPage = this.resolveInventoryEntryPage();
        const next = assignFlowerToInventorySlot(normalizeProgressionState(getProgressionState()), inventory.slotId, target.flowerId);
        const item = inventory.items.find((entry) => entry.flowerId === target.flowerId) ?? null;
        setProgressionState({
            ...next,
            currentPage: entryPage,
        });
        this.refreshHome();
        this.showOverlay('reward', `\u5df2\u79cd\u4e0a\n${item?.flowerName ?? target.flowerId}`);
        return true;
    }

    private handleHomeTabLabelTap(event: EventTouch): void {
        const currentTarget = (event as EventTouch & { currentTarget?: RuntimeInteractiveNode | null }).currentTarget ?? null;
        const targetKey = currentTarget?.__huahuaHomeTabKey;
        if (!targetKey) {
            return;
        }

        this.stopEventBubble(event);
        if (targetKey === 'codex') {
            this.openPage('garden');
            return;
        }
        if (targetKey === 'challenge') {
            if (currentTarget.__huahuaHomeTabLocked) {
                this.showOverlay('challenge', this.buildChallengeOverlayText());
            } else {
                this.openPage('challenge');
            }
            return;
        }
        this.openPage('garden');
    }

    private handleLevelRailTap(event?: EventTouch): void {
        if (this.runtime?.currentPage === 'home') {
            this.openPage('garden');
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            this.startLevel();
            return;
        }
        if (this.runtime?.currentPage === 'inventory') {
            if (this.handleInventoryGridTap('levelRail', event)) {
                return;
            }
            const inventory = this.getInventoryRuntime();
            if (!inventory || inventory.items.length === 0) {
                this.openPage('challenge');
                return;
            }
            this.cycleInventorySelection();
            return;
        }
        if (this.runtime?.currentPage === 'showcase') {
            if (event && this.levelRailRoot && this.showcaseActionRects.length > 0) {
                const target = this.findNodeRectHit(this.levelRailRoot, event, this.showcaseActionRects);
                if (target?.key === 'complete') {
                    this.showcaseViewMode = this.showcaseViewMode === 'current' ? 'complete' : 'current';
                    this.refreshHome();
                    return;
                }
                if (target?.key === 'replay') {
                    this.startShowcaseReplay();
                    return;
                }
                if (target?.key === 'return') {
                    this.openPage('garden');
                    return;
                }
            }
            this.openPage('garden');
            return;
        }
        if (this.runtime?.currentPage === 'leaderboard') {
            if (!event) {
                this.openPage('home');
                return;
            }
            if (event && this.gardenHeroRoot && this.leaderboardActionRects.length > 0) {
                const action = this.findNodeRectHit(this.gardenHeroRoot, event, this.leaderboardActionRects);
                if (action?.key === 'refresh') {
                    void this.refreshLeaderboardPage();
                    return;
                }
                if (action?.key === 'invite') {
                    void this.handleLeaderboardInvite();
                    return;
                }
            }
            if (event && this.levelRailRoot && this.leaderboardEntryRects.length > 0) {
                const target = this.findNodeRectHit(this.levelRailRoot, event, this.leaderboardEntryRects);
                if (target) {
                    const detail = this.runtime.leaderboard?.entries.find((entry) => entry.rank === target.rank) ?? null;
                    if (detail) {
                        this.showOverlay('status', this.buildLeaderboardEntryOverlayText(detail));
                        return;
                    }
                }
            }
            void this.refreshLeaderboardPage();
            return;
        }
        if (this.runtime?.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden') {
            if (event && this.levelRailRoot && this.codexGardenThemeRects.length > 0) {
                const targetTheme = this.findNodeRectHit(this.levelRailRoot, event, this.codexGardenThemeRects);
                if (targetTheme) {
                    if (!targetTheme.unlocked) {
                        const entry = this.runtime.codex.gardenEntries[targetTheme.index];
                        this.showOverlay('garden', `${entry?.themeName ?? '\u5f85\u89e3\u9501'}\n${entry?.statusLabel ?? '\u8bf7\u5148\u63a8\u8fdb\u4e3b\u7ebf'}`);
                    } else {
                        this.selectGardenTheme(targetTheme.index, 'codex');
                    }
                    return;
                }
            }
            this.openPage('garden');
            return;
        }
        this.openPage('home');
    }

    private cycleGardenAtmosphereSlot(slotId: string, anchorRect?: RectLayout | null): boolean {
        const progress = normalizeProgressionState(getProgressionState());
        const slot = this.runtime?.gardenPage.slotSummaries.find((entry) => entry.slotId === slotId) ?? null;
        if (!slot) {
            return false;
        }
        if (!slot.unlocked) {
            this.setGardenToastAnchor(this.rewardPreviewRoot, anchorRect ?? null);
            this.showOverlay('gardenToast', `\u672a\u89e3\u9501\n${slot.title}`);
            return true;
        }

        const result = cycleFlowerhouseSlotAtmosphere(progress, slotId);
        if (!result) {
            return false;
        }

        setProgressionState({
            ...result.nextProgress,
            currentPage: 'garden',
        });
        this.setGardenToastAnchor(this.rewardPreviewRoot, anchorRect ?? null);
        this.refreshHome();
        this.showOverlay(
            'gardenToast',
            result.effect ? `${result.slotTitle}\n${result.effect.name}` : `${result.slotTitle}\n\u5df2\u5173\u95ed\u6c1b\u56f4`,
        );
        return true;
    }

    private handleRewardTap(event?: EventTouch): void {
        if (this.runtime?.currentPage === 'garden') {
            if (event && this.rewardPreviewRoot && this.gardenSupportRects.length > 0) {
                const target = this.findNodeRectHit(this.rewardPreviewRoot, event, this.gardenSupportRects);
                if (target?.kind === 'challenge') {
                    this.handleGardenSideLoopAction();
                    return;
                }
                if (target?.kind === 'slot' && target.slotId) {
                    if (this.cycleGardenAtmosphereSlot(target.slotId, target.rect)) {
                        return;
                    }
                }
            }
            const firstUnlockedSlot = this.runtime.gardenPage.slotSummaries.find((slot) => slot.unlocked) ?? null;
            if (firstUnlockedSlot) {
                this.cycleGardenAtmosphereSlot(firstUnlockedSlot.slotId);
            }
            return;
        }
        if (this.runtime?.currentPage === 'challenge') {
            this.handleChallengeRewardAction();
            return;
        }
        if (this.runtime?.currentPage === 'leaderboard') {
            void this.refreshLeaderboardPage();
            return;
        }
        if (this.runtime?.currentPage === 'codex') {
            if (this.runtime.codex.activeTab === 'garden') {
                this.openPreferredFlowerInventory('codex');
            } else {
                if (event && this.rewardPreviewRoot) {
                    const target = this.findNodeRectHit(
                        this.rewardPreviewRoot,
                        event,
                        this.codexFlowerActionRects.filter((entry) => entry.root === 'reward'),
                    );
                    if (target?.key === 'seedPouch') {
                        this.handleCodexRewardAction();
                        return;
                    }
                }
                this.handleCodexRewardAction();
            }
            return;
        }
        if (this.runtime?.currentPage === 'inventory') {
            if (this.handleInventoryGridTap('reward', event)) {
                return;
            }
            this.cycleInventorySelection();
            return;
        }
        if (this.runtime?.currentPage !== 'home') {
            this.openPage('home');
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        const summary = buildDailyTaskSummary(progress);
        if (summary.claimableReward.count > 0) {
            const next = claimDailyTaskRewards(progress);
            setProgressionState(next);
            const reward = summary.claimableReward;
            this.refreshHome();
            this.showOverlay('reward', `\u9886\u53d6\u6210\u529f\n+\u9633\u5149 ${reward.rewardSun}\n+\u91d1\u5e01 ${reward.rewardCoin}  +\u4f53\u529b ${reward.rewardStamina}`);
            return;
        }

        this.showOverlay('status', this.buildHomeDailyTaskOverlayText(progress));
    }

    private handleHintTap(event?: EventTouch): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (this.runtime?.currentPage === 'home') {
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            this.handleGardenSideLoopAction();
            return;
        }

        if (this.runtime?.currentPage === 'challenge') {
            this.startChallenge();
            return;
        }

        if (this.runtime?.currentPage === 'codex') {
            if (this.runtime.codex.activeTab === 'garden') {
                this.openShowcasePage('codex', 'complete');
            } else {
                if (event && this.lockedHintRoot) {
                    const target = this.findNodeRectHit(
                        this.lockedHintRoot,
                        event,
                        this.codexFlowerActionRects.filter((entry) => entry.root === 'hint'),
                    );
                    if (target?.key === 'challenge') {
                        this.openPage('challenge');
                        return;
                    }
                }
                this.openPage('challenge');
            }
            return;
        }
        if (this.runtime?.currentPage === 'inventory') {
            if (this.handleInventoryGridTap('hint', event)) {
                return;
            }
            const inventory = this.getInventoryRuntime();
            const entryPage = this.resolveInventoryEntryPage();
            if (!inventory) {
                this.openPage(entryPage);
                return;
            }
            if (entryPage === 'codex') {
                this.openPage(entryPage);
                return;
            }
            if (!inventory.unlocked) {
                this.setGardenToastAnchor(this.gardenHeroRoot, this.getInventorySlotAnchorRect(inventory.slotId));
                this.showOverlay('gardenToast', `\u8bf7\u5148\u70b9\u4eae\n${inventory.slotTitle}`);
                return;
            }
            if (inventory.currentFlowerId) {
                const fertilizeResult = useFertilizerOnFlower(normalizeProgressionState(getProgressionState()), inventory.slotId);
                if (fertilizeResult) {
                    setProgressionState({
                        ...fertilizeResult.nextProgress,
                        currentPage: 'inventory',
                    });
                    this.refreshHome();
                    this.showOverlay(
                        'reward',
                        `\u5df2\u65bd\u80a5\n${fertilizeResult.flowerName}\n${fertilizeResult.fertilizerName} -> ${fertilizeResult.stageLabel}`,
                    );
                    return;
                }

                const next = clearFlowerInventorySlot(normalizeProgressionState(getProgressionState()), inventory.slotId);
                setProgressionState({
                    ...next,
                    currentPage: 'inventory',
                });
                this.refreshHome();
                this.showOverlay('reward', `\u5df2\u5378\u4e0b\n${inventory.slotTitle}`);
                return;
            }
            if (inventory.ownedFlowerCount === 0) {
                this.openPage('challenge');
                return;
            }
            return;
        }

        if (this.runtime?.currentPage === 'showcase') {
            this.openPage('garden');
            return;
        }

        if (this.runtime?.currentPage === 'leaderboard') {
            const leaderboard = this.runtime.leaderboard;
            this.showOverlay(
                'status',
                leaderboard?.nextRivalName
                    ? `\u4e0b\u4e00\u4f4d\u5bf9\u624b\n${leaderboard.nextRivalName}\n\u518d\u52aa\u529b ${leaderboard.nextRivalGap} \u70b9\u8fdb\u5ea6\u5206\u5c31\u80fd\u8d85\u8fc7`
                    : '\u4f60\u5df2\u7ecf\u5728\u699c\u9996\uff0c\u4fdd\u6301\u8282\u594f\u7ee7\u7eed\u95ef\u5173\u5427',
            );
            return;
        }

        if (canUpgradeGarden(progress)) {
            this.openPage('garden');
            return;
        }

        if (this.runtime?.challenge.unlocked) {
            this.openPage('challenge');
            return;
        }

        this.openPage('garden');
    }

    private handlePrimaryActionTap(): void {
        if (this.runtime?.currentPage === 'garden') {
            const progress = normalizeProgressionState(getProgressionState());
            if (canUpgradeGarden(progress)) {
                const next = applyGardenUpgrade(progress);
                setProgressionState(next);
                const summary = buildGardenUpgradeSummary(next);
                this.refreshHome();
                this.showOverlay('status', `\u82b1\u623f\u5df2\u5347\u7ea7\n\u5f53\u524d Lv.${summary.currentLevel}  ${summary.currentName}`);
            } else {
                this.startLevel();
            }
            return;
        }

        if (this.runtime?.currentPage === 'challenge') {
            this.startChallenge();
            return;
        }

        if (this.runtime?.currentPage === 'codex') {
            this.handleCodexPrimaryAction();
            return;
        }
        if (this.runtime?.currentPage === 'inventory') {
            this.confirmInventorySelection();
            return;
        }

        if (this.runtime?.currentPage === 'showcase') {
            this.openPage('garden');
            return;
        }

        if (this.runtime?.currentPage === 'leaderboard') {
            void this.refreshLeaderboardPage();
            return;
        }

        this.startLevel();
    }

    private handleCodexTabLabelTap(event: EventTouch): void {
        const currentTarget = (event as EventTouch & { currentTarget?: RuntimeInteractiveNode | null }).currentTarget ?? null;
        const targetTab = currentTarget?.__huahuaCodexTabKey;
        if (!targetTab) {
            return;
        }

        this.stopEventBubble(event);
        this.setCodexTab(targetTab);
    }

    private handleOverlayTap(): void {
        if (this.overlayKind === 'none') {
            return;
        }
        this.dismissOverlay();
    }

    private startLevel(): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (progress.stamina < MAIN_LEVEL_STAMINA_COST) {
            this.showOverlay(
                'status',
                `\u4f53\u529b\u4e0d\u8db3\n\u4e3b\u7ebf\u6bcf\u5173\u6d88\u8017 ${MAIN_LEVEL_STAMINA_COST} \u70b9\u4f53\u529b\n\u5b8c\u6210\u4eca\u65e5\u4efb\u52a1\u53ef\u8865\u5145\u4f53\u529b`,
            );
            return;
        }
        setProgressionState({
            ...progress,
            currentPage: 'level',
            activeChallenge: null,
            stamina: Math.max(0, progress.stamina - MAIN_LEVEL_STAMINA_COST),
        });
        openLevelScene();
    }

    private startChallenge(): void {
        const progress = normalizeProgressionState(getProgressionState());
        const route = getChallengeRoute(progress);
        if (!route) {
            this.showOverlay('challenge', this.buildChallengeOverlayText());
            return;
        }
        setProgressionState({
            ...progress,
            currentPage: 'challenge',
            activeChallenge: {
                groupId: route.challengeGroupId ?? progress.challengeMenuGroupId,
                challengeLevelId: route.challengeLevelId ?? '',
                challengeOrderIndex: route.challengeOrderIndex ?? 0,
                sourceLevelIndex: route.levelIndex,
            },
            challengeMenuGroupId: route.challengeGroupId ?? progress.challengeMenuGroupId,
        });
        openLevelScene();
    }

    private handleGardenSideLoopAction(): void {
        const progress = normalizeProgressionState(getProgressionState());
        const group = getChallengeCurrentGroup(progress);
        const chest = group ? getClaimableChallengeChest(progress, group) : null;
        if (chest) {
            this.openPage('challenge');
            this.handleChallengeRewardAction();
            return;
        }

        if (this.runtime?.challenge.unlocked) {
            this.openPage('challenge');
            return;
        }

        this.showOverlay('challenge', this.buildChallengeOverlayText());
    }

    private selectGardenTheme(index: number, page: HomePageMode = 'garden'): void {
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: this.resolveHomePageMode(page as AppPage),
            flowerhouseState: {
                ...progress.flowerhouseState,
                selectedIndex: index,
            },
        });
        this.refreshHome(true);
    }

    private replayGardenHeroAnimation(): void {
        if (!this.runtime) {
            return;
        }
        this.gardenHeroAnimation = {
            key: `manual:garden:${this.runtime.gardenPage.themeId}:${this.runtime.gardenPage.litNodeCount}:${Date.now()}`,
            mode: 'garden',
            fromNodeCount: 0,
            toNodeCount: this.runtime.gardenPage.litNodeCount,
            startedAt: Date.now(),
            durationMs: 1680,
        };
        this.renderDecorations();
    }

    private startShowcaseReplay(): void {
        if (!this.runtime) {
            return;
        }
        this.showcaseReplayTarget = this.showcaseViewMode === 'complete' ? 'complete' : 'current';
        this.showcaseViewMode = 'replay';
        this.showcaseReplayStartedAt = Date.now();
        this.refreshHome();
    }

    private handleGardenSunBottleTap(): void {
        const progress = normalizeProgressionState(getProgressionState());
        const gardenPage = buildGardenPageSummary(progress);
        const nextNode = gardenPage.nodeSummaries.find((entry) => entry.next) ?? null;
        this.setGardenToastAnchor(this.gardenHeroRoot, this.gardenSunBottleRect);
        if (!nextNode) {
            this.showOverlay('gardenToast', '\u8fd9\u5ea7\u82b1\u56ed\u5df2\u5168\u90e8\u70b9\u4eae');
            return;
        }
        if (progress.totalSunshine < nextNode.cost) {
            this.showOverlay('gardenToast', `${nextNode.title}\n\u8fd8\u5dee ${nextNode.cost - progress.totalSunshine} \u70b9\u9633\u5149`);
            return;
        }

        this.triggerGardenSunReleaseAnimation(nextNode.cost);
        this.renderDecorations();
        setTimeout(() => {
            if (!this.isComponentAlive()) {
                return;
            }
            const latest = normalizeProgressionState(getProgressionState());
            const latestGarden = buildGardenPageSummary(latest);
            const latestNextNode = latestGarden.nodeSummaries.find((entry) => entry.next) ?? null;
            if (!latestNextNode || latestNextNode.nodeId !== nextNode.nodeId || latest.totalSunshine < latestNextNode.cost) {
                this.gardenSunReleaseParticles = [];
                this.gardenSunReleaseValue = 0;
                this.gardenSunReleaseDurationMs = 0;
                this.refreshHome(true);
                return;
            }

            const next = lightNextFlowerhouseNode(latest);
            setProgressionState(next);
            this.refreshHome(true);
            this.showOverlay('gardenToast', `\u5df2\u70b9\u4eae\n${latestNextNode.title}`);
        }, 460);
    }

    private handleChallengeRewardAction(): void {
        const progress = normalizeProgressionState(getProgressionState());
        const group = getChallengeCurrentGroup(progress);
        const chest = group ? getClaimableChallengeChest(progress, group) : null;
        if (!group || !chest) {
            this.startChallenge();
            return;
        }

        if (chest.status === 'countdown') {
            this.showOverlay('challenge', `${chest.title}\n\u89e3\u9501\u4e2d\uff0c\u8bf7\u7a0d\u540e\u56de\u6765\u5f00\u542f\u3002`);
            return;
        }

        if (chest.status === 'claimable' && chest.rewardSummary.itemType === 'flower_seed') {
            const next = activateSeedPouch(progress, chest.chestId);
            setProgressionState(next);
            this.refreshHome();
            this.showOverlay('reward', `${chest.title}\n\u5df2\u5f00\u59cb\u89e3\u9501\uff0c\u7a0d\u540e\u53ef\u5f00\u542f\n${chest.rewardLabel}`);
            return;
        }

        if (chest.status === 'ready' || (chest.status === 'claimable' && chest.rewardSummary.itemType !== 'flower_seed')) {
            const reward = claimChallengeChestReward(progress, group.id, chest.chestId);
            if (!reward) {
                this.showOverlay('challenge', this.buildChallengeOverlayText());
                return;
            }
            const nextPage = reward.reward.itemType === 'flower_seed' ? 'codex' : 'challenge';
            setProgressionState(
                reward.reward.itemType === 'flower_seed'
                    ? {
                          ...reward.nextProgress,
                          currentPage: nextPage,
                          codexTab: 'flower',
                      }
                    : {
                          ...reward.nextProgress,
                          currentPage: nextPage,
                      },
            );
            this.refreshHome();
            this.showOverlay(
                'reward',
                reward.reward.itemType === 'flower_seed'
                    ? `\u793c\u76d2\u5f00\u542f\n${reward.reward.label}\n\u5df2\u8df3\u8f6c\u81f3\u56fe\u9274`
                    : `\u793c\u76d2\u5f00\u542f\n${reward.reward.label}\n\u5df2\u5165\u5e93`,
            );
            return;
        }

        this.startChallenge();
    }

    private handleCodexRewardAction(): void {
        const progress = normalizeProgressionState(getProgressionState());
        const codex = buildCodexPageSummary(progress);
        const pouch = codex.featuredSeedPouch;
        if (!pouch) {
            this.openPage('challenge');
            return;
        }

        if (pouch.status === 'activatable') {
            const next = activateSeedPouch(progress, pouch.chestId);
            setProgressionState(next);
            this.refreshHome();
            this.showOverlay('reward', `${pouch.title}\n\u5df2\u5f00\u59cb\u89e3\u9501\n${pouch.rewardLabel}`);
            return;
        }

        if (pouch.status === 'ready') {
            const reward = claimChallengeChestReward(progress, pouch.groupId, pouch.chestId);
            if (reward) {
                setProgressionState(reward.nextProgress);
                this.refreshHome();
                this.showOverlay('reward', `\u5f00\u542f\u6210\u529f\n${reward.reward.label}\n\u53ef\u5728\u82b1\u79cd\u9875\u67e5\u770b`);
                return;
            }
        }

        if (pouch.status === 'countdown') {
            this.showOverlay('codex', `${pouch.title}\n\u89e3\u9501\u4e2d\uff0c\u8bf7\u7a0d\u540e\u518d\u5f00\u542f`);
            return;
        }

        this.openPage('challenge');
    }

    private handleCodexPrimaryAction(): void {
        if (this.runtime?.codex.activeTab === 'garden') {
            this.openPreferredFlowerInventory('codex');
            return;
        }
        this.handleCodexRewardAction();
    }

    private setCodexTab(tab: CodexHeroTabKey): void {
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            codexTab: tab,
            currentPage: 'garden',
        });
        this.refreshHome(true);
    }

    private openPreferredFlowerInventory(entryPage: HomePageMode): void {
        const progress = normalizeProgressionState(getProgressionState());
        const slotId = getPreferredFlowerInventorySlotId(progress);
        if (!slotId) {
            this.showOverlay('garden', '\u5f53\u524d\u4e3b\u9898\u8fd8\u6ca1\u6709\u53ef\u5207\u6362\u7684\u6c1b\u56f4\u4f4d');
            return;
        }
        void entryPage;
        this.cycleGardenAtmosphereSlot(slotId);
    }

    private openFlowerInventory(slotId: string, entryPage: HomePageMode): void {
        void slotId;
        void entryPage;
        this.openPage('garden');
    }

    private resolveInventoryEntryPage(): HomePageMode {
        return 'garden';
    }

    private getInventoryRuntime(): FlowerInventorySummary | null {
        return this.runtime?.inventory ?? buildFlowerInventorySummary(normalizeProgressionState(getProgressionState()));
    }

    private getSelectedInventoryItem(inventory: FlowerInventorySummary | null) {
        if (!inventory || inventory.items.length === 0) {
            return null;
        }
        const index = Math.max(0, Math.min(inventory.items.length - 1, this.inventorySelectionIndex));
        return inventory.items[index] ?? null;
    }

    private cycleInventorySelection(): void {
        const inventory = this.getInventoryRuntime();
        if (!inventory || inventory.items.length === 0) {
            this.openPage('challenge');
            return;
        }
        this.inventorySelectionIndex = (this.inventorySelectionIndex + 1) % inventory.items.length;
        this.refreshHome();
    }

    private confirmInventorySelection(): void {
        const inventory = this.getInventoryRuntime();
        if (!inventory) {
            this.openPage(this.resolveInventoryEntryPage());
            return;
        }
        if (!inventory.unlocked) {
            this.showOverlay('garden', `\u8be5\u82b1\u4f4d\u5c1a\u672a\u89e3\u9501\n${inventory.slotTitle}`);
            return;
        }
        if (inventory.items.length === 0) {
            this.openPage('challenge');
            return;
        }
        const selected = this.getSelectedInventoryItem(inventory);
        if (!selected) {
            return;
        }
        const entryPage = this.resolveInventoryEntryPage();
        const next = assignFlowerToInventorySlot(normalizeProgressionState(getProgressionState()), inventory.slotId, selected.flowerId);
        setProgressionState({
            ...next,
            currentPage: entryPage,
        });
        this.refreshHome();
        this.showOverlay('reward', `\u5df2\u79cd\u4e0a\n${selected.flowerName}`);
    }

    private openShowcasePage(returnPage: HomePageMode, mode: ShowcaseViewMode = 'complete'): void {
        void returnPage;
        this.showcaseReturnPage = 'garden';
        this.showcaseViewMode = mode;
        this.showcaseReplayTarget = mode === 'complete' ? 'complete' : 'current';
        this.showcaseReplayStartedAt = mode === 'replay' ? Date.now() : 0;
        this.openPage('showcase');
    }

    private openCodexEntryPage(): void {
        this.openPage('garden');
    }

    private async refreshLeaderboardPage(): Promise<void> {
        this.leaderboardRefreshCount += 1;
        this.leaderboardLastRefreshAt = Date.now();
        await this.syncLeaderboardSnapshot();
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: 'leaderboard',
        });
        this.refreshHome();
    }

    private openPage(page: HomePageMode): void {
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: this.resolveHomePageMode(page as AppPage),
        });
        this.refreshHome(true);
    }

    private showOverlay(kind: OverlayKind, text: string): void {
        this.clearOverlayTimer();
        if (kind !== 'gardenToast') {
            this.clearGardenToastAnchor();
        }
        this.overlayKind = kind;
        this.overlayText = text;
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
        if (kind === 'gardenToast') {
            const snapshot = text;
            this.overlayTimer = setTimeout(() => {
                if (this.isTornDown || this.overlayKind !== 'gardenToast' || this.overlayText !== snapshot) {
                    return;
                }
                this.dismissOverlay();
            }, 1600);
        }
    }

    private syncOverlay(): void {
        if (!this.overlayRoot) {
            return;
        }

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const canvasWidth = canvasTransform?.contentSize.width ?? 720;
        const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
        const toastScale = Math.min(canvasWidth / HOME_UI.prototypeViewportWidth, canvasHeight / HOME_UI.prototypeViewportHeight);
        const toastWidth = Math.min(canvasWidth - 104 * toastScale, 168 * toastScale);
        const toastHeight = 30 * toastScale;
        const toastGap = 12 * toastScale;
        this.overlayRoot.active = this.overlayKind !== 'none';
        if (this.overlayKind === 'gardenToast') {
            const toastNode = this.gardenToastAnchorNode ?? this.gardenHeroRoot;
            const anchorRect = this.gardenToastAnchorRect ?? this.gardenSunBottleRect;
            const heroSize = toastNode ? this.getNodeSize(toastNode) : null;
            const heroPosition =
                (toastNode as (Node & { position?: { x: number; y: number } }) | null)?.position ?? null;
            const bottleCenterX =
                heroSize && anchorRect && heroPosition
                    ? heroPosition.x + (anchorRect.x + anchorRect.width / 2 - heroSize.width / 2)
                    : canvasWidth / 2 - 26 * toastScale - toastWidth / 2;
            const bottleTopY =
                heroSize && anchorRect && heroPosition
                    ? heroPosition.y + (heroSize.height / 2 - anchorRect.y)
                    : canvasHeight / 2 - 120 * toastScale;
            const toastCenterX = Math.max(
                -canvasWidth / 2 + toastWidth / 2 + 18 * toastScale,
                Math.min(canvasWidth / 2 - toastWidth / 2 - 18 * toastScale, bottleCenterX),
            );
            const toastCenterY = Math.min(
                canvasHeight / 2 - toastHeight / 2 - 16 * toastScale,
                bottleTopY + toastGap + toastHeight / 2,
            );
            this.setNodeRect(
                this.overlayRoot,
                toastCenterX,
                toastCenterY,
                toastWidth,
                toastHeight + 6 * toastScale,
            );
        } else {
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);
        }
        if (this.statusLabel) {
            this.statusLabel.node.active = this.overlayKind !== 'none';
            this.statusLabel.string = this.overlayKind === 'gardenToast' ? this.overlayText : this.overlayText;
            if (this.overlayKind === 'gardenToast') {
                this.placeSimpleLabel(
                    this.statusLabel,
                    toastWidth,
                    toastHeight + 6 * toastScale,
                    {
                        x: 24 * toastScale,
                        y: 5 * toastScale,
                        width: toastWidth - 30 * toastScale,
                        height: toastHeight - 5 * toastScale,
                    },
                    10 * toastScale,
                    14 * toastScale,
                    true,
                    0,
                    new Color(255, 248, 223, 255),
                );
            } else {
                this.placeSimpleLabel(
                    this.statusLabel,
                    canvasWidth,
                    canvasHeight,
                    {
                        x: canvasWidth * 0.18,
                        y: canvasHeight * 0.29,
                        width: canvasWidth * 0.64,
                        height: canvasHeight * 0.32,
                    },
                    22 * Math.min(canvasWidth / 720, canvasHeight / 1280),
                    32 * Math.min(canvasWidth / 720, canvasHeight / 1280),
                    true,
                    1,
                    COLORS.text,
                );
            }
        }
    }

    private clearOverlayTimer(): void {
        if (!this.overlayTimer) {
            return;
        }
        clearTimeout(this.overlayTimer);
        this.overlayTimer = null;
    }

    private dismissOverlay(): void {
        this.clearOverlayTimer();
        this.clearGardenToastAnchor();
        this.overlayKind = 'none';
        this.overlayText = '';
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
    }

    private setGardenToastAnchor(node: Node | null, rect: RectLike | null): void {
        this.gardenToastAnchorNode = node;
        this.gardenToastAnchorRect = rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
    }

    private clearGardenToastAnchor(): void {
        this.gardenToastAnchorNode = null;
        this.gardenToastAnchorRect = null;
    }

    private buildGardenOverlayText(): string {
        const progress = normalizeProgressionState(getProgressionState());
        const summary = buildGardenUpgradeSummary(progress);
        const bonuses = getGardenBonuses(progress.gardenLevel);

        if (!summary.nextLevel || !summary.nextName) {
            return `\u82b1\u623f\u6210\u957f\nLv.${summary.currentLevel}  ${summary.currentName}\n\u5df2\u8fbe\u5f53\u524d\u7248\u672c\u6700\u9ad8\u7b49\u7ea7\n\u52a0\u6210\uff1a\u63d0\u793a +${bonuses.hintBonus}\uff0c\u76f4\u663e +${bonuses.revealBonus}\uff0c\u91d1\u5e01 +${bonuses.coinBonus}`;
        }

        return `\u82b1\u623f\u6210\u957f\nLv.${summary.currentLevel}  ${summary.currentName}\n\u4e0b\u4e00\u7ea7 ${summary.nextName}\n\u9700 ${summary.cost} \u9633\u5149\uff0c\u8fd8\u5dee ${summary.remainingSunshine}`;
    }

    private buildChallengeOverlayText(): string {
        const challenge = buildChallengeHomeSummary(normalizeProgressionState(getProgressionState()));
        if (!challenge.unlocked) {
            return `\u665a\u4e9b\u5f00\u542f\n${challenge.name}\n${challenge.hint}`;
        }

        return `${challenge.name}\n${challenge.completedCount}/${challenge.totalCount} \u5173\u5df2\u901a\u8fc7\n${challenge.stars}/${challenge.totalStars} \u661f\n${challenge.hint}`;
    }

    private buildCodexOverlayText(): string {
        const codex = buildCodexPageSummary(normalizeProgressionState(getProgressionState()));
        return `\u56fe\u9274\u7cfb\u7edf\n\u5df2\u6536\u85cf\u82b1\u79cd ${codex.ownedFlowerCount}/${codex.totalFlowerCount} \u79cd\n${codex.featuredSeedPouch ? `${codex.featuredSeedPouch.title}\uff1a${this.describeSeedPouchStatus(codex.featuredSeedPouch)}` : '\u5f53\u524d\u6ca1\u6709\u5f85\u9886\u82b1\u79cd\u793c\u76d2'}`;
    }

    private buildHomeDailyTaskOverlayText(progress = normalizeProgressionState(getProgressionState())): string {
        const summary = buildDailyTaskSummary(progress);
        if (summary.claimableReward.count > 0) {
            return `\u4eca\u65e5\u4efb\u52a1\n${summary.headline}\n${summary.detail}\n\u53ef\u9886\u53d6 +\u9633\u5149 ${summary.claimableReward.rewardSun}  +\u91d1\u5e01 ${summary.claimableReward.rewardCoin}  +\u4f53\u529b ${summary.claimableReward.rewardStamina}`;
        }
        return `\u4eca\u65e5\u4efb\u52a1\n${summary.headline}\n${summary.detail}\n\u5b8c\u6210\u540e\u53ef\u9886\u53d6\u5956\u52b1`;
    }

    private buildCommercialOverlayText(): string {
        const placements = LIVEOPS_CONFIG.placements.filter((placement) => placement.enabled);
        const progress = normalizeProgressionState(getProgressionState());
        const codexMilestone = getClaimableCodexMilestone(progress);
        return `\u5546\u4e1a\u5316\u914d\u7f6e\n${placements.map((placement) => `${placement.label}\uff1a${placement.rewardLabel}`).join('\n')}\n${codexMilestone ? `\u53ef\u9886\u56fe\u9274\u9636\u6bb5\u5956\u52b1\uff1a${codexMilestone.rewardLabel}` : 'Mock Reward ' + (LIVEOPS_CONFIG.fallbackToMockReward ? '\u5df2\u5f00\u542f' : '\u5df2\u5173\u95ed')}`;
    }

    private claimCodexMilestone(milestone: CodexMilestoneRewardSummary): void {
        const result = claimCodexMilestoneReward(normalizeProgressionState(getProgressionState()), milestone.milestoneId);
        if (!result) {
            return;
        }
        setProgressionState({
            ...result.nextProgress,
            currentPage: 'garden',
            codexTab: milestone.category === 'garden' ? 'garden' : 'flower',
        });
        this.refreshHome();
        this.showOverlay('reward', `\u56fe\u9274\u9636\u6bb5\u5956\u52b1\n${milestone.title}\n${result.reward.rewardLabel}`);
    }

    private async handleLeaderboardInvite(): Promise<void> {
        const result = await runSharePlacement('\u82b1\u82b1\u82b1\u623f\u6bd4\u62fc', 'from=leaderboard');
        trackPlatformEvent('leaderboard_invite', { source: result.source, success: result.success ? 1 : 0 });
        this.showOverlay(
            'status',
            this.runtime?.leaderboard
                ? `\u9080\u8bf7\u597d\u53cb\n\u4f60\u73b0\u5728\u6392\u7b2c ${this.runtime.leaderboard.playerRank}\n${result.message}`
                : `\u9080\u8bf7\u597d\u53cb\n${result.message}`,
        );
    }

    private async syncLeaderboardSnapshot(): Promise<void> {
        if (!this.runtime?.leaderboard) {
            return;
        }
        const me = this.runtime.leaderboard.entries.find((entry) => entry.isPlayer) ?? null;
        if (!me) {
            return;
        }
        await ensurePlatformIdentity('leaderboard');
        await syncLeaderboardScore({
            score: me.score,
            level: me.level,
            stars: me.stars,
            gardenLit: me.gardenLit,
            flowers: me.flowers,
        });
    }

    private buildChallengeRewardPreviewText(chest: ChallengeChestSummary | null): string {
        if (!chest) {
            return `\u793c\u76d2\u5956\u52b1\n9 \u661f \u82b1\u79cd\u5305\n18 \u661f \u80a5\u6599\u76d2\n27 \u661f \u7a00\u6709\u82b1\u79cd`;
        }

        if (chest.status === 'countdown') {
            return `${chest.title}\n\u89e3\u9501\u4e2d\uff0c\u7a0d\u540e\u53ef\u5f00\u542f\n${chest.rewardLabel}`;
        }
        if (chest.status === 'ready') {
            return `${chest.title}\n\u5df2\u53ef\u5f00\u542f\n${chest.rewardLabel}`;
        }
        if (chest.status === 'claimable' && chest.rewardSummary.itemType === 'flower_seed') {
            return `${chest.title}\n\u5df2\u8fbe\u6210 ${chest.starsRequired} \u661f\uff0c\u53ef\u6fc0\u6d3b\n${chest.rewardLabel}`;
        }
        return `${chest.title}\n\u5df2\u53ef\u9886\u53d6\n${chest.rewardLabel}`;
    }

    private buildChallengeHintText(challenge: ChallengeHomeSummary, chest: ChallengeChestSummary | null): string {
        if (!chest) {
            return challenge.hint;
        }
        if (chest.status === 'countdown') {
            return `${challenge.hint}\n\u82b1\u79cd\u793c\u76d2\u89e3\u9501\u4e2d`;
        }
        if (chest.status === 'ready') {
            return `${challenge.hint}\n\u70b9\u51fb\u5956\u52b1\u5361\u6253\u5f00${chest.title}`;
        }
        if (chest.status === 'claimable' && chest.rewardSummary.itemType === 'flower_seed') {
            return `${challenge.hint}\n\u70b9\u51fb\u5956\u52b1\u5361\u6fc0\u6d3b${chest.title}`;
        }
        return `${challenge.hint}\n\u70b9\u51fb\u5956\u52b1\u5361\u9886\u53d6${chest.title}`;
    }

    private buildChallengeCtaText(challenge: ChallengeHomeSummary, chest: ChallengeChestSummary | null): string {
        if (!challenge.unlocked) {
            return '\u56de\u4e3b\u9875\u95ef\u5173\u89e3\u9501';
        }
        if (!chest) {
            return '\u7ee7\u7eed\u8bd5\u70bc';
        }
        if (chest.status === 'ready') {
            return `\u5f00\u542f ${chest.title}`;
        }
        if (chest.status === 'claimable' && chest.rewardSummary.itemType === 'flower_seed') {
            return `\u6fc0\u6d3b ${chest.title}`;
        }
        if (chest.status === 'claimable') {
            return `\u9886\u53d6 ${chest.title}`;
        }
        return '\u7ee7\u7eed\u8bd5\u70bc';
    }

    private buildGardenSideLoopText(challenge: ChallengeHomeSummary, chest: ChallengeChestSummary | null): string {
        if (!challenge.unlocked) {
            return `\u652f\u7ebf\u5165\u53e3\n\u8bd5\u70bc\u672a\u5f00\u542f\n${challenge.hint}`;
        }
        if (!chest) {
            return `\u652f\u7ebf\u5165\u53e3\n\u53bb\u8bd5\u70bc  \u6536\u96c6\u661f\u661f\n${challenge.hint}`;
        }
        if (chest.status === 'countdown') {
            return `\u652f\u7ebf\u5165\u53e3\n${chest.title} \u89e3\u9501\u4e2d\n${chest.rewardLabel}`;
        }
        if (chest.status === 'ready') {
            return `\u652f\u7ebf\u5165\u53e3\n\u9886\u53d6\u793c\u76d2\uff1a${chest.title}\n${chest.rewardLabel}`;
        }
        if (chest.status === 'claimable' && chest.rewardSummary.itemType === 'flower_seed') {
            return `\u652f\u7ebf\u5165\u53e3\n\u6fc0\u6d3b\u793c\u76d2\uff1a${chest.title}\n${chest.rewardLabel}`;
        }
        return `\u652f\u7ebf\u5165\u53e3\n\u9886\u53d6\u793c\u76d2\uff1a${chest.title}\n${chest.rewardLabel}`;
    }

    private buildInventoryLevelRailText(inventory: FlowerInventorySummary | null): string {
        if (!inventory) {
            return '\u82b1\u4f4d\u7f16\u8f91\n\u6682\u65e0\u53ef\u7528\u82b1\u4f4d';
        }
        const selected = this.getSelectedInventoryItem(inventory);
        return `\u82b1\u4f4d\u7f16\u8f91\n${inventory.slotTitle}\n${selected ? `\u5f85\u79cd\uff1a${selected.flowerName} x${selected.count}` : '\u8fd8\u6ca1\u6709\u53ef\u9009\u82b1\u79cd'}`;
    }

    private buildInventoryRewardPreviewText(inventory: FlowerInventorySummary | null): string {
        if (!inventory) {
            return '\u82b1\u79cd\u5e93\u5b58\n\u6682\u65e0';
        }
        if (inventory.items.length === 0) {
            return '\u82b1\u79cd\u5e93\u5b58\n\u8fd8\u6ca1\u6709\u82b1\u79cd\n\u70b9\u4e3b\u6309\u94ae\u53bb\u8bd5\u70bc';
        }
        const selected = this.getSelectedInventoryItem(inventory);
        return `\u82b1\u79cd\u5019\u9009\n${selected?.flowerName ?? inventory.items[0].flowerName} x${selected?.count ?? inventory.items[0].count}\n\u70b9\u6309\u5207\u6362\u4e0b\u4e00\u6735`;
    }

    private buildInventoryHintText(inventory: FlowerInventorySummary | null): string {
        if (!inventory) {
            return '\u8fd4\u56de\u82b1\u623f\u540e\u91cd\u65b0\u9009\u62e9';
        }
        if (!inventory.unlocked) {
            return `\u8be5\u82b1\u4f4d\u5c1a\u672a\u89e3\u9501\n\u8bf7\u5148\u63a8\u8fdb ${inventory.themeName}`;
        }
        if (inventory.items.length === 0) {
            return '\u8fd8\u6ca1\u6709\u82b1\u79cd\n\u53ef\u4ece\u8bd5\u70bc\u793c\u76d2\u83b7\u5f97';
        }
        if (inventory.currentFlowerName) {
            return `\u5f53\u524d\u5df2\u79cd\uff1a${inventory.currentFlowerName}\n\u70b9\u6b64\u5378\u4e0b\uff0c\u6216\u70b9\u4e3b\u6309\u94ae\u6539\u79cd`;
        }
        return '\u70b9\u4e3b\u6309\u94ae\u628a\u5f53\u524d\u9009\u4e2d\u82b1\u82b1\u653e\u8fdb\u82b1\u4f4d';
    }

    private buildInventoryCtaText(inventory: FlowerInventorySummary | null): string {
        if (!inventory || inventory.items.length === 0) {
            return '\u53bb\u8bd5\u70bc';
        }
        const selected = this.getSelectedInventoryItem(inventory);
        if (!selected) {
            return '\u53bb\u8bd5\u70bc';
        }
        return `\u653e\u5165 ${selected.flowerName}`;
    }

    private buildLeaderboardSummary(
        progress: ReturnType<typeof normalizeProgressionState>,
        challenge: ChallengeHomeSummary,
        gardenPage: GardenPageSummary,
        codex: CodexPageSummary,
    ): LeaderboardSummary {
        const playerLevel = progress.levelIndex + 1;
        const playerScore =
            playerLevel * 100 +
            challenge.stars * 8 +
            gardenPage.litNodeCount * 16 +
            gardenPage.placedSlotCount * 22 +
            codex.ownedFlowerCount * 12;
        const baseEntries: Array<Omit<LeaderboardEntrySummary, 'rank'>> = [
            {
                name: '\u6211',
                level: playerLevel,
                stars: challenge.stars,
                gardenLit: gardenPage.litNodeCount,
                gardenTotal: gardenPage.totalNodeCount,
                flowers: codex.ownedFlowerCount,
                isPlayer: true,
                score: playerScore,
                chapterName: resolveChapterForLevelIndex(Math.max(0, playerLevel - 1))?.name ?? '\u6668\u5149\u5c0f\u9662',
                statusLabel: `\u4e3b\u7ebf ${playerLevel}  \u661f\u7ea7 ${challenge.stars}  \u82b1\u56ed ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}`,
                streakLabel: '\u672c\u5468\u8fde\u7eed\u95ef\u5173',
            },
        ];

        const friendNames = ['\u6843\u6843', '\u5c0f\u6ee1', '\u963f\u6a58', '\u56e2\u5b50', '\u67da\u5b50'];
        friendNames.forEach((name, index) => {
            const wave = this.leaderboardRefreshCount + index * 3 + 1;
            const scoreOffset = ((wave * 17) % 140) - 70;
            const levelOffset = ((wave * 7) % 5) - 2;
            const starOffset = ((wave * 11) % 7) - 3;
            const gardenOffset = ((wave * 5) % 4) - 1;
            const flowerOffset = ((wave * 13) % 3) - 1;
            const level = Math.max(1, Math.min(getMainLevelCount(), playerLevel + levelOffset));
            const stars = Math.max(0, Math.min(challenge.totalStars, challenge.stars + starOffset));
            const gardenLit = Math.max(0, Math.min(gardenPage.totalNodeCount, gardenPage.litNodeCount + gardenOffset));
            const flowers = Math.max(0, Math.min(codex.totalFlowerCount, codex.ownedFlowerCount + flowerOffset));
            baseEntries.push({
                name,
                level,
                stars,
                gardenLit,
                gardenTotal: gardenPage.totalNodeCount,
                flowers,
                isPlayer: false,
                score: playerScore + scoreOffset + levelOffset * 25 + starOffset * 6 + gardenOffset * 10 + flowerOffset * 8,
                chapterName: resolveChapterForLevelIndex(Math.max(0, level - 1))?.name ?? '\u6668\u5149\u5c0f\u9662',
                statusLabel: `\u4e3b\u7ebf ${level}  \u661f\u7ea7 ${stars}  \u82b1\u56ed ${gardenLit}/${gardenPage.totalNodeCount}`,
                streakLabel: index % 2 === 0 ? '\u82b1\u56ed\u51b2\u523a' : '\u661f\u7ea7\u8ffd\u5206',
            });
        });

        const entries = baseEntries
            .sort((a, b) => {
                if (b.score !== a.score) {
                    return b.score - a.score;
                }
                return b.level - a.level;
            })
            .map((entry, index) => ({
                rank: index + 1,
                ...entry,
            }));

        const playerRank = entries.find((entry) => entry.isPlayer)?.rank ?? 1;
        const nextRival = entries
            .filter((entry) => !entry.isPlayer && entry.rank < playerRank)
            .sort((a, b) => b.rank - a.rank)[0] ?? null;
        const playerBeatCount = Math.max(0, entries.length - playerRank);
        const refreshMinute = new Date(this.leaderboardLastRefreshAt).getMinutes().toString().padStart(2, '0');
        const refreshSecond = new Date(this.leaderboardLastRefreshAt).getSeconds().toString().padStart(2, '0');

        return {
            entries,
            playerRank,
            refreshCount: this.leaderboardRefreshCount,
            refreshedAtText: `\u521a\u521a\u5237\u65b0 ${refreshMinute}:${refreshSecond}`,
            nextRivalName: nextRival?.name ?? null,
            nextRivalGap: nextRival ? Math.max(1, nextRival.score - playerScore + 1) : 0,
            friendCount: entries.length,
            weeklyRewardLabel: playerRank <= 1 ? '\u672c\u5468\u7b2c1\uff1a\u7a00\u6709\u82b1\u79cd' : playerRank <= 3 ? '\u672c\u5468\u524d3\uff1a\u82b1\u79cd\u793c\u76d2' : '\u672c\u5468\u53c2\u4e0e\uff1a\u80a5\u6599\u8865\u7ed9',
            playerBeatCount,
        };
    }

    private buildLeaderboardLevelRailText(leaderboard: LeaderboardSummary | null): string {
        if (!leaderboard) {
            return '\u597d\u53cb\u6392\u884c\n\u6682\u65e0\u699c\u5355\u6570\u636e';
        }
        const lines = leaderboard.entries.slice(0, 2).map((entry) => {
            const name = entry.isPlayer ? '\u6211' : entry.name;
            return `${entry.rank}. ${name}  \u4e3b\u7ebf${entry.level}  \u661f${entry.stars}  \u82b1\u56ed${entry.gardenLit}/${entry.gardenTotal}`;
        });
        return `\u597d\u53cb\u6392\u884c\n${lines.join('\n')}`;
    }

    private buildLeaderboardRewardPreviewText(leaderboard: LeaderboardSummary | null): string {
        if (!leaderboard) {
            return '\u6211\u7684\u8fdb\u5ea6\n\u6682\u65e0';
        }
        const me = leaderboard.entries.find((entry) => entry.isPlayer) ?? leaderboard.entries[0] ?? null;
        if (!me) {
            return '\u6211\u7684\u8fdb\u5ea6\n\u6682\u65e0';
        }
        return `\u6211\u7684\u6392\u4f4d\u5361\n#${me.rank}  \u5f97\u5206 ${me.score}\n\u82b1\u56ed ${me.gardenLit}/${me.gardenTotal}  \u82b1\u79cd ${me.flowers}  \u5df2\u8d85\u8fc7 ${leaderboard.playerBeatCount} \u4f4d`;
    }

    private buildLeaderboardHintText(leaderboard: LeaderboardSummary | null): string {
        if (!leaderboard) {
            return '\u70b9\u4e3b\u6309\u94ae\u5237\u65b0\u699c\u5355';
        }
        if (!leaderboard.nextRivalName) {
            return `${leaderboard.weeklyRewardLabel}\n${leaderboard.refreshedAtText}\n\u4f60\u5df2\u7ecf\u5728\u699c\u9996\uff0c\u8bb0\u5f97\u9080\u8bf7\u597d\u53cb\u4e00\u8d77\u73a9`;
        }
        return `${leaderboard.weeklyRewardLabel}\n${leaderboard.refreshedAtText}\n\u4e0b\u4e00\u4f4d\uff1a${leaderboard.nextRivalName}  \u8fd8\u5dee ${leaderboard.nextRivalGap} \u5206`;
    }

    private buildCodexFlowerLevelRailText(codex: CodexPageSummary): string {
        const lines = codex.flowerEntries.slice(0, 3).map((entry, index) => {
            const rarityText = entry.rarity === 'rare' ? 'SR' : 'R';
            return `${index + 1}. ${entry.flowerName}  ${rarityText}  ${entry.statusLabel}`;
        });
        return `\u82b1\u79cd\u5217\u8868\n${lines.join('\n')}`;
    }

    private buildCodexFlowerRewardPreviewText(codex: CodexPageSummary): string {
        if (!codex.featuredSeedPouch) {
            return `\u8bd5\u70bc\u5165\u53e3\n\u5f53\u524d\u6ca1\u6709\u5f85\u9886\u79cd\u5b50\u888b\n\u70b9\u6309\u53bb\u8bd5\u70bc\u6536\u96c6\u661f\u661f`;
        }

        const pouch = codex.featuredSeedPouch;
        return `${pouch.title}\n${this.describeSeedPouchStatus(pouch)}\n${pouch.rewardLabel}`;
    }

    private buildCodexFlowerHintText(codex: CodexPageSummary): string {
        const missingRare = codex.flowerEntries.filter((entry) => entry.rarity === 'rare' && !entry.owned).length;
        return `\u8bd5\u70bc\u5165\u53e3\n\u672a\u6536\u5f55\u82b1\u79cd ${codex.totalFlowerCount - codex.ownedFlowerCount}\n${missingRare > 0 ? `\u8fd8\u6709 ${missingRare} \u6735\u7a00\u6709\u82b1\u79cd\u5f85\u5f00\u542f` : '\u7a00\u6709\u82b1\u79cd\u5df2\u5165\u5e93'}`;
    }

    private buildCodexFlowerCtaText(codex: CodexPageSummary): string {
        const pouch = codex.featuredSeedPouch;
        if (!pouch) {
            return '\u53bb\u8bd5\u70bc';
        }
        if (pouch.status === 'ready') {
            return `\u5f00\u542f ${pouch.title}`;
        }
        if (pouch.status === 'activatable') {
            return `\u6fc0\u6d3b ${pouch.title}`;
        }
        return '\u53bb\u8bd5\u70bc';
    }

    private buildCodexGardenLevelRailText(codex: CodexPageSummary, gardenPage: GardenPageSummary): string {
        const lines = codex.gardenEntries.slice(0, 3).map((entry, index) => {
            const prefix = entry.themeId === gardenPage.themeId ? '\u25b6' : `${index + 1}.`;
            return `${prefix} ${entry.themeName}  ${entry.statusLabel}`;
        });
        return `\u4e3b\u9898\u5217\u8868\n${lines.join('\n')}`;
    }

    private buildCodexGardenRewardPreviewText(codex: CodexPageSummary, gardenPage: GardenPageSummary): string {
        const slotPreview =
            gardenPage.slotSummaries.length > 0
                ? gardenPage.slotSummaries
                      .map((slot) => `${slot.title}\uff1a${slot.placedEffectName ?? (slot.unlocked ? '\u672a\u542f\u7528' : '\u672a\u89e3\u9501')}`)
                      .join('\n')
                : '\u6682\u65e0\u6c1b\u56f4\u4f4d';
        return `\u5f53\u524d\u6c1b\u56f4\u4f4d\n${slotPreview}`;
    }

    private buildCodexGardenHintText(codex: CodexPageSummary, gardenPage: GardenPageSummary): string {
        return `\u770b\u5168\u666f\n${gardenPage.themeName}  \u63d2\u753b ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}\n\u82b1\u623f ${codex.unlockedThemeCount}/${codex.totalThemeCount}  \u80a5\u6599 ${codex.fertilizerCount}`;
    }

    private buildCodexGardenCtaText(codex: CodexPageSummary, gardenPage: GardenPageSummary): string {
        if (gardenPage.unlockedSlotCount > 0) {
            return '\u53bb\u79cd\u82b1';
        }
        return codex.unlockedThemeCount > 1 ? '\u770b\u5168\u666f' : '\u7ee7\u7eed\u95ef\u5173';
    }

    private buildLeaderboardEntryOverlayText(entry: LeaderboardEntrySummary): string {
        return `${entry.rank}. ${entry.name}\n${entry.chapterName}\n${entry.statusLabel}\n${entry.streakLabel}`;
    }

    private describeSeedPouchStatus(codexSeedPouch: CodexPageSummary['featuredSeedPouch']): string {
        if (!codexSeedPouch) {
            return '\u6682\u65e0\u79cd\u5b50\u888b';
        }
        if (codexSeedPouch.status === 'ready') {
            return '\u5df2\u53ef\u5f00\u542f';
        }
        if (codexSeedPouch.status === 'countdown') {
            return `\u89e3\u9501\u4e2d ${this.formatCountdownMs(codexSeedPouch.remainingMs)}`;
        }
        if (codexSeedPouch.status === 'activatable') {
            return `\u5df2\u8fbe\u6210 ${codexSeedPouch.targetStars} \u661f\uff0c\u53ef\u6fc0\u6d3b`;
        }
        if (codexSeedPouch.status === 'claimed') {
            return '\u5df2\u9886\u53d6';
        }
        return `\u8fd8\u5dee ${codexSeedPouch.remainingStars} \u661f`;
    }

    private formatCountdownMs(ms: number): string {
        const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
        const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    private isComponentAlive(): boolean {
        const self = this as Component & { isValid?: boolean };
        const hostNode = (this.node as (Node & { isValid?: boolean }) | null) ?? null;
        return !this.isTornDown && self.isValid !== false && !!hostNode && hostNode.isValid !== false;
    }

    private isNodeAvailable(node: Node | null): node is Node {
        const maybeNode = node as (Node & { isValid?: boolean }) | null;
        return !!maybeNode && maybeNode.isValid !== false;
    }

    private resolveHomePageMode(page: AppPage): HomePageMode {
        if (page === 'codex' || page === 'inventory') {
            return 'garden';
        }
        if (page === 'garden' || page === 'challenge' || page === 'showcase' || page === 'leaderboard') {
            return page;
        }
        return 'home';
    }

    private findNodeRectHit<T extends { rect: RectLike }>(node: Node | null, event: EventTouch, entries: readonly T[]): T | null {
        const canvasTransform = this.canvasNode?.getComponent(UITransform) ?? null;
        return findHitInNodeRects(
            canvasTransform,
            node,
            event,
            entries,
            (entry) => entry.rect,
        );
    }

    private isNodeRectHit(node: Node | null, event: EventTouch, rect: RectLike): boolean {
        const canvasTransform = this.canvasNode?.getComponent(UITransform) ?? null;
        return isTouchInsideNodeRect(canvasTransform, node, event, rect);
    }

    private stopEventBubble(event: EventTouch): void {
        const mutableEvent = event as EventTouch & {
            propagationImmediateStopped?: boolean;
            propagationStopped?: boolean;
        };
        mutableEvent.propagationStopped = true;
        mutableEvent.propagationImmediateStopped = true;
    }

    private syncDebugState(): void {
        const globalState = globalThis as HomeDebugGlobal;
        const codexTabRects =
            this.runtime?.currentPage === 'codex' && this.chapterTabsRoot && this.gardenHeroRoot
                ? (() => {
                      const tabsSize = this.getNodeSize(this.chapterTabsRoot);
                      const heroSize = this.getNodeSize(this.gardenHeroRoot);
                      return this.codexTabRects.map((tab) => ({
                          ...tab,
                          rect: {
                              x: tab.rect.x + (tabsSize.width - heroSize.width) / 2,
                              y: tab.rect.y + heroSize.height + 12,
                              width: tab.rect.width,
                              height: tab.rect.height,
                          },
                      }));
                  })()
                : this.codexTabRects;
        globalState.__huahuaHomeDebug = {
            overlayKind: this.overlayKind,
            overlayText: this.overlayText,
            currentPage: this.runtime?.currentPage ?? 'home',
            headerActionRects:
                this.runtime?.currentPage === 'home' && this.homeResourceActionRects.length > 0
                    ? this.homeResourceActionRects
                    : this.headerActionRects,
            tabRects: this.tabRects,
            gardenHeroActionRects: this.gardenHeroActionRects,
            gardenThemeRects: this.gardenThemeRects,
            codexTabRects,
            leaderboardEntryRects: this.leaderboardEntryRects,
            showcaseReturnPage: this.showcaseReturnPage,
            showcaseViewMode: this.showcaseViewMode,
            runtime: this.runtime,
        };
    }

    private findDescendant(root: Node | null | undefined, name: string): Node | null {
        if (!root) {
            return null;
        }
        if (root.name === name) {
            return root;
        }
        for (const child of root.children) {
            const found = this.findDescendant(child, name);
            if (found) {
                return found;
            }
        }
        return null;
    }
}
