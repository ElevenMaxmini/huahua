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
        liveLevelCount: 20,
        productionLevelCount: 20,
        note: '第二章完整使用 5x5 -> 6x6 过桥路由，把 5x5 做成稳定主力，再引入 6x6。',
    },
    {
        chapterId: 'chapter-03',
        liveLevelCount: 20,
        productionLevelCount: 20,
        note: '第三章完整使用 6x6 -> 7x7 过桥路由，承接中段留存主力盘面。',
    },
    {
        chapterId: 'chapter-04',
        liveLevelCount: 20,
        productionLevelCount: 20,
        note: '第四章使用 7x7 -> 8x8 路由，负责内容量升级，但不做硬拐点。',
    },
    {
        chapterId: 'chapter-05',
        liveLevelCount: 20,
        productionLevelCount: 20,
        note: '第五章先用 8x8 收尾，再进入 9x9 主体与 10x10 少量展示。',
    },
];

export const MAINLINE_LIVE_LEVEL_CAP = MAINLINE_CHAPTER_ROLLOUTS.reduce((sum, entry) => sum + entry.liveLevelCount, 0);
export const MAINLINE_PRODUCTION_LEVEL_TARGET = MAINLINE_CHAPTER_ROLLOUTS.reduce(
    (sum, entry) => sum + entry.productionLevelCount,
    0,
);

function getRouteIdForChapter(chapterId: string): string {
    const binding = CURRENT_CHAPTER_LEVEL_POOL_BINDINGS.find((entry) => entry.chapterId === chapterId);
    const routeId = binding ? binding.routeId : null;
    if (!routeId) {
        throw new Error(`No route binding configured for chapter ${chapterId}.`);
    }
    return routeId;
}

function getRolloutLevelCount(rollout: MainlineCampaignChapterRollout, mode: MainlineCampaignRolloutMode): number {
    return mode === 'live' ? rollout.liveLevelCount : rollout.productionLevelCount;
}

export function getMainlineChapterRollout(chapterId: string): MainlineCampaignChapterRollout | null {
    for (let index = 0; index < MAINLINE_CHAPTER_ROLLOUTS.length; index += 1) {
        const entry = MAINLINE_CHAPTER_ROLLOUTS[index];
        if (entry.chapterId === chapterId) {
            return entry;
        }
    }
    return null;
}

export function buildMainlineCampaignBucketEntries(
    mode: MainlineCampaignRolloutMode = 'live',
): MainlineCampaignBucketEntry[] {
    const entries: MainlineCampaignBucketEntry[] = [];
    let globalLevelIndex = 0;

    for (let rolloutIndex = 0; rolloutIndex < MAINLINE_CHAPTER_ROLLOUTS.length; rolloutIndex += 1) {
        const rollout = MAINLINE_CHAPTER_ROLLOUTS[rolloutIndex];
        let chapter = null;
        for (let chapterIndex = 0; chapterIndex < CHAPTER_DEFINITIONS.length; chapterIndex += 1) {
            const chapterEntry = CHAPTER_DEFINITIONS[chapterIndex];
            if (chapterEntry.id === rollout.chapterId) {
                chapter = chapterEntry;
                break;
            }
        }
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
