import type { BoardSizeTier } from './LevelDefinition';

export type MainlineSolvePressureTier = 'gentle' | 'standard' | 'dense';
export type MainlineUncertaintyBudget = 'none' | 'soft' | 'limited';
export type MainlineRegionShapeBias = 'regular' | 'mixed' | 'complex';

export interface NumberRange {
    min: number;
    max: number;
}

export interface RewardProfile {
    sunshine: number;
    coins: number;
}

export interface MainlineSolveTarget {
    presetFlowerCount: NumberRange;
    firstFlowerSteps: NumberRange;
    midgameInferenceDepth: NumberRange;
    uncertaintyBudget: MainlineUncertaintyBudget;
    regionShapeBias: MainlineRegionShapeBias;
    reward: RewardProfile;
    designGoal: string;
}

export interface MainlineBoardTierSpec {
    boardSize: BoardSizeTier;
    sideLength: number;
    cellCount: number;
    targetFlowerCount: number;
    targetRegionCount: number;
    stageLabel: string;
    stageGoal: string;
    productionNotes: string[];
    solveTargets: Record<MainlineSolvePressureTier, MainlineSolveTarget>;
}

export interface MainlineLevelPoolBucket {
    bucketId: string;
    boardSize: BoardSizeTier;
    solvePressure: MainlineSolvePressureTier;
    sideLength: number;
    targetFlowerCount: number;
    targetRegionCount: number;
    recommendedTemplateCount: number;
    spec: MainlineSolveTarget;
}

export interface MainlineLevelPoolRouteSlot {
    bucketId: string;
    count: number;
}

export interface MainlineLevelPoolRoute {
    routeId: string;
    name: string;
    mainline: MainlineLevelPoolRouteSlot[];
    extended: MainlineLevelPoolRouteSlot[];
    notes: string;
}

export interface ChapterLevelPoolBinding {
    chapterId: string;
    routeId: string;
}

const MAINLINE_SOLVE_PRESSURES: MainlineSolvePressureTier[] = ['gentle', 'standard', 'dense'];

const PRESSURE_ORDER: Record<MainlineSolvePressureTier, number> = {
    gentle: 0,
    standard: 1,
    dense: 2,
};

const BOARD_SIDE_LENGTH: Record<BoardSizeTier, number> = {
    '4x4': 4,
    '5x5': 5,
    '6x6': 6,
    '7x7': 7,
    '8x8': 8,
    '9x9': 9,
    '10x10': 10,
};

function range(min: number, max: number): NumberRange {
    return { min, max };
}

function reward(boardSize: BoardSizeTier, solvePressure: MainlineSolvePressureTier): RewardProfile {
    const sideLength = BOARD_SIDE_LENGTH[boardSize];
    const sizeOffset = sideLength - 4;
    return {
        sunshine: 4 + sizeOffset * 2 + PRESSURE_ORDER[solvePressure],
        coins: 18 + sizeOffset * 6 + PRESSURE_ORDER[solvePressure] * 4,
    };
}

function templateCount(boardSize: BoardSizeTier, solvePressure: MainlineSolvePressureTier): number {
    const sideLength = BOARD_SIDE_LENGTH[boardSize];
    const base = sideLength <= 5 ? 6 : sideLength <= 7 ? 8 : 10;
    return base + (solvePressure === 'standard' ? 2 : solvePressure === 'dense' ? 1 : 0);
}

export function buildMainlinePoolBucketId(boardSize: BoardSizeTier, solvePressure: MainlineSolvePressureTier): string {
    return `${boardSize}-${solvePressure}`;
}

