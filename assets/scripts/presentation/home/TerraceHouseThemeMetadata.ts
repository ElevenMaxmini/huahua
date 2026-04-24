export const TERRACE_HOUSE_THEME_MANIFEST = {
    themeId: 'terrace-house',
    seriesId: 'series-terrace-house',
    sourceArt: {
        width: 768,
        height: 1365,
    },
    portraitCrop: {
        leftPercent: 0,
        bottomPercent: 0,
        widthScale: 1,
        heightScale: 1,
    },
    showcaseElementOrder: ['grass', 'pots', 'tree', 'house', 'fountain', 'lights'],
    nodeIds: ['grass', 'pots', 'tree', 'house', 'fountain', 'lights'],
    slotIds: ['chapter-02-slot-01', 'chapter-02-slot-02', 'chapter-02-slot-03'],
} as const;

export const TERRACE_HOUSE_SHOWCASE_NODE_COPY = [
    { title: '\u7a97\u8fb9\u85e4\u8513', cost: 0 },
    { title: '\u5de6\u7a97\u82b1\u76c6', cost: 10 },
    { title: '\u9605\u8bfb\u6c99\u53d1', cost: 14 },
    { title: '\u5730\u57ab\u62b1\u6795', cost: 18 },
    { title: '\u8336\u58f6\u8fb9\u51e0', cost: 16 },
    { title: '\u53f3\u7a97\u82b1\u76c6', cost: 20 },
] as const;

export const TERRACE_HOUSE_SHOWCASE_LAYER_KEYS = [
    'portraitGrassLayer',
    'portraitPotsLayer',
    'portraitTreeLayer',
    'portraitHouseLayer',
    'portraitFountainLayer',
    'portraitLightsLayer',
] as const;

export const TERRACE_HOUSE_ART_RESOURCES = {
    houseLine: 'garden/terrace-house/hero-scene-line',
    houseComplete: 'garden/terrace-house/hero-scene',
    portraitLine: 'garden/terrace-house/house-line',
    portraitComplete: 'garden/terrace-house/house-complete',
    grass: 'garden/terrace-house/grass',
    pots: 'garden/terrace-house/pots',
    tree: 'garden/terrace-house/tree',
    house: 'garden/terrace-house/house',
    fountain: 'garden/terrace-house/fountain',
    lights: 'garden/terrace-house/lights',
    portraitGrassLayer: 'garden/terrace-house/portrait-grass',
    portraitPotsLayer: 'garden/terrace-house/portrait-pots',
    portraitTreeLayer: 'garden/terrace-house/portrait-tree',
    portraitHouseLayer: 'garden/terrace-house/portrait-house',
    portraitFountainLayer: 'garden/terrace-house/portrait-fountain',
    portraitLightsLayer: 'garden/terrace-house/portrait-lights',
} as const;

export const TERRACE_HOUSE_LAYER_LAYOUT = {
    houseLine: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.025, hiddenOpacity: 0.06 },
    houseComplete: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.03, hiddenOpacity: 0.24 },
    portraitLine: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.015, hiddenOpacity: 0.04 },
    portraitComplete: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.02, hiddenOpacity: 0.18 },
    portraitGrassLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitPotsLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitTreeLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitHouseLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitFountainLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitLightsLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    grass: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.04, hiddenOpacity: 0 },
    pots: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.04, hiddenOpacity: 0 },
    tree: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.05, hiddenOpacity: 0 },
    house: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.05, hiddenOpacity: 0 },
    fountain: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.05, hiddenOpacity: 0 },
    lights: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.03, hiddenOpacity: 0 },
} as const;

export const TERRACE_HOUSE_LAYER_ORDER = [
    'portraitComplete',
    'portraitLine',
    'portraitLightsLayer',
    'portraitTreeLayer',
    'portraitGrassLayer',
    'portraitHouseLayer',
    'portraitPotsLayer',
    'portraitFountainLayer',
    'houseComplete',
    'houseLine',
    'grass',
    'pots',
    'tree',
    'house',
    'fountain',
    'lights',
] as const;

export const TERRACE_HOUSE_SLOT_LAYOUT = {
    'chapter-02-slot-01': {
        slotId: 'chapter-02-slot-01',
        xPercent: 31.5,
        yPercent: 69.0,
        slotSizePercent: 0.122,
        faceScale: 0.3,
        faceSmile: 0.28,
        unlockNodeCount: 2,
    },
    'chapter-02-slot-02': {
        slotId: 'chapter-02-slot-02',
        xPercent: 79.5,
        yPercent: 60.5,
        slotSizePercent: 0.15,
        faceScale: 0.34,
        faceSmile: 0.55,
        unlockNodeCount: 4,
    },
    'chapter-02-slot-03': {
        slotId: 'chapter-02-slot-03',
        xPercent: 55.5,
        yPercent: 16.0,
        slotSizePercent: 0.12,
        faceScale: 0.28,
        faceSmile: 0.72,
        unlockNodeCount: 6,
    },
} as const;

export const TERRACE_HOUSE_NODE_BOUNDS = {
    grass: {
        left: 0.4388,
        top: 0.0139,
        right: 1.0,
        bottom: 0.4015,
    },
    pots: {
        left: 0.0,
        top: 0.5062,
        right: 0.4362,
        bottom: 0.6681,
    },
    tree: {
        left: 0.2669,
        top: 0.5245,
        right: 0.8568,
        bottom: 0.9077,
    },
    house: {
        left: 0.0469,
        top: 0.7333,
        right: 0.9596,
        bottom: 0.948,
    },
    fountain: {
        left: 0.8164,
        top: 0.6271,
        right: 0.9961,
        bottom: 0.7443,
    },
    lights: {
        left: 0.7904,
        top: 0.4505,
        right: 1.0,
        bottom: 0.622,
    },
} as const;
