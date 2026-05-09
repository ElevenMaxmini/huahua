import { _decorator, Camera, Color, Component, director, EventTouch, Graphics, input, Input, Label, Node, UITransform, Vec3 } from 'cc';
import { openHomeScene } from '../../app/SceneFlow';
import { assetManager, SpriteFrame } from 'cc';
import { BoardCellData } from '../domain/board/BoardCell';
import { BoardModel } from '../domain/board/BoardModel';
import { BoardRules } from '../domain/board/BoardRules';
import { getLevelIndexInChapter, resolveChapterForLevelIndex } from '../domain/chapter/ChapterDefinition';
import {
    BoardSizeTier,
    getMainLevelBucketId,
    getMainLevelCount,
    getMainLevelDefinition,
    getMainlineRouteId,
    getTutorialLevelDefinition,
    LevelDefinition,
    toBoardDefinition,
} from '../domain/level/LevelDefinition';
import { findChapterPhaseAcceptance } from '../domain/level/MainlineExperienceCurveAcceptance';
import {
    beginMainlineTelemetryAttempt,
    completeMainlineTelemetryAttempt,
    getMainlineTelemetryRecord,
    markMainlineTelemetryHintUsed,
    markMainlineTelemetryRevealUsed,
} from '../domain/level/MainlineLevelTelemetry';
import { getEntryLevelRoute } from '../domain/progression/LaunchFlow';
import { getRewardedCoinMultiplier, getRewardedReviveLife } from '../domain/progression/CommercialConfig';
import { setPendingStaminaRecoverIntent } from '../domain/progression/StaminaRecoverFlow';
import { runRewardedPlacement, trackPlatformEvent } from '../domain/platform/PlatformServices';
import { flushAnalyticsPageView, trackAnalyticsEvent, trackAnalyticsPageView } from '../domain/platform/Analytics';
import {
    ActiveLevelRoute,
    getProgressionState,
    markTutorialCompleted,
    markTutorialSkipped,
    patchProgressionState,
    setProgressionState,
    shouldForceGardenGuide,
} from '../domain/progression/ProgressionState';
import {
    MAIN_LEVEL_STAMINA_COST,
    ChallengeRuntimeSummary,
    ChallengeSettlement,
    DAILY_TASK_DEFINITIONS,
    applyChallengeSettlement,
    applyMainLevelRuntimeInventory,
    applyMainLevelSettlement,
    applyStaminaSpend,
    buildChallengeRuntimeSummary,
    buildDailyTaskSummary,
    buildGardenPageSummary,
    buildMainLevelSettlement,
    buildMainLevelToolState,
    claimDailyTaskRewards,
    getClaimableDailyReward,
    getGardenBonuses,
    getChallengeSourceLevel,
    normalizeProgressionState,
} from '../domain/progression/ProgressionSystems';
import {
    advanceTutorialFlowIfNeeded,
    createTutorialFlow,
    getTutorialStepConfig,
    getTutorialStepMode,
    isPointInTargets,
    setTutorialStep,
    TutorialFlowState,
    TutorialStepConfig,
} from '../domain/tutorial/TutorialFlow';
import { BoardGuideLayer } from '../board/BoardGuideLayer';
import { BoardLayoutMetrics, measureBoardLayout } from '../board/BoardLayout';
import { BOARD_FLOWER_BLOOM_DURATION_MS } from '../board/BoardFlowerLayer';
import { BoardParticleLayer } from '../board/BoardParticleLayer';
import { BoardView } from '../board/BoardView';
import { drawSunflowerArt } from '../board/SunflowerArt';
import { LevelChromeRenderer } from './LevelChromeRenderer';
import { LevelInputController } from './LevelInputController';
import { buildMainHudText, buildTutorialHudText, formatLevelTimer } from './LevelHudText';
import {
    buildFormalRuntimeLayout as buildFormalRuntimeLayoutModel,
    buildTutorialRuntimeLayout as buildTutorialRuntimeLayoutModel,
    FormalRuntimeLayout,
    RectLayout,
    TutorialRuntimeLayout,
} from './LevelRuntimeLayout';
import {
    getCanvasTopLeftTouchPointCandidates,
    getCanvasTopLeftTouchPoints as getCanvasTopLeftTouchPointsModel,
    isTouchInsideCanvasRectAnyCandidate,
    isTouchInsideCanvasRect as isTouchInsideCanvasRectModel,
} from '../shared/TouchHitTest';
import { OverlayState } from './LevelTypes';
import { getGardenThemeAssetBundle } from '../home/GardenThemeAssetRegistry';
import { getThemeCardAssetPath } from '../home/ThemeCardAssetRegistry';

const { ccclass } = _decorator;
const FORMAL_WIN_SETTLEMENT_DELAY_MS = BOARD_FLOWER_BLOOM_DURATION_MS + 260;
const TUTORIAL_WIN_SETTLEMENT_DELAY_MS = FORMAL_WIN_SETTLEMENT_DELAY_MS;
const NO_PRESET_REVEAL_GUIDE_ATTEMPT_LIMIT = 2;
const NO_PRESET_REVEAL_GUIDE_COMPENSATION = 2;
const ACTIVE_LEVEL_SESSION_VERSION = 1;
const ACTIVE_LEVEL_SESSION_AUTOSAVE_MS = 5000;
const GARDEN_ASSET_BUNDLE_NAME = 'garden';
const GARDEN_ENTRY_PREWARM_LEVEL_INDEX = 3;
const DEFERRED_STARTUP_TASK_DELAY_MS = 180;
const HOME_NAV_HIT_PADDING_LEFT = 52;
const HOME_NAV_HIT_PADDING_RIGHT = 16;
const HOME_NAV_HIT_PADDING_Y = 18;

interface BoardHitCell {
    row: number;
    col: number;
}

interface EngineHitTestTransform extends UITransform {
    hitTest?: (screenPoint: { x: number; y: number }, windowId?: number) => boolean;
}

interface LevelDebugGlobal {
    __huahuaLevelDebug?: unknown;
    render_game_to_text?: () => string;
}

interface FormalRewardSettlement {
    coins: number;
    sunshine: number;
    flowersFound: number;
    flowersTotal: number;
    chapterProgress: string;
}

interface BoardTierStagePresentation {
    headerLabel: string;
    introEyebrow: string;
    introTitle: string;
    introBody: string;
    introCta: string;
    winEyebrow: string;
}

interface ChallengeState {
    startedAt: number;
    usedLamp: boolean;
    usedReveal: boolean;
    summary: ChallengeRuntimeSummary;
}

type OverlayActionKey =
    | 'tutorial-continue'
    | 'milestone-continue'
    | 'formal-rewarded'
    | 'formal-next'
    | 'challenge-return'
    | 'fail-revive'
    | 'fail-retry'
    | 'daily-task-claim'
    | 'daily-task-close';

interface OverlayActionTarget {
    key: OverlayActionKey;
    label: string;
    rect: RectLayout;
    primary: boolean;
}

type FormalToolActionKey = 'clear' | 'reveal' | 'hint' | 'coordinate';

interface FormalToolActionTarget {
    key: FormalToolActionKey;
    rect: RectLayout;
    disabled?: boolean;
}

interface DailyTaskCardTarget {
    rect: RectLayout;
}

interface GardenAssetBundleLike {
    load<T>(path: string, type: new () => T, callback: (error: Error | null, asset: T | null) => void): void;
}

const OVERLAY_RUNTIME_LABEL_NAMES = [
    'OverlayEyebrowLabel',
    'OverlayTitleLabel',
    'OverlayBodyLabel',
    'OverlayCtaLabel',
    'OverlaySecondaryCtaLabel',
    'OverlaySunTitleLabel',
    'OverlaySunValueLabel',
    'OverlayCoinTitleLabel',
    'OverlayCoinValueLabel',
    'OverlayFlowerTitleLabel',
    'OverlayFlowerValueLabel',
];

const BOARD_TIER_STAGE_PRESENTATIONS: Partial<Record<BoardSizeTier, BoardTierStagePresentation>> = {
    '6x6': {
        headerLabel: '6x6 \u82b1\u76d8',
        introEyebrow: '\u65b0\u9636\u6bb5\u5f00\u542f',
        introTitle: '6x6 \u82b1\u76d8\u6253\u5f00\u4e86',
        introBody:
            '\u76d8\u9762\u66f4\u5f00\u9614\uff0c\u6bcf\u89e3\u51fa\u4e00\u6735\u90fd\u4f1a\u66f4\u6709\u6210\u5c31\u611f\u3002\n\u63a5\u4e0b\u6765\u5148\u7528 3 \u5173\u9002\u5e94\u4e00\u4e0b\u65b0\u7684\u8282\u594f\u3002',
        introCta: '\u5f00\u59cb\u6311\u6218',
        winEyebrow: '6x6 \u82b1\u76d8\u901a\u5173',
    },
};

@ccclass('LevelSceneRoot')
export class LevelSceneRoot extends Component {
    private readonly maxLives = 3;
    private readonly chromeRenderer = new LevelChromeRenderer();

    private boardView: BoardView | null = null;
    private boardModel: BoardModel | null = null;
    private boardLayerTransform: UITransform | null = null;
    private uiCamera: Camera | null = null;
    private boardHitRoot: Node | null = null;
    private particleLayer: BoardParticleLayer | null = null;
    private guideLayer: BoardGuideLayer | null = null;
    private canvasNode: Node | null = null;
    private bgRoot: Node | null = null;

    private headerRoot: Node | null = null;
    private boardRoot: Node | null = null;
    private sunBottleRoot: Node | null = null;
    private toolBarRoot: Node | null = null;
    private messageRoot: Node | null = null;
    private headerLabel: Label | null = null;
    private chapterLabel: Label | null = null;
    private ruleLabel: Label | null = null;
    private remainLabel: Label | null = null;
    private bottleLabel: Label | null = null;
    private toolBarLabel: Label | null = null;
    private messageLabel: Label | null = null;
    private statusLabel: Label | null = null;
    private overlayRoot: Node | null = null;

    private currentRoute: ActiveLevelRoute | null = null;
    private currentLevel: LevelDefinition | null = null;
    private tutorialFlow: TutorialFlowState | null = null;

    private lives = this.maxLives;
    private sunshine = 0;
    private levelMistakes = 0;
    private overlayState: OverlayState = 'none';
    private formalSettlement: FormalRewardSettlement | null = null;
    private challengeSettlement: ChallengeSettlement | null = null;
    private challengeState: ChallengeState | null = null;
    private overlayActions: OverlayActionTarget[] = [];
    private formalToolActions: FormalToolActionTarget[] = [];
    private formalToolHitNodes: Partial<Record<FormalToolActionKey, Node>> = {};
    private dailyTaskCardTarget: DailyTaskCardTarget | null = null;
    private gardenEntryPrewarmPromise: Promise<void> | null = null;
    private homeNavTarget: RectLayout | null = null;
    private pendingGardenGuide = false;
    private message = '';
    private lastTutorialOverlayAnimationAt = 0;
    private lastFormalHudAnimationAt = 0;
    private lastSettlementOverlayAnimationAt = 0;
    private lastInputDebug: Record<string, unknown> = {};
    private lastBoardTouchDebug: Record<string, unknown> | null = null;
    private inputHistoryDebug: Array<Record<string, unknown>> = [];
    private inputDebugSequence = 0;
    private lastInputDispatch: { phase: string; x: number; y: number; at: number } | null = null;
    private inputBound = false;
    private formalWinPending = false;
    private formalWinTimer: ReturnType<typeof setTimeout> | null = null;
    private tutorialWinPending = false;
    private tutorialWinTimer: ReturnType<typeof setTimeout> | null = null;
    private levelToastText = '';
    private levelToastTimer: ReturnType<typeof setTimeout> | null = null;
    private deferredStartupTimer: ReturnType<typeof setTimeout> | null = null;
    private routeLoadVersion = 0;
    private lastStaminaRecoverAt = 0;
    private coordinatesEnabled = true;
    private restoredActiveLevelSession = false;
    private lastActiveLevelSessionAutoSaveAt = 0;
    private readonly renderGameToText = (): string => JSON.stringify(this.getDebugState());
    private readonly inputController = new LevelInputController({
        hasBoard: () => this.boardModel !== null,
        isOverlayActive: () => this.overlayState !== 'none' || this.formalWinPending || this.tutorialWinPending,
        handleOverlayTap: (event) => this.handleOverlayTap(event),
        handleHudTap: (event) => this.handleHudTap(event),
        isTutorialSkipHit: (event) => this.isTutorialSkipHit(event),
        handleTutorialSkip: () => {
            markTutorialSkipped();
            this.loadCurrentRoute();
        },
        isTutorialPrimaryButtonHit: (event) => this.isTutorialPrimaryButtonHit(event),
        getTutorialInteractionMode: () => this.getCurrentTutorialStepConfig()?.mode ?? null,
        acknowledgeTutorialStep: () => this.acknowledgeTutorialStep(),
        findCellAtTouch: (event) => this.findCellAtTouch(event),
        isCellAllowed: (row, col) => this.isTutorialCellAllowed(row, col),
        getCellSnapshot: (row, col) => {
            const cell = this.boardModel?.getCell(row, col);
            return {
                state: cell?.state ?? 'empty',
                isSolution: cell?.isSolution ?? false,
            };
        },
        getTutorialStepMode: () => (this.tutorialFlow ? getTutorialStepMode(this.tutorialFlow.stepId) : null),
        toggleBlocked: (row, col, forcedValue, updateMessage) => this.toggleBlocked(row, col, forcedValue, updateMessage),
        placeFlower: (row, col) => this.placeFlower(row, col),
        setMessage: (message) => {
            this.message = message;
        },
        refreshHud: () => this.refreshHud(),
    });

    onLoad(): void {
        this.cacheSceneRefs();
        this.applyRuntimeLayout();
        this.bindInput();
        this.bindDebugHooks();

        if (!this.boardView || !this.boardLayerTransform) {
            return;
        }

        this.loadCurrentRoute();
    }

    onDestroy(): void {
        if (getProgressionState().currentPage === 'level') {
            this.saveActiveLevelSession();
        }
        if (this.currentRoute?.source === 'main' && this.overlayState === 'none' && !this.formalWinPending) {
            completeMainlineTelemetryAttempt('abandon');
            this.trackLevelEnd('abandon', { reason: 'scene_destroy' });
        }
        flushAnalyticsPageView({ reason: 'level_destroy' });
        this.inputController.dispose();
        this.clearPendingFormalWin();
        this.clearPendingTutorialWin();
        this.clearLevelToast();
        this.clearDeferredStartupTasks();
        this.unbindInput();
        this.unbindDebugHooks();
    }

    update(): void {
        this.refreshNaturalStaminaIfNeeded();
        this.autoSaveActiveLevelSessionIfNeeded();
        this.refreshAnimatedFormalHud();

        if (
            this.currentRoute?.source === 'challenge' &&
            this.overlayState === 'none' &&
            !this.formalWinPending &&
            this.getChallengeRemainingSeconds() <= 0
        ) {
            this.overlayState = 'fail';
            this.message = '\u8bd5\u70bc\u8d85\u65f6\u3002';
            this.clearActiveLevelSession();
            this.trackLevelEnd('fail', { reason: 'challenge_timeout' });
            this.refreshHud();
            this.syncDebugState();
            return;
        }

        if (this.overlayState === 'win' || this.overlayState === 'challenge-win') {
            const now = Date.now();
            if (now - this.lastSettlementOverlayAnimationAt < 50) {
                return;
            }

            this.lastSettlementOverlayAnimationAt = now;
            this.refreshOverlay();
            return;
        }

        if (this.overlayState !== 'tutorial-complete') {
            return;
        }

        const now = Date.now();
        if (now - this.lastTutorialOverlayAnimationAt < 33) {
            return;
        }

        this.lastTutorialOverlayAnimationAt = now;
        this.refreshOverlay();
    }

    private refreshNaturalStaminaIfNeeded(): void {
        const now = Date.now();
        const progress = getProgressionState();
        const nextRecoverAt = Math.max(0, Number(progress.nextStaminaRecoverAt) || 0);
        const shouldStartMissingTimer = nextRecoverAt <= 0 && Math.max(0, Math.floor(progress.stamina)) < Math.max(1, Math.floor(progress.maxStamina || 0));
        if (!shouldStartMissingTimer && (nextRecoverAt <= 0 || now < nextRecoverAt || now - this.lastStaminaRecoverAt < 500)) {
            return;
        }
        this.lastStaminaRecoverAt = now;
        const normalized = normalizeProgressionState(progress);
        if (normalized.stamina === progress.stamina && normalized.nextStaminaRecoverAt === nextRecoverAt) {
            return;
        }
        setProgressionState(normalized);
        this.refreshHud();
    }

    private refreshAnimatedFormalHud(): void {
        if (
            !this.currentLevel ||
            (this.currentRoute?.source !== 'main' && this.currentRoute?.source !== 'challenge') ||
            this.overlayState !== 'none' ||
            this.formalWinPending
        ) {
            return;
        }

        const now = Date.now();
        if (now - this.lastFormalHudAnimationAt < 50) {
            return;
        }

        this.lastFormalHudAnimationAt = now;
        this.drawHudPanels();
    }

    private cacheSceneRefs(): void {
        const scene = director.getScene();
        this.canvasNode = this.node.getChildByName('Canvas') ?? this.findDescendant(scene, 'Canvas');
        this.bgRoot = this.canvasNode?.getChildByName('BgRoot') ?? null;
        const uiRoot = this.canvasNode?.getChildByName('UIRoot') ?? this.findDescendant(this.node, 'UIRoot');
        this.headerRoot = uiRoot?.getChildByName('HeaderRoot') ?? null;
        this.boardRoot =
            this.canvasNode?.getChildByName('BoardRoot') ??
            uiRoot?.getChildByName('BoardRoot') ??
            this.findDescendant(this.node, 'BoardRoot');
        this.sunBottleRoot = uiRoot?.getChildByName('SunBottleRoot') ?? null;
        this.toolBarRoot = uiRoot?.getChildByName('ToolBarRoot') ?? null;
        this.messageRoot = uiRoot?.getChildByName('MessageRoot') ?? null;

        this.boardView = this.boardRoot ? this.boardRoot.getComponent(BoardView) ?? this.boardRoot.addComponent(BoardView) : null;
        const gridBaseLayer = this.boardRoot?.getChildByName('GridBaseLayer') ?? this.findDescendant(this.boardRoot, 'GridBaseLayer');
        this.boardLayerTransform = gridBaseLayer ? gridBaseLayer.getComponent(UITransform) ?? gridBaseLayer.addComponent(UITransform) : null;
        this.uiCamera = this.canvasNode?.getChildByName('Camera2D')?.getComponent(Camera) ?? null;
        this.boardHitRoot = this.ensureBoardHitRoot();
        this.particleLayer = this.boardRoot?.getChildByName('ParticleLayer')?.getComponent(BoardParticleLayer) ?? null;
        this.guideLayer = this.boardRoot?.getChildByName('GuideLayer')?.getComponent(BoardGuideLayer) ?? null;

        this.headerLabel = this.headerRoot?.getChildByName('HeaderLabel')?.getComponent(Label) ?? null;
        this.chapterLabel = this.headerRoot?.getChildByName('ChapterStrip')?.getComponent(Label) ?? null;
        this.ruleLabel = this.headerRoot?.getChildByName('RuleStrip')?.getComponent(Label) ?? null;
        this.remainLabel = this.headerRoot?.getChildByName('RemainStrip')?.getComponent(Label) ?? null;
        this.bottleLabel = this.sunBottleRoot?.getChildByName('BottleLabel')?.getComponent(Label) ?? null;
        this.toolBarLabel = this.toolBarRoot?.getChildByName('ToolBarLabel')?.getComponent(Label) ?? null;
        this.messageLabel = this.messageRoot?.getChildByName('MessageLabel')?.getComponent(Label) ?? null;
        this.overlayRoot = uiRoot?.getChildByName('OverlayRoot') ?? null;
        this.statusLabel = this.overlayRoot?.getChildByName('StatusLabel')?.getComponent(Label) ?? null;
    }