export const MAINLINE_BOARD_TIER_SPECS: MainlineBoardTierSpec[] = [
    {
        boardSize: '4x4',
        sideLength: 4,
        cellCount: 16,
        targetFlowerCount: 4,
        targetRegionCount: 4,
        stageLabel: '入门建立',
        stageGoal: '负责建立不猜也能通关的信心，是教程后到首章前段的主力盘面。',
        productionNotes: [
            '保持大块、直观、容易读懂的分区，避免强误导。',
            '优先给出清晰的第一条推导链，让玩家快速进入正反馈。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(1, 2),
                firstFlowerSteps: range(1, 2),
                midgameInferenceDepth: range(1, 2),
                uncertaintyBudget: 'none',
                regionShapeBias: 'regular',
                reward: reward('4x4', 'gentle'),
                designGoal: '让玩家在开局就能看见抓手，确认规则是可靠的。',
            },
            standard: {
                presetFlowerCount: range(1, 1),
                firstFlowerSteps: range(2, 3),
                midgameInferenceDepth: range(2, 3),
                uncertaintyBudget: 'none',
                regionShapeBias: 'mixed',
                reward: reward('4x4', 'standard'),
                designGoal: '开始要求串联两条基础规则，但不引入挫败点。',
            },
            dense: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(3, 4),
                midgameInferenceDepth: range(3, 4),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'mixed',
                reward: reward('4x4', 'dense'),
                designGoal: '作为 4x4 收尾，减少教学感，但仍然不能把解法做成盲猜。',
            },
        },
    },
    {
        boardSize: '5x5',
        sideLength: 5,
        cellCount: 25,
        targetFlowerCount: 5,
        targetRegionCount: 5,
        stageLabel: '规则巩固',
        stageGoal: '让玩家从熟悉规则进入稳定游玩状态，是首批真正的主线常驻盘面。',
        productionNotes: [
            '允许出现更长的跨行列联动，但首个突破口仍要清晰。',
            '可以开始引入长走廊和不对称分区，但不要连续堆叠。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(1, 2),
                firstFlowerSteps: range(2, 3),
                midgameInferenceDepth: range(2, 4),
                uncertaintyBudget: 'none',
                regionShapeBias: 'regular',
                reward: reward('5x5', 'gentle'),
                designGoal: '作为 4x4 到 5x5 的桥接层，重点是放大棋盘但不放大挫败。',
            },
            standard: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(3, 4),
                midgameInferenceDepth: range(3, 5),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'mixed',
                reward: reward('5x5', 'standard'),
                designGoal: '开始进入稳定推理节奏，要求玩家主动找链路。',
            },
            dense: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(4, 5),
                midgameInferenceDepth: range(4, 6),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'complex',
                reward: reward('5x5', 'dense'),
                designGoal: '作为 5x5 收尾，强化联动推理，但不应把玩家卡死在第一朵花之前。',
            },
        },
    },
    {
        boardSize: '6x6',
        sideLength: 6,
        cellCount: 36,
        targetFlowerCount: 6,
        targetRegionCount: 6,
        stageLabel: '日常主力',
        stageGoal: '适合作为中前期的主力档位，是养成与留存阶段最常用的稳定盘面。',
        productionNotes: [
            '优先制造跨区域的传导感，而不是单点大谜题。',
            '允许 0 预置花常态化，但开局必须能通过结构信息找到切入口。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(1, 1),
                firstFlowerSteps: range(3, 4),
                midgameInferenceDepth: range(4, 6),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'mixed',
                reward: reward('6x6', 'gentle'),
                designGoal: '作为 6x6 入口，先让玩家学会处理更长的推导链。',
            },
            standard: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(4, 5),
                midgameInferenceDepth: range(5, 7),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'complex',
                reward: reward('6x6', 'standard'),
                designGoal: '进入中局联动主导的解题体验，但仍要给足回旋空间。',
            },
            dense: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(5, 6),
                midgameInferenceDepth: range(6, 8),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'complex',
                reward: reward('6x6', 'dense'),
                designGoal: '强化中局连续推导，不靠猜，靠更长的信息压缩过程。',
            },
        },
    },
    {
        boardSize: '7x7',
        sideLength: 7,
        cellCount: 49,
        targetFlowerCount: 7,
        targetRegionCount: 7,
        stageLabel: '中段扩容',
        stageGoal: '开始明显拉开解题量级，让玩家感受到关卡规模升级。',
        productionNotes: [
            '允许出现长条、折线、包围式分区，但必须预留早期突破口。',
            '要把信息释放做成一波一波，而不是开局一片死局。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(4, 5),
                midgameInferenceDepth: range(6, 8),
                uncertaintyBudget: 'soft',
                regionShapeBias: 'complex',
                reward: reward('7x7', 'gentle'),
                designGoal: '让玩家接受更大的盘面，但仍然保持节奏顺。',
            },
            standard: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(5, 6),
                midgameInferenceDepth: range(7, 9),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('7x7', 'standard'),
                designGoal: '开始要求玩家在中局主动整理信息，不能只等答案自己出现。',
            },
            dense: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(6, 7),
                midgameInferenceDepth: range(8, 10),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('7x7', 'dense'),
                designGoal: '作为中段收尾档，可以紧，但仍要保证路径可解释。',
            },
        },
    },
    {
        boardSize: '8x8',
        sideLength: 8,
        cellCount: 64,
        targetFlowerCount: 8,
        targetRegionCount: 8,
        stageLabel: '高压过桥',
        stageGoal: '负责把产品从中盘推向后期，需要更强的结构阅读能力。',
        productionNotes: [
            '避免无意义的大空盘，信息要分层释放。',
            '分区可复杂，但不要让玩家因为视觉噪音看不懂边界。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(5, 6),
                midgameInferenceDepth: range(7, 9),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('8x8', 'gentle'),
                designGoal: '作为 8x8 入口，重点是帮助玩家适应大盘节奏。',
            },
            standard: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(6, 7),
                midgameInferenceDepth: range(8, 10),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('8x8', 'standard'),
                designGoal: '进入真正的大盘推理，强调连续整理信息的能力。',
            },
            dense: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(7, 8),
                midgameInferenceDepth: range(9, 11),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('8x8', 'dense'),
                designGoal: '作为高压桥接档，允许更长的压缩过程，但不能变成盲猜检查题。',
            },
        },
    },
    {
        boardSize: '9x9',
        sideLength: 9,
        cellCount: 81,
        targetFlowerCount: 9,
        targetRegionCount: 9,
        stageLabel: '后期规划',
        stageGoal: '面向后期重度玩家，只适合在稳定留存阶段投放。',
        productionNotes: [
            '重点做全盘规划感，不要做成纯耗时。',
            '大分区与小分区需要混搭，否则玩家会只剩机械排查。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(6, 7),
                midgameInferenceDepth: range(8, 10),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('9x9', 'gentle'),
                designGoal: '作为 9x9 入口，只开放给已经形成稳定习惯的玩家。',
            },
            standard: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(7, 8),
                midgameInferenceDepth: range(9, 11),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('9x9', 'standard'),
                designGoal: '把后期主线做成规划式推理，而不是堆叠重复步骤。',
            },
            dense: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(8, 9),
                midgameInferenceDepth: range(10, 12),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('9x9', 'dense'),
                designGoal: '只作为后期池的强压档存在，不建议在首发内容大规模投放。',
            },
        },
    },
    {
        boardSize: '10x10',
        sideLength: 10,
        cellCount: 100,
        targetFlowerCount: 10,
        targetRegionCount: 10,
        stageLabel: '终局展示',
        stageGoal: '作为最高棋盘档存在，承担终局展示与高段位池的内容上限。',
        productionNotes: [
            '必须先验证性能、触控精度和视觉可读性，再正式进入量产。',
            '只适合作为后期池和高阶回流内容，不适合首发大量铺开。',
        ],
        solveTargets: {
            gentle: {
                presetFlowerCount: range(0, 1),
                firstFlowerSteps: range(7, 8),
                midgameInferenceDepth: range(9, 11),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('10x10', 'gentle'),
                designGoal: '先验证 10x10 是否可玩、可读，再决定是否扩大投放。',
            },
            standard: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(8, 9),
                midgameInferenceDepth: range(10, 12),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('10x10', 'standard'),
                designGoal: '作为终局主力档，要求解法有层次，不是单纯拖时长。',
            },
            dense: {
                presetFlowerCount: range(0, 0),
                firstFlowerSteps: range(9, 10),
                midgameInferenceDepth: range(11, 13),
                uncertaintyBudget: 'limited',
                regionShapeBias: 'complex',
                reward: reward('10x10', 'dense'),
                designGoal: '只作为高段位池和活动向的顶级难度保留。',
            },
        },
    },
];

