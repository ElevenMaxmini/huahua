import {
    _decorator,
    Color,
    Component,
    director,
    EventTouch,
    Graphics,
    Label,
    Node,
    UITransform,
    Vec3,
} from 'cc';
import { openLevelScene } from '../../app/SceneFlow';
import { CHAPTER_DEFINITIONS, getLevelIndexInChapter, resolveChapterForLevelIndex } from '../../domain/chapter/ChapterDefinition';
import { getMainLevelCount } from '../../domain/level/LevelDefinition';
import { LIVEOPS_CONFIG } from '../../domain/progression/CommercialConfig';
import { AppPage, getProgressionState, setProgressionState, shouldEnterTutorialFlow } from '../../domain/progression/ProgressionState';
import {
    ChallengeHomeSummary,
    DailyTaskSummary,
    GardenPageSummary,
    GardenUpgradeSummary,
    MAIN_LEVEL_STAMINA_COST,
    applyGardenUpgrade,
    buildChallengeHomeSummary,
    buildDailyTaskSummary,
    buildGardenPageSummary,
    buildGardenUpgradeSummary,
    canUpgradeGarden,
    claimDailyTaskRewards,
    getGardenBonuses,
    normalizeProgressionState,
} from '../../domain/progression/ProgressionSystems';
import { drawSunflowerFaceArt } from '../board/SunflowerArt';

const { ccclass } = _decorator;

const COLORS = {
    bg: new Color(247, 239, 223, 255),
    card: new Color(255, 252, 246, 248),
    cardSoft: new Color(255, 246, 234, 238),
    border: new Color(231, 217, 197, 218),
    text: new Color(72, 59, 46, 255),
    subText: new Color(138, 123, 101, 255),
    primary: new Color(255, 214, 96, 255),
    primaryStroke: new Color(236, 186, 62, 220),
    success: new Color(139, 204, 122, 255),
    warning: new Color(255, 233, 182, 255),
    accentPink: new Color(251, 221, 232, 255),
    accentBlue: new Color(220, 239, 252, 255),
    accentGreen: new Color(231, 245, 220, 255),
    overlay: new Color(46, 33, 24, 126),
};

type OverlayKind = 'none' | 'garden' | 'challenge' | 'codex' | 'commercial' | 'currency' | 'reward' | 'status';
type HomeTabKey = 'codex' | 'challenge' | 'garden';
type HomePageMode = 'home' | 'garden' | 'challenge' | 'codex';
type TextAlign = 0 | 1;

interface RectLayout {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface HomeRuntimeData {
    currentPage: HomePageMode;
    chapterName: string;
    chapterLevelIndex: number;
    chapterProgress: number;
    currentLevelNumber: number;
    unlockedLevelCount: number;
    totalLevelCount: number;
    currentStamina: number;
    maxStamina: number;
    coins: number;
    totalSunshine: number;
    maxLives: number;
    dailyTask: DailyTaskSummary;
    gardenUpgrade: GardenUpgradeSummary;
    gardenPage: GardenPageSummary;
    challenge: ChallengeHomeSummary;
    titleText: string;
    subTitleText: string;
    rewardPreviewText: string;
    hintText: string;
    levelRailText: string;
    heroDesc: string;
    heroTitleText: string;
    heroProgressText: string;
    ctaText: string;
    progressValue: number;
}

interface HomeDebugGlobal {
    __huahuaHomeDebug?: unknown;
}

@ccclass('HomeSceneRoot')
export class HomeSceneRoot extends Component {
    private canvasNode: Node | null = null;
    private bgRoot: Node | null = null;

    private headerRoot: Node | null = null;
    private currencyRoot: Node | null = null;
    private gardenHeroRoot: Node | null = null;
    private chapterTabsRoot: Node | null = null;
    private levelRailRoot: Node | null = null;
    private rewardPreviewRoot: Node | null = null;
    private lockedHintRoot: Node | null = null;
    private primaryActionRoot: Node | null = null;
    private overlayRoot: Node | null = null;

    private titleLabel: Label | null = null;
    private subTitleLabel: Label | null = null;
    private backdropLabel: Label | null = null;
    private gardenNameLabel: Label | null = null;
    private gardenDescLabel: Label | null = null;
    private gardenProgressLabel: Label | null = null;
    private currencyLabel: Label | null = null;
    private tabsLabel: Label | null = null;
    private levelRailLabel: Label | null = null;
    private rewardLabel: Label | null = null;
    private lockedHintLabel: Label | null = null;
    private actionLabel: Label | null = null;
    private statusLabel: Label | null = null;

    private overlayKind: OverlayKind = 'none';
    private overlayText = '';
    private runtime: HomeRuntimeData | null = null;
    private tabRects: Array<{ key: HomeTabKey; rect: RectLayout; locked: boolean }> = [];
    private lastDecorRenderAt = 0;

    onLoad(): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (shouldEnterTutorialFlow(progress)) {
            openLevelScene();
            return;
        }

        this.cacheSceneRefs();
        this.bindInput();
        this.refreshHome(true);
    }

    onDestroy(): void {
        this.unbindInput();
    }

    update(): void {
        if (!this.runtime) {
            return;
        }

        const now = Date.now();
        if (now - this.lastDecorRenderAt < 48) {
            return;
        }

        this.lastDecorRenderAt = now;
        this.renderDecorations();
    }

    private cacheSceneRefs(): void {
        const scene = director.getScene();
        this.canvasNode = this.node.getChildByName('Canvas') ?? this.findDescendant(scene, 'Canvas');
        this.bgRoot = this.node.getChildByName('BgRoot') ?? this.findDescendant(this.node, 'BgRoot');

        const uiRoot = this.node.getChildByName('UIRoot') ?? this.findDescendant(this.node, 'UIRoot');
        this.headerRoot = uiRoot?.getChildByName('HeaderRoot') ?? null;
        this.currencyRoot = uiRoot?.getChildByName('CurrencyRoot') ?? null;
        this.gardenHeroRoot = uiRoot?.getChildByName('GardenHeroRoot') ?? null;
        this.chapterTabsRoot = uiRoot?.getChildByName('ChapterTabsRoot') ?? null;
        this.levelRailRoot = uiRoot?.getChildByName('LevelRailRoot') ?? null;
        this.rewardPreviewRoot = uiRoot?.getChildByName('RewardPreviewRoot') ?? null;
        this.lockedHintRoot = uiRoot?.getChildByName('LockedHintRoot') ?? null;
        this.primaryActionRoot = uiRoot?.getChildByName('PrimaryActionRoot') ?? null;
        this.overlayRoot = uiRoot?.getChildByName('OverlayRoot') ?? null;

        this.titleLabel = this.headerRoot?.getChildByName('TitleLabel')?.getComponent(Label) ?? null;
        this.subTitleLabel = this.headerRoot?.getChildByName('SubTitleLabel')?.getComponent(Label) ?? null;
        this.backdropLabel = this.bgRoot?.getChildByName('BackdropLabel')?.getComponent(Label) ?? null;
        this.gardenNameLabel = this.gardenHeroRoot?.getChildByName('GardenNameLabel')?.getComponent(Label) ?? null;
        this.gardenDescLabel = this.gardenHeroRoot?.getChildByName('GardenDescLabel')?.getComponent(Label) ?? null;
        this.gardenProgressLabel = this.gardenHeroRoot?.getChildByName('GardenProgressLabel')?.getComponent(Label) ?? null;
        this.currencyLabel = this.currencyRoot?.getChildByName('CurrencyLabel')?.getComponent(Label) ?? null;
        this.tabsLabel = this.chapterTabsRoot?.getChildByName('TabsLabel')?.getComponent(Label) ?? null;
        this.levelRailLabel = this.levelRailRoot?.getChildByName('LevelRailLabel')?.getComponent(Label) ?? null;
        this.rewardLabel = this.rewardPreviewRoot?.getChildByName('RewardLabel')?.getComponent(Label) ?? null;
        this.lockedHintLabel = this.lockedHintRoot?.getChildByName('LockedHintLabel')?.getComponent(Label) ?? null;
        this.actionLabel = this.primaryActionRoot?.getChildByName('ActionLabel')?.getComponent(Label) ?? null;
        this.statusLabel = this.overlayRoot?.getChildByName('StatusLabel')?.getComponent(Label) ?? null;
    }

