// Punto de entrada: menú, renderer, bucle con límite de FPS e input táctil.
import * as THREE from 'three';
import { PRESETS, measureRefreshRate, supportedFpsOptions } from './quality.js';
import { TerrainManager } from './terrain.js';
import { Player } from './player.js';
import { Vegetation } from './vegetation.js';
import { createSkyTexture } from './sky.js';
import { WeaponSystem } from './weapons.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
let renderer, scene, camera, terrain, vegetation, player, weapons, running = false;
let quality = PRESETS.ESTANDAR, fpsLimit = 30, lastFrame = 0, frameAcc = 0;
let statsTimer = 0, frameCount = 0;

// ---------- Menú: detección de dispositivo y FPS ----------
async function initMenu() {
  const hz = await measureRefreshRate();
  const options = supportedFpsOptions(hz);
  const select = $('fps');
  select.innerHTML = '';
  for (const f of options) {
    const o = document.createElement('option');
    o.value = f;
    o.textContent = f + ' FPS';
    select.appendChild(o);
  }
  select.value = options.includes(30) ? 30 : options[0];
  $('deviceInfo').textContent =
    `Pantalla detectada: ~${hz} Hz. Solo se ofrecen límites que el dispositivo puede mostrar.`;
}

// ---------- Renderer y escena ----------
function setup() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * quality.pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  scene = new THREE.Scene();
  scene.background = createSkyTexture();
  scene.fog = new THREE.Fog(0xc9d6dc, quality.viewDistance * 0.5, quality.viewDistance);

  camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.5, quality.viewDistance * 1.5);

  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(200, 300, 100);
  sun.castShadow = quality.shadows;
  scene.add(camera);   // necesario para que se vea el arma (hija de la cámara)
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3a2a, 0.6));

  terrain = new TerrainManager(scene, quality);
  vegetation = new Vegetation(scene, quality);
  player = new Player(camera, terrain);
  weapons = new WeaponSystem(camera, scene);
  bindInput();
}

// ---------- Input táctil y teclado ----------
function bindInput() {
  const joy = $('joystick'), knob = $('knob');
  let joyId = null, lookId = null, lastLook = null;
  const R = 65;

  joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); });
  joy.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    player.joy.x = dx / R;
    player.joy.y = dy / R;
  });
  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null;
    knob.style.transform = '';
    player.joy.x = 0; player.joy.y = 0;
  };
  joy.addEventListener('pointerup', endJoy);
  joy.addEventListener('pointercancel', endJoy);

  // Arrastrar en la mitad derecha de la pantalla para mirar
  canvas.addEventListener('pointerdown', (e) => {
    if (e.clientX < window.innerWidth / 2) return;
    lookId = e.pointerId; lastLook = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    player.rotate(e.clientX - lastLook.x, e.clientY - lastLook.y);
    lastLook = { x: e.clientX, y: e.clientY };
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);

  $('sprint').addEventListener('pointerdown', () => player.sprinting = true);
  $('sprint').addEventListener('pointerup', () => player.sprinting = false);
  $('sprint').addEventListener('pointercancel', () => player.sprinting = false);

  window.addEventListener('keydown', (e) => { player.keys.add(e.code); if (e.code === 'ShiftLeft') player.sprinting = true; });
  window.addEventListener('keyup', (e) => { player.keys.delete(e.code); if (e.code === 'ShiftLeft') player.sprinting = false; });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
}

// ---------- Bucle con límite de FPS ----------
function loop(now) {
  if (!running) return;
  requestAnimationFrame(loop);

  const minDelta = 1000 / fpsLimit;
  frameAcc += now - lastFrame;
  if (frameAcc < minDelta - 1) return;   // saltar frame si aún no toca
  frameAcc = frameAcc % minDelta;
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  player.update(dt);
  terrain.update(player.pos.x, player.pos.z);
  vegetation.update(player.pos.x, player.pos.z);
  weapons?.update();
  renderer.render(scene, camera);

  frameCount++;
  statsTimer += dt;
  if (statsTimer >= 0.5) {
    $('stats').textContent =
      `FPS: ${Math.round(frameCount / statsTimer)} · Chunks: ${terrain.loadedCount}`;
    frameCount = 0; statsTimer = 0;
  }
}

// ---------- Botones del menú ----------
$('play').addEventListener('click', () => {
  quality = PRESETS[$('quality').value];
  fpsLimit = parseInt($('fps').value, 10);
  $('menu') && ($('menu').classList.add('hidden'));
  $('hud').classList.remove('hidden');
  if (!renderer) setup();
  running = true;
  lastFrame = performance.now();
  requestAnimationFrame(loop);
});

$('menuBtn').addEventListener('click', () => {
  running = false;
  $('hud').classList.add('hidden');
  $('menu').classList.remove('hidden');
});

initMenu();
