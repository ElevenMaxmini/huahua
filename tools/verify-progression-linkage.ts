import { getMainLevelDefinitionById } from '../assets/scripts/presentation/domain/level/LevelDefinition.ts';
import { createDefaultProgressionState, ProgressionState } from '../assets/scripts/presentation/domain/progression/ProgressionState.ts';
import {
    applyChallengeSettlement,
    applyMainLevelSettlement,
    buildGardenPageSummary,
    claimChallengeChestReward,
    cycleFlowerhouseSlotAtmosphere,
    getClaimableChallengeChest,
    normalizeProgressionState,
} from '../assets/scripts/presentation/domain/progression/ProgressionSystems.ts';
import { CHALLENGE_GROUPS } from '../assets/scripts/presentation/domain/progression/ChallengeConfig.ts';

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        throw new Error(message);
    }
}

function completeMainLevelById(progress: ProgressionState, levelId: string): ProgressionState {
    const level = getMainLevelDefinitionById(levelId);
    assert(level, `Missing main level ${levelId}`);
    return applyMainLevelSettlement(progress, level, 0);
}

function seedChallengeStars(progress: ProgressionState, groupId: string, starsPerLevel: number, levelCount: number): ProgressionState {
    const group = CHALLENGE_GROUPS.find((entry) => entry.id === groupId);
    assert(group, `Missing challenge group ${groupId}`);

    let next = normalizeProgressionState(progress);
    for (let index = 0; index < levelCount; index += 1) {
        const level = group.levels[index];
        assert(level, `Missing challenge level ${index} in ${groupId}`);
        const elapsedMs =
            starsPerLevel >= 3
                ? Math.max(1, (level.time3Star - 1) * 1000)
                : starsPerLevel >= 2
                  ? Math.max(1, (level.time2Star - 1) * 1000)
                  : Math.max(1, (level.timeLimit - 1) * 1000);
        const result = applyChallengeSettlement(
            next,
            {
                source: 'challenge',
                levelIndex: next.levelIndex,
                challengeGroupId: group.id,
                challengeLevelId: level.challengeLevelId,
                challengeOrderIndex: index,
            },
            elapsedMs,
            false,
            false,
        );
        assert(result, `Challenge settlement failed for ${level.challengeLevelId}`);
        next = result.nextProgress;
    }
    return next;
}

