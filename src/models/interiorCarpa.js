import * as THREE from 'three';
import { getWoodMaterial } from './materials.js';

/**
 * Amoblado interior detallado adaptado a la carpa oficial de 3.00 m × 2.00 m.
 * Se reposiciona dinámicamente dentro de la Carpa #1 del escenario activo.
 */
export function createInteriorCarpa() {
  const group = new THREE.Group();
  group.name = 'InteriorCarpaDetallado';

  // 1. Piso Aislante Térmico (1.76 m × 2.65 m)
  const tarpMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.92
  });
  const tarp = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 2.65), tarpMat);
  tarp.rotation.x = -Math.PI / 2;
  tarp.position.set(0, 0.145, 0);
  tarp.receiveShadow = true;
  group.add(tarp);

  // 2. 4 Colchonetas y Sacos de Dormir con mochilas
  const sleepingColors = [0x0284c7, 0x059669, 0xd97706, 0x7c3aed];
  const matMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

  const matWidth = 0.36;
  const matLength = 1.85;
  const spacing = 0.42;

  for (let i = 0; i < 4; i++) {
    const bagGroup = new THREE.Group();
    const xPos = -0.63 + i * spacing;
    bagGroup.position.set(xPos, 0.14, -0.15);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(matWidth, 0.04, matLength), matMat);
    pad.position.y = 0.03;
    pad.castShadow = true;
    bagGroup.add(pad);

    const bagMat = new THREE.MeshStandardMaterial({
      color: sleepingColors[i],
      roughness: 0.7,
      metalness: 0.08
    });
    const sleepingBag = new THREE.Mesh(new THREE.BoxGeometry(matWidth * 0.9, 0.12, matLength * 0.85), bagMat);
    sleepingBag.position.set(0, 0.09, 0.10);
    sleepingBag.castShadow = true;
    bagGroup.add(sleepingBag);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(matWidth * 0.82, 0.08, 0.26), pillowMat);
    pillow.position.set(0, 0.13, -matLength / 2 + 0.20);
    pillow.castShadow = true;
    bagGroup.add(pillow);

    const backpack = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.32, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.8 })
    );
    backpack.position.set(0, 0.17, -matLength / 2 - 0.14);
    backpack.castShadow = true;
    bagGroup.add(backpack);

    group.add(bagGroup);
  }

  // 3. Linterna Colgante Interior
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0, 1.24, 0.1);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.24, 4),
    new THREE.MeshBasicMaterial({ color: 0x000000 })
  );
  cord.position.y = 0.12;
  lanternGroup.add(cord);

  const lanternBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.13, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
  );
  lanternGroup.add(lanternBody);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.07, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lanternGlass.position.y = -0.02;
  lanternGroup.add(lanternGlass);

  const interiorLight = new THREE.PointLight(0xf59e0b, 1.6, 4.5);
  interiorLight.position.y = -0.04;
  interiorLight.castShadow = false;
  lanternGroup.add(interiorLight);

  group.add(lanternGroup);

  // Cumbrera interior visible
  const ridgePole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 2.75, 8),
    getWoodMaterial('broomstick')
  );
  ridgePole.rotation.x = Math.PI / 2;
  ridgePole.position.set(0, 1.41, 0);
  group.add(ridgePole);

  function setInteriorTransform(pos, rotY) {
    group.position.set(pos[0], pos[1], pos[2]);
    group.rotation.y = rotY;
  }

  return { interiorGroup: group, interiorLight, setInteriorTransform };
}
