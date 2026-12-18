// Terreno procedural por chunks.
// El mundo total se define como cuadrado de ~1000 km² (31.6 km de lado).
// Solo se generan los chunks cercanos al jugador y se descartan los lejanos.
import * as THREE from 'three';
import { getTerrainMaterials } from './materials.js';

export const WORLD_SIZE = 31623;   // metros de lado (≈ 1000 km²)
export const CHUNK_SIZE = 64;      // metros por chunk
const HALF = WORLD_SIZE / 2;

// --- Ruido de valor, determinista por semilla ---
function hash(x, z, seed) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function smooth(t) { return t * t * (3 - 2 * t); }

function valueNoise(x, z, seed) {
  const x0 = Math.floor(x), z0 = Math.floor(z);
  const tx = smooth(x - x0), tz = smooth(z - z0);
  const a = hash(x0, z0, seed), b = hash(x0 + 1, z0, seed);
  const c = hash(x0, z0 + 1, seed), d = hash(x0 + 1, z0 + 1, seed);
  return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
}

// Altura en metros para una coordenada del mundo (función global: mismo resultado en cualquier chunk).
export function getHeight(x, z, seed = 1337) {
  let h = 0, amp = 1, freq = 1 / 900, total = 0;
  for (let o = 0; o < 5; o++) {
    h += valueNoise(x * freq, z * freq, seed + o) * amp;
    total += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  h /= total;
  // Llanuras con colinas suaves y zonas más altas hacia el centro del mapa
  const dist = Math.hypot(x, z) / HALF;
  return (h - 0.45) * 140 + (1 - Math.min(dist, 1)) * 30;
}

// Pendiente (0 = plano, 1 = vertical aprox.) a partir de diferencias de altura.
function slopeAt(x, z) {
  const e = 2;
  const dx = getHeight(x + e, z) - getHeight(x - e, z);
  const dz = getHeight(x, z + e) - getHeight(x, z - e);
  return Math.min(1, Math.hypot(dx, dz) / (2 * e) * 1.2);
}

// Color del suelo: mezcla de arena, hierba seca, tierra y roca según altura, pendiente y ruido.
// Son tintes que multiplican la textura del suelo (1 = sin cambio).
const C_SAND  = new THREE.Color(1.25, 1.1, 0.8);
const C_GRASS = new THREE.Color(1.0, 1.0, 1.0);
const C_DRY   = new THREE.Color(1.15, 1.05, 0.8);
const C_EARTH = new THREE.Color(1.1, 0.9, 0.75);
const C_ROCK  = new THREE.Color(0.8, 0.79, 0.77);
const _tmp = new THREE.Color();

function groundColor(x, z, y, slope, out) {
  // Variación de manchas: ruido de baja y alta frecuencia para no repetir textura
  const big = valueNoise(x / 140, z / 140, 91);
  const fine = valueNoise(x / 9, z / 9, 17);
  const variation = 0.85 + 0.3 * (big * 0.6 + fine * 0.4);

  // Base por altura: arena cerca del nivel bajo, luego hierba / tierra seca
  if (y < 3) out.copy(C_SAND);
  else if (big > 0.55) out.copy(C_DRY);
  else out.copy(C_GRASS);

  // Tierra expuesta en zonas medias sin pendiente
  if (big < 0.4 && y > 3) out.lerp(C_EARTH, 0.5);

  // Roca en pendientes fuertes o en zonas altas
  const rockMix = Math.min(1, Math.max(0, (slope - 0.35) * 2.5) + Math.max(0, (y - 70) / 60));
  out.lerp(C_ROCK, rockMix);

  out.multiplyScalar(variation);
  return out;
}

export class TerrainManager {
  constructor(scene, quality) {
    this.scene = scene;
    this.radius = quality.chunkRadius;
    this.segments = quality.terrainSegments || 24;
    this.chunks = new Map(); // "cx,cz" -> mesh
    this.material = getTerrainMaterials(quality.texSize || 1024).ground; // compartido por todos los chunks
  }

  key(cx, cz) { return cx + ',' + cz; }

  // Construye un chunk que cubre exactamente [ox, ox+CHUNK] x [oz, oz+CHUNK] en el mundo.
  buildChunk(cx, cz) {
    const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const n = this.segments;
    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, n, n);
    geo.rotateX(-Math.PI / 2);          // ahora el plano está en XZ, centrado en el origen local
    geo.translate(CHUNK_SIZE / 2, 0, CHUNK_SIZE / 2); // esquina en (0,0) local
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const wx = ox + pos.getX(i);
      const wz = oz + pos.getZ(i);
      const y = getHeight(wx, wz);
      pos.setY(i, y);
      const c = groundColor(wx, wz, y, slopeAt(wx, wz), _tmp);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // Repetir la textura 8 veces por chunk (una baldosa cada 8 m)
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8);

    const mesh = new THREE.Mesh(geo, this.material);
    mesh.position.set(ox, 0, oz);
    mesh.receiveShadow = true;
    return mesh;
  }

  // Carga chunks alrededor de la posición del jugador y descarta los lejanos.
  update(px, pz) {
    const pcx = Math.floor(px / CHUNK_SIZE);
    const pcz = Math.floor(pz / CHUNK_SIZE);
    const maxIndex = Math.floor(HALF / CHUNK_SIZE);
    const wanted = new Set();

    for (let dz = -this.radius; dz <= this.radius; dz++) {
      for (let dx = -this.radius; dx <= this.radius; dx++) {
        const cx = pcx + dx, cz = pcz + dz;
        if (cx < -maxIndex || cx >= maxIndex || cz < -maxIndex || cz >= maxIndex) continue;
        const k = this.key(cx, cz);
        wanted.add(k);
        if (!this.chunks.has(k)) {
          const mesh = this.buildChunk(cx, cz);
          this.scene.add(mesh);
          this.chunks.set(k, mesh);
        }
      }
    }

    for (const [k, mesh] of this.chunks) {
      if (!wanted.has(k)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        this.chunks.delete(k);
      }
    }
  }

  // Altura real del terreno en un punto (para colocar al jugador).
  heightAt(x, z) { return getHeight(x, z); }

  get loadedCount() { return this.chunks.size; }
}
