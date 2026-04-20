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

interface RectLayout {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface BoardRectLayout extends RectLayout {
    gap: number;
    cellSize: number;
}

interface FormalRuntimeLayout {
    scale: number;
    canvasWidth: number;
    canvasHeight: number;
    header: RectLayout;
    chapter: RectLayout;
    ruleStrip: RectLayout;
    remain: RectLayout;
    boardCard: RectLayout;
    board: BoardRectLayout;
    bottle: RectLayout;
    tools: RectLayout;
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
        const formalLayout =
            this.currentRoute?.source === 'main' && this.currentLevel
                ? this.buildFormalRuntimeLayout(canvasWidth, canvasHeight, this.currentLevel.board.rows, this.currentLevel.board.cols)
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
        } else if (formalLayout) {
            this.placeFullscreenHudRoot(this.headerRoot, canvasWidth, canvasHeight);
            this.placeFullscreenHudRoot(this.sunBottleRoot, canvasWidth, canvasHeight);
            this.placeFullscreenHudRoot(this.messageRoot, canvasWidth, canvasHeight);
            this.placeFullscreenHudRoot(this.toolBarRoot, canvasWidth, canvasHeight);
            this.positionLabelInCanvas(this.headerLabel, formalLayout.header, canvasWidth, canvasHeight, 0, 0);
            this.positionLabelInCanvas(this.chapterLabel, formalLayout.chapter, canvasWidth, canvasHeight, 0, 0);
            this.positionLabelInCanvas(this.ruleLabel, formalLayout.ruleStrip, canvasWidth, canvasHeight, 0, 0);
            this.positionLabelInCanvas(this.remainLabel, formalLayout.remain, canvasWidth, canvasHeight, 0, 0);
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

    private buildFormalRuntimeLayout(canvasWidth: number, canvasHeight: number, rows: number, cols: number): FormalRuntimeLayout {
        const baseWidth = 390;
        const baseHeight = 844;
        const scale = Math.min(canvasWidth / baseWidth, canvasHeight / baseHeight);
        const viewportWidth = baseWidth * scale;
        const viewportHeight = baseHeight * scale;
        const viewportLeft = (canvasWidth - viewportWidth) / 2;
        const viewportTop = (canvasHeight - viewportHeight) / 2;
        const unit = (value: number): number => value * scale;
        const rect = (x: number, y: number, width: number, height: number): RectLayout => ({
            x: viewportLeft + unit(x),
            y: viewportTop + unit(y),
            width: unit(width),
            height: unit(height),
        });

        const side = 18;
        const contentTop = 18;
        const contentBottom = baseHeight - 12;
        const contentWidth = baseWidth - side * 2;
        let y = contentTop;
        const header = { x: side, y, width: contentWidth, height: 42 };
        y += header.height + 8;
        const chapter = { x: side, y, width: contentWidth, height: 44 };
        y += chapter.height + 10;
        const ruleStrip = { x: side, y, width: contentWidth, height: 74 };
        y += ruleStrip.height + 8;
        const remain = { x: side, y, width: contentWidth, height: 24 };
        y += remain.height + 10;

        const bottle = { x: side, y: 0, width: contentWidth, height: 70 };
        const toolsHeight = 118;
        const boardCardY = y;
        const boardCardBottom = contentBottom - toolsHeight - bottle.height - 28;
        const boardCardHeight = Math.max(250, boardCardBottom - boardCardY);
        const boardCard = { x: side, y: boardCardY, width: contentWidth, height: boardCardHeight };
        bottle.y = boardCard.y + boardCard.height + 4;
        const tools = { x: side, y: bottle.y + bottle.height + 12, width: contentWidth, height: toolsHeight };

        const boardGap = cols <= 4 ? 9 : 7;
        const boardPad = 8;
        const availableWidth = boardCard.width - boardPad * 2;
        const availableHeight = boardCard.height - boardPad * 2;
        const cellSize = Math.floor(
            Math.min(
                (availableWidth - boardGap * Math.max(cols - 1, 0)) / cols,
                (availableHeight - boardGap * Math.max(rows - 1, 0)) / rows,
            ),
        );
        const boardWidth = cellSize * cols + boardGap * Math.max(cols - 1, 0);
        const boardHeight = cellSize * rows + boardGap * Math.max(rows - 1, 0);
        const boardX = boardCard.x + boardPad + (availableWidth - boardWidth) / 2;
        const boardY = boardCard.y + boardPad + (availableHeight - boardHeight) / 2;
        const board = rect(boardX, boardY, boardWidth, boardHeight) as BoardRectLayout;
        board.gap = unit(boardGap);
        board.cellSize = unit(cellSize);

        return {
            scale,
            canvasWidth,
            canvasHeight,
            header: rect(header.x, header.y, header.width, header.height),
            chapter: rect(chapter.x, chapter.y, chapter.width, chapter.height),
            ruleStrip: rect(ruleStrip.x, ruleStrip.y, ruleStrip.width, ruleStrip.height),
            remain: rect(remain.x, remain.y, remain.width, remain.height),
            boardCard: rect(boardCard.x, boardCard.y, boardCard.width, boardCard.height),
            board,
            bottle: rect(bottle.x, bottle.y, bottle.width, bottle.height),
            tools: rect(tools.x, tools.y, tools.width, tools.height),
        };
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
        if (this.currentRoute?.source === 'main' && this.currentLevel) {
            const canvasTransform = this.canvasNode?.getComponent(UITransform);
            const canvasWidth = canvasTransform?.contentSize.width ?? 720;
            const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
            const layout = this.buildFormalRuntimeLayout(
                canvasWidth,
                canvasHeight,
                this.currentLevel.board.rows,
                this.currentLevel.board.cols,
            );
            this.drawFormalBottomCards(layout);
            this.drawFormalTools(layout);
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

        if (this.currentRoute?.source === 'main' && this.currentLevel) {
            const canvasTransform = this.canvasNode?.getComponent(UITransform);
            const canvasWidth = canvasTransform?.contentSize.width ?? 720;
            const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
            const layout = this.buildFormalRuntimeLayout(
                canvasWidth,
                canvasHeight,
                this.currentLevel.board.rows,
                this.currentLevel.board.cols,
            );
            this.drawFormalHeader(graphics, layout);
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

    private drawFormalHeader(graphics: Graphics, layout: FormalRuntimeLayout): void {
        this.drawRoundRectScreen(
            graphics,
            layout.ruleStrip.x,
            layout.ruleStrip.y,
            layout.ruleStrip.width,
            layout.ruleStrip.height,
            22 * layout.scale,
            new Color(255, 255, 255, 218),
            new Color(235, 222, 199, 160),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        this.drawRoundRectScreen(
            graphics,
            layout.remain.x + (layout.remain.width - 112 * layout.scale) / 2,
            layout.remain.y - 2 * layout.scale,
            112 * layout.scale,
            28 * layout.scale,
            14 * layout.scale,
            new Color(255, 248, 232, 236),
            new Color(235, 206, 151, 190),
            layout.canvasWidth,
            layout.canvasHeight,
        );
    }

    private drawFormalBottomCards(layout: FormalRuntimeLayout): void {
        this.drawSunBottleCard(layout);
        this.drawTaskCard(layout);
    }

    private drawSunBottleCard(layout: FormalRuntimeLayout): void {
        if (!this.sunBottleRoot) {
            return;
        }
        const graphics = this.sunBottleRoot.getComponent(Graphics) ?? this.sunBottleRoot.addComponent(Graphics);
        graphics.clear();

        const gap = 12 * layout.scale;
        const cardWidth = (layout.bottle.width - gap) / 2;
        const cardHeight = 62 * layout.scale;
        const x = layout.bottle.x;
        const y = layout.bottle.y + 4 * layout.scale;
        this.drawRoundRectScreen(
            graphics,
            x,
            y,
            cardWidth,
            cardHeight,
            26 * layout.scale,
            new Color(255, 255, 255, 238),
            new Color(232, 216, 190, 166),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        this.drawSunBottleObject(
            graphics,
            x + 14 * layout.scale,
            y + 7 * layout.scale,
            36 * layout.scale,
            46 * layout.scale,
            this.sunshine,
            layout,
        );

        this.bottleLabel && (this.bottleLabel.string = '');
        this.setDynamicLabel(this.sunBottleRoot, 'BottleTitleRuntimeLabel', '阳光瓶', x + 56 * layout.scale, y + 9 * layout.scale, 72 * layout.scale, 18 * layout.scale, 13 * layout.scale, true, new Color(88, 71, 55, 255), layout);
        this.setDynamicLabel(this.sunBottleRoot, 'BottleValueRuntimeLabel', `x ${this.sunshine}`, x + 56 * layout.scale, y + 27 * layout.scale, 72 * layout.scale, 18 * layout.scale, 12 * layout.scale, true, new Color(227, 166, 43, 255), layout);
        this.setDynamicLabel(this.sunBottleRoot, 'BottleHintRuntimeLabel', '进入首页', x + 56 * layout.scale, y + 44 * layout.scale, 72 * layout.scale, 14 * layout.scale, 10 * layout.scale, false, new Color(137, 121, 101, 255), layout);
    }

    private drawTaskCard(layout: FormalRuntimeLayout): void {
        if (!this.messageRoot) {
            return;
        }
        const graphics = this.messageRoot.getComponent(Graphics) ?? this.messageRoot.addComponent(Graphics);
        graphics.clear();

        const gap = 12 * layout.scale;
        const cardWidth = (layout.bottle.width - gap) / 2;
        const cardHeight = 62 * layout.scale;
        const x = layout.bottle.x + cardWidth + gap;
        const y = layout.bottle.y + 4 * layout.scale;
        this.drawRoundRectScreen(
            graphics,
            x,
            y,
            cardWidth,
            cardHeight,
            26 * layout.scale,
            new Color(255, 255, 255, 238),
            new Color(232, 216, 190, 166),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        const badge = this.toLocalPoint(x + 29 * layout.scale, y + 30 * layout.scale, layout);
        graphics.fillColor = new Color(255, 243, 195, 255);
        graphics.circle(badge.x, badge.y, 17 * layout.scale);
        graphics.fill();
        this.setDynamicLabel(this.messageRoot, 'TaskBadgeRuntimeLabel', '任', x + 12 * layout.scale, y + 13 * layout.scale, 34 * layout.scale, 34 * layout.scale, 16 * layout.scale, true, new Color(211, 157, 21, 255), layout);
        this.setDynamicLabel(this.messageRoot, 'TaskTitleRuntimeLabel', '今日任务', x + 56 * layout.scale, y + 9 * layout.scale, 82 * layout.scale, 18 * layout.scale, 13 * layout.scale, true, new Color(88, 71, 55, 255), layout);
        this.setDynamicLabel(this.messageRoot, 'TaskProgressRuntimeLabel', '0/3已完成', x + 56 * layout.scale, y + 27 * layout.scale, 82 * layout.scale, 18 * layout.scale, 12 * layout.scale, true, new Color(88, 71, 55, 255), layout);
        this.setDynamicLabel(this.messageRoot, 'TaskHintRuntimeLabel', '通关 3 关 0/3', x + 56 * layout.scale, y + 44 * layout.scale, 92 * layout.scale, 14 * layout.scale, 10 * layout.scale, false, new Color(137, 121, 101, 255), layout);
    }

    private drawFormalTools(layout: FormalRuntimeLayout): void {
        if (!this.toolBarRoot) {
            return;
        }
        const graphics = this.toolBarRoot.getComponent(Graphics) ?? this.toolBarRoot.addComponent(Graphics);
        graphics.clear();
        const utilitySize = 54 * layout.scale;
        const buttonWidth = Math.min(86 * layout.scale, (layout.tools.width - utilitySize * 2 - 42 * layout.scale) / 2);
        const gap = (layout.tools.width - utilitySize * 2 - buttonWidth * 2) / 3;
        const startX = layout.tools.x;
        const topY = layout.tools.y;
        const revealX = startX + utilitySize + gap;
        const hintX = revealX + buttonWidth + gap;
        const coordX = hintX + buttonWidth + gap;

        this.toolBarLabel && (this.toolBarLabel.string = '');
        this.drawUtilityTool(graphics, this.toolBarRoot, 'Clear', 'clear', '清空', startX, topY + 8 * layout.scale, utilitySize, false, '', layout);
        this.drawCardTool(graphics, this.toolBarRoot, 'Reveal', 'reveal', '直显', '第4关解锁', '锁', revealX, topY, buttonWidth, layout);
        this.drawCardTool(graphics, this.toolBarRoot, 'Hint', 'hint', '灯泡', '排除提示', '3', hintX, topY, buttonWidth, layout);
        this.drawUtilityTool(graphics, this.toolBarRoot, 'Coord', 'coordinate', '坐标', coordX, topY + 8 * layout.scale, utilitySize, true, 'ON', layout);
    }

    private drawCardTool(
        graphics: Graphics,
        parent: Node,
        key: string,
        glyph: 'reveal' | 'hint',
        title: string,
        desc: string,
        badge: string,
        x: number,
        y: number,
        width: number,
        layout: FormalRuntimeLayout,
    ): void {
        const boxHeight = 64 * layout.scale;
        this.drawRoundRectScreen(
            graphics,
            x,
            y,
            width,
            boxHeight,
            20 * layout.scale,
            new Color(255, 255, 255, 240),
            new Color(225, 210, 188, 210),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        this.drawToolGlyph(graphics, glyph, x + (width - 42 * layout.scale) / 2, y + 8 * layout.scale, 42 * layout.scale, layout);
        this.drawRoundRectScreen(
            graphics,
            x + width / 2 - 20 * layout.scale,
            y + boxHeight - 12 * layout.scale,
            40 * layout.scale,
            16 * layout.scale,
            8 * layout.scale,
            new Color(20, 151, 255, 255),
            undefined,
            layout.canvasWidth,
            layout.canvasHeight,
        );
        this.setDynamicLabel(parent, `${key}BadgeRuntimeLabel`, badge, x + width / 2 - 20 * layout.scale, y + boxHeight - 12 * layout.scale, 40 * layout.scale, 16 * layout.scale, 10 * layout.scale, true, new Color(255, 255, 255, 255), layout);
        this.setDynamicLabel(parent, `${key}TitleRuntimeLabel`, title, x, y + boxHeight + 4 * layout.scale, width, 18 * layout.scale, 13 * layout.scale, true, new Color(81, 66, 53, 255), layout);
        this.setDynamicLabel(parent, `${key}DescRuntimeLabel`, desc, x, y + boxHeight + 22 * layout.scale, width, 14 * layout.scale, 10 * layout.scale, false, new Color(137, 121, 101, 255), layout);
    }

    private drawUtilityTool(
        graphics: Graphics,
        parent: Node,
        key: string,
        glyph: 'clear' | 'coordinate',
        title: string,
        x: number,
        y: number,
        size: number,
        active: boolean,
        switchText: string,
        layout: FormalRuntimeLayout,
    ): void {
        const center = this.toLocalPoint(x + size / 2, y + size / 2, layout);
        graphics.fillColor = active ? new Color(230, 242, 222, 255) : new Color(231, 234, 240, 255);
        graphics.circle(center.x, center.y, size / 2);
        graphics.fill();
        graphics.lineWidth = 1;
        graphics.strokeColor = active ? new Color(107, 159, 86, 148) : new Color(184, 190, 198, 184);
        graphics.circle(center.x, center.y, size / 2 - 0.5);
        graphics.stroke();
        this.drawToolGlyph(graphics, glyph, x + size * 0.18, y + size * 0.18, size * 0.64, layout, active);
        if (switchText) {
            this.drawRoundRectScreen(
                graphics,
                x + size * 0.5 - 13 * layout.scale,
                y + size - 8 * layout.scale,
                26 * layout.scale,
                14 * layout.scale,
                7 * layout.scale,
                active ? new Color(126, 199, 102, 255) : new Color(173, 180, 190, 255),
                undefined,
                layout.canvasWidth,
                layout.canvasHeight,
            );
            this.setDynamicLabel(parent, `${key}SwitchRuntimeLabel`, switchText, x + size * 0.5 - 13 * layout.scale, y + size - 8 * layout.scale, 26 * layout.scale, 14 * layout.scale, 8 * layout.scale, true, new Color(255, 255, 255, 255), layout);
        }
        this.setDynamicLabel(parent, `${key}TitleRuntimeLabel`, title, x - 4 * layout.scale, y + size + 8 * layout.scale, size + 8 * layout.scale, 18 * layout.scale, 12 * layout.scale, true, active ? new Color(84, 120, 68, 255) : new Color(105, 113, 123, 255), layout);
    }

    private drawSunBottleObject(
        graphics: Graphics,
        bottleX: number,
        bottleY: number,
        bottleWidth: number,
        bottleHeight: number,
        sunCount: number,
        layout: FormalRuntimeLayout,
    ): void {
        const capHeight = bottleHeight * 0.18;
        const neckWidth = bottleWidth * 0.5;
        const mouthWidth = bottleWidth * 0.72;
        const bodyX = bottleX + bottleWidth * 0.08;
        const bodyY = bottleY + bottleHeight * 0.27;
        const bodyWidth = bottleWidth * 0.84;
        const bodyHeight = bottleHeight * 0.73;
        const innerX = bodyX + bodyWidth * 0.1;
        const innerY = bodyY + bodyHeight * 0.08;
        const innerWidth = bodyWidth * 0.8;
        const innerHeight = bodyHeight * 0.84;
        const visibleSunCount = Math.min(6, Math.max(0, sunCount));
        const sunSpots = [
            { x: 0.28, y: 0.78 },
            { x: 0.63, y: 0.8 },
            { x: 0.47, y: 0.6 },
            { x: 0.24, y: 0.47 },
            { x: 0.69, y: 0.48 },
            { x: 0.48, y: 0.33 },
        ];
        const fillTopRect = (x: number, y: number, width: number, height: number, radius: number, color: Color): void => {
            this.drawRoundRectScreen(graphics, x, y, width, height, radius, color, undefined, layout.canvasWidth, layout.canvasHeight);
        };
        const strokeTopRect = (
            x: number,
            y: number,
            width: number,
            height: number,
            radius: number,
            color: Color,
            lineWidth: number,
        ): void => {
            const rect = this.screenRectToLocal(x, y, width, height, layout);
            graphics.lineWidth = lineWidth;
            graphics.strokeColor = color;
            graphics.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
            graphics.stroke();
        };
        const topToLocal = (x: number, y: number): { x: number; y: number } => this.toLocalPoint(x, y, layout);

        const shadow = topToLocal(bodyX + bodyWidth / 2, bodyY + bodyHeight + 4 * layout.scale);
        graphics.fillColor = new Color(0, 0, 0, 16);
        graphics.ellipse(shadow.x, shadow.y, bodyWidth * 0.34, bodyHeight * 0.07);
        graphics.fill();

        fillTopRect(bottleX + (bottleWidth - neckWidth) / 2, bottleY, neckWidth, capHeight * 0.45, capHeight * 0.22, new Color(153, 198, 162, 224));
        fillTopRect(bottleX + (bottleWidth - mouthWidth) / 2, bottleY + capHeight * 0.38, mouthWidth, capHeight * 0.5, capHeight * 0.24, new Color(236, 247, 239, 230));
        strokeTopRect(bottleX + (bottleWidth - neckWidth) / 2, bottleY, neckWidth, capHeight * 0.45, capHeight * 0.22, new Color(117, 170, 140, 184), 1.6 * layout.scale);
        strokeTopRect(bottleX + (bottleWidth - mouthWidth) / 2, bottleY + capHeight * 0.38, mouthWidth, capHeight * 0.5, capHeight * 0.24, new Color(181, 214, 189, 190), 1.2 * layout.scale);
        fillTopRect(bottleX + (bottleWidth - mouthWidth * 0.82) / 2, bottleY + capHeight * 0.48, mouthWidth * 0.82, capHeight * 0.18, capHeight * 0.08, new Color(255, 255, 255, 54));

        const connectorWidth = bottleWidth * 0.58;
        const connectorX = bottleX + (bottleWidth - connectorWidth) / 2;
        const connectorY = bottleY + capHeight * 0.72;
        const connectorHeight = bodyY + bodyHeight * 0.06 - connectorY;
        fillTopRect(connectorX, connectorY, connectorWidth, connectorHeight, capHeight * 0.24, new Color(240, 251, 245, 26));
        fillTopRect(connectorX + connectorWidth * 0.08, connectorY + 1 * layout.scale, connectorWidth * 0.84, connectorHeight - 2 * layout.scale, capHeight * 0.22, new Color(220, 244, 231, 16));
        strokeTopRect(connectorX, connectorY, connectorWidth, connectorHeight, capHeight * 0.24, new Color(152, 199, 170, 144), 1.35 * layout.scale);
        strokeTopRect(connectorX + 1.2 * layout.scale, connectorY + 1.2 * layout.scale, connectorWidth - 2.4 * layout.scale, connectorHeight - 2.4 * layout.scale, capHeight * 0.2, new Color(255, 255, 255, 46), 0.9 * layout.scale);

        fillTopRect(bodyX, bodyY, bodyWidth, bodyHeight, Math.min(14 * layout.scale, bodyWidth * 0.42), new Color(248, 255, 252, 26));
        fillTopRect(bodyX + bodyWidth * 0.06, bodyY + bodyHeight * 0.06, bodyWidth * 0.88, bodyHeight * 0.88, Math.min(12 * layout.scale, bodyWidth * 0.36), new Color(216, 244, 229, 18));
        strokeTopRect(bodyX, bodyY, bodyWidth, bodyHeight, Math.min(14 * layout.scale, bodyWidth * 0.42), new Color(124, 178, 147, 190), 2.1 * layout.scale);
        strokeTopRect(bodyX + 1.5 * layout.scale, bodyY + 1.5 * layout.scale, bodyWidth - 3 * layout.scale, bodyHeight - 3 * layout.scale, Math.min(13 * layout.scale, bodyWidth * 0.4), new Color(255, 255, 255, 70), 1 * layout.scale);

        graphics.lineWidth = 1.4 * layout.scale;
        graphics.strokeColor = new Color(182, 224, 197, 120);
        let start = topToLocal(bodyX + bodyWidth * 0.08, bodyY + bodyHeight * 0.08);
        let end = topToLocal(bodyX + bodyWidth * 0.08, bodyY + bodyHeight * 0.88);
        graphics.moveTo(start.x, start.y);
        graphics.lineTo(end.x, end.y);
        start = topToLocal(bodyX + bodyWidth * 0.92, bodyY + bodyHeight * 0.08);
        end = topToLocal(bodyX + bodyWidth * 0.92, bodyY + bodyHeight * 0.88);
        graphics.moveTo(start.x, start.y);
        graphics.lineTo(end.x, end.y);
        graphics.stroke();

        const now = Date.now();
        const bottleSunRadius = Math.max(3.2 * layout.scale, Math.min(4.8 * layout.scale, bottleWidth * 0.098));
        for (let index = 0; index < visibleSunCount; index += 1) {
            const spot = sunSpots[index];
            const center = this.toLocalPoint(innerX + innerWidth * spot.x, innerY + innerHeight * spot.y, layout);
            const pulse = 0.96 + Math.sin(now / 520 + index * 1.27) * 0.045;
            this.drawMiniSunshineGlyph(graphics, center.x, center.y, bottleSunRadius * pulse, now / 2200 + index * 0.72);
        }

        fillTopRect(bodyX + bodyWidth * 0.1, bodyY + bodyHeight * 0.09, Math.max(2.2 * layout.scale, bodyWidth * 0.12), bodyHeight * 0.7, 2 * layout.scale, new Color(255, 255, 255, 72));
        fillTopRect(bodyX + bodyWidth * 0.3, bodyY + bodyHeight * 0.16, Math.max(1.2 * layout.scale, bodyWidth * 0.055), bodyHeight * 0.56, 1 * layout.scale, new Color(255, 255, 255, 24));
        fillTopRect(bodyX + bodyWidth * 0.55, bodyY + bodyHeight * 0.62, bodyWidth * 0.16, bodyHeight * 0.08, 3 * layout.scale, new Color(255, 255, 255, 18));
        strokeTopRect(innerX + 1 * layout.scale, innerY + 1 * layout.scale, innerWidth - 2 * layout.scale, innerHeight - 2 * layout.scale, Math.min(12 * layout.scale, innerWidth * 0.38), new Color(255, 255, 255, 32), 1 * layout.scale);
    }

    private drawToolGlyph(
        graphics: Graphics,
        type: 'clear' | 'reveal' | 'hint' | 'coordinate',
        x: number,
        y: number,
        size: number,
        layout: FormalRuntimeLayout,
        active = false,
    ): void {
        if (type === 'reveal') {
            this.drawFlowerGlyph(graphics, x + size * 0.5, y + size * 0.52, size * 0.92, layout);
            const plus = this.toLocalPoint(x + size * 0.77, y + size * 0.72, layout);
            graphics.lineWidth = 1.8 * layout.scale;
            graphics.strokeColor = new Color(255, 255, 255, 255);
            graphics.moveTo(plus.x, plus.y - size * 0.07);
            graphics.lineTo(plus.x, plus.y + size * 0.07);
            graphics.moveTo(plus.x - size * 0.08, plus.y);
            graphics.lineTo(plus.x + size * 0.08, plus.y);
            graphics.stroke();
            return;
        }
        if (type === 'hint') {
            this.drawHintGlyph(graphics, x + size * 0.5, y + size * 0.5, size, layout);
            return;
        }
        if (type === 'coordinate') {
            const center = this.toLocalPoint(x + size * 0.5, y + size * 0.5, layout);
            this.drawCoordinateGlyph(graphics, center.x, center.y, size * 0.86, active ? new Color(96, 142, 79, 255) : new Color(88, 100, 116, 255), new Color(241, 252, 236, 228), layout);
            return;
        }

        const center = this.toLocalPoint(x + size * 0.5, y + size * 0.5, layout);
        this.drawEraseGlyph(graphics, center.x, center.y, size * 0.82, new Color(103, 115, 137, 255), new Color(244, 248, 255, 214), layout);
    }

    private drawFlowerGlyph(graphics: Graphics, centerScreenX: number, centerScreenY: number, size: number, layout: FormalRuntimeLayout): void {
        const center = this.toLocalPoint(centerScreenX, centerScreenY, layout);
        const petalOrbit = size * 0.22;
        const petalLength = size * 0.17;
        const petalWidth = size * 0.095;
        for (let index = 0; index < 9; index += 1) {
            const angle = (Math.PI * 2 * index) / 9 - Math.PI * 0.5;
            const px = center.x + Math.cos(angle) * petalOrbit;
            const py = center.y + Math.sin(angle) * petalOrbit;
            graphics.fillColor = index % 2 === 0 ? new Color(255, 216, 78, 255) : new Color(255, 184, 61, 255);
            graphics.ellipse(px, py, petalLength * 0.72, petalWidth);
            graphics.fill();
            graphics.strokeColor = new Color(216, 135, 32, 255);
            graphics.lineWidth = Math.max(0.7 * layout.scale, size * 0.022);
            graphics.ellipse(px, py, petalLength * 0.72, petalWidth);
            graphics.stroke();
        }
        graphics.fillColor = new Color(110, 59, 30, 255);
        graphics.circle(center.x, center.y, size * 0.19);
        graphics.fill();
        graphics.strokeColor = new Color(93, 50, 27, 255);
        graphics.lineWidth = Math.max(1.1 * layout.scale, size * 0.03);
        graphics.circle(center.x, center.y, size * 0.19);
        graphics.stroke();
        graphics.fillColor = new Color(166, 100, 44, 255);
        graphics.circle(center.x, center.y, size * 0.145);
        graphics.fill();
        graphics.fillColor = new Color(255, 218, 150, 64);
        graphics.ellipse(center.x, center.y + size * 0.055, size * 0.11, size * 0.045);
        graphics.fill();
        graphics.fillColor = new Color(47, 36, 24, 255);
        graphics.ellipse(center.x - size * 0.06, center.y + size * 0.03, size * 0.02, size * 0.026);
        graphics.fill();
        graphics.ellipse(center.x + size * 0.06, center.y + size * 0.03, size * 0.02, size * 0.026);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 255);
        graphics.circle(center.x - size * 0.05, center.y + size * 0.05, size * 0.01);
        graphics.fill();
        graphics.circle(center.x + size * 0.05, center.y + size * 0.05, size * 0.01);
        graphics.fill();
        graphics.lineWidth = Math.max(0.9 * layout.scale, size * 0.022);
        graphics.strokeColor = new Color(47, 36, 24, 255);
        graphics.arc(center.x, center.y - size * 0.04, size * 0.05, Math.PI + 0.2, Math.PI * 2 - 0.2, false);
        graphics.stroke();
    }

    private drawHintGlyph(graphics: Graphics, centerScreenX: number, centerScreenY: number, size: number, layout: FormalRuntimeLayout): void {
        const center = this.toLocalPoint(centerScreenX, centerScreenY, layout);
        const bulbRadius = size * 0.19;
        const bulbCenterY = center.y + size * 0.02;
        const neckTop = center.y - size * 0.08;
        const baseTop = center.y - size * 0.24;
        graphics.fillColor = new Color(255, 243, 176, 255);
        graphics.strokeColor = new Color(122, 74, 0, 255);
        graphics.lineWidth = 2.1 * layout.scale;
        graphics.circle(center.x, bulbCenterY, bulbRadius);
        graphics.fill();
        graphics.stroke();
        graphics.fillColor = new Color(255, 255, 255, 92);
        graphics.ellipse(center.x - size * 0.08, center.y - size * 0.02, size * 0.07, size * 0.11);
        graphics.fill();
        graphics.fillColor = new Color(255, 231, 126, 255);
        graphics.moveTo(center.x - size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.05, baseTop);
        graphics.lineTo(center.x - size * 0.05, baseTop);
        graphics.close();
        graphics.fill();
        graphics.lineWidth = 1.9 * layout.scale;
        graphics.strokeColor = new Color(122, 74, 0, 255);
        graphics.moveTo(center.x - size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.08, neckTop);
        graphics.lineTo(center.x + size * 0.05, baseTop);
        graphics.lineTo(center.x - size * 0.05, baseTop);
        graphics.close();
        graphics.stroke();
        graphics.lineWidth = 1.7 * layout.scale;
        graphics.moveTo(center.x - size * 0.07, center.y - size * 0.26);
        graphics.lineTo(center.x + size * 0.07, center.y - size * 0.26);
        graphics.moveTo(center.x - size * 0.05, center.y - size * 0.34);
        graphics.lineTo(center.x + size * 0.05, center.y - size * 0.34);
        graphics.stroke();
        graphics.lineWidth = 1.8 * layout.scale;
        graphics.strokeColor = new Color(157, 110, 0, 255);
        graphics.moveTo(center.x - size * 0.06, center.y - size * 0.02);
        graphics.lineTo(center.x, center.y - size * 0.1);
        graphics.lineTo(center.x + size * 0.06, center.y - size * 0.02);
        graphics.stroke();
        graphics.strokeColor = new Color(255, 255, 255, 255);
        graphics.lineWidth = 2 * layout.scale;
        graphics.moveTo(center.x, center.y + size * 0.32);
        graphics.lineTo(center.x, center.y + size * 0.4);
        graphics.moveTo(center.x - size * 0.2, center.y + size * 0.22);
        graphics.lineTo(center.x - size * 0.28, center.y + size * 0.3);
        graphics.moveTo(center.x + size * 0.2, center.y + size * 0.22);
        graphics.lineTo(center.x + size * 0.28, center.y + size * 0.3);
        graphics.stroke();
    }

    private drawMiniSun(graphics: Graphics, centerX: number, centerY: number, radius: number): void {
        this.drawMiniSunshineGlyph(graphics, centerX, centerY, radius, Date.now() / 2200);
    }

    private drawEraseGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        stroke: Color,
        highlight: Color,
        layout: FormalRuntimeLayout,
    ): void {
        const cellSize = size * 0.5;
        const cellX = centerX - size * 0.34;
        const cellY = centerY + size * 0.18;
        const eraserWidth = size * 0.5;
        const eraserHeight = size * 0.24;
        const angle = -Math.PI / 5.4;
        const eraserCenterX = centerX + size * 0.13;
        const eraserCenterY = centerY - size * 0.16;
        const halfWidth = eraserWidth / 2;
        const halfHeight = eraserHeight / 2;
        const frontCut = eraserWidth * 0.22;
        const rotatePoint = (px: number, py: number): { x: number; y: number } => ({
            x: eraserCenterX + px * Math.cos(angle) - py * Math.sin(angle),
            y: eraserCenterY + px * Math.sin(angle) + py * Math.cos(angle),
        });
        const points = [
            rotatePoint(-halfWidth, -halfHeight * 0.7),
            rotatePoint(halfWidth - frontCut, -halfHeight),
            rotatePoint(halfWidth, 0),
            rotatePoint(halfWidth - frontCut, halfHeight),
            rotatePoint(-halfWidth, halfHeight * 0.7),
            rotatePoint(-halfWidth + eraserWidth * 0.16, 0),
        ];
        const drawMark = (markX: number, markY: number, markSize: number, color: Color, lineWidth: number): void => {
            graphics.lineWidth = lineWidth * layout.scale;
            graphics.strokeColor = color;
            graphics.moveTo(markX - markSize, markY - markSize);
            graphics.lineTo(markX + markSize, markY + markSize);
            graphics.moveTo(markX + markSize, markY - markSize);
            graphics.lineTo(markX - markSize, markY + markSize);
            graphics.stroke();
        };
        const drawBrokenMark = (markX: number, markY: number, markSize: number, color: Color, lineWidth: number): void => {
            graphics.lineWidth = lineWidth * layout.scale;
            graphics.strokeColor = color;
            graphics.moveTo(markX - markSize, markY - markSize);
            graphics.lineTo(markX - markSize * 0.18, markY - markSize * 0.18);
            graphics.moveTo(markX + markSize * 0.28, markY + markSize * 0.28);
            graphics.lineTo(markX + markSize * 0.78, markY + markSize * 0.78);
            graphics.moveTo(markX + markSize, markY - markSize);
            graphics.lineTo(markX + markSize * 0.4, markY - markSize * 0.4);
            graphics.moveTo(markX - markSize * 0.74, markY + markSize * 0.74);
            graphics.lineTo(markX - markSize * 0.34, markY + markSize * 0.34);
            graphics.stroke();
        };

        graphics.fillColor = new Color(244, 248, 255, 255);
        graphics.roundRect(cellX, cellY - cellSize, cellSize, cellSize, size * 0.08);
        graphics.fill();
        graphics.lineWidth = 2 * layout.scale;
        graphics.strokeColor = new Color(166, 177, 194, 255);
        graphics.roundRect(cellX, cellY - cellSize, cellSize, cellSize, size * 0.08);
        graphics.stroke();
        drawMark(cellX + cellSize * 0.3, cellY - cellSize * 0.28, size * 0.07, new Color(159, 169, 184, 215), 1.9);
        drawMark(cellX + cellSize * 0.69, cellY - cellSize * 0.33, size * 0.055, new Color(170, 179, 193, 180), 1.6);
        drawMark(cellX + cellSize * 0.42, cellY - cellSize * 0.69, size * 0.06, new Color(171, 181, 196, 175), 1.6);
        drawBrokenMark(cellX + cellSize * 0.57, cellY - cellSize * 0.58, size * 0.078, new Color(126, 139, 158, 255), 2.6);

        graphics.lineWidth = 5 * layout.scale;
        graphics.strokeColor = new Color(244, 248, 255, 235);
        graphics.moveTo(cellX + cellSize * 0.63, cellY - cellSize * 0.72);
        graphics.lineTo(cellX + cellSize * 0.9, cellY - cellSize * 0.5);
        graphics.stroke();
        graphics.lineWidth = 2.3 * layout.scale;
        graphics.strokeColor = new Color(224, 232, 241, 220);
        graphics.moveTo(cellX + cellSize * 0.65, cellY - cellSize * 0.76);
        graphics.lineTo(cellX + cellSize * 0.93, cellY - cellSize * 0.54);
        graphics.stroke();

        graphics.fillColor = new Color(246, 227, 197, 255);
        graphics.moveTo(points[0].x, points[0].y);
        for (let index = 1; index < points.length; index += 1) {
            graphics.lineTo(points[index].x, points[index].y);
        }
        graphics.close();
        graphics.fill();
        graphics.lineWidth = 2.2 * layout.scale;
        graphics.strokeColor = stroke;
        graphics.moveTo(points[0].x, points[0].y);
        for (let index = 1; index < points.length; index += 1) {
            graphics.lineTo(points[index].x, points[index].y);
        }
        graphics.close();
        graphics.stroke();

        const colorBandStart = rotatePoint(halfWidth - frontCut - eraserWidth * 0.18, -halfHeight);
        const colorBandEnd = rotatePoint(halfWidth - frontCut - eraserWidth * 0.18, halfHeight);
        graphics.fillColor = new Color(255, 198, 182, 255);
        graphics.moveTo(points[1].x, points[1].y);
        graphics.lineTo(points[2].x, points[2].y);
        graphics.lineTo(points[3].x, points[3].y);
        graphics.lineTo(colorBandEnd.x, colorBandEnd.y);
        graphics.lineTo(colorBandStart.x, colorBandStart.y);
        graphics.close();
        graphics.fill();

        graphics.lineWidth = 1.3 * layout.scale;
        graphics.strokeColor = highlight;
        const shineStart = rotatePoint(-eraserWidth * 0.18, -eraserHeight * 0.16);
        const shineEnd = rotatePoint(eraserWidth * 0.1, -eraserHeight * 0.16);
        graphics.moveTo(shineStart.x, shineStart.y);
        graphics.lineTo(shineEnd.x, shineEnd.y);
        graphics.stroke();
        graphics.fillColor = new Color(236, 241, 247, 255);
        graphics.circle(centerX + size * 0.18, centerY + size * 0.22, size * 0.05);
        graphics.fill();
        graphics.circle(centerX + size * 0.05, centerY + size * 0.28, size * 0.038);
        graphics.fill();
    }

    private drawCoordinateGlyph(
        graphics: Graphics,
        centerX: number,
        centerY: number,
        size: number,
        stroke: Color,
        highlight: Color,
        layout: FormalRuntimeLayout,
    ): void {
        const left = centerX - size * 0.28;
        const top = centerY - size * 0.28;
        const grid = size * 0.56;
        graphics.fillColor = new Color(245, 252, 241, 82);
        graphics.roundRect(left, top, grid, grid, size * 0.05);
        graphics.fill();
        graphics.lineWidth = 3.3 * layout.scale;
        graphics.strokeColor = highlight;
        graphics.roundRect(left, top, grid, grid, size * 0.05);
        graphics.stroke();
        graphics.moveTo(left + grid / 3, top);
        graphics.lineTo(left + grid / 3, top + grid);
        graphics.moveTo(left + (grid / 3) * 2, top);
        graphics.lineTo(left + (grid / 3) * 2, top + grid);
        graphics.moveTo(left, top + grid / 3);
        graphics.lineTo(left + grid, top + grid / 3);
        graphics.moveTo(left, top + (grid / 3) * 2);
        graphics.lineTo(left + grid, top + (grid / 3) * 2);
        graphics.stroke();

        graphics.lineWidth = 2.15 * layout.scale;
        graphics.strokeColor = stroke;
        graphics.roundRect(left, top, grid, grid, size * 0.05);
        graphics.stroke();
        graphics.lineWidth = 1.7 * layout.scale;
        graphics.moveTo(left + grid / 3, top);
        graphics.lineTo(left + grid / 3, top + grid);
        graphics.moveTo(left + (grid / 3) * 2, top);
        graphics.lineTo(left + (grid / 3) * 2, top + grid);
        graphics.moveTo(left, top + grid / 3);
        graphics.lineTo(left + grid, top + grid / 3);
        graphics.moveTo(left, top + (grid / 3) * 2);
        graphics.lineTo(left + grid, top + (grid / 3) * 2);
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
            this.drawSunRayGlyph(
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
        graphics.fillColor = new Color(255, 246, 171, 242);
        graphics.circle(centerX, centerY, radius * 0.88);
        graphics.fill();
        graphics.fillColor = new Color(255, 213, 83, 255);
        graphics.circle(centerX, centerY, radius * 0.94);
        graphics.fill();
        graphics.fillColor = new Color(255, 231, 122, 210);
        graphics.circle(centerX, centerY, radius * 0.68);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 88);
        graphics.circle(centerX - radius * 0.22, centerY - radius * 0.22, radius * 0.17);
        graphics.fill();
        graphics.fillColor = new Color(255, 255, 255, 42);
        graphics.circle(centerX - radius * 0.05, centerY - radius * 0.03, radius * 0.09);
        graphics.fill();
    }

    private drawSunRayGlyph(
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

    private drawRoundRectScreen(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fillColor: Color,
        strokeColor: Color | undefined,
        canvasWidth: number,
        canvasHeight: number,
        lineWidth = 1,
    ): void {
        const rect = this.screenRectToLocal(x, y, width, height, { canvasWidth, canvasHeight } as FormalRuntimeLayout);
        graphics.fillColor = fillColor;
        graphics.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
        graphics.fill();
        if (strokeColor) {
            graphics.lineWidth = lineWidth;
            graphics.strokeColor = strokeColor;
            graphics.roundRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1, radius);
            graphics.stroke();
        }
    }

    private screenRectToLocal(
        x: number,
        y: number,
        width: number,
        height: number,
        layout: Pick<FormalRuntimeLayout, 'canvasWidth' | 'canvasHeight'>,
    ): RectLayout {
        return {
            x: x - layout.canvasWidth / 2,
            y: layout.canvasHeight / 2 - y - height,
            width,
            height,
        };
    }

    private toLocalPoint(x: number, y: number, layout: Pick<FormalRuntimeLayout, 'canvasWidth' | 'canvasHeight'>): { x: number; y: number } {
        return {
            x: x - layout.canvasWidth / 2,
            y: layout.canvasHeight / 2 - y,
        };
    }

    private setDynamicLabel(
        parent: Node,
        name: string,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fontSize: number,
        bold: boolean,
        color: Color,
        layout: FormalRuntimeLayout,
    ): Label {
        const label = this.ensureLabelNode(parent, name);
        label.string = text;
        label.fontSize = Math.max(8, fontSize);
        label.lineHeight = Math.max(10, height);
        label.isBold = bold;
        label.color = color;
        label.node.active = true;
        label.node.setPosition(x + width / 2 - layout.canvasWidth / 2, layout.canvasHeight / 2 - y - height / 2, 0);
        label.node.getComponent(UITransform)?.setContentSize(width, height);
        return label;
    }

    private ensureChildNode(parent: Node, name: string): Node {
        const existing = parent.getChildByName(name);
        if (existing) {
            return existing;
        }
        const node = new Node(name);
        node.addComponent(UITransform);
        parent.addChild(node);
        return node;
    }

    private ensureLabelNode(parent: Node, name: string): Label {
        const node = this.ensureChildNode(parent, name);
        return node.getComponent(Label) ?? node.addComponent(Label);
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
            this.applyRuntimeLayout();
            this.headerLabel && (this.headerLabel.string = `第 ${progress.levelIndex + 1} 关`);
            this.chapterLabel && (this.chapterLabel.string = `${chapter?.name ?? '晨光小院'} / 正式关卡`);
            this.ruleLabel && (this.ruleLabel.string = '每种颜色 1 朵  ·  每行每列 1 朵  ·  花花不相邻');
            this.remainLabel && (this.remainLabel.string = `剩余花朵 ${remainingFlowers}`);
            this.bottleLabel && (this.bottleLabel.string = '');
            this.toolBarLabel && (this.toolBarLabel.string = '');
            this.messageLabel && (this.messageLabel.string = '');
            return;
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
