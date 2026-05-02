"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAINLINE_PRODUCTION_LEVEL_TARGET = exports.MAINLINE_LIVE_LEVEL_CAP = exports.MAINLINE_CHAPTER_ROLLOUTS = void 0;
exports.getMainlineChapterRollout = getMainlineChapterRollout;
exports.buildMainlineCampaignBucketEntries = buildMainlineCampaignBucketEntries;
const ChapterDefinition_1 = require("../chapter/ChapterDefinition");
const MainlineLevelPoolPlan_1 = require("./MainlineLevelPoolPlan");
exports.MAINLINE_CHAPTER_ROLLOUTS = [
    {
        chapterId: 'chapter-01',
        liveLevelCount: 20,
        productionLevelCount: 20,
        note: '首章完整开放，保留现有 4x4 建立期 + 5x5 试水扩展段。',
    },
    {
        chapterId: 'chapter-02',
        liveLevelCount: 15,
        productionLevelCount: 15,
        note: '先开放前 10 关，全部保持在 5x5 主力期；后 5 关继续作为 50 关预留的一部分。',
    },
    {
        chapterId: 'chapter-03',
        liveLevelCount: 5,
        productionLevelCount: 15,
        note: '当前仅作为 50 关结构预留，待 6x6 / 7x7 模板库补齐后再开放。',
    },
];
exports.MAINLINE_LIVE_LEVEL_CAP = exports.MAINLINE_CHAPTER_ROLLOUTS.reduce((sum, entry) => sum + entry.liveLevelCount, 0);
exports.MAINLINE_PRODUCTION_LEVEL_TARGET = exports.MAINLINE_CHAPTER_ROLLOUTS.reduce((sum, entry) => sum + entry.productionLevelCount, 0);
function getRouteIdForChapter(chapterId) {
    const routeId = MainlineLevelPoolPlan_1.CURRENT_CHAPTER_LEVEL_POOL_BINDINGS.find((binding) => binding.chapterId === chapterId)?.routeId ?? null;
    if (!routeId) {
        throw new Error(`No route binding configured for chapter ${chapterId}.`);
    }
    return routeId;
}
function getRolloutLevelCount(rollout, mode) {
    return mode === 'live' ? rollout.liveLevelCount : rollout.productionLevelCount;
}
function getMainlineChapterRollout(chapterId) {
    return exports.MAINLINE_CHAPTER_ROLLOUTS.find((entry) => entry.chapterId === chapterId) ?? null;
}
function buildMainlineCampaignBucketEntries(mode = 'live') {
    const entries = [];
    let globalLevelIndex = 0;
    for (const rollout of exports.MAINLINE_CHAPTER_ROLLOUTS) {
        const chapter = ChapterDefinition_1.CHAPTER_DEFINITIONS.find((entry) => entry.id === rollout.chapterId) ?? null;
        if (!chapter) {
            throw new Error(`No chapter definition found for rollout chapter ${rollout.chapterId}.`);
        }
        const levelCount = getRolloutLevelCount(rollout, mode);
        if (levelCount <= 0) {
            continue;
        }
        if (levelCount > chapter.runtimeLevelCount) {
            throw new Error(`Rollout ${rollout.chapterId} requests ${levelCount} levels for ${mode}, exceeding chapter runtime count ${chapter.runtimeLevelCount}.`);
        }
        const routeId = getRouteIdForChapter(rollout.chapterId);
        const routeSequence = (0, MainlineLevelPoolPlan_1.expandMainlineLevelPoolRoute)(routeId, true);
        if (routeSequence.length < levelCount) {
            throw new Error(`Route ${routeId} only expands to ${routeSequence.length} levels, but rollout ${rollout.chapterId} needs ${levelCount}.`);
        }
        for (let chapterLevelIndex = 0; chapterLevelIndex < levelCount; chapterLevelIndex += 1) {
            entries.push({
                chapterId: rollout.chapterId,
                routeId,
                bucketId: routeSequence[chapterLevelIndex],
                chapterLevelIndex: chapterLevelIndex + 1,
                globalLevelIndex,
            });
            globalLevelIndex += 1;
        }
    }
    return entries;
}
