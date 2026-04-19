export enum UpdateLane {
    HIGH = 'high',
    MID = 'mid',
    LOW = 'low',
    EVENT = 'event',
}

export interface UpdateTask {
    id: string;
    lane: UpdateLane;
    intervalMs: number;
    elapsedMs: number;
    callback: (deltaMs: number) => void;
}
