import { BoardCellData, BoardPosition, CellState } from './BoardCell';

export interface BoardDefinition {
    rows: number;
    cols: number;
    regionGrid: string[][];
    preset: BoardPosition[];
    solution: BoardPosition[];
}

export class BoardModel {
    public readonly rows: number;
    public readonly cols: number;
    private readonly cells: BoardCellData[][];

    private constructor(rows: number, cols: number, cells: BoardCellData[][]) {
        this.rows = rows;
        this.cols = cols;
        this.cells = cells;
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

        return new BoardModel(definition.rows, definition.cols, cells);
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

    private static toKey(row: number, col: number): string {
        return `${row},${col}`;
    }
}
