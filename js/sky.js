// Cielo con degradado vertical (cenit azul, horizonte cálido). Barato: es una textura, no una esfera.
import * as THREE from 'three';

export const HORIZON_COLOR = '#c9d6dc';

export function createSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0.0, '#4f7fb0');   // cenit
  g.addColorStop(0.55, '#9bbcd3');
  g.addColorStop(0.85, HORIZON_COLOR);
  g.addColorStop(1.0, '#d8cdb5');   // justo sobre el suelo
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
