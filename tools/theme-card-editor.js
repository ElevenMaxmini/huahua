const fs = require('fs');
const http = require('http');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const PROGRESSION_SYSTEMS_PATH = path.join(PROJECT_ROOT, 'assets', 'scripts', 'presentation', 'domain', 'progression', 'ProgressionSystems.ts');
const CARD_RESOURCE_DIR = path.join(PROJECT_ROOT, 'assets', 'resources', 'garden', 'theme-cards');
const CARD_MANIFEST_PATH = path.join(CARD_RESOURCE_DIR, 'theme-card-manifest.json');
const CARD_REGISTRY_PATH = path.join(PROJECT_ROOT, 'assets', 'scripts', 'presentation', 'home', 'ThemeCardAssetRegistry.ts');
const DEFAULT_PORT = Number(process.env.THEME_CARD_EDITOR_PORT || 8787);
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const LOCAL_IMAGE_MIME_BY_EXT = new Map([
    ['.png', 'image/png'],
    ['.jpg', 'image/jpeg'],
    ['.jpeg', 'image/jpeg'],
    ['.webp', 'image/webp'],
]);

function ensureDir(dirPath) {
    fs.mkdirSync(dirPath, { recursive: true });
}

function decodeTsString(raw) {
    return String(raw || '')
        .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/\\n/g, '\n')
        .replace(/\\'/g, "'")
        .replace(/\\"/g, '"');
}

function parseKnownThemes() {
    const source = fs.existsSync(PROGRESSION_SYSTEMS_PATH) ? fs.readFileSync(PROGRESSION_SYSTEMS_PATH, 'utf8') : '';
    const arrayStart = source.indexOf('const FLOWERHOUSE_THEME_DEFINITIONS');
    const arrayEnd = source.indexOf('const FLOWERHOUSE_THEME_CARD_DEFINITIONS', arrayStart);
    const body = arrayStart >= 0 && arrayEnd > arrayStart ? source.slice(arrayStart, arrayEnd) : source;
    const blocks = [];
    let current = null;
    body.split(/\r?\n/).forEach((line) => {
        if (/^    \{\s*$/.test(line)) {
            current = [];
            return;
        }
        if (current && /^    \},?\s*$/.test(line)) {
            blocks.push(current.join('\n'));
            current = null;
            return;
        }
        if (current) {
            current.push(line);
        }
    });
    return blocks
        .map((block) => {
            const id = /id:\s*'([^']+)'/.exec(block);
            const seriesId = /seriesId:\s*'([^']+)'/.exec(block);
            const chapterId = /chapterId:\s*'([^']+)'/.exec(block);
            const name = /name:\s*'([^']+)'/.exec(block);
            const unlockPlayerLevel = /unlockPlayerLevel:\s*(\d+)/.exec(block);
            const coinCost = /purchaseCoinCost:\s*(\d+)/.exec(block);
            if (!id || !seriesId || !chapterId || !name || !unlockPlayerLevel || !coinCost) {
                return null;
            }
            return {
                themeId: id[1],
                seriesId: seriesId[1],
                chapterId: chapterId[1],
                name: decodeTsString(name[1]),
                unlockPlayerLevel: Number(unlockPlayerLevel[1]),
                coinCost: Number(coinCost[1]),
            };
        })
        .filter(Boolean);
}

function parseKnownThemeCards() {
    const source = fs.existsSync(PROGRESSION_SYSTEMS_PATH) ? fs.readFileSync(PROGRESSION_SYSTEMS_PATH, 'utf8') : '';
    const themeMap = new Map(parseKnownThemes().map((theme) => [theme.themeId, theme]));
    const arrayStart = source.indexOf('const FLOWERHOUSE_THEME_CARD_DEFINITIONS');
    const arrayEnd = source.indexOf('function getFlowerhouseThemeById', arrayStart);
    const body = arrayStart >= 0 && arrayEnd > arrayStart ? source.slice(arrayStart, arrayEnd) : source;
    const blocks = [];
    let current = null;
    body.split(/\r?\n/).forEach((line) => {
        if (/^    \{\s*$/.test(line)) {
            current = [];
            return;
        }
        if (current && /^    \},?\s*$/.test(line)) {
            blocks.push(current.join('\n'));
            current = null;
            return;
        }
        if (current) {
            current.push(line);
        }
    });
    return blocks
        .map((block) => {
            const id = /id:\s*'([^']+)'/.exec(block);
            const themeId = /themeId:\s*'([^']+)'/.exec(block);
            const name = /name:\s*'([^']+)'/.exec(block);
            const rarity = /rarity:\s*'([^']+)'/.exec(block);
            const unlockPlayerLevel = /unlockPlayerLevel:\s*(\d+)/.exec(block);
            const drawWeight = /drawWeight:\s*(\d+)/.exec(block);
            if (!id || !themeId || !name || !rarity || !unlockPlayerLevel || !drawWeight) {
                return null;
            }
            const theme = themeMap.get(themeId[1]);
            return {
                cardId: id[1],
                themeId: themeId[1],
                parentThemeName: theme?.name || themeId[1],
                name: decodeTsString(name[1]),
                rarity: rarity[1],
                unlockPlayerLevel: Number(unlockPlayerLevel[1]),
                drawWeight: Number(drawWeight[1]),
            };
        })
        .filter(Boolean);
}

