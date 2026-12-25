// Sculpted 6x6 amphibious geothermal survey rover: beveled body panels, decals, treaded 5-spoke wheels, open frame cabin, and shaped driver.
import * as THREE from '../vendor/three.min.js';
import { WORLD_HALF } from './config.js';
import { getFloodIntensity, getTerrainHeight, getTerrainNormal, isFragileCrust } from './terrain.js';

function buildDetailedWheel(tireMat, rimMat, accentMat, brassMat) {
  const wheel = new THREE.Group();

  // Main rubber carcass
  const tireGeo = new THREE.CylinderGeometry(0.84, 0.84, 0.72, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheel.add(tire);

  // Sidewall bead rings for realistic tire contour
  for (const side of [-0.33, 0.33]) {
    const bead = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 6, 16), tireMat);
    bead.rotation.y = Math.PI / 2;
    bead.position.x = side;
    wheel.add(bead);
  }

  // 10 raised off-road tread lugs around tire perimeter
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.24), tireMat);
    lug.position.set(0, Math.cos(a) * 0.84, Math.sin(a) * 0.84);
    lug.rotation.x = -a;
    wheel.add(lug);
  }

  // Recessed silver-alloy outer rim ring + gunmetal dish + 5 bright canary-yellow spokes + brass hub
  const alloyLipMat = new THREE.MeshStandardMaterial({ color: '#d8e1ea', metalness: 0.7, roughness: 0.25 });
  for (const side of [-0.36, 0.36]) {
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.055, 6, 16), alloyLipMat);
    rimRing.rotation.y = Math.PI / 2;
    rimRing.position.x = side;
    wheel.add(rimRing);
  }
  const rimGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.75, 14);
  rimGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(rimGeo, rimMat));

  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.13, 0.44), accentMat);
    spoke.position.set(0, Math.cos(a) * 0.23, Math.sin(a) * 0.23);
    spoke.rotation.x = -a;
    wheel.add(spoke);
  }

  const hubGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.82, 8);
  hubGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(hubGeo, brassMat));

  return wheel;
}

