import { EventTouch, UITransform, Vec3 } from 'cc';
import { RectLayout } from './LevelRuntimeLayout';

export function getCanvasLocalTouchPoint(canvasTransform: UITransform | null, event: EventTouch): Vec3 | null {
    if (!canvasTransform) {
        return null;
    }

    const location = event.getUILocation();
    return canvasTransform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
}

export function isTouchInsideCanvasRect(
    canvasTransform: UITransform | null,
    event: EventTouch,
    rect: RectLayout,
): boolean {
    const canvasPoint = getCanvasLocalTouchPoint(canvasTransform, event);
    if (!canvasTransform || !canvasPoint) {
        return false;
    }

    const centerX = rect.x + rect.width / 2 - canvasTransform.contentSize.width / 2;
    const centerY = canvasTransform.contentSize.height / 2 - rect.y - rect.height / 2;
    return (
        canvasPoint.x >= centerX - rect.width / 2 &&
        canvasPoint.x <= centerX + rect.width / 2 &&
        canvasPoint.y >= centerY - rect.height / 2 &&
        canvasPoint.y <= centerY + rect.height / 2
    );
}
