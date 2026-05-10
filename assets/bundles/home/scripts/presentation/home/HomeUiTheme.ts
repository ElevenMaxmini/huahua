import { Color } from 'cc';

export const COLORS = {
    bg: new Color(250, 245, 238, 255),
    card: new Color(255, 252, 247, 250),
    cardSoft: new Color(255, 247, 240, 240),
    border: new Color(231, 219, 203, 218),
    text: new Color(67, 63, 58, 255),
    subText: new Color(124, 119, 113, 255),
    primary: new Color(255, 214, 110, 255),
    primaryStroke: new Color(236, 188, 72, 220),
    success: new Color(136, 194, 128, 255),
    warning: new Color(255, 236, 194, 255),
    accentPink: new Color(252, 232, 238, 255),
    accentBlue: new Color(229, 241, 248, 255),
    accentGreen: new Color(234, 245, 229, 255),
    overlay: new Color(46, 33, 24, 126),
};

export const CARD_TEXT_ACCENT = new Color(102, 96, 89, 255);
export const CARD_TEXT_MUTED = new Color(136, 130, 123, 255);

export const HOME_UI = {
    prototypeViewportWidth: 393,
    prototypeViewportHeight: 852,
    shellSideInset: 18,
    shellTopInset: 18,
    shellBottomInset: 18,
    sectionGap: 12,
    compactGap: 10,
    cardRadius: 28,
    cardRadiusLarge: 32,
    chipRadius: 12,
    headerButtonRadius: 18,
    primaryCtaHeight: 44,
    softShadow: new Color(131, 97, 67, 22),
    softGhost: new Color(255, 255, 255, 206),
    warmChip: new Color(255, 248, 231, 255),
    blushChip: new Color(255, 236, 235, 255),
    mintChip: new Color(239, 248, 235, 255),
};

export const PRODUCT_UI_LAYOUT = {
    pageInset: 18,
    pageTopSafe: 24,
    pageBottomSafe: 18,
    sectionGap: 12,
    cardGap: 10,
    cardPaddingLarge: 16,
    cardPaddingMedium: 14,
    cardPaddingSmall: 12,
    radiusLarge: 30,
    radiusMedium: 24,
    radiusSmall: 18,
    chipHeight: 32,
    chipPaddingX: 12,
    buttonHeightPrimary: 52,
    buttonHeightSecondary: 40,
    navButtonSize: 42,
    iconSmall: 18,
    iconMedium: 24,
    iconLarge: 36,
    topStatusMinHeight: 72,
    topStatusMaxHeight: 96,
    progressLaneMinHeight: 44,
    bottomActionMinHeight: 64,
} as const;

export const PRODUCT_UI_TYPE = {
    pageTitle: 22,
    sectionTitle: 18,
    cardTitle: 17,
    valueLarge: 22,
    valueMedium: 18,
    body: 14,
    label: 12,
    hint: 11,
    button: 17,
} as const;

export type TextAlign = 0 | 1 | 2;

export interface RectLayout {
    x: number;
    y: number;
    width: number;
    height: number;
}
