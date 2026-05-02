import type { BoardSizeTier } from './LevelDefinition';
import type { MainlineSolvePressureTier } from './MainlineLevelPoolPlan';

export interface SecondsRange {
    min: number;
    max: number;
}

export interface MinutesRange {
    min: number;
    max: number;
}

export interface MainlineBucketExperienceAcceptance {
    bucketId: string;
    boardSize: BoardSizeTier;
    solvePressure: MainlineSolvePressureTier;
    emotionalGoal: string;
    firstClearSeconds: SecondsRange;
    firstTryClearRateMin: number;
    threePlusAttemptsRateMax: number;
    hintUseRateMax: number;
    midLevelQuitRateMax: number;
}

export interface MainlineChapterPhaseAcceptance {
    phaseId: string;
    chapterId: string;
    levelStart: number;
    levelEnd: number;
    bucketMix: string[];
    emotionalGoal: string;
    rewardMoment: string;
    cumulativePlayMinutes: MinutesRange;
    averageFirstClearSeconds: SecondsRange;
    firstTryClearRateMin: number;
    hintUseRateMax: number;
    phaseAbandonRateMax: number;
    isPostChapterExtension?: boolean;
}

export interface MainlineCurveGuardrail {
    guardrailId: string;
    title: string;
    rule: string;
    why: string;
}

function seconds(min: number, max: number): SecondsRange {
    return { min, max };
}

function minutes(min: number, max: number): MinutesRange {
    return { min, max };
}

function bucketAcceptance(
    boardSize: BoardSizeTier,
    solvePressure: MainlineSolvePressureTier,
    firstClearSeconds: SecondsRange,
    firstTryClearRateMin: number,
    threePlusAttemptsRateMax: number,
    hintUseRateMax: number,
    midLevelQuitRateMax: number,
    emotionalGoal: string,
): MainlineBucketExperienceAcceptance {
    return {
        bucketId: `${boardSize}-${solvePressure}`,
        boardSize,
        solvePressure,
        emotionalGoal,
        firstClearSeconds,
        firstTryClearRateMin,
        threePlusAttemptsRateMax,
        hintUseRateMax,
        midLevelQuitRateMax,
    };
}

export const MAINLINE_BUCKET_EXPERIENCE_ACCEPTANCE: MainlineBucketExperienceAcceptance[] = [
    bucketAcceptance('4x4', 'gentle', seconds(20, 45), 0.82, 0.08, 0.1, 0.03, '看懂规则，并立即建立“我能解出来”的信心。'),
    bucketAcceptance('4x4', 'standard', seconds(35, 65), 0.72, 0.12, 0.15, 0.04, '开始专注推理，但仍然保持轻松。'),
    bucketAcceptance('4x4', 'dense', seconds(50, 85), 0.6, 0.18, 0.22, 0.05, '感受到收束压力，但不出现明显烦躁。'),
    bucketAcceptance('5x5', 'gentle', seconds(45, 80), 0.7, 0.15, 0.18, 0.05, '明确感知棋盘变大，但不会立刻被劝退。'),
    bucketAcceptance('5x5', 'standard', seconds(60, 105), 0.6, 0.2, 0.24, 0.06, '开始主动找链路，进入稳定主线状态。'),
    bucketAcceptance('5x5', 'dense', seconds(80, 130), 0.5, 0.26, 0.3, 0.08, '作为 5x5 收尾，能紧，但不能让人失去耐心。'),
    bucketAcceptance('6x6', 'gentle', seconds(70, 120), 0.58, 0.22, 0.25, 0.07, '开始接受更长推导链，但体验仍应顺滑。'),
    bucketAcceptance('6x6', 'standard', seconds(95, 150), 0.48, 0.3, 0.32, 0.09, '形成中盘主力体验，玩家需要主动整理信息。'),
    bucketAcceptance('6x6', 'dense', seconds(120, 180), 0.4, 0.36, 0.38, 0.11, '压力明显上升，但解法路径必须可解释。'),
    bucketAcceptance('7x7', 'gentle', seconds(90, 145), 0.5, 0.28, 0.3, 0.08, '接受盘面升级，但仍然觉得值得继续。'),
    bucketAcceptance('7x7', 'standard', seconds(120, 180), 0.42, 0.35, 0.36, 0.1, '中后段的标准主力，强调信息整理而不是死算。'),
    bucketAcceptance('7x7', 'dense', seconds(150, 220), 0.34, 0.42, 0.42, 0.12, '可以明显吃力，但不允许变成靠试错排雷。'),
    bucketAcceptance('8x8', 'gentle', seconds(110, 170), 0.44, 0.32, 0.34, 0.1, '帮助玩家适应大盘节奏，而不是被大盘吓退。'),
    bucketAcceptance('8x8', 'standard', seconds(145, 215), 0.36, 0.4, 0.4, 0.12, '大盘主力期，体验应偏专注而不是偏疲劳。'),
    bucketAcceptance('8x8', 'dense', seconds(180, 260), 0.3, 0.48, 0.46, 0.14, '高压桥接档，只适合在已有稳定留存后使用。'),
    bucketAcceptance('9x9', 'gentle', seconds(130, 195), 0.38, 0.38, 0.38, 0.12, '后期入口，偏规划感，不偏混乱感。'),
    bucketAcceptance('9x9', 'standard', seconds(170, 245), 0.32, 0.46, 0.44, 0.14, '后期主线应考整体规划，而不是拖时间。'),
    bucketAcceptance('9x9', 'dense', seconds(210, 300), 0.26, 0.54, 0.5, 0.16, '只适合强留存池，不能作为常规主线大面积投放。'),
    bucketAcceptance('10x10', 'gentle', seconds(150, 225), 0.34, 0.42, 0.42, 0.13, '先验证可读和可玩，再谈量产。'),
    bucketAcceptance('10x10', 'standard', seconds(195, 280), 0.28, 0.5, 0.48, 0.15, '终局主力档，必须有层次，不接受机械耗时。'),
    bucketAcceptance('10x10', 'dense', seconds(240, 340), 0.22, 0.58, 0.54, 0.18, '只作为顶级高压内容保留，不作为首发常规内容。'),
];

