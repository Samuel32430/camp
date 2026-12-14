import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOT_POLYGON } from '../scene/terrain.js';
import { getWoodMaterial, getRopeMaterial, getRafiaMaterial } from './materials.js';

/**
 * Cerco Perimetral completo alrededor de los 160.00 m del lote oficial:
 * Fusiona todo el cerco en solo 4 mallas globales (madera, driza, rafia azul, rafia verde)
 * para reducir de ~145 draw calls a únicamente 4.
 */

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

export function createCercoPerimetral(entrance) {
  const cercoGroup = new THREE.Group();
  cercoGroup.name = 'CercoPerimetralGroup';

  const woodParts = [];
  const ropeParts = [];
  const azulParts = [];
  const verdeParts = [];

  const height = 1.25;
  const spread = 0.34;
  const poleR = 0.017;
  const legLen = Math.hypot(height, spread) + 0.14;
  const basePoleGeo = new THREE.CylinderGeometry(poleR * 0.9, poleR, legLen, 6);
  const baseLashGeo = new THREE.TorusGeometry(0.042, 0.01, 5, 8);

  const n = LOT_POLYGON.length;
  let totalTripods = 0;
  const placedPoints = [];

  function tryAddTripod(x, z) {
    const dup = placedPoints.some(p => Math.hypot(p.x - x, p.z - z) < 0.25);
    if (dup) return;
    placedPoints.push({ x, z });
    totalTripods++;

    const apex = new THREE.Vector3(0, height, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const foot = new THREE.Vector3(Math.cos(a) * spread, 0, Math.sin(a) * spread);
      const dir = new THREE.Vector3().subVectors(apex, foot).normalize();
      const mid = new THREE.Vector3().copy(foot).addScaledVector(dir, legLen * 0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const pg = prepForMerge(basePoleGeo);
      pg.applyQuaternion(q);
      pg.translate(x + mid.x, mid.y, z + mid.z);
      woodParts.push(pg);
    }

    const lg = prepForMerge(baseLashGeo);
    lg.rotateX(Math.PI / 2);
    lg.translate(x, height, z);
    ropeParts.push(lg);
  }

  function addRafiaSpan(p1, p2) {
    const levels = [
      { y: 1.05, bucket: azulParts, sag: 0.09 },
      { y: 0.62, bucket: verdeParts, sag: 0.08 }
    ];

    levels.forEach(lvl => {
      const start = new THREE.Vector3(p1.x, lvl.y, p1.z);
      const end = new THREE.Vector3(p2.x, lvl.y, p2.z);
      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      mid.y -= lvl.sag;

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const tubeGeo = new THREE.TubeGeometry(curve, 8, 0.011, 4, false);
      lvl.bucket.push(prepForMerge(tubeGeo));
    });
  }

  for (let i = 0; i < n; i++) {
    const a = LOT_POLYGON[i];
    const b = LOT_POLYGON[(i + 1) % n];
    const edgeLen = Math.hypot(b.x - a.x, b.z - a.z);

    if (entrance && entrance.edgeIndex === i) {
      const halfOpen = (entrance.openingWidth || 12.0) / 2;
      const centerDist = edgeLen * (entrance.centerRatio ?? 0.5);
      const gapStart = Math.max(0.4, centerDist - halfOpen);
      const gapEnd = Math.min(edgeLen - 0.4, centerDist + halfOpen);

      const segments = [];
      if (gapStart > 0.6) segments.push([0, gapStart]);
      if (edgeLen - gapEnd > 0.6) segments.push([gapEnd, edgeLen]);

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
          addRafiaSpan(pts[s], pts[s + 1]);
        }
      });
      continue;
    }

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
      addRafiaSpan(edgePts[s], edgePts[s + 1]);
    }
  }

  if (woodParts.length > 0) {
    const woodMesh = new THREE.Mesh(mergeGeometries(woodParts, false), getWoodMaterial('broomstick', 0xffffff));
    woodMesh.castShadow = true;
    cercoGroup.add(woodMesh);
  }
  if (ropeParts.length > 0) {
    cercoGroup.add(new THREE.Mesh(mergeGeometries(ropeParts, false), getRopeMaterial(0xe7d3a3)));
  }
  if (azulParts.length > 0) {
    const azulMesh = new THREE.Mesh(mergeGeometries(azulParts, false), getRafiaMaterial('azul'));
    azulMesh.castShadow = true;
    cercoGroup.add(azulMesh);
  }
  if (verdeParts.length > 0) {
    const verdeMesh = new THREE.Mesh(mergeGeometries(verdeParts, false), getRafiaMaterial('verde'));
    verdeMesh.castShadow = true;
    cercoGroup.add(verdeMesh);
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
