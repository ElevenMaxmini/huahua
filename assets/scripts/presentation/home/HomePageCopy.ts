import type {
    ChallengeChestSummary,
    ChallengeHomeSummary,
    CodexPageSummary,
    CodexThemeCardEntrySummary,
    DailyTaskSummary,
    FlowerInventorySummary,
    GardenPageSummary,
} from '../domain/progression/ProgressionSystems';

type FlowerInventoryItemSummary = FlowerInventorySummary['items'][number];

export function buildChallengeOverlayText(challenge: ChallengeHomeSummary): string {
    if (!challenge.unlocked) {
        return `\u665a\u4e9b\u5f00\u542f\n${challenge.name}\n${challenge.hint}`;
    }
    return `${challenge.name}\n\u8bd5\u70bc\u62ff\u661f\uff0c\u89e3\u9501\u82b1\u623f\u7279\u6548\n\u5df2\u62ff ${challenge.stars}/${challenge.totalStars} \u661f\n${challenge.hint}`;
}

export function buildCodexOverlayText(codex: CodexPageSummary): string {
    return `\u4e3b\u9898\u56fe\u9274\n\u5df2\u6536\u96c6\u4e3b\u9898\u5361 ${codex.unlockedThemeCardCount}/${codex.totalThemeCardCount}\n\u62bd\u4e2d\u540e\u8fdb\u5165\u5361\u5323\uff0c\u7531\u73a9\u5bb6\u9009\u62e9\u4e0b\u4e00\u5f20\u6fc0\u6d3b`;
}

export function buildGardenMainProgressText(currentLevelNumber: number | null | undefined): string {
    if (currentLevelNumber == null) {
        return '';
    }
    return `\u7b2c ${currentLevelNumber} \u5173`;
}

export function formatCountdownMs(ms: number): string {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}

export function describeSeedPouchStatus(codexSeedPouch: CodexPageSummary['featuredSeedPouch']): string {
    if (!codexSeedPouch) {
        return '\u6682\u65e0\u79cd\u5b50\u888b';
    }
    if (codexSeedPouch.status === 'ready') {
        return '\u5df2\u53ef\u5f00\u542f';
    }
    if (codexSeedPouch.status === 'countdown') {
        return `\u89e3\u9501\u4e2d ${formatCountdownMs(codexSeedPouch.remainingMs)}`;
    }
    if (codexSeedPouch.status === 'activatable') {
        return `\u5df2\u8fbe\u6210 ${codexSeedPouch.targetStars} \u661f\uff0c\u53ef\u6fc0\u6d3b`;
    }
    if (codexSeedPouch.status === 'claimed') {
        return '\u5df2\u9886\u53d6';
    }
    return `\u8fd8\u5dee ${codexSeedPouch.remainingStars} \u661f`;
}

export function buildCodexFlowerLevelRailText(codex: CodexPageSummary): string {
    const lines = codex.flowerEntries.slice(0, 3).map((entry, index) => {
        const rarityText = entry.rarity === 'rare' ? 'SR' : 'R';
        return `${index + 1}. ${entry.flowerName}  ${rarityText}  ${entry.statusLabel}`;
    });
    return `\u82b1\u79cd\u5217\u8868\n${lines.join('\n')}`;
}

export function buildCodexFlowerRewardPreviewText(codex: CodexPageSummary): string {
    if (!codex.featuredSeedPouch) {
        return `\u8bd5\u70bc\u5165\u53e3\n\u5f53\u524d\u6ca1\u6709\u5f85\u9886\u79cd\u5b50\u888b\n\u70b9\u6309\u53bb\u8bd5\u70bc\u6536\u96c6\u661f\u661f`;
    }

    const pouch = codex.featuredSeedPouch;
    return `${pouch.title}\n${describeSeedPouchStatus(pouch)}\n${pouch.rewardLabel}`;
}

export function buildCodexFlowerHintText(codex: CodexPageSummary): string {
    const missingRare = codex.flowerEntries.filter((entry) => entry.rarity === 'rare' && !entry.owned).length;
    return `\u8bd5\u70bc\u5165\u53e3\n\u672a\u6536\u5f55\u82b1\u79cd ${codex.totalFlowerCount - codex.ownedFlowerCount}\n${missingRare > 0 ? `\u8fd8\u6709 ${missingRare} \u6735\u7a00\u6709\u82b1\u79cd\u5f85\u5f00\u542f` : '\u7a00\u6709\u82b1\u79cd\u5df2\u5165\u5e93'}`;
}

