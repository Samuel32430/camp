import * as THREE from 'three';
import { getWoodMaterial } from '../models/materials.js';

/**
 * Iluminación Nocturna independiente del toldo (eliminado).
 * Coloca postes de madera perimetrales con guirnaldas cálidas alrededor del
 * Patio de Formación, la Portada Pionera y el corredor principal del campamento.
 */
export function createLucesNocturnas() {
  const group = new THREE.Group();
  group.name = 'LucesNocturnasGroup';

  const woodMat = getWoodMaterial('eucalyptus');
  const cableMat = new THREE.LineBasicMaterial({ color: 0x1f2937 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.1
  });
  const bulbGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const poleGeo = new THREE.CylinderGeometry(0.032, 0.04, 2.7, 7);

  let pointLights = [];
  let currentMode = 'day';

  function clearGroup() {
    pointLights = [];
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child.geometry && child.geometry !== bulbGeo && child.geometry !== poleGeo) {
        child.geometry.dispose();
      }
    }
  }

  function addLightPole(x, z) {
    const pole = new THREE.Mesh(poleGeo, woodMat);
    pole.position.set(x, 1.35, z);
    pole.castShadow = true;
    group.add(pole);
    return new THREE.Vector3(x, 2.62, z);
  }

  function addStringBetween(p1, p2, bulbs = 7) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const p = new THREE.Vector3().lerpVectors(p1, p2, t);
      p.y -= Math.sin(t * Math.PI) * 0.28;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)), cableMat));

    for (let i = 1; i < bulbs; i++) {
      const pos = curve.getPoint(i / bulbs);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.copy(pos);
      group.add(bulb);
    }
  }

  function updateLucesNocturnas(layoutConfig) {
    clearGroup();
    if (!layoutConfig || !layoutConfig.formacion) return;

    const f = layoutConfig.formacion;
    const hx = f.w / 2 - 0.35;
    const hz = f.d / 2 - 0.35;

    // 4 Postes en las esquinas del Patio de Formación con guirnaldas perimetrales
    const c1 = addLightPole(f.x - hx, f.z - hz);
    const c2 = addLightPole(f.x + hx, f.z - hz);
    const c3 = addLightPole(f.x + hx, f.z + hz);
    const c4 = addLightPole(f.x - hx, f.z + hz);

    addStringBetween(c1, c2, 8);
    addStringBetween(c2, c3, 6);
    addStringBetween(c3, c4, 8);
    addStringBetween(c4, c1, 6);

    // Puntos de luz cálida en formación, portada y corredor
    const lightPositions = [
      [f.x, 2.7, f.z],
      ...(layoutConfig.avenueLights || [])
    ];

    lightPositions.forEach(([lx, ly, lz]) => {
      const pl = new THREE.PointLight(0xffb74d, 0.0, 14.0, 1.6);
      pl.position.set(lx, ly, lz);
      pl.castShadow = false;
      group.add(pl);
      pointLights.push(pl);
    });

    // Foco cálido hacia la Portada Pionera
    if (layoutConfig.portada) {
      const p = layoutConfig.portada;
      const forward = new THREE.Vector3(Math.sin(p.rotY), 0, Math.cos(p.rotY));
      const spotPos = new THREE.Vector3(p.pos[0], 2.2, p.pos[2]).addScaledVector(forward, 2.2);
      const porticoLight = new THREE.PointLight(0xffe0a3, 0.0, 13.0, 1.5);
      porticoLight.position.copy(spotPos);
      porticoLight.castShadow = false;
      group.add(porticoLight);
      pointLights.push(porticoLight);
    }

    setLucesNocturnasMode(currentMode);
  }

  function setLucesNocturnasMode(mode) {
    currentMode = mode;
    if (mode === 'night') {
      bulbMat.emissiveIntensity = 3.0;
      pointLights.forEach((l, idx) => {
        l.intensity = idx === 0 ? 4.2 : 3.2;
      });
    } else if (mode === 'sunset') {
      bulbMat.emissiveIntensity = 1.4;
      pointLights.forEach(l => {
        l.intensity = 1.1;
      });
    } else {
      bulbMat.emissiveIntensity = 0.0;
      pointLights.forEach(l => {
        l.intensity = 0.0;
      });
    }
  }

  return {
    lucesNocturnasGroup: group,
    updateLucesNocturnas,
    setLucesNocturnasMode
  };
}
