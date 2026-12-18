// Personaje básico: movimiento con joystick táctil o teclado (WASD para pruebas en PC).
import * as THREE from 'three';

const WALK = 3.2;   // m/s
const RUN = 6.5;    // m/s
const EYE = 1.7;

export class Player {
  constructor(camera, terrain) {
    this.camera = camera;
    this.terrain = terrain;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0.35;
    this.joy = { x: 0, y: 0 };   // -1..1
    this.keys = new Set();
    this.sprinting = false;
    this.pos.y = terrain.heightAt(0, 0) + EYE;
  }

  update(dt) {
    // Entrada de teclado
    let kx = 0, ky = 0;
    if (this.keys.has('KeyW')) ky -= 1;
    if (this.keys.has('KeyS')) ky += 1;
    if (this.keys.has('KeyA')) kx -= 1;
    if (this.keys.has('KeyD')) kx += 1;
    const ix = Math.abs(this.joy.x) > 0.01 ? this.joy.x : kx;
    const iy = Math.abs(this.joy.y) > 0.01 ? this.joy.y : ky;

    const len = Math.hypot(ix, iy);
    if (len > 0.01) {
      const speed = (this.sprinting ? RUN : WALK) * Math.min(len, 1);
      // Dirección relativa a la cámara
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const mx = (rx * ix + fx * -iy) / len;
      const mz = (rz * ix + fz * -iy) / len;
      this.pos.x += mx * speed * dt;
      this.pos.z += mz * speed * dt;
    }

    // Seguir el terreno
    const target = this.terrain.heightAt(this.pos.x, this.pos.z) + EYE;
    this.pos.y += (target - this.pos.y) * Math.min(1, dt * 12);

    // Cámara en tercera persona
    const dist = 4.5;
    const cx = this.pos.x + Math.sin(this.yaw) * dist * Math.cos(this.pitch);
    const cz = this.pos.z + Math.cos(this.yaw) * dist * Math.cos(this.pitch);
    const cy = this.pos.y + Math.sin(this.pitch) * dist + 0.5;
    this.camera.position.set(cx, Math.max(cy, this.terrain.heightAt(cx, cz) + 1), cz);
    this.camera.lookAt(this.pos.x, this.pos.y + 0.8, this.pos.z);
  }

  rotate(dx, dy) {
    this.yaw -= dx * 0.005;
    this.pitch = Math.min(1.2, Math.max(0.05, this.pitch + dy * 0.004));
  }
}
