import { BoardDefinition } from '../board/BoardModel';

export type LevelDifficulty = 'simple' | 'normal' | 'hard';
export type BoardTransform = 'none' | 'flipH' | 'flipV' | 'rotate180' | 'transpose';

export interface RegionStyle {
    color: string;
}

export interface LevelDefinition {
    levelId: string;
    name: string;
    chapterName?: string;
    chapterIndex?: number;
    levelIndexInChapter?: number;
    subtitle?: string;
    sizeTier?: '4x4' | '5x5';
    difficulty?: LevelDifficulty;
    coinReward?: number;
    designNote?: string;
    showCoordinates?: boolean;
    board: {
        rows: number;
        cols: number;
        regionGrid: string[][];
        regionStyleMap?: Record<string, RegionStyle>;
    };
    preset: {
        flowers: Array<{ row: number; col: number }>;
    };
    solution: {
        flowers: Array<{ row: number; col: number }>;
    };
}

interface BaseTemplate {
    sizeTier: '4x4' | '5x5';
    difficulty: LevelDifficulty;
    coinReward: number;
    board: {
        rows: number;
        cols: number;
        regionGrid: string[][];
        regionStyleMap: Record<string, RegionStyle>;
    };
    preset: Array<{ row: number; col: number }>;
    solution: Array<{ row: number; col: number }>;
}

interface ChapterPlan {
    template: keyof typeof BASE_TEMPLATES;
    transform: BoardTransform;
}

const CHAPTER_NAME = '\u6668\u5149\u5c0f\u9662';

const BASE_TEMPLATES = {
    simpleA: {
        sizeTier: '4x4',
        difficulty: 'simple',
        coinReward: 4,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R2', 'R2'],
                ['R3', 'R3', 'R4', 'R4'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#8E7DCE' },
                R2: { color: '#61B8E7' },
                R3: { color: '#9BD57B' },
                R4: { color: '#F0C44B' },
            },
        },
        preset: [{ row: 0, col: 1 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 3 },
            { row: 2, col: 0 },
            { row: 3, col: 2 },
        ],
    },
    simpleB: {
        sizeTier: '4x4',
        difficulty: 'simple',
        coinReward: 4,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R2', 'R2', 'R3'],
                ['R1', 'R2', 'R2', 'R3'],
                ['R1', 'R4', 'R3', 'R3'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#AF86DA' },
                R2: { color: '#63B4EE' },
                R3: { color: '#A9DA84' },
                R4: { color: '#E7A0C7' },
            },
        },
        preset: [{ row: 1, col: 0 }],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 0 },
            { row: 2, col: 3 },
            { row: 3, col: 1 },
        ],
    },
    normalA: {
        sizeTier: '4x4',
        difficulty: 'normal',
        coinReward: 6,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R3', 'R1', 'R2', 'R2'],
                ['R3', 'R3', 'R2', 'R2'],
                ['R3', 'R3', 'R4', 'R2'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#9FD98A' },
                R2: { color: '#71B9F5' },
                R3: { color: '#9D84DD' },
                R4: { color: '#F2C96B' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 3 },
            { row: 2, col: 0 },
            { row: 3, col: 2 },
        ],
    },
    normalB: {
        sizeTier: '4x4',
        difficulty: 'normal',
        coinReward: 8,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2'],
                ['R3', 'R1', 'R2', 'R2'],
                ['R3', 'R4', 'R4', 'R2'],
                ['R3', 'R4', 'R4', 'R2'],
            ],
            regionStyleMap: {
                R1: { color: '#F3C659' },
                R2: { color: '#6CB7EC' },
                R3: { color: '#9CDB7A' },
                R4: { color: '#E7A1BF' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 0 },
            { row: 2, col: 3 },
            { row: 3, col: 1 },
        ],
    },
    hardA: {
        sizeTier: '5x5',
        difficulty: 'hard',
        coinReward: 8,
        board: {
            rows: 5,
            cols: 5,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2', 'R2'],
                ['R1', 'R2', 'R2', 'R2', 'R3'],
                ['R4', 'R4', 'R2', 'R3', 'R3'],
                ['R4', 'R4', 'R4', 'R5', 'R3'],
                ['R4', 'R5', 'R5', 'R5', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#97D87B' },
                R2: { color: '#64B8EF' },
                R3: { color: '#F0C35E' },
                R4: { color: '#9D86E2' },
                R5: { color: '#EAA5C4' },
            },
        },
        preset: [{ row: 0, col: 0 }],
        solution: [
            { row: 0, col: 0 },
            { row: 1, col: 2 },
            { row: 2, col: 4 },
            { row: 3, col: 1 },
            { row: 4, col: 3 },
        ],
    },
    hardB: {
        sizeTier: '5x5',
        difficulty: 'hard',
        coinReward: 10,
        board: {
            rows: 5,
            cols: 5,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R2', 'R2', 'R2'],
                ['R3', 'R3', 'R4', 'R2', 'R5'],
                ['R3', 'R4', 'R4', 'R4', 'R5'],
                ['R3', 'R4', 'R5', 'R5', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#95D878' },
                R2: { color: '#63B5EE' },
                R3: { color: '#EFC75F' },
                R4: { color: '#9F88DE' },
                R5: { color: '#E8A2BC' },
            },
        },
        preset: [{ row: 2, col: 0 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 3 },
            { row: 2, col: 0 },
            { row: 3, col: 2 },
            { row: 4, col: 4 },
        ],
    },
} satisfies Record<string, BaseTemplate>;