    private bindInput(): void {
        this.currencyRoot?.on(Node.EventType.TOUCH_END, this.handleCurrencyTap, this);
        this.gardenHeroRoot?.on(Node.EventType.TOUCH_END, this.handleGardenHeroTap, this);
        this.chapterTabsRoot?.on(Node.EventType.TOUCH_END, this.handleTabsTap, this);
        this.levelRailRoot?.on(Node.EventType.TOUCH_END, this.handleLevelRailTap, this);
        this.rewardPreviewRoot?.on(Node.EventType.TOUCH_END, this.handleRewardTap, this);
        this.lockedHintRoot?.on(Node.EventType.TOUCH_END, this.handleHintTap, this);
        this.primaryActionRoot?.on(Node.EventType.TOUCH_END, this.handlePrimaryActionTap, this);
        this.overlayRoot?.on(Node.EventType.TOUCH_END, this.handleOverlayTap, this);
    }

    private unbindInput(): void {
        this.safeOff(this.currencyRoot, this.handleCurrencyTap);
        this.safeOff(this.gardenHeroRoot, this.handleGardenHeroTap);
        this.safeOff(this.chapterTabsRoot, this.handleTabsTap);
        this.safeOff(this.levelRailRoot, this.handleLevelRailTap);
        this.safeOff(this.rewardPreviewRoot, this.handleRewardTap);
        this.safeOff(this.lockedHintRoot, this.handleHintTap);
        this.safeOff(this.primaryActionRoot, this.handlePrimaryActionTap);
        this.safeOff(this.overlayRoot, this.handleOverlayTap);
    }

    private refreshHome(resetOverlay = false): void {
        this.runtime = this.buildRuntimeData();
        if (resetOverlay) {
            this.overlayKind = 'none';
            this.overlayText = '';
        }

        this.applyLayout();
        this.renderDecorations();
        this.renderLabels();
        this.syncOverlay();
        this.syncDebugState();
    }

