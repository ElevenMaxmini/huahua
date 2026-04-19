import { BoardModel } from './BoardModel';

export class BoardRules {
    public static isSolutionCell(board: BoardModel, row: number, col: number): boolean {
        return board.getCell(row, col).isSolution;
    }

    public static canToggleBlocked(board: BoardModel, row: number, col: number): boolean {
        return board.getCell(row, col).state !== 'flower';
    }

    public static toggleBlocked(board: BoardModel, row: number, col: number): void {
        const cell = board.getCell(row, col);
        if (cell.state === 'flower') return;
        board.setCellState(row, col, cell.state === 'blocked' ? 'empty' : 'blocked');
    }

    public static canPlaceFlower(board: BoardModel, row: number, col: number): boolean {
        const cell = board.getCell(row, col);
        return !cell.isPreset && cell.state !== 'flower';
    }

    public static placeFlower(board: BoardModel, row: number, col: number): boolean {
        if (!BoardRules.canPlaceFlower(board, row, col)) return false;
        board.setCellState(row, col, 'flower');
        return BoardRules.isSolutionCell(board, row, col);
    }

    public static isSolved(board: BoardModel): boolean {
        let solved = true;
        board.forEachCell((cell) => {
            if (cell.isSolution && cell.state !== 'flower') solved = false;
            if (!cell.isSolution && cell.state === 'flower') solved = false;
        });
        return solved;
    }
}
