import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Tree } from '@dgreenheck/ez-tree';
import { isInsideLot } from './terrain.js';

/**
 * Entorno fotorrealista del Parque do Peão (Barretos/SP):
 * - Cielo físico (Sky) + PMREMGenerator para iluminación ambiental PBR real.
 * - Árboles 3D procedurales (@dgreenheck/ez-tree) a escala real (6–12 m) alrededor del lote.
 * - Matas de pasto 3D instanciadas (1 solo draw call) para romper la planicie del césped.
 */
export function createEnvironment(scene, renderer) {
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
      const phi = THREE.MathUtils.degToRad(90 - 46); // Elevación solar ~46°
      const theta = THREE.MathUtils.degToRad(142);
      sunVec.setFromSphericalCoords(1, phi, theta);
      sky.visible = true;
      scene.environmentIntensity = 0.85;
    } else if (mode === 'sunset') {
      uniforms['turbidity'].value = 9.5;
      uniforms['rayleigh'].value = 3.1;
      uniforms['mieCoefficient'].value = 0.008;
      uniforms['mieDirectionalG'].value = 0.88;
      const phi = THREE.MathUtils.degToRad(90 - 6.5); // Atardecer bajo dorado
      const theta = THREE.MathUtils.degToRad(112);
      sunVec.setFromSphericalCoords(1, phi, theta);
      sky.visible = true;
      scene.environmentIntensity = 0.65;
    } else {
      // Noche: cielo oscuro con estrellas en lights.js, IBL muy tenue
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
      // Hornear mapa ambiental desde el Sky sin el resto de mallas para velocidad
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

  // 2. Bosque Perimetral con @dgreenheck/ez-tree (6 arquetipos clonados)
  const treesGroup = new THREE.Group();
  treesGroup.name = 'PerimeterTreesGroup';

  const archetypeSpecs = [
    { preset: 'Oak Medium', seed: 1041, targetHeight: 10.5 },
    { preset: 'Ash Medium', seed: 2219, targetHeight: 9.2 },
    { preset: 'Pine Medium', seed: 3307, targetHeight: 11.4 },
    { preset: 'Oak Small', seed: 4412, targetHeight: 7.4 },
    { preset: 'Aspen Medium', seed: 5521, targetHeight: 8.6 },
    { preset: 'Bush 2', seed: 6601, targetHeight: 2.2 }
  ];

  const archetypes = [];
  for (const spec of archetypeSpecs) {
    try {
      const tree = new Tree();
      tree.loadPreset(spec.preset);
      tree.options.seed = spec.seed;
      tree.generate();

      const box = new THREE.Box3().setFromObject(tree);
      const rawH = Math.max(0.5, box.max.y - box.min.y);
      const scaleFactor = spec.targetHeight / rawH;
      tree.scale.setScalar(scaleFactor);

      tree.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      archetypes.push(tree);
    } catch (err) {
      console.warn(`No se pudo generar árbol ez-tree (${spec.preset}):`, err);
    }
  }

  // Posiciones reales despejando el lote de 65x15m y las 3 zonas de acceso frontal
  const treePlacements = [
    // Franja norte detrás del lote (Z = -13..-28)
    [-38, -14, 0, 1.05], [-29, -17, 1, 0.95], [-19, -15, 2, 1.1], [-9, -18, 0, 0.92],
    [1, -15, 4, 1.0], [11, -17, 1, 1.08], [21, -15, 2, 0.96], [31, -16, 0, 1.04],
    [41, -14, 3, 1.1], [-44, -22, 2, 1.15], [-14, -24, 2, 1.12], [16, -24, 0, 1.14],
    [39, -23, 1, 1.05],
    // Franja sur fuera de accesos (Z = +14..+24)
    [-38, 15, 1, 0.95], [-27, 17, 0, 1.02], [-16, 15, 4, 0.92], [-5, 18, 2, 1.05],
    [7, 15, 3, 1.0], [15, 20, 1, 0.96], [39, 21, 0, 1.08],
    // Flancos lejanos izquierdo y derecho (sin tapar portadas)
    [-46, -11, 3, 1.0], [-47, 11, 4, 0.94], [47, -11, 3, 0.98], [46, 12, 1, 1.02],
    // Arbustos decorativos cercanos a esquinas exteriores
    [-36, -10.5, 5, 1.1], [35, -10.5, 5, 1.0], [-36, 10.8, 5, 0.95], [17.5, 11.2, 5, 1.05]
  ];

  if (archetypes.length > 0) {
    treePlacements.forEach(([tx, tz, archIdx, mult], idx) => {
      const base = archetypes[archIdx % archetypes.length];
      const clone = base.clone();
      clone.position.set(tx, -0.04, tz);
      clone.rotation.y = ((idx * 137.5) % 360) * (Math.PI / 180);
      clone.scale.multiplyScalar(mult);
      treesGroup.add(clone);
    });
  }
  envGroup.add(treesGroup);

  // 3. Pasto 3D Instanciado (1 draw call para miles de matas reales)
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
  const tuftCount = isMobile ? 2200 : 6200;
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
    // Distribuir 35% cerca de los bordes del lote y 65% en la pradera exterior inmediata
    const nearLot = rand() < 0.38;
    const x = nearLot ? (rand() * 68 - 34) : (rand() * 116 - 58);
    const z = nearLot ? (rand() * 18 - 9) : (rand() * 64 - 32);

    // Evitar el núcleo interior donde irán carpas/patio; dejar pasto en bordes perimetrales y exterior
    const deepInside = isInsideLot(x, z, 1.35);
    if (deepInside) continue;

    dummy.position.set(x, isInsideLot(x, z, 0) ? 0.0 : -0.04, z);
    dummy.rotation.y = rand() * Math.PI;
    const sc = 0.75 + rand() * 0.85;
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
  // 2 láminas cruzadas formando una mata ligera (4 triángulos)
  const w = 0.16;
  const h = 0.22;
  const positions = new Float32Array([
    // Plano 1
    -w, 0, 0,   w, 0, 0,   w * 0.55, h, 0.03,
    -w, 0, 0,   w * 0.55, h, 0.03,   -w * 0.55, h, -0.03,
    // Plano 2 cruzado a 90°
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