export function buildCodexFlowerCtaText(codex: CodexPageSummary): string {
    const pouch = codex.featuredSeedPouch;
    if (!pouch) {
        return '\u53bb\u8bd5\u70bc';
    }
    if (pouch.status === 'ready') {
        return `\u5f00\u542f ${pouch.title}`;
    }
    if (pouch.status === 'activatable') {
        return `\u6fc0\u6d3b ${pouch.title}`;
    }
    return '\u53bb\u8bd5\u70bc';
}

export function buildCodexGardenLevelRailText(
    themeCardEntries: ReadonlyArray<CodexThemeCardEntrySummary>,
    selectedThemeCardId: string | null,
    resolveThemeCardName: (entry: CodexThemeCardEntrySummary) => string,
): string {
    const lines = themeCardEntries.slice(0, 3).map((entry, index) => {
        const prefix = entry.cardId === selectedThemeCardId ? '\u25b6' : `${index + 1}.`;
        return `${prefix} ${resolveThemeCardName(entry)}  ${entry.stateBadge}  ${entry.statusLabel}`;
    });
    return `\u4e3b\u9898\u5361\u5217\u8868\n${lines.join('\n')}`;
}

export function buildCodexGardenRewardPreviewText(
    selectedCard: CodexThemeCardEntrySummary | null,
    currentLightingCard: CodexThemeCardEntrySummary | null,
    themeDrawCost: number,
    slotSummaries: ReadonlyArray<GardenPageSummary['slotSummaries'][number]>,
    resolveThemeCardName: (entry: CodexThemeCardEntrySummary) => string,
): string {
    if (!selectedCard) {
        return currentLightingCard
            ? `\u5f53\u524d\u70b9\u4eae\n${resolveThemeCardName(currentLightingCard)}\n\u53ef\u76f4\u63a5\u8fdb\u5165\u82b1\u623f\u7ee7\u7eed\u70b9\u4eae`
            : `\u4e3b\u9898\u5361\u72b6\u6001\n\u5361\u5323\u7a7a\u7f6e\n\u5148\u6d88\u8017 ${themeDrawCost} \u91d1\u5e01\u62bd\u4e00\u6b21`;
    }
    if (selectedCard.stateKey === 'locked') {
        return `\u4e3b\u9898\u5361\u72b6\u6001\n\u672a\u5165\u6c60\u7684\u795e\u79d8\u5361\n${selectedCard.statusLabel}`;
    }
    if (selectedCard.stateKey === 'drawable') {
        return `\u4e3b\u9898\u5361\u72b6\u6001\n\u6709\u65b0\u5361\u53ef\u62bd\u53d6\n\u6d88\u8017 ${themeDrawCost} \u91d1\u5e01\u7ffb\u5f00\u5361\u9762`;
    }
    if (selectedCard.stateKey === 'drawn') {
        return `\u4e3b\u9898\u5361\u72b6\u6001\n\u5361\u5323\uff1a${resolveThemeCardName(selectedCard)}\n\u53ef\u653e\u5165\u6fc0\u6d3b\u53f0`;
    }
    if (selectedCard.stateKey === 'unlocking' || selectedCard.stateKey === 'queued') {
        return `\u4e3b\u9898\u5361\u72b6\u6001\n${resolveThemeCardName(selectedCard)}\n${selectedCard.statusLabel}`;
    }
    const slotPreview =
        slotSummaries.length > 0
            ? slotSummaries.map((slot) => `${slot.title}\uff1a${slot.statusLabel}`).join('\n')
            : '\u6682\u65e0\u88c5\u9970\u4f4d';
    return `\u5f53\u524d\u88c5\u9970\u4f4d\n${slotPreview}`;
}

export function buildCodexGardenHintText(
    drawableThemeCardCount: number,
    drawnThemeCardCount: number,
    activeEntry: { name: string; statusLabel: string } | null,
): string {
    const activeSummary = activeEntry ? `\u6fc0\u6d3b\u4e2d\uff1a${activeEntry.name} ${activeEntry.statusLabel}` : '\u6fc0\u6d3b\u53f0\u7a7a\u7f6e';
    return `\u62bd\u53d6\u4e0e\u5361\u5323\n\u65b0\u5361 ${drawableThemeCardCount}  \u5361\u5323 ${drawnThemeCardCount}\n${activeSummary}`;
}

