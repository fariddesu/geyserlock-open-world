// Deterministic ?shot=cover|start|mid|end presets for 1280x800 contact-sheet storytelling.
import { getTerrainHeight } from './terrain.js';
import { getWalkableElevation } from './explorer.js';

export const SHOT_PRESETS = {
  cover: {
    name: 'cover',
    elapsed: 12.4,
    capped: [0, 1],
    discovered: [0, 1, 2, 7, 8],
    rover: { x: -15.2, z: 33.2, yaw: 2.38, heat: 0.94, air: 2.5, occupied: true },
    explorer: { x: -18, z: 38, yaw: 2.38, active: false },
    camPos: [-32.0, 11.4, 41.5],
    camLook: [12, 8.2, -14],
    taskText: 'VENT #3',
    taskMode: 'rover',
    actionCue: '',
    psiOverride: 84,
  },
  start: {
    name: 'start',
    elapsed: 3.6,
    capped: [],
    discovered: [0],
    rover: { x: -97, z: 97, yaw: 2.34, heat: 0.0, air: 0, occupied: false },
    explorer: { x: -104.5, z: 101.5, yaw: 2.24, active: true },
    camPos: [-135, 20.5, 118],
    camLook: [-48, 10.5, 34],
    taskText: 'BOARD [E]',
    taskMode: 'foot',
    actionCue: '',
    psiOverride: 32,
  },
  mid: {
    name: 'mid',
    elapsed: 27.8,
    capped: [0, 1, 2],
    discovered: [0, 1, 2, 3, 4, 7, 8, 10],
    rover: { x: -82.5, z: -12.5, yaw: 1.72, heat: 0.42, air: 0, occupied: false },
    explorer: { x: -69.0, z: -23.1, yaw: 1.85, active: true },
    camPos: [-92.5, 11.8, -2.5],
    camLook: [-48, 5.2, -31],
    taskText: 'CAP #4 [E]',
    taskMode: 'foot',
    actionCue: 'PRESS E — CAP VENT #4 ON FOOT',
    psiOverride: 91,
  },
  end: {
    name: 'end',
    elapsed: 48.2,
    capped: [0, 1, 2, 3, 4, 5],
    discovered: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    rover: { x: 11.0, z: -112.0, yaw: -0.45, heat: 0.0, air: 0, occupied: false },
    explorer: { x: 5.5, z: -110.5, yaw: 0.12, active: true },
    camPos: [22.0, 42.0, -166],
    camLook: [-4, 18.0, -58],
    taskText: 'GRID ONLINE',
    taskMode: 'done',
    actionCue: '',
    psiOverride: 100,
  },
};

export function parseShotParam() {
  const params = new URLSearchParams(window.location.search);
  const key = (params.get('shot') || '').trim().toLowerCase();
  return SHOT_PRESETS[key] || null;
}

export function applyShotPreset(preset, world) {
  const { camera, geysers, landmarks, wildlife, rover, explorer, discoveredSet, hud, minimap } = world;

  geysers.setCappedIds(preset.capped);
  discoveredSet.clear();
  for (const id of preset.discovered) discoveredSet.add(id);

  rover.state.occupied = preset.rover.occupied;
  rover.place(preset.rover.x, preset.rover.z, preset.rover.yaw, preset.rover.heat, preset.rover.air);
  if (preset.rover.air > 0.1) {
    rover.state.speed = 24;
    rover.bodyTilt.rotation.x = -0.25;
  }

  explorer.place(preset.explorer.x, preset.explorer.z, preset.explorer.yaw, preset.explorer.active);
  if (preset.name === 'mid') {
    explorer.state.y = getWalkableElevation(preset.explorer.x, preset.explorer.z);
    explorer.root.position.y = explorer.state.y;
  }

  geysers.update(0.016, preset.elapsed);
  landmarks.update(0.016, geysers.capped);
  wildlife.update(preset.elapsed, geysers.capped.size >= 6);
  rover.syncMesh(0.016, preset.elapsed);

  const groundCamY = getTerrainHeight(preset.camPos[0], preset.camPos[2]);
  camera.position.set(preset.camPos[0], Math.max(preset.camPos[1], groundCamY + 3.2), preset.camPos[2]);
  camera.lookAt(preset.camLook[0], preset.camLook[1], preset.camLook[2]);

  const finished = geysers.capped.size >= 6;
  hud.update({
    cappedCount: geysers.capped.size,
    psi: preset.psiOverride,
    sitesCount: discoveredSet.size,
    taskText: preset.taskText,
    taskMode: preset.taskMode,
    actionCue: preset.actionCue,
    finished,
  });
  minimap.render(rover.state, explorer.state, geysers, discoveredSet);
}