function readCardManifest() {
    if (!fs.existsSync(CARD_MANIFEST_PATH)) {
        return { version: 1, cards: {} };
    }
    try {
        const parsed = JSON.parse(fs.readFileSync(CARD_MANIFEST_PATH, 'utf8'));
        return {
            version: 1,
            cards: parsed && typeof parsed.cards === 'object' && parsed.cards ? parsed.cards : {},
        };
    } catch {
        return { version: 1, cards: {} };
    }
}

function writeCardManifest(manifest) {
    ensureDir(CARD_RESOURCE_DIR);
    fs.writeFileSync(CARD_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

function writeThemeCardRegistry(manifest) {
    const entries = Object.entries(manifest.cards || {})
        .filter(([, card]) => card && typeof card.assetPath === 'string' && card.assetPath)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([cardId, card]) => {
            const entry = {
                assetPath: card.assetPath,
                cardName: typeof card.cardName === 'string' && card.cardName.trim() ? card.cardName.trim() : undefined,
            };
            return `    ${JSON.stringify(cardId)}: ${JSON.stringify(entry)},`;
        });
    const source = [
        '// Generated by tools/theme-card-editor.js. Do not edit manually.',
        'export interface ThemeCardAssetEntry {',
        '    assetPath: string;',
        '    cardName?: string;',
        '}',
        '',
        'export const THEME_CARD_ASSETS: Record<string, ThemeCardAssetEntry> = {',
        ...entries,
        '};',
        '',
        'export function getThemeCardAssetPath(cardId: string | null | undefined): string | null {',
        '    if (!cardId) {',
        '        return null;',
        '    }',
        '    return THEME_CARD_ASSETS[cardId]?.assetPath ?? null;',
        '}',
        '',
        'export function getThemeCardDisplayName(cardId: string | null | undefined): string | null {',
        '    if (!cardId) {',
        '        return null;',
        '    }',
        '    const name = THEME_CARD_ASSETS[cardId]?.cardName?.trim();',
        '    return name ? name : null;',
        '}',
        '',
    ].join('\n');
    fs.writeFileSync(CARD_REGISTRY_PATH, source, 'utf8');
}

function getCardListPayload() {
    const manifest = readCardManifest();
    const cards = parseKnownThemeCards();
    const cardRows = cards.map((card) => ({
        themeId: card.cardId,
        cardId: card.cardId,
        cardName: card.name,
        parentThemeId: card.themeId,
        parentThemeName: card.parentThemeName,
        name: card.name,
        rarity: card.rarity,
        unlockPlayerLevel: card.unlockPlayerLevel,
        drawWeight: card.drawWeight,
        coinCost: 0,
        card: manifest.cards[card.cardId] || null,
        cardExists: fs.existsSync(path.join(CARD_RESOURCE_DIR, `${card.cardId}.png`)),
    }));
    return {
        cards: cardRows,
        themes: cardRows,
        customCardCount: Object.keys(manifest.cards).filter((cardId) => !cards.some((card) => card.cardId === cardId)).length,
        cardDir: CARD_RESOURCE_DIR,
        registryPath: CARD_REGISTRY_PATH,
    };
}

function jsonResponse(res, status, body) {
    const payload = JSON.stringify(body, null, 2);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(payload),
        'Cache-Control': 'no-store',
    });
    res.end(payload);
}

function textResponse(res, status, text, contentType = 'text/plain; charset=utf-8') {
    res.writeHead(status, {
        'Content-Type': contentType,
        'Content-Length': Buffer.byteLength(text),
        'Cache-Control': 'no-store',
    });
    res.end(text);
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let total = 0;
        req.on('data', (chunk) => {
            total += chunk.length;
            if (total > MAX_UPLOAD_BYTES) {
                reject(new Error('上传内容过大，请控制在 8MB 左右'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
            } catch {
                reject(new Error('请求 JSON 解析失败'));
            }
        });
        req.on('error', reject);
    });
}

function extractPngDataUrl(dataUrl) {
    const match = /^data:image\/png;base64,([a-zA-Z0-9+/=]+)$/.exec(String(dataUrl || ''));
    if (!match) {
        throw new Error('请上传由工具裁切后的 PNG 图片');
    }
    return Buffer.from(match[1], 'base64');
}

