import { BoardDefinition } from '../board/BoardModel';
import { CHAPTER_DEFINITIONS } from '../chapter/ChapterDefinition';
import { buildMainlineCampaignBucketEntries, MainlineCampaignBucketEntry } from './MainlineCampaignRolloutPlan';
import { CURRENT_CHAPTER_LEVEL_POOL_BINDINGS } from './MainlineLevelPoolPlan';

export type LevelDifficulty = 'simple' | 'normal' | 'hard';
export type BoardTransform = 'none' | 'flipH' | 'flipV' | 'rotate180' | 'transpose';
export type BoardSizeTier = '4x4' | '5x5' | '6x6' | '7x7' | '8x8' | '9x9' | '10x10';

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
    sizeTier?: BoardSizeTier;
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

export interface LevelCoreRuleValidation {
    valid: boolean;
    rowUnique: boolean;
    columnUnique: boolean;
    colorRegionUnique: boolean;
    flowersNonAdjacent: boolean;
    presetInSolution: boolean;
}

interface LevelPoint {
    row: number;
    col: number;
}

interface BaseTemplate {
    sizeTier: BoardSizeTier;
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

interface RoutedChapterPlan extends ChapterPlan {
    bucketId: string;
    chapterId: string;
    chapterIndex: number;
    chapterName: string;
    chapterLevelIndex: number;
    globalLevelIndex: number;
}

const IMPLEMENTED_MAINLINE_CHAPTER_ID = 'chapter-01';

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
    simpleC: {
        sizeTier: '4x4',
        difficulty: 'simple',
        coinReward: 4,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R1', 'R3', 'R3', 'R2'],
                ['R4', 'R3', 'R3', 'R2'],
                ['R4', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#E9B95A' },
                R2: { color: '#6DB7ED' },
                R3: { color: '#9BD884' },
                R4: { color: '#D9A0C8' },
            },
        },
        preset: [{ row: 0, col: 2 }],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 0 },
            { row: 2, col: 3 },
            { row: 3, col: 1 },
        ],
    },
    simpleD: {
        sizeTier: '4x4',
        difficulty: 'simple',
        coinReward: 4,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2'],
                ['R3', 'R1', 'R2', 'R2'],
                ['R3', 'R4', 'R2', 'R2'],
                ['R3', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#98D77A' },
                R2: { color: '#6EB8EE' },
                R3: { color: '#E8A8C4' },
                R4: { color: '#F1C76A' },
            },
        },
        preset: [{ row: 3, col: 1 }],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 0 },
            { row: 2, col: 3 },
            { row: 3, col: 1 },
        ],
    },
    normalC: {
        sizeTier: '4x4',
        difficulty: 'normal',
        coinReward: 6,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2'],
                ['R1', 'R3', 'R2', 'R2'],
                ['R3', 'R3', 'R4', 'R2'],
                ['R3', 'R4', 'R4', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#9A85DE' },
                R2: { color: '#6CB8F0' },
                R3: { color: '#9ED97F' },
                R4: { color: '#F0C55F' },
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
    normalD: {
        sizeTier: '4x4',
        difficulty: 'normal',
        coinReward: 8,
        board: {
            rows: 4,
            cols: 4,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2'],
                ['R3', 'R3', 'R1', 'R2'],
                ['R3', 'R4', 'R4', 'R2'],
                ['R3', 'R4', 'R2', 'R2'],
            ],
            regionStyleMap: {
                R1: { color: '#F1C764' },
                R2: { color: '#73BDF1' },
                R3: { color: '#9BDA82' },
                R4: { color: '#DDA2C9' },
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
    hardC: {
        sizeTier: '5x5',
        difficulty: 'hard',
        coinReward: 8,
        board: {
            rows: 5,
            cols: 5,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2', 'R2'],
                ['R1', 'R3', 'R3', 'R2', 'R4'],
                ['R1', 'R3', 'R3', 'R4', 'R4'],
                ['R5', 'R5', 'R3', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R5', 'R4'],
            ],
            regionStyleMap: {
                R1: { color: '#96D978' },
                R2: { color: '#65B7EE' },
                R3: { color: '#F0C461' },
                R4: { color: '#9A85DE' },
                R5: { color: '#E7A6C0' },
            },
        },
        preset: [{ row: 0, col: 0 }],
        solution: [
            { row: 0, col: 0 },
            { row: 1, col: 3 },
            { row: 2, col: 1 },
            { row: 3, col: 4 },
            { row: 4, col: 2 },
        ],
    },
    hardD: {
        sizeTier: '5x5',
        difficulty: 'hard',
        coinReward: 10,
        board: {
            rows: 5,
            cols: 5,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R4', 'R2', 'R2'],
                ['R3', 'R4', 'R4', 'R4', 'R2'],
                ['R3', 'R3', 'R5', 'R4', 'R5'],
                ['R3', 'R5', 'R5', 'R5', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#F1C865' },
                R2: { color: '#70BBF0' },
                R3: { color: '#9ED981' },
                R4: { color: '#9C88DF' },
                R5: { color: '#E7A3BC' },
            },
        },
        preset: [{ row: 4, col: 1 }],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 4 },
            { row: 2, col: 0 },
            { row: 3, col: 3 },
            { row: 4, col: 1 },
        ],
    },
    expertA: {
        sizeTier: '6x6',
        difficulty: 'normal',
        coinReward: 12,
        board: {
            rows: 6,
            cols: 6,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2'],
                ['R3', 'R1', 'R4', 'R1', 'R2', 'R5'],
                ['R3', 'R4', 'R4', 'R2', 'R2', 'R5'],
                ['R3', 'R3', 'R4', 'R6', 'R2', 'R5'],
                ['R3', 'R3', 'R4', 'R6', 'R6', 'R5'],
                ['R3', 'R3', 'R6', 'R6', 'R6', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#97D879' },
                R2: { color: '#64B7EE' },
                R3: { color: '#F0C464' },
                R4: { color: '#9B86E0' },
                R5: { color: '#E9A5C2' },
                R6: { color: '#76C6AF' },
            },
        },
        preset: [{ row: 2, col: 0 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 0 },
            { row: 3, col: 2 },
            { row: 4, col: 5 },
            { row: 5, col: 3 },
        ],
    },
    expertB: {
        sizeTier: '6x6',
        difficulty: 'hard',
        coinReward: 14,
        board: {
            rows: 6,
            cols: 6,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2'],
                ['R1', 'R3', 'R1', 'R3', 'R2', 'R2'],
                ['R5', 'R3', 'R3', 'R3', 'R2', 'R2'],
                ['R5', 'R5', 'R4', 'R4', 'R4', 'R2'],
                ['R5', 'R5', 'R4', 'R6', 'R4', 'R2'],
                ['R5', 'R5', 'R6', 'R6', 'R6', 'R6'],
            ],
            regionStyleMap: {
                R1: { color: '#9EDB7F' },
                R2: { color: '#6BB9F1' },
                R3: { color: '#EEC764' },
                R4: { color: '#9D89E2' },
                R5: { color: '#E7A4C0' },
                R6: { color: '#7FC8B5' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 5 },
            { row: 2, col: 1 },
            { row: 3, col: 4 },
            { row: 4, col: 0 },
            { row: 5, col: 3 },
        ],
    },
    expertC: {
        sizeTier: '6x6',
        difficulty: 'hard',
        coinReward: 16,
        board: {
            rows: 6,
            cols: 6,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R3', 'R3'],
                ['R2', 'R2', 'R1', 'R1', 'R3', 'R3'],
                ['R2', 'R4', 'R4', 'R5', 'R3', 'R3'],
                ['R2', 'R4', 'R4', 'R5', 'R5', 'R5'],
                ['R2', 'R4', 'R4', 'R6', 'R6', 'R5'],
                ['R2', 'R4', 'R6', 'R6', 'R6', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#9CD97E' },
                R2: { color: '#E8A1BD' },
                R3: { color: '#63B7EE' },
                R4: { color: '#F0C55F' },
                R5: { color: '#9B86DE' },
                R6: { color: '#79C7B1' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 3 },
            { row: 1, col: 0 },
            { row: 2, col: 4 },
            { row: 3, col: 1 },
            { row: 4, col: 5 },
            { row: 5, col: 2 },
        ],
    },
    expertD: {
        sizeTier: '6x6',
        difficulty: 'normal',
        coinReward: 12,
        board: {
            rows: 6,
            cols: 6,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2', 'R2', 'R3'],
                ['R1', 'R4', 'R4', 'R2', 'R3', 'R3'],
                ['R1', 'R4', 'R4', 'R5', 'R5', 'R3'],
                ['R6', 'R4', 'R5', 'R5', 'R5', 'R3'],
                ['R6', 'R6', 'R6', 'R5', 'R3', 'R3'],
                ['R6', 'R6', 'R6', 'R6', 'R3', 'R3'],
            ],
            regionStyleMap: {
                R1: { color: '#97D87C' },
                R2: { color: '#68B9F0' },
                R3: { color: '#E8A3BE' },
                R4: { color: '#F0C765' },
                R5: { color: '#9A86DE' },
                R6: { color: '#78C7B2' },
            },
        },
        preset: [{ row: 0, col: 3 }],
        solution: [
            { row: 0, col: 3 },
            { row: 1, col: 0 },
            { row: 2, col: 5 },
            { row: 3, col: 2 },
            { row: 4, col: 4 },
            { row: 5, col: 1 },
        ],
    },
    expertE: {
        sizeTier: '6x6',
        difficulty: 'hard',
        coinReward: 14,
        board: {
            rows: 6,
            cols: 6,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2'],
                ['R3', 'R1', 'R4', 'R4', 'R2', 'R5'],
                ['R3', 'R4', 'R4', 'R4', 'R5', 'R5'],
                ['R3', 'R3', 'R4', 'R6', 'R6', 'R5'],
                ['R3', 'R6', 'R6', 'R6', 'R5', 'R5'],
                ['R3', 'R6', 'R6', 'R6', 'R5', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#F0C45F' },
                R2: { color: '#67B8EF' },
                R3: { color: '#9FDA82' },
                R4: { color: '#9C88DF' },
                R5: { color: '#E6A2BB' },
                R6: { color: '#79C8B3' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 0 },
            { row: 3, col: 5 },
            { row: 4, col: 2 },
            { row: 5, col: 4 },
        ],
    },
    expertF: {
        sizeTier: '6x6',
        difficulty: 'hard',
        coinReward: 16,
        board: {
            rows: 6,
            cols: 6,
            regionGrid: [
                ['R1', 'R1', 'R2', 'R2', 'R2', 'R3'],
                ['R1', 'R4', 'R2', 'R5', 'R2', 'R3'],
                ['R4', 'R4', 'R5', 'R5', 'R3', 'R3'],
                ['R4', 'R6', 'R6', 'R5', 'R5', 'R3'],
                ['R4', 'R6', 'R6', 'R6', 'R5', 'R3'],
                ['R4', 'R4', 'R6', 'R6', 'R3', 'R3'],
            ],
            regionStyleMap: {
                R1: { color: '#9DDA80' },
                R2: { color: '#69B9F0' },
                R3: { color: '#E8A4C0' },
                R4: { color: '#F1C768' },
                R5: { color: '#9B87DE' },
                R6: { color: '#77C6AF' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 5 },
            { row: 2, col: 0 },
            { row: 3, col: 3 },
            { row: 4, col: 1 },
            { row: 5, col: 4 },
        ],
    },
    masterA: {
        sizeTier: '7x7',
        difficulty: 'normal',
        coinReward: 16,
        board: {
            rows: 7,
            cols: 7,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R3', 'R3', 'R3', 'R3', 'R3', 'R4', 'R4'],
                ['R3', 'R3', 'R4', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6'],
                ['R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6'],
                ['R7', 'R7', 'R7', 'R7', 'R7', 'R7', 'R7'],
            ],
            regionStyleMap: {
                R1: { color: '#9DDA82' },
                R2: { color: '#6BB9F0' },
                R3: { color: '#F0C566' },
                R4: { color: '#9B88DF' },
                R5: { color: '#E7A4BD' },
                R6: { color: '#7BC8B2' },
                R7: { color: '#F2D67D' },
            },
        },
        preset: [{ row: 0, col: 1 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 5 },
            { row: 2, col: 0 },
            { row: 3, col: 3 },
            { row: 4, col: 2 },
            { row: 5, col: 6 },
            { row: 6, col: 4 },
        ],
    },
    masterB: {
        sizeTier: '7x7',
        difficulty: 'hard',
        coinReward: 18,
        board: {
            rows: 7,
            cols: 7,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R3', 'R3', 'R2', 'R2', 'R2'],
                ['R1', 'R3', 'R3', 'R3', 'R3', 'R4', 'R4'],
                ['R5', 'R5', 'R3', 'R6', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R6', 'R6', 'R6', 'R4', 'R4'],
                ['R5', 'R6', 'R6', 'R6', 'R7', 'R7', 'R7'],
                ['R5', 'R5', 'R6', 'R7', 'R7', 'R7', 'R7'],
            ],
            regionStyleMap: {
                R1: { color: '#9DD983' },
                R2: { color: '#6CB9F0' },
                R3: { color: '#F1C76A' },
                R4: { color: '#9A86DE' },
                R5: { color: '#E5A0BC' },
                R6: { color: '#78C7B0' },
                R7: { color: '#F0D277' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 3 },
            { row: 3, col: 6 },
            { row: 4, col: 0 },
            { row: 5, col: 2 },
            { row: 6, col: 5 },
        ],
    },
    masterC: {
        sizeTier: '7x7',
        difficulty: 'hard',
        coinReward: 20,
        board: {
            rows: 7,
            cols: 7,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4'],
                ['R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6'],
                ['R5', 'R5', 'R5', 'R5', 'R6', 'R7', 'R7'],
                ['R6', 'R6', 'R7', 'R7', 'R7', 'R7', 'R7'],
            ],
            regionStyleMap: {
                R1: { color: '#97D87A' },
                R2: { color: '#67B7EF' },
                R3: { color: '#EFC35E' },
                R4: { color: '#9C87DE' },
                R5: { color: '#EAA5C5' },
                R6: { color: '#78C8B2' },
                R7: { color: '#F0D06F' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 5 },
            { row: 2, col: 3 },
            { row: 3, col: 6 },
            { row: 4, col: 0 },
            { row: 5, col: 4 },
            { row: 6, col: 2 },
        ],
    },
    masterD: {
        sizeTier: '7x7',
        difficulty: 'normal',
        coinReward: 18,
        board: {
            rows: 7,
            cols: 7,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R3'],
                ['R1', 'R4', 'R1', 'R2', 'R2', 'R3', 'R3'],
                ['R4', 'R4', 'R4', 'R5', 'R5', 'R3', 'R3'],
                ['R4', 'R6', 'R5', 'R5', 'R5', 'R3', 'R7'],
                ['R6', 'R6', 'R6', 'R5', 'R7', 'R7', 'R7'],
                ['R6', 'R6', 'R6', 'R7', 'R7', 'R7', 'R7'],
                ['R6', 'R6', 'R6', 'R7', 'R7', 'R7', 'R7'],
            ],
            regionStyleMap: {
                R1: { color: '#9FDA82' },
                R2: { color: '#69B8EF' },
                R3: { color: '#E7A2BE' },
                R4: { color: '#F1C766' },
                R5: { color: '#9B88DE' },
                R6: { color: '#77C6AF' },
                R7: { color: '#F0D274' },
            },
        },
        preset: [{ row: 0, col: 3 }],
        solution: [
            { row: 0, col: 3 },
            { row: 1, col: 0 },
            { row: 2, col: 5 },
            { row: 3, col: 2 },
            { row: 4, col: 6 },
            { row: 5, col: 1 },
            { row: 6, col: 4 },
        ],
    },
    masterE: {
        sizeTier: '7x7',
        difficulty: 'hard',
        coinReward: 20,
        board: {
            rows: 7,
            cols: 7,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R3', 'R3', 'R2', 'R2', 'R2'],
                ['R4', 'R3', 'R3', 'R3', 'R3', 'R2', 'R5'],
                ['R4', 'R4', 'R3', 'R6', 'R6', 'R5', 'R5'],
                ['R4', 'R4', 'R6', 'R6', 'R6', 'R5', 'R5'],
                ['R4', 'R7', 'R7', 'R6', 'R6', 'R5', 'R5'],
                ['R7', 'R7', 'R7', 'R7', 'R7', 'R5', 'R5'],
            ],
            regionStyleMap: {
                R1: { color: '#98D87A' },
                R2: { color: '#66B7EE' },
                R3: { color: '#EFC45F' },
                R4: { color: '#E7A5C4' },
                R5: { color: '#9A86DD' },
                R6: { color: '#77C7B0' },
                R7: { color: '#F0D578' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 6 },
            { row: 2, col: 3 },
            { row: 3, col: 0 },
            { row: 4, col: 4 },
            { row: 5, col: 2 },
            { row: 6, col: 5 },
        ],
    },
    legendA: {
        sizeTier: '8x8',
        difficulty: 'hard',
        coinReward: 20,
        board: {
            rows: 8,
            cols: 8,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4'],
                ['R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6'],
                ['R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
            ],
            regionStyleMap: {
                R1: { color: '#9DDA80' },
                R2: { color: '#6AB9F0' },
                R3: { color: '#F1C769' },
                R4: { color: '#9B87DE' },
                R5: { color: '#E7A5BF' },
                R6: { color: '#79C8B3' },
                R7: { color: '#F1D578' },
                R8: { color: '#8CC3E9' },
            },
        },
        preset: [{ row: 0, col: 1 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 6 },
            { row: 2, col: 0 },
            { row: 3, col: 5 },
            { row: 4, col: 2 },
            { row: 5, col: 7 },
            { row: 6, col: 3 },
            { row: 7, col: 4 },
        ],
    },
    legendB: {
        sizeTier: '8x8',
        difficulty: 'hard',
        coinReward: 22,
        board: {
            rows: 8,
            cols: 8,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R2'],
                ['R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4'],
                ['R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6', 'R6'],
                ['R5', 'R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
                ['R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8', 'R8'],
            ],
            regionStyleMap: {
                R1: { color: '#9FDB83' },
                R2: { color: '#6BB8EF' },
                R3: { color: '#F0C45D' },
                R4: { color: '#9D88E0' },
                R5: { color: '#E8A5C2' },
                R6: { color: '#78C6AF' },
                R7: { color: '#F2D87F' },
                R8: { color: '#88C2E8' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 2 },
            { row: 1, col: 5 },
            { row: 2, col: 0 },
            { row: 3, col: 6 },
            { row: 4, col: 3 },
            { row: 5, col: 1 },
            { row: 6, col: 7 },
            { row: 7, col: 4 },
        ],
    },
    legendC: {
        sizeTier: '8x8',
        difficulty: 'hard',
        coinReward: 24,
        board: {
            rows: 8,
            cols: 8,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R3', 'R3'],
                ['R1', 'R1', 'R3', 'R3', 'R3', 'R3', 'R4', 'R4'],
                ['R5', 'R5', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R4', 'R4'],
                ['R5', 'R5', 'R6', 'R6', 'R6', 'R6', 'R6', 'R6'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
            ],
            regionStyleMap: {
                R1: { color: '#97D87B' },
                R2: { color: '#66B7EE' },
                R3: { color: '#EFC35E' },
                R4: { color: '#9A86DD' },
                R5: { color: '#E8A6C4' },
                R6: { color: '#76C5AE' },
                R7: { color: '#F0D374' },
                R8: { color: '#8BC1E7' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 6 },
            { row: 3, col: 7 },
            { row: 4, col: 0 },
            { row: 5, col: 3 },
            { row: 6, col: 2 },
            { row: 7, col: 5 },
        ],
    },
    legendD: {
        sizeTier: '8x8',
        difficulty: 'hard',
        coinReward: 22,
        board: {
            rows: 8,
            cols: 8,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R3'],
                ['R1', 'R1', 'R4', 'R4', 'R2', 'R2', 'R3', 'R3'],
                ['R1', 'R4', 'R4', 'R4', 'R5', 'R3', 'R3', 'R3'],
                ['R6', 'R6', 'R4', 'R5', 'R5', 'R5', 'R3', 'R8'],
                ['R6', 'R6', 'R6', 'R5', 'R5', 'R7', 'R8', 'R8'],
                ['R6', 'R6', 'R7', 'R7', 'R7', 'R7', 'R8', 'R8'],
                ['R6', 'R7', 'R7', 'R7', 'R7', 'R7', 'R8', 'R8'],
                ['R6', 'R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8'],
            ],
            regionStyleMap: {
                R1: { color: '#9ED981' },
                R2: { color: '#6CB9F0' },
                R3: { color: '#E9A5C3' },
                R4: { color: '#F1C768' },
                R5: { color: '#9C88DE' },
                R6: { color: '#78C7B1' },
                R7: { color: '#F0D273' },
                R8: { color: '#89C2E8' },
            },
        },
        preset: [{ row: 0, col: 4 }],
        solution: [
            { row: 0, col: 4 },
            { row: 1, col: 0 },
            { row: 2, col: 6 },
            { row: 3, col: 2 },
            { row: 4, col: 7 },
            { row: 5, col: 3 },
            { row: 6, col: 1 },
            { row: 7, col: 5 },
        ],
    },
    legendE: {
        sizeTier: '8x8',
        difficulty: 'hard',
        coinReward: 24,
        board: {
            rows: 8,
            cols: 8,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R3', 'R3', 'R1', 'R2', 'R2', 'R4', 'R4'],
                ['R3', 'R3', 'R3', 'R3', 'R2', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R3', 'R6', 'R6', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R6', 'R6', 'R6', 'R6', 'R4', 'R8'],
                ['R5', 'R7', 'R7', 'R6', 'R6', 'R8', 'R8', 'R8'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8'],
            ],
            regionStyleMap: {
                R1: { color: '#98D97A' },
                R2: { color: '#69B8EF' },
                R3: { color: '#F0C560' },
                R4: { color: '#E6A1BD' },
                R5: { color: '#9B87DE' },
                R6: { color: '#79C8B2' },
                R7: { color: '#F1D578' },
                R8: { color: '#87C0E7' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 6 },
            { row: 3, col: 0 },
            { row: 4, col: 3 },
            { row: 5, col: 7 },
            { row: 6, col: 2 },
            { row: 7, col: 5 },
        ],
    },
    epicA: {
        sizeTier: '9x9',
        difficulty: 'hard',
        coinReward: 24,
        board: {
            rows: 9,
            cols: 9,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R4', 'R4', 'R4', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6'],
                ['R4', 'R4', 'R4', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6'],
                ['R4', 'R4', 'R4', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6'],
                ['R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9'],
                ['R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9'],
                ['R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9'],
            ],
            regionStyleMap: {
                R1: { color: '#9ED981' },
                R2: { color: '#6AB8EF' },
                R3: { color: '#E8A4C1' },
                R4: { color: '#F1C767' },
                R5: { color: '#9B87DE' },
                R6: { color: '#79C8B3' },
                R7: { color: '#F1D576' },
                R8: { color: '#88C1E7' },
                R9: { color: '#C8D98B' },
            },
        },
        preset: [{ row: 0, col: 1 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 7 },
            { row: 3, col: 0 },
            { row: 4, col: 3 },
            { row: 5, col: 6 },
            { row: 6, col: 2 },
            { row: 7, col: 5 },
            { row: 8, col: 8 },
        ],
    },
    epicB: {
        sizeTier: '9x9',
        difficulty: 'hard',
        coinReward: 26,
        board: {
            rows: 9,
            cols: 9,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R3', 'R3'],
                ['R1', 'R1', 'R4', 'R4', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R1', 'R4', 'R4', 'R4', 'R5', 'R5', 'R3', 'R3', 'R3'],
                ['R6', 'R6', 'R4', 'R5', 'R5', 'R5', 'R3', 'R9', 'R9'],
                ['R6', 'R6', 'R6', 'R5', 'R5', 'R7', 'R9', 'R9', 'R9'],
                ['R6', 'R6', 'R7', 'R7', 'R7', 'R7', 'R9', 'R9', 'R9'],
                ['R6', 'R8', 'R8', 'R7', 'R7', 'R7', 'R9', 'R9', 'R9'],
                ['R8', 'R8', 'R8', 'R8', 'R7', 'R7', 'R9', 'R9', 'R9'],
                ['R8', 'R8', 'R8', 'R8', 'R8', 'R7', 'R7', 'R7', 'R7'],
            ],
            regionStyleMap: {
                R1: { color: '#99D77B' },
                R2: { color: '#69B8EF' },
                R3: { color: '#E7A1BC' },
                R4: { color: '#F0C35E' },
                R5: { color: '#9C88DF' },
                R6: { color: '#78C6AF' },
                R7: { color: '#F0D06F' },
                R8: { color: '#89C2E8' },
                R9: { color: '#C7D786' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 7 },
            { row: 3, col: 2 },
            { row: 4, col: 8 },
            { row: 5, col: 5 },
            { row: 6, col: 0 },
            { row: 7, col: 3 },
            { row: 8, col: 6 },
        ],
    },
    epicC: {
        sizeTier: '9x9',
        difficulty: 'hard',
        coinReward: 28,
        board: {
            rows: 9,
            cols: 9,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R1', 'R1', 'R4', 'R4', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R4', 'R4', 'R4', 'R4', 'R5', 'R2', 'R2', 'R3', 'R3'],
                ['R4', 'R4', 'R6', 'R5', 'R5', 'R5', 'R2', 'R9', 'R9'],
                ['R6', 'R6', 'R6', 'R5', 'R5', 'R7', 'R9', 'R9', 'R9'],
                ['R6', 'R6', 'R6', 'R7', 'R7', 'R7', 'R9', 'R9', 'R9'],
                ['R6', 'R8', 'R8', 'R7', 'R7', 'R7', 'R9', 'R9', 'R9'],
                ['R8', 'R8', 'R8', 'R8', 'R7', 'R7', 'R7', 'R7', 'R9'],
                ['R8', 'R8', 'R8', 'R8', 'R8', 'R8', 'R7', 'R7', 'R7'],
            ],
            regionStyleMap: {
                R1: { color: '#9CD87F' },
                R2: { color: '#67B7EE' },
                R3: { color: '#E8A5C2' },
                R4: { color: '#F1C767' },
                R5: { color: '#9A86DD' },
                R6: { color: '#79C8B2' },
                R7: { color: '#F1D476' },
                R8: { color: '#88C0E6' },
                R9: { color: '#C3D684' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 0 },
            { row: 1, col: 4 },
            { row: 2, col: 7 },
            { row: 3, col: 2 },
            { row: 4, col: 8 },
            { row: 5, col: 5 },
            { row: 6, col: 1 },
            { row: 7, col: 3 },
            { row: 8, col: 6 },
        ],
    },
    finalA: {
        sizeTier: '10x10',
        difficulty: 'hard',
        coinReward: 26,
        board: {
            rows: 10,
            cols: 10,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R2'],
                ['R3', 'R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4', 'R4'],
                ['R3', 'R3', 'R3', 'R3', 'R3', 'R4', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6', 'R6'],
                ['R5', 'R5', 'R5', 'R5', 'R5', 'R6', 'R6', 'R6', 'R6', 'R6'],
                ['R7', 'R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8', 'R8'],
                ['R7', 'R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R8', 'R8'],
                ['R9', 'R9', 'R9', 'R9', 'R9', 'R10', 'R10', 'R10', 'R10', 'R10'],
                ['R9', 'R9', 'R9', 'R9', 'R9', 'R10', 'R10', 'R10', 'R10', 'R10'],
            ],
            regionStyleMap: {
                R1: { color: '#9ED981' },
                R2: { color: '#6AB8EF' },
                R3: { color: '#E8A4C1' },
                R4: { color: '#F1C767' },
                R5: { color: '#9B87DE' },
                R6: { color: '#79C8B3' },
                R7: { color: '#F1D576' },
                R8: { color: '#88C1E7' },
                R9: { color: '#C8D98B' },
                R10: { color: '#E4C0E9' },
            },
        },
        preset: [{ row: 0, col: 1 }],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 6 },
            { row: 2, col: 0 },
            { row: 3, col: 5 },
            { row: 4, col: 2 },
            { row: 5, col: 7 },
            { row: 6, col: 3 },
            { row: 7, col: 8 },
            { row: 8, col: 4 },
            { row: 9, col: 9 },
        ],
    },
    finalB: {
        sizeTier: '10x10',
        difficulty: 'hard',
        coinReward: 28,
        board: {
            rows: 10,
            cols: 10,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R3', 'R3'],
                ['R1', 'R1', 'R4', 'R4', 'R2', 'R2', 'R2', 'R3', 'R3', 'R3'],
                ['R1', 'R4', 'R4', 'R4', 'R5', 'R5', 'R3', 'R3', 'R3', 'R3'],
                ['R6', 'R6', 'R4', 'R5', 'R5', 'R5', 'R3', 'R10', 'R10', 'R10'],
                ['R6', 'R6', 'R6', 'R5', 'R5', 'R7', 'R10', 'R10', 'R10', 'R10'],
                ['R6', 'R6', 'R7', 'R7', 'R7', 'R7', 'R10', 'R10', 'R10', 'R10'],
                ['R6', 'R8', 'R8', 'R7', 'R7', 'R7', 'R10', 'R10', 'R10', 'R10'],
                ['R8', 'R8', 'R8', 'R8', 'R7', 'R9', 'R9', 'R9', 'R9', 'R10'],
                ['R8', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9', 'R9', 'R9', 'R9'],
                ['R8', 'R8', 'R8', 'R9', 'R9', 'R9', 'R9', 'R9', 'R9', 'R9'],
            ],
            regionStyleMap: {
                R1: { color: '#98D77A' },
                R2: { color: '#69B8EF' },
                R3: { color: '#E7A1BC' },
                R4: { color: '#F0C35E' },
                R5: { color: '#9C88DF' },
                R6: { color: '#78C6AF' },
                R7: { color: '#F0D06F' },
                R8: { color: '#89C2E8' },
                R9: { color: '#C7D786' },
                R10: { color: '#E6BDE7' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 4 },
            { row: 2, col: 8 },
            { row: 3, col: 2 },
            { row: 4, col: 9 },
            { row: 5, col: 5 },
            { row: 6, col: 0 },
            { row: 7, col: 7 },
            { row: 8, col: 3 },
            { row: 9, col: 6 },
        ],
    },
    finalC: {
        sizeTier: '10x10',
        difficulty: 'hard',
        coinReward: 30,
        board: {
            rows: 10,
            cols: 10,
            regionGrid: [
                ['R1', 'R1', 'R1', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R2'],
                ['R1', 'R1', 'R3', 'R3', 'R1', 'R2', 'R2', 'R4', 'R4', 'R2'],
                ['R3', 'R3', 'R3', 'R3', 'R3', 'R2', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R3', 'R6', 'R6', 'R4', 'R4', 'R4', 'R4', 'R4'],
                ['R5', 'R5', 'R6', 'R6', 'R6', 'R6', 'R4', 'R10', 'R10', 'R10'],
                ['R5', 'R7', 'R7', 'R6', 'R6', 'R10', 'R10', 'R10', 'R10', 'R10'],
                ['R7', 'R7', 'R7', 'R7', 'R8', 'R8', 'R10', 'R10', 'R10', 'R10'],
                ['R7', 'R7', 'R7', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9', 'R10'],
                ['R7', 'R7', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9', 'R9', 'R9'],
                ['R8', 'R8', 'R8', 'R8', 'R9', 'R9', 'R9', 'R9', 'R9', 'R9'],
            ],
            regionStyleMap: {
                R1: { color: '#9CD87F' },
                R2: { color: '#67B7EE' },
                R3: { color: '#E8A5C2' },
                R4: { color: '#F1C767' },
                R5: { color: '#9A86DD' },
                R6: { color: '#79C8B2' },
                R7: { color: '#F1D476' },
                R8: { color: '#88C0E6' },
                R9: { color: '#C3D684' },
                R10: { color: '#E4B9E5' },
            },
        },
        preset: [],
        solution: [
            { row: 0, col: 1 },
            { row: 1, col: 5 },
            { row: 2, col: 8 },
            { row: 3, col: 0 },
            { row: 4, col: 3 },
            { row: 5, col: 7 },
            { row: 6, col: 4 },
            { row: 7, col: 9 },
            { row: 8, col: 2 },
            { row: 9, col: 6 },
        ],
    },
} satisfies Record<string, BaseTemplate>;

const MAINLINE_LEVEL_POOL_LIBRARY: Record<string, ChapterPlan[]> = {
    '4x4-gentle': [
        { template: 'simpleA', transform: 'none' },
        { template: 'simpleB', transform: 'none' },
        { template: 'simpleC', transform: 'none' },
        { template: 'simpleD', transform: 'none' },
        { template: 'simpleA', transform: 'flipH' },
        { template: 'simpleC', transform: 'flipV' },
    ],
    '4x4-standard': [
        { template: 'normalA', transform: 'none' },
        { template: 'normalB', transform: 'none' },
        { template: 'normalC', transform: 'none' },
        { template: 'normalD', transform: 'none' },
        { template: 'normalA', transform: 'flipH' },
    ],
    '4x4-dense': [
        { template: 'normalB', transform: 'transpose' },
        { template: 'normalD', transform: 'rotate180' },
        { template: 'normalA', transform: 'transpose' },
    ],
    '5x5-gentle': [
        { template: 'hardA', transform: 'none' },
        { template: 'hardB', transform: 'none' },
        { template: 'hardC', transform: 'none' },
        { template: 'hardD', transform: 'none' },
        { template: 'hardB', transform: 'transpose' },
        { template: 'hardC', transform: 'flipV' },
        { template: 'hardC', transform: 'rotate180' },
        { template: 'hardD', transform: 'flipH' },
        { template: 'hardA', transform: 'flipV' },
        { template: 'hardC', transform: 'rotate180' },
        { template: 'hardD', transform: 'transpose' },
    ],
    '5x5-standard': [
        { template: 'hardA', transform: 'transpose' },
        { template: 'hardB', transform: 'rotate180' },
        { template: 'hardC', transform: 'flipH' },
        { template: 'hardB', transform: 'flipV' },
        { template: 'hardD', transform: 'flipV' },
        { template: 'hardC', transform: 'rotate180' },
        { template: 'hardD', transform: 'transpose' },
        { template: 'hardA', transform: 'flipV' },
    ],
    '5x5-dense': [
        { template: 'hardA', transform: 'rotate180' },
        { template: 'hardB', transform: 'flipH' },
        { template: 'hardC', transform: 'transpose' },
        { template: 'hardD', transform: 'rotate180' },
    ],
    '6x6-gentle': [
        { template: 'expertA', transform: 'none' },
        { template: 'expertB', transform: 'none' },
        { template: 'expertD', transform: 'none' },
        { template: 'expertA', transform: 'flipH' },
        { template: 'expertD', transform: 'flipV' },
        { template: 'expertB', transform: 'transpose' },
        { template: 'expertA', transform: 'rotate180' },
        { template: 'expertD', transform: 'transpose' },
        { template: 'expertB', transform: 'flipV' },
        { template: 'expertD', transform: 'rotate180' },
    ],
    '6x6-standard': [
        { template: 'expertC', transform: 'none' },
        { template: 'expertE', transform: 'none' },
        { template: 'expertB', transform: 'flipH' },
        { template: 'expertC', transform: 'flipV' },
        { template: 'expertE', transform: 'transpose' },
        { template: 'expertC', transform: 'rotate180' },
        { template: 'expertE', transform: 'flipH' },
    ],
    '6x6-dense': [
        { template: 'expertF', transform: 'none' },
        { template: 'expertC', transform: 'transpose' },
        { template: 'expertF', transform: 'rotate180' },
        { template: 'expertE', transform: 'rotate180' },
    ],
    '7x7-gentle': [
        { template: 'masterA', transform: 'none' },
        { template: 'masterB', transform: 'none' },
        { template: 'masterC', transform: 'none' },
        { template: 'masterD', transform: 'none' },
        { template: 'masterE', transform: 'none' },
        { template: 'masterA', transform: 'flipH' },
        { template: 'masterB', transform: 'transpose' },
        { template: 'masterC', transform: 'flipV' },
        { template: 'masterD', transform: 'flipV' },
    ],
    '7x7-standard': [
        { template: 'masterD', transform: 'flipH' },
        { template: 'masterE', transform: 'none' },
        { template: 'masterB', transform: 'flipH' },
        { template: 'masterC', transform: 'rotate180' },
        { template: 'masterA', transform: 'transpose' },
        { template: 'masterB', transform: 'rotate180' },
        { template: 'masterC', transform: 'transpose' },
        { template: 'masterD', transform: 'transpose' },
    ],
    '7x7-dense': [
        { template: 'masterC', transform: 'flipH' },
        { template: 'masterE', transform: 'flipH' },
        { template: 'masterB', transform: 'rotate180' },
        { template: 'masterA', transform: 'flipV' },
    ],
    '8x8-gentle': [
        { template: 'legendA', transform: 'none' },
        { template: 'legendB', transform: 'none' },
        { template: 'legendC', transform: 'none' },
        { template: 'legendD', transform: 'none' },
        { template: 'legendE', transform: 'none' },
        { template: 'legendA', transform: 'flipH' },
        { template: 'legendB', transform: 'transpose' },
        { template: 'legendC', transform: 'flipV' },
    ],
    '8x8-standard': [
        { template: 'legendD', transform: 'flipH' },
        { template: 'legendE', transform: 'none' },
        { template: 'legendB', transform: 'flipH' },
        { template: 'legendC', transform: 'rotate180' },
        { template: 'legendA', transform: 'transpose' },
        { template: 'legendB', transform: 'rotate180' },
        { template: 'legendC', transform: 'transpose' },
        { template: 'legendD', transform: 'transpose' },
    ],
    '8x8-dense': [
        { template: 'legendA', transform: 'rotate180' },
        { template: 'legendE', transform: 'flipH' },
        { template: 'legendC', transform: 'flipH' },
        { template: 'legendB', transform: 'flipV' },
    ],
    '9x9-gentle': [
        { template: 'epicA', transform: 'none' },
        { template: 'epicB', transform: 'none' },
        { template: 'epicC', transform: 'none' },
        { template: 'epicA', transform: 'flipH' },
        { template: 'epicB', transform: 'transpose' },
    ],
    '9x9-standard': [
        { template: 'epicB', transform: 'flipH' },
        { template: 'epicC', transform: 'rotate180' },
        { template: 'epicA', transform: 'transpose' },
        { template: 'epicB', transform: 'rotate180' },
        { template: 'epicC', transform: 'transpose' },
    ],
    '9x9-dense': [
        { template: 'epicA', transform: 'rotate180' },
        { template: 'epicC', transform: 'flipH' },
    ],
    '10x10-gentle': [
        { template: 'finalA', transform: 'none' },
        { template: 'finalB', transform: 'none' },
        { template: 'finalC', transform: 'none' },
    ],
    '10x10-standard': [
        { template: 'finalA', transform: 'transpose' },
        { template: 'finalB', transform: 'flipH' },
        { template: 'finalC', transform: 'rotate180' },
        { template: 'finalB', transform: 'transpose' },
    ],
    '10x10-dense': [{ template: 'finalC', transform: 'flipH' }],
};

const MAINLINE_LEVEL_PLANS = buildMainlineLevelPlans(buildMainlineCampaignBucketEntries('live'));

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
    const safeIndex = Math.max(0, Math.min(MAINLINE_LEVEL_PLANS.length - 1, index));
    return buildLevelFromTemplate(MAINLINE_LEVEL_PLANS[safeIndex]);
}

export function getMainLevelDefinitionById(levelId: string): LevelDefinition | null {
    const index = findMainLevelIndexById(levelId);
    if (index < 0) {
        return null;
    }
    return getMainLevelDefinition(index);
}

export function findMainLevelIndexById(levelId: string): number {
    for (let index = 0; index < MAINLINE_LEVEL_PLANS.length; index += 1) {
        const plan = MAINLINE_LEVEL_PLANS[index];
        if (buildLevelId(plan.chapterIndex, plan.chapterLevelIndex) === levelId) {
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
    return MAINLINE_LEVEL_PLANS.length;
}

export function getMainLevelBucketId(index = 0): string | null {
    if (MAINLINE_LEVEL_PLANS.length <= 0) {
        return null;
    }
    const safeIndex = Math.max(0, Math.min(MAINLINE_LEVEL_PLANS.length - 1, index));
    const plan = MAINLINE_LEVEL_PLANS[safeIndex];
    if (!plan) {
        return null;
    }
    return plan.bucketId;
}

export function getMainlineRouteId(chapterId = IMPLEMENTED_MAINLINE_CHAPTER_ID): string {
    for (let index = 0; index < CURRENT_CHAPTER_LEVEL_POOL_BINDINGS.length; index += 1) {
        const binding = CURRENT_CHAPTER_LEVEL_POOL_BINDINGS[index];
        if (binding.chapterId === chapterId) {
            return binding.routeId;
        }
    }
    return 'route-01-onboarding';
}

export function toBoardDefinition(level: LevelDefinition): BoardDefinition {
    return {
        rows: level.board.rows,
        cols: level.board.cols,
        regionGrid: level.board.regionGrid,
        regionStyleMap: level.board.regionStyleMap,
        preset: level.preset.flowers,
        solution: level.solution.flowers,
        showCoordinates: level.showCoordinates ? true : false,
    };
}

export function validateLevelCoreRules(level: LevelDefinition): LevelCoreRuleValidation {
    return validateCoreRules(
        level.board.rows,
        level.board.cols,
        level.board.regionGrid,
        level.solution.flowers,
        level.preset.flowers,
    );
}

function buildLevelFromTemplate(plan: RoutedChapterPlan): LevelDefinition {
    const template = BASE_TEMPLATES[plan.template];
    const transformedRegionGrid = transformGrid(template.board.regionGrid, plan.transform);
    const rows = transformedRegionGrid.length;
    const cols = transformedRegionGrid[0].length;
    const transformedPreset = template.preset.map((point) => transformPoint(point, rows, cols, plan.transform));
    const transformedSolution = template.solution.map((point) => transformPoint(point, rows, cols, plan.transform));
    const safeBoard = buildRuleSafeBoardData(
        rows,
        cols,
        transformedRegionGrid,
        transformedSolution,
        transformedPreset,
        plan.globalLevelIndex,
    );

    return {
        levelId: buildLevelId(plan.chapterIndex, plan.chapterLevelIndex),
        name: `\u7b2c ${plan.globalLevelIndex + 1} \u5173`,
        chapterName: plan.chapterName,
        chapterIndex: plan.chapterIndex,
        levelIndexInChapter: plan.chapterLevelIndex,
        sizeTier: template.sizeTier,
        difficulty: template.difficulty,
        coinReward: template.coinReward,
        subtitle: `${template.difficulty} / ${template.sizeTier}`,
        designNote: getDesignNote(template.difficulty),
        showCoordinates: true,
        board: {
            rows,
            cols,
            regionGrid: safeBoard.regionGrid,
            regionStyleMap: template.board.regionStyleMap,
        },
        preset: {
            flowers: safeBoard.preset,
        },
        solution: {
            flowers: safeBoard.solution,
        },
    };
}

function buildRuleSafeBoardData(
    rows: number,
    cols: number,
    regionGrid: string[][],
    solution: Array<LevelPoint>,
    preset: Array<LevelPoint>,
    seed: number,
): {
    regionGrid: string[][];
    solution: Array<LevelPoint>;
    preset: Array<LevelPoint>;
} {
    const initialValidation = validateCoreRules(rows, cols, regionGrid, solution, preset);
    if (initialValidation.valid) {
        return {
            regionGrid,
            solution,
            preset,
        };
    }

    const canKeepSolution =
        initialValidation.rowUnique &&
        initialValidation.columnUnique &&
        initialValidation.flowersNonAdjacent &&
        solution.length === rows &&
        rows === cols;
    let safeSolution = solution;
    if (!canKeepSolution) {
        safeSolution = buildRuleSafeSolution(rows, cols, seed, preset);
    }
    const safeRegionGrid = buildRegionGridFromSolution(rows, cols, safeSolution);
    const safePreset = selectRuleSafePreset(preset, safeSolution, preset.length, seed);

    return {
        regionGrid: safeRegionGrid,
        solution: safeSolution,
        preset: safePreset,
    };
}

function validateCoreRules(
    rows: number,
    cols: number,
    regionGrid: string[][],
    solution: Array<LevelPoint>,
    preset: Array<LevelPoint>,
): LevelCoreRuleValidation {
    const rowSet = new Set<number>();
    const columnSet = new Set<number>();
    const regionSet = new Set<string>();
    const solutionKeys = new Set<string>();
    let rowUnique = true;
    let columnUnique = true;
    let colorRegionUnique = true;
    let flowersNonAdjacent = true;

    for (let index = 0; index < solution.length; index += 1) {
        const flower = solution[index];
        const key = toPointKey(flower);
        solutionKeys.add(key);
        if (rowSet.has(flower.row)) {
            rowUnique = false;
        }
        if (columnSet.has(flower.col)) {
            columnUnique = false;
        }
        rowSet.add(flower.row);
        columnSet.add(flower.col);

        const regionId = getRegionId(regionGrid, flower);
        if (!regionId || regionSet.has(regionId)) {
            colorRegionUnique = false;
        }
        if (regionId) {
            regionSet.add(regionId);
        }
    }

    for (let index = 0; index < solution.length; index += 1) {
        for (let nextIndex = index + 1; nextIndex < solution.length; nextIndex += 1) {
            if (arePointsAdjacent(solution[index], solution[nextIndex])) {
                flowersNonAdjacent = false;
            }
        }
    }

    let presetInSolution = true;
    for (let index = 0; index < preset.length; index += 1) {
        if (!solutionKeys.has(toPointKey(preset[index]))) {
            presetInSolution = false;
            break;
        }
    }
    let expectedFlowerCount = Math.min(rows, cols);
    if (rows === cols) {
        expectedFlowerCount = rows;
    }
    const hasExpectedFlowerCount = solution.length === expectedFlowerCount;

    return {
        valid:
            hasExpectedFlowerCount &&
            rowUnique &&
            columnUnique &&
            colorRegionUnique &&
            flowersNonAdjacent &&
            presetInSolution,
        rowUnique,
        columnUnique,
        colorRegionUnique,
        flowersNonAdjacent,
        presetInSolution,
    };
}

function buildRuleSafeSolution(
    rows: number,
    cols: number,
    seed: number,
    lockedPoints: Array<LevelPoint>,
): Array<LevelPoint> {
    const lockedByRow = buildValidLockedRows(rows, cols, lockedPoints);
    const lockedSolution = solveRuleSafePermutation(rows, cols, seed, lockedByRow);
    if (lockedSolution.length > 0) {
        return lockedSolution;
    }

    const fallbackSolution = solveRuleSafePermutation(rows, cols, seed, new Map());
    if (fallbackSolution.length > 0) {
        return fallbackSolution;
    }
    return buildOddEvenSolution(Math.min(rows, cols));
}

function buildValidLockedRows(
    rows: number,
    cols: number,
    lockedPoints: Array<LevelPoint>,
): Map<number, number> {
    const lockedByRow = new Map<number, number>();
    const usedColumns = new Set<number>();

    for (let index = 0; index < lockedPoints.length; index += 1) {
        const point = lockedPoints[index];
        if (!isPointInside(point, rows, cols) || lockedByRow.has(point.row) || usedColumns.has(point.col)) {
            return new Map();
        }
        lockedByRow.set(point.row, point.col);
        usedColumns.add(point.col);
    }

    return lockedByRow;
}

function solveRuleSafePermutation(
    rows: number,
    cols: number,
    seed: number,
    lockedByRow: Map<number, number>,
): Array<LevelPoint> {
    if (rows !== cols) {
        return [];
    }

    const solution: Array<LevelPoint> = [];
    const usedColumns = new Set<number>();

    const visitRow = (row: number): boolean => {
        if (row >= rows) {
            return true;
        }

        const lockedColumn = lockedByRow.get(row);
        let candidates: Array<number> = [];
        if (typeof lockedColumn === 'number') {
            candidates = [lockedColumn];
        } else {
            candidates = buildColumnCandidateOrder(cols, seed, row);
        }

        for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
            const col = candidates[candidateIndex];
            if (usedColumns.has(col)) {
                continue;
            }
            const previous = solution[row - 1];
            if (previous && Math.abs(previous.col - col) <= 1) {
                continue;
            }

            solution[row] = { row, col };
            usedColumns.add(col);
            if (visitRow(row + 1)) {
                return true;
            }
            usedColumns.delete(col);
            solution.pop();
        }

        return false;
    };

    if (visitRow(0)) {
        return solution.map((point) => ({ ...point }));
    }
    return [];
}

function buildColumnCandidateOrder(cols: number, seed: number, row: number): Array<number> {
    return Array.from({ length: cols }, (_, col) => col).sort((left, right) => {
        const leftScore = hashCandidate(seed, row, left);
        const rightScore = hashCandidate(seed, row, right);
        return leftScore - rightScore || left - right;
    });
}

function hashCandidate(seed: number, row: number, col: number): number {
    return (seed * 1103515245 + row * 2654435761 + col * 97531) >>> 0;
}

function buildOddEvenSolution(size: number): Array<LevelPoint> {
    const columns = [
        ...Array.from({ length: Math.ceil(size / 2) }, (_, index) => index * 2 + 1).filter((col) => col < size),
        ...Array.from({ length: Math.ceil(size / 2) }, (_, index) => index * 2).filter((col) => col < size),
    ];
    return columns.map((col, row) => ({ row, col }));
}

function buildRegionGridFromSolution(
    rows: number,
    cols: number,
    solution: Array<LevelPoint>,
): string[][] {
    const regionGrid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''));
    const queue: Array<{ row: number; col: number; regionId: string }> = [];

    for (let index = 0; index < solution.length; index += 1) {
        const point = solution[index];
        const regionId = `R${index + 1}`;
        if (!isPointInside(point, rows, cols)) {
            continue;
        }
        regionGrid[point.row][point.col] = regionId;
        queue.push({ ...point, regionId });
    }

    const directions = [
        { row: -1, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 0 },
        { row: 0, col: -1 },
    ];
    let cursor = 0;
    while (cursor < queue.length) {
        const point = queue[cursor];
        cursor += 1;
        for (let directionIndex = 0; directionIndex < directions.length; directionIndex += 1) {
            const direction = directions[directionIndex];
            const next = {
                row: point.row + direction.row,
                col: point.col + direction.col,
            };
            if (!isPointInside(next, rows, cols) || regionGrid[next.row][next.col]) {
                continue;
            }
            regionGrid[next.row][next.col] = point.regionId;
            queue.push({ ...next, regionId: point.regionId });
        }
    }

    return regionGrid.map((row, rowIndex) =>
        row.map((regionId, colIndex) => regionId || `R${((rowIndex + colIndex) % Math.max(1, solution.length)) + 1}`),
    );
}

function selectRuleSafePreset(
    preset: Array<LevelPoint>,
    solution: Array<LevelPoint>,
    targetCount: number,
    seed: number,
): Array<LevelPoint> {
    if (targetCount <= 0) {
        return [];
    }

    const solutionKeys = new Set(solution.map(toPointKey));
    const selected: Array<LevelPoint> = [];
    const selectedKeys = new Set<string>();
    for (let index = 0; index < preset.length; index += 1) {
        const point = preset[index];
        const key = toPointKey(point);
        if (solutionKeys.has(key) && !selectedKeys.has(key)) {
            selected.push({ ...point });
            selectedKeys.add(key);
        }
        if (selected.length >= targetCount) {
            return selected;
        }
    }

    let offset = 0;
    if (solution.length > 0) {
        offset = seed % solution.length;
    }
    for (let index = 0; index < solution.length && selected.length < targetCount; index += 1) {
        const point = solution[(offset + index) % solution.length];
        const key = toPointKey(point);
        if (selectedKeys.has(key)) {
            continue;
        }
        selected.push({ ...point });
        selectedKeys.add(key);
    }

    return selected;
}

function getRegionId(regionGrid: string[][], point: { row: number; col: number }): string {
    const row = regionGrid[point.row];
    if (!row) {
        return '';
    }
    return row[point.col] || '';
}

function isPointInside(point: { row: number; col: number }, rows: number, cols: number): boolean {
    return point.row >= 0 && point.row < rows && point.col >= 0 && point.col < cols;
}

function arePointsAdjacent(left: { row: number; col: number }, right: { row: number; col: number }): boolean {
    return Math.abs(left.row - right.row) <= 1 && Math.abs(left.col - right.col) <= 1;
}

function toPointKey(point: { row: number; col: number }): string {
    return `${point.row},${point.col}`;
}

function buildMainlineLevelPlans(bucketEntries: MainlineCampaignBucketEntry[]): RoutedChapterPlan[] {
    const usageByBucket = new Map<string, number>();
    return bucketEntries.map((entry) => {
        const plans = MAINLINE_LEVEL_POOL_LIBRARY[entry.bucketId];
        if (!plans || plans.length <= 0) {
            throw new Error(`No mainline template library found for bucket ${entry.bucketId}.`);
        }
        const usedCount = usageByBucket.get(entry.bucketId);
        const usageCount = typeof usedCount === 'number' ? usedCount : 0;
        const plan = plans[usageCount];
        if (!plan) {
            throw new Error(`Bucket ${entry.bucketId} needs at least ${usageCount + 1} plans, only ${plans.length} configured.`);
        }
        let chapter = null;
        for (let chapterIndex = 0; chapterIndex < CHAPTER_DEFINITIONS.length; chapterIndex += 1) {
            const chapterEntry = CHAPTER_DEFINITIONS[chapterIndex];
            if (chapterEntry.id === entry.chapterId) {
                chapter = chapterEntry;
                break;
            }
        }
        if (!chapter) {
            throw new Error(`No chapter definition found for level entry chapter ${entry.chapterId}.`);
        }
        usageByBucket.set(entry.bucketId, usageCount + 1);
        return {
            bucketId: entry.bucketId,
            chapterId: entry.chapterId,
            chapterIndex: chapter.chapterIndex,
            chapterName: chapter.name,
            chapterLevelIndex: entry.chapterLevelIndex,
            globalLevelIndex: entry.globalLevelIndex,
            template: plan.template,
            transform: plan.transform,
        };
    });
}

function buildLevelId(chapterIndex: number, levelIndexInChapter: number): string {
    return `CH${String(chapterIndex).padStart(2, '0')}-L${String(levelIndexInChapter).padStart(3, '0')}`;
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
    let regionStyleMap: Record<string, RegionStyle> | undefined = undefined;
    if (level.board.regionStyleMap) {
        regionStyleMap = {};
        const keys = Object.keys(level.board.regionStyleMap);
        for (let index = 0; index < keys.length; index += 1) {
            const key = keys[index];
            regionStyleMap[key] = { ...level.board.regionStyleMap[key] };
        }
    }
    return {
        ...level,
        board: {
            rows: level.board.rows,
            cols: level.board.cols,
            regionGrid: level.board.regionGrid.map((row) => row.slice()),
            regionStyleMap,
        },
        preset: {
            flowers: level.preset.flowers.map((point) => ({ ...point })),
        },
        solution: {
            flowers: level.solution.flowers.map((point) => ({ ...point })),
        },
    };
}
