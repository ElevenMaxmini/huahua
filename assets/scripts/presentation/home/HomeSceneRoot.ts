import { _decorator, Component } from 'cc';
import { openLevelScene } from '../../app/SceneFlow';
import { shouldEnterTutorialFlow, getProgressionState } from '../../domain/progression/ProgressionState';

const { ccclass } = _decorator;

@ccclass('HomeSceneRoot')
export class HomeSceneRoot extends Component {
    onLoad(): void {
        if (shouldEnterTutorialFlow(getProgressionState())) {
            openLevelScene();
        }
    }
}
