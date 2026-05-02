export const DAWN_YARD_THEME_MANIFEST = {
    themeId: 'dawn-yard',
    seriesId: 'series-morning-courtyard',
    sourceArt: {
        width: 768,
        height: 1365,
    },
    portraitCrop: {
        leftPercent: 18.75,
        bottomPercent: 20.913884,
        widthScale: 0.625,
        heightScale: 0.456942,
    },
    showcaseElementOrder: ['grass', 'arch', 'bench', 'path', 'flowerbed', 'bloom'],
    nodeIds: ['grass', 'arch', 'bench', 'path', 'flowerbed', 'bloom'],
    slotIds: ['chapter-01-slot-01', 'chapter-01-slot-02'],
} as const;

export const DAWN_YARD_SHOWCASE_NODE_COPY = [
    { title: '庭前草丛', cost: 8 },
    { title: '藤蔓小屋', cost: 10 },
    { title: '晨光画架', cost: 12 },
    { title: '石板花径', cost: 14 },
    { title: '右侧花境', cost: 17 },
    { title: '左侧花境', cost: 20 },
] as const;

export const DAWN_YARD_SHOWCASE_LAYER_KEYS = [
    'portraitGrassLayer',
    'portraitArchLayer',
    'portraitBenchLayer',
    'portraitPathLayer',
    'portraitFlowerbedLayer',
    'portraitBloomLayer',
] as const;

export const DAWN_YARD_ART_RESOURCES = {
    houseLine: 'garden/dawn-yard/hero-scene-line',
    houseComplete: 'garden/dawn-yard/hero-scene',
    portraitLine: 'garden/dawn-yard/house-line',
    portraitComplete: 'garden/dawn-yard/house-complete',
    grass: 'garden/dawn-yard/grass',
    path: 'garden/dawn-yard/path',
    pots: 'garden/dawn-yard/pots',
    arch: 'garden/dawn-yard/arch',
    bench: 'garden/dawn-yard/bench',
    flowerbed: 'garden/dawn-yard/flowerbed',
    bloom: 'garden/dawn-yard/bloom',
    portraitGrassLayer: 'garden/dawn-yard/portrait-grass',
    portraitArchLayer: 'garden/dawn-yard/portrait-arch',
    portraitBenchLayer: 'garden/dawn-yard/portrait-bench',
    portraitPathLayer: 'garden/dawn-yard/portrait-path',
    portraitFlowerbedLayer: 'garden/dawn-yard/portrait-flowerbed',
    portraitBloomLayer: 'garden/dawn-yard/portrait-bloom',
} as const;

export const DAWN_YARD_LAYER_LAYOUT = {
    houseLine: { xPercent: 50, yPercent: 52, widthPercent: 0.86, pulseAmount: 0.025, hiddenOpacity: 0.06 },
    houseComplete: { xPercent: 50, yPercent: 52, widthPercent: 0.86, pulseAmount: 0.03, hiddenOpacity: 0.24 },
    portraitLine: { xPercent: 50, yPercent: 50, widthPercent: 1.02, pulseAmount: 0.015, hiddenOpacity: 0.04 },
    portraitComplete: { xPercent: 50, yPercent: 50, widthPercent: 1.02, pulseAmount: 0.02, hiddenOpacity: 0.18 },
    portraitGrassLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitArchLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitBenchLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitPathLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitFlowerbedLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    portraitBloomLayer: { xPercent: 50, yPercent: 50, widthPercent: 1.0, pulseAmount: 0.01, hiddenOpacity: 0 },
    grass: { xPercent: 49, yPercent: 74, widthPercent: 0.92, pulseAmount: 0.04, hiddenOpacity: 0 },
    path: { xPercent: 50, yPercent: 72, widthPercent: 0.54, pulseAmount: 0.05, hiddenOpacity: 0 },
    pots: { xPercent: 77, yPercent: 83, widthPercent: 0.24, pulseAmount: 0.05, hiddenOpacity: 0 },
    arch: { xPercent: 18, yPercent: 38, widthPercent: 0.48, pulseAmount: 0.05, hiddenOpacity: 0 },
    bench: { xPercent: 50, yPercent: 40, widthPercent: 0.2, pulseAmount: 0.05, hiddenOpacity: 0 },
    flowerbed: { xPercent: 80, yPercent: 62, widthPercent: 0.34, pulseAmount: 0.03, hiddenOpacity: 0 },
    bloom: { xPercent: 13, yPercent: 82, widthPercent: 0.3, pulseAmount: 0.03, hiddenOpacity: 0 },
} as const;

export const DAWN_YARD_LAYER_ORDER = [
    'portraitComplete',
    'portraitLine',
    'portraitArchLayer',
    'portraitGrassLayer',
    'portraitBenchLayer',
    'portraitPathLayer',
    'portraitFlowerbedLayer',
    'portraitBloomLayer',
    'houseComplete',
    'houseLine',
    'grass',
    'path',
    'pots',
    'arch',
    'bench',
    'flowerbed',
    'bloom',
] as const;

export const DAWN_YARD_SLOT_LAYOUT = {
    'chapter-01-slot-01': {
        slotId: 'chapter-01-slot-01',
        xPercent: 40.4,
        yPercent: 58.5,
        slotSizePercent: 0.138,
        faceScale: 0.36,
        faceSmile: 0.28,
        unlockNodeCount: 10,
    },
    'chapter-01-slot-02': {
        slotId: 'chapter-01-slot-02',
        xPercent: 57.4,
        yPercent: 68.8,
        slotSizePercent: 0.155,
        faceScale: 0.32,
        faceSmile: 0.62,
        unlockNodeCount: 13,
    },
} as const;

export const DAWN_YARD_NODE_BOUNDS = {
    grass: {
        left: 0.0,
        top: 0.4388,
        right: 0.7461,
        bottom: 0.622,
    },
    bench: {
        left: 0.1992,
        top: 0.3875,
        right: 0.5898,
        bottom: 0.7048,
    },
    path: {
        left: 0.2617,
        top: 0.5048,
        right: 1.0,
        bottom: 1.0,
    },
    bloom: {
        left: 0.0,
        top: 0.5824,
        right: 0.5378,
        bottom: 1.0,
    },
    arch: {
        left: 0.0,
        top: 0.1487,
        right: 0.4779,
        bottom: 0.581,
    },
    flowerbed: {
        left: 0.5794,
        top: 0.3158,
        right: 1.0,
        bottom: 0.8608,
    },
} as const;
