import { CHAPTER_DEFINITIONS, ChapterDefinition } from '../chapter/ChapterDefinition';
import { findMainLevelIndexById, getMainLevelCount, getMainLevelDefinitionById, LevelDefinition } from '../level/LevelDefinition';
import { ChallengeGroupDefinition } from './ChallengeConfig';
import {
    ActiveLevelRoute,
    ActiveChallengeState,
    ChallengeGroupProgressState,
    ChallengeLevelResultState,
    CollectionState,
    createCollectionState,
    createDailyTaskState,
    createFlowerInventoryState,
    createFlowerhouseState,
    CodexTabKey,
    DailyTaskId,
    DailyTaskState,
    FLOWERHOUSE_PROGRESS_VERSION,
    FlowerhouseState,
    FlowerSlotPlacementState,
    FlowerhouseThemeProgressState,
    FlowerhouseThemeUnlockQueueEntryState,
    getCurrentDateKey,
    ProgressionState,
    PROTOTYPE_DEFAULT_HINT_STOCK,
    PROTOTYPE_DEFAULT_REVEAL_STOCK,
    PROTOTYPE_INITIAL_STAMINA,
    PROTOTYPE_MAX_LIVES,
    PROTOTYPE_STAMINA_RULE_VERSION,
} from './ProgressionState';
import { CHALLENGE_GROUPS } from './ChallengeConfig';

export const LIFE_RECOVER_MS = 15 * 60 * 1000;
export const MAIN_LEVEL_STAMINA_COST = 3;
export const REVEAL_TOOL_UNLOCK_LEVEL = 4;
export const STARTER_FLOWER_ID = 'daisy-morning';
export const FLOWERHOUSE_THEME_DRAW_COST = 120;
export const FLOWERHOUSE_MAX_UNLOCK_QUEUE_SIZE = 3;
export const FLOWERHOUSE_DUPLICATE_THEME_FRAGMENT_REWARD = 24;
export const FLOWERHOUSE_THEME_UNLOCK_AD_ACCELERATE_MS = 5 * 60 * 1000;
export const FLOWERHOUSE_LIGHTING_EARLY_STAMINA_REWARD = 1;
export const FLOWERHOUSE_LIGHTING_COIN_REWARD_CHANCE = 0.24;
export const FLOWERHOUSE_LIGHTING_COIN_REWARD_MIN = 6;
export const FLOWERHOUSE_LIGHTING_COIN_REWARD_MAX = 12;
export const FLOWERHOUSE_LIGHTING_AD_STAMINA_BONUS = 3;
const FLOWERHOUSE_UNLOCK_QUEUE_SLOT_LEVELS = [1, 6, 12] as const;

export interface GardenLevelConfig {
    level: number;
    cost: number;
    name: string;
    hintBonus: number;
    revealBonus: number;
    coinBonus: number;
    taskSunBonus: number;
}

export interface GardenBonuses {
    hintBonus: number;
    revealBonus: number;
    coinBonus: number;
    taskSunBonus: number;
}

export interface DailyTaskDefinition {
    id: DailyTaskId;
    title: string;
    target: number;
    rewardSun: number;
    rewardCoin: number;
    rewardStamina: number;
}

export interface ClaimableDailyReward {
    rewardSun: number;
    rewardCoin: number;
    rewardStamina: number;
    count: number;
}

export interface DailyTaskSummary {
    completedCount: number;
    totalCount: number;
    headline: string;
    detail: string;
    claimableReward: ClaimableDailyReward;
}

export interface MainLevelToolState {
    hintStock: number;
    revealStock: number;
    revealLocked: boolean;
}

export interface MainLevelSettlement {
    baseCoin: number;
    bonusCoin: number;
    coins: number;
    sunshine: number;
    perfectClear: boolean;
    unlockedLevelCount: number;
}

export interface GardenUpgradeSummary {
    currentLevel: number;
    currentName: string;
    nextLevel: number | null;
    nextName: string | null;
    cost: number;
    affordable: boolean;
    progress: number;
    remainingSunshine: number;
}

export interface ChallengeHomeSummary {
    groupId: string;
    name: string;
    unlocked: boolean;
    stars: number;
    totalStars: number;
    completedCount: number;
    totalCount: number;
    remainingStarsToNextChest: number;
    nextChestId: string | null;
    hint: string;
}

export interface ChallengeChestRewardSummary {
    itemType: 'flower_seed' | 'fertilizer' | 'coins' | 'atmosphere_effect';
    itemId: string;
    count: number;
    label: string;
    effectIds?: string[];
}

export interface ChallengeChestSummary {
    chestId: string;
    title: string;
    status: 'locked' | 'claimable' | 'countdown' | 'ready' | 'claimed';
    starsRequired: number;
    currentStars: number;
    remainingStars: number;
    progress: number;
    rewardLabel: string;
    rewardSummary: ChallengeChestRewardSummary;
    groupId: string;
}

export interface SeedPouchSummary {
    chestId: string;
    title: string;
    status: 'locked' | 'activatable' | 'countdown' | 'ready' | 'claimed';
    currentStars: number;
    targetStars: number;
    remainingStars: number;
    remainingMs: number;
    rewardLabel: string;
    flowerNames: string[];
    groupId: string;
}

export interface CodexPageSummary {
    activeTab: CodexTabKey;
    ownedFlowerCount: number;
    totalFlowerCount: number;
    unlockedThemeCount: number;
    totalThemeCount: number;
    drawnThemeCount: number;
    unlockingThemeCount: number;
    drawableThemeCount: number;
    themeDrawPoolCount: number;
    lockedThemeCount: number;
    unlockedThemeCardCount: number;
    totalThemeCardCount: number;
    drawnThemeCardCount: number;
    unlockingThemeCardCount: number;
    drawableThemeCardCount: number;
    themeCardDrawPoolCount: number;
    lockedThemeCardCount: number;
    themeDrawCost: number;
    drawAffordable: boolean;
    maxUnlockQueueSize: number;
    unlockedQueueSlotCount: number;
    lastDrawnThemeId: string | null;
    lastDrawnThemeName: string | null;
    lastDrawnThemeCardId: string | null;
    lastDrawnThemeCardName: string | null;
    selectedThemeCardId: string | null;
    currentLightingThemeCardId: string | null;
    themeFragmentCount: number;
    duplicateThemeFragmentReward: number;
    fertilizerCount: number;
    fertilizerLabel: string;
    highlightedFlowers: string[];
    featuredSeedPouch: SeedPouchSummary | null;
    flowerEntries: CodexFlowerEntrySummary[];
    gardenEntries: CodexGardenEntrySummary[];
    themeCardEntries: CodexThemeCardEntrySummary[];
    unlockQueue: CodexThemeUnlockQueueSummary[];
}

export interface CodexFlowerEntrySummary {
    flowerId: string;
    flowerName: string;
    rarity: 'common' | 'rare' | 'special';
    owned: boolean;
    count: number;
    sourceLabel: string;
    statusLabel: string;
    growthStage: 1 | 2 | 3;
}

export type FlowerhouseThemeQueueSlotAssignResultCode =
    | 'success'
    | 'invalid_slot'
    | 'slot_locked'
    | 'previous_slot_empty'
    | 'invalid_card'
    | 'card_active'
    | 'card_in_front'
    | 'slot_active_locked'
    | 'no_change';

export interface FlowerhouseThemeQueueSlotAssignResult {
    code: FlowerhouseThemeQueueSlotAssignResultCode;
    nextProgress?: ProgressionState;
    assignedSlotIndex?: number;
    movedFromSlotIndex?: number | null;
    replacedCardId?: string | null;
    unlockLevel?: number;
    requiredSlotIndex?: number;
}

export interface CodexGardenEntrySummary {
    themeId: string;
    themeName: string;
    subtitle: string;
    discovered: boolean;
    drawable: boolean;
    unlocked: boolean;
    purchased: boolean;
    affordable: boolean;
    purchaseCoinCost: number;
    discoverLevel: number;
    unlockedBatchCount: number;
    totalBatchCount: number;
    revealedCellCount: number;
    totalCellCount: number;
    litNodeCount: number;
    totalNodeCount: number;
    unlockedSlotCount: number;
    totalSlotCount: number;
    placedSlotCount: number;
    ownedFlowerPreview: string[];
    stateKey: 'locked' | 'drawable' | 'drawn' | 'unlocking' | 'queued' | 'unlocked';
    stateBadge: string;
    canQueue: boolean;
    queuePosition: number | null;
    queueRemainingMs: number;
    queueDurationMs: number;
    statusLabel: string;
}

export interface CodexThemeCardEntrySummary {
    cardId: string;
    cardName: string;
    themeId: string;
    themeName: string;
    subtitle: string;
    rarity: 'R' | 'SR' | 'SSR';
    drawWeight: number;
    discovered: boolean;
    drawable: boolean;
    unlocked: boolean;
    purchased: boolean;
    affordable: boolean;
    discoverLevel: number;
    unlockedBatchCount: number;
    totalBatchCount: number;
    unlockedSlotCount: number;
    totalSlotCount: number;
    placedSlotCount: number;
    stateKey: 'locked' | 'drawable' | 'drawn' | 'unlocking' | 'queued' | 'unlocked';
    stateBadge: string;
    canQueue: boolean;
    queuePosition: number | null;
    queueRemainingMs: number;
    queueDurationMs: number;
    statusLabel: string;
}

export interface CodexThemeUnlockQueueSummary {
    themeId: string;
    themeName: string;
    themeCardId: string;
    themeCardName: string;
    position: number;
    active: boolean;
    remainingMs: number;
    totalMs: number;
    statusLabel: string;
}

export interface ChallengeRuntimeSummary {
    groupId: string;
    groupName: string;
    challengeLevelId: string;
    sourceLevelId: string;
    orderIndex: number;
    totalCount: number;
    timeLimit: number;
    time2Star: number;
    time3Star: number;
    bestStars: number;
    groupStars: number;
    totalStars: number;
}

export interface ChallengeSettlement {
    stars: number;
    bestStars: number;
    totalStarsBefore: number;
    totalStarsAfter: number;
    elapsedMs: number;
    nextLevelOrderIndex: number | null;
}

export interface FlowerhouseSlotSummary {
    slotId: string;
    title: string;
    unlocked: boolean;
    statusKey: 'locked' | 'equipped' | 'available' | 'trial_locked';
    placedEffectId: string | null;
    placedEffectName: string | null;
    placedEffectKind: AtmosphereEffectDefinition['kind'] | null;
    unlockedEffectCount: number;
    totalEffectCount: number;
    statusLabel: string;
}

export interface GardenNodeSummary {
    nodeId: string;
    title: string;
    cost: number;
    lit: boolean;
    next: boolean;
}

export interface FlowerhouseLightingRewardSummary {
    stamina: number;
    coins: number;
    adStaminaBonus: number;
    batchIndex: number;
    batchId: string;
    completedCard: boolean;
}

export interface GardenPageSummary {
    themeId: string;
    themeName: string;
    themeSubtitle: string;
    displayThemeCardId: string | null;
    displayThemeCardName: string | null;
    hasActiveThemeCard: boolean;
    currentLightingThemeCardId: string | null;
    currentLightingThemeCardName: string | null;
    themeCardId: string | null;
    themeCardName: string | null;
    themeCardRarity: 'R' | 'SR' | 'SSR' | null;
    selectedIndex: number;
    themeDiscovered: boolean;
    themeDrawable: boolean;
    themeDrawn: boolean;
    themePurchased: boolean;
    themeAffordable: boolean;
    purchaseCoinCost: number;
    discoverLevel: number;
    themeUnlockState: 'locked' | 'drawable' | 'drawn' | 'unlocking' | 'queued' | 'unlocked';
    themeQueuePosition: number | null;
    themeQueueRemainingMs: number;
    themeStateLabel: string;
    themeActionLabel: string;
    unlockedThemeCount: number;
    totalThemeCount: number;
    unlockedBatchCount: number;
    totalBatchCount: number;
    revealedCellCount: number;
    totalCellCount: number;
    lastUnlockedBatchId: string | null;
    litNodeCount: number;
    totalNodeCount: number;
    litProgress: number;
    nextBatchTitle: string | null;
    nextBatchCost: number;
    nextNodeTitle: string | null;
    nextNodeCost: number;
    unlockedSlotCount: number;
    totalSlotCount: number;
    placedSlotCount: number;
    ownedFlowerCount: number;
    ownedFlowerPreview: string[];
    nodeSummaries: GardenNodeSummary[];
    slotSummaries: FlowerhouseSlotSummary[];
}

export interface AtmosphereEffectDefinition {
    id: string;
    name: string;
    summary: string;
    kind: 'pollen' | 'sun' | 'sparkle' | 'butterfly' | 'dust';
}

export interface FlowerInventoryItemSummary {
    flowerId: string;
    flowerName: string;
    rarity: 'common' | 'rare' | 'special';
    count: number;
    recommended: boolean;
}

export interface FlowerInventorySummary {
    themeId: string;
    themeName: string;
    slotId: string;
    slotTitle: string;
    unlocked: boolean;
    currentFlowerId: string | null;
    currentFlowerName: string | null;
    ownedFlowerCount: number;
    recommendedTagsLabel: string;
    selectedFlowerId: string | null;
    selectedFlowerName: string | null;
    currentFlowerGrowthLabel: string;
    fertilizerLabel: string;
    canFertilize: boolean;
    items: FlowerInventoryItemSummary[];
}

export interface FlowerGrowthSummary {
    flowerId: string;
    stage: 1 | 2 | 3;
    exp: number;
    nextStageExp: number | null;
    stageLabel: string;
    isMaxStage: boolean;
}

export interface FlowerhouseThemeDrawResultSummary {
    nextProgress: ProgressionState;
    themeId: string;
    themeName: string;
    themeCardId: string;
    themeCardName: string;
    themeCardRarity: 'R' | 'SR' | 'SSR';
    duplicate: boolean;
    fragmentReward: number;
}

export interface FlowerhouseLightingCardAdvanceResult {
    nextProgress: ProgressionState;
    switched: boolean;
    cardId: string | null;
    cardName: string | null;
    pendingCardId: string | null;
    pendingCardName: string | null;
    pendingRemainingMs: number;
}

export interface CodexMilestoneRewardSummary {
    milestoneId: string;
    category: 'flower' | 'garden';
    title: string;
    target: number;
    current: number;
    rewardType: 'coins' | 'sunshine';
    rewardValue: number;
    rewardLabel: string;
    claimable: boolean;
    claimed: boolean;
}

export interface UseFertilizerResult {
    nextProgress: ProgressionState;
    flowerName: string;
    fertilizerName: string;
    beforeStage: 1 | 2 | 3;
    afterStage: 1 | 2 | 3;
    stageLabel: string;
}

interface FlowerCatalogEntry {
    id: string;
    name: string;
    rarity: 'common' | 'rare' | 'special';
    logicSpeciesId: string;
    themeTags: string[];
    unlockSourceIds: string[];
    defaultSeriesId?: string;
    isSpecial: boolean;
    specialUsage?: 'codex_only' | 'card_decoration' | 'future_free_garden';
}

interface FertilizerCatalogEntry {
    id: string;
    name: string;
    exp: number;
}

interface ChallengeChestDropDefinition {
    itemType: 'flower_seed' | 'fertilizer' | 'coins' | 'atmosphere_effect';
    itemId: string;
    count: number;
    effectIds?: string[];
}

interface ChallengeChestDefinition {
    id: string;
    name: string;
    type: 'seed' | 'fertilizer' | 'coins' | 'atmosphere_effect';
    rarity: 'common' | 'rare' | 'standard';
    drop: ChallengeChestDropDefinition;
}

interface FlowerhouseNodeDefinition {
    id: string;
    title: string;
    costSunshine: number;
}

interface FlowerhousePuzzleBatchDefinition {
    id: string;
    title: string;
    costSunshine: number;
    cellIds: string[];
    replayWave: number;
}

interface FlowerhousePuzzleDefinition {
    columns: number;
    rows: number;
    totalCellCount: number;
    initialUnlockedBatchCount: number;
    batches: FlowerhousePuzzleBatchDefinition[];
    slotUnlockBatchCounts: Record<string, number>;
}

interface FlowerhouseSlotDefinition {
    slotId: string;
    title: string;
    slotType: 'main_bloom' | 'accent' | 'pot' | 'vine';
    unlockAfterNodeId?: string;
    effectIds: string[];
    recommendedTags: string[];
    allowedSeriesIds?: string[];
    allowedVariantIds?: string[];
    prefersRare: boolean;
    isReserved: boolean;
}

interface FlowerhouseThemeDefinition {
    id: string;
    seriesId: string;
    chapterId: string;
    name: string;
    subtitle: string;
    unlockGardenLevel: number;
    unlockPlayerLevel: number;
    purchaseCoinCost: number;
    queueUnlockMs: number;
    initialLitNodeCount: number;
    recommendedFlowerTags: string[];
    slotPolicy: 'series_only' | 'series_preferred';
    nodes: FlowerhouseNodeDefinition[];
    puzzle: FlowerhousePuzzleDefinition;
    slots: FlowerhouseSlotDefinition[];
}

interface FlowerhouseThemeCardDefinition {
    id: string;
    themeId: string;
    name: string;
    rarity: 'R' | 'SR' | 'SSR';
    unlockPlayerLevel: number;
    drawWeight: number;
    queueUnlockMs?: number;
}

interface FlowerSeriesDefinition {
    id: string;
    name: string;
    styleTags: string[];
    description: string;
    themeIds: string[];
    universalFlowerVariantIds: string[];
}

interface FlowerVariantDefinition {
    id: string;
    speciesId: string;
    seriesId: string;
    themeId?: string;
    name: string;
    visualTags: string[];
    allowedSlotTypes: Array<'main_bloom' | 'accent' | 'pot' | 'vine'>;
    isUniversal: boolean;
    artAssetId: string;
    iconAssetId?: string;
}

interface FlowerUnlockSourceDefinition {
    id: string;
    name: string;
    sourceType: 'starter' | 'challenge_seed' | 'future_seed';
    lockedStatusLabel: string;
}

export const GARDEN_LEVELS: GardenLevelConfig[] = [
    { level: 1, cost: 0, name: '\u82b1\u623f\u82bd\u82bd', hintBonus: 0, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 2, cost: 20, name: '\u82b1\u67b6\u5c0f\u5c4b', hintBonus: 1, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 3, cost: 45, name: '\u9633\u5149\u6e29\u5ba4', hintBonus: 1, revealBonus: 0, coinBonus: 2, taskSunBonus: 0 },
    { level: 4, cost: 80, name: '\u7e41\u82b1\u6e29\u5ba4', hintBonus: 1, revealBonus: 1, coinBonus: 2, taskSunBonus: 0 },
    { level: 5, cost: 130, name: '\u68a6\u5e7b\u82b1\u623f', hintBonus: 1, revealBonus: 1, coinBonus: 3, taskSunBonus: 6 },
];

const FLOWER_CATALOG: FlowerCatalogEntry[] = [
    {
        id: 'daisy-morning',
        name: '\u6668\u9732\u96cf\u83ca',
        rarity: 'common',
        logicSpeciesId: 'species-daisy-morning',
        themeTags: ['\u6668\u5149', '\u6e05\u65b0', '\u5c0f\u82b1\u56e2', '\u524d\u666f'],
        unlockSourceIds: ['seed-starter-dawn', 'seed-common-02'],
        defaultSeriesId: 'series-morning-courtyard',
        isSpecial: false,
    },
    {
        id: 'sunbloom-mini',
        name: '\u5c0f\u592a\u9633\u82b1',
        rarity: 'common',
        logicSpeciesId: 'species-sunbloom-mini',
        themeTags: ['\u6668\u5149', '\u6696\u9ec4', '\u5411\u9633', '\u8f7b\u4e3b\u89d2'],
        unlockSourceIds: ['seed-common-01'],
        defaultSeriesId: 'series-morning-courtyard',
        isSpecial: false,
    },
    {
        id: 'pink-bellbud',
        name: '\u7c89\u94c3\u82b1\u82de',
        rarity: 'common',
        logicSpeciesId: 'species-pink-bellbud',
        themeTags: ['\u5976\u6cb9\u7c89', '\u67d4\u548c', '\u5ead\u9662', '\u5c0f\u578b\u82b1\u56e2'],
        unlockSourceIds: ['seed-common-03'],
        defaultSeriesId: 'series-morning-courtyard',
        isSpecial: false,
    },
    {
        id: 'rose-sunrise',
        name: '\u6668\u66e6\u73ab\u7470',
        rarity: 'rare',
        logicSpeciesId: 'species-rose-sunrise',
        themeTags: ['\u4e3b\u89d2\u82b1', '\u6696\u7c89', '\u9ad8\u5b8c\u6210\u5ea6', '\u6668\u5149\u4e3b\u82b1'],
        unlockSourceIds: ['seed-rare-01'],
        defaultSeriesId: 'series-morning-courtyard',
        isSpecial: false,
    },
    {
        id: 'starlight-iris',
        name: '\u661f\u5149\u9e22\u5c3e',
        rarity: 'rare',
        logicSpeciesId: 'species-starlight-iris',
        themeTags: ['\u661f\u5149', '\u73bb\u7483', '\u591c\u666f', '\u51b7\u8c03'],
        unlockSourceIds: ['seed-rare-02'],
        defaultSeriesId: 'series-glass-garden',
        isSpecial: false,
    },
];

const FLOWER_SERIES_DEFINITIONS: FlowerSeriesDefinition[] = [
    {
        id: 'series-morning-courtyard',
        name: '\u6668\u5149\u5ead\u9662\u7cfb',
        styleTags: ['\u6668\u5149', '\u6728\u8d28', '\u5ead\u9662', '\u5976\u6cb9\u7eff', '\u67d4\u548c\u624b\u7ed8'],
        description: '\u4ee5\u6e05\u6668\u5149\u611f\u3001\u6728\u8d28\u5ead\u9662\u548c\u8f7b\u624b\u7ed8\u82b1\u56e2\u4e3a\u6838\u5fc3\u7684\u9996\u4e2a\u6b63\u5f0f\u7cfb\u5217\u3002',
        themeIds: ['dawn-yard'],
        universalFlowerVariantIds: [
            'variant-dawn-daisy',
            'variant-dawn-sunbloom',
            'variant-dawn-bellbud',
            'variant-dawn-rose',
        ],
    },
    {
        id: 'series-terrace-house',
        name: '\u9732\u53f0\u82b1\u9986\u7cfb',
        styleTags: ['\u9732\u53f0', '\u7a7a\u4e2d', '\u690d\u7269', '\u6e29\u67d4'],
        description: '\u4ee5\u9732\u53f0\u3001\u57ce\u5e02\u9ad8\u5904\u548c\u8f7b\u690d\u7269\u5c42\u6b21\u4e3a\u6838\u5fc3\u7684\u4e3b\u9898\u7cfb\u5217\u3002',
        themeIds: ['terrace-house'],
        universalFlowerVariantIds: [],
    },
    {
        id: 'series-glass-garden',
        name: '\u73bb\u7483\u591c\u5149\u7cfb',
        styleTags: ['\u73bb\u7483', '\u661f\u5149', '\u591c\u666f', '\u51b7\u8c03'],
        description: '\u4ee5\u73bb\u7483\u3001\u591c\u5149\u548c\u661f\u9732\u6c14\u8d28\u4e3a\u6838\u5fc3\u7684\u4e3b\u9898\u7cfb\u5217\u3002',
        themeIds: ['glass-garden'],
        universalFlowerVariantIds: [],
    },
];

