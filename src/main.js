import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildYuukaCharacter } from './buildYuuka.js';
import { BUILD_META } from './meta.js';

const RESOLUTION_MAP = {
  default: { vertical: [900, 1200], landscape: [1200, 900] },
  '480':   { vertical: [480, 640],  landscape: [640, 480] },
  '1080':  { vertical: [1080, 1920], landscape: [1920, 1080] },
  '1280':  { vertical: [720, 1280], landscape: [1280, 720] },
  '2k':    { vertical: [1440, 2560], landscape: [2560, 1440] },
  '4k':    { vertical: [2160, 3840], landscape: [3840, 2160] },
};

const CAMERA_VIEWS = {
  front:        { pos: [0.0, 1.02, 2.72],  target: [0.0, 0.92, 0.0] },
  right:        { pos: [2.72, 1.02, 0.0],  target: [0.0, 0.92, 0.0] },
  back:         { pos: [0.0, 1.02, -2.72], target: [0.0, 0.92, 0.0] },
  left:         { pos: [-2.72, 1.02, 0.0], target: [0.0, 0.92, 0.0] },
  threequarter: { pos: [1.50, 1.08, 2.25], target: [0.0, 0.92, 0.0] },
  face:         { pos: [0.0, 1.48, 0.68],  target: [0.0, 1.47, 0.0] },
};

const params = new URLSearchParams(window.location.search);
const isStaticMode = params.get('static') === '1';
const isCleanCapture = params.get('clean') === '1';
const initialView = CAMERA_VIEWS[params.get('view')] ? params.get('view') : 'front';
const devBackendOverride = params.get('devBackend');

if (isCleanCapture) {
  document.body.classList.add('capture-clean');
}

let canvasEl = document.getElementById('viewport');
const modelBadge = document.getElementById('model-badge');
const iterBadge = document.getElementById('iter-badge');
const scoreBadge = document.getElementById('score-badge');
const renderStats = document.getElementById('render-stats');
const settingsToggle = document.getElementById('settings-toggle');
const settingsPanel = document.getElementById('settings-panel');
const settingsClose = document.getElementById('settings-close');
const backendSelect = document.getElementById('backend-select');
const resolutionSelect = document.getElementById('resolution-select');
const orientationSelect = document.getElementById('orientation-select');
const webgpuModal = document.getElementById('webgpu-modal');
const webgpuErrorMsg = document.getElementById('webgpu-error-msg');
const btnFallbackWebgl = document.getElementById('btn-fallback-webgl');
const btnRetryWebgpu = document.getElementById('btn-retry-webgpu');

modelBadge.textContent = BUILD_META.modelName;
iterBadge.textContent = `Iter ${BUILD_META.iteration} / ${BUILD_META.maxIterations}`;
scoreBadge.textContent = `Score: ${BUILD_META.score}/100`;

let currentBackend = devBackendOverride === 'webgl' ? 'webgl' : 'webgpu';
let currentResKey = params.get('res') && RESOLUTION_MAP[params.get('res')] ? params.get('res') : 'default';
let currentOrientation = params.get('orient') === 'landscape' ? 'landscape' : 'vertical';
let activeBackendLabel = 'initializing';

backendSelect.value = currentBackend;
resolutionSelect.value = currentResKey;
orientationSelect.value = currentOrientation;

// --- Scene with Soft Light-Blue Studio Backdrop ---
const scene = new THREE.Scene();
// Soft 3A light-blue studio gradient backdrop (WebGPU + WebGL identical)
const bgCanvas = document.createElement('canvas');
bgCanvas.width = 32;
bgCanvas.height = 512;
const bgCtx = bgCanvas.getContext('2d');
const bgGrad = bgCtx.createLinearGradient(0, 0, 0, 512);
bgGrad.addColorStop(0.0, '#b5d8f8');
bgGrad.addColorStop(0.45, '#d2e9fc');
bgGrad.addColorStop(0.80, '#e6f3ff');
bgGrad.addColorStop(1.0, '#d8ecfc');
bgCtx.fillStyle = bgGrad;
bgCtx.fillRect(0, 0, 32, 512);
const bgTex = new THREE.CanvasTexture(bgCanvas);
bgTex.colorSpace = THREE.SRGBColorSpace;
scene.background = bgTex;
scene.fog = new THREE.Fog(0xd4ebfc, 6.5, 14.5);

