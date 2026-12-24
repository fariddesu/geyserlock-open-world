// On-foot crimson-parka hydro-geologist: walks boardwalks safely over fragile crust and caps brass geyser valves.
import * as THREE from '../vendor/three.min.js';
import { RELAYS, WORLD_HALF } from './config.js';
import { distToSegment, getTerrainHeight } from './terrain.js';

export function getWalkableElevation(x, z) {
  let y = getTerrainHeight(x, z);
  for (const rel of RELAYS) {
    const d = distToSegment(x, z, rel.boardwalkStart[0], rel.boardwalkStart[1], rel.ventX, rel.ventZ);
    if (d < 2.2) {
      const deckY = Math.max(y, 0.72) + 0.96;
      if (deckY > y) y = deckY;
    }
  }
  return y;
}

export function createExplorer(scene) {
  const root = new THREE.Group();

  const parkaMat = new THREE.MeshStandardMaterial({ color: '#d92b3a', roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#263442', roughness: 0.82 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#453121', roughness: 0.88 });
  const packMat = new THREE.MeshStandardMaterial({ color: '#f4eedd', roughness: 0.65 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
  const visorMat = new THREE.MeshStandardMaterial({ color: '#29f0f5', emissive: '#00a8b8', emissiveIntensity: 0.5 });
  const staffMat = new THREE.MeshStandardMaterial({ color: '#e5b232', metalness: 0.65, roughness: 0.25 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#38f8ec', emissive: '#00e5ff', emissiveIntensity: 0.9 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.62), parkaMat);
  torso.position.y = 1.85;
  torso.castShadow = true;
  root.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.95, 0.44), packMat);
  pack.position.set(0, 1.92, -0.45);
  pack.castShadow = true;
  root.add(pack);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), helmetMat);
  head.position.y = 2.86;
  head.castShadow = true;
  root.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.26), visorMat);
  visor.position.set(0, 2.85, 0.34);
  root.add(visor);

  // Articulated arms & valve-wrench staff
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.34), parkaMat);
  leftArm.position.set(-0.66, 1.85, 0);
  leftArm.castShadow = true;
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.66, 2.25, 0);
  const rLimb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.34), parkaMat);
  rLimb.position.y = -0.42;
  rLimb.castShadow = true;
  rightArm.add(rLimb);

  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), staffMat);
  staff.position.set(0.08, -0.55, 0.55);
  staff.rotation.x = Math.PI * 0.28;
  rightArm.add(staff);
  const staffTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), tipMat);
  staffTip.position.set(0.08, 0.22, 1.48);
  rightArm.add(staffTip);
  root.add(rightArm);

  // Articulated legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.26, 1.2, 0);
  const lThigh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.1, 0.38), pantsMat);
  lThigh.position.y = -0.55;
  lThigh.castShadow = true;
  leftLeg.add(lThigh);
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.52), bootMat);
  lBoot.position.set(0, -1.08, 0.08);
  leftLeg.add(lBoot);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.26, 1.2, 0);
  const rThigh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.1, 0.38), pantsMat);
  rThigh.position.y = -0.55;
  rThigh.castShadow = true;
  rightLeg.add(rThigh);
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.52), bootMat);
  rBoot.position.set(0, -1.08, 0.08);
  rightLeg.add(rBoot);
  root.add(rightLeg);

  root.visible = false;
  scene.add(root);

  const state = {
    active: false,
    x: -108,
    y: getWalkableElevation(-108, 105),
    z: 105,
    vy: 0,
    yaw: 0.72,
    grounded: true,
    walkCycle: 0,
    stepTimer: 0,
  };

  function place(x, z, yaw, active) {
    state.x = x;
    state.z = z;
    state.y = getWalkableElevation(x, z);
    state.vy = 0;
    state.yaw = yaw;
    state.grounded = true;
    state.active = active;
    root.visible = active;
    root.position.set(state.x, state.y, state.z);
    root.rotation.y = state.yaw;
  }

  function update(dt, input, cameraYaw, audio) {
    root.visible = state.active;
    if (!state.active) return;

    const fwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const mag = Math.hypot(fwd, strafe);
    const speed = input.sprint ? 14.5 : 10.2;

    if (mag > 0.05) {
      const moveAngle = Math.atan2(strafe, fwd) + cameraYaw;
      const dx = -Math.sin(moveAngle) * speed * dt;
      const dz = -Math.cos(moveAngle) * speed * dt;
      state.x += dx;
      state.z += dz;
      state.yaw = Math.atan2(dx, dz);
      state.walkCycle += dt * 10.5;
      state.stepTimer -= dt;
      if (state.grounded && state.stepTimer <= 0) {
        audio.playStep();
        state.stepTimer = 0.34;
      }
    } else {
      state.walkCycle = 0;
    }

    const lim = WORLD_HALF - 46;
    const r = Math.hypot(state.x, state.z);
    if (r > lim) {
      state.x = (state.x / r) * lim;
      state.z = (state.z / r) * lim;
    }

    if (state.grounded && input.brake) {
      state.vy = 9.5;
      state.grounded = false;
    }

    const groundY = getWalkableElevation(state.x, state.z);
    if (!state.grounded) {
      state.vy -= 24 * dt;
      state.y += state.vy * dt;
      if (state.y <= groundY) {
        state.y = groundY;
        state.vy = 0;
        state.grounded = true;
      }
    } else {
      state.y = groundY;
    }

    const swing = Math.sin(state.walkCycle) * 0.65;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -swing * 0.7;
    rightArm.rotation.x = swing * 0.45 - 0.15;

    root.position.set(state.x, state.y, state.z);
    root.rotation.y = state.yaw;
  }

  return { root, state, place, update };
}