const FLOWER_VARIANT_DEFINITIONS: FlowerVariantDefinition[] = [
    {
        id: 'variant-dawn-daisy',
        speciesId: 'daisy-morning',
        seriesId: 'series-morning-courtyard',
        name: '\u6668\u9732\u96cf\u83ca',
        visualTags: ['\u6668\u5149', '\u6e05\u65b0', '\u5c0f\u82b1\u56e2', '\u524d\u666f'],
        allowedSlotTypes: ['accent', 'pot'],
        isUniversal: true,
        artAssetId: 'flower-dawn-daisy',
    },
    {
        id: 'variant-dawn-sunbloom',
        speciesId: 'sunbloom-mini',
        seriesId: 'series-morning-courtyard',
        name: '\u5c0f\u592a\u9633\u82b1',
        visualTags: ['\u6696\u9ec4', '\u5411\u9633', '\u6e05\u6668', '\u8f7b\u4e3b\u89d2'],
        allowedSlotTypes: ['accent', 'main_bloom'],
        isUniversal: true,
        artAssetId: 'flower-dawn-sunbloom',
    },
    {
        id: 'variant-dawn-bellbud',
        speciesId: 'pink-bellbud',
        seriesId: 'series-morning-courtyard',
        name: '\u7c89\u94c3\u82b1\u82de',
        visualTags: ['\u5976\u6cb9\u7c89', '\u67d4\u548c', '\u5ead\u9662', '\u5c0f\u578b\u82b1\u56e2'],
        allowedSlotTypes: ['accent', 'pot'],
        isUniversal: true,
        artAssetId: 'flower-dawn-bellbud',
    },
    {
        id: 'variant-dawn-rose',
        speciesId: 'rose-sunrise',
        seriesId: 'series-morning-courtyard',
        name: '\u6668\u66e6\u73ab\u7470',
        visualTags: ['\u4e3b\u89d2\u82b1', '\u6696\u7c89', '\u9ad8\u5b8c\u6210\u5ea6', '\u6668\u5149\u4e3b\u82b1'],
        allowedSlotTypes: ['main_bloom'],
        isUniversal: true,
        artAssetId: 'flower-dawn-rose',
    },
];

const FLOWER_UNLOCK_SOURCE_DEFINITIONS: FlowerUnlockSourceDefinition[] = [
    {
        id: 'seed-starter-dawn',
        name: '\u6668\u5149\u542f\u7a0b\u793c',
        sourceType: 'starter',
        lockedStatusLabel: '\u4e3b\u7ebf\u5f15\u5bfc',
    },
    {
        id: 'seed-common-01',
        name: '\u82b1\u79cd\u793c\u76d2',
        sourceType: 'challenge_seed',
        lockedStatusLabel: '\u8bd5\u70bc\u793c\u76d2',
    },
    {
        id: 'seed-common-02',
        name: '\u6668\u5149\u8bd5\u70bc\u793c\u76d2\u00b7\u58f9',
        sourceType: 'future_seed',
        lockedStatusLabel: '\u5f85\u5f00\u542f',
    },
    {
        id: 'seed-common-03',
        name: '\u6668\u5149\u8bd5\u70bc\u793c\u76d2\u00b7\u8d30',
        sourceType: 'future_seed',
        lockedStatusLabel: '\u5f85\u5f00\u542f',
    },
    {
        id: 'seed-rare-01',
        name: '\u7a00\u6709\u82b1\u79cd\u793c\u76d2',
        sourceType: 'challenge_seed',
        lockedStatusLabel: '\u8bd5\u70bc\u793c\u76d2',
    },
    {
        id: 'seed-rare-02',
        name: '\u661f\u9732\u7a00\u6709\u793c\u76d2',
        sourceType: 'future_seed',
        lockedStatusLabel: '\u5f85\u5f00\u542f',
    },
];

const FERTILIZER_CATALOG: FertilizerCatalogEntry[] = [
    { id: 'fertilizer-basic', name: '\u57fa\u7840\u80a5\u6599', exp: 1 },
    { id: 'fertilizer-bloom', name: '\u76db\u5f00\u80a5\u6599', exp: 2 },
];

const FLOWER_STAGE_THRESHOLDS = [0, 2, 5] as const;

const CODEX_MILESTONES = [
    {
        milestoneId: 'codex-flower-02',
        category: 'flower',
        target: 2,
        rewardType: 'coins',
        rewardValue: 30,
        title: '\u82b1\u79cd\u6536\u85cf 2/5',
    },
    {
        milestoneId: 'codex-flower-04',
        category: 'flower',
        target: 4,
        rewardType: 'coins',
        rewardValue: 60,
        title: '\u82b1\u79cd\u6536\u85cf 4/5',
    },
    {
        milestoneId: 'codex-garden-04',
        category: 'garden',
        target: 4,
        rewardType: 'sunshine',
        rewardValue: 18,
        title: '\u82b1\u56ed\u70b9\u4eae 4 \u683c',
    },
    {
        milestoneId: 'codex-garden-08',
        category: 'garden',
        target: 8,
        rewardType: 'sunshine',
        rewardValue: 28,
        title: '\u82b1\u56ed\u70b9\u4eae 8 \u683c',
    },
] as const;

const CHALLENGE_CHEST_DEFINITIONS: ChallengeChestDefinition[] = [
    {
        id: 'seed-common-01',
        name: '\u6668\u5149\u7279\u6548\u7ec4',
        type: 'atmosphere_effect',
        rarity: 'common',
        drop: {
            itemType: 'atmosphere_effect',
            itemId: 'effect-pack-soft',
            count: 2,
            effectIds: ['effect-pollen-soft', 'effect-sun-motes'],
        },
    },
    {
        id: 'fertilizer-box-01',
        name: '\u6d41\u5149\u7279\u6548\u7ec4',
        type: 'atmosphere_effect',
        rarity: 'standard',
        drop: {
            itemType: 'atmosphere_effect',
            itemId: 'effect-pack-glow',
            count: 2,
            effectIds: ['effect-sparkle-gold', 'effect-window-dust'],
        },
    },
    {
        id: 'seed-rare-01',
        name: '\u68a6\u5883\u7279\u6548\u7ec4',
        type: 'atmosphere_effect',
        rarity: 'rare',
        drop: {
            itemType: 'atmosphere_effect',
            itemId: 'effect-pack-dream',
            count: 2,
            effectIds: ['effect-butterfly-drift', 'effect-dew-glimmer'],
        },
    },
];

const ATMOSPHERE_EFFECT_CATALOG: AtmosphereEffectDefinition[] = [
    {
        id: 'effect-pollen-soft',
        name: '\u82b1\u7c89\u8f7b\u98d8',
        summary: '\u8f7b\u67d4\u7684\u82b1\u7c89\u5728\u753b\u9762\u91cc\u6162\u6162\u6f02\u6d6e',
        kind: 'pollen',
    },
    {
        id: 'effect-sun-motes',
        name: '\u6696\u9633\u5fae\u5149',
        summary: '\u5c0f\u9633\u5149\u9897\u7c92\u5728\u7a7a\u6c14\u4e2d\u7f13\u6162\u65cb\u8f6c',
        kind: 'sun',
    },
    {
        id: 'effect-sparkle-gold',
        name: '\u91d1\u8272\u661f\u8282',
        summary: '\u7ec6\u5c0f\u661f\u70b9\u5728\u5149\u91cc\u5ffd\u660e\u5ffd\u6697',
        kind: 'sparkle',
    },
    {
        id: 'effect-window-dust',
        name: '\u7a97\u8fb9\u6d6e\u5c18',
        summary: '\u9006\u5149\u4e0b\u7684\u5c18\u7ec6\u6709\u7f13\u6162\u7684\u7a7a\u6c14\u611f',
        kind: 'dust',
    },
    {
        id: 'effect-butterfly-drift',
        name: '\u8776\u5f71\u8f7b\u7ed5',
        summary: '\u5c0f\u8776\u8776\u5728\u63d2\u753b\u8fb9\u7f18\u8f7b\u8f7b\u7ed5\u884c',
        kind: 'butterfly',
    },
    {
        id: 'effect-dew-glimmer',
        name: '\u9732\u5149\u95ea\u70c1',
        summary: '\u51b7\u8272\u5fae\u5149\u50cf\u9732\u73e0\u4e00\u6837\u65f6\u9690\u65f6\u73b0',
        kind: 'sparkle',
    },
];

const SEED_POUCH_UNLOCK_MS_COMMON = 30 * 60 * 1000;
const SEED_POUCH_UNLOCK_MS_RARE = 60 * 60 * 1000;
const FLOWERHOUSE_PUZZLE_COLUMNS = 5;
const FLOWERHOUSE_PUZZLE_ROWS = 9;
const FLOWERHOUSE_PUZZLE_TOTAL_CELLS = FLOWERHOUSE_PUZZLE_COLUMNS * FLOWERHOUSE_PUZZLE_ROWS;
const FLOWERHOUSE_PUZZLE_BATCH_COSTS = [2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6] as const;
const FLOWERHOUSE_LEGACY_NODE_TO_BATCH_COUNTS = [0, 3, 5, 8, 10, 13, 15] as const;

function buildFlowerhousePuzzleDefinition(
    themeId: string,
    initialUnlockedBatchCount: number,
    slotUnlockBatchCounts: Record<string, number>,
): FlowerhousePuzzleDefinition {
    const cellIds = Array.from({ length: FLOWERHOUSE_PUZZLE_TOTAL_CELLS }, (_, index) => `cell-${String(index + 1).padStart(2, '0')}`);
    const batches = FLOWERHOUSE_PUZZLE_BATCH_COSTS.map((costSunshine, index) => ({
        id: `${themeId}-batch-${String(index + 1).padStart(2, '0')}`,
        title: `拼片 ${index + 1}`,
        costSunshine,
        cellIds: cellIds.slice(index * 3, index * 3 + 3),
        replayWave: Math.floor(index / 3),
    }));

    return {
        columns: FLOWERHOUSE_PUZZLE_COLUMNS,
        rows: FLOWERHOUSE_PUZZLE_ROWS,
        totalCellCount: FLOWERHOUSE_PUZZLE_TOTAL_CELLS,
        initialUnlockedBatchCount,
        batches,
        slotUnlockBatchCounts,
    };
}

const FLOWERHOUSE_THEME_DEFINITIONS: FlowerhouseThemeDefinition[] = [
    {
        id: 'dawn-yard',
        seriesId: 'series-morning-courtyard',
        chapterId: 'chapter-01',
        name: '\u6668\u5149\u5c0f\u9662',
        subtitle: '\u4ece\u5976\u6cb9\u5c0f\u5c4b\u548c\u82b1\u5f84\u6162\u6162\u70b9\u4eae\u7684\u7b2c\u4e00\u5ea7\u6cbb\u6108\u5c0f\u9662',
        unlockGardenLevel: 1,
        unlockPlayerLevel: 1,
        purchaseCoinCost: 0,
        queueUnlockMs: 0,
        initialLitNodeCount: 1,
        recommendedFlowerTags: ['\u6668\u5149', '\u6e05\u65b0', '\u5c0f\u82b1\u56e2', '\u5976\u6cb9\u6696\u8272'],
        slotPolicy: 'series_preferred',
        nodes: [
            { id: 'grass', title: '\u5ead\u524d\u8349\u4e1b', costSunshine: 8 },
            { id: 'arch', title: '\u85e4\u8513\u5c0f\u5c4b', costSunshine: 10 },
            { id: 'bench', title: '\u6668\u5149\u753b\u67b6', costSunshine: 12 },
            { id: 'path', title: '\u77f3\u677f\u82b1\u5f84', costSunshine: 14 },
            { id: 'flowerbed', title: '\u53f3\u4fa7\u82b1\u5883', costSunshine: 17 },
            { id: 'bloom', title: '\u5de6\u4fa7\u82b1\u5883', costSunshine: 20 },
        ],
        puzzle: buildFlowerhousePuzzleDefinition('dawn-yard', 3, {
            'chapter-01-slot-01': 10,
            'chapter-01-slot-02': 13,
        }),
        slots: [
            {
                slotId: 'chapter-01-slot-01',
                title: '\u7279\u65481',
                slotType: 'accent',
                unlockAfterNodeId: 'path',
                effectIds: ['effect-pollen-soft', 'effect-sparkle-gold'],
                recommendedTags: ['\u5c0f\u82b1\u56e2', '\u6e05\u65b0', '\u753b\u67b6\u65c1'],
                allowedSeriesIds: ['series-morning-courtyard'],
                prefersRare: false,
                isReserved: false,
            },
            {
                slotId: 'chapter-01-slot-02',
                title: '\u7279\u65482',
                slotType: 'main_bloom',
                unlockAfterNodeId: 'flowerbed',
                effectIds: ['effect-sun-motes', 'effect-butterfly-drift'],
                recommendedTags: ['\u4e3b\u89d2\u82b1', '\u9ad8\u5b8c\u6210\u5ea6', '\u6696\u8272\u6838\u5fc3'],
                allowedSeriesIds: ['series-morning-courtyard'],
                prefersRare: true,
                isReserved: false,
            },
        ],
    },
    {
        id: 'terrace-house',
        seriesId: 'series-terrace-house',
        chapterId: 'chapter-02',
        name: '\u7a97\u8fb9\u82b1\u9605\u5ba4',
        subtitle: '\u5728\u6674\u5149\u7a97\u8fb9\uff0c\u628a\u6c99\u53d1\u3001\u82b1\u76c6\u4e0e\u8336\u51e0\u4e00\u70b9\u70b9\u70b9\u4eae\u7684\u7b2c\u4e8c\u5ea7\u82b1\u623f',
        unlockGardenLevel: 3,
        unlockPlayerLevel: 6,
        purchaseCoinCost: 180,
        queueUnlockMs: 25 * 60 * 1000,
        initialLitNodeCount: 0,
        recommendedFlowerTags: ['\u7a97\u8fb9', '\u9605\u8bfb', '\u67d4\u548c', '\u82b1\u76c6'],
        slotPolicy: 'series_preferred',
        nodes: [
            { id: 'grass', title: '\u7a97\u8fb9\u85e4\u8513', costSunshine: 0 },
            { id: 'pots', title: '\u5de6\u7a97\u82b1\u76c6', costSunshine: 10 },
            { id: 'tree', title: '\u9605\u8bfb\u6c99\u53d1', costSunshine: 14 },
            { id: 'house', title: '\u5730\u57ab\u62b1\u6795', costSunshine: 18 },
            { id: 'fountain', title: '\u8336\u58f6\u8fb9\u51e0', costSunshine: 16 },
            { id: 'lights', title: '\u53f3\u7a97\u82b1\u76c6', costSunshine: 20 },
        ],
        puzzle: buildFlowerhousePuzzleDefinition('terrace-house', 0, {
            'chapter-02-slot-01': 8,
            'chapter-02-slot-02': 13,
        }),
        slots: [
            {
                slotId: 'chapter-02-slot-01',
                title: '\u7279\u65481',
                slotType: 'accent',
                unlockAfterNodeId: 'tree',
                effectIds: ['effect-window-dust', 'effect-sun-motes'],
                recommendedTags: ['\u7a97\u8fb9', '\u6e05\u65b0', '\u5c0f\u82b1'],
                allowedSeriesIds: ['series-terrace-house'],
                prefersRare: false,
                isReserved: false,
            },
            {
                slotId: 'chapter-02-slot-02',
                title: '\u7279\u65482',
                slotType: 'main_bloom',
                unlockAfterNodeId: 'fountain',
                effectIds: ['effect-sparkle-gold', 'effect-butterfly-drift'],
                recommendedTags: ['\u4e3b\u89d2\u82b1', '\u7a97\u53f0', '\u6696\u8272'],
                allowedSeriesIds: ['series-terrace-house'],
                prefersRare: true,
                isReserved: false,
            },
        ],
    },
    {
        id: 'glass-garden',
        seriesId: 'series-glass-garden',
        chapterId: 'chapter-03',
        name: '\u661f\u9732\u73bb\u7483\u9662',
        subtitle: '\u70b9\u4eae\u591c\u665a\u7684\u5149\uff0c\u628a\u6574\u5ea7\u82b1\u56ed\u53d8\u6210\u63d2\u753b',
        unlockGardenLevel: 5,
        unlockPlayerLevel: 12,
        purchaseCoinCost: 320,
        queueUnlockMs: 45 * 60 * 1000,
        initialLitNodeCount: 0,
        recommendedFlowerTags: ['\u73bb\u7483', '\u591c\u5149', '\u661f\u9732', '\u51b7\u8c03'],
        slotPolicy: 'series_preferred',
        nodes: [
            { id: 'grass', title: '\u6668\u9732\u8349\u5761', costSunshine: 0 },
            { id: 'path', title: '\u6c34\u5149\u5c0f\u5f84', costSunshine: 12 },
            { id: 'arch', title: '\u900f\u660e\u62f1\u5eca', costSunshine: 16 },
            { id: 'greenhouse', title: '\u6c34\u6676\u82b1\u5c4b', costSunshine: 24 },
            { id: 'fountain', title: '\u661f\u5149\u6cc9\u773c', costSunshine: 18 },
            { id: 'lights', title: '\u6696\u661f\u4e32\u706f', costSunshine: 22 },
        ],
        puzzle: buildFlowerhousePuzzleDefinition('glass-garden', 0, {
            'chapter-03-slot-01': 8,
            'chapter-03-slot-02': 12,
        }),
        slots: [
            {
                slotId: 'chapter-03-slot-01',
                title: '\u7279\u65481',
                slotType: 'accent',
                unlockAfterNodeId: 'path',
                effectIds: ['effect-dew-glimmer', 'effect-pollen-soft'],
                recommendedTags: ['\u6668\u9732', '\u5c0f\u82b1'],
                allowedSeriesIds: ['series-glass-garden'],
                prefersRare: false,
                isReserved: false,
            },
            {
                slotId: 'chapter-03-slot-02',
                title: '\u7279\u65482',
                slotType: 'main_bloom',
                unlockAfterNodeId: 'greenhouse',
                effectIds: ['effect-sun-motes', 'effect-sparkle-gold'],
                recommendedTags: ['\u73bb\u7483', '\u4e3b\u89d2\u82b1'],
                allowedSeriesIds: ['series-glass-garden'],
                prefersRare: true,
                isReserved: false,
            },
        ],
    },
];

const FLOWERHOUSE_THEME_CARD_DEFINITIONS: FlowerhouseThemeCardDefinition[] = [
    {
        id: 'dawn-yard-classic',
        themeId: 'dawn-yard',
        name: '\u6668\u5149\u5c0f\u9662',
        rarity: 'R',
        unlockPlayerLevel: 1,
        drawWeight: 70,
        queueUnlockMs: 0,
    },
    {
        id: 'dawn-yard-gilded',
        themeId: 'dawn-yard',
        name: '\u6668\u5149\u5c0f\u9662\u00b7\u91d1\u8272\u753b\u6846',
        rarity: 'SR',
        unlockPlayerLevel: 1,
        drawWeight: 24,
        queueUnlockMs: 12 * 60 * 1000,
    },
    {
        id: 'dawn-yard-sunlit',
        themeId: 'dawn-yard',
        name: '\u6668\u5149\u5c0f\u9662\u00b7\u9633\u5149\u7b3a',
        rarity: 'SSR',
        unlockPlayerLevel: 1,
        drawWeight: 6,
        queueUnlockMs: 25 * 60 * 1000,
    },
    {
        id: 'terrace-house-classic',
        themeId: 'terrace-house',
        name: '\u7a97\u8fb9\u82b1\u9605\u5ba4',
        rarity: 'R',
        unlockPlayerLevel: 6,
        drawWeight: 70,
    },
    {
        id: 'terrace-house-tea',
        themeId: 'terrace-house',
        name: '\u7a97\u8fb9\u82b1\u9605\u5ba4\u00b7\u5348\u540e\u8336',
        rarity: 'SR',
        unlockPlayerLevel: 6,
        drawWeight: 24,
    },
    {
        id: 'terrace-house-glow',
        themeId: 'terrace-house',
        name: '\u7a97\u8fb9\u82b1\u9605\u5ba4\u00b7\u6696\u706f',
        rarity: 'SSR',
        unlockPlayerLevel: 6,
        drawWeight: 6,
    },
    {
        id: 'glass-garden-classic',
        themeId: 'glass-garden',
        name: '\u661f\u9732\u73bb\u7483\u9662',
        rarity: 'R',
        unlockPlayerLevel: 12,
        drawWeight: 70,
    },
    {
        id: 'glass-garden-silver',
        themeId: 'glass-garden',
        name: '\u661f\u9732\u73bb\u7483\u9662\u00b7\u94f6\u972d',
        rarity: 'SR',
        unlockPlayerLevel: 12,
        drawWeight: 24,
    },
    {
        id: 'glass-garden-aurora',
        themeId: 'glass-garden',
        name: '\u661f\u9732\u73bb\u7483\u9662\u00b7\u6781\u5149',
        rarity: 'SSR',
        unlockPlayerLevel: 12,
        drawWeight: 6,
    },
];

function getFlowerhouseThemeById(themeId: string | null | undefined): FlowerhouseThemeDefinition | null {
    return themeId ? FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === themeId) ?? null : null;
}

function getFlowerhouseThemeCardById(cardId: string | null | undefined): FlowerhouseThemeCardDefinition | null {
    return cardId ? FLOWERHOUSE_THEME_CARD_DEFINITIONS.find((entry) => entry.id === cardId) ?? null : null;
}

function getFlowerhouseThemeForCard(card: FlowerhouseThemeCardDefinition): FlowerhouseThemeDefinition | null {
    return getFlowerhouseThemeById(card.themeId);
}

function getDefaultThemeCardForTheme(themeId: string): FlowerhouseThemeCardDefinition | null {
    return FLOWERHOUSE_THEME_CARD_DEFINITIONS.find((entry) => entry.themeId === themeId) ?? null;
}

