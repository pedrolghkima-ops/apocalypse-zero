// Vegetación por chunk con modelos GLB reales (InstancedMesh: un draw call por parte y chunk).
// Los modelos vienen en 1K (ESTÁNDAR/ALTO) o 2K (MÁXIMO) desde /models/1k o /models/2k.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getHeight, CHUNK_SIZE, WORLD_SIZE } from './terrain.js';

const TREES_PER_CHUNK = 12;     // candidatos por chunk (algunos se descartan)
const TREE_SCALE = 2.5;         // ajusta si los árboles salen muy grandes o chicos
const HALF = WORLD_SIZE / 2;

// Modelos de árbol que se mezclan al azar (los troncos caídos se dejan para decoración).
const TREE_FILES = ['arbol_normal', 'arbol_grande'];

// Número pseudoaleatorio determinista (0..1) a partir de coordenadas.
function rnd(x, z, seed) {
  const s = Math.sin(x * 12.9898 + z * 78.233 + seed * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

// Carga los modelos de árbol y guarda cada parte (geometría + material) para instanciarla.
async function loadTreeTypes(folder) {
  const loader = new GLTFLoader();
  const types = [];
  for (const name of TREE_FILES) {
    const gltf = await loader.loadAsync(`models/${folder}/${name}.glb`);
    gltf.scene.updateMatrixWorld(true);
    const parts = [];
    gltf.scene.traverse((obj) => {
      if (obj.isMesh) {
        const geo = obj.geometry.clone().applyMatrix4(obj.matrixWorld);
        parts.push({ geometry: geo, material: obj.material });
      }
    });
    types.push({ name, parts });
  }
  return types;
}

export class Vegetation {
  constructor(scene, quality) {
    this.scene = scene;
    this.radius = quality.chunkRadius;
    this.folder = quality.texSize >= 2048 ? '2k' : '1k';
    this.types = null;            // se llena al cargar los modelos
    this.chunks = new Map();      // "cx,cz" -> [InstancedMesh, ...]
    this.dummy = new THREE.Object3D();
    this.ready = false;
    loadTreeTypes(this.folder)
      .then((t) => { this.types = t; this.ready = true; })
      .catch((err) => console.error('No se pudieron cargar los árboles:', err));
  }

  // Decide si un punto puede tener árbol: no en arena, ni en roca, ni en pendientes fuertes.
  canGrow(x, z, y) {
    if (y < 4 || y > 60) return false;
    const e = 3;
    const slope = Math.hypot(getHeight(x + e, z) - getHeight(x - e, z),
                             getHeight(x, z + e) - getHeight(x, z - e)) / (2 * e);
    return slope < 0.35;
  }

  buildChunk(cx, cz) {
    const ox = cx * CHUNK_SIZE, oz = cz * CHUNK_SIZE;
    const spotsByType = this.types.map(() => []);

    for (let i = 0; i < TREES_PER_CHUNK; i++) {
      const x = ox + rnd(cx * 31 + i, cz, 1) * CHUNK_SIZE;
      const z = oz + rnd(cx, cz * 17 + i, 2) * CHUNK_SIZE;
      if (Math.abs(x) > HALF - 50 || Math.abs(z) > HALF - 50) continue;
      const y = getHeight(x, z);
      if (!this.canGrow(x, z, y)) continue;
      const t = Math.floor(rnd(x, z, 5) * this.types.length);
      spotsByType[t].push({ x, y, z, s: TREE_SCALE * (0.8 + rnd(x, z, 3) * 0.5), r: rnd(x, z, 4) * Math.PI * 2 });
    }

    const meshes = [];
    this.types.forEach((type, ti) => {
      const spots = spotsByType[ti];
      if (spots.length === 0) return;
      for (const part of type.parts) {
        const im = new THREE.InstancedMesh(part.geometry, part.material, spots.length);
        spots.forEach((p, i) => {
          this.dummy.position.set(p.x, p.y, p.z);
          this.dummy.rotation.set(0, p.r, 0);
          this.dummy.scale.setScalar(p.s);
          this.dummy.updateMatrix();
          im.setMatrixAt(i, this.dummy.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = true;
        meshes.push(im);
      }
    });
    return meshes;
  }

  update(px, pz) {
    if (!this.ready) return;   // esperando a que carguen los modelos
    const pcx = Math.floor(px / CHUNK_SIZE);
    const pcz = Math.floor(pz / CHUNK_SIZE);
    const wanted = new Set();

    for (let dz = -this.radius; dz <= this.radius; dz++) {
      for (let dx = -this.radius; dx <= this.radius; dx++) {
        const cx = pcx + dx, cz = pcz + dz;
        const k = cx + ',' + cz;
        wanted.add(k);
        if (!this.chunks.has(k)) {
          const meshes = this.buildChunk(cx, cz);
          this.chunks.set(k, meshes);
          for (const m of meshes) this.scene.add(m);
        }
      }
    }

    for (const [k, meshes] of this.chunks) {
      if (!wanted.has(k)) {
        for (const m of meshes) {
          this.scene.remove(m);
          m.dispose();   // libera solo el buffer de instancias; la geometría es compartida
        }
        this.chunks.delete(k);
      }
    }
  }
}
