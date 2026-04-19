import { _decorator, Component, director, Node } from 'cc';
import { BoardModel } from '../../domain/board/BoardModel';
import { getMainLevelDefinition, toBoardDefinition } from '../../domain/level/LevelDefinition';
import { BoardView } from '../board/BoardView';

const { ccclass } = _decorator;

@ccclass('LevelSceneRoot')
export class LevelSceneRoot extends Component {
    onLoad(): void {
        const boardView = this.findBoardView();
        if (!boardView) {
            return;
        }

        const level = getMainLevelDefinition(0);
        const boardModel = BoardModel.fromDefinition(toBoardDefinition(level));
        boardView.bind(boardModel);
        boardView.refresh();
    }

    private findBoardView(): BoardView | null {
        const scene = director.getScene();
        const canvas = scene?.getChildByName('Canvas');
        const uiRoot = canvas?.getChildByName('UIRoot');
        const boardRoot = uiRoot?.getChildByName('BoardRoot');
        if (!boardRoot) {
            return null;
        }
        return boardRoot.getComponent(BoardView);
    }
}
