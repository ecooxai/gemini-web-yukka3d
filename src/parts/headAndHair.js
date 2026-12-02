import * as THREE from 'three';
import {
  createLoftedMesh,
  createRibbonStrand,
  createOpenGarmentMesh,
} from '../geometryUtils.js';

export function buildHeadAndHair(mats, addShadowMesh) {
  const container = new THREE.Group();
  container.name = 'HeadAndHairContainer';

  const neckRings = [
    { y: 1.255, rx: 0.040, rz: 0.038, cz: -0.004 },
    { y: 1.308, rx: 0.032, rz: 0.032, cz: -0.002 },
    { y: 1.372, rx: 0.034, rz: 0.035, cz: 0.000 },
  ];
  addShadowMesh(createLoftedMesh(neckRings, { radialSegments: 24 }), mats.skinMat, container);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.34, 0);
  headPivot.rotation.set(0.015, 0.04, -0.038);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, -1.34, 0);
  headPivot.add(headGroup);

  const headRings = [
    { y: 1.355, rx: 0.016, rz: 0.016, cz: 0.022 },
    { y: 1.372, rx: 0.050, rz: 0.058, cz: 0.014 },
    { y: 1.400, rx: 0.078, rz: 0.084, cz: 0.008 },
    { y: 1.434, rx: 0.093, rz: 0.096, cz: 0.004 },
    { y: 1.470, rx: 0.098, rz: 0.100, cz: 0.001 },
    { y: 1.512, rx: 0.098, rz: 0.102, cz: -0.003 },
    { y: 1.558, rx: 0.092, rz: 0.098, cz: -0.007 },
    { y: 1.596, rx: 0.070, rz: 0.076, cz: -0.009 },
    { y: 1.620, rx: 0.028, rz: 0.032, cz: -0.009 },
  ].map((r) => ({
    ...r,
    shapeFn: (theta, x, y, z) => {
      const frontFactor = Math.max(0, Math.cos(theta));
      const noseH = Math.exp(-Math.pow((y - 1.425) / 0.015, 2));
      const noseW = Math.pow(frontFactor, 20);
      const nosePush = noseH * noseW * 0.011;
      const faceFlat = Math.pow(frontFactor, 4) * 0.005;
      return { x, y, z: z - faceFlat + nosePush };
    },
  }));
  addShadowMesh(createLoftedMesh(headRings, { radialSegments: 52 }), mats.faceMat, headGroup);

  for (const side of [-1, 1]) {
    const earGeom = new THREE.SphereGeometry(0.017, 14, 12);
    earGeom.scale(0.42, 1.12, 0.70);
    const ear = addShadowMesh(earGeom, mats.skinMat, headGroup);
    ear.position.set(side * 0.097, 1.452, -0.008);
    ear.rotation.y = side * 0.25;
  }

  const createCurvedEye = (side) => {
    const geom = new THREE.PlaneGeometry(0.055, 0.055, 16, 16);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = -(px * px) * 5.6 - (py * py) * 3.8;
      pos.setZ(i, pz);
    }
    geom.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: side < 0 ? mats.eyeTexR : mats.eyeTexL,
      transparent: true,
      alphaTest: 0.03,
      roughness: 0.12,
      metalness: 0.0,
      depthWrite: false,
    });
    const eye = new THREE.Mesh(geom, mat);
    eye.position.set(side * 0.038, 1.456, 0.0896);
    eye.rotation.y = side * 0.27;
    eye.rotation.x = 0.03;
    return eye;
  };
  headGroup.add(createCurvedEye(-1));
  headGroup.add(createCurvedEye(1));

  const browMat = new THREE.MeshStandardMaterial({ color: 0x1c224a, roughness: 0.55 });
  for (const side of [-1, 1]) {
    const browPts = [
      new THREE.Vector3(side * 0.016, 1.490, 0.0948),
      new THREE.Vector3(side * 0.037, 1.494, 0.0920),
      new THREE.Vector3(side * 0.058, 1.487, 0.0805),
    ];
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(browPts), 12, 0.0020, 6, false), browMat));
  }

  // HAIR
  const hairGroup = new THREE.Group();
  const headCenter = new THREE.Vector3(0, 1.49, -0.006);

  const capRings = [
    { y: 1.380, rx: 0.088, rz: 0.092, cz: -0.020, openHalfAngle: 1.24 },
    { y: 1.434, rx: 0.104, rz: 0.108, cz: -0.014, openHalfAngle: 1.10 },
    { y: 1.492, rx: 0.110, rz: 0.113, cz: -0.009, openHalfAngle: 0.85 },
    { y: 1.545, rx: 0.107, rz: 0.110, cz: -0.007, openHalfAngle: 0.02 },
    { y: 1.592, rx: 0.090, rz: 0.095, cz: -0.007, openHalfAngle: 0.01 },
    { y: 1.628, rx: 0.044, rz: 0.048, cz: -0.007, openHalfAngle: 0.01 },
  ];
  addShadowMesh(
    createOpenGarmentMesh(capRings, { arcSegments: 44, thickness: 0.011, uvScaleU: 2.0, uvScaleV: 1.2 }),
    mats.hairMat,
    hairGroup
  );

  const topDome = new THREE.SphereGeometry(0.108, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.50);
  topDome.scale(0.99, 0.95, 1.04);
  const topDomeMesh = addShadowMesh(topDome, mats.hairMat, hairGroup);
  topDomeMesh.position.set(0, 1.528, -0.007);

  // Subtle lively anime crown ahoge wisp
  const ahogePts = [
    new THREE.Vector3(0.002, 1.622, -0.006),
    new THREE.Vector3(0.014, 1.648, 0.002),
    new THREE.Vector3(0.036, 1.652, 0.006),
    new THREE.Vector3(0.052, 1.636, 0.004),
  ];
  addShadowMesh(createRibbonStrand(ahogePts, {
    segments: 14, radialSegments: 6, widthStart: 0.008, widthMid: 0.006, widthEnd: 0.0012,
    thicknessRatio: 0.45, initialNormal: new THREE.Vector3(0, 0, 1),
  }), mats.hairMat, hairGroup);

  // Layered Front Bangs + wispy outer accents
  const bangConfigs = [
    { x0: 0.000,  x1: 0.002,  x2: -0.001, yEnd: 1.464, zMid: 0.104, zEnd: 0.099, w: 0.015 },
    { x0: -0.012, x1: -0.021, x2: -0.024, yEnd: 1.474, zMid: 0.103, zEnd: 0.097, w: 0.017 },
    { x0: 0.012,  x1: 0.021,  x2: 0.024,  yEnd: 1.472, zMid: 0.103, zEnd: 0.097, w: 0.017 },
    { x0: -0.025, x1: -0.042, x2: -0.048, yEnd: 1.468, zMid: 0.097, zEnd: 0.088, w: 0.019 },
    { x0: 0.025,  x1: 0.042,  x2: 0.048,  yEnd: 1.468, zMid: 0.097, zEnd: 0.088, w: 0.019 },
    { x0: -0.038, x1: -0.064, x2: -0.072, yEnd: 1.454, zMid: 0.085, zEnd: 0.071, w: 0.021 },
    { x0: 0.038,  x1: 0.064,  x2: 0.072,  yEnd: 1.454, zMid: 0.085, zEnd: 0.071, w: 0.021 },
    { x0: -0.052, x1: -0.084, x2: -0.094, yEnd: 1.432, zMid: 0.066, zEnd: 0.048, w: 0.022 },
    { x0: 0.052,  x1: 0.084,  x2: 0.094,  yEnd: 1.432, zMid: 0.066, zEnd: 0.048, w: 0.022 },
    { x0: -0.008, x1: -0.014, x2: -0.011, yEnd: 1.456, zMid: 0.107, zEnd: 0.101, w: 0.007 },
    { x0: 0.009,  x1: 0.015,  x2: 0.018,  yEnd: 1.458, zMid: 0.107, zEnd: 0.100, w: 0.007 },
  ];
  for (const b of bangConfigs) {
    const pts = [
      new THREE.Vector3(b.x0, 1.616, 0.014),
      new THREE.Vector3(b.x1 * 0.72, 1.568, b.zMid * 0.92),
      new THREE.Vector3(b.x1, 1.515, b.zMid),
      new THREE.Vector3(b.x2, b.yEnd, b.zEnd),
    ];
    addShadowMesh(createRibbonStrand(pts, {
      segments: 18, radialSegments: 8, widthStart: b.w * 0.8, widthMid: b.w, widthEnd: 0.0020,
      thicknessRatio: 0.34, radialCenter: headCenter,
    }), mats.hairMat, hairGroup);
  }

  for (const side of [-1, 1]) {
    const outerSidePts = [
      new THREE.Vector3(side * 0.068, 1.580, 0.012),
      new THREE.Vector3(side * 0.106, 1.495, 0.040),
      new THREE.Vector3(side * 0.102, 1.395, 0.055),
      new THREE.Vector3(side * 0.090, 1.298, 0.062),
      new THREE.Vector3(side * 0.078, 1.215, 0.064),
    ];
    addShadowMesh(createRibbonStrand(outerSidePts, {
      segments: 24, radialSegments: 8, widthStart: 0.024, widthMid: 0.026, widthEnd: 0.0028,
      thicknessRatio: 0.36, radialCenter: new THREE.Vector3(0, 1.42, -0.02),
    }), mats.hairMat, hairGroup);

    const innerSidePts = [
      new THREE.Vector3(side * 0.060, 1.568, 0.028),
      new THREE.Vector3(side * 0.097, 1.468, 0.057),
      new THREE.Vector3(side * 0.088, 1.375, 0.065),
      new THREE.Vector3(side * 0.070, 1.300, 0.062),
    ];
    addShadowMesh(createRibbonStrand(innerSidePts, {
      segments: 18, radialSegments: 8, widthStart: 0.016, widthMid: 0.017, widthEnd: 0.002,
      thicknessRatio: 0.35, radialCenter: new THREE.Vector3(0, 1.42, -0.02),
    }), mats.hairMat, hairGroup);
  }

  // Sweeping Back Hair Gathering into Left & Right Twin-Tail Roots
  for (const side of [-1, 1]) {
    const gatherSpecs = [
      { yStart: 1.59, zStart: -0.055, yMid: 1.52, zMid: -0.112, w: 0.032 },
      { yStart: 1.54, zStart: -0.092, yMid: 1.48, zMid: -0.114, w: 0.030 },
      { yStart: 1.48, zStart: -0.106, yMid: 1.44, zMid: -0.105, w: 0.026 },
      { yStart: 1.41, zStart: -0.094, yMid: 1.41, zMid: -0.092, w: 0.022 },
    ];
    for (const g of gatherSpecs) {
      const pts = [
        new THREE.Vector3(side * 0.008, g.yStart, g.zStart),
        new THREE.Vector3(side * 0.056, g.yMid, g.zMid),
        new THREE.Vector3(side * 0.098, 1.456, -0.066),
      ];
      addShadowMesh(createRibbonStrand(pts, {
        segments: 14, radialSegments: 8, widthStart: g.w, widthMid: g.w * 0.9, widthEnd: 0.014,
        thicknessRatio: 0.40, radialCenter: headCenter,
      }), mats.hairMat, hairGroup);
    }
  }

  // Soft nape hair locks for seamless back hairline
  for (let k = -2; k <= 2; k++) {
    const nx = k * 0.018;
    const pts = [
      new THREE.Vector3(nx * 0.7, 1.445, -0.096),
      new THREE.Vector3(nx * 0.9, 1.395, -0.092),
      new THREE.Vector3(nx * 0.8, 1.345, -0.072),
    ];
    addShadowMesh(createRibbonStrand(pts, {
      segments: 12, radialSegments: 6, widthStart: 0.020, widthMid: 0.018, widthEnd: 0.005,
      thicknessRatio: 0.36, radialCenter: headCenter,
    }), mats.hairMat, hairGroup);
  }

  // Cohesive Silky Yuuka Twin-Tails with Feathery Tips
  const twinTails = [];
  for (const side of [-1, 1]) {
    const tailAnchor = new THREE.Group();
    tailAnchor.position.set(side * 0.098, 1.456, -0.064);

    const scrunchie = addShadowMesh(new THREE.TorusGeometry(0.025, 0.013, 14, 24), mats.scrunchieMat, tailAnchor);
    scrunchie.rotation.y = side * 0.72;
    scrunchie.rotation.x = 0.25;

    for (const rSide of [-1, 1]) {
      const rPts = [
        new THREE.Vector3(side * 0.010, -0.005, -0.012),
        new THREE.Vector3(side * (0.024 + rSide * 0.010), -0.044, -0.028),
        new THREE.Vector3(side * (0.036 + rSide * 0.016), -0.088, -0.034),
      ];
      addShadowMesh(createRibbonStrand(rPts, {
        segments: 10, radialSegments: 6, widthStart: 0.0075, widthMid: 0.010, widthEnd: 0.0035,
        thicknessRatio: 0.22, initialNormal: new THREE.Vector3(0, 0, -1),
      }), mats.scrunchieMat, tailAnchor);
    }

    const strandSpecs = [
      { ox: 0.000, oz: 0.000, sx: 0.082, sz: -0.028, len: 0.89, ws: 0.044, wm: 0.056, we: 0.005, tw: side * 0.18, tipFlareX: 0.00 },
      { ox: side * 0.012, oz: 0.006, sx: 0.108, sz: -0.018, len: 0.87, ws: 0.030, wm: 0.040, we: 0.004, tw: side * 0.30, tipFlareX: side * 0.026 },
      { ox: -side * 0.008, oz: -0.008, sx: 0.056, sz: -0.042, len: 0.90, ws: 0.030, wm: 0.038, we: 0.004, tw: -side * 0.16, tipFlareX: -side * 0.016 },
      { ox: side * 0.004, oz: -0.014, sx: 0.084, sz: -0.054, len: 0.92, ws: 0.032, wm: 0.042, we: 0.004, tw: -side * 0.20, tipFlareX: 0.00 },
      { ox: side * 0.010, oz: 0.012, sx: 0.096, sz: 0.006, len: 0.73, ws: 0.022, wm: 0.028, we: 0.003, tw: side * 0.28, tipFlareX: side * 0.016 },
      { ox: side * 0.016, oz: -0.004, sx: 0.122, sz: -0.034, len: 0.80, ws: 0.017, wm: 0.022, we: 0.002, tw: side * 0.48, tipFlareX: side * 0.038 },
      { ox: -side * 0.004, oz: -0.010, sx: 0.068, sz: -0.048, len: 0.84, ws: 0.015, wm: 0.020, we: 0.002, tw: -side * 0.35, tipFlareX: -side * 0.024 },
    ];

    for (const sp of strandSpecs) {
      const pts = [
        new THREE.Vector3(sp.ox, 0.004, sp.oz),
        new THREE.Vector3(sp.ox + side * sp.sx * 0.56, -sp.len * 0.14, sp.oz + sp.sz * 0.50),
        new THREE.Vector3(sp.ox + side * sp.sx * 0.92, -sp.len * 0.42, sp.oz + sp.sz * 0.85),
        new THREE.Vector3(sp.ox + side * sp.sx * 0.98 + sp.tipFlareX * 0.4, -sp.len * 0.74, sp.oz + sp.sz * 0.88),
        new THREE.Vector3(sp.ox + side * sp.sx * 0.84 + sp.tipFlareX, -sp.len * 1.00, sp.oz + sp.sz * 0.72),
      ];
      addShadowMesh(createRibbonStrand(pts, {
        segments: 32, radialSegments: 10, widthStart: sp.ws, widthMid: sp.wm, widthEnd: sp.we,
        thicknessRatio: 0.52, twist: sp.tw, initialNormal: new THREE.Vector3(0, 0, 1),
      }), mats.hairMat, tailAnchor);
    }

    hairGroup.add(tailAnchor);
    twinTails.push({ anchor: tailAnchor, side });
  }
  headGroup.add(hairGroup);

  // YUUKA'S FLOATING GEOMETRIC CYAN HALO
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 1.745, -0.025);
  haloGroup.rotation.x = Math.PI / 2 - 0.14;

  haloGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.0042, 12, 64), mats.haloMat));
  haloGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.011, 10, 48), mats.haloGlowMat));
  haloGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.0028, 10, 64), mats.haloMat));

  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.037, 0.004), mats.haloMat);
    tick.position.set(Math.cos(a) * 0.133, Math.sin(a) * 0.133, 0);
    tick.rotation.z = a + Math.PI / 2;
    haloGroup.add(tick);
  }
  headGroup.add(haloGroup);
  container.add(headPivot);

  return { container, headPivot, haloGroup, twinTails };
}
