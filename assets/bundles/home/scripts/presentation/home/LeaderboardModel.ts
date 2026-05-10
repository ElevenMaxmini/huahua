import { resolveChapterForLevelIndex } from '../../../../../scripts/presentation/domain/chapter/ChapterDefinition';
import { getMainLevelCount } from '../../../../../scripts/presentation/domain/level/LevelDefinition';
import type { LeaderboardCloudFriendRecord } from '../../../../../scripts/presentation/domain/platform/PlatformServices';
import type {
    ChallengeHomeSummary,
    CodexPageSummary,
    GardenPageSummary,
} from '../../../../../scripts/presentation/domain/progression/ProgressionSystems';
import type { LeaderboardEntrySummary, LeaderboardSummary } from './HomeSceneTypes';

export interface LeaderboardSummaryModelInput {
    progress: { levelIndex: number };
    challenge: ChallengeHomeSummary;
    gardenPage: GardenPageSummary;
    codex: CodexPageSummary;
    refreshCount: number;
    lastRefreshAt: number;
    externalEntries?: LeaderboardCloudFriendRecord[] | null;
    playerOpenId?: string | null;
}

export function buildLeaderboardSummaryModel(input: LeaderboardSummaryModelInput): LeaderboardSummary {
    const { progress, challenge, gardenPage, codex, refreshCount, lastRefreshAt, externalEntries, playerOpenId } = input;
    const playerLevel = progress.levelIndex + 1;
    const playerScore =
        playerLevel * 100 +
        challenge.stars * 8 +
        gardenPage.litNodeCount * 16 +
        gardenPage.placedSlotCount * 22 +
        codex.ownedFlowerCount * 12;
    const playerBaseEntry: Omit<LeaderboardEntrySummary, 'rank'> = {
        name: '\u6211',
        level: playerLevel,
        stars: challenge.stars,
        gardenLit: gardenPage.litNodeCount,
        gardenTotal: gardenPage.totalNodeCount,
        flowers: codex.ownedFlowerCount,
        isPlayer: true,
        score: playerScore,
        chapterName: resolveChapterForLevelIndex(Math.max(0, playerLevel - 1))?.name ?? '\u6668\u5149\u5c0f\u9662',
        statusLabel: `\u4e3b\u7ebf ${playerLevel}  \u661f\u7ea7 ${challenge.stars}  \u82b1\u56ed ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}`,
        streakLabel: '\u672c\u5468\u8fde\u7eed\u95ef\u5173',
    };

    if (externalEntries) {
        const deduped = new Map<string, Omit<LeaderboardEntrySummary, 'rank'>>();
        externalEntries.forEach((source) => {
            if (!source.openId) {
                return;
            }
            const level = Math.max(1, Math.min(getMainLevelCount(), source.level));
            const stars = Math.max(0, source.stars);
            const gardenLit = Math.max(0, source.gardenLit);
            const gardenTotal = Math.max(gardenPage.totalNodeCount, gardenLit, 1);
            const isPlayer = !!playerOpenId && source.openId === playerOpenId;
            deduped.set(source.openId, {
                name: isPlayer ? '\u6211' : source.nickName || '\u5fae\u4fe1\u73a9\u5bb6',
                level,
                stars,
                gardenLit,
                gardenTotal,
                flowers: Math.max(0, source.flowers),
                isPlayer,
                score: Math.max(0, source.score),
                chapterName: resolveChapterForLevelIndex(Math.max(0, level - 1))?.name ?? '\u6668\u5149\u5c0f\u9662',
                statusLabel: `\u4e3b\u7ebf ${level}  \u661f\u7ea7 ${stars}  \u82b1\u56ed ${gardenLit}/${gardenTotal}`,
                streakLabel: isPlayer ? '\u672c\u5468\u8fde\u7eed\u95ef\u5173' : '\u5fae\u4fe1\u597d\u53cb\u6700\u65b0\u8fdb\u5ea6',
            });
        });
        if (!playerOpenId || !deduped.has(playerOpenId)) {
            deduped.set(`local-${playerLevel}`, playerBaseEntry);
        }
        return buildLeaderboardSummaryFromEntries(Array.from(deduped.values()), refreshCount, lastRefreshAt, 'wechat');
    }

    const baseEntries: Array<Omit<LeaderboardEntrySummary, 'rank'>> = [playerBaseEntry];

    const friendNames = ['\u6843\u6843', '\u5c0f\u6ee1', '\u963f\u6a58', '\u56e2\u5b50', '\u67da\u5b50'];
    friendNames.forEach((name, index) => {
        const wave = refreshCount + index * 3 + 1;
        const scoreOffset = ((wave * 17) % 140) - 70;
        const levelOffset = ((wave * 7) % 5) - 2;
        const starOffset = ((wave * 11) % 7) - 3;
        const gardenOffset = ((wave * 5) % 4) - 1;
        const flowerOffset = ((wave * 13) % 3) - 1;
        const level = Math.max(1, Math.min(getMainLevelCount(), playerLevel + levelOffset));
        const stars = Math.max(0, Math.min(challenge.totalStars, challenge.stars + starOffset));
        const gardenLit = Math.max(0, Math.min(gardenPage.totalNodeCount, gardenPage.litNodeCount + gardenOffset));
        const flowers = Math.max(0, Math.min(codex.totalFlowerCount, codex.ownedFlowerCount + flowerOffset));
        baseEntries.push({
            name,
            level,
            stars,
            gardenLit,
            gardenTotal: gardenPage.totalNodeCount,
            flowers,
            isPlayer: false,
            score: playerScore + scoreOffset + levelOffset * 25 + starOffset * 6 + gardenOffset * 10 + flowerOffset * 8,
            chapterName: resolveChapterForLevelIndex(Math.max(0, level - 1))?.name ?? '\u6668\u5149\u5c0f\u9662',
            statusLabel: `\u4e3b\u7ebf ${level}  \u661f\u7ea7 ${stars}  \u82b1\u56ed ${gardenLit}/${gardenPage.totalNodeCount}`,
            streakLabel: index % 2 === 0 ? '\u82b1\u56ed\u51b2\u523a' : '\u661f\u7ea7\u8ffd\u5206',
        });
    });

    return buildLeaderboardSummaryFromEntries(baseEntries, refreshCount, lastRefreshAt, 'mock');
}