export function buildCodexGardenCtaText(
    selectedStateKey: CodexThemeCardEntrySummary['stateKey'] | null,
    gardenThemeUnlockState: GardenPageSummary['themeUnlockState'],
    themeDrawCost: number,
    unlockQueueLength: number,
    litNodeCount: number,
    totalNodeCount: number,
): string {
    const stateKey = selectedStateKey ?? gardenThemeUnlockState;
    if (stateKey === 'locked') {
        return '\u7ee7\u7eed\u95ef\u5173';
    }
    if (stateKey === 'drawable') {
        return `${themeDrawCost} \u91d1\u5e01\u62bd\u4e3b\u9898\u5361`;
    }
    if (stateKey === 'drawn') {
        return unlockQueueLength > 0 ? '\u6fc0\u6d3b\u53f0\u4f7f\u7528\u4e2d' : '\u5f00\u59cb\u6fc0\u6d3b';
    }
    if (stateKey === 'unlocking' || stateKey === 'queued') {
        return '\u6fc0\u6d3b\u4e2d';
    }
    return litNodeCount >= totalNodeCount ? '\u8fdb\u5165\u82b1\u623f' : '\u53bb\u70b9\u4eae';
}

export function buildHomeDailyTaskOverlayText(summary: DailyTaskSummary): string {
    if (summary.claimableReward.count > 0) {
        return `\u4eca\u65e5\u4efb\u52a1\n${summary.headline}\n${summary.detail}\n\u53ef\u9886\u53d6 +\u9633\u5149 ${summary.claimableReward.rewardSun}  +\u91d1\u5e01 ${summary.claimableReward.rewardCoin}  +\u4f53\u529b ${summary.claimableReward.rewardStamina}`;
    }
    return `\u4eca\u65e5\u4efb\u52a1\n${summary.headline}\n${summary.detail}\n\u5b8c\u6210\u540e\u53ef\u9886\u53d6\u5956\u52b1`;
}

export function buildChallengeRewardPreviewText(chest: ChallengeChestSummary | null): string {
    if (!chest) {
        return `\u7279\u6548\u5956\u52b1\n9\u661f \u82b1\u7c89\u8f7b\u98d8 / \u6696\u9633\u5fae\u5149\n18\u661f \u91d1\u8272\u661f\u70b9 / \u7a97\u8fb9\u6d6e\u5c18\n27\u661f \u8776\u5f71\u8f7b\u7ed5 / \u9732\u5149\u95ea\u70c1`;
    }
    if (chest.status === 'claimable') {
        return `\u7279\u6548\u5305\u53ef\u9886\u53d6\n${chest.title}\n${chest.rewardLabel}`;
    }
    return `\u8fd8\u5dee ${chest.remainingStars} \u661f\n${chest.title}\n${chest.rewardLabel}`;
}

export function buildChallengeRewardInlineText(chest: ChallengeChestSummary | null): string {
    if (!chest) {
        return '9/18/27 星解锁花房特效';
    }
    if (chest.status === 'claimable') {
        return `${chest.rewardLabel}`;
    }
    return `还差 ${chest.remainingStars} 星 · ${chest.rewardLabel}`;
}

export function buildChallengeHintText(challenge: ChallengeHomeSummary, chest: ChallengeChestSummary | null): string {
    if (!chest) {
        return challenge.hint;
    }
    if (chest.status === 'claimable') {
        return `${challenge.hint}\n\u9886\u53d6\u540e\u53ef\u56de\u82b1\u623f\u4f7f\u7528\u65b0\u7279\u6548`;
    }
    return `\u4e0b\u4e2a\u76ee\u6807 ${chest.starsRequired} \u661f\n${chest.rewardLabel}`;
}

