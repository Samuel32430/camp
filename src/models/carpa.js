import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getCanvasMaterial, getRopeMaterial } from './materials.js';

export const CLASES_CONFIG = {
  compañero: {
    nombre: 'Compañero',
    colorHex: '#dc2626',
    mainColor: 0x991b1b,
    flyColor: 0xdc2626
  },
  explorador: {
    nombre: 'Explorador',
    colorHex: '#16a34a',
    mainColor: 0x166534,
    flyColor: 0x16a34a
  },
  pionero: {
    nombre: 'Pionero',
    colorHex: '#94a3b8',
    mainColor: 0x475569,
    flyColor: 0x94a3b8
  },
  excursionista: {
    nombre: 'Excursionista',
    colorHex: '#9333ea',
    mainColor: 0x6b21a8,
    flyColor: 0x9333ea
  },
  guia: {
    nombre: 'Guía',
    colorHex: '#eab308',
    mainColor: 0xa16207,
    flyColor: 0xeab308
  }
};

export const TENT_DIMS = {
  width: 2.00,
  length: 3.00,
  height: 1.56
};

// ==========================================
// GEOMETRÍAS FUSIONADAS Y COMPARTIDAS (CACHÉ)
// ==========================================
let sharedFloorGeo = null;
let sharedBodyGeo = null;
let sharedFlyGeo = null;
let sharedDoorsGeo = null;
let sharedArchesGeo = null;
let sharedPegsGeo = null;
let sharedGuyGeo = null;

const sharedFloorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.05 });
const sharedDoorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95, side: THREE.DoubleSide });
const sharedPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.65 });
const sharedPegMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
const sharedGuyMat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });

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

function buildDomeLoftGeometry(width, length, height, zSegs = 10, arcSegs = 12, archSpan = 1.0, yBase = 0.12) {
  const positions = [];
  const uvs = [];
  const indices = [];

  const hw = width / 2;
  const hl = length / 2;

  for (let iz = 0; iz <= zSegs; iz++) {
    const vz = iz / zSegs;
    const z = -hl + vz * length;
    const endFactor = 1.0 - 0.18 * Math.pow((vz - 0.5) * 2, 4);
    const widthScale = 1.0 - 0.08 * Math.pow((vz - 0.5) * 2, 4);

    for (let ia = 0; ia <= arcSegs; ia++) {
      const va = ia / arcSegs;
      const angle = (va - 0.5) * Math.PI * archSpan;
      const x = Math.sin(angle) * hw * widthScale;
      const y = yBase + Math.cos(angle) * (height - yBase) * endFactor;

      positions.push(x, y, z);
      uvs.push(va * 2.0, vz * 3.0);
    }
  }

  const rowStride = arcSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let ia = 0; ia < arcSegs; ia++) {
      const a = iz * rowStride + ia;
      const b = a + 1;
      const c = (iz + 1) * rowStride + ia;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getSharedGeos() {
  if (sharedFloorGeo) return;

  sharedFloorGeo = new THREE.BoxGeometry(1.94, 0.14, 2.92);
  sharedBodyGeo = buildDomeLoftGeometry(1.94, 2.86, 1.48, 10, 12, 1.0, 0.12);
  sharedFlyGeo = buildDomeLoftGeometry(2.00, 3.00, 1.56, 10, 12, 0.78, 0.24);

  // Puerta delantera y trasera fusionadas en 1 sola geometría
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.56, 0.12);
  doorShape.quadraticCurveTo(0, 1.25, 0.56, 0.12);
  doorShape.closePath();
  const baseDoor = new THREE.ShapeGeometry(doorShape, 10);
  const dFront = prepForMerge(baseDoor).translate(0, 0, 1.44);
  const dBack = prepForMerge(baseDoor).scale(0.75, 0.75, 1).translate(0, 0, -1.44);
  sharedDoorsGeo = mergeGeometries([dFront, dBack], false);

  // 3 arcos de varillas fusionados en 1 sola geometría
  const archPts = [];
  for (let i = 0; i <= 14; i++) {
    const a = ((i / 14) - 0.5) * Math.PI;
    archPts.push(new THREE.Vector3(Math.sin(a) * 0.99, 0.12 + Math.cos(a) * 1.41, 0));
  }
  const singleArch = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 14, 0.014, 5, false);
  sharedArchesGeo = mergeGeometries([
    prepForMerge(singleArch).translate(0, 0, -1.05),
    prepForMerge(singleArch),
    prepForMerge(singleArch).translate(0, 0, 1.05)
  ], false);

  // 4 estacas fusionadas en 1 sola geometría
  const basePeg = new THREE.CylinderGeometry(0.01, 0.008, 0.16, 5);
  const corners = [
    [-1.12, 1.56, -0.92, 1.40],
    [ 1.12, 1.56,  0.92, 1.40],
    [-1.12, -1.56, -0.92, -1.40],
    [ 1.12, -1.56,  0.92, -1.40]
  ];
  const pegGeos = [];
  const ropePts = [];
  corners.forEach(([px, pz, sx, sz]) => {
    const g = prepForMerge(basePeg);
    g.rotateZ(px > 0 ? 0.35 : -0.35);
    g.translate(px, 0.07, pz);
    pegGeos.push(g);
    ropePts.push(new THREE.Vector3(sx, 0.62, sz), new THREE.Vector3(px, 0.05, pz));
  });
  sharedPegsGeo = mergeGeometries(pegGeos, false);
  sharedGuyGeo = new THREE.BufferGeometry().setFromPoints(ropePts);
}