    private buildRuntimeData(): HomeRuntimeData {
        const progress = normalizeProgressionState(getProgressionState());
        const currentPage = this.resolveHomePageMode(progress.currentPage);
        const chapter = resolveChapterForLevelIndex(progress.levelIndex) ?? CHAPTER_DEFINITIONS[0] ?? null;
        const chapterLevelIndex = getLevelIndexInChapter(progress.levelIndex);
        const chapterProgress = chapter ? Math.min(1, chapterLevelIndex / Math.max(1, chapter.mainLevelCount)) : 0;
        const dailyTask = buildDailyTaskSummary(progress);
        const gardenUpgrade = buildGardenUpgradeSummary(progress);
        const gardenPage = buildGardenPageSummary(progress);
        const challenge = buildChallengeHomeSummary(progress);
        const liveOps = LIVEOPS_CONFIG.placements.filter((placement) => placement.enabled);
        const bonuses = getGardenBonuses(progress.gardenLevel);

        let titleText = '\u9633\u5149\u82b1\u623f';
        let subTitleText = `${chapter?.name ?? '\u6668\u5149\u5c0f\u9662'}  \u4e3b\u7ebf ${Math.min(chapterLevelIndex, 15)}/15  \u82b1\u623f Lv.${gardenUpgrade.currentLevel}`;
        let rewardPreviewText = `\u6bcf\u65e5\u4efb\u52a1 ${dailyTask.headline}\n${dailyTask.detail}`;
        if (dailyTask.claimableReward.count > 0) {
            rewardPreviewText = `\u53ef\u70b9\u51fb\u9886\u5956\n+\u9633\u5149 ${dailyTask.claimableReward.rewardSun}  +\u91d1\u5e01 ${dailyTask.claimableReward.rewardCoin}  +\u4f53\u529b ${dailyTask.claimableReward.rewardStamina}`;
        } else if (liveOps.length > 0) {
            rewardPreviewText = `\u5546\u4e1a\u5316\u5165\u53e3\n${liveOps.map((placement) => placement.label).join(' / ')}`;
        }

        let heroTitleText = gardenUpgrade.currentName;
        let heroDesc = `\u82b1\u623f\u52a0\u6210\uff1a\u63d0\u793a +${bonuses.hintBonus}\uff0c\u76f4\u663e +${bonuses.revealBonus}\uff0c\u91d1\u5e01 +${bonuses.coinBonus}`;
        if (gardenUpgrade.nextLevel && gardenUpgrade.nextName) {
            heroDesc = `\u4e0b\u4e00\u7ea7 ${gardenUpgrade.nextName}  \u9700 ${gardenUpgrade.cost} \u70b9\u9633\u5149`;
        }

        let heroProgressText = `\u82b1\u623f Lv.${gardenUpgrade.currentLevel}  ${gardenUpgrade.currentName}\n\u5f53\u524d\u9633\u5149 ${progress.totalSunshine}  \u7ec8\u8eab\u9633\u5149 ${progress.lifetimeSunshine}`;
        if (gardenUpgrade.nextLevel) {
            heroProgressText = `\u5347\u7ea7\u8fdb\u5ea6 ${progress.totalSunshine}/${gardenUpgrade.cost}\n${gardenUpgrade.affordable ? '\u70b9\u51fb\u53ef\u76f4\u63a5\u5347\u7ea7' : `\u8fd8\u5dee ${gardenUpgrade.remainingSunshine} \u70b9\u9633\u5149`}`;
        }

        let hintText = challenge.hint;
        if (gardenUpgrade.nextLevel) {
            hintText = gardenUpgrade.affordable
                ? `\u82b1\u623f\u53ef\u5347\u7ea7\uff0c\u70b9\u51fb\u6d88\u8017 ${gardenUpgrade.cost} \u9633\u5149\u5347\u81f3 Lv.${gardenUpgrade.nextLevel}`
                : `\u82b1\u623f\u8fd8\u5dee ${gardenUpgrade.remainingSunshine} \u9633\u5149\u624d\u80fd\u5347\u7ea7`;
        }

        let levelRailText = `\u4e3b\u7ebf\u63a8\u8fdb\n\u7b2c ${progress.levelIndex + 1} \u5173  ${chapter?.name ?? '\u6668\u5149\u5c0f\u9662'}  ${Math.min(chapterLevelIndex, 15)}/15\n\u5df2\u89e3\u9501 ${progress.unlockedLevelCount}/${getMainLevelCount()} \u5173`;
        let ctaText = `\u5f00\u59cb\u95ef\u5173  \u7b2c ${progress.levelIndex + 1} \u5173`;
        let progressValue = gardenUpgrade.progress;

        if (currentPage === 'garden') {
            titleText = '\u82b1\u623f';
            subTitleText = `\u4e3b\u9898 ${gardenPage.selectedIndex + 1}/${gardenPage.totalThemeCount}  \u5df2\u89e3\u9501 ${gardenPage.unlockedThemeCount} \u5ea7  \u82b1\u623f Lv.${gardenUpgrade.currentLevel}`;
            heroTitleText = gardenPage.themeName;
            heroDesc = gardenPage.themeSubtitle;
            heroProgressText = `\u8282\u70b9 ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}  \u82b1\u4f4d ${gardenPage.placedSlotCount}/${gardenPage.unlockedSlotCount}\n${gardenPage.nextNodeTitle ? `\u4e0b\u4e00\u4e2a ${gardenPage.nextNodeTitle}  \u9700 ${gardenPage.nextNodeCost} \u9633\u5149` : '\u5f53\u524d\u4e3b\u9898\u5df2\u5168\u90e8\u70b9\u4eae'}`;
            levelRailText = `\u82b1\u623f\u8fdb\u5ea6\n${gardenPage.themeName}  \u8282\u70b9 ${gardenPage.litNodeCount}/${gardenPage.totalNodeCount}\n\u82b1\u4f4d ${gardenPage.unlockedSlotCount}/${gardenPage.totalSlotCount}  \u5df2\u79cd ${gardenPage.placedSlotCount}`;
            rewardPreviewText = `\u82b1\u79cd\u5e93\u5b58\n\u5df2\u62e5\u6709 ${gardenPage.ownedFlowerCount} \u79cd\u82b1\u82b1\n${gardenPage.ownedFlowerPreview.length > 0 ? gardenPage.ownedFlowerPreview.join(' / ') : '\u8fd8\u6ca1\u6709\u82b1\u79cd\uff0c\u540e\u7eed\u4ece\u8bd5\u70bc\u793c\u76d2\u83b7\u5f97'}`;
            hintText =
                gardenPage.slotSummaries.length > 0
                    ? gardenPage.slotSummaries
                          .map((slot) => `${slot.title}\uff1a${slot.unlocked ? slot.placedFlowerName ?? '\u53ef\u79cd\u690d' : '\u672a\u89e3\u9501'}`)
                          .join('\n')
                    : '\u5f53\u524d\u4e3b\u9898\u8fd8\u6ca1\u6709\u82b1\u4f4d';
            ctaText = gardenUpgrade.affordable
                ? `\u5347\u7ea7\u82b1\u623f  Lv.${gardenUpgrade.nextLevel ?? gardenUpgrade.currentLevel}`
                : `\u7ee7\u7eed\u95ef\u5173  \u6536\u96c6\u9633\u5149`;
            progressValue = gardenPage.litProgress;
        } else if (currentPage === 'challenge') {
            titleText = '\u8bd5\u70bc';
            subTitleText = `${challenge.name}  \u661f\u7ea7 ${challenge.stars}/${challenge.totalStars}`;
            heroTitleText = challenge.name;
            heroDesc = challenge.unlocked ? '\u8ba1\u65f6\u6311\u6218\uff0c\u6839\u636e\u901a\u5173\u8017\u65f6\u548c\u9053\u5177\u4f7f\u7528\u7ed3\u7b97\u661f\u7ea7' : '\u8bd5\u70bc\u8fd8\u672a\u5f00\u542f';
            heroProgressText = challenge.unlocked
                ? `\u5df2\u901a\u8fc7 ${challenge.completedCount}/${challenge.totalCount} \u5173\n\u8ddd\u4e0b\u4e00\u4e2a\u793c\u76d2\u8fd8\u5dee ${challenge.remainingStarsToNextChest} \u661f`
                : challenge.hint;
            levelRailText = `\u8bd5\u70bc\u8282\u594f\n\u5f53\u524d\u8bd5\u70bc ${challenge.completedCount}/${challenge.totalCount}\n\u661f\u7ea7 ${challenge.stars}/${challenge.totalStars}`;
            rewardPreviewText = `\u793c\u76d2\u5956\u52b1\n9 \u661f \u82b1\u79cd\u5305\n18 \u661f \u80a5\u6599\u76d2\n27 \u661f \u7a00\u6709\u82b1\u79cd`;
            hintText = challenge.hint;
            ctaText = challenge.unlocked ? '\u7ee7\u7eed\u8bd5\u70bc' : '\u56de\u4e3b\u9875\u95ef\u5173\u89e3\u9501';
            progressValue = challenge.totalStars > 0 ? challenge.stars / challenge.totalStars : 0;
        } else if (currentPage === 'codex') {
            titleText = '\u56fe\u9274';
            subTitleText = `${gardenPage.ownedFlowerCount} \u79cd\u82b1\u79cd  /  ${gardenPage.unlockedThemeCount} \u4e2a\u4e3b\u9898`;
            heroTitleText = '\u82b1\u56ed\u6536\u96c6\u518c';
            heroDesc = '\u82b1\u79cd\u6765\u81ea\u8bd5\u70bc\u793c\u76d2\uff0c\u82b1\u623f\u4e3b\u9898\u968f\u4e3b\u7ebf\u548c\u82b1\u623f\u7b49\u7ea7\u63a8\u8fdb\u89e3\u9501';
            heroProgressText = `\u5df2\u6709\u82b1\u79cd ${gardenPage.ownedFlowerCount} \u79cd\n${gardenPage.ownedFlowerPreview.length > 0 ? gardenPage.ownedFlowerPreview.join(' / ') : '\u8fd8\u6ca1\u6709\u65b0\u82b1\u79cd'}`;
            levelRailText = `\u4e3b\u9898\u56fe\u9274\n\u5f53\u524d\u82b1\u623f ${gardenPage.themeName}\n\u89e3\u9501 ${gardenPage.unlockedThemeCount}/${gardenPage.totalThemeCount} \u4e2a\u4e3b\u9898`;
            rewardPreviewText = `\u82b1\u79cd\u4e00\u89c8\n${gardenPage.ownedFlowerPreview.length > 0 ? gardenPage.ownedFlowerPreview.join(' / ') : '\u53ef\u901a\u8fc7\u8bd5\u70bc\u793c\u76d2\u89e3\u9501\u82b1\u79cd'}`;
            hintText = '\u672c\u8f6e\u5148\u8fc1\u79fb\u56fe\u9274\u5bfc\u822a\u548c\u6458\u8981\u5c55\u793a\uff0c\u540e\u7eed\u518d\u63a5\u5165\u72ec\u7acb\u56fe\u9274\u8be6\u9875';
            ctaText = '\u53bb\u82b1\u623f\u770b\u79cd\u690d';
            progressValue = gardenPage.totalThemeCount > 0 ? gardenPage.unlockedThemeCount / gardenPage.totalThemeCount : 0;
        }

        return {
            currentPage,
            chapterName: chapter?.name ?? '\u6668\u5149\u5c0f\u9662',
            chapterLevelIndex,
            chapterProgress,
            currentLevelNumber: progress.levelIndex + 1,
            unlockedLevelCount: progress.unlockedLevelCount,
            totalLevelCount: getMainLevelCount(),
            currentStamina: progress.stamina,
            maxStamina: progress.maxStamina,
            coins: progress.coins,
            totalSunshine: progress.totalSunshine,
            maxLives: progress.maxLives,
            dailyTask,
            gardenUpgrade,
            gardenPage,
            challenge,
            titleText,
            subTitleText,
            rewardPreviewText,
            hintText,
            levelRailText,
            heroDesc,
            heroTitleText,
            heroProgressText,
            ctaText,
            progressValue,
        };
    }

