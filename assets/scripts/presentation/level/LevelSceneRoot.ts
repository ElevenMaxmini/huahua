import { _decorator, Camera, Color, Component, director, EventTouch, Graphics, Label, Node, UITransform, Vec3 } from 'cc';
import { BoardCellData } from '../../domain/board/BoardCell';
import { BoardModel } from '../../domain/board/BoardModel';
import { BoardRules } from '../../domain/board/BoardRules';
import { getLevelIndexInChapter, resolveChapterForLevelIndex } from '../../domain/chapter/ChapterDefinition';
import { TapIntentResolver } from '../../domain/input/TapIntentResolver';
import { getMainLevelDefinition, getTutorialLevelDefinition, LevelDefinition, toBoardDefinition } from '../../domain/level/LevelDefinition';
import { getEntryLevelRoute } from '../../domain/progression/LaunchFlow';
import {
    ActiveLevelRoute,
    getProgressionState,
    markTutorialCompleted,
    patchProgressionState,
    shouldForceGardenGuide,
} from '../../domain/progression/ProgressionState';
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
import { BoardParticleLayer } from '../board/BoardParticleLayer';
import { BoardView } from '../board/BoardView';

const { ccclass } = _decorator;

type OverlayState = 'none' | 'win' | 'fail' | 'tutorial-complete';

interface BoardHitCell {
    row: number;
    col: number;
}

interface TutorialRuntimeLayout {
    scale: number;
    headerTop: number;
    headerHeight: number;
    boardTop: number;
    boardWidth: number;
    boardHeight: number;
    boardCardWidth: number;
    boardCardHeight: number;
    skip: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    bubble: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    primaryButton: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

@ccclass('LevelSceneRoot')
export class LevelSceneRoot extends Component {
    private readonly maxLives = 3;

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
    private overlayState: OverlayState = 'none';
    private message = '';

    private singleTapTimer: any = null;
    private lastTap: { row: number; col: number; time: number } | null = null;
    private drag = {
        active: false,
        started: false,
        startCellKey: '',
        toggleToBlocked: false,
        visited: new Set<string>(),
    };

    onLoad(): void {
        this.cacheSceneRefs();
        this.applyRuntimeLayout();
        this.bindInput();

        if (!this.boardView || !this.boardLayerTransform) {
            return;
        }

        this.loadCurrentRoute();
    }

    onDestroy(): void {
        this.clearPendingSingleTap();
        this.unbindInput();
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

        this.applyCameraBackground();
        this.drawBackdrop(canvasWidth, canvasHeight);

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

        this.messageRoot?.setPosition(0, bottom + 238, 0);
        this.sunBottleRoot?.setPosition(0, bottom + 154, 0);
        this.toolBarRoot?.setPosition(0, bottom + 72, 0);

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
        this.styleLabel(this.remainLabel, isTutorial ? 18 : 18, isTutorial ? 28 : 24, true);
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
        const scale = canvasWidth / 390;
        const boardGap = cols <= 4 ? 9 : 7;
        const boardPad = 12;
        const contentWidth = 390 - 24 * 2;
        const maxBoardCardHeight = Math.max(292, Math.min(376, Math.floor(844 * 0.38)));
        const availableWidth = contentWidth - boardPad * 2;
        const availableHeight = maxBoardCardHeight - boardPad * 2;
        const cellSize = Math.floor(
            Math.min(
                (availableWidth - boardGap * Math.max(cols - 1, 0)) / cols,
                (availableHeight - boardGap * Math.max(rows - 1, 0)) / rows,
            ),
        );
        const boardWidth = cellSize * cols + boardGap * Math.max(cols - 1, 0);
        const boardHeight = cellSize * rows + boardGap * Math.max(rows - 1, 0);
        const boardCardWidth = boardWidth + boardPad * 2;
        const boardCardHeight = boardHeight + boardPad * 2;
        const headerHeight = 96;
        const footerSpace = 132;
        const verticalBlockHeight = (headerHeight + 48 + boardCardHeight + footerSpace) * scale;
        const headerTop = Math.max(104 * scale, Math.floor((canvasHeight - verticalBlockHeight) / 2));
        const boardTop = headerTop + (headerHeight + 48) * scale;
        const bubbleWidth = 250 * scale;
        const bubbleHeight = 52 * scale;
        const primaryButtonWidth = 126 * scale;
        const primaryButtonHeight = 40 * scale;
        const primaryButtonY = Math.min(
            canvasHeight - 70 * scale,
            Math.max(boardTop + boardHeight * scale + 68 * scale, Math.max(headerTop + 54 * scale, boardTop - bubbleHeight - 34 * scale) + bubbleHeight + 16 * scale),
        );

        return {
            scale,
            headerTop,
            headerHeight: headerHeight * scale,
            boardTop,
            boardWidth: boardWidth * scale,
            boardHeight: boardHeight * scale,
            boardCardWidth: boardCardWidth * scale,
            boardCardHeight: boardCardHeight * scale,
            skip: {
                x: (24 + 4) * scale,
                y: headerTop + 14 * scale,
                width: 88 * scale,
                height: 28 * scale,
            },
            bubble: {
                x: Math.max(20 * scale, Math.min(canvasWidth - bubbleWidth - 20 * scale, (canvasWidth - bubbleWidth) / 2)),
                y: Math.max(headerTop + 54 * scale, boardTop - bubbleHeight - 34 * scale),
                width: bubbleWidth,
                height: bubbleHeight,
            },
            primaryButton: {
                x: (canvasWidth - primaryButtonWidth) / 2,
                y: primaryButtonY,
                width: primaryButtonWidth,
                height: primaryButtonHeight,
            },
        };
    }