/**
 * Crea una carpa realista tipo domo/iglú de 3.00 m (largo) × 2.00 m (ancho)
 * con geometrías pre-fusionadas para reducir drásticamente los draw calls.
 */
export function createCarpa({
  id,
  type = 'varones',
  clase = null,
  position = [0, 0, 0],
  rotationY = 0
}) {
  getSharedGeos();

  const group = new THREE.Group();
  group.name = `Carpa_${type}_${id}`;
  group.position.set(position[0], position[1], position[2]);
  group.rotation.y = rotationY;

  let mainColor = 0x1e3a8a;
  let flyColor = 0x2563eb;
  let sectorName = 'Sector Varones';

  if (type === 'varones') {
    mainColor = 0x1e40af;
    flyColor = 0x3b82f6;
    sectorName = 'Sector Varones';
  } else if (type === 'mujeres') {
    mainColor = 0x9d174d;
    flyColor = 0xdb2777;
    sectorName = 'Sector Mujeres';
  } else {
    mainColor = 0x1a3a8f;
    flyColor = 0x1a7a3f;
    sectorName = 'Directiva y Jefatura';
  }

  let claseNombre = null;
  const claseKey = clase ? clase.toLowerCase().trim() : null;
  if (claseKey && CLASES_CONFIG[claseKey]) {
    const cfg = CLASES_CONFIG[claseKey];
    mainColor = cfg.mainColor;
    flyColor = cfg.flyColor;
    claseNombre = cfg.nombre;
  }

  const bodyMat = getCanvasMaterial(mainColor, { roughness: 0.78 });
  const flyMat = getCanvasMaterial(flyColor, { roughness: 0.65 });

  const floor = new THREE.Mesh(sharedFloorGeo, sharedFloorMat);
  floor.position.y = 0.07;
  floor.castShadow = true;
  floor.receiveShadow = true;
  group.add(floor);

  const body = new THREE.Mesh(sharedBodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const fly = new THREE.Mesh(sharedFlyGeo, flyMat);
  fly.castShadow = true;
  fly.receiveShadow = true;
  group.add(fly);

  group.add(new THREE.Mesh(sharedArchesGeo, sharedPoleMat));
  group.add(new THREE.Mesh(sharedDoorsGeo, sharedDoorMat));
  group.add(new THREE.Mesh(sharedPegsGeo, sharedPegMat));
  group.add(new THREE.LineSegments(sharedGuyGeo, sharedGuyMat));

  if (type === 'directiva') {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.04, 2.95),
      getRopeMaterial(0xf5c518)
    );
    trim.position.set(0, 1.565, 0);
    group.add(trim);
  }

  const claseTitulo = claseNombre ? ` · Clase ${claseNombre}` : '';
  group.userData = {
    title: `Carpa #${id} (${sectorName}${claseTitulo})`,
    category: `${sectorName}${claseTitulo}`,
    specs: [
      ...(claseNombre ? [{ label: 'Clase', val: claseNombre }] : []),
      { label: 'Dimensiones', val: '3.00 m largo × 2.00 m ancho' },
      { label: 'Área Huella', val: '6.00 m²' },
      { label: 'Altura Máx.', val: '1.56 m (Domo c/ sobretecho)' },
      { label: 'Tendedero', val: type === 'directiva' ? 'No requerido' : 'Compartido por clase' }
    ]
  };

  return group;
}