export const MAINLINE_LEVEL_POOL_BUCKETS: MainlineLevelPoolBucket[] = buildMainlineLevelPoolBuckets();

const POOL_BUCKET_ID_SET = new Set(MAINLINE_LEVEL_POOL_BUCKETS.map((bucket) => bucket.bucketId));

function routeSlot(bucketId: string, count: number): MainlineLevelPoolRouteSlot {
    return { bucketId, count };
}

function buildMainlineLevelPoolBuckets(): MainlineLevelPoolBucket[] {
    const buckets: MainlineLevelPoolBucket[] = [];
    for (let specIndex = 0; specIndex < MAINLINE_BOARD_TIER_SPECS.length; specIndex += 1) {
        const spec = MAINLINE_BOARD_TIER_SPECS[specIndex];
        for (let pressureIndex = 0; pressureIndex < MAINLINE_SOLVE_PRESSURES.length; pressureIndex += 1) {
            const solvePressure = MAINLINE_SOLVE_PRESSURES[pressureIndex];
            buckets.push({
                bucketId: buildMainlinePoolBucketId(spec.boardSize, solvePressure),
                boardSize: spec.boardSize,
                solvePressure,
                sideLength: spec.sideLength,
                targetFlowerCount: spec.targetFlowerCount,
                targetRegionCount: spec.targetRegionCount,
                recommendedTemplateCount: templateCount(spec.boardSize, solvePressure),
                spec: spec.solveTargets[solvePressure],
            });
        }
    }
    return buckets;
}