    private setNodeContentSize(node: Node | null, width: number, height: number): void {
        const transform = node?.getComponent(UITransform);
        transform?.setContentSize(width, height);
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

    private drawBackdrop(width: number, height: number): void {
        if (!this.bgRoot) {
            return;
        }

        const transform = this.bgRoot.getComponent(UITransform) ?? this.bgRoot.addComponent(UITransform);
        transform.setContentSize(width, height);

        const graphics = this.bgRoot.getComponent(Graphics) ?? this.bgRoot.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = new Color(255, 253, 248, 255);
        graphics.rect(-width / 2, -height / 2, width, height);
        graphics.fill();

        graphics.fillColor = new Color(250, 239, 224, 120);
        graphics.circle(-width * 0.32, height * 0.38, 64);
        graphics.fill();
        graphics.fillColor = new Color(255, 247, 232, 138);
        graphics.circle(width * 0.34, height * 0.32, 48);
        graphics.fill();
    }

    private drawHudPanels(): void {
        this.drawHeaderPanels();
        if (this.currentRoute?.source === 'tutorial') {
            return;
        }
        this.drawNodePanel(this.messageRoot, 430, 46, 18, new Color(255, 255, 255, 214), new Color(239, 224, 199, 210));
        this.drawNodePanel(this.sunBottleRoot, 192, 52, 18, new Color(255, 255, 255, 226), new Color(241, 218, 177, 220));
        this.drawNodePanel(this.toolBarRoot, 276, 54, 18, new Color(255, 255, 255, 212), new Color(232, 217, 194, 210));
    }

    private drawHeaderPanels(): void {
        if (!this.headerRoot) {
            return;
        }

        const graphics = this.headerRoot.getComponent(Graphics) ?? this.headerRoot.addComponent(Graphics);
        graphics.clear();

        if (this.currentRoute?.source === 'tutorial') {
            const canvasTransform = this.canvasNode?.getComponent(UITransform);
            const canvasWidth = canvasTransform?.contentSize.width ?? 720;
            const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
            const layout = this.currentLevel
                ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
                : null;
            if (!layout) {
                return;
            }
            const skipX = layout.skip.x + layout.skip.width / 2 - canvasWidth / 2;
            const skipY = layout.headerHeight / 2 - (layout.skip.y - layout.headerTop + layout.skip.height / 2);
            const bubbleX = layout.bubble.x + layout.bubble.width / 2 - canvasWidth / 2;
            const bubbleY = layout.headerHeight / 2 - (layout.bubble.y - layout.headerTop + layout.bubble.height / 2);
            const primaryButtonX = layout.primaryButton.x + layout.primaryButton.width / 2 - canvasWidth / 2;
            const primaryButtonY =
                layout.headerHeight / 2 - (layout.primaryButton.y - layout.headerTop + layout.primaryButton.height / 2);

            graphics.fillColor = new Color(244, 240, 232, 222);
            graphics.roundRect(skipX - layout.skip.width / 2, skipY - layout.skip.height / 2, layout.skip.width, layout.skip.height, 15);
            graphics.fill();
            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(230, 218, 198, 160);
            graphics.roundRect(skipX - layout.skip.width / 2, skipY - layout.skip.height / 2, layout.skip.width, layout.skip.height, 15);
            graphics.stroke();

            graphics.fillColor = new Color(255, 255, 255, 230);
            graphics.roundRect(
                bubbleX - layout.bubble.width / 2,
                bubbleY - layout.bubble.height / 2,
                layout.bubble.width,
                layout.bubble.height,
                22 * layout.scale,
            );
            graphics.fill();
            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(235, 222, 199, 174);
            graphics.roundRect(
                bubbleX - layout.bubble.width / 2,
                bubbleY - layout.bubble.height / 2,
                layout.bubble.width,
                layout.bubble.height,
                22 * layout.scale,
            );
            graphics.stroke();

            if (this.getCurrentTutorialStepConfig()?.primaryLabel) {
                graphics.fillColor = new Color(232, 164, 82, 255);
                graphics.roundRect(
                    primaryButtonX - layout.primaryButton.width / 2,
                    primaryButtonY - layout.primaryButton.height / 2,
                    layout.primaryButton.width,
                    layout.primaryButton.height,
                    20 * layout.scale,
                );
                graphics.fill();
                graphics.lineWidth = 1.2;
                graphics.strokeColor = new Color(214, 142, 58, 255);
                graphics.roundRect(
                    primaryButtonX - layout.primaryButton.width / 2,
                    primaryButtonY - layout.primaryButton.height / 2,
                    layout.primaryButton.width,
                    layout.primaryButton.height,
                    20 * layout.scale,
                );
                graphics.stroke();
            }
            return;
        }

        graphics.fillColor = new Color(255, 255, 255, 210);
        graphics.roundRect(-238, -76, 476, 42, 18);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(236, 218, 190, 180);
        graphics.roundRect(-238, -76, 476, 42, 18);
        graphics.stroke();

        graphics.fillColor = new Color(255, 248, 232, 232);
        graphics.roundRect(-96, -128, 192, 32, 16);
        graphics.fill();
        graphics.strokeColor = new Color(235, 206, 151, 210);
        graphics.roundRect(-96, -128, 192, 32, 16);
        graphics.stroke();
    }

    private drawNodePanel(
        node: Node | null,
        width: number,
        height: number,
        radius: number,
        fillColor: Color,
        strokeColor: Color,
    ): void {
        if (!node) {
            return;
        }

        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(width, height);

        const graphics = node.getComponent(Graphics) ?? node.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = fillColor;
        graphics.roundRect(-width / 2, -height / 2, width, height, radius);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = strokeColor;
        graphics.roundRect(-width / 2 + 0.5, -height / 2 + 0.5, width - 1, height - 1, radius);
        graphics.stroke();
    }

    private styleLabel(label: Label | null, fontSize: number, lineHeight: number, bold: boolean): void {
        if (!label) {
            return;
        }
        label.color = new Color(88, 71, 55, 255);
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
        if (!this.canvasNode) {
            return;
        }

        this.canvasNode.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.canvasNode.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.canvasNode.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.canvasNode.on(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    private unbindInput(): void {
        if (!this.canvasNode) {
            return;
        }

        this.canvasNode.off(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.canvasNode.off(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.canvasNode.off(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.canvasNode.off(Node.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    private loadCurrentRoute(): void {
        const progress = getProgressionState();
        const route = getEntryLevelRoute(progress);
        this.currentRoute = route;
        this.currentLevel =
            route.source === 'tutorial'
                ? getTutorialLevelDefinition(route.tutorialLevelIndex ?? 0)
                : getMainLevelDefinition(route.levelIndex);
        this.tutorialFlow = route.source === 'tutorial' ? createTutorialFlow(route.tutorialLevelIndex ?? 0) : null;
        this.boardModel = BoardModel.fromDefinition(toBoardDefinition(this.currentLevel));
        this.lives = this.maxLives;
        this.sunshine = 0;
        this.overlayState = 'none';
        this.applyRuntimeLayout();
        this.message =
            route.source === 'tutorial'
                ? '双击找到花花，点击标记 X。'
                : '点击标记 X，双击确认花花。';
        this.clearPendingSingleTap();
        this.lastTap = null;
        this.resetDrag();

        this.boardView?.bind(this.boardModel);
        this.boardView?.refresh();

        if (route.source === 'main') {
            this.playInitialSunReleases();
        }

        this.refreshBoardAndHud();
    }

    private onTouchStart(event: EventTouch): void {
        if (this.overlayState !== 'none' || !this.boardModel) {
            return;
        }

        const hit = this.findCellAtTouch(event);
        if (!hit) {
            return;
        }
        if (!this.isTutorialCellAllowed(hit.row, hit.col)) {
            return;
        }

        const cell = this.boardModel.getCell(hit.row, hit.col);
        if (cell.state === 'flower') {
            return;
        }

        this.drag.active = true;
        this.drag.started = false;
        this.drag.startCellKey = this.toCellKey(hit.row, hit.col);
        this.drag.toggleToBlocked = cell.state !== 'blocked';
        this.drag.visited.clear();
    }

    private onTouchMove(event: EventTouch): void {
        if (!this.drag.active || this.overlayState !== 'none' || !this.boardModel) {
            return;
        }

        const hit = this.findCellAtTouch(event);
        if (!hit) {
            return;
        }
        if (!this.isTutorialCellAllowed(hit.row, hit.col)) {
            return;
        }

        const currentKey = this.toCellKey(hit.row, hit.col);
        if (!this.drag.started && currentKey !== this.drag.startCellKey) {
            const [startRow, startCol] = this.drag.startCellKey.split(',').map((value) => Number(value));
            this.drag.started = true;
            this.clearPendingSingleTap();
            this.lastTap = null;
            this.drag.visited.add(this.drag.startCellKey);
            this.toggleBlocked(startRow, startCol, this.drag.toggleToBlocked, false);
        }

        if (this.drag.started && !this.drag.visited.has(currentKey)) {
            this.drag.visited.add(currentKey);
            this.toggleBlocked(hit.row, hit.col, this.drag.toggleToBlocked, false);
            this.message = '连续划动已标记 X。';
            this.refreshHud();
        }
    }

    private onTouchEnd(event: EventTouch): void {
        if (this.overlayState !== 'none') {
            this.handleOverlayTap();
            this.resetDrag();
            return;
        }

        if (this.isTutorialSkipHit(event)) {
            markTutorialCompleted();
            this.loadCurrentRoute();
            this.resetDrag();
            return;
        }

        if (this.getCurrentTutorialStepConfig()?.mode === 'confirm') {
            if (this.isTutorialPrimaryButtonHit(event)) {
                this.acknowledgeTutorialStep();
            }
            this.resetDrag();
            return;
        }

        const hit = this.findCellAtTouch(event);
        if (hit && this.drag.active && !this.drag.started) {
            this.processCellTap(hit.row, hit.col);
        }

        this.resetDrag();
    }

    private onTouchCancel(): void {
        this.resetDrag();
    }

    private isTutorialSkipHit(event: EventTouch): boolean {
        if (this.currentRoute?.source !== 'tutorial') {
            return false;
        }

        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        if (!canvasTransform) {
            return false;
        }

        const location = event.getUILocation();
        const canvasWidth = canvasTransform.contentSize.width;
        const canvasHeight = canvasTransform.contentSize.height;
        const layout = this.currentLevel
            ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
            : null;
        if (!layout) {
            return false;
        }

        const localX = location.x - canvasWidth / 2;
        const localY = location.y - canvasHeight / 2;
        const headerY = canvasHeight / 2 - layout.headerTop - layout.headerHeight / 2;
        const headerLocalX = localX;
        const headerLocalY = localY - headerY;

        const skipX = layout.skip.x + layout.skip.width / 2 - canvasWidth / 2;
        const skipY = layout.headerHeight / 2 - (layout.skip.y - layout.headerTop + layout.skip.height / 2);
        return (
            headerLocalX >= skipX - layout.skip.width / 2 &&
            headerLocalX <= skipX + layout.skip.width / 2 &&
            headerLocalY >= skipY - layout.skip.height / 2 &&
            headerLocalY <= skipY + layout.skip.height / 2
        );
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

        const location = event.getUILocation();
        const canvasWidth = canvasTransform.contentSize.width;
        const canvasHeight = canvasTransform.contentSize.height;
        const layout = this.currentLevel
            ? this.buildTutorialRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
            : null;
        if (!layout) {
            return false;
        }

        const localX = location.x - canvasWidth / 2;
        const localY = location.y - canvasHeight / 2;
        const headerY = canvasHeight / 2 - layout.headerTop - layout.headerHeight / 2;
        const headerLocalX = localX;
        const headerLocalY = localY - headerY;
        const buttonX = layout.primaryButton.x + layout.primaryButton.width / 2 - canvasWidth / 2;
        const buttonY = layout.headerHeight / 2 - (layout.primaryButton.y - layout.headerTop + layout.primaryButton.height / 2);

        return (
            headerLocalX >= buttonX - layout.primaryButton.width / 2 &&
            headerLocalX <= buttonX + layout.primaryButton.width / 2 &&
            headerLocalY >= buttonY - layout.primaryButton.height / 2 &&
            headerLocalY <= buttonY + layout.primaryButton.height / 2
        );
    }

    private processCellTap(row: number, col: number): void {
        if (!this.boardModel) {
            return;
        }
        if (!this.isTutorialCellAllowed(row, col)) {
            return;
        }

        const cell = this.boardModel.getCell(row, col);
        if (cell.state === 'flower') {
            return;
        }

        const tutorialStepConfig = this.getCurrentTutorialStepConfig();
        if (tutorialStepConfig?.mode === 'confirm') {
            this.acknowledgeTutorialStep();
            return;
        }
        if (tutorialStepConfig?.mode === 'block') {
            this.clearPendingSingleTap();
            this.lastTap = null;
            this.toggleBlocked(row, col);
            return;
        }

        const tutorialStepMode = this.tutorialFlow ? getTutorialStepMode(this.tutorialFlow.stepId) : null;
        const now = Date.now();
        const doubleTapWindowMs = TapIntentResolver.getDoubleTapWindowMs({ tutorialStepMode });
        const singleTapDelayMs = TapIntentResolver.getSingleTapDelayMs({
            tutorialStepMode,
            isSolutionCell: cell.isSolution,
        });

        if (
            this.lastTap &&
            this.lastTap.row === row &&
            this.lastTap.col === col &&
            now - this.lastTap.time <= Math.max(doubleTapWindowMs, singleTapDelayMs)
        ) {
            this.clearPendingSingleTap();
            this.lastTap = null;
            this.placeFlower(row, col);
            return;
        }

        this.lastTap = { row, col, time: now };
        this.scheduleSingleTap(row, col, singleTapDelayMs);
        this.refreshHud();
    }

    private scheduleSingleTap(row: number, col: number, delayMs: number): void {
        this.clearPendingSingleTap();
        this.singleTapTimer = setTimeout(() => {
            this.toggleBlocked(row, col);
            this.singleTapTimer = null;
            if (this.lastTap && this.lastTap.row === row && this.lastTap.col === col) {
                this.lastTap = null;
            }
        }, delayMs);
    }

    private clearPendingSingleTap(): void {
        if (!this.singleTapTimer) {
            return;
        }
        clearTimeout(this.singleTapTimer);
        this.singleTapTimer = null;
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
            this.message = nextBlocked ? '已标记 X。' : '已取消 X。';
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
            this.message = '这里没有花，已扣 1 心。';
            if (this.lives === 0) {
                this.overlayState = 'fail';
            }
            this.refreshBoardAndHud();
            return;
        }

        this.boardModel.setCellState(row, col, 'flower');
        this.message = '找到一朵花。';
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
                this.message = '教程 1 完成，进入教程 2。';
                this.loadCurrentRoute();
                return;
            }

            this.overlayState = 'tutorial-complete';
            this.refreshHud();
            return;
        }

        this.overlayState = 'win';

        const progress = getProgressionState();
        const chapter = resolveChapterForLevelIndex(progress.levelIndex);
        const levelIndexInChapter = getLevelIndexInChapter(progress.levelIndex);
        if (chapter && shouldForceGardenGuide(progress, chapter.id, levelIndexInChapter)) {
            patchProgressionState({ gardenGuideLevel5Shown: true });
        }

        this.refreshHud();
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
            patchProgressionState({
                currentPage: 'level',
                levelIndex: progress.levelIndex + 1,
                unlockedLevelCount: Math.max(progress.unlockedLevelCount, progress.levelIndex + 2),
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

        const point = event.getUILocation();
        const localPoint = this.boardLayerTransform.convertToNodeSpaceAR(new Vec3(point.x, point.y, 0));
        const layout = this.getBoardLayout();
        if (!layout) {
            return null;
        }

        for (let row = 0; row < this.boardModel.rows; row += 1) {
            for (let col = 0; col < this.boardModel.cols; col += 1) {
                const x = layout.startX + col * (layout.cellSize + layout.gap);
                const y = layout.startY - (row + 1) * layout.cellSize - row * layout.gap;
                if (
                    localPoint.x >= x &&
                    localPoint.x <= x + layout.cellSize &&
                    localPoint.y >= y &&
                    localPoint.y <= y + layout.cellSize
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

        const progress = getProgressionState();
        const chapter = resolveChapterForLevelIndex(progress.levelIndex);
        const remainingFlowers = Math.max(0, (this.currentLevel?.solution.flowers.length ?? 0) - this.boardModel.countFlowers());

        if (this.currentRoute.source === 'tutorial') {
            this.applyRuntimeLayout();
            const step = this.getCurrentTutorialStepConfig();
            this.headerLabel && (this.headerLabel.string = `教程 ${(this.currentRoute.tutorialLevelIndex ?? 0) + 1}/2`);
            this.chapterLabel && (this.chapterLabel.string = '跳过');
            this.ruleLabel && (this.ruleLabel.string = step?.bubbles.map((bubble) => bubble.text).join('\n') || this.message);
            if (this.remainLabel) {
                this.remainLabel.string = step?.primaryLabel ?? '';
                this.remainLabel.color = new Color(255, 255, 255, 255);
            }
        } else {
            this.headerLabel && (this.headerLabel.string = `第 ${progress.levelIndex + 1} 关`);
            this.chapterLabel && (this.chapterLabel.string = `${chapter?.name ?? '晨光小院'} / 正式关卡`);
            this.ruleLabel && (this.ruleLabel.string = '点击标记 X / 双击找到花花');
            this.remainLabel && (this.remainLabel.string = `剩余花朵 ${remainingFlowers}`);
        }

        this.bottleLabel && (this.bottleLabel.string = `阳光 ${this.sunshine}`);
        this.toolBarLabel && (this.toolBarLabel.string = `生命 ${this.renderLives()}`);
        this.messageLabel && (this.messageLabel.string = this.message);

        if (this.overlayRoot) {
            this.overlayRoot.active = this.overlayState !== 'none';
        }
        if (this.statusLabel) {
            this.statusLabel.string = this.getOverlayCopy();
        }
    }

    private getOverlayCopy(): string {
        switch (this.overlayState) {
            case 'fail':
                return '挑战失败\n点击任意位置重开本关';
            case 'tutorial-complete':
                return '教程完成\n点击进入第1关';
            case 'win':
                return '过关了\n点击进入下一关';
            default:
                return '';
        }
    }

    private renderLives(): string {
        return this.lives > 0 ? '♥'.repeat(this.lives) : '0';
    }

    private resetDrag(): void {
        this.drag.active = false;
        this.drag.started = false;
        this.drag.startCellKey = '';
        this.drag.toggleToBlocked = false;
        this.drag.visited.clear();
    }

    private toCellKey(row: number, col: number): string {
        return `${row},${col}`;
    }
}
