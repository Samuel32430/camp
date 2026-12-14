import * as THREE from 'three';
import { getWoodMaterial, getRopeMaterial, getCanvasMaterial } from './materials.js';

/**
 * Módulo pionero combinado de Tendedero + Zapatero (1.15 m × 0.85 m × 1.05 m).
 * Construido con palos de escoba, amarres en driza, ropa/toallas colgadas y zapatero elevado.
 * Existen 14 unidades en total (7 Varones + 7 Mujeres), ubicadas entre carpas de la misma clase.
 */

const poleRadius = 0.017;
const tripodHeight = 1.02;
const spanLength = 1.15;

let sharedLegGeo = null;
let sharedCrossGeo = null;
let sharedShoeGeo = null;
let sharedLashGeo = null;
let sharedClothGeo = null;

function initSharedGeos() {
  if (sharedLegGeo) return;
  const legLen = Math.hypot(tripodHeight, 0.36);
  sharedLegGeo = new THREE.CylinderGeometry(poleRadius * 0.9, poleRadius, legLen, 7);
  sharedCrossGeo = new THREE.CylinderGeometry(poleRadius * 0.92, poleRadius * 0.92, spanLength + 0.20, 7);
  sharedShoeGeo = new THREE.BoxGeometry(0.11, 0.08, 0.24);
  sharedLashGeo = new THREE.TorusGeometry(0.036, 0.009, 6, 10);

  // Toalla/camiseta con caída natural curva
  const clothGeo = new THREE.PlaneGeometry(0.28, 0.44, 4, 6);
  const pos = clothGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const wave = Math.sin(x * 16) * 0.016 * (0.5 - y);
    pos.setZ(i, wave);
  }
  clothGeo.computeVertexNormals();
  sharedClothGeo = clothGeo;
}

const shoeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

export function createTendederoZapatero({
  id = 1,
  type = 'varones',
  claseNombre = 'Unidad',
  sharedCount = 2,
  position = [0, 0, 0],
  rotationY = 0
} = {}) {
  initSharedGeos();

  const group = new THREE.Group();
  group.name = `Tendedero_${type}_${id}`;
  group.position.set(position[0], position[1], position[2]);
  group.rotation.y = rotationY;

  const woodMat = getWoodMaterial('broomstick', 0xffffff);
  const ropeMat = getRopeMaterial(0xe7d3a3);

  const halfSpan = spanLength / 2;

  // 2 Trípodes laterales
  for (const sx of [-halfSpan, halfSpan]) {
    const apex = new THREE.Vector3(sx, tripodHeight, 0);
    const feet = [
      new THREE.Vector3(sx, 0, 0.34),
      new THREE.Vector3(sx - 0.16, 0, -0.28),
      new THREE.Vector3(sx + 0.16, 0, -0.28)
    ];

    feet.forEach(foot => {
      const dir = new THREE.Vector3().subVectors(apex, foot).normalize();
      const leg = new THREE.Mesh(sharedLegGeo, woodMat);
      leg.position.copy(foot).lerp(apex, 0.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      leg.castShadow = true;
      group.add(leg);
    });

    const lash = new THREE.Mesh(sharedLashGeo, ropeMat);
    lash.position.copy(apex);
    lash.rotation.x = Math.PI / 2;
    group.add(lash);
  }

  // Travesaño superior (Tendedero)
  const topBar = new THREE.Mesh(sharedCrossGeo, woodMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, tripodHeight - 0.04, 0);
  topBar.castShadow = true;
  group.add(topBar);

  // 2 Travesaños inferiores paralelos (Zapatero elevado)
  for (const bz of [-0.11, 0.11]) {
    const bar = new THREE.Mesh(sharedCrossGeo, woodMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.24, bz);
    bar.castShadow = true;
    group.add(bar);
  }

  // 2 Toallas colgadas con color acorde al sector
  const clothColors = type === 'varones' ? [0x38bdf8, 0x1d4ed8] : [0xf43f5e, 0xa855f7];
  [-0.28, 0.24].forEach((tx, idx) => {
    const towelMat = getCanvasMaterial(clothColors[idx], { roughness: 0.9 });
    const t1 = new THREE.Mesh(sharedClothGeo, towelMat);
    t1.position.set(tx, tripodHeight - 0.27, 0.03);
    t1.castShadow = true;
    group.add(t1);

    const t2 = new THREE.Mesh(sharedClothGeo, towelMat);
    t2.position.set(tx, tripodHeight - 0.27, -0.03);
    t2.castShadow = true;
    group.add(t2);
  });

  // 2 Pares de zapatos en el zapatero elevado
  [-0.30, 0.26].forEach(px => {
    for (const dx of [-0.065, 0.065]) {
      const shoe = new THREE.Mesh(sharedShoeGeo, shoeMat);
      shoe.position.set(px + dx, 0.29, 0);
      shoe.castShadow = true;
      group.add(shoe);
    }
  });

  group.userData = {
    title: `Tendedero-Zapatero #${id} (${type === 'varones' ? 'Varones' : 'Mujeres'} · ${claseNombre})`,
    category: 'Construcción Pionera Compartida',
    desc: `Módulo combinado de tendedero y zapatero compartido entre ${sharedCount} carpas de la clase ${claseNombre} para optimizar el stock de 126 palos.`,
    specs: [
      { label: 'Clase', val: claseNombre },
      { label: 'Carpas que atiende', val: `${sharedCount} carpas` },
      { label: 'Medidas', val: '1.15 m × 0.85 m × 1.02 m' },
      { label: 'Estructura', val: '2 trípodes + 3 travesaños' }
    ]
  };

  return group;
}
