import { Color, Graphics, Label, Node, UITransform } from 'cc';
import { DailyTaskSummary } from '../domain/progression/ProgressionSystems';
import { drawSunflowerFaceArt } from '../board/SunflowerArt';
import { drawResourceIcon } from '../shared/ResourceIconRenderer';
import { LevelGlyphRenderer } from './LevelGlyphRenderer';
import { FormalRuntimeLayout, RectLayout, TutorialRuntimeLayout } from './LevelRuntimeLayout';

const PROTOTYPE_COLORS = {
    bgTop: new Color(255, 253, 247, 255),
    bgBottom: new Color(246, 239, 229, 218),
    card: new Color(255, 253, 249, 248),
    cardSoft: new Color(255, 247, 240, 238),
    border: new Color(231, 220, 203, 220),
    text: new Color(67, 59, 50, 255),
    subText: new Color(141, 128, 111, 255),
    primary: new Color(255, 214, 103, 255),
    primaryStroke: new Color(242, 194, 76, 210),
    ghost: new Color(247, 242, 234, 238),
    shadow: new Color(110, 80, 52, 22),
    blush: new Color(251, 234, 239, 255),
    mint: new Color(236, 246, 231, 255),
};

export interface FormalHudChromeOptions {
    headerRoot: Node | null;
    sunBottleRoot: Node | null;
    messageRoot: Node | null;
    toolBarRoot: Node | null;
    bottleLabel: Label | null;
    toolBarLabel: Label | null;
    layout: FormalRuntimeLayout;
    sunshine: number;
    coins: number;
    stamina: number;
    maxStamina: number;
    lifeText: string;
    taskSummary: DailyTaskSummary;
    taskTitle?: string;
    taskHeadline?: string;
    taskDetail?: string;
    hintStock: number;
    revealStock: number;
    revealLocked: boolean;
    coordinatesEnabled: boolean;
    bottleHintText?: string;
    spotlightTool?: 'reveal';
}

export interface FallbackHudChromeOptions {
    headerRoot: Node | null;
    sunBottleRoot: Node | null;
    messageRoot: Node | null;
    toolBarRoot: Node | null;
}

export class LevelChromeRenderer {
    private readonly glyphs = new LevelGlyphRenderer();

    drawBackdrop(bgRoot: Node | null, width: number, height: number): void {
        if (!bgRoot) {
            return;
        }

        const transform = bgRoot.getComponent(UITransform) ?? bgRoot.addComponent(UITransform);
        transform.setContentSize(width, height);

        const graphics = bgRoot.getComponent(Graphics) ?? bgRoot.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = PROTOTYPE_COLORS.bgTop;
        graphics.rect(-width / 2, -height / 2, width, height);
        graphics.fill();
    }

    drawTutorialHeader(headerRoot: Node | null, layout: TutorialRuntimeLayout, canvasWidth: number, canvasHeight: number, hasPrimaryButton: boolean): void {
        if (!headerRoot) {
            return;
        }

        this.setTutorialRuntimeLabelsActive(headerRoot, true);
        const legacyTrail = headerRoot.getChildByName('TutorialWelcomeTrailRuntimeLabel');
        if (legacyTrail) {
            legacyTrail.active = false;
        }
        const graphics = headerRoot.getComponent(Graphics) ?? headerRoot.addComponent(Graphics);
        graphics.clear();

        const skipX = layout.skip.x + layout.skip.width / 2 - canvasWidth / 2;
        const skipY = layout.headerHeight / 2 - (layout.skip.y - layout.headerTop + layout.skip.height / 2);
        const welcomeY = layout.headerHeight / 2 + 24 * layout.scale;
        const welcomeIconX = -118 * layout.scale;
        const primaryButtonX = layout.primaryButton.x + layout.primaryButton.width / 2 - canvasWidth / 2;
        const primaryButtonY = layout.headerHeight / 2 - (layout.primaryButton.y - layout.headerTop + layout.primaryButton.height / 2);

        this.setLocalLabel(
            headerRoot,
            'TutorialWelcomeRuntimeLabel',
            '\u6b22\u8fce',
            -66 * layout.scale,
            welcomeY + 1 * layout.scale,
            84 * layout.scale,
            24 * layout.scale,
            18 * layout.scale,
            24 * layout.scale,
            true,
            PROTOTYPE_COLORS.text,
            0,
        );
        this.setLocalLabel(
            headerRoot,
            'TutorialWelcomeHeartRuntimeLabel',
            '\u2665',
            welcomeIconX,
            welcomeY + 1 * layout.scale,
            24 * layout.scale,
            24 * layout.scale,
            22 * layout.scale,
            24 * layout.scale,
            true,
            new Color(232, 111, 139, 255),
        );
        this.setLocalLabel(
            headerRoot,
            'TutorialWelcomeHeartSmallRuntimeLabel',
            '\u2665',
            welcomeIconX + 12 * layout.scale,
            welcomeY + 7 * layout.scale,
            14 * layout.scale,
            14 * layout.scale,
            12 * layout.scale,
            14 * layout.scale,
            true,
            new Color(242, 164, 186, 235),
        );

        graphics.fillColor = PROTOTYPE_COLORS.ghost;
        graphics.roundRect(skipX - layout.skip.width / 2, skipY - layout.skip.height / 2, layout.skip.width, layout.skip.height, 15);
        graphics.fill();
        graphics.lineWidth = 1;
        graphics.strokeColor = new Color(231, 217, 197, 188);
        graphics.roundRect(skipX - layout.skip.width / 2, skipY - layout.skip.height / 2, layout.skip.width, layout.skip.height, 15);
        graphics.stroke();

        if (!hasPrimaryButton) {
            return;
        }

        graphics.fillColor = PROTOTYPE_COLORS.primary;
        graphics.roundRect(
            primaryButtonX - layout.primaryButton.width / 2,
            primaryButtonY - layout.primaryButton.height / 2,
            layout.primaryButton.width,
            layout.primaryButton.height,
            20 * layout.scale,
        );
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = PROTOTYPE_COLORS.primaryStroke;
        graphics.roundRect(
            primaryButtonX - layout.primaryButton.width / 2,
            primaryButtonY - layout.primaryButton.height / 2,
            layout.primaryButton.width,
            layout.primaryButton.height,
            20 * layout.scale,
        );
        graphics.stroke();
    }

