import * as THREE from 'three';
import { getWoodMaterial, getRopeMaterial, getCanvasMaterial } from './materials.js';
import { createBanderasPortada, ORION_COLORS } from './banderas.js';

export const PORTADA_SPECS = {
  palosTripodesLargo: '3.50 m',
  palosTripodesD: '10–12 cm',
  cantTripodesPrincipales: 2,
  paloLargoSpan: '5.00 m',
  paloLargoTotal: '5.80 m',
  alturaPortada: '3.05 m (mástiles izamiento 5.10 m)',
  mastilesIzamiento: '2 unidades amarradas al palo largo (5.00 m)',
  banderines: '1 sola fila de banderines Perú bajo el travesaño',
  bannersCulturales: '4 paneles triangulares (Marinera, Chavín, Moche Totora, Moche Huaco)',
  bannersTripodes: 'Izq: Orión/APCE/UPN (Azul-Verde) · Der: PERÚ (Rojo-Blanco)'
};

const bannerTextureLoader = new THREE.TextureLoader();

function addPoleBetween(parent, p1, p2, rTop, rBottom, mat) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, len, 10), mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addLashing(parent, pos, radius = 0.11, mat) {
  const group = new THREE.Group();
  group.position.copy(pos);
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.016, 6, 12), mat);
    t.rotation.set(i * 0.55, i * 0.85, 0);
    group.add(t);
  }
  parent.add(group);
}

/**
 * Crea un trípode realista de 3 palos inclinados hacia un vértice común.
 */
function createTripodStructure(cx, cz, apexHeight, legSpread, poleRadius, yaw = 0, woodMat, ropeMat) {
  const tripod = new THREE.Group();
  tripod.position.set(cx, 0, cz);
  tripod.rotation.y = yaw;

  // 2 patas frontales (+Z) para enmarcar el banner triangular y 1 pata trasera (-Z)
  const apex = new THREE.Vector3(0, apexHeight, 0);
  const legs = [
    new THREE.Vector3(-legSpread * 0.72, 0, legSpread * 0.48),
    new THREE.Vector3( legSpread * 0.72, 0, legSpread * 0.48),
    new THREE.Vector3(0, 0, -legSpread * 0.85)
  ];

  legs.forEach(foot => {
    // Prolongar el palo 0.25 m pasado el cruce para aspecto pionero real
    const dir = new THREE.Vector3().subVectors(apex, foot).normalize();
    const topTip = apex.clone().addScaledVector(dir, 0.28);
    addPoleBetween(tripod, foot, topTip, poleRadius * 0.82, poleRadius, woodMat);
  });

  addLashing(tripod, apex, poleRadius * 2.1, ropeMat);

  return { tripod, legs, apex };
}

/**
 * Crea una malla triangular exacta entre 3 puntos en espacio local del trípode
 * con UVs ajustadas para recortar márgenes blancos de los JPG culturales.
 */
