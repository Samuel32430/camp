import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { createTerrain } from './scene/terrain.js';
import { createEnvironment } from './scene/environment.js';
import { createLights } from './scene/lights.js';
import { createPostProcessing } from './scene/postprocessing.js';
import { createLucesNocturnas } from './scene/lucesNocturnas.js';
import { createInteriorCarpa } from './models/interiorCarpa.js';
import { updateBanderas } from './models/banderas.js';
import { createLayoutManager } from './layouts/layoutManager.js';
import { createCotas } from './ui/cotas.js';
import { setupHUD } from './ui/hud.js';
import { createCinematicCamera } from './ui/cinematicCamera.js';

// ==========================================
// 1. INICIALIZACIÓN DE ESCENA Y RENDERER
// ==========================================
const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x93c5fd);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  350
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
  stencil: false,
  depth: true
});
renderer.setSize(window.innerWidth, window.innerHeight);

function getOptimalPixelRatio() {
  const isMobile = window.innerWidth <= 768;
  return Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.5);
}

renderer.setPixelRatio(getOptimalPixelRatio());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Optimización clave: no recalcular mapas de sombra en cada frame cuando la escena es estática
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
container.appendChild(renderer.domElement);

window.__campRenderer = renderer;

function requestShadowUpdate() {
  renderer.shadowMap.needsUpdate = true;
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 1.5;
controls.maxDistance = 120;

// ==========================================
// 2. TERRENO, ENTORNO, ILUMINACIÓN Y POSTPROCESADO
// ==========================================
const terrainController = createTerrain(scene);
const environmentController = createEnvironment(scene, renderer, {
  onTreesLoaded: requestShadowUpdate
});
const lightsController = createLights(scene, environmentController);
const postProcessing = createPostProcessing(renderer, scene, camera);

const lucesController = createLucesNocturnas();
scene.add(lucesController.lucesNocturnasGroup);

const interiorController = createInteriorCarpa();
scene.add(interiorController.interiorGroup);

const cotasController = createCotas(scene);

// ==========================================
// 3. MOTOR DE 3 ESCENARIOS (943.75 m² · 39 CARPAS · 14 TENDEDEROS)
// ==========================================
const layoutManager = createLayoutManager({
  scene,
  terrainController,
  cotasController,
  lucesController,
  interiorController
});

layoutManager.onChange(() => {
  requestShadowUpdate();
});

const initialLayout = layoutManager.setScenario('opt1');
camera.position.set(...initialLayout.cameras.iso.pos);
controls.target.set(...initialLayout.cameras.iso.target);
controls.update();
requestShadowUpdate();

// Sincronizar modos de hora (Día / Atardecer / Noche)
const origSetTimeMode = lightsController.setTimeMode;
lightsController.setTimeMode = (mode) => {
  origSetTimeMode(mode);
  lucesController.setLucesNocturnasMode(mode);
  postProcessing.setTimeMode(mode);
  requestShadowUpdate();
};

const cinematicController = createCinematicCamera({
  camera,
  controls,
  renderer,
  layoutManager,
  renderFrame: () => postProcessing.render()
});

// ==========================================
// 4. INTERFAZ HUD E INSPECTOR RAYCASTER
// ==========================================
const hud = setupHUD({
  camera,
  controls,
  layoutManager,
  cotasController,
  zonesGroup: terrainController.zonesGroup,
  environmentController,
  lightsController,
  postProcessing,
  requestShadowUpdate,
  cinematicController
});

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

window.addEventListener('click', (event) => {
  if (
    event.target.closest('.glass-panel') ||
    event.target.closest('button') ||
    event.target.closest('label')
  ) {
    return;
  }

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(scene.children, true);

  if (intersects.length > 0) {
    let current = intersects[0].object;
    let foundData = null;

    while (current && current !== scene) {
      if (current.userData && current.userData.title) {
        foundData = current.userData;
        break;
      }
      current = current.parent;
    }

    if (foundData) {
      hud.showInspector(foundData);
    }
  }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.setPixelRatio(getOptimalPixelRatio());
  postProcessing.setSize(w, h);
});

// ==========================================
// 5. BUCLE DE ANIMACIÓN
// ==========================================
function animate() {
  requestAnimationFrame(animate);

  const nowSec = performance.now() / 1000;
  updateBanderas(nowSec);

  hud.updateCameraAnimation(performance.now());
  cinematicController.update(performance.now());
  controls.update();
  postProcessing.render();
}

animate();
