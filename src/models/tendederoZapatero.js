import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getWoodMaterial, getRopeMaterial, getCanvasMaterial } from './materials.js';

/**
 * Módulo pionero combinado de Tendedero + Zapatero (1.15 m × 0.85 m × 1.02 m)
 * con geometrías pre-fusionadas (4–5 mallas totales en lugar de 18 por módulo).
 */

const poleRadius = 0.017;
const tripodHeight = 1.02;
const spanLength = 1.15;

let sharedWoodGeo = null;
let sharedLashGeo = null;
let sharedShoesGeo = null;
let sharedClothLeftGeo = null;
let sharedClothRightGeo = null;

const shoeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

function prepForMerge(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  Object.keys(g.attributes).forEach(k => {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') {
      g.deleteAttribute(k);
    }
  });
  return g;
}

function initSharedGeos() {
  if (sharedWoodGeo) return;

  const legLen = Math.hypot(tripodHeight, 0.36);
  const legGeo = new THREE.CylinderGeometry(poleRadius * 0.9, poleRadius, legLen, 6);
  const crossGeo = new THREE.CylinderGeometry(poleRadius * 0.92, poleRadius * 0.92, spanLength + 0.20, 6);
  const lashGeo = new THREE.TorusGeometry(0.036, 0.009, 5, 8);
  const shoeGeo = new THREE.BoxGeometry(0.11, 0.08, 0.24);

  const halfSpan = spanLength / 2;
  const woodParts = [];
  const lashParts = [];

  for (const sx of [-halfSpan, halfSpan]) {
    const apex = new THREE.Vector3(sx, tripodHeight, 0);
    const feet = [
      new THREE.Vector3(sx, 0, 0.34),
      new THREE.Vector3(sx - 0.16, 0, -0.28),
      new THREE.Vector3(sx + 0.16, 0, -0.28)
    ];

    feet.forEach(foot => {
      const dir = new THREE.Vector3().subVectors(apex, foot).normalize();
      const mid = new THREE.Vector3().copy(foot).lerp(apex, 0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const g = prepForMerge(legGeo);
      g.applyQuaternion(q);
      g.translate(mid.x, mid.y, mid.z);
      woodParts.push(g);
    });

    const lg = prepForMerge(lashGeo);
    lg.rotateX(Math.PI / 2);
    lg.translate(apex.x, apex.y, apex.z);
    lashParts.push(lg);
  }

  // Travesaño superior + 2 travesaños zapatero
  const topBar = prepForMerge(crossGeo);
  topBar.rotateZ(Math.PI / 2);
  topBar.translate(0, tripodHeight - 0.04, 0);
  woodParts.push(topBar);

  for (const bz of [-0.11, 0.11]) {
    const bar = prepForMerge(crossGeo);
    bar.rotateZ(Math.PI / 2);
    bar.translate(0, 0.24, bz);
    woodParts.push(bar);
  }

  sharedWoodGeo = mergeGeometries(woodParts, false);
  sharedLashGeo = mergeGeometries(lashParts, false);

  // 4 zapatos fusionados
  const shoeParts = [];
  [-0.30, 0.26].forEach(px => {
    for (const dx of [-0.065, 0.065]) {
      const sg = prepForMerge(shoeGeo);
      sg.translate(px + dx, 0.29, 0);
      shoeParts.push(sg);
    }
  });
  sharedShoesGeo = mergeGeometries(shoeParts, false);

  // Toallas curvas por par
  const baseCloth = new THREE.PlaneGeometry(0.28, 0.44, 3, 4);
  const pos = baseCloth.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * 16) * 0.016 * (0.5 - y));
  }
  baseCloth.computeVertexNormals();

  sharedClothLeftGeo = mergeGeometries([
    prepForMerge(baseCloth).translate(-0.28, tripodHeight - 0.27, 0.03),
    prepForMerge(baseCloth).translate(-0.28, tripodHeight - 0.27, -0.03)
  ], false);

  sharedClothRightGeo = mergeGeometries([
    prepForMerge(baseCloth).translate(0.24, tripodHeight - 0.27, 0.03),
    prepForMerge(baseCloth).translate(0.24, tripodHeight - 0.27, -0.03)
  ], false);
}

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

  const woodMesh = new THREE.Mesh(sharedWoodGeo, getWoodMaterial('broomstick', 0xffffff));
  woodMesh.castShadow = true;
  group.add(woodMesh);

  group.add(new THREE.Mesh(sharedLashGeo, getRopeMaterial(0xe7d3a3)));

  const shoesMesh = new THREE.Mesh(sharedShoesGeo, shoeMat);
  shoesMesh.castShadow = true;
  group.add(shoesMesh);

  const clothColors = type === 'varones' ? [0x38bdf8, 0x1d4ed8] : [0xf43f5e, 0xa855f7];
  const tLeft = new THREE.Mesh(sharedClothLeftGeo, getCanvasMaterial(clothColors[0], { roughness: 0.9 }));
  tLeft.castShadow = true;
  group.add(tLeft);

  const tRight = new THREE.Mesh(sharedClothRightGeo, getCanvasMaterial(clothColors[1], { roughness: 0.9 }));
  tRight.castShadow = true;
  group.add(tRight);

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