    private applyLayout(): void {
        const canvasTransform = this.canvasNode?.getComponent(UITransform);
        const canvasWidth = canvasTransform?.contentSize.width ?? 720;
        const canvasHeight = canvasTransform?.contentSize.height ?? 1280;
        const scale = Math.min(canvasWidth / 720, canvasHeight / 1280);
        const top = canvasHeight / 2;
        const bottom = -canvasHeight / 2;
        const panelWidth = Math.min(canvasWidth - 40 * scale, 648 * scale);

        this.setNodeRect(this.bgRoot, 0, 0, canvasWidth, canvasHeight);
        this.setNodeRect(this.headerRoot, 0, top - 86 * scale, panelWidth, 96 * scale);
        this.setNodeRect(this.currencyRoot, 0, top - 182 * scale, panelWidth, 82 * scale);
        this.setNodeRect(this.gardenHeroRoot, 0, top - 398 * scale, panelWidth, 304 * scale);
        this.setNodeRect(this.chapterTabsRoot, 0, top - 592 * scale, panelWidth, 62 * scale);
        this.setNodeRect(this.levelRailRoot, 0, bottom + 354 * scale, panelWidth, 122 * scale);
        this.setNodeRect(this.rewardPreviewRoot, 0, bottom + 228 * scale, panelWidth, 92 * scale);
        this.setNodeRect(this.lockedHintRoot, 0, bottom + 136 * scale, panelWidth, 82 * scale);
        this.setNodeRect(this.primaryActionRoot, 0, bottom + 34 * scale, panelWidth, 84 * scale);
        this.setNodeRect(this.overlayRoot, 0, 0, canvasWidth, canvasHeight);

        this.placeHeaderLabels(panelWidth, 96 * scale);
        this.placeHeroLabels(panelWidth, 304 * scale, scale);
        this.placeSimpleLabel(this.levelRailLabel, panelWidth, 122 * scale, { x: 22 * scale, y: 18 * scale, width: panelWidth - 44 * scale, height: 84 * scale }, 19 * scale, 28 * scale, true, 0, COLORS.text);
        this.placeSimpleLabel(this.rewardLabel, panelWidth, 92 * scale, { x: 24 * scale, y: 18 * scale, width: panelWidth - 48 * scale, height: 56 * scale }, 17 * scale, 26 * scale, true, 0, COLORS.text);
        this.placeSimpleLabel(this.lockedHintLabel, panelWidth, 82 * scale, { x: 24 * scale, y: 16 * scale, width: panelWidth - 48 * scale, height: 50 * scale }, 15 * scale, 24 * scale, true, 0, COLORS.subText);
        this.placeSimpleLabel(this.actionLabel, panelWidth, 84 * scale, { x: 0, y: 0, width: panelWidth, height: 84 * scale }, 24 * scale, 32 * scale, true, 1, COLORS.text);
        this.placeSimpleLabel(this.statusLabel, canvasWidth, canvasHeight, { x: canvasWidth * 0.18, y: canvasHeight * 0.29, width: canvasWidth * 0.64, height: canvasHeight * 0.32 }, 22 * scale, 32 * scale, true, 1, COLORS.text);
    }

    private renderLabels(): void {
        if (!this.runtime) {
            return;
        }

        this.titleLabel && (this.titleLabel.string = this.runtime.titleText);
        this.subTitleLabel && (this.subTitleLabel.string = this.runtime.subTitleText);
        if (this.backdropLabel) {
            this.backdropLabel.string = '';
            this.backdropLabel.node.active = false;
        }
        this.gardenNameLabel && (this.gardenNameLabel.string = this.runtime.heroTitleText);
        this.gardenDescLabel && (this.gardenDescLabel.string = this.runtime.heroDesc);
        this.gardenProgressLabel && (this.gardenProgressLabel.string = this.runtime.heroProgressText);
        if (this.currencyLabel) {
            this.currencyLabel.string = '';
            this.currencyLabel.node.active = false;
        }
        if (this.tabsLabel) {
            this.tabsLabel.string = '';
            this.tabsLabel.node.active = false;
        }
        this.levelRailLabel && (this.levelRailLabel.string = this.runtime.levelRailText);
        this.rewardLabel && (this.rewardLabel.string = this.runtime.rewardPreviewText);
        this.lockedHintLabel && (this.lockedHintLabel.string = this.runtime.hintText);
        this.actionLabel && (this.actionLabel.string = this.runtime.ctaText);
        this.statusLabel && (this.statusLabel.string = this.overlayText);
        this.renderStatLabels();
        this.renderTabLabels();
    }

    private renderDecorations(): void {
        if (!this.runtime) {
            return;
        }

        this.drawBackdrop();
        this.drawHeaderCard();
        this.drawStatsCard();
        this.drawHeroCard();
        this.drawTabsCard();
        this.drawLevelRailCard();
        this.drawRewardCard();
        this.drawHintCard();
        this.drawPrimaryActionCard();
        this.drawOverlay();
    }

