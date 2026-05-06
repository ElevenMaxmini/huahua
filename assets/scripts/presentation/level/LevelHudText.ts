import { OverlayState } from './LevelTypes';

export interface TutorialHudText {
    header: string;
    chapter: string;
    rule: string;
    primary: string;
    bottle: string;
    lives: string;
}

export interface MainHudText {
    header: string;
    chapter: string;
    rule: string;
    remain: string;
}

export function buildTutorialHudText(
    tutorialLevelIndex: number,
    bubbleTexts: string[],
    fallbackMessage: string,
    primaryLabel: string,
    sunshine: number,
    lives: number,
): TutorialHudText {
    return {
        header: `\u6559\u7a0b ${tutorialLevelIndex + 1}/2`,
        chapter: '\u8df3\u8fc7',
        rule: bubbleTexts.join('\n') || fallbackMessage,
        primary: primaryLabel,
        bottle: `\u9633\u5149 ${sunshine}`,
        lives: `\u751f\u547d ${renderLives(lives)}`,
    };
}

export function buildMainHudText(
    levelIndex: number,
    chapterName: string,
    remainingFlowers: number,
    stageLabel?: string | null,
): MainHudText {
    const headerSuffix = stageLabel ? ` \u00b7 ${stageLabel}` : '';
    return {
        header: `\u7b2c ${levelIndex + 1} \u5173${headerSuffix}`,
        chapter: `${chapterName} / \u6b63\u5f0f\u5173\u5361`,
        rule: '\u6bcf\u79cd\u989c\u8272 1 \u6735  \u00b7  \u6bcf\u884c\u6bcf\u5217 1 \u6735  \u00b7  \u82b1\u82b1\u4e0d\u76f8\u90bb',
        remain: `\u5269\u4f59\u82b1\u6735 ${remainingFlowers}`,
    };
}

export function formatLevelTimer(totalSeconds: number): string {
    const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
    const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
    const seconds = String(safeSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}

export function getOverlayCopy(state: OverlayState): string {
    switch (state) {
        case 'fail':
            return '\u6311\u6218\u5931\u8d25\n\u70b9\u51fb\u4efb\u610f\u4f4d\u7f6e\u91cd\u5f00\u672c\u5173';
        case 'tutorial-complete':
            return '\u6559\u7a0b\u5b8c\u6210\n\u70b9\u51fb\u6311\u6218\u7b2c 1 \u5173';
        case 'win':
            return '\u8fc7\u5173\u4e86\n\u70b9\u51fb\u8fdb\u5165\u4e0b\u4e00\u5173';
        case 'milestone':
            return '\u65b0\u9636\u6bb5\u5f00\u542f\n\u70b9\u51fb\u5f00\u59cb\u6311\u6218';
        default:
            return '';
    }
}

export function renderLives(lives: number): string {
    return lives > 0 ? '\u2665'.repeat(lives) : '0';
}
