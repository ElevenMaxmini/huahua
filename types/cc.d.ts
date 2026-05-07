declare module 'cc' {
    export const _decorator: {
        ccclass(name: string): <TFunction extends Function>(target: TFunction) => TFunction | void;
    };

    export class Color {
        constructor(r?: number, g?: number, b?: number, a?: number);
        r: number;
        g: number;
        b: number;
        a: number;
    }

    export class Vec3 {
        constructor(x?: number, y?: number, z?: number);
        x: number;
        y: number;
        z: number;
        clone(): Vec3;
        static distance(a: Vec3, b: Vec3): number;
    }

    export class Size {
        width: number;
        height: number;
    }

    export class Node {
        constructor(name?: string);
        name: string;
        parent: Node | null;
        children: Node[];
        active: boolean;
        layer: number;
        static EventType: {
            TOUCH_START: string;
            TOUCH_MOVE: string;
            TOUCH_END: string;
            TOUCH_CANCEL: string;
        };
        getChildByName(name: string): Node | null;
        getComponent<T>(type: new () => T): T | null;
        addComponent<T>(type: new () => T): T;
        addChild(child: Node): void;
        getWorldPosition(): Vec3;
        setPosition(x: number, y: number, z?: number): void;
        setScale(x: number, y: number, z?: number): void;
        setSiblingIndex(index: number): void;
        on(type: string, callback: (event: EventTouch) => void, target?: unknown): void;
        off(type: string, callback: (event: EventTouch) => void, target?: unknown): void;
    }

    export const Input: {
        EventType: {
            TOUCH_START: string;
            TOUCH_MOVE: string;
            TOUCH_END: string;
            TOUCH_CANCEL: string;
        };
    };

    export const input: {
        on(type: string, callback: (event: EventTouch) => void, target?: unknown): void;
        off(type: string, callback: (event: EventTouch) => void, target?: unknown): void;
    };

    export class Component {
        node: Node;
        getComponent<T>(type: new () => T): T | null;
        addComponent<T>(type: new () => T): T;
    }

    export class UITransform extends Component {
        contentSize: Size;
        setContentSize(width: number, height: number): void;
        convertToNodeSpaceAR(worldPoint: Vec3): Vec3;
        convertToWorldSpaceAR(nodePoint: Vec3): Vec3;
    }

    export class Graphics extends Component {
        lineWidth: number;
        fillColor: Color;
        strokeColor: Color;
        clear(): void;
        fill(): void;
        stroke(): void;
        moveTo(x: number, y: number): void;
        lineTo(x: number, y: number): void;
        rect(x: number, y: number, width: number, height: number): void;
        circle(x: number, y: number, radius: number): void;
        arc(x: number, y: number, radius: number, startAngle: number, endAngle: number, counterclockwise?: boolean): void;
        ellipse(x: number, y: number, radiusX: number, radiusY: number): void;
        roundRect(x: number, y: number, width: number, height: number, radius: number): void;
        quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
        bezierCurveTo(
            c1x: number,
            c1y: number,
            c2x: number,
            c2y: number,
            x: number,
            y: number,
        ): void;
        close(): void;
    }

    export class Label extends Component {
        string: string;
        color: Color;
        fontSize: number;
        lineHeight: number;
        isBold: boolean;
    }

    export class Rect {
        width: number;
        height: number;
    }

    export class SpriteFrame {
        rect: Rect;
    }

    export class Sprite extends Component {
        static SizeMode: {
            CUSTOM: number;
        };
        sizeMode: number;
        spriteFrame: SpriteFrame | null;
    }

    export interface AssetBundleLike {
        load<T>(path: string, type: new () => T, callback: (error: Error | null, asset: T | null) => void): void;
    }

    export const assetManager: {
        loadBundle(
            name: string,
            callback: (error: Error | null, bundle: AssetBundleLike | null) => void,
        ): void;
    };

    export class SubContextView extends Component {
        fps: number;
        designResolutionSize: Size;
        updateSubContextViewport?(): void;
        _updateSubContextView?(): void;
        update?(dt?: number): void;
    }

    export class UIOpacity extends Component {
        opacity: number;
    }

    export class Mask extends Component {
        static Type: {
            GRAPHICS_RECT: number;
        };
        type: number;
    }

    export class Camera extends Component {
        clearColor: Color;
    }

    export class EventTouch {
        getUILocation(): { x: number; y: number };
    }

    export const director: {
        loadScene(name: string): void;
        getScene(): Node | null;
    };

    export const resources: {
        load<T>(path: string, type: new () => T, callback: (error: Error | null, asset: T | null) => void): void;
    };
}

declare function require(path: string): any;
declare function setTimeout(callback: (...args: any[]) => void, delay?: number): any;
declare function clearTimeout(timeoutId: any): void;
declare function setInterval(callback: (...args: any[]) => void, delay?: number): any;
declare function clearInterval(timeoutId: any): void;
