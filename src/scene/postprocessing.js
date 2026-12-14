import * as THREE from 'three';

/**
 * Pipeline dual de renderizado:
 * - Modo 'fast' (por defecto): renderizado directo WebGL para 60 FPS fluidos y carga instantánea.
 * - Modo 'high': carga diferida de N8AOPass (halfRes, sombras de contacto AO) + UnrealBloomPass + OutputPass.
 */
export function createPostProcessing(renderer, scene, camera) {
  let composer = null;
  let n8aoPass = null;
  let bloomPass = null;
  let qualityMode = 'fast';
  let timeMode = 'day';
  let initInProgress = false;
  let failed = false;

  async function ensureHighPipeline() {
    if (composer || initInProgress || failed) return;
    initInProgress = true;
    try {
      const [
        { EffectComposer },
        { UnrealBloomPass },
        { OutputPass },
        { N8AOPass }
      ] = await Promise.all([
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
        import('three/examples/jsm/postprocessing/OutputPass.js'),
        import('n8ao')
      ]);

      const width = window.innerWidth;
      const height = window.innerHeight;

      composer = new EffectComposer(renderer);

      n8aoPass = new N8AOPass(scene, camera, width, height);
      n8aoPass.configuration.aoRadius = 0.65;
      n8aoPass.configuration.distanceFalloff = 0.9;
      n8aoPass.configuration.intensity = 1.55;
      n8aoPass.configuration.aoSamples = 8;
      n8aoPass.configuration.denoiseSamples = 4;
      n8aoPass.configuration.halfRes = true;
      n8aoPass.configuration.gammaCorrection = false;
      composer.addPass(n8aoPass);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.28,
        0.42,
        0.84
      );
      composer.addPass(bloomPass);

      composer.addPass(new OutputPass());
      applyBloomForTimeMode();
    } catch (err) {
      console.warn('No se pudo activar postprocesado Alto; manteniendo modo Rápido:', err);
      failed = true;
      composer = null;
    } finally {
      initInProgress = false;
    }
  }

  function applyBloomForTimeMode() {
    if (!bloomPass) return;
    if (timeMode === 'night') {
      bloomPass.enabled = true;
      bloomPass.strength = 0.50;
      bloomPass.threshold = 0.78;
    } else if (timeMode === 'sunset') {
      bloomPass.enabled = true;
      bloomPass.strength = 0.25;
      bloomPass.threshold = 0.86;
    } else {
      // Sin bloom durante el día para máximo rendimiento
      bloomPass.enabled = false;
    }
  }

  function setSize(w, h) {
    if (!composer) return;
    composer.setSize(w, h);
    if (n8aoPass) n8aoPass.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w, h);
  }

  function setTimeMode(mode) {
    timeMode = mode;
    applyBloomForTimeMode();
  }

  function setQualityMode(mode) {
    qualityMode = mode === 'high' ? 'high' : 'fast';
    if (qualityMode === 'high' && !composer && !failed) {
      ensureHighPipeline();
    }
  }

  function render() {
    if (qualityMode === 'high' && composer && !failed) {
      try {
        composer.render();
        return;
      } catch (err) {
        console.warn('Error en composer.render, regresando a modo Rápido:', err);
        failed = true;
      }
    }
    renderer.render(scene, camera);
  }

  return { render, setSize, setTimeMode, setQualityMode };
}