export function buildChallengeCtaText(challenge: ChallengeHomeSummary, chest: ChallengeChestSummary | null): string {
    if (!challenge.unlocked) {
        return '\u56de\u4e3b\u9875\u95ef\u5173\u89e3\u9501';
    }
    if (!chest) {
        return '\u7ee7\u7eed\u8bd5\u70bc';
    }
    if (chest.status === 'claimable') {
        return `\u9886\u53d6 ${chest.title}`;
    }
    return '\u7ee7\u7eed\u8bd5\u70bc';
}

export function buildGardenSideLoopText(challenge: ChallengeHomeSummary, chest: ChallengeChestSummary | null): string {
    if (!challenge.unlocked) {
        return `\u652f\u7ebf\u5165\u53e3\n\u8bd5\u70bc\u672a\u5f00\u542f\n${challenge.hint}`;
    }
    if (!chest) {
        return `\u8bd5\u70bc\u5165\u53e3\n\u53bb\u8bd5\u70bc  \u89e3\u9501\u7279\u6548\n${challenge.hint}`;
    }
    if (chest.status === 'claimable') {
        return `\u8bd5\u70bc\u5165\u53e3\n\u53ef\u9886\u53d6\u7279\u6548\uff1a${chest.title}\n${chest.rewardLabel}`;
    }
    return `\u8bd5\u70bc\u5165\u53e3\n\u4e0b\u7ec4\u7279\u6548\uff1a${chest.title}\n${chest.rewardLabel}`;
}

export function buildInventoryLevelRailText(inventory: FlowerInventorySummary | null, selected: FlowerInventoryItemSummary | null): string {
    if (!inventory) {
        return '\u82b1\u4f4d\u7f16\u8f91\n\u6682\u65e0\u53ef\u7528\u82b1\u4f4d';
    }
    return `\u82b1\u4f4d\u7f16\u8f91\n${inventory.slotTitle}\n${selected ? `\u5f85\u79cd\uff1a${selected.flowerName} x${selected.count}` : '\u8fd8\u6ca1\u6709\u53ef\u9009\u82b1\u79cd'}`;
}

export function buildInventoryRewardPreviewText(inventory: FlowerInventorySummary | null, selected: FlowerInventoryItemSummary | null): string {
    if (!inventory) {
        return '\u82b1\u79cd\u5e93\u5b58\n\u6682\u65e0';
    }
    if (inventory.items.length === 0) {
        return '\u82b1\u79cd\u5e93\u5b58\n\u8fd8\u6ca1\u6709\u82b1\u79cd\n\u70b9\u4e3b\u6309\u94ae\u53bb\u8bd5\u70bc';
    }
    return `\u82b1\u79cd\u5019\u9009\n${selected?.flowerName ?? inventory.items[0].flowerName} x${selected?.count ?? inventory.items[0].count}\n\u70b9\u6309\u5207\u6362\u4e0b\u4e00\u6735`;
}

export function buildInventoryHintText(inventory: FlowerInventorySummary | null): string {
    if (!inventory) {
        return '\u8fd4\u56de\u82b1\u623f\u540e\u91cd\u65b0\u9009\u62e9';
    }
    if (!inventory.unlocked) {
        return `\u8be5\u82b1\u4f4d\u5c1a\u672a\u89e3\u9501\n\u8bf7\u5148\u63a8\u8fdb ${inventory.themeName}`;
    }
    if (inventory.items.length === 0) {
        return '\u8fd8\u6ca1\u6709\u82b1\u79cd\n\u53ef\u4ece\u8bd5\u70bc\u793c\u76d2\u83b7\u5f97';
    }
    if (inventory.currentFlowerName) {
        return `\u5f53\u524d\u5df2\u79cd\uff1a${inventory.currentFlowerName}\n\u70b9\u6b64\u5378\u4e0b\uff0c\u6216\u70b9\u4e3b\u6309\u94ae\u6539\u79cd`;
    }
    return '\u70b9\u4e3b\u6309\u94ae\u628a\u5f53\u524d\u9009\u4e2d\u82b1\u82b1\u653e\u8fdb\u82b1\u4f4d';
}

export function buildInventoryCtaText(inventory: FlowerInventorySummary | null, selected: FlowerInventoryItemSummary | null): string {
    if (!inventory || inventory.items.length === 0) {
        return '\u53bb\u8bd5\u70bc';
    }
    if (!selected) {
        return '\u53bb\u8bd5\u70bc';
    }
    return `\u653e\u5165 ${selected.flowerName}`;
}
