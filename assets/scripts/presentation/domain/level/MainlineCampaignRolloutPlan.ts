import { CHAPTER_DEFINITIONS } from '../chapter/ChapterDefinition';
import { CURRENT_CHAPTER_LEVEL_POOL_BINDINGS, expandMainlineLevelPoolRoute } from './MainlineLevelPoolPlan';

export type MainlineCampaignRolloutMode = 'live' | 'production';

export interface MainlineCampaignChapterRollout {
    chapterId: string;
    liveLevelCount: number;
    productionLevelCount: number;
    note: string;
}

export interface MainlineCampaignBucketEntry {
    chapterId: string;
    routeId: string;
    bucketId: string;
    chapterLevelIndex: number;
    globalLevelIndex: number;
}

export const MAINLINE_CHAPTER_ROLLOUTS: MainlineCampaignChapterRollout[] = [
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

export const MAINLINE_LIVE_LEVEL_CAP = MAINLINE_CHAPTER_ROLLOUTS.reduce((sum, entry) => sum + entry.liveLevelCount, 0);
export const MAINLINE_PRODUCTION_LEVEL_TARGET = MAINLINE_CHAPTER_ROLLOUTS.reduce(
    (sum, entry) => sum + entry.productionLevelCount,
    0,
);

function getRouteIdForChapter(chapterId: string): string {
    const routeId = CURRENT_CHAPTER_LEVEL_POOL_BINDINGS.find((binding) => binding.chapterId === chapterId)?.routeId ?? null;
    if (!routeId) {
        throw new Error(`No route binding configured for chapter ${chapterId}.`);
    }
    return routeId;
}

function getRolloutLevelCount(rollout: MainlineCampaignChapterRollout, mode: MainlineCampaignRolloutMode): number {
    return mode === 'live' ? rollout.liveLevelCount : rollout.productionLevelCount;
}

export function getMainlineChapterRollout(chapterId: string): MainlineCampaignChapterRollout | null {
    return MAINLINE_CHAPTER_ROLLOUTS.find((entry) => entry.chapterId === chapterId) ?? null;
}

export function buildMainlineCampaignBucketEntries(
    mode: MainlineCampaignRolloutMode = 'live',
): MainlineCampaignBucketEntry[] {
    const entries: MainlineCampaignBucketEntry[] = [];
    let globalLevelIndex = 0;

    for (const rollout of MAINLINE_CHAPTER_ROLLOUTS) {
        const chapter = CHAPTER_DEFINITIONS.find((entry) => entry.id === rollout.chapterId) ?? null;
        if (!chapter) {
            throw new Error(`No chapter definition found for rollout chapter ${rollout.chapterId}.`);
        }

        const levelCount = getRolloutLevelCount(rollout, mode);
        if (levelCount <= 0) {
            continue;
        }
        if (levelCount > chapter.runtimeLevelCount) {
            throw new Error(
                `Rollout ${rollout.chapterId} requests ${levelCount} levels for ${mode}, exceeding chapter runtime count ${chapter.runtimeLevelCount}.`,
            );
        }

        const routeId = getRouteIdForChapter(rollout.chapterId);
        const routeSequence = expandMainlineLevelPoolRoute(routeId, true);
        if (routeSequence.length < levelCount) {
            throw new Error(
                `Route ${routeId} only expands to ${routeSequence.length} levels, but rollout ${rollout.chapterId} needs ${levelCount}.`,
            );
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
