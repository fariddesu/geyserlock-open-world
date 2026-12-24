// 6x6 amphibious geothermal survey rover: articulated wheels, seated driver, radiator overheat steam, and steam-ramp jumps.
import * as THREE from '../vendor/three.min.js';
import { WORLD_HALF } from './config.js';
import { getFloodIntensity, getTerrainHeight, getTerrainNormal, isFragileCrust } from './terrain.js';

export function createRover(scene, textures) {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const yellowMat = new THREE.MeshStandardMaterial({ color: '#ffd21f', roughness: 0.34, metalness: 0.18 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f8fa', roughness: 0.42, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#222831', roughness: 0.72, metalness: 0.25 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazard, roughness: 0.45 });
  const copperMat = new THREE.MeshStandardMaterial({ map: textures.copper, metalness: 0.6, roughness: 0.3 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: '#fff6c2',
    emissive: '#ffdf6b',
    emissiveIntensity: 0.9,
  });

  // Grounded soft contact shadow under the 6x6 chassis
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 7.2),
    new THREE.MeshBasicMaterial({ color: '#0d151c', transparent: true, opacity: 0.36, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.08;
  root.add(contactShadow);

  // Lower canary-yellow armored hull + bold side fenders
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.18, 6.0), yellowMat);
  chassis.position.set(0, 1.42, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyTilt.add(chassis);

  // Hood slope + radiator grille (vents white steam when hot!)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.78, 2.05), yellowMat);
  hood.position.set(0, 2.04, 1.9);
  hood.rotation.x = 0.14;
  hood.castShadow = true;
  bodyTilt.add(hood);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.56, 0.6), hazardMat);
  bumper.position.set(0, 1.12, 3.12);
  bumper.castShadow = true;
  bodyTilt.add(bumper);

  // Rear canary-yellow scientific bay with white stripe trim & copper pressure tanks
  const rearBay = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.92, 2.2), yellowMat);
  rearBay.position.set(0, 2.34, -1.72);
  rearBay.castShadow = true;
  bodyTilt.add(rearBay);

  const trimStripe = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.24, 2.24), whiteMat);
  trimStripe.position.set(0, 2.22, -1.72);
  bodyTilt.add(trimStripe);

  for (const sx of [-0.74, 0.74]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.65, 10), copperMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(sx, 2.98, -1.72);
    tank.castShadow = true;
    bodyTilt.add(tank);
  }

  // Open-top tubular roll-bar cab (no solid roof so crimson-parka driver pops from EVERY angle!)
  const rollBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.55, 8), darkMat);
  rollBarTop.rotation.z = Math.PI / 2;
  rollBarTop.position.set(0, 3.68, -0.45);
  bodyTilt.add(rollBarTop);

  const frontWindFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.55, 8), darkMat);
  frontWindFrame.rotation.z = Math.PI / 2;
  frontWindFrame.position.set(0, 3.45, 1.05);
  bodyTilt.add(frontWindFrame);

  for (const sx of [-1.22, 1.22]) {
    const rearPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.68, 6), darkMat);
    rearPost.position.set(sx, 2.86, -0.45);
    bodyTilt.add(rearPost);
    const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.38, 6), darkMat);
    frontPost.position.set(sx, 2.82, 1.05);
    frontPost.rotation.x = -0.18;
    bodyTilt.add(frontPost);
  }

  // Twin roll-bar floodlights
  for (const sx of [-0.78, 0.78]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.26), lightMat);
    lamp.position.set(sx, 3.84, -0.42);
    bodyTilt.add(lamp);
  }

  // Spinning roof radar dish on rear mast
  const radarDish = new THREE.Group();
  radarDish.position.set(0, 3.32, -2.35);
  const dishCone = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.44, 12, 1, true), copperMat);
  dishCone.rotation.x = Math.PI * 0.32;
  dishCone.position.y = 0.48;
  radarDish.add(dishCone);
  bodyTilt.add(radarDish);

  // Bold crimson-parka geologist clearly visible in the open cab (reads even at 320px!)
  const seatedDriver = new THREE.Group();
  const parkaMat = new THREE.MeshStandardMaterial({ color: '#e62638', roughness: 0.55 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.28 });
  const visorMat = new THREE.MeshStandardMaterial({ color: '#24e5f0', emissive: '#00b4c4', emissiveIntensity: 0.55 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.15, 0.78), parkaMat);
  torso.position.set(0, 2.68, 0.25);
  torso.castShadow = true;
  seatedDriver.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), helmetMat);
  head.position.set(0, 3.55, 0.28);
  head.castShadow = true;
  seatedDriver.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.26), visorMat);
  visor.position.set(0, 3.54, 0.66);
  seatedDriver.add(visor);
  bodyTilt.add(seatedDriver);

  // 6 chunky deep-tread off-road tires (3 axles)
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.74, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.78, 8);
  hubGeo.rotateZ(Math.PI / 2);
  const axleZ = [2.05, 0.0, -2.05];
  for (let a = 0; a < axleZ.length; a++) {
    for (const sx of [-1.72, 1.72]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx, 0.84, axleZ[a]);
      const tire = new THREE.Mesh(wheelGeo, darkMat);
      tire.castShadow = true;
      const hub = new THREE.Mesh(hubGeo, yellowMat);
      tire.add(hub);
      pivot.add(tire);
      bodyTilt.add(pivot);
      wheels.push({ pivot, tire, isFront: a === 0 });
    }
  }

  // Radiator overheat steam & dust/spray trail puffs (makes risk visually unmistakable!)
  const steamPuffs = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.steamPuff,
        color: '#ffffff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    bodyTilt.add(sp);
    steamPuffs.push({ sprite: sp, phase: i / 12 });
  }

  scene.add(root);

  const state = {
    x: -102,
    y: getTerrainHeight(-102, 102),
    z: 102,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    yaw: 0.72,
    steer: 0,
    grounded: true,
    heat: 0,
    inFlood: false,
    onFragile: false,
    boostCooldown: 0,
    occupied: true,
  };

  function place(x, z, yaw, heat = 0, airborneOffset = 0) {
    state.x = x;
    state.z = z;
    state.yaw = yaw;
    state.y = getTerrainHeight(x, z) + airborneOffset;
    state.vx = 0;
    state.vy = 0;
    state.vz = 0;
    state.speed = 0;
    state.heat = heat;
    state.grounded = airborneOffset <= 0.05;
    syncMesh(0, 0);
  }

  function syncMesh(dt, elapsed) {
    root.position.set(state.x, state.y, state.z);
    root.rotation.y = state.yaw;
    seatedDriver.visible = state.occupied;
    radarDish.rotation.y += (dt || 0.016) * 2.4;

    // Align chassis pitch/roll smoothly with terrain slope (or nose-up during steam-ramp jump!)
    if (state.grounded) {
      const n = getTerrainNormal(state.x, state.z);
      const fwdX = Math.sin(state.yaw);
      const fwdZ = Math.cos(state.yaw);
      const rightX = Math.cos(state.yaw);
      const rightZ = -Math.sin(state.yaw);
      const pitch = Math.asin(Math.max(-0.5, Math.min(0.5, -(n.x * fwdX + n.z * fwdZ))));
      const roll = Math.asin(Math.max(-0.5, Math.min(0.5, n.x * rightX + n.z * rightZ)));
      bodyTilt.rotation.x += (pitch - bodyTilt.rotation.x) * Math.min(1, (dt || 0.1) * 10);
      bodyTilt.rotation.z += (roll - bodyTilt.rotation.z) * Math.min(1, (dt || 0.1) * 10);
    } else {
      bodyTilt.rotation.x = -0.22;
      bodyTilt.rotation.z *= 0.94;
    }

    for (const w of wheels) {
      if (w.isFront) w.pivot.rotation.y = state.steer * 0.45;
      w.tire.rotation.x += state.speed * (dt || 0.016) * 1.15;
    }

    // Visual radiator steam when heat > 0.25 or on hot crust / flooded washout
    const steamStrength = Math.max(0, (state.heat - 0.18) / 0.82);
    for (const p of steamPuffs) {
      if (steamStrength <= 0.02) {
        p.sprite.material.opacity = 0;
        continue;
      }
      const life = (p.phase + elapsed * 1.45) % 1;
      p.sprite.position.set(
        -1.35 - life * 1.6 + Math.sin(p.phase * 14) * 0.45,
        2.15 + life * (2.6 + steamStrength * 2.2),
        2.55 - life * (1.8 + Math.abs(state.speed) * 0.12),
      );
      const s = 0.85 + life * (2.1 + steamStrength * 1.8);
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = steamStrength * 0.78 * Math.sin(life * Math.PI);
    }
  }

  function update(dt, elapsed, input, geysers, audio) {
    state.boostCooldown = Math.max(0, state.boostCooldown - dt);

    const throttle = state.occupied ? (input.forward ? 1 : 0) - (input.backward ? 1 : 0) : 0;
    const steerIn = state.occupied ? (input.left ? 1 : 0) - (input.right ? 1 : 0) : 0;
    state.steer += (steerIn - state.steer) * Math.min(1, dt * 8);

    const flood = getFloodIntensity(state.x, state.z, geysers.capped);
    const fragile = isFragileCrust(state.x, state.z);
    state.inFlood = flood > 0.08;
    state.onFragile = fragile;

    // Heat & drag consequences of driving on fragile sinter crust or scalding flooded valley road
    if (fragile || state.inFlood) {
      state.heat = Math.min(1, state.heat + dt * (state.inFlood ? 0.42 : 0.28));
    } else {
      state.heat = Math.max(0, state.heat - dt * 0.24);
    }

    const maxSpeed = state.inFlood ? 13 : fragile ? 19 : 29;
    const accel = state.inFlood ? 22 : 34;

    if (state.grounded) {
      if (throttle !== 0) {
        state.speed += throttle * accel * dt;
      } else {
        state.speed *= Math.exp(-3.6 * dt);
      }
      if (state.occupied && input.brake) {
        state.speed *= Math.exp(-7.5 * dt);
      }
      state.speed = Math.max(-12, Math.min(maxSpeed, state.speed));
      const turnRate = (1.95 - Math.min(0.65, Math.abs(state.speed) * 0.02)) * (state.speed >= -0.2 ? 1 : -1);
      if (Math.abs(state.speed) > 0.35 || Math.abs(throttle) > 0) {
        state.yaw += state.steer * turnRate * dt;
      }
      state.vx = Math.sin(state.yaw) * state.speed;
      state.vz = Math.cos(state.yaw) * state.speed;
    }

    // Check energized basalt Steam-Ramp shortcut launch!
    if (state.grounded && state.boostCooldown <= 0 && Math.abs(state.speed) > 6) {
      for (const ramp of geysers.ramps) {
        if (!ramp.energized) continue;
        const d = Math.hypot(state.x - ramp.x, state.z - ramp.z);
        if (d < ramp.radius) {
          state.grounded = false;
          state.vy = ramp.boostY;
          state.speed = Math.max(state.speed, ramp.boostFwd);
          state.vx = Math.sin(state.yaw) * state.speed;
          state.vz = Math.cos(state.yaw) * state.speed;
          state.heat = Math.min(1, state.heat + 0.35);
          state.boostCooldown = 1.4;
          audio.playBoost();
          break;
        }
      }
    }

    // Integrate motion & gravity
    state.x += state.vx * dt;
    state.z += state.vz * dt;
    const lim = WORLD_HALF - 46;
    const r = Math.hypot(state.x, state.z);
    if (r > lim) {
      state.x = (state.x / r) * lim;
      state.z = (state.z / r) * lim;
      state.speed *= 0.4;
    }

    const groundY = getTerrainHeight(state.x, state.z);
    if (!state.grounded) {
      state.vy -= 26 * dt;
      state.y += state.vy * dt;
      if (state.y <= groundY) {
        state.y = groundY;
        state.vy = 0;
        state.grounded = true;
      }
    } else {
      state.y = groundY;
    }

    syncMesh(dt, elapsed);
  }

  return { root, bodyTilt, state, place, syncMesh, update };
}
