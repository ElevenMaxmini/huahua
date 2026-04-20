import { _decorator, Color, Component, Graphics, Label, Node, UITransform } from 'cc';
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
        const panelInset = Math.max(3, layout.gap / 2);
        const panelRadius = 8;

        graphics.fillColor = new Color(101, 82, 57, 20);
        graphics.roundRect(
            layout.startX - panelInset,
            layout.startY - layout.gridHeight - panelInset - 3,
            layout.gridWidth + panelInset * 2,
            layout.gridHeight + panelInset * 2,
            panelRadius,
        );
        graphics.fill();

        graphics.fillColor = new Color(255, 253, 248, 92);
        graphics.roundRect(
            layout.startX - panelInset,
            layout.startY - layout.gridHeight - panelInset,
            layout.gridWidth + panelInset * 2,
            layout.gridHeight + panelInset * 2,
            panelRadius,
        );
        graphics.fill();

        graphics.lineWidth = 1;
        graphics.strokeColor = new Color(225, 210, 188, 184);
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

            graphics.fillColor = new Color(87, 57, 29, 15);
            graphics.roundRect(x, y - 2, layout.cellSize, layout.cellSize + 2, 8);
            graphics.fill();

            graphics.fillColor = this.getRegionColor(cell.regionId);
            graphics.roundRect(x, y, layout.cellSize, layout.cellSize, 8);
            graphics.fill();

            graphics.fillColor = new Color(255, 255, 255, 18);
            graphics.roundRect(x + 1, y + 1, layout.cellSize - 2, layout.cellSize - 2, 8);
            graphics.fill();

            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(255, 255, 255, 108);
            graphics.roundRect(x, y, layout.cellSize, layout.cellSize, 8);
            graphics.stroke();

            graphics.lineWidth = 1;
            graphics.strokeColor = new Color(255, 255, 255, 58);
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

        this.refreshCoordinateLabels(layout);
    }

    private getRegionColor(regionId: string): Color {
        const hex = this.boardModel?.getRegionColorHex(regionId);
        if (hex) return this.colorFromHex(hex);

        const fixedColor = FIRST_LEVEL_REGION_COLORS[regionId];
        if (fixedColor) return fixedColor;

        const colorIndex = regionId.charCodeAt(Math.max(regionId.length - 1, 0)) % REGION_COLORS.length;
        return REGION_COLORS[colorIndex];
    }

    private refreshCoordinateLabels(layout: ReturnType<typeof measureBoardLayout>): void {
        const maxLabels = 5;
        for (let index = 0; index < maxLabels; index += 1) {
            this.setCoordinateLabelActive(`RowCoordinateLabel${index}`, false);
            this.setCoordinateLabelActive(`ColCoordinateLabel${index}`, false);
        }

        if (!this.boardModel?.showCoordinates) {
            return;
        }

        const labelSize = Math.max(12, Math.min(16, layout.cellSize * 0.14));
        const labelColor = new Color(119, 105, 86, 210);
        const rowX = layout.startX - Math.max(16, layout.gap + 9);
        const colY = layout.startY - layout.gridHeight - Math.max(16, layout.gap + 9);

        for (let row = 0; row < this.boardModel.rows; row += 1) {
            const centerY = layout.startY - row * (layout.cellSize + layout.gap) - layout.cellSize / 2;
            this.setCoordinateLabel(
                `RowCoordinateLabel${row}`,
                String.fromCharCode(65 + row),
                rowX,
                centerY,
                20,
                18,
                labelSize,
                labelColor,
            );
        }

        for (let col = 0; col < this.boardModel.cols; col += 1) {
            const centerX = layout.startX + col * (layout.cellSize + layout.gap) + layout.cellSize / 2;
            this.setCoordinateLabel(
                `ColCoordinateLabel${col}`,
                String(col + 1),
                centerX,
                colY,
                20,
                18,
                labelSize,
                labelColor,
            );
        }
    }

    private setCoordinateLabel(
        name: string,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fontSize: number,
        color: Color,
    ): void {
        const label = this.ensureLabelNode(name);
        label.string = text;
        label.fontSize = fontSize;
        label.lineHeight = height;
        label.isBold = true;
        label.color = color;
        label.node.active = true;
        label.node.setPosition(x, y, 0);
        label.node.getComponent(UITransform)?.setContentSize(width, height);
    }

    private setCoordinateLabelActive(name: string, active: boolean): void {
        const node = this.node.getChildByName(name);
        if (node) {
            node.active = active;
        }
    }

    private ensureLabelNode(name: string): Label {
        let node = this.node.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = this.node.layer;
            node.addComponent(UITransform);
            this.node.addChild(node);
        }
        return node.getComponent(Label) ?? node.addComponent(Label);
    }

    private colorFromHex(hex: string): Color {
        const normalized = hex.replace('#', '');
        const value = Number.parseInt(normalized, 16);
        if (Number.isNaN(value) || normalized.length !== 6) {
            return REGION_COLORS[0];
        }
        return new Color((value >> 16) & 255, (value >> 8) & 255, value & 255, 255);
    }
}