export const DAILY_TASK_DEFINITIONS: DailyTaskDefinition[] = [
    {
        id: 'clear_levels',
        title: '\u901a\u5173 3 \u5173',
        target: 3,
        rewardSun: 18,
        rewardCoin: 12,
        rewardStamina: 6,
    },
    {
        id: 'collect_sun',
        title: '\u6536\u96c6 12 \u70b9\u9633\u5149',
        target: 12,
        rewardSun: 22,
        rewardCoin: 0,
        rewardStamina: 6,
    },
    {
        id: 'perfect_clear',
        title: '\u65e0\u5931\u8bef\u901a\u5173 1 \u6b21',
        target: 1,
        rewardSun: 14,
        rewardCoin: 18,
        rewardStamina: 9,
    },
];

export function normalizeProgressionState(progress: ProgressionState, todayKey = getCurrentDateKey()): ProgressionState {
    const gardenLevel = Math.max(1, Math.min(GARDEN_LEVELS.length, Number(progress.gardenLevel) || 1));
    const currentPage = progress.currentPage === 'inventory' ? 'garden' : progress.currentPage ?? 'level';
    const normalizedFlowerhouseState = normalizeFlowerhouseState(progress.flowerhouseState, progress);
    const normalizedCollectionState = normalizeCollectionState(progress.collectionState);
    Object.values(normalizedFlowerhouseState.slotPlacements).forEach((placements) => {
        Object.values(placements ?? {}).forEach((placement) => {
            if (typeof placement === 'string' && getAtmosphereEffectDefinition(placement)) {
                normalizedCollectionState.unlockedAtmosphereEffectIds[placement] = true;
            }
        });
    });
    const normalized: ProgressionState = {
        ...progress,
        currentPage,
        codexTab: 'garden',
        levelIndex: Math.max(0, Number(progress.levelIndex) || 0),
        activeChallenge: normalizeActiveChallenge(progress.activeChallenge),
        challengeMenuGroupId: progress.challengeMenuGroupId || CHALLENGE_GROUPS[0]?.id || '',
        unlockedLevelCount: Math.max(1, Number(progress.unlockedLevelCount) || 1),
        coins: Math.max(0, Number(progress.coins) || 0),
        stamina: Number(progress.stamina),
        staminaDateKey: progress.staminaDateKey || todayKey,
        staminaRuleVersion: Number(progress.staminaRuleVersion) || PROTOTYPE_STAMINA_RULE_VERSION,
        maxStamina: Math.max(1, Number(progress.maxStamina) || PROTOTYPE_INITIAL_STAMINA),
        totalSunshine: Math.max(0, Number(progress.totalSunshine) || 0),
        lifetimeSunshine: Math.max(0, Number(progress.lifetimeSunshine) || 0),
        gardenLevel,
        maxLives: Math.max(1, Number(progress.maxLives) || PROTOTYPE_MAX_LIVES),
        nextLifeRecoverAt: Math.max(0, Number(progress.nextLifeRecoverAt) || 0),
        hintStock: Math.max(0, Number(progress.hintStock) || 0),
        revealStock: Math.max(0, Number(progress.revealStock) || 0),
        levelMistakes: Math.max(0, Number(progress.levelMistakes) || 0),
        dailyTasks: normalizeDailyTaskState(progress.dailyTasks, todayKey),
        flowerhouseState: normalizedFlowerhouseState,
        flowerInventory: {
            slotId: progress.flowerInventory?.slotId || createFlowerInventoryState().slotId,
            entryPage: progress.flowerInventory?.entryPage || createFlowerInventoryState().entryPage,
        },
        homeSunflowerAccessories: {
            glasses: !!progress.homeSunflowerAccessories?.glasses,
            hat: !!progress.homeSunflowerAccessories?.hat,
        },
        collectionState: normalizedCollectionState,
        tutorialProgress: {
            completed: !!progress.tutorialProgress?.completed,
            skipped: !!progress.tutorialProgress?.skipped,
            level2Seen: !!progress.tutorialProgress?.level2Seen,
        },
        gardenGuideLevel5Shown: !!progress.gardenGuideLevel5Shown,
        gardenSunBottleGuidePending: !!progress.gardenSunBottleGuidePending,
        boardTierIntroSeen: { ...(progress.boardTierIntroSeen ?? {}) },
    };

    if (normalized.staminaRuleVersion !== PROTOTYPE_STAMINA_RULE_VERSION || normalized.staminaDateKey !== todayKey) {
        normalized.staminaRuleVersion = PROTOTYPE_STAMINA_RULE_VERSION;
        normalized.staminaDateKey = todayKey;
        normalized.stamina = normalized.maxStamina;
    } else if (!Number.isFinite(normalized.stamina)) {
        normalized.stamina = normalized.maxStamina;
    }

    const shouldGrantStarterFlower =
        normalized.tutorialProgress.completed || normalized.tutorialProgress.skipped || normalized.unlockedLevelCount > 1;
    if (shouldGrantStarterFlower && (normalized.collectionState.ownedFlowers[STARTER_FLOWER_ID] ?? 0) <= 0) {
        normalized.collectionState.ownedFlowers[STARTER_FLOWER_ID] = 1;
    }

    normalized.stamina = clamp(Math.floor(normalized.stamina), 0, normalized.maxStamina);
    return normalized;
}

export function getGardenConfig(level: number): GardenLevelConfig {
    const safeLevel = Math.max(1, Math.min(GARDEN_LEVELS.length, Math.floor(level || 1)));
    return GARDEN_LEVELS[safeLevel - 1];
}

export function getNextGardenConfig(level: number): GardenLevelConfig | null {
    const safeLevel = Math.max(1, Math.floor(level || 1));
    return GARDEN_LEVELS[safeLevel] ?? null;
}

export function getGardenBonuses(gardenLevel: number): GardenBonuses {
    const config = getGardenConfig(gardenLevel);
    return {
        hintBonus: config.hintBonus || 0,
        revealBonus: config.revealBonus || 0,
        coinBonus: config.coinBonus || 0,
        taskSunBonus: config.taskSunBonus || 0,
    };
}

export function buildMainLevelToolState(progress: ProgressionState, levelIndex: number): MainLevelToolState {
    const revealLocked = !isRevealUnlockedForLevel(levelIndex);
    return {
        hintStock: Math.max(0, Number(progress.hintStock) || 0),
        revealStock: Math.max(0, Number(progress.revealStock) || 0),
        revealLocked,
    };
}

export function applyMainLevelRuntimeInventory(progress: ProgressionState, levelIndex: number): ProgressionState {
    const next = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(next.gardenLevel);
    const revealLocked = !isRevealUnlockedForLevel(levelIndex);
    return {
        ...next,
        hintStock: PROTOTYPE_DEFAULT_HINT_STOCK + bonuses.hintBonus,
        revealStock: (revealLocked ? PROTOTYPE_DEFAULT_REVEAL_STOCK : 1) + bonuses.revealBonus,
        levelMistakes: 0,
    };
}

export function buildMainLevelSettlement(
    progress: ProgressionState,
    level: LevelDefinition,
    levelMistakes: number,
): MainLevelSettlement {
    const normalized = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(normalized.gardenLevel);
    const baseCoin = Math.max(0, level.coinReward ?? 0);
    const sunshine = level.solution.flowers.length;
    return {
        baseCoin,
        bonusCoin: bonuses.coinBonus,
        coins: baseCoin + bonuses.coinBonus,
        sunshine,
        perfectClear: levelMistakes === 0,
        unlockedLevelCount: Math.max(
            normalized.unlockedLevelCount,
            Math.min(getMainLevelCount(), normalized.levelIndex + 2),
        ),
    };
}

export function applyMainLevelSettlement(
    progress: ProgressionState,
    level: LevelDefinition,
    levelMistakes: number,
): ProgressionState {
    const next = normalizeProgressionState(progress);
    const settlement = buildMainLevelSettlement(next, level, levelMistakes);
    let dailyTasks = addDailyTaskProgressToState(next.dailyTasks, 'clear_levels', 1);
    dailyTasks = addDailyTaskProgressToState(dailyTasks, 'collect_sun', settlement.sunshine);
    if (settlement.perfectClear) {
        dailyTasks = addDailyTaskProgressToState(dailyTasks, 'perfect_clear', 1);
    }

    return {
        ...next,
        coins: next.coins + settlement.coins,
        totalSunshine: next.totalSunshine + settlement.sunshine,
        lifetimeSunshine: next.lifetimeSunshine + settlement.sunshine,
        unlockedLevelCount: settlement.unlockedLevelCount,
        dailyTasks,
        levelMistakes,
    };
}

export function getClaimableDailyReward(progress: ProgressionState): ClaimableDailyReward {
    const normalized = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(normalized.gardenLevel);
    return DAILY_TASK_DEFINITIONS.reduce<ClaimableDailyReward>(
        (reward, task) => {
            if (normalized.dailyTasks.claimed[task.id]) {
                return reward;
            }
            if (normalized.dailyTasks.progress[task.id] < task.target) {
                return reward;
            }

            reward.rewardSun += task.rewardSun + bonuses.taskSunBonus;
            reward.rewardCoin += task.rewardCoin;
            reward.rewardStamina += task.rewardStamina;
            reward.count += 1;
            return reward;
        },
        {
            rewardSun: 0,
            rewardCoin: 0,
            rewardStamina: 0,
            count: 0,
        },
    );
}

export function getCompletedDailyTaskCount(progress: ProgressionState): number {
    const normalized = normalizeProgressionState(progress);
    return DAILY_TASK_DEFINITIONS.reduce((count, task) => {
        if (normalized.dailyTasks.progress[task.id] >= task.target) {
            return count + 1;
        }
        return count;
    }, 0);
}

export function buildDailyTaskSummary(progress: ProgressionState): DailyTaskSummary {
    const normalized = normalizeProgressionState(progress);
    const completedCount = getCompletedDailyTaskCount(normalized);
    const claimableReward = getClaimableDailyReward(normalized);
    const nextTask = DAILY_TASK_DEFINITIONS.find(
        (task) => normalized.dailyTasks.progress[task.id] < task.target,
    );

    let detail = '\u4eca\u65e5\u4efb\u52a1\u5df2\u5168\u90e8\u5b8c\u6210';
    if (claimableReward.count > 0) {
        detail = `\u53ef\u9886\u53d6 ${claimableReward.count} \u4efd\u5956\u52b1`;
    } else if (nextTask) {
        detail = `${nextTask.title} ${Math.min(normalized.dailyTasks.progress[nextTask.id], nextTask.target)}/${nextTask.target}`;
    }

    return {
        completedCount,
        totalCount: DAILY_TASK_DEFINITIONS.length,
        headline: `${completedCount}/${DAILY_TASK_DEFINITIONS.length}\u5df2\u5b8c\u6210`,
        detail,
        claimableReward,
    };
}

export function claimDailyTaskRewards(progress: ProgressionState): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const claimableReward = getClaimableDailyReward(normalized);
    if (claimableReward.count <= 0) {
        return normalized;
    }

    const claimed = { ...normalized.dailyTasks.claimed };
    for (const task of DAILY_TASK_DEFINITIONS) {
        if (normalized.dailyTasks.progress[task.id] >= task.target) {
            claimed[task.id] = true;
        }
    }

    return {
        ...normalized,
        coins: normalized.coins + claimableReward.rewardCoin,
        stamina: clamp(normalized.stamina + claimableReward.rewardStamina, 0, normalized.maxStamina),
        totalSunshine: normalized.totalSunshine + claimableReward.rewardSun,
        lifetimeSunshine: normalized.lifetimeSunshine + claimableReward.rewardSun,
        dailyTasks: {
            ...normalized.dailyTasks,
            claimed,
        },
    };
}

export function buildGardenUpgradeSummary(progress: ProgressionState): GardenUpgradeSummary {
    const normalized = normalizeProgressionState(progress);
    const current = getGardenConfig(normalized.gardenLevel);
    const next = getNextGardenConfig(normalized.gardenLevel);
    const cost = next?.cost ?? 0;
    const remainingSunshine = next ? Math.max(0, cost - normalized.totalSunshine) : 0;
    return {
        currentLevel: current.level,
        currentName: current.name,
        nextLevel: next?.level ?? null,
        nextName: next?.name ?? null,
        cost,
        affordable: !!next && normalized.totalSunshine >= cost,
        progress: next ? clamp(normalized.totalSunshine / Math.max(1, cost), 0, 1) : 1,
        remainingSunshine,
    };
}

export function canUpgradeGarden(progress: ProgressionState): boolean {
    return buildGardenUpgradeSummary(progress).affordable;
}

export function applyGardenUpgrade(progress: ProgressionState): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const next = getNextGardenConfig(normalized.gardenLevel);
    if (!next || normalized.totalSunshine < next.cost) {
        return normalized;
    }

    return {
        ...normalized,
        gardenLevel: next.level,
        totalSunshine: Math.max(0, normalized.totalSunshine - next.cost),
    };
}

export function isChallengeGroupUnlocked(
    progress: ProgressionState,
    group: ChallengeGroupDefinition = CHALLENGE_GROUPS[0],
): boolean {
    if (!group) {
        return false;
    }

    if (group.unlockRule.type === 'complete_chapter') {
        const chapter = getChapterById(group.unlockRule.chapterId);
        const completedLevelCount = getCompletedMainLevelCount(progress);
        return completedLevelCount >= (chapter?.mainLevelCount ?? Number.MAX_SAFE_INTEGER);
    }

    return false;
}

export function buildChallengeHomeSummary(
    progress: ProgressionState,
    group: ChallengeGroupDefinition = CHALLENGE_GROUPS[0],
): ChallengeHomeSummary {
    const normalized = normalizeProgressionState(progress);
    const challengeProgress = group
        ? normalized.collectionState.challengeProgress[group.id] ?? normalizeChallengeGroupProgress(undefined)
        : normalizeChallengeGroupProgress(undefined);
    const completedCount = group
        ? group.levels.reduce((count, level) => {
              const stars = challengeProgress.levelResults[level.challengeLevelId]?.stars ?? 0;
              return stars > 0 ? count + 1 : count;
          }, 0)
        : 0;
    const nextChest = group?.starChests.find((chest) => chest.stars > challengeProgress.stars) ?? null;
    const unlocked = group ? isChallengeGroupUnlocked(normalized, group) : false;
    const chapter = group ? getChapterById(group.chapterId) : null;

    let hint = '\u5f53\u524d\u6ca1\u6709\u8bd5\u70bc\u7ec4';
    if (group) {
        if (unlocked) {
            hint = nextChest
                ? `\u5df2\u6536\u96c6 ${challengeProgress.stars} \u661f\uff0c\u8ddd\u4e0b\u4e2a\u76ee\u6807\u8fd8\u5dee ${Math.max(0, nextChest.stars - challengeProgress.stars)} \u661f`
                : `\u8bd5\u70bc\u661f\u7ea7\u5df2\u62ff\u6ee1 ${challengeProgress.stars}/${group.totalStars}`;
        } else {
            hint = `\u5b8c\u6210${chapter?.name ?? '\u5bf9\u5e94\u7ae0\u8282'} ${chapter?.mainLevelCount ?? group.levelCount} \u5173\u540e\u89e3\u9501`;
        }
    }

    return {
        groupId: group?.id ?? '',
        name: group?.name ?? '\u9650\u65f6\u8bd5\u70bc',
        unlocked,
        stars: challengeProgress.stars,
        totalStars: group?.totalStars ?? 0,
        completedCount,
        totalCount: group?.levels.length ?? 0,
        remainingStarsToNextChest: nextChest ? Math.max(0, nextChest.stars - challengeProgress.stars) : 0,
        nextChestId: nextChest?.chestId ?? null,
        hint,
    };
}

export function getChallengeStars(progress: ProgressionState, group: ChallengeGroupDefinition): number {
    const normalized = normalizeProgressionState(progress);
    return normalized.collectionState.challengeProgress[group.id]?.stars ?? 0;
}

export function getClaimableChallengeChest(
    progress: ProgressionState,
    group: ChallengeGroupDefinition,
): ChallengeChestSummary | null {
    const normalized = normalizeProgressionState(progress);
    const currentStars = getChallengeStars(normalized, group);
    const nextChest = group.starChests.find(
        (chest) => currentStars >= chest.stars && !normalized.collectionState.claimedChests[chest.chestId],
    );
    if (!nextChest) {
        return null;
    }
    return buildChallengeChestSummary(normalized, group, nextChest.chestId);
}

export function getFeaturedSeedPouchSummary(progress: ProgressionState): SeedPouchSummary | null {
    const normalized = normalizeProgressionState(progress);
    for (const group of CHALLENGE_GROUPS) {
        for (const starChest of group.starChests) {
            const chest = getChallengeChestDefinition(starChest.chestId);
            if (chest?.type !== 'seed' || normalized.collectionState.claimedChests[starChest.chestId]) {
                continue;
            }
            return buildSeedPouchSummary(normalized, group.id, starChest.chestId);
        }
    }
    return null;
}

export function buildCodexPageSummary(progress: ProgressionState): CodexPageSummary {
    const normalized = normalizeProgressionState(progress);
    const gardenPage = buildGardenPageSummary(normalized);
    const unlockedQueueSlotCount = getFlowerhouseUnlockedQueueSlotCount(normalized);
    const unlockQueue = normalized.flowerhouseState.themeUnlockQueue
        .map((entry, index) => {
            const theme = getFlowerhouseThemeById(entry.themeId);
            const card = getFlowerhouseThemeCardById(entry.themeCardId) ?? getDefaultThemeCardForTheme(entry.themeId);
            if (!theme || !card) {
                return null;
            }
            const active = index === 0;
            const remainingMs = active && entry.unlockReadyAt > 0 ? Math.max(0, entry.unlockReadyAt - Date.now()) : 0;
            const totalMs = Math.max(0, card.queueUnlockMs ?? theme.queueUnlockMs);
            return {
                themeId: theme.id,
                themeName: theme.name,
                themeCardId: card.id,
                themeCardName: card.name,
                position: index + 1,
                active,
                remainingMs,
                totalMs,
                statusLabel:
                    totalMs <= 0
                        ? '\u5373\u5c06\u89e3\u9501'
                        : active
                          ? `\u89e3\u9501\u4e2d ${formatThemeCountdownMs(remainingMs)}`
                          : `\u6392\u961f\u7b2c ${index + 1} \u4f4d`,
            } satisfies CodexThemeUnlockQueueSummary;
        })
        .filter((entry): entry is CodexThemeUnlockQueueSummary => !!entry);
    const gardenEntries = FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => {
        const themeProgress = getFlowerhouseThemeBestBatchProgressRecord(theme, normalized).unlockedBatchCount;
        const revealedCellCount = getFlowerhouseThemeRevealedCellCount(theme, themeProgress);
        const state = describeFlowerhouseThemeRuntimeState(
            normalized,
            theme,
            themeProgress,
            theme.puzzle.batches.length,
        );
        const slotPlacements = normalized.flowerhouseState.slotPlacements[theme.id] ?? {};
        const slotSummaries = theme.slots.map((slot) => {
            const slotUnlocked = isFlowerhouseSlotUnlocked(theme, themeProgress, slot);
            const placement = slotPlacements[slot.slotId] ?? null;
            const effectId = resolveAtmosphereEffectIdForSlot(slot, placement);
            return {
                unlocked: slotUnlocked,
                placedEffectId: effectId ?? '',
            };
        });
        const ownedFlowerPreview = Object.entries(slotPlacements)
            .map(([slotId, placement]) => {
                const slot = theme.slots.find((entry) => entry.slotId === slotId) ?? null;
                const effectId = resolveAtmosphereEffectIdForSlot(slot, placement);
                return getAtmosphereEffectDefinition(effectId ?? '')?.name ?? '';
            })
            .filter((name) => !!name)
            .slice(0, 3);
        const unlockedSlotCount = slotSummaries.filter((slot) => slot.unlocked).length;
        const totalSlotCount = slotSummaries.length;
        const placedSlotCount = slotSummaries.filter((slot) => !!slot.placedEffectId).length;

        return {
            themeId: theme.id,
            themeName: theme.name,
            subtitle: theme.subtitle,
            discovered: state.discovered,
            drawable: state.drawable,
            unlocked: state.unlocked,
            purchased: state.purchased,
            affordable: normalized.coins >= FLOWERHOUSE_THEME_DRAW_COST,
            purchaseCoinCost: theme.purchaseCoinCost,
            discoverLevel: theme.unlockPlayerLevel,
            unlockedBatchCount: themeProgress,
            totalBatchCount: theme.puzzle.batches.length,
            revealedCellCount,
            totalCellCount: theme.puzzle.totalCellCount,
            litNodeCount: themeProgress,
            totalNodeCount: theme.puzzle.batches.length,
            unlockedSlotCount,
            totalSlotCount,
            placedSlotCount,
            ownedFlowerPreview,
            stateKey: state.stateKey,
            stateBadge: state.stateBadge,
            canQueue: state.canQueue,
            queuePosition: state.queuePosition,
            queueRemainingMs: state.queueRemainingMs,
            queueDurationMs: state.queueDurationMs,
            statusLabel: state.unlocked
                ? themeProgress >= theme.puzzle.batches.length
                    ? '\u63d2\u753b\u5b8c\u6210'
                    : `\u70b9\u4eae ${themeProgress}/${theme.puzzle.batches.length}`
                : state.statusLabel,
        } satisfies CodexGardenEntrySummary;
    });
    const themeCardEntries = FLOWERHOUSE_THEME_CARD_DEFINITIONS.map((card) => {
        const theme = getFlowerhouseThemeForCard(card) ?? FLOWERHOUSE_THEME_DEFINITIONS[0];
        const themeProgress = getFlowerhouseThemeCardBatchProgress(card, normalized.flowerhouseState);
        const state = describeFlowerhouseThemeCardRuntimeState(normalized, card);
        const slotPlacements = normalized.flowerhouseState.slotPlacements[theme.id] ?? {};
        const slotSummaries = theme.slots.map((slot) => {
            const slotUnlocked = isFlowerhouseSlotUnlocked(theme, themeProgress, slot);
            const placement = slotPlacements[slot.slotId] ?? null;
            const effectId = resolveAtmosphereEffectIdForSlot(slot, placement);
            return {
                unlocked: slotUnlocked,
                placedEffectId: effectId ?? '',
            };
        });
        const unlockedSlotCount = slotSummaries.filter((slot) => slot.unlocked).length;
        const totalSlotCount = slotSummaries.length;
        const placedSlotCount = slotSummaries.filter((slot) => !!slot.placedEffectId).length;
        return {
            cardId: card.id,
            cardName: card.name,
            themeId: theme.id,
            themeName: theme.name,
            subtitle: theme.subtitle,
            rarity: card.rarity,
            drawWeight: card.drawWeight,
            discovered: state.discovered,
            drawable: state.drawable,
            unlocked: state.unlocked,
            purchased: state.purchased,
            affordable: normalized.coins >= FLOWERHOUSE_THEME_DRAW_COST,
            discoverLevel: card.unlockPlayerLevel,
            unlockedBatchCount: themeProgress,
            totalBatchCount: theme.puzzle.batches.length,
            unlockedSlotCount,
            totalSlotCount,
            placedSlotCount,
            stateKey: state.stateKey,
            stateBadge: state.stateBadge,
            canQueue: state.canQueue,
            queuePosition: state.queuePosition,
            queueRemainingMs: state.queueRemainingMs,
            queueDurationMs: state.queueDurationMs,
            statusLabel: state.statusLabel,
        } satisfies CodexThemeCardEntrySummary;
    });
    const lastDrawnTheme =
        normalized.flowerhouseState.lastDrawnThemeId
            ? FLOWERHOUSE_THEME_DEFINITIONS.find((theme) => theme.id === normalized.flowerhouseState.lastDrawnThemeId) ?? null
            : null;
    const lastDrawnThemeCard =
        normalized.flowerhouseState.lastDrawnThemeCardId
            ? getFlowerhouseThemeCardById(normalized.flowerhouseState.lastDrawnThemeCardId)
            : null;
    const themeDrawPoolCount = getFlowerhouseThemeDrawPool(normalized).length;
    const themeCardDrawPoolCount = getFlowerhouseThemeCardDrawPool(normalized).length;

    return {
        activeTab: 'garden',
        ownedFlowerCount: 0,
        totalFlowerCount: 0,
        unlockedThemeCount: gardenEntries.filter((entry) => entry.stateKey === 'unlocked').length,
        totalThemeCount: gardenPage.totalThemeCount,
        drawnThemeCount: gardenEntries.filter((entry) => entry.stateKey === 'drawn').length,
        unlockingThemeCount: gardenEntries.filter((entry) => entry.stateKey === 'unlocking' || entry.stateKey === 'queued').length,
        drawableThemeCount: gardenEntries.filter((entry) => entry.stateKey === 'drawable').length,
        themeDrawPoolCount,
        lockedThemeCount: gardenEntries.filter((entry) => entry.stateKey === 'locked').length,
        unlockedThemeCardCount: themeCardEntries.filter((entry) => entry.stateKey === 'unlocked').length,
        totalThemeCardCount: themeCardEntries.length,
        drawnThemeCardCount: themeCardEntries.filter((entry) => entry.stateKey === 'drawn').length,
        unlockingThemeCardCount: themeCardEntries.filter((entry) => entry.stateKey === 'unlocking' || entry.stateKey === 'queued').length,
        drawableThemeCardCount: themeCardEntries.filter((entry) => entry.stateKey === 'drawable').length,
        themeCardDrawPoolCount,
        lockedThemeCardCount: themeCardEntries.filter((entry) => entry.stateKey === 'locked').length,
        themeDrawCost: FLOWERHOUSE_THEME_DRAW_COST,
        drawAffordable: themeCardDrawPoolCount > 0 && normalized.coins >= FLOWERHOUSE_THEME_DRAW_COST,
        maxUnlockQueueSize: FLOWERHOUSE_MAX_UNLOCK_QUEUE_SIZE,
        unlockedQueueSlotCount,
        lastDrawnThemeId: lastDrawnTheme?.id ?? null,
        lastDrawnThemeName: lastDrawnTheme?.name ?? null,
        lastDrawnThemeCardId: lastDrawnThemeCard?.id ?? null,
        lastDrawnThemeCardName: lastDrawnThemeCard?.name ?? null,
        selectedThemeCardId: normalized.flowerhouseState.selectedThemeCardId,
        currentLightingThemeCardId: gardenPage.currentLightingThemeCardId,
        themeFragmentCount: 0,
        duplicateThemeFragmentReward: 0,
        fertilizerCount: 0,
        fertilizerLabel:
            unlockQueue.length > 0
                ? `\u89e3\u9501\u961f\u5217 ${unlockQueue.length}/${unlockedQueueSlotCount}`
                : '\u4e3b\u9898\u62bd\u53d6\u4e0e\u89e3\u9501',
        highlightedFlowers: [],
        featuredSeedPouch: null,
        flowerEntries: [],
        gardenEntries,
        themeCardEntries,
        unlockQueue,
    };
}

