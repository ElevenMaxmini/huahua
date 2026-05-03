import { EventTouch } from 'cc';
import { TapIntentResolver, TutorialStepMode } from '../domain/input/TapIntentResolver';

export interface LevelInputCellHit {
    row: number;
    col: number;
}

export interface LevelInputCellSnapshot {
    state: 'empty' | 'blocked' | 'flower';
    isSolution: boolean;
}

export interface LevelInputDelegate {
    hasBoard(): boolean;
    isOverlayActive(): boolean;
    handleOverlayTap(event?: EventTouch): void;
    handleHudTap(event: EventTouch): boolean;
    isTutorialSkipHit(event: EventTouch): boolean;
    handleTutorialSkip(): void;
    isTutorialPrimaryButtonHit(event: EventTouch): boolean;
    getTutorialInteractionMode(): 'place' | 'block' | 'confirm' | 'free' | null;
    acknowledgeTutorialStep(): void;
    findCellAtTouch(event: EventTouch): LevelInputCellHit | null;
    isCellAllowed(row: number, col: number): boolean;
    getCellSnapshot(row: number, col: number): LevelInputCellSnapshot;
    getTutorialStepMode(): TutorialStepMode | null;
    toggleBlocked(row: number, col: number, forcedValue?: boolean, updateMessage?: boolean): void;
    placeFlower(row: number, col: number): void;
    setMessage(message: string): void;
    refreshHud(): void;
}

interface LevelDragState {
    active: boolean;
    started: boolean;
    startCellKey: string;
    lastCellKey: string;
    startPoint: { x: number; y: number } | null;
    toggleToBlocked: boolean;
    visited: Set<string>;
}

export class LevelInputController {
    private static readonly DRAG_START_DISTANCE_PX = 22;
    private singleTapTimer: ReturnType<typeof setTimeout> | null = null;
    private lastTap: { row: number; col: number; time: number } | null = null;
    private drag: LevelDragState = {
        active: false,
        started: false,
        startCellKey: '',
        lastCellKey: '',
        startPoint: null,
        toggleToBlocked: false,
        visited: new Set<string>(),
    };

    public constructor(private readonly delegate: LevelInputDelegate) {}

    public dispose(): void {
        this.clearPendingSingleTap();
        this.resetDrag();
    }

    public onTouchStart(event: EventTouch): void {
        if (this.delegate.isOverlayActive() || !this.delegate.hasBoard()) {
            return;
        }

        const hit = this.delegate.findCellAtTouch(event);
        if (!hit || !this.delegate.isCellAllowed(hit.row, hit.col)) {
            return;
        }

        const cell = this.delegate.getCellSnapshot(hit.row, hit.col);
        if (cell.state === 'flower') {
            return;
        }

        this.drag.active = true;
        this.drag.started = false;
        this.drag.startCellKey = this.toCellKey(hit.row, hit.col);
        this.drag.lastCellKey = this.drag.startCellKey;
        this.drag.startPoint = this.getTouchPoint(event);
        this.drag.toggleToBlocked = cell.state !== 'blocked';
        this.drag.visited.clear();
    }

    public onTouchMove(event: EventTouch): void {
        if (!this.drag.active || this.delegate.isOverlayActive() || !this.delegate.hasBoard()) {
            return;
        }

        const hit = this.delegate.findCellAtTouch(event);
        if (!hit || !this.delegate.isCellAllowed(hit.row, hit.col)) {
            return;
        }

        const currentKey = this.toCellKey(hit.row, hit.col);
        if (
            !this.drag.started &&
            currentKey !== this.drag.startCellKey &&
            this.hasMovedBeyondDragThreshold(event)
        ) {
            const [startRow, startCol] = this.drag.startCellKey.split(',').map((value) => Number(value));
            this.drag.started = true;
            this.clearPendingSingleTap();
            this.lastTap = null;
            this.drag.visited.add(this.drag.startCellKey);
            this.delegate.toggleBlocked(startRow, startCol, this.drag.toggleToBlocked, false);
            this.drag.lastCellKey = this.drag.startCellKey;
        }

        if (this.drag.started && !this.drag.visited.has(currentKey)) {
            if (!this.isAdjacentToLastDragCell(hit.row, hit.col)) {
                return;
            }
            this.drag.visited.add(currentKey);
            this.drag.lastCellKey = currentKey;
            this.delegate.toggleBlocked(hit.row, hit.col, this.drag.toggleToBlocked, false);
            this.delegate.setMessage('\u8fde\u7eed\u5212\u52a8\u5df2\u6807\u8bb0 X\u3002');
            this.delegate.refreshHud();
        }
    }

