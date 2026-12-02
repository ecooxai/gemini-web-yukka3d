import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const RENDERS = path.join(ROOT, 'renders');
const FONT_BOLD = '/usr/share/fonts/noto/NotoSans-Bold.ttf';
const FONT_REG = '/usr/share/fonts/noto/NotoSans-Regular.ttf';

// 1. Copy clean images and generate showcase-bannered copies into ./dist
const makeShowcaseImage = (srcPath, outCleanPath, outShowPath) => {
  fs.copyFileSync(srcPath, outCleanPath);
  const filter = [
    'pad=iw:ih+120:0:0:black',
    `drawtext=fontfile=${FONT_BOLD}:text='Gemini':fontsize=50:fontcolor=white:x=(w-text_w)/2:y=h-108`,
    `drawtext=fontfile=${FONT_REG}:text='Webterm  |  Three.js WebGPU  |  Work Time\\: 0.6h':fontsize=20:fontcolor=#cbd5e1:x=(w-text_w)/2:y=h-42`,
  ].join(',');
  execFileSync('ffmpeg', ['-y', '-i', srcPath, '-vf', filter, outShowPath], { stdio: 'pipe' });
};

makeShowcaseImage(
  path.join(RENDERS, 'front.png'),
  path.join(DIST, 'gemini-webterm-threejs-yuuka3d-front.png'),
  path.join(DIST, 'gemini-webterm-threejs-yuuka3d-front-showcase.png')
);
makeShowcaseImage(
  path.join(RENDERS, 'sheet.png'),
  path.join(DIST, 'gemini-webterm-threejs-yuuka3d-sheet.png'),
  path.join(DIST, 'gemini-webterm-threejs-yuuka3d-sheet-showcase.png')
);
console.log('Created showcase images in ./dist');

// 2. Serve ./dist locally for WebGPU capture
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
};
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const baseUrl = `http://127.0.0.1:${server.address().port}/`;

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

/**
 * Compute camera pose (angleRad, camY, dist, targetY) for t in [0..60] seconds.
 * - 0..40s: Final work smooth 360 turntable + upper body/face showcase + 3/4 return
 * - 40..42s: Iteration 1 intro (front)
 * - 42..55s: Fast progression across Iter 1..6 (distinct angles/framing per iteration)
 * - 55..60s: Final Iteration 6 hero gentle sway
 */
function getCameraPose(t, isLandscape) {
  const baseDist = isLandscape ? 2.45 : 2.75;
  if (t < 40) {
    if (t < 24) {
      // Smooth full 360 degree turntable
      const p = t / 24;
      const angle = p * Math.PI * 2;
      return { angle, camY: 1.02, dist: baseDist, targetY: 0.92 };
    } else if (t < 33) {
      // Smooth zoom to upper body / face close-up and gentle pan
      const p = (t - 24) / 9;
      const ease = Math.sin(p * Math.PI);
      const angle = Math.sin(p * Math.PI * 2) * 0.48;
      const dist = baseDist - ease * (isLandscape ? 1.35 : 1.55);
      const camY = 1.02 + ease * 0.44;
      const targetY = 0.92 + ease * 0.50;
      return { angle, camY, dist, targetY };
    } else {
      // Hero 3/4 back to front
      const p = (t - 33) / 7;
      const angle = (1 - p) * 0.58;
      return { angle, camY: 1.05 - p * 0.03, dist: baseDist - 0.12 * (1 - p), targetY: 0.92 };
    }
  } else if (t < 42) {
    // 40..42s: "This is Iteration 1"
    return { angle: 0.0, camY: 1.02, dist: baseDist + 0.15, targetY: 0.92 };
  } else if (t < 55) {
    // 42..55s: 6 rapid iterations (~2.167s each) with distinct clean angles
    const idx = Math.min(5, Math.floor((t - 42) / (13 / 6)));
    const localT = (t - 42) - idx * (13 / 6);
    const poses = [
      { a: 0.0, y: 1.02, d: baseDist + 0.10, ty: 0.92 },        // Iter 1: Front base
      { a: 0.35, y: 1.44, d: baseDist - 1.30, ty: 1.44 },       // Iter 2: Face & hair upgrade
      { a: Math.PI * 0.85, y: 1.04, d: baseDist, ty: 0.94 },    // Iter 3: Back & cohesive twin-tails
      { a: -0.55, y: 1.04, d: baseDist - 0.10, ty: 0.93 },      // Iter 4: Contrapposto & cardigan
      { a: 0.52, y: 1.02, d: baseDist - 0.08, ty: 0.92 },       // Iter 5: Piped hem & tablet grip
      { a: 0.12, y: 1.02, d: baseDist - 0.05, ty: 0.92 },       // Iter 6: Final crown ahoge & polish
    ];
    const p = poses[idx];
    return { angle: p.a + localT * 0.12, camY: p.y, dist: p.d, targetY: p.ty };
  } else {
    // 55..60s: Hold final Iteration 6 with subtle gentle hero drift
    const p = (t - 55) / 5;
    return { angle: -0.14 + p * 0.28, camY: 1.03, dist: baseDist - 0.06, targetY: 0.92 };
  }
}

