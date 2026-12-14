import * as THREE from 'three';
import { getWoodMaterial, getRopeMaterial } from './materials.js';

export const ORION_COLORS = {
  azul: 0x1a3a8f,
  verde: 0x1a7a3f,
  amarillo: 0xf5c518,
  blanco: 0xffffff
};

const FLAG_W = 1.25;
const FLAG_H = 0.78;
const FLAG_SEGS_X = 14;
const FLAG_SEGS_Y = 7;

let flagMeshes = [];

function createHoistMast(xPos, beamY, flagType) {
  const group = new THREE.Group();
  group.position.set(xPos, 0, 0);

  // Mástil vertical de 2.65 m amarrado DIRECTAMENTE al palo largo de 5 m (sin ir al piso)
  // Se proyecta desde debajo de la viga (Y = 2.40 m) hasta Y = 5.05 m
  const mastStartY = beamY - 0.55;
  const mastEndY = beamY + 2.15;
  const mastLen = mastEndY - mastStartY;
  const mastR = 0.032;

  const woodMat = getWoodMaterial('eucalyptus', 0x9c7248);
  const ropeMat = getRopeMaterial(0xe8d5a7);

  const mastil = new THREE.Mesh(
    new THREE.CylinderGeometry(mastR * 0.85, mastR * 1.05, mastLen, 12),
    woodMat
  );
  mastil.position.set(0, mastStartY + mastLen / 2, 0.085);
  mastil.castShadow = true;
  group.add(mastil);

  // Amarras cuadradas y diagonales sujetando el mástil al palo largo horizontal de 5 m
  for (const offsetX of [-0.04, 0, 0.04]) {
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 7, 14), ropeMat);
    lash.position.set(offsetX, beamY, 0.04);
    lash.rotation.y = Math.PI / 2;
    group.add(lash);
  }
  // Anillo adicional en la base del mástil colgante y polea superior para izamiento
  const lowerClamp = new THREE.Mesh(new THREE.TorusGeometry(mastR + 0.012, 0.011, 6, 12), ropeMat);
  lowerClamp.position.set(0, mastStartY + 0.15, 0.085);
  lowerClamp.rotation.x = Math.PI / 2;
  group.add(lowerClamp);

  // Remate superior con polea para driza de izamiento
  const remate = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshStandardMaterial({
      color: ORION_COLORS.amarillo,
      roughness: 0.3,
      metalness: 0.65
    })
  );
  remate.position.set(0, mastEndY + 0.04, 0.085);
  group.add(remate);

  // Driza vertical doble de izamiento (baja desde la polea superior hasta la cornamusa en la viga)
  const halyardGeo = new THREE.CylinderGeometry(0.006, 0.006, mastLen - 0.18, 6);
  const halyard1 = new THREE.Mesh(halyardGeo, ropeMat);
  halyard1.position.set(0.02, mastStartY + mastLen / 2, 0.125);
  group.add(halyard1);

  const halyard2 = new THREE.Mesh(halyardGeo, ropeMat);
  halyard2.position.set(-0.02, mastStartY + mastLen / 2, 0.125);
  group.add(halyard2);

  // Textura Canvas para la bandera
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  if (flagType === 'peru') {
    const stripeW = 512 / 3;
    ctx.fillStyle = '#d91023';
    ctx.fillRect(0, 0, stripeW, 320);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(stripeW, 0, stripeW, 320);
    ctx.fillStyle = '#d91023';
    ctx.fillRect(stripeW * 2, 0, stripeW, 320);
    ctx.strokeStyle = '#f5c518';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 316);
  } else {
    // Bandera Club Orión (azul institucional con estrella amarilla y texto)
    ctx.fillStyle = '#15327d';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#f5c518';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 312);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLUB ORIÓN', 256, 54);
  }

  const flagTex = new THREE.CanvasTexture(canvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  flagTex.anisotropy = 4;

  if (flagType === 'orion') {
    const imgLogo = new Image();
    imgLogo.crossOrigin = 'anonymous';
    imgLogo.src = '/logo-orion.png';
    const renderLogo = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 320);
      ctx.strokeStyle = '#1a3a8f';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 504, 312);
      const size = 250;
      ctx.drawImage(imgLogo, (512 - size) / 2, (320 - size) / 2, size, size);
      flagTex.needsUpdate = true;
    };
    imgLogo.onload = renderLogo;
    if (imgLogo.complete) renderLogo();
  }

  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.04
  });

  const flagGeo = new THREE.PlaneGeometry(FLAG_W, FLAG_H, FLAG_SEGS_X, FLAG_SEGS_Y);
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);

  const dirX = xPos < 0 ? -1 : 1;
  flagMesh.position.set(dirX * (FLAG_W / 2 + mastR), mastEndY - FLAG_H / 2 - 0.12, 0.085);
  if (dirX < 0) {
    flagMesh.rotation.y = Math.PI;
  }
  flagMesh.castShadow = true;
  group.add(flagMesh);

  flagMeshes.push({ mesh: flagMesh, dirX });

  group.userData = {
    title: flagType === 'peru' ? 'Mástil de Izamiento — Bandera del Perú' : 'Mástil de Izamiento — Bandera Club Orión',
    category: 'Ceremonial en Portada',
    desc: 'Mástil amarrado directamente al palo largo de 5.00 m con driza y polea para izamiento oficial.',
    specs: [
      { label: 'Sujeción', val: 'Amarrado a viga horizontal (5.00 m)' },
      { label: 'Altura tope', val: `${mastEndY.toFixed(2)} m sobre el suelo` },
      { label: 'Sistema', val: 'Izamiento con driza y polea' },
      { label: 'Medidas Bandera', val: `${FLAG_W.toFixed(2)} m × ${FLAG_H.toFixed(2)} m` }
    ]
  };

  return group;
}

/**
 * Crea ambos mástiles de izamiento amarrados al palo largo de 5.00 m de la portada
 * en coordenadas locales de la portada (centrada en X=0, Z=0).
 */
export function createBanderasPortada(beamY = 2.95) {
  const banderasGroup = new THREE.Group();
  banderasGroup.name = 'BanderasGroup';
  flagMeshes = [];

  // Perú a la izquierda (-2.15m), Club Orión a la derecha (+2.15m) sobre el palo de 5.00m
  banderasGroup.add(createHoistMast(-2.15, beamY, 'peru'));
  banderasGroup.add(createHoistMast( 2.15, beamY, 'orion'));

  return { banderasGroup, updateBanderas };
}

let flagAnimFrame = 0;
export function updateBanderas(timeSec) {
  flagAnimFrame++;
  const shouldComputeNormals = (flagAnimFrame % 3 === 0);

  for (let m = 0; m < flagMeshes.length; m++) {
    const { mesh } = flagMeshes[m];
    const pos = mesh.geometry.attributes.position;
    const cols = FLAG_SEGS_X + 1;
    const rows = FLAG_SEGS_Y + 1;
    const phaseOffset = m * 1.3;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const normX = c / FLAG_SEGS_X;
        if (c === 0) {
          pos.setZ(idx, 0);
          continue;
        }
        const wave1 = Math.sin(timeSec * 3.2 + normX * 4.5 + phaseOffset) * (0.085 * normX);
        const wave2 = Math.cos(timeSec * 2.1 + normX * 3.0 + r * 0.35) * (0.035 * normX);
        pos.setZ(idx, wave1 + wave2);
      }
    }
    pos.needsUpdate = true;
    if (shouldComputeNormals) {
      mesh.geometry.computeVertexNormals();
    }
  }
}