export const MAINLINE_CHAPTER_PHASE_ACCEPTANCE: MainlineChapterPhaseAcceptance[] = [
    {
        phaseId: 'chapter-01-phase-01',
        chapterId: 'chapter-01',
        levelStart: 1,
        levelEnd: 3,
        bucketMix: ['4x4-gentle'],
        emotionalGoal: '玩家明确知道自己看懂了，并愿意继续点下一关。',
        rewardMoment: '完成第一层小院建立，形成“我已经走进画里”的感受。',
        cumulativePlayMinutes: minutes(4, 6),
        averageFirstClearSeconds: seconds(25, 45),
        firstTryClearRateMin: 0.82,
        hintUseRateMax: 0.1,
        phaseAbandonRateMax: 0.03,
    },
    {
        phaseId: 'chapter-01-phase-02',
        chapterId: 'chapter-01',
        levelStart: 4,
        levelEnd: 6,
        bucketMix: ['4x4-gentle'],
        emotionalGoal: '玩家开始形成稳定推进习惯，主线不会显得卡。',
        rewardMoment: '解锁第 1 花位，第一次感受到“我在往画里添花”。',
        cumulativePlayMinutes: minutes(10, 15),
        averageFirstClearSeconds: seconds(35, 55),
        firstTryClearRateMin: 0.75,
        hintUseRateMax: 0.14,
        phaseAbandonRateMax: 0.05,
    },
    {
        phaseId: 'chapter-01-phase-03',
        chapterId: 'chapter-01',
        levelStart: 7,
        levelEnd: 9,
        bucketMix: ['4x4-standard'],
        emotionalGoal: '玩家开始专注推理，同时仍然觉得场景在继续变漂亮。',
        rewardMoment: '中段结构形成，主题辨识度明显增强。',
        cumulativePlayMinutes: minutes(18, 24),
        averageFirstClearSeconds: seconds(50, 75),
        firstTryClearRateMin: 0.64,
        hintUseRateMax: 0.2,
        phaseAbandonRateMax: 0.07,
    },
    {
        phaseId: 'chapter-01-phase-04',
        chapterId: 'chapter-01',
        levelStart: 10,
        levelEnd: 12,
        bucketMix: ['4x4-standard', '4x4-dense'],
        emotionalGoal: '玩家感受到挑战上升，但能被主视觉推进继续牵住。',
        rewardMoment: '主视觉进入高潮前段，准备开放第 2 花位。',
        cumulativePlayMinutes: minutes(26, 33),
        averageFirstClearSeconds: seconds(65, 95),
        firstTryClearRateMin: 0.56,
        hintUseRateMax: 0.26,
        phaseAbandonRateMax: 0.09,
    },
    {
        phaseId: 'chapter-01-phase-05',
        chapterId: 'chapter-01',
        levelStart: 13,
        levelEnd: 15,
        bucketMix: ['4x4-dense', '5x5-gentle'],
        emotionalGoal: '作为收尾，玩家应该觉得“有压迫感，但值得冲完”。',
        rewardMoment: '第一章完成，玩家获得明确的完成态满足。',
        cumulativePlayMinutes: minutes(34, 42),
        averageFirstClearSeconds: seconds(80, 120),
        firstTryClearRateMin: 0.48,
        hintUseRateMax: 0.32,
        phaseAbandonRateMax: 0.11,
    },
    {
        phaseId: 'chapter-01-extension',
        chapterId: 'chapter-01',
        levelStart: 16,
        levelEnd: 20,
        bucketMix: ['5x5-gentle', '5x5-standard', '5x5-dense'],
        emotionalGoal: '作为正式章节后的补充内容，应更像熟练挑战，不应阻断第一章完成感。',
        rewardMoment: '把 5x5 作为后续章节桥接和挑战前置演练。',
        cumulativePlayMinutes: minutes(46, 60),
        averageFirstClearSeconds: seconds(95, 145),
        firstTryClearRateMin: 0.42,
        hintUseRateMax: 0.36,
        phaseAbandonRateMax: 0.13,
        isPostChapterExtension: true,
    },
];