function createTriangularBannerMesh(pTop, pLeft, pRight, texture, doubleSide = true) {
  // Desplazar levemente hacia +Z local para quedar delante de los palos
  const positions = new Float32Array([
    pTop.x, pTop.y, pTop.z,
    pLeft.x, pLeft.y, pLeft.z,
    pRight.x, pRight.y, pRight.z
  ]);

  const uvs = new Float32Array([
    0.50, 0.945,
    0.045, 0.035,
    0.955, 0.035
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.78,
    metalness: 0.02,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Genera textura triangular procedural nítida para los banners frontales
 * de los 2 trípodes principales (Orión/APCE/UPN a la izq., PERÚ a la der.).
 */
function createMainTripodBannerTexture(side) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 768, 1024);

  if (side === 'left') {
    // Fondo dividido azul y verde Club Orión
    const grad = ctx.createLinearGradient(0, 0, 768, 1024);
    grad.addColorStop(0, '#1a3a8f');
    grad.addColorStop(0.55, '#134e6f');
    grad.addColorStop(1, '#1a7a3f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 1024);

    // Franja diagonal verde/dorada decorativa
    ctx.fillStyle = 'rgba(245, 197, 24, 0.18)';
    ctx.beginPath();
    ctx.moveTo(384, 90);
    ctx.lineTo(720, 990);
    ctx.lineTo(48, 990);
    ctx.closePath();
    ctx.fill();

    // Borde de cuerda interior en el triángulo
    ctx.strokeStyle = '#e7cfa0';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(384, 56);
    ctx.lineTo(728, 986);
    ctx.lineTo(40, 986);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#f5c518';
    ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CLUB', 384, 435);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 84px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ORIÓN', 384, 520);

    // Línea divisoria dorada
    ctx.strokeStyle = '#f5c518';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(210, 560);
    ctx.lineTo(558, 560);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 88px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('APCE', 384, 700);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 88px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('UPN', 384, 835);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('BARRETOS · 2027', 384, 935);
  } else {
    // Banner rojo y blanco PERÚ vertical en trípode derecho
    ctx.fillStyle = '#d91023';
    ctx.fillRect(0, 0, 265, 1024);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(265, 0, 238, 1024);
    ctx.fillStyle = '#d91023';
    ctx.fillRect(503, 0, 265, 1024);

    // Borde de cuerda interior
    ctx.strokeStyle = '#e7cfa0';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(384, 56);
    ctx.lineTo(728, 986);
    ctx.lineTo(40, 986);
    ctx.closePath();
    ctx.stroke();

    // Letras verticales PERÚ centradas en la franja blanca
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 108px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const letters = ['P', 'E', 'R', 'Ú'];
    letters.forEach((ch, idx) => {
      ctx.fillText(ch, 384, 435 + idx * 140);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  if (side === 'left') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/logo-orion.png';
    img.onload = () => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(384, 290, 96, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill();
      ctx.drawImage(img, 304, 210, 160, 160);
      ctx.restore();
      tex.needsUpdate = true;
    };
  }

  return tex;
}

/**
 * Crea el letrero colgante "ORIÓN" con letras bordeadas en driza bajo la viga de 5.00 m.
 */
function createHangingOrionSign(parent, beamY, ropeMat) {
  const letters = ['O', 'R', 'I', 'Ó', 'N'];
  const spacing = 0.44;
  const startX = -((letters.length - 1) * spacing) / 2;

  letters.forEach((char, idx) => {
    const lx = startX + idx * spacing;
    const ly = beamY - 0.44;

    // 2 drizas/precintos verticales colgando desde el palo largo de 5.00 m
    for (const dx of [-0.09, 0.09]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.32, 6), ropeMat);
      cord.position.set(lx + dx, beamY - 0.16, 0.02);
      parent.add(cord);
    }

    // Medallón/placa de letra bordeada con textura de driza trenzada
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    // Fondo escudo oscuro sutil
    ctx.fillStyle = '#0f2454';
    ctx.beginPath();
    ctx.arc(128, 128, 110, 0, Math.PI * 2);
    ctx.fill();

    // Borde trenzado simulado tipo driza alrededor de toda la letra
    ctx.strokeStyle = '#e7d09c';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = '#b79256';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Letra gruesa con contorno de driza dorada
    ctx.font = '900 150px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#e7d09c';
    ctx.strokeText(char, 128, 136);
    ctx.fillStyle = '#f5c518';
    ctx.fillText(char, 128, 136);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.CircleGeometry(0.20, 24),
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.1,
        roughness: 0.72,
        side: THREE.DoubleSide
      })
    );
    plate.position.set(lx, ly, 0.02);
    plate.castShadow = true;
    parent.add(plate);
  });
}

/**
 * Crea UNA SOLA FILA de banderines de Perú colgando a cada lado del letrero ORIÓN.
 */
