import { assetManager, director } from 'cc';
import { EntryScene, getEntryScene, PlayerProgressSnapshot } from '../presentation/domain/progression/LaunchFlow';

const HOME_BUNDLE_NAME = 'home';

export type HomeSceneTargetPage = 'home' | 'garden' | 'challenge' | 'codex' | 'showcase' | 'leaderboard' | 'inventory';

interface HomeSceneGlobalIntent {
    __huahuaOpenHomePageIntent?: HomeSceneTargetPage;
}

interface HomeSceneBundle {
    loadScene(name: string, callback: (error: Error | null, scene: unknown | null) => void): void;
}

interface SceneDirectorWithRunScene {
    runScene(scene: unknown): void;
}

let homeSceneLoading = false;

export function openEntryScene(entryScene: EntryScene): void {
    if (entryScene === 'Home') {
        openHomeScene();
        return;
    }
    director.loadScene(entryScene);
}

export function openLevelScene(): void {
    director.loadScene('Level');
}

export function openHomeScene(targetPage?: HomeSceneTargetPage): void {
    const globalState = globalThis as HomeSceneGlobalIntent;
    if (targetPage) {
        globalState.__huahuaOpenHomePageIntent = targetPage;
    } else {
        delete globalState.__huahuaOpenHomePageIntent;
    }
    if (homeSceneLoading) {
        return;
    }
    homeSceneLoading = true;
    assetManager.loadBundle(HOME_BUNDLE_NAME, (bundleError, bundle) => {
        if (bundleError || !bundle) {
            homeSceneLoading = false;
            director.loadScene('Home');
            return;
        }
        const homeBundle = bundle as unknown as HomeSceneBundle;
        homeBundle.loadScene('Home', (sceneError, scene) => {
            homeSceneLoading = false;
            if (sceneError || !scene) {
                director.loadScene('Home');
                return;
            }
            (director as unknown as SceneDirectorWithRunScene).runScene(scene);
        });
    });
}

export function openDefaultEntryScene(progress: PlayerProgressSnapshot): void {
    openEntryScene(getEntryScene(progress));
}