    drawFormalHud(options: FormalHudChromeOptions): void {
        this.drawFormalHeader(
            options.headerRoot,
            options.layout,
            options.coins,
            options.stamina,
            options.maxStamina,
            options.lifeText,
        );
        this.drawSunBottleCard(
            options.sunBottleRoot,
            options.bottleLabel,
            options.layout,
            options.sunshine,
            options.bottleHintText,
        );
        this.drawTaskCard(
            options.messageRoot,
            options.layout,
            options.taskSummary,
            options.taskTitle,
            options.taskHeadline,
            options.taskDetail,
        );
        this.drawFormalTools(
            options.toolBarRoot,
            options.toolBarLabel,
            options.layout,
            options.hintStock,
            options.revealStock,
            options.revealLocked,
            options.coordinatesEnabled,
            options.spotlightTool,
        );
    }

    drawFallbackHud(options: FallbackHudChromeOptions): void {
        this.drawFallbackHeader(options.headerRoot);
        this.drawNodePanel(options.messageRoot, 430, 46, 18, new Color(255, 255, 255, 214), new Color(239, 224, 199, 210));
        this.drawNodePanel(options.sunBottleRoot, 192, 52, 18, new Color(255, 255, 255, 226), new Color(241, 218, 177, 220));
        this.drawNodePanel(options.toolBarRoot, 276, 54, 18, new Color(255, 255, 255, 212), new Color(232, 217, 194, 210));
    }

    private drawFallbackHeader(headerRoot: Node | null): void {
        if (!headerRoot) {
            return;
        }
        this.setTutorialRuntimeLabelsActive(headerRoot, false);

        const graphics = headerRoot.getComponent(Graphics) ?? headerRoot.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = new Color(255, 255, 255, 210);
        graphics.roundRect(-238, -76, 476, 42, 18);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = new Color(236, 218, 190, 180);
        graphics.roundRect(-238, -76, 476, 42, 18);
        graphics.stroke();

        graphics.fillColor = new Color(255, 248, 232, 232);
        graphics.roundRect(-96, -128, 192, 32, 16);
        graphics.fill();
        graphics.strokeColor = new Color(235, 206, 151, 210);
        graphics.roundRect(-96, -128, 192, 32, 16);
        graphics.stroke();
    }

    private drawFormalHeader(
        headerRoot: Node | null,
        layout: FormalRuntimeLayout,
        coins: number,
        stamina: number,
        maxStamina: number,
        lifeText: string,
    ): void {
        if (!headerRoot) {
            return;
        }
        this.setTutorialRuntimeLabelsActive(headerRoot, false);

        const graphics = headerRoot.getComponent(Graphics) ?? headerRoot.addComponent(Graphics);
        graphics.clear();
        this.drawResourceStrip(graphics, headerRoot, layout, coins, stamina, maxStamina);
        this.drawHomeNavButton(graphics, layout);
        this.drawRuleStrip(graphics, headerRoot, layout);
        const remainWidth = 136 * layout.scale;
        const lifeWidth = 108 * layout.scale;
        const remainHeight = 28 * layout.scale;
        const capsuleGap = 8 * layout.scale;
        const totalWidth = remainWidth + lifeWidth + capsuleGap;
        const remainX = layout.remain.x + (layout.remain.width - totalWidth) / 2;
        const lifeX = remainX + remainWidth + capsuleGap;
        const remainY = layout.remain.y - 2 * layout.scale;
        this.drawRoundRectScreen(
            graphics,
            remainX,
            remainY,
            remainWidth,
            remainHeight,
            14 * layout.scale,
            PROTOTYPE_COLORS.card,
            PROTOTYPE_COLORS.border,
            layout.canvasWidth,
            layout.canvasHeight,
        );
        const flowerCenter = this.toLocalPoint(remainX + 24 * layout.scale, remainY + remainHeight / 2 + 1 * layout.scale, layout);
        drawSunflowerFaceArt(graphics, flowerCenter.x, flowerCenter.y, 28 * layout.scale, false, 0.18);
        this.drawRoundRectScreen(
            graphics,
            lifeX,
            remainY,
            lifeWidth,
            remainHeight,
            14 * layout.scale,
            PROTOTYPE_COLORS.card,
            PROTOTYPE_COLORS.border,
            layout.canvasWidth,
            layout.canvasHeight,
        );
        const legacyLifeIcon = headerRoot.getChildByName('LifeIconRuntimeLabel');
        if (legacyLifeIcon) {
            legacyLifeIcon.active = false;
        }
        const heartCenter = this.toLocalPoint(
            lifeX + 18 * layout.scale,
            remainY + remainHeight / 2 + 1 * layout.scale,
            layout,
        );
        drawResourceIcon(graphics, 'life', heartCenter.x, heartCenter.y, 8.8 * layout.scale);
        this.setDynamicLabel(
            headerRoot,
            'LifeValueRuntimeLabel',
            `生命 ${lifeText}`,
            lifeX + 28 * layout.scale,
            remainY + 4 * layout.scale,
            lifeWidth - 36 * layout.scale,
            remainHeight - 2 * layout.scale,
            12 * layout.scale,
            true,
            PROTOTYPE_COLORS.text,
            layout,
        );
    }

