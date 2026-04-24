import { director } from 'cc';
import { EntryScene, getEntryScene, PlayerProgressSnapshot } from '../presentation/domain/progression/LaunchFlow';

export function openEntryScene(entryScene: EntryScene): void {
    director.loadScene(entryScene);
}

export function openLevelScene(): void {
    director.loadScene('Level');
}

export function openHomeScene(): void {
    director.loadScene('Home');
}

export function openDefaultEntryScene(progress: PlayerProgressSnapshot): void {
    openEntryScene(getEntryScene(progress));
}
