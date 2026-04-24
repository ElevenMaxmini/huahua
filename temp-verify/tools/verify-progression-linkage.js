"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const LevelDefinition_1 = require("../assets/scripts/presentation/domain/level/LevelDefinition");
const ProgressionState_1 = require("../assets/scripts/presentation/domain/progression/ProgressionState");
const ProgressionSystems_1 = require("../assets/scripts/presentation/domain/progression/ProgressionSystems");
const ChallengeConfig_1 = require("../assets/scripts/presentation/domain/progression/ChallengeConfig");
function assert(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}
function completeMainLevelById(progress, levelId) {
    const level = (0, LevelDefinition_1.getMainLevelDefinitionById)(levelId);
    assert(level, `Missing main level ${levelId}`);
    return (0, ProgressionSystems_1.applyMainLevelSettlement)(progress, level, 0);
}
function seedChallengeStars(progress, groupId, starsPerLevel, levelCount) {
    const group = ChallengeConfig_1.CHALLENGE_GROUPS.find((entry) => entry.id === groupId);
    assert(group, `Missing challenge group ${groupId}`);
    let next = (0, ProgressionSystems_1.normalizeProgressionState)(progress);
    for (let index = 0; index < levelCount; index += 1) {
        const level = group.levels[index];
        assert(level, `Missing challenge level ${index} in ${groupId}`);
        const elapsedMs = starsPerLevel >= 3
            ? Math.max(1, (level.time3Star - 1) * 1000)
            : starsPerLevel >= 2
                ? Math.max(1, (level.time2Star - 1) * 1000)
                : Math.max(1, (level.timeLimit - 1) * 1000);
        const result = (0, ProgressionSystems_1.applyChallengeSettlement)(next, {
            source: 'challenge',
            levelIndex: next.levelIndex,
            challengeGroupId: group.id,
            challengeLevelId: level.challengeLevelId,
            challengeOrderIndex: index,
        }, elapsedMs, false, false);
        assert(result, `Challenge settlement failed for ${level.challengeLevelId}`);
        next = result.nextProgress;
    }
    return next;
}
function main() {
    const group = ChallengeConfig_1.CHALLENGE_GROUPS[0];
    assert(group, 'Missing default challenge group');
    let progress = (0, ProgressionState_1.createDefaultProgressionState)();
    // Unlock chapter-one challenge group by formally clearing the chapter.
    for (let level = 1; level <= group.levelCount; level += 1) {
        const levelId = `CH01-L${String(level).padStart(3, '0')}`;
        progress = completeMainLevelById(progress, levelId);
    }
    progress = (0, ProgressionSystems_1.normalizeProgressionState)(progress);
    const unlockedGroupProgress = progress.collectionState.challengeProgress[group.id];
    const sunshineAfterMain = progress.totalSunshine;
    // Scenario 1: 9 stars should expose a claimable seed chest.
    progress = seedChallengeStars(progress, group.id, 3, 3);
    const chest9 = (0, ProgressionSystems_1.getClaimableChallengeChest)(progress, group);
    assert(chest9?.chestId === 'seed-common-01', '9-star chest did not become claimable');
    assert(chest9.status === 'claimable', `9-star chest status mismatch: ${chest9.status}`);
    // Scenario 2: seed pouch activation then ready-state claim should grant flower inventory.
    const activatedAt = Date.now() - 31 * 60 * 1000;
    progress = (0, ProgressionSystems_1.activateSeedPouch)(progress, chest9.chestId, activatedAt);
    const claimedSeed = (0, ProgressionSystems_1.claimChallengeChestReward)(progress, group.id, chest9.chestId);
    assert(claimedSeed, 'Seed chest was not claimable after countdown');
    const flowerId = claimedSeed.reward.itemId;
    assert(claimedSeed.nextProgress.collectionState.ownedFlowers[flowerId] === 1, 'Seed reward did not enter flower inventory');
    progress = claimedSeed.nextProgress;
    // Scenario 3: 18 stars should grant fertilizer into stock.
    progress = seedChallengeStars(progress, group.id, 3, 6);
    const chest18 = (0, ProgressionSystems_1.getClaimableChallengeChest)(progress, group);
    assert(chest18?.chestId === 'fertilizer-box-01', '18-star chest did not become claimable');
    const fertilizerReward = (0, ProgressionSystems_1.claimChallengeChestReward)(progress, group.id, chest18.chestId);
    assert(fertilizerReward, 'Fertilizer chest claim failed');
    assert(fertilizerReward.nextProgress.collectionState.fertilizerStock['fertilizer-basic'] === 2, 'Fertilizer reward did not enter stock correctly');
    progress = fertilizerReward.nextProgress;
    // Scenario 4: fertilizer use should reduce stock and raise flower growth stage.
    progress = (0, ProgressionSystems_1.normalizeProgressionState)({
        ...progress,
        flowerhouseState: {
            ...progress.flowerhouseState,
            slotPlacements: {
                ...progress.flowerhouseState.slotPlacements,
                'dawn-yard': {
                    ...(progress.flowerhouseState.slotPlacements['dawn-yard'] ?? {}),
                    'chapter-01-slot-01': flowerId,
                },
            },
        },
    });
    const beforeGrowth = (0, ProgressionSystems_1.buildFlowerGrowthSummary)(progress, flowerId);
    const fertilize1 = (0, ProgressionSystems_1.useFertilizerOnFlower)(progress, 'chapter-01-slot-01');
    assert(fertilize1, 'First fertilizer application failed');
    const afterFirstGrowth = (0, ProgressionSystems_1.buildFlowerGrowthSummary)(fertilize1.nextProgress, flowerId);
    assert(fertilize1.nextProgress.collectionState.fertilizerStock['fertilizer-basic'] === 1, 'Fertilizer stock did not decrease after first use');
    assert(afterFirstGrowth.exp === beforeGrowth.exp + 1, 'Flower exp did not increase after first fertilizer');
    const fertilize2 = (0, ProgressionSystems_1.useFertilizerOnFlower)(fertilize1.nextProgress, 'chapter-01-slot-01');
    assert(fertilize2, 'Second fertilizer application failed');
    const afterSecondGrowth = (0, ProgressionSystems_1.buildFlowerGrowthSummary)(fertilize2.nextProgress, flowerId);
    assert(fertilize2.nextProgress.collectionState.fertilizerStock['fertilizer-basic'] === 0, 'Fertilizer stock did not decrease after second use');
    assert(afterSecondGrowth.stage === 2, 'Flower stage did not advance to Lv2 after second fertilizer');
    progress = fertilize2.nextProgress;
    // Scenario 5: 27 stars should unlock the rare seed chest and claim into owned flowers.
    progress = seedChallengeStars(progress, group.id, 3, 9);
    const chest27 = (0, ProgressionSystems_1.getClaimableChallengeChest)(progress, group);
    assert(chest27?.chestId === 'seed-rare-01', '27-star chest did not become claimable');
    progress = (0, ProgressionSystems_1.activateSeedPouch)(progress, chest27.chestId, Date.now() - 61 * 60 * 1000);
    const rareSeedReward = (0, ProgressionSystems_1.claimChallengeChestReward)(progress, group.id, chest27.chestId);
    assert(rareSeedReward, 'Rare seed chest was not claimable after countdown');
    assert(rareSeedReward.nextProgress.collectionState.ownedFlowers['rose-sunrise'] === 1, 'Rare seed reward did not enter flower inventory');
    progress = rareSeedReward.nextProgress;
    // Scenario 6: light garden nodes and claim codex milestones tied to garden/flower progression.
    assert(progress.totalSunshine >= 30, 'Not enough sunshine to verify garden lighting');
    progress = (0, ProgressionSystems_1.lightNextFlowerhouseNode)(progress);
    progress = (0, ProgressionSystems_1.lightNextFlowerhouseNode)(progress);
    progress = (0, ProgressionSystems_1.lightNextFlowerhouseNode)(progress);
    assert(progress.flowerhouseState.progress['dawn-yard'] === 4, 'Garden lighting progress did not reach 4 nodes');
    const gardenMilestone = (0, ProgressionSystems_1.claimCodexMilestoneReward)(progress, 'codex-garden-04');
    assert(gardenMilestone, 'Garden codex milestone at 4 lit nodes was not claimable');
    assert(gardenMilestone.reward.rewardType === 'sunshine', 'Garden codex milestone reward type mismatch');
    progress = gardenMilestone.nextProgress;
    const flowerMilestone = (0, ProgressionSystems_1.claimCodexMilestoneReward)(progress, 'codex-flower-02');
    assert(flowerMilestone, 'Flower codex milestone at 2 owned flowers was not claimable');
    assert(flowerMilestone.reward.rewardType === 'coins', 'Flower codex milestone reward type mismatch');
    progress = flowerMilestone.nextProgress;
    // Scenario 7: garden upgrade should be reachable and consume sunshine.
    progress = (0, ProgressionSystems_1.normalizeProgressionState)({
        ...progress,
        totalSunshine: Math.max(progress.totalSunshine, 25),
        lifetimeSunshine: Math.max(progress.lifetimeSunshine, 25),
    });
    assert((0, ProgressionSystems_1.canUpgradeGarden)(progress), 'Garden upgrade was not affordable at 25 sunshine');
    const sunshineBeforeUpgrade = progress.totalSunshine;
    progress = (0, ProgressionSystems_1.applyGardenUpgrade)(progress);
    assert(progress.gardenLevel === 2, 'Garden level did not upgrade to Lv2');
    assert(progress.totalSunshine === sunshineBeforeUpgrade - 20, 'Garden upgrade did not consume 20 sunshine');
    // Scenario 8: chapter-two terrace-house theme should be selectable and use its own node/slot rules.
    progress = (0, ProgressionSystems_1.normalizeProgressionState)({
        ...progress,
        gardenLevel: 3,
        unlockedLevelCount: Math.max(progress.unlockedLevelCount, 16),
        totalSunshine: Math.max(progress.totalSunshine, 80),
        lifetimeSunshine: Math.max(progress.lifetimeSunshine, 120),
        flowerhouseState: {
            ...progress.flowerhouseState,
            selectedIndex: 1,
            progress: {
                ...progress.flowerhouseState.progress,
                'terrace-house': 0,
            },
        },
    });
    const terraceInitial = (0, ProgressionSystems_1.buildGardenPageSummary)(progress);
    assert(terraceInitial.themeId === 'terrace-house', 'Terrace-house theme was not selected');
    assert(terraceInitial.totalNodeCount === 6, 'Terrace-house node count mismatch');
    assert(terraceInitial.totalSlotCount === 3, 'Terrace-house slot count mismatch');
    assert(terraceInitial.nextNodeTitle === '\u9732\u53f0\u7eff\u690d', 'Terrace-house first node title mismatch');
    const terraceSunshineBefore = progress.totalSunshine;
    progress = (0, ProgressionSystems_1.lightNextFlowerhouseNode)(progress);
    assert(progress.flowerhouseState.progress['terrace-house'] === 1, 'Terrace-house first free node did not light');
    assert(progress.totalSunshine === terraceSunshineBefore, 'Terrace-house free first node should not consume sunshine');
    progress = (0, ProgressionSystems_1.lightNextFlowerhouseNode)(progress);
    progress = (0, ProgressionSystems_1.lightNextFlowerhouseNode)(progress);
    const terraceAfterTree = (0, ProgressionSystems_1.buildGardenPageSummary)(progress);
    assert(progress.flowerhouseState.progress['terrace-house'] === 3, 'Terrace-house lighting progress did not reach tree node');
    assert(terraceAfterTree.slotSummaries.find((slot) => slot.slotId === 'chapter-02-slot-01')?.unlocked === true, 'Terrace-house first flower slot did not unlock after tree node');
    const report = {
        unlockedChallengeStarsBefore: unlockedGroupProgress?.stars ?? 0,
        sunshineAfterMain,
        verified: {
            challenge9SeedChest: {
                chestId: chest9.chestId,
                status: chest9.status,
            },
            seedClaim: {
                flowerId,
                ownedCount: claimedSeed.nextProgress.collectionState.ownedFlowers[flowerId],
            },
            fertilizerClaim: {
                stock: fertilizerReward.nextProgress.collectionState.fertilizerStock['fertilizer-basic'],
            },
            fertilizerUse: {
                beforeStage: beforeGrowth.stage,
                afterFirstExp: afterFirstGrowth.exp,
                afterSecondStage: afterSecondGrowth.stage,
                remainingStock: fertilize2.nextProgress.collectionState.fertilizerStock['fertilizer-basic'],
            },
            rareSeedClaim: {
                ownedCount: rareSeedReward.nextProgress.collectionState.ownedFlowers['rose-sunrise'],
            },
            codexMilestones: {
                garden04Reward: gardenMilestone.reward.rewardValue,
                flower02Reward: flowerMilestone.reward.rewardValue,
            },
            gardenProgression: {
                litNodes: progress.flowerhouseState.progress['dawn-yard'],
                gardenLevel: progress.gardenLevel,
                sunshineAfterUpgrade: progress.totalSunshine,
            },
            terraceHouse: {
                selectedTheme: terraceAfterTree.themeId,
                litNodes: progress.flowerhouseState.progress['terrace-house'],
                unlockedSlots: terraceAfterTree.unlockedSlotCount,
                nextNodeTitle: terraceAfterTree.nextNodeTitle,
            },
        },
    };
    console.log(JSON.stringify(report, null, 2));
}
main();
