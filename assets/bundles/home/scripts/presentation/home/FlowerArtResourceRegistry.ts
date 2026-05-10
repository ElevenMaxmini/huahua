export interface FlowerArtPresentationConfig {
    resourcePath: string;
    slotScale: number;
    slotOffsetY?: number;
    cardScale: number;
    cardOffsetY?: number;
}

const FLOWER_ART_RESOURCE_REGISTRY: Record<string, FlowerArtPresentationConfig> = {
    'flower-dawn-daisy': {
        resourcePath: 'flower/series-morning-courtyard/flower-dawn-daisy',
        slotScale: 1.02,
        slotOffsetY: 0.02,
        cardScale: 0.94,
    },
    'flower-dawn-sunbloom': {
        resourcePath: 'flower/series-morning-courtyard/flower-dawn-sunbloom',
        slotScale: 0.96,
        slotOffsetY: 0.03,
        cardScale: 0.94,
    },
    'flower-dawn-bellbud': {
        resourcePath: 'flower/series-morning-courtyard/flower-dawn-bellbud',
        slotScale: 1.02,
        slotOffsetY: 0.022,
        cardScale: 0.9,
        cardOffsetY: -0.02,
    },
    'flower-dawn-rose': {
        resourcePath: 'flower/series-morning-courtyard/flower-dawn-rose',
        slotScale: 1.12,
        slotOffsetY: 0.035,
        cardScale: 0.92,
        cardOffsetY: 0.01,
    },
};

export function getFlowerArtPresentationConfig(artAssetId: string | null | undefined): FlowerArtPresentationConfig | null {
    if (!artAssetId) {
        return null;
    }
    return FLOWER_ART_RESOURCE_REGISTRY[artAssetId] ?? null;
}
