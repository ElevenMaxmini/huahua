export interface TutorialRuntimeLayout {
    scale: number;
    headerTop: number;
    headerHeight: number;
    boardTop: number;
    boardWidth: number;
    boardHeight: number;
    boardCardWidth: number;
    boardCardHeight: number;
    skip: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    bubble: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    primaryButton: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

export interface RectLayout {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface BoardRectLayout extends RectLayout {
    gap: number;
    cellSize: number;
}

export interface FormalRuntimeLayout {
    scale: number;
    canvasWidth: number;
    canvasHeight: number;
    header: RectLayout;
    chapter: RectLayout;
    homeNav: RectLayout;
    ruleStrip: RectLayout;
    remain: RectLayout;
    boardCard: RectLayout;
    board: BoardRectLayout;
    bottle: RectLayout;
    tools: RectLayout;
}

export function buildTutorialRuntimeLayout(
    canvasWidth: number,
    canvasHeight: number,
    rows: number,
    cols: number,
): TutorialRuntimeLayout {
    const scale = canvasWidth / 390;
    const boardGap = cols <= 4 ? 9 : 7;
    const boardPad = 12;
    const contentWidth = 390 - 24 * 2;
    const maxBoardCardHeight = Math.max(292, Math.min(376, Math.floor(844 * 0.38)));
    const availableWidth = contentWidth - boardPad * 2;
    const availableHeight = maxBoardCardHeight - boardPad * 2;
    const cellSize = Math.floor(
        Math.min(
            (availableWidth - boardGap * Math.max(cols - 1, 0)) / cols,
            (availableHeight - boardGap * Math.max(rows - 1, 0)) / rows,
        ),
    );
    const boardWidth = cellSize * cols + boardGap * Math.max(cols - 1, 0);
    const boardHeight = cellSize * rows + boardGap * Math.max(rows - 1, 0);
    const boardCardWidth = boardWidth + boardPad * 2;
    const boardCardHeight = boardHeight + boardPad * 2;
    const headerHeight = 96;
    const footerSpace = 132;
    const verticalBlockHeight = (headerHeight + 48 + boardCardHeight + footerSpace) * scale;
    const headerTop = Math.max(104 * scale, Math.floor((canvasHeight - verticalBlockHeight) / 2));
    const boardTop = headerTop + (headerHeight + 48) * scale;
    const bubbleWidth = 292 * scale;
    const bubbleHeight = 38 * scale;
    const primaryButtonWidth = 126 * scale;
    const primaryButtonHeight = 40 * scale;
    const primaryButtonY = Math.min(
        canvasHeight - 70 * scale,
        Math.max(
            boardTop + boardHeight * scale + 68 * scale,
            Math.max(headerTop + 54 * scale, boardTop - bubbleHeight - 34 * scale) + bubbleHeight + 16 * scale,
        ),
    ) - 10 * scale;

    return {
        scale,
        headerTop,
        headerHeight: headerHeight * scale,
        boardTop,
        boardWidth: boardWidth * scale,
        boardHeight: boardHeight * scale,
        boardCardWidth: boardCardWidth * scale,
        boardCardHeight: boardCardHeight * scale,
        skip: {
            x: (24 + 4) * scale,
            y: headerTop + 14 * scale,
            width: 88 * scale,
            height: 28 * scale,
        },
        bubble: {
            x: Math.max(20 * scale, Math.min(canvasWidth - bubbleWidth - 20 * scale, (canvasWidth - bubbleWidth) / 2)),
            y: Math.max(headerTop + 54 * scale, boardTop - bubbleHeight - 34 * scale),
            width: bubbleWidth,
            height: bubbleHeight,
        },
        primaryButton: {
            x: (canvasWidth - primaryButtonWidth) / 2,
            y: primaryButtonY,
            width: primaryButtonWidth,
            height: primaryButtonHeight,
        },
    };
}

export function buildFormalRuntimeLayout(
    canvasWidth: number,
    canvasHeight: number,
    rows: number,
    cols: number,
): FormalRuntimeLayout {
    const baseWidth = 390;
    const baseHeight = 844;
    const scale = Math.min(canvasWidth / baseWidth, canvasHeight / baseHeight);
    const viewportWidth = baseWidth * scale;
    const viewportHeight = baseHeight * scale;
    const viewportLeft = (canvasWidth - viewportWidth) / 2;
    const viewportTop = (canvasHeight - viewportHeight) / 2;
    const safeTopOffset = getPrototypeSafeTopOffset(canvasWidth, canvasHeight, scale);
    const unit = (value: number): number => value * scale;
    const rect = (x: number, y: number, width: number, height: number): RectLayout => ({
        x: viewportLeft + unit(x),
        y: viewportTop + unit(y),
        width: unit(width),
        height: unit(height),
    });

    const side = 18;
    const contentTop = 18 + safeTopOffset / Math.max(0.0001, scale);
    const contentBottom = baseHeight - 12;
    const contentWidth = baseWidth - side * 2;
    let y = contentTop;
    const header = { x: side, y, width: contentWidth, height: 42 };
    y += header.height + 8;
    const chapter = { x: side, y, width: contentWidth, height: 44 };
    const homeNav = { x: side + contentWidth - 50, y: y + 2, width: 42, height: 42 };
    y += chapter.height + 10;
    const ruleStrip = { x: side, y, width: contentWidth, height: 74 };
    y += ruleStrip.height + 8;
    const remain = { x: side, y, width: contentWidth, height: 24 };
    y += remain.height + 10;

    const bottle = { x: side, y: 0, width: contentWidth, height: 70 };
    const toolsHeight = 118;
    const boardCardY = y;
    const boardCardBottom = contentBottom - toolsHeight - bottle.height - 28;
    const boardCardHeight = Math.max(250, boardCardBottom - boardCardY);
    const boardCard = { x: side, y: boardCardY, width: contentWidth, height: boardCardHeight };
    bottle.y = boardCard.y + boardCard.height + 4;
    const tools = { x: side, y: bottle.y + bottle.height + 12, width: contentWidth, height: toolsHeight };

    const boardGap = cols <= 4 ? 9 : 7;
    const boardPad = 8;
    const availableWidth = boardCard.width - boardPad * 2;
    const availableHeight = boardCard.height - boardPad * 2;
    const cellSize = Math.floor(
        Math.min(
            (availableWidth - boardGap * Math.max(cols - 1, 0)) / cols,
            (availableHeight - boardGap * Math.max(rows - 1, 0)) / rows,
        ),
    );
    const boardWidth = cellSize * cols + boardGap * Math.max(cols - 1, 0);
    const boardHeight = cellSize * rows + boardGap * Math.max(rows - 1, 0);
    const boardX = boardCard.x + boardPad + (availableWidth - boardWidth) / 2;
    const boardY = boardCard.y + boardPad + (availableHeight - boardHeight) / 2;
    const board = rect(boardX, boardY, boardWidth, boardHeight) as BoardRectLayout;
    board.gap = unit(boardGap);
    board.cellSize = unit(cellSize);

    return {
        scale,
        canvasWidth,
        canvasHeight,
        header: rect(header.x, header.y, header.width, header.height),
        chapter: rect(chapter.x, chapter.y, chapter.width, chapter.height),
        homeNav: rect(homeNav.x, homeNav.y, homeNav.width, homeNav.height),
        ruleStrip: rect(ruleStrip.x, ruleStrip.y, ruleStrip.width, ruleStrip.height),
        remain: rect(remain.x, remain.y, remain.width, remain.height),
        boardCard: rect(boardCard.x, boardCard.y, boardCard.width, boardCard.height),
        board,
        bottle: rect(bottle.x, bottle.y, bottle.width, bottle.height),
        tools: rect(tools.x, tools.y, tools.width, tools.height),
    };
}

function getPrototypeSafeTopOffset(canvasWidth: number, canvasHeight: number, prototypeScale: number): number {
    const aspectRatio = canvasHeight / Math.max(1, canvasWidth);
    if (aspectRatio >= 2.08) {
        return 52 * prototypeScale;
    }
    if (aspectRatio >= 1.95) {
        return 30 * prototypeScale;
    }
    return 0;
}
