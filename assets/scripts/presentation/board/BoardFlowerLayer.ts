import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { BoardModel } from '../../domain/board/BoardModel';
import { measureBoardLayout } from './BoardLayout';

const { ccclass } = _decorator;

@ccclass('BoardFlowerLayer')
export class BoardFlowerLayer extends Component {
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
            if (cell.state !== 'flower') {
                return;
            }

            const x = layout.startX + cell.col * (layout.cellSize + layout.gap) + layout.cellSize / 2;
            const y = layout.startY - (cell.row + 1) * layout.cellSize - cell.row * layout.gap + layout.cellSize / 2;
            this.drawFlower(graphics, x, y, layout.cellSize * 0.3);
        });
    }

    private drawFlower(graphics: Graphics, centerX: number, centerY: number, radius: number): void {
        const petalRadius = radius * 0.62;
        const petalDistance = radius * 0.95;

        for (let index = 0; index < 8; index += 1) {
            const angle = (Math.PI * 2 * index) / 8;
            const px = centerX + Math.cos(angle) * petalDistance;
            const py = centerY + Math.sin(angle) * petalDistance;
            graphics.fillColor = new Color(255, 211, 82, 255);
            graphics.circle(px, py, petalRadius);
            graphics.fill();
        }

        graphics.fillColor = new Color(118, 177, 88, 255);
        graphics.roundRect(centerX - radius * 0.12, centerY - radius * 2.2, radius * 0.24, radius * 1.25, radius * 0.12);
        graphics.fill();

        graphics.fillColor = new Color(158, 208, 104, 235);
        graphics.circle(centerX - radius * 0.44, centerY - radius * 1.56, radius * 0.28);
        graphics.fill();
        graphics.circle(centerX + radius * 0.44, centerY - radius * 1.32, radius * 0.28);
        graphics.fill();

        graphics.fillColor = new Color(126, 82, 43, 255);
        graphics.circle(centerX, centerY, radius * 0.74);
        graphics.fill();
        graphics.fillColor = new Color(255, 244, 220, 188);
        graphics.circle(centerX - radius * 0.2, centerY + radius * 0.14, radius * 0.14);
        graphics.fill();
    }
}
