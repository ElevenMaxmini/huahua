export interface ChapterDefinition {
    id: string;
    chapterIndex: number;
    name: string;
    themeId: string;
    seriesId: string;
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
        seriesId: 'series-morning-courtyard',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '\u6668\u5149\u5c0f\u9662',
    },
    {
        id: 'chapter-02',
        chapterIndex: 2,
        name: '\u9732\u53f0\u82b1\u5c45',
        themeId: 'terrace-house',
        seriesId: 'series-terrace-house',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '\u9732\u53f0\u82b1\u5c45',
    },
    {
        id: 'chapter-03',
        chapterIndex: 3,
        name: '\u73bb\u7483\u82b1\u56ed',
        themeId: 'glass-garden',
        seriesId: 'series-glass-garden',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '\u73bb\u7483\u82b1\u56ed',
    },
    {
        id: 'chapter-04',
        chapterIndex: 4,
        name: '\u98ce\u94c3\u5c71\u5f84',
        themeId: 'wind-bell-hill',
        seriesId: 'series-wind-bell-hill',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '\u98ce\u94c3\u5c71\u5f84',
    },
    {
        id: 'chapter-05',
        chapterIndex: 5,
        name: '\u8f89\u5149\u6e2f\u6e7e',
        themeId: 'luminous-harbor',
        seriesId: 'series-luminous-harbor',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '\u8f89\u5149\u6e2f\u6e7e',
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