    private applyRuntimeLayout(): void {
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const canvasWidth = canvasTransform?.contentSize.width ?? 720;
        const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
        const top = canvasHeight / 2;
        const bottom = -canvasHeight / 2;
        const isTutorial = this.currentRoute?.source === 'tutorial';
        const tutorialStep = isTutorial ? this.getCurrentTutorialStepConfig() : null;
        const tutorialLayout =
            isTutorial && this.currentLevel
                ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
                : null;
        const formalLayout =
            this.currentRoute?.source === 'main' && this.currentLevel
                ? this.buildFormalRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
                : null;

        this.applyCameraBackground();
        this.chromeRenderer.drawBackdrop(this.bgRoot, canvasWidth, canvasHeight);

        if (tutorialLayout) {
            this.headerRoot?.setPosition(0, top - tutorialLayout.headerTop - tutorialLayout.headerHeight / 2, 0);
            this.headerRoot
                ?.getChildByName('HeaderLabel')
                ?.setPosition(0, tutorialLayout.headerHeight / 2 - 22 * tutorialLayout.scale, 0);
            this.headerRoot?.getChildByName('HeaderLabel')?.getComponent(UITransform)?.setContentSize(220 * tutorialLayout.scale, 42 * tutorialLayout.scale);
            this.headerRoot
                ?.getChildByName('ChapterStrip')
                ?.setPosition(
                    tutorialLayout.skip.x + tutorialLayout.skip.width / 2 - canvasWidth / 2,
                    tutorialLayout.headerHeight / 2 - (tutorialLayout.skip.y - tutorialLayout.headerTop + tutorialLayout.skip.height / 2),
                    0,
                );
            this.headerRoot
                ?.getChildByName('ChapterStrip')
                ?.getComponent(UITransform)
                ?.setContentSize(tutorialLayout.skip.width, tutorialLayout.skip.height);
            this.headerRoot
                ?.getChildByName('RuleStrip')
                ?.setPosition(
                    tutorialLayout.bubble.x + tutorialLayout.bubble.width / 2 - canvasWidth / 2,
                    tutorialLayout.headerHeight / 2 -
                        (tutorialLayout.bubble.y - tutorialLayout.headerTop + tutorialLayout.bubble.height / 2),
                    0,
                );
            this.headerRoot
                ?.getChildByName('RuleStrip')
                ?.getComponent(UITransform)
                ?.setContentSize(tutorialLayout.bubble.width, tutorialLayout.bubble.height);
            this.headerRoot
                ?.getChildByName('RemainStrip')
                ?.setPosition(
                    tutorialLayout.primaryButton.x + tutorialLayout.primaryButton.width / 2 - canvasWidth / 2,
                    tutorialLayout.headerHeight / 2 -
                        (tutorialLayout.primaryButton.y - tutorialLayout.headerTop + tutorialLayout.primaryButton.height / 2),
                    0,
                );
            this.boardRoot?.setPosition(0, top - tutorialLayout.boardTop - tutorialLayout.boardCardHeight / 2, 0);
            this.setNodeContentSize(this.boardRoot, tutorialLayout.boardCardWidth, tutorialLayout.boardCardHeight);
            this.setBoardLayerContentSize(tutorialLayout.boardWidth, tutorialLayout.boardHeight);
        } else if (formalLayout) {
            this.placeFullscreenHudRoot(this.headerRoot, canvasWidth, canvasHeight);
            this.placeFullscreenHudRoot(this.sunBottleRoot, canvasWidth, canvasHeight);
            this.placeFullscreenHudRoot(this.messageRoot, canvasWidth, canvasHeight);
            this.placeFullscreenHudRoot(this.toolBarRoot, canvasWidth, canvasHeight);
            this.positionLabelInCanvas(this.headerLabel, formalLayout.header, canvasWidth, canvasHeight, 0, 0);
            this.positionLabelInCanvas(this.chapterLabel, formalLayout.chapter, canvasWidth, canvasHeight, 0, 0);
            this.positionLabelInCanvas(this.ruleLabel, formalLayout.ruleStrip, canvasWidth, canvasHeight, 0, 0);
            const remainCapsuleWidth = 136 * formalLayout.scale;
            const lifeCapsuleWidth = 108 * formalLayout.scale;
            const capsuleGap = 8 * formalLayout.scale;
            const totalCapsuleWidth = remainCapsuleWidth + lifeCapsuleWidth + capsuleGap;
            const remainCapsuleX = formalLayout.remain.x + (formalLayout.remain.width - totalCapsuleWidth) / 2;
            const remainTextRect = {
                x: remainCapsuleX + 38 * formalLayout.scale,
                y: formalLayout.remain.y,
                width: 90 * formalLayout.scale,
                height: formalLayout.remain.height,
            };
            this.positionLabelInCanvas(this.remainLabel, remainTextRect, canvasWidth, canvasHeight, 0, 0);
            this.boardRoot?.setPosition(
                formalLayout.board.x + formalLayout.board.width / 2 - canvasWidth / 2,
                canvasHeight / 2 - formalLayout.board.y - formalLayout.board.height / 2,
                0,
            );
            this.setNodeContentSize(this.boardRoot, formalLayout.board.width, formalLayout.board.height);
            this.setBoardLayerContentSize(formalLayout.board.width, formalLayout.board.height);
        } else {
            this.headerRoot?.setPosition(0, top - 142, 0);
            this.headerRoot?.getChildByName('HeaderLabel')?.setPosition(0, 48, 0);
            this.headerRoot?.getChildByName('ChapterStrip')?.setPosition(0, 0, 0);
            this.headerRoot?.getChildByName('RuleStrip')?.setPosition(0, -56, 0);
            this.headerRoot?.getChildByName('RemainStrip')?.setPosition(0, -112, 0);
            this.boardRoot?.setPosition(0, 28, 0);
            this.setNodeContentSize(this.boardRoot, 684, 664);
            this.setBoardLayerContentSize(620, 620);
        }

        if (!formalLayout) {
            this.messageRoot?.setPosition(0, bottom + 238, 0);
            this.sunBottleRoot?.setPosition(0, bottom + 154, 0);
            this.toolBarRoot?.setPosition(0, bottom + 72, 0);
        }

        if (this.chapterLabel) {
            this.chapterLabel.node.active = true;
        }
        if (this.remainLabel) {
            this.remainLabel.node.active = isTutorial ? !!tutorialStep?.primaryLabel : true;
        }
        if (this.messageRoot) {
            this.messageRoot.active = !isTutorial;
        }
        if (this.sunBottleRoot) {
            this.sunBottleRoot.active = !isTutorial;
        }
        if (this.toolBarRoot) {
            this.toolBarRoot.active = !isTutorial;
        }

        this.styleLabel(this.headerLabel, 30, 38, true);
        this.styleLabel(this.chapterLabel, isTutorial ? 18 : 20, isTutorial ? 24 : 28, false);
        this.styleLabel(this.ruleLabel, isTutorial ? 22 : 18, isTutorial ? 30 : 26, true);
        this.styleLabel(this.remainLabel, isTutorial ? 18 : 16, isTutorial ? 28 : 24, true);
        this.styleLabel(this.messageLabel, 18, 24, true);
        this.styleLabel(this.bottleLabel, 22, 30, true);
        this.styleLabel(this.toolBarLabel, 20, 28, true);
        this.styleLabel(this.statusLabel, 24, 34, true);

        this.drawHudPanels();
    }

    private buildTutorialRuntimeLayout(
        canvasWidth: number,
        canvasHeight: number,
        rows: number,
        cols: number,
    ): TutorialRuntimeLayout {
        return buildTutorialRuntimeLayoutModel(canvasWidth, canvasHeight, rows, cols);
    }

    private buildFormalRuntimeLayout(canvasWidth: number, canvasHeight: number, rows: number, cols: number): FormalRuntimeLayout {
        return buildFormalRuntimeLayoutModel(canvasWidth, canvasHeight, rows, cols);
    }

    private setNodeContentSize(node: Node | null, width: number, height: number): void {
        const transform = node?.getComponent(UITransform);
        transform?.setContentSize(width, height);
    }

    private placeFullscreenHudRoot(node: Node | null, width: number, height: number): void {
        if (!node) {
            return;
        }
        node.setPosition(0, 0, 0);
        this.setNodeContentSize(node, width, height);
    }

    private positionLabelInCanvas(
        label: Label | null,
        rect: RectLayout,
        canvasWidth: number,
        canvasHeight: number,
        offsetX = 0,
        offsetY = 0,
    ): void {
        if (!label) {
            return;
        }
        label.node.setPosition(
            rect.x + rect.width / 2 - canvasWidth / 2 + offsetX,
            canvasHeight / 2 - rect.y - rect.height / 2 + offsetY,
            0,
        );
        label.node.getComponent(UITransform)?.setContentSize(rect.width, rect.height);
    }

    private setBoardLayerContentSize(width: number, height: number): void {
        const layerNames = ['GridBaseLayer', 'RegionColorLayer', 'MarkLayer', 'FlowerLayer', 'ParticleLayer', 'GuideLayer', 'HitAreaLayer'];
        layerNames.forEach((name) => {
            this.setNodeContentSize(this.boardRoot?.getChildByName(name) ?? null, width, height);
        });
    }

    private ensureBoardHitRoot(): Node | null {
        if (!this.boardRoot) {
            return null;
        }

        let node = this.boardRoot.getChildByName('HitAreaLayer');
        if (!node) {
            node = new Node('HitAreaLayer');
            node.layer = this.boardRoot.layer;
            node.addComponent(UITransform);
            this.boardRoot.addChild(node);
        }
        return node;
    }

    private applyCameraBackground(): void {
        const camera = this.canvasNode?.getChildByName('Camera2D')?.getComponent(Camera);
        if (camera) {
            camera.clearColor = new Color(255, 253, 248, 255);
        }
    }

    private drawHudPanels(): void {
        this.formalToolActions = [];
        this.setFormalToolHitNodesActive(false);
        this.dailyTaskCardTarget = null;
        this.homeNavTarget = null;
        if (this.currentRoute?.source === 'tutorial') {
            const canvasTransform = this.canvasNode?.getComponent(UITransform);
            const canvasWidth = canvasTransform?.contentSize.width ?? 720;
            const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
            const layout = this.currentLevel
                ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
                : null;
            if (layout) {
                this.chromeRenderer.drawTutorialHeader(
                    this.headerRoot,
                    layout,
                    canvasWidth,
                    canvasHeight,
                    !!this.getCurrentTutorialStepConfig()?.primaryLabel,
                );
            }
            return;
        }

        if ((this.currentRoute?.source === 'main' || this.currentRoute?.source === 'challenge') && this.currentLevel) {
            const progress = normalizeProgressionState(getProgressionState());
            const canvasTransform = this.canvasNode?.getComponent(UITransform);
            const canvasWidth = canvasTransform?.contentSize.width ?? 720;
            const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
            const layout = this.buildFormalRuntimeLayout(
                canvasWidth,
                canvasHeight,
                this.currentLevel.board.rows,
                this.currentLevel.board.cols,
            );
            this.chromeRenderer.drawFormalHud({
                headerRoot: this.headerRoot,
                sunBottleRoot: this.sunBottleRoot,
                messageRoot: this.messageRoot,
                toolBarRoot: this.toolBarRoot,
                bottleLabel: this.bottleLabel,
                toolBarLabel: this.toolBarLabel,
                layout,
                sunshine: progress.totalSunshine + this.sunshine,
                coins: progress.coins,
                stamina: progress.stamina,
                maxStamina: progress.maxStamina,
                lifeText: `${this.lives}/${progress.maxLives}`,
                taskSummary: buildDailyTaskSummary(progress),
                taskTitle: this.currentRoute.source === 'challenge' ? '\u8bd5\u70bc\u8ba1\u65f6' : undefined,
                taskHeadline:
                    this.currentRoute.source === 'challenge'
                        ? `${formatLevelTimer(this.getChallengeRemainingSeconds())}  /  ${this.challengeState?.summary.bestStars ?? 0}\u661f\u6700\u4f73`
                        : undefined,
                taskDetail:
                    this.currentRoute.source === 'challenge'
                        ? `${this.challengeState?.summary.groupName ?? '\u8bd5\u70bc'} ${((this.challengeState?.summary.orderIndex ?? 0) + 1)}/${this.challengeState?.summary.totalCount ?? 1}`
                        : undefined,
                bottleHintText: this.getFormalBottleHintText(),
                coordinatesEnabled: this.coordinatesEnabled,
                spotlightTool: this.getFormalToolSpotlight(),
                ...buildMainLevelToolState(progress, progress.levelIndex),
            });
            this.syncFormalToolTargets(layout, progress);
            this.syncDailyTaskCardTarget(layout);
            this.homeNavTarget = layout.homeNav;
            return;
        }

        this.chromeRenderer.drawFallbackHud({
            headerRoot: this.headerRoot,
            sunBottleRoot: this.sunBottleRoot,
            messageRoot: this.messageRoot,
            toolBarRoot: this.toolBarRoot,
        });
    }

