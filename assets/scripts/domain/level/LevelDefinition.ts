import { BoardDefinition } from '../board/BoardModel';

export interface LevelDefinition {
    levelId: string;
    name: string;
    chapterIndex?: number;
    subtitle?: string;
    board: {
        rows: number;
        cols: number;
        regionGrid: string[][];
    };
    preset: {
        flowers: Array<{ row: number; col: number }>;
    };
    solution: {
        flowers: Array<{ row: number; col: number }>;
    };
}

const MAIN_LEVELS: LevelDefinition[] = [
    {
        levelId: 'CH01-L001',
        name: '第1关',
        chapterIndex: 1,
        subtitle: '原型 levels.js / simpleA / CH01-L001',
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R2', 'R2'],
                ['R3', 'R3', 'R4', 'R4'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
        },
        preset: {
            flowers: [{ row: 0, col: 1 }],
        },
        solution: {
            flowers: [
                { row: 0, col: 1 },
                { row: 1, col: 3 },
                { row: 2, col: 0 },
                { row: 3, col: 2 },
            ],
        },
    },
];

const TUTORIAL_LEVELS: LevelDefinition[] = [
    {
        levelId: 'tutorial-01',
        name: '新手引导 1',
        subtitle: '原型 tutorial-levels.js / tutorial-01',
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R4', 'R2'],
                ['R3', 'R3', 'R4', 'R4'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
        },
        preset: {
            flowers: [],
        },
        solution: {
            flowers: [
                { row: 0, col: 1 },
                { row: 1, col: 3 },
                { row: 2, col: 0 },
                { row: 3, col: 2 },
            ],
        },
    },
    {
        levelId: 'tutorial-02',
        name: '新手引导 2',
        subtitle: '原型 tutorial-levels.js / tutorial-02',
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R4', 'R1', 'R2', 'R2'],
                ['R4', 'R4', 'R3', 'R3'],
                ['R4', 'R3', 'R3', 'R3'],
            ],
        },
        preset: {
            flowers: [{ row: 2, col: 0 }],
        },
        solution: {
            flowers: [
                { row: 0, col: 1 },
                { row: 1, col: 3 },
                { row: 2, col: 0 },
                { row: 3, col: 2 },
            ],
        },
    },
];

export function getMainLevelDefinition(index = 0): LevelDefinition {
    return MAIN_LEVELS[Math.max(0, Math.min(MAIN_LEVELS.length - 1, index))];
}

export function getTutorialLevelDefinition(index = 0): LevelDefinition {
    return TUTORIAL_LEVELS[Math.max(0, Math.min(TUTORIAL_LEVELS.length - 1, index))];
}

export function toBoardDefinition(level: LevelDefinition): BoardDefinition {
    return {
        rows: level.board.rows,
        cols: level.board.cols,
        regionGrid: level.board.regionGrid,
        preset: level.preset.flowers,
        solution: level.solution.flowers,
    };
}
