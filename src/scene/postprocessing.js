import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { N8AOPass } from 'n8ao';

/**
 * Pipeline de postprocesado fotorrealista:
 * - N8AOPass (Oclusión Ambiental en pantalla para sombras de contacto reales)
 * - UnrealBloomPass sutil (brillo cálido en luces nocturnas y atardecer)
 * - OutputPass (ToneMapping ACES + sRGB)
 * Incluye fallback automático si algún navegador/GPU falla con WebGL2 MRT.
 */
export function createPostProcessing(renderer, scene, camera) {
  let composer = null;
  let n8aoPass = null;
  let bloomPass = null;
  let enabled = true;

  const isMobile = window.innerWidth <= 768;
  const width = window.innerWidth;
  const height = window.innerHeight;

  try {
    composer = new EffectComposer(renderer);

    n8aoPass = new N8AOPass(scene, camera, width, height);
    n8aoPass.configuration.aoRadius = 0.65;
    n8aoPass.configuration.distanceFalloff = 0.9;
    n8aoPass.configuration.intensity = 1.65;
    n8aoPass.configuration.aoSamples = isMobile ? 8 : 16;
    n8aoPass.configuration.denoiseSamples = isMobile ? 4 : 8;
    n8aoPass.configuration.halfRes = isMobile;
    n8aoPass.configuration.gammaCorrection = false; // OutputPass maneja ACES + sRGB
    composer.addPass(n8aoPass);

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.16, // strength día
      0.45, // radius
      0.92  // threshold alto para no lavar el cielo ni banners
    );
    composer.addPass(bloomPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);
  } catch (err) {
    console.warn('Postprocesado N8AO desactivado por compatibilidad, usando render directo:', err);
    enabled = false;
    composer = null;
  }

  function setSize(w, h) {
    if (!composer || !enabled) return;
    composer.setSize(w, h);
    if (n8aoPass) n8aoPass.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w, h);
  }

  function setTimeMode(mode) {
    if (!bloomPass) return;
    if (mode === 'night') {
      bloomPass.strength = 0.52;
      bloomPass.threshold = 0.78;
    } else if (mode === 'sunset') {
      bloomPass.strength = 0.28;
      bloomPass.threshold = 0.86;
    } else {
      bloomPass.strength = 0.14;
      bloomPass.threshold = 0.94;
    }
  }

  function render() {
    if (enabled && composer) {
      try {
        composer.render();
        return;
      } catch (err) {
        console.warn('Error en composer.render, cambiando a render directo:', err);
        enabled = false;
      }
    }
    renderer.render(scene, camera);
  }

  return { render, setSize, setTimeMode };
}
