import * as THREE from 'three';
import { getGrassMaterial, getDirtMaterial } from '../models/materials.js';

/**
 * Polígono oficial del Club Orión (DSA Campori 2027 · UPN Edición Omega · Lote 3 APCE)
 * Área total: 65.00 m × 15.00 m − (12.50 m × 2.50 m) = 943.75 m² (151 módulos de 2.50 × 2.50 m)
 * Perímetro total: 160.00 m
 */
export const LOT_POLYGON = [
  { x: -32.5, z: -7.5 },
  { x:  32.5, z: -7.5 },
  { x:  32.5, z:  5.0 },
  { x:  20.0, z:  5.0 },
  { x:  20.0, z:  7.5 },
  { x: -32.5, z:  7.5 }
];

export const LOT_METRICS = {
  area: 943.75,
  perimeter: 160.0,
  personas: 151,
  maxWidth: 65.0,
  maxDepth: 15.0,
  notchWidth: 12.5,
  notchDepth: 2.5
};

/**
 * Verifica si un punto (x, z) está dentro del polígono oficial de 943.75 m²
 * respetando un margen interior opcional respecto a los 6 bordes.
 */
export function isInsideLot(x, z, margin = 0) {
  if (x < -32.5 + margin || x > 32.5 - margin) return false;
  if (z < -7.5 + margin || z > 7.5 - margin) return false;
  if (x > 20.0 - margin && z > 5.0 - margin) return false;
  return true;
}

function buildLotShapeGeometry(scaleTileMeters = 2.0) {
  const shape = new THREE.Shape();
  LOT_POLYGON.forEach((pt, idx) => {
    // Shape está en XY; al rotar -PI/2 en X, (sx, sy, 0) -> (sx, 0, -sy)
    const sx = pt.x;
    const sy = -pt.z;
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);

  // UV planar en metros reales del mundo
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    uv.setXY(i, (vx + 32.5) / scaleTileMeters, (vz + 7.5) / scaleTileMeters);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildPerimeterOutline(y = 0.03) {
  const pts = LOT_POLYGON.map(p => new THREE.Vector3(p.x, y, p.z));
  pts.push(new THREE.Vector3(LOT_POLYGON[0].x, y, LOT_POLYGON[0].z));
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.72
  });
  return new THREE.Line(geo, mat);
}

function clearGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material && child.material._isDynamicZoneMat) {
      child.material.dispose();
    }
  }
}

