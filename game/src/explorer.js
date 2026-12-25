// Sculpted on-foot crimson-parka hydro-geologist: contoured jacket, expedition helmet, field backpack, and valve staff.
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

export function createExplorer(scene, textures = null) {
  const root = new THREE.Group();

  const parkaMat = new THREE.MeshStandardMaterial({
    color: textures?.parka ? '#ffffff' : '#d92b3a',
    map: textures?.parka || null,
    roughness: 0.58,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#c82233', roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#273645', roughness: 0.8 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#453020', roughness: 0.86 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: '#1e262e', roughness: 0.75 });
  const packMat = new THREE.MeshStandardMaterial({ color: '#ece5d2', roughness: 0.62 });
  const bedrollMat = new THREE.MeshStandardMaterial({ color: '#f4c01c', roughness: 0.58 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.24, metalness: 0.12 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#29f0f5',
    emissive: '#00a8b8',
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.45,
  });
  const staffMat = new THREE.MeshStandardMaterial({ color: '#e5b232', metalness: 0.7, roughness: 0.25 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#38f8ec', emissive: '#00e5ff', emissiveIntensity: 0.95 });

  // Grounded contact shadow disc beneath boots
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 12),
    new THREE.MeshBasicMaterial({ color: '#0d151a', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  // Sculpted tapered expedition parka (chest, cinched belt, flared parka hem, padded neck gaiter)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.78, 12), parkaMat);
  chest.scale.set(1.16, 1, 0.76);
  chest.position.y = 2.02;
  chest.castShadow = true;
  root.add(chest);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.52, 0.54, 12), parkaMat);
  skirt.scale.set(1.14, 1, 0.78);
  skirt.position.y = 1.44;
  skirt.castShadow = true;
  root.add(skirt);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.14, 12), gloveMat);
  belt.scale.set(1.14, 1, 0.8);
  belt.position.y = 1.66;
  root.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.12), staffMat);
  buckle.position.set(0, 1.66, 0.32);
  root.add(buckle);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 8, 14), gloveMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.46;
  root.add(collar);

  // Contoured field backpack with rolled yellow bedroll, sample canister, and radio whip antenna
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 1.96, -0.44);
  const packBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.86, 10), packMat);
  packBody.scale.set(1.18, 1, 0.72);
  packBody.castShadow = true;
  packGroup.add(packBody);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.82, 10), bedrollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.y = 0.5;
  bedroll.castShadow = true;
  packGroup.add(bedroll);

  const sampleCan = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.48, 8), staffMat);
  sampleCan.position.set(-0.38, -0.05, 0.02);
  packGroup.add(sampleCan);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.15, 6), gloveMat);
  antenna.position.set(0.26, 0.82, -0.1);
  packGroup.add(antenna);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), bedrollMat);
  antTip.position.set(0.26, 1.4, -0.1);
  packGroup.add(antTip);
  root.add(packGroup);

  // Sculpted expedition helmet with brim peak, side headlamp pod, and curved cyan goggles
  const headGroup = new THREE.Group();
  headGroup.position.y = 2.86;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), helmetMat);
  helmet.scale.set(1.0, 0.96, 1.05);
  helmet.castShadow = true;
  headGroup.add(helmet);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.07, 12, 1, false, -0.9, 1.8), gloveMat);
  brim.position.set(0, 0.11, 0.12);
  brim.rotation.x = 0.22;
  headGroup.add(brim);

  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.2, 12, 1, true, -0.78, 1.56), visorMat);
  visor.position.set(0, -0.02, 0.05);
  headGroup.add(visor);

  const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 8), bedrollMat);
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0.28, 0.14, 0.28);
  headGroup.add(headlamp);
  root.add(headGroup);

  // Articulated rounded left arm + glove
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.56, 2.3, 0);
  leftArm.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), sleeveMat));
  const lLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.88, 8), sleeveMat);
  lLimb.position.y = -0.44;
  lLimb.castShadow = true;
  leftArm.add(lLimb);
  const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), gloveMat);
  lGlove.position.y = -0.9;
  leftArm.add(lGlove);
  root.add(leftArm);

  // Articulated rounded right arm holding detailed brass geothermal valve-wrench staff
  const rightArm = new THREE.Group();
  rightArm.position.set(0.56, 2.3, 0);
  rightArm.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), sleeveMat));
  const rLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.88, 8), sleeveMat);
  rLimb.position.y = -0.44;
  rLimb.castShadow = true;
  rightArm.add(rLimb);
  const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), gloveMat);
  rGlove.position.y = -0.9;
  rightArm.add(rGlove);

  const staffGroup = new THREE.Group();
  staffGroup.position.set(0.08, -0.58, 0.45);
  staffGroup.rotation.x = Math.PI * 0.28;
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.45, 8), staffMat);
  staffGroup.add(staff);
  const gaugeRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 6, 12), staffMat);
  gaugeRing.position.y = 1.24;
  staffGroup.add(gaugeRing);
  const staffCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), tipMat);
  staffCore.position.y = 1.24;
  staffGroup.add(staffCore);
  rightArm.add(staffGroup);
  root.add(rightArm);

  // Articulated tapered expedition trousers + knee pads + sculpted hiking boots
  function makeLeg(sideX) {
    const leg = new THREE.Group();
    leg.position.set(sideX, 1.22, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 1.02, 8), pantsMat);
    thigh.position.y = -0.52;
    thigh.castShadow = true;
    leg.add(thigh);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), gloveMat);
    knee.position.set(0, -0.52, 0.08);
    leg.add(knee);
    const bootUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.28, 8), bootMat);
    bootUpper.position.set(0, -1.04, 0.02);
    leg.add(bootUpper);
    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.44), bootMat);
    bootToe.position.set(0, -1.12, 0.12);
    bootToe.castShadow = true;
    leg.add(bootToe);
    return leg;
  }

  const leftLeg = makeLeg(-0.24);
  const rightLeg = makeLeg(0.24);
  root.add(leftLeg);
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
