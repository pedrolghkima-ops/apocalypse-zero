// Materiales PBR generados por código (sin descargar imágenes).
// Cada textura es un mapa de color (albedo), rugosidad y normales calculados a partir de ruido.
// Las texturas son "tileables" (se repiten sin costuras) y se generan una sola vez.
import * as THREE from 'three';

// Hash determinista y ruido de valor con periodo, para que la textura se repita sin costura.
function hash(x, y, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function smooth(t) { return t * t * (3 - 2 * t); }

// Ruido de valor con periodo P (x e y se envuelven en P).
function tileNoise(x, y, period, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const tx = smooth(x - xi), ty = smooth(y - yi);
  const x0 = ((xi % period) + period) % period, x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period, y1 = (y0 + 1) % period;
  const a = hash(x0, y0, seed), b = hash(x1, y0, seed);
  const c = hash(x0, y1, seed), d = hash(x1, y1, seed);
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}

// Suma de octavas tileables, normalizada a 0..1.
function fbm(u, v, basePeriod, octaves, seed) {
  let sum = 0, amp = 1, total = 0, period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += tileNoise(u * period, v * period, period, seed + o * 17) * amp;
    total += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / total;
}

// Genera una textura PBR completa: color, rugosidad y normales.
// spec: { colors: [[r,g,b], ...] colores de referencia, roughness: [min, max], seed }
function buildPBR(spec) {
  const n = spec.size;   // resolución en píxeles (256, 512, 1024 o 2048)
  const height = new Float32Array(n * n);
  const albedo = new Uint8ClampedArray(n * n * 4);
  const rough = new Uint8ClampedArray(n * n * 4);

  // 1) Altura y mezcla de colores
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n;
      const big = fbm(u, v, 4, 3, spec.seed);        // manchas grandes
      const fine = fbm(u, v, 32, 4, spec.seed + 100); // grano fino
      const speck = hash(x, y, spec.seed + 999);      // motas
      const h = big * 0.6 + fine * 0.4;
      height[y * n + x] = h;

      // Interpolar entre colores de referencia según el ruido
      const cols = spec.colors;
      const t = Math.min(0.999, Math.max(0, big * 1.4 - 0.2)) * (cols.length - 1);
      const i0 = Math.floor(t), f = t - i0;
      const c0 = cols[i0], c1 = cols[Math.min(i0 + 1, cols.length - 1)];
      let r = c0[0] + (c1[0] - c0[0]) * f;
      let g = c0[1] + (c1[1] - c0[1]) * f;
      let b = c0[2] + (c1[2] - c0[2]) * f;

      // Variación fina y motas oscuras (suciedad, piedras)
      const grain = 0.82 + 0.25 * fine;
      const dirt = speck > 0.985 ? 0.55 : 1.0;
      r *= grain * dirt; g *= grain * dirt; b *= grain * dirt;

      const idx = (y * n + x) * 4;
      albedo[idx] = Math.min(255, r * 255);
      albedo[idx + 1] = Math.min(255, g * 255);
      albedo[idx + 2] = Math.min(255, b * 255);
      albedo[idx + 3] = 255;

      // Rugosidad: más alta en zonas de suciedad y rugosidad base
      const rr = spec.roughness[0] + (spec.roughness[1] - spec.roughness[0]) * (0.5 + 0.5 * fine);
      rough[idx] = rough[idx + 1] = rough[idx + 2] = Math.min(255, rr * 255);
      rough[idx + 3] = 255;
    }
  }

  // 2) Normales a partir del gradiente de altura
  const normal = new Uint8ClampedArray(n * n * 4);
  const strength = spec.bumpStrength ?? 2.0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const hL = height[y * n + ((x - 1 + n) % n)];
      const hR = height[y * n + ((x + 1) % n)];
      const hD = height[((y - 1 + n) % n) * n + x];
      const hU = height[((y + 1) % n) * n + x];
      let nx = (hL - hR) * strength, ny = (hD - hU) * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const idx = (y * n + x) * 4;
      normal[idx] = (nx * 0.5 + 0.5) * 255;
      normal[idx + 1] = (ny * 0.5 + 0.5) * 255;
      normal[idx + 2] = (nz * 0.5 + 0.5) * 255;
      normal[idx + 3] = 255;
    }
  }

  const make = (data, srgb) => {
    const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: make(albedo, true),
    roughnessMap: make(rough, false),
    normalMap: make(normal, false),
  };
}

// Materiales compartidos (no se repiten en cada chunk).
// Cache por resolución: cada calidad usa su propia textura y se genera una sola vez.
const cache = new Map();
export function getTerrainMaterials(size = 1024) {
  if (cache.has(size)) return cache.get(size);
  const ground = buildPBR({
    size,
    seed: 7,
    colors: [
      [0.36, 0.34, 0.20],  // tierra seca
      [0.30, 0.37, 0.18],  // hierba seca
      [0.28, 0.34, 0.16],  // hierba más verde
      [0.42, 0.37, 0.25],  // tierra clara
    ],
    roughness: [0.8, 1.0],
    bumpStrength: 3.0,
  });
  const built = {
    ground: new THREE.MeshStandardMaterial({
      map: ground.map,
      roughnessMap: ground.roughnessMap,
      normalMap: ground.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      vertexColors: true,   // tinte por altura/pendiente (roca, arena)
      roughness: 1,
      metalness: 0,
    }),
  };
  cache.set(size, built);
  return built;
}
