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
        name: '晨光小院',
        themeId: 'dawn-yard',
        mainLevelCount: 15,
        runtimeLevelCount: 20,
        gardenThemeTitle: '晨光小院',
    },
];

export function getChapterDefinition(chapterIndex: number): ChapterDefinition | null {
    return CHAPTER_DEFINITIONS.find((chapter) => chapter.chapterIndex === chapterIndex) ?? null;
}
