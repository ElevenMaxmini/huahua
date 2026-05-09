const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const buildRoot = path.join(projectRoot, 'build');
const targetBundle = 'main';
const targetBuildNames = process.argv.slice(2);

function listBuildSettingsFiles() {
    if (!fs.existsSync(buildRoot)) {
        return [];
    }
    const buildNames = targetBuildNames.length > 0 ? targetBuildNames : fs.readdirSync(buildRoot);
    return buildNames
        .map((name) => path.join(buildRoot, name, 'src', 'settings.json'))
        .filter((settingsPath) => fs.existsSync(settingsPath));
}

function optimizeSettings(settingsPath) {
    const raw = fs.readFileSync(settingsPath, 'utf8');
    const settings = JSON.parse(raw);
    const assets = settings.assets;
    if (!assets || !Array.isArray(assets.preloadBundles)) {
        return { changed: false, reason: 'missing assets.preloadBundles' };
    }

    const before = assets.preloadBundles
        .map((entry) => (typeof entry === 'string' ? entry : entry?.bundle))
        .filter(Boolean);
    assets.preloadBundles = [{ bundle: targetBundle }];

    const nextRaw = `${JSON.stringify(settings)}\n`;
    if (nextRaw === raw) {
        return { changed: false, before };
    }
    fs.writeFileSync(settingsPath, nextRaw, 'utf8');
    return { changed: true, before };
}

const settingsFiles = listBuildSettingsFiles();
if (settingsFiles.length === 0) {
    console.log('No WeChat build settings.json files found.');
    process.exit(0);
}

settingsFiles.forEach((settingsPath) => {
    const result = optimizeSettings(settingsPath);
    const relative = path.relative(projectRoot, settingsPath);
    if (result.reason) {
        console.log(`${relative}: skipped (${result.reason})`);
        return;
    }
    console.log(
        `${relative}: ${result.changed ? 'updated' : 'already optimized'} preloadBundles ${JSON.stringify(
            result.before,
        )} -> ["${targetBundle}"]`,
    );
});
