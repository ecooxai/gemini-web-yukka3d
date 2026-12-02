import * as THREE from 'three';
import {
  createLoftedMesh,
  createRibbonStrand,
  createOpenGarmentMesh,
} from '../geometryUtils.js';

export function buildBodyAndOutfit(mats, addShadowMesh) {
  const group = new THREE.Group();
  group.name = 'BodyAndOutfit';

  // 1. SLENDER ANIME LEGS (SUBTLE CONTRAPPOSTO) & PLUSH HOUSE SLIPPERS
  const buildLeg = (side) => {
    const legGroup = new THREE.Group();
    const isRelaxed = side > 0;
    const hipX = side * 0.062;
    const footX = side * (isRelaxed ? 0.074 : 0.062);
    const kneeZ = isRelaxed ? 0.014 : 0.002;
    const footZ = isRelaxed ? 0.018 : -0.006;

    const rings = [
      { y: 0.040, rx: 0.022, rz: 0.025, cx: footX, cz: footZ - 0.006 },
      { y: 0.095, rx: 0.021, rz: 0.024, cx: footX, cz: footZ - 0.004 },
      { y: 0.178, rx: 0.029, rz: 0.032, cx: footX - side * 0.002, cz: footZ - 0.006 },
      { y: 0.290, rx: 0.036, rz: 0.040, cx: footX - side * 0.004, cz: footZ * 0.6 - 0.008 },
      { y: 0.388, rx: 0.032, rz: 0.034, cx: footX - side * 0.006, cz: kneeZ - 0.004 },
      { y: 0.452, rx: 0.034, rz: 0.036, cx: footX - side * 0.007, cz: kneeZ + 0.003 },
      { y: 0.548, rx: 0.043, rz: 0.046, cx: hipX + side * 0.002, cz: kneeZ * 0.5 + 0.002 },
      { y: 0.662, rx: 0.052, rz: 0.055, cx: hipX, cz: 0.000 },
      { y: 0.785, rx: 0.057, rz: 0.059, cx: hipX - side * 0.004, cz: -0.002 },
    ];
    addShadowMesh(createLoftedMesh(rings, { radialSegments: 32 }), mats.skinMat, legGroup);

    const footGeom = new THREE.SphereGeometry(0.030, 20, 16);
    footGeom.scale(0.84, 0.54, 1.80);
    const foot = addShadowMesh(footGeom, mats.skinMat, legGroup);
    foot.position.set(footX, 0.030, footZ + 0.025);

    const slipperGroup = new THREE.Group();
    slipperGroup.position.set(footX, 0, footZ + 0.025);
    slipperGroup.rotation.y = side * (isRelaxed ? 0.18 : 0.09);

    const soleGeom = new THREE.CapsuleGeometry(0.038, 0.086, 10, 20);
    soleGeom.rotateX(Math.PI / 2);
    soleGeom.scale(1.02, 0.28, 1.0);
    const sole = addShadowMesh(soleGeom, mats.slipperSoleMat, slipperGroup);
    sole.position.set(0, 0.011, 0.006);

    const bedGeom = new THREE.CapsuleGeometry(0.036, 0.084, 10, 20);
    bedGeom.rotateX(Math.PI / 2);
    bedGeom.scale(1.0, 0.22, 0.98);
    const bed = addShadowMesh(bedGeom, mats.slipperMat, slipperGroup);
    bed.position.set(0, 0.020, 0.006);

    const vampGeom = new THREE.TorusGeometry(0.035, 0.018, 16, 28, Math.PI);
    vampGeom.scale(1.04, 0.88, 1.44);
    const vamp = addShadowMesh(vampGeom, mats.slipperMat, slipperGroup);
    vamp.position.set(0, 0.024, 0.020);

    const vamp2Geom = new THREE.TorusGeometry(0.033, 0.015, 14, 24, Math.PI);
    vamp2Geom.scale(1.02, 0.82, 1.12);
    const vamp2 = addShadowMesh(vamp2Geom, mats.slipperMat, slipperGroup);
    vamp2.position.set(0, 0.023, 0.046);

    const bowCenter = addShadowMesh(new THREE.SphereGeometry(0.007, 12, 10), mats.scrunchieMat, slipperGroup);
    bowCenter.position.set(0, 0.053, 0.033);
    for (const bs of [-1, 1]) {
      const loopGeom = new THREE.SphereGeometry(0.011, 12, 10);
      loopGeom.scale(1.3, 0.65, 0.55);
      const loop = addShadowMesh(loopGeom, mats.scrunchieMat, slipperGroup);
      loop.position.set(bs * 0.013, 0.053, 0.033);
      loop.rotation.z = bs * -0.22;
    }

    legGroup.add(slipperGroup);
    return legGroup;
  };

  group.add(buildLeg(-1));
  group.add(buildLeg(1));

  // 2. PAJAMA SHORTS
  const shortsGroup = new THREE.Group();
  const shortsPelvisRings = [
    { y: 0.76, rx: 0.122, rz: 0.086, cz: -0.004 },
    { y: 0.82, rx: 0.124, rz: 0.090, cz: -0.004 },
    { y: 0.88, rx: 0.108, rz: 0.080, cz: -0.002 },
    { y: 0.92, rx: 0.096, rz: 0.072, cz: 0.000 },
  ];
  addShadowMesh(createLoftedMesh(shortsPelvisRings, { radialSegments: 36, uvScaleU: 2.2, uvScaleV: 0.6 }), mats.pajamaMat, shortsGroup);

  for (const side of [-1, 1]) {
    const sx = side * 0.063;
    const legRings = [
      { y: 0.672, rx: 0.066, rz: 0.068, cx: sx, cz: 0.000 },
      { y: 0.720, rx: 0.064, rz: 0.067, cx: sx, cz: -0.001 },
      { y: 0.790, rx: 0.065, rz: 0.068, cx: sx - side * 0.004, cz: -0.002 },
    ];
    addShadowMesh(createLoftedMesh(legRings, { radialSegments: 28, capBottom: false, uvScaleU: 1.2, uvScaleV: 0.5 }), mats.pajamaMat, shortsGroup);

    const hemTorus = new THREE.TorusGeometry(0.066, 0.0036, 10, 32);
    hemTorus.rotateX(Math.PI / 2);
    const hem = addShadowMesh(hemTorus, mats.pipingMat, shortsGroup);
    hem.position.set(sx, 0.674, 0.000);
  }
  group.add(shortsGroup);

  // 3. PAJAMA BUTTON-UP SHIRT WITH CLEAN OPEN V-NECK & COLLAR
  const shirtGroup = new THREE.Group();

  const chestSkinRings = [
    { y: 1.155, rx: 0.095, rz: 0.076, cz: 0.005 },
    { y: 1.215, rx: 0.096, rz: 0.068, cz: 0.000 },
    { y: 1.258, rx: 0.088, rz: 0.056, cz: -0.004 },
    { y: 1.288, rx: 0.044, rz: 0.042, cz: -0.004 },
  ];
  addShadowMesh(createLoftedMesh(chestSkinRings, { radialSegments: 32 }), mats.skinMat, shirtGroup);

  const shirtLowerRings = [
    { y: 0.79, rx: 0.126, rz: 0.094, cz: -0.002, shapeFn: (th, x, y, z) => ({ x, y, z: z + Math.sin(th * 5) * 0.0028 }) },
    { y: 0.87, rx: 0.112, rz: 0.086, cz: -0.001 },
    { y: 0.96, rx: 0.092, rz: 0.075, cz: 0.000 },
    { y: 1.05, rx: 0.102, rz: 0.087, cz: 0.008 },
    { y: 1.12, rx: 0.110, rz: 0.096, cz: 0.015 },
    { y: 1.185, rx: 0.108, rz: 0.086, cz: 0.008 },
  ];
  addShadowMesh(createLoftedMesh(shirtLowerRings, { radialSegments: 44, capTop: false, uvScaleU: 2.5, uvScaleV: 1.15 }), mats.pajamaMat, shirtGroup);
  const shirtHemPts = [];
  for (let i = 0; i <= 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    shirtHemPts.push(new THREE.Vector3(Math.sin(th) * 0.127, 0.791, -0.002 + Math.cos(th) * 0.095 + Math.sin(th * 5) * 0.0028));
  }
  addShadowMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shirtHemPts, true), 48, 0.0032, 8, true), mats.pipingMat, shirtGroup);

  const shirtUpperRings = [
    { y: 1.185, rx: 0.108, rz: 0.086, cz: 0.008, openHalfAngle: 0.05 },
    { y: 1.222, rx: 0.108, rz: 0.076, cz: 0.002, openHalfAngle: 0.28 },
    { y: 1.258, rx: 0.104, rz: 0.068, cz: -0.002, openHalfAngle: 0.44 },
    { y: 1.286, rx: 0.056, rz: 0.050, cz: -0.004, openHalfAngle: 0.56 },
  ];
  addShadowMesh(
    createOpenGarmentMesh(shirtUpperRings, { arcSegments: 40, thickness: 0.006, uvScaleU: 2.4, uvScaleV: 0.4 }),
    mats.pajamaMat,
    shirtGroup
  );

  const placketPoints = [
    new THREE.Vector3(0, 1.186, 0.094),
    new THREE.Vector3(0, 1.120, 0.111),
    new THREE.Vector3(0, 1.040, 0.095),
    new THREE.Vector3(0, 0.950, 0.078),
    new THREE.Vector3(0, 0.860, 0.087),
    new THREE.Vector3(0, 0.792, 0.095),
  ];
  const placketCurve = new THREE.CatmullRomCurve3(placketPoints);
  addShadowMesh(new THREE.TubeGeometry(placketCurve, 24, 0.0038, 8, false), mats.pipingMat, shirtGroup);

  for (const by of [1.14, 1.055, 0.965, 0.875]) {
    const t = THREE.MathUtils.clamp((1.186 - by) / (1.186 - 0.792), 0, 1);
    const bp = placketCurve.getPoint(t);
    const btnGeom = new THREE.CylinderGeometry(0.0072, 0.0072, 0.004, 16);
    btnGeom.rotateX(Math.PI / 2);
    const btn = addShadowMesh(btnGeom, mats.pipingMat, shirtGroup);
    btn.position.set(bp.x, bp.y, bp.z + 0.0036);
  }

  for (const side of [-1, 1]) {
    const lapelPts = [
      new THREE.Vector3(side * 0.028, 1.282, 0.015),
      new THREE.Vector3(side * 0.058, 1.258, 0.054),
      new THREE.Vector3(side * 0.044, 1.216, 0.082),
      new THREE.Vector3(side * 0.006, 1.186, 0.094),
    ];
    addShadowMesh(createRibbonStrand(lapelPts, {
      segments: 16, radialSegments: 8, widthStart: 0.016, widthMid: 0.022, widthEnd: 0.010,
      thicknessRatio: 0.22, initialNormal: new THREE.Vector3(0, 0.35, 1),
    }), mats.pajamaMat, shirtGroup);

    const pipePts = [
      new THREE.Vector3(side * 0.036, 1.282, 0.022),
      new THREE.Vector3(side * 0.070, 1.256, 0.060),
      new THREE.Vector3(side * 0.054, 1.212, 0.088),
      new THREE.Vector3(side * 0.006, 1.186, 0.097),
    ];
    addShadowMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipePts), 16, 0.0028, 8, false), mats.pipingMat, shirtGroup);
  }

  const pocket = addShadowMesh(new THREE.BoxGeometry(0.044, 0.048, 0.005), mats.pajamaMat, shirtGroup);
  pocket.position.set(0.050, 1.108, 0.104);
  pocket.rotation.y = 0.34;
  pocket.rotation.x = 0.08;

  const pocketTrim = addShadowMesh(new THREE.BoxGeometry(0.046, 0.0042, 0.0065), mats.pipingMat, shirtGroup);
  pocketTrim.position.set(0.050, 1.131, 0.106);
  pocketTrim.rotation.y = 0.34;

  group.add(shirtGroup);

  // 4. TAILORED OVERSIZED CREAM KNIT CARDIGAN
  const cardiganGroup = new THREE.Group();
  const cardiRings = [
    { y: 0.64, rx: 0.158, rz: 0.118, cz: -0.006, openHalfAngle: 0.56, foldAmp: 0.005, foldFreq: 7 },
    { y: 0.74, rx: 0.151, rz: 0.113, cz: -0.005, openHalfAngle: 0.52, foldAmp: 0.0045, foldFreq: 7 },
    { y: 0.85, rx: 0.141, rz: 0.107, cz: -0.004, openHalfAngle: 0.48, foldAmp: 0.0038, foldFreq: 6 },
    { y: 0.97, rx: 0.128, rz: 0.102, cz: -0.002, openHalfAngle: 0.45, foldAmp: 0.003, foldFreq: 6 },
    { y: 1.09, rx: 0.128, rz: 0.106, cz: 0.002,  openHalfAngle: 0.42, foldAmp: 0.0022, foldFreq: 5 },
    { y: 1.20, rx: 0.132, rz: 0.092, cz: -0.003, openHalfAngle: 0.40, foldAmp: 0.0018, foldFreq: 4 },
    { y: 1.282, rx: 0.118, rz: 0.076, cz: -0.006, openHalfAngle: 0.48, foldAmp: 0.0, foldFreq: 4 },
  ];
  addShadowMesh(
    createOpenGarmentMesh(cardiRings, { arcSegments: 48, thickness: 0.011, uvScaleU: 3.2, uvScaleV: 2.8 }),
    mats.cardiganMat,
    cardiganGroup
  );

  const hemRings = [
    { y: 0.618, rx: 0.160, rz: 0.120, cz: -0.006, openHalfAngle: 0.57, foldAmp: 0.004, foldFreq: 7 },
    { y: 0.646, rx: 0.159, rz: 0.119, cz: -0.006, openHalfAngle: 0.56, foldAmp: 0.0045, foldFreq: 7 },
  ];
  addShadowMesh(
    createOpenGarmentMesh(hemRings, { arcSegments: 44, thickness: 0.012, uvScaleU: 4.0, uvScaleV: 0.3 }),
    mats.cardiganRibMat,
    cardiganGroup
  );

  const torsoCenter = new THREE.Vector3(0, 0.96, 0);
  for (const side of [-1, 1]) {
    const edgePts = cardiRings.map((r) => {
      const ang = side > 0 ? r.openHalfAngle : Math.PI * 2 - r.openHalfAngle;
      return new THREE.Vector3(
        Math.sin(ang) * (r.rx - 0.001),
        r.y,
        (r.cz || 0) + Math.cos(ang) * (r.rz - 0.001)
      );
    });
    addShadowMesh(createRibbonStrand(edgePts, {
      segments: 26, radialSegments: 8, widthStart: 0.015, widthMid: 0.015, widthEnd: 0.014,
      thicknessRatio: 0.42, radialCenter: torsoCenter,
    }), mats.cardiganRibMat, cardiganGroup);

    if (side === -1) {
      for (const idx of [1, 2, 3]) {
        const pt = edgePts[idx];
        const btnGeom = new THREE.CylinderGeometry(0.009, 0.009, 0.0045, 16);
        btnGeom.rotateX(Math.PI / 2);
        const btn = addShadowMesh(btnGeom, mats.cardiganButtonMat, cardiganGroup);
        btn.position.set(pt.x - 0.004, pt.y, pt.z + 0.007);
        btn.rotation.y = -0.45;
      }
    }

    const pockStart = side > 0 ? 0.62 : Math.PI * 2 - 1.10;
    const pockGeom = new THREE.CylinderGeometry(0.156, 0.163, 0.082, 18, 1, false, pockStart, 0.48);
    pockGeom.scale(1.0, 1.0, 0.79);
    const pock = addShadowMesh(pockGeom, mats.cardiganRibMat, cardiganGroup);
    pock.position.set(0, 0.742, -0.004);

    const rimGeom = new THREE.CylinderGeometry(0.158, 0.158, 0.013, 18, 1, false, pockStart, 0.48);
    rimGeom.scale(1.0, 1.0, 0.795);
    const rim = addShadowMesh(rimGeom, mats.cardiganMat, cardiganGroup);
    rim.position.set(0, 0.784, -0.004);
  }
  group.add(cardiganGroup);

  // 5. SEAMLESS ARMS, SLEEVES, WRISTS, SCULPTED HANDS & MILLENNIUM TABLET
  const buildHand = (side, gripping = false) => {
    const hand = new THREE.Group();
    const palmGeom = new THREE.SphereGeometry(0.020, 16, 14);
    palmGeom.scale(0.92, 1.12, 0.46);
    const palm = addShadowMesh(palmGeom, mats.skinMat, hand);
    palm.position.set(0, -0.020, 0);

    for (let f = 0; f < 4; f++) {
      const fx = (-1.5 + f) * 0.0078;
      const len = f === 1 || f === 2 ? 0.032 : 0.026;
      const finger = addShadowMesh(new THREE.CapsuleGeometry(0.0034, len, 6, 10), mats.skinMat, hand);
      finger.position.set(fx, -0.047 - len * 0.34, gripping ? 0.008 : 0.004);
      finger.rotation.x = gripping ? 0.52 : 0.28;
    }
    const thumb = addShadowMesh(new THREE.CapsuleGeometry(0.0040, 0.020, 6, 10), mats.skinMat, hand);
    thumb.position.set(-side * 0.019, -0.026, gripping ? 0.012 : 0.008);
    thumb.rotation.z = side * (gripping ? 0.38 : 0.55);
    thumb.rotation.x = gripping ? 0.42 : 0.22;
    return hand;
  };

  for (const side of [-1, 1]) {
    const capGeom = new THREE.SphereGeometry(0.050, 20, 16);
    capGeom.scale(0.95, 1.04, 0.90);
    const cap = addShadowMesh(capGeom, mats.cardiganMat, group);
    cap.position.set(side * 0.120, 1.242, -0.006);
  }

  const rightArmPts = [
    new THREE.Vector3(-0.120, 1.242, -0.006),
    new THREE.Vector3(-0.164, 1.132, -0.008),
    new THREE.Vector3(-0.178, 1.015, 0.000),
    new THREE.Vector3(-0.168, 0.910, 0.034),
    new THREE.Vector3(-0.154, 0.838, 0.062),
  ];
  addShadowMesh(createRibbonStrand(rightArmPts, {
    segments: 28, radialSegments: 20, widthStart: 0.046, widthMid: 0.044, widthEnd: 0.040,
    thicknessRatio: 0.96, roundProfile: true, initialNormal: new THREE.Vector3(0, 0, 1),
  }), mats.cardiganMat, group);

  const rCuff = addShadowMesh(new THREE.CylinderGeometry(0.036, 0.040, 0.036, 22), mats.cardiganRibMat, group);
  rCuff.position.set(-0.154, 0.838, 0.062);
  rCuff.rotation.x = 0.34;
  rCuff.rotation.z = -0.18;

  const rWrist = addShadowMesh(new THREE.CylinderGeometry(0.017, 0.016, 0.028, 16), mats.skinMat, group);
  rWrist.position.set(-0.150, 0.822, 0.070);
  rWrist.rotation.x = 0.34;
  rWrist.rotation.z = -0.18;

  const rightHand = buildHand(-1, false);
  rightHand.position.set(-0.147, 0.812, 0.075);
  rightHand.rotation.set(0.28, 0.36, -0.14);
  group.add(rightHand);

  const leftArmPts = [
    new THREE.Vector3(0.120, 1.242, -0.006),
    new THREE.Vector3(0.164, 1.130, -0.004),
    new THREE.Vector3(0.182, 1.022, 0.022),
    new THREE.Vector3(0.168, 1.098, 0.098),
    new THREE.Vector3(0.150, 1.168, 0.142),
  ];
  addShadowMesh(createRibbonStrand(leftArmPts, {
    segments: 30, radialSegments: 20, widthStart: 0.046, widthMid: 0.044, widthEnd: 0.039,
    thicknessRatio: 0.96, roundProfile: true, initialNormal: new THREE.Vector3(0, 0, 1),
  }), mats.cardiganMat, group);

  const lCuff = addShadowMesh(new THREE.CylinderGeometry(0.035, 0.038, 0.036, 22), mats.cardiganRibMat, group);
  lCuff.position.set(0.151, 1.166, 0.140);
  lCuff.rotation.x = -0.52;
  lCuff.rotation.z = 0.32;

  const lWrist = addShadowMesh(new THREE.CylinderGeometry(0.016, 0.017, 0.026, 16), mats.skinMat, group);
  lWrist.position.set(0.146, 1.182, 0.152);
  lWrist.rotation.x = -0.52;
  lWrist.rotation.z = 0.32;

  const leftHand = buildHand(1, true);
  leftHand.position.set(0.142, 1.196, 0.162);
  leftHand.rotation.set(-2.30, -0.34, 0.22);
  group.add(leftHand);

  const tabletGroup = new THREE.Group();
  tabletGroup.position.set(0.126, 1.236, 0.162);
  tabletGroup.rotation.set(-0.14, -0.32, 0.09);

  addShadowMesh(new THREE.BoxGeometry(0.092, 0.132, 0.009), mats.tabletBodyMat, tabletGroup);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.080, 0.118), mats.tabletScreenMat);
  screenMesh.position.z = 0.0052;
  tabletGroup.add(screenMesh);
  group.add(tabletGroup);

  return group;
}