const camera = new THREE.PerspectiveCamera(35, 900 / 1200, 0.05, 50);

// 3A Anime Studio Lighting Rig (luminous soft skin, clean shadows, crisp sky rim)
const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0xffe8dc, 1.45);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.55);
keyLight.position.set(1.6, 3.0, 2.9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 10;
keyLight.shadow.camera.left = -1.2;
keyLight.shadow.camera.right = 1.2;
keyLight.shadow.camera.top = 2.2;
keyLight.shadow.camera.bottom = -0.3;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xfff0ea, 0.95);
fillLight.position.set(-2.2, 1.6, 2.0);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0x9edbff, 1.25);
rimLight.position.set(-0.5, 2.3, -2.5);
scene.add(rimLight);

const backFill = new THREE.DirectionalLight(0xdceeff, 0.65);
backFill.position.set(1.5, 1.4, -2.2);
scene.add(backFill);

// Soft studio floor disc with subtle gradient ring
const floorGeom = new THREE.CircleGeometry(2.6, 64);
floorGeom.rotateX(-Math.PI / 2);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0xd9edfd,
  roughness: 0.92,
  metalness: 0.0,
});
const floorMesh = new THREE.Mesh(floorGeom, floorMat);
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// Subtle studio pedestal ring on floor
const ringGeom = new THREE.RingGeometry(0.36, 0.385, 64);
ringGeom.rotateX(-Math.PI / 2);
const ringMat = new THREE.MeshBasicMaterial({
  color: 0x8cc8f8,
  transparent: true,
  opacity: 0.45,
});
const ringMesh = new THREE.Mesh(ringGeom, ringMat);
ringMesh.position.y = 0.0015;
scene.add(ringMesh);

// Build Character
const character = buildYuukaCharacter();
scene.add(character.root);

let renderer = null;
let controls = null;
let animFrameId = null;