export function activateSeedPouch(progress: ProgressionState, chestId: string, now = Date.now()): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const summary = getFeaturedSeedPouchSummary({
        ...normalized,
        collectionState: normalized.collectionState,
    });
    const targetSummary =
        summary?.chestId === chestId
            ? summary
            : buildSeedPouchSummary(normalized, getChallengeGroupIdForChest(chestId) ?? '', chestId);
    if (!targetSummary || targetSummary.status !== 'activatable') {
        return normalized;
    }

    return normalizeProgressionState({
        ...normalized,
        collectionState: {
            ...normalized.collectionState,
            seedPouches: {
                ...normalized.collectionState.seedPouches,
                [chestId]: {
                    activatedAt: now,
                    unlockAt: now + getSeedPouchDurationMs(chestId),
                },
            },
        },
    });
}

export function claimChallengeChestReward(
    progress: ProgressionState,
    groupId: string,
    chestId: string,
): { nextProgress: ProgressionState; reward: ChallengeChestRewardSummary } | null {
    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(groupId);
    const chestSummary = buildChallengeChestSummary(normalized, group, chestId);
    if (!group || !chestSummary) {
        return null;
    }

    const chest = getChallengeChestDefinition(chestId);
    if (!chest) {
        return null;
    }
    if (chest.type === 'seed' && chestSummary.status !== 'ready') {
        return null;
    }
    if (chest.type !== 'seed' && chestSummary.status !== 'claimable') {
        return null;
    }

    const nextCollectionState: CollectionState = {
        ...normalized.collectionState,
        ownedFlowers: { ...normalized.collectionState.ownedFlowers },
        flowerExp: { ...normalized.collectionState.flowerExp },
        fertilizerStock: { ...normalized.collectionState.fertilizerStock },
        unlockedAtmosphereEffectIds: { ...normalized.collectionState.unlockedAtmosphereEffectIds },
        claimedChests: {
            ...normalized.collectionState.claimedChests,
            [chestId]: true,
        },
        challengeProgress: {
            ...normalized.collectionState.challengeProgress,
            [group.id]: {
                ...normalized.collectionState.challengeProgress[group.id],
                claimedChestIds: {
                    ...(normalized.collectionState.challengeProgress[group.id]?.claimedChestIds ?? {}),
                    [chestId]: true,
                },
                levelResults: {
                    ...(normalized.collectionState.challengeProgress[group.id]?.levelResults ?? {}),
                },
            },
        },
        seedPouches: {
            ...normalized.collectionState.seedPouches,
            [chestId]: {
                activatedAt: 0,
                unlockAt: 0,
            },
        },
    };

    if (chest.drop.itemType === 'flower_seed') {
        nextCollectionState.ownedFlowers[chest.drop.itemId] =
            (nextCollectionState.ownedFlowers[chest.drop.itemId] ?? 0) + chest.drop.count;
    } else if (chest.drop.itemType === 'fertilizer') {
        nextCollectionState.fertilizerStock[chest.drop.itemId] =
            (nextCollectionState.fertilizerStock[chest.drop.itemId] ?? 0) + chest.drop.count;
    } else if (chest.drop.itemType === 'atmosphere_effect') {
        (chest.drop.effectIds ?? []).forEach((effectId) => {
            if (getAtmosphereEffectDefinition(effectId)) {
                nextCollectionState.unlockedAtmosphereEffectIds[effectId] = true;
            }
        });
    }

    return {
        nextProgress: normalizeProgressionState({
            ...normalized,
            coins: chest.drop.itemType === 'coins' ? normalized.coins + chest.drop.count : normalized.coins,
            collectionState: nextCollectionState,
        }),
        reward: buildChallengeRewardSummary(chest.drop),
    };
}

export function getChallengeGroupById(groupId: string): ChallengeGroupDefinition | null {
    return CHALLENGE_GROUPS.find((group) => group.id === groupId) ?? null;
}

export function getChallengeCurrentGroup(progress: ProgressionState): ChallengeGroupDefinition | null {
    return getChallengeGroupById(progress.challengeMenuGroupId) ?? CHALLENGE_GROUPS[0] ?? null;
}

export function getChallengeLevelResult(
    progress: ProgressionState,
    groupId: string,
    challengeLevelId: string,
): ChallengeLevelResultState | null {
    const normalized = normalizeProgressionState(progress);
    return normalized.collectionState.challengeProgress[groupId]?.levelResults[challengeLevelId] ?? null;
}

export function getChallengeLevelStars(progress: ProgressionState, groupId: string, challengeLevelId: string): number {
    return getChallengeLevelResult(progress, groupId, challengeLevelId)?.stars ?? 0;
}

export function getChallengeCompletedCount(progress: ProgressionState, group: ChallengeGroupDefinition): number {
    return group.levels.reduce((count, level) => {
        return getChallengeLevelStars(progress, group.id, level.challengeLevelId) > 0 ? count + 1 : count;
    }, 0);
}

export function getNextPlayableChallengeIndex(progress: ProgressionState, group: ChallengeGroupDefinition): number {
    const firstIncomplete = group.levels.findIndex((level) => getChallengeLevelStars(progress, group.id, level.challengeLevelId) === 0);
    return firstIncomplete >= 0 ? firstIncomplete : Math.max(0, group.levels.length - 1);
}

export function getChallengeRoute(
    progress: ProgressionState,
    groupId = progress.challengeMenuGroupId,
    challengeIndex?: number,
): ActiveLevelRoute | null {
    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(groupId) ?? getChallengeCurrentGroup(normalized);
    if (!group || !isChallengeGroupUnlocked(normalized, group)) {
        return null;
    }

    const orderIndex = clamp(
        typeof challengeIndex === 'number' ? challengeIndex : getNextPlayableChallengeIndex(normalized, group),
        0,
        Math.max(0, group.levels.length - 1),
    );
    const challenge = group.levels[orderIndex];
    const levelIndex = findMainLevelIndexById(challenge.sourceLevelId);
    if (levelIndex < 0) {
        return null;
    }

    return {
        source: 'challenge',
        levelIndex,
        challengeGroupId: group.id,
        challengeLevelId: challenge.challengeLevelId,
        challengeOrderIndex: orderIndex,
    };
}

export function buildChallengeRuntimeSummary(
    progress: ProgressionState,
    route: ActiveLevelRoute,
): ChallengeRuntimeSummary | null {
    if (route.source !== 'challenge' || !route.challengeGroupId || typeof route.challengeOrderIndex !== 'number') {
        return null;
    }

    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(route.challengeGroupId);
    const challenge = group?.levels[route.challengeOrderIndex];
    if (!group || !challenge) {
        return null;
    }

    return {
        groupId: group.id,
        groupName: group.name,
        challengeLevelId: challenge.challengeLevelId,
        sourceLevelId: challenge.sourceLevelId,
        orderIndex: route.challengeOrderIndex,
        totalCount: group.levels.length,
        timeLimit: challenge.timeLimit,
        time2Star: challenge.time2Star,
        time3Star: challenge.time3Star,
        bestStars: getChallengeLevelStars(normalized, group.id, challenge.challengeLevelId),
        groupStars: normalized.collectionState.challengeProgress[group.id]?.stars ?? 0,
        totalStars: group.totalStars,
    };
}

export function calculateChallengeStars(
    progress: ProgressionState,
    route: ActiveLevelRoute,
    elapsedMs: number,
    usedLamp: boolean,
    usedReveal: boolean,
): number {
    if (route.source !== 'challenge' || !route.challengeGroupId || typeof route.challengeOrderIndex !== 'number') {
        return 0;
    }

    const group = getChallengeGroupById(route.challengeGroupId);
    const challenge = group?.levels[route.challengeOrderIndex];
    if (!group || !challenge) {
        return 0;
    }

    let stars = 0;
    const elapsedSeconds = elapsedMs / 1000;
    if (elapsedSeconds <= challenge.timeLimit) {
        stars = 1;
    }
    if (elapsedSeconds <= challenge.time2Star) {
        stars = 2;
    }
    if (elapsedSeconds <= challenge.time3Star) {
        stars = 3;
    }
    if (usedLamp) {
        stars = Math.min(stars, challenge.starPenalty.lampMaxStars);
    }
    if (usedReveal) {
        stars = Math.min(stars, challenge.starPenalty.revealMaxStars);
    }
    return stars;
}

export function applyChallengeSettlement(
    progress: ProgressionState,
    route: ActiveLevelRoute,
    elapsedMs: number,
    usedLamp: boolean,
    usedReveal: boolean,
): { nextProgress: ProgressionState; settlement: ChallengeSettlement } | null {
    if (route.source !== 'challenge' || !route.challengeGroupId || typeof route.challengeOrderIndex !== 'number') {
        return null;
    }

    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(route.challengeGroupId);
    const challenge = group?.levels[route.challengeOrderIndex];
    if (!group || !challenge) {
        return null;
    }

    const totalStarsBefore = normalized.collectionState.challengeProgress[group.id]?.stars ?? 0;
    const bestBefore = getChallengeLevelStars(normalized, group.id, challenge.challengeLevelId);
    const stars = calculateChallengeStars(normalized, route, elapsedMs, usedLamp, usedReveal);
    const bestStars = Math.max(bestBefore, stars);
    const existingResult = getChallengeLevelResult(normalized, group.id, challenge.challengeLevelId);
    const levelResults = {
        ...(normalized.collectionState.challengeProgress[group.id]?.levelResults ?? {}),
        [challenge.challengeLevelId]: {
            stars: bestStars,
            usedLamp,
            usedReveal,
            completedAt: Date.now(),
        } satisfies ChallengeLevelResultState,
    };
    const totalStarsAfter = group.levels.reduce((total, level) => {
        if (level.challengeLevelId === challenge.challengeLevelId) {
            return total + bestStars;
        }
        return total + (levelResults[level.challengeLevelId]?.stars ?? 0);
    }, 0);

    const nextProgress = normalizeProgressionState({
        ...normalized,
        currentPage: 'challenge',
        activeChallenge: null,
        challengeMenuGroupId: group.id,
        collectionState: {
            ...normalized.collectionState,
            challengeProgress: {
                ...normalized.collectionState.challengeProgress,
                [group.id]: {
                    stars: totalStarsAfter,
                    claimedChestIds: {
                        ...(normalized.collectionState.challengeProgress[group.id]?.claimedChestIds ?? {}),
                    },
                    levelResults,
                },
            },
        },
    });

    const nextLevelOrderIndex =
        route.challengeOrderIndex + 1 < group.levels.length ? route.challengeOrderIndex + 1 : null;

    void existingResult;
    return {
        nextProgress,
        settlement: {
            stars,
            bestStars,
            totalStarsBefore,
            totalStarsAfter,
            elapsedMs,
            nextLevelOrderIndex,
        },
    };
}

export function getChallengeSourceLevel(route: ActiveLevelRoute): LevelDefinition | null {
    if (route.source !== 'challenge' || !route.challengeGroupId || typeof route.challengeOrderIndex !== 'number') {
        return null;
    }
    const group = getChallengeGroupById(route.challengeGroupId);
    const challenge = group?.levels[route.challengeOrderIndex];
    if (!challenge) {
        return null;
    }
    return getMainLevelDefinitionById(challenge.sourceLevelId);
}

function getFlowerhouseUnlockedQueueSlotCountFromLevel(unlockedLevelCount: number | null | undefined): number {
    const currentLevel = Math.max(1, Math.floor(Number(unlockedLevelCount) || 1));
    let unlockedCount = 1;
    for (let index = 0; index < FLOWERHOUSE_UNLOCK_QUEUE_SLOT_LEVELS.length; index += 1) {
        if (currentLevel >= FLOWERHOUSE_UNLOCK_QUEUE_SLOT_LEVELS[index]) {
            unlockedCount = index + 1;
        }
    }
    return Math.max(1, Math.min(FLOWERHOUSE_MAX_UNLOCK_QUEUE_SIZE, unlockedCount));
}

export function getFlowerhouseUnlockedQueueSlotCount(progress: ProgressionState): number {
    return getFlowerhouseUnlockedQueueSlotCountFromLevel(progress.unlockedLevelCount);
}

export function getFlowerhouseUnlockQueueSlotUnlockLevel(slotIndex: number): number {
    const safeIndex = Math.max(0, Math.min(FLOWERHOUSE_UNLOCK_QUEUE_SLOT_LEVELS.length - 1, Math.floor(slotIndex)));
    return FLOWERHOUSE_UNLOCK_QUEUE_SLOT_LEVELS[safeIndex];
}

function isFlowerhouseUnlockQueueFull(progress: ProgressionState): boolean {
    return progress.flowerhouseState.themeUnlockQueue.length >= getFlowerhouseUnlockedQueueSlotCount(progress);
}

export function buildGardenPageSummary(progress: ProgressionState): GardenPageSummary {
    const normalized = normalizeProgressionState(progress);
    const fallbackTheme = getSelectedFlowerhouseTheme(normalized);
    const selectedTheme = getGardenDisplayFlowerhouseTheme(normalized, fallbackTheme);
    const currentLightingCard = getCurrentLightingFlowerhouseThemeCard(normalized, selectedTheme);
    const selectedThemeCard = getSelectedFlowerhouseThemeCard(normalized, selectedTheme);
    const displayThemeCard = currentLightingCard ?? selectedThemeCard;
    const infoThemeCard = displayThemeCard;
    const playableThemeCard = displayThemeCard;
    const themeProgressRecord = playableThemeCard
        ? getFlowerhouseThemeCardBatchProgressRecord(playableThemeCard, normalized.flowerhouseState)
        : getFlowerhouseThemeBatchProgressRecord(selectedTheme, normalized.flowerhouseState);
    const displayThemeProgress = playableThemeCard ? themeProgressRecord.unlockedBatchCount : 0;
    const themeState = currentLightingCard
        ? describeFlowerhouseThemeCardRuntimeState(normalized, currentLightingCard)
        : selectedThemeCard
          ? describeFlowerhouseThemeCardRuntimeState(normalized, selectedThemeCard)
          : infoThemeCard
            ? describeFlowerhouseThemeCardRuntimeState(normalized, infoThemeCard)
        : describeFlowerhouseThemeRuntimeState(
              normalized,
              selectedTheme,
              displayThemeProgress,
              selectedTheme.puzzle.batches.length,
          );
    const nextBatch = playableThemeCard ? selectedTheme.puzzle.batches[displayThemeProgress] ?? null : null;
    const nodeSummaries = selectedTheme.puzzle.batches.map((batch, index) => ({
        nodeId: batch.id,
        title: batch.title,
        cost: batch.costSunshine,
        lit: index < displayThemeProgress,
        next: !!playableThemeCard && index === displayThemeProgress,
    }));
    const slotPlacements = normalized.flowerhouseState.slotPlacements[selectedTheme.id] ?? {};
    const slotSummaries = selectedTheme.slots.map((slot) => {
        const unlocked = !!playableThemeCard && isFlowerhouseSlotUnlocked(selectedTheme, displayThemeProgress, slot);
        const placement = slotPlacements[slot.slotId] ?? null;
        const unlockedEffectIds = getUnlockedAtmosphereEffectIdsForSlot(normalized, slot);
        const placedEffectId = unlocked ? resolveOwnedAtmosphereEffectIdForSlot(normalized, slot, placement) : null;
        const placedEffect = placedEffectId ? getAtmosphereEffectDefinition(placedEffectId) : null;
        const status = describeFlowerhouseSlotRuntimeState(unlocked, placedEffect, unlockedEffectIds.length);
        return {
            slotId: slot.slotId,
            title: slot.title,
            unlocked,
            statusKey: status.statusKey,
            placedEffectId: placedEffectId || null,
            placedEffectName: placedEffect?.name ?? null,
            placedEffectKind: placedEffect?.kind ?? null,
            unlockedEffectCount: unlockedEffectIds.length,
            totalEffectCount: slot.effectIds.length,
            statusLabel: status.statusLabel,
        };
    });
    const unlockedThemeCount = FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) =>
        isFlowerhouseThemeUnlocked(normalized, theme),
    ).length;
    const revealedCellCount = playableThemeCard ? getFlowerhouseThemeRevealedCellCount(selectedTheme, displayThemeProgress) : 0;
    const completedTheme = !!playableThemeCard && themeState.unlocked && displayThemeProgress >= selectedTheme.puzzle.batches.length;
    const queueFull = isFlowerhouseUnlockQueueFull(normalized);
    const themeAffordable =
        themeState.stateKey === 'drawable'
            ? normalized.coins >= FLOWERHOUSE_THEME_DRAW_COST
            : themeState.stateKey === 'drawn'
              ? !queueFull
              : !!playableThemeCard && themeState.stateKey === 'unlocked' && !!nextBatch
                ? normalized.totalSunshine >= nextBatch.costSunshine
                : true;
    let themeStateLabel = '';
    let themeActionLabel = '';
    const displayCardUnlockLevel = infoThemeCard?.unlockPlayerLevel ?? selectedTheme.unlockPlayerLevel;
    switch (themeState.stateKey) {
        case 'locked':
            themeStateLabel = `\u901a\u5173\u7b2c ${displayCardUnlockLevel} \u5173\u540e\u8fdb\u5165\u5361\u6c60`;
            themeActionLabel = '\u7ee7\u7eed\u95ef\u5173';
            break;
        case 'drawable':
            themeStateLabel = `\u5df2\u8fdb\u5165\u4e3b\u9898\u5361\u6c60\uff0c\u53ef\u6d88\u8017 ${FLOWERHOUSE_THEME_DRAW_COST} \u91d1\u5e01\u62bd\u53d6`;
            themeActionLabel = '\u53bb\u62bd\u5361';
            break;
        case 'drawn':
            themeStateLabel = queueFull
                ? '\u5df2\u62bd\u4e2d\uff0c\u6fc0\u6d3b\u961f\u5217\u5df2\u6ee1'
                : '\u5df2\u62bd\u4e2d\uff0c\u53ef\u52a0\u5165\u6fc0\u6d3b\u961f\u5217';
            themeActionLabel = queueFull ? '\u961f\u5217\u5df2\u6ee1' : '\u52a0\u5165\u6fc0\u6d3b';
            break;
        case 'unlocking':
            themeStateLabel = `\u6fc0\u6d3b\u4e2d\uff0c${formatThemeCountdownMs(themeState.queueRemainingMs)} \u540e\u53ef\u70b9\u4eae`;
            themeActionLabel = '\u6fc0\u6d3b\u4e2d';
            break;
        case 'queued':
            themeStateLabel = `\u6392\u961f\u6fc0\u6d3b\u4e2d\uff0c\u5f53\u524d\u7b2c ${themeState.queuePosition ?? 0} \u4f4d`;
            themeActionLabel = '\u6392\u961f\u4e2d';
            break;
        case 'unlocked':
        default:
            if (!playableThemeCard) {
                themeStateLabel = '\u5f53\u524d\u8fd8\u6ca1\u6709\u53ef\u70b9\u4eae\u7684\u4e3b\u9898\u5361\uff0c\u8bf7\u5148\u5728\u56fe\u9274\u9009\u5b9a\u4e00\u5f20\u5df2\u89e3\u9501\u5361';
                themeActionLabel = '\u53bb\u56fe\u9274\u9009\u5361';
            } else {
                themeStateLabel = completedTheme
                    ? '\u63d2\u753b\u5df2\u5b8c\u6574'
                    : `\u5df2\u70b9\u4eae ${displayThemeProgress}/${selectedTheme.puzzle.batches.length} \u7ec4\u62fc\u7247`;
                themeActionLabel = completedTheme
                    ? '\u8fdb\u5165\u82b1\u623f'
                    : nextBatch
                      ? `\u6ce8\u5165 ${nextBatch.costSunshine} \u9633\u5149`
                      : '\u8fdb\u5165\u82b1\u623f';
            }
            break;
    }

    return {
        themeId: selectedTheme.id,
        themeName: selectedTheme.name,
        themeSubtitle: selectedTheme.subtitle,
        displayThemeCardId: displayThemeCard?.id ?? null,
        displayThemeCardName: displayThemeCard?.name ?? null,
        hasActiveThemeCard: !!displayThemeCard,
        currentLightingThemeCardId: currentLightingCard?.id ?? null,
        currentLightingThemeCardName: currentLightingCard?.name ?? null,
        themeCardId: infoThemeCard?.id ?? null,
        themeCardName: infoThemeCard?.name ?? null,
        themeCardRarity: infoThemeCard?.rarity ?? null,
        selectedIndex: Math.max(
            0,
            FLOWERHOUSE_THEME_DEFINITIONS.findIndex((theme) => theme.id === selectedTheme.id),
        ),
        themeDiscovered: themeState.discovered,
        themeDrawable: themeState.drawable,
        themeDrawn: themeState.stateKey === 'drawn',
        themePurchased: themeState.purchased,
        themeAffordable,
        purchaseCoinCost: infoThemeCard ? FLOWERHOUSE_THEME_DRAW_COST : selectedTheme.purchaseCoinCost,
        discoverLevel: infoThemeCard?.unlockPlayerLevel ?? selectedTheme.unlockPlayerLevel,
        themeUnlockState: themeState.stateKey,
        themeQueuePosition: themeState.queuePosition,
        themeQueueRemainingMs: themeState.queueRemainingMs,
        themeStateLabel,
        themeActionLabel,
        unlockedThemeCount,
        totalThemeCount: FLOWERHOUSE_THEME_DEFINITIONS.length,
        unlockedBatchCount: displayThemeProgress,
        totalBatchCount: selectedTheme.puzzle.batches.length,
        revealedCellCount,
        totalCellCount: selectedTheme.puzzle.totalCellCount,
        lastUnlockedBatchId: playableThemeCard ? themeProgressRecord.lastUnlockedBatchId : null,
        litNodeCount: displayThemeProgress,
        totalNodeCount: selectedTheme.puzzle.batches.length,
        litProgress:
            playableThemeCard && selectedTheme.puzzle.batches.length > 0
                ? clamp(displayThemeProgress / selectedTheme.puzzle.batches.length, 0, 1)
                : 0,
        nextBatchTitle: nextBatch?.title ?? null,
        nextBatchCost: nextBatch?.costSunshine ?? 0,
        nextNodeTitle: nextBatch?.title ?? null,
        nextNodeCost: nextBatch?.costSunshine ?? 0,
        unlockedSlotCount: slotSummaries.filter((slot) => slot.unlocked).length,
        totalSlotCount: slotSummaries.length,
        placedSlotCount: slotSummaries.filter((slot) => !!slot.placedEffectId).length,
        ownedFlowerCount: 0,
        ownedFlowerPreview: [],
        nodeSummaries,
        slotSummaries,
    };
}

