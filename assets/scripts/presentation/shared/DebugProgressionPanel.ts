import { _decorator, Color, Component, EventTouch, Graphics, Label, Node, UITransform } from 'cc';
import { getLevelIndexInChapter, resolveChapterForLevelIndex } from '../domain/chapter/ChapterDefinition';
import {
    findChapterPhaseAcceptance,
    getBucketExperienceAcceptance,
    getChapterPhaseAcceptance,
    MainlineBucketExperienceAcceptance,
    MainlineChapterPhaseAcceptance,
} from '../domain/level/MainlineExperienceCurveAcceptance';
import { getMainLevelBucketId, getMainLevelDefinition, getMainlineRouteId } from '../domain/level/LevelDefinition';
import { getMainlineLevelPoolRoute } from '../domain/level/MainlineLevelPoolPlan';
import { getMainlineTelemetryRecord, getMainlineTelemetryStore, MainlineTelemetryLevelRecord } from '../domain/level/MainlineLevelTelemetry';
import { AppPage, getProgressionState } from '../domain/progression/ProgressionState';
import { buildGardenPageSummary, normalizeProgressionState } from '../domain/progression/ProgressionSystems';
import { DebugProfileId, ensureDebugProgressionTools, getDebugProgressionTools } from './DebugProgressionTools';
import { isTouchInsideNodeRect } from './TouchHitTest';

const { ccclass } = _decorator;

const PANEL_ROOT_NAME = 'DebugProgressionPanelRoot';
const MAX_PHASE_BLOCKS = 6;
const METRIC_TRACK_HEIGHT = 8;
const DEBUG_PAGE_OPTIONS: Array<{ page: AppPage; label: string }> = [
    { page: 'codex', label: '图鉴' },
    { page: 'themeDraw', label: '抽卡' },
    { page: 'garden', label: '花房' },
    { page: 'home', label: '首页' },
    { page: 'level', label: '关卡' },
    { page: 'challenge', label: '试炼' },
];
const DEBUG_PAGE_LABELS: Partial<Record<AppPage, string>> = {
    garden: '花房页',
    home: '首页',
    level: '关卡页',
    challenge: '试炼页',
    codex: '图鉴页',
    themeDraw: '抽卡页',
    showcase: '回看页',
    leaderboard: '排行榜',
    inventory: '装饰页',
    tutorial: '教程',
};

type DashboardTone = 'ok' | 'hard' | 'soft' | 'insufficient';