    public onTouchEnd(event: EventTouch): void {
        if (this.delegate.isOverlayActive()) {
            this.delegate.handleOverlayTap(event);
            this.resetDrag();
            return;
        }

        if (this.delegate.isTutorialSkipHit(event)) {
            this.delegate.handleTutorialSkip();
            this.resetDrag();
            return;
        }

        if (this.delegate.handleHudTap(event)) {
            this.resetDrag();
            return;
        }

        if (this.delegate.getTutorialInteractionMode() === 'confirm') {
            if (this.delegate.isTutorialPrimaryButtonHit(event)) {
                this.delegate.acknowledgeTutorialStep();
            }
            this.resetDrag();
            return;
        }

        const hit = this.delegate.findCellAtTouch(event);
        if (hit && !this.drag.started) {
            this.processCellTap(hit.row, hit.col);
        }

        this.resetDrag();
    }

    public onTouchCancel(): void {
        this.resetDrag();
    }

    private processCellTap(row: number, col: number): void {
        if (!this.delegate.hasBoard() || !this.delegate.isCellAllowed(row, col)) {
            return;
        }

        const cell = this.delegate.getCellSnapshot(row, col);
        if (cell.state === 'flower') {
            return;
        }

        const interactionMode = this.delegate.getTutorialInteractionMode();
        if (interactionMode === 'confirm') {
            this.delegate.acknowledgeTutorialStep();
            return;
        }
        if (interactionMode === 'block') {
            this.clearPendingSingleTap();
            this.lastTap = null;
            this.delegate.toggleBlocked(row, col);
            return;
        }

        const now = Date.now();
        const tutorialStepMode = this.delegate.getTutorialStepMode();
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
            this.delegate.placeFlower(row, col);
            return;
        }

        this.lastTap = { row, col, time: now };
        this.scheduleSingleTap(row, col, singleTapDelayMs);
        this.delegate.refreshHud();
    }

    private scheduleSingleTap(row: number, col: number, delayMs: number): void {
        this.clearPendingSingleTap();
        this.singleTapTimer = setTimeout(() => {
            this.delegate.toggleBlocked(row, col);
            this.singleTapTimer = null;
            // Keep the tap record alive for the rest of the double-tap window so
            // a fast second tap can still promote the cell into a flower attempt.
            // This restores the "wrong flower costs a life" behavior without
            // slowing down the single-tap X marker.
        }, delayMs);
    }

    private clearPendingSingleTap(): void {
        if (!this.singleTapTimer) {
            return;
        }
        clearTimeout(this.singleTapTimer);
        this.singleTapTimer = null;
    }

    private resetDrag(): void {
        this.drag.active = false;
        this.drag.started = false;
        this.drag.startCellKey = '';
        this.drag.lastCellKey = '';
        this.drag.startPoint = null;
        this.drag.toggleToBlocked = false;
        this.drag.visited.clear();
    }

    private toCellKey(row: number, col: number): string {
        return `${row},${col}`;
    }

    private isAdjacentToLastDragCell(row: number, col: number): boolean {
        if (!this.drag.lastCellKey) {
            return false;
        }

        const [lastRow, lastCol] = this.drag.lastCellKey.split(',').map((value) => Number(value));
        const rowDelta = Math.abs(row - lastRow);
        const colDelta = Math.abs(col - lastCol);
        return rowDelta + colDelta === 1;
    }

    private getTouchPoint(event: EventTouch): { x: number; y: number } {
        const point = event.getUILocation();
        return { x: point.x, y: point.y };
    }

    private hasMovedBeyondDragThreshold(event: EventTouch): boolean {
        if (!this.drag.startPoint) {
            return false;
        }

        const current = this.getTouchPoint(event);
        const dx = current.x - this.drag.startPoint.x;
        const dy = current.y - this.drag.startPoint.y;
        return dx * dx + dy * dy >= LevelInputController.DRAG_START_DISTANCE_PX ** 2;
    }
}