function formatThemeCountdownMs(ms: number): string {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}

function describeFlowerhouseThemeRuntimeState(
    progress: ProgressionState,
    theme: FlowerhouseThemeDefinition,
    unlockedBatchCount: number,
    totalBatchCount: number,
): {
    discovered: boolean;
    drawable: boolean;
    purchased: boolean;
    unlocked: boolean;
    stateKey: CodexGardenEntrySummary['stateKey'];
    stateBadge: string;
    statusLabel: string;
    canQueue: boolean;
    queuePosition: number | null;
    queueRemainingMs: number;
    queueDurationMs: number;
} {
    const discovered = isFlowerhouseThemeDiscovered(progress, theme);
    const purchased = isFlowerhouseThemePurchased(progress, theme);
    const unlocked = discovered && purchased;
    const unlockState = getFlowerhouseThemeUnlockState(progress, theme);
    const queueDurationMs = Math.max(0, theme.queueUnlockMs);
    const queueFull = isFlowerhouseUnlockQueueFull(progress);
    const canQueue = unlockState.stateKey === 'drawn' && !queueFull;
    const completedTheme = unlocked && unlockedBatchCount >= totalBatchCount;
    let stateBadge = '';
    let statusLabel = '';

    switch (unlockState.stateKey) {
        case 'locked':
            stateBadge = '\u5f85\u5f00\u653e';
            statusLabel = `\u4e3b\u7ebf ${theme.unlockPlayerLevel} \u5173\u540e\u8fdb\u6c60`;
            break;
        case 'drawable':
            stateBadge = '\u53ef\u62bd\u53d6';
            statusLabel =
                progress.coins >= FLOWERHOUSE_THEME_DRAW_COST
                    ? `\u53ef\u6d88\u8017 ${FLOWERHOUSE_THEME_DRAW_COST} \u91d1\u5e01\u62bd\u53d6`
                    : `\u9700 ${FLOWERHOUSE_THEME_DRAW_COST} \u91d1\u5e01\u62bd\u53d6`;
            break;
        case 'drawn':
            stateBadge = '\u5df2\u62bd\u4e2d';
            statusLabel = queueFull ? '\u89e3\u9501\u961f\u5217\u5df2\u6ee1' : '\u5f85\u52a0\u5165\u89e3\u9501\u961f\u5217';
            break;
        case 'unlocking':
            stateBadge = '\u89e3\u9501\u4e2d';
            statusLabel =
                queueDurationMs <= 0
                    ? '\u5373\u5c06\u89e3\u9501'
                    : `\u89e3\u9501\u4e2d ${formatThemeCountdownMs(unlockState.queueRemainingMs)}`;
            break;
        case 'queued':
            stateBadge = '\u6392\u961f\u4e2d';
            statusLabel = `\u961f\u5217\u7b2c ${unlockState.queuePosition ?? 0} \u4f4d`;
            break;
        case 'unlocked':
        default:
            stateBadge = '\u5df2\u89e3\u9501';
            statusLabel = completedTheme ? '\u63d2\u753b\u5df2\u5b8c\u6210' : `\u5df2\u70b9\u4eae ${unlockedBatchCount}/${totalBatchCount}`;
            break;
    }

    return {
        discovered,
        drawable: unlockState.stateKey === 'drawable',
        purchased,
        unlocked,
        stateKey: unlockState.stateKey,
        stateBadge,
        statusLabel,
        canQueue,
        queuePosition: unlockState.queuePosition,
        queueRemainingMs: unlockState.queueRemainingMs,
        queueDurationMs,
    };
}

function describeFlowerhouseThemeCardRuntimeState(
    progress: ProgressionState,
    card: FlowerhouseThemeCardDefinition,
): {
    discovered: boolean;
    drawable: boolean;
    purchased: boolean;
    unlocked: boolean;
    stateKey: CodexThemeCardEntrySummary['stateKey'];
    stateBadge: string;
    statusLabel: string;
    canQueue: boolean;
    queuePosition: number | null;
    queueRemainingMs: number;
    queueDurationMs: number;
} {
    const theme = getFlowerhouseThemeForCard(card);
    const discovered = isFlowerhouseThemeCardDiscovered(progress, card);
    const purchased = isFlowerhouseThemeCardPurchased(progress, card);
    const unlockState = getFlowerhouseThemeCardUnlockState(progress, card);
    const queueDurationMs = Math.max(0, card.queueUnlockMs ?? theme?.queueUnlockMs ?? 0);
    const queueFull = isFlowerhouseUnlockQueueFull(progress);
    const canQueue = unlockState.stateKey === 'drawn' && !queueFull;
    let stateBadge = '';
    let statusLabel = '';

    switch (unlockState.stateKey) {
        case 'locked':
            stateBadge = '\u5f85\u5165\u6c60';
            statusLabel = `\u4e3b\u7ebf ${card.unlockPlayerLevel} \u5173\u540e\u8fdb\u6c60`;
            break;
        case 'drawable':
            stateBadge = card.rarity;
            statusLabel =
                progress.coins >= FLOWERHOUSE_THEME_DRAW_COST
                    ? `\u5361\u6c60\u4e2d  \u6743\u91cd ${card.drawWeight}`
                    : `\u9700 ${FLOWERHOUSE_THEME_DRAW_COST} \u91d1\u5e01\u62bd\u53d6`;
            break;
        case 'drawn':
            stateBadge = '\u5361\u5323';
            statusLabel = queueFull ? '\u961f\u5217\u5df2\u6ee1' : '\u53ef\u9009\u62e9\u4e0b\u4e00\u5f20\u6fc0\u6d3b';
            break;
        case 'unlocking':
            stateBadge = '\u6fc0\u6d3b\u4e2d';
            statusLabel =
                queueDurationMs <= 0
                    ? '\u5373\u5c06\u6fc0\u6d3b'
                    : `\u6fc0\u6d3b\u4e2d ${formatThemeCountdownMs(unlockState.queueRemainingMs)}`;
            break;
        case 'queued':
            stateBadge = '\u6392\u961f\u4e2d';
            statusLabel = `\u961f\u5217\u7b2c ${unlockState.queuePosition ?? 0} \u4f4d`;
            break;
        case 'unlocked':
        default:
            stateBadge = '\u5df2\u6536\u85cf';
            statusLabel = theme ? `\u5df2\u89e3\u9501 ${theme.name}` : '\u5df2\u6536\u85cf';
            break;
    }

    return {
        discovered,
        drawable: unlockState.stateKey === 'drawable',
        purchased,
        unlocked: purchased,
        stateKey: unlockState.stateKey,
        stateBadge,
        statusLabel,
        canQueue,
        queuePosition: unlockState.queuePosition,
        queueRemainingMs: unlockState.queueRemainingMs,
        queueDurationMs,
    };
}

export function getAtmosphereEffectDefinition(effectId: string): AtmosphereEffectDefinition | null {
    return ATMOSPHERE_EFFECT_CATALOG.find((entry) => entry.id === effectId) ?? null;
}

function isFlowerhouseThemeCardLightingComplete(card: FlowerhouseThemeCardDefinition, state: FlowerhouseState): boolean {
    const theme = getFlowerhouseThemeForCard(card);
    if (!theme) {
        return false;
    }
    return getFlowerhouseThemeCardBatchProgress(card, state) >= theme.puzzle.batches.length;
}

function resolveNextLightableFlowerhouseThemeCard(
    progress: ProgressionState,
    currentCard: FlowerhouseThemeCardDefinition | null,
): FlowerhouseThemeCardDefinition | null {
    const selectedCard = getFlowerhouseThemeCardById(progress.flowerhouseState.selectedThemeCardId);
    const selectedCandidate =
        selectedCard &&
        selectedCard.id !== currentCard?.id &&
        isFlowerhouseThemeCardPurchased(progress, selectedCard) &&
        !isFlowerhouseThemeCardLightingComplete(selectedCard, progress.flowerhouseState)
            ? selectedCard
            : null;
    if (selectedCandidate) {
        return selectedCandidate;
    }

    return (
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.find((card) => {
            return (
                card.id !== currentCard?.id &&
                isFlowerhouseThemeCardPurchased(progress, card) &&
                !isFlowerhouseThemeCardLightingComplete(card, progress.flowerhouseState)
            );
        }) ?? null
    );
}

export function advanceCompletedFlowerhouseLightingCard(progress: ProgressionState): FlowerhouseLightingCardAdvanceResult {
    const normalized = normalizeProgressionState(progress);
    const currentTheme = getSelectedFlowerhouseTheme(normalized);
    const currentCard = getCurrentLightingFlowerhouseThemeCard(normalized, currentTheme);
    const currentCardComplete = currentCard
        ? isFlowerhouseThemeCardLightingComplete(currentCard, normalized.flowerhouseState)
        : true;

    if (!currentCardComplete) {
        return {
            nextProgress: normalized,
            switched: false,
            cardId: currentCard?.id ?? null,
            cardName: currentCard?.name ?? null,
            pendingCardId: null,
            pendingCardName: null,
            pendingRemainingMs: 0,
        };
    }

    const nextCard = resolveNextLightableFlowerhouseThemeCard(normalized, currentCard);
    if (nextCard) {
        const nextTheme = getFlowerhouseThemeForCard(nextCard) ?? currentTheme;
        const themeIndex = FLOWERHOUSE_THEME_DEFINITIONS.findIndex((theme) => theme.id === nextTheme.id);
        const nextProgress = normalizeProgressionState({
            ...normalized,
            currentPage: 'garden',
            flowerhouseState: {
                ...normalized.flowerhouseState,
                selectedIndex: themeIndex >= 0 ? themeIndex : normalized.flowerhouseState.selectedIndex,
                selectedThemeCardId: nextCard.id,
                currentLightingThemeCardIds: {
                    ...normalized.flowerhouseState.currentLightingThemeCardIds,
                    [nextTheme.id]: nextCard.id,
                },
            },
        });
        return {
            nextProgress,
            switched: true,
            cardId: nextCard.id,
            cardName: nextCard.name,
            pendingCardId: null,
            pendingCardName: null,
            pendingRemainingMs: 0,
        };
    }

    const pendingEntry = normalized.flowerhouseState.themeUnlockQueue[0] ?? null;
    const pendingCard = pendingEntry ? getFlowerhouseThemeCardById(pendingEntry.themeCardId) : null;
    return {
        nextProgress: normalized,
        switched: false,
        cardId: currentCard?.id ?? null,
        cardName: currentCard?.name ?? null,
        pendingCardId: pendingCard?.id ?? null,
        pendingCardName: pendingCard?.name ?? null,
        pendingRemainingMs: pendingEntry?.unlockReadyAt
            ? Math.max(0, pendingEntry.unlockReadyAt - Date.now())
            : 0,
    };
}

function getFlowerhouseLightingStaminaReward(batchIndex: number): number {
    return batchIndex === 0 || batchIndex === 1 ? FLOWERHOUSE_LIGHTING_EARLY_STAMINA_REWARD : 0;
}

function getFlowerhouseLightingCoinReward(cardId: string, batchId: string, batchIndex: number): number {
    const seed = `${cardId}:${batchId}:${batchIndex}`;
    let hash = 0;
    for (let index = 0; index < seed.length; index += 1) {
        hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
    }
    const roll = (hash % 1000) / 1000;
    if (roll >= FLOWERHOUSE_LIGHTING_COIN_REWARD_CHANCE) {
        return 0;
    }
    const range = FLOWERHOUSE_LIGHTING_COIN_REWARD_MAX - FLOWERHOUSE_LIGHTING_COIN_REWARD_MIN + 1;
    return FLOWERHOUSE_LIGHTING_COIN_REWARD_MIN + (hash % range);
}

export function unlockNextFlowerhouseBatchWithReward(progress: ProgressionState): {
    nextProgress: ProgressionState;
    reward: FlowerhouseLightingRewardSummary | null;
} {
    const normalized = normalizeProgressionState(progress);
    const gardenPage = buildGardenPageSummary(normalized);
    const theme = getFlowerhouseThemeById(gardenPage.themeId) ?? getSelectedFlowerhouseTheme(normalized);
    const card = getFlowerhouseThemeCardById(gardenPage.displayThemeCardId ?? gardenPage.themeCardId);
    if (!card || !isFlowerhouseThemeCardPurchased(normalized, card)) {
        return { nextProgress: normalized, reward: null };
    }
    const currentProgress = getFlowerhouseThemeCardBatchProgress(card, normalized.flowerhouseState);
    const nextBatch = theme.puzzle.batches[currentProgress] ?? null;
    if (!nextBatch || normalized.totalSunshine < nextBatch.costSunshine) {
        return { nextProgress: normalized, reward: null };
    }
    const nextUnlockedBatchCount = currentProgress + 1;
    const previousThemeProgress = getFlowerhouseThemeBatchProgressRecord(theme, normalized.flowerhouseState);
    const nextThemeProgress =
        nextUnlockedBatchCount >= previousThemeProgress.unlockedBatchCount
            ? {
                  unlockedBatchCount: nextUnlockedBatchCount,
                  lastUnlockedBatchId: nextBatch.id,
              }
            : previousThemeProgress;
    const completedCard = nextUnlockedBatchCount >= theme.puzzle.batches.length;
    const staminaReward = getFlowerhouseLightingStaminaReward(currentProgress);
    const coinReward = getFlowerhouseLightingCoinReward(card.id, nextBatch.id, currentProgress);

    const nextProgress = normalizeProgressionState({
        ...normalized,
        stamina: clamp(normalized.stamina + staminaReward, 0, normalized.maxStamina),
        coins: Math.max(0, normalized.coins + coinReward),
        totalSunshine: Math.max(0, normalized.totalSunshine - nextBatch.costSunshine),
        flowerhouseState: {
            ...normalized.flowerhouseState,
            progress: {
                ...normalized.flowerhouseState.progress,
                [theme.id]: mapBatchProgressToLegacyFlowerhouseNodeCount(theme, nextThemeProgress.unlockedBatchCount),
            },
            themeProgress: {
                ...normalized.flowerhouseState.themeProgress,
                [theme.id]: nextThemeProgress,
            },
            themeCardProgress: {
                ...normalized.flowerhouseState.themeCardProgress,
                [card.id]: {
                    unlockedBatchCount: nextUnlockedBatchCount,
                    lastUnlockedBatchId: nextBatch.id,
                },
            },
        },
    });

    return {
        nextProgress,
        reward: {
            stamina: Math.max(0, nextProgress.stamina - normalized.stamina),
            coins: coinReward,
            adStaminaBonus: FLOWERHOUSE_LIGHTING_AD_STAMINA_BONUS,
            batchIndex: currentProgress,
            batchId: nextBatch.id,
            completedCard,
        },
    };
}

export function unlockNextFlowerhouseBatch(progress: ProgressionState): ProgressionState {
    return unlockNextFlowerhouseBatchWithReward(progress).nextProgress;
}

export function lightNextFlowerhouseNode(progress: ProgressionState): ProgressionState {
    return unlockNextFlowerhouseBatch(progress);
}

export function cycleFlowerhouseSlotAtmosphere(
    progress: ProgressionState,
    slotId: string,
): { nextProgress: ProgressionState; slotTitle: string; effect: AtmosphereEffectDefinition | null } | null {
    // Atmosphere slots cycle through a small curated effect set instead of opening flower inventory.
    const normalized = normalizeProgressionState(progress);
    const target = getFlowerhouseThemeSlotById(slotId);
    if (!target) {
        return null;
    }
    if (!isFlowerhouseThemeUnlocked(normalized, target.theme)) {
        return null;
    }
    const selectedCard = getSelectedFlowerhouseThemeCard(normalized, target.theme);
    const themeProgress = selectedCard
        ? getFlowerhouseThemeCardBatchProgress(selectedCard, normalized.flowerhouseState)
        : getFlowerhouseThemeBatchProgress(target.theme, normalized.flowerhouseState);
    if (!isFlowerhouseSlotUnlocked(target.theme, themeProgress, target.slot)) {
        return null;
    }

    const currentEffectId = resolveOwnedAtmosphereEffectIdForSlot(
        normalized,
        target.slot,
        normalized.flowerhouseState.slotPlacements[target.theme.id]?.[slotId] ?? null,
    );
    const options = getUnlockedAtmosphereEffectIdsForSlot(normalized, target.slot);
    if (options.length <= 0) {
        return {
            nextProgress: normalized,
            slotTitle: target.slot.title,
            effect: null,
        };
    }
    const currentIndex = currentEffectId ? options.indexOf(currentEffectId) : -1;
    const nextEffectId =
        currentIndex < 0 ? (options[0] ?? null) : currentIndex >= options.length - 1 ? null : (options[currentIndex + 1] ?? null);

    const nextProgress = normalizeProgressionState({
        ...normalized,
        flowerhouseState: {
            ...normalized.flowerhouseState,
            slotPlacements: {
                ...normalized.flowerhouseState.slotPlacements,
                [target.theme.id]: {
                    ...(normalized.flowerhouseState.slotPlacements[target.theme.id] ?? {}),
                    [slotId]: nextEffectId,
                },
            },
        },
    });

    return {
        nextProgress,
        slotTitle: target.slot.title,
        effect: nextEffectId ? getAtmosphereEffectDefinition(nextEffectId) : null,
    };
}

export function getPreferredFlowerInventorySlotId(progress: ProgressionState): string | null {
    const gardenPage = buildGardenPageSummary(progress);
    if (!gardenPage.themePurchased) {
        return null;
    }
    const unlockedSlot = gardenPage.slotSummaries.find((slot) => slot.unlocked);
    return unlockedSlot?.slotId ?? null;
}

export function buildFlowerInventorySummary(
    progress: ProgressionState,
    slotId = progress.flowerInventory.slotId,
): FlowerInventorySummary | null {
    void progress;
    void slotId;
    return null;
}

export function assignFlowerToInventorySlot(
    progress: ProgressionState,
    slotId: string,
    flowerId: string,
): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const summary = buildFlowerInventorySummary(normalized, slotId);
    if (!summary || !summary.unlocked || !flowerId || (normalized.collectionState.ownedFlowers[flowerId] ?? 0) <= 0) {
        return normalized;
    }
    const theme = FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === summary.themeId) ?? null;
    const themeSlot = theme?.slots.find((entry) => entry.slotId === slotId) ?? null;
    const flower = getFlowerCatalogEntry(flowerId);
    if (!theme || !themeSlot || !flower || !isFlowerAllowedForSlot(theme, themeSlot, flower)) {
        return normalized;
    }
    return normalizeProgressionState({
        ...normalized,
        flowerhouseState: {
            ...normalized.flowerhouseState,
            slotPlacements: {
                ...normalized.flowerhouseState.slotPlacements,
                [summary.themeId]: {
                    ...(normalized.flowerhouseState.slotPlacements[summary.themeId] ?? {}),
                    [slotId]: {
                        speciesId: flowerId,
                        variantId: resolveFlowerVariantId(theme, flowerId, themeSlot.slotType),
                        placedAt: Date.now(),
                    },
                },
            },
        },
    });
}

export function clearFlowerInventorySlot(progress: ProgressionState, slotId: string): ProgressionState {
    const normalized = normalizeProgressionState(progress);
    const summary = buildFlowerInventorySummary(normalized, slotId);
    if (!summary || !summary.unlocked) {
        return normalized;
    }
    return normalizeProgressionState({
        ...normalized,
        flowerhouseState: {
            ...normalized.flowerhouseState,
            slotPlacements: {
                ...normalized.flowerhouseState.slotPlacements,
                [summary.themeId]: {
                    ...(normalized.flowerhouseState.slotPlacements[summary.themeId] ?? {}),
                    [slotId]: null,
                },
            },
        },
    });
}

