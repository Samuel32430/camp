import * as THREE from 'three';
import { getWoodMaterial, getCanvasMaterial, getRopeMaterial } from './materials.js';

/**
 * Módulos independientes y amplios para los Servicios del Campamento:
 * - Tópico / Salud (4.00 m × 3.40 m)
 * - Puesto de Seguridad (2.80 m × 2.50 m)
 * - Almacén de Logística (4.40 m × 3.40 m)
 * - Mesa / Pérgola de Comunicaciones (3.20 m × 2.60 m)
 * Cada módulo se instancia de forma independiente para que los 3 escenarios los ubiquen y roten según su acceso.
 */

export function createTopico(pos = [0, 0, 0], rotY = 0) {
  const group = new THREE.Group();
  group.name = 'Servicio_Topico';
  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.y = rotY;

  const tw = 3.6;
  const tl = 3.0;
  const canvasMat = getCanvasMaterial(0xf8fafc, { roughness: 0.65 });
  const trimMat = getCanvasMaterial(0xdc2626, { roughness: 0.6 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(tw, 1.55, tl), canvasMat);
  base.position.y = 0.775;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.74, 0.95, 4), canvasMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.55 + 0.475;
  roof.castShadow = true;
  group.add(roof);

  // Cruz Roja en frente y techo
  const crossH = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.24), trimMat);
  crossH.position.set(0, 1.05, tl / 2 + 0.015);
  group.add(crossH);

  const crossV = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.78), trimMat);
  crossV.position.set(0, 1.05, tl / 2 + 0.015);
  group.add(crossV);

  // Camilla médica + soporte suero en área de recepción (+Z)
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.1, 0.68),
    getCanvasMaterial(0x0284c7, { roughness: 0.55 })
  );
  bed.position.set(-0.35, 0.46, tl / 2 + 0.45);
  bed.castShadow = true;
  group.add(bed);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
  for (const sx of [-0.68, 0.68]) {
    for (const sz of [-0.24, 0.24]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), metalMat);
      leg.position.set(-0.35 + sx, 0.22, tl / 2 + 0.45 + sz);
      group.add(leg);
    }
  }

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.4, 6), metalMat);
  pole.position.set(-1.15, 0.7, tl / 2 + 0.55);
  group.add(pole);

  // Botiquín de primeros auxilios sobre mesa lateral
  const kit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.32), trimMat);
  kit.position.set(1.05, 0.125, tl / 2 + 0.45);
  kit.castShadow = true;
  group.add(kit);

  group.userData = {
    title: 'Tópico Médico y Salud',
    category: 'Salud y Primeros Auxilios',
    desc: 'Puesto médico amplio para atención de primeros auxilios, triaje y evacuación rápida en el Campori.',
    specs: [
      { label: 'Huella Total', val: '4.00 m × 3.40 m (13.6 m²)' },
      { label: 'Equipamiento', val: 'Camilla, suero, botiquín, triaje' },
      { label: 'Acceso', val: 'Directo al corredor principal' }
    ]
  };

  return group;
}

export function createSeguridad(pos = [0, 0, 0], rotY = 0) {
  const group = new THREE.Group();
  group.name = 'Servicio_Seguridad';
  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.y = rotY;

  const woodMat = getWoodMaterial('eucalyptus');
  const roofMat = getCanvasMaterial(0x1e293b, { roughness: 0.72 });

  const w = 2.4;
  const d = 2.1;

  for (const px of [-w / 2 + 0.15, w / 2 - 0.15]) {
    for (const pz of [-d / 2 + 0.15, d / 2 - 0.15]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.25, 8), woodMat);
      post.position.set(px, 1.125, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.08, d + 0.25), roofMat);
  roof.position.set(0, 2.28, 0);
  roof.rotation.x = 0.05;
  roof.castShadow = true;
  group.add(roof);

  // Escritorio de registro y control
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.82, 0.55), woodMat);
  desk.position.set(0, 0.41, 0.15);
  desk.castShadow = true;
  group.add(desk);

  // Extintor + conos de seguridad
  const ext = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.46, 10),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  ext.position.set(0.82, 0.23, 0.55);
  ext.castShadow = true;
  group.add(ext);

  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  for (const cx of [-0.9, 0.9]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 10), coneMat);
    cone.position.set(cx, 0.18, d / 2 - 0.15);
    cone.castShadow = true;
    group.add(cone);
  }

  group.userData = {
    title: 'Puesto de Seguridad y Control',
    category: 'Vigilancia 24h y Evacuación',
    desc: 'Garita de control de ingresos junto a la portada, registro de salidas y equipo contra incendios.',
    specs: [
      { label: 'Huella Total', val: '2.80 m × 2.50 m (7.0 m²)' },
      { label: 'Equipamiento', val: 'Escritorio control, extintor, conos' },
      { label: 'Función', val: 'Control de acceso y ruta de evacuación' }
    ]
  };

  return group;
}

