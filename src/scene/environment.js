import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { isInsideLot } from './terrain.js';

/**
 * Entorno optimizado del Parque do Peão (Barretos/SP):
 * - Cielo físico (Sky) + PMREMGenerator para iluminación ambiental PBR real.
 * - Carga diferida (lazy import) de @dgreenheck/ez-tree para abrir la escena en < 1s.
 * - Matas de pasto 3D instanciadas (1 solo draw call).
 */
export function createEnvironment(scene, renderer, { onTreesLoaded } = {}) {
  const envGroup = new THREE.Group();
  envGroup.name = 'EnvironmentGroup';

  // 1. Cielo Físico + Generador PMREM para iluminación IBL real
  const sky = new Sky();
  sky.scale.setScalar(4500);
  envGroup.add(sky);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let envRT = null;
  const sunVec = new THREE.Vector3();

  function updateSkyAndIBL(mode) {
    const uniforms = sky.material.uniforms;

    if (mode === 'day') {
      uniforms['turbidity'].value = 4.2;
      uniforms['rayleigh'].value = 1.45;
      uniforms['mieCoefficient'].value = 0.004;
      uniforms['mieDirectionalG'].value = 0.82;
      const phi = THREE.MathUtils.degToRad(90 - 46);
      const theta = THREE.MathUtils.degToRad(142);
      sunVec.setFromSphericalCoords(1, phi, theta);
      sky.visible = true;
      scene.environmentIntensity = 0.85;
    } else if (mode === 'sunset') {
      uniforms['turbidity'].value = 9.5;
      uniforms['rayleigh'].value = 3.1;
      uniforms['mieCoefficient'].value = 0.008;
      uniforms['mieDirectionalG'].value = 0.88;
      const phi = THREE.MathUtils.degToRad(90 - 6.5);
      const theta = THREE.MathUtils.degToRad(112);
      sunVec.setFromSphericalCoords(1, phi, theta);
      sky.visible = true;
      scene.environmentIntensity = 0.65;
    } else {
      uniforms['turbidity'].value = 1.5;
      uniforms['rayleigh'].value = 0.25;
      uniforms['mieCoefficient'].value = 0.002;
      uniforms['mieDirectionalG'].value = 0.6;
      const phi = THREE.MathUtils.degToRad(90 + 18);
      const theta = THREE.MathUtils.degToRad(-60);
      sunVec.setFromSphericalCoords(1, phi, theta);
      sky.visible = false;
      scene.environmentIntensity = 0.22;
    }

    uniforms['sunPosition'].value.copy(sunVec);

    if (mode !== 'night') {
      if (envRT) envRT.dispose();
      const bakeScene = new THREE.Scene();
      const bakeSky = new Sky();
      bakeSky.scale.setScalar(100);
      Object.keys(uniforms).forEach(k => {
        if (bakeSky.material.uniforms[k]) {
          bakeSky.material.uniforms[k].value = uniforms[k].value;
        }
      });
      bakeScene.add(bakeSky);
      envRT = pmremGenerator.fromScene(bakeScene, 0.04);
      scene.environment = envRT.texture;
      bakeSky.geometry.dispose();
      bakeSky.material.dispose();
    } else {
      scene.environment = null;
    }
  }

  // 2. Bosque Perimetral diferido con @dgreenheck/ez-tree (3 arquetipos ligeros, 16 árboles)
  const treesGroup = new THREE.Group();
  treesGroup.name = 'PerimeterTreesGroup';
  envGroup.add(treesGroup);

  async function loadTreesAsync() {
    try {
      const { Tree } = await import('@dgreenheck/ez-tree');
      const archetypeSpecs = [
        { preset: 'Oak Small', seed: 1041, targetHeight: 8.8 },
        { preset: 'Ash Small', seed: 2219, targetHeight: 8.2 },
        { preset: 'Pine Small', seed: 3307, targetHeight: 9.8 }
      ];

      const archetypes = [];
      for (const spec of archetypeSpecs) {
        const tree = new Tree();
        tree.loadPreset(spec.preset);
        tree.options.seed = spec.seed;
        if (tree.options.leaves?.count) {
          tree.options.leaves.count = Math.max(4, Math.round(tree.options.leaves.count * 0.6));
        }
        tree.generate();

        const box = new THREE.Box3().setFromObject(tree);
        const rawH = Math.max(0.5, box.max.y - box.min.y);
        tree.scale.setScalar(spec.targetHeight / rawH);
        archetypes.push(tree);
      }

      const treePlacements = [
        // Franja norte detrás del lote
        [-34, -14, 0, 1.05], [-21, -15, 2, 1.08], [-8, -17, 1, 0.96],
        [6, -15, 0, 1.02], [20, -15, 2, 1.0], [34, -14, 1, 1.05],
        [-42, -22, 2, 1.12], [0, -24, 0, 1.12], [40, -22, 2, 1.08],
        // Franja sur fuera de accesos
        [-36, 15, 1, 0.95], [-19, 16, 0, 1.02], [-2, 17, 2, 1.0],
        [14, 18, 1, 0.96], [39, 20, 0, 1.06],
        // Flancos lejanos (sin bloquear frentes de entrada)
        [-47, -11, 2, 1.0], [47, -11, 0, 0.98]
      ];

      treePlacements.forEach(([tx, tz, archIdx, mult], idx) => {
        const clone = archetypes[archIdx % archetypes.length].clone();
        clone.position.set(tx, -0.04, tz);
        clone.rotation.y = ((idx * 137.5) % 360) * (Math.PI / 180);
        clone.scale.multiplyScalar(mult);

        // Solo proyectan sombra árboles cercanos al lote para ahorrar GPU
        const isClose = Math.abs(tx) <= 38 && Math.abs(tz) <= 18;
        clone.traverse(obj => {
          if (obj.isMesh) {
            obj.castShadow = isClose;
            obj.receiveShadow = true;
          }
        });
        treesGroup.add(clone);
      });

      if (onTreesLoaded) onTreesLoaded();
    } catch (err) {
      console.warn('No se pudieron cargar los árboles diferidos:', err);
    }
  }

  // Cargar árboles después de pintar el primer frame del campamento
  setTimeout(loadTreesAsync, 120);

  // 3. Pasto 3D Instanciado (1 draw call optimizado)
  const grassGroup = new THREE.Group();
  grassGroup.name = 'InstancedGrassGroup';

  const bladeGeo = buildGrassTuftGeometry();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide
  });

  const isMobile = window.innerWidth <= 768;
  const tuftCount = isMobile ? 1200 : 3200;
  const grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, tuftCount);
  grassMesh.receiveShadow = true;
  grassMesh.castShadow = false;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = 918273;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let placed = 0;
  let attempts = 0;
  while (placed < tuftCount && attempts < tuftCount * 4) {
    attempts++;
    const nearLot = rand() < 0.36;
    const x = nearLot ? (rand() * 68 - 34) : (rand() * 112 - 56);
    const z = nearLot ? (rand() * 18 - 9) : (rand() * 60 - 30);

    if (isInsideLot(x, z, 1.35)) continue;

    dummy.position.set(x, isInsideLot(x, z, 0) ? 0.0 : -0.04, z);
    dummy.rotation.y = rand() * Math.PI;
    const sc = 0.78 + rand() * 0.85;
    dummy.scale.set(sc, sc * (0.8 + rand() * 0.55), sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placed, dummy.matrix);

    const gHue = 0.25 + (rand() - 0.5) * 0.05;
    const gSat = 0.42 + rand() * 0.16;
    const gLight = 0.24 + rand() * 0.12;
    color.setHSL(gHue, gSat, gLight);
    grassMesh.setColorAt(placed, color);
    placed++;
  }
  grassMesh.count = placed;
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassGroup.add(grassMesh);
  envGroup.add(grassGroup);

  scene.add(envGroup);

  function setVegetationVisible(visible) {
    treesGroup.visible = visible;
    grassGroup.visible = visible;
  }

  return {
    envGroup,
    treesGroup,
    grassGroup,
    updateSkyAndIBL,
    setVegetationVisible
  };
}

function buildGrassTuftGeometry() {
  const w = 0.17;
  const h = 0.24;
  const positions = new Float32Array([
    -w, 0, 0,   w, 0, 0,   w * 0.55, h, 0.03,
    -w, 0, 0,   w * 0.55, h, 0.03,   -w * 0.55, h, -0.03,
    0, 0, -w,   0, 0, w,   0.03, h, w * 0.55,
    0, 0, -w,   0.03, h, w * 0.55,   -0.03, h, -w * 0.55
  ]);
  const normals = new Float32Array([
    0, 0.5, 0.86,   0, 0.5, 0.86,   0, 0.6, 0.8,
    0, 0.5, 0.86,   0, 0.6, 0.8,    0, 0.6, 0.8,
    0.86, 0.5, 0,   0.86, 0.5, 0,   0.8, 0.6, 0,
    0.86, 0.5, 0,   0.8, 0.6, 0,    0.8, 0.6, 0
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geo;
}