export function buildFlowerGrowthSummary(progress: ProgressionState, flowerId: string): FlowerGrowthSummary {
    const normalized = normalizeProgressionState(progress);
    const exp = Math.max(0, Number(normalized.collectionState.flowerExp[flowerId]) || 0);
    const stage = getFlowerGrowthStage(exp);
    return {
        flowerId,
        stage,
        exp,
        nextStageExp: stage === 1 ? FLOWER_STAGE_THRESHOLDS[1] : stage === 2 ? FLOWER_STAGE_THRESHOLDS[2] : null,
        stageLabel:
            stage >= 3
                ? '\u5df2\u57f9\u80b2 Lv3'
                : stage === 2
                  ? '\u6210\u957f\u4e2d Lv2'
                  : '\u5df2\u6536\u85cf Lv1',
        isMaxStage: stage >= 3,
    };
}

export function getClaimableCodexMilestone(
    progress: ProgressionState,
    category?: CodexMilestoneRewardSummary['category'],
): CodexMilestoneRewardSummary | null {
    return buildCodexMilestones(progress, category).find((milestone) => milestone.claimable) ?? null;
}

export function getNextCodexMilestone(
    progress: ProgressionState,
    category?: CodexMilestoneRewardSummary['category'],
): CodexMilestoneRewardSummary | null {
    return buildCodexMilestones(progress, category).find((milestone) => !milestone.claimed) ?? null;
}

export function claimCodexMilestoneReward(
    progress: ProgressionState,
    milestoneId: string,
): { nextProgress: ProgressionState; reward: CodexMilestoneRewardSummary } | null {
    const normalized = normalizeProgressionState(progress);
    const milestone = buildCodexMilestones(normalized).find((entry) => entry.milestoneId === milestoneId) ?? null;
    if (!milestone || !milestone.claimable) {
        return null;
    }

    const nextCollectionState: CollectionState = {
        ...normalized.collectionState,
        ownedFlowers: { ...normalized.collectionState.ownedFlowers },
        flowerExp: { ...normalized.collectionState.flowerExp },
        fertilizerStock: { ...normalized.collectionState.fertilizerStock },
        codexMilestoneClaims: {
            ...normalized.collectionState.codexMilestoneClaims,
            [milestone.milestoneId]: true,
        },
        claimedChests: { ...normalized.collectionState.claimedChests },
        challengeProgress: { ...normalized.collectionState.challengeProgress },
        seedPouches: { ...normalized.collectionState.seedPouches },
    };

    const nextProgress = normalizeProgressionState({
        ...normalized,
        coins: milestone.rewardType === 'coins' ? normalized.coins + milestone.rewardValue : normalized.coins,
        totalSunshine:
            milestone.rewardType === 'sunshine' ? normalized.totalSunshine + milestone.rewardValue : normalized.totalSunshine,
        lifetimeSunshine:
            milestone.rewardType === 'sunshine'
                ? normalized.lifetimeSunshine + milestone.rewardValue
                : normalized.lifetimeSunshine,
        collectionState: nextCollectionState,
    });

    return {
        nextProgress,
        reward: {
            ...milestone,
            claimable: false,
            claimed: true,
        },
    };
}

export function useFertilizerOnFlower(
    progress: ProgressionState,
    slotId: string,
): UseFertilizerResult | null {
    const normalized = normalizeProgressionState(progress);
    const summary = buildFlowerInventorySummary(normalized, slotId);
    const flowerId = summary?.currentFlowerId ?? null;
    if (!summary || !flowerId) {
        return null;
    }

    const before = buildFlowerGrowthSummary(normalized, flowerId);
    if (before.isMaxStage) {
        return null;
    }

    const fertilizer = getPreferredFertilizer(normalized);
    if (!fertilizer) {
        return null;
    }

    const nextCollectionState: CollectionState = {
        ...normalized.collectionState,
        ownedFlowers: { ...normalized.collectionState.ownedFlowers },
        flowerExp: { ...normalized.collectionState.flowerExp },
        fertilizerStock: {
            ...normalized.collectionState.fertilizerStock,
            [fertilizer.id]: Math.max(0, (normalized.collectionState.fertilizerStock[fertilizer.id] ?? 0) - 1),
        },
        codexMilestoneClaims: { ...normalized.collectionState.codexMilestoneClaims },
        claimedChests: { ...normalized.collectionState.claimedChests },
        challengeProgress: { ...normalized.collectionState.challengeProgress },
        seedPouches: { ...normalized.collectionState.seedPouches },
    };
    nextCollectionState.flowerExp[flowerId] = Math.min(
        FLOWER_STAGE_THRESHOLDS[FLOWER_STAGE_THRESHOLDS.length - 1],
        (nextCollectionState.flowerExp[flowerId] ?? 0) + fertilizer.exp,
    );

    const nextProgress = normalizeProgressionState({
        ...normalized,
        collectionState: nextCollectionState,
    });
    const after = buildFlowerGrowthSummary(nextProgress, flowerId);

    return {
        nextProgress,
        flowerName: getFlowerCatalogEntry(flowerId)?.name ?? flowerId,
        fertilizerName: fertilizer.name,
        beforeStage: before.stage,
        afterStage: after.stage,
        stageLabel: after.stageLabel,
    };
}

export function isRevealUnlockedForLevel(levelIndex: number): boolean {
    return levelIndex + 1 >= REVEAL_TOOL_UNLOCK_LEVEL;
}

function normalizeDailyTaskState(taskState: DailyTaskState | undefined, todayKey: string): DailyTaskState {
    if (!taskState || taskState.dateKey !== todayKey) {
        return createDailyTaskState(todayKey);
    }

    return {
        dateKey: taskState.dateKey,
        progress: {
            clear_levels: Math.max(0, Number(taskState.progress?.clear_levels) || 0),
            collect_sun: Math.max(0, Number(taskState.progress?.collect_sun) || 0),
            perfect_clear: Math.max(0, Number(taskState.progress?.perfect_clear) || 0),
        },
        claimed: {
            clear_levels: !!taskState.claimed?.clear_levels,
            collect_sun: !!taskState.claimed?.collect_sun,
            perfect_clear: !!taskState.claimed?.perfect_clear,
        },
    };
}

function normalizeActiveChallenge(state: ActiveChallengeState | null | undefined): ActiveChallengeState | null {
    if (!state || !state.groupId || !state.challengeLevelId) {
        return null;
    }

    return {
        groupId: state.groupId,
        challengeLevelId: state.challengeLevelId,
        challengeOrderIndex: Math.max(0, Number(state.challengeOrderIndex) || 0),
        sourceLevelIndex: Math.max(0, Number(state.sourceLevelIndex) || 0),
    };
}

function normalizeFlowerhouseState(
    state: FlowerhouseState | undefined,
    progressState?: Pick<ProgressionState, 'gardenLevel' | 'unlockedLevelCount'>,
): FlowerhouseState {
    const sourceState = state ?? createFlowerhouseState();
    const sourceVersion = Math.max(0, Number(sourceState.progressVersion) || 0);
    const needsThemeOwnershipMigration = sourceVersion < 5;
    const progress = Object.fromEntries(
        Object.entries(sourceState.progress ?? {}).map(([themeId, value]) => [themeId, Math.max(0, Number(value) || 0)]),
    );
    const themeProgress = Object.fromEntries(
        FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => [theme.id, normalizeFlowerhouseThemePuzzleProgress(theme, sourceState, progress)]),
    );
    const themeCardProgress = Object.fromEntries(
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.map((card) => [
            card.id,
            normalizeFlowerhouseThemeCardPuzzleProgress(card, sourceState, themeProgress),
        ]),
    );
    const slotPlacements = Object.fromEntries(
        Object.entries(sourceState.slotPlacements ?? {}).map(([themeId, placements]) => [
            themeId,
            Object.fromEntries(
                Object.entries(placements ?? {}).map(([slotId, placement]) => {
                    const theme = FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === themeId) ?? null;
                    const slot = theme?.slots.find((entry) => entry.slotId === slotId) ?? null;
                    const effectId = resolveAtmosphereEffectIdForSlot(slot, placement);
                    if (!effectId) {
                        return [slotId, null];
                    }
                    return [slotId, effectId];
                }),
            ),
        ]),
    );
    const currentLightingThemeCardIds = Object.fromEntries(
        FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => {
            const rawCardId =
                typeof sourceState.currentLightingThemeCardIds?.[theme.id] === 'string'
                    ? sourceState.currentLightingThemeCardIds[theme.id]
                    : '';
            const currentCard = getFlowerhouseThemeCardById(rawCardId);
            const fallbackCard =
                currentCard && currentCard.themeId === theme.id
                    ? currentCard
                    : null;
            return [theme.id, fallbackCard?.id ?? ''];
        }),
    );
    const basePurchasedThemeIds = Object.fromEntries(
        FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => {
            const normalizedThemeProgress = themeProgress[theme.id];
            const placementRecord = slotPlacements[theme.id] ?? {};
            const hasPuzzleProgress =
                (normalizedThemeProgress?.unlockedBatchCount ?? 0) > Math.max(0, theme.puzzle.initialUnlockedBatchCount);
            const hasPlacedEffect = Object.values(placementRecord).some((placement) => !!placement);
            const legacyUnlocked =
                Math.max(1, Number(progressState?.gardenLevel) || 1) >= theme.unlockGardenLevel ||
                Math.max(1, Number(progressState?.unlockedLevelCount) || 1) >= theme.unlockPlayerLevel;
            const purchased =
                !!sourceState.purchasedThemeIds?.[theme.id] ||
                theme.purchaseCoinCost <= 0 ||
                hasPuzzleProgress ||
                hasPlacedEffect ||
                (needsThemeOwnershipMigration && legacyUnlocked);
            return [theme.id, purchased];
        }),
    );
    const discoveredThemeIds = Object.fromEntries(
        FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => {
            const legacyDiscovered = Math.max(1, Number(progressState?.unlockedLevelCount) || 1) >= theme.unlockPlayerLevel;
            const discovered =
                !!sourceState.discoveredThemeIds?.[theme.id] ||
                !!sourceState.purchasedThemeIds?.[theme.id] ||
                !!basePurchasedThemeIds[theme.id] ||
                (needsThemeOwnershipMigration && legacyDiscovered);
            return [theme.id, discovered];
        }),
    );
    const unlockedQueueSlotCount = getFlowerhouseUnlockedQueueSlotCountFromLevel(progressState?.unlockedLevelCount);
    const normalizedQueue = normalizeFlowerhouseThemeUnlockQueue(
        sourceState.themeUnlockQueue,
        discoveredThemeIds,
        basePurchasedThemeIds,
        Object.fromEntries(
            FLOWERHOUSE_THEME_CARD_DEFINITIONS.map((card) => {
                const defaultCard = getDefaultThemeCardForTheme(card.themeId);
                const discovered =
                    !!sourceState.discoveredThemeCardIds?.[card.id] ||
                    !!sourceState.purchasedThemeCardIds?.[card.id] ||
                    (!!defaultCard && defaultCard.id === card.id && !!discoveredThemeIds[card.themeId]);
                return [card.id, discovered];
            }),
        ),
        Object.fromEntries(
            FLOWERHOUSE_THEME_CARD_DEFINITIONS.map((card) => {
                const defaultCard = getDefaultThemeCardForTheme(card.themeId);
                const purchased =
                    !!sourceState.purchasedThemeCardIds?.[card.id] ||
                    (!!defaultCard && defaultCard.id === card.id && !!basePurchasedThemeIds[card.themeId]);
                return [card.id, purchased];
            }),
        ),
        unlockedQueueSlotCount,
    );
    const unlockedAtmosphereEffectIds = Object.fromEntries(
        ATMOSPHERE_EFFECT_CATALOG.map((effect) => [
            effect.id,
            !!sourceState.slotPlacements &&
            Object.values(slotPlacements).some((placements) => {
                return Object.values(placements ?? {}).some((placement) => placement === effect.id);
            })
                ? true
                : false,
        ]),
    );
    const discoveredThemeCardIds = Object.fromEntries(
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.map((card) => {
            const defaultCard = getDefaultThemeCardForTheme(card.themeId);
            const discovered =
                !!sourceState.discoveredThemeCardIds?.[card.id] ||
                !!sourceState.purchasedThemeCardIds?.[card.id] ||
                !!normalizedQueue.purchasedThemeCardIds[card.id] ||
                (!!defaultCard && defaultCard.id === card.id && !!discoveredThemeIds[card.themeId]);
            return [card.id, discovered];
        }),
    );
    const selectedThemeCardId =
        typeof sourceState.selectedThemeCardId === 'string' &&
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.some((card) => card.id === sourceState.selectedThemeCardId)
            ? sourceState.selectedThemeCardId
            : null;
    const normalizedCurrentLightingThemeCardIds = Object.fromEntries(
        FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => {
            const rawCardId = currentLightingThemeCardIds[theme.id] ?? '';
            const currentCard = getFlowerhouseThemeCardById(rawCardId);
            if (currentCard && currentCard.themeId === theme.id && !!normalizedQueue.purchasedThemeCardIds[currentCard.id]) {
                return [theme.id, currentCard.id];
            }
            const selectedCard = getFlowerhouseThemeCardById(selectedThemeCardId);
            if (selectedCard && selectedCard.themeId === theme.id && !!normalizedQueue.purchasedThemeCardIds[selectedCard.id]) {
                return [theme.id, selectedCard.id];
            }
            const firstPurchasedCard =
                FLOWERHOUSE_THEME_CARD_DEFINITIONS.find(
                    (card) => card.themeId === theme.id && !!normalizedQueue.purchasedThemeCardIds[card.id],
                ) ?? null;
            return [theme.id, firstPurchasedCard?.id ?? ''];
        }),
    );
    const claimedCompleteStaminaThemeCardIds = Object.fromEntries(
        Object.entries(sourceState.claimedCompleteStaminaThemeCardIds ?? {}).filter(([cardId, claimed]) => {
            return !!claimed && FLOWERHOUSE_THEME_CARD_DEFINITIONS.some((card) => card.id === cardId);
        }),
    );
    return {
        selectedIndex: Math.max(0, Number(sourceState.selectedIndex) || 0),
        progressVersion: FLOWERHOUSE_PROGRESS_VERSION,
        progress,
        themeProgress,
        themeCardProgress,
        slotPlacements: Object.fromEntries(
            Object.entries(slotPlacements).map(([themeId, placements]) => [
                themeId,
                Object.fromEntries(
                    Object.entries(placements ?? {}).map(([slotId, placement]) => [
                        slotId,
                        typeof placement === 'string' && unlockedAtmosphereEffectIds[placement] ? placement : null,
                    ]),
                ),
            ]),
        ),
        currentLightingThemeCardIds: normalizedCurrentLightingThemeCardIds,
        discoveredThemeIds,
        purchasedThemeIds: normalizedQueue.purchasedThemeIds,
        discoveredThemeCardIds,
        purchasedThemeCardIds: normalizedQueue.purchasedThemeCardIds,
        themeUnlockQueue: normalizedQueue.queue,
        lastDrawnThemeId:
            typeof sourceState.lastDrawnThemeId === 'string' &&
            FLOWERHOUSE_THEME_DEFINITIONS.some((theme) => theme.id === sourceState.lastDrawnThemeId)
                ? sourceState.lastDrawnThemeId
                : null,
        lastDrawnThemeCardId:
            typeof sourceState.lastDrawnThemeCardId === 'string' &&
            FLOWERHOUSE_THEME_CARD_DEFINITIONS.some((card) => card.id === sourceState.lastDrawnThemeCardId)
                ? sourceState.lastDrawnThemeCardId
                : null,
        selectedThemeCardId,
        themeFragments: Math.max(0, Math.floor(Number(sourceState.themeFragments) || 0)),
        claimedCompleteStaminaThemeCardIds,
    };
}

function normalizeFlowerhouseThemeUnlockQueue(
    queue: FlowerhouseThemeUnlockQueueEntryState[] | undefined,
    discoveredThemeIds: Record<string, boolean>,
    purchasedThemeIds: Record<string, boolean>,
    discoveredThemeCardIds: Record<string, boolean>,
    purchasedThemeCardIds: Record<string, boolean>,
    unlockedQueueSlotCount: number,
    now = Date.now(),
): {
    queue: FlowerhouseThemeUnlockQueueEntryState[];
    purchasedThemeIds: Record<string, boolean>;
    purchasedThemeCardIds: Record<string, boolean>;
} {
    const nextPurchasedThemeIds = { ...purchasedThemeIds };
    const nextPurchasedThemeCardIds = { ...purchasedThemeCardIds };
    const maxQueueSize = Math.max(1, Math.min(FLOWERHOUSE_MAX_UNLOCK_QUEUE_SIZE, Math.floor(unlockedQueueSlotCount || 1)));
    let sanitizedQueue = (Array.isArray(queue) ? queue : [])
        .map((entry) => ({
            themeId: entry?.themeId ?? '',
            themeCardId: entry?.themeCardId || getDefaultThemeCardForTheme(entry?.themeId ?? '')?.id || '',
            queuedAt: Math.max(0, Number(entry?.queuedAt) || 0),
            unlockStartedAt: Math.max(0, Number(entry?.unlockStartedAt) || 0),
            unlockReadyAt: Math.max(0, Number(entry?.unlockReadyAt) || 0),
        }))
        .filter((entry, index, source) => {
            if (
                !entry.themeId ||
                !entry.themeCardId ||
                source.findIndex((candidate) => candidate.themeCardId === entry.themeCardId) !== index
            ) {
                return false;
            }
            return !!discoveredThemeIds[entry.themeId] && !!discoveredThemeCardIds[entry.themeCardId] && !nextPurchasedThemeCardIds[entry.themeCardId];
        })
        .slice(0, maxQueueSize);

    while (sanitizedQueue.length > 0) {
        const [head, ...tail] = sanitizedQueue;
        const theme = getFlowerhouseThemeById(head.themeId);
        const card = getFlowerhouseThemeCardById(head.themeCardId);
        if (!theme || !card || !discoveredThemeIds[head.themeId] || !discoveredThemeCardIds[head.themeCardId] || nextPurchasedThemeCardIds[head.themeCardId]) {
            sanitizedQueue = tail;
            continue;
        }
        const durationMs = Math.max(0, card.queueUnlockMs ?? theme.queueUnlockMs);
        if (durationMs <= 0) {
            nextPurchasedThemeIds[head.themeId] = true;
            nextPurchasedThemeCardIds[head.themeCardId] = true;
            sanitizedQueue = tail;
            continue;
        }

        const unlockStartedAt = head.unlockStartedAt > 0 ? head.unlockStartedAt : Math.max(now, head.queuedAt || now);
        const unlockReadyAt = head.unlockReadyAt > 0 ? head.unlockReadyAt : unlockStartedAt + durationMs;
        if (unlockReadyAt <= now) {
            nextPurchasedThemeIds[head.themeId] = true;
            nextPurchasedThemeCardIds[head.themeCardId] = true;
            sanitizedQueue = tail;
            continue;
        }

        return {
            purchasedThemeIds: nextPurchasedThemeIds,
            purchasedThemeCardIds: nextPurchasedThemeCardIds,
            queue: [
                {
                    themeId: head.themeId,
                    themeCardId: head.themeCardId,
                    queuedAt: head.queuedAt || unlockStartedAt,
                    unlockStartedAt,
                    unlockReadyAt,
                },
                ...tail.map((entry) => ({
                    themeId: entry.themeId,
                    themeCardId: entry.themeCardId,
                    queuedAt: entry.queuedAt,
                    unlockStartedAt: 0,
                    unlockReadyAt: 0,
                })),
            ],
        };
    }

    return {
        queue: [],
        purchasedThemeIds: nextPurchasedThemeIds,
        purchasedThemeCardIds: nextPurchasedThemeCardIds,
    };
}

function normalizeCollectionState(state: CollectionState | undefined): CollectionState {
    const defaults = createCollectionState();
    if (!state) {
        return defaults;
    }

    return {
        ownedFlowers: { ...state.ownedFlowers },
        flowerExp: { ...state.flowerExp },
        fertilizerStock: { ...state.fertilizerStock },
        unlockedAtmosphereEffectIds: Object.fromEntries(
            ATMOSPHERE_EFFECT_CATALOG.map((effect) => [effect.id, !!state.unlockedAtmosphereEffectIds?.[effect.id]]),
        ),
        codexMilestoneClaims: { ...state.codexMilestoneClaims },
        claimedChests: { ...state.claimedChests },
        challengeProgress: Object.fromEntries(
            Object.keys(defaults.challengeProgress).map((groupId) => [
                groupId,
                normalizeChallengeGroupProgress(state.challengeProgress?.[groupId]),
            ]),
        ),
        seedPouches: Object.fromEntries(
            Object.entries(state.seedPouches ?? {}).map(([key, value]) => [
                key,
                {
                    activatedAt: Math.max(0, Number(value?.activatedAt) || 0),
                    unlockAt: Math.max(0, Number(value?.unlockAt) || 0),
                },
            ]),
        ),
    };
}

function normalizeChallengeGroupProgress(state: ChallengeGroupProgressState | undefined): ChallengeGroupProgressState {
    return {
        stars: Math.max(0, Number(state?.stars) || 0),
        claimedChestIds: { ...(state?.claimedChestIds ?? {}) },
        levelResults: { ...(state?.levelResults ?? {}) },
    };
}

function addDailyTaskProgressToState(taskState: DailyTaskState, taskId: DailyTaskId, amount: number): DailyTaskState {
    return {
        ...taskState,
        progress: {
            ...taskState.progress,
            [taskId]: Math.max(0, taskState.progress[taskId] + amount),
        },
    };
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function getCompletedMainLevelCount(progress: ProgressionState): number {
    const normalized = normalizeProgressionState(progress);
    return Math.max(0, normalized.unlockedLevelCount - 1);
}

function getChapterById(chapterId: string): ChapterDefinition | null {
    return CHAPTER_DEFINITIONS.find((chapter) => chapter.id === chapterId) ?? null;
}

function getFlowerSeriesDefinition(seriesId: string): FlowerSeriesDefinition | null {
    return FLOWER_SERIES_DEFINITIONS.find((entry) => entry.id === seriesId) ?? null;
}

function getFlowerVariantDefinition(variantId: string): FlowerVariantDefinition | null {
    return FLOWER_VARIANT_DEFINITIONS.find((entry) => entry.id === variantId) ?? null;
}

function getFlowerCatalogEntry(flowerId: string): FlowerCatalogEntry | null {
    return FLOWER_CATALOG.find((entry) => entry.id === flowerId) ?? null;
}

export function resolveFlowerArtAssetId(themeId: string | null | undefined, flowerId: string): string | null {
    const flower = getFlowerCatalogEntry(flowerId);
    if (!flower) {
        return null;
    }

    const theme =
        (themeId ? FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === themeId) : null) ??
        FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.seriesId === flower.defaultSeriesId) ??
        null;
    if (!theme) {
        return null;
    }

    const variantId = resolveFlowerVariantId(theme, flowerId);
    return getFlowerVariantDefinition(variantId)?.artAssetId ?? null;
}