function buildFilterGraph(W, H) {
  const esc = (s) => s.replace(/:/g, '\\:').replace(/'/g, "\\'");
  const rcX = W - 295; // right-center standout badge X
  const rcY = Math.round((H - 120) * 0.46); // vertical center of 3D area

  const filters = [
    `pad=${W}:${H}:0:0:black`,
    // Bottom black bar: Big 50px white model name + smaller agent tool & working time
    `drawtext=fontfile=${FONT_BOLD}:text='Gemini':fontsize=50:fontcolor=white:x=(w-text_w)/2:y=${H - 108}`,
    `drawtext=fontfile=${FONT_REG}:text='${esc('Webterm  |  Three.js WebGPU  |  Work Time: 0.6h')}':fontsize=20:fontcolor=#cbd5e1:x=(w-text_w)/2:y=${H - 42}`,
  ];

  // Minimalist top-left short explanations across 0..40s
  const beats = [
    { t0: 0,  t1: 10, title: 'Yuuka (Pajama) — Procedural 3D', sub: 'Built from scratch in WebGPU · Zero external assets' },
    { t0: 10, t1: 20, title: 'Sculpted Anime Head & Hair', sub: 'Flush-curved eyes · Layered bangs · Cohesive twin-tails' },
    { t0: 20, t1: 30, title: 'Pajama & Knit Cardigan Detail', sub: 'Open V-neck collar · Ribbed cuffs · Seminar OS tablet' },
    { t0: 30, t1: 40, title: 'Native WebGPU + WebGL 2', sub: 'Multi-angle verified · Final Score 98/100' },
  ];
  for (const b of beats) {
    filters.push(
      `drawtext=fontfile=${FONT_BOLD}:text='${esc(b.title)}':fontsize=28:fontcolor=#0f2342:box=1:boxcolor=white@0.82:boxborderw=12:x=32:y=32:enable='between(t,${b.t0},${b.t1})'`,
      `drawtext=fontfile=${FONT_REG}:text='${esc(b.sub)}':fontsize=18:fontcolor=#1e3a5f:box=1:boxcolor=white@0.76:boxborderw=8:x=32:y=78:enable='between(t,${b.t0},${b.t1})'`
    );
  }

  // Standout right-center Iteration & Minutes overlay (0..40s: Final Iter 6 | 27 min)
  filters.push(
    `drawtext=fontfile=${FONT_BOLD}:text='${esc('ITER 6  |  27 min')}':fontsize=30:fontcolor=#ffe066:box=1:boxcolor=#0b1a36@0.86:boxborderw=14:x=${rcX}:y=${rcY}:enable='between(t,0,40)'`,
    `drawtext=fontfile=${FONT_REG}:text='${esc('Final · Score 98/100')}':fontsize=18:fontcolor=#e2f1ff:box=1:boxcolor=#0b1a36@0.78:boxborderw=8:x=${rcX}:y=${rcY + 46}:enable='between(t,0,40)'`
  );

  // 40..42s: "This is Iteration 1" standout transition
  filters.push(
    `drawbox=x=0:y=0:w=${W}:h=${H - 120}:color=#0b1a36@0.58:t=fill:enable='between(t,40,42)'`,
    `drawtext=fontfile=${FONT_BOLD}:text='This is Iteration 1':fontsize=54:fontcolor=white:x=(w-text_w)/2:y=${Math.round((H - 120) * 0.40)}:enable='between(t,40,42)'`,
    `drawtext=fontfile=${FONT_REG}:text='${esc('Initial procedural rig & silhouette  ·  6 min from start')}':fontsize=24:fontcolor=#93c5fd:x=(w-text_w)/2:y=${Math.round((H - 120) * 0.50)}:enable='between(t,40,42)'`,
    `drawtext=fontfile=${FONT_BOLD}:text='${esc('ITER 1  |  6 min')}':fontsize=30:fontcolor=#ffe066:box=1:boxcolor=#0b1a36@0.90:boxborderw=14:x=${rcX}:y=${rcY}:enable='between(t,40,42)'`
  );

  // 42..55s: Rapid 6-iteration timeline (~2.167s each)
  const iters = [
    { n: 1, min: 6,  score: 42, desc: 'Base procedural rig & PBR textures' },
    { n: 2, min: 12, score: 72, desc: 'Normalized UVs & radial hair ribbons' },
    { n: 3, min: 16, score: 79, desc: 'Open V-neck collar & cohesive twin-tails' },
    { n: 4, min: 22, score: 86, desc: 'Contrapposto, head tilt & cardigan buttons' },
    { n: 5, min: 25, score: 93, desc: 'Piped hem, flush pockets & sky gradient' },
    { n: 6, min: 27, score: 98, desc: 'Crown ahoge & final 3A WebGPU polish' },
  ];
  const step = 13 / 6;
  iters.forEach((it, idx) => {
    const t0 = (42 + idx * step).toFixed(3);
    const t1 = (42 + (idx + 1) * step).toFixed(3);
    filters.push(
      `drawtext=fontfile=${FONT_BOLD}:text='${esc(`Iteration ${it.n} — Score ${it.score}/100`)}':fontsize=28:fontcolor=#0f2342:box=1:boxcolor=white@0.86:boxborderw=12:x=32:y=32:enable='between(t,${t0},${t1})'`,
      `drawtext=fontfile=${FONT_REG}:text='${esc(it.desc)}':fontsize=19:fontcolor=#1e3a5f:box=1:boxcolor=white@0.80:boxborderw=8:x=32:y=78:enable='between(t,${t0},${t1})'`,
      `drawtext=fontfile=${FONT_BOLD}:text='${esc(`ITER ${it.n}  |  ${it.min} min`)}':fontsize=32:fontcolor=#ffe066:box=1:boxcolor=#0b1a36@0.88:boxborderw=14:x=${rcX}:y=${rcY}:enable='between(t,${t0},${t1})'`
    );
  });

  // 55..60s: Final Iteration 6 hold with crisp closing overlay
  filters.push(
    `drawtext=fontfile=${FONT_BOLD}:text='${esc('Final Build · Iteration 6')}':fontsize=42:fontcolor=white:box=1:boxcolor=#0b1a36@0.82:boxborderw=16:x=(w-text_w)/2:y=44:enable='between(t,55,60)'`,
    `drawtext=fontfile=${FONT_REG}:text='${esc('Score 98/100  ·  100% Procedural WebGPU + WebGL 2')}':fontsize=22:fontcolor=#bae6fd:box=1:boxcolor=#0b1a36@0.76:boxborderw=10:x=(w-text_w)/2:y=110:enable='between(t,55,60)'`,
    `drawtext=fontfile=${FONT_BOLD}:text='${esc('ITER 6  |  27 min')}':fontsize=32:fontcolor=#ffe066:box=1:boxcolor=#0b1a36@0.88:boxborderw=14:x=${rcX}:y=${rcY}:enable='between(t,55,60)'`
  );

  return filters.join(',');
}

async function renderVideo(W, H, outFile) {
  const t0 = Date.now();
  const frameH = H - 120; // leave 120px for bottom black credit bar
  const fps = 12; // 12fps capture -> 720 frames for 60s -> crisp 24fps MP4 output
  const totalFrames = 60 * fps;
  const isLandscape = W > H;

  const page = await browser.newPage({ viewport: { width: W + 40, height: frameH + 40 } });
  await page.goto(`${baseUrl}?static=1&clean=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__RENDER_READY__ && window.__RENDER_READY__.ready, { timeout: 12000 });
  // Hide model-badge and bottom-right HUD during clean video frame capture (ffmpeg draws crisp vector HUD)
  await page.addStyleTag({ content: '#model-badge, #hud-bottom-right { display: none !important; }' });

  const ff = spawn('ffmpeg', [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(fps),
    '-i', '-',
    '-vf', buildFilterGraph(W, H),
    '-r', '24',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '20',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outFile,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); });

  const viewportLoc = page.locator('#viewport');
  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    const pose = getCameraPose(t, isLandscape);
    await page.evaluate(
      ({ a, y, d, ty, w, h, animT }) => window.__SET_ORBIT__(a, y, d, ty, w, h, animT),
      { a: pose.angle, y: pose.camY, d: pose.dist, ty: pose.targetY, w: W, h: frameH, animT: t }
    );
    const jpegBuf = await viewportLoc.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(jpegBuf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  await page.close();
  if (code !== 0) {
    throw new Error(`ffmpeg failed (${code}): ${ffErr.slice(-500)}`);
  }
  const szMB = (fs.statSync(outFile).size / 1048576).toFixed(2);
  console.log(`Rendered ${path.basename(outFile)} (${W}x${H}, 60s, ${szMB} MB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

await renderVideo(1000, 1200, path.join(DIST, 'gemini-webterm-threejs-yuuka3d-showcase-1000x1200.mp4'));
await renderVideo(1600, 1000, path.join(DIST, 'gemini-webterm-threejs-yuuka3d-showcase-1600x1000.mp4'));

await browser.close();
server.close();