function main(): void {
    const group = CHALLENGE_GROUPS[0];
    assert(group, 'Missing default challenge group');

    let progress = createDefaultProgressionState();

    for (let level = 1; level <= group.levelCount; level += 1) {
        const levelId = `CH01-L${String(level).padStart(3, '0')}`;
        progress = completeMainLevelById(progress, levelId);
    }
    progress = normalizeProgressionState(progress);

    progress = seedChallengeStars(progress, group.id, 3, 3);
    const chest9 = getClaimableChallengeChest(progress, group);
    assert(chest9?.chestId === 'seed-common-01', '9-star chest did not become claimable');
    assert(chest9.status === 'claimable', `9-star chest status mismatch: ${chest9?.status}`);
    const reward9 = claimChallengeChestReward(progress, group.id, chest9.chestId);
    assert(reward9, '9-star chest claim failed');
    assert(reward9.reward.itemType === 'atmosphere_effect', '9-star reward should unlock atmosphere effects');
    assert(
        reward9.nextProgress.collectionState.unlockedAtmosphereEffectIds['effect-pollen-soft'] === true &&
            reward9.nextProgress.collectionState.unlockedAtmosphereEffectIds['effect-sun-motes'] === true,
        '9-star reward should unlock the first effect pack',
    );
    progress = reward9.nextProgress;

    progress = seedChallengeStars(progress, group.id, 3, 6);
    const chest18 = getClaimableChallengeChest(progress, group);
    assert(chest18?.chestId === 'fertilizer-box-01', '18-star chest did not become claimable');
    const reward18 = claimChallengeChestReward(progress, group.id, chest18.chestId);
    assert(reward18, '18-star chest claim failed');
    assert(
        reward18.nextProgress.collectionState.unlockedAtmosphereEffectIds['effect-sparkle-gold'] === true &&
            reward18.nextProgress.collectionState.unlockedAtmosphereEffectIds['effect-window-dust'] === true,
        '18-star reward should unlock the second effect pack',
    );
    progress = reward18.nextProgress;

    progress = seedChallengeStars(progress, group.id, 3, 9);
    const chest27 = getClaimableChallengeChest(progress, group);
    assert(chest27?.chestId === 'seed-rare-01', '27-star chest did not become claimable');
    const reward27 = claimChallengeChestReward(progress, group.id, chest27.chestId);
    assert(reward27, '27-star chest claim failed');
    assert(
        reward27.nextProgress.collectionState.unlockedAtmosphereEffectIds['effect-butterfly-drift'] === true &&
            reward27.nextProgress.collectionState.unlockedAtmosphereEffectIds['effect-dew-glimmer'] === true,
        '27-star reward should unlock the third effect pack',
    );
    progress = reward27.nextProgress;

    progress = normalizeProgressionState({
        ...progress,
        flowerhouseState: {
            ...progress.flowerhouseState,
            selectedIndex: 0,
            selectedThemeCardId: 'dawn-yard-classic',
            purchasedThemeIds: {
                ...progress.flowerhouseState.purchasedThemeIds,
                'dawn-yard': true,
            },
            purchasedThemeCardIds: {
                ...progress.flowerhouseState.purchasedThemeCardIds,
                'dawn-yard-classic': true,
            },
            currentLightingThemeCardIds: {
                ...progress.flowerhouseState.currentLightingThemeCardIds,
                'dawn-yard': 'dawn-yard-classic',
            },
            themeCardProgress: {
                ...progress.flowerhouseState.themeCardProgress,
                'dawn-yard-classic': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'dawn-yard-batch-15',
                },
            },
            themeProgress: {
                ...progress.flowerhouseState.themeProgress,
                'dawn-yard': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'dawn-yard-batch-15',
                },
            },
            progress: {
                ...progress.flowerhouseState.progress,
                'dawn-yard': 15,
            },
            slotPlacements: {
                ...progress.flowerhouseState.slotPlacements,
                'dawn-yard': {
                    ...(progress.flowerhouseState.slotPlacements['dawn-yard'] ?? {}),
                    'chapter-01-slot-01': null,
                    'chapter-01-slot-02': null,
                },
            },
        },
    });

    const gardenBefore = buildGardenPageSummary(progress);
    const slot1 = gardenBefore.slotSummaries.find((slot) => slot.slotId === 'chapter-01-slot-01');
    const slot2 = gardenBefore.slotSummaries.find((slot) => slot.slotId === 'chapter-01-slot-02');
    assert(slot1?.unlocked === true, 'Slot 1 should be unlocked in complete dawn-yard state');
    assert(slot2?.unlocked === true, 'Slot 2 should be unlocked in complete dawn-yard state');
    assert(slot1.unlockedEffectCount === 2, 'Slot 1 should expose two unlocked compatible effects');
    assert(slot2.unlockedEffectCount === 2, 'Slot 2 should expose two unlocked compatible effects');

    const firstCycle = cycleFlowerhouseSlotAtmosphere(progress, 'chapter-01-slot-01');
    assert(firstCycle?.effect?.id === 'effect-pollen-soft', 'First slot cycle should equip the first owned compatible effect');
    const secondCycle = cycleFlowerhouseSlotAtmosphere(firstCycle.nextProgress, 'chapter-01-slot-01');
    assert(secondCycle?.effect?.id === 'effect-sparkle-gold', 'Second slot cycle should equip the second owned compatible effect');
    const thirdCycle = cycleFlowerhouseSlotAtmosphere(secondCycle.nextProgress, 'chapter-01-slot-01');
    assert(thirdCycle?.effect === null, 'Third slot cycle should clear the equipped effect');

    let lockedEffectProgress = normalizeProgressionState({
        ...createDefaultProgressionState(),
        flowerhouseState: {
            ...createDefaultProgressionState().flowerhouseState,
            selectedIndex: 2,
            discoveredThemeIds: {
                'glass-garden': true,
            },
            purchasedThemeIds: {
                'glass-garden': true,
            },
            discoveredThemeCardIds: {
                'glass-garden-classic': true,
            },
            purchasedThemeCardIds: {
                'glass-garden-classic': true,
            },
            currentLightingThemeCardIds: {
                'glass-garden': 'glass-garden-classic',
            },
            selectedThemeCardId: 'glass-garden-classic',
            themeCardProgress: {
                'glass-garden-classic': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'glass-garden-batch-15',
                },
            },
            themeProgress: {
                'glass-garden': {
                    unlockedBatchCount: 15,
                    lastUnlockedBatchId: 'glass-garden-batch-15',
                },
            },
            progress: {
                'glass-garden': 15,
            },
        },
    });
    lockedEffectProgress = normalizeProgressionState({
        ...lockedEffectProgress,
        collectionState: {
            ...lockedEffectProgress.collectionState,
            unlockedAtmosphereEffectIds: {
                'effect-pollen-soft': true,
            },
        },
    });
    const lockedSlotResult = cycleFlowerhouseSlotAtmosphere(lockedEffectProgress, 'chapter-03-slot-01');
    assert(lockedSlotResult?.effect === null, 'Unsupported or locked effect pool should not equip any effect');

    const report = {
        verified: {
            challengeRewards: {
                nineStar: reward9.reward.label,
                eighteenStar: reward18.reward.label,
                twentySevenStar: reward27.reward.label,
            },
            unlockedEffects: Object.keys(progress.collectionState.unlockedAtmosphereEffectIds).filter(
                (effectId) => progress.collectionState.unlockedAtmosphereEffectIds[effectId],
            ),
            dawnYardSlots: gardenBefore.slotSummaries.map((slot) => ({
                slotId: slot.slotId,
                unlockedEffectCount: slot.unlockedEffectCount,
                statusLabel: slot.statusLabel,
            })),
            slotCycling: {
                first: firstCycle?.effect?.id ?? null,
                second: secondCycle?.effect?.id ?? null,
                third: thirdCycle?.effect?.id ?? null,
            },
            lockedSlotResult: lockedSlotResult?.effect?.id ?? null,
        },
    };

    console.log(JSON.stringify(report, null, 2));
}

main();
