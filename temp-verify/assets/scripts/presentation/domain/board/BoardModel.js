"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BoardModel = void 0;
class BoardModel {
    constructor(rows, cols, cells, regionStyleMap, showCoordinates) {
        this.rows = rows;
        this.cols = cols;
        this.cells = cells;
        this.regionStyleMap = regionStyleMap;
        this.showCoordinates = showCoordinates;
    }
    static fromDefinition(definition) {
        const presetKeys = new Set(definition.preset.map((cell) => BoardModel.toKey(cell.row, cell.col)));
        const solutionKeys = new Set(definition.solution.map((cell) => BoardModel.toKey(cell.row, cell.col)));
        const cells = [];
        for (let row = 0; row < definition.rows; row += 1) {
            const rowCells = [];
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
    getCell(row, col) {
        return this.cells[row][col];
    }
    setCellState(row, col, state) {
        this.cells[row][col].state = state;
    }
    forEachCell(visitor) {
        for (let row = 0; row < this.rows; row += 1) {
            for (let col = 0; col < this.cols; col += 1) {
                visitor(this.cells[row][col]);
            }
        }
    }
    countFlowers() {
        let count = 0;
        this.forEachCell((cell) => {
            if (cell.state === 'flower')
                count += 1;
        });
        return count;
    }
    getRegionColorHex(regionId) {
        return this.regionStyleMap[regionId]?.color ?? null;
    }
    static toKey(row, col) {
        return `${row},${col}`;
    }
}
exports.BoardModel = BoardModel;
