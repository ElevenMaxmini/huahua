import { UITransform } from 'cc';

export interface BoardLayoutMetrics {
    width: number;
    height: number;
    panelInset: number;
    gap: number;
    panelWidth: number;
    panelHeight: number;
    cellSize: number;
    gridWidth: number;
    gridHeight: number;
    startX: number;
    startY: number;
}

export function measureBoardLayout(
    uiTransform: UITransform,
    rows: number,
    cols: number,
    panelInset = 0,
    gap = 9,
): BoardLayoutMetrics {
    const width = uiTransform.contentSize.width;
    const height = uiTransform.contentSize.height;
    const panelWidth = Math.max(width - panelInset * 2, 0);
    const panelHeight = Math.max(height - panelInset * 2, 0);
    const cellWidth = (panelWidth - gap * Math.max(cols - 1, 0)) / cols;
    const cellHeight = (panelHeight - gap * Math.max(rows - 1, 0)) / rows;
    const cellSize = Math.max(Math.min(cellWidth, cellHeight), 0);
    const gridWidth = cellSize * cols + gap * Math.max(cols - 1, 0);
    const gridHeight = cellSize * rows + gap * Math.max(rows - 1, 0);

    return {
        width,
        height,
        panelInset,
        gap,
        panelWidth,
        panelHeight,
        cellSize,
        gridWidth,
        gridHeight,
        startX: -gridWidth / 2,
        startY: gridHeight / 2,
    };
}