function buildLeaderboardSummaryFromEntries(
    sourceEntries: Array<Omit<LeaderboardEntrySummary, 'rank'>>,
    refreshCount: number,
    lastRefreshAt: number,
    source: 'mock' | 'wechat',
): LeaderboardSummary {
    const entries = sourceEntries
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            return b.level - a.level;
        })
        .map((entry, index) => ({
            rank: index + 1,
            ...entry,
        }));

    const playerRank = entries.find((entry) => entry.isPlayer)?.rank ?? 1;
    const playerEntry = entries.find((entry) => entry.isPlayer) ?? entries[0] ?? null;
    const nextRival = entries
        .filter((entry) => !entry.isPlayer && entry.rank < playerRank)
        .sort((a, b) => b.rank - a.rank)[0] ?? null;
    const playerBeatCount = Math.max(0, entries.length - playerRank);
    const refreshMinute = new Date(lastRefreshAt).getMinutes().toString().padStart(2, '0');
    const refreshSecond = new Date(lastRefreshAt).getSeconds().toString().padStart(2, '0');
    const playerScore = playerEntry?.score ?? 0;

    return {
        entries,
        playerRank,
        refreshCount,
        refreshedAtText: `\u521a\u521a\u5237\u65b0 ${refreshMinute}:${refreshSecond}`,
        nextRivalName: nextRival?.name ?? null,
        nextRivalGap: nextRival ? Math.max(1, nextRival.score - playerScore + 1) : 0,
        friendCount: entries.length,
        weeklyRewardLabel: playerRank <= 1 ? '\u672c\u5468\u7b2c1\uff1a\u91d1\u5e01\u793c\u76d2' : playerRank <= 3 ? '\u672c\u5468\u524d3\uff1a\u9633\u5149\u8865\u7ed9' : '\u672c\u5468\u53c2\u4e0e\uff1a\u91d1\u5e01\u8865\u7ed9',
        playerBeatCount,
        source,
    };
}

export function buildLeaderboardLevelRailText(leaderboard: LeaderboardSummary | null): string {
    if (!leaderboard) {
        return '\u597d\u53cb\u6392\u884c\n\u6682\u65e0\u699c\u5355\u6570\u636e';
    }
    const lines = leaderboard.entries.slice(0, 2).map((entry) => {
        const name = entry.isPlayer ? '\u6211' : entry.name;
        return `${entry.rank}. ${name}  \u4e3b\u7ebf${entry.level}  \u661f${entry.stars}  \u82b1\u56ed${entry.gardenLit}/${entry.gardenTotal}`;
    });
    return `\u597d\u53cb\u6392\u884c\n${lines.join('\n')}`;
}

export function buildLeaderboardRewardPreviewText(leaderboard: LeaderboardSummary | null): string {
    if (!leaderboard) {
        return '\u6211\u7684\u8fdb\u5ea6\n\u6682\u65e0';
    }
    const me = leaderboard.entries.find((entry) => entry.isPlayer) ?? leaderboard.entries[0] ?? null;
    if (!me) {
        return '\u6211\u7684\u8fdb\u5ea6\n\u6682\u65e0';
    }
    return `\u6211\u7684\u6392\u4f4d\u5361\n#${me.rank}  \u5f97\u5206 ${me.score}\n\u82b1\u56ed ${me.gardenLit}/${me.gardenTotal}  \u88c5\u9970 ${me.flowers}  \u5df2\u8d85\u8fc7 ${leaderboard.playerBeatCount} \u4f4d`;
}

export function buildLeaderboardHintText(leaderboard: LeaderboardSummary | null): string {
    if (!leaderboard) {
        return '\u70b9\u4e3b\u6309\u94ae\u5237\u65b0\u699c\u5355';
    }
    if (!leaderboard.nextRivalName) {
        return `${leaderboard.weeklyRewardLabel}\n${leaderboard.refreshedAtText}\n\u4f60\u5df2\u7ecf\u5728\u699c\u9996\uff0c\u8bb0\u5f97\u9080\u8bf7\u597d\u53cb\u4e00\u8d77\u73a9`;
    }
    return `${leaderboard.weeklyRewardLabel}\n${leaderboard.refreshedAtText}\n\u4e0b\u4e00\u4f4d\uff1a${leaderboard.nextRivalName}  \u8fd8\u5dee ${leaderboard.nextRivalGap} \u5206`;
}

export function buildLeaderboardEntryOverlayText(entry: LeaderboardEntrySummary): string {
    return `${entry.rank}. ${entry.name}\n${entry.chapterName}\n${entry.statusLabel}\n${entry.streakLabel}`;
}
