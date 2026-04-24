import {
    DAWN_YARD_ART_RESOURCES,
    DAWN_YARD_LAYER_LAYOUT,
    DAWN_YARD_LAYER_ORDER,
    DAWN_YARD_NODE_BOUNDS,
    DAWN_YARD_SHOWCASE_LAYER_KEYS,
    DAWN_YARD_SHOWCASE_NODE_COPY,
    DAWN_YARD_SLOT_LAYOUT,
    DAWN_YARD_THEME_MANIFEST,
} from './DawnYardThemeMetadata';
import {
    TERRACE_HOUSE_ART_RESOURCES,
    TERRACE_HOUSE_LAYER_LAYOUT,
    TERRACE_HOUSE_LAYER_ORDER,
    TERRACE_HOUSE_NODE_BOUNDS,
    TERRACE_HOUSE_SHOWCASE_LAYER_KEYS,
    TERRACE_HOUSE_SHOWCASE_NODE_COPY,
    TERRACE_HOUSE_SLOT_LAYOUT,
    TERRACE_HOUSE_THEME_MANIFEST,
} from './TerraceHouseThemeMetadata';

type GardenThemeManifestLiteral = typeof DAWN_YARD_THEME_MANIFEST | typeof TERRACE_HOUSE_THEME_MANIFEST;
export type GardenThemeArtKey = keyof typeof DAWN_YARD_ART_RESOURCES | keyof typeof TERRACE_HOUSE_ART_RESOURCES;
export type GardenThemeShowcaseElementKey = GardenThemeManifestLiteral['showcaseElementOrder'][number];
export type GardenThemeShowcaseNodeCopy =
    | (typeof DAWN_YARD_SHOWCASE_NODE_COPY)[number]
    | (typeof TERRACE_HOUSE_SHOWCASE_NODE_COPY)[number];

export interface GardenThemeLayerLayout {
    xPercent: number;
    yPercent: number;
    widthPercent: number;
    pulseAmount?: number;
    hiddenOpacity?: number;
}

export interface GardenThemeSourceArtSize {
    width: number;
    height: number;
}

export interface GardenThemePortraitCrop {
    leftPercent: number;
    bottomPercent: number;
    widthScale: number;
    heightScale: number;
}

export interface GardenThemeManifest {
    themeId: string;
    seriesId: string;
    sourceArt: GardenThemeSourceArtSize;
    portraitCrop: GardenThemePortraitCrop;
    showcaseElementOrder: readonly GardenThemeShowcaseElementKey[];
    nodeIds: readonly string[];
    slotIds: readonly string[];
}

export interface GardenThemeNodeBounds {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface GardenThemeSlotLayoutConfig {
    slotId: string;
    xPercent: number;
    yPercent: number;
    slotSizePercent: number;
    faceScale: number;
    faceSmile: number;
    unlockNodeCount: number;
}

export interface GardenThemeAssetBundle {
    manifest: GardenThemeManifest;
    showcaseNodeCopy: readonly GardenThemeShowcaseNodeCopy[];
    showcaseLayerKeys: readonly GardenThemeArtKey[];
    artResources: Partial<Record<GardenThemeArtKey, string>>;
    layerLayout: Partial<Record<GardenThemeArtKey, GardenThemeLayerLayout>>;
    layerOrder: readonly GardenThemeArtKey[];
    slotLayout: Record<string, GardenThemeSlotLayoutConfig>;
    nodeBounds: Partial<Record<GardenThemeShowcaseElementKey, GardenThemeNodeBounds>>;
}

export const DAWN_YARD_THEME_ASSET_BUNDLE: GardenThemeAssetBundle = {
    manifest: DAWN_YARD_THEME_MANIFEST as GardenThemeManifest,
    showcaseNodeCopy: [...DAWN_YARD_SHOWCASE_NODE_COPY],
    showcaseLayerKeys: [...DAWN_YARD_SHOWCASE_LAYER_KEYS],
    artResources: { ...DAWN_YARD_ART_RESOURCES },
    layerLayout: { ...DAWN_YARD_LAYER_LAYOUT },
    layerOrder: [...DAWN_YARD_LAYER_ORDER],
    slotLayout: { ...DAWN_YARD_SLOT_LAYOUT },
    nodeBounds: { ...DAWN_YARD_NODE_BOUNDS },
};

export const TERRACE_HOUSE_THEME_ASSET_BUNDLE: GardenThemeAssetBundle = {
    manifest: TERRACE_HOUSE_THEME_MANIFEST as GardenThemeManifest,
    showcaseNodeCopy: [...TERRACE_HOUSE_SHOWCASE_NODE_COPY],
    showcaseLayerKeys: [...TERRACE_HOUSE_SHOWCASE_LAYER_KEYS],
    artResources: { ...TERRACE_HOUSE_ART_RESOURCES },
    layerLayout: { ...TERRACE_HOUSE_LAYER_LAYOUT },
    layerOrder: [...TERRACE_HOUSE_LAYER_ORDER],
    slotLayout: { ...TERRACE_HOUSE_SLOT_LAYOUT },
    nodeBounds: { ...TERRACE_HOUSE_NODE_BOUNDS },
};

const GARDEN_THEME_ASSET_REGISTRY: Record<string, GardenThemeAssetBundle> = {
    [DAWN_YARD_THEME_ASSET_BUNDLE.manifest.themeId]: DAWN_YARD_THEME_ASSET_BUNDLE,
    [TERRACE_HOUSE_THEME_ASSET_BUNDLE.manifest.themeId]: TERRACE_HOUSE_THEME_ASSET_BUNDLE,
};

export function getGardenThemeAssetBundle(themeId: string): GardenThemeAssetBundle | null {
    return GARDEN_THEME_ASSET_REGISTRY[themeId] ?? null;
}

export function isRegisteredGardenTheme(themeId: string): boolean {
    return !!GARDEN_THEME_ASSET_REGISTRY[themeId];
}

export function listRegisteredGardenThemeIds(): string[] {
    return Object.keys(GARDEN_THEME_ASSET_REGISTRY);
}