export const MAINLINE_CURVE_GUARDRAILS: MainlineCurveGuardrail[] = [
    {
        guardrailId: 'curve-no-double-jump',
        title: '相邻阶段不要双跳',
        rule: '相邻 3 关阶段里，最多只允许一个主要变量升级：棋盘增大或压力升档，不能同时双跳。',
        why: '双跳会让玩家把“内容变多”和“更难看懂”叠成同一次挫败。',
    },
    {
        guardrailId: 'curve-pressure-needs-reward',
        title: '压力上升后必须给回报',
        rule: '任何 dense 收尾段，前后 1 个阶段内必须配一个明确奖励时刻，例如花位、节点或主题完成态。',
        why: '否则玩家只感受到压迫，不会感受到推进。',
    },
    {
        guardrailId: 'curve-big-board-gated',
        title: '大盘必须分章节过桥',
        rule: '7x7 以上只能通过 route bridge 方式进入，不能直接空降到新玩家首章或次章。',
        why: '大盘是内容量级升级，不是简单替换旧盘尺寸。',
    },
    {
        guardrailId: 'curve-telemetry-fail-backoff',
        title: '连续两轮超线就降档',
        rule: '同一 bucket 如果连续两轮试玩都超过时长、提示率或三次以上重试阈值，就必须先降压再继续生产。',
        why: '先止损再扩产，比一边量产一边背着错曲线更稳。',
    },
    {
        guardrailId: 'curve-1010-performance-gate',
        title: '10x10 先过性能门',
        rule: '10x10 桶在没有单独通过触控、性能和可读性验证前，不得进入正式主线路由。',
        why: '它首先是设备和交互问题，其次才是难度问题。',
    },
];

export function getBucketExperienceAcceptance(bucketId: string): MainlineBucketExperienceAcceptance | null {
    return MAINLINE_BUCKET_EXPERIENCE_ACCEPTANCE.find((entry) => entry.bucketId === bucketId) ?? null;
}

export function getChapterPhaseAcceptance(chapterId: string): MainlineChapterPhaseAcceptance[] {
    return MAINLINE_CHAPTER_PHASE_ACCEPTANCE.filter((entry) => entry.chapterId === chapterId);
}

export function findChapterPhaseAcceptance(chapterId: string, levelIndexInChapter: number): MainlineChapterPhaseAcceptance | null {
    return (
        MAINLINE_CHAPTER_PHASE_ACCEPTANCE.find(
            (entry) =>
                entry.chapterId === chapterId &&
                levelIndexInChapter >= entry.levelStart &&
                levelIndexInChapter <= entry.levelEnd,
        ) ?? null
    );
}
