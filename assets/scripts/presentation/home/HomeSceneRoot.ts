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
import { getRewardedStaminaRecover, getRewardedThemeUnlockAccelerateMs, isPlacementEnabled, LIVEOPS_CONFIG } from '../domain/progression/CommercialConfig';
import { AppPage, CodexTabKey, getProgressionState, patchProgressionState, setProgressionState, shouldEnterTutorialFlow } from '../domain/progression/ProgressionState';
import {
    clearPendingStaminaRecoverIntent,
    getPendingStaminaRecoverIntent,
    setPendingStaminaRecoverIntent,
    StaminaRecoverSource,
} from '../domain/progression/StaminaRecoverFlow';
import { ensurePlatformIdentity, runRewardedPlacement, runSharePlacement, syncLeaderboardScore, trackPlatformEvent } from '../domain/platform/PlatformServices';
import {
    ChallengeHomeSummary,
    ChallengeChestSummary,
    CodexMilestoneRewardSummary,
    CodexPageSummary,
    DailyTaskSummary,
    FlowerhouseThemeDrawResultSummary,
    FlowerInventorySummary,
    GardenPageSummary,
    GardenUpgradeSummary,
    MAIN_LEVEL_STAMINA_COST,
    activateSeedPouch,
    advanceCompletedFlowerhouseLightingCard,
    assignFlowerToInventorySlot,
    buildChallengeHomeSummary,
    buildCodexPageSummary,
    buildDailyTaskSummary,
    buildFlowerInventorySummary,
    buildGardenPageSummary,
    buildGardenUpgradeSummary,
    claimCodexMilestoneReward,
    clearFlowerInventorySlot,
    claimChallengeChestReward,
    claimDailyTaskRewards,
    drawFlowerhouseTheme,
    enqueueFlowerhouseThemeUnlock,
    assignFlowerhouseThemeUnlockQueueSlot,
    getChallengeCurrentGroup,
    getClaimableChallengeChest,
    getChallengeRoute,
    getAtmosphereEffectDefinition,
    getPreferredFlowerInventorySlotId,
    getClaimableCodexMilestone,
    getNextCodexMilestone,
    getFlowerhouseUnlockQueueSlotUnlockLevel,
    normalizeProgressionState,
    resolveFlowerArtAssetId,
    unlockNextFlowerhouseBatchWithReward,
    useFertilizerOnFlower,
    accelerateFlowerhouseThemeUnlock,
} from '../domain/progression/ProgressionSystems';
import { drawSunflowerArt, drawSunflowerFaceArt } from '../board/SunflowerArt';
import { findHitInNodeRects, isTouchInsideNodeRect, RectLike } from '../shared/TouchHitTest';
import { ensureDebugProgressionPanel } from '../shared/DebugProgressionPanel';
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
import {
    GARDEN_PUZZLE_GARDEN_BATCHES,
    GARDEN_PUZZLE_GARDEN_BATCH_META,
    GARDEN_PUZZLE_GARDEN_COLUMN_WIDTHS,
    GARDEN_PUZZLE_GARDEN_PIECES,
    GARDEN_PUZZLE_GARDEN_ROW_HEIGHTS,
    GARDEN_PUZZLE_REPLAY_BOARD_COLORS,
    GARDEN_PUZZLE_REPLAY_COLOR_REVEAL_ORDER,
    GARDEN_PUZZLE_REPLAY_COLUMN_WIDTHS,
    GARDEN_PUZZLE_REPLAY_PHASES,
    GARDEN_PUZZLE_REPLAY_PIECES,
    GARDEN_PUZZLE_REPLAY_ROW_HEIGHTS,
    GardenPuzzlePieceDefinition,
    GardenPuzzleRenderMode,
} from './GardenPuzzleLayout';
import {
    buildLeaderboardEntryOverlayText,
    buildLeaderboardHintText,
    buildLeaderboardLevelRailText,
    buildLeaderboardRewardPreviewText,
    buildLeaderboardSummaryModel,
} from './LeaderboardModel';
import {
    buildChallengeCtaText as buildChallengeCtaTextCopy,
    buildChallengeHintText as buildChallengeHintTextCopy,
    buildChallengeOverlayText as buildChallengeOverlayTextCopy,
    buildChallengeRewardPreviewText as buildChallengeRewardPreviewTextCopy,
    buildCodexFlowerCtaText as buildCodexFlowerCtaTextCopy,
    buildCodexGardenCtaText as buildCodexGardenCtaTextCopy,
    buildCodexGardenHintText as buildCodexGardenHintTextCopy,
    buildCodexGardenLevelRailText as buildCodexGardenLevelRailTextCopy,
    buildCodexGardenRewardPreviewText as buildCodexGardenRewardPreviewTextCopy,
    buildCodexOverlayText as buildCodexOverlayTextCopy,
    buildGardenMainProgressText as buildGardenMainProgressTextCopy,
    buildHomeDailyTaskOverlayText as buildHomeDailyTaskOverlayTextCopy,
    buildInventoryCtaText,
    buildInventoryHintText,
    buildInventoryLevelRailText,
    buildInventoryRewardPreviewText,
    formatCountdownMs,
} from './HomePageCopy';
import type {
    CodexFlowerActionKey,
    CodexGardenDrawMode,
    CodexGardenHeroActionKey,
    CodexHeroTabKey,
    DawnYardArtKey,
    DawnYardLayerLayout,
    DawnYardNodeBounds,
    DawnYardResolvedSlotLayout,
    DawnYardShowcaseElementKey,
    DawnYardSlotAnchorLayout,
    DawnYardSlotLayoutConfig,
    DawnYardThemeManifest,
    GardenArtworkSlotRect,
    GardenHeroActionKey,
    GardenHeroAnimMode,
    GardenHeroAnimationState,
    GardenPuzzleReplayPieceState,
    CodexGardenExpandedCardRect,
    GardenQueuePickerCardRect,
    GardenSunReleaseParticle,
    GardenSupportActionRect,
    GardenThemeRect,
    GardenThemeRenderCache,
    HeaderActionKey,
    HomeDebugGlobal,
    HomeHeaderActionRect,
    HomePageMode,
    HomeRuntimeData,
    HomeStatActionKey,
    HomeStatActionRect,
    HomeTabKey,
    InventoryItemRect,
    LeaderboardActionKey,
    OverlayKind,
    RuntimeInteractiveNode,
    ShowcaseActionKey,
    ShowcaseReplayTargetMode,
    ShowcaseViewMode,
    ThemeDrawActionKey,
} from './HomeSceneTypes';
import { CARD_TEXT_ACCENT, CARD_TEXT_MUTED, COLORS, HOME_UI, PRODUCT_UI_LAYOUT, RectLayout, TextAlign } from './HomeUiTheme';
import { THEME_CARD_ASSETS, getThemeCardAssetPath } from './ThemeCardAssetRegistry';

const { ccclass } = _decorator;

const SHOWCASE_GROW_MS = 1360;
const DEFAULT_GARDEN_THEME_ID = 'dawn-yard';
const GARDEN_SUN_BOTTLE_GUIDE_TEXT = '点击阳光瓶\n释放阳光';
const GARDEN_QUEUE_SLOT_GUIDE_TEXT = '点击下方卡位\n设置待激活卡';
const HOME_SUNFLOWER_ACCESSORIES = [
    { key: 'glasses', title: '眼镜', unlockLevel: 30 },
    { key: 'hat', title: '帽子', unlockLevel: 40 },
] as const;

type HomeSunflowerAccessoryKey = (typeof HOME_SUNFLOWER_ACCESSORIES)[number]['key'];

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
    private homeStatActionRects: HomeStatActionRect[] = [];
    private homeHeroShortcutRects: HomeHeaderActionRect[] = [];
    private homeSunflowerAccessoryRects: Array<{ key: HomeSunflowerAccessoryKey; rect: RectLayout; unlocked: boolean }> = [];
    private gardenHeroActionRects: Array<{ key: GardenHeroActionKey; rect: RectLayout }> = [];
    private gardenHeroActionLabelRects: RectLayout[] = [];
    private gardenBottomActionRects: Array<{ key: 'drawTheme' | 'level'; rect: RectLayout }> = [];
    private codexGardenHeroActionRects: Array<{ key: CodexGardenHeroActionKey; rect: RectLayout }> = [];
    private themeDrawActionRects: Array<{ key: ThemeDrawActionKey; rect: RectLayout }> = [];
    private gardenSupportRects: GardenSupportActionRect[] = [];
    private gardenArtworkSlotRects: GardenArtworkSlotRect[] = [];
    private showcaseActionRects: Array<{ key: ShowcaseActionKey; rect: RectLayout }> = [];
    private codexFlowerActionRects: Array<{ key: CodexFlowerActionKey; root: 'reward' | 'hint' | 'levelRail'; rect: RectLayout }> = [];
    private tabRects: Array<{ key: HomeTabKey; rect: RectLayout; locked: boolean }> = [];
    private gardenThemeRects: GardenThemeRect[] = [];
    private codexGardenThemeRects: GardenThemeRect[] = [];
    private codexGardenOwnedThemeRects: GardenThemeRect[] = [];
    private codexGardenTargetThemeRects: GardenThemeRect[] = [];
    private themeDrawPoolCardRects: Array<{ index: number; rect: RectLayout; cardId: string | null }> = [];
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
    private lastThemeDrawResult: FlowerhouseThemeDrawResultSummary | null = null;
    private lastThemeDrawResultAt = 0;
    private leaderboardRefreshCount = 0;
    private leaderboardLastRefreshAt = Date.now();
    private lastDecorRenderAt = 0;
    private gardenHeroAnimation: GardenHeroAnimationState | null = null;
    private gardenHeroArtworkRect: RectLayout | null = null;
    private gardenSunBottleRect: RectLayout | null = null;
    private gardenSunReleaseParticles: GardenSunReleaseParticle[] = [];
    private gardenSunReleaseValue = 0;
    private gardenSunReleaseStartedAt = 0;
    private gardenSunReleaseDurationMs = 0;
    private gardenLightingRewardFx: Array<{
        kind: 'stamina' | 'coins';
        amount: number;
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        startedAt: number;
        durationMs: number;
        seed: number;
    }> = [];
    private gardenToastAnchorNode: Node | null = null;
    private gardenToastAnchorRect: RectLayout | null = null;
    private gardenThemeRenderCaches: Record<string, GardenThemeRenderCache> = {};
    private gardenThemePreviewNodes: Record<string, Node | null> = {};
    private codexThemeCardSpriteFrames: Record<string, SpriteFrame | null> = {};
    private codexThemeCardSpriteFrameRequests: Record<string, boolean> = {};
    private codexThemeCardSpriteNodes: Record<string, Node | null> = {};
    private flowerSpriteFrames: Record<string, SpriteFrame | null> = {};
    private flowerSpriteFrameRequests: Record<string, boolean> = {};
    private flowerSpriteNodes: Record<string, Node | null> = {};
    private staminaRecoverPending = false;
    private gardenQueuePickerSlotIndex: number | null = null;
    private gardenQueuePickerPanelRect: RectLayout | null = null;
    private gardenQueuePickerCardRects: GardenQueuePickerCardRect[] = [];
    private gardenQueuePickerHintText = '';
    private codexGardenExpandedKind: 'owned' | 'target' | null = null;
    private codexGardenExpandedPanelRect: RectLayout | null = null;
    private codexGardenExpandedCardRects: CodexGardenExpandedCardRect[] = [];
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
        ensureDebugProgressionPanel(this.node);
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
        this.syncShowcaseReplayLabels();

        const now = Date.now();
        if (now - this.lastDecorRenderAt < 48) {
            return;
        }

        this.lastDecorRenderAt = now;
        this.renderDecorations();
    }

    private syncShowcaseReplayLabels(): void {
        if (!this.runtime || this.runtime.currentPage !== 'showcase' || this.showcaseViewMode !== 'replay') {
            return;
        }
        if (this.gardenDescLabel) {
            this.gardenDescLabel.string = this.getShowcasePanelTitle(this.runtime.gardenPage);
        }
        if (this.gardenProgressLabel) {
            this.gardenProgressLabel.string = `\u63d2\u753b\u5143\u7d20 ${this.getShowcaseLitCount(this.runtime.gardenPage)}/${this.runtime.gardenPage.totalNodeCount}`;
        }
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
            this.clearGardenQueuePickerState();
            this.overlayKind = 'none';
            this.overlayText = '';
        }

        this.applyLayout();
        this.renderDecorations();
        this.renderLabels();
        this.syncGardenGuides();
        this.syncOverlay();
        this.syncDebugState();
        this.maybeAutoOpenPendingStaminaRecoverOverlay();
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
        const leaderboard = buildLeaderboardSummaryModel({
            progress,
            challenge,
            gardenPage,
            codex,
            refreshCount: this.leaderboardRefreshCount,
            lastRefreshAt: this.leaderboardLastRefreshAt,
        });
        const liveOps = LIVEOPS_CONFIG.placements.filter((placement) => placement.enabled);
        const homeSunflowerLevel = Math.max(progress.levelIndex + 1, progress.unlockedLevelCount);
        const unlockedHomeAccessories = HOME_SUNFLOWER_ACCESSORIES.filter((entry) => homeSunflowerLevel >= entry.unlockLevel).length;
        const nextHomeAccessory = HOME_SUNFLOWER_ACCESSORIES.find((entry) => homeSunflowerLevel < entry.unlockLevel) ?? null;

        let titleText = '\u9996\u9875';
        let subTitleText = '';
        let rewardPreviewText = dailyTask.headline;
        let heroTitleText = nextHomeAccessory ? `${nextHomeAccessory.unlockLevel}\u5173\u89e3\u9501${nextHomeAccessory.title}` : '\u4e24\u4ef6\u88c5\u626e\u5df2\u89e3\u9501';
        let heroDesc = '\u5411\u65e5\u8475\u517b\u6210';
        let heroProgressText = `${unlockedHomeAccessories}/${HOME_SUNFLOWER_ACCESSORIES.length}`;
        let hintText = '';
        let levelRailText = '\u53bb\u82b1\u623f';
        let ctaText = '\u53bb\u627e\u82b1\u82b1';
        let progressValue = gardenPage.litProgress;

        if (currentPage === 'garden') {
            const gardenThemeName = gardenPage.hasActiveThemeCard
                ? this.getGardenPageDisplayCardName(gardenPage, codex)
                : '\u5f85\u5b89\u6392\u4e3b\u9898\u5361';
            titleText = '\u82b1\u623f';
            subTitleText = '';
            heroTitleText = gardenThemeName;
            heroDesc = gardenPage.themeStateLabel;
            heroProgressText = '';
            levelRailText =
                gardenPage.themeUnlockState === 'unlocked'
                    ? `\u7b2c ${progress.levelIndex + 1} \u5173`
                      : gardenPage.themeUnlockState === 'locked'
                      ? `\u4e3b\u9898\u5165\u6c60\u6761\u4ef6\n\u4e3b\u7ebf\u63a8\u8fdb\u81f3\u7b2c ${gardenPage.discoverLevel} \u5173`
                      : gardenPage.themeUnlockState === 'drawable'
                        ? `\u62bd\u5361/\u6fc0\u6d3b\n\u524d\u5f80\u62bd\u5361\u9875\u83b7\u5f97\u4e3b\u9898\u5361`
                        : `\u62bd\u5361/\u6fc0\u6d3b\n${gardenPage.themeStateLabel}`;
            rewardPreviewText = gardenPage.themeUnlockState !== 'unlocked'
                ? gardenPage.themeStateLabel
                : `\u70b9\u4eae\u8fdb\u5ea6 ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}`;
            hintText =
                gardenPage.themeUnlockState === 'unlocked'
                    ? `\u6ce8\u5165\u9633\u5149\u70b9\u4eae\u63d2\u753b\n\u524d\u4e24\u6bb5\u53ef\u83b7\u5f97\u4f53\u529b\u5956\u52b1`
                    : '\u8fd9\u4e2a\u4e3b\u9898\u8fd8\u4e0d\u80fd\u70b9\u4eae\uff0c\u8bf7\u5148\u5728\u62bd\u5361/\u6fc0\u6d3b\u9875\u5b8c\u6210\u83b7\u53d6\u6216\u6fc0\u6d3b';
            ctaText = gardenPage.themeActionLabel;
            progressValue = gardenPage.litProgress;
        } else if (currentPage === 'challenge') {
            titleText = '\u8bd5\u70bc';
            subTitleText = `${challenge.name}  \u661f\u7ea7 ${challenge.stars}/${challenge.totalStars}`;
            heroTitleText = challenge.name;
            heroDesc = challenge.unlocked ? '\u5b8c\u6210\u8bd5\u70bc\u62ff\u661f\uff0c\u8bb0\u5f55\u6311\u6218\u6210\u7ee9' : '\u8bd5\u70bc\u8fd8\u672a\u5f00\u542f';
            heroProgressText = challenge.unlocked
                ? `\u5df2\u62ff\u661f ${challenge.stars}/${challenge.totalStars}\n\u4e0b\u4e2a\u76ee\u6807\u8fd8\u5dee ${challenge.remainingStarsToNextChest} \u661f`
                : challenge.hint;
            levelRailText = `\u8bd5\u70bc\u5173\u5361\n\u5173\u5361 ${challenge.completedCount}/${challenge.totalCount}\n\u661f\u661f ${challenge.stars}/${challenge.totalStars}`;
            rewardPreviewText = buildChallengeRewardPreviewTextCopy(challengeChest);
            hintText = buildChallengeHintTextCopy(challenge, challengeChest);
            ctaText = buildChallengeCtaTextCopy(challenge, challengeChest);
            progressValue = challenge.totalStars > 0 ? challenge.stars / challenge.totalStars : 0;
        } else if (currentPage === 'codex') {
            titleText = '\u56fe\u9274';
            const selectedCard = this.getSelectedCodexThemeCardEntry();
            const currentLightingCard = this.getCurrentCodexLightingThemeCardEntry();
            const activeEntry = codex.unlockQueue[0] ?? null;
            subTitleText = `\u5df2\u83b7\u5f97 ${codex.unlockedThemeCardCount + codex.drawnThemeCardCount}/${codex.totalThemeCardCount}  \u6fc0\u6d3b\u53f0 ${codex.unlockQueue.length > 0 ? 1 : 0}/1`;
            heroTitleText = selectedCard
                ? this.getCodexThemeCardEntryName(selectedCard)
                : currentLightingCard
                  ? this.getCodexThemeCardEntryName(currentLightingCard)
                  : this.getGardenPageDisplayCardName(gardenPage, codex);
            heroDesc = selectedCard?.statusLabel ?? currentLightingCard?.statusLabel ?? gardenPage.themeStateLabel;
            heroProgressText = '';
            levelRailText = buildCodexGardenLevelRailTextCopy(codex.themeCardEntries, codex.selectedThemeCardId, (entry) => this.getCodexThemeCardEntryName(entry));
            rewardPreviewText = buildCodexGardenRewardPreviewTextCopy(
                selectedCard ?? null,
                currentLightingCard ?? null,
                codex.themeDrawCost,
                gardenPage.slotSummaries,
                (entry) => this.getCodexThemeCardEntryName(entry),
            );
            hintText = activeEntry
                ? `\u6fc0\u6d3b\u4e2d\n${this.getCodexQueueThemeCardName(activeEntry)}`
                : codex.drawnThemeCardCount > 0
                  ? `\u5361\u5323 ${codex.drawnThemeCardCount} \u5f20\n\u9009\u4e00\u5f20\u5f00\u59cb\u6fc0\u6d3b`
                  : `\u5361\u6c60 ${codex.themeCardDrawPoolCount} \u5f20\n\u62bd\u5361\u83b7\u5f97\u65b0\u4e3b\u9898`;
            ctaText = '\u53bb\u62bd\u5361/\u6fc0\u6d3b';
            progressValue = Math.max(gardenPage.litProgress, codex.unlockedThemeCardCount / Math.max(1, codex.totalThemeCardCount));
        } else if (currentPage === 'themeDraw') {
            const drawState = codex.themeCardDrawPoolCount > 0
                ? codex.drawAffordable
                    ? '\u53ef\u62bd\u53d6'
                    : '\u91d1\u5e01\u4e0d\u8db3'
                : codex.unlockedThemeCardCount >= codex.totalThemeCardCount
                  ? '\u5df2\u6536\u9f50'
                  : '\u6682\u65e0\u65b0\u5361';
            titleText = '\u62bd\u4e3b\u9898\u5361';
            subTitleText = `\u91d1\u5e01 ${progress.coins}  \u5361\u6c60 ${codex.themeCardDrawPoolCount} \u5f20`;
            heroTitleText = drawState;
            heroDesc = `\u5355\u6b21 ${codex.themeDrawCost} \u91d1\u5e01`;
            heroProgressText = '';
            levelRailText = `\u5361\u6c60\u9884\u89c8\n\u53ef\u62bd ${codex.drawableThemeCardCount}  \u672a\u5165\u6c60 ${codex.lockedThemeCardCount}`;
            rewardPreviewText = this.lastThemeDrawResult
                ? `\u62bd\u5361\u7ed3\u679c\n${this.getThemeCardRuntimeName(this.lastThemeDrawResult.themeCardId, this.lastThemeDrawResult.themeCardName)}`
                : '\u6d88\u8017\u91d1\u5e01\uff0c\u7ffb\u5f00\u4e00\u5f20\u4e3b\u9898\u5361';
            hintText = codex.drawAffordable
                ? `\u62bd\u4e2d\u540e\u6536\u5165\u56fe\u9274\u5361\u5323`
                : `\u91d1\u5e01\u4e0d\u8db3\uff0c\u8fd8\u5dee ${Math.max(0, codex.themeDrawCost - progress.coins)} \u91d1\u5e01`;
            ctaText = codex.drawAffordable ? '\u62bd\u4e00\u6b21' : '\u7ee7\u7eed\u95ef\u5173';
            progressValue = codex.totalThemeCardCount > 0 ? codex.unlockedThemeCardCount / codex.totalThemeCardCount : 0;
        } else if (currentPage === 'showcase') {
            const showcaseThemeName = this.getGardenPageDisplayCardName(gardenPage, codex);
            const showcaseLitCount = this.getShowcaseLitCount(gardenPage);
            const showcaseProgress = this.getShowcaseVisualProgress(gardenPage);
            const showcaseFocusNode = this.getShowcaseFocusNode(gardenPage);
            titleText = showcaseThemeName;
            subTitleText = '';
            heroTitleText = `${showcaseThemeName}  ${this.getShowcaseStageChipLabel()}`;
            heroDesc = this.getShowcasePanelTitle(gardenPage);
                heroProgressText = `\u63d2\u753b\u5143\u7d20 ${showcaseLitCount}/${gardenPage.totalNodeCount}`;
                levelRailText = `${this.getShowcasePanelTitle(gardenPage)}\n${showcaseFocusNode ? `${showcaseFocusNode.title}  ${showcaseFocusNode.cost}\u9633\u5149` : '\u82b1\u56ed\u5df2\u7ecf\u5b8c\u6574\u70b9\u4eae'}`;
                rewardPreviewText = `\u70b9\u4eae\u8fdb\u5ea6\n${showcaseLitCount}/${gardenPage.totalNodeCount}`;
            hintText = `\u4e3b\u9898\u5b8c\u6210\n\u5df2\u6fc0\u6d3b\u4e3b\u9898 ${codex.unlockedThemeCount}/${codex.totalThemeCount}`;
            ctaText = '\u8fd4\u56de\u82b1\u623f';
            progressValue = showcaseProgress;
        } else if (currentPage === 'leaderboard') {
            const leader = leaderboard?.entries[0] ?? null;
            titleText = '\u597d\u53cb\u6392\u884c\u699c';
            subTitleText = '\u597d\u53cb\u699c';
            heroTitleText = `\u4f60\u73b0\u5728\u6392\u7b2c ${leaderboard?.playerRank ?? 1}`;
            heroDesc = leader
                ? `\u699c\u9996 ${leader.name}  ${leader.chapterName}\n${leader.statusLabel}`
                : '\u548c\u597d\u53cb\u6bd4\u4e00\u6bd4\u4e3b\u7ebf\u3001\u8bd5\u70bc\u548c\u82b1\u56ed\u8fdb\u5ea6';
            heroProgressText = `\u4f60\u5df2\u8d85\u8fc7 ${leaderboard?.playerBeatCount ?? 0} \u4f4d\u597d\u53cb\n\u4e3b\u7ebf ${progress.levelIndex + 1}  \u8bd5\u70bc ${challenge.stars}/${challenge.totalStars}  \u82b1\u56ed ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}`;
            levelRailText = buildLeaderboardLevelRailText(leaderboard);
            rewardPreviewText = buildLeaderboardRewardPreviewText(leaderboard);
            hintText = buildLeaderboardHintText(leaderboard);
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
            const selectedInventoryItem = this.getSelectedInventoryItem(inventory);
            levelRailText = buildInventoryLevelRailText(inventory, selectedInventoryItem);
            rewardPreviewText = buildInventoryRewardPreviewText(inventory, selectedInventoryItem);
            hintText = buildInventoryHintText(inventory);
            ctaText = buildInventoryCtaText(inventory, selectedInventoryItem);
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
            homeSunflowerAccessories: {
                glasses: !!progress.homeSunflowerAccessories?.glasses,
                hat: !!progress.homeSunflowerAccessories?.hat,
            },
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

    private isChallengePageLayout(): boolean {
        return this.runtime?.currentPage === 'challenge';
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

    private isThemeDrawPageLayout(): boolean {
        return this.runtime?.currentPage === 'themeDraw';
    }

    private isLeaderboardPageLayout(): boolean {
        return this.runtime?.currentPage === 'leaderboard';
    }

    private isCodexGardenLayout(): boolean {
        return this.runtime?.currentPage === 'codex' && this.runtime?.codex.activeTab === 'garden';
    }

    private getShowcaseSegmentDurationMs(gardenPage: GardenPageSummary): number {
        const baselineStepCount = 6;
        return Math.max(520, Math.round((SHOWCASE_GROW_MS * baselineStepCount) / Math.max(1, gardenPage.totalNodeCount)));
    }

    private mapGardenProgressIndexToShowcaseIndex(index: number, gardenPage: GardenPageSummary): number {
        const showcaseCount = Math.max(
            1,
            this.getResolvedGardenThemeAssetBundle(gardenPage.themeId).manifest.showcaseElementOrder.length,
        );
        const totalProgressCount = Math.max(1, gardenPage.totalNodeCount);
        return Math.max(0, Math.min(showcaseCount - 1, Math.floor((index * showcaseCount) / totalProgressCount)));
    }

    private mapGardenRevealProgressToShowcaseProgress(gardenPage: GardenPageSummary | null, revealProgress: number): number {
        if (!gardenPage) {
            return 0;
        }
        const showcaseCount = Math.max(
            1,
            this.getResolvedGardenThemeAssetBundle(gardenPage.themeId).manifest.showcaseElementOrder.length,
        );
        const totalProgressCount = Math.max(1, gardenPage.totalNodeCount);
        return this.clamp01(revealProgress / totalProgressCount) * showcaseCount;
    }

    private getShowcasePlaybackState(gardenPage: GardenPageSummary) {
        const total = Math.max(1, gardenPage.totalNodeCount);
        const segmentDurationMs = this.getShowcaseSegmentDurationMs(gardenPage);
        const targetNodeCount = this.showcaseReplayTarget === 'complete' ? gardenPage.totalNodeCount : gardenPage.litNodeCount;
        const targetHead = Math.max(0, Math.min(total, targetNodeCount));
        if (this.showcaseViewMode !== 'replay') {
            return {
                targetHead,
                currentHead: targetHead,
                progress: targetHead / total,
                activeIndex: -1,
                duration: targetHead * segmentDurationMs,
            };
        }

        let elapsed = Math.max(0, Date.now() - this.showcaseReplayStartedAt);
        let remaining = targetHead;
        let currentHead = 0;
        let duration = 0;

        for (let index = 0; index < targetHead; index += 1) {
            duration += segmentDurationMs;
        }

        for (let index = 0; index < total && remaining > 0.0001; index += 1) {
            const segmentDuration = segmentDurationMs;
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
        const mapNodeCopy = (progressIndex: number) => {
            const sourceNode = gardenPage.nodeSummaries[progressIndex] ?? null;
            if (!sourceNode) {
                return null;
            }
            const showcaseIndex = this.mapGardenProgressIndexToShowcaseIndex(progressIndex, gardenPage);
            const copy = themeBundle.showcaseNodeCopy[showcaseIndex] ?? null;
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
        const productFrame = this.getProductPageFrameLayout(canvasWidth, canvasHeight);
        const top = canvasHeight / 2;
        const bottom = -canvasHeight / 2;
        const panelWidth = Math.min(productFrame.contentRect.width, 648 * scale);
        const prototypeViewportWidth = HOME_UI.prototypeViewportWidth;
        const prototypeViewportHeight = HOME_UI.prototypeViewportHeight;
        const prototypeScale = Math.min(canvasWidth / prototypeViewportWidth, canvasHeight / prototypeViewportHeight);
        const isGardenPage = this.isGardenPageLayout();
        const isChallengePage = this.isChallengePageLayout();
        const isShowcasePage = this.isShowcasePageLayout();
        const isInventoryPage = this.isInventoryPageLayout();
        const isCodexPage = this.isCodexPageLayout();
        const isThemeDrawPage = this.isThemeDrawPageLayout();
        const isLeaderboardPage = this.isLeaderboardPageLayout();
        const isHomePage = this.runtime?.currentPage === 'home';
        const codexGardenActive = this.runtime?.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden';

        this.currencyRoot && (this.currencyRoot.active = (isGardenPage || isHomePage || isChallengePage) && !isShowcasePage && !isInventoryPage && !isCodexPage && !isThemeDrawPage && !isLeaderboardPage);
        this.gardenHeroRoot && (this.gardenHeroRoot.active = !codexGardenActive && !isThemeDrawPage);
        this.chapterTabsRoot &&
            (this.chapterTabsRoot.active = !isHomePage && !isChallengePage && !isShowcasePage && !isInventoryPage && !isThemeDrawPage && !isLeaderboardPage && !codexGardenActive);
        this.rewardPreviewRoot && (this.rewardPreviewRoot.active = !isShowcasePage);
        this.lockedHintRoot && (this.lockedHintRoot.active = (!isGardenPage && !isShowcasePage && !isLeaderboardPage) || codexGardenActive);
        this.primaryActionRoot && (this.primaryActionRoot.active = !isGardenPage && (!isCodexPage || codexGardenActive) && !isThemeDrawPage && !isLeaderboardPage);

        if (isHomePage) {
            const prototypeUnit = prototypeScale;
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeUnit);
            const contentWidth = productFrame.contentRect.width;
            const topY = (PRODUCT_UI_LAYOUT.pageTopSafe + 4) * prototypeUnit + safeTopOffset;
            const gap = 12 * prototypeUnit;
            const headerHeight = 40 * prototypeUnit;
            const statsHeight = 100 * prototypeUnit;
            const progressHeight = 36 * prototypeUnit;
            const ctaWidth = Math.min(246 * prototypeUnit, contentWidth * 0.72);
            const ctaHeight = PRODUCT_UI_LAYOUT.buttonHeightPrimary * prototypeUnit;
            const bottomInset = (PRODUCT_UI_LAYOUT.pageBottomSafe + 88) * prototypeUnit;
            const headerTop = topY;
            const statsTop = headerTop + headerHeight + 12 * prototypeUnit;
            const ctaTop = canvasHeight - bottomInset - ctaHeight;
            const progressTop = ctaTop - gap - progressHeight;
            const heroTargetHeight = Math.min(338 * prototypeUnit, canvasHeight * 0.4);
            const heroHeight = Math.max(292 * prototypeUnit, heroTargetHeight);
            const heroTop = statsTop + statsHeight + Math.max(18 * prototypeUnit, (progressTop - statsTop - statsHeight - heroHeight) * 0.42);
            const heroWidth = Math.min(contentWidth, 334 * prototypeUnit);
            const actionGap = 18 * prototypeUnit;
            const nextCardWidth = Math.min(116 * prototypeUnit, (contentWidth - actionGap) / 2);
            const taskCardWidth = nextCardWidth;
            const nextCardHeight = progressHeight;
            const taskCardHeight = progressHeight;
            const headerCenterY = top - headerTop - headerHeight / 2;
            const statsCenterY = top - statsTop - statsHeight / 2;
            const heroCenterY = top - heroTop - heroHeight / 2;
            const progressCenterY = top - progressTop - progressHeight / 2;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, headerCenterY, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, statsCenterY, contentWidth, statsHeight);
            this.setNodeRect(this.gardenHeroRoot, 0, heroCenterY, heroWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 120 * prototypeUnit, 1, 1);
            this.setNodeRect(this.levelRailRoot, -(nextCardWidth + actionGap) / 2, progressCenterY, nextCardWidth, nextCardHeight);
            this.setNodeRect(this.rewardPreviewRoot, (taskCardWidth + actionGap) / 2, progressCenterY, taskCardWidth, taskCardHeight);
            this.setNodeRect(this.lockedHintRoot, 0, bottom - 120 * prototypeUnit, 1, 1);
            this.setNodeRect(this.primaryActionRoot, 0, top - ctaTop - ctaHeight / 2, ctaWidth, ctaHeight);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeHeroLabels(contentWidth, heroHeight, prototypeUnit);
            this.placeSimpleLabel(this.actionLabel, ctaWidth, ctaHeight, { x: 0, y: 0, width: ctaWidth, height: ctaHeight }, 22 * prototypeUnit, 28 * prototypeUnit, true, 1, COLORS.text);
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

        if (isChallengePage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const contentWidth = productFrame.contentRect.width;
            const headerHeight = 58 * prototypeScale;
            const statsHeight = 34 * prototypeScale;
            const gap = 10 * prototypeScale;
            const headerTop = PRODUCT_UI_LAYOUT.pageTopSafe * prototypeScale + safeTopOffset;
            const statsTop = headerTop + headerHeight + 6 * prototypeScale;
            const heroTop = statsTop + statsHeight + 12 * prototypeScale;
            const bottomInset = (PRODUCT_UI_LAYOUT.pageBottomSafe + 10) * prototypeScale;
            const ctaHeight = PRODUCT_UI_LAYOUT.buttonHeightPrimary * prototypeScale;
            const railHeight = 92 * prototypeScale;
            const heroHeight = Math.max(
                320 * prototypeScale,
                canvasHeight - heroTop - bottomInset - ctaHeight - railHeight - gap * 2,
            );
            const railTop = heroTop + heroHeight + gap;
            const actionTop = railTop + railHeight + gap;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, top - headerTop - headerHeight / 2, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top - statsTop - statsHeight / 2, contentWidth, statsHeight);
            this.setNodeRect(this.gardenHeroRoot, 0, top - heroTop - heroHeight / 2, contentWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.levelRailRoot, 0, top - railTop - railHeight / 2, contentWidth, railHeight);
            this.setNodeRect(this.rewardPreviewRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.lockedHintRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.primaryActionRoot, 0, top - actionTop - ctaHeight / 2, contentWidth, ctaHeight);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);
            this.rewardPreviewRoot && (this.rewardPreviewRoot.active = false);
            this.lockedHintRoot && (this.lockedHintRoot.active = false);

            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeHeroLabels(contentWidth, heroHeight, prototypeScale);
            this.placeSimpleLabel(this.levelRailLabel, contentWidth, railHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(
                this.actionLabel,
                contentWidth,
                ctaHeight,
                { x: 0, y: 0, width: contentWidth, height: ctaHeight },
                21 * prototypeScale,
                26 * prototypeScale,
                true,
                1,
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

        if (isThemeDrawPage) {
            const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
            const contentWidth = productFrame.contentRect.width;
            const headerHeight = 58 * prototypeScale;
            const gap = 10 * prototypeScale;
            const headerTop = PRODUCT_UI_LAYOUT.pageTopSafe * prototypeScale + safeTopOffset;
            const stageTop = headerTop + headerHeight + 10 * prototypeScale;
            const bottomInset = (PRODUCT_UI_LAYOUT.pageBottomSafe + 10) * prototypeScale;
            const contentHeight = Math.max(1, canvasHeight - stageTop - bottomInset);
            const actionHeight = Math.max(78 * prototypeScale, Math.min(94 * prototypeScale, contentHeight * 0.14));
            const poolHeight = Math.max(126 * prototypeScale, Math.min(158 * prototypeScale, contentHeight * 0.22));
            const stageHeight = Math.max(300 * prototypeScale, contentHeight - actionHeight - poolHeight - gap * 2);
            const actionTop = stageTop + stageHeight + gap;
            const poolTop = actionTop + actionHeight + gap;
            this.codexTabRects = [];
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, top - headerTop - headerHeight / 2, contentWidth, headerHeight);
            this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
            this.setNodeRect(this.gardenHeroRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.chapterTabsRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.rewardPreviewRoot, 0, top - stageTop - stageHeight / 2, contentWidth, stageHeight);
            this.setNodeRect(this.lockedHintRoot, 0, top - actionTop - actionHeight / 2, contentWidth, actionHeight);
            this.setNodeRect(this.levelRailRoot, 0, top - poolTop - poolHeight / 2, contentWidth, poolHeight);
            this.setNodeRect(this.primaryActionRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);
            this.primaryActionRoot && (this.primaryActionRoot.active = false);
            this.placeHeaderLabels(contentWidth, headerHeight);
            this.placeSimpleLabel(this.rewardLabel, contentWidth, stageHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.lockedHintLabel, contentWidth, actionHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.placeSimpleLabel(this.levelRailLabel, contentWidth, poolHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.applyPageLayerOrder();
            return;
        }

        if (isCodexPage) {
            if (codexGardenActive) {
                const safeTopOffset = this.getPrototypeSafeTopOffset(canvasWidth, canvasHeight, prototypeScale);
                const contentWidth = productFrame.contentRect.width;
                const headerHeight = 70 * prototypeScale;
                const gap = 10 * prototypeScale;
                const headerTop = PRODUCT_UI_LAYOUT.pageTopSafe * prototypeScale + safeTopOffset;
                const heroTop = headerTop + headerHeight + 8 * prototypeScale;
                const bottomInset = (PRODUCT_UI_LAYOUT.pageBottomSafe + 10) * prototypeScale;
                const contentHeight = Math.max(1, canvasHeight - heroTop - bottomInset);
                const ctaHeight = 42 * prototypeScale;
                const ctaGap = 10 * prototypeScale;
                const availableHeight = Math.max(1, contentHeight - ctaHeight - ctaGap);
                const heroHeight = Math.max(118 * prototypeScale, Math.min(142 * prototypeScale, availableHeight * 0.2));
                const ownedHeight = Math.max(206 * prototypeScale, Math.min(240 * prototypeScale, availableHeight * 0.38));
                const targetHeight = Math.max(206 * prototypeScale, availableHeight - heroHeight - ownedHeight - gap * 2);
                const ownedTop = heroTop + heroHeight + gap;
                const targetTop = ownedTop + ownedHeight + gap;
                const ctaTop = targetTop + targetHeight + ctaGap;
                this.codexTabRects = [];
                this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
                this.setNodeRect(this.headerRoot, 0, top - headerTop - headerHeight / 2, contentWidth, headerHeight);
                this.setNodeRect(this.currencyRoot, 0, top + 300 * scale, panelWidth, 1);
                this.setNodeRect(this.gardenHeroRoot, 0, bottom - 200 * scale, panelWidth, 1);
                this.setNodeRect(this.chapterTabsRoot, 0, bottom - 200 * scale, panelWidth, 1);
                this.setNodeRect(this.rewardPreviewRoot, 0, top - heroTop - heroHeight / 2, contentWidth, heroHeight);
                this.setNodeRect(this.lockedHintRoot, 0, top - ownedTop - ownedHeight / 2, contentWidth, ownedHeight);
                this.setNodeRect(this.levelRailRoot, 0, top - targetTop - targetHeight / 2, contentWidth, targetHeight);
                this.setNodeRect(this.primaryActionRoot, 0, top - ctaTop - ctaHeight / 2, contentWidth, ctaHeight);
                this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);
                this.placeHeaderLabels(contentWidth, headerHeight);
                this.placeHeroLabels(contentWidth, heroHeight, prototypeScale);
                this.placeSimpleLabel(this.actionLabel, contentWidth, ctaHeight, { x: 0, y: 0, width: contentWidth, height: ctaHeight }, 17 * prototypeScale, 22 * prototypeScale, true, 1, COLORS.text);
                this.placeSimpleLabel(this.levelRailLabel, contentWidth, targetHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
                this.placeSimpleLabel(this.rewardLabel, contentWidth, heroHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
                this.placeSimpleLabel(this.lockedHintLabel, contentWidth, ownedHeight, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
                this.applyPageLayerOrder();
                return;
            }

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
            const contentWidth = productFrame.contentRect.width;
            const headerHeight = 82 * prototypeScale;
            const resourceHeight = 28 * prototypeScale;
            const headerHomeWidth = 34 * prototypeScale;
            const headerToolGap = 8 * prototypeScale;
            const headerRightInset = 48 * prototypeScale;
            const headerRightToolsWidth = (64 * 2 + 8) * prototypeScale + headerRightInset;
            const resourceWidth = Math.max(
                1,
                Math.min(
                    188 * prototypeScale,
                    contentWidth - headerHomeWidth - headerToolGap * 3 - headerRightToolsWidth,
                ),
            );
            const resourceCenterX = -contentWidth / 2 + headerHomeWidth + headerToolGap + resourceWidth / 2;
            const bottomInset = (PRODUCT_UI_LAYOUT.pageBottomSafe + 10) * prototypeScale;
            const sectionGap = 8 * prototypeScale;
            const headerTop = PRODUCT_UI_LAYOUT.pageTopSafe * prototypeScale + safeTopOffset;
            const themesHeight = 78 * prototypeScale;
            const progressHeight = 76 * prototypeScale;
            const rowHeight = progressHeight;
            const rowTop = canvasHeight - bottomInset - rowHeight;
            const tabsTop = rowTop - 10 * prototypeScale - themesHeight;
            const heroTop = headerTop + headerHeight + sectionGap;
            const heroHeight = Math.max(410 * prototypeScale, tabsTop - sectionGap - heroTop);
            const headerCenterY = top - headerTop - headerHeight / 2;
            const heroCenterY = top - heroTop - heroHeight / 2;
            const tabsCenterY = top - tabsTop - themesHeight / 2;
            const progressWidth = contentWidth;
            const progressCenterY = top - rowTop - progressHeight / 2;
            this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
            this.setNodeRect(this.headerRoot, 0, headerCenterY, contentWidth, headerHeight);
            this.setNodeRect(
                this.currencyRoot,
                resourceCenterX,
                top - headerTop - 61 * prototypeScale,
                resourceWidth,
                resourceHeight,
            );
            this.setNodeRect(this.gardenHeroRoot, 0, heroCenterY, contentWidth, heroHeight);
            this.setNodeRect(this.chapterTabsRoot, 0, tabsCenterY, contentWidth, themesHeight);
            this.setNodeRect(this.rewardPreviewRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.lockedHintRoot, 0, bottom - 200 * scale, panelWidth, 1);
            this.setNodeRect(this.levelRailRoot, 0, progressCenterY, progressWidth, progressHeight);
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
                1,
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
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = true);
        } else if (this.runtime.currentPage === 'garden') {
            this.subTitleLabel && (this.subTitleLabel.node.active = false);
            this.titleLabel && (this.titleLabel.node.active = true);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            if (this.gardenDescLabel) {
                this.gardenDescLabel.string = '';
                this.gardenDescLabel.node.active = false;
            }
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.string = buildGardenMainProgressTextCopy(this.runtime?.currentLevelNumber ?? null));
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
        } else if (this.runtime.currentPage === 'themeDraw') {
            this.subTitleLabel && (this.subTitleLabel.node.active = true);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = false);
        } else if (this.runtime.currentPage === 'challenge') {
            this.subTitleLabel && (this.subTitleLabel.node.active = true);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            this.levelRailLabel && (this.levelRailLabel.node.active = false);
            this.rewardLabel && (this.rewardLabel.node.active = false);
            this.lockedHintLabel && (this.lockedHintLabel.node.active = false);
            this.actionLabel && (this.actionLabel.node.active = true);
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
            } else if (this.runtime.currentPage === 'challenge') {
                this.levelRailLabel.fontSize = 13;
                this.levelRailLabel.lineHeight = 17;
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
            } else if (this.runtime.currentPage === 'challenge') {
                this.rewardLabel.fontSize = 13;
                this.rewardLabel.lineHeight = 18;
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
            } else if (this.runtime.currentPage === 'challenge') {
                this.lockedHintLabel.fontSize = 12;
                this.lockedHintLabel.lineHeight = 16;
            }
        }
        this.renderStatLabels();
        this.renderHeaderActionLabels();
        this.renderGardenHeroActionLabels();
        this.renderTabLabels();
        this.renderGardenThemeLabels();
        this.renderCodexTabLabels();
        this.renderCodexGardenLabels();
        this.renderThemeDrawLabels();
        this.renderHomeCardLabels();
        this.renderHomeSunflowerAccessoryLabels();
        this.renderGardenSupportLabels();
        this.renderChallengePageLabels();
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
        const levelUnit = Math.min(levelSize.width / 116, levelSize.height / 36);
        const nextTitle = this.ensureRuntimeLabel(this.levelRailRoot, 'HomeNextCardTitle');
        this.placeSimpleLabel(
            nextTitle,
            levelSize.width,
            levelSize.height,
            { x: 46 * levelUnit, y: 9 * levelUnit, width: levelSize.width - 56 * levelUnit, height: 18 * levelUnit },
            13.2 * levelUnit,
            17 * levelUnit,
            true,
            0,
            new Color(113, 85, 42, 255),
        );
        nextTitle.string = '\u53bb\u82b1\u623f';
        const nextAction = this.ensureRuntimeLabel(this.levelRailRoot, 'HomeNextCardAction');
        nextAction.node.active = false;
        nextAction.string = '';

        const taskSize = this.getNodeSize(this.rewardPreviewRoot);
        const taskUnit = Math.min(taskSize.width / 116, taskSize.height / 36);
        const taskTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'HomeTaskCardTitle');
        this.placeSimpleLabel(
            taskTitle,
            taskSize.width,
            taskSize.height,
            { x: 46 * taskUnit, y: 9 * taskUnit, width: taskSize.width - 56 * taskUnit, height: 18 * taskUnit },
            13.2 * taskUnit,
            17 * taskUnit,
            true,
            0,
            COLORS.text,
        );
        taskTitle.string = '\u4efb\u52a1';
        const taskProgress = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'HomeTaskCardProgress');
        taskProgress.node.active = false;
        taskProgress.string = '';
        const taskStatus = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'HomeTaskCardStatus');
        taskStatus.node.active = false;
        taskStatus.string = '';
    }

    private renderHomeSunflowerAccessoryLabels(): void {
        for (let index = 0; index < HOME_SUNFLOWER_ACCESSORIES.length; index += 1) {
            const existing = this.gardenHeroRoot?.getChildByName(`HomeSunflowerAccessoryLabel${index}`)?.getComponent(Label) ?? null;
            if (existing) {
                existing.node.active = !!this.runtime && this.runtime.currentPage === 'home';
            }
        }

        if (!this.runtime || this.runtime.currentPage !== 'home' || !this.gardenHeroRoot) {
            return;
        }

        const size = this.getNodeSize(this.gardenHeroRoot);
        const layout = this.getHomeSunflowerHeroLayout(size);
        const entries = this.getHomeSunflowerAccessoryEntries();
        entries.forEach((entry, index) => {
            const label = this.ensureRuntimeLabel(this.gardenHeroRoot!, `HomeSunflowerAccessoryLabel${index}`);
            label.node.active = true;
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                layout.accessoryCards[index].labelRect,
                9 * layout.unit,
                12 * layout.unit,
                true,
                1,
                entry.unlocked ? new Color(126, 93, 48, 255) : new Color(146, 135, 123, 255),
            );
            const equipped = !!this.runtime.homeSunflowerAccessories[entry.key];
            label.string = equipped ? '\u6458\u4e0b' : entry.unlocked ? '\u6234\u4e0a' : `${entry.unlockLevel}\u5173\u89e3\u9501`;
        });
    }

    private renderDecorations(): void {
        if (!this.isComponentAlive() || !this.runtime) {
            return;
        }

        this.hideAllFlowerSprites();
        this.hideCodexThemeCardSprites();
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
            const systemSize = 28 * unit;
            const systemX = -size.width / 2 + 2 * unit;
            const systemY = size.height / 2 - 8 * unit - systemSize;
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
            this.runtime.currentPage === 'themeDraw' ||
            this.runtime.currentPage === 'leaderboard'
        ) {
            const headerScale =
                this.runtime.currentPage === 'showcase'
                    ? Math.min(size.width / 373, size.height / 58)
                    : this.runtime.currentPage === 'codex'
                      ? Math.min(size.width / 357, size.height / 76)
                    : this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard'
                      ? Math.min(size.width / 357, size.height / 56)
                    : this.runtime.currentPage === 'garden'
                      ? Math.min(size.width / 357, size.height / 82)
                      : Math.min(size.width / 648, size.height / 96);
            const leftKey: HeaderActionKey = this.runtime.currentPage === 'garden' || this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'leaderboard' ? 'home' : 'back';
            const isCodexHeader = this.runtime.currentPage === 'codex';
            const leftRect = {
                x: isCodexHeader ? 12 * headerScale : this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard' ? 0 : 6 * headerScale,
                y: isCodexHeader ? 40 * headerScale : this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard' ? 0 : 18 * headerScale,
                width: isCodexHeader ? 80 * headerScale : this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard' ? 46 * headerScale : 56 * headerScale,
                height: isCodexHeader ? 30 * headerScale : this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard' ? 46 * headerScale : 56 * headerScale,
            };
            const gardenRect = {
                x: leftRect.x + leftRect.width + 8 * headerScale,
                y: 40 * headerScale,
                width: 86 * headerScale,
                height: 30 * headerScale,
            };
            const systemRect = {
                x: size.width - 124 * headerScale,
                y: this.runtime.currentPage === 'codex' ? 40 * headerScale : this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard' ? 6 * headerScale : 18 * headerScale,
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
            if (this.runtime.currentPage === 'garden') {
                const navButtonHeight = 30 * headerScale;
                const toolY = 46 * headerScale;
                const homeButtonWidth = 34 * headerScale;
                const homeRect = {
                    x: 0,
                    y: toolY - 2 * headerScale,
                    width: homeButtonWidth,
                    height: homeButtonWidth,
                };
                this.drawHeaderCircleButton(graphics, -size.width / 2 + homeRect.x, size.height / 2 - homeRect.y - homeRect.height, homeRect.width, 'home', headerScale);
                const toolGap = 8 * headerScale;
                const toolWidth = 64 * headerScale;
                const toolRightInset = 48 * headerScale;
                const codexRect = {
                    x: size.width - toolRightInset - toolWidth * 2 - toolGap,
                    y: toolY,
                    width: toolWidth,
                    height: navButtonHeight,
                };
                const replayRect = {
                    x: size.width - toolRightInset - toolWidth,
                    y: toolY,
                    width: toolWidth,
                    height: navButtonHeight,
                };
                [codexRect, replayRect].forEach((rect, index) => {
                    this.drawSecondaryActionButton(
                        graphics,
                        -size.width / 2 + rect.x,
                        size.height / 2 - rect.y - rect.height,
                        rect.width,
                        rect.height,
                        14 * headerScale,
                        new Color(255, 250, 243, 248),
                        index === 0 ? new Color(232, 203, 150, 228) : new Color(226, 206, 176, 228),
                        true,
                    );
                });
                this.headerActionRects = [
                    { key: 'home', rect: homeRect },
                    { key: 'codex', rect: codexRect },
                    { key: 'replay', rect: replayRect },
                ];
                return;
            }
            const isCollectionHeader = this.runtime.currentPage === 'codex' || this.runtime.currentPage === 'themeDraw' || this.runtime.currentPage === 'leaderboard';
            const pillWidth = isCollectionHeader ? (isCodexHeader ? 128 * headerScale : 116 * headerScale) : this.runtime.currentPage === 'inventory' ? 92 * headerScale : 0;
            if (pillWidth > 0) {
                this.fillRoundRect(
                    graphics,
                    -pillWidth / 2,
                    size.height / 2 - (isCodexHeader ? 31 : isCollectionHeader ? 30 : 52) * headerScale,
                    pillWidth,
                    22 * headerScale,
                    11 * headerScale,
                    isCollectionHeader ? HOME_UI.blushChip : new Color(242, 236, 226, 228),
                    new Color(223, 212, 194, 188),
                );
            }
            if (isCodexHeader) {
                [leftRect, gardenRect].forEach((rect, index) => {
                    if (index === 0) {
                        this.drawHeaderCircleButton(
                            graphics,
                            -size.width / 2 + rect.x,
                            size.height / 2 - rect.y - rect.height,
                            rect.height,
                            'home',
                            headerScale,
                        );
                    } else {
                        this.drawSecondaryActionButton(
                            graphics,
                            -size.width / 2 + rect.x,
                            size.height / 2 - rect.y - rect.height,
                            rect.width,
                            rect.height,
                            15 * headerScale,
                            new Color(255, 246, 232, 255),
                            new Color(226, 186, 116, 228),
                            true,
                        );
                    }
                });
                this.headerActionRects = [
                    { key: leftKey, rect: leftRect },
                    { key: 'garden' as HeaderActionKey, rect: gardenRect },
                ];
                return;
            } else {
                if (leftKey === 'home') {
                    this.drawHeaderCircleButton(
                        graphics,
                        -size.width / 2 + leftRect.x,
                        size.height / 2 - leftRect.y - leftRect.height,
                        Math.min(leftRect.width, leftRect.height),
                        'home',
                        headerScale,
                    );
                } else {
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
                }
            }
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
            if (!isCodexHeader && leftKey !== 'home') {
                this.drawHeaderCircleGlyph(
                    graphics,
                    leftKey,
                    -size.width / 2 + leftRect.x + leftRect.width / 2,
                    size.height / 2 - leftRect.y - leftRect.height / 2,
                    headerScale,
                );
            }

            this.headerActionRects = [
                { key: leftKey, rect: leftRect },
                ...(isCodexHeader ? [{ key: 'garden' as HeaderActionKey, rect: gardenRect }] : []),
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
            const pillHeight = 26 * unit;
            const staminaWidth = 84 * unit;
            const pillWidth = (size.width - sideInset * 2 - gap * 3 - staminaWidth) / 3;
            const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
            let cursor = -size.width / 2 + sideInset;
            const pillsCenterY = size.height / 2 - 16 * unit - pillHeight / 2;
            const shortcutWidth = 116 * unit;
            const shortcutHeight = 36 * unit;
            const shortcutTop = 58 * unit;
            const shortcutGap = 18 * unit;
            const shortcutStartX = -(shortcutWidth * 2 + shortcutGap) / 2;
            const shortcutY = size.height / 2 - shortcutTop - shortcutHeight;
            const statKeys: HomeStatActionKey[] = ['stamina', 'coins', 'sunshine', 'life'];

            this.homeStatActionRects = [];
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
                this.homeStatActionRects.push({
                    key: statKeys[index],
                    rect: {
                        x: cursor + size.width / 2,
                        y: 16 * unit,
                        width,
                        height: pillHeight,
                    },
                });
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

        if (this.runtime.currentPage === 'garden') {
            const unit = Math.min(size.width / 190, size.height / 28);
            const gap = 8 * unit;
            const pillHeight = 24 * unit;
            const pillWidth = (size.width - gap) / 2;
            const statKeys: HomeStatActionKey[] = ['stamina', 'coins'];
            const fills = [new Color(255, 249, 225, 238), new Color(255, 246, 221, 238)];
            const strokes = [new Color(233, 204, 132, 226), new Color(232, 195, 112, 226)];
            this.homeStatActionRects = [];
            this.homeResourceActionRects = [];
            let cursor = -size.width / 2;
            statKeys.forEach((key, index) => {
                this.fillRoundRect(
                    graphics,
                    cursor,
                    -pillHeight / 2,
                    pillWidth,
                    pillHeight,
                    pillHeight / 2,
                    fills[index],
                    strokes[index],
                );
                this.drawHomeStatIcon(graphics, index, cursor + 14 * unit, 0, unit * 0.92);
                this.homeStatActionRects.push({
                    key,
                    rect: {
                        x: cursor + size.width / 2,
                        y: (size.height - pillHeight) / 2,
                        width: pillWidth,
                        height: pillHeight,
                    },
                });
                cursor += pillWidth + gap;
            });
            return;
        }

        if (this.runtime.currentPage === 'challenge') {
            const unit = Math.min(size.width / 236, size.height / 28);
            const gap = 8 * unit;
            const pillHeight = 26 * unit;
            const pillWidth = Math.min(112 * unit, (size.width - gap) / 2);
            const startX = -pillWidth - gap / 2;
            const statKeys: HomeStatActionKey[] = ['stamina', 'coins'];
            const fills = [new Color(255, 249, 225, 238), new Color(255, 246, 221, 238)];
            const strokes = [new Color(233, 204, 132, 226), new Color(232, 195, 112, 226)];
            this.homeStatActionRects = [];
            this.homeResourceActionRects = [];
            statKeys.forEach((key, index) => {
                const x = startX + index * (pillWidth + gap);
                this.fillRoundRect(graphics, x, -pillHeight / 2, pillWidth, pillHeight, pillHeight / 2, fills[index], strokes[index]);
                this.drawHomeStatIcon(graphics, index, x + 15 * unit, 0, unit * 0.96);
                this.homeStatActionRects.push({
                    key,
                    rect: {
                        x: x + size.width / 2,
                        y: (size.height - pillHeight) / 2,
                        width: pillWidth,
                        height: pillHeight,
                    },
                });
            });
            return;
        }

        this.homeStatActionRects = [];
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30, COLORS.card, COLORS.border);

        const gap = 10;
        const pillHeight = size.height - 20;
        const staminaWidth = (size.width - 44 - gap * 3) * 0.29;
        const pillWidth = (size.width - 44 - staminaWidth - gap * 3) / 3;
        const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
        const fills = [COLORS.warning, HOME_UI.blushChip, HOME_UI.warmChip, HOME_UI.mintChip];
        const statKeys: HomeStatActionKey[] = ['stamina', 'coins', 'sunshine', 'life'];
        let cursor = -size.width / 2 + 22;

        widths.forEach((width, index) => {
            this.fillRoundRect(graphics, cursor, -pillHeight / 2, width, pillHeight, pillHeight / 2, fills[index], COLORS.border);
            const centerX = cursor + 18;
            const centerY = 0;
            this.drawStatIcon(graphics, index, centerX, centerY);
            this.homeStatActionRects.push({
                key: statKeys[index],
                rect: {
                    x: cursor + size.width / 2,
                    y: 10,
                    width,
                    height: pillHeight,
                },
            });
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
        this.homeSunflowerAccessoryRects = [];
        this.codexGardenHeroActionRects = [];
        this.themeDrawActionRects = [];
        this.showcaseActionRects = [];
        this.gardenArtworkSlotRects = [];
        this.gardenHeroArtworkRect = null;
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
            this.hideGardenHeroArtwork();
            this.drawHomeSunflowerHero(graphics, size);
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.node.active = false;
            return;
        }

        if (this.runtime.currentPage === 'garden') {
            const layout = this.getGardenHeroPrototypeLayout(size);
            const { frameRect, bottleX, bottleY, bottleWidth, bottleHeight } = layout;
            const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
            chip.string = '';
            chip.node.active = false;
            if (this.gardenNameLabel) {
                this.gardenNameLabel.string = '';
                this.gardenNameLabel.node.active = false;
            }
            this.gardenHeroArtworkRect = {
                x: layout.artRect.x + size.width / 2,
                y: size.height / 2 - layout.artRect.y - layout.artRect.height,
                width: layout.artRect.width,
                height: layout.artRect.height,
            };
            this.fillRoundRect(
                graphics,
                frameRect.x,
                frameRect.y,
                frameRect.width,
                frameRect.height,
                32,
                COLORS.card,
                COLORS.border,
            );
            this.gardenHeroActionRects = [];
            this.gardenHeroActionLabelRects = [];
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
            return;
        }

        if (this.runtime.currentPage === 'challenge') {
            const unit = Math.min(size.width / 357, size.height / 420);
            const unlocked = this.runtime.challenge.unlocked;
            const mainFill = unlocked ? new Color(255, 248, 234, 255) : new Color(246, 241, 233, 255);
            const mainStroke = unlocked ? new Color(234, 208, 152, 228) : new Color(228, 221, 210, 220);
            const panelInset = 18 * unit;
            const stageRect = {
                x: panelInset,
                y: 68 * unit,
                width: size.width - panelInset * 2,
                height: Math.max(190 * unit, size.height - 148 * unit),
            };
            const progressRatio = this.clamp01(this.runtime.challenge.totalStars > 0 ? this.runtime.challenge.stars / this.runtime.challenge.totalStars : 0);
            this.hideGardenHeroArtwork();
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30 * unit, mainFill, mainStroke);
            this.fillLayoutRect(graphics, size.width, size.height, { x: 18 * unit, y: 18 * unit, width: 78 * unit, height: 22 * unit }, 11 * unit, unlocked ? new Color(255, 240, 206, 255) : new Color(238, 233, 224, 255), unlocked ? new Color(236, 205, 135, 228) : new Color(220, 211, 198, 220));
            this.fillLayoutRect(graphics, size.width, size.height, { x: size.width - 112 * unit, y: 16 * unit, width: 94 * unit, height: 28 * unit }, 14 * unit, new Color(255, 252, 246, 224), new Color(234, 223, 205, 214));
            this.fillLayoutRect(graphics, size.width, size.height, stageRect, 26 * unit, unlocked ? new Color(255, 243, 214, 255) : new Color(239, 235, 227, 255), unlocked ? new Color(235, 203, 132, 228) : new Color(222, 213, 200, 220));
            graphics.fillColor = new Color(214, 183, 126, unlocked ? 42 : 24);
            graphics.ellipse(0, -size.height / 2 + 112 * unit, 104 * unit, 24 * unit);
            graphics.fill();
            drawSunflowerFaceArt(graphics, 0, -6 * unit, Math.min(168 * unit, stageRect.height * 0.58), unlocked, unlocked ? 0.62 : 0.36);
            drawSunflowerFaceArt(graphics, -78 * unit, -44 * unit, Math.min(82 * unit, stageRect.height * 0.28), true, unlocked ? 0.52 : 0.25);
            drawSunflowerFaceArt(graphics, 84 * unit, -54 * unit, Math.min(72 * unit, stageRect.height * 0.25), true, unlocked ? 0.44 : 0.2);
            this.drawStarCluster(
                graphics,
                0,
                size.height / 2 - 104 * unit,
                Math.max(0, Math.min(3, Math.round(this.runtime.challenge.stars / Math.max(1, this.runtime.challenge.totalStars / 3)))),
                unit * 1.12,
            );
            this.fillLayoutRect(graphics, size.width, size.height, { x: 28 * unit, y: size.height - 42 * unit, width: size.width - 56 * unit, height: 9 * unit }, 4.5 * unit, new Color(235, 225, 205, 255), new Color(0, 0, 0, 0));
            graphics.fillColor = COLORS.success;
            graphics.roundRect(-size.width / 2 + 28 * unit, -size.height / 2 + 33 * unit, Math.max(18 * unit, (size.width - 56 * unit) * progressRatio), 9 * unit, 4.5 * unit);
            graphics.fill();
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
            this.hideGardenHeroArtwork();
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 26 * unit, COLORS.card, COLORS.border);
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, size.height / 2 - 14 * unit - 18 * unit, 52 * unit, 18 * unit, 9 * unit, COLORS.warning, new Color(236, 205, 135, 228));
            this.fillRoundRect(graphics, -size.width / 2 + 16 * unit, -size.height / 2 + 12 * unit, 106 * unit, 18 * unit, 9 * unit, new Color(255, 230, 222, 255), new Color(229, 180, 162, 220));
            this.fillRoundRect(graphics, -size.width / 2 + 130 * unit, -size.height / 2 + 12 * unit, 116 * unit, 18 * unit, 9 * unit, new Color(255, 240, 201, 255), new Color(236, 205, 135, 228));
            this.fillRoundRect(
                graphics,
                size.width / 2 - 76 * unit,
                size.height / 2 - 76 * unit,
                42 * unit,
                42 * unit,
                18 * unit,
                new Color(255, 249, 237, 255),
                new Color(234, 219, 198, 210),
            );
            this.drawGardenThemePreview(
                graphics,
                this.runtime.gardenPage.themeId,
                size.width / 2 - 69 * unit,
                size.height / 2 - 69 * unit,
                28 * unit,
                28 * unit,
                12 * unit,
                true,
                0,
                0,
                this.getGardenThemePreviewCardId(this.runtime.gardenPage.themeId) ?? undefined,
            );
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
        const pageFill = COLORS.cardSoft;
        this.fillRoundRect(graphics, -size.width / 2 + 20, -size.height / 2 + 110, size.width - 40, 146, 28, pageFill, COLORS.border);
        const chipLabel = '\u4e3b\u9875';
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
        if (!mode) {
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
                  ? (() => {
                        const artRect = this.getCodexGardenHeroCardLayout(size).artRect;
                        return {
                            x: artRect.x - size.width / 2,
                            y: size.height / 2 - artRect.y - artRect.height,
                            width: artRect.width,
                            height: artRect.height,
                        };
                    })()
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
        if (this.runtime.currentPage === 'garden' && !this.runtime.gardenPage.hasActiveThemeCard) {
            this.hideGardenHeroArtwork();
            this.drawCodexActivationEmptySlot(
                graphics,
                sceneRect.x + sceneRect.width * 0.24,
                sceneRect.y + sceneRect.height * 0.17,
                sceneRect.width * 0.52,
                sceneRect.height * 0.62,
                Math.min(sceneRect.width / 120, sceneRect.height / 168),
                'empty',
            );
            return true;
        }
        const isRegisteredTheme = this.isDawnYardTheme(this.runtime.gardenPage.themeId);
        if (isRegisteredTheme) {
            this.ensureDawnYardFramesLoaded(this.runtime.gardenPage.themeId);
        }
        const uploadedArtworkCardId = isCodexGardenPage
            ? this.getCodexSelectedUploadedThemeCardId(this.runtime.gardenPage.themeId)
            : this.getGardenThemePreviewCardId(this.runtime.gardenPage.themeId);
        if (uploadedArtworkCardId) {
            this.ensureCodexThemeCardFrameLoaded(uploadedArtworkCardId);
        }
        if (uploadedArtworkCardId && !isRegisteredTheme) {
            this.syncGenericGardenThemeCardArtwork(sceneRect, uploadedArtworkCardId, this.resolveGardenRevealProgress(mode));
            if (!this.getGardenUploadedThemeCardFrame(uploadedArtworkCardId)) {
                this.drawGenericGardenCardPlaceholder(graphics, sceneRect);
            }
            return true;
        }
        if (isRegisteredTheme && !this.getGardenThemeRenderCache(this.runtime.gardenPage.themeId).framesReady && !uploadedArtworkCardId) {
            this.hideGardenHeroArtwork();
            return false;
        }
        if (!isRegisteredTheme) {
            this.hideGardenHeroArtwork();
            this.drawGenericGardenCardPlaceholder(graphics, sceneRect);
            return true;
        }

        if (this.runtime.currentPage === 'showcase' || this.runtime.currentPage === 'inventory') {
            this.syncDawnYardShowcaseArtwork(sceneRect, this.resolveGardenRevealProgress(mode), this.runtime.gardenPage.slotSummaries);
            return true;
        }

        if (isCodexGardenPage) {
            this.syncDawnYardCodexArtwork(sceneRect);
            return true;
        }

        this.syncDawnYardArtwork(sceneRect, this.resolveGardenRevealProgress(mode), this.runtime.gardenPage.slotSummaries);
        return true;
    }

    private syncDawnYardCodexArtwork(rect: RectLayout): void {
        const roots = this.ensureGardenHeroArtworkRoots();
        if (!roots) {
            return;
        }

        this.setNodeRect(roots.root, rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height);
        this.setNodeRect(roots.content, 0, 0, rect.width, rect.height);
        this.setNodeRect(roots.overlay, 0, 0, rect.width, rect.height);
        roots.root.active = true;
        roots.content.active = true;
        roots.overlay.active = false;

        const themeId = this.runtime?.gardenPage.themeId ?? null;
        const uploadedCardId = this.getCodexSelectedUploadedThemeCardId(themeId);
        if (!this.canRenderGardenThemeArtwork(themeId, uploadedCardId)) {
            return;
        }
        this.hideAllGardenThemeArtworkSprites();
        if (uploadedCardId && this.syncGardenUploadedThemeCardArtworkSprite(uploadedCardId, rect, 255)) {
            return;
        }
        this.applyDawnYardCoverAlignedLayerStyle('houseComplete', rect, 1, false);
    }

    private getHomeSunflowerAccessoryEntries(): Array<{
        key: HomeSunflowerAccessoryKey;
        title: string;
        unlockLevel: number;
        unlocked: boolean;
    }> {
        const progressLevel = Math.max(this.runtime?.currentLevelNumber ?? 0, this.runtime?.unlockedLevelCount ?? 0);
        return HOME_SUNFLOWER_ACCESSORIES.map((entry) => ({
            ...entry,
            unlocked: progressLevel >= entry.unlockLevel,
        }));
    }

    private getHomeSunflowerHeroLayout(size: { width: number; height: number }): {
        unit: number;
        flowerCenterX: number;
        flowerCenterY: number;
        flowerSize: number;
        accessoryCards: Array<{
            key: HomeSunflowerAccessoryKey;
            rect: RectLayout;
            labelRect: RectLayout;
            iconCenterX: number;
            iconCenterY: number;
            iconSize: number;
        }>;
    } {
        const unit = size.width / 309;
        const flowerCenterX = 0;
        const flowerCenterY = -4 * unit;
        const flowerSize = Math.min(size.width * 0.58, size.height * 0.6);
        const chipWidth = 72 * unit;
        const chipHeight = 72 * unit;
        const chipCenterY = flowerCenterY + 6 * unit;
        const chipCenterXs = [-118 * unit, 118 * unit];
        const accessoryCards = HOME_SUNFLOWER_ACCESSORIES.map((entry, index) => ({
            key: entry.key,
            rect: {
                x: chipCenterXs[index] - chipWidth / 2,
                y: chipCenterY - chipHeight / 2,
                width: chipWidth,
                height: chipHeight,
            },
            labelRect: {
                x: chipCenterXs[index] - chipWidth / 2 + size.width / 2 + chipWidth * 0.09,
                y: size.height / 2 - (chipCenterY + chipHeight / 2) + chipHeight * 0.69,
                width: chipWidth * 0.82,
                height: chipHeight * 0.23,
            },
            iconCenterX: chipCenterXs[index],
            iconCenterY: chipCenterY + chipHeight * 0.04,
            iconSize: chipWidth * 0.58,
        }));
        return {
            unit,
            flowerCenterX,
            flowerCenterY,
            flowerSize,
            accessoryCards,
        };
    }

    private drawHomeSunflowerHero(graphics: Graphics, size: { width: number; height: number }): void {
        const layout = this.getHomeSunflowerHeroLayout(size);
        const entries = this.getHomeSunflowerAccessoryEntries();
        const haloColor = new Color(255, 232, 165, 112);
        const blushColor = new Color(255, 227, 205, 104);
        this.drawGardenGlow(
            graphics,
            layout.flowerCenterX,
            layout.flowerCenterY + layout.flowerSize * 0.08,
            layout.flowerSize * 0.72,
            layout.flowerSize * 0.54,
            haloColor,
            0.7,
        );
        this.drawGardenGlow(
            graphics,
            layout.flowerCenterX,
            layout.flowerCenterY - layout.flowerSize * 0.12,
            layout.flowerSize * 0.46,
            layout.flowerSize * 0.28,
            blushColor,
            0.6,
        );
        drawSunflowerArt(
            graphics,
            layout.flowerCenterX,
            layout.flowerCenterY - layout.flowerSize * 0.01,
            layout.flowerSize,
            true,
            0.22,
            0.92,
            0.48,
            0.42,
        );
        this.drawHomeSunflowerEquippedAccessories(graphics, layout);
        entries.forEach((entry, index) => {
            const card = layout.accessoryCards[index];
            this.drawHomeSunflowerAccessoryChip(graphics, entry, card.rect, card.iconCenterX, card.iconCenterY, card.iconSize);
            this.homeSunflowerAccessoryRects.push({
                key: entry.key,
                unlocked: entry.unlocked,
                rect: {
                    x: card.rect.x + size.width / 2,
                    y: size.height / 2 - card.rect.y - card.rect.height,
                    width: card.rect.width,
                    height: card.rect.height,
                },
            });
        });
    }

    private getHomeSunflowerHeadAnchor(
        layout: ReturnType<HomeSceneRoot['getHomeSunflowerHeroLayout']>,
    ): { centerX: number; centerY: number; radius: number } {
        const motionSpeed = 0.48;
        const motionAmount = 0.42;
        const now = Date.now() * motionSpeed;
        const cellSize = layout.flowerSize;
        const phase = 0.22;
        const bloomT = 0.92;
        const drawCenterX = layout.flowerCenterX;
        const drawCenterY = layout.flowerCenterY - cellSize * 0.01;
        const idleSway = Math.sin(now / 780 + phase) * cellSize * 0.02 * motionAmount;
        const idleLift = Math.sin(now / 620 + phase * 0.7) * cellSize * 0.018 * motionAmount;
        const petalBreath = Math.sin(now / 360 + phase * 1.1) * motionAmount;
        const bloomPop = Math.sin(Math.min(1, bloomT) * Math.PI);
        const anchoredFlowerSize = cellSize * 0.81;
        const flowerScale = 1.04 + bloomPop * 0.12 + petalBreath * 0.035;
        const flowerSize = anchoredFlowerSize * flowerScale;
        const rootY = drawCenterY - anchoredFlowerSize * 0.38;
        const stemHeight = anchoredFlowerSize * 0.48;
        return {
            centerX: drawCenterX + idleSway,
            centerY: rootY + stemHeight + idleLift + bloomPop * flowerSize * 0.06,
            radius: flowerSize * 0.182,
        };
    }

    private drawHomeSunflowerEquippedAccessories(
        graphics: Graphics,
        layout: ReturnType<HomeSceneRoot['getHomeSunflowerHeroLayout']>,
    ): void {
        if (!this.runtime) {
            return;
        }
        const equipped = this.runtime.homeSunflowerAccessories;
        const headAnchor = this.getHomeSunflowerHeadAnchor(layout);
        const faceCenterX = headAnchor.centerX;
        const faceCenterY = headAnchor.centerY;
        const faceRadius = headAnchor.radius;
        if (equipped.hat) {
            this.drawHomeSunflowerHatIcon(
                graphics,
                faceCenterX,
                faceCenterY + faceRadius * 1.02,
                layout.flowerSize * 0.34,
                new Color(137, 94, 56, 255),
                true,
            );
        }
        if (equipped.glasses) {
            this.drawHomeSunflowerGlassesIcon(
                graphics,
                faceCenterX,
                faceCenterY + faceRadius * 0.28,
                layout.flowerSize * 0.42,
                new Color(126, 84, 45, 255),
                true,
            );
        }
    }

    private drawHomeSunflowerAccessoryChip(
        graphics: Graphics,
        entry: {
            key: HomeSunflowerAccessoryKey;
            title: string;
            unlockLevel: number;
            unlocked: boolean;
        },
        rect: RectLayout,
        iconCenterX: number,
        iconCenterY: number,
        iconSize: number,
    ): void {
        const fill = entry.unlocked ? new Color(255, 250, 240, 255) : new Color(245, 240, 233, 255);
        const stroke = entry.unlocked ? new Color(234, 201, 142, 228) : new Color(224, 214, 201, 224);
        const iconColor = entry.unlocked ? new Color(171, 121, 58, 255) : new Color(176, 164, 149, 255);
        this.fillRoundRect(graphics, rect.x, rect.y, rect.width, rect.height, rect.width * 0.28, fill, stroke);
        if (entry.unlocked) {
            this.drawGardenGlow(
                graphics,
                rect.x + rect.width * 0.5,
                rect.y + rect.height * 0.5,
                rect.width * 0.28,
                rect.height * 0.18,
                new Color(255, 224, 148, 72),
                0.54,
            );
        }
        if (entry.key === 'glasses') {
            this.drawHomeSunflowerGlassesIcon(graphics, iconCenterX, iconCenterY, iconSize, iconColor, entry.unlocked);
        } else {
            this.drawHomeSunflowerHatIcon(graphics, iconCenterX, iconCenterY, iconSize, iconColor, entry.unlocked);
        }
        const equipped = !!this.runtime?.homeSunflowerAccessories?.[entry.key];
        const buttonFill = equipped
            ? new Color(255, 232, 166, 238)
            : entry.unlocked
              ? new Color(255, 239, 194, 238)
              : new Color(238, 234, 225, 238);
        this.fillRoundRect(
            graphics,
            rect.x + rect.width * 0.09,
            rect.y + rect.height * 0.08,
            rect.width * 0.82,
            rect.height * 0.23,
            rect.height * 0.115,
            buttonFill,
            new Color(0, 0, 0, 0),
        );
        const badgeRadius = rect.width * 0.09;
        graphics.fillColor = equipped ? new Color(126, 199, 102, 255) : entry.unlocked ? new Color(255, 214, 110, 255) : new Color(232, 226, 216, 255);
        graphics.circle(rect.x + rect.width * 0.82, rect.y + rect.height * 0.78, badgeRadius);
        graphics.fill();
    }

    private drawHomeSunflowerGlassesIcon(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        color: Color,
        unlocked: boolean,
    ): void {
        const lensWidth = size * 0.43;
        const lensHeight = size * 0.34;
        const gap = size * 0.018;
        const radius = lensHeight * 0.38;
        const lineWidth = Math.max(2.4, size * 0.085);
        const frameColor = unlocked ? new Color(31, 27, 24, 255) : color;
        const leftX = centerX - gap / 2 - lensWidth;
        const rightX = centerX + gap / 2;
        const lensY = centerY - lensHeight / 2;

        graphics.lineWidth = lineWidth;
        graphics.strokeColor = frameColor;
        graphics.roundRect(leftX, lensY, lensWidth, lensHeight, radius);
        graphics.stroke();
        graphics.roundRect(rightX, lensY, lensWidth, lensHeight, radius);
        graphics.stroke();

        graphics.lineWidth = Math.max(1.6, size * 0.06);
        graphics.moveTo(centerX - gap * 0.55, centerY - lensHeight * 0.05);
        graphics.quadraticCurveTo(centerX, centerY + lensHeight * 0.1, centerX + gap * 0.55, centerY - lensHeight * 0.05);
        graphics.stroke();
        graphics.moveTo(leftX, centerY + lensHeight * 0.02);
        graphics.lineTo(leftX - size * 0.13, centerY + lensHeight * 0.08);
        graphics.moveTo(rightX + lensWidth, centerY + lensHeight * 0.02);
        graphics.lineTo(rightX + lensWidth + size * 0.13, centerY + lensHeight * 0.08);
        graphics.stroke();
    }

    private drawHomeSunflowerHatIcon(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        color: Color,
        unlocked: boolean,
    ): void {
        const brimWidth = size * 0.8;
        const brimHeight = size * 0.14;
        const crownWidth = size * 0.48;
        const crownHeight = size * 0.28;
        const fill = unlocked ? new Color(255, 236, 206, 255) : new Color(239, 234, 228, 255);
        const ribbon = unlocked ? new Color(214, 142, 80, 255) : new Color(188, 177, 163, 255);
        graphics.fillColor = fill;
        graphics.ellipse(centerX, centerY - size * 0.16, brimWidth * 0.5, brimHeight * 0.5);
        graphics.fill();
        graphics.fillColor = fill;
        graphics.roundRect(centerX - crownWidth / 2, centerY - size * 0.16, crownWidth, crownHeight, crownHeight * 0.4);
        graphics.fill();
        graphics.lineWidth = Math.max(1.3, size * 0.045);
        graphics.strokeColor = color;
        graphics.ellipse(centerX, centerY - size * 0.16, brimWidth * 0.5, brimHeight * 0.5);
        graphics.stroke();
        graphics.roundRect(centerX - crownWidth / 2, centerY - size * 0.16, crownWidth, crownHeight, crownHeight * 0.4);
        graphics.stroke();
        graphics.fillColor = ribbon;
        graphics.roundRect(centerX - crownWidth * 0.42, centerY - size * 0.05, crownWidth * 0.84, crownHeight * 0.14, crownHeight * 0.08);
        graphics.fill();
    }

    private drawGardenPrototypeElementStrip(
        graphics: Graphics,
        layout: ReturnType<HomeSceneRoot['getGardenHeroPrototypeLayout']>,
    ): void {
        if (!this.runtime) {
            return;
        }

        this.hideGardenElementThumbnails();
        const { unit, artRect, progressRowY, progressRowHeight, progressBarWidth } = layout;
        const stripX = artRect.x;
        const stripY = progressRowY;
        const stripWidth = progressBarWidth;
        const stripHeight = progressRowHeight;
        const entries = this.getGardenPrototypeBatchEntries();
        const total = Math.max(1, entries.length);
        const gap = Math.max(2 * unit, 3 * unit);
        const chipWidth = Math.min(14 * unit, (stripWidth - gap * (total - 1)) / total);
        const chipHeight = Math.min(24 * unit, stripHeight - 10 * unit);
        const rowWidth = chipWidth * total + gap * (total - 1);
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
                    ? new Color(255, 248, 228, 255)
                    : state === 'next'
                      ? new Color(255, 252, 240, 255)
                      : new Color(248, 244, 238, 255);
            const stroke =
                state === 'done'
                    ? new Color(223, 188, 84, 224)
                    : state === 'next'
                      ? new Color(223, 188, 84, 206)
                      : new Color(228, 220, 209, 220);
            const chipX = startX + index * (chipWidth + gap);
            const chipY = stripY + (stripHeight - chipHeight) / 2;
            const radius = Math.max(6 * unit, chipWidth * 0.42);
            this.fillRoundRect(graphics, chipX, chipY, chipWidth, chipHeight, radius, fill, stroke);
            this.drawGardenPrototypeBatchChip(graphics, chipX, chipY, chipWidth, chipHeight, entry, state);
            if (state === 'next') {
                graphics.lineWidth = Math.max(1, unit * 0.9);
                graphics.strokeColor = new Color(255, 229, 159, 186 + Math.round(this.getGardenPulse(12, 24)));
                graphics.roundRect(chipX + 1, chipY + 1, Math.max(2, chipWidth - 2), Math.max(2, chipHeight - 2), Math.max(3, radius - 1));
                graphics.stroke();
            }
        }
    }

    private getGardenPrototypeBatchEntries(): Array<{
        pieces: readonly GardenPuzzlePieceDefinition[];
        lit: boolean;
        next: boolean;
    }> {
        if (!this.runtime) {
            return [];
        }

        const total = Math.max(1, this.runtime.gardenPage.totalNodeCount);
        const litCount = Math.max(0, Math.min(total, this.runtime.gardenPage.litNodeCount));
        const nextIndex = litCount < total ? litCount : -1;
        const pieces = this.getGardenPuzzlePieces('garden');
        return Array.from({ length: total }, (_, index) => {
            const range = this.getGardenPuzzleBatchPieceRange(index, pieces.length, total);
            return {
                pieces: pieces.slice(range.start, range.end),
                lit: index < litCount,
                next: index === nextIndex,
            };
        });
    }

    private drawGardenPrototypeBatchChip(
        graphics: Graphics,
        chipX: number,
        chipY: number,
        chipWidth: number,
        chipHeight: number,
        entry: { pieces: readonly GardenPuzzlePieceDefinition[]; lit: boolean; next: boolean },
        state: 'done' | 'next' | 'locked',
    ): void {
        const innerInsetX = Math.max(2, chipWidth * 0.18);
        const innerInsetY = Math.max(2, chipHeight * 0.12);
        const cellGap = Math.max(1, chipHeight * 0.06);
        const cellHeight = Math.max(2, (chipHeight - innerInsetY * 2 - cellGap * 2) / 3);
        const cellRadius = Math.max(1.5, cellHeight * 0.36);

        entry.pieces.forEach((piece, pieceIndex) => {
            const baseFill = this.getGardenPuzzleStaticPieceColor(piece);
            const baseStroke = this.getGardenPuzzleStaticPieceStrokeColor(piece);
            const fill =
                state === 'locked'
                    ? new Color(
                          Math.round(this.lerp(baseFill.r, 244, 0.72)),
                          Math.round(this.lerp(baseFill.g, 240, 0.74)),
                          Math.round(this.lerp(baseFill.b, 235, 0.7)),
                          255,
                      )
                    : state === 'next'
                      ? new Color(
                            Math.round(this.lerp(baseFill.r, 248, 0.22)),
                            Math.round(this.lerp(baseFill.g, 244, 0.2)),
                            Math.round(this.lerp(baseFill.b, 238, 0.18)),
                            255,
                        )
                      : baseFill;
            const stroke =
                state === 'locked'
                    ? new Color(
                          Math.round(this.lerp(baseStroke.r, 226, 0.54)),
                          Math.round(this.lerp(baseStroke.g, 220, 0.56)),
                          Math.round(this.lerp(baseStroke.b, 212, 0.52)),
                          255,
                      )
                    : baseStroke;
            const y = chipY + innerInsetY + pieceIndex * (cellHeight + cellGap);
            this.fillRoundRect(
                graphics,
                chipX + innerInsetX,
                y,
                Math.max(2, chipWidth - innerInsetX * 2),
                cellHeight,
                cellRadius,
                fill,
                stroke,
            );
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

    private canRenderGardenThemeArtwork(themeId: string | null | undefined, previewCardId: string | null): boolean {
        const renderCache = this.getGardenThemeRenderCache(themeId);
        if (renderCache.framesReady) {
            return true;
        }
        if (previewCardId && this.getGardenUploadedThemeCardFrame(previewCardId)) {
            return true;
        }
        return false;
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
        const layerRevealProgress = this.mapGardenRevealProgressToShowcaseProgress(gardenPage, revealProgress);
        const showCompleteArtwork =
            (this.runtime?.currentPage === 'garden' || this.runtime?.currentPage === 'home') &&
            !!gardenPage &&
            gardenPage.totalNodeCount > 0 &&
            gardenPage.litNodeCount >= gardenPage.totalNodeCount;
        const latestNodeIndex =
            layerRevealProgress > 0
                ? Math.max(0, Math.min(themeBundle.manifest.showcaseElementOrder.length - 1, Math.ceil(layerRevealProgress) - 1))
                : -1;
        const previewCardId = this.getGardenThemePreviewCardId(gardenPage.themeId);
        if (!this.canRenderGardenThemeArtwork(gardenPage.themeId, previewCardId)) {
            return;
        }
        this.hideAllGardenThemeArtworkSprites();
        if (showCompleteArtwork) {
            const uploadedCardId = previewCardId;
            if (!uploadedCardId || !this.syncGardenUploadedThemeCardArtworkSprite(uploadedCardId, artworkRect, 255)) {
                this.applyDawnYardCoverAlignedLayerStyle('houseComplete', artworkRect, 1, false);
            }
            this.drawDawnYardArtworkOverlay(artworkRect, revealProgress, slotSummaries, -1, true);
            return;
        }

        if (this.shouldUseGardenPuzzlePrototype()) {
            if (!previewCardId) {
                this.applyDawnYardCoverAlignedLayerStyle('houseLine', artworkRect, 0.04, false);
            }
            this.syncGardenPuzzleArtwork(artworkRect, revealProgress);
            this.drawDawnYardArtworkOverlay(artworkRect, revealProgress, slotSummaries, -1, true);
            return;
        }

        this.applyDawnYardCoverAlignedLayerStyle('portraitLine', artworkRect, 0.96, latestNodeIndex >= 0);
        themeBundle.manifest.showcaseElementOrder.forEach((key, index) => {
            this.applyDawnYardCoverAlignedLayerStyle(
                this.getDawnYardShowcaseLayerKey(key),
                artworkRect,
                this.resolveNodePresence(layerRevealProgress, index),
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
        const layerRevealProgress = this.mapGardenRevealProgressToShowcaseProgress(this.runtime?.gardenPage ?? null, revealProgress);
        const latestNodeIndex =
            layerRevealProgress > 0
                ? Math.max(0, Math.min(themeBundle.manifest.showcaseElementOrder.length - 1, Math.ceil(layerRevealProgress) - 1))
                : -1;
        const uploadedCardId = this.getGardenThemePreviewCardId(this.runtime?.gardenPage.themeId ?? null);
        if (!this.canRenderGardenThemeArtwork(this.runtime?.gardenPage.themeId ?? null, uploadedCardId)) {
            return;
        }
        this.hideAllGardenThemeArtworkSprites();
        if (this.showcaseViewMode === 'complete') {
            if (!uploadedCardId || !this.syncGardenUploadedThemeCardArtworkSprite(uploadedCardId, portraitRect, 255)) {
                this.applyDawnYardShowcaseAlignedLayerStyle('portraitComplete', portraitRect, 1, false);
            }
            this.drawDawnYardArtworkOverlay(portraitRect, revealProgress, slotSummaries, latestNodeIndex, includeSlots);
            return;
        }

        if (this.shouldUseGardenPuzzleShowcaseReplay()) {
            if (!uploadedCardId) {
                this.applyDawnYardShowcaseAlignedLayerStyle('portraitLine', portraitRect, 0.14, false);
            }
            this.syncGardenPuzzleArtwork(portraitRect, revealProgress, 'showcaseReplay');
            this.drawDawnYardArtworkOverlay(portraitRect, revealProgress, slotSummaries, -1, includeSlots);
            return;
        }

        if (this.showcaseViewMode === 'current' && uploadedCardId) {
            this.syncGardenPuzzleArtwork(portraitRect, revealProgress, 'garden');
            this.drawDawnYardArtworkOverlay(portraitRect, revealProgress, slotSummaries, -1, includeSlots);
            return;
        }

        this.applyDawnYardShowcaseAlignedLayerStyle('portraitLine', portraitRect, 0.92, latestNodeIndex >= 0);
        themeBundle.manifest.showcaseElementOrder.forEach((key, index) => {
            this.applyDawnYardShowcaseAlignedLayerStyle(
                this.getDawnYardShowcaseLayerKey(key),
                portraitRect,
                this.resolveNodePresence(layerRevealProgress, index),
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

    private getImageContainMetrics(
        rect: RectLayout,
        sourceWidth: number,
        sourceHeight: number,
    ): { drawX: number; drawY: number; drawWidth: number; drawHeight: number } {
        const ratio = Math.min(rect.width / Math.max(1, sourceWidth), rect.height / Math.max(1, sourceHeight));
        const drawWidth = sourceWidth * ratio;
        const drawHeight = sourceHeight * ratio;
        return {
            drawX: rect.x + (rect.width - drawWidth) / 2,
            drawY: rect.y + (rect.height - drawHeight) / 2,
            drawWidth,
            drawHeight,
        };
    }

    private getCodexSelectedUploadedThemeCardId(themeId: string | null | undefined): string | null {
        const codex = this.runtime?.codex ?? null;
        if (!codex) {
            return null;
        }
        const lightingCardId = this.runtime?.gardenPage.currentLightingThemeCardId ?? codex.currentLightingThemeCardId;
        const selected = lightingCardId
            ? codex.themeCardEntries.find((entry) => entry.cardId === lightingCardId && entry.themeId === themeId)
            : null;
        if (selected && this.isCodexThemeCardContentRevealed(selected) && getThemeCardAssetPath(selected.cardId)) {
            return selected.cardId;
        }
        const activeQueue = codex.unlockQueue[0] ?? null;
        const activeEntry = activeQueue
            ? codex.themeCardEntries.find((entry) => entry.cardId === activeQueue.themeCardId && entry.themeId === themeId)
            : null;
        if (activeEntry && this.isCodexThemeCardContentRevealed(activeEntry) && getThemeCardAssetPath(activeEntry.cardId)) {
            return activeEntry.cardId;
        }
        return this.getGardenUnlockedUploadedThemeCardId(themeId);
    }

    private getCurrentLightingThemeCardId(themeId: string | null | undefined): string | null {
        if (!themeId) {
            return null;
        }
        const gardenPage = this.runtime?.gardenPage ?? null;
        if (gardenPage?.themeId === themeId && gardenPage.currentLightingThemeCardId) {
            return gardenPage.currentLightingThemeCardId;
        }
        const codex = this.runtime?.codex ?? null;
        if (!codex) {
            return null;
        }
        const direct = codex.themeCardEntries.find((entry) => entry.cardId === codex.currentLightingThemeCardId && entry.themeId === themeId);
        return direct?.cardId ?? null;
    }

    private getGardenUnlockedUploadedThemeCardId(themeId: string | null | undefined): string | null {
        const codex = this.runtime?.codex ?? null;
        if (!themeId || !codex) {
            return null;
        }
        const entries = codex.themeCardEntries.filter((entry) => entry.themeId === themeId && getThemeCardAssetPath(entry.cardId));
        const lightingCardId = this.getCurrentLightingThemeCardId(themeId);
        const selectedUnlocked = entries.find((entry) => entry.cardId === lightingCardId && entry.stateKey === 'unlocked');
        if (selectedUnlocked) {
            return selectedUnlocked.cardId;
        }
        return entries.find((entry) => entry.stateKey === 'unlocked')?.cardId ?? null;
    }

    private getThemeCardRuntimeName(cardId: string | null | undefined, fallback: string): string {
        const registry = THEME_CARD_ASSETS as Record<string, unknown>;
        const entry = cardId ? registry[cardId] : null;
        const cardName =
            entry && typeof entry === 'object' && 'cardName' in entry
                ? String((entry as { cardName?: unknown }).cardName ?? '').trim()
                : '';
        return cardName || fallback;
    }

    private getCodexThemeCardEntryName(entry: CodexPageSummary['themeCardEntries'][number] | null | undefined): string {
        if (!entry) {
            return '';
        }
        if (!this.isCodexThemeCardContentRevealed(entry)) {
            return entry.stateKey === 'locked' ? '未入池主题卡' : '神秘主题卡';
        }
        return this.getThemeCardRuntimeName(entry.cardId, entry.cardName);
    }

    private isCodexThemeCardContentRevealed(entry: CodexPageSummary['themeCardEntries'][number] | null | undefined): boolean {
        return !!entry && (entry.stateKey === 'drawn' || entry.stateKey === 'queued' || entry.stateKey === 'unlocking' || entry.stateKey === 'unlocked');
    }

    private getCodexQueueThemeCardName(entry: CodexPageSummary['unlockQueue'][number] | null | undefined): string {
        if (!entry) {
            return '';
        }
        return this.getThemeCardRuntimeName(entry.themeCardId, entry.themeCardName);
    }

    private getGardenThemePreviewCardId(themeId: string | null | undefined, codexOverride?: CodexPageSummary | null): string | null {
        const gardenPage = this.runtime?.gardenPage ?? null;
        if (
            gardenPage &&
            themeId === gardenPage.themeId &&
            gardenPage.hasActiveThemeCard === false
        ) {
            return null;
        }
        const codex = codexOverride ?? this.runtime?.codex ?? null;
        if (!themeId || !codex) {
            return null;
        }

        if (gardenPage && themeId === gardenPage.themeId && gardenPage.displayThemeCardId) {
            return gardenPage.displayThemeCardId;
        }

        const entries = codex.themeCardEntries.filter((entry) => entry.themeId === themeId && getThemeCardAssetPath(entry.cardId));
        if (entries.length === 0) {
            return null;
        }

        const selectedEntry =
            entries.find((entry) => entry.cardId === this.getCurrentLightingThemeCardId(themeId) && this.isCodexThemeCardContentRevealed(entry)) ?? null;
        if (selectedEntry) {
            return selectedEntry.cardId;
        }

        const activeQueue = codex.unlockQueue[0] ?? null;
        const activeEntry = activeQueue
            ? entries.find((entry) => entry.cardId === activeQueue.themeCardId && this.isCodexThemeCardContentRevealed(entry)) ?? null
            : null;
        if (activeEntry) {
            return activeEntry.cardId;
        }

        return (
            entries.find((entry) => entry.stateKey === 'unlocked') ??
            entries.find((entry) => entry.stateKey === 'drawn') ??
            entries.find((entry) => entry.stateKey === 'unlocking' || entry.stateKey === 'queued') ??
            null
        )?.cardId ?? null;
    }

    private getGardenThemeRuntimeName(themeId: string | null | undefined, fallback: string, codexOverride?: CodexPageSummary | null): string {
        return this.getThemeCardRuntimeName(this.getGardenThemePreviewCardId(themeId, codexOverride), fallback);
    }

    private getGardenPageDisplayCardName(gardenPage: GardenPageSummary, codexOverride?: CodexPageSummary | null): string {
        const codex = codexOverride ?? this.runtime?.codex ?? null;
        const cardEntry =
            gardenPage.themeCardId && codex
                ? codex.themeCardEntries.find((entry) => entry.cardId === gardenPage.themeCardId) ?? null
                : null;
        return cardEntry ? this.getCodexThemeCardEntryName(cardEntry) : this.getGardenThemeRuntimeName(gardenPage.themeId, gardenPage.themeName, codex);
    }

    private getGardenQueueSlotEntry(
        slotIndex: number,
        codexOverride?: CodexPageSummary | null,
    ): CodexPageSummary['themeCardEntries'][number] | null {
        const codex = codexOverride ?? this.runtime?.codex ?? null;
        if (!codex) {
            return null;
        }
        const queueEntry = codex.unlockQueue[slotIndex] ?? null;
        return queueEntry ? codex.themeCardEntries.find((entry) => entry.cardId === queueEntry.themeCardId) ?? null : null;
    }

    private getGardenLightingSlotEntry(
        codexOverride?: CodexPageSummary | null,
    ): CodexPageSummary['themeCardEntries'][number] | null {
        const codex = codexOverride ?? this.runtime?.codex ?? null;
        const gardenPage = this.runtime?.gardenPage ?? null;
        if (!codex || !gardenPage?.currentLightingThemeCardId) {
            return null;
        }
        return codex.themeCardEntries.find((entry) => entry.cardId === gardenPage.currentLightingThemeCardId) ?? null;
    }

    private getGardenDisplaySlotEntry(
        displaySlotIndex: number,
        codexOverride?: CodexPageSummary | null,
    ): { entry: CodexPageSummary['themeCardEntries'][number] | null; queueSlotIndex: number | null; state: GardenThemeRect['state']; active: boolean } {
        const lightingEntry = this.getGardenLightingSlotEntry(codexOverride);
        if (displaySlotIndex === 0 && lightingEntry) {
            return {
                entry: lightingEntry,
                queueSlotIndex: null,
                state: 'lighting',
                active: true,
            };
        }

        const queueSlotIndex = lightingEntry ? displaySlotIndex - 1 : displaySlotIndex;
        const entry = queueSlotIndex >= 0 ? this.getGardenQueueSlotEntry(queueSlotIndex, codexOverride) : null;
        const state: GardenThemeRect['state'] = entry ? (queueSlotIndex === 0 ? 'active' : 'queued') : 'empty';
        return {
            entry,
            queueSlotIndex,
            state,
            active: state === 'active',
        };
    }

    private getGardenQueueGuideSlotIndex(): number | null {
        if (!this.runtime || this.runtime.currentPage !== 'garden') {
            return null;
        }
        const { codex } = this.runtime;
        if (codex.unlockQueue.length >= codex.unlockedQueueSlotCount) {
            return null;
        }
        const hasDrawnCard = codex.themeCardEntries.some((entry) => entry.stateKey === 'drawn');
        if (!hasDrawnCard) {
            return null;
        }
        const targetSlotIndex = Math.max(0, Math.min(codex.unlockQueue.length, codex.unlockedQueueSlotCount - 1));
        return this.getGardenQueueSlotEntry(targetSlotIndex, codex) ? null : targetSlotIndex;
    }

    private getGardenQueueGuideSlotRect(): GardenThemeRect | null {
        const slotIndex = this.getGardenQueueGuideSlotIndex();
        if (slotIndex === null) {
            return null;
        }
        return this.gardenThemeRects.find((slot) => slot.queueSlotIndex === slotIndex && slot.unlocked && slot.state === 'empty') ?? null;
    }

    private getGardenQueueSlotLayout(
        size: Readonly<{ width: number; height: number }>,
        rect: RectLayout,
    ): {
        unit: number;
        cardX: number;
        cardY: number;
        previewRect: RectLayout;
        badgeRect: RectLayout;
        titleRect: RectLayout;
        statusRect: RectLayout;
        actionRect: RectLayout;
    } {
        const unit = Math.min(size.width / 357, size.height / 78);
        const cardX = rect.x - size.width / 2;
        const cardY = size.height / 2 - rect.y - rect.height;
        const inset = 7 * unit;
        const previewWidth = Math.min(36 * unit, rect.width * 0.35);
        const previewHeight = rect.height - inset * 2;
        const textLeft = rect.x + inset + previewWidth + 7 * unit;
        const textWidth = Math.max(26 * unit, rect.width - (textLeft - rect.x) - 10 * unit);
        const actionWidth = Math.min(42 * unit, textWidth);
        return {
            unit,
            cardX,
            cardY,
            previewRect: {
                x: cardX + inset,
                y: cardY + inset,
                width: previewWidth,
                height: previewHeight,
            },
            badgeRect: {
                x: rect.x + inset,
                y: 8 * unit,
                width: 18 * unit,
                height: 12 * unit,
            },
            titleRect: {
                x: textLeft,
                y: 10 * unit,
                width: textWidth,
                height: 15 * unit,
            },
            statusRect: {
                x: textLeft,
                y: 29 * unit,
                width: textWidth,
                height: 14 * unit,
            },
            actionRect: {
                x: rect.x + rect.width - actionWidth - 10 * unit,
                y: rect.height - 22 * unit,
                width: actionWidth,
                height: 15 * unit,
            },
        };
    }

    private getGardenQueuePickerEntries(): CodexPageSummary['themeCardEntries'] {
        const entries = this.runtime?.codex.themeCardEntries ?? [];
        const selectedCardId = this.runtime?.codex.selectedThemeCardId ?? null;
        const stateRank: Record<CodexPageSummary['themeCardEntries'][number]['stateKey'], number> = {
            drawn: 0,
            queued: 1,
            unlocking: 2,
            unlocked: 3,
            drawable: 4,
            locked: 5,
        };
        return entries
            .filter((entry) => entry.stateKey === 'drawn' || entry.stateKey === 'queued' || entry.stateKey === 'unlocking')
            .slice()
            .sort((left, right) => {
                const selectedBias = (right.cardId === selectedCardId ? 1 : 0) - (left.cardId === selectedCardId ? 1 : 0);
                if (selectedBias !== 0) {
                    return selectedBias;
                }
                const stateBias = stateRank[left.stateKey] - stateRank[right.stateKey];
                if (stateBias !== 0) {
                    return stateBias;
                }
                const queueBias = (left.queuePosition ?? 99) - (right.queuePosition ?? 99);
                if (queueBias !== 0) {
                    return queueBias;
                }
                return this.getCodexThemeCardEntryName(left).localeCompare(this.getCodexThemeCardEntryName(right), 'zh-Hans-CN');
            });
    }

    private getGardenQueuePickerOverlayLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        panelRect: RectLayout;
        titleRect: RectLayout;
        subtitleRect: RectLayout;
        hintRect: RectLayout;
        cardRects: RectLayout[];
    } {
        const entries = this.getGardenQueuePickerEntries();
        const unit = Math.min(size.width / HOME_UI.prototypeViewportWidth, size.height / HOME_UI.prototypeViewportHeight);
        const cols = 3;
        const rows = Math.max(1, Math.ceil(entries.length / cols));
        const panelWidth = Math.min(size.width - 42 * unit, 334 * unit);
        const sideInset = 14 * unit;
        const columnGap = 8 * unit;
        const rowGap = 10 * unit;
        const cardWidth = (panelWidth - sideInset * 2 - columnGap * (cols - 1)) / cols;
        const cardHeight = 118 * unit;
        const headerHeight = 70 * unit;
        const footerHeight = 38 * unit;
        const panelHeight = headerHeight + rows * cardHeight + Math.max(0, rows - 1) * rowGap + footerHeight;
        const panelRect = {
            x: (size.width - panelWidth) / 2,
            y: (size.height - panelHeight) / 2,
            width: panelWidth,
            height: panelHeight,
        };
        const cardRects: RectLayout[] = [];
        entries.forEach((_, index) => {
            const row = Math.floor(index / cols);
            const col = index % cols;
            cardRects.push({
                x: panelRect.x + sideInset + col * (cardWidth + columnGap),
                y: panelRect.y + headerHeight + row * (cardHeight + rowGap),
                width: cardWidth,
                height: cardHeight,
            });
        });
        return {
            unit,
            panelRect,
            titleRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + 14 * unit,
                width: panelRect.width - 36 * unit,
                height: 20 * unit,
            },
            subtitleRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + 36 * unit,
                width: panelRect.width - 36 * unit,
                height: 16 * unit,
            },
            hintRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + panelRect.height - footerHeight + 6 * unit,
                width: panelRect.width - 36 * unit,
                height: 18 * unit,
            },
            cardRects,
        };
    }

    private getGardenQueuePickerEntryStatus(entry: CodexPageSummary['themeCardEntries'][number]): string {
        if (entry.stateKey === 'unlocking') {
            return '激活中';
        }
        if (entry.stateKey === 'queued') {
            return `第 ${entry.queuePosition ?? 0} 位`;
        }
        return '待安排';
    }

    private clearGardenQueuePickerState(): void {
        this.gardenQueuePickerSlotIndex = null;
        this.gardenQueuePickerPanelRect = null;
        this.gardenQueuePickerCardRects = [];
        this.gardenQueuePickerHintText = '';
    }

    private updateGardenQueuePickerHint(text: string): void {
        this.gardenQueuePickerHintText = text;
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
    }

    private clearCodexGardenExpandedState(): void {
        this.codexGardenExpandedKind = null;
        this.codexGardenExpandedPanelRect = null;
        this.codexGardenExpandedCardRects = [];
    }

    private getCodexGardenExpandedEntries(): Array<{ entry: CodexPageSummary['themeCardEntries'][number]; sourceIndex: number }> {
        return this.codexGardenExpandedKind === 'owned'
            ? this.getCodexGardenOwnedEntries()
            : this.getCodexGardenTargetEntries();
    }

    private getCodexGardenExpandedOverlayLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        panelRect: RectLayout;
        titleRect: RectLayout;
        subtitleRect: RectLayout;
        cardRects: RectLayout[];
    } {
        const entries = this.getCodexGardenExpandedEntries();
        const unit = Math.min(size.width / HOME_UI.prototypeViewportWidth, size.height / HOME_UI.prototypeViewportHeight);
        const cols = 3;
        const visibleCount = Math.max(6, Math.min(9, entries.length || 6));
        const rows = Math.ceil(visibleCount / cols);
        const panelWidth = Math.min(size.width - 38 * unit, 342 * unit);
        const sideInset = 14 * unit;
        const columnGap = 8 * unit;
        const rowGap = 10 * unit;
        const cardWidth = (panelWidth - sideInset * 2 - columnGap * (cols - 1)) / cols;
        const cardHeight = 118 * unit;
        const headerHeight = 66 * unit;
        const panelHeight = headerHeight + rows * cardHeight + Math.max(0, rows - 1) * rowGap + 18 * unit;
        const panelRect = {
            x: (size.width - panelWidth) / 2,
            y: (size.height - panelHeight) / 2,
            width: panelWidth,
            height: panelHeight,
        };
        const cardRects: RectLayout[] = [];
        for (let index = 0; index < visibleCount; index += 1) {
            const row = Math.floor(index / cols);
            const col = index % cols;
            cardRects.push({
                x: panelRect.x + sideInset + col * (cardWidth + columnGap),
                y: panelRect.y + headerHeight + row * (cardHeight + rowGap),
                width: cardWidth,
                height: cardHeight,
            });
        }
        return {
            unit,
            panelRect,
            titleRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + 14 * unit,
                width: panelRect.width - 36 * unit,
                height: 20 * unit,
            },
            subtitleRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + 38 * unit,
                width: panelRect.width - 36 * unit,
                height: 16 * unit,
            },
            cardRects,
        };
    }

    private getGardenUploadedThemeCardFrame(cardId: string | null | undefined): SpriteFrame | null {
        if (!cardId || !getThemeCardAssetPath(cardId)) {
            return null;
        }
        if (!(cardId in this.codexThemeCardSpriteFrames)) {
            this.ensureCodexThemeCardFrameLoaded(cardId);
            return null;
        }
        return this.codexThemeCardSpriteFrames[cardId] ?? null;
    }

    private syncGardenUploadedThemeCardArtworkSprite(cardId: string, rect: RectLayout, opacity: number): boolean {
        const frame = this.getGardenUploadedThemeCardFrame(cardId);
        const roots = this.ensureGardenHeroArtworkRoots();
        if (!frame || !roots) {
            return false;
        }

        const nodeKey = `garden-art:${cardId}`;
        let node = this.codexThemeCardSpriteNodes[nodeKey] ?? null;
        if (!this.isNodeAvailable(node)) {
            node = new Node(`GardenUploadedThemeCard-${cardId}`);
            node.layer = roots.content.layer;
            node.parent = roots.content;
            node.addComponent(UITransform);
            node.addComponent(UIOpacity);
            const sprite = node.addComponent(Sprite);
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;
            this.codexThemeCardSpriteNodes[nodeKey] = node;
        }

        node.layer = roots.content.layer;
        node.parent = roots.content;
        node.active = true;
        node.setSiblingIndex(0);
        const sprite = node.getComponent(Sprite) ?? node.addComponent(Sprite);
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const opacityComponent = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
        const runtimeFrame = frame as SpriteFrame & { originalSize?: { width: number; height: number } };
        const runtimeRect = frame.rect as unknown as { width: number; height: number };
        const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
        const sourceWidth = Math.max(1, rawSize.width);
        const sourceHeight = Math.max(1, rawSize.height);
        const metrics = this.getImageContainMetrics(rect, sourceWidth, sourceHeight);

        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        transform.setContentSize(metrics.drawWidth, metrics.drawHeight);
        node.setPosition(metrics.drawX + metrics.drawWidth / 2, metrics.drawY + metrics.drawHeight / 2, 0);
        node.setScale(1, 1, 1);
        opacityComponent.opacity = Math.max(0, Math.min(255, Math.round(opacity)));
        return true;
    }

    private syncGenericGardenThemeCardArtwork(rect: RectLayout, cardId: string, revealProgress: number): void {
        const roots = this.ensureGardenHeroArtworkRoots();
        if (!roots) {
            return;
        }
        this.setNodeRect(roots.root, rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width, rect.height);
        this.setNodeRect(roots.content, 0, 0, rect.width, rect.height);
        this.setNodeRect(roots.overlay, 0, 0, rect.width, rect.height);
        roots.root.active = true;
        roots.content.active = true;
        roots.overlay.active = true;

        this.hideAllGardenThemeArtworkSprites();
        if (!this.getGardenUploadedThemeCardFrame(cardId)) {
            this.clearGardenHeroArtworkOverlay();
            return;
        }
        this.syncGardenUploadedThemeCardArtworkSprite(cardId, { x: -rect.width / 2, y: -rect.height / 2, width: rect.width, height: rect.height }, 255);
        this.drawGenericGardenPuzzleOverlay(
            { x: -rect.width / 2, y: -rect.height / 2, width: rect.width, height: rect.height },
            revealProgress,
        );
    }

    private clearGardenHeroArtworkOverlay(): void {
        const graphics = this.gardenHeroArtworkOverlayRoot?.getComponent(Graphics) ?? null;
        graphics?.clear();
    }

    private getStableStringHash(value: string): number {
        let hash = 0;
        for (let index = 0; index < value.length; index += 1) {
            hash = (hash * 31 + value.charCodeAt(index)) % 9973;
        }
        return hash;
    }

    private drawGenericGardenPuzzleOverlay(graphicsRect: RectLayout, revealProgress: number): void {
        if (!this.gardenHeroArtworkOverlayRoot) {
            return;
        }
        const graphics =
            this.gardenHeroArtworkOverlayRoot.getComponent(Graphics) ?? this.gardenHeroArtworkOverlayRoot.addComponent(Graphics);
        graphics.clear();

        if (!this.runtime || this.runtime.currentPage !== 'garden') {
            return;
        }

        this.drawGardenPuzzleOverlay(graphics, graphicsRect, revealProgress, 'garden');
    }

    private drawGenericGardenCardPlaceholder(graphics: Graphics, rect: RectLayout): void {
        graphics.fillColor = new Color(246, 239, 228, 255);
        graphics.roundRect(rect.x + rect.width * 0.12, rect.y + rect.height * 0.16, rect.width * 0.76, rect.height * 0.62, Math.max(18, rect.width * 0.06));
        graphics.fill();
        graphics.strokeColor = new Color(226, 210, 184, 220);
        graphics.lineWidth = Math.max(1.5, rect.width * 0.006);
        graphics.stroke();
        graphics.fillColor = new Color(232, 211, 164, 120);
        graphics.circle(rect.x + rect.width * 0.5, rect.y + rect.height * 0.47, rect.width * 0.12);
        graphics.fill();
    }

    private shouldUseGardenPuzzlePrototype(): boolean {
        if (!this.runtime || this.runtime.currentPage !== 'garden') {
            return false;
        }
        return (
            this.runtime.gardenPage.totalNodeCount > 0 &&
            this.runtime.gardenPage.litNodeCount < this.runtime.gardenPage.totalNodeCount &&
            this.isDawnYardTheme(this.runtime.gardenPage.themeId)
        );
    }

    private shouldUseGardenPuzzleShowcaseReplay(): boolean {
        if (!this.runtime || this.runtime.currentPage !== 'showcase' || this.showcaseViewMode !== 'replay') {
            return false;
        }
        return this.runtime.gardenPage.totalNodeCount > 0 && this.isDawnYardTheme(this.runtime.gardenPage.themeId);
    }

    private shouldRenderGardenPuzzlePrototype(): boolean {
        return this.shouldUseGardenPuzzlePrototype() || this.shouldUseGardenPuzzleShowcaseReplay();
    }

    private getGardenPuzzleRenderMode(): GardenPuzzleRenderMode {
        return this.shouldUseGardenPuzzleShowcaseReplay() ? 'showcaseReplay' : 'garden';
    }

    private getGardenPuzzlePieces(mode: GardenPuzzleRenderMode = 'garden'): readonly GardenPuzzlePieceDefinition[] {
        return mode === 'showcaseReplay' ? GARDEN_PUZZLE_REPLAY_PIECES : GARDEN_PUZZLE_GARDEN_PIECES;
    }

    private getGardenPuzzleColumnWidths(mode: GardenPuzzleRenderMode = 'garden'): readonly number[] {
        return mode === 'showcaseReplay' ? GARDEN_PUZZLE_REPLAY_COLUMN_WIDTHS : GARDEN_PUZZLE_GARDEN_COLUMN_WIDTHS;
    }

    private getGardenPuzzleRowHeights(mode: GardenPuzzleRenderMode = 'garden'): readonly number[] {
        return mode === 'showcaseReplay' ? GARDEN_PUZZLE_REPLAY_ROW_HEIGHTS : GARDEN_PUZZLE_GARDEN_ROW_HEIGHTS;
    }

    private getGardenPuzzlePieceProgress(revealProgress: number, mode: GardenPuzzleRenderMode = 'garden'): number {
        const pieces = this.getGardenPuzzlePieces(mode);
        const totalNodeCount = this.runtime?.gardenPage.totalNodeCount ?? 0;
        if (totalNodeCount <= 0) {
            return 0;
        }
        if (mode === 'showcaseReplay' && this.runtime?.currentPage === 'showcase') {
            const targetProgress = this.clamp01(this.getShowcasePlaybackState(this.runtime.gardenPage).targetHead / totalNodeCount) * pieces.length;
            return targetProgress * this.getGardenPuzzleReplayTimeline();
        }
        return this.clamp01(revealProgress / totalNodeCount) * pieces.length;
    }

    private getGardenPuzzleBatchPieceRange(
        batchIndex: number,
        pieceCount: number,
        batchCount: number,
        mode: GardenPuzzleRenderMode = 'garden',
    ): { start: number; end: number } {
        if (mode === 'garden') {
            const safeBatchIndex = Math.max(0, Math.min(GARDEN_PUZZLE_GARDEN_BATCHES.length - 1, batchIndex));
            let start = 0;
            for (let index = 0; index < safeBatchIndex; index += 1) {
                start += GARDEN_PUZZLE_GARDEN_BATCHES[index]?.length ?? 0;
            }
            return {
                start,
                end: start + (GARDEN_PUZZLE_GARDEN_BATCHES[safeBatchIndex]?.length ?? 0),
            };
        }
        const safeBatchCount = Math.max(1, batchCount);
        const safePieceCount = Math.max(1, pieceCount);
        const clampedBatchIndex = Math.max(0, Math.min(safeBatchCount - 1, batchIndex));
        const start = Math.floor((safePieceCount * clampedBatchIndex) / safeBatchCount);
        const end = Math.floor((safePieceCount * (clampedBatchIndex + 1)) / safeBatchCount);
        return {
            start,
            end: Math.max(start + 1, end),
        };
    }

    private getGardenPuzzlePieceBatchMeta(
        pieceIndex: number,
        pieceCount: number,
        batchCount: number,
        mode: GardenPuzzleRenderMode = 'garden',
    ): { batchIndex: number; localIndex: number; batchSize: number } {
        if (mode === 'garden') {
            const piece = this.getGardenPuzzlePieces(mode)[pieceIndex] ?? null;
            const meta = piece ? GARDEN_PUZZLE_GARDEN_BATCH_META[piece.id] : null;
            if (meta) {
                return meta;
            }
        }
        const safePieceCount = Math.max(1, pieceCount);
        const safeBatchCount = Math.max(1, batchCount);
        const batchIndex = Math.max(0, Math.min(safeBatchCount - 1, Math.floor((pieceIndex * safeBatchCount) / safePieceCount)));
        const batchRange = this.getGardenPuzzleBatchPieceRange(batchIndex, pieceCount, batchCount, mode);
        return {
            batchIndex,
            localIndex: Math.max(0, pieceIndex - batchRange.start),
            batchSize: Math.max(1, batchRange.end - batchRange.start),
        };
    }

    private getGardenPuzzleLatestBatchIndex(revealProgress: number, batchCount: number): number {
        if (batchCount <= 0 || revealProgress <= 0) {
            return -1;
        }
        return Math.max(0, Math.min(batchCount - 1, Math.ceil(revealProgress) - 1));
    }

    private getGardenPuzzlePiecePresence(
        pieceIndex: number,
        revealProgress: number,
        pieceCount: number,
        batchCount: number,
        mode: GardenPuzzleRenderMode = 'garden',
    ): number {
        if (mode === 'showcaseReplay') {
            return this.clamp01(this.getGardenPuzzlePieceProgress(revealProgress, mode) - pieceIndex);
        }

        if (batchCount <= 0 || pieceCount <= 0) {
            return 0;
        }

        const batchMeta = this.getGardenPuzzlePieceBatchMeta(pieceIndex, pieceCount, batchCount, mode);
        const batchIndex = batchMeta.batchIndex;
        const wholeBatchCount = Math.floor(Math.max(0, revealProgress) + 0.0001);
        if (batchIndex < wholeBatchCount) {
            return 1;
        }
        if (batchIndex > wholeBatchCount) {
            return 0;
        }

        const localProgress = this.clamp01(revealProgress - wholeBatchCount);
        const offset =
            batchMeta.batchSize <= 1
                ? 0
                : mode === 'garden'
                  ? (batchMeta.localIndex / Math.max(1, batchMeta.batchSize - 1)) * 0.018
                  : (batchMeta.localIndex / Math.max(1, batchMeta.batchSize - 1)) * 0.08;
        return this.clamp01((localProgress - offset) / 0.86);
    }

    private getGardenPuzzleReplayTimeline(): number {
        if (!this.runtime || this.runtime.currentPage !== 'showcase' || this.showcaseViewMode !== 'replay') {
            return 0;
        }
        const playback = this.getShowcasePlaybackState(this.runtime.gardenPage);
        return this.clamp01((Date.now() - this.showcaseReplayStartedAt) / Math.max(1, playback.duration));
    }

    private getGardenPuzzleReplayTargetCoverage(): number {
        const totalNodeCount = this.runtime?.gardenPage.totalNodeCount ?? 0;
        if (!this.runtime || totalNodeCount <= 0 || this.runtime.currentPage !== 'showcase') {
            return 0;
        }
        return this.clamp01(this.getShowcasePlaybackState(this.runtime.gardenPage).targetHead / totalNodeCount);
    }

    private getGardenPuzzlePieceInset(rect: RectLayout, mode: GardenPuzzleRenderMode = 'garden'): number {
        if (mode === 'showcaseReplay') {
            return Math.max(4, Math.min(rect.width, rect.height) * 0.0095);
        }
        return Math.max(1.6, Math.min(rect.width, rect.height) * 0.0038);
    }

    private getGardenPuzzlePieceRadius(rect: RectLayout): number {
        return Math.max(10, Math.min(rect.width, rect.height) * 0.024);
    }

    private getGardenPuzzlePieceLift(
        piece: GardenPuzzlePieceDefinition,
        rect: RectLayout,
        presence: number,
    ): { x: number; y: number } {
        const unit = Math.min(rect.width, rect.height) * 0.032 * this.clamp01(presence);
        return {
            x: piece.liftX * unit,
            y: piece.liftY * unit,
        };
    }

    private getGardenPuzzleBoardMetrics(
        cover: { drawX: number; drawY: number; drawWidth: number; drawHeight: number },
        mode: GardenPuzzleRenderMode = 'garden',
    ): {
        cols: number;
        rows: number;
        cellSize: number;
        boardX: number;
        boardY: number;
        boardWidth: number;
        boardHeight: number;
    } {
        const cols = this.getGardenPuzzleColumnWidths(mode).length;
        const rows = this.getGardenPuzzleRowHeights(mode).length;
        if (mode === 'garden') {
            const cellSize = Math.min(cover.drawWidth / Math.max(1, cols), cover.drawHeight / Math.max(1, rows));
            const boardWidth = cellSize * cols;
            const boardHeight = cellSize * rows;
            return {
                cols,
                rows,
                cellSize,
                boardX: cover.drawX + (cover.drawWidth - boardWidth) / 2,
                boardY: cover.drawY + (cover.drawHeight - boardHeight) / 2,
                boardWidth,
                boardHeight,
            };
        }
        const cellSize = Math.min(cover.drawWidth / Math.max(1, cols), cover.drawHeight / Math.max(1, rows));
        const boardWidth = cellSize * cols;
        const boardHeight = cellSize * rows;
        return {
            cols,
            rows,
            cellSize,
            boardX: cover.drawX + (cover.drawWidth - boardWidth) / 2,
            boardY: cover.drawY + (cover.drawHeight - boardHeight) / 2,
            boardWidth,
            boardHeight,
        };
    }

    private getGardenPuzzleColumnStart(col: number, mode: GardenPuzzleRenderMode = 'garden'): number {
        const widths = this.getGardenPuzzleColumnWidths(mode);
        let offset = 0;
        for (let index = 0; index < col; index += 1) {
            offset += widths[index] ?? 0;
        }
        return offset;
    }

    private getGardenPuzzleRowStart(row: number, mode: GardenPuzzleRenderMode = 'garden'): number {
        const heights = this.getGardenPuzzleRowHeights(mode);
        let offset = 0;
        for (let index = 0; index < row; index += 1) {
            offset += heights[index] ?? 0;
        }
        return offset;
    }

    private getGardenPuzzlePieceRect(
        cover: { drawX: number; drawY: number; drawWidth: number; drawHeight: number },
        piece: GardenPuzzlePieceDefinition,
        mode: GardenPuzzleRenderMode = 'garden',
    ): RectLayout {
        const metrics = this.getGardenPuzzleBoardMetrics(cover, mode);
        return {
            x: metrics.boardX + metrics.cellSize * piece.col,
            y: metrics.boardY + metrics.boardHeight - metrics.cellSize * (piece.row + 1),
            width: metrics.cellSize,
            height: metrics.cellSize,
        };
    }

    private getGardenPuzzleReplayPieceColor(piece: GardenPuzzlePieceDefinition): Color {
        const base = GARDEN_PUZZLE_REPLAY_BOARD_COLORS[piece.colorIndex ?? 0] ?? GARDEN_PUZZLE_REPLAY_BOARD_COLORS[0];
        return new Color(
            Math.round(this.lerp(base.r, 248, 0.62)),
            Math.round(this.lerp(base.g, 242, 0.66)),
            Math.round(this.lerp(base.b, 232, 0.58)),
            244,
        );
    }

    private getGardenPuzzleStaticThemePalette(
        themeId: string | null | undefined = this.runtime?.gardenPage.themeId ?? null,
    ): { fill: Color; stroke: Color } {
        if (themeId === 'dawn-yard') {
            return {
                fill: new Color(230, 236, 218, 244),
                stroke: new Color(210, 202, 174, 232),
            };
        }
        if (themeId === 'terrace-house') {
            return {
                fill: new Color(239, 230, 219, 244),
                stroke: new Color(211, 195, 174, 232),
            };
        }
        if (themeId === 'glass-garden') {
            return {
                fill: new Color(226, 236, 240, 244),
                stroke: new Color(194, 203, 207, 232),
            };
        }
        return {
            fill: new Color(235, 231, 222, 244),
            stroke: new Color(210, 200, 184, 232),
        };
    }

    private getGardenPuzzleStaticPieceColor(piece: GardenPuzzlePieceDefinition): Color {
        const base = this.getGardenPuzzleStaticThemePalette().fill;
        const tint = 0.08 + ((((piece.row + 1) * 5 + (piece.col + 1) * 3) % 4) * 0.018);
        const warm = ((piece.row + piece.col) % 3) * 0.018;
        return new Color(
            Math.round(this.lerp(base.r, 250, tint + warm)),
            Math.round(this.lerp(base.g, 244, tint * 0.9)),
            Math.round(this.lerp(base.b, 231, tint * 0.72)),
            238,
        );
    }

    private getGardenPuzzleStaticPieceStrokeColor(piece: GardenPuzzlePieceDefinition): Color {
        const base = this.getGardenPuzzleStaticThemePalette().stroke;
        const tint = 0.05 + ((((piece.row + 2) * 7 + (piece.col + 1) * 2) % 3) * 0.02);
        return new Color(
            Math.round(this.lerp(base.r, 236, tint)),
            Math.round(this.lerp(base.g, 224, tint * 0.94)),
            Math.round(this.lerp(base.b, 196, tint * 0.88)),
            218,
        );
    }

    private getGardenPuzzlePixelSunflowerSample(
        x: number,
        y: number,
        boardMetrics: { boardX: number; boardY: number; boardWidth: number; boardHeight: number },
    ): Color {
        const centerX = boardMetrics.boardX + boardMetrics.boardWidth * 0.5;
        const centerY = boardMetrics.boardY + boardMetrics.boardHeight * 0.5;
        const scale = Math.min(boardMetrics.boardWidth, boardMetrics.boardHeight);
        const motifScale = scale * 1.16;
        const dx = (x - centerX) / Math.max(1, motifScale);
        const dy = (y - centerY) / Math.max(1, motifScale);
        const distance = Math.sqrt(dx * dx + dy * dy);
        const background = new Color(239, 247, 226, 255);
        const aura = new Color(255, 239, 174, 255);
        const petalA = new Color(255, 208, 102, 255);
        const petalB = new Color(255, 184, 61, 255);
        const petalStroke = new Color(216, 135, 32, 255);
        const faceOuter = new Color(141, 78, 48, 255);
        const faceInner = new Color(183, 114, 67, 255);
        const faceGlow = new Color(214, 142, 78, 255);
        const ink = new Color(47, 36, 24, 255);
        const cheek = new Color(255, 191, 142, 255);

        const pixelNoise =
            (((Math.floor((x - boardMetrics.boardX) / Math.max(1, scale * 0.009)) * 13) +
                Math.floor((y - boardMetrics.boardY) / Math.max(1, scale * 0.009)) * 7) %
                3) -
            1;
        let color = this.mixColor(background, aura, this.clamp01((0.58 - distance) / 0.54) * 0.24);

        const petalInner = 0.104;
        const petalOuter = 0.372;
        let strongestPetal = 0;
        let strongestPetalIndex = 0;
        let strongestPetalT = 0;
        for (let index = 0; index < 9; index += 1) {
            const petalAngle = (Math.PI * 2 * index) / 9 - Math.PI * 0.5;
            const dirX = Math.cos(petalAngle);
            const dirY = Math.sin(petalAngle);
            const radial = dx * dirX + dy * dirY;
            const across = -dx * dirY + dy * dirX;
            if (radial < petalInner || radial > petalOuter) {
                continue;
            }
            const petalT = this.clamp01((radial - petalInner) / (petalOuter - petalInner));
            const bodyWidth = this.lerp(0.052, 0.096, Math.sin(petalT * Math.PI));
            const along = (petalT - 0.46) / 0.56;
            const cross = across / Math.max(0.001, bodyWidth);
            const tipSoftness = this.clamp01((petalOuter - radial) / 0.046);
            const baseSoftness = this.clamp01((radial - petalInner) / 0.048);
            const petalShape = along * along * 0.48 + cross * cross * this.lerp(0.38, 0.72, Math.sin(petalT * Math.PI));
            const petalStrength = this.clamp01((1.12 - petalShape) / 0.48) * this.clamp01(tipSoftness * 1.55) * this.clamp01(baseSoftness * 1.35);
            if (petalStrength > strongestPetal) {
                strongestPetal = petalStrength;
                strongestPetalIndex = index;
                strongestPetalT = petalT;
            }
        }
        if (strongestPetal > 0) {
            const petalBase = strongestPetalIndex % 2 === 0 ? petalA : petalB;
            const edgeTint = this.mixColor(petalStroke, petalBase, 0.62 + strongestPetal * 0.24);
            const centerGlow = this.mixColor(petalBase, new Color(255, 229, 126, 255), 0.18 + strongestPetal * 0.16);
            color = this.mixColor(edgeTint, centerGlow, 0.56 + Math.sin(strongestPetalT * Math.PI) * 0.24);
        }

        if (distance <= 0.158) {
            color = distance <= 0.13 ? faceInner : faceOuter;
        }
        if (distance <= 0.098 && dy < -0.016 && dy > -0.074) {
            color = this.mixColor(color, faceGlow, 0.42);
        }
        if (distance > 0.132 && distance <= 0.158) {
            color = this.mixColor(faceOuter, color, 0.42);
        }

        const leftEye = Math.pow((dx + 0.048) / 0.013, 2) + Math.pow((dy - 0.004) / 0.018, 2);
        const rightEye = Math.pow((dx - 0.048) / 0.013, 2) + Math.pow((dy - 0.004) / 0.018, 2);
        if (leftEye <= 1 || rightEye <= 1) {
            color = ink;
        }
        const eyeSparkLeft = Math.pow((dx + 0.044) / 0.0045, 2) + Math.pow((dy - 0.014) / 0.0055, 2);
        const eyeSparkRight = Math.pow((dx - 0.044) / 0.0045, 2) + Math.pow((dy - 0.014) / 0.0055, 2);
        if (eyeSparkLeft <= 1 || eyeSparkRight <= 1) {
            color = new Color(255, 236, 202, 255);
        }
        const leftCheek = Math.sqrt(Math.pow(dx + 0.076, 2) + Math.pow(dy + 0.026, 2));
        const rightCheek = Math.sqrt(Math.pow(dx - 0.076, 2) + Math.pow(dy + 0.026, 2));
        if (leftCheek <= 0.03 || rightCheek <= 0.03) {
            color = this.mixColor(color, cheek, 0.36);
        }
        const smileY = -0.038 + Math.pow(dx / 0.082, 2) * 0.028;
        if (Math.abs(dx) <= 0.08 && Math.abs(dy - smileY) <= 0.006) {
            color = ink;
        }
        return new Color(
            Math.max(0, Math.min(255, color.r + pixelNoise * 2)),
            Math.max(0, Math.min(255, color.g + pixelNoise * 2)),
            Math.max(0, Math.min(255, color.b + pixelNoise)),
            255,
        );
    }

    private drawGardenPuzzleSunflowerBackTile(
        graphics: Graphics,
        faceRect: RectLayout,
        pieceRect: RectLayout,
        boardMetrics: { boardX: number; boardY: number; boardWidth: number; boardHeight: number },
        hiddenStrength: number,
    ): void {
        if (hiddenStrength <= 0.03) {
            return;
        }
        const alpha = hiddenStrength;
        this.drawGardenPuzzlePixelSunflowerFragment(graphics, faceRect, boardMetrics, alpha);
    }

    private drawGardenPuzzlePixelSunflowerFragment(
        graphics: Graphics,
        faceRect: RectLayout,
        boardMetrics: { boardX: number; boardY: number; boardWidth: number; boardHeight: number },
        alpha: number,
    ): void {
        const size = Math.min(faceRect.width, faceRect.height);
        const pixelSize = Math.max(2, Math.floor(size / 24));
        const cols = Math.ceil(faceRect.width / pixelSize);
        const rows = Math.ceil(faceRect.height / pixelSize);
        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const x = faceRect.x + col * pixelSize;
                const y = faceRect.y + row * pixelSize;
                const sample = this.getGardenPuzzlePixelSunflowerSample(
                    x + pixelSize / 2,
                    y + pixelSize / 2,
                    boardMetrics,
                );
                graphics.fillColor = this.withAlpha(sample, alpha * 0.92);
                graphics.rect(x, y, Math.min(pixelSize + 0.45, faceRect.x + faceRect.width - x), Math.min(pixelSize + 0.45, faceRect.y + faceRect.height - y));
                graphics.fill();
            }
        }
    }

    private createGardenPuzzleReplayIdleState(pieceRect: RectLayout): GardenPuzzleReplayPieceState {
        return {
            presence: 0,
            opacity: 0,
            coverOpacity: 1,
            pauseStrength: 0,
            softenStrength: 0,
            releaseStrength: 0,
            dissolveStrength: 0,
            sunWashStrength: 0,
            edgeGlowStrength: 0,
            offsetX: 0,
            offsetY: 0,
            scale: 1,
            shadowOffsetX: 0,
            shadowOffsetY: -Math.max(pieceRect.height * 0.04, 6),
            shadowAlpha: 0.18,
            lockFlash: 0,
            crackAlpha: 0,
            dustStrength: 0,
        };
    }

    private getGardenPuzzleReplayPhaseProgress(
        presence: number,
        start: number,
        duration: number,
        easing: 'linear' | 'out' | 'inOut' = 'linear',
    ): number {
        const raw = this.clamp01((presence - start) / Math.max(0.001, duration));
        if (easing === 'out') {
            return this.easeOutCubic(raw);
        }
        if (easing === 'inOut') {
            return this.easeInOutCubic(raw);
        }
        return raw;
    }

    private resolveGardenPuzzleReplayPhaseStrengths(
        presence: number,
        coverOpacity: number,
    ): {
        pauseStrength: number;
        softenStrength: number;
        releaseStrength: number;
        dissolveStrength: number;
        sunWashStrength: number;
        edgeGlowStrength: number;
        crackAlpha: number;
        dustStrength: number;
        lockFlash: number;
        shadowAlpha: number;
    } {
        const pauseStrength = this.getGardenPuzzleReplayPhaseProgress(
            presence,
            GARDEN_PUZZLE_REPLAY_PHASES.pause.start,
            GARDEN_PUZZLE_REPLAY_PHASES.pause.duration,
            'inOut',
        );
        const softenStrength = this.getGardenPuzzleReplayPhaseProgress(
            presence,
            GARDEN_PUZZLE_REPLAY_PHASES.soften.start,
            GARDEN_PUZZLE_REPLAY_PHASES.soften.duration,
            'inOut',
        );
        const releaseStrength = this.getGardenPuzzleReplayPhaseProgress(
            presence,
            GARDEN_PUZZLE_REPLAY_PHASES.release.start,
            GARDEN_PUZZLE_REPLAY_PHASES.release.duration,
            'inOut',
        );
        const crumbleStrength = this.getGardenPuzzleReplayPhaseProgress(
            presence,
            GARDEN_PUZZLE_REPLAY_PHASES.crumble.start,
            GARDEN_PUZZLE_REPLAY_PHASES.crumble.duration,
            'out',
        );
        const dissolveStrength = this.getGardenPuzzleReplayPhaseProgress(
            presence,
            GARDEN_PUZZLE_REPLAY_PHASES.clear.start,
            GARDEN_PUZZLE_REPLAY_PHASES.clear.duration,
            'inOut',
        );
        const dustCore =
            presence <= 0.18 ? 0 : Math.sin(this.clamp01((presence - 0.18) / 0.68) * Math.PI) * (0.42 + crumbleStrength * 0.26);
        const sunWashStrength =
            this.getGardenPuzzleReplayPhaseProgress(
                presence,
                GARDEN_PUZZLE_REPLAY_PHASES.sunwash.start,
                GARDEN_PUZZLE_REPLAY_PHASES.sunwash.duration,
                'inOut',
            ) *
            Math.max(0.18, coverOpacity) *
            (0.9 + pauseStrength * 0.65 + releaseStrength * 0.22);
        return {
            pauseStrength,
            softenStrength,
            releaseStrength,
            dissolveStrength,
            sunWashStrength,
            edgeGlowStrength: pauseStrength * 0.16 + releaseStrength * 0.12 + sunWashStrength * 0.14,
            crackAlpha: softenStrength * Math.max(0.08, coverOpacity) * 0.24,
            dustStrength: softenStrength * 0.14 + releaseStrength * 0.16 + dustCore * 0.76,
            lockFlash: pauseStrength > 0.001 ? Math.sin(pauseStrength * Math.PI) : 0,
            shadowAlpha: (0.05 + (1 - dissolveStrength) * 0.06) * Math.max(0.08, coverOpacity),
        };
    }

    private getGardenPuzzleReplayPieceState(
        piece: GardenPuzzlePieceDefinition,
        pieceRect: RectLayout,
    ): GardenPuzzleReplayPieceState {
        const timeline = this.getGardenPuzzleReplayTimeline();
        const pieces = this.getGardenPuzzlePieces('showcaseReplay');
        const targetProgress = this.getGardenPuzzleReplayTargetCoverage() * pieces.length;
        const revealRank = piece.replayRank ?? (piece.replayWaveIndex ?? 0) * 4 + (piece.replayOrder ?? 0);
        const revealCap = this.clamp01(targetProgress - revealRank);
        if (revealCap <= 0.001) {
            return this.createGardenPuzzleReplayIdleState(pieceRect);
        }
        const stageCount = GARDEN_PUZZLE_REPLAY_COLOR_REVEAL_ORDER.length;
        const stageIndex = Math.max(0, Math.min(stageCount - 1, piece.replayStageIndex ?? (piece.colorIndex ?? 0)));
        const stageSpan = 0.84 / Math.max(1, stageCount);
        const burstWindow = Math.max(0.036, stageSpan * 0.26);
        const pieceWindow = Math.max(0.2, stageSpan * 0.92);
        const groupSize = Math.max(
            1,
            piece.replayGroupSize ??
                pieces.filter((candidate) => (candidate.colorIndex ?? -1) === (piece.colorIndex ?? -1)).length,
        );
        const localOrder = Math.max(0, Math.min(groupSize - 1, piece.replayOrder ?? 0));
        const localNormalized = groupSize <= 1 ? 0 : localOrder / (groupSize - 1);
        const stageStart = 0.082 + stageIndex * stageSpan;
        const start = stageStart + localNormalized * burstWindow + (piece.replayDelay ?? 0) * 0.028;
        const end = Math.min(1, start + pieceWindow + ((piece.replayWaveIndex ?? 0) % 2) * 0.008);
        if (timeline <= start + 0.0001) {
            return this.createGardenPuzzleReplayIdleState(pieceRect);
        }
        const presence = Math.min(this.clamp01((timeline - start) / Math.max(0.001, end - start)), 1) * revealCap;
        const fadeStart = this.lerp(GARDEN_PUZZLE_REPLAY_PHASES.release.start, GARDEN_PUZZLE_REPLAY_PHASES.clear.start, 0.4);
        const fadeWindow =
            Math.max(0.001, GARDEN_PUZZLE_REPLAY_PHASES.clear.start - fadeStart) * 0.82 +
            GARDEN_PUZZLE_REPLAY_PHASES.clear.duration * 0.12;
        const coverOpacity =
            presence <= fadeStart ? 1 : 1 - this.easeInOutCubic(this.clamp01((presence - fadeStart) / fadeWindow));
        const phases = this.resolveGardenPuzzleReplayPhaseStrengths(presence, coverOpacity);
        const opacity = Math.round(255 * this.easeOutCubic(this.clamp01((presence - 0.02) / 0.14)));
        const offsetX = (piece.col % 2 === 0 ? -1 : 1) * pieceRect.width * 0.011 * phases.dustStrength;
        const offsetY = (piece.row % 2 === 0 ? 1 : -1) * pieceRect.height * 0.016 * phases.dustStrength;
        const scale = 1 - phases.dustStrength * 0.026;
        return {
            presence,
            opacity,
            coverOpacity,
            pauseStrength: phases.pauseStrength,
            softenStrength: phases.softenStrength,
            releaseStrength: phases.releaseStrength,
            dissolveStrength: phases.dissolveStrength,
            sunWashStrength: phases.sunWashStrength,
            edgeGlowStrength: phases.edgeGlowStrength,
            offsetX,
            offsetY,
            scale,
            shadowOffsetX: offsetX * 0.32,
            shadowOffsetY: -Math.max(pieceRect.height * 0.018, phases.dustStrength * pieceRect.height * 0.026),
            shadowAlpha: phases.shadowAlpha,
            lockFlash: phases.lockFlash,
            crackAlpha: phases.crackAlpha,
            dustStrength: phases.dustStrength,
        };
    }

    private getGardenPuzzleArtworkMetrics(
        rect: RectLayout,
        mode: GardenPuzzleRenderMode,
    ): { frame: SpriteFrame | null; drawX: number; drawY: number; drawWidth: number; drawHeight: number } {
        const renderCache = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null);
        const uploadedCardId = this.getGardenThemePreviewCardId(this.runtime?.gardenPage.themeId ?? null);
        const uploadedFrame = this.getGardenUploadedThemeCardFrame(uploadedCardId);
        if (uploadedFrame) {
            const runtimeFrame = uploadedFrame as SpriteFrame & { originalSize?: { width: number; height: number } };
            const runtimeRect = uploadedFrame.rect as unknown as { width: number; height: number };
            const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
            const cover = this.getImageCoverMetrics(rect, Math.max(1, rawSize.width), Math.max(1, rawSize.height));
            return {
                frame: uploadedFrame,
                drawX: cover.drawX,
                drawY: cover.drawY,
                drawWidth: cover.drawWidth,
                drawHeight: cover.drawHeight,
            };
        }
        if (mode === 'showcaseReplay') {
            return {
                frame: renderCache.spriteFrames.portraitComplete ?? renderCache.spriteFrames.houseComplete ?? null,
                drawX: rect.x,
                drawY: rect.y,
                drawWidth: rect.width,
                drawHeight: rect.height,
            };
        }

        const sourceArt = this.getDawnYardSourceArtSize();
        const cover = this.getImageCoverMetrics(rect, sourceArt.width, sourceArt.height);
        return {
            frame: renderCache.spriteFrames.houseComplete ?? null,
            drawX: cover.drawX,
            drawY: cover.drawY,
            drawWidth: cover.drawWidth,
            drawHeight: cover.drawHeight,
        };
    }

    private syncGardenPuzzleArtwork(rect: RectLayout, revealProgress: number, mode: GardenPuzzleRenderMode = 'garden'): void {
        const artwork = this.getGardenPuzzleArtworkMetrics(rect, mode);
        const frame = artwork.frame;
        const puzzleRoot = this.ensureGardenPuzzleRoot();
        if (!frame || !puzzleRoot) {
            return;
        }

        const cover = artwork;
        const pieces = this.getGardenPuzzlePieces(mode);
        const batchCount = this.runtime?.gardenPage.totalNodeCount ?? 0;
        const latestBatchIndex = mode === 'showcaseReplay' ? -1 : this.getGardenPuzzleLatestBatchIndex(revealProgress, batchCount);
        const inset = this.getGardenPuzzlePieceInset(rect, mode);

        puzzleRoot.active = true;
        pieces.forEach((piece, index) => {
            const pieceNode = this.ensureGardenPuzzlePieceNode(index, frame);
            if (!pieceNode) {
                return;
            }
            const spriteNode = pieceNode.getChildByName('Sprite');
            if (!this.isNodeAvailable(spriteNode)) {
                pieceNode.active = false;
                return;
            }
            const presence = this.getGardenPuzzlePiecePresence(index, revealProgress, pieces.length, batchCount, mode);
            const opacity = Math.round(255 * presence);
            pieceNode.active = mode === 'showcaseReplay' ? true : opacity > 3;

            const pieceRect = this.getGardenPuzzlePieceRect(cover, piece, mode);
            const edgeTrim = mode === 'showcaseReplay' ? inset * 0.8 : inset * 1.2;
            const width = Math.max(18, pieceRect.width - edgeTrim);
            const height = Math.max(18, pieceRect.height - edgeTrim);
            const centerX = pieceRect.x + pieceRect.width / 2;
            const centerY = pieceRect.y + pieceRect.height / 2;
            const rootTransform = pieceNode.getComponent(UITransform) ?? pieceNode.addComponent(UITransform);
            const spriteTransform = spriteNode.getComponent(UITransform) ?? spriteNode.addComponent(UITransform);
            const spriteOpacity = spriteNode.getComponent(UIOpacity) ?? spriteNode.addComponent(UIOpacity);
            if (mode === 'showcaseReplay') {
                const replayState = this.getGardenPuzzleReplayPieceState(piece, pieceRect);
                const artReveal = this.clamp01((1 - replayState.coverOpacity) * 0.9 + replayState.dissolveStrength * 0.45);
                rootTransform.setContentSize(width, height);
                pieceNode.setPosition(centerX, centerY, 0);
                spriteTransform.setContentSize(cover.drawWidth, cover.drawHeight);
                spriteNode.setPosition(
                    cover.drawX + cover.drawWidth / 2 - centerX,
                    cover.drawY + cover.drawHeight / 2 - centerY,
                    0,
                );
                spriteNode.setScale(1, 1, 1);
                spriteOpacity.opacity = Math.round(255 * this.easeOutCubic(artReveal));
                return;
            }

            if (!pieceNode.active) {
                return;
            }

            const eased = this.easeOutBack(presence);
            const pulse =
                latestBatchIndex >= 0 &&
                this.getGardenPuzzlePieceBatchMeta(index, pieces.length, batchCount, mode).batchIndex === latestBatchIndex
                    ? this.getGardenPulse(0.004, 0.012)
                    : 0;
            const scale = 0.988 + eased * 0.014 + pulse;
            const lift = this.getGardenPuzzlePieceLift(piece, pieceRect, presence);
            rootTransform.setContentSize(width, height);
            pieceNode.setPosition(centerX + lift.x, centerY + lift.y, 0);
            spriteTransform.setContentSize(cover.drawWidth, cover.drawHeight);
            spriteNode.setPosition(
                cover.drawX + cover.drawWidth / 2 - centerX - lift.x,
                cover.drawY + cover.drawHeight / 2 - centerY - lift.y,
                0,
            );
            spriteNode.setScale(scale, scale, 1);
            spriteOpacity.opacity = opacity;
        });

        const renderCache = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null);
        renderCache.puzzlePieceNodes.forEach((pieceNode, index) => {
            if (index >= pieces.length && this.isNodeAvailable(pieceNode)) {
                pieceNode.active = false;
            }
        });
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
            puzzleRoot: null,
            puzzlePieceNodes: [],
        };
        this.gardenThemeRenderCaches[resolvedThemeId] = created;
        return created;
    }

    private hideAllGardenThemeArtworkSprites(): void {
        Object.values(this.gardenThemeRenderCaches).forEach((cache) => {
            (Object.values(cache.spriteNodes) as Array<Node | undefined>).forEach((node) => {
                this.isNodeAvailable(node ?? null) && (node!.active = false);
            });
            this.isNodeAvailable(cache.puzzleRoot) && (cache.puzzleRoot!.active = false);
            cache.puzzlePieceNodes.forEach((node) => {
                this.isNodeAvailable(node) && (node.active = false);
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
                unlockNodeCount: 10,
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
                unlockNodeCount: 13,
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

        if (this.shouldRenderGardenPuzzlePrototype()) {
            this.drawGardenPuzzleOverlay(graphics, rect, revealProgress, this.getGardenPuzzleRenderMode());
        }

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

    private drawGardenPuzzleOverlay(
        graphics: Graphics,
        rect: RectLayout,
        revealProgress: number,
        mode: GardenPuzzleRenderMode = 'garden',
    ): void {
        const cover = this.getGardenPuzzleArtworkMetrics(rect, mode);
        const pieces = this.getGardenPuzzlePieces(mode);
        const batchCount = this.runtime?.gardenPage.totalNodeCount ?? 0;
        const latestBatchIndex = mode === 'showcaseReplay' ? -1 : this.getGardenPuzzleLatestBatchIndex(revealProgress, batchCount);
        const inset = this.getGardenPuzzlePieceInset(rect, mode);
        if (mode === 'showcaseReplay') {
            this.drawGardenPuzzleReplayOverlay(graphics, rect, cover);
            return;
        }

        const boardMetrics = this.getGardenPuzzleBoardMetrics(cover, mode);
        const coverGap = Math.max(0.8, boardMetrics.cellSize * 0.012);
        const tileRadius = Math.max(2, boardMetrics.cellSize * 0.042);
        const boardInset = Math.max(1, coverGap * 0.5);
        this.fillRoundRect(
            graphics,
            boardMetrics.boardX - boardInset,
            boardMetrics.boardY - boardInset,
            boardMetrics.boardWidth + boardInset * 2,
            boardMetrics.boardHeight + boardInset * 2,
            tileRadius + 2,
            new Color(255, 255, 255, 0),
            new Color(236, 228, 214, 88),
        );
        this.drawGardenPuzzleGutterCover(graphics, rect, boardMetrics, coverGap, tileRadius);

        pieces.forEach((piece, index) => {
            const presence = this.getGardenPuzzlePiecePresence(index, revealProgress, pieces.length, batchCount, mode);
            const pieceRect = this.getGardenPuzzlePieceRect(cover, piece, mode);
            const faceInset = mode === 'garden' ? coverGap * 0.62 : coverGap;
            const tileColor = this.getGardenPuzzleStaticPieceColor(piece);
            const tileStrokeColor = this.getGardenPuzzleStaticPieceStrokeColor(piece);
            const shadedFill = tileColor;
            const shadedStroke = tileStrokeColor;
            const faceRect = {
                x: pieceRect.x + faceInset,
                y: pieceRect.y + faceInset,
                width: Math.max(14, pieceRect.width - faceInset * 2),
                height: Math.max(14, pieceRect.height - faceInset * 2),
            };
            const lift = this.getGardenPuzzlePieceLift(piece, pieceRect, presence);
            const drawX = faceRect.x + lift.x;
            const drawY = faceRect.y + lift.y;
            if (presence <= 0.02) {
                this.fillRoundRect(
                    graphics,
                    drawX,
                    drawY,
                    faceRect.width,
                    faceRect.height,
                    tileRadius,
                    this.withAlpha(shadedFill, 0.92),
                    this.withAlpha(shadedStroke, 0.62),
                );
                this.drawGardenPuzzleSunflowerBackTile(graphics, faceRect, pieceRect, boardMetrics, 1);
                return;
            }

            const revealStrength = this.easeOutCubic(presence);
            const coverAlpha = 0.1 + (1 - revealStrength) * 0.8;
            if (coverAlpha > 0.02) {
                this.fillRoundRect(
                    graphics,
                    drawX,
                    drawY,
                    faceRect.width,
                    faceRect.height,
                    tileRadius,
                    this.withAlpha(shadedFill, coverAlpha),
                    this.withAlpha(shadedStroke, 0.08 + (1 - revealStrength) * 0.12),
                );
                this.drawGardenPuzzleSunflowerBackTile(graphics, faceRect, pieceRect, boardMetrics, this.clamp01((1 - revealStrength) * 0.96));
            }

            graphics.lineWidth = Math.max(0.8, boardMetrics.cellSize * 0.014);
            graphics.strokeColor = this.withAlpha(
                shadedStroke,
                0.03 + (1 - revealStrength) * 0.04,
            );
            graphics.roundRect(
                drawX,
                drawY,
                Math.max(2, faceRect.width),
                Math.max(2, faceRect.height),
                Math.max(2, tileRadius - 1),
            );
            graphics.stroke();

            if (
                latestBatchIndex >= 0 &&
                this.getGardenPuzzlePieceBatchMeta(index, pieces.length, batchCount, mode).batchIndex === latestBatchIndex &&
                presence > 0.05
            ) {
                this.drawGardenGlow(
                    graphics,
                    drawX + faceRect.width / 2,
                    drawY + faceRect.height / 2,
                    faceRect.width * 0.34,
                    faceRect.height * 0.34,
                    new Color(255, 223, 156, 108),
                    0.28 + this.getGardenPulse(0.04, 0.08),
                );
            }
        });
    }

    private showCurrencyOverviewOverlay(): void {
        const progress = normalizeProgressionState(getProgressionState());
        this.showOverlay(
            'currency',
            `\u8d44\u6e90\u6982\u89c8\n\u4f53\u529b ${progress.stamina}/${progress.maxStamina}\n\u91d1\u5e01 ${progress.coins}  \u9633\u5149 ${progress.totalSunshine}\n\u7231\u5fc3 ${progress.maxLives}/${progress.maxLives}`,
        );
    }

    private drawGardenPuzzleGutterCover(
        graphics: Graphics,
        rect: RectLayout,
        boardMetrics: {
            cols: number;
            rows: number;
            cellSize: number;
            boardX: number;
            boardY: number;
            boardWidth: number;
            boardHeight: number;
        },
        coverGap: number,
        tileRadius: number,
    ): void {
        const leftGap = Math.max(0, boardMetrics.boardX - rect.x);
        const rightGap = Math.max(0, rect.x + rect.width - (boardMetrics.boardX + boardMetrics.boardWidth));
        if (leftGap <= 2 && rightGap <= 2) {
            return;
        }

        const drawSide = (side: 'left' | 'right', gapWidth: number): void => {
            if (gapWidth <= 2) {
                return;
            }
            const sideLeft = side === 'left' ? rect.x : rect.x + rect.width - gapWidth;
            const sideRight = sideLeft + gapWidth;
            const maxColumns = Math.max(1, Math.ceil(gapWidth / Math.max(1, boardMetrics.cellSize)));
            for (let gutterColumn = 0; gutterColumn < maxColumns; gutterColumn += 1) {
                const tileLeft =
                    side === 'left'
                        ? boardMetrics.boardX - boardMetrics.cellSize * (gutterColumn + 1)
                        : boardMetrics.boardX + boardMetrics.boardWidth + boardMetrics.cellSize * gutterColumn;
                const tileRight = tileLeft + boardMetrics.cellSize;
                const clippedX = Math.max(sideLeft, tileLeft);
                const clippedRight = Math.min(sideRight, tileRight);
                const clippedWidth = clippedRight - clippedX;
                if (clippedWidth <= 2) {
                    continue;
                }

                for (let row = 0; row < boardMetrics.rows; row += 1) {
                    const tileTop = boardMetrics.boardY + boardMetrics.boardHeight - boardMetrics.cellSize * (row + 1);
                    const tileBottom = tileTop + boardMetrics.cellSize;
                    const clippedY = Math.max(rect.y, tileTop);
                    const clippedBottom = Math.min(rect.y + rect.height, tileBottom);
                    const clippedHeight = clippedBottom - clippedY;
                    if (clippedHeight <= 2) {
                        continue;
                    }

                    const fakeCol = side === 'left' ? -gutterColumn - 1 : boardMetrics.cols + gutterColumn;
                    const fakePiece: GardenPuzzlePieceDefinition = {
                        id: `gutter-${side}-${gutterColumn}-${row}`,
                        row,
                        col: fakeCol,
                        liftX: 0,
                        liftY: 0,
                    };
                    const tileColor = this.getGardenPuzzleStaticPieceColor(fakePiece);
                    const tileStrokeColor = this.getGardenPuzzleStaticPieceStrokeColor(fakePiece);
                    const faceRect = {
                        x: clippedX + coverGap,
                        y: clippedY + coverGap,
                        width: Math.max(2, clippedWidth - coverGap * 2),
                        height: Math.max(2, clippedHeight - coverGap * 2),
                    };
                    this.fillRoundRect(
                        graphics,
                        faceRect.x,
                        faceRect.y,
                        faceRect.width,
                        faceRect.height,
                        tileRadius,
                        this.withAlpha(tileColor, 0.78),
                        this.withAlpha(tileStrokeColor, 0.42),
                    );
                    this.drawGardenPuzzleSunflowerBackTile(
                        graphics,
                        faceRect,
                        { x: tileLeft, y: tileTop, width: boardMetrics.cellSize, height: boardMetrics.cellSize },
                        boardMetrics,
                        0.42,
                    );
                }
            }
        };

        drawSide('left', leftGap);
        drawSide('right', rightGap);
    }

    private drawGardenPuzzleReplayOverlay(
        graphics: Graphics,
        rect: RectLayout,
        cover: { drawX: number; drawY: number; drawWidth: number; drawHeight: number },
    ): void {
        const pieces = this.getGardenPuzzlePieces('showcaseReplay');
        const inset = this.getGardenPuzzlePieceInset(rect, 'showcaseReplay');
        const boardMetrics = this.getGardenPuzzleBoardMetrics(cover, 'showcaseReplay');
        const tileRadius = Math.max(5, boardMetrics.cellSize * 0.085);
        const boardInset = Math.max(2, inset * 0.7);
        this.fillRoundRect(
            graphics,
            boardMetrics.boardX - boardInset,
            boardMetrics.boardY - boardInset,
            boardMetrics.boardWidth + boardInset * 2,
            boardMetrics.boardHeight + boardInset * 2,
            tileRadius + 5,
            new Color(255, 255, 255, 0),
            new Color(239, 231, 216, 72),
        );

        const renderedPieces = pieces.map((piece, index) => {
            const pieceRect = this.getGardenPuzzlePieceRect(cover, piece, 'showcaseReplay');
            const replayState = this.getGardenPuzzleReplayPieceState(piece, pieceRect);
            const blockColor = this.getGardenPuzzleReplayPieceColor(piece);
            const seedA = ((index + 1) * 17) % 5;
            const seedB = ((index + 3) * 23) % 5;
            const faceInset = Math.max(inset * 0.65, pieceRect.width * (0.055 + seedA * 0.014));
            const faceWidth = Math.max(12, pieceRect.width - faceInset * 2);
            const faceHeight = Math.max(12, pieceRect.height - faceInset * 2);
            const jitterRange = pieceRect.width * 0.034 * replayState.coverOpacity;
            const jitterX = ((((seedA + seedB) % 5) - 2) * jitterRange) / 2;
            const jitterY = (((seedA % 5) - 2) * jitterRange) / 2;
            const shadowColor = new Color(
                Math.round(this.lerp(blockColor.r, 196, 0.54)),
                Math.round(this.lerp(blockColor.g, 188, 0.56)),
                Math.round(this.lerp(blockColor.b, 181, 0.58)),
                Math.round(255 * replayState.shadowAlpha),
            );
            const scaledWidth = faceWidth * replayState.scale;
            const scaledHeight = faceHeight * replayState.scale;
            const scaledX = pieceRect.x + (pieceRect.width - faceWidth) / 2 + jitterX + replayState.offsetX + (faceWidth - scaledWidth) / 2;
            const scaledY = pieceRect.y + (pieceRect.height - faceHeight) / 2 + jitterY + replayState.offsetY + (faceHeight - scaledHeight) / 2;
            return {
                pieceRect,
                index,
                replayState,
                blockColor,
                shadowColor,
                seedA,
                seedB,
                scaledRect: { x: scaledX, y: scaledY, width: scaledWidth, height: scaledHeight },
            };
        });

        const stagedEntries = renderedPieces.filter(
            (entry) => entry.replayState.coverOpacity > 0.015 && entry.replayState.pauseStrength + entry.replayState.sunWashStrength > 0.08,
        );
        if (stagedEntries.length > 0) {
            const top = Math.min(...stagedEntries.map((entry) => entry.scaledRect.y));
            stagedEntries
                .map((entry) => ({
                    ...entry,
                    cueStrength:
                        entry.replayState.pauseStrength * 0.3 +
                        entry.replayState.sunWashStrength * 0.54 +
                        entry.replayState.releaseStrength * 0.12,
                }))
                .filter((entry) => entry.cueStrength > 0.16)
                .sort((leftEntry, rightEntry) => rightEntry.cueStrength - leftEntry.cueStrength)
                .slice(0, 2)
                .forEach((entry) => {
                    this.drawGardenPuzzleReplaySunBeam(
                        graphics,
                        entry.scaledRect,
                        top - boardMetrics.cellSize * 0.9,
                        entry.replayState,
                    );
                });
        }

        renderedPieces.forEach(({ pieceRect, index, replayState, blockColor, shadowColor, seedA, seedB, scaledRect }) => {
            if (replayState.coverOpacity > 0.015) {
                this.drawGardenPuzzleReplayTileSurface(
                    graphics,
                    scaledRect,
                    replayState,
                    blockColor,
                    shadowColor,
                    tileRadius,
                    seedA,
                    seedB,
                );
                this.drawGardenPuzzleReplaySunwash(
                    graphics,
                    scaledRect,
                    replayState,
                    blockColor,
                    index,
                );
                if (replayState.crackAlpha > 0.03) {
                    this.drawGardenPuzzleReplayCracks(
                        graphics,
                        scaledRect,
                        replayState,
                        blockColor,
                        index,
                    );
                }
            }
            if (replayState.dustStrength > 0.02 || replayState.dissolveStrength > 0.08) {
                this.drawGardenPuzzleReplayDust(
                    graphics,
                    scaledRect,
                    replayState,
                    blockColor,
                    index,
                );
            }
            if (replayState.lockFlash > 0.04) {
                graphics.lineWidth = Math.max(1.2, Math.min(pieceRect.width, pieceRect.height) * 0.024);
                graphics.strokeColor = this.withAlpha(new Color(255, 245, 219, 255), replayState.lockFlash * 0.2);
                graphics.roundRect(
                    pieceRect.x + 2,
                    pieceRect.y + 2,
                    Math.max(2, pieceRect.width - 4),
                    Math.max(2, pieceRect.height - 4),
                    Math.max(2, tileRadius - 2),
                );
                graphics.stroke();
            }
        });
    }

    private drawGardenPuzzleReplayTileSurface(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        blockColor: Color,
        shadowColor: Color,
        tileRadius: number,
        seedA: number,
        seedB: number,
    ): void {
        const fragmentStrength = this.clamp01(replayState.releaseStrength * 0.76 + replayState.dustStrength * 1.02 + replayState.dissolveStrength * 0.28);
        const intactAlphaScale =
            fragmentStrength <= 0.02
                ? 1
                : Math.max(0.008, 1 - this.easeOutCubic(this.clamp01((fragmentStrength - 0.02) / 0.58)) * 1.12);
        const residualShellStrength = this.clamp01((fragmentStrength - 0.08) / 0.76);
        this.fillRoundRect(
            graphics,
            rect.x + replayState.shadowOffsetX,
            rect.y + replayState.shadowOffsetY,
            rect.width,
            rect.height,
            tileRadius + 1,
            shadowColor,
            new Color(0, 0, 0, 0),
        );
        this.fillRoundRect(
            graphics,
            rect.x,
            rect.y,
            rect.width,
            rect.height,
            tileRadius,
            this.withAlpha(blockColor, replayState.coverOpacity * (0.56 - fragmentStrength * 0.4) * intactAlphaScale),
            this.withAlpha(new Color(228, 220, 208, 255), replayState.coverOpacity * (0.09 - fragmentStrength * 0.035) * intactAlphaScale),
        );
        this.drawGardenPuzzleReplayAttentionCue(
            graphics,
            rect,
            replayState,
            blockColor,
            tileRadius,
            seedA,
            seedB,
        );
        if (residualShellStrength > 0.02) {
            const shellShiftX =
                rect.width * (0.008 + replayState.releaseStrength * 0.01 + replayState.dustStrength * 0.018);
            const shellShiftY =
                -rect.height * (0.004 + replayState.releaseStrength * 0.006 + replayState.dustStrength * 0.012);
            const shellInset = Math.min(rect.width, rect.height) * (0.04 + residualShellStrength * 0.08);
            const shellAlpha = this.clamp01(
                Math.max(
                    replayState.coverOpacity * 0.08,
                    (replayState.releaseStrength * 0.05 + replayState.dustStrength * 0.09) * (1 - replayState.dissolveStrength * 0.68),
                ),
            );
            const shellColor = new Color(
                Math.round(this.lerp(blockColor.r, 236, 0.28)),
                Math.round(this.lerp(blockColor.g, 228, 0.24)),
                Math.round(this.lerp(blockColor.b, 214, 0.2)),
                255,
            );
            this.drawGardenPuzzleReplayDissolveShell(
                graphics,
                rect,
                tileRadius,
                shellShiftX,
                shellShiftY,
                shellInset,
                shellAlpha,
                shellColor,
                residualShellStrength,
                seedA,
                seedB,
            );
        }
        const flashStrength = replayState.pauseStrength * 0.34 + replayState.sunWashStrength * 0.48 + replayState.releaseStrength * 0.12;
        if (flashStrength > 0.02) {
            const flashTop = rect.y + rect.height * (0.16 + seedA * 0.008);
            const flashHeight = Math.max(3, rect.height * 0.08);
            const flashLeft = rect.x + rect.width * (0.14 + seedB * 0.014);
            this.drawGardenPuzzleReplayShard(
                graphics,
                flashLeft + rect.width * 0.16,
                flashTop + flashHeight * 0.54,
                Math.max(2, rect.width * 0.09),
                Math.max(1.6, rect.height * 0.035),
                -0.42,
                new Color(255, 246, 226, 255),
                flashStrength * 0.24,
            );
        }
        this.drawGardenPuzzleReplayGoldWake(graphics, rect, replayState, seedA, seedB);
        if (flashStrength > 0.03 || fragmentStrength > 0.04) {
            this.drawGardenPuzzleReplayTileParticleField(
                graphics,
                rect,
                replayState,
                blockColor,
                flashStrength,
                fragmentStrength,
                seedA,
                seedB,
            );
        }
        if (replayState.edgeGlowStrength > 0.02) {
            graphics.lineWidth = Math.max(1.1, Math.min(rect.width, rect.height) * 0.03);
            graphics.strokeColor = this.withAlpha(new Color(255, 242, 215, 255), replayState.edgeGlowStrength * 0.24 + flashStrength * 0.16);
            graphics.roundRect(rect.x + 1, rect.y + 1, Math.max(2, rect.width - 2), Math.max(2, rect.height - 2), Math.max(2, tileRadius - 1));
            graphics.stroke();
        }
        this.fillRoundRect(
            graphics,
            rect.x + rect.width * (0.12 + seedB * 0.018),
            rect.y + rect.height * (0.12 + seedA * 0.014),
            rect.width * (0.06 + seedA * 0.012),
            Math.max(2, rect.height * (0.04 + seedB * 0.006)),
            Math.max(2, tileRadius - 5),
            this.withAlpha(new Color(255, 255, 255, 255), replayState.coverOpacity * (0.018 + seedA * 0.002)),
            new Color(0, 0, 0, 0),
        );
    }

    private drawGardenPuzzleReplayAttentionCue(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        blockColor: Color,
        tileRadius: number,
        seedA: number,
        seedB: number,
    ): void {
        const cueStrength = this.clamp01(
            replayState.pauseStrength * 0.82 +
            replayState.sunWashStrength * 0.78 +
            replayState.lockFlash * 0.18 -
            replayState.releaseStrength * 0.06,
        );
        const cueLife = cueStrength * this.clamp01((replayState.coverOpacity - 0.18) / 0.62);
        if (cueLife <= 0.03) {
            return;
        }

        const travel = this.easeInOutCubic(this.clamp01((replayState.sunWashStrength - 0.04) / 0.72));
        const focusX = rect.x + rect.width * (0.22 + travel * 0.46 + seedB * 0.01);
        const focusY = rect.y + rect.height * (0.7 - travel * 0.3 + seedA * 0.008);
        const cueColor = new Color(
            Math.round(this.lerp(blockColor.r, 255, 0.64)),
            Math.round(this.lerp(blockColor.g, 246, 0.58)),
            Math.round(this.lerp(blockColor.b, 222, 0.5)),
            255,
        );
        const baseRadius = Math.min(rect.width, rect.height) * 0.12;
        [
            { scale: 2.1, alpha: 0.05 },
            { scale: 1.56, alpha: 0.1 },
            { scale: 1.02, alpha: 0.18 },
        ].forEach((ring) => {
            graphics.fillColor = this.withAlpha(cueColor, cueLife * ring.alpha);
            graphics.circle(focusX, focusY, baseRadius * ring.scale);
            graphics.fill();
        });

        this.drawSparkleGlyph(
            graphics,
            focusX + rect.width * 0.02,
            focusY + rect.height * 0.01,
            Math.max(2.2, Math.min(rect.width, rect.height) * 0.12),
            new Color(255, 248, 232, 255),
            cueLife * 0.76,
        );
        this.drawSparkleGlyph(
            graphics,
            rect.x + rect.width * (0.7 + seedB * 0.008),
            rect.y + rect.height * (0.32 + seedA * 0.008),
            Math.max(1.4, Math.min(rect.width, rect.height) * 0.064),
            new Color(255, 243, 220, 255),
            cueLife * 0.22,
        );

        graphics.lineWidth = Math.max(1.4, Math.min(rect.width, rect.height) * 0.04);
        graphics.strokeColor = this.withAlpha(new Color(255, 245, 221, 255), cueLife * 0.16);
        graphics.roundRect(
            rect.x + 1.5,
            rect.y + 1.5,
            Math.max(2, rect.width - 3),
            Math.max(2, rect.height - 3),
            Math.max(2, tileRadius - 1.5),
        );
        graphics.stroke();
    }

    private drawGardenPuzzleReplayGoldWake(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        seedA: number,
        seedB: number,
    ): void {
        const wakeStrength =
            replayState.pauseStrength * 0.18 +
            replayState.sunWashStrength * 0.54 +
            replayState.softenStrength * 0.28 +
            replayState.releaseStrength * 0.46;
        const surfaceLife = this.clamp01((replayState.coverOpacity - 0.08) / 0.28);
        const lateFade = this.clamp01((replayState.dissolveStrength - 0.36) / 0.18);
        const wakeLife = this.clamp01(Math.max(wakeStrength * surfaceLife, replayState.coverOpacity * 0.26) * (1 - lateFade));
        if (wakeLife <= 0.02 || surfaceLife <= 0.02) {
            return;
        }
        const driftProgress = this.easeInOutCubic(
            this.clamp01(replayState.sunWashStrength * 0.86 + replayState.softenStrength * 0.22 + replayState.releaseStrength * 0.68),
        );
        for (let lane = 0; lane < 2; lane += 1) {
            const laneSeed = seedA * 19 + seedB * 29 + lane * 41;
            const randA = ((laneSeed * 17) % 97) / 96;
            const randB = ((laneSeed * 31) % 89) / 88;
            const randC = ((laneSeed * 43) % 83) / 82;
            const startX = rect.x + rect.width * (0.78 + lane * 0.018);
            const endX = rect.x + rect.width * (0.58 - lane * 0.028);
            const laneY = rect.y + rect.height * (0.3 + lane * 0.28 + randB * 0.028);
            const arcAmplitude = rect.height * (0.01 + randA * 0.008);
            const arcPhase = laneSeed * 0.09;
            const laneLife = wakeLife * (0.9 - lane * 0.18);

            for (let glint = 0; glint < 3; glint += 1) {
                const delay = lane * 0.05 + glint * 0.18;
                const progress = this.clamp01((driftProgress - delay) / (0.42 + lane * 0.06 + glint * 0.02));
                if (progress <= 0.01) {
                    continue;
                }
                const shimmer = Math.pow(Math.sin(progress * Math.PI), 0.76);
                if (shimmer <= 0.01) {
                    continue;
                }
                const eased = this.easeInOutCubic(progress);
                const x = this.lerp(startX, endX, eased);
                const y = laneY + Math.sin(eased * Math.PI * (1.08 + randC * 0.14) + arcPhase) * arcAmplitude;
                const alpha = laneLife * shimmer * (0.72 - glint * 0.1);
                if (alpha <= 0.02) {
                    continue;
                }
                const size = Math.max(1.6, Math.min(rect.width, rect.height) * (0.024 + randA * 0.006 - glint * 0.0018));
                const rotation = -0.3 + randC * 0.6 + lane * 0.05 - glint * 0.04;
                this.drawGardenPuzzleReplayGoldFleckCluster(
                    graphics,
                    x,
                    y,
                    size,
                    alpha,
                    rotation,
                );

                if (glint === 0 && alpha > 0.06) {
                    this.drawGardenPuzzleReplayGoldFleckCluster(
                        graphics,
                        rect.x + rect.width * (0.84 - lane * 0.02),
                        laneY - rect.height * (0.018 - lane * 0.004),
                        size * 0.82,
                        alpha * 0.26,
                        -0.22 + randA * 0.16,
                    );
                }
            }
        }
    }

    private drawGardenPuzzleReplayGoldFleckCluster(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        alpha: number,
        rotation: number,
    ): void {
        if (alpha <= 0.003) {
            return;
        }
        const dirX = Math.cos(rotation);
        const dirY = Math.sin(rotation);
        const normalX = -dirY;
        const normalY = dirX;

        this.drawGardenPuzzleReplayShard(
            graphics,
            centerX - dirX * size * 0.08,
            centerY - dirY * size * 0.06,
            size * 1.02,
            Math.max(0.34, size * 0.24),
            rotation,
            new Color(243, 233, 214, 255),
            alpha * 0.12,
        );

        [
            { along: -0.3, cross: -0.06, scale: 0.94, intensity: 0.52, tilt: -0.16 },
            { along: 0.02, cross: 0.08, scale: 0.74, intensity: 0.36, tilt: 0.2 },
            { along: 0.34, cross: -0.14, scale: 0.48, intensity: 0.22, tilt: -0.34 },
        ].forEach((fleck) => {
            this.drawGardenPuzzleReplayGoldFilament(
                graphics,
                centerX + dirX * size * fleck.along + normalX * size * fleck.cross,
                centerY + dirY * size * fleck.along + normalY * size * fleck.cross,
                size * fleck.scale,
                alpha * fleck.intensity,
                rotation + fleck.tilt,
            );
        });

        this.drawGardenPuzzleReplayGoldFilament(graphics, centerX, centerY, size * 0.96, alpha * 0.8, rotation);
    }

    private drawGardenPuzzleReplayGoldFilament(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        alpha: number,
        rotation: number,
    ): void {
        if (alpha <= 0.003) {
            return;
        }
        const dirX = Math.cos(rotation);
        const dirY = Math.sin(rotation);
        const normalX = -dirY;
        const normalY = dirX;
        this.drawGardenPuzzleReplayShard(
            graphics,
            centerX,
            centerY,
            size * 1.48,
            Math.max(0.38, size * 0.16),
            rotation,
            new Color(244, 229, 197, 255),
            alpha * 0.2,
        );
        this.drawGardenPuzzleReplayShard(
            graphics,
            centerX,
            centerY,
            size * 0.88,
            Math.max(0.3, size * 0.11),
            rotation,
            new Color(255, 248, 241, 255),
            alpha * 0.8,
        );
        this.drawGardenPuzzleReplayShard(
            graphics,
            centerX + dirX * size * 0.28 - normalX * size * 0.04,
            centerY + dirY * size * 0.28 - normalY * size * 0.04,
            Math.max(0.3, size * 0.18),
            Math.max(0.24, size * 0.16),
            rotation + 0.82,
            new Color(255, 242, 208, 255),
            alpha * 0.24,
        );
        this.drawGardenPuzzleReplayShard(
            graphics,
            centerX - dirX * size * 0.22 + normalX * size * 0.03,
            centerY - dirY * size * 0.22 + normalY * size * 0.03,
            Math.max(0.26, size * 0.14),
            Math.max(0.22, size * 0.12),
            rotation - 0.68,
            new Color(255, 246, 229, 255),
            alpha * 0.16,
        );
    }

    private drawGardenPuzzleReplayDissolveShell(
        graphics: Graphics,
        rect: RectLayout,
        tileRadius: number,
        shellShiftX: number,
        shellShiftY: number,
        shellInset: number,
        shellAlpha: number,
        shellColor: Color,
        residualShellStrength: number,
        seedA: number,
        seedB: number,
    ): void {
        const shellX = rect.x + shellInset * 0.16 + shellShiftX * 0.54;
        const shellY = rect.y + shellInset * 0.14 + shellShiftY * 0.54;
        const shellWidth = Math.max(2, rect.width - shellInset * 0.44);
        const shellHeight = Math.max(2, rect.height - shellInset * 0.42);
        const dissolve = this.clamp01(0.22 + residualShellStrength * 1.02);
        const cols = 6;
        const rows = 6;
        const cellWidth = shellWidth / cols;
        const cellHeight = shellHeight / rows;
        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const seed = (row + 1) * 43 + (col + 1) * 59 + seedA * 13 + seedB * 17;
                const randA = ((seed * 19) % 97) / 96;
                const randB = ((seed * 23) % 89) / 88;
                const randC = ((seed * 31) % 83) / 82;
                const colProgress = cols <= 1 ? 0 : col / (cols - 1);
                const edgeDistance = Math.min(col, row, cols - 1 - col, rows - 1 - row);
                const perimeterBias = edgeDistance === 0 ? 0.54 : edgeDistance === 1 ? 0.18 : -0.16;
                const centerBias = edgeDistance === 0 ? 0 : edgeDistance === 1 ? 0.2 : 0.3;
                const directionalBias = this.lerp(-0.08, 0.24, colProgress);
                const keep = 1 - dissolve * (0.94 + centerBias) - randA * 0.52 + perimeterBias - directionalBias;
                if (keep <= 0.03) {
                    continue;
                }
                const fragmentAlpha = shellAlpha * (0.1 + Math.pow(keep, 1.08) * (edgeDistance === 0 ? 0.28 : 0.2));
                const drift = residualShellStrength * (0.16 + randB * 0.12);
                const driftX = shellWidth * drift * (0.12 + randA * 0.1 + colProgress * 0.22);
                const driftY = -shellHeight * drift * (0.08 + randC * 0.08);
                const pieceX = shellX + col * cellWidth + cellWidth * (0.12 + randA * 0.22) + driftX;
                const pieceY = shellY + row * cellHeight + cellHeight * (0.12 + randB * 0.22) + driftY;
                const pieceWidth = Math.max(1.2, cellWidth * (edgeDistance === 0 ? 0.64 : 0.48) * (0.72 + randB * 0.18));
                const pieceHeight = Math.max(1.1, cellHeight * (edgeDistance === 0 ? 0.62 : 0.44) * (0.72 + randC * 0.16));
                const pieceColor =
                    edgeDistance === 0
                        ? new Color(
                              Math.round(this.lerp(shellColor.r, 252, 0.18)),
                              Math.round(this.lerp(shellColor.g, 245, 0.18)),
                              Math.round(this.lerp(shellColor.b, 232, 0.14)),
                              255,
                          )
                        : shellColor;
                if ((seed + row + col) % 3 === 0) {
                    this.drawGardenPuzzleReplayShard(
                        graphics,
                        pieceX + pieceWidth / 2,
                        pieceY + pieceHeight / 2,
                        pieceWidth,
                        pieceHeight,
                        -0.46 + randC * 0.92,
                        pieceColor,
                        fragmentAlpha,
                    );
                } else {
                    this.fillRoundRect(
                        graphics,
                        pieceX,
                        pieceY,
                        pieceWidth,
                        pieceHeight,
                        Math.max(1, Math.min(pieceWidth, pieceHeight) * 0.18),
                        this.withAlpha(pieceColor, fragmentAlpha),
                        this.withAlpha(new Color(255, 246, 227, 255), fragmentAlpha * 0.18),
                    );
                }
            }
        }
        for (let fleck = 0; fleck < 12; fleck += 1) {
            const seed = (fleck + 1) * 67 + seedA * 19 + seedB * 23;
            const randA = ((seed * 17) % 97) / 96;
            const randB = ((seed * 29) % 89) / 88;
            const randC = ((seed * 37) % 83) / 82;
            const fade = this.clamp01(dissolve * 1.2 - randC * 0.36);
            const fleckAlpha = shellAlpha * (0.06 + Math.pow(fade, 1.12) * 0.14);
            if (fleckAlpha <= 0.01) {
                continue;
            }
            this.drawGardenPuzzleReplayShard(
                graphics,
                shellX + shellWidth * (0.12 + randA * 0.76) + shellWidth * residualShellStrength * 0.06,
                shellY + shellHeight * (0.12 + randB * 0.76) - shellHeight * residualShellStrength * 0.04,
                Math.max(1, shellWidth * (0.028 + randC * 0.014)),
                Math.max(1, shellHeight * (0.018 + randA * 0.01)),
                -0.5 + randB * 1,
                new Color(255, 245, 225, 255),
                fleckAlpha,
            );
        }
        const outlineAlpha = shellAlpha * (0.04 + (1 - dissolve) * 0.04);
        if (outlineAlpha > 0.012) {
            graphics.lineWidth = Math.max(0.7, Math.min(rect.width, rect.height) * 0.014);
            graphics.strokeColor = this.withAlpha(new Color(255, 244, 221, 255), outlineAlpha);
            graphics.roundRect(
                shellX,
                shellY,
                shellWidth,
                shellHeight,
                Math.max(1.4, tileRadius - shellInset * 0.18),
            );
            graphics.stroke();
        }
    }

    private drawGardenPuzzleReplayTileParticleField(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        blockColor: Color,
        flashStrength: number,
        fragmentStrength: number,
        seedA: number,
        seedB: number,
    ): void {
        const cols = 3;
        const rows = 3;
        const marginX = rect.width * 0.1;
        const marginY = rect.height * 0.1;
        const cellWidth = (rect.width - marginX * 2) / cols;
        const cellHeight = (rect.height - marginY * 2) / rows;
        const centerCol = (cols - 1) / 2;
        const centerRow = (rows - 1) / 2;
        const baseSize = Math.min(rect.width, rect.height);
        const burst = this.clamp01(fragmentStrength * 1.06 + replayState.releaseStrength * 0.22 + replayState.dustStrength * 0.16);
        const softParticleTint = new Color(
            Math.round(this.lerp(blockColor.r, 238, 0.3)),
            Math.round(this.lerp(blockColor.g, 231, 0.28)),
            Math.round(this.lerp(blockColor.b, 221, 0.24)),
            255,
        );
        const particleShadowTint = new Color(
            Math.round(this.lerp(blockColor.r, 188, 0.26)),
            Math.round(this.lerp(blockColor.g, 175, 0.24)),
            Math.round(this.lerp(blockColor.b, 160, 0.22)),
            255,
        );
        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const seed = (row + 1) * 37 + (col + 1) * 61 + seedA * 17 + seedB * 29;
                const randA = ((seed * 23) % 97) / 96;
                const randB = ((seed * 47) % 89) / 88;
                const randC = ((seed * 59) % 83) / 82;
                const colProgress = cols <= 1 ? 0 : col / (cols - 1);
                const rightLead = this.lerp(-0.02, 0.12, colProgress);
                const localBurst = this.clamp01(burst * 1.04 + rightLead - randA * 0.24);
                const scatter = this.easeOutCubic(this.clamp01((localBurst - 0.02) / 0.7));
                const carry = this.easeInOutCubic(this.clamp01((localBurst - 0.1 - randC * 0.03) / 0.78));
                const xRatio = centerCol === 0 ? 0 : (col - centerCol) / centerCol;
                const yRatio = centerRow === 0 ? 0 : (row - centerRow) / centerRow;
                const originX =
                    rect.x +
                    marginX +
                    ((col + 0.14 + randA * 0.72) / cols) * Math.max(1, rect.width - marginX * 2);
                const originY =
                    rect.y +
                    marginY +
                    ((row + 0.16 + randB * 0.68) / rows) * Math.max(1, rect.height - marginY * 2);
                const scatterX =
                    (xRatio * 0.34 + (randC - 0.5) * 0.56) * baseSize * (0.04 + randA * 0.032) * scatter;
                const scatterY =
                    ((yRatio - 0.42) * 0.24 + (randB - 0.5) * 0.34 - 0.16) * baseSize * (0.05 + randB * 0.03) * scatter;
                const wind = this.getGardenPuzzleReplayWindOffset(
                    seed,
                    baseSize,
                    carry,
                    0.18 + randB * 0.08,
                    0.02 + randA * 0.01,
                );
                const width = Math.max(2.2, cellWidth * (0.34 - randA * 0.06) * (0.78 + carry * 0.12));
                const height = Math.max(1.8, cellHeight * (0.3 - randB * 0.05) * (0.78 + carry * 0.14));
                const fade = this.clamp01((localBurst - 0.54 - randC * 0.06) / 0.46);
                const alpha = this.getGardenPuzzleReplayDebrisOpacity(
                    replayState,
                    fade,
                    0.44 + flashStrength * 0.04,
                    0.62,
                );
                if (alpha <= 0.02) {
                    continue;
                }
                const drawX = originX + scatterX + wind.x - width / 2;
                const drawY = originY + scatterY + wind.y - height / 2;
                const tint =
                    row < 2 || col < 2 || randC > 0.82
                        ? new Color(
                              Math.round(this.lerp(softParticleTint.r, 246, 0.08)),
                              Math.round(this.lerp(softParticleTint.g, 240, 0.08)),
                              Math.round(this.lerp(softParticleTint.b, 232, 0.08)),
                              255,
                          )
                        : softParticleTint;
                if (carry > 0.12 && ((row + col + seedA) % 2 === 0)) {
                    this.drawGardenPuzzleReplayWindTrail(
                        graphics,
                        originX,
                        originY,
                        drawX + width / 2,
                        drawY + height / 2,
                        new Color(240, 233, 221, 255),
                        alpha * 0.16,
                        Math.max(0.6, Math.min(width, height) * 0.12),
                    );
                }
                const shadowOffsetX = -wind.x * 0.06;
                const shadowOffsetY = Math.abs(wind.y) * 0.03;
                const shardTint =
                    randC > 0.78
                        ? new Color(
                              Math.round(this.lerp(tint.r, 248, 0.08)),
                              Math.round(this.lerp(tint.g, 242, 0.08)),
                              Math.round(this.lerp(tint.b, 234, 0.08)),
                              255,
                          )
                        : tint;
                this.drawGardenPuzzleReplayShard(
                    graphics,
                    drawX + width / 2 + shadowOffsetX,
                    drawY + height / 2 + shadowOffsetY,
                    width * 1.02,
                    height * 1.02,
                    -0.42 + randB * 0.84,
                    particleShadowTint,
                    alpha * 0.12,
                );
                this.drawGardenPuzzleReplayShard(
                    graphics,
                    drawX + width / 2,
                    drawY + height / 2,
                    width,
                    height,
                    -0.4 + randA * 0.8,
                    shardTint,
                    alpha * 0.84,
                );
            }
        }
    }

    private drawGardenPuzzleReplaySunwash(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        blockColor: Color,
        index: number,
    ): void {
        if (replayState.sunWashStrength <= 0.015) {
            return;
        }
        const seedA = ((index + 5) * 11) % 7;
        const sweepProgress = this.easeInOutCubic(
            this.clamp01(
                (replayState.presence - GARDEN_PUZZLE_REPLAY_PHASES.sunwash.start) /
                    Math.max(
                        0.001,
                        GARDEN_PUZZLE_REPLAY_PHASES.release.start + GARDEN_PUZZLE_REPLAY_PHASES.release.duration * 0.92 - GARDEN_PUZZLE_REPLAY_PHASES.sunwash.start,
                    ),
            ),
        );
        const sweepHeight = Math.max(6, rect.height * 0.18);
        const sweepY = rect.y - rect.height * 0.16 + sweepProgress * rect.height * 1.24;
        const warmColor = new Color(
            Math.round(this.lerp(blockColor.r, 255, 0.56)),
            Math.round(this.lerp(blockColor.g, 244, 0.5)),
            Math.round(this.lerp(blockColor.b, 213, 0.44)),
            255,
        );
        const flashAlpha = replayState.sunWashStrength * (0.24 + replayState.pauseStrength * 0.12);
        const left = rect.x + rect.width * 0.16;
        const right = rect.x + rect.width * 0.84;
        const slant = rect.width * (0.14 + seedA * 0.012);
        graphics.lineWidth = Math.max(1.6, Math.min(rect.width, rect.height) * 0.03);
        graphics.strokeColor = this.withAlpha(warmColor, flashAlpha * 0.92);
        graphics.moveTo(left + slant * 0.18, sweepY + sweepHeight * 0.34);
        graphics.lineTo(right + slant * 0.82, sweepY - sweepHeight * 0.28);
        graphics.stroke();
        this.drawGardenPuzzleReplayShard(
            graphics,
            left + rect.width * 0.12,
            sweepY + sweepHeight * 0.08,
            Math.max(2.4, rect.width * 0.12),
            Math.max(1.8, rect.height * 0.04),
            -0.52,
            new Color(255, 246, 224, 255),
            flashAlpha * 0.42,
        );
        if (replayState.sunWashStrength > 0.05) {
            this.drawSparkleGlyph(
                graphics,
                rect.x + rect.width * (0.26 + seedA * 0.015),
                Math.max(rect.y + rect.height * 0.18, sweepY - rect.height * 0.08),
                Math.max(1.8, Math.min(rect.width, rect.height) * 0.08),
                new Color(255, 246, 221, 255),
                replayState.sunWashStrength * (0.04 + replayState.pauseStrength * 0.03),
            );
        }
    }

    private drawGardenPuzzleReplaySunBeam(
        graphics: Graphics,
        rect: RectLayout,
        topY: number,
        replayState: GardenPuzzleReplayPieceState,
    ): void {
        const beamStrength = replayState.pauseStrength * 0.16 + replayState.sunWashStrength * 0.28 + replayState.releaseStrength * 0.16;
        if (beamStrength <= 0.02) {
            return;
        }
        const impactX = rect.x + rect.width * 0.5;
        const impactY = rect.y + rect.height * 0.36;
        const impactRadius = Math.min(rect.width, rect.height) * 0.12;
        [
            { scale: 1.86, alpha: 0.05 },
            { scale: 1.34, alpha: 0.1 },
            { scale: 0.88, alpha: 0.16 },
        ].forEach((ring) => {
            graphics.fillColor = this.withAlpha(new Color(255, 246, 221, 255), beamStrength * ring.alpha);
            graphics.circle(impactX, impactY, impactRadius * ring.scale);
            graphics.fill();
        });
        this.drawGardenPuzzleReplayShard(
            graphics,
            impactX,
            impactY,
            Math.max(1.8, impactRadius * 0.62),
            Math.max(1.2, impactRadius * 0.18),
            -0.28,
            new Color(255, 247, 232, 255),
            beamStrength * 0.24,
        );
        this.drawGardenPuzzleReplayShard(
            graphics,
            impactX + rect.width * 0.05,
            impactY - rect.height * 0.02,
            Math.max(1.2, impactRadius * 0.34),
            Math.max(0.9, impactRadius * 0.12),
            0.46,
            new Color(248, 230, 196, 255),
            beamStrength * 0.14,
        );
    }

    private drawGardenPuzzleReplayCracks(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        blockColor: Color,
        index: number,
    ): void {
        const crackColor = new Color(
            Math.round(this.lerp(blockColor.r, 244, 0.4)),
            Math.round(this.lerp(blockColor.g, 236, 0.34)),
            Math.round(this.lerp(blockColor.b, 226, 0.28)),
            Math.round(82 * replayState.crackAlpha),
        );
        const seedA = ((index + 1) * 13) % 7;
        const seedB = ((index + 1) * 17) % 7;
        const centerX = rect.x + rect.width / 2;
        const centerY = rect.y + rect.height / 2;
        graphics.lineWidth = Math.max(0.55, Math.min(rect.width, rect.height) * 0.009);
        graphics.strokeColor = crackColor;
        graphics.moveTo(rect.x + rect.width * (0.16 + seedA * 0.016), rect.y + rect.height * 0.68);
        graphics.bezierCurveTo(
            rect.x + rect.width * (0.3 + seedB * 0.012),
            rect.y + rect.height * 0.78,
            centerX - rect.width * 0.06,
            centerY + rect.height * 0.06,
            centerX + rect.width * (0.08 + seedA * 0.01),
            centerY - rect.height * 0.08,
        );
        graphics.stroke();
        graphics.lineWidth = Math.max(0.42, Math.min(rect.width, rect.height) * 0.007);
        graphics.moveTo(rect.x + rect.width * (0.26 + seedB * 0.012), rect.y + rect.height * 0.36);
        graphics.bezierCurveTo(
            centerX - rect.width * 0.1,
            centerY + rect.height * 0.02,
            centerX + rect.width * 0.02,
            centerY - rect.height * 0.04,
            rect.x + rect.width * (0.72 - seedA * 0.014),
            rect.y + rect.height * 0.24,
        );
        graphics.stroke();
        graphics.moveTo(centerX - rect.width * 0.04, centerY + rect.height * 0.18);
        graphics.bezierCurveTo(
            centerX - rect.width * 0.1,
            centerY + rect.height * 0.06,
            centerX - rect.width * 0.02,
            centerY - rect.height * 0.04,
            centerX + rect.width * (0.06 + seedB * 0.008),
            centerY - rect.height * 0.16,
        );
        graphics.stroke();
    }

    private drawGardenPuzzleReplayDust(
        graphics: Graphics,
        rect: RectLayout,
        replayState: GardenPuzzleReplayPieceState,
        blockColor: Color,
        index: number,
    ): void {
        const centerX = rect.x + rect.width / 2;
        const centerY = rect.y + rect.height / 2;
        const baseSize = Math.min(rect.width, rect.height);
        const burstStrength = replayState.releaseStrength * 0.42 + replayState.dustStrength * 0.98 + replayState.dissolveStrength * 0.26;
        const softDust = new Color(
            Math.round(this.lerp(blockColor.r, 234, 0.28)),
            Math.round(this.lerp(blockColor.g, 228, 0.26)),
            Math.round(this.lerp(blockColor.b, 220, 0.22)),
            255,
        );
        const warmDust = new Color(
            Math.round(this.lerp(blockColor.r, 244, 0.16)),
            Math.round(this.lerp(blockColor.g, 238, 0.14)),
            Math.round(this.lerp(blockColor.b, 230, 0.12)),
            255,
        );
        const dustShadow = new Color(
            Math.round(this.lerp(blockColor.r, 196, 0.18)),
            Math.round(this.lerp(blockColor.g, 184, 0.16)),
            Math.round(this.lerp(blockColor.b, 170, 0.14)),
            255,
        );
        for (let shard = 0; shard < 4; shard += 1) {
            const seed = index * 37 + shard * 23;
            const anchorX = centerX + ((((seed % 5) - 2) / 2) * baseSize * 0.18);
            const anchorY = centerY + ((((seed >> 1) % 5) - 2) / 2) * baseSize * 0.12;
            const kick = this.easeOutCubic(this.clamp01((burstStrength * 1.04 - shard * 0.074) * 1.02));
            const carry = this.easeInOutCubic(this.clamp01((burstStrength * 1.08 - shard * 0.056 - 0.03) / 0.96));
            const kickX = ((((seed % 7) - 3) / 3) * baseSize * (0.04 + shard * 0.008)) * kick;
            const kickY = -baseSize * (0.05 + shard * 0.007) * kick;
            const wind = this.getGardenPuzzleReplayWindOffset(seed, baseSize, carry, 0.3 + shard * 0.032, 0.028 + shard * 0.002);
            const px = anchorX + kickX + wind.x;
            const py = anchorY + kickY + wind.y;
            const width = Math.max(3.2, baseSize * (0.14 - shard * 0.014) * (0.74 + burstStrength * 0.2));
            const height = Math.max(2.4, width * (shard % 2 === 0 ? 0.54 : 0.74));
            const fade = this.clamp01((carry - 0.82) / 0.48);
            const alpha = this.getGardenPuzzleReplayDebrisOpacity(replayState, fade, 0.52, 0.82);
            if (carry > 0.06) {
                this.drawGardenPuzzleReplayWindTrail(
                    graphics,
                    anchorX,
                    anchorY,
                    px,
                    py,
                    warmDust,
                    alpha * 0.12,
                    Math.max(0.9, width * 0.1),
                );
            }
            const shardRotation = -0.38 + (seed % 7) * 0.12;
            this.drawGardenPuzzleReplayShard(
                graphics,
                px + width * 0.08,
                py + height * 0.08,
                width * 1.02,
                height * 1.02,
                shardRotation,
                dustShadow,
                alpha * 0.1,
            );
            this.drawGardenPuzzleReplayShard(
                graphics,
                px,
                py,
                width * 1.04,
                height * 1.02,
                shardRotation,
                shard % 2 === 0 ? warmDust : softDust,
                alpha * 0.78,
            );
        }
        for (let shard = 0; shard < 4; shard += 1) {
            const seed = index * 31 + shard * 19;
            const carry = this.easeInOutCubic(this.clamp01((burstStrength * 1.08 - shard * 0.058 - 0.03) / 0.98));
            const driftBaseX = ((((seed % 5) - 2) / 2) * baseSize * 0.06) * (0.4 + carry * 0.6);
            const driftBaseY = ((((seed >> 1) % 5) - 2) / 2) * baseSize * 0.04;
            const wind = this.getGardenPuzzleReplayWindOffset(seed + 11, baseSize, carry, 0.22 + shard * 0.024, 0.018 + shard * 0.0018);
            const px = centerX + driftBaseX + wind.x;
            const py = centerY + driftBaseY + wind.y;
            const width = Math.max(1.6, baseSize * (0.066 - shard * 0.004) * (0.72 + burstStrength * 0.18));
            const height = Math.max(1.2, width * (shard % 3 === 0 ? 0.42 : shard % 2 === 0 ? 0.58 : 0.76));
            const fade = this.clamp01((carry - 0.8) / 0.42);
            const alpha = this.getGardenPuzzleReplayDebrisOpacity(replayState, fade, 0.22, 0.62);
            if (carry > 0.08 && shard % 2 === 0) {
                this.drawGardenPuzzleReplayWindTrail(
                    graphics,
                    centerX + driftBaseX * 0.3,
                    centerY + driftBaseY * 0.3,
                    px,
                    py,
                    warmDust,
                    alpha * 0.08,
                    Math.max(0.6, width * 0.08),
                );
            }
            const shardRotation = -0.52 + (seed % 7) * 0.14;
            this.drawGardenPuzzleReplayShard(
                graphics,
                px + width * 0.08,
                py + height * 0.08,
                width * 1.04,
                height * 1.04,
                shardRotation,
                dustShadow,
                alpha * 0.08,
            );
            this.drawGardenPuzzleReplayShard(
                graphics,
                px,
                py,
                width * 1.03,
                height * 1.01,
                shardRotation,
                shard % 3 === 0 ? warmDust : softDust,
                alpha * 0.72,
            );
        }
        for (let speck = 0; speck < 6; speck += 1) {
            const seed = index * 43 + speck * 23;
            const carry = this.easeInOutCubic(this.clamp01((replayState.dissolveStrength * 1.14 - speck * 0.03 + 0.28) / 1));
            const wind = this.getGardenPuzzleReplayWindOffset(seed + 29, baseSize, carry, 0.14 + speck * 0.018, 0.02 + speck * 0.0018);
            const px = centerX + ((((seed % 5) - 2) / 2) * baseSize * 0.05) + wind.x;
            const py = centerY - baseSize * 0.04 + ((((seed >> 1) % 5) - 2) / 2) * baseSize * 0.03 + wind.y;
            const fade = this.clamp01((carry - 0.82) / 0.38);
            const alpha = this.getGardenPuzzleReplayDebrisOpacity(replayState, fade, 0.16, 0.5);
            if (carry > 0.06) {
                this.drawGardenPuzzleReplayWindTrail(
                    graphics,
                    centerX,
                    centerY,
                    px,
                    py,
                    warmDust,
                    alpha * 0.08,
                    Math.max(0.48, baseSize * 0.014),
                );
            }
            this.drawGardenPuzzleReplayShard(
                graphics,
                px,
                py,
                Math.max(1.2, baseSize * (0.032 - speck * 0.003)),
                Math.max(1.1, baseSize * (0.018 - speck * 0.0016)),
                -0.6 + speck * 0.16,
                new Color(236, 228, 216, 255),
                alpha * 0.72,
            );
        }
    }

    private getGardenPuzzleReplayGoldResidueOpacity(
        replayState: GardenPuzzleReplayPieceState,
        carry: number,
        fade: number,
        density: number,
    ): number {
        const surfaceLife = this.clamp01((replayState.coverOpacity - 0.12) / 0.24);
        const burstLife = Math.max(
            surfaceLife * 0.92,
            replayState.releaseStrength * 0.42 + replayState.sunWashStrength * 0.12,
        );
        const carryLife = 1 - this.clamp01((carry - 0.72) / 0.16);
        const lateFade = this.clamp01((replayState.dissolveStrength - 0.34) / 0.14);
        return this.clamp01(burstLife * carryLife * (1 - lateFade)) * (0.012 + Math.pow(1 - fade, 1.8) * density);
    }

    private getGardenPuzzleReplayDebrisOpacity(
        replayState: GardenPuzzleReplayPieceState,
        fade: number,
        density: number,
        lingerBias: number,
    ): number {
        const bodyFade = replayState.coverOpacity * (0.9 - lingerBias * 0.08);
        const carriedDust =
            replayState.releaseStrength * (0.24 + lingerBias * 0.08) +
            replayState.dustStrength * (0.52 + lingerBias * 0.12);
        const residueLife = Math.max(
            bodyFade,
            carriedDust,
            replayState.dustStrength * (0.62 + lingerBias * 0.14),
            replayState.dissolveStrength * (0.26 + lingerBias * 0.12),
            replayState.releaseStrength * (0.14 + lingerBias * 0.05) + replayState.dustStrength * (0.2 + lingerBias * 0.08),
        );
        const lateFade = this.clamp01(
            (replayState.dissolveStrength - (0.94 + lingerBias * 0.02)) / Math.max(0.18, 0.4 - lingerBias * 0.04),
        );
        return this.clamp01(residueLife * (1 - lateFade * 0.88)) * (0.05 + Math.pow(1 - fade, 1.28) * density);
    }

    private getGardenPuzzleReplayWindOffset(
        seed: number,
        baseSize: number,
        progress: number,
        driftScale: number,
        swayScale: number,
    ): { x: number; y: number } {
        const travel = this.easeOutCubic(this.clamp01(progress));
        const surge = this.easeOutCubic(this.clamp01((progress - 0.04) / 0.66));
        const lift = this.easeInOutCubic(this.clamp01((progress - 0.08) / 0.92));
        const tail = this.easeInOutCubic(this.clamp01((progress - 0.42) / 0.58));
        const glide = this.easeInOutCubic(this.clamp01((progress - 0.6) / 0.4));
        const gust = 0.82 + (((seed * 17) % 13) / 12) * 0.44;
        const liftBias = 0.7 + (((seed * 13) % 7) / 6) * 0.24;
        const bend = ((((seed * 29) % 9) - 4) / 4) * 0.92;
        const driftX = baseSize * driftScale * gust * (0.24 + surge * 0.42 + travel * 0.96 + tail * 0.62 + glide * 0.32);
        const driftY = -baseSize * driftScale * liftBias * (0.16 + lift * 0.94 + tail * 0.28 + glide * 0.14);
        const curlAmp = baseSize * swayScale * (0.76 + lift * 1 + tail * 0.44 + glide * 0.18);
        const curlPhase = progress * Math.PI * (1.22 + (((seed * 19) % 5) * 0.08)) + seed * 0.37;
        const swayX = Math.sin(curlPhase) * curlAmp + bend * baseSize * swayScale * 0.72 * Math.sin(progress * Math.PI * 1.06);
        const swayY =
            Math.cos(curlPhase * 0.82) * curlAmp * 0.34 -
            Math.abs(bend) * baseSize * swayScale * 0.2 * Math.sin(progress * Math.PI * 0.82);
        return {
            x: driftX + swayX,
            y: driftY + swayY,
        };
    }

    private drawGardenPuzzleReplayDriftGhosts(
        graphics: Graphics,
        fromX: number,
        fromY: number,
        toX: number,
        toY: number,
        width: number,
        height: number,
        rotation: number,
        color: Color,
        alpha: number,
    ): void {
        if (alpha <= 0.006) {
            return;
        }
        const deltaX = toX - fromX;
        const deltaY = toY - fromY;
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        if (distance <= 1.2) {
            return;
        }
        const directionX = deltaX / distance;
        const directionY = deltaY / distance;
        const normalX = -directionY;
        const normalY = directionX;
        for (let index = 0; index < 4; index += 1) {
            const t = 0.32 + index * 0.16;
            const tailBias = 1 - index / 4;
            const centerX =
                fromX +
                deltaX * t -
                directionX * width * (0.18 + index * 0.08) +
                normalX * width * (0.04 + index * 0.014);
            const centerY =
                fromY +
                deltaY * t -
                directionY * height * (0.1 + index * 0.036) +
                normalY * height * (0.02 + index * 0.01);
            const ghostColor = new Color(
                Math.round(this.lerp(color.r, 255, 0.34 + index * 0.08)),
                Math.round(this.lerp(color.g, 248, 0.28 + index * 0.06)),
                Math.round(this.lerp(color.b, 236, 0.2 + index * 0.04)),
                255,
            );
            this.drawGardenPuzzleReplayShard(
                graphics,
                centerX,
                centerY,
                Math.max(1.3, width * (0.86 - index * 0.13)),
                Math.max(0.9, height * (0.78 - index * 0.1)),
                rotation,
                ghostColor,
                alpha * (0.78 - (1 - tailBias) * 0.16),
            );
        }
    }

    private drawGardenPuzzleReplayWindTrail(
        graphics: Graphics,
        fromX: number,
        fromY: number,
        toX: number,
        toY: number,
        color: Color,
        alpha: number,
        lineWidth: number,
    ): void {
        if (alpha <= 0.002) {
            return;
        }
        const deltaX = toX - fromX;
        const deltaY = toY - fromY;
        const ctrl1X = fromX + deltaX * 0.28 - deltaY * 0.14;
        const ctrl1Y = fromY + deltaY * 0.18 + deltaX * 0.04;
        const ctrl2X = fromX + deltaX * 0.76 - deltaY * 0.08;
        const ctrl2Y = fromY + deltaY * 0.82 - deltaX * 0.03;
        const strokePass = (width: number, strokeAlpha: number, colorMix: number): void => {
            graphics.lineWidth = width;
            graphics.strokeColor = this.withAlpha(
                new Color(
                    Math.round(this.lerp(color.r, 255, colorMix)),
                    Math.round(this.lerp(color.g, 248, colorMix * 0.9)),
                    Math.round(this.lerp(color.b, 232, colorMix * 0.82)),
                    255,
                ),
                strokeAlpha,
            );
            graphics.moveTo(fromX, fromY);
            graphics.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, toX, toY);
            graphics.stroke();
        };
        strokePass(Math.max(0.56, lineWidth * 1.8), alpha * 0.12, 0.32);
        strokePass(Math.max(0.42, lineWidth * 1.16), alpha * 0.24, 0.18);
        strokePass(Math.max(0.28, lineWidth * 0.72), alpha * 0.46, 0.06);
    }

    private drawGardenPuzzleReplayShard(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        width: number,
        height: number,
        rotation: number,
        color: Color,
        alpha: number,
    ): void {
        if (alpha <= 0.002 || width <= 0.1 || height <= 0.1) {
            return;
        }
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);
        const halfW = width / 2;
        const halfH = height / 2;
        const corners = [
            { x: -halfW, y: -halfH * 0.72 },
            { x: halfW * 0.92, y: -halfH },
            { x: halfW, y: halfH * 0.62 },
            { x: -halfW * 0.86, y: halfH },
        ].map((point) => ({
            x: centerX + point.x * cos - point.y * sin,
            y: centerY + point.x * sin + point.y * cos,
        }));
        graphics.fillColor = this.withAlpha(color, alpha);
        graphics.moveTo(corners[0].x, corners[0].y);
        for (let index = 1; index < corners.length; index += 1) {
            graphics.lineTo(corners[index].x, corners[index].y);
        }
        graphics.close();
        graphics.fill();
    }

    private drawGardenPuzzleVerticalSeam(
        graphics: Graphics,
        x: number,
        yBottom: number,
        yTop: number,
        direction: number,
        notchRadius: number,
    ): void {
        const centerY = (yBottom + yTop) / 2;
        const depth = notchRadius * 0.78 * direction;
        graphics.moveTo(x, yBottom);
        graphics.lineTo(x, centerY - notchRadius * 1.38);
        graphics.bezierCurveTo(
            x,
            centerY - notchRadius * 0.82,
            x + depth,
            centerY - notchRadius * 1.05,
            x + depth,
            centerY,
        );
        graphics.bezierCurveTo(
            x + depth,
            centerY + notchRadius * 1.05,
            x,
            centerY + notchRadius * 0.82,
            x,
            centerY + notchRadius * 1.38,
        );
        graphics.lineTo(x, yTop);
        graphics.stroke();
    }

    private drawGardenPuzzleHorizontalSeam(
        graphics: Graphics,
        y: number,
        xLeft: number,
        xRight: number,
        direction: number,
        notchRadius: number,
    ): void {
        const centerX = (xLeft + xRight) / 2;
        const depth = notchRadius * 0.78 * direction;
        graphics.moveTo(xLeft, y);
        graphics.lineTo(centerX - notchRadius * 1.38, y);
        graphics.bezierCurveTo(
            centerX - notchRadius * 0.82,
            y,
            centerX - notchRadius * 1.05,
            y + depth,
            centerX,
            y + depth,
        );
        graphics.bezierCurveTo(
            centerX + notchRadius * 1.05,
            y + depth,
            centerX + notchRadius * 0.82,
            y,
            centerX + notchRadius * 1.38,
            y,
        );
        graphics.lineTo(xRight, y);
        graphics.stroke();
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

    private ensureGardenPuzzleRoot(): Node | null {
        if (!this.isComponentAlive()) {
            return null;
        }

        const roots = this.ensureGardenHeroArtworkRoots();
        const parent = roots?.content ?? this.getGardenHeroArtworkHost();
        if (!this.isNodeAvailable(parent)) {
            return null;
        }

        const renderCache = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null);
        if (!this.isNodeAvailable(renderCache.puzzleRoot)) {
            renderCache.puzzleRoot = null;
        }
        if (!renderCache.puzzleRoot) {
            const root = new Node('GardenPuzzleRoot');
            root.layer = parent.layer;
            root.parent = parent;
            root.addComponent(UITransform);
            renderCache.puzzleRoot = root;
        }

        if (renderCache.puzzleRoot.parent !== parent) {
            renderCache.puzzleRoot.layer = parent.layer;
            renderCache.puzzleRoot.parent = parent;
        }
        renderCache.puzzleRoot.setSiblingIndex(this.getDawnYardLayerOrder('houseLine') + 1);
        return renderCache.puzzleRoot;
    }

    private ensureGardenPuzzlePieceNode(pieceIndex: number, frame: SpriteFrame): Node | null {
        if (!this.isComponentAlive()) {
            return null;
        }

        const puzzleRoot = this.ensureGardenPuzzleRoot();
        if (!this.isNodeAvailable(puzzleRoot)) {
            return null;
        }

        const renderCache = this.getGardenThemeRenderCache(this.runtime?.gardenPage.themeId ?? null);
        const existingNode = renderCache.puzzlePieceNodes[pieceIndex] ?? null;
        if (this.isNodeAvailable(existingNode)) {
            const spriteNode = existingNode.getChildByName('Sprite');
            const sprite = spriteNode?.getComponent(Sprite) ?? null;
            sprite && (sprite.spriteFrame = frame);
            if (existingNode.parent !== puzzleRoot) {
                existingNode.layer = puzzleRoot.layer;
                existingNode.parent = puzzleRoot;
            }
            return existingNode;
        }

        const node = new Node(`GardenPuzzlePiece${pieceIndex + 1}`);
        node.layer = puzzleRoot.layer;
        node.parent = puzzleRoot;
        node.addComponent(UITransform);
        const mask = node.addComponent(Mask);
        mask.type = Mask.Type.GRAPHICS_RECT;

        const spriteNode = new Node('Sprite');
        spriteNode.layer = node.layer;
        spriteNode.parent = node;
        spriteNode.addComponent(UITransform);
        spriteNode.addComponent(UIOpacity);
        const sprite = spriteNode.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;

        renderCache.puzzlePieceNodes[pieceIndex] = node;
        return node;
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

    private lerp(from: number, to: number, t: number): number {
        return from + (to - from) * this.clamp01(t);
    }

    private mixColor(from: Color, to: Color, t: number): Color {
        return new Color(
            Math.round(this.lerp(from.r, to.r, t)),
            Math.round(this.lerp(from.g, to.g, t)),
            Math.round(this.lerp(from.b, to.b, t)),
            Math.round(this.lerp(from.a, to.a, t)),
        );
    }

    private easeOutCubic(value: number): number {
        const t = this.clamp01(value);
        return 1 - Math.pow(1 - t, 3);
    }

    private easeInOutCubic(value: number): number {
        const t = this.clamp01(value);
        return t < 0.5 ? 4 * Math.pow(t, 3) : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
        titleTopInset: number;
        titleHeight: number;
        frameRect: RectLayout;
        frameTopInset: number;
        artRect: RectLayout;
        actionX: number;
        actionRowY: number;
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
        const titleTopInset = isGardenPage ? 0 : 0;
        const titleHeight = isGardenPage ? 0 : 0;
        const actionHeight = isGardenPage ? 0 : 28 * unit;
        const actionTopInset = isGardenPage ? 0 : 14 * unit;
        const frameTopInset = isGardenPage ? 0 : 0;
        const artTop = isGardenPage ? 14 * unit : 104 * unit;
        const progressRowHeight = isGardenPage ? 40 * unit : 46 * unit;
        const progressGap = isGardenPage ? 10 * unit : 14 * unit;
        const progressLabelGap = isGardenPage ? 22 * unit : 16 * unit;
        const progressBarHeight = isGardenPage ? 8 * unit : 9 * unit;
        const heroBottomInset = isGardenPage ? 22 * unit : 22 * unit;
        const fixedBottomUsage =
            progressGap + progressRowHeight + progressLabelGap + progressBarHeight + heroBottomInset;
        const frameHeight = Math.max(1, size.height - frameTopInset);
        const artHeight = isGardenPage
            ? Math.max(336 * unit, frameHeight - artTop - fixedBottomUsage)
            : 196 * unit;
        const frameRect: RectLayout = {
            x: -size.width / 2,
            y: -size.height / 2,
            width: size.width,
            height: frameHeight,
        };
        const artRect: RectLayout = {
            x: frameRect.x + 14 * unit,
            y: frameRect.y + frameRect.height - artTop - artHeight,
            width: size.width - 28 * unit,
            height: artHeight,
        };
        const progressBarWidth = artRect.width - (isGardenPage ? 82 * unit : 86 * unit) - 10 * unit;
        const progressRowY = artRect.y - progressGap - progressRowHeight;
        const progressBarY = progressRowY - progressLabelGap;
        const actionRowY = size.height / 2 - actionTopInset - Math.max(1, actionHeight);
        return {
            unit,
            titleTopInset,
            titleHeight,
            frameRect,
            frameTopInset,
            artRect,
            actionX: size.width / 2 - (isGardenPage ? 80 * unit : 84 * unit),
            actionRowY,
            replayY: actionRowY,
            showcaseY: size.height / 2 - (actionTopInset + (isGardenPage ? 28 * unit : 30 * unit)) - actionHeight,
            progressRowY,
            progressRowHeight,
            progressBarY,
            bottleX: artRect.x + progressBarWidth + 10 * unit,
            bottleY: progressRowY + progressRowHeight - (isGardenPage ? 64 * unit : 68 * unit),
            bottleWidth: isGardenPage ? 82 * unit : 86 * unit,
            bottleHeight: isGardenPage ? 64 * unit : 68 * unit,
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
        const nextProgressIndex = this.runtime.gardenPage.nodeSummaries.findIndex((entry) => entry.next);
        if (nextProgressIndex < 0) {
            return null;
        }
        const showcaseIndex = this.mapGardenProgressIndexToShowcaseIndex(nextProgressIndex, this.runtime.gardenPage);
        const key = this.getResolvedGardenThemeAssetBundle(this.runtime.gardenPage.themeId).manifest.showcaseElementOrder[showcaseIndex] ?? null;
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
            this.drawGardenLightingRewardFx(graphics);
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
        this.drawGardenLightingRewardFx(graphics);
    }

    private triggerGardenLightingRewardFx(reward: { stamina: number; coins: number } | null): void {
        if (!this.gardenHeroRoot || !reward || (reward.stamina <= 0 && reward.coins <= 0)) {
            return;
        }
        const size = this.getNodeSize(this.gardenHeroRoot);
        const layout = this.getGardenHeroPrototypeLayout(size);
        const artRect = layout.artRect;
        const startX = artRect.x + artRect.width * 0.5;
        const startY = artRect.y + artRect.height * 0.34;
        const now = Date.now();
        const items: Array<{ kind: 'stamina' | 'coins'; amount: number; endX: number; endY: number }> = [];
        if (reward.stamina > 0) {
            items.push({
                kind: 'stamina',
                amount: reward.stamina,
                endX: artRect.x + artRect.width * 0.36,
                endY: artRect.y + artRect.height * 0.16,
            });
        }
        if (reward.coins > 0) {
            items.push({
                kind: 'coins',
                amount: reward.coins,
                endX: artRect.x + artRect.width * 0.64,
                endY: artRect.y + artRect.height * 0.16,
            });
        }
        this.gardenLightingRewardFx = items.map((item, index) => ({
            kind: item.kind,
            amount: item.amount,
            startX: startX + (index - (items.length - 1) / 2) * 16 * layout.unit,
            startY,
            endX: item.endX,
            endY: item.endY,
            startedAt: now + index * 130,
            durationMs: 980,
            seed: now * 0.001 + index * 0.67,
        }));
    }

    private drawGardenLightingRewardFx(graphics: Graphics): void {
        if (!this.gardenHeroRoot || this.gardenLightingRewardFx.length === 0) {
            return;
        }
        const now = Date.now();
        let activeCount = 0;
        this.gardenLightingRewardFx.forEach((fx) => {
            const rawT = (now - fx.startedAt) / fx.durationMs;
            if (rawT < 0) {
                activeCount += 1;
                return;
            }
            if (rawT > 1) {
                return;
            }
            activeCount += 1;
            const t = this.clamp01(rawT);
            const rise = Math.sin(t * Math.PI) * 32;
            const drift = Math.sin(t * Math.PI * 1.4 + fx.seed) * 8;
            const x = this.lerp(fx.startX, fx.endX, this.easeOutCubic(t)) + drift;
            const y = this.lerp(fx.startY, fx.endY, this.easeOutCubic(t)) - rise;
            const alpha = t < 0.76 ? 1 : this.clamp01((1 - t) / 0.24);
            const scale = 1 + Math.sin(Math.min(1, t / 0.28) * Math.PI) * 0.18;
            const iconRadius = (fx.kind === 'stamina' ? 8 : 7) * scale;
            graphics.fillColor = this.withAlpha(fx.kind === 'stamina' ? new Color(255, 195, 198, 255) : new Color(255, 232, 142, 255), alpha * 0.42);
            graphics.circle(x - 18, y, iconRadius * 1.42);
            graphics.fill();
            if (fx.kind === 'stamina') {
                this.drawRewardHeartGlyph(graphics, x - 18, y, iconRadius, alpha);
            } else {
                this.drawRewardCoinGlyph(graphics, x - 18, y, iconRadius, alpha);
            }
            graphics.strokeColor = this.withAlpha(fx.kind === 'stamina' ? new Color(219, 86, 92, 255) : new Color(218, 151, 34, 255), alpha * 0.78);
            graphics.lineWidth = Math.max(1.2, iconRadius * 0.18);
            graphics.moveTo(x - 3, y);
            graphics.lineTo(x + 5, y);
            graphics.moveTo(x + 1, y - 4);
            graphics.lineTo(x + 1, y + 4);
            graphics.stroke();
        });
        if (activeCount === 0) {
            this.gardenLightingRewardFx = [];
        }
    }

    private drawRewardHeartGlyph(graphics: Graphics, centerX: number, centerY: number, size: number, alpha: number): void {
        graphics.fillColor = this.withAlpha(new Color(255, 120, 130, 255), alpha);
        graphics.circle(centerX - size * 0.38, centerY + size * 0.18, size * 0.42);
        graphics.circle(centerX + size * 0.38, centerY + size * 0.18, size * 0.42);
        graphics.moveTo(centerX - size * 0.78, centerY + size * 0.12);
        graphics.lineTo(centerX, centerY - size * 0.88);
        graphics.lineTo(centerX + size * 0.78, centerY + size * 0.12);
        graphics.close();
        graphics.fill();
        graphics.fillColor = this.withAlpha(new Color(255, 237, 232, 255), alpha * 0.7);
        graphics.circle(centerX - size * 0.22, centerY + size * 0.28, size * 0.13);
        graphics.fill();
    }

    private drawRewardCoinGlyph(graphics: Graphics, centerX: number, centerY: number, size: number, alpha: number): void {
        graphics.fillColor = this.withAlpha(new Color(255, 211, 94, 255), alpha);
        graphics.circle(centerX, centerY, size * 0.86);
        graphics.fill();
        graphics.strokeColor = this.withAlpha(new Color(214, 143, 34, 255), alpha);
        graphics.lineWidth = Math.max(1, size * 0.18);
        graphics.circle(centerX, centerY, size * 0.86);
        graphics.stroke();
        graphics.fillColor = this.withAlpha(new Color(255, 242, 153, 255), alpha * 0.82);
        graphics.circle(centerX - size * 0.18, centerY + size * 0.18, size * 0.24);
        graphics.fill();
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
        const unit = Math.min(size.width / 357, size.height / 78);
        const gap = 8 * unit;
        const inset = 0;
        const cardWidth = (size.width - gap * 2) / 3;
        const cardHeight = size.height;
            const unlockedSlotCount = Math.max(1, this.runtime.codex.unlockedQueueSlotCount);
            let cursor = -size.width / 2 + inset;
            Array.from({ length: 3 }, (_, index) => index).forEach((index) => {
                const rect = {
                    x: cursor + size.width / 2,
                    y: 0,
                    width: cardWidth,
                    height: cardHeight,
                };
                const displaySlot = this.getGardenDisplaySlotEntry(index);
                const entry = displaySlot.entry;
                const unlocked =
                    displaySlot.queueSlotIndex === null
                        ? true
                        : displaySlot.queueSlotIndex < unlockedSlotCount;
                const active = displaySlot.active;
                const state: GardenThemeRect['state'] = !unlocked ? 'locked' : displaySlot.state;
                this.drawGardenQueueSlotCard(graphics, size, rect, index, entry, state);
                this.gardenThemeRects.push({
                    index,
                    queueSlotIndex: displaySlot.queueSlotIndex,
                    rect,
                    unlocked,
                    cardId: entry?.cardId ?? null,
                    active,
                    state,
                });
                cursor += cardWidth + gap;
            });
            this.tabRects = [];
            return;
        }

        if (this.runtime.currentPage === 'codex') {
            const unit = Math.min(size.width / 357, size.height / 38);
            const tabWidth = size.width;
            const tabHeight = 38 * unit;
            this.codexTabRects = [];
            const x = -size.width / 2;
            this.fillRoundRect(
                graphics,
                x,
                -tabHeight / 2,
                tabWidth,
                tabHeight,
                19 * unit,
                new Color(255, 241, 204, 255),
                new Color(223, 197, 116, 228),
            );
            this.codexTabRects.push({
                key: 'garden',
                rect: {
                    x: x + size.width / 2,
                    y: size.height / 2 - tabHeight / 2,
                    width: tabWidth,
                    height: tabHeight,
                },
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

    private drawGardenQueueSlotCard(
        graphics: Graphics,
        size: Readonly<{ width: number; height: number }>,
        rect: RectLayout,
        slotIndex: number,
        entry: CodexPageSummary['themeCardEntries'][number] | null,
        state: GardenThemeRect['state'],
    ): void {
        const layout = this.getGardenQueueSlotLayout(size, rect);
        const selected = !!entry && entry.cardId === this.runtime?.codex.selectedThemeCardId;
        const shouldGuideSlot = state === 'empty' && slotIndex === this.getGardenQueueGuideSlotIndex();
        const fill =
            state === 'locked'
                ? new Color(244, 240, 233, 255)
                : state === 'active'
                  ? new Color(255, 249, 239, 255)
                  : state === 'lighting'
                    ? new Color(248, 253, 242, 255)
                  : shouldGuideSlot
                    ? new Color(247, 251, 239, 255)
                  : entry
                    ? new Color(255, 252, 247, 255)
                    : new Color(250, 247, 241, 255);
        const stroke =
            state === 'active'
                ? new Color(226, 183, 78, 228)
                : state === 'lighting'
                  ? new Color(168, 205, 132, 228)
                : shouldGuideSlot
                  ? new Color(176, 203, 134, 228)
                : selected
                  ? new Color(228, 193, 116, 216)
                  : state === 'locked'
                    ? new Color(224, 218, 209, 210)
                    : COLORS.border;
        this.fillRoundRect(graphics, layout.cardX, layout.cardY, rect.width, rect.height, 19 * layout.unit, fill, stroke);
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            layout.badgeRect,
            6 * layout.unit,
            state === 'active'
                ? new Color(255, 236, 196, 255)
                : state === 'lighting'
                  ? new Color(228, 244, 215, 255)
                  : new Color(243, 236, 224, 255),
            new Color(0, 0, 0, 0),
        );

        if (entry) {
            this.drawCodexThemeMiniArt(
                graphics,
                entry.themeId,
                layout.previewRect.x,
                layout.previewRect.y,
                layout.previewRect.width,
                layout.previewRect.height,
                9 * layout.unit,
                state !== 'locked',
                entry.unlockedBatchCount / Math.max(1, entry.totalBatchCount),
                entry.cardId,
            );
        } else {
            this.drawCodexThemeCardBack(
                graphics,
                layout.previewRect.x,
                layout.previewRect.y,
                layout.previewRect.width,
                layout.previewRect.height,
                layout.unit * 0.84,
                state === 'empty',
            );
            if (state === 'locked') {
                graphics.fillColor = new Color(255, 255, 255, 86);
                graphics.circle(
                    layout.previewRect.x + layout.previewRect.width / 2,
                    layout.previewRect.y + layout.previewRect.height / 2 + 2 * layout.unit,
                    9 * layout.unit,
                );
                graphics.fill();
            }
        }

        const actionFill =
            state === 'locked'
                ? new Color(237, 233, 226, 255)
                : state === 'active'
                  ? new Color(247, 228, 183, 255)
                  : state === 'lighting'
                    ? new Color(225, 243, 211, 255)
                  : shouldGuideSlot
                    ? new Color(227, 242, 213, 255)
                  : entry
                    ? new Color(241, 238, 231, 255)
                    : new Color(236, 244, 231, 255);
        const actionStroke =
            state === 'active'
                ? new Color(226, 183, 78, 220)
                : state === 'lighting'
                  ? new Color(157, 199, 124, 220)
                : shouldGuideSlot
                  ? new Color(166, 199, 125, 220)
                : state === 'empty'
                  ? new Color(184, 210, 166, 210)
                  : new Color(223, 214, 199, 220);
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            layout.actionRect,
            layout.actionRect.height / 2,
            actionFill,
            actionStroke,
        );

        if (selected) {
            graphics.fillColor = new Color(248, 205, 97, 255);
            graphics.circle(layout.cardX + rect.width - 10 * layout.unit, layout.cardY + rect.height - 10 * layout.unit, 3.2 * layout.unit);
            graphics.fill();
        }
        if (state === 'active' || state === 'lighting') {
            graphics.fillColor = state === 'lighting' ? new Color(190, 224, 151, 142) : new Color(255, 228, 136, 160);
            graphics.circle(layout.cardX + rect.width - 15 * layout.unit, layout.cardY + rect.height - 15 * layout.unit, 7.5 * layout.unit);
            graphics.fill();
        }
        void slotIndex;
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
        cardId?: string,
    ): void {
        const alpha = unlocked ? 1 : 0.58;
        const tint = (color: Color): Color => this.withAlpha(color, alpha);
        const previewCardId = cardId ?? this.getGardenThemePreviewCardId(themeId);
        const hasSpritePreview =
            previewCardId
                ? this.syncGardenThemeCardPreviewSprite(themeId, previewCardId, x, y, width, height, radius, unlocked)
                : this.isDawnYardTheme(themeId)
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

    private syncGardenThemeCardPreviewSprite(
        themeId: string,
        cardId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        unlocked: boolean,
    ): boolean {
        if (!this.chapterTabsRoot || !getThemeCardAssetPath(cardId)) {
            return false;
        }

        const frame = this.getGardenUploadedThemeCardFrame(cardId);
        if (!frame) {
            return false;
        }

        const previewKey = `${themeId}:${cardId}`;
        const clipNode = this.ensureGardenThemePreviewClipNode(previewKey, x, y, width, height, radius);
        if (!clipNode) {
            return false;
        }

        const spriteNode = this.ensureGardenThemePreviewSpriteNode(`${previewKey}:sprite`, clipNode, frame);
        if (!spriteNode) {
            return false;
        }

        this.layoutGardenThemePreviewSprite(spriteNode, frame, width, height, unlocked ? 255 : 148);
        return true;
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

    private hideCodexThemeCardSprites(): void {
        Object.values(this.codexThemeCardSpriteNodes).forEach((node) => {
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
        this.codexGardenTargetThemeRects = [];
        this.themeDrawPoolCardRects = [];
        this.gardenBottomActionRects = [];
        this.codexFlowerActionRects = this.codexFlowerActionRects.filter((entry) => entry.root !== 'levelRail');
        this.inventoryItemRects = this.inventoryItemRects.filter((entry) => entry.root !== 'levelRail');

        if (this.runtime.currentPage === 'home') {
            const unit = Math.min(size.width / 116, size.height / 36);
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 16 * unit, new Color(255, 252, 247, 245), new Color(232, 210, 178, 226));
            this.fillRoundRect(graphics, -size.width / 2 + 8 * unit, -13 * unit, 26 * unit, 26 * unit, 13 * unit, new Color(255, 238, 204, 255), new Color(232, 202, 148, 226));
            this.drawSmallFlowerMark(graphics, -size.width / 2 + 21 * unit, 0, 0.58 * unit, new Color(251, 197, 94, 255), new Color(134, 184, 111, 255));
            graphics.strokeColor = new Color(187, 154, 96, 238);
            graphics.lineWidth = Math.max(1.2, 1.5 * unit);
            graphics.moveTo(size.width / 2 - 17 * unit, -4 * unit);
            graphics.lineTo(size.width / 2 - 9 * unit, 0);
            graphics.lineTo(size.width / 2 - 17 * unit, 4 * unit);
            graphics.stroke();
            return;
        }

        if (this.runtime.currentPage === 'garden') {
            const layout = this.getGardenLevelCardLayout(size);
            const unit = layout.unit;
            this.gardenBottomActionRects = [
                { key: 'drawTheme', rect: layout.drawButtonRect },
                { key: 'level', rect: layout.levelButtonRect },
            ];
            const buttons = [
                {
                    rect: layout.drawButtonRect,
                    fill: new Color(255, 250, 238, 255),
                    stroke: new Color(232, 211, 171, 232),
                    text: new Color(134, 99, 44, 255),
                    primary: false,
                },
                {
                    rect: layout.levelButtonRect,
                    fill: new Color(255, 232, 157, 255),
                    stroke: new Color(230, 190, 105, 238),
                    text: new Color(126, 86, 22, 255),
                    primary: true,
                },
            ];
            buttons.forEach((button) => {
                const buttonX = button.rect.x - size.width / 2;
                const buttonY = size.height / 2 - button.rect.y - button.rect.height;
                this.fillRoundRect(
                    graphics,
                    buttonX,
                    buttonY - 2 * unit,
                    button.rect.width,
                    button.rect.height,
                    button.rect.height / 2,
                    new Color(198, 152, 76, button.primary ? 38 : 22),
                    new Color(0, 0, 0, 0),
                );
                this.fillRoundRect(
                    graphics,
                    buttonX,
                    buttonY,
                    button.rect.width,
                    button.rect.height,
                    button.rect.height / 2,
                    button.fill,
                    button.stroke,
                );
                graphics.fillColor = new Color(255, 248, 221, 118);
                graphics.roundRect(
                    buttonX + 13 * unit,
                    buttonY + button.rect.height - 12 * unit,
                    button.rect.width - 26 * unit,
                    Math.max(4 * unit, button.rect.height * 0.1),
                    Math.max(2 * unit, button.rect.height * 0.05),
                );
                graphics.fill();
            });
            return;
        }

        if (this.runtime.currentPage === 'challenge') {
            const unit = Math.min(size.width / 357, size.height / 92);
            const chest = this.runtime.challengeChest;
            const claimable = chest?.status === 'claimable';
            const progressRatio = chest ? this.clamp01(chest.progress) : this.clamp01(this.runtime.challenge.totalStars > 0 ? this.runtime.challenge.stars / this.runtime.challenge.totalStars : 0);
            const inset = 14 * unit;
            const chipRect = { x: inset, y: 12 * unit, width: claimable ? 74 * unit : 62 * unit, height: 20 * unit };
            const barRect = { x: 118 * unit, y: size.height - 27 * unit, width: size.width - 144 * unit, height: 8 * unit };
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, claimable ? new Color(255, 248, 230, 255) : new Color(255, 252, 247, 255), claimable ? new Color(236, 205, 135, 228) : COLORS.border);
            this.fillLayoutRect(graphics, size.width, size.height, chipRect, 10 * unit, claimable ? new Color(255, 230, 170, 255) : new Color(255, 240, 206, 255), new Color(236, 205, 135, 228));
            this.drawStarCluster(graphics, -size.width / 2 + 74 * unit, -4 * unit, claimable ? 3 : 2, unit * 0.82);
            this.fillLayoutRect(graphics, size.width, size.height, barRect, 4 * unit, new Color(237, 228, 212, 255), new Color(0, 0, 0, 0));
            graphics.fillColor = claimable ? COLORS.primary : COLORS.success;
            graphics.roundRect(
                barRect.x - size.width / 2,
                size.height / 2 - barRect.y - barRect.height,
                Math.max(12 * unit, barRect.width * progressRatio),
                barRect.height,
                4 * unit,
            );
            graphics.fill();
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

        if (this.runtime.currentPage === 'themeDraw') {
            this.drawThemeDrawPoolWall(graphics, size);
            return;
        }

        if (this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden') {
            const unit = Math.min(size.width / 357, size.height / 196);
            const targetVisible = this.getCodexGardenTargetEntries().slice(0, 6);
            const inset = 12 * unit;
            const headerTop = 12 * unit;
            const gridTop = 42 * unit;
            const targetColumnCount = 3;
            const targetRowCount = 2;
            const targetGap = 8 * unit;
            const targetCardWidth = (size.width - inset * 2 - targetGap * (targetColumnCount - 1)) / targetColumnCount;
            const expandHeight = 22 * unit;
            const targetCardHeight = Math.max(48 * unit, (size.height - gridTop - inset - expandHeight - targetGap * (targetRowCount - 1)) / targetRowCount);
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, new Color(255, 250, 245, 255), COLORS.border);
            this.fillLayoutRect(graphics, size.width, size.height, { x: 16 * unit, y: headerTop, width: 78 * unit, height: 20 * unit }, 10 * unit, new Color(255, 246, 214, 255), new Color(236, 205, 135, 218));
            for (let displayIndex = 0; displayIndex < targetColumnCount * targetRowCount; displayIndex += 1) {
                const target = targetVisible[displayIndex] ?? null;
                const column = displayIndex % targetColumnCount;
                const row = Math.floor(displayIndex / targetColumnCount);
                const cardRect = {
                    x: inset + column * (targetCardWidth + targetGap),
                    y: gridTop + row * (targetCardHeight + targetGap),
                    width: targetCardWidth,
                    height: targetCardHeight,
                };
                if (!target) {
                    this.fillLayoutRect(graphics, size.width, size.height, cardRect, 16 * unit, new Color(248, 244, 237, 255), new Color(230, 220, 206, 218));
                    this.drawCodexThemeCardBack(
                        graphics,
                        cardRect.x + 10 * unit - size.width / 2,
                        size.height / 2 - cardRect.y - cardRect.height + 8 * unit,
                        Math.min(44 * unit, cardRect.width * 0.36),
                        cardRect.height - 16 * unit,
                        unit,
                        false,
                    );
                    this.fillLayoutRect(
                        graphics,
                        size.width,
                        size.height,
                        {
                            x: cardRect.x + 8 * unit,
                            y: cardRect.y + cardRect.height - 24 * unit,
                            width: cardRect.width - 16 * unit,
                            height: 18 * unit,
                        },
                        9 * unit,
                        new Color(239, 234, 226, 255),
                        new Color(0, 0, 0, 0),
                    );
                    continue;
                }
                const { entry, sourceIndex } = target;
                const isSelected = entry.cardId === (this.runtime?.gardenPage.currentLightingThemeCardId ?? this.runtime?.codex.currentLightingThemeCardId);
                const isAvailable = entry.stateKey === 'drawable' || entry.stateKey === 'drawn';
                const contentRevealed = this.isCodexThemeCardContentRevealed(entry);
                const fill = isAvailable ? new Color(255, 250, 238, 255) : new Color(248, 244, 237, 255);
                const stroke = isSelected
                    ? new Color(223, 172, 58, 238)
                    : isAvailable
                      ? new Color(235, 198, 122, 220)
                      : new Color(230, 220, 206, 218);
                this.fillLayoutRect(graphics, size.width, size.height, cardRect, 16 * unit, fill, stroke);
                const previewRect = {
                    x: cardRect.x + 8 * unit,
                    y: cardRect.y + 8 * unit,
                    width: Math.min(44 * unit, cardRect.width * 0.36),
                    height: cardRect.height - 16 * unit,
                };
                if (contentRevealed) {
                    this.drawCodexThemeMiniArt(
                        graphics,
                        entry.themeId,
                        previewRect.x - size.width / 2,
                        size.height / 2 - previewRect.y - previewRect.height,
                        previewRect.width,
                        previewRect.height,
                        10 * unit,
                        true,
                        entry.unlockedBatchCount / Math.max(1, entry.totalBatchCount),
                        entry.cardId,
                    );
                } else {
                    this.drawCodexThemeCardBack(
                        graphics,
                        previewRect.x - size.width / 2,
                        size.height / 2 - previewRect.y - previewRect.height,
                        previewRect.width,
                        previewRect.height,
                        unit,
                        entry.stateKey === 'drawable',
                    );
                }
                this.fillLayoutRect(
                    graphics,
                    size.width,
                    size.height,
                    {
                        x: cardRect.x + 8 * unit,
                        y: cardRect.y + cardRect.height - 24 * unit,
                        width: cardRect.width - 16 * unit,
                        height: 18 * unit,
                    },
                    9 * unit,
                    isAvailable ? new Color(255, 246, 214, 255) : new Color(239, 234, 226, 255),
                    new Color(0, 0, 0, 0),
                );
                const themeRect = {
                    index: sourceIndex,
                    rect: cardRect,
                    unlocked: entry.stateKey !== 'locked',
                    cardId: entry.cardId,
                    active: entry.stateKey === 'unlocking',
                    state: entry.stateKey === 'unlocking' ? 'active' : entry.stateKey === 'locked' ? 'locked' : entry.stateKey === 'queued' ? 'queued' : 'empty',
                } satisfies GardenThemeRect;
                this.codexGardenThemeRects.push(themeRect);
                this.codexGardenTargetThemeRects.push(themeRect);
            }
            const expandRect = {
                x: size.width - inset - 78 * unit,
                y: size.height - inset - expandHeight,
                width: 78 * unit,
                height: expandHeight,
            };
            this.fillLayoutRect(graphics, size.width, size.height, expandRect, 11 * unit, new Color(244, 240, 232, 255), COLORS.border);
            this.codexFlowerActionRects.push({ key: 'expandTarget', root: 'levelRail', rect: expandRect });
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
            const unit = Math.min(size.width / 116, size.height / 36);
            const claimable = this.runtime.dailyTask.claimableReward.count > 0;
            this.fillRoundRect(
                graphics,
                -size.width / 2,
                -size.height / 2,
                size.width,
                size.height,
                16 * unit,
                claimable ? new Color(255, 249, 236, 255) : new Color(255, 252, 247, 255),
                claimable ? new Color(231, 193, 94, 226) : COLORS.border,
            );
            const iconX = -size.width / 2 + 21 * unit;
            const iconY = 0;
            this.fillRoundRect(graphics, iconX - 13 * unit, iconY - 13 * unit, 26 * unit, 26 * unit, 8 * unit, new Color(255, 255, 255, 216), new Color(232, 220, 202, 210));
            graphics.strokeColor = new Color(163, 130, 82, 235);
            graphics.lineWidth = Math.max(1.2, 1.5 * unit);
            for (let index = 0; index < 3; index += 1) {
                const y = iconY + (5 - index * 5) * unit;
                graphics.moveTo(iconX - 7 * unit, y);
                graphics.lineTo(iconX + 7 * unit, y);
            }
            graphics.stroke();
            if (claimable) {
                const dotX = size.width / 2 - 10 * unit;
                const dotY = size.height / 2 - 10 * unit;
                graphics.fillColor = new Color(255, 86, 77, 255);
                graphics.circle(dotX, dotY, 4.6 * unit);
                graphics.fill();
                graphics.fillColor = new Color(255, 255, 255, 178);
                graphics.circle(dotX - 1.5 * unit, dotY + 1.5 * unit, 1.3 * unit);
                graphics.fill();
            }
            return;
        }

        if (this.runtime.currentPage === 'themeDraw') {
            this.drawThemeDrawStageCard(graphics, size);
            return;
        }

        if (this.runtime.currentPage === 'challenge') {
            const unit = Math.min(size.width / 357, size.height / 92);
            const claimable = this.runtime.challengeChest?.status === 'claimable';
            const buttonWidth = 86 * unit;
            const buttonHeight = 30 * unit;
            const buttonX = size.width / 2 - 16 * unit - buttonWidth;
            const buttonY = -buttonHeight / 2;
            this.fillRoundRect(
                graphics,
                -size.width / 2,
                -size.height / 2,
                size.width,
                size.height,
                24 * unit,
                claimable ? new Color(255, 248, 230, 255) : new Color(255, 251, 246, 255),
                claimable ? new Color(236, 205, 135, 228) : COLORS.border,
            );
            this.fillRoundRect(
                graphics,
                -size.width / 2 + 16 * unit,
                size.height / 2 - 14 * unit - 18 * unit,
                84 * unit,
                18 * unit,
                9 * unit,
                claimable ? new Color(255, 238, 199, 255) : new Color(255, 244, 219, 255),
                new Color(236, 205, 135, 228),
            );
            this.drawStarCluster(graphics, -size.width / 2 + 42 * unit, -2 * unit, claimable ? 3 : 2, unit * 0.84);
            this.drawSecondaryActionButton(
                graphics,
                buttonX,
                buttonY,
                buttonWidth,
                buttonHeight,
                15 * unit,
                claimable ? new Color(255, 228, 167, 255) : new Color(244, 240, 232, 255),
                claimable ? COLORS.primaryStroke : COLORS.border,
                claimable,
            );
            return;
        }

        if (this.runtime.currentPage === 'codex') {
            this.drawCodexGardenHeroCard(graphics, size);
            return;
        }

        if (this.runtime.currentPage === 'garden') {
            const unit = Math.min(size.width / 154, size.height / 92);
            const garden = this.runtime.gardenPage;
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 22 * unit, new Color(255, 251, 246, 255), COLORS.border);
            this.gardenSupportRects = [];
            const iconX = -size.width / 2 + 25 * unit;
            const iconY = 0;
            drawSunflowerFaceArt(graphics, iconX, iconY, 42 * unit, garden.litNodeCount > 0, 0.18);
            const barX = -size.width / 2 + 56 * unit;
            const barY = -size.height / 2 + 22 * unit;
            const barWidth = size.width - 78 * unit;
            const barHeight = 9 * unit;
            this.fillRoundRect(graphics, barX, barY, barWidth, barHeight, barHeight / 2, new Color(235, 226, 211, 255), new Color(0, 0, 0, 0));
            graphics.fillColor = COLORS.primary;
            graphics.roundRect(barX, barY, Math.max(barHeight, barWidth * garden.litProgress), barHeight, barHeight / 2);
            graphics.fill();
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
        this.codexGardenOwnedThemeRects = [];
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
        if (this.runtime.currentPage === 'challenge') {
            return;
        }
        if (this.runtime.currentPage === 'themeDraw') {
            this.drawThemeDrawActionPanel(graphics, size);
            return;
        }
        if (this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden') {
            const unit = Math.min(size.width / 357, size.height / 196);
            const ownedVisible = this.getCodexGardenOwnedEntries().slice(0, 6);
            const inset = 12 * unit;
            const headerTop = 12 * unit;
            const gridTop = 42 * unit;
            const columnCount = 3;
            const rowCount = 2;
            const gap = 8 * unit;
            const cardWidth = (size.width - inset * 2 - gap * (columnCount - 1)) / columnCount;
            const expandHeight = 22 * unit;
            const cardHeight = Math.max(48 * unit, (size.height - gridTop - inset - expandHeight - gap * (rowCount - 1)) / rowCount);
            this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 22 * unit, new Color(255, 250, 244, 255), COLORS.border);
            this.fillLayoutRect(graphics, size.width, size.height, { x: 16 * unit, y: headerTop, width: 78 * unit, height: 20 * unit }, 10 * unit, new Color(238, 247, 231, 255), new Color(207, 226, 185, 210));
            for (let displayIndex = 0; displayIndex < columnCount * rowCount; displayIndex += 1) {
                const owned = ownedVisible[displayIndex] ?? null;
                const column = displayIndex % columnCount;
                const row = Math.floor(displayIndex / columnCount);
                const cardRect = {
                    x: inset + column * (cardWidth + gap),
                    y: gridTop + row * (cardHeight + gap),
                    width: cardWidth,
                    height: cardHeight,
                };
                if (!owned) {
                    this.fillLayoutRect(graphics, size.width, size.height, cardRect, 16 * unit, new Color(255, 253, 249, 255), new Color(235, 225, 210, 220));
                    this.drawCodexThemeCardBack(
                        graphics,
                        cardRect.x + 8 * unit - size.width / 2,
                        size.height / 2 - cardRect.y - cardRect.height + 7 * unit,
                        Math.min(42 * unit, cardRect.width * 0.35),
                        cardRect.height - 14 * unit,
                        unit,
                        false,
                    );
                    this.fillLayoutRect(
                        graphics,
                        size.width,
                        size.height,
                        {
                            x: cardRect.x + 8 * unit,
                            y: cardRect.y + cardRect.height - 23 * unit,
                            width: cardRect.width - 16 * unit,
                            height: 17 * unit,
                        },
                        8.5 * unit,
                        new Color(239, 234, 226, 255),
                        new Color(0, 0, 0, 0),
                    );
                    continue;
                }
                const { entry, sourceIndex } = owned;
                const isSelected = entry.cardId === this.getCurrentLightingThemeCardId(entry.themeId);
                this.fillLayoutRect(
                    graphics,
                    size.width,
                    size.height,
                    cardRect,
                    16 * unit,
                    new Color(255, 253, 249, 255),
                    isSelected ? new Color(223, 172, 58, 238) : new Color(232, 221, 204, 220),
                );
                const previewRect = {
                    x: cardRect.x + 8 * unit,
                    y: cardRect.y + 7 * unit,
                    width: Math.min(42 * unit, cardRect.width * 0.35),
                    height: cardRect.height - 14 * unit,
                };
                this.drawCodexThemeMiniArt(
                    graphics,
                    entry.themeId,
                    previewRect.x - size.width / 2,
                    size.height / 2 - previewRect.y - previewRect.height,
                    previewRect.width,
                    previewRect.height,
                    9 * unit,
                    true,
                    entry.unlockedBatchCount / Math.max(1, entry.totalBatchCount),
                    entry.cardId,
                );
                const themeRect = {
                    index: sourceIndex,
                    rect: cardRect,
                    unlocked: true,
                    cardId: entry.cardId,
                    active: false,
                    state: 'queued',
                } satisfies GardenThemeRect;
                this.codexGardenThemeRects.push(themeRect);
                this.codexGardenOwnedThemeRects.push(themeRect);
            }
            const expandRect = {
                x: size.width - inset - 78 * unit,
                y: size.height - inset - expandHeight,
                width: 78 * unit,
                height: expandHeight,
            };
            this.fillLayoutRect(graphics, size.width, size.height, expandRect, 11 * unit, new Color(244, 240, 232, 255), COLORS.border);
            this.codexFlowerActionRects.push({ key: 'expandOwned', root: 'hint', rect: expandRect });
            return;
        }
        if (this.runtime.currentPage === 'inventory') {
            this.inventoryItemRects = this.inventoryItemRects.filter((entry) => entry.root !== 'hint');
            this.drawInventoryItemGrid(graphics, size, 'hint', 4);
            return;
        }
        const canUpgrade = false;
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
        if (this.runtime?.currentPage === 'showcase' || this.runtime?.currentPage === 'themeDraw') {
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

        if (this.isGardenAnchoredOverlay(this.overlayKind)) {
            const bubbleFill = this.overlayKind === 'gardenGuideToast'
                ? new Color(88, 66, 36, 238)
                : new Color(71, 57, 42, 224);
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
                this.overlayKind === 'gardenGuideToast' ? new Color(255, 220, 124, 196) : new Color(0, 0, 0, 0),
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
            if (this.overlayKind === 'gardenGuideToast') {
                this.fillRoundRect(
                    graphics,
                    bubbleWidth / 2 - 34,
                    bubbleBottom + bubbleHeight - 21,
                    18,
                    10,
                    5,
                    new Color(255, 224, 130, 220),
                    new Color(0, 0, 0, 0),
                );
            }
            return;
        }

        if (this.overlayKind === 'staminaRecover') {
            this.drawStaminaRecoverOverlay(graphics, size);
            return;
        }

        if (this.overlayKind === 'gardenQueuePicker') {
            this.drawGardenQueuePickerOverlay(graphics, size);
            return;
        }

        if (this.overlayKind === 'codexGardenExpanded') {
            this.drawCodexGardenExpandedOverlay(graphics, size);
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

    private drawCodexGardenExpandedOverlay(
        graphics: Graphics,
        size: Readonly<{ width: number; height: number }>,
    ): void {
        const entries = this.getCodexGardenExpandedEntries();
        const layout = this.getCodexGardenExpandedOverlayLayout(size);
        const unit = layout.unit;
        const owned = this.codexGardenExpandedKind === 'owned';
        graphics.fillColor = new Color(46, 33, 24, 138);
        graphics.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        graphics.fill();

        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            layout.panelRect,
            28 * unit,
            new Color(255, 252, 247, 255),
            COLORS.border,
        );
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            {
                x: layout.panelRect.x + 14 * unit,
                y: layout.panelRect.y + 14 * unit,
                width: layout.panelRect.width - 28 * unit,
                height: 24 * unit,
            },
            12 * unit,
            owned ? new Color(238, 247, 231, 255) : HOME_UI.warmChip,
            owned ? new Color(207, 226, 185, 210) : new Color(236, 205, 135, 205),
        );

        this.codexGardenExpandedPanelRect = layout.panelRect;
        this.codexGardenExpandedCardRects = [];
        layout.cardRects.forEach((cardRect, index) => {
            const item = entries[index] ?? null;
            const fill = item
                ? new Color(255, 252, 247, 255)
                : new Color(248, 244, 237, 255);
            const stroke = item?.entry.cardId === (this.runtime?.gardenPage.currentLightingThemeCardId ?? this.runtime?.codex.currentLightingThemeCardId)
                ? new Color(223, 172, 58, 238)
                : item?.entry.stateKey === 'drawable'
                  ? new Color(235, 198, 122, 220)
                  : COLORS.border;
            this.fillLayoutRect(graphics, size.width, size.height, cardRect, 18 * unit, fill, stroke);
            const previewRect = {
                x: cardRect.x + 7 * unit,
                y: cardRect.y + 7 * unit,
                width: cardRect.width - 14 * unit,
                height: 72 * unit,
            };
            if (item) {
                const revealed = this.isCodexThemeCardContentRevealed(item.entry);
                if (revealed) {
                    this.drawCodexThemeMiniArt(
                        graphics,
                        item.entry.themeId,
                        previewRect.x - size.width / 2,
                        size.height / 2 - previewRect.y - previewRect.height,
                        previewRect.width,
                        previewRect.height,
                        12 * unit,
                        true,
                        item.entry.unlockedBatchCount / Math.max(1, item.entry.totalBatchCount),
                        item.entry.cardId,
                    );
                } else {
                    this.drawCodexThemeCardBack(
                        graphics,
                        previewRect.x - size.width / 2,
                        size.height / 2 - previewRect.y - previewRect.height,
                        previewRect.width,
                        previewRect.height,
                        unit,
                        item.entry.stateKey === 'drawable',
                    );
                }
                this.codexGardenExpandedCardRects.push({
                    index: item.sourceIndex,
                    cardId: item.entry.cardId,
                    rect: cardRect,
                });
            } else {
                this.drawCodexThemeCardBack(
                    graphics,
                    previewRect.x - size.width / 2,
                    size.height / 2 - previewRect.y - previewRect.height,
                    previewRect.width,
                    previewRect.height,
                    unit,
                    false,
                );
            }
        });
    }

    private drawGardenQueuePickerOverlay(
        graphics: Graphics,
        size: Readonly<{ width: number; height: number }>,
    ): void {
        const entries = this.getGardenQueuePickerEntries();
        const layout = this.getGardenQueuePickerOverlayLayout(size);
        const unit = layout.unit;
        graphics.fillColor = new Color(46, 33, 24, 138);
        graphics.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        graphics.fill();

        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            layout.panelRect,
            28 * unit,
            new Color(255, 252, 247, 255),
            COLORS.border,
        );
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            {
                x: layout.panelRect.x + 14 * unit,
                y: layout.panelRect.y + 14 * unit,
                width: layout.panelRect.width - 28 * unit,
                height: 22 * unit,
            },
            11 * unit,
            HOME_UI.warmChip,
            new Color(236, 205, 135, 205),
        );

        this.gardenQueuePickerCardRects = [];
        this.gardenQueuePickerPanelRect = layout.panelRect;
        entries.forEach((entry, index) => {
            const cardRect = layout.cardRects[index] ?? null;
            if (!cardRect) {
                return;
            }
            this.gardenQueuePickerCardRects.push({ cardId: entry.cardId, rect: cardRect });
            const active = entry.stateKey === 'unlocking';
            const queued = entry.stateKey === 'queued';
            this.fillLayoutRect(
                graphics,
                size.width,
                size.height,
                cardRect,
                18 * unit,
                active ? new Color(255, 249, 238, 255) : new Color(255, 252, 247, 255),
                active ? new Color(226, 183, 78, 218) : queued ? new Color(228, 214, 187, 212) : COLORS.border,
            );
            const previewRect = {
                x: cardRect.x + 7 * unit,
                y: cardRect.y + 7 * unit,
                width: cardRect.width - 14 * unit,
                height: 72 * unit,
            };
            this.drawCodexThemeMiniArt(
                graphics,
                entry.themeId,
                previewRect.x - size.width / 2,
                size.height / 2 - previewRect.y - previewRect.height,
                previewRect.width,
                previewRect.height,
                11 * unit,
                true,
                entry.unlockedBatchCount / Math.max(1, entry.totalBatchCount),
                entry.cardId,
            );
            if (active) {
                this.fillLayoutRect(
                    graphics,
                    size.width,
                    size.height,
                    { x: cardRect.x + cardRect.width - 31 * unit, y: cardRect.y + 7 * unit, width: 24 * unit, height: 12 * unit },
                    6 * unit,
                    new Color(255, 236, 196, 255),
                    new Color(0, 0, 0, 0),
                );
            } else if (queued) {
                this.fillLayoutRect(
                    graphics,
                    size.width,
                    size.height,
                    { x: cardRect.x + cardRect.width - 31 * unit, y: cardRect.y + 7 * unit, width: 24 * unit, height: 12 * unit },
                    6 * unit,
                    new Color(242, 238, 231, 255),
                    new Color(0, 0, 0, 0),
                );
            }
        });
    }

    private getStaminaRecoverOverlaySnapshot(): {
        titleText: string;
        hintText: string;
        valueText: string;
        buttonText: string;
        currentStamina: number;
        maxStamina: number;
        rewardAmount: number;
        previewStamina: number;
        levelCost: number;
        meterMaxValue: number;
        currentMeterProgress: number;
        previewMeterProgress: number;
        enoughAfterRecover: boolean;
        remainingAfterRecover: number;
        usesLevelGoal: boolean;
        actionEnabled: boolean;
        isFull: boolean;
        gardenActionVisible: boolean;
        gardenActionText: string;
        gardenActionAlert: boolean;
    } {
        const progress = normalizeProgressionState(getProgressionState());
        const gardenPage = buildGardenPageSummary(progress);
        const intent = this.getActiveStaminaRecoverIntent();
        const rewardAmount = getRewardedStaminaRecover();
        const previewStamina = Math.min(progress.maxStamina, progress.stamina + rewardAmount);
        const levelCost = MAIN_LEVEL_STAMINA_COST;
        const usesLevelGoal = intent.source !== 'resource';
        const isFull = progress.stamina >= progress.maxStamina;
        const enoughAfterRecover = previewStamina >= levelCost;
        const remainingAfterRecover = Math.max(0, levelCost - previewStamina);
        const actionEnabled = usesLevelGoal || !isFull;
        const targetLevelText =
            intent.resumeLevelIndex !== null
                ? `第 ${intent.resumeLevelIndex + 1} 关`
                : `第 ${progress.levelIndex + 1} 关`;
        const nextGardenNode = gardenPage.nodeSummaries.find((entry) => entry.next) ?? null;
        const remainingGardenCost = gardenPage.nodeSummaries.reduce((sum, entry) => {
            if (entry.lit) {
                return sum;
            }
            return sum + Math.max(0, entry.cost);
        }, 0);
        const canCompleteCurrentGarden =
            gardenPage.themePurchased &&
            gardenPage.litNodeCount < gardenPage.totalNodeCount &&
            remainingGardenCost > 0 &&
            progress.totalSunshine >= remainingGardenCost;
        const gardenActionVisible =
            usesLevelGoal &&
            !!nextGardenNode &&
            gardenPage.themePurchased &&
            progress.totalSunshine >= nextGardenNode.cost;
        return {
            titleText: usesLevelGoal ? '\u4f53\u529b\u4e0d\u8db3' : '\u6062\u590d\u4f53\u529b',
            hintText: usesLevelGoal
                ? enoughAfterRecover
                    ? intent.source === 'next-level'
                        ? `\u6062\u590d\u540e\u76f4\u63a5\u8fdb\u5165${targetLevelText}`
                        : '\u6062\u590d\u540e\u53ef\u76f4\u63a5\u8fdb\u5173'
                    : `\u672c\u5173\u9700 ${levelCost} \u70b9\u4f53\u529b\uff0c\u6062\u590d\u540e\u8fd8\u5dee ${remainingAfterRecover} \u70b9`
                : progress.stamina >= progress.maxStamina
                    ? '\u5f53\u524d\u4f53\u529b\u5df2\u6ee1'
                    : `\u6062\u590d ${rewardAmount} \u70b9\u4f53\u529b`,
            valueText: actionEnabled
                ? `${progress.stamina}/${progress.maxStamina}  +${rewardAmount}  \u2192  ${previewStamina}/${progress.maxStamina}`
                : `${progress.stamina}/${progress.maxStamina}`,
            buttonText: actionEnabled
                ? `\u770b\u5e7f\u544a\u6062\u590d ${rewardAmount} \u70b9\u4f53\u529b`
                : '\u4f53\u529b\u5df2\u6ee1',
            currentStamina: progress.stamina,
            maxStamina: progress.maxStamina,
            rewardAmount,
            previewStamina,
            levelCost,
            meterMaxValue: Math.max(1, usesLevelGoal ? levelCost : progress.maxStamina),
            currentMeterProgress: Math.min(usesLevelGoal ? levelCost : progress.maxStamina, progress.stamina),
            previewMeterProgress: Math.min(usesLevelGoal ? levelCost : progress.maxStamina, previewStamina),
            enoughAfterRecover,
            remainingAfterRecover,
            usesLevelGoal,
            actionEnabled,
            isFull,
            gardenActionVisible,
            gardenActionText: gardenActionVisible ? '\u5148\u53bb\u82b1\u623f\u70b9\u4eae' : '',
            gardenActionAlert: gardenActionVisible && canCompleteCurrentGarden,
        };
    }

    private getStaminaRecoverOverlayLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        cardRect: RectLayout;
        chipRect: RectLayout;
        titleRect: RectLayout;
        subtitleRect: RectLayout;
        panelRect: RectLayout;
        currentRect: RectLayout;
        afterRect: RectLayout;
        meterTitleRect: RectLayout;
        meterRect: RectLayout;
        hintRect: RectLayout;
        buttonRect: RectLayout;
        gardenButtonRect: RectLayout;
    } {
        const unit = Math.min(size.width / HOME_UI.prototypeViewportWidth, size.height / HOME_UI.prototypeViewportHeight);
        const cardWidth = Math.min(size.width - 52 * unit, 320 * unit);
        const cardHeight = 292 * unit;
        const cardRect = {
            x: (size.width - cardWidth) / 2,
            y: (size.height - cardHeight) / 2 - 6 * unit,
            width: cardWidth,
            height: cardHeight,
        };
        const panelRect = {
            x: cardRect.x + 18 * unit,
            y: cardRect.y + 116 * unit,
            width: cardWidth - 36 * unit,
            height: 58 * unit,
        };
        const statGap = 10 * unit;
        const statInset = 14 * unit;
        const statWidth = (panelRect.width - statInset * 2 - statGap) / 2;
        return {
            unit,
            cardRect,
            chipRect: {
                x: cardRect.x + (cardWidth - 96 * unit) / 2,
                y: cardRect.y + 8 * unit,
                width: 96 * unit,
                height: 24 * unit,
            },
            titleRect: {
                x: cardRect.x + 24 * unit,
                y: cardRect.y + 68 * unit,
                width: cardWidth - 48 * unit,
                height: 28 * unit,
            },
            subtitleRect: {
                x: cardRect.x + 28 * unit,
                y: cardRect.y + 96 * unit,
                width: cardWidth - 48 * unit,
                height: 18 * unit,
            },
            panelRect,
            currentRect: {
                x: panelRect.x + statInset,
                y: panelRect.y + 14 * unit,
                width: statWidth,
                height: 42 * unit,
            },
            afterRect: {
                x: panelRect.x + statInset + statWidth + statGap,
                y: panelRect.y + 14 * unit,
                width: statWidth,
                height: 42 * unit,
            },
            meterTitleRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + 10 * unit,
                width: panelRect.width - 36 * unit,
                height: 18 * unit,
            },
            meterRect: {
                x: panelRect.x + 18 * unit,
                y: panelRect.y + 36 * unit,
                width: panelRect.width - 36 * unit,
                height: 10 * unit,
            },
            hintRect: {
                x: cardRect.x + 28 * unit,
                y: cardRect.y + 188 * unit,
                width: cardWidth - 56 * unit,
                height: 18 * unit,
            },
            buttonRect: {
                x: cardRect.x + 20 * unit,
                y: cardRect.y + cardHeight - 82 * unit,
                width: cardWidth - 40 * unit,
                height: 40 * unit,
            },
            gardenButtonRect: {
                x: cardRect.x + 74 * unit,
                y: cardRect.y + cardHeight - 36 * unit,
                width: cardWidth - 148 * unit,
                height: 24 * unit,
            },
        };
    }

    private drawStaminaRecoverOverlay(graphics: Graphics, size: { width: number; height: number }): void {
        const layout = this.getStaminaRecoverOverlayLayout(size);
        const snapshot = this.getStaminaRecoverOverlaySnapshot();
        graphics.fillColor = COLORS.overlay;
        graphics.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        graphics.fill();

        const heroCenterX = layout.cardRect.x + layout.cardRect.width / 2 - size.width / 2;
        const heroCenterY = size.height / 2 - layout.cardRect.y - 34 * layout.unit;
        graphics.fillColor = new Color(255, 214, 110, 22);
        graphics.circle(heroCenterX, heroCenterY, 34 * layout.unit);
        graphics.fill();
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            {
                ...layout.cardRect,
                y: layout.cardRect.y + Math.max(4, 6 * layout.unit),
            },
            32 * layout.unit,
            new Color(120, 83, 49, 24),
            new Color(0, 0, 0, 0),
        );
        this.fillLayoutRect(graphics, size.width, size.height, layout.cardRect, 32 * layout.unit, COLORS.card, COLORS.border);
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            layout.panelRect,
            20 * layout.unit,
            new Color(255, 248, 236, 255),
            new Color(240, 226, 201, 228),
        );

        graphics.fillColor = new Color(255, 245, 225, 255);
        graphics.circle(heroCenterX, heroCenterY, 23 * layout.unit);
        graphics.fill();
        graphics.strokeColor = new Color(236, 188, 72, 192);
        graphics.lineWidth = Math.max(1, 1.4 * layout.unit);
        graphics.circle(heroCenterX, heroCenterY, 23 * layout.unit);
        graphics.stroke();
        this.drawStaminaGlyph(graphics, heroCenterX, heroCenterY, 1.76 * layout.unit);

        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            layout.meterRect,
            7 * layout.unit,
            new Color(244, 231, 206, 255),
            new Color(234, 219, 191, 220),
        );

        const currentRatio = snapshot.meterMaxValue > 0 ? snapshot.currentMeterProgress / snapshot.meterMaxValue : 0;
        const previewRatio = snapshot.meterMaxValue > 0 ? snapshot.previewMeterProgress / snapshot.meterMaxValue : 0;
        const currentWidth = Math.max(0, layout.meterRect.width * currentRatio);
        const previewWidth = Math.max(currentWidth, layout.meterRect.width * previewRatio);
        const meterLeft = layout.meterRect.x - size.width / 2;
        const meterTop = size.height / 2 - layout.meterRect.y - layout.meterRect.height;

        if (previewWidth > 0) {
            this.fillRoundRect(
                graphics,
                meterLeft,
                meterTop,
                previewWidth,
                layout.meterRect.height,
                Math.min(layout.meterRect.height / 2, previewWidth / 2),
                new Color(255, 230, 164, 255),
                new Color(0, 0, 0, 0),
            );
        }
        if (currentWidth > 0) {
            this.fillRoundRect(
                graphics,
                meterLeft,
                meterTop,
                currentWidth,
                layout.meterRect.height,
                Math.min(layout.meterRect.height / 2, currentWidth / 2),
                new Color(255, 204, 92, 255),
                new Color(0, 0, 0, 0),
            );
        }

        const previewCenterX = meterLeft + Math.max(8 * layout.unit, Math.min(layout.meterRect.width - 8 * layout.unit, previewWidth));
        const previewCenterY = meterTop + layout.meterRect.height / 2;
        graphics.fillColor = new Color(255, 251, 235, 236);
        graphics.circle(previewCenterX, previewCenterY, 5.8 * layout.unit);
        graphics.fill();
        this.drawStaminaGlyph(graphics, previewCenterX, previewCenterY, 0.56 * layout.unit);

        const buttonDisabled = this.staminaRecoverPending || !snapshot.actionEnabled;
        const buttonFill = buttonDisabled ? new Color(245, 234, 210, 255) : COLORS.primary;
        const buttonStroke = buttonDisabled ? new Color(224, 206, 178, 220) : COLORS.primaryStroke;
        this.drawHomeActionButton(
            graphics,
            layout.buttonRect.x - size.width / 2,
            size.height / 2 - layout.buttonRect.y - layout.buttonRect.height,
            layout.buttonRect.width,
            layout.buttonRect.height,
            20 * layout.unit,
            buttonFill,
            buttonStroke,
        );
        this.fillRoundRect(
            graphics,
            layout.buttonRect.x - size.width / 2 + 2 * layout.unit,
            size.height / 2 - layout.buttonRect.y - layout.buttonRect.height + 2 * layout.unit,
            layout.buttonRect.width - 4 * layout.unit,
            layout.buttonRect.height * 0.46,
            18 * layout.unit,
            new Color(255, 255, 255, 28),
            new Color(0, 0, 0, 0),
        );

        if (snapshot.gardenActionVisible) {
            this.fillLayoutRect(
                graphics,
                size.width,
                size.height,
                layout.gardenButtonRect,
                layout.gardenButtonRect.height / 2,
                new Color(255, 250, 240, 255),
                new Color(232, 213, 181, 220),
            );
            if (snapshot.gardenActionAlert) {
                const dotX = layout.gardenButtonRect.x + layout.gardenButtonRect.width - 9 * layout.unit - size.width / 2;
                const dotY = size.height / 2 - layout.gardenButtonRect.y - 7 * layout.unit;
                graphics.fillColor = new Color(255, 86, 77, 255);
                graphics.circle(dotX, dotY, 5.8 * layout.unit);
                graphics.fill();
                graphics.fillColor = new Color(255, 255, 255, 180);
                graphics.circle(dotX - 1.8 * layout.unit, dotY + 1.8 * layout.unit, 1.5 * layout.unit);
                graphics.fill();
            }
        }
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

    private getThemeDrawStageLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        chipRect: RectLayout;
        titleRect: RectLayout;
        subtitleRect: RectLayout;
        drawCardRect: RectLayout;
        activationCardRect: RectLayout;
        drawTitleRect: RectLayout;
        activationTitleRect: RectLayout;
        resultRect: RectLayout;
    } {
        const unit = Math.min(size.width / 357, size.height / 442);
        const inset = 24 * unit;
        const laneGap = 16 * unit;
        const drawTop = 92 * unit;
        const drawHeight = Math.min(126 * unit, Math.max(104 * unit, (size.height - drawTop - 54 * unit - laneGap) * 0.5));
        const activationTop = drawTop + drawHeight + laneGap;
        const activationHeight = Math.max(96 * unit, size.height - activationTop - 44 * unit);
        const visualWidth = 76 * unit;
        return {
            unit,
            chipRect: { x: 22 * unit, y: 18 * unit, width: 74 * unit, height: 22 * unit },
            titleRect: { x: 22 * unit, y: 48 * unit, width: size.width - 44 * unit, height: 30 * unit },
            subtitleRect: { x: 24 * unit, y: size.height - 36 * unit, width: size.width - 48 * unit, height: 20 * unit },
            drawCardRect: {
                x: inset,
                y: drawTop,
                width: size.width - inset * 2,
                height: drawHeight,
            },
            activationCardRect: {
                x: inset,
                y: activationTop,
                width: size.width - inset * 2,
                height: activationHeight,
            },
            drawTitleRect: { x: inset + visualWidth + 18 * unit, y: drawTop + 18 * unit, width: size.width - inset * 2 - visualWidth - 28 * unit, height: 20 * unit },
            activationTitleRect: { x: inset + visualWidth + 18 * unit, y: activationTop + 18 * unit, width: size.width - inset * 2 - visualWidth - 28 * unit, height: 20 * unit },
            resultRect: {
                x: inset + visualWidth + 18 * unit,
                y: activationTop + 48 * unit,
                width: size.width - inset * 2 - visualWidth - 28 * unit,
                height: 30 * unit,
            },
        };
    }

    private getThemeDrawActionLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        costRect: RectLayout;
        hintRect: RectLayout;
        buttonRects: RectLayout[];
    } {
        const unit = Math.min(size.width / 357, size.height / 92);
        const inset = 18 * unit;
        const buttonTop = size.height - 48 * unit;
        const gap = 10 * unit;
        const halfButtonWidth = (size.width - inset * 2 - gap) / 2;
        return {
            unit,
            costRect: { x: inset, y: 10 * unit, width: 132 * unit, height: 18 * unit },
            hintRect: { x: size.width - inset - 156 * unit, y: 10 * unit, width: 156 * unit, height: 18 * unit },
            buttonRects: [
                { x: inset, y: buttonTop, width: halfButtonWidth, height: 38 * unit },
                { x: inset + halfButtonWidth + gap, y: buttonTop, width: halfButtonWidth, height: 38 * unit },
            ],
        };
    }

    private getThemeDrawPoolLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        titleRect: RectLayout;
        countRect: RectLayout;
        cards: RectLayout[];
    } {
        const unit = Math.min(size.width / 357, size.height / 148);
        const inset = 12 * unit;
        const topLane = 30 * unit;
        const gap = 7 * unit;
        const cardWidth = (size.width - inset * 2 - gap * 2) / 3;
        const cardHeight = Math.max(50 * unit, (size.height - topLane - inset - gap) / 2);
        const cards = Array.from({ length: 6 }, (_, index) => {
            const column = index % 3;
            const row = Math.floor(index / 3);
            return {
                x: inset + column * (cardWidth + gap),
                y: topLane + row * (cardHeight + gap),
                width: cardWidth,
                height: cardHeight,
            };
        });
        return {
            unit,
            titleRect: { x: 18 * unit, y: 12 * unit, width: 86 * unit, height: 18 * unit },
            countRect: { x: size.width - 152 * unit, y: 14 * unit, width: 132 * unit, height: 14 * unit },
            cards,
        };
    }

    private getThemeDrawResultEntry(): CodexPageSummary['themeCardEntries'][number] | null {
        if (!this.runtime || !this.lastThemeDrawResult) {
            return null;
        }
        return this.runtime.codex.themeCardEntries.find((entry) => entry.cardId === this.lastThemeDrawResult?.themeCardId) ?? null;
    }

    private getThemeDrawPreviewEntries(): Array<CodexPageSummary['themeCardEntries'][number]> {
        if (!this.runtime) {
            return [];
        }
        const priority: Record<CodexPageSummary['themeCardEntries'][number]['stateKey'], number> = {
            drawable: 0,
            locked: 1,
            drawn: 2,
            unlocking: 3,
            queued: 4,
            unlocked: 5,
        };
        return [...this.runtime.codex.themeCardEntries]
            .filter((entry) => entry.stateKey === 'drawable' || entry.stateKey === 'locked')
            .sort((left, right) => {
                const stateDelta = priority[left.stateKey] - priority[right.stateKey];
                if (stateDelta !== 0) {
                    return stateDelta;
                }
                return left.discoverLevel - right.discoverLevel || right.drawWeight - left.drawWeight;
            });
    }

    private getThemeDrawActions(): Array<{ key: ThemeDrawActionKey; label: string; variant: 'primary' | 'secondary' }> {
        if (!this.runtime) {
            return [];
        }
        const canDraw = this.runtime.codex.themeCardDrawPoolCount > 0 && this.runtime.codex.drawAffordable;
        const drawAction: { key: ThemeDrawActionKey; label: string; variant: 'primary' | 'secondary' } = canDraw
            ? { key: 'drawOnce', label: '\u62bd\u4e00\u6b21', variant: 'secondary' }
            : { key: 'drawDisabled', label: this.runtime.codex.themeCardDrawPoolCount <= 0 ? '\u5361\u6c60\u6682\u7a7a' : '\u91d1\u5e01\u4e0d\u8db3', variant: 'secondary' };
        if (this.runtime.codex.unlockQueue[0]) {
            return [
                drawAction,
                { key: 'accelerateTheme', label: '\u5e7f\u544a\u52a0\u901f', variant: 'primary' },
            ];
        }
        const selectedCard = this.getSelectedCodexThemeCardEntry();
        const pendingCards = this.getCodexPendingThemeCardEntries();
        const pendingEntry = selectedCard?.stateKey === 'drawn' ? selectedCard : pendingCards[0] ?? null;
        if (pendingEntry && pendingEntry.queuePosition === null) {
            return [
                drawAction,
                { key: 'queueTheme', label: '\u5f00\u59cb\u6fc0\u6d3b', variant: 'primary' },
            ];
        }
        const allCollected = this.runtime.codex.drawableThemeCardCount <= 0 && this.runtime.codex.lockedThemeCardCount <= 0 && this.runtime.codex.drawnThemeCardCount <= 0 && this.runtime.codex.unlockingThemeCardCount <= 0;
        const activationAction: { key: ThemeDrawActionKey; label: string; variant: 'primary' | 'secondary' } = allCollected
            ? { key: 'openGarden', label: '\u8fdb\u5165\u82b1\u623f', variant: 'primary' }
            : { key: 'queueDisabled', label: '\u6682\u65e0\u5f85\u6fc0\u6d3b', variant: 'primary' };
        return [drawAction, activationAction];
    }

    private drawThemeDrawStageCard(graphics: Graphics, size: Readonly<{ width: number; height: number }>): void {
        if (!this.runtime) {
            return;
        }
        const layout = this.getThemeDrawStageLayout(size);
        const unit = layout.unit;
        const drawCardRect = layout.drawCardRect;
        const activationCardRect = layout.activationCardRect;
        const result = this.lastThemeDrawResult;
        const resultEntry = this.getThemeDrawResultEntry();
        const activeQueue = this.runtime.codex.unlockQueue[0] ?? null;
        const activeEntry = activeQueue
            ? this.runtime.codex.themeCardEntries.find((entry) => entry.cardId === activeQueue.themeCardId) ?? null
            : null;
        const pendingEntry = this.getCodexActivationCandidateEntry(this.runtime.codex);
        const activationEntry = activeEntry ?? pendingEntry;
        const now = Date.now();
        const revealAge = this.lastThemeDrawResultAt > 0 ? Math.max(0, now - this.lastThemeDrawResultAt) : 9999;
        const pulse = 0.5 + Math.sin(now / 620) * 0.5;

        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30 * unit, new Color(255, 250, 244, 255), COLORS.border);
        this.fillLayoutRect(graphics, size.width, size.height, { x: 12 * unit, y: 10 * unit, width: size.width - 24 * unit, height: size.height - 20 * unit }, 24 * unit, new Color(255, 247, 236, 255), new Color(255, 255, 255, 0));
        this.fillLayoutRect(graphics, size.width, size.height, layout.chipRect, 11 * unit, COLORS.warning, new Color(236, 205, 135, 218));
        this.fillLayoutRect(graphics, size.width, size.height, drawCardRect, 18 * unit, new Color(255, 252, 244, 255), new Color(236, 218, 184, 190));
        this.fillLayoutRect(graphics, size.width, size.height, activationCardRect, 18 * unit, activeEntry ? new Color(255, 247, 232, 255) : pendingEntry ? new Color(247, 252, 241, 255) : new Color(249, 245, 237, 255), activeEntry ? new Color(232, 190, 112, 210) : pendingEntry ? new Color(205, 226, 186, 210) : new Color(224, 214, 198, 190));
        this.fillLayoutRect(graphics, size.width, size.height, layout.drawTitleRect, 10 * unit, new Color(255, 245, 218, 255), new Color(236, 205, 135, 180));
        this.fillLayoutRect(graphics, size.width, size.height, layout.activationTitleRect, 10 * unit, activeEntry ? new Color(255, 239, 216, 255) : pendingEntry ? new Color(244, 250, 238, 255) : new Color(244, 240, 232, 255), activeEntry || pendingEntry ? new Color(205, 226, 186, 190) : COLORS.border);

        const visualWidth = 68 * unit;
        const visualHeight = Math.min(88 * unit, drawCardRect.height - 22 * unit);
        const drawVisualRect = {
            x: drawCardRect.x + 14 * unit,
            y: drawCardRect.y + (drawCardRect.height - visualHeight) / 2,
            width: visualWidth,
            height: visualHeight,
        };
        const activationVisualRect = {
            x: activationCardRect.x + 14 * unit,
            y: activationCardRect.y + (activationCardRect.height - visualHeight) / 2,
            width: visualWidth,
            height: visualHeight,
        };
        const stageCenterX = drawVisualRect.x + drawVisualRect.width / 2 - size.width / 2;
        const stageCenterY = size.height / 2 - drawVisualRect.y - drawVisualRect.height / 2;
        graphics.fillColor = new Color(255, 228, 154, result ? 42 : 34 + Math.round(28 * pulse));
        graphics.circle(stageCenterX, stageCenterY, drawVisualRect.width * (0.88 + pulse * 0.035));
        graphics.fill();
        graphics.strokeColor = new Color(233, 198, 130, result ? 92 : 78);
        graphics.lineWidth = Math.max(1, 1.1 * unit);
        graphics.circle(stageCenterX, stageCenterY, drawVisualRect.width * 0.9);
        graphics.stroke();

        for (let index = 0; index < 11; index += 1) {
            const angle = now / 1800 + index * 0.7;
            const orbit = drawVisualRect.width * (0.48 + (index % 3) * 0.06);
            graphics.fillColor = new Color(255, 214, 102, 42 + (index % 2) * 28);
            graphics.circle(stageCenterX + Math.cos(angle) * orbit, stageCenterY + Math.sin(angle * 0.86) * orbit * 0.38, (1.5 + (index % 3) * 0.35) * unit);
            graphics.fill();
        }

        if (result && resultEntry) {
            const pop = revealAge < 520 ? 1 + (1 - revealAge / 520) * 0.08 : 1;
            const drawWidth = drawVisualRect.width * pop;
            const drawHeight = drawVisualRect.height * pop;
            const drawX = drawVisualRect.x + (drawVisualRect.width - drawWidth) / 2;
            const drawY = drawVisualRect.y + (drawVisualRect.height - drawHeight) / 2;
            this.fillLayoutRect(graphics, size.width, size.height, { x: drawX - 8 * unit, y: drawY + 8 * unit, width: drawWidth + 16 * unit, height: drawHeight }, 20 * unit, new Color(140, 105, 56, 22), new Color(255, 255, 255, 0));
            this.fillLayoutRect(graphics, size.width, size.height, { x: drawX - 6 * unit, y: drawY - 6 * unit, width: drawWidth + 12 * unit, height: drawHeight + 12 * unit }, 18 * unit, new Color(255, 244, 214, 255), new Color(232, 185, 80, 230));
            this.drawCodexThemeMiniArt(
                graphics,
                resultEntry.themeId,
                drawX - size.width / 2,
                size.height / 2 - drawY - drawHeight,
                drawWidth,
                drawHeight,
                14 * unit,
                true,
                resultEntry.unlockedBatchCount / Math.max(1, resultEntry.totalBatchCount),
                resultEntry.cardId,
            );
            this.fillLayoutRect(
                graphics,
                size.width,
                size.height,
                { x: drawX + drawWidth - 48 * unit, y: drawY + 10 * unit, width: 38 * unit, height: 20 * unit },
                10 * unit,
                resultEntry.rarity === 'SSR' ? new Color(255, 230, 180, 246) : resultEntry.rarity === 'SR' ? new Color(255, 232, 241, 246) : new Color(238, 247, 231, 246),
                new Color(235, 205, 145, 170),
            );
        } else {
            this.drawCodexThemeCardBack(
                graphics,
                drawVisualRect.x - size.width / 2,
                size.height / 2 - drawVisualRect.y - drawVisualRect.height,
                drawVisualRect.width,
                drawVisualRect.height,
                unit,
                this.runtime.codex.drawAffordable,
            );
        }
        if (activationEntry) {
            this.drawCodexThemeMiniArt(
                graphics,
                activationEntry.themeId,
                activationVisualRect.x - size.width / 2,
                size.height / 2 - activationVisualRect.y - activationVisualRect.height,
                activationVisualRect.width,
                activationVisualRect.height,
                14 * unit,
                true,
                activationEntry.unlockedBatchCount / Math.max(1, activationEntry.totalBatchCount),
                activationEntry.cardId,
            );
            if (activeQueue && activeQueue.totalMs > 0) {
                const progress = Math.max(0.08, Math.min(1, 1 - activeQueue.remainingMs / activeQueue.totalMs));
                const barWidth = activationVisualRect.width - 10 * unit;
                const barHeight = 6 * unit;
                const barX = activationVisualRect.x + 5 * unit;
                const barY = activationVisualRect.y + activationVisualRect.height - 12 * unit;
                this.fillLayoutRect(graphics, size.width, size.height, { x: barX, y: barY, width: barWidth, height: barHeight }, barHeight / 2, new Color(236, 224, 204, 255), new Color(0, 0, 0, 0));
                this.fillLayoutRect(graphics, size.width, size.height, { x: barX, y: barY, width: Math.max(barHeight, barWidth * progress), height: barHeight }, barHeight / 2, COLORS.success, new Color(0, 0, 0, 0));
            }
        } else {
            this.drawCodexActivationEmptySlot(
                graphics,
                activationVisualRect.x - size.width / 2,
                size.height / 2 - activationVisualRect.y - activationVisualRect.height,
                activationVisualRect.width,
                activationVisualRect.height,
                unit,
                'empty',
            );
        }
    }

    private drawThemeDrawActionPanel(graphics: Graphics, size: Readonly<{ width: number; height: number }>): void {
        if (!this.runtime) {
            return;
        }
        const layout = this.getThemeDrawActionLayout(size);
        const unit = layout.unit;
        const actions = this.getThemeDrawActions();
        const drawState = this.getCodexGardenDrawState();
        this.themeDrawActionRects = [];

        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, new Color(255, 251, 246, 255), COLORS.border);
        this.fillLayoutRect(graphics, size.width, size.height, { x: 10 * unit, y: 8 * unit, width: size.width - 20 * unit, height: 24 * unit }, 12 * unit, new Color(255, 247, 237, 255), new Color(255, 255, 255, 0));
        this.drawMiniSunshineGlyph(graphics, layout.costRect.x + 8 * unit - size.width / 2, size.height / 2 - layout.costRect.y - 9 * unit, 3.6 * unit, Date.now() / 900);

        actions.forEach((action, index) => {
            const rect = layout.buttonRects[Math.min(index, 1)];
            const enabled =
                action.key === 'drawOnce' || action.key === 'drawAgain'
                    ? this.runtime!.codex.drawAffordable && this.runtime!.codex.themeCardDrawPoolCount > 0
                    : action.key === 'queueTheme' || action.key === 'accelerateTheme' || action.key === 'openGarden' || action.key === 'returnCodex' || action.key === 'goLevel';
            this.drawSecondaryActionButton(
                graphics,
                rect.x - size.width / 2,
                size.height / 2 - rect.y - rect.height,
                rect.width,
                rect.height,
                18 * unit,
                action.variant === 'primary' && enabled ? COLORS.primary : new Color(244, 240, 232, 255),
                action.variant === 'primary' && enabled ? COLORS.primaryStroke : COLORS.border,
                action.variant === 'primary' && enabled,
            );
            this.themeDrawActionRects.push({ key: action.key, rect });
        });

        if (drawState.mode === 'locked' || !drawState.enabled) {
            graphics.fillColor = new Color(255, 255, 255, 70);
            graphics.circle(size.width / 2 - 42 * unit, size.height / 2 - 32 * unit, 11 * unit);
            graphics.fill();
        }
    }

    private drawThemeDrawPoolWall(graphics: Graphics, size: Readonly<{ width: number; height: number }>): void {
        if (!this.runtime) {
            return;
        }
        const layout = this.getThemeDrawPoolLayout(size);
        const unit = layout.unit;
        const entries = this.getThemeDrawPreviewEntries().slice(0, 6);
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 24 * unit, new Color(255, 250, 245, 255), COLORS.border);
        this.fillLayoutRect(graphics, size.width, size.height, layout.titleRect, 9 * unit, new Color(238, 247, 231, 255), new Color(207, 226, 185, 210));

        layout.cards.forEach((rect, index) => {
            const entry = entries[index] ?? null;
            if (!entry && entries.length <= 0 && index > 0) {
                return;
            }
            const contentRevealed = this.isCodexThemeCardContentRevealed(entry);
            const active = !!entry && entry.stateKey !== 'locked';
            const drawable = entry?.stateKey === 'drawable';
            const selected = !!entry && entry.cardId === this.runtime?.codex.selectedThemeCardId;
            const stroke = selected
                ? new Color(223, 172, 58, 238)
                : drawable
                  ? new Color(235, 198, 122, 220)
                  : active
                    ? new Color(224, 214, 198, 215)
                    : new Color(231, 223, 211, 190);
            this.fillLayoutRect(graphics, size.width, size.height, rect, 15 * unit, active ? new Color(255, 252, 247, 255) : new Color(248, 244, 237, 255), stroke);
            this.themeDrawPoolCardRects.push({
                index,
                rect,
                cardId: entry?.cardId ?? null,
            });
            const previewRect = {
                x: rect.x + 8 * unit,
                y: rect.y + 8 * unit,
                width: Math.min(48 * unit, rect.width * 0.36),
                height: rect.height - 16 * unit,
            };
            if (entry && contentRevealed) {
                this.drawCodexThemeMiniArt(
                    graphics,
                    entry.themeId,
                    previewRect.x - size.width / 2,
                    size.height / 2 - previewRect.y - previewRect.height,
                    previewRect.width,
                    previewRect.height,
                    9 * unit,
                    entry.stateKey !== 'locked',
                    entry.unlockedBatchCount / Math.max(1, entry.totalBatchCount),
                    entry.cardId,
                );
            } else {
                this.drawCodexThemeCardBack(
                    graphics,
                    previewRect.x - size.width / 2,
                    size.height / 2 - previewRect.y - previewRect.height,
                    previewRect.width,
                    previewRect.height,
                    unit,
                    drawable,
                );
            }
        });
    }

    private getCodexGardenDrawState(): {
        mode: CodexGardenDrawMode;
        title: string;
        countText: string;
        metaText: string;
        buttonText: string;
        enabled: boolean;
    } {
        if (!this.runtime) {
            return {
                mode: 'locked',
                title: '抽主题',
                countText: '主线推进后新主题入池',
                metaText: '继续闯关解锁更多插画',
                buttonText: '去闯关',
                enabled: true,
            };
        }

        const codex = this.runtime.codex;
        const coinDeficit = Math.max(0, codex.themeDrawCost - this.runtime.coins);
        const hasNewCard = codex.drawableThemeCardCount > 0;
        const allCardsUnlocked = codex.unlockedThemeCardCount >= codex.totalThemeCardCount;

        if (hasNewCard) {
            return {
                mode: 'new-card',
                title: '抽主题卡',
                countText: `卡池 ${codex.themeCardDrawPoolCount} 张`,
                metaText: `${codex.themeDrawCost} 金币/次，抽中后收入卡匣`,
                buttonText: codex.drawAffordable ? '去抽卡' : `差 ${coinDeficit} 金币`,
                enabled: codex.drawAffordable,
            };
        }

        if (allCardsUnlocked) {
            return {
                mode: 'complete',
                title: '主题已收齐',
                countText: `当前 ${codex.unlockedThemeCardCount}/${codex.totalThemeCardCount} 已收集`,
                metaText: '后续开放新卡后再抽取',
                buttonText: '进入花房',
                enabled: true,
            };
        }

        return {
            mode: 'locked',
            title: '暂无新卡',
            countText: codex.lockedThemeCardCount > 0 ? `还有 ${codex.lockedThemeCardCount} 张主线入池` : '新卡规划中',
            metaText: '继续闯关，主题卡入池后再抽取',
            buttonText: '去闯关',
            enabled: true,
        };
    }

    private getSelectedCodexThemeCardEntry(): CodexPageSummary['themeCardEntries'][number] | null {
        const codex = this.runtime?.codex ?? null;
        if (!codex) {
            return null;
        }
        if (codex.selectedThemeCardId) {
            const selected = codex.themeCardEntries.find((entry) => entry.cardId === codex.selectedThemeCardId) ?? null;
            if (selected) {
                return selected;
            }
        }
        return (
            codex.themeCardEntries.find((entry) => entry.stateKey === 'drawn') ??
            codex.themeCardEntries.find((entry) => entry.stateKey === 'unlocking') ??
            codex.themeCardEntries.find((entry) => entry.stateKey === 'queued') ??
            null
        );
    }

    private getCodexActivationCandidateEntry(codex: CodexPageSummary): CodexPageSummary['themeCardEntries'][number] | null {
        if (codex.lastDrawnThemeCardId) {
            const lastDrawn = codex.themeCardEntries.find(
                (entry) => entry.cardId === codex.lastDrawnThemeCardId && entry.stateKey === 'drawn',
            );
            if (lastDrawn) {
                return lastDrawn;
            }
        }
        if (codex.selectedThemeCardId) {
            const selected = codex.themeCardEntries.find(
                (entry) => entry.cardId === codex.selectedThemeCardId && entry.stateKey === 'drawn',
            );
            if (selected) {
                return selected;
            }
        }
        return codex.themeCardEntries.find((entry) => entry.stateKey === 'drawn') ?? null;
    }

    private getCodexSelectedOrLightingThemeCardEntry(): CodexPageSummary['themeCardEntries'][number] | null {
        return this.getSelectedCodexThemeCardEntry() ?? this.getCurrentCodexLightingThemeCardEntry();
    }

    private getCurrentCodexLightingThemeCardEntry(): CodexPageSummary['themeCardEntries'][number] | null {
        const codex = this.runtime?.codex ?? null;
        if (!codex) {
            return null;
        }
        const gardenCardId = this.runtime?.gardenPage.currentLightingThemeCardId ?? this.runtime?.codex.currentLightingThemeCardId ?? null;
        return gardenCardId
            ? codex.themeCardEntries.find((entry) => entry.cardId === gardenCardId && entry.stateKey === 'unlocked') ?? null
            : null;
    }

    private getCodexPendingThemeCardEntries(): Array<CodexPageSummary['themeCardEntries'][number]> {
        return this.runtime?.codex.themeCardEntries.filter((entry) => entry.stateKey === 'drawn') ?? [];
    }

    private drawCodexGardenHeroCard(graphics: Graphics, size: { width: number; height: number }): void {
        if (!this.runtime) {
            return;
        }
        const layout = this.getCodexGardenHeroCardLayout(size);
        const unit = layout.unit;
        const ownedCount = this.getCodexGardenOwnedEntries().length;
        const targetCount = this.getCodexGardenTargetEntries().length;
        const completedCount = this.runtime.codex.themeCardEntries.filter((entry) => entry.stateKey === 'unlocked' && entry.unlockedBatchCount >= entry.totalBatchCount).length;
        const chipFill = new Color(238, 247, 231, 255);
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 28 * unit, new Color(255, 251, 246, 255), COLORS.border);
        this.fillLayoutRect(graphics, size.width, size.height, layout.chipRect, 9 * unit, chipFill, new Color(0, 0, 0, 0));
        this.fillLayoutRect(graphics, size.width, size.height, layout.artRect, 18 * unit, new Color(255, 247, 235, 255), new Color(236, 221, 197, 228));
        this.fillLayoutRect(
            graphics,
            size.width,
            size.height,
            {
                x: layout.titleRect.x - 8 * unit,
                y: layout.titleRect.y - 4 * unit,
                width: layout.titleRect.width + 16 * unit,
                height: 72 * unit,
            },
            16 * unit,
            new Color(255, 253, 248, 182),
            new Color(0, 0, 0, 0),
        );
        const iconCenterX = layout.artRect.x + layout.artRect.width / 2 - size.width / 2;
        const iconCenterY = size.height / 2 - layout.artRect.y - layout.artRect.height / 2;
        this.drawCodexThemeCardBack(
            graphics,
            iconCenterX - 28 * unit,
            iconCenterY - 38 * unit,
            56 * unit,
            76 * unit,
            unit,
            ownedCount > 0,
        );
        const progressRatio = this.runtime.codex.totalThemeCardCount > 0 ? ownedCount / this.runtime.codex.totalThemeCardCount : 0;
        this.fillLayoutRect(graphics, size.width, size.height, layout.progressRect, 4 * unit, new Color(239, 228, 201, 255), new Color(0, 0, 0, 0));
        if (progressRatio > 0) {
            this.fillLayoutRect(
                graphics,
                size.width,
                size.height,
                {
                    ...layout.progressRect,
                    width: Math.max(12 * unit, layout.progressRect.width * progressRatio),
                },
                4 * unit,
                COLORS.success,
                new Color(0, 0, 0, 0),
            );
        }
        this.fillLayoutRect(graphics, size.width, size.height, layout.litRect, 8 * unit, new Color(255, 248, 231, 255), new Color(236, 222, 196, 180));
        this.fillLayoutRect(graphics, size.width, size.height, layout.slotRect, 8 * unit, new Color(244, 248, 239, 255), new Color(216, 231, 199, 180));
        this.fillLayoutRect(graphics, size.width, size.height, layout.countdownRect, 8 * unit, new Color(255, 246, 232, 255), new Color(236, 222, 196, 160));
        this.codexGardenHeroActionRects = [];
        void completedCount;
        void targetCount;
    }

    private drawCodexThemeCardBack(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        unit: number,
        active: boolean,
    ): void {
        const fill = active ? new Color(255, 244, 218, 255) : new Color(245, 239, 228, 255);
        const stroke = active ? new Color(224, 178, 63, 228) : new Color(218, 207, 190, 228);
        this.fillRoundRect(graphics, x, y, width, height, 10 * unit, fill, stroke);
        this.fillRoundRect(
            graphics,
            x + 5 * unit,
            y + 5 * unit,
            width - 10 * unit,
            height - 10 * unit,
            8 * unit,
            new Color(255, 252, 244, active ? 130 : 95),
            new Color(235, 213, 166, active ? 128 : 80),
        );
        const centerX = x + width / 2;
        const centerY = y + height * 0.55;
        const petalRadius = 4.8 * unit;
        const orbit = 9.5 * unit;
        for (let index = 0; index < 8; index += 1) {
            const angle = (Math.PI * 2 * index) / 8;
            graphics.fillColor = active ? new Color(248, 211, 126, 132) : new Color(201, 190, 172, 110);
            graphics.circle(centerX + Math.cos(angle) * orbit, centerY + Math.sin(angle) * orbit, petalRadius);
            graphics.fill();
        }
        graphics.fillColor = active ? new Color(227, 165, 54, 190) : new Color(170, 155, 132, 150);
        graphics.circle(centerX, centerY, 5.8 * unit);
        graphics.fill();
        graphics.strokeColor = active ? new Color(204, 145, 42, 148) : new Color(160, 146, 124, 110);
        graphics.lineWidth = Math.max(1.2, 1.4 * unit);
        graphics.moveTo(centerX - 11 * unit, y + 12 * unit);
        graphics.quadraticCurveTo(centerX, y + 18 * unit, centerX + 11 * unit, y + 12 * unit);
        graphics.stroke();
    }

    private drawCodexActivationEmptySlot(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        unit: number,
        mode: 'empty' | 'pending' | 'complete',
    ): void {
        const waiting = mode === 'pending';
        const complete = mode === 'complete';
        const frameFill = complete ? new Color(247, 252, 241, 255) : waiting ? new Color(255, 247, 232, 255) : new Color(249, 244, 235, 255);
        const frameStroke = complete ? new Color(205, 225, 189, 210) : waiting ? new Color(230, 205, 151, 220) : new Color(221, 210, 194, 205);
        this.fillRoundRect(graphics, x, y, width, height, 14 * unit, frameFill, frameStroke);
        this.fillRoundRect(
            graphics,
            x + 8 * unit,
            y + 8 * unit,
            width - 16 * unit,
            height - 16 * unit,
            12 * unit,
            new Color(255, 252, 246, complete ? 138 : 118),
            new Color(255, 255, 255, 0),
        );

        const cardWidth = Math.min(width * 0.58, 66 * unit);
        const cardHeight = Math.min(height * 0.58, 82 * unit);
        const cardX = x + (width - cardWidth) / 2;
        const cardY = y + height * 0.18;
        const pedestalY = y + height * 0.77;
        this.fillRoundRect(
            graphics,
            x + width * 0.22,
            pedestalY,
            width * 0.56,
            13 * unit,
            7 * unit,
            complete ? new Color(222, 236, 209, 210) : new Color(234, 222, 203, 210),
            new Color(255, 255, 255, 0),
        );
        this.fillRoundRect(
            graphics,
            x + width * 0.3,
            pedestalY - 9 * unit,
            width * 0.4,
            16 * unit,
            8 * unit,
            complete ? new Color(238, 247, 229, 220) : new Color(245, 235, 217, 220),
            frameStroke,
        );
        this.drawCodexThemeCardBack(graphics, cardX, cardY, cardWidth, cardHeight, unit, waiting);

        const glintAlpha = waiting ? 160 : complete ? 126 : 82;
        graphics.strokeColor = waiting ? new Color(226, 164, 56, glintAlpha) : complete ? new Color(145, 181, 118, glintAlpha) : new Color(178, 160, 132, glintAlpha);
        graphics.lineWidth = Math.max(1, 1.2 * unit);
        const arcY = y + height * 0.14;
        graphics.moveTo(x + width * 0.25, arcY);
        graphics.quadraticCurveTo(x + width * 0.5, arcY - 8 * unit, x + width * 0.75, arcY);
        graphics.stroke();

        for (let index = 0; index < 3; index += 1) {
            const dotX = x + width * (0.34 + index * 0.16);
            const dotY = y + height * 0.86 + (index % 2) * 2 * unit;
            graphics.fillColor = waiting ? new Color(231, 181, 75, 136) : new Color(188, 174, 150, 92);
            graphics.circle(dotX, dotY, (1.6 + index * 0.2) * unit);
            graphics.fill();
        }
    }

    private getCodexGardenLibraryEntries(): Array<{ entry: CodexPageSummary['themeCardEntries'][number]; sourceIndex: number }> {
        return this.runtime
            ? this.runtime.codex.themeCardEntries.map((entry, sourceIndex) => ({
                  entry,
                  sourceIndex,
              }))
            : [];
    }

    private getCodexGardenOwnedEntries(): Array<{ entry: CodexPageSummary['themeCardEntries'][number]; sourceIndex: number }> {
        return this.getCodexGardenLibraryEntries()
            .filter(({ entry }) => entry.stateKey === 'drawn' || entry.stateKey === 'unlocking' || entry.stateKey === 'queued' || entry.stateKey === 'unlocked')
            .sort((left, right) => right.entry.unlockedBatchCount - left.entry.unlockedBatchCount || left.sourceIndex - right.sourceIndex);
    }

    private getCodexGardenTargetEntries(): Array<{ entry: CodexPageSummary['themeCardEntries'][number]; sourceIndex: number }> {
        const targetPriority: Record<CodexPageSummary['themeCardEntries'][number]['stateKey'], number> = {
            drawable: 0,
            locked: 1,
            drawn: 2,
            unlocking: 3,
            queued: 4,
            unlocked: 5,
        };
        return this.getCodexGardenLibraryEntries()
            .filter(({ entry }) => entry.stateKey === 'drawable' || entry.stateKey === 'locked')
            .sort((left, right) => targetPriority[left.entry.stateKey] - targetPriority[right.entry.stateKey] || left.sourceIndex - right.sourceIndex);
    }

    private ensureCodexThemeCardFrameLoaded(assetId: string): void {
        if (this.codexThemeCardSpriteFrameRequests[assetId]) {
            return;
        }
        const assetPath = getThemeCardAssetPath(assetId);
        if (!assetPath) {
            this.codexThemeCardSpriteFrames[assetId] = null;
            return;
        }
        this.codexThemeCardSpriteFrameRequests[assetId] = true;
        resources.load(`${assetPath}/spriteFrame`, SpriteFrame, (error, frame) => {
            if (!this.isComponentAlive()) {
                return;
            }
            this.codexThemeCardSpriteFrames[assetId] = error ? null : frame;
            if (!error && this.runtime) {
                this.renderDecorations();
            }
        });
    }

    private syncCodexThemeCardSprite(
        graphics: Graphics,
        assetId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        opacity: number,
    ): boolean {
        if (!getThemeCardAssetPath(assetId)) {
            return false;
        }
        if (!(assetId in this.codexThemeCardSpriteFrames)) {
            this.ensureCodexThemeCardFrameLoaded(assetId);
            return false;
        }
        const frame = this.codexThemeCardSpriteFrames[assetId] ?? null;
        if (!frame) {
            return false;
        }

        const parent = graphics.node;
        const clipKey = `${parent.name}:${assetId}:${Math.round(x)}:${Math.round(y)}:${Math.round(width)}:${Math.round(height)}`;
        let clipNode = this.codexThemeCardSpriteNodes[clipKey] ?? null;
        if (!this.isNodeAvailable(clipNode)) {
            clipNode = new Node(`CodexThemeCardClip-${assetId}`);
            clipNode.layer = parent.layer;
            clipNode.parent = parent;
            clipNode.addComponent(UITransform);
            const mask = clipNode.addComponent(Mask);
            mask.type = Mask.Type.GRAPHICS_RECT;
            this.codexThemeCardSpriteNodes[clipKey] = clipNode;
        }

        clipNode.layer = parent.layer;
        clipNode.parent = parent;
        const clipTransform = clipNode.getComponent(UITransform) ?? clipNode.addComponent(UITransform);
        clipTransform.setContentSize(width, height);
        clipNode.setPosition(x + width / 2, y + height / 2, 0);
        clipNode.active = true;
        const mask = clipNode.getComponent(Mask) ?? clipNode.addComponent(Mask);
        mask.type = Mask.Type.GRAPHICS_RECT;
        const maskGraphics = clipNode.getComponent(Graphics) ?? clipNode.addComponent(Graphics);
        maskGraphics.clear();
        maskGraphics.fillColor = new Color(255, 255, 255, 255);
        maskGraphics.roundRect(-width / 2, -height / 2, width, height, radius);
        maskGraphics.fill();

        const spriteKey = `${clipKey}:sprite`;
        let spriteNode = this.codexThemeCardSpriteNodes[spriteKey] ?? null;
        if (!this.isNodeAvailable(spriteNode)) {
            spriteNode = new Node(`CodexThemeCardSprite-${assetId}`);
            spriteNode.layer = clipNode.layer;
            spriteNode.parent = clipNode;
            spriteNode.addComponent(UITransform);
            spriteNode.addComponent(UIOpacity);
            const sprite = spriteNode.addComponent(Sprite);
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;
            this.codexThemeCardSpriteNodes[spriteKey] = spriteNode;
        }

        spriteNode.layer = clipNode.layer;
        spriteNode.parent = clipNode;
        spriteNode.active = true;
        const sprite = spriteNode.getComponent(Sprite) ?? spriteNode.addComponent(Sprite);
        const transform = spriteNode.getComponent(UITransform) ?? spriteNode.addComponent(UITransform);
        const opacityComponent = spriteNode.getComponent(UIOpacity) ?? spriteNode.addComponent(UIOpacity);
        const runtimeFrame = frame as SpriteFrame & { originalSize?: { width: number; height: number } };
        const runtimeRect = frame.rect as unknown as { width: number; height: number };
        const rawSize = runtimeFrame.originalSize ?? { width: runtimeRect.width, height: runtimeRect.height };
        const sourceWidth = Math.max(1, rawSize.width);
        const sourceHeight = Math.max(1, rawSize.height);
        const scale = Math.max(width / sourceWidth, height / sourceHeight);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        transform.setContentSize(sourceWidth * scale, sourceHeight * scale);
        spriteNode.setPosition(0, 0, 0);
        spriteNode.setScale(1, 1, 1);
        opacityComponent.opacity = Math.max(0, Math.min(255, Math.round(opacity)));
        return true;
    }

    private drawCodexThemeMiniArt(
        graphics: Graphics,
        themeId: string,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        active: boolean,
        progress = 0,
        cardId?: string,
    ): void {
        const alpha = active ? 255 : 168;
        const tint = (color: Color, overrideAlpha = alpha): Color => new Color(color.r, color.g, color.b, overrideAlpha);
        const progressRatio = Math.max(0, Math.min(1, progress));
        const assetId = cardId && getThemeCardAssetPath(cardId) ? cardId : themeId;
        const hasUploadedCard = this.syncCodexThemeCardSprite(graphics, assetId, x, y, width, height, radius, alpha);
        if (hasUploadedCard) {
            if (progressRatio > 0 && progressRatio < 1) {
                const barWidth = width * 0.58;
                const barHeight = Math.max(3, height * 0.045);
                this.fillRoundRect(
                    graphics,
                    x + width * 0.21,
                    y + height * 0.1,
                    barWidth,
                    barHeight,
                    barHeight / 2,
                    tint(new Color(238, 226, 205, 255), active ? 210 : 130),
                    new Color(0, 0, 0, 0),
                );
                this.fillRoundRect(
                    graphics,
                    x + width * 0.21,
                    y + height * 0.1,
                    Math.max(barHeight, barWidth * progressRatio),
                    barHeight,
                    barHeight / 2,
                    tint(COLORS.success, active ? 235 : 150),
                    new Color(0, 0, 0, 0),
                );
            }
            if (!active) {
                this.fillRoundRect(graphics, x, y, width, height, radius, new Color(255, 250, 242, 72), new Color(0, 0, 0, 0));
            }
            return;
        }
        const baseFill =
            themeId === 'terrace-house'
                ? tint(new Color(255, 241, 227, 255))
                : themeId === 'glass-garden'
                  ? tint(new Color(232, 242, 251, 255))
                  : tint(new Color(246, 242, 232, 255));
        this.fillRoundRect(graphics, x, y, width, height, radius, baseFill, new Color(0, 0, 0, 0));

        if (themeId === 'terrace-house') {
            graphics.fillColor = tint(new Color(242, 214, 178, 255));
            graphics.ellipse(x + width * 0.58, y + height * 0.76, width * 0.38, height * 0.16);
            graphics.fill();
            graphics.fillColor = tint(new Color(255, 251, 244, 255));
            graphics.roundRect(x + width * 0.18, y + height * 0.2, width * 0.64, height * 0.36, radius * 0.46);
            graphics.fill();
            graphics.strokeColor = tint(new Color(180, 142, 108, 220), active ? 220 : 130);
            graphics.lineWidth = Math.max(1, width * 0.018);
            graphics.moveTo(x + width * 0.2, y + height * 0.34);
            graphics.lineTo(x + width * 0.8, y + height * 0.34);
            graphics.stroke();
            graphics.fillColor = tint(new Color(246, 187, 87, 255));
            [0.34, 0.44, 0.54, 0.64].forEach((ratio) => {
                graphics.circle(x + width * ratio, y + height * 0.76, width * 0.025);
                graphics.fill();
            });
        } else if (themeId === 'glass-garden') {
            graphics.fillColor = tint(new Color(211, 229, 244, 255));
            graphics.roundRect(x + width * 0.18, y + height * 0.2, width * 0.64, height * 0.44, radius * 0.5);
            graphics.fill();
            graphics.strokeColor = tint(new Color(140, 175, 205, 230), active ? 230 : 138);
            graphics.lineWidth = Math.max(1, width * 0.018);
            graphics.moveTo(x + width * 0.24, y + height * 0.2);
            graphics.lineTo(x + width * 0.42, y + height * 0.62);
            graphics.lineTo(x + width * 0.62, y + height * 0.2);
            graphics.moveTo(x + width * 0.5, y + height * 0.62);
            graphics.lineTo(x + width * 0.76, y + height * 0.2);
            graphics.stroke();
            graphics.fillColor = tint(new Color(255, 238, 151, 255));
            [0.32, 0.56, 0.72].forEach((ratio, index) => {
                graphics.circle(x + width * ratio, y + height * (0.72 + index * 0.04), width * 0.022);
                graphics.fill();
            });
        } else {
            graphics.fillColor = tint(new Color(219, 235, 202, 255));
            graphics.ellipse(x + width * 0.54, y + height * 0.2, width * 0.38, height * 0.13);
            graphics.fill();
            graphics.fillColor = tint(new Color(255, 251, 244, 255));
            graphics.roundRect(x + width * 0.16, y + height * 0.36, width * 0.24, height * 0.34, radius * 0.36);
            graphics.fill();
            graphics.strokeColor = tint(new Color(190, 181, 163, 220), active ? 220 : 132);
            graphics.lineWidth = Math.max(1, width * 0.018);
            graphics.moveTo(x + width * 0.16, y + height * 0.5);
            graphics.lineTo(x + width * 0.28, y + height * 0.7);
            graphics.lineTo(x + width * 0.4, y + height * 0.5);
            graphics.stroke();
            graphics.strokeColor = tint(new Color(128, 155, 88, 220), active ? 220 : 132);
            graphics.moveTo(x + width * 0.52, y + height * 0.22);
            graphics.bezierCurveTo(x + width * 0.48, y + height * 0.42, x + width * 0.56, y + height * 0.58, x + width * 0.62, y + height * 0.76);
            graphics.stroke();
            graphics.fillColor = tint(new Color(246, 194, 99, 255));
            [0.52, 0.58, 0.64, 0.7].forEach((ratio) => {
                graphics.circle(x + width * ratio, y + height * 0.72, width * 0.026);
                graphics.fill();
            });
        }

        if (progressRatio > 0 && progressRatio < 1) {
            const barWidth = width * 0.58;
            const barHeight = Math.max(3, height * 0.045);
            this.fillRoundRect(
                graphics,
                x + width * 0.21,
                y + height * 0.1,
                barWidth,
                barHeight,
                barHeight / 2,
                tint(new Color(238, 226, 205, 255), active ? 210 : 130),
                new Color(0, 0, 0, 0),
            );
            this.fillRoundRect(
                graphics,
                x + width * 0.21,
                y + height * 0.1,
                Math.max(barHeight, barWidth * progressRatio),
                barHeight,
                barHeight / 2,
                tint(COLORS.success, active ? 235 : 150),
                new Color(0, 0, 0, 0),
            );
        }

        if (!active) {
            this.fillRoundRect(graphics, x, y, width, height, radius, new Color(255, 250, 242, 62), new Color(0, 0, 0, 0));
        }
    }

    private getCodexGardenHeroCardLayout(size: Readonly<{ width: number; height: number }>): {
        unit: number;
        chipRect: RectLayout;
        titleRect: RectLayout;
        subtitleRect: RectLayout;
        artRect: RectLayout;
        litRect: RectLayout;
        slotRect: RectLayout;
        progressRect: RectLayout;
        countdownRect: RectLayout;
        secondaryButtonRect: RectLayout;
        primaryButtonRect: RectLayout;
        fullButtonRect: RectLayout;
    } {
        const unit = Math.min(size.width / 357, size.height / 224);
        const outerInset = 16 * unit;
        const topInset = 14 * unit;
        const artTop = 38 * unit;
        const artHeight = Math.max(132 * unit, size.height - artTop - 18 * unit);
        const artRect: RectLayout = {
            x: outerInset,
            y: artTop,
            width: 128 * unit,
            height: artHeight,
        };
        const contentX = artRect.x + artRect.width + 18 * unit;
        const contentWidth = size.width - contentX - outerInset;
        const metaTop = 88 * unit;
        const progressTop = 118 * unit;
        const countdownTop = 135 * unit;
        const actionTop = size.height - 48 * unit;
        const secondaryButtonRect: RectLayout = {
            x: contentX + contentWidth - 78 * unit,
            y: actionTop,
            width: 78 * unit,
            height: 32 * unit,
        };
        const primaryButtonRect: RectLayout = {
            x: contentX,
            y: actionTop,
            width: contentWidth - 86 * unit,
            height: 32 * unit,
        };
        return {
            unit,
            chipRect: {
                x: outerInset,
                y: topInset,
                width: 72 * unit,
                height: 20 * unit,
            },
            titleRect: {
                x: contentX,
                y: 18 * unit,
                width: contentWidth,
                height: 24 * unit,
            },
            subtitleRect: {
                x: contentX,
                y: 48 * unit,
                width: contentWidth,
                height: 30 * unit,
            },
            artRect,
            litRect: {
                x: contentX,
                y: metaTop,
                width: 78 * unit,
                height: 18 * unit,
            },
            slotRect: {
                x: contentX + 86 * unit,
                y: metaTop,
                width: Math.max(76 * unit, contentWidth - 86 * unit),
                height: 18 * unit,
            },
            progressRect: {
                x: contentX,
                y: progressTop,
                width: contentWidth,
                height: 8 * unit,
            },
            countdownRect: {
                x: contentX,
                y: countdownTop,
                width: contentWidth,
                height: 24 * unit,
            },
            secondaryButtonRect,
            primaryButtonRect,
            fullButtonRect: {
                x: contentX,
                y: actionTop,
                width: contentWidth,
                height: 32 * unit,
            },
        };
    }

    private getCodexGardenHeroActions(): Array<{ key: CodexGardenHeroActionKey; label: string; variant: 'primary' | 'secondary' }> {
        if (!this.runtime) {
            return [];
        }
        return [{ key: 'drawTheme', label: '\u62bd\u5361/\u6fc0\u6d3b', variant: 'primary' }];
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

    private drawSmallFlowerMark(graphics: Graphics, centerX: number, centerY: number, scale: number, petalColor: Color, leafColor: Color): void {
        graphics.fillColor = leafColor;
        graphics.ellipse(centerX - 6 * scale, centerY - 11 * scale, 5 * scale, 2.5 * scale);
        graphics.ellipse(centerX + 6 * scale, centerY - 10 * scale, 5 * scale, 2.5 * scale);
        graphics.fill();
        graphics.strokeColor = new Color(116, 148, 88, 210);
        graphics.lineWidth = Math.max(1, 1.4 * scale);
        graphics.moveTo(centerX, centerY - 12 * scale);
        graphics.lineTo(centerX, centerY - 2 * scale);
        graphics.stroke();
        graphics.fillColor = petalColor;
        for (let index = 0; index < 6; index += 1) {
            const angle = (Math.PI * 2 * index) / 6;
            graphics.ellipse(centerX + Math.cos(angle) * 6 * scale, centerY + Math.sin(angle) * 5 * scale, 4.5 * scale, 3 * scale);
        }
        graphics.fill();
        graphics.fillColor = new Color(130, 87, 42, 255);
        graphics.circle(centerX, centerY, 3.2 * scale);
        graphics.fill();
    }

    private renderStatLabels(): void {
        if (!this.currencyRoot || !this.runtime) {
            return;
        }

        const size = this.getNodeSize(this.currencyRoot);
        const homeCodexShortcut = this.currencyRoot.getChildByName('HomeShortcutCodexLabel')?.getComponent(Label) ?? null;
        const homeLeaderboardShortcut = this.currencyRoot.getChildByName('HomeShortcutLeaderboardLabel')?.getComponent(Label) ?? null;
        if (this.runtime.currentPage === 'home') {
            const unit = size.width / 357;
            const sideInset = 16 * unit;
            const gap = 8 * unit;
            const pillHeight = 26 * unit;
            const staminaWidth = 84 * unit;
            const pillWidth = (size.width - sideInset * 2 - gap * 3 - staminaWidth) / 3;
            const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
            const texts = [`${this.runtime.currentStamina}/${this.runtime.maxStamina}`, `${this.runtime.coins}`, `${this.runtime.totalSunshine}`, `${this.runtime.maxLives}/${this.runtime.maxLives}`];
            const pillsTop = 16 * unit;

            let cursor = sideInset;
            widths.forEach((width, index) => {
                const label = this.ensureRuntimeLabel(this.currencyRoot, `CurrencyStatRuntimeLabel${index}`);
                this.placeSimpleLabel(
                    label,
                    size.width,
                    size.height,
                    { x: cursor + 22 * unit, y: pillsTop + 1 * unit, width: width - 26 * unit, height: pillHeight - 2 * unit },
                    10.4 * unit,
                    14.4 * unit,
                    true,
                    0,
                    COLORS.text,
                );
                label.string = texts[index];
                cursor += width + gap;
            });
            const shortcutWidth = 116 * unit;
            const shortcutGap = 18 * unit;
            const shortcutTop = 58 * unit;
            const shortcutStartX = (size.width - (shortcutWidth * 2 + shortcutGap)) / 2;
            const codexLabel = this.ensureRuntimeLabel(this.currencyRoot, 'HomeShortcutCodexLabel');
            this.placeSimpleLabel(
                codexLabel,
                size.width,
                size.height,
                { x: shortcutStartX + 44 * unit, y: shortcutTop + 10 * unit, width: shortcutWidth - 54 * unit, height: 18 * unit },
                10.9 * unit,
                15.2 * unit,
                true,
                0,
                COLORS.text,
            );
            codexLabel.string = '\u4e3b\u9898\u56fe\u9274';
            const leaderboardLabel = this.ensureRuntimeLabel(this.currencyRoot, 'HomeShortcutLeaderboardLabel');
            this.placeSimpleLabel(
                leaderboardLabel,
                size.width,
                size.height,
                { x: shortcutStartX + shortcutWidth + shortcutGap + 44 * unit, y: shortcutTop + 10 * unit, width: shortcutWidth - 54 * unit, height: 18 * unit },
                11.5 * unit,
                15.2 * unit,
                true,
                0,
                COLORS.text,
            );
            leaderboardLabel.string = '\u6392\u884c';
            return;
        }

        homeCodexShortcut && (homeCodexShortcut.node.active = false);
        homeLeaderboardShortcut && (homeLeaderboardShortcut.node.active = false);

        if (this.runtime.currentPage === 'garden') {
            const unit = Math.min(size.width / 190, size.height / 28);
            const gap = 8 * unit;
            const pillHeight = 24 * unit;
            const pillWidth = (size.width - gap) / 2;
            const texts = [`${this.runtime.currentStamina}/${this.runtime.maxStamina}`, `${this.runtime.coins}`];
            let cursor = 0;
            texts.forEach((text, index) => {
                const label = this.ensureRuntimeLabel(this.currencyRoot!, `CurrencyStatRuntimeLabel${index}`);
                this.placeSimpleLabel(
                    label,
                    size.width,
                    size.height,
                    { x: cursor + 27 * unit, y: (size.height - pillHeight) / 2 + 1 * unit, width: pillWidth - 31 * unit, height: pillHeight - 2 * unit },
                    10.6 * unit,
                    14 * unit,
                    true,
                    0,
                    index === 0 ? new Color(125, 92, 42, 255) : new Color(145, 101, 28, 255),
                );
                label.string = text;
                cursor += pillWidth + gap;
            });
            for (let index = texts.length; index < 4; index += 1) {
                const label = this.currencyRoot.getChildByName(`CurrencyStatRuntimeLabel${index}`)?.getComponent(Label) ?? null;
                label && (label.node.active = false);
            }
            return;
        }

        if (this.runtime.currentPage === 'challenge') {
            const unit = Math.min(size.width / 236, size.height / 28);
            const gap = 8 * unit;
            const pillHeight = 26 * unit;
            const pillWidth = Math.min(112 * unit, (size.width - gap) / 2);
            const startX = (size.width - (pillWidth * 2 + gap)) / 2;
            const texts = [`${this.runtime.currentStamina}/${this.runtime.maxStamina}`, `${this.runtime.coins}`];
            texts.forEach((text, index) => {
                const label = this.ensureRuntimeLabel(this.currencyRoot!, `CurrencyStatRuntimeLabel${index}`);
                this.placeSimpleLabel(
                    label,
                    size.width,
                    size.height,
                    { x: startX + index * (pillWidth + gap) + 28 * unit, y: (size.height - pillHeight) / 2 + 1 * unit, width: pillWidth - 34 * unit, height: pillHeight - 2 * unit },
                    10.8 * unit,
                    14.2 * unit,
                    true,
                    0,
                    index === 0 ? new Color(125, 92, 42, 255) : new Color(145, 101, 28, 255),
                );
                label.string = text;
            });
            for (let index = texts.length; index < 4; index += 1) {
                const label = this.currencyRoot.getChildByName(`CurrencyStatRuntimeLabel${index}`)?.getComponent(Label) ?? null;
                label && (label.node.active = false);
            }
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
            codex: this.runtime.currentPage === 'garden' ? '\u56fe\u9274' : '',
            leaderboard: '',
            home: '',
            garden: this.runtime.currentPage === 'codex' ? '\u82b1\u623f' : '',
            back: '',
            replay: this.runtime.currentPage === 'garden' ? '\u56de\u770b' : '',
            system: '',
        };

        this.headerActionRects.forEach((action, index) => {
            const label = this.ensureRuntimeLabel(this.headerRoot!, `HeaderActionRuntimeLabel${index}`);
            const isCodexHeaderNav = this.runtime?.currentPage === 'codex' && (action.key === 'home' || action.key === 'garden');
            const isGardenHeaderNav = this.runtime?.currentPage === 'garden' && (action.key === 'home' || action.key === 'codex' || action.key === 'replay');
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
                isCodexHeaderNav || isGardenHeaderNav ? 12.5 : action.key === 'home' || action.key === 'back' ? 24 : action.key === 'garden' ? 12.5 : 12,
                isCodexHeaderNav || isGardenHeaderNav ? 16 : action.key === 'home' || action.key === 'back' ? 28 : action.key === 'garden' ? 16 : 18,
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

        for (let index = 0; index < 3; index += 1) {
            const existing = this.gardenHeroRoot.getChildByName(`GardenHeroActionLabel${index}`)?.getComponent(Label) ?? null;
            if (existing) {
                existing.node.active = !!this.runtime && this.runtime.currentPage === 'garden' && !!this.gardenHeroActionRects[index];
            }
            const tapArea = this.gardenHeroRoot.getChildByName(`GardenHeroActionTapArea${index}`) ?? null;
            if (tapArea) {
                tapArea.active = !!this.runtime && this.runtime.currentPage === 'garden' && !!this.gardenHeroActionRects[index];
            }
        }
        const sunBottleTapArea = this.gardenHeroRoot.getChildByName('GardenSunBottleTapArea') ?? null;
        if (sunBottleTapArea) {
            sunBottleTapArea.active = !!this.runtime && this.runtime.currentPage === 'garden' && !!this.gardenSunBottleRect;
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
            label.string = action.key === 'home' ? '\u4e3b\u9875' : action.key === 'codex' ? '\u56fe\u9274' : '\u56de\u770b';

            const tapArea = this.ensureRuntimeTapNode(this.gardenHeroRoot!, `GardenHeroActionTapArea${index}`);
            tapArea.active = true;
            tapArea.setSiblingIndex(1000 + index);
            this.placeTapNode(tapArea, size.width, size.height, action.rect);
            const tapNode = tapArea as RuntimeInteractiveNode;
            tapNode.__huahuaGardenHeroActionKey = action.key;
            tapNode.off(Node.EventType.TOUCH_END, this.handleGardenHeroActionNodeTap, this);
            tapNode.on(Node.EventType.TOUCH_END, this.handleGardenHeroActionNodeTap, this);
        });

        if (this.gardenSunBottleRect) {
            const tapArea = this.ensureRuntimeTapNode(this.gardenHeroRoot, 'GardenSunBottleTapArea');
            tapArea.active = true;
            tapArea.setSiblingIndex(1003);
            this.placeTapNode(tapArea, size.width, size.height, this.gardenSunBottleRect);
            const tapNode = tapArea as RuntimeInteractiveNode;
            tapNode.__huahuaGardenSunBottleTap = true;
            tapNode.off(Node.EventType.TOUCH_END, this.handleGardenSunBottleNodeTap, this);
            tapNode.on(Node.EventType.TOUCH_END, this.handleGardenSunBottleNodeTap, this);
        }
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
            label.string = '\u4e3b\u9898\u56fe\u518c';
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
            [
                `GardenThemeTitle${index}`,
                `GardenThemeStatus${index}`,
                `GardenQueueBadge${index}`,
                `GardenQueueTitle${index}`,
                `GardenQueueStatus${index}`,
                `GardenQueueAction${index}`,
            ].forEach((name) => {
                const label = this.chapterTabsRoot?.getChildByName(name)?.getComponent(Label) ?? null;
                if (label) {
                    label.node.active = false;
                }
            });
        }

        if (!this.runtime || this.runtime.currentPage !== 'garden' || this.gardenThemeRects.length === 0) {
            return;
        }

        const size = this.getNodeSize(this.chapterTabsRoot);
        this.gardenThemeRects.forEach((slot, index) => {
            const rect = this.gardenThemeRects[index];
            if (!rect) {
                return;
            }
            const displaySlot = this.getGardenDisplaySlotEntry(index);
            const entry = displaySlot.entry;
            const layout = this.getGardenQueueSlotLayout(size, rect.rect);
            const queueEntry = typeof rect.queueSlotIndex === 'number' && rect.queueSlotIndex >= 0
                ? this.runtime.codex.unlockQueue[rect.queueSlotIndex] ?? null
                : null;
            const badge = this.ensureRuntimeLabel(this.chapterTabsRoot!, `GardenQueueBadge${index}`);
            badge.node.active = true;
            this.placeSimpleLabel(
                badge,
                size.width,
                size.height,
                layout.badgeRect,
                8.2 * layout.unit,
                11 * layout.unit,
                true,
                1,
                slot.state === 'active'
                    ? new Color(153, 111, 35, 255)
                    : slot.state === 'lighting'
                      ? new Color(84, 135, 70, 255)
                      : new Color(144, 124, 102, 255),
            );
            badge.string = `#${index + 1}`;

            let titleText = '';
            let statusText = '';
            let actionText = '';
            let titleColor = COLORS.text;
            let statusColor = CARD_TEXT_MUTED;
            let actionColor = new Color(121, 105, 82, 255);
            const shouldGuideSlot = slot.state === 'empty' && index === this.getGardenQueueGuideSlotIndex();
            if (slot.state === 'locked') {
                titleText = '待解锁';
                statusText = `主线 ${getFlowerhouseUnlockQueueSlotUnlockLevel(index)} 关开启`;
                actionText = '待解锁';
                titleColor = COLORS.subText;
                statusColor = COLORS.subText;
                actionColor = COLORS.subText;
            } else if (slot.state === 'empty') {
                titleText = '空卡位';
                statusText = shouldGuideSlot ? '点击设置待激活卡' : '点击设置主题卡';
                actionText = '设置';
                titleColor = shouldGuideSlot ? new Color(86, 118, 63, 255) : CARD_TEXT_ACCENT;
                statusColor = shouldGuideSlot ? new Color(106, 132, 82, 255) : CARD_TEXT_MUTED;
                actionColor = shouldGuideSlot ? new Color(78, 132, 65, 255) : new Color(92, 145, 78, 255);
            } else {
                titleText = entry ? this.getCodexThemeCardEntryName(entry) : '主题卡';
                statusText = rect.queueSlotIndex === null
                    ? `点亮中 ${entry?.unlockedBatchCount ?? 0}/${entry?.totalBatchCount ?? 0}`
                    : queueEntry?.statusLabel ?? entry?.statusLabel ?? '';
                actionText = rect.queueSlotIndex === null ? '点亮中' : slot.state === 'active' ? '激活中' : '更换';
                titleColor = slot.state === 'active'
                    ? new Color(122, 92, 46, 255)
                    : slot.state === 'lighting'
                      ? new Color(78, 117, 64, 255)
                      : COLORS.text;
                statusColor = slot.state === 'active'
                    ? new Color(168, 120, 39, 255)
                    : slot.state === 'lighting'
                      ? new Color(105, 139, 81, 255)
                      : CARD_TEXT_MUTED;
                actionColor = rect.queueSlotIndex === null
                    ? new Color(92, 145, 78, 255)
                    : slot.state === 'active'
                      ? new Color(156, 115, 41, 255)
                      : new Color(116, 102, 84, 255);
            }

            const title = this.ensureRuntimeLabel(this.chapterTabsRoot!, `GardenQueueTitle${index}`);
            title.node.active = true;
            this.placeSimpleLabel(title, size.width, size.height, layout.titleRect, 10.8 * layout.unit, 14 * layout.unit, true, 0, titleColor);
            title.string = titleText;

            const status = this.ensureRuntimeLabel(this.chapterTabsRoot!, `GardenQueueStatus${index}`);
            status.node.active = true;
            this.placeSimpleLabel(status, size.width, size.height, layout.statusRect, 8.2 * layout.unit, 11 * layout.unit, false, 0, statusColor);
            status.string = statusText;

            const action = this.ensureRuntimeLabel(this.chapterTabsRoot!, `GardenQueueAction${index}`);
            action.node.active = true;
            this.placeSimpleLabel(action, size.width, size.height, layout.actionRect, 8.6 * layout.unit, 11 * layout.unit, true, 1, actionColor);
            action.string = actionText;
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
                existing.string = '';
                existing.node.active = false;
            }
        });

        if (this.runtime?.currentPage === 'garden') {
            labelNames.forEach((name) => {
                const existing = this.rewardPreviewRoot?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.string = '';
                    existing.node.active = false;
                }
            });
            return;
        }
    }

    private renderChallengePageLabels(): void {
        const parents = [this.gardenHeroRoot, this.levelRailRoot, this.rewardPreviewRoot, this.lockedHintRoot];
        const names = [
            'ChallengeHeroChip',
            'ChallengeHeroStat',
            'ChallengeHeroStars',
            'ChallengeHeroTitle',
            'ChallengeHeroHint',
            'ChallengeRailTitle0',
            'ChallengeRailValue0',
            'ChallengeRailTitle1',
            'ChallengeRailValue1',
            'ChallengeRailTitle2',
            'ChallengeRailValue2',
            'ChallengeRailChip',
            'ChallengeRailTitle',
            'ChallengeRailDetail',
            'ChallengeRailAction',
            'ChallengeRewardChip',
            'ChallengeRewardDetail',
            'ChallengeRewardAction',
            'ChallengeHintChip',
            'ChallengeHintText',
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = false;
                }
            });
        });

        if (!this.runtime || this.runtime.currentPage !== 'challenge' || !this.gardenHeroRoot || !this.levelRailRoot) {
            return;
        }

        const challenge = this.runtime.challenge;
        const chest = this.runtime.challengeChest;

        const heroSize = this.getNodeSize(this.gardenHeroRoot);
        const heroUnit = Math.min(heroSize.width / 357, heroSize.height / 420);
        const heroChip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ChallengeHeroChip');
        heroChip.node.active = true;
        this.placeSimpleLabel(heroChip, heroSize.width, heroSize.height, { x: 18 * heroUnit, y: 18 * heroUnit, width: 78 * heroUnit, height: 22 * heroUnit }, 10.4 * heroUnit, 13 * heroUnit, true, 1, new Color(154, 113, 48, 255));
        heroChip.string = challenge.unlocked ? '试炼' : '待开启';

        const heroStars = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ChallengeHeroStars');
        heroStars.node.active = true;
        this.placeSimpleLabel(heroStars, heroSize.width, heroSize.height, { x: heroSize.width - 104 * heroUnit, y: 20 * heroUnit, width: 82 * heroUnit, height: 18 * heroUnit }, 10.4 * heroUnit, 13 * heroUnit, true, 1, new Color(150, 127, 94, 255));
        heroStars.string = `${challenge.stars}/${challenge.totalStars}`;

        const heroTitle = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ChallengeHeroTitle');
        heroTitle.node.active = true;
        this.placeSimpleLabel(heroTitle, heroSize.width, heroSize.height, { x: 28 * heroUnit, y: 50 * heroUnit, width: heroSize.width - 56 * heroUnit, height: 30 * heroUnit }, 18 * heroUnit, 24 * heroUnit, true, 1, COLORS.text);
        heroTitle.string = challenge.name;

        const heroHint = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ChallengeHeroHint');
        heroHint.node.active = true;
        this.placeSimpleLabel(heroHint, heroSize.width, heroSize.height, { x: 30 * heroUnit, y: heroSize.height - 68 * heroUnit, width: heroSize.width - 60 * heroUnit, height: 18 * heroUnit }, 10.6 * heroUnit, 14 * heroUnit, true, 1, new Color(122, 106, 81, 255));
        heroHint.string = challenge.unlocked
            ? `关卡 ${challenge.completedCount}/${challenge.totalCount}  下个奖励差 ${challenge.remainingStarsToNextChest} 星`
            : challenge.hint;

        const heroStat = this.ensureRuntimeLabel(this.gardenHeroRoot, 'ChallengeHeroStat');
        heroStat.node.active = false;
        heroStat.string = '';
        this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);

        const railSize = this.getNodeSize(this.levelRailRoot);
        const railUnit = Math.min(railSize.width / 357, railSize.height / 92);
        const railChip = this.ensureRuntimeLabel(this.levelRailRoot, 'ChallengeRailChip');
        railChip.node.active = true;
        this.placeSimpleLabel(railChip, railSize.width, railSize.height, { x: 14 * railUnit, y: 14 * railUnit, width: 74 * railUnit, height: 18 * railUnit }, 9.8 * railUnit, 12.5 * railUnit, true, 1, CARD_TEXT_ACCENT);
        railChip.string = chest?.status === 'claimable' ? '可领取' : '奖励';

        const railTitle = this.ensureRuntimeLabel(this.levelRailRoot, 'ChallengeRailTitle');
        railTitle.node.active = true;
        this.placeSimpleLabel(railTitle, railSize.width, railSize.height, { x: 104 * railUnit, y: 18 * railUnit, width: railSize.width - 208 * railUnit, height: 18 * railUnit }, 13.2 * railUnit, 16.5 * railUnit, true, 0, COLORS.text);
        railTitle.string = chest?.title ?? '挑战记录';

        const railDetail = this.ensureRuntimeLabel(this.levelRailRoot, 'ChallengeRailDetail');
        railDetail.node.active = true;
        this.placeSimpleLabel(railDetail, railSize.width, railSize.height, { x: 104 * railUnit, y: 43 * railUnit, width: railSize.width - 208 * railUnit, height: 17 * railUnit }, 10.3 * railUnit, 13.5 * railUnit, false, 0, COLORS.subText);
        railDetail.string = chest
            ? chest.status === 'claimable'
                ? chest.rewardLabel
                : `差 ${chest.remainingStars} 星 · ${chest.rewardLabel}`
            : '完成试炼获得星级';

        const railAction = this.ensureRuntimeLabel(this.levelRailRoot, 'ChallengeRailAction');
        railAction.node.active = false;
        railAction.string = '';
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
            'GardenDrawButtonLabel',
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
                    name === 'GardenDrawButtonLabel' ||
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
                { x: 16 * unit, y: progressBarTop - 18 * unit, width: progressBarWidth, height: 16 * unit },
                Math.max(type.buttonSm.fontSize, 10.5 * unit),
                14 * unit,
                true,
                2,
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
                ? `\u4e0b\u4e00\u5904 ${this.runtime.gardenPage.nextNodeTitle} \u00b7 ${this.runtime.gardenPage.nextNodeCost} \u9633\u5149`
                : '\u5df2\u5168\u90e8\u70b9\u4eae';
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
                const levelChip = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenLevelChipLabel');
                this.placeSimpleLabel(levelChip, levelSize.width, levelSize.height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 0, new Color(0, 0, 0, 0));
                levelChip.string = '';
                levelChip.node.active = false;
                const drawButton = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenDrawButtonLabel');
                this.placeSimpleLabel(
                    drawButton,
                    levelSize.width,
                    levelSize.height,
                    {
                        x: layout.drawButtonRect.x + 16 * levelUnit,
                        y: layout.drawButtonRect.y + 13 * levelUnit,
                        width: layout.drawButtonRect.width - 32 * levelUnit,
                        height: 26 * levelUnit,
                    },
                    18.2 * levelUnit,
                    26 * levelUnit,
                    true,
                    1,
                    new Color(134, 99, 44, 255),
                );
                drawButton.string = '抽卡';
                drawButton.node.active = true;
                if (this.levelRailLabel) {
                    this.levelRailLabel.string = '';
                    this.levelRailLabel.node.active = false;
                }
                const levelSubtitle = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenLevelSubtitleLabel');
                levelSubtitle.string = '';
                levelSubtitle.node.active = false;
                const levelButton = this.ensureRuntimeLabel(this.levelRailRoot, 'GardenLevelButtonLabel');
                this.placeSimpleLabel(
                    levelButton,
                    levelSize.width,
                    levelSize.height,
                    {
                        x: layout.levelButtonRect.x + 18 * levelUnit,
                        y: layout.levelButtonRect.y + 11 * levelUnit,
                        width: layout.levelButtonRect.width - 36 * levelUnit,
                        height: 30 * levelUnit,
                    },
                    19.5 * levelUnit,
                    28 * levelUnit,
                    true,
                    1,
                    new Color(126, 86, 22, 255),
                );
                levelButton.string = '进关卡';
                levelButton.node.active = true;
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
        const summaryNames = [
            'CodexSummaryChip',
            'CodexSummaryTitle',
            'CodexSummaryCopy',
            'CodexSummaryFlowerStat',
            'CodexSummaryGardenStat',
        ];
        const flowerNames = [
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
        const isCodexPage = !!this.runtime && this.runtime.currentPage === 'codex';
        const isGardenTab = !!this.runtime && this.runtime.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden';
        summaryNames.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = isCodexPage && !isGardenTab;
                }
            });
        });
        flowerNames.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = isCodexPage && !isGardenTab;
                }
            });
        });

        if (!this.runtime || this.runtime.currentPage !== 'codex' || !this.gardenHeroRoot) {
            return;
        }

        const summarySize = this.getNodeSize(this.gardenHeroRoot);
        const unit = Math.min(summarySize.width / 357, summarySize.height / 108);
        if (this.runtime.codex.activeTab === 'garden') {
            return;
        }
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
        gardenStat.string = `\u4e3b\u9898\u5361 ${this.runtime.codex.unlockedThemeCardCount}/${this.runtime.codex.totalThemeCardCount}`;
        this.renderCodexFlowerPageLabels(unit);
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
        seedAction.string = buildCodexFlowerCtaTextCopy(this.runtime.codex);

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
        const parents = [this.headerRoot, this.gardenHeroRoot, this.rewardPreviewRoot, this.lockedHintRoot, this.levelRailRoot];
        const names = [
            'CodexGardenChip',
            'CodexGardenTitle',
            'CodexGardenSubtitle',
            'CodexGardenCountdown',
            'CodexGardenLitChip',
            'CodexGardenSlotChip',
            'CodexGardenHeroAction0',
            'CodexGardenHeroAction1',
            'CodexGardenDrawChip',
            'CodexGardenDrawCount',
            'CodexGardenDrawMeta',
            'CodexGardenDrawButton',
            'CodexGardenQueueChip',
            'CodexGardenQueueHint',
            'CodexGardenQueueSlot0Name',
            'CodexGardenQueueSlot0Status',
            'CodexGardenQueueSlot1Name',
            'CodexGardenQueueSlot1Status',
            'CodexGardenQueueButton',
            'CodexGardenThemeSection',
            'CodexGardenThemeCount',
            'CodexGardenUnlockedEmpty',
            'CodexGardenTargetSection',
            'CodexGardenTargetCount',
            'CodexGardenThemeBadge0',
            'CodexGardenThemeTitle0',
            'CodexGardenThemeStatus0',
            'CodexGardenThemeProgress0',
            'CodexGardenThemeBadge1',
            'CodexGardenThemeTitle1',
            'CodexGardenThemeStatus1',
            'CodexGardenThemeProgress1',
            'CodexGardenThemeBadge2',
            'CodexGardenThemeTitle2',
            'CodexGardenThemeStatus2',
            'CodexGardenThemeProgress2',
            'CodexGardenThemeBadge3',
            'CodexGardenThemeTitle3',
            'CodexGardenThemeStatus3',
            'CodexGardenThemeProgress3',
            'CodexGardenThemeBadge4',
            'CodexGardenThemeTitle4',
            'CodexGardenThemeStatus4',
            'CodexGardenThemeProgress4',
            'CodexGardenThemeBadge5',
            'CodexGardenThemeTitle5',
            'CodexGardenThemeStatus5',
            'CodexGardenThemeProgress5',
            'CodexGardenOwnedExpand',
            'CodexGardenTargetBadge0',
            'CodexGardenTargetTitle0',
            'CodexGardenTargetStatus0',
            'CodexGardenTargetBadge1',
            'CodexGardenTargetTitle1',
            'CodexGardenTargetStatus1',
            'CodexGardenTargetBadge2',
            'CodexGardenTargetTitle2',
            'CodexGardenTargetStatus2',
            'CodexGardenTargetBadge3',
            'CodexGardenTargetTitle3',
            'CodexGardenTargetStatus3',
            'CodexGardenTargetBadge4',
            'CodexGardenTargetTitle4',
            'CodexGardenTargetStatus4',
            'CodexGardenTargetBadge5',
            'CodexGardenTargetTitle5',
            'CodexGardenTargetStatus5',
            'CodexGardenTargetExpand',
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = false;
                }
            });
        });

        if (!this.runtime || !this.isCodexGardenLayout() || !heroParent || !this.levelRailRoot) {
            return;
        }

        const heroSize = this.getNodeSize(heroParent);
        const layout = this.getCodexGardenHeroCardLayout(heroSize);
        const unit = layout.unit;
        const ownedCount = this.getCodexGardenOwnedEntries().length;
        const targetCount = this.getCodexGardenTargetEntries().length;
        const completedCount = this.runtime.codex.themeCardEntries.filter((entry) => entry.stateKey === 'unlocked' && entry.unlockedBatchCount >= entry.totalBatchCount).length;
        const chip = this.ensureRuntimeLabel(heroParent, 'CodexGardenChip');
        chip.node.active = true;
        this.placeSimpleLabel(chip, heroSize.width, heroSize.height, layout.chipRect, 10 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        chip.string = '\u56fe\u9274\u603b\u89c8';
        const title = this.ensureRuntimeLabel(heroParent, 'CodexGardenTitle');
        title.node.active = true;
        this.placeSimpleLabel(title, heroSize.width, heroSize.height, layout.titleRect, 18 * unit, 23 * unit, true, 0, COLORS.text);
        title.string = '\u4e3b\u9898\u56fe\u9274';
        const subtitle = this.ensureRuntimeLabel(heroParent, 'CodexGardenSubtitle');
        subtitle.node.active = false;
        subtitle.string = '';
        const litChip = this.ensureRuntimeLabel(heroParent, 'CodexGardenLitChip');
        litChip.node.active = true;
        this.placeSimpleLabel(litChip, heroSize.width, heroSize.height, layout.litRect, 9.4 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        litChip.string = `\u5df2\u83b7\u5f97 ${ownedCount}`;
        const slotChip = this.ensureRuntimeLabel(heroParent, 'CodexGardenSlotChip');
        slotChip.node.active = true;
        this.placeSimpleLabel(slotChip, heroSize.width, heroSize.height, layout.slotRect, 8.6 * unit, 11 * unit, true, 1, CARD_TEXT_ACCENT);
        slotChip.string = targetCount > 0 ? `\u5f85\u83b7\u5f97 ${targetCount}` : '\u5168\u90e8\u83b7\u5f97';
        const countdown = this.ensureRuntimeLabel(heroParent, 'CodexGardenCountdown');
        countdown.node.active = true;
        this.placeSimpleLabel(countdown, heroSize.width, heroSize.height, layout.countdownRect, 10 * unit, 13 * unit, false, 1, CARD_TEXT_MUTED);
        countdown.string = `\u5df2\u5b8c\u6210 ${completedCount}  \u603b\u8ba1 ${this.runtime.codex.totalThemeCardCount}`;
        for (let index = 0; index < 2; index += 1) {
            const label = this.ensureRuntimeLabel(heroParent, `CodexGardenHeroAction${index}`);
            label.node.active = false;
        }

        if (this.lockedHintRoot) {
            [
                'CodexGardenDrawChip',
                'CodexGardenDrawCount',
                'CodexGardenDrawMeta',
                'CodexGardenDrawButton',
                'CodexGardenQueueChip',
                'CodexGardenQueueHint',
                'CodexGardenQueueSlot0Name',
                'CodexGardenQueueSlot0Status',
                'CodexGardenQueueSlot1Name',
                'CodexGardenQueueSlot1Status',
                'CodexGardenQueueButton',
            ].forEach((name) => {
                const label = this.lockedHintRoot?.getChildByName(name)?.getComponent(Label) ?? null;
                label && (label.node.active = false);
            });
        }

        this.renderCodexGardenOwnedLabels();
        this.renderCodexGardenTargetLabels();
    }

    private renderCodexGardenOwnedLabels(): void {
        if (!this.runtime || !this.lockedHintRoot) {
            return;
        }
        const size = this.getNodeSize(this.lockedHintRoot);
        const unit = Math.min(size.width / 357, size.height / 196);
        const ownedEntries = this.getCodexGardenOwnedEntries();
        const visible = ownedEntries.slice(0, 6);
        const inset = 12 * unit;
        const headerTop = 12 * unit;
        const gridTop = 42 * unit;
        const columnCount = 3;
        const rowCount = 2;
        const gap = 8 * unit;
        const cardWidth = (size.width - inset * 2 - gap * (columnCount - 1)) / columnCount;
        const expandHeight = 22 * unit;
        const cardHeight = Math.max(48 * unit, (size.height - gridTop - inset - expandHeight - gap * (rowCount - 1)) / rowCount);

        const section = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexGardenThemeSection');
        section.node.active = true;
        this.placeSimpleLabel(section, size.width, size.height, { x: 18 * unit, y: headerTop + 2 * unit, width: 72 * unit, height: 16 * unit }, 11 * unit, 14 * unit, true, 1, CARD_TEXT_ACCENT);
        section.string = '已获得';

        const count = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexGardenThemeCount');
        count.node.active = true;
        this.placeSimpleLabel(count, size.width, size.height, { x: size.width - 112 * unit, y: headerTop + 3 * unit, width: 94 * unit, height: 14 * unit }, 9 * unit, 12 * unit, false, 2, COLORS.subText);
        count.string = `${ownedEntries.length}/${this.runtime.codex.totalThemeCardCount}`;

        if (ownedEntries.length === 0) {
            const empty = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexGardenUnlockedEmpty');
            empty.node.active = true;
            this.placeSimpleLabel(empty, size.width, size.height, { x: 78 * unit, y: gridTop + 18 * unit, width: size.width - 102 * unit, height: 36 * unit }, 11 * unit, 15 * unit, false, 0, COLORS.subText);
            empty.string = '还没有已获得主题卡\n去抽卡获得第一张';
        }

        for (let index = 0; index < columnCount * rowCount; index += 1) {
            const owned = visible[index] ?? null;
            const column = index % columnCount;
            const row = Math.floor(index / columnCount);
            const cardRect = {
                x: inset + column * (cardWidth + gap),
                y: gridTop + row * (cardHeight + gap),
                width: cardWidth,
                height: cardHeight,
            };
            const textX = cardRect.x + Math.min(42 * unit, cardRect.width * 0.35) + 12 * unit;
            const textWidth = cardRect.x + cardRect.width - textX - 7 * unit;
            const badge = this.ensureRuntimeLabel(this.lockedHintRoot, `CodexGardenThemeBadge${index}`);
            badge.node.active = false;

            const title = this.ensureRuntimeLabel(this.lockedHintRoot, `CodexGardenThemeTitle${index}`);
            title.node.active = true;
            this.placeSimpleLabel(title, size.width, size.height, { x: textX, y: cardRect.y + 17 * unit, width: textWidth, height: 17 * unit }, 9.2 * unit, 12 * unit, true, 0, owned ? COLORS.text : CARD_TEXT_MUTED);
            title.string = owned ? this.getCodexThemeCardEntryName(owned.entry) : '空卡位';

            const status = this.ensureRuntimeLabel(this.lockedHintRoot, `CodexGardenThemeStatus${index}`);
            status.node.active = true;
            this.placeSimpleLabel(status, size.width, size.height, { x: textX, y: cardRect.y + 39 * unit, width: textWidth, height: 15 * unit }, 8.4 * unit, 11 * unit, true, 0, owned ? CARD_TEXT_ACCENT : CARD_TEXT_MUTED);
            status.string = owned ? `点亮 ${owned.entry.unlockedBatchCount}/${owned.entry.totalBatchCount}` : '待收集';

            const progress = this.ensureRuntimeLabel(this.lockedHintRoot, `CodexGardenThemeProgress${index}`);
            progress.node.active = false;
            progress.string = '';
        }

        const expand = this.ensureRuntimeLabel(this.lockedHintRoot, 'CodexGardenOwnedExpand');
        expand.node.active = true;
        this.placeSimpleLabel(expand, size.width, size.height, { x: size.width - inset - 78 * unit, y: size.height - inset - expandHeight + 2 * unit, width: 78 * unit, height: expandHeight - 4 * unit }, 9.6 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        expand.string = '展开';
    }

    private renderCodexGardenTargetLabels(): void {
        if (!this.runtime || !this.levelRailRoot) {
            return;
        }
        const size = this.getNodeSize(this.levelRailRoot);
        const unit = Math.min(size.width / 357, size.height / 196);
        const targetEntries = this.getCodexGardenTargetEntries();
        const visible = targetEntries.slice(0, 6);
        const inset = 12 * unit;
        const headerTop = 12 * unit;
        const gridTop = 42 * unit;
        const columnCount = 3;
        const rowCount = 2;
        const gap = 8 * unit;
        const cardWidth = (size.width - inset * 2 - gap * (columnCount - 1)) / columnCount;
        const expandHeight = 22 * unit;
        const cardHeight = Math.max(48 * unit, (size.height - gridTop - inset - expandHeight - gap * (rowCount - 1)) / rowCount);

        const section = this.ensureRuntimeLabel(this.levelRailRoot, 'CodexGardenTargetSection');
        section.node.active = true;
        this.placeSimpleLabel(section, size.width, size.height, { x: 18 * unit, y: headerTop + 2 * unit, width: 72 * unit, height: 16 * unit }, 11 * unit, 14 * unit, true, 1, CARD_TEXT_ACCENT);
            section.string = '待获得';

        const count = this.ensureRuntimeLabel(this.levelRailRoot, 'CodexGardenTargetCount');
        count.node.active = true;
        this.placeSimpleLabel(count, size.width, size.height, { x: size.width - 150 * unit, y: headerTop + 3 * unit, width: 132 * unit, height: 14 * unit }, 8.6 * unit, 11 * unit, false, 2, COLORS.subText);
        count.string = `可抽 ${this.runtime.codex.drawableThemeCardCount}  未入池 ${this.runtime.codex.lockedThemeCardCount}`;

        const getTargetStatus = (entry: CodexPageSummary['themeCardEntries'][number] | null): string => {
            if (!entry) {
                return '规划中';
            }
            switch (entry.stateKey) {
                case 'drawn':
                    return '已抽到';
                case 'unlocking':
                    return '激活中';
                case 'queued':
                    return '排队中';
                case 'drawable':
                    return '可抽取';
                case 'unlocked':
                    return '已获得';
                case 'locked':
                default:
                    return `${entry.discoverLevel}关入池`;
            }
        };

        for (let index = 0; index < columnCount * rowCount; index += 1) {
            const target = visible[index] ?? null;
            const column = index % columnCount;
            const row = Math.floor(index / columnCount);
            const cardRect = {
                x: inset + column * (cardWidth + gap),
                y: gridTop + row * (cardHeight + gap),
                width: cardWidth,
                height: cardHeight,
            };
            const textX = cardRect.x + Math.min(44 * unit, cardRect.width * 0.36) + 16 * unit;
            const textWidth = cardRect.x + cardRect.width - textX - 8 * unit;
            const badge = this.ensureRuntimeLabel(this.levelRailRoot, `CodexGardenTargetBadge${index}`);
            badge.node.active = true;
            this.placeSimpleLabel(
                badge,
                size.width,
                size.height,
                { x: cardRect.x + cardRect.width - 42 * unit, y: cardRect.y + 7 * unit, width: 34 * unit, height: 13 * unit },
                7.2 * unit,
                9 * unit,
                true,
                1,
                target?.entry.stateKey === 'drawable' || target?.entry.stateKey === 'drawn' ? new Color(151, 102, 28, 255) : CARD_TEXT_MUTED,
            );
            badge.string = target ? getTargetStatus(target.entry) : '未开放';

            const title = this.ensureRuntimeLabel(this.levelRailRoot, `CodexGardenTargetTitle${index}`);
            title.node.active = true;
            this.placeSimpleLabel(title, size.width, size.height, { x: textX, y: cardRect.y + 17 * unit, width: textWidth, height: 15 * unit }, 9.2 * unit, 12 * unit, false, 0, target && this.isCodexThemeCardContentRevealed(target.entry) ? COLORS.text : CARD_TEXT_MUTED);
            title.string = target ? this.getCodexThemeCardEntryName(target.entry) : '未知主题';

            const status = this.ensureRuntimeLabel(this.levelRailRoot, `CodexGardenTargetStatus${index}`);
            status.node.active = true;
            this.placeSimpleLabel(status, size.width, size.height, { x: textX, y: cardRect.y + 38 * unit, width: textWidth, height: 13 * unit }, 8.2 * unit, 10 * unit, false, 0, target?.entry.stateKey === 'drawable' ? new Color(161, 118, 34, 255) : COLORS.subText);
            status.string = target ? (target.entry.stateKey === 'unlocked' ? `点亮 ${target.entry.unlockedBatchCount}/${target.entry.totalBatchCount}` : target.entry.statusLabel) : '继续主线解锁';
        }

        const expand = this.ensureRuntimeLabel(this.levelRailRoot, 'CodexGardenTargetExpand');
        expand.node.active = true;
        this.placeSimpleLabel(expand, size.width, size.height, { x: size.width - inset - 78 * unit, y: size.height - inset - expandHeight + 2 * unit, width: 78 * unit, height: expandHeight - 4 * unit }, 9.6 * unit, 12 * unit, true, 1, CARD_TEXT_ACCENT);
        expand.string = '展开';
    }

    private renderThemeDrawLabels(): void {
        const parents = [this.rewardPreviewRoot, this.lockedHintRoot, this.levelRailRoot];
        const names = [
            'ThemeDrawStageChip',
            'ThemeDrawStageTitle',
            'ThemeDrawStageSubtitle',
            'ThemeDrawDrawLaneTitle',
            'ThemeDrawActivationLaneTitle',
            'ThemeDrawActivationState',
            'ThemeDrawResultName',
            'ThemeDrawRarity',
            'ThemeDrawCost',
            'ThemeDrawHint',
            'ThemeDrawDrawTitle',
            'ThemeDrawDrawHint',
            'ThemeDrawActivateTitle',
            'ThemeDrawActivateHint',
            'ThemeDrawButton0',
            'ThemeDrawButton1',
            'ThemeDrawPoolTitle',
            'ThemeDrawPoolCount',
            ...Array.from({ length: 6 }, (_, index) => [`ThemeDrawPoolName${index}`, `ThemeDrawPoolState${index}`]).flat(),
        ];
        names.forEach((name) => {
            parents.forEach((parent) => {
                const existing = parent?.getChildByName(name)?.getComponent(Label) ?? null;
                if (existing) {
                    existing.node.active = false;
                }
            });
        });
        if (!this.runtime || this.runtime.currentPage !== 'themeDraw' || !this.rewardPreviewRoot || !this.lockedHintRoot || !this.levelRailRoot) {
            return;
        }

        const result = this.lastThemeDrawResult;
        const resultEntry = this.getThemeDrawResultEntry();
        const canDraw = this.runtime.codex.themeCardDrawPoolCount > 0 && this.runtime.codex.drawAffordable;
        const hasPoolCards = this.runtime.codex.drawableThemeCardCount > 0 || this.runtime.codex.lockedThemeCardCount > 0;
        const allCollected = !hasPoolCards && this.runtime.codex.drawnThemeCardCount <= 0 && this.runtime.codex.unlockingThemeCardCount <= 0;

        const stageSize = this.getNodeSize(this.rewardPreviewRoot);
        const stageLayout = this.getThemeDrawStageLayout(stageSize);
        const stageUnit = stageLayout.unit;
        const stageChip = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawStageChip');
        stageChip.node.active = true;
        this.placeSimpleLabel(stageChip, stageSize.width, stageSize.height, stageLayout.chipRect, 10 * stageUnit, 13 * stageUnit, true, 1, CARD_TEXT_ACCENT);
        stageChip.string = result ? '\u62bd\u5361\u7ed3\u679c' : '\u62bd\u5361\u53f0';

        const stageTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawStageTitle');
        stageTitle.node.active = true;
        this.placeSimpleLabel(stageTitle, stageSize.width, stageSize.height, stageLayout.titleRect, 22 * stageUnit, 28 * stageUnit, true, 1, COLORS.text);
        stageTitle.string = resultEntry
            ? this.getCodexThemeCardEntryName(resultEntry)
            : canDraw
              ? '\u62bd\u4e00\u5f20\u4e3b\u9898\u5361'
              : allCollected
                ? '\u5df2\u5168\u90e8\u83b7\u5f97'
                : this.runtime.codex.themeCardDrawPoolCount <= 0
                  ? '\u5f53\u524d\u6ca1\u6709\u53ef\u62bd\u5361'
                  : '\u91d1\u5e01\u4e0d\u8db3';

        const stageSubtitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawStageSubtitle');
        stageSubtitle.node.active = true;
        this.placeSimpleLabel(stageSubtitle, stageSize.width, stageSize.height, stageLayout.subtitleRect, 11.5 * stageUnit, 15 * stageUnit, false, 1, COLORS.subText);
        stageSubtitle.string = result
            ? '\u5df2\u6536\u5165\u56fe\u9274\u5361\u5323'
            : this.runtime.codex.themeCardDrawPoolCount > 0
              ? `\u6bcf\u6b21 ${this.runtime.codex.themeDrawCost} \u91d1\u5e01  \u5361\u6c60 ${this.runtime.codex.themeCardDrawPoolCount} \u5f20`
              : allCollected
                ? '\u5df2\u62e5\u6709\u6240\u6709\u5f53\u524d\u4e3b\u9898\u5361'
                : '\u7ee7\u7eed\u4e3b\u7ebf\u540e\u65b0\u5361\u5165\u6c60';

        const resultName = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawResultName');
        resultName.node.active = !!resultEntry;
        if (resultEntry) {
            this.placeSimpleLabel(resultName, stageSize.width, stageSize.height, stageLayout.resultRect, 12 * stageUnit, 16 * stageUnit, false, 1, CARD_TEXT_ACCENT);
            resultName.string = resultEntry.themeName;
        }

        const drawLaneTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawDrawLaneTitle');
        drawLaneTitle.node.active = true;
        this.placeSimpleLabel(drawLaneTitle, stageSize.width, stageSize.height, stageLayout.drawTitleRect, 10.5 * stageUnit, 13 * stageUnit, true, 1, new Color(151, 102, 28, 255));
        drawLaneTitle.string = '\u62bd\u5361';

        const activeQueue = this.runtime.codex.unlockQueue[0] ?? null;
        const pendingCard = this.getCodexActivationCandidateEntry(this.runtime.codex);
        const activationLaneTitle = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawActivationLaneTitle');
        activationLaneTitle.node.active = true;
        this.placeSimpleLabel(activationLaneTitle, stageSize.width, stageSize.height, stageLayout.activationTitleRect, 10.5 * stageUnit, 13 * stageUnit, true, 1, activeQueue || pendingCard ? new Color(89, 130, 66, 255) : CARD_TEXT_MUTED);
        activationLaneTitle.string = '\u6fc0\u6d3b\u53f0';

        const activationState = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawActivationState');
        activationState.node.active = true;
        this.placeSimpleLabel(activationState, stageSize.width, stageSize.height, stageLayout.resultRect, 10.2 * stageUnit, 13 * stageUnit, false, 1, activeQueue ? new Color(151, 102, 28, 255) : pendingCard ? new Color(89, 130, 66, 255) : CARD_TEXT_MUTED);
        activationState.string = activeQueue
            ? `${this.getCodexQueueThemeCardName(activeQueue)}  ${formatCountdownMs(activeQueue.remainingMs)}`
            : pendingCard
              ? `${this.getCodexThemeCardEntryName(pendingCard)}  \u53ef\u5f00\u59cb\u6fc0\u6d3b`
              : '\u5361\u5323\u6682\u7a7a\uff0c\u62bd\u5230\u540e\u53ef\u6fc0\u6d3b';

        const rarity = this.ensureRuntimeLabel(this.rewardPreviewRoot, 'ThemeDrawRarity');
        rarity.node.active = !!resultEntry;
        if (resultEntry) {
            const cardRect = stageLayout.drawCardRect;
            this.placeSimpleLabel(
                rarity,
                stageSize.width,
                stageSize.height,
                { x: cardRect.x + cardRect.width - 48 * stageUnit, y: cardRect.y + 10 * stageUnit, width: 38 * stageUnit, height: 20 * stageUnit },
                9.2 * stageUnit,
                12 * stageUnit,
                true,
                1,
                CARD_TEXT_ACCENT,
            );
            rarity.string = resultEntry.rarity;
        }

        const actionSize = this.getNodeSize(this.lockedHintRoot);
        const actionLayout = this.getThemeDrawActionLayout(actionSize);
        const actionUnit = actionLayout.unit;
        const cost = this.ensureRuntimeLabel(this.lockedHintRoot, 'ThemeDrawCost');
        cost.node.active = true;
        this.placeSimpleLabel(cost, actionSize.width, actionSize.height, actionLayout.costRect, 10.5 * actionUnit, 14 * actionUnit, true, 0, new Color(151, 102, 28, 255));
        cost.string = this.runtime.codex.themeCardDrawPoolCount > 0
            ? `${this.runtime.codex.themeDrawCost} \u91d1\u5e01/\u6b21`
            : '\u5361\u6c60\u6682\u7a7a';

        const hint = this.ensureRuntimeLabel(this.lockedHintRoot, 'ThemeDrawHint');
        hint.node.active = true;
        this.placeSimpleLabel(hint, actionSize.width, actionSize.height, actionLayout.hintRect, 9.5 * actionUnit, 13 * actionUnit, false, 2, COLORS.subText);
        hint.string = activeQueue
            ? `${this.getCodexQueueThemeCardName(activeQueue)}  可看广告加速`
            : pendingCard?.stateKey === 'drawn'
              ? `${this.getCodexThemeCardEntryName(pendingCard)}  待激活`
              : result
                ? '\u5df2\u5165\u5361\u5323'
                : allCollected
                  ? '\u5361\u5323\u6682\u7a7a\uff0c\u53ef\u8fd4\u56de\u82b1\u623f\u70b9\u4eae'
                  : `\u53ef\u62bd ${this.runtime.codex.drawableThemeCardCount}  \u672a\u5165\u6c60 ${this.runtime.codex.lockedThemeCardCount}`;

        const actions = this.getThemeDrawActions();
        for (let index = 0; index < 2; index += 1) {
            const label = this.ensureRuntimeLabel(this.lockedHintRoot, `ThemeDrawButton${index}`);
            const action = actions[index] ?? null;
            const rect = this.themeDrawActionRects[index]?.rect ?? null;
            label.node.active = !!action && !!rect;
            if (!action || !rect) {
                continue;
            }
            this.placeSimpleLabel(label, actionSize.width, actionSize.height, rect, action.variant === 'primary' ? 14.5 * actionUnit : 12 * actionUnit, 18 * actionUnit, true, 1, action.variant === 'primary' ? COLORS.text : new Color(121, 105, 82, 255));
            label.string = action.label;
        }

        const poolSize = this.getNodeSize(this.levelRailRoot);
        const poolLayout = this.getThemeDrawPoolLayout(poolSize);
        const poolUnit = poolLayout.unit;
        const poolEntries = this.getThemeDrawPreviewEntries().slice(0, 6);
        const poolTitle = this.ensureRuntimeLabel(this.levelRailRoot, 'ThemeDrawPoolTitle');
        poolTitle.node.active = true;
        this.placeSimpleLabel(poolTitle, poolSize.width, poolSize.height, poolLayout.titleRect, 10 * poolUnit, 12 * poolUnit, true, 1, CARD_TEXT_ACCENT);
        poolTitle.string = '\u5f85\u62bd\u5361\u6c60';
        const poolCount = this.ensureRuntimeLabel(this.levelRailRoot, 'ThemeDrawPoolCount');
        poolCount.node.active = true;
        this.placeSimpleLabel(poolCount, poolSize.width, poolSize.height, poolLayout.countRect, 8.8 * poolUnit, 11 * poolUnit, false, 2, COLORS.subText);
        poolCount.string = `\u53ef\u62bd ${this.runtime.codex.drawableThemeCardCount}  \u672a\u5165\u6c60 ${this.runtime.codex.lockedThemeCardCount}`;

        const compactState = (entry: CodexPageSummary['themeCardEntries'][number] | null): string => {
            if (!entry) {
                return '\u89c4\u5212\u4e2d';
            }
            switch (entry.stateKey) {
                case 'drawable':
                    return '\u53ef\u62bd';
                case 'drawn':
                    return '\u5361\u5323';
                case 'unlocking':
                    return '\u6fc0\u6d3b\u4e2d';
                case 'queued':
                    return '\u6392\u961f\u4e2d';
                case 'unlocked':
                    return '\u5df2\u62e5\u6709';
                case 'locked':
                default:
                    return `${entry.discoverLevel}\u5173\u5165\u6c60`;
            }
        };
        poolLayout.cards.forEach((rect, index) => {
            const entry = poolEntries[index] ?? null;
            if (!entry && poolEntries.length <= 0 && index > 0) {
                const title = this.ensureRuntimeLabel(this.levelRailRoot!, `ThemeDrawPoolName${index}`);
                title.node.active = false;
                const state = this.ensureRuntimeLabel(this.levelRailRoot!, `ThemeDrawPoolState${index}`);
                state.node.active = false;
                return;
            }
            const textX = rect.x + Math.min(48 * poolUnit, rect.width * 0.36) + 14 * poolUnit;
            const title = this.ensureRuntimeLabel(this.levelRailRoot!, `ThemeDrawPoolName${index}`);
            title.node.active = true;
            this.placeSimpleLabel(title, poolSize.width, poolSize.height, { x: textX, y: rect.y + 14 * poolUnit, width: rect.width - (textX - rect.x) - 8 * poolUnit, height: 15 * poolUnit }, 9.5 * poolUnit, 12 * poolUnit, false, 0, entry && entry.stateKey !== 'locked' ? COLORS.text : CARD_TEXT_MUTED);
            title.string = entry ? this.getCodexThemeCardEntryName(entry) : poolEntries.length <= 0 ? '\u5f53\u524d\u65e0\u5f85\u62bd\u5361' : '\u672a\u77e5\u4e3b\u9898';
            const state = this.ensureRuntimeLabel(this.levelRailRoot!, `ThemeDrawPoolState${index}`);
            state.node.active = true;
            this.placeSimpleLabel(state, poolSize.width, poolSize.height, { x: textX, y: rect.y + 34 * poolUnit, width: rect.width - (textX - rect.x) - 8 * poolUnit, height: 13 * poolUnit }, 8.2 * poolUnit, 10 * poolUnit, false, 0, entry?.stateKey === 'drawable' ? new Color(161, 118, 34, 255) : COLORS.subText);
            state.string = entry ? compactState(entry) : poolEntries.length <= 0 ? '\u7ee7\u7eed\u4e3b\u7ebf\u7b49\u65b0\u5361' : compactState(entry);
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
            const unit = Math.min(width / 357, height / 82);
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 1, COLORS.subText);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 132 * unit) / 2, y: 14 * unit, width: 132 * unit, height: 28 * unit }, 22.5 * unit, 28 * unit, true, 1, COLORS.text);
            return;
        }
        if (this.isChallengePageLayout()) {
            const unit = Math.min(width / 357, height / 60);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 118 * unit) / 2, y: 9 * unit, width: 118 * unit, height: 24 * unit }, 18 * unit, 22 * unit, true, 1, COLORS.text);
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: (width - 220 * unit) / 2, y: 34 * unit, width: 220 * unit, height: 16 * unit }, 9.6 * unit, 12 * unit, false, 1, CARD_TEXT_MUTED);
            return;
        }
        if (this.isShowcasePageLayout()) {
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 1, COLORS.subText);
            const unit = Math.min(width / 373, height / 58);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 220 * unit) / 2, y: 2 * unit, width: 220 * unit, height: 30 * unit }, 14 * unit, 18 * unit, true, 1, COLORS.text);
            return;
        }
        if (this.isCodexGardenLayout()) {
            const unit = Math.min(width / 357, height / 76);
            this.placeSimpleLabel(this.titleLabel, width, height, { x: (width - 126 * unit) / 2, y: 9 * unit, width: 126 * unit, height: 24 * unit }, 18 * unit, 23 * unit, true, 1, COLORS.text);
            this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 1, CARD_TEXT_MUTED);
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
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 12 * unit, y: 14 * unit, width: 84 * unit, height: 18 * unit }, 9 * unit, 12 * unit, true, 1, new Color(122, 106, 81, 255));
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: width - 72 * unit, y: 14 * unit, width: 60 * unit, height: 18 * unit }, 9 * unit, 12 * unit, true, 1, new Color(94, 156, 62, 255));
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 18 * unit, y: height - 32 * unit, width: 140 * unit, height: 18 * unit }, 10 * unit, 12 * unit, true, 1, new Color(154, 112, 37, 255));
            const codexLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HomeHeroCodexLabel');
            codexLabel.node.active = false;
            codexLabel.string = '';
            const leaderboardLabel = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HomeHeroLeaderboardLabel');
            leaderboardLabel.node.active = false;
            leaderboardLabel.string = '';
            return;
        }
        if (this.isGardenPageLayout()) {
            const layout = this.getGardenHeroPrototypeLayout({ width, height });
            const unit = layout.unit;
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 1, COLORS.text);
            this.gardenNameLabel && (this.gardenNameLabel.node.active = false);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, false, 0, COLORS.subText);
            this.gardenDescLabel && (this.gardenDescLabel.node.active = false);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 0, y: 0, width: 0, height: 0 }, 1, 1, true, 0, COLORS.text);
            this.gardenProgressLabel && (this.gardenProgressLabel.node.active = false);
            return;
        }
        if (this.isChallengePageLayout()) {
            const unit = Math.min(width / 357, height / 220);
            this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 24 * unit, y: 28 * unit, width: 150 * unit, height: 24 * unit }, 16 * unit, 20 * unit, true, 0, COLORS.text);
            this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 24 * unit, y: 56 * unit, width: 168 * unit, height: 34 * unit }, 10.4 * unit, 14 * unit, false, 0, COLORS.subText);
            this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 24 * unit, y: height - 64 * unit, width: width - 48 * unit, height: 34 * unit }, 11 * unit, 15 * unit, true, 0, new Color(114, 100, 75, 255));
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

    private getProductPageFrameLayout(canvasWidth: number, canvasHeight: number): {
        scale: number;
        contentRect: RectLayout;
        topStatusRect: RectLayout;
        primaryVisualRect: RectLayout;
        progressRect: RectLayout;
        actionRect: RectLayout;
    } {
        const scale = Math.min(canvasWidth / HOME_UI.prototypeViewportWidth, canvasHeight / HOME_UI.prototypeViewportHeight);
        const inset = PRODUCT_UI_LAYOUT.pageInset * scale;
        const topInset = PRODUCT_UI_LAYOUT.pageTopSafe * scale;
        const bottomInset = PRODUCT_UI_LAYOUT.pageBottomSafe * scale;
        const gap = PRODUCT_UI_LAYOUT.sectionGap * scale;
        const contentRect = {
            x: inset,
            y: topInset,
            width: Math.max(1, canvasWidth - inset * 2),
            height: Math.max(1, canvasHeight - topInset - bottomInset),
        };
        const topStatusHeight = Math.min(
            PRODUCT_UI_LAYOUT.topStatusMaxHeight * scale,
            Math.max(PRODUCT_UI_LAYOUT.topStatusMinHeight * scale, contentRect.height * 0.11),
        );
        const actionHeight = PRODUCT_UI_LAYOUT.bottomActionMinHeight * scale;
        const progressHeight = Math.max(PRODUCT_UI_LAYOUT.progressLaneMinHeight * scale, contentRect.height * 0.07);
        const remainingHeight = Math.max(1, contentRect.height - topStatusHeight - progressHeight - actionHeight - gap * 3);
        const topStatusRect = {
            x: contentRect.x,
            y: contentRect.y,
            width: contentRect.width,
            height: topStatusHeight,
        };
        const primaryVisualRect = {
            x: contentRect.x,
            y: topStatusRect.y + topStatusRect.height + gap,
            width: contentRect.width,
            height: remainingHeight,
        };
        const progressRect = {
            x: contentRect.x,
            y: primaryVisualRect.y + primaryVisualRect.height + gap,
            width: contentRect.width,
            height: progressHeight,
        };
        const actionRect = {
            x: contentRect.x,
            y: progressRect.y + progressRect.height + gap,
            width: contentRect.width,
            height: actionHeight,
        };
        return {
            scale,
            contentRect,
            topStatusRect,
            primaryVisualRect,
            progressRect,
            actionRect,
        };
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
        drawButtonRect: RectLayout;
        levelButtonRect: RectLayout;
        dividerY: number;
        sunCenterX: number;
        sunCenterY: number;
    } {
        const unit = Math.min(size.width / 357, size.height / 76);
        const gap = 10 * unit;
        const contentRect = {
            x: Math.max(0, (size.width - 324 * unit) / 2),
            y: Math.max(0, (size.height - 52 * unit) / 2),
            width: Math.min(size.width, 324 * unit),
            height: Math.min(size.height, 52 * unit),
        };
        const drawButtonWidth = Math.max(106 * unit, Math.min(132 * unit, (contentRect.width - gap) * 0.42));
        const levelButtonWidth = contentRect.width - drawButtonWidth - gap;
        const drawButtonRect = {
            x: contentRect.x,
            y: contentRect.y,
            width: drawButtonWidth,
            height: contentRect.height,
        };
        const levelButtonRect = {
            x: drawButtonRect.x + drawButtonRect.width + gap,
            y: contentRect.y,
            width: levelButtonWidth,
            height: contentRect.height,
        };
        const infoRect = {
            x: levelButtonRect.x + 20 * unit,
            y: contentRect.y + 12 * unit,
            width: Math.min(108 * unit, levelButtonRect.width * 0.48),
            height: 28 * unit,
        };
        const buttonRect = {
            ...levelButtonRect,
        };
        const levelRect = {
            x: infoRect.x,
            y: infoRect.y,
            width: 46 * unit,
            height: infoRect.height,
        };
        const sunCenterX = infoRect.x + 62 * unit;
        const sunCenterY = infoRect.y + infoRect.height / 2;
        const costRect = {
            x: sunCenterX + 10 * unit,
            y: infoRect.y,
            width: 38 * unit,
            height: infoRect.height,
        };
        return {
            unit,
            contentRect,
            infoRect,
            levelRect,
            costRect,
            buttonRect,
            drawButtonRect,
            levelButtonRect,
            dividerY: infoRect.y + infoRect.height,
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
            x: 13 * unit,
            y: 11 * unit,
            width: size.width - 26 * unit,
            height: size.height - 22 * unit,
        };
        const gap = 8 * unit;
        const normalizedCount = Math.max(1, Math.min(2, slotCount));
        const slotWidth = (contentRect.width - gap * Math.max(0, normalizedCount - 1)) / normalizedCount;
        const slotHeight = contentRect.height;
        const slotLayouts = Array.from({ length: normalizedCount }, (_, index) => {
            const slotRect = {
                x: contentRect.x + index * (slotWidth + gap),
                y: contentRect.y,
                width: slotWidth,
                height: slotHeight,
            };
            const iconSize = Math.min(30 * unit, slotHeight - 16 * unit);
            const iconRect = {
                x: slotRect.x + 8 * unit,
                y: slotRect.y + (slotHeight - iconSize) / 2,
                width: iconSize,
                height: iconSize,
            };
            const textX = iconRect.x + iconRect.width + 8 * unit;
            const textWidth = Math.max(38 * unit, slotRect.x + slotRect.width - textX - 12 * unit);
            const titleRect = {
                x: textX,
                y: slotRect.y + 16 * unit,
                width: textWidth,
                height: 16 * unit,
            };
            const statusRect = {
                x: textX,
                y: slotRect.y + 36 * unit,
                width: textWidth,
                height: 14 * unit,
            };
            return {
                slotRect,
                iconRect,
                titleRect,
                statusRect,
                stateCenterX: slotRect.x + slotRect.width - 10 * unit,
                stateCenterY: slotRect.y + 14 * unit,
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

    private drawHeaderCircleButton(
        graphics: Graphics,
        x: number,
        y: number,
        size: number,
        key: 'home' | 'back',
        scale: number,
    ): void {
        this.fillRoundRect(
            graphics,
            x,
            y,
            size,
            size,
            size / 2,
            new Color(255, 250, 243, 246),
            new Color(232, 203, 150, 228),
        );
        this.drawHeaderCircleGlyph(graphics, key, x + size / 2, y + size / 2, scale);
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
            this.drawStaminaGlyph(graphics, centerX, centerY, scale);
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

    private drawStaminaGlyph(graphics: Graphics, centerX: number, centerY: number, scale: number): void {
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

    private handleGardenHeroActionNodeTap(event: EventTouch): void {
        const currentTarget = (event as EventTouch & { currentTarget?: RuntimeInteractiveNode | null }).currentTarget ?? null;
        const actionKey = currentTarget?.__huahuaGardenHeroActionKey;
        if (!actionKey || this.runtime?.currentPage !== 'garden') {
            return;
        }

        this.stopEventBubble(event);
        this.handleGardenHeroAction(actionKey);
    }

    private handleGardenSunBottleNodeTap(event: EventTouch): void {
        const currentTarget = (event as EventTouch & { currentTarget?: RuntimeInteractiveNode | null }).currentTarget ?? null;
        if (!currentTarget?.__huahuaGardenSunBottleTap || this.runtime?.currentPage !== 'garden') {
            return;
        }

        this.stopEventBubble(event);
        this.handleGardenSunBottleTap();
    }

    private handleGardenHeroAction(actionKey: GardenHeroActionKey): void {
        if (actionKey === 'home') {
            this.clearPendingGardenSunBottleGuide();
            this.openPage('home');
            return;
        }
        if (actionKey === 'codex') {
            this.clearPendingGardenSunBottleGuide();
            this.openCodexEntryPage();
            return;
        }
        this.clearPendingGardenSunBottleGuide();
        this.openShowcasePage('garden', 'replay');
    }

    private handleHeaderAction(actionKey: HeaderActionKey): void {
        const isNavigationAction = actionKey === 'home' || actionKey === 'codex' || actionKey === 'back' || actionKey === 'garden' || actionKey === 'replay';
        if (!isNavigationAction && this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (isNavigationAction) {
            this.clearPendingGardenSunBottleGuide();
        }
        if (actionKey === 'codex') {
            this.openCodexEntryPage();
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
        if (actionKey === 'garden') {
            this.openPage('garden');
            return;
        }
        if (actionKey === 'replay') {
            this.openShowcasePage(this.runtime?.currentPage === 'garden' ? 'garden' : 'home', 'current');
            return;
        }
        if (actionKey === 'back') {
            if (this.runtime?.currentPage === 'themeDraw') {
                this.openPage('codex');
                return;
            }
            if (this.runtime?.currentPage === 'inventory') {
                this.openPage(this.resolveInventoryEntryPage());
                return;
            }
            if (this.runtime?.currentPage === 'showcase') {
                this.openPage(this.showcaseReturnPage);
                return;
            }
            this.openPage('home');
            return;
        }
        if (actionKey === 'system') {
            this.showOverlay('status', '\u7cfb\u7edf\u9762\u677f\n\u4efb\u52a1 / \u8fdb\u5ea6 / \u914d\u7f6e');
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
            this.showOverlay('codex', buildCodexOverlayTextCopy(this.runtime.codex));
            return;
        }
        if (this.runtime?.currentPage === 'leaderboard') {
            this.showOverlay('status', this.runtime.leaderboard ? `\u597d\u53cb\u699c\n\u5f53\u524d\u6392\u540d ${this.runtime.leaderboard.playerRank}\n${this.runtime.leaderboard.refreshedAtText}` : '\u597d\u53cb\u699c');
            return;
        }
        this.showOverlay('status', `\u6676\u82b1\u8d4f\u89c8\n${this.runtime?.gardenPage ? this.getGardenPageDisplayCardName(this.runtime.gardenPage) : '\u82b1\u56ed\u5168\u666f'}`);
    }

    private handleCurrencyTap(event?: EventTouch): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (this.currencyRoot && event) {
            const statTarget =
                this.homeStatActionRects.length > 0
                    ? this.findNodeRectHit(
                          this.currencyRoot,
                          event,
                          this.homeStatActionRects.map((entry) => ({
                              ...entry,
                              rect: {
                                  x: Math.max(0, entry.rect.x - 12),
                                  y: Math.max(0, entry.rect.y - 8),
                                  width: entry.rect.width + 24,
                                  height: entry.rect.height + 16,
                              },
                          })),
                      )
                    : null;
            if (statTarget?.key === 'stamina') {
                this.openStaminaRecoverOverlay('resource');
                return;
            }
            if (statTarget) {
                this.showCurrencyOverviewOverlay();
                return;
            }
        }
        if (this.runtime?.currentPage === 'home' && this.currencyRoot && event) {
            const target =
                this.homeResourceActionRects.length > 0
                    ? this.findNodeRectHit(this.currencyRoot, event, this.homeResourceActionRects) ??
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
                      )
                    : null;
            if (target) {
                this.handleHeaderAction(target.key);
                return;
            }
        }
        this.showCurrencyOverviewOverlay();
    }

    private handleGardenHeroTap(event: EventTouch): void {
        if (this.runtime?.currentPage === 'home') {
            const accessory = this.gardenHeroRoot && this.homeSunflowerAccessoryRects.length > 0
                ? this.findNodeRectHit(this.gardenHeroRoot, event, this.homeSunflowerAccessoryRects)
                : null;
            if (accessory) {
                this.handleHomeSunflowerAccessoryTap(accessory.key, accessory.unlocked);
                return;
            }
            this.openPage('garden');
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            if (this.gardenHeroRoot && this.gardenSunBottleRect && this.isNodeRectHit(this.gardenHeroRoot, event, this.gardenSunBottleRect)) {
                this.handleGardenSunBottleTap();
                return;
            }
            if (this.gardenHeroRoot && this.gardenHeroActionRects.length > 0) {
                const target = this.findNodeRectHit(this.gardenHeroRoot, event, this.gardenHeroActionRects);
                if (target) {
                    this.handleGardenHeroAction(target.key);
                    return;
                }
            }
            if (this.hasPendingGardenSunBottleGuide()) {
                this.syncGardenSunBottleGuide(true);
                return;
            }
            if (this.gardenHeroRoot && this.gardenHeroArtworkRect && this.isNodeRectHit(this.gardenHeroRoot, event, this.gardenHeroArtworkRect)) {
                this.openShowcasePage('garden', 'complete');
            }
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
                if (targetAction) {
                    this.handleCodexGardenHeroAction(targetAction.key);
                    return;
                }
            }
            this.showOverlay('codex', buildCodexOverlayTextCopy(this.runtime.codex));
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
                            currentPage: 'garden',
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

    private handleHomeSunflowerAccessoryTap(key: HomeSunflowerAccessoryKey, unlocked: boolean): void {
        const entry = HOME_SUNFLOWER_ACCESSORIES.find((item) => item.key === key) ?? null;
        if (!entry) {
            return;
        }
        if (!unlocked) {
            this.showOverlay('status', `${entry.title}\n\u4e3b\u7ebf ${entry.unlockLevel} \u5173\u89e3\u9501`);
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        const current = !!progress.homeSunflowerAccessories[key];
        setProgressionState({
            ...progress,
            currentPage: 'home',
            homeSunflowerAccessories: {
                ...progress.homeSunflowerAccessories,
                [key]: !current,
            },
        });
        this.refreshHome(true);
    }

    private handleTabsTap(event: EventTouch): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (!this.chapterTabsRoot) {
            return;
        }

        if (this.runtime?.currentPage === 'garden' && this.gardenThemeRects.length > 0) {
            const targetTheme = this.findNodeRectHit(this.chapterTabsRoot, event, this.gardenThemeRects);
            if (!targetTheme) {
                return;
            }
            this.handleGardenQueueSlotTap(targetTheme);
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
            this.openCodexEntryPage();
            return;
        }
        if (target.key === 'challenge') {
            if (!target.locked) {
                this.openPage('challenge');
            } else {
                this.showOverlay('challenge', buildChallengeOverlayTextCopy(this.runtime.challenge));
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
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (targetKey === 'codex') {
            this.openCodexEntryPage();
            return;
        }
        if (targetKey === 'challenge') {
            if (currentTarget.__huahuaHomeTabLocked) {
                this.showOverlay('challenge', buildChallengeOverlayTextCopy(this.runtime.challenge));
            } else {
                this.openPage('challenge');
            }
            return;
        }
        this.openPage('garden');
    }

    private handleLevelRailTap(event?: EventTouch): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (this.runtime?.currentPage === 'home') {
            this.openPage('garden');
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            if (event && this.levelRailRoot && this.gardenBottomActionRects.length > 0) {
                const target = this.findNodeRectHit(this.levelRailRoot, event, this.gardenBottomActionRects);
                if (target?.key === 'drawTheme') {
                    this.openThemeDrawPage();
                    return;
                }
                if (target?.key === 'level') {
                    this.startLevel();
                    return;
                }
            }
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
        if (this.runtime?.currentPage === 'challenge') {
            this.handleChallengeRewardAction();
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
                    this.openPage(this.showcaseReturnPage);
                    return;
                }
            }
            this.openPage(this.showcaseReturnPage);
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
                        this.showOverlay('status', buildLeaderboardEntryOverlayText(detail));
                        return;
                    }
                }
            }
            void this.refreshLeaderboardPage();
            return;
        }
        if (this.runtime?.currentPage === 'themeDraw') {
            if (event && this.levelRailRoot && this.themeDrawPoolCardRects.length > 0) {
                const targetCard = this.findNodeRectHit(this.levelRailRoot, event, this.themeDrawPoolCardRects);
                if (targetCard?.cardId) {
                    this.selectThemeDrawActivationCandidate(targetCard.cardId);
                }
            }
            return;
        }
        if (this.runtime?.currentPage === 'codex' && this.runtime.codex.activeTab === 'garden') {
            if (event && this.levelRailRoot) {
                const action = this.findNodeRectHit(
                    this.levelRailRoot,
                    event,
                    this.codexFlowerActionRects.filter((entry) => entry.root === 'levelRail'),
                );
                if (action?.key === 'expandTarget') {
                    this.showCodexGardenExpandedList('target');
                    return;
                }
            }
            if (event && this.levelRailRoot && this.codexGardenTargetThemeRects.length > 0) {
                const targetTheme = this.findNodeRectHit(this.levelRailRoot, event, this.codexGardenTargetThemeRects);
                if (targetTheme) {
                    this.selectCodexThemeCard(targetTheme.index);
                    return;
                }
            }
            return;
        }
        this.openPage('home');
    }

    private cycleGardenAtmosphereSlot(slotId: string, anchorRect?: RectLayout | null): boolean {
        const slot = this.runtime?.gardenPage.slotSummaries.find((entry) => entry.slotId === slotId) ?? null;
        this.setGardenToastAnchor(this.rewardPreviewRoot, anchorRect ?? null);
        this.showOverlay('gardenToast', `${slot?.title ?? '\u82b1\u623f\u6269\u5c55'}\n\u6682\u672a\u5f00\u653e`);
        return true;
    }

    private handleRewardTap(event?: EventTouch): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            this.setGardenToastAnchor(this.rewardPreviewRoot, null);
            this.showOverlay('gardenToast', `\u70b9\u4eae\u8fdb\u5ea6\n${this.runtime.gardenPage.litNodeCount}/${this.runtime.gardenPage.totalNodeCount}`);
            return;
        }
        if (this.runtime?.currentPage === 'challenge') {
            this.handleChallengeRewardAction();
            return;
        }
        if (this.runtime?.currentPage === 'themeDraw') {
            if (!this.lastThemeDrawResult) {
                this.handleThemeDrawPageAction('drawOnce');
            }
            return;
        }
        if (this.runtime?.currentPage === 'leaderboard') {
            void this.refreshLeaderboardPage();
            return;
        }
        if (this.runtime?.currentPage === 'codex') {
            if (this.runtime.codex.activeTab === 'garden') {
                if (event && this.rewardPreviewRoot && this.codexGardenHeroActionRects.length > 0) {
                    const action = this.findNodeRectHit(this.rewardPreviewRoot, event, this.codexGardenHeroActionRects);
                    if (action) {
                        this.handleCodexGardenHeroAction(action.key);
                        return;
                    }
                }
                return;
            }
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

        this.showOverlay('status', buildHomeDailyTaskOverlayTextCopy(summary));
    }

    private handleHintTap(event?: EventTouch): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        if (this.runtime?.currentPage === 'home') {
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            this.handleGardenSideLoopAction();
            return;
        }

        if (this.runtime?.currentPage === 'challenge') {
            this.handleChallengeRewardAction();
            return;
        }

        if (this.runtime?.currentPage === 'themeDraw') {
            if (event && this.lockedHintRoot && this.themeDrawActionRects.length > 0) {
                const target = this.findNodeRectHit(this.lockedHintRoot, event, this.themeDrawActionRects);
                if (target) {
                    this.handleThemeDrawPageAction(target.key);
                    return;
                }
            }
            this.handleThemeDrawPageAction(this.lastThemeDrawResult ? 'returnCodex' : 'drawOnce');
            return;
        }

        if (this.runtime?.currentPage === 'codex') {
            if (this.runtime.codex.activeTab === 'garden') {
                if (event && this.lockedHintRoot) {
                    const target = this.findNodeRectHit(
                        this.lockedHintRoot,
                        event,
                        this.codexFlowerActionRects.filter((entry) => entry.root === 'hint'),
                    );
                    if (target?.key === 'drawTheme') {
                        this.openThemeDrawPage();
                        return;
                    }
                    if (target?.key === 'queueTheme') {
                        this.openThemeDrawPage();
                        return;
                    }
                    if (target?.key === 'expandOwned') {
                        this.showCodexGardenExpandedList('owned');
                        return;
                    }
                }
                if (event && this.lockedHintRoot && this.codexGardenOwnedThemeRects.length > 0) {
                    const targetTheme = this.findNodeRectHit(this.lockedHintRoot, event, this.codexGardenOwnedThemeRects);
                    if (targetTheme) {
                        this.selectCodexThemeCard(targetTheme.index);
                        return;
                    }
                }
                return;
            }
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
                        currentPage: 'garden',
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
                    currentPage: 'garden',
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

        if (this.runtime?.challenge.unlocked) {
            this.openPage('challenge');
            return;
        }

        this.openPage('garden');
    }

    private handlePrimaryActionTap(): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (this.runtime?.currentPage === 'garden') {
            const progress = normalizeProgressionState(getProgressionState());
            const gardenPage = this.runtime.gardenPage;
            if (gardenPage.themeUnlockState === 'locked') {
                this.startLevel();
                return;
            }
            if (gardenPage.themeUnlockState === 'drawable') {
                this.openThemeDrawPage();
                return;
            }
            if (gardenPage.themeUnlockState === 'drawn') {
                this.openThemeDrawPage();
                return;
            }
            if (gardenPage.themeUnlockState === 'unlocking' || gardenPage.themeUnlockState === 'queued') {
                this.openThemeDrawPage();
                return;
            }
            if (gardenPage.litNodeCount < gardenPage.totalNodeCount) {
                if (progress.totalSunshine >= gardenPage.nextNodeCost) {
                    this.handleGardenSunBottleTap();
                } else {
                    this.startLevel();
                }
                return;
            }
            this.openShowcasePage('garden', 'complete');
            return;
        }

        if (this.runtime?.currentPage === 'challenge') {
            this.startChallenge();
            return;
        }

        if (this.runtime?.currentPage === 'codex') {
            if (this.runtime.codex.activeTab === 'garden') {
                this.openThemeDrawPage();
                return;
            }
            this.handleCodexPrimaryAction();
            return;
        }
        if (this.runtime?.currentPage === 'themeDraw') {
            this.handleThemeDrawPageAction(this.lastThemeDrawResult ? 'returnCodex' : 'drawOnce');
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

    private handleOverlayTap(event: EventTouch): void {
        if (this.overlayKind === 'none') {
            return;
        }
        if (this.overlayKind === 'gardenGuideToast') {
            return;
        }
        if (this.overlayKind === 'gardenQueuePicker' && this.overlayRoot) {
            const targetCard = this.findNodeRectHit(this.overlayRoot, event, this.gardenQueuePickerCardRects);
            if (targetCard) {
                this.stopEventBubble(event);
                this.handleGardenQueuePickerSelection(targetCard.cardId);
                return;
            }
            if (this.gardenQueuePickerPanelRect && this.isNodeRectHit(this.overlayRoot, event, this.gardenQueuePickerPanelRect)) {
                this.stopEventBubble(event);
                return;
            }
        }
        if (this.overlayKind === 'codexGardenExpanded' && this.overlayRoot) {
            const targetCard = this.findNodeRectHit(this.overlayRoot, event, this.codexGardenExpandedCardRects);
            if (targetCard) {
                this.stopEventBubble(event);
                this.dismissOverlay();
                this.selectCodexThemeCard(targetCard.index);
                return;
            }
            if (this.codexGardenExpandedPanelRect && this.isNodeRectHit(this.overlayRoot, event, this.codexGardenExpandedPanelRect)) {
                this.stopEventBubble(event);
                return;
            }
        }
        if (this.overlayKind === 'staminaRecover' && this.overlayRoot) {
            if (this.staminaRecoverPending) {
                this.stopEventBubble(event);
                return;
            }
            const layout = this.getStaminaRecoverOverlayLayout(this.getNodeSize(this.overlayRoot));
            if (this.isNodeRectHit(this.overlayRoot, event, layout.buttonRect)) {
                this.stopEventBubble(event);
                if (this.getStaminaRecoverOverlaySnapshot().actionEnabled) {
                    void this.recoverStaminaAndMaybeStartLevel();
                }
                return;
            }
            if (this.isNodeRectHit(this.overlayRoot, event, layout.gardenButtonRect)) {
                this.stopEventBubble(event);
                const snapshot = this.getStaminaRecoverOverlaySnapshot();
                if (snapshot.gardenActionVisible) {
                    clearPendingStaminaRecoverIntent();
                    this.openPage('garden');
                }
                return;
            }
            if (this.isNodeRectHit(this.overlayRoot, event, layout.cardRect)) {
                this.stopEventBubble(event);
                return;
            }
        }
        this.dismissOverlay();
    }

    private startLevel(): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (progress.stamina < MAIN_LEVEL_STAMINA_COST) {
            if (isPlacementEnabled('stamina-recover')) {
                this.openStaminaRecoverOverlay('start-level', progress.levelIndex);
                return;
            }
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

    private getActiveStaminaRecoverIntent(): { source: StaminaRecoverSource; resumeLevelIndex: number | null; autoOpen: boolean } {
        return (
            getPendingStaminaRecoverIntent() ?? {
                source: 'resource',
                resumeLevelIndex: null,
                autoOpen: false,
            }
        );
    }

    private openStaminaRecoverOverlay(source: StaminaRecoverSource, resumeLevelIndex: number | null = null, autoOpen = false): void {
        setPendingStaminaRecoverIntent({
            source,
            resumeLevelIndex,
            autoOpen,
        });
        this.showStaminaRecoverOverlay();
    }

    private showStaminaRecoverOverlay(): void {
        this.showOverlay('staminaRecover', '');
    }

    private maybeAutoOpenPendingStaminaRecoverOverlay(): void {
        if (!this.runtime || this.runtime.currentPage !== 'home' || this.overlayKind !== 'none') {
            return;
        }
        const pendingIntent = getPendingStaminaRecoverIntent();
        if (!pendingIntent?.autoOpen) {
            return;
        }
        setPendingStaminaRecoverIntent({
            ...pendingIntent,
            autoOpen: false,
        });
        this.showStaminaRecoverOverlay();
    }

    private resumeLevelAfterStaminaRecover(
        progress: ReturnType<typeof normalizeProgressionState>,
        intent = this.getActiveStaminaRecoverIntent(),
    ): void {
        const mainLevelCount = getMainLevelCount();
        const targetLevelIndex =
            intent.resumeLevelIndex !== null && mainLevelCount > 0
                ? Math.max(0, Math.min(mainLevelCount - 1, intent.resumeLevelIndex))
                : progress.levelIndex;
        setProgressionState({
            ...progress,
            currentPage: 'level',
            levelIndex: targetLevelIndex,
            activeChallenge: null,
            unlockedLevelCount: Math.max(progress.unlockedLevelCount, Math.min(mainLevelCount, targetLevelIndex + 1)),
            stamina: Math.max(0, progress.stamina - MAIN_LEVEL_STAMINA_COST),
        });
        openLevelScene();
    }

    private async recoverStaminaAndMaybeStartLevel(): Promise<void> {
        if (this.staminaRecoverPending) {
            return;
        }
        const snapshot = this.getStaminaRecoverOverlaySnapshot();
        if (!snapshot.actionEnabled) {
            clearPendingStaminaRecoverIntent();
            this.refreshHome(true);
            return;
        }
        const intent = this.getActiveStaminaRecoverIntent();
        this.staminaRecoverPending = true;
        this.syncOverlay();
        this.renderDecorations();

        const rewardAmount = getRewardedStaminaRecover();
        let adResult: Awaited<ReturnType<typeof runRewardedPlacement>>;
        try {
            adResult = await runRewardedPlacement('stamina-recover');
        } catch (error) {
            this.staminaRecoverPending = false;
            if (!this.isComponentAlive()) {
                return;
            }
            clearPendingStaminaRecoverIntent();
            this.showOverlay('commercial', '\u5e7f\u544a\u672a\u770b\u5b8c\uff0c\u6062\u590d\u4f53\u529b\u5931\u8d25');
            return;
        }
        trackPlatformEvent('stamina_recover_claim', { source: adResult.source, success: adResult.success ? 1 : 0 });
        this.staminaRecoverPending = false;
        if (!this.isComponentAlive()) {
            return;
        }
        if (!adResult.success) {
            clearPendingStaminaRecoverIntent();
            this.showOverlay('commercial', '\u5e7f\u544a\u672a\u770b\u5b8c\uff0c\u6062\u590d\u4f53\u529b\u5931\u8d25');
            return;
        }

        const latest = normalizeProgressionState(getProgressionState());
        const nextStamina = Math.min(latest.maxStamina, latest.stamina + rewardAmount);
        const recovered = Math.max(0, nextStamina - latest.stamina);
        const recoveredProgress = {
            ...latest,
            stamina: nextStamina,
        };
        setProgressionState(recoveredProgress);

        if (intent.source === 'resource') {
            clearPendingStaminaRecoverIntent();
            this.refreshHome(true);
            return;
        }

        if (nextStamina >= MAIN_LEVEL_STAMINA_COST) {
            this.dismissOverlay();
            this.resumeLevelAfterStaminaRecover(recoveredProgress, intent);
            return;
        }

        this.refreshHome(true);
        if (recovered > 0) {
            this.showStaminaRecoverOverlay();
            return;
        }
        clearPendingStaminaRecoverIntent();
        this.showOverlay('commercial', `\u4f53\u529b\u5df2\u6ee1\n\u5f53\u524d ${nextStamina}/${latest.maxStamina}`);
    }

    private startChallenge(): void {
        const progress = normalizeProgressionState(getProgressionState());
        const route = getChallengeRoute(progress);
        if (!route) {
            this.showOverlay('challenge', buildChallengeOverlayTextCopy(buildChallengeHomeSummary(progress)));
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

        this.showOverlay('challenge', buildChallengeOverlayTextCopy(buildChallengeHomeSummary(progress)));
    }

    private handleGardenQueueSlotTap(slot: GardenThemeRect): void {
        if (!this.runtime) {
            return;
        }
        this.setGardenToastAnchor(this.chapterTabsRoot, slot.rect);
        const queueSlotIndex = typeof slot.queueSlotIndex === 'number' ? slot.queueSlotIndex : null;
        if (!slot.unlocked) {
            this.showOverlay('gardenToast', `第 ${slot.index + 1} 位待解锁\n主线 ${getFlowerhouseUnlockQueueSlotUnlockLevel(slot.index)} 关开启`);
            return;
        }
        if (queueSlotIndex === null) {
            this.showOverlay('gardenToast', '当前插画点亮中\n点击阳光瓶继续点亮');
            return;
        }
        if (queueSlotIndex > this.runtime.codex.unlockQueue.length) {
            this.showOverlay('gardenToast', `请先设置第 ${this.runtime.codex.unlockQueue.length + 1} 位`);
            return;
        }
        if (slot.active && slot.cardId) {
            this.openCodexAccelerationGuide();
            return;
        }
        const candidates = this.getGardenQueuePickerEntries();
        if (candidates.length <= 0) {
            this.showOverlay('gardenToast', '暂无可安排主题卡\n先去抽卡/激活页抽卡');
            return;
        }
        this.openGardenQueuePicker(queueSlotIndex);
    }

    private openCodexAccelerationGuide(): void {
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: 'codex',
            codexTab: 'garden',
        });
        this.refreshHome(true);

        const codex = buildCodexPageSummary(normalizeProgressionState(getProgressionState()));
        const activeQueue = codex.unlockQueue[0] ?? null;
        if (!activeQueue) {
            this.showOverlay('codex', '当前没有激活中的主题卡');
            return;
        }

        const accelerateAction = this.codexGardenHeroActionRects.find((action) => action.key === 'accelerateTheme') ?? null;
        if (accelerateAction) {
            this.setGardenToastAnchor(this.rewardPreviewRoot, accelerateAction.rect);
            this.showOverlay('gardenToast', '点击广告加速\n更快进入花房点亮');
            return;
        }

        this.showOverlay('codex', `${this.getCodexQueueThemeCardName(activeQueue)}\n可看广告加速激活`);
    }

    private openGardenQueuePicker(slotIndex: number): void {
        const currentEntry = this.getGardenQueueSlotEntry(slotIndex);
        this.gardenQueuePickerSlotIndex = slotIndex;
        this.gardenQueuePickerHintText = currentEntry ? '点击卡片可更换当前卡位' : '点击卡片设置下一张解锁主题';
        this.showOverlay('gardenQueuePicker', '');
    }

    private handleGardenQueuePickerSelection(cardId: string): void {
        if (!this.runtime || this.gardenQueuePickerSlotIndex === null) {
            return;
        }
        const targetSlotIndex = this.gardenQueuePickerSlotIndex;
        const entry = this.runtime.codex.themeCardEntries.find((candidate) => candidate.cardId === cardId) ?? null;
        if (!entry) {
            this.updateGardenQueuePickerHint('这张主题卡暂时不可安排');
            return;
        }
        const result = assignFlowerhouseThemeUnlockQueueSlot(
            normalizeProgressionState(getProgressionState()),
            cardId,
            targetSlotIndex,
        );
        switch (result.code) {
            case 'success': {
                const nextProgress = result.nextProgress;
                if (!nextProgress) {
                    this.updateGardenQueuePickerHint('安排失败，请稍后再试');
                    return;
                }
                const cardName = this.getCodexThemeCardEntryName(entry);
                const moved = typeof result.movedFromSlotIndex === 'number' && result.movedFromSlotIndex >= 0;
                const message =
                    result.assignedSlotIndex === 0 && !moved
                        ? `已开始激活\n${cardName}\n进入第 1 位`
                        : moved
                          ? `已调整顺序\n${cardName}\n当前第 ${(result.assignedSlotIndex ?? targetSlotIndex) + 1} 位`
                          : `已设置第 ${(result.assignedSlotIndex ?? targetSlotIndex) + 1} 位\n${cardName}`;
                setProgressionState({
                    ...nextProgress,
                    currentPage: 'garden',
                });
                this.refreshHome(true);
                this.showOverlay('reward', message);
                return;
            }
            case 'slot_locked':
                this.updateGardenQueuePickerHint(`第 ${targetSlotIndex + 1} 位在主线 ${result.unlockLevel ?? getFlowerhouseUnlockQueueSlotUnlockLevel(targetSlotIndex)} 关开启`);
                return;
            case 'previous_slot_empty':
                this.updateGardenQueuePickerHint(`请先设置第 ${(result.requiredSlotIndex ?? 0) + 1} 位`);
                return;
            case 'card_active':
                this.updateGardenQueuePickerHint('该主题卡正在激活中');
                return;
            case 'card_in_front':
                this.updateGardenQueuePickerHint('已在前置队列，请先完成前面的卡位');
                return;
            case 'slot_active_locked':
                this.updateGardenQueuePickerHint('第 1 位正在激活，暂不可更换');
                return;
            case 'no_change':
                this.updateGardenQueuePickerHint('这张卡已经在当前卡位');
                return;
            case 'invalid_card':
            case 'invalid_slot':
            default:
                this.updateGardenQueuePickerHint('只能安排已抽到、未完成激活的主题卡');
        }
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

    private selectCodexThemeCard(index: number): void {
        const progress = normalizeProgressionState(getProgressionState());
        const codex = buildCodexPageSummary(progress);
        const entry = codex.themeCardEntries[index] ?? null;
        if (!entry) {
            return;
        }
        const themeIndex = codex.gardenEntries.findIndex((themeEntry) => themeEntry.themeId === entry.themeId);
        setProgressionState({
            ...progress,
            currentPage: 'codex',
            codexTab: 'garden',
            flowerhouseState: {
                ...progress.flowerhouseState,
                selectedIndex: themeIndex >= 0 ? themeIndex : progress.flowerhouseState.selectedIndex,
                selectedThemeCardId: entry.cardId,
                currentLightingThemeCardIds:
                    entry.stateKey === 'unlocked'
                        ? {
                              ...progress.flowerhouseState.currentLightingThemeCardIds,
                              [entry.themeId]: entry.cardId,
                          }
                        : progress.flowerhouseState.currentLightingThemeCardIds,
            },
        });
        this.refreshHome(true);
        if (entry.stateKey === 'locked') {
            this.showOverlay('codex', `${this.getCodexThemeCardEntryName(entry)}\n${entry.statusLabel}`);
        }
    }

    private selectThemeDrawActivationCandidate(cardId: string): void {
        const progress = normalizeProgressionState(getProgressionState());
        const codex = buildCodexPageSummary(progress);
        const entry = codex.themeCardEntries.find((item) => item.cardId === cardId) ?? null;
        if (!entry) {
            return;
        }
        if (entry.stateKey !== 'drawn') {
            this.showOverlay('codex', `${this.getCodexThemeCardEntryName(entry)}\n${entry.statusLabel}`);
            return;
        }
        setProgressionState({
            ...progress,
            currentPage: 'themeDraw',
            codexTab: 'garden',
            flowerhouseState: {
                ...progress.flowerhouseState,
                selectedThemeCardId: entry.cardId,
            },
        });
        this.refreshHome(true);
    }

    private showCodexGardenExpandedList(kind: 'owned' | 'target'): void {
        this.codexGardenExpandedKind = kind;
        this.showOverlay('codexGardenExpanded', '');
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
        this.clearPendingGardenSunBottleGuide();
        const progress = normalizeProgressionState(getProgressionState());
        const gardenPage = buildGardenPageSummary(progress);
        if (!gardenPage.themeDiscovered && gardenPage.themeUnlockState === 'locked') {
            this.showOverlay('gardenToast', `\u5c1a\u672a\u53d1\u73b0\n\u8bf7\u5148\u63a8\u8fdb\u81f3\u7b2c ${gardenPage.discoverLevel} \u5173`);
            return;
        }
        if (!gardenPage.themePurchased) {
            if (gardenPage.themeUnlockState === 'locked') {
                this.showOverlay('gardenToast', `\u5c1a\u672a\u5165\u6c60\n\u8bf7\u5148\u63a8\u8fdb\u81f3\u7b2c ${gardenPage.discoverLevel} \u5173`);
                return;
            }
            if (gardenPage.themeUnlockState === 'drawable') {
                this.showOverlay('gardenToast', `\u8bf7\u5148\u53bb\u62bd\u5361/\u6fc0\u6d3b\n\u6d88\u8017 ${gardenPage.purchaseCoinCost} \u91d1\u5e01\u62bd\u53d6\u4e3b\u9898\u5361`);
                return;
            }
            if (gardenPage.themeUnlockState === 'drawn') {
                this.showOverlay('gardenToast', '\u8bf7\u5148\u53bb\u62bd\u5361/\u6fc0\u6d3b\n\u5c06\u4e3b\u9898\u5361\u653e\u5165\u6fc0\u6d3b\u53f0');
                return;
            }
            if (gardenPage.themeUnlockState === 'unlocking' || gardenPage.themeUnlockState === 'queued') {
                this.showOverlay('gardenToast', `${gardenPage.themeStateLabel}\n\u6fc0\u6d3b\u540e\u624d\u80fd\u6ce8\u5165\u9633\u5149`);
                return;
            }
            const deficit = Math.max(0, gardenPage.purchaseCoinCost - progress.coins);
            this.showOverlay(
                'gardenToast',
                deficit > 0
                    ? `\u8bf7\u5148\u6fc0\u6d3b\u4e3b\u9898\n\u8fd8\u5dee ${deficit} \u91d1\u5e01`
                    : `\u8bf7\u5148\u6fc0\u6d3b\u4e3b\u9898\n\u9700 ${gardenPage.purchaseCoinCost} \u91d1\u5e01`,
            );
            return;
        }
        const nextNode = gardenPage.nodeSummaries.find((entry) => entry.next) ?? null;
        this.setGardenToastAnchor(this.gardenHeroRoot, this.gardenSunBottleRect);
        if (!nextNode) {
            const advanceResult = advanceCompletedFlowerhouseLightingCard(progress);
            if (advanceResult.switched) {
                setProgressionState(advanceResult.nextProgress);
                this.refreshHome(true);
                const nextCardName = this.getThemeCardRuntimeName(advanceResult.cardId, advanceResult.cardName ?? '\u4e0b\u4e00\u5f20\u4e3b\u9898\u5361');
                this.showOverlay('gardenToast', `\u5df2\u5207\u6362\u5230\u4e0b\u4e00\u5f20\n${nextCardName}\n\u53ef\u7ee7\u7eed\u6ce8\u5165\u9633\u5149`);
                return;
            }
            if (advanceResult.pendingCardId) {
                const pendingName = this.getThemeCardRuntimeName(advanceResult.pendingCardId, advanceResult.pendingCardName ?? '\u4e0b\u4e00\u5f20\u4e3b\u9898\u5361');
                this.showOverlay(
                    'gardenToast',
                    advanceResult.pendingRemainingMs > 0
                        ? `${pendingName}\n\u6b63\u5728\u6fc0\u6d3b\u4e2d\uff0c${formatCountdownMs(advanceResult.pendingRemainingMs)} \u540e\u53ef\u70b9\u4eae`
                        : `${pendingName}\n\u6fc0\u6d3b\u5b8c\u6210\u540e\u53ef\u7ee7\u7eed\u70b9\u4eae`,
                );
                return;
            }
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
            const previousStamina = latest.stamina;
            const previousCompleted = latestGarden.litNodeCount >= latestGarden.totalNodeCount;
            const latestNextNode = latestGarden.nodeSummaries.find((entry) => entry.next) ?? null;
            if (!latestNextNode || latestNextNode.nodeId !== nextNode.nodeId || latest.totalSunshine < latestNextNode.cost) {
                this.gardenSunReleaseParticles = [];
                this.gardenSunReleaseValue = 0;
                this.gardenSunReleaseDurationMs = 0;
                this.refreshHome(true);
                return;
            }

            const unlockResult = unlockNextFlowerhouseBatchWithReward(latest);
            const next = unlockResult.nextProgress;
            setProgressionState(next);
            this.refreshHome(true);
            const nextGarden = buildGardenPageSummary(next);
            const completedNow = !previousCompleted && nextGarden.litNodeCount >= nextGarden.totalNodeCount;
            const reward = unlockResult.reward;
            this.triggerGardenLightingRewardFx(reward);
            this.renderDecorations();
            const rewardParts = [
                reward && reward.stamina > 0 ? `\u4f53\u529b +${reward.stamina}` : '',
                reward && reward.coins > 0 ? `\u91d1\u5e01 +${reward.coins}` : '',
            ].filter((entry) => entry.length > 0);
            this.showOverlay(
                'gardenToast',
                rewardParts.length > 0
                    ? `${completedNow ? '\u63d2\u753b\u5b8c\u6210' : '\u5df2\u70b9\u4eae'}\n${rewardParts.join('  ')}`
                    : `${completedNow ? '\u63d2\u753b\u5b8c\u6210' : '\u5df2\u70b9\u4eae'}\n${latestNextNode.title}`,
            );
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

        if (chest.status === 'claimable') {
            const reward = claimChallengeChestReward(progress, group.id, chest.chestId);
            if (!reward) {
                this.showOverlay('challenge', buildChallengeOverlayTextCopy(buildChallengeHomeSummary(progress)));
                return;
            }
            setProgressionState({
                ...reward.nextProgress,
                currentPage: 'challenge',
                codexTab: 'garden',
            });
            this.refreshHome();
            this.showOverlay('reward', `\u8bd5\u70bc\u5956\u52b1\n${reward.reward.label}\n\u5df2\u53ef\u56de\u82b1\u623f\u4f7f\u7528`);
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

    private openThemeDrawPage(resetResult = true): void {
        if (resetResult) {
            this.lastThemeDrawResult = null;
            this.lastThemeDrawResultAt = 0;
        }
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: 'themeDraw',
            codexTab: 'garden',
        });
        this.refreshHome(true);
    }

    private handleThemeDrawPageAction(actionKey: ThemeDrawActionKey): void {
        if (actionKey === 'returnCodex') {
            this.openPage('codex');
            return;
        }
        if (actionKey === 'goLevel') {
            this.startLevel();
            return;
        }
        if (actionKey === 'openGarden') {
            this.openPage('garden');
            return;
        }
        if (actionKey === 'drawDisabled') {
            const progress = normalizeProgressionState(getProgressionState());
            const codex = buildCodexPageSummary(progress);
            if (codex.themeCardDrawPoolCount <= 0) {
                this.showOverlay('codex', '\u5361\u6c60\u6682\u7a7a\n\u7ee7\u7eed\u4e3b\u7ebf\u89e3\u9501\u65b0\u5361');
            } else {
                const deficit = Math.max(0, codex.themeDrawCost - progress.coins);
                this.showOverlay('codex', `\u91d1\u5e01\u4e0d\u8db3\n\u8fd8\u5dee ${deficit} \u91d1\u5e01`);
            }
            return;
        }
        if (actionKey === 'queueDisabled') {
            this.showOverlay('codex', '\u6682\u65e0\u5f85\u6fc0\u6d3b\u4e3b\u9898\u5361\n\u5148\u62bd\u5361\u6216\u7ee7\u7eed\u4e3b\u7ebf');
            return;
        }
        if (actionKey === 'queueTheme') {
            this.handleThemeQueueAction('themeDraw');
            return;
        }
        if (actionKey === 'accelerateTheme') {
            void this.handleThemeAccelerateAction();
            return;
        }
        if (actionKey === 'drawOnce' || actionKey === 'drawAgain') {
            this.handleThemeDrawAction('themeDraw');
        }
    }

    private handleThemeDrawAction(sourcePage: HomePageMode = 'codex'): void {
        const progress = normalizeProgressionState(getProgressionState());
        const codex = buildCodexPageSummary(progress);
        if (codex.themeCardDrawPoolCount <= 0) {
            this.showOverlay('codex', '\u6682\u65f6\u6ca1\u6709\u53ef\u62bd\u53d6\u7684\u4e3b\u9898\u5361\n\u7ee7\u7eed\u4e3b\u7ebf\u89e3\u9501\u65b0\u5361');
            return;
        }
        if (!codex.drawAffordable) {
            const deficit = Math.max(0, codex.themeDrawCost - progress.coins);
            this.showOverlay('codex', `\u91d1\u5e01\u4e0d\u8db3\n\u62bd\u4e3b\u9898\u5361\u9700 ${codex.themeDrawCost} \u91d1\u5e01\n\u8fd8\u5dee ${deficit} \u91d1\u5e01`);
            return;
        }

        const result = drawFlowerhouseTheme(progress);
        if (!result) {
            this.showOverlay('codex', '\u62bd\u4e3b\u9898\u5361\u5931\u8d25\n\u8bf7\u7a0d\u540e\u518d\u8bd5');
            return;
        }

        setProgressionState({
            ...result.nextProgress,
            currentPage: sourcePage === 'themeDraw' ? 'themeDraw' : 'codex',
            codexTab: 'garden',
        });
        this.lastThemeDrawResult = result;
        this.lastThemeDrawResultAt = Date.now();
        this.refreshHome(true);
        this.showOverlay(
            'reward',
            `\u62bd\u5230\u4e3b\u9898\u5361\n${this.getThemeCardRuntimeName(result.themeCardId, result.themeCardName)}\n\u5df2\u6536\u5165\u56fe\u9274\u5361\u5323`,
        );
    }

    private handleThemeQueueAction(sourcePage: HomePageMode = 'codex'): void {
        const progress = normalizeProgressionState(getProgressionState());
        const codex = buildCodexPageSummary(progress);
        const activeQueue = codex.unlockQueue[0] ?? null;
        if (activeQueue) {
            this.showOverlay(
                'codex',
                `\u6fc0\u6d3b\u53f0\u4f7f\u7528\u4e2d\n${this.getCodexQueueThemeCardName(activeQueue)}\n\u5b8c\u6210\u540e\u518d\u6fc0\u6d3b\u4e0b\u4e00\u5f20`,
            );
            return;
        }
        const selectedCard = this.getCodexActivationCandidateEntry(codex);
        if (!selectedCard || selectedCard.stateKey !== 'drawn') {
            this.showOverlay(
                'codex',
                selectedCard
                    ? `${this.getCodexThemeCardEntryName(selectedCard)}\n${selectedCard.statusLabel}`
                    : '\u8bf7\u5148\u5728\u5361\u5323\u91cc\u9009\u62e9\u4e00\u5f20\u5f85\u6fc0\u6d3b\u5361',
            );
            return;
        }

        const next = enqueueFlowerhouseThemeUnlock(progress, selectedCard.cardId);
        if (!next) {
            this.showOverlay('codex', `${this.getCodexThemeCardEntryName(selectedCard)}\n\u6682\u65f6\u65e0\u6cd5\u5f00\u59cb\u6fc0\u6d3b`);
            return;
        }

        setProgressionState({
            ...next,
            currentPage: sourcePage === 'themeDraw' ? 'themeDraw' : 'codex',
            codexTab: 'garden',
        });
        this.refreshHome(true);
        this.showOverlay(
            'reward',
            `\u5df2\u5f00\u59cb\u6fc0\u6d3b\n${this.getCodexThemeCardEntryName(selectedCard)}\n\u5b8c\u6210\u540e\u53ef\u53bb\u82b1\u623f\u70b9\u4eae`,
        );
    }

    private async handleThemeAccelerateAction(): Promise<void> {
        const progress = normalizeProgressionState(getProgressionState());
        const codex = buildCodexPageSummary(progress);
        const activeQueue = codex.unlockQueue[0] ?? null;
        if (!activeQueue) {
            this.showOverlay('codex', '\u5f53\u524d\u6ca1\u6709\u6fc0\u6d3b\u4e2d\u7684\u4e3b\u9898\u5361');
            return;
        }

        if (!isPlacementEnabled('theme-unlock-accelerate')) {
            this.showOverlay('commercial', '\u5f53\u524d\u6682\u672a\u5f00\u653e\u5e7f\u544a\u52a0\u901f');
            return;
        }

        const adResult = await runRewardedPlacement('theme-unlock-accelerate');
        if (!adResult.success) {
            this.showOverlay('commercial', adResult.message || '\u5e7f\u544a\u672a\u5b8c\u6210\uff0c\u672a\u52a0\u901f');
            return;
        }

        const next = accelerateFlowerhouseThemeUnlock(progress, getRewardedThemeUnlockAccelerateMs());
        if (!next) {
            this.showOverlay('codex', `${this.getCodexQueueThemeCardName(activeQueue)}\n\u6682\u65f6\u65e0\u6cd5\u52a0\u901f`);
            return;
        }

        setProgressionState({
            ...next,
            currentPage: 'codex',
            codexTab: 'garden',
        });
        this.refreshHome(true);
        const nextCodex = buildCodexPageSummary(next);
        const nextActive = nextCodex.unlockQueue[0] ?? null;
        this.showOverlay(
            'reward',
            nextActive
                ? `\u52a0\u901f\u6210\u529f\n${this.getCodexQueueThemeCardName(nextActive)}\n\u5269\u4f59 ${formatCountdownMs(nextActive.remainingMs)}`
                : `\u6fc0\u6d3b\u5b8c\u6210\n${this.getCodexQueueThemeCardName(activeQueue)}\n\u5df2\u6536\u5165\u4e3b\u9898\u56fe\u9274`,
        );
    }

    private handleCodexGardenHeroAction(actionKey: CodexGardenHeroActionKey): void {
        if (actionKey === 'continueLevel') {
            this.startLevel();
            return;
        }
        if (actionKey === 'drawTheme') {
            this.openThemeDrawPage();
            return;
        }
        if (actionKey === 'queueTheme') {
            this.openThemeDrawPage();
            return;
        }
        if (actionKey === 'showcase') {
            this.openShowcasePage('codex', 'complete');
            return;
        }
        if (actionKey === 'accelerateTheme') {
            this.openThemeDrawPage();
            return;
        }
        if (actionKey === 'openGarden') {
            this.openPage('garden');
        }
    }

    private handleCodexPrimaryAction(): void {
        if (this.runtime?.codex.activeTab === 'garden' && this.runtime?.gardenPage) {
            const gardenPage = this.runtime.gardenPage;
            const selectedCard = this.getSelectedCodexThemeCardEntry();
            switch (selectedCard?.stateKey ?? gardenPage.themeUnlockState) {
                case 'locked':
                    this.startLevel();
                    return;
                case 'drawable':
                    this.openThemeDrawPage();
                    return;
                case 'drawn':
                    this.openThemeDrawPage();
                    return;
                case 'unlocking':
                case 'queued':
                    this.openThemeDrawPage();
                    return;
                case 'unlocked':
                default:
                    this.openPage('garden');
                    return;
            }
            return;
        }
        this.handleCodexRewardAction();
    }

    private setCodexTab(tab: CodexHeroTabKey): void {
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            codexTab: tab === 'garden' ? 'garden' : 'garden',
            currentPage: 'codex',
        });
        this.refreshHome(true);
    }

    private openPreferredFlowerInventory(entryPage: HomePageMode): void {
        const progress = normalizeProgressionState(getProgressionState());
        const slotId = getPreferredFlowerInventorySlotId(progress);
        if (!slotId) {
            this.showOverlay('garden', '\u82b1\u623f\u6269\u5c55\u6682\u672a\u5f00\u653e');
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
        this.showcaseReturnPage = returnPage;
        this.showcaseViewMode = mode;
        this.showcaseReplayTarget = mode === 'complete' ? 'complete' : 'current';
        this.showcaseReplayStartedAt = mode === 'replay' ? Date.now() : 0;
        this.openPage('showcase');
    }

    private openCodexEntryPage(): void {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: 'codex',
            codexTab: 'garden',
        });
        this.refreshHome(true);
    }

    private async refreshLeaderboardPage(): Promise<void> {
        if (this.blockPendingGardenSunBottleGuide()) {
            return;
        }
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
        if (page !== 'garden' && this.blockPendingGardenSunBottleGuide()) {
            return;
        }
        if (page !== 'themeDraw') {
            this.lastThemeDrawResult = null;
            this.lastThemeDrawResultAt = 0;
        }
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: this.resolveHomePageMode(page as AppPage),
        });
        this.refreshHome(true);
    }

    private showOverlay(kind: OverlayKind, text: string): void {
        this.clearOverlayTimer();
        if (!this.isGardenAnchoredOverlay(kind)) {
            this.clearGardenToastAnchor();
        }
        if (kind !== 'gardenQueuePicker') {
            this.clearGardenQueuePickerState();
        }
        if (kind !== 'codexGardenExpanded') {
            this.clearCodexGardenExpandedState();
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
        const isGardenGuideToast = this.overlayKind === 'gardenGuideToast';
        const toastWidth = Math.min(canvasWidth - 104 * toastScale, (isGardenGuideToast ? 182 : 168) * toastScale);
        const toastHeight = (isGardenGuideToast ? 38 : 30) * toastScale;
        const toastGap = 12 * toastScale;
        this.overlayRoot.active = this.overlayKind !== 'none';
        if (this.isGardenAnchoredOverlay(this.overlayKind)) {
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
        const staminaRecoverLabels = [
            'OverlayStaminaChip',
            'OverlayStaminaTitle',
            'OverlayStaminaSubtitle',
            'OverlayStaminaCurrent',
            'OverlayStaminaAfter',
            'OverlayStaminaMeterTitle',
            'OverlayStaminaValue',
            'OverlayStaminaAction',
            'OverlayStaminaGardenAction',
        ];
        staminaRecoverLabels.forEach((name) => {
            const label = this.overlayRoot?.getChildByName(name)?.getComponent(Label) ?? null;
            if (label) {
                label.node.active = false;
            }
        });
        const pickerLabels = [
            'OverlayQueueTitle',
            'OverlayQueueSubtitle',
            'OverlayQueueHint',
            ...Array.from({ length: 9 }, (_, index) => [`OverlayQueueCardBadge${index}`, `OverlayQueueCardTitle${index}`, `OverlayQueueCardStatus${index}`]).flat(),
        ];
        const codexGardenExpandedLabels = [
            'OverlayCodexGardenTitle',
            'OverlayCodexGardenSubtitle',
            ...Array.from({ length: 9 }, (_, index) => [`OverlayCodexGardenBadge${index}`, `OverlayCodexGardenTitle${index}`, `OverlayCodexGardenStatus${index}`]).flat(),
        ];
        pickerLabels.forEach((name) => {
            const label = this.overlayRoot?.getChildByName(name)?.getComponent(Label) ?? null;
            if (label) {
                label.node.active = false;
            }
        });
        codexGardenExpandedLabels.forEach((name) => {
            const label = this.overlayRoot?.getChildByName(name)?.getComponent(Label) ?? null;
            if (label) {
                label.node.active = false;
            }
        });
        if (this.overlayKind === 'gardenQueuePicker') {
            const layout = this.getGardenQueuePickerOverlayLayout({ width: canvasWidth, height: canvasHeight });
            const entries = this.getGardenQueuePickerEntries();
            const currentEntry = this.gardenQueuePickerSlotIndex !== null ? this.getGardenQueueSlotEntry(this.gardenQueuePickerSlotIndex) : null;
            this.gardenQueuePickerPanelRect = layout.panelRect;
            this.gardenQueuePickerCardRects = entries.map((entry, index) => ({
                cardId: entry.cardId,
                rect: layout.cardRects[index]!,
            }));

            const title = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayQueueTitle');
            title.node.active = true;
            this.placeSimpleLabel(title, canvasWidth, canvasHeight, layout.titleRect, 18.5 * layout.unit, 22 * layout.unit, true, 0, COLORS.text);
            title.string = `${currentEntry ? '更换' : '设置'}第 ${(this.gardenQueuePickerSlotIndex ?? 0) + 1} 位`;

            const subtitle = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayQueueSubtitle');
            subtitle.node.active = true;
            this.placeSimpleLabel(subtitle, canvasWidth, canvasHeight, layout.subtitleRect, 10.2 * layout.unit, 14 * layout.unit, false, 0, COLORS.subText);
            subtitle.string = '点击一张主题卡，放入花房解锁队列';

            const hint = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayQueueHint');
            hint.node.active = true;
            this.placeSimpleLabel(hint, canvasWidth, canvasHeight, layout.hintRect, 9.8 * layout.unit, 13 * layout.unit, false, 0, CARD_TEXT_MUTED);
            hint.string = this.gardenQueuePickerHintText || '点击卡片即可设置顺序';

            entries.forEach((entry, index) => {
                const cardRect = layout.cardRects[index] ?? null;
                if (!cardRect) {
                    return;
                }
                const badgeRect = { x: cardRect.x + cardRect.width - 31 * layout.unit, y: cardRect.y + 7 * layout.unit, width: 24 * layout.unit, height: 12 * layout.unit };
                const badge = this.ensureRuntimeLabel(this.overlayRoot!, `OverlayQueueCardBadge${index}`);
                badge.node.active = entry.stateKey === 'unlocking' || entry.stateKey === 'queued';
                if (badge.node.active) {
                    this.placeSimpleLabel(
                        badge,
                        canvasWidth,
                        canvasHeight,
                        badgeRect,
                        7.1 * layout.unit,
                        9 * layout.unit,
                        true,
                        1,
                        entry.stateKey === 'unlocking' ? new Color(153, 111, 35, 255) : new Color(129, 113, 91, 255),
                    );
                    badge.string = entry.stateKey === 'unlocking' ? '激活中' : `#${entry.queuePosition ?? index + 1}`;
                }

                const titleLabel = this.ensureRuntimeLabel(this.overlayRoot!, `OverlayQueueCardTitle${index}`);
                titleLabel.node.active = true;
                this.placeSimpleLabel(
                    titleLabel,
                    canvasWidth,
                    canvasHeight,
                    { x: cardRect.x + 8 * layout.unit, y: cardRect.y + 83 * layout.unit, width: cardRect.width - 16 * layout.unit, height: 14 * layout.unit },
                    8.8 * layout.unit,
                    11 * layout.unit,
                    true,
                    1,
                    COLORS.text,
                );
                titleLabel.string = this.getCodexThemeCardEntryName(entry);

                const statusLabel = this.ensureRuntimeLabel(this.overlayRoot!, `OverlayQueueCardStatus${index}`);
                statusLabel.node.active = true;
                this.placeSimpleLabel(
                    statusLabel,
                    canvasWidth,
                    canvasHeight,
                    { x: cardRect.x + 8 * layout.unit, y: cardRect.y + 98 * layout.unit, width: cardRect.width - 16 * layout.unit, height: 12 * layout.unit },
                    7.8 * layout.unit,
                    10 * layout.unit,
                    false,
                    1,
                    CARD_TEXT_MUTED,
                );
                statusLabel.string = this.getGardenQueuePickerEntryStatus(entry);
            });

            if (this.statusLabel) {
                this.statusLabel.node.active = false;
            }
            return;
        }
        if (this.overlayKind === 'codexGardenExpanded') {
            const layout = this.getCodexGardenExpandedOverlayLayout({ width: canvasWidth, height: canvasHeight });
            const entries = this.getCodexGardenExpandedEntries();
            const owned = this.codexGardenExpandedKind === 'owned';

            const title = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayCodexGardenTitle');
            title.node.active = true;
            this.placeSimpleLabel(title, canvasWidth, canvasHeight, layout.titleRect, 18.5 * layout.unit, 22 * layout.unit, true, 0, COLORS.text);
            title.string = owned ? '已获得主题卡' : '待获得主题卡';

            const subtitle = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayCodexGardenSubtitle');
            subtitle.node.active = true;
            this.placeSimpleLabel(subtitle, canvasWidth, canvasHeight, layout.subtitleRect, 10.2 * layout.unit, 14 * layout.unit, false, 0, COLORS.subText);
            subtitle.string = owned ? `共 ${entries.length} 张，点击查看图鉴状态` : `可抽 ${this.runtime?.codex.drawableThemeCardCount ?? 0}  未入池 ${this.runtime?.codex.lockedThemeCardCount ?? 0}`;

            layout.cardRects.forEach((cardRect, index) => {
                const item = entries[index] ?? null;
                const badge = this.ensureRuntimeLabel(this.overlayRoot!, `OverlayCodexGardenBadge${index}`);
                badge.node.active = true;
                this.placeSimpleLabel(
                    badge,
                    canvasWidth,
                    canvasHeight,
                    { x: cardRect.x + 8 * layout.unit, y: cardRect.y + 8 * layout.unit, width: 48 * layout.unit, height: 14 * layout.unit },
                    7.5 * layout.unit,
                    9 * layout.unit,
                    true,
                    1,
                    item?.entry.stateKey === 'drawable' ? new Color(151, 102, 28, 255) : CARD_TEXT_MUTED,
                );
                badge.string = item
                    ? owned
                        ? '已获得'
                        : item.entry.stateKey === 'locked'
                          ? `${item.entry.discoverLevel}关`
                          : item.entry.stateKey === 'drawable'
                            ? '可抽'
                            : item.entry.statusLabel
                    : '空位';

                const titleLabel = this.ensureRuntimeLabel(this.overlayRoot!, `OverlayCodexGardenTitle${index}`);
                titleLabel.node.active = true;
                this.placeSimpleLabel(
                    titleLabel,
                    canvasWidth,
                    canvasHeight,
                    { x: cardRect.x + 8 * layout.unit, y: cardRect.y + 84 * layout.unit, width: cardRect.width - 16 * layout.unit, height: 14 * layout.unit },
                    8.8 * layout.unit,
                    11 * layout.unit,
                    true,
                    1,
                    item && this.isCodexThemeCardContentRevealed(item.entry) ? COLORS.text : CARD_TEXT_MUTED,
                );
                titleLabel.string = item ? this.getCodexThemeCardEntryName(item.entry) : '未知主题';

                const statusLabel = this.ensureRuntimeLabel(this.overlayRoot!, `OverlayCodexGardenStatus${index}`);
                statusLabel.node.active = true;
                this.placeSimpleLabel(
                    statusLabel,
                    canvasWidth,
                    canvasHeight,
                    { x: cardRect.x + 8 * layout.unit, y: cardRect.y + 99 * layout.unit, width: cardRect.width - 16 * layout.unit, height: 12 * layout.unit },
                    7.8 * layout.unit,
                    10 * layout.unit,
                    false,
                    1,
                    CARD_TEXT_MUTED,
                );
                statusLabel.string = item
                    ? owned
                        ? `点亮 ${item.entry.unlockedBatchCount}/${item.entry.totalBatchCount}`
                        : item.entry.statusLabel
                    : '继续主线解锁';
            });

            if (this.statusLabel) {
                this.statusLabel.node.active = false;
            }
            return;
        }
        if (this.overlayKind === 'staminaRecover') {
            const layout = this.getStaminaRecoverOverlayLayout({ width: canvasWidth, height: canvasHeight });
            const snapshot = this.getStaminaRecoverOverlaySnapshot();
            const title = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayStaminaTitle');
            title.node.active = true;
            this.placeSimpleLabel(title, canvasWidth, canvasHeight, layout.titleRect, 21 * layout.unit, 26 * layout.unit, true, 1, COLORS.text);
            title.string = snapshot.titleText;

            const value = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayStaminaValue');
            value.node.active = true;
            this.placeSimpleLabel(value, canvasWidth, canvasHeight, layout.meterTitleRect, 14 * layout.unit, 18 * layout.unit, true, 1, new Color(154, 112, 37, 255));
            value.string = snapshot.valueText;

            const action = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayStaminaAction');
            action.node.active = true;
            this.placeSimpleLabel(
                action,
                canvasWidth,
                canvasHeight,
                layout.buttonRect,
                14 * layout.unit,
                18 * layout.unit,
                true,
                1,
                this.staminaRecoverPending || !snapshot.actionEnabled ? COLORS.subText : COLORS.text,
            );
            action.string = this.staminaRecoverPending
                ? '\u6062\u590d\u4e2d...'
                : snapshot.buttonText;

            const gardenAction = this.ensureRuntimeLabel(this.overlayRoot, 'OverlayStaminaGardenAction');
            gardenAction.node.active = snapshot.gardenActionVisible && !this.staminaRecoverPending;
            if (gardenAction.node.active) {
                this.placeSimpleLabel(
                    gardenAction,
                    canvasWidth,
                    canvasHeight,
                    layout.gardenButtonRect,
                    10.8 * layout.unit,
                    14 * layout.unit,
                    true,
                    1,
                    new Color(128, 105, 75, 255),
                );
                gardenAction.string = snapshot.gardenActionText;
            }

            if (this.statusLabel) {
                this.statusLabel.node.active = true;
                this.statusLabel.string = snapshot.hintText;
                this.placeSimpleLabel(this.statusLabel, canvasWidth, canvasHeight, layout.hintRect, 10.4 * layout.unit, 14 * layout.unit, false, 1, COLORS.subText);
            }
            return;
        }
        if (this.statusLabel) {
            this.statusLabel.node.active = this.overlayKind !== 'none';
            this.statusLabel.string = this.overlayText;
            if (this.isGardenAnchoredOverlay(this.overlayKind)) {
                this.placeSimpleLabel(
                    this.statusLabel,
                    toastWidth,
                    toastHeight + 6 * toastScale,
                    {
                        x: 24 * toastScale,
                        y: isGardenGuideToast ? 3 * toastScale : 5 * toastScale,
                        width: toastWidth - 30 * toastScale,
                        height: toastHeight - (isGardenGuideToast ? 1 : 5) * toastScale,
                    },
                    isGardenGuideToast ? 11 * toastScale : 10 * toastScale,
                    isGardenGuideToast ? 15 * toastScale : 14 * toastScale,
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
        if (this.overlayKind === 'staminaRecover') {
            clearPendingStaminaRecoverIntent();
        }
        if (this.overlayKind === 'gardenQueuePicker') {
            this.clearGardenQueuePickerState();
        }
        if (this.overlayKind === 'codexGardenExpanded') {
            this.clearCodexGardenExpandedState();
        }
        this.overlayKind = 'none';
        this.overlayText = '';
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
        this.syncGardenGuides();
    }

    private setGardenToastAnchor(node: Node | null, rect: RectLike | null): void {
        this.gardenToastAnchorNode = node;
        this.gardenToastAnchorRect = rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
    }

    private clearGardenToastAnchor(): void {
        this.gardenToastAnchorNode = null;
        this.gardenToastAnchorRect = null;
    }

    private isGardenAnchoredOverlay(kind: OverlayKind): boolean {
        return kind === 'gardenToast' || kind === 'gardenGuideToast';
    }

    private clearGardenGuideOverlay(): void {
        if (this.overlayKind !== 'gardenGuideToast') {
            return;
        }
        this.clearOverlayTimer();
        this.clearGardenToastAnchor();
        this.overlayKind = 'none';
        this.overlayText = '';
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
    }

    private hasPendingGardenSunBottleGuide(): boolean {
        if (this.runtime?.currentPage !== 'garden') {
            return false;
        }
        return !!normalizeProgressionState(getProgressionState()).gardenSunBottleGuidePending;
    }

    private clearPendingGardenSunBottleGuide(): void {
        if (!this.hasPendingGardenSunBottleGuide()) {
            return;
        }
        patchProgressionState({
            gardenSunBottleGuidePending: false,
        });
        if (this.overlayKind === 'gardenGuideToast') {
            this.dismissOverlay();
        }
    }

    private syncGardenSunBottleGuide(force = false): boolean {
        if (!this.hasPendingGardenSunBottleGuide() || !this.gardenSunBottleRect) {
            return false;
        }
        this.setGardenToastAnchor(this.gardenHeroRoot, this.gardenSunBottleRect);
        if (!force && this.overlayKind === 'gardenGuideToast' && this.overlayText === GARDEN_SUN_BOTTLE_GUIDE_TEXT) {
            return true;
        }
        this.showOverlay('gardenGuideToast', GARDEN_SUN_BOTTLE_GUIDE_TEXT);
        return true;
    }

    private syncGardenQueueSlotGuide(force = false): boolean {
        const slot = this.getGardenQueueGuideSlotRect();
        if (!slot || !this.chapterTabsRoot) {
            return false;
        }
        this.setGardenToastAnchor(this.chapterTabsRoot, slot.rect);
        if (!force && this.overlayKind === 'gardenGuideToast' && this.overlayText === GARDEN_QUEUE_SLOT_GUIDE_TEXT) {
            return true;
        }
        this.showOverlay('gardenGuideToast', GARDEN_QUEUE_SLOT_GUIDE_TEXT);
        return true;
    }

    private syncGardenGuides(force = false): void {
        if (this.overlayKind !== 'none' && this.overlayKind !== 'gardenGuideToast') {
            return;
        }
        this.clearGardenGuideOverlay();
    }

    private blockPendingGardenSunBottleGuide(): boolean {
        if (!this.hasPendingGardenSunBottleGuide()) {
            return false;
        }
        this.syncGardenSunBottleGuide(true);
        return true;
    }

    private claimCodexMilestone(milestone: CodexMilestoneRewardSummary): void {
        const result = claimCodexMilestoneReward(normalizeProgressionState(getProgressionState()), milestone.milestoneId);
        if (!result) {
            return;
        }
        setProgressionState({
            ...result.nextProgress,
            currentPage: 'garden',
            codexTab: 'garden',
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
        if (page === 'inventory') {
            return 'garden';
        }
        if (page === 'garden' || page === 'challenge' || page === 'codex' || page === 'themeDraw' || page === 'showcase' || page === 'leaderboard') {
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
            homeStatActionRects: this.homeStatActionRects,
            headerActionRects:
                this.runtime?.currentPage === 'home' && this.homeResourceActionRects.length > 0
                    ? this.homeResourceActionRects
                    : this.headerActionRects,
            tabRects: this.tabRects,
            gardenHeroActionRects: this.gardenHeroActionRects,
            gardenThemeRects: this.gardenThemeRects,
            codexTabRects,
            codexFlowerActionRects: this.codexFlowerActionRects,
            themeDrawActionRects: this.themeDrawActionRects,
            leaderboardEntryRects: this.leaderboardEntryRects,
            showcaseReturnPage: this.showcaseReturnPage,
            showcaseViewMode: this.showcaseViewMode,
            guidanceBadges: this.runtime
                ? {
                      dailyTaskClaimable: this.runtime.dailyTask.claimableReward.count > 0,
                      staminaGardenCompletionAlert:
                          this.overlayKind === 'staminaRecover'
                              ? this.getStaminaRecoverOverlaySnapshot().gardenActionAlert
                              : false,
                  }
                : {
                      dailyTaskClaimable: false,
                      staminaGardenCompletionAlert: false,
                  },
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