function readLocalImageAsDataUrl(rawPath) {
    const inputPath = String(rawPath || '').trim().replace(/^["']|["']$/g, '');
    if (!inputPath) {
        throw new Error('请先填写本地图片路径');
    }
    const resolvedPath = path.resolve(inputPath);
    if (!fs.existsSync(resolvedPath)) {
        throw new Error('找不到这个图片文件');
    }
    const stat = fs.statSync(resolvedPath);
    if (!stat.isFile()) {
        throw new Error('路径不是一个图片文件');
    }
    if (stat.size > MAX_UPLOAD_BYTES) {
        throw new Error('图片过大，请控制在 12MB 以内');
    }
    const mimeType = LOCAL_IMAGE_MIME_BY_EXT.get(path.extname(resolvedPath).toLowerCase());
    if (!mimeType) {
        throw new Error('只支持 PNG、JPG、JPEG、WEBP 图片');
    }
    const buffer = fs.readFileSync(resolvedPath);
    return {
        imageDataUrl: `data:${mimeType};base64,${buffer.toString('base64')}`,
        sourceFileName: path.basename(resolvedPath),
    };
}

function sanitizeCardId(value) {
    const cardId = String(value || '').trim();
    if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(cardId)) {
        throw new Error('卡 ID 只能使用小写字母、数字和中划线，长度 2-64');
    }
    return cardId;
}

function postJsonToLocalCocos(apiPath) {
    return new Promise((resolve) => {
        const body = '{}';
        const req = http.request(
            {
                hostname: '127.0.0.1',
                port: 3000,
                path: apiPath,
                method: 'POST',
                timeout: 2500,
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(body),
                },
            },
            (res) => {
                const chunks = [];
                res.on('data', (chunk) => chunks.push(chunk));
                res.on('end', () => {
                    resolve({
                        ok: res.statusCode >= 200 && res.statusCode < 300,
                        status: res.statusCode,
                        body: Buffer.concat(chunks).toString('utf8'),
                    });
                });
            },
        );
        req.on('timeout', () => {
            req.destroy(new Error('timeout'));
        });
        req.on('error', (error) => {
            resolve({ ok: false, status: 0, body: error.message });
        });
        req.end(body);
    });
}

async function refreshCocosPreview() {
    const refreshAssets = await postJsonToLocalCocos('/api/project/refresh_assets');
    const softReload = refreshAssets.ok
        ? await postJsonToLocalCocos('/api/sceneAdvanced/soft_reload_scene')
        : { ok: false, status: 0, body: 'skip soft reload because asset refresh failed' };
    return { refreshAssets, softReload };
}

async function handleUpload(req, res) {
    try {
        const body = await readJsonBody(req);
        const cardId = sanitizeCardId(body.cardId || body.themeId);
        const imageBuffer = extractPngDataUrl(body.imageDataUrl);
        if (imageBuffer.length < 32) {
            throw new Error('图片内容为空');
        }

        ensureDir(CARD_RESOURCE_DIR);
        const outputPath = path.join(CARD_RESOURCE_DIR, `${cardId}.png`);
        fs.writeFileSync(outputPath, imageBuffer);

        const manifest = readCardManifest();
        manifest.cards[cardId] = {
            cardId,
            cardName: String(body.cardName || body.themeName || '').trim(),
            assetPath: `garden/theme-cards/${cardId}`,
            fileName: `${cardId}.png`,
            sourceFileName: String(body.sourceFileName || '').trim(),
            crop: body.crop && typeof body.crop === 'object' ? body.crop : null,
            updatedAt: new Date().toISOString(),
        };
        writeCardManifest(manifest);
        writeThemeCardRegistry(manifest);

        const refresh = body.refreshCocos === false ? null : await refreshCocosPreview();
        jsonResponse(res, 200, {
            ok: true,
            themeId: cardId,
            cardId,
            outputPath,
            assetPath: manifest.cards[cardId].assetPath,
            registryPath: CARD_REGISTRY_PATH,
            refresh,
        });
    } catch (error) {
        jsonResponse(res, 400, { ok: false, error: error.message || String(error) });
    }
}

async function handleLoadLocalImage(req, res) {
    try {
        const body = await readJsonBody(req);
        jsonResponse(res, 200, {
            ok: true,
            ...readLocalImageAsDataUrl(body.path),
        });
    } catch (error) {
        jsonResponse(res, 400, { ok: false, error: error.message || String(error) });
    }
}

