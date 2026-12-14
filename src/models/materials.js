import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Fábrica centralizada de texturas PBR procedurales y caché de materiales.
 * Genera mapas difusos (albedo), mapas de normales (Sobel sobre altura) y
 * mapas de rugosidad (roughness) sin dependencias externas de red, garantizando
 * carga instantánea y compatibilidad offline.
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

/**
 * Convierte un mapa de altura [0..255] en un NormalMap RGB usando filtro Sobel 3x3.
 */
function buildNormalTextureFromHeight(heightData, size, strength = 2.5, repeatX = 1, repeatY = 1) {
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
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

function makeCanvasTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function getGrassTextures(variant = 'lot', repeatX = 1, repeatY = 1) {
  const key = `grass_${variant}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const rng = createPrng(variant === 'lot' ? 401 : 907);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const baseBg = variant === 'lot'
    ? '#426b32'
    : variant === 'patio'
      ? '#4e7c3b'
      : '#365a2a';

  aCtx.fillStyle = baseBg;
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(115);

  // Manchas orgánicas suaves de suelo y densidad de césped
  for (let i = 0; i < 95; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 10 + rng() * 26;
    const g = aCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    const isWarm = rng() > 0.55;
    g.addColorStop(0, isWarm ? 'rgba(92, 118, 52, 0.24)' : 'rgba(38, 72, 28, 0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        aCtx.beginPath();
        aCtx.arc(cx + ox, cy + oy, rad, 0, Math.PI * 2);
        aCtx.fill();
      }
    }
  }

  // Briznas de césped pintadas en el mapa difuso + altura para el normalMap
  const bladeCount = variant === 'patio' ? 4200 : 3400;
  for (let i = 0; i < bladeCount; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 3 + rng() * 6;
    const ang = -Math.PI / 2 + (rng() - 0.5) * 1.1;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;

    const shade = rng();
    const color = shade > 0.72
      ? '#6b9444'
      : shade > 0.35
        ? '#4c7936'
        : '#315424';

    aCtx.strokeStyle = color;
    aCtx.lineWidth = 1 + rng() * 0.9;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        aCtx.beginPath();
        aCtx.moveTo(x + ox, y + oy);
        aCtx.lineTo(x2 + ox, y2 + oy);
        aCtx.stroke();
      }
    }

    const px = Math.floor(x) % size;
    const py = Math.floor(y) % size;
    height[py * size + px] = Math.min(255, height[py * size + px] + 60 + rng() * 75);

    rCtx.fillStyle = shade > 0.65 ? '#bebebe' : '#e8e8e8';
    rCtx.fillRect(px, py, 2, 2);
  }

  const result = {
    map: makeCanvasTexture(albedoCanvas, repeatX, repeatY, true),
    normalMap: buildNormalTextureFromHeight(height, size, 2.2, repeatX, repeatY),
    roughnessMap: makeCanvasTexture(roughCanvas, repeatX, repeatY, false)
  };
  textureCache.set(key, result);
  return result;
}

function getDirtTextures(repeatX = 1, repeatY = 1) {
  const key = `dirt_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const rng = createPrng(8821);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  aCtx.fillStyle = '#8b6a46';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#ececec';
  rCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(120);

  for (let i = 0; i < 120; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 8 + rng() * 20;
    const g = aCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(116, 86, 55, 0.30)' : 'rgba(164, 130, 88, 0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Gravilla fina y textura de tierra apisonada
  for (let i = 0; i < 3800; i++) {
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    const r = 1 + (rng() > 0.85 ? 1.6 : 0.6);
    const bright = rng();
    aCtx.fillStyle = bright > 0.82 ? '#b4926a' : bright > 0.4 ? '#785838' : '#5f4328';
    aCtx.fillRect(x, y, r, r);
    height[y * size + x] = bright > 0.7 ? 195 : 85;
  }

  const result = {
    map: makeCanvasTexture(albedoCanvas, repeatX, repeatY, true),
    normalMap: buildNormalTextureFromHeight(height, size, 2.8, repeatX, repeatY),
    roughnessMap: makeCanvasTexture(roughCanvas, repeatX, repeatY, false)
  };
  textureCache.set(key, result);
  return result;
}

function getWoodTextures(variant = 'eucalyptus', repeatX = 1, repeatY = 2) {
  const key = `wood_${variant}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 256;
  const rng = createPrng(variant === 'eucalyptus' ? 2048 : 3072);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  aCtx.fillStyle = variant === 'eucalyptus' ? '#7a5230' : '#b78b57';
  aCtx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(128);

  // Vetas longitudinales de madera/corteza
  const streakCount = variant === 'eucalyptus' ? 220 : 140;
  for (let i = 0; i < streakCount; i++) {
    const x = rng() * size;
    const w = 1 + rng() * (variant === 'eucalyptus' ? 4.5 : 2.5);
    const dark = rng() > 0.45;
    aCtx.fillStyle = variant === 'eucalyptus'
      ? (dark ? 'rgba(62, 36, 16, 0.35)' : 'rgba(155, 118, 76, 0.25)')
      : (dark ? 'rgba(130, 92, 48, 0.25)' : 'rgba(218, 182, 130, 0.25)');
    aCtx.fillRect(x, 0, w, size);

    const xi = Math.floor(x) % size;
    for (let y = 0; y < size; y++) {
      height[y * size + xi] = dark ? 75 : 185;
    }
  }

  // Nudos naturales de tronco
  if (variant === 'eucalyptus') {
    for (let k = 0; k < 7; k++) {
      const kx = rng() * size;
      const ky = rng() * size;
      aCtx.fillStyle = 'rgba(46, 26, 12, 0.5)';
      aCtx.beginPath();
      aCtx.ellipse(kx, ky, 4 + rng() * 4, 9 + rng() * 10, 0, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  const result = {
    map: makeCanvasTexture(albedoCanvas, repeatX, repeatY, true),
    normalMap: buildNormalTextureFromHeight(height, size, 3.0, repeatX, repeatY)
  };
  textureCache.set(key, result);
  return result;
}

function getCanvasNormalTexture() {
  const key = 'canvas_normal';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin(x * 0.85) * 28;
      const weft = Math.cos(y * 0.85) * 28;
      const ripstop = (x % 16 === 0 || y % 16 === 0) ? 26 : 0;
      height[y * size + x] = 128 + warp + weft + ripstop;
    }
  }
  const tex = buildNormalTextureFromHeight(height, size, 1.4, 6, 6);
  textureCache.set(key, tex);
  return tex;
}

function getRopeTextures() {
  const key = 'rope_sisal';
  if (textureCache.has(key)) return textureCache.get(key);

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size).fill(120);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const twist = Math.sin((x + y * 1.4) * 0.35);
      height[y * size + x] = 128 + twist * 70;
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
    map: makeCanvasTexture(canvas, 2, 12, true),
    normalMap: buildNormalTextureFromHeight(height, size, 2.5, 2, 12)
  };
  textureCache.set(key, result);
  return result;
}

export function getGrassMaterial(variant = 'lot', repeatX = 1, repeatY = 1) {
  const key = `mat_grass_${variant}_${repeatX}_${repeatY}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const tex = getGrassTextures(variant, repeatX, repeatY);
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: tex.roughnessMap,
    roughness: 0.92,
    metalness: 0.02
  });
  materialCache.set(key, mat);
  return mat;
}

export function getDirtMaterial(repeatX = 1, repeatY = 1) {
  const key = `mat_dirt_${repeatX}_${repeatY}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const tex = getDirtTextures(repeatX, repeatY);
  const mat = new THREE.MeshStandardMaterial({
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: tex.roughnessMap,
    roughness: 0.95,
    metalness: 0.02
  });
  materialCache.set(key, mat);
  return mat;
}

export function getWoodMaterial(variant = 'eucalyptus', tint = 0xffffff) {
  const key = `mat_wood_${variant}_${tint}`;
  if (materialCache.has(key)) return materialCache.get(key);

  const tex = getWoodTextures(variant, 1, 2);
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    map: tex.map,
    normalMap: tex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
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
    normalScale: new THREE.Vector2(1.0, 1.0),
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

/**
 * Helper listo para cargar modelos .glb/.gltf externos (ej. exportados desde Blender).
 */
export async function loadOptionalGLTF(url) {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return new Promise((resolve, reject) => {
    sharedGltfLoader.load(url, resolve, undefined, reject);
  });
}
