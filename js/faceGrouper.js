/**
 * Segment mesh triangles into face groups by dihedral angle.
 */

import { buildAdjacency, bucketFill } from './exclusion.js';

export function groupFaces(geometry, creaseAngleDeg = 30) {
  const { adjacency } = buildAdjacency(geometry);
  const triCount = geometry.attributes.position.count / 3;
  const visited = new Uint8Array(triCount);
  const groups = [];

  for (let t = 0; t < triCount; t++) {
    if (visited[t]) continue;
    const region = bucketFill(t, adjacency, creaseAngleDeg);
    for (const ti of region) visited[ti] = 1;
    groups.push({ triangleIndices: region });
  }

  return groups;
}

export function extractGroupVertices(geometry, triangleIndices) {
  const posAttr = geometry.attributes.position;
  const out = new Float32Array(triangleIndices.size * 9);
  let i = 0;
  for (const t of triangleIndices) {
    for (let v = 0; v < 3; v++) {
      const idx = t * 3 + v;
      out[i++] = posAttr.getX(idx);
      out[i++] = posAttr.getY(idx);
      out[i++] = posAttr.getZ(idx);
    }
  }
  return out;
}

export function extractGroupNormals(geometry, triangleIndices) {
  const posAttr = geometry.attributes.position;
  const nrmAttr = geometry.attributes.normal;
  const out = new Float32Array(triangleIndices.size * 9);
  let i = 0;

  for (const t of triangleIndices) {
    if (nrmAttr) {
      for (let v = 0; v < 3; v++) {
        const idx = t * 3 + v;
        out[i++] = nrmAttr.getX(idx);
        out[i++] = nrmAttr.getY(idx);
        out[i++] = nrmAttr.getZ(idx);
      }
    } else {
      const ax = posAttr.getX(t * 3), ay = posAttr.getY(t * 3), az = posAttr.getZ(t * 3);
      const bx = posAttr.getX(t * 3 + 1), by = posAttr.getY(t * 3 + 1), bz = posAttr.getZ(t * 3 + 1);
      const cx = posAttr.getX(t * 3 + 2), cy = posAttr.getY(t * 3 + 2), cz = posAttr.getZ(t * 3 + 2);
      const ex = bx - ax, ey = by - ay, ez = bz - az;
      const fx = cx - ax, fy = cy - ay, fz = cz - az;
      let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len; ny /= len; nz /= len;
      for (let v = 0; v < 3; v++) { out[i++] = nx; out[i++] = ny; out[i++] = nz; }
    }
  }
  return out;
}
