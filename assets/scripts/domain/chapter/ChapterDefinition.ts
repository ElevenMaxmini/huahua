export interface ChapterDefinition {
    id: string;
    chapterIndex: number;
    name: string;
    themeId: string;
    mainLevelCount: number;
    runtimeLevelCount: number;
    gardenThemeTitle: string;
}

export const CHAPTER_DEFINITIONS: ChapterDefinition[] = [
    {
        id: 'chapter-01',
        chapterIndex: 1,
        name: '\u6668\u5149\u5c0f\u9662',
        themeId: 'dawn-yard',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '\u6668\u5149\u5c0f\u9662',
    },
];

export function getChapterDefinition(chapterIndex: number): ChapterDefinition | null {
    return CHAPTER_DEFINITIONS.find((chapter) => chapter.chapterIndex === chapterIndex) ?? null;
}

export function resolveChapterForLevelIndex(levelIndex: number): ChapterDefinition | null {
    let startIndex = 0;
    for (const chapter of CHAPTER_DEFINITIONS) {
        const endIndex = startIndex + chapter.runtimeLevelCount - 1;
        if (levelIndex >= startIndex && levelIndex <= endIndex) {
            return chapter;
        }
        startIndex = endIndex + 1;
    }
    return CHAPTER_DEFINITIONS[CHAPTER_DEFINITIONS.length - 1] ?? null;
}

export function getLevelIndexInChapter(levelIndex: number): number {
    let startIndex = 0;
    for (const chapter of CHAPTER_DEFINITIONS) {
        const endIndex = startIndex + chapter.runtimeLevelCount - 1;
        if (levelIndex >= startIndex && levelIndex <= endIndex) {
            return levelIndex - startIndex + 1;
        }
        startIndex = endIndex + 1;
    }
    return levelIndex + 1;
}