    private styleLabel(label: Label | null, fontSize: number, lineHeight: number, bold: boolean): void {
        if (!label) {
            return;
        }
        label.color = new Color(67, 59, 50, 255);
        label.fontSize = fontSize;
        label.lineHeight = lineHeight;
        label.isBold = bold;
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

    private bindInput(): void {
        if (this.inputBound) {
            return;
        }
        this.safeInputOn(Input.EventType.TOUCH_START, this.handleInputTouchStart);
        this.safeInputOn(Input.EventType.TOUCH_MOVE, this.handleInputTouchMove);
        this.safeInputOn(Input.EventType.TOUCH_END, this.handleInputTouchEnd);
        this.safeInputOn(Input.EventType.TOUCH_CANCEL, this.handleInputTouchCancel);
        this.safeNodeOn(this.canvasNode, Node.EventType.TOUCH_START, this.handleInputTouchStart);
        this.safeNodeOn(this.canvasNode, Node.EventType.TOUCH_MOVE, this.handleInputTouchMove);
        this.safeNodeOn(this.canvasNode, Node.EventType.TOUCH_END, this.handleInputTouchEnd);
        this.safeNodeOn(this.canvasNode, Node.EventType.TOUCH_CANCEL, this.handleInputTouchCancel);
        this.inputBound = true;
    }

    private unbindInput(): void {
        this.safeInputOff(Input.EventType.TOUCH_START, this.handleInputTouchStart);
        this.safeInputOff(Input.EventType.TOUCH_MOVE, this.handleInputTouchMove);
        this.safeInputOff(Input.EventType.TOUCH_END, this.handleInputTouchEnd);
        this.safeInputOff(Input.EventType.TOUCH_CANCEL, this.handleInputTouchCancel);
        this.safeNodeOff(this.canvasNode, Node.EventType.TOUCH_START, this.handleInputTouchStart);
        this.safeNodeOff(this.canvasNode, Node.EventType.TOUCH_MOVE, this.handleInputTouchMove);
        this.safeNodeOff(this.canvasNode, Node.EventType.TOUCH_END, this.handleInputTouchEnd);
        this.safeNodeOff(this.canvasNode, Node.EventType.TOUCH_CANCEL, this.handleInputTouchCancel);
        this.inputBound = false;
    }

    private safeInputOn(eventType: string, handler: (event: EventTouch) => void): void {
        try {
            input?.on?.(eventType, handler, this);
        } catch {
            // The WeChat runtime can tear down the engine input target before scene destroy finishes.
        }
    }

    private safeInputOff(eventType: string, handler: (event: EventTouch) => void): void {
        try {
            input?.off?.(eventType, handler, this);
        } catch {
            // Keep destroy cleanup best-effort so one failed off() does not leave other listeners alive.
        }
    }

    private safeNodeOn(node: Node | null, eventType: string, handler: (event: EventTouch) => void): void {
        if (!node) {
            return;
        }
        try {
            node.on(eventType, handler, this);
        } catch {
            // Node may already be in pre-destroy on WeChat devtools reload.
        }
    }

    private safeNodeOff(node: Node | null, eventType: string, handler: (event: EventTouch) => void): void {
        if (!node) {
            return;
        }
        try {
            node.off(eventType, handler, this);
        } catch {
            // Node may already be in pre-destroy on WeChat devtools reload.
        }
    }

    private loadCurrentRoute(): void {
        this.routeLoadVersion += 1;
        const currentRouteLoadVersion = this.routeLoadVersion;
        let progress = normalizeProgressionState(getProgressionState());
        const route = getEntryLevelRoute(progress);
        progress =
            route.source === 'main'
                ? applyMainLevelRuntimeInventory(progress, route.levelIndex)
                : route.source === 'challenge'
                  ? {
                        ...progress,
                        currentPage: 'challenge',
                        levelMistakes: 0,
                    }
                : {
                      ...progress,
                      levelMistakes: 0,
                  };
        setProgressionState(progress);
        this.currentRoute = route;
        this.currentLevel =
            route.source === 'tutorial'
                ? getTutorialLevelDefinition(route.tutorialLevelIndex ?? 0)
                : route.source === 'challenge'
                  ? getChallengeSourceLevel(route) ?? getMainLevelDefinition(route.levelIndex)
                  : getMainLevelDefinition(route.levelIndex);
        if (route.source === 'main' && this.currentLevel) {
            const chapter = resolveChapterForLevelIndex(route.levelIndex);
            beginMainlineTelemetryAttempt({
                levelId: this.currentLevel.levelId,
                levelIndex: route.levelIndex,
                chapterId: chapter?.id ?? 'chapter-01',
                levelIndexInChapter: getLevelIndexInChapter(route.levelIndex),
            });
        }
        this.tutorialFlow = route.source === 'tutorial' ? createTutorialFlow(route.tutorialLevelIndex ?? 0) : null;
        this.challengeState =
            route.source === 'challenge'
                ? {
                      startedAt: Date.now(),
                      usedLamp: false,
                      usedReveal: false,
                      summary: buildChallengeRuntimeSummary(progress, route) ?? {
                          groupId: route.challengeGroupId ?? '',
                          groupName: '\u8bd5\u70bc',
                          challengeLevelId: route.challengeLevelId ?? '',
                          sourceLevelId: this.currentLevel?.levelId ?? '',
                          orderIndex: route.challengeOrderIndex ?? 0,
                          totalCount: 1,
                          timeLimit: 180,
                          time2Star: 120,
                          time3Star: 75,
                          bestStars: 0,
                          groupStars: 0,
                          totalStars: 3,
                      },
                  }
                : null;
        this.boardModel = BoardModel.fromDefinition(toBoardDefinition(this.currentLevel));
        this.lives = progress.maxLives;
        this.sunshine = 0;
        this.levelMistakes = 0;
        this.coordinatesEnabled = !!this.boardModel.showCoordinates;
        this.restoredActiveLevelSession = false;
        const restoredSession = this.tryRestoreActiveLevelSession(progress, route);
        if (restoredSession) {
            this.restoredActiveLevelSession = true;
        }
        this.overlayState = 'none';
        this.overlayActions = [];
        this.clearPendingFormalWin();
        this.clearPendingTutorialWin();
        this.formalSettlement = null;
        this.challengeSettlement = null;
        this.pendingGardenGuide = false;
        this.applyRuntimeLayout();
        this.message = restoredSession ? '\u5df2\u6062\u590d\u4e0a\u6b21\u672a\u5b8c\u6210\u7684\u5173\u5361\u8fdb\u5ea6\u3002' : this.buildInitialLevelMessage(route, progress);
        this.inputController.dispose();

        this.boardView?.bind(this.boardModel);
        this.boardView?.refresh();
        this.refreshBoardHitAreas();

        if ((route.source === 'main' || route.source === 'challenge') && !restoredSession) {
            this.playInitialSunReleases();
        }

        this.maybeOpenBoardTierMilestone(route, progress);
        this.refreshBoardAndHud();
        if (route.source === 'main' || route.source === 'challenge') {
            this.saveActiveLevelSession();
        }
        if (restoredSession) {
            this.checkWin();
        }
        this.scheduleDeferredStartupTasks(route, progress, currentRouteLoadVersion);
    }

    private clearDeferredStartupTasks(): void {
        if (!this.deferredStartupTimer) {
            return;
        }
        clearTimeout(this.deferredStartupTimer);
        this.deferredStartupTimer = null;
    }

    private scheduleDeferredStartupTasks(
        route: ActiveLevelRoute,
        progress: ReturnType<typeof normalizeProgressionState>,
        routeLoadVersion: number,
    ): void {
        this.clearDeferredStartupTasks();
        this.deferredStartupTimer = setTimeout(() => {
            this.deferredStartupTimer = null;
            if (routeLoadVersion !== this.routeLoadVersion) {
                return;
            }
            this.trackLevelStart();
            this.maybePrewarmGardenEntry(route, progress);
        }, DEFERRED_STARTUP_TASK_DELAY_MS);
    }

    private tryRestoreActiveLevelSession(progress: ReturnType<typeof normalizeProgressionState>, route: ActiveLevelRoute): boolean {
        if (!this.boardModel || !this.currentLevel || route.source === 'tutorial') {
            return false;
        }

        const session = progress.activeLevelSession;
        if (!session || !this.isActiveLevelSessionForRoute(session, route, this.currentLevel)) {
            return false;
        }

        for (let row = 0; row < this.boardModel.rows; row += 1) {
            for (let col = 0; col < this.boardModel.cols; col += 1) {
                const cell = this.boardModel.getCell(row, col);
                const savedState = session.cellStates[row]?.[col] ?? 'empty';
                if (cell.isPreset) {
                    this.boardModel.setCellState(row, col, 'flower');
                } else {
                    this.boardModel.setCellState(row, col, savedState === 'flower' || savedState === 'blocked' ? savedState : 'empty');
                }
            }
        }

        this.lives = Math.min(progress.maxLives, Math.max(0, session.lives));
        this.levelMistakes = Math.max(0, session.levelMistakes);
        this.sunshine = Math.max(0, session.sunshine);
        this.coordinatesEnabled = session.coordinatesEnabled;
        this.boardModel.showCoordinates = this.coordinatesEnabled;
        if (route.source === 'challenge' && this.challengeState) {
            const elapsedMs = Math.min(
                Math.max(0, session.challengeElapsedMs),
                Math.max(0, this.challengeState.summary.timeLimit * 1000),
            );
            this.challengeState.startedAt = Date.now() - elapsedMs;
            this.challengeState.usedLamp = session.challengeUsedLamp;
            this.challengeState.usedReveal = session.challengeUsedReveal;
        }
        return true;
    }

    private isActiveLevelSessionForRoute(
        session: NonNullable<ReturnType<typeof normalizeProgressionState>['activeLevelSession']>,
        route: ActiveLevelRoute,
        level: LevelDefinition,
    ): boolean {
        if (session.version !== ACTIVE_LEVEL_SESSION_VERSION || session.levelId !== level.levelId) {
            return false;
        }
        if (session.boardRows !== level.board.rows || session.boardCols !== level.board.cols) {
            return false;
        }
        if (session.route.source !== route.source || session.route.levelIndex !== route.levelIndex) {
            return false;
        }
        if (route.source === 'challenge') {
            return (
                session.route.challengeGroupId === route.challengeGroupId &&
                session.route.challengeLevelId === route.challengeLevelId &&
                session.route.challengeOrderIndex === route.challengeOrderIndex
            );
        }
        return route.source === 'main';
    }

    private saveActiveLevelSession(): void {
        if (!this.currentRoute || !this.currentLevel || !this.boardModel || this.currentRoute.source === 'tutorial') {
            return;
        }
        if (this.overlayState === 'win' || this.overlayState === 'challenge-win' || this.overlayState === 'fail' || this.formalWinPending) {
            return;
        }

        const cellStates = Array.from({ length: this.boardModel.rows }, (_, row) =>
            Array.from({ length: this.boardModel?.cols ?? 0 }, (_, col) => this.boardModel?.getCell(row, col).state ?? 'empty'),
        );
        const challengeElapsedMs = this.challengeState ? Math.max(0, Date.now() - this.challengeState.startedAt) : 0;
        patchProgressionState({
            currentPage: 'level',
            activeLevelSession: {
                version: ACTIVE_LEVEL_SESSION_VERSION,
                route: { ...this.currentRoute },
                levelId: this.currentLevel.levelId,
                boardRows: this.boardModel.rows,
                boardCols: this.boardModel.cols,
                cellStates,
                lives: this.lives,
                levelMistakes: this.levelMistakes,
                sunshine: this.sunshine,
                coordinatesEnabled: this.coordinatesEnabled,
                challengeElapsedMs,
                challengeUsedLamp: !!this.challengeState?.usedLamp,
                challengeUsedReveal: !!this.challengeState?.usedReveal,
                savedAt: Date.now(),
            },
        });
        this.lastActiveLevelSessionAutoSaveAt = Date.now();
    }

    private clearActiveLevelSession(): void {
        if (getProgressionState().activeLevelSession) {
            patchProgressionState({ activeLevelSession: null });
        }
    }

    private autoSaveActiveLevelSessionIfNeeded(): void {
        if (!this.currentRoute || this.currentRoute.source === 'tutorial' || !this.boardModel || this.overlayState !== 'none' || this.formalWinPending) {
            return;
        }
        const now = Date.now();
        if (now - this.lastActiveLevelSessionAutoSaveAt < ACTIVE_LEVEL_SESSION_AUTOSAVE_MS) {
            return;
        }
        this.saveActiveLevelSession();
    }

    private maybePrewarmGardenEntry(route: ActiveLevelRoute, progress: ReturnType<typeof normalizeProgressionState>): void {
        if (route.source !== 'main' || route.levelIndex < GARDEN_ENTRY_PREWARM_LEVEL_INDEX) {
            return;
        }
        void this.prewarmGardenEntryAssets(progress);
    }

    private trackLevelStart(): void {
        if (!this.currentRoute || !this.currentLevel) {
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        const route = this.currentRoute;
        const page = route.source === 'challenge' ? 'level_challenge' : route.source === 'tutorial' ? 'level_tutorial' : 'level_main';
        trackAnalyticsPageView(page, {
            route_source: route.source,
            level_id: this.currentLevel.levelId,
            level_index: route.levelIndex,
            tutorial_level_index: route.tutorialLevelIndex,
            challenge_group_id: route.challengeGroupId,
            challenge_level_id: route.challengeLevelId,
            challenge_order_index: route.challengeOrderIndex,
            board_rows: this.currentLevel.board.rows,
            board_cols: this.currentLevel.board.cols,
            stamina: progress.stamina,
            coins: progress.coins,
            sunshine: progress.totalSunshine,
        });
        trackAnalyticsEvent('level_attempt_start', {
            route_source: route.source,
            level_id: this.currentLevel.levelId,
            level_index: route.levelIndex,
            challenge_group_id: route.challengeGroupId,
            challenge_level_id: route.challengeLevelId,
            board_rows: this.currentLevel.board.rows,
            board_cols: this.currentLevel.board.cols,
        });
    }

    private trackLevelEnd(outcome: string, params: Record<string, string | number | boolean | null | undefined> = {}): void {
        if (!this.currentRoute || !this.currentLevel) {
            return;
        }
        trackAnalyticsEvent('level_attempt_end', {
            route_source: this.currentRoute.source,
            level_id: this.currentLevel.levelId,
            level_index: this.currentRoute.levelIndex,
            challenge_group_id: this.currentRoute.challengeGroupId,
            challenge_level_id: this.currentRoute.challengeLevelId,
            outcome,
            mistakes: this.levelMistakes,
            lives_left: this.lives,
            flowers_found: this.boardModel?.countFlowers() ?? 0,
            flowers_total: this.currentLevel.solution.flowers.length,
            ...params,
        });
    }

    private trackLevelSettlement(
        outcome: string,
        settlement: { coins: number; sunshine: number },
        progressBefore: ReturnType<typeof normalizeProgressionState>,
        progressAfter: ReturnType<typeof normalizeProgressionState>,
    ): void {
        if (!this.currentRoute || !this.currentLevel) {
            return;
        }
        trackAnalyticsEvent('level_settlement', {
            route_source: this.currentRoute.source,
            level_id: this.currentLevel.levelId,
            level_index: this.currentRoute.levelIndex,
            board_rows: this.currentLevel.board.rows,
            board_cols: this.currentLevel.board.cols,
            outcome,
            sunshine_reward: settlement.sunshine,
            coin_reward: settlement.coins,
            stamina_cost: this.currentRoute.source === 'main' ? MAIN_LEVEL_STAMINA_COST : 0,
            stamina_before: progressBefore.stamina,
            stamina_after: progressAfter.stamina,
            sunshine_before: progressBefore.totalSunshine,
            sunshine_after: progressAfter.totalSunshine,
            coins_before: progressBefore.coins,
            coins_after: progressAfter.coins,
            flowers_found: this.boardModel?.countFlowers() ?? this.currentLevel.solution.flowers.length,
            flowers_total: this.currentLevel.solution.flowers.length,
        });
    }

    private trackResourceBalanceSnapshot(
        progress: ReturnType<typeof normalizeProgressionState>,
        sourceScene: string,
        sourceAction: string,
        extra: Record<string, string | number | boolean | null | undefined> = {},
    ): void {
        trackAnalyticsEvent('resource_balance_snapshot', {
            source_scene: sourceScene,
            source_action: sourceAction,
            stamina: progress.stamina,
            max_stamina: progress.maxStamina,
            coins: progress.coins,
            sunshine: progress.totalSunshine,
            hint_stock: progress.hintStock,
            reveal_stock: progress.revealStock,
            level_index: progress.levelIndex,
            ...extra,
        });
    }

    private maybeOpenBoardTierMilestone(route: ActiveLevelRoute, progress: ReturnType<typeof normalizeProgressionState>): void {
        const sizeTier = this.currentLevel?.sizeTier;
        const stagePresentation = this.getBoardTierStagePresentation(sizeTier);
        if (route.source !== 'main' || !sizeTier || !stagePresentation) {
            return;
        }
        if (progress.boardTierIntroSeen[sizeTier]) {
            return;
        }

        patchProgressionState({
            boardTierIntroSeen: {
                ...progress.boardTierIntroSeen,
                [sizeTier]: true,
            },
        });
        this.overlayState = 'milestone';
    }

    private getBoardTierStagePresentation(sizeTier: BoardSizeTier | undefined): BoardTierStagePresentation | null {
        if (!sizeTier) {
            return null;
        }
        return BOARD_TIER_STAGE_PRESENTATIONS[sizeTier] ?? null;
    }

    private getBoardTierStageHeaderLabel(sizeTier: BoardSizeTier | undefined): string | null {
        return this.getBoardTierStagePresentation(sizeTier)?.headerLabel ?? null;
    }

    private handleInputTouchStart(event: EventTouch): void {
        if (this.shouldSkipDuplicateInput('start', event)) {
            return;
        }
        this.recordInputDebug('start', event);
        this.inputController.onTouchStart(event);
    }

    private handleInputTouchMove(event: EventTouch): void {
        if (this.shouldSkipDuplicateInput('move', event)) {
            return;
        }
        this.inputController.onTouchMove(event);
    }

    private handleInputTouchEnd(event: EventTouch): void {
        if (this.shouldSkipDuplicateInput('end', event)) {
            return;
        }
        this.recordInputDebug('end-before', event);
        this.inputController.onTouchEnd(event);
        this.recordInputDebug('end-after', event);
    }

    private handleInputTouchCancel(event?: EventTouch): void {
        if (event && this.shouldSkipDuplicateInput('cancel', event)) {
            return;
        }
        this.inputController.onTouchCancel();
    }

    private shouldSkipDuplicateInput(phase: string, event: EventTouch): boolean {
        const location = event.getUILocation();
        const now = Date.now();
        const last = this.lastInputDispatch;
        if (
            last &&
            last.phase === phase &&
            Math.abs(last.x - location.x) < 0.5 &&
            Math.abs(last.y - location.y) < 0.5 &&
            now - last.at < 20
        ) {
            return true;
        }

        this.lastInputDispatch = {
            phase,
            x: location.x,
            y: location.y,
            at: now,
        };
        return false;
    }

    private bindDebugHooks(): void {
        const debugGlobal = globalThis as LevelDebugGlobal;
        debugGlobal.render_game_to_text = this.renderGameToText;
        this.syncDebugState();
    }

    private unbindDebugHooks(): void {
        const debugGlobal = globalThis as LevelDebugGlobal;
        if (debugGlobal.render_game_to_text === this.renderGameToText) {
            debugGlobal.render_game_to_text = undefined;
        }
    }

    private recordInputDebug(phase: string, event: EventTouch): void {
        const location = event.getUILocation();
        const topLeftCandidates = this.getCanvasTopLeftTouchPoints(event);
        const homeNavCandidates = this.getCanvasTopLeftTouchPointCandidates(event);
        const homeNavHitRect = this.homeNavTarget ? this.expandHomeNavHitRect(this.homeNavTarget) : null;
        const topLeft = topLeftCandidates[0] ?? null;
        const cellHit = this.findCellAtTouch(event);
        this.lastInputDebug = {
            seq: ++this.inputDebugSequence,
            phase,
            ui: { x: Math.round(location.x), y: Math.round(location.y) },
            topLeft: topLeft ? { x: Math.round(topLeft.x), y: Math.round(topLeft.y) } : null,
            topLeftCandidates: topLeftCandidates.map((point) => ({
                x: Math.round(point.x),
                y: Math.round(point.y),
            })),
            homeNavCandidates: homeNavCandidates.map((point) => ({
                x: Math.round(point.x),
                y: Math.round(point.y),
            })),
            homeNavTarget: this.homeNavTarget,
            homeNavHitRect,
            homeNavHit: homeNavHitRect ? this.isTouchInsideAnyCanvasRectCandidate(event, homeNavHitRect) : false,
            skipHit: this.isTutorialSkipHit(event),
            primaryHit: this.isTutorialPrimaryButtonHit(event),
            cellHit,
            boardTouch: this.lastBoardTouchDebug,
        };
        this.inputHistoryDebug.push(this.lastInputDebug);
        if (this.inputHistoryDebug.length > 12) {
            this.inputHistoryDebug.splice(0, this.inputHistoryDebug.length - 12);
        }
        this.syncDebugState();
    }

    private syncDebugState(): void {
        const debugGlobal = globalThis as LevelDebugGlobal;
        debugGlobal.__huahuaLevelDebug = this.getDebugState();
    }

    private getDebugState(): Record<string, unknown> {
        const progress = normalizeProgressionState(getProgressionState());
        const mainlineChapter = resolveChapterForLevelIndex(progress.levelIndex);
        const levelIndexInChapter = getLevelIndexInChapter(progress.levelIndex);
        const bucketId = getMainLevelBucketId(progress.levelIndex);
        const phase = mainlineChapter ? findChapterPhaseAcceptance(mainlineChapter.id, levelIndexInChapter) : null;
        const telemetry = this.currentLevel ? getMainlineTelemetryRecord(this.currentLevel.levelId) : null;
        return {
            route: this.currentRoute,
            tutorialStep: this.tutorialFlow?.stepId ?? null,
            overlay: this.overlayState,
            formalWinPending: this.formalWinPending,
            tutorialWinPending: this.tutorialWinPending,
            message: this.message,
            curve: {
                routeId: getMainlineRouteId(mainlineChapter?.id ?? 'chapter-01'),
                bucketId,
                chapterId: mainlineChapter?.id ?? null,
                levelIndexInChapter,
                phaseId: phase?.phaseId ?? null,
                phaseBucketMix: phase?.bucketMix ?? [],
            },
            progression: {
                levelIndex: progress.levelIndex,
                currentPage: progress.currentPage,
                pendingGardenGuide: this.pendingGardenGuide,
                unlockedLevelCount: progress.unlockedLevelCount,
                coins: progress.coins,
                stamina: progress.stamina,
                maxStamina: progress.maxStamina,
                lives: this.lives,
                totalSunshine: progress.totalSunshine,
                lifetimeSunshine: progress.lifetimeSunshine,
                bottleSunshine: progress.totalSunshine + this.sunshine,
                hintStock: progress.hintStock,
                revealStock: progress.revealStock,
                starterRevealStockGranted: progress.starterRevealStockGranted,
                noPresetRevealGuideCompensationClaimed: progress.noPresetRevealGuideCompensationClaimed,
                activeLevelSession: progress.activeLevelSession
                    ? {
                          source: progress.activeLevelSession.route.source,
                          levelIndex: progress.activeLevelSession.route.levelIndex,
                          levelId: progress.activeLevelSession.levelId,
                          lives: progress.activeLevelSession.lives,
                          levelMistakes: progress.activeLevelSession.levelMistakes,
                          savedAt: progress.activeLevelSession.savedAt,
                      }
                    : null,
                restoredActiveLevelSession: this.restoredActiveLevelSession,
                levelMistakes: this.levelMistakes,
                dailyTaskSummary: buildDailyTaskSummary(progress),
                toolState: buildMainLevelToolState(progress, progress.levelIndex),
            },
            telemetry,
            challenge: this.challengeState
                ? {
                      elapsedMs: Math.max(0, Date.now() - this.challengeState.startedAt),
                      remainingSeconds: this.getChallengeRemainingSeconds(),
                      settlement: this.challengeSettlement,
                      summary: this.challengeState.summary,
                  }
                : null,
            touchTargets: this.getDebugTouchTargets(),
            overlayActions: this.overlayActions.map((action) => ({
                key: action.key,
                label: action.label,
                rect: action.rect,
                primary: action.primary,
            })),
            board: this.boardModel
                ? {
                      rows: this.boardModel.rows,
                      cols: this.boardModel.cols,
                      cells: Array.from({ length: this.boardModel.rows }, (_, row) =>
                          Array.from({ length: this.boardModel?.cols ?? 0 }, (_, col) => this.boardModel?.getCell(row, col).state ?? 'empty'),
                      ),
                  }
                : null,
            lastInput: this.lastInputDebug,
            inputHistory: this.inputHistoryDebug,
        };
    }

    private getDebugTouchTargets(): Record<string, unknown> | null {
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const boardLayout = this.getBoardLayout();
        if (!canvasTransform || !this.currentLevel) {
            return null;
        }

        const canvasWidth = canvasTransform.contentSize.width;
        const canvasHeight = canvasTransform.contentSize.height;
        const tutorialLayout =
            this.currentRoute?.source === 'tutorial'
                ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
                : null;
        const homeNavHitRect = this.homeNavTarget ? this.expandHomeNavHitRect(this.homeNavTarget) : null;

        let boardRect: { x: number; y: number; width: number; height: number } | null = null;
        let cells: Array<{ row: number; col: number; center: { x: number; y: number } }> = [];
        if (boardLayout && this.boardLayerTransform && this.boardModel) {
            const boardCenterWorld = this.boardLayerTransform.convertToWorldSpaceAR(new Vec3(0, 0, 0));
            const boardCenterCanvas = canvasTransform.convertToNodeSpaceAR(boardCenterWorld);
            const gridLeft = boardCenterCanvas.x + canvasWidth / 2 + boardLayout.startX;
            const gridTop = canvasHeight / 2 - boardCenterCanvas.y - boardLayout.startY;
            boardRect = {
                x: Math.round(gridLeft),
                y: Math.round(gridTop),
                width: Math.round(boardLayout.gridWidth),
                height: Math.round(boardLayout.gridHeight),
            };
            cells = Array.from({ length: this.boardModel.rows }, (_, row) =>
                Array.from({ length: this.boardModel?.cols ?? 0 }, (_, col) => ({
                    row,
                    col,
                    center: {
                        x: Math.round(gridLeft + col * (boardLayout.cellSize + boardLayout.gap) + boardLayout.cellSize / 2),
                        y: Math.round(gridTop + row * (boardLayout.cellSize + boardLayout.gap) + boardLayout.cellSize / 2),
                    },
                })),
            ).flat();
        }

        return {
            skip: tutorialLayout
                ? {
                      x: Math.round(tutorialLayout.skip.x),
                      y: Math.round(tutorialLayout.skip.y),
                      width: Math.round(tutorialLayout.skip.width),
                      height: Math.round(tutorialLayout.skip.height),
                  }
                : null,
            primary: tutorialLayout
                ? {
                      x: Math.round(tutorialLayout.primaryButton.x),
                      y: Math.round(tutorialLayout.primaryButton.y),
                      width: Math.round(tutorialLayout.primaryButton.width),
                      height: Math.round(tutorialLayout.primaryButton.height),
                  }
                : null,
            homeNav: this.homeNavTarget
                ? {
                      x: Math.round(this.homeNavTarget.x),
                      y: Math.round(this.homeNavTarget.y),
                      width: Math.round(this.homeNavTarget.width),
                      height: Math.round(this.homeNavTarget.height),
                  }
                : null,
            homeNavHitRect: this.homeNavTarget
                ? {
                      x: Math.round(homeNavHitRect?.x ?? 0),
                      y: Math.round(homeNavHitRect?.y ?? 0),
                      width: Math.round(homeNavHitRect?.width ?? 0),
                      height: Math.round(homeNavHitRect?.height ?? 0),
                  }
                : null,
            formalTools: this.formalToolActions.map((target) => ({
                key: target.key,
                rect: {
                    x: Math.round(target.rect.x),
                    y: Math.round(target.rect.y),
                    width: Math.round(target.rect.width),
                    height: Math.round(target.rect.height),
                },
                center: {
                    x: Math.round(target.rect.x + target.rect.width / 2),
                    y: Math.round(target.rect.y + target.rect.height / 2),
                },
                nodeActive: !!this.formalToolHitNodes[target.key]?.active,
            })),
            bottleShortcut: this.getFormalBottlePrimaryRect(),
            bottleShortcutMode: this.getFormalBottleShortcutMode(),
            boardRect,
            cells,
        };
    }

    private getCanvasTopLeftTouchPoint(event: EventTouch): { x: number; y: number } | null {
        return this.getCanvasTopLeftTouchPoints(event)[0] ?? null;
    }

    private getCanvasTopLeftTouchPoints(event: EventTouch): Array<{ x: number; y: number }> {
        return getCanvasTopLeftTouchPointsModel(this.canvasNode?.getComponent(UITransform) ?? null, event);
    }

    private getCanvasTopLeftTouchPointCandidates(event: EventTouch): Array<{ x: number; y: number }> {
        return getCanvasTopLeftTouchPointCandidates(this.canvasNode?.getComponent(UITransform) ?? null, event);
    }

    private isTouchInsideCanvasRect(event: EventTouch, rect: RectLayout): boolean {
        return isTouchInsideCanvasRectModel(this.canvasNode?.getComponent(UITransform) ?? null, event, rect);
    }

    private isTouchInsideAnyCanvasRectCandidate(event: EventTouch, rect: RectLayout): boolean {
        return isTouchInsideCanvasRectAnyCandidate(this.canvasNode?.getComponent(UITransform) ?? null, event, rect);
    }

    private expandRect(rect: RectLayout, paddingX: number, paddingY = paddingX): RectLayout {
        return {
            x: rect.x - paddingX,
            y: rect.y - paddingY,
            width: rect.width + paddingX * 2,
            height: rect.height + paddingY * 2,
        };
    }

    private expandHomeNavHitRect(rect: RectLayout): RectLayout {
        return {
            x: rect.x - HOME_NAV_HIT_PADDING_LEFT,
            y: rect.y - HOME_NAV_HIT_PADDING_Y,
            width: rect.width + HOME_NAV_HIT_PADDING_LEFT + HOME_NAV_HIT_PADDING_RIGHT,
            height: rect.height + HOME_NAV_HIT_PADDING_Y * 2,
        };
    }

    private stopEventBubble(event: EventTouch): void {
        const mutableEvent = event as EventTouch & {
            propagationImmediateStopped?: boolean;
            propagationStopped?: boolean;
        };
        mutableEvent.propagationStopped = true;
        mutableEvent.propagationImmediateStopped = true;
    }

    private isHomeNavHit(event: EventTouch): boolean {
        if (!this.homeNavTarget) {
            return false;
        }
        return this.isTouchInsideCanvasRect(event, this.expandHomeNavHitRect(this.homeNavTarget));
    }

    private handleHudTap(event: EventTouch): boolean {
        const toolNodeTarget = this.findFormalToolNodeHit(event);
        if (toolNodeTarget) {
            this.stopEventBubble(event);
            return this.handleFormalToolTap(toolNodeTarget.key, !!toolNodeTarget.disabled);
        }

        const toolTarget = this.findFormalToolHit(event);
        if (toolTarget) {
            return this.handleFormalToolTap(toolTarget.key, !!toolTarget.disabled);
        }

        if (
            this.homeNavTarget &&
            this.overlayState === 'none' &&
            !this.formalWinPending &&
            this.isHomeNavHit(event)
        ) {
            this.saveActiveLevelSession();
            patchProgressionState({
                currentPage: 'home',
            });
            openHomeScene();
            return true;
        }

        if (
            this.dailyTaskCardTarget &&
            this.overlayState === 'none' &&
            !this.formalWinPending &&
            this.isTouchInsideCanvasRect(event, this.dailyTaskCardTarget.rect)
        ) {
            this.openDailyTaskOverlay();
            return true;
        }

        const bottleRect = this.getFormalBottlePrimaryRect();
        if (!bottleRect || !this.isTouchInsideCanvasRect(event, bottleRect)) {
            return false;
        }

        const shortcutMode = this.getFormalBottleShortcutMode();
        if (shortcutMode === 'garden') {
            this.saveActiveLevelSession();
            patchProgressionState({
                currentPage: 'garden',
            });
            openHomeScene();
            return true;
        }

        if (shortcutMode === 'home') {
            this.saveActiveLevelSession();
            patchProgressionState({
                currentPage: this.currentRoute?.source === 'challenge' ? 'challenge' : 'home',
            });
            openHomeScene();
            return true;
        }

        return false;
    }

    private syncDailyTaskCardTarget(layout: FormalRuntimeLayout): void {
        const gap = 12 * layout.scale;
        const cardWidth = (layout.bottle.width - gap) / 2;
        this.dailyTaskCardTarget = {
            rect: {
                x: Math.round(layout.bottle.x + cardWidth + gap),
                y: Math.round(layout.bottle.y + 4 * layout.scale),
                width: Math.round(cardWidth),
                height: Math.round(62 * layout.scale),
            },
        };
    }

    private buildInitialLevelMessage(route: ActiveLevelRoute, progress: ReturnType<typeof normalizeProgressionState>): string {
        if (route.source === 'tutorial') {
            return '\u53cc\u51fb\u627e\u5230\u82b1\u82b1\uff0c\u70b9\u51fb\u6807\u8bb0 X\u3002';
        }
        if (route.source === 'challenge') {
            return '\u8ba1\u65f6\u8bd5\u70bc\uff1a\u53cc\u51fb\u627e\u82b1\uff0c\u5355\u51fb\u6807\u8bb0 X\u3002';
        }
        if (this.shouldGuideRevealTool(route, progress)) {
            return '\u8fd9\u4e00\u5173\u5f00\u5c40\u6ca1\u6709\u82b1\u82b1\uff0c\u5148\u70b9\u201c\u76f4\u663e\u201d\u627e\u5230\u7b2c\u4e00\u6735\u3002';
        }
        return '\u70b9\u51fb\u6807\u8bb0 X\uff0c\u53cc\u51fb\u786e\u8ba4\u82b1\u82b1\u3002';
    }

    private getFormalToolSpotlight(): 'reveal' | undefined {
        if (!this.currentRoute) {
            return undefined;
        }
        const progress = normalizeProgressionState(getProgressionState());
        return this.shouldGuideRevealTool(this.currentRoute, progress) ? 'reveal' : undefined;
    }

    private shouldGuideRevealTool(route: ActiveLevelRoute, progress: ReturnType<typeof normalizeProgressionState>): boolean {
        if (route.source !== 'main' || !this.currentLevel || !this.boardModel) {
            return false;
        }
        if (this.currentLevel.preset.flowers.length > 0 || this.boardModel.countFlowers() > 0) {
            return false;
        }
        const toolState = buildMainLevelToolState(progress, route.levelIndex);
        if (toolState.revealLocked || progress.revealStock <= 0) {
            return false;
        }
        return this.getNoPresetMainLevelOrdinal(route.levelIndex) <= NO_PRESET_REVEAL_GUIDE_ATTEMPT_LIMIT;
    }

    private getNoPresetMainLevelOrdinal(levelIndex: number): number {
        let count = 0;
        const lastIndex = Math.min(levelIndex, getMainLevelCount() - 1);
        for (let index = 0; index <= lastIndex; index += 1) {
            const level = getMainLevelDefinition(index);
            if (level.preset.flowers.length === 0) {
                count += 1;
            }
        }
        return count;
    }

    private syncFormalToolTargets(layout: FormalRuntimeLayout, progress = normalizeProgressionState(getProgressionState())): void {
        const utilitySize = 54 * layout.scale;
        const buttonWidth = Math.min(86 * layout.scale, (layout.tools.width - utilitySize * 2 - 42 * layout.scale) / 2);
        const gap = (layout.tools.width - utilitySize * 2 - buttonWidth * 2) / 3;
        const startX = layout.tools.x;
        const topY = layout.tools.y;
        const revealX = startX + utilitySize + gap;
        const hintX = revealX + buttonWidth + gap;
        const coordX = hintX + buttonWidth + gap;
        const utilityTop = topY + 8 * layout.scale;
        const revealLocked = !buildMainLevelToolState(progress, progress.levelIndex).revealLocked ? false : true;

        this.formalToolActions = [
            {
                key: 'clear',
                rect: this.expandFormalToolHitRect(
                    {
                    x: Math.round(startX),
                    y: Math.round(utilityTop),
                    width: Math.round(utilitySize),
                    height: Math.round(utilitySize + 32 * layout.scale),
                    },
                    layout,
                    true,
                ),
            },
            {
                key: 'reveal',
                rect: this.expandFormalToolHitRect(
                    {
                    x: Math.round(revealX),
                    y: Math.round(topY),
                    width: Math.round(buttonWidth),
                    height: Math.round(100 * layout.scale),
                    },
                    layout,
                    false,
                ),
                disabled: revealLocked || progress.revealStock <= 0,
            },
            {
                key: 'hint',
                rect: this.expandFormalToolHitRect(
                    {
                    x: Math.round(hintX),
                    y: Math.round(topY),
                    width: Math.round(buttonWidth),
                    height: Math.round(100 * layout.scale),
                    },
                    layout,
                    false,
                ),
                disabled: progress.hintStock <= 0,
            },
            {
                key: 'coordinate',
                rect: this.expandFormalToolHitRect(
                    {
                    x: Math.round(coordX),
                    y: Math.round(utilityTop),
                    width: Math.round(utilitySize),
                    height: Math.round(utilitySize + 32 * layout.scale),
                    },
                    layout,
                    true,
                ),
            },
        ];
        this.syncFormalToolHitNodes();
    }

    private expandFormalToolHitRect(rect: RectLayout, layout: FormalRuntimeLayout, utility: boolean): RectLayout {
        const paddingX = (utility ? 18 : 8) * layout.scale;
        const paddingY = (utility ? 6 : 4) * layout.scale;
        return {
            x: Math.round(rect.x - paddingX),
            y: Math.round(rect.y - paddingY),
            width: Math.round(rect.width + paddingX * 2),
            height: Math.round(rect.height + paddingY * 2),
        };
    }

    private syncFormalToolHitNodes(): void {
        if (!this.toolBarRoot || !this.canvasNode) {
            return;
        }

        const canvasTransform = this.canvasNode.getComponent(UITransform);
        if (!canvasTransform) {
            return;
        }

        const canvasWidth = canvasTransform.contentSize.width;
        const canvasHeight = canvasTransform.contentSize.height;
        this.formalToolActions.forEach((target) => {
            const node = this.ensureFormalToolHitNode(target.key);
            if (!node) {
                return;
            }
            node.active = true;
            node.layer = this.toolBarRoot!.layer;
            node.setPosition(
                target.rect.x + target.rect.width / 2 - canvasWidth / 2,
                canvasHeight / 2 - target.rect.y - target.rect.height / 2,
                0,
            );
            const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
            transform.setContentSize(target.rect.width, target.rect.height);
        });

        (Object.keys(this.formalToolHitNodes) as FormalToolActionKey[]).forEach((key) => {
            const stillActive = this.formalToolActions.some((target) => target.key === key);
            const node = this.formalToolHitNodes[key];
            if (node) {
                node.active = stillActive;
            }
        });
    }

    private setFormalToolHitNodesActive(active: boolean): void {
        (Object.keys(this.formalToolHitNodes) as FormalToolActionKey[]).forEach((key) => {
            const node = this.formalToolHitNodes[key];
            if (node) {
                node.active = active;
            }
        });
    }

    private ensureFormalToolHitNode(key: FormalToolActionKey): Node | null {
        if (!this.toolBarRoot) {
            return null;
        }
        const nodeName = `FormalToolHit-${key}`;
        let node = this.formalToolHitNodes[key] ?? this.toolBarRoot.getChildByName(nodeName) ?? null;
        if (!node) {
            node = new Node(nodeName);
            node.layer = this.toolBarRoot.layer;
            node.addComponent(UITransform);
            this.toolBarRoot.addChild(node);
            this.formalToolHitNodes[key] = node;
        }
        return node;
    }

    private findFormalToolNodeHit(event: EventTouch): FormalToolActionTarget | null {
        if (this.formalToolActions.length === 0) {
            return null;
        }

        const screenPoint = this.getHitTestScreenPoint(event);
        const windowId = (event as EventTouch & { windowId?: number }).windowId ?? 0;
        for (const target of this.formalToolActions) {
            const node = this.formalToolHitNodes[target.key];
            const transform = node?.getComponent(UITransform) as EngineHitTestTransform | null;
            if (node?.active && transform?.hitTest?.(screenPoint, windowId)) {
                return target;
            }
        }
        return null;
    }

    private findFormalToolHit(event: EventTouch): FormalToolActionTarget | null {
        if (this.formalToolActions.length === 0) {
            return null;
        }
        for (const target of this.formalToolActions) {
            if (this.isTouchInsideCanvasRect(event, target.rect)) {
                return target;
            }
        }
        return null;
    }

    private handleFormalToolTap(key: FormalToolActionKey, disabled: boolean): boolean {
        if (!this.boardModel || this.currentRoute?.source === 'tutorial' || this.overlayState !== 'none' || this.formalWinPending) {
            return false;
        }

        if (key === 'clear') {
            this.clearCurrentBoard();
            return true;
        }
        if (key === 'coordinate') {
            this.coordinatesEnabled = !this.coordinatesEnabled;
            this.boardModel.showCoordinates = this.coordinatesEnabled;
            this.message = this.coordinatesEnabled ? '\u5df2\u663e\u793a\u68cb\u76d8\u5750\u6807\u3002' : '\u5df2\u9690\u85cf\u68cb\u76d8\u5750\u6807\u3002';
            this.saveActiveLevelSession();
            this.refreshBoardAndHud();
            return true;
        }
        if (disabled) {
            if (key === 'reveal') {
                this.message = buildMainLevelToolState(normalizeProgressionState(getProgressionState()), getProgressionState().levelIndex).revealLocked
                    ? '\u76f4\u663e\u9053\u5177\u7b2c 4 \u5173\u89e3\u9501\u3002'
                    : '\u5f53\u524d\u6ca1\u6709\u53ef\u7528\u76f4\u663e\u6b21\u6570\u3002';
            } else if (key === 'hint') {
                this.message = '\u5f53\u524d\u6ca1\u6709\u53ef\u7528\u706f\u6ce1\u6b21\u6570\u3002';
            }
            this.refreshHud();
            return true;
        }
        if (key === 'hint') {
            this.useHintLamp();
            return true;
        }
        if (key === 'reveal') {
            this.useRevealFlower();
            return true;
        }
        return false;
    }

    private isTutorialSkipHit(event: EventTouch): boolean {
        if (this.currentRoute?.source !== 'tutorial') {
            return false;
        }

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        if (!canvasTransform) {
            return false;
        }

        const canvasWidth = canvasTransform.contentSize.width;
        const canvasHeight = canvasTransform.contentSize.height;
        const layout = this.currentLevel
            ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
            : null;
        return layout ? this.isTouchInsideAnyCanvasRectCandidate(event, layout.skip) : false;
    }

    private isTutorialPrimaryButtonHit(event: EventTouch): boolean {
        const step = this.getCurrentTutorialStepConfig();
        if (this.currentRoute?.source !== 'tutorial' || !step?.primaryLabel) {
            return false;
        }

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        if (!canvasTransform) {
            return false;
        }

        const canvasWidth = canvasTransform.contentSize.width;
        const canvasHeight = canvasTransform.contentSize.height;
        const layout = this.currentLevel
            ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
            : null;
        return layout ? this.isTouchInsideAnyCanvasRectCandidate(event, layout.primaryButton) : false;
    }

    private getFormalBottleHintText(): string {
        return '\u53bb\u82b1\u623f';
    }

    private getFormalBottleShortcutMode(): 'garden' | 'home' | null {
        if (this.currentRoute?.source !== 'main' && this.currentRoute?.source !== 'challenge') {
            return null;
        }
        return 'garden';
    }

    private getFormalBottlePrimaryRect(): RectLayout | null {
        if ((this.currentRoute?.source !== 'main' && this.currentRoute?.source !== 'challenge') || !this.currentLevel) {
            return null;
        }

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        if (!canvasTransform) {
            return null;
        }

        const layout = this.buildFormalRuntimeLayout(
            canvasTransform.contentSize.width,
            canvasTransform.contentSize.height,
            this.currentLevel.board.rows,
            this.currentLevel.board.cols,
        );
        const gap = 12 * layout.scale;
        const cardWidth = (layout.bottle.width - gap) / 2;
        return {
            x: Math.round(layout.bottle.x),
            y: Math.round(layout.bottle.y + 4 * layout.scale),
            width: Math.round(cardWidth),
            height: Math.round(62 * layout.scale),
        };
    }

    private toggleBlocked(row: number, col: number, forcedValue?: boolean, updateMessage = true): void {
        if (!this.boardModel) {
            return;
        }

        const cell = this.boardModel.getCell(row, col);
        if (cell.state === 'flower') {
            return;
        }

        const nextBlocked = typeof forcedValue === 'boolean' ? forcedValue : cell.state !== 'blocked';
        this.boardModel.setCellState(row, col, nextBlocked ? 'blocked' : 'empty');
        this.guideLayer?.setGuideConfig(null);
        if (updateMessage) {
            this.message = nextBlocked ? '\u5df2\u6807\u8bb0 X\u3002' : '\u5df2\u53d6\u6d88 X\u3002';
        }
        this.advanceTutorialFlow();
        this.saveActiveLevelSession();
        this.refreshBoardAndHud();
    }

    private placeFlower(row: number, col: number): void {
        if (!this.boardModel) {
            return;
        }

        const cell = this.boardModel.getCell(row, col);
        if (cell.isPreset || cell.state === 'flower') {
            return;
        }

        if (!cell.isSolution) {
            this.boardModel.setCellState(row, col, 'blocked');
            this.lives = Math.max(0, this.lives - 1);
            this.levelMistakes += 1;
            patchProgressionState({
                levelMistakes: this.levelMistakes,
            });
            this.playLifeLossFeedback(row, col);
            this.message = '\u8fd9\u91cc\u6ca1\u6709\u82b1\uff0c\u5df2\u6263 1 \u5fc3\u3002';
            if (this.lives === 0) {
                this.overlayState = 'fail';
                this.clearActiveLevelSession();
                this.trackLevelEnd('fail', { reason: 'life_empty' });
            } else {
                this.saveActiveLevelSession();
            }
            this.refreshBoardAndHud();
            return;
        }

        this.boardModel.setCellState(row, col, 'flower');
        this.guideLayer?.setGuideConfig(null);
        this.message = '\u627e\u5230\u4e00\u6735\u82b1\u3002';
        this.advanceTutorialFlow();
        this.saveActiveLevelSession();
        this.refreshBoardAndHud();
        this.boardView?.triggerFlowerBloom(row, col);

        if (this.currentRoute?.source === 'main' || this.currentRoute?.source === 'challenge') {
            this.playSunRelease(row, col);
        }

        this.checkWin();
    }

    private playLifeLossFeedback(row: number, col: number): void {
        const cellWorld = this.getCellCenterWorld(row, col);
        if (!cellWorld || !this.particleLayer) {
            return;
        }
        this.particleLayer.playLifeLoss(cellWorld);
    }

    private checkWin(): void {
        if (!this.boardModel || !BoardRules.isSolved(this.boardModel)) {
            return;
        }

        if (this.currentRoute?.source === 'tutorial') {
            this.scheduleTutorialWinSettlement();
            return;
        }

        this.scheduleFormalWinSettlement();
    }

    private scheduleTutorialWinSettlement(): void {
        if (this.tutorialWinPending || this.overlayState === 'tutorial-complete') {
            return;
        }

        this.tutorialWinPending = true;
        this.syncDebugState();
        this.tutorialWinTimer = setTimeout(() => {
            this.tutorialWinTimer = null;
            this.tutorialWinPending = false;
            if (this.currentRoute?.source !== 'tutorial' || !this.boardModel || !BoardRules.isSolved(this.boardModel)) {
                this.syncDebugState();
                return;
            }
            this.completeTutorialWin();
        }, TUTORIAL_WIN_SETTLEMENT_DELAY_MS);
    }

    private completeTutorialWin(): void {
        if (this.currentRoute?.source !== 'tutorial') {
            return;
        }

        if ((this.currentRoute.tutorialLevelIndex ?? 0) === 0) {
            patchProgressionState({
                currentPage: 'level',
                tutorialProgress: {
                    ...getProgressionState().tutorialProgress,
                    level2Seen: true,
                },
            });
            this.message = '\u6559\u7a0b 1 \u5b8c\u6210\uff0c\u8fdb\u5165\u6559\u7a0b 2\u3002';
            this.loadCurrentRoute();
            return;
        }

        this.overlayState = 'tutorial-complete';
        this.refreshHud();
        this.syncDebugState();
    }

    private scheduleFormalWinSettlement(): void {
        if (this.formalWinPending || this.overlayState === 'win' || this.overlayState === 'challenge-win') {
            return;
        }

        this.formalWinPending = true;
        this.syncDebugState();
        this.formalWinTimer = setTimeout(() => {
            this.formalWinTimer = null;
            this.formalWinPending = false;
            if ((this.currentRoute?.source !== 'main' && this.currentRoute?.source !== 'challenge') || !this.boardModel || !BoardRules.isSolved(this.boardModel)) {
                this.syncDebugState();
                return;
            }
            if (this.currentRoute?.source === 'challenge') {
                this.completeChallengeWin();
            } else {
                this.completeFormalWin();
            }
        }, FORMAL_WIN_SETTLEMENT_DELAY_MS);
    }

    private completeFormalWin(): void {
        if (this.overlayState === 'win' || !this.currentLevel) {
            return;
        }

        this.overlayState = 'win';

        const progress = normalizeProgressionState(getProgressionState());
        const settlement = buildMainLevelSettlement(progress, this.currentLevel, this.levelMistakes);
        const flowersTotal = this.currentLevel.solution.flowers.length;
        const chapter = resolveChapterForLevelIndex(progress.levelIndex);
        const levelIndexInChapter = getLevelIndexInChapter(progress.levelIndex);
        const chapterName = chapter?.name ?? '\u6668\u5149\u5c0f\u9662';
        this.formalSettlement = {
            coins: settlement.coins,
            sunshine: settlement.sunshine,
            flowersFound: this.boardModel?.countFlowers() ?? flowersTotal,
            flowersTotal,
            chapterProgress: `${chapterName} \u00b7 \u7b2c ${levelIndexInChapter} \u5173`,
        };
        const nextProgress = applyMainLevelSettlement(progress, this.currentLevel, this.levelMistakes);
        setProgressionState({
            ...nextProgress,
            activeLevelSession: null,
        });
        this.trackLevelSettlement('clear', settlement, progress, nextProgress);
        this.trackResourceBalanceSnapshot(nextProgress, 'level', 'level_settlement_clear', {
            level_id: this.currentLevel.levelId,
            route_source: this.currentRoute.source,
            sunshine_reward: settlement.sunshine,
            coin_reward: settlement.coins,
        });
        completeMainlineTelemetryAttempt('clear');
        this.trackLevelEnd('clear', {
            coins: settlement.coins,
            sunshine: settlement.sunshine,
            flowers_found: this.formalSettlement.flowersFound,
            flowers_total: this.formalSettlement.flowersTotal,
        });
        this.sunshine = 0;
        this.pendingGardenGuide = !!(chapter && shouldForceGardenGuide(nextProgress, chapter.id, levelIndexInChapter));

        this.refreshHud();
        this.syncDebugState();
    }

    private completeChallengeWin(): void {
        if (this.overlayState === 'challenge-win' || !this.currentRoute || !this.challengeState) {
            return;
        }

        const settlementResult = applyChallengeSettlement(
            getProgressionState(),
            this.currentRoute,
            Math.max(0, Date.now() - this.challengeState.startedAt),
            this.challengeState.usedLamp,
            this.challengeState.usedReveal,
        );
        if (!settlementResult) {
            return;
        }

        this.overlayState = 'challenge-win';
        this.challengeSettlement = settlementResult.settlement;
        setProgressionState({
            ...settlementResult.nextProgress,
            activeLevelSession: null,
        });
        this.trackLevelEnd('clear', {
            challenge_stars: settlementResult.settlement.stars,
            challenge_best_stars: settlementResult.settlement.bestStars,
            challenge_total_stars_after: settlementResult.settlement.totalStarsAfter,
            used_lamp: this.challengeState.usedLamp,
            used_reveal: this.challengeState.usedReveal,
        });
        this.refreshHud();
        this.syncDebugState();
    }

    private clearPendingFormalWin(): void {
        if (this.formalWinTimer) {
            clearTimeout(this.formalWinTimer);
            this.formalWinTimer = null;
        }
        this.formalWinPending = false;
    }

    private clearPendingTutorialWin(): void {
        if (this.tutorialWinTimer) {
            clearTimeout(this.tutorialWinTimer);
            this.tutorialWinTimer = null;
        }
        this.tutorialWinPending = false;
    }

    public handleOverlayTap(event?: EventTouch): void {
        const action = event ? this.findOverlayActionAtTouch(event) ?? this.getDefaultOverlayAction() : this.getDefaultOverlayAction();
        this.handleOverlayAction(action);
    }

    public handleOverlayAction(action?: OverlayActionKey | null): void {
        const targetAction = action ?? this.getDefaultOverlayAction();
        if (!targetAction) {
            return;
        }

        if (targetAction === 'tutorial-continue') {
            markTutorialCompleted();
            this.clearActiveLevelSession();
            this.loadCurrentRoute();
            return;
        }

        if (targetAction === 'milestone-continue') {
            this.overlayState = 'none';
            this.refreshHud();
            this.syncDebugState();
            return;
        }

        if (targetAction === 'formal-rewarded') {
            this.claimFormalRewardedCoins();
            return;
        }

        if (targetAction === 'formal-next') {
            this.advanceFromFormalWin();
            return;
        }

        if (targetAction === 'challenge-return') {
            trackAnalyticsEvent('level_return_click', {
                route_source: this.currentRoute?.source,
                level_id: this.currentLevel?.levelId,
                level_index: this.currentRoute?.levelIndex,
                target_page: 'challenge',
            });
            flushAnalyticsPageView({ reason: 'challenge_return' });
            this.clearActiveLevelSession();
            patchProgressionState({
                currentPage: 'challenge',
            });
            openHomeScene();
            return;
        }

        if (targetAction === 'daily-task-claim') {
            this.claimDailyTaskOverlayRewards();
            return;
        }

        if (targetAction === 'daily-task-close') {
            this.closeDailyTaskOverlay();
            return;
        }

        if (targetAction === 'fail-revive') {
            this.reviveFromFailOverlay();
            return;
        }

        if (targetAction === 'fail-retry' && this.currentRoute?.source === 'main') {
            completeMainlineTelemetryAttempt('retry');
        }
        if (targetAction === 'fail-retry') {
            trackAnalyticsEvent('level_retry_click', {
                route_source: this.currentRoute?.source,
                level_id: this.currentLevel?.levelId,
                level_index: this.currentRoute?.levelIndex,
                reason: 'fail_overlay',
                mistakes: this.levelMistakes,
            });
        }
        if (targetAction === 'fail-retry') {
            this.clearActiveLevelSession();
        }
        this.loadCurrentRoute();
    }

    private getDefaultOverlayAction(): OverlayActionKey | null {
        if (this.overlayState === 'tutorial-complete') {
            return 'tutorial-continue';
        }
        if (this.overlayState === 'milestone') {
            return 'milestone-continue';
        }
        if (this.overlayState === 'win') {
            return 'formal-next';
        }
        if (this.overlayState === 'challenge-win') {
            return 'challenge-return';
        }
        if (this.overlayState === 'daily-task') {
            return 'daily-task-close';
        }
        if (this.overlayState === 'fail') {
            return 'fail-retry';
        }
        return null;
    }

    private findOverlayActionAtTouch(event: EventTouch): OverlayActionKey | null {
        const touchPoint = this.getCanvasTopLeftTouchPoint(event);
        if (!touchPoint) {
            return null;
        }
        const action = this.overlayActions.find(
            (entry) =>
                touchPoint.x >= entry.rect.x &&
                touchPoint.x <= entry.rect.x + entry.rect.width &&
                touchPoint.y >= entry.rect.y &&
                touchPoint.y <= entry.rect.y + entry.rect.height,
        );
        return action?.key ?? null;
    }

    private advanceFromFormalWin(): void {
        if (this.overlayState !== 'win') {
            return;
        }

        if (this.pendingGardenGuide) {
            flushAnalyticsPageView({ reason: 'garden_guide' });
            patchProgressionState({
                currentPage: 'garden',
                gardenGuideLevel5Shown: true,
                gardenSunBottleGuidePending: true,
            });
            this.pendingGardenGuide = false;
            void this.prewarmGardenEntryAssets(normalizeProgressionState(getProgressionState()));
            openHomeScene();
            return;
        }

        const progress = getProgressionState();
        const normalized = normalizeProgressionState(progress);
        const nextLevelIndex = progress.levelIndex + 1 >= getMainLevelCount() ? 0 : progress.levelIndex + 1;
        const nextUnlockedLevelCount = Math.max(progress.unlockedLevelCount, Math.min(getMainLevelCount(), progress.levelIndex + 2));
        if (normalized.stamina < MAIN_LEVEL_STAMINA_COST) {
            trackAnalyticsEvent('level_next_blocked', {
                reason: 'stamina_insufficient',
                level_index: progress.levelIndex,
                next_level_index: nextLevelIndex,
                stamina: normalized.stamina,
                stamina_cost: MAIN_LEVEL_STAMINA_COST,
            });
            setPendingStaminaRecoverIntent({
                source: 'next-level',
                resumeLevelIndex: nextLevelIndex,
                autoOpen: true,
            });
            patchProgressionState({
                currentPage: 'home',
                levelIndex: nextLevelIndex,
                unlockedLevelCount: nextUnlockedLevelCount,
            });
            flushAnalyticsPageView({ reason: 'stamina_recover' });
            openHomeScene();
            return;
        }

        const spentProgress = applyStaminaSpend(
            {
                ...normalized,
                currentPage: 'level',
                levelIndex: nextLevelIndex,
                unlockedLevelCount: nextUnlockedLevelCount,
                activeLevelSession: null,
            },
            MAIN_LEVEL_STAMINA_COST,
        );
        setProgressionState({
            ...spentProgress,
            currentPage: 'level',
            levelIndex: nextLevelIndex,
            unlockedLevelCount: nextUnlockedLevelCount,
            activeLevelSession: null,
        });
        trackAnalyticsEvent('level_next_start', {
            previous_level_index: progress.levelIndex,
            next_level_index: nextLevelIndex,
            stamina_after: Math.max(0, normalized.stamina - MAIN_LEVEL_STAMINA_COST),
        });
        this.loadCurrentRoute();
    }

    private async prewarmGardenEntryAssets(progress = normalizeProgressionState(getProgressionState())): Promise<void> {
        if (this.gardenEntryPrewarmPromise) {
            return this.gardenEntryPrewarmPromise;
        }
        this.gardenEntryPrewarmPromise = this.prewarmGardenEntryAssetsInternal(progress).finally(() => {
            this.gardenEntryPrewarmPromise = null;
        });
        return this.gardenEntryPrewarmPromise;
    }

    private async prewarmGardenEntryAssetsInternal(progress: ReturnType<typeof normalizeProgressionState>): Promise<void> {
        const gardenPage = buildGardenPageSummary(progress);
        const assetPaths = new Set<string>();

        const previewCardPath = getThemeCardAssetPath(
            gardenPage.displayThemeCardId ?? gardenPage.currentLightingThemeCardId ?? gardenPage.themeCardId,
        );
        if (previewCardPath) {
            assetPaths.add(previewCardPath);
        } else {
            const themeBundle = getGardenThemeAssetBundle(gardenPage.themeId);
            const heroPath = themeBundle?.artResources.houseComplete ?? themeBundle?.artResources.portraitComplete ?? null;
            if (typeof heroPath === 'string' && heroPath.trim()) {
                assetPaths.add(heroPath.trim());
            }
        }

        if (assetPaths.size <= 0) {
            return;
        }

        const bundle = await this.loadGardenAssetBundle();
        if (!bundle) {
            return;
        }

        const loadTasks = Array.from(assetPaths).map((path) => this.loadGardenSpriteFrame(bundle, path));
        await Promise.allSettled(loadTasks);
    }

    private loadGardenAssetBundle(): Promise<GardenAssetBundleLike | null> {
        return new Promise((resolve) => {
            assetManager.loadBundle(GARDEN_ASSET_BUNDLE_NAME, (error, bundle) => {
                if (error || !bundle) {
                    resolve(null);
                    return;
                }
                resolve(bundle as GardenAssetBundleLike);
            });
        });
    }

    private loadGardenSpriteFrame(bundle: GardenAssetBundleLike, assetPath: string): Promise<void> {
        const normalizedPath = assetPath.trim();
        if (!normalizedPath.startsWith('garden/')) {
            return Promise.resolve();
        }
        const bundlePath = normalizedPath.slice('garden/'.length);
        return new Promise((resolve) => {
            bundle.load(`${bundlePath}/spriteFrame`, SpriteFrame, () => resolve());
        });
    }

    private claimFormalRewardedCoins(): void {
        if (this.overlayState !== 'win' || !this.currentLevel) {
            return;
        }
        void this.claimFormalRewardedCoinsAsync();
    }

    private reviveFromFailOverlay(): void {
        if (this.overlayState !== 'fail' || this.currentRoute?.source === 'challenge') {
            return;
        }
        void this.reviveFromFailOverlayAsync();
    }

    private async claimFormalRewardedCoinsAsync(): Promise<void> {
        const rewardResult = await runRewardedPlacement('win-rewarded-coins');
        trackPlatformEvent('formal_rewarded_claim', { source: rewardResult.source, success: rewardResult.success ? 1 : 0 });
        trackAnalyticsEvent('ad_reward_result', {
            placement_id: 'win-rewarded-coins',
            source: rewardResult.source,
            success: rewardResult.success,
            level_id: this.currentLevel?.levelId,
            level_index: this.currentRoute?.levelIndex,
        });
        if (rewardResult.success && this.currentLevel) {
            const extraCoin = Math.max(0, this.currentLevel.coinReward ?? 0) * Math.max(0, getRewardedCoinMultiplier() - 1);
            if (extraCoin > 0) {
                const latest = normalizeProgressionState(getProgressionState());
                const nextProgress = {
                    ...latest,
                    coins: latest.coins + extraCoin,
                };
                setProgressionState(nextProgress);
                this.trackResourceBalanceSnapshot(nextProgress, 'level', 'win_rewarded_coins_claim', {
                    reward_coins: extraCoin,
                    level_id: this.currentLevel.levelId,
                });
            }
        }
        this.message = rewardResult.message;
        this.advanceFromFormalWin();
    }

    private async reviveFromFailOverlayAsync(): Promise<void> {
        const rewardResult = await runRewardedPlacement('fail-revive-life');
        trackPlatformEvent('fail_revive_claim', { source: rewardResult.source, success: rewardResult.success ? 1 : 0 });
        trackAnalyticsEvent('ad_reward_result', {
            placement_id: 'fail-revive-life',
            source: rewardResult.source,
            success: rewardResult.success,
            level_id: this.currentLevel?.levelId,
            level_index: this.currentRoute?.levelIndex,
            mistakes: this.levelMistakes,
        });
        if (!rewardResult.success) {
            this.message = rewardResult.message;
            this.refreshHud();
            this.syncDebugState();
            return;
        }

        const maxLives = normalizeProgressionState(getProgressionState()).maxLives;
        this.lives = Math.min(maxLives, this.lives + getRewardedReviveLife());
        this.overlayState = 'none';
        this.message = rewardResult.message;
        this.saveActiveLevelSession();
        this.refreshHud();
        this.syncDebugState();
    }

    private openDailyTaskOverlay(): void {
        if (this.currentRoute?.source !== 'main' || this.overlayState !== 'none' || this.formalWinPending) {
            return;
        }
        this.overlayState = 'daily-task';
        this.refreshHud();
        this.syncDebugState();
    }

    private closeDailyTaskOverlay(): void {
        if (this.overlayState !== 'daily-task') {
            return;
        }
        this.overlayState = 'none';
        this.refreshHud();
        this.syncDebugState();
    }

    private claimDailyTaskOverlayRewards(): void {
        if (this.overlayState !== 'daily-task') {
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        const reward = getClaimableDailyReward(progress);
        if (reward.count <= 0) {
            this.message = '今日任务还没有可领取奖励。';
            this.overlayState = 'none';
            this.refreshHud();
            this.syncDebugState();
            return;
        }
        const next = claimDailyTaskRewards(progress);
        setProgressionState(next);
        this.trackResourceBalanceSnapshot(next, 'level', 'daily_task_claim', {
            reward_sunshine: reward.rewardSun,
            reward_coins: reward.rewardCoin,
            reward_stamina: reward.rewardStamina,
            reward_hint: reward.rewardHint,
            reward_reveal: reward.rewardReveal,
        });
        this.message =
            `领取今日奖励：阳光 +${reward.rewardSun}` +
            (reward.rewardCoin ? `，金币 +${reward.rewardCoin}` : '') +
            (reward.rewardStamina ? `，体力 +${reward.rewardStamina}` : '') +
            (reward.rewardHint ? `，灯泡 +${reward.rewardHint}` : '') +
            (reward.rewardReveal ? `，直显 +${reward.rewardReveal}` : '');
        this.overlayState = 'none';
        this.refreshHud();
        this.syncDebugState();
    }

    private playInitialSunReleases(): void {
        if (!this.currentLevel) {
            return;
        }

        this.currentLevel.preset.flowers.forEach((flower, index) => {
            this.playSunRelease(flower.row, flower.col, index * 130);
        });
    }

    private clearCurrentBoard(): void {
        if (!this.boardModel) {
            return;
        }

        let clearedCount = 0;
        this.boardModel.forEachCell((cell) => {
            if (cell.state === 'blocked') {
                this.boardModel?.setCellState(cell.row, cell.col, 'empty');
                clearedCount += 1;
            }
        });

        this.message = clearedCount > 0 ? `\u5df2\u6e05\u7a7a ${clearedCount} \u4e2a X \u6807\u8bb0\u3002` : '\u5f53\u524d\u6ca1\u6709 X \u6807\u8bb0\u53ef\u6e05\u7a7a\u3002';
        this.guideLayer?.setGuideConfig(null);
        this.saveActiveLevelSession();
        this.refreshBoardAndHud();
    }

    private useHintLamp(): void {
        if (!this.boardModel || !this.currentLevel) {
            return;
        }

        const progress = normalizeProgressionState(getProgressionState());
        if (progress.hintStock <= 0) {
            this.message = '\u5f53\u524d\u6ca1\u6709\u53ef\u7528\u706f\u6ce1\u6b21\u6570\u3002';
            this.refreshHud();
            return;
        }
        if (this.boardModel.countFlowers() <= 0) {
            this.showLevelToast('\u68cb\u76d8\u4e0a\u8fd8\u6ca1\u6709\u82b1\u82b1\uff0c\u706f\u6ce1\u6682\u65f6\u65e0\u6cd5\u6392\u9664\u683c\u5b50\u3002');
            return;
        }

        const uniqueTargets = new Map<string, { row: number; col: number }>();
        for (const flower of this.currentLevel.solution.flowers) {
            const solutionCell = this.boardModel.getCell(flower.row, flower.col);
            if (solutionCell.state !== 'flower') {
                continue;
            }

            for (let col = 0; col < this.boardModel.cols; col += 1) {
                if (col === flower.col) {
                    continue;
                }
                const cell = this.boardModel.getCell(flower.row, col);
                if (cell.state !== 'flower') {
                    uniqueTargets.set(`${flower.row},${col}`, { row: flower.row, col });
                }
            }

            for (let row = 0; row < this.boardModel.rows; row += 1) {
                if (row === flower.row) {
                    continue;
                }
                const cell = this.boardModel.getCell(row, flower.col);
                if (cell.state !== 'flower') {
                    uniqueTargets.set(`${row},${flower.col}`, { row, col: flower.col });
                }
            }
        }

        const targets = Array.from(uniqueTargets.values());
        if (targets.length === 0) {
            this.message = '\u5f53\u524d\u6ca1\u6709\u53ef\u7ee7\u7eed\u6392\u9664\u7684\u683c\u5b50\u3002';
            this.refreshHud();
            return;
        }

        patchProgressionState({
            hintStock: Math.max(0, progress.hintStock - 1),
        });
        markMainlineTelemetryHintUsed();
        trackAnalyticsEvent('level_tool_use', {
            tool: 'hint',
            route_source: this.currentRoute?.source,
            level_id: this.currentLevel.levelId,
            level_index: this.currentRoute?.levelIndex,
            remaining_stock: Math.max(0, progress.hintStock - 1),
            target_count: targets.length,
        });
        if (this.challengeState) {
            this.challengeState.usedLamp = true;
        }
        this.saveActiveLevelSession();
        this.guideLayer?.setGuideConfig({
            focusCells: targets,
            pulseCells: targets,
        });
        this.message = `\u706f\u6ce1\u63d0\u793a\uff1a\u5df2\u6807\u51fa ${targets.length} \u4e2a\u53ef\u7ee7\u7eed\u6309\u884c\u5217\u89c4\u5219\u6392\u9664\u7684\u683c\u5b50\u3002`;
        this.refreshHud();
    }

    private useRevealFlower(): void {
        if (!this.boardModel || !this.currentLevel) {
            return;
        }

        const progress = normalizeProgressionState(getProgressionState());
        const toolState = buildMainLevelToolState(progress, progress.levelIndex);
        if (toolState.revealLocked) {
            this.message = '\u76f4\u663e\u9053\u5177\u7b2c 4 \u5173\u89e3\u9501\u3002';
            this.refreshHud();
            return;
        }
        if (progress.revealStock <= 0) {
            this.message = '\u5f53\u524d\u6ca1\u6709\u53ef\u7528\u76f4\u663e\u6b21\u6570\u3002';
            this.refreshHud();
            return;
        }

        const target = this.currentLevel.solution.flowers.find((flower) => this.boardModel?.getCell(flower.row, flower.col).state !== 'flower') ?? null;
        if (!target) {
            this.message = '\u5f53\u524d\u6ca1\u6709\u53ef\u76f4\u663e\u7684\u82b1\u4f4d\u3002';
            this.refreshHud();
            return;
        }

        const shouldGrantGuideCompensation =
            this.currentRoute?.source === 'main' &&
            this.shouldGuideRevealTool(this.currentRoute, progress) &&
            this.getNoPresetMainLevelOrdinal(this.currentRoute.levelIndex) === NO_PRESET_REVEAL_GUIDE_ATTEMPT_LIMIT &&
            !progress.noPresetRevealGuideCompensationClaimed;
        const revealGuideCompensation = shouldGrantGuideCompensation ? NO_PRESET_REVEAL_GUIDE_COMPENSATION : 0;
        const nextRevealStock = Math.max(0, progress.revealStock - 1) + revealGuideCompensation;

        patchProgressionState({
            revealStock: nextRevealStock,
            noPresetRevealGuideCompensationClaimed: shouldGrantGuideCompensation
                ? true
                : progress.noPresetRevealGuideCompensationClaimed,
        });
        markMainlineTelemetryRevealUsed();
        trackAnalyticsEvent('level_tool_use', {
            tool: 'reveal',
            route_source: this.currentRoute?.source,
            level_id: this.currentLevel.levelId,
            level_index: this.currentRoute?.levelIndex,
            remaining_stock: nextRevealStock,
            guide_compensation_reveal: revealGuideCompensation,
        });
        if (revealGuideCompensation > 0) {
            this.trackResourceBalanceSnapshot(
                normalizeProgressionState(getProgressionState()),
                'level',
                'no_preset_reveal_guide_compensation',
                {
                    level_id: this.currentLevel.levelId,
                    level_index: this.currentRoute?.levelIndex,
                    reward_reveal: revealGuideCompensation,
                    reveal_stock_before: progress.revealStock,
                    reveal_stock_after: nextRevealStock,
                },
            );
        }
        if (this.challengeState) {
            this.challengeState.usedReveal = true;
        }

        this.boardModel.setCellState(target.row, target.col, 'flower');
        this.saveActiveLevelSession();
        this.boardView?.triggerFlowerBloom(target.row, target.col);
        this.guideLayer?.setGuideConfig({
            focusCells: [{ row: target.row, col: target.col }],
            pulseCells: [{ row: target.row, col: target.col }],
        });
        if (this.currentRoute?.source === 'main' || this.currentRoute?.source === 'challenge') {
            this.playSunRelease(target.row, target.col);
        }
        this.message = revealGuideCompensation > 0
            ? `\u5df2\u4f7f\u7528\u76f4\u663e\u9053\u5177\uff0c\u76f4\u63a5\u63ed\u793a\u4e86\u4e00\u6735\u82b1\u3002\u5f15\u5bfc\u8865\u7ed9\uff1a\u76f4\u663e +${revealGuideCompensation}\u3002`
            : '\u5df2\u4f7f\u7528\u76f4\u663e\u9053\u5177\uff0c\u76f4\u63a5\u63ed\u793a\u4e86\u4e00\u6735\u82b1\u3002';
        this.refreshBoardAndHud();
        this.checkWin();
    }

    private playSunRelease(row: number, col: number, delayMs = 0): void {
        const startWorld = this.getCellCenterWorld(row, col);
        const endWorld = this.getBottleTargetWorld();
        if (!startWorld || !endWorld || !this.particleLayer) {
            this.sunshine += 1;
            this.saveActiveLevelSession();
            this.refreshHud();
            return;
        }

        this.particleLayer.playSunFlight(startWorld, endWorld, () => {
            this.sunshine += 1;
            this.saveActiveLevelSession();
            this.refreshHud();
        }, delayMs);
    }

    private getCellCenterWorld(row: number, col: number): Vec3 | null {
        const layout = this.getBoardLayout();
        if (!layout || !this.boardLayerTransform) {
            return null;
        }

        const localX = layout.startX + col * (layout.cellSize + layout.gap) + layout.cellSize / 2;
        const localY = layout.startY - row * (layout.cellSize + layout.gap) - layout.cellSize / 2;
        return this.boardLayerTransform.convertToWorldSpaceAR(new Vec3(localX, localY, 0));
    }

    private getBottleTargetWorld(): Vec3 | null {
        if ((this.currentRoute?.source === 'main' || this.currentRoute?.source === 'challenge') && this.currentLevel && this.canvasNode) {
            const canvasTransform = this.canvasNode.getComponent(UITransform);
            if (!canvasTransform) {
                return null;
            }

            const canvasWidth = canvasTransform.contentSize.width;
            const canvasHeight = canvasTransform.contentSize.height;
            const layout = this.buildFormalRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols);
            const cardX = layout.bottle.x;
            const cardY = layout.bottle.y + 4 * layout.scale;
            const bottleX = cardX + 14 * layout.scale;
            const bottleY = cardY + 7 * layout.scale;
            const bottleWidth = 36 * layout.scale;
            const bottleHeight = 46 * layout.scale;
            const bottleSunRadius = Math.max(3.5 * layout.scale, Math.min(5.2 * layout.scale, bottleWidth * 0.105));
            const targetScreenX = bottleX + bottleWidth / 2;
            const targetScreenY = bottleY + bottleHeight - bottleSunRadius * 1.4;
            return canvasTransform.convertToWorldSpaceAR(
                new Vec3(targetScreenX - canvasWidth / 2, canvasHeight / 2 - targetScreenY, 0),
            );
        }

        const bottleNode = this.bottleLabel?.node;
        const bottleTransform = bottleNode?.getComponent(UITransform);
        if (!bottleTransform) {
            return null;
        }
        return bottleTransform.convertToWorldSpaceAR(new Vec3(0, 0, 0));
    }

    private findCellAtTouch(event: EventTouch): BoardHitCell | null {
        if (!this.boardModel || !this.boardLayerTransform) {
            return null;
        }

        const layout = this.getBoardLayout();
        if (!layout) {
            return null;
        }

        const localHit = this.findCellAtBoardLocalTouch(event, layout);
        if (localHit) {
            return localHit;
        }

        return null;
    }

    private findCellAtBoardLocalTouch(event: EventTouch, layout: BoardLayoutMetrics): BoardHitCell | null {
        if (!this.boardModel || !this.boardHitRoot) {
            this.lastBoardTouchDebug = null;
            return null;
        }

        this.refreshBoardHitAreas(layout);
        const screenPoint = this.getHitTestScreenPoint(event);
        const uiLocation = event.getUILocation();
        const candidate = this.findCellByHitArea(screenPoint, event);
        this.lastBoardTouchDebug = {
            mode: 'cocos-ui-hit-area',
            screen: { x: Math.round(screenPoint.x), y: Math.round(screenPoint.y) },
            ui: { x: Math.round(uiLocation.x), y: Math.round(uiLocation.y) },
            layout: {
                cellSize: Math.round(layout.cellSize),
                gap: Math.round(layout.gap),
                startX: Math.round(layout.startX),
                startY: Math.round(layout.startY),
                gridWidth: Math.round(layout.gridWidth),
                gridHeight: Math.round(layout.gridHeight),
            },
            hit: candidate?.hit ?? null,
            hitNode: candidate?.nodeName ?? null,
        };
        return candidate?.hit ?? null;
    }

    private getHitTestScreenPoint(event: EventTouch): { x: number; y: number } {
        const touch = (event as EventTouch & { touch?: { getLocation?: () => { x: number; y: number } } }).touch ?? null;
        return touch?.getLocation?.() ?? event.getUILocation();
    }

    private refreshBoardHitAreas(layout = this.getBoardLayout()): void {
        if (!this.boardModel || !this.boardHitRoot || !layout) {
            return;
        }

        this.boardHitRoot.layer = this.boardRoot?.layer ?? this.boardHitRoot.layer;
        const rootTransform = this.boardHitRoot.getComponent(UITransform) ?? this.boardHitRoot.addComponent(UITransform);
        const boardSize = this.boardLayerTransform?.contentSize;
        if (boardSize) {
            rootTransform.setContentSize(boardSize.width, boardSize.height);
        }

        const requiredCount = this.boardModel.rows * this.boardModel.cols;
        while (this.boardHitRoot.children.length < requiredCount) {
            const node = new Node(`CellHit-${this.boardHitRoot.children.length}`);
            node.layer = this.boardHitRoot.layer;
            node.addComponent(UITransform);
            this.boardHitRoot.addChild(node);
        }

        this.boardHitRoot.children.forEach((node, index) => {
            if (index >= requiredCount) {
                node.active = false;
                return;
            }

            const row = Math.floor(index / this.boardModel!.cols);
            const col = index % this.boardModel!.cols;
            const x = layout.startX + col * (layout.cellSize + layout.gap) + layout.cellSize / 2;
            const y = layout.startY - row * (layout.cellSize + layout.gap) - layout.cellSize / 2;
            node.name = `CellHit-${row}-${col}`;
            node.layer = this.boardHitRoot!.layer;
            node.active = true;
            node.setPosition(x, y, 0);
            const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
            const hitSize = Math.max(12, layout.cellSize - Math.max(4, layout.gap * 0.45));
            transform.setContentSize(hitSize, hitSize);
        });
    }

    private findCellByHitArea(
        screenPoint: { x: number; y: number },
        event: EventTouch,
    ): { hit: BoardHitCell; nodeName: string } | null {
        if (!this.boardModel || !this.boardHitRoot) {
            return null;
        }

        const windowId = (event as EventTouch & { windowId?: number }).windowId ?? 0;
        for (let row = 0; row < this.boardModel.rows; row += 1) {
            for (let col = 0; col < this.boardModel.cols; col += 1) {
                const node = this.boardHitRoot.getChildByName(`CellHit-${row}-${col}`);
                const transform = node?.getComponent(UITransform) as EngineHitTestTransform | null;
                if (node?.active && transform?.hitTest?.(screenPoint, windowId)) {
                    return { hit: { row, col }, nodeName: node.name };
                }
            }
        }

        return null;
    }

    private getCurrentTutorialStepConfig(): TutorialStepConfig | null {
        return getTutorialStepConfig(this.tutorialFlow);
    }

    private isTutorialCellAllowed(row: number, col: number): boolean {
        const step = this.getCurrentTutorialStepConfig();
        return isPointInTargets(row, col, step?.allowedCells);
    }

    private acknowledgeTutorialStep(): void {
        if (!this.tutorialFlow) {
            return;
        }

        if (this.tutorialFlow.levelIndex === 0) {
            if (this.tutorialFlow.stepId === 'same-color-tip') {
                this.tutorialFlow = setTutorialStep(this.tutorialFlow, 'block-adjacent');
            } else if (this.tutorialFlow.stepId === 'free-solve-tip') {
                this.tutorialFlow = setTutorialStep(this.tutorialFlow, 'free-play');
            }
        } else if (this.tutorialFlow.levelIndex === 1) {
            patchProgressionState({
                tutorialProgress: {
                    ...getProgressionState().tutorialProgress,
                    level2Seen: true,
                },
            });
            this.tutorialFlow = setTutorialStep(this.tutorialFlow, 'free-play');
        }

        this.refreshBoardAndHud();
    }

    private advanceTutorialFlow(): void {
        if (!this.tutorialFlow || !this.boardModel) {
            return;
        }

        const previousStepId = this.tutorialFlow.stepId;
        this.tutorialFlow = advanceTutorialFlowIfNeeded(this.tutorialFlow, this.boardModel);

        if (previousStepId !== this.tutorialFlow?.stepId && this.tutorialFlow?.stepId === 'line-after-swipe') {
            patchProgressionState({
                tutorialProgress: {
                    ...getProgressionState().tutorialProgress,
                    level2Seen: true,
                },
            });
        }
    }

    private getBoardLayout(): BoardLayoutMetrics | null {
        if (!this.boardModel || !this.boardLayerTransform) {
            return null;
        }

        return measureBoardLayout(this.boardLayerTransform, this.boardModel.rows, this.boardModel.cols);
    }

    private refreshBoardAndHud(): void {
        this.refreshTutorialGuide();
        this.refreshBoardHitAreas();
        this.boardView?.refresh();
        this.refreshHud();
        this.syncDebugState();
    }

    private refreshTutorialGuide(): void {
        if (this.currentRoute?.source !== 'tutorial') {
            return;
        }

        const step = this.getCurrentTutorialStepConfig();
        this.guideLayer?.setGuideConfig(
            step?.focusCells
                ? {
                      focusCells: step.focusCells,
                      pulseCells: step.pulseCells ?? [],
                  }
                : null,
        );
    }

    private refreshHud(): void {
        if (!this.boardModel || !this.currentRoute) {
            return;
        }

        this.applyRuntimeLayout();

        if (this.currentRoute.source === 'tutorial') {
            const step = this.getCurrentTutorialStepConfig();
            const tutorialHud = buildTutorialHudText(
                this.currentRoute.tutorialLevelIndex ?? 0,
                step?.bubbles.map((bubble) => bubble.text) ?? [],
                this.message,
                step?.primaryLabel ?? '',
                this.sunshine,
                this.lives,
            );
            this.headerLabel && (this.headerLabel.string = tutorialHud.header);
            this.chapterLabel && (this.chapterLabel.string = tutorialHud.chapter);
            this.ruleLabel && (this.ruleLabel.string = tutorialHud.rule);
            if (this.remainLabel) {
                this.remainLabel.string = tutorialHud.primary;
                this.remainLabel.color = new Color(255, 255, 255, 255);
            }
            this.bottleLabel && (this.bottleLabel.string = tutorialHud.bottle);
            this.toolBarLabel && (this.toolBarLabel.string = tutorialHud.lives);
            this.messageLabel && (this.messageLabel.string = this.message);
        } else {
            const progress = normalizeProgressionState(getProgressionState());
            const chapter = resolveChapterForLevelIndex(progress.levelIndex);
            const remainingFlowers = Math.max(0, (this.currentLevel?.solution.flowers.length ?? 0) - this.boardModel.countFlowers());
            const displayLevelIndex =
                this.currentRoute.source === 'challenge'
                    ? this.challengeState?.summary.orderIndex ?? 0
                    : progress.levelIndex;
            const displayChapterName =
                this.currentRoute.source === 'challenge'
                    ? this.challengeState?.summary.groupName ?? '\u6668\u5149\u8bd5\u70bc'
                    : chapter?.name ?? '\u6668\u5149\u5c0f\u9662';
            const mainHud = buildMainHudText(
                displayLevelIndex,
                displayChapterName,
                remainingFlowers,
                this.getBoardTierStageHeaderLabel(this.currentLevel?.sizeTier),
            );
            this.headerLabel && (this.headerLabel.string = mainHud.header);
            this.chapterLabel && (this.chapterLabel.string = '');
            this.ruleLabel && (this.ruleLabel.string = '');
            this.remainLabel && (this.remainLabel.string = mainHud.remain);
            this.bottleLabel && (this.bottleLabel.string = '');
            this.toolBarLabel && (this.toolBarLabel.string = '');
            this.messageLabel && (this.messageLabel.string = '');
        }

        if (this.statusLabel) {
            this.statusLabel.node.active = false;
        }
        this.refreshOverlay();
    }

    private refreshOverlay(): void {
        if (!this.overlayRoot) {
            return;
        }

        const hasToast = this.levelToastText.length > 0;
        const active = this.overlayState !== 'none' || hasToast;
        this.overlayRoot.active = active;
        this.overlayRoot.setPosition(0, 0, 0);

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const width = canvasTransform?.contentSize.width ?? 720;
        const height = canvasTransform?.contentSize.height ?? 1280;
        this.setNodeContentSize(this.overlayRoot, width, height);

        const graphics = this.overlayRoot.getComponent(Graphics) ?? this.overlayRoot.addComponent(Graphics);
        graphics.clear();
        this.hideOverlayRuntimeLabels();
        this.overlayActions = [];

        if (!active) {
            if (this.statusLabel) {
                this.statusLabel.node.active = false;
            }
            this.syncDebugState();
            return;
        }

        if (this.overlayState === 'none') {
            if (this.statusLabel) {
                this.statusLabel.node.active = false;
            }
            this.drawLevelToast(graphics, width, height, this.levelToastText);
            this.syncDebugState();
            return;
        }

        graphics.fillColor = new Color(43, 35, 27, 92);
        graphics.rect(-width / 2, -height / 2, width, height);
        graphics.fill();

        if (this.statusLabel) {
            this.statusLabel.node.active = false;
        }

        if (this.overlayState === 'tutorial-complete') {
            this.drawTutorialCompleteOverlay(graphics, width);
            return;
        }

        if (this.overlayState === 'milestone') {
            this.drawBoardTierMilestoneOverlay(graphics, width);
            return;
        }

        if (this.overlayState === 'win') {
            this.drawFormalWinOverlay(graphics, width);
            return;
        }

        if (this.overlayState === 'challenge-win') {
            this.drawChallengeWinOverlay(graphics, width);
            return;
        }

        if (this.overlayState === 'daily-task') {
            this.drawDailyTaskOverlay(graphics, width);
            return;
        }

        this.drawFailOverlay(graphics, width);
        this.syncDebugState();
    }

    private showLevelToast(text: string, durationMs = 1800): void {
        if (this.levelToastTimer) {
            clearTimeout(this.levelToastTimer);
            this.levelToastTimer = null;
        }
        this.levelToastText = text;
        this.refreshOverlay();
        this.levelToastTimer = setTimeout(() => {
            this.levelToastText = '';
            this.levelToastTimer = null;
            this.refreshOverlay();
        }, durationMs);
    }

    private clearLevelToast(): void {
        if (this.levelToastTimer) {
            clearTimeout(this.levelToastTimer);
            this.levelToastTimer = null;
        }
        this.levelToastText = '';
    }

    private drawLevelToast(graphics: Graphics, width: number, height: number, text: string): void {
        const toastWidth = Math.min(width - 96, 456);
        const toastHeight = 56;
        const x = -toastWidth / 2;
        const y = -height / 2 + 214;
        graphics.fillColor = new Color(104, 76, 52, 26);
        graphics.ellipse(0, y - 10, toastWidth * 0.42, 13);
        graphics.fill();
        graphics.fillColor = new Color(255, 253, 249, 248);
        graphics.roundRect(x, y, toastWidth, toastHeight, 22);
        graphics.fill();
        graphics.lineWidth = 1.5;
        graphics.strokeColor = new Color(236, 207, 139, 236);
        graphics.roundRect(x + 0.5, y + 0.5, toastWidth - 1, toastHeight - 1, 22);
        graphics.stroke();
        this.setOverlayAlignedLabel('LevelToastLabel', text, x + 22, y + 12, toastWidth - 44, toastHeight - 24, 18, 24, true, new Color(78, 62, 48, 255), 1);
    }

    private drawTutorialCompleteOverlay(graphics: Graphics, width: number): void {
        const cardWidth = Math.min(width - 72, 510);
        const cardHeight = 508;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 16;
        const ctaRect = { x: cardX + (cardWidth - 244) / 2, y: cardY + 42, width: 244, height: 58 };
        this.drawPrototypeTutorialCard(graphics, cardX, cardY, cardWidth, cardHeight);
        this.drawOverlayFlower(graphics, 0, cardY + cardHeight - 148, 218);
        this.setOverlayLabel('OverlayTitleLabel', '\u4f60\u90fd\u5b66\u4f1a\u4e86\uff0c\u771f\u68d2\uff01', -(cardWidth - 92) / 2, cardY + 176, cardWidth - 92, 34, 26, 34, true, new Color(78, 62, 48, 255));
        this.setOverlayLabel(
            'OverlayBodyLabel',
            '\u82b1\u82b1\u7231\u4f60\u54df',
            -(cardWidth - 92) / 2,
            cardY + 130,
            cardWidth - 118,
            40,
            31,
            40,
            true,
            new Color(78, 62, 48, 255),
        );
        this.drawTutorialAffectionIcon(graphics, 106, cardY + 150, 40);
        this.drawPrototypeTutorialCta(graphics, ctaRect.x, ctaRect.y, ctaRect.width, ctaRect.height, '\u6311\u6218\u7b2c\u4e00\u5173');
        this.registerOverlayAction('tutorial-continue', '\u6311\u6218\u7b2c\u4e00\u5173', ctaRect, true);
    }

    private drawBoardTierMilestoneOverlay(graphics: Graphics, width: number): void {
        const stagePresentation = this.getBoardTierStagePresentation(this.currentLevel?.sizeTier);
        if (!stagePresentation || !this.currentLevel) {
            return;
        }

        const cardWidth = Math.min(width - 72, 520);
        const cardHeight = 492;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 18;
        const previewSize = 176;
        const previewX = -previewSize / 2;
        const previewY = cardY + 176;
        const ctaRect = { x: cardX + (cardWidth - 244) / 2, y: cardY + 38, width: 244, height: 56 };
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel('OverlayEyebrowLabel', stagePresentation.introEyebrow, -(cardWidth - 86) / 2, cardY + cardHeight - 50, cardWidth - 86, 24, 18, 24, true, new Color(141, 128, 111, 255));
        this.setOverlayLabel('OverlayTitleLabel', stagePresentation.introTitle, -(cardWidth - 78) / 2, cardY + cardHeight - 98, cardWidth - 78, 42, 32, 42, true, new Color(78, 62, 48, 255));
        this.drawBoardTierMilestonePreview(graphics, previewX, previewY, previewSize, this.currentLevel.board.rows, this.currentLevel.board.cols);
        this.setOverlayLabel('OverlaySecondaryCtaLabel', `${this.currentLevel.board.rows} \u00d7 ${this.currentLevel.board.cols}`, -56, previewY + previewSize + 16, 112, 24, 15, 24, true, new Color(126, 111, 95, 255));
        this.setOverlayLabel(
            'OverlayBodyLabel',
            stagePresentation.introBody,
            -(cardWidth - 88) / 2,
            cardY + 120,
            cardWidth - 88,
            52,
            18,
            28,
            false,
            new Color(90, 76, 62, 255),
        );
        this.drawOverlayCta(graphics, ctaRect.x, ctaRect.y, ctaRect.width, ctaRect.height, stagePresentation.introCta);
        this.registerOverlayAction('milestone-continue', stagePresentation.introCta, ctaRect, true);
    }

    private drawBoardTierMilestonePreview(
        graphics: Graphics,
        x: number,
        y: number,
        size: number,
        rows: number,
        cols: number,
    ): void {
        const palette = [
            new Color(242, 225, 247, 255),
            new Color(255, 233, 198, 255),
            new Color(215, 236, 255, 255),
            new Color(223, 244, 221, 255),
        ];
        const shell = new Color(255, 250, 243, 250);
        const border = new Color(232, 220, 202, 222);
        graphics.fillColor = shell;
        graphics.roundRect(x - 10, y - 10, size + 20, size + 20, 30);
        graphics.fill();
        graphics.lineWidth = 1.4;
        graphics.strokeColor = border;
        graphics.roundRect(x - 10, y - 10, size + 20, size + 20, 30);
        graphics.stroke();

        const gap = 4;
        const cellSize = Math.floor((size - gap * (Math.max(cols, 1) - 1)) / Math.max(cols, 1));
        const gridWidth = cellSize * cols + gap * (cols - 1);
        const gridHeight = cellSize * rows + gap * (rows - 1);
        const startX = x + (size - gridWidth) / 2;
        const startY = y + (size - gridHeight) / 2;

        for (let row = 0; row < rows; row += 1) {
            for (let col = 0; col < cols; col += 1) {
                const cellX = startX + col * (cellSize + gap);
                const cellY = startY + (rows - 1 - row) * (cellSize + gap);
                const color = palette[(row + col) % palette.length];
                const isAccent = row === col || row + col === cols - 1;
                const fill = isAccent
                    ? new Color(
                          Math.min(255, color.r + 8),
                          Math.min(255, color.g + 10),
                          Math.min(255, color.b + 6),
                          255,
                      )
                    : color;
                graphics.fillColor = fill;
                graphics.roundRect(cellX, cellY, cellSize, cellSize, 7);
                graphics.fill();
                graphics.lineWidth = 1;
                graphics.strokeColor = isAccent ? new Color(244, 201, 111, 220) : new Color(226, 216, 201, 196);
                graphics.roundRect(cellX, cellY, cellSize, cellSize, 7);
                graphics.stroke();

                if (isAccent) {
                    graphics.fillColor = new Color(255, 242, 191, 178);
                    graphics.circle(cellX + cellSize / 2, cellY + cellSize / 2, Math.max(4, cellSize * 0.16));
                    graphics.fill();
                }
            }
        }
    }

    private drawFormalWinOverlay(graphics: Graphics, width: number): void {
        const settlement = this.formalSettlement ?? this.buildFormalRewardSettlement(getProgressionState().levelIndex);
        const stagePresentation = this.getBoardTierStagePresentation(this.currentLevel?.sizeTier);
        const cardWidth = Math.min(width - 48, 566);
        const cardHeight = 528;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 28;
        const cardTop = cardY + cardHeight;
        const buttonHeight = 56;
        const buttonY = cardY + 40;
        const rewardY = buttonY + buttonHeight + 18;
        const rewardHeight = 60;
        const titleY = rewardY + rewardHeight + 36;
        const flowerCenterY = titleY + 128;
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel(
            'OverlayEyebrowLabel',
            stagePresentation?.winEyebrow ?? '\u901a\u5173\u6210\u529f',
            -(cardWidth - 94) / 2,
            cardTop - 56,
            cardWidth - 94,
            24,
            18,
            24,
            true,
            new Color(141, 128, 111, 255),
        );
        this.drawOverlayFlower(graphics, 0, flowerCenterY, 168);
        this.setOverlayLabel('OverlayTitleLabel', '\u82b1\u82b1\u627e\u5168\u4e86', -(cardWidth - 80) / 2, titleY, cardWidth - 80, 40, 31, 40, true, new Color(78, 62, 48, 255));

        this.drawRewardSummaryRow(graphics, cardX + 38, rewardY, cardWidth - 76, rewardHeight, [
            { key: 'OverlaySun', title: '\u9633\u5149\u5165\u5e93', value: `+${settlement.sunshine}`, iconColor: new Color(255, 217, 93, 255) },
            { key: 'OverlayCoin', title: '\u91d1\u5e01', value: `+${settlement.coins}`, iconColor: new Color(246, 178, 72, 255) },
            {
                key: 'OverlayFlower',
                title: '\u82b1\u6735',
                value: `${settlement.flowersFound}/${settlement.flowersTotal}`,
                iconColor: new Color(244, 142, 166, 255),
            },
        ]);
        const buttonGap = 16;
        const buttonWidth = (cardWidth - 116 - buttonGap) / 2;
        const rewardedRect = { x: cardX + 58, y: buttonY, width: buttonWidth, height: buttonHeight };
        const nextRect = { x: rewardedRect.x + buttonWidth + buttonGap, y: buttonY, width: buttonWidth, height: buttonHeight };
        this.drawOverlayCta(graphics, rewardedRect.x, rewardedRect.y, rewardedRect.width, rewardedRect.height, '\u89c2\u770b\u89c6\u9891\u98863\u500d\u91d1\u5e01');
        this.drawOverlayGhostCta(graphics, nextRect.x, nextRect.y, nextRect.width, nextRect.height, this.getFormalWinCtaLabel());
        this.registerOverlayAction('formal-rewarded', '\u89c2\u770b\u89c6\u9891\u98863\u500d\u91d1\u5e01', rewardedRect, true);
        this.registerOverlayAction('formal-next', this.getFormalWinCtaLabel(), nextRect, false);
    }

    private drawChallengeWinOverlay(graphics: Graphics, width: number): void {
        const summary = this.challengeState?.summary;
        const settlement = this.challengeSettlement;
        const cardWidth = Math.min(width - 48, 566);
        const cardHeight = 500;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 24;
        const cardTop = cardY + cardHeight;
        const buttonHeight = 56;
        const buttonY = cardY + 40;
        const rewardY = buttonY + buttonHeight + 18;
        const rewardHeight = 60;
        const bodyY = rewardY + rewardHeight + 16;
        const titleY = bodyY + 54;
        const flowerCenterY = titleY + 120;
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel('OverlayEyebrowLabel', '\u8bd5\u70bc\u901a\u5173', -(cardWidth - 94) / 2, cardTop - 56, cardWidth - 94, 24, 18, 24, true, new Color(141, 128, 111, 255));
        this.drawOverlayFlower(graphics, 0, flowerCenterY, 156);
        this.setOverlayLabel('OverlayTitleLabel', `${settlement?.stars ?? 0} \u661f\u901a\u5173`, -(cardWidth - 80) / 2, titleY, cardWidth - 80, 40, 31, 40, true, new Color(78, 62, 48, 255));
        this.setOverlayLabel(
            'OverlayBodyLabel',
            `${summary?.groupName ?? '\u8bd5\u70bc'} ${((summary?.orderIndex ?? 0) + 1)}/${summary?.totalCount ?? 1}\n\u672c\u7ec4\u603b\u661f ${(settlement?.totalStarsAfter ?? summary?.groupStars ?? 0)}/${summary?.totalStars ?? 0}`,
            -(cardWidth - 108) / 2,
            bodyY,
            cardWidth - 108,
            44,
            17,
            22,
            false,
            new Color(137, 121, 101, 255),
        );

        this.drawRewardSummaryRow(graphics, cardX + 38, rewardY, cardWidth - 76, rewardHeight, [
            { key: 'OverlaySun', title: '\u672c\u6b21\u661f\u7ea7', value: `${settlement?.stars ?? 0}`, iconColor: new Color(255, 217, 93, 255) },
            { key: 'OverlayCoin', title: '\u6700\u4f73\u6210\u7ee9', value: `${settlement?.bestStars ?? 0}`, iconColor: new Color(246, 178, 72, 255) },
            { key: 'OverlayFlower', title: '\u5269\u4f59\u65f6\u95f4', value: formatLevelTimer(this.getChallengeRemainingSeconds()), iconColor: new Color(244, 142, 166, 255) },
        ]);
        const ctaRect = { x: cardX + 58, y: buttonY, width: cardWidth - 116, height: buttonHeight };
        this.drawOverlayCta(graphics, ctaRect.x, ctaRect.y, ctaRect.width, ctaRect.height, '\u8fd4\u56de\u8bd5\u70bc');
        this.registerOverlayAction('challenge-return', '\u8fd4\u56de\u8bd5\u70bc', ctaRect, true);
    }

    private drawFailOverlay(graphics: Graphics, width: number): void {
        const cardWidth = Math.min(width - 84, 452);
        const cardHeight = 246;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 22;
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel('OverlayEyebrowLabel', '\u518d\u8bd5\u4e00\u6b21', -(cardWidth - 80) / 2, cardY + cardHeight - 44, cardWidth - 80, 24, 18, 24, true, new Color(141, 128, 111, 255));
        this.setOverlayLabel(
            'OverlayTitleLabel',
            this.currentRoute?.source === 'challenge' ? '\u8bd5\u70bc\u5931\u8d25' : '\u6311\u6218\u5931\u8d25',
            -(cardWidth - 72) / 2,
            cardY + cardHeight - 92,
            cardWidth - 72,
            38,
            30,
            38,
            true,
            new Color(78, 62, 48, 255),
        );
        this.setOverlayLabel(
            'OverlayBodyLabel',
            this.currentRoute?.source === 'challenge'
                ? '\u8d85\u65f6\u6216\u8bef\u89e6\u90fd\u4f1a\u8ba9\u8fd9\u6b21\u8bd5\u70bc\u5931\u8d25\uff0c\u70b9\u51fb\u91cd\u5f00\u7ee7\u7eed\u6311\u6218\u3002'
                : '\u89c2\u770b\u89c6\u9891\u5e7f\u544a\u53ef\u8865 1 \u5fc3\u7ee7\u7eed\uff0c\u4e5f\u53ef\u4ee5\u76f4\u63a5\u91cd\u5f00\u672c\u5173\u3002',
            -(cardWidth - 86) / 2,
            cardY + 92,
            cardWidth - 86,
            42,
            20,
            28,
            false,
            new Color(117, 98, 77, 255),
        );
        if (this.currentRoute?.source === 'challenge') {
            const ctaRect = { x: cardX + 54, y: cardY + 30, width: cardWidth - 108, height: 50 };
            this.drawOverlayCta(graphics, ctaRect.x, ctaRect.y, ctaRect.width, ctaRect.height, '\u91cd\u5f00\u672c\u5173');
            this.registerOverlayAction('fail-retry', '\u91cd\u5f00\u672c\u5173', ctaRect, true);
            return;
        }

        const buttonGap = 12;
        const buttonWidth = (cardWidth - 108 - buttonGap) / 2;
        const reviveRect = { x: cardX + 54, y: cardY + 30, width: buttonWidth, height: 50 };
        const retryRect = { x: reviveRect.x + buttonWidth + buttonGap, y: cardY + 30, width: buttonWidth, height: 50 };
        this.drawOverlayCta(graphics, reviveRect.x, reviveRect.y, reviveRect.width, reviveRect.height, '\u89c2\u770b\u89c6\u9891\u8865\u5fc3');
        this.drawOverlayGhostCta(graphics, retryRect.x, retryRect.y, retryRect.width, retryRect.height, '\u91cd\u5f00\u672c\u5173');
        this.registerOverlayAction('fail-revive', '\u89c2\u770b\u89c6\u9891\u8865\u5fc3', reviveRect, true);
        this.registerOverlayAction('fail-retry', '\u91cd\u5f00\u672c\u5173', retryRect, false);
    }

    private drawDailyTaskOverlay(graphics: Graphics, width: number): void {
        const progress = normalizeProgressionState(getProgressionState());
        const reward = getClaimableDailyReward(progress);
        const bonuses = getGardenBonuses(progress.gardenLevel);
        const cardWidth = Math.min(width - 64, 560);
        const cardHeight = 508;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 16;
        const listX = cardX + 34;
        const listWidth = cardWidth - 68;
        const rowHeight = 74;
        const rowGap = 12;
        const listTopInset = 160;
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel('OverlayEyebrowLabel', '\u4eca\u65e5\u4efb\u52a1', -(cardWidth - 84) / 2, cardY + cardHeight - 48, cardWidth - 84, 24, 18, 24, true, new Color(141, 128, 111, 255));
        this.setOverlayLabel('OverlayTitleLabel', '\u4eca\u65e5\u76ee\u6807', -(cardWidth - 72) / 2, cardY + cardHeight - 96, cardWidth - 72, 38, 30, 38, true, new Color(78, 62, 48, 255));
        this.setOverlayLabel(
            'OverlayBodyLabel',
            reward.count > 0 ? `\u5df2\u6709 ${reward.count} \u4efd\u5956\u52b1\u53ef\u9886` : '\u5b8c\u6210\u4efb\u52a1\u540e\u53ef\u9886\u5956\u52b1',
            -(cardWidth - 86) / 2,
            cardY + cardHeight - 132,
            cardWidth - 86,
            20,
            15,
            20,
            false,
            new Color(137, 121, 101, 255),
        );

        DAILY_TASK_DEFINITIONS.forEach((task, index) => {
            const rowY = cardY + cardHeight - listTopInset - (index + 1) * rowHeight - index * rowGap;
            const progressValue = Math.min(task.target, progress.dailyTasks.progress[task.id]);
            const done = progress.dailyTasks.progress[task.id] >= task.target;
            const claimed = !!progress.dailyTasks.claimed[task.id];
            const status = claimed ? '\u5df2\u9886' : done ? '\u53ef\u9886' : '\u8fdb\u5ea6';
            const rowFill = claimed ? new Color(247, 243, 236, 255) : new Color(255, 248, 238, 242);
            graphics.fillColor = rowFill;
            graphics.roundRect(listX, rowY, listWidth, rowHeight, 22);
            graphics.fill();
            graphics.lineWidth = 1.2;
            graphics.strokeColor = new Color(231, 217, 197, 206);
            graphics.roundRect(listX + 0.5, rowY + 0.5, listWidth - 1, rowHeight - 1, 22);
            graphics.stroke();

            const statusColor = claimed ? new Color(203, 193, 179, 255) : done ? new Color(255, 107, 107, 255) : new Color(240, 177, 88, 255);
            graphics.fillColor = statusColor;
            graphics.roundRect(listX + 18, rowY + 42, 42, 20, 10);
            graphics.fill();
            this.setOverlayLabel(`DailyTaskStatus${index}`, status, listX + 18, rowY + 45, 42, 14, 10, 14, true, new Color(255, 255, 255, 255));
            this.setOverlayLabel(`DailyTaskTitle${index}`, task.title, listX + 72, rowY + 38, 248, 24, 18, 24, true, new Color(78, 62, 48, 255));
            this.setOverlayLabel(
                `DailyTaskProgress${index}`,
                `${progressValue}/${task.target}`,
                listX + listWidth - 88,
                rowY + 38,
                64,
                24,
                18,
                24,
                true,
                done ? new Color(39, 160, 93, 255) : new Color(137, 121, 101, 255),
            );
            const rewardText =
                `\u5956\u52b1\uff1a\u9633\u5149 +${task.rewardSun + bonuses.taskSunBonus}` +
                (task.rewardCoin ? `\uff0c\u91d1\u5e01 +${task.rewardCoin}` : '') +
                (task.rewardStamina ? `\uff0c\u4f53\u529b +${task.rewardStamina}` : '') +
                (task.rewardHint ? `\uff0c\u706f\u6ce1 +${task.rewardHint}` : '') +
                (task.rewardReveal ? `\uff0c\u76f4\u663e +${task.rewardReveal}` : '');
            this.setOverlayLabel(`DailyTaskReward${index}`, rewardText, listX + 72, rowY + 16, listWidth - 96, 18, 13, 18, false, new Color(117, 98, 77, 255));
        });

        const buttonGap = 12;
        const buttonWidth = (cardWidth - 108 - buttonGap) / 2;
        const primaryRect = { x: cardX + 54, y: cardY + 34, width: buttonWidth, height: 52 };
        const secondaryRect = { x: primaryRect.x + buttonWidth + buttonGap, y: cardY + 34, width: buttonWidth, height: 52 };
        const primaryLabel = reward.count > 0 ? '\u9886\u53d6\u5956\u52b1' : '\u7ee7\u7eed\u5173\u5361';
        this.drawOverlayCta(graphics, primaryRect.x, primaryRect.y, primaryRect.width, primaryRect.height, primaryLabel);
        this.drawOverlayGhostCta(graphics, secondaryRect.x, secondaryRect.y, secondaryRect.width, secondaryRect.height, '\u5173\u95ed');
        this.registerOverlayAction(reward.count > 0 ? 'daily-task-claim' : 'daily-task-close', primaryLabel, primaryRect, true);
        this.registerOverlayAction('daily-task-close', '\u5173\u95ed', secondaryRect, false);
    }

    private drawOverlayCard(graphics: Graphics, x: number, y: number, width: number, height: number): void {
        graphics.fillColor = new Color(110, 80, 52, 22);
        graphics.ellipse(x + width / 2, y - 10, width * 0.42, 16);
        graphics.fill();

        graphics.fillColor = new Color(255, 253, 249, 250);
        graphics.roundRect(x, y, width, height, 30);
        graphics.fill();
        graphics.lineWidth = 1.5;
        graphics.strokeColor = new Color(231, 220, 203, 238);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 30);
        graphics.stroke();

        graphics.fillColor = new Color(251, 234, 239, 104);
        graphics.circle(x + 38, y + height - 38, 13);
        graphics.fill();
        graphics.fillColor = new Color(236, 246, 231, 108);
        graphics.circle(x + width - 42, y + height - 48, 10);
        graphics.fill();
    }

    private drawPrototypeTutorialCard(graphics: Graphics, x: number, y: number, width: number, height: number): void {
        graphics.fillColor = new Color(84, 58, 39, 26);
        graphics.ellipse(x + width / 2, y - 12, width * 0.43, 16);
        graphics.fill();

        graphics.fillColor = new Color(255, 255, 252, 250);
        graphics.roundRect(x, y, width, height, 34);
        graphics.fill();
        graphics.lineWidth = 2;
        graphics.strokeColor = new Color(229, 217, 196, 238);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 34);
        graphics.stroke();
    }