function serveCardImage(cardId, res) {
    try {
        const safeCardId = sanitizeCardId(cardId);
        const filePath = path.join(CARD_RESOURCE_DIR, `${safeCardId}.png`);
        if (!fs.existsSync(filePath)) {
            res.writeHead(404, { 'Cache-Control': 'no-store' });
            res.end();
            return;
        }
        const buffer = fs.readFileSync(filePath);
        res.writeHead(200, {
            'Content-Type': 'image/png',
            'Content-Length': buffer.length,
            'Cache-Control': 'no-store',
        });
        res.end(buffer);
    } catch {
        res.writeHead(404, { 'Cache-Control': 'no-store' });
        res.end();
    }
}

function htmlPage() {
    return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>主题卡编辑器</title>
  <style>
    :root {
      --bg: #f6efe5;
      --panel: #fffaf3;
      --ink: #44372a;
      --muted: #8e7d68;
      --line: #e5d6bd;
      --accent: #f7c95f;
      --accent-deep: #b9791f;
      --green: #9bc681;
      --shadow: 0 18px 48px rgba(99, 73, 38, .13);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      background:
        radial-gradient(circle at 18% 12%, rgba(255, 221, 132, .36), transparent 28%),
        radial-gradient(circle at 86% 18%, rgba(179, 213, 152, .28), transparent 30%),
        linear-gradient(145deg, #fbf5eb 0%, var(--bg) 56%, #efe3d4 100%);
      font-family: "Microsoft YaHei", "Noto Sans SC", "PingFang SC", sans-serif;
    }
    button, input, select { font: inherit; }
    .shell {
      width: min(1180px, calc(100vw - 40px));
      margin: 0 auto;
      padding: 30px 0 36px;
    }
    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
      margin-bottom: 22px;
    }
    h1 {
      margin: 0;
      font-size: 34px;
      line-height: 1;
      letter-spacing: .02em;
    }
    .lede {
      margin: 10px 0 0;
      color: var(--muted);
      font-size: 14px;
    }
    .status {
      min-width: 260px;
      padding: 12px 16px;
      border: 1px solid rgba(229, 214, 189, .9);
      border-radius: 18px;
      background: rgba(255, 250, 243, .7);
      color: var(--muted);
      text-align: right;
      box-shadow: 0 10px 30px rgba(118, 84, 36, .08);
    }
    .grid {
      display: grid;
      grid-template-columns: 260px minmax(360px, 1fr) 360px;
      gap: 18px;
      align-items: stretch;
    }
    .panel {
      border: 1px solid rgba(229, 214, 189, .96);
      border-radius: 28px;
      background: rgba(255, 250, 243, .86);
      box-shadow: var(--shadow);
      overflow: hidden;
    }
    .panel-inner { padding: 18px; }
    .panel-title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      font-weight: 800;
    }
    .card-list {
      display: grid;
      gap: 10px;
      max-height: 666px;
      overflow: auto;
      padding-right: 4px;
    }
    .card-item {
      width: 100%;
      padding: 13px 14px;
      border: 1px solid var(--line);
      border-radius: 18px;
      background: #fffdf8;
      color: var(--ink);
      text-align: left;
      cursor: pointer;
    }
    .card-item.active {
      border-color: #e0aa32;
      background: #fff4d2;
      box-shadow: inset 0 0 0 1px rgba(224, 170, 50, .35);
    }
    .card-item strong { display: block; font-size: 15px; }
    .card-item span { display: block; margin-top: 4px; color: var(--muted); font-size: 12px; }
    .pill {
      display: inline-flex;
      align-items: center;
      height: 24px;
      padding: 0 10px;
      border-radius: 999px;
      background: #f0eadf;
      color: var(--muted);
      font-size: 12px;
      font-weight: 700;
    }
    .pill.ready { background: #eaf5df; color: #668a4d; }
    .form {
      display: grid;
      gap: 14px;
    }
    label {
      display: grid;
      gap: 7px;
      color: var(--muted);
      font-size: 13px;
      font-weight: 700;
    }
    input[type="text"], select {
      width: 100%;
      height: 42px;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: #fffdf8;
      color: var(--ink);
      padding: 0 12px;
      outline: none;
    }
    input[type="range"] { width: 100%; accent-color: var(--accent-deep); }
    .selected-meta {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      padding: 10px;
      border: 1px solid rgba(229, 214, 189, .72);
      border-radius: 18px;
      background: rgba(255, 253, 248, .72);
    }
    .selected-meta div {
      min-width: 0;
      padding: 8px 8px;
      border-radius: 13px;
      background: #f7efe1;
    }
    .selected-meta span {
      display: block;
      color: var(--muted);
      font-size: 11px;
      font-weight: 700;
    }
    .selected-meta strong {
      display: block;
      overflow: hidden;
      margin-top: 3px;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 13px;
    }
    .drop {
      position: relative;
      display: grid;
      place-items: center;
      min-height: 152px;
      border: 1.5px dashed #d9bf88;
      border-radius: 22px;
      background: linear-gradient(180deg, #fff8e8, #fffaf3);
      text-align: center;
      cursor: pointer;
    }
    .drop input {
      position: absolute;
      inset: 0;
      z-index: 3;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
      pointer-events: auto;
    }
    .drop > div {
      position: relative;
      z-index: 1;
      pointer-events: none;
    }
    .drop:hover {
      border-color: #b9791f;
      background: linear-gradient(180deg, #fff2d6, #fffaf3);
    }
    .drop:focus-visible {
      outline: 3px solid rgba(247, 201, 95, .52);
      outline-offset: 4px;
    }
    .drop strong { display: block; font-size: 18px; }
    .drop span { display: block; margin-top: 8px; color: var(--muted); font-size: 13px; }
    .path-loader {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 10px;
      align-items: end;
    }
    .path-loader .btn {
      height: 42px;
      white-space: nowrap;
    }
    .controls {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }
    .actions {
      display: flex;
      gap: 10px;
      align-items: center;
      margin-top: 4px;
    }
    .btn {
      height: 44px;
      border: 1px solid var(--line);
      border-radius: 999px;
      background: #fffdf8;
      color: var(--ink);
      padding: 0 18px;
      font-weight: 800;
      cursor: pointer;
    }
    .btn.primary {
      flex: 1;
      border-color: #d89d2f;
      background: linear-gradient(180deg, #ffde7c, var(--accent));
      box-shadow: 0 12px 24px rgba(190, 130, 22, .18);
    }
    .preview-wrap {
      display: grid;
      place-items: center;
      min-height: 658px;
      background:
        radial-gradient(circle at 50% 16%, rgba(255, 221, 124, .38), transparent 28%),
        linear-gradient(180deg, #fff9ef, #f4eadc);
    }
    .phone-card {
      width: 270px;
      padding: 14px;
      border: 1px solid #ead9b8;
      border-radius: 30px;
      background: #fffaf3;
      box-shadow: 0 22px 50px rgba(97, 65, 29, .16);
    }
    canvas {
      display: block;
      width: 242px;
      height: 333px;
      border-radius: 24px;
      background: #f4ecdd;
      box-shadow: inset 0 0 0 1px rgba(213, 192, 158, .65);
    }
    .card-caption {
      padding: 14px 6px 4px;
      text-align: center;
    }
    .card-caption strong { display: block; font-size: 18px; }
    .card-caption span { display: block; margin-top: 6px; color: var(--muted); font-size: 12px; }
    .hint {
      margin-top: 14px;
      padding: 12px 14px;
      border-radius: 16px;
      background: rgba(245, 235, 218, .72);
      color: var(--muted);
      font-size: 12px;
      line-height: 1.55;
    }
    @media (max-width: 980px) {
      .grid { grid-template-columns: 1fr; }
      .status { text-align: left; }
      .topbar { align-items: flex-start; flex-direction: column; }
      .selected-meta { grid-template-columns: repeat(2, 1fr); }
      .preview-wrap { min-height: 450px; }
    }
  </style>
</head>
<body>
  <main class="shell">
    <div class="topbar">
      <div>
        <h1>主题卡编辑器</h1>
        <p class="lede">按卡 ID 管理卡池图片，供主题图鉴、激活台、已解锁收藏展示共用。</p>
      </div>
      <div class="status" id="status">正在读取主题卡...</div>
    </div>
    <section class="grid">
      <aside class="panel">
        <div class="panel-inner">
          <div class="panel-title">
            <span>主题卡池</span>
            <button class="btn" id="reloadBtn" type="button">刷新</button>
          </div>
          <div class="card-list" id="cardList"></div>
        </div>
      </aside>
      <section class="panel">
        <div class="panel-inner form">
          <label>卡 ID
            <input id="cardIdInput" type="text" autocomplete="off" placeholder="dawn-yard-classic" />
          </label>
          <label>卡面显示名
            <input id="cardNameInput" type="text" autocomplete="off" placeholder="晨光小院·经典" />
          </label>
          <div class="selected-meta" id="selectedMeta"></div>
          <div class="drop" id="dropZone">
            <input id="fileInput" type="file" accept="image/png,image/jpeg,image/webp" />
            <div>
              <strong>点击选择或拖入主题卡图</strong>
              <span>工具会裁成 512 x 704 PNG，适配抽卡卡匣、激活台和收藏卡。</span>
            </div>
          </div>
          <div class="path-loader">
            <label>本地路径兜底
              <input id="localPathInput" type="text" autocomplete="off" placeholder="E:\\GameFactory\\card.png" />
            </label>
            <button class="btn" id="loadPathBtn" type="button">载入路径</button>
          </div>
          <div class="controls">
            <label>缩放
              <input id="zoomInput" type="range" min="0.8" max="2.2" step="0.01" value="1" />
            </label>
            <label>水平
              <input id="offsetXInput" type="range" min="-220" max="220" step="1" value="0" />
            </label>
            <label>垂直
              <input id="offsetYInput" type="range" min="-220" max="220" step="1" value="0" />
            </label>
          </div>
          <div class="actions">
            <button class="btn primary" id="saveBtn" type="button">保存并刷新 Cocos</button>
            <button class="btn" id="resetCropBtn" type="button">重置裁切</button>
          </div>
          <div class="hint">
            保存后会生成 <code>assets/resources/garden/theme-cards/&lt;cardId&gt;.png</code>，
            并更新 <code>ThemeCardAssetRegistry.ts</code>。如果内置浏览器不弹文件选择器，可以把图片完整路径粘到“本地路径兜底”。
          </div>
        </div>
      </section>
      <aside class="panel preview-wrap">
        <div>
          <div class="phone-card">
            <canvas id="previewCanvas" width="512" height="704"></canvas>
            <div class="card-caption">
              <strong id="previewTitle">主题卡名</strong>
              <span id="previewMeta">未上传</span>
            </div>
          </div>
        </div>
      </aside>
    </section>
  </main>
  <script>
    const state = {
      cards: [],
      selected: null,
      sourceImage: null,
      sourceFileName: '',
      existingImage: null,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      lastUpload: null,
    };
    const els = {
      status: document.getElementById('status'),
      cardList: document.getElementById('cardList'),
      cardId: document.getElementById('cardIdInput'),
      cardName: document.getElementById('cardNameInput'),
      selectedMeta: document.getElementById('selectedMeta'),
      file: document.getElementById('fileInput'),
      drop: document.getElementById('dropZone'),
      localPath: document.getElementById('localPathInput'),
      loadPath: document.getElementById('loadPathBtn'),
      zoom: document.getElementById('zoomInput'),
      offsetX: document.getElementById('offsetXInput'),
      offsetY: document.getElementById('offsetYInput'),
      canvas: document.getElementById('previewCanvas'),
      title: document.getElementById('previewTitle'),
      meta: document.getElementById('previewMeta'),
      save: document.getElementById('saveBtn'),
      reload: document.getElementById('reloadBtn'),
      reset: document.getElementById('resetCropBtn'),
    };
    const ctx = els.canvas.getContext('2d');

    function setStatus(text) {
      els.status.textContent = text;
    }
    function setCrop(zoom = 1, offsetX = 0, offsetY = 0) {
      state.zoom = zoom;
      state.offsetX = offsetX;
      state.offsetY = offsetY;
      els.zoom.value = String(zoom);
      els.offsetX.value = String(offsetX);
      els.offsetY.value = String(offsetY);
      renderPreview();
    }
    function getActiveImage() {
      return state.sourceImage || state.existingImage;
    }
    function renderPreview() {
      const width = els.canvas.width;
      const height = els.canvas.height;
      ctx.clearRect(0, 0, width, height);
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, '#fff5df');
      bg.addColorStop(1, '#f2e5d2');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
      const image = getActiveImage();
      if (image) {
        const scale = Math.max(width / image.width, height / image.height) * state.zoom;
        const drawW = image.width * scale;
        const drawH = image.height * scale;
        const x = (width - drawW) / 2 + state.offsetX;
        const y = (height - drawH) / 2 + state.offsetY;
        ctx.drawImage(image, x, y, drawW, drawH);
        const wash = ctx.createLinearGradient(0, 0, 0, height);
        wash.addColorStop(0, 'rgba(255,255,255,.02)');
        wash.addColorStop(1, 'rgba(84,56,24,.08)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.42)';
        roundRect(ctx, 52, 66, width - 104, height - 132, 42);
        ctx.fill();
        ctx.fillStyle = '#d6c4a6';
        ctx.beginPath();
        ctx.arc(width / 2, height / 2 - 20, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#efe2ca';
        for (let i = 0; i < 8; i += 1) {
          const a = Math.PI * 2 * i / 8;
          ctx.beginPath();
          ctx.ellipse(width / 2 + Math.cos(a) * 76, height / 2 - 20 + Math.sin(a) * 76, 28, 42, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      els.title.textContent = els.cardName.value.trim() || '主题卡名';
      els.meta.textContent = state.sourceFileName || (state.selected?.cardExists ? '已上传，可重新覆盖' : '未上传');
    }
    function roundRect(context, x, y, width, height, radius) {
      context.beginPath();
      context.moveTo(x + radius, y);
      context.arcTo(x + width, y, x + width, y + height, radius);
      context.arcTo(x + width, y + height, x, y + height, radius);
      context.arcTo(x, y + height, x, y, radius);
      context.arcTo(x, y, x + width, y, radius);
      context.closePath();
    }
    function renderSelectedMeta() {
      const card = state.selected;
      const items = [
        ['所属主题', card?.parentThemeName || card?.parentThemeId || '-'],
        ['稀有度', card?.rarity || '-'],
        ['入池关卡', card ? card.unlockPlayerLevel + '关' : '-'],
        ['抽卡权重', card ? String(card.drawWeight) : '-'],
      ];
      els.selectedMeta.innerHTML = items.map(([label, value]) =>
        '<div><span>' + escapeHtml(label) + '</span><strong>' + escapeHtml(value) + '</strong></div>'
      ).join('');
    }
    async function loadCards() {
      setStatus('正在读取主题卡...');
      const response = await fetch('/api/cards');
      const payload = await response.json();
      state.cards = payload.cards || payload.themes || [];
      renderCardList();
      if (!state.selected && state.cards[0]) {
        selectCard(state.cards[0].cardId);
      } else if (state.selected) {
        selectCard(state.selected.cardId);
      }
      const uploadedCount = state.cards.filter((card) => card.cardExists).length;
      setStatus('已读取 ' + state.cards.length + ' 张主题卡，已上传 ' + uploadedCount + ' 张');
    }
    function renderCardList() {
      els.cardList.innerHTML = '';
      state.cards.forEach((card) => {
        const button = document.createElement('button');
        button.className = 'card-item' + (state.selected?.cardId === card.cardId ? ' active' : '');
        button.type = 'button';
        button.innerHTML =
          '<strong>' + escapeHtml(card.cardName || card.name) + '</strong>' +
          '<span>' + escapeHtml(card.cardId) + ' · ' + escapeHtml(card.rarity || 'R') + ' · ' + escapeHtml(card.parentThemeName || card.parentThemeId || '') + '</span>' +
          '<span>' + card.unlockPlayerLevel + '关入池 · 权重 ' + card.drawWeight + '</span>' +
          '<span class="pill ' + (card.cardExists ? 'ready' : '') + '">' + (card.cardExists ? '已上传' : '未上传') + '</span>';
        button.addEventListener('click', () => selectCard(card.cardId));
        els.cardList.appendChild(button);
      });
    }
    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    }
    function selectCard(cardId) {
      const card = state.cards.find((entry) => entry.cardId === cardId) || { cardId, name: '' };
      state.selected = card;
      state.sourceImage = null;
      state.sourceFileName = '';
      els.cardId.value = card.cardId || '';
      els.cardName.value = card.card?.cardName || card.cardName || card.name || '';
      renderSelectedMeta();
      setCrop(1, 0, 0);
      if (card.cardExists) {
        loadExistingCard(card.cardId);
      } else {
        state.existingImage = null;
        renderPreview();
      }
      renderCardList();
    }
    function loadExistingCard(cardId) {
      state.existingImage = null;
      const image = new Image();
      image.onload = () => {
        state.existingImage = image;
        renderPreview();
      };
      image.onerror = () => {
        state.existingImage = null;
        renderPreview();
      };
      image.src = '/card/' + encodeURIComponent(cardId) + '?t=' + Date.now();
    }
    function loadImageDataUrl(dataUrl, fileName) {
      const image = new Image();
      image.onload = () => {
        state.sourceImage = image;
        state.sourceFileName = fileName;
        setCrop(1, 0, 0);
        setStatus('已载入图片：' + fileName);
      };
      image.onerror = () => setStatus('图片载入失败，请换一张图');
      image.src = dataUrl;
    }
    function loadFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => loadImageDataUrl(reader.result, file.name);
      reader.readAsDataURL(file);
    }
    async function loadLocalPath() {
      const localPath = els.localPath.value.trim();
      if (!localPath) {
        setStatus('请先填写本地图片路径');
        return;
      }
      setStatus('正在载入本地图片...');
      const response = await fetch('/api/load-local-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: localPath }),
      });
      const payload = await response.json();
      if (!payload.ok) {
        setStatus('载入失败：' + payload.error);
        return;
      }
      loadImageDataUrl(payload.imageDataUrl, payload.sourceFileName || 'local-image');
    }
    async function saveCard() {
      const cardId = els.cardId.value.trim();
      if (!cardId) {
        setStatus('请先填写卡 ID');
        return;
      }
      setStatus('正在保存主题卡...');
      renderPreview();
      const response = await fetch('/api/upload-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId,
          cardName: els.cardName.value.trim(),
          imageDataUrl: els.canvas.toDataURL('image/png'),
          sourceFileName: state.sourceFileName,
          crop: {
            zoom: state.zoom,
            offsetX: state.offsetX,
            offsetY: state.offsetY,
            outputWidth: els.canvas.width,
            outputHeight: els.canvas.height,
          },
        }),
      });
      const payload = await response.json();
      state.lastUpload = payload;
      if (!payload.ok) {
        setStatus('保存失败：' + payload.error);
        return;
      }
      const refreshOk = payload.refresh?.refreshAssets?.ok;
      setStatus(refreshOk ? '已保存并刷新 Cocos：' + cardId : '已保存，Cocos 未自动刷新');
      await loadCards();
      selectCard(cardId);
    }
    els.file.addEventListener('change', () => loadFile(els.file.files[0]));
    els.loadPath.addEventListener('click', loadLocalPath);
    els.localPath.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        loadLocalPath();
      }
    });
    els.drop.addEventListener('dragover', (event) => {
      event.preventDefault();
      els.drop.style.borderColor = '#b9791f';
    });
    els.drop.addEventListener('dragleave', () => {
      els.drop.style.borderColor = '#d9bf88';
    });
    els.drop.addEventListener('drop', (event) => {
      event.preventDefault();
      els.drop.style.borderColor = '#d9bf88';
      loadFile(event.dataTransfer.files[0]);
    });
    [els.cardId, els.cardName].forEach((input) => input.addEventListener('input', renderPreview));
    els.zoom.addEventListener('input', () => { state.zoom = Number(els.zoom.value); renderPreview(); });
    els.offsetX.addEventListener('input', () => { state.offsetX = Number(els.offsetX.value); renderPreview(); });
    els.offsetY.addEventListener('input', () => { state.offsetY = Number(els.offsetY.value); renderPreview(); });
    els.save.addEventListener('click', saveCard);
    els.reload.addEventListener('click', loadCards);
    els.reset.addEventListener('click', () => setCrop(1, 0, 0));
    window.render_game_to_text = () => JSON.stringify({
      selectedCardId: els.cardId.value,
      selectedCardName: els.cardName.value,
      selectedParentThemeId: state.selected?.parentThemeId ?? null,
      selectedRarity: state.selected?.rarity ?? null,
      selectedUnlockPlayerLevel: state.selected?.unlockPlayerLevel ?? null,
      selectedDrawWeight: state.selected?.drawWeight ?? null,
      hasSourceImage: !!state.sourceImage,
      hasExistingImage: !!state.existingImage,
      lastUploadOk: state.lastUpload?.ok ?? null,
      cardCount: state.cards.length,
      uploadedCardCount: state.cards.filter((card) => card.cardExists).length,
    });
    loadCards().catch((error) => setStatus('读取失败：' + error.message));
    renderPreview();
  </script>
