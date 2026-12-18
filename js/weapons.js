// Armas de utilería estilizadas y mecánicas exclusivamente virtuales.
import * as THREE from 'three';

const CATALOG = {
  'AK-47': { magazine: 30, reserve: 120, rate: 0.12, color: 0x353a35, long: true },
  'USP': { magazine: 12, reserve: 72, rate: 0.24, color: 0x333943, long: false },
  'G18': { magazine: 17, reserve: 102, rate: 0.10, color: 0x34383b, long: false },
  'Woodpecker': { magazine: 8, reserve: 64, rate: 0.48, color: 0x594532, long: true }
};

export class WeaponSystem {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.current = 'AK-47';
    this.state = {};
    for (const [name, cfg] of Object.entries(CATALOG)) {
      this.state[name] = { ammo: cfg.magazine, reserve: cfg.reserve, lastShot: 0 };
    }
    this.group = new THREE.Group();
    this.camera.add(this.group);
    this.buildProp(this.current);
    this.flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffc45a })
    );
    this.flash.position.set(0.30, -0.19, -1.38);
    this.flash.visible = false;
    this.group.add(this.flash);
    this.flashUntil = 0;
    this.bindUI();
    this.refreshUI();
  }

  buildProp(name) {
    this.group.clear();
    const cfg = CATALOG[name];
    const dark = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.82, metalness: 0.12 });
    const grip = new THREE.MeshStandardMaterial({ color: 0x49372a, roughness: 1 });
    const addBox = (size, pos, material=dark) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...pos);
      this.group.add(mesh);
    };
    // Silueta de utilería abstracta, sin piezas mecánicas ni detalles operativos.
    addBox(cfg.long ? [0.13,0.15,0.72] : [0.13,0.16,0.40], [0.24,-0.20,-1.03]);
    addBox([0.075,0.075,cfg.long ? 0.62 : 0.31], [0.24,-0.17,-1.48]);
    addBox([0.12,0.22,0.15], [0.24,-0.36,-1.02], grip);
    if (cfg.long) addBox([0.13,0.14,0.38], [0.24,-0.20,-0.55], grip);
    this.flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffc45a })
    );
    this.flash.position.set(0.24,-0.17,cfg.long ? -1.83 : -1.67);
    this.flash.visible = false;
    this.group.add(this.flash);
  }

  bindUI() {
    document.querySelectorAll('.weapon-btn').forEach(btn => {
      btn.addEventListener('click', () => this.select(btn.dataset.weapon));
    });
    document.getElementById('fire').addEventListener('pointerdown', e => {
      e.preventDefault(); this.shoot();
    });
    document.getElementById('reload').addEventListener('click', () => this.reload());
  }

  select(name) {
    if (!CATALOG[name]) return;
    this.current = name;
    this.buildProp(name);
    document.querySelectorAll('.weapon-btn').forEach(btn =>
      btn.classList.toggle('selected', btn.dataset.weapon === name)
    );
    this.refreshUI();
  }

  shoot() {
    const cfg = CATALOG[this.current], st = this.state[this.current];
    const now = performance.now() / 1000;
    if (now - st.lastShot < cfg.rate || st.ammo <= 0) return;
    st.lastShot = now;
    st.ammo--;
    this.flash.visible = true;
    this.flashUntil = now + 0.055;
    this.group.position.z = 0.035;
    this.refreshUI();
  }

  reload() {
    const st = this.state[this.current], cfg = CATALOG[this.current];
    const amount = Math.min(cfg.magazine - st.ammo, st.reserve);
    if (amount <= 0) return;
    st.ammo += amount;
    st.reserve -= amount;
    this.refreshUI();
  }

  update() {
    const now = performance.now() / 1000;
    if (this.flash && now > this.flashUntil) this.flash.visible = false;
    this.group.position.z *= 0.72;
  }

  refreshUI() {
    const st = this.state[this.current];
    document.getElementById('weaponName').textContent = `ARMA: ${this.current}`;
    document.getElementById('weaponAmmo').textContent = `${st.ammo} / ${st.reserve}`;
  }
}
