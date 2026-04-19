import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { BoardPosition } from '../../domain/board/BoardCell';
import { BoardModel } from '../../domain/board/BoardModel';
import { measureBoardLayout } from './BoardLayout';

const { ccclass } = _decorator;

export interface BoardGuideConfig {
    focusCells: BoardPosition[];
    pulseCells: BoardPosition[];
}

@ccclass('BoardGuideLayer')
export class BoardGuideLayer extends Component {
    private boardModel: BoardModel | null = null;
    private config: BoardGuideConfig | null = null;

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    public setGuideConfig(config: BoardGuideConfig | null): void {
        this.config = config;
    }

    public refresh(): void {
        const uiTransform = this.getComponent(UITransform);
        const graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
        graphics.clear();

        if (!this.boardModel || !uiTransform || !this.config || this.config.focusCells.length === 0) {
            return;
        }

        const layout = measureBoardLayout(uiTransform, this.boardModel.rows, this.boardModel.cols);
        const now = Date.now();
        const pulse = 0.5 + Math.sin(now / 520) * 0.5;

        this.config.focusCells.forEach((cell) => {
            const x = layout.startX + cell.col * (layout.cellSize + layout.gap);
            const y = layout.startY - (cell.row + 1) * layout.cellSize - cell.row * layout.gap;
            const isPulsing = this.config?.pulseCells.some((target) => target.row === cell.row && target.col === cell.col) ?? false;
            const inset = isPulsing ? 2 + pulse * 2 : 3;
            const alpha = isPulsing ? 210 + pulse * 38 : 228;

            graphics.lineWidth = Math.max(4, layout.cellSize * 0.075);
            graphics.strokeColor = new Color(255, 214, 74, alpha);
            graphics.roundRect(
                x + inset,
                y + inset,
                layout.cellSize - inset * 2,
                layout.cellSize - inset * 2,
                Math.max(8, layout.cellSize * 0.12),
            );
            graphics.stroke();

            graphics.lineWidth = Math.max(1.6, layout.cellSize * 0.028);
            graphics.strokeColor = new Color(255, 255, 255, 180);
            graphics.roundRect(
                x + inset + 4,
                y + inset + 4,
                layout.cellSize - (inset + 4) * 2,
                layout.cellSize - (inset + 4) * 2,
                Math.max(6, layout.cellSize * 0.1),
            );
            graphics.stroke();
        });
    }
}
