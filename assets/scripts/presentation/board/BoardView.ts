import { _decorator, Component } from 'cc';
import { BoardModel } from '../../domain/board/BoardModel';
import { BoardFlowerLayer } from './BoardFlowerLayer';
import { BoardGridLayer } from './BoardGridLayer';
import { BoardGuideLayer } from './BoardGuideLayer';
import { BoardMarkLayer } from './BoardMarkLayer';
import { BoardParticleLayer } from './BoardParticleLayer';

const { ccclass } = _decorator;

@ccclass('BoardView')
export class BoardView extends Component {
    private boardModel: BoardModel | null = null;

    public bind(boardModel: BoardModel): void {
        this.boardModel = boardModel;
    }

    public refresh(): void {
        if (!this.boardModel) return;
        this.syncLayer('GridBaseLayer', BoardGridLayer);
        this.syncLayer('MarkLayer', BoardMarkLayer);
        this.syncLayer('FlowerLayer', BoardFlowerLayer);
        this.syncLayer('ParticleLayer', BoardParticleLayer);
        this.syncLayer('GuideLayer', BoardGuideLayer);
    }

    public getBoardModel(): BoardModel | null {
        return this.boardModel;
    }

    public triggerFlowerBloom(row: number, col: number): boolean {
        const layer = this.node.getChildByName('FlowerLayer')?.getComponent(BoardFlowerLayer);
        return layer?.triggerBloom(row, col) ?? false;
    }

    private syncLayer<T extends Component & { bind(boardModel: BoardModel): void; refresh(): void }>(
        nodeName: string,
        componentCtor: new () => T,
    ): void {
        const layerNode = this.node.getChildByName(nodeName);
        if (!layerNode) return;

        const layer = layerNode.getComponent(componentCtor);
        if (!layer) return;

        layer.bind(this.boardModel!);
        layer.refresh();
    }
}