function getFlowerUnlockSourceDefinition(sourceId: string): FlowerUnlockSourceDefinition | null {
    const challengeChest = getChallengeChestDefinition(sourceId);
    if (challengeChest?.drop.itemType === 'flower_seed') {
        return {
            id: challengeChest.id,
            name: challengeChest.name,
            sourceType: 'challenge_seed',
            lockedStatusLabel: '\u8bd5\u70bc\u793c\u76d2',
        };
    }
    return FLOWER_UNLOCK_SOURCE_DEFINITIONS.find((entry) => entry.id === sourceId) ?? null;
}

function getPrimaryFlowerUnlockSource(flower: FlowerCatalogEntry): FlowerUnlockSourceDefinition | null {
    for (const sourceId of flower.unlockSourceIds) {
        const source = getFlowerUnlockSourceDefinition(sourceId);
        if (source) {
            return source;
        }
    }
    return null;
}

function getThemeSeriesDefinition(theme: FlowerhouseThemeDefinition): FlowerSeriesDefinition | null {
    return getFlowerSeriesDefinition(theme.seriesId);
}

function getPlacementSpeciesId(placement: FlowerSlotPlacementState | string | null | undefined): string | null {
    if (!placement) {
        return null;
    }
    if (typeof placement === 'string') {
        return placement || null;
    }
    return placement.speciesId || null;
}

function resolveAtmosphereEffectIdForSlot(
    slot: FlowerhouseSlotDefinition | null,
    placement: FlowerSlotPlacementState | string | null | undefined,
): string | null {
    if (!slot) {
        return null;
    }
    const effectId = getPlacementSpeciesId(placement);
    if (!effectId) {
        return null;
    }
    if (slot.effectIds.includes(effectId) && getAtmosphereEffectDefinition(effectId)) {
        return effectId;
    }
    return slot.effectIds.find((candidate) => !!getAtmosphereEffectDefinition(candidate)) ?? null;
}

function getUnlockedAtmosphereEffectIdsForSlot(
    progress: ProgressionState,
    slot: FlowerhouseSlotDefinition | null,
): string[] {
    if (!slot) {
        return [];
    }
    return slot.effectIds.filter((effectId) => {
        return !!progress.collectionState.unlockedAtmosphereEffectIds[effectId] && !!getAtmosphereEffectDefinition(effectId);
    });
}

function resolveOwnedAtmosphereEffectIdForSlot(
    progress: ProgressionState,
    slot: FlowerhouseSlotDefinition | null,
    placement: FlowerSlotPlacementState | string | null | undefined,
): string | null {
    const effectId = resolveAtmosphereEffectIdForSlot(slot, placement);
    if (!effectId || !slot) {
        return null;
    }
    if (progress.collectionState.unlockedAtmosphereEffectIds[effectId]) {
        return effectId;
    }
    return null;
}

function describeFlowerhouseSlotRuntimeState(
    unlocked: boolean,
    placedEffect: AtmosphereEffectDefinition | null,
    unlockedEffectCount: number,
): Pick<FlowerhouseSlotSummary, 'statusKey' | 'statusLabel'> {
    if (!unlocked) {
        return {
            statusKey: 'locked',
            statusLabel: '\u672a\u89e3\u9501',
        };
    }
    if (placedEffect) {
        return {
            statusKey: 'equipped',
            statusLabel: placedEffect.name,
        };
    }
    if (unlockedEffectCount > 0) {
        return {
            statusKey: 'available',
            statusLabel: '\u53ef\u8bbe\u7f6e',
        };
    }
    return {
        statusKey: 'trial_locked',
        statusLabel: '\u5f85\u8bd5\u70bc',
    };
}

function getFlowerhouseThemeSlotById(
    slotId: string,
): { theme: FlowerhouseThemeDefinition; slot: FlowerhouseSlotDefinition } | null {
    for (const theme of FLOWERHOUSE_THEME_DEFINITIONS) {
        const slot = theme.slots.find((entry) => entry.slotId === slotId) ?? null;
        if (slot) {
            return { theme, slot };
        }
    }
    return null;
}

function getPlacementVariantId(placement: FlowerSlotPlacementState | string | null | undefined): string | null {
    if (!placement || typeof placement === 'string') {
        return null;
    }
    return placement.variantId || null;
}

function resolveFlowerVariantId(
    theme: FlowerhouseThemeDefinition,
    speciesId: string,
    slotType?: FlowerhouseSlotDefinition['slotType'],
): string {
    const directMatch = FLOWER_VARIANT_DEFINITIONS.find(
        (variant) =>
            variant.speciesId === speciesId &&
            variant.seriesId === theme.seriesId &&
            (!variant.themeId || variant.themeId === theme.id) &&
            (!slotType || variant.allowedSlotTypes.includes(slotType)),
    );
    if (directMatch) {
        return directMatch.id;
    }

    const themeSeries = getThemeSeriesDefinition(theme);
    const seriesVariantId =
        themeSeries?.universalFlowerVariantIds.find((variantId) => {
            const variant = getFlowerVariantDefinition(variantId);
            return (
                variant?.speciesId === speciesId &&
                (!slotType || variant.allowedSlotTypes.includes(slotType))
            );
        }) ?? null;
    if (seriesVariantId) {
        return seriesVariantId;
    }

    const fallback =
        FLOWER_VARIANT_DEFINITIONS.find(
            (variant) => variant.speciesId === speciesId && (!slotType || variant.allowedSlotTypes.includes(slotType)),
        ) ?? null;
    return fallback?.id ?? `${theme.id}-${speciesId}`;
}

function isFlowerAllowedForSlot(
    theme: FlowerhouseThemeDefinition,
    slot: FlowerhouseSlotDefinition,
    flower: FlowerCatalogEntry,
): boolean {
    if (flower.isSpecial && flower.specialUsage === 'codex_only') {
        return false;
    }
    if (slot.allowedSeriesIds?.length && flower.defaultSeriesId && !slot.allowedSeriesIds.includes(flower.defaultSeriesId)) {
        return false;
    }
    if (slot.allowedVariantIds?.length) {
        const variantId = resolveFlowerVariantId(theme, flower.id, slot.slotType);
        if (!slot.allowedVariantIds.includes(variantId)) {
            return false;
        }
    }
    if (theme.slotPolicy === 'series_only') {
        return flower.defaultSeriesId === theme.seriesId;
    }
    if (flower.defaultSeriesId === theme.seriesId) {
        return true;
    }
    if (!slot.recommendedTags.length) {
        return true;
    }
    return flower.themeTags.some((tag) => slot.recommendedTags.includes(tag) || theme.recommendedFlowerTags.includes(tag));
}

function getFertilizerCatalogEntry(fertilizerId: string): FertilizerCatalogEntry | null {
    return FERTILIZER_CATALOG.find((entry) => entry.id === fertilizerId) ?? null;
}

function getPreferredFertilizer(progress: ProgressionState): FertilizerCatalogEntry | null {
    return [...FERTILIZER_CATALOG]
        .sort((a, b) => b.exp - a.exp)
        .find((entry) => (progress.collectionState.fertilizerStock[entry.id] ?? 0) > 0) ?? null;
}

function getChallengeChestDefinition(chestId: string): ChallengeChestDefinition | null {
    return CHALLENGE_CHEST_DEFINITIONS.find((entry) => entry.id === chestId) ?? null;
}

function getChallengeChestDefinitionsForFlower(flowerId: string): ChallengeChestDefinition[] {
    return CHALLENGE_CHEST_DEFINITIONS.filter(
        (entry) => entry.drop.itemType === 'flower_seed' && entry.drop.itemId === flowerId,
    );
}

function getChallengeGroupIdForChest(chestId: string): string | null {
    for (const group of CHALLENGE_GROUPS) {
        if (group.starChests.some((chest) => chest.chestId === chestId)) {
            return group.id;
        }
    }
    return null;
}

function getChallengeStarChest(group: ChallengeGroupDefinition | null, chestId: string) {
    return group?.starChests.find((chest) => chest.chestId === chestId) ?? null;
}

function getSeedPouchDurationMs(chestId: string): number {
    const chest = getChallengeChestDefinition(chestId);
    return chest?.rarity === 'rare' ? SEED_POUCH_UNLOCK_MS_RARE : SEED_POUCH_UNLOCK_MS_COMMON;
}

function buildChallengeRewardSummary(drop: ChallengeChestDropDefinition): ChallengeChestRewardSummary {
    if (drop.itemType === 'flower_seed') {
        return {
            ...drop,
            label: `${getFlowerCatalogEntry(drop.itemId)?.name ?? drop.itemId} x${drop.count}`,
        };
    }
    if (drop.itemType === 'fertilizer') {
        return {
            ...drop,
            label: `${getFertilizerCatalogEntry(drop.itemId)?.name ?? drop.itemId} x${drop.count}`,
        };
    }
    if (drop.itemType === 'atmosphere_effect') {
        return {
            ...drop,
            effectIds: [...(drop.effectIds ?? [])],
            label: '\u8bd5\u70bc\u5956\u52b1',
        };
    }
    return {
        ...drop,
        label: `\u91d1\u5e01 x${drop.count}`,
    };
}

function buildChallengeChestSummary(
    progress: ProgressionState,
    group: ChallengeGroupDefinition | null,
    chestId: string,
): ChallengeChestSummary | null {
    const normalized = normalizeProgressionState(progress);
    const chest = getChallengeChestDefinition(chestId);
    const starChest = getChallengeStarChest(group, chestId);
    if (!group || !chest || !starChest) {
        return null;
    }

    const currentStars = getChallengeStars(normalized, group);
    const pouchRecord = normalized.collectionState.seedPouches[chestId];
    const now = Date.now();
    let status: ChallengeChestSummary['status'] = 'locked';
    if (normalized.collectionState.claimedChests[chestId]) {
        status = 'claimed';
    } else if (chest.type === 'seed' && pouchRecord?.unlockAt && now < pouchRecord.unlockAt) {
        status = 'countdown';
    } else if (chest.type === 'seed' && pouchRecord?.unlockAt && now >= pouchRecord.unlockAt) {
        status = 'ready';
    } else if (currentStars >= starChest.stars) {
        status = 'claimable';
    }

    return {
        chestId,
        title: chest.name,
        status,
        starsRequired: starChest.stars,
        currentStars,
        remainingStars: Math.max(0, starChest.stars - currentStars),
        progress: clamp(currentStars / Math.max(1, starChest.stars), 0, 1),
        rewardLabel: buildChallengeRewardSummary(chest.drop).label,
        rewardSummary: buildChallengeRewardSummary(chest.drop),
        groupId: group.id,
    };
}

function buildSeedPouchSummary(progress: ProgressionState, groupId: string, chestId: string): SeedPouchSummary | null {
    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(groupId);
    const chestSummary = buildChallengeChestSummary(normalized, group, chestId);
    const chest = getChallengeChestDefinition(chestId);
    if (!group || !chestSummary || !chest || chest.type !== 'seed') {
        return null;
    }

    const pouchRecord = normalized.collectionState.seedPouches[chestId] ?? { activatedAt: 0, unlockAt: 0 };
    const now = Date.now();
    let status: SeedPouchSummary['status'] = 'locked';
    if (chestSummary.status === 'claimed') {
        status = 'claimed';
    } else if (pouchRecord.unlockAt && now < pouchRecord.unlockAt) {
        status = 'countdown';
    } else if (pouchRecord.unlockAt && now >= pouchRecord.unlockAt) {
        status = 'ready';
    } else if (chestSummary.status === 'claimable') {
        status = 'activatable';
    }

    const rewardFlower = getFlowerCatalogEntry(chest.drop.itemId);
    return {
        chestId,
        title: chest.name,
        status,
        currentStars: chestSummary.currentStars,
        targetStars: chestSummary.starsRequired,
        remainingStars: chestSummary.remainingStars,
        remainingMs: pouchRecord.unlockAt ? Math.max(0, pouchRecord.unlockAt - now) : 0,
        rewardLabel: chestSummary.rewardLabel,
        flowerNames: rewardFlower ? [rewardFlower.name] : [],
        groupId: group.id,
    };
}

function getFlowerRarityWeight(rarity: FlowerCatalogEntry['rarity']): number {
    if (rarity === 'special') {
        return 3;
    }
    return rarity === 'rare' ? 2 : 1;
}

function buildCodexMilestones(
    progress: ProgressionState,
    category?: CodexMilestoneRewardSummary['category'],
): CodexMilestoneRewardSummary[] {
    const normalized = normalizeProgressionState(progress);
    const ownedFlowerCount = 0;
    const totalLitNodeCount = FLOWERHOUSE_THEME_CARD_DEFINITIONS.reduce((count, card) => {
        if (!isFlowerhouseThemeCardPurchased(normalized, card)) {
            return count;
        }
        return count + getFlowerhouseThemeCardBatchProgress(card, normalized.flowerhouseState);
    }, 0);
    return CODEX_MILESTONES.filter((milestone) => !category || milestone.category === category).map((milestone) => {
        const current = milestone.category === 'flower' ? ownedFlowerCount : totalLitNodeCount;
        const claimed = !!normalized.collectionState.codexMilestoneClaims[milestone.milestoneId];
        const rewardLabel =
            milestone.rewardType === 'coins'
                ? `\u91d1\u5e01 +${milestone.rewardValue}`
                : `\u9633\u5149 +${milestone.rewardValue}`;
        return {
            ...milestone,
            current,
            rewardLabel,
            claimable: !claimed && current >= milestone.target,
            claimed,
        };
    });
}

function getFlowerGrowthStage(exp: number): 1 | 2 | 3 {
    if (exp >= FLOWER_STAGE_THRESHOLDS[2]) {
        return 3;
    }
    if (exp >= FLOWER_STAGE_THRESHOLDS[1]) {
        return 2;
    }
    return 1;
}

function getSelectedFlowerhouseTheme(progress: ProgressionState): FlowerhouseThemeDefinition {
    const selectedIndex = Math.max(
        0,
        Math.min(FLOWERHOUSE_THEME_DEFINITIONS.length - 1, Math.floor(progress.flowerhouseState.selectedIndex || 0)),
    );
    return FLOWERHOUSE_THEME_DEFINITIONS[selectedIndex] ?? FLOWERHOUSE_THEME_DEFINITIONS[0];
}

function getGardenDisplayFlowerhouseTheme(
    progress: ProgressionState,
    preferredTheme: FlowerhouseThemeDefinition = getSelectedFlowerhouseTheme(progress),
): FlowerhouseThemeDefinition {
    if (getCurrentLightingFlowerhouseThemeCard(progress, preferredTheme)) {
        return preferredTheme;
    }

    return (
        FLOWERHOUSE_THEME_DEFINITIONS.find((theme) => {
            const currentLightingCardId = progress.flowerhouseState.currentLightingThemeCardIds?.[theme.id] ?? '';
            const currentLightingCard = getFlowerhouseThemeCardById(currentLightingCardId);
            return !!currentLightingCard && currentLightingCard.themeId === theme.id && isFlowerhouseThemeCardPurchased(progress, currentLightingCard);
        }) ??
        FLOWERHOUSE_THEME_DEFINITIONS.find((theme) => !!getCurrentLightingFlowerhouseThemeCard(progress, theme)) ??
        preferredTheme
    );
}

function getCurrentLightingFlowerhouseThemeCard(
    progress: ProgressionState,
    theme: FlowerhouseThemeDefinition = getSelectedFlowerhouseTheme(progress),
): FlowerhouseThemeCardDefinition | null {
    const currentLightingCardId = progress.flowerhouseState.currentLightingThemeCardIds?.[theme.id] ?? '';
    const currentLightingCard = getFlowerhouseThemeCardById(currentLightingCardId);
    if (currentLightingCard && currentLightingCard.themeId === theme.id && isFlowerhouseThemeCardPurchased(progress, currentLightingCard)) {
        return currentLightingCard;
    }

    return (
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.find(
            (card) => card.themeId === theme.id && isFlowerhouseThemeCardPurchased(progress, card),
        ) ?? null
    );
}

function getSelectedFlowerhouseThemeCard(
    progress: ProgressionState,
    theme: FlowerhouseThemeDefinition = getSelectedFlowerhouseTheme(progress),
): FlowerhouseThemeCardDefinition | null {
    const selectedCard = getFlowerhouseThemeCardById(progress.flowerhouseState.selectedThemeCardId);
    if (selectedCard && selectedCard.themeId === theme.id) {
        return selectedCard;
    }

    const queuedCard =
        progress.flowerhouseState.themeUnlockQueue
            .map((entry) => getFlowerhouseThemeCardById(entry.themeCardId))
            .find((entry): entry is FlowerhouseThemeCardDefinition => !!entry && entry.themeId === theme.id) ?? null;
    if (queuedCard) {
        return queuedCard;
    }

    return (
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.find(
            (card) => card.themeId === theme.id && isFlowerhouseThemeCardPurchased(progress, card),
        ) ??
        getDefaultThemeCardForTheme(theme.id) ??
        null
    );
}

function isFlowerhouseThemeDiscovered(progress: ProgressionState, theme: FlowerhouseThemeDefinition): boolean {
    return (
        !!progress.flowerhouseState.discoveredThemeIds[theme.id] ||
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.some(
            (card) => card.themeId === theme.id && !!progress.flowerhouseState.discoveredThemeCardIds?.[card.id],
        )
    );
}

function isFlowerhouseThemeDrawable(progress: ProgressionState, theme: FlowerhouseThemeDefinition): boolean {
    return FLOWERHOUSE_THEME_CARD_DEFINITIONS.some((card) => {
        return card.themeId === theme.id && isFlowerhouseThemeCardDrawable(progress, card);
    });
}

function isFlowerhouseThemePurchased(progress: ProgressionState, theme: FlowerhouseThemeDefinition): boolean {
    return (
        !!progress.flowerhouseState.purchasedThemeIds[theme.id] ||
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.some(
            (card) => card.themeId === theme.id && !!progress.flowerhouseState.purchasedThemeCardIds?.[card.id],
        )
    );
}

function isFlowerhouseThemeUnlocked(progress: ProgressionState, theme: FlowerhouseThemeDefinition): boolean {
    return isFlowerhouseThemeDiscovered(progress, theme) && isFlowerhouseThemePurchased(progress, theme);
}

function getFlowerhouseThemeUnlockQueueEntry(
    progress: ProgressionState,
    themeId: string,
): { entry: FlowerhouseThemeUnlockQueueEntryState; position: number } | null {
    const index = progress.flowerhouseState.themeUnlockQueue.findIndex((entry) => entry.themeId === themeId);
    if (index < 0) {
        return null;
    }
    const entry = progress.flowerhouseState.themeUnlockQueue[index] ?? null;
    return entry ? { entry, position: index + 1 } : null;
}

function isFlowerhouseThemeCardDiscovered(progress: ProgressionState, card: FlowerhouseThemeCardDefinition): boolean {
    return !!progress.flowerhouseState.discoveredThemeCardIds?.[card.id];
}

function isFlowerhouseThemeCardPurchased(progress: ProgressionState, card: FlowerhouseThemeCardDefinition): boolean {
    return !!progress.flowerhouseState.purchasedThemeCardIds?.[card.id];
}

function isFlowerhouseThemeCardDrawable(progress: ProgressionState, card: FlowerhouseThemeCardDefinition): boolean {
    return Math.max(1, Number(progress.unlockedLevelCount) || 1) >= card.unlockPlayerLevel && !isFlowerhouseThemeCardDiscovered(progress, card);
}

function isFlowerhouseThemeCardInDrawRange(progress: ProgressionState, card: FlowerhouseThemeCardDefinition): boolean {
    return Math.max(1, Number(progress.unlockedLevelCount) || 1) >= card.unlockPlayerLevel;
}

function getFlowerhouseThemeCardUnlockQueueEntry(
    progress: ProgressionState,
    cardId: string,
): { entry: FlowerhouseThemeUnlockQueueEntryState; position: number } | null {
    const index = progress.flowerhouseState.themeUnlockQueue.findIndex((entry) => {
        const entryCardId = entry.themeCardId || getDefaultThemeCardForTheme(entry.themeId)?.id || '';
        return entryCardId === cardId;
    });
    if (index < 0) {
        return null;
    }
    const entry = progress.flowerhouseState.themeUnlockQueue[index] ?? null;
    return entry ? { entry, position: index + 1 } : null;
}

function getFlowerhouseThemeCardUnlockState(
    progress: ProgressionState,
    card: FlowerhouseThemeCardDefinition,
): {
    stateKey: 'locked' | 'drawable' | 'drawn' | 'unlocking' | 'queued' | 'unlocked';
    queuePosition: number | null;
    queueRemainingMs: number;
} {
    if (isFlowerhouseThemeCardPurchased(progress, card)) {
        return {
            stateKey: 'unlocked',
            queuePosition: null,
            queueRemainingMs: 0,
        };
    }
    const queueEntry = getFlowerhouseThemeCardUnlockQueueEntry(progress, card.id);
    if (queueEntry) {
        return {
            stateKey: queueEntry.position === 1 ? 'unlocking' : 'queued',
            queuePosition: queueEntry.position,
            queueRemainingMs:
                queueEntry.position === 1 && queueEntry.entry.unlockReadyAt > 0
                    ? Math.max(0, queueEntry.entry.unlockReadyAt - Date.now())
                    : 0,
        };
    }
    if (isFlowerhouseThemeCardDiscovered(progress, card)) {
        return {
            stateKey: 'drawn',
            queuePosition: null,
            queueRemainingMs: 0,
        };
    }
    if (isFlowerhouseThemeCardDrawable(progress, card)) {
        return {
            stateKey: 'drawable',
            queuePosition: null,
            queueRemainingMs: 0,
        };
    }
    return {
        stateKey: 'locked',
        queuePosition: null,
        queueRemainingMs: 0,
    };
}