interface RectLike {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface PanelButtonNodes {
    node: Node;
    label: Label;
}

interface ChipNodes {
    node: Node;
    label: Label;
}

interface InfoCardNodes {
    node: Node;
    eyebrow: Label;
    title: Label;
    body: Label;
    chip: ChipNodes;
}

interface MetricRowNodes {
    node: Node;
    label: Label;
    value: Label;
    target: Label;
    track: Node;
    band: Node;
    fill: Node;
}

interface AcceptanceCardNodes {
    node: Node;
    title: Label;
    subtitle: Label;
    chip: ChipNodes;
    rows: MetricRowNodes[];
}

interface PhaseBlockNodes {
    node: Node;
    title: Label;
    subtitle: Label;
    detail: Label;
    coverage: Label;
    chip: ChipNodes;
}

interface ProfileCardNodes {
    node: Node;
    title: Label;
    body: Label;
    target: Label;
    applyButton: PanelButtonNodes;
    autoButton: PanelButtonNodes;
}

interface MetricRowView {
    label: string;
    value: string;
    target: string;
    actualProgress: number;
    targetStart: number;
    targetEnd: number;
    tone: DashboardTone;
}

interface PhaseView {
    title: string;
    subtitle: string;
    detail: string;
    coverage: string;
    chip: string;
    tone: DashboardTone;
    isCurrent: boolean;
    isExtension: boolean;
}

interface DashboardViewModel {
    subtitle: string;
    entryHint: string;
    contextChip: string;
    contextTitle: string;
    contextBody: string;
    acceptanceTitle: string;
    acceptanceSubtitle: string;
    acceptanceChip: string;
    acceptanceTone: DashboardTone;
    metrics: MetricRowView[];
    phaseViews: PhaseView[];
}

function shouldShowDebugProgressionPanel(): boolean {
    const location = (globalThis as { location?: unknown }).location;
    const search = typeof location === 'object' && location && 'search' in location ? String((location as { search?: string }).search ?? '') : '';
    const hash = typeof location === 'object' && location && 'hash' in location ? String((location as { hash?: string }).hash ?? '') : '';
    const storage = (globalThis as { localStorage?: { getItem: (key: string) => string | null } }).localStorage;
    return /(?:\?|&)debugPanel=1(?:&|$)/.test(search) || /(?:^|#)debugPanel=1(?:&|$)/.test(hash) || storage?.getItem('huahua-debug-panel') === '1';
}

function clamp01(value: number): number {
    return Math.max(0, Math.min(1, value));
}

function sum(values: number[]): number {
    return values.reduce((total, value) => total + value, 0);
}

function average(values: number[]): number | null {
    if (!values.length) {
        return null;
    }
    return sum(values) / values.length;
}

function safeDivide(numerator: number, denominator: number): number | null {
    if (denominator <= 0) {
        return null;
    }
    return numerator / denominator;
}

function findDescendantByName(root: Node | null, name: string): Node | null {
    if (!root) {
        return null;
    }
    if (root.name === name) {
        return root;
    }
    for (const child of root.children) {
        const match = findDescendantByName(child, name);
        if (match) {
            return match;
        }
    }
    return null;
}

function hasUsableRect(node: Node | null): boolean {
    const transform = node?.getComponent(UITransform) ?? null;
    const width = transform?.contentSize.width ?? 0;
    const height = transform?.contentSize.height ?? 0;
    return width > 0 && height > 0;
}

function resolveDebugPanelHost(sceneRoot: Node): Node | null {
    const canvas = findDescendantByName(sceneRoot, 'Canvas');
    if (hasUsableRect(canvas)) {
        return canvas;
    }
    const uiRoot = findDescendantByName(sceneRoot, 'UIRoot');
    if (hasUsableRect(uiRoot)) {
        return uiRoot;
    }
    return canvas ?? uiRoot ?? sceneRoot;
}

function getPageLabel(page: AppPage | undefined): string {
    return DEBUG_PAGE_LABELS[page ?? 'codex'] ?? (page || '页面');
}

function applyLabelAlignment(label: Label, horizontalAlign: number): void {
    const internal = label as Label & { _horizontalAlign?: number; _verticalAlign?: number; enableWrapText?: boolean };
    internal._horizontalAlign = horizontalAlign;
    internal._verticalAlign = 1;
    internal.enableWrapText = true;
}

function formatDurationMs(durationMs: number | null | undefined): string {
    if (!durationMs || durationMs <= 0) {
        return '--';
    }
    return `${(durationMs / 1000).toFixed(durationMs >= 100000 ? 0 : 1)}s`;
}

function formatRatePercent(rate: number | null | undefined): string {
    if (rate === null || rate === undefined) {
        return '--';
    }
    return `${Math.round(rate * 100)}%`;
}

function formatPhaseRange(phase: MainlineChapterPhaseAcceptance | null): string {
    if (!phase) {
        return '--';
    }
    return `${phase.levelStart}-${phase.levelEnd}关`;
}

function formatChapterTag(chapterId: string | undefined): string {
    if (!chapterId) {
        return '章节?';
    }
    const match = chapterId.match(/(\d+)/);
    return match ? `章节${Number(match[1])}` : chapterId;
}

function getStatusLabel(tone: DashboardTone): string {
    switch (tone) {
        case 'ok':
            return '正常';
        case 'hard':
            return '偏难';
        case 'soft':
            return '偏松';
        default:
            return '待测';
    }
}

function color(r: number, g: number, b: number, a = 255): Color {
    return new Color(r, g, b, a);
}

function withAlpha(source: Color, alpha: number): Color {
    return color(source.r, source.g, source.b, alpha);
}

function getTonePalette(tone: DashboardTone): { fill: Color; stroke: Color; chipFill: Color; chipText: Color; bar: Color } {
    switch (tone) {
        case 'ok':
            return {
                fill: color(239, 248, 234, 255),
                stroke: color(184, 213, 169, 255),
                chipFill: color(209, 235, 194, 255),
                chipText: color(74, 114, 61, 255),
                bar: color(122, 173, 104, 255),
            };
        case 'hard':
            return {
                fill: color(252, 239, 235, 255),
                stroke: color(233, 189, 180, 255),
                chipFill: color(247, 213, 205, 255),
                chipText: color(147, 79, 67, 255),
                bar: color(220, 130, 111, 255),
            };
        case 'soft':
            return {
                fill: color(236, 245, 252, 255),
                stroke: color(186, 208, 226, 255),
                chipFill: color(210, 228, 242, 255),
                chipText: color(70, 109, 144, 255),
                bar: color(112, 160, 198, 255),
            };
        default:
            return {
                fill: color(247, 243, 237, 255),
                stroke: color(221, 210, 197, 255),
                chipFill: color(237, 229, 217, 255),
                chipText: color(117, 106, 95, 255),
                bar: color(197, 183, 167, 255),
            };
    }
}

function getRouteDisplayName(routeId: string): string {
    return getMainlineLevelPoolRoute(routeId)?.name ?? routeId;
}

function getTelemetryRecordsForPhase(phase: MainlineChapterPhaseAcceptance): MainlineTelemetryLevelRecord[] {
    const store = getMainlineTelemetryStore();
    return Object.values(store.levels).filter(
        (record) =>
            record.chapterId === phase.chapterId &&
            record.levelIndexInChapter >= phase.levelStart &&
            record.levelIndexInChapter <= phase.levelEnd,
    );
}

function evaluatePhaseTone(
    phase: MainlineChapterPhaseAcceptance,
    records: MainlineTelemetryLevelRecord[],
    coverageCount: number,
): DashboardTone {
    const totalLevels = Math.max(1, phase.levelEnd - phase.levelStart + 1);
    const minCoverage = Math.min(totalLevels, totalLevels >= 3 ? 2 : 1);
    if (coverageCount < minCoverage) {
        return 'insufficient';
    }

    const clearDurations = records
        .map((record) => record.firstClearDurationMs)
        .filter((duration): duration is number => typeof duration === 'number' && duration > 0);
    const averageClearDurationMs = average(clearDurations);
    const clearedRecords = records.filter((record) => record.clears > 0);
    const firstTryRate = clearedRecords.length
        ? average(clearedRecords.map((record) => (record.attempts === 1 ? 1 : 0)))
        : null;
    const hintRate = safeDivide(sum(records.map((record) => record.hintUses)), Math.max(1, sum(records.map((record) => record.attempts))));

    const tooSlow =
        averageClearDurationMs !== null && averageClearDurationMs > phase.averageFirstClearSeconds.max * 1000 * 1.08;
    const tooManyHints = hintRate !== null && hintRate > phase.hintUseRateMax * 1.12;
    const weakFirstTry = firstTryRate !== null && firstTryRate < phase.firstTryClearRateMin - 0.08;
    if (tooSlow || tooManyHints || weakFirstTry) {
        return 'hard';
    }

    const tooFast =
        averageClearDurationMs !== null && averageClearDurationMs < phase.averageFirstClearSeconds.min * 1000 * 0.82;
    const veryHighFirstTry =
        firstTryRate !== null && firstTryRate > Math.min(1, phase.firstTryClearRateMin + 0.18);
    const veryLowHints = hintRate !== null && hintRate < phase.hintUseRateMax * 0.45;
    if (tooFast && veryHighFirstTry && veryLowHints) {
        return 'soft';
    }

    return 'ok';
}

function evaluateBucketTone(
    acceptance: MainlineBucketExperienceAcceptance | null,
    telemetry: MainlineTelemetryLevelRecord | null,
): DashboardTone {
    if (!acceptance || !telemetry || telemetry.attempts <= 0) {
        return 'insufficient';
    }

    const hintRate = safeDivide(telemetry.hintUses, telemetry.attempts) ?? 0;
    const slowClear =
        telemetry.firstClearDurationMs !== null &&
        telemetry.firstClearDurationMs > acceptance.firstClearSeconds.max * 1000 * 1.08;
    const tooManyAttempts = telemetry.attempts >= 3;
    const tooManyHints = hintRate > acceptance.hintUseRateMax * 1.12;
    const stalled = telemetry.clears <= 0 && telemetry.attempts >= 2;
    if (slowClear || tooManyAttempts || tooManyHints || stalled) {
        return 'hard';
    }

    const fastClear =
        telemetry.firstClearDurationMs !== null &&
        telemetry.firstClearDurationMs < acceptance.firstClearSeconds.min * 1000 * 0.8;
    const cleanOneTry = telemetry.clears > 0 && telemetry.attempts === 1 && telemetry.hintUses === 0;
    if (fastClear && cleanOneTry) {
        return 'soft';
    }

    return 'ok';
}

function buildDurationMetric(
    acceptance: MainlineBucketExperienceAcceptance | null,
    telemetry: MainlineTelemetryLevelRecord | null,
): MetricRowView {
    const actualMs = telemetry?.firstClearDurationMs ?? null;
    const targetRange = acceptance?.firstClearSeconds ?? null;
    const scaleMaxSeconds = Math.max(
        targetRange?.max ? targetRange.max * 1.4 : 60,
        actualMs ? actualMs / 1000 * 1.15 : 0,
    );
    const actualProgress = actualMs ? clamp01(actualMs / 1000 / scaleMaxSeconds) : 0;
    const targetStart = targetRange ? clamp01(targetRange.min / scaleMaxSeconds) : 0;
    const targetEnd = targetRange ? clamp01(targetRange.max / scaleMaxSeconds) : 0;
    const tone =
        !acceptance || actualMs === null
            ? 'insufficient'
            : actualMs > acceptance.firstClearSeconds.max * 1000
              ? 'hard'
              : actualMs < acceptance.firstClearSeconds.min * 1000
                ? 'soft'
                : 'ok';
    return {
        label: '首通时长',
        value: formatDurationMs(actualMs),
        target: targetRange ? `${targetRange.min}-${targetRange.max}s` : '--',
        actualProgress,
        targetStart,
        targetEnd,
        tone,
    };
}

function buildFirstTryMetric(
    acceptance: MainlineBucketExperienceAcceptance | null,
    telemetry: MainlineTelemetryLevelRecord | null,
): MetricRowView {
    const actual =
        telemetry?.clears && telemetry.attempts > 0
            ? telemetry.attempts === 1
                ? 1
                : 0
            : telemetry?.attempts
              ? 0
              : null;
    const minRate = acceptance?.firstTryClearRateMin ?? null;
    const tone =
        actual === null || minRate === null ? 'insufficient' : actual < minRate ? 'hard' : actual > Math.min(1, minRate + 0.22) ? 'soft' : 'ok';
    return {
        label: '一把过',
        value: actual === null ? '--' : formatRatePercent(actual),
        target: minRate === null ? '--' : `>=${formatRatePercent(minRate)}`,
        actualProgress: actual === null ? 0 : clamp01(actual),
        targetStart: minRate === null ? 0 : clamp01(minRate),
        targetEnd: 1,
        tone,
    };
}

function buildHintMetric(
    acceptance: MainlineBucketExperienceAcceptance | null,
    telemetry: MainlineTelemetryLevelRecord | null,
): MetricRowView {
    const actualRate = telemetry && telemetry.attempts > 0 ? telemetry.hintUses / telemetry.attempts : null;
    const maxRate = acceptance?.hintUseRateMax ?? null;
    const scaleMax = Math.max(0.36, maxRate ? maxRate * 1.8 : 0.18, actualRate ? actualRate * 1.2 : 0);
    const tone =
        actualRate === null || maxRate === null ? 'insufficient' : actualRate > maxRate ? 'hard' : actualRate < maxRate * 0.35 ? 'soft' : 'ok';
    return {
        label: '提示率',
        value: actualRate === null ? '--' : formatRatePercent(actualRate),
        target: maxRate === null ? '--' : `<=${formatRatePercent(maxRate)}`,
        actualProgress: actualRate === null ? 0 : clamp01(actualRate / scaleMax),
        targetStart: 0,
        targetEnd: maxRate === null ? 0 : clamp01(maxRate / scaleMax),
        tone,
    };
}

function buildPhaseView(
    phase: MainlineChapterPhaseAcceptance,
    isCurrent: boolean,
): PhaseView {
    const records = getTelemetryRecordsForPhase(phase);
    const totalLevels = Math.max(1, phase.levelEnd - phase.levelStart + 1);
    const coverageCount = new Set(records.map((record) => record.levelIndexInChapter)).size;
    const tone = evaluatePhaseTone(phase, records, coverageCount);
    return {
        title: `${phase.levelStart}-${phase.levelEnd}关`,
        subtitle: `${phase.averageFirstClearSeconds.min}-${phase.averageFirstClearSeconds.max}s`,
        detail: `一把过≥${formatRatePercent(phase.firstTryClearRateMin)}`,
        coverage: coverageCount > 0 ? `实测 ${coverageCount}/${totalLevels}` : '待测',
        chip: getStatusLabel(tone),
        tone,
        isCurrent,
        isExtension: !!phase.isPostChapterExtension,
    };
}

function buildDashboardModel(): DashboardViewModel {
    const tools = getDebugProgressionTools();
    const state = normalizeProgressionState(getProgressionState());
    const garden = buildGardenPageSummary(state);
    const autoProfile = tools?.getAutoProfile() ?? null;
    const chapter = resolveChapterForLevelIndex(state.levelIndex);
    const chapterId = chapter?.id ?? 'chapter-01';
    const levelIndexInChapter = getLevelIndexInChapter(state.levelIndex);
    const phase = chapter ? findChapterPhaseAcceptance(chapter.id, levelIndexInChapter) : null;
    const routeId = getMainlineRouteId(chapterId);
    const bucketId = getMainLevelBucketId(state.levelIndex);
    const bucketAcceptance = bucketId ? getBucketExperienceAcceptance(bucketId) : null;
    const telemetryLevelId = getMainLevelDefinition(state.levelIndex).levelId;
    const telemetry = getMainlineTelemetryRecord(telemetryLevelId);
    const acceptanceTone = evaluateBucketTone(bucketAcceptance, telemetry);
    const selectedPageLabel = getPageLabel(state.currentPage);
    const phaseViews = getChapterPhaseAcceptance(chapterId).slice(0, MAX_PHASE_BLOCKS).map((phaseEntry) =>
        buildPhaseView(phaseEntry, phase?.phaseId === phaseEntry.phaseId),
    );
    const autoText = autoProfile
        ? `自动档 ${tools?.listProfiles().find((entry) => entry.id === autoProfile.profileId)?.label ?? autoProfile.profileId} · ${getPageLabel(autoProfile.pageOverride ?? 'codex')}`
        : '自动档未启用';
    const attemptSummary = telemetry
        ? `尝试 ${telemetry.attempts} · 最近 ${telemetry.lastOutcome ?? '--'} · 最优 ${formatDurationMs(telemetry.bestClearDurationMs)}`
        : '当前关卡暂无遥测';

    return {
        subtitle: '编辑器内直接切状态，同时查看当前主线难度是否跑偏。',
        entryHint: autoProfile ? '自动已开' : '状态直达',
        contextChip: formatChapterTag(chapterId),
        contextTitle: `第${state.levelIndex + 1}关 · ${selectedPageLabel}`,
        contextBody:
            `${getRouteDisplayName(routeId)}\n` +
            `${bucketId ?? '--'} · ${formatPhaseRange(phase)} · 花房 ${garden.unlockedBatchCount}/${garden.totalBatchCount}\n` +
            `阳光 ${state.totalSunshine} · 体力 ${state.stamina}/${state.maxStamina}\n` +
            `${autoText}`,
        acceptanceTitle: bucketId ?? '当前关卡未绑定 bucket',
        acceptanceSubtitle:
            bucketAcceptance
                ? `${bucketAcceptance.firstClearSeconds.min}-${bucketAcceptance.firstClearSeconds.max}s · 一把过>=${formatRatePercent(bucketAcceptance.firstTryClearRateMin)} · 提示<=${formatRatePercent(bucketAcceptance.hintUseRateMax)}\n${attemptSummary}`
                : '当前关卡暂无难度验收基线',
        acceptanceChip: getStatusLabel(acceptanceTone),
        acceptanceTone,
        metrics: [
            buildDurationMetric(bucketAcceptance, telemetry),
            buildFirstTryMetric(bucketAcceptance, telemetry),
            buildHintMetric(bucketAcceptance, telemetry),
        ],
        phaseViews,
    };
}

export function ensureDebugProgressionPanel(sceneRoot: Node): void {
    if (!shouldShowDebugProgressionPanel()) {
        return;
    }
    const host = resolveDebugPanelHost(sceneRoot);
    if (!host) {
        return;
    }
    let panelNode = host.getChildByName(PANEL_ROOT_NAME);
    if (!panelNode) {
        panelNode = new Node(PANEL_ROOT_NAME);
        panelNode.layer = host.layer;
        host.addChild(panelNode);
    }
    if (!panelNode.getComponent(DebugProgressionPanel)) {
        panelNode.addComponent(DebugProgressionPanel);
    }
}

export function shouldBlockDebugProgressionPanelGlobalInput(sceneRoot: Node, event: EventTouch): boolean {
    const panelNode = findDescendantByName(sceneRoot, PANEL_ROOT_NAME);
    const panel = panelNode?.getComponent(DebugProgressionPanel) ?? null;
    return panel?.shouldBlockGlobalTouch(event) ?? false;
}

@ccclass('DebugProgressionPanel')
class DebugProgressionPanel extends Component {
    private entryButton: PanelButtonNodes | null = null;
    private entryHint: Label | null = null;
    private overlayRoot: Node | null = null;
    private cardRoot: Node | null = null;
    private closeButton: PanelButtonNodes | null = null;
    private titleLabel: Label | null = null;
    private subtitleLabel: Label | null = null;
    private curveLabel: Label | null = null;
    private presetLabel: Label | null = null;
    private contextCard: InfoCardNodes | null = null;
    private acceptanceCard: AcceptanceCardNodes | null = null;
    private pageButtons = new Map<AppPage, PanelButtonNodes>();
    private phaseBlocks: PhaseBlockNodes[] = [];
    private profileCards = new Map<DebugProfileId, ProfileCardNodes>();
    private resetButton: PanelButtonNodes | null = null;
    private disableAutoButton: PanelButtonNodes | null = null;
    private isOpen = false;
    private selectedPage: AppPage = 'codex';
    private hostWidth = 0;
    private hostHeight = 0;
    private dashboardModel: DashboardViewModel | null = null;

    onLoad(): void {
        ensureDebugProgressionTools();
        this.node.getComponent(UITransform) ?? this.node.addComponent(UITransform);
        this.buildPanelNodes();
        this.syncPreferredPage();
        this.refreshPanel(true);
    }

    update(): void {
        this.refreshPanel();
    }

    public shouldBlockGlobalTouch(event: EventTouch): boolean {
        if (this.isOpen && this.overlayRoot?.active) {
            return this.hitWholeNode(this.overlayRoot, event);
        }
        return this.hitWholeNode(this.entryButton?.node ?? null, event);
    }

    private buildPanelNodes(): void {
        this.entryButton = this.createButton(this.node, 'DebugPanelEntryButton', '调试板', () => {
            this.toggleOpen();
        });
        this.entryHint = this.createLabel(this.entryButton.node, 'DebugPanelEntryHint', 10, color(116, 108, 98), 1);

        this.overlayRoot = this.createPanelNode(this.node, 'DebugPanelOverlay');
        this.overlayRoot.active = false;
        this.bindTouchBlock(this.overlayRoot);
        this.overlayRoot.on(
            Node.EventType.TOUCH_END,
            (event: EventTouch) => {
                this.stopEventBubble(event);
                this.closePanel();
            },
            this,
        );

        this.cardRoot = this.createPanelNode(this.overlayRoot, 'DebugPanelCard');
        this.bindTouchBlock(this.cardRoot, true);

        this.titleLabel = this.createLabel(this.cardRoot, 'DebugPanelTitle', 22, color(74, 64, 58), 0);
        this.subtitleLabel = this.createLabel(this.cardRoot, 'DebugPanelSubtitle', 11, color(124, 116, 106), 0);
        this.closeButton = this.createButton(this.cardRoot, 'DebugPanelCloseButton', '关闭', () => {
            this.closePanel();
        });

        DEBUG_PAGE_OPTIONS.forEach((option) => {
            const button = this.createButton(this.cardRoot!, `DebugPageButton-${option.page}`, option.label, () => {
                this.selectedPage = option.page;
                this.refreshPanel(true);
            });
            this.pageButtons.set(option.page, button);
        });

        this.contextCard = this.createInfoCard(this.cardRoot, 'DebugPanelContextCard', '当前预览');
        this.acceptanceCard = this.createAcceptanceCard(this.cardRoot, 'DebugPanelAcceptanceCard');
        this.curveLabel = this.createLabel(this.cardRoot, 'DebugPanelCurveLabel', 12, color(118, 108, 98), 0);
        this.presetLabel = this.createLabel(this.cardRoot, 'DebugPanelPresetLabel', 12, color(118, 108, 98), 0);

        for (let index = 0; index < MAX_PHASE_BLOCKS; index += 1) {
            this.phaseBlocks.push(this.createPhaseBlock(this.cardRoot, `DebugPanelPhaseBlock-${index + 1}`));
        }

        const profiles = getDebugProgressionTools()?.listProfiles() ?? [];
        profiles.forEach((profile) => {
            const cardNode = this.createPanelNode(this.cardRoot!, `DebugProfileCard-${profile.id}`);
            this.bindTouchBlock(cardNode, true);
            const title = this.createLabel(cardNode, 'Title', 15, color(74, 64, 58), 0);
            const body = this.createLabel(cardNode, 'Body', 10, color(120, 112, 103), 0);
            const target = this.createLabel(cardNode, 'Target', 10, color(134, 126, 116), 0);
            const applyButton = this.createButton(cardNode, 'Apply', '进入', () => {
                this.applyProfile(profile.id, false);
            });
            const autoButton = this.createButton(cardNode, 'Auto', '自动预览', () => {
                this.applyProfile(profile.id, true);
            });
            this.profileCards.set(profile.id, {
                node: cardNode,
                title,
                body,
                target,
                applyButton,
                autoButton,
            });
        });

        this.resetButton = this.createButton(this.cardRoot, 'DebugResetButton', '恢复默认', () => {
            getDebugProgressionTools()?.reset();
        });
        this.disableAutoButton = this.createButton(this.cardRoot, 'DebugDisableAutoButton', '关闭自动', () => {
            getDebugProgressionTools()?.disableAutoProfile();
            this.refreshPanel(true);
        });
    }

    private refreshPanel(forceLayout = false): void {
        const hostTransform = this.node.parent?.getComponent(UITransform) ?? null;
        if (!hostTransform) {
            return;
        }
        const nextWidth = Math.round(hostTransform.contentSize.width);
        const nextHeight = Math.round(hostTransform.contentSize.height);
        if (nextWidth <= 0 || nextHeight <= 0) {
            return;
        }

        const sizeChanged = nextWidth !== this.hostWidth || nextHeight !== this.hostHeight;
        if (sizeChanged || forceLayout) {
            this.hostWidth = nextWidth;
            this.hostHeight = nextHeight;
            this.layoutPanel();
        }
        this.syncCopyAndStates();
        this.syncChrome();
        this.node.setSiblingIndex(this.node.parent?.children.length ? this.node.parent.children.length - 1 : 0);
    }

    private layoutPanel(): void {
        const rootTransform = this.node.getComponent(UITransform) ?? this.node.addComponent(UITransform);
        rootTransform.setContentSize(this.hostWidth, this.hostHeight);
        this.node.setPosition(0, 0, 0);

        const entryRect: RectLike = {
            x: 34,
            y: 20,
            width: 118,
            height: 52,
        };
        this.setRect(this.entryButton?.node ?? null, this.hostWidth, this.hostHeight, entryRect);
        this.placeLabel(
            this.entryButton?.label ?? null,
            entryRect.width,
            entryRect.height,
            { x: 0, y: 8, width: entryRect.width, height: 20 },
            15,
            20,
            1,
        );
        this.placeLabel(this.entryHint, entryRect.width, entryRect.height, { x: 0, y: 29, width: entryRect.width, height: 14 }, 10, 12, 1);

        this.setRect(this.overlayRoot, this.hostWidth, this.hostHeight, {
            x: 0,
            y: 0,
            width: this.hostWidth,
            height: this.hostHeight,
        });

        const cardWidth = Math.max(340, Math.min(720, this.hostWidth - 24));
        const cardHeight = Math.max(460, Math.min(760, this.hostHeight - 24));
        const cardRect: RectLike = {
            x: (this.hostWidth - cardWidth) / 2,
            y: (this.hostHeight - cardHeight) / 2,
            width: cardWidth,
            height: cardHeight,
        };
        this.setRect(this.cardRoot, this.hostWidth, this.hostHeight, cardRect);

        const compactHeight = cardHeight < 620;
        const horizontalMetrics = cardWidth >= 560;
        const inset = 20;
        const headerTitleHeight = 24;
        const closeRect = { x: cardWidth - 88, y: 18, width: 64, height: 28 };
        this.placeLabel(this.titleLabel, cardWidth, cardHeight, { x: inset, y: 18, width: cardWidth - 116, height: headerTitleHeight }, 21, 24, 0);
        this.placeLabel(this.subtitleLabel, cardWidth, cardHeight, { x: inset, y: 46, width: cardWidth - 40, height: 18 }, 11, 16, 0);
        this.setRect(this.closeButton?.node ?? null, cardWidth, cardHeight, closeRect);
        this.placeLabel(this.closeButton?.label ?? null, closeRect.width, closeRect.height, { x: 0, y: 5, width: closeRect.width, height: 18 }, 11, 16, 1);

        const pageGap = 8;
        const pageWidth = (cardWidth - inset * 2 - pageGap * (DEBUG_PAGE_OPTIONS.length - 1)) / DEBUG_PAGE_OPTIONS.length;
        const pageY = 78;
        DEBUG_PAGE_OPTIONS.forEach((option, index) => {
            const rect = {
                x: inset + index * (pageWidth + pageGap),
                y: pageY,
                width: pageWidth,
                height: 32,
            };
            const button = this.pageButtons.get(option.page);
            this.setRect(button?.node ?? null, cardWidth, cardHeight, rect);
            this.placeLabel(button?.label ?? null, rect.width, rect.height, { x: 0, y: 7, width: rect.width, height: 18 }, 12, 18, 1);
        });

        const cardTop = 122;
        const cardGap = 10;
        const contextCardHeight = horizontalMetrics ? 124 : 112;
        const acceptanceCardHeight = horizontalMetrics ? 124 : 164;
        if (horizontalMetrics) {
            const halfWidth = (cardWidth - inset * 2 - cardGap) / 2;
            this.setRect(this.contextCard?.node ?? null, cardWidth, cardHeight, {
                x: inset,
                y: cardTop,
                width: halfWidth,
                height: contextCardHeight,
            });
            this.layoutInfoCard(this.contextCard, halfWidth, contextCardHeight);
            this.setRect(this.acceptanceCard?.node ?? null, cardWidth, cardHeight, {
                x: inset + halfWidth + cardGap,
                y: cardTop,
                width: halfWidth,
                height: acceptanceCardHeight,
            });
            this.layoutAcceptanceCard(this.acceptanceCard, halfWidth, acceptanceCardHeight, compactHeight);
        } else {
            this.setRect(this.contextCard?.node ?? null, cardWidth, cardHeight, {
                x: inset,
                y: cardTop,
                width: cardWidth - inset * 2,
                height: contextCardHeight,
            });
            this.layoutInfoCard(this.contextCard, cardWidth - inset * 2, contextCardHeight);
            this.setRect(this.acceptanceCard?.node ?? null, cardWidth, cardHeight, {
                x: inset,
                y: cardTop + contextCardHeight + cardGap,
                width: cardWidth - inset * 2,
                height: acceptanceCardHeight,
            });
            this.layoutAcceptanceCard(this.acceptanceCard, cardWidth - inset * 2, acceptanceCardHeight, compactHeight);
        }

        const cardsBottom = horizontalMetrics ? cardTop + Math.max(contextCardHeight, acceptanceCardHeight) : cardTop + contextCardHeight + cardGap + acceptanceCardHeight;
        const curveLabelY = cardsBottom + 14;
        this.placeLabel(this.curveLabel, cardWidth, cardHeight, { x: inset, y: curveLabelY, width: cardWidth - 40, height: 18 }, 12, 16, 0);

        const phaseTop = curveLabelY + 22;
        const phaseGapX = 8;
        const phaseGapY = 8;
        const phaseCount = this.phaseBlocks.length;
        const phaseColumns = horizontalMetrics ? phaseCount : Math.min(3, phaseCount);
        const phaseRows = Math.max(1, Math.ceil(phaseCount / phaseColumns));
        const phaseBlockHeight = horizontalMetrics ? (compactHeight ? 86 : 94) : (compactHeight ? 74 : 80);
        const phaseWidth = (cardWidth - inset * 2 - phaseGapX * (phaseColumns - 1)) / phaseColumns;
        this.phaseBlocks.forEach((block, index) => {
            const row = Math.floor(index / phaseColumns);
            const column = index % phaseColumns;
            const rect = {
                x: inset + column * (phaseWidth + phaseGapX),
                y: phaseTop + row * (phaseBlockHeight + phaseGapY),
                width: phaseWidth,
                height: phaseBlockHeight,
            };
            this.setRect(block.node, cardWidth, cardHeight, rect);
            this.layoutPhaseBlock(block, rect.width, rect.height);
        });

        const phaseBottom = phaseTop + phaseRows * phaseBlockHeight + (phaseRows - 1) * phaseGapY;
        const presetLabelY = phaseBottom + 14;
        this.placeLabel(this.presetLabel, cardWidth, cardHeight, { x: inset, y: presetLabelY, width: cardWidth - 40, height: 18 }, 12, 16, 0);

        const profileTop = presetLabelY + 22;
        const footerY = cardHeight - 50;
        const profileIds = Array.from(this.profileCards.keys());
        const profileColumns = cardWidth >= 620 ? 3 : cardWidth >= 470 ? 2 : 1;
        const profileRows = Math.max(1, Math.ceil(profileIds.length / profileColumns));
        const profileGapX = 10;
        const profileGapY = 10;
        const availableProfileHeight = Math.max(120, footerY - profileTop - 12);
        const profileHeight = Math.max(56, Math.min(82, (availableProfileHeight - profileGapY * (profileRows - 1)) / profileRows));
        const profileWidth = (cardWidth - inset * 2 - profileGapX * (profileColumns - 1)) / profileColumns;
        profileIds.forEach((profileId, index) => {
            const card = this.profileCards.get(profileId);
            if (!card) {
                return;
            }
            const row = Math.floor(index / profileColumns);
            const column = index % profileColumns;
            const rect = {
                x: inset + column * (profileWidth + profileGapX),
                y: profileTop + row * (profileHeight + profileGapY),
                width: profileWidth,
                height: profileHeight,
            };
            this.setRect(card.node, cardWidth, cardHeight, rect);
            this.layoutProfileCard(card, rect.width, rect.height);
        });

        const footerWidth = (cardWidth - 48) / 2;
        this.setRect(this.resetButton?.node ?? null, cardWidth, cardHeight, { x: 20, y: footerY, width: footerWidth, height: 34 });
        this.placeLabel(this.resetButton?.label ?? null, footerWidth, 34, { x: 0, y: 7, width: footerWidth, height: 18 }, 11, 16, 1);
        this.setRect(this.disableAutoButton?.node ?? null, cardWidth, cardHeight, { x: 28 + footerWidth, y: footerY, width: footerWidth, height: 34 });
        this.placeLabel(this.disableAutoButton?.label ?? null, footerWidth, 34, { x: 0, y: 7, width: footerWidth, height: 18 }, 11, 16, 1);
    }

    private layoutInfoCard(card: InfoCardNodes | null, width: number, height: number): void {
        if (!card) {
            return;
        }
        const chipWidth = 62;
        this.setRect(card.chip.node, width, height, { x: width - chipWidth - 12, y: 12, width: chipWidth, height: 22 });
        this.placeLabel(card.chip.label, chipWidth, 22, { x: 0, y: 4, width: chipWidth, height: 14 }, 10, 12, 1);
        this.placeLabel(card.eyebrow, width, height, { x: 14, y: 12, width: width - chipWidth - 34, height: 14 }, 10, 12, 0);
        this.placeLabel(card.title, width, height, { x: 14, y: 30, width: width - 28, height: 20 }, 16, 18, 0);
        this.placeLabel(card.body, width, height, { x: 14, y: 54, width: width - 28, height: height - 68 }, 11, 15, 0);
    }

    private layoutAcceptanceCard(card: AcceptanceCardNodes | null, width: number, height: number, compactHeight: boolean): void {
        if (!card) {
            return;
        }
        const chipWidth = 54;
        this.setRect(card.chip.node, width, height, { x: width - chipWidth - 12, y: 12, width: chipWidth, height: 22 });
        this.placeLabel(card.chip.label, chipWidth, 22, { x: 0, y: 4, width: chipWidth, height: 14 }, 10, 12, 1);
        this.placeLabel(card.title, width, height, { x: 14, y: 12, width: width - chipWidth - 34, height: 18 }, 15, 18, 0);
        this.placeLabel(card.subtitle, width, height, { x: 14, y: 34, width: width - 28, height: 34 }, 10, 14, 0);
        const rowTop = 72;
        const rowGap = compactHeight ? 6 : 8;
        const rowHeight = compactHeight ? 22 : 24;
        card.rows.forEach((row, index) => {
            const rect = {
                x: 14,
                y: rowTop + index * (rowHeight + rowGap),
                width: width - 28,
                height: rowHeight,
            };
            this.setRect(row.node, width, height, rect);
            this.layoutMetricRow(row, rect.width, rect.height);
        });
    }

    private layoutMetricRow(row: MetricRowNodes, width: number, height: number): void {
        this.placeLabel(row.label, width, height, { x: 0, y: 0, width: 58, height: 14 }, 10, 12, 0);
        this.placeLabel(row.value, width, height, { x: width - 54, y: 0, width: 54, height: 14 }, 10, 12, 2);
        this.setRect(row.track, width, height, { x: 62, y: 2, width: Math.max(60, width - 126), height: METRIC_TRACK_HEIGHT });
        this.setRect(row.band, this.getNodeWidth(row.track), this.getNodeHeight(row.track), {
            x: 0,
            y: 0,
            width: Math.max(0, this.getNodeWidth(row.track)),
            height: METRIC_TRACK_HEIGHT,
        });
        this.setRect(row.fill, this.getNodeWidth(row.track), this.getNodeHeight(row.track), {
            x: 0,
            y: 0,
            width: 0,
            height: METRIC_TRACK_HEIGHT,
        });
        this.placeLabel(row.target, width, height, { x: 62, y: 12, width: width - 62, height: 12 }, 9.5, 11, 0);
    }

    private layoutPhaseBlock(block: PhaseBlockNodes, width: number, height: number): void {
        const chipWidth = Math.min(50, width * 0.34);
        this.setRect(block.chip.node, width, height, { x: width - chipWidth - 10, y: 10, width: chipWidth, height: 20 });
        this.placeLabel(block.chip.label, chipWidth, 20, { x: 0, y: 4, width: chipWidth, height: 12 }, 9.5, 11, 1);
        this.placeLabel(block.title, width, height, { x: 12, y: 10, width: width - chipWidth - 26, height: 18 }, 13, 16, 0);
        this.placeLabel(block.subtitle, width, height, { x: 12, y: 30, width: width - 24, height: 15 }, 10.5, 13, 0);
        this.placeLabel(block.detail, width, height, { x: 12, y: 47, width: width - 24, height: 15 }, 10, 12, 0);
        this.placeLabel(block.coverage, width, height, { x: 12, y: height - 23, width: width - 24, height: 12 }, 9.5, 11, 0);
    }

    private layoutProfileCard(card: ProfileCardNodes, width: number, height: number): void {
        const bottomY = Math.max(30, height - 30);
        this.placeLabel(card.title, width, height, { x: 12, y: 9, width: width - 24, height: 18 }, width >= 220 ? 14.5 : 13.5, 17, 0);
        this.placeLabel(card.body, width, height, { x: 12, y: 29, width: width - 24, height: Math.max(12, bottomY - 31) }, 10, 13, 0);
        this.placeLabel(card.target, width, height, { x: 12, y: bottomY + 6, width: Math.max(48, width - 154), height: 14 }, 9.5, 12, 0);
        this.setRect(card.applyButton.node, width, height, { x: Math.max(52, width - 124), y: bottomY, width: 50, height: 24 });
        this.placeLabel(card.applyButton.label, 50, 24, { x: 0, y: 4, width: 50, height: 16 }, 10.5, 14, 1);
        this.setRect(card.autoButton.node, width, height, { x: Math.max(108, width - 68), y: bottomY, width: 56, height: 24 });
        this.placeLabel(card.autoButton.label, 56, 24, { x: 0, y: 4, width: 56, height: 16 }, 10.5, 14, 1);
    }

    private syncCopyAndStates(): void {
        const tools = getDebugProgressionTools();
        const autoProfile = tools?.getAutoProfile() ?? null;
        const model = buildDashboardModel();
        this.dashboardModel = model;

        if (this.titleLabel) {
            this.titleLabel.string = '预览调试板';
        }
        if (this.subtitleLabel) {
            this.subtitleLabel.string = model.subtitle;
        }
        if (this.curveLabel) {
            this.curveLabel.string = '章节曲线';
        }
        if (this.presetLabel) {
            this.presetLabel.string = '快捷预设';
        }
        if (this.entryHint) {
            this.entryHint.string = model.entryHint;
        }
        if (this.contextCard) {
            this.contextCard.chip.label.string = model.contextChip;
            this.contextCard.title.string = model.contextTitle;
            this.contextCard.body.string = model.contextBody;
        }
        if (this.acceptanceCard) {
            this.acceptanceCard.title.string = model.acceptanceTitle;
            this.acceptanceCard.subtitle.string = model.acceptanceSubtitle;
            this.acceptanceCard.chip.label.string = model.acceptanceChip;
            this.acceptanceCard.rows.forEach((row, index) => {
                const view = model.metrics[index];
                row.label.string = view?.label ?? '--';
                row.value.string = view?.value ?? '--';
                row.target.string = view?.target ? `目标 ${view.target}` : '目标 --';
                this.syncMetricRowGraphics(row, view);
            });
        }

        this.phaseBlocks.forEach((block, index) => {
            const view = model.phaseViews[index];
            block.node.active = !!view;
            if (!view) {
                return;
            }
            block.title.string = view.title;
            block.subtitle.string = view.subtitle;
            block.detail.string = view.detail;
            block.coverage.string = view.coverage;
            block.chip.label.string = view.chip;
        });

        this.profileCards.forEach((card, profileId) => {
            card.title.string = this.getProfileLabel(profileId);
            card.body.string = this.getCompactProfileDescription(profileId);
            card.target.string = `进入 ${getPageLabel(this.selectedPage)}`;
        });

        if (this.entryButton?.label) {
            this.entryButton.label.string = '调试板';
        }
        if (autoProfile && this.entryHint) {
            this.entryHint.string = '自动已开';
        }
    }

    private syncMetricRowGraphics(row: MetricRowNodes, view: MetricRowView | undefined): void {
        const trackWidth = this.getNodeWidth(row.track);
        const trackHeight = this.getNodeHeight(row.track);
        const bandWidth = Math.max(0, trackWidth * Math.max(0, (view?.targetEnd ?? 0) - (view?.targetStart ?? 0)));
        this.setRect(row.band, trackWidth, trackHeight, {
            x: trackWidth * (view?.targetStart ?? 0),
            y: 0,
            width: bandWidth,
            height: trackHeight,
        });
        const fillWidth = view ? Math.max(view.actualProgress > 0 ? 8 : 0, trackWidth * view.actualProgress) : 0;
        this.setRect(row.fill, trackWidth, trackHeight, {
            x: 0,
            y: 0,
            width: Math.min(trackWidth, fillWidth),
            height: trackHeight,
        });
    }

    private syncChrome(): void {
        const model = this.dashboardModel;
        this.fillRoundedRect(
            this.overlayRoot,
            this.hostWidth,
            this.hostHeight,
            0,
            color(42, 28, 20, this.isOpen ? 146 : 0),
            color(0, 0, 0, 0),
        );
        this.fillRoundedRect(
            this.cardRoot,
            this.getNodeWidth(this.cardRoot),
            this.getNodeHeight(this.cardRoot),
            28,
            color(255, 251, 246, 248),
            color(228, 212, 194, 255),
        );

        const autoProfile = getDebugProgressionTools()?.getAutoProfile() ?? null;
        this.fillRoundedRect(
            this.entryButton?.node ?? null,
            this.getNodeWidth(this.entryButton?.node ?? null),
            this.getNodeHeight(this.entryButton?.node ?? null),
            16,
            autoProfile ? color(255, 242, 219, 255) : color(255, 250, 246, 250),
            autoProfile ? color(230, 186, 96, 255) : color(224, 213, 201, 255),
        );
        this.fillRoundedRect(
            this.closeButton?.node ?? null,
            this.getNodeWidth(this.closeButton?.node ?? null),
            this.getNodeHeight(this.closeButton?.node ?? null),
            14,
            color(246, 239, 232, 255),
            color(223, 209, 194, 255),
        );

        DEBUG_PAGE_OPTIONS.forEach((option) => {
            const button = this.pageButtons.get(option.page);
            const selected = this.selectedPage === option.page;
            this.fillRoundedRect(
                button?.node ?? null,
                this.getNodeWidth(button?.node ?? null),
                this.getNodeHeight(button?.node ?? null),
                16,
                selected ? color(255, 233, 189, 255) : color(246, 240, 234, 255),
                selected ? color(231, 182, 86, 255) : color(222, 209, 196, 255),
            );
        });

        if (this.contextCard) {
            this.fillRoundedRect(
                this.contextCard.node,
                this.getNodeWidth(this.contextCard.node),
                this.getNodeHeight(this.contextCard.node),
                22,
                color(250, 247, 241, 255),
                color(226, 213, 197, 255),
            );
            this.fillRoundedRect(
                this.contextCard.chip.node,
                this.getNodeWidth(this.contextCard.chip.node),
                this.getNodeHeight(this.contextCard.chip.node),
                11,
                color(240, 232, 219, 255),
                color(224, 209, 191, 255),
            );
        }

        if (this.acceptanceCard && model) {
            const palette = getTonePalette(model.acceptanceTone);
            this.fillRoundedRect(
                this.acceptanceCard.node,
                this.getNodeWidth(this.acceptanceCard.node),
                this.getNodeHeight(this.acceptanceCard.node),
                22,
                palette.fill,
                palette.stroke,
            );
            this.fillRoundedRect(
                this.acceptanceCard.chip.node,
                this.getNodeWidth(this.acceptanceCard.chip.node),
                this.getNodeHeight(this.acceptanceCard.chip.node),
                11,
                palette.chipFill,
                withAlpha(palette.stroke, 220),
            );
            this.acceptanceCard.rows.forEach((row, index) => {
                const rowView = model.metrics[index];
                const rowPalette = getTonePalette(rowView?.tone ?? 'insufficient');
                this.fillRoundedRect(row.track, this.getNodeWidth(row.track), this.getNodeHeight(row.track), 7, color(242, 236, 230, 255), color(0, 0, 0, 0));
                this.fillRoundedRect(row.band, this.getNodeWidth(row.band), this.getNodeHeight(row.band), 7, color(255, 232, 193, 190), color(0, 0, 0, 0));
                this.fillRoundedRect(row.fill, this.getNodeWidth(row.fill), this.getNodeHeight(row.fill), 7, rowPalette.bar, color(0, 0, 0, 0));
            });
        }

        this.phaseBlocks.forEach((block, index) => {
            const view = model?.phaseViews[index];
            if (!view) {
                return;
            }
            const palette = getTonePalette(view.tone);
            const fill = view.isCurrent ? color(255, 244, 214, 255) : view.isExtension ? withAlpha(palette.fill, 230) : palette.fill;
            const stroke = view.isCurrent ? color(229, 188, 95, 255) : view.isExtension ? color(214, 202, 189, 255) : palette.stroke;
            this.fillRoundedRect(
                block.node,
                this.getNodeWidth(block.node),
                this.getNodeHeight(block.node),
                18,
                fill,
                stroke,
                view.isCurrent ? 3 : 2,
            );
            this.fillRoundedRect(
                block.chip.node,
                this.getNodeWidth(block.chip.node),
                this.getNodeHeight(block.chip.node),
                10,
                view.isCurrent ? color(255, 232, 179, 255) : palette.chipFill,
                view.isCurrent ? color(224, 174, 78, 255) : withAlpha(palette.stroke, 220),
            );
        });

        this.profileCards.forEach((card, profileId) => {
            const auto = autoProfile?.profileId === profileId && autoProfile?.pageOverride === this.selectedPage;
            const isCodexProfile = profileId.startsWith('codex-');
            this.fillRoundedRect(
                card.node,
                this.getNodeWidth(card.node),
                this.getNodeHeight(card.node),
                18,
                isCodexProfile ? color(255, 246, 232, 255) : color(246, 249, 241, 255),
                isCodexProfile ? color(235, 204, 158, 255) : color(196, 215, 180, 255),
            );
            this.fillRoundedRect(
                card.applyButton.node,
                this.getNodeWidth(card.applyButton.node),
                this.getNodeHeight(card.applyButton.node),
                12,
                color(255, 220, 150, 255),
                color(228, 182, 79, 255),
            );
            this.fillRoundedRect(
                card.autoButton.node,
                this.getNodeWidth(card.autoButton.node),
                this.getNodeHeight(card.autoButton.node),
                12,
                auto ? color(203, 232, 184, 255) : color(236, 246, 228, 255),
                auto ? color(120, 170, 98, 255) : color(187, 211, 172, 255),
            );
        });

        this.fillRoundedRect(
            this.resetButton?.node ?? null,
            this.getNodeWidth(this.resetButton?.node ?? null),
            this.getNodeHeight(this.resetButton?.node ?? null),
            16,
            color(247, 239, 233, 255),
            color(225, 209, 194, 255),
        );
        this.fillRoundedRect(
            this.disableAutoButton?.node ?? null,
            this.getNodeWidth(this.disableAutoButton?.node ?? null),
            this.getNodeHeight(this.disableAutoButton?.node ?? null),
            16,
            color(241, 245, 237, 255),
            color(197, 209, 188, 255),
        );
    }

    private applyProfile(profileId: DebugProfileId, persist: boolean): void {
        const tools = getDebugProgressionTools();
        if (!tools) {
            return;
        }
        if (persist) {
            tools.enableAutoProfile(profileId, this.selectedPage);
        }
        this.closePanel();
        tools.applyProfile(profileId, this.selectedPage);
    }

    private syncPreferredPage(): void {
        const autoProfile = getDebugProgressionTools()?.getAutoProfile() ?? null;
        this.selectedPage = autoProfile?.pageOverride ?? 'codex';
        if (!DEBUG_PAGE_OPTIONS.some((entry) => entry.page === this.selectedPage)) {
            this.selectedPage = 'codex';
        }
    }

    private toggleOpen(): void {
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            this.syncPreferredPage();
        }
        if (this.overlayRoot) {
            this.overlayRoot.active = this.isOpen;
        }
        this.refreshPanel(true);
    }

    private closePanel(): void {
        this.isOpen = false;
        if (this.overlayRoot) {
            this.overlayRoot.active = false;
        }
        this.refreshPanel(true);
    }

    private createPanelNode(parent: Node, name: string): Node {
        const node = new Node(name);
        node.layer = parent.layer;
        node.addComponent(UITransform);
        node.addComponent(Graphics);
        parent.addChild(node);
        return node;
    }

    private createLabel(parent: Node, name: string, fontSize: number, tint: Color, align: number): Label {
        const node = new Node(name);
        node.layer = parent.layer;
        node.addComponent(UITransform);
        const label = node.addComponent(Label);
        label.fontSize = fontSize;
        label.lineHeight = Math.round(fontSize * 1.3);
        label.color = tint;
        applyLabelAlignment(label, align);
        parent.addChild(node);
        return label;
    }

    private createChip(parent: Node, name: string): ChipNodes {
        const node = this.createPanelNode(parent, name);
        const label = this.createLabel(node, `${name}Label`, 10, color(94, 83, 74), 1);
        return { node, label };
    }

    private createInfoCard(parent: Node, name: string, eyebrow: string): InfoCardNodes {
        const node = this.createPanelNode(parent, name);
        const eyebrowLabel = this.createLabel(node, `${name}Eyebrow`, 10, color(128, 118, 108), 0);
        eyebrowLabel.string = eyebrow;
        return {
            node,
            eyebrow: eyebrowLabel,
            title: this.createLabel(node, `${name}Title`, 16, color(74, 64, 58), 0),
            body: this.createLabel(node, `${name}Body`, 11, color(112, 102, 93), 0),
            chip: this.createChip(node, `${name}Chip`),
        };
    }

    private createMetricRow(parent: Node, name: string): MetricRowNodes {
        const node = new Node(name);
        node.layer = parent.layer;
        node.addComponent(UITransform);
        parent.addChild(node);
        const track = this.createPanelNode(node, `${name}Track`);
        const band = this.createPanelNode(track, `${name}Band`);
        const fill = this.createPanelNode(track, `${name}Fill`);
        return {
            node,
            label: this.createLabel(node, `${name}Label`, 10, color(108, 98, 90), 0),
            value: this.createLabel(node, `${name}Value`, 10, color(86, 76, 68), 2),
            target: this.createLabel(node, `${name}Target`, 9.5, color(134, 124, 115), 0),
            track,
            band,
            fill,
        };
    }

    private createAcceptanceCard(parent: Node, name: string): AcceptanceCardNodes {
        const node = this.createPanelNode(parent, name);
        return {
            node,
            title: this.createLabel(node, `${name}Title`, 15, color(74, 64, 58), 0),
            subtitle: this.createLabel(node, `${name}Subtitle`, 10, color(117, 108, 99), 0),
            chip: this.createChip(node, `${name}Chip`),
            rows: [0, 1, 2].map((index) => this.createMetricRow(node, `${name}Row-${index + 1}`)),
        };
    }

    private createPhaseBlock(parent: Node, name: string): PhaseBlockNodes {
        const node = this.createPanelNode(parent, name);
        return {
            node,
            title: this.createLabel(node, `${name}Title`, 13, color(74, 64, 58), 0),
            subtitle: this.createLabel(node, `${name}Subtitle`, 10.5, color(114, 104, 95), 0),
            detail: this.createLabel(node, `${name}Detail`, 10, color(114, 104, 95), 0),
            coverage: this.createLabel(node, `${name}Coverage`, 9.5, color(134, 124, 115), 0),
            chip: this.createChip(node, `${name}Chip`),
        };
    }

    private createButton(parent: Node, name: string, text: string, onTap: () => void): PanelButtonNodes {
        const node = this.createPanelNode(parent, name);
        const label = this.createLabel(node, `${name}Label`, 12, color(82, 72, 65), 1);
        label.string = text;
        this.bindTouchBlock(node);
        node.on(
            Node.EventType.TOUCH_END,
            (event: EventTouch) => {
                this.stopEventBubble(event);
                onTap();
            },
            this,
        );
        return { node, label };
    }

    private bindTouchBlock(node: Node | null, includeTouchEnd = false): void {
        if (!node) {
            return;
        }
        const stop = (event: EventTouch) => this.stopEventBubble(event);
        node.on(Node.EventType.TOUCH_START, stop, this);
        node.on(Node.EventType.TOUCH_MOVE, stop, this);
        if (includeTouchEnd) {
            node.on(Node.EventType.TOUCH_END, stop, this);
        }
    }

    private stopEventBubble(event: EventTouch): void {
        const mutableEvent = event as EventTouch & {
            propagationImmediateStopped?: boolean;
            propagationStopped?: boolean;
        };
        mutableEvent.propagationStopped = true;
        mutableEvent.propagationImmediateStopped = true;
    }

    private hitWholeNode(node: Node | null, event: EventTouch): boolean {
        if (!node || !node.active) {
            return false;
        }
        const width = this.getNodeWidth(node);
        const height = this.getNodeHeight(node);
        if (width <= 0 || height <= 0) {
            return false;
        }
        return isTouchInsideNodeRect(null, node, event, {
            x: 0,
            y: 0,
            width,
            height,
        });
    }

    private getProfileLabel(profileId: DebugProfileId): string {
        return getDebugProgressionTools()?.listProfiles().find((entry) => entry.id === profileId)?.label ?? profileId;
    }

    private getCompactProfileDescription(profileId: DebugProfileId): string {
        const description = getDebugProgressionTools()?.listProfiles().find((entry) => entry.id === profileId)?.description ?? '';
        const maxLength = this.getNodeWidth(this.cardRoot) >= 620 ? 24 : this.getNodeWidth(this.cardRoot) >= 470 ? 18 : 16;
        return description.length > maxLength ? `${description.slice(0, maxLength)}...` : description;
    }

    private setRect(node: Node | null, parentWidth: number, parentHeight: number, rect: RectLike): void {
        if (!node) {
            return;
        }
        const transform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
        transform.setContentSize(rect.width, rect.height);
        node.setPosition(rect.x + rect.width / 2 - parentWidth / 2, parentHeight / 2 - rect.y - rect.height / 2, 0);
    }

    private placeLabel(
        label: Label | null,
        parentWidth: number,
        parentHeight: number,
        rect: RectLike,
        fontSize: number,
        lineHeight: number,
        align: number,
    ): void {
        if (!label) {
            return;
        }
        label.fontSize = fontSize;
        label.lineHeight = lineHeight;
        applyLabelAlignment(label, align);
        const transform = label.node.getComponent(UITransform) ?? label.node.addComponent(UITransform);
        transform.setContentSize(rect.width, rect.height);
        label.node.setPosition(rect.x + rect.width / 2 - parentWidth / 2, parentHeight / 2 - rect.y - rect.height / 2, 0);
    }

    private fillRoundedRect(
        node: Node | null,
        width: number,
        height: number,
        radius: number,
        fill: Color,
        stroke: Color,
        strokeWidth = 2,
    ): void {
        if (!node || width <= 0 || height <= 0) {
            return;
        }
        const graphics = node.getComponent(Graphics) ?? node.addComponent(Graphics);
        graphics.clear();
        if (fill.a > 0) {
            graphics.fillColor = fill;
        }
        if (stroke.a > 0) {
            graphics.strokeColor = stroke;
            graphics.lineWidth = strokeWidth;
        }
        graphics.roundRect(-width / 2, -height / 2, width, height, radius);
        if (fill.a > 0) {
            graphics.fill();
        }
        if (stroke.a > 0) {
            graphics.stroke();
        }
    }

    private getNodeWidth(node: Node | null): number {
        return node?.getComponent(UITransform)?.contentSize.width ?? 0;
    }

    private getNodeHeight(node: Node | null): number {
        return node?.getComponent(UITransform)?.contentSize.height ?? 0;
    }
}
