import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let renderer, camera, scene, controls, meshGroup, currentMesh;

export function initViewer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f1419);

  const aspect = canvas.clientWidth / canvas.clientHeight || 1;
  camera = new THREE.PerspectiveCamera(45, aspect, 0.01, 10000);
  camera.position.set(2, 2, 2);

  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;

  meshGroup = new THREE.Group();
  scene.add(meshGroup);

  const ambient = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambient);
  const dir1 = new THREE.DirectionalLight(0xffffff, 1.2);
  dir1.position.set(3, 5, 4);
  scene.add(dir1);
  const dir2 = new THREE.DirectionalLight(0x88aaff, 0.4);
  dir2.position.set(-4, -2, -3);
  scene.add(dir2);

  const grid = new THREE.GridHelper(10, 20, 0x334455, 0x1a2530);
  grid.position.y = -0.001;
  scene.add(grid);

  window.addEventListener('resize', () => resize(canvas));
  resize(canvas);
  animate();
}

function resize(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

export function loadGeometry(geometry) {
  if (currentMesh) {
    meshGroup.remove(currentMesh);
    currentMesh.geometry.dispose();
    currentMesh.material.dispose();
    currentMesh = null;
  }

  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);

  const material = new THREE.MeshStandardMaterial({
    color: 0x4a9eff,
    metalness: 0.15,
    roughness: 0.45,
    flatShading: false,
  });

  currentMesh = new THREE.Mesh(geometry, material);
  meshGroup.add(currentMesh);

  const dist = maxDim * 2.2;
  camera.position.set(dist, dist * 0.8, dist);
  controls.target.set(0, 0, 0);
  controls.update();
}

export function setWireframe(enabled) {
  if (currentMesh?.material) currentMesh.material.wireframe = enabled;
}

export function getCurrentMesh() {
  return currentMesh;
}

export function showFaceGroupColors(geometry, groups) {
  if (!currentMesh) return;
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  const palette = [
    0x4a9eff, 0xff9a3c, 0x7dd67d, 0xc084fc, 0xf472b6,
    0xfbbf24, 0x34d399, 0x60a5fa, 0xf87171, 0xa78bfa,
  ];
  groups.forEach((g, gi) => {
    const c = new THREE.Color(palette[gi % palette.length]);
    for (const t of g.triangleIndices) {
      for (let v = 0; v < 3; v++) {
        const idx = (t * 3 + v) * 3;
        colors[idx] = c.r; colors[idx + 1] = c.g; colors[idx + 2] = c.b;
      }
    }
  });
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  currentMesh.material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.1,
    roughness: 0.5,
  });
}
