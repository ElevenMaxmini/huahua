import { _decorator, Color, Component, Graphics, UITransform } from 'cc';
import { BoardModel } from '../../domain/board/BoardModel';
import { measureBoardLayout } from './BoardLayout';

const { ccclass } = _decorator;
const REGION_COLORS = [
    new Color(247, 223, 218, 255),
    new Color(240, 230, 201, 255),
    new Color(214, 232, 220, 255),
    new Color(214, 225, 241, 255),
    new Color(230, 219, 241, 255),
    new Color(250, 233, 209, 255),
    new Color(226, 239, 214, 255),
    new Color(241, 216, 222, 255),
    new Color(218, 232, 239, 255),
];

const FIRST_LEVEL_REGION_COLORS: Record<string, Color> = {
    R1: new Color(142, 125, 206, 255),
    R2: new Color(97, 184, 231, 255),
    R3: new Color(155, 213, 123, 255),
    R4: new Color(240, 196, 75, 255),
};

@ccclass('BoardGridLayer')
export class BoardGridLayer extends Component {
    private boardModel: BoardModel | null = null;

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    public refresh(): void {
        if (!this.boardModel) return;

        const uiTransform = this.getComponent(UITransform);
        if (!uiTransform) return;

        const graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
        graphics.clear();

        const layout = measureBoardLayout(uiTransform, this.boardModel.rows, this.boardModel.cols);
        const panelInset = Math.max(8, layout.gap * 0.55);
        const panelRadius = Math.max(14, layout.cellSize * 0.16);

        graphics.fillColor = new Color(220, 198, 166, 10);
        graphics.roundRect(
            layout.startX - panelInset - 2,
            layout.startY - layout.gridHeight - panelInset - 8,
            layout.gridWidth + panelInset * 2 + 4,
            layout.gridHeight + panelInset * 2 + 10,
            panelRadius + 2,
        );
        graphics.fill();

        graphics.fillColor = new Color(255, 250, 241, 132);
        graphics.roundRect(
            layout.startX - panelInset,
            layout.startY - layout.gridHeight - panelInset - 4,
            layout.gridWidth + panelInset * 2,
            layout.gridHeight + panelInset * 2 + 2,
            panelRadius,
        );
        graphics.fill();

        graphics.lineWidth = 1;
        graphics.strokeColor = new Color(232, 216, 190, 188);
        graphics.roundRect(
            layout.startX - panelInset + 0.5,
            layout.startY - layout.gridHeight - panelInset + 0.5,
            layout.gridWidth + panelInset * 2 - 1,
            layout.gridHeight + panelInset * 2 - 1,
            panelRadius,
        );
        graphics.stroke();

        this.boardModel.forEachCell((cell) => {
            const x = layout.startX + cell.col * (layout.cellSize + layout.gap);
            const y = layout.startY - (cell.row + 1) * layout.cellSize - cell.row * layout.gap;

            graphics.fillColor = new Color(91, 70, 47, 10);
            graphics.roundRect(x, y - 2, layout.cellSize, layout.cellSize + 2, 8);
            graphics.fill();

            graphics.fillColor = this.getRegionColor(cell.regionId);
            graphics.roundRect(x, y, layout.cellSize, layout.cellSize, 8);
            graphics.fill();

            graphics.fillColor = new Color(255, 255, 255, 20);
            graphics.roundRect(x + 1, y + 1, layout.cellSize - 2, layout.cellSize - 2, 8);
            graphics.fill();

            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(255, 255, 255, 126);
            graphics.roundRect(x, y, layout.cellSize, layout.cellSize, 8);
            graphics.stroke();

            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(255, 255, 255, 90);
            graphics.roundRect(x + 1.5, y + 1.5, layout.cellSize - 3, layout.cellSize - 3, 7);
            graphics.stroke();

            if (cell.state === 'flower') {
                graphics.lineWidth = 2.4;
                graphics.strokeColor = new Color(255, 255, 255, 232);
                graphics.roundRect(x + 3, y + 3, layout.cellSize - 6, layout.cellSize - 6, 10);
                graphics.stroke();

                graphics.lineWidth = 1.2;
                graphics.strokeColor = new Color(138, 116, 199, 226);
                graphics.roundRect(x + 6, y + 6, layout.cellSize - 12, layout.cellSize - 12, 8);
                graphics.stroke();
            }
        });
    }

    private getRegionColor(regionId: string): Color {
        const fixedColor = FIRST_LEVEL_REGION_COLORS[regionId];
        if (fixedColor) return fixedColor;

        const colorIndex = regionId.charCodeAt(Math.max(regionId.length - 1, 0)) % REGION_COLORS.length;
        return REGION_COLORS[colorIndex];
    }
}