function createSinglePennantGarland(parent, xStart, xEnd, beamY, ropeMat) {
  const redMat = getCanvasMaterial(0xd91023, { roughness: 0.65 });
  const whiteMat = getCanvasMaterial(0xf8fafc, { roughness: 0.65 });

  const steps = 10;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(xStart, xEnd, t);
    const sag = Math.sin(t * Math.PI) * 0.34;
    pts.push(new THREE.Vector3(x, beamY - 0.08 - sag, 0.02));
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  const ropeGeo = new THREE.TubeGeometry(curve, 16, 0.009, 6, false);
  parent.add(new THREE.Mesh(ropeGeo, ropeMat));

  // Triangulitos de banderines rojo/blanco/rojo en una sola línea
  const flagCount = 9;
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.065, 0);
  flagShape.lineTo(0.065, 0);
  flagShape.lineTo(0, -0.17);
  flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);

  for (let i = 1; i < flagCount; i++) {
    const t = i / flagCount;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const flag = new THREE.Mesh(flagGeo, i % 2 === 0 ? whiteMat : redMat);
    flag.position.copy(pt);
    flag.rotation.z = Math.atan2(tangent.y, tangent.x);
    flag.castShadow = true;
    parent.add(flag);
  }
}

/**
 * Mini banderas peruanas cruzadas en la cima de los trípodes laterales de ala.
 */
function createMiniCrossedFlags(parent, apexPos, woodMat) {
  const redMat = getCanvasMaterial(0xd91023, { roughness: 0.65 });
  const whiteMat = getCanvasMaterial(0xf8fafc, { roughness: 0.65 });
  for (const dir of [-1, 1]) {
    const poleGroup = new THREE.Group();
    poleGroup.position.copy(apexPos);
    poleGroup.rotation.z = dir * 0.28;

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.65, 6), woodMat);
    stick.position.y = 0.25;
    poleGroup.add(stick);

    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.22), redMat);
    f1.position.set(dir * 0.055, 0.45, 0);
    poleGroup.add(f1);

    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.22), whiteMat);
    f2.position.set(dir * 0.165, 0.45, 0);
    poleGroup.add(f2);

    const f3 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.22), redMat);
    f3.position.set(dir * 0.275, 0.45, 0);
    poleGroup.add(f3);

    parent.add(poleGroup);
  }
}

/**
 * Construye la Portada Pionera completa centrada en (0, 0, 0) mirando hacia +Z.
 * Permite rotarla y ubicarla exactamente en Opción 1, Opción 2 u Opción 3.
 */