    private drawBackdrop(): void {
        if (!this.bgRoot) {
            return;
        }
        const transform = this.bgRoot.getComponent(UITransform) ?? this.bgRoot.addComponent(UITransform);
        const graphics = this.bgRoot.getComponent(Graphics) ?? this.bgRoot.addComponent(Graphics);
        graphics.clear();
        graphics.fillColor = COLORS.bg;
        graphics.rect(-transform.contentSize.width / 2, -transform.contentSize.height / 2, transform.contentSize.width, transform.contentSize.height);
        graphics.fill();
    }

    private drawHeaderCard(): void {
        if (!this.headerRoot) {
            return;
        }
        const graphics = this.headerRoot.getComponent(Graphics) ?? this.headerRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.headerRoot);
        graphics.clear();
        this.fillRoundRect(graphics, -78, size.height / 2 - 40, 156, 30, 15, new Color(255, 250, 242, 214), COLORS.border);
    }

    private drawStatsCard(): void {
        if (!this.currencyRoot || !this.runtime) {
            return;
        }

        const graphics = this.currencyRoot.getComponent(Graphics) ?? this.currencyRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.currencyRoot);
        graphics.clear();
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30, COLORS.card, COLORS.border);

        const gap = 10;
        const pillHeight = size.height - 20;
        const staminaWidth = (size.width - 44 - gap * 3) * 0.29;
        const pillWidth = (size.width - 44 - staminaWidth - gap * 3) / 3;
        const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
        const fills = [COLORS.warning, COLORS.cardSoft, COLORS.cardSoft, COLORS.cardSoft];
        let cursor = -size.width / 2 + 22;

        widths.forEach((width, index) => {
            this.fillRoundRect(graphics, cursor, -pillHeight / 2, width, pillHeight, pillHeight / 2, fills[index], COLORS.border);
            const centerX = cursor + 18;
            const centerY = 0;
            this.drawStatIcon(graphics, index, centerX, centerY);
            cursor += width + gap;
        });
    }

    private drawHeroCard(): void {
        if (!this.gardenHeroRoot || !this.runtime) {
            return;
        }

        const graphics = this.gardenHeroRoot.getComponent(Graphics) ?? this.gardenHeroRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.gardenHeroRoot);
        graphics.clear();
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 32, COLORS.card, COLORS.border);
        const pageFill =
            this.runtime.currentPage === 'garden'
                ? COLORS.accentGreen
                : this.runtime.currentPage === 'challenge'
                  ? COLORS.warning
                  : this.runtime.currentPage === 'codex'
                    ? COLORS.accentPink
                    : COLORS.cardSoft;
        this.fillRoundRect(graphics, -size.width / 2 + 20, -size.height / 2 + 110, size.width - 40, 146, 28, pageFill, COLORS.border);
        const chipLabel =
            this.runtime.currentPage === 'garden'
                ? '\u82b1\u623f'
                : this.runtime.currentPage === 'challenge'
                  ? '\u8bd5\u70bc'
                  : this.runtime.currentPage === 'codex'
                    ? '\u56fe\u9274'
                    : '\u4e3b\u9875';
        this.fillRoundRect(graphics, -size.width / 2 + 24, size.height / 2 - 38, 96, 22, 11, COLORS.warning, new Color(236, 205, 135, 228));

        graphics.fillColor = new Color(193, 170, 135, 36);
        graphics.ellipse(size.width / 2 - 126, -12, 88, 18);
        graphics.fill();
        drawSunflowerFaceArt(graphics, size.width / 2 - 126, 8, 120, false, 0.4);
        drawSunflowerFaceArt(graphics, size.width / 2 - 168, -14, 84, true, 0.9);
        const chip = this.ensureRuntimeLabel(this.gardenHeroRoot, 'HeroPageChipLabel');
        this.placeSimpleLabel(chip, size.width, size.height, { x: 32, y: 18, width: 84, height: 22 }, 13, 18, true, 1, COLORS.text);
        chip.string = chipLabel;

        const progressX = -size.width / 2 + 28;
        const progressY = -size.height / 2 + 44;
        const progressWidth = size.width - 56;
        graphics.fillColor = new Color(236, 227, 211, 255);
        graphics.roundRect(progressX, progressY, progressWidth, 10, 5);
        graphics.fill();
        graphics.fillColor = COLORS.success;
        graphics.roundRect(progressX, progressY, Math.max(18, progressWidth * this.runtime.progressValue), 10, 5);
        graphics.fill();
    }

    private drawTabsCard(): void {
        if (!this.chapterTabsRoot || !this.runtime) {
            return;
        }

        const graphics = this.chapterTabsRoot.getComponent(Graphics) ?? this.chapterTabsRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.chapterTabsRoot);
        graphics.clear();
        graphics.fillColor = new Color(255, 252, 246, 192);
        graphics.roundRect(-size.width / 2, -size.height / 2, size.width, size.height, 28);
        graphics.fill();

        const gap = 10;
        const chipWidth = (size.width - 36 - gap * 2) / 3;
        const chipHeight = size.height - 18;
        const tabs: Array<{ key: HomeTabKey; locked: boolean; fill: Color }> = [
            { key: 'codex', locked: false, fill: COLORS.accentPink },
            { key: 'challenge', locked: !this.runtime.challenge.unlocked, fill: this.runtime.challenge.unlocked ? COLORS.warning : new Color(235, 231, 223, 255) },
            { key: 'garden', locked: false, fill: COLORS.accentGreen },
        ];

        this.tabRects = [];
        let cursor = -size.width / 2 + 18;
        tabs.forEach((tab) => {
            this.fillRoundRect(graphics, cursor, -chipHeight / 2, chipWidth, chipHeight, chipHeight / 2, tab.fill, COLORS.border);
            this.tabRects.push({
                key: tab.key,
                rect: {
                    x: cursor + size.width / 2,
                    y: size.height / 2 - chipHeight / 2,
                    width: chipWidth,
                    height: chipHeight,
                },
                locked: tab.locked,
            });
            cursor += chipWidth + gap;
        });
    }

    private drawLevelRailCard(): void {
        if (!this.levelRailRoot || !this.runtime) {
            return;
        }

        const graphics = this.levelRailRoot.getComponent(Graphics) ?? this.levelRailRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.levelRailRoot);
        graphics.clear();
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 30, COLORS.card, COLORS.border);
        this.fillRoundRect(graphics, -size.width / 2 + 20, size.height / 2 - 34, 68, 20, 10, COLORS.warning, new Color(236, 205, 135, 228));
        this.fillRoundRect(graphics, -size.width / 2 + 22, -size.height / 2 + 22, size.width - 44, 10, 5, new Color(234, 227, 214, 255), new Color(0, 0, 0, 0));
        graphics.fillColor = COLORS.primary;
        graphics.roundRect(-size.width / 2 + 22, -size.height / 2 + 22, Math.max(18, (size.width - 44) * this.runtime.chapterProgress), 10, 5);
        graphics.fill();
    }

    private drawRewardCard(): void {
        if (!this.rewardPreviewRoot || !this.runtime) {
            return;
        }

        const graphics = this.rewardPreviewRoot.getComponent(Graphics) ?? this.rewardPreviewRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.rewardPreviewRoot);
        graphics.clear();
        const claimable = this.runtime.dailyTask.claimableReward.count > 0;
        this.fillRoundRect(
            graphics,
            -size.width / 2,
            -size.height / 2,
            size.width,
            size.height,
            28,
            claimable ? new Color(255, 248, 222, 252) : COLORS.card,
            claimable ? new Color(231, 193, 94, 226) : COLORS.border,
        );
        drawSunflowerFaceArt(graphics, -size.width / 2 + 42, 0, 48, claimable, 0.2);
        if (claimable) {
            this.fillRoundRect(graphics, size.width / 2 - 120, -17, 96, 34, 17, COLORS.primary, COLORS.primaryStroke);
        }
    }

    private drawHintCard(): void {
        if (!this.lockedHintRoot || !this.runtime) {
            return;
        }

        const graphics = this.lockedHintRoot.getComponent(Graphics) ?? this.lockedHintRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.lockedHintRoot);
        graphics.clear();
        const canUpgrade = this.runtime.gardenUpgrade.nextLevel && this.runtime.gardenUpgrade.affordable;
        this.fillRoundRect(
            graphics,
            -size.width / 2,
            -size.height / 2,
            size.width,
            size.height,
            26,
            canUpgrade ? new Color(240, 248, 226, 252) : COLORS.card,
            canUpgrade ? new Color(168, 202, 120, 220) : COLORS.border,
        );
    }

    private drawPrimaryActionCard(): void {
        if (!this.primaryActionRoot) {
            return;
        }

        const graphics = this.primaryActionRoot.getComponent(Graphics) ?? this.primaryActionRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.primaryActionRoot);
        graphics.clear();
        this.fillRoundRect(graphics, -size.width / 2, -size.height / 2, size.width, size.height, 34, COLORS.primary, COLORS.primaryStroke);
    }

    private drawOverlay(): void {
        if (!this.overlayRoot) {
            return;
        }

        const graphics = this.overlayRoot.getComponent(Graphics) ?? this.overlayRoot.addComponent(Graphics);
        const size = this.getNodeSize(this.overlayRoot);
        graphics.clear();
        if (this.overlayKind === 'none') {
            return;
        }

        graphics.fillColor = COLORS.overlay;
        graphics.rect(-size.width / 2, -size.height / 2, size.width, size.height);
        graphics.fill();
        this.fillRoundRect(
            graphics,
            -size.width * 0.32,
            -size.height * 0.12,
            size.width * 0.64,
            size.height * 0.30,
            34,
            COLORS.card,
            COLORS.border,
        );
        this.fillRoundRect(
            graphics,
            -98,
            size.height * 0.03,
            196,
            26,
            13,
            COLORS.warning,
            new Color(236, 205, 135, 228),
        );
    }

    private renderStatLabels(): void {
        if (!this.currencyRoot || !this.runtime) {
            return;
        }

        const size = this.getNodeSize(this.currencyRoot);
        const gap = 10;
        const pillHeight = size.height - 20;
        const staminaWidth = (size.width - 44 - gap * 3) * 0.29;
        const pillWidth = (size.width - 44 - staminaWidth - gap * 3) / 3;
        const widths = [staminaWidth, pillWidth, pillWidth, pillWidth];
        const texts = [
            `\u4f53\u529b\n${this.runtime.currentStamina}/${this.runtime.maxStamina}`,
            `\u91d1\u5e01\n${this.runtime.coins}`,
            `\u9633\u5149\n${this.runtime.totalSunshine}`,
            `\u7231\u5fc3\n${this.runtime.maxLives}/${this.runtime.maxLives}`,
        ];

        let cursor = 22;
        widths.forEach((width, index) => {
            const label = this.ensureRuntimeLabel(this.currencyRoot, `CurrencyStatRuntimeLabel${index}`);
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                { x: cursor + 28, y: 10, width: width - 34, height: pillHeight },
                14,
                20,
                true,
                1,
                COLORS.text,
            );
            label.string = texts[index];
            cursor += width + gap;
        });
    }

    private renderTabLabels(): void {
        if (!this.chapterTabsRoot || !this.runtime || this.tabRects.length === 0) {
            return;
        }

        const size = this.getNodeSize(this.chapterTabsRoot);
        const labels: Record<HomeTabKey, string> = {
            codex: '\u56fe\u9274',
            challenge: this.runtime.challenge.unlocked ? '\u8bd5\u70bc' : '\u8bd5\u70bc\u5f85\u5f00',
            garden: '\u82b1\u623f',
        };

        this.tabRects.forEach((tab, index) => {
            const label = this.ensureRuntimeLabel(this.chapterTabsRoot!, `HomeTabRuntimeLabel${index}`);
            const isActive = tab.key === this.runtime?.currentPage;
            this.placeSimpleLabel(
                label,
                size.width,
                size.height,
                tab.rect,
                15,
                20,
                true,
                1,
                tab.locked ? COLORS.subText : isActive ? COLORS.text : new Color(109, 95, 79, 255),
            );
            label.string = isActive ? `${labels[tab.key]} \u2022` : labels[tab.key];
        });
    }

    private placeHeaderLabels(width: number, height: number): void {
        this.placeSimpleLabel(this.titleLabel, width, height, { x: 0, y: 10, width, height: 42 }, 30, 38, true, 1, COLORS.text);
        this.placeSimpleLabel(this.subTitleLabel, width, height, { x: 32, y: 56, width: width - 64, height: 24 }, 14, 20, true, 1, COLORS.subText);
    }

    private placeHeroLabels(width: number, height: number, scale: number): void {
        this.placeSimpleLabel(this.gardenNameLabel, width, height, { x: 28 * scale, y: 18 * scale, width: width - 180 * scale, height: 34 * scale }, 28 * scale, 34 * scale, true, 0, COLORS.text);
        this.placeSimpleLabel(this.gardenDescLabel, width, height, { x: 28 * scale, y: 60 * scale, width: width - 192 * scale, height: 34 * scale }, 15 * scale, 22 * scale, true, 0, COLORS.subText);
        this.placeSimpleLabel(this.gardenProgressLabel, width, height, { x: 28 * scale, y: height - 88 * scale, width: width - 56 * scale, height: 48 * scale }, 15 * scale, 22 * scale, true, 0, COLORS.text);
    }

    private placeSimpleLabel(
        label: Label | null,
        parentWidth: number,
        parentHeight: number,
        rect: RectLayout,
        fontSize: number,
        lineHeight: number,
        bold: boolean,
        align: TextAlign,
        color: Color,
    ): void {
        if (!label) {
            return;
        }

        const transform = label.node.getComponent(UITransform) ?? label.node.addComponent(UITransform);
        transform.setContentSize(rect.width, rect.height);
        label.node.setPosition(rect.x + rect.width / 2 - parentWidth / 2, parentHeight / 2 - rect.y - rect.height / 2, 0);
        label.fontSize = Math.max(12, Math.round(fontSize));
        label.lineHeight = Math.max(label.fontSize + 4, Math.round(lineHeight));
        label.isBold = bold;
        label.color = color;
        const alignLabel = label as Label & { _horizontalAlign: number; _verticalAlign: number };
        alignLabel._horizontalAlign = align;
        alignLabel._verticalAlign = 1;
    }

    private setNodeRect(node: Node | null, x: number, y: number, width: number, height: number): void {
        if (!node) {
            return;
        }
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(width, height);
        node.setPosition(x, y, 0);
    }

    private getNodeSize(node: Node): { width: number; height: number } {
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        return {
            width: transform.contentSize.width,
            height: transform.contentSize.height,
        };
    }

    private fillRoundRect(
        graphics: Graphics,
        x: number,
        y: number,
        width: number,
        height: number,
        radius: number,
        fill: Color,
        stroke: Color,
    ): void {
        graphics.fillColor = fill;
        graphics.roundRect(x, y, width, height, radius);
        graphics.fill();
        if (stroke.a > 0) {
            graphics.lineWidth = 1.2;
            graphics.strokeColor = stroke;
            graphics.roundRect(x, y, width, height, radius);
            graphics.stroke();
        }
    }

    private drawStatIcon(graphics: Graphics, index: number, centerX: number, centerY: number): void {
        if (index === 0) {
            graphics.fillColor = new Color(244, 182, 77, 255);
            graphics.moveTo(centerX, centerY + 10);
            graphics.lineTo(centerX - 6, centerY - 2);
            graphics.lineTo(centerX + 2, centerY - 2);
            graphics.lineTo(centerX - 2, centerY - 14);
            graphics.lineTo(centerX + 8, centerY + 0);
            graphics.lineTo(centerX + 1, centerY + 0);
            graphics.close();
            graphics.fill();
            return;
        }

        if (index === 1) {
            graphics.fillColor = new Color(247, 186, 53, 255);
            graphics.circle(centerX, centerY, 9);
            graphics.fill();
            graphics.strokeColor = new Color(217, 141, 48, 220);
            graphics.lineWidth = 1;
            graphics.circle(centerX, centerY, 8.4);
            graphics.stroke();
            return;
        }

        if (index === 2) {
            graphics.fillColor = new Color(255, 223, 104, 255);
            graphics.circle(centerX, centerY + 1, 9);
            graphics.fill();
            graphics.fillColor = new Color(165, 104, 47, 255);
            graphics.circle(centerX, centerY + 1, 5);
            graphics.fill();
            return;
        }

        graphics.fillColor = new Color(250, 141, 163, 255);
        graphics.moveTo(centerX, centerY - 7);
        graphics.bezierCurveTo(centerX - 10, centerY - 16, centerX - 18, centerY - 2, centerX, centerY + 11);
        graphics.bezierCurveTo(centerX + 18, centerY - 2, centerX + 10, centerY - 16, centerX, centerY - 7);
        graphics.close();
        graphics.fill();
    }

    private ensureRuntimeLabel(parent: Node, name: string): Label {
        let node = parent.getChildByName(name);
        if (!node) {
            node = new Node(name);
            node.layer = parent.layer;
            node.parent = parent;
            node.addComponent(UITransform);
            node.addComponent(Label);
        }

        return node.getComponent(Label) ?? node.addComponent(Label);
    }

    private safeOff(node: Node | null, handler: (...args: unknown[]) => void): void {
        const maybeNode = node as (Node & { isValid?: boolean }) | null;
        if (!maybeNode || maybeNode.isValid === false) {
            return;
        }
        maybeNode.off(Node.EventType.TOUCH_END, handler, this);
    }

    private handleCurrencyTap(): void {
        const progress = normalizeProgressionState(getProgressionState());
        this.showOverlay(
            'currency',
            `\u8d44\u6e90\u6982\u89c8\n\u4f53\u529b ${progress.stamina}/${progress.maxStamina}\n\u91d1\u5e01 ${progress.coins}  \u9633\u5149 ${progress.totalSunshine}\n\u7231\u5fc3 ${progress.maxLives}/${progress.maxLives}`,
        );
    }

    private handleGardenHeroTap(): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (this.runtime?.currentPage === 'garden' && canUpgradeGarden(progress)) {
            const next = applyGardenUpgrade(progress);
            setProgressionState(next);
            const summary = buildGardenUpgradeSummary(next);
            this.refreshHome();
            this.showOverlay('status', `\u82b1\u623f\u5df2\u5347\u7ea7\n\u5f53\u524d Lv.${summary.currentLevel}  ${summary.currentName}`);
            return;
        }

        this.openPage('garden');
    }

    private handleTabsTap(event: EventTouch): void {
        if (!this.chapterTabsRoot || this.tabRects.length === 0) {
            return;
        }

        const localPoint = this.toTopLeftPoint(this.chapterTabsRoot, event);
        const target = this.tabRects.find((tab) => this.isPointInRect(localPoint, tab.rect));
        if (!target) {
            return;
        }

        if (target.key === 'codex') {
            this.openPage('codex');
            return;
        }
        if (target.key === 'challenge') {
            if (!target.locked) {
                this.openPage('challenge');
            } else {
                this.showOverlay('challenge', this.buildChallengeOverlayText());
            }
            return;
        }
        this.openPage('garden');
    }

    private handleLevelRailTap(): void {
        if (this.runtime?.currentPage === 'home') {
            this.startLevel();
            return;
        }
        this.openPage('home');
    }

    private handleRewardTap(): void {
        if (this.runtime?.currentPage !== 'home') {
            this.openPage(this.runtime?.currentPage === 'codex' ? 'garden' : 'home');
            return;
        }
        const progress = normalizeProgressionState(getProgressionState());
        const summary = buildDailyTaskSummary(progress);
        if (summary.claimableReward.count > 0) {
            const next = claimDailyTaskRewards(progress);
            setProgressionState(next);
            const reward = summary.claimableReward;
            this.refreshHome();
            this.showOverlay('reward', `\u9886\u53d6\u6210\u529f\n+\u9633\u5149 ${reward.rewardSun}\n+\u91d1\u5e01 ${reward.rewardCoin}  +\u4f53\u529b ${reward.rewardStamina}`);
            return;
        }

        this.showOverlay('commercial', this.buildCommercialOverlayText());
    }

    private handleHintTap(): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (this.runtime?.currentPage === 'garden') {
            if (canUpgradeGarden(progress)) {
                this.handleGardenHeroTap();
                return;
            }
            this.openPage('home');
            return;
        }

        if (this.runtime?.currentPage === 'challenge') {
            this.openPage('home');
            return;
        }

        if (this.runtime?.currentPage === 'codex') {
            this.openPage('garden');
            return;
        }

        if (canUpgradeGarden(progress)) {
            this.openPage('garden');
            return;
        }

        if (this.runtime?.challenge.unlocked) {
            this.openPage('challenge');
            return;
        }

        this.openPage('garden');
    }

    private handlePrimaryActionTap(): void {
        if (this.runtime?.currentPage === 'garden') {
            const progress = normalizeProgressionState(getProgressionState());
            if (canUpgradeGarden(progress)) {
                this.handleGardenHeroTap();
            } else {
                this.startLevel();
            }
            return;
        }

        if (this.runtime?.currentPage === 'challenge') {
            this.openPage('home');
            return;
        }

        if (this.runtime?.currentPage === 'codex') {
            this.openPage('garden');
            return;
        }

        this.startLevel();
    }

    private handleOverlayTap(): void {
        if (this.overlayKind === 'none') {
            return;
        }
        this.overlayKind = 'none';
        this.overlayText = '';
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
    }

    private startLevel(): void {
        const progress = normalizeProgressionState(getProgressionState());
        if (progress.stamina < MAIN_LEVEL_STAMINA_COST) {
            this.showOverlay(
                'status',
                `\u4f53\u529b\u4e0d\u8db3\n\u4e3b\u7ebf\u6bcf\u5173\u6d88\u8017 ${MAIN_LEVEL_STAMINA_COST} \u70b9\u4f53\u529b\n\u5b8c\u6210\u4eca\u65e5\u4efb\u52a1\u53ef\u8865\u5145\u4f53\u529b`,
            );
            return;
        }
        setProgressionState({
            ...progress,
            currentPage: 'level',
            stamina: Math.max(0, progress.stamina - MAIN_LEVEL_STAMINA_COST),
        });
        openLevelScene();
    }

    private openPage(page: HomePageMode): void {
        const progress = normalizeProgressionState(getProgressionState());
        setProgressionState({
            ...progress,
            currentPage: page,
        });
        this.refreshHome(true);
    }

    private showOverlay(kind: OverlayKind, text: string): void {
        this.overlayKind = kind;
        this.overlayText = text;
        this.syncOverlay();
        this.syncDebugState();
        this.renderDecorations();
    }

    private syncOverlay(): void {
        if (!this.overlayRoot) {
            return;
        }

        this.overlayRoot.active = this.overlayKind !== 'none';
        if (this.statusLabel) {
            this.statusLabel.string = this.overlayText;
        }
    }

    private buildGardenOverlayText(): string {
        const progress = normalizeProgressionState(getProgressionState());
        const summary = buildGardenUpgradeSummary(progress);
        const bonuses = getGardenBonuses(progress.gardenLevel);

        if (!summary.nextLevel || !summary.nextName) {
            return `\u82b1\u623f\u6210\u957f\nLv.${summary.currentLevel}  ${summary.currentName}\n\u5df2\u8fbe\u5f53\u524d\u7248\u672c\u6700\u9ad8\u7b49\u7ea7\n\u52a0\u6210\uff1a\u63d0\u793a +${bonuses.hintBonus}\uff0c\u76f4\u663e +${bonuses.revealBonus}\uff0c\u91d1\u5e01 +${bonuses.coinBonus}`;
        }

        return `\u82b1\u623f\u6210\u957f\nLv.${summary.currentLevel}  ${summary.currentName}\n\u4e0b\u4e00\u7ea7 ${summary.nextName}\n\u9700 ${summary.cost} \u9633\u5149\uff0c\u8fd8\u5dee ${summary.remainingSunshine}`;
    }

    private buildChallengeOverlayText(): string {
        const challenge = buildChallengeHomeSummary(normalizeProgressionState(getProgressionState()));
        if (!challenge.unlocked) {
            return `\u665a\u4e9b\u5f00\u542f\n${challenge.name}\n${challenge.hint}`;
        }

        return `${challenge.name}\n${challenge.completedCount}/${challenge.totalCount} \u5173\u5df2\u901a\u8fc7\n${challenge.stars}/${challenge.totalStars} \u661f\n${challenge.hint}`;
    }

    private buildCodexOverlayText(): string {
        const progress = normalizeProgressionState(getProgressionState());
        const ownedFlowerCount = Object.values(progress.collectionState.ownedFlowers).filter((count) => count > 0).length;
        return `\u56fe\u9274\u7cfb\u7edf\n\u5df2\u6536\u85cf\u82b1\u79cd ${ownedFlowerCount} \u79cd\n\u82b1\u623f\u4e3b\u9898\u4e0e\u82b1\u79cd\u6536\u85cf\u6570\u636e\u5df2\u5e03\u5c40\n\u540e\u7eed\u5c06\u63a5\u72ec\u7acb\u9875\u9762`;
    }

    private buildCommercialOverlayText(): string {
        const placements = LIVEOPS_CONFIG.placements.filter((placement) => placement.enabled);
        return `\u5546\u4e1a\u5316\u914d\u7f6e\n${placements.map((placement) => `${placement.label}\uff1a${placement.rewardLabel}`).join('\n')}\nMock Reward ${LIVEOPS_CONFIG.fallbackToMockReward ? '\u5df2\u5f00\u542f' : '\u5df2\u5173\u95ed'}`;
    }

    private resolveHomePageMode(page: AppPage): HomePageMode {
        if (page === 'garden' || page === 'challenge' || page === 'codex') {
            return page;
        }
        return 'home';
    }

    private toTopLeftPoint(node: Node, event: EventTouch): Vec3 {
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        const size = transform.contentSize;
        const ui = event.getUILocation();
        const local = transform.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        return new Vec3(local.x + size.width / 2, size.height / 2 - local.y, 0);
    }

    private isPointInRect(point: Vec3, rect: RectLayout): boolean {
        return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
    }

    private syncDebugState(): void {
        const globalState = globalThis as HomeDebugGlobal;
        globalState.__huahuaHomeDebug = {
            overlayKind: this.overlayKind,
            overlayText: this.overlayText,
            currentPage: this.runtime?.currentPage ?? 'home',
            runtime: this.runtime,
        };
    }

    private findDescendant(root: Node | null | undefined, name: string): Node | null {
        if (!root) {
            return null;
        }
        if (root.name === name) {
            return root;
        }
        for (const child of root.children) {
            const found = this.findDescendant(child, name);
            if (found) {
                return found;
            }
        }
        return null;
    }
}
