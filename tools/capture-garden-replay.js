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
          // Ignore malformed historical records.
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
  homeSceneRoot: projectModuleUrl('assets/scripts/presentation/home/HomeSceneRoot.ts'),
};

async function waitForEngine(page) {
  await page.waitForFunction(
    () => typeof window.System !== 'undefined' && typeof window.cc !== 'undefined' && !!window.cc?.director,
    null,
    { timeout: 15000 },
  );
  await sleep(800);
}

async function switchToGardenAndSnapshot(page, editorState) {
  return page.evaluate(
    async ({ urls, seededState }) => {
      const progressionState = await System.import(urls.progressionState);
      const progressionSystems = await System.import(urls.progressionSystems);
      const original = progressionState.getProgressionState();
      const baseState = seededState || original;
      const next = progressionSystems.normalizeProgressionState({
        ...baseState,
        currentPage: 'garden',
        tutorialProgress: {
          ...baseState.tutorialProgress,
          completed: true,
          skipped: true,
          level2Seen: true,
        },
      });
      progressionState.setProgressionState(next);
      return original;
    },
    { urls: MODULE_URLS, seededState: editorState },
  );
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
      window.__huahuaHomeDebug.runtime.currentPage === 'garden',
    null,
    { timeout: 15000 },
  );
  await sleep(1400);
}

async function getHomeSnapshot(page) {
  return page.evaluate(
    async (urls) => {
      const homeModule = await System.import(urls.homeSceneRoot);
      const scene = window.cc.director.getScene();
      const getUiTransform = (node) => node?.getComponent?.('cc.UITransform') ?? node?._uiProps?._uiTransformComp ?? null;
      const findDescendant = (root, name) => {
        if (!root) {
          return null;
        }
        if (root.name === name) {
          return root;
        }
        for (const child of root.children) {
          const found = findDescendant(child, name);
          if (found) {
            return found;
          }
        }
        return null;
      };
      const homeRoot = findDescendant(scene, 'HomeRoot');
      if (!homeRoot) {
        throw new Error('HomeRoot not found');
      }
      const component = homeRoot.getComponent(homeModule.HomeSceneRoot);
      const canvasNode = component.canvasNode ?? findDescendant(homeRoot, 'Canvas');
      if (!canvasNode) {
        throw new Error('Home canvas not found');
      }
      const canvasTransform = getUiTransform(canvasNode);
      if (!canvasTransform) {
        throw new Error('Home canvas UITransform not found');
      }
      const domCanvas = document.querySelector('canvas');
      const domRect = domCanvas.getBoundingClientRect();
      const toCanvasRect = (node) => {
        if (!node) {
          return null;
        }
        const transform = getUiTransform(node);
        if (!transform) {
          return null;
        }
        const centerWorld = transform.convertToWorldSpaceAR(new window.cc.Vec3(0, 0, 0));
        const centerCanvas = canvasTransform.convertToNodeSpaceAR(centerWorld);
        return {
          x: Math.round(centerCanvas.x + canvasTransform.contentSize.width / 2 - transform.contentSize.width / 2),
          y: Math.round(canvasTransform.contentSize.height / 2 - centerCanvas.y - transform.contentSize.height / 2),
          width: Math.round(transform.contentSize.width),
          height: Math.round(transform.contentSize.height),
        };
      };
      return {
        scene: scene.name,
        debug: window.__huahuaHomeDebug,
        canvasSize: {
          width: canvasTransform.contentSize.width,
          height: canvasTransform.contentSize.height,
        },
        domRect: {
          left: domRect.left,
          top: domRect.top,
          width: domRect.width,
          height: domRect.height,
        },
        rects: {
          hero: toCanvasRect(component.gardenHeroRoot),
        },
      };
    },
    MODULE_URLS,
  );
}

function toCanvasRect(parentRect, localRect) {
  return {
    x: parentRect.x + localRect.x,
    y: parentRect.y + localRect.y,
    width: localRect.width,
    height: localRect.height,
  };
}

function rectCenter(rect) {
  return {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  };
}

function canvasPointToPagePoint(metrics, point) {
  const scaleX = metrics.domRect.width / metrics.canvasSize.width;
  const scaleY = metrics.domRect.height / metrics.canvasSize.height;
  return {
    x: metrics.domRect.left + point.x * scaleX,
    y: metrics.domRect.top + point.y * scaleY,
  };
}

async function clickCanvasPoint(page, metrics, point) {
  const pagePoint = canvasPointToPagePoint(metrics, point);
  await page.mouse.click(pagePoint.x, pagePoint.y);
}

async function saveCanvasScreenshot(page, filePath) {
  ensureDir(path.dirname(filePath));
  await page.locator('canvas').screenshot({ path: filePath });
}

async function openReplayShowcase(page) {
  await page.evaluate(
    async (urls) => {
      const homeModule = await System.import(urls.homeSceneRoot);
      const scene = window.cc.director.getScene();
      const findDescendant = (root, name) => {
        if (!root) {
          return null;
        }
        if (root.name === name) {
          return root;
        }
        for (const child of root.children) {
          const found = findDescendant(child, name);
          if (found) {
            return found;
          }
        }
        return null;
      };
      const homeRoot = findDescendant(scene, 'HomeRoot');
      const component = homeRoot?.getComponent?.(homeModule.HomeSceneRoot) ?? null;
      if (!component || typeof component.openShowcasePage !== 'function') {
        throw new Error('HomeSceneRoot replay entry not available');
      }
      component.openShowcasePage('garden', 'replay');
    },
    MODULE_URLS,
  );
}

async function main() {
  ensureDir(OUTPUT_ROOT);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });

  await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
  await waitForEngine(page);

  const editorState = loadLatestEditorProgressionState();
  const originalState = await switchToGardenAndSnapshot(page, editorState);
  try {
    await loadHomeScene(page);
    await openReplayShowcase(page);
    await page.waitForFunction(
      () =>
        !!window.__huahuaHomeDebug &&
        window.__huahuaHomeDebug.currentPage === 'showcase' &&
        window.__huahuaHomeDebug.showcaseViewMode === 'replay',
      null,
      { timeout: 8000 },
    );

    const captures = [
      { name: 'garden-replay-frame-01.png', waitMs: 420 },
      { name: 'garden-replay-frame-02.png', waitMs: 1420 },
      { name: 'garden-replay-frame-03.png', waitMs: 2600 },
      { name: 'garden-replay-frame-04.png', waitMs: 4200 },
    ];
    const outputPaths = [];
    let previousWait = 0;
    for (const capture of captures) {
      await sleep(Math.max(0, capture.waitMs - previousWait));
      previousWait = capture.waitMs;
      const outputPath = path.resolve(OUTPUT_ROOT, capture.name);
      await saveCanvasScreenshot(page, outputPath);
      outputPaths.push(outputPath);
    }

    const finalSnapshot = await getHomeSnapshot(page);
    console.log(
      JSON.stringify(
        {
          paths: outputPaths,
          page: finalSnapshot.debug?.currentPage ?? null,
          viewMode: finalSnapshot.debug?.showcaseViewMode ?? null,
          theme: finalSnapshot.debug?.runtime?.gardenPage?.themeId ?? null,
          lit: finalSnapshot.debug?.runtime?.gardenPage?.litNodeCount ?? null,
          total: finalSnapshot.debug?.runtime?.gardenPage?.totalNodeCount ?? null,
        },
        null,
        2,
      ),
    );
  } finally {
    await restoreProgressionState(page, originalState);
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
