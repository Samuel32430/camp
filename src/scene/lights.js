import * as THREE from 'three';

/**
 * Iluminación direccional calibrada para el lote oficial de 65.00 m × 15.00 m (943.75 m²)
 * sincronizada con el Sky físico y el entorno IBL en Día, Atardecer y Noche.
 */
export function createLights(scene, environmentController) {
  const lightsGroup = new THREE.Group();
  lightsGroup.name = 'LightsGroup';

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b5323, 0.65);
  hemiLight.position.set(0, 35, 0);
  lightsGroup.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff5e6, 2.2);
  dirLight.position.set(28, 38, 24);
  dirLight.castShadow = true;

  // 1024×1024 por defecto para arranque y FPS rápidos; sube a 2048 en modo Alto
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 135;

  dirLight.shadow.camera.left = -42;
  dirLight.shadow.camera.right = 42;
  dirLight.shadow.camera.top = 24;
  dirLight.shadow.camera.bottom = -24;
  dirLight.shadow.bias = -0.0004;
  dirLight.shadow.normalBias = 0.03;
  dirLight.shadow.radius = 2.0;
  lightsGroup.add(dirLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.22);
  lightsGroup.add(ambientLight);

  // Bóveda de Estrellas para el Modo Noche
  const starsGeo = new THREE.BufferGeometry();
  const starsCount = 460;
  const starPositions = new Float32Array(starsCount * 3);
  for (let i = 0; i < starsCount; i++) {
    const r = 110 + Math.random() * 45;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * (Math.PI * 0.44);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.2,
    transparent: true,
    opacity: 0.0
  });
  const starsMesh = new THREE.Points(starsGeo, starsMat);
  starsMesh.visible = false;
  lightsGroup.add(starsMesh);

  scene.add(lightsGroup);

  function setShadowQuality(qualityMode) {
    const isMobile = window.innerWidth <= 768;
    const targetSize = qualityMode === 'high' && !isMobile ? 2048 : 1024;
    if (dirLight.shadow.mapSize.width !== targetSize) {
      dirLight.shadow.mapSize.width = targetSize;
      dirLight.shadow.mapSize.height = targetSize;
      if (dirLight.shadow.map) {
        dirLight.shadow.map.dispose();
        dirLight.shadow.map = null;
      }
    }
  }

  function setTimeMode(mode) {
    if (environmentController) {
      environmentController.updateSkyAndIBL(mode);
    }

    if (mode === 'day') {
      scene.background = new THREE.Color(0x93c5fd);
      scene.fog = new THREE.FogExp2(0xcbe5ff, 0.0042);
      dirLight.color.setHex(0xfff6e8);
      dirLight.intensity = 2.35;
      dirLight.position.set(28, 38, 24);
      hemiLight.color.setHex(0xdbeafe);
      hemiLight.groundColor.setHex(0x3b5323);
      hemiLight.intensity = 0.65;
      ambientLight.intensity = 0.22;
      starsMesh.visible = false;
      starsMat.opacity = 0.0;
    } else if (mode === 'sunset') {
      scene.background = new THREE.Color(0x52283a);
      scene.fog = new THREE.FogExp2(0x7c3e45, 0.0055);
      dirLight.color.setHex(0xff8c42);
      dirLight.intensity = 2.1;
      dirLight.position.set(42, 10, 12);
      hemiLight.color.setHex(0xfbbf24);
      hemiLight.groundColor.setHex(0x3f2310);
      hemiLight.intensity = 0.5;
      ambientLight.intensity = 0.16;
      starsMesh.visible = false;
      starsMat.opacity = 0.0;
    } else if (mode === 'night') {
      scene.background = new THREE.Color(0x060913);
      scene.fog = new THREE.FogExp2(0x060913, 0.0072);
      dirLight.color.setHex(0x60a5fa);
      dirLight.intensity = 0.34;
      dirLight.position.set(-22, 28, -18);
      hemiLight.color.setHex(0x1e293b);
      hemiLight.groundColor.setHex(0x0b1220);
      hemiLight.intensity = 0.35;
      ambientLight.intensity = 0.12;
      starsMesh.visible = true;
      starsMat.opacity = 0.9;
    }
  }

  setTimeMode('day');

  return { lightsGroup, setTimeMode, setShadowQuality };
}
