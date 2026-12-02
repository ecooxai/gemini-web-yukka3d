import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * High-res Anime Face texture aligned with normalized Y height:
 * y=0 (v=1) is crown (1.620), y=1024 (v=0) is chin (1.355).
 * Eye center y=1.455 -> v = (1.455-1.355)/0.265 = 0.377 -> canvasY = (1 - 0.377)*1024 = 638
 * Nose y=1.425 -> v = 0.264 -> canvasY = 753
 * Mouth y=1.396 -> v = 0.155 -> canvasY = 865
 * Cheek blush y=1.426 -> canvasY = 750
 */
export function createFaceTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');

  // Luminous clean porcelain-peach anime skin
  const bg = ctx.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, '#fff2eb');
  bg.addColorStop(0.65, '#ffede4');
  bg.addColorStop(1, '#fce0d3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  const drawAtFront = (fn) => {
    ctx.save();
    fn(0);
    ctx.restore();
    ctx.save();
    fn(1024);
    ctx.restore();
  };

  // Soft anime rosy cheek blush below eyes
  drawAtFront((cx) => {
    for (const dir of [-1, 1]) {
      const bx = cx + dir * 92;
      const by = 735;
      const grad = ctx.createRadialGradient(bx, by, 6, bx, by, 62);
      grad.addColorStop(0, 'rgba(255, 134, 152, 0.38)');
      grad.addColorStop(0.55, 'rgba(255, 162, 178, 0.16)');
      grad.addColorStop(1, 'rgba(255, 175, 188, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx, by, 62, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate anime blush lines
      ctx.strokeStyle = 'rgba(244, 118, 138, 0.26)';
      ctx.lineWidth = 2.2;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(bx + k * 12 - 4, by + 5);
        ctx.lineTo(bx + k * 12 + 4, by - 5);
        ctx.stroke();
      }
    }
  });

  // Tiny delicate anime nose shadow dot
  drawAtFront((cx) => {
    const ng = ctx.createRadialGradient(cx, 750, 1, cx, 750, 14);
    ng.addColorStop(0, 'rgba(218, 148, 134, 0.32)');
    ng.addColorStop(1, 'rgba(218, 148, 134, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(cx, 750, 14, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cute gentle Yuuka anime mouth
  drawAtFront((cx) => {
    ctx.strokeStyle = '#c46c72';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 22, 856);
    ctx.quadraticCurveTo(cx, 868, cx + 22, 856);
    ctx.stroke();

    const lg = ctx.createRadialGradient(cx, 872, 2, cx, 872, 18);
    lg.addColorStop(0, 'rgba(248, 152, 164, 0.32)');
    lg.addColorStop(1, 'rgba(248, 152, 164, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(cx, 872, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Subtle double-eyelid crease lines above eyes
  drawAtFront((cx) => {
    ctx.strokeStyle = 'rgba(128, 86, 94, 0.45)';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 36, 558);
      ctx.quadraticCurveTo(cx + dir * 74, 538, cx + dir * 112, 560);
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Super crisp Blue Archive Yuuka Anime Eye texture.
 */
export function createEyeTexture(isRightEye = false) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  ctx.save();
  if (isRightEye) {
    ctx.translate(512, 0);
    ctx.scale(-1, 1);
  }

  // Sclera region
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(46, 238);
  ctx.bezierCurveTo(118, 92, 384, 84, 466, 224);
  ctx.bezierCurveTo(446, 386, 354, 444, 250, 444);
  ctx.bezierCurveTo(138, 444, 60, 366, 46, 238);
  ctx.closePath();
  ctx.clip();

  const scleraGrad = ctx.createLinearGradient(0, 100, 0, 440);
  scleraGrad.addColorStop(0, '#c2cee8');
  scleraGrad.addColorStop(0.26, '#f0f5ff');
  scleraGrad.addColorStop(0.62, '#ffffff');
  scleraGrad.addColorStop(1, '#f4f7ff');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Large vivid indigo-azure iris
  const ix = 258;
  const iy = 282;
  const irx = 144;
  const iry = 162;

  const irisGrad = ctx.createLinearGradient(ix, iy - iry, ix, iy + iry);
  irisGrad.addColorStop(0, '#10163d');
  irisGrad.addColorStop(0.24, '#1f3280');
  irisGrad.addColorStop(0.54, '#3d66d6');
  irisGrad.addColorStop(0.78, '#72b0ff');
  irisGrad.addColorStop(0.94, '#b8e6ff');
  irisGrad.addColorStop(1, '#e0f6ff');

  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris detail lines
  ctx.save();
  ctx.translate(ix, iy);
  for (let a = 0; a < 40; a++) {
    const ang = (a / 40) * Math.PI * 2;
    ctx.strokeStyle = a % 2 === 0 ? 'rgba(155, 212, 255, 0.25)' : 'rgba(16, 24, 74, 0.24)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 48, Math.sin(ang) * 56);
    ctx.lineTo(Math.cos(ang) * 130, Math.sin(ang) * 148);
    ctx.stroke();
  }
  ctx.restore();

  // Lower luminous cyan-lavender crescent
  const glowGrad = ctx.createRadialGradient(ix, iy + 86, 10, ix, iy + 86, 104);
  glowGrad.addColorStop(0, 'rgba(210, 246, 255, 0.92)');
  glowGrad.addColorStop(0.55, 'rgba(130, 190, 255, 0.5)');
  glowGrad.addColorStop(1, 'rgba(130, 190, 255, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.ellipse(ix, iy + 72, 108, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep pupil
  const pupGrad = ctx.createRadialGradient(ix, iy - 6, 6, ix, iy - 6, 58);
  pupGrad.addColorStop(0, '#070b22');
  pupGrad.addColorStop(0.76, '#141d4e');
  pupGrad.addColorStop(1, 'rgba(20, 29, 78, 0)');
  ctx.fillStyle = pupGrad;
  ctx.beginPath();
  ctx.ellipse(ix, iy - 4, 56, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper shadow gradient
  const topShadow = ctx.createLinearGradient(0, 100, 0, 255);
  topShadow.addColorStop(0, 'rgba(12, 16, 48, 0.88)');
  topShadow.addColorStop(0.62, 'rgba(12, 16, 48, 0.22)');
  topShadow.addColorStop(1, 'rgba(12, 16, 48, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 90, 512, 170);

  // Outer iris rim
  ctx.strokeStyle = '#151c48';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx - 2, iry - 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp glossy anime specular highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.beginPath();
  ctx.ellipse(ix - 64, iy - 66, 38, 30, -0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(ix + 64, iy + 52, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(235, 250, 255, 0.80)';
  ctx.beginPath();
  ctx.arc(ix - 42, iy + 74, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Bold winged midnight-navy upper eyelash
  ctx.fillStyle = '#121534';
  ctx.beginPath();
  ctx.moveTo(34, 244);
  ctx.bezierCurveTo(106, 72, 388, 62, 482, 218);
  ctx.lineTo(504, 196);
  ctx.bezierCurveTo(476, 248, 460, 266, 446, 276);
  ctx.bezierCurveTo(374, 134, 132, 132, 56, 262);
  ctx.closePath();
  ctx.fill();

  // Subtle lower lash line
  ctx.strokeStyle = 'rgba(28, 34, 78, 0.62)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(126, 422);
  ctx.quadraticCurveTo(256, 454, 392, 412);
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPajamaStripeTextures() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#b9d8f8';
  ctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(148, 194, 244, 0.22)';
    ctx.fillRect(x, 0, 16, 512);
  }
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillRect(x, 0, 3, 512);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 0; y < 512; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 2.2);

  const bc = makeCanvas(256, 256);
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      bctx.fillStyle = ((x + y) / 4) % 2 === 0 ? '#949494' : '#707070';
      bctx.fillRect(x, y, 2, 2);
    }
  }
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);

  return { map, bumpMap };
}

export function createCardiganKnitTextures() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f8f5ef';
  ctx.fillRect(0, 0, 512, 512);

  const bc = makeCanvas(512, 512);
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 14) {
    for (let y = 0; y < 512; y += 10) {
      ctx.strokeStyle = 'rgba(218, 212, 206, 0.36)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 2);
      ctx.lineTo(x + 7, y + 8);
      ctx.lineTo(x + 12, y + 2);
      ctx.stroke();

      bctx.strokeStyle = '#c0c0c0';
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(x + 2, y + 2);
      bctx.lineTo(x + 7, y + 8);
      bctx.lineTo(x + 12, y + 2);
      bctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4.5, 4.5);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4.5, 4.5);

  return { map, bumpMap };
}

export function createHairTextures() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#161a38');
  g.addColorStop(0.22, '#222a5a');
  g.addColorStop(0.31, '#4456a0');
  g.addColorStop(0.41, '#212856');
  g.addColorStop(0.84, '#1a1f44');
  g.addColorStop(1, '#252e64');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  for (let x = 0; x < 512; x += 3) {
    const bright = (Math.sin(x * 0.37) * 0.5 + 0.5) * 0.14;
    ctx.fillStyle = x % 6 === 0
      ? `rgba(126, 152, 236, ${bright.toFixed(3)})`
      : `rgba(10, 12, 30, ${(bright * 0.9).toFixed(3)})`;
    ctx.fillRect(x, 0, 2, 512);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bc = makeCanvas(256, 256);
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 3) {
    const v = 105 + Math.floor((Math.sin(x * 0.55) * 0.5 + 0.5) * 50);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(x, 0, 2, 256);
  }
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

export function createTabletScreenTexture() {
  const c = makeCanvas(256, 384);
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 256, 384);
  g.addColorStop(0, '#0f2342');
  g.addColorStop(0.5, '#153d70');
  g.addColorStop(1, '#102a4d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = '#52d8ff';
  ctx.fillRect(18, 22, 220, 10);
  ctx.fillStyle = 'rgba(155, 235, 255, 0.92)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('SEMINAR OS', 22, 60);

  const heights = [45, 72, 58, 92, 80, 106, 88];
  heights.forEach((h, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#5ce1ff' : '#8ec0ff';
    ctx.fillRect(24 + idx * 30, 195 - h, 20, h);
  });

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = 'rgba(170, 230, 255, 0.24)';
      ctx.fillRect(22 + col * 54, 218 + row * 36, 44, 26);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
