import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Fábrica optimizada de texturas PBR procedurales y caché de materiales.
 * Comparte 1 sola textura base de césped (128×128) tintada por zona para
 * arrancar en < 40 ms sin bloquear el hilo principal.
 */

const textureCache = new Map();
const materialCache = new Map();
let sharedGltfLoader = null;

function createPrng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildNormalTextureFromHeight(heightData, size, strength = 2.2) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const out = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dY = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeCanvasTexture(canvas, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function cloneWithRepeat(baseTex, repeatX, repeatY) {
  if (repeatX === 1 && repeatY === 1) return baseTex;
  const cloned = baseTex.clone();
  cloned.repeat.set(repeatX, repeatY);
  cloned.needsUpdate = true;
  return cloned;
}

function getBaseGrassTextures() {
  if (textureCache.has('grass_base')) return textureCache.get('grass_base');

  const size = 128;
  const rng = createPrng(401);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  // Base neutra luminosa para tintar limpiamente por zona (outer / lot / patio)
  aCtx.fillStyle = '#7ba864';
  aCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(118);

  for (let i = 0; i < 36; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 8 + rng() * 18;
    const g = aCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(142, 178, 96, 0.25)' : 'rgba(64, 104, 48, 0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  for (let i = 0; i < 720; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 3 + rng() * 5;
    const ang = -Math.PI / 2 + (rng() - 0.5) * 1.1;
    aCtx.strokeStyle = rng() > 0.5 ? '#9bc272' : '#588242';
    aCtx.lineWidth = 1;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    aCtx.stroke();

    const px = Math.floor(x) % size;
    const py = Math.floor(y) % size;
    height[py * size + px] = Math.min(255, height[py * size + px] + 70);
  }

  const result = {
    map: makeCanvasTexture(albedoCanvas, true),
    normalMap: buildNormalTextureFromHeight(height, size, 2.0)
  };
  textureCache.set('grass_base', result);
  return result;
}

function getBaseDirtTextures() {
  if (textureCache.has('dirt_base')) return textureCache.get('dirt_base');

  const size = 128;
  const rng = createPrng(8821);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  aCtx.fillStyle = '#8b6a46';
  aCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(120);

  for (let i = 0; i < 32; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 6 + rng() * 14;
    const g = aCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(116, 86, 55, 0.28)' : 'rgba(164, 130, 88, 0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  for (let i = 0; i < 850; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    const bright = rng();
    aCtx.fillStyle = bright > 0.8 ? '#b4926a' : bright > 0.4 ? '#785838' : '#5f4328';
    aCtx.fillRect(x, y, 1.5, 1.5);
    height[y * size + x] = bright > 0.65 ? 190 : 88;
  }

  const result = {
    map: makeCanvasTexture(albedoCanvas, true),
    normalMap: buildNormalTextureFromHeight(height, size, 2.4)
  };
  textureCache.set('dirt_base', result);
  return result;
}

function getWoodTextures(variant = 'eucalyptus') {
  const key = `wood_${variant}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const rng = createPrng(variant === 'eucalyptus' ? 2048 : 3072);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  aCtx.fillStyle = variant === 'eucalyptus' ? '#7a5230' : '#b78b57';
  aCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(128);
  const streakCount = variant === 'eucalyptus' ? 95 : 65;

  for (let i = 0; i < streakCount; i++) {
    const x = rng() * size;
    const w = 1 + rng() * 2.5;
    const dark = rng() > 0.45;
    aCtx.fillStyle = variant === 'eucalyptus'
      ? (dark ? 'rgba(62, 36, 16, 0.35)' : 'rgba(155, 118, 76, 0.25)')
      : (dark ? 'rgba(130, 92, 48, 0.25)' : 'rgba(218, 182, 130, 0.25)');
    aCtx.fillRect(x, 0, w, size);

    const xi = Math.floor(x) % size;
    for (let y = 0; y < size; y++) {
      height[y * size + xi] = dark ? 80 : 180;
    }
  }

  const result = {
    map: cloneWithRepeat(makeCanvasTexture(albedoCanvas, true), 1, 2),
    normalMap: cloneWithRepeat(buildNormalTextureFromHeight(height, size, 2.6), 1, 2)
  };
  textureCache.set(key, result);
  return result;
}

function getCanvasNormalTexture() {
  if (textureCache.has('canvas_normal')) return textureCache.get('canvas_normal');

  const size = 64;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      height[y * size + x] = 128 + Math.sin(x * 0.9) * 26 + Math.cos(y * 0.9) * 26;
    }
  }
  const tex = cloneWithRepeat(buildNormalTextureFromHeight(height, size, 1.3), 6, 6);
  textureCache.set('canvas_normal', tex);
  return tex;
}

function getRopeTextures() {
  if (textureCache.has('rope_sisal')) return textureCache.get('rope_sisal');

  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(120);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const twist = Math.sin((x + y * 1.4) * 0.45);
      height[y * size + x] = 128 + twist * 65;
      if (twist > 0.35) {
        ctx.fillStyle = 'rgba(245, 224, 180, 0.25)';
        ctx.fillRect(x, y, 1, 1);
      } else if (twist < -0.35) {
        ctx.fillStyle = 'rgba(110, 78, 38, 0.28)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  const result = {
    map: cloneWithRepeat(makeCanvasTexture(canvas, true), 2, 10),
    normalMap: cloneWithRepeat(buildNormalTextureFromHeight(height, size, 2.2), 2, 10)
  };
  textureCache.set('rope_sisal', result);
  return result;
}

export function getGrassMaterial(variant = 'lot', repeatX = 1, repeatY = 1) {
  const key = `mat_grass_${variant}_${repeatX}_${repeatY}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const base = getBaseGrassTextures();
  const tint = variant === 'patio' ? 0xc2e6a4 : variant === 'lot' ? 0xa3d184 : 0x86b36b;

  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    map: cloneWithRepeat(base.map, repeatX, repeatY),
    normalMap: cloneWithRepeat(base.normalMap, repeatX, repeatY),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.92,
    metalness: 0.02
  });
  materialCache.set(key, mat);
  return mat;
}

export function getDirtMaterial(repeatX = 1, repeatY = 1) {
  const key = `mat_dirt_${repeatX}_${repeatY}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const base = getBaseDirtTextures();
  const mat = new THREE.MeshStandardMaterial({
    map: cloneWithRepeat(base.map, repeatX, repeatY),
    normalMap: cloneWithRepeat(base.normalMap, repeatX, repeatY),
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.95,
    metalness: 0.02
  });
  materialCache.set(key, mat);
  return mat;
}

export function getWoodMaterial(variant = 'eucalyptus', tint = 0xffffff) {
  const key = `mat_wood_${variant}_${tint}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const tex = getWoodTextures(variant);
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: variant === 'eucalyptus' ? 0.88 : 0.78,
    metalness: 0.03
  });
  materialCache.set(key, mat);
  return mat;
}

export function getCanvasMaterial(colorHex, options = {}) {
  const { roughness = 0.72, metalness = 0.04, doubleSide = true } = options;
  const key = `mat_canvas_${colorHex}_${roughness}_${doubleSide}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    normalMap: getCanvasNormalTexture(),
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness,
    metalness,
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
  materialCache.set(key, mat);
  return mat;
}

export function getRopeMaterial(colorHex = 0xe7d3a3) {
  const key = `mat_rope_${colorHex}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const tex = getRopeTextures();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.9,
    metalness: 0.02
  });
  materialCache.set(key, mat);
  return mat;
}

export function getRafiaMaterial(colorType = 'azul') {
  const color = colorType === 'verde' ? 0x1a7a3f : 0x1a3a8f;
  const key = `mat_rafia_${colorType}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const mat = new THREE.MeshStandardMaterial({
    color,
    normalMap: getCanvasNormalTexture(),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.45,
    metalness: 0.08,
    side: THREE.DoubleSide
  });
  materialCache.set(key, mat);
  return mat;
}

export async function loadOptionalGLTF(url) {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return new Promise((resolve, reject) => {
    sharedGltfLoader.load(url, resolve, undefined, reject);
  });
}
