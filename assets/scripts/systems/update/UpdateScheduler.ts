import { UpdateLane, UpdateTask } from './UpdateLane';

export class UpdateScheduler {
    private readonly tasks = new Map<string, UpdateTask>();

    public register(task: Omit<UpdateTask, 'elapsedMs'>): void {
        this.tasks.set(task.id, {
            ...task,
            elapsedMs: 0,
        });
    }

    public unregister(taskId: string): void {
        this.tasks.delete(taskId);
    }

    public tick(deltaSeconds: number): void {
        const deltaMs = deltaSeconds * 1000;
        this.tasks.forEach((task) => {
            if (task.lane === UpdateLane.EVENT) return;
            task.elapsedMs += deltaMs;
            if (task.elapsedMs < task.intervalMs) return;
            const consumedMs = task.elapsedMs;
            task.elapsedMs = 0;
            task.callback(consumedMs);
        });
    }
}
