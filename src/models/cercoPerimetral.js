import * as THREE from 'three';
import { LOT_POLYGON } from '../scene/terrain.js';
import { getWoodMaterial, getRopeMaterial, getRafiaMaterial } from './materials.js';

/**
 * Cerco Perimetral completo alrededor de los 160.00 m del lote oficial:
 * - Trípodes pequeños de palos de escoba (1.25 m de altura) cada ~8.0 m y en esquinas.
 * - Doble cinta de rafia azul (#1a3a8f) y verde (#1a7a3f) uniendo todos los trípodes.
 * - Deja abierto automáticamente el vano de acceso donde se inserta la Portada en cada opción.
 */

function createFenceTripod(x, z, woodMat, ropeMat) {
  const tripod = new THREE.Group();
  tripod.position.set(x, 0, z);

  const height = 1.25;
  const spread = 0.34;
  const poleR = 0.017;
  const apex = new THREE.Vector3(0, height, 0);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const foot = new THREE.Vector3(Math.cos(a) * spread, 0, Math.sin(a) * spread);
    const dir = new THREE.Vector3().subVectors(apex, foot).normalize();
    const len = foot.distanceTo(apex) + 0.14;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(poleR * 0.9, poleR, len, 7), woodMat);
    pole.position.copy(foot).addScaledVector(dir, len * 0.5);
    pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pole.castShadow = true;
    tripod.add(pole);
  }

  const lash = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 6, 10), ropeMat);
  lash.position.copy(apex);
  lash.rotation.x = Math.PI / 2;
  tripod.add(lash);

  return tripod;
}

function addRafiaSpan(parent, p1, p2, matAzul, matVerde) {
  const levels = [
    { y: 1.05, mat: matAzul, sag: 0.09 },
    { y: 0.62, mat: matVerde, sag: 0.08 }
  ];

  levels.forEach(lvl => {
    const start = new THREE.Vector3(p1.x, lvl.y, p1.z);
    const end = new THREE.Vector3(p2.x, lvl.y, p2.z);
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    mid.y -= lvl.sag;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tubeGeo = new THREE.TubeGeometry(curve, 10, 0.011, 5, false);
    const mesh = new THREE.Mesh(tubeGeo, lvl.mat);
    mesh.castShadow = true;
    parent.add(mesh);
  });
}

/**
 * Construye el cerco completo saltándose el borde de acceso ocupado por la portada.
 * @param {object} entrance - { edgeIndex: number, minT: number, maxT: number, openingCenter: {x,z}, openingWidth: number }
 */
export function createCercoPerimetral(entrance) {
  const cercoGroup = new THREE.Group();
  cercoGroup.name = 'CercoPerimetralGroup';

  const woodMat = getWoodMaterial('broomstick', 0xffffff);
  const ropeMat = getRopeMaterial(0xe7d3a3);
  const rafiaAzul = getRafiaMaterial('azul');
  const rafiaVerde = getRafiaMaterial('verde');

  const n = LOT_POLYGON.length;
  let totalTripods = 0;
  const placedPoints = [];

  function tryAddTripod(x, z) {
    // Evitar duplicar trípodes en vértices compartidos entre aristas
    const dup = placedPoints.some(p => Math.hypot(p.x - x, p.z - z) < 0.25);
    if (!dup) {
      cercoGroup.add(createFenceTripod(x, z, woodMat, ropeMat));
      placedPoints.push({ x, z });
      totalTripods++;
    }
  }

  // Recorrer cada una de las 6 aristas del polígono
  for (let i = 0; i < n; i++) {
    const a = LOT_POLYGON[i];
    const b = LOT_POLYGON[(i + 1) % n];
    const edgeVec = new THREE.Vector2(b.x - a.x, b.z - a.z);
    const edgeLen = edgeVec.length();

    // Si esta es la arista donde va la portada, dividir en tramo izquierdo y derecho
    if (entrance && entrance.edgeIndex === i) {
      const halfOpen = (entrance.openingWidth || 10.6) / 2;
      const centerDist = edgeLen * (entrance.centerRatio ?? 0.5);
      const gapStart = Math.max(0.5, centerDist - halfOpen);
      const gapEnd = Math.min(edgeLen - 0.5, centerDist + halfOpen);

      const segments = [];
      if (gapStart > 0.8) segments.push([0, gapStart]);
      if (edgeLen - gapEnd > 0.8) segments.push([gapEnd, edgeLen]);

      segments.forEach(([d0, d1]) => {
        const segLen = d1 - d0;
        const count = Math.max(1, Math.round(segLen / 8.0));
        const pts = [];
        for (let s = 0; s <= count; s++) {
          const dist = d0 + (segLen * s) / count;
          const t = dist / edgeLen;
          const px = THREE.MathUtils.lerp(a.x, b.x, t);
          const pz = THREE.MathUtils.lerp(a.z, b.z, t);
          pts.push({ x: px, z: pz });
          tryAddTripod(px, pz);
        }
        for (let s = 0; s < pts.length - 1; s++) {
          addRafiaSpan(cercoGroup, pts[s], pts[s + 1], rafiaAzul, rafiaVerde);
        }
      });
      continue;
    }

    // Arista completa sin portada: espaciado ~8.0 m
    const segCount = Math.max(1, Math.round(edgeLen / 8.0));
    const edgePts = [];
    for (let s = 0; s <= segCount; s++) {
      const t = s / segCount;
      const px = THREE.MathUtils.lerp(a.x, b.x, t);
      const pz = THREE.MathUtils.lerp(a.z, b.z, t);
      edgePts.push({ x: px, z: pz });
      tryAddTripod(px, pz);
    }

    for (let s = 0; s < edgePts.length - 1; s++) {
      addRafiaSpan(cercoGroup, edgePts[s], edgePts[s + 1], rafiaAzul, rafiaVerde);
    }
  }

  cercoGroup.userData = {
    title: 'Cerco Perimetral de Trípodes (Rafia Azul y Verde)',
    category: 'Delimitación Oficial 160 m',
    desc: 'Trípodes de palos de escoba de 1.25 m espaciados cada ~8 m rodeando todo el lote, unidos por doble línea de rafia azul y verde.',
    specs: [
      { label: 'Trípodes en escena', val: `${totalTripods} unidades (~8 m c/u)` },
      { label: 'Palos usados', val: `${totalTripods * 3} de 75 disponibles` },
      { label: 'Altura trípode', val: '1.25 m (palos 1.40 m)' },
      { label: 'Cintas', val: 'Rafia Azul y Verde (2 niveles)' }
    ]
  };

  return cercoGroup;
}
