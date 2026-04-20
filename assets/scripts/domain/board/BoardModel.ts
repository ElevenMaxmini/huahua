import { BoardCellData, BoardPosition, CellState } from './BoardCell';

export interface BoardDefinition {
    rows: number;
    cols: number;
    regionGrid: string[][];
    regionStyleMap?: Record<string, { color: string }>;
    preset: BoardPosition[];
    solution: BoardPosition[];
    showCoordinates?: boolean;
}

export class BoardModel {
    public readonly rows: number;
    public readonly cols: number;
    public readonly showCoordinates: boolean;
    private readonly cells: BoardCellData[][];
    private readonly regionStyleMap: Record<string, { color: string }>;

    private constructor(rows: number, cols: number, cells: BoardCellData[][], regionStyleMap: Record<string, { color: string }>, showCoordinates: boolean) {
        this.rows = rows;
        this.cols = cols;
        this.cells = cells;
        this.regionStyleMap = regionStyleMap;
        this.showCoordinates = showCoordinates;
    }

    public static fromDefinition(definition: BoardDefinition): BoardModel {
        const presetKeys = new Set(definition.preset.map((cell) => BoardModel.toKey(cell.row, cell.col)));
        const solutionKeys = new Set(definition.solution.map((cell) => BoardModel.toKey(cell.row, cell.col)));
        const cells: BoardCellData[][] = [];

        for (let row = 0; row < definition.rows; row += 1) {
            const rowCells: BoardCellData[] = [];
            for (let col = 0; col < definition.cols; col += 1) {
                const key = BoardModel.toKey(row, col);
                rowCells.push({
                    row,
                    col,
                    regionId: definition.regionGrid[row][col],
                    state: presetKeys.has(key) ? 'flower' : 'empty',
                    isPreset: presetKeys.has(key),
                    isSolution: solutionKeys.has(key),
                });
            }
            cells.push(rowCells);
        }

        return new BoardModel(definition.rows, definition.cols, cells, definition.regionStyleMap ?? {}, !!definition.showCoordinates);
    }

    public getCell(row: number, col: number): BoardCellData {
        return this.cells[row][col];
    }

    public setCellState(row: number, col: number, state: CellState): void {
        this.cells[row][col].state = state;
    }

    public forEachCell(visitor: (cell: BoardCellData) => void): void {
        for (let row = 0; row < this.rows; row += 1) {
            for (let col = 0; col < this.cols; col += 1) {
                visitor(this.cells[row][col]);
            }
        }
    }

    public countFlowers(): number {
        let count = 0;
        this.forEachCell((cell) => {
            if (cell.state === 'flower') count += 1;
        });
        return count;
    }

    public getRegionColorHex(regionId: string): string | null {
        return this.regionStyleMap[regionId]?.color ?? null;
    }

    private static toKey(row: number, col: number): string {
        return `${row},${col}`;
    }
}