    private drawPrototypeTutorialCta(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        label: string,
    ): void {
        graphics.fillColor = new Color(255, 211, 91, 255);
        graphics.roundRect(x, y, width, height, 18);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(242, 194, 72, 190);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 18);
        graphics.stroke();
        this.setOverlayLabel('OverlayCtaLabel', label, x, y + 10, width, height - 20, 22, 30, true, new Color(255, 255, 255, 255));
    }

    private drawOverlayFlower(graphics: Graphics, centerX: number, centerY: number, size: number): void {
        drawSunflowerArt(graphics, centerX, centerY, size, false, 0.35, 0);
    }

    private drawTutorialAffectionIcon(graphics: Graphics, centerX: number, centerY: number, size: number): void {
        const bob = Math.sin(Date.now() / 240) * size * 0.04;
        graphics.fillColor = new Color(255, 238, 244, 120);
        graphics.circle(centerX + size * 0.1, centerY + bob, size * 0.62);
        graphics.fill();
        this.drawTutorialMiniHeart(graphics, centerX - size * 0.08, centerY + size * 0.04 + bob, size * 0.44, new Color(255, 114, 154, 245));
        this.drawTutorialMiniHeart(graphics, centerX + size * 0.48, centerY + size * 0.22 + bob, size * 0.2, new Color(255, 160, 186, 220));
        this.drawTutorialMiniHeart(graphics, centerX + size * 0.74, centerY - size * 0.02 + bob, size * 0.14, new Color(255, 188, 206, 205));
        graphics.strokeColor = new Color(255, 169, 194, 190);
        graphics.lineWidth = Math.max(1, size * 0.03);
        graphics.moveTo(centerX + size * 0.18, centerY + size * 0.12 + bob);
        graphics.bezierCurveTo(centerX + size * 0.34, centerY + size * 0.22 + bob, centerX + size * 0.46, centerY + size * 0.26 + bob, centerX + size * 0.58, centerY + size * 0.2 + bob);
        graphics.stroke();
        graphics.moveTo(centerX + size * 0.28, centerY - size * 0.04 + bob);
        graphics.bezierCurveTo(centerX + size * 0.4, centerY + size * 0.02 + bob, centerX + size * 0.5, centerY + size * 0.04 + bob, centerX + size * 0.62, centerY);
        graphics.stroke();
    }

    private drawTutorialMiniHeart(graphics: Graphics, centerX: number, centerY: number, size: number, color: Color): void {
        graphics.fillColor = color;
        graphics.circle(centerX - size * 0.22, centerY + size * 0.12, size * 0.28);
        graphics.fill();
        graphics.circle(centerX + size * 0.22, centerY + size * 0.12, size * 0.28);
        graphics.fill();
        graphics.moveTo(centerX - size * 0.5, centerY + size * 0.06);
        graphics.bezierCurveTo(centerX - size * 0.48, centerY - size * 0.36, centerX, centerY - size * 0.58, centerX, centerY - size * 0.74);
        graphics.bezierCurveTo(centerX, centerY - size * 0.58, centerX + size * 0.48, centerY - size * 0.36, centerX + size * 0.5, centerY + size * 0.06);
        graphics.close();
        graphics.fill();
    }

    private drawOverlayCta(graphics: Graphics, x: number, y: number, width: number, height: number, label: string): void {
        graphics.fillColor = new Color(255, 214, 103, 255);
        graphics.roundRect(x, y, width, height, height / 2);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(242, 194, 76, 210);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, height / 2);
        graphics.stroke();
        this.setOverlayLabel('OverlayCtaLabel', label, x, y + 8, width, height - 16, 22, 28, true, new Color(255, 255, 255, 255));
    }

    private drawOverlayGhostCta(graphics: Graphics, x: number, y: number, width: number, height: number, label: string): void {
        graphics.fillColor = new Color(250, 244, 235, 246);
        graphics.roundRect(x, y, width, height, height / 2);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(231, 217, 197, 220);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, height / 2);
        graphics.stroke();
        this.setOverlayLabel('OverlaySecondaryCtaLabel', label, x, y + 8, width, height - 16, 20, 28, true, new Color(103, 85, 68, 255));
    }

    private registerOverlayAction(key: OverlayActionKey, label: string, rect: RectLayout, primary: boolean): void {
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const canvasWidth = canvasTransform?.contentSize.width ?? 720;
        const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
        this.overlayActions.push({
            key,
            label,
            primary,
            rect: {
                x: Math.round(rect.x + canvasWidth / 2),
                y: Math.round(canvasHeight / 2 - (rect.y + rect.height)),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
            },
        });
    }

    private drawRewardSummaryRow(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        items: Array<{
            key: 'OverlaySun' | 'OverlayCoin' | 'OverlayFlower';
            title: string;
            value: string;
            iconColor: Color;
        }>,
    ): void {
        const columnWidth = width / items.length;
        for (let index = 1; index < items.length; index += 1) {
            const dividerX = x + columnWidth * index;
            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(237, 227, 211, 156);
            graphics.moveTo(dividerX, y + 7);
            graphics.lineTo(dividerX, y + height - 7);
            graphics.stroke();
        }

        items.forEach((item, index) => {
            const columnX = x + columnWidth * index;
            const contentX = columnX + 34;
            const contentWidth = columnWidth - 68;
            const iconX = contentX + 6;
            const iconY = y + height - 19;
            graphics.fillColor = item.iconColor;
            graphics.circle(iconX, iconY, 6.5);
            graphics.fill();
            graphics.fillColor = new Color(255, 255, 255, 138);
            graphics.circle(iconX - 1.9, iconY + 1.9, 1.8);
            graphics.fill();

            this.setOverlayAlignedLabel(
                `${item.key}TitleLabel`,
                item.title,
                contentX + 12,
                y + height - 26,
                contentWidth - 12,
                14,
                14,
                14,
                false,
                new Color(150, 132, 111, 255),
                0,
            );
            this.setOverlayAlignedLabel(
                `${item.key}ValueLabel`,
                item.value,
                contentX + 12,
                y + 12,
                contentWidth - 12,
                18,
                18,
                18,
                true,
                new Color(78, 62, 48, 255),
                0,
            );
        });
    }

    private setOverlayLabel(
        name: string,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fontSize: number,
        lineHeight: number,
        bold: boolean,
        color: Color,
    ): void {
        const label = this.ensureOverlayLabel(name);
        if (!label) {
            return;
        }
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = lineHeight;
        label.isBold = bold;
        label.color = color;
        label.node.active = true;
        label.node.setPosition(x + width / 2, y + height / 2, 0);
        label.node.getComponent(UITransform)?.setContentSize(width, height);
    }

    private setOverlayAlignedLabel(
        name: string,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fontSize: number,
        lineHeight: number,
        bold: boolean,
        color: Color,
        horizontalAlign: number,
    ): void {
        const label = this.ensureOverlayLabel(name);
        if (!label) {
            return;
        }
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = lineHeight;
        label.isBold = bold;
        label.color = color;
        (label as Label & { _horizontalAlign?: number; _verticalAlign?: number })._horizontalAlign = horizontalAlign;
        (label as Label & { _horizontalAlign?: number; _verticalAlign?: number })._verticalAlign = 1;
        label.node.active = true;
        label.node.setPosition(x + width / 2, y + height / 2, 0);
        label.node.getComponent(UITransform)?.setContentSize(width, height);
    }

    private ensureOverlayLabel(name: string): Label | null {
        if (!this.overlayRoot) {
            return null;
        }
        let node = this.overlayRoot.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = this.overlayRoot.layer;
            node.addComponent(UITransform);
            this.overlayRoot.addChild(node);
        }
        return node.getComponent(Label) ?? node.addComponent(Label);
    }

    private hideOverlayRuntimeLabels(): void {
        if (!this.overlayRoot) {
            return;
        }
        this.overlayRoot.children.forEach((node) => {
            node.active = false;
        });
    }

    private buildFormalRewardSettlement(levelIndex: number): FormalRewardSettlement {
        const flowersTotal = this.currentLevel?.solution.flowers.length ?? 0;
        const flowersFound = this.boardModel?.countFlowers() ?? flowersTotal;
        const chapter = resolveChapterForLevelIndex(levelIndex);
        const levelIndexInChapter = getLevelIndexInChapter(levelIndex);
        const chapterName = chapter?.name ?? '\u6668\u5149\u5c0f\u9662';
        const runtimeProgress = normalizeProgressionState(getProgressionState());
        const settlement = this.currentLevel
            ? buildMainLevelSettlement(runtimeProgress, this.currentLevel, this.levelMistakes)
            : null;
        return {
            coins: settlement?.coins ?? (this.currentLevel?.coinReward ?? 0),
            sunshine: settlement?.sunshine ?? flowersTotal,
            flowersFound,
            flowersTotal,
            chapterProgress: `${chapterName} \u00b7 \u7b2c ${levelIndexInChapter} \u5173`,
        };
    }

    private getFormalWinCtaLabel(): string {
        if (this.pendingGardenGuide) {
            return '\u53bb\u82b1\u623f';
        }
        const progress = getProgressionState();
        return progress.levelIndex + 1 >= getMainLevelCount() ? '\u56de\u5230\u9996\u5173' : '\u4e0b\u4e00\u5173';
    }

    private getChallengeRemainingSeconds(): number {
        if (!this.challengeState) {
            return 0;
        }
        return Math.max(0, this.challengeState.summary.timeLimit - (Date.now() - this.challengeState.startedAt) / 1000);
    }

}