function findBoardTierSpec(boardSize: BoardSizeTier): MainlineBoardTierSpec | null {
    for (let index = 0; index < MAINLINE_BOARD_TIER_SPECS.length; index += 1) {
        const spec = MAINLINE_BOARD_TIER_SPECS[index];
        if (spec.boardSize === boardSize) {
            return spec;
        }
    }
    return null;
}

function findPoolBucket(bucketId: string): MainlineLevelPoolBucket | null {
    for (let index = 0; index < MAINLINE_LEVEL_POOL_BUCKETS.length; index += 1) {
        const bucket = MAINLINE_LEVEL_POOL_BUCKETS[index];
        if (bucket.bucketId === bucketId) {
            return bucket;
        }
    }
    return null;
}

function findPoolRoute(routeId: string): MainlineLevelPoolRoute | null {
    for (let index = 0; index < MAINLINE_LEVEL_POOL_ROUTES.length; index += 1) {
        const route = MAINLINE_LEVEL_POOL_ROUTES[index];
        if (route.routeId === routeId) {
            return route;
        }
    }
    return null;
}

function validateRoute(route: MainlineLevelPoolRoute): MainlineLevelPoolRoute {
    const mainlineCount = route.mainline.reduce((sum, slot) => sum + slot.count, 0);
    const extendedCount = route.extended.reduce((sum, slot) => sum + slot.count, 0);
    if (mainlineCount !== 15) {
        throw new Error(`Route ${route.routeId} must contain 15 mainline levels, got ${mainlineCount}.`);
    }
    if (extendedCount !== 5) {
        throw new Error(`Route ${route.routeId} must contain 5 extended levels, got ${extendedCount}.`);
    }
    const slots = route.mainline.concat(route.extended);
    for (let index = 0; index < slots.length; index += 1) {
        const slot = slots[index];
        if (!POOL_BUCKET_ID_SET.has(slot.bucketId)) {
            throw new Error(`Route ${route.routeId} references unknown bucket ${slot.bucketId}.`);
        }
    }
    return route;
}

