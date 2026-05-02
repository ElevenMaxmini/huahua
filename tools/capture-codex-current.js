const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_ROOT = path.resolve(PROJECT_ROOT, 'output', 'codex-captures');
const PREVIEW_URL = 'http://127.0.0.1:7456';
const PROGRESSION_STORAGE_KEY = 'huahua.progression.v2';
const COCOS_EDITOR_STORAGE_DIR = path.resolve(
  process.env.APPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Roaming'),
  'CocosCreator',
  'Local Storage',
  'leveldb',
);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function tryExtractJsonObject(text, startIndex) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = startIndex; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === '{') {
      depth += 1;
      continue;
    }
    if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return text.slice(startIndex, index + 1);
      }
    }
  }
  return null;
}

function loadLatestEditorProgressionState() {
  if (!fs.existsSync(COCOS_EDITOR_STORAGE_DIR)) {
    return null;
  }

  const candidates = fs
    .readdirSync(COCOS_EDITOR_STORAGE_DIR)
    .filter((name) => /\.(log|ldb)$/i.test(name))
    .map((name) => {
      const fullPath = path.join(COCOS_EDITOR_STORAGE_DIR, name);
      return {
        fullPath,
        mtimeMs: fs.statSync(fullPath).mtimeMs,
      };
    })
    .sort((left, right) => left.mtimeMs - right.mtimeMs);

  let latest = null;
  for (const file of candidates) {
    const text = fs.readFileSync(file.fullPath, 'latin1');
    let offset = 0;
    while (offset < text.length) {
      const keyIndex = text.indexOf(PROGRESSION_STORAGE_KEY, offset);
      if (keyIndex === -1) {
        break;
      }
      const jsonStart = text.indexOf('{', keyIndex + PROGRESSION_STORAGE_KEY.length);
      if (jsonStart === -1) {
        break;
      }
      const jsonText = tryExtractJsonObject(text, jsonStart);
      if (jsonText) {
        try {
          latest = JSON.parse(jsonText);
        } catch {
          // Ignore malformed historical records and continue scanning.
        }
      }
      offset = jsonStart + 1;
    }
  }
  return latest;
}

function projectModuleUrl(relativePath) {
  return pathToFileURL(path.resolve(PROJECT_ROOT, relativePath)).href;
}

const MODULE_URLS = {
  progressionState: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionState.ts'),
  progressionSystems: projectModuleUrl('assets/scripts/presentation/domain/progression/ProgressionSystems.ts'),
  sceneFlow: projectModuleUrl('assets/scripts/app/SceneFlow.ts'),
};

async function switchToCodexAndSnapshot(page, editorState) {
  return page.evaluate(async ({ urls, seededState }) => {
    const progressionState = await System.import(urls.progressionState);
    const progressionSystems = await System.import(urls.progressionSystems);
    const original = progressionState.getProgressionState();
    const baseState = seededState || original;
    const next = progressionSystems.normalizeProgressionState({
      ...baseState,
      currentPage: 'codex',
      codexTab: 'garden',
      tutorialProgress: {
        ...baseState.tutorialProgress,
        completed: true,
        skipped: true,
        level2Seen: true,
      },
    });
    progressionState.setProgressionState(next);
    return original;
  }, { urls: MODULE_URLS, seededState: editorState });
}

async function waitForEngine(page) {
  await page.waitForFunction(
    () =>
      typeof window.System !== 'undefined' &&
      typeof window.cc !== 'undefined' &&
      !!window.cc?.director,
    null,
    { timeout: 15000 },
  );
  await sleep(800);
}

async function restoreProgressionState(page, originalState) {
  await page.evaluate(
    async ({ urls, state }) => {
      const progressionState = await System.import(urls.progressionState);
      progressionState.setProgressionState(state);
    },
    { urls: MODULE_URLS, state: originalState },
  );
}

async function loadHomeScene(page) {
  await page.evaluate(
    async ({ urls }) => {
      await Promise.all([System.import(urls.sceneFlow), System.import(urls.progressionState)]);
      const sceneFlow = await System.import(urls.sceneFlow);
      sceneFlow.openHomeScene();
    },
    { urls: MODULE_URLS },
  );

  await page.waitForFunction(
    () =>
      !!document.querySelector('canvas') &&
      typeof window.__huahuaHomeDebug !== 'undefined' &&
      !!window.__huahuaHomeDebug?.runtime &&
      window.__huahuaHomeDebug.runtime.currentPage === 'codex' &&
      window.__huahuaHomeDebug.runtime.codex?.activeTab === 'garden',
    null,
    { timeout: 15000 },
  );
  await sleep(1400);
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });

  await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
  await waitForEngine(page);

  const editorState = loadLatestEditorProgressionState();
  const originalState = await switchToCodexAndSnapshot(page, editorState);
  try {
    await loadHomeScene(page);
    const debugState = await page.evaluate(() => ({
      currentPage: window.__huahuaHomeDebug?.currentPage,
      runtimePage: window.__huahuaHomeDebug?.runtime?.currentPage,
      codexTab: window.__huahuaHomeDebug?.runtime?.codex?.activeTab,
    }));
    const outputPath = path.resolve(OUTPUT_ROOT, 'codex-current-preview.png');
    await page.locator('canvas').screenshot({ path: outputPath });
    console.log(JSON.stringify({ outputPath, debugState }, null, 2));
  } finally {
    await restoreProgressionState(page, originalState);
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