function applyCameraView(viewName) {
  const preset = CAMERA_VIEWS[viewName] || CAMERA_VIEWS.front;
  camera.position.set(...preset.pos);
  if (controls) {
    controls.target.set(...preset.target);
    controls.update();
  } else {
    camera.lookAt(...preset.target);
  }
  document.querySelectorAll('#view-pills .pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
}

function getRenderDimensions() {
  const preset = RESOLUTION_MAP[currentResKey] || RESOLUTION_MAP.default;
  const [w, h] = preset[currentOrientation] || preset.vertical;
  return { width: w, height: h };
}

function applyCanvasSizing() {
  const { width, height } = getRenderDimensions();
  const halfScale = window.innerWidth < 900 ? 0.5 : 1.0;
  const cssW = Math.round(width * halfScale);
  const cssH = Math.round(height * halfScale);

  if (renderer) {
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
  } else {
    canvasEl.width = width;
    canvasEl.height = height;
  }

  canvasEl.style.width = `${cssW}px`;
  canvasEl.style.height = `${cssH}px`;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderStats.textContent = `Backend: ${activeBackendLabel} | Render: ${width}×${height} | CSS: ${cssW}×${cssH}`;
}

async function initRenderer(preferredBackend) {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  if (controls) {
    try { controls.dispose(); } catch {}
    controls = null;
  }
  if (renderer) {
    try { renderer.dispose(); } catch {}
    renderer = null;
    const freshCanvas = document.createElement('canvas');
    freshCanvas.id = 'viewport';
    canvasEl.replaceWith(freshCanvas);
    canvasEl = freshCanvas;
  }
  webgpuModal.classList.add('hidden');

  const { width, height } = getRenderDimensions();

  if (preferredBackend === 'webgpu') {
    try {
      if (!navigator.gpu) {
        throw new Error('navigator.gpu is not available in this browser.');
      }
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        throw new Error('No WebGPU GPU adapter was returned by the browser.');
      }
      const { WebGPURenderer } = await import('three/webgpu');
      const gpuRenderer = new WebGPURenderer({
        canvas: canvasEl,
        antialias: true,
        alpha: false,
      });
      await gpuRenderer.init();
      gpuRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      gpuRenderer.toneMappingExposure = 1.12;
      gpuRenderer.shadowMap.enabled = true;
      renderer = gpuRenderer;
      activeBackendLabel = 'WebGPU';
      currentBackend = 'webgpu';
      backendSelect.value = 'webgpu';
    } catch (err) {
      activeBackendLabel = 'WebGPU Failed';
      webgpuErrorMsg.textContent = `${err.message || err} Would you like to fall back to WebGL 2?`;
      webgpuModal.classList.remove('hidden');
      applyCanvasSizing();
      window.__RENDER_READY__ = { ready: false, backend: 'webgpu-prompt', error: String(err) };
      return;
    }
  } else {
    const glRenderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    glRenderer.toneMappingExposure = 1.12;
    glRenderer.shadowMap.enabled = true;
    glRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer = glRenderer;
    activeBackendLabel = 'WebGL 2';
    currentBackend = 'webgl';
    backendSelect.value = 'webgl';
  }

  if (!controls) {
    controls = new OrbitControls(camera, canvasEl);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 0.45;
    controls.maxDistance = 6.5;
  }

  applyCanvasSizing();
  applyCameraView(initialView);

  if (!isStaticMode) {
    character.update(0);
  }
  renderer.render(scene, camera);
  window.__RENDER_READY__ = { ready: true, backend: activeBackendLabel, width, height };

  const clock = new THREE.Clock();
  const loop = () => {
    animFrameId = requestAnimationFrame(loop);
    if (!isStaticMode) {
      character.update(clock.getElapsedTime());
    }
    controls.update();
    renderer.render(scene, camera);
  };
  loop();
}

settingsToggle.addEventListener('click', () => settingsPanel.classList.toggle('hidden'));
settingsClose.addEventListener('click', () => settingsPanel.classList.add('hidden'));

document.querySelectorAll('#view-pills .pill').forEach((btn) => {
  btn.addEventListener('click', () => applyCameraView(btn.dataset.view));
});

backendSelect.addEventListener('change', () => initRenderer(backendSelect.value));
resolutionSelect.addEventListener('change', () => {
  currentResKey = resolutionSelect.value;
  applyCanvasSizing();
});
orientationSelect.addEventListener('change', () => {
  currentOrientation = orientationSelect.value;
  applyCanvasSizing();
});

btnFallbackWebgl.addEventListener('click', () => initRenderer('webgl'));
btnRetryWebgpu.addEventListener('click', () => initRenderer('webgpu'));
window.addEventListener('resize', applyCanvasSizing);

window.__SET_VIEW__ = (viewName) => {
  applyCameraView(viewName);
  if (renderer) renderer.render(scene, camera);
};

window.__SET_ORBIT__ = (angleRad, camY, dist, targetY, width, height, animTime = 0) => {
  if (width && height && renderer) {
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    canvasEl.style.width = width + 'px';
    canvasEl.style.height = height + 'px';
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  character.update(animTime);
  camera.position.set(Math.sin(angleRad) * dist, camY, Math.cos(angleRad) * dist);
  if (controls) {
    controls.target.set(0, targetY, 0);
    controls.update();
  } else {
    camera.lookAt(0, targetY, 0);
  }
  if (renderer) renderer.render(scene, camera);
};

initRenderer(currentBackend);