export const MAINLINE_LEVEL_POOL_ROUTES: MainlineLevelPoolRoute[] = [
    validateRoute({
        routeId: 'route-01-onboarding',
        name: '4x4 建立期 -> 5x5 试水',
        mainline: [
            routeSlot('4x4-gentle', 5),
            routeSlot('4x4-standard', 4),
            routeSlot('4x4-dense', 1),
            routeSlot('5x5-gentle', 4),
            routeSlot('5x5-standard', 1),
        ],
        extended: [routeSlot('5x5-gentle', 2), routeSlot('5x5-standard', 2), routeSlot('5x5-dense', 1)],
        notes: '前 10 关完成 4x4 建立，11 关开始进入 5x5 过桥，减少原型期“长时间停留在 4x4”的割裂感。',
    }),
    validateRoute({
        routeId: 'route-02-bridge-55-66',
        name: '5x5 主力期 -> 6x6 过桥',
        mainline: [
            routeSlot('5x5-gentle', 5),
            routeSlot('5x5-standard', 5),
            routeSlot('5x5-dense', 1),
            routeSlot('6x6-gentle', 4),
        ],
        extended: [routeSlot('6x6-gentle', 2), routeSlot('6x6-standard', 2), routeSlot('6x6-dense', 1)],
        notes: '21~40 关先把 5x5 建成稳定主力，再用更多 gentle 6x6 做桥接，避免第二章后半段突然变硬。',
    }),
    validateRoute({
        routeId: 'route-03-bridge-66-77',
        name: '6x6 主力期 -> 7x7 过桥',
        mainline: [
            routeSlot('6x6-gentle', 4),
            routeSlot('6x6-standard', 5),
            routeSlot('6x6-dense', 3),
            routeSlot('7x7-gentle', 3),
        ],
        extended: [routeSlot('7x7-gentle', 2), routeSlot('7x7-standard', 2), routeSlot('7x7-dense', 1)],
        notes: '从这一阶段开始，关卡更适合承担日常游玩时长。',
    }),
    validateRoute({
        routeId: 'route-04-bridge-77-88',
        name: '7x7 主力期 -> 8x8 过桥',
        mainline: [
            routeSlot('7x7-gentle', 4),
            routeSlot('7x7-standard', 5),
            routeSlot('7x7-dense', 3),
            routeSlot('8x8-gentle', 3),
        ],
        extended: [routeSlot('8x8-gentle', 2), routeSlot('8x8-standard', 2), routeSlot('8x8-dense', 1)],
        notes: '中段后期开始引入真正的大盘阅读压力，但依旧通过 gentle 档缓冲。',
    }),
    validateRoute({
        routeId: 'route-05-bridge-88-99',
        name: '8x8 收尾 -> 9x9 主体 -> 10x10 展示',
        mainline: [
            routeSlot('8x8-standard', 1),
            routeSlot('8x8-dense', 1),
            routeSlot('9x9-gentle', 3),
            routeSlot('9x9-standard', 5),
            routeSlot('9x9-dense', 2),
            routeSlot('10x10-gentle', 2),
            routeSlot('10x10-standard', 1),
        ],
        extended: [routeSlot('10x10-gentle', 1), routeSlot('10x10-standard', 3), routeSlot('10x10-dense', 1)],
        notes: '第五章先用 8x8 收尾，再由 9x9 承接后期主体，最后用少量 10x10 给出明确上限印象。',
    }),
    validateRoute({
        routeId: 'route-06-bridge-99-1010',
        name: '9x9 主力期 -> 10x10 过桥',
        mainline: [
            routeSlot('9x9-gentle', 4),
            routeSlot('9x9-standard', 5),
            routeSlot('9x9-dense', 3),
            routeSlot('10x10-gentle', 3),
        ],
        extended: [routeSlot('10x10-gentle', 2), routeSlot('10x10-standard', 2), routeSlot('10x10-dense', 1)],
        notes: '10x10 先做桥接验证，不直接大面积铺开。',
    }),
    validateRoute({
        routeId: 'route-07-1010-endgame',
        name: '10x10 终局池',
        mainline: [
            routeSlot('10x10-gentle', 3),
            routeSlot('10x10-standard', 7),
            routeSlot('10x10-dense', 5),
        ],
        extended: [routeSlot('10x10-standard', 2), routeSlot('10x10-dense', 3)],
        notes: '只建议在高阶主线、活动章节或回流池中启用，作为内容上限而不是首发常态。',
    }),
];

export const CURRENT_CHAPTER_LEVEL_POOL_BINDINGS: ChapterLevelPoolBinding[] = [
    { chapterId: 'chapter-01', routeId: 'route-01-onboarding' },
    { chapterId: 'chapter-02', routeId: 'route-02-bridge-55-66' },
    { chapterId: 'chapter-03', routeId: 'route-03-bridge-66-77' },
    { chapterId: 'chapter-04', routeId: 'route-04-bridge-77-88' },
    { chapterId: 'chapter-05', routeId: 'route-05-bridge-88-99' },
];

export function getMainlineBoardTierSpec(boardSize: BoardSizeTier): MainlineBoardTierSpec | null {
    return findBoardTierSpec(boardSize);
}

export function getMainlineLevelPoolBucket(bucketId: string): MainlineLevelPoolBucket | null {
    return findPoolBucket(bucketId);
}

export function getMainlineLevelPoolRoute(routeId: string): MainlineLevelPoolRoute | null {
    return findPoolRoute(routeId);
}

export function expandMainlineLevelPoolRoute(routeId: string, includeExtended = true): string[] {
    const route = getMainlineLevelPoolRoute(routeId);
    if (!route) {
        return [];
    }
    const slots = includeExtended ? route.mainline.concat(route.extended) : route.mainline;
    const bucketIds: string[] = [];
    for (let slotIndex = 0; slotIndex < slots.length; slotIndex += 1) {
        const slot = slots[slotIndex];
        for (let countIndex = 0; countIndex < slot.count; countIndex += 1) {
            bucketIds.push(slot.bucketId);
        }
    }
    return bucketIds;
}