function getFlowerhouseThemeUnlockState(
    progress: ProgressionState,
    theme: FlowerhouseThemeDefinition,
): {
    stateKey: 'locked' | 'drawable' | 'drawn' | 'unlocking' | 'queued' | 'unlocked';
    queuePosition: number | null;
    queueRemainingMs: number;
} {
    if (isFlowerhouseThemePurchased(progress, theme)) {
        return {
            stateKey: 'unlocked',
            queuePosition: null,
            queueRemainingMs: 0,
        };
    }
    const queueEntry = getFlowerhouseThemeUnlockQueueEntry(progress, theme.id);
    if (queueEntry) {
        return {
            stateKey: queueEntry.position === 1 ? 'unlocking' : 'queued',
            queuePosition: queueEntry.position,
            queueRemainingMs:
                queueEntry.position === 1 && queueEntry.entry.unlockReadyAt > 0
                    ? Math.max(0, queueEntry.entry.unlockReadyAt - Date.now())
                    : 0,
        };
    }
    if (isFlowerhouseThemeDiscovered(progress, theme)) {
        return {
            stateKey: 'drawn',
            queuePosition: null,
            queueRemainingMs: 0,
        };
    }
    if (isFlowerhouseThemeDrawable(progress, theme)) {
        return {
            stateKey: 'drawable',
            queuePosition: null,
            queueRemainingMs: 0,
        };
    }
    return {
        stateKey: 'locked',
        queuePosition: null,
        queueRemainingMs: 0,
    };
}

function getFlowerhouseDrawableThemePool(progress: ProgressionState): FlowerhouseThemeDefinition[] {
    return FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) => isFlowerhouseThemeDrawable(progress, theme));
}

function getFlowerhouseDrawableThemeCardPool(progress: ProgressionState): FlowerhouseThemeCardDefinition[] {
    return FLOWERHOUSE_THEME_CARD_DEFINITIONS.filter((card) => isFlowerhouseThemeCardDrawable(progress, card));
}

function isFlowerhouseThemeInDrawRange(progress: ProgressionState, theme: FlowerhouseThemeDefinition): boolean {
    return Math.max(1, Number(progress.unlockedLevelCount) || 1) >= theme.unlockPlayerLevel;
}

function getFlowerhouseDuplicateThemePool(progress: ProgressionState): FlowerhouseThemeDefinition[] {
    return FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) => {
        return isFlowerhouseThemeInDrawRange(progress, theme) && isFlowerhouseThemeDiscovered(progress, theme);
    });
}

function getFlowerhouseDuplicateThemeCardPool(progress: ProgressionState): FlowerhouseThemeCardDefinition[] {
    return FLOWERHOUSE_THEME_CARD_DEFINITIONS.filter((card) => {
        return isFlowerhouseThemeCardInDrawRange(progress, card) && isFlowerhouseThemeCardDiscovered(progress, card);
    });
}

function getFlowerhouseThemeDrawPool(progress: ProgressionState): FlowerhouseThemeDefinition[] {
    return getFlowerhouseDrawableThemePool(progress);
}

function getFlowerhouseThemeCardDrawPool(progress: ProgressionState): FlowerhouseThemeCardDefinition[] {
    return getFlowerhouseDrawableThemeCardPool(progress);
}

function getFlowerhouseThemeDrawResult(
    progress: ProgressionState,
    now = Date.now(),
): { card: FlowerhouseThemeCardDefinition; theme: FlowerhouseThemeDefinition; duplicate: boolean } | null {
    const pool = getFlowerhouseDrawableThemeCardPool(progress);
    if (pool.length <= 0) {
        return null;
    }
    const totalWeight = pool.reduce((sum, card) => sum + Math.max(1, card.drawWeight), 0);
    let roll = totalWeight <= 0 ? 0 : Math.max(0, Math.floor(now / 1000)) % totalWeight;
    const card =
        pool.find((entry) => {
            roll -= Math.max(1, entry.drawWeight);
            return roll < 0;
        }) ??
        pool[0] ??
        null;
    const theme = card ? getFlowerhouseThemeForCard(card) : null;
    return card && theme ? { card, theme, duplicate: false } : null;
}

function startFlowerhouseThemeQueueEntry(
    theme: FlowerhouseThemeDefinition,
    card: FlowerhouseThemeCardDefinition,
    queuedAt: number,
    now = Date.now(),
): FlowerhouseThemeUnlockQueueEntryState {
    const unlockStartedAt = Math.max(now, queuedAt);
    const durationMs = Math.max(0, card.queueUnlockMs ?? theme.queueUnlockMs);
    return {
        themeId: theme.id,
        themeCardId: card.id,
        queuedAt,
        unlockStartedAt,
        unlockReadyAt: unlockStartedAt + durationMs,
    };
}

function buildFlowerhouseQueuedThemeEntry(
    theme: FlowerhouseThemeDefinition,
    card: FlowerhouseThemeCardDefinition,
    queuedAt: number,
): FlowerhouseThemeUnlockQueueEntryState {
    return {
        themeId: theme.id,
        themeCardId: card.id,
        queuedAt,
        unlockStartedAt: 0,
        unlockReadyAt: 0,
    };
}

export function assignFlowerhouseThemeUnlockQueueSlot(
    progress: ProgressionState,
    cardId: string,
    slotIndex: number,
    now = Date.now(),
): FlowerhouseThemeQueueSlotAssignResult {
    const normalized = normalizeProgressionState(progress);
    const safeSlotIndex = Math.floor(slotIndex);
    if (safeSlotIndex < 0 || safeSlotIndex >= FLOWERHOUSE_MAX_UNLOCK_QUEUE_SIZE) {
        return {
            code: 'invalid_slot',
        };
    }

    const unlockedQueueSlotCount = getFlowerhouseUnlockedQueueSlotCount(normalized);
    if (safeSlotIndex >= unlockedQueueSlotCount) {
        return {
            code: 'slot_locked',
            unlockLevel: getFlowerhouseUnlockQueueSlotUnlockLevel(safeSlotIndex),
        };
    }

    const card = getFlowerhouseThemeCardById(cardId);
    const theme = card ? getFlowerhouseThemeForCard(card) : null;
    if (!card || !theme || !isFlowerhouseThemeCardDiscovered(normalized, card) || isFlowerhouseThemeCardPurchased(normalized, card)) {
        return {
            code: 'invalid_card',
        };
    }

    const currentQueue = normalized.flowerhouseState.themeUnlockQueue.slice(0, unlockedQueueSlotCount);
    const currentIndex = currentQueue.findIndex((entry) => {
        const entryCardId = entry.themeCardId || getDefaultThemeCardForTheme(entry.themeId)?.id || '';
        return entryCardId === card.id;
    });
    if (currentIndex === safeSlotIndex) {
        return {
            code: 'no_change',
        };
    }
    if (currentIndex === 0) {
        return {
            code: 'card_active',
        };
    }
    if (currentIndex > 0 && currentIndex < safeSlotIndex) {
        return {
            code: 'card_in_front',
        };
    }
    if (safeSlotIndex === 0 && currentQueue[0]) {
        return {
            code: 'slot_active_locked',
        };
    }
    if (safeSlotIndex > currentQueue.length) {
        return {
            code: 'previous_slot_empty',
            requiredSlotIndex: currentQueue.length,
        };
    }

    const nextQueue = [...currentQueue];
    let movedFromSlotIndex: number | null = currentIndex >= 0 ? currentIndex : null;
    if (currentIndex > 0) {
        nextQueue.splice(currentIndex, 1);
    }

    let replacedCardId: string | null = null;
    if (safeSlotIndex === 0) {
        nextQueue.unshift(startFlowerhouseThemeQueueEntry(theme, card, now, now));
    } else {
        const activeEntry = nextQueue[0] ?? null;
        if (!activeEntry) {
            return {
                code: 'previous_slot_empty',
                requiredSlotIndex: 0,
            };
        }
        const tail = nextQueue.slice(1);
        const tailSlotIndex = safeSlotIndex - 1;
        if (tailSlotIndex < tail.length) {
            replacedCardId = tail[tailSlotIndex]?.themeCardId ?? null;
            tail[tailSlotIndex] = buildFlowerhouseQueuedThemeEntry(theme, card, now);
        } else {
            tail.push(buildFlowerhouseQueuedThemeEntry(theme, card, now));
        }
        nextQueue.splice(0, nextQueue.length, activeEntry, ...tail);
    }

    return {
        code: 'success',
        assignedSlotIndex: safeSlotIndex,
        movedFromSlotIndex,
        replacedCardId,
        nextProgress: normalizeProgressionState({
            ...normalized,
            flowerhouseState: {
                ...normalized.flowerhouseState,
                themeUnlockQueue: nextQueue,
            },
        }),
    };
}

export function enqueueFlowerhouseThemeUnlock(
    progress: ProgressionState,
    themeIdOrCardId?: string,
    now = Date.now(),
): ProgressionState | null {
    const normalized = normalizeProgressionState(progress);
    const explicitCard = getFlowerhouseThemeCardById(themeIdOrCardId);
    const selectedCard = getFlowerhouseThemeCardById(normalized.flowerhouseState.selectedThemeCardId);
    const selectedTheme = getSelectedFlowerhouseTheme(normalized);
    const fallbackCard =
        FLOWERHOUSE_THEME_CARD_DEFINITIONS.find(
            (card) =>
                card.themeId === (themeIdOrCardId || selectedTheme.id) &&
                isFlowerhouseThemeCardDiscovered(normalized, card) &&
                !isFlowerhouseThemeCardPurchased(normalized, card),
        ) ?? null;
    const card = explicitCard ?? selectedCard ?? fallbackCard;
    const theme = card ? getFlowerhouseThemeForCard(card) : null;
    if (!card || !theme || !isFlowerhouseThemeCardDiscovered(normalized, card) || isFlowerhouseThemeCardPurchased(normalized, card)) {
        return null;
    }
    if (getFlowerhouseThemeCardUnlockQueueEntry(normalized, card.id) || isFlowerhouseUnlockQueueFull(normalized)) {
        return null;
    }
    const queuedAt = now;
    const nextQueue =
        normalized.flowerhouseState.themeUnlockQueue.length <= 0
            ? [...normalized.flowerhouseState.themeUnlockQueue, startFlowerhouseThemeQueueEntry(theme, card, queuedAt, now)]
            : [
                  ...normalized.flowerhouseState.themeUnlockQueue,
                  {
                      themeId: theme.id,
                      themeCardId: card.id,
                      queuedAt,
                      unlockStartedAt: 0,
                      unlockReadyAt: 0,
                  },
              ];
    return normalizeProgressionState({
        ...normalized,
        flowerhouseState: {
            ...normalized.flowerhouseState,
            themeUnlockQueue: nextQueue,
        },
    });
}

export function accelerateFlowerhouseThemeUnlock(
    progress: ProgressionState,
    accelerateMs = FLOWERHOUSE_THEME_UNLOCK_AD_ACCELERATE_MS,
    now = Date.now(),
): ProgressionState | null {
    const normalized = normalizeProgressionState(progress);
    const [activeEntry, ...queuedEntries] = normalized.flowerhouseState.themeUnlockQueue;
    if (!activeEntry || activeEntry.unlockReadyAt <= 0) {
        return null;
    }

    const nextReadyAt = Math.max(now, activeEntry.unlockReadyAt - Math.max(0, accelerateMs));
    return normalizeProgressionState({
        ...normalized,
        flowerhouseState: {
            ...normalized.flowerhouseState,
            themeUnlockQueue: [
                {
                    ...activeEntry,
                    unlockReadyAt: nextReadyAt,
                },
                ...queuedEntries,
            ],
        },
    });
}

export function drawFlowerhouseTheme(progress: ProgressionState, now = Date.now()): FlowerhouseThemeDrawResultSummary | null {
    const normalized = normalizeProgressionState(progress);
    const drawResult = getFlowerhouseThemeDrawResult(normalized, now);
    if (!drawResult || normalized.coins < FLOWERHOUSE_THEME_DRAW_COST) {
        return null;
    }
    const { card, theme, duplicate } = drawResult;
    const fragmentReward = duplicate ? FLOWERHOUSE_DUPLICATE_THEME_FRAGMENT_REWARD : 0;
    const next = normalizeProgressionState({
        ...normalized,
        coins: Math.max(0, normalized.coins - FLOWERHOUSE_THEME_DRAW_COST),
        flowerhouseState: {
            ...normalized.flowerhouseState,
            discoveredThemeIds: {
                ...normalized.flowerhouseState.discoveredThemeIds,
                [theme.id]: true,
            },
            discoveredThemeCardIds: {
                ...normalized.flowerhouseState.discoveredThemeCardIds,
                [card.id]: true,
            },
            themeFragments: Math.max(0, normalized.flowerhouseState.themeFragments + fragmentReward),
            lastDrawnThemeId: theme.id,
            lastDrawnThemeCardId: card.id,
        },
    });
    return {
        nextProgress: next,
        themeId: theme.id,
        themeName: theme.name,
        themeCardId: card.id,
        themeCardName: card.name,
        themeCardRarity: card.rarity,
        duplicate,
        fragmentReward,
    };
}

export function purchaseFlowerhouseTheme(progress: ProgressionState, themeId?: string): ProgressionState | null {
    const normalized = normalizeProgressionState(progress);
    const theme = themeId
        ? FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === themeId) ?? null
        : getSelectedFlowerhouseTheme(normalized);
    if (!theme || !isFlowerhouseThemeDiscovered(normalized, theme) || isFlowerhouseThemePurchased(normalized, theme)) {
        return null;
    }
    if (normalized.coins < theme.purchaseCoinCost) {
        return null;
    }
    const defaultCard = getDefaultThemeCardForTheme(theme.id);
    return normalizeProgressionState({
        ...normalized,
        coins: Math.max(0, normalized.coins - theme.purchaseCoinCost),
        flowerhouseState: {
            ...normalized.flowerhouseState,
            purchasedThemeIds: {
                ...normalized.flowerhouseState.purchasedThemeIds,
                [theme.id]: true,
            },
            discoveredThemeCardIds: defaultCard
                ? {
                      ...normalized.flowerhouseState.discoveredThemeCardIds,
                      [defaultCard.id]: true,
                  }
                : normalized.flowerhouseState.discoveredThemeCardIds,
            purchasedThemeCardIds: defaultCard
                ? {
                      ...normalized.flowerhouseState.purchasedThemeCardIds,
                      [defaultCard.id]: true,
                  }
                : normalized.flowerhouseState.purchasedThemeCardIds,
            currentLightingThemeCardIds: defaultCard
                ? {
                      ...normalized.flowerhouseState.currentLightingThemeCardIds,
                      [theme.id]: defaultCard.id,
                  }
                : normalized.flowerhouseState.currentLightingThemeCardIds,
            selectedThemeCardId: defaultCard?.id ?? normalized.flowerhouseState.selectedThemeCardId,
        },
    });
}

function getFlowerhouseThemeLegacyNodeProgress(theme: FlowerhouseThemeDefinition, storedProgress: unknown): number {
    const numericProgress = Number(storedProgress);
    const safeProgress = Number.isFinite(numericProgress) ? numericProgress : 0;
    return Math.max(theme.initialLitNodeCount, Math.min(theme.nodes.length, safeProgress));
}

function getFlowerhouseThemeBatchProgressRecord(
    theme: FlowerhouseThemeDefinition,
    state: FlowerhouseState,
): FlowerhouseThemeProgressState {
    return normalizeFlowerhouseThemePuzzleProgress(theme, state);
}

function getFlowerhouseThemeBatchProgress(theme: FlowerhouseThemeDefinition, state: FlowerhouseState): number {
    return getFlowerhouseThemeBatchProgressRecord(theme, state).unlockedBatchCount;
}

function getFlowerhouseThemeLastUnlockedBatchId(theme: FlowerhouseThemeDefinition, state: FlowerhouseState): string | null {
    return getFlowerhouseThemeBatchProgressRecord(theme, state).lastUnlockedBatchId;
}

function getFlowerhouseThemeCardBatchProgressRecord(
    card: FlowerhouseThemeCardDefinition,
    state: FlowerhouseState,
): FlowerhouseThemeProgressState {
    return normalizeFlowerhouseThemeCardPuzzleProgress(card, state);
}

function getFlowerhouseThemeCardBatchProgress(card: FlowerhouseThemeCardDefinition, state: FlowerhouseState): number {
    return getFlowerhouseThemeCardBatchProgressRecord(card, state).unlockedBatchCount;
}

function getFlowerhouseThemeBestBatchProgressRecord(
    theme: FlowerhouseThemeDefinition,
    progress: ProgressionState,
): FlowerhouseThemeProgressState {
    return FLOWERHOUSE_THEME_CARD_DEFINITIONS.filter((card) => card.themeId === theme.id && isFlowerhouseThemeCardPurchased(progress, card)).reduce(
        (best, card) => {
            const current = getFlowerhouseThemeCardBatchProgressRecord(card, progress.flowerhouseState);
            if (current.unlockedBatchCount > best.unlockedBatchCount) {
                return current;
            }
            return best;
        },
        getFlowerhouseThemeBatchProgressRecord(theme, progress.flowerhouseState),
    );
}

function getFlowerhouseThemeRevealedCellCount(theme: FlowerhouseThemeDefinition, unlockedBatchCount: number): number {
    return theme.puzzle.batches
        .slice(0, unlockedBatchCount)
        .reduce((count, batch) => count + batch.cellIds.length, 0);
}

function getLegacyFlowerhouseBatchThreshold(requiredLegacyNodeCount: number): number {
    const clampedLegacyNodeCount = clamp(
        Math.max(0, Math.floor(requiredLegacyNodeCount)),
        0,
        FLOWERHOUSE_LEGACY_NODE_TO_BATCH_COUNTS.length - 1,
    );
    return FLOWERHOUSE_LEGACY_NODE_TO_BATCH_COUNTS[clampedLegacyNodeCount] ?? 0;
}

function mapLegacyFlowerhouseProgressToBatchCount(
    theme: FlowerhouseThemeDefinition,
    storedProgress: unknown,
): number {
    const legacyProgress = getFlowerhouseThemeLegacyNodeProgress(theme, storedProgress);
    const batchCount = getLegacyFlowerhouseBatchThreshold(legacyProgress);
    return clamp(
        Math.max(theme.puzzle.initialUnlockedBatchCount, batchCount),
        theme.puzzle.initialUnlockedBatchCount,
        theme.puzzle.batches.length,
    );
}

function mapBatchProgressToLegacyFlowerhouseNodeCount(
    theme: FlowerhouseThemeDefinition,
    unlockedBatchCount: number,
): number {
    const clampedBatchCount = clamp(
        Math.max(theme.puzzle.initialUnlockedBatchCount, Math.floor(Number(unlockedBatchCount) || 0)),
        theme.puzzle.initialUnlockedBatchCount,
        theme.puzzle.batches.length,
    );
    let legacyNodeCount = 0;
    FLOWERHOUSE_LEGACY_NODE_TO_BATCH_COUNTS.forEach((threshold, index) => {
        if (clampedBatchCount >= threshold) {
            legacyNodeCount = index;
        }
    });
    return clamp(Math.max(theme.initialLitNodeCount, legacyNodeCount), 0, theme.nodes.length);
}

function normalizeFlowerhouseThemePuzzleProgress(
    theme: FlowerhouseThemeDefinition,
    state: FlowerhouseState,
    normalizedLegacyProgress?: Record<string, number>,
): FlowerhouseThemeProgressState {
    const stored = state.themeProgress?.[theme.id];
    const fallbackUnlockedBatchCount = mapLegacyFlowerhouseProgressToBatchCount(
        theme,
        normalizedLegacyProgress?.[theme.id] ?? state.progress?.[theme.id],
    );
    return normalizeFlowerhousePuzzleProgressRecord(theme, stored, fallbackUnlockedBatchCount, null);
}

function normalizeFlowerhouseThemeCardPuzzleProgress(
    card: FlowerhouseThemeCardDefinition,
    state: FlowerhouseState,
    normalizedThemeProgress?: Record<string, FlowerhouseThemeProgressState>,
): FlowerhouseThemeProgressState {
    const theme = getFlowerhouseThemeForCard(card);
    if (!theme) {
        return {
            unlockedBatchCount: 0,
            lastUnlockedBatchId: null,
        };
    }

    const defaultCard = getDefaultThemeCardForTheme(card.themeId);
    const fallbackProgress =
        defaultCard?.id === card.id
            ? (normalizedThemeProgress?.[theme.id] ?? normalizeFlowerhouseThemePuzzleProgress(theme, state))
            : {
                  unlockedBatchCount: theme.puzzle.initialUnlockedBatchCount,
                  lastUnlockedBatchId: null,
              };

    return normalizeFlowerhousePuzzleProgressRecord(
        theme,
        state.themeCardProgress?.[card.id],
        fallbackProgress.unlockedBatchCount,
        fallbackProgress.lastUnlockedBatchId,
    );
}

function normalizeFlowerhousePuzzleProgressRecord(
    theme: FlowerhouseThemeDefinition,
    stored: FlowerhouseThemeProgressState | undefined,
    fallbackUnlockedBatchCount: number,
    fallbackLastUnlockedBatchId: string | null,
): FlowerhouseThemeProgressState {
    const hasStoredRecord = !!stored && typeof stored === 'object';
    const storedBatchCount = Math.floor(Number(stored?.unlockedBatchCount) || 0);
    const unlockedBatchCount = clamp(
        Math.max(
            theme.puzzle.initialUnlockedBatchCount,
            hasStoredRecord ? storedBatchCount : fallbackUnlockedBatchCount,
        ),
        theme.puzzle.initialUnlockedBatchCount,
        theme.puzzle.batches.length,
    );
    const rawLastUnlockedBatchId = typeof stored?.lastUnlockedBatchId === 'string' ? stored.lastUnlockedBatchId : '';
    const knownLastUnlockedBatchId =
        rawLastUnlockedBatchId && theme.puzzle.batches.some((batch) => batch.id === rawLastUnlockedBatchId)
            ? rawLastUnlockedBatchId
            : null;
    const knownFallbackLastUnlockedBatchId =
        !hasStoredRecord && fallbackLastUnlockedBatchId && theme.puzzle.batches.some((batch) => batch.id === fallbackLastUnlockedBatchId)
            ? fallbackLastUnlockedBatchId
            : null;
    const lastUnlockedBatchId =
        knownLastUnlockedBatchId ||
        knownFallbackLastUnlockedBatchId ||
        (unlockedBatchCount > theme.puzzle.initialUnlockedBatchCount
            ? (theme.puzzle.batches[unlockedBatchCount - 1]?.id ?? null)
            : null);
    return {
        unlockedBatchCount,
        lastUnlockedBatchId,
    };
}

function isFlowerhouseSlotUnlocked(
    theme: FlowerhouseThemeDefinition,
    unlockedBatchCount: number,
    slot: FlowerhouseSlotDefinition,
): boolean {
    const slotThreshold = theme.puzzle.slotUnlockBatchCounts[slot.slotId];
    if (Number.isFinite(slotThreshold)) {
        return unlockedBatchCount >= Math.max(0, Math.floor(slotThreshold));
    }
    if (!slot.unlockAfterNodeId) {
        return true;
    }
    const nodeIndex = theme.nodes.findIndex((node) => node.id === slot.unlockAfterNodeId);
    if (nodeIndex < 0) {
        return true;
    }
    return unlockedBatchCount >= getLegacyFlowerhouseBatchThreshold(nodeIndex + 1);
}

