import { EventTouch, Node, UITransform, Vec3 } from 'cc';

export interface TopLeftPoint {
    x: number;
    y: number;
}

export interface RectLike {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface CanvasElementLike {
    getBoundingClientRect?: () => { left: number; top: number; width: number; height: number };
}

interface DocumentLike {
    querySelector?: (selector: string) => CanvasElementLike | null;
}

function normalizePoint(value: TopLeftPoint): TopLeftPoint {
    return {
        x: Math.round(value.x * 100) / 100,
        y: Math.round(value.y * 100) / 100,
    };
}

function isPointWithinCanvasBounds(point: TopLeftPoint, width: number, height: number, bleed = 2): boolean {
    return point.x >= -bleed && point.x <= width + bleed && point.y >= -bleed && point.y <= height + bleed;
}

function pushUniquePoint(points: TopLeftPoint[], value: TopLeftPoint): void {
    if (!Number.isFinite(value.x) || !Number.isFinite(value.y)) {
        return;
    }

    const next = normalizePoint(value);
    if (points.some((entry) => Math.abs(entry.x - next.x) < 0.5 && Math.abs(entry.y - next.y) < 0.5)) {
        return;
    }

    points.push(next);
}

export function isTopLeftPointInRect(point: TopLeftPoint, rect: RectLike): boolean {
    return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

export function getCanvasLocalTouchPoint(canvasTransform: UITransform | null, event: EventTouch): Vec3 | null {
    if (!canvasTransform) {
        return null;
    }

    const location = event.getUILocation();
    return canvasTransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
}

export function getCanvasTopLeftTouchPoints(canvasTransform: UITransform | null, event: EventTouch): TopLeftPoint[] {
    if (!canvasTransform) {
        return [];
    }

    const points: TopLeftPoint[] = [];
    const canvasSize = canvasTransform.contentSize;
    const location = event.getUILocation();

    // A touch must resolve to one coordinate system only. Returning multiple
    // interpretations lets one tap hit unrelated UI rects on WeChat builds.
    const rawUiPoint = {
        x: location.x,
        y: canvasSize.height - location.y,
    };
    if (isPointWithinCanvasBounds(rawUiPoint, canvasSize.width, canvasSize.height)) {
        pushUniquePoint(points, rawUiPoint);
        return points;
    }

    const rawTopLeftPoint = {
        x: location.x,
        y: location.y,
    };
    if (isPointWithinCanvasBounds(rawTopLeftPoint, canvasSize.width, canvasSize.height)) {
        pushUniquePoint(points, rawTopLeftPoint);
        return points;
    }

    const documentRef = (globalThis as { document?: DocumentLike }).document;
    const canvasElement =
        documentRef && typeof documentRef.querySelector === 'function' ? documentRef.querySelector('canvas') : null;
    const rect = canvasElement?.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
        const relativeX = ((location.x - rect.left) / rect.width) * canvasSize.width;
        const relativeY = ((location.y - rect.top) / rect.height) * canvasSize.height;
        const domRelativePoint = { x: relativeX, y: relativeY };
        if (isPointWithinCanvasBounds(domRelativePoint, canvasSize.width, canvasSize.height)) {
            pushUniquePoint(points, domRelativePoint);
        }
    }

    const canvasLocal = canvasTransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
    const canvasLocalTopLeft = {
        x: canvasLocal.x + canvasSize.width / 2,
        y: canvasSize.height / 2 - canvasLocal.y,
    };
    if (isPointWithinCanvasBounds(canvasLocalTopLeft, canvasSize.width, canvasSize.height)) {
        pushUniquePoint(points, canvasLocalTopLeft);
    }

    return points;
}

export function getCanvasTopLeftTouchPointCandidates(canvasTransform: UITransform | null, event: EventTouch): TopLeftPoint[] {
    if (!canvasTransform) {
        return [];
    }

    const points: TopLeftPoint[] = [];
    const canvasSize = canvasTransform.contentSize;
    const location = event.getUILocation();

    const rawUiPoint = {
        x: location.x,
        y: canvasSize.height - location.y,
    };
    if (isPointWithinCanvasBounds(rawUiPoint, canvasSize.width, canvasSize.height)) {
        pushUniquePoint(points, rawUiPoint);
    }

    const rawTopLeftPoint = {
        x: location.x,
        y: location.y,
    };
    if (isPointWithinCanvasBounds(rawTopLeftPoint, canvasSize.width, canvasSize.height)) {
        pushUniquePoint(points, rawTopLeftPoint);
    }

    const documentRef = (globalThis as { document?: DocumentLike }).document;
    const canvasElement =
        documentRef && typeof documentRef.querySelector === 'function' ? documentRef.querySelector('canvas') : null;
    const rect = canvasElement?.getBoundingClientRect?.();
    if (rect && rect.width > 0 && rect.height > 0) {
        const relativeX = ((location.x - rect.left) / rect.width) * canvasSize.width;
        const relativeY = ((location.y - rect.top) / rect.height) * canvasSize.height;
        const domRelativePoint = { x: relativeX, y: relativeY };
        if (isPointWithinCanvasBounds(domRelativePoint, canvasSize.width, canvasSize.height)) {
            pushUniquePoint(points, domRelativePoint);
        }
    }

    const canvasLocal = canvasTransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
    const canvasLocalTopLeft = {
        x: canvasLocal.x + canvasSize.width / 2,
        y: canvasSize.height / 2 - canvasLocal.y,
    };
    if (isPointWithinCanvasBounds(canvasLocalTopLeft, canvasSize.width, canvasSize.height)) {
        pushUniquePoint(points, canvasLocalTopLeft);
    }

    return points;
}

export function getNodeTopLeftTouchPoints(
    canvasTransform: UITransform | null,
    node: Node | null,
    event: EventTouch,
): TopLeftPoint[] {
    if (!node) {
        return [];
    }

    const nodeTransform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
    const size = nodeTransform.contentSize;
    const location = event.getUILocation();
    const local = nodeTransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
    return [
        {
            x: local.x + size.width / 2,
            y: size.height / 2 - local.y,
        },
    ];
}

export function getNodeTopLeftTouchPointCandidates(
    canvasTransform: UITransform | null,
    node: Node | null,
    event: EventTouch,
): TopLeftPoint[] {
    if (!node) {
        return [];
    }

    const points: TopLeftPoint[] = [];
    const nodeTransform = node.getComponent(UITransform) ?? node.addComponent(UITransform);
    const size = nodeTransform.contentSize;
    const rawLocation = event.getUILocation();
    const canvasTransformSize = canvasTransform?.contentSize ?? null;
    const locations = canvasTransformSize
        ? [
              rawLocation,
              { x: rawLocation.x, y: canvasTransformSize.height - rawLocation.y },
          ]
        : [rawLocation];

    locations.forEach((location) => {
        const local = nodeTransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
        pushUniquePoint(points, {
            x: local.x + size.width / 2,
            y: size.height / 2 - local.y,
        });
    });

    const canvasPoints = canvasTransform ? getCanvasTopLeftTouchPointCandidates(canvasTransform, event) : [];
    canvasPoints.forEach((point) => {
        const canvasLocal = canvasTransform!.convertToNodeSpaceAR(new Vec3(point.x, canvasTransform!.contentSize.height - point.y, 0));
        const canvasWorld = canvasTransform!.convertToWorldSpaceAR(canvasLocal);
        const local = nodeTransform.convertToNodeSpaceAR(canvasWorld);
        pushUniquePoint(points, {
            x: local.x + size.width / 2,
            y: size.height / 2 - local.y,
        });
    });

    return points;
}

export function isTouchInsideCanvasRect(canvasTransform: UITransform | null, event: EventTouch, rect: RectLike): boolean {
    return getCanvasTopLeftTouchPoints(canvasTransform, event).some((point) => isTopLeftPointInRect(point, rect));
}

export function isTouchInsideCanvasRectAnyCandidate(canvasTransform: UITransform | null, event: EventTouch, rect: RectLike): boolean {
    return getCanvasTopLeftTouchPointCandidates(canvasTransform, event).some((point) => isTopLeftPointInRect(point, rect));
}

export function isTouchInsideNodeRect(
    canvasTransform: UITransform | null,
    node: Node | null,
    event: EventTouch,
    rect: RectLike,
): boolean {
    return getNodeTopLeftTouchPoints(canvasTransform, node, event).some((point) => isTopLeftPointInRect(point, rect));
}

export function isTouchInsideNodeRectAnyCandidate(
    canvasTransform: UITransform | null,
    node: Node | null,
    event: EventTouch,
    rect: RectLike,
): boolean {
    return getNodeTopLeftTouchPointCandidates(canvasTransform, node, event).some((point) => isTopLeftPointInRect(point, rect));
}

export function findHitInCanvasRects<T>(
    canvasTransform: UITransform | null,
    event: EventTouch,
    entries: readonly T[],
    getRect: (entry: T) => RectLike,
): T | null {
    const points = getCanvasTopLeftTouchPoints(canvasTransform, event);
    for (const entry of entries) {
        const rect = getRect(entry);
        if (points.some((point) => isTopLeftPointInRect(point, rect))) {
            return entry;
        }
    }
    return null;
}

export function findHitInNodeRects<T>(
    canvasTransform: UITransform | null,
    node: Node | null,
    event: EventTouch,
    entries: readonly T[],
    getRect: (entry: T) => RectLike,
): T | null {
    const points = getNodeTopLeftTouchPoints(canvasTransform, node, event);
    for (const entry of entries) {
        const rect = getRect(entry);
        if (points.some((point) => isTopLeftPointInRect(point, rect))) {
            return entry;
        }
    }
    return null;
}
