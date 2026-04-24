export interface ChallengeUnlockRule {
    type: 'complete_chapter';
    chapterId: string;
}

export interface ChallengeStarPenalty {
    lampMaxStars: number;
    revealMaxStars: number;
}

export interface ChallengeLevelDefinition {
    challengeLevelId: string;
    sourceLevelId: string;
    difficulty: 'simple' | 'normal' | 'hard';
    timeLimit: number;
    time2Star: number;
    time3Star: number;
    allowLamp: boolean;
    allowReveal: boolean;
    starPenalty: ChallengeStarPenalty;
}

export interface ChallengeStarChestDefinition {
    stars: number;
    chestId: string;
}

export interface ChallengeGroupDefinition {
    id: string;
    name: string;
    chapterId: string;
    seriesId: string;
    unlockRule: ChallengeUnlockRule;
    description: string;
    levelCount: number;
    totalStars: number;
    levels: ChallengeLevelDefinition[];
    starChests: ChallengeStarChestDefinition[];
}

export const CHALLENGE_GROUPS: ChallengeGroupDefinition[] = [
    {
        id: 'challenge-ch01',
        name: '\u6668\u5149\u8bd5\u70bc',
        chapterId: 'chapter-01',
        seriesId: 'series-morning-courtyard',
        unlockRule: {
            type: 'complete_chapter',
            chapterId: 'chapter-01',
        },
        description: 'Timed challenge set sampled from the formal 15-level morning courtyard chapter.',
        levelCount: 9,
        totalStars: 27,
        levels: [
            {
                challengeLevelId: 'challenge-ch01-01',
                sourceLevelId: 'CH01-L003',
                difficulty: 'simple',
                timeLimit: 180,
                time2Star: 120,
                time3Star: 75,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-02',
                sourceLevelId: 'CH01-L005',
                difficulty: 'simple',
                timeLimit: 180,
                time2Star: 118,
                time3Star: 72,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-03',
                sourceLevelId: 'CH01-L006',
                difficulty: 'simple',
                timeLimit: 170,
                time2Star: 110,
                time3Star: 70,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-04',
                sourceLevelId: 'CH01-L008',
                difficulty: 'normal',
                timeLimit: 240,
                time2Star: 165,
                time3Star: 105,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-05',
                sourceLevelId: 'CH01-L009',
                difficulty: 'normal',
                timeLimit: 240,
                time2Star: 160,
                time3Star: 100,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-06',
                sourceLevelId: 'CH01-L011',
                difficulty: 'normal',
                timeLimit: 230,
                time2Star: 155,
                time3Star: 98,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-07',
                sourceLevelId: 'CH01-L013',
                difficulty: 'hard',
                timeLimit: 300,
                time2Star: 210,
                time3Star: 135,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-08',
                sourceLevelId: 'CH01-L014',
                difficulty: 'hard',
                timeLimit: 300,
                time2Star: 205,
                time3Star: 132,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
            {
                challengeLevelId: 'challenge-ch01-09',
                sourceLevelId: 'CH01-L015',
                difficulty: 'hard',
                timeLimit: 320,
                time2Star: 220,
                time3Star: 140,
                allowLamp: true,
                allowReveal: false,
                starPenalty: {
                    lampMaxStars: 2,
                    revealMaxStars: 2,
                },
            },
        ],
        starChests: [
            {
                stars: 9,
                chestId: 'seed-common-01',
            },
            {
                stars: 18,
                chestId: 'fertilizer-box-01',
            },
            {
                stars: 27,
                chestId: 'seed-rare-01',
            },
        ],
    },
];
