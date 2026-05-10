export interface GardenPuzzlePieceDefinition {
    id: string;
    row: number;
    col: number;
    liftX: number;
    liftY: number;
    colorIndex?: number;
}

export type GardenPuzzleRenderMode = 'garden';

export const GARDEN_PUZZLE_CARD_COLUMN_WIDTHS = [0.32, 0.36, 0.32] as const;
export const GARDEN_PUZZLE_CARD_ROW_HEIGHTS = [0.24, 0.38, 0.38] as const;
export const GARDEN_PUZZLE_CARD_PIECES = [
    { id: 'piece-05', row: 1, col: 1, liftX: 0, liftY: 0.95 },
    { id: 'piece-08', row: 2, col: 1, liftX: 0.08, liftY: 0.58 },
    { id: 'piece-04', row: 1, col: 0, liftX: -0.58, liftY: 0.18 },
    { id: 'piece-06', row: 1, col: 2, liftX: 0.58, liftY: 0.18 },
    { id: 'piece-02', row: 0, col: 1, liftX: 0.06, liftY: -0.5 },
    { id: 'piece-07', row: 2, col: 0, liftX: -0.42, liftY: 0.42 },
    { id: 'piece-09', row: 2, col: 2, liftX: 0.42, liftY: 0.42 },
    { id: 'piece-01', row: 0, col: 0, liftX: -0.34, liftY: -0.36 },
    { id: 'piece-03', row: 0, col: 2, liftX: 0.34, liftY: -0.36 },
] as const;
export const GARDEN_PUZZLE_GARDEN_BOARD_COLUMNS = 7;
export const GARDEN_PUZZLE_GARDEN_BOARD_ROWS = 7;
export const GARDEN_PUZZLE_GARDEN_COLUMN_WIDTHS: readonly number[] = Array.from(
    { length: GARDEN_PUZZLE_GARDEN_BOARD_COLUMNS },
    () => 1 / GARDEN_PUZZLE_GARDEN_BOARD_COLUMNS,
);
export const GARDEN_PUZZLE_GARDEN_ROW_HEIGHTS: readonly number[] = Array.from(
    { length: GARDEN_PUZZLE_GARDEN_BOARD_ROWS },
    () => 1 / GARDEN_PUZZLE_GARDEN_BOARD_ROWS,
);

function buildGardenPuzzleGardenPieces(): GardenPuzzlePieceDefinition[] {
    const pieces: GardenPuzzlePieceDefinition[] = [];
    for (let row = 0; row < GARDEN_PUZZLE_GARDEN_BOARD_ROWS; row += 1) {
        for (let col = 0; col < GARDEN_PUZZLE_GARDEN_BOARD_COLUMNS; col += 1) {
            const centerBiasX = col - (GARDEN_PUZZLE_GARDEN_BOARD_COLUMNS - 1) / 2;
            const centerBiasY = row - (GARDEN_PUZZLE_GARDEN_BOARD_ROWS - 1) / 2;
            pieces.push({
                id: `garden-${String(pieces.length + 1).padStart(2, '0')}`,
                row,
                col,
                liftX: centerBiasX * 0.16,
                liftY: -centerBiasY * 0.12,
                colorIndex: (row + col) % 4,
            });
        }
    }
    return pieces;
}

const GARDEN_PUZZLE_GARDEN_SOURCE_PIECES: readonly GardenPuzzlePieceDefinition[] = buildGardenPuzzleGardenPieces();

const GARDEN_PUZZLE_GARDEN_BATCH_LAYOUT = [
    [1, 2, 8],
    [3, 4, 10],
    [5, 6, 7],
    [9, 15, 16],
    [11, 17, 18],
    [12, 13, 19],
    [14, 20, 21],
    [22, 23, 29],
    [24, 25, 30, 31],
    [26, 27, 32],
    [28, 33, 34],
    [35, 36, 42],
    [37, 38, 43, 44],
    [39, 40, 45, 46],
    [41, 47, 48, 49],
] as const;

function buildGardenPuzzleGardenBatches(
    pieces: readonly GardenPuzzlePieceDefinition[],
): ReadonlyArray<ReadonlyArray<GardenPuzzlePieceDefinition>> {
    return GARDEN_PUZZLE_GARDEN_BATCH_LAYOUT.map((batch) =>
        batch
            .map((entry) => pieces[entry - 1] ?? null)
            .filter((piece): piece is GardenPuzzlePieceDefinition => !!piece),
    );
}

export const GARDEN_PUZZLE_GARDEN_BATCHES = buildGardenPuzzleGardenBatches(GARDEN_PUZZLE_GARDEN_SOURCE_PIECES);
export const GARDEN_PUZZLE_GARDEN_PIECES: readonly GardenPuzzlePieceDefinition[] = GARDEN_PUZZLE_GARDEN_BATCHES.flat();
export const GARDEN_PUZZLE_GARDEN_BATCH_META: Record<string, { batchIndex: number; localIndex: number; batchSize: number }> =
    Object.fromEntries(
        GARDEN_PUZZLE_GARDEN_BATCHES.flatMap((batch, batchIndex) =>
            batch.map((piece, localIndex) => [
                piece.id,
                {
                    batchIndex,
                    localIndex,
                    batchSize: batch.length,
                },
            ]),
        ),
    ) as Record<string, { batchIndex: number; localIndex: number; batchSize: number }>;

export const GARDEN_PUZZLE_STATIC_MOTIF_LAYOUT = [
    [null, 'petal', 'petal', 'petal', null],
    ['petal', 'petal', 'petal', 'petal', 'petal'],
    ['petal', 'petal', 'ring', 'petal', 'petal'],
    ['petal', 'ring', 'core', 'ring', 'petal'],
    ['petal', 'core', 'core', 'core', 'petal'],
    ['petal', 'ring', 'core', 'ring', 'petal'],
    ['leaf', 'petal', 'ring', 'petal', 'leaf'],
    ['leaf', 'leaf', 'backdrop', 'leaf', 'leaf'],
    [null, 'leaf', 'leaf', 'leaf', null],
] as const;