const CHAPTER_ONE_PLAN: ChapterPlan[] = [
    { template: 'simpleA', transform: 'none' },
    { template: 'simpleB', transform: 'none' },
    { template: 'simpleA', transform: 'flipH' },
    { template: 'simpleB', transform: 'flipV' },
    { template: 'simpleA', transform: 'rotate180' },
    { template: 'simpleB', transform: 'rotate180' },
    { template: 'normalA', transform: 'none' },
    { template: 'normalB', transform: 'none' },
    { template: 'normalA', transform: 'flipH' },
    { template: 'normalB', transform: 'flipV' },
    { template: 'normalA', transform: 'rotate180' },
    { template: 'normalB', transform: 'rotate180' },
    { template: 'normalA', transform: 'transpose' },
    { template: 'normalB', transform: 'flipH' },
    { template: 'hardA', transform: 'none' },
    { template: 'hardB', transform: 'none' },
    { template: 'hardA', transform: 'flipH' },
    { template: 'hardB', transform: 'rotate180' },
    { template: 'hardA', transform: 'transpose' },
    { template: 'hardB', transform: 'flipV' },
];

const TUTORIAL_LEVELS: LevelDefinition[] = [
    {
        levelId: 'tutorial-01',
        name: '\u65b0\u624b\u5f15\u5bfc 1',
        subtitle: '\u5148\u5b66\u4f1a\u653e\u82b1\u3001\u6392\u9664\uff0c\u518d\u8fdb\u5165\u6b63\u5f0f\u5173\u5361',
        coinReward: 0,
        showCoordinates: false,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R4', 'R2'],
                ['R3', 'R3', 'R4', 'R4'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#A88ED9' },
                R2: { color: '#7BC3EF' },
                R3: { color: '#9FD97C' },
                R4: { color: '#F3C969' },
            },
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
        name: '\u65b0\u624b\u5f15\u5bfc 2',
        subtitle: '\u5b66\u4f1a\u6ed1\u52a8\u6807\u8bb0 X\uff0c\u53ef\u4ee5\u66f4\u5feb\u6392\u9664\u9519\u8bef\u683c\u5b50',
        coinReward: 0,
        showCoordinates: false,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R4', 'R1', 'R2', 'R2'],
                ['R4', 'R4', 'R3', 'R3'],
                ['R4', 'R3', 'R3', 'R3'],
            ],
            regionStyleMap: {
                R1: { color: '#F2C66E' },
                R2: { color: '#7EC4EF' },
                R3: { color: '#9AD67D' },
                R4: { color: '#DCA2CF' },
            },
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
    const safeIndex = Math.max(0, Math.min(CHAPTER_ONE_PLAN.length - 1, index));
    return buildLevelFromTemplate(CHAPTER_ONE_PLAN[safeIndex], safeIndex);
}

export function getMainLevelDefinitionById(levelId: string): LevelDefinition | null {
    const index = findMainLevelIndexById(levelId);
    if (index < 0) {
        return null;
    }
    return getMainLevelDefinition(index);
}

export function findMainLevelIndexById(levelId: string): number {
    for (let index = 0; index < CHAPTER_ONE_PLAN.length; index += 1) {
        if (buildLevelId(index) === levelId) {
            return index;
        }
    }
    return -1;
}

