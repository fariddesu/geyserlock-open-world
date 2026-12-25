// GEYSERLOCK main entry: WebGL scene, daylight shadows, keyboard+mouse controls, and open-world loop.
import * as THREE from '../vendor/three.min.js';
import { LANDMARKS, RELAYS } from './config.js';
import { createTextures } from './textures.js';
import { buildTerrain, getTerrainHeight } from './terrain.js';
import { createGeyserNetwork } from './geysers.js';
import { buildLandmarks } from './landmarks.js';
import { createWildlife } from './wildlife.js';
import { createRover } from './rover.js';
import { createExplorer } from './explorer.js';
import { createMinimap } from './minimap.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { applyShotPreset, parseShotParam } from './shots.js';

const canvas = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#6db8eb');
scene.fog = new THREE.FogExp2('#bce0f6', 0.00175);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.5, 900);

// Rich 3-point alpine daylight rig: warm golden sun (4K shadows) + luminous sky bounce + alpine-blue shadow fill
const hemiLight = new THREE.HemisphereLight('#c4e6ff', '#8f755a', 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff6de', 2.3);
sunLight.position.set(-145, 138, 105);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 4096;
sunLight.shadow.mapSize.height = 4096;
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 540;
const shadowExtent = 210;
sunLight.shadow.camera.left = -shadowExtent;
sunLight.shadow.camera.right = shadowExtent;
sunLight.shadow.camera.top = shadowExtent;
sunLight.shadow.camera.bottom = -shadowExtent;
sunLight.shadow.bias = -0.00035;
scene.add(sunLight);

const coolFillLight = new THREE.DirectionalLight('#9ad0ff', 0.62);
coolFillLight.position.set(140, 88, -115);
scene.add(coolFillLight);

// Build modular 3D world
const textures = createTextures();
const terrainData = buildTerrain(scene, textures);
const geysers = createGeyserNetwork(scene, textures, terrainData);
const landmarks = buildLandmarks(scene, textures);
const wildlife = createWildlife(scene, textures);
const rover = createRover(scene, textures);
const explorer = createExplorer(scene, textures);
const minimap = createMinimap(document.getElementById('minimap'));
const hud = createHud();
const audio = createAudio();

const discoveredSet = new Set([0]);
const input = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  brake: false,
  sprint: false,
};

let camOrbitYaw = 0;
let camOrbitPitch = 0.24;
let camDistance = 17.5;
let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let elapsed = 0;

function resetWorld() {
  geysers.setCappedIds([]);
  discoveredSet.clear();
  discoveredSet.add(0);
  rover.state.occupied = true;
  rover.place(-102, 102, 2.34, 0, 0);
  explorer.place(-106, 104, 2.34, false);
  camOrbitYaw = 0;
  camOrbitPitch = 0.24;
  camDistance = 17.5;
}

function findNearestUncappedVent(x, z, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const rel of RELAYS) {
    if (geysers.capped.has(rel.id)) continue;
    const d = Math.hypot(x - rel.ventX, z - rel.ventZ);
    if (d < bestD) {
      bestD = d;
      best = rel;
    }
  }
  return best;
}

function handleInteract() {
  audio.ensureStarted();
  if (rover.state.occupied) {
    // Dismount onto foot beside the rover
    rover.state.occupied = false;
    rover.state.speed *= 0.2;
    const sideX = rover.state.x - Math.cos(rover.state.yaw) * 3.8;
    const sideZ = rover.state.z + Math.sin(rover.state.yaw) * 3.8;
    explorer.place(sideX, sideZ, rover.state.yaw, true);
    return;
  }

  // On foot: first check if near an uncapped geyser brass valve
  const nearVent = findNearestUncappedVent(explorer.state.x, explorer.state.z, 7.5);
  if (nearVent) {
    if (geysers.capVent(nearVent.id)) {
      audio.playValveCap();
      const lm = LANDMARKS.find((l) => l.relayId === nearVent.id);
      if (lm) discoveredSet.add(lm.id);
    }
    return;
  }

  // Otherwise board the 6x6 rover if within range
  const dRover = Math.hypot(explorer.state.x - rover.state.x, explorer.state.z - rover.state.z);
  if (dRover < 9.5) {
    explorer.state.active = false;
    explorer.root.visible = false;
    rover.state.occupied = true;
  }
}

window.addEventListener('keydown', (e) => {
  const code = e.code;
  audio.ensureStarted();
  if (code === 'KeyW' || code === 'ArrowUp') input.forward = true;
  if (code === 'KeyS' || code === 'ArrowDown') input.backward = true;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = true;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = true;
  if (code === 'Space') input.brake = true;
  if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprint = true;
  if (code === 'KeyE' && !e.repeat) handleInteract();
  if (code === 'KeyM' && !e.repeat) audio.toggleMute();
  if (code === 'KeyR' && !e.repeat) resetWorld();
});

window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'KeyW' || code === 'ArrowUp') input.forward = false;
  if (code === 'KeyS' || code === 'ArrowDown') input.backward = false;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = false;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = false;
  if (code === 'Space') input.brake = false;
  if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprint = false;
});

canvas.addEventListener('mousedown', (e) => {
  audio.ensureStarted();
  dragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mouseup', () => {
  dragging = false;
});

window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  camOrbitYaw -= dx * 0.0065;
  camOrbitPitch = Math.max(0.08, Math.min(0.75, camOrbitPitch + dy * 0.005));
});

