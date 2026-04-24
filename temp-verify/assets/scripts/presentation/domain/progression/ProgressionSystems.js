"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DAILY_TASK_DEFINITIONS = exports.GARDEN_LEVELS = exports.STARTER_FLOWER_ID = exports.REVEAL_TOOL_UNLOCK_LEVEL = exports.MAIN_LEVEL_STAMINA_COST = exports.LIFE_RECOVER_MS = void 0;
exports.normalizeProgressionState = normalizeProgressionState;
exports.getGardenConfig = getGardenConfig;
exports.getNextGardenConfig = getNextGardenConfig;
exports.getGardenBonuses = getGardenBonuses;
exports.buildMainLevelToolState = buildMainLevelToolState;
exports.applyMainLevelRuntimeInventory = applyMainLevelRuntimeInventory;
exports.buildMainLevelSettlement = buildMainLevelSettlement;
exports.applyMainLevelSettlement = applyMainLevelSettlement;
exports.getClaimableDailyReward = getClaimableDailyReward;
exports.getCompletedDailyTaskCount = getCompletedDailyTaskCount;
exports.buildDailyTaskSummary = buildDailyTaskSummary;
exports.claimDailyTaskRewards = claimDailyTaskRewards;
exports.buildGardenUpgradeSummary = buildGardenUpgradeSummary;
exports.canUpgradeGarden = canUpgradeGarden;
exports.applyGardenUpgrade = applyGardenUpgrade;
exports.isChallengeGroupUnlocked = isChallengeGroupUnlocked;
exports.buildChallengeHomeSummary = buildChallengeHomeSummary;
exports.getChallengeStars = getChallengeStars;
exports.getClaimableChallengeChest = getClaimableChallengeChest;
exports.getFeaturedSeedPouchSummary = getFeaturedSeedPouchSummary;
exports.buildCodexPageSummary = buildCodexPageSummary;
exports.activateSeedPouch = activateSeedPouch;
exports.claimChallengeChestReward = claimChallengeChestReward;
exports.getChallengeGroupById = getChallengeGroupById;
exports.getChallengeCurrentGroup = getChallengeCurrentGroup;
exports.getChallengeLevelResult = getChallengeLevelResult;
exports.getChallengeLevelStars = getChallengeLevelStars;
exports.getChallengeCompletedCount = getChallengeCompletedCount;
exports.getNextPlayableChallengeIndex = getNextPlayableChallengeIndex;
exports.getChallengeRoute = getChallengeRoute;
exports.buildChallengeRuntimeSummary = buildChallengeRuntimeSummary;
exports.calculateChallengeStars = calculateChallengeStars;
exports.applyChallengeSettlement = applyChallengeSettlement;
exports.getChallengeSourceLevel = getChallengeSourceLevel;
exports.buildGardenPageSummary = buildGardenPageSummary;
exports.lightNextFlowerhouseNode = lightNextFlowerhouseNode;
exports.getPreferredFlowerInventorySlotId = getPreferredFlowerInventorySlotId;
exports.buildFlowerInventorySummary = buildFlowerInventorySummary;
exports.assignFlowerToInventorySlot = assignFlowerToInventorySlot;
exports.clearFlowerInventorySlot = clearFlowerInventorySlot;
exports.buildFlowerGrowthSummary = buildFlowerGrowthSummary;
exports.getClaimableCodexMilestone = getClaimableCodexMilestone;
exports.getNextCodexMilestone = getNextCodexMilestone;
exports.claimCodexMilestoneReward = claimCodexMilestoneReward;
exports.useFertilizerOnFlower = useFertilizerOnFlower;
exports.isRevealUnlockedForLevel = isRevealUnlockedForLevel;
exports.resolveFlowerArtAssetId = resolveFlowerArtAssetId;
const ChapterDefinition_1 = require("../chapter/ChapterDefinition");
const LevelDefinition_1 = require("../level/LevelDefinition");
const ProgressionState_1 = require("./ProgressionState");
const ChallengeConfig_1 = require("./ChallengeConfig");
exports.LIFE_RECOVER_MS = 15 * 60 * 1000;
exports.MAIN_LEVEL_STAMINA_COST = 3;
exports.REVEAL_TOOL_UNLOCK_LEVEL = 4;
exports.STARTER_FLOWER_ID = 'daisy-morning';
exports.GARDEN_LEVELS = [
    { level: 1, cost: 0, name: '\u82b1\u623f\u82bd\u82bd', hintBonus: 0, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 2, cost: 20, name: '\u82b1\u67b6\u5c0f\u5c4b', hintBonus: 1, revealBonus: 0, coinBonus: 0, taskSunBonus: 0 },
    { level: 3, cost: 45, name: '\u9633\u5149\u6e29\u5ba4', hintBonus: 1, revealBonus: 0, coinBonus: 2, taskSunBonus: 0 },
    { level: 4, cost: 80, name: '\u7e41\u82b1\u6e29\u5ba4', hintBonus: 1, revealBonus: 1, coinBonus: 2, taskSunBonus: 0 },
    { level: 5, cost: 130, name: '\u68a6\u5e7b\u82b1\u623f', hintBonus: 1, revealBonus: 1, coinBonus: 3, taskSunBonus: 6 },
];
const FLOWER_CATALOG = [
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
const FLOWER_SERIES_DEFINITIONS = [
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
const FLOWER_VARIANT_DEFINITIONS = [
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
const FLOWER_UNLOCK_SOURCE_DEFINITIONS = [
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
const FERTILIZER_CATALOG = [
    { id: 'fertilizer-basic', name: '\u57fa\u7840\u80a5\u6599', exp: 1 },
    { id: 'fertilizer-bloom', name: '\u76db\u5f00\u80a5\u6599', exp: 2 },
];
const FLOWER_STAGE_THRESHOLDS = [0, 2, 5];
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
];
const CHALLENGE_CHEST_DEFINITIONS = [
    {
        id: 'seed-common-01',
        name: '\u82b1\u79cd\u793c\u76d2',
        type: 'seed',
        rarity: 'common',
        drop: {
            itemType: 'flower_seed',
            itemId: 'sunbloom-mini',
            count: 1,
        },
    },
    {
        id: 'fertilizer-box-01',
        name: '\u80a5\u6599\u793c\u76d2',
        type: 'fertilizer',
        rarity: 'standard',
        drop: {
            itemType: 'fertilizer',
            itemId: 'fertilizer-basic',
            count: 2,
        },
    },
    {
        id: 'seed-rare-01',
        name: '\u7a00\u6709\u82b1\u79cd\u793c\u76d2',
        type: 'seed',
        rarity: 'rare',
        drop: {
            itemType: 'flower_seed',
            itemId: 'rose-sunrise',
            count: 1,
        },
    },
];
const SEED_POUCH_UNLOCK_MS_COMMON = 30 * 60 * 1000;
const SEED_POUCH_UNLOCK_MS_RARE = 60 * 60 * 1000;
const FLOWERHOUSE_THEME_DEFINITIONS = [
    {
        id: 'dawn-yard',
        seriesId: 'series-morning-courtyard',
        chapterId: 'chapter-01',
        name: '\u6668\u5149\u5c0f\u9662',
        subtitle: '\u4ece\u5976\u6cb9\u5c0f\u5c4b\u548c\u82b1\u5f84\u6162\u6162\u70b9\u4eae\u7684\u7b2c\u4e00\u5ea7\u6cbb\u6108\u5c0f\u9662',
        unlockGardenLevel: 1,
        unlockPlayerLevel: 1,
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
        slots: [
            {
                slotId: 'chapter-01-slot-01',
                title: '\u753b\u67b6\u82b1\u4f4d',
                slotType: 'accent',
                unlockAfterNodeId: 'path',
                recommendedTags: ['\u5c0f\u82b1\u56e2', '\u6e05\u65b0', '\u753b\u67b6\u65c1'],
                allowedSeriesIds: ['series-morning-courtyard'],
                prefersRare: false,
                isReserved: false,
            },
            {
                slotId: 'chapter-01-slot-02',
                title: '\u82b1\u623f\u4e3b\u82b1\u4f4d',
                slotType: 'main_bloom',
                unlockAfterNodeId: 'flowerbed',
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
        slots: [
            {
                slotId: 'chapter-02-slot-01',
                title: '\u5de6\u7a97\u82b1\u4f4d',
                slotType: 'accent',
                unlockAfterNodeId: 'tree',
                recommendedTags: ['\u7a97\u8fb9', '\u6e05\u65b0', '\u5c0f\u82b1'],
                allowedSeriesIds: ['series-terrace-house'],
                prefersRare: false,
                isReserved: false,
            },
            {
                slotId: 'chapter-02-slot-02',
                title: '\u53f3\u7a97\u82b1\u4f4d',
                slotType: 'main_bloom',
                unlockAfterNodeId: 'fountain',
                recommendedTags: ['\u4e3b\u89d2\u82b1', '\u7a97\u53f0', '\u6696\u8272'],
                allowedSeriesIds: ['series-terrace-house'],
                prefersRare: true,
                isReserved: false,
            },
            {
                slotId: 'chapter-02-slot-03',
                title: '\u9605\u8bfb\u89d2\u82b1\u4f4d',
                slotType: 'vine',
                unlockAfterNodeId: 'lights',
                recommendedTags: ['\u9605\u8bfb', '\u67d4\u548c', '\u8f7b\u70b9\u7f00'],
                allowedSeriesIds: ['series-terrace-house'],
                prefersRare: false,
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
        slots: [
            {
                slotId: 'chapter-03-slot-01',
                title: '\u6668\u9732\u82b1\u4f4d',
                slotType: 'accent',
                unlockAfterNodeId: 'path',
                recommendedTags: ['\u6668\u9732', '\u5c0f\u82b1'],
                allowedSeriesIds: ['series-glass-garden'],
                prefersRare: false,
                isReserved: false,
            },
            {
                slotId: 'chapter-03-slot-02',
                title: '\u73bb\u7483\u82b1\u4f4d',
                slotType: 'main_bloom',
                unlockAfterNodeId: 'greenhouse',
                recommendedTags: ['\u73bb\u7483', '\u4e3b\u89d2\u82b1'],
                allowedSeriesIds: ['series-glass-garden'],
                prefersRare: true,
                isReserved: false,
            },
            {
                slotId: 'chapter-03-slot-03',
                title: '\u661f\u5149\u82b1\u4f4d',
                slotType: 'vine',
                unlockAfterNodeId: 'lights',
                recommendedTags: ['\u661f\u5149', '\u8f7b\u70b9\u7f00'],
                allowedSeriesIds: ['series-glass-garden'],
                prefersRare: true,
                isReserved: false,
            },
        ],
    },
];
exports.DAILY_TASK_DEFINITIONS = [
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
function normalizeProgressionState(progress, todayKey = (0, ProgressionState_1.getCurrentDateKey)()) {
    const gardenLevel = Math.max(1, Math.min(exports.GARDEN_LEVELS.length, Number(progress.gardenLevel) || 1));
    const normalized = {
        ...progress,
        currentPage: progress.currentPage ?? 'level',
        codexTab: progress.codexTab === 'garden' ? 'garden' : 'flower',
        levelIndex: Math.max(0, Number(progress.levelIndex) || 0),
        activeChallenge: normalizeActiveChallenge(progress.activeChallenge),
        challengeMenuGroupId: progress.challengeMenuGroupId || ChallengeConfig_1.CHALLENGE_GROUPS[0]?.id || '',
        unlockedLevelCount: Math.max(1, Number(progress.unlockedLevelCount) || 1),
        coins: Math.max(0, Number(progress.coins) || 0),
        stamina: Number(progress.stamina),
        staminaDateKey: progress.staminaDateKey || todayKey,
        staminaRuleVersion: Number(progress.staminaRuleVersion) || ProgressionState_1.PROTOTYPE_STAMINA_RULE_VERSION,
        maxStamina: Math.max(1, Number(progress.maxStamina) || ProgressionState_1.PROTOTYPE_INITIAL_STAMINA),
        totalSunshine: Math.max(0, Number(progress.totalSunshine) || 0),
        lifetimeSunshine: Math.max(0, Number(progress.lifetimeSunshine) || 0),
        gardenLevel,
        maxLives: Math.max(1, Number(progress.maxLives) || ProgressionState_1.PROTOTYPE_MAX_LIVES),
        nextLifeRecoverAt: Math.max(0, Number(progress.nextLifeRecoverAt) || 0),
        hintStock: Math.max(0, Number(progress.hintStock) || 0),
        revealStock: Math.max(0, Number(progress.revealStock) || 0),
        levelMistakes: Math.max(0, Number(progress.levelMistakes) || 0),
        dailyTasks: normalizeDailyTaskState(progress.dailyTasks, todayKey),
        flowerhouseState: normalizeFlowerhouseState(progress.flowerhouseState),
        flowerInventory: {
            slotId: progress.flowerInventory?.slotId || (0, ProgressionState_1.createFlowerInventoryState)().slotId,
            entryPage: progress.flowerInventory?.entryPage || (0, ProgressionState_1.createFlowerInventoryState)().entryPage,
        },
        collectionState: normalizeCollectionState(progress.collectionState),
        tutorialProgress: {
            completed: !!progress.tutorialProgress?.completed,
            skipped: !!progress.tutorialProgress?.skipped,
            level2Seen: !!progress.tutorialProgress?.level2Seen,
        },
        gardenGuideLevel5Shown: !!progress.gardenGuideLevel5Shown,
    };
    if (normalized.staminaRuleVersion !== ProgressionState_1.PROTOTYPE_STAMINA_RULE_VERSION || normalized.staminaDateKey !== todayKey) {
        normalized.staminaRuleVersion = ProgressionState_1.PROTOTYPE_STAMINA_RULE_VERSION;
        normalized.staminaDateKey = todayKey;
        normalized.stamina = normalized.maxStamina;
    }
    else if (!Number.isFinite(normalized.stamina)) {
        normalized.stamina = normalized.maxStamina;
    }
    const shouldGrantStarterFlower = normalized.tutorialProgress.completed || normalized.tutorialProgress.skipped || normalized.unlockedLevelCount > 1;
    if (shouldGrantStarterFlower && (normalized.collectionState.ownedFlowers[exports.STARTER_FLOWER_ID] ?? 0) <= 0) {
        normalized.collectionState.ownedFlowers[exports.STARTER_FLOWER_ID] = 1;
    }
    normalized.stamina = clamp(Math.floor(normalized.stamina), 0, normalized.maxStamina);
    return normalized;
}
function getGardenConfig(level) {
    const safeLevel = Math.max(1, Math.min(exports.GARDEN_LEVELS.length, Math.floor(level || 1)));
    return exports.GARDEN_LEVELS[safeLevel - 1];
}
function getNextGardenConfig(level) {
    const safeLevel = Math.max(1, Math.floor(level || 1));
    return exports.GARDEN_LEVELS[safeLevel] ?? null;
}
function getGardenBonuses(gardenLevel) {
    const config = getGardenConfig(gardenLevel);
    return {
        hintBonus: config.hintBonus || 0,
        revealBonus: config.revealBonus || 0,
        coinBonus: config.coinBonus || 0,
        taskSunBonus: config.taskSunBonus || 0,
    };
}
function buildMainLevelToolState(progress, levelIndex) {
    const revealLocked = !isRevealUnlockedForLevel(levelIndex);
    return {
        hintStock: Math.max(0, Number(progress.hintStock) || 0),
        revealStock: Math.max(0, Number(progress.revealStock) || 0),
        revealLocked,
    };
}
function applyMainLevelRuntimeInventory(progress, levelIndex) {
    const next = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(next.gardenLevel);
    const revealLocked = !isRevealUnlockedForLevel(levelIndex);
    return {
        ...next,
        hintStock: ProgressionState_1.PROTOTYPE_DEFAULT_HINT_STOCK + bonuses.hintBonus,
        revealStock: (revealLocked ? ProgressionState_1.PROTOTYPE_DEFAULT_REVEAL_STOCK : 1) + bonuses.revealBonus,
        levelMistakes: 0,
    };
}
function buildMainLevelSettlement(progress, level, levelMistakes) {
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
        unlockedLevelCount: Math.max(normalized.unlockedLevelCount, Math.min((0, LevelDefinition_1.getMainLevelCount)(), normalized.levelIndex + 2)),
    };
}
function applyMainLevelSettlement(progress, level, levelMistakes) {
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
function getClaimableDailyReward(progress) {
    const normalized = normalizeProgressionState(progress);
    const bonuses = getGardenBonuses(normalized.gardenLevel);
    return exports.DAILY_TASK_DEFINITIONS.reduce((reward, task) => {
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
    }, {
        rewardSun: 0,
        rewardCoin: 0,
        rewardStamina: 0,
        count: 0,
    });
}
function getCompletedDailyTaskCount(progress) {
    const normalized = normalizeProgressionState(progress);
    return exports.DAILY_TASK_DEFINITIONS.reduce((count, task) => {
        if (normalized.dailyTasks.progress[task.id] >= task.target) {
            return count + 1;
        }
        return count;
    }, 0);
}
function buildDailyTaskSummary(progress) {
    const normalized = normalizeProgressionState(progress);
    const completedCount = getCompletedDailyTaskCount(normalized);
    const claimableReward = getClaimableDailyReward(normalized);
    const nextTask = exports.DAILY_TASK_DEFINITIONS.find((task) => normalized.dailyTasks.progress[task.id] < task.target);
    let detail = '\u4eca\u65e5\u4efb\u52a1\u5df2\u5168\u90e8\u5b8c\u6210';
    if (claimableReward.count > 0) {
        detail = `\u53ef\u9886\u53d6 ${claimableReward.count} \u4efd\u5956\u52b1`;
    }
    else if (nextTask) {
        detail = `${nextTask.title} ${Math.min(normalized.dailyTasks.progress[nextTask.id], nextTask.target)}/${nextTask.target}`;
    }
    return {
        completedCount,
        totalCount: exports.DAILY_TASK_DEFINITIONS.length,
        headline: `${completedCount}/${exports.DAILY_TASK_DEFINITIONS.length}\u5df2\u5b8c\u6210`,
        detail,
        claimableReward,
    };
}
function claimDailyTaskRewards(progress) {
    const normalized = normalizeProgressionState(progress);
    const claimableReward = getClaimableDailyReward(normalized);
    if (claimableReward.count <= 0) {
        return normalized;
    }
    const claimed = { ...normalized.dailyTasks.claimed };
    for (const task of exports.DAILY_TASK_DEFINITIONS) {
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
function buildGardenUpgradeSummary(progress) {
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
function canUpgradeGarden(progress) {
    return buildGardenUpgradeSummary(progress).affordable;
}
function applyGardenUpgrade(progress) {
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
function isChallengeGroupUnlocked(progress, group = ChallengeConfig_1.CHALLENGE_GROUPS[0]) {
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
function buildChallengeHomeSummary(progress, group = ChallengeConfig_1.CHALLENGE_GROUPS[0]) {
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
                ? `\u5df2\u6536\u96c6 ${challengeProgress.stars} \u661f\uff0c\u8ddd\u4e0b\u4e00\u793c\u76d2\u8fd8\u5dee ${Math.max(0, nextChest.stars - challengeProgress.stars)} \u661f`
                : `\u8bd5\u70bc\u661f\u7ea7\u5df2\u62ff\u6ee1 ${challengeProgress.stars}/${group.totalStars}`;
        }
        else {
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
function getChallengeStars(progress, group) {
    const normalized = normalizeProgressionState(progress);
    return normalized.collectionState.challengeProgress[group.id]?.stars ?? 0;
}
function getClaimableChallengeChest(progress, group) {
    const normalized = normalizeProgressionState(progress);
    const currentStars = getChallengeStars(normalized, group);
    const nextChest = group.starChests.find((chest) => currentStars >= chest.stars && !normalized.collectionState.claimedChests[chest.chestId]);
    if (!nextChest) {
        return null;
    }
    return buildChallengeChestSummary(normalized, group, nextChest.chestId);
}
function getFeaturedSeedPouchSummary(progress) {
    const normalized = normalizeProgressionState(progress);
    for (const group of ChallengeConfig_1.CHALLENGE_GROUPS) {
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
function buildCodexPageSummary(progress) {
    const normalized = normalizeProgressionState(progress);
    const gardenPage = buildGardenPageSummary(normalized);
    const ownedFlowers = FLOWER_CATALOG.filter((flower) => (normalized.collectionState.ownedFlowers[flower.id] ?? 0) > 0);
    const fertilizerEntries = Object.entries(normalized.collectionState.fertilizerStock).filter(([, count]) => count > 0);
    const fertilizerLabel = fertilizerEntries.length > 0
        ? fertilizerEntries
            .map(([fertilizerId, count]) => `${getFertilizerCatalogEntry(fertilizerId)?.name ?? fertilizerId} x${count}`)
            .join(' / ')
        : '\u6682\u65e0\u80a5\u6599';
    const flowerEntries = FLOWER_CATALOG.map((flower) => {
        const count = normalized.collectionState.ownedFlowers[flower.id] ?? 0;
        const unlockSource = getPrimaryFlowerUnlockSource(flower);
        const growth = buildFlowerGrowthSummary(normalized, flower.id);
        return {
            flowerId: flower.id,
            flowerName: flower.name,
            rarity: flower.rarity,
            owned: count > 0,
            count,
            sourceLabel: unlockSource?.name ?? '\u540e\u7eed\u82b1\u79cd',
            statusLabel: count > 0
                ? `${growth.stageLabel}  x${count}`
                : unlockSource?.lockedStatusLabel ?? '\u5f85\u5f00\u542f',
            growthStage: growth.stage,
        };
    }).sort((a, b) => {
        if (a.owned !== b.owned) {
            return a.owned ? -1 : 1;
        }
        const rarityGap = getFlowerRarityWeight(b.rarity) - getFlowerRarityWeight(a.rarity);
        if (rarityGap !== 0) {
            return rarityGap;
        }
        return a.flowerName.localeCompare(b.flowerName);
    });
    const gardenEntries = FLOWERHOUSE_THEME_DEFINITIONS.map((theme) => {
        const themeProgress = getFlowerhouseThemeProgress(theme, normalized.flowerhouseState.progress[theme.id]);
        const unlocked = isFlowerhouseThemeUnlocked(normalized, theme);
        const slotPlacements = normalized.flowerhouseState.slotPlacements[theme.id] ?? {};
        const slotSummaries = theme.slots.map((slot) => {
            const slotUnlocked = isFlowerhouseSlotUnlocked(theme, themeProgress, slot);
            const placement = slotPlacements[slot.slotId] ?? null;
            return {
                unlocked: slotUnlocked,
                placedFlowerId: getPlacementSpeciesId(placement) ?? '',
            };
        });
        const ownedFlowerPreview = Object.values(slotPlacements)
            .map((placement) => getFlowerCatalogEntry(getPlacementSpeciesId(placement) ?? '')?.name ?? '')
            .filter((name) => !!name)
            .slice(0, 3);
        return {
            themeId: theme.id,
            themeName: theme.name,
            subtitle: theme.subtitle,
            unlocked,
            litNodeCount: themeProgress,
            totalNodeCount: theme.nodes.length,
            unlockedSlotCount: slotSummaries.filter((slot) => slot.unlocked).length,
            totalSlotCount: slotSummaries.length,
            placedSlotCount: slotSummaries.filter((slot) => !!slot.placedFlowerId).length,
            ownedFlowerPreview,
            statusLabel: unlocked
                ? `\u63d2\u753b ${themeProgress}/${theme.nodes.length}  \u82b1\u4f4d ${slotSummaries.filter((slot) => slot.unlocked).length}/${slotSummaries.length}`
                : `\u82b1\u623f Lv.${theme.unlockGardenLevel} \u6216 \u4e3b\u7ebf ${theme.unlockPlayerLevel} \u89e3\u9501`,
        };
    });
    return {
        activeTab: normalized.codexTab,
        ownedFlowerCount: ownedFlowers.length,
        totalFlowerCount: FLOWER_CATALOG.length,
        unlockedThemeCount: gardenPage.unlockedThemeCount,
        totalThemeCount: gardenPage.totalThemeCount,
        fertilizerCount: fertilizerEntries.reduce((total, [, count]) => total + count, 0),
        fertilizerLabel,
        highlightedFlowers: ownedFlowers.slice(0, 4).map((flower) => flower.name),
        featuredSeedPouch: getFeaturedSeedPouchSummary(normalized),
        flowerEntries,
        gardenEntries,
    };
}
function activateSeedPouch(progress, chestId, now = Date.now()) {
    const normalized = normalizeProgressionState(progress);
    const summary = getFeaturedSeedPouchSummary({
        ...normalized,
        collectionState: normalized.collectionState,
    });
    const targetSummary = summary?.chestId === chestId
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
function claimChallengeChestReward(progress, groupId, chestId) {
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
    const nextCollectionState = {
        ...normalized.collectionState,
        ownedFlowers: { ...normalized.collectionState.ownedFlowers },
        flowerExp: { ...normalized.collectionState.flowerExp },
        fertilizerStock: { ...normalized.collectionState.fertilizerStock },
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
    }
    else if (chest.drop.itemType === 'fertilizer') {
        nextCollectionState.fertilizerStock[chest.drop.itemId] =
            (nextCollectionState.fertilizerStock[chest.drop.itemId] ?? 0) + chest.drop.count;
    }
    return {
        nextProgress: normalizeProgressionState({
            ...normalized,
            collectionState: nextCollectionState,
        }),
        reward: buildChallengeRewardSummary(chest.drop),
    };
}
function getChallengeGroupById(groupId) {
    return ChallengeConfig_1.CHALLENGE_GROUPS.find((group) => group.id === groupId) ?? null;
}
function getChallengeCurrentGroup(progress) {
    return getChallengeGroupById(progress.challengeMenuGroupId) ?? ChallengeConfig_1.CHALLENGE_GROUPS[0] ?? null;
}
function getChallengeLevelResult(progress, groupId, challengeLevelId) {
    const normalized = normalizeProgressionState(progress);
    return normalized.collectionState.challengeProgress[groupId]?.levelResults[challengeLevelId] ?? null;
}
function getChallengeLevelStars(progress, groupId, challengeLevelId) {
    return getChallengeLevelResult(progress, groupId, challengeLevelId)?.stars ?? 0;
}
function getChallengeCompletedCount(progress, group) {
    return group.levels.reduce((count, level) => {
        return getChallengeLevelStars(progress, group.id, level.challengeLevelId) > 0 ? count + 1 : count;
    }, 0);
}
function getNextPlayableChallengeIndex(progress, group) {
    const firstIncomplete = group.levels.findIndex((level) => getChallengeLevelStars(progress, group.id, level.challengeLevelId) === 0);
    return firstIncomplete >= 0 ? firstIncomplete : Math.max(0, group.levels.length - 1);
}
function getChallengeRoute(progress, groupId = progress.challengeMenuGroupId, challengeIndex) {
    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(groupId) ?? getChallengeCurrentGroup(normalized);
    if (!group || !isChallengeGroupUnlocked(normalized, group)) {
        return null;
    }
    const orderIndex = clamp(typeof challengeIndex === 'number' ? challengeIndex : getNextPlayableChallengeIndex(normalized, group), 0, Math.max(0, group.levels.length - 1));
    const challenge = group.levels[orderIndex];
    const levelIndex = (0, LevelDefinition_1.findMainLevelIndexById)(challenge.sourceLevelId);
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
function buildChallengeRuntimeSummary(progress, route) {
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
function calculateChallengeStars(progress, route, elapsedMs, usedLamp, usedReveal) {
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
function applyChallengeSettlement(progress, route, elapsedMs, usedLamp, usedReveal) {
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
        },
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
    const nextLevelOrderIndex = route.challengeOrderIndex + 1 < group.levels.length ? route.challengeOrderIndex + 1 : null;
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
function getChallengeSourceLevel(route) {
    if (route.source !== 'challenge' || !route.challengeGroupId || typeof route.challengeOrderIndex !== 'number') {
        return null;
    }
    const group = getChallengeGroupById(route.challengeGroupId);
    const challenge = group?.levels[route.challengeOrderIndex];
    if (!challenge) {
        return null;
    }
    return (0, LevelDefinition_1.getMainLevelDefinitionById)(challenge.sourceLevelId);
}
function buildGardenPageSummary(progress) {
    const normalized = normalizeProgressionState(progress);
    const selectedTheme = getSelectedFlowerhouseTheme(normalized);
    const themeProgress = getFlowerhouseThemeProgress(selectedTheme, normalized.flowerhouseState.progress[selectedTheme.id]);
    const nextNode = selectedTheme.nodes[themeProgress] ?? null;
    const nodeSummaries = selectedTheme.nodes.map((node, index) => ({
        nodeId: node.id,
        title: node.title,
        cost: node.costSunshine,
        lit: index < themeProgress,
        next: index === themeProgress,
    }));
    const slotPlacements = normalized.flowerhouseState.slotPlacements[selectedTheme.id] ?? {};
    const slotSummaries = selectedTheme.slots.map((slot) => {
        const unlocked = isFlowerhouseSlotUnlocked(selectedTheme, themeProgress, slot);
        const placement = slotPlacements[slot.slotId] ?? null;
        const placedFlowerId = getPlacementSpeciesId(placement) ?? '';
        const placedFlower = placedFlowerId ? getFlowerCatalogEntry(placedFlowerId) : null;
        return {
            slotId: slot.slotId,
            title: slot.title,
            unlocked,
            placedFlowerId: placedFlowerId || null,
            placedFlowerName: placedFlower?.name ?? null,
        };
    });
    const ownedFlowerPreview = FLOWER_CATALOG.filter((flower) => (normalized.collectionState.ownedFlowers[flower.id] ?? 0) > 0)
        .sort((a, b) => {
        const rarityGap = getFlowerRarityWeight(b.rarity) - getFlowerRarityWeight(a.rarity);
        if (rarityGap !== 0) {
            return rarityGap;
        }
        return a.name.localeCompare(b.name);
    })
        .slice(0, 3)
        .map((flower) => flower.name);
    const unlockedThemeCount = FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) => isFlowerhouseThemeUnlocked(normalized, theme)).length;
    return {
        themeId: selectedTheme.id,
        themeName: selectedTheme.name,
        themeSubtitle: selectedTheme.subtitle,
        selectedIndex: normalized.flowerhouseState.selectedIndex,
        unlockedThemeCount: Math.max(1, unlockedThemeCount),
        totalThemeCount: FLOWERHOUSE_THEME_DEFINITIONS.length,
        litNodeCount: themeProgress,
        totalNodeCount: selectedTheme.nodes.length,
        litProgress: selectedTheme.nodes.length > 0 ? clamp(themeProgress / selectedTheme.nodes.length, 0, 1) : 0,
        nextNodeTitle: nextNode?.title ?? null,
        nextNodeCost: nextNode?.costSunshine ?? 0,
        unlockedSlotCount: slotSummaries.filter((slot) => slot.unlocked).length,
        totalSlotCount: slotSummaries.length,
        placedSlotCount: slotSummaries.filter((slot) => !!slot.placedFlowerId).length,
        ownedFlowerCount: Object.values(normalized.collectionState.ownedFlowers).filter((count) => count > 0).length,
        ownedFlowerPreview,
        nodeSummaries,
        slotSummaries,
    };
}
function lightNextFlowerhouseNode(progress) {
    const normalized = normalizeProgressionState(progress);
    const theme = getSelectedFlowerhouseTheme(normalized);
    const currentProgress = getFlowerhouseThemeProgress(theme, normalized.flowerhouseState.progress[theme.id]);
    const nextNode = theme.nodes[currentProgress] ?? null;
    if (!nextNode || normalized.totalSunshine < nextNode.costSunshine) {
        return normalized;
    }
    return normalizeProgressionState({
        ...normalized,
        totalSunshine: Math.max(0, normalized.totalSunshine - nextNode.costSunshine),
        flowerhouseState: {
            ...normalized.flowerhouseState,
            progress: {
                ...normalized.flowerhouseState.progress,
                [theme.id]: currentProgress + 1,
            },
        },
    });
}
function getPreferredFlowerInventorySlotId(progress) {
    const gardenPage = buildGardenPageSummary(progress);
    const unlockedSlot = gardenPage.slotSummaries.find((slot) => slot.unlocked);
    return unlockedSlot?.slotId ?? gardenPage.slotSummaries[0]?.slotId ?? null;
}
function buildFlowerInventorySummary(progress, slotId = progress.flowerInventory.slotId) {
    const normalized = normalizeProgressionState(progress);
    const theme = getSelectedFlowerhouseTheme(normalized);
    const gardenPage = buildGardenPageSummary(normalized);
    const slot = gardenPage.slotSummaries.find((entry) => entry.slotId === slotId) ?? gardenPage.slotSummaries[0] ?? null;
    if (!slot) {
        return null;
    }
    const themeSlot = theme.slots.find((entry) => entry.slotId === slot.slotId) ?? null;
    const prefersRare = themeSlot?.prefersRare ?? false;
    const recommendedTagsLabel = themeSlot?.recommendedTags?.length
        ? themeSlot.recommendedTags.join(' / ')
        : prefersRare
            ? '\u7a00\u6709 / \u4e3b\u82b1\u4f4d'
            : '\u5e38\u89c1 / \u70b9\u7f00\u82b1\u4f4d';
    const items = FLOWER_CATALOG.filter((flower) => (normalized.collectionState.ownedFlowers[flower.id] ?? 0) > 0 &&
        (!themeSlot || isFlowerAllowedForSlot(theme, themeSlot, flower)))
        .sort((a, b) => {
        const recommendedGap = Number((prefersRare && a.rarity !== 'common') || (!prefersRare && a.rarity === 'common')) -
            Number((prefersRare && b.rarity !== 'common') || (!prefersRare && b.rarity === 'common'));
        if (recommendedGap !== 0) {
            return recommendedGap > 0 ? -1 : 1;
        }
        const rarityGap = getFlowerRarityWeight(b.rarity) - getFlowerRarityWeight(a.rarity);
        if (rarityGap !== 0) {
            return rarityGap;
        }
        return a.name.localeCompare(b.name);
    })
        .map((flower) => ({
        flowerId: flower.id,
        flowerName: flower.name,
        rarity: flower.rarity,
        count: normalized.collectionState.ownedFlowers[flower.id] ?? 0,
        recommended: prefersRare ? flower.rarity !== 'common' : flower.rarity === 'common',
    }));
    const currentGrowth = slot.placedFlowerId ? buildFlowerGrowthSummary(normalized, slot.placedFlowerId) : null;
    const fertilizerEntries = FERTILIZER_CATALOG.filter((fertilizer) => (normalized.collectionState.fertilizerStock[fertilizer.id] ?? 0) > 0);
    const fertilizerLabel = fertilizerEntries.length > 0
        ? fertilizerEntries.map((entry) => `${entry.name} x${normalized.collectionState.fertilizerStock[entry.id] ?? 0}`).join(' / ')
        : '\u6682\u65e0\u80a5\u6599';
    return {
        themeId: theme.id,
        themeName: theme.name,
        slotId: slot.slotId,
        slotTitle: slot.title,
        unlocked: slot.unlocked,
        currentFlowerId: slot.placedFlowerId,
        currentFlowerName: slot.placedFlowerName,
        ownedFlowerCount: items.length,
        recommendedTagsLabel,
        selectedFlowerId: items[0]?.flowerId ?? null,
        selectedFlowerName: items[0]?.flowerName ?? null,
        currentFlowerGrowthLabel: currentGrowth?.stageLabel ?? '\u5f85\u79cd\u690d',
        fertilizerLabel,
        canFertilize: !!slot.placedFlowerId && fertilizerEntries.length > 0 && !(currentGrowth?.isMaxStage ?? false),
        items,
    };
}
function assignFlowerToInventorySlot(progress, slotId, flowerId) {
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
function clearFlowerInventorySlot(progress, slotId) {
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
function buildFlowerGrowthSummary(progress, flowerId) {
    const normalized = normalizeProgressionState(progress);
    const exp = Math.max(0, Number(normalized.collectionState.flowerExp[flowerId]) || 0);
    const stage = getFlowerGrowthStage(exp);
    return {
        flowerId,
        stage,
        exp,
        nextStageExp: stage === 1 ? FLOWER_STAGE_THRESHOLDS[1] : stage === 2 ? FLOWER_STAGE_THRESHOLDS[2] : null,
        stageLabel: stage >= 3
            ? '\u5df2\u57f9\u80b2 Lv3'
            : stage === 2
                ? '\u6210\u957f\u4e2d Lv2'
                : '\u5df2\u6536\u85cf Lv1',
        isMaxStage: stage >= 3,
    };
}
function getClaimableCodexMilestone(progress, category) {
    return buildCodexMilestones(progress, category).find((milestone) => milestone.claimable) ?? null;
}
function getNextCodexMilestone(progress, category) {
    return buildCodexMilestones(progress, category).find((milestone) => !milestone.claimed) ?? null;
}
function claimCodexMilestoneReward(progress, milestoneId) {
    const normalized = normalizeProgressionState(progress);
    const milestone = buildCodexMilestones(normalized).find((entry) => entry.milestoneId === milestoneId) ?? null;
    if (!milestone || !milestone.claimable) {
        return null;
    }
    const nextCollectionState = {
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
        totalSunshine: milestone.rewardType === 'sunshine' ? normalized.totalSunshine + milestone.rewardValue : normalized.totalSunshine,
        lifetimeSunshine: milestone.rewardType === 'sunshine'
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
function useFertilizerOnFlower(progress, slotId) {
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
    const nextCollectionState = {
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
    nextCollectionState.flowerExp[flowerId] = Math.min(FLOWER_STAGE_THRESHOLDS[FLOWER_STAGE_THRESHOLDS.length - 1], (nextCollectionState.flowerExp[flowerId] ?? 0) + fertilizer.exp);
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
function isRevealUnlockedForLevel(levelIndex) {
    return levelIndex + 1 >= exports.REVEAL_TOOL_UNLOCK_LEVEL;
}
function normalizeDailyTaskState(taskState, todayKey) {
    if (!taskState || taskState.dateKey !== todayKey) {
        return (0, ProgressionState_1.createDailyTaskState)(todayKey);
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
function normalizeActiveChallenge(state) {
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
function normalizeFlowerhouseState(state) {
    if (!state) {
        return (0, ProgressionState_1.createFlowerhouseState)();
    }
    return {
        selectedIndex: Math.max(0, Number(state.selectedIndex) || 0),
        progress: { ...(state.progress ?? {}) },
        slotPlacements: Object.fromEntries(Object.entries(state.slotPlacements ?? {}).map(([themeId, placements]) => [
            themeId,
            Object.fromEntries(Object.entries(placements ?? {}).map(([slotId, placement]) => {
                const theme = FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === themeId) ?? null;
                const slot = theme?.slots.find((entry) => entry.slotId === slotId) ?? null;
                const speciesId = getPlacementSpeciesId(placement);
                if (!speciesId) {
                    return [slotId, null];
                }
                return [
                    slotId,
                    {
                        speciesId,
                        variantId: getPlacementVariantId(placement) ??
                            resolveFlowerVariantId(theme ?? FLOWERHOUSE_THEME_DEFINITIONS[0], speciesId, slot?.slotType),
                        placedAt: typeof placement === 'string'
                            ? 0
                            : Math.max(0, Number(placement?.placedAt) || 0),
                    },
                ];
            })),
        ])),
    };
}
function normalizeCollectionState(state) {
    const defaults = (0, ProgressionState_1.createCollectionState)();
    if (!state) {
        return defaults;
    }
    return {
        ownedFlowers: { ...state.ownedFlowers },
        flowerExp: { ...state.flowerExp },
        fertilizerStock: { ...state.fertilizerStock },
        codexMilestoneClaims: { ...state.codexMilestoneClaims },
        claimedChests: { ...state.claimedChests },
        challengeProgress: Object.fromEntries(Object.keys(defaults.challengeProgress).map((groupId) => [
            groupId,
            normalizeChallengeGroupProgress(state.challengeProgress?.[groupId]),
        ])),
        seedPouches: Object.fromEntries(Object.entries(state.seedPouches ?? {}).map(([key, value]) => [
            key,
            {
                activatedAt: Math.max(0, Number(value?.activatedAt) || 0),
                unlockAt: Math.max(0, Number(value?.unlockAt) || 0),
            },
        ])),
    };
}
function normalizeChallengeGroupProgress(state) {
    return {
        stars: Math.max(0, Number(state?.stars) || 0),
        claimedChestIds: { ...(state?.claimedChestIds ?? {}) },
        levelResults: { ...(state?.levelResults ?? {}) },
    };
}
function addDailyTaskProgressToState(taskState, taskId, amount) {
    return {
        ...taskState,
        progress: {
            ...taskState.progress,
            [taskId]: Math.max(0, taskState.progress[taskId] + amount),
        },
    };
}
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function getCompletedMainLevelCount(progress) {
    const normalized = normalizeProgressionState(progress);
    return Math.max(0, normalized.unlockedLevelCount - 1);
}
function getChapterById(chapterId) {
    return ChapterDefinition_1.CHAPTER_DEFINITIONS.find((chapter) => chapter.id === chapterId) ?? null;
}
function getFlowerSeriesDefinition(seriesId) {
    return FLOWER_SERIES_DEFINITIONS.find((entry) => entry.id === seriesId) ?? null;
}
function getFlowerVariantDefinition(variantId) {
    return FLOWER_VARIANT_DEFINITIONS.find((entry) => entry.id === variantId) ?? null;
}
function getFlowerCatalogEntry(flowerId) {
    return FLOWER_CATALOG.find((entry) => entry.id === flowerId) ?? null;
}
function resolveFlowerArtAssetId(themeId, flowerId) {
    const flower = getFlowerCatalogEntry(flowerId);
    if (!flower) {
        return null;
    }
    const theme = (themeId ? FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.id === themeId) : null) ??
        FLOWERHOUSE_THEME_DEFINITIONS.find((entry) => entry.seriesId === flower.defaultSeriesId) ??
        null;
    if (!theme) {
        return null;
    }
    const variantId = resolveFlowerVariantId(theme, flowerId);
    return getFlowerVariantDefinition(variantId)?.artAssetId ?? null;
}
function getFlowerUnlockSourceDefinition(sourceId) {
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
function getPrimaryFlowerUnlockSource(flower) {
    for (const sourceId of flower.unlockSourceIds) {
        const source = getFlowerUnlockSourceDefinition(sourceId);
        if (source) {
            return source;
        }
    }
    return null;
}
function getThemeSeriesDefinition(theme) {
    return getFlowerSeriesDefinition(theme.seriesId);
}
function getPlacementSpeciesId(placement) {
    if (!placement) {
        return null;
    }
    if (typeof placement === 'string') {
        return placement || null;
    }
    return placement.speciesId || null;
}
function getPlacementVariantId(placement) {
    if (!placement || typeof placement === 'string') {
        return null;
    }
    return placement.variantId || null;
}
function resolveFlowerVariantId(theme, speciesId, slotType) {
    const directMatch = FLOWER_VARIANT_DEFINITIONS.find((variant) => variant.speciesId === speciesId &&
        variant.seriesId === theme.seriesId &&
        (!variant.themeId || variant.themeId === theme.id) &&
        (!slotType || variant.allowedSlotTypes.includes(slotType)));
    if (directMatch) {
        return directMatch.id;
    }
    const themeSeries = getThemeSeriesDefinition(theme);
    const seriesVariantId = themeSeries?.universalFlowerVariantIds.find((variantId) => {
        const variant = getFlowerVariantDefinition(variantId);
        return (variant?.speciesId === speciesId &&
            (!slotType || variant.allowedSlotTypes.includes(slotType)));
    }) ?? null;
    if (seriesVariantId) {
        return seriesVariantId;
    }
    const fallback = FLOWER_VARIANT_DEFINITIONS.find((variant) => variant.speciesId === speciesId && (!slotType || variant.allowedSlotTypes.includes(slotType))) ?? null;
    return fallback?.id ?? `${theme.id}-${speciesId}`;
}
function isFlowerAllowedForSlot(theme, slot, flower) {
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
function getFertilizerCatalogEntry(fertilizerId) {
    return FERTILIZER_CATALOG.find((entry) => entry.id === fertilizerId) ?? null;
}
function getPreferredFertilizer(progress) {
    return [...FERTILIZER_CATALOG]
        .sort((a, b) => b.exp - a.exp)
        .find((entry) => (progress.collectionState.fertilizerStock[entry.id] ?? 0) > 0) ?? null;
}
function getChallengeChestDefinition(chestId) {
    return CHALLENGE_CHEST_DEFINITIONS.find((entry) => entry.id === chestId) ?? null;
}
function getChallengeChestDefinitionsForFlower(flowerId) {
    return CHALLENGE_CHEST_DEFINITIONS.filter((entry) => entry.drop.itemType === 'flower_seed' && entry.drop.itemId === flowerId);
}
function getChallengeGroupIdForChest(chestId) {
    for (const group of ChallengeConfig_1.CHALLENGE_GROUPS) {
        if (group.starChests.some((chest) => chest.chestId === chestId)) {
            return group.id;
        }
    }
    return null;
}
function getChallengeStarChest(group, chestId) {
    return group?.starChests.find((chest) => chest.chestId === chestId) ?? null;
}
function getSeedPouchDurationMs(chestId) {
    const chest = getChallengeChestDefinition(chestId);
    return chest?.rarity === 'rare' ? SEED_POUCH_UNLOCK_MS_RARE : SEED_POUCH_UNLOCK_MS_COMMON;
}
function buildChallengeRewardSummary(drop) {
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
    return {
        ...drop,
        label: `\u91d1\u5e01 x${drop.count}`,
    };
}
function buildChallengeChestSummary(progress, group, chestId) {
    const normalized = normalizeProgressionState(progress);
    const chest = getChallengeChestDefinition(chestId);
    const starChest = getChallengeStarChest(group, chestId);
    if (!group || !chest || !starChest) {
        return null;
    }
    const currentStars = getChallengeStars(normalized, group);
    const pouchRecord = normalized.collectionState.seedPouches[chestId];
    const now = Date.now();
    let status = 'locked';
    if (normalized.collectionState.claimedChests[chestId]) {
        status = 'claimed';
    }
    else if (chest.type === 'seed' && pouchRecord?.unlockAt && now < pouchRecord.unlockAt) {
        status = 'countdown';
    }
    else if (chest.type === 'seed' && pouchRecord?.unlockAt && now >= pouchRecord.unlockAt) {
        status = 'ready';
    }
    else if (currentStars >= starChest.stars) {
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
function buildSeedPouchSummary(progress, groupId, chestId) {
    const normalized = normalizeProgressionState(progress);
    const group = getChallengeGroupById(groupId);
    const chestSummary = buildChallengeChestSummary(normalized, group, chestId);
    const chest = getChallengeChestDefinition(chestId);
    if (!group || !chestSummary || !chest || chest.type !== 'seed') {
        return null;
    }
    const pouchRecord = normalized.collectionState.seedPouches[chestId] ?? { activatedAt: 0, unlockAt: 0 };
    const now = Date.now();
    let status = 'locked';
    if (chestSummary.status === 'claimed') {
        status = 'claimed';
    }
    else if (pouchRecord.unlockAt && now < pouchRecord.unlockAt) {
        status = 'countdown';
    }
    else if (pouchRecord.unlockAt && now >= pouchRecord.unlockAt) {
        status = 'ready';
    }
    else if (chestSummary.status === 'claimable') {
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
function getFlowerRarityWeight(rarity) {
    if (rarity === 'special') {
        return 3;
    }
    return rarity === 'rare' ? 2 : 1;
}
function buildCodexMilestones(progress, category) {
    const normalized = normalizeProgressionState(progress);
    const ownedFlowerCount = FLOWER_CATALOG.filter((flower) => (normalized.collectionState.ownedFlowers[flower.id] ?? 0) > 0).length;
    const totalLitNodeCount = FLOWERHOUSE_THEME_DEFINITIONS.reduce((count, theme) => {
        return count + getFlowerhouseThemeProgress(theme, normalized.flowerhouseState.progress[theme.id]);
    }, 0);
    return CODEX_MILESTONES.filter((milestone) => !category || milestone.category === category).map((milestone) => {
        const current = milestone.category === 'flower' ? ownedFlowerCount : totalLitNodeCount;
        const claimed = !!normalized.collectionState.codexMilestoneClaims[milestone.milestoneId];
        const rewardLabel = milestone.rewardType === 'coins'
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
function getFlowerGrowthStage(exp) {
    if (exp >= FLOWER_STAGE_THRESHOLDS[2]) {
        return 3;
    }
    if (exp >= FLOWER_STAGE_THRESHOLDS[1]) {
        return 2;
    }
    return 1;
}
function getSelectedFlowerhouseTheme(progress) {
    const selectedIndex = Math.max(0, Math.min(FLOWERHOUSE_THEME_DEFINITIONS.length - 1, Math.floor(progress.flowerhouseState.selectedIndex || 0)));
    const selected = FLOWERHOUSE_THEME_DEFINITIONS[selectedIndex];
    if (isFlowerhouseThemeUnlocked(progress, selected)) {
        return selected;
    }
    const fallback = FLOWERHOUSE_THEME_DEFINITIONS.filter((theme) => isFlowerhouseThemeUnlocked(progress, theme)).slice(-1)[0] ??
        FLOWERHOUSE_THEME_DEFINITIONS[0];
    return fallback;
}
function isFlowerhouseThemeUnlocked(progress, theme) {
    return progress.gardenLevel >= theme.unlockGardenLevel || progress.unlockedLevelCount >= theme.unlockPlayerLevel;
}
function getFlowerhouseThemeProgress(theme, storedProgress) {
    const numericProgress = Number(storedProgress);
    const safeProgress = Number.isFinite(numericProgress) ? numericProgress : 0;
    return Math.max(theme.initialLitNodeCount, Math.min(theme.nodes.length, safeProgress));
}
function isFlowerhouseSlotUnlocked(theme, litNodeCount, slot) {
    if (!slot.unlockAfterNodeId) {
        return true;
    }
    const nodeIndex = theme.nodes.findIndex((node) => node.id === slot.unlockAfterNodeId);
    if (nodeIndex < 0) {
        return true;
    }
    return litNodeCount > nodeIndex;
}
