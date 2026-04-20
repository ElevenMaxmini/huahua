import { _decorator, Component, Graphics, UITransform } from 'cc';
import { BoardModel } from '../../domain/board/BoardModel';
import { measureBoardLayout } from './BoardLayout';
import { drawSunflowerArt } from './SunflowerArt';

const { ccclass } = _decorator;
export const BOARD_FLOWER_BLOOM_DURATION_MS = 460;

interface BloomState {
    startedAt: number;
}

@ccclass('BoardFlowerLayer')
export class BoardFlowerLayer extends Component {
    private boardModel: BoardModel | null = null;
    private readonly bloomStates = new Map<string, BloomState>();

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    update(): void {
        if (!this.boardModel) {
            return;
        }
        this.refresh();
    }

    public refresh(): void {
        const uiTransform = this.getComponent(UITransform);
        const graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
        graphics.clear();

        if (!this.boardModel || !uiTransform) {
            return;
        }

        const layout = measureBoardLayout(uiTransform, this.boardModel.rows, this.boardModel.cols);
        const now = Date.now();
        this.boardModel.forEachCell((cell) => {
            if (cell.state !== 'flower') {
                return;
            }

            const x = layout.startX + cell.col * (layout.cellSize + layout.gap) + layout.cellSize / 2;
            const y = layout.startY - (cell.row + 1) * layout.cellSize - cell.row * layout.gap + layout.cellSize / 2;
            const bloomKey = this.toKey(cell.row, cell.col);
            const bloomState = this.bloomStates.get(bloomKey);
            const bloomT = bloomState ? Math.min(1, (now - bloomState.startedAt) / BOARD_FLOWER_BLOOM_DURATION_MS) : 0;

            if (bloomState && bloomT >= 1) {
                this.bloomStates.delete(bloomKey);
            }

            drawSunflowerArt(graphics, x, y, layout.cellSize, cell.isPreset, cell.row * 0.73 + cell.col * 0.91, bloomT);
        });
    }

    public triggerBloom(row: number, col: number): boolean {
        if (!this.boardModel) {
            return false;
        }

        const cell = this.boardModel.getCell(row, col);
        if (cell.state !== 'flower') {
            return false;
        }

        this.bloomStates.set(this.toKey(row, col), { startedAt: Date.now() });
        return true;
    }

    private toKey(row: number, col: number): string {
        return `${row},${col}`;
    }
}