export function createLogistica(pos = [0, 0, 0], rotY = 0) {
  const group = new THREE.Group();
  group.name = 'Servicio_Logistica';
  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.y = rotY;

  const tw = 3.9;
  const tl = 3.0;
  const canvasMat = getCanvasMaterial(0x3f4f34, { roughness: 0.78 });
  const crateMat = getWoodMaterial('broomstick', 0xb47d46);

  const base = new THREE.Mesh(new THREE.BoxGeometry(tw, 1.55, tl), canvasMat);
  base.position.y = 0.775;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.73, 0.95, 4), canvasMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.55 + 0.475;
  roof.castShadow = true;
  group.add(roof);

  // Cajas de suministros y bidones de agua al frente
  const crateGeo = new THREE.BoxGeometry(0.65, 0.44, 0.52);
  const c1 = new THREE.Mesh(crateGeo, crateMat);
  c1.position.set(-0.75, 0.22, tl / 2 + 0.35);
  c1.castShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(crateGeo, crateMat);
  c2.position.set(-0.75, 0.66, tl / 2 + 0.35);
  c2.rotation.y = 0.14;
  c2.castShadow = true;
  group.add(c2);

  const drumMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.45 });
  for (const dx of [0.45, 1.05]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.76, 12), drumMat);
    drum.position.set(dx, 0.38, tl / 2 + 0.35);
    drum.castShadow = true;
    group.add(drum);
  }

  group.userData = {
    title: 'Almacén de Logística e Intendencia',
    category: 'Abastecimiento y Herramientas',
    desc: 'Depósito general amplio para víveres, reserva de agua potable, herramientas y stock de palos.',
    specs: [
      { label: 'Huella Total', val: '4.40 m × 3.40 m (15.0 m²)' },
      { label: 'Equipamiento', val: 'Bidones agua, cajas víveres, herramientas' }
    ]
  };

  return group;
}

export function createComunicaciones(pos = [0, 0, 0], rotY = 0) {
  const group = new THREE.Group();
  group.name = 'Servicio_Comunicaciones';
  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.y = rotY;

  const woodMat = getWoodMaterial('eucalyptus');
  const roofMat = getCanvasMaterial(0x1e3a8a, { roughness: 0.7 });
  const ropeMat = getRopeMaterial(0xe7d3a3);

  const w = 2.8;
  const d = 2.2;

  // Pérgola ligera abierta para estación de medios
  for (const px of [-w / 2 + 0.15, w / 2 - 0.15]) {
    for (const pz of [-d / 2 + 0.15, d / 2 - 0.15]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 2.2, 8), woodMat);
      post.position.set(px, 1.1, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.07, d + 0.2), roofMat);
  roof.position.set(0, 2.22, 0);
  roof.castShadow = true;
  group.add(roof);

  // Mesa de trabajo + bancas
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.85), woodMat);
  tableTop.position.set(0, 0.76, 0);
  tableTop.castShadow = true;
  group.add(tableTop);

  for (const mx of [-0.75, 0.75]) {
    for (const mz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 6), woodMat);
      leg.position.set(mx, 0.37, mz);
      group.add(leg);
    }
  }

  for (const bz of [-0.58, 0.58]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.28), woodMat);
    bench.position.set(0, 0.42, bz);
    bench.castShadow = true;
    group.add(bench);
  }

  // 2 Laptops + trípode de cámara + parlante portátil
  const laptopMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 });
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  for (const lx of [-0.38, 0.34]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.22), laptopMat);
    base.position.set(lx, 0.81, 0.04);
    group.add(base);

    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.21, 0.016), screenMat);
    scr.position.set(lx, 0.91, -0.06);
    scr.rotation.x = -0.15;
    group.add(scr);
  }

  // Cámara en trípode
  const camTripod = new THREE.Group();
  camTripod.position.set(1.12, 0, 0.35);
  const camMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85 });
  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 6), camMat);
    leg.position.set(Math.cos(ang) * 0.18, 0.62, Math.sin(ang) * 0.18);
    leg.rotation.set(Math.sin(ang) * 0.18, 0, -Math.cos(ang) * 0.18);
    camTripod.add(leg);
  }
  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.24), camMat);
  camBody.position.y = 1.28;
  camTripod.add(camBody);
  group.add(camTripod);

  // Bandera/amarre sutil en poste frontal
  const lash = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 10), ropeMat);
  lash.position.set(-w / 2 + 0.15, 2.1, d / 2 - 0.15);
  lash.rotation.x = Math.PI / 2;
  group.add(lash);

  group.userData = {
    title: 'Estación de Comunicaciones y Audio',
    category: 'Comunicaciones y Medios',
    desc: 'Área techada independiente para edición de video, cobertura diaria, radio y sonido de formación.',
    specs: [
      { label: 'Huella Total', val: '3.20 m × 2.60 m (8.3 m²)' },
      { label: 'Equipamiento', val: '2 laptops, cámara en trípode, audio' }
    ]
  };

  return group;
}
