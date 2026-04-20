import { _decorator, Camera, Color, Component, director, EventTouch, Graphics, input, Input, Label, Node, UITransform, Vec3 } from 'cc';
import { openHomeScene } from '../../app/SceneFlow';
import { BoardCellData } from '../../domain/board/BoardCell';
import { BoardModel } from '../../domain/board/BoardModel';
import { BoardRules } from '../../domain/board/BoardRules';
import { getLevelIndexInChapter, resolveChapterForLevelIndex } from '../../domain/chapter/ChapterDefinition';
import { getMainLevelCount, getMainLevelDefinition, getTutorialLevelDefinition, LevelDefinition, toBoardDefinition } from '../../domain/level/LevelDefinition';
import { getEntryLevelRoute } from '../../domain/progression/LaunchFlow';
import {
    ActiveLevelRoute,
    getProgressionState,
    markTutorialCompleted,
    markTutorialSkipped,
    patchProgressionState,
    setProgressionState,
    shouldForceGardenGuide,
} from '../../domain/progression/ProgressionState';
import {
    MAIN_LEVEL_STAMINA_COST,
    applyMainLevelRuntimeInventory,
    applyMainLevelSettlement,
    buildDailyTaskSummary,
    buildMainLevelSettlement,
    buildMainLevelToolState,
    normalizeProgressionState,
} from '../../domain/progression/ProgressionSystems';
import {
    advanceTutorialFlowIfNeeded,
    createTutorialFlow,
    getTutorialStepConfig,
    getTutorialStepMode,
    isPointInTargets,
    setTutorialStep,
    TutorialFlowState,
    TutorialStepConfig,
} from '../../domain/tutorial/TutorialFlow';
import { BoardGuideLayer } from '../board/BoardGuideLayer';
import { BoardLayoutMetrics, measureBoardLayout } from '../board/BoardLayout';
import { BOARD_FLOWER_BLOOM_DURATION_MS } from '../board/BoardFlowerLayer';
import { BoardParticleLayer } from '../board/BoardParticleLayer';
import { BoardView } from '../board/BoardView';
import { drawSunflowerArt } from '../board/SunflowerArt';
import { LevelChromeRenderer } from './LevelChromeRenderer';
import { LevelInputController } from './LevelInputController';
import { buildMainHudText, buildTutorialHudText } from './LevelHudText';
import {
    buildFormalRuntimeLayout as buildFormalRuntimeLayoutModel,
    buildTutorialRuntimeLayout as buildTutorialRuntimeLayoutModel,
    FormalRuntimeLayout,
    RectLayout,
    TutorialRuntimeLayout,
} from './LevelRuntimeLayout';
import {
    getCanvasLocalTouchPoint as getCanvasLocalTouchPointModel,
    isTouchInsideCanvasRect as isTouchInsideCanvasRectModel,
} from './LevelTouchUtils';
import { OverlayState } from './LevelTypes';

const { ccclass } = _decorator;
const FORMAL_WIN_SETTLEMENT_DELAY_MS = BOARD_FLOWER_BLOOM_DURATION_MS + 260;

interface BoardHitCell {
    row: number;
    col: number;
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

const OVERLAY_RUNTIME_LABEL_NAMES = [
    'OverlayEyebrowLabel',
    'OverlayTitleLabel',
    'OverlayBodyLabel',
    'OverlayCtaLabel',
    'OverlaySunTitleLabel',
    'OverlaySunValueLabel',
    'OverlayCoinTitleLabel',
    'OverlayCoinValueLabel',
    'OverlayFlowerTitleLabel',
    'OverlayFlowerValueLabel',
];

@ccclass('LevelSceneRoot')
export class LevelSceneRoot extends Component {
    private readonly maxLives = 3;
    private readonly chromeRenderer = new LevelChromeRenderer();