export function createTerrain(scene) {
  const terrainGroup = new THREE.Group();
  terrainGroup.name = 'TerrainGroup';

  // 1. Pradera Exterior del Parque do Peão (con ligera ondulación fuera del lote)
  const outerGeo = new THREE.PlaneGeometry(210, 150, 70, 50);
  outerGeo.rotateX(-Math.PI / 2);
  const oPos = outerGeo.attributes.position;
  for (let i = 0; i < oPos.count; i++) {
    const x = oPos.getX(i);
    const z = oPos.getZ(i);
    // Mantener completamente plano cerca del lote oficial; ondular suavemente lejos
    const distX = Math.max(0, Math.abs(x) - 38);
    const distZ = Math.max(0, Math.abs(z) - 14);
    const dist = Math.hypot(distX, distZ);
    const hill = dist > 0 ? Math.sin(x * 0.06) * Math.cos(z * 0.07) * Math.min(1.6, dist * 0.045) : 0;
    oPos.setY(i, -0.05 + hill);
  }
  outerGeo.computeVertexNormals();

  const outerMat = getGrassMaterial('outer', 55, 40);
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.receiveShadow = true;
  outerMesh.name = 'OuterMeadow';
  terrainGroup.add(outerMesh);

  // 2. Lote Oficial Club Orión (943.75 m²)
  const lotGeo = buildLotShapeGeometry(2.2);
  const lotMat = getGrassMaterial('lot', 1, 1);
  const lotMesh = new THREE.Mesh(lotGeo, lotMat);
  lotMesh.position.y = 0.0;
  lotMesh.receiveShadow = true;
  lotMesh.name = 'OfficialLot943';
  lotMesh.userData = {
    title: 'Terreno Oficial Club Orión — Lote 3 APCE',
    category: 'Edición Omega · 943.75 m²',
    desc: 'Polígono oficial de 65.00 m × 15.00 m con recorte de 12.50 m × 2.50 m en esquina inferior derecha (151 módulos de 2.50 × 2.50 m).',
    specs: [
      { label: 'Área Oficial', val: '943.75 m² (151 pers.)' },
      { label: 'Dimensiones Máx.', val: '65.00 m × 15.00 m' },
      { label: 'Tramo Inferior / Der.', val: '52.50 m / 12.50 m' },
      { label: 'Recorte Esquina', val: '12.50 m × 2.50 m' },
      { label: 'Perímetro Total', val: '160.00 m (Cerco c/ 8 m)' }
    ]
  };
  terrainGroup.add(lotMesh);

  // Contorno fino del polígono oficial
  terrainGroup.add(buildPerimeterOutline(0.024));

  // 3. Subgrupos dinámicos que se actualizan al cambiar entre Opción 1, 2 y 3
  const pathsGroup = new THREE.Group();
  pathsGroup.name = 'DynamicPathsGroup';
  terrainGroup.add(pathsGroup);

  const patioGroup = new THREE.Group();
  patioGroup.name = 'PatioFormacionGroup';
  terrainGroup.add(patioGroup);

  const zonesGroup = new THREE.Group();
  zonesGroup.name = 'ZonesGroup';
  terrainGroup.add(zonesGroup);

  scene.add(terrainGroup);

  /**
   * Regenera senderos de tierra compacta, patio de formación y capa de zonificación
   * de acuerdo a la opción de distribución activa.
   */
  function updateTerrainLayout(layoutConfig) {
    clearGroup(pathsGroup);
    clearGroup(patioGroup);
    clearGroup(zonesGroup);

    // A. Senderos de tierra compacta
    (layoutConfig.paths || []).forEach((p, idx) => {
      const geo = new THREE.PlaneGeometry(p.w, p.d);
      geo.rotateX(-Math.PI / 2);
      const mat = getDirtMaterial(Math.max(1, p.w / 2.2), Math.max(1, p.d / 2.2));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x, 0.012 + idx * 0.0002, p.z);
      mesh.receiveShadow = true;
      pathsGroup.add(mesh);
    });

    // B. Patio de Formación (siempre mirando hacia la portada)
    if (layoutConfig.formacion) {
      const f = layoutConfig.formacion;
      const patioGeo = new THREE.PlaneGeometry(f.w, f.d);
      patioGeo.rotateX(-Math.PI / 2);
      const patioMat = getGrassMaterial('patio', Math.max(1, f.w / 2), Math.max(1, f.d / 2));
      const patioMesh = new THREE.Mesh(patioGeo, patioMat);
      patioMesh.position.set(f.x, 0.018, f.z);
      patioMesh.receiveShadow = true;
      patioMesh.userData = {
        title: 'Patio de Formación Club Orión',
        category: 'Área Cívica · 151 Personas',
        desc: `Explanada abierta sin toldo mirando directamente hacia la Portada (${layoutConfig.label}).`,
        specs: [
          { label: 'Dimensiones', val: `${f.w.toFixed(2)} m × ${f.d.toFixed(2)} m` },
          { label: 'Área Libre', val: `${(f.w * f.d).toFixed(2)} m²` },
          { label: 'Orientación', val: 'Mirando a Portada' },
          { label: 'Cobertura', val: 'Cielo abierto (sin toldo)' }
        ]
      };
      patioGroup.add(patioMesh);

      // Borde blanco de delimitación de formación
      const edges = new THREE.EdgesGeometry(patioGeo);
      const border = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 })
      );
      border.position.set(f.x, 0.026, f.z);
      patioGroup.add(border);

      // Marcador discreto en el suelo indicando dirección hacia la portada
      const arrowShape = new THREE.Shape();
      arrowShape.moveTo(0, 0.65);
      arrowShape.lineTo(-0.42, -0.35);
      arrowShape.lineTo(0, -0.15);
      arrowShape.lineTo(0.42, -0.35);
      arrowShape.closePath();
      const arrowGeo = new THREE.ShapeGeometry(arrowShape);
      arrowGeo.rotateX(-Math.PI / 2);
      const arrowMat = new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide
      });
      const arrow = new THREE.Mesh(arrowGeo, arrowMat);
      arrow.position.set(f.x, 0.028, f.z);
      // En local, la punta de arrowShape (-Y en Shape -> +Z después de rotateX(-PI/2))
      // apunta hacia -Z si rotamos PI, o hacia layoutConfig.portada.rotY
      arrow.rotation.y = layoutConfig.portada.rotY + Math.PI;
      patioGroup.add(arrow);
    }

    // C. Capa de Zonificación (toggleable desde el HUD)
    (layoutConfig.zones || []).forEach(z => {
      const geo = new THREE.PlaneGeometry(z.w, z.d);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: z.color,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      mat._isDynamicZoneMat = true;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(z.x, 0.032, z.z);
      zonesGroup.add(mesh);
    });
  }

  return {
    terrainGroup,
    zonesGroup,
    lotMesh,
    updateTerrainLayout
  };
}
