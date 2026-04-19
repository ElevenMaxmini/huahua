import { _decorator, Component, Graphics } from 'cc';
import { BoardModel } from '../../domain/board/BoardModel';

const { ccclass } = _decorator;

@ccclass('BoardGuideLayer')
export class BoardGuideLayer extends Component {
    private boardModel: BoardModel | null = null;

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    public refresh(): void {
        const graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
        graphics.clear();
    }
}