    private boardView: BoardView | null = null;
    private boardModel: BoardModel | null = null;
    private boardLayerTransform: UITransform | null = null;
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
    private message = '';
    private lastTutorialOverlayAnimationAt = 0;
    private lastInputDebug: Record<string, unknown> = {};
    private formalWinPending = false;
    private formalWinTimer: ReturnType<typeof setTimeout> | null = null;
    private readonly renderGameToText = (): string => JSON.stringify(this.getDebugState());
    private readonly inputController = new LevelInputController({
        hasBoard: () => this.boardModel !== null,
        isOverlayActive: () => this.overlayState !== 'none' || this.formalWinPending,
        handleOverlayTap: () => this.handleOverlayTap(),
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
        this.inputController.dispose();
        this.clearPendingFormalWin();
        this.unbindInput();
        this.unbindDebugHooks();
    }

    update(): void {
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

    private cacheSceneRefs(): void {
        const scene = director.getScene();
        this.canvasNode = this.node.getChildByName('Canvas') ?? this.findDescendant(scene, 'Canvas');
        this.bgRoot = this.canvasNode?.getChildByName('BgRoot') ?? null;
        const uiRoot = this.canvasNode?.getChildByName('UIRoot') ?? this.findDescendant(this.node, 'UIRoot');
        this.headerRoot = uiRoot?.getChildByName('HeaderRoot') ?? null;
        this.boardRoot = uiRoot?.getChildByName('BoardRoot') ?? null;
        this.sunBottleRoot = uiRoot?.getChildByName('SunBottleRoot') ?? null;
        this.toolBarRoot = uiRoot?.getChildByName('ToolBarRoot') ?? null;
        this.messageRoot = uiRoot?.getChildByName('MessageRoot') ?? null;

        this.boardView = this.boardRoot?.getComponent(BoardView) ?? null;
        this.boardLayerTransform = this.boardRoot?.getChildByName('GridBaseLayer')?.getComponent(UITransform) ?? null;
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
            this.headerRoot
                ?.getChildByName('ChapterStrip')
                ?.setPosition(
                    tutorialLayout.skip.x + tutorialLayout.skip.width / 2 - canvasWidth / 2,
                    tutorialLayout.headerHeight / 2 - (tutorialLayout.skip.y - tutorialLayout.headerTop + tutorialLayout.skip.height / 2),
                    0,
                );
            this.headerRoot
                ?.getChildByName('RuleStrip')
                ?.setPosition(
                    tutorialLayout.bubble.x + tutorialLayout.bubble.width / 2 - canvasWidth / 2,
                    tutorialLayout.headerHeight / 2 -
                        (tutorialLayout.bubble.y - tutorialLayout.headerTop + tutorialLayout.bubble.height / 2),
                    0,
                );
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
            const remainTextRect = {
                x: formalLayout.remain.x + (formalLayout.remain.width - remainCapsuleWidth) / 2 + 38 * formalLayout.scale,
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
        this.styleLabel(this.ruleLabel, 18, 26, true);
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
        const layerNames = ['GridBaseLayer', 'RegionColorLayer', 'MarkLayer', 'FlowerLayer', 'ParticleLayer', 'GuideLayer'];
        layerNames.forEach((name) => {
            this.setNodeContentSize(this.boardRoot?.getChildByName(name) ?? null, width, height);
        });
    }

    private applyCameraBackground(): void {
        const camera = this.canvasNode?.getChildByName('Camera2D')?.getComponent(Camera);
        if (camera) {
            camera.clearColor = new Color(255, 253, 248, 255);
        }
    }

    private drawHudPanels(): void {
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

        if (this.currentRoute?.source === 'main' && this.currentLevel) {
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
                taskSummary: buildDailyTaskSummary(progress),
                ...buildMainLevelToolState(progress, progress.levelIndex),
            });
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
        input.on(Input.EventType.TOUCH_START, this.handleInputTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.handleInputTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.handleInputTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.handleInputTouchCancel, this);
    }

    private unbindInput(): void {
        input.off(Input.EventType.TOUCH_START, this.handleInputTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.handleInputTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.handleInputTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.handleInputTouchCancel, this);
    }

    private loadCurrentRoute(): void {
        let progress = normalizeProgressionState(getProgressionState());
        const route = getEntryLevelRoute(progress);
        progress =
            route.source === 'main'
                ? applyMainLevelRuntimeInventory(progress, route.levelIndex)
                : {
                      ...progress,
                      levelMistakes: 0,
                  };
        setProgressionState(progress);
        this.currentRoute = route;
        this.currentLevel =
            route.source === 'tutorial'
                ? getTutorialLevelDefinition(route.tutorialLevelIndex ?? 0)
                : getMainLevelDefinition(route.levelIndex);
        this.tutorialFlow = route.source === 'tutorial' ? createTutorialFlow(route.tutorialLevelIndex ?? 0) : null;
        this.boardModel = BoardModel.fromDefinition(toBoardDefinition(this.currentLevel));
        this.lives = progress.maxLives;
        this.sunshine = 0;
        this.levelMistakes = 0;
        this.overlayState = 'none';
        this.clearPendingFormalWin();
        this.formalSettlement = null;
        this.applyRuntimeLayout();
        this.message =
            route.source === 'tutorial'
                ? '\u53cc\u51fb\u627e\u5230\u82b1\u82b1\uff0c\u70b9\u51fb\u6807\u8bb0 X\u3002'
                : '\u70b9\u51fb\u6807\u8bb0 X\uff0c\u53cc\u51fb\u786e\u8ba4\u82b1\u82b1\u3002';
        this.inputController.dispose();

        this.boardView?.bind(this.boardModel);
        this.boardView?.refresh();

        if (route.source === 'main') {
            this.playInitialSunReleases();
        }

        this.refreshBoardAndHud();
    }

    private handleInputTouchStart(event: EventTouch): void {
        this.recordInputDebug('start', event);
        this.inputController.onTouchStart(event);
    }

    private handleInputTouchMove(event: EventTouch): void {
        this.inputController.onTouchMove(event);
    }

    private handleInputTouchEnd(event: EventTouch): void {
        this.recordInputDebug('end-before', event);
        this.inputController.onTouchEnd(event);
        this.recordInputDebug('end-after', event);
    }

    private handleInputTouchCancel(): void {
        this.inputController.onTouchCancel();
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
        const topLeft = this.getCanvasTopLeftTouchPoint(event);
        this.lastInputDebug = {
            phase,
            ui: { x: Math.round(location.x), y: Math.round(location.y) },
            topLeft: topLeft ? { x: Math.round(topLeft.x), y: Math.round(topLeft.y) } : null,
            skipHit: this.isTutorialSkipHit(event),
            primaryHit: this.isTutorialPrimaryButtonHit(event),
            cellHit: this.findCellAtTouch(event),
        };
        this.syncDebugState();
    }

    private syncDebugState(): void {
        const debugGlobal = globalThis as LevelDebugGlobal;
        debugGlobal.__huahuaLevelDebug = this.getDebugState();
    }

    private getDebugState(): Record<string, unknown> {
        const progress = normalizeProgressionState(getProgressionState());
        return {
            route: this.currentRoute,
            tutorialStep: this.tutorialFlow?.stepId ?? null,
            overlay: this.overlayState,
            formalWinPending: this.formalWinPending,
            message: this.message,
            progression: {
                levelIndex: progress.levelIndex,
                unlockedLevelCount: progress.unlockedLevelCount,
                coins: progress.coins,
                stamina: progress.stamina,
                maxStamina: progress.maxStamina,
                totalSunshine: progress.totalSunshine,
                lifetimeSunshine: progress.lifetimeSunshine,
                bottleSunshine: progress.totalSunshine + this.sunshine,
                hintStock: progress.hintStock,
                revealStock: progress.revealStock,
                levelMistakes: this.levelMistakes,
                dailyTaskSummary: buildDailyTaskSummary(progress),
                toolState: buildMainLevelToolState(progress, progress.levelIndex),
            },
            touchTargets: this.getDebugTouchTargets(),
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
            boardRect,
            cells,
        };
    }

    private getCanvasLocalTouchPoint(event: EventTouch): Vec3 | null {
        return getCanvasLocalTouchPointModel(this.canvasNode?.getComponent(UITransform) ?? null, event);
    }

    private getCanvasTopLeftTouchPoint(event: EventTouch): { x: number; y: number } | null {
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const canvasPoint = this.getCanvasLocalTouchPoint(event);
        if (!canvasTransform || !canvasPoint) {
            return null;
        }

        return {
            x: canvasPoint.x + canvasTransform.contentSize.width / 2,
            y: canvasTransform.contentSize.height / 2 - canvasPoint.y,
        };
    }

    private isTouchInsideCanvasRect(event: EventTouch, rect: RectLayout): boolean {
        return isTouchInsideCanvasRectModel(this.canvasNode?.getComponent(UITransform) ?? null, event, rect);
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
        return layout ? this.isTouchInsideCanvasRect(event, layout.skip) : false;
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
        return layout ? this.isTouchInsideCanvasRect(event, layout.primaryButton) : false;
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
        if (updateMessage) {
            this.message = nextBlocked ? '\u5df2\u6807\u8bb0 X\u3002' : '\u5df2\u53d6\u6d88 X\u3002';
        }
        this.advanceTutorialFlow();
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
            this.message = '\u8fd9\u91cc\u6ca1\u6709\u82b1\uff0c\u5df2\u6263 1 \u5fc3\u3002';
            if (this.lives === 0) {
                this.overlayState = 'fail';
            }
            this.refreshBoardAndHud();
            return;
        }

        this.boardModel.setCellState(row, col, 'flower');
        this.message = '\u627e\u5230\u4e00\u6735\u82b1\u3002';
        this.advanceTutorialFlow();
        this.refreshBoardAndHud();
        this.boardView?.triggerFlowerBloom(row, col);

        if (this.currentRoute?.source === 'main') {
            this.playSunRelease(row, col);
        }

        this.checkWin();
    }

    private checkWin(): void {
        if (!this.boardModel || !BoardRules.isSolved(this.boardModel)) {
            return;
        }

        if (this.currentRoute?.source === 'tutorial') {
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
            return;
        }

        this.scheduleFormalWinSettlement();
    }

    private scheduleFormalWinSettlement(): void {
        if (this.formalWinPending || this.overlayState === 'win') {
            return;
        }

        this.formalWinPending = true;
        this.syncDebugState();
        this.formalWinTimer = setTimeout(() => {
            this.formalWinTimer = null;
            this.formalWinPending = false;
            if (this.currentRoute?.source !== 'main' || !this.boardModel || !BoardRules.isSolved(this.boardModel)) {
                this.syncDebugState();
                return;
            }
            this.completeFormalWin();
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
        setProgressionState(nextProgress);
        this.sunshine = 0;
        if (chapter && shouldForceGardenGuide(nextProgress, chapter.id, levelIndexInChapter)) {
            patchProgressionState({ gardenGuideLevel5Shown: true });
        }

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

    private handleOverlayTap(): void {
        if (this.overlayState === 'fail') {
            this.loadCurrentRoute();
            return;
        }

        if (this.overlayState === 'tutorial-complete') {
            markTutorialCompleted();
            this.loadCurrentRoute();
            return;
        }

        if (this.overlayState === 'win') {
            const progress = getProgressionState();
            const normalized = normalizeProgressionState(progress);
            if (normalized.stamina < MAIN_LEVEL_STAMINA_COST) {
                patchProgressionState({
                    currentPage: 'home',
                });
                openHomeScene();
                return;
            }
            const nextLevelIndex = progress.levelIndex + 1 >= getMainLevelCount() ? 0 : progress.levelIndex + 1;
            patchProgressionState({
                currentPage: 'level',
                levelIndex: nextLevelIndex,
                unlockedLevelCount: Math.max(progress.unlockedLevelCount, Math.min(getMainLevelCount(), progress.levelIndex + 2)),
                stamina: Math.max(0, normalized.stamina - MAIN_LEVEL_STAMINA_COST),
            });
            this.loadCurrentRoute();
        }
    }

    private playInitialSunReleases(): void {
        if (!this.currentLevel) {
            return;
        }

        this.currentLevel.preset.flowers.forEach((flower, index) => {
            this.playSunRelease(flower.row, flower.col, index * 130);
        });
    }

    private playSunRelease(row: number, col: number, delayMs = 0): void {
        const startWorld = this.getCellCenterWorld(row, col);
        const endWorld = this.getBottleTargetWorld();
        if (!startWorld || !endWorld || !this.particleLayer) {
            this.sunshine += 1;
            this.refreshHud();
            return;
        }

        this.particleLayer.playSunFlight(startWorld, endWorld, () => {
            this.sunshine += 1;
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
        if (this.currentRoute?.source === 'main' && this.currentLevel && this.canvasNode) {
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
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const touchPoint = this.getCanvasTopLeftTouchPoint(event);
        if (!layout || !canvasTransform || !touchPoint) {
            return null;
        }

        const boardCenterWorld = this.boardLayerTransform.convertToWorldSpaceAR(new Vec3(0, 0, 0));
        const boardCenterCanvas = canvasTransform.convertToNodeSpaceAR(boardCenterWorld);
        const gridLeft = boardCenterCanvas.x + canvasTransform.contentSize.width / 2 + layout.startX;
        const gridTop = canvasTransform.contentSize.height / 2 - boardCenterCanvas.y - layout.startY;

        for (let row = 0; row < this.boardModel.rows; row += 1) {
            for (let col = 0; col < this.boardModel.cols; col += 1) {
                const x = gridLeft + col * (layout.cellSize + layout.gap);
                const y = gridTop + row * (layout.cellSize + layout.gap);
                if (
                    touchPoint.x >= x &&
                    touchPoint.x <= x + layout.cellSize &&
                    touchPoint.y >= y &&
                    touchPoint.y <= y + layout.cellSize
                ) {
                    return { row, col };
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
        this.boardView?.refresh();
        this.refreshHud();
        this.syncDebugState();
    }

    private refreshTutorialGuide(): void {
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
            const mainHud = buildMainHudText(progress.levelIndex, chapter?.name ?? '\u6668\u5149\u5c0f\u9662', remainingFlowers);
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

        const active = this.overlayState !== 'none';
        this.overlayRoot.active = active;
        this.overlayRoot.setPosition(0, 0, 0);

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const width = canvasTransform?.contentSize.width ?? 720;
        const height = canvasTransform?.contentSize.height ?? 1280;
        this.setNodeContentSize(this.overlayRoot, width, height);

        const graphics = this.overlayRoot.getComponent(Graphics) ?? this.overlayRoot.addComponent(Graphics);
        graphics.clear();
        this.hideOverlayRuntimeLabels();

        if (!active) {
            if (this.statusLabel) {
                this.statusLabel.node.active = false;
            }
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

        if (this.overlayState === 'win') {
            this.drawFormalWinOverlay(graphics, width);
            return;
        }

        this.drawFailOverlay(graphics, width);
    }

    private drawTutorialCompleteOverlay(graphics: Graphics, width: number): void {
        const cardWidth = Math.min(width - 72, 510);
        const cardHeight = 508;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 16;
        this.drawPrototypeTutorialCard(graphics, cardX, cardY, cardWidth, cardHeight);
        this.drawOverlayFlower(graphics, 0, cardY + cardHeight - 154, 230);

        this.setOverlayLabel('OverlayEyebrowLabel', '\u5f15\u5bfc\u5b8c\u6210', -(cardWidth - 80) / 2, cardY + 214, cardWidth - 80, 24, 18, 24, false, new Color(126, 111, 95, 255));
        this.setOverlayLabel('OverlayTitleLabel', '\u5f00\u59cb\u6b63\u5f0f\u95ef\u5173', -(cardWidth - 72) / 2, cardY + 162, cardWidth - 72, 42, 34, 42, true, new Color(78, 62, 48, 255));
        this.setOverlayLabel(
            'OverlayBodyLabel',
            '\u57fa\u7840\u89c4\u5219\u5df2\u7ecf\u5b66\u4f1a\uff0c\u63a5\u4e0b\u6765\u8fdb\u5165\u5f53\u524d\u6b63\u5e38\u5173\u5361\u3002',
            -(cardWidth - 86) / 2,
            cardY + 126,
            cardWidth - 86,
            32,
            21,
            30,
            false,
            new Color(84, 72, 61, 255),
        );
        this.drawPrototypeTutorialCta(graphics, cardX + (cardWidth - 244) / 2, cardY + 44, 244, 58, '\u8fdb\u5165\u5173\u5361');
    }

    private drawFormalWinOverlay(graphics: Graphics, width: number): void {
        const settlement = this.formalSettlement ?? this.buildFormalRewardSettlement(getProgressionState().levelIndex);
        const cardWidth = Math.min(width - 72, 510);
        const cardHeight = 462;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 22;
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel('OverlayEyebrowLabel', '\u901a\u5173\u6210\u529f', -(cardWidth - 84) / 2, cardY + cardHeight - 46, cardWidth - 84, 24, 18, 24, true, new Color(141, 128, 111, 255));
        this.drawOverlayFlower(graphics, 0, cardY + cardHeight - 124, 132);
        this.setOverlayLabel('OverlayTitleLabel', '\u82b1\u82b1\u627e\u5168\u4e86', -(cardWidth - 72) / 2, cardY + cardHeight - 202, cardWidth - 72, 38, 30, 38, true, new Color(78, 62, 48, 255));
        this.setOverlayLabel('OverlayBodyLabel', settlement.chapterProgress, -(cardWidth - 86) / 2, cardY + cardHeight - 236, cardWidth - 86, 24, 18, 24, false, new Color(137, 121, 101, 255));

        const rewardPanelX = cardX + 42;
        const rewardPanelY = cardY + 112;
        const rewardPanelWidth = cardWidth - 84;
        const rewardPanelHeight = 94;
        graphics.fillColor = new Color(255, 248, 238, 238);
        graphics.roundRect(rewardPanelX, rewardPanelY, rewardPanelWidth, rewardPanelHeight, 24);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(231, 217, 197, 210);
        graphics.roundRect(rewardPanelX + 0.5, rewardPanelY + 0.5, rewardPanelWidth - 1, rewardPanelHeight - 1, 24);
        graphics.stroke();

        const chipGap = 12;
        const chipWidth = (rewardPanelWidth - 34 - chipGap * 2) / 3;
        const chipY = rewardPanelY + 16;
        this.drawRewardChip(graphics, 'OverlaySun', '\u9633\u5149\u5165\u5e93', `+${settlement.sunshine}`, rewardPanelX + 17, chipY, chipWidth, 62, new Color(255, 217, 93, 255));
        this.drawRewardChip(graphics, 'OverlayCoin', '\u91d1\u5e01', `+${settlement.coins}`, rewardPanelX + 17 + chipWidth + chipGap, chipY, chipWidth, 62, new Color(246, 178, 72, 255));
        this.drawRewardChip(
            graphics,
            'OverlayFlower',
            '\u82b1\u6735',
            `${settlement.flowersFound}/${settlement.flowersTotal}`,
            rewardPanelX + 17 + (chipWidth + chipGap) * 2,
            chipY,
            chipWidth,
            62,
            new Color(244, 142, 166, 255),
        );
        this.drawOverlayCta(graphics, cardX + 54, cardY + 34, cardWidth - 108, 52, this.getFormalWinCtaLabel());
    }

    private drawFailOverlay(graphics: Graphics, width: number): void {
        const cardWidth = Math.min(width - 84, 452);
        const cardHeight = 246;
        const cardX = -cardWidth / 2;
        const cardY = -cardHeight / 2 + 22;
        this.drawOverlayCard(graphics, cardX, cardY, cardWidth, cardHeight);

        this.setOverlayLabel('OverlayEyebrowLabel', '\u518d\u8bd5\u4e00\u6b21', -(cardWidth - 80) / 2, cardY + cardHeight - 44, cardWidth - 80, 24, 18, 24, true, new Color(141, 128, 111, 255));
        this.setOverlayLabel('OverlayTitleLabel', '\u6311\u6218\u5931\u8d25', -(cardWidth - 72) / 2, cardY + cardHeight - 92, cardWidth - 72, 38, 30, 38, true, new Color(78, 62, 48, 255));
        this.setOverlayLabel(
            'OverlayBodyLabel',
            '\u70b9\u51fb\u91cd\u5f00\u672c\u5173\uff0c\u4fdd\u7559\u89c4\u5219\u63d0\u793a\u7ee7\u7eed\u7ec3\u4e60\u3002',
            -(cardWidth - 86) / 2,
            cardY + 92,
            cardWidth - 86,
            42,
            20,
            28,
            false,
            new Color(117, 98, 77, 255),
        );
        this.drawOverlayCta(graphics, cardX + 54, cardY + 30, cardWidth - 108, 50, '\u91cd\u5f00\u672c\u5173');
    }

    private drawOverlayCard(graphics: Graphics, x: number, y: number, width: number, height: number): void {
        graphics.fillColor = new Color(92, 63, 38, 26);
        graphics.ellipse(x + width / 2, y - 10, width * 0.42, 16);
        graphics.fill();

        graphics.fillColor = new Color(255, 255, 252, 250);
        graphics.roundRect(x, y, width, height, 30);
        graphics.fill();
        graphics.lineWidth = 1.5;
        graphics.strokeColor = new Color(231, 217, 197, 238);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 30);
        graphics.stroke();

        graphics.fillColor = new Color(255, 248, 238, 150);
        graphics.circle(x + 38, y + height - 38, 13);
        graphics.fill();
        graphics.fillColor = new Color(245, 235, 221, 120);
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

    private drawOverlayCta(graphics: Graphics, x: number, y: number, width: number, height: number, label: string): void {
        graphics.fillColor = new Color(255, 212, 90, 255);
        graphics.roundRect(x, y, width, height, height / 2);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(242, 194, 72, 210);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, height / 2);
        graphics.stroke();
        this.setOverlayLabel('OverlayCtaLabel', label, x, y + 8, width, height - 16, 22, 28, true, new Color(255, 255, 255, 255));
    }

    private drawRewardChip(
        graphics: Graphics,
        key: 'OverlaySun' | 'OverlayCoin' | 'OverlayFlower',
        title: string,
        value: string,
        x: number,
        y: number,
        width: number,
        height: number,
        iconColor: Color,
    ): void {
        graphics.fillColor = new Color(255, 255, 252, 242);
        graphics.roundRect(x, y, width, height, 18);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(231, 217, 197, 190);
        graphics.roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 18);
        graphics.stroke();

        const iconX = x + 21;
        const iconY = y + height / 2;
        graphics.fillColor = iconColor;
        graphics.circle(iconX, iconY, 11);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 132);
        graphics.circle(iconX - 3, iconY + 4, 3.4);
        graphics.fill();

        this.setOverlayLabel(`${key}TitleLabel`, title, x + 36, y + height - 27, width - 42, 16, 12, 16, false, new Color(137, 121, 101, 255));
        this.setOverlayLabel(`${key}ValueLabel`, value, x + 36, y + 13, width - 42, 22, 18, 22, true, new Color(78, 62, 48, 255));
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
        OVERLAY_RUNTIME_LABEL_NAMES.forEach((name) => {
            const node = this.overlayRoot?.getChildByName(name);
            if (node) {
                node.active = false;
            }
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
        const progress = getProgressionState();
        return progress.levelIndex + 1 >= getMainLevelCount() ? '\u56de\u5230\u9996\u5173' : '\u4e0b\u4e00\u5173';
    }

}
