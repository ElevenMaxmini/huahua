"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHAPTER_DEFINITIONS = void 0;
exports.getChapterDefinition = getChapterDefinition;
exports.resolveChapterForLevelIndex = resolveChapterForLevelIndex;
exports.getLevelIndexInChapter = getLevelIndexInChapter;
exports.CHAPTER_DEFINITIONS = [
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
        runtimeLevelCount: 15,
        gardenThemeTitle: '\u9732\u53f0\u82b1\u5c45',
    },
    {
        id: 'chapter-03',
        chapterIndex: 3,
        name: '\u73bb\u7483\u82b1\u56ed',
        themeId: 'glass-garden',
        seriesId: 'series-glass-garden',
        mainLevelCount: 15,
        runtimeLevelCount: 15,
        gardenThemeTitle: '\u73bb\u7483\u82b1\u56ed',
    },
];
function getChapterDefinition(chapterIndex) {
    return exports.CHAPTER_DEFINITIONS.find((chapter) => chapter.chapterIndex === chapterIndex) ?? null;
}
function resolveChapterForLevelIndex(levelIndex) {
    let startIndex = 0;
    for (const chapter of exports.CHAPTER_DEFINITIONS) {
        const endIndex = startIndex + chapter.runtimeLevelCount - 1;
        if (levelIndex >= startIndex && levelIndex <= endIndex) {
            return chapter;
        }
        startIndex = endIndex + 1;
    }
    return exports.CHAPTER_DEFINITIONS[exports.CHAPTER_DEFINITIONS.length - 1] ?? null;
}
function getLevelIndexInChapter(levelIndex) {
    let startIndex = 0;
    for (const chapter of exports.CHAPTER_DEFINITIONS) {
        const endIndex = startIndex + chapter.runtimeLevelCount - 1;
        if (levelIndex >= startIndex && levelIndex <= endIndex) {
            return levelIndex - startIndex + 1;
        }
        startIndex = endIndex + 1;
    }
    return levelIndex + 1;
}