export function getTutorialLevelDefinition(index = 0): LevelDefinition {
    const safeIndex = Math.max(0, Math.min(TUTORIAL_LEVELS.length - 1, index));
    return cloneLevelDefinition(TUTORIAL_LEVELS[safeIndex]);
}

export function getMainLevelCount(): number {
    return CHAPTER_ONE_PLAN.length;
}

export function toBoardDefinition(level: LevelDefinition): BoardDefinition {
    return {
        rows: level.board.rows,
        cols: level.board.cols,
        regionGrid: level.board.regionGrid,
        regionStyleMap: level.board.regionStyleMap,
        preset: level.preset.flowers,
        solution: level.solution.flowers,
        showCoordinates: level.showCoordinates ?? false,
    };
}

function buildLevelFromTemplate(plan: ChapterPlan, index: number): LevelDefinition {
    const template = BASE_TEMPLATES[plan.template];
    const regionGrid = transformGrid(template.board.regionGrid, plan.transform);
    const rows = regionGrid.length;
    const cols = regionGrid[0].length;

    return {
        levelId: buildLevelId(index),
        name: `\u7b2c ${index + 1} \u5173`,
        chapterName: CHAPTER_NAME,
        chapterIndex: 1,
        levelIndexInChapter: index + 1,
        sizeTier: template.sizeTier,
        difficulty: template.difficulty,
        coinReward: template.coinReward,
        subtitle: `${template.difficulty} / ${template.sizeTier}`,
        designNote: getDesignNote(template.difficulty),
        showCoordinates: true,
        board: {
            rows,
            cols,
            regionGrid,
            regionStyleMap: template.board.regionStyleMap,
        },
        preset: {
            flowers: template.preset.map((point) => transformPoint(point, rows, cols, plan.transform)),
        },
        solution: {
            flowers: template.solution.map((point) => transformPoint(point, rows, cols, plan.transform)),
        },
    };
}

function buildLevelId(index: number): string {
    return `CH01-L${String(index + 1).padStart(3, '0')}`;
}

function transformPoint(point: { row: number; col: number }, rows: number, cols: number, transform: BoardTransform): { row: number; col: number } {
    if (transform === 'flipH') return { row: point.row, col: cols - 1 - point.col };
    if (transform === 'flipV') return { row: rows - 1 - point.row, col: point.col };
    if (transform === 'rotate180') return { row: rows - 1 - point.row, col: cols - 1 - point.col };
    if (transform === 'transpose') return { row: point.col, col: point.row };
    return { row: point.row, col: point.col };
}

function transformGrid(grid: string[][], transform: BoardTransform): string[][] {
    const rows = grid.length;
    const cols = grid[0].length;

    if (transform === 'none') return grid.map((row) => row.slice());
    if (transform === 'flipH') return grid.map((row) => row.slice().reverse());
    if (transform === 'flipV') return grid.slice().reverse().map((row) => row.slice());
    if (transform === 'rotate180') return grid.slice().reverse().map((row) => row.slice().reverse());
    if (transform === 'transpose') {
        const next: string[][] = [];
        for (let col = 0; col < cols; col += 1) {
            next[col] = [];
            for (let row = 0; row < rows; row += 1) {
                next[col][row] = grid[row][col];
            }
        }
        return next;
    }

    return grid.map((row) => row.slice());
}

function getDesignNote(difficulty: LevelDifficulty): string {
    if (difficulty === 'hard') return '\u9700\u8981\u591a\u6b65\u8054\u52a8\u63a8\u7406\u3002';
    if (difficulty === 'normal') return '\u4ece\u8272\u5757\u548c\u884c\u5217\u89c4\u5219\u63a8\u51fa\u7b54\u6848\u3002';
    return '\u9002\u5408\u524d\u6bb5\u4e3b\u7ebf\u63a8\u8fdb\u3002';
}

function cloneLevelDefinition(level: LevelDefinition): LevelDefinition {
    return {
        ...level,
        board: {
            rows: level.board.rows,
            cols: level.board.cols,
            regionGrid: level.board.regionGrid.map((row) => row.slice()),
            regionStyleMap: level.board.regionStyleMap
                ? Object.fromEntries(Object.entries(level.board.regionStyleMap).map(([key, value]) => [key, { ...value }]))
                : undefined,
        },
        preset: {
            flowers: level.preset.flowers.map((point) => ({ ...point })),
        },
        solution: {
            flowers: level.solution.flowers.map((point) => ({ ...point })),
        },
    };
}