export function createPortada() {
  const portadaGroup = new THREE.Group();
  portadaGroup.name = 'PortadaPionera';

  const woodMat = getWoodMaterial('eucalyptus', 0xffffff);
  const ropeMat = getRopeMaterial(0xe8d5a7);

  const beamY = 2.95;

  // 1. Dos Trípodes Principales (X = -2.35 m y X = +2.35 m) en línea recta frontal
  const leftMain = createTripodStructure(-2.35, 0, beamY + 0.05, 1.05, 0.055, 0, woodMat, ropeMat);
  const rightMain = createTripodStructure(2.35, 0, beamY + 0.05, 1.05, 0.055, 0, woodMat, ropeMat);
  portadaGroup.add(leftMain.tripod);
  portadaGroup.add(rightMain.tripod);

  // 2. Palo Largo Superior (5.00 m entre trípodes, 5.60 m total con voladizos)
  addPoleBetween(
    portadaGroup,
    new THREE.Vector3(-2.80, beamY, 0),
    new THREE.Vector3( 2.80, beamY, 0),
    0.052,
    0.056,
    woodMat
  );

  // 3. Dos Mástiles de Izamiento amarrados DIRECTAMENTE al palo largo de 5.00 m
  const { banderasGroup } = createBanderasPortada(beamY);
  portadaGroup.add(banderasGroup);

  // 4. Letrero colgante "ORIÓN" bordeado en driza + 1 sola fila de banderines de Perú
  createHangingOrionSign(portadaGroup, beamY, ropeMat);
  createSinglePennantGarland(portadaGroup, -2.28, -1.08, beamY, ropeMat);
  createSinglePennantGarland(portadaGroup,  1.08,  2.28, beamY, ropeMat);

  // 5. Banners triangulares frontales en los 2 trípodes principales
  const texLeftMain = createMainTripodBannerTexture('left');
  const texRightMain = createMainTripodBannerTexture('right');

  const frontBannerTop = new THREE.Vector3(0, beamY - 0.10, 0.05);
  const frontBannerL = new THREE.Vector3(-0.72, 0.14, 0.51);
  const frontBannerR = new THREE.Vector3( 0.72, 0.14, 0.51);

  leftMain.tripod.add(createTriangularBannerMesh(frontBannerTop, frontBannerL, frontBannerR, texLeftMain));
  rightMain.tripod.add(createTriangularBannerMesh(frontBannerTop, frontBannerL, frontBannerR, texRightMain));

  // 6. Alas Culturales 100% HORIZONTALES en el frontis (Z = 0, yaw = 0, sin meterse hacia adentro)
  const wingSpecs = [
    // Ala Izquierda en línea recta frontal
    {
      x: -3.90, z: 0, yaw: 0,
      texUrl: '/textures/banners/marinera-nortena.jpg',
      miniFlags: true,
      connectFrom: new THREE.Vector3(-2.35, beamY, 0)
    },
    {
      x: -5.45, z: 0, yaw: 0,
      texUrl: '/textures/banners/chavin-cabeza-clava.jpg',
      miniFlags: false,
      connectFrom: new THREE.Vector3(-3.90, 2.38, 0)
    },
    // Ala Derecha en línea recta frontal
    {
      x: 3.90, z: 0, yaw: 0,
      texUrl: '/textures/banners/moche-caballitos.jpg',
      miniFlags: true,
      connectFrom: new THREE.Vector3(2.35, beamY, 0)
    },
    {
      x: 5.45, z: 0, yaw: 0,
      texUrl: '/textures/banners/moche-huaco.jpg',
      miniFlags: false,
      connectFrom: new THREE.Vector3(3.90, 2.38, 0)
    }
  ];

  wingSpecs.forEach(w => {
    const wing = createTripodStructure(w.x, w.z, 2.38, 0.88, 0.036, w.yaw, woodMat, ropeMat);
    portadaGroup.add(wing.tripod);

    // Barra/cuerda superior conectando en horizontal con el trípode vecino
    addPoleBetween(
      portadaGroup,
      w.connectFrom,
      new THREE.Vector3(w.x, 2.36, w.z),
      0.024,
      0.026,
      woodMat
    );

    if (w.miniFlags) {
      createMiniCrossedFlags(wing.tripod, new THREE.Vector3(0, 2.48, 0), woodMat);
    }

    const tex = bannerTextureLoader.load(w.texUrl);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const wTop = new THREE.Vector3(0, 2.28, 0.04);
    const wLeft = new THREE.Vector3(-0.62, 0.12, 0.43);
    const wRight = new THREE.Vector3( 0.62, 0.12, 0.43);
    wing.tripod.add(createTriangularBannerMesh(wTop, wLeft, wRight, tex));
  });

  portadaGroup.userData = {
    title: 'Portada Pionera Horizontal Club Orión (12.00 m)',
    category: 'Acceso Principal y Ceremonial',
    desc: 'Portada horizontal sin pozos cubriendo todo el frente: 2 trípodes principales, viga 5.00 m, 2 mástiles de izamiento, 1 fila de banderines y 4 banners culturales frontales.',
    specs: [
      { label: 'Ancho Total Frente', val: '12.00 m (viga central 5.00 m)' },
      { label: 'Mástiles', val: '2 amarrados a viga (izamiento)' },
      { label: 'Banderines', val: '1 fila única Perú' },
      { label: 'Banners Principales', val: 'Orión/APCE/UPN + PERÚ' },
      { label: 'Alas Culturales', val: 'Marinera, Chavín, Moche (×2)' }
    ]
  };

  return {
    portadaGroup,
    banderasGroup,
    wingEndPoints: {
      left: new THREE.Vector3(-5.45, 0, 0),
      right: new THREE.Vector3(5.45, 0, 0)
    }
  };
}
