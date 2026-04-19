import { _decorator, Component } from 'cc';
import { UpdateScheduler } from '../systems/update/UpdateScheduler';

const { ccclass } = _decorator;

@ccclass('AppRoot')
export class AppRoot extends Component {
    private readonly scheduler = new UpdateScheduler();

    public getScheduler(): UpdateScheduler {
        return this.scheduler;
    }

    update(dt: number): void {
        this.scheduler.tick(dt);
    }
}