</body>
</html>`;
}

async function route(req, res) {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    if (req.method === 'GET' && url.pathname === '/') {
        textResponse(res, 200, htmlPage(), 'text/html; charset=utf-8');
        return;
    }
    if (req.method === 'GET' && url.pathname === '/favicon.ico') {
        res.writeHead(204, { 'Cache-Control': 'no-store' });
        res.end();
        return;
    }
    if (req.method === 'GET' && (url.pathname === '/api/cards' || url.pathname === '/api/themes')) {
        jsonResponse(res, 200, getCardListPayload());
        return;
    }
    if (req.method === 'POST' && url.pathname === '/api/upload-card') {
        await handleUpload(req, res);
        return;
    }
    if (req.method === 'POST' && url.pathname === '/api/load-local-image') {
        await handleLoadLocalImage(req, res);
        return;
    }
    if (req.method === 'POST' && url.pathname === '/api/refresh-cocos') {
        jsonResponse(res, 200, await refreshCocosPreview());
        return;
    }
    if (req.method === 'GET' && url.pathname.startsWith('/card/')) {
        serveCardImage(decodeURIComponent(url.pathname.slice('/card/'.length)), res);
        return;
    }
    jsonResponse(res, 404, { ok: false, error: 'not found' });
}

function startServer(port = DEFAULT_PORT) {
    ensureDir(CARD_RESOURCE_DIR);
    const server = http.createServer((req, res) => {
        route(req, res).catch((error) => jsonResponse(res, 500, { ok: false, error: error.message || String(error) }));
    });
    server.listen(port, '127.0.0.1', () => {
        console.log(`Theme card editor: http://127.0.0.1:${port}`);
    });
    return server;
}

if (process.argv.includes('--smoke')) {
    ensureDir(CARD_RESOURCE_DIR);
    writeThemeCardRegistry(readCardManifest());
    console.log(JSON.stringify(getCardListPayload(), null, 2));
} else {
    startServer();
}
