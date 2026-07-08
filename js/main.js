/**
 * STL2STEP — main application entry point
 */

import { initViewer, loadGeometry, setWireframe, showFaceGroupColors } from './viewer.js';
import { loadSTLFile, getTriangleCount } from './stlLoader.js';
import { groupFaces } from './faceGrouper.js';
import { fitAllGroups } from './surfaceFitter.js';
import { buildAndExportSTEP, downloadSTEP, BUILD_VERSION } from './brepBuilder.js';
import * as THREE from 'three';

let currentGeometry = null;
let currentFileName = 'model';
let currentGroups = null;
let isBusy = false;

const canvas = document.getElementById('viewport');
const dropZone = document.getElementById('drop-zone');
const dropHint = document.getElementById('drop-hint');
const fileInput = document.getElementById('file-input');
const meshInfo = document.getElementById('mesh-info');
const convertBtn = document.getElementById('convert-btn');
const progressPanel = document.getElementById('progress-panel');
const progressBar = document.getElementById('progress-bar');
const progressLabel = document.getElementById('progress-label');
const creaseSlider = document.getElementById('crease-angle');
const creaseVal = document.getElementById('crease-angle-val');
const schemaSelect = document.getElementById('step-schema');
const wireframeToggle = document.getElementById('wireframe-toggle');
const buildBadge = document.getElementById('build-badge');

if (buildBadge) buildBadge.textContent = BUILD_VERSION;

initViewer(canvas);
wireEvents();

async function handleFile(file) {
  if (isBusy || !file.name.toLowerCase().endsWith('.stl')) {
    if (!file.name.toLowerCase().endsWith('.stl')) alert('Please upload an STL file (.stl).');
    return;
  }

  currentFileName = file.name.replace(/\.stl$/i, '');
  try {
    const { geometry } = await loadSTLFile(file);
    currentGeometry = geometry;
    currentGroups = null;
    loadGeometry(geometry);
    dropHint.classList.add('hidden');

    const triCount = getTriangleCount(geometry);
    geometry.computeBoundingBox();
    const size = new THREE.Vector3();
    geometry.boundingBox.getSize(size);
    meshInfo.textContent = `${triCount.toLocaleString()} triangles · ${size.x.toFixed(1)} × ${size.y.toFixed(1)} × ${size.z.toFixed(1)} mm`;

    convertBtn.disabled = false;
    progressPanel.classList.add('hidden');
  } catch (err) {
    alert(`Could not load STL: ${err.message}`);
  }
}

async function handleConvert() {
  if (!currentGeometry || isBusy) return;

  isBusy = true;
  convertBtn.disabled = true;
  progressPanel.classList.remove('hidden');
  setProgress('Segmenting mesh faces…', 5);

  try {
    await yieldToUI();
    const creaseAngle = parseFloat(creaseSlider.value);
    currentGroups = groupFaces(currentGeometry, creaseAngle);
    showFaceGroupColors(currentGeometry, currentGroups);

    setProgress(`Fitting surfaces (${currentGroups.length} groups)…`, 25);
    await yieldToUI();
    fitAllGroups(currentGroups, currentGeometry);

    const schema = schemaSelect.value;
    const stepContent = await buildAndExportSTEP(
      currentGroups,
      currentGeometry,
      { schema },
      (msg, pct) => setProgress(msg, pct),
    );

    downloadSTEP(stepContent, `${currentFileName}.stp`);
    setProgress('STEP file downloaded!', 100);
  } catch (err) {
    console.error('Conversion failed:', err);
    alert(`Conversion failed: ${err.message}`);
    setProgress('Conversion failed.', 0);
  } finally {
    isBusy = false;
    convertBtn.disabled = false;
    setTimeout(() => progressPanel.classList.add('hidden'), 3000);
  }
}

function setProgress(msg, pct) {
  progressBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  progressLabel.textContent = msg;
}

function yieldToUI() {
  return new Promise(resolve => setTimeout(resolve, 10));
}

function wireEvents() {
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
  });

  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = [...e.dataTransfer.files].find(f => f.name.toLowerCase().endsWith('.stl'));
    if (file) handleFile(file);
  });

  dropZone.addEventListener('click', () => fileInput.click());
  convertBtn.addEventListener('click', handleConvert);

  creaseSlider.addEventListener('input', () => { creaseVal.textContent = creaseSlider.value; });
  wireframeToggle.addEventListener('change', () => setWireframe(wireframeToggle.checked));
}
