export type CellState = 'empty' | 'blocked' | 'flower';

export interface BoardPosition {
    row: number;
    col: number;
}

export interface BoardCellData extends BoardPosition {
    regionId: string;
    state: CellState;
    isPreset: boolean;
    isSolution: boolean;
}