canvas.addEventListener(
  'wheel',
  (e) => {
    camDistance = Math.max(10, Math.min(34, camDistance + e.deltaY * 0.015));
  },
  { passive: true },
);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function updateDiscoveries(px, pz) {
  for (const lm of LANDMARKS) {
    if (discoveredSet.has(lm.id)) continue;
    if (Math.hypot(px - lm.x, pz - lm.z) < lm.radius) {
      discoveredSet.add(lm.id);
      audio.playDiscover();
    }
  }
}

function updateCamera(dt) {
  const target = explorer.state.active ? explorer.state : rover.state;
  const followYaw = explorer.state.active ? camOrbitYaw : target.yaw + camOrbitYaw;
  const dist = explorer.state.active ? camDistance * 0.68 : camDistance;

  const desiredX = target.x - Math.sin(followYaw) * dist * Math.cos(camOrbitPitch);
  const desiredZ = target.z - Math.cos(followYaw) * dist * Math.cos(camOrbitPitch);
  const terrainAtCam = getTerrainHeight(desiredX, desiredZ);
  const desiredY = Math.max(target.y + dist * Math.sin(camOrbitPitch) + 3.2, terrainAtCam + 2.8);

  const smooth = Math.min(1, dt * 6.5);
  camera.position.x += (desiredX - camera.position.x) * smooth;
  camera.position.y += (desiredY - camera.position.y) * smooth;
  camera.position.z += (desiredZ - camera.position.z) * smooth;

  // Frame the distant horizon & towering landmarks ahead of the player
  const lookAhead = explorer.state.active ? 8 : 16;
  const lookX = target.x + Math.sin(followYaw) * lookAhead;
  const lookZ = target.z + Math.cos(followYaw) * lookAhead;
  camera.lookAt(lookX, target.y + 3.4, lookZ);
}

function updateLiveHud() {
  const px = explorer.state.active ? explorer.state.x : rover.state.x;
  const pz = explorer.state.active ? explorer.state.z : rover.state.z;
  const nextRel = geysers.getNextUncappedRelay();
  const finished = !nextRel;

  let actionCue = '';
  let taskText = finished ? 'GRID ONLINE' : `CAP VENT #${nextRel.id + 1}`;
  let taskMode = finished ? 'done' : explorer.state.active ? 'foot' : 'rover';

  if (!finished) {
    if (explorer.state.active) {
      const nearVent = findNearestUncappedVent(px, pz, 7.5);
      const dRover = Math.hypot(px - rover.state.x, pz - rover.state.z);
      if (nearVent) {
        actionCue = `PRESS E — CAP VENT #${nearVent.id + 1} ON FOOT`;
        taskText = `CAP VENT #${nearVent.id + 1} [E]`;
      } else if (dRover < 9.5) {
        actionCue = 'PRESS E — BOARD 6x6 ROVER';
      }
    } else {
      const nearVent = findNearestUncappedVent(px, pz, 28);
      if (nearVent) {
        actionCue = 'PRESS E — DISMOUNT FOR BOARDWALK';
        taskText = `FOOT: VENT #${nearVent.id + 1}`;
      } else if (rover.state.inFlood) {
        actionCue = 'FLOODED ROAD — HEAT RISING';
      } else if (rover.state.onFragile) {
        actionCue = 'FRAGILE CRUST — SEEK RAMP OR FOOT';
      }
    }
  }

  hud.update({
    cappedCount: geysers.capped.size,
    psi: geysers.getBasinPsi(rover.state.heat),
    sitesCount: discoveredSet.size,
    taskText,
    taskMode,
    actionCue,
    finished,
  });
}

// Expose structured state handle for automated playtest verification
window.__GEYSERLOCK__ = {
  rover,
  explorer,
  geysers,
  discoveredSet,
  handleInteract,
  resetWorld,
  getState: () => ({
    cappedCount: geysers.capped.size,
    psi: geysers.getBasinPsi(rover.state.heat),
    sitesCount: discoveredSet.size,
    roverPos: [rover.state.x, rover.state.y, rover.state.z],
    roverOccupied: rover.state.occupied,
    roverHeat: rover.state.heat,
    roverInFlood: rover.state.inFlood,
    roverGrounded: rover.state.grounded,
    explorerActive: explorer.state.active,
    explorerPos: [explorer.state.x, explorer.state.y, explorer.state.z],
  }),
};

// Check deterministic ?shot=<name> mode
const shotPreset = parseShotParam();
if (shotPreset) {
  applyShotPreset(shotPreset, {
    camera,
    geysers,
    landmarks,
    wildlife,
    rover,
    explorer,
    discoveredSet,
    hud,
    minimap,
  });
  renderer.render(scene, camera);
  window.__SHOT_READY__ = shotPreset.name;
} else {
  resetWorld();
  camera.position.set(-116, getTerrainHeight(-116, 116) + 9, 116);
  let lastTs = performance.now();

  function frame(ts) {
    const dt = Math.max(0.001, Math.min(0.05, (ts - lastTs) / 1000));
    lastTs = ts;
    elapsed += dt;

    rover.update(dt, elapsed, input, geysers, audio);
    explorer.update(dt, input, camOrbitYaw, audio);
    geysers.update(dt, elapsed);
    landmarks.update(dt, geysers.capped);
    wildlife.update(elapsed, geysers.capped.size >= RELAYS.length);

    const px = explorer.state.active ? explorer.state.x : rover.state.x;
    const pz = explorer.state.active ? explorer.state.z : rover.state.z;
    updateDiscoveries(px, pz);
    updateCamera(dt);
    updateLiveHud();
    minimap.render(rover.state, explorer.state, geysers, discoveredSet);
    audio.updateEngine(rover.state.speed, rover.state.occupied);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
