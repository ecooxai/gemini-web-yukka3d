import * as THREE from 'three';
import {
  createFaceTexture,
  createEyeTexture,
  createPajamaStripeTextures,
  createCardiganKnitTextures,
  createHairTextures,
  createTabletScreenTexture,
} from './textures.js';
import { buildBodyAndOutfit } from './parts/bodyAndOutfit.js';
import { buildHeadAndHair } from './parts/headAndHair.js';

export function buildYuukaCharacter() {
  const root = new THREE.Group();
  root.name = 'YuukaPajamaRoot';

  const faceTex = createFaceTexture();
  const eyeTexL = createEyeTexture(false);
  const eyeTexR = createEyeTexture(true);
  const pajamaTex = createPajamaStripeTextures();
  const cardiganTex = createCardiganKnitTextures();
  const hairTex = createHairTextures();
  const tabletTex = createTabletScreenTexture();

  const mats = {
    eyeTexL,
    eyeTexR,
    skinMat: new THREE.MeshPhysicalMaterial({
      color: 0xfff2ea, roughness: 0.44, metalness: 0.0,
      sheen: 0.30, sheenRoughness: 0.65, sheenColor: new THREE.Color(0xffd8ce),
    }),
    faceMat: new THREE.MeshPhysicalMaterial({
      map: faceTex, roughness: 0.43, metalness: 0.0,
      sheen: 0.28, sheenRoughness: 0.68, sheenColor: new THREE.Color(0xffded6),
    }),
    hairMat: new THREE.MeshPhysicalMaterial({
      map: hairTex.map, bumpMap: hairTex.bumpMap, bumpScale: 0.0030,
      color: 0xffffff, roughness: 0.26, metalness: 0.06,
      sheen: 0.78, sheenRoughness: 0.28, sheenColor: new THREE.Color(0x82a0fa),
      clearcoat: 0.30, clearcoatRoughness: 0.24,
    }),
    pajamaMat: new THREE.MeshPhysicalMaterial({
      map: pajamaTex.map, bumpMap: pajamaTex.bumpMap, bumpScale: 0.002,
      roughness: 0.68, metalness: 0.0,
      sheen: 0.38, sheenRoughness: 0.70, sheenColor: new THREE.Color(0xeef6ff),
    }),
    pipingMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.44, metalness: 0.0 }),
    cardiganMat: new THREE.MeshPhysicalMaterial({
      map: cardiganTex.map, bumpMap: cardiganTex.bumpMap, bumpScale: 0.0046,
      color: 0xfefcf8, roughness: 0.80, metalness: 0.0,
      sheen: 0.70, sheenRoughness: 0.78, sheenColor: new THREE.Color(0xffffff),
    }),
    cardiganRibMat: new THREE.MeshPhysicalMaterial({
      map: cardiganTex.map, bumpMap: cardiganTex.bumpMap, bumpScale: 0.0068,
      color: 0xf5f1e8, roughness: 0.84, metalness: 0.0,
      sheen: 0.58, sheenRoughness: 0.82,
    }),
    cardiganButtonMat: new THREE.MeshPhysicalMaterial({
      color: 0xe6dfd3, roughness: 0.32, metalness: 0.05, clearcoat: 0.45,
    }),
    scrunchieMat: new THREE.MeshPhysicalMaterial({
      color: 0xd8eeff, roughness: 0.52, metalness: 0.0,
      sheen: 0.58, sheenColor: new THREE.Color(0xffffff),
    }),
    slipperMat: new THREE.MeshPhysicalMaterial({
      color: 0xfefdfb, bumpMap: cardiganTex.bumpMap, bumpScale: 0.008,
      roughness: 0.88, metalness: 0.0,
      sheen: 0.92, sheenRoughness: 0.86, sheenColor: new THREE.Color(0xffffff),
    }),
    slipperSoleMat: new THREE.MeshStandardMaterial({ color: 0xd6e8f8, roughness: 0.76 }),
    tabletBodyMat: new THREE.MeshPhysicalMaterial({
      color: 0x1e2636, roughness: 0.22, metalness: 0.68, clearcoat: 0.65,
    }),
    tabletScreenMat: new THREE.MeshStandardMaterial({
      map: tabletTex, emissive: new THREE.Color(0x38b6ff), emissiveMap: tabletTex,
      emissiveIntensity: 0.92, roughness: 0.10, metalness: 0.1,
    }),
    haloMat: new THREE.MeshStandardMaterial({
      color: 0x92e8ff, emissive: new THREE.Color(0x4bc8ff), emissiveIntensity: 1.85,
      roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.95,
    }),
    haloGlowMat: new THREE.MeshBasicMaterial({
      color: 0x80dcff, transparent: true, opacity: 0.26, depthWrite: false,
    }),
  };

  const addShadowMesh = (geom, mat, parent = root) => {
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  root.add(buildBodyAndOutfit(mats, addShadowMesh));
  const headRig = buildHeadAndHair(mats, addShadowMesh);
  root.add(headRig.container);

  const update = (elapsed) => {
    const breath = Math.sin(elapsed * 1.9);
    headRig.headPivot.position.y = 1.34 + breath * 0.004;
    headRig.haloGroup.position.y = 1.745 + Math.sin(elapsed * 2.4) * 0.008;
    headRig.haloGroup.rotation.z = elapsed * 0.22;

    for (const t of headRig.twinTails) {
      t.anchor.rotation.z = Math.sin(elapsed * 1.45 + t.side) * 0.025;
      t.anchor.rotation.x = Math.cos(elapsed * 1.2 + t.side) * 0.015;
    }
  };

  return { root, update };
}
