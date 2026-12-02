import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(ROOT, 'renders');
fs.mkdirSync(OUT, { recursive: true });

const tBuild0 = Date.now();
execSync('npm run build', { stdio: 'pipe' });
const buildMs = Date.now() - tBuild0;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;

const samples = [];
const monTimer = setInterval(() => {
  samples.push({
    memUsedMB: Math.round((os.totalmem() - os.freemem()) / 1048576),
    load1: os.loadavg()[0].toFixed(2),
  });
}, 1000);

const tTest0 = Date.now();
const browser = await chromium.launch({
  executablePath: '/opt/google/chrome-canary/chrome',
  headless: true,
  env: {
    ...process.env,
    VK_DRIVER_FILES: '/usr/share/vulkan/icd.d/intel_icd.json',
    __VK_LAYER_NV_optimus: '',
  },
  args: [
    '--headless=new',
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
    '--enable-features=Vulkan',
    '--use-angle=gl-egl',
    '--no-sandbox',
  ],
});

const consoleErrors = [];
const page = await browser.newPage({ viewport: { width: 1020, height: 1280 } });
page.on('pageerror', (e) => consoleErrors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});

// 1. Default WebGPU render + 6-view capture
await page.goto(`${baseUrl}?static=1`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__RENDER_READY__ !== undefined, { timeout: 12000 });
const defaultInit = await page.evaluate(() => ({
  state: window.__RENDER_READY__,
  canvasW: document.getElementById('viewport').width,
  canvasH: document.getElementById('viewport').height,
  cssW: document.getElementById('viewport').style.width,
  cssH: document.getElementById('viewport').style.height,
  modelName: document.getElementById('model-badge').textContent,
  iterText: document.getElementById('iter-badge').textContent,
  scoreText: document.getElementById('score-badge').textContent,
}));

const views = ['front', 'right', 'back', 'left', 'threequarter', 'face'];
const shell = page.locator('#canvas-shell');

for (const v of views) {
  await page.evaluate((viewName) => window.__SET_VIEW__(viewName), v);
  await page.waitForTimeout(140);
  await shell.screenshot({ path: path.join(OUT, `${v}.png`) });
}

// 2. Verify Settings UI: WebGL switch, resolution & orientation, and <900px half-width CSS rule
await page.click('#settings-toggle');
await page.selectOption('#backend-select', 'webgl');
await page.waitForFunction(() => window.__RENDER_READY__?.backend === 'WebGL 2', { timeout: 8000 });
const webglCheck = await page.evaluate(() => window.__RENDER_READY__.backend);

await page.selectOption('#resolution-select', '1080');
await page.selectOption('#orientation-select', 'landscape');
const res1080Land = await page.evaluate(() => ({
  w: document.getElementById('viewport').width,
  h: document.getElementById('viewport').height,
  cssW: document.getElementById('viewport').style.width,
  cssH: document.getElementById('viewport').style.height,
}));

await page.selectOption('#resolution-select', 'default');
await page.selectOption('#orientation-select', 'vertical');
await page.setViewportSize({ width: 760, height: 900 });
await page.waitForTimeout(100);
const mobileCss = await page.evaluate(() => ({
  cssW: document.getElementById('viewport').style.width,
  cssH: document.getElementById('viewport').style.height,
}));

// 3. Verify WebGPU-unavailable prompt modal (NEVER auto-falls back!)
const promptPage = await browser.newPage({ viewport: { width: 1020, height: 1280 } });
await promptPage.addInitScript(() => {
  Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true });
});
await promptPage.goto(`${baseUrl}?static=1`, { waitUntil: 'networkidle' });
await promptPage.waitForFunction(() => window.__RENDER_READY__ !== undefined, { timeout: 8000 });
const fallbackPromptCheck = await promptPage.evaluate(() => ({
  backend: window.__RENDER_READY__.backend,
  modalVisible: !document.getElementById('webgpu-modal').classList.contains('hidden'),
}));
await promptPage.click('#btn-fallback-webgl');
await promptPage.waitForFunction(() => window.__RENDER_READY__?.backend === 'WebGL 2', { timeout: 8000 });
const afterClickWebgl = await promptPage.evaluate(() => window.__RENDER_READY__.backend);

// 4. Compose 3x2 contact sheet
const sheetPage = await browser.newPage({ viewport: { width: 1350, height: 1200 } });
await sheetPage.setContent('<canvas id="sheet" width="1350" height="1200"></canvas>');
const viewDataUrls = {};
for (const v of views) {
  const buf = fs.readFileSync(path.join(OUT, `${v}.png`));
  viewDataUrls[v] = 'data:image/png;base64,' + buf.toString('base64');
}
await sheetPage.evaluate(async (imgs) => {
  const canvas = document.getElementById('sheet');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d8ecfc';
  ctx.fillRect(0, 0, 1350, 1200);
  const order = ['front', 'right', 'back', 'left', 'threequarter', 'face'];
  for (let i = 0; i < order.length; i++) {
    const k = order[i];
    const img = new Image();
    img.src = imgs[k];
    await new Promise((r) => (img.onload = r));
    const col = i % 3;
    const row = Math.floor(i / 3);
    ctx.drawImage(img, col * 450, row * 600, 450, 600);
    ctx.fillStyle = 'rgba(15, 30, 58, 0.72)';
    ctx.fillRect(col * 450 + 8, row * 600 + 8, 120, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(k.toUpperCase(), col * 450 + 16, row * 600 + 26);
  }
}, viewDataUrls);
await sheetPage.locator('#sheet').screenshot({ path: path.join(OUT, 'sheet.png') });

await browser.close();
server.close();
clearInterval(monTimer);

console.log(JSON.stringify({
  buildMs,
  testMs: Date.now() - tTest0,
  defaultInit,
  webglCheck,
  res1080Land,
  mobileCss,
  fallbackPromptCheck,
  afterClickWebgl,
  consoleErrors,
  lastSample: samples[samples.length - 1] || null,
}, null, 2));
