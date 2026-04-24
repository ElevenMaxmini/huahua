import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { BoardModel } from '../domain/board/BoardModel';
import { measureBoardLayout } from './BoardLayout';

const { ccclass } = _decorator;

@ccclass('BoardMarkLayer')
export class BoardMarkLayer extends Component {
    private boardModel: BoardModel | null = null;

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    public refresh(): void {
        const uiTransform = this.getComponent(UITransform);
        const graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
        graphics.clear();

        if (!this.boardModel || !uiTransform) {
            return;
        }

        const layout = measureBoardLayout(uiTransform, this.boardModel.rows, this.boardModel.cols);
        this.boardModel.forEachCell((cell) => {
            if (cell.state !== 'blocked') {
                return;
            }

            const x = layout.startX + cell.col * (layout.cellSize + layout.gap);
            const y = layout.startY - (cell.row + 1) * layout.cellSize - cell.row * layout.gap;
            const inset = Math.max(12, layout.cellSize * 0.28);

            graphics.lineWidth = Math.max(6.6, layout.cellSize * 0.118);
            graphics.strokeColor = new Color(255, 255, 255, 240);
            graphics.moveTo(x + inset, y + inset);
            graphics.lineTo(x + layout.cellSize - inset, y + layout.cellSize - inset);
            graphics.stroke();
            graphics.moveTo(x + layout.cellSize - inset, y + inset);
            graphics.lineTo(x + inset, y + layout.cellSize - inset);
            graphics.stroke();
        });
    }
}
