import * as THREE from 'three';

/**
 * Create a smoothly lofted 3D mesh from cross-section ring descriptors.
 * Uses true normalized Y height for V coordinates so textures never stretch!
 */
export function createLoftedMesh(rings, options = {}) {
  const {
    radialSegments = 40,
    capBottom = true,
    capTop = true,
    uvScaleU = 1,
    uvScaleV = 1,
  } = options;

  const numRings = rings.length;
  const cols = radialSegments + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const yMin = rings[0].y;
  const yMax = rings[numRings - 1].y;
  const ySpan = Math.max(1e-5, yMax - yMin);

  for (let i = 0; i < numRings; i++) {
    const r = rings[i];
    const vNorm = (r.y - yMin) / ySpan;
    const v = vNorm * uvScaleV;
    const cx = r.cx || 0;
    const cz = r.cz || 0;
    for (let j = 0; j <= radialSegments; j++) {
      const uFrac = j / radialSegments;
      const theta = uFrac * Math.PI * 2;
      let sx = Math.sin(theta) * r.rx;
      let sz = Math.cos(theta) * r.rz;
      let sy = r.y;
      if (r.shapeFn) {
        const mod = r.shapeFn(theta, sx, sy, sz, vNorm);
        if (mod) {
          sx = mod.x;
          sy = mod.y;
          sz = mod.z;
        }
      }
      positions.push(cx + sx, sy, cz + sz);
      uvs.push(uFrac * uvScaleU, v);
    }
  }

  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  if (capBottom && numRings > 0) {
    const first = rings[0];
    const centerIdx = positions.length / 3;
    positions.push(first.cx || 0, first.y, first.cz || 0);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(centerIdx, j, j + 1);
    }
  }

  if (capTop && numRings > 0) {
    const last = rings[numRings - 1];
    const centerIdx = positions.length / 3;
    positions.push(last.cx || 0, last.y, last.cz || 0);
    uvs.push(0.5, 1);
    const base = (numRings - 1) * cols;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(centerIdx, base + j + 1, base + j);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a smooth, twist-free sculpted ribbon/strand along a 3D CatmullRomCurve3.
 * Supports either:
 * - radialCenter: normal always points outward from radialCenter (ideal for head-hugging bangs/locks!)
 * - parallel transport (Bishop frame): smooth zero-twist frame for flowing twin-tails & sleeves!
 */
export function createRibbonStrand(points, options = {}) {
  const {
    segments = 24,
    radialSegments = 10,
    widthStart = 0.030,
    widthMid = 0.026,
    widthEnd = 0.002,
    thicknessRatio = 0.42,
    twist = 0,
    radialCenter = null,
    initialNormal = null,
    roundProfile = false,
  } = options;

  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.45);
  const positions = [];
  const uvs = [];
  const indices = [];
  const cols = radialSegments + 1;

  // Precompute frames via radial alignment or parallel transport
  const frames = [];
  let prevTangent = null;
  let prevNormal = null;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    let normal;

    if (radialCenter) {
      const out = p.clone().sub(radialCenter);
      // Project out onto plane perpendicular to tangent
      out.addScaledVector(tangent, -out.dot(tangent));
      if (out.lengthSq() < 1e-6) {
        out.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
      }
      normal = out.normalize();
    } else if (i === 0) {
      const hint = initialNormal ? initialNormal.clone() : new THREE.Vector3(0, 0, 1);
      hint.addScaledVector(tangent, -hint.dot(tangent));
      if (hint.lengthSq() < 1e-5) {
        hint.set(1, 0, 0).addScaledVector(tangent, -tangent.x);
      }
      normal = hint.normalize();
    } else {
      // Parallel transport previous normal to new tangent
      const axis = new THREE.Vector3().crossVectors(prevTangent, tangent);
      const axisLen = axis.length();
      normal = prevNormal.clone();
      if (axisLen > 1e-6) {
        axis.divideScalar(axisLen);
        const angle = Math.acos(THREE.MathUtils.clamp(prevTangent.dot(tangent), -1, 1));
        normal.applyAxisAngle(axis, angle);
      }
      // Re-orthogonalize
      normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    }

    const side = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    frames.push({ p, tangent, normal, side });
    prevTangent = tangent;
    prevNormal = normal;
  }

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let { p, normal, side } = frames[i];

    if (twist !== 0) {
      const ang = twist * t;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const ns = side.clone().multiplyScalar(c).addScaledVector(normal, s);
      const nn = normal.clone().multiplyScalar(c).addScaledVector(side, -s);
      side = ns;
      normal = nn;
    }

    const inv = 1 - t;
    let w = inv * inv * widthStart + 2 * inv * t * widthMid + t * t * widthEnd;
    if (!roundProfile && t > 0.90) {
      w *= Math.max(0.05, 1 - ((t - 0.90) / 0.10) * 0.72);
    }
    const th = w * thicknessRatio;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const phi = u * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const xOff = cosP * w;
      const yOff = roundProfile
        ? sinP * th
        : Math.sign(sinP) * Math.pow(Math.abs(sinP), 0.85) * th;

      positions.push(
        p.x + side.x * xOff + normal.x * yOff,
        p.y + side.y * xOff + normal.y * yOff,
        p.z + side.z * xOff + normal.z * yOff
      );
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create an open-front sculpted garment shell (e.g. oversized knit cardigan)
 * with real thickness so it looks solid and natural from all 4 views.
 */