export function createRover(scene, textures) {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  const panelMat = new THREE.MeshStandardMaterial({
    map: textures.roverBody,
    roughness: 0.34,
    metalness: 0.22,
  });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#f7c118', roughness: 0.34, metalness: 0.2 });
  const trimWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f7fa', roughness: 0.38, metalness: 0.14 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#38424f', roughness: 0.52, metalness: 0.48 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#343b44', roughness: 0.84, metalness: 0.08 });
  const hazardMat = new THREE.MeshStandardMaterial({ map: textures.hazard, roughness: 0.44 });
  const copperMat = new THREE.MeshStandardMaterial({ map: textures.copper, metalness: 0.62, roughness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e5b232', metalness: 0.72, roughness: 0.26 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9ee8f5',
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.52,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fff9d6',
    emissive: '#ffe47a',
    emissiveIntensity: 1.0,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ff3838',
    emissive: '#e01e26',
    emissiveIntensity: 0.85,
  });

  // Grounded soft contact shadow under the 6x6 chassis
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 7.6),
    new THREE.MeshBasicMaterial({ color: '#0c141c', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.08;
  root.add(contactShadow);

  // Dark steel undercarriage skid frame & twin axle beams
  const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.48, 5.7), darkMetalMat);
  skidPlate.position.set(0, 1.02, 0.0);
  skidPlate.castShadow = true;
  bodyTilt.add(skidPlate);

  // Sculpted main armored hull with painted GEYSERLOCK // 06 expedition livery
  const mainHull = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.96, 5.5), panelMat);
  mainHull.position.set(0, 1.56, -0.05);
  mainHull.castShadow = true;
  mainHull.receiveShadow = true;
  bodyTilt.add(mainHull);

  // Beveled upper side fenders & wheel-arch flares along both sides
  for (const sx of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 5.65), darkMetalMat);
    skirt.position.set(sx * 1.66, 1.24, 0.0);
    skirt.castShadow = true;
    bodyTilt.add(skirt);

    const stepBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 8), trimWhiteMat);
    stepBar.rotation.x = Math.PI / 2;
    stepBar.position.set(sx * 1.82, 0.96, 0.25);
    bodyTilt.add(stepBar);

    for (const az of [2.1, 0.0, -2.1]) {
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.62, 12, 1, false, 0, Math.PI), darkMetalMat);
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * 1.64, 1.1, az);
      bodyTilt.add(arch);

      // Visible coil-spring suspension strut above each wheel
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.68, 8), yellowMat);
      strut.position.set(sx * 1.38, 1.16, az);
      strut.rotation.z = sx * 0.22;
      bodyTilt.add(strut);
    }
  }

  // Tapered sculpted expedition hood + recessed radiator grille + front snorkel
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.62, 1.85), yellowMat);
  hoodBase.position.set(0, 2.08, 1.86);
  hoodBase.rotation.x = 0.15;
  hoodBase.castShadow = true;
  bodyTilt.add(hoodBase);

  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 1.72), trimWhiteMat);
  hoodStripe.position.set(0, 2.41, 1.88);
  hoodStripe.rotation.x = 0.15;
  bodyTilt.add(hoodStripe);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 0.18), darkMetalMat);
  grille.position.set(0, 1.66, 2.86);
  bodyTilt.add(grille);

  // Bull-bar steel front bumper, hazard skid-lip, tow winch, and twin LED headlights
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.44, 0.52), hazardMat);
  bumper.position.set(0, 1.15, 3.06);
  bumper.castShadow = true;
  bodyTilt.add(bumper);

  const bullBar = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.085, 8, 16, Math.PI), darkMetalMat);
  bullBar.position.set(0, 1.48, 3.24);
  bodyTilt.add(bullBar);

  for (const sx of [-1.1, 1.1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 10), darkMetalMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx, 1.82, 2.86);
    bodyTilt.add(pod);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10), headlightMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 1.82, 2.98);
    bodyTilt.add(lens);

    // Rear red tail-light bar
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.16), taillightMat);
    tail.position.set(sx * 1.05, 1.72, -2.84);
    bodyTilt.add(tail);
  }

  // Sculpted tapered rear equipment deck + copper pressure cylinders + rear spare tire
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.78, 2.05), panelMat);
  rearDeck.position.set(0, 2.34, -1.68);
  rearDeck.castShadow = true;
  bodyTilt.add(rearDeck);

  const rearBevel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.26, 1.65), darkMetalMat);
  rearBevel.position.set(0, 2.82, -1.68);
  bodyTilt.add(rearBevel);

  for (const sx of [-0.74, 0.74]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.62, 12), copperMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(sx, 3.06, -1.66);
    tank.castShadow = true;
    bodyTilt.add(tank);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), brassMat);
    cap.position.set(sx, 3.06, -0.85);
    bodyTilt.add(cap);
  }

  // Angled spare wheel strapped to the rear tailgate
  const spareWheel = buildDetailedWheel(rubberMat, darkMetalMat, yellowMat, brassMat);
  spareWheel.scale.setScalar(0.76);
  spareWheel.rotation.y = Math.PI / 2;
  spareWheel.position.set(0, 2.15, -3.02);
  bodyTilt.add(spareWheel);

  // Detailed open expedition cabin: framed sloped windshield, dashboard, steering wheel, and tubular roll-cage
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.05, 0.08), glassMat);
  windshield.position.set(0, 2.84, 1.06);
  windshield.rotation.x = -0.32;
  bodyTilt.add(windshield);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 0.52), darkMetalMat);
  dash.position.set(0, 2.26, 0.92);
  bodyTilt.add(dash);

  const dashGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.16, 0.08),
    new THREE.MeshBasicMaterial({ color: '#38f8ec' }),
  );
  dashGlow.position.set(0, 2.38, 0.65);
  bodyTilt.add(dashGlow);

  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 6, 14), darkMetalMat);
  steerWheel.position.set(0, 2.52, 0.62);
  steerWheel.rotation.x = 0.48;
  bodyTilt.add(steerWheel);

  // Triangulated tubular roll-cage frame
  const rollTopRear = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 2.5, 8), darkMetalMat);
  rollTopRear.rotation.z = Math.PI / 2;
  rollTopRear.position.set(0, 3.66, -0.48);
  bodyTilt.add(rollTopRear);

  const rollTopFront = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.48, 8), darkMetalMat);
  rollTopFront.rotation.z = Math.PI / 2;
  rollTopFront.position.set(0, 3.36, 0.92);
  bodyTilt.add(rollTopFront);

  for (const sx of [-1.2, 1.2]) {
    const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.46, 6), darkMetalMat);
    aPillar.position.set(sx, 2.74, 1.1);
    aPillar.rotation.x = -0.3;
    bodyTilt.add(aPillar);

    const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.72, 6), darkMetalMat);
    bPillar.position.set(sx, 2.84, -0.48);
    bodyTilt.add(bPillar);

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.48, 6), darkMetalMat);
    rail.rotation.x = Math.PI / 2 - 0.18;
    rail.position.set(sx, 3.52, 0.22);
    bodyTilt.add(rail);

    // Side floodlights on roll-bar
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.24), headlightMat);
    lamp.position.set(sx * 0.62, 3.82, -0.44);
    bodyTilt.add(lamp);
  }

  // Spinning parabolic copper radar dish with feed horn on rear mast
  const radarDish = new THREE.Group();
  radarDish.position.set(0, 3.34, -2.35);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.65, 8), darkMetalMat);
  mast.position.y = 0.18;
  radarDish.add(mast);
  const dishCone = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.42, 14, 1, true), copperMat);
  dishCone.rotation.x = Math.PI * 0.34;
  dishCone.position.y = 0.62;
  radarDish.add(dishCone);
  const feedHorn = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), brassMat);
  feedHorn.position.set(0, 0.72, 0.24);
  radarDish.add(feedHorn);
  bodyTilt.add(radarDish);

  // Shaped seated crimson-parka hydro-geologist clearly visible inside the open roll-cage
  const seatedDriver = new THREE.Group();
  const parkaMat = new THREE.MeshStandardMaterial({
    map: textures.parka,
    roughness: 0.56,
  });
  const helmetMat = new THREE.MeshStandardMaterial({ color: '#f9fbfd', roughness: 0.24, metalness: 0.12 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#22ecfa',
    emissive: '#00a8b8',
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.45,
  });

  // Contoured tapered parka torso + padded collar + shoulders
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 1.08, 12), parkaMat);
  torso.scale.set(1.18, 1, 0.78);
  torso.position.set(0, 2.66, 0.18);
  torso.castShadow = true;
  seatedDriver.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 8, 14), darkMetalMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 3.18, 0.2);
  seatedDriver.add(collar);

  for (const sx of [-0.56, 0.56]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), parkaMat);
    sh.position.set(sx, 3.04, 0.2);
    seatedDriver.add(sh);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.72, 8), parkaMat);
    arm.position.set(sx * 0.78, 2.78, 0.48);
    arm.rotation.x = Math.PI * 0.36;
    arm.rotation.z = sx * 0.34;
    seatedDriver.add(arm);
  }

  // Sculpted expedition helmet with brim peak & curved cyan goggles
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), helmetMat);
  head.position.set(0, 3.58, 0.24);
  head.castShadow = true;
  seatedDriver.add(head);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.08, 12, 1, false, -0.9, 1.8), darkMetalMat);
  brim.position.set(0, 3.68, 0.35);
  brim.rotation.x = 0.22;
  seatedDriver.add(brim);

  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.22, 12, 1, true, -0.75, 1.5), visorMat);
  visor.position.set(0, 3.55, 0.28);
  seatedDriver.add(visor);
  bodyTilt.add(seatedDriver);

  // 6 sculpted treaded off-road wheels (3 axles)
  const wheels = [];
  const axleZ = [2.1, 0.0, -2.1];
  for (let a = 0; a < axleZ.length; a++) {
    for (const sx of [-1.76, 1.76]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx, 0.86, axleZ[a]);
      const wheelMesh = buildDetailedWheel(rubberMat, darkMetalMat, yellowMat, brassMat);
      pivot.add(wheelMesh);
      bodyTilt.add(pivot);
      wheels.push({ pivot, tire: wheelMesh, isFront: a === 0 });
    }
  }

  // Radiator overheat steam & spray puffs offset off-axis so driver silhouette stays crystal-clear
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
