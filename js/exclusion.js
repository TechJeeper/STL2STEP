/**
 * Mesh adjacency graph and BFS flood-fill for face segmentation.
 */

import * as THREE from 'three';

const QUANT = 1e4;
const quantKey = (x, y, z) =>
  `${Math.round(x * QUANT)}_${Math.round(y * QUANT)}_${Math.round(z * QUANT)}`;

export function buildAdjacency(geometry) {
  const posAttr = geometry.attributes.position;
  const triCount = posAttr.count / 3;
  const faceNormals = new Float32Array(triCount * 3);
  const centroids = new Float32Array(triCount * 3);
  const boundRadii = new Float32Array(triCount);

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i = t * 3;
    vA.fromBufferAttribute(posAttr, i);
    vB.fromBufferAttribute(posAttr, i + 1);
    vC.fromBufferAttribute(posAttr, i + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    fn.crossVectors(e1, e2).normalize();
    faceNormals[i] = fn.x;
    faceNormals[i + 1] = fn.y;
    faceNormals[i + 2] = fn.z;
    const cx = (vA.x + vB.x + vC.x) / 3;
    const cy = (vA.y + vB.y + vC.y) / 3;
    const cz = (vA.z + vB.z + vC.z) / 3;
    centroids[i] = cx;
    centroids[i + 1] = cy;
    centroids[i + 2] = cz;
    const dA = (vA.x - cx) ** 2 + (vA.y - cy) ** 2 + (vA.z - cz) ** 2;
    const dB = (vB.x - cx) ** 2 + (vB.y - cy) ** 2 + (vB.z - cz) ** 2;
    const dC = (vC.x - cx) ** 2 + (vC.y - cy) ** 2 + (vC.z - cz) ** 2;
    boundRadii[t] = Math.sqrt(Math.max(dA, dB, dC));
  }

  const edgeMap = new Map();
  const makeEdgeKey = (ax, ay, az, bx, by, bz) => {
    const ka = quantKey(ax, ay, az);
    const kb = quantKey(bx, by, bz);
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };

  for (let t = 0; t < triCount; t++) {
    const i = t * 3;
    vA.fromBufferAttribute(posAttr, i);
    vB.fromBufferAttribute(posAttr, i + 1);
    vC.fromBufferAttribute(posAttr, i + 2);
    for (const [a, b] of [[vA, vB], [vB, vC], [vC, vA]]) {
      const ek = makeEdgeKey(a.x, a.y, a.z, b.x, b.y, b.z);
      const entry = edgeMap.get(ek);
      if (entry) entry.push(t);
      else edgeMap.set(ek, [t]);
    }
  }

  const adjacency = new Map();
  for (let t = 0; t < triCount; t++) adjacency.set(t, []);

  for (const [, tris] of edgeMap) {
    if (tris.length !== 2) continue;
    const [a, b] = tris;
    const nAx = faceNormals[a * 3], nAy = faceNormals[a * 3 + 1], nAz = faceNormals[a * 3 + 2];
    const nBx = faceNormals[b * 3], nBy = faceNormals[b * 3 + 1], nBz = faceNormals[b * 3 + 2];
    const dot = Math.max(-1, Math.min(1, nAx * nBx + nAy * nBy + nAz * nBz));
    const angleDeg = Math.acos(dot) * (180 / Math.PI);
    adjacency.get(a).push({ neighbor: b, angle: angleDeg });
    adjacency.get(b).push({ neighbor: a, angle: angleDeg });
  }

  return { adjacency, centroids, boundRadii };
}

export function bucketFill(seedTriIdx, adjacency, thresholdDeg) {
  const visited = new Set([seedTriIdx]);
  const queue = [seedTriIdx];
  while (queue.length > 0) {
    const cur = queue.shift();
    const neighbors = adjacency.get(cur);
    if (!neighbors) continue;
    for (const { neighbor, angle } of neighbors) {
      if (!visited.has(neighbor) && angle <= thresholdDeg) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return visited;
}