    private drawHomeNavButton(graphics: Graphics, layout: FormalRuntimeLayout): void {
        this.drawRoundRectScreen(
            graphics,
            layout.homeNav.x,
            layout.homeNav.y,
            layout.homeNav.width,
            layout.homeNav.height,
            layout.homeNav.width / 2,
            new Color(255, 250, 243, 246),
            new Color(232, 203, 150, 228),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        const center = this.toLocalPoint(
            layout.homeNav.x + layout.homeNav.width / 2,
            layout.homeNav.y + layout.homeNav.height / 2,
            layout,
        );
        this.drawHomeGlyph(graphics, center.x, center.y, layout.scale);
    }

    private drawHomeGlyph(graphics: Graphics, centerX: number, centerY: number, scale: number): void {
        graphics.strokeColor = new Color(121, 99, 74, 255);
        graphics.lineWidth = Math.max(1.6, 2 * scale);
        graphics.moveTo(centerX - 10 * scale, centerY - 1 * scale);
        graphics.lineTo(centerX, centerY + 10 * scale);
        graphics.lineTo(centerX + 10 * scale, centerY - 1 * scale);
        graphics.stroke();
        graphics.moveTo(centerX - 7 * scale, centerY - 1 * scale);
        graphics.lineTo(centerX - 7 * scale, centerY - 10 * scale);
        graphics.lineTo(centerX + 7 * scale, centerY - 10 * scale);
        graphics.lineTo(centerX + 7 * scale, centerY - 1 * scale);
        graphics.stroke();
        graphics.moveTo(centerX - 2.5 * scale, centerY - 10 * scale);
        graphics.lineTo(centerX - 2.5 * scale, centerY - 4 * scale);
        graphics.lineTo(centerX + 2.5 * scale, centerY - 4 * scale);
        graphics.lineTo(centerX + 2.5 * scale, centerY - 10 * scale);
        graphics.stroke();
    }

    private drawRuleStrip(graphics: Graphics, parent: Node, layout: FormalRuntimeLayout): void {
        this.drawPrototypeCardScreen(
            graphics,
            layout.ruleStrip.x,
            layout.ruleStrip.y,
            layout.ruleStrip.width,
            layout.ruleStrip.height,
            22 * layout.scale,
            layout,
        );

        const itemWidth = layout.ruleStrip.width / 3;
        const items = [
            { title: '\u6bcf\u79cd\u989c\u8272', desc: '1 \u6735\u82b1\u82b1' },
            { title: '\u6bcf\u884c\u6bcf\u5217', desc: '\u4ec5\u6709 1 \u6735' },
            { title: '\u82b1\u82b1\u4e4b\u95f4', desc: '\u4e0d\u80fd\u76f8\u90bb' },
        ];

        items.forEach((item, index) => {
            const itemX = layout.ruleStrip.x + itemWidth * index;
            if (index > 0) {
                const start = this.toLocalPoint(itemX, layout.ruleStrip.y + 12 * layout.scale, layout);
                const end = this.toLocalPoint(itemX, layout.ruleStrip.y + layout.ruleStrip.height - 12 * layout.scale, layout);
                graphics.lineWidth = 1 * layout.scale;
                graphics.strokeColor = PROTOTYPE_COLORS.border;
                graphics.moveTo(start.x, start.y);
                graphics.lineTo(end.x, end.y);
                graphics.stroke();
            }
            this.setDynamicLabel(
                parent,
                `RuleItemTitleRuntimeLabel${index}`,
                item.title,
                itemX,
                layout.ruleStrip.y + 14 * layout.scale,
                itemWidth,
                18 * layout.scale,
                12 * layout.scale,
                true,
                PROTOTYPE_COLORS.text,
                layout,
                'center',
            );
            this.setDynamicLabel(
                parent,
                `RuleItemDescRuntimeLabel${index}`,
                item.desc,
                itemX,
                layout.ruleStrip.y + 38 * layout.scale,
                itemWidth,
                18 * layout.scale,
                12 * layout.scale,
                true,
                PROTOTYPE_COLORS.subText,
                layout,
                'center',
            );
        });
    }

    private drawResourceStrip(
        graphics: Graphics,
        parent: Node,
        layout: FormalRuntimeLayout,
        coins: number,
        stamina: number,
        maxStamina: number,
    ): void {
        const coinWidth = 76 * layout.scale;
        const coinHeight = 28 * layout.scale;
        const staminaWidth = 132 * layout.scale;
        const staminaHeight = 32 * layout.scale;
        const coinX = layout.chapter.x;
        const coinY = layout.chapter.y + 8 * layout.scale;
        const staminaX = layout.chapter.x + (layout.chapter.width - staminaWidth) / 2;
        const staminaY = layout.chapter.y + 6 * layout.scale;

        this.drawRoundRectScreen(
            graphics,
            coinX,
            coinY,
            coinWidth,
            coinHeight,
            14 * layout.scale,
            PROTOTYPE_COLORS.cardSoft,
            new Color(231, 217, 197, 188),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        let center = this.toLocalPoint(coinX + 16 * layout.scale, coinY + coinHeight / 2, layout);
        drawResourceIcon(graphics, 'coins', center.x, center.y, 9.4 * layout.scale);
        this.setDynamicLabel(parent, 'CoinResourceRuntimeLabel', String(coins), coinX + 28 * layout.scale, coinY + 5 * layout.scale, 42 * layout.scale, 18 * layout.scale, 13 * layout.scale, true, PROTOTYPE_COLORS.text, layout);

        this.drawRoundRectScreen(
            graphics,
            staminaX,
            staminaY,
            staminaWidth,
            staminaHeight,
            16 * layout.scale,
            PROTOTYPE_COLORS.card,
            new Color(231, 217, 197, 188),
            layout.canvasWidth,
            layout.canvasHeight,
        );
        center = this.toLocalPoint(staminaX + 18 * layout.scale, staminaY + staminaHeight / 2, layout);
        drawResourceIcon(graphics, 'stamina', center.x, center.y, 10 * layout.scale);
        this.setDynamicLabel(parent, 'StaminaResourceRuntimeLabel', `${stamina}/${maxStamina}`, staminaX + 34 * layout.scale, staminaY + 6 * layout.scale, 82 * layout.scale, 20 * layout.scale, 13 * layout.scale, true, PROTOTYPE_COLORS.text, layout);
    }

    private drawSunBottleCard(
        sunBottleRoot: Node | null,
        bottleLabel: Label | null,
        layout: FormalRuntimeLayout,
        sunshine: number,
        hintText?: string,
    ): void {
        if (!sunBottleRoot) {
            return;
        }
        const graphics = sunBottleRoot.getComponent(Graphics) ?? sunBottleRoot.addComponent(Graphics);
        graphics.clear();

        const gap = 12 * layout.scale;
        const cardWidth = (layout.bottle.width - gap) / 2;
        const cardHeight = 62 * layout.scale;
        const x = layout.bottle.x;
        const y = layout.bottle.y + 4 * layout.scale;
        this.drawPrototypeCardScreen(
            graphics,
            x,
            y,
            cardWidth,
            cardHeight,
            26 * layout.scale,
            layout,
        );
        this.drawSunBottleObject(graphics, x + 14 * layout.scale, y + 7 * layout.scale, 36 * layout.scale, 46 * layout.scale, sunshine, layout);

        bottleLabel && (bottleLabel.string = '');
        this.setDynamicLabel(sunBottleRoot, 'BottleTitleRuntimeLabel', '\u9633\u5149\u74f6', x + 56 * layout.scale, y + 9 * layout.scale, 72 * layout.scale, 18 * layout.scale, 13 * layout.scale, true, PROTOTYPE_COLORS.text, layout);
        this.setDynamicLabel(sunBottleRoot, 'BottleValueRuntimeLabel', `x ${sunshine}`, x + 56 * layout.scale, y + 27 * layout.scale, 72 * layout.scale, 18 * layout.scale, 12 * layout.scale, true, new Color(227, 166, 43, 255), layout);
        this.setDynamicLabel(
            sunBottleRoot,
            'BottleHintRuntimeLabel',
            hintText ?? '\u8fdb\u5165\u9996\u9875',
            x + 56 * layout.scale,
            y + 44 * layout.scale,
            72 * layout.scale,
            14 * layout.scale,
            10 * layout.scale,
            false,
            PROTOTYPE_COLORS.subText,
            layout,
        );
    }

    private drawTaskCard(
        messageRoot: Node | null,
        layout: FormalRuntimeLayout,
        taskSummary: DailyTaskSummary,
        titleOverride?: string,
        headlineOverride?: string,
        detailOverride?: string,
    ): void {
        if (!messageRoot) {
            return;
        }
        const graphics = messageRoot.getComponent(Graphics) ?? messageRoot.addComponent(Graphics);
        graphics.clear();

        const gap = 12 * layout.scale;
        const cardWidth = (layout.bottle.width - gap) / 2;
        const cardHeight = 62 * layout.scale;
        const x = layout.bottle.x + cardWidth + gap;
        const y = layout.bottle.y + 4 * layout.scale;
        this.drawPrototypeCardScreen(
            graphics,
            x,
            y,
            cardWidth,
            cardHeight,
            26 * layout.scale,
            layout,
        );
        const badge = this.toLocalPoint(x + 29 * layout.scale, y + 30 * layout.scale, layout);
        graphics.fillColor = new Color(255, 243, 195, 255);
        graphics.circle(badge.x, badge.y, 17 * layout.scale);
        graphics.fill();
        this.setDynamicLabel(messageRoot, 'TaskBadgeRuntimeLabel', '\u4efb', x + 12 * layout.scale, y + 13 * layout.scale, 34 * layout.scale, 34 * layout.scale, 16 * layout.scale, true, new Color(211, 157, 21, 255), layout);
        this.setDynamicLabel(messageRoot, 'TaskTitleRuntimeLabel', titleOverride ?? '\u4eca\u65e5\u4efb\u52a1', x + 56 * layout.scale, y + 9 * layout.scale, 82 * layout.scale, 18 * layout.scale, 13 * layout.scale, true, PROTOTYPE_COLORS.text, layout);
        this.setDynamicLabel(messageRoot, 'TaskProgressRuntimeLabel', headlineOverride ?? taskSummary.headline, x + 56 * layout.scale, y + 27 * layout.scale, 82 * layout.scale, 18 * layout.scale, 12 * layout.scale, true, PROTOTYPE_COLORS.text, layout);
        this.setDynamicLabel(messageRoot, 'TaskHintRuntimeLabel', detailOverride ?? taskSummary.detail, x + 56 * layout.scale, y + 44 * layout.scale, 92 * layout.scale, 14 * layout.scale, 10 * layout.scale, false, PROTOTYPE_COLORS.subText, layout);
    }

    private drawFormalTools(
        toolBarRoot: Node | null,
        toolBarLabel: Label | null,
        layout: FormalRuntimeLayout,
        hintStock: number,
        revealStock: number,
        revealLocked: boolean,
        coordinatesEnabled: boolean,
        spotlightTool?: 'reveal',
    ): void {
        if (!toolBarRoot) {
            return;
        }
        const graphics = toolBarRoot.getComponent(Graphics) ?? toolBarRoot.addComponent(Graphics);
        graphics.clear();
        const utilitySize = 54 * layout.scale;
        const buttonWidth = Math.min(86 * layout.scale, (layout.tools.width - utilitySize * 2 - 42 * layout.scale) / 2);
        const gap = (layout.tools.width - utilitySize * 2 - buttonWidth * 2) / 3;
        const startX = layout.tools.x;
        const topY = layout.tools.y;
        const revealX = startX + utilitySize + gap;
        const hintX = revealX + buttonWidth + gap;
        const coordX = hintX + buttonWidth + gap;

        toolBarLabel && (toolBarLabel.string = '');
        this.drawUtilityTool(graphics, toolBarRoot, 'Clear', 'clear', '\u6e05\u7a7a', startX, topY + 8 * layout.scale, utilitySize, false, '', layout);
        this.drawCardTool(
            graphics,
            toolBarRoot,
            'Reveal',
            'reveal',
            '\u76f4\u663e',
            revealLocked ? '\u7b2c4\u5173\u89e3\u9501' : '\u627e\u5230\u82b1\u82b1',
            revealLocked ? '\u9501' : String(revealStock),
            revealX,
            topY,
            buttonWidth,
            layout,
            PROTOTYPE_COLORS.blush,
        );
        if (spotlightTool === 'reveal') {
            this.drawToolSpotlight(graphics, revealX, topY, buttonWidth, 100 * layout.scale, layout);
        }
        this.drawCardTool(
            graphics,
            toolBarRoot,
            'Hint',
            'hint',
            '\u706f\u6ce1',
            '\u6392\u9664\u63d0\u793a',
            String(hintStock),
            hintX,
            topY,
            buttonWidth,
            layout,
            PROTOTYPE_COLORS.mint,
        );
        this.drawUtilityTool(
            graphics,
            toolBarRoot,
            'Coord',
            'coordinate',
            '\u5750\u6807',
            coordX,
            topY + 8 * layout.scale,
            utilitySize,
            coordinatesEnabled,
            coordinatesEnabled ? 'ON' : 'OFF',
            layout,
        );
    }

    private drawToolSpotlight(graphics: Graphics, x: number, y: number, width: number, height: number, layout: FormalRuntimeLayout): void {
        const phase = Date.now() / 520;
        const pulse = (Math.sin(phase) + 1) / 2;
        const innerGrow = (3 + pulse * 3.5) * layout.scale;
        const outerGrow = (8 + pulse * 7) * layout.scale;
        const innerAlpha = 218 + pulse * 30;
        const outerAlpha = 82 + pulse * 78;
        this.drawRoundRectScreen(
            graphics,
            x - innerGrow,
            y - innerGrow,
            width + innerGrow * 2,
            height + innerGrow * 2,
            24 * layout.scale,
            undefined,
            new Color(255, 190, 74, innerAlpha),
            layout.canvasWidth,
            layout.canvasHeight,
            3 * layout.scale,
        );
        this.drawRoundRectScreen(
            graphics,
            x - outerGrow,
            y - outerGrow,
            width + outerGrow * 2,
            height + outerGrow * 2,
            (28 + pulse * 2) * layout.scale,
            undefined,
            new Color(255, 225, 139, outerAlpha),
            layout.canvasWidth,
            layout.canvasHeight,
            2 * layout.scale,
        );
    }

    private drawCardTool(
        graphics: Graphics,
        parent: Node,
        key: string,
        glyph: 'reveal' | 'hint',
        title: string,
        desc: string,
        badge: string,
        x: number,
        y: number,
        width: number,
        layout: FormalRuntimeLayout,
        fillColor = PROTOTYPE_COLORS.card,
    ): void {
        const boxHeight = 64 * layout.scale;
        this.drawPrototypeCardScreen(
            graphics,
            x,
            y,
            width,
            boxHeight,
            20 * layout.scale,
            layout,
            fillColor,
        );
        this.drawToolGlyph(graphics, glyph, x + (width - 42 * layout.scale) / 2, y + 8 * layout.scale, 42 * layout.scale, layout);
        this.drawRoundRectScreen(
            graphics,
            x + width / 2 - 20 * layout.scale,
            y + boxHeight - 12 * layout.scale,
            40 * layout.scale,
            16 * layout.scale,
            8 * layout.scale,
            glyph === 'hint' ? new Color(124, 187, 111, 255) : new Color(226, 138, 171, 255),
            undefined,
            layout.canvasWidth,
            layout.canvasHeight,
        );
        this.setDynamicLabel(parent, `${key}BadgeRuntimeLabel`, badge, x + width / 2 - 20 * layout.scale, y + boxHeight - 12 * layout.scale, 40 * layout.scale, 16 * layout.scale, 10 * layout.scale, true, new Color(255, 255, 255, 255), layout);
        this.setDynamicLabel(parent, `${key}TitleRuntimeLabel`, title, x, y + boxHeight + 4 * layout.scale, width, 18 * layout.scale, 13 * layout.scale, true, new Color(81, 66, 53, 255), layout, 'center');
        this.setDynamicLabel(parent, `${key}DescRuntimeLabel`, desc, x, y + boxHeight + 22 * layout.scale, width, 14 * layout.scale, 10 * layout.scale, false, PROTOTYPE_COLORS.subText, layout, 'center');
    }

    private drawUtilityTool(
        graphics: Graphics,
        parent: Node,
        key: string,
        glyph: 'clear' | 'coordinate',
        title: string,
        x: number,
        y: number,
        size: number,
        active: boolean,
        switchText: string,
        layout: FormalRuntimeLayout,
    ): void {
        const center = this.toLocalPoint(x + size / 2, y + size / 2, layout);
        graphics.fillColor = active ? new Color(230, 242, 222, 255) : new Color(231, 234, 240, 255);
        graphics.circle(center.x, center.y, size / 2);
        graphics.fill();
        graphics.lineWidth = 1;
        graphics.strokeColor = active ? new Color(107, 159, 86, 148) : new Color(184, 190, 198, 184);
        graphics.circle(center.x, center.y, size / 2 - 0.5);
        graphics.stroke();
        this.drawToolGlyph(graphics, glyph, x + size * 0.18, y + size * 0.18, size * 0.64, layout, active);
        if (switchText) {
            this.drawRoundRectScreen(
                graphics,
                x + size * 0.5 - 13 * layout.scale,
                y + size - 8 * layout.scale,
                26 * layout.scale,
                14 * layout.scale,
                7 * layout.scale,
                active ? new Color(126, 199, 102, 255) : new Color(173, 180, 190, 255),
                undefined,
                layout.canvasWidth,
                layout.canvasHeight,
            );
            this.setDynamicLabel(parent, `${key}SwitchRuntimeLabel`, switchText, x + size * 0.5 - 13 * layout.scale, y + size - 8 * layout.scale, 26 * layout.scale, 14 * layout.scale, 8 * layout.scale, true, new Color(255, 255, 255, 255), layout);
        }
        this.setDynamicLabel(parent, `${key}TitleRuntimeLabel`, title, x - 4 * layout.scale, y + size + 8 * layout.scale, size + 8 * layout.scale, 18 * layout.scale, 12 * layout.scale, true, active ? new Color(84, 120, 68, 255) : new Color(105, 113, 123, 255), layout);
    }

    private drawPrototypeCardScreen(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        layout: Pick<FormalRuntimeLayout, 'canvasWidth' | 'canvasHeight'>,
        fillColor = PROTOTYPE_COLORS.card,
        strokeColor = PROTOTYPE_COLORS.border,
    ): void {
        this.drawRoundRectScreen(graphics, x, y + 4, width, height, radius, PROTOTYPE_COLORS.shadow, undefined, layout.canvasWidth, layout.canvasHeight);
        this.drawRoundRectScreen(graphics, x, y, width, height, radius, fillColor, strokeColor, layout.canvasWidth, layout.canvasHeight);
        this.drawRoundRectScreen(
            graphics,
            x + 4,
            y + 4,
            width - 8,
            Math.max(18, height * 0.38),
            Math.max(8, radius - 3),
            new Color(255, 255, 255, 58),
            undefined,
            layout.canvasWidth,
            layout.canvasHeight,
        );
    }

    private drawSunBottleObject(
        graphics: Graphics,
        bottleX: number,
        bottleY: number,
        bottleWidth: number,
        bottleHeight: number,
        sunCount: number,
        layout: FormalRuntimeLayout,
    ): void {
        const capHeight = bottleHeight * 0.18;
        const neckWidth = bottleWidth * 0.5;
        const mouthWidth = bottleWidth * 0.72;
        const bodyX = bottleX + bottleWidth * 0.08;
        const bodyY = bottleY + bottleHeight * 0.27;
        const bodyWidth = bottleWidth * 0.84;
        const bodyHeight = bottleHeight * 0.73;
        const innerX = bodyX + bodyWidth * 0.1;
        const innerY = bodyY + bodyHeight * 0.08;
        const innerWidth = bodyWidth * 0.8;
        const innerHeight = bodyHeight * 0.84;
        const visibleSunCount = Math.min(6, Math.max(0, sunCount));
        const sunSpots = [
            { x: 0.28, y: 0.78 },
            { x: 0.63, y: 0.8 },
            { x: 0.47, y: 0.6 },
            { x: 0.24, y: 0.47 },
            { x: 0.69, y: 0.48 },
            { x: 0.48, y: 0.33 },
        ];
        const fillTopRect = (x: number, y: number, width: number, height: number, radius: number, color: Color): void => {
            this.drawRoundRectScreen(graphics, x, y, width, height, radius, color, undefined, layout.canvasWidth, layout.canvasHeight);
        };
        const strokeTopRect = (
            x: number,
            y: number,
            width: number,
            height: number,
            radius: number,
            color: Color,
            lineWidth: number,
        ): void => {
            const rect = this.screenRectToLocal(x, y, width, height, layout);
            graphics.lineWidth = lineWidth;
            graphics.strokeColor = color;
            graphics.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
            graphics.stroke();
        };
        const topToLocal = (x: number, y: number): { x: number; y: number } => this.toLocalPoint(x, y, layout);

        const shadow = topToLocal(bodyX + bodyWidth / 2, bodyY + bodyHeight + 4 * layout.scale);
        graphics.fillColor = new Color(0, 0, 0, 16);
        graphics.ellipse(shadow.x, shadow.y, bodyWidth * 0.34, bodyHeight * 0.07);
        graphics.fill();

        fillTopRect(bottleX + (bottleWidth - neckWidth) / 2, bottleY, neckWidth, capHeight * 0.45, capHeight * 0.22, new Color(153, 198, 162, 224));
        fillTopRect(bottleX + (bottleWidth - mouthWidth) / 2, bottleY + capHeight * 0.38, mouthWidth, capHeight * 0.5, capHeight * 0.24, new Color(236, 247, 239, 230));
        strokeTopRect(bottleX + (bottleWidth - neckWidth) / 2, bottleY, neckWidth, capHeight * 0.45, capHeight * 0.22, new Color(117, 170, 140, 184), 1.6 * layout.scale);
        strokeTopRect(bottleX + (bottleWidth - mouthWidth) / 2, bottleY + capHeight * 0.38, mouthWidth, capHeight * 0.5, capHeight * 0.24, new Color(181, 214, 189, 190), 1.2 * layout.scale);
        fillTopRect(bottleX + (bottleWidth - mouthWidth * 0.82) / 2, bottleY + capHeight * 0.48, mouthWidth * 0.82, capHeight * 0.18, capHeight * 0.08, new Color(255, 255, 255, 54));

        const connectorWidth = bottleWidth * 0.58;
        const connectorX = bottleX + (bottleWidth - connectorWidth) / 2;
        const connectorY = bottleY + capHeight * 0.72;
        const connectorHeight = bodyY + bodyHeight * 0.06 - connectorY;
        fillTopRect(connectorX, connectorY, connectorWidth, connectorHeight, capHeight * 0.24, new Color(240, 251, 245, 26));
        fillTopRect(connectorX + connectorWidth * 0.08, connectorY + 1 * layout.scale, connectorWidth * 0.84, connectorHeight - 2 * layout.scale, capHeight * 0.22, new Color(220, 244, 231, 16));
        strokeTopRect(connectorX, connectorY, connectorWidth, connectorHeight, capHeight * 0.24, new Color(152, 199, 170, 144), 1.35 * layout.scale);
        strokeTopRect(connectorX + 1.2 * layout.scale, connectorY + 1.2 * layout.scale, connectorWidth - 2.4 * layout.scale, connectorHeight - 2.4 * layout.scale, capHeight * 0.2, new Color(255, 255, 255, 46), 0.9 * layout.scale);

        fillTopRect(bodyX, bodyY, bodyWidth, bodyHeight, Math.min(14 * layout.scale, bodyWidth * 0.42), new Color(248, 255, 252, 26));
        fillTopRect(bodyX + bodyWidth * 0.06, bodyY + bodyHeight * 0.06, bodyWidth * 0.88, bodyHeight * 0.88, Math.min(12 * layout.scale, bodyWidth * 0.36), new Color(216, 244, 229, 18));
        strokeTopRect(bodyX, bodyY, bodyWidth, bodyHeight, Math.min(14 * layout.scale, bodyWidth * 0.42), new Color(124, 178, 147, 190), 2.1 * layout.scale);
        strokeTopRect(bodyX + 1.5 * layout.scale, bodyY + 1.5 * layout.scale, bodyWidth - 3 * layout.scale, bodyHeight - 3 * layout.scale, Math.min(13 * layout.scale, bodyWidth * 0.4), new Color(255, 255, 255, 70), 1 * layout.scale);

        graphics.lineWidth = 1.4 * layout.scale;
        graphics.strokeColor = new Color(182, 224, 197, 120);
        let start = topToLocal(bodyX + bodyWidth * 0.08, bodyY + bodyHeight * 0.08);
        let end = topToLocal(bodyX + bodyWidth * 0.08, bodyY + bodyHeight * 0.88);
        graphics.moveTo(start.x, start.y);
        graphics.lineTo(end.x, end.y);
        start = topToLocal(bodyX + bodyWidth * 0.92, bodyY + bodyHeight * 0.08);
        end = topToLocal(bodyX + bodyWidth * 0.92, bodyY + bodyHeight * 0.88);
        graphics.moveTo(start.x, start.y);
        graphics.lineTo(end.x, end.y);
        graphics.stroke();

        const now = Date.now();
        const bottleSunRadius = Math.max(3.2 * layout.scale, Math.min(4.8 * layout.scale, bottleWidth * 0.098));
        const driftRadiusX = Math.max(1.9 * layout.scale, bottleWidth * 0.062);
        const driftRadiusY = Math.max(1.4 * layout.scale, bottleWidth * 0.046);
        for (let index = 0; index < visibleSunCount; index += 1) {
            const spot = sunSpots[index];
            const orbitAngle = now / 1950 + index * 0.92;
            const center = this.toLocalPoint(
                innerX + innerWidth * spot.x + Math.cos(orbitAngle) * driftRadiusX,
                innerY + innerHeight * spot.y + Math.sin(orbitAngle * 1.08) * driftRadiusY,
                layout,
            );
            const pulse = 0.98 + Math.sin(now / 1350 + index * 0.9) * 0.028;
            this.glyphs.drawMiniSunshineGlyph(graphics, center.x, center.y, bottleSunRadius * pulse, now / 3400 + index * 0.72);
        }

        fillTopRect(bodyX + bodyWidth * 0.1, bodyY + bodyHeight * 0.09, Math.max(2.2 * layout.scale, bodyWidth * 0.12), bodyHeight * 0.7, 2 * layout.scale, new Color(255, 255, 255, 72));
        fillTopRect(bodyX + bodyWidth * 0.3, bodyY + bodyHeight * 0.16, Math.max(1.2 * layout.scale, bodyWidth * 0.055), bodyHeight * 0.56, 1 * layout.scale, new Color(255, 255, 255, 24));
        fillTopRect(bodyX + bodyWidth * 0.55, bodyY + bodyHeight * 0.62, bodyWidth * 0.16, bodyHeight * 0.08, 3 * layout.scale, new Color(255, 255, 255, 18));
        strokeTopRect(innerX + 1 * layout.scale, innerY + 1 * layout.scale, innerWidth - 2 * layout.scale, innerHeight - 2 * layout.scale, Math.min(12 * layout.scale, innerWidth * 0.38), new Color(255, 255, 255, 32), 1 * layout.scale);
    }

    private drawToolGlyph(
        graphics: Graphics,
        type: 'clear' | 'reveal' | 'hint' | 'coordinate',
        x: number,
        y: number,
        size: number,
        layout: FormalRuntimeLayout,
        active = false,
    ): void {
        if (type === 'reveal') {
            const center = this.toLocalPoint(x + size * 0.5, y + size * 0.52, layout);
            drawSunflowerFaceArt(graphics, center.x, center.y, size * 0.92, false, 0.32);
            const plus = this.toLocalPoint(x + size * 0.77, y + size * 0.72, layout);
            graphics.lineWidth = 1.8 * layout.scale;
            graphics.strokeColor = new Color(255, 255, 255, 255);
            graphics.moveTo(plus.x, plus.y - size * 0.07);
            graphics.lineTo(plus.x, plus.y + size * 0.07);
            graphics.moveTo(plus.x - size * 0.08, plus.y);
            graphics.lineTo(plus.x + size * 0.08, plus.y);
            graphics.stroke();
            return;
        }
        if (type === 'hint') {
            this.glyphs.drawHintGlyph(graphics, x + size * 0.5, y + size * 0.5, size, layout);
            return;
        }
        if (type === 'coordinate') {
            const center = this.toLocalPoint(x + size * 0.5, y + size * 0.5, layout);
            this.glyphs.drawCoordinateGlyph(graphics, center.x, center.y, size * 0.86, active ? new Color(96, 142, 79, 255) : new Color(88, 100, 116, 255), new Color(241, 252, 236, 228), layout);
            return;
        }

        const center = this.toLocalPoint(x + size * 0.5, y + size * 0.5, layout);
        this.glyphs.drawEraseGlyph(graphics, center.x, center.y, size * 0.82, new Color(103, 115, 137, 255), new Color(244, 248, 255, 214), layout);
    }

    private drawRoundRectScreen(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fillColor: Color | undefined,
        strokeColor: Color | undefined,
        canvasWidth: number,
        canvasHeight: number,
        lineWidth = 1,
    ): void {
        const rect = this.screenRectToLocal(x, y, width, height, { canvasWidth, canvasHeight });
        if (fillColor) {
            graphics.fillColor = fillColor;
            graphics.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
            graphics.fill();
        }
        if (!strokeColor) {
            return;
        }
        graphics.lineWidth = lineWidth;
        graphics.strokeColor = strokeColor;
        graphics.roundRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1, radius);
        graphics.stroke();
    }

    private screenRectToLocal(
        x: number,
        y: number,
        width: number,
        height: number,
        layout: Pick<FormalRuntimeLayout, 'canvasWidth' | 'canvasHeight'>,
    ): RectLayout {
        return {
            x: x - layout.canvasWidth / 2,
            y: layout.canvasHeight / 2 - y - height,
            width,
            height,
        };
    }

    private toLocalPoint(x: number, y: number, layout: Pick<FormalRuntimeLayout, 'canvasWidth' | 'canvasHeight'>): { x: number; y: number } {
        return {
            x: x - layout.canvasWidth / 2,
            y: layout.canvasHeight / 2 - y,
        };
    }

    private setDynamicLabel(
        parent: Node,
        name: string,
        text: string,
        x: number,
        y: number,
        width: number,
        height: number,
        fontSize: number,
        bold: boolean,
        color: Color,
        layout: FormalRuntimeLayout,
        align: 'left' | 'center' | 'right' = 'left',
    ): Label {
        const label = this.ensureLabelNode(parent, name);
        label.string = text;
        label.fontSize = Math.max(8, fontSize);
        label.lineHeight = Math.max(10, height);
        label.isBold = bold;
        label.color = color;
        (label as Label & { _horizontalAlign?: number; _verticalAlign?: number })._horizontalAlign =
            align === 'center' ? 1 : align === 'right' ? 2 : 0;
        (label as Label & { _horizontalAlign?: number; _verticalAlign?: number })._verticalAlign = 1;
        label.node.active = true;
        label.node.setPosition(x + width / 2 - layout.canvasWidth / 2, layout.canvasHeight / 2 - y - height / 2, 0);
        label.node.getComponent(UITransform)?.setContentSize(width, height);
        return label;
    }

    private ensureChildNode(parent: Node, name: string): Node {
        const existing = parent.getChildByName(name);
        if (existing) {
            return existing;
        }
        const node = new Node(name);
        node.layer = parent.layer;
        node.addComponent(UITransform);
        parent.addChild(node);
        return node;
    }

    private ensureLabelNode(parent: Node, name: string): Label {
        const node = this.ensureChildNode(parent, name);
        return node.getComponent(Label) ?? node.addComponent(Label);
    }

    private setLocalLabel(
        parent: Node,
        name: string,
        text: string,
        centerX: number,
        centerY: number,
        width: number,
        height: number,
        fontSize: number,
        lineHeight: number,
        bold: boolean,
        color: Color,
        horizontalAlign = 1,
        fontFamily?: string,
    ): Label {
        const label = this.ensureLabelNode(parent, name);
        label.string = text;
        label.fontSize = Math.max(8, fontSize);
        label.lineHeight = Math.max(10, lineHeight);
        label.isBold = bold;
        label.color = color;
        if (fontFamily && fontFamily.length > 0) {
            (label as Label & { useSystemFont?: boolean; fontFamily?: string }).useSystemFont = true;
            (label as Label & { useSystemFont?: boolean; fontFamily?: string }).fontFamily = fontFamily;
        }
        (label as Label & { _horizontalAlign?: number; _verticalAlign?: number })._horizontalAlign = horizontalAlign;
        (label as Label & { _horizontalAlign?: number; _verticalAlign?: number })._verticalAlign = 1;
        label.node.active = true;
        label.node.setPosition(centerX, centerY, 0);
        label.node.getComponent(UITransform)?.setContentSize(width, height);
        return label;
    }

    private setTutorialRuntimeLabelsActive(parent: Node, active: boolean): void {
        const names = ['TutorialWelcomeRuntimeLabel', 'TutorialWelcomeHeartRuntimeLabel', 'TutorialWelcomeHeartSmallRuntimeLabel'];
        for (let index = 0; index < names.length; index += 1) {
            const node = parent.getChildByName(names[index]);
            if (node) {
                node.active = active;
            }
        }
    }

    private drawNodePanel(
        node: Node | null,
        width: number,
        height: number,
        radius: number,
        fillColor: Color,
        strokeColor: Color,
    ): void {
        if (!node) {
            return;
        }

        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(width, height);

        const graphics = node.getComponent(Graphics) ?? node.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = fillColor;
        graphics.roundRect(-width / 2, -height / 2, width, height, radius);
        graphics.fill();
        graphics.lineWidth = 1.2;
        graphics.strokeColor = strokeColor;
        graphics.roundRect(-width / 2 + 0.5, -height / 2 + 0.5, width - 1, height - 1, radius);
        graphics.stroke();
    }
}