export function createOpenGarmentMesh(rings, options = {}) {
  const {
    arcSegments = 44,
    thickness = 0.013,
    uvScaleU = 2.8,
    uvScaleV = 2.6,
  } = options;

  const numRings = rings.length;
  const cols = arcSegments + 1;
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringOffset = numRings * cols;

  const yMin = rings[0].y;
  const yMax = rings[numRings - 1].y;
  const ySpan = Math.max(1e-5, yMax - yMin);

  for (let side = 0; side < 2; side++) {
    const isInner = side === 1;
    for (let i = 0; i < numRings; i++) {
      const r = rings[i];
      const vFrac = (r.y - yMin) / ySpan;
      const openHalf = r.openHalfAngle ?? 0.36;
      const startAngle = openHalf;
      const endAngle = Math.PI * 2 - openHalf;
      const cx = r.cx || 0;
      const cz = r.cz || 0;

      for (let j = 0; j <= arcSegments; j++) {
        const uFrac = j / arcSegments;
        const theta = startAngle + uFrac * (endAngle - startAngle);
        const fold = r.foldAmp ? Math.sin(theta * (r.foldFreq || 6) + vFrac * 1.2) * r.foldAmp : 0;
        const dr = (isInner ? -thickness : 0) + fold;
        const rx = Math.max(0.01, r.rx + dr);
        const rz = Math.max(0.01, r.rz + dr);
        let x = cx + Math.sin(theta) * rx;
        let z = cz + Math.cos(theta) * rz;
        let y = r.y;

        if (r.shapeFn) {
          const mod = r.shapeFn(theta, x, y, z, vFrac, isInner);
          if (mod) {
            x = mod.x;
            y = mod.y;
            z = mod.z;
          }
        }
        positions.push(x, y, z);
        uvs.push(uFrac * uvScaleU, vFrac * uvScaleV);
      }
    }
  }

  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < arcSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  for (let i = 0; i < numRings - 1; i++) {
    for (let j = 0; j < arcSegments; j++) {
      const a = ringOffset + i * cols + j;
      const b = ringOffset + (i + 1) * cols + j;
      const c = ringOffset + (i + 1) * cols + (j + 1);
      const d = ringOffset + i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  for (let i = 0; i < numRings - 1; i++) {
    const o0 = i * cols;
    const o1 = (i + 1) * cols;
    const i0 = ringOffset + i * cols;
    const i1 = ringOffset + (i + 1) * cols;
    indices.push(o0, o1, i0);
    indices.push(o1, i1, i0);

    const ro0 = i * cols + arcSegments;
    const ro1 = (i + 1) * cols + arcSegments;
    const ri0 = ringOffset + i * cols + arcSegments;
    const ri1 = ringOffset + (i + 1) * cols + arcSegments;
    indices.push(ro0, ri0, ro1);
    indices.push(ro1, ri0, ri1);
  }

  for (let j = 0; j < arcSegments; j++) {
    const o0 = j;
    const o1 = j + 1;
    const i0 = ringOffset + j;
    const i1 = ringOffset + j + 1;
    indices.push(o0, i0, o1);
    indices.push(o1, i0, i1);

    const topBase = (numRings - 1) * cols;
    const to0 = topBase + j;
    const to1 = topBase + j + 1;
    const ti0 = ringOffset + topBase + j;
    const ti1 = ringOffset + topBase + j + 1;
    indices.push(to0, to1, ti0);
    indices.push(to1, ti1, ti0);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
